"""Propagate verified repeats and affine calibrations through a fixed linear contrast.
All keyed vectors remain in their original physical unit. No independence guessed.
"""
from fractions import Fraction
from regional_signal_contrasts import _exact_psd,exactsum,fmt
from workstation_measurement_qc import schema,name,exact

REPEAT_CONTRAST_FORMULA = (
    'measurement_qc', 'repeat_contrast_covariance',
    r'T_0=t_0^\top Z,\quad T_1=t_1^\top Z,\quad \mathrm{Var}(T_1-T_0)=(t_1-t_0)^\top\Sigma(t_1-t_0)',
    'Estimate the change in a prespecified contrast after choosing the verified copy. Shared raw and repeat readings contribute once through the joint covariance.',
    'Z stacks raw and repeated readings, Σ is their stated measurement-error covariance. t₀ embeds the raw contrast weights and t₁ incorporates the fixed fusion or replacement weights.',
    'A contrast and its standard error share the stated measurement unit for dimensionless weights; variances are in its square.',
    'Weights are fixed before outcome review. Supplied covariances describe measurement errors of the same named records. The linear variance is exact for the stated covariance; selective remeasurement does not establish population calibration.',
    ['https://doi.org/10.59161/JCGM100-2008E'], 'workstation_qc_contrast.py:contrast'
)


def _matrix(values, rows, cols):
    if not isinstance(values, list) or len(values) != rows or any(not isinstance(row, list) or len(row) != cols for row in values):
        raise ValueError('The measurement covariance dimensions must match the declared row and column IDs.')
    return [[exact(v) for v in row] for row in values]


def _repeat_covariance(spec, raw, keys, repeats):
    """Order the labeled raw/repeat error blocks together and verify all supplied marginals."""
    n, k = len(keys), len(repeats)
    panel = spec.get('repeat_error_covariance')
    if panel is None:
        if n != 1 or k != 1 or repeats[0][1]['method'] != 'combine_repeat':
            return None, None
        evidence = repeats[0][1]['verification_detail']
        cov = Fraction(evidence['raw_repeat_covariance_exact'])
        # The fusion step has already checked this exact 2-by-2 covariance and its raw variance.
        return [[raw[0][0], cov], [cov, Fraction(evidence['repeat_variance_exact'])]], evidence['covariance_source']
    schema(panel, ['raw_terms', 'repeat_ids', 'raw_by_repeat', 'repeat_by_repeat', 'source'])
    source = name(panel['source'])
    raw_ids = panel['raw_terms']
    if not isinstance(raw_ids, list) or len(raw_ids) != n:
        raise ValueError('Identify each original row in the repeat covariance.')
    raw_order = []
    for term in raw_ids:
        schema(term, ['block_id', 'slot'])
        raw_order.append((name(term['block_id']), name(term['slot'])))
    repeat_ids = panel['repeat_ids']
    if not isinstance(repeat_ids, list) or len(repeat_ids) != k:
        raise ValueError('Identify each repeated measurement column once.')
    repeat_order = [name(x) for x in repeat_ids]
    wanted = [row['measurement_id'] for _, row in repeats]
    if set(raw_order) != set(keys) or set(repeat_order) != set(wanted):
        raise ValueError('Repeat covariance IDs must identify exactly the original terms and verified repeats in this contrast.')
    raw_repeat = _matrix(panel['raw_by_repeat'], n, k)
    repeat_repeat = _matrix(panel['repeat_by_repeat'], k, k)
    ri = [raw_order.index(key) for key in keys]
    ci = [repeat_order.index(key) for key in wanted]
    cross = [[raw_repeat[i][j] for j in ci] for i in ri]
    other = [[repeat_repeat[i][j] for j in ci] for i in ci]
    if any(other[i][j] != other[j][i] for i in range(k) for j in range(i)):
        raise ValueError('The repeat measurement-error covariance must be symmetric.')
    for j, (i, row) in enumerate(repeats):
        if row['method'] == 'combine_repeat':
            evidence = row['verification_detail']
            if (cross[i][j] != Fraction(evidence['raw_repeat_covariance_exact'])
                    or other[j][j] != Fraction(evidence['repeat_variance_exact'])):
                raise ValueError('The joint repeat covariance disagrees with the evidence used to combine this measurement.')
    joint = [row + cross[i] for i, row in enumerate(raw)]
    joint.extend([cross[i][j] for i in range(n)] + other[j] for j in range(k))
    _exact_psd(joint)
    return joint, source


def contrast(spec,by_id,seen,transfer,copies,*,original_only=False):
    schema(spec,['label','terms','raw_covariance','covariance_source','coefficients_fixed_before_review'],['raw_errors_independent_of_external_standard','repeat_error_covariance','repeat_errors_independent_of_external_standard'])
    if spec['coefficients_fixed_before_review'] is not True:
        raise ValueError('Prespecify the contrast coefficients before review.')
    label=name(spec['label']);source=name(spec['covariance_source']);terms=spec['terms']
    if not isinstance(terms,list) or not 1<=len(terms)<=32:raise ValueError('Declare 1–32 target measurements in the covariance order.')
    keys=[];w=[];units=[]
    for t in terms:
        schema(t,['block_id','slot','weight'])
        k=(name(t['block_id']),name(t['slot']));weight=exact(t['weight'])
        if k in keys or k not in by_id or not weight:raise ValueError('Use unique submitted target identities with nonzero prespecified weights.')
        keys.append(k);w.append(weight);units.append(by_id[k]['unit'])
    if len(set(units))!=1:raise ValueError('Convert values and covariance to the same documented unit first.')
    n=len(w);C=spec['raw_covariance']
    if not isinstance(C,list) or len(C)!=n or any(not isinstance(r,list) or len(r)!=n for r in C):raise ValueError('Supply a full raw measurement-error covariance matrix in the order of terms.')
    C=[[exact(v) for v in row] for row in C]
    if any(C[i][j]!=C[j][i] for i in range(n) for j in range(i)):raise ValueError('The raw covariance matrix must be symmetric.')
    _exact_psd(C)
    for i,(b,s) in enumerate(keys):
        v=seen[b][1].get(s,{}).get('measurement_variance')
        if v is not None and C[i][i]!=exact(v):raise ValueError('Raw covariance diagonal disagrees with the named original measurement error.')
    out={'label':label,'unit':units[0],'covariance_source':source,'n_terms':n,'raw_estimate_exact':None,'calibrated_estimate_exact':None,'change_exact':None,
         'raw_sampling_variance_exact':None,'calibrated_delta_variance_exact':None,'raw_calibrated_delta_covariance_exact':None,'change_delta_variance_exact':None,
         'change_delta_se':None,'method':'prespecified linear contrast; copy differences are paired to the original measurements'}
    y=[by_id[k]['observed_raw'] for k in keys]
    vals={(x['block_id'],x['slot']):x for x in copies}
    updated={k for k in keys if vals.get(k,{}).get('update_applied')}
    # External estimators may return exact derived ratios longer than the input token limit.
    def copy_value(k,original):
        if k not in updated:return None if original is None else exact(original)
        row=vals[k];value=row['verified_copy_value']
        return exact(value) if row['method']=='verified_remeasurement' else Fraction(value)
    if any(v is None for v in y):
        if not original_only and updated:
            copied=[copy_value(k,old) for k,old in zip(keys,y)]
            if all(v is not None for v in copied):
                out['calibrated_estimate_exact']=str(exactsum(coef*v for coef,v in zip(w,copied)))
        return dict(out,status='raw_measurement_missing')
    def bil(a,b):return exactsum(a[i]*C[i][j]*b[j] for i in range(n) for j in range(n))
    mu=exactsum(a*exact(b) for a,b in zip(w,y));v0=bil(w,w)
    out.update(raw_estimate_exact=str(mu),raw_sampling_variance_exact=str(v0))
    unresolved=any(vals.get(k,{}).get('method') and k not in updated for k in keys)
    if original_only or not updated:
        status='raw_only_calibration_not_resolved_for_every_term' if unresolved and not original_only else 'original_contrast_estimated'
        return dict(out,status=status,method='fixed linear contrast of original measurements; variance from their stated covariance')
    v1=exactsum(coef*copy_value(k,old) for coef,k,old in zip(w,keys,y))
    out.update(calibrated_estimate_exact=str(v1),change_exact=str(v1-mu))
    if unresolved:return dict(out,status='copy_estimated_with_unresolved_updates')
    trans={(x['block_id'],x['slot']):x for x in transfer}
    a = list(w)
    repeats = []
    repeat_weights = []
    affine = []
    for i, key in enumerate(keys):
        if key not in updated:
            continue
        row = vals[key]
        if key in trans:
            factor = trans[key]
            a[i] *= Fraction(factor['jacobian_raw'])
            affine.append((w[i], factor))
        else:
            repeat_weight = (Fraction(row['verification_detail']['repeat_weight_exact'])
                             if row['method'] == 'combine_repeat' else Fraction(1))
            a[i] *= 1 - repeat_weight
            repeats.append((i, row))
            repeat_weights.append(w[i] * repeat_weight)
    joint = C
    extra = {}
    if repeats:
        # Zero weights cancel exactly even if cross-instrument covariance is unknown.
        if any(repeat_weights) or 'repeat_error_covariance' in spec:
            joint, source = _repeat_covariance(spec, C, keys, repeats)
            if joint is None:
                return dict(out, status='copy_estimated_repeat_covariance_unspecified')
            a.extend(repeat_weights)
            extra['repeat_covariance_source'] = source
    elif 'repeat_error_covariance' in spec:
        raise ValueError('This contrast has no verified repeat for the submitted repeat covariance.')
    shared = Fraction(0)
    if affine:
        groups = {factor['calibration_group'] for _, factor in affine}
        if len(groups) != 1:
            return dict(out, status='copy_estimated_cross_standard_covariance_unspecified')
        if spec.get('raw_errors_independent_of_external_standard') is not True:
            return dict(out, status='copy_estimated_raw_standard_covariance_unspecified')
        if any(repeat_weights) and spec.get('repeat_errors_independent_of_external_standard') is not True:
            return dict(out, status='copy_estimated_repeat_standard_covariance_unspecified')
        off = exactsum(coef * Fraction(factor['jacobian_offset']) for coef, factor in affine)
        gain = exactsum(coef * Fraction(factor['jacobian_gain']) for coef, factor in affine)
        factor = affine[0][1]
        shared = (off**2 * Fraction(factor['offset_variance']) + 2*off*gain * Fraction(factor['offset_gain_covariance'])
                  + gain**2 * Fraction(factor['gain_variance']))
        extra.update(calibration_group=factor['calibration_group'], shared_variance_in_contrast_exact=str(shared))
    def joint_bilinear(left, right):
        return exactsum(b * joint[i][j] * c for i, b in enumerate(left) for j, c in enumerate(right) if b and c)
    original = w + [Fraction(0)] * (len(a) - n)
    diff = [new - old for new, old in zip(a, original)]
    cov = joint_bilinear(a, original)
    vd = joint_bilinear(diff, diff) + shared
    vc = joint_bilinear(a, a) + shared
    if vd < 0 or vc < 0 or vd != vc + v0 - 2*cov:
        raise ArithmeticError('Joint propagation failed its covariance identity.')
    return dict(out,status='paired_contrast_estimated',calibrated_delta_variance_exact=str(vc),
        raw_calibrated_delta_covariance_exact=str(cov),change_delta_variance_exact=str(vd),change_delta_se=fmt(vd,True),
        method=('fixed linear contrast with shared external calibration; corrected variances are first-order delta approximations'
                if affine else 'fixed linear contrast of original and repeated measurements with their stated joint covariance'),
        variance_propagation='first_order_delta' if affine else 'exact_fixed_linear_weights',**extra)
