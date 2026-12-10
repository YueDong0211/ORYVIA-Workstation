"""Simultaneous finite-sample intervals for raw marginal variance differences."""
import math
from decimal import Decimal, InvalidOperation, localcontext
from itertools import combinations

import numpy as np
from scipy.optimize import brentq
from scipy.special import rel_entr

FIELDS = ('marker','population','genotype_a','genotype_b','selected_a','selected_b','n_a','n_b',
          'missing_genotype_in_population','variance_a','variance_b','difference','ci_lower','ci_upper',
          'family_size','alpha','margin','status','direction','decision')


def numeric(value):
    """Keep nonzero values outside normal binary64 range in scientific decimal notation."""
    if not value:
        return 0.0
    if Decimal.from_float(np.finfo(float).tiny) <= abs(value) <= Decimal.from_float(np.finfo(float).max):
        return float(value)
    return format(value,'.16E')


def configure(options, y, populations, repeated, cluster_mode, ids):
    if not isinstance(options,dict) or set(options)-{'lower','upper','basis','genotypes','margin','alpha'}:
        raise ValueError('Invalid bounded_variance configuration.')
    lower,upper = options.get('lower'),options.get('upper')
    if any(type(x) not in (float,int) or not math.isfinite(x) for x in (lower,upper)) or not lower<upper:
        raise ValueError('Supply independent, finite and strictly ordered hard measurement limits.')
    basis=options.get('basis')
    if not isinstance(basis,str) or not basis.strip():
        raise ValueError('Document the instrument or trait definition that establishes these limits.')
    groups=options.get('genotypes')
    if not isinstance(groups,list) or len(groups)<2 or any(type(x) is not str or not x.strip() or x!=x.strip() for x in groups) or len(set(groups))!=len(groups):
        raise ValueError('List at least two distinct, ordered, prespecified genotype category names.')
    alpha=options.get('alpha',.05)
    if type(alpha) not in (float,int) or not 0<alpha<1:
        raise ValueError('The family error probability must be strictly between zero and one.')
    margin=options.get('margin')
    if margin is not None:
        try:
            if isinstance(margin,bool): raise ValueError()
            dec=Decimal(str(margin))
            if not dec.is_finite() or dec<0: raise ValueError()
            margin=str(dec)
        except (InvalidOperation,ValueError):
            raise ValueError('The optional meaningful variance difference must be finite and nonnegative.') from None
    outside=np.flatnonzero((y<lower)|(y>upper))
    if len(outside):
        i=outside[0]
        raise ValueError(f'Phenotype exceeds its declared limits: {ids[i]} · {y[i]} ∉ [{lower}, {upper}]')
    return dict(lower=lower,upper=upper,basis=basis.strip(),genotypes=groups,alpha=alpha,margin=margin,
                populations=sorted(set(map(str,populations))),independent=not repeated or cluster_mode=='one_per_cluster')


def cell_variance(values):
    """Compute the sample variance near unit scale; store original squared units exactly enough for transport."""
    if len(values)<2:
        return None
    max_abs=float(np.max(np.abs(values)))
    exp=math.frexp(max_abs)[1]
    scaled=np.ldexp(values,-exp)
    scaled-=scaled[0]
    var=float(np.var(scaled,ddof=1))
    with localcontext() as ctx:
        ctx.prec=48
        return str(Decimal.from_float(var)*(Decimal(2)**(2*exp)))


def marker_cells(marker, calls, prepared):
    _,use,_,pop,_,panel,_,_,roster,fit=prepared
    spec=fit['bounded_variance']
    calls=np.asarray(['' if s is None else s.strip() for s in calls])
    out=[]
    for p in spec['populations']:
        selected=roster&(pop==p)
        missing=int(np.sum(selected&(calls=='')))
        cells={}
        for group in spec['genotypes']:
            source=selected&(calls==group)
            present=source&use
            cells[group]=(int(np.sum(source)),int(np.sum(present)),cell_variance(panel['raw'][present]))
        out.append(dict(marker=marker,population=p,missing=missing,cells=cells))
    return out


def kl_interval(u,m,penalty):
    """Invert both Chernoff tails without clipping the observation to the population parameter space."""
    h=penalty/m
    if u==0:
        low,high=0.,-math.expm1(-h)
    elif u==1:
        low,high=math.exp(-h),1.
    else:
        def gap(t):
            return rel_entr(u,t)+rel_entr(1-u,1-t)-h
        low=brentq(gap,0.,u,xtol=1e-14)
        high=brentq(gap,u,1.,xtol=1e-14)
    return max(0.,low-2e-14),min(.5,high+2e-14)


def family_size(spec,marker_count):
    return marker_count*len(spec['populations'])*math.comb(len(spec['genotypes']),2)


def contrasts(record,spec,family):
    cells=record['cells']
    results=[]
    with localcontext() as ctx:
        ctx.prec=48
        width=Decimal.from_float(float(spec['upper']))-Decimal.from_float(float(spec['lower']))
        kernel=width*width/2
        alpha=spec['alpha']
        log_k=math.log(family)-math.log(alpha)
        margin=Decimal(spec['margin']) if spec['margin'] is not None else None
        bounds={}
        for group,(_,n,var) in cells.items():
            if var is not None and spec['independent']:
                # The empirical U/H may exceed 1/2 for small n. The kernel itself is bounded by one.
                u=min(1.,max(0.,float(Decimal(var)/kernel)))
                bounds[group]=kl_interval(u,n//2,math.log(8)+log_k)
        for a,b in combinations(spec['genotypes'],2):
            nsa,na,va=cells[a];nsb,nb,vb=cells[b]
            row=dict(marker=record['marker'],population=record['population'],genotype_a=a,genotype_b=b,
                     selected_a=nsa,selected_b=nsb,n_a=na,n_b=nb,missing_genotype_in_population=record['missing'],
                     variance_a=numeric(Decimal(va)) if va is not None else None,
                     variance_b=numeric(Decimal(vb)) if vb is not None else None,difference=None,
                     ci_lower=None,ci_upper=None,family_size=family,alpha=alpha,margin=spec['margin'],
                     status='estimated',direction=None,decision=None)
            if va is not None and vb is not None:
                delta=Decimal(vb)-Decimal(va)
                row['difference']=numeric(delta)
            if not spec['independent']:
                row['status']='repeated_clusters_require_one_per_cluster'
            elif min(na,nb)<2:
                row['status']='fewer_than_two_complete_independent_readings'
            else:
                alo,ahi=bounds[a];blo,bhi=bounds[b]
                radius=kernel*Decimal.from_float(math.sqrt(.5*(math.log(4)+log_k)*(1/(na//2)+1/(nb//2))))
                lo=max(-kernel/2,delta-radius,kernel*Decimal.from_float(blo-ahi))
                hi=min(kernel/2,delta+radius,kernel*Decimal.from_float(bhi-alo))
                if alo>ahi or blo>bhi or lo>hi:
                    row['status']='empty_confidence_region'
                else:
                    row.update(ci_lower=numeric(lo),ci_upper=numeric(hi),
                               direction='positive' if lo>0 else 'negative' if hi<0 else 'unresolved')
                    row['decision']='margin_not_specified' if margin is None else (
                        'positive_beyond_margin' if lo>margin else 'negative_beyond_margin' if hi< -margin else
                        'within_margin' if lo>=-margin and hi<=margin else 'unresolved')
            results.append(row)
    return results

