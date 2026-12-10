"""Gaussian score geometry for a prespecified region; no posterior fitting or allele edits."""
import math
import numpy as np
from scipy.optimize import brentq
from scipy.special import ndtr, ndtri_exp


def power_design(design, parse):
    if design is None:
        return None
    if not isinstance(design,dict) or set(design)!={'two_sided_alpha','target_power','specified_before_scores'} or design['specified_before_scores'] is not True:
        raise ValueError('Provide a prespecified two-sided alpha and target power for a fixed comparison.')
    alpha=parse(design['two_sided_alpha'],'two_sided_alpha'); power=parse(design['target_power'],'target_power')
    if not 0<alpha<power<1:
        raise ValueError('Require 0 < two_sided_alpha < target_power < 1.')
    cutoff=-ndtri_exp(math.log(alpha)-math.log(2))
    def diff(x):return float(ndtr(x-cutoff)+ndtr(-x-cutoff)-power)
    upper=max(2.,cutoff+12.)
    ncp=brentq(diff,0.,upper,xtol=1e-15) if diff(0)<0 else 0.
    return {'two_sided_alpha':alpha,'target_power':power,'required_shift':float(ncp)}


def geometry(ids,eig,Q,z,v,design):
    p=len(ids); ev=eig+v
    keep=eig>0
    B=(eig[keep]/np.sqrt(ev[keep]))[:,None]*Q[:,keep].T
    norm=np.linalg.norm(B,axis=0)
    U=B/norm
    cos=U.T@U
    null=~keep
    # At v=0, a nontrivial coefficient of e_j in ker(S) makes z_j
    # exactly predictable from other scores under this model.
    tol=32*np.finfo(float).eps*max(1,p)
    precision_ok=np.ones(p,dtype=bool)
    if not v and np.any(null):
        precision_ok=np.linalg.norm(Q[:,null],axis=1)<=tol
    positive=ev>0
    scaled=ev[positive].min()/ev[positive]
    qpos=Q[:,positive]; zproj=qpos.T@z
    rows=[]
    for j,idj in enumerate(ids):
        competitors=[]; residual_ratio=None; info=None; mde=None
        if p>1:
            abscol=np.abs(cos[:,j]);abscol[j]=-1
            # Refine close competitors using residual vectors (not 1-r^2).
            best=float(np.max(abscol)); contenders=np.flatnonzero(abscol>=best-8*np.finfo(float).eps*p)
            scores=np.linalg.norm(U[:,j,None]-U[:,contenders]*cos[contenders,j],axis=0)
            residual_ratio=float(min(scores))
            competitors=sorted(ids[k] for k,s in zip(contenders,scores) if abs(s-residual_ratio)<=tol)
            if residual_ratio<=tol:residual_ratio=0.
            information_norm=float(norm[j]*residual_ratio)
            info=information_norm**2
            if design and information_norm:
                mde=design['required_shift']/information_norm
        # For tiny positive v use a common precision scale, not an overflowing
        # 1/v. If this loses a required diagonal, do not invent a residual.
        C=qpos[j]; denom=float(np.sum(C*C*scaled))
        if precision_ok[j] and denom>0:
            # In the full-rank model no score depends on the numerical nullspace.
            # Floating null-basis roundoff cannot be resolved when v is far below
            # the precision of the eigenproblem.
            if v and np.any(null) and v<tol*max(1.,eig[-1]):
                status='regularization_below_eigensystem_precision';sd=expected=rz=None
            else:
                sd=math.sqrt(float(min(ev[positive])))/math.sqrt(denom)
                difference=float(np.sum(C*scaled*zproj))/denom
                expected=float(z[j])-difference;rz=difference/sd;status='estimable'
        elif not precision_ok[j]:
            a=Q[:,null]@Q[j,null]; aj=a[j]; a[j]=0.
            status='determined_by_other_scores';sd=0.;expected=-float(a@z)/aj;rz=None
        else:
            status='numerical_precision_unresolved';sd=expected=rz=None
        rows.append(dict(variant_id=idj,noise_variance=v,closest_rivals=competitors,
            single_template_information=float(norm[j]**2),information_after_closest_rival=info,
            retained_information_fraction=None if residual_ratio is None else residual_ratio**2,
            resolution_status='no_other_typed_candidate' if p==1 else 'numerically_indistinguishable' if not residual_ratio else 'separable_in_model',
            minimum_abs_score_effect_at_target_power=mde,null_conditional_status=status,
            observed_score=float(z[j]),null_conditional_mean=expected,null_conditional_sd=sd,
            null_standardized_residual=rz))
    return rows

