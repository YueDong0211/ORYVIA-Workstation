"""Exact terminal counts for independent entities switching between two conserved states."""
import csv
import json
import math
from fractions import Fraction
from pathlib import Path

import numpy as np
from scipy.special import gammaln, logsumexp

REFERENCE = "Gillespie DT (1977). Exact stochastic simulation of coupled chemical reactions. https://doi.org/10.1021/j100540a008"
FORMULAS = {
    "generator": "Q=[[-a,a],[b,-b]], P(t)=exp(tQ). Rows are initial states; columns are final states.",
    "counts": "X(t)=U+V, U~Binomial(x0,P_AA), V~Binomial(N-x0,P_BA), conditionally independent.",
    "variance": "Var[X(t)|rates]=x0 P_AA P_AB+(N-x0) P_BA P_BB; Cov[X(t),N-X(t)]=-Var[X(t)].",
    "mixture": "Var[X(t)]=sum_k w_k {Var_k[X(t)]+(E_k[X(t)]-E[X(t)])^2}.",
    "prediction": "log p(x)=logsumexp_k(log w_k+logsumexp_u[log Bin_A(u)+log Bin_B(x-u)])."
}


def number(value, label):
    if isinstance(value, bool) or not isinstance(value, (float, int)):
        raise ValueError(label + " must be a finite nonnegative number")
    try:
        v = float(value)
    except OverflowError as exc:
        raise ValueError(label + " exceeds numeric range") from exc
    if not math.isfinite(v) or v < 0:
        raise ValueError(label + " must be a finite nonnegative number")
    return v


def count(value, label):
    if isinstance(value, bool) or not isinstance(value, int) or not 0 <= value <= 2**53-1:
        raise ValueError(label + " must be an exactly representable nonnegative integer")
    return value


def matrix(a, b, t):
    return tuple(math.exp(lp) for lp in log_matrix(a, b, t))


def log_matrix(a, b, t):
    if not t or not (a or b):
        return (0., -math.inf, -math.inf, 0.)
    scale = max(a, b)
    total_scaled = 1. + min(a, b) / scale
    log_scale = math.log(scale)
    log_total_scaled = math.log1p(min(a, b) / scale)
    log_h = math.fsum((math.log(t), log_scale, log_total_scaled))
    h = (t * scale) * total_scaled
    if log_h < -36.:
        log_move = log_h
    elif h <= math.log(2.):
        log_move = math.log(-math.expm1(-h))
    else:
        log_move = math.log1p(-math.exp(-h))

    def log_share(rate):
        if not rate:
            return -math.inf
        if rate == scale:
            return -log_total_scaled
        return (math.log(rate) - log_scale) - log_total_scaled

    log_ab = log_share(a) + log_move
    log_ba = log_share(b) + log_move

    def row(log_switch, log_reverse):
        log_stay = float(np.logaddexp(-h, log_reverse))
        # The two entries sum to one. Derive the larger entry from the smaller
        # one to retain a tiny but representable departure from certainty.
        if log_switch < -math.log(2.):
            return math.log1p(-math.exp(log_switch)), log_switch
        return log_stay, math.log1p(-math.exp(log_stay))

    aa, ab = row(log_ab, log_ba)
    bb, ba = row(log_ba, log_ab)
    return aa, ab, ba, bb


def log_binomial_mass(k, n, yes, no):
    if yes == -math.inf:
        return np.where(k == 0, n*no if n else 0., -np.inf)
    if no == -math.inf:
        return np.where(k == n, n*yes if n else 0., -np.inf)

    def repeated_log(times, lp, complement):
        if lp < -np.finfo(float).tiny:
            return times * lp
        # Individual log(1-p) may round to zero while n * log(1-p) is measurable.
        with np.errstate(divide='ignore'):
            return -np.exp(np.log(times.astype(float)) + complement)

    return (gammaln(n+1.) - gammaln(k+1.) - gammaln(n-k+1.)
            + repeated_log(k, yes, no) + repeated_log(n-k, no, yes))


def endpoint_mass(x, n, target, transition_logs):
    lo, hi = max(0, target-(n-x)), min(x, target)
    u = np.arange(lo, hi+1, dtype=np.int64)
    aa, ab, ba, bb = transition_logs
    terms = log_binomial_mass(u, x, aa, ab) + log_binomial_mass(target-u, n-x, ba, bb)
    if terms.size == 1:
        return min(0., float(terms[0]))
    mode = int(np.argmax(terms))
    peak = float(terms[mode])
    if peak == -math.inf:
        return -math.inf
    terms[mode] = -math.inf
    return min(0., peak + math.log1p(float(np.exp(terms - peak).sum())))


def scaled_probability(n, log_p):
    if n == 0 or log_p == -math.inf:
        return 0.
    if log_p < math.log(np.finfo(float).tiny):
        return math.exp(math.log(n) + log_p)
    return n * math.exp(log_p)


def net_change(x, n, a, b, forward_flow, reverse_flow, logs):
    difference = reverse_flow - forward_flow
    largest = max(forward_flow, reverse_flow)
    if largest == 0 or abs(difference) > math.sqrt(np.finfo(float).eps) * largest:
        return difference
    if a == b and x == n-x:
        return 0.
    # Near equilibrium, both directional flows can agree to binary64
    # precision while their exact difference has a definite signed value.
    fa, fb = Fraction(a), Fraction(b)
    equilibrium_offset = ((n-x)*fb - x*fa) / (fa+fb)
    log_move = min(0., float(np.logaddexp(logs[1], logs[2])))
    delta = float(equilibrium_offset)
    return math.copysign(scaled_probability(abs(delta), log_move), delta)


def weighted_sum(items):
    """Keep rare weighted contributions through the summation, including their signs."""
    normal = []
    rare = []
    for w, lw, value in items:
        if not value:
            continue
        product = w * value
        if abs(product) >= np.finfo(float).tiny and w >= np.finfo(float).tiny:
            normal.append(product)
        else:
            rare.append((lw + math.log(abs(value)), value))
    if rare:
        anchor = max(log_abs for log_abs, _ in rare)
        signed = math.fsum(math.copysign(math.exp(log_abs-anchor), value) for log_abs, value in rare)
        if signed:
            normal.append(math.copysign(math.exp(anchor + math.log(abs(signed))), signed))
    return math.fsum(normal)


def predictive_log_mass(scenarios):
    if not scenarios:
        return None
    raw = float(logsumexp([lw + lp for _,lw,lp in scenarios]))
    if raw < -math.log(2.):
        return raw
    # Average failure probabilities when the observed count is almost certain.
    miss = weighted_sum((w, lw, -math.expm1(lp)) for w,lw,lp in scenarios)
    return math.log1p(-miss)


def example():
    return {"time_unit": "day", "mechanism_source": "Synthetic closed two-state process",
            "rate_scenarios": [{"forward": .16, "reverse": .07, "weight": 1}],
            "observations": [{"id": "holdout-1", "total": 40, "initial_a": 30, "elapsed": 3, "observed_a": 24},
                             {"id": "holdout-2", "total": 32, "initial_a": 9, "elapsed": 1.5}]}


def analyze(config, dest):
    if not isinstance(config, dict):
        raise ValueError("Expected a mechanism object")
    for field in ("time_unit", "mechanism_source"):
        if not isinstance(config.get(field), str) or not config[field].strip():
            raise ValueError("Supply " + field)
    scenarios = config.get("rate_scenarios")
    obs = config.get("observations")
    if not isinstance(scenarios, list) or not 1 <= len(scenarios) <= 256:
        raise ValueError("Supply 1 to 256 externally calibrated rate scenarios")
    if not isinstance(obs, list) or not 1 <= len(obs) <= 10000:
        raise ValueError("Supply 1 to 10000 named observation intervals")
    if len(obs)*len(scenarios) > 250000:
        raise ValueError("Split the prediction into batches with at most 250000 scenario–interval pairs")
    rates = []
    for r in scenarios:
        if not isinstance(r, dict):
            raise ValueError("Each rate scenario must be an object")
        rates.append(tuple(number(r.get(k), k) for k in ("forward","reverse","weight")))
    weight_scale = max(r[2] for r in rates)
    if not weight_scale:
        raise ValueError("At least one rate scenario must have positive weight")
    log_scale = math.log(weight_scale)
    log_total = math.log(math.fsum(w/weight_scale for _,_,w in rates))
    rates = [(a,b,(w/weight_scale)/math.exp(log_total),(math.log(w)-log_scale)-log_total)
             for a,b,w in rates if w > 0]
    rows, ids = [], set()
    budget = 0
    for obs_row in obs:
        if not isinstance(obs_row, dict):
            raise ValueError("Each observation interval must be an object")
        identity = obs_row.get("id")
        if not isinstance(identity,str) or not identity.strip() or identity.strip() in ids:
            raise ValueError("Each observation interval needs a distinct ID")
        ids.add(identity.strip())
        n = count(obs_row.get("total"), "total")
        x = count(obs_row.get("initial_a"), "initial_a")
        t = number(obs_row.get("elapsed"), "elapsed")
        y = obs_row.get("observed_a")
        if y is not None:
            y = count(y, "observed_a")
        if x > n or (y is not None and y > n):
            raise ValueError("Observed and initial counts must be within [0,total]")
        if y is not None:
            if n > 100000:
                raise ValueError("Exact endpoint scoring supports totals up to 100000 per interval; omit observed_a for moment-only prediction")
            budget += (min(x,y) - max(0,y-(n-x)) + 1)*len(rates)
            if budget > 10000000:
                raise ValueError("Split endpoint scoring into separate batches")
        estimates, log_parts = [], []
        reachable = False
        for a,b,w,log_w in rates:
            logs = log_matrix(a, b, t)
            aa, ab, ba, bb = (math.exp(v) for v in logs)
            a_stay = scaled_probability(x, logs[0])
            a_switch = scaled_probability(x, logs[1])
            b_switch = scaled_probability(n-x, logs[2])
            b_stay = scaled_probability(n-x, logs[3])
            # Multiply the rare probability by the population first. The other
            # factor in p*(1-p) is then at least 1/2.
            a_variance = a_stay*ab if aa < ab else a_switch*aa
            b_variance = b_switch*bb if ba < bb else b_stay*ba
            estimates.append((w, log_w, a_stay+b_switch, a_switch+b_stay,
                              net_change(x, n, a, b, a_switch, b_switch, logs), a_variance+b_variance))
            if y is not None:
                reachable |= y == x or (t > 0 and ((y < x and a > 0) or (y > x and b > 0)))
                log_parts.append((w, log_w, endpoint_mass(x,n,y,logs)))
        mean = weighted_sum((w,lw,ma) for w,lw,ma,_,_,_ in estimates)
        mean_b = weighted_sum((w,lw,mb) for w,lw,_,mb,_,_ in estimates)
        shift = weighted_sum((w,lw,change) for w,lw,_,_,change,_ in estimates)
        process = weighted_sum((w,lw,v) for w,lw,_,_,_,v in estimates)
        # A, -B and X(t)-X(0) give the same centered contrast. Use the
        # coordinates closest to zero before taking the difference.
        def difference(ma, mb, change):
            _, delta = min(((max(abs(ma), abs(mean)), ma-mean),
                            (max(abs(mb), abs(mean_b)), mean_b-mb),
                            (max(abs(change), abs(shift)), change-shift)), key=lambda part: part[0])
            return delta
        uncertainty = weighted_sum((w,lw,difference(ma,mb,change)**2)
                                   for w,lw,ma,mb,change,_ in estimates)
        if abs(shift) < min(mean,mean_b):
            mean,mean_b = x+shift,(n-x)-shift
        elif mean <= mean_b:
            mean_b = n-mean
        else:
            mean = n-mean_b
        residual = None if y is None else difference(y,n-y,y-x)
        log_p = predictive_log_mass(log_parts)
        rows.append(dict(interval_id=identity.strip(), elapsed=t, mean_a=mean, mean_b=mean_b,
                         process_variance=process, rate_variance=uncertainty,
                         predictive_variance=process+uncertainty, covariance_ab=-(process+uncertainty),
                         observed_a=y, residual_a=residual,
                         log_predictive_probability=log_p if log_p is not None and math.isfinite(log_p) else None,
                         endpoint_status="unobserved" if y is None else (("below_log_range" if reachable else "zero_model_mass") if log_p == -math.inf else "scored")))
    report = {"rows": rows, "formulas": FORMULAS, "time_unit": config["time_unit"], "references": [REFERENCE],
              "mechanism_source": config["mechanism_source"], "calibration": "Supplied rates per unit time and fixed scenario weights",
              "scope": "Closed two-state first-order independent transitions, known initial counts, exact endpoint measurements. Scores are per interval."}
    directory = Path(dest)
    directory.mkdir(parents=True, exist_ok=True)
    with (directory/"count_predictions.tsv").open("w", encoding="utf8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]), delimiter="\t", lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)
    (directory/"count_model.json").write_text(json.dumps(report,ensure_ascii=False,allow_nan=False,indent=2),encoding="utf8")
    return report
