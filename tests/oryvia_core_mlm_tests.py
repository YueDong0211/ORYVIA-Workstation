"""Mixed linear model (WP-18): acceptance tests from architecture review section 1.

1. h = 0 gives the GLM's beta, SE and P to 1e-8.
2. Agreement with an independent dense generalised least squares to 1e-8.
3. REML under the null agrees with a dense maximisation over h.
4. Missing genotype cells are mean-filled and the number is recorded.
5. Principal components and kinship are used together (scope and records).
6. Plan rules: Relatedness supports an MLM recommendation. GLM lambda above 1.1 produces an inflation diagnostic.
7. Null simulation with kinship structure: lambda GC calibrated for MLM (60 replicates), inflated for GLM.
"""
import csv
import os
import json
import math
import shutil
import sys
import tempfile
import unittest
from pathlib import Path

import numpy as np
from scipy import stats

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from oryvia_core import association, intake, mixed, plan as planning  # noqa: E402
from oryvia_core.profile import profile  # noqa: E402

PRESENT = [f'S{i:03d}' for i in range(60)]


def _vanraden(G, ploidy=2):
    p = G.mean(axis=0) / ploidy
    Z = G - ploidy * p
    return Z @ Z.T / (ploidy * np.sum(p * (1 - p)))


def _population(rng, n, m, subpops=3, fst=0.12):
    """Genotypes with population structure (drift from one ancestral frequency) and the group label."""
    ancestral = rng.uniform(0.1, 0.9, m)
    drift = rng.beta(ancestral * (1 - fst) / fst, (1 - ancestral) * (1 - fst) / fst, size=(subpops, m))
    group = np.repeat(np.arange(subpops), int(np.ceil(n / subpops)))[:n]
    return rng.binomial(2, drift[group]).astype(float), group


class MixedModelUnits(unittest.TestCase):
    def test_vanraden_kinship_matches_the_formula_with_mean_filled_missing_cells(self):
        rng = np.random.default_rng(1)
        G = rng.binomial(2, rng.uniform(0.1, 0.9, 30), size=(25, 30)).astype(float)
        G_missing = G.copy()
        G_missing[3, 4] = np.nan
        G_missing[10, 20] = np.nan
        K, receipt = mixed.vanraden_kinship(lambda a, b: G_missing[:, a:b], 25, 30, 2, 1.0, block=7)
        filled = G_missing.copy()
        col_mean = np.nanmean(G_missing, axis=0)
        filled[np.isnan(filled)] = np.take(col_mean, np.where(np.isnan(G_missing))[1])
        self.assertTrue(np.allclose(K, _vanraden(filled), rtol=1e-12, atol=1e-12))
        self.assertEqual(receipt['filled_cells_for_kinship'], 2)
        self.assertEqual(receipt['markers_used'], 30)

    def test_normalised_kinship_has_mean_diagonal_one(self):
        rng = np.random.default_rng(2)
        K = _vanraden(rng.binomial(2, 0.4, size=(20, 40)).astype(float))
        K0 = mixed.normalise_kinship(K)
        self.assertAlmostEqual(float(np.trace(K0)) / 20, 1.0, places=12)

    def test_reml_estimate_matches_a_dense_maximisation_over_h(self):
        rng = np.random.default_rng(3)
        n = 50
        G = rng.binomial(2, rng.uniform(0.1, 0.9, 40), size=(n, 40)).astype(float)
        K0 = mixed.normalise_kinship(_vanraden(G))
        X = np.column_stack([np.ones(n), rng.normal(size=n)])
        L = np.linalg.cholesky(K0 + 1e-9 * np.eye(n))
        y = 0.7 * (L @ rng.normal(size=n)) + 0.7 * rng.normal(size=n) + X @ [1.0, 0.3]
        estimate = mixed.estimate_h(y, X, K0)

        def dense(h):
            V = h * K0 + (1 - h) * np.eye(n)
            Vi = np.linalg.inv(V)
            A = X.T @ Vi @ X
            P = Vi - Vi @ X @ np.linalg.inv(A) @ X.T @ Vi
            q = X.shape[1]
            return -0.5 * ((n - q) * math.log((y @ P @ y) / (n - q)) + np.linalg.slogdet(V)[1] + np.linalg.slogdet(A)[1])
        grid = np.linspace(0.0, 0.999, 3000)
        values = np.array([dense(h) for h in grid])
        self.assertLess(abs(estimate['h'] - grid[np.argmax(values)]), 2e-3)
        self.assertGreaterEqual(estimate['loglik'], values.max() - 1e-6)

    def test_h_is_exactly_zero_when_there_is_no_kinship_signal(self):
        rng = np.random.default_rng(4)
        n = 40
        K0 = np.eye(n)
        X = np.column_stack([np.ones(n), rng.normal(size=n)])
        y = X @ [1.0, 0.2] + rng.normal(size=n)
        estimate = mixed.estimate_h(y, X, K0)
        self.assertEqual(estimate['h'], 0.0)

    def test_scan_matches_dense_generalised_least_squares_to_1e8(self):
        rng = np.random.default_rng(5)
        n, m = 45, 6
        G = rng.binomial(2, rng.uniform(0.2, 0.8, m), size=(n, m)).astype(float)
        K0 = mixed.normalise_kinship(_vanraden(G + rng.normal(0, 0.3, G.shape)))
        X = np.column_stack([np.ones(n), rng.normal(size=n)])
        y = X @ [0.5, -0.4] + np.linalg.cholesky(K0 + 1e-9 * np.eye(n)) @ rng.normal(size=n) + rng.normal(size=n)
        h = 0.45
        ctx = mixed.MixedContext(y, X, K0, h)
        out = mixed.scan_mixed_block(G, ctx, ploidy=2, encoding='dosage', maf_min=0.0, missing_max=1.0, mac_min=0)
        V = h * K0 + (1 - h) * np.eye(n)
        Vi = np.linalg.inv(V)
        for j in range(m):
            Z = np.column_stack([X, G[:, j]])
            A = Z.T @ Vi @ Z
            coef = np.linalg.solve(A, Z.T @ Vi @ y)
            r = y - Z @ coef
            sigma2 = float(r @ Vi @ r) / (n - Z.shape[1])
            se = math.sqrt(sigma2 * np.linalg.inv(A)[-1, -1])
            p = 2 * stats.t.sf(abs(coef[-1] / se), n - Z.shape[1])
            self.assertAlmostEqual(out['beta'][j], coef[-1], delta=1e-8)
            self.assertAlmostEqual(out['se'][j], se, delta=1e-8)
            self.assertAlmostEqual(out['p_value'][j], p, delta=1e-8)

    def test_missing_cells_are_mean_filled_and_counted_per_marker(self):
        rng = np.random.default_rng(6)
        n, m = 40, 5
        G = rng.binomial(2, 0.4, size=(n, m)).astype(float)
        G[0, 0] = np.nan
        G[5, 0] = np.nan
        G[7, 3] = np.nan
        K0 = mixed.normalise_kinship(_vanraden(np.where(np.isnan(G), 0.8, G)))
        X = np.column_stack([np.ones(n)])
        ctx = mixed.MixedContext(rng.normal(size=n), X, K0, 0.3)
        out = mixed.scan_mixed_block(G, ctx, ploidy=2, encoding='dosage', maf_min=0.0, missing_max=1.0, mac_min=0)
        self.assertEqual(out['filled'].tolist(), [2, 0, 0, 1, 0])
        self.assertTrue(np.all(out['status'] == 'tested'))


class MixedEngine(unittest.TestCase):
    """Engine-level checks on a small two-table run written to disk."""

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix='oryvia_mlm_'))
        self.addCleanup(shutil.rmtree, self.dir, True)
        self.rng = np.random.default_rng(7)
        self.n, self.m = 60, 8
        self.G, self.group = _population(self.rng, self.n, self.m)
        self.ids = PRESENT[:self.n]
        self.y = 0.9 * self.G[:, 2] + 0.7 * self.group + self.rng.normal(size=self.n)

    def write_files(self, genotypes=None, covariates=None):
        geno = self.dir / 'genotype.tsv'
        G = self.G if genotypes is None else genotypes
        geno.write_text('sample_id\t' + '\t'.join(f'm{j}' for j in range(self.m)) + '\n' +
                        ''.join(s + '\t' + '\t'.join('NA' if np.isnan(v) else str(int(v)) for v in r) + '\n'
                                for s, r in zip(self.ids, G)), encoding='utf-8')
        pheno = self.dir / 'phenotype.tsv'
        pheno.write_text('sample_id\tyield\n' + ''.join(f'{s}\t{v:.6f}\n' for s, v in zip(self.ids, self.y)), encoding='utf-8')
        sources = [{'role': 'genotype', 'path': geno, 'name': geno.name}, {'role': 'phenotype', 'path': pheno, 'name': pheno.name}]
        if covariates is not None:
            cov = self.dir / 'covariates.tsv'
            cov.write_text('sample_id\tPC1\tPC2\n' + ''.join(f'{s}\t{a:.6f}\t{b:.6f}\n' for s, (a, b) in zip(self.ids, covariates)),
                           encoding='utf-8')
            sources.append({'role': 'covariates', 'path': cov, 'name': cov.name})
        return sources

    def run_engine(self, sources, **config):
        out = Path(tempfile.mkdtemp(prefix='run_', dir=self.dir))
        base = {'block_size': 64, 'maf_min': 0.0, 'missing_max': 1.0}
        result = association.run_population(sources, dict(base, **config), out)
        with (out / 'association.tsv').open(encoding='utf-8') as f:
            rows = {r['marker_id']: r for r in csv.DictReader(f, delimiter='\t')}
        return result, rows, out

    def test_h_zero_equals_the_glm_to_1e8(self):
        sources = self.write_files()
        _, glm, _ = self.run_engine(sources, model='GLM')
        _, mlm, _ = self.run_engine(sources, model='MLM', mlm_fixed_h=0.0)
        for name in glm:
            for column in ('beta', 'se', 'p_value'):
                self.assertAlmostEqual(float(mlm[name][column]), float(glm[name][column]), delta=1e-8, msg=(name, column))

    def test_engine_mixed_model_equals_dense_gls_at_the_fixed_h(self):
        sources = self.write_files()
        result, rows, _ = self.run_engine(sources, model='MLM', mlm_fixed_h=0.4)
        K = _vanraden(self.G)
        K0 = mixed.normalise_kinship(K)
        X = np.ones((self.n, 1))
        V = 0.4 * K0 + 0.6 * np.eye(self.n)
        Vi = np.linalg.inv(V)
        y_file = np.array([float(f'{v:.6f}') for v in self.y])   # the phenotype file keeps six decimals
        for j in range(self.m):
            Z = np.column_stack([X, self.G[:, j]])
            A = Z.T @ Vi @ Z
            coef = np.linalg.solve(A, Z.T @ Vi @ y_file)
            r = y_file - Z @ coef
            se = math.sqrt(float(r @ Vi @ r) / (self.n - 2) * np.linalg.inv(A)[-1, -1])
            p = 2 * stats.t.sf(abs(coef[-1] / se), self.n - 2)
            row = rows[f'm{j}']
            self.assertAlmostEqual(float(row['beta']), coef[-1], delta=1e-8)
            self.assertAlmostEqual(float(row['se']), se, delta=1e-8)
            self.assertAlmostEqual(float(row['p_value']), p, delta=1e-8)
        self.assertEqual(result['summary']['traits'][0]['model'], 'MLM')

    def test_records_model_h_and_filled_cells(self):
        G = self.G.copy()
        G[1, 0] = np.nan
        G[9, 4] = np.nan
        sources = self.write_files(genotypes=G)
        result, rows, out = self.run_engine(sources, model='MLM')
        trait = result['summary']['traits'][0]
        self.assertEqual(trait['model'], 'MLM')
        record = trait['mlm']
        self.assertEqual(record['missing_genotype_cells_filled'], 2)
        self.assertEqual(record['markers_with_filled_cells'], 2)
        self.assertGreater(record['h'], 0.0)
        self.assertLessEqual(record['h'], 0.999)
        analysis = json.loads((out / 'analysis.json').read_text(encoding='utf-8'))
        self.assertEqual(analysis['model'], 'MLM')
        self.assertEqual(analysis['method']['mlm']['kinship']['markers_used'], self.m)
        self.assertIs(analysis['method']['mlm']['loco'], False)
        self.assertIn('VanRaden PM (2008)', json.dumps(analysis['method']['mlm']['references']))

    def test_principal_components_and_kinship_are_used_together(self):
        pcs = np.column_stack([self.group, self.rng.normal(size=self.n)])
        sources = self.write_files(covariates=pcs)
        result, rows, out = self.run_engine(sources, model='MLM', mlm_fixed_h=0.3)
        analysis = json.loads((out / 'analysis.json').read_text(encoding='utf-8'))
        self.assertEqual(analysis['method']['structure_adjustment']['kinship_or_mixed_model'], True)
        self.assertIn('mixed linear model', analysis['method']['scope'])
        self.assertIn('PC1', analysis['method']['scope'] + json.dumps(result['summary']['traits'][0]['covariates']))
        self.assertTrue(all(float(r['p_value']) >= 0 for r in rows.values() if r['p_value']))

    def test_glm_remains_the_default_and_unknown_models_are_refused(self):
        plan = planning.plan_gwas(self.dataset())
        self.assertEqual(plan['model'], 'GLM')
        with self.assertRaisesRegex(ValueError, 'runs the blocked GLM only'):
            association._config({'model': 'FARMCPU'})
        with self.assertRaises(ValueError):
            planning.plan_gwas(self.dataset(), {'model': 'FARMCPU'})

    def dataset(self):
        sources = self.write_files()
        files = [{'upload_id': 'g' * 32, 'path': sources[0]['path'], 'name': sources[0]['name'], 'sha256': intake.sha256(sources[0]['path'])},
                 {'upload_id': 'p' * 32, 'path': sources[1]['path'], 'name': sources[1]['name'], 'sha256': intake.sha256(sources[1]['path'])}]
        return intake.assemble(files)


class PlanRules(unittest.TestCase):
    def test_cryptic_relatedness_recommends_mlm_without_switching(self):
        rng = np.random.default_rng(8)
        base = rng.binomial(2, 0.35, size=(20, 60)).astype(float)
        G = np.vstack([base, base[:10] + (rng.random((10, 60)) < 0.02)])   # ten near-duplicates: cryptic relatedness
        ids = [f'R{i:03d}' for i in range(G.shape[0])]
        tmp = Path(tempfile.mkdtemp(prefix='oryvia_rel_'))
        self.addCleanup(shutil.rmtree, tmp, True)
        geno = tmp / 'genotype.tsv'
        geno.write_text('sample_id\t' + '\t'.join(f'm{j}' for j in range(60)) + '\n' +
                        ''.join(s + '\t' + '\t'.join(str(int(v)) for v in r) + '\n' for s, r in zip(ids, G)), encoding='utf-8')
        pheno = tmp / 'phenotype.tsv'
        pheno.write_text('sample_id\ty\n' + ''.join(f'{s}\t{v:.5f}\n' for s, v in zip(ids, rng.normal(size=len(ids)))), encoding='utf-8')
        files = [{'upload_id': 'g' * 32, 'path': geno, 'name': geno.name, 'sha256': intake.sha256(geno)},
                 {'upload_id': 'p' * 32, 'path': pheno, 'name': pheno.name, 'sha256': intake.sha256(pheno)}]
        dataset = intake.assemble(files)
        dataset['profile'] = profile(dataset)
        kin = dataset['profile']['kinship']
        self.assertGreaterEqual(kin['pairs_at_or_above_threshold'], 10)
        plan = planning.plan_gwas(dataset)
        self.assertEqual(plan['model'], 'GLM')
        rec = plan['model_recommendation']
        self.assertEqual((rec['model'], rec['applied'], rec['source']), ('MLM', False, 'yu2006'))
        self.assertIn('yu2006', plan['sources'])
        self.assertIn('pairs', rec['reason'])

    def test_no_relatedness_gives_no_recommendation(self):
        from oryvia_core.profile import _kinship_profile
        rng = np.random.default_rng(9)
        G = rng.binomial(2, rng.uniform(0.2, 0.8, 200), size=(40, 200)).astype(float)
        kin = _kinship_profile(G, 2)
        self.assertGreater(kin['threshold'], 0.125)          # 5 / sqrt(200): noise at this marker count
        self.assertEqual(kin['pairs_at_or_above_threshold'], 0)
        dataset = {'files': [], 'profile': {'kinship': kin}}
        self.assertIsNone(planning._model_recommendation(dataset, 'GLM'))

    def test_genomic_inflation_reports_traits_for_review_without_selecting_a_model(self):
        traits = [{'trait': 'yield', 'lambda_gc': 1.35}, {'trait': 'height', 'lambda_gc': 1.1},
                  {'trait': 'missing', 'lambda_gc': None}]
        diagnostic = planning.inflation_diagnostic('GLM', traits)
        self.assertEqual(diagnostic['traits'], ['yield'])
        self.assertNotIn('model', diagnostic)
        self.assertIn('Polygenic effects', diagnostic['reason'])
        self.assertIsNone(planning.inflation_diagnostic('GLM', traits[1:]))
        self.assertIsNone(planning.inflation_diagnostic('MLM', traits))


class PipelineRuns(unittest.TestCase):
    """A complete run through pipeline.execute: the model is carried through; recommendations are reported, not applied."""

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp(prefix='oryvia_mlm_run_'))
        self.addCleanup(shutil.rmtree, self.dir, True)

    def dataset(self, y_from_group):
        rng = np.random.default_rng(31)
        n, m = 120, 250
        G, group = _population(rng, n, m, subpops=3, fst=0.2)
        ids = [f'P{i:03d}' for i in range(n)]
        y = (y_from_group * group) + rng.normal(size=n)
        geno = self.dir / f'genotype_{y_from_group}.tsv'
        geno.write_text('sample_id\t' + '\t'.join(f'm{j}' for j in range(m)) + '\n' +
                        ''.join(s + '\t' + '\t'.join(str(int(v)) for v in r) + '\n' for s, r in zip(ids, G)), encoding='utf-8')
        pheno = self.dir / f'phenotype_{y_from_group}.tsv'
        pheno.write_text('sample_id\tyield\n' + ''.join(f'{s}\t{v:.5f}\n' for s, v in zip(ids, y)), encoding='utf-8')
        files = [{'upload_id': 'g' * 32, 'path': geno, 'name': geno.name, 'sha256': intake.sha256(geno)},
                 {'upload_id': 'p' * 32, 'path': pheno, 'name': pheno.name, 'sha256': intake.sha256(pheno)}]
        return intake.assemble(files)

    def run_plan(self, dataset, overrides):
        from oryvia_core.pipeline import execute, write_json
        plan = planning.plan_gwas(dataset, overrides)
        run = Path(tempfile.mkdtemp(prefix='run_', dir=self.dir))
        write_json(run / 'request.json', {'name': 'mlm', 'dataset': dataset, 'plan': plan})
        write_json(run / 'status.json', {'status': 'queued'})
        state = execute(run)
        self.assertEqual(state['status'], 'complete', state.get('error'))
        return run

    def test_mlm_plan_runs_end_to_end_and_records_the_model(self):
        from oryvia_core.pipeline import read_json
        run = self.run_plan(self.dataset(0.0), {'model': 'MLM', 'structure_pcs': 2})
        summary = read_json(run / 'summary.json')
        self.assertEqual(summary['engine_config']['model'], 'MLM')
        self.assertEqual(summary['plan']['model'], 'MLM')
        self.assertGreater(summary['traits'][0]['tested_n'], 0)
        self.assertEqual(summary['provenance']['parameters_used']['engine_config']['model'], 'MLM')

    def test_confounded_glm_reports_inflation_and_keeps_the_fitted_model(self):
        from oryvia_core.pipeline import read_json
        run = self.run_plan(self.dataset(1.2), {'structure_pcs': 0})
        summary = read_json(run / 'summary.json')
        self.assertEqual(summary['engine_config']['model'], 'GLM')
        self.assertGreater(summary['traits'][0]['lambda_gc'], 1.1)
        self.assertEqual(summary['inflation_diagnostic']['traits'], [summary['traits'][0]['trait']])
        for recommendation in summary['model_recommendations']:
            self.assertIn('kinship', recommendation['reason'].lower())


class NullSimulation(unittest.TestCase):
    """Acceptance under a null with kinship structure: no marker effect, no principal components.

    Criteria (review ruling): the mean lambda GC over replicates lies in 0.95-1.05 (a single replicate's
    lambda has a sampling SD near 0.09 with 400 markers, so the per-replicate share is not informative);
    the pooled empirical size over all null tests of all replicates is 0.04-0.06 at alpha 0.05 and
    0.006-0.014 at alpha 0.01; the GLM on the same data is clearly inflated.

    The default run uses 60 replicates. Set ORYVIA_MLM_FULL_SIMULATION=1 for the full 200.
    """

    def test_null_calibration_of_the_mixed_model_and_inflation_of_the_glm(self):
        replicates = 200 if os.environ.get('ORYVIA_MLM_FULL_SIMULATION') == '1' else 60
        rng = np.random.default_rng(20261201)
        n, m = 150, 400
        mlm_lambdas, glm_lambdas, estimates = [], [], []
        mlm_p, glm_p = [], []
        for _ in range(replicates):
            G, group = _population(rng, n, m, subpops=3, fst=0.15)
            K0 = mixed.normalise_kinship(_vanraden(G))
            L = np.linalg.cholesky(K0 + 1e-8 * np.eye(n))
            y = math.sqrt(0.5) * (L @ rng.normal(size=n)) + math.sqrt(0.5) * rng.normal(size=n)   # polygenic, no marker effect
            X = np.ones((n, 1))
            est = mixed.estimate_h(y, X, K0)
            ctx = mixed.MixedContext(y, X, K0, est['h'])
            scan = mixed.scan_mixed_block(G, ctx, ploidy=2, encoding='dosage', maf_min=0.0, missing_max=1.0, mac_min=0)
            mlm_lambdas.append(float(np.nanmedian(scan['t'] ** 2) / 0.454936423119572))
            mlm_p.append(scan['p_value'][np.isfinite(scan['p_value'])])
            estimates.append(est['h'])
            # GLM: ordinary least squares with the intercept only, one marker at a time
            t2, pv = [], []
            for j in range(m):
                if np.std(G[:, j]) == 0:
                    t2.append(np.nan)
                    pv.append(np.nan)
                    continue
                Z = np.column_stack([X, G[:, j]])
                coef = np.linalg.lstsq(Z, y, rcond=None)[0]
                r = y - Z @ coef
                se = math.sqrt(float(r @ r) / (n - 2) * np.linalg.inv(Z.T @ Z)[-1, -1])
                t = coef[-1] / se
                t2.append(t * t)
                pv.append(2 * stats.t.sf(abs(t), n - 2))
            glm_lambdas.append(float(np.nanmedian(t2) / 0.454936423119572))
            glm_p.append(np.asarray(pv)[np.isfinite(pv)])
        mlm_pool, glm_pool = np.concatenate(mlm_p), np.concatenate(glm_p)
        mlm_mean, glm_mean = float(np.mean(mlm_lambdas)), float(np.nanmean(glm_lambdas))
        size05, size01 = float(np.mean(mlm_pool < 0.05)), float(np.mean(mlm_pool < 0.01))
        print(f'\n  null simulation, {replicates} replicates, n={n}, m={m}, tests pooled {mlm_pool.size}: '
              f'MLM lambdaGC mean {mlm_mean:.3f} (sd {np.std(mlm_lambdas, ddof=1):.3f}); '
              f'empirical size P<0.05 {size05:.4f}, P<0.01 {size01:.4f}; '
              f'GLM lambdaGC mean {glm_mean:.3f}, GLM P<0.05 {np.mean(glm_pool < 0.05):.4f}; '
              f'mean h {np.mean(estimates):.3f}')
        self.assertTrue(0.95 <= mlm_mean <= 1.05, mlm_mean)
        self.assertTrue(0.04 <= size05 <= 0.06, size05)
        self.assertTrue(0.006 <= size01 <= 0.014, size01)
        self.assertGreater(glm_mean, 1.3, glm_mean)


if __name__ == '__main__':
    unittest.main(verbosity=2)
