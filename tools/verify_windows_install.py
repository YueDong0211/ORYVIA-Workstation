"""Check the published Windows installer with a synthetic analysis and export."""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import subprocess
import time
from urllib.parse import urlparse
from urllib.request import build_opener, ProxyHandler, Request
import zipfile


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def wait_until(read, at_most=180):
    stop = time.monotonic() + at_most
    while time.monotonic() < stop:
        state = read()
        if state['status'] == 'complete':
            return state
        if state['status'] in {'failed', 'partial', 'cancelled', 'error'}:
            raise RuntimeError(state)
        time.sleep(0.5)
    raise TimeoutError('The local example did not finish in time.')


def smoke(app, expected_version):
    assert not (app/'oryvia_r_native.dll').exists()
    assert 'mashr' in (app/'mash_adapter.R').read_text(encoding='utf-8-sig')
    runtime_name = 'msvcp140-a4c2229bdc2a2a630acdc095b4d86008.dll'
    for folder in ('numpy.libs', 'pandas.libs'):
        assert digest(app/'vendor'/folder/runtime_name) == 'a4c2229bdc2a2a630acdc095b4d86008e5c3e3bc7773174354f3da4f5beb9cde'
    state = json.loads((app / 'launcher_state.json').read_bytes())
    url = state['url'].rstrip('/')
    assert urlparse(url).hostname == '127.0.0.1'
    opener = build_opener(ProxyHandler({}))
    token = json.load(opener.open(url + '/api/bootstrap', timeout=20))['token']

    def raw(path, body=None, media='application/json'):
        if not path.startswith('/') or path.startswith('//'):
            raise ValueError('Expected a local application route')
        if isinstance(body, dict):
            body = json.dumps(body).encode()
        headers = {'Content-Type': media, 'X-Workstation-Token': token} if body is not None else {}
        with opener.open(Request(url + path, data=body, headers=headers), timeout=45) as reply:
            return reply.read()

    def api(path, body=None):
        return json.loads(raw(path, body))

    identity = api('/api/identity')
    assert identity['release'] == expected_version and identity['pid'] == state['pid']
    assert json.loads(raw('/tutorials/catalog.json'))['lessons']
    catalog = api('/api/method-library-catalog')
    methods = catalog['methods']
    assert len(methods) == 101 and sum(bool(row.get('callable')) for row in methods) == 84
    assert any(row.get('id') == 'finite_df_projection' and row.get('title_en') for row in methods)
    assert catalog['formula_card_crosswalk'] == []
    parts = []
    example_dims = []
    for kind in ('genotype', 'phenotype'):
        name = kind + '.tsv'
        data = raw('/api/v1/examples/' + name)
        example_dims.append(len(data.splitlines()[0].split(b'\t')) - 1)
        upload = json.loads(raw('/api/v1/files?filename=' + name, data, 'application/octet-stream'))
        parts.append({'upload_id': upload['upload_id'], 'type': kind})
    dataset = api('/api/v1/datasets', {'files': parts})
    assert dataset['ready']
    job = api('/api/v1/runs', {'dataset_id': dataset['dataset_id'], 'model': 'GLM', 'name': 'Installation check'})
    run = '/api/v1/runs/' + job['id']
    wait_until(lambda: api(run))
    association_rows = len(raw(run + '/files/association.tsv').splitlines()) - 1
    assert association_rows == math.prod(example_dims)
    json.loads(raw(run + '/files/analysis.json'))
    run_summary = api(run + '/files/summary.json')
    assert run_summary['engine_config']['model'] == 'GLM'
    diagnostic = run_summary['inflation_diagnostic']
    expected_high = [trait['trait'] for trait in run_summary['traits'] if (trait.get('lambda_gc') or 0) > 1.1]
    assert (diagnostic['traits'] if diagnostic else []) == expected_high
    assert not diagnostic or ('model' not in diagnostic and diagnostic['threshold'] == 1.1)
    assert all('kinship' in r['reason'].lower() for r in run_summary['model_recommendations'])
    # Exercise the installed native diagnostic even when the example has no inflated trait.
    check = "import sys;from pathlib import Path;p=Path.cwd();sys.path[:0]=[str(p),str(p/'vendor')];from oryvia_core.plan import inflation_diagnostic;import json;print(json.dumps(inflation_diagnostic('GLM',[{'trait':'Height','lambda_gc':1.4}])))"
    answer = json.loads(subprocess.check_output([str(app/'runtime/python/python.exe'),'-I','-B','-X','utf8','-c',check],cwd=app))
    assert answer['traits'] == ['Height'] and answer['threshold'] == 1.1 and 'model' not in answer

    if tuple(map(int, expected_version.split("."))) >= (2026, 12, 10, 8):
        probe = """
import json
from pathlib import Path
import sys
import math
directory = Path.cwd()
sys.path[:0] = [str(directory), str(directory / 'vendor')]
import observation_likelihood as likelihood
assert Path(likelihood.__file__).suffix == '.pyd'
example = likelihood.example()
output = likelihood.analyze(example, {'missingness_rationale': 'Coordinate 2 is omitted by design.'})
summary = output['tables']['likelihood_summary'][0]
assert summary['observation_unit'] == example['unit'] and summary['observed_n'] == 2
assert math.isclose(summary['log_likelihood'], -math.log(2 * math.pi) - (math.log(2) + 3) / 2, abs_tol=1e-12, rel_tol=0)
print(json.dumps(summary))
"""
        installed_likelihood = json.loads(subprocess.check_output(
            [str(app/'runtime/python/python.exe'),'-I','-B','-X','utf8','-c',probe],cwd=app))
    else:
        installed_likelihood = None

    table = 'ID,P,beta,se,effect_scale,se_scale,neg_log10_p\na,.8,.2,.1,linear,log_odds,100\nb,.03,.2,,linear,linear,'
    result = api('/api/gwas-import', {'text':table, 'trait':'Y', 'model':'GLM', 'effect_direction':'higher',
        'effect_unit':'cm', 'full_results':True, 'effect_coding_confirmed':True, 'comparable_effects_confirmed':True})
    with zipfile.ZipFile(io.BytesIO(raw(result['download_url']))) as archive:
        rows = list(csv.DictReader(io.StringIO(archive.read('normalized_gwas.tsv').decode('utf-8-sig')), delimiter='\t'))
    assert [float(r['p_value']) for r in rows] == [.8,.03]
    assert [float(r['input_subset_bh_q']) for r in rows] == [.8,.06]
    assert [r['se'] for r in rows] == ['0.1',''] and not result['posterior']['ready']
    plot = api('/api/gwas-figures', {'import_id':result['id'], 'config':{'plots':['qq'], 'threshold':'bh',
        'full_universe_confirmed':True, 'include_tiff':False}})
    wait_until(lambda:api(plot['status_url']))
    result = api(plot['result_url'])
    with zipfile.ZipFile(io.BytesIO(raw(result['download_url']))) as archive:
        points = list(csv.DictReader(io.StringIO(archive.read('render/'+result['pages'][0]['data']).decode('utf-8-sig')), delimiter='\t'))
        assert any(n.endswith('.pdf') for n in archive.namelist())
    assert [r['marker_id'] for r in points] == ['b','a']
    scores = [float(r['display_neg_log10_p']) for r in points]
    assert all(math.isclose(x,-math.log10(p)) for x,p in zip(scores,[.03,.8]))
    return dict(observed_likelihood=installed_likelihood, release=identity['release'], verified_local_runtime_files=2, readable_external_r_analyses=True, method_library_entries=len(methods), callable_method_entries=84, genotype_markers=example_dims[0], phenotype_traits=example_dims[1],
                glm_rows=association_rows, glm_inflated_traits=expected_high, inflation_check=answer, exported_p=[.8,.03], exported_bh_q=[.8,.06], qq_scores=scores, qq_pdf=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--expected-version', default='2026.12.10.7', help='Release reported by the running installed service.')
    parser.add_argument('--installer', type=Path, required=True)
    parser.add_argument('--sha256', required=True)
    parser.add_argument('--extract', type=Path, required=True, help='A new directory retained for any further checks.')
    parser.add_argument('--receipt', type=Path, required=True)
    parser.add_argument('--offline-wheel-cache', type=Path, help='Pass a pre-staged wheel directory to offline Setup.')
    args = parser.parse_args()
    digest_value = digest(args.installer)
    assert digest_value == args.sha256.lower()
    extract = args.extract.resolve()
    if extract.exists():
        raise FileExistsError('Use a new private test directory.')
    options = ['/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/PORTABLE=1', '/DIR=' + str(extract)]
    if args.offline_wheel_cache is not None:
        options.extend(['/OFFLINE=1', '/WHEELCACHE=' + str(args.offline_wheel_cache.resolve(strict=True))])
    subprocess.run([str(args.installer.resolve()), *options], check=True, timeout=600)
    app = extract / 'ORYVIA_Workstation_App'
    assert all((app/(name+'.pyd')).is_file() and not (app/(name+'.py')).exists() for name in ('gwas_adapter','mash_bridge','engine'))
    assert not any((app/name).exists() for name in ('vendor/fitz','vendor/pymupdf','static/brand/dragon-bubbles','tests','manuscript','runtime/R','workspace_data'))
    assert not (app/'r_library').exists()
    assert len(list(app.rglob('*.pyd'))) > 20
    # Fingerprint the clean extraction before the app creates a local study or settings.
    content_digest = hashlib.sha256()
    members = sorted((p.relative_to(extract).as_posix(),p) for p in extract.rglob('*') if p.is_file())
    for name,p in members:
        content_digest.update(f'{digest(p)}  {name}\n'.encode())
    manifest = json.loads((Path(__file__).resolve().parents[1] / 'packaging/scientific-inputs.sha256.json').read_bytes())
    extension_count = 0
    readable_r_count = 0
    if manifest['version'] == args.expected_version:
        source_root = Path(__file__).resolve().parents[1] / 'application'
        for name, entry in manifest['python_extensions'].items():
            if digest(source_root / name) != entry['source_sha256'] or digest(app / entry['release_module']) != entry['release_sha256']:
                raise ValueError(f'Native extension or source checksum differs for {name}')
            extension_count += 1
        for name, expected in manifest['readable_r_methods'].items():
            if digest(source_root / name) != expected or digest(app / name) != expected:
                raise ValueError(f'R method checksum differs for {name}')
            readable_r_count += 1
    command = [str(app/'runtime/python/python.exe'),'-I','-B','-X','utf8',str(app/'isolated_entry.py')]
    subprocess.run([*command,'bootstrap.py','--port','0','--no-browser'],cwd=app,check=True,timeout=420)
    try:
        result = smoke(app, args.expected_version)
    finally:
        # Call the same installed stop_workstation function through its isolated
        # entry so CI preserves the original traceback on Windows shutdown errors.
        stop_probe = app / 'release_check_stop.py'
        with stop_probe.open('x', encoding='utf-8') as stream:
            stream.write('from stop import stop_workstation\nraise SystemExit(stop_workstation())\n')
        try:
            subprocess.run([*command, stop_probe.name],cwd=app,check=True,timeout=60)
        finally:
            stop_probe.unlink()
    result.update(verified_extension_count=extension_count, verified_readable_r_count=readable_r_count, installer_sha256=digest_value,clean_extraction_sha256=content_digest.hexdigest(),clean_member_count=len(members))
    args.receipt.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(result))

if __name__ == '__main__':
    main()

