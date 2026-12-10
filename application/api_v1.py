"""HTTP adapter for the shared core: /api/v1 resources used by the start page and the Harness.

Resources: files (upload), datasets (recognise + match), plans (Harness settings),
runs (background analyses), results (pages), figures and files (downloads).
Errors always have the shape {"error": {"code", "message", "hint", "retryable"}}.
"""
from __future__ import annotations

import gzip
import hashlib
import json
import re
import statistics
import tempfile
import sys
import threading
import zipfile
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

import numpy as np

from oryvia_core.table_fields import TableProblem
from oryvia_core import CORE_VERSION, association, intake, plan as planning, resources
from oryvia_core.figures import AXIS_LABELS, manhattan_svg, qq_svg
from oryvia_core.pipeline import read_json, write_json
from oryvia_core.runs import ACTIVE, RunStore
import network_gate

ID = re.compile(r'[a-f0-9]{32}')
DOWNLOADS = {'association.tsv': 'results', 'analysis.json': 'results', 'sample_alignment.tsv': 'results',
             'trait_samples.tsv': 'results', 'summary.json': '', 'marker_alleles.tsv': 'inputs',
             'covariates_with_pcs.tsv': 'inputs', 'excluded_samples.tsv': 'results', 'variant_map.tsv': 'inputs'}


# Data types chosen on the left of the input page. GWAS-path types map to intake roles;
# the others are kept with the dataset and routed to the page that analyses them.
TYPE_ROLE = {'genotype': 'genotype', 'haplotype': 'genotype', 'phenotype': 'phenotype', 'covariates': 'covariates',
             'variant_map': 'variant_map', 'gwas_summary': 'gwas_summary', 'marker_file': 'marker_file', 'sample_file': 'sample_file'}
ROUTES = {'kinship': 'view:workflow', 'groups': 'view:workflow', 'environment': 'view:environment-structure',
          'reference': 'view:genomic', 'sequences': 'view:reference-library', 'reads': 'view:read-mapping',
          'trials': 'page:/effect_transfer.html', 'spectra': 'page:/leaf_physiology.html'}
ROUTED_TYPES = set(ROUTES)
ROUTE_LABELS = {
    'kinship': ('Mixed linear model (MLM) with this kinship matrix', '使用该亲缘矩阵的混合线性模型（MLM）'),
    'groups': ('Analyses by sample group', '按样本分组的分析'),
    'environment': ('Genotype × environment interaction', '基因型×环境互作'),
    'reference': ('Loci and candidate genes', '位点与候选基因'),
    'sequences': ('Gene trees and gene families', '基因树与基因家族'),
    'reads': ('FASTQ read alignment', 'FASTQ 读段比对'),
    'trials': ('Marker effects across environments (effect transfer)', '跨环境标记效应（效应迁移）'),
    'spectra': ('Leaf chlorophyll calibration from spectra', '用光谱校准叶绿素'),
}


def routed_capabilities(extra, roles):
    out, seen = [], set()
    for item in extra:
        t = item['type']
        if t in seen:
            continue
        seen.add(t)
        needs_geno = t in ('kinship', 'groups')
        runnable = not needs_geno or {'genotype', 'phenotype'} <= roles
        en, zh = ROUTE_LABELS[t]
        out.append({'id': 'route_' + t, 'runnable': runnable, 'where': ROUTES[t], 'needs': [t] + (['genotype', 'phenotype'] if needs_geno else []),
                    'label': en, 'label_zh': zh, 'files': [e['name'] for e in extra if e['type'] == t]})
    return out


def _error(code, message, hint='', status=400, retryable=False):
    return {'error': {'code': code, 'message': message, 'hint': hint, 'retryable': retryable}}, status


NETWORK_REFUSAL_STATUS = {'NETWORK_OFFLINE': 403, 'NETWORK_HOST_NOT_ALLOWED': 403, 'NETWORK_LOG_UNAVAILABLE': 503}


def _network_refusal(error):
    """The network gate refused a request (ADR-011): the page gets the gate's own code, not invalid_request."""
    return _error(error.code, error.message, status=NETWORK_REFUSAL_STATUS.get(error.code, 403),
                  retryable=error.code == 'NETWORK_LOG_UNAVAILABLE')


def _input_identity(dataset):
    """Use interpreted inputs so a cached analysis identifies the cohort and its dosage scale."""
    files = []
    for card in dataset['files']:
        encoding = card.get('encoding') or {}
        files.append({'sha256': card['sha256'], 'role': card.get('role'), 'format': card.get('format'),
                      'layout': card.get('layout'), 'encoding': encoding.get('encoding'),
                      'ploidy': encoding.get('ploidy'), 'needs_confirmation': encoding.get('needs_confirmation'),
                      'role_set_by_user': bool(card.get('role_set_by_user')), 'transform': card.get('transform'),
                      'library_sizes': card.get('library_sizes')})
    return {'files': files, 'missing_codes': dataset.get('missing_codes'),
            'case_folding': bool((dataset.get('sample_match') or {}).get('case_folding'))}


def _declared_ploidy(value):
    if isinstance(value, int) and not isinstance(value, bool) and value > 0:
        return value
    if isinstance(value, float) and value.is_integer() and value > 0:
        return int(value)
    if isinstance(value, str) and re.fullmatch(r'[0-9]+', value.strip()) and int(value) > 0:
        return int(value)
    raise intake.IntakeError('invalid_ploidy', 'Ploidy must be a positive whole number.')


def _merge_uploads(records, role, directory):
    encodings = {r['encoding'] for r in records if r.get('encoding')}
    ploidies = {r['ploidy'] for r in records if r.get('ploidy') is not None}
    if len(encodings) > 1 or len(ploidies) > 1:
        raise intake.IntakeError('incompatible_genotypes', 'Combined genotype files must use a common encoding and ploidy.')
    directory.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='merge-', dir=directory) as work:
        merged = intake.merge_files(records, role, Path(work))
        path = Path(merged['path'])
        target = directory / (merged['sha256'] + path.suffix)
        # Reordering input columns can change the merged file even if the source hashes are the same.
        if not target.is_file() or intake.sha256(target) != merged['sha256']:
            try:
                path.replace(target)
            except PermissionError:
                if not target.is_file() or intake.sha256(target) != merged['sha256']:
                    raise
        merged['path'] = target
    if encodings:
        merged['encoding'] = encodings.pop()
    if ploidies:
        merged['ploidy'] = ploidies.pop()
    return merged


def _public(dataset):
    """Dataset as sent to the page: no server paths."""
    clean = json.loads(json.dumps(dataset))
    for card in clean.get('files', []):
        card.pop('path', None)
    clean.pop('companions', None)
    return clean


def _plan_overrides(payload):
    """Plan settings from a request: 'overrides' as before, plus the optional 'model' field (GLM or MLM)."""
    overrides = payload.get('overrides')
    if overrides is not None and not isinstance(overrides, dict):
        raise planning.PlanSettingError('overrides', 'Supply settings as an object keyed by parameter name.', kind='object')
    overrides = dict(overrides or {})
    if payload.get('model') is not None:
        overrides['model'] = payload['model']
    return overrides


# Output size and time estimates (plans) and the run-state view.
# OUTPUT_BYTES_PER_ROW is measured by tests/oryvia_api_output_tests.py (test_output_bytes_constant...), which
# runs a synthetic two-table analysis and compares the real files with this value. It is approximate.
OUTPUT_BYTES_PER_ROW = 423
OUTPUT_BASIS = ('approximate: 423 bytes per marker-trait row (association.tsv, results.sqlite and the column files), measured on a '
                'synthetic run of 200 samples, 500 markers and 2 traits; the analysis record and summary (a few tens of '
                'kilobytes) and filesystem overhead are not counted')
RUN_SUMMARY_KEYS = ('sample_n', 'variant_n', 'traits', 'structure', 'plan', 'intake', 'scientific_status',
                    'provenance', 'storage', 'analysis', 'replay', 'core_version', 'schema')
TIMING_RATES_KEPT = 10


def _base_name(name):
    """The file name only: a directory part, with either separator, is removed."""
    return str(name or '').replace(chr(92), '/').split('/')[-1]


def run_summary_view(summary):
    """The summary fields a run status carries (the names of earlier versions are kept)."""
    return {key: summary.get(key) for key in RUN_SUMMARY_KEYS}


def run_inputs(folder):
    """Uploaded files of a run from request.json: role, file name, size and SHA-256. Paths are not returned."""
    request = Path(folder) / 'request.json'
    if not request.is_file():
        return []
    files = (read_json(request).get('dataset') or {}).get('files') or []
    return [{'role': item.get('role'), 'name': _base_name(item.get('name')), 'bytes': item.get('bytes'),
             'sha256': item.get('sha256')} for item in files]


def expected_output(plan, rate):
    """Output bytes and, only with a measured rate for this model, seconds. Absent values are left out."""
    shape = plan.get('input_shape') or {}
    markers, samples = shape.get('markers_estimate'), shape.get('matched_samples')
    traits = len(((plan.get('params') or {}).get('traits') or {}).get('value') or [])
    out, basis = {}, []
    if markers and traits:
        out['bytes'] = int(markers * traits * OUTPUT_BYTES_PER_ROW)
        basis.append(OUTPUT_BASIS)
        if rate and samples:
            out['seconds'] = round(markers * samples * traits / rate, 1)
            basis.append('seconds: measured on this installation from the scan time (analysis.json, elapsed_seconds) of completed runs of model ' +
                         str(plan.get('model')) + ', at ' + format(rate, ',.0f') +
                         ' marker x sample x trait units per second (median of recent runs)')
    if out:
        out['basis'] = '; '.join(basis)
    return out


def timing_rate(profile_path, model):
    """Median measured units per second for a model on this installation, or None when there is none."""
    if not Path(profile_path).is_file():
        return None
    entries = (read_json(profile_path).get('models') or {}).get(model, {}).get('units_per_second') or []
    return statistics.median(entries) if entries else None


def record_timing(profile_path, run_id, model, units, elapsed):
    """Keep the rate of a completed run (units = markers x samples x traits). Each run is recorded once."""
    if not units or not elapsed or elapsed <= 0:
        return
    path = Path(profile_path)
    profile = read_json(path) if path.is_file() else {'models': {}, 'recorded_runs': []}
    if run_id in profile.get('recorded_runs', []):
        return
    entries = profile.setdefault('models', {}).setdefault(model, {'units_per_second': []})['units_per_second']
    entries.append(round(units / elapsed, 3))
    del entries[:-TIMING_RATES_KEPT]
    profile['recorded_runs'] = (profile.get('recorded_runs', []) + [run_id])[-500:]
    path.parent.mkdir(parents=True, exist_ok=True)
    write_json(path, profile)


class ResultNotReady(Exception):
    """The run has not committed its final outputs."""

    def __init__(self, state):
        super().__init__(f'The run is {state}. Final results require a completed run.')
        self.retryable = state in ACTIVE


class TableChanged(Exception):
    """A listed table no longer has the SHA-256 that its index entry records."""


def _table_name_ok(name):
    """A table name is an index key or a relative path inside the run folder: no absolute, drive or '..' parts."""
    text = str(name or '')
    if (not text or len(text) > 512 or chr(0) in text or chr(92) in text or text.startswith('/')
            or re.match(r'[A-Za-z]:', text) or any(part in ('', '.', '..') for part in text.split('/'))):
        raise ValueError('Invalid table name.')
    return text


def saved_result(folder):
    """The saved result document of a run folder: results.json.gz, else results.json in analysis_bundle.zip."""
    folder = Path(folder)
    gz = folder / 'results.json.gz'
    if gz.is_file():
        return json.loads(gzip.decompress(gz.read_bytes()))
    with zipfile.ZipFile(folder / 'analysis_bundle.zip') as archive:
        try:
            return json.loads(archive.read('results.json'))
        except KeyError:
            raise FileNotFoundError('results.json')


def result_table(folder, name):
    """(bytes, sha256, file name) of a table listed in the saved result's tables index.

    name is an index key or an index entry's path; anything else is not found. The listed file must lie inside
    the run folder and keep the SHA-256 recorded for it, otherwise TableChanged is raised.
    """
    key = _table_name_ok(name)
    root = Path(folder).resolve()
    tables = saved_result(root).get('tables')
    if not isinstance(tables, dict):
        raise FileNotFoundError(key)
    entry = tables.get(key)
    if not isinstance(entry, dict):
        entry = next((item for item in tables.values() if isinstance(item, dict) and item.get('path') == key), None)
    if not isinstance(entry, dict) or not str(entry.get('path', '')).endswith('.tsv.gz'):
        raise FileNotFoundError(key)
    target = (root / entry['path']).resolve()
    if not target.is_relative_to(root) or not target.is_file():
        raise FileNotFoundError(key)
    body = target.read_bytes()
    digest = hashlib.sha256(body).hexdigest()
    if digest != entry.get('sha256'):
        raise TableChanged(key)
    return body, digest, target.name


class ApiV1:
    def __init__(self, root, uploads_dir, python=None):
        self.root = Path(root)
        self.uploads = Path(uploads_dir)
        self.base = self.root / 'workspace_data' / 'gwas'
        self.datasets = self.base / 'datasets'
        self.runs = RunStore(self.base / 'runs', self.root, python=python or sys.executable)
        self._resumed = False
        self.timing_profile = self.base / 'timing_profile.json'
        self._timing_lock = threading.Lock()

    # ------------------------------------------------------------ helpers
    def _resume(self):
        if not self._resumed:
            self._resumed = True
            self.runs.ensure_dispatcher()

    def _upload(self, upload_id):
        if not isinstance(upload_id, str) or not ID.fullmatch(upload_id):
            raise intake.IntakeError('invalid_upload', 'Unknown file. Upload it again.')
        folder = self.uploads / upload_id
        receipt_path = folder / 'receipt.json'
        if folder.is_symlink() or not receipt_path.is_file():
            raise intake.IntakeError('invalid_upload', 'The uploaded file is no longer available. Upload it again.')
        receipt = read_json(receipt_path)
        stored = folder / receipt['stored_name']
        if stored.is_symlink() or stored.resolve().parent != folder.resolve() or not stored.is_file():
            raise intake.IntakeError('invalid_upload', 'The uploaded file is no longer available. Upload it again.')
        return {'upload_id': upload_id, 'path': stored, 'name': receipt['name'], 'sha256': receipt['sha256']}

    def _dataset(self, dataset_id):
        if not isinstance(dataset_id, str) or not ID.fullmatch(dataset_id):
            raise intake.IntakeError('invalid_dataset', 'Unknown dataset. Add the files again.')
        path = self.datasets / (dataset_id + '.json')
        if not path.is_file():
            raise intake.IntakeError('invalid_dataset', 'Unknown dataset. Add the files again.')
        dataset = read_json(path)
        # Early releases reused one merged filename for different input orders.
        for card in dataset.get('files', []):
            source = Path(card['path'])
            if source.parent != self.base / 'merged' or not source.name.startswith('merged_'):
                continue
            expected = card['sha256']
            if source.is_file() and intake.sha256(source) == expected:
                continue
            restored = source.with_name(expected + source.suffix)
            if restored.is_file() and intake.sha256(restored) == expected:
                card['path'] = str(restored)
                continue
            raise intake.IntakeError('merged_input_changed',
                                     'The saved merged input no longer matches the registered data.',
                                     'Re-register its original files in the original order before running this analysis.')
        return dataset

    # ------------------------------------------------------------ POST
    def build_dataset(self, payload):
        items = payload.get('files')
        if not isinstance(items, list) or not 1 <= len(items) <= 64:
            raise intake.IntakeError('no_files', 'Add a genotype file and a phenotype file.')
        files, extra, by_role = [], [], {}
        for item in items:
            record = self._upload(item.get('upload_id'))
            data_type = item.get('type') or item.get('role')
            role = TYPE_ROLE.get(data_type)
            if data_type in ROUTED_TYPES:
                extra.append({'upload_id': record['upload_id'], 'name': record['name'], 'type': data_type,
                              'bytes': Path(record['path']).stat().st_size})
                continue
            if role:
                record['role'] = role
            if 'id_column' in item:
                record['id_column'] = item['id_column']
            if item.get('encoding'):
                record['encoding'] = item['encoding']
                if item['encoding'] == 'polyploid_count' and item.get('ploidy') is not None:
                    record['ploidy'] = _declared_ploidy(item['ploidy'])
            by_role.setdefault(record.get('role'), []).append(record) if record.get('role') in intake.MERGEABLE else files.append(record)
        merges = []
        for role, records in by_role.items():
            if len(records) == 1:
                files.append(records[0])
            else:
                merged = _merge_uploads(records, role, self.base / 'merged')
                merges.append(merged['merge_report'])
                files.append(merged)
        dataset = intake.assemble(files, sample_id_case=payload.get('sample_id_case')) if files else {
            'files': [], 'roles': {}, 'companions': {}, 'sample_match': None, 'issues': [], 'capabilities': [], 'ready': False}
        dataset['merges'] = merges
        dataset['extra_files'] = extra
        dataset['capabilities'] = dataset.get('capabilities', []) + routed_capabilities(extra, {c['role'] for c in dataset['files']})
        roles = {c['role'] for c in dataset['files']}
        if roles & {'genotype', 'phenotype'}:
            from oryvia_core.profile import profile
            try:
                dataset['profile'] = profile(dataset)
            except (ValueError, MemoryError, np.linalg.LinAlgError) as error:
                dataset['profile'] = {'error': str(error)}
        material = json.dumps({'inputs': _input_identity(dataset),
                               'extra': [[e['upload_id'], e['type']] for e in extra]}, sort_keys=True)
        dataset_id = hashlib.sha256(material.encode()).hexdigest()[:32]
        dataset['dataset_id'] = dataset_id
        self.datasets.mkdir(parents=True, exist_ok=True)
        write_json(self.datasets / (dataset_id + '.json'), dataset)
        return _public(dataset)

    # ------------------------------------------------------------ compute resources
    def compute_mode(self):
        """The run mode of this installation: full, auto (the default) or quiet. Any other stored value means auto."""
        path = self.base / 'compute.json'
        try:
            mode = read_json(path).get('mode') if path.is_file() else None
        except (OSError, ValueError, AttributeError):
            mode = None
        return mode if mode in resources.MODES else 'auto'

    def import_cache_dir(self):
        """The converted-store cache of this installation (its size and cap are in the space report)."""
        return self.base / 'import_cache'

    def compute_view(self):
        facts = resources.detect(self.base)
        return {'mode': self.compute_mode(), 'modes': list(resources.MODES), 'default': 'auto',
                'machine': {k: facts[k] for k in ('logical_cores', 'physical_cores', 'memory_total_bytes',
                                                  'memory_available_bytes', 'disk_free_bytes')},
                'memory_fraction': resources.MEMORY_FRACTION, 'quiet_max_workers': resources.QUIET_MAX_WORKERS,
                'auto_cap': resources.AUTO_CAP,
                'import_cache': association.import_cache_status(self.import_cache_dir())}

    def set_compute_mode(self, payload):
        mode = payload.get('mode')
        if mode not in resources.MODES:
            raise ValueError('mode must be one of ' + ', '.join(resources.MODES) + '.')
        self.base.mkdir(parents=True, exist_ok=True)
        write_json(self.base / 'compute.json', {'mode': mode})
        return self.compute_view()

    def compute_plan(self, plan):
        """Adds plan['resources']: the worker processes and memory budget a run will use, and the cores and memory behind them."""
        facts = resources.detect(self.base)
        shape = plan.get('input_shape') or {}
        markers, samples, traits = shape.get('markers_estimate'), shape.get('matched_samples'), shape.get('traits')
        job = None
        if markers and samples and traits and plan.get('model') in resources.SCAN_UNITS_PER_SECOND:
            job = {'units': int(markers) * int(samples) * int(traits), 'model': plan['model']}
        chosen = resources.plan(self.compute_mode(), folder=self.base, facts=facts, job=job)
        chosen.update(cores=facts['logical_cores'], physical_cores=facts['physical_cores'],
                      memory_total_bytes=facts['memory_total_bytes'], memory_available_bytes=facts['memory_available_bytes'],
                      disk_free_bytes=facts['disk_free_bytes'], job_units=job['units'] if job else None)
        plan['resources'] = chosen
        return plan

    def build_plan(self, payload):
        dataset = self._dataset(payload.get('dataset_id'))
        if not dataset.get('ready'):
            raise intake.IntakeError('dataset_not_ready', 'Resolve the items listed under the files first.')
        plan = self.compute_plan(planning.plan_gwas(dataset, _plan_overrides(payload)))
        plan['expected_output'] = expected_output(plan, timing_rate(self.timing_profile, plan['model']))
        return plan

    def submit_run(self, payload):
        self._resume()
        dataset = self._dataset(payload.get('dataset_id'))
        if not dataset.get('ready'):
            raise intake.IntakeError('dataset_not_ready', 'Resolve the items listed under the files first.')
        plan = self.compute_plan(planning.plan_gwas(dataset, _plan_overrides(payload)))
        name = str(payload.get('name') or 'GWAS').strip()[:120] or 'GWAS'
        files = [{'role': c['role'], 'sha256': c.get('sha256')} for c in dataset['files']]
        # The model is part of what was computed: a GLM run must not be returned for an MLM request.
        key = intake.dataset_key(files, {k: v['value'] for k, v in plan['params'].items()}
                                 | {'inputs': _input_identity(dataset), 'encoding': plan['encoding'], 'model': plan.get('model')})
        # The converted-genotype cache of this installation: a run on a file already converted skips the import.
        return self.runs.submit({'name': name, 'dataset': dataset, 'plan': plan, 'source': payload.get('source', 'start'),
                                 'import_cache': str(self.import_cache_dir())}, key)

    def post(self, handler, path, payload):
        if not path.startswith('/api/v1/'):
            return False
        route = path[len('/api/v1/'):].strip('/').split('/')
        try:
            if route == ['datasets']:
                body, status = self.build_dataset(payload), 200
            elif route == ['plans']:
                body, status = self.build_plan(payload), 200
            elif route == ['compute']:
                body, status = self.set_compute_mode(payload), 200
            elif route == ['runs']:
                body, status = self.submit_run(payload), 202
            elif route == ['import-cache', 'clear']:
                body, status = {'removed_bytes': association.clear_import_cache(self.import_cache_dir())}, 200
            elif len(route) == 3 and route[0] == 'runs' and route[2] == 'cancel':
                body, status = self.runs.cancel(route[1]), 200
            elif len(route) == 3 and route[0] == 'runs' and route[2] == 'retry':
                self._resume()
                body, status = self.runs.retry(route[1]), 200
            else:
                body, status = _error('not_found', 'Unknown action.', status=404)
        except (intake.IntakeError, TableProblem, planning.PlanSettingError) as error:
            body, status = {'error': error.as_dict()}, 400
        except FileNotFoundError:
            body, status = _error('not_found', 'This analysis no longer exists.', status=404)
        except network_gate.NetworkRefused as error:
            body, status = _network_refusal(error)
        except ValueError as error:
            body, status = _error('invalid_request', str(error))
        handler.send(body, status)
        return True

    # ------------------------------------------------------------ GET
    def _record_completed(self, run_id, folder, summary):
        """Keep the measured rate of a completed run once, for the time estimate of later plans."""
        with self._timing_lock:
            if self.timing_profile.is_file() and run_id in read_json(self.timing_profile).get('recorded_runs', []):
                return
            analysis_path = folder / 'results' / 'analysis.json'
            if not analysis_path.is_file():
                return
            analysis = read_json(analysis_path)
            units = (summary.get('variant_n') or 0) * (summary.get('sample_n') or 0) * len(analysis.get('trait_names') or [])
            model = (summary.get('engine_config') or {}).get('model') or 'GLM'
            record_timing(self.timing_profile, run_id, model, units, (analysis.get('summary') or {}).get('elapsed_seconds'))

    def _output_folder(self, run_id):
        folder = self.runs.folder(run_id)
        state = read_json(folder / 'status.json')['status']
        if state != 'complete':
            raise ResultNotReady(state)
        return folder

    def get(self, handler, path):
        if not path.startswith('/api/v1/'):
            return False
        route = [unquote(p) for p in path[len('/api/v1/'):].strip('/').split('/')]
        query = parse_qs(urlparse(handler.path).query)
        try:
            if route == ['health']:
                handler.send({'app': 'ORYVIA Workstation', 'api': 'v1', 'core_version': CORE_VERSION})
            elif route == ['compute']:
                handler.send(self.compute_view())
            elif route == ['runs']:
                self._resume()
                rows = [{k: v for k, v in s.items() if k not in ('key',)} for s in self.runs.list()]
                handler.send({'runs': rows})
            elif len(route) == 2 and route[0] == 'runs':
                state = self.runs.status(route[1])
                folder = self.runs.folder(route[1])
                if state['status'] == 'complete' and (folder / 'summary.json').exists():
                    summary = read_json(folder / 'summary.json')
                    state['summary'] = run_summary_view(summary)
                    self._record_completed(route[1], folder, summary)
                state['inputs'] = run_inputs(folder)
                state.pop('key', None)
                handler.send(state)
            elif len(route) == 3 and route[0] == 'runs' and route[2] == 'results':
                from oryvia_core.association import read_population_results
                folder = self._output_folder(route[1])
                offset = int(query.get('offset', ['0'])[0])
                limit = min(100, int(query.get('limit', ['50'])[0]))
                trait = query.get('trait', [None])[0]
                handler.send(read_population_results(folder / 'results', offset=offset, limit=limit, trait=trait))
            elif len(route) == 5 and route[0] == 'runs' and route[2] == 'figures' and route[4] in ('manhattan.svg', 'qq.svg'):
                folder = self._output_folder(route[1])
                trait = route[3]
                locale = query.get('lang', ['en'])[0]
                locale = locale if locale in AXIS_LABELS else 'en'
                cache = folder / 'figures' / (hashlib.sha1(trait.encode()).hexdigest()[:16] + '_' + locale + '_' + route[4])
                if not cache.exists():
                    cache.parent.mkdir(exist_ok=True)
                    svg = (manhattan_svg(folder / 'results', trait, locale=locale) if route[4] == 'manhattan.svg'
                           else qq_svg(folder / 'results', trait, locale=locale))
                    cache.write_text(svg, encoding='utf-8')
                download = None
                if 'download' in query:
                    download = re.sub(r'[^A-Za-z0-9_.-]+', '_', trait) + '_' + route[4]
                handler.send(cache.read_bytes(), ctype='image/svg+xml', download=download)
            elif len(route) == 4 and route[0] == 'runs' and route[2] == 'files' and route[3] in DOWNLOADS:
                scope = DOWNLOADS[route[3]]
                folder = self.runs.folder(route[1]) if scope == 'inputs' else self._output_folder(route[1])
                target = folder / scope / route[3]
                if not target.is_file():
                    raise FileNotFoundError(route[3])
                handler.send_download(target, ctype='application/octet-stream', download=route[3])
            elif len(route) == 2 and route[0] == 'examples' and route[1] in ('genotype.tsv', 'phenotype.tsv'):
                handler.send(example(route[1]).encode('utf-8'), ctype='text/tab-separated-values; charset=utf-8', download='example_' + route[1])
            else:
                handler.send(*_error('not_found', 'Unknown resource.', status=404))
        except ResultNotReady as error:
            hint = 'Check the run status before requesting results.' if error.retryable else 'Inspect the run status and its diagnostics.'
            handler.send(*_error('result_not_ready', str(error), hint, status=409, retryable=error.retryable))
        except FileNotFoundError:
            handler.send(*_error('not_found', 'This analysis or file no longer exists.', status=404))
        except network_gate.NetworkRefused as error:
            handler.send(*_network_refusal(error))
        except (ValueError, intake.IntakeError) as error:
            handler.send(*_error('invalid_request', str(error)))
        return True


def example(name, n=120, m=600, seed=20261129):
    """Deterministic example data: one marker with a real effect on plant_height."""
    rng = np.random.default_rng(seed)
    ids = [f'Line_{i:03d}' for i in range(1, n + 1)]
    freq = rng.uniform(0.1, 0.5, m)
    g = (rng.random((n, m)) < freq).astype(int) + (rng.random((n, m)) < freq).astype(int)
    if name == 'genotype.tsv':
        lines = ['sample_id\t' + '\t'.join(f'SNP_{j + 1:04d}' for j in range(m))]
        lines += [sid + '\t' + '\t'.join(map(str, row)) for sid, row in zip(ids, g)]
        return '\n'.join(lines) + '\n'
    height = 100 + 6.0 * g[:, 41] + rng.normal(0, 4, n)
    days = 90 + rng.normal(0, 3, n)
    lines = ['sample_id\tplant_height\tdays_to_heading']
    lines += [f'{sid}\t{h:.2f}\t{d:.1f}' for sid, h, d in zip(ids, height, days)]
    return '\n'.join(lines) + '\n'
