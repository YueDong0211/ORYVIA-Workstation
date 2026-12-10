"""Paired functional retention conditional on opposite lineage-specific fates."""
from collections import Counter
from fractions import Fraction
from itertools import product
from math import isclose, isfinite, log

from scipy.special import betainc, betaincc, betaincinv, betaln


REFERENCES = [
    "https://doi.org/10.1038/s41467-026-77785-6",
    "https://doi.org/10.32614/RJ-2010-008",
    "https://doi.org/10.1214/ss/1009213286",
]
SCOPE = ("Direction among the prespecified independent matched units whose two anchors have opposite "
         "single-lineage retention. An ancestral anchor, equivalent callability and independent functional annotation "
         "support interpretation. This conditional comparison does not identify the timing of loss, selection, "
         "functional dosage, expression, or adaptation.")
CFG = {"focal_class","comparison_class","annotation_source","ancestry_source","matching_source",
       "independence_source","predeclared_before_calls","independent_units_confirmed",
       "common_conditional_probability_confirmed","pairs","prior","coverage","minimum_odds","threshold_source"}

def label(value):
    if not isinstance(value,str) or not value.strip() or value!=value.strip():
        raise ValueError("Provide a nonempty identifier, annotation or evidence source.")
    return value

def rational(value):
    if isinstance(value,bool):
        raise ValueError("Provide a finite scalar or decimal/fraction string.")
    try:
        return Fraction(str(value))
    except (ValueError,OverflowError,ZeroDivisionError) as exc:
        raise ValueError("Provide a finite scalar or decimal/fraction string.") from exc

def directions(row):
    """+1 left only, -1 right only, 0 concordant. Unknown calls allow either state."""
    calls={"retained":(1,), "absent":(0,), "unknown":(0,1),None:(0,1)}
    return {a-b for a,b in product(calls[row["left"]],calls[row["right"]])}

def order_quantile(a,b,u):
    # Compute the complementary tail separately, since 1-x can round to zero.
    x=float(betaincinv(a,b,u))
    y=float(betaincinv(b,a,1-u))
    prob=float(betainc(a,b,x)) if x<=.5 else float(betaincc(b,a,y))
    if not (0 < x <= 1 and 0 < y <= 1 and isfinite(x/y) and isclose(prob,u,rel_tol=5e-8,abs_tol=1e-13)):
        return None
    return x/y

def underflow_log_bounds(a,b,x):
    # Envelope obtained by bounding (1-t)^(b-1) on the entire beta-integral segment.
    # log numerator - log denominator keeps exact rational inputs below binary64 range representable in log space.
    logx=log(x.numerator)-log(x.denominator)
    other=1-x
    log1mx=log(other.numerator)-log(other.denominator)
    central=a*logx-log(a)-float(betaln(a,b))
    edge=(b-1)*log1mx
    lo,hi=central+min(0.,edge),min(0.,central+max(0.,edge))
    return [lo,hi] if isfinite(lo) and isfinite(hi) else None

def posterior(a0,b0,plus,minus,coverage,minimum):
    a,b=a0+plus,b0+minus
    af,bf=float(a),float(b)
    if minimum>=1:
        x=float(1/(1+minimum))
        prob=float(betainc(bf,af,x));opposite=float(betaincc(bf,af,x))
    else:
        x=float(minimum/(1+minimum))
        prob=float(betaincc(af,bf,x));opposite=float(betainc(af,bf,x))
    if not isfinite(prob) or not isfinite(opposite):raise ValueError("The numerical beta distribution could not resolve the supplied prior.")
    tail=float((1-coverage)/2)
    bounds=[order_quantile(af,bf,u) for u in (tail,1-tail)]
    return {"alpha_exact":str(a),"beta_exact":str(b),"mean_share_exact":str(a/(a+b)),
            "probability_above_minimum_odds":prob,"probability_at_or_below_minimum_odds":opposite,
            "log_above_bounds_if_underflow":underflow_log_bounds(bf,af,1/(1+minimum)) if prob==0. else None,
            "log_below_bounds_if_underflow":underflow_log_bounds(af,bf,minimum/(1+minimum)) if opposite==0. else None,
            "probability_precision":"rounded_to_binary64_endpoint" if prob in (0.,1.) else "binary64",
            "odds_equal_tail_lower":bounds[0],"odds_equal_tail_upper":bounds[1],
            "interval_status":"resolved" if all(v is not None for v in bounds) else "quantile_outside_resolved_range"}

def analyze(rows,cfg):
    if not isinstance(cfg,dict) or set(cfg)!=CFG:raise ValueError("Provide the complete prespecified functional-pair design.")
    for k in ("focal_class","comparison_class","annotation_source","ancestry_source","matching_source","independence_source","threshold_source"):
        label(cfg[k])
    if cfg["focal_class"]==cfg["comparison_class"]:raise ValueError("Name two distinct, independently annotated classes.")
    for k in ("predeclared_before_calls","independent_units_confirmed","common_conditional_probability_confirmed"):
        if type(cfg[k]) is not bool:raise ValueError("Record a Boolean for prespecification, independent units, and a common directional probability.")
    supported=all(cfg[k] for k in ("predeclared_before_calls","independent_units_confirmed","common_conditional_probability_confirmed"))
    prior=cfg["prior"]
    if not isinstance(prior,dict) or set(prior)!={"alpha","beta","source"}:raise ValueError("Declare the two positive beta shapes and prior source.")
    label(prior["source"])
    a,b=rational(prior["alpha"]),rational(prior["beta"])
    threshold=rational(cfg["minimum_odds"]);coverage=rational(cfg["coverage"])
    try:
        ok=all(v>0 and isfinite(float(v)) and float(v)>0 for v in [a,b,threshold]) and 0<coverage<1 and 0<float((1-coverage)/2)<.5 and float((1+coverage)/2)<1
    except OverflowError:
        ok=False
    if not ok:raise ValueError("Use positive beta shapes and odds and a coverage strictly between zero and one within the numerical range.")
    pairs=cfg["pairs"]
    if not isinstance(pairs,list) or not pairs:raise ValueError("Supply at least one declared matched unit.")
    byid={r["locus"]:r for r in rows}
    seen_loci=set();seen_units=set();seen_blocks=set();out=[];counts=Counter();extreme_low=Counter();extreme_high=Counter()
    for p in pairs:
        if not isinstance(p,dict) or set(p)!={"unit","block","focal","comparison"}:raise ValueError("Each pair needs a unit, block, focal anchor and comparison anchor.")
        unit,block,fo,co=(label(p[k]) for k in ("unit","block","focal","comparison"))
        if unit in seen_units or block in seen_blocks or fo==co or {fo,co}&seen_loci:raise ValueError("Use one distinct matched pair per independent block and unit, without reusing anchors.")
        if any(i not in byid or byid[i]["block"]!=block for i in [fo,co]):raise ValueError("Both named ancestral anchors must belong to the declared block.")
        seen_loci.update([fo,co]);seen_units.add(unit);seen_blocks.add(block)
        alternatives={1 if x==1 and y==-1 else -1 if x==-1 and y==1 else 0 for x,y in product(directions(byid[fo]),directions(byid[co]))}
        state="unresolved" if len(alternatives)>1 else {1:"focal_left",-1:"comparison_left",0:"uninformative"}[next(iter(alternatives))]
        counts[state]+=1;extreme_low[min(alternatives)]+=1;extreme_high[max(alternatives)]+=1
        out.append({**p,"status":state,"can_favor_focal_left":1 in alternatives,"can_favor_comparison_left":-1 in alternatives,
                    "can_be_uninformative":0 in alternatives,"focal_left":byid[fo]["left"],"focal_right":byid[fo]["right"],
                    "comparison_left":byid[co]["left"],"comparison_right":byid[co]["right"]})
    n,m=counts['focal_left'],counts['comparison_left']
    if supported:
        base=posterior(a,b,n,m,coverage,threshold)
        low=posterior(a,b,extreme_low[1],extreme_low[-1],coverage,threshold)
        high=posterior(a,b,extreme_high[1],extreme_high[-1],coverage,threshold)
    else:
        base={"alpha_exact":None,"beta_exact":None,"mean_share_exact":None,"probability_above_minimum_odds":None,
              "probability_at_or_below_minimum_odds":None,"log_above_bounds_if_underflow":None,"log_below_bounds_if_underflow":None,
              "probability_precision":"not_estimated","odds_equal_tail_lower":None,"odds_equal_tail_upper":None,
              "interval_status":"design_assumptions_unconfirmed"}
        low=high=base
    design={"focal_class":cfg["focal_class"],"comparison_class":cfg["comparison_class"],"pair_count":len(pairs),
            "panel_anchors_outside_pairs":len(byid)-len(seen_loci),"informative_pairs":n+m,"focal_left_pairs":n,
            "comparison_left_pairs":m,"uninformative_pairs":counts["uninformative"],"unresolved_pairs":counts["unresolved"],
            "evidence_status":("informed" if n+m else "prior_only") if supported else "descriptive_only",
            "focal_direction_share_observed_exact":str(Fraction(n,n+m)) if n+m else None,
            "predeclared_before_calls":cfg["predeclared_before_calls"],"independent_units_confirmed":cfg["independent_units_confirmed"],
            "common_conditional_probability_confirmed":cfg["common_conditional_probability_confirmed"],"minimum_odds_exact":str(threshold),"coverage_exact":str(coverage),
            "completion_lower_share_exact":low["mean_share_exact"],"completion_upper_share_exact":high["mean_share_exact"],
            "completion_lower_probability":low["probability_above_minimum_odds"],"completion_upper_probability":high["probability_above_minimum_odds"],
            "annotation_source":cfg["annotation_source"],"matching_source":cfg["matching_source"],"ancestry_source":cfg["ancestry_source"],
            "independence_source":cfg["independence_source"],"prior_source":prior["source"],"threshold_source":cfg["threshold_source"],
            "scope":SCOPE,**base}
    return design,out
