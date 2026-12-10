"""Global bounded search for the training local-level variance-rate likelihood.
No confidence level is inferred from the numerical gap in log-likelihood.
"""
import heapq
import math
import numpy as np
from scipy.linalg import cholesky, solve_triangular
from numeric_json import finite_scalar


def fit(axis, y, rv, mu, sd, prefix, settings):
    if not isinstance(settings, dict) or set(settings) != {'bounds', 'objective_tolerance', 'max_intervals'}:
        raise ValueError('Specify process_fit.bounds, objective_tolerance (in nats) and max_intervals.')
    bounds = settings['bounds']
    if not isinstance(bounds, list) or len(bounds) != 2:
        raise ValueError('Supply two variance-rate bounds in outcome units squared per axis unit.')
    lo, hi = [finite_scalar(k, 'process variance bound') for k in bounds]
    tol = finite_scalar(settings['objective_tolerance'], 'objective_tolerance')
    budget = settings['max_intervals']
    if not 0 <= lo < hi or tol <= 0 or type(budget) is not int or not 1 <= budget <= 8192:
        raise ValueError('Require 0 <= lower < upper, positive tolerance and an integer search budget of 1–8192.')
    idx = [i for i in range(prefix) if y[i] is not None]
    if not 2 <= len(idx) <= 192:
        raise ValueError('Continuous likelihood needs 2–192 measured training positions; use a fixed rate or grid for longer series.')
    with np.errstate(over='raise', divide='raise', invalid='raise', under='ignore'):
        try:
            t = np.asarray(axis, dtype=float)[idx] - axis[0]
            D = np.minimum.outer(t, t)
            A = (lo * D + sd * sd) + np.diag([rv[i] for i in idx])
            L = cholesky(A, lower=True)
            B = solve_triangular(L, (hi-lo)*D, lower=True)
            B = solve_triangular(L, B.T, lower=True).T
            lam, U = np.linalg.eigh((B+B.T)*.5)
            eps = np.finfo(float).eps
            if lam.min() < -64*eps*len(idx)*max(float(np.max(abs(lam))),1.):
                raise ValueError('Numerically indefinite diffusion covariance; rescale or use the grid likelihood.')
            lam = np.maximum(lam, 0.)
            z = U.T @ solve_triangular(L, np.array([y[i] for i in idx])-mu, lower=True)
            z2 = z*z
        except (FloatingPointError, np.linalg.LinAlgError, OverflowError) as err:
            raise ValueError('The whitened training covariance is not numerically resolvable; rescale units or use the grid likelihood.') from err

    # Compare fits to the *individual* minimum in each spectral direction.
    # Subtracting the loss at q=lo instead can erase many whole nats when a
    # whitened residual is huge. Constants cancel; no cross-coordinate
    # cancellation is required when the new objective is near its minimum.
    star=np.clip(z2-1.,0.,lam); ds=1.+star; kappa=z2/ds
    def loss_at_increment(a):
        a=np.asarray(a)
        with np.errstate(over='ignore',invalid='ignore',divide='ignore'):
            delta=(a-star)/ds
            # log1p(delta) is accurate near the optimum; for tiny denominator
            # ratios delta can round to -1 despite a strictly positive ratio.
            u=np.where(np.abs(delta)<.5,np.log1p(delta),np.log1p(a)-np.log1p(star))
            tiny=np.abs(u)<1.e-3
            # u + exp(-u) - 1 is positive and second order near u=0.
            e=np.expm1(-u)
            stable=u+e
            t=u[tiny]
            stable[tiny]=t*t*(.5+t*(-1./6+t*(1./24+t*(-1./120+t/720))))
            vals=stable+(kappa-1.)*e
        if not np.isfinite(vals).all():
            raise ValueError('Whitened loss has unsupported dynamic range; rescale the training design.')
        return .5*math.fsum(map(float,np.maximum(vals,0.)))

    def value(s):
        return loss_at_increment(lam*s)

    def lower(a,b):
        l=lam*a;h=lam*b
        separable=loss_at_increment(np.clip(star,l,h))
        # A second, coupled bound restores the first-order cancellation near a shared minimum.
        # h''(u) >= -0.5 sum [lambda/(1+u*lambda)]^2. Reparametrize
        # locally to t in [-1,1] so products with the half interval stay scaled.
        m=(a+b)*.5; width=(b-a)*.5
        mid=lam*m; spread=lam*width
        grad=.5*math.fsum(map(float,(spread/(1.+mid))*(1.-z2/(1.+mid))))
        ratios=spread/(1.+l)
        if np.max(ratios) > 1e145: return separable
        remainder=.25*math.fsum(float(w)**2 for w in ratios)
        return max(separable, value(m)-abs(grad)-remainder)

    cache = {0.:value(0.), 1.:value(1.)}
    best = min(cache, key=lambda u:(cache[u],u))
    queue = [(lower(0.,1.),0.,1.)]; visited = 0
    while queue and cache[best]-queue[0][0] > tol and visited < budget:
        lb,a,b = heapq.heappop(queue); m = (a+b)*.5
        if m==a or m==b:
            heapq.heappush(queue,(lb,a,b)); break
        cache[m]=value(m)
        if (cache[m],m)<(cache[best],best): best=m
        for aa,bb in ((a,m),(m,b)):
            bound=lower(aa,bb)
            if bound<cache[best]: heapq.heappush(queue,(bound,aa,bb))
        visited+=1
    gap = max(0.,cache[best]-queue[0][0]) if queue else 0.
    q = lo if best==0 else hi if best==1 else lo+best*(hi-lo)
    return q, dict(bounds=[lo,hi],candidate=q,search_complete=gap<=tol,
                   loss_gap_in_nats=gap,requested_tolerance_nats=tol,
                   interval_splits=visited,training_observed=len(idx),
                   boundary=('lower' if best==0 else 'upper' if best==1 else 'interior'),
                   negative_log_likelihood_relative_to_lower=cache[best]-cache[0.],
                   lower_endpoint_loss_relative_to_candidate=cache[0.]-cache[best],
                   upper_endpoint_loss_relative_to_candidate=cache[1.]-cache[best],
                   largest_whitened_diffusion_eigenvalue=float(lam[-1]),
                   criterion='Known initial prior and independent known measurement variances; numerical bound on a prespecified interval in floating-point arithmetic. Not uncertainty in the parameter, not a test of zero diffusion.')

