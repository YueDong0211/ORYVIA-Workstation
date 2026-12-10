"""Descriptive leave-one-direction increments within a validated regional score space.

Input coordinates G satisfy cov(scores) proportional to G G'; u is the
joint whitened observed score in that same basis. No new hypothesis test.
"""
from math import fsum, hypot, isfinite, log10
import numpy as np
from scipy.linalg import svd


def unique_components(labels, factor, whitened, exact_rank):
    """Return one diagnostic for removing each named row, without subtracting two large statistics.

    exact_rank(ix) determines the algebraic rank of the indicated input rows
    in the declared covariance support. It may return None when indeterminate.
    """
    G=np.asarray(factor,dtype=float)
    u=np.asarray(whitened,dtype=float)
    if (G.ndim!=2 or u.ndim!=1 or G.shape!=(len(labels),len(u)) or
        not 1<=len(u)<=len(labels)<=32 or not np.isfinite(G).all() or not np.isfinite(u).all()):
        raise ValueError("A validated finite joint score space is required.")
    r=len(u); m=len(labels); radius=hypot(*u); eps=np.finfo(float).eps
    # Positive row rescalings do not change a nuisance span. Normalize before
    # determining rank so a harmless change of weight unit does not change a call.
    H=G.copy()
    unknown_zero=set()
    for i,row in enumerate(G):
        norm=hypot(*row)
        # If the joint support is deficient, a row can have *exactly* zero
        # variance even though floating spectral reconstruction leaves roundoff.
        # Normalizing such a row would manufacture an independent direction.
        supported=exact_rank([i]) if m>r else 1
        if supported==0:H[i]=0.
        elif supported is None:unknown_zero.add(i)
        elif norm:H[i]=row/norm
        else:unknown_zero.add(i)
    out=[]
    for i,label in enumerate(labels):
        ix=[j for j in range(m) if j!=i]
        rec=dict(template_id=label,status='unresolved',increment_df=None,
                 signed_conditional_z=None,unique_chi2=None,fraction_of_joint_statistic=None,
                 conditional_z_resolution_estimate=None,log10_unique_chi2=None,
                 log10_fraction_of_joint_statistic=None)
        out.append(rec)
        if unknown_zero:
            rec['status']='conditional_input_support_unresolved';continue
        if ix:
            _,s,vt=svd(H[ix],full_matrices=True,lapack_driver='gesvd')
            tol=128*eps*max(m,r)*max(1.,s[0] if len(s) else 0.)
            k=int(np.count_nonzero(s>tol))
            # Full ambient dimension after deletion: no additional dimension.
            # Ambiguous rank deficiency may instead reflect a tiny independent
            # direction. Only a claim corroborated in the input representation
            # proceeds as a unique component.
            if k<r:
                certified=k if k==len(ix) else exact_rank(ix)
                if certified is None or certified!=k or k!=r-1:
                    rec['status']='conditional_rank_unresolved';continue
            if k==r:
                if s[r-1]<=8*tol:
                    rec['status']='conditional_rank_unresolved';continue
                rec.update(status='shared_span',increment_df=0,unique_chi2=0.,
                           fraction_of_joint_statistic=0. if radius else None)
                continue
            n=vt[-1].copy()
        else:
            tol=128*eps
            if r!=1:raise ValueError("Removing the only row must leave zero rank.")
            n=np.array([1.])
        orient=fsum(float(a)*float(b) for a,b in zip(n,H[i]))
        if abs(orient)<=8*tol:
            rec['status']='conditional_direction_unresolved';continue
        if orient<0:n=-n
        signed=fsum(float(a)*float(b) for a,b in zip(n,u))
        # A very small component in a numerically rotated basis can be roundoff
        # from a much larger score. Keep its rank but do not report a sign.
        # A structurally isolated coordinate has no such transfer from other coordinates.
        nonzero=np.flatnonzero(n)
        axial=len(nonzero)==1 and (not ix or np.all(H[ix,nonzero[0]]==0.))
        cond=(max(1.,s[0]/s[k-1]) if ix and k>0 else 1.)
        res=0. if axial else (64.*eps*max(m,r)*cond)*radius
        rec.update(increment_df=1,conditional_z_resolution_estimate=res if isfinite(res) else None)
        if not isfinite(res) or (res and abs(signed)<=res):
            rec['status']='increment_below_numeric_resolution';continue
        q=signed*signed
        frac=(abs(signed)/radius)**2 if radius else None
        if signed!=0.:
            rec.update(log10_unique_chi2=2*log10(abs(signed)),
                       log10_fraction_of_joint_statistic=2*(log10(abs(signed))-log10(radius)) if radius else None)
        if not isfinite(q) or (signed!=0. and (q==0. or frac==0.)):
            rec.update(status='identified_log_scale',signed_conditional_z=signed,
                       unique_chi2=q if isfinite(q) and q>0. else None,
                       fraction_of_joint_statistic=frac if frac and isfinite(frac) else None)
            continue
        if frac is not None and frac>1+256*eps:
            rec['status']='conditional_geometry_unresolved';continue
        rec.update(status='identified',increment_df=1,signed_conditional_z=signed,
                   unique_chi2=q,fraction_of_joint_statistic=min(frac,1.) if frac is not None else None)
    return out


def summarize_unique(rows, labels, models):
    """Describe changes across every prespecified panel × noise model, without inference.

    Both panel IDs and noise levels come from the declared design, never inferred
    from successful conditional rows. A zero observed score in an identifiable
    direction is distinguished from a structurally redundant direction.
    """
    names=list(labels)
    if not 1<=len(names)<=32 or any(not isinstance(k,str) or not k for k in names) or len(set(names))!=len(names):
        raise ValueError('Supply 1–32 distinct declared template IDs.')
    def key(pair):
        panel,v=(pair['panel_id'],pair['noise_variance']) if isinstance(pair,dict) else pair
        if not isinstance(panel,str) or not panel or type(v) not in (int,float) or not isfinite(v) or v<0:
            raise ValueError('Each declared model needs a panel ID and finite nonnegative noise variance.')
        return panel,v
    design=[key(m) for m in models];cells=set(design)
    if not 1<=len(design)<=32 or len(cells)!=len(design) or len(cells)!=len({p for p,v in cells})*len({v for p,v in cells}):
        raise ValueError('Supply the full, unduplicated, prespecified panel × noise grid.')
    ix={n:{} for n in names}
    for r in rows:
        n=r['template_id'];m=key(r)
        if n not in ix or m not in cells or m in ix[n]:
            raise ValueError('Duplicate or undeclared template/model in conditional results.')
        ix[n][m]=r
    out=[]
    for n in names:
        counts={k:0 for k in ('shared','zero','positive','negative','below_resolution','unresolved','positive_underflow')}
        logs=[];missing=len(design)-len(ix[n]);by_cell=ix[n]
        for m in design:
            if m not in by_cell:continue
            r=by_cell[m];st=r['status'];df=r.get('increment_df');z=r.get('signed_conditional_z')
            q=r.get('unique_chi2');ell=r.get('log10_unique_chi2')
            if st=='shared_span' and df==0 and q==0 and z is None:
                counts['shared']+=1
            elif st=='increment_below_numeric_resolution' and df==1 and z is None and q is None:
                counts['below_resolution']+=1
            elif st in ('identified','identified_log_scale') and df==1 and z is not None and isfinite(z):
                if z==0 and q==0 and ell is None and st=='identified':
                    counts['zero']+=1;continue
                if z==0 or ell is None or not isfinite(ell) or abs(ell-2*log10(abs(z)))>1e-12*max(1.,abs(ell)):
                    raise ValueError('An identified positive increment requires a signed score and its finite matching log-square.')
                if q is not None and (not isfinite(q) or q<=0):
                    raise ValueError('A positive increment must never be represented by a numeric zero.')
                if q is None:
                    if st!='identified_log_scale' or (z*z!=0. and isfinite(z*z)):
                        raise ValueError('An unrepresentable positive square requires explicit log-scale status.')
                    counts['positive_underflow']+=int(z*z==0.)
                counts['positive' if z>0 else 'negative']+=1;logs.append(ell)
            else:
                counts['unresolved']+=1
        unavailable=missing+counts['unresolved'];below=counts['below_resolution'];shared=counts['shared']
        exact_zeros=shared+counts['zero']
        if unavailable:direction='not_assessable'
        elif below:direction='below_numeric_resolution'
        elif counts['positive'] and counts['negative']:direction='direction_reversal'
        elif counts['zero'] and logs:direction='direction_includes_zero'
        elif counts['positive']:direction='consistently_positive'
        elif counts['negative']:direction='consistently_negative'
        elif counts['zero']:direction='observed_zero'
        else:direction='no_unique_direction'
        status=('not_assessable' if unavailable else 'always_redundant' if shared==len(design) else
                'model_dependent_identifiability' if shared else direction)
        # The log of zero is not finite JSON. Report a labelled zero endpoint;
        # never present the minimum of only the positive observations as a full range.
        rg=('not_assessable' if unavailable else 'below_numeric_resolution' if below else
            'all_zero' if not logs else 'includes_exact_zero' if exact_zeros else 'positive')
        usable=not unavailable and not below
        out.append(dict(template_id=n,status=status,direction_among_identified=direction,
                        log10_range_status=rg,min_log10_unique_chi2=min(logs) if usable and logs and not exact_zeros else None,
                        max_log10_unique_chi2=max(logs) if usable and logs else None,
                        min_positive_log10_unique_chi2=min(logs) if usable and logs else None,
                        requested_models=len(design),present_models=len(by_cell),missing_models=missing,
                        shared_span_models=shared,zero_score_models=counts['zero'],
                        positive_signed_models=counts['positive'],negative_signed_models=counts['negative'],
                        below_resolution_models=below,unresolved_models=counts['unresolved'],
                        positive_square_underflow_models=counts['positive_underflow']))
    return out

