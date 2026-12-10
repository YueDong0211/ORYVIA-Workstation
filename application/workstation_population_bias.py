"""Compare continuous outcomes between two populations at a shared covariate composition."""
import math
from collections import Counter

import numpy as np
from scipy.optimize import linprog
from scipy.stats import t as student_t

METHOD = "population_bias"
REFERENCES = [
    {"title": "Kitagawa (1955), Components of a Difference Between Two Rates", "url": "https://doi.org/10.1080/01621459.1955.10501299"},
    {"title": "Liang and Zeger (1986), Longitudinal data analysis using generalized linear models", "url": "https://doi.org/10.1093/biomet/73.1.13"},
    {"title": "Petersen et al. (2012), Diagnosing and responding to violations in the positivity assumption", "url": "https://doi.org/10.1177/0962280210386207"},
    {"title": "Irpino and Verde, Basic statistics for probabilistic symbolic variables: a novel metric-based approach", "url": "https://arxiv.org/abs/1110.2295"},
]
FORMULAS = [
    r"\Delta_w(x_*)=\sum_s w_s\{\widehat m_{1s}(x_*)-\widehat m_{0s}(x_*)\},\quad \sum_s w_s=1",
    r"\bar y_1-\bar y_0=\sum_s\bar p_s(\mu_{1s}-\mu_{0s})+\sum_s(p_{1s}-p_{0s})\bar\mu_s",
    r"V_g=\sum_s p_{gs}V_{gs}+\sum_s p_{gs}(\mu_{gs}-\mu_g)^2",
    r"\widehat V(\hat\Delta)=\frac{G}{G-1}\sum_{c=1}^{G}\left[\sum_{i\in c}a_i(y_i-\hat y_i)\right]^2",
]
CONTEXT = [
    "Group order is reference then comparison. y is a continuous measurement in the declared unit. Each row is an observation; repeated measurements sharing a sampling unit need the same cluster. Rows have equal weight within a group or cell.",
    "Strata can encode a joint environment and batch. p_gs is the observed stratum proportion in group g; bars in the Kitagawa identity are arithmetic means of the two group-specific values. V uses the empirical denominator n, in squared trait units.",
    "Within each group and stratum, optional continuous covariates use a separate linear mean evaluated at the declared common target x*. The target must lie inside both groups’ joint convex hulls in every positively weighted stratum. Report missingness and unsupported targets.",
    "Contrast a_i are linear prediction weights. The cluster sandwich holds observed stratum weights and covariates fixed; independent clusters may span both groups. The t interval with G-1 degrees of freedom is approximate, especially with few clusters. Observational contrasts can retain residual confounding.",
    "Distribution comparisons weight observed complete cases to the same category proportions. These descriptive quantile distances retain variation in continuous covariates within each category. Squared components have squared trait units. Signed differences use comparison minus reference.",
]
LOCALES = {
   "zh-Hans": ("群体表型与表达差异", "两组材料的差异中，有多少与环境或批次构成有关？", "把两组放到相同的环境、批次或协变量水平，比较均值并分解变异。", "输入连续测量值、组别、分层和材料编号。重复测量共用采样簇标识。"),
   "zh-Hant": ("群體表型與表現量差異", "兩群材料的差異有多少與環境或批次組成有關？", "以共同的環境、批次或共變數水準比較平均值並分解變異。", "輸入連續測量值、群組、分層與材料編號。重複測量使用相同的採樣群集識別碼。"),
   "en": ("Population differences in traits and expression", "How much of the difference between groups reflects their environments or batches?", "Compare means and partition variation at a common composition and covariate target.", "Supply a continuous outcome, group, stratum and observation ID. Identify repeated measurements by their shared cluster."),
   "fr": ("Différences de phénotype et d’expression entre populations", "Quelle part de l’écart tient à la répartition des milieux ou des lots ?", "Comparer les moyennes à composition égale et décomposer la variabilité.", "Indiquer la mesure continue, le groupe, la strate et l’identifiant. Relier les mesures répétées par un identifiant de grappe."),
   "es": ("Diferencias de fenotipo y expresión entre poblaciones", "¿Qué parte de la diferencia se debe a la composición de ambientes o lotes?", "Comparar medias con una composición común y desglosar la variabilidad.", "Indique la medida continua, el grupo, el estrato y el identificador. Agrupe las medidas repetidas de la misma unidad."),
   "ca": ("Diferències de fenotip i expressió entre poblacions", "Quina part de la diferència correspon a la composició d’ambients o lots?", "Compareu les mitjanes amb una composició comuna i descomponeu la variabilitat.", "Indiqueu la mesura contínua, el grup, l’estrat i l’identificador. Agrupeu les mesures repetides de la mateixa unitat."),
   "eu-BI": ("Populazioen arteko fenotipo- eta adierazpen-aldeak", "Aldearen zein zati dago inguruneen edo loteen banaketarekin lotuta?", "Alderatu batezbestekoak osaera berean eta banatu aldakortasuna osagaietan.", "Eman neurri jarraitua, taldea, geruza eta behaketaren identifikatzailea. Erabili kluster bera unitate bereko neurketetan."),
}

def _label(value, name):
    if not isinstance(value, str) or not value.strip() or len(value) > 256:
        raise ValueError("Provide a nonempty label for " + name)
    return value.strip()

def _number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        raise ValueError("Provide a finite numeric value for " + name)
    return float(value)

def _accepted_keys(value, names, label):
    if not isinstance(value, dict) or set(value) - set(names):
        raise ValueError("Unknown fields in " + label)

def _load(payload, config):
    _accepted_keys(payload, ("species", "trait", "unit", "groups", "rows"), "population comparison input")
    _accepted_keys(config, ("target_weights", "covariate_target", "confidence"), "population comparison settings")
    for key in ("species", "trait", "unit"):
        _label(payload.get(key), key)
    groups = payload.get("groups")
    if not isinstance(groups, list) or len(groups) != 2:
        raise ValueError("Supply reference and comparison group names, in that order.")
    groups = [_label(g, "group") for g in groups]
    if len(set(groups)) != 2:
        raise ValueError("Reference and comparison must differ.")
    target = config.get("covariate_target", {})
    if not isinstance(target, dict) or len(target) > 16:
        raise ValueError("Supply up to 16 named continuous covariate targets.")
    for k, v in target.items():
        _label(k, "covariate"); _number(v, k)
    confidence = _number(config.get("confidence", .95), "confidence")
    if not 0 < confidence < 1:
        raise ValueError("Confidence level must be between zero and one.")
    values = payload.get("rows")
    if not isinstance(values, list) or not values:
        raise ValueError("Provide observation rows.")
    seen, data, dropped, declared = set(), [], Counter(), set()
    for row in values:
        _accepted_keys(row, ("id", "group", "stratum", "cluster", "y", "covariates"), "an observation")
        ident = _label(row.get("id"), "observation ID")
        if ident in seen:
            raise ValueError("Duplicate observation ID: " + ident)
        seen.add(ident)
        group = _label(row.get("group"), "group")
        if group not in groups:
            raise ValueError("Observation has an undeclared group: " + group)
        cluster = _label(row.get("cluster", ident), "cluster")
        stratum = row.get("stratum")
        if stratum is not None:
            stratum = _label(stratum, "stratum"); declared.add(stratum)
        cv = row.get("covariates", {})
        if not isinstance(cv, dict) or set(cv) - set(target):
            raise ValueError("Each continuous covariate needs a common target in covariate_target.")
        if row.get("y") is None:
            dropped["missing_outcome"] += 1; continue
        if stratum is None:
            dropped["missing_stratum"] += 1; continue
        if any(cv.get(k) is None for k in target):
            dropped["missing_covariate"] += 1; continue
        data.append((groups.index(group), stratum, cluster, _number(row["y"],"outcome"),
                     [_number(cv[k], k) for k in target]))
    return groups, target, confidence, data, dict(dropped), declared

def _cell_fit(values, features, target):
    """Return prediction at target, its OLS observation weights, and residuals."""
    n = len(values)
    if not target.size:
        mean = float(np.mean(values))
        return mean, np.full(n, 1/n), values-mean, 1, None
    scale = np.ptp(features, axis=0)
    flat = scale == 0
    if np.any(features[0,flat] != target[flat]):
        return None, None, None, None, "outside_joint_support"
    delta = (features[:,~flat]-target[~flat])/scale[~flat]
    if delta.shape[1] and ((delta.min(0)>0).any() or (delta.max(0)<0).any()):
        return None, None, None, None, "outside_joint_support"
    design = np.column_stack((np.ones(n),delta))
    p = design.shape[1]
    e = np.zeros(p); e[0] = 1
    if p > 2:
        feasible = linprog(np.zeros(n), A_eq=design.T, b_eq=e, bounds=(0,None),method="highs")
        if not feasible.success:
            return None, None, None, None, "outside_joint_support"
    weights = np.linalg.lstsq(design.T, e, rcond=None)[0]
    if not np.allclose(design.T @ weights,e,rtol=0,atol=1e-8):
        return None,None,None,None,"target_not_estimable"
    center = float(np.mean(values))
    coef, _, rank, _ = np.linalg.lstsq(design, values-center, rcond=None)
    return float(center+coef[0]),weights,values-center-design@coef,int(rank),None

def _interval(point, scores, cluster_names, confidence, enough):
    names, index = np.unique(cluster_names, return_inverse=True)
    n = len(names)
    out = {"estimate": float(point), "clusters": n, "se": None, "ci_low": None, "ci_high": None}
    if not enough or n < 2:
        out["interval_status"] = "insufficient_independent_residual_information"; return out
    totals = np.bincount(index, weights=scores)
    se = float(np.linalg.norm(totals)*math.sqrt(n/(n-1)))
    if not np.isfinite(se) or se == 0:
        out["interval_status"]="zero_or_unestimable_sampling_variance"; return out
    width = float(student_t.ppf((1+confidence)/2, n-1))*se
    out.update(se=se, ci_low=float(point-width), ci_high=float(point+width),
               interval_status="cluster_sandwich_t_approximation", degrees_freedom=n-1)
    return out

def _var(values):
    return float(np.var(values, ddof=0))

def _weighted_cdf(values, weights):
    x=np.asarray(values,dtype=float); w=np.asarray(weights,dtype=float)
    if x.ndim!=1 or x.shape!=w.shape or not np.isfinite(x).all() or not np.isfinite(w).all() or (w<0).any() or not (w>0).any():
        raise ValueError("A finite univariate sample with positive total weight is required.")
    keep=w>0; x=x[keep]; w=w[keep]
    order=np.argsort(x,kind="stable"); x=x[order]; w=w[order]
    # All input binary64 weights are dyadic rationals. A common integer denominator
    # retains tiny tail masses even when 1-mass would round to one.
    distinct,codes=np.unique(w,return_inverse=True)
    ratios=[float(value).as_integer_ratio() for value in distinct]
    denom=max(q for _,q in ratios)
    integer_weights=np.asarray([p*(denom//q) for p,q in ratios],dtype=object)[codes]
    starts=np.r_[0,np.flatnonzero(x[1:]!=x[:-1])+1]
    cdf=np.cumsum(np.add.reduceat(integer_weights,starts))
    return x[starts],cdf

def distribution_components(values0,weights0,values1,weights1):
    """Integrate both empirical quantile functions on the union of their mass breakpoints."""
    x,a=_weighted_cdf(values0,weights0); y,b=_weighted_cdf(values1,weights1)
    total=a[-1]*b[-1]; a,b=a*b[-1],b*a[-1]
    edges=np.unique(np.r_[0,a,b]); mass=np.asarray(np.diff(edges)/total,dtype=float)
    qa=x[np.searchsorted(a,edges[1:])]; qb=y[np.searchsorted(b,edges[1:])]
    ca=qa-qa[0]; cb=qb-qb[0]
    ca-=mass@ca; cb-=mass@cb
    sa=float(np.linalg.norm(np.sqrt(mass)*ca)); sb=float(np.linalg.norm(np.sqrt(mass)*cb))
    diff=qb-qa; shift=float(mass@diff); stretch=sb-sa
    squared=float(np.linalg.norm(np.sqrt(mass)*diff)**2)
    shape=0.; corr=None
    if sa>0 and sb>0:
        za=ca/sa; zb=cb/sb
        corr=float(np.clip(mass@(za*zb),-1.,1.))
        shape=float((math.sqrt(sa)*math.sqrt(sb)*np.linalg.norm(np.sqrt(mass)*(za-zb)))**2)
    out=dict(mean_difference=shift,sd_difference=stretch,reference_sd=sa,comparison_sd=sb,
             w2_squared=squared,w2=math.sqrt(squared),location_squared=shift**2,scale_squared=stretch**2,
             shape_squared=shape,quantile_correlation=corr,decomposition_residual=squared-shift**2-stretch**2-shape)
    for label,numerator in (("p10",1),("p50",5),("p90",9)):
        lookup=(total*numerator+9)//10
        left=float(x[np.searchsorted(a,lookup)]); right=float(y[np.searchsorted(b,lookup)])
        out["reference_"+label]=left;out["comparison_"+label]=right;out[label+"_difference"]=right-left
    return out

def _transport_table(g,s,y,strata,weights,summary):
    rows=[]; pool=[[],[]]; mass=[[],[]]; absent=[]
    common=dict(reference=summary["reference"],comparison=summary["comparison"],unit=summary["unit"],
                squared_unit=summary["variance_unit"],continuous_covariates_adjusted=False)
    for k in strata:
        vals=[y[(g==j)&(s==k)] for j in (0,1)]
        if not len(vals[0]) or not len(vals[1]):
            if weights[k]>0:absent.append(k)
            continue
        uniform=[np.ones(len(v)) for v in vals]
        rows.append(dict(**common,scope="within_category",stratum=k,target_weight=weights[k],status="estimated",
                         n_reference=len(vals[0]),n_comparison=len(vals[1]),
                         **distribution_components(vals[0],uniform[0],vals[1],uniform[1])))
        if weights[k]>0:
            for j in (0,1):
                pool[j].append(vals[j]); mass[j].append(np.full(len(vals[j]),weights[k]/len(vals[j])))
    pooled=dict(**common,scope="common_categorical_composition",stratum=None,target_weight=1.,
                n_reference=sum(map(len,pool[0])),n_comparison=sum(map(len,pool[1])),
                status="insufficient_common_stratum_support" if absent else "estimated",unsupported_strata=absent)
    if not absent:
        pooled.update(distribution_components(np.concatenate(pool[0]),np.concatenate(mass[0]),np.concatenate(pool[1]),np.concatenate(mass[1])))
    rows.append(pooled)
    return rows

def _analyze(payload,config):
    groups,target,confidence,data,dropped,declared = _load(payload,config)
    summary = {k:payload[k] for k in ("species","trait","unit")}
    summary.update(reference=groups[0],comparison=groups[1],contrast="comparison_minus_reference",
        submitted_rows=len(payload["rows"]),complete_rows=len(data),excluded=dropped,covariate_target=target,
        confidence=confidence,variance_unit=f"({payload['unit']})^2",observation_weight="equal rows",
        interval_conditions="Crude group means include compositional variability. The standardized contrast holds observed covariates, target and stratum weights fixed.")
    g=np.asarray([r[0] for r in data],dtype=int); s=np.asarray([r[1] for r in data],dtype=str)
    c=np.asarray([r[2] for r in data],dtype=str); y=np.asarray([r[3] for r in data],dtype=float)
    x=np.asarray([r[4] for r in data],dtype=float).reshape(len(data),len(target))
    xstar=np.asarray(list(target.values()),dtype=float)
    strata=sorted(declared)
    prefs=config.get("target_weights")
    if prefs is not None:
        if not isinstance(prefs,dict) or set(prefs)-set(strata):
            raise ValueError("Use declared stratum labels for target weights.")
        ww={k:_number(v,"target weight") for k,v in prefs.items()}
        if any(v<0 for v in ww.values()) or not math.isclose(math.fsum(ww.values()),1,rel_tol=0,abs_tol=1e-10):
            raise ValueError("Target weights must be nonnegative and sum to one.")
        # Allow a prespecified restricted target: omitted strata have zero target mass.
        weights={k:ww.get(k,0)/math.fsum(ww.values()) for k in strata}
    else:
        weights=None
    counts=[int((g==j).sum()) for j in (0,1)]
    summary["group_n"]=dict(zip(groups,counts))
    if 0 in counts:
        summary.update(status="group_has_no_complete_outcomes",crude=None,standardized=None,kitagawa=None)
        return {"execution_status":"partial","summary":summary,"tables":{"stratum_means":[],"variance_components":[],"distribution_transport":[]}}
    props=[{k:float(np.sum((g==j)&(s==k))/counts[j]) for k in strata} for j in (0,1)]
    pbar={k:(props[0][k]+props[1][k])/2 for k in strata}
    weights=pbar if weights is None else weights
    summary.update(target_weights=weights,target_weight_source="sample_group_composition_midpoint" if prefs is None else "user_fixed")
    means=[float(y[g==j].mean()) for j in (0,1)]
    raw_scores=np.where(g==1,1/counts[1],-1/counts[0])*(y-np.asarray(means)[g])
    summary["crude"]=_interval(means[1]-means[0],raw_scores,c,confidence,
                               all(len(set(c[g==j]))>=2 for j in (0,1)))
    cells=[]; estimates={}; variances=[]; scores=np.zeros(len(y)); active=np.zeros(len(y),dtype=bool)
    enough=True; std=[0.,0.]; support=[]; levels=np.unique(s)
    for j in (0,1):
        within=between=0.
        for k in strata:
            ix=np.flatnonzero((g==j)&(s==k)); n=len(ix)
            row={"group":groups[j],"stratum":k,"n":n,"proportion":props[j][k],"target_weight":weights[k]}
            if n:
                yy=y[ix]; m=float(np.mean(yy)); var=_var(yy); ng=len(set(c[ix]))
                within+=props[j][k]*var; between+=props[j][k]*(m-means[j])**2
                val,w,res,rank,issue=_cell_fit(yy,x[ix],xstar)
                row.update(mean=m,empirical_variance=var,independent_clusters=ng,at_target=val,status=issue or "estimated")
                if weights[k]>0 and not issue:
                    std[j]+=weights[k]*val; active[ix]=True
                    scores[ix]=(1 if j else -1)*weights[k]*w*res
                    enough=enough and ng>=2 and n>rank
            else:
                m=val=None
                row.update(mean=None,empirical_variance=None,independent_clusters=0,at_target=None,status="empty_cell")
            if weights[k]>0 and val is None:
                support.append({"group":groups[j],"stratum":k,"reason":row["status"]})
            estimates[j,k]=(m,val);cells.append(row)
        variances.append({"level":"population","group":groups[j],"n":counts[j],"mean":means[j],"total":_var(y[g==j]),
                          "within_strata":within,"between_strata":between,"decomposition_residual":_var(y[g==j])-within-between})
    grand=float(y.mean());within=sum(counts[j]/len(y)*_var(y[g==j]) for j in (0,1))
    between=sum(counts[j]/len(y)*(means[j]-grand)**2 for j in (0,1))
    variances.append({"level":"all","group":None,"n":len(y),"mean":grand,"total":_var(y),
                      "within_groups":within,"between_groups":between,"decomposition_residual":_var(y)-within-between})
    summary["unsupported_positive_weight_cells"]=support
    summary["standardized"]=None if support else _interval(std[1]-std[0],scores[active],c[active],confidence,enough)
    if not support:summary["at_target_means"]=dict(zip(groups,std))
    # The symmetric decomposition covers the full crude complete-case contrast, even when an
    # external standard intentionally targets a subset of the observed population.
    kit=None
    if all(estimates[j,k][0] is not None for k in levels for j in (0,1)):
        within_effect=sum(pbar[k]*(estimates[1,k][0]-estimates[0,k][0]) for k in levels)
        composition=sum((props[1][k]-props[0][k])*(estimates[0,k][0]+estimates[1,k][0])/2 for k in levels)
        kit={"within_stratum_difference":float(within_effect),"composition_difference":float(composition),
             "sum":float(within_effect+composition),"identity_residual":float(means[1]-means[0]-within_effect-composition)}
        if all(estimates[j,k][1] is not None for k in levels for j in (0,1)):
            at_target=sum(pbar[k]*(estimates[1,k][1]-estimates[0,k][1]) for k in levels)
            kit.update(within_at_common_x=float(at_target),within_covariate_distribution_component=float(within_effect-at_target))
    summary.update(kitagawa=kit,kitagawa_status="estimated" if kit else "incomplete_common_stratum_support",
                   status="target_lacks_common_support" if support else "estimated")
    transport=_transport_table(g,s,y,strata,weights,summary)
    if any(row["status"]=="estimated" for row in transport):
        summary["distribution_formula"]=r"W_2^2=\int_0^1(Q_B-Q_A)^2du=(\mu_B-\mu_A)^2+(\sigma_B-\sigma_A)^2+2\sigma_A\sigma_B(1-\rho_Q)"
        summary["distribution_target"]="Empirical outcome distributions at common category weights, on complete cases. Continuous covariates retain their observed values. The correlation is undefined for a constant distribution and the shape contribution is zero."
    return {"execution_status":"partial" if support or kit is None else "complete","summary":summary,
            "tables":{"stratum_means":cells,"variance_components":variances,"distribution_transport":transport}}

def run(payload, config):
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        try:
            from workstation_trait_comparability import comparable
            _accepted_keys(config, ("target_weights","covariate_target","confidence","distribution_null","relevance"), "population comparison settings")
            settings={k:v for k,v in config.items() if k not in ('distribution_null','relevance')}
            clean,comparison,partial=comparable(payload)
            if partial is not None:return partial
            answer=_analyze(clean,settings)
            if 'distribution_null' in config:
                from workstation_distribution_null import run_reference
                run_reference(clean,settings,config['distribution_null'],answer)
            if 'relevance' in config:
                from workstation_effect_relevance import attach
                item=answer['summary'].get('standardized') or {}
                attach(answer,config['relevance'],clean['unit'],'standardized_group_difference',item.get('estimate'),item.get('se'),item.get('degrees_freedom'))
            answer['summary']['comparability']=comparison
            return answer
        except (FloatingPointError, OverflowError) as exc:
            raise ValueError("The requested calculation exceeds finite numeric precision. Rescale the measurements and targets.") from exc

EXAMPLE={"config":{},"payload":{"species":"Oryza sativa","trait":"plant height","unit":"cm","groups":["A","B"],
         "rows":[{"id":f"{group}-{stratum}-{i}","group":group,"stratum":stratum,"y":base+(i%3-1)*0.4}
                 for group,stratum,n,base in (("A","dry",6,90),("A","wet",18,110),("B","dry",18,93),("B","wet",6,113)) for i in range(n)]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES["zh-Hans"][0],title_en=LOCALES["en"][0],question=LOCALES["zh-Hans"][1],
    question_en=LOCALES["en"][1],scope=LOCALES["en"][2],inputs=[LOCALES["en"][3]],references=REFERENCES,example=EXAMPLE,
    formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}
