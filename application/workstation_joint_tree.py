"""Small fixed-tree regions: multivariate Brownian diffusion with known Gaussian uncertainty.

For a rooted tree of known lengths, X_child = X_parent + b_e,
b_e ~ N(0, length_e Q); X_root ~ N(mu, P0), independently of the edges.
For nodes u,v the prior block is P0 + shared_root_path_length(u,v)*Q.
At observed coordinates S, R is block diagonal by tip, not by trait.
K_YS = K_XS and K_SS = K_X[S,S] + R[S,S] give the ordinary conditional
mean / Schur covariance (with a support check for singular systems).
The full K matrix is generally not formed: use its square root in innovation
coordinates. For numerical extremes on small subsets, use exact rational
conditioning on the nondegenerate basis instead. Neither a variance floor
nor a fitted shrinkage covariance is introduced.

Each terminal vector enters one likelihood. Entire-tip omission is a new conditional
fit from the other tips' observations, not a subtraction from a fit that saw the tip.
"""
from decimal import Decimal,localcontext
from fractions import Fraction
import math
import numpy as np
from scipy.linalg import svd
from regional_signal_contrasts import rat,bounded
from ordered_signal_workbench import name

F=Fraction
MODE='phylogenetic_joint'
def fields(x,keys):
    if not isinstance(x,dict) or set(x)!=set(keys):raise ValueError('Expected exactly these fields: '+', '.join(keys))
def dec(x):return Decimal(x.numerator)/Decimal(x.denominator)
def rep(x):
    if not x:return 0.
    f=float(x)
    return f if math.isfinite(f) and f else format(x,'.30E')
def f64(x):
    try:f=float(x)
    except OverflowError:raise ValueError('Numerical scale exceeds binary64. Change calculation_scale while retaining the physical units.') from None
    if not math.isfinite(f) or (x and not f):raise ValueError('Unrepresentable working value: select different per-trait calculation_scale.')
    return f
def scaled_out(x,scale,offset=F(0)):
    if not math.isfinite(x):raise ValueError('Numerical range exceeded in Gaussian conditioning; inspect units and variances.')
    with localcontext() as ctx:
        ctx.prec=80
        inc=Decimal(str(float(x)))*dec(scale); base=dec(offset)
        if inc and base and abs(inc.adjusted()-base.adjusted())>14:
            ctx.prec=max(ctx.prec,abs(inc.adjusted()-base.adjusted())+40)
            return format((dec(offset)+Decimal(str(float(x)))*dec(scale)).normalize(),'E')
        return rep(inc+base)
def matrix(a,n,tag,allow_unknown=False):
    if not isinstance(a,list) or len(a)!=n or any(not isinstance(row,list) or len(row)!=n for row in a):raise ValueError(tag+' must be a square matrix in trait order.')
    raw=[[None if x is None else rat(x) for x in row] for row in a]
    known=[i for i in range(n) if raw[i][i] is not None]
    if not allow_unknown and len(known)!=n:raise ValueError(tag+' has missing entries.')
    for i in range(n):
        for j in range(n):
            if raw[i][j]!=raw[j][i] or (raw[i][j] is None)!=(i not in known or j not in known):
                raise ValueError(tag+' must be symmetric. Unknown measurement variances require an entirely null row and column.')
    return raw,known
def ldl(A):
    """Exact PSD/rank test. The square-root map is applied only after this test."""
    n=len(A);L=[[F(0)]*n for _ in range(n)];D=[]
    for j in range(n):
        dj=bounded(A[j][j]-sum((L[j][t]**2*D[t] for t in range(j)),F(0)))
        if dj<0:raise ValueError('Supplied covariance is not positive semidefinite.')
        D.append(dj);L[j][j]=F(1)
        for i in range(j+1,n):
            u=bounded(A[i][j]-sum((L[i][t]*L[j][t]*D[t] for t in range(j)),F(0)))
            if not dj and u:raise ValueError('Invalid covariance at an exact zero variance pivot.')
            if dj:L[i][j]=bounded(u/dj)
    return L,D
def factor(A):
    # Reserve headroom for squared factors and posterior products in the normalized system.
    # These are numerical bounds, not a statistical variance floor or ridge.
    if any(v and not F(1,2**500)<=abs(v)<=F(2**500) for row in A for v in row):
        raise ValueError('Covariance outside joint working precision; change trait calculation_scale or use smaller regions.')
    L,D=ldl(A);nz=[j for j,x in enumerate(D) if x];out=np.zeros((len(A),len(nz)))
    for j,t in enumerate(nz):
        for i in range(t,len(A)):
            if L[i][t]:
                val=dec(bounded(L[i][t]**2*D[t])).sqrt()
                out[i,j]=f64(val)*(1 if L[i][t]>0 else -1)
    return out
def exact_rank(K,x):
    L,D=ldl(K);b=[]
    for i in range(len(K)):
        t=bounded(x[i]-sum((L[i][j]*b[j] for j in range(i)),F(0)))
        if not D[i] and t:raise ValueError('Exact observations are incompatible with the covariance support.')
        b.append(t)
    return sum(bool(d) for d in D)
def tokenmat(raw,i,j,s):return bounded(raw[i][j]/(s[i]*s[j]))
def topology(root,edges):
    if not isinstance(edges,list) or not 1<=len(edges)<=63:raise ValueError('Use a connected regional tree with 1–63 branches.')
    kids={root:[]};parent={};length={}
    for e in edges:
        fields(e,('parent','child','length'));p=name(e['parent']);c=name(e['child']);t=rat(e['length'])
        if t<0 or c==root or c==p or c in parent:raise ValueError('Each nonroot node needs one parent and nonnegative branch length.')
        parent[c]=p;length[c]=t;kids.setdefault(p,[]).append(c);kids.setdefault(c,[])
    order=[root]
    for n in order:order.extend(sorted(kids[n]))
    if len(order)!=len(kids):raise ValueError('Detached nodes or a cycle in the prespecified tree.')
    return order,[n for n in order if not kids[n]],parent,length

def run(payload,config):
    cf=('mode','fixed_tree_confirmed','external_parameters_fixed','independent_tip_errors_confirmed','no_duplicate_evidence_confirmed')
    fields(config,cf)
    if config['mode']!=MODE or any(config[k] is not True for k in cf[1:]):raise ValueError('Confirm the fixed tree, external parameters, independent tip errors and unique observations.')
    fields(payload,('root','tree_id','branch_unit','parameter_source','measurement_source','traits','branches','root_covariance','diffusion_covariance','measurements'))
    for k in ('root','tree_id','branch_unit','parameter_source','measurement_source'):name(payload[k])
    with localcontext() as ctx, np.errstate(over='raise',divide='raise',invalid='raise'):
        ctx.prec=80
        try:return _run(payload)
        except FloatingPointError as exc:raise ValueError('Numerical range exceeded; inspect measurement units and supply representable working scales.') from exc

def exact_out(v):
    if not v:return 0.
    # Relative ratios at very large origins must not erase a measured unit.
    with localcontext() as c:
        c.prec=min(5000,max(40,(v.numerator.bit_length()+v.denominator.bit_length())*30103//100000+8))
        d=dec(v);f=float(d)
        if math.isfinite(f) and f and (abs(d.adjusted())<=14 or Decimal(str(f))==d):return f
        return format(d.normalize(),'E')

def exact_tables(nodes,tips,parent,lens,anc,mu,sc,P,Q,owners,seen,y):
    """Schur conditioning on an exact independent row basis for short difficult inputs."""
    p=len(mu);m=len(y)
    if m>20:
        raise ValueError('Extreme scale or near-exact directions need exact conditioning, limited to 20 observed coordinates; split a prespecified region or inspect units.')
    def cov(s,t):
        a,i=s;b,j=t
        return bounded(P[i][j]+sum((lens[n] for n in anc[a]&anc[b]),F(0))*Q[i][j])
    def yy(a,b):
        t,i=owners[a];u,j=owners[b]
        return bounded(cov(owners[a],owners[b])+(seen[t][1][i][j] if t==u else 0))
    A=[[yy(i,j) for j in range(m)] for i in range(m)]
    def fit(indices,need):
        W=[[A[i][j] for j in indices] for i in indices]
        L,D=ldl(W);h=[y[i] for i in indices];b=[]
        for i,hi in enumerate(h):
            z=bounded(hi-sum((L[i][j]*b[j] for j in range(i)),F(0)))
            if not D[i] and z:raise ValueError('Exact observations contradict deterministic paths or the covariance support.')
            b.append(z)
        piv=[i for i in range(len(indices)) if D[i]];obs=[indices[i] for i in piv]
        # Transformed observation coordinates have diagonal covariance D.
        def transform(s):
            u=[]
            for idx,j in enumerate(piv):
                u.append(bounded(cov(s,owners[obs[idx]])-sum((L[j][k]*t for k,t in zip(piv[:idx],u)),F(0))))
            return u
        g={s:transform(s) for s in need}
        post={s:bounded(sum((v*b[j]/D[j] for j,v in zip(piv,z)),F(0))) for s,z in g.items()}
        def cp(s,t):
            return bounded(cov(s,t)-sum((a*b/D[j] for j,a,b in zip(piv,g[s],g[t])),F(0)))
        return post,cp,len(piv)
    def ca(M):return [[exact_out(M[i][j]*sc[i]*sc[j]) for j in range(p)] for i in range(p)]
    def ma(X,center):return [exact_out(X[i]*sc[i]+(mu[i] if center else 0)) for i in range(p)]
    def cm(fun):return [[fun(i,j) for j in range(p)] for i in range(p)]
    inds=list(range(m));z,V,r=fit(inds,[(n,i) for n in nodes for i in range(p)]);states=[];branches=[];loo=[]
    for n in nodes:
        a=[z[n,i] for i in range(p)]
        states.append(dict(node=n,posterior_mean=ma(a,True),mean_offset_from_root_prior=ma(a,False),posterior_covariance=ca(cm(lambda i,j:V((n,i),(n,j))))))
        if n in parent:
            t=parent[n]
            inc=cm(lambda i,j:bounded(V((n,i),(n,j))+V((t,i),(t,j))-V((t,i),(n,j))-V((n,i),(t,j))))
            branches.append(dict(parent=t,child=n,length_exact=str(lens[n]),increment_mean=ma([z[n,i]-z[t,i] for i in range(p)],False),
                                 increment_covariance=ca(inc),parent_child_covariance=ca(cm(lambda i,j:V((t,i),(n,j))))))
    for n in tips:
        raw,E,obs,pos,vals,eid=seen[n];keep=[i for i in inds if i not in pos]
        zp,C,_=fit(keep,[(n,i) for i in range(p)]) if pos else (z,V,r)
        off=[zp[n,i] for i in range(p)];cp=cm(lambda i,j:C((n,i),(n,j)))
        mc=[[None if E[i][j] is None else exact_out((cp[i][j]+E[i][j])*sc[i]*sc[j]) for j in range(p)] for i in range(p)]
        residual=[None]*p
        for j,k in zip(obs,pos):residual[j]=exact_out((y[k]-off[j])*sc[j])
        loo.append(dict(tip=n,evidence_id=eid,observed_trait_count=len(pos),other_observed_coordinates=len(keep),observed_values=vals,
                        loo_mean=ma(off,True),loo_offset_from_root_prior=ma(off,False),loo_latent_covariance=ca(cp),
                        loo_observation_covariance=mc,loo_residual=residual,status='observed' if pos else 'unobserved'))
    return states,branches,loo,r

def _run(d):
    traits=d['traits']
    if not isinstance(traits,list) or not 2<=len(traits)<=8:raise ValueError('Joint mode accepts 2–8 prespecified continuous traits.')
    p=len(traits);ids=[];units=[];mu=[];sc=[]
    for t in traits:
        fields(t,('id','unit','root_mean','calculation_scale'))
        ids.append(name(t['id']));units.append(name(t['unit']));mu.append(rat(t['root_mean']));sc.append(rat(t['calculation_scale']))
    if len(set(ids))!=p or min(sc)<=0:raise ValueError('Distinct traits and positive calculation scales in each original trait unit are required.')
    root=d['root'];nodes,tips,parent,lens=topology(root,d['branches']);count=len(nodes);index={v:i for i,v in enumerate(nodes)}
    if count*p>128 or len(tips)>48:raise ValueError('Region limited to 128 node-trait coordinates and 48 tips.')
    rawR,_=matrix(d['root_covariance'],p,'root_covariance');rawQ,_=matrix(d['diffusion_covariance'],p,'diffusion_covariance')
    P=[[tokenmat(rawR,i,j,sc) for j in range(p)] for i in range(p)]
    Q=[[tokenmat(rawQ,i,j,sc) for j in range(p)] for i in range(p)]
    root_f=factor(P);ldl(Q)
    observations=d['measurements']
    if not isinstance(observations,list) or len(observations)!=len(tips):raise ValueError('Supply each terminal vector once; explicitly mark missing values null.')
    seen={};eids=set();orderobs=[];yfrac=[];owners=[];errors=[]
    for row in observations:
        fields(row,('tip','evidence_id','values','error_covariance'))
        tip=name(row['tip']);eid=name(row['evidence_id'])
        if tip not in tips or tip in seen or eid in eids:raise ValueError('Each terminal and evidence ID must occur once: do not reuse the same observation under two tips.')
        eids.add(eid);vals=row['values']
        if not isinstance(vals,list) or len(vals)!=p:raise ValueError('Values must follow the declared trait order.')
        knownR,known=matrix(row['error_covariance'],p,'error_covariance',True)
        E=[[None if knownR[i][j] is None else tokenmat(knownR,i,j,sc) for j in range(p)] for i in range(p)]
        # Validate the whole declared covariance, even for unobserved traits.
        factor([[E[i][j] for j in known] for i in known])
        obs=[j for j,v in enumerate(vals) if v is not None]
        if any(j not in known for j in obs):raise ValueError('Provide the error covariance for each observed trait.')
        positions=[]
        for j in obs:
            positions.append(len(yfrac));orderobs.append(index[tip]*p+j);owners.append((tip,j))
            yfrac.append(bounded((rat(vals[j])-mu[j])/sc[j]))
        errors.append((positions,factor([[E[i][j] for j in obs] for i in obs])))
        seen[tip]=(knownR,E,obs,positions,vals,eid)
    m=len(yfrac)
    if m>96:raise ValueError('Joint mode is limited to 96 observed tip coordinates.')
    fac={root:root_f};anc={root:set()}
    for n in nodes[1:]:
        fac[n]=factor([[bounded(lens[n]*v) for v in row] for row in Q])
        anc[n]=anc[parent[n]]|{n}
    k=sum(f.shape[1] for f in fac.values());total=k+sum(f.shape[1] for _,f in errors)
    if sum((1+max(1,m-len(seen[t][3])))*max(1,total)**2 for t in tips)>160_000_000:raise ValueError('Joint leave-one-tip calculations exceed regional budget. Prespecify a smaller region.')
    total=max(1,total);Z=np.zeros((count*p,total));o=0
    def part(n):return slice(index[n]*p,(index[n]+1)*p)
    for n in nodes:
        block=fac[n];size=block.shape[1]
        if n!=root:Z[part(n)]=Z[part(parent[n])]
        Z[part(n),o:o+size]=block;o+=size
    M=Z[np.asarray(orderobs,dtype=int)].copy()
    for positions,block in errors:
        size=block.shape[1]
        if positions and size:M[np.asarray(positions),o:o+size]=block
        o+=size
    def kg(a,b):
        t,i=owners[a];s,j=owners[b]
        shared=sum((lens[n] for n in anc[t]&anc[s]),F(0))
        return bounded(P[i][j]+shared*Q[i][j]+(seen[t][1][i][j] if t==s else 0))
    def fit(use):
        if not use:return np.zeros(total),np.eye(total),0
        H=M[use];sig=np.asarray([math.hypot(*row) for row in H]);nonzero=np.flatnonzero(sig)
        for i in np.flatnonzero(sig==0):
            if yfrac[use[i]]:raise ValueError('Exact observation contradicts a deterministic root/branch path.')
        if not np.all(np.isfinite(sig)):raise ValueError('Unrepresentable marginal standard deviation; adjust trait calculation scales.')
        if not len(nonzero):return np.zeros(total),np.eye(total),0
        inds=[use[i] for i in nonzero]
        T=H[nonzero]/sig[nonzero,None]
        y=np.array([f64(bounded(yfrac[a]/F.from_float(float(sig[i])))) for a,i in zip(inds,nonzero)])
        U,h,Vt=svd(T,full_matrices=True,lapack_driver='gesvd',check_finite=True)
        tol=32*np.finfo(float).eps*max(T.shape)*h[0]
        rank=int(np.count_nonzero(h>tol))
        if rank<len(inds):
            if len(inds)>32:raise ValueError('Singular joint measurement covariance: exact-support verification is limited to 32 observed coordinates.')
            true=exact_rank([[kg(a,b) for b in inds] for a in inds],[yfrac[a] for a in inds])
            if true!=rank:raise ValueError('Mathematically distinct directions cannot be resolved at binary64 precision; inspect units or model. No ridge or clipping was applied.')
        # g ~ N(0,I); posterior g has mean V_r diag(1/h) U_r^T y and covariance N N^T.
        return Vt[:rank].T@((U[:,:rank].T@y)/h[:rank]),Vt[rank:].T,rank
    def covout(C):
        return [[scaled_out(C[i,j],sc[i]*sc[j]) for j in range(p)] for i in range(p)]
    def meanout(x,root_center):
        return [scaled_out(x[j],sc[j],mu[j] if root_center else F(0)) for j in range(p)]
    # SVD is stable for the norm of a vector, not each coordinate separately.
    # For a 1e90 trait next to a value of 4, global relative accuracy is scientifically inadequate.
    # Exact conditioning also preserves zero or extremely small noise variances and exact duplicates.
    exact_needed=False;std_sq=[]
    for a,(tip,j) in enumerate(owners):
        E=seen[tip][1][j][j]
        V=P[j][j]+sum((lens[n] for n in anc[tip]),F(0))*Q[j][j]
        K=E+V
        if K and yfrac[a]:std_sq.append(yfrac[a]**2/K)
        if ((m<=20 and (not K or not E)) or (V and E and min(V,E)*10**16<max(V,E))
            or (K and yfrac[a] and (yfrac[a]**2 > K*10**20 or yfrac[a]**2*10**400 < K))):
            exact_needed=True
    if std_sq and max(std_sq)>10**24*min(std_sq):exact_needed=True
    if exact_needed:
        states,edges,loo,rk=exact_tables(nodes,tips,parent,lens,anc,mu,sc,P,Q,owners,seen,yfrac)
    else:
        allidx=list(range(m));g,N,rk=fit(allidx);states=[];edges=[];loo=[];R=Z@N;zm=Z@g
        for n in nodes:
            a=part(n);C=R[a]@R[a].T
            states.append(dict(node=n,posterior_mean=meanout(zm[a],True),mean_offset_from_root_prior=meanout(zm[a],False),posterior_covariance=covout(C)))
            if n!=root:
                b=part(parent[n]);DL=Z[a]-Z[b];DR=DL@N;cross=R[b]@R[a].T
                edges.append(dict(parent=parent[n],child=n,length_exact=str(lens[n]),increment_mean=meanout(DL@g,False),
                                  increment_covariance=covout(DR@DR.T),parent_child_covariance=covout(cross)))
        for tip in tips:
            e,Es,obs,positions,vals,eid=seen[tip];drop=set(positions);keep=[i for i in allidx if i not in drop]
            cg,cn,_=fit(keep) if positions else (g,N,rk)
            basis=Z[part(tip)];off=basis@cg;L=basis@cn
            cl=L@L.T
            meas=[[None if Es[i][j] is None else scaled_out(cl[i,j]+f64(Es[i][j]),sc[i]*sc[j]) for j in range(p)] for i in range(p)]
            residual=[None]*p
            for j,pos in zip(obs,positions):
                # Calculate the held-out residual against the prior-centered forecast.
                residual[j]=scaled_out(f64(yfrac[pos])-off[j],sc[j])
            loo.append(dict(tip=tip,evidence_id=eid,observed_trait_count=len(positions),other_observed_coordinates=len(keep),observed_values=vals,
                       loo_mean=meanout(off,True),loo_offset_from_root_prior=meanout(off,False),loo_latent_covariance=covout(cl),
                       loo_observation_covariance=meas,loo_residual=residual,status='observed' if positions else 'unobserved'))
    coverage=[sum(j in seen[t][2] for t in tips) for j in range(p)]
    return dict(execution_status='complete' if all(coverage) else 'partial',summary=dict(mode=MODE,tree_id=d['tree_id'],branch_unit=d['branch_unit'],
                traits=ids,units=units,numerical_method='exact_rational_conditioning' if exact_needed else 'innovation_svd',calculation_scales_exact=list(map(str,sc)),root_prior_means_exact=list(map(str,mu)),nodes=count,tips=len(tips),
                observed_per_trait=coverage,observed_total=m,missing_total=len(tips)*p-m,observation_rank=rk,observation_status='informed' if m else 'prior_only',
                parameter_source=d['parameter_source'],measurement_source=d['measurement_source'],
                reviewed_sources=['https://doi.org/10.1086/284325','https://doi.org/10.1080/01621459.2020.1799812'],
                units_rule='Covariance (i,j): trait unit i × trait unit j. Diffusion covariance is per branch unit. Working scale changes coordinates only.',
                computation_bounds='2–8 traits, ≤64 nodes, ≤48 tips, ≤128 node-trait pairs, ≤96 observed coordinates; leave-out cost capped separately. Extreme-scale exact path: ≤20 observed coordinates within bounded rational complexity; unresolved numerical support: verify up to 32 coordinates. Conditions determine the solver, never select a scientific model.',
                scope='Fixed tree and externally fixed root, diffusion and error covariance. Each terminal vector is removed in full for its prediction. Within-tip correlations are modeled; conditioning assumes independent errors across tips. Shared-source data are not independent replicates. Branch contrasts describe conditional trait evolution; they do not identify causal genes, adaptation, or actual ancestral measurements.'),
                tables=dict(joint_tree_states=states,joint_tree_branches=edges,joint_tree_tip_loo=loo))
