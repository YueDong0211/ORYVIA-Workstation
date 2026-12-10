"""Reuse registered standard files in the original complete analysis engines.

This adapter transfers inputs, never pretends a population job is a legacy run.
The original engines retain their numerical models and declared input bounds.
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import shutil
from contextlib import closing
from pathlib import Path

from genomic_annotation import _vcf_samples
from population_workflow import _table_rows, _is_vcf, _text, _sha, _config, MISSING

MAX_WORKFLOW_VARIANTS = 100000  # Existing generic_workflow bound.
MAX_NATIVE_CELLS = 5000000  # Memory budget for the legacy Python-list dataset.
MAX_WORKFLOW_CELLS = 5000000  # Dense legacy import keeps strings, lists and arrays.
MAX_NATIVE_TEXT = 128 * 1024 ** 2


def _shape(source, config, target):
    path = source['path']
    if _is_vcf(path):
        samples = None
        kept = 0
        records = 0
        with _text(path) as stream:
            for line in stream:
                if line.startswith('#CHROM\t'):
                    samples = _vcf_samples(line, samples)
                    continue
                if line.startswith('#') or not line.strip():
                    continue
                if samples is None:
                    raise ValueError('The VCF has no #CHROM header line.')
                fields = line.rstrip('\r\n').split('\t', 9)
                if len(fields) != 10:
                    raise ValueError('A VCF data line has no sample columns.')
                if fields[9].count('\t') + 1 != len(samples):
                    raise ValueError('A VCF data line has a different number of sample columns from the header.')
                records += 1
                policy = config['vcf_filter_policy']
                if not (policy == 'retain_all' or fields[6] == 'PASS' or
                        policy == 'pass_or_unfiltered' and fields[6] == '.'):
                    continue
                if ',' in fields[4] or fields[4] in ('.', '*') or fields[4].startswith('<'):
                    continue
                if config['dosage_field'] not in fields[8].split(':'):
                    continue
                kept += 1
                _budget(len(samples), kept, target)
        if samples is None or kept == 0:
            raise ValueError('The VCF has no usable biallelic genotype records.')
        return {'sample_n': len(samples), 'variant_n': kept, 'source_records': records, 'format': 'VCF'}
    iterator = _table_rows(path, 'genotype')
    try:
        header = next(iterator)
        variants = len(header) - 1
        _budget(1, variants, target)
        seen = set()
        for row in iterator:
            if len(row) != len(header) or not row[0].strip() or row[0].strip() in seen:
                raise ValueError('The genotype matrix needs one row per unique sample, each with as many columns as the header.')
            seen.add(row[0].strip())
            _budget(len(seen), variants, target)
        if not seen:
            raise ValueError('The genotype matrix contains no samples.')
        return {'sample_n': len(seen), 'variant_n': variants, 'format': 'matrix'}
    finally:
        iterator.close()


def _budget(samples, markers, target):
    from engine import dense_cohort_budget
    dense_cohort_budget(samples)
    if markers > MAX_WORKFLOW_VARIANTS:
        raise ValueError('The full model accepts at most 100,000 markers at a time. The uploaded file is kept.'
                         'Run the blocked GLM on large tables, or prepare a marker set for a defined region and use the full model or the cluster workflow. Markers are never subsampled automatically.')
    if target == 'native' and samples * markers > MAX_NATIVE_CELLS:
        raise ValueError('The native Bayesian model loads the whole dataset into memory, and this input exceeds 5,000,000 sample × marker cells.'
                         'The uploaded file is kept. Run the blocked GLM or choose a defined region; markers are never removed silently.')
    if target == 'workflow' and samples * markers > MAX_WORKFLOW_CELLS:
        raise ValueError('The full GLM/MLM/FarmCPU page imports a dense matrix, and this input exceeds its memory budget of 5,000,000 sample × marker cells.'
                         'The original file is kept. Run the blocked GLM, use the cluster workflow or choose a defined region; nothing is subsampled automatically.')


def _verified(sources):
    for source in sources:
        path = Path(source['path'])
        if path.is_symlink() or not path.is_file():
            raise ValueError('The original upload is unavailable or was replaced by a link.')
        if _sha(path) != source['sha256']:
            raise ValueError('The SHA-256 of the uploaded file has changed. Upload the original file again.')


def _provenance(sources, config, shape):
    return {'schema': 'oryvia.population.continuation.v1', 'name': config['name'],
            'files': [{key: source[key] for key in ('upload_id', 'role', 'name', 'sha256')} for source in sources],
            'shape': shape, 'reference_label': config['reference_label'],
            'reference_context': config.get('reference_context'),
            'assembly_id': config.get('assembly_id'),
            'input_encoding': config['encoding'], 'dosage_field': config['dosage_field'],
            'ploidy': config.get('ploidy') if config['encoding'] == 'dosage' else None,
            'ploidy_applies': config['encoding'] == 'dosage',
            'input_interpretation': ('Literal nominal categories; one-versus-rest indicators, not allele-copy counts. '
                                     'Labels are not reordered, merged, phased or numerically ranked.'
                                     if config['encoding'] == 'categorical' else config['encoding']),
            'unapplied_analysis_settings': {k: config[k] for k in ('maf_min', 'missing_max', 'block_size')},
            'vcf_filter_policy': config['vcf_filter_policy'],
            'transfer_resource_budgets': {'workflow_marker_limit': MAX_WORKFLOW_VARIANTS,
                'workflow_matrix_cells': MAX_WORKFLOW_CELLS, 'native_matrix_cells': MAX_NATIVE_CELLS,
                'meaning': 'Execution-resource bounds for legacy dense/list import; not biological filtering thresholds'},
            'selection': 'All source markers are retained except explicitly selected VCF FILTER/format eligibility; no ranking or subsampling.',
            'settings_scope': 'Original files are reused. Model, QC and posterior settings are reviewed in the complete method page.'}


def _continuation_config(config, target):
    """Check shared settings without coercing categorical labels into dosages."""
    supplied = dict(config or {})
    if supplied.get('encoding') == 'categorical':
        if target != 'native':
            raise ValueError('Category labels (A/T/C/G, AA/AG or numbered categories) belong in the ORYVIA categorical comparison; they cannot be used as allele dosages in the general models.')
        # Validate shared controls using their usual rules, but these QC values
        # are not applied during transfer. Ploidy has no categorical meaning.
        supplied.pop('ploidy', None)
        checked = _config({**supplied, 'encoding': 'binary'})
        checked.update(encoding='categorical', ploidy=None)
        return checked
    checked = _config(supplied)
    if checked['encoding'] == 'dosage' and checked['ploidy'] != 2:
        raise ValueError('The full-model hand-off supports diploid dosages (P = 2) only. Other declared ploidies can use the blocked GLM.'
                         'Values are not rescaled, truncated or rewritten as diploid, and the original upload is kept.')
    return checked


def _table_text(source):
    buffer = io.StringIO(newline='')
    writer = csv.writer(buffer, delimiter='\t', lineterminator='\n')
    iterator = _table_rows(source['path'], source['role'])
    try:
        for index, row in enumerate(iterator):
            writer.writerow(_canonical_row(row, source['role'], index))
            if buffer.tell() > MAX_NATIVE_TEXT:
                raise ValueError('The native Bayesian input table exceeds its 128 MiB text budget. The original upload is kept.')
    finally:
        iterator.close()
    return buffer.getvalue()


def _canonical_row(row, role, index):
    """Preserve identifiers and numbers; standardize declared missing tokens only."""
    clean = [str(value).strip() for value in row]
    if index and role in ('genotype', 'phenotype', 'covariates'):
        clean = clean[:1] + ['NA' if value.lower() in MISSING else value for value in clean[1:]]
    return clean


def _matrix_map_requirements(by_role):
    if 'variant_map' not in by_role:
        return [{'code': 'variant_map', 'message': 'Add a marker map with marker_id, chromosome, position, ref, alt and effect_allele. A carrier-only matrix can go straight to the ORYVIA Bayesian model.'}]
    iterator = _table_rows(by_role['genotype']['path'], 'genotype')
    try: marker_ids = set(next(iterator)[1:])
    finally: iterator.close()
    iterator = _table_rows(by_role['variant_map']['path'], 'variant_map')
    try:
        header = [value.strip() for value in next(iterator)]
        if any(not value for value in header) or len(header) != len(set(header)):
            raise ValueError('Marker map column names must be non-empty and unique.')
        if not {'marker_id', 'chromosome', 'position'} <= set(header):
            raise ValueError('A marker map needs marker_id, chromosome and position.')
        mapped = set()
        for row in iterator:
            if len(row) != len(header):
                raise ValueError('Rows of the marker map have different numbers of columns.')
            item = {key: value.strip() for key, value in zip(header, row)}
            marker = item['marker_id']
            if not marker or marker in mapped or marker not in marker_ids:
                raise ValueError('The marker map has repeated, empty or unknown marker_id values.')
            mapped.add(marker)
            try: position = int(item['position'])
            except ValueError: raise ValueError('Marker map positions must be positive whole numbers.') from None
            if position <= 0 or not item['chromosome']:
                raise ValueError('The marker map needs a chromosome and a positive whole-number position for every marker.')
            if {'ref', 'alt', 'effect_allele'} <= set(header):
                if not item['ref'] or not item['alt'] or item['ref'] == item['alt'] or item['effect_allele'] not in (item['ref'], item['alt']):
                    raise ValueError('The marker map needs different ref and alt alleles, and effect_allele must be one of them: ' + marker)
        missing_ids = marker_ids - mapped
        if missing_ids:
            raise ValueError('The marker map does not cover every genotype marker (' + str(len(missing_ids)) + ' missing, for example ' +
                             '、'.join(sorted(missing_ids)[:5]) + '). Complete the marker map; columns are never removed to fit an incomplete map.')
        missing = sorted({'ref', 'alt', 'effect_allele'} - set(header))
        return ([{'code': 'variant_map_alleles', 'message': 'The marker map for the general models also needs the columns: ' + '、'.join(missing) + '. The data source must declare which allele the dosage counts.'}]
                if missing else [])
    finally:
        iterator.close()


def prepare_native(sources, config):
    """Return a genuine io_tables dataset for server-side registration only."""
    from io_tables import load_dataset
    config = _continuation_config(config, 'native')
    by_role = {s['role']: s for s in sources}
    if config['encoding'] == 'categorical' and _is_vcf(by_role['genotype']['path']):
        raise ValueError('The categorical comparison needs a sample × marker label matrix. Read a VCF as GT/DS at its declared ploidy; it cannot serve as a category matrix.')
    shape = _shape(by_role['genotype'], config, 'native')
    _verified(sources)
    files = {role: {'filename': role + '.tsv', 'text': _table_text(by_role[role])}
             for role in ('phenotype', 'covariates') if role in by_role}
    annotations = None
    if shape['format'] == 'VCF':
        if config['encoding'] != 'dosage':
            raise ValueError('Converting a VCF for the native Bayesian model uses its 0/1/2 dosages. Choose dosage; set carrier coding explicitly on the full-model page.')
        from genomic_annotation import parse_vcf
        genotype = parse_vcf(by_role['genotype']['path'], dosage_field=config['dosage_field'],
                             max_variants=shape['variant_n'], filter_policy=config['vcf_filter_policy'], require_integer_ds=True)
        buffer = io.StringIO(newline='')
        writer = csv.writer(buffer, delimiter='\t', lineterminator='\n')
        writer.writerow(['sample_id', *[v['marker_id'] for v in genotype['variants']]])
        for i, sid in enumerate(genotype['sample_ids']):
            writer.writerow([sid, *['NA' if row[i] is None else row[i] for row in genotype['dosages']]])
        files['haplotype'] = {'filename': 'vcf_dosage.tsv', 'text': buffer.getvalue()}
        annotations = genotype['variants']
        if len(annotations) != shape['variant_n'] or len(genotype['sample_ids']) != shape['sample_n']:
            raise ValueError('The full VCF parse and the preflight disagree on the number of samples or markers.')
    else:
        files['haplotype'] = {'filename': 'genotype.tsv', 'text': _table_text(by_role['genotype'])}
    options = {'hap_encoding': config['encoding'], 'phenotype_orientation': 'samples_rows',
               'haplotype_orientation': 'samples_rows'}
    try:
        dataset = load_dataset(files, options, categorical_cell_budget=MAX_NATIVE_CELLS)
    except ValueError as error:
        if 'invalid for explicit dosage encoding' in str(error):
            raise ValueError('The native Bayesian per-sample entry accepts whole-number 0/1/2 dosages. Fractional DS values can go through GLM/MLM association followed by posterior effect estimation; the original file is kept, so there is no need to upload it again.') from error
        raise
    if len(dataset['sample_ids']) < 5:
        raise ValueError('The full model needs at least five matched samples. Check sample_id.')
    if annotations is not None:
        by_marker = {v['marker_id']: v for v in annotations}
        for ann in dataset['annotations']:
            value = by_marker[ann['hap_id']]
            ann.update({k: value[k] for k in ('chromosome', 'position', 'ref', 'alt', 'effect_allele')})
    if 'variant_map' in by_role:
        known_markers = {a['source_locus'] for a in dataset['annotations']}
        iterator = _table_rows(by_role['variant_map']['path'], 'variant_map')
        try:
            header = [v.strip() for v in next(iterator)]
            if any(not v for v in header) or len(set(header)) != len(header):
                raise ValueError('Marker map column names must be non-empty and unique.')
            required = {'marker_id', 'chromosome', 'position'}
            if not required <= set(header):
                raise ValueError('A marker map needs marker_id, chromosome and position.')
            mapping = {}
            for row in iterator:
                if len(row) != len(header):
                    raise ValueError('Rows of the marker map have different numbers of columns.')
                item = dict(zip(header, (v.strip() for v in row)));marker = item.pop('marker_id')
                if not marker or marker in mapping or marker not in known_markers:
                    raise ValueError('The marker map has repeated, empty or unknown marker_id values.')
                try: position = int(item['position'])
                except ValueError: raise ValueError('Marker positions must be positive whole numbers.') from None
                if position <= 0 or not item['chromosome'].strip():
                    raise ValueError('The marker map needs a chromosome and a positive whole-number position for every marker.')
                mapping[marker] = {**item, 'position': position}
        finally:
            iterator.close()
        for ann in dataset['annotations']:
            item = mapping.get(ann['source_locus'])
            if item:
                for key in ('chromosome', 'position', 'ref', 'alt', 'effect_allele'):
                    if key in ann and key in item and str(ann[key]) != str(item[key]):
                        raise ValueError('The marker map and the VCF disagree on ' + key + ': ' + ann['hap_id'])
                # Never replace the model's encoding/effect-unit identity.
                keys = ('chromosome', 'position', 'ref', 'alt', 'effect_allele', 'gene_id', 'og_id', 'reference_label')
                if config['encoding'] == 'categorical':
                    # A locus annotation's counted allele is not the effect
                    # allele of an arbitrary category-versus-rest contrast.
                    ann['source_alleles'] = {k: item[k] for k in ('ref', 'alt', 'effect_allele') if k in item}
                    keys = ('chromosome', 'position', 'gene_id', 'og_id', 'reference_label')
                ann.update({k: v for k, v in item.items() if k in keys})
    provenance = _provenance(sources, config, shape)
    if annotations is not None:
        provenance['vcf_qc'] = genotype['vcf_qc']
    if config['encoding'] == 'categorical':
        provenance['categorical_expansion'] = dataset['input_report']['categorical_expansion']
        provenance['vcf_filter_policy'] = None
    dataset['input_report']['population_continuation'] = provenance
    dataset['source_hashes']['population_original_files'] = provenance['files']
    return dataset, {'target': 'native', 'status': 'ready', 'name': config['name'],
                     'options': options, 'provenance': provenance, 'requirements': [],
                     'files': {('haplotype' if s['role'] == 'genotype' else s['role']):
                               {'filename': s['name'], 'server_managed': True, 'source_upload_id': s['upload_id'], 'sha256': s['sha256']}
                               for s in sources}}


def prepare_workflow(sources, config, workspace):
    """Register real legacy upload IDs after bounded preflight, without HTTP copies."""
    from genomic_annotation import classify_source
    from workstation_extensions import safe_name
    config = _continuation_config(config, 'workflow')
    by_role = {s['role']: s for s in sources}
    shape = _shape(by_role['genotype'], config, 'workflow')
    _verified(sources)
    requirements = []
    if shape['format'] == 'matrix':
        requirements.extend(_matrix_map_requirements(by_role))
        if config['encoding'] == 'binary':
            requirements.append({'code': 'carrier_encoding', 'message': 'This is a 0/1 carrier matrix; the ORYVIA Bayesian model estimates carrier effects directly. The general SNP models need original dosages and allele definitions; carrier coding cannot stand in for 0/1/2 dosages.'})
    if 'covariates' in by_role:
        iterator = _table_rows(by_role['covariates']['path'], 'covariates')
        try:
            next(iterator)
            if any(any(str(value).strip().lower() in MISSING for value in row[1:]) for row in iterator):
                requirements.append({'code': 'complete_covariates', 'message': 'The full model needs complete covariate values. Decide how to handle missing covariates, or upload a covariate table with complete cases only. The original file is kept and nothing is imputed.'})
        finally: iterator.close()
    records = []
    inventory = []
    upload_root = Path(workspace) / 'uploads'
    upload_root.mkdir(parents=True, exist_ok=True)
    if upload_root.is_symlink() or getattr(upload_root, 'is_junction', lambda: False)():
        raise ValueError('The model upload folder cannot be an external link.')
    for source in sources:
        normalize = not _is_vcf(source['path'])
        suffix = '.tsv' if normalize else ''.join(Path(source['name']).suffixes)
        stem = Path(source['name']).name.split('.')[0][:100]
        try: name = safe_name(source['role'] + '_' + stem + suffix)
        except ValueError: name = source['role'] + '_' + source['upload_id'][:12] + suffix
        revision = ':v2'
        if normalize and source['role'] != 'variant_map':
            mapping = {}
            with closing(_table_rows(source['path'], source['role'], mapping)) as rows:
                next(rows)
            if mapping['sample_id_column'] != {'name': 'sample_id', 'position': 1}:
                # Earlier registrations kept the raw column order of phenotype and covariate tables.
                revision = ':v3'
        key = 'population_' + hashlib.sha256((source['upload_id'] + source['sha256'] + name + revision).encode()).hexdigest()[:32]
        dest = upload_root / key
        if dest.exists() and (dest.is_symlink() or getattr(dest, 'is_junction', lambda: False)()):
            raise ValueError('A registered input folder was replaced by a link.')
        dest.mkdir(exist_ok=True)
        target = dest / name
        meta_path = dest / 'meta.json'
        if meta_path.exists():
            meta = json.loads(meta_path.read_text(encoding='utf-8'))
            if target.is_symlink() or not target.is_file() or _sha(target) != meta.get('sha256'):
                raise ValueError('A registered input copy has changed. Check the workstation folder.')
        else:
            temporary = dest / 'transfer.part'
            try:
                if normalize:
                    iterator = _table_rows(source['path'], source['role'])
                    try:
                        with temporary.open('w', encoding='utf-8', newline='') as handle:
                            writer = csv.writer(handle, delimiter='\t', lineterminator='\n')
                            for index, row in enumerate(iterator):
                                writer.writerow(_canonical_row(row, source['role'], index))
                    finally: iterator.close()
                else:
                    shutil.copyfile(source['path'], temporary)
                temporary.replace(target)
                meta = {'name': name, 'size': target.stat().st_size, 'received': target.stat().st_size,
                        'status': 'complete', 'sha256': _sha(target),
                        'population_source': {k: source[k] for k in ('upload_id', 'name', 'sha256', 'role')},
                        'transfer': 'standard_table_tsv_declared_missing_as_NA' if normalize else 'byte_identical_copy'}
                meta_path.write_text(json.dumps(meta, ensure_ascii=False), encoding='utf-8')
            finally:
                temporary.unlink(missing_ok=True)
        record = {'upload_id': key, 'name': name, 'role': source['role'], 'sha256': meta['sha256'],
                  'size': meta['size'], 'original_name': source['name']}
        info = classify_source(target)
        records.append(record);inventory.append({**info, 'upload_id': key, 'role': source['role']})
    reference = config.get('reference_context') or {}
    for item in reference.get('files', []):
        record = {key: item[key] for key in ('upload_id', 'name', 'role')}
        if record['name'] in {r['name'] for r in records}:
            raise ValueError('A reference file has the same name as an analysis input. Give the reference file its own name.')
        records.append(record)
        original = upload_root / record['upload_id'] / record['name']
        inventory.append({**classify_source(original), **record})
    context = {key: config[key] for key in ('reference_label', 'dosage_field', 'vcf_filter_policy')}
    context.update(reference_context=reference, assembly_id=config.get('assembly_id'),
                   input_encoding=config['encoding'])
    if config.get('traits') is not None:
        context['traits'] = config['traits']
    return {'target': 'workflow', 'status': 'needs_input' if requirements else 'ready',
            'name': config['name'], 'files': records, 'inventory': inventory,
            'requirements': requirements, 'context': context,
            'provenance': _provenance(sources, config, shape)}
