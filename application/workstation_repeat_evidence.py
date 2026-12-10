"""Independent, same-condition remeasurement of a frozen raw record. Diagnostic only."""
from decimal import Decimal, localcontext, ROUND_FLOOR, ROUND_CEILING
from fractions import Fraction
from math import sqrt, nextafter, inf
from scipy.special import erfinv, ndtri_exp

_COMMON_RECORD=('block_id','slot','expected_original','unit','original_source','repeat_source','repeat_id','repeat_value')
_BOUND_FIELDS=('certified_nonquantization_bound','precision_source','rounding_mode','resolution','same_material_condition_confirmed',
               'blinded_independent_confirmed','total_nonquantization_bound_confirmed','unclipped_in_certified_range_confirmed')

def _bounded_halfwidth(r,exact):
    e=None if r.get('certified_nonquantization_bound') is None else exact(r['certified_nonquantization_bound'])
    step=None if r.get('resolution') is None else exact(r['resolution'])
    if e is not None and e<0 or step is not None and step<0:
        raise ValueError('An absolute error bound and a recording resolution cannot be negative.')
    issues=[]
    if e is None or not r.get('precision_source') or r.get('total_nonquantization_bound_confirmed') is not True:
        issues.append('total_nonquantization_bound_not_established')
    if r.get('unclipped_in_certified_range_confirmed') is not True:
        issues.append('clipping_or_certified_range_not_verified')
    mode=r.get('rounding_mode');half=None
    if mode=='none' and step in (None,0):half=Fraction(0)
    elif mode=='nearest' and step is not None and step>0:half=step/2
    else:issues.append('rounding_rule_or_resolution_not_supported')
    return e,half,issues

def _normal_multiplier(alpha):
    with localcontext() as ctx:
        ctx.prec=80
        dec=lambda t:Decimal(t.numerator)/Decimal(t.denominator)
        if alpha>Fraction(1,2):
            small=1-alpha
            return 2*small if small<Fraction(1,10**100) else Fraction.from_float(nextafter(float(sqrt(2)*erfinv(float(small))),inf))
        return Fraction.from_float(nextafter(float(-ndtri_exp(float(dec(alpha/2).ln()))),inf))

def assess(payload, seen, by_id):
    from workstation_measurement_qc import schema, name, exact, out
    review=payload.get('repeat_assessment')
    if review is None:return []
    if not isinstance(review,dict):raise ValueError('repeat_assessment must be an object.')
    model=review.get('error_model','known_gaussian_se')
    if model not in ('known_gaussian_se','certified_bound'):raise ValueError('Choose known_gaussian_se or certified_bound.')
    bounded=model=='certified_bound'
    keys=['margin','margin_source','selection','targets_frozen_before_repeats','records']
    if bounded:schema(review,['margin','margin_source','records'],['error_model','selection','targets_frozen_before_repeats'])
    else:schema(review,keys+['family_confidence'],['error_model'])
    cfg_confirm=review.get('targets_frozen_before_repeats') is True
    design_ok=cfg_confirm and review.get('selection') in ('all_targets','selected_before_repeats')
    if not bounded and not design_ok:
        raise ValueError('Freeze the target panel and sampling rule before seeing repeat results.')
    margin=exact(review['margin']);level=None if bounded else exact(review['family_confidence']);basis=name(review['margin_source'])
    if margin<=0 or (not bounded and not 0<level<1):raise ValueError('Supply a positive prespecified tolerance and, for Gaussian errors, confidence strictly between zero and one.')
    records=review['records'];M=len(by_id)
    if not isinstance(records,list) or not M or len(records)>M:raise ValueError('Provide at most one independent record for each original target slot.')
    alpha=None if bounded else (1-level)/M
    z=None if bounded else _normal_multiplier(alpha)
    keyed={};identifiers=set();bounds={}
    for r in records:
        if bounded:schema(r,tuple(k for k in _COMMON_RECORD if k not in ('original_source','repeat_source')),_BOUND_FIELDS+('original_source','repeat_source'))
        else:schema(r,_COMMON_RECORD+('repeat_se','precision_source','same_material_condition_confirmed','blinded_independent_unbiased_confirmed','known_gaussian_se_confirmed'))
        key=(name(r['block_id']),name(r['slot']));rid=name(r['repeat_id'])
        if key in keyed or key not in by_id or rid in identifiers:raise ValueError('Unknown or duplicate remeasurement identity or target.')
        raw=seen[key[0]][1].get(key[1],{});orig=by_id[key]['observed_raw']
        if type(orig) is not type(r['expected_original']) or orig!=r['expected_original'] or r['unit']!=payload['unit']:raise ValueError('Remeasurement must match the frozen raw entry and its unit.')
        src=name(r['repeat_source']) if not bounded or r.get('repeat_source') is not None else None
        origsrc=name(r['original_source']) if not bounded or r.get('original_source') is not None else None
        distinct=src is not None and bool(raw.get('measurement_source')) and origsrc==raw['measurement_source'] and src.casefold() not in [str(x).casefold() for x in (origsrc,payload['predictor_source'],payload['calibration_source'])]
        if not bounded and not distinct:
            raise ValueError('Identify the original measurement and a distinct, independent repeat source.')
        flags=('same_material_condition_confirmed','blinded_independent_confirmed','total_nonquantization_bound_confirmed','unclipped_in_certified_range_confirmed') if bounded else ('same_material_condition_confirmed','blinded_independent_unbiased_confirmed','known_gaussian_se_confirmed')
        for k in flags:
            if bounded and r.get(k) is None:continue
            if type(r[k]) is not bool:raise ValueError('State repeat design confirmations as true or false.')
        if r.get('precision_source') is not None:name(r['precision_source'])
        if r['repeat_value'] is not None:exact(r['repeat_value'])
        if bounded:bounds[key]=(*_bounded_halfwidth(r,exact),distinct)
        elif r['repeat_se'] is not None and exact(r['repeat_se'])<=0:raise ValueError('The independent remeasurement standard error must be positive when supplied.')
        keyed[key]=r;identifiers.add(rid)
    result=[]
    for key,old in by_id.items():
        r=keyed.get(key)
        row=dict(block_id=key[0],slot=key[1],unit=payload['unit'],original=old['observed_raw'],
            repeat_source=r.get('repeat_source') if r else None,repeat_id=r['repeat_id'] if r else None,repeat_value=r['repeat_value'] if r else None,
            error_model=model,interval_kind='deterministic_feasible_set' if bounded else 'simultaneous_gaussian_interval',
            repeat_se=r.get('repeat_se') if r else None,precision_source=r.get('precision_source') if r else None,status='not_remeasured',raw_agreement=None,band_direction=None,
            repeat_lower=None,repeat_upper=None,repeat_lower_exact=None,repeat_upper_exact=None,repeat_halfwidth_exact=None,
            certified_nonquantization_bound_exact=None,quantization_halfwidth_exact=None,
            repeat_minus_original_exact=(str(exact(r['repeat_value'])-exact(old['observed_raw'])) if r and r['repeat_value'] is not None and old['observed_raw'] is not None else None),original_screen=old['status'],family_slots=M,family_confidence_exact=None if bounded else str(level),individual_alpha_exact=None if bounded else str(alpha),
            margin_exact=str(margin),max_repeat_se_for_agreement_when_centered=None if bounded else out(margin/z,ROUND_FLOOR),repeat_halfwidth_to_margin=None,margin_source=basis,selection=review.get('selection'),observed_modified=False)
        result.append(row)
        if not r:continue
        checks=[('missing_original',old['observed_raw'] is not None),('missing_repeat',r['repeat_value'] is not None),('different_material_or_condition',r.get('same_material_condition_confirmed'))]
        if bounded:
            e,half,issues,distinct=bounds[key];issues=list(issues)
            checks.extend([('targets_not_frozen_before_repeats',design_ok),('repeat_not_blind_independent',r.get('blinded_independent_confirmed')),('independent_sources_not_verified',distinct)])
        else:
            issues=[]
            checks.extend([('uncertainty_unavailable',r['repeat_se'] is not None and r['precision_source'] is not None),('repeat_not_blind_independent_unbiased',r['blinded_independent_unbiased_confirmed']),('known_gaussian_se_not_established',r['known_gaussian_se_confirmed'])])
        issues.extend(msg for msg,ok in checks if not ok)
        if issues:row.update(status='cannot_assess',issues=issues);continue
        y,x=[exact(v) for v in (old['observed_raw'],r['repeat_value'])]
        h=e+half if bounded else z*exact(r['repeat_se'])
        lo,hi=x-h,x+h
        if bounded:row.update(repeat_lower_exact=str(lo),repeat_upper_exact=str(hi),repeat_halfwidth_exact=str(h),
                              certified_nonquantization_bound_exact=str(e),quantization_halfwidth_exact=str(half))
        row.update(repeat_lower=out(lo,ROUND_FLOOR),repeat_upper=out(hi,ROUND_CEILING),repeat_halfwidth_to_margin=out(h/margin,ROUND_CEILING))
        compatible=y-margin<=lo and hi<=y+margin
        discordant=hi<y-margin or lo>y+margin
        band=old['halfwidth_squared_exact'];direction=None
        if band is not None:
            pred=exact(old['prediction_raw']);w2=Fraction(band)
            if min(y,lo)>pred and (min(y,lo)-pred)**2>w2:direction='above'
            elif max(y,hi)<pred and (max(y,hi)-pred)**2>w2:direction='below'
        row.update(raw_agreement='contained' if compatible else 'disjoint' if discordant else 'overlap',band_direction=direction,
            status=('corroborated_deviation' if direction else 'compatible_direction_unresolved' if old['status']=='review_discrepancy' else 'consistent_with_raw') if compatible else 'inconsistent_records' if discordant else 'undecided')
    return result

