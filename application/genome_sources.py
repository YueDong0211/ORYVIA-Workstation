"""Read plant assembly annotations into traceable representative coding records."""

from collections import Counter, defaultdict
from pathlib import Path, PurePosixPath
from urllib.parse import unquote
import gzip
import hashlib
import json
import re
import shutil
import tempfile
import zipfile

from Bio import SeqIO
from Bio.Data.CodonTable import TranslationError
from Bio.Seq import Seq, UndefinedSequenceError
from Bio.SeqFeature import ExactPosition

AA = frozenset("ACDEFGHIKLMNPQRSTVWYBXZJUO")
DNA = frozenset("ACGT")
REFERENCE = {
    "genbank": "https://www.insdc.org/submitting-standards/feature-table/",
    "gff3": "https://github.com/The-Sequence-Ontology/Specifications/blob/master/gff3.md",
    "ncbi_gff3": "https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/file-formats/annotation-files/about-ncbi-gff3/",
    "genome_packages": "https://www.ncbi.nlm.nih.gov/datasets/docs/v2/reference-docs/data-packages/genome/",
}


def _text(path):
    with Path(path).open("rb") as f:
        compressed = f.read(2) == b"\x1f\x8b"
    return (
        gzip.open(path, "rt", encoding="utf-8-sig")
        if compressed
        else Path(path).open(encoding="utf-8-sig")
    )


def _digest(text):
    return hashlib.sha256(text.encode("ascii")).hexdigest()


def _first(qualifiers, key, default=""):
    value = qualifiers.get(key)
    return value[0] if value else default


def _compartment(statement):
    txt = statement.lower()
    if any(tag in txt for tag in ("chloroplast", "plastid", "plastome")):
        return "plastid"
    if "mitochond" in txt:
        return "mitochondrion"
    if "nuclear" in txt or "chromosome" in txt:
        return "nuclear"
    return "unspecified"


PROFILE_SPECIES = {
    "arabidopsis": "Arabidopsis thaliana",
    "rice": "Oryza sativa",
    "maize": "Zea mays",
}


def _fasta_organism(rec):
    declared = re.search(r"\[(?:organism|species)=([^\]]+)\]", rec.description, re.I)
    if declared:
        return declared.group(1).strip()
    # Accession-qualified RefSeq descriptions can begin with an exact supported binomial.
    # Arbitrary descriptions, filenames, sample identifiers and genus fragments are insufficient.
    if not re.fullmatch(r"(?:NC|NT|NW|NZ)_[A-Za-z0-9]+\.\d+", rec.id):
        return ""
    title = rec.description[len(rec.id):].lstrip()
    for species in PROFILE_SPECIES.values():
        if re.match(re.escape(species) + r"\b", title, re.I):
            return species
    return ""


def _profile_for(organisms):
    if not organisms:
        return None
    for profile, species in PROFILE_SPECIES.items():
        if all(re.match(re.escape(species) + r"\b", name, re.I) for name in organisms):
            return profile
    return None


def _foreign_profile(profile, organisms):
    species = PROFILE_SPECIES.get(profile)
    if not species:
        return False
    genus = species.split()[0].casefold()
    # Only decide a mismatch for a declared species with a full binomial.
    return any(re.match(r"^[A-Z][a-z]+ [a-z][a-z-]+\b", name)
               and name.split()[0].casefold() != genus for name in organisms)


def _protein(raw):
    peptide = str(raw).upper().removesuffix("*")
    return peptide if peptide and set(peptide) <= AA else ""


def _record(assembly, gene, protein_id, protein, dna=None, **metadata):
    return dict(
        species_id=assembly,
        gene_id=gene,
        protein_id=protein_id,
        sequence=protein,
        protein_sha256=_digest(protein),
        cds=dna,
        cds_sha256=_digest(dna) if dna else None,
        **metadata,
    )


def _coding(dna, table, partial, curated="", special=False):
    """Keep complete, unambiguous coding signatures only when translation is supported."""
    curated = _protein(curated)
    dna = str(dna).upper() if dna is not None else ""
    if not dna:
        return curated, None, "coding_sequence_unavailable"
    try:
        # Terminal stops and alternative initiation codons use the declared code.
        translated = str(Seq(dna).translate(table=table, cds=True))
        complete = True
    except (TranslationError, ValueError, KeyError):
        complete = False
        frame = dna[: len(dna) // 3 * 3]
        try:
            translated = str(Seq(frame).translate(table=table)) if frame else ""
        except (TranslationError, ValueError, KeyError):
            return curated, None, "unknown_genetic_code_or_invalid_sequence"
    protein = _protein(translated)
    if special:
        return curated, None, "annotation_declares_exception_or_editing"
    if curated and curated != protein:
        return curated, None, "annotated_protein_differs_from_reference_translation"
    protein = curated or protein
    if not protein:
        return "", None, "unresolved_translation"
    if partial or not complete:
        return protein, None, "partial_or_unconfirmed_cds_boundaries"
    if not set(dna) <= DNA:
        return protein, None, "ambiguous_coding_bases"
    return protein, dna, "complete_translation_consistent"


def _faa_records(path, assembly, counts, organisms):
    rows = []
    seen = set()
    with _text(path) as f:
        for rec in SeqIO.parse(f, "fasta"):
            counts["protein_records_read"] += 1
            p = _protein(rec.seq)
            if not p:
                counts["unusable_amino_acid_record"] += 1
                continue
            if rec.id in seen:
                raise ValueError("Duplicated FASTA protein identifier: " + rec.id)
            seen.add(rec.id)
            kv = dict(re.findall(r"\[([\w-]+)=([^\]]+)\]", rec.description))
            explicit = kv.get("locus_tag") or kv.get("gene_id")
            gene = explicit or rec.id
            if kv.get("organism"):
                organisms.add(kv["organism"])
            elif rec.description.endswith("]"):
                name = re.search(r"\[([^\[\]=]+)\]$", rec.description)
                if name:
                    organisms.add(name.group(1))
            rows.append(
                _record(
                    assembly,
                    gene,
                    kv.get("protein_id", rec.id),
                    p,
                    gene_id_source="explicit_locus" if explicit else "protein_record_proxy",
                    compartment=_compartment(kv.get("organelle", "")),
                    coding_status="amino_acid_input_only",
                    source="protein_fasta",
                )
            )
    return rows


def _genbank(path, assembly, counts, organisms, accessions, compartments):
    rows = []
    with _text(path) as f:
        for rec in SeqIO.parse(f, "genbank"):
            counts["contigs_read"] += 1
            counts["assembled_bases"] += len(rec)
            accessions.append(rec.id)
            if rec.annotations.get("organism"):
                organisms.add(rec.annotations["organism"])
            organelle = next(
                (
                    _first(ft.qualifiers, "organelle")
                    for ft in rec.features
                    if ft.type == "source" and ft.qualifiers.get("organelle")
                ),
                "",
            )
            compartment = _compartment(organelle or rec.description)
            compartments.add(compartment)
            indexed = defaultdict(list)
            for ft in rec.features:
                if ft.type == "gene" and ft.location is not None:
                    symbol = _first(ft.qualifiers, "gene")
                    if symbol:
                        indexed[symbol].append(ft)
            for ft in rec.features:
                if ft.type != "CDS":
                    continue
                counts["cds_features_read"] += 1
                q = ft.qualifiers
                if "pseudo" in q or "pseudogene" in q or ft.location is None:
                    counts["pseudo_or_unlocated_cds"] += 1
                    continue
                location = ft.location
                symbol = _first(q, "gene")
                gene = _first(q, "locus_tag")
                gene_source = "locus_tag"
                if not gene:
                    matching = [
                        g
                        for g in indexed.get(symbol, [])
                        if g.location.strand == location.strand
                        and int(g.location.start) <= int(location.start)
                        and int(g.location.end) >= int(location.end)
                    ]
                    if len(matching) == 1:
                        g = matching[0]
                        gene = (
                            _first(g.qualifiers, "locus_tag") or f"{rec.id}:{symbol}:{g.location}"
                        )
                        gene_source = "annotated_gene_location"
                    else:
                        gene = f"{rec.id}:CDS:{location}"
                        gene_source = "cds_location_proxy"
                pid = _first(q, "protein_id") or f"{rec.id}:CDS:{location}"
                try:
                    offset = int(_first(q, "codon_start", "1")) - 1
                    table = int(_first(q, "transl_table", "1"))
                    if offset not in (0, 1, 2):
                        raise ValueError("invalid codon_start")
                    dna = str(ft.extract(rec.seq))[offset:]
                except (ValueError, KeyError, UndefinedSequenceError):
                    dna, table, offset = None, 1, 0
                partial = offset != 0 or any(
                    not isinstance(b, ExactPosition)
                    for part in location.parts
                    for b in (part.start, part.end)
                )
                pep, cds, status = _coding(
                    dna,
                    table,
                    partial,
                    _first(q, "translation"),
                    any(k in q for k in ("transl_except", "exception", "ribosomal_slippage")),
                )
                counts[status] += 1
                if pep:
                    rows.append(
                        _record(
                            assembly,
                            gene,
                            pid,
                            pep,
                            cds,
                            gene_id_source=gene_source,
                            compartment=compartment,
                            contig=rec.id,
                            source="genbank_cds",
                            gene_symbol=symbol or None,
                            coding_status=status,
                            translation_table=table,
                        )
                    )
    return rows


def _attrs(field):
    out = {}
    for item in field.rstrip(";").split(";"):
        if not item:
            continue
        if "=" not in item:
            raise ValueError("GFF3 attributes must be key=value.")
        key, value = item.split("=", 1)
        out[key] = [unquote(x) for x in value.split(",")]
    return out


def _gff_annotations(path, counts, organisms):
    genes, parents, features, regions = {}, {}, [], {}
    with _text(path) as f:
        for lineno, line in enumerate(f, 1):
            if line.startswith("##FASTA"):
                break
            if line.startswith("#") or not line.strip():
                continue
            p = line.rstrip("\r\n").split("\t")
            if len(p) != 9:
                raise ValueError(f"Expected 9 GFF3 columns on line {lineno}.")
            contig, kind = unquote(p[0]), p[2].lower()
            q = _attrs(p[8])
            fid = _first(q, "ID")
            if kind in ("gene", "pseudogene") and fid:
                genes[fid] = (q, kind == "pseudogene" or _first(q, "pseudo") == "true")
            elif kind in ("mrna", "transcript", "rna", "primary_transcript") and fid:
                parents[fid] = q.get("Parent", [])
            elif kind == "region":
                part = _first(q, "organelle") or _first(q, "genome")
                if part:
                    regions[contig] = _compartment(part)
                if _first(q, "organism"):
                    organisms.add(_first(q, "organism"))
            elif kind == "cds":
                counts["cds_features_read"] += 1
                features.append((contig, int(p[3]), int(p[4]), p[6], p[7], q, lineno))
    return genes, parents, features, regions


def _link_annotated_proteins(path, proteins, counts, organisms, compartments):
    genes, parents, features, regions = _gff_annotations(path, counts, organisms)
    compartments.update(regions.values())
    loci = defaultdict(set)
    for contig, _, _, _, _, attrs, _ in features:
        protein = _first(attrs, "protein_id") or _first(attrs, "ID")
        if not protein or _first(attrs, "pseudo") == "true":
            continue
        for owner in attrs.get("Parent", []):
            for family in parents.get(owner, [owner] if owner in genes else []):
                if family not in genes:
                    continue
                gene, pseudo = genes[family]
                if not pseudo:
                    locus = _first(gene, "locus_tag") or family
                    loci[protein].add((contig, locus, _first(gene, "gene")))
    for record in proteins:
        matches = loci.get(record["protein_id"], set())
        if len(matches) != 1:
            counts["ambiguous_gff_protein_links" if matches else "unlinked_gff_protein_records"] += 1
            if matches:
                record["gene_id"] = record["protein_id"]
                record["gene_id_source"] = "protein_record_proxy"
            continue
        contig, locus, symbol = next(iter(matches))
        if record["gene_id_source"] == "explicit_locus" and record["gene_id"] != locus:
            counts["conflicting_gff_protein_locus"] += 1
            record["source_gene_id"] = record["gene_id"]
            record["gene_id"] = record["protein_id"]
            record["gene_id_source"] = "protein_record_proxy"
            continue
        record.update(gene_id=locus, gene_symbol=symbol or None, gene_id_source="gff3_protein_identifier_to_gene",
                      contig=contig, compartment=regions.get(contig, record["compartment"]),
                      source="protein_fasta_with_gff3_parent")
        counts["linked_gff_protein_records"] += 1
    return proteins


def _gff(path, genome, assembly, counts, organisms, accessions, compartments, external):
    genes, parents, features, regions = _gff_annotations(path, counts, organisms)
    grouped = defaultdict(list)
    for contig, start, end, strand, phase, q, line in features:
        pid = _first(q, "protein_id")
        links = q.get("Parent", []) or [pid or _first(q, "ID")]
        for owner in links:
            if not owner:
                counts["cds_without_parent_or_id"] += 1
                continue
            # One transcript can have multiple annotated protein products.
            key = (owner, pid or (_first(q, "ID") if owner in genes else ""))
            grouped[key].append((contig, start, end, strand, phase, q, line))
    by_contig = defaultdict(list)
    for key, parts in grouped.items():
        if len({s[0] for s in parts}) != 1:
            counts["cross_contig_cds_needs_curated_translation"] += 1
            continue
        by_contig[parts[0][0]].append((key, parts))
    seen = set()
    rows = []
    with _text(genome) as f:
        for rec in SeqIO.parse(f, "fasta"):
            if rec.id in seen:
                raise ValueError("Duplicated genomic FASTA sequence identifier: " + rec.id)
            seen.add(rec.id)
            accessions.append(rec.id)
            if name := _fasta_organism(rec):
                organisms.add(name)
            counts["contigs_read"] += 1
            counts["assembled_bases"] += len(rec)
            compartment = regions.get(rec.id, _compartment(rec.description))
            compartments.add(compartment)
            for (owner, pid), parts in by_contig.pop(rec.id, []):
                q = parts[0][5]
                family = parents.get(owner, [owner] if owner in genes else [])
                if len(family) > 1:
                    counts["transcript_has_multiple_parent_genes"] += 1
                    continue
                gene_attr, pseudo = genes.get(family[0], ({}, False)) if family else ({}, False)
                if pseudo or any(_first(v[5], "pseudo") == "true" for v in parts):
                    counts["pseudo_or_unlocated_cds"] += 1
                    continue
                gene = _first(gene_attr, "locus_tag") or (
                    family[0] if family else _first(q, "locus_tag") or owner
                )
                protein_id = pid or _first(q, "protein_id") or _first(q, "ID") or owner
                curated = external.get(protein_id, "")
                st = parts[0][3]
                parts.sort(key=lambda r: r[1], reverse=st == "-")
                error = ""
                if st not in ("+", "-") or any(
                    x[3] != st or not 1 <= x[1] <= x[2] <= len(rec) for x in parts
                ):
                    error = "invalid_strand_or_bounds"
                intervals = sorted((x[1], x[2]) for x in parts)
                if any(b[0] <= a[1] for a, b in zip(intervals, intervals[1:])):
                    error = "overlapping_cds_parts_require_curated_annotation"
                dna = []
                length = 0
                for j, (_, a, b, _, phase, attrs, _) in enumerate(parts):
                    if error:
                        break
                    if phase not in ("0", "1", "2") or (j and int(phase) != (-length) % 3):
                        error = "inconsistent_or_missing_cds_phase"
                        break
                    part = rec.seq[a - 1 : b]
                    if st == "-":
                        part = part.reverse_complement()
                    if j == 0:
                        part = part[int(phase) :]
                    dna.append(str(part))
                    length += len(part)
                declared_tables = {t for part in parts for t in part[5].get("transl_table", [])}
                table = None
                if len(declared_tables) > 1:
                    error = "inconsistent_translation_tables"
                elif declared_tables:
                    try:
                        table = int(next(iter(declared_tables)))
                    except ValueError:
                        error = "invalid_translation_table"
                elif compartment == "mitochondrion":
                    error = "mitochondrial_translation_table_unspecified"
                else:
                    table = 11 if compartment == "plastid" else 1
                table_source = (
                    "annotated"
                    if declared_tables
                    else (
                        "land_plant_plastid_default"
                        if compartment == "plastid"
                        else "standard_code_default"
                    )
                )
                partial = parts[0][4] != "0" or any(
                    _first(v[5], "partial") == "true"
                    or any(k in v[5] for k in ("start_range", "end_range"))
                    for v in parts
                )
                exception = any(
                    any(k in v[5] for k in ("transl_except", "exception", "ribosomal_slippage"))
                    for v in parts
                )
                if error:
                    pep, cds, status = curated, None, error
                else:
                    pep, cds, status = _coding("".join(dna), table, partial, curated, exception)
                counts[status] += 1
                if pep:
                    rows.append(
                        _record(
                            assembly,
                            gene,
                            protein_id,
                            pep,
                            cds,
                            gene_id_source="annotated_parent" if family else "cds_parent_proxy",
                            compartment=compartment,
                            contig=rec.id,
                            source="gff3_cds",
                            gene_symbol=_first(gene_attr, "gene") or None,
                            coding_status=status,
                            translation_table=table,
                            translation_table_source=table_source if table is not None else None,
                        )
                    )
    counts["unmatched_cds_contigs"] += len(by_contig)
    counts["unmatched_cds_transcripts"] += sum(map(len, by_contig.values()))
    return rows


def _file_role(filename, filetype=""):
    base = filename.lower().removesuffix(".gz")
    type_ = str(filetype).upper()
    if base.endswith((".gbff", ".gbk", ".gb")):
        return "genbank"
    if base.endswith((".gff3", ".gff")):
        return "gff3"
    if base.endswith((".faa", ".pep")) or type_ == "PROTEIN_FASTA":
        return "proteins"
    if base.endswith((".fna", ".fa", ".fasta")) and not any(
        x in base.rsplit("/", 1)[-1]
        for x in ("cds_from", "rna_from", "rna.fna", "cds.fna", "rna.fa")
    ):
        return "genome"
    return None


def _packages(z):
    names = z.namelist()
    members = set(names)
    if len(members) != len(names):
        raise ValueError("Duplicate ZIP member name in assembly package.")
    catalog = [n for n in names if PurePosixPath(n).name == "dataset_catalog.json"]
    if len(catalog) != 1:
        raise ValueError("Use an NCBI Datasets genome package with one dataset_catalog.json.")
    info = z.getinfo(catalog[0])
    if info.file_size > 64 * 1024**2:
        raise ValueError("Genome package catalog is too large to parse.")
    cat = json.loads(z.read(info))
    root = PurePosixPath(catalog[0]).parent
    archives = {}
    for rec in cat.get("assemblies", []):
        acc = rec.get("accession", "")
        if not acc:
            continue
        if acc in archives:
            raise ValueError("Duplicate assembly accession in package catalog.")
        roles = {}
        for row in rec.get("files", []):
            raw = row.get("filePath", "")
            pp = PurePosixPath(raw)
            if not raw:
                continue
            if pp.is_absolute() or ".." in pp.parts or "\\" in raw:
                raise ValueError("Invalid relative path in assembly package catalog.")
            role = _file_role(raw, row.get("fileType", ""))
            if not role:
                continue
            choices = [p for p in ((root / pp).as_posix(), raw) if p in members]
            if not choices:
                continue
            if role in roles and roles[role] != choices[0]:
                raise ValueError("Multiple candidate files for assembly role " + role)
            roles[role] = choices[0]
        archives[acc] = roles
    if not archives:
        raise ValueError("No accession-labelled assemblies in the NCBI package.")
    organisms = {}
    report = (root / "assembly_data_report.jsonl").as_posix()
    if report in names:
        with z.open(report) as f:
            for line in f:
                if not line.strip():
                    continue
                raw = json.loads(line)
                name = (raw.get("organism") or {}).get("organismName", "")
                if name:
                    organisms[raw.get("accession", "")] = name
    return archives, organisms


def package_accessions(path):
    with zipfile.ZipFile(path) as z:
        return list(_packages(z)[0])


def _representatives(rows, counts):
    contigs = defaultdict(set)
    for rec in rows:
        if rec.get("contig"):
            contigs[rec["gene_id"]].add(rec["contig"])
    ambiguous = {gene for gene, loci in contigs.items() if len(loci) > 1}
    if ambiguous:
        counts["gene_ids_occurring_on_multiple_contigs"] = len(ambiguous)
    grouped = defaultdict(list)
    for rec in rows:
        if rec["gene_id"] in ambiguous:
            rec["source_gene_id"] = rec["gene_id"]
            rec["gene_id"] = f"{rec['contig']}::{rec['gene_id']}"
        grouped[rec["gene_id"]].append(rec)
    result = []
    for _, isoforms in sorted(grouped.items()):
        ordered = sorted(
            isoforms,
            key=lambda r: (
                r["coding_status"] != "complete_translation_consistent",
                -len(r["sequence"]),
                r["protein_id"],
                r["protein_sha256"],
            ),
        )
        rec = ordered[0]
        rec["annotated_product_count"] = len(ordered)
        result.append(rec)
    counts["discarded_alternative_products"] = len(rows) - len(result)
    return result


def _embedded_fasta(gff, target):
    with _text(gff) as source:
        if not any(line.rstrip() == "##FASTA" for line in source):
            return False
        with target.open("w", encoding="utf-8") as out:
            shutil.copyfileobj(source, out, length=1024**2)
    return True


def _compare_protein_input(annotations, proteins, counts, needs):
    annotated = defaultdict(set)
    for row in annotations:
        annotated[row["protein_id"]].add(row["sequence"])
    for row in proteins:
        products = annotated.get(row["protein_id"])
        if not products:
            counts["unlinked_supplemental_protein_records"] += 1
        elif row["sequence"] in products:
            counts["matching_supplemental_protein_records"] += 1
        else:
            counts["conflicting_supplemental_protein_records"] += 1
    if counts["conflicting_supplemental_protein_records"]:
        needs.append(
            "Check protein versions: independently supplied peptides disagree with the annotated products at matching identifiers."
        )
    if counts["unlinked_supplemental_protein_records"]:
        needs.append(
            "Some supplemental protein accessions have no matching annotation. Check their assembly and annotation versions."
        )


def _taxon_conflict(organisms, declared):
    if not declared:
        return False

    def binomial(name):
        match = re.match(r"^([A-Za-z]+) ([A-Za-z][a-z-]+)\b", name)
        return match.group(0).casefold() if match else None

    expected = binomial(declared)
    observed = {taxon for name in organisms if (taxon := binomial(name))}
    return bool(expected and observed and observed != {expected})


def prepare_assembly(label, files, *, profile=None, workdir, package_accession=None, declared_taxon=None):
    """Prepare one labelled assembly, retaining provenance and observable coding scope."""
    if not isinstance(label, str) or not label.strip():
        raise ValueError("Assembly label must be nonempty.")
    if declared_taxon is not None and not isinstance(declared_taxon, str):
        raise ValueError("A declared taxon must be a name.")
    declared_taxon = (declared_taxon or "").strip()
    if profile is not None and not isinstance(profile, str):
        raise ValueError("A prediction profile must be a registered name.")
    profile = (profile or "").strip().casefold() or None
    paths = {k: Path(v) for k, v in files.items() if v is not None}
    supported = {"package", "genome", "genbank", "gff3", "proteins"}
    if set(paths) - supported:
        raise ValueError("Unknown assembly input role.")
    work = Path(workdir)
    work.mkdir(parents=True, exist_ok=True)
    needs = []
    counts = Counter()
    organisms = set()
    accessions = []
    compartments = set()
    summary = {
        "method": "annotated_coding_products",
        "assembly_label": label,
        "declared_taxon": declared_taxon or None,
        "source_roles": sorted(paths),
        "representative_rule": "prefer complete translation-consistent CDS, then longest protein, then protein ID",
        "references": REFERENCE,
    }
    rows = []
    with tempfile.TemporaryDirectory(prefix="oryvia-annotation-", dir=work) as td:
        scratch = Path(td)
        if "package" in paths:
            if len(paths) != 1:
                raise ValueError("Select either a Datasets package or separate assembly files.")
            with zipfile.ZipFile(paths["package"]) as z:
                package, names = _packages(z)
                summary["package_accessions"] = list(package)
                which = package_accession or (next(iter(package)) if len(package) == 1 else None)
                if which is None:
                    needs.append("Select an assembly accession from this multi-assembly package.")
                    selected = {}
                elif which not in package:
                    raise ValueError("Unknown assembly accession in package.")
                else:
                    summary["package_accession"] = which
                    if names.get(which):
                        organisms.add(names[which])
                    selected = package[which]
                summary["package_files"] = selected
                if "genbank" in selected:
                    # The feature table contains its own genomic reference; skip the duplicate genome FASTA.
                    selected = {
                        key: member
                        for key, member in selected.items()
                        if key in ("genbank", "proteins")
                    }
                required_bytes = sum(z.getinfo(member).file_size for member in selected.values())
                if required_bytes > shutil.disk_usage(work).free:
                    raise OSError("Insufficient disk space to read the selected assembly.")
                paths = {}
                for role, member in selected.items():
                    target = scratch / role
                    with z.open(member) as src, target.open("wb") as dst:
                        shutil.copyfileobj(src, dst, 1024**2)
                    paths[role] = target
        if "gff3" in paths and "genome" not in paths and "genbank" not in paths:
            embedded = scratch / "embedded.fna"
            if _embedded_fasta(paths["gff3"], embedded):
                paths["genome"] = embedded
                summary["genome_source"] = "embedded_gff3_fasta"
        proteins = (
            _faa_records(paths["proteins"], label, counts, organisms) if "proteins" in paths else []
        )
        if "genbank" in paths:
            rows = _genbank(paths["genbank"], label, counts, organisms, accessions, compartments)
            summary["annotation_source"] = "genbank"
            if proteins:
                _compare_protein_input(rows, proteins, counts, needs)
        elif "genome" in paths and "gff3" in paths:
            rows = _gff(
                paths["gff3"],
                paths["genome"],
                label,
                counts,
                organisms,
                accessions,
                compartments,
                {p["protein_id"]: p["sequence"] for p in proteins},
            )
            summary["annotation_source"] = "gff3_with_matching_genome"
            if counts["unmatched_cds_contigs"]:
                needs.append(
                    "One or more annotated CDS contig identifiers are absent from the genomic FASTA. Match the reference build and sequence identifiers."
                )
            if counts["annotated_protein_differs_from_reference_translation"]:
                needs.append(
                    "A supplied protein disagrees with the spliced reference translation. Verify assembly, allele and annotation versions."
                )
        elif proteins:
            rows = proteins
            summary["annotation_source"] = "protein_records"
            if "gff3" in paths:
                rows = _link_annotated_proteins(paths["gff3"], proteins, counts, organisms, compartments)
                summary["annotation_source"] = "proteins_with_gff3_links_without_genome"
                needs.append("The supplied proteins can be compared. A matching genome FASTA is needed to recover spliced coding DNA.")
                if counts["ambiguous_gff_protein_links"] or counts["conflicting_gff_protein_locus"] or counts["unlinked_gff_protein_records"]:
                    needs.append("Protein identifiers without a unique consistent GFF3 gene link retain protein-level identity.")
            if "genome" in paths:
                with _text(paths["genome"]) as f:
                    for record in SeqIO.parse(f, "fasta"):
                        counts["contigs_read"] += 1
                        counts["assembled_bases"] += len(record)
                        accessions.append(record.id)
                        if name := _fasta_organism(record):
                            organisms.add(name)
                        compartments.add(_compartment(record.description))
                needs.append(
                    "Coordinate annotations are needed to map these proteins onto the supplied assembly and recover coding sequences."
                )
        elif "genome" in paths:
            with _text(paths["genome"]) as f:
                for rec in SeqIO.parse(f, "fasta"):
                    counts["contigs_read"] += 1
                    counts["assembled_bases"] += len(rec)
                    accessions.append(rec.id)
                    if name := _fasta_organism(rec):
                        organisms.add(name)
                    compartments.add(_compartment(rec.description))
            summary["annotation_source"] = "genome_without_CDS"
            if compartments and compartments <= {"plastid", "mitochondrion"}:
                needs.append(
                    "The sequences are organellar. Supply organelle annotations; the nuclear prediction profile is inapplicable."
                )
            elif not profile:
                needs.append("The assembly needs coding annotations or a plant nuclear prediction profile.")
            elif _taxon_conflict(organisms, declared_taxon):
                summary["prediction_profile_status"] = "declared_taxon_conflicts_with_source"
                needs.append("Declared taxon and reference species disagree. Resolve the labels before selecting a nuclear prediction profile.")
            elif _foreign_profile(profile, organisms | ({declared_taxon} if declared_taxon else set())):
                summary["prediction_profile_status"] = "selected_profile_conflicts_with_declared_organism"
                needs.append("Selected nuclear prediction profile does not match the declared organism. Select a matching profile or provide annotation.")
            elif counts["contigs_read"]:
                summary["prediction_profile_status"] = (
                    "matches_declared_species" if _profile_for(organisms | ({declared_taxon} if declared_taxon else set())) == profile
                    else "user_selected_proxy_or_unverified_species"
                )
                from workstation_orthogroups import predict_plant_genes

                predicted = scratch / "predicted.gff3"
                predictor_input = paths["genome"]
                with predictor_input.open("rb") as f:
                    compressed = f.read(2) == b"\x1f\x8b"
                if compartments & {"plastid", "mitochondrion"}:
                    predictor_input = scratch / "nuclear.fna"
                    with (
                        _text(paths["genome"]) as source,
                        predictor_input.open("w", encoding="utf-8") as out,
                    ):
                        for record in SeqIO.parse(source, "fasta"):
                            if _compartment(record.description) in ("plastid", "mitochondrion"):
                                counts["organellar_contigs_excluded_from_nuclear_prediction"] += 1
                            else:
                                SeqIO.write(record, out, "fasta")
                    needs.append(
                        "Organellar contigs require their own annotation. Nuclear prediction used only the remaining contigs."
                    )
                elif compressed:
                    predictor_input = scratch / "genomic.fna"
                    with gzip.open(paths["genome"], "rb") as a, predictor_input.open("wb") as b:
                        shutil.copyfileobj(a, b)
                try:
                    prediction = predict_plant_genes(
                        predictor_input, profile=profile, output_gff=predicted
                    )
                except (FileNotFoundError, RuntimeError, ValueError) as exc:
                    needs.append("Nuclear prediction: " + str(exc))
                else:
                    summary["prediction"] = {
                        k: v
                        for k, v in prediction.items()
                        if k in ("profile", "engine", "version", "cds_features", "status")
                    }
                    if prediction.get("cds_features"):
                        predicted_counts = Counter()
                        rows = _gff(
                            predicted,
                            predictor_input,
                            label,
                            predicted_counts,
                            organisms,
                            [],
                            compartments,
                            {},
                        )
                        predicted_counts.pop("contigs_read", None)
                        predicted_counts.pop("assembled_bases", None)
                        counts.update(predicted_counts)
                        summary["annotation_source"] = "predicted_nuclear_CDS"
                        for row in rows:
                            row["source"] = "nuclear_model_prediction"
                    else:
                        needs.append(
                            "This prediction produced no coding features. A validated annotation can resolve coverage."
                        )
        elif "gff3" in paths:
            needs.append("The GFF3 needs a matching genomic FASTA for spliced translation.")
        if not rows and proteins and summary.get("annotation_source") != "protein_records":
            rows = proteins
            summary["protein_fallback"] = "supplied_proteins_without_recoverable_CDS"
        if not rows and not needs:
            needs.append(
                "No usable coding products were observed in the supplied source; provide matching annotation or proteins."
            )
    records = _representatives(rows, counts)
    taxon_conflict = _taxon_conflict(organisms, declared_taxon)
    if taxon_conflict and records:
        needs.append("The user-declared taxon disagrees with source metadata. Resolve the labels before interpreting differences among species.")
    summary.update(
        counts=dict(counts),
        representative_records=len(records),
        representatives_with_cds=sum(bool(x["cds"]) for x in records),
        compartments=sorted(compartments),
        sequence_accessions=accessions,
        observed_organism_names=sorted(organisms),
        declared_taxon_conflicts_with_source=taxon_conflict,
        recommended_nuclear_profile=(
            None if taxon_conflict or (compartments and compartments <= {"plastid","mitochondrion"})
            else _profile_for(organisms | ({declared_taxon} if declared_taxon else set()))
        ),
        incomplete_coverage_is_not_gene_absence=True,
        cds_signature_scope="5-prime to 3-prime spliced CDS, including the terminal stop; same amino-acid sequence alone cannot resolve synonymous differences",
    )
    return {
        "records": records,
        "organism": next(iter(organisms)) if len(organisms) == 1 else "",
        "summary": summary,
        "needs": needs,
    }
