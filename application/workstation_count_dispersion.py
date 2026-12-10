"""Count rates and genotype-dependent excess dispersion with joint sandwich inference."""
import math

import numpy as np
from scipy import stats
from scipy.optimize import linprog


def _poisson(y, exposure, design):
    """Poisson quasi-score with a known log-exposure offset and Newton descent."""
    n, p = design.shape
    if n <= p or np.linalg.matrix_rank(design) != p:
        return None, "rank_deficient_or_saturated_mean"
    pos = y > 0
    if not np.any(pos):
        return None, "all_counts_zero"
    if np.any(~pos) and np.linalg.matrix_rank(design[pos]) < p:
        # No finite maximum if a direction leaves all positive observations unchanged
        # while reducing one or more zero means without increasing another.
        zeros = design[~pos]
        constraints = np.vstack((zeros, zeros.sum(axis=0)))
        bounds = np.r_[np.zeros(len(zeros)), -1.]
        lp = linprog(np.zeros(p), A_eq=design[pos], b_eq=np.zeros(pos.sum()),
                     A_ub=constraints, b_ub=bounds, bounds=(None, None), method="highs")
        if lp.success:
            return None, "separation_or_all_zero_cell"
        if lp.status != 2:
            return None, "mean_existence_not_resolved"
    offset = np.log(exposure)
    # A positive starting value may aid optimization; zeros remain observations throughout the fit.
    beta = np.linalg.lstsq(design, np.log(y + .5) - offset, rcond=None)[0]
    for _ in range(100):
        eta = offset + design @ beta
        if np.any(np.abs(eta)>700):
            return None, "mean_numerical_range"
        mu = np.exp(eta)
        residual = y-mu
        atol = 32*np.finfo(float).eps * np.maximum(abs(y),mu)
        residual[np.abs(residual)<=atol] = 0.
        scores = design * residual[:,None]
        bread = design.T @ (design * mu[:,None])
        if np.linalg.matrix_rank(bread) != p:
            return None, "unidentified_mean_information"
        delta = np.linalg.solve(bread, scores.sum(axis=0))
        step_eta = design @ delta
        if np.max(abs(step_eta)) <= 1e-9:
            return (beta, mu, scores, bread), "estimated"
        decrease = float(np.sum(scores,axis=0) @ delta)
        step = 1.
        for _ in range(55):
            change = step * step_eta
            if np.max(abs(change))<700 and np.max(abs(eta+change))<700:
                diff = float(np.sum(mu*np.expm1(change)-y*change))
                tol = np.finfo(float).eps*max(1., float(np.sum(mu)+np.sum(y))) * 16.
                if diff <= -1e-4*step*decrease+tol:
                    break
            step *= .5
        else:
            return None, "mean_line_search_failed"
        beta += step*delta
    return None, "mean_did_not_converge"


def _wald(coef, bread, scores, cols, labels, indep_min, residual_df):
    groups, index = np.unique(labels, return_inverse=True)
    n, p = scores.shape
    g = len(groups)
    if g < indep_min or g <= len(cols)+1 or residual_df < 2:
        return None, "insufficient_independent_units"
    cluster_scores = np.zeros((g,p))
    np.add.at(cluster_scores,index,scores)
    selector = np.eye(p)[cols]
    left = np.linalg.solve(bread.T, selector.T).T
    influence = left @ cluster_scores.T
    covariance = influence @ influence.T * (g/(g-1))
    target = coef[cols]
    if not np.isfinite(covariance).all() or np.linalg.matrix_rank(covariance) != len(cols):
        return None, "unestimable_contrast_covariance"
    statistic = float(target @ np.linalg.solve(covariance,target) / len(cols))
    if statistic < 0 or not math.isfinite(statistic):
        return None, "invalid_contrast_information"
    df = min(g-1,residual_df)
    return (float(stats.f.sf(statistic,len(cols),df)),statistic,int(df)), "tested"


def fit_count(y, exposure, X, Z, clusters, contrasts, min_clusters=8):
    """Input X fits cell-specific means, Z tests shared genotype effects, contrasts indexes Z columns.

    E[y]=mu=exposure*exp(X beta). The auxiliary a=((y-mu)^2-y)/mu^2 has mean
    (Var[y]-mu)/mu^2 under a correct mean. A free linear projection on Z allows
    negative excess dispersion. For mean effects, we separately fit log(mu/exposure)
    on Z. Sandwich SEs allow overdispersion and repeated observations within clusters.
    """
    supplied_y = np.asarray(y)
    if supplied_y.dtype.kind not in "iuf":
        raise ValueError("Count outcomes must be nonnegative integers.")
    supplied_e = np.asarray(exposure)
    if supplied_e.dtype.kind not in "iuf":
        raise ValueError("Exposure must be positive numeric effort.")
    y = np.asarray(y,dtype=float); e=np.asarray(exposure,dtype=float)
    X=np.asarray(X,dtype=float); Z=np.asarray(Z,dtype=float); c=np.asarray(clusters)
    idx=np.asarray(contrasts)
    if y.ndim!=1 or e.shape!=y.shape or c.shape!=y.shape or X.ndim!=2 or Z.ndim!=2 or X.shape[0]!=len(y) or Z.shape[0]!=len(y) or min(X.shape[1],Z.shape[1])<1:
        raise ValueError("Count, exposure, clusters and design matrices must share the observation axis.")
    if not (np.isfinite(y).all() and np.isfinite(e).all() and np.isfinite(X).all() and np.isfinite(Z).all()):
        raise ValueError("Count-model inputs must be finite after alignment.")
    if np.any(y<0) or np.any(y!=np.floor(y)) or np.any(y>2**53-1) or np.any(e<=0):
        raise ValueError("Counts must be nonnegative exact integers; exposure must be strictly positive.")
    if idx.ndim!=1 or idx.size==0 or idx.dtype.kind not in "iu" or np.any(idx<0) or np.any(idx>=Z.shape[1]) or len(np.unique(idx))!=len(idx):
        raise ValueError("Use distinct integer contrast column indices in the Z design.")
    if type(min_clusters) is not int or min_clusters<3:
        raise ValueError("min_clusters must be an integer of at least 3.")
    if c.dtype.kind in "fc" and not np.isfinite(c).all() or any(v is None or str(v).strip()=="" for v in c):
        raise ValueError("Clusters must have complete labels.")
    out = dict(status="not_estimable",mean_status="not_estimable",dispersion_status="not_estimable",
               variance_p=None,variance_F=None,denominator_df=None,common_mean_p=None,common_mean_F=None,
               mean_denominator_df=None,fitted_mean=None,auxiliary=None,fitted_dispersion=None,
               independent_units=len(np.unique(c)),dispersion_coefficients=None,common_mean_coefficients=None)
    if len(y)<2 or not np.any(y):
        out.update(status="all_counts_zero_or_no_data",mean_status="all_counts_zero_or_no_data",dispersion_status="all_counts_zero_or_no_data")
        return out
    try:
        with np.errstate(over="raise",invalid="raise",divide="raise"):
            shared, issue = _poisson(y,e,Z)
            out["mean_status"] = issue
            if shared is not None:
                coeff, _, sc, bread=shared
                out["common_mean_coefficients"]=coeff.tolist()
                test, issue=_wald(coeff,bread,sc,idx,c,min_clusters,len(y)-Z.shape[1])
                out["mean_status"]=issue
                if test is not None:
                    out["common_mean_p"],out["common_mean_F"],out["mean_denominator_df"]=test
            rich, issue = (shared,out["mean_status"] if shared is None else "estimated") if X.shape==Z.shape and np.array_equal(X,Z) else _poisson(y,e,X)
            if rich is None or np.linalg.matrix_rank(Z)<Z.shape[1] or len(y)<=Z.shape[1]:
                reason=issue if rich is None else "rank_deficient_or_saturated_dispersion"
                out.update(status=reason,dispersion_status=reason);return out
            beta,mu,sm,bm=rich
            ratio=y/mu
            factorial=np.zeros(len(y))
            two=y>=2
            factorial[two]=ratio[two]*((y[two]-1)/mu[two])
            a=factorial-2*ratio+1
            ap=-2*factorial+2*ratio
            gamma=np.linalg.lstsq(Z,a,rcond=None)[0]
            fitted=Z@gamma
            residual=a-fitted
            # The auxiliary involves cancellation of terms of order 1, even at a=0.
            roundoff = 64*np.finfo(float).eps*(1+np.abs(factorial)+2*np.abs(ratio)+np.abs(fitted))
            residual[np.abs(residual)<=roundoff] = 0.
            sd=Z*residual[:,None]
            # A = -sum_i d U_i / d(beta,gamma), with da/d(ln mu) included.
            px=X.shape[1];pz=Z.shape[1]
            A=np.block([[bm,np.zeros((px,pz))],[-Z.T@(X*ap[:,None]),Z.T@Z]])
            scores=np.column_stack((sm,sd))
            test,issue=_wald(np.r_[beta,gamma],A,scores,px+idx,c,min_clusters,len(y)-max(px,pz))
            out.update(status="tested" if test is not None else issue,dispersion_status=issue,
                       fitted_mean=mu,auxiliary=a,fitted_dispersion=fitted,dispersion_coefficients=gamma.tolist())
            if test is not None:out["variance_p"],out["variance_F"],out["denominator_df"]=test
    except (FloatingPointError,np.linalg.LinAlgError,OverflowError):
        out.update(status="unresolved_numeric_information",dispersion_status="unresolved_numeric_information")
    return out
