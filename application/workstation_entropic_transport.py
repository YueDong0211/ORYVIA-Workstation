"""Log-domain discrete entropic transport with exact feasible rounding and objective brackets."""
import math
from decimal import Decimal, localcontext, ROUND_CEILING, ROUND_FLOOR
from fractions import Fraction as F

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import connected_components
from scipy.special import logsumexp

from workstation_population_transport import label, rational, MAX_EDGES

CUTURI='https://arxiv.org/abs/1306.0895'
FEYDY='https://proceedings.mlr.press/v89/feydy19a.html'
SCHMITZER='https://arxiv.org/abs/1610.06519'


def settings(config,unit):
    required={'epsilon','distance_unit','source'}
    if not isinstance(config,dict) or not required<=set(config) or set(config)-required-{'debias','mass_tolerance','gap_tolerance','max_iterations'}:
        raise ValueError('Declare epsilon, its distance unit and its source for entropic transport.')
    label(config['source'])
    if config['distance_unit']!=unit:raise ValueError('Epsilon and transport cost must use the same unit.')
    eps=rational(config['epsilon'])
    mass=rational(config.get('mass_tolerance','1e-9'))
    gap=rational(config['gap_tolerance']) if 'gap_tolerance' in config else eps*F(1,10**8)
    iterations=config.get('max_iterations',3000)
    if eps<=0 or not 0<mass<1 or gap<=0:
        raise ValueError('Require positive epsilon and gap tolerance, and a relative marginal tolerance between zero and one.')
    if type(iterations) is not int or not 1<=iterations<=20000:
        raise ValueError('The iteration limit must be an integer between 1 and 20000.')
    if type(config.get('debias',False)) is not bool:raise ValueError('Debias must be Boolean.')
    return eps,mass,gap,iterations


def dec(value,rounding):
    with localcontext() as ctx:
        ctx.rounding=rounding
        return Decimal(value.numerator)/Decimal(value.denominator)


def feasible_support(m,n,cost,baseline):
    """A zero-flow arc can gain mass exactly when a residual return path exists."""
    edges=[(i,m+j) for i,j in cost]+[(m+j,i) for (i,j),x in baseline.items() if x>0]
    rows,cols=zip(*edges)
    graph=csr_matrix((np.ones(len(rows)),(rows,cols)),shape=(m+n,m+n))
    _,labels=connected_components(graph,directed=True,connection='strong')
    return {ij:c for ij,c in cost.items() if labels[ij[0]]==labels[m+ij[1]]}


def feasible_plan(a,b,raw,baseline):
    """Fix nontree arcs, then solve tree marginal balances as exact rationals."""
    m,n=len(a),len(b)
    component=list(range(m+n))
    def root(k):
        while component[k]!=k:
            component[k]=component[component[k]]
            k=component[k]
        return k
    order=sorted(raw,key=lambda key:(-raw[key],key))
    tree=[set() for _ in component]
    plan={}
    remaining=list(a)+[-q for q in b]
    for i,j in order:
        row,col=i,m+j
        fr,to=root(row),root(col)
        if fr==to:
            q=F(raw[i,j]);plan[i,j]=q
            remaining[row]-=q;remaining[col]+=q
        else:
            component[fr]=to;tree[row].add(col);tree[col].add(row)
    leaves=[k for k,x in enumerate(tree) if len(x)==1]
    while leaves:
        k=leaves.pop()
        if not tree[k]:continue
        other=tree[k].pop();tree[other].remove(k)
        key=(k,other-m) if k<m else (other,k-m)
        plan[key]=remaining[k] if k<m else -remaining[k]
        remaining[other]+=remaining[k];remaining[k]=F(0)
        if len(tree[other])==1:leaves.append(other)
    if any(remaining):raise ArithmeticError('Balance could not be recovered on the feasible support.')
    # A feasible anchor guarantees nonnegative entries even in nearly degenerate faces.
    fraction=F(1)
    for edge,x in plan.items():
        if x<0:
            old=baseline.get(edge,F(0))
            fraction=min(fraction,old/(old-x))
    if fraction!=1:
        plan={e:fraction*x+(1-fraction)*baseline.get(e,F(0)) for e,x in plan.items()}
    rows=[F(0) for x in a];columns=[F(0) for y in b]
    for (i,j),q in plan.items():
        if q<0:raise ArithmeticError('Negative repaired mass.')
        rows[i]+=q;columns[j]+=q
    if rows!=list(a) or columns!=list(b):raise ArithmeticError('Marginals do not match after exact rounding.')
    return plan


def log_sum_upper(terms):
    """Upper enclosure of sum weight*log(argument), with positive rational terms."""
    with localcontext() as ctx:
        ctx.rounding=ROUND_CEILING
        total=Decimal(0)
        for weight,arg in terms:
            if not weight or arg==1:continue
            log_upper=dec(arg,ROUND_CEILING).ln().next_plus()
            factor=dec(weight,ROUND_CEILING if log_upper>=0 else ROUND_FLOOR)
            total+=factor*log_upper
        return total


def certify(a,b,cost,baseline,dual_a,dual_b,raw,eps,exact_best):
    """Outward-rounded 48-digit primal and dual bounds for the exact declared data."""
    plan=feasible_plan(a,b,raw,baseline)
    f=[F(float(v)) for v in dual_a];g=[F(float(v)) for v in dual_b]
    linear=sum((x*cost[key] for key,x in plan.items()),F())
    with localcontext() as ctx:
        ctx.prec=48;ctx.rounding=ROUND_CEILING
        kl_upper=log_sum_upper((x,x/(a[i]*b[j])) for (i,j),x in plan.items() if x)
        upper=dec(linear,ROUND_CEILING)+dec(eps,ROUND_CEILING)*max(Decimal(0),kl_upper)
        exponential=Decimal(0)
        for (i,j),q in cost.items():
            z=f[i]+g[j]-q/eps
            exp_upper=dec(z,ROUND_CEILING).exp().next_plus()
            exponential+=dec(eps*a[i]*b[j],ROUND_CEILING)*exp_upper
        dual_linear=eps*(sum(x*y for x,y in zip(a,f))+sum(x*y for x,y in zip(b,g))+1)
        with localcontext() as down:
            down.rounding=ROUND_FLOOR
            lower=max(dec(dual_linear,ROUND_FLOOR)-exponential,dec(exact_best,ROUND_FLOOR))
        if lower>upper:raise ArithmeticError('Inconsistent objective brackets.')
        gap=upper-lower
        entropy=min(log_sum_upper((q,1/q) for q in measure) for measure in (a,b))
        bias_bound=dec(eps,ROUND_CEILING)*entropy+gap
        if linear<exact_best:raise ArithmeticError('Feasible cost fell below the unregularized optimum.')
        excess=linear-exact_best
        if dec(excess,ROUND_FLOOR)>bias_bound:raise ArithmeticError('Entropic cost bias exceeds its certified upper bound.')
        return dict(raw_cost=str(dec(linear,ROUND_CEILING)),raw_cost_excess=str(dec(excess,ROUND_CEILING)),
                    kl_upper=str(kl_upper),objective_upper=str(upper),dual_lower=str(lower),gap_upper=str(gap),
                    raw_cost_bias_bound=str(bias_bound),max_marginal_residual_exact='0'),plan


def solve(a,b,original_cost,baseline,eps,mtol,gtol,maxiter,symmetric=False):
    m,n=len(a),len(b)
    c=feasible_support(m,n,original_cost,baseline)
    baseline={e:q for e,q in baseline.items() if q}
    exact_best=sum(q*original_cost[e] for e,q in baseline.items())
    diag={'status':'iteration_limit','forced_zero_edges':len(original_cost)-len(c),'iterations':0,
          'scaling':'symmetric_half_step' if symmetric else 'alternating_log_scaling',
          'support_atoms':[m,n],'baseline_cost_exact':str(exact_best)}
    # Distance ratios are rounded only for the iterative candidate. Certification uses exact inputs.
    try:
        af=np.array([float(x) for x in a]);bf=np.array([float(x) for x in b])
        if not np.all(af>0) or not np.all(bf>0):
            diag['status']='unresolved_log_scaling';return diag,None
        K=np.full((m,n),-np.inf)
        for (i,j),v in c.items():
            ratio=float(v/eps)
            if not math.isfinite(ratio):
                diag['status']='unresolved_log_scaling';return diag,None
            K[i,j]=-ratio
    except OverflowError:
        diag['status']='unresolved_log_scaling';return diag,None
    la,lb=np.log(af),np.log(bf);v=np.zeros(n)
    maxwork=min(maxiter,max(1,20_000_000//(m*n)))
    next_check=1
    with np.errstate(over='ignore',under='ignore',invalid='ignore'):
        for it in range(1,maxwork+1):
            if symmetric:
                # A common potential preserves symmetry; averaging the old and
                # fixed-point logs halves the marginal log correction.
                u=0.5*(v-logsumexp(K+lb+v,axis=1))
                v=u
            else:
                u=-logsumexp(K+lb+v,axis=1)
                v=-logsumexp(K+(la+u)[:,None],axis=0)
            if it!=next_check and it!=maxwork:continue
            next_check=it+min(100,max(5,it//3))
            if not np.all(np.isfinite(u)) or not np.all(np.isfinite(v)):
                diag['status']='unresolved_log_scaling';return diag,None
            log_plan=K+(la+u)[:,None]+(lb+v)[None,:]
            residual=float(max(np.max(abs(np.expm1(logsumexp(log_plan,axis=1)-la))),
                               np.max(abs(np.expm1(logsumexp(log_plan,axis=0)-lb)))))
            diag.update(iterations=it,iterative_relative_margin_error=residual if math.isfinite(residual) else None)
            if not math.isfinite(residual) or F(residual)>mtol:continue
            matrix=np.exp(log_plan)
            if not np.all(np.isfinite(matrix)):continue
            raw={e:float(matrix[e]) for e in c}
            bracket,plan=certify(a,b,c,baseline,u,v,raw,eps,exact_best)
            if F(bracket['gap_upper'])<=gtol:
                diag.update(bracket,status='converged',_potentials=([str(F(float(x))) for x in u],[str(F(float(x))) for x in v]))
                return diag,plan
            diag['last_gap_upper']=bracket['gap_upper']
    if maxwork!=maxiter:diag['status']='iteration_work_limit'
    return diag,None


def evaluate(cfg,unit,metric,left,right,a,b,cost,baseline,restricted):
    eps,mtol,gtol,maxiter=settings(cfg,unit)
    result=dict(status='pending',distance_unit=unit,epsilon_exact=str(eps),epsilon_source=cfg['source'],
                mass_tolerance_exact=str(mtol),gap_tolerance_exact=str(gtol),max_iterations=maxiter,
                reference_measure='unit group masses, product a_i b_j',debias_requested=cfg.get('debias',False))
    cross,plan=solve(a,b,cost,baseline,eps,mtol,gtol,maxiter)
    result['cross']=cross;result['status']=cross['status']
    table={}
    if plan is None:return result,table
    def ids(atom):
        import json
        return json.dumps([k for k,_ in atom[1]],ensure_ascii=False,separators=(',',':'))
    def export_certificate(name,diagnostic,solution,prices,first,second,aw,bw):
        coupling=table.setdefault('entropic_support_coupling',[])
        for (i,j),x in sorted(solution.items()):
            if x:
                coupling.append(dict(comparison=name,reference_ids=ids(first[i]),comparison_ids=ids(second[j]),
                    mass_exact=str(x),distance_exact=str(prices[i,j]),mass=str(dec(x,ROUND_CEILING))))
        duals=table.setdefault('entropic_dual_potentials',[])
        f,g=diagnostic.pop('_potentials')
        for side,atoms,weights,pot in (('left',first,aw,f),('right',second,bw,g)):
            for atom,q,phi in zip(atoms,weights,pot):
                duals.append(dict(comparison=name,side=side,material_ids=ids(atom),atom_mass_exact=str(q),
                                  potential_over_epsilon_exact=phi))
    export_certificate('cross',cross,plan,cost,left,right,a,b)
    if not cfg.get('debias',False):return result,table
    if restricted:
        result.update(status='debiased_unavailable',debiased={'status':'self_support_unspecified'})
        return result,table
    self_solves={}
    for label_key,atoms,weights in [('reference',left,a),('comparison',right,b)]:
        if len(atoms)**2>MAX_EDGES:
            result.update(status='debiased_unavailable',debiased={'status':'self_edge_limit'})
            return result,table
        d={}
        for i,(p,_) in enumerate(atoms):
            for j,(q,_) in enumerate(atoms):
                delta=[abs(h-k) for h,k in zip(p,q)]
                d[i,j]=(sum if metric=='manhattan' else max)(delta)
        self_solves[label_key],own_plan=solve(weights,weights,d,{(i,i):q for i,q in enumerate(weights)},eps,mtol,gtol,maxiter,symmetric=True)
        result['self_'+label_key]=self_solves[label_key]
        if self_solves[label_key]['status']!='converged':
            result.update(status='debiased_unavailable',debiased={'status':self_solves[label_key]['status']})
            return result,table
        export_certificate('self_'+label_key,self_solves[label_key],own_plan,d,atoms,atoms,weights,weights)
    lo=F(cross['dual_lower'])-sum(F(x['objective_upper']) for x in self_solves.values())/2
    hi=F(cross['objective_upper'])-sum(F(x['dual_lower']) for x in self_solves.values())/2
    result['debiased']=dict(status='bounded',value=str(dec((lo+hi)/2,ROUND_CEILING)),
                            lower=str(dec(lo,ROUND_FLOOR)),upper=str(dec(hi,ROUND_CEILING)),
                            interpretation='Debiased objective contrast at this epsilon; metric properties depend on the kernel.')
    return result,table
