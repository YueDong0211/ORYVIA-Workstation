"""Deterministic small-matrix enclosure of Gaussian model weights on a common axis."""
from decimal import Context, Decimal, ROUND_CEILING, ROUND_FLOOR, ROUND_HALF_EVEN
from fractions import Fraction
from math import lcm, prod
import re

MODE = "fixed_covariance_certificate"
ZERO, ONE = Fraction(0), Fraction(1)
DIGITS = 54
DECIMAL_TOKEN = re.compile(r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE]([+-]?[0-9]{1,3}))?\Z")
RATIO_TOKEN = re.compile(r"[+-]?[0-9]+/[0-9]+\Z")


def number(value, name):
    if type(value) is int and value.bit_length() <= 200:
        return Fraction(value)
    if not isinstance(value, str) or len(value) > 60:
        raise ValueError(f"{name}: use an integer or a quoted exact decimal or fraction")
    match = DECIMAL_TOKEN.fullmatch(value)
    if match and abs(int(match.group(1) or 0)) <= 50:
        result = Fraction(Decimal(value))
    elif RATIO_TOKEN.fullmatch(value) and int(value.split("/")[1]) > 0:
        result = Fraction(value)
    else:
        raise ValueError(f"{name}: unsupported exact token or exponent (limit ±50)")
    if max(result.numerator.bit_length(), result.denominator.bit_length()) > 240:
        raise ValueError(f"{name}: exact token exceeds the supported precision")
    return result


def decimal_bound(x, direction):
    context = Context(prec=DIGITS, rounding=direction)
    return context.divide(Decimal(x.numerator), Decimal(x.denominator))


def log_bounds(x):
    if x == 1:
        return ZERO, ZERO
    context = Context(prec=DIGITS, rounding=ROUND_HALF_EVEN)
    floor = decimal_bound(x, ROUND_FLOOR)
    ceiling = decimal_bound(x, ROUND_CEILING)
    # ln(1) is exactly zero. Do not materialize a million-digit subnormal
    # denominator when a nontrivial determinant rounds across this endpoint.
    low = Decimal(0) if floor == 1 else context.next_minus(context.ln(floor))
    high = Decimal(0) if ceiling == 1 else context.next_plus(context.ln(ceiling))
    return Fraction(low), Fraction(high)


def exp_bounds(x):
    # Only shifted nonpositive log weights enter. Refuse enormous decimal exponents;
    # e^3 > 10 proves this absolute interval even where binary64 would give zero.
    if x > 0:
        raise ArithmeticError("Unexpected positive shifted upper log weight")
    if x == 0:
        return ONE, ONE
    if x < -3 * DIGITS:
        return ZERO, Fraction(1, 10**DIGITS)
    context = Context(prec=DIGITS, rounding=ROUND_HALF_EVEN)
    low = context.next_minus(context.exp(decimal_bound(x, ROUND_FLOOR)))
    high = context.next_plus(context.exp(decimal_bound(x, ROUND_CEILING)))
    return max(ZERO, Fraction(low)), min(ONE, Fraction(high))


def display(bounds):
    return [str(decimal_bound(bounds[0], ROUND_FLOOR)), str(decimal_bound(bounds[1], ROUND_CEILING))]


def labels(items, name):
    if (not isinstance(items, list) or not items or
            any(not isinstance(key, str) or not key.strip() or key.strip() != key for key in items)
            or len(set(items)) != len(items)):
        raise ValueError(f"{name} must contain distinct, nonempty, unpadded IDs")
    return items


def fixed_gaussian(matrix, observation):
    """Symmetric exact Schur elimination returns det(S), y' S^-1 y."""
    n = len(observation)
    working = [row[:] for row in matrix]
    residual = observation[:]
    determinant, quadratic = ONE, ZERO
    for k in range(n):
        pivot = working[k][k]
        if pivot <= 0:
            raise ValueError("Candidate covariance is not strictly positive definite on the declared axes")
        determinant *= pivot
        quadratic += residual[k] ** 2 / pivot
        for i in range(k+1,n):
            multiplier = working[i][k] / pivot
            residual[i] -= multiplier * residual[k]
            for j in range(i,n):
                working[j][i] -= multiplier * working[j][k]
                working[i][j] = working[j][i]
    return determinant, quadratic


def spectral_bounds(matrix, determinant):
    n = len(matrix)
    radii = [sum(abs(v) for j,v in enumerate(row) if j != i) for i,row in enumerate(matrix)]
    upper = max(row[i] + radii[i] for i,row in enumerate(matrix))
    lower = max(min(row[i] - radii[i] for i,row in enumerate(matrix)), determinant / upper**(n-1))
    return lower, upper


def series_bounds(matrix, lower, upper, degree):
    n = len(matrix)
    center = (upper + lower) / 2
    rho = (upper - lower) / (upper + lower)
    log_center = log_bounds(center)
    if not rho:
        return (n*log_center[0],n*log_center[1]), ZERO
    z = [[(ONE if i==j else ZERO) - val/center for j,val in enumerate(row)] for i,row in enumerate(matrix)]
    power = z
    terms = ZERO
    for k in range(1,degree+1):
        terms += sum(power[i][i] for i in range(n))/k
        if k < degree:
            power = [[sum(power[i][h]*z[h][j] for h in range(n)) for j in range(n)] for i in range(n)]
    remainder = n * rho**(degree+1)/((degree+1)*(1-rho))
    return (n*log_center[0]-terms-remainder, n*log_center[1]-terms+remainder), remainder


def exact_inputs(payload, config):
    if not isinstance(payload,dict) or set(payload) != {"axis_ids","coordinate_system","observation","candidates"}:
        raise ValueError("Supply axis_ids, coordinate_system, observation and fixed candidates")
    if not isinstance(config,dict) or config.get("mode") != MODE or set(config)-{"mode","algorithm","degree","absolute_logdet_tolerance"}:
        raise ValueError("Unexpected certificate configuration")
    ids = labels(payload["axis_ids"],"axis_ids")
    n = len(ids)
    if n > 12 or payload["coordinate_system"] != "common_dimensionless":
        raise ValueError("Supply at most 12 coordinates in the same prespecified dimensionless basis")
    observation = payload["observation"]
    if not isinstance(observation,list) or len(observation) != n:
        raise ValueError("Observation does not match axis_ids")
    y = [number(x,"observation") for x in observation]
    models = payload["candidates"]
    if not isinstance(models,list) or not 1 <= len(models) <= 8:
        raise ValueError("Supply one to eight fixed zero-mean Gaussian candidates")
    ids_used, parsed = [], []
    for item in models:
        if not isinstance(item,dict) or set(item) != {"id","axis_ids","prior","covariance"} or item["axis_ids"] != ids:
            raise ValueError("Every candidate requires id, prior, covariance and the identical ordered axis_ids")
        ids_used.append(item["id"])
        prior = number(item["prior"],"prior")
        rows = item["covariance"]
        if prior < 0 or not isinstance(rows,list) or len(rows)!=n or any(not isinstance(row,list) or len(row)!=n for row in rows):
            raise ValueError("Candidate prior must be nonnegative and matrix must be square on the observation axis")
        matrix = [[number(x,"covariance") for x in row] for row in rows]
        if any(matrix[i][j]!=matrix[j][i] for i in range(n) for j in range(i)):
            raise ValueError("Covariance must be exactly symmetric")
        common = lcm(*(x.denominator for row in matrix for x in row))
        if common.bit_length() > 512:
            raise ValueError("Common matrix denominator exceeds the bounded exact-arithmetic domain")
        parsed.append((item["id"],prior,matrix))
    labels(ids_used,"candidate IDs")
    if sum(p for _,p,_ in parsed) != 1:
        raise ValueError("Fixed candidate priors must sum exactly to one")
    algorithm = config.get("algorithm","exact_ldl")
    degree = config.get("degree",6)
    if algorithm not in ("exact_ldl","deterministic_spectral_series") or type(degree) is not int or not 0<=degree<=12:
        raise ValueError("Choose exact_ldl or deterministic_spectral_series; degree must be an integer in [0,12]")
    if algorithm=="exact_ldl" and "degree" in config:
        raise ValueError("degree only applies to deterministic_spectral_series")
    tolerance = number(config.get("absolute_logdet_tolerance","1e-8"),"absolute_logdet_tolerance")
    if tolerance <= 0:
        raise ValueError("Absolute logdet tolerance must be positive")
    return y,parsed,algorithm,degree,tolerance


def run(payload, config):
    y,models,algorithm,degree,tolerance = exact_inputs(payload,config)
    scores, data = [], []
    for name,prior,matrix in models:
        determinant,quadratic = fixed_gaussian(matrix,y)
        lower,upper = spectral_bounds(matrix,determinant)
        exact = log_bounds(determinant)
        if algorithm == "deterministic_spectral_series":
            bounds,remainder = series_bounds(matrix,lower,upper,degree)
        else:
            bounds,remainder = exact,ZERO
        if bounds[1] < exact[0] or exact[1] < bounds[0]:
            raise ArithmeticError("Inconsistent exact LDL and spectrum-series enclosures")
        if prior:
            log_prior=log_bounds(prior)
            scores.append((log_prior[0]-(bounds[1]+quadratic)/2,log_prior[1]-(bounds[0]+quadratic)/2))
        else:
            scores.append(None)
        reported = display(bounds)
        published_half_width = (Fraction(reported[1]) - Fraction(reported[0]))/2
        data.append({"candidate_id":name,"spectral_bounds":display((lower,upper)),
                     "logdet_interval":reported,"exact_ldl_reference_logdet":display(exact),
                     "trace_truncation_bound":str(decimal_bound(remainder,ROUND_CEILING)),
                     "quadratic_interval":display((quadratic,quadratic)),
                     "logdet_half_width_within_tolerance":published_half_width<=tolerance,
                     "log_unnormalized_weight_interval":display(scores[-1]) if prior else None})
    shift = max(score[1] for score in scores if score is not None)
    masses = [(exp_bounds(score[0]-shift)[0], exp_bounds(score[1]-shift)[1])
              if score is not None else (ZERO,ZERO) for score in scores]
    total_low = sum(m[0] for m in masses)
    total_high = sum(m[1] for m in masses)
    log_total_high = log_bounds(total_high)[1]
    log_total_low = log_bounds(total_low)[0] if total_low else None
    for i,(lo,hi) in enumerate(masses):
        other_lo=sum(m[0] for j,m in enumerate(masses) if i!=j)
        other_hi=sum(m[1] for j,m in enumerate(masses) if i!=j)
        if scores[i] is None:
            weights=ZERO,ZERO
        elif not other_hi:
            weights=ONE,ONE
        else:
            weights=lo/(lo+other_hi),hi/(hi+other_lo)
        data[i]["posterior_weight_interval"]=display(weights)
        # Log probabilities retain information below the absolute mass cutoff.
        if scores[i] is None:
            log_probability = None
        elif not other_hi:
            log_probability = (ZERO, ZERO)
        else:
            low = scores[i][0] - shift - log_total_high
            high = ZERO if log_total_low is None else min(ZERO, scores[i][1] - shift - log_total_low)
            log_probability = (low, high)
        data[i]["log_posterior_weight_interval"] = display(log_probability) if log_probability is not None else None
    summary={"mode":MODE,"algorithm":algorithm,"candidate_count":len(models),"coordinate_count":len(y),
             "degree":degree if algorithm=="deterministic_spectral_series" else None,
             "absolute_logdet_tolerance":display((tolerance,tolerance)),
             "all_logdet_tolerances_met":all(row["logdet_half_width_within_tolerance"] for row in data),
             "numerical_failure_probability":0,"decimal_significant_digits":DIGITS,
             "scope":"Deterministic enclosure for these explicit fixed zero-mean Gaussian covariance models on a common dimensionless axis. Priors and observed input are held fixed."}
    return {"execution_status":"complete" if summary["all_logdet_tolerances_met"] else "partial",
            "summary":summary,"tables":{"candidate_certificates":data}}


def example():
    ids=["score_A","score_B"]
    return {"payload":{"axis_ids":ids,"coordinate_system":"common_dimensionless","observation":["1/3","-2/7"],
                        "candidates":[{"id":"reference","axis_ids":ids,"prior":"2/3","covariance":[[1,0],[0,1]]},
                                      {"id":"correlated","axis_ids":ids,"prior":"1/3","covariance":[[1,"1/4"],["1/4",1]]}]},
            "config":{"mode":MODE}}
