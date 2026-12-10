"""Paired measurement variance and prospective, signed replication across independent settings."""
import math

import numpy as np
from scipy import stats


METHOD = "variance_repeatability"
REFERENCES = [
    {"title": "Bland and Altman, measurement error in repeated observations", "url": "https://doi.org/10.1136/bmj.312.7047.1654"},
    {"title": "Arvesen, jackknifing U-statistics", "url": "https://doi.org/10.1214/aoms/1177697287"},
    {"title": "Schuirmann, equivalence tests using a prespecified margin", "url": "https://pubmed.ncbi.nlm.nih.gov/3450848/"},
    {"title": "Hoeffding, concentration of bounded U-statistics, section 5", "url": "https://doi.org/10.1080/01621459.1963.10500830"},
    {"title": "NIST, binomial mean and variance for a fixed number of independent trials", "url": "https://www.itl.nist.gov/div898/handbook/eda/section3/eda366i.htm"},
]
FORMULAS = [
    r"C=s_{12},\quad U=\tfrac12s^2(Y_2-Y_1),\quad A=\tfrac12(s_1^2+s_2^2)=C+U",
    r"Y_{ir}=\mu_r+B_i+\epsilon_{ir},\quad C_{\rm pop}={\rm Var}(B),\quad U_{\rm pop}=\tfrac12({\rm Var}(\epsilon_1)+{\rm Var}(\epsilon_2))",
    r"P_i=nT-(n-1)T_{(-i)},\quad {\rm SE}(T)=s(P)/\sqrt n",
    r"D_{ek}=T_{e,1,k}-T_{e,0,k}",
    r"S=\sqrt{\sum_j s_j^2},\quad \nu^{-1}=\sum_j(s_j/S)^4/(n_j-1),\quad I=\hat T\pm t_{1-\alpha/(2m),\nu}S",
    r"P_{ig}^{\rm drift}=P_{i,2,g}-P_{i,1,g},\quad s_g^{\rm drift}={\rm SD}_i(P_{ig}^{\rm drift})/\sqrt{n_g}",
    r"H_k=D_{2k}-D_{1k}",
    r"I(H_k)\subset(-\delta,\delta)\;\Longrightarrow\;\text{support for magnitude agreement at margin }\delta",
    r"h_C(i,j)=\tfrac12(x_i-x_j)(y_i-y_j),\quad h_U(i,j)=\tfrac14[(y_i-x_i)-(y_j-x_j)]^2,\quad h_A(i,j)=\tfrac14[(x_i-x_j)^2+(y_i-y_j)^2]",
    r"b_\alpha=\sqrt{\tfrac12\log(2m/\alpha)\sum_g R_g^2/\lfloor n_g/2\rfloor},\quad I=[\hat T-b_\alpha,\hat T+b_\alpha]\cap\mathcal{T}",
]
CONTEXT = [
    "Y1,Y2 (also x,y) are two readings on one independent material. C is their covariance, U is half the variance of paired differences and A is the mean marginal variance. Offset is mean(Y2−Y1). T is a component, n_g the group size, P a delete-one pseudovalue and m the number of contrasts. For observed range W=upper−lower the kernel range lengths R are W²,W²,W²/2 for C,U,A. A matched setting change doubles the kernel range. T in script type is the population parameter space.",
    "The offset has the original unit. C, U, A, their contrasts, standard errors and the practical margin have squared input units. Both readings and all groups must share one additive measurement scale.",
    "Materials are independent and identically sampled within each group; analyses use complete pairs. Technical interpretation requires independent assay errors on one additive scale. Shared batch effects enter C. The jackknife t approximation needs finite fourth moments and can undercover. An externally justified physical range of the observed readings enables conservative finite-sample U-statistic bounds.",
]
LOCALES = {
    "zh-Hans": ("复测方差与跨环境复现", "同一批材料复测后，组间波动的差距还在吗？", "分开估计两次测量共有和非共有的波动，比较独立环境中差异的方向与大小。", "每份材料需两次同量尺测量、唯一编号、所属组和环境。可指定有实际意义的方差差异界值。"),
    "zh-Hant": ("複測變異與跨環境重現", "同一批材料複測後，組間變異的差距仍在嗎？", "分別估計兩次測量共有與非共有的變異，並比較獨立環境。", "提供每份材料的兩次同量尺測量、唯一編號、組別與環境。"),
    "en": ("Paired variance and replication", "Does a difference in variability persist across repeat measurements and settings?", "Separate shared and unshared variation, then compare signed group contrasts in independent settings.", "Supply two readings on one common scale per material, independent IDs, groups and settings. An optional variance margin specifies meaningful drift."),
    "es": ("Varianza entre réplicas y entornos", "¿Se reproduce una diferencia de variabilidad en otro entorno?", "Separe la variación compartida y la no compartida y compare los contrastes entre grupos.", "Indique dos mediciones en una escala común, un identificador independiente por material, grupo y entorno."),
    "fr": ("Variance des réplicats et reproductibilité", "L’écart de variabilité se retrouve-t-il dans un autre environnement ?", "Estimer la variation commune et la variation propre aux mesures, puis comparer les groupes.", "Fournir deux mesures sur la même échelle, un identifiant indépendant par individu, le groupe et le milieu."),
    "ca": ("Variància entre rèpliques i entorns", "Es reprodueix la diferència de variabilitat en un altre entorn?", "Separeu la variació compartida i la no compartida i compareu els grups.", "Indiqueu dues mesures en la mateixa escala, un identificador independent per material, el grup i l’entorn."),
    "eu-BI": ("Errepikapenen eta inguruneen arteko bariantza", "Aldakortasunaren aldea beste ingurune batean ere ageri al da?", "Bereizi neurketek partekatutako aldakortasuna eta gainerakoa, eta alderatu taldeen arteko aldeak.", "Eman bi neurketa eskala berean, material bakoitzaren identifikatzaile independentea, taldea eta ingurunea."),
}
METRICS = ("shared_variance", "unshared_variance", "average_single_read_variance")


def _label(value, key):
    if not isinstance(value, str) or not value.strip() or len(value) > 256:
        raise ValueError(f"{key} must be a nonempty label of at most 256 characters.")
    return value.strip()


def _finite(value, key):
    try:
        valid = type(value) in (int, float) and math.isfinite(value)
    except OverflowError:
        valid = False
    if not valid:
        raise ValueError(f"{key} must be a finite number or an explicit null for a missing reading.")
    return float(value)


def _labels(value, key, sizes):
    if not isinstance(value, list) or len(value) not in sizes:
        raise ValueError(f"Supply {key} in prespecified order.")
    labels = [_label(item, key) for item in value]
    if len(set(labels)) != len(labels):
        raise ValueError(f"Each entry in {key} must be distinct.")
    return labels


def _rescale(value, exponent):
    """Reject unrepresentable moments instead of silently declaring zero variance."""
    try:
        answer = math.ldexp(float(value), exponent)
    except OverflowError as exc:
        raise ValueError("A variance or uncertainty exceeds the numerical range. Rescale all readings and the margin to a common unit.") from exc
    if not math.isfinite(answer) or (value != 0 and answer == 0):
        raise ValueError("A variance or uncertainty is outside the numerical range. Use a common unit better suited to these readings.")
    return answer


def _center(values):
    """Center after removing an anchor and scale the deviations by a power of two."""
    if not np.any(values):
        return values.copy(), 0
    e = math.frexp(float(np.abs(values).max()))[1]
    shifted = np.ldexp(values, -e)
    shifted -= shifted[0]
    centered = shifted - shifted.mean()
    ce = math.frexp(float(np.abs(centered).max()))[1]
    return np.ldexp(centered, -ce), (e + ce if np.any(centered) else 0)


def _cell(pairs, influence=None):
    """Return estimate and delete-one SE, keeping each pair intact."""
    n = len(pairs)
    result = {"n_pairs": n}
    for key in (*METRICS, "mean_offset"):
        result[key] = result[key + "_se"] = None
    if not n:
        return result
    values = np.asarray(pairs, dtype=float)
    exponent = math.frexp(float(np.abs(values).max()))[1]
    common = np.ldexp(values, -exponent)
    delta = common[:, 1] - common[:, 0]
    delta0 = delta - delta[0]
    dbar = delta[0] + delta0.mean()
    result["mean_offset"] = _rescale(dbar, exponent)
    if n < 2:
        return result
    x, ex = _center(values[:, 0])
    y, ey = _center(values[:, 1])
    dcenter, ed = _center(delta)
    ed += exponent
    result["mean_offset_se"] = _rescale(math.hypot(*dcenter) / math.sqrt(n * (n - 1)), ed)
    cross = x * y
    unshared = 0.5 * dcenter ** 2
    em = max((e for vec, e in ((x, ex), (y, ey)) if np.any(vec)), default=0)
    marginal = 0.5 * (np.ldexp(x, ex-em)**2 + np.ldexp(y, ey-em)**2)
    for key, terms, scale in zip(METRICS, (cross, unshared, marginal), (ex+ey, 2*ed, 2*em)):
        result[key] = _rescale(math.fsum(terms) / (n - 1), scale)
        if n > 2:
            # For sample covariance, P_i - mean(P) = n/(n-2) [term_i - mean(term)].
            # A and U are linear combinations of covariances, so the same identity applies.
            deviations = terms - terms[0]
            centered_terms = deviations - deviations.mean()
            pseudodev = n / (n - 2) * centered_terms
            se = math.hypot(*pseudodev) / math.sqrt(n * (n - 1))
            result[key + "_se"] = _rescale(se, scale)
            if influence is not None:
                influence[key] = pseudodev, scale
    return result


def _matched_change(first, second, inf1, inf2):
    n = first["n_pairs"]
    change = {"n_pairs": n}
    for metric in METRICS:
        change[metric] = None if n < 2 else second[metric] - first[metric]
        change[metric + "_se"] = None
        if n > 2:
            a, ea = inf1[metric]
            b, eb = inf2[metric]
            e = max((v for vec, v in ((a, ea), (b, eb)) if np.any(vec)), default=0)
            difference = np.ldexp(b, eb-e) - np.ldexp(a, ea-e)
            se = math.hypot(*difference) / math.sqrt(n * (n - 1))
            change[metric + "_se"] = _rescale(se, e)
    return change


def _contrast(cells, signs, metric, family):
    row = {"metric": metric, "estimate": None, "se": None, "df": None,
           "ci95_low": None, "ci95_high": None, "family_ci_low": None, "family_ci_high": None}
    if any(cell[metric] is None for cell in cells):
        return dict(row, status="insufficient_pairs")
    row["estimate"] = math.fsum(sign * cell[metric] for sign, cell in zip(signs, cells))
    if any(cell[metric + "_se"] is None for cell in cells):
        return dict(row, status="uncertainty_unavailable")
    cell_ses = [cell[metric + "_se"] for cell in cells]
    if min(cell_ses) == 0.0:
        return dict(row, status="degenerate_delete_one_variation")
    se = math.hypot(*cell_ses)
    df = 1.0 / math.fsum((s / se) ** 4 / (cell["n_pairs"] - 1) for s, cell in zip(cell_ses, cells))
    row.update(se=se, df=df, status="estimated")
    for prefix, alpha in (("ci95_", 0.05), ("family_ci_", 0.05 / family)):
        width = float(stats.t.isf(alpha / 2, df)) * se
        row[prefix + "low"] = row["estimate"] - width
        row[prefix + "high"] = row["estimate"] + width
    if not all(math.isfinite(v) for v in row.values() if type(v) is float):
        raise ValueError("Uncertainty exceeds the numerical range. Change all measurements and the margin to a common unit.")
    return row


def _direction(row):
    if row["status"] != "estimated":
        return "unresolved"
    if row["family_ci_low"] > 0:
        return "increase"
    if row["family_ci_high"] < 0:
        return "decrease"
    return "unresolved"


def _stability(rows, drift, margin):
    first, second = (_direction(row) for row in rows)
    if "unresolved" in (first, second):
        direction = "unresolved"
    elif first == second:
        direction = first + "_in_both"
    else:
        direction = "opposite_directions"
    agreement = "margin_unspecified" if margin is None else "unresolved"
    if margin is not None and drift["status"] == "estimated":
        low, high = drift["family_ci_low"], drift["family_ci_high"]
        if -margin < low and high < margin:
            agreement = "within_margin"
        elif low > margin or high < -margin:
            agreement = "exceeds_margin"
    return dict(drift, direction=direction, magnitude_agreement=agreement, equivalence_margin=margin)


def _physical_bounds(spec):
    if not isinstance(spec, dict) or set(spec) != {"lower", "upper", "basis"}:
        raise ValueError("measurement_bounds requires lower, upper and the independent physical or instrument basis of both limits.")
    lower, upper = (_finite(spec[k], k) for k in ("lower", "upper"))
    basis = _label(spec["basis"], "basis")
    width = upper - lower
    if not (width > 0 and math.isfinite(width)):
        raise ValueError("Give ordered finite physical bounds in the common measurement unit.")
    mantissa, exponent = math.frexp(width)
    width2 = _rescale(mantissa * mantissa, 2 * exponent)
    return lower, upper, basis, width2


def _bounded_interval(row, cells, family, bounds, matched_drift=False, drift=False):
    """Combine bounded U-statistics across independent sampling groups.

    Within a matched group the kernel for change is the difference of the two
    kernels evaluated on the same two material IDs; its range is at most 2R.
    """
    row["decision_basis"] = "unavailable" if row["estimate"] is None else "approximate_jackknife_t"
    if bounds is None or row["estimate"] is None:
        return row
    width2 = bounds[3]
    metric = row["metric"]
    kernel_range = (0.5 if metric == "average_single_read_variance" else 1.0) * width2
    change_factor = 2 if matched_drift else 1
    normalized_proxy = math.fsum(change_factor**2 / (cell["n_pairs"] // 2) for cell in cells)
    # Range of a difference of two population parameters, from Popoviciu and Cauchy–Schwarz.
    legal = width2 * (0.25 if metric == "average_single_read_variance" else 0.5) * (2 if drift else 1)
    for prefix, multiplier in (("ci95_", 1), ("family_ci_", family)):
        radius = kernel_range * math.sqrt(0.5 * math.log(2 * multiplier / 0.05) * normalized_proxy)
        for side, sign in (("low", -1), ("high", 1)):
            key = prefix + side
            row["approximate_" + key] = row[key]
            endpoint = row["estimate"] + sign * radius
            row[key] = max(-legal, endpoint) if side == "low" else min(legal, endpoint)
    row["approximate_status"] = row["status"]
    row["status"] = "estimated"
    row["decision_basis"] = "bounded_u_statistic"
    return row


def run(payload, config):
    if isinstance(config, dict) and config.get('mode') == 'binomial_replicates':
        from workstation_binomial_replicates import run as counted_replicates
        return counted_replicates(payload, config)
    required = {"trait", "unit", "replicate_kind", "group_order", "environment_order", "observations"}
    if not isinstance(payload, dict) or not required <= set(payload) <= required | {"protocol"}:
        raise ValueError("Supply trait, unit, replicate_kind, group_order, environment_order and paired observations.")
    if not isinstance(config, dict) or set(config) - {"equivalence_margin", "environment_design","measurement_bounds"}:
        raise ValueError("Optional configuration: squared-unit equivalence_margin, environment_design and independently established measurement_bounds.")
    bounds = _physical_bounds(config["measurement_bounds"]) if "measurement_bounds" in config else None
    trait, unit = _label(payload["trait"], "trait"), _label(payload["unit"], "unit")
    protocol = _label(payload["protocol"], "protocol") if "protocol" in payload else None
    groups = _labels(payload["group_order"], "group_order", (2,))
    envs = _labels(payload["environment_order"], "environment_order", (1, 2))
    design = config.get("environment_design", "independent")
    if design not in ("independent", "matched") or (design == "matched" and len(envs) != 2):
        raise ValueError("Use independent for one or two settings, or matched for the same materials in two prespecified settings.")
    kind = payload["replicate_kind"]
    if kind not in ("technical", "paired"):
        raise ValueError("Use technical for independently assayed aliquots of the same specimen on an additive scale, or paired for descriptive matched observations.")
    margin = config.get("equivalence_margin")
    if margin is not None and _finite(margin, "equivalence_margin") <= 0:
        raise ValueError("The squared-unit equivalence margin must be positive.")
    raw = payload["observations"]
    if not isinstance(raw, list) or not raw:
        raise ValueError("Supply one row per independent material.")
    observed = {(env, group): {} for env in envs for group in groups}
    identities, seen, excluded = {}, set(), []
    for rec in raw:
        if not isinstance(rec, dict) or set(rec) != {"id", "group", "environment", "first", "second"}:
            raise ValueError("Each row requires id, group, environment, first and second.")
        ident = _label(rec["id"], "id")
        group, env = _label(rec["group"], "group"), _label(rec["environment"], "environment")
        if (env, ident) in seen or (design == "independent" and ident in identities):
            raise ValueError("Repeated material ID in the independent design or duplicated row within a setting. Use environment_design=matched for the same materials in two settings.")
        if ident in identities and identities[ident] != group:
            raise ValueError("A matched material must have the same group in both settings.")
        seen.add((env, ident))
        identities[ident] = group
        if (env, group) not in observed:
            raise ValueError("Unknown group or environment. Declare its order in the study design.")
        pair = [None if rec[k] is None else _finite(rec[k], k) for k in ("first", "second")]
        if bounds and any(v is not None and not bounds[0] <= v <= bounds[1] for v in pair):
            raise ValueError("A reading falls outside the declared physical range. Check units and the measurement protocol.")
        if None in pair:
            excluded.append({"id": ident, "group": group, "environment": env, "reason": "missing_reading"})
        else:
            observed[env, group][ident] = pair
    if design == "matched":
        for group in groups:
            first, second = (observed[env, group] for env in envs)
            for ident in sorted(first.keys() ^ second.keys()):
                env = envs[0] if ident in first else envs[1]
                del observed[env, group][ident]
                excluded.append({"id": ident, "group": group, "environment": env, "reason": "other_setting_has_no_complete_pair"})
    influences = {}
    components = []
    for env in envs:
        for group in groups:
            cell = observed[env, group]
            # Sorting material IDs keeps both matched influences in exactly the same order.
            pairs = [cell[key] for key in sorted(cell)] if design == "matched" else list(cell.values())
            influence = {} if design == "matched" else None
            components.append(dict(environment=env, group=group, **_cell(pairs, influence)))
            influences[env, group] = influence
    family = len(METRICS) * (len(envs) + (len(envs) == 2))
    contrasts = []
    for i, env in enumerate(envs):
        for metric in METRICS:
            cells = components[2*i:2*i+2]
            row = _bounded_interval(_contrast(cells, (-1, 1), metric, family), cells, family, bounds)
            contrasts.append(dict(environment=env, direction=_direction(row), **row))
    stability = []
    if len(envs) == 2:
        changes = []
        if design == "matched":
            for i, group in enumerate(groups):
                changes.append(_matched_change(components[i], components[i+2], influences[envs[0],group], influences[envs[1],group]))
        for metric in METRICS:
            rows = [row for row in contrasts if row["metric"] == metric]
            drift_cells, drift_signs = (changes, (-1, 1)) if design == "matched" else (components, (1,-1,-1,1))
            drift = _bounded_interval(_contrast(drift_cells, drift_signs, metric, family), drift_cells, family, bounds,
                                      matched_drift=design == "matched", drift=True)
            stability.append(_stability(rows, drift, margin))
    complete = all(row["status"] == "estimated" for row in contrasts + stability)
    summary = dict(trait=trait, unit=unit, variance_unit=f"({unit})²", group_order=groups, environment_order=envs,
                   replicate_kind=kind, environment_design=design, protocol=protocol,
                   included=sum(len(cell) for cell in observed.values()), excluded=len(excluded),
                   included_materials=len(set().union(*(set(cell) for cell in observed.values()))),
                   common_scale="One additive scale and trait definition across all readings; any calibration must use a shared reference.",
                   interpretation=("Under independent assay errors, shared variance estimates between-material variability and unshared variance estimates mean assay-error variance. Shared batch errors enter the shared component." if kind == "technical" else
                                   "Descriptive shared and unshared variation. Differences between biological replicates or protocols contribute to the unshared component."),
                   scope="Complete pairs within each group and setting. Group composition, relatedness, site-specific sampling and shared exposures can influence contrasts. These quantities do not by themselves identify genetic variance or causation.",
                   inference=("Intervals and decisions use finite-sample U-statistic bounds across the prespecified family. Their coverage requires the stated bounds to be valid for the readings and materials to be independently sampled in each group. Jackknife intervals, when available, are included for comparison." if bounds else
                              "Both direction and magnitude agreement use approximate jackknife t intervals with a nominal 95% family level. Small or skewed samples can have lower coverage, particularly for strong differences. Coverage is not guaranteed."),
                   replication_scope=("Same independent materials measured in both settings. Site-to-site differences use complete four-reading materials and a joint deletion in both settings. This assesses transport across these settings within the sample." if design == "matched" else "A different set of independent materials in each declared setting. Interpretation of population transport requires a representative sampling design."),
                   family_size=family, simultaneous_confidence=0.95, equivalence_margin=margin,
                   interval_method="bounded_u_statistic" if bounds else "approximate_jackknife_t",
                   measurement_bounds=None if not bounds else dict(lower=bounds[0],upper=bounds[1],basis=bounds[2]))
    applied = []
    if any(cell["n_pairs"] >= 2 for cell in components):
        applied.append(0)
        if kind == "technical":
            applied.append(1)
    if any(cell["n_pairs"] >= 3 for cell in components):
        applied.append(2)
    if any(row["estimate"] is not None for row in contrasts):
        applied.append(3)
    if any(row.get("approximate_status",row["status"]) == "estimated" for row in contrasts + stability):
        applied.append(4)
    if design == "matched" and any(change["n_pairs"] >= 3 for change in changes):
        applied.append(5)
    if any(row["estimate"] is not None for row in stability):
        applied.append(6)
    if margin is not None and any(row["status"] == "estimated" for row in stability):
        applied.append(7)
    if any(row["decision_basis"] == "bounded_u_statistic" for row in contrasts + stability):
        applied.extend([8,9])
    return dict(execution_status="complete" if complete else "partial", applied_formula_indices=applied, summary=summary,
                tables={"variance_components": components, "variance_contrasts": contrasts, "variance_stability": stability, "excluded": excluded})


def _example():
    rng = np.random.default_rng(4429)
    rows = []
    for env in ("Site A", "Site B"):
        for group, sd in (("Reference", 1.0), ("Comparison", 2.0)):
            for i in range(16):
                shared = rng.normal(10, sd)
                rows.append(dict(id=f"{env}/{group}/{i}", environment=env, group=group,
                                 first=round(shared+rng.normal(0, 0.4), 4), second=round(shared+0.2+rng.normal(0, 0.7), 4)))
    return {"config": {"equivalence_margin": 1.0}, "payload": {
        "trait": "Synthetic specimen length", "unit": "mm", "replicate_kind": "technical",
        "protocol": "Two independent readings on the same calibrated length scale.",
        "group_order": ["Reference", "Comparison"], "environment_order": ["Site A", "Site B"], "observations": rows}}


EXAMPLE = _example()
CONTEXT[0] += " For count replicates, K and N are successes and trials, m_i is the number of prespecified replicates for material i, and n_g is the complete material count in group g. B is the binomial counting-noise term; R uses empirical variability across replicates."
CONTEXT[1] += " Count replicates use proportions or percentages. The factor c=100 multiplies variance terms by 10,000."
CONTEXT[2] += " Equal-weight replicate means target the stated material plans. Independent conditional binomial counting errors justify the B subtraction. Common cultivation effects and relatedness remain inseparable."
FORMULAS.extend([
    r"Y_{ij}=cK_{ij}/N_{ij},\quad \bar Y_i=m_i^{-1}\sum_jY_{ij},\quad c\in\{1,100\}",
    r"\hat v_{i,B}=m_i^{-2}\sum_j c^2 K_{ij}(N_{ij}-K_{ij})/[N_{ij}^2(N_{ij}-1)]",
    r"\hat v_{i,R}=s_j^2(Y_{ij})/m_i",
    r"A_{g,R}=s^2_{i\in g}(\bar Y_i)-n_g^{-1}\sum_{i\in g}\hat v_{i,R}",
    r"A_{g,B}=s^2_{i\in g}(\bar Y_i)-n_g^{-1}\sum_{i\in g}\hat v_{i,B}",
    r"\Delta_{ab,k}=T_{b,k}-T_{a,k}",
])
WORKBENCH = {METHOD: dict(title_zh=LOCALES["zh-Hans"][0], title_en=LOCALES["en"][0], question=LOCALES["zh-Hans"][1],
                          question_en=LOCALES["en"][1], scope=LOCALES["en"][2], inputs=[LOCALES["en"][3]],
                          references=REFERENCES, example=EXAMPLE, formula=FORMULAS[0], formulae=FORMULAS[1:], run=run)}
