"""Numeric import boundaries: exact decimal tails, ordinary zero, and disk dosage."""
from pathlib import Path
from decimal import Decimal, localcontext
from contextlib import closing
import gzip
import copy
import json
import math
import sys
import tempfile
import unittest

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import gwas_adapter as summary
import population_workflow as population


def normalize(text):
    return summary.normalize_gwas({'text': text, 'trait': 'height', 'model': 'GLM',
        'effect_direction': 'higher', 'effect_unit': 'cm per allele', 'full_results': True,
        'effect_coding_confirmed': True, 'comparable_effects_confirmed': True})


class SummaryNumericTests(unittest.TestCase):
    def test_subnormal_p_order_bh_qq_and_tsv_round_trip(self):
        from standard_gwas_figures import source_qc
        observed = [Decimal('3.1e-324'), Decimal('6.9e-324')]
        exact_q = [2 * observed[0], observed[1]]
        result = normalize('ID,beta,se,P\na,.2,.1,3.1e-324\nb,.2,.1,6.9e-324')
        self.assertEqual(result['rows'][0]['p_value'], result['rows'][1]['p_value'])
        for data in (result, normalize(summary.table_tsv(result['rows']))):
            qc = source_qc(data, {'plots': ['qq']})
            self.assertEqual(qc['included_rows'], 2)
            for i, row in enumerate(data['rows']):
                self.assertAlmostEqual(row['input_subset_bh_neg_log10_q'], float(-exact_q[i].log10()), places=12)
                self.assertAlmostEqual(qc['rows'][i]['display_neg_log10_p'], float(-observed[i].log10()), places=12)
        log_only = normalize('ID,beta,se,NEG_LOG10_P\na,.2,.1,323.4\nb,.2,.1,323.2')
        replay = normalize(summary.table_tsv(log_only['rows']))
        self.assertEqual([r['neg_log10_p'] for r in replay['rows']], [323.4,323.2])

    def test_ordinary_zero_and_exponent_zero_are_exact_zero(self):
        for token in ('0', '-0', '0e-1000', '-0.000e+9999'):
            with self.subTest(token=token):
                errors = []
                self.assertEqual(summary._num(token, 'beta', errors), 0)
                self.assertEqual(errors, [])

    def test_nonzero_underflow_never_becomes_effect_or_probability_zero(self):
        for field in ('beta', 'se', 'p_value', 'position', 'n', 'odds_ratio'):
            for token in ('1e-400', '-1e-400', '0.0001e-1000'):
                with self.subTest(field=field, token=token):
                    errors = []
                    self.assertIsNone(summary._num(token, field, errors))
                    self.assertEqual(errors, [f'nonzero_{field}_underflows_binary64'])

    def test_representable_subnormal_overflow_and_missing(self):
        for field in ('beta', 'se', 'p_value'):
            errors = []
            self.assertEqual(summary._num('5e-324', field, errors), math.ulp(0.0))
            self.assertEqual(errors, [])
            self.assertIsNone(summary._num('1e400', field, errors))
            self.assertEqual(errors, ['invalid_' + field])
        for token in ('NA', '.', '', None):
            errors = []
            self.assertIsNone(summary._num(token, 'beta', errors))
            self.assertEqual(errors, [])

    def test_extreme_p_preserves_log_raw_and_valid_effects(self):
        raw = 'ID,beta,se,P\n1e-400,.3,.1,1e-400\n0e-1000,.2,.1,1e-999999'
        result = normalize(raw)
        self.assertTrue(result['posterior']['ready'])
        self.assertEqual([r['marker_id'] for r in result['rows']], ['1e-400', '0e-1000'])
        self.assertEqual([r['neg_log10_p'] for r in result['rows']], [400., 999999.])
        self.assertTrue(all(r['p_value'] is None and r['p_value_valid'] and r['effect_se_valid'] for r in result['rows']))
        self.assertEqual(result['rows'][0]['source']['P'], '1e-400')
        self.assertEqual(result['provenance']['source_text'], raw)
        json.dumps(result, allow_nan=False)

    def test_mixed_family_bh_matches_independent_decimal_with_ties_and_missing(self):
        tokens = ['1e-400', '1e-400', '.01', '.2', 'NA']
        result = normalize('ID,beta,se,P\n' + '\n'.join(f'm{i},.2,.1,{p}' for i, p in enumerate(tokens)))
        with localcontext() as context:
            context.prec = 60
            values = [Decimal(p) for p in tokens[:-1]]
            expected = [min(Decimal(1), *(values[j] * 4 / (j + 1) for j in range(i, 4))) for i in range(4)]
            for row, q in zip(result['rows'], expected):
                self.assertEqual(row['input_subset_bh_n'], 4)
                self.assertAlmostEqual(row['input_subset_bh_neg_log10_q'], float(-q.log10()), places=12)
                if q < Decimal.from_float(math.ulp(0.0)) / 2:
                    self.assertIsNone(row['input_subset_bh_q'])
                else:
                    self.assertAlmostEqual(row['input_subset_bh_q'], float(q), places=14)
        self.assertEqual(result['rows'][0]['input_subset_bh_neg_log10_q'], result['rows'][1]['input_subset_bh_neg_log10_q'])
        self.assertIsNone(result['rows'][-1]['input_subset_bh_n'])

    def test_reported_zero_remains_distinct_from_positive_underflow(self):
        result = normalize('ID,beta,se,P\na,.2,.1,0e-1000\nb,.2,.1,1e-400\nc,.2,.1,5e-324\nd,.2,.1,.2')
        zero, tiny, subnormal, _ = result['rows']
        self.assertEqual(zero['p_value'], 0)
        self.assertIsNone(zero['neg_log10_p'])
        self.assertIsNone(zero['input_subset_bh_q'])
        self.assertIsNone(zero['input_subset_bh_neg_log10_q'])
        self.assertIn('reported_zero_p_preserved_not_exact_zero_probability', zero['notes'])
        self.assertIsNone(tiny['p_value'])
        self.assertIsNone(tiny['input_subset_bh_neg_log10_q'])
        self.assertGreater(subnormal['p_value'], 0)
        self.assertIsNone(subnormal['input_subset_bh_q'])
        self.assertTrue(all(r['input_subset_bh_n'] == 4 for r in result['rows']))
        self.assertTrue(all(r['input_subset_bh_status'] == 'unavailable_reported_zero_without_log' for r in result['rows']))
        self.assertTrue(all(r['input_subset_bh_q'] is None for r in result['rows']))
        self.assertEqual(zero['p_magnitude_status'], 'reported_zero_magnitude_unknown')

    def test_saved_log_p_has_no_synthetic_floor(self):
        result = normalize('ID,beta,se,NEG_LOG10_P\na,.2,.1,1000\nb,.2,.1,2')
        self.assertIsNone(result['rows'][0]['p_value'])
        self.assertEqual(result['rows'][0]['neg_log10_p'], 1000)
        self.assertAlmostEqual(result['rows'][0]['input_subset_bh_neg_log10_q'], 1000 - math.log10(2))
        self.assertEqual(result['rows'][1]['p_value'], .01)
        self.assertTrue(result['posterior']['ready'])

    def test_invalid_p_does_not_rewrite_or_invalidate_valid_effect_and_se(self):
        for token in ('-1e-400', '1e400', '2', '-.1'):
            result = normalize(f'ID,beta,se,P\na,.2,.1,{token}\nb,.3,.1,.2')
            self.assertTrue(result['rows'][0]['effect_se_valid'])
            self.assertFalse(result['rows'][0]['p_value_valid'])
            self.assertTrue(result['posterior']['ready'])
            self.assertEqual(result['rows'][0]['beta'], .2)
            self.assertEqual(result['rows'][1]['input_subset_bh_n'], 1)

    def test_invalid_effects_do_not_remove_valid_p_from_its_family(self):
        result = normalize('ID,beta,se,P\na,1e-400,.1,.01\nb,.2,1e-400,.02\nc,1e400,.1,.03\nd,.2,.1,.2')
        self.assertEqual(result['row_count'], 4)
        self.assertFalse(result['posterior']['ready'])
        self.assertTrue(all(r['p_value_valid'] and r['input_subset_bh_n'] == 4 for r in result['rows']))
        self.assertTrue(all(not r['effect_se_valid'] for r in result['rows'][:3]))
        self.assertIsNone(result['rows'][0]['beta'])
        self.assertEqual(result['rows'][0]['source']['beta'], '1e-400')

    def test_effect_metadata_preserves_p_family_and_qq_membership(self):
        from standard_gwas_figures import source_qc, _threshold
        prefix = 'ID,P,beta,se,effect_scale,se_scale,effect_direction\n'
        for metadata in ('linear,log_odds,higher', 'linear,linear,sideways', 'unknown,,higher'):
            with self.subTest(metadata=metadata):
                result = normalize(prefix + 'a,.8,.2,.1,' + metadata + '\nb,.03,.2,.1,linear,linear,higher')
                a, b = result['rows']
                self.assertFalse(a['effect_se_valid'])
                self.assertFalse(result['posterior']['ready'])
                self.assertTrue(a['p_value_valid'])
                self.assertEqual((a['input_subset_bh_n'], b['input_subset_bh_n']), (2, 2))
                self.assertAlmostEqual(b['input_subset_bh_q'], .06)
                qc = source_qc(result, {'plots': ['qq'], 'threshold': 'bh', 'full_universe_confirmed': True})
                group = qc['groups'][('height', 'GLM')]
                self.assertEqual([r['marker_id'] for r in group], ['a', 'b'])
                self.assertEqual(_threshold(group, result, qc['options'], qc)['discoveries'], 0)

    def test_conflicting_log_uses_mapped_raw_p_in_bh_qq_and_saved_table(self):
        from standard_gwas_figures import source_qc, _qq
        result = normalize('ID,P,beta,se,neg_log10_p\na,.8,.2,.1,100\nb,.03,.2,.1,')
        a, b = result['rows']
        self.assertTrue(result['posterior']['ready'])
        self.assertTrue(a['p_value_valid'])
        self.assertEqual(a['source']['neg_log10_p'], '100')
        self.assertIn('saved_log_p_differs_raw_p_log_used', a['notes'])
        self.assertEqual(a['neg_log10_p'], -math.log10(.8))
        self.assertEqual((a['input_subset_bh_n'], b['input_subset_bh_n']), (2, 2))
        self.assertAlmostEqual(b['input_subset_bh_q'], .06)
        with tempfile.TemporaryDirectory() as tmp:
            summary.write_import(result, tmp)
            saved = json.loads((Path(tmp) / 'normalized_gwas.json').read_text(encoding='utf-8'))
            qc = source_qc(saved, {'plots': ['qq']})
            qq, _ = _qq(qc['groups'][('height', 'GLM')], .95, False)
            self.assertEqual([r['marker_id'] for r in qq], ['b', 'a'])
            self.assertAlmostEqual(qq[-1]['display_neg_log10_p'], -math.log10(.8))

    def test_duplicate_identity_still_invalidates_both_contracts(self):
        result = normalize('ID,beta,se,P\na,.2,.1,1e-400\na,.2,.1,.01\nb,.3,.1,.2')
        for row in result['rows'][:2]:
            self.assertFalse(row['effect_se_valid'])
            self.assertFalse(row['p_value_valid'])
            self.assertIsNone(row['input_subset_bh_n'])
        self.assertFalse(result['posterior']['ready'])

    def test_raw_underflow_p_is_authoritative_over_separate_log_without_tolerance(self):
        result = normalize('ID,beta,se,P,NEG_LOG10_P\na,.2,.1,1e-400,200\nb,.3,.1,.2,')
        row = result['rows'][0]
        self.assertIn('saved_log_p_differs_raw_p_log_used', row['notes'])
        self.assertEqual(row['source']['NEG_LOG10_P'], '200')
        self.assertTrue(row['p_value_valid'])
        self.assertEqual(row['neg_log10_p'], 400)
        self.assertTrue(row['effect_se_valid'])

    def test_reported_zero_with_saved_log_uses_saved_magnitude_in_bh(self):
        for extra in ('', '\nb,.2,.1,.2,'):
            with self.subTest(no_log_only_member=True, extra=extra):
                no_null = normalize('ID,beta,se,P,NEG_LOG10_P\na,.2,.1,0,400' + extra)
                row = no_null['rows'][0]
                self.assertTrue(all(r['p_value'] is not None for r in no_null['rows']))
                self.assertIsNone(row['input_subset_bh_q'])
                self.assertAlmostEqual(row['input_subset_bh_neg_log10_q'], 400 - math.log10(len(no_null['rows'])))
        result = normalize('ID,beta,se,P,NEG_LOG10_P\na,.2,.1,0,400\nb,.2,.1,1e-400,\nc,.2,.1,.01,\nd,.2,.1,.2,')
        first, second = result['rows'][:2]
        self.assertEqual(first['p_value'], 0)
        self.assertIsNone(first['input_subset_bh_q'])
        self.assertAlmostEqual(first['input_subset_bh_neg_log10_q'], 400 - math.log10(2))
        self.assertEqual(first['input_subset_bh_neg_log10_q'], second['input_subset_bh_neg_log10_q'])
        self.assertTrue(all(r['input_subset_bh_n'] == 4 for r in result['rows']))

    def test_log_family_decimal_oracle_is_invariant_to_input_permutation(self):
        tokens = ['4.7e-500', '1e-400', '1e-400', '.0003', '.2', '1']
        with localcontext() as context:
            context.prec = 60
            values = [Decimal(x) for x in tokens]
            expected = [float(-min(Decimal(1), *(values[j] * 6 / (j + 1) for j in range(i, 6))).log10()) for i in range(6)]
        for order in ([5, 3, 1, 4, 2, 0], [0, 2, 1, 3, 4, 5], [4, 3, 5, 2, 0, 1]):
            result = normalize('ID,beta,se,P\n' + '\n'.join(f'm{i},.2,.1,{tokens[i]}' for i in order))
            for row in result['rows']:
                i = int(row['marker_id'][1:])
                self.assertAlmostEqual(row['input_subset_bh_neg_log10_q'], expected[i], places=12)
                self.assertEqual(row['input_subset_bh_n'], 6)

    def test_public_export_retains_raw_and_log_fields(self):
        result = normalize('ID,beta,se,P\na,.2,.1,1e-400\nb,.3,.1,.2')
        with tempfile.TemporaryDirectory() as tmp:
            summary.write_import(result, tmp)
            recovered = json.loads((Path(tmp) / 'normalized_gwas.json').read_text(encoding='utf8'))
            self.assertEqual(recovered['rows'][0]['source']['P'], '1e-400')
            self.assertIsNone(recovered['rows'][0]['p_value'])
            self.assertEqual(recovered['rows'][0]['neg_log10_p'], 400)
            self.assertIn('input_subset_bh_neg_log10_q', (Path(tmp) / 'normalized_gwas.tsv').read_text(encoding='utf8'))

    def test_existing_figure_contract_keeps_log_only_rows(self):
        from standard_gwas_figures import source_qc
        result = normalize('ID,beta,se,P\na,.2,.1,1e-400\nb,.3,.1,.2')
        qc = source_qc(result, {'plots': ['qq']})
        self.assertEqual(qc['included_rows'], 2)
        self.assertEqual(qc['rows'][0]['display_neg_log10_p'], 400)
        self.assertFalse(qc['rows'][0]['reported_zero_without_log'])

    def test_figure_qc_respects_p_contract_with_unrepresentable_effect(self):
        from standard_gwas_figures import source_qc
        result = normalize('ID,beta,se,P\na,1e-400,.1,.01\nb,.3,1e-400,.2')
        qc = source_qc(result, {'plots': ['qq']})
        self.assertEqual(qc['included_rows'], 2)
        self.assertEqual(qc['excluded_rows'], 0)
        self.assertFalse(qc['rows'][0]['volcano_effect_usable'])
        self.assertTrue(qc['rows'][1]['volcano_effect_usable'])

    def test_figure_qc_legacy_errors_and_invalid_p_remain_excluded(self):
        from standard_gwas_figures import source_qc
        result = normalize('ID,beta,se,P\na,1e-400,.1,.01\nb,.3,.1,.2')
        legacy = copy.deepcopy(result)
        for row in legacy['rows']:row.pop('p_value_valid')
        self.assertEqual(source_qc(legacy, {'plots': ['qq']})['excluded_rows'], 1)
        invalid = normalize('ID,beta,se,P\na,.2,.1,-1e-400\nb,.3,.1,.2')
        self.assertEqual(source_qc(invalid, {'plots': ['qq']})['excluded_rows'], 1)


class PopulationNumericTests(unittest.TestCase):
    def test_number_keeps_representable_subnormal_true_zero_and_missing(self):
        self.assertEqual(population._number('5e-324', 'test'), math.ulp(0.0))
        self.assertEqual(population._number('0e-1000', 'test'), 0)
        self.assertTrue(math.isnan(population._number('NA', 'test')))
        for token in ('1e-400', '-1e-400'):
            with self.assertRaisesRegex(ValueError, 'float64'):
                population._number(token, 'phenotype row 2')
        with self.assertRaises(ValueError):
            population._number('1e400', 'phenotype row 2')

    def test_matrix_binary64_underflow_is_explicit_not_a_valid_zero(self):
        for token in ('1e-400', '-1e-400'):
            with tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp); path = root / 'matrix.tsv'
                path.write_text(f'sample_id\tm1\n1e-400\t{token}\n', encoding='utf8')
                with closing(population._create_db(root)) as db:
                    with self.assertRaisesRegex(ValueError, 'm1.*float64'):
                        population._import_matrix({'path': str(path)}, root, db, population._config({}), None)

    def test_matrix_binary64_precision_subnormal_and_string_ids_survive(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp); path = root / 'matrix.tsv'
            tokens = ['1e-100', '5e-324', '0.12345678901234567', '0e-1000']
            labels = ['1e-400', 'subnormal', 'ordinary', '0e-1000']
            path.write_text('sample_id\tm1\n' + '\n'.join(f'{label}\t{token}' for label, token in zip(labels, tokens)) + '\n', encoding='utf8')
            with closing(population._create_db(root)) as db:
                ids, _, dtype, *_ = population._import_matrix({'path': str(path)}, root, db, population._config({}), None)
            self.assertEqual(ids, labels)
            self.assertEqual(dtype, 'float64')
            stored = np.fromfile(root / 'genotypes.bin', dtype=np.float64)
            np.testing.assert_array_equal(stored, np.array([float(t) for t in tokens], dtype=np.float64))
            self.assertGreater(stored[1], 0)

    def test_vcf_ds_loss_has_raw_audit_missing_policy_and_no_gt_fallback(self):
        tokens = ['1e-400', '1e-100', '5e-324', '1e-45', '0e-1000', '1e400', 'NA', '-1e-400']
        for compressed in (False, True):
            with self.subTest(compressed=compressed), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp); path = root / ('input.vcf.gz' if compressed else 'input.vcf')
                text = '##fileformat=VCFv4.2\n#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\t' + '\t'.join('s'+str(i) for i in range(len(tokens))) + '\n'
                text += '1\t1\t1e-400\tA\tG\t.\tPASS\t.\tGT:DS\t' + '\t'.join('1/1:'+x for x in tokens) + '\n'
                if compressed:
                    with gzip.open(path, 'wt', encoding='utf8') as handle:handle.write(text)
                else:path.write_text(text, encoding='utf8')
                with closing(population._create_db(root)) as db:
                    *_, audit = population._import_vcf({'path': str(path)}, root, db, population._config({'dosage_field':'DS'}), None)
                stored = np.fromfile(root / 'genotypes.bin', dtype=np.float64)
                self.assertTrue(np.isnan(stored[[0,5,6,7]]).all())
                np.testing.assert_array_equal(stored[1:4], np.array([float(t) for t in tokens[1:4]]))
                self.assertEqual(stored[4], 0)
                self.assertEqual(audit['missing_calls'], 4)
                self.assertEqual(audit['invalid_calls_treated_missing'], 3)
                self.assertEqual(audit['nonrepresentable_ds_calls'], {'binary64_underflow': 2})
                self.assertEqual([v['raw_value'] for v in audit['nonrepresentable_ds_examples']], ['1e-400', '-1e-400'])
                self.assertTrue(all(v['marker_id'] == '1e-400' for v in audit['nonrepresentable_ds_examples']))
                self.assertIn('no fallback from ds to gt', audit['call_policy'].lower())


if __name__ == '__main__':
    unittest.main()
