"""Reciprocal protein matches among separate assemblies, independent of the OG labels."""
from contextlib import ExitStack
import csv
from decimal import Decimal, InvalidOperation
from fractions import Fraction
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
from platform_runtime import run_bounded, check_output_bounded, kill_tree

ID_FIELDS = ("assembly", "gene", "protein", "group")
HIT_FIELDS = ("raw_score", "evalue", "query_coverage", "subject_coverage", "identity")
PAIR_FIELDS = ([f"{key}_{side}" for side in ("a", "b") for key in ID_FIELDS] +
               ["og_concordance"] +
               [f"{direction}_{key}" for direction in ("forward", "reverse") for key in HIT_FIELDS])
TIE_FIELDS = ([f"{key}_{side}" for side in ("query", "target") for key in ID_FIELDS] +
              ["tied_targets", *HIT_FIELDS])


def _decimal(value, name):
    if isinstance(value, bool):
        raise ValueError(f"{name} must be numeric.")
    try:
        result = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError(f"{name} must be numeric.") from None
    if not result.is_finite():
        raise ValueError(f"{name} must be finite.")
    return result


def options(payload):
    flag = payload.get("reciprocal_protein_search", False)
    if not isinstance(flag, bool):
        raise ValueError("reciprocal_protein_search must be true or false.")
    e = _decimal(payload.get("reciprocal_max_evalue", "1e-5"), "reciprocal_max_evalue")
    coverage = _decimal(payload.get("reciprocal_min_coverage", .5), "reciprocal_min_coverage")
    if e <= 0 or not 0 < float(e) < float("inf"):
        raise ValueError("reciprocal_max_evalue must be positive and representable by DIAMOND.")
    if not 0 <= coverage <= 1 or (coverage and float(coverage)==0):
        raise ValueError("reciprocal_min_coverage must be between zero and one.")
    return flag, e, coverage


def _executable():
    from workstation_orthogroups import _kit
    selected = os.environ.get("ORYVIA_DIAMOND")
    if selected:
        candidate = shutil.which(selected)
    else:
        candidate = shutil.which("diamond") or shutil.which(str(_kit() / "diamond" /
                                                  ("diamond.exe" if os.name == "nt" else "diamond")))
    if not candidate:
        raise FileNotFoundError("Install DIAMOND on PATH or set ORYVIA_DIAMOND to its executable.")
    return str(Path(candidate).resolve())


def _table(path, fields):
    file = path.open("w", encoding="utf-8", newline="")
    writer = csv.writer(file, delimiter="\t")
    writer.writerow(fields)
    return file, writer


def _collect(conn, stream, labels, coverage):
    """Store only ties at the maximum eligible integer alignment score for each query/assembly."""
    conn.execute("PRAGMA journal_mode=OFF")
    conn.execute("""CREATE TABLE best(q INTEGER, target TEXT, s INTEGER, score INTEGER,
                   e TEXT, qc REAL, sc REAL, identity REAL, PRIMARY KEY(q,s)) WITHOUT ROWID""")
    conn.execute("CREATE INDEX best_group ON best(q,target)")
    den, num = coverage.denominator, coverage.numerator
    for line in stream:
        qid, sid, score, e, qa, qb, sa, sb, ql, sl, ident, alen = line.split()
        q = int(qid.removeprefix("seq"))
        s = int(sid.removeprefix("seq"))
        source, target = labels[q][0], labels[s][0]
        if target == source:
            continue
        nq, ns = abs(int(qb)-int(qa))+1, abs(int(sb)-int(sa))+1
        ql, sl, ident, alen, score = map(int, (ql, sl, ident, alen, score))
        if not (0 < nq <= ql and 0 < ns <= sl and 0 <= ident <= alen and alen > 0):
            raise ValueError("Invalid protein alignment coordinates or identity count.")
        if nq*den < num*ql or ns*den < num*sl:
            continue
        previous = conn.execute("SELECT score FROM best WHERE q=? AND target=? LIMIT 1", (q, target)).fetchone()
        if previous:
            if score < previous[0]:
                continue
            if score > previous[0]:
                conn.execute("DELETE FROM best WHERE q=? AND target=?", (q, target))
        conn.execute("INSERT INTO best VALUES(?,?,?,?,?,?,?,?)",
                     (q, target, s, score, e, nq/ql, ns/sl, ident/alen))
    conn.execute("CREATE TABLE sizes AS SELECT q,target,count(*) AS n FROM best GROUP BY q,target")
    conn.execute("CREATE UNIQUE INDEX sizes_group ON sizes(q,target)")


def _export(conn, dest, labels):
    pfile, writer = _table(dest/"reciprocal_protein_pairs.tsv", PAIR_FIELDS)
    pairs = 0
    with pfile:
        for row in conn.execute("""SELECT a.q,a.s,a.score,a.e,a.qc,a.sc,a.identity,
            b.score,b.e,b.qc,b.sc,b.identity FROM best AS a JOIN best AS b ON b.q=a.s AND b.s=a.q
            JOIN sizes AS x ON x.q=a.q AND x.target=a.target
            JOIN sizes AS y ON y.q=b.q AND y.target=b.target
            WHERE a.q<a.s AND x.n=1 AND y.n=1 ORDER BY a.q,a.s"""):
            left, right = labels[row[0]], labels[row[1]]
            agreement = "unassigned" if not left[3] or not right[3] else (
                "same_group" if left[3] == right[3] else "different_groups")
            writer.writerow([*left, *right, agreement, *row[2:]])
            pairs += 1
    ties, groups = conn.execute("SELECT coalesce(sum(n),0),count(*) FROM sizes WHERE n>1").fetchone()
    files = ["reciprocal_protein_pairs.tsv"]
    if groups:
        name = "reciprocal_protein_ties.tsv"
        tfile, writer = _table(dest/name, TIE_FIELDS)
        with tfile:
            for q,s,n,*values in conn.execute("""SELECT h.q,h.s,g.n,h.score,h.e,h.qc,h.sc,h.identity
                FROM best h JOIN sizes g ON h.q=g.q AND h.target=g.target
                WHERE g.n>1 ORDER BY h.q,h.target,h.s"""):
                writer.writerow([*labels[q], *labels[s], n, *values])
        files.append(name)
    else:
        (dest/"reciprocal_protein_ties.tsv").unlink(missing_ok=True)
    return pairs,ties,groups,files


def search(dest, records, members, maximum_e, min_coverage):
    groups = {(r["species_id"], r["gene_id"], r["protein_id"]): r.get("orthogroup_id") or ""
              for r in members}
    labels = {}
    for i,r in enumerate(records, 1):
        key = (r["species_id"],r["gene_id"],r["protein_id"])
        labels[i] = (*key, groups.get(key,""))
    executable = _executable()
    version = check_output_bounded([executable,"version"],encoding="utf-8",timeout=20).strip()
    flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
    cores = min(8, (os.cpu_count() or 1))
    with TemporaryDirectory(prefix="reciprocal-", dir=dest) as work, ExitStack() as stack:
        tmp = Path(work)
        fasta = Path(dest)/"representative_proteins.faa"
        db = tmp/"proteins.dmnd"
        make = run_bounded([executable,"makedb","--in",str(fasta),"--db",str(db),
                        "--threads",str(cores),"--quiet"],capture_output=True,creationflags=flags)
        if make.returncode:
            detail=(make.stderr or make.stdout)[-1500:].decode("utf8","replace").strip()
            raise RuntimeError(f"DIAMOND makedb failed (exit {make.returncode}): {detail}")
        stderr=stack.enter_context((tmp/"diagnostics").open("w+b"))
        cmd=[executable,"blastp","--db",str(db),"--query",str(fasta),"--tmpdir",str(tmp),
             "--threads",str(cores),"--sensitive","--evalue",str(maximum_e),
             "--max-target-seqs","0","--max-hsps","1","--outfmt","6","qseqid","sseqid",
             "score","evalue","qstart","qend","sstart","send","qlen","slen","nident","length","--quiet"]
        conn=sqlite3.connect(tmp/"best.sqlite")
        stack.callback(conn.close)
        with subprocess.Popen(cmd, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=stderr,
                              encoding="ascii",creationflags=flags) as proc:
            try:
                _collect(conn,proc.stdout,labels,Fraction(min_coverage))
            finally:
                proc.stdout.close()
                if proc.poll() is None:
                    # Normal EOF means the native process has finished writing. On a parsing failure
                    # the closed pipe also releases a writer blocked on stdout.
                    try: proc.wait(timeout=10)
                    except subprocess.TimeoutExpired: kill_tree(proc.pid)
            exit_code=proc.wait()
            if exit_code:
                stderr.seek(0)
                detail=stderr.read()[-1500:].decode("utf8","replace").strip()
                raise RuntimeError(f"DIAMOND blastp failed (exit {exit_code}): {detail}")
        pairs,ties,tied_groups,files = _export(conn,Path(dest),labels)
    return {"status":"complete", "pairs":pairs,"ties":ties,"tied_query_assembly_groups":tied_groups,
            "max_evalue":float(maximum_e),"min_coverage":float(min_coverage),"diamond_version":version,
            "score":"integer_raw_alignment_score","database_scope":"all_input_representative_proteins",
            "identity":"identical_residues_per_alignment_column","coverage":"aligned_coordinate_span_over_full_sequence",
            "evalue_output":"as_reported_by_diamond","search_sensitivity":"sensitive","maximum_hsps_per_pair":1,
            "evidence":"reciprocal_similarity"},files

