"""Conditional intervals for a recorded polyhedral selection event and Gaussian data.

Lee, Sun, Sun & Taylor (2016), doi:10.1214/15-AOS1371. Workstation only.
The effect and variance are fixed by the specified contrast and covariance.
"""
import math
import re
from fractions import Fraction

import numpy as np
from scipy.optimize import brentq
from scipy.special import erfcx, ndtri

SOURCE = 'https://doi.org/10.1214/15-AOS1371'
ROOT2 = math.sqrt(2.)
LOG_HALF_NORMAL = .5 * math.log(math.pi / 2.)
EPS = np.finfo(float).eps
NODES, WEIGHTS = np.polynomial.legendre.leggauss(12)
NODES = (NODES + 1.) / 2.
WEIGHTS = WEIGHTS / 2.


def rational(value):
    if type(value) in (int, float):
        if type(value) is float and not math.isfinite(value):
            raise ValueError('Use finite observations, covariance and coefficients.')
        out = Fraction(value)
    elif isinstance(value, str) and len(value) <= 256:
        if not re.fullmatch(r'[+-]?(?:\d+/\d+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)',value):
            raise ValueError('Use decimal numbers, scientific notation or integer fractions.')
        exponent=re.search(r'[eE]([+-]?\d+)$',value)
        if exponent and abs(int(exponent[1]))>500:
            raise ValueError('Scientific input exponents must be within ±500 for this interval.')
        try:
            out = Fraction(value)
        except (ValueError, ZeroDivisionError):
            raise ValueError('Invalid numeric ratio.') from None
    else:
        raise ValueError('Missing or nonnumeric entry in the selection design.')
    if out.numerator.bit_length()>2048 or out.denominator.bit_length()>2048:
        raise ValueError('Numeric input exceeds the exact event arithmetic range.')
    return out


def label(value):
    if not isinstance(value,str) or not value.strip() or value!=value.strip() or len(value)>320:
        raise ValueError('Supply nonempty IDs, units and design sources without surrounding whitespace.')
    return value


def exact_dot(a,b):
    return sum((x*y for x,y in zip(a,b)),Fraction(0))


def known_positive_covariance(cov):
    """Exact LDL pivots. A negative pivot can never become positive by rounding."""
    n=len(cov)
    if any(cov[i][j]!=cov[j][i] for i in range(n) for j in range(i)):
        raise ValueError('The supplied known covariance must be symmetric.')
    lower=[[Fraction(0) for _ in range(i)] for i in range(n)]
    pivots=[]
    for i in range(n):
        for j in range(i):
            total=sum((lower[i][k]*lower[j][k]*pivots[k] for k in range(j)),Fraction(0))
            lower[i][j]=(cov[i][j]-total)/pivots[j]
        pivot=cov[i][i]-sum((x*x*v for x,v in zip(lower[i],pivots)),Fraction(0))
        if pivot<=0:raise ValueError('The known observation covariance must be positive definite.')
        if any(max(q.numerator.bit_length(),q.denominator.bit_length())>16384 for q in [pivot,*lower[i]]):
            raise ValueError('This covariance exceeds the exact positive-definiteness arithmetic limit.')
        pivots.append(pivot)


def as_number(x):
    try:
        v = float(x)
    except OverflowError:
        return None
    return v if math.isfinite(v) and (not x or v!=0) else None


def root_number(q):
    """Round sqrt of a positive rational without first rounding its square."""
    k=(q.numerator.bit_length()-q.denominator.bit_length())//2
    scaled=q/Fraction(2)**(2*k)
    try:
        sd = math.ldexp(math.sqrt(float(scaled)), k)
    except OverflowError:
        return None
    return sd if sd>0 and math.isfinite(sd) else None


def decreasing_mass(length,g):
    """Log integral from zero to length of exp(-g*s-s²/2), g >= 0."""
    base=LOG_HALF_NORMAL+math.log(float(erfcx(g/ROOT2)))
    if math.isinf(length):
        return base
    if length<=1 and g*length<=1:
        # No subtraction near the origin, even if length is subnormal.
        v=-(g*length)*NODES-.5*(length*NODES)**2
        return math.log(length)+math.log(float(np.dot(WEIGHTS,np.exp(v))))
    tail=-(g*length)-.5*length*length
    if tail < -50:return base
    ratio=tail+math.log(float(erfcx((g+length)/ROOT2)))-math.log(float(erfcx(g/ROOT2)))
    return base+math.log(-math.expm1(ratio))


def integral_log(tilt,length):
    """Relative-to-observation log integral exp(tilt*s-s²/2) on (0,length)."""
    if tilt<=0:return decreasing_mass(length,-tilt)
    if length<=tilt:
        # Anchor at the right endpoint so the growing integral never overflows.
        return (tilt-.5*length)*length+decreasing_mass(length,tilt-length)
    # Left and right of the Gaussian mode, integrate the centered half masses.
    if length<=1 and tilt<=1:
        v=(tilt*length)*NODES-.5*(length*NODES)**2
        return math.log(length)+math.log(float(np.dot(WEIGHTS,np.exp(v))))
    half=math.erf(tilt/ROOT2)+math.erf((length-tilt)/ROOT2)
    return (.5*tilt)*tilt+LOG_HALF_NORMAL+math.log(half)


def log_odds(theta_offset,below,above):
    """CDF vs survival log odds using standardized distances from the observation."""
    return integral_log(-theta_offset,below)-integral_log(theta_offset,above)


def standardized_ci(below,above,alpha):
    target=math.log1p(-alpha/2)-math.log(alpha/2)
    if math.isinf(below) and math.isinf(above):
        radius = -float(ndtri(alpha / 2))
        return -radius, radius
    def solve(goal):
        def eq(u):return log_odds(u,below,above)-goal
        f0=eq(0.)
        if f0 == 0:
            return 0.0
        direction = 1 if f0 > 0 else -1
        length = above if direction > 0 else below
        step = max(1.0, 1.0 / length)
        while math.isfinite(step):
            q = direction * step
            fq = eq(q)
            if (direction>0 and fq<=0) or (direction<0 and fq>=0):
                interval=sorted([0.,q])
                root=brentq(eq,*interval,xtol=math.ulp(0.),rtol=8*EPS,maxiter=2048)
                if abs(eq(root))>3e-9*max(1.,abs(goal)):
                    raise ArithmeticError('Endpoint does not satisfy the tail equation.')
                return root
            step*=2.
        raise ArithmeticError('No representable endpoint in standardized coordinates.')
    return solve(target),solve(-target)


def event_rows(event,ids):
    if not isinstance(event,dict):raise ValueError('Provide the recorded selection event.')
    if event.get('kind')=='max_abs_signed':
        if set(event)!={'kind','winner','sign'} or event['winner'] not in ids or type(event['sign']) is not int or event['sign'] not in (-1,1):
            raise ValueError('Provide the selected variable and its observed sign.')
        j=ids.index(event['winner']);sign=event['sign'];records=[]
        positive=[Fraction(0)]*len(ids);positive[j]=-sign
        records.append(('winner_sign',positive,Fraction(0)))
        for i in range(len(ids)):
            if i==j:continue
            for op in (1,-1):
                v=positive.copy();v[i]=op
                records.append((f'candidate_{i+1}_{"plus" if op>0 else "minus"}',v,Fraction(0)))
        return records
    if set(event)!={'kind','constraints'} or event['kind']!='polyhedron' or not isinstance(event['constraints'],list) or len(event['constraints'])>512:
        raise ValueError('Use a declared polyhedron with up to 512 rows, or the signed maximum-absolute rule.')
    rows=[];seen=set()
    for rec in event['constraints']:
        if not isinstance(rec,dict) or set(rec)!={'id','weights','upper'}:raise ValueError('Each constraint needs an ID, weights and upper bound.')
        name=label(rec['id'])
        if name in seen:raise ValueError('Repeated constraint ID.')
        seen.add(name)
        rows.append((name,weights(rec['weights'],ids),rational(rec['upper'])))
    return rows


def weights(mapping,ids):
    if not isinstance(mapping,dict) or set(mapping)!=set(ids):raise ValueError('Bind every coefficient, including zero, to its variable ID.')
    return [rational(mapping[k]) for k in ids]


def run(data,cfg):
    required={'variables','observation_unit','target_unit','target','contrast','covariance_ids','covariance',
              'covariance_source','selection_source','event'}
    if not isinstance(data,dict) or set(data)!=required or set(cfg)!={'mode','coverage','known_gaussian_covariance','complete_selection_record','fixed_target_within_event'}:
        raise ValueError('Supply the complete fixed Gaussian selection design and coverage settings.')
    if cfg['mode']!='selective_interval' or any(cfg[k] is not True for k in ('known_gaussian_covariance','complete_selection_record','fixed_target_within_event')):
        raise ValueError('A known Gaussian observation covariance, complete recorded event and fixed within-event contrast are required.')
    confidence=rational(cfg['coverage'])
    alpha=as_number(1-confidence)
    if not 0<confidence<1 or alpha is None or not 0<alpha<1 or alpha/2==0:
        raise ValueError('Use a representable two-sided coverage strictly between zero and one.')
    variables=data['variables']
    if not isinstance(variables,list) or not 1<=len(variables)<=32:raise ValueError('Supply 1–32 fixed variables.')
    if any(not isinstance(r,dict) or set(r)!={'id','value'} for r in variables):raise ValueError('Each variable needs its ID and observed value.')
    ids=[label(r['id']) for r in variables]
    for k in ('observation_unit','target_unit','target','covariance_source','selection_source'):label(data[k])
    y=[rational(r['value']) for r in variables]
    if len(set(ids))!=len(ids):raise ValueError('Variable IDs must be unique.')
    ci=data['covariance_ids'];rows=data['covariance'];n=len(ids)
    if not isinstance(ci,list) or len(ci)!=n or any(not isinstance(i,str) for i in ci) or set(ci)!=set(ids):
        raise ValueError('Both covariance axes must name the same variables as the observations.')
    if not isinstance(rows,list) or len(rows)!=n or any(not isinstance(r,list) or len(r)!=n for r in rows):
        raise ValueError('Covariance must be square and align to covariance_ids.')
    ix=[ci.index(i) for i in ids];cov=[[rational(rows[i][j]) for j in ix] for i in ix]
    known_positive_covariance(cov)
    v=weights(data['contrast'],ids)
    if not any(v):raise ValueError('A nonzero fixed contrast is required.')
    cv=[exact_dot(row,v) for row in cov]
    variance=exact_dot(v,cv);t=exact_dot(y,v);sd=root_number(variance)
    event=event_rows(data['event'],ids)
    low, high = None, None
    ledger = []
    outside = False
    boundary = False
    for name,a,b in event:
        slack = b - exact_dot(a, y)
        g = exact_dot(a, cv) / variance
        direction='upper' if g>0 else 'lower' if g<0 else 'nuisance'
        dist=slack/g if g else None
        outside |= slack<0
        boundary |= slack==0 and any(a)
        if g>0:high=dist if high is None else min(high,dist)
        elif g<0:low=dist if low is None else max(low,dist)
        ledger.append(dict(constraint_id=name,direction=direction,slack_exact=str(slack),
            projection_slope_exact=str(g),offset_bound_exact=None if dist is None else str(dist)))
    row=dict(target=data['target'],effect_unit=data['target_unit'],estimate=as_number(t),estimate_exact=str(t),
             sampling_sd=sd,variance_exact=str(variance),lower=None,upper=None,
             lower_offset_sd=None,upper_offset_sd=None,
             truncation_lower_exact=str(t+low) if low is not None else None,
             truncation_upper_exact=str(t+high) if high is not None else None,
             lower_unbounded=low is None,upper_unbounded=high is None)
    if outside:state='outside_recorded_event'
    elif low is not None and high is not None and low==high:state='zero_width_selection_event'
    elif boundary:state='observation_on_selection_boundary'
    elif sd is None:state='unrepresentable_sampling_sd'
    else:
        def distance(q):
            if q is None:return math.inf
            val=root_number(q*q/variance)
            if val is None:raise ArithmeticError('Standardized bound cannot be represented.')
            return val
        try:
            l,u=standardized_ci(distance(low),distance(high),alpha)
            if not math.isfinite(l) or not math.isfinite(u) or not l<u:raise ArithmeticError('Invalid centered endpoints.')
            lo = t + Fraction(l) * Fraction(sd)
            hi = t + Fraction(u) * Fraction(sd)
            row.update(lower=as_number(lo),upper=as_number(hi),lower_offset_sd=l,upper_offset_sd=u)
            state='estimated' if row['lower'] is not None and row['upper'] is not None and row['lower']<row['upper'] else 'use_centered_endpoints'
            if state == 'use_centered_endpoints':
                row['lower'] = row['upper'] = None
        except (ArithmeticError,ValueError,RuntimeError):
            state='unresolved_interval_at_numeric_precision'
    row['status']=state
    calculated=state in ('estimated','use_centered_endpoints')
    reported_coverage=float(confidence)
    coverage_is_interior = 0.0 < reported_coverage < 1.0
    return dict(execution_status='complete' if calculated else 'partial',
        summary=dict(mode='selective_interval',target=data['target'],effect_unit=data['target_unit'],declared_coverage=reported_coverage if coverage_is_interior else str(confidence),
            declared_coverage_exact=str(confidence),
            estimated=int(calculated),requested=1,event_type=data['event']['kind'],constraints=len(event),interval_status=state),
        tables=dict(selective_intervals=[row],selection_constraints=ledger),references=[SOURCE],
        formulae=[r'T=v^\top Y,\quad s^2=v^\top\Omega v,\quad c=\Omega v/s^2,\quad Z=Y-cT',
        r'L-T=\max_{a_i c<0}(b_i-a_iY)/(a_ic),\quad U-T=\min_{a_i c>0}(b_i-a_iY)/(a_ic)',
        r'F_\theta^{[L,U]}(T)=[\Phi((T-\theta)/s)-\Phi((L-\theta)/s)]/[\Phi((U-\theta)/s)-\Phi((L-\theta)/s)]'],
        interpretation='Pointwise conditional coverage for the fixed contrast given the stated complete selection event and residual Z. Requires known Gaussian observation covariance. The reported sd is the original contrast scale, not a post-selection sampling error for subsequent shrinkage. Ties and probability-zero boundaries are not interpreted as ordinary Gaussian observations.')
