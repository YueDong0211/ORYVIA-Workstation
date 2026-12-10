"""Read one measured endpoint, preserving sample identities and observed genotypes."""
import csv
import io
import math

import workstation_variance_association as variance

METHOD = "quantitative_table_scan"
REFERENCES = variance.REFERENCES
FORMULAS = variance.WORKBENCH[variance.METHOD]
CONTEXT = variance.CONTEXT
LOCALES = {
    'zh-Hans': ('单表关联 · eQTL 与 vGWAS', '哪些标记与平均值或离散度有关？', '一个实测性状或基因，两组独立校正的检验。', '每行一个样本，提供样本编号、观测值和一个或多个标记。'),
    'zh-Hant': ('單表關聯 · eQTL 與 vGWAS', '哪些標記與平均值或離散度有關？', '一個實測性狀或基因，分別校正兩組檢驗。', '每列一個樣本，提供樣本編號、觀測值與標記。'),
    'en': ('Single-table eQTL and variance scan', 'Which markers track the mean or dispersion?', 'Separate mean and dispersion families for one measured target.', 'One sample per row with an identifier, measured value and marker calls.'),
    'es': ('Asociación en una tabla · eQTL y vGWAS', '¿Qué marcadores se asocian con la media o la dispersión?', 'Un rasgo o gen medido con dos familias de pruebas.', 'Una fila por muestra, con identificador, medida y marcadores.'),
    'fr': ('Association sur un tableau · eQTL et vGWAS', 'Quels marqueurs suivent la moyenne ou la dispersion ?', 'Un caractère ou gène mesuré, deux familles de tests.', 'Une ligne par échantillon avec identifiant, mesure et marqueurs.'),
    'ca': ('Associació en una taula · eQTL i vGWAS', 'Quins marcadors s’associen amb la mitjana o la dispersió?', 'Un tret o gen mesurat i dues famílies de proves.', 'Una fila per mostra amb identificador, mesura i marcadors.'),
    'eu-BI': ('Taula bakarreko analisia · eQTL eta vGWAS', 'Zein markatzaile lotzen dira batezbestekoarekin edo sakabanaketarekin?', 'Neurtutako ezaugarri edo gene bat eta bi proba-familia.', 'Lagin bakoitzeko lerro batean identifikatzailea, neurketa eta markatzaileak.'),
}
MISSING = {'', '.', 'na', 'nan', 'n/a', 'null'}
IDS = {'id', 'iid', 'sample', 'sample_id', 'accession_id', '样本', '样本编号', '材料编号'}
OUTCOMES = {'y', 'value', 'phenotype', 'expression', '性状值', '表达量', '观测值'}
META = {'population', 'cluster', 'role'}


def number(text, line, name, seen):
    if text.casefold() in MISSING:
        return None
    from workstation_rsi import quantity
    try:
        exact = quantity(text)
        value = float(exact)
    except (ValueError, OverflowError, ArithmeticError):
        raise ValueError(f'Row {line}: {name} must be a finite decimal, fraction or NA.') from None
    if not math.isfinite(value) or (value == 0 and exact != 0):
        raise ValueError(f'Row {line}: {name} exceeds floating-point range. Rescale the column and declare its unit.')
    if value in seen and seen[value] != exact:
        raise ValueError(f'Row {line}: distinct {name} values round to the same number. Recenter or rescale using the original values.')
    seen[value] = exact
    return value


def genotype(value):
    if value.casefold() in MISSING:
        return None
    separators = [sep for sep in ('/', '|') if sep in value]
    if not separators:
        return value
    if len(separators) > 1:
        raise ValueError('A genotype cannot mix phased and unphased allele separators.')
    sep = separators[0]
    alleles = [allele.strip() for allele in value.split(sep)]
    if not all(alleles):
        raise ValueError('An incomplete genotype needs an explicit missing allele (.).')
    if any(allele.casefold() in MISSING for allele in alleles):
        return None
    return sep.join(sorted(alleles) if sep == '/' else alleles)


def prepare(payload):
    required = {'species', 'assembly', 'trait', 'unit', 'kind', 'table'}
    if not isinstance(payload, dict) or set(payload) - required or not {'trait','unit','table'}.issubset(payload):
        raise ValueError('Supply species, assembly, trait, unit, kind and the CSV or TSV table.')
    kind = payload.get('kind','auto')
    if kind not in ('auto', 'phenotype', 'expression'):
        raise ValueError('Choose phenotype or measured expression.')
    text = payload['table']
    if not isinstance(text, str) or not text.strip():
        raise ValueError('Supply a UTF-8 CSV or TSV table.')
    text = text.lstrip('\ufeff')
    delimiter = '\t' if '\t' in text.splitlines()[0] else ','
    reader = csv.reader(io.StringIO(text, newline=''), delimiter=delimiter, strict=True)
    header = [name.strip() for name in next(reader)]
    folded = [name.casefold() for name in header]
    if not all(header) or len(set(folded)) != len(header):
        raise ValueError('Column headings must be nonempty and unique.')
    def find(choices, label):
        found = [i for i, name in enumerate(folded) if name in choices]
        if len(found) != 1:
            raise ValueError('Expected exactly one '+label+' column.')
        return found[0]
    id_col, y_col = find(IDS, 'sample ID'), find(OUTCOMES, 'measurement')
    expression_label = folded[y_col] in {'expression', '表达量'}
    phenotype_label = folded[y_col] in {'phenotype', '性状值'}
    if kind == 'auto':
        kind = 'expression' if expression_label else 'phenotype'
    elif (kind == 'expression' and phenotype_label) or (kind == 'phenotype' and expression_label):
        raise ValueError('The declared measurement disagrees with the expression or phenotype column name.')
    markers = {i: name[2:].strip() for i, name in enumerate(header) if name.startswith('g:')}
    covars = {i: name[4:].strip() for i, name in enumerate(header) if name.startswith('cov:')}
    metadata = {i: name for i, name in enumerate(folded) if name in META}
    allowed = {id_col, y_col, *markers, *covars, *metadata}
    if len(allowed) != len(header):
        unknown = ', '.join(name for i, name in enumerate(header) if i not in allowed)
        raise ValueError('Unrecognized columns: '+unknown+'. Prefix marker names with g: and covariates with cov:.')
    if not markers or not all([*markers.values(), *covars.values()]) or len(set(markers.values())) != len(markers):
        raise ValueError('Use at least one uniquely named g: marker. Name every covariate.')
    samples, calls = [], {i: [] for i in markers}
    observed = {i: {} for i in (y_col, *covars)}
    for row in reader:
        if not row or all(not value.strip() for value in row):
            continue
        if len(row) != len(header):
            raise ValueError(f'Row {reader.line_num}: expected {len(header)} columns, got {len(row)}.')
        values = [x.strip() for x in row]
        if not values[id_col]:
            raise ValueError(f'Row {reader.line_num}: missing sample identifier.')
        sample = dict(id=values[id_col], y=number(values[y_col], reader.line_num, header[y_col], observed[y_col]),
                      covariates=[number(values[i], reader.line_num, header[i], observed[i]) for i in covars])
        for i, name in metadata.items():
            if values[i].casefold() in MISSING:
                raise ValueError(f'Row {reader.line_num}: missing {name}.')
            sample[name] = values[i]
        samples.append(sample)
        for i in markers:
            calls[i].append(genotype(values[i]))
    data = {key: payload[key] for key in ('trait','unit')}
    for key in ('species','assembly'):
        data[key] = payload.get(key) or 'unspecified'
    data.update(samples=samples, markers=[dict(id=name, genotypes=calls[i]) for i,name in markers.items()])
    return data, list(covars.values()), kind


def run(payload, config):
    if config.get('trait_type', 'continuous') != 'continuous':
        raise ValueError('This table accepts processed quantitative measurements. Use the count/exposure model for raw counts.')
    data, covariates, kind = prepare(payload)
    result = variance.run(data, config)
    rows = result['tables']['variance_association']
    expression = kind == 'expression'
    summary = result['summary']
    summary.update(measurement=kind, input_rows=len(data['samples']), covariates=covariates,
                   mean_tested=sum(r.get('common_mean_p') is not None for r in rows),
                   variance_tested=sum(r.get('variance_p') is not None for r in rows),
                   mean_calls_q05=sum(r.get('mean_q_BY') is not None and r['mean_q_BY'] <= .05 for r in rows),
                   scope='One measured target and the submitted markers. Group-mean omnibus association; genomic distance and causal direction were not tested.',
                   technical_noise='Not separately identified by this scan. Supply repeated measurements of the same material and protocol for a repeatability analysis.')
    overview = []
    contrasts = {}
    for c in result['tables'].get('common_mean_contrasts', []):
        contrasts.setdefault((c['marker'], c['scale']), []).append(c)
    for r in rows:
        scale_units=summary['scale_fit']['dispersion_units'][r['scale']]
        overview.append(dict(target=payload['trait'], marker=r['marker'], scale=r['scale'], measurement_unit=scale_units['mean_unit'], variance_unit=scale_units['variance_unit'], n=r['n'],
            mean_test='expression_QTL' if expression else 'trait_mean', mean_p=r.get('common_mean_p'), mean_q_BY=r.get('mean_q_BY'),
            dispersion_test='expression_variability_QTL' if expression else 'variance_QTL', variance_p=r.get('variance_p'),
            variance_q_BY=r.get('variance_q_BY'), dispersion_status=r['status'], independent_units=r['independent_units']))
        levels = contrasts.get((r['marker'], r['scale']), [])
        if len(levels) == 1:
            for key in ('reference_genotype','genotype','estimate','standard_error','ci95_low','ci95_high','interval_scope'):
                overview[-1][key] = levels[0].get(key)
    result['execution_status'] = 'complete' if summary['mean_tested'] == summary['variance_tested'] == len(rows) else 'partial'
    result['tables'] = dict(marker_results=overview, **result['tables'])
    return result


EXAMPLE = {'config': {'scale':'raw', 'min_group':3}, 'payload': {
    'kind':'expression', 'species':'example', 'assembly':'example', 'trait':'example_gene', 'unit':'log2 abundance',
    'table':'sample_id,expression,g:m1\n'+'\n'.join(f'S{i},{i%5 + (i%2)*2},{i%2}' for i in range(30))}}
WORKBENCH = {METHOD: dict(title_zh=LOCALES['zh-Hans'][0], title_en=LOCALES['en'][0], question=LOCALES['zh-Hans'][1],
    question_en=LOCALES['en'][1], scope=LOCALES['en'][2], inputs=[LOCALES['en'][3]], references=REFERENCES,
    example=EXAMPLE, formula=FORMULAS['formula'], formulae=FORMULAS['formulae'], run=run)}

