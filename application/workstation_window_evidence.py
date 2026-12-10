"""Holm inference for a fixed family of contrasts with known Gaussian errors."""
from decimal import Decimal,localcontext
from scipy.special import log_ndtr
import math

D=Decimal
def family(raw, design, mode):
    if mode!='measurement' or not isinstance(design,dict) or set(design)!={'error_model','windows_fixed_before_scores','missingness_independent_of_errors'} or design['error_model']!='gaussian_known_covariance' or design['windows_fixed_before_scores'] is not True or design['missingness_independent_of_errors'] is not True:
        raise ValueError('Window-family inference requires measurement mode, a known Gaussian sampling covariance, prespecified windows and noninformative availability.')
    rows=[]; valid=[]; m=len(raw)
    with localcontext() as ctx:
        ctx.prec=60
        ln10=D(10).ln();ln2=D(2).ln()
        for label,delta,var in raw:
            row={'window':label,'family_size':m,'log10_p_two_sided':None,'log10_p_holm':None}
            rows.append(row)
            if var is None or var==0:
                row['status']='missing_input' if var is None else 'no_sampling_variation'
                continue
            # Conversion only after exact formation of the contrast/variance.
            def v(x):return D(x.numerator)/D(x.denominator)
            z=abs(v(delta))/v(var).sqrt()
            if z==0:lp=D(0)
            elif z<=16:
                lp=min(D(0),D(str(float(log_ndtr(-float(z)))+math.log(2))))
            else:
                # Normal Mills upper bound keeps the tail nonzero even if a
                # probability cannot be represented in decimal/float exponent range.
                lp=-z*z/2-z.ln()+D('0.5')*(ln2-D('3.14159265358979323846264338327950288419716939937510').ln())
            row.update(status='estimated',tail_evaluation='mills_upper_bound' if z>16 else 'normal_log_tail',log10_p_two_sided=format(lp/ln10,'.16E'))
            valid.append((lp,row))
        high=None
        for j,(lp,row) in enumerate(sorted(valid,key=lambda t:t[0])):
            bound=min(D(0),lp+D(m-j).ln())
            high=bound if high is None else max(high,bound)
            row['log10_p_holm']=format(high/ln10,'.16E')
    return rows

