"""Rank-one prospective observation design for a fixed Gaussian parameter law."""
from decimal import Decimal, localcontext

from regional_signal_contrasts import rat, bounded, exactsum, fmt, dec, _exact_psd

REFERENCES=[
    {'title':'Sherman and Morrison (1950). Adjustment of an inverse matrix corresponding to a change in one element of a given matrix.',
     'url':'https://doi.org/10.1214/aoms/1177729893','supports':'Rank-one inverse update when the prior covariance is invertible.'},
    {'title':'Kalman (1960). A New Approach to Linear Filtering and Prediction Problems.',
     'url':'https://doi.org/10.1115/1.3662552','supports':'Conditional covariance update for a linear observation with independent noise.'},
]
FORMULAS=[
    {'id':'X.design.06','latex':r'v=c^\top Vc,\quad S=h^\top Vh+r,\quad G=(c^\top Vh)^2/S,\quad v_{\rm new}=v-G',
     'meaning':'Prospective reduction in the specified contrast variance from one independent scalar observation.',
     'symbols':{'c':'prespecified contrast loadings','V':'current parameter covariance','h':'observed units per unit change in each parameter','r':'independent new measurement variance'},
     'units':'v and G have squared contrast units; S has squared readout units.',
     'assumptions':['Single conditional Gaussian parameter law; fixed calibrated linear readout; independent Gaussian observation error with known positive variance.'],
     'reference_urls':[r['url'] for r in REFERENCES]},
    {'id':'X.design.07','latex':r'I(\beta;Y)=\tfrac12\log(1+h^\top Vh/r),\qquad I(c^\top\beta;Y)=\tfrac12\log(1+G/v_{\rm new})',
     'meaning':'Expected information of one scalar readout for all parameters and for the declared contrast. A contrast fixed by its input distribution carries zero information.',
     'symbols':{'G':'reduction in contrast variance','v_new':'contrast variance after adding this readout','Y':'one prospective observation'},'units':'Natural logarithms; nats.',
     'assumptions':['Conditional Gaussian predictive law, new error independent of current evidence and parameters.'],
     'reference_urls':[REFERENCES[1]['url']]},
]


def fields(obj,required,optional=()):
    if not isinstance(obj,dict) or set(required)-obj.keys() or obj.keys()-set(required)-set(optional):
        raise ValueError('Required design fields: '+', '.join(required)+'; optional: '+', '.join(optional))


def text(value,label):
    if not isinstance(value,str) or not value.strip() or len(value)>1000:
        raise ValueError('Supply '+label)
    return value.strip()


def axis_map(vector,names):
    if not isinstance(vector,dict) or set(vector)!=set(names):
        raise ValueError('Supply exactly one coefficient for each named parameter')
    return [rat(vector[name]) for name in names]


def validated(d):
    fields(d,['parameters','covariance','covariance_source','parameter_law','contrast','candidates'],['cost_unit'])
    if d['parameter_law']!='single_conditional_gaussian':
        raise ValueError('The update requires a single Gaussian, conditional on the declared prior fit. A mixture of Gaussians has different prospective updates.')
    text(d['covariance_source'],'current covariance source or fitted component and conditioning')
    if not isinstance(d['parameters'],list) or not 1<=len(d['parameters'])<=32:
        raise ValueError('Supply 1–32 named parameters')
    names=[]
    for axis in d['parameters']:
        fields(axis,['id','unit'])
        names.append(text(axis['id'],'parameter ID'))
        text(axis['unit'],'parameter unit')
    if len(set(names))!=len(names):
        raise ValueError('Parameter IDs must be unique')
    n=len(names)
    matrix=d['covariance']
    if not isinstance(matrix,list) or len(matrix)!=n or any(not isinstance(row,list) or len(row)!=n for row in matrix):
        raise ValueError('Covariance row and column order must match the declared parameter list')
    v=[[rat(value) for value in row] for row in matrix]
    if any(v[i][j]!=v[j][i] for i in range(n) for j in range(i)):
        raise ValueError('Covariance must be exactly symmetric on its stated precision')
    try:_exact_psd(v)
    except ValueError as exc:raise ValueError('Provide a positive semidefinite parameter covariance. '+str(exc)) from exc
    target=d['contrast']
    fields(target,['id','unit','coefficients','basis','predeclared'])
    for key in ('id','unit','basis'):text(target[key],'contrast '+key)
    if target['predeclared'] is not True:
        raise ValueError('Prespecify the target contrast before comparing observations')
    c=axis_map(target['coefficients'],names)
    if not any(c):raise ValueError('An identically zero coefficient vector defines no target contrast')
    costed='cost_unit' in d
    if costed:text(d['cost_unit'],'shared positive-cost unit')
    if not isinstance(d['candidates'],list) or not 1<=len(d['candidates'])<=128:
        raise ValueError('Supply between 1 and 128 feasible scalar readout choices')
    ids=set();candidates=[]
    for candidate in d['candidates']:
        required=['id','readout_unit','loadings','noise_variance','operator_source','noise_source','independence_basis','independent_new_noise']
        if costed:required+=['cost','cost_source']
        fields(candidate,required)
        key=text(candidate['id'],'candidate ID')
        if key in ids:raise ValueError('Candidate IDs must be unique')
        ids.add(key)
        for field in ('readout_unit','operator_source','noise_source','independence_basis'):text(candidate[field],field)
        if candidate['independent_new_noise'] is not True:
            raise ValueError('Declare calibrated noise independent of parameters and previous data; shared measurement errors need a different joint model')
        h=axis_map(candidate['loadings'],names)
        r=rat(candidate['noise_variance'])
        if r<=0:raise ValueError('New readout noise variance must be strictly positive')
        cost=None
        if costed:
            text(candidate['cost_source'],'cost source')
            cost=rat(candidate['cost'])
            if cost<=0:raise ValueError('Supply a positive comparable cost for every candidate')
        candidates.append((key,h,r,cost))
    return v,c,candidates


def dot(u,v):
    return exactsum(bounded(x*y) for x,y in zip(u,v))


def information(ratio):
    # For positive x < 1e-35, log1p(x)/x differs from one by < 5e-36.
    # This also avoids destructive decimal rounding in log(1+x).
    with localcontext() as ctx:
        ctx.prec=40
        x=dec(ratio)
        val=x/2 if x<Decimal('1e-35') else (1+x).ln()/2
        return fmt(val)


def analyze(d,parsed=None):
    v,c,candidates=parsed or validated(d)
    vc=[dot(row,c) for row in v]
    before=dot(c,vc)
    rows=[];gains={};efficiencies={}
    for (key,h,r,cost),meta in zip(candidates,d['candidates']):
        signal=dot(h,[dot(row,h) for row in v])
        covariance=dot(h,vc)
        predictive=bounded(signal+r)
        gain=bounded(covariance**2/predictive)
        after=bounded(before-gain)
        if min(after,gain)<0 or (before and not after):
            raise ArithmeticError('Inconsistent exact Gaussian conditional update')
        gains[key]=gain
        row=dict(candidate=key,readout_unit=meta['readout_unit'],predictive_variance=fmt(predictive),
                 contrast_measurement_covariance=fmt(covariance),variance_before=fmt(before),variance_after=fmt(after),
                 variance_reduction=fmt(gain),variance_before_exact=str(before),variance_after_exact=str(after),variance_reduction_exact=str(gain),
                 parameter_information_nats=information(bounded(signal/r)),contrast_information_nats=information(bounded(gain/after) if after else 0),
                 interpretation=('contrast_fixed_under_supplied_covariance' if not before else 'uncoupled_to_target' if not gain else 'reduces_target_variance'),
                 operator_source=meta['operator_source'],noise_source=meta['noise_source'],independence_basis=meta['independence_basis'])
        if cost is not None:
            efficiency=bounded(gain/cost)
            efficiencies[key]=efficiency
            row.update(cost=fmt(cost),gain_per_cost=fmt(efficiency),gain_per_cost_exact=str(efficiency),cost_source=meta['cost_source'])
        rows.append(row)
    best=max(gains.values())
    best_eff=max(efficiencies.values()) if efficiencies else None
    for row in rows:
        key=row['candidate']
        row['maximal_variance_gain']=gains[key]==best
        if efficiencies:row['maximal_gain_per_cost']=efficiencies[key]==best_eff
    return {'schema':'oryvia.prospective_contrast_design.v1','method_id':'observation_likelihood','status':'complete',
            'summary':{'contrast':d['contrast']['id'],'contrast_unit':d['contrast']['unit'],'variance_unit':'('+d['contrast']['unit']+')²',
                       'variance_before':fmt(before),'candidate_n':len(rows),'any_positive_gain':bool(best),
                       'maximal_absolute_gain_candidates':[k for k in gains if gains[k]==best],
                       'maximal_gain_per_cost_candidates':[k for k in efficiencies if efficiencies[k]==best_eff],
                       'cost_unit':d.get('cost_unit')},'tables':{'prospective_channel_comparison':rows},'parameter_axes':d['parameters'],
            'formulas':FORMULAS,'references':REFERENCES,'scope':'One future scalar measurement chosen from a fixed menu, conditional on the supplied single Gaussian parameter law, fixed calibration and independent error. A redundant channel may constrain other parameter directions. Actual readout, joint selection of a batch, empirical channel calibration and mixed-posterior integration require additional data or models.'}
