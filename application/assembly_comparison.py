"""Derive comparable gene products and sequence types from local assemblies."""
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
from workstation_errors import input_error
import re
import sqlite3
import subprocess
from tempfile import TemporaryDirectory
import textwrap

from reference_library import sha256


def _table(path, columns, rows):
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, delimiter="\t", fieldnames=columns, extrasaction="ignore")
        writer.writeheader()
        writer.writerows(rows)


def _taxon(name):
    match = re.match(r"^([A-Z][a-z-]+)\s+([a-z][a-z-]+)\b", name or "")
    if not match or match[2] in {"sp", "cf", "aff", "hybrid", "strain", "var", "subsp", "group"}:
        return None
    return " ".join(match.groups())


def _input_digest(path, expected, label):
    digest = sha256(path)
    if expected and digest != expected:
        raise input_error('assembly_digest', label=label)
    return digest


def _inputs(assembly, label, work):
    supplied = assembly.get("files", {})
    if not isinstance(supplied, dict):
        raise input_error('assembly_files', label=label)
    files, provenance = {}, []
    reference = assembly.get("reference_id")
    if reference:
        if supplied:
            raise input_error('assembly_source')
        path = work.REFERENCE_LIBRARY.file_path(reference)
        status = work.REFERENCE_LIBRARY.job_status(reference)["result"]
        return {"package": path}, [dict(row=label, role="package", file=path.name,
            sha256=_input_digest(path, status.get("package_sha256"), label), accession=status.get("accession"))]
    for role, upload_id in supplied.items():
        if role not in {"genbank", "proteins", "genome", "gff3", "package"}:
            raise input_error('assembly_file_type', role=role)
        src = work.folder("uploads", upload_id)
        meta = work.read(src / "meta.json")
        if meta.get("status") != "complete":
            raise input_error('assembly_upload_incomplete', label=label)
        path = src / work.safe_name(meta["name"])
        if not path.is_file() or path.stat().st_size != meta["size"]:
            raise input_error('assembly_upload_changed', label=label)
        files[role] = path
        provenance.append(dict(row=label, role=role, file=meta["name"], sha256=_input_digest(path, meta.get("sha256"), label)))
    if not files:
        raise input_error('assembly_input_missing', label=label)
    if "package" in files and len(files) > 1:
        raise input_error('assembly_package_conflict')
    if "gff3" in files and not ({"genome", "proteins"} & files.keys()):
        raise input_error('assembly_genome_missing', label=label)
    return files, provenance


def _export_sequences(dest, records):
    columns = ["sequence_id","assembly","gene_id","protein_id","coding_status","source","gene_symbol"]
    paths = [dest / "representative_proteins.faa", dest / "recoverable_cds.fna"]
    annotated = []
    with paths[0].open("w", encoding="ascii") as proteins, paths[1].open("w", encoding="ascii") as coding:
        for idx, record in enumerate(records, 1):
            seq_id = f"seq{idx:08d}"
            annotated.append(dict(record, sequence_id=seq_id, assembly=record["species_id"]))
            for key, handle in (("sequence", proteins), ("cds", coding)):
                seq = record.get(key)
                if seq:
                    handle.write(f">{seq_id}\n" + "\n".join(textwrap.wrap(seq, 80)) + "\n")
    _table(dest / "sequence_ids.tsv", columns, annotated)
    if not paths[1].stat().st_size:
        paths[1].unlink()
    return [p.name for p in paths if p.exists()] + ["sequence_ids.tsv"]


def _export_carriers(dest, assemblies, types):
    """One-versus-rest calls at observed, variable single-copy coding loci."""
    material = {}
    species_samples = defaultdict(list)
    for item in assemblies:
        species, assembly, sample = item["species"], item["assembly"], item["sample_id"]
        if not species:
            continue
        if sample in species_samples[species]:
            raise input_error('assembly_sample_duplicate', species=species, sample=sample)
        species_samples[species].append(sample)
        material[assembly] = sample

    grouped = defaultdict(lambda: defaultdict(dict))
    for gene in types:
        grouped[gene["species"]][gene["group_id"]][material[gene["assembly"]]] = gene["cds_sha256"]

    matrices = []
    for species, loci in sorted(grouped.items()):
        markers = []
        for group, calls in sorted(loci.items()):
            alleles = sorted(set(calls.values()))
            if len(alleles) >= 2:
                for allele in alleles:
                    markers.append({"hap_id": group + "_" + allele, "group_id": group, "og_id": group, "cds_sha256": allele})
        if not markers:
            continue
        idx = len(matrices) + 1
        matrix_file = f"sample_carriers_{idx}.tsv"
        marker_file = f"sample_carrier_markers_{idx}.tsv"
        def output_rows():
            for sample in species_samples[species]:
                row = {"sample_id": sample}
                for marker in markers:
                    observed = loci[marker["group_id"]].get(sample)
                    row[marker["hap_id"]] = "NA" if observed is None else int(observed == marker["cds_sha256"])
                yield row
        _table(dest / matrix_file, ["sample_id"] + [m["hap_id"] for m in markers], output_rows())
        _table(dest / marker_file, ["hap_id", "group_id", "cds_sha256", "og_id"], markers)
        # Paths are relative to the request so the extracted result can move between hosts.
        # Phenotypes are measured separately. Never fabricate values for unobserved materials.
        request_file = f"effects_request_{idx}.json"
        request = {
            "module": "effect_pipeline",
            "files": [
                {"role": "haplotype", "path": matrix_file},
                {"role": "annotation", "path": marker_file},
                {"role": "phenotype", "path": "phenotypes.tsv"},
            ],
            "input_options": {"hap_encoding": "binary", "phenotype_orientation": "samples_rows",
                              "haplotype_orientation": "samples_rows"},
            "config": {"modules": ["association"], "bayes_backend": "single_trait_eb",
                       "effect_pipeline": {"profile": "custom", "modules": ["posterior_value", "list_risk"]}},
        }
        (dest / request_file).write_text(json.dumps(request, indent=2) + "\n", encoding="utf8")
        matrices.append({"species": species, "file": matrix_file, "marker_file": marker_file,
                         "effects_request": request_file,
                         "summary": {"samples":len(species_samples[species]), "sequence_types":len(markers),
                                     "polymorphic_groups":len({m["group_id"] for m in markers})}})
    return {"status": "generated" if matrices else "no_eligible_calls", "matrices": matrices,
            "encoding": "binary", "missing": "NA", "material_assumption": "user_confirmed_haploid_or_homozygous",
            "excluded_assemblies": [a["assembly"] for a in assemblies if not a["species"]]}


def _export_groups(dest, records, taxa, members):
    source = {(r["species_id"], r["gene_id"], r["protein_id"]): r for r in records}
    genes, seen, copies = [], defaultdict(set), Counter()
    for member in members:
        key = (member["species_id"], member["gene_id"], member["protein_id"])
        record = source[key]
        assembly, species = key[0], taxa[key[0]]
        group = member.get("orthogroup_id") or ""
        if group:
            copies[group, assembly] += 1
            seen[group, species].add(assembly)
        cds = record.get("cds")
        genes.append(dict(group_id=group, assembly=assembly, species=species, gene_id=key[1], protein_id=key[2],
                          protein_sha256=record["protein_sha256"], cds_sha256=record.get("cds_sha256") if cds else "",
                          assignment=member.get("status", "")))
    max_copy = defaultdict(int)
    for (group, assembly), count in copies.items():
        species = taxa[assembly]
        max_copy[group, species] = max(max_copy[group, species], count)
    types = [r for r in genes if r["group_id"] and r["species"] and r["cds_sha256"]
             and len(seen[r["group_id"], r["species"]]) >= 2 and max_copy[r["group_id"], r["species"]] == 1]
    eligible = Counter((r["group_id"], r["species"]) for r in types)
    types = [r for r in types if eligible[r["group_id"], r["species"]] >= 2]
    columns = ["group_id","assembly","species","gene_id","protein_id","protein_sha256","cds_sha256","assignment"]
    _table(dest / "gene_members.tsv", columns, genes)
    counts = Counter(r["group_id"] for r in genes if r["group_id"])
    units = defaultdict(set)
    for (group, assembly) in copies:
        units[group].add(assembly)
    # Equal protein strings give an observable within-cluster correspondence.
    # Repeated copies remain separate; these matches do not assign orthology.
    signatures = defaultdict(list)
    for gene in genes:
        if gene["group_id"]:
            signatures[gene["group_id"], gene["protein_sha256"]].append(gene)
    observed_matches = []
    matched_signatures = Counter()
    for (group, signature), observations in sorted(signatures.items()):
        copy_counts = Counter(gene["assembly"] for gene in observations)
        if len(copy_counts) < 2:
            continue
        matched_signatures[group] += 1
        for gene in observations:
            observed_matches.append({**gene, "assemblies_with_identical_protein":len(copy_counts),
                                     "identical_copies_in_assembly":copy_counts[gene["assembly"]]})
    _table(dest / "group_counts.tsv", ["group_id","proteins","assemblies","shared_protein_sequences"],
           (dict(group_id=g, proteins=n, assemblies=len(units[g]), shared_protein_sequences=matched_signatures[g])
            for g, n in sorted(counts.items())))
    files = ["gene_members.tsv", "group_counts.tsv"]
    if observed_matches:
        _table(dest / "identical_protein_members.tsv",
               ["group_id","protein_sha256","assembly","gene_id","protein_id","assemblies_with_identical_protein","identical_copies_in_assembly"],
               observed_matches)
        files.append("identical_protein_members.tsv")
    if types:
        _table(dest / "within_species_cds_types.tsv", ["group_id","species","assembly","gene_id","protein_id","cds_sha256"], types)
        files.append("within_species_cds_types.tsv")
    return dict(group_count=len(counts), member_count=len(genes), within_species_cds_rows=len(types),
                unassigned=sum(not r["group_id"] for r in genes), preview=genes[:12]), files, types


def compare(dest, payload):
    if payload.get('mode') in ('orthology_tree_support', 'orthology_sequence_evidence', 'orthology_alignment_evidence'):
        from workstation_tree_support import compare_gene_trees
        return compare_gene_trees(dest, payload)
    if 'mode' in payload or 'tree_inputs' in payload:
        raise ValueError('Unknown comparison mode or mixed tree and assembly inputs.')
    from genome_sources import prepare_assembly, package_accessions
    from workstation_orthogroups import infer_orthogroups
    import workstation_extensions as work
    dest = Path(dest)
    from assembly_reciprocal import options, search
    reciprocal, max_e, coverage = options(payload)
    audit_order = payload.get("audit_order", False)
    if type(audit_order) is not bool:
        raise ValueError("audit_order must be true or false.")
    derive = payload.get("derive_carriers", False)
    if not isinstance(derive, bool):
        raise ValueError("derive_carriers must be true or false.")
    assemblies = payload.get("assemblies")
    if not isinstance(assemblies, list) or not assemblies:
        raise input_error('assembly_count')
    records, metadata, inputs, needs = [], [], [], []
    taxa, included, seen = {}, [], set()
    with TemporaryDirectory(prefix="assembly-", dir=dest) as scratch:
        for idx, assembly in enumerate(assemblies, 1):
            if not isinstance(assembly, dict):
                raise input_error('assembly_row')
            base = work.project_name(assembly.get("label")) or f"assembly-{idx}"
            files, provenance = _inputs(assembly, base, work)
            inputs.extend(provenance)
            accessions = package_accessions(files["package"]) if "package" in files else [None]
            if not accessions:
                raise input_error('assembly_archive_empty', base=base)
            declared = work.project_name(assembly.get("taxon"))
            for accession in accessions:
                label = f"{base}/{accession}" if len(accessions) > 1 else base
                if label in seen:
                    raise input_error('assembly_name_duplicate', label=label)
                seen.add(label)
                prepared = prepare_assembly(label, files, profile=assembly.get("profile") or None,
                    workdir=Path(scratch) / str(len(seen)), package_accession=accession, declared_taxon=declared)
                observed = prepared.get("organism") or ""
                if _taxon(declared) and _taxon(observed) and _taxon(declared) != _taxon(observed):
                    raise input_error('assembly_taxon', label=label)
                taxa[label] = _taxon(observed) or _taxon(declared)
                proteins = prepared["records"]
                details = prepared["summary"]
                metadata.append(dict(assembly=label, input_row=base, sample_id=(accession if len(accessions) > 1 else label), accession=accession, organism=observed or declared,
                    species=taxa[label], proteins=len(proteins), summary=details, needs=prepared["needs"]))
                if proteins:
                    records.extend(proteins)
                    included.append(label)
                else:
                    needs.append(dict(assembly=label, requirements=prepared["needs"]))
    if len(metadata) < 2:
        needs.append({"requirements":["another_independent_assembly"], "assembly":metadata[0]["assembly"]})
    files = _export_sequences(dest, records) if records else []
    result = dict(schema="oryvia.comparative_assemblies.v1", assemblies=metadata, inputs=inputs, needs=needs,
        phenotype_requirement="phenotype and carrier/dosage observations matched by sample ID",
        phenotype_analysis_performed=False, included_assemblies=included, files=files,
        execution_status="partial" if needs else "complete", scope="preparation",
        group_count=0, member_count=0, within_species_cds_rows=0)
    types = []
    if len(included) >= 2:
        distinct = [taxa[label] for label in included]
        result["scope"] = ("cross_species_orthogroups" if all(distinct) and len(set(distinct)) == len(distinct)
                           else "assembly_homology_groups")
        members = []
        try:
            proteins = [{k: r[k] for k in ("species_id","gene_id","protein_id","sequence")} for r in records]
            data = infer_orthogroups(proteins, **({"config": {"audit_order": True}} if audit_order else {}))
        except (OSError, RuntimeError) as exc:
            if not reciprocal:
                raise
            result["execution_status"] = "partial"
            result["needs"].append({"requirements":["orthogroup_inference"], "detail":str(exc)})
        else:
            members = data["members"]
            stats, group_files, types = _export_groups(dest, records, taxa, members)
            result.update(stats, method=data["provenance"])
            files.extend(group_files)
            if audit_order:
                from orthogroup_clustering import CONSENSUS_FIELDS
                audit = data["order_sensitivity"]
                _table(dest / "order_sensitivity.tsv", list(audit["rows"][0]), audit["rows"])
                _table(dest / "consensus_blocks.tsv", CONSENSUS_FIELDS, audit["blocks"])
                files.extend(["order_sensitivity.tsv", "consensus_blocks.tsv"])
                result["order_sensitivity"] = audit["summary"]
        if reciprocal:
            try:
                result["reciprocal_protein_search"], extra = search(dest, records, members, max_e, coverage)
            except (OSError, ValueError, RuntimeError, sqlite3.Error, subprocess.SubprocessError) as exc:
                # Both names are reserved products of this run in its private output directory.
                for partial_file in ("reciprocal_protein_pairs.tsv","reciprocal_protein_ties.tsv"):
                    (dest/partial_file).unlink(missing_ok=True)
                result["execution_status"] = "partial"
                result["reciprocal_protein_search"] = dict(status="search_failed", detail=str(exc),
                    max_evalue=float(max_e), min_coverage=float(coverage))
                result["needs"].append({"requirements":["reciprocal_protein_search"], "detail":str(exc)})
            else:
                files.extend(extra)
                from assembly_annotation_check import export_disagreements
                annotations = export_disagreements(dest, records, taxa)
                result["annotation_disagreements"] = annotations
                if annotations["file"]:
                    files.append(annotations["file"])
    elif reciprocal:
        from assembly_reciprocal import PAIR_FIELDS
        _table(dest/"reciprocal_protein_pairs.tsv", PAIR_FIELDS, [])
        files.append("reciprocal_protein_pairs.tsv")
        result["reciprocal_protein_search"] = dict(status="insufficient_assemblies", pairs=0, ties=0,
            tied_query_assembly_groups=0, max_evalue=float(max_e), min_coverage=float(coverage))
    if derive:
        export = _export_carriers(dest, metadata, types)
        result["carrier_export"] = export
        for matrix in export["matrices"]:
            files.extend([matrix["file"], matrix["marker_file"], matrix["effects_request"]])
    return result

