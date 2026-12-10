"""Write a compact reading order for each workbench calculation and its actual evidence."""
import csv
from pathlib import Path

from historical_methods import _spreadsheet_cell


def write(dest, result):
    summary = result.get('summary', {})
    rows = []
    def entry(kind, name, value):
        if value is not None:
            rows.append((kind, name, value))
    entry('run', 'method', result['method_id'])
    entry('run', 'execution_status', result['execution_status'])
    entry('run', 'synthetic', result['source_provenance']['synthetic'])
    fields = ('species','assembly','trait','unit','measurement','measurement_unit','variance_unit','loss_unit',
              'input_rows','marker_count','family_size','mean_tested','variance_tested','mean_calls_q05',
              'variance_calls_q05','replicate_kind','protocol','included_materials','excluded','mode',
              'decision','selected','development_groups','confirmation_groups_planned','confirmation_groups',
              'wins','paired_group_mean_gain','worst_group_gain','round_alpha','one_sided_sign_p',
               'selected_filter','calibration_groups','signal_preservation_status','test_groups_with_resolved_decision','display_scale','group_harm_limit','mean_gain_margin','interpretation','technical_noise','scope')
    if result['method_id']=='grouped_decision_tree':
        fields+=('groups','final_depth','metric','tree_loss_exact','baseline_loss_exact','loss_gain_exact')
    elif result['method_id']=='stratified_sample_allocation':
        fields+=('sample_size','variance_unit','variance_exact','proportional_reference_variance_exact','optimality')
    elif result['method_id']=='contrast_support_plan':
        fields+=('observed_rank','full_menu_rank','selected_rank','minimum_cost','greedy_cost',
                 'cost_unit','budget','tied_minimum_plans','enumerated_plans')
    for name in fields:
        if name in summary and not isinstance(summary[name], (list, dict)):
            entry('finding', name, summary[name])
    for name, rows_of_data in result.get('tables', {}).items():
        if isinstance(rows_of_data, list):
            entry('table_rows', name, len(rows_of_data))
    for name, target in result.get('table_exports', {}).items():
        entry('table_file', name, target)
    for filename in ('confirmation_request.json','next_round_receipt.json'):
        if (Path(dest)/filename).is_file():
            entry('follow_up', filename, filename)
    filename = 'results_guide.tsv'
    with (Path(dest)/filename).open('x', encoding='utf-8-sig', newline='') as stream:
        writer = csv.writer(stream, delimiter='\t')
        writer.writerow(('section','field','value'))
        for kind, name, value in rows:
            writer.writerow((kind, _spreadsheet_cell(name), _spreadsheet_cell(value)))
    result['reading_guide'] = filename

