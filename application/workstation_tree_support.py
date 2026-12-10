"""Interpret uploaded tree draws or a finite table of topology likelihoods."""
import csv
import hashlib
import json
from pathlib import Path
from tempfile import TemporaryDirectory

from orthology_trees import evaluate

COMMON_INPUTS = {"species_tree": "species_tree.nwk", "leaf_map": "leaf_species.tsv", "pairs": "gene_pairs.tsv"}
MAX_TEXT_BYTES = 8 * 1024**2


def _read_inputs(supplied, inputs):
    if not isinstance(supplied, dict) or set(supplied) != set(inputs):
        raise ValueError("Supply the four text inputs for the selected tree analysis.")
    text, records = {}, []
    total_bytes = 0
    for role, filename in inputs.items():
        item = supplied[role]
        if not isinstance(item, dict) or set(item) - {"text", "name"}:
            raise ValueError("Each input must contain local file text or pasted text.")
        content = item.get("text")
        if not isinstance(content, str) or not content.strip() or "\x00" in content:
            raise ValueError("Empty or invalid input: " + role)
        label = item.get("name", "")
        if not isinstance(label, str) or len(label) > 255 or any(c in label for c in "\n\r\x00/\\"):
            raise ValueError("Source labels must be plain filenames.")
        raw = content.encode("utf8")
        total_bytes += len(raw)
        if total_bytes > MAX_TEXT_BYTES:
            raise ValueError("Combined tree inputs exceed the 8 MiB interactive limit.")
        text[role] = content
        records.append(dict(role=role, file=filename, source_name=label or None, bytes=len(raw),
                            sha256=hashlib.sha256(raw).hexdigest()))
    return text, records


def _write_tsv(file, rows):
    with file.open("w", encoding="utf8", newline="") as stream:
        writer = csv.DictWriter(stream, list(rows[0]), delimiter="\t", lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)


def _study_source(text, alignment=False):
    case_root = Path(__file__).parent/"static/cases"
    canonical = lambda value: value.replace("\\r\\n", "\\n").strip()
    if alignment:
        examples=json.loads((case_root/"quartet-dna.json").read_bytes())
        for label,example in examples.items():
            if all(canonical(text[k])==canonical(v) for k,v in example["inputs"].items()):
                return {"locus":example["label"],"case":label,"source_records":example["source_records"]}
        return None
    case = json.loads((case_root/"rbcL-tree-evidence.json").read_bytes())
    for label, example in case["cases"].items():
        if all(canonical(text[k]) == canonical(v) for k, v in example["inputs"].items()):
            return {"locus":case["locus"], "source_records":case["source_records"], "case":label,
                    "models":example["models"]}
    return None


def compare_gene_trees(dest, payload):
    mode = payload["mode"]
    alignment = mode == "orthology_alignment_evidence"
    allowed = {"mode", "tree_inputs", "name"} | ({"outgroup"} if alignment else set())
    if set(payload) - allowed:
        raise ValueError("Tree analyses accept four text inputs separately from assembly settings.")
    evidence = alignment or mode == "orthology_sequence_evidence"
    if evidence:
        from orthology_evidence import evaluate_table
        method = evaluate_table
        primary, filename = ("alignment", "alignment.fasta") if alignment else ("topologies", "topology_evidence.tsv")
    else:
        primary, filename, method = "gene_trees", "gene_trees.nwk", evaluate
    inputs = {primary: filename, **COMMON_INPUTS}
    text, records = _read_inputs(payload.get("tree_inputs"), inputs)
    draws = [s for s in text[primary].splitlines() if s.strip()]
    pairs = max(0, len(text["pairs"].splitlines()) - 1)
    if pairs * sum(1+s.count(",") for s in draws) > 25_000_000:
        raise ValueError("Pair-by-tree work exceeds the interactive limit; submit fewer pairs or use Linux.")
    root = Path(dest)
    with TemporaryDirectory(prefix="gene-trees-", dir=root) as scratch:
        stage = Path(scratch)
        for role, name in inputs.items():
            (stage/name).write_bytes(text[role].encode("utf8"))
        if primary == "topologies" and text[primary].lstrip("\ufeff \t\r\n").startswith((">","(","[&")):
            raise ValueError("[quartet:which] For aligned FASTA choose the aligned DNA analysis. For posterior gene trees choose posterior tree support. This input requires a topology likelihood table.")
        if not evidence and text[primary].lstrip().startswith((">","model_id\t")):
            raise ValueError("[quartet:draws] Posterior tree support expects one rooted Newick tree per draw. Choose aligned DNA or topology evidence for your input.")
        alignment_summary = None
        if alignment:
            from workstation_quartet import candidate_table
            alignment_summary = candidate_table(stage,payload.get("outgroup",""))
        source = "topology_evidence.tsv" if alignment else inputs[primary]
        result = method(stage/source, *(stage/inputs[k] for k in ("species_tree","leaf_map","pairs")))
        rows = result["rows"]
        tsv = ("orthology_sequence_evidence" if evidence else mode) + ".tsv"
        _write_tsv(stage/tsv, rows)
        files = [tsv, "tree_sources.json", *inputs.values()]
        if evidence:
            model_tsv = "orthology_sequence_evidence_by_model.tsv"
            _write_tsv(stage/model_tsv, result["models"])
            files.insert(1, model_tsv)
            if alignment:
                files.extend(["topology_evidence.tsv","alignment_model.json"])
            root_sensitivity=result.get("root_sensitivity",[])
            if root_sensitivity:
                _write_tsv(stage/"root_sensitivity.tsv",root_sensitivity)
                files.append("root_sensitivity.tsv")
        provenance = {"inputs":records, "schema":result["schema"], "scope":mode,
                      "diagnostics":result["diagnostics"], "reference_urls":result.get("reference_urls",[]),
                      "assumptions":result.get("assumptions",[]), "interpretation":result["interpretation"]}
        if evidence:
            provenance["matched_reference_case"] = _study_source(text, alignment)
            if alignment_summary is not None:
                provenance["alignment_model"] = alignment_summary
            if root_sensitivity:
                provenance["root_sensitivity_preview"] = root_sensitivity[:80]
        (stage/"tree_sources.json").write_text(json.dumps(provenance, ensure_ascii=False, indent=2,
                                                          allow_nan=False)+"\n", encoding="utf8")
        for name in files:
            (stage/name).replace(root/name)
    return {**provenance, "execution_status":"complete", "pair_count":len(rows), "preview":rows[:40],
            "files":files, "phenotype_analysis_performed":False}
