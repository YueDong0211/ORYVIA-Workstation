"""Conditional likelihood for a prespecified uniform/degree growth mixture.

The state of the graph is updated after, never before, each completed arrival.
Mixing is per ordered choice. Outdegree and order themselves are conditioned on.
This file does not estimate network size, an attachment exponent or a cause.
"""
from collections import Counter
import math


def log1ratio(a, x):
    # x=(n*d-D)/D relative to a uniform choice; numerator is exact integer.
    return math.log1p(a*x)


def summarize(rows, theta):
    # Rows are (log uniform probability, relative degree contrast, strict-undefined).
    base=math.fsum(r[0] for r in rows)
    if theta is None:
        return dict(log_likelihood=None,log_ratio_to_uniform=None,log_score_per_target=None,
                    status='weight_not_estimated')
    if theta and any(r[2] for r in rows):
        return dict(log_likelihood=None,log_ratio_to_uniform=None,log_score_per_target=None,
                    status='undefined_degree_risk_set')
    if theta==1 and any(r[1]==-1 for r in rows):
        return dict(log_likelihood=None,log_ratio_to_uniform=None,log_score_per_target=None,
                    status='zero_probability')
    gain=math.fsum(log1ratio(theta,r[1]) for r in rows)
    loglik=base+gain
    return dict(log_likelihood=loglik,log_ratio_to_uniform=gain,
                log_score_per_target=loglik/len(rows),status='finite')


def fit(train,held):
    # The Hessian -sum x²/(1+a*x)² is negative unless every observed x is zero.
    counts=Counter(r[1] for r in train);inform=sum(c for x,c in counts.items() if x)
    theta=None;curv=None;score_at_fit=None
    def score(t):
        if t==1 and counts.get(-1.):return -math.inf
        return math.fsum(c*x/(1+t*x) for x,c in counts.items())
    if any(r[2] for r in train):status='undefined_training_risk_set'
    elif not inform:status='flat_training_likelihood'
    elif score(0)<=0:theta=0.;status='lower_boundary'
    elif score(1)>=0:theta=1.;status='upper_boundary'
    else:
        lo,hi=0.,1.
        for _ in range(62):
            mid=(lo+hi)/2
            if mid==lo or mid==hi:break
            if score(mid)>0:lo=mid
            else:hi=mid
        theta=(lo+hi)/2;status='interior_maximum'
    if theta is not None:
        curv=math.fsum(c*(x/(1+theta*x))**2 for x,c in counts.items())
        score_at_fit=score(theta)
    out=[]
    for name,a in [('uniform',0.),('degree',1.),('training_mle_mixture',theta)]:
        for scope,sample in [('train',train),('heldout',held)]:
            out.append(dict(rule=name,segment=scope,degree_weight=a,target_choices=len(sample),**summarize(sample,a)))
    return dict(degree_weight_mle=theta,mle_status=status,observed_information=curv,
                score_at_constrained_optimum=score_at_fit,training_informative_choices=inform,
                training_choices=len(train),heldout_choices=len(held),profile_scores=out,
                parameter_definition='Degree-component probability per target draw (0=uniform; 1=degree proportional). No endpoint prior; no automatic smoothing.',
                predictive_scope='The training prefix selects the weight only once. Held-out probabilities condition on previous observed arrivals and observed within-arrival choices; this is one-step scoring, not prediction of outdegree, event time or entire future topology.',
                likelihood_scope='Observed curvature is not a confidence interval or posterior. Ordered, completely observed growth and correctly specified risk sets are required; a positive contrast is not mechanistic evidence.')
