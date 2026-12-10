"""Regional one-signal Bayesian sensitivity analysis for external signed LD.

Workstation extension. The statistical experiment is z|h,j ~ N(R[:,j] h, R+vI).
The prior has a null state and, conditional on a signal, one variant with
h ~ N(0,W_j) on its (dimensionless) score scale. This is a sensitivity model,
not an implementation of RSparsePro or SuSiE-RSS. Do not pool its scenarios.
"""
from __future__ import annotations

import hashlib
import math
import re
from fractions import Fraction
from workstation_resolution_diagnostics import power_design, geometry
from workstation_reference_envelope import credible

import numpy as np
from scipy.special import logsumexp

METHOD_ID = 'regional_ld_sensitivity'
REFERENCES = [
    'https://doi.org/10.1038/s41588-026-02780-y',
    'https://github.com/zhwm/RSparsePro_LD',
    'https://doi.org/10.1371/journal.pgen.1010299',
    'https://doi.org/10.1111/rssb.12388',
    'https://doi.org/10.1097/EDE.0b013e3181d61eeb',
]
FORMULAS = [
    r'z\mid H_0\sim N(0,S),\quad S=R+vI,\quad z\mid j,h\sim N(R_{:j}h,S),\quad h\sim N(0,W_j)',
    r'c_j=r_j^TS^+r_j,\quad t_j=r_j^TS^+z,\quad \log BF_j=-\tfrac12\log(1+W_jc_j)+\tfrac12 t_j^2W_j/(1+W_jc_j)',
    r'P_0\propto\pi_0,\quad P_j\propto(1-\pi_0)\pi_j BF_j',
    r'\ell(v)=-\tfrac12\sum_b\sum_{k:\lambda_{bk}>\tau_b}[\log(2\pi(\lambda_{bk}+v))+(q_{bk}^Tz_b)^2/(\lambda_{bk}+v)],\quad \widehat{v}\in\arg\max_{v\in\mathcal{V}}\ell(v)',
]


def _scalar(item, name):
    if isinstance(item, bool) or not isinstance(item, (str, int, float)):
        raise ValueError(f'{name}: expected a finite real number; missing is not zero')
    if isinstance(item,str):
        # Disallow unbounded decimal exponents before Fraction creates a huge
        # numerator; decimals representable as float64 need at most ~324.
        token=item.strip()
        numeric=r'[+-]?(?:[0-9]+/[0-9]+|(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?)'
        if len(token)>128 or re.fullmatch(numeric,token) is None:
            raise ValueError(f'{name}: use a real decimal, scientific notation or integer fraction')
        exp=re.search(r'[eE]([+-]?[0-9]+)$',token)
        if exp and abs(int(exp.group(1)))>512:
            raise ValueError(f'{name}: numeric token exceeds supported precision or exponent range')
    try:
        exact = Fraction(item) if isinstance(item, str) else item
        value = float(exact)
        if not math.isfinite(value) or (value == 0 and exact != 0):
            raise ValueError
    except (ArithmeticError, ValueError):
        raise ValueError(f'{name}: value is missing, nonfinite, or outside floating-point range') from None
    return value


def _labels(items, name, *, distinct=False):
    if not isinstance(items, list) or not items or any(
        not isinstance(v, str) or not v.strip() or v != v.strip() for v in items
    ) or (distinct and len(set(items)) != len(items)):
        raise ValueError(f'{name}: expected nonempty labels without surrounding whitespace; variant IDs must be unique')
    return items


def _vector(items, n, name):
    if not isinstance(items, list) or len(items) != n:
        raise ValueError(f'{name}: expected one entry per variant')
    return np.array([_scalar(v, name) for v in items])


def example():
    """Small synthetic summary with an exact LD allele swap at the second SNP."""
    return {
        'payload': {'region_id':'example_chr1','summary_source':'synthetic scores',
          'ld_source':'synthetic external panel','assembly':'synthetic_v1','ld_assembly':'synthetic_v1',
          'same_forward_strand_confirmed':True,'ld_measure':'signed_r',
          'variant_ids':['v1','v2','v3'],'ld_variant_ids':['v1','v2','v3'],
          'effect_alleles':['A','G','T'],'other_alleles':['G','T','C'],
          'ld_effect_alleles':['A','T','T'],'ld_other_alleles':['G','G','C'],
          'z_scores':[5.2,4.4,0.3], 'ld_correlation':[[1,-.84,0],[-.84,1,0],[0,0,1]]},
        'config':{'noise_variances':[0,.25,1], 'prior_score_sd':3,
           'prior_null_probability':.5,'credible_mass':.95,
           'prior_source':'illustrative scenario, not an estimated crop prior'},
    }


def _region(payload):
    base=set(example()['payload'])
    if not isinstance(payload,dict) or set(payload)!=base:
        raise ValueError(f'Regional summary and signed LD fields required: {sorted(base)}')
    for k in ('region_id','assembly','ld_assembly','summary_source','ld_source'):
        if not isinstance(payload[k], str) or not payload[k].strip():
            raise ValueError(f'{k} must identify the data used')
    if payload['assembly'] != payload['ld_assembly']:
        raise ValueError('GWAS and LD assemblies must match before comparison')
    if payload['ld_measure'] != 'signed_r' or payload['same_forward_strand_confirmed'] is not True:
        raise ValueError('Use signed correlations (not r-squared) and confirm the same genomic strand')
    ids=_labels(payload['variant_ids'],'variant_ids',distinct=True)
    ld_ids=_labels(payload['ld_variant_ids'],'ld_variant_ids',distinct=True)
    p=len(ids)
    if p>512:
        raise ValueError('This dense regional eigendecomposition accepts at most 512 variants per prespecified region; no variants were dropped')
    if set(ld_ids)!=set(ids):
        raise ValueError('Provide the same regional variant set; unmatched variants cannot be silently omitted')
    for k in ('effect_alleles','other_alleles','ld_effect_alleles','ld_other_alleles'):
        if len(_labels(payload[k],k))!=p:
            raise ValueError(f'{k} length differs from variant IDs')
    lookup={v:j for j,v in enumerate(ld_ids)}
    order=[lookup[v] for v in ids]
    signs=[]
    for i,j in enumerate(order):
        pair=(payload['effect_alleles'][i],payload['other_alleles'][i])
        ref=(payload['ld_effect_alleles'][j],payload['ld_other_alleles'][j])
        if pair[0]==pair[1] or pair not in (ref,ref[::-1]):
            raise ValueError(f'Unresolved allele pair at {ids[i]}; use normalized, biallelic, forward-strand alleles')
        signs.append(1 if pair==ref else -1)
    raw=payload['ld_correlation']
    if not isinstance(raw,list) or len(raw)!=p:
        raise ValueError('ld_correlation must be square')
    R=np.array([_vector(row,p,'ld_correlation') for row in raw])[np.ix_(order,order)]
    if np.max(np.abs(R))>1+1e-10 or np.max(np.abs(np.diag(R)-1))>1e-10 or np.max(np.abs(R-R.T))>1e-10:
        raise ValueError('LD must be a symmetric correlation matrix with diagonal one')
    R=((R+R.T)/2)*np.outer(signs,signs)
    ev,Q=np.linalg.eigh(R)
    tol=64*np.finfo(float).eps*p*max(1.,float(ev[-1]))
    if ev[0] < -tol:
        raise ValueError('LD is not positive semidefinite; recheck the panel or estimator')
    eig=np.where(ev>tol,ev,0)
    z=_vector(payload['z_scores'],p,'z_scores')
    # Prevent finite inputs from overflowing quadratic forms or silently losing
    # floating-point resolution in the reported log evidence.
    if np.max(np.abs(z))>1e6:
        raise ValueError('Absolute z exceeds the supported numerical range; check that scores, not betas or decimal p-values, were supplied')
    return ids,p,R,eig,Q,z,tol,order,signs

def _coordinate_quality(region, meta, order, signs, freq_limit):
    keys={'contig','start_bp','end_bp','positions_bp','effect_allele_frequencies',
          'ld_effect_allele_frequencies'}
    if not isinstance(meta,dict) or set(meta)!=keys:
        raise ValueError(f'coordinates: provide exactly {sorted(keys)} (1-based inclusive)')
    def bp(x):
        if type(x) is not int or not 1<=x<=2**53-1:
            raise ValueError('Use positive exact integer base-pair coordinates up to 2^53-1')
        return x
    name=meta['contig']
    if not isinstance(name,str) or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]{0,80}',name):
        raise ValueError('Use a canonical contig ID from the same assembly dictionary')
    contig=re.sub('^CHR','',name.upper())
    if contig.isdecimal(): contig=str(int(contig))
    if contig in ('M','MT'):contig='MT'
    if not contig:raise ValueError('Missing contig identifier')
    start,end=bp(meta['start_bp']),bp(meta['end_bp'])
    p=len(order); pos=meta['positions_bp']
    if not isinstance(pos,list) or len(pos)!=p or any(not start<=bp(x)<=end for x in pos):
        raise ValueError('Every variant coordinate must lie inside its declared closed interval')
    if len({(v,tuple(sorted(pair))) for v,pair in zip(pos,zip(region['effect_alleles'],region['other_alleles']))})!=p:
        raise ValueError('Duplicated genomic variant under different IDs')
    f=_vector(meta['effect_allele_frequencies'],p,'effect_allele_frequencies')
    g=_vector(meta['ld_effect_allele_frequencies'],p,'ld_effect_allele_frequencies')[order]
    if np.any((f<=0)|(f>=1)|(g<=0)|(g>=1)):
        raise ValueError('Only polymorphic biallelic variants with measured frequencies in (0,1) are supported')
    delta=float(np.max(np.abs(f-np.where(np.asarray(signs)>0,g,1-g))))
    if freq_limit is not None and delta>freq_limit+8*np.finfo(float).eps:
        raise ValueError(f'Allele frequencies for {region["region_id"]} exceed the prespecified harmonization threshold after orientation')
    return (contig,start,end),delta


def _null_calibration(target, target_parsed, design, vv):
    """Estimate v before referring to any target likelihood, rank or posterior.

    A singular noise-free Gaussian has no full-dimensional density. We use
    one common positive-eigenvalue projection per block for every candidate
    variance. The discarded contrasts are reported but never drive selection.
    """
    keys={'selection_protocol','target_sample_id','reference_sample_id','transfer_basis',
          'selected_before_scores','disjoint_samples_confirmed','independent_blocks_confirmed',
          'null_design_confirmed','comparable_score_ld_design_confirmed','same_contig_dictionary_confirmed',
          'target_coordinates','score_designs','blocks'}
    if not isinstance(design,dict) or not keys<=set(design) or set(design)-keys-{'max_frequency_difference'}:
        raise ValueError('null_calibration needs a prespecified control design, two sample IDs, coordinate records and independent blocks')
    for k in ('selected_before_scores','disjoint_samples_confirmed','independent_blocks_confirmed','null_design_confirmed','comparable_score_ld_design_confirmed','same_contig_dictionary_confirmed'):
        if design[k] is not True:raise ValueError(f'Null calibration requires {k}; otherwise run the original sensitivity grid')
    for k in ('selection_protocol','target_sample_id','reference_sample_id','transfer_basis'):
        if not isinstance(design[k],str) or not design[k].strip():raise ValueError(f'Document {k}')
    if design['target_sample_id'].strip().casefold()==design['reference_sample_id'].strip().casefold():
        raise ValueError('Target and calibration samples must be independent, with distinct cohort identifiers')
    score_designs=design['score_designs']
    if not isinstance(score_designs,dict) or set(score_designs)!={'target','reference'}:
        raise ValueError('Document scoring design and sample sizes separately for target and reference cohorts')
    for item in score_designs.values():
        if not isinstance(item,dict) or set(item)!={'phenotype','standardized_score','ancestry','covariate_adjustment','nominal_gwas_n','ld_panel_n'}:
            raise ValueError('Each score design must identify phenotype, score standardization, ancestry, covariate adjustment, GWAS and LD N')
        for field in ('phenotype','standardized_score','ancestry','covariate_adjustment'):
            if not isinstance(item[field],str) or not item[field].strip():raise ValueError('Missing score design field '+field)
        for field in ('nominal_gwas_n','ld_panel_n'):
            if type(item[field]) is not int or not 2<=item[field]<=2**53-1:raise ValueError(field+' must be an exact integer sample size >=2')
    if len(vv)<2:raise ValueError('Null calibration requires at least two distinct, prespecified grid values')
    blocks=design['blocks']
    if not isinstance(blocks,list) or not 2<=len(blocks)<=64:raise ValueError('Use 2 to 64 independent negative-control blocks')
    limit=design.get('max_frequency_difference')
    if limit is not None:
        limit=_scalar(limit,'max_frequency_difference')
        if not 0<=limit<=1:raise ValueError('max_frequency_difference must be in [0,1]')
    intervals=[];ids=set();regions=set();fingerprints=set()
    def register(r,parsed,meta):
        names,_,R,_,_,z,_,order,signs=parsed
        if any(not re.fullmatch(r'[ACGT]+', a) for k in ('effect_alleles','other_alleles') for a in r[k]):
            raise ValueError('Calibration requires normalized, biallelic forward-strand A/C/G/T alleles')
        interval,frequency_delta=_coordinate_quality(r,meta,order,signs,limit)
        if r['assembly']!=target['assembly']:raise ValueError('All control blocks and the target must use the same assembly')
        if r['region_id'] in regions or ids.intersection(names):raise ValueError('Repeated region ID or variant ID across target and controls')
        for c,start,end in intervals:
            if c==interval[0] and max(start,interval[1])<=min(end,interval[2]):
                raise ValueError('Target and reference intervals must not overlap, including their endpoints')
        # Detect verbatim numeric clones even after identifier changes, order
        # permutations preserving genomic positions, and allele recoding.
        sort=np.array(sorted(range(len(names)),key=lambda j:(meta['positions_bp'][j],tuple(sorted((r['effect_alleles'][j],r['other_alleles'][j]))))))
        canon=np.where(np.array(r['effect_alleles'])<np.array(r['other_alleles']),1.,-1.)
        def packed(a):return np.where(a==0.,0.,a).astype('<f8').tobytes()
        fingerprint=hashlib.sha256(packed((canon*z)[sort])+packed((R*np.outer(canon,canon))[np.ix_(sort,sort)])).digest()
        if fingerprint in fingerprints:raise ValueError('Duplicated score and LD data across target and controls')
        fingerprints.add(fingerprint);intervals.append(interval);ids.update(names);regions.add(r['region_id'])
        return frequency_delta
    target_freq=register(target,target_parsed,design['target_coordinates'])
    logs=[];diagnostics=[];total=0
    for blk in blocks:
        if not isinstance(blk,dict) or set(blk)!={'region','coordinates'} or not isinstance(blk['region'],dict):
            raise ValueError('Each control provides a region and matched coordinates/frequencies')
        r=blk['region']
        if not isinstance(r.get('variant_ids'),list) or not 1<=len(r['variant_ids'])<=128:
            raise ValueError('Control blocks accept one to 128 variants each')
        total+=len(r['variant_ids'])
        if total>2048:raise ValueError('Calibration budget: at most 2048 reference scores in total')
        parsed=_region(r);names,p,_,eig,Q,z,tol,_,_=parsed
        freq=register(r,parsed,blk['coordinates']);rot=Q.T@z;keep=eig>0
        # With unit diagonal at least one contrast has positive variance.
        lam=eig[keep];yr=rot[keep];row=[]
        for v in vv:
            variance=lam+v
            row.append(-.5*float(np.sum(np.log(variance)+yr**2/variance+np.log(2*np.pi))))
        logs.append(row)
        diagnostics.append({'region':r['region_id'],'summary_source':r['summary_source'],'ld_source':r['ld_source'],
            'variants':p,'retained_ld_contrasts':int(keep.sum()),'discarded_contrasts':int(p-keep.sum()),
            'discarded_score_norm':float(np.linalg.norm(rot[~keep])),'rank_tolerance':tol,
            'max_harmonized_frequency_difference':freq})
    def profile(exclude=None):
        ll=[math.fsum(row[j] for i,row in enumerate(logs) if i!=exclude) for j in range(len(vv))]
        best=max(ll)
        return ll,[j for j,val in enumerate(ll) if best-val<=8*np.finfo(float).eps*max(1.,abs(best),abs(val))]
    ll,winners=profile();vhat=vv[winners[0]] if len(winners)==1 else None
    for i,item in enumerate(diagnostics):
        loo,best=profile(exclude=i);item['leave_one_block_out_maximizers']=[vv[j] for j in best]
    return {'status':'unique_grid_maximum' if vhat is not None else 'unresolved_grid_tie',
       'selected_variance':vhat,'maximizing_grid_values':[vv[j] for j in winners],
       'best_to_runner_up_loglik_gap':float(max(ll)-sorted(ll,reverse=True)[1]),
       'score_designs':score_designs,'projected_score_dimensions':sum(x['retained_ld_contrasts'] for x in diagnostics),
       'at_grid_boundary':None if vhat is None else vhat in (min(vv),max(vv)),
       'leave_one_block_out_stable':vhat is not None and all(x['leave_one_block_out_maximizers']==[vhat] for x in diagnostics),
       'target_max_harmonized_frequency_difference':target_freq,'target_sample_id':design['target_sample_id'],
       'reference_sample_id':design['reference_sample_id'],'selection_protocol':design['selection_protocol'],
       'transfer_basis':design['transfer_basis'],'max_frequency_difference_limit':limit,
       'grid':[{'noise_variance':v,'null_reference_log_likelihood':ll[j],'loglik_below_best':max(ll)-ll[j]}
               for j,v in enumerate(vv)],'blocks':diagnostics,
       'interpretation':'Discrete plug-in estimate on external null blocks. The conditional target probabilities do not propagate parameter uncertainty. Relative likelihoods and leave-one-block-out changes describe sensitivity, not confidence levels. The rank projection is fixed across the grid. Signal contamination, correlated blocks, ancestry or QC mismatch can invalidate transfer; matching frequency or identifiers cannot establish the null or independence.'}


def run(payload, config):
    """Dispatch the optional predeclared reference-panel envelope; otherwise retain the original regional experiment."""
    if isinstance(config,dict) and config.get('mode')=='fixed_covariance_certificate':
        from workstation_covariance_certificate import run as covariance_certificate
        return covariance_certificate(payload, config)
    if isinstance(config,dict) and config.get('mode')=='reference_panel_envelope':
        from workstation_reference_envelope import run_envelope
        return run_envelope(payload,config,_run_single)
    return _run_single(payload,config)

def _support_conflicts(R, null_basis, z, groups, ids):
    """Check each independent LD block and each exact signed duplicate on its own score scale."""
    if null_basis.shape[1] == 0:
        return []
    from scipy.sparse.csgraph import connected_components
    blocks, labels = connected_components(R != 0, directed=False)
    conflicts = []
    for block in range(blocks):
        idx = np.flatnonzero(labels == block)
        scale = np.max(np.abs(z[idx]))
        if scale == 0:
            continue
        scores = z[idx] / scale
        deviation = float(np.linalg.norm(null_basis[idx].T @ scores) / np.linalg.norm(scores))
        if deviation > 128 * np.finfo(float).eps * len(R):
            conflicts.append(dict(constraint="ld_block_null_space", members=[ids[j] for j in idx],
                                  relative_deviation=deviation))
    for members in groups:
        if len(members) < 2:
            continue
        scores = np.array([sign * z[j] for j, sign in members])
        scale = np.max(np.abs(scores))
        if scale:
            deviation = float(np.ptp(scores / scale))
            if deviation > 128 * np.finfo(float).eps * len(members):
                conflicts.append(dict(constraint="identical_or_opposite_ld_columns",
                                      members=sorted(ids[j] for j, _ in members), relative_deviation=deviation))
    return conflicts


def _resolution_sets(groups, ids, lbf, lp, logprob, mass):
    """Aggregate mutually exclusive locations and retain prior contributions within exact template classes."""
    representatives, alias_rows, members_by_group = [], [], {}
    for members in groups:
        ordered = sorted(members, key=lambda pair: ids[pair[0]])
        idx = [j for j, _ in ordered]
        names = [ids[j] for j in idx]
        group_id = names[0]
        members_by_group[group_id] = names
        group_log = min(0., float(logsumexp(logprob[1:][idx]))) if len(idx) > 1 else float(logprob[idx[0] + 1])
        representatives.append(dict(variant_id=group_id, log_pip=group_log))
        if len(idx) == 1:
            continue
        # Center the local likelihood before adding the prior, including when
        # this entire class has negligible posterior probability in the region.
        local = (lbf[idx] - np.max(lbf[idx])) + lp[idx]
        local -= logsumexp(local)
        local_prior = lp[idx] - logsumexp(lp[idx])
        anchor_sign = ordered[0][1]
        for k,(j,sign) in enumerate(ordered):
            alias_rows.append(dict(group_id=group_id, member_count=len(idx), variant_id=ids[j],
                                   orientation_to_group_reference=sign*anchor_sign, group_pip=math.exp(group_log),
                                   log_group_pip=group_log, conditional_prior=math.exp(local_prior[k]),
                                   conditional_posterior=math.exp(local[k]),
                                   log_conditional_prior=float(local_prior[k]), log_conditional_posterior=float(local[k])))
    selected, achieved = credible(representatives, float(logprob[0]), mass)
    selected = sorted(selected or ())
    return alias_rows, dict(resolution_group_credible_set=selected,
                            resolution_group_set_members=sorted(name for group in selected for name in members_by_group[group]),
                            resolution_group_unconditional_mass=achieved)


def _run_single(payload, config, *, include_geometry=True, null_observer=None):
    """Fit one signed LD panel; external null-block calibration is optional."""
    if not isinstance(payload,dict) or not isinstance(config,dict):
        raise ValueError('Expected a regional payload and a prior/sensitivity configuration')
    target={k:v for k,v in payload.items() if k!='null_calibration'}
    parsed=_region(target)
    ids,p,R,eig,Q,z,tol,order,signs=parsed
    allowed_cfg={'noise_variances','prior_score_sd','prior_null_probability','credible_mass','variant_prior_weights','prior_source','resolution_design'}
    if set(config)-allowed_cfg:raise ValueError('Unknown regional setting: '+str(sorted(set(config)-allowed_cfg)))
    if not isinstance(config.get('prior_source'),str) or not config['prior_source'].strip():
        raise ValueError('State the source of the prior or label an exploratory scenario')
    if not isinstance(config.get('noise_variances'),list) or not 1<=len(config['noise_variances'])<=16:
        raise ValueError('Specify one to sixteen distinct mismatch noise variances v on the z-score scale')
    vv=[_scalar(v,'noise_variances') for v in config['noise_variances']]
    if min(vv)<0 or len(vv)!=len(set(vv)):
        raise ValueError('Mismatch variances must be distinct and nonnegative')
    cal=_null_calibration(target,parsed,payload['null_calibration'],vv) if 'null_calibration' in payload else None
    design=power_design(config.get('resolution_design'),_scalar)
    geometry_rows=[]
    sd=config.get('prior_score_sd')
    sd=_vector(sd,p,'prior_score_sd') if isinstance(sd,list) else np.repeat(_scalar(sd,'prior_score_sd'),p)
    if min(sd)<=0 or min(sd)<1e-100 or max(sd)>1e100:
        raise ValueError('Supply a positive prior SD in score units (1e-100 to 1e100); for a raw slope prior, divide its SD by each GWAS SE')
    w=sd**2
    pi0=_scalar(config.get('prior_null_probability'),'prior_null_probability')
    mass=_scalar(config.get('credible_mass'),'credible_mass')
    if not 0<pi0<1 or not 0<mass<1:
        raise ValueError('Null probability and credible mass must be strictly between zero and one')
    weights=_vector(config.get('variant_prior_weights',[1]*p),p,'variant_prior_weights')
    if min(weights)<=0:
        raise ValueError('Variant prior weights must be positive for every retained candidate')
    lp=np.log(weights);lp-=logsumexp(lp)
    rot=Q.T@z
    # Exactly equal/opposite score templates have equal sufficient statistics
    # up to sign. Preserve that identity before calculating Bayes factors;
    # otherwise an arbitrary eigenbasis can fabricate differences at large z.
    alias_groups={}
    for j in range(p):
        col=R[:,j];first=np.flatnonzero(col)[0];sg=1 if col[first]>0 else -1
        key=np.where(col==0,0.,sg*col).tobytes()
        alias_groups.setdefault(key,[]).append((j,sg))
    aliases=[members for members in alias_groups.values() if len(members)>1]
    groups = list(alias_groups.values())
    support_conflicts = _support_conflicts(R, Q[:,eig==0], z, groups, ids) if 0 in vv else []
    alias_rows = []
    scenarios=[]
    for v in vv:
        unrep=math.hypot(*rot[eig==0])
        if v==0 and support_conflicts:
            scenarios.append({'noise_variance':v,'status':'incompatible_numerical_ld_support',
                   'score_outside_ld_column_space_norm':unrep,'support_conflicts':support_conflicts,'rows':[]})
            continue
        # U diag(lambda/(lambda+v)) U' z: no inverse and no 1/v factor
        # for the zero eigenvalues. All positive-v scenarios use the same R.
        d=np.divide(eig,eig+v,out=np.zeros_like(eig),where=eig>0)
        # On the zero-variance support R R^+ z=z and R R^+ R=R, including
        # singular LD. Support compatibility was checked above; a redundant
        # eigenbasis round trip can reverse a small, compatible score's sign.
        t=z.copy() if v==0 else Q@(d*rot)
        c=np.diag(R).copy() if v==0 else (Q**2)@(eig*d)
        for members in aliases:
            mean_t=math.fsum(sign*float(t[j]) for j,sign in members)/len(members)
            mean_c=math.fsum(float(c[j]) for j,_ in members)/len(members)
            for j,sign in members:t[j]=sign*mean_t;c[j]=mean_c
        shrink=w*c
        lbf=-.5*np.log1p(shrink)+(.5*t*t)*(w/(1+shrink))
        # Subtract BF maximum BEFORE adding the prior so equal very large
        # log-BFs preserve unequal prior odds.
        offset=max(0.,float(max(lbf)))
        odds=np.r_[math.log(pi0)-offset, math.log1p(-pi0)+lp+(lbf-offset)]
        logprob=odds-logsumexp(odds);post=np.exp(logprob)
        ranking=sorted(range(p),key=lambda j:(-logprob[j+1],ids[j]))
        # Tie-inclusive sets avoid arbitrary distinctions among LD aliases.
        chosen_ids,cs_mass=credible([dict(variant_id=ids[j],log_pip=float(logprob[j+1])) for j in ranking],
                                     float(logprob[0]),mass)
        chosen=[j for j in ranking if chosen_ids and ids[j] in chosen_ids]
        attained=bool(chosen)
        purity=None if not chosen else (1. if len(chosen)==1 else float(np.min(
             np.abs(R[np.ix_(chosen,chosen)])[np.triu_indices(len(chosen),1)])))
        if include_geometry:geometry_rows.extend(geometry(ids,eig,Q,z,v,design))
        slab_variance=w/(1+shrink)
        rows=[{'variant_id':ids[j],'effect_allele':payload['effect_alleles'][j],
             'log_bf':float(lbf[j]),'pip':float(post[j+1]),'log_pip':float(logprob[j+1]),
             'score_effect_mean_if_selected':float(t[j]*slab_variance[j]),
             'score_effect_sd_if_selected':float(math.sqrt(slab_variance[j]))}
              for j in ranking]
        if aliases:
            group_rows,group_set=_resolution_sets(groups,ids,lbf,lp,logprob,mass)
            alias_rows.extend(dict(noise_variance=v,**row) for row in group_rows)
        else:
            singleton_ids=sorted(ids[j] for j in chosen)
            group_set=dict(resolution_group_credible_set=singleton_ids,resolution_group_set_members=singleton_ids,
                           resolution_group_unconditional_mass=cs_mass)
        scenarios.append({'status':'complete','noise_variance':v,'posterior_null':float(post[0]),
             'log_posterior_null':float(logprob[0]),'log_regional_bf':offset+float(logsumexp(lp+(lbf-offset))),
             'score_outside_ld_column_space_norm':unrep,'rows':rows,
             'credible_set':[ids[j] for j in chosen],'achieved_unconditional_mass':cs_mass if attained else None,
             'set_status':'attained' if attained else 'insufficient_posterior_signal_mass',
             'minimum_abs_signed_ld':purity,**group_set})
    if null_observer is not None:
        null_observer(eig,Q,z,tol,scenarios,R)
    ok=[row for row in scenarios if row['status']=='complete']
    # These ranges summarize the prespecified sensitivity grid; they are not
    # posterior credible intervals or an average over an inferred v.
    sensitivity={j:[] for j in ids}
    for sc in ok:
        for row in sc['rows']:
            sensitivity[row['variant_id']].append(row['pip'])
    result={'schema':'oryvia.workstation.regional_ld_sensitivity.v1','method_id':METHOD_ID,
        'status':'complete' if len(ok)==len(vv) else ('partial' if ok else 'incompatible'),
        'region_id':payload['region_id'],'assembly':payload['assembly'],'summary_source':payload['summary_source'],
        'ld_source':payload['ld_source'],'ld_rank':int(np.count_nonzero(eig)),
        'eigenvalue_tolerance':tol,'ld_columns_flipped':[ids[i] for i,s in enumerate(signs) if s<0],
        'prior_source':config['prior_source'],'prior_null_probability':pi0,'credible_mass':mass,
        'variant_prior': [{'variant_id':ids[i],'prior_score_sd':float(sd[i]),'log_weight_given_signal':float(lp[i])} for i in range(p)],
        'scenarios':scenarios,
        'summary':{'region':payload['region_id'],'variants':p,'signed_ld_rank':int(np.count_nonzero(eig)),
                   'completed_scenarios':len(ok),'requested_scenarios':len(vv)},
        'tables':{'scenario_results':[{k:value for k,value in sc.items() if k!='rows'} for sc in scenarios],
                  'variant_results':[dict(row,noise_variance=sc['noise_variance']) for sc in ok for row in sc['rows']],
                  'sensitivity_over_completed_scenarios':[
                    {'variant_id':j,'min_pip_over_grid':min(values),'max_pip_over_grid':max(values),
                     'in_credible_set_scenarios':sum(j in sc['credible_set'] for sc in ok),
                     'evaluated_scenarios':len(ok)} for j,values in sensitivity.items() if values]},
        'references':REFERENCES, 'formulae':FORMULAS,
        'scope':'One typed regional signal or none. Each variance defines a separate likelihood, not an estimated correction. Credible sets use unconditional posterior mass; untyped variants and multiple causal signals are not modeled.'}


    result['summary'].update(exact_template_group_n=len(groups),multi_member_template_group_n=len(aliases))
    if alias_rows:
        result['tables']['exact_ld_group_membership']=alias_rows
    if support_conflicts:
        result['tables']['ld_support_conflicts']=[dict(noise_variance=0.,**row) for row in support_conflicts]
    result['tables']['variant_resolution_and_ld_qc']=geometry_rows
    result['resolution_design']=design
    result['diagnostic_scope']='Resolution uses whitened LD columns and the best single typed rival with a freely fitted signed amplitude. The minimum detectable effect is an optional prospective design quantity in GWAS score units, for one fixed contrast and a known noise scenario. It is not achieved power for the selected lead, simultaneous power, a posterior probability, or an allele-flip instruction. Null conditional residuals screen score/LD consistency only: real signal can cause a large residual.'
    result['formulae']=list(result['formulae'])+[r'B=(S^+)^{1/2}R,\quad I_{j|k}=\min_a\|B_{:j}-aB_{:k}\|_2^2',r'\Omega=S^{-1},\quad z_j-E_0(z_j|z_{-j})=(\Omega z)_j/\Omega_{jj},\quad s_{j|-j}^2=1/\Omega_{jj}']
    if cal is not None:
        selected=next((sc for sc in scenarios if sc['noise_variance']==cal['selected_variance']),None)
        cal['target_status']=selected['status'] if selected else 'not_selected'
        if cal['target_status']!='complete':result['execution_status']='partial'
        result['null_calibration']=cal
        result['summary'].update(calibration_status=cal['status'],selected_variance=cal['selected_variance'],
                                 plug_in_target_status=cal['target_status'],at_grid_boundary=cal['at_grid_boundary'],
                                 leave_one_block_out_stable=cal['leave_one_block_out_stable'])
        result['tables']['external_null_grid']=cal['grid']
        result['tables']['control_block_diagnostics']=cal['blocks']
        result['tables']['plug_in_target_variants']=selected['rows'] if selected is not None else []
        result['scope']='The calibration grid maximum uses independent prespecified null blocks only. Target posteriors are conditional on its variance; the full target grid remains available. At most one typed signal; no posterior average over noise or proof of causal variants.'
    return result



WORKBENCH={METHOD_ID:{
    'title_zh':'外部 LD 与区域精细定位','title_en':'Regional fine-mapping with external LD',
    'question':'参照群体的连锁不平衡与 GWAS 群体不完全一致时，哪些候选位点仍有支持？',
    'question_en':'Which regional candidates retain support as the assumed LD mismatch increases?',
    'inputs':['region_id','assembly','variant_ids','effect_alleles','other_alleles','z_scores',
              'ld_variant_ids','ld_effect_alleles','ld_other_alleles','ld_assembly','ld_measure',
              'ld_correlation','ld_source','summary_source','same_forward_strand_confirmed'],
    'scope':'一个预先指定的区域，至多一个已分型信号，最多 512 个位点。需给出有符号的 LD、等位基因和版本一致的参照坐标。v 是 Z 分数额外误差的方差；按指定值逐一计算，不将最有利的结果当作估计值。可另给 null_calibration，使用事先选定、样本独立的无信号区段估计 v，并报告逐区段剔除结果和网格边界。先验 SD 以 Z 分数为单位，若从表型单位换算，请逐位点除以其效应标准误。区间内所有候选的总后验概率若不足指定阈值，不报告可信集。',
    'scope_en':'At most one typed signal per prespecified region (up to 512 variants). Use allele-aligned signed LD and the same assembly. Each v is a prespecified additional variance on the z-score scale. Supply null_calibration to estimate v from independent prespecified negative-control blocks; inspect all grid and block-deletion results. Prior SDs are on the score scale (raw slope prior SD divided by GWAS SE). No credible set is reported when all candidates together lack the requested unconditional mass.',
    'formula':FORMULAS[1], 'formulae':FORMULAS, 'optional_inputs':['null_calibration','reference_panels (mode=reference_panel_envelope)','regional_score_templates (optional fixed family within envelope)','candidates with common dimensionless axes (mode=fixed_covariance_certificate)'],
    'extended_example_file':'docs/examples/regional_ld_null_calibration.json',
    'references':[{'title':title,'url':url} for title,url in zip(
        ['Zhang et al.: Robust fine-mapping in the presence of linkage disequilibrium mismatch',
         'RSparsePro authors: source and example data','Zou et al.: Fine-mapping from summary data with SuSiE',
         'Wang et al.: Sum of Single Effects regression','Lipsitch et al.: negative-control assumptions (design rationale, not this estimator)'],REFERENCES)],
    'example':example(),'run':run}}

