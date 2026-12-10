"""Interpret effect magnitudes on the reported scale using an explicit practical margin."""
import math
import numpy as np
from scipy import special,stats

METHOD='effect_relevance'
REFERENCES=[
 {'title':'Schuirmann, two one-sided equivalence tests','url':'https://pubmed.ncbi.nlm.nih.gov/3450848/'},
 {'title':'Kruschke, Bayesian practical equivalence','url':'https://doi.org/10.1177/2515245918771304'},
 {'title':'Stephens, adaptive shrinkage and false sign rates','url':'https://doi.org/10.1093/biostatistics/kxw041'},
]
FORMULAS=[
 r"I_{1-\alpha}=\hat\beta\pm t_{1-\alpha/2,\nu}{\rm SE},\quad |\beta|<\delta",
 r"p_{\rm eq}=\max\{\bar F_\nu((\hat\beta+\delta)/{\rm SE}),F_\nu((\hat\beta-\delta)/{\rm SE})\}",
 r"\Pr(\beta<-\delta\mid D),\quad\Pr(|\beta|\le\delta\mid D),\quad\Pr(\beta>\delta\mid D)",
 r"R(a)=\sum_{h\in\{-,0,+\}}L(a,h)\Pr(h\mid D)",
 r"p_{\rm replicate,+}=\max\{p_{1,+},p_{2,+}\},\quad p_{\rm replicate,-}=\max\{p_{1,-},p_{2,-}\}",
]
CONTEXT=['β is a signed effect relative to a prespecified reference; SE is its sampling standard error; δ is a practical margin chosen before seeing the effect.',
         'Effect, standard error, margin and prior SD must share the same unit. Posterior masses and adjusted test probabilities are dimensionless.',
         'Valid sampling uncertainty and homologous effects across cohorts. Normal priors use a stated Gaussian observation approximation. Supplied posterior draws or atoms retain the model assumptions of their source.']
LOCALES={
'zh-Hans':('效应大小与实际意义','效应是否大到值得关注，现有精度足以分辨吗？','用研究阈值比较效应、等效区间、后验支持和独立复现。','提供估计值、标准误、自由度和有实际含义的阈值。可另给独立复现、已有后验或决策代价。'),
'zh-Hant':('效應大小與實際意義','效應是否大到值得關注？','比較效應、等效區間、後驗支持及獨立驗證。','提供估計值、標準誤、自由度與有實際意義的閾值。'),
'en':('Effect size and practical relevance','Is the effect large enough to matter, and sufficiently well measured?','Compare effects with a practical margin, posterior mass and independent replication.','Supply signed effects, SEs, degrees of freedom and a meaningful margin in the same unit.'),
'fr':('Taille d’effet et portée pratique','L’effet dépasse-t-il une différence pertinente ?','Examiner les intervalles, l’équivalence et la réplication indépendante.','Fournir les estimations, erreurs-types, degrés de liberté et une marge en unités du trait.'),
'es':('Tamaño del efecto y relevancia práctica','¿El efecto supera una diferencia relevante?','Evalúe intervalos, equivalencia y replicación independiente.','Indique los efectos, errores estándar, grados de libertad y margen en las mismas unidades.'),
'ca':('Mida de l’efecte i rellevància pràctica','L’efecte supera una diferència rellevant?','Compareu intervals, equivalència i replicació independent.','Indiqueu efectes, errors estàndard, graus de llibertat i marge en les mateixes unitats.'),
'eu-BI':('Efektuaren tamaina eta garrantzi praktikoa','Efektuak alderik garrantzitsuena gainditzen al du?','Alderatu tarteak, baliokidetasuna eta erreplikazio independentea.','Eman efektua, errore estandarra, askatasun-graduak eta atalasea unitate berean.'),
}
STATES=('below','within','above')
def finite(x):
    if type(x) not in (float,int) or not math.isfinite(x):raise ValueError('Provide a finite number.')
    return float(x)

def name(s):
    if type(s)!=str or not s.strip() or len(s)>256:raise ValueError('Use a nonempty name or unit.')
    return s.strip()

def standardized_difference(x,reference,se):
    """Subtract in original units, including opposite-signed large finite values."""
    difference=x-reference
    if math.isfinite(difference):
        return difference/se
    return x/se-reference/se

def zero_effect_tail(estimate,se,df):
    """Preserve the logarithm when a two-sided probability rounds to zero."""
    z=abs(estimate)/se
    p=float(2*(special.ndtr(-z) if df is None else special.stdtr(df,-z)))
    if p>=1e-250:
        return p,math.log10(p),'finite'
    if df is None:
        logp=float(special.log_ndtr(-z))+math.log(2)
    else:
        from joint_hyperprior import _student_log_small_tail
        logp=float(_student_log_small_tail(abs(estimate),se,df))+math.log(2)
    return (p,logp/math.log(10),'finite' if p else 'below_probability_range') if math.isfinite(logp) else (p,None,'below_log_range')

def probabilities(estimate,se,df,delta):
    law=stats.norm if df is None else stats.t(df)
    low=standardized_difference(estimate,-delta,se);high=standardized_difference(estimate,delta,se)
    return float(law.sf(high)),float(law.cdf(low)),float(max(law.sf(low),law.cdf(high)))

def holm(values):
    p=np.array(values,float);order=np.argsort(p,kind='stable');out=np.zeros_like(p)
    out[order]=np.minimum(1.,np.maximum.accumulate(p[order]*np.arange(len(p),0,-1)))
    return out.tolist()

def sample(record):
    b=finite(record['estimate']);s=finite(record['se'])
    if s<=0:raise ValueError('SE must be positive; a zero SE cannot establish certainty.')
    df=record.get('df')
    if df is not None:
        df=finite(df)
        if df<=0:raise ValueError('df must be positive or null for a Gaussian approximation.')
    return b,s,df

def posterior(record,delta,prior):
    supplied=record.get('posterior')
    if supplied is not None:
        if prior is not None:raise ValueError('Use the upstream posterior or a new normal prior for an effect.')
        if not isinstance(supplied,dict) or set(supplied)-{'values','weights','source'}:raise ValueError('Invalid posterior.')
        source=name(supplied.get('source'));raw=supplied.get('values')
        if not isinstance(raw,list) or not raw:raise ValueError('Supply posterior draws or atoms.')
        v=np.array([finite(x) for x in raw])
        weights=supplied.get('weights',[1.]*len(v))
        if not isinstance(weights,list) or len(weights)!=len(v):raise ValueError('One weight per posterior value is required.')
        w=np.array([finite(x) for x in weights])
        if np.any(w<0) or w.max()<=0:raise ValueError('Posterior weights must be nonnegative with positive total.')
        w/=w.max();w/=w.sum()
        return source,[float(w[v< -delta].sum()),float(w[np.abs(v)<=delta].sum()),float(w[v>delta].sum())]
    if prior is None:return None,None
    b,s,_=sample(record)
    larger=max(prior,s);smaller=min(prior,s)
    norm=1.+(smaller/larger)**2
    # Combining exponents before multiplication preserves small shrinkage weights
    # whose product with a large finite estimate is still representable.
    mb,eb=math.frexp(b);mp,ep=math.frexp(prior);ml,el=math.frexp(larger)
    mu=math.ldexp(mb*(mp/ml)**2/norm,eb+2*(ep-el));sd=smaller/math.sqrt(norm)
    if sd<=0:raise ValueError('Rescale the trait to represent the posterior standard deviation.')
    l=standardized_difference(-delta,mu,sd);h=standardized_difference(delta,mu,sd)
    below=float(special.ndtr(l));above=float(special.ndtr(-h))
    # Difference on the smaller tail preserves mass when an interval is far from the posterior center.
    center=mu/sd;halfwidth=delta/sd
    if math.isfinite(center) and halfwidth*(1+abs(center))<1e-7:
        # Midpoint integration has relative curvature error below 2e-15 here.
        logmass=math.log(2)+math.log(delta)-math.log(sd)-.5*center*center-.5*math.log(2*math.pi)
        within=math.exp(logmass)
    elif l>=0:within=float(special.ndtr(-l)-special.ndtr(-h))
    elif h<=0:within=float(special.ndtr(h)-special.ndtr(l))
    else:within=float(.5*(special.erf(h/math.sqrt(2))-special.erf(l/math.sqrt(2))))
    return 'Gaussian likelihood; zero-centered normal prior', [below,max(0.,within),above]

def run(payload,config):
    if not isinstance(payload,dict) or set(payload)!={'unit','effects'}:raise ValueError('Provide a unit and effect records.')
    if not isinstance(config,dict) or set(config)-{'confidence','threshold','threshold_source','prior_sd','loss'}:raise ValueError('Unknown effect settings.')
    unit=name(payload['unit']);delta=None if config.get('threshold') is None else finite(config['threshold']);level=finite(config.get('confidence',.95));alpha=1-level
    if (delta is not None and delta<=0) or not .5<level<1:raise ValueError('Use a positive, scientifically defined threshold and confidence between 0.5 and 1.')
    source=name(config.get('threshold_source','user-specified margin'))
    prior=config.get('prior_sd')
    if delta is None and set(config)-{'confidence','threshold'}:raise ValueError('A practical margin is required for region probabilities or decisions.')
    if prior is not None and finite(prior)<=0:raise ValueError('prior_sd must be positive.')
    loss=config.get('loss')
    if loss is not None:
        if not isinstance(loss,dict) or not loss:raise ValueError('Supply action names with three losses in below/within/above order.')
        for act,cost in loss.items():
            name(act)
            if not isinstance(cost,list) or len(cost)!=3 or any(finite(x)<0 for x in cost):raise ValueError('Use three nonnegative costs per action.')
    effects=payload['effects']
    if not isinstance(effects,list) or not effects:raise ValueError('One or more independent effect summaries are required.')
    seen=set();rows=[];claims=[];repclaims=[];replicate=[];mass=[];risks=[]
    for e in effects:
        if not isinstance(e,dict) or not {'id','se','estimate'}<=set(e) or set(e)-{'id','se','estimate','df','posterior','replication'}:raise ValueError('Invalid effect record.')
        k=name(e['id'])
        if k in seen:raise ValueError('Duplicate effect ID.')
        seen.add(k);b,s,df=sample(e);law=stats.norm if df is None else stats.t(df)
        ci=float(law.isf(alpha/2))*s;tost_ci=float(law.isf(alpha))*s
        if not all(math.isfinite(x) for x in (b-ci,b+ci)):raise ValueError('Effect interval exceeds numeric limits.')
        if delta is None:
            if e.get('posterior') is not None or e.get('replication') is not None:raise ValueError('Specify a margin to evaluate posterior regions or replicated threshold claims.')
            rows.append(dict(id=k,estimate=b,se=s,df=df,unit=unit,margin=None,ci_low=b-ci,ci_high=b+ci,
                             minimum_magnitude_supported_by_two_sided_interval=max(0.,abs(b)-ci),
                             minimum_symmetric_equivalence_margin_nominal=abs(b)+tost_ci,conclusion='magnitude_only'))
            continue
        pp=probabilities(b,s,df,delta);claims.extend(pp)
        zero_p,log10_p,tail_status=zero_effect_tail(b,s,df)
        rows.append(dict(id=k,estimate=b,se=s,df=df,unit=unit,margin=delta,ci_low=b-ci,ci_high=b+ci,
                         equivalence_ci_low=b-tost_ci,equivalence_ci_high=b+tost_ci,
                         minimum_magnitude_supported_by_two_sided_interval=max(0.,abs(b)-ci),
                         minimum_symmetric_equivalence_margin_nominal=abs(b)+tost_ci,
                         zero_effect_p=zero_p,zero_effect_log10_p=log10_p,zero_effect_p_numeric_status=tail_status,
                         above_p=pp[0],below_p=pp[1],equivalence_p=pp[2]))
        evidence,probs=posterior(e,delta,prior)
        if probs is not None:
            mass.append(dict(id=k,source=evidence,**dict(zip(STATES,probs))))
        if loss:
            if probs is None:raise ValueError('Expected loss requires a supplied posterior or explicit prior_sd.')
            costs=[float(np.dot(v,probs)) for v in loss.values()]
            best=min(costs)
            risks.extend(dict(id=k,action=a,expected_loss=r,minimizes_loss=(r==best)) for a,r in zip(loss,costs))
        rr=e.get('replication')
        if rr is not None:
            if not isinstance(rr,dict) or not {'source','estimate','se','independent'}<=set(rr) or set(rr)-{'source','estimate','se','df','independent'} or rr['independent'] is not True:
                raise ValueError('Replication requires an independent, harmonized estimate and its source.')
            name(rr['source']);b2,s2,d2=sample(rr);p2=probabilities(b2,s2,d2,delta)
            conj=[max(pp[i],p2[i]) for i in (0,1,2)];repclaims.extend(conj)
            replicate.append(dict(id=k,source=rr['source'],replication_estimate=b2,replication_se=s2,replication_df=d2,
                                  difference=b2-b,difference_se=math.hypot(s2,s),replicated_above_p=conj[0],replicated_below_p=conj[1],replicated_equivalence_p=conj[2]))
    def decisions(records,raw,prefix):
        adjusted=holm(raw)
        for j,row in enumerate(records):
            vals=adjusted[3*j:3*j+3];states=('above','below','within')
            row.update({prefix+k+'_holm':v for k,v in zip(states,vals)})
            passed=[k for k,v in zip(states,vals) if v<=alpha]
            row[prefix+'conclusion']=passed[0] if len(passed)==1 else 'unresolved'
    if delta is not None:decisions(rows,claims,'')
    if replicate:decisions(replicate,repclaims,'replicated_')
    tables={'effect_intervals':rows}
    if replicate:tables['replication']=replicate
    if mass:tables['posterior_regions']=mass
    if risks:tables['action_losses']=risks
    return dict(execution_status='complete',summary=dict(unit=unit,threshold=delta,threshold_source=source if delta is not None else None,confidence=level,
        equivalence_interval_level=1-2*alpha,effects=len(rows),holm_claims=len(claims),replication_claims=len(repclaims),
        prior_sd=prior,loss_state_order=list(STATES),unresolved=sum(r['conclusion']=='unresolved' for r in rows)),tables=tables)
def attach(result,config,unit,ident,estimate,se,df):
    if estimate is None or se is None or se<=0 or df is None or df<=0:
        result['summary']['practical_relevance']={'status':'sampling_uncertainty_unavailable'}
        return
    out=run({'unit':unit,'effects':[dict(id=ident,estimate=estimate,se=se,df=df)]},config)
    result['summary']['practical_relevance']=out['summary']
    result['tables'].update(out['tables'])

EXAMPLE={'config':{'threshold':.1,'confidence':.95,'threshold_source':'illustrative margin'},'payload':{'unit':'mm','effects':[
 {'id':'E1','estimate':.24,'se':.03,'df':55},{'id':'E2','estimate':.03,'se':.005,'df':55},
 {'id':'E3','estimate':.22,'se':.16,'df':18}]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],question_en=LOCALES['en'][1],scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

