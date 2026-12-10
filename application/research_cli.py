"""Noninteractive local/HPC entry point. No web server or scheduler is required."""
from pathlib import Path
from cli_exit_codes import UsageArgumentParser
import copy
import json
import shutil
import sys
import traceback
import zipfile

HERE = Path(__file__).resolve().parent
if sys.platform == 'win32' and sys.version_info[:2] == (3, 12) and (HERE / 'vendor').is_dir():
    sys.path.insert(0, str(HERE / 'vendor'))


def population_gwas_example():
    """The existing public synthetic VCF, run through the disk-backed GLM."""
    from research_extensions import example
    demo = example('batch_gwas')
    return {'module': 'population_gwas', 'synthetic': True, 'files': demo['source']['files'],
            'config': {'name': 'Synthetic population GWAS', 'traits': ['height']}}


def run_population_gwas(dest, payload, base):
    """Snapshot portable files, then call the same implementation as the UI."""
    import workstation_extensions as W
    from oryvia_core.pipeline import run_planned_population
    files, config = payload.get('files'), payload.get('config', {})
    if not isinstance(files, list) or not files or len(files) > 4:
        raise ValueError('population_gwas requires genotype/phenotype files and optional covariates/variant_map.')
    if not isinstance(config, dict):
        raise ValueError('population_gwas config must be an object.')
    inputs = dest / 'inputs'; inputs.mkdir()
    sources, manifest, roles = [], [], set()
    for item in files:
        if not isinstance(item, dict) or item.get('role') not in ('genotype', 'phenotype', 'covariates', 'variant_map'):
            raise ValueError('Each population_gwas file requires an explicit standard input role.')
        role = item['role']
        if role in roles:
            raise ValueError('Duplicate population_gwas input role: ' + role)
        roles.add(role)
        if 'upload_id' in item or ('path' in item) == ('text' in item):
            raise ValueError('population_gwas files use exactly one local path or embedded text, not web upload IDs.')
        origin = None
        if 'path' in item:
            if not isinstance(item['path'], str) or not item['path'].strip():
                raise ValueError('Input path must be a nonempty string.')
            origin = Path(item['path']).expanduser()
            origin = (origin if origin.is_absolute() else base / origin).resolve()
            if not origin.is_file():
                raise FileNotFoundError(origin)
        elif not isinstance(item['text'], str):
            raise ValueError('Embedded population_gwas input text must be a string.')
        name = W.safe_name(item.get('name') or item.get('filename') or (origin.name if origin else role + '.tsv'))
        target = inputs / (role + '_' + name)
        if origin is not None:
            shutil.copyfile(origin, target)
        else:
            target.write_text(item['text'], encoding='utf8')
        sources.append({'role': role, 'path': target, 'name': name})
        manifest.append({'role': role, 'name': name, 'source_path': str(origin) if origin else None,
                         'file': target.relative_to(dest).as_posix(), 'bytes': target.stat().st_size,
                         'sha256': W.digest(target)})
    W.json_save(dest / 'input_manifest.json', manifest)
    W.json_save(dest / 'request.json', payload)
    return run_planned_population(sources, config, dest)


def population_gwas_bundle(dest, result):
    """Bundle the reported outputs, not another copy of the large working matrix."""
    names = {a['relative_path'] for a in result['artifacts']}
    names.update(('config.json', 'result.json', 'original_request.json', 'request.json',
                  'input_manifest.json', 'study_context.json', 'status.json', 'completion_receipt.json', 'output_index.json'))
    with zipfile.ZipFile(dest / 'bundle.zip', 'w', zipfile.ZIP_DEFLATED, compresslevel=5) as archive:
        for name in sorted(names):
            archive.write(dest / name, name)


def write_output_index(dest, result, *, bundle_requested):
    """Index declared outputs only; never sweep unrelated user-added files."""
    import workstation_extensions as W
    known = {
        'result.json': 'result', 'association_results.tsv': 'result', 'pattern_results.tsv': 'result',
        'status.json': 'execution', 'completion_receipt.json': 'execution', 'core_fit_status.json': 'diagnostic',
        'original_request.json': 'provenance', 'request.json': 'provenance', 'config.json': 'provenance',
        'study_context.json': 'provenance', 'input_manifest.json': 'provenance', 'stage_input_manifest.json': 'provenance',
        'source_hashes.json': 'provenance', 'source_provenance.json': 'provenance',
        'methods.json': 'method_definition', 'inference_contract.json': 'method_definition',
        'evidence_dimensions.json': 'diagnostic', 'input_report.json': 'diagnostic', 'quality.json': 'diagnostic',
        'posterior_components.json': 'key_intermediate', 'dataset.json.gz': 'key_intermediate',
        'input.json': 'input_snapshot', 'effect_pipeline/receipt.json': 'execution', 'analysis_plan/receipt.json': 'execution',
    }
    for name in result.get('files', []):
        if isinstance(name, str): known.setdefault(name, 'declared_method_output')
    for name in result.get('table_exports', {}).values():
        if isinstance(name, str): known.setdefault(name, 'result')
    if isinstance(result.get('reading_guide'), str):
        known.setdefault(result['reading_guide'], 'result')
    for row in result.get('artifacts', []):
        if isinstance(row, dict) and isinstance(row.get('relative_path'), str):
            known.setdefault(row['relative_path'], 'declared_method_output')
    for name in result.get('moduleOutputs', {}):
        known['modules/' + W.safe_name(name) + '.json'] = 'module_result'
    for branch in ('effect_pipeline', 'analysis_plan'):
        chain = result.get(branch)
        if isinstance(chain, dict):
            known[branch + '/plan.json'] = 'provenance'
            known[branch + '/stages.json'] = 'execution'
            for stage in chain.get('stages', []):
                if isinstance(stage, dict) and isinstance(stage.get('id'), str):
                    known[branch + '/' + stage['id'] + '.json'] = 'module_result'
    entries = []
    for name, role in sorted(known.items()):
        path = Path(name)
        if path.is_absolute() or '..' in path.parts:
            raise ValueError('Declared output leaves the result directory: ' + name)
        target = dest / path
        if not target.resolve().is_relative_to(dest.resolve()) or any(p.is_symlink() or getattr(p, 'is_junction', lambda: False)() for p in (target, *target.parents) if p == dest or dest in p.parents):
            raise ValueError('Declared output must be a regular local file: ' + name)
        if target.is_file(): entries.append({'path': path.as_posix(), 'role': role, 'bytes': target.stat().st_size})
    W.json_save(dest / 'output_index.json', {
        'schema': 'oryvia.output_index.v1', 'analysis_status': result.get('execution_status', 'complete'),
        'files': entries, 'outer_bundle_requested': bundle_requested,
        'scope': 'Navigation of declared results and key intermediates; not a checksum manifest or scientific completion test.',
        'read_first': [name for name in ('status.json', 'completion_receipt.json', 'pattern_results.tsv', 'result.json')
                       if any(entry['path'] == name for entry in entries)],
        'retention': 'Inputs, diagnostics and key intermediates remain available. No existing files are deleted. Nested module-specific exports retain their own contracts.'})


WORKFLOW_EXAMPLES = ('haplotype', 'effect_pipeline', 'stress_response', 'perturbation', 'population',
                     'population_gwas', 'domestication', 'batch_gwas', 'workflow')


def workstation_method_ids():
    from historical_methods import catalog
    from workstation_signal_methods import methods
    return sorted({row['id'] for row in catalog()['methods'] if row.get('callable')} | set(methods()))


def main():
    parser = UsageArgumentParser(description=__doc__)
    parser.add_argument('--request', help='UTF-8 JSON request file, or - for standard input. Relative paths in files use the request directory.')
    parser.add_argument('--base-dir', type=Path, help='Resolve relative input paths in --request - from this existing directory. Defaults to the current working directory.')
    parser.add_argument('--pipeline-catalog', type=Path, help='Export every registered method and its composition/input contract without computing')
    parser.add_argument('--list-methods', '--list', action='store_true', help='List callable workstation methods and workflow examples as JSON.')
    parser.add_argument('--validate', action='store_true', help='Read-only structural checks; no analysis, output folder or coordinate conversion')
    parser.add_argument('--example', metavar='ID', help='Workflow or callable method ID from --list; population_gwas: quantitative GLM, population: structure/evolution.')
    parser.add_argument('--write-request', type=Path, help='Write an example JSON without running')
    parser.add_argument('--output', type=Path, help='New result directory; existing result folders are never overwritten')
    parser.add_argument('--no-bundle', action='store_true', help='Keep result files and key intermediates without generating the duplicate outer bundle.zip.')
    parser.add_argument('--missing-code', action='append', default=[], dest='missing_codes', metavar='CODE',
                        help='Declare a cell value that means missing (repeatable), for example --missing-code -9 for a '
                             'STRUCTURE-style file. Declared codes are recorded in config.json of the run.')
    args = parser.parse_args()
    if args.list_methods:
        if any((args.request, args.base_dir, args.example, args.output, args.write_request, args.validate,
                args.no_bundle, args.pipeline_catalog)):
            parser.error('--list-methods is used alone')
        print(json.dumps({'workflows': WORKFLOW_EXAMPLES, 'methods': workstation_method_ids()}, ensure_ascii=False))
        return 0
    if args.base_dir is not None and args.request != '-':
        parser.error('--base-dir requires --request -. A request file already defines its base directory.')
    if args.pipeline_catalog:
        if args.request or args.example or args.output or args.write_request or args.validate or args.no_bundle:
            parser.error('--pipeline-catalog is used alone')
        from effect_pipeline import composition_catalog
        args.pipeline_catalog.parent.mkdir(parents=True, exist_ok=True)
        with args.pipeline_catalog.open('x', encoding='utf8') as stream:
            json.dump(composition_catalog(), stream, ensure_ascii=False, indent=2, allow_nan=False)
        return 0
    if bool(args.request) == bool(args.example):
        parser.error('Choose --request or --example')
    if args.write_request and (not args.example or args.output):
        parser.error('--write-request requires --example and cannot be combined with --output')
    if args.validate and (args.output or args.write_request):
        parser.error('--validate does not create output; omit --output and --write-request')
    if args.no_bundle and (args.validate or args.write_request):
        parser.error('--no-bundle applies only to an executed analysis')
    if not args.validate and not args.write_request and args.output is None:
        parser.error('--output is required for execution')
    from research_extensions import example, run
    import workstation_extensions as W
    if args.example:
        if args.example == 'population_gwas':
            payload = population_gwas_example()
        elif args.example in ('haplotype', 'effect_pipeline'):
            from haplotype_cli import example as hap_example
            payload = hap_example()
            if args.example == 'effect_pipeline':
                payload['module'] = 'effect_pipeline'
                payload['config']['effect_pipeline'] = {'profile': 'integrated'}
        elif args.example in WORKFLOW_EXAMPLES:
            payload = example('batch_gwas' if args.example == 'workflow' else args.example)
            if args.example == 'workflow':
                payload = {'module': 'workflow', 'files': payload['source']['files'],
                           'config': {**payload['config']['base_config'], 'association_model': 'MLM', 'traits': ['height']}}
        else:
            if args.example not in workstation_method_ids():
                parser.error('Unknown workflow or callable method: ' + args.example + '. See --list.')
            import workstation_signal_methods as workstation
            from method_library_service import method_example
            request = workstation.example(args.example) if args.example in workstation.methods() else method_example(args.example)
            payload = {'module': 'method_library', 'request': request}
        base = Path.cwd()
    else:
        from numeric_json import loads as load_scientific_json
        if args.request == '-':
            base = (args.base_dir or Path.cwd()).expanduser().resolve()
            if not base.is_dir():
                raise ValueError('--base-dir must identify an existing directory: ' + str(base))
            try:
                text = sys.stdin.buffer.read().decode('utf-8-sig')
            except UnicodeDecodeError as error:
                raise ValueError('Standard input must contain a UTF-8 JSON request (an optional BOM is accepted).') from error
        else:
            request_path = Path(args.request)
            base = request_path.resolve().parent
            text = request_path.read_text(encoding='utf-8-sig')
        payload = load_scientific_json(text)
    if not isinstance(payload, dict):
        raise ValueError('Request must be a JSON object.')
    from pipeline_preflight import study_context, validate_request as validate_portable_request
    context = study_context(payload.get('study_context'))
    if args.validate:
        print(json.dumps(validate_portable_request(payload, base, workstation_methods=True), ensure_ascii=False, allow_nan=False))
        return 0
    if args.write_request:
        args.write_request.parent.mkdir(parents=True, exist_ok=True)
        with args.write_request.open('x', encoding='utf8') as stream:
            json.dump(payload, stream, ensure_ascii=False, indent=2)
        print(str(args.write_request.resolve()))
        return 0
    # Use the same structural gate as --validate. Do not hash large files twice:
    # execution records hashes of the actual captured inputs below. Independent
    # stages retain their own input errors/partial outcomes rather than stopping
    # every valid sibling before it can run.
    if args.missing_codes:
        if payload.get('module') != 'population_gwas':
            parser.error('--missing-code applies to population_gwas requests')
        payload.setdefault('config', {})['missing_codes'] = list(args.missing_codes)
    validate_portable_request(payload, base, fingerprint_files=False, validate_stage_inputs=False, workstation_methods=True)
    dest = args.output.resolve()
    dest.mkdir(parents=True, exist_ok=False)
    W.ROOT = dest / 'workspace_data'
    W.json_save(dest / 'original_request.json', copy.deepcopy(payload))
    W.json_save(dest / 'study_context.json', context)
    W.json_save(dest / 'status.json', {'status': 'running', 'entrypoint': 'CLI'})

    def register(path, role=None, kind=None):
        source = Path(path).expanduser()
        source = source if source.is_absolute() else base / source
        if not source.is_file():
            raise FileNotFoundError(source)
        key = W.ident()
        target = W.folder('uploads', key)
        target.mkdir(parents=True)
        name = W.safe_name(source.name)
        shutil.copyfile(source, target / name)
        W.json_save(target / 'meta.json', {'name': name, 'size': source.stat().st_size,
                                          'sha256': W.digest(target / name), 'status': 'complete'})
        return {'upload_id': key, 'name': name, 'role': role, 'kind': kind}

    try:
        if payload.get('module') == 'population_gwas':
            result = run_population_gwas(dest, payload, base)
        elif payload.get('module') == 'analysis_plan':
            from analysis_plan import run as run_analysis_plan
            result = run_analysis_plan(dest, payload, base)
        elif payload.get('module') == 'method_library':
            from method_library_service import execute_method
            from pipeline_preflight import normalize_method_request
            request = normalize_method_request(payload)
            if not isinstance(request, dict):
                raise ValueError('method_library requires an explicit method-library request object')
            import workstation_signal_methods as workstation
            if request['method_id'] in workstation.methods():
                result = workstation.execute(dest, request)
            else:
                result = execute_method(dest, request, HERE)
        elif payload.get('module') in ('haplotype', 'effect_pipeline'):
            from haplotype_cli import run as run_haplotype
            if payload.get('module') == 'effect_pipeline' and payload.get('config', {}).get('effect_pipeline') is None:
                payload.setdefault('config', {})['effect_pipeline'] = {'profile': 'integrated'}
            W.json_save(dest / 'request.json', payload)
            result = run_haplotype(dest, payload, base)
        else:
            # Local paths are a CLI feature; the HTTP API accepts uploaded contents.
            for files in [payload.get('files', []), payload.get('source', {}).get('files', [])]:
                for index, item in enumerate(files):
                    if 'path' in item:
                        files[index] = register(item['path'], item.get('role'), item.get('kind'))
            source = payload.get('source', {})
            if source.get('kind') == 'file':
                payload['source'] = {'kind': 'upload', 'upload_id': register(source['path'])['upload_id']}
            if payload.get('groups_path'):
                payload['groups_upload_id'] = register(payload.pop('groups_path'), 'groups')['upload_id']
            W.json_save(dest / 'request.json', payload)
            result = W.run_pipeline(dest, payload) if payload.get('module') == 'workflow' else run(dest, payload)
        result['study_context'] = context
        outcome = result.get('execution_status', 'complete')
        if outcome not in ('complete', 'partial', 'failed'):
            raise ValueError('Invalid final execution status')
        W.json_save(dest / 'result.json', result)
        W.json_save(dest / 'completion_receipt.json', {'analysis_status': outcome, 'entrypoint': 'CLI'})
        W.json_save(dest / 'status.json', {'status': outcome, 'entrypoint': 'CLI', 'result_available': True})
        write_output_index(dest, result, bundle_requested=not args.no_bundle)
        if not args.no_bundle:
            if payload.get('module') == 'population_gwas':
                population_gwas_bundle(dest, result)
            else:
                W.bundle(dest)
        print(json.dumps({'status': outcome, 'output': str(dest), 'result': str(dest / 'result.json'),
                          'zip': None if args.no_bundle else str(dest / 'bundle.zip'),
                          'output_index': str(dest / 'output_index.json')}, ensure_ascii=False))
        return {'complete': 0, 'partial': 2, 'failed': 1}[outcome]
    except BaseException as error:
        W.json_save(dest / 'status.json', {'status': 'failed', 'entrypoint': 'CLI', 'error': str(error)})
        (dest / 'error.log').write_text(traceback.format_exc(), encoding='utf8')
        raise


def _oryvia_public_main():
    try:
        sys.exit(main() or 0)
    except Exception as error:
        print('ANALYSIS_ERROR: ' + str(error), file=sys.stderr)
        sys.exit(1)
