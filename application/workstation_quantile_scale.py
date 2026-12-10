"""Select a positive phenotype scale on calibration clusters using raw-unit quantile loss.

The anchor is one prespecified two-level covariate. Each population has its
own pair of quantile profiles. This predictive criterion is inspired by SIQReg,
but does not estimate the published covariance-weighted SIQReg statistic.
"""
import hashlib
import math

import numpy as np

LEVELS = np.array([.25, .50, .75])
POWERS = (1., .75, .50, .25, 0.)


def candidate_powers(grid):
    if grid == 'compressive':
        return POWERS
    if grid == 'bidirectional':
        return POWERS + (1.25, 1.5, 1.75, 2.)
    raise ValueError("Use compressive or bidirectional for the fitted power grid.")


def group_quantiles(y, groups):
    """Equal total weight per cluster, linear interpolation between midrank positions."""
    _, inv, n = np.unique(groups, return_inverse=True, return_counts=True)
    order = np.argsort(y, kind='stable')
    w = 1. / n[inv[order]]
    values, starts = np.unique(y[order], return_index=True)
    mass = np.add.reduceat(w, starts)
    grid = (np.cumsum(mass) - mass / 2.) / math.fsum(mass)
    return np.interp(LEVELS, grid, values)


def transformed_quantiles(q, reference, power):
    z = np.log(q) - reference
    return z if power == 0 else np.expm1(power*z)/power


def inverse(q, reference, power):
    if not np.isfinite(q).all():
        return np.full_like(q,np.nan)
    if power == 0:
        return np.exp(q+reference)
    # The closure of the positive response domain contains zero. Project an
    # extrapolated quantile below the boundary to zero on all power scales.
    support = 1.+power*q > 0
    value = np.zeros(q.shape)
    value[support] = np.exp(np.log1p(power*q[support])/power+reference)
    return value


def select(y, population, cluster, anchor, power_grid='compressive'):
    powers = candidate_powers(power_grid)
    if np.any(y <= 0):
        raise ValueError("Positive calibration phenotypes are required for the quantile scale comparison.")
    levels = np.unique(anchor)
    if len(levels) != 2:
        raise ValueError("The calibration anchor must have two observed numeric levels.")
    groups = sorted(set(cluster),key=lambda g:hashlib.sha256(g.encode('utf8')).digest())
    fold = {g:j % 5 for j,g in enumerate(groups)}
    folds = np.array([fold[g] for g in cluster])
    pops = np.unique(population)
    report = dict(criterion='held-out original-unit quartile pinball loss; equal weight per calibration cluster',
                  anchor_levels=levels.tolist(),quantiles=LEVELS.tolist(),calibration_groups=len(groups),
                  group_folds=5,minimum_training_clusters_per_cell=8,minimum_heldout_clusters_per_cell=1,
                  population_strata=pops.tolist(),raw_tie_preference=True,
                  power_grid=power_grid,candidate_powers=list(powers))
    # A common positive unit makes the displayed score dimensionless and
    # preserves its ordering. Fitted quantiles and their reference use training only.
    loss_unit = float(np.max(y))
    report['loss_reference_unit'] = loss_unit
    losses = {a:np.zeros(len(y)) for a in powers}
    for f in range(5):
        test=folds==f
        train=~test
        if not train.any() or not test.any():
            return 1.,dict(report,decision='retain_raw_insufficient_calibration')
        ref=float(np.mean(np.log(y[train])))
        for pop in pops:
            fits=[]; masks=[]
            for arm in levels:
                member=(population==pop)&(anchor==arm)
                mask=train&member; target=test&member
                if len(np.unique(cluster[mask]))<8 or not target.any():
                    return 1.,dict(report,decision='retain_raw_insufficient_calibration')
                fits.append(group_quantiles(y[mask],cluster[mask]))
                masks.append(target)
            for power in powers:
                with np.errstate(over='ignore',under='ignore',invalid='ignore',divide='ignore'):
                    q=transformed_quantiles(np.asarray(fits),ref,power)
                    if not np.isfinite(q).all():
                        for mask in masks: losses[power][mask]=np.inf
                        continue
                    profile=np.mean(q,axis=0)
                    shift=np.mean(q[1]-q[0])/2.
                    for arm, mask in enumerate(masks):
                        pred=inverse(profile+(2*arm-1)*shift,ref,power)
                        if not np.isfinite(pred).all():
                            losses[power][mask]=np.inf
                            continue
                        error=y[mask,None]/loss_unit-pred/loss_unit
                        losses[power][mask]=np.mean(np.maximum(LEVELS*error,(LEVELS-1)*error),axis=1)
    groups, inv, n=np.unique(cluster,return_inverse=True,return_counts=True)
    mean_losses={a:np.bincount(inv,weights=v)/n for a,v in losses.items() if np.isfinite(v).all()}
    if 1. not in mean_losses:
        return 1.,dict(report,decision='retain_raw_numerical_support')
    reference=mean_losses[1.]
    scores=[]; selected=1.; best=0.
    for a in powers:
        if a not in mean_losses:
            scores.append(dict(power=a,admissible=False))
            continue
        current=mean_losses[a]
        delta=reference-current
        gain=float(delta.mean())
        se=float(delta.std(ddof=1)/math.sqrt(len(delta)))
        scores.append(dict(power=a,admissible=True,loss=float(current.mean()),gain_over_raw=gain,
                           cluster_gain_se=se))
        if gain>se and gain>best:
            best=gain;selected=a
    return selected,dict(report,decision='select_power' if selected!=1. else 'retain_raw',
                         selection_rule='minimum loss among candidates improving raw by more than one paired cluster standard error; selection heuristic',
                         scores=scores)

