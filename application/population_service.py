"""Local HTTP adapter for file-backed population analyses.

File bytes go directly to disk. Each analysis runs in a worker process (subprocess_jobs.py),
and the browser receives previews and result pages, never matrices.
"""
from __future__ import annotations

import copy
import hashlib
import json
import re
import shutil
import threading
import time
import traceback
import uuid
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import parse_qs, quote, urlparse

import subprocess_jobs

# The application's code folder (where job_worker.py and the worker's modules are), which is not the workspace root.
CODE_ROOT = Path(__file__).resolve().parent


class PopulationCancelled(Exception):
    """Raised at an analysis progress boundary after an explicit cancellation."""


def _stamp():
    return datetime.now(timezone.utc).isoformat()


def _with_scientific_status(state):
    """Populate new and archived job views from counts, never from significance."""
    result = state.get('result')
    if state.get('status') == 'complete' and isinstance(result, dict):
        from population_workflow import association_estimability
        summary = result.get('summary') or {}
        scientific = association_estimability(summary.get('tested_n'), summary.get('rows_n'))
        state['scientific_status'] = scientific
        result['scientific_status'] = scientific
        result['execution_status'] = 'complete'
    return state


def _identifier(value):
    if not isinstance(value, str) or not re.fullmatch(r'[a-f0-9]{32}', value):
        raise ValueError('Invalid file or analysis ID.')
    return value


def _json(path, data):
    temporary = path.with_suffix('.tmp')
    temporary.write_text(json.dumps(data, ensure_ascii=False, allow_nan=False), encoding='utf-8')
    subprocess_jobs.replace_file(temporary, path)


def run_job(folder, spec):
    """Worker entry for one population analysis (job_worker.py). It keeps folder/status.json current and stores the
    result there; the server reads that file, so no server state is needed in this process."""
    folder = Path(folder)
    ident = folder.name
    state = subprocess_jobs.read_json_file(folder / 'status.json')
    last_save = [0.0]

    def save():
        _json(folder / 'status.json', state)
        last_save[0] = time.monotonic()

    def progress(update):
        state['progress'] = update
        if time.monotonic() - last_save[0] >= .4:
            save()

    state.update(status='running', started_at=_stamp())
    save()
    progress({'stage': 'validate', 'completed': 0, 'total': None, 'message': 'Checking inputs'})
    try:
        from oryvia_core.pipeline import run_planned_population
        result = run_planned_population(spec['sources'], spec['config'], folder, progress=progress)
        for artifact in result.get('artifacts', []):
            artifact['download_url'] = '/api/population/download/' + ident + '/' + quote(artifact['relative_path'])
        state.update(status='complete', result=result)
        _with_scientific_status(state)
    except Exception as error:
        from io_tables import BinaryCallContainsTwo
        (folder / 'error.log').write_text(traceback.format_exc(), encoding='utf-8')
        state.update(status='failed', error=str(error))
        if isinstance(error, BinaryCallContainsTwo):
            state['error_code'] = 'binary_call_contains_two'
    finally:
        state['finished_at'] = _stamp()
        save()


class PopulationService:
    MAX_UPLOAD = 32 * 1024 ** 3
    MAX_PENDING = 4
    CHUNK = 1024 * 1024

    def __init__(self, root, executor=None, native_register=None):
        self.root = Path(root).resolve()
        self.base = self.root / 'workspace_data' / 'population'
        self.uploads = self.base / 'uploads'
        self.runs = self.base / 'runs'
        self.executor = executor   # accepted for compatibility; analyses run in worker processes (subprocess_jobs.py)
        self.native_register = native_register
        self.lock = threading.RLock()
        self.upload_lock = threading.Lock()
        self.continuation_lock = threading.Lock()
        self.active = {}

    def _directories(self):
        self.uploads.mkdir(parents=True, exist_ok=True)
        self.runs.mkdir(parents=True, exist_ok=True)

    def capabilities(self):
        from engine import dense_cohort_work_bytes, DENSE_COHORT_WORK_ARRAYS
        from population_workflow import MAX_PLOIDY
        return {'schema': 'oryvia.population.v1', 'available': True,
                'models': [{'id': 'GLM', 'label': 'GLM', 'available': True,
                            'runtime': 'Python', 'covariates': 'uploaded',
                            'outcome': 'quantitative'}],
                'formats': ['tsv', 'csv', 'txt', 'xlsx', 'vcf', 'vcf.gz'],
                'genotype_encodings': {
                    'dosage': {'ploidy_min': 1, 'ploidy_max': MAX_PLOIDY, 'default_ploidy': 2,
                               'declared_fixed_ploidy': True, 'fractional_expected_copies': True,
                               'continuation_ploidies': [2], 'range': '[0,P]',
                               'meaning': 'Number of copies of the declared counted allele; P is not inferred from data'},
                    'binary': {'values': [0, 1], 'matrix_only': True, 'ploidy_applies': False,
                               'meaning': '0 absent, 1 present; not diploid heterozygosity'},
                    'categorical': {'continuation_target': 'native', 'matrix_only': True,
                                    'ploidy_applies': False, 'label_identity': 'literal_uploaded_labels',
                                    'meaning': 'A/T/C/G, AA/AG, Hap or numeric category labels; one-versus-rest contrasts'}},
                'orientation': 'samples_by_markers', 'sample_id_column': 'sample_id',
                'max_upload_bytes': self.MAX_UPLOAD, 'result_page_limit': 100,
                'requires_reference_files': False, 'automatic_conversion': False,
                'reference_presets_url': '/api/reference-library/presets',
                'templates': [name for name in TEMPLATES],
                'continuation': {'url': '/api/population/continue', 'targets': ['workflow', 'native'],
                                 'workflow_models': ['GLM', 'MLM', 'FarmCPU'],
                                 'workflow_variant_limit': 100000, 'workflow_cell_budget': 5000000, 'native_cell_budget': 5000000,
                                 'dense_cohort_workspace_bytes': dense_cohort_work_bytes(),
                                 'dense_cohort_square_work_arrays': DENSE_COHORT_WORK_ARRAYS,
                                 'transfer': 'Reuse registered source files; review the complete method settings before execution'},
                'optional_dependencies': {'R': 'Install only for an R-backed method', 'Qwen': 'Not required'}}

    def receive(self, handler):
        """Read a framed raw File upload in fixed-size blocks, with no base64."""
        lengths = handler.headers.get_all('Content-Length', [])
        if len(lengths) != 1 or not re.fullmatch(r'[0-9]{1,12}', lengths[0]) or handler.headers.get('Transfer-Encoding'):
            return handler.reject_post({'error': 'An upload needs an explicit file length.'}, 411)
        size = int(lengths[0])
        if not 0 < size <= self.MAX_UPLOAD:
            return handler.reject_post({'error': 'The file is empty or larger than 32 GiB. Check the chosen file.'}, 413)
        query = parse_qs(urlparse(handler.path).query)
        name = query.get('filename', [''])[0]
        if (not name or len(name) > 200 or name in ('.', '..') or
                any(c in name for c in '/\\\r\n\x00') or any(ord(c) < 32 for c in name)):
            return handler.reject_post({'error': 'Invalid file name.'}, 400)
        suffix = next((s for s in ('.vcf.gz', '.tsv.gz', '.csv.gz', '.txt.gz', '.hmp.txt', '.xlsx', '.vcf', '.tsv', '.csv',
                                   '.txt', '.hmp', '.bed', '.bim', '.fam', '.raw', '.ped', '.map',
                                   # reference, sequence, read and request files for the routed data types
                                   '.fa.gz', '.fasta.gz', '.fna.gz', '.gff.gz', '.gff3.gz', '.gtf.gz', '.fastq.gz', '.fq.gz',
                                   '.fa', '.fasta', '.fna', '.faa', '.gff', '.gff3', '.gtf', '.fastq', '.fq', '.bam',
                                   '.aln', '.phy', '.nwk', '.zip', '.json')
                       if name.lower().endswith(s)), None)
        if suffix is None:
            return handler.reject_post({'error': 'Choose a TSV, CSV, TXT, XLSX, VCF, HapMap or PLINK (.bed/.bim/.fam, .ped/.map, .raw) file. '
                                                 'Choose a supported file: table (TSV, CSV, TXT, XLSX), VCF, HapMap, PLINK, FASTA, GFF/GTF, FASTQ/BAM, ZIP or JSON.'}, 400)
        previous_timeout = handler.connection.gettimeout()
        if not self.upload_lock.acquire(blocking=False):
            return handler.reject_post({'error': 'Another file is uploading. Wait for it to finish.'}, 409)
        folder = None
        status, reject_unread = 201, False
        try:
            self._directories()
            if shutil.disk_usage(self.base).free < size + 256 * 1024 ** 2:
                response = {'error': 'Not enough disk space on the workstation. Free some space and upload again.'}
                status, reject_unread = 507, True
            else:
                ident = uuid.uuid4().hex
                target_folder = self.uploads / ident
                target_folder.mkdir()
                folder = target_folder
                temporary = folder / 'upload.part'
                destination = folder / ('input' + suffix)
                digest = hashlib.sha256()
                left = size
                handler.connection.settimeout(120)
                with temporary.open('xb') as target:
                    while left:
                        block = handler.rfile.read(min(left, self.CHUNK))
                        if not block:
                            raise ValueError('The upload was interrupted. Choose the file and upload it again.')
                        target.write(block)
                        digest.update(block)
                        left -= len(block)
                temporary.replace(destination)
                receipt = {'upload_id': ident, 'name': name, 'size': size,
                           'sha256': digest.hexdigest(), 'stored_name': destination.name,
                           'created_at': _stamp()}
                _json(folder / 'receipt.json', receipt)
                response = {k: v for k, v in receipt.items() if k != 'stored_name'}
        except (OSError, ValueError) as error:
            if folder is not None:
                try:
                    temporary.unlink(missing_ok=True)
                    destination.unlink(missing_ok=True)
                    (folder / 'receipt.tmp').unlink(missing_ok=True)
                    folder.rmdir()
                except OSError:
                    pass
            response, status = {'error': str(error)}, 400
        finally:
            try:
                handler.connection.settimeout(previous_timeout)
            finally:
                self.upload_lock.release()
        # Publish only after completed input/receipt writes and lock cleanup. A
        # client may start its next upload as soon as it receives this response.
        if reject_unread:
            return handler.reject_post(response, status)
        if status != 201:
            handler.close_connection = True
            return handler.send(response, status, headers={'Connection': 'close'})
        return handler.send(response, status)

    def sources(self, payload):
        files = payload.get('files')
        if not isinstance(files, list) or not 2 <= len(files) <= 4:
            raise ValueError('Provide genotype and phenotype files; covariates and marker positions are optional.')
        sources, roles = [], set()
        for item in files:
            if not isinstance(item, dict):
                raise ValueError('Invalid file record.')
            role = item.get('role')
            if role not in ('genotype', 'phenotype', 'covariates', 'variant_map') or role in roles:
                raise ValueError('A file role is repeated or invalid.')
            roles.add(role)
            upload_id = _identifier(item.get('upload_id'))
            folder = self.uploads / upload_id
            if folder.is_symlink() or getattr(folder, 'is_junction', lambda: False)():
                raise ValueError('The upload folder was replaced by an external link.')
            receipt = json.loads((folder / 'receipt.json').read_text(encoding='utf-8'))
            stored_name = receipt.get('stored_name')
            if not isinstance(stored_name, str) or Path(stored_name).name != stored_name or any(c in stored_name for c in '/\\'):
                raise ValueError('Invalid upload record.')
            original = folder / stored_name
            path = original.resolve()
            if original.is_symlink() or path.parent != folder.resolve() or not path.is_file():
                raise ValueError('The uploaded file is no longer available. Upload it again.')
            sources.append({'role': role, 'path': path, 'name': receipt['name'],
                            'upload_id': upload_id, 'sha256': receipt['sha256']})
        if not {'genotype', 'phenotype'}.issubset(roles):
            raise ValueError('Provide both a genotype file and a phenotype file.')
        return sources

    def config(self, payload):
        config = payload.get('config', {})
        if not isinstance(config, dict):
            raise ValueError('Analysis settings must be an object.')
        config = copy.deepcopy(config)
        name = str(config.get('name') or 'Population association').strip()
        if len(name) > 120 or any(ord(c) < 32 for c in name):
            raise ValueError('The analysis name must be at most 120 characters.')
        config['name'] = name
        if config.get('reference_context') is not None:
            from reference_library import validate_reference_context
            context = validate_reference_context(config['reference_context'], self.root / 'workspace_data' / 'uploads',
                                                 self.root / 'static' / 'reference_presets.json')
            config['reference_context'] = context
            config['assembly_id'] = context.get('assembly_accession') or context.get('assembly_label') or None
            config['reference_label'] = ('no_coordinates' if context.get('source') == 'none'
                                         else context.get('assembly_label') or context.get('assembly_accession'))
        return config

    def continue_inputs(self, payload):
        if set(payload) - {'files', 'config', 'target'}:
            raise ValueError('An input hand-off accepts only files, config and target.')
        target = payload.get('target')
        if target not in ('workflow', 'native'):
            raise ValueError('Choose the workflow or the native full-analysis entry.')
        if not self.continuation_lock.acquire(blocking=False):
            raise ValueError('Inputs for another full model are being prepared. Wait for that to finish.')
        try:
            with self.lock:
                if self.active:
                    raise ValueError('A population analysis is still running or queued. When it finishes, its inputs can open other models.')
            sources, config = self.sources(payload), self.config(payload)
            from population_bridge import prepare_native, prepare_workflow
            if target == 'workflow':
                return prepare_workflow(sources, config, self.root / 'workspace_data')
            if self.native_register is None:
                raise ValueError('The data registration service for native models is not connected.')
            dataset, response = prepare_native(sources, config)
            registered = self.native_register(dataset)
            return {**response, **registered}
        finally:
            self.continuation_lock.release()

    def inspect(self, payload):
        from population_workflow import inspect_population
        return inspect_population(self.sources(payload), self.config(payload))

    def submit(self, payload):
        if not self.continuation_lock.acquire(blocking=False):
            raise ValueError('Full-model inputs are being prepared. Submit the population analysis after that finishes.')
        try:
            return self._submit(payload)
        finally:
            self.continuation_lock.release()

    def _submit(self, payload):
        from population_workflow import inspect_population
        sources, config = self.sources(payload), self.config(payload)
        inspect_population(sources, config)
        self._directories()
        with self.lock:
            if len(self.active) >= self.MAX_PENDING:
                raise ValueError('Four analyses are already running or queued. Wait for one to finish.')
            ident = uuid.uuid4().hex
            folder = self.runs / ident
            folder.mkdir()
            state = {'id': ident, 'name': config['name'], 'status': 'queued', 'created_at': _stamp(),
                     'progress': {'stage': 'queued', 'completed': 0, 'total': None, 'message': 'Waiting to compute'}}
            _json(folder / 'status.json', state)
            _json(folder / 'request.json', payload)
            self.active[ident] = {'state': state}
            subprocess_jobs.submit('population', folder, {'sources': sources, 'config': config}, CODE_ROOT,
                                   on_exit=lambda: self._forget(ident))
            return copy.deepcopy(state)

    def _forget(self, ident):
        with self.lock:
            self.active.pop(ident, None)

    def status(self, ident):
        """The status file is the source of truth: the analysis in its worker process writes it as it goes."""
        ident = _identifier(ident)
        folder = self.runs / ident
        with self.lock:
            state = subprocess_jobs.read_json_file(folder / 'status.json')
            if state['status'] in ('running', 'queued') and not subprocess_jobs.is_active(folder):
                state.update(status='interrupted', error='The analysis did not finish before the workstation closed. Run it again.')
                _json(folder / 'status.json', state)
            return _with_scientific_status(state)

    def cancel(self, ident):
        ident = _identifier(ident)
        subprocess_jobs.cancel(self.runs / ident)
        return self.status(ident)

    def result(self, ident, offset=0, limit=100, trait=None):
        from population_workflow import read_population_results
        state = self.status(ident)
        if state['status'] != 'complete':
            raise ValueError('The analysis is not finished.')
        if not 0 <= int(offset) or not 1 <= int(limit) <= 100:
            raise ValueError('A result page holds 1 to 100 rows, and the first row cannot be negative.')
        return read_population_results(self.runs / ident, offset=int(offset), limit=int(limit), trait=trait)

    def download(self, handler, ident, filename):
        state = self.status(ident)
        if state['status'] != 'complete':
            raise ValueError('The analysis is not finished.')
        allowed = {a['relative_path'] for a in state['result'].get('artifacts', [])}
        if filename not in allowed or Path(filename).name != filename:
            raise ValueError('Invalid result file.')
        folder = (self.runs / ident).resolve()
        path = (folder / filename).resolve()
        if not path.is_relative_to(folder) or not path.is_file():
            raise ValueError('The result file does not exist.')
        handler.send_response(200)
        handler.send_header('Content-Type', 'application/octet-stream')
        handler.send_header('Content-Disposition', 'attachment; filename="' + filename + '"')
        handler.send_header('Content-Length', str(path.stat().st_size))
        handler.send_header('Cache-Control', 'no-store')
        handler.send_header('X-Content-Type-Options', 'nosniff')
        handler.end_headers()
        with path.open('rb') as stream:
            shutil.copyfileobj(stream, handler.wfile, self.CHUNK)

    def get(self, handler, path):
        if path == '/api/reference-library/presets':
            handler.send((self.root / 'static' / 'reference_presets.json').read_bytes())
            return True
        prefix = '/api/population/'
        if not path.startswith(prefix):
            return False
        route = path[len(prefix):].split('/')
        query = parse_qs(urlparse(handler.path).query)
        if route == ['capabilities']:
            handler.send(self.capabilities())
        elif route == ['runs']:
            rows = []
            for folder in sorted(self.runs.glob('*'), key=lambda p:p.stat().st_mtime, reverse=True):
                if not re.fullmatch(r'[a-f0-9]{32}', folder.name):
                    continue
                try:
                    state = self.status(folder.name)
                    rows.append({k:v for k,v in state.items() if k != 'result'})
                except (OSError, ValueError):
                    continue
            handler.send({'runs': rows})
        elif len(route) == 2 and route[0] == 'template' and route[1] in TEMPLATES:
            handler.send(TEMPLATES[route[1]].encode('utf-8'), ctype='text/tab-separated-values; charset=utf-8', download=route[1])
        elif len(route) == 2 and route[0] == 'status':
            handler.send(self.status(route[1]))
        elif len(route) == 2 and route[0] == 'result':
            handler.send(self.result(route[1], query.get('offset', [0])[0], query.get('limit', [100])[0], query.get('trait', [None])[0]))
        elif len(route) == 3 and route[0] == 'download':
            self.download(handler, route[1], route[2])
        else:
            handler.send({'error': 'Population analysis endpoint not found.'}, 404)
        return True

    def post(self, handler, path, payload):
        if not path.startswith('/api/population/'):
            return False
        if path == '/api/population/inspect':
            handler.send(self.inspect(payload))
        elif path == '/api/population/recommend':
            from population_workflow import recommend_population
            handler.send(recommend_population(self.sources(payload)))
        elif path == '/api/population/run':
            handler.send(self.submit(payload), 202)
        elif path == '/api/population/cancel':
            handler.send(self.cancel(payload.get('id')))
        elif path == '/api/population/continue':
            handler.send(self.continue_inputs(payload))
        else:
            handler.send({'error': 'Population analysis action not found.'}, 404)
        return True


TEMPLATES = {
    'genotype.tsv': 'sample_id\tmarker_1\tmarker_2\tmarker_3\nS01\t0\t1\t2\nS02\t1\t0\t1\nS03\t2\t2\t0\nS04\t0\t2\t1\nS05\t1\t1\t0\nS06\t2\t0\t2\nS07\t1\t2\t2\nS08\t0\t0\t1\nS09\t2\t1\t1\nS10\t1\t0\t0\nS11\t0\t1\t0\nS12\t2\t2\t1\n',
    'phenotype.tsv': 'sample_id\ttrait_1\ttrait_2\nS01\t10.2\t4.6\nS02\t12.8\t3.1\nS03\t9.4\t5.5\nS04\t11.1\t3.7\nS05\t13.2\t4.2\nS06\t10.8\t6.1\nS07\t12.1\t4.8\nS08\t9.9\t3.4\nS09\t14.3\t5.1\nS10\t11.7\t4.4\nS11\t10.5\t5.3\nS12\t13.8\t3.9\n',
    'covariates.tsv': 'sample_id\tPC1\tPC2\nS01\t0.12\t-0.03\nS02\t-0.04\t0.09\nS03\t-0.08\t-0.06\nS04\t0.01\t0.14\nS05\t0.09\t-0.12\nS06\t-0.02\t0.03\nS07\t0.04\t0.08\nS08\t-0.11\t-0.01\nS09\t0.07\t-0.09\nS10\t-0.06\t0.12\nS11\t0.03\t0.04\nS12\t-0.05\t-0.07\n',
    'variant_map.tsv': 'marker_id\tchromosome\tposition\nmarker_1\t1\t1000\nmarker_2\t1\t2000\nmarker_3\t2\t3000\n',
}
