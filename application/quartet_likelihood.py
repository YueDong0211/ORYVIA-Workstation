"""JC69 quartet likelihood with numerical routines shared with GenoEffects."""
from itertools import product

import numpy as np
from scipy.special import logsumexp

SPLITS = ((0, 1, 2, 3), (0, 2, 1, 3), (1, 2, 0, 3))


def branch_prior(lengths, weights):
    grid = np.asarray(lengths, dtype=float)
    if not np.isfinite(grid).all() or np.any(grid <= 0) or len(set(grid)) != len(grid):
        raise ValueError("Branch-length grid values must be finite, positive and distinct.")
    w = np.ones(len(grid)) if weights is None else np.asarray(weights, dtype=float)
    if w.size != grid.size or not np.isfinite(w).all() or np.any(w <= 0):
        raise ValueError("Provide one finite positive prior mass per branch-length grid value.")
    return grid, np.log(w) - logsumexp(np.log(w))


def jc69_pattern_classes(patterns, counts):
    """Collect patterns with identical equality partitions among the four leaves."""
    # Each entry becomes the position of its first equal base. Under equal base frequencies
    # and equal exchangeabilities, renaming the four states changes no site likelihood.
    first_equal = (patterns[:, :, None] == patterns[:, None, :]).argmax(axis=2)
    representatives, groups = np.unique(first_equal, axis=0, return_inverse=True)
    merged = np.zeros(len(representatives), dtype=counts.dtype)
    np.add.at(merged, groups.reshape(-1), counts)
    return representatives, merged


def integrated_evidence(patterns, counts, grid, log_weights, *, return_class_count=False):
    patterns, counts = jc69_pattern_classes(patterns, counts)
    # Off-diagonal JC69 transition is (1-exp(-4t/3))/4; expm1 retains short-edge precision.
    # Keep off-diagonals in log form when a positive short length is subnormal.
    logp = []
    for t in grid:
        if t < np.finfo(float).tiny:
            off = float(np.log(t) - np.log(3))
            diag = 0.0
        else:
            off_probability = -.25 * np.expm1(-(4 / 3) * float(t))
            off = float(np.log(off_probability))
            diag = float(np.log1p(-3 * off_probability))
        mat = np.full((4, 4), off)
        np.fill_diagonal(mat, diag)
        logp.append(mat)
    pm = np.exp(logp)
    use_log = 5 * min(l.min() for l in logp) - np.log(4) < np.log(np.finfo(float).tiny)
    indices = range(len(grid))
    logs = []
    for a, b, c, d in SPLITS:
        def sides(i, j):
            return [(log_weights[u] + log_weights[v],
                     logp[u][patterns[:, i]] + logp[v][patterns[:, j]] if use_log else
                     pm[u][patterns[:, i]] * pm[v][patterns[:, j]]) for u, v in product(indices, repeat=2)]
        left = sides(a, b)
        right = sides(c, d)
        total = -np.inf
        for wab, x in left:
            for t in indices:
                z = (logsumexp(x[:, :, None] + logp[t], axis=1) - np.log(4) if use_log
                     else (x @ pm[t]) * .25)
                for wcd, y in right:
                    log_site = logsumexp(z + y, axis=1) if use_log else np.log((z * y).sum(axis=1))
                    total = np.logaddexp(total, log_site @ counts + wab + log_weights[t] + wcd)
        logs.append(float(total))
    evidence = np.asarray(logs)
    return (evidence, len(patterns)) if return_class_count else evidence


def rooted_candidates(names, outgroup=None):
    """Three unrooted splits, with equal prior mass assigned to the supported root edges of each."""
    if len(names) != 4 or len(set(names)) != 4 or (outgroup is not None and outgroup not in names):
        raise ValueError("Use four distinct leaf IDs and an optional outgroup among them.")
    candidates = []
    for index, (i,j,k,l) in enumerate(SPLITS):
        a,b,c,d = (names[t] for t in (i,j,k,l))
        left,right = sorted((tuple(sorted((a,b))),tuple(sorted((c,d)))))
        split_id = "split=" + ",".join(left) + "|" + ",".join(right)
        if outgroup is None:
            candidates.append(dict(split_index=index, rooted_topology=f"(({a},{b}),({c},{d}));",
                                   topology_id=split_id+";root=internal", root_edge="internal", prior_weight=1/15))
        for tip,same_side,sister1,sister2 in ((a,b,c,d),(b,a,c,d),(c,d,a,b),(d,c,a,b)):
            if outgroup is not None and tip != outgroup:
                continue
            sisters = ",".join(sorted((sister1,sister2)))
            candidates.append(dict(split_index=index,rooted_topology=f"((({sister1},{sister2}),{same_side}),{tip});",
                                  topology_id=f"root={tip};sisters={sisters};remaining={same_side}",
                                  root_edge="leaf:"+tip,prior_weight=1/3 if outgroup is not None else 1/15))
    return candidates
