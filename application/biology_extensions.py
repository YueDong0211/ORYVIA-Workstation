"""Evidence-bounded biological extensions of a saved analysis.

Linear contrasts use the native multivariate fitted prior and likelihood, with
within-component covariance and between-component covariance retained. Support
audits do not refit efficacy in subgroups. An annotation is an uploaded mapping,
not experimental validation, and shared carrier patterns remain unidentified.
"""
from __future__ import annotations
import hashlib
import json
import math
import time
from collections import defaultdict
from pathlib import Path
import numpy as np
from scipy import linalg
from scipy.special import logsumexp
from mash_bridge import mixture_summary
from exploration_posterior import _cdf, _parts, _sf
from mash_effect_covariance import native_model_files, effect_correlations_from_fit
from engine import _design, _kinship, _covariance_context

MODULE_IDS = ("joint_contrasts", "subgroup_support", "annotation_discrimination")
REFERENCES = [
    {"title": "Multivariate adaptive shrinkage", "url": "https://stephenslab.github.io/mashr/articles/intro_mash.html", "use": "Native fitted Gaussian mixture and posterior extraction"},
    {"title": "Accounting for correlations among measurements", "url": "https://stephenslab.github.io/mashr/articles/intro_correlations.html", "use": "Measurement covariance from SIMPLE and EM fits"},
    {"title": "Variance component model to account for sample structure in genome-wide association studies", "url": "https://doi.org/10.1038/ng.548", "use": "Covariance-adjusted support audit; association is not causal identification"},
]


def _plain(x):
    if isinstance(x, dict): return {str(k): _plain(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)): return [_plain(v) for v in x]
    if isinstance(x, np.ndarray): return _plain(x.tolist())
    if isinstance(x, np.generic): return _plain(x.item())
    if isinstance(x, float) and not math.isfinite(x): return None
    return x


def _finite(x):
    return isinstance(x, (float, int, np.number)) and np.isfinite(x)


def _symmetric(a, name, positive=False):
    a = np.asarray(a, float)
    if a.ndim != 2 or a.shape[0] != a.shape[1] or not np.isfinite(a).all():
        raise ValueError(f"{name}: invalid covariance dimensions or values")
    if not np.allclose(a, a.T, atol=1e-10, rtol=1e-8):
        raise ValueError(f"{name}: covariance is not symmetric")
    a = (a + a.T) / 2
    e = linalg.eigvalsh(a)
    tol = 1e-9 * max(1., float(np.max(np.abs(a))))
    if e.min() < -tol or (positive and e.min() <= 0):
        raise ValueError(f"{name}: covariance is not {'positive definite' if positive else 'positive semidefinite'}")
    return a


def recover_joint_posterior(fit, beta, se, observed=None, *, effect_id=None, effect_correlations=None):
    """Recover the full joint mixture from a saved native alpha=0 mash fit.

    Missing traits enter no likelihood term; callers require every nonzero
    contrast target to have an observed estimable effect. This function keeps
    full covariance, including posterior dependence in incomplete observations.
    """
    traits = fit["traits"] if isinstance(fit["traits"], list) else [fit["traits"]]
    p = len(traits)
    if fit.get("alpha", 0) != 0: raise ValueError("Only saved native alpha=0 fits are supported")
    b, s = np.asarray(beta, float), np.asarray(se, float)
    if b.shape != (p,) or s.shape != (p,): raise ValueError("Effect/SE vector does not match native trait order")
    obs = np.flatnonzero(np.isfinite(b) & np.isfinite(s) & (s > 0)) if observed is None else np.asarray(observed, int)
    if not len(obs): raise ValueError("No observed estimable effects")
    if len(np.unique(obs)) != len(obs) or np.any(obs < 0) or np.any(obs >= p): raise ValueError("Invalid observed trait indexes")
    if not (np.isfinite(b[obs]).all() and np.isfinite(s[obs]).all() and np.all(s[obs] > 0)): raise ValueError("Observed effects/SEs must be finite with positive SE")
    specific=effect_correlations if effect_correlations is not None else effect_correlations_from_fit(fit)
    if specific is not None and effect_id not in specific:raise ValueError('Effect-specific native V requires its exact pattern ID')
    V = _symmetric(specific[effect_id] if specific is not None else fit["V"], "native measurement V", positive=True)
    if V.shape != (p, p): raise ValueError("Native V dimension does not match traits")
    prior = np.atleast_1d(np.asarray(fit["weights"], float))
    U = np.asarray(fit["covariances"], float)
    if U.ndim == 2: U = U[None, :, :]
    if U.shape != (len(prior), p, p) or not np.isfinite(prior).all() or np.any(prior < 0) or not np.isclose(prior.sum(), 1, atol=1e-8):
        raise ValueError("Native prior dimensions/weights are invalid")
    sigma = V[np.ix_(obs, obs)] * np.outer(s[obs], s[obs])
    y = b[obs]
    means, covs, lw = [], [], []
    for k, raw in enumerate(U):
        u = _symmetric(raw, f"native prior component {k}")
        total = sigma + u[np.ix_(obs, obs)]
        fac = linalg.cho_factor(total, lower=True, check_finite=True)
        cross = u[:, obs]
        m = cross @ linalg.cho_solve(fac, y)
        post = u - cross @ linalg.cho_solve(fac, cross.T)
        post = (post + post.T) / 2
        # Tiny negative roundoff is projected away only after a bounded check.
        evals, evecs = linalg.eigh(post)
        tolerance = 1e-8 * max(1., float(np.max(np.abs(u))))
        if evals.min() < -tolerance: raise ArithmeticError("Joint posterior covariance reconstruction failed")
        if evals.min() < 0: post = (evecs * np.maximum(evals, 0)) @ evecs.T
        logp = -np.inf if prior[k] == 0 else math.log(prior[k])
        lw.append(logp - .5 * (2 * np.log(np.diag(fac[0])).sum() + y @ linalg.cho_solve(fac, y)))
        means.append(m); covs.append(post)
    weights = np.exp(np.asarray(lw) - logsumexp(lw))
    means, covs = np.asarray(means), np.asarray(covs)
    mean = weights @ means
    centered = means - mean
    covariance = np.einsum("k,kij->ij", weights, covs) + np.einsum("k,ki,kj->ij", weights, centered, centered)
    return {"weights": weights, "means": means, "covariances": covs, "mean": mean,
            "covariance": (covariance + covariance.T) / 2, "observed_indexes": obs, "traits": traits}


def contrast_summary(joint, coefficients, delta=0., credible_mass=.9):
    c = np.asarray(coefficients, float)
    if c.shape != joint["mean"].shape or not np.isfinite(c).all() or not np.any(c): raise ValueError("Contrast coefficients must be a finite nonzero vector in native trait order")
    if not _finite(delta) or delta < 0: raise ValueError("Contrast delta must be finite nonnegative")
    if not .5 < credible_mass < 1: raise ValueError("Contrast credible_mass must lie in (0.5,1)")
    cm = joint["means"] @ c
    cv = np.einsum("i,kij,j->k", c, joint["covariances"], c)
    if cv.min() < -1e-8 * max(1., float(np.max(np.abs(joint["covariances"])))): raise ArithmeticError("Contrast posterior variance is negative")
    cs = np.sqrt(np.maximum(cv, 0))
    w = joint["weights"]
    sm = mixture_summary(w, cm, cs, delta, credible_mass)
    vari = float(c @ joint["covariance"] @ c)
    total_sd = math.sqrt(max(0., vari))
    if abs(total_sd - sm["posterior_sd"]) > 1e-7 * max(1., total_sd): raise ArithmeticError("Contrast mixture moments disagree with full joint covariance")
    return {"mean": sm["benefit_mean"], "lower": sm["benefit_q05"], "upper": sm["benefit_q95"],
            "posterior_sd": total_sd, "variance": vari, "credible_mass": credible_mass,
            "lower_probability": sm["lower_probability"], "upper_probability": sm["upper_probability"],
            "prob_gt_delta": _sf(delta, w, cm, cs), "prob_lt_minus_delta": _cdf(-delta, w, cm, cs, strict=True),
            "prob_within_delta": _cdf(delta, w, cm, cs) - _cdf(-delta, w, cm, cs, strict=True),
            "delta": delta, "lfsr": sm["lfsr"], "point_mass_at_zero": sm["pointmass"],
            "components": {"weights": w, "means": cm, "sds": cs}}


def joint_contrasts(dataset, result, config=None):
    cfg = config or {}
    definitions = cfg.get("contrasts", [])
    location = result.get("methods", {}).get("native_output_dir") or result.get("receipt", {}).get("config", {}).get("native_output_dir")
    if not location: return {"status": "needs_inputs", "reason": "该运行没有保存原生多性状 mash 协方差；边际后验不能构造联合差异。", "inputs_required": ["native SIMPLE/EM fitted priors and measurement covariance", "explicit condition contrast and comparable units"], "rows": [], "formula_ids": ["B01"]}
    models,files = native_model_files(result,location)
    if not all(p.is_file() for p in files): return {"status": "needs_inputs", "reason": "当前模型的原生拟合文件不完整。", "inputs_required": [str(p) for p in files], "rows": [], "formula_ids": ["B01"]}
    if not definitions: return {"status": "needs_contrast_definition", "reason": "请明确条件、系数、效应单位和方向。未自动把不同量纲的表型相减。", "inputs_required": ["joint_contrasts.contrasts: id, coefficients, unit, traits_commensurate=true, quantity='raw' or 'favorable'"], "example": {"id": "condition_A_minus_B", "coefficients": {"condition_A": 1, "condition_B": -1}, "unit": "same disease score", "traits_commensurate": True, "quantity": "raw", "delta": 0}, "rows": [], "formula_ids": ["B01"]}
    if not isinstance(definitions, list): raise ValueError("joint_contrasts.contrasts must be a list")
    if any(not isinstance(d, dict) for d in definitions): raise ValueError("Each contrast definition must be an object")
    ids = [str(d.get("id", "")) for d in definitions]
    if any(not s.strip() for s in ids) or len(set(ids)) != len(ids): raise ValueError("Each contrast requires a unique nonempty id")
    bypattern = defaultdict(dict)
    for r in result.get("pattern_rows", []):
        if r.get("status") == "OK" and _finite(r.get("beta")) and _finite(r.get("se")) and r["se"] > 0: bypattern[r["pattern"]][r["trait"]] = r
    rows, excluded, sources = [], [], []
    for model, path in zip(models, files):
        content = path.read_bytes(); fit = json.loads(content)
        specific=effect_correlations_from_fit(fit)
        traits = fit["traits"] if isinstance(fit["traits"], list) else [fit["traits"]]
        defs = []
        for d in definitions:
            coef = d.get("coefficients", {})
            if not isinstance(coef, dict) or not coef or set(coef) - set(traits): raise ValueError(f"Contrast {d['id']} must name existing native traits")
            if not d.get("traits_commensurate") or not str(d.get("unit", "")).strip(): raise ValueError(f"Contrast {d['id']} requires explicit comparable units")
            if d.get("quantity") not in ("raw", "favorable"): raise ValueError(f"Contrast {d['id']} quantity must be raw or favorable")
            coeff = np.array([float(coef.get(t, 0)) for t in traits])
            if not np.isfinite(coeff).all() or not np.any(coeff): raise ValueError(f"Contrast {d['id']} has invalid/zero coefficients")
            defs.append((d, coeff))
        sources.append({"model": model, "path": str(path.resolve()), "sha256": hashlib.sha256(content).hexdigest(), "traits": traits, "alpha": fit.get("alpha", 0), "prior_components": len(np.atleast_1d(fit["weights"])),"measurement_correlation_layout":"effect_specific" if specific is not None else "common"})
        for pattern, rr in sorted(bypattern.items()):
            b = np.array([rr[t]["beta"] if t in rr else np.nan for t in traits]); s = np.array([rr[t]["se"] if t in rr else np.nan for t in traits])
            joint = None
            for d, basecoef in defs:
                target = np.flatnonzero(basecoef)
                missing = [traits[i] for i in target if traits[i] not in rr]
                if missing:
                    if model == models[0]: excluded.append({"pattern": pattern, "contrast_id": d["id"], "missing_conditions": missing, "reason": "差异所需条件缺少可估效应；未用0或未观测条件的先验预测替代。"})
                    continue
                coef = basecoef.copy()
                if d["quantity"] == "favorable":
                    for i in target:
                        direction = rr[traits[i]].get("favorable_direction")
                        if direction not in ("lower", "higher"): raise ValueError("Favorable contrast requires explicit directions")
                        coef[i] *= -1 if direction == "lower" else 1
                if joint is None: joint = recover_joint_posterior(fit, b, s,effect_id=pattern,effect_correlations=specific)
                summary = contrast_summary(joint, coef, float(d.get("delta", 0)), float(d.get("credible_mass", cfg.get("credible_mass", .9))))
                indexes = np.flatnonzero(basecoef)
                direction_signs = np.array([(-1 if rr[traits[i]]["favorable_direction"] == "lower" else 1) if d["quantity"] == "favorable" else 1 for i in indexes])
                means = joint["mean"][indexes] * direction_signs
                cov = joint["covariance"][np.ix_(indexes, indexes)] * np.outer(direction_signs, direction_signs)
                item = {"pattern": pattern, "members": next(iter(rr.values())).get("members", []), "model": model, "contrast_id": d["id"], "label": d.get("label", d["id"]), "coefficients": dict(zip(traits, basecoef)), "coefficients_on_raw_scale": dict(zip(traits, coef)), "quantity": d["quantity"], "unit": d["unit"], **summary,
                        "conditions": [traits[i] for i in indexes], "joint_condition_mean": means, "joint_condition_covariance": cov, "observed_conditions": [traits[i] for i in joint["observed_indexes"]], "scope": "Covariance-aware fitted-prior association contrast; not independent validation or causal interaction"}
                if len(indexes) == 2:
                    item["pair_covariance"] = float(cov[0, 1]); item["marginal_sd_a"] = math.sqrt(max(0., cov[0, 0])); item["marginal_sd_b"] = math.sqrt(max(0., cov[1, 1]))
                rows.append(item)
    return {"status": "complete" if rows else "no_estimable_contrasts", "rows": rows, "excluded": excluded, "source_receipts": sources, "formula_ids": ["B01"], "interpretation": "差异的概率和区间来自同一候选、同一实际模型的联合混合后验；各模型分别报告。两条件均有证据不等于两条件存在差异。", "scope": "Plug-in empirical-Bayes prior; full within- and between-mixture covariance retained; original ranks unchanged", "references": REFERENCES[:2]}


def _projection_information(x, D, P):
    # pinvh permits diagnostic group indicators already explained by C; the
    # resulting projection is onto the actual span, without duplicate columns.
    gram = D.T @ P @ D
    pinv = linalg.pinvh((gram + gram.T) / 2)
    Q = P - P @ D @ pinv @ D.T @ P
    q = float(x @ ((Q + Q.T) / 2) @ x)
    tol = 1e-8 * max(1., float(x @ P @ x))
    if q < -tol: raise ArithmeticError("Residual information unexpectedly negative")
    return max(0., q), int(np.linalg.matrix_rank(D))


def subgroup_support(dataset, result, config=None):
    X, Y = np.asarray(dataset["X"], float), np.asarray(dataset["Y"], float)
    n = len(X); traits = dataset["trait_names"]
    groups = dataset.get("groups")
    if groups is None or len(groups) != n: return {"status": "needs_inputs", "reason": "需要逐材料亚群标签；缺失标签不从基因型或表型推断。", "inputs_required": ["subgroup labels aligned to sample_ids"], "summary": [], "rows": [], "formula_ids": ["B02"]}
    label = np.array([str(v).strip() if v is not None and str(v).strip() else "UNLABELLED" for v in groups])
    labels = sorted(set(label) - {"UNLABELLED"})
    if len(labels) < 2: return {"status": "needs_inputs", "reason": "至少需要两个已命名亚群进行背景支持比较。", "summary": [], "rows": [], "formula_ids": ["B02"]}
    D, _ = _design(dataset.get("C", dataset.get("covariates")), n)
    K, _ = _kinship(dataset.get("K", dataset.get("kinship")), n)
    nulls = {(r["trait"], r["mask_sha256"]): r for r in result.get("null_models", [])}
    mainrows = {(r["pattern"], r["trait"]): r for r in result.get("pattern_rows", [])}
    summary, rows, contexts = [], [], {}
    for pat in result.get("patterns", []):
        x = X[:, pat["representative_index"]]
        for ti, trait in enumerate(traits):
            observed = np.isfinite(x) & np.isfinite(Y[:, ti]); carrying = observed & (x > 0)
            maskhash = hashlib.sha256(observed.tobytes()).hexdigest()
            null = nulls.get((trait, maskhash)); source = mainrows.get((pat["pattern"], trait), {})
            P = None; replay = None; info = extra = None; reason = ""
            if null is None: reason = "缺少此观测掩码的主模型协方差记录；只显示材料支持。"
            else:
                try:
                    cachekey = (trait, maskhash)
                    if cachekey not in contexts:
                        cached = _covariance_context(Y[observed, ti], D[observed], K[np.ix_(observed, observed)] if K is not None else None, fixed_h2=null.get("h2_null"))
                        cached["V_fixed"] = linalg.inv(cached["P"])
                        cached["group_precisions"] = {}
                        contexts[cachekey] = cached
                    ctx = contexts[cachekey]
                    P = ctx["P"]
                    info, rank = _projection_information(x[observed], D[observed], P)
                    if _finite(source.get("information")):
                        replay = abs(info - source["information"])
                        if replay > 1e-6 * max(1., info): raise ArithmeticError("Saved main information does not replay")
                    groupd = np.column_stack([D[observed]] + [(label[observed] == g).astype(float) for g in labels])
                    extra, grouprank = _projection_information(x[observed], groupd, P)
                except (ValueError, np.linalg.LinAlgError) as e: reason = str(e)
            overlaps, carrier_groups, counts = [], [], []
            for g in labels + (["UNLABELLED"] if "UNLABELLED" in label else []):
                mask = observed & (label == g); xx = x[mask]
                cc, nc = int(np.sum(xx > 0)), int(np.sum(xx == 0))
                if g != "UNLABELLED": counts.append(cc)
                both = cc > 0 and nc > 0
                if both and g != "UNLABELLED": overlaps.append(g)
                if cc and g != "UNLABELLED": carrier_groups.append(g)
                groupinfo = None; groupreason = ""
                if P is not None and len(xx):
                    # Subset the fixed covariance shape V, then invert. A
                    # precision submatrix would condition on omitted samples.
                    V = ctx["V_fixed"]; local = np.flatnonzero(label[observed] == g)
                    if len(local):
                        if g not in ctx["group_precisions"]: ctx["group_precisions"][g] = linalg.inv(V[np.ix_(local, local)])
                        Pg = ctx["group_precisions"][g]
                        groupinfo, rankg = _projection_information(xx, D[mask], Pg)
                        if len(local) <= rankg: groupreason = "亚群样本数不足以留下协变量调整后的自由度。"
                rows.append({"pattern": pat["pattern"], "trait": trait, "group": g, "members": pat["members"], "observed_n": len(xx), "carrier_n": cc, "noncarrier_n": nc, "observed_dosage_levels": np.unique(xx), "within_group_carrier_noncarrier_overlap": both, "within_group_fixed_covariance_information": groupinfo, "information_note": groupreason or reason, "scope": "Observed support and fixed-covariance genotype identifiability; no subgroup effect was fitted"})
            total = sum(counts)
            summary.append({"pattern": pat["pattern"], "trait": trait, "members": pat["members"], "observed_n": int(observed.sum()), "carrier_n": int(carrying.sum()), "noncarrier_n": int(np.sum(observed & (x == 0))), "labelled_carrier_n": total, "unlabelled_carrier_n": int(np.sum(carrying & (label == "UNLABELLED"))), "carrier_group_n": len(carrier_groups), "carrier_groups": carrier_groups, "overlap_group_n": len(overlaps), "overlap_groups": overlaps, "largest_group_carrier_fraction": max(counts) / total if total else None, "main_adjusted_information": info, "after_additional_subgroup_adjustment_information": extra, "information_retention_after_group_adjustment": extra / info if info and extra is not None else None, "information_replay_absolute_error": replay, "identifiability": "not_identifiable_after_subgroup_adjustment" if info is not None and extra is not None and extra <= 1e-10 * max(1., info) else "has_residual_genotype_information" if extra is not None else "information_unavailable", "information_note": reason, "scope": "Additional group adjustment is a support diagnostic, not a causal test or an independent replicate"})
    return {"status": "complete", "summary": summary, "rows": rows, "groups": labels, "formula_ids": ["B02"], "interpretation": "先查看各亚群是否同时包含携带和非携带材料，再检查追加亚群调整后仍有多少基因型信息。材料集中或信息归零限制效应归因；未自动估计亚群特异效应。", "covariance_scope": "Saved null h2 is fixed; subset covariance is inverted for within-group diagnostics; subgroup indicators use their actual column span", "references": REFERENCES[2:]}


_EMPTY = {"", "na", "n/a", "none", "null", "unknown", "unannotated", ".", "nan"}


def _text(x):
    v = str(x).strip() if x is not None else ""
    return "" if v.lower() in _EMPTY else v


def annotation_discrimination(dataset, result, config=None):
    source = dataset.get("annotations", []) or []
    if isinstance(source, dict): source = [{"hap_id": h, **(v if isinstance(v, dict) else {"reference_label": v})} for h, v in source.items()]
    mapped = defaultdict(list)
    for a in source:
        if not isinstance(a, dict): raise ValueError("Annotation records must be objects")
        h = _text(a.get("hap_id", a.get("hap", a.get("Hap"))))
        mapped[h].append(a)
    patterns = {h: p for p in result.get("patterns", []) for h in p["members"]}
    rows = []
    for h in dataset["hap_names"]:
        pp = patterns.get(h, {"pattern": None, "members": [h]}); ann = mapped.get(h, [])
        fields = {k: sorted({_text(a.get(k, a.get("og", a.get("OG"))) if k == "og_id" else a.get(k)) for a in ann} - {""}) for k in ("gene_id", "og_id", "reference_label", "reference_version", "reference_source")}
        conflict = [k for k, vs in fields.items() if len(vs) > 1]
        if not ann: status = "missing_uploaded_annotation"
        elif conflict: status = "conflicting_uploaded_annotation"
        elif fields["gene_id"] and fields["reference_source"] and fields["reference_version"]: status = "exact_id_mapping_with_declared_reference"
        elif fields["gene_id"]: status = "gene_id_without_complete_reference_provenance"
        elif fields["og_id"]: status = "orthogroup_mapping_only"
        elif fields["reference_label"]: status = "label_only_no_exact_gene_mapping"
        else: status = "unresolved_uploaded_annotation"
        rows.append({"hap": h, "pattern": pp["pattern"], "members": pp["members"], "annotation_record_n": len(ann), "status": status, **fields, "conflicting_fields": conflict, "attribution": "shared_carrier_members_not_separately_identifiable" if len(pp["members"]) > 1 else "single_uploaded_Hap_in_carrier_pattern", "claim_allowed": "在声明的参考中存在此ID映射" if status == "exact_id_mapping_with_declared_reference" else "仅描述上传的映射信息或输入缺口", "claim_not_established": ["novel_gene_or_locus", "causal_gene", "mechanism", "experimentally_validated_resistance"], "external_mapping_performed": False})
    extras = [{"hap": h or None, "record_n": len(records), "reason": "annotation_id_not_in_uploaded_hap_names"} for h, records in mapped.items() if h not in set(dataset["hap_names"])]
    counts = defaultdict(int)
    for r in rows: counts[r["status"]] += 1
    return {"status": "complete" if source else "needs_inputs", "reason": "" if source else "未上传参考注释；参考缺失不代表新基因或新位点。", "rows": rows, "summary": [{"annotation_status": k, "hap_n": v} for k, v in sorted(counts.items())], "unmatched_records": extras, "formula_ids": ["B03"], "inputs_required": ["hap_id", "gene_id or og_id", "reference_source", "reference_version"], "interpretation": "区分精确ID映射、OG关系、标签与缺失参考。共同携带的成员仍共享同一关联证据；参考注释只能支持映射陈述。", "references": [{"title": "The Rice Annotation Project Database (RAP-DB): 2008 update", "url": "https://doi.org/10.1093/nar/gkm978", "use": "Reference annotation identity/provenance; this module makes no live mapping request"}]}


def run_biology_extensions(dataset, result, config=None):
    """Return an independent {schema,modules,methods,receipt}; never mutate inputs.

    Select with config['biology_modules']; nested per-module settings are read
    from config[module_id]. Root can merge the returned modules into a saved
    exploration and serve biological_questions.json through its own API.
    """
    start = time.time(); cfg = dict(config or {})
    selected = cfg.get("biology_modules", list(MODULE_IDS))
    if not isinstance(selected, (list, tuple)) or set(selected) - set(MODULE_IDS): raise ValueError("Unknown biology module selection")
    before = hashlib.sha256(json.dumps(_plain(result), sort_keys=True, ensure_ascii=False, allow_nan=False).encode()).hexdigest()
    functions = {"joint_contrasts": joint_contrasts, "subgroup_support": subgroup_support, "annotation_discrimination": annotation_discrimination}
    outputs = {name: functions[name](dataset, result, cfg.get(name, {})) for name in selected}
    after = hashlib.sha256(json.dumps(_plain(result), sort_keys=True, ensure_ascii=False, allow_nan=False).encode()).hexdigest()
    if before != after: raise AssertionError("Biological extension changed the source result")
    return _plain({"schema": "ORYVIA_BIOLOGY_EXTENSIONS_V1", "modules": outputs, "methods": {"primary_results_changed": False, "joint_contrast": "exact_native_fitted_multivariate_Gaussian_mixture_linear_transform", "support": "observed_group_support_and_fixed_null_covariance_projection_information", "annotation": "uploaded_exact_identifier_and_provenance_audit_no_external_mapping", "independent_validation": False}, "receipt": {"seconds": time.time() - start, "source_run_id": result.get("run_id"), "source_result_sha256": before, "selected_modules": selected, "original_result_unchanged": True, "config": cfg}})
