"""Frequentist effect intervals by inversion of a prespecified tail-spending rule.

The arctangent spending rule is a transparent ORYVIA choice, not the
expected-width-optimal Pratt rule. Only the pivot supplies the coverage claim.
"""
import math
from scipy.optimize import brentq
from scipy.special import ndtri, log_ndtr, stdtr, betaln
from numeric_json import finite_scalar

URL="https://doi.org/10.1093/biomet/asy009"

def _name(x):
    if not isinstance(x,str) or not x.strip(): raise ValueError("Expected a nonempty identifier or unit.")
    return x.strip()

def _ids(xs):
    if not isinstance(xs,list) or not xs:raise ValueError("Supply the material IDs behind both estimates.")
    vals={_name(x) for x in xs}
    if len(vals)!=len(xs):raise ValueError("Repeated material ID within a cohort.")
    return vals

def _logsf(v,df):
    """Log P(T>v), v>0. Exact low-df formulae retain far tails beyond binary64 probability range."""
    if df is None:return float(log_ndtr(-v))
    if df==1:
        if v<=1:return math.log(math.atan2(1.,v))-math.log(math.pi)
        u=1/v
        return -math.log(v)-math.log(math.pi)+math.log(math.atan(u)/u)
    if df==2:
        h=math.hypot(v,math.sqrt(2.))
        return -2*math.log(h)-math.log1p(v/h)
    prob=float(stdtr(df,-v))
    if prob>1e-256:return math.log(prob)
    # Integrate the t density directly after scaling log(t/v) so the initial
    # log-integrand slope is -1. Its slope can only decrease; the remainder
    # past 45 is at most exp(-45). No p or v**2 needs to be represented.
    from scipy.integrate import quad
    logv=math.log(v); lr=2*logv-math.log(df)
    log1pr=(lr+math.log1p(math.exp(-lr)) if lr>=0 else math.log1p(math.exp(lr)))
    b=(1/(1+math.exp(-lr)) if lr>=0 else math.exp(lr)/(1+math.exp(lr)))
    slope=(df+1)*b-1
    if slope<=0:raise ValueError("Could not resolve the Student t tail density.")
    def f(s):
        r=s/slope
        return math.exp(r-((df+1)/2)*math.log1p(b*math.expm1(2*r)))
    area=quad(f,0,45,epsabs=2e-15,epsrel=2e-14)[0]
    return logv-.5*math.log(df)-betaln(.5,.5*df)-.5*(df+1)*log1pr-math.log(slope)+math.log(area)

def _cdf_margin(v,df,log_target,half_minus_target):
    if v<.125:
        # Compare central mass with the distance of the target from 0.5.
        if df is None:mass=.5*math.erf(v/math.sqrt(2.))
        elif df==1:mass=math.atan(v)/math.pi
        else:
            # Integrate the even t density series; it converges rapidly on this
            # branch and avoids v²/df underflow for very large residual df.
            norm=math.exp(-.5*math.log(df)-betaln(.5,.5*df));term=1.;series=1.
            for j in range(1,16):
                term*=-.5*v*v*(1+(2*j-1)/df)/j
                series+=term/(2*j+1)
            mass=v*norm*series
        return half_minus_target-mass
    return _logsf(v,df)-log_target

def _radius(eq):
    bound=1.
    while eq(bound)>0:
        if bound>=float.fromhex('0x1.fffffffffffffp1023'):raise ValueError("No representable finite endpoint.")
        bound=min(2*bound,float.fromhex('0x1.fffffffffffffp1023'))
    return brentq(eq,0.,bound,xtol=math.ulp(0.),maxiter=1500)

def interval(x,se,center,scale,alpha,df):
    # Each positive radius solves decreasing survival(v) = increasing spending.
    # Manipulate the two tail allocations independently rather than subtracting from 1.
    def end(sign):
        def coordinate(v):
            q=se*v
            return x+sign*q if math.isfinite(q) else 2*(.5*x+sign*((.5*se)*v))
        def equation(v):
            theta=coordinate(v)
            # A bracket can cross the representable effect range even when its
            # root is within it. Continue monotonically with the boundary rule;
            # the final coordinate itself must remain finite.
            if not math.isfinite(theta):theta=math.copysign(float.fromhex('0x1.fffffffffffffp1023'),sign)
            d=sign*(center-theta)
            divisor=1. if math.isfinite(d) else 2.
            if divisor==2.:d=sign*(.5*center-.5*theta)
            target_angle=math.atan2(scale/divisor,d)
            # In the tiny-angle regime atan(h/d)/(h/d) differs from one by
            # less than a double ulp. Log the ratio before it underflows.
            log_angle=math.log(scale)-math.log(d)-math.log(divisor) if d>0 and target_angle<1e-8 else math.log(target_angle)
            log_target=math.log(alpha)+log_angle-math.log(math.pi)
            complement=math.atan2(scale/divisor,-d)/math.pi
            return _cdf_margin(v,df,log_target,(.5-alpha)+alpha*complement)
        ans=coordinate(_radius(equation))
        if not math.isfinite(ans) or ans==x:raise ValueError("Interval cannot be resolved at this effect scale; recenter and rescale.")
        return ans
    return end(-1),end(1)

def run(payload,config):
    if isinstance(config,dict) and config.get('mode')=='selective_interval':
        from workstation_selective_interval import run as selective_run
        return selective_run(payload,config)
    if not isinstance(payload,dict) or not isinstance(config,dict):raise ValueError("Expected named data and settings.")
    if set(payload)-{"effect_unit","rows","prior_materials","study_materials","source","reference_source"}:raise ValueError("Unknown interval input.")
    if set(config)-{"coverage","pivot","reference","center","scale","independence_confirmed","unselected_effects_confirmed","family","execution_backend","cpu_workers"}:raise ValueError("Unknown interval setting.")
    mode=config.get("execution_backend","auto");workers=config.get("cpu_workers",4)
    if mode not in ("auto","scalar","cpu","opencl") or type(workers)!=int or not 1<=workers<=24:raise ValueError("Choose auto, scalar, cpu or opencl; CPU worker budget must be 1–24.")
    if config.get("unselected_effects_confirmed") is not True:raise ValueError("Specify effects independently of the observed estimates.")
    unit=_name(payload.get("effect_unit"));source=_name(payload.get("source"));origin=_name(payload.get("reference_source"))
    m=finite_scalar(config.get("center"),"external center");h=finite_scalar(config.get("scale"),"external scale")
    level=finite_scalar(config.get("coverage"),"coverage")
    if not .5<level<1 or h<=0:raise ValueError("Coverage must be between .5 and 1; external scale must be positive.")
    pivot=config.get("pivot");ref=config.get("reference");family=config.get("family","pointwise")
    if pivot not in ("known_normal","student_t") or family not in ("pointwise","bonferroni"):raise ValueError("Declare a known normal or Student t pivot and an interval family.")
    if ref=="external_independent":
        if config.get("independence_confirmed") is not True or source==origin:raise ValueError("An independent external reference is required.")
        if _ids(payload.get("study_materials")) & _ids(payload.get("prior_materials")):raise ValueError("Shared material IDs: the reference is not independent.")
    elif ref!="prespecified" or any(k in payload for k in ("study_materials","prior_materials")) or "independence_confirmed" in config:
        raise ValueError("Use a fixed prespecified reference or explicitly document independent material sets.")
    rows=payload.get("rows")
    if not isinstance(rows,list) or not 1<=len(rows)<=5000:raise ValueError("Supply 1 to 5000 prespecified effects per request.")
    alpha=(1.-level)/(len(rows) if family=="bonferroni" else 1);out=[];ids=set();eligible=[]
    for row in rows:
        if not isinstance(row,dict) or set(row)-{"id","estimate","se","df"} or not {"id","estimate","se"}<=set(row):raise ValueError("Each effect needs id, estimate and se.")
        ident=_name(row["id"])
        if ident in ids:raise ValueError("Duplicate effect ID.")
        ids.add(ident)
        if pivot=="known_normal" and "df" in row:raise ValueError("Known-normal input does not accept degrees of freedom.")
        if row["estimate"] is None or row["se"] is None:
            out.append(dict(effect_id=ident,status="missing",backend="not_run",lower=None,upper=None));continue
        df=None if pivot=="known_normal" else finite_scalar(row.get("df"),"residual df")
        if df is not None and (df<=0 or not df.is_integer()):raise ValueError("Supply positive residual degrees of freedom for an exact t pivot.")
        x=finite_scalar(row["estimate"],"estimate");se=finite_scalar(row["se"],"standard error")
        if se<=0:raise ValueError("A positive sampling standard error is required.")
        if (mode!="scalar" and df is None and 1e-7<=alpha<=.2 and
                abs((x-m)/se)<=1e4 and 1e-4<=h/se<=1e4 and max(math.ulp(x),math.ulp(m))/se<=1e-9):
            eligible.append(len(out))
        out.append(dict(effect_id=ident,status="estimated",estimate=x,se=se,df=df))
    accelerated=0
    n=sum(i["status"]=="estimated" for i in out)
    meta=(dict(backend="scalar_reference",device="CPU",cpu_workers=1,
        fallback_reason=("Finite-df pivots use exact scalar inversion." if pivot=="student_t" else "Small batch, scalar request or inputs outside the certified batch range.")) if n else
        dict(backend="not_run",device=None,cpu_workers=0,reason="No complete estimate and standard error."))
    if eligible and (mode in ("cpu","opencl") or len(eligible)>=64):
        from workstation_acceleration import dispatch_normal, UnsupportedBatch
        xs=[out[i]["estimate"] for i in eligible];ss=[out[i]["se"] for i in eligible]
        try:
            lo,hi,meta=dispatch_normal(xs,ss,m,h,alpha,mode,workers)
        except UnsupportedBatch as e:
            meta["fallback_reason"]=str(e)
        else:
            for i,l,u in zip(eligible,lo,hi):out[i].update(lower=float(l),upper=float(u),backend=meta["backend"])
            accelerated=len(eligible)
    normal_q=-float(ndtri(alpha/2)) if n and pivot=="known_normal" else None
    qs={}
    for o in out:
        if o["status"]!="estimated":continue
        x,se,df=o["estimate"],o["se"],o["df"]
        if "lower" not in o:
            o["lower"],o["upper"]=interval(x,se,m,h,alpha,df)
            o["backend"]="scalar_reference"
        if df is not None and df not in qs:qs[df]=_radius(lambda v:_cdf_margin(v,df,math.log(alpha/2),.5-alpha/2))
        c=normal_q if df is None else qs[df]
        standard=(x-c*se,x+c*se)
        if not all(math.isfinite(v) for v in standard) or standard[0]==standard[1]:raise ValueError("Central reference interval exceeds the numerical range.")
        o.update(equal_tail_lower=standard[0],equal_tail_upper=standard[1])
    return dict(execution_status="complete" if n==len(rows) else "partial",
        summary=dict(estimated=n,requested=len(rows),effect_unit=unit,declared_coverage=level,per_effect_alpha=alpha,
            family=family,pivot=pivot,source=source,reference_source=origin,external_center=m,external_scale=h,
            requested_backend=mode,execution_backend=meta["backend"],accelerated_rows=accelerated,scalar_rows=n-accelerated,missing_rows=len(rows)-n,backend_details=meta,
            interpretation="Fixed-effect confidence under the declared pivot and independent spending rule. Not an EB posterior interval, a selective interval, or proof that the shrinkage fit is calibrated."),
        tables={"effect_intervals":out})

example={"payload":{"effect_unit":"cm/allele","source":"synthetic study","reference_source":"prespecified design","rows":[{"id":"A","estimate":0.18,"se":0.2,"df":22},{"id":"B","estimate":0.84,"se":0.2,"df":22}]},
         "config":{"coverage":0.9,"pivot":"student_t","reference":"prespecified","center":0,"scale":0.3,"unselected_effects_confirmed":True,"family":"pointwise","execution_backend":"auto","cpu_workers":4}}
WORKBENCH={"external_tail_intervals":dict(title_zh="固定效应的自适应置信区间",title_en="Adaptive confidence intervals for fixed effects",
    question="给定独立的参考信息，如何估计单个位点效应范围？",question_en="What can a fixed-effect interval say given independent reference information?",
    inputs=["effect_unit; rows: id, estimate, se, residual df for t; reference source, center, scale","Optional execution_backend: auto, scalar, cpu or opencl. Batch acceleration applies to known normal pivots only. cpu_workers is a maximum, not a required allocation."],scope="Frequentist pivot inversion; the reference changes the two tail allocations. Report the equal-tailed interval alongside it.",
    formula=r"w(\theta)=\tfrac12+\pi^{-1}\arctan((\theta-m)/h),\quad q_{\alpha w(\theta)}\le(\hat\beta-\theta)/s\le-q_{\alpha(1-w(\theta))}",
    references=[{"title":"Yu & Hoff (2018), Adaptive multigroup confidence intervals with constant coverage","url":URL}],example=example,run=run)}

