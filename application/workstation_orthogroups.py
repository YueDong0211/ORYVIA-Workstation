"""Local assembly-derived protein orthogroups and nuclear plant gene prediction."""

import base64
import csv
from collections import deque
from contextlib import ExitStack
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
from orthogroup_clustering import (_members, _native, _protein_input, _records,
                                   audit_clustering_orders, reverse_fasta_order)
import re
import shutil
import stat
import subprocess
import tempfile
import time
from platform_runtime import run_bounded, kill_tree

ROOT = Path(__file__).resolve().parent
KIT_NAME = "comparative-genomics"
SETTINGS = ROOT / "workspace_data" / "workstation_tools.json"
REFERENCES = [
    "https://doi.org/10.1186/s13059-015-0721-2",
    "https://doi.org/10.1186/s13059-019-1832-y",
    "https://orthofinder.github.io/OrthoFinder/tutorials/advanced-usage/",
]


def _configured_kit():
    """The kit folder written in the workstation's settings file (user data, never shipped), or None."""
    try:
        value = json.loads(SETTINGS.read_text(encoding="utf8")).get("comparative_kit")
    except (OSError, ValueError, AttributeError):
        return None
    return Path(value).expanduser() if isinstance(value, str) and value else None


def _kit():
    """The comparative-genomics kit folder: ORYVIA_COMPARATIVE_KIT, then the kit in the app's tools folder, then
    the path in the settings file. When none exists the bundled location is returned, and callers report the kit
    as not installed."""
    override = os.environ.get("ORYVIA_COMPARATIVE_KIT")
    if override:
        return Path(override)
    bundled = ROOT / "tools" / KIT_NAME
    if bundled.is_dir():
        return bundled
    configured = _configured_kit()
    if configured is not None and configured.is_dir():
        return configured
    return bundled


def _archive_member(fp, name, index, mode, data=b""):
    size = data.stat().st_size if isinstance(data, Path) else len(data)
    if size >= 2**32:
        raise ValueError(
            "One portable Linux input exceeds the cpio member size limit. Use a native engine."
        )
    path = name.encode("ascii") + b"\0"
    head = b"070701" + b"".join(
        f"{v:08x}".encode("ascii") for v in (index, mode, 0, 0, 1, 0, size, 0, 0, 0, 0, len(path), 0)
    )
    fp.write(head + path + b"\0" * (-(len(head) + len(path)) % 4))
    if isinstance(data, Path):
        with data.open("rb") as source:
            shutil.copyfileobj(source, fp, 2**20)
    else:
        fp.write(data)
    fp.write(b"\0" * (-size % 4))


def _available_memory():
    if os.name == "nt":
        import ctypes
        class Memory(ctypes.Structure):
            _fields_ = [("length", ctypes.c_uint32), ("load", ctypes.c_uint32)] + [
                (key, ctypes.c_uint64) for key in ("total", "available", "page_total", "page_available",
                                                   "virtual_total", "virtual_available", "extended")]
        state = Memory()
        state.length = ctypes.sizeof(state)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(state)):
            return state.available
    else:
        try:
            return os.sysconf("SC_AVPHYS_PAGES") * os.sysconf("SC_PAGE_SIZE")
        except (ValueError, OSError, AttributeError):
            pass
    return None


def _resource_plan(payload_bytes, memory_mib, base_bytes, free_disk, free_ram=None):
    # The guest's RAM simultaneously contains its unpacked userspace, input,
    # output, and the analysis program. This is a lower bound for staging and
    # working space; MCL graph memory depends on observed sequence similarity.
    mib = 2**20
    min_guest_bytes = 768*mib + 3*payload_bytes
    disk_reserve = base_bytes + 4*payload_bytes + 64*mib
    if memory_mib*mib < min_guest_bytes:
        raise ValueError(f"Portable analysis needs at least {(min_guest_bytes+mib-1)//mib} MiB for this input; increase memory_mib or select a native engine.")
    if free_ram is not None and memory_mib*mib + 512*mib > free_ram:
        raise OSError("Insufficient available host memory for the selected guest allocation.")
    if free_disk < disk_reserve:
        raise OSError("Insufficient temporary space for this local assembly analysis.")
    return {"input_bytes":payload_bytes,"guest_memory_mib":memory_mib,
            "planned_guest_minimum_bytes":min_guest_bytes,
            "estimated_minimum_staging_disk_bytes":disk_reserve,
            "scope":"Preflight allowances for this guest and temporary staging. Analysis memory, temporary graph size, and completion time depend on input."}


def _guest_output(serial_file, error_file, code, target_gff=None):
    blocks = {}
    diagnostics = deque(maxlen=35)
    block = None
    stream = None
    passed = False
    with ExitStack() as stack, serial_file.open("rb") as source:
        for raw in source:
            line = raw.strip()
            if block is not None:
                if line == f"ORYVIA_{block}_END".encode():
                    if block == "GFF" and target_gff is not None:
                        stream.flush()
                        blocks[block] = target_gff
                    else:
                        blocks[block] = stream.getvalue().decode("utf8")
                    block = None
                elif line:
                    stream.write(base64.b64decode(line, validate=True))
                continue
            marker = re.fullmatch(rb"ORYVIA_(GROUPS|UNASSIGNED|GFF)_BEGIN", line)
            if marker:
                block = marker[1].decode("ascii")
                if block in blocks: raise ValueError("Repeated local engine output.")
                stream = stack.enter_context(target_gff.open("wb") if block == "GFF" and target_gff is not None else io.BytesIO())
            elif line == b"ORYVIA_EMPTY_STATS_GATE":
                blocks["stage_status"]="all_unassigned_statistics_undefined"
            elif line == b"ORYVIA_GUEST_EXIT 0":
                passed=True
            else:
                diagnostics.append(line[:512])
    if block or code or not passed:
        with error_file.open("rb") as errors:
            errors.seek(max(0,error_file.stat().st_size-1000))
            message = b"\n".join(diagnostics)[-2600:] or errors.read(1000)
        raise RuntimeError("The local comparative engine stopped. "+message.decode("utf8","replace"))
    return blocks


def _guest_peak_working_set(process):
    """Windows retains the process peak until its handle is closed."""
    if os.name!="nt":
        return None
    import ctypes
    class Counters(ctypes.Structure):
        _fields_=[("size",ctypes.c_uint32),("faults",ctypes.c_uint32)]+[
            (name,ctypes.c_size_t) for name in ("peak","working","peak_paged","paged",
            "peak_nonpaged","nonpaged","pagefile","peak_pagefile")]
    value=Counters();value.size=ctypes.sizeof(value)
    query=ctypes.WinDLL("psapi").GetProcessMemoryInfo
    query.argtypes=[ctypes.c_void_p,ctypes.POINTER(Counters),ctypes.c_uint32]
    if query(int(process._handle),ctypes.byref(value),value.size):
        return value.peak
    return None


def _portable(files, work, config, target_gff=None):
    kit = _kit()
    qemu = kit / "qemu/qemu-system-x86_64.exe"
    kernel, base = kit / "vmlinuz", kit / "base-initramfs.gz"
    if not all(p.is_file() for p in (qemu, kernel, base, kit / "provenance.json")):
        raise FileNotFoundError("The local comparative-genomics worker is not installed.")
    initrd = work / "case-initrd.gz"
    payload_bytes = sum(v.stat().st_size if isinstance(v,Path) else len(v) for v in files.values())
    plan=_resource_plan(payload_bytes,config["memory_mib"],base.stat().st_size,shutil.disk_usage(work).free,_available_memory())
    with initrd.open("wb") as raw, base.open("rb") as system:
        shutil.copyfileobj(system, raw, 2**20)
        with gzip.GzipFile(fileobj=raw, mode="wb", compresslevel=1) as fp:
            _archive_member(fp, "job/input", 1, stat.S_IFDIR | 0o755)
            for i, (name, b) in enumerate(files.items(), 2):
                _archive_member(fp, "job/" + name, i, stat.S_IFREG | 0o600, b)
            _archive_member(fp, "TRAILER!!!", len(files) + 2, 0)
    vcpus = config["threads"]
    args = [
        str(qemu),
        "-L",
        str(kit / "qemu/share"),
        "-no-reboot",
        "-display",
        "none",
        "-nic",
        "none",
        "-serial",
        "stdio",
        "-machine",
        "pc,accel=tcg",
        "-cpu",
        "max",
        "-smp",
        str(vcpus),
        "-m",
        str(config["memory_mib"]),
        "-kernel",
        str(kernel),
        "-initrd",
        str(initrd),
        "-append",
        "console=ttyS0 panic=5 rdinit=/init quiet",
    ]
    serial_file, error_file = work/"serial.out", work/"engine.err"
    guest_start=time.monotonic()
    with serial_file.open("wb") as serial, error_file.open("wb") as error:
        with subprocess.Popen(args,cwd=work,stdin=subprocess.DEVNULL,stdout=serial,stderr=error,
                              creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0)) as guest:
            try:
                code=guest.wait(timeout=config["timeout"])
            except BaseException:
                kill_tree(guest.pid)
                guest.wait()
                raise
            peak=_guest_peak_working_set(guest)
    wall=time.monotonic()-guest_start
    blocks=_guest_output(serial_file,error_file,code,target_gff)
    blocks["worker_resources"]={"plan":plan,"packaged_job_bytes":initrd.stat().st_size,
        "serial_output_bytes":serial_file.stat().st_size,"guest_wall_seconds":wall,
        "qemu_process_peak_working_set_bytes":peak,
        "timeout_seconds":config["timeout"]}
    return blocks


def _configuration(config):
    config = dict(config or {})
    if set(config) - {"engine", "threads", "timeout", "memory_mib", "inflation", "audit_order"}:
        raise ValueError("Unknown orthogroup configuration field.")
    p = {
        "engine": "auto",
        "audit_order": False,
        "threads": min(4, os.cpu_count() or 1),
        "timeout": 1800,
        "memory_mib": 2048,
        "inflation": 1.2,
        **config,
    }
    if type(p["audit_order"]) is not bool:
        raise ValueError("audit_order must be true or false.")
    if p["engine"] not in ("auto", "native", "portable"):
        raise ValueError("Choose an installed native or portable orthogroup engine.")
    for key, lo, hi in (("threads", 1, 64), ("memory_mib", 768, 32768), ("timeout", 1, 86400)):
        if type(p[key]) is not int or not lo <= p[key] <= hi:
            raise ValueError("Invalid computational setting: " + key)
    if type(p["inflation"]) not in (int, float) or not 1 < p["inflation"] <= 20:
        raise ValueError("MCL inflation must be in (1,20].")
    return p


def infer_orthogroups(proteins, *, config=None, progress=None):
    """Stop at OrthoFinder's DIAMOND search, normalization and MCL orthogroup stage."""
    p = _configuration(config)
    rows = _records(proteins)
    fasta, names, codes = _protein_input(rows)
    native = os.environ.get("ORYVIA_ORTHOFINDER") or shutil.which("orthofinder")
    use_native = p["engine"] == "native" or (p["engine"] == "auto" and native)
    if use_native and not native:
        raise FileNotFoundError("No local native OrthoFinder executable was found.")
    if progress:
        progress("orthogroups")
    def run_stage(sequences, directory):
        if use_native:
            return _native(native, sequences, directory, p)
        files = {"mode": b"groups", "threads": str(p["threads"]).encode(),
                 "inflation": str(p["inflation"]).encode()}
        files.update({"input/" + name + ".faa": content for name, content in sequences.items()})
        return _portable(files, directory, p), "2.5.5"

    audit = None
    with tempfile.TemporaryDirectory(prefix="oryvia-orthogroups-") as d:
        tmp = Path(d)
        tables, version = run_stage(fasta, tmp)
        groups, members = _members(tables, names, codes)
        if p["audit_order"]:
            reverse_dir = tmp / "reverse-order"
            reverse_dir.mkdir()
            reversed_fasta = reverse_fasta_order(fasta)
            reversed_tables, reversed_version = run_stage(reversed_fasta, reverse_dir)
            if reversed_version != version:
                raise RuntimeError("The OrthoFinder executable changed between the order checks.")
            _, reversed_members = _members(reversed_tables, names, codes)
            audit = audit_clustering_orders(members, reversed_members, fasta, reversed_fasta,
                                             reversed_tables.get("stage_status", "complete"))
    unassigned = sum(r["status"] == "unassigned" for r in members)
    return {
        "groups": groups,
        "members": members,
        **({"order_sensitivity": audit} if audit is not None else {}),
        "summary": {
            "species": len(names),
            "proteins": len(rows),
            "assigned": len(rows) - unassigned,
            "unassigned": unassigned,
            "orthogroups": len(groups),
        },
        "provenance": {
            "engine": "OrthoFinder",
            "version": version,
            "stage": "-og",
            "stage_status": tables.get("stage_status", "complete"),
            "search": "DIAMOND",
            "execution": "native" if use_native else "local_offline_linux_guest",
            "inflation": p["inflation"],
            "threads": p["threads"],
            "timeout_seconds": p["timeout"],
            "guest_memory_mib": None if use_native else p["memory_mib"],
            **({"portable_worker_resources":tables["worker_resources"]} if "worker_resources" in tables else {}),
            "input_fasta_sha256": {
                name: hashlib.sha256(fasta[code]).hexdigest() for name, code in names.items()
            },
            "interpretation": "Graph-inferred group membership for submitted representatives. A zero means no submitted member assigned. Pairwise orthology, duplication timing and genome-wide loss require additional evidence.",
            "references": REFERENCES,
        },
    }


def _stage_dna(input_path, snapshot):
    """Keep source bytes for provenance, normalize one bounded FASTA fragment at a time."""
    lengths = {}
    source_hash = hashlib.sha256()
    name = None
    at_line_start = True
    with input_path.open("rb") as source, snapshot.open("wb") as out:
        while raw := source.readline(65536):
            source_hash.update(raw)
            complete = raw.endswith(b"\n") or len(raw) < 65536
            line = raw.rstrip(b"\r\n")
            if at_line_start and line.startswith(b">"):
                if not complete:
                    raise ValueError("A FASTA header exceeds 65,535 bytes.")
                if name is not None and lengths[name] == 0:
                    raise ValueError("An assembly sequence is empty.")
                fields = line[1:].split(None, 1)
                if not fields or fields[0] in lengths:
                    raise ValueError("Duplicated or empty assembly sequence ID.")
                name = fields[0]
                lengths[name] = 0
                out.write(line + b"\n")
            elif line:
                if name is None or not re.fullmatch(b"[ACGTRYSWKMBDHVNacgtryswkmbdhvn]+", line):
                    raise ValueError("Expected nucleotide FASTA for nuclear plant gene prediction.")
                lengths[name] += len(line)
                out.write(line + b"\n")
            at_line_start = complete
    if name is None or lengths[name] == 0:
        raise ValueError("No complete nucleotide sequence in assembly.")
    return lengths, source_hash


def predict_plant_genes(path, *, profile, output_gff, config=None):
    """Predict CDS structure on nuclear plant contigs using a selected AUGUSTUS species profile."""
    p = _configuration(config)
    native = os.environ.get("ORYVIA_AUGUSTUS") or shutil.which("augustus")
    use_native = p["engine"] == "native" or (p["engine"] == "auto" and native)
    if use_native and not native:
        raise FileNotFoundError("No local native AUGUSTUS executable was found.")
    if use_native:
        if not isinstance(profile,str) or not re.fullmatch("[A-Za-z0-9_.-]+",profile):
            raise ValueError("Invalid native AUGUSTUS species profile.")
    else:
        meta = _kit()/"provenance.json"
        if not meta.is_file(): raise FileNotFoundError("The portable AUGUSTUS engine is not installed.")
        available = json.loads(meta.read_bytes())["augustus_profiles"]
        if profile not in available:
            raise ValueError("Choose an installed nuclear AUGUSTUS profile: "+", ".join(available))
    input_path = Path(path)
    target = Path(output_gff)
    if input_path.resolve() == target.resolve() or (target.is_file() and input_path.samefile(target)):
        raise ValueError("The prediction output must be distinct from the source assembly.")
    started=time.monotonic()
    stage_plan=None
    with tempfile.TemporaryDirectory(prefix="oryvia-plant-prediction-") as d:
        tmp = Path(d)
        if not use_native:
            source_bytes = input_path.stat().st_size
            if source_bytes >= 2**32:
                raise ValueError("A portable CPIO FASTA member must be below 4 GiB. Select a native engine.")
            base = _kit()/"base-initramfs.gz"
            stage_plan=_resource_plan(source_bytes,p["memory_mib"],base.stat().st_size+source_bytes,
                                      shutil.disk_usage(tmp).free,_available_memory())
        elif shutil.disk_usage(tmp).free < input_path.stat().st_size + 64*2**20:
            raise OSError("Insufficient temporary space to stage the native input assembly.")
        snapshot = tmp / "assembly.fa"
        lengths, source_hash = _stage_dna(input_path, snapshot)
        staged_bytes=snapshot.stat().st_size
        prediction = tmp/"prediction.gff"
        if use_native:
            version_run = run_bounded([native, "--version"], capture_output=True, timeout=10, check=True)
            match = re.search(rb"AUGUSTUS[^\n]*?([0-9]+\.[0-9]+(?:\.[0-9]+)?)",version_run.stdout+version_run.stderr,re.I)
            version = match[1].decode("ascii") if match else "external version"
            args=[native,"--species="+profile,"--gff3=on","--strand=both","--protein=off","--codingseq=off",str(snapshot)]
            errors=tmp/"prediction.err"
            with prediction.open("wb") as out, errors.open("wb") as log:
                run=run_bounded(args,cwd=tmp,stdout=out,stderr=log,timeout=p["timeout"],
                                   creationflags=getattr(subprocess,"CREATE_NO_WINDOW",0))
            if run.returncode:
                with errors.open("rb") as log:
                    log.seek(max(0,errors.stat().st_size-1600))
                    raise RuntimeError("Native AUGUSTUS stopped. "+log.read().decode("utf8","replace"))
        else:
            tables=_portable({"mode":b"genes","profile":profile.encode("ascii"),"input/genome.fa":snapshot},tmp,p,prediction)
            if tables.get("GFF")!=prediction: raise ValueError("Missing AUGUSTUS output.")
            version="3.5.0"
        count=0
        with prediction.open("r",encoding="utf8") as inp:
            if not inp.readline().startswith("#"):
                raise ValueError("Incomplete AUGUSTUS output.")
            for line in inp:
                if not line.strip() or line.startswith("#"): continue
                fields=line.rstrip("\r\n").split("\t")
                if len(fields)!=9 or fields[0].encode() not in lengths:
                    raise ValueError("Unexpected AUGUSTUS sequence identifier.")
                if not 1 <= int(fields[3]) <= int(fields[4]) <= lengths[fields[0].encode()]:
                    raise ValueError("Invalid AUGUSTUS feature bounds.")
                count+=fields[2]=="CDS"
        target.parent.mkdir(parents=True,exist_ok=True)
        pending=None
        try:
            with tempfile.NamedTemporaryFile(mode="wb",dir=target.parent,delete=False) as out, prediction.open("rb") as inp:
                pending=Path(out.name)
                shutil.copyfileobj(inp,out,2**20)
            os.replace(pending,target)
        finally:
            if pending is not None: pending.unlink(missing_ok=True)
    return {
        "engine": "AUGUSTUS",
        "version": version,
        "execution": "native" if use_native else "local_offline_linux_guest",
        "timeout_seconds":p["timeout"],"guest_memory_mib":None if use_native else p["memory_mib"],
        "source_bases":sum(lengths.values()),"source_contigs":len(lengths),"staged_fasta_bytes":staged_bytes,
        "elapsed_seconds":time.monotonic()-started,
        **({"initial_staging_plan":stage_plan,"portable_worker_resources":tables["worker_resources"]} if not use_native and "worker_resources" in tables else {}),
        "profile": profile,
        "output_gff": str(target),
        "cds_features": count,
        "status": "predicted" if count else "no_prediction",
        "input_sha256": source_hash.hexdigest(),
        "coordinate_convention": "1-based inclusive",
        "source": "ab_initio_nuclear_prediction",
        "reference": "https://doi.org/10.1093/nar/gkl200",
    }
