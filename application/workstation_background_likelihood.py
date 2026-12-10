"""Count-rate signals with measured blanks, and conditional background-composition tests."""
import math
import sys

import numpy as np
from scipy import optimize, special, stats

METHOD = "background_likelihood"
REFERENCES = [
    {"title":"Li and Ma, on/off count likelihood","url":"https://doi.org/10.1086/161295"},
    {"title":"Lun et al., EmptyDrops","url":"https://doi.org/10.1186/s13059-019-1662-y"},
    {"title":"Young and Behjati, SoupX","url":"https://doi.org/10.1093/gigascience/giaa151"},
    {"title":"Svensson, droplet technical controls","url":"https://doi.org/10.1038/s41587-019-0379-5"},
]
FORMULAS = [
    r"Y\sim{\rm Pois}(t(s+b)),\ B\sim{\rm Pois}(ub),\quad s,b\ge0",
    r"R(s)=L(s,\hat b_s)/L(\hat s,\hat b),\quad \hat s=\max(0,Y/t-B/u)",
    r"Y\mid Y+B,H_0\sim{\rm Bin}(Y+B,t/(t+u))",
    r"K_j\mid n_j,p_j\sim{\rm Bin}(n_j,p_j),\quad p_j\sim{\rm Beta}(a,b)",
    r"p_{\rm rank}=[1+\sum_{j\in{\cal C}}\mathbf{1}(T_j\ge T_*)]/(1+|{\cal C}|)",
    r"\theta=(p-\rho\pi)/(1-\rho),\quad 0\le\rho<1",
]
CONTEXT = [
    "On/off exposures must use commensurate known units and the same background rate. Conditional enrichment uses a separate panel of exchangeable technical blanks. Technical units must be independent across training, tuning, calibration and test.",
    "Exposure offsets use the same unit in both arms; fitted rate, signed excess and background rate inherit inverse exposure units.",
    "A profile relative likelihood has maximum one. An exact tail probability and a confidence interval have different meanings. A UMI fraction is conditional on library size; it does not identify the total ambient load in a cell.",
]
LOCALES = {
 "zh-Hans":("计数信号与实测背景","读数超出背景多少？少量读数能提供多少证据？","有配对空白时估计净信号；有独立空白文库时检验特征是否富集。","输入样本与空白计数和暴露量，或分开提供拟合、选模、校准空白及目标文库的特征计数和总数。"),
 "zh-Hant":("計數訊號與實測背景","讀數超出背景多少？","估計配對空白的淨訊號，或檢驗相對空白文庫的組成富集。","提供配對計數及觀測量，或各組獨立空白與目標文庫的計數。"),
 "en":("Count signal and measured background","How much signal is supported above a measured background?","Estimate a rate with paired blanks, or test enrichment against independent blank libraries.","Enter counts and exposures, or separate fit, tuning, calibration and target library counts."),
 "es":("Señal de conteo y fondo medido","¿Qué señal excede el fondo medido?","Estime tasas con blancos emparejados o el enriquecimiento frente a bibliotecas de control.","Indique conteos y exposiciones o separe las bibliotecas de ajuste, selección, calibración y análisis."),
 "fr":("Signal de comptage et bruit de fond mesuré","Quelle part du signal dépasse le fond mesuré ?","Estimer un taux avec des blancs appariés ou un enrichissement par rapport à des bibliothèques témoins.","Fournir les comptages et les expositions ou des bibliothèques distinctes pour chaque étape."),
 "ca":("Senyal de recompte i fons mesurat","Quin senyal supera el fons mesurat?","Estimeu taxes amb blancs aparellats o l’enriquiment envers biblioteques de control.","Indiqueu recomptes i exposicions o grups de biblioteques independents."),
 "eu-BI":("Zenbaketa-seinalea eta neurtutako hondoa","Zenbat seinale dago neurtutako hondoaren gainetik?","Estimatu tasa kontrol parekatuekin edo aberastea kontrol-liburutegiekin.","Eman zenbaketak eta esposizioak edo liburutegi independenteen taldeak."),
}

def fields(record, required, optional=()):
    if not isinstance(record,dict) or not set(required)<=record.keys() or record.keys()-set(required)-set(optional):
        raise ValueError("Expected fields: "+", ".join(required))

def name(value):
    if not isinstance(value,str) or not value.strip() or len(value)>256:raise ValueError("Use a nonempty identifier or unit.")
    return value.strip()

def count(value):
    if type(value) is not int or not 0<=value<=2**53-1:raise ValueError("Counts must be nonnegative exact integers.")
    return value

def positive(value):
    if type(value) not in (int,float) or not 0 < value <= sys.float_info.max:
        raise ValueError("Exposures and units must be positive and finite.")
    return float(value)

def interval(n,tail):
    lo=0. if n==0 else stats.gamma.ppf(tail,n)
    return lo,stats.gamma.isf(tail,n+1)

def upper_log_binomial(k,n,p,q=None):
    if k==0:return 0.
    q=1-p if q is None else q
    if not (p>0 and q>0):raise ValueError("Exposure or probability ratio exceeds floating-point range.")
    logp=math.log(p) if p<=.5 else math.log1p(-q)
    if k==n:return n*logp
    value=stats.binom.logsf(k-1,n,p) if p<=.5 else stats.binom.logcdf(n-k,n,q)
    if np.isfinite(value):return float(value)
    # For a very small right tail its mass decreases geometrically after k.
    term=1.;total=1.;j=k
    while j<n:
        ratio=(n-j)/(j+1)*p/q
        if ratio<1 and term*ratio <= (1-ratio)*1e-15*total:break
        term*=ratio;total+=term;j+=1
        if j-k>100000:raise ValueError("The count tail exceeds the supported numerical precision.")
    logmass=stats.binom.logpmf(k,n,p) if p<=.5 else stats.binom.logpmf(n-k,n,q)
    result=float(logmass+math.log(total))
    if not math.isfinite(result) or result>0:raise ValueError("The count tail exceeds the supported numerical precision.")
    return result

def _rate(events,exposure):
    out=float(events)/exposure
    if not math.isfinite(out):raise ValueError("Rate exceeds numerical range; change the exposure units.")
    return out

def _joint_rate(events,t,u):
    scale=max(t,u)
    return _rate(events/(t/scale+u/scale),scale)

def probability(logp):
    numeric=math.exp(logp)
    if numeric>0:return numeric,format(numeric,'.12e')
    log10p=logp/math.log(10);exponent=math.floor(log10p)
    return None,f'{10**(log10p-exponent):.10g}e{exponent}'

def adjust(rows,key):
    """BY in log space; retain extremely small results even after probability underflow."""
    m=len(rows);order=sorted(range(m),key=lambda i:rows[i].get(key,0.))
    penalty=math.log(m)+math.log(math.fsum(1/i for i in range(1,m+1)))
    best=0.
    for rank,idx in reversed(list(enumerate(order,1))):
        best=min(best,rows[idx].get(key,0.)+penalty-math.log(rank))
        if key in rows[idx]:
            q,formatted=probability(best)
            rows[idx].update(q_BY=q,q_BY_scientific=formatted,negative_log10_q_BY=-best/math.log(10))
    for row in rows:row.pop(key,None)

def profile(off,on,t,u,signal):
    """Rate of background at fixed nonnegative signal, with a stable positive quadratic root."""
    average=_joint_rate(on+off,t,u)
    off_rate=_joint_rate(off,t,u)
    scale=max(average,signal)
    if scale==0:return 0.
    h=average/scale-signal/scale
    d=math.hypot(h,2*math.sqrt(off_rate/scale)*math.sqrt(signal/scale))
    if h>=0:return scale*(h/2+d/2)
    return off_rate*(2*(signal/scale)/(d-h))

def paired(payload,config):
    fields(payload,('unit','pairs'));unit=name(payload['unit'])
    fields(config,(),('mode','confidence','return_derived'))
    conf=config.get('confidence',.95)
    if type(conf) not in (float,int) or not .5<=conf<1:raise ValueError("confidence must be between 0.5 and 1 (exclusive at 1).")
    derived=config.get('return_derived',False)
    if type(derived) is not bool:raise ValueError("return_derived must be boolean.")
    pair=payload['pairs']
    if not isinstance(pair,list) or not pair:raise ValueError("At least one sample/blank pair is required.")
    rows=[];curves=[];exports=[];seen=set()
    for rec in pair:
        fields(rec,('id','on','off','on_exposure','off_exposure'),('candidate_rates',))
        ident=name(rec['id'])
        if ident in seen:raise ValueError("Duplicate pair ID.")
        seen.add(ident)
        rates=rec.get('candidate_rates',[])
        if not isinstance(rates,list) or len(rates)>256 or any(type(x) not in (int,float) or not 0<=x<=sys.float_info.max for x in rates):
            raise ValueError("Candidate net rates must be finite and nonnegative.")
        y=count(rec['on']);t=positive(rec['on_exposure'])
        raw=_rate(y,t)
        row=dict(id=ident,on=y,off=rec['off'],on_exposure=t,off_exposure=rec['off_exposure'],raw_rate=raw);rows.append(row)
        if rec['off'] is None and rec['off_exposure'] is None:
            row['status']='background_unmeasured';continue
        m=count(rec['off']);u=positive(rec['off_exposure'])
        if y+m>2**53-1:raise ValueError("The pooled count exceeds exact double-precision integer range.")
        size=max(t,u);a=t/size;d=u/size;p=a/(a+d);q=d/(a+d)
        if not p>0 or not q>0:raise ValueError("Exposure ratio exceeds floating-point range.")
        blank=_rate(m,u);delta=raw-blank;shat=max(0.,delta);bhat=blank if delta>=0 else _joint_rate(m+y,t,u)
        onlo,onhi=interval(y,(1-conf)/4);offlo,offhi=interval(m,(1-conf)/4)
        lo=max(0.,_rate(onlo,t)-_rate(offhi,u));hi=max(0.,_rate(onhi,t)-_rate(offlo,u))
        logp=upper_log_binomial(y,m+y,p,q)
        pv,formatted=probability(logp)
        row.update(status='estimated',blank_rate=m/u,background_rate_mle=bhat,signed_rate_difference=delta,
                   net_rate_mle=shat,net_ci_low=lo,net_ci_high=hi,exact_excess_p=pv,p_scientific=formatted,
                   negative_log10_p=-logp/math.log(10),_logp=logp)
        # Compute relative log likelihood using Poisson deviances; unchanged terms cancel.
        f_on=bhat*t+shat*t;f_off=bhat*u
        for signal in sorted(set([0.,shat,*rates])):
            b=profile(m,y,t,u,signal);onfit=t*b+t*signal;offfit=u*b
            if not math.isfinite(onfit) or not math.isfinite(offfit):raise ValueError("Candidate rate exceeds representable likelihood range.")
            dev=float(special.kl_div(y,onfit)+special.kl_div(m,offfit)
                      -special.kl_div(y,f_on)-special.kl_div(m,f_off))
            if not np.isfinite(dev):raise ValueError("Candidate rate exceeds representable likelihood range.")
            dev=max(0.,dev)
            curves.append(dict(id=ident,net_rate=signal,profile_background_rate=b,log_relative_likelihood=-dev,relative_likelihood=math.exp(-dev)))
        if derived:exports.append(dict(id=ident,raw_rate=y/t,estimated_net_rate=shat,lower=lo,upper=hi,unit=unit))
    adjust(rows,'_logp')
    tables={'paired_count_rates':rows,'profile_likelihood':curves}
    if exports:tables['derived_rates']=exports
    n=sum(r['status']=='estimated' for r in rows)
    summary=dict(mode='paired_counts',unit=unit,pairs=len(rows),estimated=n,confidence=conf,
                 interval='Bonferroni simultaneous Garwood bounds for two Poisson means projected onto nonnegative rate differences.',
                 provenance='Observed on/off counts retained. Relative likelihood is normalized to its maximum.')
    return {'execution_status':'complete' if n==len(rows) else 'partial','summary':summary,'tables':tables}

def model_scores(k,n,model):
    """Normalized log predictive mass, including binomial coefficient."""
    if model['family']=='binomial':
        return stats.binom.logpmf(k,n,model['mean'])
    return stats.betabinom.logpmf(k,n,model['a'],model['b'])

def fit_controls(k,n):
    """Fit overdispersed blanks by likelihood, with the binomial boundary represented explicitly."""
    p=float((sum(map(int,k))+.5)/(sum(map(int,n))+1.)) if (np.all(k==0) or np.all(k==n)) else float(sum(map(int,k))/sum(map(int,n)))
    p=float(np.clip(p,np.nextafter(0.,1.),np.nextafter(1.,0.)))
    simple={'family':'binomial','mean':p}
    if np.all(k==0) or np.all(k==n):return simple,None,'all_training_counts_on_boundary_jeffreys_prediction'
    def objective(v):
        mean=special.expit(v[0]);concentration=np.exp(v[1])
        return -float(np.sum(stats.betabinom.logpmf(k,n,mean*concentration,(1-mean)*concentration)))
    v0=special.logit(p);best=None
    for c0 in (2,50,1000):
        ans=optimize.minimize(objective,[v0,math.log(c0)],method='L-BFGS-B',bounds=((-30,30),(-10,16)))
        if ans.success and np.isfinite(ans.fun) and (best is None or ans.fun<best.fun):best=ans
    if best is None:return simple,None,'overdispersion_optimizer_failed'
    if best.x[1]>=16-1e-4:return simple,None,'binomial_boundary'
    m=float(special.expit(best.x[0]));c=float(math.exp(best.x[1]))
    return simple,dict(family='beta_binomial',mean=m,a=m*c,b=(1-m)*c,concentration=c),'interior_or_bounded_fit'

def composition(payload,config):
    fields(config,(),('mode','mixture_bounds'))
    fields(payload,('feature','unit','libraries'));feature=name(payload['feature']);unit=name(payload['unit'])
    if not isinstance(payload['libraries'],list) or not payload['libraries']:raise ValueError("Independent control and target libraries are required.")
    groups={role:[] for role in ('fit','tune','calibrate','target')};ids=set();batch={};declared=set()
    unit_roles={};unit_ids={};explicit_units=set()
    bounds=config.get('mixture_bounds')
    if bounds is not None:
        fields(bounds,('rho','blank_fraction','source','confidence'))
        name(bounds['source'])
        for key in ('rho','blank_fraction'):
            pair=bounds[key]
            if not isinstance(pair,list) or len(pair)!=2 or not all(type(x) in (int,float) for x in pair) or not 0<=pair[0]<=pair[1]<=1:
                raise ValueError("Supply ordered bounds between 0 and 1.")
        if bounds['rho'][1]>=1:raise ValueError("At 100% ambient load the endogenous composition is unidentified.")
        if type(bounds['confidence']) not in (int,float) or not .5<=bounds['confidence']<1:raise ValueError("Invalid conditional confidence level.")
    for rec in payload['libraries']:
        fields(rec,('id','role','count','total'),('batch','independent_unit'))
        i=name(rec['id']);role=rec['role'];k=count(rec['count']);n=count(rec['total'])
        if i in ids or not isinstance(role,str) or role not in groups or n<=0 or k>n:raise ValueError("Check independent IDs, roles, counts and positive library totals.")
        uid=name(rec.get('independent_unit',i));explicit_units.add('independent_unit' in rec)
        if uid in unit_roles and (role!='target' or unit_roles[uid]!='target'):
            raise ValueError("Each independent control unit may appear only once and must be disjoint from targets.")
        unit_roles[uid]=role;unit_ids[i]=uid
        ids.add(i);groups[role].append((i,k,n));declared.add('batch' in rec);batch[i]=name(rec.get('batch','unlabelled'))
    if len(declared)>1:raise ValueError('Supply batch labels for all libraries or omit the field for all.')
    if len(explicit_units)>1:raise ValueError('Supply independent_unit for every library or omit it for all.')
    if len(groups['fit'])<3 or not groups['tune'] or not groups['calibrate'] or not groups['target']:
        raise ValueError("Supply at least three fit controls and at least one independent tune, calibration and target library.")
    def data(role):return tuple(np.array(v,dtype=np.int64) for v in zip(*[r[1:] for r in groups[role]]))
    k,n=data('fit');b,bb,why=fit_controls(k,n)
    kt,nt=data('tune');models=[b]+([bb] if bb else [])
    scores=[]
    for model in models:
        log_mass=model_scores(kt,nt,model)
        valid=np.isfinite(log_mass).all() and np.all(log_mass<=1e-12)
        scores.append(float(np.mean(np.minimum(0.,log_mass))) if valid else None)
    usable=[idx for idx,value in enumerate(scores) if value is not None]
    if not usable:raise ValueError("Library counts exceed the predictive likelihood's numerical precision.")
    selected=models[max(usable,key=lambda idx:scores[idx])]
    # Strict tail ordering for binomial even when scipy's floating-point survival function underflows.
    def score(r):
        _,k,n=r
        if selected['family']=='binomial':return -upper_log_binomial(k,n,selected['mean'])
        # A variance-standardized score avoids ill-conditioned beta-binomial tail subtraction.
        p=selected['mean'];c=selected['concentration']
        return (k-n*p)/math.sqrt(n*p*(1-p)*(n+c)/(1+c))
    reference={}
    for r in groups['calibrate']:reference.setdefault(batch[r[0]],[]).append(score(r))
    reference={b:np.sort(vals) for b,vals in reference.items()}
    rows=[];sensitivity=[]
    for r in groups['target']:
        i,k,n=r;v=score(r);cal=reference.get(batch[i]);observed=k/n
        row=dict(id=i,feature=feature,batch=batch[i],independent_unit=unit_ids[i],count=k,total=n,observed_fraction=observed,
                 fitted_blank_fraction=selected['mean'],signed_fraction_difference=observed-selected['mean'],ranking_score=v)
        rows.append(row)
        if cal is None:
            row.update(status='target_batch_has_no_calibration_blanks',rank_p=None,calibration_blanks=0)
        else:
            p=(1+len(cal)-int(np.searchsorted(cal,v,side='left')))/(1+len(cal))
            row.update(status='calibrated',rank_p=p,_logp=math.log(p),calibration_blanks=len(cal))
        if bounds:
            tail=(1-bounds['confidence'])/2
            low=0. if k==0 else stats.beta.ppf(tail,k,n-k+1)
            high=1. if k==n else stats.beta.isf(tail,k+1,n-k)
            corners=[pi+(v-pi)/(1-rho) for v in (low,high) for rho in bounds['rho'] for pi in bounds['blank_fraction']]
            lower=max(0.,min(corners));upper=min(1.,max(corners))
            sensitivity.append(dict(id=i,source=bounds['source'],observed_fraction=observed,
                conditional_fraction_low=low,conditional_fraction_high=high,
                compatible=lower<=upper,endogenous_lower=lower if lower<=upper else None,endogenous_upper=upper if lower<=upper else None))
    adjust(rows,'_logp')
    summary=dict(mode='blank_composition',unit=unit,feature=feature,role_counts={k:len(v) for k,v in groups.items()},
                 fitted_model=selected,fit_diagnostic=why,calibration_resolution_by_batch={b:1/(1+len(val)) for b,val in reference.items()},
                 matched_targets=sum(r['status']=='calibrated' for r in rows),
                 independence_basis='declared independent_unit' if True in explicit_units else 'declared library IDs',
                 rank_assumption='Within each calibration batch, null targets and calibration blanks must have exchangeable scores, including comparable depth, chemistry and selection. Role and batch labels alone cannot establish this.',
                 interpretation='Feature enrichment relative to comparable blanks. No per-cell ambient load or corrected count is identified.')
    tables={'target_enrichment':rows,'blank_model_selection':[dict(**m,mean_tuning_log_probability=val,selected=m is selected) for m,val in zip(models,scores)]}
    if bounds:
        summary['mixture_bounds']=bounds
        tables['endogenous_fraction_sensitivity']=sensitivity
    status='complete' if summary['matched_targets']==len(rows) else 'partial'
    return {'execution_status':status,'summary':summary,'tables':tables}

def run(payload,config):
    if config.get('mode','paired_counts')=='blank_composition':return composition(payload,config)
    if config.get('mode','paired_counts')=='paired_counts':return paired(payload,config)
    raise ValueError("Select paired_counts or blank_composition.")

EXAMPLE={'config':{'mode':'paired_counts'},'payload':{'unit':'events / minute','pairs':[
    {'id':'sample A','on':12,'off':3,'on_exposure':1.,'off_exposure':2.,'candidate_rates':[2,5,10]},
    {'id':'sample B','on':1,'off':5,'on_exposure':1.,'off_exposure':2.}]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],question_en=LOCALES['en'][1],scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

