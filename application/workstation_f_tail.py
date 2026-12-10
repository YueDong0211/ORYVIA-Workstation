"""Finite F survival probabilities beyond binary64, with a numeric log for ranking."""
import math
import sys
from decimal import Decimal, localcontext

from scipy.special import betaln


def _log1pexp(x):
    return max(x,0.) + math.log1p(math.exp(-abs(x)))


def _log_fraction(a,b,x):
    """Incomplete beta continued fraction for its lower tail (DLMF 8.17.22)."""
    tiny=sys.float_info.min/sys.float_info.epsilon
    def safe(v):
        return v if abs(v)>=tiny else math.copysign(tiny,v)
    c=1.
    d=1./safe(1.-(a+b)*x/(a+1.))
    fraction=d
    for m in range(1,10001):
        k=2*m
        for step in (m*(b-m)*x/((a+k-1)*(a+k)),
                     -(a+m)*(a+b+m)*x/((a+k)*(a+k+1))):
            d=1./safe(1.+step*d); c=safe(1.+step/c)
            change=d*c
            fraction*=change
        if abs(change-1.)<4*sys.float_info.epsilon and fraction>0:
            return math.log(fraction)
    raise ArithmeticError("The incomplete-beta tail failed to converge.")


def log_survival(statistic,df1,df2,p):
    """Use ordinary SciPy survival results until their relative precision degrades."""
    if p >= sys.float_info.min:
        return math.log(p)
    if not math.isfinite(statistic) or statistic <= 0 or min(df1,df2)<=0:
        raise ValueError("A positive finite F statistic and positive degrees of freedom are required.")
    a=df2/2.; b=df1/2.
    logratio=math.log(statistic)+math.log(df1)-math.log(df2)
    logx=-_log1pexp(logratio)
    logy=-_log1pexp(-logratio)
    return math.fsum((a*logx,b*logy,-float(betaln(a,b)),-math.log(a),
                      _log_fraction(a,b,math.exp(logx))))


def probability(logp):
    """Keep ordinary values numeric; return decimal scientific notation below binary64."""
    if logp>=math.log(math.ulp(0.)):
        return math.exp(logp)
    with localcontext() as ctx:
        ctx.prec=36
        value=Decimal.from_float(logp); ln10=Decimal(10).ln()
        exp10=math.floor(value/ln10)
        mantissa=(value-Decimal(exp10)*ln10).exp()
        return f"{mantissa:.12f}e{exp10}"


def store_f(row,key,p,stat,df1,df2):
    logp=log_survival(stat,df1,df2,p)
    row[key]=p if p>=sys.float_info.min else probability(logp)
    row["log_"+key]=logp


def both_bonferroni(row,count):
    if "log_both_scales_p" not in row:
        return
    logq=min(0.,row["log_both_scales_p"]+math.log(count))
    row["log_both_scales_p_bonferroni"]=logq
    p=row["both_scales_p"]
    row["both_scales_p_bonferroni"]=min(1.,count*p) if isinstance(p,float) and p>=sys.float_info.min else probability(logq)
