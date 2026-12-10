"""Design-restricted randomization reference for the common-composition distribution distance."""
import math
from collections import Counter,defaultdict

import numpy as np
from scipy import stats

COMPONENTS=('w2_squared','location_squared','scale_squared','shape_squared')

def run_reference(payload,settings,options,result):
    from workstation_population_bias import distribution_components
    if not isinstance(options,dict) or set(options)-{'draws','seed','exchangeability'}:raise ValueError("Unknown distribution reference options.")
    if options.get('exchangeability')!='whole_clusters_within_design':
        raise ValueError("Confirm that cluster labels are exchangeable within the same sampling design.")
    draws=options.get('draws',999);seed=options.get('seed',0)
    if type(draws)is not int or not 19<=draws<=9999 or type(seed)is not int or not 0<=seed<2**63:
        raise ValueError("Use 19–9999 draws and a nonnegative integer seed below 2^63.")
    report={'status':'descriptive_only','draws_requested':draws,'seed':seed,'level':'whole clusters with identical per-stratum sample counts'}
    result['summary']['distribution_null']=report
    if result['summary'].get('standardized') is None:report['reason']='no_common_target';return
    if settings.get('covariate_target') or any(row.get('covariates') for row in payload['rows']):
        report['reason']='continuous_covariate_exchangeability_not_established';return
    rows=[r for r in payload['rows'] if r.get('y') is not None and r.get('stratum') is not None]
    if not rows:report['reason']='no_complete_strata';return
    groups=payload['groups']
    weights={r['stratum']:r['target_weight'] for r in result['tables']['stratum_means'] if r['target_weight']>0}
    # Include zero-weight strata in design signatures to preserve the sample allocation.
    bycluster=defaultdict(list)
    for r in rows:bycluster[r.get('cluster',r['id'])].append(r)
    clu=list(bycluster);labels=np.empty(len(clu),int);blocks=defaultdict(list)
    for i,k in enumerate(clu):
        cell=bycluster[k];arms={r['group'] for r in cell}
        if len(arms)!=1:report['reason']='crossover_or_paired_assignment_requires_its_randomization_design';return
        labels[i]=groups.index(arms.pop())
        signature=tuple(sorted(Counter(r['stratum'] for r in cell).items()));blocks[signature].append(i)
    moving=[np.array(indices) for indices in blocks.values() if len(set(labels[indices]))==2]
    if not moving:report['reason']='no_exchangeable_clusters_in_opposing_groups';return
    names={k:i for i,k in enumerate(clu)}
    keep=[r for r in rows if r['stratum'] in weights];values=np.array([r['y'] for r in keep],float)
    cluster=np.array([names[r.get('cluster',r['id'])] for r in keep])
    strata=np.array([r['stratum'] for r in keep]);w=np.zeros((2,len(keep)))
    for z in (0,1):
        for st,weight in weights.items():
            sel=strata==st
            n=int(np.sum(sel&(labels[cluster]==z)))
            if n==0:report['reason']='zero_support_for_target';return
            w[z,sel]=weight/n
    def measure(labels):
        group=labels[cluster];a=group==0;b=~a
        val=distribution_components(values[a],w[0,a],values[b],w[1,b])
        return np.array([val[c] for c in COMPONENTS],float)
    observed=measure(labels);rng=np.random.default_rng(seed);hits=np.zeros(len(observed),int);null=np.zeros((draws,len(observed)))
    for j in range(draws):
        chosen=labels.copy()
        for block in moving:chosen[block]=rng.permutation(labels[block])
        now=measure(chosen);null[j]=now
        # Include machine-level ties. Scale with each physical distance itself.
        hits+=((now>=observed)|np.isclose(now,observed,rtol=2e-12,atol=0.))
    p=(1+hits)/(draws+1);order=np.argsort(p,kind='stable')
    holm=np.empty(len(p));holm[order]=np.minimum(1,np.maximum.accumulate(p[order]*(len(p)-np.arange(len(p)))))
    out=[]
    for j,metric in enumerate(COMPONENTS):
        h=int(hits[j]);lo=0. if h==0 else float(stats.beta.ppf(.025,h,draws-h+1));hi=1. if h==draws else float(stats.beta.ppf(.975,h+1,draws-h))
        out.append(dict(component=metric,observed=float(observed[j]),permuted_median=float(np.median(null[:,j])),
                        permuted_q95=float(np.quantile(null[:,j],.95)),exceedances=h,p=float(p[j]),holm_p=float(holm[j]),
                        mc_tail_ci_low=lo,mc_tail_ci_high=hi))
    report.update(status='estimated',clusters=len(clu),movable_clusters=sum(map(len,moving)),exchangeability_blocks=len(moving),
                  draws=draws,minimum_p=1/(draws+1),family_size=len(COMPONENTS))
    result['tables']['distribution_sampling_reference']=out

