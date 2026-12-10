"""Detect prespecified weak profile patterns against independent blank profiles."""
from decimal import Decimal, localcontext
from fractions import Fraction
import math

from scipy.special import betainc, betaln, hyp2f1

from regional_signal_contrasts import rat, bounded
from workstation_covariance_certificate import fixed_gaussian

SOURCES = [
    ("Scharf & Friedlander, Matched subspace detectors (1994)", "https://doi.org/10.1109/78.301849"),
    ("Student, The probable error of a mean (1908)", "https://doi.org/10.1093/biomet/6.1.1"),
    ("Holm, A simple sequentially rejective multiple test procedure (1979)", "https://www.jstor.org/stable/4615733"),
    ("Hemerik & Goeman, Exact testing with random permutations (2018)", "https://doi.org/10.1007/s11749-017-0571-1"),
]
REFERENCES = [{"method":"mathematical reference","title":t,"url":u} for t,u in SOURCES]
def formula(key, expression, meaning, symbols, units, anchor, ref):
    return {"id":"blank."+key, "latex":expression, "meaning":meaning,"symbols":symbols,"units":units,
            "assumptions":["The target and control profiles have the same measurement definition and oriented axes.",
                           "The comparison and all template weights are fixed independently of the target and calibration samples."],
            "reference_urls":[SOURCES[j][1] for j in ref],"source_anchors":["workstation_blank_detection.py:"+anchor]}

FORMULAS = [
    formula("projection",r"x_{im}=w_m^Ty_i/\|w_m\|_1","Signed response of profile i to fixed linear filter m.",
            {"w":"finite, prespecified signed weights","y":"profile on common measurement axes"},"Original common score unit","analyze",[0]),
    formula("exchangeable",r"Z_{im}^2=\frac{(Nx_{im}-\sum_k x_{km})^2}{N\sum_k x_{km}^2-(\sum_k x_{km})^2},\quad M_i=\max_m Z_{im}^2,\quad p_G=\frac{\sum_i 1[M_i\ge M_0]}N",
            "Under the joint exchangeable null every profile is scored by the same pooled rule. Ties count against rejection and constant columns give zero.",
            {"N":"one target plus K blank profiles","i=0":"target","m":"prespecified filter family"},"Dimensionless family tail probability","rank_family",[3]),
    formula("predictive_t",r"T_m=\frac{x_{0m}-\bar x_{Bm}}{s_{Bm}\sqrt{1+1/K}}\sim t_{K-1}",
            "Predictive reference for one future null projection and K independent, identically distributed Gaussian blank projections; the null mean and variance are unknown.",
            {"s":"unbiased sample SD from blanks only","B":"blank group","K":"number of independent blanks"},"t is dimensionless; prediction SE has the original score unit","student_tail",[1]),
    formula("holm",r"p^{adj}_{(j)}=\min(1,\max_{i\le j}(m-i+1)p_{(i)})",
            "Step-down adjustment for the fixed family using valid marginal tests. Untestable directions remain in the declared family.",
            {"m":"all prespecified directions","(i)":"ascending marginal p-value rank"},"Dimensionless","holm",[2]),
    formula("resolution",r"\eta_{b\mid a}=1-\frac{(a^T\Sigma^{-1}b)^2}{(a^T\Sigma^{-1}a)(b^T\Sigma^{-1}b)}",
            "Fraction of the candidate's whitened signal energy outside the alternative candidate line when amplitudes are free. Requires declared forward responses and a positive definite noise metric.",
            {"a,b":"separately specified expected response shapes","Sigma":"externally specified noise covariance in oriented measurement axes"},"Dimensionless; zero means identical lines","geometry",[0]),
]

def text_field(value, name):
    if not isinstance(value,str) or not value.strip() or len(value)>1200:
        raise ValueError(f"Supply a nonempty {name}")
    return value

def vec(seq, n, label):
    if not isinstance(seq,list) or len(seq)!=n:
        raise ValueError(f"{label} must have one observed value per named axis")
    return [rat(x) for x in seq]

def records(items, n, lower, upper, label):
    if not isinstance(items,list) or not lower<=len(items)<=upper:
        raise ValueError(f"{label} requires {lower} to {upper} records")
    result={}
    for item in items:
        if not isinstance(item,dict) or set(item)!={"id","values"}:
            raise ValueError(f"{label} records need an id and values")
        key=text_field(item["id"],label+" ID")
        if key in result:
            raise ValueError(f"Duplicate {label} ID")
        result[key]=vec(item["values"],n,label)
    return result

def scaled(x):
    with localcontext() as ctx:
        ctx.prec=18
        return format(Decimal(x.numerator)/Decimal(x.denominator),".16E") if x else "0E+0"

def geometry(config,n):
    if config is None:
        return []
    keys={"response_shapes","noise_covariance","covariance_source","shape_source","prespecified"}
    if not isinstance(config,dict) or set(config)!=keys or config["prespecified"] is not True or n>12:
        raise ValueError("Resolution geometry needs 2–12 prespecified responses, their sources and an external covariance on at most 12 axes")
    for k in ("covariance_source","shape_source"):
        text_field(config[k],k)
    shapes=records(config["response_shapes"],n,2,12,"response shape")
    if any(not any(x) for x in shapes.values()):
        raise ValueError("Each forward response must be nonzero")
    data=config["noise_covariance"]
    if not isinstance(data,list) or len(data)!=n:
        raise ValueError("Supply a covariance with rows and columns in condition_ids order")
    cov=[vec(row,n,"noise covariance") for row in data]
    if any(cov[i][j]!=cov[j][i] for i in range(n) for j in range(i)):
        raise ValueError("The resolution covariance must be symmetric")
    rows=[]
    names=list(shapes)
    energies={k:fixed_gaussian(cov,v)[1] for k,v in shapes.items()}
    for j,k in enumerate(names):
        for h in names[:j]:
            summed=[x+y for x,y in zip(shapes[h],shapes[k])]
            cross=(fixed_gaussian(cov,summed)[1]-energies[h]-energies[k])/2
            unique=1-cross**2/(energies[h]*energies[k])
            rows.append({"left":h,"right":k,"unique_information_fraction_exact":str(unique),
                         "unique_information_fraction":scaled(unique),"indistinguishable_up_to_gain":unique==0})
    return rows

def validate(payload,config=None):
    if config not in (None,{}) or not isinstance(payload,dict) or set(payload)!={"blank_calibration"}:
        raise ValueError("Blank calibration uses only the named design inside its payload")
    b=payload["blank_calibration"]
    required={"condition_ids","weights","target_profile","blank_profiles","target_id","template_source","blank_source",
              "score_unit","design","fixed_before_target","templates_independent_of_blanks","exchangeable_confirmed","alpha"}
    if not isinstance(b,dict) or not required<=set(b) or set(b)-required-{"gaussian_independent_confirmed","resolution_geometry"}:
        raise ValueError("Check the required blank calibration fields and evidence declarations")
    for k in ("fixed_before_target","templates_independent_of_blanks","exchangeable_confirmed"):
        if b[k] is not True: raise ValueError(f"Design must confirm {k}")
    gauss=b.get("gaussian_independent_confirmed",False)
    if type(gauss) is not bool: raise ValueError("Gaussian design confirmation must be boolean")
    for k in ("score_unit","template_source","blank_source","target_id"):
        text_field(b[k],k)
    if b["design"] not in ("auto","exchangeable_rank","gaussian_fixed_projection"):
        raise ValueError("Unknown blank calibration design")
    mode=("gaussian_fixed_projection" if gauss else "exchangeable_rank") if b["design"]=="auto" else b["design"]
    if mode=="gaussian_fixed_projection" and not gauss:
        raise ValueError("Student prediction requires independent identically distributed Gaussian null projections")
    alpha=rat(b["alpha"])
    if not 0<alpha<1: raise ValueError("alpha must lie strictly inside (0,1)")
    axes=b["condition_ids"]
    if not isinstance(axes,list) or not 1<=len(axes)<=128 or any(not isinstance(k,str) or not k.strip() for k in axes) or len(set(axes))!=len(axes):
        raise ValueError("Supply 1–128 distinct condition IDs on common units")
    n=len(axes)
    weights=records(b["weights"],n,1,32,"template")
    blanks=records(b["blank_profiles"],n,2,4095,"blank")
    if b["target_id"] in blanks: raise ValueError("The target cannot also be a calibration blank")
    if n*len(weights)*(len(blanks)+1)>600000: raise ValueError("Too many profile–template terms in a single region")
    if any(not any(w) for w in weights.values()): raise ValueError("A template has zero length")
    target=vec(b["target_profile"],n,"target")
    return b,mode,alpha,weights,blanks,target,geometry(b.get("resolution_geometry"),n)

def rank_family(columns):
    scores=[]
    for xs in columns:
        n=len(xs); total=sum(xs); den=n*sum(x*x for x in xs)-total*total
        scores.append([(n*x-total)**2/den if den else Fraction(0) for x in xs])
    maxima=[max(row) for row in zip(*scores)]
    def rank(values):
        return Fraction(sum(v>=values[0] for v in values),len(values))
    return [rank(v) for v in scores],rank(maxima)

def student_tail(obs,blanks):
    k=len(blanks); total=sum(blanks); ss=k*sum(x*x for x in blanks)-total**2
    if ss==0:
        return None,None
    nu=k-1
    var=ss*(k+1)/(k*k*nu)
    t2=(k*obs-total)**2*nu/((k+1)*ss)
    x=nu/(nu+t2); a=nu/2; xf=float(x)
    prob=float(betainc(a,.5,xf))
    if prob>1e-250:
        return math.log(prob),scaled(var)
    # Preserve a log-tail even if its binary64 probability is unrepresentable.
    lx=math.log(x.numerator)-math.log(x.denominator)
    lp=a*lx-math.log(a)-betaln(a,.5)+math.log(hyp2f1(a,.5,a+1,xf))
    return float(lp),scaled(var)

def holm(values, *, log_scale=True):
    """Step down on the input scale. Ranks keep their exact rational arithmetic."""
    m=len(values)
    out=[None]*m
    ceiling=0. if log_scale else Fraction(1)
    running=-math.inf if log_scale else Fraction(0)
    for rank,(j,value) in enumerate(sorted(enumerate(values),key=lambda x:ceiling if x[1] is None else x[1])):
        if value is not None:
            adjusted=value+math.log(m-rank) if log_scale else value*(m-rank)
            running=max(running,min(ceiling,adjusted))
            out[j]=running
    return out

def prob_value(lp):
    if lp is None:return None
    if lp>-708:return math.exp(lp)
    exp10=math.floor(lp/math.log(10))
    return f"{math.exp(lp-exp10*math.log(10)):.11f}e{exp10:+d}"

def analyze(payload,config=None):
    b,mode,alpha,weights,blanks,target,pairs=validate(payload,config)
    profiles=[target,*blanks.values()]
    columns=[]
    for w in weights.values():
        scale=sum(map(abs,w))
        cols=[bounded(sum(x*y for x,y in zip(row,w))/scale) for row in profiles]
        columns.append(cols)
    minimum=Fraction(1,len(profiles)); k=len(blanks)
    exacts=adjusted_exacts=None; variances=[None]*len(columns)
    if mode=="exchangeable_rank":
        exacts,family=rank_family(columns)
        logps=[math.log(float(v)) for v in exacts]
        family_log=math.log(float(family))
        adjusted_exacts=holm(exacts,log_scale=False)
        adj=[math.log(float(v)) for v in adjusted_exacts]
    else:
        results=[student_tail(xs[0],xs[1:]) for xs in columns]
        logps,variances=zip(*results)
        family=None
        adj=holm(logps)
        family_log=min((lp for lp in adj if lp is not None),default=None)
    rows=[]
    for j,(key,xs) in enumerate(zip(weights,columns)):
        rows.append({"template_id":key,"contrast":scaled(xs[0]-sum(xs[1:])/k),"p_value":float(exacts[j]) if exacts is not None else prob_value(logps[j]),
                     "p_value_exact":str(exacts[j]) if exacts is not None else None,
                     "p_at_or_below_alpha_exact":exacts[j]<=alpha if exacts is not None else None,
                     "log_p_value":logps[j],"p_adjusted":float(adjusted_exacts[j]) if adjusted_exacts is not None else prob_value(adj[j]),
                     "p_adjusted_exact":str(adjusted_exacts[j]) if adjusted_exacts is not None else None,
                     "p_adjusted_at_or_below_alpha_exact":adjusted_exacts[j]<=alpha if adjusted_exacts is not None else None,"log_p_adjusted":adj[j],
                     "predictive_variance":variances[j],
                     "status":"uncalibrated_zero_blank_variance" if logps[j] is None else "evaluated"})
    tiny=alpha<minimum
    summary={"mode":mode,"design":mode,"requested_design":b["design"],"blank_count":k,"template_count":len(rows),
             "family_p_value":float(family) if family is not None else prob_value(family_log),
             "family_at_or_below_alpha_exact":family<=alpha if family is not None else None,"family_log_p":family_log,"family_p_exact":str(family) if family is not None else None,
             "minimum_rank_p":str(minimum),"rank_can_reach_alpha":not tiny,"minimum_blanks_for_rank_alpha":math.ceil(1/alpha)-1,
             "alpha":str(alpha),"score_unit":b["score_unit"],"decision":"gaussian_external_design" if mode=="gaussian_fixed_projection" else "exchangeable_joint_null",
             "uncalibrated_templates":sum(lp is None for lp in logps)}
    return {"schema":"oryvia.blank_detection.v1","method_id":"matched_filter",
            "status":"complete" if all(lp is not None for lp in logps) else "partial","rows":rows,"summary":summary,
            "resolution_pairs":pairs,"formulas":FORMULAS,"references":REFERENCES,
            "assumptions":{"template_source":b["template_source"],"blank_source":b["blank_source"],
                           "resolution_sources":{k:b["resolution_geometry"][k] for k in ("shape_source","covariance_source")} if pairs else {},
                           "target_id":b["target_id"],"blank_ids":list(blanks),"condition_ids":b["condition_ids"],
                           "family_scope":"Joint null for the empirical maximum. Holm uses valid marginal nulls for individual tests."}}

def example():
    return {"method_id":"matched_filter","config":{},"payload":{"blank_calibration":{
        "design":"auto","target_id":"new-material","condition_ids":["condition_A","condition_B"],
        "target_profile":[2,3],"weights":[{"id":"shared","values":[1,1]},{"id":"contrast","values":[1,-1]}],
        "blank_profiles":[{"id":f"blank-{k}","values":v} for k,v in enumerate([[1,0],[-1,2],[0,1],[-1,-1],[0,-2],[1,-1]])],
        "alpha":"1/20","score_unit":"standardized contrast","fixed_before_target":True,
        "templates_independent_of_blanks":True,"exchangeable_confirmed":True,"gaussian_independent_confirmed":False,
        "template_source":"Prespecified sum and difference in an independent study design.",
        "blank_source":"Synthetic exchangeable controls matching the target measurement process.",
        "resolution_geometry":{"response_shapes":[{"id":"shape-A","values":[1,1]},{"id":"shape-B","values":[1,1]}],
            "noise_covariance":[[1,0],[0,1]],"prespecified":True,"shape_source":"Synthetic identical forward profiles.",
            "covariance_source":"External calibration in this example."}}}}
