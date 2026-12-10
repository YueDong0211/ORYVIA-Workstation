"""Paired loss of frozen external predictions against a fixed training mean."""
from collections import Counter, defaultdict
from fractions import Fraction

from regional_signal_contrasts import bounded, exactsum, fmt
from workstation_measurement_qc import exact, name, schema

MODE = 'frozen_prediction_loss'
REFERENCE = 'https://journals.ametsoc.org/view/journals/mwre/116/12/1520-0493_1988_116_2417_ssbotm_2_0_co_2.xml'
FORMULA = (
    'measurement_qc', MODE,
    r'\Delta=\mathrm{MSE}_{f}-\mathrm{MSE}_{b}=(\bar d-\bar u)^2-\bar u^2+\mathrm{Var}_{w}(d)-2\mathrm{Cov}_{w}(d,u)',
    'Compare paired squared prediction errors on the same external observations. Positive excess loss favors the training mean.',
    'b: fixed training mean. d=f-b and u=y-b use the frozen prediction f and observed phenotype y. Bars are weighted means over complete pairs.',
    'All loss components have squared phenotype units. The relative skill 1-MSE_f/MSE_b is dimensionless and requires positive baseline loss.',
    'Use one external cohort, one common unit, frozen predictions and the same training reference across rows. Population moments use weights summing to one. Multiple seasons of one material are repeated observations.',
    [REFERENCE], 'workstation_prediction_loss.py:_summarize'
)


def _summarize(rows, weighting, scope, label, unit):
    paired = [(m, y, f) for m, _, y, f in rows if y is not None and f is not None]
    counts = Counter(m for m, _, _ in paired)
    record = dict(scope=scope, label=label, unit=unit, squared_unit=f"({unit})²", weighting=weighting, rows=len(rows),
                  paired_rows=len(paired), submitted_materials=len({r[0] for r in rows}),
                  paired_materials=len(counts), missing_rows=len(rows)-len(paired))
    if not paired:
        return dict(record, status='no_complete_pairs')
    weights = [Fraction(1, len(paired)) if weighting == 'observation_equal' else
               Fraction(1, len(counts) * counts[m]) for m, _, _ in paired]
    def mean(values):
        return exactsum(w * x for w, x in zip(weights, values))
    ubar, dbar = mean(y for _, y, _ in paired), mean(f for _, _, f in paired)
    base = mean(y*y for _, y, _ in paired)
    model = mean((f-y)**2 for _, y, f in paired)
    bias = (dbar-ubar)**2 - ubar**2
    variance = mean((f-dbar)**2 for _, _, f in paired)
    covariance_term = -2 * mean((y-ubar)*(f-dbar) for _, y, f in paired)
    difference = model-base
    if difference != bias+variance+covariance_term:
        raise ArithmeticError('Paired loss components failed to sum.')
    for key, value in dict(model_mse=model, baseline_mse=base, excess_mse=difference,
                           squared_bias_change=bias, prediction_variance=variance,
                           negative_twice_covariance=covariance_term).items():
        record[key] = fmt(value)
        record[key+'_exact'] = str(bounded(value))
    # Drop an entire material with all sampled seasons and renormalize remaining weights.
    # These are conditional influence bounds, not a sampling confidence interval.
    mass, contribution = defaultdict(Fraction), defaultdict(Fraction)
    for (material,y,f),weight in zip(paired,weights):
        mass[material] += weight
        contribution[material] = bounded(contribution[material]+weight*f*(f-2*y))
    if len(counts)>1:
        after_drop = [(difference-contribution[m])/(1-mass[m]) for m in counts]
        record.update(delete_one_material_lower=fmt(min(after_drop)),delete_one_material_upper=fmt(max(after_drop)),
                      delete_one_material_lower_exact=str(bounded(min(after_drop))),
                      delete_one_material_upper_exact=str(bounded(max(after_drop))))
    return dict(record, status='estimated', skill=fmt(1-model/base) if base else None,
                skill_status='defined' if base else 'zero_baseline_loss')


def run(payload, config):
    schema(config, ['mode','weighting','predictions_and_reference_frozen'])
    if config['mode'] != MODE or config['predictions_and_reference_frozen'] is not True:
        raise ValueError('Confirm the model predictions and training mean were frozen before examining evaluation outcomes.')
    weighting = config['weighting']
    if weighting not in ('material_equal','observation_equal'):
        raise ValueError('weighting must be material_equal or observation_equal.')
    schema(payload, ['unit','predictor_source','training_mean_source','evaluation_source','training_mean','rows'])
    for key in ('unit','predictor_source','training_mean_source','evaluation_source'):
        name(payload[key])
    baseline = exact(payload['training_mean'])
    if not isinstance(payload['rows'],list) or not 1 <= len(payload['rows']) <= 10000:
        raise ValueError('Submit 1 to 10000 prespecified material-season records with explicit nulls for missing observations.')
    series = defaultdict(list)
    materials = defaultdict(list)
    seen, rows, details = set(), [], []
    for item in payload['rows']:
        schema(item, ['material_id','season','observed','prediction'])
        material, season = name(item['material_id']), name(item['season'])
        if (material, season) in seen:
            raise ValueError('Duplicate material-season. Supply one prespecified phenotype and prediction per material and season.')
        seen.add((material, season))
        y, f = [None if item[key] is None else exact(item[key]) for key in ('observed','prediction')]
        u = None if y is None else y-baseline
        d = None if f is None else f-baseline
        residuals = (material, season, u, d)
        rows.append(residuals)
        series[season].append(residuals)
        materials[material].append(residuals)
        missing = [field for field in ('observed','prediction') if item[field] is None]
        result = dict(material_id=material,season=season,observed_raw=item['observed'],prediction_raw=item['prediction'],
                      missing_fields=','.join(missing),paired_type='unscored' if missing else 'tie',
                      model_loss_exact=None,baseline_loss_exact=None,excess_loss_exact=None)
        if not missing:
            delta = bounded(d*(d-2*u))
            result.update(paired_type='model_higher_loss' if delta>0 else 'model_lower_loss' if delta<0 else 'tie',
                          model_loss_exact=str(bounded((d-u)**2)),baseline_loss_exact=str(bounded(u**2)),excess_loss_exact=str(delta))
        details.append(result)
    unit = payload['unit']
    overall = _summarize(rows,weighting,'cohort','all',unit)
    counts = Counter(r['material_id'] for r in details if not r['missing_fields'])
    for row in details:
        material = row['material_id']
        row['overall_weight_exact'] = (None if row['missing_fields'] else
            str(Fraction(1,overall['paired_rows']) if weighting=='observation_equal' else Fraction(1,len(counts)*counts[material])))
    components = [overall] + [_summarize(v,weighting,'season',k,unit) for k,v in sorted(series.items())]
    by_material = [_summarize(v,weighting,'material',k,unit) for k,v in sorted(materials.items())]
    summary = dict(overall, mode=MODE, seasons=len(series), training_mean_exact=str(baseline),
                   predictor_source=payload['predictor_source'],training_mean_source=payload['training_mean_source'],
                   evaluation_source=payload['evaluation_source'],cohort_count=1,records_changed_in_source=0)
    return dict(status='complete' if all(r['paired_rows'] for r in components) else 'partial',
                summary=summary,tables=dict(prediction_loss_components=components,paired_prediction_errors=details,
                                          material_prediction_loss=by_material),
                evidence_scope='Observed paired errors in this evaluation cohort. Seasonal results share materials. No independent-cohort count, sampling standard error, or population coverage is inferred from rows.')

def from_tsv(request):
    """Read original decimal text and one predeclared training reference for the cohort."""
    import csv
    from io import StringIO
    schema(request, ['text','unit','predictor_source','training_mean_source','evaluation_source'])
    text = request['text']
    if not isinstance(text,str) or len(text.encode('utf-8'))>4*1024**2:
        raise ValueError('Prediction table exceeds the 4 MiB limit.')
    payload = {k:name(request[k]) for k in ('unit','predictor_source','training_mean_source','evaluation_source')}
    reader = csv.DictReader(StringIO(text.lstrip(chr(0xfeff))),delimiter=chr(9),strict=True)
    aliases = {'line':'material_id','training_mean_cm':'training_mean'}
    try:
        header = reader.fieldnames or []
        columns = [aliases.get(x,x) for x in header]
        required = {'material_id','season','prediction','observed','training_mean'}
        if (len(set(columns))!=len(columns) or not required <= set(columns) or
                set(columns)-required-{'study'}):
            raise ValueError('Expected TSV header: material_id, season, observed, prediction, training_mean; optional: study. line and training_mean_cm are accepted aliases.')
        if 'training_mean_cm' in header and payload['unit']!='cm':
            raise ValueError('A training_mean_cm column requires cm as the measurement unit.')
        expected = None
        studies = set()
        seen = set()
        payload['rows'] = []
        for row in reader:
            if len(payload['rows'])>=10000 or None in row or None in row.values():
                raise ValueError('Expect up to 10000 rows and the same number of fields in every row.')
            item = {aliases.get(k,k):v for k,v in row.items()}
            b = exact(item.pop('training_mean'))
            if expected is None:
                expected = b
                payload['training_mean'] = row[header[columns.index('training_mean')]]
            elif b!=expected:
                raise ValueError('Every row must use the same mean fixed in the training cohort.')
            if 'study' in item:
                studies.add(name(item.pop('study')))
                if len(studies)>1:
                    raise ValueError('Submit one external evaluation cohort at a time.')
            key=(name(item['material_id']),name(item['season']))
            if key in seen:
                raise ValueError('Duplicate material-season in the submitted TSV.')
            seen.add(key)
            for key in ('observed','prediction'):
                if item[key] in ('','NA','.'):
                    item[key]=None
                else:
                    exact(item[key])
            payload['rows'].append(item)
    except csv.Error as exc:
        raise ValueError('Unreadable tab-delimited prediction table.') from exc
    if expected is None:
        raise ValueError('The prediction table contains no observations.')
    return dict(method_id='measurement_qc',synthetic=False,payload=payload,
                config=dict(mode=MODE,weighting='material_equal',predictions_and_reference_frozen=False))
