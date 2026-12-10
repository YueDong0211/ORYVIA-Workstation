"""Neutral-drift leaf counts and posterior uncertainty along a specified three-node path."""
import math
import numpy as np
from scipy import integrate, special, stats

METHOD = 'ancestral_variance'
REFERENCES = [
    {'title':'Kingman, The coalescent (1982)','url':'https://doi.org/10.1016/0304-4149(82)90011-4'},
    {'title':'Ethier and Griffiths, The transition function of a Fleming–Viot process (1993)','url':'https://doi.org/10.1214/aop/1176989131'},
]
FORMULAS = [
    r'F=\mathbb E[1-e^{-T}]=\tau/(1+\tau),\quad \mathrm{Var}(Y)=np(1-p)[1+(n-1)F]',
    r'P(K=k)=\frac{1}{1+\tau {k\choose 2}}\prod_{j=k+1}^n\frac{\tau {j\choose 2}}{1+\tau {j\choose 2}}',
    r'\kappa(t)=[\exp(t)-1]^{-1},\quad Y\mid T=t\sim\mathrm{BetaBinomial}(n,p\kappa,(1-p)\kappa)',
    r'\mathrm{Cov}(D)=\mathbb E_h\mathbb E_{\ell|h}[\mathrm{Cov}(D|h,\ell)]+\mathbb E_h[\mathrm{Cov}_{\ell|h}(\mathbb E[D|h,\ell])]+\mathrm{Cov}_h(\mathbb E[D|h])',
    r'\mathrm{Var}(D_1+D_2)=\mathrm{Var}(D_1)+\mathrm{Var}(D_2)+2\,\mathrm{Cov}(D_1,D_2)',
    r'\mathrm{TV}(u,v)=\tfrac12\sum_c |p_{vc}-p_{uc}|,\quad \mathrm{TV}(\mathbb E[p])\leq\mathbb E[\mathrm{TV}(p)]',
]
CONTEXT = [
    'p: parental allele frequency; n: sampled gene copies; Y: leaf allele count; T: random branch time with mean τ; K: ancestral lineages; κ: endpoint concentration; D: adjacent frequency increments; h, ℓ: history and conditional particle.',
    'Time uses pairwise coalescent units. Frequencies, F, TV and weights are dimensionless. Count variance is in copies squared. Path covariance is in squared frequencies; multiply by 10,000 for squared percentage points.',
    'No mutation or selection, the pairwise coalescence rate is one, and the two kernels share the same independent exponential clock and conditionally independent leaf sampling. Histories use final posterior masses on matched directed paths. Joint draws or full conditional cross-node moments are required for total covariance. Nonlinear mean TV and direction probabilities require joint draws.',
]
LOCALES = {
 'zh-Hans':('祖先频率与漂变方差','漂变方差相同的分支能产生多不一样的计数？两段连续变化会如何抵消？','比较中性分支计数分布，分解共同祖先路径的后验协方差。','输入样本数、父节点频率和平均漂变时间，或同一路径上的联合粒子与历史权重。'),
 'zh-Hant':('祖先頻率與漂變變異數','漂變變異數相同時，計數分布相差多少？相鄰兩段變化如何抵消？','比較中性分支計數分布，分解共同祖先路徑的後驗共變異數。','輸入樣本數、父節點頻率和平均漂變時間，或同一路徑的聯合粒子與歷史權重。'),
 'en':('Ancestral frequencies and drift variance','How do neutral count distributions differ at matched variance, and do adjacent changes cancel?','Compare neutral branch predictions and partition covariance along a shared ancestral path.','Supply leaf sample size, parental frequencies and mean drift time, or joint particles and posterior history weights on one path.'),
 'fr':('Fréquences ancestrales et variance de dérive','À variance égale, comment les distributions des comptages diffèrent-elles et les variations successives se compensent-elles ?','Comparer les prévisions neutres et décomposer la covariance le long d’un trajet ancestral.','Indiquer l’effectif, les fréquences parentales et le temps moyen de dérive, ou des particules conjointes avec les poids des histoires.'),
 'es':('Frecuencias ancestrales y varianza de deriva','Con la misma varianza, ¿cómo difieren los recuentos y en qué medida se compensan los cambios sucesivos?','Comparar predicciones neutrales y descomponer la covarianza en una trayectoria ancestral compartida.','Indique tamaño muestral, frecuencias parentales y tiempo medio de deriva, o partículas conjuntas con pesos por historia.'),
 'eu-BI':('Arbasoen maiztasunak eta jitoaren bariantza','Bariantza berdinerako, nola aldatzen dira zenbaketak eta elkarren segidako aldaketak?','Alderatu adar neutroen iragarpenak eta deskonposatu arbasoen ibilbideko kobariantza.','Eman lagin-tamaina, guraso-maiztasunak eta batez besteko jito-denbora, edo partikula bateratuak eta historien pisuak.'),
 'ca':('Freqüències ancestrals i variància de deriva','Amb la mateixa variància, com difereixen els recomptes i fins a quin punt es compensen els canvis successius?','Compara les prediccions neutrals i descompon la covariància en un trajecte ancestral compartit.','Indiqueu la mida mostral, les freqüències parentals i el temps mitjà de deriva, o partícules conjuntes amb els pesos de les històries.'),
}


def real(x, name, low=None, high=None):
    if isinstance(x,bool) or not isinstance(x,(int,float)) or not math.isfinite(x) or (low is not None and x<low) or (high is not None and x>high):
        raise ValueError(f'Invalid {name}')
    return float(x)


def lineage_mass(n,tau):
    weights=np.zeros(n+1)
    active=1.
    for k in range(n,1,-1):
        a=tau*(k*(k-1)/2.)
        stop=1./(1.+a)
        weights[k]=active*stop
        active*=a/(1.+a) if a<1. else 1.-stop
    weights[1]=active
    return weights


def wf_counts(n,p,weights):
    # At size k a newly injected family model has k single-lineage families. Growing
    # an urn by copying a uniformly chosen leaf yields uniform ordered compositions.
    mass=np.zeros(1)
    for k in range(1,n+1):
        if k==1:
            mass=np.zeros(2)
        else:
            copy=np.arange(k,dtype=float)/(k-1)
            next_mass=np.zeros(k+1)
            next_mass[:-1]=mass*(1.-copy)
            next_mass[1:]+=mass*copy
            mass=next_mass
        if weights[k]:mass+=weights[k]*stats.binom.pmf(np.arange(k+1),k,p)
    return mass


def endpoint_counts(n,p,t):
    if t==0.:return stats.binom.pmf(np.arange(n+1),n,p)
    z=math.exp(-t);u=-math.expm1(-t)
    if z==0.:return np.r_[1.-p,np.zeros(n-1),p]
    # Scaled rising-factor recurrence avoids subtracting two enormous log-gamma
    # values at small times; logaddexp also covers tiny p times tiny exp(-t).
    j=np.arange(n,dtype=float)
    with np.errstate(divide='ignore'):
        log_num=np.logaddexp(math.log(p)-t,np.log(j)+math.log(u))
        log_den=np.logaddexp(math.log1p(-p)-t,np.log(n-1-j)+math.log(u))
    log_ratio=np.log(n-j)-np.log(j+1)+log_num-log_den
    logp=np.r_[0.,np.cumsum(log_ratio)]
    return np.exp(logp-special.logsumexp(logp))


def mixed_endpoint(n,p,tau):
    if not tau:return stats.binom.pmf(np.arange(n+1),n,p),0.
    points=sorted({math.exp(-t/tau) for t in (.001,.01,.1,1.,6.,32.) if t/tau<745.} - {0.,1.})
    def value(u):
        if u<=0:return np.r_[1.-p,np.zeros(n-1),p]
        return endpoint_counts(n,p,-tau*math.log(u))
    masses,error,detail=integrate.quad_vec(value,0.,1.,points=points,norm='max',epsabs=2e-12,epsrel=1e-11,limit=320,full_output=True)
    if not detail.success and error>1e-10:raise ArithmeticError('Endpoint integration did not converge')
    return masses,float(error)


def normalized_count_tails(mass):
    """Return the PMF and inclusive upper tails using the same total mass."""
    tails = np.empty_like(mass)
    total = 0.0
    correction = 0.0
    for count in range(len(mass) - 1, -1, -1):
        value = float(mass[count])
        updated = total + value
        # Neumaier summation keeps small probabilities when a large mass enters.
        if total >= value:
            correction += (total - updated) + value
        else:
            correction += (value - updated) + total
        total = updated
        tails[count] = total + correction
    scale = tails[0]
    return mass / scale, tails / scale


def leaf(payload):
    n=payload.get('sample_size')
    if type(n)!=int or not 1<=n<=2048:raise ValueError('Exact leaf-count calculation accepts sample_size 1–2048')
    tau=real(payload.get('mean_drift'),'mean drift time',0.)
    grid=payload.get('parent_frequencies')
    if not isinstance(grid,list) or not grid:raise ValueError('Provide parent_frequencies')
    grid=[real(p,'parent frequency',0.,1.) for p in grid]
    if len(set(grid))!=len(grid):raise ValueError('Duplicate parental frequencies')
    observed=payload.get('observed_count')
    if observed is not None and (type(observed)!=int or not 0<=observed<=n):raise ValueError('Invalid observed count')
    F=tau/(1.+tau);weights=lineage_mass(n,tau);x=np.arange(n+1)
    if abs(weights.sum()-1.)>1e-10:raise ArithmeticError('Lineage masses do not sum to one')
    rows=[];checks=[];largest=0.
    for p in grid:
        if p in (0.,1.):
            wf=np.zeros(n+1);wf[n if p else 0]=1.;ep=wf.copy();error=0.
        else:
            wf=wf_counts(n,p,weights);ep,error=mixed_endpoint(n,p,tau)
        target_var=n*p*(1.-p)*(1.+(n-1)*F)
        for arr in (wf,ep):
            if not np.isfinite(arr).all() or min(arr)<0 or abs(arr.sum()-1)>1e-9 or abs(arr@x-n*p)>1e-8*n or abs(arr@((x-n*p)**2)-target_var)>1e-8*n*n:
                raise ArithmeticError('Count moment check failed')
        wf,cu1=normalized_count_tails(wf)
        ep,cu2=normalized_count_tails(ep)
        d=ep-wf
        largest=max(largest,float(np.max(abs(d))))
        row=dict(parent_frequency=p,normalized_branch_variance=F,expected_count=n*p,theory_count_variance=target_var,wf_count_variance=float(wf@((x-n*p)**2)),endpoint_count_variance=float(ep@((x-n*p)**2)),quadrature_error=error,total_variation=float(abs(d).sum()/2),max_absolute_mass_gap=float(np.max(abs(d))))
        if observed is not None:row.update(observed_count=observed,wf_tail_atleast_observed=float(cu1[observed]),endpoint_tail_atleast_observed=float(cu2[observed]))
        checks.append(row)
        for i in range(n+1):
            log_ratio=math.log(ep[i])-math.log(wf[i]) if min(ep[i],wf[i])>0. else None
            rows.append(dict(parent_frequency=p,count=i,wf_probability=float(wf[i]),endpoint_probability=float(ep[i]),endpoint_minus_wf=float(d[i]),log_endpoint_to_wf=log_ratio,wf_upper_tail=float(cu1[i]),endpoint_upper_tail=float(cu2[i])))
    summary={'mode':'leaf_counts','sample_size':n,'mean_drift':tau,'normalized_branch_variance':F,'max_absolute_mass_gap_on_input_grid':largest}
    if 'preceding_mean_drift' in payload:
        before=real(payload['preceding_mean_drift'],'preceding mean drift time',0.)
        prior=before/(1.+before);increase=F/(1.+before);total=prior+increase
        summary.update(preceding_F=prior,terminal_increment_F=increase,cumulative_F=total,terminal_share_of_cumulative_F=increase/total if total else None)
    return {'execution_status':'complete','summary':summary,'tables':{'leaf_counts':rows,'count_moments':checks,'coalescent_lineages':[{'lineages':k,'probability':float(weights[k])} for k in range(1,n+1)]}}


def vector(values,size,name):
    if not isinstance(values,list) or len(values)!=size:raise ValueError(f'Invalid {name} dimension')
    return np.array([real(x,name) for x in values])


def labels(values,name):
    if not isinstance(values,list) or not values or any(not isinstance(x,str) or not x or x!=x.strip() for x in values) or len(set(values))!=len(values):
        raise ValueError(f'Expected distinct {name}')
    return values


def compact_cov(value,means,states):
    size=len(states);n=3*size
    if not isinstance(value,list) or len(value)!=n:raise ValueError('Covariance must be 3C × 3C, node-major')
    cov=np.stack([vector(r,n,'conditional covariance') for r in value])
    if not np.allclose(cov,cov.T,atol=1e-11,rtol=1e-10):raise ValueError('Covariance is asymmetric')
    cov=(cov+cov.T)/2
    if np.linalg.eigvalsh(cov).min() < -1e-10:raise ValueError('Covariance is not positive semidefinite')
    mu=means.ravel()
    if (cov.diagonal()>mu*(1.-mu)+1e-10).any() or np.max(abs(cov.reshape(n,3,size).sum(2)))>1e-9:raise ValueError('Covariance violates bounded simplex frequencies')
    return cov


def joint(payload):
    path=labels(payload.get('path'),'path node labels');states=labels(payload.get('states'),'states')
    if len(path)!=3:raise ValueError('Supply three consecutive nodes')
    n=len(states);A=np.kron(np.array([[-1.,1.,0.],[0.,-1.,1.]]),np.eye(n))
    hist=payload.get('histories')
    if not isinstance(hist,list) or not hist or any(not isinstance(h,dict) for h in hist):raise ValueError('Expected history records')
    labels([h.get('id') for h in hist],'history IDs')
    weights=np.array([real(h.get('weight'),'history posterior mass',0.) for h in hist])
    if not weights.max()>0:raise ValueError('No positive history mass')
    weights=weights/weights.max();weights/=weights.sum()
    active=[];ess=[]
    for h,w in zip(hist,weights):
        hp=labels(h.get('path'),'history path nodes')
        match=any(hp[i:i+3]==path for i in range(len(hp)-2))
        if match and w>0:active.append((h,w))
        ess.append({'history':h['id'],'posterior_mass':float(w),'compatible':match,'conditional_ess':None})
    mass=math.fsum(w for _,w in active)
    if not mass:return {'execution_status':'partial','summary':{'mode':'joint_path','compatible_mass':0.,'reason':'no_positive_mass_on_requested_path'},'tables':{'histories':ess}}
    summean=np.zeros((3,n));within=np.zeros((2*n,2*n));between_part=np.zeros_like(within)
    differences=[];full_cov=True;all_draws=True;within_tv=np.zeros(3);directions=np.zeros((4,n))
    hist_table={h['history']:h for h in ess}
    for h,marg in active:
        wh=marg/mass;particles=h.get('particles')
        if not isinstance(particles,list) or not particles or any(not isinstance(x,dict) for x in particles):raise ValueError('Compatible histories need joint particles')
        prior=np.array([real(x.get('weight'),'conditional particle weight',0.) for x in particles])
        if prior.max()==0:raise ValueError('No positive conditional particle mass')
        base=prior/prior.max();base/=base.sum()
        lr=np.array([real(x.get('log_ratio',0.),'conditional log density ratio') for x in particles])
        with np.errstate(divide='ignore'):logw=np.log(prior)+lr
        logw-=np.max(logw);post=np.exp(logw);post/=post.sum()
        means=[];delts=[];used=0;mu_h=np.zeros((3,n))
        for pp,wp in zip(particles,post):
            if wp==0:continue
            draw='draw' in pp
            if draw and ('means' in pp or 'covariance' in pp):raise ValueError('Provide one draw or conditional moments')
            xx=pp.get('draw' if draw else 'means')
            if not isinstance(xx,list) or len(xx)!=3:raise ValueError('Three joint node-frequency vectors required in requested path order')
            v=np.stack([vector(r,n,'frequency') for r in xx])
            if np.min(v)<0 or np.max(v)>1 or np.max(abs(v.sum(1)-1))>1e-9:raise ValueError('Each frequency vector must lie on the simplex')
            if not draw:
                all_draws=False
                if 'covariance' in pp:within+=wh*wp*(A@compact_cov(pp['covariance'],v,states)@A.T)
                else:full_cov=False
            diff=np.diff(v,axis=0);dd=diff.ravel()
            if draw:
                wt=wh*wp;within_tv+=wt*np.array([abs(diff[0]).sum(),abs(diff[1]).sum(),abs(v[2]-v[0]).sum()])/2
                pos=(diff[0]>0)&(diff[1]>0);neg=(diff[0]<0)&(diff[1]<0)
                rev=((diff[0]>0)&(diff[1]<0))|((diff[0]<0)&(diff[1]>0))
                directions+=wt*np.stack([pos,neg,rev,~(pos|neg|rev)])
            mu_h+=wp*v;means.append(wp);delts.append(dd);used+=1
        mh=np.diff(mu_h,axis=0).ravel()
        for wp,delta in zip(means,delts):between_part+=wh*wp*np.outer(delta-mh,delta-mh)
        summean+=wh*mu_h;differences.append((wh,mh))
        hist_table[h['id']].update(conditional_history_weight=float(wh),particles=len(particles),nonzero_particles=used,base_ess=float(1./(base@base)),conditional_ess=float(1./(post@post)),largest_particle_weight=float(max(post)))
    mu=np.diff(summean,axis=0).ravel();between_hist=np.zeros_like(within)
    for w,d in differences:between_hist+=w*np.outer(d-mu,d-mu)
    cov=within+between_part+between_hist
    delta_rows=[];components=[]
    for j,state in enumerate(states):
        b=n+j
        row=dict(state=state,first_change=float(mu[j]),second_change=float(mu[b]),net_change=float(mu[j]+mu[b]),
                 cancellation_of_mean_changes=float(abs(mu[j])+abs(mu[b])-abs(mu[j]+mu[b])))
        if all_draws:
            row.update(prob_both_increase=float(directions[0,j]),prob_both_decrease=float(directions[1,j]),prob_reversal=float(directions[2,j]),prob_at_least_one_zero=float(directions[3,j]))
        for label,M in [('within_particle',within),('between_particles',between_part),('between_histories',between_hist),('total',cov)]:
            if not full_cov and label in ('within_particle','total'):continue
            v1=float(M[j,j]);v2=float(M[b,b]);q=float(M[j,b]);net=math.fsum([v1,v2,q,q])
            c={'state':state,'component':label,'first_variance':v1,'second_variance':v2,'adjacent_covariance':q,'net_variance':max(0.,net),'difference_from_sum_of_variances':2*q,
               'net_variance_reduction_fraction':(-2*q/(v1+v2) if v1+v2>0 else None)}
            components.append(c)
        delta_rows.append(row)
    node_rows=[{'node':node,'state':state,'mean':float(summean[i,j])} for i,node in enumerate(path) for j,state in enumerate(states)]
    tv=[]
    for z,(i,j) in enumerate([(0,1),(1,2),(0,2)]):
        entry={'from_node':path[i],'to_node':path[j],'TV_of_means':float(abs(summean[j]-summean[i]).sum()/2),
               'mean_TV':float(within_tv[z]) if all_draws else None}
        if full_cov:
            # Jensen and Cauchy–Schwarz give a window even without joint draws.
            v=(np.diag(cov)[:n] if z==0 else np.diag(cov)[n:] if z==1 else np.diag(cov[:n,:n]+cov[n:,n:]+cov[:n,n:]+cov[n:,:n]))
            entry['mean_TV_lower']=entry['TV_of_means']
            entry['mean_TV_upper']=min(1.,float(np.sqrt(np.maximum(v,0.)+(summean[j]-summean[i])**2).sum()/2))
        tv.append(entry)
    bounds=[]
    if 'known_a_states' in payload or 'other_state' in payload:
        known=payload.get('known_a_states');other=payload.get('other_state')
        if not isinstance(known,list) or len(known)!=len(set(known)) or not set(known)<=set(states) or other not in states or other in known:raise ValueError('Specify known A states and one separate OTHER state')
        for a,node in enumerate(path):
            lower=float(sum(summean[a,states.index(s)] for s in known));upper=lower+float(summean[a,states.index(other)])
            bounds.append({'node':node,'allele_mean_lower':lower,'allele_mean_upper':min(1.,upper)})
    return {'execution_status':'complete' if full_cov else 'partial','summary':{'mode':'joint_path','path':path,'compatible_mass':mass,'compatible_histories':len(active),'total_histories':len(hist),'complete_joint_covariance':full_cov,'all_particles_are_joint_draws':all_draws},
            'tables':{'histories':ess,'ancestral_node_frequencies':node_rows,'signed_changes':delta_rows,'covariance_decomposition':components,'path_total_variation':tv,'other_allele_bounds':bounds}}


def run(payload,config):
    if not isinstance(config,dict) or set(config)-{'mode'} or not isinstance(payload,dict):raise ValueError('Expected a payload and one mode setting')
    mode=config.get('mode','leaf_counts')
    if mode=='leaf_counts':
        if set(payload)-{'sample_size','mean_drift','preceding_mean_drift','parent_frequencies','observed_count'}:raise ValueError('Unknown leaf-count fields')
        return leaf(payload)
    if mode=='joint_path':
        if set(payload)-{'path','states','histories','known_a_states','other_state'}:raise ValueError('Unknown joint-path fields')
        return joint(payload)
    raise ValueError('Choose leaf_counts or joint_path')


EXAMPLE={'config':{'mode':'leaf_counts'},'payload':{'sample_size':71,'mean_drift':.23328,'parent_frequencies':[.05,.10,.25,.5],'observed_count':41}}
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],question_en=LOCALES['en'][1],
    scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

