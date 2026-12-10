"""Reduce exact rational radian inputs modulo 2π before passing them to binary64."""
from decimal import Decimal, localcontext
from functools import lru_cache
from fractions import Fraction


@lru_cache(maxsize=64)
def fixed_turn(n):
    # Chudnovsky series for pi, roughly 14 decimal places per term.
    with localcontext() as ctx:
        ctx.prec=n+22
        s=Decimal(13591409);M=1;K=6;L=13591409;X=1
        for i in range(1,(n+28)//14+2):
            M=M*(K**3-16*K)//(i**3);L+=545140134;X*=-262537412640768000
            s+=Decimal(M*L)/Decimal(X);K+=12
        base=10**n
        return base,int(2*Decimal(426880)*Decimal(10005).sqrt()*base/s)


def periodic_radian(q):
    q=Fraction(q)
    if abs(q)<=3:
        x=float(q)
        if q and x==0:raise ValueError("Nonzero radian angle below floating point resolution.")
        return x
    # For large origins it is the number of full turns, not the number of
    # fractional digits in a float64, that drives argument reduction error.
    nd=max(0,(abs(q.numerator).bit_length()-q.denominator.bit_length()+1)*30103//100000+2)
    def reduce(places):
        scale,period=fixed_turn(((places+31)//32)*32);den=q.denominator
        t=(q.numerator*scale)%(den*period)
        if 2*t>den*period:t-=den*period
        return Fraction(t,den*scale)
    r=reduce(nd+40)
    if abs(r)<Fraction(1,10**24):
        # Preserve signed near-cancellation around an integer number of turns
        # down to the smallest representable binary64 result.
        r=reduce(nd+365)
    x=float(r)
    if r and x==0:raise ValueError("Nonzero phase remainder below floating point resolution.")
    return x
