"""Workstation-only comparative genome and network diagnostics.

run(payload) dispatches on 'method'. The small synthetic examples in examples()
are input templates, not training or validation data. No cross-species call is
inferred from SNP dosages or from absence of a row in a synteny anchor file.
"""
from __future__ import annotations

import math
import random
from collections import Counter, defaultdict
from fractions import Fraction
from workstation_phase_precision import periodic_radian

SCHEMA = "oryvia.network_evolution.v1"
SOURCES = {
    "synteny_retention": ["https://doi.org/10.1038/s41467-026-77785-6", "https://doi.org/10.1093/nar/gkr1293","https://doi.org/10.1016/j.neuroimage.2014.01.060"],
    "bond_percolation": ["https://doi.org/10.1103/PhysRevE.64.016706"],
    "phase_order": ["https://doi.org/10.1007/BFb0013365", "https://doi.org/10.1088/1367-2630/16/8/085013"],
    "attachment_comparison": ["https://doi.org/10.1126/science.286.5439.509","https://doi.org/10.1038/s41598-021-84085-0"],
}


def _name(x):
    if not isinstance(x, str) or not x.strip():
        raise ValueError("A nonempty identifier or source is required.")
    return x


def _list(x, name):
    if not isinstance(x, list):
        raise ValueError(f"{name} must be a JSON list.")
    return x


def _ratio(x):
    if isinstance(x, bool) or not isinstance(x, (int, float, str)):
        raise ValueError("Use a number, decimal, scientific notation or numerator/denominator.")
    try:
        token=str(x)
        if len(token)>384: raise ValueError("Numeric literal too long.")
        if "e" in token.lower() and abs(int(token.lower().split("e",1)[1]))>1024:
            raise ValueError("Decimal exponent exceeds the supported range.")
        return Fraction(token)
    except (ValueError, OverflowError, ZeroDivisionError) as exc:
        raise ValueError("Expected a finite numeric value.") from exc


def _num(x):
    try:
        n = float(_ratio(x))
    except OverflowError as exc:
        raise ValueError("Value exceeds the numeric range.") from exc
    if not math.isfinite(n):
        raise ValueError("Expected a finite value.")
    return n


def _int(x, lower, upper, name):
    if type(x) is not int or not lower <= x <= upper:
        raise ValueError(f"{name} must be an integer between {lower} and {upper}.")
    return x


def _rows(x):
    out = _list(x, "rows")
    if not 1 <= len(out) <= 500000 or not all(isinstance(r, dict) for r in out):
        raise ValueError("Supply a nonempty list of named rows.")
    return out


def _retention(req):
    source = {s: _name(req.get(s)) for s in ("left_assembly", "right_assembly", "anchor_source", "callability_source")}
    if source["left_assembly"] == source["right_assembly"]:
        raise ValueError("Identify the two assemblies/subgenomes separately.")
    data = _rows(req.get("rows"))
    groups = defaultdict(Counter)
    total = Counter()
    ids = set()
    for r in data:
        loc, block = _name(r.get("locus")), _name(r.get("block"))
        if loc in ids:
            raise ValueError(f"Duplicate ancestral locus: {loc}")
        ids.add(loc)
        if "left" not in r or "right" not in r:
            raise ValueError("Provide left and right calls; use null for an unresolved call.")
        pair = tuple(r[k] for k in ("left", "right"))
        if any(v not in (None, "retained", "absent", "unknown") for v in pair):
            raise ValueError("Use retained, absent (confirmed callable), unknown or null.")
        pair = tuple({"retained": 1, "absent": 0, "unknown": None, None: None}[v] for v in pair)
        groups[block][pair] += 1
        total[pair] += 1

    def summarize(counts):
        n = sum(counts.values())
        n_pair = sum(count for (a,b),count in counts.items() if None not in (a,b))
        diff = counts[(1,0)] - counts[(0,1)]
        lo = sum(((0 if a is None else a) - (1 if b is None else b))*c for (a,b),c in counts.items())
        hi = sum(((1 if a is None else a) - (0 if b is None else b))*c for (a,b),c in counts.items())
        return dict(n_loci=n, n_paired=n_pair, n_unresolved=n-n_pair,
                    both_retained=counts[(1,1)], neither_retained=counts[(0,0)],
                    left_only=counts[(1,0)], right_only=counts[(0,1)],
                    paired_retention_difference=diff/n_pair if n_pair else None,
                    full_panel_difference_bounds=[lo/n,hi/n],
                    full_panel_bound_numerators=[lo,hi], denominator=n)
    # Only nine possible paired states: removing any block has constant cost.
    blocks=[]
    for block,counts in groups.items():
        excluded=summarize(total-counts) if len(groups)>1 else None
        blocks.append({"block":block, **summarize(counts),
                       "difference_if_block_omitted":excluded["paired_retention_difference"] if excluded else None,
                       "full_bounds_if_block_omitted":excluded["full_panel_difference_bounds"] if excluded else None})
    extra={}
    if "functional_pairs" in req:
        from workstation_functional_retention import analyze
        design,units=analyze(data,req["functional_pairs"])
        extra.update(functional_retention=design,functional_units=units)
        if design["evidence_status"]!="informed":
            extra["status"]="partial"
    if "window_scan" in req:
        from workstation_synteny_scan import scan
        extra["windows"],extra["window_design"]=scan(blocks,req["window_scan"])
    return dict(source=source, panel=summarize(total), blocks=blocks, **extra,
                estimand="Left minus right retained fraction in a declared panel of ancestral syntenic loci.",
                interpretation="Bounds allow every unresolved call to be either present or absent. Omitting each block describes sensitivity to that genomic region. Neither calculation is a confidence interval or evidence of selection.")


def _graph(req, field="nodes", efield="edges"):
    raw=_list(req.get(field), field)
    input_edges=_list(req.get(efield), efield)
    if len(raw)>200000 or len(input_edges)>500000:
        raise ValueError("Use at most 200000 nodes and 500000 edges per graph.")
    nodes = [_name(x) for x in raw]
    ids = {n:i for i,n in enumerate(nodes)}
    if not nodes or len(nodes)!=len(ids):
        raise ValueError("Provide distinct nodes including known isolates.")
    edges, seen = [], set()
    for e in input_edges:
        if not isinstance(e, list) or len(e)!=2 or any(not isinstance(k,str) or k not in ids for k in e):
            raise ValueError("Edges must contain two declared node identifiers.")
        a,b = sorted((ids[e[0]], ids[e[1]]))
        if a==b or (a,b) in seen:
            raise ValueError("Loops and repeated undirected edges are not supported.")
        seen.add((a,b)); edges.append((a,b))
    return nodes, edges


def _components(n, pairs):
    parent=list(range(n)); size=[1]*n; largest=1; count=n
    def root(i):
        while i!=parent[i]:
            parent[i]=parent[parent[i]]; i=parent[i]
        return i
    for a,b in pairs:
        a,b=root(a),root(b)
        if a==b: continue
        if size[a]<size[b]: a,b=b,a
        parent[b]=a; size[a]+=size[b]; count-=1
        largest=max(largest,size[a])
    return largest/n,count


def _percolation(req):
    nodes,edges = _graph(req)
    n,m=len(nodes),len(edges)
    source = _name(req.get("edge_source"))
    p = sorted({_ratio(v) for v in _list(req.get("occupancies"),"occupancies")})
    if not p or any(v<0 or v>1 for v in p):
        raise ValueError("Supply at least one bond occupancy in [0,1].")
    if len(p)>128: raise ValueError("At most 128 occupancies per curve.")
    grid=1
    for pi in p:
        grid=math.lcm(grid,pi.denominator)
        if grid.bit_length()>4096: raise ValueError("Occupancy grid denominators exceed the exact sampling budget.")
    cuts=[pi.numerator*(grid//pi.denominator) for pi in p]
    seed=_int(req.get("seed",1),0,2**53-1,"seed")
    mode=req.get("mode","independent_thinning")
    if mode=="independent_thinning" and "joint_edge_draws" not in req:
        repetitions=_int(req.get("repetitions",256),2,100000,"repetitions")
        draws=None
    elif mode=="posterior_joint_draws":
        draws=_list(req.get("joint_edge_draws"),"joint_edge_draws")
        repetitions=len(draws)
        if "repetitions" in req or not 1<=repetitions<=100000:
            raise ValueError("Joint draws determine the replicate count.")
    else:
        raise ValueError("Choose independent_thinning or posterior_joint_draws; do not mix their inputs.")
    if repetitions*len(p)*(n+m)>25_000_000:
        raise ValueError("Network simulation exceeds the work budget; reduce occupancies or replicates.")
    rng=random.Random(seed)
    means=[0.]*len(p); m2=[0.]*len(p); counts=[0]*len(p); active_count=0
    for k in range(repetitions):
        if draws is not None:
            row=draws[k]
            if not isinstance(row,list) or len(row)!=m or any(type(v) not in (bool,int) or v not in (0,1) for v in row):
                raise ValueError("Each joint draw must have one observed 0/1 indicator per edge in the listed order.")
        else:
            row=None
        thresholds=[rng.randrange(grid) if row is None or row[j] else grid for j in range(m)]
        active_count+=sum(u<grid for u in thresholds)
        for i,cut in enumerate(cuts):
            lcc,cc=_components(n,(e for e,u in zip(edges,thresholds) if u<cut))
            delta=lcc-means[i]
            means[i]+=delta/(k+1); m2[i]+=delta*(lcc-means[i]); counts[i]+=cc
    return dict(mode=mode, edge_source=source, node_count=n, edge_count=m, repetitions=repetitions, seed=seed,
                mean_active_edges_before_thinning=active_count/repetitions,
                curve=[dict(occupancy=str(pi), mean_largest_component_fraction=means[i],
                       mean_components=counts[i]/repetitions,
                       monte_carlo_se=(math.sqrt(max(0.,m2[i])/(repetitions-1)/repetitions) if mode=="independent_thinning" else None))
                       for i,pi in enumerate(p)],
                interpretation="Each available edge survives an independent perturbation with the stated occupancy. Joint posterior draws preserve dependence before thinning. No independent-draw SE is assigned to supplied draws. A finite graph curve does not identify an asymptotic phase transition.")


def _phase(req):
    mode=req.get("mode","order")
    if mode=="coupling":
        if "rows" in req: raise ValueError("Use the phase matrix for coupling; rows are only for descriptive order.")
        try:
            return _phase_coupling(req)
        except (OverflowError, FloatingPointError, ZeroDivisionError) as exc:
            raise ValueError("Time or phase increments exceed numeric resolution. Rescale the declared units.") from exc
    if mode!="order" or set(req)-{"method","mode","phase_unit","phase_source","rows"}:
        raise ValueError("Select mode=coupling explicitly for longitudinal phase inputs.")
    unit=req.get("phase_unit"); source=_name(req.get("phase_source"))
    if unit not in ("radians","degrees","cycles"): raise ValueError("Declare radians, degrees or cycles.")
    groups=defaultdict(list); seen=set()
    for r in _rows(req.get("rows")):
        key=(_name(r.get("observation")), _name(r.get("node")))
        if key in seen: raise ValueError("Duplicate node within observation.")
        seen.add(key)
        if "phase" not in r: raise ValueError("Supply phase, or null when unobserved.")
        w=_ratio(r.get("weight",1))
        if w<0: raise ValueError("Phase weights must be nonnegative.")
        angle=r["phase"]
        if angle is not None:
            if unit=="radians": angle=periodic_radian(_ratio(angle))
            else: angle=float((_ratio(angle)/(360 if unit=="degrees" else 1)) % 1)*math.tau
        groups[key[0]].append((angle,w))
    out=[]
    for k,entries in groups.items():
        observed=[(x,w) for x,w in entries if x is not None and w>0]
        if observed:
            scale=max(w for _,w in observed)
            normalized=[(x,float(w/scale)) for x,w in observed]
            total=math.fsum(w for _,w in normalized)
            a=math.fsum(w*math.cos(x) for x,w in normalized)/total
            b=math.fsum(w*math.sin(x) for x,w in normalized)/total
            R=min(1.,math.hypot(a,b))
        else: R=None
        out.append(dict(observation=k,n_records=len(entries),n_used=len(observed),n_missing=sum(x is None for x,_ in entries),
                        phase_order=R,mean_direction_radians=(math.atan2(b,a) if R is not None and R>16*math.ulp(1.) else None)))
    return dict(phase_source=source,phase_unit=unit,rows=out,
                interpretation="Weighted circular order is descriptive. Static effect signs and unordered categories are not measured phases; estimating oscillator coupling requires longitudinal data.")


def _phase_coupling(req):
    """Fit increments on the training prefix; validation uses measured start states, never future states."""
    import numpy as np
    nodes,edges=_graph(req)
    phase_source=_name(req.get("phase_source"));edge_source=_name(req.get("edge_source"))
    time_unit=_name(req.get("time_unit"));unit=req.get("phase_unit")
    if req.get("unwrapped") is not True or unit not in ("radians","degrees","cycles"):
        raise ValueError("Provide measured unwrapped phases, declare unwrapped=true and radians, degrees or cycles.")
    raw_time=_list(req.get("times"),"times");raw_phases=_list(req.get("phases"),"phases")
    T=len(raw_time);n=len(nodes)
    if T<4 or len(raw_phases)!=T or T*n>100000 or (T-1)*(n+len(edges))>1000000:
        raise ValueError("Provide at least four common time points and one phase row per time; regional work limit is 100000 phase cells and one million node/edge steps.")
    train=_int(req.get("train_intervals",max(2,7*(T-1)//10)),2,T-2,"train_intervals")
    times=[_ratio(t) for t in raw_time]
    dt=[float(b-a) for a,b in zip(times,times[1:])]
    if any(not math.isfinite(v) or v<=0 for v in dt):
        raise ValueError("Sampling times must be strictly increasing, with representable intervals.")
    phase=[]
    for r in raw_phases:
        if not isinstance(r,list) or len(r)!=n:
            raise ValueError("Phase columns follow the declared node order. Use explicit null for missing measurements.")
        phase.append([None if x is None else _ratio(x) for x in r])
    turn={"degrees":360,"cycles":1}.get(unit)
    def radians(diff,periodic=False):
        # Subtract before conversion: a large common epoch or phase origin must not destroy small changes.
        if turn:
            turns=diff/turn
            if periodic:turns-=round(turns)
            value=float(turns)*math.tau
        else: value=periodic_radian(diff) if periodic else float(diff)
        if not math.isfinite(value) or (not periodic and value==0 and diff!=0):
            raise ValueError("Phase increment cannot be represented in radians.")
        return value
    adj=[[] for _ in nodes]
    for a,b in edges: adj[a].append(b);adj[b].append(a)
    train_data=[[] for _ in nodes];test_data=[]
    for t in range(T-1):
        a,b=phase[t:t+2]
        for i,neigh in enumerate(adj):
            if a[i] is None or b[i] is None or any(a[j] is None for j in neigh):continue
            h=math.fsum(math.sin(radians(a[j]-a[i],True)) for j in neigh)/len(neigh) if neigh else 0.
            delta=radians(b[i]-a[i])
            if t<train:train_data[i].append((dt[t],h,delta))
            else:test_data.append((t,i,dt[t],h,delta))
    # Normalize time by a training-only common factor; this keeps design rank and the
    # increment least-squares objective unchanged under a time-unit conversion.
    dt_scale=max(dt[:train]);means={};xs=[];ys=[];ntrain=0
    with np.errstate(over='raise',invalid='raise',divide='raise'):
        for i,data in enumerate(train_data):
            if not data:continue
            step,h,y=np.asarray(data,dtype=float).T;d=step/dt_scale
            norm=float(d@d)
            if norm==0: raise ValueError("Training intervals are too disparate to resolve; rescale or partition the series.")
            # Frisch-Waugh-Lovell: remove each node's column d before estimating the common coefficient.
            mh=float((d*d)@h/norm);yb=float(d@y/norm)
            means[i]=(mh,yb);xs.append(d*(h-mh));ys.append(y-d*yb);ntrain+=len(d)
        xx=np.concatenate(xs) if xs else np.array([])
        yy=np.concatenate(ys) if ys else np.array([])
        sn=float(np.linalg.norm(xx));d_norm=math.sqrt(math.fsum((row[0]/dt_scale)**2 for rows in train_data for row in rows))
        numeric_tol=64*math.ulp(1.)
        drive_ratio=sn/d_norm if d_norm else 0.
        identified=drive_ratio>numeric_tol
        ks=float((xx/sn)@yy/sn) if identified else None
        k=ks/dt_scale if identified else None
        omega={i:(yb-ks*mh)/dt_scale for i,(mh,yb) in means.items()} if identified else {}
        baseline={i:yb/dt_scale for i,(_,yb) in means.items()}
    held=[];res_c=[];res_b=[];observed=[];informative_b=[];informative_c=[]
    for t,i,d,h,y in test_data:
        if i not in baseline:continue
        yb=d*baseline[i]; yc=d*(omega[i]+k*h) if identified else None
        # Profiling the node intercept gives forecast(K) - forecast(0) = dt*K*(h-hbar_train).
        # A held target can have a valid prediction yet give no contrast at any K.
        centered_drive=h-means[i][0]
        sensitive=abs(centered_drive)>numeric_tol
        if sensitive:
            informative_b.append(y-yb)
            if identified:informative_c.append(y-yc)
        held.append(dict(coupling_drive_minus_training_mean=centered_drive,coupling_sensitive=sensitive,interval=t+1,start_time=raw_time[t],end_time=raw_time[t+1],node=nodes[i],observed_increment_rad=y,baseline_increment_rad=yb,
                         coupled_increment_rad=yc,baseline_error_rad=y-yb,coupled_error_rad=None if yc is None else y-yc))
        res_b.append(y-yb);observed.append(y)
        if identified:res_c.append(y-yc)
    def rms(x):
        if not x:return None
        scale=max(map(abs,x))
        return scale*math.sqrt(math.fsum((z/scale)**2 for z in x)/len(x)) if scale else 0.
    rb=rms(res_b);rc=rms(res_c)
    gain=None if rc is None else rb-rc
    gain_tol=None if gain is None else numeric_tol*max(rb,rc,rms(observed))
    if any(not math.isfinite(z) for z in [*baseline.values(),*omega.values(),*(v for v in (k,rb,rc,gain) if v is not None)]):
        raise ValueError("Time or phase units do not permit finite estimates; rescale the series.")
    contrast_rows=len(informative_b)
    full=identified and len(means)==n and contrast_rows>0
    return dict(mode="coupling",status="complete" if full else "partial",phase_source=phase_source,
        edge_source=edge_source,phase_unit=unit,time_unit=time_unit,rate_unit="radians per "+time_unit,
        model="Discrete one-step degree-normalized sine coupling; an isolated node has zero drive.",
        global_coupling=k,identifiable=identified,within_node_drive_rms=drive_ratio,
        loss="Sum of squared one-step phase increment errors (radians squared); each eligible node-interval has equal weight. Errors on adjacent intervals can share measurement noise; no independent-error p-value or CI is reported.",
        drive_diagnostic="Within-node drive variation after subtracting node means weighted by squared interval duration. The tolerance is a floating-point rank check, not a scientific significance threshold.",
        numerical_identifiability_tolerance=numeric_tol,training_intervals=train,n_training_node_intervals=ntrain,
        n_training_skipped=train*n-ntrain,heldout_intervals=T-1-train,heldout_scored=len(held),
        heldout_skipped=(T-1-train)*n-len(held),baseline_rmse_rad=rb,coupled_rmse_rad=rc,
        heldout_coupling_sensitive=contrast_rows,heldout_contrast_baseline_rmse_rad=rms(informative_b),
        heldout_contrast_coupled_rmse_rad=rms(informative_c),
        heldout_contrast_definition="A scored increment can distinguish coupling from refitted node-specific constant drift only if its start drive differs from its node-specific duration-squared weighted training mean. Difference in predicted increments equals duration times K times this contrast. The tolerance measures numerical resolution, not effect size.",
        rmse_reduction_rad=gain,heldout_comparison=("not_comparable" if gain is None else "no_held_coupling_contrast" if not contrast_rows else
            "improved" if gain>gain_tol else "worse" if gain< -gain_tol else "no_detectable_difference"),
        fit_status=("estimated" if identified else "unidentifiable_within_node_drive"),
        node_rates=[dict(node=node,degree=len(adj[i]),training_count=len(train_data[i]),
                         drift_rad_per_time=omega.get(i),baseline_rad_per_time=baseline.get(i)) for i,node in enumerate(nodes)],
        heldout_predictions=held,
        interpretation="Fit equal-weight squared errors of observed unwrapped phase increments on the training prefix. Each holdout increment prediction uses only its observed start phases: this is one-step prediction, not free rollout. All starting neighbours and both target endpoints must be measured. The drift is conditional on this graph and model, not a measured intrinsic frequency. Static genetic signs, common forcing, measurement error or an incorrectly declared graph cannot establish biological coupling or causality.")


def _attachment(req):
    from workstation_attachment_mle import fit, summarize
    nodes,edges=_graph(req,"initial_nodes","initial_edges")
    source=_name(req.get("order_source"))
    policy=req.get("zero_risk_rule","strict")
    if policy not in ("strict","uniform_if_all_zero"):
        raise ValueError("zero_risk_rule must be strict or uniform_if_all_zero (explicit fallback).")
    degree=dict.fromkeys(nodes,0);dtotal=2*len(edges)
    for a,b in edges:degree[nodes[a]]+=1;degree[nodes[b]]+=1
    positive=sum(k>0 for k in degree.values())
    events=_rows(req.get("events"))
    training_end=None
    if "train_events" in req:training_end=_int(req["train_events"],1,len(events)-1,"train_events")
    sequence=[];ntrain=0;unsupported_events=empty_draws=0
    budget=500000 if training_end is None else 50000
    for h,e in enumerate(events):
        if set(e)!={"new_node","ordered_targets"}:
            raise ValueError("Each arrival requires only new_node and observed ordered_targets.")
        new=_name(e.get("new_node"))
        if new in degree:raise ValueError("Each new node must arrive only once.")
        targets=[_name(t) for t in _list(e.get("ordered_targets"),"ordered_targets")]
        if not targets or len(set(targets))!=len(targets) or any(t not in degree for t in targets):
            raise ValueError("Each event needs distinct, previously present targets in observed selection order.")
        if len(sequence)+len(targets)>budget:raise ValueError(f"At most {budget} ordered target choices for this comparison.")
        # Feasibility depends on the full risk set, not which choices the data happened to make.
        # With m>number of positive-degree vertices, pure degree cannot define a length-m event.
        bad=len(targets)>positive;unsupported_events+=int(bad)
        total=dtotal
        for j,t in enumerate(targets):
            navail=len(degree)-j;degt=degree[t]
            if not total:empty_draws+=1
            delta=(navail*degt-total)/total if total else 0.
            sequence.append((-math.log(navail),delta,bad and policy=="strict"))
            total-=degt
        for t in targets:
            if not degree[t]:positive+=1
            degree[t]+=1
        degree[new]=len(targets);positive+=1;dtotal+=2*len(targets)
        if training_end is not None and h+1==training_end:ntrain=len(sequence)
    u=summarize(sequence,0.);d=summarize(sequence,1.);status=d["status"]
    out=dict(order_source=source,arrival_events=len(events),target_choices=len(sequence),
             zero_risk_rule=policy,events_exceeding_positive_pool=unsupported_events,
             observed_draws_with_empty_degree_pool=empty_draws,degree_model_status=status,
             log_likelihood_uniform=u["log_likelihood"],log_likelihood_degree=d["log_likelihood"],
             degree_model_zero_likelihood=status=="zero_probability",log_likelihood_ratio_degree_over_uniform=d["log_ratio_to_uniform"],
             interpretation="Probabilities condition on arrivals, their outdegrees and observed target order. Targets are sampled without replacement, using pre-arrival degrees. Strict degree sampling cannot define a complete arrival when its outdegree exceeds the positive-degree pool. A zero-probability choice under a defined model and an undefined risk set are distinct. The optional uniform fallback applies only if every remaining degree is zero.")
    if training_end is not None:
        q=fit(sequence[:ntrain],sequence[ntrain:]);out["training_events"]=training_end;out["heldout_events"]=len(events)-training_end;out.update(q)
        hs=next(r["status"] for r in q["profile_scores"] if r["rule"]=="training_mle_mixture" and r["segment"]=="heldout")
        out["status"]="complete" if q["degree_weight_mle"] is not None and hs!="undefined_degree_risk_set" else "partial"
    elif status=="undefined_degree_risk_set":out["status"]="partial"
    return out

def run(payload, options=None):
    if not isinstance(payload,dict) or (options is not None and not isinstance(options,dict)):
        raise ValueError("Use named JSON input and options.")
    req={**payload,**(options or {})}
    method=req.get("method")
    if method not in SOURCES: raise ValueError("Unknown network/evolution diagnostic.")
    fields={"synteny_retention":{"left_assembly","right_assembly","anchor_source","callability_source","rows","window_scan","functional_pairs"},
            "bond_percolation":{"nodes","edges","edge_source","occupancies","mode","joint_edge_draws","repetitions","seed"},
            "phase_order":{"phase_unit","phase_source","rows","mode","nodes","edges","edge_source","times","time_unit","phases","unwrapped","train_intervals"},
            "attachment_comparison":{"initial_nodes","initial_edges","order_source","events","train_events","zero_risk_rule"}}
    unknown=set(req)-fields[method]-{"method"}
    if unknown: raise ValueError("Unrecognized settings or input fields: "+", ".join(sorted(unknown)))
    out={"synteny_retention":_retention,"bond_percolation":_percolation,
         "phase_order":_phase,"attachment_comparison":_attachment}[method](req)
    return {"schema":SCHEMA,"method":method,"references":SOURCES[method],**out}


def examples():
    return {
        "synteny_retention":{"method":"synteny_retention","left_assembly":"demo A","right_assembly":"demo B",
             "anchor_source":"synthetic ancestral anchors","callability_source":"synthetic callable regions",
             "rows":[{"locus":"a","block":"b1","left":"retained","right":"absent"},
                     {"locus":"b","block":"b1","left":"retained","right":None},
                     {"locus":"c","block":"b2","left":"absent","right":"retained"}]},
        "bond_percolation":{"method":"bond_percolation","nodes":["A","B","C"],"edges":[["A","B"],["B","C"]],
             "edge_source":"synthetic graph","occupancies":[0,"1/2",1],"repetitions":256,"seed":42},
        "phase_order":{"method":"phase_order","phase_source":"synthetic measured angles","phase_unit":"degrees",
             "rows":[{"observation":"t1","node":"a","phase":0},{"observation":"t1","node":"b","phase":180}]},
        "attachment_comparison":{"method":"attachment_comparison","initial_nodes":["a","b","c"],"initial_edges":[["a","b"],["b","c"]],
             "order_source":"synthetic ordered events","events":[{"new_node":"d","ordered_targets":["b"]}]},
    }
# Workstation integration: each adapter returns scalar summaries and tidy rows.
def _entry(method, zh, en, q, qe, inputs, scope, formula, ref_titles):
    example = examples()[method]
    def _adapter(payload, config):
        if not isinstance(payload,dict) or not isinstance(config,dict):
            raise ValueError("Supply named JSON input and settings.")
        if (set(payload)&set(config))-{"method"}:
            raise ValueError("Do not repeat a data or model field in both input and settings.")
        if any(x.get("method",method)!=method for x in (payload,config)):
            raise ValueError("The selected method and request do not match.")
        result=run({**payload,**config,"method":method})
        keys={"synteny_retention":("blocks",),"bond_percolation":("curve",),"phase_order":("rows",),"attachment_comparison":()}[method]
        if method=="phase_order" and result.get("mode")=="coupling":
            keys=("node_rates","heldout_predictions")
        tables={key:result.pop(key) for key in keys}
        summary=result.pop("panel",{})
        if method=="synteny_retention":
            tables["comparison"]=[result.pop("source")]
            if "functional_units" in result:
                tables["matched_functional_units"]=result.pop("functional_units")
                tables["functional_retention_effect"]=[result["functional_retention"]]
            if "window_design" in result:
                tables["retention_windows"]=result.pop("windows")
                summary.update(result.pop("window_design"))
        if method=="attachment_comparison":
            if "profile_scores" in result:tables["attachment_prediction"]=result.pop("profile_scores")
            tables["attachment_rules"]=[
                dict(attachment_rule="uniform",conditional_log_likelihood=result["log_likelihood_uniform"],zero_likelihood=False),
                dict(attachment_rule="degree",conditional_log_likelihood=result["log_likelihood_degree"],zero_likelihood=result["degree_model_zero_likelihood"],status=result["degree_model_status"])]
        summary.update({k:v for k,v in result.items() if k not in ("schema","references")})
        return {"summary":summary,"tables":tables,"schema":SCHEMA,"references":SOURCES[method],
                **({"execution_status":result["status"]} if "status" in result else {})}
    return dict(title_zh=zh,title_en=en,question=q,question_en=qe,inputs=inputs,scope=scope,
                formula=formula,references=[{"title":t,"url":u} for t,u in zip(ref_titles,SOURCES[method])],
                example={"payload":{k:v for k,v in example.items() if k!="method"},"config":{}},run=_adapter)


WORKBENCH={
    "synteny_retention":_entry("synteny_retention","共线区基因保留差异","Retention in paired syntenic regions",
        "同一批祖先位点，在两套基因组中相差多少？无法判断的位点能改变结论吗？",
        "How much does retention differ at the same ancestral loci, and could unresolved calls reverse that difference?",
        ["left_assembly","right_assembly","anchor_source","callability_source","rows: locus, block, left, right",
         "optional functional_pairs: an independently annotated focal and comparison anchor per prespecified independent block",
         "optional window_scan: ordered chromosomes, widths in blocks, independent flip units and prespecified design sources"],
        "Supply matching ancestral anchors and assembly-specific calls. Absence needs external callability evidence. Optional scan: the prespecified units must be independently sign-exchangeable under the joint null. The search-adjusted probability covers all declared chromosomes and widths together. A zero contrast vector has score 0; a window without paired calls has no score or p-value.",
        r"\Delta_{\rm paired}=(n_{10}-n_{01})/n_{\rm paired},\quad [L,U]=n^{-1}\sum_j[\ell_{Aj}-u_{Bj},u_{Aj}-\ell_{Bj}],\quad T_W=|\sum_u d_{uW}|/\sqrt{\sum_u d_{uW}^2},\quad d_{uW}=n_{10,uW}-n_{01,uW}",
        ["Lei et al. (2026), Divergent genome fractionation in the Araliaceae","Wang et al. (2012), MCScanX","Winkler et al. (2014), block sign-flipping and maximum statistics"]),
    "bond_percolation":_entry("bond_percolation","边扰动下的网络连通性","Connectivity under edge thinning",
        "删去部分边后，最大连通分量还包含多少节点？","After thinning the edges, what fraction of nodes remains in the largest component?",
        ["nodes","edges","edge_source","occupancies","mode; optional joint_edge_draws, repetitions and seed"],
        "Use an undirected graph including isolates. To propagate posterior dependence, provide complete joint edge draws; do not supply marginal inclusion probabilities as joint draws.",
        r"T(p)=\mathbb E[|C_{\max}(G_p)|/|V|],\quad E'_e=E_e\,\mathbf1(U_e<p),\ U_e\sim {\rm Uniform}(0,1)",
        ["Newman & Ziff (2001), site and bond percolation"]),
    "phase_order":_entry("phase_order","周期性观测的相位一致度","Phase alignment in periodic observations",
        "同一时点各节点的相位有多集中？","How concentrated are measured phases at each observation?",
        ["phase_unit","phase_source","order: rows with observation, node, phase, optional weight",
         "coupling: nodes, edges, edge_source, times, time_unit, phases by time and node, unwrapped=true, optional train_intervals"],
        "Descriptive order uses observed angles. Coupling requires a declared network and longitudinal unwrapped phases with a shared phase convention; prediction is tested on later intervals against node-specific constant speeds.",
        r"R_te^{i\psi_t}=\frac{\sum_jw_{jt}e^{i\theta_{jt}}}{\sum_jw_{jt}},\quad \Delta\theta_{it}=\Delta t(\omega_i+K h_{it})+e_{it},\quad h_{it}=d_i^{-1}\sum_{j\sim i}\sin(\theta_{jt}-\theta_{it})",
        ["Kuramoto (1975), coupled nonlinear oscillators","Kralemann et al. (2014), reconstructing effective phase connectivity"]),
    "attachment_comparison":_entry("attachment_comparison","有序网络中的连接偏好","Attachment preferences in an ordered network",
        "新节点连接到已有节点的顺序，更符合按度数选择还是均匀选择？",
        "Are observed attachment choices better described by degree-proportional or uniform selection?",
        ["initial_nodes","initial_edges","order_source","events: new_node, ordered_targets","optional train_events (a prespecified prefix) and zero_risk_rule"],
        "Use independently observed arrivals and target order. A prespecified training prefix can estimate a degree/uniform mixture; later arrivals score prediction. Static degree distributions cannot recover this history.",
        r"p_{tj}(a)=(1-a)/|A_t|+a d_{jt}/\sum_{i\in A_t}d_{it},\quad \widehat a=\arg\max_{0\leq a\leq1}\sum_{t\in\mathrm{train}}\log p_{t,j_t}(a)",
        ["Barabási & Albert (1999), Emergence of Scaling in Random Networks","Arnold et al. (2021), likelihood-based mixtures for network growth"]),
}

# Profile the node's free drift before assessing the held design's sensitivity to K.
WORKBENCH["phase_order"]["formulae"] = [
    r"\bar h_i=\frac{\sum_{t\in T_i}(\Delta t)^2 h_{it}}{\sum_{t\in T_i}(\Delta t)^2},\quad "
    r"\widehat{\Delta\theta}_{it}(K)-\widehat{\Delta\theta}_{it}(0)=\Delta t\,K(h_{it}-\bar h_i)"
]
