"""Compare phenotype scales using held-out groups and raw-unit prediction errors."""
import math
from collections import defaultdict
from decimal import Decimal, localcontext
from fractions import Fraction
from statistics import median
import sys

from workstation_prediction_losses import loss_text

import numpy as np
from scipy.special import logsumexp

import workstation_rsi as review

METHOD = 'normalization_review'
REFERENCES = [
    {'title': 'Duan, retransformation of log-scale predictions', 'url': 'https://doi.org/10.1080/01621459.1983.10478017'},
    {'title': 'Varma and Simon, evaluating a selected model', 'url': 'https://doi.org/10.1186/1471-2105-7-91'},
    {'title': 'NIST, coefficient of variation and measurement scale', 'url': 'https://itl.nist.gov/div898/software/dataplot/refman2/auxillar/coefvari.htm'},
    *review.REFERENCES[:2],
]
FORMULAS = [
    r"e_{ic}=y_i-\hat m_{c,T_i}(x_i),\quad \bar L_{gc}=M_g^{-1}\sum_{m\in g}K_m^{-1}\sum_{i\in m}e_{ic}^2,\quad D_g(c)=\bar L_{gc}-\bar L_{g0},\quad G_g(c)=-D_g(c)",
    r"\hat m_{\log}(x)=u\exp(x^\top\hat\beta)\,\sum_{j\in T}w_j\exp[\log(y_j/u)-x_j^\top\hat\beta]",
    r"CV_{Y,g}=s_{Y,g}/\bar y_g,\quad s_{Y,g}^2=(n_g-1)^{-1}\sum_{i\in g}(y_i-\bar y_g)^2",
    *review.EQUATIONS[1:],
    r"x'_{ij,T}=\log(x_{ij}/a_{j,T}),\quad a_{j,T}=\operatorname{median}_{i\in T}x_{ij}>0,\quad x_{ij}>0",
    r"h_{\mathrm{dev}}=\frac{1}{G_{\mathrm{dev}}}\sum_{g\in\mathrm{dev}}\bar L^{\mathrm{OOF}}_{g0},\qquad \min_g G_g(c)\geq-h_{\mathrm{dev}}",
]
CONTEXT = ['T is the training set for a held-out group or the development set for frozen predictions. Each y is one material–condition mean on the original scale. The descriptive CV gives each such mean equal weight within group. Prediction losses weight groups, materials and distinct conditions by w=1/(G_T M_g K_m). D is candidate minus baseline loss (excess loss); G_g is its negative (gain); G counts independent groups. u is a positive training reference, c a candidate and x its predictors with an intercept.',
           'Prediction residuals use the original outcome unit; squared loss uses that unit squared. The descriptive coefficient of variation is dimensionless.',
           'Each group stays in one fold. External confirmation uses new groups and materials, with prospective covariates. Global log smearing assumes a common conditional exponential residual moment.']
LOCALES = {
    'zh-Hans': ('归一化选择与预测残差','换一种量尺，预测新材料会更准吗？','按组留出材料，以原单位比较预测误差。锁定预测后，用独立材料确认。','填写性状量尺、预测时已知的变量、开发组，以及尚无结果的确认组。'),
    'zh-Hant': ('正規化選擇與預測殘差','改變量尺能改善新材料的預測嗎？','按組留出材料，以原單位比較預測誤差，並用獨立材料確認。','提供量尺、預測時可得的變數、開發組及尚無結果的確認組。'),
    'en': ('Scale selection and predictive residuals','Does changing the measurement scale improve prediction in new groups?','Compare held-out prediction errors in the original units and freeze forecasts for independent confirmation.','Supply the scale, available predictors, development groups and a confirmation roster without outcomes.'),
    'fr': ('Échelle et résidus de prédiction','Changer d’échelle améliore-t-il la prédiction dans de nouveaux groupes ?','Comparer les erreurs dans l’unité d’origine puis confirmer sur de nouveaux groupes.','Préciser l’échelle, les prédicteurs et les groupes de développement et de confirmation.'),
    'es': ('Escala y residuos de predicción','¿Mejora la predicción en grupos nuevos al cambiar la escala?','Compare errores en la unidad original y confirme con grupos independientes.','Indique la escala, los predictores y los grupos de desarrollo y confirmación.'),
    'ca': ('Escala i residus de predicció','El canvi d’escala millora la predicció en grups nous?','Compareu els errors en les unitats originals i confirmeu-los en grups nous.','Indiqueu escala, predictors i grups de desenvolupament i confirmació.'),
    'eu-BI': ('Eskala eta iragarpen-hondarrak','Eskala aldatzeak talde berrien iragarpena hobetzen al du?','Konparatu erroreak jatorrizko unitateetan eta egiaztatu talde independenteetan.','Eman eskala, iragarleak, garapen-taldeak eta baieztapen-taldeak.'),
}


def number(value):
    try:
        ans = float(review.quantity(value))
    except OverflowError:
        raise ValueError('Use a measurement unit representable in double precision.') from None
    if not math.isfinite(ans) or (ans == 0 and review.quantity(value) != 0):
        raise ValueError('Rescale nonrepresentable model inputs before fitting.')
    return ans


def read_rows(items, design, fields, support, seen, material_groups):
    if not isinstance(items, list) or not items:
        raise ValueError('Both development observations and a prospective confirmation roster are required.')
    rows = []
    for row in items:
        review.keys(row, ['id', 'group', 'x'] + ([] if design else ['y']), ['material'])
        uid, group = review.label(row['id']), review.label(row['group'])
        material = review.label(row.get('material', uid))
        if uid in seen or material_groups.setdefault(material, group) != group:
            raise ValueError('Use unique observation IDs and keep all measurements of each material in one independent group.')
        seen.add(uid)
        if not isinstance(row['x'], list) or len(row['x']) != len(fields):
            raise ValueError('Each row needs every declared predictor in the declared order.')
        values = [str(value) for value in row['x']]
        for value in values: number(value)
        y = None if design else number(row['y'])
        if y is not None and ((support == 'positive_ratio' and y <= 0) or (support == 'nonnegative_ratio' and y < 0)):
            raise ValueError('The observation conflicts with the declared outcome scale; check zeros and measurement definition.')
        rows.append({'id': uid, 'group': group, 'material': material, 'x': values, 'y': y, 'observed': None if design else row['y']})
    return rows


def average_repeats(rows):
    """One response per material and measurement condition on the chosen raw scale."""
    cells = defaultdict(list)
    for row in rows:
        key = (row['group'], row['material'], tuple(map(review.quantity,row['x'])))
        cells[key].append(row)
    output = []
    for members in cells.values():
        row = dict(members[0])
        row['replicate_ids'] = [r['id'] for r in members]
        if row['y'] is not None:
            raw = sum((review.quantity(r['observed']) for r in members),Fraction())/len(members)
            row.update(y=float(raw),observed=loss_text(raw))
        output.append(row)
    return output


def predictor_bounds(training):
    columns=list(zip(*[r['x'] for r in training]))
    return [(min(map(review.quantity,c)),max(map(review.quantity,c))) for c in columns]


def domain(row,fields,bounds):
    return [name for name,val,(a,b) in zip(fields,row['x'],bounds) if not a<=review.quantity(val)<=b]


def admissible(value,support):
    y=review.quantity(value)
    return support=='interval' or (y>0 if support=='positive_ratio' else y>=0)


def group_weights(rows):
    """Equal groups, equal materials within group, equal distinct conditions per material."""
    counts = defaultdict(lambda: defaultdict(int))
    for r in rows: counts[r['group']][r['material']] += 1
    return np.array([1/(len(counts)*len(counts[r['group']])*counts[r['group']][r['material']]) for r in rows])


LOG_X_MODELS = {'raw_response_log_predictors': 'raw_linear', 'log_response_log_predictors': 'log_smear'}


def log_references(training, columns):
    return {j: median([review.quantity(r['x'][j]) for r in training]) for j in columns}


def relative_log(value, reference):
    """Natural log of an exact dimensionless ratio, including close and extreme values."""
    ratio = review.quantity(value) / reference
    difference = ratio - 1
    if abs(difference) < Fraction(1, 2):
        offset=float(difference)
        if difference and not offset:
            raise ValueError('Log predictor differences are too small for this numerical precision.')
        return math.log1p(offset)
    # Reduce to [1/2, 2) before converting to a double. Ratios may exceed the float range.
    numerator, denominator = ratio.as_integer_ratio()
    exponent = numerator.bit_length() - denominator.bit_length()
    mantissa = ratio / (Fraction(2) ** exponent)
    return math.log(float(mantissa)) + exponent * math.log(2)


def predict(training, target, log_model, wanted=None, log_columns=()):
    standard = ['historical_mean','equal_group_mean','raw_linear','group_linear'] + (['log_smear'] if log_model else [])
    additions = [model for model, base in LOG_X_MODELS.items() if log_columns and (base != 'log_smear' or log_model)]
    wanted = set(standard + additions if wanted is None else wanted)
    raw = wanted.difference(LOG_X_MODELS)
    forecasts = _predict_original(training,target,log_model,raw) if raw else [{} for _ in target]
    transformed = [(name,base) for name,base in LOG_X_MODELS.items() if name in wanted]
    if transformed:
        references = log_references(training,log_columns)
        def convert(rows):
            return [dict(r,x=[relative_log(x,references[j]) if j in references else x
                              for j,x in enumerate(r['x'])]) for r in rows]
        result = _predict_original(convert(training),convert(target),log_model,[base for _,base in transformed])
        for row,new in zip(forecasts,result):
            row.update({name:new[base] for name,base in transformed})
    return forecasts


def _predict_original(training, target, log_model, wanted=None):
    methods=set(wanted or (['historical_mean','equal_group_mean','raw_linear','group_linear']+(['log_smear'] if log_model else [])))
    origin=review.quantity(training[0]['observed'])
    raw=[review.quantity(r['observed']) for r in training]
    centered=np.array([number(loss_text(v-origin)) for v in raw])
    weights=group_weights(training)
    def add_origin(offset):
        return loss_text(origin+review.quantity(float(offset)))
    forecasts={}
    if 'historical_mean' in methods:
        forecasts['historical_mean']=[loss_text(sum(raw,Fraction())/len(raw))]*len(target)
    if 'equal_group_mean' in methods:
        averages = material_rows(training,lambda r:review.quantity(r['observed']))
        means = defaultdict(list)
        for group, value in averages.values(): means[group].append(value)
        value = sum((sum(vals,Fraction())/len(vals) for vals in means.values()),Fraction())/len(means)
        forecasts['equal_group_mean']=[loss_text(value)]*len(target)
    if methods-{'historical_mean','equal_group_mean'}:
        x0=list(map(review.quantity,training[0]['x']))
        def matrix(rows):
            return np.asarray([[number(loss_text(review.quantity(v)-ref)) for v,ref in zip(r['x'],x0)] for r in rows])
        x=matrix(training)
        xexp=np.frexp(np.max(np.abs(x),axis=0))[1]
        scaled=np.ldexp(x,-xexp)
        center,scale=scaled.mean(0),scaled.std(0)
        if not np.isfinite(scale).all() or np.any(scale==0):
            raise ValueError('A predictor has no usable variation in this training fold.')
        design=np.column_stack([np.ones(len(x)),(scaled-center)/scale])
        xt=np.column_stack([np.ones(len(target)),(np.ldexp(matrix(target),-xexp)-center)/scale])
        if not np.isfinite(xt).all():
            raise ValueError('A predictor cannot be represented relative to its training range.')
        def linear(response,w):
            root=np.sqrt(w)
            beta,_,rank,_=np.linalg.lstsq(design*root[:,None],response*root,rcond=None)
            if rank!=design.shape[1] or len(response)<=rank:
                raise ValueError('Insufficient residual degrees of freedom or redundant predictors in a training fold.')
            return beta
        equal=np.ones(len(training))
        yexp=int(np.frexp(np.max(np.abs(centered)))[1])
        scaled_y=np.ldexp(centered,-yexp)
        for name,w in [('raw_linear',equal),('group_linear',weights)]:
            if name in methods:
                beta=linear(scaled_y,equal if np.all(w==w[0]) else w)
                forecasts[name]=[add_origin(x) for x in np.ldexp(xt@beta,yexp)]
        if 'log_smear' in methods:
            def logratio(value):
                rel=(value-origin)/origin
                return math.log1p(float(rel)) if abs(rel)<Fraction(1,2) else math.log(float(value))-math.log(float(origin))
            ly=np.array([logratio(v) for v in raw])
            beta=linear(ly,weights)
            err=ly-design@beta
            smear=(math.log1p(float(np.dot(weights,np.expm1(err)))) if np.max(np.abs(err))<.5
                   else float(logsumexp(err,b=weights)))
            values=[]
            for eta in xt@beta+smear:
                if abs(eta)<.5:
                    value=loss_text(origin*(1+review.quantity(math.expm1(eta))))
                else:
                    try: val=math.exp(math.log(float(origin))+eta)
                    except OverflowError: raise ValueError('Log prediction exceeds the numerical range.') from None
                    if val==0 or not math.isfinite(val):raise ValueError('Log prediction outside representable range.')
                    value=repr(val)
                values.append(value)
            forecasts['log_smear']=values
    return [{k:a[i] for k,a in forecasts.items()} for i in range(len(target))]


def material_rows(rows,fn):
    cells=defaultdict(list)
    for r in rows: cells[(r['group'],r['material'])].append(fn(r))
    return {m:(g,sum(vals,Fraction())/len(vals)) for (g,m),vals in cells.items()}


def losses_by_material(rows):
    names=list(rows[0]['predictions'])
    records={}
    for name in names:
        def squared(r):
            return (review.quantity(r['predictions'][name])-review.quantity(r['observed']))**2
        for material,(group,loss) in material_rows(rows,squared).items():
            records.setdefault(material,dict(unit=material,group=group,losses={}))['losses'][name]=loss_text(loss)
    return list(records.values())


def coefficient(rows, support, lower):
    exact=[review.quantity(r.get('observed',r['y'])) for r in rows]
    meanq=sum(exact,Fraction())/len(exact)
    with localcontext() as ctx:
        ctx.prec=34
        mean=Decimal(meanq.numerator)/Decimal(meanq.denominator)
        sd=None
        if len(exact)>1:
            variance=sum((y-meanq)**2 for y in exact)/(len(exact)-1)
            sd=(Decimal(variance.numerator)/Decimal(variance.denominator)).sqrt()
        reason=('no_physical_zero' if support=='interval' else 'too_few' if sd is None
                else 'mean_at_or_below_declared_floor' if meanq<=Fraction(str(lower)) else 'descriptive')
        cv=sd/mean if reason=='descriptive' else None
    def output(value):
        if value is None:return None
        if value and (abs(value)<sys.float_info.min or abs(value)>sys.float_info.max):
            return format(value,'.17E')
        return float(value)
    return dict(n=len(exact),mean=output(mean),mean_exact=loss_text(meanq),sd=output(sd),coefficient_of_variation=output(cv),status=reason)


BASELINE_RISK = 'development_baseline_mse'


def policy_from_plan(plan, source):
    return dict(source=source, group_harm_limit=plan['group_harm_limit'], mean_gain_margin=plan['mean_gain_margin'],
                origin_round=plan['round'], origin_baseline=plan['baseline'],
                origin_development_digest=plan['development_digest'], loss_unit=plan['loss_unit'])


def verify_policy(policy, plan):
    review.keys(policy, ['source','group_harm_limit','mean_gain_margin','origin_round','origin_baseline','origin_development_digest','loss_unit'])
    if (policy['source'] not in (BASELINE_RISK,'manual_absolute','default_zero','legacy_frozen_absolute')
            or policy['loss_unit']!=plan['loss_unit'] or type(policy['origin_round']) is not int
            or not 1<=policy['origin_round']<=plan['round']
            or not isinstance(policy['origin_development_digest'],str) or len(policy['origin_development_digest'])!=64
            or any(ch not in '0123456789abcdef' for ch in policy['origin_development_digest'])
            or any(review.quantity(policy[key])!=review.quantity(plan[key]) for key in ('group_harm_limit','mean_gain_margin'))
            or (policy['source']=='default_zero' and review.quantity(policy['group_harm_limit'])!=0)):
        raise ValueError('The risk policy does not match its frozen plan.')
    review.label(policy['origin_baseline'])
    if policy['origin_round']==plan['round'] and (policy['origin_baseline']!=plan['baseline']
            or policy['origin_development_digest']!=plan['development_digest']):
        raise ValueError('The risk policy has a different originating baseline or development cohort.')
    return policy


def history(data, design):
    if 'previous_receipt' not in data:
        if 'previous_forecast_record' in data:
            raise ValueError('Supply the previous confirmation receipt with its archived forecast record.')
        return None, None
    prior = data['previous_receipt']
    review.keys(prior, ['content','sha256'])
    old = prior['content']
    if review.fingerprint(old)!=prior['sha256']:
        raise ValueError('The previous normalization receipt has changed.')
    review.keys(old, ['kind','rsi_receipt','material_hashes'], ['risk_policy','review_plan'])
    if old['kind'] not in ('scale-history-v1','scale-history-v2'):
        raise ValueError('Use the previous normalization confirmation receipt.')
    proof = review.unseal(old['rsi_receipt'],'receipt')
    ids=old['material_hashes']
    if (not isinstance(ids,list) or not ids or not all(isinstance(s,str) and len(s)==64
            and all(c in '0123456789abcdef' for c in s) for s in ids) or len(set(ids))!=len(ids)):
        raise ValueError('The normalization history needs distinct valid material identifiers.')
    if set(ids).intersection(review.fingerprint(['scale-material',r['material']]) for r in design):
        raise ValueError('Confirmation uses material from a previous review.')
    if old['kind']=='scale-history-v2':
        if 'review_plan' not in old or 'risk_policy' not in old:
            raise ValueError('The normalization receipt lacks its frozen risk policy or original plan.')
    elif 'risk_policy' in old or 'review_plan' in old:
        raise ValueError('Unexpected risk policy in a legacy normalization receipt.')
    plan_record=old.get('review_plan')
    archived_policy=None
    if 'previous_forecast_record' in data:
        archive=data['previous_forecast_record']
        review.keys(archive,['content','sha256'])
        if not isinstance(archive['content'],dict) or review.fingerprint(archive['content'])!=archive['sha256']:
            raise ValueError('The previous forecast record has changed.')
        if archive['content'].get('material_hashes')!=ids:
            raise ValueError('The previous forecast record and receipt describe different materials.')
        archived_plan=archive['content'].get('review_plan')
        archived_policy=archive['content'].get('risk_policy')
        if archived_policy is not None and 'risk_policy' in old and archived_policy!=old['risk_policy']:
            raise ValueError('The previous forecast and confirmation receipt disagree on the risk policy.')
        if plan_record is not None and archived_plan!=plan_record:
            raise ValueError('The previous forecast record belongs to a different review plan.')
        plan_record=archived_plan
    if plan_record is None:
        raise ValueError('This legacy receipt did not store either practical margin. Add previous_forecast_record from that round to recover its actual limits.')
    plan=review.unseal(plan_record,'plan')
    if (proof['plan_sha256']!=plan_record['sha256'] or proof['round']!=plan['round']
            or any(proof[k]!=plan[k] for k in ('experiment','loss_name','loss_unit','family_alpha'))):
        raise ValueError('The historical confirmation receipt and frozen plan do not match.')
    policy=old.get('risk_policy',archived_policy if archived_policy is not None else policy_from_plan(plan,'legacy_frozen_absolute'))
    return old, verify_policy(policy,plan)


def freeze(data, config):
    review.keys(data, ['experiment','trait','unit','support','predictors','independence_basis','development','confirmation_design'], ['previous_receipt','previous_forecast_record'])
    review.keys(config, [], ['mode','folds','baseline','mean_gain_margin','group_harm_limit','group_harm_reference','family_alpha','minimum_reliable_mean','log_predictors'])
    if 'group_harm_reference' in config and (config['group_harm_reference']!=BASELINE_RISK or 'group_harm_limit' in config):
        raise ValueError('Choose either group_harm_reference="development_baseline_mse" or an absolute group_harm_limit.')
    unit = review.label(data['unit'])
    trait = review.label(data['trait'])
    support = data['support']
    if support not in ('positive_ratio','nonnegative_ratio','interval'):
        raise ValueError('Declare positive_ratio, nonnegative_ratio or interval for the original response.')
    fields = data['predictors']
    if not isinstance(fields, list) or not fields or len(set(map(review.label, fields))) != len(fields):
        raise ValueError('Provide distinct names for the predictors known before measuring the outcome.')
    log_names = config.get('log_predictors',[])
    if (not isinstance(log_names,list) or any(not isinstance(s,str) or s not in fields for s in log_names)
            or len(log_names) != len(set(log_names))):
        raise ValueError('log_predictors must list distinct declared predictor names.')
    log_columns = [j for j,field in enumerate(fields) if field in log_names]
    lower = review.quantity(config.get('minimum_reliable_mean', 0))
    if lower < 0 or (support == 'interval' and 'minimum_reliable_mean' in config):
        raise ValueError('Specify a nonnegative mean floor only on a ratio scale, in the outcome unit.')
    seen, materials = set(), {}
    dev = average_repeats(read_rows(data['development'],False,fields,support,seen,materials))
    design = read_rows(data['confirmation_design'],True,fields,support,seen,materials)
    for row in dev+design:
        for j in log_columns:
            if review.quantity(row['x'][j]) <= 0:
                raise ValueError(f"Log predictor '{fields[j]}' must be strictly positive. Record '{row['id']}' "
                                 f"(material '{row['material']}') has {row['x'][j]}. Deselect this log predictor to retain all raw readings.")
    by_group = {}
    for row in dev:
        by_group.setdefault(row['group'], []).append(row)
    order = sorted(by_group, key=lambda g: review.fingerprint(['scale-fold-v1',g]))
    folds = config.get('folds', min(5,len(order)))
    if type(folds) != int or not 2 <= folds <= len(order):
        raise ValueError('Choose at least two folds, with at least one independent development group per fold.')
    if set(order).intersection(r['group'] for r in design):
        raise ValueError('Confirmation groups must be new.')
    log_model = support == 'positive_ratio'
    forecasts, checks, dispersion = [], [], []
    assignment = {g:i % folds for i,g in enumerate(order)}
    candidate_names=['historical_mean','equal_group_mean','raw_linear','group_linear']+(['log_smear'] if log_model else [])
    if log_columns:
        candidate_names += [name for name,base in LOG_X_MODELS.items() if log_model or base!='log_smear']
    excluded={}
    for k in range(folds):
        testing=[r for r in dev if assignment[r['group']]==k]
        training=[r for r in dev if assignment[r['group']]!=k]
        bounds=predictor_bounds(training)
        preds=[{} for _ in testing]
        for model in candidate_names:
            if model in excluded:continue
            try: fold_predict=predict(training,testing,log_model,[model],log_columns)
            except (ValueError,FloatingPointError,OverflowError) as exc:
                excluded[model]=str(exc)
                continue
            for row,value in zip(preds,fold_predict):row.update(value)
        for r,values in zip(testing,preds):
            forecasts.append(dict(unit=r['id'],material=r['material'],group=r['group'],observed=r['observed'],predictions=values))
            for model,predicted in values.items():
                checks.append(dict(id=r['id'],material=r['material'],replicate_count=len(r['replicate_ids']),group=r['group'],fold=k+1,model=model,outside_training_ranges=domain(r,fields,bounds),
                                   prediction_in_support=admissible(predicted,support),observed=r['observed'],prediction=predicted,raw_prediction_residual=float(review.quantity(r['observed'])-review.quantity(predicted))))
    for row in forecasts:
        for m in excluded: row['predictions'].pop(m,None)
    checks=[r for r in checks if r['model'] not in excluded]
    baseline=config.get('baseline','raw_linear')
    if baseline in excluded:
        raise ValueError('Baseline cannot be fitted across the development folds: '+excluded[baseline])
    for g in sorted(by_group):
        dispersion.append(dict(group=g, **coefficient(by_group[g],support,lower)))
    procedure = review.fingerprint([trait,unit,support,fields,'material-scale-v3'])
    versions = {m:m+'-'+procedure for m in forecasts[0]['predictions']}
    if log_columns:
        transform_version = review.fingerprint([procedure,log_columns,'within-training-median-logratio-v1'])
        versions.update({m:m+'-'+transform_version for m in LOG_X_MODELS if m in versions})
    if baseline not in versions:
        raise ValueError('Choose a baseline available in every development fold.')
    loss_rows=losses_by_material(forecasts)
    comparison_names=list(versions)
    group_means,_,_,_=review.observations(loss_rows,comparison_names)
    base_index=comparison_names.index(baseline)
    source=config.get('group_harm_reference','manual_absolute' if 'group_harm_limit' in config else 'default_zero')
    old,policy=history(data,design)
    options={k:config[k] for k in ('mean_gain_margin','group_harm_limit','family_alpha') if k in config}
    if policy is not None:
        if (('group_harm_reference' in config and source!=policy['source'])
                or ('group_harm_limit' in config and policy['source']==BASELINE_RISK)
                or any(k in config and review.quantity(config[k])!=review.quantity(policy[k])
                       for k in ('mean_gain_margin','group_harm_limit'))):
            raise ValueError('A continuation must keep the frozen risk policy, group harm limit and mean gain margin.')
        options.update(group_harm_limit=policy['group_harm_limit'],mean_gain_margin=policy['mean_gain_margin'],
                       previous_receipt=old['rsi_receipt'])
        options.setdefault('family_alpha',old['rsi_receipt']['content']['family_alpha'])
    elif source==BASELINE_RISK:
        options['group_harm_limit']=loss_text(sum((r[base_index] for r in group_means.values()),Fraction())/len(group_means))
    args = dict(experiment=data['experiment'],baseline=config.get('baseline','raw_linear'),versions=versions,
                independence_basis=data['independence_basis'],rows=loss_rows,loss_name='grouped material mean squared prediction error',loss_unit=f'({unit})^2',
                confirmation_design=[dict(unit=m,group=g) for m,g in sorted({(r['material'],r['group']) for r in design})],**options)
    result = review.freeze(args)
    selected = result['summary']['selected']
    plan=result['plan']['content']
    if policy is None:
        policy=policy_from_plan(plan,source)
    for candidate in result['tables']['development_comparison']:
        index=comparison_names.index(candidate['candidate'])
        gains=[row[base_index]-row[index] for row in group_means.values()]
        candidate.update(mean_group_gain=review.display(sum(gains)/len(gains)),worst_group_gain=review.display(min(gains)))
        if candidate['candidate']==selected:
            development_gains=dict(development_mean_group_gain=candidate['mean_group_gain'],
                                   development_worst_group_gain=candidate['worst_group_gain'])
    result['summary'].update(**development_gains,group_harm_source=policy['source'],group_harm_limit=policy['group_harm_limit'],
                             mean_gain_margin=policy['mean_gain_margin'],group_harm_origin_round=policy['origin_round'])
    wanted = {args['baseline'],selected}
    ahead = [dict(id=r['id'],group=r['group'],material=r['material'],x=r['x'],predictions=values)
             for r,values in zip(design,predict(dev,design,log_model,sorted(wanted),log_columns))]
    bounds=predictor_bounds(dev)
    valid_fallback=predict(dev,design,log_model,['equal_group_mean'])
    for r,alternative in zip(ahead,valid_fallback):
        reading=r['predictions'][selected]
        r.update(outside_training_ranges=domain(r,fields,bounds),
                 prediction_in_support={m:admissible(y,support) for m,y in r['predictions'].items()},
                 selected_usable_reading=reading if admissible(reading,support) else None,
                 group_mean_comparator=alternative['equal_group_mean'])
    history_materials = sorted(review.fingerprint(['scale-material',r['material']]) for r in dev+design)
    frozen = dict(review_plan=result.pop('plan'),forecasts=ahead,unit=unit,trait=trait,support=support,
                  risk_policy=policy,development_gains=development_gains,
                  predictors=fields,development_and_design_digest=review.fingerprint(data),
                  material_hashes=sorted(set(history_materials).union(old['material_hashes'] if 'previous_receipt' in data else ())))
    if log_columns:
        frozen['log_predictor_reference']={fields[j]:loss_text(x) for j,x in log_references(dev,log_columns).items()}
        result['tables']['log_predictor_references']=[
            dict(training='development',predictor=field,reference=x) for field,x in frozen['log_predictor_reference'].items()]
        for k in range(folds):
            tr=[r for r in dev if assignment[r['group']]!=k]
            result['tables']['log_predictor_references'].extend(
                dict(training='fold-'+str(k+1),predictor=fields[j],reference=loss_text(x))
                for j,x in log_references(tr,log_columns).items())
    result['forecast_record'] = review.seal(frozen)
    result['tables'].update(out_of_fold_residuals=checks,original_scale_variability=dispersion,
                            frozen_predictions=[dict(id=r['id'],group=r['group'],outside_training_ranges=r['outside_training_ranges'],prediction_in_support=r['prediction_in_support'],selected_usable_reading=r['selected_usable_reading'],group_mean_comparator=r['group_mean_comparator'],**r['predictions']) for r in ahead])
    result['summary'].update(folds=folds,measurement_unit=unit,loss_unit=f'({unit})²',minimum_reliable_mean=loss_text(lower),
                             unusable_selected_readings=sum(r['selected_usable_reading'] is None for r in ahead),out_of_training_range=sum(bool(r['outside_training_ranges']) for r in ahead),excluded_candidates=excluded,observation_rows=len(data['development']),material_conditions=len(dev),scale_selection_target='prediction of the conditional mean on the original outcome scale')
    return result


def evaluate(data):
    review.keys(data,['forecast_record','outcomes'])
    record = data['forecast_record']
    review.keys(record,['content','sha256'])
    saved = record['content']
    if review.fingerprint(saved) != record['sha256']:
        raise ValueError('Frozen forecasts or metadata have changed.')
    future = {r['id']: r for r in saved['forecasts']}
    observations = data['outcomes']
    if not isinstance(observations,list) or len(observations)!=len(future):
        raise ValueError('Supply exactly one measured outcome for every frozen ID.')
    pairs, residuals, seen = [], [], set()
    for row in observations:
        review.keys(row,['id','y'])
        uid = review.label(row['id'])
        if uid in seen or uid not in future:
            raise ValueError('Outcome IDs must exactly match the frozen roster.')
        seen.add(uid)
        r = future[uid]
        y = number(row['y'])
        if (saved['support']=='positive_ratio' and y<=0) or (saved['support']=='nonnegative_ratio' and y<0):
            raise ValueError('A confirmation observation conflicts with the preregistered outcome support.')
        pairs.append(dict(id=uid,material=r['material'],group=r['group'],x=r['x'],y=y,observed=row['y'],predictions=r['predictions']))
    cells=average_repeats(pairs)
    for row in cells:
        for model,prediction in row['predictions'].items():
            residuals.append(dict(id=row['id'],material=row['material'],replicate_count=len(row['replicate_ids']),group=row['group'],model=model,
                observed=row['observed'],prediction=prediction,raw_prediction_residual=float(review.quantity(row['observed'])-review.quantity(prediction))))
    result=review.evaluate(dict(plan=saved['review_plan'],rows=losses_by_material(cells)))
    result['tables']['confirmation_residuals'] = residuals
    result['summary']['forecast_sha256'] = record['sha256']
    plan=saved['review_plan']['content']
    policy=verify_policy(saved.get('risk_policy',policy_from_plan(plan,'legacy_frozen_absolute')),plan)
    gains=saved.get('development_gains',{})
    result['summary'].update(development_mean_group_gain=gains.get('development_mean_group_gain'),
                             development_worst_group_gain=gains.get('development_worst_group_gain'),
                             group_harm_source=policy['source'],group_harm_limit=policy['group_harm_limit'],
                             mean_gain_margin=policy['mean_gain_margin'],group_harm_origin_round=policy['origin_round'])
    result['receipt'] = review.seal(dict(kind='scale-history-v2',rsi_receipt=result['receipt'],material_hashes=saved['material_hashes'],
                                         review_plan=saved['review_plan'],risk_policy=policy))
    return result


def run(payload,config):
    if config.get('mode','freeze') == 'freeze':
        return freeze(payload,config)
    if config == {'mode':'evaluate'}:
        return evaluate(payload)
    raise ValueError('Choose freeze, or evaluate using the exported record and the observed outcomes.')


EXAMPLE = {'config':{'mode':'freeze'}, 'payload':{'experiment':'scale-example','trait':'plant length','unit':'cm','support':'positive_ratio',
    'predictors':['initial size'],'independence_basis':'Disjoint illustrative sites and materials.',
    'development':[dict(id=f'd{g}-{i}',group=f'site-{g}',x=[i],y=(2.1**i)*(1+.01*(g%3))) for g in range(6) for i in (1,2,3,4)],
    'confirmation_design':[dict(id=f'c{g}-{i}',group=f'new-{g}',x=[i]) for g in range(7) for i in (1,2,3,4)]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],
    question_en=LOCALES['en'][1],scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,
    formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

