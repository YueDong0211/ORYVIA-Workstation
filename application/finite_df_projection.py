"""Fixed-panel noise integration for one quantitative phenotype and fixed prior mixture."""
from __future__ import annotations

from fractions import Fraction
from functools import lru_cache
import hashlib
import inspect
import json
import math

import numpy as np
import scipy
from scipy import linalg, special, stats

from io_tables import DEFAULT_MISSING, _hard_call, _number
from numeric_json import finite_scalar


METHOD_ID = 'finite_df_projection'
SCHEMA = 'oryvia.finite_df_projection.v1'
REPLAY_SCHEMA = 'oryvia.finite_df_marginals.v1'
FOLLOWUP_SCHEMA = 'oryvia.finite_df_posterior_value.v1'
PAYLOAD_KEYS = {'sample_ids','marker_ids','genotype','phenotype','trait','covariates',
                'covariate_names','panel_marker_ids','target_marker_ids','encoding','missing_tokens',
                'provenance','kinship','relatedness','K','covariance'}
CONFIG_KEYS = {'trait_unit','panel_source','prior_source','prior_scales','prior_weights',
               'credible_mass','variance_prior','fixed_panel_confirmed','panel_spans_mean_confirmed',
               'iid_gaussian_confirmed','external_prior_confirmed'}
MAX_INPUT_CELLS = 8_000_000
MAX_SAMPLES, MAX_MARKERS, MAX_PANEL, MAX_TARGETS, MAX_COMPONENTS = MAX_INPUT_CELLS, 100_000, 100_000, 256, 32
MAX_SVD_WORK = 200_000_000
MAX_QUADRATURE_CELLS = 8_000_000
ORDERS = (64,128,256,512,1024,2048)
REFERENCES = [
    {'id':'cochran1934','title':'The distribution of quadratic forms in a normal system, with applications to the analysis of covariance',
     'url':'https://doi.org/10.1017/S0305004100016595','supports':'Independence and chi-square sampling law of orthogonal Gaussian residuals.'},
    {'id':'stephens2017','title':'False discovery rates: a new deal','url':'https://doi.org/10.1093/biostatistics/kxw041',
     'supports':'Adaptive shrinkage using mixtures for effects and a normal-summary likelihood. This method instead requires external fixed prior weights and integrates the noise variance.'}]
FORMULAS = [
    {'id':'fd.projection','latex':r'v_j=(I-P_D)x_j,\ q_j=v_j^\top v_j,\ \theta_j=v_j^\top\mu/q_j,\ T_j=v_j^\top y/q_j',
     'meaning':'An adjusted single-marker mean projection on the target-specific observed materials, in the original count orientation.',
     'symbols':{'D':'covariates including intercept','q_j':'residual genotype sum of squares','mu':'fixed conditional phenotype mean','T_j':'unshrunk estimate'},
     'units':'Phenotype per one genotype count or carrier contrast.',
     'assumptions':['Prespecified contrast and nuisance design; positive q_j and positive single-marker residual degrees of freedom.'],
     'reference_urls':[REFERENCES[0]['url']]},
    {'id':'fd.noise','latex':r'R=\|(I-P_A)y\|^2,\ \nu=n-\mathrm{rank}(A),\ R/\sigma^2\sim\chi^2_\nu,\quad \sigma^2\mid R\sim IG(\nu/2,R/2)',
     'meaning':'The full panel supplies independent residual noise information on the same sample mask; IG uses a scale parameter.',
     'symbols':{'A':'intercept, covariates and externally fixed complete panel','R':'full-panel RSS','nu':'positive residual degrees of freedom','IG':'inverse gamma, with exp(-scale/variance)'},
     'units':'R and the inverse-gamma scale have squared-phenotype units.',
     'assumptions':['Independent Gaussian errors with common positive variance. The panel spans the fixed phenotype mean and the tested contrast. The reference prior requires positive residual df and RSS; an explicitly sourced proper IG(a0,b0) updates to IG(a0+nu/2,b0+R/2), including a prior-only update at zero df.'],
     'reference_urls':[REFERENCES[0]['url']]},
    {'id':'fd.posterior','latex':r'p(k,w\mid T_j,R)\propto\pi_k h_R(w)\,\phi(T_j;0,\tau_k^2+w/q_j),\quad a_k(w)=\tau_k^2/(\tau_k^2+w/q_j)',
     'meaning':'Variance nodes and prior components are jointly reweighted by the observed effect. A positive-scale component is conditionally normal with mean a_k T_j and variance a_k w/q_j; zero scale has a point mass at zero.',
     'symbols':{'w':'positive noise variance','h_R':'residual inverse-gamma density','tau_k':'external prior SD, independent of noise variance','pi_k':'external component probability'},
     'units':'T_j, tau_k and the posterior mean are effects in original units. Weights and spike probability are dimensionless.',
     'assumptions':['Prior and sampling model fixed independently of current outcomes. The posterior conditions on T_j and R, not the whole LD vector; credible intervals are mixture quantiles.'],
     'reference_urls':[r['url'] for r in REFERENCES]},
    {'id':'fd.mixture_cdf','latex':r'F_j(c)=\sum_k\int P(\theta_j\le c\mid T_j,k,w)\,p(k,w\mid T_j,R)\,dw,\quad C_j=[F_j^{-1}((1-g)/2),F_j^{-1}((1+g)/2)]',
     'meaning':'Equal-tail quantiles include the full spike at zero. With a zero scale the conditional CDF is the indicator of c≥0. Conditional Gaussian SDs and conditional means are bounded by the external prior scales and the observed slope, so the posterior effect mean and variance are finite even if the noise variance has no finite posterior mean.',
     'symbols':{'g':'credible_mass, nominal posterior probability','k,w':'prior component and noise variance','C_j':'marginal posterior interval in original effect units'},
     'units':'F and g are probabilities. Posterior endpoints, mean and SD are effects per original genotype unit.',
     'assumptions':['One prespecified fixed prior shared in the recorded effect unit; no joint multivariate ranking probability or frequentist coverage asserted.'],
     'reference_urls':[r['url'] for r in REFERENCES]}]


class _Unavailable(ValueError):
    """An estimand-specific missing input or unresolved numerical result."""


def _hash(value):
    return hashlib.sha256(json.dumps(value,ensure_ascii=False,allow_nan=False,sort_keys=True,separators=(',',':')).encode('utf8')).hexdigest()


def _labels(value,name,limit):
    if not isinstance(value,list) or not 1<=len(value)<=limit or any(
            not isinstance(s,str) or not s.strip() or len(s)>256 for s in value) or len(set(value))!=len(value):
        raise ValueError(f'{name} must contain 1–{limit} unique, nonempty text identifiers')
    return list(value)


def _source(value,name):
    if not isinstance(value,str) or not value.strip() or len(value)>2000:
        raise ValueError(f'{name} requires a nonempty source or unit description')
    return value.strip()


def _matrix(rows,n,p,name,missing,encoding=None):
    if not isinstance(rows,list) or len(rows)!=n or any(not isinstance(r,list) or len(r)!=p for r in rows):
        raise ValueError(f'{name} must align with the declared rows and columns')
    values=np.empty((n,p))
    for i,row in enumerate(rows):
        for j,entry in enumerate(row):
            if entry is None:
                values[i,j]=np.nan
                continue
            if isinstance(entry,bool) or not isinstance(entry,(int,float,str)):
                raise ValueError(f'{name} contains an invalid value at row {i+1}, column {j+1}')
            if isinstance(entry,float) and not math.isfinite(entry):
                raise ValueError(f'{name} requires a finite value, a missing symbol or JSON null')
            token=str(entry).strip()
            label=f'{name} row {i+1}, column {j+1}'
            value=_hard_call(token,missing,encoding,label) if encoding else _number(token,missing,label)
            values[i,j]=np.nan if value is None else value
    return values


def validate_input(payload,config=None):
    if not isinstance(payload,dict) or not isinstance(config,dict):
        raise ValueError('An individual-level payload and an explicit external prior configuration are required')
    relatedness_keys=('K','kinship','relatedness','kinship_h2','covariance')
    if any(payload.get(k) is not None or config.get(k) is not None for k in relatedness_keys):
        raise ValueError('This projection requires independent homoscedastic errors; use bayesian_joint or conditional_joint for kinship-adjusted effects with their own targets')
    extra=(set(payload)-PAYLOAD_KEYS-set(relatedness_keys))|(set(config)-CONFIG_KEYS-set(relatedness_keys))
    if extra:raise ValueError('Unknown fixed-panel field: '+', '.join(sorted(extra)))
    samples=_labels(payload.get('sample_ids'),'sample_ids',MAX_SAMPLES)
    markers=_labels(payload.get('marker_ids'),'marker_ids',MAX_MARKERS)
    if len(samples)<3:raise ValueError('At least three aligned materials are required')
    if len(samples)*len(markers)>MAX_INPUT_CELLS:
        raise ValueError('Declared genotype matrix exceeds the eight-million-cell budget')
    targets=_labels(payload.get('target_marker_ids'),'target_marker_ids',MAX_TARGETS)
    panel=_labels(payload.get('panel_marker_ids'),'panel_marker_ids',MAX_PANEL)
    if set(targets+panel)-set(markers):
        raise ValueError('Each target and panel ID must occur in marker_ids')
    encoding=payload.get('encoding')
    if encoding not in ('binary','dosage'):
        raise ValueError('Declare binary carrier or integer diploid dosage encoding; convert nominal categories to explicit indicators first')
    tokens=payload.get('missing_tokens',DEFAULT_MISSING)
    if not isinstance(tokens,list) or any(not isinstance(t,str) for t in tokens) or len(tokens)!=len(set(tokens)):
        raise ValueError('missing_tokens must be a list of distinct text values')
    missing=set(tokens)|{''}
    n=len(samples)
    x=_matrix(payload.get('genotype'),n,len(markers),'genotype',missing,encoding)
    ph=payload.get('phenotype')
    if not isinstance(ph,list) or len(ph)!=n:raise ValueError('phenotype must align with sample_ids')
    y=_matrix([[a] for a in ph],n,1,'phenotype',missing)[:,0]
    cn=payload.get('covariate_names',[])
    if cn!=[]:cn=_labels(cn,'covariate_names',64)
    if len(samples)*(len(markers)+len(cn)+1)>MAX_INPUT_CELLS:
        raise ValueError('Genotype, covariate and phenotype arrays exceed the eight-million-cell budget')
    c=_matrix(payload.get('covariates',[[] for _ in samples]),n,len(cn),'covariates',missing)
    cfg={k:_source(config.get(k),k) for k in ('trait_unit','panel_source','prior_source')}
    for key in ('fixed_panel_confirmed','panel_spans_mean_confirmed','iid_gaussian_confirmed','external_prior_confirmed'):
        if config.get(key) is not True:raise ValueError(f'{key} must be explicitly confirmed')
        cfg[key]=True
    scales=config.get('prior_scales');weights=config.get('prior_weights')
    if not isinstance(scales,list) or not 1<=len(scales)<=MAX_COMPONENTS or not isinstance(weights,list) or len(weights)!=len(scales):
        raise ValueError('Supply one positive prior weight per external prior SD (up to 32 components)')
    tau=np.array([finite_scalar(a,'prior_scales') for a in scales]);pi=np.array([finite_scalar(a,'prior_weights') for a in weights])
    if np.any(tau<0) or np.any(tau[1:]<=tau[:-1]) or np.any(pi<=0) or np.any(pi>1) or abs(math.fsum(pi)-1)>1e-12:
        raise ValueError('Prior SDs must be increasing and nonnegative; strictly positive weights must sum to one')
    mass=finite_scalar(config.get('credible_mass',.9),'credible_mass')
    if not 0<mass<1:raise ValueError('credible_mass must lie strictly between zero and one')
    if (1-mass)*.5==.5:raise ValueError('credible_mass is too small to resolve distinct quantile probabilities')
    cfg.update(prior_scales=tau.tolist(),prior_weights=pi.tolist(),credible_mass=mass)
    if 'variance_prior' in config:
        vp=config['variance_prior']
        if not isinstance(vp,dict) or set(vp)!={'shape','scale','source'}:
            raise ValueError('variance_prior requires positive shape and scale plus their external source')
        a=finite_scalar(vp['shape'],'variance_prior.shape')
        b=finite_scalar(vp['scale'],'variance_prior.scale')
        if a<=0 or b<=0 or not math.isfinite(2*a):
            raise ValueError('Variance-prior shape/scale must be positive and yield a representable predictive law')
        cfg['variance_prior']={'shape':a,'scale':b,'source':_source(vp['source'],'variance_prior.source')}
    trait=_source(payload.get('trait'),'trait')
    D=np.column_stack([np.ones(n),c])
    target_cols=[markers.index(t) for t in targets]
    panel_cols=[markers.index(t) for t in panel]
    masks=np.isfinite(x[:,target_cols].T)&(np.isfinite(y)&np.isfinite(D).all(axis=1))
    unique_masks=np.unique(masks,axis=0)
    k=len(panel)+D.shape[1]
    work=sum(int(m.sum())*k*min(int(m.sum()),k) for m in unique_masks)
    if work>MAX_SVD_WORK or len(targets)*len(tau)*ORDERS[-1]>MAX_QUADRATURE_CELLS:
        raise ValueError('Declared panel exceeds the SVD or quadrature work budget; supply a smaller prespecified analysis without silently truncating its family')
    return samples,markers,panel,targets,trait,x,y,D,panel_cols,target_cols,masks,cfg


def _coordinates(z):
    anchor=z[0]
    with np.errstate(over='ignore'):centered=z-anchor
    if not np.isfinite(centered).all():centered=z.copy()
    scale=np.max(np.abs(centered),axis=0)
    return centered/np.where(scale==0,1.,scale),scale


def _basis(matrix):
    u,s,_=linalg.svd(matrix,full_matrices=False,check_finite=True)
    return u[:,s>np.finfo(float).eps*max(matrix.shape)*s[0]]


def _convert(value,mult,div):
    """Restore original units without squaring or multiplying outside binary64."""
    if not all(math.isfinite(float(a)) for a in (value,mult,div)) or div<=0:
        raise _Unavailable('unrepresentable_unit_conversion')
    x=Fraction.from_float(float(value))*Fraction.from_float(float(mult))/Fraction.from_float(float(div))
    try:out=float(x)
    except OverflowError as exc:raise _Unavailable('unrepresentable_unit_conversion') from exc
    if not math.isfinite(out) or (x and out==0):raise _Unavailable('unrepresentable_unit_conversion')
    return out


def _context(y,D,A):
    wy,sy=_coordinates(y)
    wz,sz=_coordinates(D)
    QD=_basis(np.column_stack([np.ones(len(y)),wz[:,sz>0]]))
    # A truly constant phenotype has exactly zero centered response and RSS.
    # Unit one is only a coordinate convention for that zero vector.
    ctx=dict(y=wy,sy=float(sy) or 1.,QD=QD,df_raw=len(y)-QD.shape[1]-1)
    if not np.isfinite(A).all():
        return {**ctx,'reason':'noise_panel_missing_on_original_mask'}
    ZA,_=_coordinates(A)
    QA=_basis(np.column_stack([QD,ZA]))
    df=len(y)-QA.shape[1]
    resid=wy-QA@(QA.T@wy)
    rss=float(resid@resid)
    reason=None
    if df<=0:rss=0.
    elif sy>0 and linalg.norm(resid)<=64*np.finfo(float).eps*max(len(y),A.shape[1]+D.shape[1])*linalg.norm(wy):
        reason='noise_scale_unresolved'
    return {**ctx,'QA':QA,'rank':QA.shape[1],'df':df,'rss':rss,'reason':reason}


@lru_cache(maxsize=len(ORDERS))
def _nodes(order):
    z,w=special.roots_legendre(order)
    z=(1+z)*.5
    def beta_cdf(v):return v**3*(10+v*(-15+6*v))
    return beta_cdf(z),beta_cdf(1-z),w/2*30*(z*(1-z))**2


def _quantile(log_tail,means,dev,weights,spikes,upper):
    location=-means if upper else means
    spread=np.where(spikes,1.,dev)
    def cdf(x):
        return float(np.sum(weights*np.where(spikes,x>=0,special.ndtr((x-location)/spread))))
    tail=math.exp(log_tail)
    atom=float(weights[spikes].sum())
    fzero=cdf(0.)
    if fzero-atom<=tail<=fzero:return 0.
    z=float(-special.ndtri_exp(log_tail))
    lo=min(0.,float(np.min(location-z*dev)));hi=max(0.,float(np.max(location+z*dev)))
    # Bisection on the signed binary64 lattice covers the entire representable
    # range, including tiny positive endpoints next to a large zero component.
    for _ in range(2200):
        mid=lo*.5+hi*.5
        if mid==lo or mid==hi:break
        if cdf(mid)>=tail:hi=mid
        else:lo=mid
    return -hi if upper else hi


def _integral(b,se,tau,pi,df,mass,order,*,components=False):
    lower,survival,weights=_nodes(order)
    left=lower<=.5
    draws=np.empty(order)
    draws[left]=2*special.gammaincinv(df/2,lower[left])
    draws[~left]=2*special.gammainccinv(df/2,survival[~left])
    # se is sqrt(R/(nu*q)), and noise SD = se * sqrt(nu / chi-square).
    noise=se*np.sqrt(df/draws)
    if not np.isfinite(noise).all() or np.any(noise<=0):
        raise _Unavailable('unresolved_sampling_variance_nodes')
    sigma=np.hypot(tau[:,None],noise[None,:])
    z=b/sigma
    with np.errstate(over='ignore'):
        logdensity=-math.log(2*math.pi)/2-np.log(sigma)-z*z/2
    logged=logdensity+np.log(weights)[None,:]+np.log(pi)[:,None]
    evidence=special.logsumexp(logged)
    if not np.isfinite(evidence):raise _Unavailable('unresolved_prior_predictive_density')
    log_weights=logged-evidence
    W=np.exp(log_weights)
    frac=tau[:,None]/sigma
    means=frac*frac*b
    sd=frac*noise
    atom=np.broadcast_to(tau[:,None]==0,sd.shape)
    if np.any((~atom)&(sd==0)):raise _Unavailable('unresolved_positive_component_scale')
    if components:
        return W,means,sd,log_weights
    mean=float(np.sum(W*means))
    tail=math.log1p(-mass)-math.log(2)
    lo=_quantile(tail,means,sd,W,atom,False);hi=_quantile(tail,means,sd,W,atom,True)
    pm=min(1.,max(0.,float(W[atom].sum())))
    # The effect prior is proper with finite Gaussian scales independent of
    # variance. Both within-node SDs and node means are bounded, even when
    # the separate inverse-gamma posterior has no finite variance mean.
    root_weight=np.sqrt(W)
    posterior_sd=math.hypot(linalg.norm(root_weight*sd),linalg.norm(root_weight*(means-mean)))
    # The zero component's integral has an independent closed-form Student t
    # density. It detects tail loss even when neighbouring quadrature orders agree.
    spike_gap=None
    if tau[0]==0:
        ref=stats.t.logpdf(b/se,df)-math.log(se)
        numeric=special.logsumexp(logdensity[0]+np.log(weights))
        spike_gap=abs(float(numeric-ref)) if np.isfinite(ref) and np.isfinite(numeric) else math.inf
    return np.array([mean,lo,hi,pm,posterior_sd]),spike_gap


def _posterior(b,se,tau,pi,df,mass):
    unit=max(abs(b),se)
    if unit<=0 or not np.isfinite(unit):raise _Unavailable('unresolved_effect_scale')
    scales=np.array([_convert(t,1.,unit) for t in tau])
    prev=None
    for nodes in ORDERS:
        vals,gap=_integral(b/unit,se/unit,scales,pi,df,mass,nodes)
        if not np.isfinite(vals).all() or vals[1]>vals[2]:
            raise _Unavailable('unresolved_posterior')
        if prev is not None and nodes>=256:
            changes=np.abs(vals-prev)
            if (changes[0]<=3e-5*(1+abs(vals[0])) and np.all(changes[1:3]<=1e-4*(1+np.abs(vals[1:3])))
                    and changes[3]<=5e-5 and changes[4]<=3e-5*(1+vals[4]) and (gap is None or gap<=1e-5)):
                return [_convert(a,unit,1.) for a in vals[:3]]+[float(vals[3]),_convert(vals[4],unit,1.)],nodes,changes.tolist(),gap
        prev=vals
    raise _Unavailable('quadrature_refinement_not_resolved')


@lru_cache(maxsize=1)
def _implementation():
    funcs=(_nodes.__wrapped__,_integral,_quantile,_posterior,_convert)
    text='\n'.join(inspect.getsource(fn).replace('\r\n','\n') for fn in funcs)
    return {'id':'finite_df.cdf-quadrature.v1','sha256':hashlib.sha256(text.encode()).hexdigest(),
            'numpy':np.__version__,'scipy':scipy.__version__}


def _replay(rows,cfg,trait,input_hash,panel_hash):
    fields=('marker_id','identical_observed_columns','sample_mask_sha256','raw_beta','spike_predictive_scale',
            'panel_residual_df','spike_predictive_df','quadrature_nodes','scaled_refinement_changes',
            'spike_log_density_error','posterior_mean','credible_lower','credible_upper','posterior_sd',
            'posterior_spike_probability')
    record={'schema':REPLAY_SCHEMA,'implementation':dict(_implementation()),'input_sha256':input_hash,
            'panel_sha256':panel_hash,'trait':trait,'trait_unit':cfg['trait_unit'],'orientation':'original_genotype_count',
            'panel_source':cfg['panel_source'],'prior_source':cfg['prior_source'],'credible_mass':cfg['credible_mass'],
            'effect_prior_sd':cfg['prior_scales'],'effect_prior_weight':cfg['prior_weights'],
            'variance_prior':cfg.get('variance_prior',{'type':'inverse_variance_reference'}),
            'targets':[r['marker_id'] for r in rows],
            'computed':[{k:r[k] for k in fields} for r in rows if r['status']=='complete'],
            'unavailable':[{'marker_id':r['marker_id'],'reason':r['reason']} for r in rows if r['status']!='complete']}
    record['replay_sha256']=_hash(record)
    return record


def check_followup(envelope):
    if not isinstance(envelope,dict) or set(envelope)!={'schema','replay','direction','delta'} or envelope['schema']!=FOLLOWUP_SCHEMA:
        raise ValueError('A finite-df posterior-value handoff needs its replay record, explicit favourable direction and nonnegative effect threshold')
    rec=envelope['replay']
    if not isinstance(rec,dict) or rec.get('schema')!=REPLAY_SCHEMA:
        raise ValueError('Unsupported finite-df marginal replay schema')
    if rec.get('replay_sha256')!=_hash({k:v for k,v in rec.items() if k!='replay_sha256'}):
        raise ValueError('Marginal replay fields or checksum changed; restore the original result')
    if rec.get('implementation')!=_implementation():
        raise ValueError('This saved marginal requires its recorded numerical implementation and versions; its saved interval summary remains readable')
    if envelope['direction'] not in ('higher','lower') or finite_scalar(envelope['delta'],'delta')<0:
        raise ValueError('Declare higher or lower and a nonnegative threshold in the original effect unit')
    targets=_labels(rec.get('targets'),'replay targets',MAX_TARGETS)
    if not isinstance(rec.get('computed'),list) or not rec['computed']:
        raise ValueError('No computed marginal posterior is available')
    ids=[r['marker_id'] for r in rec['computed']+rec['unavailable']]
    if len(ids)!=len(set(ids)) or set(ids)!=set(targets):
        raise ValueError('Marginal replay target axis is incomplete or duplicated')
    tau=np.asarray(rec['effect_prior_sd'],float)
    pi=np.asarray(rec['effect_prior_weight'],float)
    if (tau.ndim!=1 or not 1<=len(tau)<=MAX_COMPONENTS or pi.shape!=tau.shape or not np.isfinite(tau).all()
            or not np.isfinite(pi).all() or np.any(tau<0) or np.any(tau[1:]<=tau[:-1]) or np.any(pi<=0)
            or abs(math.fsum(pi)-1)>1e-12 or not 0<rec['credible_mass']<1):
        raise ValueError('Invalid saved prior or credibility level')
    for row in rec['computed']:
        nodes=row['quadrature_nodes']
        if (type(nodes) is not int or nodes not in ORDERS[2:] or row['spike_predictive_df']<=0 or
                row['spike_predictive_scale']<=0 or not np.isfinite([row['raw_beta'],row['spike_predictive_scale'],
                row['spike_predictive_df'],row['posterior_mean'],row['credible_lower'],row['credible_upper'],
                row['posterior_sd'],row['posterior_spike_probability']]).all()):
            raise ValueError('Saved marginal is missing its converged quadrature or valid sufficient statistics')
    if sum(r['quadrature_nodes']*len(tau) for r in rec['computed'])>MAX_QUADRATURE_CELLS:
        raise ValueError('Saved marginal replay exceeds the declared quadrature budget')
    return rec


def posterior_value(envelope,config):
    """Reconstruct one complete marginal at a time; never construct a joint model."""
    from exploration_posterior import posterior_value as value_from_components
    rec=check_followup(envelope)
    tau=np.asarray(rec['effect_prior_sd']);pi=np.asarray(rec['effect_prior_weight'])
    sign=1 if envelope['direction']=='higher' else -1
    delta=finite_scalar(envelope['delta'],'delta')
    rows=[]
    for row in rec['computed']:
        b=row['raw_beta'];se=row['spike_predictive_scale'];df=row['spike_predictive_df'];unit=max(abs(b),se)
        expected,nodes,changes,gap=_posterior(b,se,tau,pi,df,rec['credible_mass'])
        saved=[row[k] for k in ('posterior_mean','credible_lower','credible_upper','posterior_spike_probability','posterior_sd')]
        if (nodes!=row['quadrature_nodes'] or not np.allclose(expected,saved,rtol=1e-10,atol=0.)
                or not np.allclose(changes,row['scaled_refinement_changes'],rtol=1e-8,atol=1e-12)
                or (gap is None)!=(row['spike_log_density_error'] is None)
                or gap is not None and not math.isclose(gap,row['spike_log_density_error'],rel_tol=1e-8,abs_tol=1e-12)):
            raise ValueError('The reconstructed marginal failed its saved numerical checks. Its original summary remains readable.')
        scales=np.array([_convert(t,1.,unit) for t in tau])
        W,m,sd,logw=_integral(b/unit,se/unit,scales,pi,df,rec['credible_mass'],nodes,components=True)
        means=sign*m*unit;dev=sd*unit
        if not np.isfinite(means).all() or not np.isfinite(dev).all() or np.any((sd>0)&(dev==0)):
            raise ValueError('Original-unit mixture nodes cannot be represented for posterior-value replay')
        component={'id':_hash([rec['input_sha256'],row['marker_id'],rec['trait']]),'pattern':row['marker_id'],
                   'trait':rec['trait'],'members':row['identical_observed_columns'],'model':METHOD_ID,
                   'direction':envelope['direction'],'delta':delta,'weights':W.ravel(),'means':means.ravel(),'sds':dev.ravel()}
        value=value_from_components({'components':[component]},config)
        rows.extend({**r,'marginal_nodes':int(W.size),'underflowed_positive_weights':int(np.sum((W==0)&np.isfinite(logw)))} for r in value['rows'])
    return {'status':'complete' if not rec['unavailable'] else 'partial','rows':rows,'formula_ids':['N03'],
            'saved_model_settings':[METHOD_ID],'source_replay_sha256':rec['replay_sha256'],
            'effect_unit':rec['trait_unit']+' per original genotype unit','unavailable':rec['unavailable'],
            'interpretation':'Posterior utility from the saved finite-df marginals in the declared favourable direction. No joint dependence reconstructed.'}

def _result_for_marker(ctx,x,cfg,row):
    zx,sx=_coordinates(x)
    if sx==0:raise _Unavailable('constant_target')
    y,scale,QD=ctx['y'],ctx['sy'],ctx['QD']
    if ctx['df_raw']<=0:raise _Unavailable('no_marginal_residual_df')
    v=zx-QD@(QD.T@zx)
    q=float(v@v)
    if linalg.norm(v)<=64*np.finfo(float).eps*len(v)*linalg.norm(zx):
        raise _Unavailable('target_absorbed_by_covariates')
    b=float(v@y)/q
    fitted_residual=y-QD@(QD.T@y)-v*b
    se=float(linalg.norm(fitted_residual))/math.sqrt(ctx['df_raw']*q)
    row.update(raw_beta=_convert(b,scale,sx),raw_marginal_se=_convert(se,scale,sx),
               raw_marginal_df=ctx['df_raw'],residual_genotype_ss=q*float(sx)**2,
               panel_rank=ctx.get('rank'),panel_residual_df=ctx.get('df'))
    if ctx['reason']:raise _Unavailable(ctx['reason'])
    projected=v-ctx['QA']@(ctx['QA'].T@v)
    if linalg.norm(projected)>128*np.finfo(float).eps*max(len(v),ctx['rank'])*linalg.norm(v):
        raise _Unavailable('target_contrast_outside_panel_span')
    rss=ctx['rss']
    row['panel_rss_log']=math.log(rss)+2*math.log(scale) if rss>0 else None
    try:row['panel_rss']=_convert(_convert(rss,scale,1.),scale,1.)
    except _Unavailable:row['panel_rss']=None
    df=ctx['df']
    prior=cfg.get('variance_prior')
    if df>0:row['full_panel_noise_se_plugin']=_convert(math.sqrt(rss/(df*q)),scale,sx)
    if df==0 and prior is None:raise _Unavailable('no_full_panel_residual_df')
    if rss==0 and prior is None:raise _Unavailable('noise_scale_unresolved')
    effective_df=df+2*prior['shape'] if prior else float(df)
    se_res=_convert(math.sqrt(rss/(effective_df*q)),scale,sx)
    prior_scale=_convert(math.sqrt(prior['scale']),math.sqrt(2/effective_df/q),sx) if prior else 0.
    predictive_scale=math.hypot(se_res,prior_scale)
    if predictive_scale<=0 or not math.isfinite(predictive_scale):
        raise _Unavailable('unresolved_effect_scale')
    row.update(variance_information='external_prior_only' if df==0 else 'proper_prior_and_panel_residual' if prior else 'panel_residual_with_reference_prior',
               variance_posterior_shape=effective_df/2,spike_predictive_df=effective_df,spike_predictive_scale=predictive_scale)
    values,nodes,change,spike_error=_posterior(row['raw_beta'],predictive_scale,
        np.asarray(cfg['prior_scales']),np.asarray(cfg['prior_weights']),effective_df,cfg['credible_mass'])
    row.update(status='complete',posterior_mean=values[0],credible_lower=values[1],credible_upper=values[2],
               posterior_spike_probability=values[3],posterior_sd=values[4],quadrature_nodes=nodes,
               scaled_refinement_changes=change,spike_log_density_error=spike_error)


def analyze(payload,config=None,outdir=None):
    samples,markers,panel,targets,trait,X,y,D,pcols,tcols,masks,cfg=validate_input(payload,config)
    signature=lambda col:np.ascontiguousarray(col).tobytes()
    identities={}
    for i,name in enumerate(markers):
        identities.setdefault(signature(X[:,i]),[]).append(name)
    input_hash=_hash(payload)
    panel_hash=_hash({'sample_ids':samples,'panel_marker_ids':panel,
                      'genotype':[[None if not math.isfinite(v) else float(v) for v in row] for row in X[:,pcols]]})
    cache={};results={};cohorts={};rows=[]
    for j,target,mask in zip(tcols,targets,masks):
        mask_key=np.packbits(mask).tobytes()
        if mask_key not in cache:
            ids=[s for s,use in zip(samples,mask) if use]
            identity=_hash(ids)
            cohorts[identity]={'sample_mask_sha256':identity,'n':len(ids),'sample_ids':ids}
            context=_context(y[mask],D[mask],X[np.ix_(mask,pcols)]) if len(ids)>=3 else None
            cache[mask_key]=(identity,context)
        identity,ctx=cache[mask_key]
        key=signature(X[:,j])
        shared=(identity,key)
        if shared not in results:
            row={'sample_mask_sha256':identity,'n':int(mask.sum()),'status':'unavailable',
                 'raw_beta':None,'raw_marginal_se':None,'panel_rss':None,'full_panel_noise_se_plugin':None,
                 'posterior_mean':None,'credible_lower':None,'credible_upper':None,'posterior_spike_probability':None}
            try:
                if ctx is None:raise _Unavailable('insufficient_observed_materials')
                _result_for_marker(ctx,X[mask,j],cfg,row)
            except _Unavailable as exc:row['reason']=str(exc)
            results[shared]=row
        rows.append({**results[shared],'marker_id':target,'identical_observed_columns':identities[key]})
    complete=sum(r['status']=='complete' for r in rows)
    return {'schema':SCHEMA,'method_id':METHOD_ID,'marginal_replay':_replay(rows,cfg,trait,input_hash,panel_hash),
            'status':'complete' if complete==len(rows) else 'partial' if complete else 'unavailable',
            'rows':rows,'tables':{'effect_posteriors':rows,'material_masks':list(cohorts.values())},
            'summary':{'trait':trait,'planned_targets':len(targets),'computed_targets':complete,
                       'unavailable_targets':len(targets)-complete,'distinct_masks':len(cache)},
            'design':{'sample_ids':samples,'panel_marker_ids':panel,'target_marker_ids':targets,
                      'covariate_names':payload.get('covariate_names',[]),'panel_sha256':panel_hash,
                      'input_sha256':input_hash,'encoding':payload['encoding'],'kinship_used':False},
            'parameters':cfg,'interval_type':'pointwise_marginal_posterior_credible_interval',
            'noise_prior':'external_proper_inverse_gamma' if 'variance_prior' in cfg else 'reference_p_sigma_squared_proportional_to_inverse_variance',
            'quadrature':{'orders':list(ORDERS),'minimum_checked_nodes':256,
                          'mean_change_tolerance':3e-5,'endpoint_change_tolerance':1e-4,
                          'spike_probability_tolerance':5e-5,'spike_log_density_tolerance':1e-5,
                          'effect_normalization':'max(abs(raw_beta),spike_predictive_scale)',
                          'rule':'Full inverse-gamma CDF with polynomial change of variables; equal-tail mixture quantiles.'},
            'scope':'Fixed-design marginal mean projection with independent Gaussian errors and an external effect prior. Each posterior conditions on its single slope and panel residual, not the joint LD family.',
            'formulas':FORMULAS,'references':REFERENCES}


