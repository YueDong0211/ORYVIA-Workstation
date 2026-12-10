"""Prespecified region search with joint flips of independent ancestral units."""
from bisect import bisect_left
from fractions import Fraction
from math import sqrt

import numpy as np


def _row_maxima(numerators, denominators):
    """Return each draw's maximum squared score exactly, even at an IEEE tie.

    All numerator and denominator inputs here are integers <= 500,000**2,
    exactly representable as binary64. Correctly rounded division preserves
    their order unless two rational values round to the same floating number.
    """
    q = numerators / denominators
    idx = q.argmax(axis=1)
    max_den = int(denominators.max())
    for i, best in enumerate(idx):
        num = int(numerators[i, best])
        den = int(denominators[best])
        val = q[i, best]
        # Different rationals with denominators <= D differ by at least 1/D².
        if val and np.spacing(val) * max_den**2 >= 1.0:
            ties = np.flatnonzero(q[i] == val)
            # For a fixed denominator, different numerators cannot round to
            # the same quotient at this input scale. Test one per denominator.
            if len(ties)>1:
                _, first = np.unique(denominators[ties], return_index=True)
                for j in ties[first]:
                    candidate, divisor = int(numerators[i, j]), int(denominators[j])
                    if candidate * den > num * divisor:
                        num, den = candidate, divisor
        yield Fraction(num, den)


def scan(blocks, design):
    required={"chromosomes","widths","flip_units","order_source","exchangeability_source","design_fixed_before_scoring"}
    if not isinstance(design,dict) or set(design)-required-{"seed","draws"} or not required<=set(design):
        raise ValueError("Supply chromosomes, widths, flip_units and their design provenance.")
    if design["design_fixed_before_scoring"] is not True or any(not isinstance(design[k],str) or not design[k].strip() for k in ("order_source","exchangeability_source")):
        raise ValueError("Supply a prespecified order and justification for flipping the declared units.")
    chrom=design["chromosomes"]; units=design["flip_units"]; widths=design["widths"]
    def label(z): return isinstance(z,str) and bool(z) and z==z.strip()
    if not isinstance(chrom,dict) or not chrom or not all(label(k) and isinstance(v,list) and v and all(map(label,v)) for k,v in chrom.items()):
        raise ValueError("Supply a nonempty list of named, ordered blocks per chromosome; identifiers must not have leading/trailing whitespace.")
    names=[b for v in chrom.values() for b in v]; lookup={b["block"]:b for b in blocks}
    if len(names)!=len(set(names)) or set(names)!=set(lookup) or len(lookup)!=len(blocks) or len(names)>256:
        raise ValueError("Supply every block exactly once, using at most 256 blocks per regional scan.")
    if not isinstance(units,dict) or set(units)!=set(names) or not all(map(label,units.values())):
        raise ValueError("Give exactly one independent flip unit for each block (without surrounding spaces). Linked blocks may share a unit.")
    longest=max(map(len,chrom.values()))
    if not isinstance(widths,list) or not 1<=len(widths)<=longest or any(type(w)!=int or not 1<=w<=longest for w in widths) or len(set(widths))!=len(widths):
        raise ValueError("Declare distinct positive widths in block counts, each fitting at least one chromosome.")
    labels=sorted(set(units.values())); ix={u:i for i,u in enumerate(labels)}
    seed=design.get("seed",104729); draws=design.get("draws",4095)
    if type(seed)!=int or not 0<=seed<=2**32-1 or type(draws)!=int or not 127<=draws<=65535:
        raise ValueError("Supply an integer seed and 127 to 65535 random draws.")
    exact=len(labels)<=12
    reps=2**len(labels) if exact else draws
    nw=sum(max(0,len(v)-w+1) for v in chrom.values() for w in widths)
    if reps*nw>20_000_000 or nw>4096:
        raise ValueError("Regional scan exceeds 4096 windows or 20 million draw-window comparisons; predeclare fewer widths or draws. Separate scans do not jointly correct a family.")
    data=[lookup[b] for b in names]
    if sum(z["denominator"] for z in data)>500_000:
        raise ValueError("Limit the regional panel to 500,000 ancestral loci.")
    delta=np.asarray([z["left_only"]-z["right_only"] for z in data],dtype=np.int64)
    unit_codes=np.asarray([ix[units[b]] for b in names],dtype=np.intp)
    def prefix(x):
        return np.concatenate(([0],np.cumsum(x,dtype=np.int64)))
    totals=prefix([z["denominator"] for z in data]); pairs=prefix([z["n_paired"] for z in data])
    lo=prefix([z["full_panel_bound_numerators"][0] for z in data]); hi=prefix([z["full_panel_bound_numerators"][1] for z in data])
    unit_cumulative=np.zeros((len(names)+1,len(labels)),dtype=np.int64)
    unit_cumulative[np.arange(1,len(names)+1),unit_codes]=delta
    np.cumsum(unit_cumulative,axis=0,out=unit_cumulative)
    rows=[];active=[];offset=0
    for ch,bseq in chrom.items():
        for width in sorted(widths):
            for j in range(len(bseq)-width+1):
                a=offset+j; b=a+width
                n=int(pairs[b]-pairs[a]); total=int(totals[b]-totals[a])
                d=unit_cumulative[b]-unit_cumulative[a]; obs=int(d.sum())
                row=dict(chromosome=ch,first_block=names[a],last_block=names[b-1],width_blocks=width,n_paired=n,
                    paired_difference=obs/n if n else None,full_lower=int(lo[b]-lo[a])/total,full_upper=int(hi[b]-hi[a])/total,maxT_p=None,score=None,
                    score_squared_numerator=None,score_squared_denominator=None)
                if n:
                    # Conditional sign-invariant norm, not an estimated standard error.
                    divisor=max(1,int(d@d)); observed=Fraction(obs**2,divisor)
                    active.append((len(rows),a,b,divisor,observed))
                    row["score"]=sqrt(float(observed))
                    row["score_squared_numerator"]=observed.numerator
                    row["score_squared_denominator"]=observed.denominator
                rows.append(row)
        offset+=len(bseq)
    if active:
        starts=np.asarray([v[1] for v in active]); stops=np.asarray([v[2] for v in active])
        divisors=np.asarray([v[3] for v in active],dtype=np.int64)
        rng=np.random.default_rng(seed) if not exact else None; maxima=[]
        for j in range(0,reps,128):
            n=min(128,reps-j)
            signs=(1-2*((np.arange(j,j+n)[:,None]>>np.arange(len(labels)))&1) if exact else 1-2*rng.integers(0,2,(n,len(labels))))
            signed=signs[:,unit_codes]*delta
            sums=np.empty((n,len(names)+1),dtype=np.int64)
            sums[:,0]=0; np.cumsum(signed,axis=1,out=sums[:,1:])
            window_sums=sums[:,stops]-sums[:,starts]
            maxima.extend(_row_maxima(window_sums**2,divisors))
        maxima.sort(); pseudo=0 if exact else 1
        for i,_,_,_,observed in active:
            count=reps-bisect_left(maxima,observed)
            rows[i]["maxT_p"]=(pseudo+count)/(reps+pseudo)
    return rows,dict(scan_windows=nw,estimable_windows=len(active),flip_units=len(labels),draws_used=reps if active else 0,
        calibration="exact" if exact else "Monte Carlo +1",seed=None if exact else seed,
        order_source=design["order_source"],exchangeability_source=design["exchangeability_source"],
        null="Joint sign symmetry of prespecified independent units, conditional on callability and block scores; complete-null search calibration. Not a test of adaptation.")
