"""Gaussian member effects with an orthogroup-induced prior and an integrated intercept."""
import math

import numpy as np
from scipy.special import logsumexp

from numeric_json import finite_scalar

MODE = "orthogroup_member_covariance"
REF = "https://pmc.ncbi.nlm.nih.gov/articles/PMC1931556/"
FORMULA = ("orthogroup_prior_refit", MODE,
           r"K=v_gAA^\mathsf{T}+v_m I,\quad V=\sigma^2 I+XKX^\mathsf{T}",
           "Covariance induced among total member effects by independent group and member deviations.",
           "A is the member-by-orthogroup incidence or fixed loading matrix; X contains member dosages. Group and member variances are v_g and v_m; residual SD is sigma.",
           "Dosage counts and loadings are dimensionless; K and V use squared phenotype units.",
           "Gaussian independent residuals with declared common SD; one flat intercept; fixed loadings and prespecified candidate variances. A member contrast needs support in the centered genotype design.",
           [REF], "workstation_member_effects.py:run")


QR_FORMULA=("orthogroup_prior_refit","member_centered_qr",
           r"S_{ab}=S_a+S_b+\frac{n_a n_b}{n_a+n_b}(m_b-m_a)(m_b-m_a)^\mathsf{T},\quad S=R^\mathsf{T}R",
           "Merge the centered sums of cross-products of independent rows through an upper triangular QR factor.",
           "S is centered scatter for [dosages, phenotype]; m is the block mean; n is a block size. R represents the merged cross-products.",
           "Each element of S has the product of the two corresponding column units.",
           "Fully observed rows with a common design and intercept; the converter hashes the source. The factor preserves the Gaussian sufficient statistics, not individual diagnostics.",
           ["https://doi.org/10.1080/00031305.1983.10483115"],"examples/prepare_member_cells.py:centered_qr")


def labels(seq, name):
    if (not isinstance(seq, list) or not seq or
            any(not isinstance(v, str) or not v.strip() or v.strip() != v for v in seq) or len(set(seq)) != len(seq)):
        raise ValueError(f"{name} requires unique, nonempty text labels")
    return seq


def vector(seq, length, name):
    if not isinstance(seq, list) or len(seq) != length:
        raise ValueError(f"{name} must match the declared axis")
    return [finite_scalar(x, name) for x in seq]


def positive(value, name, allow_zero=False):
    result = finite_scalar(value, name)
    if result < 0 or (not allow_zero and result == 0):
        raise ValueError(f"Invalid {name}")
    return result


def parse(data, config):
    if set(config) != {"mode"} or config["mode"] != MODE:
        raise ValueError("Specify the orthogroup member covariance mode")
    required = {"members", "orthogroups", "loadings", "residual_sd", "candidates", "source", "phenotype_unit"}
    if not required <= data.keys() or set(data) - required - {"contrasts","cells","centered_factor"} or ("cells" in data)==("centered_factor" in data):
        raise ValueError("Supply declared axes, loadings, cells, noise, variance candidates, source and units")
    for key in ("phenotype_unit", "source"):
        if not isinstance(data[key], str) or not data[key].strip():
            raise ValueError("Supply "+key)
    members = labels(data["members"], "members")
    groups = labels(data["orthogroups"], "orthogroups")
    if len(members) + len(groups) > 256 or len(data["loadings"]) != len(members):
        raise ValueError("Check the loading dimensions (at most 256 member and group parameters)")
    a = np.array([vector(row, len(groups), "loadings") for row in data["loadings"]])
    if "centered_factor" in data:
        cm = data["centered_factor"]
        if not isinstance(cm,dict) or set(cm)!={"members","n","factor","source_sha256"} or cm["members"]!=members:
            raise ValueError("Centered factor needs the same ordered members, count, rows and source digest")
        if type(cm["n"]) is not int or not 2<=cm["n"]<=2**53:
            raise ValueError("Invalid source count in centered factor")
        import re
        if not isinstance(cm["source_sha256"],str) or not re.fullmatch("[0-9a-f]{64}",cm["source_sha256"]):
            raise ValueError("Invalid source digest")
        rows=cm["factor"]
        if not isinstance(rows,list) or not 1<=len(rows)<=min(cm["n"],len(members)+1):
            raise ValueError("Unexpected number of centered QR factor rows")
        factor=np.asarray([vector(row,len(members)+1,"factor row") for row in rows])
        if np.any(np.tril(factor,k=-1)!=0):
            raise ValueError("Expected upper trapezoidal centered factor ordered [members, phenotype]")
        return_shape=(factor[:,:-1],[cm["n"]],factor[:,-1],[])
    else:
        cells = data["cells"]
        if not isinstance(cells, list) or not 1 <= len(cells) <= 8192:
            raise ValueError("Supply between 1 and 8192 design cells or individual rows")
        x, n, means, within = [], [], [], []
        labels([row["id"] for row in cells], "cell IDs")
        for row in cells:
            if set(row) != {"id", "dosage", "n", "mean", "within_ss"} or type(row["n"]) != int or not 1 <= row["n"] <= 2**53:
                raise ValueError("Each cell needs its exact positive count, dosage row, mean and within-cell sum of squares")
            n.append(row["n"])
            x.append(vector(row["dosage"], len(members), "dosage"))
            means.append(finite_scalar(row["mean"], "mean"))
            within.append(positive(row["within_ss"], "within_ss", True))
            if n[-1] == 1 and within[-1] != 0:
                raise ValueError("A singleton has zero within-cell sum of squares")
        if sum(n) > 2**53 or sum(n) < 2:
            raise ValueError("Use between 2 and 2^53 observations")
        return_shape=np.array(x),n,np.array(means),within
    candidates = data["candidates"]
    if not isinstance(candidates, list) or not 1 <= len(candidates) <= 32:
        raise ValueError("Supply one to 32 prior variance candidates")
    labels([c["id"] for c in candidates], "candidate IDs")
    for c in candidates:
        if set(c) != {"id", "group_variance", "member_variance", "prior_weight"}:
            raise ValueError("Invalid variance candidate")
    return members, groups, a, *return_shape, candidates


def run(data, config):
    members, groups, a, x, n, y, within, candidates = parse(data, config)
    sigma=positive(data["residual_sd"], "residual_sd")
    # Center differences from the first row to avoid losing small changes on large offsets.
    if "centered_factor" in data:
        design, outcome = x/sigma, y/sigma
    else:
        root_n = np.sqrt(n)
        weights = np.asarray(n) / sum(n)
        dx, dy = x-x[0], y-y[0]
        design = (dx-weights@dx)*root_n[:, None]/sigma
        outcome = (dy-weights@dy)*root_n/sigma
    contrasts = data.get("contrasts", [])
    if not isinstance(contrasts, list) or len(contrasts)>256:
        raise ValueError("Supply at most 256 member contrasts")
    if contrasts:
        labels([c["id"] for c in contrasts], "contrast IDs")
    targets = [(v, np.eye(len(members))[j]) for j,v in enumerate(members)]
    for c in contrasts:
        if set(c) != {"id","weights"} or c["id"] in members:
            raise ValueError("Contrasts require distinct labels and explicit ordered member weights")
        targets.append((c["id"], np.asarray(vector(c["weights"],len(members),"contrast weights"))))
    if not all(np.isfinite(v).all() for v in (design,outcome)):
        raise ValueError("Rescale the phenotype or design in the declared units")
    # Remove the common orthogonal outcome component before comparing log evidences.
    left, singular, right = np.linalg.svd(design,full_matrices=False)
    rank_tol = max(design.shape)*np.finfo(float).eps*(singular[0] if len(singular) else 0)
    rank = int(np.count_nonzero(singular > rank_tol))
    w = singular[:,None]*right
    y_score = left.T@outcome
    common = outcome-left@y_score
    common_ss = math.fsum(float(z)**2 for z in common) + (math.fsum(within)/sigma)/sigma
    total_map = np.stack([c for _,c in targets])
    design_part = (total_map @ right[:rank].T) @ right[:rank]
    alias = np.linalg.norm(total_map-design_part,axis=1)/np.maximum(np.linalg.norm(total_map,axis=1),np.finfo(float).tiny)
    log_prior = np.log([positive(c["prior_weight"],"prior_weight") for c in candidates])
    log_prior -= logsumexp(log_prior)
    rows, scores, means, variances = [], [], [], []
    for c, lp in zip(candidates,log_prior):
        group_sd=math.sqrt(positive(c["group_variance"],"group_variance",True))
        member_sd=math.sqrt(positive(c["member_variance"],"member_variance",True))
        factor=np.column_stack((a*group_sd,np.eye(len(members))*member_sd))
        u, d, vt=np.linalg.svd(w@factor,full_matrices=False)
        denom=np.hypot(1.,d)
        coordinates=u.T@y_score
        post_latent=vt.T@((d/denom)*(coordinates/denom))
        off=y_score-u@coordinates
        quad=float(off@off+(coordinates/denom)@(coordinates/denom))
        logdet=float(2*np.log(denom).sum())
        scores.append(lp-.5*(quad+logdet))
        # Report group and member deviations and their total. Only total-effect
        # contrasts have model-free genotype-design estimability diagnostics.
        target_map=np.vstack((total_map@factor,np.column_stack((np.eye(len(groups))*group_sd,np.zeros((len(groups),len(members))))),
                              np.column_stack((np.zeros((len(members),len(groups))),np.eye(len(members))*member_sd))))
        onto=target_map@vt.T
        orthogonal=target_map-onto@vt
        means.append(target_map@post_latent)
        variances.append(np.sum(orthogonal**2,axis=1)+np.sum((onto/denom)**2,axis=1))
        rows.append({"candidate":c["id"],"logdet_relative_to_noise":logdet,"quadratic_whitened":quad+common_ss,
                     "group_variance":group_sd**2,"member_variance":member_sd**2})
    shifted=np.array(scores)-max(scores)
    logp=shifted-logsumexp(shifted)
    if not np.isfinite(logp).all():raise ValueError("Candidate log weights exceed numerical precision")
    posterior=np.exp(logp)
    for j,row in enumerate(rows):
        row.update(posterior_weight=float(posterior[j]),log_posterior_weight=float(logp[j]),prior_weight=float(np.exp(log_prior[j])))
    means=np.stack(means); center=posterior@means
    variance=posterior@(np.stack(variances)+(means-center)**2)
    entries=[("total_member" if k<len(members) else "contrast",v,float(alias[k])) for k,(v,_) in enumerate(targets)]
    entries.extend(("latent_group",v,None) for v in groups)
    entries.extend(("member_deviation",v,None) for v in members)
    effects=[]
    for j,(kind,name,residual) in enumerate(entries):
        effects.append({"term":name,"kind":kind,"posterior_mean":float(center[j]),"posterior_sd":math.sqrt(variance[j]),
                       "design_estimable": None if residual is None else bool(residual<=64*np.finfo(float).eps*max(design.shape)),
                       "relative_null_space_component":residual})
    return {"execution_status":"complete","summary":{"mode":MODE,"observations":sum(n),"cells":len(n) if "cells" in data else None,"input_representation":"design_cells" if "cells" in data else "centered_qr","members":len(members),
            "orthogroups":len(groups),"design_rank":rank,"rank_tolerance":float(rank_tol),"phenotype_unit":data["phenotype_unit"],
            "source":data["source"],"scope":"Predeclared Gaussian priors and independent homoskedastic residuals with supplied SD. Latent decomposition is conditional on the loading and variance model. Relative evidence integrates the same flat intercept."},
            "tables":{"variance_candidates":rows,"member_effects":effects}}
