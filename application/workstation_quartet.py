"""Four aligned DNA sequences to finite rooted-topology evidence, including paralogous copies."""
import csv
from hashlib import sha256
from io import StringIO
from itertools import combinations
import json
import re

import numpy as np
from Bio import SeqIO

from orthology_trees import _newick, _read_pairs_or_mapping
from quartet_likelihood import SPLITS, branch_prior, integrated_evidence, rooted_candidates

GRIDS = {"reference_grid": (.002, .02, .12, .38), "long_branch_grid": (.01, .1, .5, 1.5, 3.)}
SYMBOLS = frozenset("ACGTRYSWKMBDHVN?-.")
BASES = np.frombuffer(b"ACGT", dtype=np.uint8)


def _error(code, message):
    return ValueError(f"[quartet:{code}] {message}")


def _alignment(file, leaf_map):
    raw = file.read_bytes()
    text = raw.decode("utf-8-sig").strip()
    if not text.startswith(">"):
        raise _error("fasta", "Use aligned DNA FASTA with a separate >identifier for each sequence.")
    records = list(SeqIO.parse(StringIO(text), "fasta"))
    names = [r.id for r in records]
    if len(records) != 4 or len(set(names)) != 4:
        raise _error("four", "Supply exactly four aligned sequences with distinct identifiers.")
    if any(not re.fullmatch(r"[A-Za-z0-9_.-]+", name) for name in names):
        raise _error("id", "Use letters, numbers, dots, underscores or hyphens in FASTA leaf identifiers.")
    mappings = _read_pairs_or_mapping(leaf_map, ("leaf_id", "species_id"), optional_id="protein_id")
    if len(mappings) != 4 or set(names) != {x for x, _ in mappings}:
        raise _error("mapping", "The leaf map must contain exactly one row per FASTA identifier.")
    strings = [str(r.seq).upper() for r in records]
    lengths = {len(seq) for seq in strings}
    if len(lengths) != 1 or 0 in lengths:
        raise _error("length", "Align the sequences first. All four FASTA entries must have the same positive length.")
    if any(set(seq)-SYMBOLS for seq in strings):
        raise _error("alphabet", "Use DNA letters, IUPAC ambiguity codes or gap characters; protein sequences are not accepted.")
    bases = np.stack([np.frombuffer(x.encode("ascii"),dtype=np.uint8) for x in strings])
    keep = np.isin(bases, BASES).all(axis=0)
    if not keep.any():
        raise _error("missing", "No column contains a resolved A, C, G or T in all four sequences.")
    # A quartet has at most 4^4 site patterns. Histogram encoding bounds transient memory.
    encoded = np.zeros(int(keep.sum()), dtype=np.uint16)
    for row in bases:
        encoded = encoded*4 + np.searchsorted(BASES,row[keep]).astype(np.uint16)
    counts = np.bincount(encoded, minlength=256)
    seen = np.flatnonzero(counts)
    patterns = ((seen[:,None] // np.array([64,16,4,1])) % 4).astype(int)
    return names, dict(mappings), patterns, counts[seen], keep, sha256(raw).hexdigest()


def candidate_table(folder, outgroup):
    names, mapping, pats, counts, keep, digest = _alignment(folder/"alignment.fasta", folder/"leaf_species.tsv")
    if not isinstance(outgroup,str) or (outgroup and outgroup not in names):
        raise _error("outgroup", "A supplied outgroup must match one FASTA leaf identifier.")
    species_ids=list(mapping.values())
    if len(set(species_ids)) < 2 or any(not re.fullmatch(r"[A-Za-z0-9_.-]+", v) for v in species_ids):
        raise _error("species", "The leaf map must include at least two named species; use portable species identifiers.")
    root=_newick((folder/"species_tree.nwk").read_text("utf-8-sig"),"Fixed species tree")
    tips=[n.name for n in root.get_terminals()]
    if len(tips)!=len(set(tips)) or not all(tips) or not set(species_ids)<=set(tips):
        raise _error("tree", "The species tree must contain uniquely named leaves covering all mapped species.")
    for n in root.find_clades():
        length=n.branch_length
        if ((length is not None and (not np.isfinite(length) or length<0))
            or (not n.is_terminal() and (len(n.clades)!=2 or (n is not root and length==0)))):
            raise _error("tree", "Supply a resolved binary species tree with valid branch lengths.")
    if outgroup:
        species=mapping[outgroup]
        if species_ids.count(species)!=1 or species not in {n.name for n in root.clades if n.is_terminal()}:
            raise _error("rootSpecies", "The outgroup species must have one mapped gene copy and be a direct terminal child of the species-tree root. Leave outgroup empty to compare all five edges.")
    # Validate pair IDs and size before starting both branch-length integrations.
    pairs = _read_pairs_or_mapping(folder/"gene_pairs.tsv",("leaf_a","leaf_b"))
    valid = {frozenset(p) for p in combinations(names,2)}
    distinct = {frozenset(p) for p in pairs}
    if len(distinct)!=len(pairs) or not distinct <= valid:
        raise _error("pairs","Specify distinct pairs among the four FASTA identifiers.")
    leaf_splits = [tuple(names[i] for i in ix) for ix in SPLITS]
    candidates = rooted_candidates(names, outgroup or None)
    models = {}
    with (folder/"topology_evidence.tsv").open("w", encoding="utf8", newline="") as f:
        writer=csv.writer(f, delimiter="\t", lineterminator="\n")
        writer.writerow(["model_id","topology_id","prior_weight","log_likelihood","gene_tree","data_sha256"])
        for model, values in GRIDS.items():
            grid, logw = branch_prior(values, None)
            logs,class_count=integrated_evidence(pats, counts, grid, logw, return_class_count=True)
            if not np.isfinite(logs).all():
                raise ArithmeticError("Non-finite quartet likelihood.")
            models[model]={"branch_grid":list(values),"joint_configurations_per_split":len(grid)**5,
                           "log_marginal_likelihoods":logs.tolist()}
            for row in candidates:
                writer.writerow([model,row["topology_id"],format(row["prior_weight"],".17g"),
                                 format(logs[row["split_index"]],".17g"),row["rooted_topology"],digest])
    summary={"schema":"oryvia.aligned_quartet.v1","data_sha256":digest,"input_order":names,
             "source_columns":int(keep.size),"retained_columns":int(keep.sum()),
             "dropped_columns":int((~keep).sum()),"patterns":len(pats),"jc69_equality_classes":class_count,
             "variable_columns":int(counts[np.any(pats!=pats[:,0,None],axis=1)].sum()),
             "root_prior":"specified_outgroup" if outgroup else "equal_edges",
             "outgroup":outgroup or None,"root_information_from_sequence":False,
             "rooted_candidates":3 if outgroup else 15,"root_choices_per_split":1 if outgroup else 5,
             "splits":leaf_splits,"models":models,"replacement_model":"stationary reversible JC69",
             "priors":"Uniform on the three splits and on allowed root edges within each split. Each of the five branch lengths is independent and uniform on the model's grid.",
             "site_model":"All retained sites share five branch lengths and are conditionally independent. Columns with any gap or IUPAC uncertainty are omitted."}
    (folder/"alignment_model.json").write_text(json.dumps(summary,indent=2,allow_nan=False)+"\n","utf8")
    return summary
