"""Two-state CTMC pruning, node/edge posteriors and branch-specific Markov rewards."""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F

from regional_signal_contrasts import rat
from ordered_signal_workbench import fields, name
from workstation_tree_signals import topology, emit

ZERO,ONE=D(0),D(1)
FELS='https://pubmed.ncbi.nlm.nih.gov/7288891/'
MININ='https://doi.org/10.1007/s00285-007-0120-8'
EPOCH='https://doi.org/10.1093/sysbio/syu015'
DOC='docs/workstation_binary_phylogeny.zh-CN.md'
METHOD='ordered_effect_filter'


def formula(key,latex,meaning,symbols,units,assumptions,ref,source):
    return (METHOD,key,latex,meaning,symbols,units,assumptions,[ref],'workstation_binary_phylogeny.py:'+source)


MODE_FORMULAS=[
    formula('binary_ctmc',r'Q=\left(\begin{smallmatrix}-g&g\\l&-l\end{smallmatrix}\right),\quad P(t)=e^{-(g+l)t}I+(1-e^{-(g+l)t}){\bf1}\pi,\quad\pi=(l,g)/(g+l)',
        'Discretely observed two-state character on a fixed rooted tree. The supplied root prior may differ from stationarity.',
        'g: 0 to 1 rate; l: 1 to 0 rate; t: branch length; pi: stationary mixture when the rate sum is positive.',
        'Rates per declared length unit, transition probabilities dimensionless.','Constant nonnegative rates within an interval; zero total rate means P=I.',FELS,'branch'),
    formula('binary_pruning',r'L_u(i)=e_u(i)\prod_{v\in{\cal C}(u)}\sum_j P_{ij}(t_v)L_v(j),\quad {\cal L}=\sum_i r_i L_{\rm root}(i)',
        'Compute leaf likelihoods from the observed call, sensitivity and specificity, then propagate toward the root.',
        'e: leaf emission (1 for both states if missing); r: declared root mass; C(u): children.',
        'Likelihood of the recorded calls is dimensionless.','Tip errors are conditionally independent; missingness supplies no state evidence.',FELS,'fit'),
    formula('binary_edge_posterior',r'\xi_{uv}(i,j)\propto d_u(i)\!\!\prod_{s\in{\cal C}(u)\setminus\{v\}}(P_sL_s)_i\,P_{ij}(t_v)L_v(j)',
        'The downward message includes observations outside this subtree. The normalized joint gives both node marginals.',
        'd_u: outside message; s: siblings; xi: probability of the two endpoint states given all tip data.',
        'Probability.','Fixed topology and root; all sibling subtrees included exactly once.',FELS,'fit'),
    formula('binary_markov_rewards',r'M_B(t)=\int_0^t P(s)B P(t-s)\,ds,\quad E[R_B\mid Y]=\frac{\sum_{ij}h_i[M_B(t)]_{ij}L_v(j)}{\sum_{ij}h_iP_{ij}(t)L_v(j)}',
        'Integrate the CTMC bridge over both unobserved endpoint states. Repeated transitions contribute to the count.',
        'h: outside times sibling likelihood; B01=g for gains, B10=l for losses, and Bii=1 for time in state i.',
        'Expected counts or duration in branch units.','Irreducibility is not required. A queried history must have positive marginal likelihood.',MININ,'rewards'),
    formula('binary_epoch',r'P=P_1P_2,\quad M=M_1P_2+P_1M_2,\quad w_k=\pi_k L_k/\sum_j\pi_jL_j',
        'Split each branch at the common candidate elapsed time. Compare complete tree likelihoods with declared prior masses.',
        'P_i: transition matrix in interval i; M_i: its unnormalized reward matrix; L_k: likelihood at candidate k; pi_k: prior mass.',
        'Elapsed times in the calibrated branch unit; scenario weights dimensionless.',
        'A fixed rooted time tree; two observed states; candidate times, transition rates, prior masses and observation calibration fixed externally.',EPOCH,'edge_geometry')]


def decimal(q):
    return D(q.numerator)/D(q.denominator)


def probability(x):
    q=rat(x)
    if not 0<=q<=1:raise ValueError('Root, sensitivity and specificity probabilities must be in [0,1].')
    return q


def parse(data,config):
    fields(config,('mode','fixed_tree_confirmed','independent_errors_confirmed','missing_uninformative_confirmed'))
    if config['mode']!='phylogenetic_binary_ctmc' or any(config[k] is not True for k in config if k!='mode'):
        raise ValueError('Confirm fixed rooted tree, conditional tip independence, and state-uninformative missingness.')
    fields(data,('root','tree_id','tree_source','branch_unit','branches','character','state_labels','observation_source','observations','scenarios'))
    for k in ('tree_id','tree_source','branch_unit','character','observation_source'):name(data[k])
    unit=data['branch_unit'];labels=data['state_labels']
    if not isinstance(labels,list) or len(labels)!=2 or name(labels[0])==name(labels[1]):
        raise ValueError('Define distinct meanings for states 0 and 1.')
    root,kids,length,order=topology(data)
    tips={u for u in order if not kids[u]}
    observations=data['observations']
    if not isinstance(observations,list) or len(observations)!=len(tips):raise ValueError('Submit one observation row per terminal taxon, including unknown calls.')
    emission={};obs_n=info_n=0
    for row in observations:
        fields(row,('tip','call','sensitivity','specificity'))
        tip=name(row['tip']);call=row['call']
        if tip not in tips or tip in emission:raise ValueError('Every observation must match a distinct terminal taxon.')
        if call is None:
            if row['sensitivity'] is not None or row['specificity'] is not None:raise ValueError('Use null calibration fields for an unknown call.')
            weights=(F(1),F(1))
        else:
            if type(call) is not int or call not in (0,1):raise ValueError('Calls are 0 or 1, or null for unknown.')
            se,sp=probability(row['sensitivity']),probability(row['specificity'])
            weights=(1-sp,se) if call==1 else (sp,1-se)
            obs_n+=1;info_n+=int(weights[0]!=weights[1])
        emission[tip]=tuple(map(decimal,weights))
    ss=data['scenarios']
    if not isinstance(ss,list) or not 1<=len(ss)<=12 or len(ss)*len(order)>20000:
        raise ValueError('Use 1–12 fixed scenarios and at most 20,000 node–scenario pairs.')
    scenarios={}
    for model in ss:
        optional={'epoch_change','prior_mass'}.intersection(model)
        fields(model,('scenario','gain_rate','loss_rate','rate_per_branch_unit','root_p1','rate_source','root_prior_source',*optional))
        key=name(model['scenario'])
        if key in scenarios or model['rate_per_branch_unit']!=unit:raise ValueError('Scenario IDs must be unique and rate units must match the declared branch unit.')
        name(model['rate_source']);name(model['root_prior_source'])
        g,l=rat(model['gain_rate']),rat(model['loss_rate']);r=probability(model['root_p1'])
        if min(g,l)<0:raise ValueError('Gain and loss rates must be nonnegative.')
        epoch=None
        if 'epoch_change' in model:
            change=model['epoch_change']
            fields(change,('depth_from_root','gain_rate_after','loss_rate_after','time_axis_source'))
            name(change['time_axis_source'])
            depth,ga,la=(rat(change[k]) for k in ('depth_from_root','gain_rate_after','loss_rate_after'))
            if depth<=0 or min(ga,la)<0 or (ga,la)==(g,l):
                raise ValueError('An epoch requires a positive root depth and distinct, nonnegative post-change rates.')
            epoch=(depth,decimal(ga),decimal(la))
        scenarios[key]=(decimal(g),decimal(l),(decimal(1-r),decimal(r)),model,epoch)
    priors=[rat(row['prior_mass']) for row in ss if 'prior_mass' in row]
    if priors and (len(priors)!=len(ss) or min(priors)<=0 or sum(priors)!=1):
        raise ValueError('Specify positive prior masses for every scenario, summing exactly to one; fractions are accepted.')
    return root,kids,length,order,emission,scenarios,obs_n,info_n


def coefficients(x):
    """Nonnegative coefficients of I B I, I B Pi/Pi B I and Pi B Pi."""
    if x==0:return ONE,ZERO,ZERO,ZERO
    e=(-x).exp()
    if x>=D('0.1'):
        move=ONE-e;h=move/x
        return e,h-e,ONE-2*h+e,move
    term=x/2
    one=term;two=ZERO;move=x
    # Direct series start at x/2 and x²/6, avoiding subtraction of nearly equal terms.
    for k in range(2,130):
        term*=-x/(k+1)
        new_one=one+k*term
        new_two=two-(k-1)*term
        # move = 1-exp(-x); k-th term is (k+1) times term.
        new_move=move+(k+1)*term
        if one==new_one and two==new_two and move==new_move:break
        one,two,move=new_one,new_two,new_move
    return e,one,two,move


def branch(t,g,l):
    if not g+l or not t:
        return ((ONE,ZERO),(ZERO,ONE)),(t,ONE,ZERO,ZERO,(ONE,ZERO))
    rate=g+l;x=rate*t
    # Decimal likelihoods on long irreversible edges remain representable in this domain.
    if x>D('1000000'):raise OverflowError('Rate times length exceeds the documented transition arithmetic domain.')
    e,b,c,move=coefficients(x);pi=(l/rate,g/rate)
    P=tuple(tuple((e if i==j else ZERO)+move*pi[j] for j in (0,1)) for i in (0,1))
    return P,(t,e,b,c,pi)


def rewards(geometry,ext,inside,denom):
    """Integrate each indicator or jump intensity and contract with the two messages."""
    t,e,b,c,pi=geometry
    sum_ext=sum(ext);pi_y=pi[0]*inside[0]+pi[1]*inside[1]
    def unit(i,j):
        return t*(e*ext[i]*inside[j]+b*(ext[i]*pi_y+sum_ext*pi[i]*inside[j])+
                  c*sum_ext*pi[i]*pi_y)/denom
    return unit(0,1),unit(1,0),unit(0,0),unit(1,1)


def normalize(x):
    size=max(x)
    return (tuple(z/size for z in x),size) if size else ((ZERO,ZERO),ZERO)


def times(a,b):
    return normalize((a[0]*b[0],a[1]*b[1]))


def edge_geometry(length,g,l,epoch,start=None,end=None):
    """Chronological row-transition products and messages for each Markov reward."""
    rates=[(length,g,l)]
    if epoch is not None:
        cut,ga,la=epoch
        if cut<=start: rates=[(length,ga,la)]
        elif cut<end: rates=[(decimal(cut-start),g,l),(decimal(end-cut),ga,la)]
    segments=[]
    for duration,gain,loss in rates:
        transition,geom=branch(duration,gain,loss)
        segments.append((transition,geom,gain,loss))
    total=segments[0][0]
    if len(segments)==2:
        after=segments[1][0]
        total=tuple(tuple(sum(total[i][k]*after[k][j] for k in (0,1)) for j in (0,1)) for i in (0,1))
    return total,segments


def branch_rewards(segments,ext,ins,denom):
    total=[ZERO]*4
    for k,(_,geom,g,l) in enumerate(segments):
        left,right=ext,ins
        if k==1:
            before=segments[0][0]
            left=tuple(sum(ext[i]*before[i][j] for i in (0,1)) for j in (0,1))
        elif len(segments)==2:
            after=segments[1][0]
            right=tuple(sum(after[i][j]*ins[j] for j in (0,1)) for i in (0,1))
        gain,loss,t0,t1=rewards(geom,left,right,denom)
        for j,value in enumerate((g*gain,l*loss,t0,t1)):total[j]+=value
    return total


def fit(key,g,l,root_prior,root,kids,length,order,emissions,epoch=None,depth=None):
    if epoch is not None:
        if epoch[0]>=max(depth.values()):
            raise ValueError('Epoch depth must lie within the observed root-to-tip time range.')
        geometry={v:edge_geometry(length[v],g,l,epoch,depth[u],depth[v]) for u in order for v in kids[u]}
    else:
        geometry={v:edge_geometry(t,g,l,None) for v,t in length.items()}
    upward={};messages={};log_scales={}
    for u in reversed(order):
        val,scale=normalize(emissions.get(u,(ONE,ONE)))
        if not scale:return None
        log_scale=scale.ln()
        for v in kids[u]:
            P,_=geometry[v];sub=upward[v]
            msg=tuple(sum(P[i][j]*sub[j] for j in (0,1)) for i in (0,1))
            messages[v]=msg;val,scale=times(val,msg)
            if not scale:return None
            log_scale+=log_scales[v]+scale.ln()
        upward[u]=val;log_scales[u]=log_scale
    base=sum(x*y for x,y in zip(root_prior,upward[root]))
    if not base:return None
    log_lik=log_scales[root]+base.ln()
    outside={root:root_prior};states=[];edges=[]
    for u in order:
        post=[x*y for x,y in zip(upward[u],outside[u])];s=sum(post)
        states.append(dict(scenario=key,node=u,terminal=not bool(kids[u]),p_state0=emit(post[0]/s),p_state1=emit(post[1]/s)))
        siblings=kids[u];prefix=[outside[u]]
        for v in siblings:prefix.append(times(prefix[-1],messages[v])[0])
        suffix=(ONE,ONE)
        for k in range(len(siblings)-1,-1,-1):
            v=siblings[k];P,geom=geometry[v];ins=upward[v]
            ext=times(prefix[k],suffix)[0];suffix=times(suffix,messages[v])[0]
            down=tuple(sum(ext[i]*P[i][j] for i in (0,1)) for j in (0,1))
            outside[v]=normalize(down)[0]
            joint=[ext[i]*P[i][j]*ins[j] for i in (0,1) for j in (0,1)]
            denom=sum(joint)
            if not denom:raise ArithmeticError('Positive tree likelihood has a zero branch likelihood.')
            p00,p01,p10,p11=[emit(x/denom) for x in joint]
            gain,loss,time0,time1=branch_rewards(geom,ext,ins,denom)
            edges.append(dict(scenario=key,parent=u,child=v,length=emit(length[v]),p00=p00,p01=p01,p10=p10,p11=p11,
                expected_gains=emit(gain),expected_losses=emit(loss),time_state0=emit(time0),time_state1=emit(time1)))
    return states,edges,log_lik


def run(data,config):
    with localcontext() as ctx:
        ctx.prec=90;ctx.Emax=999999999999;ctx.Emin=-999999999999
        root,kids,length,order,em,models,obs_n,info_n=parse(data,config)
        states=[];edges=[];scenario_rows=[]
        log_joint={}
        weighted='prior_mass' in next(iter(models.values()))[3]
        depths=None
        if any(epoch is not None for _,_,_,_,epoch in models.values()):
            lengths={edge['child']:rat(edge['length']) for edge in data['branches']}
            depths={root:F(0)}
            for u in order:
                for v in kids[u]:depths[v]=depths[u]+lengths[v]
        for key,(g,l,r,meta,epoch) in models.items():
            row={k:meta[k] for k in meta};row.update(observed_tips=obs_n,informative_tips=info_n,log_likelihood=None)
            try:ans=fit(key,g,l,r,root,kids,length,order,em,epoch,depths)
            except OverflowError:
                row['state']='branch_precision_limit';scenario_rows.append(row);continue
            if ans is None:row['state']='zero_observation_probability'
            else:
                st,br,ll=ans;states.extend(st);edges.extend(br)
                row.update(log_likelihood=emit(ll),state='conditional_on_scenario' if info_n else 'no_state_information')
                if weighted:log_joint[key]=decimal(rat(meta['prior_mass'])).ln()+ll
            scenario_rows.append(row)
        if weighted:
            weights={}
            # An unevaluated candidate has unknown probability; retain the entire denominator.
            if log_joint and all(row['state']!='branch_precision_limit' for row in scenario_rows):
                anchor=max(log_joint.values())
                terms={k:(v-anchor).exp() for k,v in log_joint.items()}
                denominator=sum(terms.values())
                weights={k:v/denominator for k,v in terms.items()}
            for row in scenario_rows:
                row['posterior_mass']=emit(weights.get(row['scenario'],ZERO)) if weights else None
        return dict(execution_status='complete' if all(r['state']=='conditional_on_scenario' for r in scenario_rows) else 'partial',
                    summary=dict(mode='phylogenetic_binary_ctmc',tree_id=data['tree_id'],root=root,nodes=len(order),tips=len(em),
                      character=data['character'],state_labels=data['state_labels'],branch_unit=data['branch_unit'],scenarios=len(models),
                      informative_tips=info_n,observed_tips=obs_n,tree_source=data['tree_source'],observation_source=data['observation_source']),
                    tables=dict(binary_tree_nodes=states,binary_tree_branches=edges,binary_tree_scenarios=scenario_rows))
