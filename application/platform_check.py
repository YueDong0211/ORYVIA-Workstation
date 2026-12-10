#!/usr/bin/env python3
"""Native computational self-check; no installation, server or user-data analysis."""
from __future__ import annotations
import argparse
import datetime
import importlib
import importlib.metadata
import importlib.util
import json
import os
from pathlib import Path
import platform
import subprocess
import sys
import tempfile
import time
from platform_runtime import run_bounded

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent


def require(condition, message):
    if not condition:
        raise AssertionError(message)


def self_check(full=False):
    started = time.monotonic()
    receipt = {
        'schema': 'oryvia.native_platform_check.v1',
        'started_utc': datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'scope': 'Native computational self-check with synthetic fixtures; not a browser, deployment or biological validation test',
        'full': bool(full), 'system': platform.system(), 'architecture': platform.machine(),
        'platform': platform.platform(), 'python': sys.version, 'executable': sys.executable,
        'application_root': str(HERE), 'checks': [], 'tools': {},
        'writes': 'Temporary synthetic calculation files are removed; only the requested receipt is retained',
    }

    def check(name, fn, required=True):
        before = time.monotonic()
        row = {'name': name, 'required': required}
        try:
            detail = fn()
            row.update(status='PASS', detail=detail)
        except Exception as exc:
            row.update(status='FAIL' if required else 'UNAVAILABLE', error=type(exc).__name__ + ': ' + str(exc))
        row['seconds'] = round(time.monotonic() - before, 3)
        receipt['checks'].append(row)
        print(row['status'] + ': ' + name, flush=True)
        return row.get('detail') if row['status'] == 'PASS' else None

    check('Python 3.12 or newer', lambda: require(sys.version_info >= (3, 12), 'Python 3.12+ is required'))
    for module, distribution in [('numpy', 'numpy'), ('scipy', 'scipy'), ('pandas', 'pandas'),
                                 ('openpyxl', 'openpyxl'), ('xlrd', 'xlrd'),
                                 ('matplotlib', 'matplotlib'), ('pymupdf', 'PyMuPDF')]:
        def load(module=module, distribution=distribution):
            importlib.import_module(module)
            return {'version': importlib.metadata.version(distribution)}
        # An absent optional auditor is unavailable; a broken installed copy
        # is a failure and must not be reported as a successful environment.
        try:
            installed = importlib.util.find_spec(module) is not None
        except (ImportError, ValueError, AttributeError):
            installed = True  # A broken import spec is a failure, not absence.
        check('Import ' + distribution, load, required=distribution!='PyMuPDF' or installed)

    with tempfile.TemporaryDirectory(prefix='oryvia_platform_check_') as temporary:
        temp = Path(temporary)

        def association():
            import numpy as np
            from engine import _scan_context
            from gwas_models import null_model_context, prepare_structure
            rng = np.random.default_rng(7021)
            X = rng.binomial(2, .4, (32, 24)).astype(float)
            y = 2 + 1.3 * X[:, 0] + rng.normal(0, .3, 32)
            D = np.ones((32, 1))
            ids = ['S' + str(i) for i in range(32)]
            variants = [{'marker_id': 'V' + str(j), 'chromosome': '1', 'position': j + 1} for j in range(24)]
            pcs, K, structure = prepare_structure(X, ids, variants,
                {'pca_mode': 'auto', 'pc_count': 2, 'kinship_mode': 'auto'}, temp / 'structure')
            require(pcs.shape == (32, 2) and np.allclose(K, K.T), 'Invalid PCA or kinship shape')
            ctx, glm_receipt = null_model_context(y, D)
            beta, se, _, good = _scan_context(ctx, X)
            design = np.column_stack((D, X[:, 0]))
            direct = np.linalg.lstsq(design, y, rcond=None)[0]
            residual = y - design @ direct
            expected_se = np.sqrt((residual @ residual / 30) * np.linalg.inv(design.T @ design)[-1, -1])
            require(good[0] and np.allclose([beta[0], se[0]], [direct[-1], expected_se]), 'GLM disagrees with independent OLS')
            mixed, mixed_receipt = null_model_context(y, D, K)
            mb, ms, _, mg = _scan_context(mixed, X)
            h = mixed_receipt['h2']
            covariance = h * K + (1 - h) * np.eye(32)
            precision = np.linalg.inv(covariance)
            normal_inverse = np.linalg.inv(design.T @ precision @ design)
            coefficients = normal_inverse @ design.T @ precision @ y
            residual = y - design @ coefficients
            expected_mse = np.sqrt((residual @ precision @ residual / 30) * normal_inverse[-1, -1])
            require(mg[0] and np.allclose([mb[0], ms[0]], [coefficients[-1], expected_mse], atol=1e-7), 'MLM disagrees with independent GLS at fitted covariance')
            return {'sample_n': 32, 'marker_n': 24, 'glm_beta': float(beta[0]), 'mlm_beta': float(mb[0]),
                    'fitted_h2': h, 'structure_markers': structure['structure_marker_n']}

        check('Native PCA, kinship, GLM and MLM', association)

        def stress():
            import numpy as np
            from stress_response import analyze_stress
            result = analyze_stress([[10, 7], [20, 17], [30, 27]], ['A', 'B', 'C'], ['control', 'stress'],
                {'control_trait': 'control', 'stress_trait': 'stress', 'unit': 'synthetic units',
                 'phenotype': 'synthetic trait', 'comparable_confirmed': True, 'direction': 'higher',
                 'bootstrap_replicates': 100, 'seed': 17}, temp / 'stress')
            interval = result['summary']['bootstrap']['intervals']['mean_change']
            require(np.allclose([interval[k] for k in ['estimate', 'lower', 'upper']], [-3, -3, -3]), 'Paired constant difference did not survive resampling')
            return {'paired_n': 3, 'change': interval['estimate'], 'exports': len(result['files'])}

        check('Paired stress response and seeded bootstrap', stress)

        def population():
            import numpy as np
            from population_evolution import analyze_population
            result = analyze_population([[0, 1], [0, 1], [2, 1], [2, 1]], ['A', 'B', 'C', 'D'],
                ['fixed', 'heterozygous'], ['one', 'one', 'two', 'two'], {'nj': True}, temp / 'population')
            require(np.isclose(result['fst_summary'][0]['hudson_fst'], 5 / 9), 'Hudson ratio of sums failed known example')
            require(result['tree']['status'] == 'complete' and result['tree']['rooted'] is False, 'NJ tree unavailable')
            require(np.isclose(result['distances']['matrix'][0][2], .5), 'Dosage distance failed known example')
            return {'hudson_fst': result['fst_summary'][0]['hudson_fst'], 'tree': result['tree']['status']}

        check('Population frequencies, Hudson FST and NJ', population)

        def simulation():
            import numpy as np
            from population_evolution import simulate_domestication
            cfg = {'p0': .25, 'N': 100, 'generations': 3, 'replicates': 200, 's': .1, 'h': .5, 'seed': 872}
            first = simulate_domestication(cfg, temp / 'simulation')
            second = simulate_domestication(cfg)
            require(first['trajectory_summary'] == second['trajectory_summary'], 'Seeded trajectories differ')
            expected = .25 * .75 * (1 - (1 - 1 / 200) ** 3)
            require(np.isclose(first['neutral_analytic_moments'][-1]['variance'], expected), 'Neutral variance formula failed')
            return {'replicates': 200, 'generations': 3, 'neutral_variance': expected}

        check('Wright-Fisher seeded simulation and analytic moments', simulation)

        def probe_tools():
            from platform_runtime import find_executable, r_environment
            from mash_bridge import availability
            from gwas_models import rmvp_status
            from read_mapping import available
            tools = {'mashr': availability(), 'rMVP': rmvp_status(force=True), 'Bowtie2': available()}
            for name, env, relative in [('Rscript', 'HAP_RSCRIPT', 'runtime/R/bin/Rscript.exe'),
                                         ('PLINK2', 'HAP_PLINK2', 'runtime/plink2/plink2.exe')]:
                executable = find_executable('plink2' if name == 'PLINK2' else name, env, relative, HERE)
                info = {'available': False, 'path': executable}
                if executable:
                    try:
                        output = run_bounded([executable, '--version'], capture_output=True, text=True,
                            encoding='utf8', errors='replace', timeout=20,
                            env=r_environment(HERE) if name == 'Rscript' else None,
                            creationflags=subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0)
                        info.update(available=output.returncode == 0, returncode=output.returncode,
                                    version_output=(output.stdout + output.stderr).strip()[:2000])
                    except (OSError, subprocess.SubprocessError) as exc:
                        info['error'] = str(exc)
                tools[name] = info
            receipt['tools'] = tools
            return {key: value.get('available', False) for key, value in tools.items()}

        check('Optional native tool discovery and versions', probe_tools, required=False)

        def farmcpu():
            import numpy as np
            from gwas_models import run_farmcpu
            rng = np.random.default_rng(801)
            n, m = 60, 90
            X = rng.binomial(2, .35, (n, m)).astype(float)
            y = 2 + 2 * X[:, 0] + rng.normal(0, .4, n)
            variants = [{'marker_id': 'V' + str(j), 'chromosome': 'chr' + str(j // 30 + 1), 'position': 1000 + j % 30 * 2000000} for j in range(m)]
            rows, excluded, info = run_farmcpu(X, y, np.ones((n, 1)), ['S' + str(i) for i in range(n)], variants,
                {'max_loop': 3, 'threads': 1, 'method_bin': 'static', 'timeout': 180, 'seed': 0}, temp / 'farmcpu')
            lead = next(row for row in rows if row['index'] == 0)
            require(lead['beta'] > 1 and 0 <= lead['p_value'] < 1 and len(rows) + len(excluded) == m, 'Native FarmCPU result failed synthetic fixture')
            return {'version': info['version'], 'rows': len(rows), 'lead_beta': lead['beta']}

        def mash():
            import numpy as np
            import pandas as pd
            from mash_bridge import run_mash
            rng = np.random.default_rng(281)
            estimates = rng.normal(0, .2, (60, 2))
            estimates[:10] += np.array([1.2, .8])
            frame = pd.DataFrame(estimates, index=['P' + str(i) for i in range(60)], columns=['trait1', 'trait2'])
            standard_errors = pd.DataFrame(.2, index=frame.index, columns=frame.columns)
            result = run_mash(frame, standard_errors, temp / 'mash', config={'seed': 1, 'timeout': 180, 'em_max_iter': 10})
            require(len(result['rows']) == 240 and all(np.isfinite(row['benefit_mean']) for row in result['rows']), 'Native mash did not recover all marginals')
            return {'marginals': len(result['rows']), 'replay_checks': result['receipt']['replay_checks'],
                    'em_diagnostics': result['receipt']['em_diagnostics']}

        for name, key, operation in [('Native mash fit and exact marginal replay', 'mashr', mash),
                                      ('Native rMVP FarmCPU association', 'rMVP', farmcpu)]:
            if full and receipt['tools'].get(key, {}).get('available'):
                check(name, operation)
            else:
                receipt['checks'].append({'name': name, 'status': 'SKIPPED', 'required': False,
                    'reason': 'Optional tool unavailable' if full else 'Use --full to run installed optional R engines'})

    receipt['status'] = 'FAIL' if any(row['status'] == 'FAIL' for row in receipt['checks']) else 'PASS'
    receipt['seconds'] = round(time.monotonic() - started, 3)
    receipt['summary'] = {status: sum(row['status'] == status for row in receipt['checks'])
                          for status in ['PASS', 'FAIL', 'SKIPPED', 'UNAVAILABLE']}
    return receipt


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--full', action='store_true', help='Also execute installed mashr and rMVP engines on small synthetic fixtures')
    parser.add_argument('--output', type=Path, default=HERE / 'logs' / 'platform_check_receipt.json', help='JSON receipt destination')
    args = parser.parse_args()
    result = self_check(args.full)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False), encoding='utf8')
    print(result['status'] + ': ' + str(args.output.resolve()), flush=True)
    return 0 if result['status'] == 'PASS' else 1


def _oryvia_public_main():
    raise SystemExit(main())
