"""Regional discovery with multiple fixed, allele-aligned score directions.

For central z ~ N(0, S), r=Wz has covariance V=WSW'. Whiten only the
identified support. Its squared length is chi-squared with rank(V) degrees
of freedom (Good, 1969, doi:10.1093/biomet/56.1.215). Panel alternatives use
the same z and cannot be pooled as independent observations. This module does
not pick W from z, validate a reference panel, or infer a causal variant.
"""
from fractions import Fraction
from math import exp, fsum, gcd, hypot, isfinite, lgamma, log, log1p, sqrt
import numpy as np
from scipy.linalg import svd
from scipy.special import erfcx, gammainc, gammaincc, logsumexp

EPS=np.finfo(float).eps
LN10=log(10.)
SOURCE='https://doi.org/10.1093/biomet/56.1.215'


def _exact_rank(rows):
    """Integer row elimination; if complexity exceeds the cap, withhold rank."""
    basis={}
    for row in rows:
        if basis and len(basis)==len(row):return len(basis)
        v=[Fraction(x) for x in row];den=1
        for x in v:
            den=den//gcd(den,x.denominator)*x.denominator
            if den.bit_length()>8192:return None
        v=[x.numerator*(den//x.denominator) for x in v]
        for j in range(len(v)):
            if not v[j]:continue
            if j not in basis:
                g=0
                for t in v[j:]:g=gcd(g,t)
                basis[j]=[t//g for t in v];break
            b=basis[j];a=v[j];c=b[j];g=gcd(a,c);a//=g;c//=g
            v=[0]*(j+1)+[c*x-a*y for x,y in zip(v[j+1:],b[j+1:])]
            if max((x.bit_length() for x in v),default=0)>8192:return None
            g=0
            for t in v[j+1:]:g=gcd(g,t)
            if g>1:v=[t//g for t in v]
    return len(basis)


def _dyadic_rows(rows, common=False):
    """Exactly represent binary64 rows as integers; common scale preserves symmetry."""
    ratios=[[float(x).as_integer_ratio() for x in row] for row in rows]
    den=[max(y for _,y in row) for row in ratios]
    if common:den=[max(den)]*len(den)
    return [[x*(c//y) for x,y in row] for c,row in zip(den,ratios)]


def _psd_exact(matrix):
    """Bounded fraction-free symmetric elimination on the submitted entries.

    A zero diagonal with a nonzero active off-diagonal is not PSD. Every
    positive pivot is a positive congruence reduction. On resource limits do
    not certify. This is only needed when numerical LD modes were discarded.
    """
    a=[row[:] for row in matrix];n=len(a);previous=1
    for k in range(n):
        pivot=a[k][k]
        if pivot<0:return False
        if not pivot:
            if any(a[k][k+1:]):return False
            continue
        for i in range(k+1,n):
            left=a[i][k]
            for j in range(i,n):
                h=pivot*a[i][j]-left*a[k][j]
                if h.bit_length()>16384:return None
                v=h//previous
                a[i][j]=a[j][i]=v
        previous=pivot
    return True


def _psd_input(R, integer):
    # An exact duplicated or opposite full row can be removed together with
    # its column: R = T R_reduced T', where T contains one signed unit per row.
    # This avoids expensive large-integer elimination for common panel aliases.
    keep=[];seen=set()
    for i,row in enumerate(integer):
        key=tuple(row)
        if key in seen:continue
        keep.append(i);seen.add(key);seen.add(tuple(-x for x in row))
    if len(keep)>24:
        H=R[np.ix_(keep,keep)];e,u=np.linalg.eigh(H);n=len(e)
        # An a posteriori PSD certificate for well-separated *positive*
        # remaining eigenvalues. Weyl: lambda_min(H) >=
        # e_min*(1-||u'u-I||_2) - ||H-u diag(e)u'||_2.
        # Frobenius bounds the spectral norm. The generous rounding guards
        # bound the two checked products (|u| has Frobenius norm ~sqrt(n)).
        guard=64*n*n*EPS
        ortho=float(np.linalg.norm(u.T@u-np.eye(n),'fro'))+guard
        residual=float(np.linalg.norm(H-(u*e)@u.T,'fro'))+guard*max(1.,float(max(abs(e))))
        if e[0]>0 and ortho<.5 and e[0]*(1-ortho)>residual:return True
    return _psd_exact([[integer[i][j] for j in keep] for i in keep])


def _supported_rows(W,R):
    """Rows of W R up to a positive row-specific scale; never multiply eigenvectors exactly."""
    rows=[]
    for w in _dyadic_rows(W):
        nz=[(v,R[j]) for j,v in enumerate(w) if v]
        rows.append([sum(v*col[j] for v,col in nz) for j in range(len(R))])
    return rows


def _log10_chi2(t,df):
    if type(df) is not int or df<1 or not isfinite(t) or t<0:
        raise ValueError('A finite nonnegative statistic and a positive integer rank are required.')
    if t==0.:return 0.
    x=t/2.;a=df/2.;sf=float(gammaincc(a,x))
    if sf>.5:return log1p(-float(gammainc(a,x)))/LN10
    if sf>1.e-200:return log(sf)/LN10
    # Upper incomplete gamma recurrence. Keep exp(-x) factored out, including
    # the odd-rank base erfc(sqrt(x)). Ordinary sf may underflow but log sf need not.
    if df%2:
        k=.5;terms=[log(float(erfcx(sqrt(x))))]
    else:k=1.;terms=[0.]
    while k<a:
        terms.append(k*log(x)-lgamma(k+1.));k+=1.
    return (-x+float(logsumexp(terms)))/LN10


def _vrow(w,z):
    # Score cells are small after row normalization. Preserve signed cancellation
    # by performing the inner product exactly when rounding could dominate it.
    terms=[float(a)*float(b) for a,b in zip(w,z)]
    t=fsum(terms);b=fsum(map(abs,terms))
    if b and abs(t)<=32*EPS*b:
        t=float(sum((Fraction(float(a))*Fraction(float(y)) for a,y in zip(w,z)),Fraction(0)))
    return t


def panel_omnibus(weights,name,eig,Q,z,tol,scenarios,aligned_ld=None,*,whole_region_only=False):
    """One row per model. Supply the signed, ordered input LD before spectral truncation."""
    eig=np.asarray(eig,dtype=float);Q=np.asarray(Q,dtype=float);z=np.asarray(z,dtype=float)
    if whole_region_only:
        if weights is not None or eig.ndim != 1 or not 1 <= len(eig) <= 128:
            raise ValueError("A whole-region test uses all 1–128 score coordinates.")
        weights = {str(i): (row, 1.) for i, row in enumerate(np.eye(len(eig)))}
    if not isinstance(weights,dict) or not 1<=len(weights)<=(128 if whole_region_only else 32) or eig.ndim!=1 or not 1<=len(eig)<=128:
        raise ValueError('Regional omnibus: 1–32 frozen directions and 1–128 shared variants.')
    n=len(eig)
    if (not isinstance(name,str) or not name.strip() or Q.shape!=(n,n) or z.shape!=(n,) or
        not np.isfinite(eig).all() or np.any(eig<0) or not np.isfinite(Q).all() or
        not np.isfinite(z).all() or np.max(np.abs(z))>1e6 or not isfinite(tol) or tol<=0
        or np.max(np.abs(Q.T@Q-np.eye(n)))>256*n*EPS):
        raise ValueError('An aligned, finite orthonormal regional LD eigensystem and supported z scores are required.')
    raw=None
    if aligned_ld is not None:
        raw=np.asarray(aligned_ld,dtype=float)
        if raw.shape!=(n,n) or not np.isfinite(raw).all() or not np.array_equal(raw,raw.T):
            raise ValueError('Supply the symmetric signed LD in aligned summary order.')
        if np.max(np.abs(raw-(Q*eig)@Q.T))>4*tol+128*n*EPS*max(1.,float(eig.max())):
            raise ValueError('The submitted LD differs from the retained aligned eigensystem.')
    W=[];norms=[]
    for label,ws in weights.items():
        v=np.asarray(ws[0],dtype=float);scale=float(ws[1])
        if not isinstance(label,str) or not label.strip() or v.shape!=(n,) or not np.isfinite(v).all() or not isfinite(scale) or scale<=0:
            raise ValueError('Each template needs finite scaled weights and a positive normalizer.')
        amp=float(np.max(np.abs(v)))
        if not amp or abs(amp-1)>32*EPS:
            raise ValueError('Pass the per-direction normalized, allele-aligned weights returned by prepare().')
        W.append(v);norms.append(scale)
    W=np.asarray(W);m=len(W);eps=EPS*max(n,m)*32
    if whole_region_only:
        numeric=n
    else:
        _,h,Vh=svd(W,full_matrices=False,lapack_driver='gesvd')
        numeric=int(np.count_nonzero(h>eps*h[0]))
    # Never reinterpret a genuine but numerically unresolved independent
    # direction as a scientifically redundant template.
    uncertain=numeric<min(W.shape) and _exact_rank(W)!=numeric
    B=np.eye(n) if numeric==n else Vh[:numeric];scores=[_vrow(row,z) for row in W]
    bz=np.array([_vrow(row,z) for row in B]);pos=eig>0.;P=Q[:,pos];BP=B@P
    if not isinstance(scenarios,(list,tuple)) or not 1<=len(scenarios)<=8:
        raise ValueError('Supply between one and eight prespecified variance scenarios.')
    seen=set();result=[]
    singular_res=hypot(*(Q[:,~pos].T@z));ztol=128*n*EPS*max(1.,hypot(*z))
    gram_int=None;exact_rows=None;checked_psd=False;psd=None
    def supported_rank(ix):
        nonlocal exact_rows
        if gram_int is None or psd is not True:return None
        if exact_rows is None:exact_rows=_supported_rows(W,gram_int)
        return _exact_rank([exact_rows[j] for j in ix])

    for sc in scenarios:
        v=float(sc['noise_variance'])
        if not isfinite(v) or v<0 or v in seen:raise ValueError('Noise scenarios must be finite, nonnegative and distinct.')
        seen.add(v)
        r=dict(panel_id=name,noise_variance=v,status=sc['status'],template_count=m,template_rank=None if uncertain else numeric,
               effective_df=None,statistic=None,log10_p=None)
        result.append(r)
        if sc['status']!='complete':continue
        if not v and not pos.all() and not checked_psd:
            if raw is not None:
                gram_int=_dyadic_rows(raw,common=True)
                psd=_psd_input(raw,gram_int)
            checked_psd=True
        if not v and not pos.all() and psd is not True:
            r['status']='indefinite_input_ld' if psd is False else 'unresolved_input_ld_support';continue
        if not v and singular_res>ztol:r['status']='incompatible_numerical_ld_support';continue
        if uncertain:r['status']='unresolved_template_rank';continue
        c=max(v,float(eig.max()))
        if not c:r['status']='no_projected_information';continue
        # Use a common scale, preserving cross-covariance. Addition of independent
        # vI in an orthonormal template basis does not rely on multiplying by Q.
        d=np.sqrt(eig[pos]/c)
        A=BP*d
        if v:A=np.concatenate((A,np.eye(numeric)*sqrt(v/c)),axis=1)
        U,s,_=svd(A,full_matrices=True,lapack_driver='gesvd')
        # tol is the parent LD rank resolution in squared-score units. In the
        # scaled covariance, distinguish an identifiable direction from a tiny
        # positive eigenvalue that might be measurement/reconstruction roundoff.
        threshold=max(sqrt(tol/c),eps*max(1.,s[0] if len(s) else 0.))
        rank=int(np.count_nonzero(s>threshold))
        if rank<numeric:
            # R+vI with v>0 or a resolved PD R cannot destroy an input direction.
            # With a singular/truncated R, certify redundancy using rank(W R)
            # on the submitted dyadic entries, never the rounded eigenvectors.
            if v or pos.all() or supported_rank(range(m))!=rank:
                r['status']='unresolved_projected_rank';continue
        residual=hypot(*(U[:,rank:].T@bz))
        r.update(projected_support_residual=residual,score_support_tolerance=ztol)
        if residual>ztol:r['status']='outside_projected_null_support';continue
        if not rank:r['status']='no_projected_information';continue
        with np.errstate(over='ignore',under='ignore',invalid='ignore',divide='ignore'):
            projected=U[:,:rank].T@bz
            standardized=(projected/s[:rank])/sqrt(c)
        radius=hypot(*standardized)
        if not isfinite(radius) or radius>sqrt(np.finfo(float).max):
            r['status']='statistic_outside_numeric_range';continue
        if radius==0. and np.any(projected!=0):
            r['status']='statistic_below_numeric_range';continue
        T=radius*radius
        if radius and not T:
            r.update(status='statistic_below_numeric_range',log10_statistic=2*log(radius)/LN10);continue
        lp=_log10_chi2(T,rank)
        if not isfinite(lp):r['status']='tail_outside_numeric_range';continue
        if whole_region_only:
            r.update(effective_df=rank,statistic=T,log10_p=lp)
            continue
        # A compact, exactly specified reconstruction of r and V in the originally
        # submitted weights. The small matrix is recorded on a common variance scale.
        scaled_factor=(W@P)*d;V=scaled_factor@scaled_factor.T
        if v:V=V+(v/c)*(W@W.T)
        elif not pos.all():
            # Keep the original aligned LD for the next noise scenario. An
            # algebraically null direction has exactly zero covariance with
            # every direction, although the spectral copy can leave roundoff.
            for i in range(m):
                if V[i,i]<=tol/c*float(W[i]@W[i]) and supported_rank([i])==0:
                    V[i,:]=0.;V[:,i]=0.
        r.update(status='complete',effective_df=rank,statistic=T,log10_p=lp,template_ids=list(weights),
                 weight_normalizers=norms,scaled_projection_scores=scores,covariance_divisor=c,
                 normalized_covariance=V.tolist())
        from workstation_projection_increment import unique_components
        r['conditional_directions']=unique_components(list(weights),(W@B.T)@U[:,:rank]*s[:rank],standardized,
                lambda ix:_exact_rank(W[ix]) if v or pos.all() else supported_rank(ix))
    return result


def summarize_omnibus(records,expected_models=None):
    """Largest model-specific p protects the union null; never pool same-cohort scores."""
    if not isinstance(records,list):raise ValueError('Supply all prespecified scenario rows.')
    if expected_models is None:expected_models=len(records)
    if type(expected_models) is not int or not 1<=expected_models<=32 or len(records)>expected_models:
        raise ValueError('Prespecify one to 32 panel × noise models.')
    if len({(r['panel_id'],r['noise_variance']) for r in records})!=len(records):
        raise ValueError('Repeated panel/variance in omnibus aggregation.')
    valid=[r for r in records if r['status']=='complete' and r.get('log10_p') is not None and isfinite(r['log10_p']) and r['log10_p']<=0]
    passed=len(valid)==expected_models
    lp=max((r['log10_p'] for r in valid),default=None) if passed else None
    return dict(status='complete' if passed else 'omnibus_not_assessable',requested_models=expected_models,evaluated_models=len(valid),
                log10_p_worst=lp,governing_models=[{'panel_id':r['panel_id'],'noise_variance':r['noise_variance']} for r in valid if r['log10_p']==lp] if passed else [],
                interpretation='A joint test of zero means in the frozen template span within this prespecified region. The largest tail probability across all declared covariance models is used only when every model is assessable. It does not localize causality, test directions outside the span, or correct selection among multiple regions or alternative template spans.')
