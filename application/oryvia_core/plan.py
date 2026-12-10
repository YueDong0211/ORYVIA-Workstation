"""Harness parameter plans: recommended settings with reasons and sources; user values win."""
from __future__ import annotations

import math
from pathlib import Path

SOURCES = {
    'marees2018': 'Marees AT et al. (2018) A tutorial on conducting genome-wide association studies: '
                  'quality control and statistical analysis. Int J Methods Psychiatr Res 27:e1608. doi:10.1002/mpr.1608',
    'price2006': 'Price AL et al. (2006) Principal components analysis corrects for stratification in '
                 'genome-wide association studies. Nat Genet 38:904-909. doi:10.1038/ng1847',
    'bh1995': 'Benjamini Y, Hochberg Y (1995) Controlling the false discovery rate. J R Stat Soc B 57:289-300',
    'patterson2006': 'Patterson N, Price AL, Reich D (2006) Population structure and eigenanalysis. PLoS Genet 2:e190. '
                     'doi:10.1371/journal.pgen.0020190',
    'yang2011': 'Yang J et al. (2011) Genomic inflation factors under polygenic inheritance. Eur J Hum Genet 19:807-812. '
                'doi:10.1038/ejhg.2011.39',
    'devlin1999':'Devlin B, Roeder K (1999) Genomic control for association studies. Biometrics 55:997-1004. '
                  'doi:10.1111/j.0006-341x.1999.00997.x',
    'oryvia_default': 'ORYVIA software default: an empirical setting of this software, not a value taken from a publication.',
    'yu2006': 'Yu J et al. (2006) A unified mixed-model method for association mapping that accounts for multiple levels of '
              'relatedness. Nat Genet 38:203-208. doi:10.1038/ng1702',
}

KINSHIP_PAIR_THRESHOLD = 0.125   # software threshold on mean-diagonal-normalised kinship (not a validated cut-off)
LAMBDA_DIAGNOSTIC_THRESHOLD = 1.1  # Application threshold for reviewing a GLM QQ plot.

# Numeric domains are separate from suggested values. The limits tied to a
# dataset are added after sample matching and the genotype encoding are known.
MAX_SAFE_INTEGER = 2 ** 53 - 1
LIMITS = {'maf_min': (0.0, 0.5), 'missing_max': (0.0, 1.0), 'sample_missing_max': (0.0, 1.0),
          'mac_min': (0, MAX_SAFE_INTEGER), 'structure_pcs': (0, MAX_SAFE_INTEGER),
          'block_size': (1, MAX_SAFE_INTEGER)}
WHOLE_NUMBERS = ('structure_pcs', 'block_size', 'mac_min')
DEFAULT_PCS = 3        # used only when no Tracy-Widom profile is available; a software default
MAC_DEFAULT = 10       # minor allele copies; a software default


class PlanSettingError(ValueError):
    """A rejected setting carries the field and the same constraints as the plan."""

    def __init__(self, field, message, **constraint):
        super().__init__(message)
        self.field = field
        self.constraint = constraint

    def as_dict(self):
        error = {'code': 'invalid_plan_setting', 'message': str(self), 'retryable': False,
                 'params': {'field': self.field, **self.constraint}}
        if self.constraint['kind'] == 'number':
            error['diagnostic'] = {'field': self.field,
                                   'limits': {key: self.constraint[key] for key in ('min', 'max', 'integer')}}
        return error


QC_NOTES = [
    {'id': 'hwe',
     'text': 'No Hardy-Weinberg filter. Inbred lines and selfing crops are far from Hardy-Weinberg proportions by design, '
             'so a deviation there does not indicate a genotyping error; Marees et al. (2018) apply the filter to random-mating samples.',
     'text_zh': '不做 Hardy-Weinberg 平衡过滤。自交系和自花授粉作物本来就偏离 Hardy-Weinberg 比例，偏离不代表分型错误；'
                'Marees 等（2018）只对随机交配群体使用该过滤。',
     'source': 'marees2018'},
    {'id': 'second_pass',
     'text': 'Marees et al. (2018) follow the first-pass 0.2 missing-rate limits with a stricter 0.02 pass. '
             'Set missing_max and sample_missing_max to 0.02 to apply it.',
     'text_zh': 'Marees 等（2018）在第一轮 0.2 缺失率阈值之后再用更严的 0.02 做第二轮；'
                '如需第二轮，把 missing_max 和 sample_missing_max 设为 0.02。',
     'source': 'marees2018'},
]
BLOCK_BUDGET = 256 * 1024 ** 2


def _estimate_markers(card):
    layout = card.get('layout', {})
    if card['format'] in ('vcf', 'plink_bed', 'plink_ped'):
        return None
    if layout.get('orientation') == 'markers_by_samples':
        preview = card.get('preview') or []
        if not preview:
            return None
        row_bytes = sum(len('\t'.join(r)) for r in preview) / len(preview)
        scale = max(1.0, card.get('columns', 1) / max(1, len(preview[0])))
        return int(card['bytes'] / max(1.0, row_bytes * scale))
    return max(0, card.get('columns', 1) - 1)


def _dosage_field_setting(declared, field, user_set):
    """The VCF genotype field the plan uses, with a reason (en, zh) written for that field.

    The reason follows the value after any user choice, so it cannot name a field that is not used.
    """
    en, zh = [], []
    if field == 'DS':
        if user_set:
            en.append('Expected ALT dosages (DS) are used, as chosen by the user.')
            zh.append('使用期望 ALT 剂量（DS），由用户选择。')
        else:
            en.append('The VCF declares only DS, so expected ALT dosages are used.')
            zh.append('该 VCF 只声明了 DS，使用期望 ALT 剂量。')
    elif user_set:
        en.append('Hard-called genotypes (GT, ALT allele copies) are used, as chosen by the user.')
        zh.append('使用硬判型基因型（GT，ALT 等位基因拷贝数），由用户选择。')
    else:
        en.append('Hard-called genotypes (GT, ALT allele copies) are used'
                  + ('; the VCF also declares DS, which can be chosen instead.' if 'DS' in declared else '.'))
        zh.append('使用硬判型基因型（GT，ALT 等位基因拷贝数）' + ('；该 VCF 也声明了 DS，可改用。' if 'DS' in declared else '。'))
    if user_set and field not in declared:
        en.append(f'The VCF header does not declare {field}.')
        zh.append(f'该 VCF 的表头未声明 {field}。')
    return {'value': field, 'reason': ' '.join(en), 'reason_zh': ''.join(zh)}


def plan_gwas(dataset, overrides=None):
    """Return the parameter plan for a two-table GWAS run."""
    if overrides is not None and not isinstance(overrides, dict):
        raise PlanSettingError('overrides', 'Supply settings as an object keyed by parameter name.', kind='object')
    overrides = dict(overrides or {})
    model = str(overrides.pop('model', 'GLM')).upper()
    if model not in ('GLM', 'MLM'):
        raise PlanSettingError('model', 'Choose GLM or the mixed linear model (MLM) with kinship.',
                               kind='choice', allowed=['GLM', 'MLM'])
    files = {c['role']: c for c in dataset['files']}
    genotype, phenotype = files['genotype'], files['phenotype']
    match = dataset.get('sample_match') or {}
    matched = match.get('matched_n')
    if match.get('case_folding'):
        matched = match.get('case_insensitive_matched_n', matched)
    known_n = matched if matched is not None else genotype.get('sample_n')
    matched = known_n if known_n is not None else 0
    markers = _estimate_markers(genotype)
    traits = [t['name'] for t in phenotype.get('traits', [])]
    encoding = genotype.get('encoding') or {}
    limits = dict(LIMITS)
    if known_n is not None:
        copies = 1 if encoding.get('engine_encoding') == 'binary' else int(encoding.get('ploidy') or 2)
        limits['mac_min'] = (0, matched * copies // 2)
        # Intercept, tested genotype and residual error each need a dimension.
        limits['structure_pcs'] = (0, max(0, matched - 3))
    mac_default = MAC_DEFAULT if limits['mac_min'][1] >= MAC_DEFAULT else 0
    structure = _structure_setting(dataset, matched) or _default_structure(dataset, matched)
    structure['value'] = min(structure['value'], limits['structure_pcs'][1])
    block = 2 ** int(math.log2(max(1, BLOCK_BUDGET / max(1, matched * 80 + 1024))))
    params = {
        'traits': {'value': traits, 'reason': f'All {len(traits)} numeric phenotype columns.',
                   'reason_zh': f'表型表中全部 {len(traits)} 个数值性状列。', 'source': None},
        'maf_min': {'value': 0.0,
                    'reason': 'The default leaves frequency filtering off and uses the minor allele count threshold below. '
                              'Set a frequency threshold if the planned analysis targets common variants.',
                    'reason_zh': '默认按下方的次要等位基因计数筛选。如研究只关注常见变异，可另设频率下限。',
                    'source': 'oryvia_default'},
        'missing_max': {'value': 0.2,
                        'reason': 'Markers missing in more than 20% of samples are removed (first-pass threshold).',
                        'reason_zh': '缺失率超过 20% 的标记被剔除（第一轮质控阈值）。', 'source': 'marees2018'},
        'sample_missing_max': {'value': 0.2,
                               'reason': 'Samples missing more than 20% of genotype calls (counted over the markers that pass the '
                                         'marker missing-rate limit) are removed and listed in excluded_samples.tsv (first-pass threshold).',
                               'reason_zh': '基因型缺失率超过 20% 的样本（按通过标记缺失率阈值的标记计算）被剔除，'
                                            '名单写入 excluded_samples.tsv（第一轮质控阈值）。', 'source': 'marees2018'},
        'mac_min': {'value': mac_default,
                    'reason': ('Even a marker with no missing values cannot reach the usual default of 10 in this dataset, '
                               'so the count filter starts at 0. Inspect sample counts and uncertainty before interpreting rare effects.')
                              if mac_default == 0 else
                              'A count of 10 is a software default, not a published value or a guarantee of reliable inference.',
                    'reason_zh': ('当前数据即使没有缺失，也达不到默认计数 10，因此计数筛选从 0 开始。'
                                  '解读低频效应前请核对有效样本数和不确定性。') if mac_default == 0 else
                                 '计数 10 是软件默认值。解读低频效应时还需核对有效样本数和不确定性。',
                    'source': 'oryvia_default'},
        'structure_pcs': structure,
        'block_size': {'value': int(min(8192, block)),
                       'reason': 'The scan may use smaller blocks based on available markers, matched samples and model design.',
                       'reason_zh': '实际块大小还取决于位点数、匹配样本数和模型设计，计算时可能缩小。',
                       'source': None},
        'fdr_all_traits': {'value': len(traits) > 1,
                           'reason': (f'{len(traits)} traits: besides the false discovery rate (FDR) within each trait, one Benjamini–Hochberg procedure (BH) '
                                      'family over all traits x markers is reported (q_value_all_traits), for results reported together.')
                                     if len(traits) > 1 else 'One trait: the within-trait family is the whole analysis.',
                           'reason_zh': (f'{len(traits)} 个性状：除每个性状内的错误发现率外，另把全部性状 × 标记作为一个 '
                                         'Benjamini–Hochberg 法（BH）检验族（q_value_all_traits），用于合并汇报的结果。')
                                        if len(traits) > 1 else '只有 1 个性状：性状内的检验族就是整个分析。',
                           'source': 'bh1995'},
    }
    if genotype['format'] == 'vcf':
        # The reason is written after any user choice (below), so it names the field that runs.
        params['dosage_field'] = {'value': 'DS' if (genotype.get('declared_fields') or []) == ['DS'] else 'GT',
                                  'source': None}
    for key, (lower, upper) in limits.items():
        params[key]['domain'] = {'min': lower, 'max': upper, 'integer': key in WHOLE_NUMBERS}
    for key, value in overrides.items():
        if key not in params:
            raise PlanSettingError(key, f'Unknown setting {key!r} for the current inputs.', kind='unknown',
                                   allowed=['model', *params])
        params[key]['default'] = params[key]['value']
        params[key]['value'] = _validated(key, value, traits, limits)
        params[key]['set_by_user'] = True
    if genotype['format'] == 'vcf':
        params['dosage_field'].update(_dosage_field_setting(
            genotype.get('declared_fields') or [], params['dosage_field']['value'],
            bool(params['dosage_field'].get('set_by_user'))))
    recommendation = _model_recommendation(dataset, model)
    plan = {'goal': 'gwas', 'model': model, 'model_reason': _model_reason(model),
            'model_recommendation': recommendation, 'params': params,
            'encoding': {k: encoding.get(k) for k in ('encoding', 'engine_encoding', 'ploidy', 'label', 'label_zh')},
            'input_shape': {'matched_samples': matched, 'markers_estimate': markers, 'traits': len(traits)},
            'sources': {k: SOURCES[k] for k in {p['source'] for p in params.values() if p.get('source')}},
            'multiple_testing': {'method': 'Benjamini–Hochberg procedure (BH) within each trait' + (
                                     '; also over all traits x markers as one family' if params['fdr_all_traits']['value'] else ''),
                                 'family': 'markers of one trait that pass marker QC and give a P value; the family size is '
                                           'recorded in analysis.json',
                                 'all_traits_family': bool(params['fdr_all_traits']['value']),
                                 'source': SOURCES['bh1995']},
            'qc_notes': QC_NOTES,
            'inflation': {'method': 'Genomic inflation factor (median chi-square / 0.4549)', 'source': SOURCES['devlin1999'],
                          'caveat': 'Polygenic signal also raises lambda as sample size grows.', 'caveat_source': SOURCES['yang2011']}}
    if recommendation:
        plan['sources']['yu2006'] = SOURCES['yu2006']
    return plan


def _model_reason(model):
    if model == 'MLM':
        return ('Mixed linear model (MLM): kinship from the genotypes (VanRaden 2008), variance ratio by REML under the null '
                'and fixed for all markers (EMMAX, P3D). Principal components can be used with it.')
    return ('Fixed-effect GLM with the covariates and principal components below and no kinship term. Choose MLM for a '
            'mixed linear model that includes kinship.')


def _model_recommendation(dataset, model):
    """Recommend the mixed model when the profile shows cryptic relatedness. It is never applied silently."""
    kinship = (dataset.get('profile') or {}).get('kinship') or {}
    pairs = kinship.get('pairs_at_or_above_threshold', 0)
    if model != 'GLM' or not pairs:
        return None
    return {'model': 'MLM', 'applied': False, 'source': 'yu2006',
            'reason': (f"{pairs} sample pairs have kinship at or above {KINSHIP_PAIR_THRESHOLD} "
                       '(VanRaden kinship normalised to mean diagonal 1). A fixed-effect model does not absorb this '
                       'relatedness, so test statistics can be inflated; the mixed linear model (MLM) with kinship (Yu et al. 2006) '
                       'accounts for it. The GLM stays the setting until you choose MLM.'),
            'threshold': KINSHIP_PAIR_THRESHOLD, 'threshold_source': 'oryvia_default'}


def inflation_diagnostic(model, traits):
    """Report GLM inflation for review using the prespecified application threshold."""
    if model != 'GLM':
        return None
    high = [r['trait'] for r in traits if r.get('lambda_gc') is not None
            and r['lambda_gc'] > LAMBDA_DIAGNOSTIC_THRESHOLD]
    if not high:
        return None
    return {'statistic': 'lambda_gc', 'traits': high, 'threshold': LAMBDA_DIAGNOSTIC_THRESHOLD,
            'threshold_source': 'oryvia_default', 'doi': '10.1038/ejhg.2011.39',
            'reason': (f"Genomic inflation factor exceeds {LAMBDA_DIAGNOSTIC_THRESHOLD} for: {', '.join(high[:6])}. "
                       'Review the QQ plot, sampling design and observed relatedness. Polygenic effects can '
                       'increase genomic inflation with sample size (Yang et al. 2011).')}


def _structure_setting(dataset, matched):
    """Number of principal components from the Tracy-Widom test, when a profile exists."""
    structure = (dataset.get('profile') or {}).get('structure')
    if not structure:
        return None
    k = int(structure['recommended_components'])
    stats = ', '.join(f"PC{t['component']} TW={t['statistic']:.2f}" for t in structure['tests'][:max(1, k + 1)])
    return {'value': k,
            'reason': (f'{k} eigenvalue(s) of the genotype relationship matrix are significant (Tracy-Widom test, p < 0.01; {stats}). '
                       'Each significant axis of population structure is added as a covariate.') if k else
                      f'No significant axis of population structure (Tracy-Widom test, p < 0.01; {stats}), so no principal components are added.',
            'reason_zh': (f'基因型关系矩阵有 {k} 个特征值显著（Tracy-Widom 检验，p < 0.01；{stats}）。每个显著的群体结构轴作为协变量加入。') if k else
                         f'未检测到显著的群体结构轴（Tracy-Widom 检验，p < 0.01；{stats}），不加入主成分。',
            'source': 'patterson2006', 'evidence': structure}


def _default_structure(dataset, matched):
    """Components when no Tracy-Widom profile could be computed (too few samples or markers, or unreadable)."""
    reason = ((dataset.get('profile') or {}).get('error') or 'no genotype profile was available')
    if matched < 50:
        return {'value': 0,
                'reason': 'Without a genotype profile, the software starts with zero principal components for fewer than 50 '
                          'matched samples. Choose a different count if justified by your study design.',
                'reason_zh': '没有可用的基因型结构分析且匹配样本少于 50 个时，软件默认使用 0 个主成分。可按研究设计调整。',
                'source': 'oryvia_default'}
    return {'value': DEFAULT_PCS,
            'reason': f'The Tracy-Widom test could not be run ({reason}), so {DEFAULT_PCS} genotype principal components are '
                      'added as covariates. This number is a software default, not a published value; check the '
                      'genomic inflation factor and change it if needed.',
            'reason_zh': f'无法进行 Tracy-Widom 检验（{reason}），因此加入 {DEFAULT_PCS} 个基因型主成分作为协变量。'
                         '该数目是本软件的经验默认值，不是文献值；请查看基因组膨胀系数并按需修改。',
            'source': 'oryvia_default'}


def _validated(key, value, traits, limits):
    if key == 'traits':
        if (not isinstance(value, list) or not value or any(not isinstance(v, str) or v not in traits for v in value)
                or len(set(value)) != len(value)):
            raise PlanSettingError(key, 'Choose at least one numeric phenotype column and select each column once.',
                                   kind='traits', available_count=len(traits))
        return value.copy()
    if key == 'fdr_all_traits':
        if not isinstance(value, bool):
            raise PlanSettingError(key, 'fdr_all_traits must be true or false.', kind='boolean')
        return value
    if key == 'dosage_field':
        if value not in ('GT', 'DS'):
            raise PlanSettingError(key, 'Choose GT (genotype calls) or DS (expected ALT dosage).',
                                   kind='choice', allowed=['GT', 'DS'])
        return value
    lo, hi = limits[key]
    whole = key in WHOLE_NUMBERS
    valid = not isinstance(value, bool) and isinstance(value, (int, float)) and lo <= value <= hi
    if not valid or (whole and int(value) != value):
        number = 'whole number' if whole else 'number'
        extra, reason = {
            'structure_pcs': (' The matched samples must leave room for the tested genotype and residual error.', 'residual_df'),
            'mac_min': (' The matched sample count and encoding determine this upper bound.', 'allele_count'),
        }.get(key, ('', None))
        raise PlanSettingError(key, f'{key} must be a {number} from {lo} to {hi}, inclusive.{extra}',
                               kind='number', min=lo, max=hi, integer=whole, reason=reason)
    return int(value) if whole else float(value)


def engine_config(plan, name):
    """Translate a plan into the association engine's settings.

    Settings added after the first release fall back to the engine's neutral values, so a
    saved plan from an earlier version runs exactly as it did then.
    """
    p = {k: v['value'] for k, v in plan['params'].items()}
    encoding = plan.get('encoding') or {}
    return {'name': name, 'model': str(plan.get('model') or 'GLM').upper(), 'mlm_fixed_h': None,
            'encoding': encoding.get('engine_encoding') or 'dosage',
            'ploidy': int(encoding.get('ploidy') or 2), 'maf_min': p['maf_min'], 'missing_max': p['missing_max'],
            'sample_missing_max': p.get('sample_missing_max', 1.0), 'mac_min': p.get('mac_min', 0),
            'fdr_all_traits': bool(p.get('fdr_all_traits', False)), 'dosage_field': p.get('dosage_field', 'GT'),
            'block_size': p['block_size'], 'traits': p['traits'], 'reference_label': 'no_coordinates'}
