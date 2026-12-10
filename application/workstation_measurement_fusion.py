"""Optional second measurement of one continuous quantity; no change to the source record."""
from decimal import Decimal,localcontext
from fractions import Fraction
from regional_signal_contrasts import rat,bounded,fmt

REF='https://doi.org/10.1016/0168-9002(88)90018-6'
def combine_repeat(record):
    """Only for unbiased technical readings of the same continuous quantity."""
    keys={'original','repeat','original_se','repeat_se','error_covariance','effect_unit',
          'original_source','repeat_source','same_quantity_confirmed','both_verified_unbiased',
          'covariance_source','weight_rule'}
    if not isinstance(record,dict) or set(record)!=keys:raise ValueError('Missing or unknown fields for repeat-measurement fusion.')
    if record['same_quantity_confirmed'] is not True or record['both_verified_unbiased'] is not True:
        raise ValueError('Only combine two checked unbiased measurements of the same continuous quantity.')
    for f in ('effect_unit','original_source','repeat_source','covariance_source'):
        if not isinstance(record[f],str) or not record[f].strip() or len(record[f])>500:raise ValueError('State '+f)
    if record['original_source'].strip().casefold()==record['repeat_source'].strip().casefold():raise ValueError('Identify distinct measurement sources; a copy is not a repeat.')
    rule=record['weight_rule']
    if rule not in ('unconstrained_blue','convex_minimum_variance'):raise ValueError('Choose a repeat weight rule.')
    x,y,s,t,c=[rat(record[k]) for k in ('original','repeat','original_se','repeat_se','error_covariance')]
    if min(s,t)<0 or c*c>s*s*t*t:raise ValueError('The stated standard errors and error covariance must define a positive semidefinite matrix.')
    a,b=s*s,t*t;D=a+b-2*c
    if not D:
        if x!=y:raise ValueError('The two measurements disagree despite zero stated variance for their difference; check the calibration.')
        w=Fraction(0);dis=None;status='redundant_measurement_no_variance_gain'
    else:
        w=(a-c)/D
        if rule=='convex_minimum_variance':w=min(Fraction(1),max(Fraction(0),w))
        dis=bounded((x-y)**2/D);status='two_verified_measurements'
    val=bounded(x+w*(y-x));var=bounded((1-w)**2*a+2*w*(1-w)*c+w*w*b)
    return dict(derived_value_exact=str(val),derived_variance_exact=str(var),derived_value=fmt(val),
        derived_se=fmt(var,True),original_weight_exact=str(1-w),repeat_weight_exact=str(w),
        standardized_difference_squared_exact=None if dis is None else str(dis),status=status,
        effect_unit=record['effect_unit'],variance_unit='('+record['effect_unit']+')²',
        original_variance_exact=str(a),repeat_variance_exact=str(b),raw_repeat_covariance_exact=str(c),
        covariance_source=record['covariance_source'],weight_rule=rule,extrapolating_weights=not 0<=w<=1,source=REF)


def invert_affine(record):
    """Invert a predeclared external calibration with a known joint Gaussian error covariance.
    Raw measurement is independent of the external calibration coefficients.
    Both original and calibrated values must share the declared physical unit.
    """
    from scipy.special import erfinv, ndtri_exp
    import math
    keys={'original','original_se','effect_unit','calibration_source','independent_standard_confirmed',
          'known_gaussian_covariance_confirmed','offset','gain','offset_se','gain_se','offset_gain_covariance','alpha'}
    if not isinstance(record,dict) or set(record)!=keys or record['independent_standard_confirmed'] is not True or record['known_gaussian_covariance_confirmed'] is not True:
        raise ValueError('External standards independent of this measurement and a known joint Gaussian covariance are required.')
    if any(not isinstance(record[k],str) or not record[k].strip() or len(record[k])>500 for k in ('effect_unit','calibration_source')):
        raise ValueError('State the common physical unit and independent calibration source.')
    raw,sy,b,g,sb,sg,c,alpha=(rat(record[k]) for k in ('original','original_se','offset','gain','offset_se','gain_se','offset_gain_covariance','alpha'))
    if min(sy,sb,sg)<0 or c*c>(sb*sg)**2 or not 0<alpha<1:
        raise ValueError('Check calibration covariance, nonnegative SEs and two-sided alpha.')
    with localcontext() as ctx:
        ctx.prec=70
        dec=lambda x:Decimal(x.numerator)/Decimal(x.denominator)
        # Close to alpha=1, adding log(alpha) to -log(2) can erase
        # the entire confidence mass. Form 1-alpha as a rational first.
        z=(math.sqrt(2)*erfinv(float(1-alpha)) if alpha>Fraction(1,2)
           else -ndtri_exp(float(dec(alpha).ln())-math.log(2)))
        q=Fraction(str(z))**2
        n=raw-b;vn=sy*sy+sb*sb;vg=sg*sg;cov=-c
        A=g*g-q*vg;B=-2*(n*g-q*cov);C=n*n-q*vn
        out=dict(status='gain_not_resolved',derived_value_exact=None,derived_variance_exact=None,derived_se=None,
            confidence_set=None,interval_segments=[],effect_unit=record['effect_unit'],alpha=str(alpha),
            variance_kind='first_order_delta_approximation_not_Fieller_variance',
            reference='https://doi.org/10.1111/j.2517-6161.1954.tb00159.x')
        # Each segment is a closed interval, null endpoint means unbounded.
        def s(x):return format(x,'.25E')
        if not A:
            if not B:out.update(confidence_set='all_real' if C<=0 else 'empty',interval_segments=[[None,None]] if C<=0 else [])
            else:
                k=s(dec(-C/B));out.update(confidence_set='half_line',interval_segments=[[None,k]] if B>0 else [[k,None]])
            return out
        disc=B*B-4*A*C
        if disc<0:
            out.update(confidence_set='all_real' if A<0 else 'empty',interval_segments=[[None,None]] if A<0 else [])
            return out
        if not disc:
            r1=r2=dec(-B/(2*A))
        else:
            root=dec(disc).sqrt();p=-(dec(B)+(root if B>=0 else -root))/2;r1,r2=sorted([p/dec(A),dec(C)/p])
        if A<0:
            out.update(confidence_set='all_real' if not disc else 'two_rays',interval_segments=[[None,None]] if not disc else [[None,s(r1)],[s(r2),None]])
            return out
        val=bounded(n/g);var=bounded((vn+val*val*vg-2*val*cov)/(g*g))
        out['delta_transfer']={'source':record['calibration_source'],'unit':record['effect_unit'],
            'offset':str(b),'gain':str(g),'offset_variance':str(sb**2),'gain_variance':str(sg**2),'offset_gain_covariance':str(c),
            'jacobian_raw':str(1/g),'jacobian_offset':str(-1/g),'jacobian_gain':str(-val/g),
            'raw_variance_component':str(sy**2/g**2),'shared_variance_component':str(var-sy**2/g**2)}
        out.update(status='external_calibration',derived_value_exact=str(val),derived_variance_exact=str(var),derived_value=fmt(val),derived_se=fmt(var,True),confidence_set='bounded',interval_segments=[[s(r1),s(r2)]])
        return out
