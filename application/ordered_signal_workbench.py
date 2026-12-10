"""Workstation-only diagnostics for ordered effects and sparse linear measurements."""
import math
import re
from fractions import Fraction
from decimal import Decimal, localcontext
import numpy as np
from numeric_json import finite_scalar

def num(x):
    return finite_scalar(x, 'numeric field')

def fields(obj, allowed):
    if not isinstance(obj, dict) or set(obj)!=set(allowed):
        raise ValueError('Supply every named input field and no unknown fields; compare with the method template.')

def vector(x, length, name):
    if not isinstance(x,list) or len(x)!=length:
        raise ValueError(name+' length must match the declared axis')
    return np.array([num(v) for v in x], dtype=float)

def integer(x, lo, hi, name):
    if isinstance(x,bool) or not isinstance(x,int) or not lo<=x<=hi:
        raise ValueError(f'{name} must be an integer between {lo} and {hi}')
    return x

def name(x):
    if not isinstance(x,str) or not x.strip() or len(x)>160:
        raise ValueError('Provide a nonempty label of at most 160 characters')
    return x

def finite(x):
    if not math.isfinite(x):
        raise ValueError('Numerical range exceeded; change the units of the input.')
    return x

def _product(xs, divisors=()):
    """Accumulate exponents separately when a ratio is tiny but its product is not."""
    mant,ex=1.,0
    for x in xs:
        if not x:return 0.
        a,b=math.frexp(float(x));mant*=a;ex+=b
    for x in divisors:
        a,b=math.frexp(float(x));mant/=a;ex-=b
    try:return finite(math.ldexp(mant,ex))
    except OverflowError:raise ValueError('Result is outside floating-point range. Change units before fitting.') from None

def _level(value):
    """Parse a bounded decimal/ratio before choosing the numerical origin."""
    if type(value) not in (float,int,str):raise ValueError('Expected a numerical coordinate or effect.')
    t=str(value).strip()
    if len(t)>512:raise ValueError('Ordered coordinate/effect exceeds the 512-character input limit.')
    if re.fullmatch(r'[+-]?\d+/[+-]?\d+',t,re.ASCII):
        a,b=map(int,t.split('/'))
        if not b:raise ValueError('Zero denominator in ordered coordinate/effect.')
        return Fraction(a,b)
    if not re.fullmatch(r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?',t,re.ASCII):raise ValueError('Expected a finite decimal or integer ratio.')
    if 'e' in t.lower() and abs(int(t.lower().split('e')[1]))>1024:raise ValueError('Ordered coordinate/effect exceeds the supported decimal exponent range (±1024).')
    return Fraction(t)

def _binary(x):
    try:v=float(x)
    except OverflowError:return None
    return v if math.isfinite(v) and (v or not x) else None

def _decimal_level(value):
    with localcontext() as ctx:
        ctx.prec=max(48,(value.numerator.bit_length()+value.denominator.bit_length())*30103//100000+48)
        return format((Decimal(value.numerator)/Decimal(value.denominator)).normalize(),'E')

def _location(origin,offset):
    """Return ordinary JSON numbers unless they erase the relevant offset."""
    z=origin+offset
    f=_binary(z)
    if f is not None:
        err=abs(Fraction(str(f))-z)
        if not err or offset and err*10**13 <= abs(offset):return f
        if not offset and abs(z)<10**14:return f
    return _decimal_level(z)

def ordered(d,c):
    if isinstance(c,dict) and c.get('mode')=='phylogenetic_binary_ctmc':
        from workstation_binary_phylogeny import run
        return run(d,c)
    if isinstance(c,dict) and c.get('mode')=='phylogenetic_joint':
        from workstation_joint_tree import run
        return run(d,c)
    if isinstance(c,dict) and c.get('mode')=='phylogenetic_signal':
        from workstation_tree_signals import run
        return run(d,c)
    fields(d,('axis','effect','se','axis_unit','effect_unit','series_id'))
    continuous = isinstance(c,dict) and 'process_fit' in c
    fields(c,('initial_mean','initial_sd','process_fit' if continuous else 'process_variances','fit_prefix','independent_errors_confirmed'))
    for k in ('axis_unit','effect_unit','series_id'): name(d[k])
    if c.get('independent_errors_confirmed') is not True:
        raise ValueError('The likelihood requires conditionally independent measurement errors. Shared sample or LD covariance must be addressed before use.')
    if not isinstance(d['axis'],list):raise ValueError('axis must be a list of increasing positions.')
    n=len(d['axis'])
    if not 2<=n<=10000: raise ValueError('Select one ordered series of 2–10000 positions')
    axis=[_level(k) for k in d['axis']]
    if any(v<=u for u,v in zip(axis,axis[1:])):raise ValueError('Positions must increase strictly within one series; do not concatenate chromosomes or unrelated environments.')
    origin=axis[0]; shifts=[v-origin for v in axis]
    dx_exact=[Fraction(0)]+[v-u for u,v in zip(axis,axis[1:])]
    dx_numeric=[_binary(v) for v in dx_exact]
    def increment(q,i):
        if not q or i==0:return 0.
        dx=dx_numeric[i]
        inc=q*dx if dx is not None else None
        if inc is None or not math.isfinite(inc) or inc==0:
            inc=_binary(Fraction.from_float(q)*dx_exact[i])
        if inc is None or inc==0:raise ValueError('Process increment is outside binary64 after multiplying rate by exact coordinate spacing. Change units.')
        return inc
    if not isinstance(d['effect'],list) or not isinstance(d['se'],list) or len(d['effect'])!=n or len(d['se'])!=n:
        raise ValueError('effect and se must follow the coordinate axis')
    center=_level(c['initial_mean'])
    y=[]; rv=[]; represent={0.:Fraction(0)}
    for v,e in zip(d['effect'],d['se']):
        if (v is None)!=(e is None): raise ValueError('A missing observation must have both effect and se set to null')
        sd=None if e is None else num(e)
        if v is None:y.append(None)
        else:
            diff=_level(v)-center; vv=_binary(diff)
            if vv is None:raise ValueError('Centered measurement offset is outside binary64. Rescale effect and uncertainty in the same unit.')
            if vv in represent and diff!=represent[vv]:
                raise ValueError('Distinct centered measurements collapse to one binary64 value. Change the working origin or analyze the contrast in physically meaningful units.')
            represent[vv]=diff;y.append(vv)
        if sd is not None and (sd<=0 or finite(sd*sd)==0): raise ValueError('Measurement variance must be strictly positive and representable; rescale the effect.')
        rv.append(None if sd is None else sd*sd)
    if all(a is None for a in y):raise ValueError('No observations.')
    mu=0.; sd0=num(c['initial_sd'])
    if sd0<0 or (sd0 and finite(sd0*sd0)==0): raise ValueError('Invalid initial SD; use representable units')
    prefix=integer(c['fit_prefix'],0,n,'fit_prefix')
    rate_fit=None
    if continuous:
        from workstation_rate_likelihood import fit
        # Only training observations enter the dense covariance. Fixed/grid filtering uses
        # exact adjacent spacings even if two far-away absolute coordinates round together.
        x=[0.]*n;previous=None
        for i in range(prefix):
            if y[i] is None:continue
            xi=_binary(shifts[i])
            if xi is None or previous is not None and xi<=previous:
                raise ValueError('Training coordinates cannot be distinguished in the dense covariance after exact centering. Use a fixed/grid rate or change the working units.')
            previous=xi;x[i]=xi
        q,rate_fit=fit(x,y,rv,mu,sd0,prefix,c['process_fit'])
        grid=sorted(set([q,*rate_fit['bounds']]))
    else:
        grid=c['process_variances']
    if not isinstance(grid,list) or not 1<=len(grid)<=64:raise ValueError('Supply 1–64 variance rates in effect_unit²/axis_unit')
    grid=[num(q) for q in grid]
    if min(grid)<0 or len(set(grid))!=len(grid):raise ValueError('Variance candidates must be nonnegative and distinct.')
    if len(grid)>1 and (prefix<2 or sum(a is not None for a in y[:prefix])<2):
        raise ValueError('Data-driven selection needs at least two observed training positions.')
    def filt(q,stop,save=False):
        m,p=mu,sd0*sd0; scores=[]; rows=[]
        for i in range(stop):
            inc=increment(q,i)
            pred=finite(p+inc); prior=m; nll=z=None;p=pred
            if y[i] is not None:
                # S can exceed the float range even if its log, the posterior,
                # and the standardized innovation are all representable.
                r=rv[i]; scale=max(p,r); denom=p/scale+r/scale
                sigma=math.sqrt(scale)*math.sqrt(denom);resid=y[i]-m
                z=finite(resid/sigma if math.isfinite(resid) else y[i]/sigma-m/sigma)
                nll=finite(.5*(math.log(2*math.pi)+math.log(scale)+math.log(denom))+(.5*z)*z);scores.append(nll)
                m=finite(_product((r,m),(scale,denom))+_product((p,y[i]),(scale,denom)))
                # Algebraically equivalent to the Joseph update, without subtracting similar variances.
                post=min(p,r)/denom
                if p and not post:raise ValueError('Filtered variance underflows; rescale the outcome.')
                p=post
            if save: rows.append(dict(position=_location(origin,shifts[i]),observed=y[i] is not None,predicted_mean=prior,predicted_variance=pred,filtered_mean=m,filtered_variance=p,standardized_innovation=z,predictive_nll=nll))
        return math.fsum(scores),rows
    path=[{'variance_rate':q,'training_nll':filt(q,prefix)[0]} for q in sorted(grid)]
    chosen=rate_fit['candidate'] if continuous else min(path,key=lambda a:a['training_nll'])['variance_rate']
    if continuous:
        # Verify the independent spectral and sequential formulations at all reported comparison points.
        by_rate={r['variance_rate']:r['training_nll'] for r in path}
        margins=[rate_fit['lower_endpoint_loss_relative_to_candidate'],rate_fit['upper_endpoint_loss_relative_to_candidate']]
        for endpoint,margin in zip(rate_fit['bounds'],margins):
            diff=by_rate[endpoint]-by_rate[chosen]
            rounding=128*np.finfo(float).eps*prefix*max(1.,abs(by_rate[endpoint]),abs(by_rate[chosen]))
            if abs(diff-margin)>rounding+1e-8*max(1.,abs(margin)):
                raise ValueError('Training likelihood disagrees between covariance and filtering calculations. Rescale coordinates or use a descriptive grid.')
    _,rows=filt(chosen,n,True)
    sm,mv=rows[-1]['filtered_mean'],rows[-1]['filtered_variance']
    for i in range(n-1,-1,-1):
        a=rows[i]
        if i<n-1:
            b=rows[i+1]; prior=b['predicted_variance']; v=a['filtered_variance']
            # Var(state_i | state_i+1,y_1:i) + gain² Var(state_i+1 | y_1:n)
            inc=increment(chosen,i+1)
            sm=(finite(_product((inc,a['filtered_mean']),(prior,))+_product((v,sm),(prior,)))
                if prior else a['filtered_mean'])
            mv=finite(_product((v,inc),(prior,))+_product((v,v,mv),(prior,prior))) if prior else 0.
        a.update(smoothed_mean=sm,smoothed_variance=mv)
    losses=[a['predictive_nll'] for a in rows[prefix:] if a['observed']]
    # A large distance from the *first* point must not merge distinct exported
    # coordinates either. The filter has already propagated their exact adjacent spacing.
    rendered=[_binary(v) for v in axis]; shift_rendered=[_binary(v) for v in shifts]
    unresolved_offsets=set()
    for i in range(1,n):
        p,u=rendered[i-1:i+1]
        if p is not None and u is not None and p>=u:
            rows[i-1]['position']=_decimal_level(axis[i-1]);rows[i]['position']=_decimal_level(axis[i])
        p,u=shift_rendered[i-1:i+1]
        if p is not None and u is not None and p>=u:unresolved_offsets.update((i-1,i))
    centered_axis=any(type(a['position']) is str for a in rows)
    centered_effect=False
    for i,a in enumerate(rows):
        xoff=shift_rendered[i]
        a['position_offset_from_origin']=xoff if xoff is not None and i not in unresolved_offsets else _decimal_level(shifts[i])
        if centered_axis:a['position_exact']=str(axis[i])
        a['observed_value']=d['effect'][i]
        a['observed_offset_from_origin']=y[i]
        if y[i] is not None and isinstance(_location(center,Fraction(str(y[i]))),str):centered_effect=True
        for key in ('predicted_mean','filtered_mean','smoothed_mean'):
            off=a[key];a[key+'_offset_from_origin']=off
            a[key]=_location(center,Fraction(str(off)))
            if isinstance(a[key],str):centered_effect=True
    out=dict(summary={'series':d['series_id'],'variance_rate':chosen,'effect_unit':d['effect_unit'],'axis_unit':d['axis_unit'],'selection':'fixed' if len(grid)==1 else 'training-prefix grid maximum likelihood','validation_observations':len(losses),'mean_validation_predictive_nll':math.fsum(losses)/len(losses) if losses else None,'uncertainty':'Conditional on chosen variance rate; smoothing uses future observations.'},tables={'trajectory':rows,'training_likelihood':path})
    out['summary'].update(axis_origin_exact=str(origin),effect_origin_exact=str(center),
                          plot_centered_axis=centered_axis,plot_centered_effect=centered_effect)
    if continuous:
        out['summary'].update(selection='bounded continuous training-prefix likelihood',rate_optimization=rate_fit)
        out['execution_status']='complete' if rate_fit['search_complete'] else 'partial'
        out['tables']['rate_search']=[rate_fit]
    else:
        scores=[v['training_nll'] for v in path];best=min(scores)
        out['summary']['grid_minimizers']=[v['variance_rate'] for v in path if v['training_nll']==best]
        out['summary']['grid_boundary']=('fixed' if len(path)==1 else 'lower' if chosen==path[0]['variance_rate'] else 'upper' if chosen==path[-1]['variance_rate'] else 'interior')
    return out

def _rms(values):
    if not np.isfinite(values).all():raise ValueError('Residual exceeds floating-point range; rescale measurement units.')
    largest=float(np.max(np.abs(values))) if len(values) else 0.
    return finite(largest*math.sqrt(float(np.mean((values/largest)**2)))) if largest else 0.


def _lasso_fit(tr,target,frac,tol,it,allow_unmeasured):
    """Normalize and fit only these training observations, without an intercept."""
    count,p=tr.shape
    scale=np.max(np.abs(tr),axis=0); measured=scale>0
    if not allow_unmeasured and not np.all(measured):
        raise ValueError('Zero training column: remove the unmeasured feature or change the design.')
    amp=float(np.max(np.abs(target))) or 1.
    coef=np.zeros(p)
    if not np.any(measured):
        return coef,scale,dict(converged=True,iterations=0,max_kkt_residual=0.,scaled_objective=.5*float(np.mean((target/amp)**2)),scaled_penalty=0.,scaled_lambda_max=0.,measurement_scale=amp,unmeasured_columns=p)
    raw=tr[:,measured]; rms=scale[measured]*np.sqrt(np.mean((raw/scale[measured])**2,axis=0))
    if not np.all(rms>0):raise ValueError('Training RMS cannot be represented; rescale the operator.')
    scale[measured]=rms;B=raw/rms;v=target/amp
    lmax=float(np.max(np.abs(B.T@v/count)));penalty=frac*lmax
    if lmax and not penalty:raise ValueError('Selected penalty underflows; use a larger fraction.')
    lipschitz=float(np.sum(B*B)/count);u=np.zeros(len(rms));z=u.copy();accel=1.
    for step in range(1,it+1):
        g=B.T@(B@z-v)/count; w=z-g/lipschitz
        nxt=np.sign(w)*np.maximum(np.abs(w)-penalty/lipschitz,0)
        newaccel=(1+math.sqrt(1+4*accel*accel))/2
        z=nxt+(accel-1)/newaccel*(nxt-u);accel=newaccel;u=nxt
        residual=B@u-v;grad=B.T@residual/count
        kkt=float(np.max(np.where(u!=0,np.abs(grad+penalty*np.sign(u)),np.maximum(0,np.abs(grad)-penalty))))
        if kkt<=tol*lmax:break
    coef[measured]=[_product((ui,amp),(si,)) for ui,si in zip(u,rms)]
    if np.any((u!=0)&(coef[measured]==0)):raise ValueError('Nonzero coefficient underflow; rescale the operator.')
    return coef,scale,dict(converged=kkt<=tol*lmax,iterations=step,max_kkt_residual=kkt,
        scaled_objective=.5*float(np.mean(residual*residual))+penalty*float(np.sum(np.abs(u))),
        scaled_penalty=penalty,scaled_lambda_max=lmax,measurement_scale=amp,unmeasured_columns=int((~measured).sum()))


def sparse(d,c):
    """Fixed penalty or leave-one-training-block-out tuning with an untouched outer block set.

    B is the supplied no-intercept operator divided by its training column RMS,
    v is the response divided by its training maximum absolute value. The
    zero-solution KKT threshold is lambda_max=||B'v/n||_infinity. A candidate
    rho always means rho*lambda_max of that fit, never that of a parent fold.
    Blocks receive equal importance; dispersion of overlapping validation runs
    is descriptive and is not a confidence interval for generalization error.
    """
    if not isinstance(c,dict):raise ValueError('Supply named reconstruction settings.')
    mode=c.get('lambda_selection','manual')
    if mode not in ('manual','blocked_cv'):raise ValueError('lambda_selection must be manual or blocked_cv.')
    auto=mode=='blocked_cv'
    req={'operator','feature_ids','measurements','holdout_rows','measurement_unit'}
    fields(d,req|({'row_blocks'} if auto else set()))
    base={'tolerance','max_iterations'}
    if auto:
        if not base<=set(c) or set(c)-base-{'lambda_selection','lambda_fractions','selection_rule'}:
            raise ValueError('blocked_cv accepts tolerance, max_iterations, lambda_fractions and selection_rule; omit the manual lambda_fraction.')
    else:fields(c,base|{'lambda_fraction'}|({'lambda_selection'} if 'lambda_selection' in c else set()))
    unit=name(d['measurement_unit']);ids=d['feature_ids'];op=d['operator']
    if not isinstance(ids,list) or not 1<=len(ids)<=512 or len(set(name(x) for x in ids))!=len(ids):raise ValueError('Provide distinct feature_ids (1–512).')
    if not isinstance(op,list) or not 2<=len(op)<=8192:raise ValueError('Supply a finite measurement matrix (2–8192 rows).')
    n,p=len(op),len(ids);it=integer(c['max_iterations'],1,5000,'max_iterations');tol=num(c['tolerance'])
    if not 0<tol<1:raise ValueError('tolerance must lie in (0,1).')
    if n*p>1000000 or n*p*it>150000000:raise ValueError('Reduce the selected region or iteration budget.')
    hold=d['holdout_rows']
    if not isinstance(hold,list) or any(type(i)!=int or not 0<=i<n for i in hold) or len(set(hold))!=len(hold) or len(hold)>=n:raise ValueError('holdout_rows must be distinct zero-based row indices; training rows are required.')
    train=np.ones(n,bool);train[hold]=False
    tables={};selection=dict(lambda_selection=mode)
    if auto:
        labels=d['row_blocks']
        if not isinstance(labels,list) or len(labels)!=n or any(not isinstance(b,str) or name(b)!=b.strip() for b in labels):
            raise ValueError('Supply a nonempty, unpadded block label for each row.')
        blocks=np.asarray(labels); groups=sorted(set(blocks[train]));outer=set(blocks[~train])
        if not hold or not 2<=len(groups)<=10 or outer&set(groups):
            raise ValueError('Hold out entire prespecified blocks; provide 2–10 other complete blocks for inner validation.')
        grid=c.get('lambda_fractions',[1.,.5,.25,.125,.0625,.03125])
        if not isinstance(grid,list) or not 2<=len(grid)<=16:raise ValueError('Supply 2–16 distinct penalty fractions.')
        grid=sorted((num(r) for r in grid),reverse=True)
        if len(set(grid))!=len(grid) or not all(0<f<=1 for f in grid):raise ValueError('lambda_fractions must be distinct and lie in (0,1].')
        rule=c.get('selection_rule','minimum')
        if rule not in ('minimum','one_se'):raise ValueError('selection_rule must be minimum or one_se.')
        if (n-len(hold))*p*it*(1+(len(groups)-1)*len(grid))>150000000:
            raise ValueError('Inner-fold work budget exceeded. Reduce candidate count, features, region size or iteration cap.')
    else:
        frac=num(c['lambda_fraction'])
        if not 0<frac<=1:raise ValueError('lambda_fraction must be in (0,1].')
    A=np.stack([vector(row,p,'operator row') for row in op]);y=vector(d['measurements'],n,'measurements')
    if auto:
        trace=[]; scores=[]
        for f in grid:
            errors=[];ok=True
            for group in groups:
                valid=train&(blocks==group);inner=train&~valid
                beta,_,fit=_lasso_fit(A[inner],y[inner],f,tol,it,True)
                score=_rms(A[valid]@beta-y[valid]); errors.append(score);ok=ok and fit['converged']
                trace.append(dict(block=str(group),lambda_fraction=f,training_rows=int(inner.sum()),validation_rows=int(valid.sum()),
                                 block_rmse=score,**fit))
            mx=max(errors);rat=np.asarray(errors)/mx if mx else np.zeros(len(errors))
            risk=finite(float(rat.mean())*mx);se=finite(float(rat.std(ddof=1)/math.sqrt(len(errors)))*mx)
            scores.append(dict(lambda_fraction=f,mean_block_rmse=risk,descriptive_se=se,all_folds_converged=bool(ok)))
        tables.update(inner_fold_results=trace,penalty_candidates=scores)
        selection.update(selection_rule=rule,inner_blocks=len(groups),outer_blocks=len(outer),grid_source='user' if 'lambda_fractions' in c else 'prespecified_geometric_halving',validation_target='Mean of per-block RMSE, equally weighting prespecified training blocks. SE is fold SD / sqrt(K), a descriptive selection heuristic, not an inferential standard error.')
        if not all(row['all_folds_converged'] for row in scores):
            return dict(execution_status='partial',summary=dict(**selection,converged=False,measurement_unit=unit,holdout_rmse=None,lambda_fraction=None,reason='Some inner fits missed the KKT tolerance. No penalty was chosen and the outer holdout was not scored.'),tables=tables)
        best=min(scores,key=lambda row:row['mean_block_rmse'])
        frac=best['lambda_fraction']
        if rule=='one_se':
            frac=next(row['lambda_fraction'] for row in scores if row['mean_block_rmse']-best['mean_block_rmse']<=best['descriptive_se'])
        selection.update(minimum_risk_fraction=best['lambda_fraction'],selected_at_grid_boundary=frac in (grid[0],grid[-1]))
    beta,scale,fit=_lasso_fit(A[train],y[train],frac,tol,it,auto)
    if auto and not fit['converged']:
        return dict(execution_status='partial',summary=dict(**selection,**fit,lambda_fraction=frac,measurement_unit=unit,holdout_rmse=None,reason='All-training refit missed the KKT tolerance; outer holdout not scored.'),tables=tables)
    pred=A@beta
    if not np.isfinite(pred).all():raise ValueError('Rescale measurement or feature units before fitting.')
    rmse=_rms(pred[hold]-y[hold]) if hold else None
    tables.update(coefficients=[dict(feature=id_,coefficient=float(b),training_rms=float(v)) for id_,b,v in zip(ids,beta,scale)],
                  predictions=[dict(row=i,predicted=float(pred[i]),observed=float(y[i]),held_out=not bool(train[i])) for i in range(n)])
    return dict(execution_status='complete' if fit['converged'] else 'partial',summary=dict(**selection,**fit,lambda_fraction=frac,holdout_rmse=rmse,measurement_unit=unit,scope='Outer holdout RMSE weights rows equally. Penalized coefficients are not probabilities; correlated features may be interchangeable.'),tables=tables)

def entry(zh,en,question,qe,inputs,formula,scope,title,url,ex,c,fn):
    return dict(title_zh=zh,title_en=en,question=question,question_en=qe,inputs=inputs,formula=formula,scope=scope,references=[dict(title=title,url=url)],example=dict(payload=ex,config=c),run=fn)
WORKBENCH={
'ordered_effect_filter':entry('有序效应：滤波与平滑','Ordered effects: filtering and smoothing','在给定测量误差下，有序效应的变化有多大？','How much does an ordered effect vary after accounting for measurement error?',['axis: positions within a single ordered series; effect and se: estimates and standard errors (paired nulls for missing observations).','Specify a prior mean and SD at the first coordinate; choose one process variance or compare candidates on an observed training prefix.'],r'x_i=x_{i-1}+\eta_i,\quad \eta_i\sim N(0,q\Delta_i),\quad y_i\mid x_i\sim N(x_i,s_i^2)','Independent observation errors. Filtered states use current and past data; smoothed states also use future observations.','Kalman (1960); linear filtering','https://doi.org/10.1115/1.3662552',dict(axis=[0,1,2,5,7,8],effect=['1/4',0.4,None,0.8,1.2,0.9],se=[0.2,0.3,None,0.3,0.4,0.3],axis_unit='day',effect_unit='cm',series_id='synthetic trait'),dict(initial_mean=0,initial_sd=1,process_variances=[0,0.01,0.1],fit_prefix=4,independent_errors_confirmed=True),ordered),
'sparse_operator_recovery':entry('已知测量矩阵的稀疏重建','Sparse linear reconstruction','测量矩阵中哪些分量能重建留出的观测？','Which sparse coefficients predict held-out measurements?',['operator: measurement rows × feature columns; measurements: one response per row. No implicit intercept.','feature_ids: column identifiers; holdout_rows: zero-based, distinct test row indices.'],r'\min_u\ \|Bu-v\|_2^2/(2n)+\lambda\|u\|_1','Training column RMS and response scale are saved for back-transformation. A successful optimization does not establish unique sparse recovery under LD.','Candès, Romberg & Tao; stable sparse recovery','https://doi.org/10.1002/cpa.20124',dict(operator=[[1,1],[1,-1],[-1,1],[-1,-1],[1,0]],feature_ids=['A','B'],measurements=[3,1,-1,-3,2],holdout_rows=[4],measurement_unit='cm'),dict(lambda_fraction=.05,tolerance=1e-8,max_iterations=500),sparse)}

_SPARSE=WORKBENCH['sparse_operator_recovery']
_TREE=WORKBENCH['ordered_effect_filter']
_TREE['extended_example_file']='docs/examples/phylogenetic_signal.json'
_TREE['inputs'].append('Tree mode: fixed rooted topology, branch lengths, per-trait diffusion rates and root priors; tip means with measurement variances. Traits are fitted separately.')
_TREE['references'].extend([dict(title='Felsenstein (1973): continuous traits on a phylogeny',url='https://pmc.ncbi.nlm.nih.gov/articles/PMC1762641/'),dict(title='Ho & Ané (2014): linear-time Gaussian pruning on a tree',url='https://pubmed.ncbi.nlm.nih.gov/24500037/')])
_SPARSE['inputs'].append('Optional blocked selection: set lambda_selection=blocked_cv, supply row_blocks and hold out whole blocks. Remove manual lambda_fraction. Use minimum or one_se; supply a fraction grid or use the six declared geometric ratios from 1 to 1/32.')
_SPARSE['formula']+=r',\quad \lambda_f=\rho\|B_f^\top v_f/n_f\|_\infty,\quad R(\rho)=K^{-1}\sum_{g=1}^K \sqrt{n_g^{-1}\sum_{i\in g}(y_i-\hat y_i^{(-g)})^2}'
_SPARSE['references'].extend([
    dict(title='Friedman, Hastie & Tibshirani (2010): regularization paths',url='https://doi.org/10.18637/jss.v033.i01'),
    dict(title='glmnet authors: minimum-error and one-standard-error selection',url='https://glmnet.stanford.edu/reference/cv.glmnet.html')])

_TREE['inputs'].append('For a bounded continuous training variance fit, replace process_variances with process_fit containing bounds, objective_tolerance (in nats) and max_intervals. Inspect rate_search for boundary selection and the achieved global objective gap. A flat grid or zero boundary is not proof of a constant biological effect.')
_TREE['inputs'].append('For coordinates and effects with a large baseline, quote input decimals or integer ratios. The filter subtracts the first coordinate and the prior mean before converting to binary64. Results retain the original coordinates, measured values and the fitted offsets; on the chart Δ denotes a difference from the stated origin.')
_TREE['references'].append(dict(title='Shephard & Harvey (1990): zero-boundary variance estimation in the local level model',url='https://doi.org/10.1111/j.1467-9892.1990.tb00062.x'))

_TREE['inputs'].append('Binary tree mode: fix the meaning of absence and presence, a rooted topology, branch-length units, root priors, directional rates, and per-tip calibrated or unknown calls.')
_TREE['references'].extend([dict(title='Felsenstein (1981): phylogenetic pruning',url='https://pubmed.ncbi.nlm.nih.gov/7288891/'),dict(title='Minin & Suchard (2008): labeled Markov transitions',url='https://doi.org/10.1007/s00285-007-0120-8')])
