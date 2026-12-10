"""Refit a pattern-level prior after removing every alias of a named orthogroup."""
import hashlib
import json
import math
from pathlib import Path
from tempfile import TemporaryDirectory

import numpy as np
from scipy.linalg import cho_factor, cho_solve
from scipy.special import logsumexp

from numeric_json import finite_scalar

ID = "orthogroup_prior_refit"
REFS = [
    {"title":"Multivariate adaptive shrinkage in multiple conditions","url":"https://doi.org/10.1038/s41588-018-0268-8"},
    {"title":"Data-driven covariance learning in mashr","url":"https://stephenslab.github.io/mashr/articles/intro_mash_dd.html"},
    {"title":"Correlated measurement errors in mashr","url":"https://stephenslab.github.io/mashr/articles/intro_correlations.html"},
    {"title":"Fitting or freezing a mash prior","url":"https://stephenslab.github.io/mashr/reference/mash.html"},
]
SCOPE = "Conditional influence of one annotated orthogroup on shrinkage in the same cohort. Exact aliases form one candidate. Correlated neighbouring patterns may remain in training. Frozen-prior evaluation uses each held pattern's own Gaussian likelihood."
CONTEXT = ["b_j: raw effect vector; D_j: diagonal matrix of its standard errors; V: error correlation; U_k: scaled prior covariance; pi_k: mixture weight. T excludes any carrier pattern with a member assigned to the target OG.",
           "Effects and standard errors use their trait units. V is dimensionless; each covariance entry has the product of the two corresponding effect units. Risk is a probability.",
           SCOPE]
TITLE="留出同源组后重估单倍型效应"
ENTITLE="Haplotype effects after holding out an orthogroup"

def _sha(value):
    return hashlib.sha256(json.dumps(value,allow_nan=False,sort_keys=True,separators=(",",":")).encode()).hexdigest()

def _label(x):
    if not isinstance(x,str) or not x.strip() or len(x)>256 or any(ord(v)<32 for v in x):
        raise ValueError("Use a nonempty label of at most 256 characters without control characters.")
    return x

def _unique(vals):
    if not isinstance(vals,list) or not vals or len(set(map(_label,vals)))!=len(vals):
        raise ValueError("Expected a nonempty axis of unique text labels.")
    return list(vals)

def _raw(dataset):
    from engine import run_analysis
    from workflow_capabilities import annotation_labels
    keys={"sample_ids","hap_names","trait_names","X","Y","C","K","encoding","annotations"}
    if not isinstance(dataset,dict) or set(dataset)-keys or not {"sample_ids","hap_names","trait_names","X","Y","annotations"}<=dataset.keys():
        raise ValueError("Use normalized individual data and complete OG annotations.")
    samples=_unique(dataset["sample_ids"]);haps=_unique(dataset["hap_names"]);traits=_unique(dataset["trait_names"])
    if len(samples)>1500 or len(haps)>1024 or len(traits)>6:raise ValueError("Individual matrix exceeds the local fit budget.")
    def mat(data,miss):
        if not isinstance(data,list) or len(data)!=len(samples) or any(not isinstance(row,list) for row in data):
            raise ValueError("Expected a rectangular, sample-aligned matrix.")
        return [[None if v is None and miss else finite_scalar(v,"matrix value") for v in row] for row in data]
    data=dict(dataset)
    for k in ("X","Y","C","K"):
        if data.get(k) is not None:data[k]=mat(data[k],k!="K" and k!="C")
    annotation=data["annotations"]
    if not isinstance(annotation,dict) or set(annotation)!=set(haps):
        raise ValueError("Supply exactly one annotation per haplotype; use semicolons for multiple OGs.")
    members={}
    for h,info in annotation.items():
        groups=annotation_labels(info if isinstance(info,dict) else {"og":info})
        members[h]=dict(haplotype=h,orthogroups=_unique(groups))
    fit=run_analysis(data,{"bayes_backend":"single_trait_eb","modules":["association"]})
    rows={(v["pattern"],v["trait"]):v for v in fit["pattern_rows"]}
    pattern=[]
    for p in fit["patterns"]:
        raw=[rows[p["pattern"],t] for t in traits]
        if any(r["status"]!="OK" for r in raw):
            raise ValueError("The declared complete-effect family contains an inestimable pattern or trait: "+p["pattern"])
        # Stable identity includes material labels and missing calls. Do not rely on position-derived P numbers across separate fits.
        col=p["representative_index"]; name="carrier-"+_sha(sorted((s,r[col]) for s,r in zip(samples,data["X"])))
        pattern.append(dict(pattern=name,members=[members[h] for h in p["members"]],
                            beta=[r["beta"] for r in raw],se=[r["se"] for r in raw]))
    return traits,pattern,"normalized individual data; raw marginal effects and SE from engine.run_analysis, preliminary Bayesian estimates discarded"

def parse(payload,config):
    if not isinstance(payload,dict) or not isinstance(config,dict) or set(config)-{"held_og","backend","risk_limit","target","directions","mash"}:
        raise ValueError("Unknown OG refit input or setting.")
    payload=dict(payload)
    common_v=payload.pop("common_error_correlation_confirmed",False)
    if type(common_v) is not bool:raise ValueError("common_error_correlation_confirmed must be Boolean.")
    if set(payload)=={"dataset","source","sampling_design"}:
        traits,patterns,origin=_raw(payload["dataset"])
    else:
        if set(payload)!={"traits","patterns","source","sampling_design","complete_carrier_patterns_confirmed"} or payload["complete_carrier_patterns_confirmed"] is not True:
            raise ValueError("Summary input requires complete, phenotype-independent unique carrier pattern membership.")
        traits=_unique(payload["traits"]);patterns=payload["patterns"]
        origin="external raw effects and SE; caller confirms deduplication of exact genotype and missingness across materials"
    source=_label(payload["source"]);design=_label(payload["sampling_design"])
    if not 1<=len(traits)<=6 or not isinstance(patterns,list) or not 2<=len(patterns)<=256:raise ValueError("Budget: 2–256 patterns and 1–6 traits.")
    pid=set();haps=set(); clean=[]
    for p in patterns:
        if not isinstance(p,dict) or set(p)!={"pattern","members","beta","se"}:raise ValueError("Each pattern needs a named membership and raw effect/SE vectors.")
        key=_label(p["pattern"])
        if key in pid:raise ValueError("Duplicate pattern ID")
        pid.add(key);mem=p["members"]
        if not isinstance(mem,list) or not mem:raise ValueError("Each pattern needs all declared haplotypes.")
        groups=set();out=[]
        for m in mem:
            if not isinstance(m,dict) or set(m)!={"haplotype","orthogroups"}:raise ValueError("Invalid orthogroup membership.")
            h=_label(m["haplotype"]);gs=_unique(m["orthogroups"])
            if h in haps:raise ValueError("A haplotype belongs to exactly one carrier-pattern row.")
            haps.add(h);groups.update(gs);out.append({"haplotype":h,"orthogroups":gs})
        vals=[]
        for k in ("beta","se"):
            if not isinstance(p[k],list) or len(p[k])!=len(traits):raise ValueError("Effect/SE axes must align to all traits.")
            v=[finite_scalar(x,k) for x in p[k]]
            if k=="se" and min(v)<=0:raise ValueError("Supply positive standard errors.")
            vals.append(v)
        clean.append({"pattern":key,"members":out,"groups":sorted(groups),"beta":vals[0],"se":vals[1]})
    clean.sort(key=lambda r:r["pattern"])
    target_og=_label(config.get("held_og"))
    retained=[i for i,r in enumerate(clean) if target_og not in r["groups"]]
    if not 0<len(retained)<len(clean):raise ValueError("Both a named nonempty held OG and a nonempty training complement are required.")
    backend=config.get("backend","native_mash" if len(traits)>1 else "single_trait_eb")
    if backend not in ("native_mash","single_trait_eb") or backend=="native_mash" and (len(traits)<2 or len(retained)<=len(traits)):
        raise ValueError("Native mash requires multiple traits and more complete training patterns than traits.")
    if backend=="native_mash" and not common_v:raise ValueError("Explicitly confirm that a shared sampling-error correlation approximation is appropriate for the declared patterns and traits.")
    risk=finite_scalar(config.get("risk_limit",.1),"risk_limit")
    if not 0<risk<1:raise ValueError("risk_limit must lie strictly between zero and one.")
    for k in ("target","directions"):
        if not isinstance(config.get(k,{}),dict) or set(config.get(k,{}))-set(traits):raise ValueError("Target and direction keys must match the declared traits.")
    target={t:finite_scalar(config.get("target",{}).get(t,0),"target") for t in traits}
    direction={t:config.get("directions",{}).get(t,"higher") for t in traits}
    if min(target.values())<0 or set(direction.values())-{"higher","lower"}:raise ValueError("Specify a nonnegative target and higher/lower per trait.")
    mash=config.get("mash",{})
    if not isinstance(mash,dict) or set(mash)-{"seed","pc_max","learning_lfsr","z_threshold","em_max_iter","em_tol"} or (backend=="single_trait_eb" and mash):
        raise ValueError("Invalid training options for the selected backend.")
    from mash_configuration import validate_config
    mash=validate_config(mash)
    if mash.get("em_max_iter",30)>200:raise ValueError("Local EM budget is 200 iterations per fit.")
    return traits,clean,retained,backend,risk,target,direction,mash,{"input":origin,"source":source,"sampling_design":design}

def projected_mixture(b,se,U,pi,V):
    """Signed location in raw trait units, covariance axes aligned to b."""
    sigma=V*np.outer(se,se);mus=[];sds=[];logw=[]
    for c,w in zip(U,pi):
        f=cho_factor(c+sigma,lower=True)
        solve=cho_solve(f,b);m=c@solve
        post=c@cho_solve(f,sigma);v=np.diag(post)
        if any(v < -1e-8*max(np.max(abs(v)),np.finfo(float).tiny)):raise ArithmeticError("Invalid posterior marginal variance")
        mus.append(m);sds.append(np.sqrt(np.maximum(0,v)))
        logw.append(math.log(w)-np.log(np.diag(f[0])).sum()-.5*b@solve)
    weights=np.exp(logw-logsumexp(logw));weights/=weights.sum()
    return weights,np.asarray(mus),np.asarray(sds)

def _native(traits,rows,index,options,target,direction):
    import pandas as pd
    from mash_bridge import run_mash,mixture_summary
    ids=[r["pattern"] for r in rows]
    b=np.array([r["beta"] for r in rows]); se=np.array([r["se"] for r in rows])
    train_ids=[ids[i] for i in index]
    with TemporaryDirectory(prefix="oryvia-og-mash-") as folder:
        path=Path(folder)
        native=run_mash(pd.DataFrame(b[index],index=train_ids,columns=traits),
                        pd.DataFrame(se[index],index=train_ids,columns=traits),path,direction,
                        {**options,"deltas":target,"practical_effect_confirmed":True})
        bridge={(r["Pattern"],r["Trait"],r["Model"]):r for r in native["rows"]}
        results={}
        for model in native["models"]:
            fit=json.loads((path/(model+"_fit.json")).read_text("utf8"))
            if fit["training_ids"]!=train_ids or fit["traits"]!=traits:raise ArithmeticError("Native training axes changed.")
            pi=np.atleast_1d(fit["weights"]);U=np.asarray(fit["covariances"]).reshape(-1,len(traits),len(traits));V=np.array(fit["V"])
            rec=native["receipt"]; effects=[];maxerr=0
            for i,pid in enumerate(ids):
                w,mu,sd=projected_mixture(b[i],se[i],U,pi,V)
                for j,t in enumerate(traits):
                    sign=1 if direction[t]=="higher" else -1
                    s=mixture_summary(w,sign*mu[:,j],sd[:,j],target[t],practical_effect_confirmed=True)
                    if pid in train_ids:
                        original=bridge[pid,t,model]
                        scale=max(se[i,j],abs(b[i,j]),original["posterior_sd"],np.finfo(float).tiny)
                        maxerr=max(maxerr,abs(s["benefit_mean"]-original["benefit_mean"])/scale,abs(s["posterior_sd"]-original["posterior_sd"])/scale,abs(s["lfsr"]-original["lfsr"]))
                    effects.append(dict(pattern=pid,trait=t,mean=s["benefit_mean"],sd=s["posterior_sd"],risk=s["risk"]))
            if maxerr>1e-5:raise ArithmeticError("Frozen-prior posterior disagrees with native training fit.")
            learned={"weights":pi.tolist(),"covariances":U.tolist(),"V":V.tolist()}
            results[model]=(effects,{"backend":"native_mash","package":rec["package"],"prior":learned,"prior_sha256":_sha(learned),
                     "training_ids":train_ids,"covariance_learning":rec["covariance_learning"],"sampling_error_correlation":V.tolist(),
                     "replay_error":maxerr,"training_native_checks":rec["replay_checks"],"em_diagnostics":rec["em_diagnostics"] if model=="EM" else None,
                     "optimizer_assessment":rec["mixture_optimizer_status"]})
    return results

def _eb(traits,rows,index,target,direction,grids=None):
    from engine import _mixture_fit
    from eb_power_sensitivity import power_posterior
    priors={};effects=[]
    for j,t in enumerate(traits):
        _,_,_,p=_mixture_fit([rows[i]["beta"][j] for i in index],[rows[i]["se"][j] for i in index],
                              {} if grids is None else {"prior_sd_grid":grids[t]["tau"]})
        if not p["converged"]:raise ValueError("Single-trait prior did not converge for "+t)
        priors[t]={v:p[v].tolist() for v in ("pi","tau")}
        for r in rows:
            v=power_posterior(r["beta"][j],r["se"][j],p["tau"],p["pi"],1,sign=1 if direction[t]=="higher" else -1,delta=target[t])
            effects.append(dict(pattern=r["pattern"],trait=t,mean=v["benefit_mean"],sd=v["posterior_sd"],risk=v["risk"]))
    return effects,{"prior":priors,"prior_sha256":_sha(priors),"training_ids":[rows[i]["pattern"] for i in index]}

def _select(values,q):
    from itertools import groupby
    selected=[];prefix=[];risks=[];accepted=None
    # Equality of the recorded probability defines a tie. Include whole ties.
    for risk,group in groupby(sorted(values,key=lambda x:(x["risk"],x["pattern"])),key=lambda x:x["risk"]):
        group=list(group);prefix.extend(r["pattern"] for r in group);risks.extend([risk]*len(group))
        avg=math.fsum(risks)/len(risks)
        if avg<=q:selected=list(prefix);accepted=avg
    return selected,accepted

def run(payload,config):
    if isinstance(config,dict) and config.get("mode")=="orthogroup_member_covariance":
        from workstation_member_effects import run as member_effects
        return member_effects(payload,config)
    traits,rows,keep,backend,q,target,direction,mash,origin=parse(payload,config)
    allrows=list(range(len(rows)));held=set(allrows)-set(keep);og=config["held_og"]
    if backend=="single_trait_eb":
        full=_eb(traits,rows,allrows,target,direction)
        train=_eb(traits,rows,keep,target,direction)
        fixed=_eb(traits,rows,keep,target,direction,full[1]["prior"])
        fits={"EB_full":full,"EB_train_grid":train,"EB_fixed_full_grid":fixed}
    else:
        fits={}
        for fold,index in (("full",allrows),("train",keep)):
            for model,pair in _native(traits,rows,index,mash,target,direction).items():fits[model+"_"+fold]=pair
    ids={r["pattern"] for r in rows};retained={rows[i]["pattern"] for i in keep}; held_ids=ids-retained
    evidence={};out=[];lists=[]
    for model,(effects,info) in fits.items():
        evidence[model]=info;out.extend(dict(fit=model,**r) for r in effects)
        for t in traits:
            for fam,axis in (("all",ids),("retained",retained),("held",held_ids)):
                subset=[r for r in effects if r["trait"]==t and r["pattern"] in axis]
                if len(subset)!=len(axis):raise ArithmeticError("Incomplete posterior coverage of the candidate family.")
                names,avg=_select(subset,q)
                lists.append({"fit":model,"trait":t,"family":fam,"family_n":len(axis),"selected_n":len(names),
                          "selected":names,"mean_posterior_target_failure":avg})
    changes=[]
    for name,(effects,_) in fits.items():
        if name.endswith("_full"): continue
        base_name=name.split("_",1)[0]+"_full"
        base_effects={(r["trait"],r["pattern"]):r for r in fits[base_name][0]}
        for t in traits:
            for family,axis in (("all",ids),("retained",retained),("held",held_ids)):
                subset=[r for r in effects if r["trait"]==t and r["pattern"] in axis]
                def chosen(model):
                    return set(next(x["selected"] for x in lists if x["fit"]==model and x["trait"]==t and x["family"]==family))
                before=chosen(base_name);after=chosen(name)
                changes.append({"fit":name,"comparison":base_name,"trait":t,"family":family,"family_n":len(axis),
                        "entered":sorted(after-before),"left":sorted(before-after),
                        "maximum_absolute_mean_change":max(abs(r["mean"]-base_effects[t,r["pattern"]]["mean"]) for r in subset),
                        "maximum_absolute_risk_change":max(abs(r["risk"]-base_effects[t,r["pattern"]]["risk"]) for r in subset)})
    failed_em=any((v.get("em_diagnostics") or {}).get("converged") is False or (v.get("covariance_learning") or {}).get("status")=="data_driven_shape_fit_failed" for v in evidence.values())
    return {"execution_status":"partial" if failed_em else "complete",
        "summary":{"held_og":og,"backend":backend,"patterns":len(rows),"held":len(held),"retained":len(keep),"traits":len(traits),
                   "risk_limit":q,"targets":target,"directions":direction,**origin,"scope":SCOPE},
        "tables":{"candidate_membership":[dict(pattern=r["pattern"],held=i in held,members=r["members"],orthogroups=r["groups"]) for i,r in enumerate(rows)],
                  "posterior_effects":out,"candidate_lists":lists,"sensitivity_by_family":changes},"fit_evidence":evidence,
        "selection_definition":"For each trait and fixed family, take the largest complete-tie prefix with mean Pr(favorable effect<=target) at or below risk_limit; the denominator of each prefix is the number selected; an empty list has no mean risk. Risks condition on the fitted model."}

def example():
    rng=np.random.default_rng(20261119);traits=["height_cm","heading_days"];patterns=[]
    for i in range(60):
        og="OG-A" if i%5==0 else "OG-B" if i%3==0 else "OG-C";members=[dict(haplotype=f"H{i+1}",orthogroups=[og])]
        if i==0:members.append(dict(haplotype="second-locus-alias",orthogroups=["OG-B"]))
        a=rng.normal();e=rng.multivariate_normal([0,0],[[1,.16],[.16,1]])
        b=(np.array([1,.8])*a if i%4==0 else np.zeros(2))+e*np.array([.14,.19])
        patterns.append(dict(pattern=f"P{i+1:03}",members=members,beta=b.tolist(),se=[.14,.19]))
    return {"payload":dict(traits=traits,patterns=patterns,source="Seeded Gaussian effect estimates; synthetic demonstration",
            sampling_design="Same subjects and complete trait observations; common within-pattern sampling-error correlation approximation",
            complete_carrier_patterns_confirmed=True,common_error_correlation_confirmed=True),
            "config":{"held_og":"OG-A","backend":"native_mash","risk_limit":.1,"target":dict(zip(traits,[.2,.2])),
                      "directions":dict(zip(traits,["higher","lower"]))}}

WORKBENCH={ID:dict(title_zh=TITLE,title_en=ENTITLE,question="留出指定同源组后，其他单倍型的效应和候选名单改变多少？",
    question_en="How much does excluding an orthogroup change the fitted prior and the candidate list?",
    inputs=["Provide normalized individual genotypes, phenotypes and OG annotations, or raw marginal effect estimates with SE and complete pattern memberships. Name the OG to hold out and describe the original sampling design."],
    formula=r"b_j\mid\theta_j\sim N(\theta_j,D_jVD_j),\quad \theta_j\sim\sum_k\pi_kN(0,U_k)",
    formulae=[r"T_g=\{j:\ g\notin\bigcup_{h\in j}OG(h)\},\quad k^*=\max\{k:\ k^{-1}\sum_{j=1}^kr_{(j)}\le q\}"],
    scope=SCOPE,references=REFS,example=example(),run=run)}
