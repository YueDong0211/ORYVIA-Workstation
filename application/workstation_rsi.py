"""Frozen proposals and group-level confirmation for repeated offline model improvement."""
from collections import defaultdict
from decimal import Decimal, InvalidOperation, MAX_EMAX, MIN_EMIN, localcontext
from fractions import Fraction
import hashlib
import json
import math
import sys
from scipy.stats import binom

METHOD = "recursive_model_review"
REFERENCES = [
    {"title":"Agarwal and Zhang, Minimax regret under distribution shift", "url":"https://proceedings.mlr.press/v178/agarwal22b.html"},
    {"title":"Dwork et al., Adaptive reuse of holdout data", "url":"https://pubmed.ncbi.nlm.nih.gov/26250683/"},
    {"title":"Varma and Simon, Bias after cross-validation based model selection", "url":"https://pubmed.ncbi.nlm.nih.gov/16504092/"},
]
EQUATIONS = [
    r"\bar L_{gc}=n_g^{-1}\sum_{i\in g}L_{ic},\quad D_g(c)=\bar L_{gc}-\bar L_{g0},\quad G_g(c)=-D_g(c)",
    r"c^*=\arg\min_{c:\ \max_g D_g(c)\leq h}\max_g[\bar L_{gc}-\min_j\bar L_{gj}]",
    r"W=\sum_g 1\{G_g(c^*)>\delta\},\quad p=\sum_{k=W}^G{G\choose k}2^{-G},\quad \alpha_t=\alpha/[t(t+1)]",
]
VERSION = "group-review-v1"


def fingerprint(obj):
    raw = json.dumps(obj, ensure_ascii=False, sort_keys=True, allow_nan=False, separators=(",", ":"))
    return hashlib.sha256(raw.encode("utf8")).hexdigest()


def label(value):
    if not isinstance(value, str) or not value or value != value.strip() or len(value) > 300:
        raise ValueError("Expected a nonempty identifier or declaration without outer whitespace (max 300 characters).")
    return value


def quantity(value):
    try:
        if isinstance(value, bool): raise ValueError
        if isinstance(value, str) and "/" in value:
            parts = value.split("/")
            if len(parts) != 2 or any(len(p)>161 or not p.lstrip("+-").isascii() or not p.lstrip("+-").isdigit() for p in parts):
                raise ValueError
            denominator = int(parts[1])
            if denominator <= 0: raise ValueError
            return Fraction(int(parts[0]), denominator)
        d = Decimal(str(value))
        if not d.is_finite() or abs(d.as_tuple().exponent)>600 or len(d.as_tuple().digits)>160: raise ValueError
        return Fraction(d)
    except (InvalidOperation, ValueError):
        raise ValueError("Expected a finite decimal or exact integer ratio with a positive denominator; use quoted values to preserve precision.") from None


def display(value):
    with localcontext() as ctx:
        ctx.prec = 32
        ctx.Emin,ctx.Emax=MIN_EMIN,MAX_EMAX
        return str(Decimal(value.numerator) / Decimal(value.denominator))


def minimum_unanimous_groups(alpha):
    """Smallest G for which 2**(-G) <= alpha; no floating-point log boundaries."""
    inverse_ceiling = (alpha.denominator + alpha.numerator - 1) // alpha.numerator
    return (inverse_ceiling - 1).bit_length()


def _exact_sign_tail(n, wins):
    """P(Binomial(n,1/2) >= wins), using the shorter of the two symmetric integer sums."""
    if wins==0: return Fraction(1)
    denominator=1<<n
    lower=wins<=n-wins+1
    last=wins-1 if lower else n-wins
    coefficient=total=1
    for k in range(last):
        coefficient=coefficient*(n-k)//(k+1)
        total+=coefficient
    return Fraction(denominator-total if lower else total,denominator)


def sign_tail(n,wins,alpha):
    """Return display value, natural log and threshold decision without probability overflow."""
    def exact():
        p=_exact_sign_tail(n,wins)
        if p>Fraction(1,2):
            logp=math.log1p(-float(1-p))
        else:
            ratio=float(p)
            logp=math.log(ratio) if ratio>=sys.float_info.min else math.log(p.numerator)-math.log(p.denominator)
        return display(p),logp,p<=alpha

    if n<=8192 or min(wins,n-wins+1)<=128:
        return exact()
    if wins<=n//2:
        logp=math.log1p(-float(binom.cdf(wins-1,n,.5)))
    else:
        logp=float(binom.logsf(wins-1,n,.5))
        if not math.isfinite(logp):
            # The survivor function underflowed. Divide the upper tail by its
            # leading term; subsequent ratios decrease monotonically.
            factor=series=1.
            for k in range(wins,n):
                ratio=(n-k)/(k+1)
                factor*=ratio
                series+=factor
                if factor*ratio/(1-ratio)<=sys.float_info.epsilon*series:break
            logp=float(binom.logpmf(wins,n,.5))+math.log(series)
    boundary=math.log(alpha.numerator)-math.log(alpha.denominator)
    if abs(logp-boundary)<1e-8:
        return exact()
    with localcontext() as ctx:
        ctx.prec=16
        ctx.Emin,ctx.Emax=MIN_EMIN,MAX_EMAX
        probability=str(Decimal(str(logp)).exp())
    return probability,logp,logp<boundary


def keys(obj, required, optional=()):
    if not isinstance(obj,dict) or not set(required)<=obj.keys() or obj.keys()-set(required)-set(optional):
        raise ValueError("Unexpected or missing fields; expected " + ", ".join(required) + ".")


def seal(content):
    return {"content":content, "sha256":fingerprint(content)}


def unseal(obj, kind):
    keys(obj, ["content","sha256"])
    body=obj["content"]
    if not isinstance(body,dict) or obj["sha256"]!=fingerprint(body) or body.get("kind")!=kind or body.get("version")!=VERSION:
        raise ValueError("The frozen record or its digest has changed.")
    common=["kind","version","experiment","round","loss_name","loss_unit","family_alpha","used_units","used_groups"]
    specific=(["baseline","selected","versions","independence_basis","mean_gain_margin","group_harm_limit",
               "previous_receipt_sha256","development_digest","confirmation_roster_digest","confirmation_roster_size"]
              if kind=="plan" else ["next_baseline","next_version","plan_sha256","evaluation_digest"])
    keys(body,common+specific)
    for field in ["experiment","loss_name","loss_unit"]:label(body[field])
    if type(body["round"]) is not int or body["round"]<1 or not 0<quantity(body["family_alpha"])<1:
        raise ValueError("The round or family probability in the record is invalid.")
    def digest(s):return isinstance(s,str) and len(s)==64 and all(ch in "0123456789abcdef" for ch in s)
    for field in ["used_units","used_groups"]:
        values=body[field]
        if not isinstance(values,list) or not values or not all(digest(x) for x in values) or len(set(values))!=len(values):
            raise ValueError("The frozen history needs distinct valid identifiers for every previously used unit and group.")
    if len(body["used_groups"])>len(body["used_units"]):
        raise ValueError("There are more historical groups than historical observations.")
    if kind=="plan":
        versions=body["versions"]
        if not isinstance(versions,dict) or not 2<=len(versions)<=64:
            raise ValueError("The frozen method roster is invalid.")
        for key,val in versions.items():label(key);label(val)
        if len(set(versions.values()))!=len(versions) or not all(label(body[f]) in versions for f in ["baseline","selected"]):
            raise ValueError("Confirm only the baseline and candidate declared in the frozen method roster.")
        label(body["independence_basis"])
        if min(quantity(body["mean_gain_margin"]),quantity(body["group_harm_limit"]))<0:
            raise ValueError("The plan requires nonnegative practical margins.")
        if type(body["confirmation_roster_size"]) is not int or body["confirmation_roster_size"]<1:
            raise ValueError("Invalid confirmation roster size.")
        if not all(digest(body[f]) for f in ["development_digest","confirmation_roster_digest"]):
            raise ValueError("The development and confirmation roster digests must be present.")
        previous=body["previous_receipt_sha256"]
        if not ((body["round"]==1 and previous is None) or (body["round"]>1 and digest(previous))):
            raise ValueError("The previous receipt reference is inconsistent with the round.")
    else:
        for field in ["next_baseline","next_version"]:label(body[field])
        if not all(digest(body[f]) for f in ["plan_sha256","evaluation_digest"]):
            raise ValueError("The receipt must refer to a frozen plan and the evaluated observations.")
    return body


def observations(rows, candidates):
    if not isinstance(rows,list) or not rows: raise ValueError("At least one paired observation is required.")
    totals=defaultdict(lambda:[Fraction() for _ in candidates])
    counts=defaultdict(int)
    units=set()
    for row in rows:
        keys(row,["group","unit","losses"])
        group,unit=label(row["group"]),label(row["unit"])
        if unit in units: raise ValueError("Each observation ID must occur only once; combine technical repeats first.")
        units.add(unit)
        keys(row["losses"], candidates)
        for idx,candidate in enumerate(candidates):
            loss=quantity(row["losses"][candidate])
            if loss<0: raise ValueError("Loss must be nonnegative on the same scale for all methods.")
            totals[group][idx]+=loss
        counts[group]+=1
    means={g:[x/counts[g] for x in totals[g]] for g in sorted(totals)}
    return means, sorted(fingerprint(["unit",u]) for u in units), sorted(fingerprint(["group",g]) for g in means), counts


def freeze(data):
    keys(data,["experiment","baseline","versions","loss_name","loss_unit","independence_basis","rows","confirmation_design"],
         ["mean_gain_margin","group_harm_limit","family_alpha","previous_receipt"])
    experiment=label(data["experiment"]); baseline=label(data["baseline"])
    versions=data["versions"]
    if not isinstance(versions,dict) or not 2<=len(versions)<=64 or baseline not in versions:
        raise ValueError("Provide a baseline and at least one versioned candidate, up to 64 methods.")
    for name, revision in versions.items():label(name);label(revision)
    if len(set(versions.values()))!=len(versions):raise ValueError("Give different candidate versions distinct identities.")
    names=[baseline]+sorted(set(versions)-{baseline})
    loss_name=label(data["loss_name"]);loss_unit=label(data["loss_unit"]);basis=label(data["independence_basis"])
    delta=quantity(data.get("mean_gain_margin",0));harm=quantity(data.get("group_harm_limit",0));alpha=quantity(data.get("family_alpha","0.05"))
    if min(delta,harm)<0 or not 0<alpha<1:raise ValueError("Margins must be nonnegative and the family error probability between zero and one.")
    previous=data.get("previous_receipt")
    prior=unseal(previous,"receipt") if previous is not None else None
    if prior and (prior["experiment"]!=experiment or prior["next_baseline"]!=baseline or
                  prior["next_version"]!=versions[baseline] or prior["loss_name"]!=loss_name or prior["loss_unit"]!=loss_unit or
                  quantity(prior["family_alpha"])!=alpha):
        raise ValueError("A continuation must keep the experiment, accepted baseline, loss scale and family alpha.")
    means, units, groups, counts=observations(data["rows"],names)
    if len(groups)<2:raise ValueError("Provide at least two development groups.")
    design=data["confirmation_design"]
    if not isinstance(design,list) or not design:raise ValueError("Register the full confirmation group and observation roster before revealing losses.")
    for entry in design:
        keys(entry,["group","unit"])
        label(entry["group"]); label(entry["unit"])
    used_units=set(units).union(prior["used_units"] if prior else [])
    used_groups=set(groups).union(prior["used_groups"] if prior else [])
    planned_units={fingerprint(["unit",row["unit"]]) for row in design}
    planned_groups={fingerprint(["group",row["group"]]) for row in design}
    if len(planned_units)!=len(design) or used_units.intersection(planned_units) or used_groups.intersection(planned_groups):
        raise ValueError("Use a fresh confirmation roster with unique observation IDs and independent groups.")
    # Old confirmation groups may now be used for development. All remain ineligible for confirmation.
    candidates=[]
    for j,name in enumerate(names):
        changes=[v[j]-v[0] for v in means.values()]
        candidates.append((max(v[j]-min(v) for v in means.values()),sum(changes)/len(means),j,max(changes)))
    eligible=[v for v in candidates if v[3]<=harm]
    best=min(eligible)[2]
    # A tie on both risks retains the incumbent because its index is zero.
    table=[dict(candidate=names[j],worst_regret=display(r),mean_excess_loss=display(m),worst_excess_loss=display(w),eligible=w<=harm) for r,m,j,w in candidates]
    plan=seal(dict(kind="plan",version=VERSION,experiment=experiment,round=(prior["round"]+1 if prior else 1),
                   baseline=baseline,selected=names[best],versions=dict(sorted(versions.items())),loss_name=loss_name,loss_unit=loss_unit,
                   independence_basis=basis,mean_gain_margin=str(data.get("mean_gain_margin",0)),group_harm_limit=str(data.get("group_harm_limit",0)),
                   family_alpha=str(data.get("family_alpha","0.05")),previous_receipt_sha256=previous["sha256"] if prior else None,
                   development_digest=fingerprint(sorted(data["rows"],key=lambda r:r["unit"])),
                   confirmation_roster_digest=fingerprint(sorted(design,key=lambda r:r["unit"])),
                   confirmation_roster_size=len(design),used_units=sorted(used_units),used_groups=sorted(used_groups)))
    round_id=plan["content"]["round"]
    spending=alpha/(round_id*(round_id+1))
    needed=minimum_unanimous_groups(spending)
    return dict(summary=dict(mode="freeze",decision="proposal_frozen",selected=names[best],development_groups=len(means),
                             development_units=len(units),confirmation_groups_planned=len(planned_groups),
                             round_alpha=display(spending),minimum_unanimous_groups=needed,
                             all_wins_can_reach_round_alpha=len(planned_groups)>=needed),
                tables={"development_comparison":table},plan=plan)


def evaluate(data):
    keys(data,["plan","rows"])
    plan=unseal(data["plan"],"plan")
    baseline,selected=plan["baseline"],plan["selected"]
    names=[baseline] if baseline==selected else [baseline,selected]
    groups, units, gids,counts=observations(data["rows"],names)
    roster=sorted(({"unit":r["unit"],"group":r["group"]} for r in data["rows"]),key=lambda r:r["unit"])
    if len(roster)!=plan["confirmation_roster_size"] or fingerprint(roster)!=plan["confirmation_roster_digest"]:
        raise ValueError("Confirmation observations must match every registered group and unit in the frozen plan.")
    if set(gids).intersection(plan["used_groups"]) or set(units).intersection(plan["used_units"]):
        raise ValueError("Confirmation must use new groups and observations: overlap with prior history or the current development set.")
    delta=quantity(plan["mean_gain_margin"]);harm=quantity(plan["group_harm_limit"])
    gains=[v[0]-v[-1] for v in groups.values()]
    n=len(gains);wins=sum(g>delta for g in gains)
    round_id=plan["round"]
    alpha=quantity(plan["family_alpha"])/(round_id*(round_id+1))
    probability,logp,passed=sign_tail(n,wins,alpha)
    mean=sum(gains)/n
    adopted=bool(selected!=baseline and passed and mean>delta and min(gains)>=-harm)
    winner=selected if adopted else baseline
    receipt=seal(dict(kind="receipt",version=VERSION,round=round_id,experiment=plan["experiment"],next_baseline=winner,
                      next_version=plan["versions"][winner],family_alpha=plan["family_alpha"],loss_name=plan["loss_name"],loss_unit=plan["loss_unit"],
                      plan_sha256=data["plan"]["sha256"],used_units=sorted(set(units).union(plan["used_units"])),
                      used_groups=sorted(set(gids).union(plan["used_groups"])),evaluation_digest=fingerprint(sorted(data["rows"],key=lambda r:r["unit"]))))
    rows=[dict(group=g,units=counts[g],gain=display(gain),exceeds_margin=gain>delta) for g,gain in zip(groups,gains)]
    return dict(summary=dict(mode="evaluate",decision="adopt" if adopted else "retain",selected=selected,next_baseline=winner,
                             confirmation_groups=n,wins=wins,paired_group_mean_gain=display(mean),worst_group_gain=display(min(gains)),
                             one_sided_sign_p=probability,log_sign_p=logp,round_alpha=display(alpha),
                             scope="Groupwise sign test assumes independent representative confirmation groups; estimates assume the stated loss units and paired observations."),
                tables={"confirmation_groups":rows},receipt=receipt)


def run(payload,config):
    from workstation_prediction_losses import convert
    if not isinstance(config,dict):raise ValueError("Expected an object for the review configuration.")
    payload,config=convert(payload,config)
    keys(config,[],["mode"])
    mode=config.get("mode","freeze")
    if mode=="freeze":return freeze(payload)
    if mode=="evaluate":return evaluate(payload)
    raise ValueError("Use mode=freeze or evaluate.")


EXAMPLE={"config":{"mode":"freeze"},"payload":{"experiment":"crop-height-historical-models","baseline":"mean",
    "versions":{"mean":"historical-mean-v1","robust":"historical-regression-v1","unstable":"single-trial-v1"},
    "loss_name":"absolute prediction error","loss_unit":"cm","independence_basis":"Independent trial sites; one plot per illustrative development site.",
    "group_harm_limit":"0","mean_gain_margin":"0","family_alpha":"0.05",
    "confirmation_design":[{"group":f"external-{k}","unit":f"held-plot-{k}"} for k in range(1,9)],
    "rows":[{"unit":f"plot-{k}","group":f"site-{k}","losses":{"mean":v[0],"robust":v[1],"unstable":v[2]}}
            for k,v in enumerate([(2,1,0),(3,2,0),(2,1,5)],1)]}}
WORKBENCH={METHOD:dict(title_zh="递归改良的分组验证",title_en="Grouped review of iterative improvements",
    question="候选改法可以在独立试验中替代当前版本吗？",question_en="Can a proposed method replace its incumbent on new groups?",
    scope="Frozen paired-loss comparison; independent groups and prespecified practical harm and gain tolerances. Local recommendation only.",
    inputs=["In freeze mode, supply group and observation IDs, versioned candidate losses, units and practical margins. In evaluate mode supply the exported plan and disjoint baseline/candidate losses."],
    references=REFERENCES,example=EXAMPLE,formula=EQUATIONS[0],formulae=EQUATIONS[1:],run=run)}

