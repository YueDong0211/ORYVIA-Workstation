"""Identify table headers without changing sample identifiers or measurement values."""
import csv
import re
import unicodedata


ALIASES = {
    'sample_id': ('sample_id', 'sample', 'IID', '#IID', 'ID', 'taxon', 'taxa', 'individual_id', 'accession', 'accession_id', 'material_id', '样本', '样本编号', '样本ID', '材料', '材料编号', '材料ID', '个体编号', '品种编号'),
    'marker_id': ('marker', 'marker_id', 'snp', 'snp_id', 'rsid', 'rs#', 'variant_id', '标记', '标记编号', '标记ID', '变异编号', '变异ID', '位点编号', '位点ID'),
    'chromosome': ('chromosome', 'chr', 'chrom', '#CHROM', '染色体', '染色体号', '染色体编号'),
    'position': ('position', 'pos', 'bp', 'base_pair_location', 'physical_position', '物理位置', '物理位置(bp)', '碱基位置'),
    'p_value': ('P', 'p_value', 'p.value', 'p-value', 'pval', 'p_wald', 'P值', '原始P值', '关联P值'),
    'beta': ('beta', 'β', 'effect', 'effect_size', 'estimate', 'b', '效应值', '效应估计', '回归系数'),
    'se': ('se', 'stderr', 'standard_error', 'beta_se', 'se_beta', '标准误', '标准误差', '效应标准误'),
    'ref': ('ref', 'reference_allele', '参考等位基因'),
    'alt': ('alt', 'alternative_allele', 'alternate_allele', '替代等位基因', '备选等位基因'),
    'effect_allele': ('effect_allele', 'EA', 'A1', '效应等位基因'),
    'other_allele': ('other_allele', 'NEA', 'A2', '非效应等位基因', '其他等位基因'),
    'group': ('group', 'subgroup', 'population', 'subpopulation', '群体', '亚群', '分组', '群体分组'),
    'trait': ('trait', 'phenotype', 'trait_name', '性状', '性状名称', '表型名称'),
    'environment': ('environment', 'environment_id', 'env', '环境', '环境编号'),
    'value': ('value', 'measurement_value', '测定值', '测量值', '表型值'),
    'hap_id': ('hap_id', 'haplotype_id', '单倍型编号', '单倍型ID'),
    'gene_id': ('gene_id', '基因编号', '基因ID'),
    'og_id': ('og_id', 'orthogroup_id', '直系同源组编号', '直系同源组ID'),
    'n': ('sample_size', 'n_obs', '样本量', '有效样本数'),
}


def key(text):
    normalized = unicodedata.normalize('NFKC', str(text)).lstrip('\ufeff').strip().casefold()
    return re.sub(r'(?<=\w)[\s_.-]+(?=\w)', '', normalized)


_FIELDS = {key(alias): field for field, names in ALIASES.items() for alias in names}


def field_candidates(headers, role=None):
    seen={_FIELDS.get(key(h)) for h in headers}
    variant_table=(role in ('variant_map','gwas','gwas_summary') or
                   {'chromosome','position'} <= seen and
                   (bool(seen & {'p_value','beta','ref','alt'}) or len(headers)==3))
    result = {}
    for index, name in enumerate(headers):
        field = _FIELDS.get(key(name))
        if variant_table and key(name)=='id':
            field='marker_id'
        if field:
            result.setdefault(field, []).append({'index': index, 'name': name})
    return result


def diagnostic(code, message, hint, *, row=None, column=None, field=None, candidates=(), sample=(),
               upload_id=None, indexed_candidates=(), limits=None, expected_columns=None, actual_columns=None):
    details = {'code': code, 'message': message, 'hint': hint, 'row': row, 'column': column,
               'field': field, 'upload_id': upload_id,
               'indexed_candidates': [{'index':i['index'],'name':str(i['name'])[:96]} for i in indexed_candidates],
               'candidates': [str(x)[:96] for x in candidates[:20]],
               'sample': [str(x)[:96] for x in sample[:6]]}
    if limits is not None:
        details['limits'] = limits
    if expected_columns is not None and actual_columns is not None:
        details.update(expected_columns=expected_columns, actual_columns=actual_columns)
    return details


class TableProblem(ValueError):
    def __init__(self, code, message, hint, **context):
        super().__init__(message)
        self.details = diagnostic(code, message, hint, **context)

    def as_dict(self):
        d = self.details
        return {'code': d['code'], 'message': str(self), 'hint': d['hint'],
                'details': d, 'params': {}, 'retryable': False}


def delimiter_for(header):
    """Return a separator outside quoted labels, or None for a whitespace table."""
    plain = re.sub(r'"(?:[^"]|"")*"', '', header)
    if '\t' in plain:
        return '\t'
    if ';' in plain and plain.count(';') >= plain.count(','):
        return ';'
    return ',' if ',' in plain else None


def csv_records(stream, delimiter):
    """Data row coordinates elsewhere in the table API refer to logical records."""
    reader = csv.reader(stream, delimiter=delimiter, strict=True)
    record_number = 1
    try:
        for row in reader:
            yield row
            record_number += 1
    except csv.Error as error:
        raise TableProblem('invalid_quoting', f'Invalid quoted field in record {record_number}.',
                           'Close the quoted field and double a literal quote inside a field.',
                           row=record_number) from error


def width_problem(row, expected, actual):
    return TableProblem('row_width', f'Record {row}: expected {expected} columns, found {len(actual)}.',
                        'Check the delimiter and quote embedded separators. Use an empty cell for a missing measurement.',
                        row=row, column=min(expected,len(actual))+1, sample=actual,
                        expected_columns=expected, actual_columns=len(actual))
