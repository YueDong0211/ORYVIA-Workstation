"""Unregularized finite optimal transport on prespecified, common feature scales."""
import heapq
import math
from fractions import Fraction

REFERENCE='https://arxiv.org/abs/1803.00567'
MAX_EDGES=16384


def label(s):
    if not isinstance(s,str) or not s or s!=s.strip() or len(s)>320 or any(ord(c)<32 for c in s):
        raise ValueError('Use nonempty metric, unit, source and material identifiers.')
    return s


def rational(value):
    if type(value) not in (str,int,float) or len(str(value))>180:
        raise ValueError('Expected a finite weight, scale or Lipschitz constant.')
    if isinstance(value,str):
        import re
        if not re.fullmatch(r'[+-]?(?:\d+/\d+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)',value):
            raise ValueError('Use numbers, quoted decimal/scientific values or integer ratios.')
        exponent=re.search(r'[eE]([+-]?\d+)$',value)
        if exponent and abs(int(exponent[1]))>500:
            raise ValueError('Transport exponents must be within ±500.')
    try:q=Fraction(value)
    except (TypeError,ValueError,ZeroDivisionError,OverflowError) as exc:
        raise ValueError('Weight, scale or Lipschitz constant is not a finite number.') from exc
    if max(q.numerator.bit_length(),q.denominator.bit_length())>2048:
        raise ValueError('Value exceeds the exact transport arithmetic limit.')
    return q


def design(cfg, names, original_ids):
    required={'metric_id','metric','distance_unit','scale_source','features','weights'}
    if not isinstance(cfg,dict) or not required<=set(cfg) or set(cfg)-required-{'allowed_pairs','conditional_mean','entropic'}:
        raise ValueError('Supply the transport metric, units, fixed feature scales, source and material weights.')
    for k in ('metric_id','distance_unit','scale_source'):label(cfg[k])
    if cfg['metric'] not in ('manhattan','chebyshev'):raise ValueError('Choose Manhattan or Chebyshev distance.')
    features=cfg['features']
    if not isinstance(features,dict) or set(features)!=set(names):
        raise ValueError('Bind a positive common scale to every named feature.')
    scales=[]
    for name in names:
        entry=features[name]
        if not isinstance(entry,dict) or set(entry)!={'unit','units_per_distance'}:raise ValueError('Each feature needs its unit and units_per_distance.')
        label(entry['unit'])
        q=rational(entry['units_per_distance'])
        if q<=0:raise ValueError('Every common feature scale must be positive.')
        scales.append(q)
    w=cfg['weights']
    if w=='equal_within_group':weights={k:Fraction(1) for k in original_ids}
    elif isinstance(w,dict) and set(w)==set(original_ids):weights={k:rational(w[k]) for k in original_ids}
    else:raise ValueError('Provide one weight for every original material ID, or equal_within_group.')
    if any(v<0 for v in weights.values()):raise ValueError('Negative transport weights are invalid.')
    conditional=cfg.get('conditional_mean')
    if conditional is not None:
        if not isinstance(conditional,dict) or set(conditional)!={'metric_id','distance_unit','outcome_unit','lipschitz','source','prespecified','shared_conditional_mean_confirmed'}:
            raise ValueError('Declare the complete conditional-mean design, or omit it to compute distance alone.')
        for k in ('metric_id','distance_unit','outcome_unit','source'):label(conditional[k])
        if cfg['metric_id']!=conditional['metric_id'] or cfg['distance_unit']!=conditional['distance_unit']:
            raise ValueError('The Lipschitz constant must refer to exactly the same metric and distance unit.')
        if any(type(conditional[k]) is not bool for k in ('prespecified','shared_conditional_mean_confirmed')):
            raise ValueError('State whether the common conditional mean and prior constant are supported.')
        if rational(conditional['lipschitz'])<0:raise ValueError('A Lipschitz constant cannot be negative.')
    if 'entropic' in cfg:
        from workstation_entropic_transport import settings
        settings(cfg['entropic'],cfg['distance_unit'])
    return scales,weights,conditional


class ExactDenominatorLimit(ValueError):
    pass


def denominator(values):
    value=1
    for q in values:
        value=math.lcm(value,q.denominator)
        if value.bit_length()>8192:raise ExactDenominatorLimit('Joint rational denominators exceed the exact arithmetic budget.')
    return value


def mincost(a,b,costs):
    """Successive shortest augmenting paths with integer capacities and reduced costs."""
    m,n=len(a),len(b)
    total=sum(a)
    source=m+n; sink=source+1
    adj=[[] for _ in range(sink+1)]
    def edge(i,j,capacity,price):
        fr=[j,len(adj[j]),capacity,price]
        adj[i].append(fr);adj[j].append([i,len(adj[i])-1,0,-price])
        return fr
    for i,wi in enumerate(a):edge(source,i,wi,0)
    links={key:edge(i,m+j,total+1,price) for key,price in costs.items() for i,j in [key]}
    for j,wj in enumerate(b):edge(m+j,sink,wj,0)
    potential=[0]*len(adj)
    sent=0;steps=0;visits=0
    while sent<total:
        dist=[None]*len(adj);dist[source]=0
        parent=[None]*len(adj);queue=[(0,source)]
        while queue:
            du,i=heapq.heappop(queue)
            if du!=dist[i]:continue
            if i==sink:break
            visits+=len(adj[i])
            if visits>50_000_000:
                return 'exact_work_limit',None,None,steps
            for k,(j,_,cap,price) in enumerate(adj[i]):
                if not cap:continue
                rc=price+potential[i]-potential[j]
                if rc<0:raise ArithmeticError('Negative residual reduced cost.')
                candidate=du+rc
                if dist[j] is None or candidate<dist[j]:
                    dist[j]=candidate;parent[j]=(i,k)
                    heapq.heappush(queue,(candidate,j))
        if dist[sink] is None:return 'infeasible_allowed_edges',None,None,steps
        for i,v in enumerate(dist):potential[i]+=dist[sink] if v is None else min(v,dist[sink])
        amount=total-sent;j=sink
        while j!=source:
            i,k=parent[j];amount=min(amount,adj[i][k][2]);j=i
        j=sink
        while j!=source:
            i,k=parent[j];fr=adj[i][k];fr[2]-=amount;adj[j][fr[1]][2]+=amount;j=i
        sent+=amount;steps+=1
    flow={ij:total+1-e[2] for ij,e in links.items() if e[2]!=total+1}
    return 'optimal',flow,([-v for v in potential[:m]],potential[m:m+n]),steps


def analyze(cfg, payload, kept_ids):
    ids=payload['sample_ids'];names=payload['feature_names']
    groups=dict(zip(ids,payload['groups']))
    ref=payload['reference_group']
    scales,weights,conditional=design(cfg,names,ids)
    kept=set(kept_ids)
    group_names=sorted(set(groups.values()))
    other=next(g for g in group_names if g!=ref)
    table={}
    report={'status':'pending','metric':cfg['metric'],'metric_id':cfg['metric_id'],'distance_unit':cfg['distance_unit'],
            'scale_source':cfg['scale_source'],'reference_group':ref,'comparison_group':other,
            'cost_exact':None,'wasserstein_1_exact':None,'mean_difference_bound_exact':None,
            'max_marginal_residual_exact':None,'primal_dual_gap_exact':None,'bound_status':'not_requested' if conditional is None else 'transport_unavailable',
            'weighting':'Each group normalized independently; zero-mass materials retained in the weight ledger.',
            'scope':'Empirical feature measures. A coupling transports mass and does not identify material pairs or ancestry.'}
    if 'entropic' in cfg:report['entropic']={'status':'baseline_unavailable'}
    allowed=cfg.get('allowed_pairs')
    if allowed is not None:
        if not isinstance(allowed,list) or len(allowed)>MAX_EDGES:
            raise ValueError('Provide an explicit list of allowed reference/comparison ID pairs.')
        pairs=set()
        for pair in allowed:
            if (not isinstance(pair,list) or len(pair)!=2 or any(not isinstance(x,str) for x in pair)
                    or groups.get(pair[0])!=ref or groups.get(pair[1])!=other or tuple(pair) in pairs):
                raise ValueError('Allowed edges need unique reference/comparison ID pairs in this direction.')
            pairs.add(tuple(pair))
    else:pairs=None
    report['restricted_support']=pairs is not None
    totals={g:sum((weights[i] for i in ids if groups[i]==g),Fraction()) for g in group_names}
    table['transport_marginals']=[dict(material=i,group=groups[i],weight_exact=str(weights[i]),
        mass_exact=str(weights[i]/totals[groups[i]]) if totals[groups[i]] else None,
        observed_all_features=i in kept) for i in sorted(ids)]
    if not all(totals.values()):
        report['status']='group_has_zero_weight';return report,table
    if any(weights[i] for i in ids if i not in kept):
        report['status']='missing_positive_mass_features';return report,table
    groups_of_atoms={g:{} for g in group_names}
    for i,row in zip(ids,payload['features']):
        if not weights[i]:continue
        # Input feature parsing is shared with SMD/MMD. Integers retain their exact
        # value; floating coordinates refer to the actual received binary64 values.
        position=tuple(Fraction(v)/s for v,s in zip(row,scales))
        key=(position,i if pairs is not None else '')
        groups_of_atoms[groups[i]].setdefault(key,[]).append((i,weights[i]/totals[groups[i]]))
    def atoms(g):
        return [(key[0],sorted(members)) for key,members in sorted(groups_of_atoms[g].items())]
    left,right=atoms(ref),atoms(other)
    if pairs is None and len(left)*len(right)>MAX_EDGES:
        report['status']='exact_edge_limit';return report,table
    allowed_indices=None
    if pairs is not None:
        li={m[0][0]:k for k,(_,m) in enumerate(left)}
        ri={m[0][0]:k for k,(_,m) in enumerate(right)}
        allowed_indices={(li[p],ri[q]) for p,q in pairs if p in li and q in ri}
    edges=((i,j) for i in range(len(left)) for j in range(len(right))) if allowed_indices is None else iter(sorted(allowed_indices))
    cost={}
    for i,j in edges:
        differences=[abs(x-z) for x,z in zip(left[i][0],right[j][0])]
        cost[i,j]=sum(differences,Fraction()) if cfg['metric']=='manhattan' else max(differences)
    a=[sum((v for _,v in m),Fraction()) for _,m in left]
    b=[sum((v for _,v in m),Fraction()) for _,m in right]
    try:
        mass_den=denominator(a+b)
        price_den=denominator(cost.values())
    except ExactDenominatorLimit:
        report['status']='exact_arithmetic_limit'
        return report,table
    amounts=[int(q*mass_den) for q in a];demands=[int(q*mass_den) for q in b]
    prices={ij:int(q*price_den) for ij,q in cost.items()}
    state,flow,potentials,steps=mincost(amounts,demands,prices)
    report.update(status=state,augmentations=steps,reference_support_atoms=len(left),comparison_support_atoms=len(right))
    if state!='optimal':return report,table
    u,v=potentials
    primal=Fraction(sum(n*prices[ij] for ij,n in flow.items()),mass_den*price_den)
    dual=Fraction(sum(x*y for x,y in zip(amounts,u))+sum(x*y for x,y in zip(demands,v)),mass_den*price_den)
    infeas=max([0]+[u[i]+v[j]-price for (i,j),price in prices.items()])
    if infeas or primal!=dual:raise ArithmeticError('Coupling failed its exact dual certificate.')
    report.update(cost_exact=str(primal),wasserstein_1_exact=str(primal) if pairs is None else None,
                  dual_lower_exact=str(dual),dual_violation_exact='0',primal_dual_gap_exact=str(primal-dual))
    # Split aggregated equal-coordinate atoms back to the original material IDs.
    remaining={r['material']:Fraction(r['mass_exact']) for r in table['transport_marginals']}
    li=[0]*len(left);ri=[0]*len(right);ledger=[]
    for (i,j),amount in sorted(flow.items()):
        q=Fraction(amount,mass_den)
        while q:
            h=left[i][1][li[i]][0];k=right[j][1][ri[j]][0]
            used=min(q,remaining[h],remaining[k])
            if used<=0:raise ArithmeticError('Invalid atom allocation.')
            ledger.append(dict(reference_id=h,comparison_id=k,mass_exact=str(used),distance_exact=str(cost[i,j]),
                               cost_contribution_exact=str(used*cost[i,j])))
            remaining[h]-=used;remaining[k]-=used;q-=used
            if not remaining[h]:li[i]+=1
            if not remaining[k]:ri[j]+=1
    residual=max(map(abs,remaining.values()))
    if residual:raise ArithmeticError('Disaggregated coupling failed an original material marginal.')
    report['max_marginal_residual_exact']=str(residual)
    table['transport_coupling']=ledger
    table['transport_dual_potentials']=[dict(material=i,group=g,potential_exact=str(Fraction(p,price_den)))
        for g,atoms_g,pot in ((ref,left,u),(other,right,v)) for (_,members),p in zip(atoms_g,pot) for i,_ in members]
    if conditional is not None:
        report['conditional_mean_design']=conditional.copy()
        if conditional['prespecified'] and conditional['shared_conditional_mean_confirmed']:
            report.update(bound_status='conditional_empirical_bound',mean_difference_bound_exact=str(primal*rational(conditional['lipschitz'])),
                          outcome_unit=conditional['outcome_unit'])
        else:report['bound_status']='assumptions_unconfirmed'
    if 'entropic' in cfg:
        from workstation_entropic_transport import evaluate
        er,et=evaluate(cfg['entropic'],cfg['distance_unit'],cfg['metric'],left,right,a,b,cost,
                       {ij:Fraction(q,mass_den) for ij,q in flow.items()},pairs is not None)
        report['entropic']=er;table.update(et)
    return report,table
