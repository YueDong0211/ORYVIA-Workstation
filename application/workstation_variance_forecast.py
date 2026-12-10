"""Compare additive and proportional variance forecasts around one external mean model."""
from collections import defaultdict
from fractions import Fraction

import workstation_rsi as review


METHOD = "variance_forecast_review"
REFERENCES = [
    {"title": "Gneiting, Making and evaluating point forecasts", "url": "https://doi.org/10.1198/jasa.2011.r10138"},
    {"title": "Bland and Altman, Measurement error in repeated observations", "url": "https://www.bmj.com/content/312/7047/1654.extract"},
]
FORMULAS = [
    r"z_i=(y_i-m_i)^2\quad\mathrm{or}\quad z_i=(y_{i1}-y_{i2})^2/2",
    r"\widehat{\sigma^2}=\sum_{i\in C}w_i z_i,\quad\hat\phi=\frac{\sum_{i\in C}w_i m_i^2 z_i}{\sum_{i\in C}w_i m_i^4}",
    r"v_{i,A}=\widehat{\sigma^2},\quad v_{i,P}=\hat\phi m_i^2,\quad \ell_{ik}=(z_i-v_{ik})^2/u^4",
    r"D_g(P)=\bar\ell_{g,P}-\bar\ell_{g,A},\quad G_g(P)=-D_g(P),\quad \Delta=G^{-1}\sum_gG_g(P),\quad W=\sum_g1\{G_g(P)>\delta\}",
]
CONTEXT = [
    "C is calibration data; weights give equal mass to groups, materials within group, and conditions within material. Both candidates use the same external mean m. A predicts constant variance; P predicts variance proportional to m squared. D_g(P) is proportional minus additive loss. G_g(P) is the gain reported as additive_minus_proportional. G counts independent groups.",
    "u is a positive, prespecified response scale in the physical outcome unit. Variance is reported in that unit squared, prediction loss in dimensionless units. A ratio-scale response with a meaningful zero is required.",
    "The expected squared residual includes conditional variance and squared mean-model bias. For conditionally independent paired readings with the same conditional mean, half the expected squared difference is their average conditional variance, allowing unequal variances. Finite fourth moments are needed for finite expected loss.",
]
LOCALES = {
    "zh-Hans": ("预测新材料的波动", "用常数预测方差，还是让方差与预测均值的平方成正比，在新组中更准确？", "固定同一份均值预测，在新组比较两种方差预测的误差。", "提供独立均值模型和参考量，分开校准、开发和待确认材料。"),
    "zh-Hant": ("預測新材料的波動", "用常數預測變異數，還是讓變異數與預測平均值的平方成正比，在新組別更準確？", "固定同一份平均值預測，在新組別比較兩種變異數預測的誤差。", "提供獨立平均值模型及參考量，分開校準、開發及待確認的材料。"),
    "en": ("Forecast variability in new material", "Does constant variance or variance proportional to the squared mean predict new observations better?", "Compare two variance forecasts around a common external mean on held-out groups.", "Supply a frozen mean model, reference scale, separate calibration and development data, and a prospective roster."),
    "fr": ("Prévision de la variabilité", "La variance est-elle constante ou proportionnelle au carré de la moyenne ?", "Comparer les prévisions de variance dans de nouveaux groupes.", "Fournir une moyenne externe, une échelle fixée et des groupes distincts pour chaque phase."),
    "es": ("Predicción de la variabilidad", "¿La varianza es constante o proporcional al cuadrado de la media?", "Comparar predicciones de varianza en grupos nuevos.", "Aportar medias externas, una escala prefijada y grupos separados por etapa."),
    "ca": ("Predicció de la variabilitat", "La variància és constant o proporcional al quadrat de la mitjana?", "Compara les prediccions en grups nous.", "Indiqueu mitjanes externes, una escala prefixada i grups separats per etapa."),
    "eu-BI": ("Aldakortasunaren aurreikuspena", "Bariantza konstantea da ala batezbestekoaren karratuarekiko proportzionala?", "Alderatu bariantza-aurreikuspenak talde berrietan.", "Eman kanpoko batezbestekoak, erreferentzia-eskala eta etapa bakoitzeko taldeak."),
}


def _labels(raw):
    if not isinstance(raw, list) or not raw:
        raise ValueError("Supply the reference groups used to fit the external mean.")
    labels = list(map(review.label, raw))
    if len(labels) != len(set(labels)):
        raise ValueError("Reference IDs must be unique.")
    return set(labels)


def _outcome(row, target, support):
    fields = ("y",) if target == "squared_residual" else ("y1", "y2")
    values = [review.quantity(row[k]) for k in fields if row[k] is not None]
    if any(v < 0 or (support == "positive_ratio" and v == 0) for v in values):
        raise ValueError("Observed response conflicts with its declared ratio scale.")
    if len(values) != len(fields):
        return None
    if target == "squared_residual":
        return (values[0]-Fraction(row["mean"]))**2
    return (values[0]-values[1])**2 / 2


def _read_roles(data, target, support):
    reference = _labels(data["mean_fit_groups"])
    reference_materials = _labels(data["mean_fit_materials"]) if "mean_fit_materials" in data else set()
    seen, ownership, group_roles, cells = set(), {}, {}, set()
    roles, missing = {}, []
    for role in ("calibration", "development", "confirmation_design"):
        supplied = data[role]
        if not isinstance(supplied, list) or not supplied:
            raise ValueError(f"{role} needs a nonempty list.")
        rows = []
        for raw in supplied:
            fields = [] if role == "confirmation_design" else ["y"] if target == "squared_residual" else ["y1", "y2"]
            review.keys(raw, ["id", "group", "mean", *fields], ["material", "condition"])
            uid, group = review.label(raw["id"]), review.label(raw["group"])
            material = review.label(raw.get("material", uid))
            condition = review.label(raw.get("condition", "default"))
            if uid in seen or (material, condition) in cells:
                raise ValueError("Each observation and material-condition pair must occur once. Enter matched technical replicates in one paired_difference row.")
            if group in reference or material in reference_materials or group_roles.setdefault(group, role) != role or ownership.setdefault(material, (role, group)) != (role, group):
                raise ValueError("Mean fit, calibration, development and confirmation require disjoint groups and materials.")
            seen.add(uid)
            cells.add((material, condition))
            if raw["mean"] is None:
                raise ValueError("Every roster member needs a frozen common mean prediction.")
            mean = review.quantity(raw["mean"])
            if mean < 0 or (support == "positive_ratio" and mean == 0):
                raise ValueError("Mean prediction conflicts with the declared ratio scale.")
            row = dict(id=uid, group=group, material=material, condition=condition, mean=str(mean))
            if role != "confirmation_design":
                z = _outcome(dict(raw,mean=row["mean"]), target, support)
                if z is None:
                    missing.append(dict(id=uid,group=group,role=role,reason="missing_outcome"))
                    continue
                row["z"] = z
            rows.append(row)
        roles[role] = rows
    return roles, missing


def _group_means(rows, value):
    by_group = defaultdict(lambda: defaultdict(list))
    for row in rows:
        by_group[row["group"]][row["material"]].append(value(row))
    return {g:sum((sum(v,Fraction())/len(v) for v in materials.values()),Fraction())/len(materials)
            for g,materials in by_group.items()}


def _macro(rows, value):
    groups = _group_means(rows,value)
    return sum(groups.values(),Fraction())/len(groups)


def _forecast(row, sigma2, phi):
    return dict(row, additive=sigma2, proportional=phi*Fraction(row["mean"])**2)


def _metrics(rows, u):
    loss_scale = u**4
    def loss(r, model):
        return (r["z"]-r[model])**2/loss_scale
    arisk = _group_means(rows,lambda r:loss(r,"additive"))
    prisk = _group_means(rows,lambda r:loss(r,"proportional"))
    gains = {g: arisk[g]-prisk[g] for g in arisk}
    details = [dict(group=g, additive_loss=review.display(arisk[g]), proportional_loss=review.display(prisk[g]),
                    additive_minus_proportional=review.display(gains[g])) for g in sorted(gains)]
    return gains, details


def _display_rows(rows):
    fields = ("id","group","material","condition","mean")
    return [{**{k:r[k] for k in fields},
             "variance_target":review.display(r["z"]) if "z" in r else None,
             "outside_calibration_mean_range":r["outside_calibration_mean_range"],
             "additive_variance":review.display(r["additive"]),
             "proportional_variance":review.display(r["proportional"])} for r in rows]


def _nonnegative(value):
    number = review.quantity(value)
    if number < 0:
        raise ValueError("Nonnegative decision margins are required.")
    return number


def _freeze(data, config):
    review.keys(data, ["experiment","trait","unit","support","mean_fit_id","mean_fit_groups","independence_basis",
                       "reference_scale","calibration","development","confirmation_design"], ["mean_fit_materials","pairing_basis"])
    review.keys(config, [], ["mode","target","gain_margin","group_harm_limit","alpha"])
    target = config.get("target","squared_residual")
    if target not in ("squared_residual","paired_difference"):
        raise ValueError("Choose squared_residual or paired_difference.")
    if target == "paired_difference":
        review.label(data.get("pairing_basis"))
    support = data["support"]
    if support not in ("positive_ratio","nonnegative_ratio"):
        raise ValueError("Proportional variance requires a response scale with a physical zero.")
    meta = {k:review.label(data[k]) for k in ("experiment","trait","unit","mean_fit_id","independence_basis")}
    u = review.quantity(data["reference_scale"])
    margin = _nonnegative(config.get("gain_margin",0))
    harm = _nonnegative(config["group_harm_limit"]) if "group_harm_limit" in config else None
    alpha = review.quantity(config.get("alpha","0.05"))
    if u<=0 or not 0<alpha<1:
        raise ValueError("Choose a positive reference scale and 0 < alpha < 1.")
    roles, missing = _read_roles(data,target,support)
    cal, dev, design = (roles[k] for k in ("calibration","development","confirmation_design"))
    summary = dict(meta, target=target, support=support, mode="freeze",reference_scale=str(u),
                   squared_response_unit=f"({meta['unit']})²",loss_unit="1",missing_training_or_development=len(missing),
                   reference_material_identities_checked="mean_fit_materials" in data,
                   calibration_n=len(cal),development_n=len(dev),confirmation_n=len(design))
    tables = dict(excluded=missing)
    if not cal or not dev:
        summary["status"]="insufficient_observed_calibration_or_development"
        return dict(execution_status="partial",summary=summary,tables=tables,applied_formula_indices=[])
    mean_low=min(Fraction(r["mean"]) for r in cal)
    mean_high=max(Fraction(r["mean"]) for r in cal)
    for row in dev+design:
        row["outside_calibration_mean_range"]=not mean_low<=Fraction(row["mean"])<=mean_high
    summary.update(calibration_mean_range=[str(mean_low),str(mean_high)],
                   confirmation_outside_calibration_range=sum(r["outside_calibration_mean_range"] for r in design))
    sigma2 = _macro(cal,lambda r:r["z"])
    denominator = _macro(cal,lambda r:Fraction(r["mean"])**4)
    if denominator == 0:
        summary.update(status="all_calibration_means_zero",additive_variance=review.display(sigma2))
        return dict(execution_status="partial",summary=summary,tables=tables,applied_formula_indices=[0])
    phi = _macro(cal,lambda r:Fraction(r["mean"])**2*r["z"])/denominator
    dev_fit = [_forecast(r,sigma2,phi) for r in dev]
    gains, diagnostic = _metrics(dev_fit,u)
    average = sum(gains.values(),Fraction())/len(gains)
    selected = "proportional" if average>margin and (harm is None or min(gains.values())>=-harm) else "additive"
    summary.update(status="frozen",selected=selected,additive_variance=review.display(sigma2),proportional_coefficient=review.display(phi),
                   zero_calibration_residuals=(sigma2==0),development_groups=len(gains),
                   calibration_groups=len({r["group"] for r in cal}),development_mean_gain=review.display(average),
                   mean_prediction_source="External common mean is caller supplied. Identity checks cannot verify its construction.")
    tables.update(development_groups=diagnostic,development_observations=_display_rows(dev_fit),
                  frozen_variances=_display_rows([_forecast(r,sigma2,phi) for r in design]))
    frozen=dict(kind="variance-forecast-v1",**meta,target=target,support=support,u=str(u),margin=str(margin),
                harm=str(harm) if harm is not None else None,alpha=str(alpha),selected=selected,sigma2=str(sigma2),
                phi=str(phi),training_sha256=review.fingerprint({"payload":data,"config":config}),design=design)
    return dict(execution_status="complete",summary=summary,tables=tables,forecast_record=review.seal(frozen),
                applied_formula_indices=[0,1,2,3])


def _evaluate(data):
    review.keys(data,["forecast_record","outcomes"])
    receipt=data["forecast_record"]
    review.keys(receipt,["content","sha256"])
    saved=receipt["content"]
    if review.fingerprint(saved)!=receipt["sha256"] or saved.get("kind")!="variance-forecast-v1":
        raise ValueError("Invalid frozen variance forecast record.")
    design={r["id"]:r for r in saved["design"]}
    obs=data["outcomes"]
    if not isinstance(obs,list) or len(obs)!=len(design):
        raise ValueError("Supply one outcome for every frozen observation; do not select on availability.")
    paired=saved["target"]=="paired_difference"
    sigma2,phi,u=(Fraction(saved[k]) for k in ("sigma2","phi","u"))
    margin,alpha=Fraction(saved["margin"]),Fraction(saved["alpha"])
    harm=Fraction(saved["harm"]) if saved["harm"] is not None else None
    seen, rows, missing = set(), [], []
    for value in obs:
        review.keys(value,["id",*(("y1","y2") if paired else ("y",))])
        uid=review.label(value["id"])
        if uid not in design or uid in seen:
            raise ValueError("Outcomes must match each registered observation exactly once.")
        seen.add(uid)
        row=dict(design[uid],**{k:v for k,v in value.items() if k!="id"})
        z=_outcome(row,saved["target"],saved["support"])
        if z is None:
            missing.append(dict(id=uid,group=row["group"],reason="missing_prespecified_outcome"))
            continue
        rows.append(_forecast(dict(design[uid],z=z),sigma2,phi))
    summary=dict(mode="evaluate",selected=saved["selected"],target=saved["target"],unit=saved["unit"],loss_unit="1",
                 planned_observations=len(design),observed=len(rows),incomplete=len(missing),forecast_sha256=receipt["sha256"])
    tables=dict(excluded=missing,confirmation_observations=_display_rows(rows))
    if not rows:
        summary.update(status="no_confirmation_outcomes",decision="incomplete")
        return dict(execution_status="partial",summary=summary,tables=tables,applied_formula_indices=[])
    gains, diagnostic=_metrics(rows,u)
    average=sum(gains.values(),Fraction())/len(gains)
    tables["confirmation_groups"]=diagnostic
    summary.update(confirmation_groups=len(gains),observed_group_mean_gain=review.display(average),
                   observed_worst_group_gain=review.display(min(gains.values())))
    if missing:
        summary.update(status="incomplete_confirmation_roster",decision="incomplete")
        return dict(execution_status="partial",summary=summary,tables=tables,applied_formula_indices=[0,2,3])
    wins=sum(g>margin for g in gains.values())
    probability,logp,sign_pass=review.sign_tail(len(gains),wins,alpha)
    adopt=(saved["selected"]=="proportional" and average>margin and (harm is None or min(gains.values())>=-harm) and sign_pass)
    summary.update(status="evaluated",decision="adopt_proportional" if adopt else "retain_additive",
                   wins=wins,sign_probability=probability,log_sign_probability=logp,alpha=str(alpha),
                   interpretation="The one-sided sign test concerns group wins above the fixed margin across independent representative groups. Mean loss and worst-group harm are distinct criteria; no model is refitted on confirmation.")
    return dict(execution_status="complete",summary=summary,tables=tables,applied_formula_indices=[0,2,3])


def run(payload, config):
    if not isinstance(config,dict):
        raise ValueError("Configuration must be an object.")
    if config.get("mode","freeze")=="freeze":
        return _freeze(payload,config)
    if config=={"mode":"evaluate"}:
        return _evaluate(payload)
    raise ValueError("Use freeze or evaluate.")


def _example_row(phase, group, level):
    mu=2+3*level
    row=dict(id=f"{phase}{group}_{level}",group=f"{phase}{group}",mean=mu)
    if phase!="h":
        row["y"]=mu*(1.25 if (group+level)%2 else .75)
    return row


EXAMPLE={"config":{"mode":"freeze"},"payload":{
    "experiment":"variance-example","trait":"length","unit":"cm","support":"positive_ratio",
    "mean_fit_id":"external-model-v1","mean_fit_groups":["reference"],"independence_basis":"Disjoint materials and independent experimental groups",
    "reference_scale":1,"calibration":[_example_row("c",g,l) for g in range(4) for l in range(3)],
    "development":[_example_row("d",g,l) for g in range(4) for l in range(3)],
    "confirmation_design":[_example_row("h",g,l) for g in range(6) for l in range(3)]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES["zh-Hans"][0],title_en=LOCALES["en"][0],
    question=LOCALES["zh-Hans"][1],question_en=LOCALES["en"][1],scope=LOCALES["en"][2],
    inputs=[LOCALES["en"][3]],references=REFERENCES,example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}
