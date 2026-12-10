"""Regional Haar-type contrasts in effect units, with joint uncertainty propagation."""
from decimal import Decimal, localcontext
from fractions import Fraction
import re
import numpy as np
from ordered_signal_workbench import ordered, fields, name, entry

def rat(x):
    # Preserve exact quoted decimals/ratios, bounding exponent before Fraction allocates.
    if type(x) not in (str,int,float):raise ValueError('Expected a finite decimal or integer ratio')
    t=str(x).strip()
    if len(t)>100 or not re.fullmatch(r'[+-]?(?:\d+/\d+|(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d{1,4})?)',t):
        raise ValueError('Invalid numerical token; quote decimal/e notation or an integer ratio')
    if 'e' in t.lower() and abs(int(t.lower().split('e')[1]))>512: raise ValueError('Exponent magnitude exceeds 512')
    try:return Fraction(t)
    except ZeroDivisionError:raise ValueError('Fraction denominator must not be zero') from None

def dec(x):
    if isinstance(x, Decimal):return x
    return Decimal(x.numerator)/Decimal(x.denominator)

def bounded(x):
    if max(x.numerator.bit_length(),x.denominator.bit_length())>8192:
        raise ValueError('Exact rational complexity exceeds the calculation budget; use decimal inputs at their measured precision.')
    return x

def exactsum(xs):
    result=Fraction(0)
    for x in xs:result=bounded(result+x)
    return result

def fmt(x,sqrt=False):
    with localcontext() as ctx:
        ctx.prec=34
        d=dec(x)
        if sqrt:d=d.sqrt()
        return format(d,'.16E') if d else '0E+0'

def _exact_psd(R):
    """When floating eigenvalues are near zero, check rational Schur complements."""
    M=[row[:] for row in R]
    for k in range(len(M)):
        d=M[k][k]
        if d<0:raise ValueError('Error correlation is not positive semidefinite.')
        if not d:
            if any(M[i][k] for i in range(k+1,len(M))):
                raise ValueError('Zero covariance pivot has a nonzero covariance with another marker.')
            continue
        for i in range(k+1,len(M)):
            if not M[i][k]:continue
            fac=bounded(M[i][k]/d)
            for j in range(k+1,i+1):
                if M[j][k]:M[i][j]=bounded(M[i][j]-fac*M[j][k])

def _smooth_geometry(t,q,x):
    # x_i | x_{i+1}, y_1:i = const + G_i x_{i+1} + e_i; independent e_i.
    # Compute both gain and its complement without subtracting near equals.
    gains=[]; residual=[]
    for i in range(len(t)-1):
        v=dec(rat(t[i]['filtered_variance'])); inc=dec(q*(x[i+1]-x[i]))
        prior=v+inc
        g=v/prior if prior else Decimal(0); c=inc/prior if prior else Decimal(1)
        gains.append((g,c));residual.append(v*c)
    residual.append(dec(rat(t[-1]['smoothed_variance'])))
    return gains,residual

def _smooth_weights(h, gains):
    # b_i = h_i + G_{i-1} b_{i-1}. Evaluate b as an exact unweighted prefix
    # plus the accumulated gain correction. Even a 1e-300 drift survives at G≈1.
    prefix=Fraction(0); correction=Decimal(0); coeff=[]
    for i in range(len(gains)+1):
        if i:
            g,c=gains[i-1];correction=g*correction-c*dec(prefix)
        prefix+=h.get(i,0)
        coeff.append(dec(prefix)+correction)
    return coeff

def run(d,c):
    with localcontext() as ctx:
        ctx.prec=64
        return _run(d,c)

def _run(d,c):
    if not isinstance(c,dict) or 'mode' not in c or set(c)-{'mode','window_inference'}:raise ValueError('Supply mode and optionally window_inference.')
    inference=c.get('window_inference')
    if not isinstance(d,dict) or not isinstance(d.get('ids'),list) or 'windows' not in d:
        raise ValueError('Supply the ordered ids and windows for the region.')
    mode=c['mode']; rows=d['windows']; ids=d['ids']; n=len(ids)
    if not isinstance(ids,list) or not 2<=n<=128 or len({name(i) for i in ids})!=n: raise ValueError('Use 2–128 distinct ordered effect identifiers in one series.')
    if not isinstance(rows,list) or not 1<=len(rows)<=32:raise ValueError('Supply 1–32 intervals specified independently of their observed effects')
    if mode=='measurement':
        fields(d,('ids','positions','effect','effect_unit','axis_unit','error_correlation','correlation_ids','se','covariance_source','axis_id','windows'))
        unit=name(d['effect_unit']); axis=name(d['axis_unit']); axis_id=name(d['axis_id']);name(d['covariance_source'])
        if any(not isinstance(d[k],list) or len(d[k])!=n for k in ('effect','se','error_correlation','positions')) or d['correlation_ids']!=ids:raise ValueError('Match covariance row/column IDs, positions, effects and SE to the same axis.')
        pos=[rat(i) for i in d['positions']]
        mu=[None if a is None else rat(a) for a in d['effect']]
        se=[None if a is None else rat(a) for a in d['se']]
        if any((v is None)!=(s is None) or s is not None and s<0 for v,s in zip(mu,se)):raise ValueError('Pair missing effect and SE; SE cannot be negative.')
        rr=d['error_correlation']
        if any(not isinstance(r,list) or len(r)!=n for r in rr):raise ValueError('Error correlation must be square')
        R=[[rat(a) for a in row] for row in rr]
        if any(R[i][i]!=1 for i in range(n)) or any(R[i][j]!=R[j][i] or abs(R[i][j])>1 for i in range(n) for j in range(i)):
            raise ValueError('Error correlation requires a unit diagonal, symmetry and entries in [-1,1].')
        ev=np.linalg.eigvalsh(np.array(R,dtype=float))
        tol=32*np.finfo(float).eps*n*max(1.,ev[-1])
        if ev[0]<-tol:raise ValueError('Error correlation is not positive semidefinite.')
        if ev[0]<=tol:_exact_psd(R)
        V=[[None if se[i] is None or se[j] is None else se[i]*R[i][j]*se[j] for j in range(n)] for i in range(n)]
        kind='sampling_standard_error'; source=d['covariance_source']
    elif mode=='smoothed':
        fields(d,('ids','ordered_request','windows')); req=d['ordered_request'];fields(req,('payload','config'))
        if not isinstance(req.get('payload'),dict) or not isinstance(req['payload'].get('axis'),list) or len(req['payload']['axis'])!=n:raise ValueError('IDs must identify every ordered state.')
        from ordered_signal_workbench import _level
        A=ordered(req['payload'],req['config']); t=A['tables']['trajectory']; pos=[_level(v) for v in req['payload']['axis']]
        # Carry offsets through the contrast. Converting huge absolute posterior levels
        # back to binary64 (or rounding them in a shared Decimal context) can erase signal.
        mu=[rat(a['smoothed_mean_offset_from_origin']) for a in t]
        absolute_origin=Fraction(A['summary']['effect_origin_exact'])
        if A['summary']['variance_rate']==0:
            # The state is constant; floating smoother roundoff must not
            # manufacture a difference between observations of the same state.
            mu=[mu[-1]]*n
        # Use the same exact adjacent spacings as the filter.
        gains,smooth_var=_smooth_geometry(t,rat(A['summary']['variance_rate']),pos)
        # Work relative to the final mean. Differences can be far smaller than
        # a single ULP of the (nonzero) smoothed level. Do not subtract levels.
        anchor=dec(rat(t[-1]['filtered_mean_offset_from_origin']))
        offsets=[Decimal(0)]*n
        for i in range(n-2,-1,-1):
            g,comp=gains[i]
            offsets[i]=comp*(dec(rat(t[i]['filtered_mean_offset_from_origin']))-anchor)+g*offsets[i+1]
        unit=req['payload']['effect_unit'];axis=req['payload']['axis_unit'];axis_id=req['payload']['series_id'];source='conditional RTS covariance';kind='posterior_standard_deviation'
    else:raise ValueError('mode must be measurement or smoothed')
    if any(a>=b for a,b in zip(pos,pos[1:])):raise ValueError('Positions must increase strictly within one series.')
    seen=set(); contrasts=[]; weights=[]; raw=[]
    for w in rows:
        fields(w,('label','first','last_left','last'));label=name(w['label'])
        if label in seen:raise ValueError('Window labels must be distinct')
        seen.add(label); lo,m,hi=[ids.index(w[k]) for k in ('first','last_left','last')]
        if not lo<=m<hi:raise ValueError('Both contiguous sides of each interval must contain a position.')
        a=m-lo+1;b=hi-m
        h={i:(Fraction(-1,a) if i<=m else Fraction(1,b)) for i in range(lo,hi+1)}
        if any(mu[i] is None for i in h):
            contrasts.append(dict(window=label,status='missing_input',missing_ids=[ids[i] for i in h if mu[i] is None]));weights.append(None);raw.append((label,None,None));continue
        left=bounded(exactsum(mu[lo:m+1])/a);right=bounded(exactsum(mu[m+1:hi+1])/b)
        baseline=bounded((a*left+b*right)/(a+b));delta=bounded(right-left)
        if mode=='measurement':
            hv=[exactsum(h[i]*V[i][j] for i in h) if mu[j] is not None else None for j in range(n)]
            var=exactsum(hv[j]*v for j,v in h.items())
        else:
            hv=_smooth_weights(h,gains)
            var=sum(x*x*v for x,v in zip(hv,smooth_var))
            ol=sum(offsets[lo:m+1])/a;orr=sum(offsets[m+1:hi+1])/b
            delta=orr-ol;left=anchor+ol;right=anchor+orr;baseline=anchor+(a*ol+b*orr)/(a+b)
        if var<0:raise ValueError('Negative propagated variance; verify the covariance precision.')
        contrasts.append(dict(window=label,status='estimated',left_n=a,right_n=b,first=ids[lo],last_left=ids[m],last=ids[hi],left_mean=fmt(left),right_mean=fmt(right),pooled_mean=fmt(baseline),right_minus_left=fmt(delta),difference_exact=str(delta) if mode=='measurement' else None,variance=fmt(var),uncertainty=fmt(var,True),uncertainty_type=kind))
        if mode=='smoothed':
            from ordered_signal_workbench import _location
            for key,val in (('left_mean',left),('right_mean',right),('pooled_mean',baseline)):
                contrasts[-1][key+'_offset_from_origin']=fmt(val)
                restored=_location(absolute_origin,Fraction(val))
                contrasts[-1][key]=restored if isinstance(restored,str) else fmt(absolute_origin+Fraction(val))
            contrasts[-1]['effect_origin_exact']=str(absolute_origin)
        weights.append((h,hv));raw.append((label,delta,var))
    cov=[]
    # Compute h'V once per window, then dot with all desired second windows.
    for a,hw in enumerate(weights):
        if hw is None:continue
        h,hv=hw
        for b in range(a+1):
            if weights[b] is None:continue
            k,kv=weights[b]
            cv=(exactsum(hv[j]*v for j,v in k.items()) if mode=='measurement' else sum(l*r*v for l,r,v in zip(hv,kv,smooth_var)))
            cov.append(dict(window=rows[a]['label'],other=rows[b]['label'],covariance=fmt(cv)))
    valid=sum(h is not None for h in weights)
    result=dict(execution_status='complete' if valid==len(rows) else 'partial',summary=dict(estimated=valid,requested=len(rows),axis_id=axis_id,effect_unit=unit,axis_unit=axis,covariance_unit='('+unit+')²',covariance_source=source,uncertainty_type=kind,exact_difference_basis='submitted effect values' if mode=='measurement' else 'not applicable: posterior means are numerical estimates',weighting='equal weight per marker in each complete contrast; no interpolation or bp weighting'),tables={'regional_contrasts':contrasts,'contrast_covariances':cov})

    if mode=='smoothed' and 'rate_optimization' in A['summary']:
        optimize=A['summary']['rate_optimization']
        result['summary'].update(source_rate_search_status=A['execution_status'],source_rate_gap_nats=optimize['loss_gap_in_nats'],conditional_on_variance_rate=A['summary']['variance_rate'])
        if A['execution_status']!='complete':result['execution_status']='partial'
    if 'window_inference' in c:
        from workstation_window_evidence import family
        result['tables']['prespecified_window_family']=family(raw,inference,mode)
        result['summary']['window_family_inference']='Two-sided Gaussian tests of zero change, Holm across every submitted window under arbitrary dependence. Missing or zero-variance windows remain in the family without a reported P value. For |Z|>16, log-tail and Holm results are conservative upper bounds. Not for posterior SDs, genome-wide selection or windows chosen after examining these data.'
    return result

WORKBENCH={'regional_signal_contrasts':entry('区段效应：多尺度对比','Multiscale regional effect contrasts','相邻两段的效应在哪里改变，共享误差对判断有多大影响？','Where do neighboring regions differ, after propagating correlated errors?',['One ordered sequence, fixed contiguous left/right windows and effect units. In measurement mode provide the sampling error correlations and SEs, not genotype LD.','Alternatively provide the ordered-filter request: cross-time conditional covariance is reconstructed before taking contrasts.'],r'd=H\hat{\beta},\quad V_d=H V H^\top,\quad s_k=\sqrt{(V_d)_{kk}}','Describes predeclared windows. Sampling SE and posterior SD have separate output labels. Equal marker weights need not correspond to equal physical distances.','Shim & Stephens (2015), multiscale genetic signals','https://doi.org/10.1214/14-AOAS776',dict(ids=['a','b','c','d'],correlation_ids=['a','b','c','d'],axis_id='chr1 / synthetic',axis_unit='bp',positions=[12,29,42,65],effect=['1/3','1/3','2/3','2/3'],effect_unit='cm/allele',se=['1/5']*4,error_correlation=[[1,.5,0,0],[.5,1,0,0],[0,0,1,.5],[0,0,.5,1]],covariance_source='synthetic block sampling correlations',windows=[dict(label='region',first='a',last_left='b',last='d')]),dict(mode='measurement'),run)}

WORKBENCH['regional_signal_contrasts']['extended_example_file']='docs/examples/regional_window_family.json'

