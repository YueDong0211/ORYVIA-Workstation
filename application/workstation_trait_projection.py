"""Train-only linear and Gaussian-kernel PCA, with a held-out dispersion audit."""
import hashlib
import json
import math
from collections import Counter
from decimal import Decimal, localcontext
from fractions import Fraction

import numpy as np
from scipy.linalg import eigh
from scipy.spatial.distance import cdist, pdist, squareform

METHOD = "trait_projection_review"
REFERENCES = [
    dict(title="Pearson, lines and planes of closest fit", url="https://doi.org/10.1080/14786440109462720"),
    dict(title="Schölkopf, Smola & Müller, Nonlinear Component Analysis as a Kernel Eigenvalue Problem",
         url="https://doi.org/10.1162/089976698300017467"),
    dict(title="Rönnegård & Valdar, Detecting major genetic loci controlling phenotypic variability",
         url="https://doi.org/10.1534/genetics.111.127068"),
]
FORMULAS = [
    r"z_{ij}=(x_{ij}-\bar x_{j,T})/s_{j,T},\quad Z_T=UDV^\top,\quad t=z V_{1:k},\quad \hat z=tV_{1:k}^\top",
    r"k(x,x')=\exp(-\gamma\|z-z'\|^2),\quad\gamma=[2\,{\rm median}_{i<j,d_{ij}>0}(d_{ij}^2)]^{-1}",
    r"K_c=HKH=U\Lambda U^\top,\quad t_*(x)=(k_*-\bar k_{*,T}-\bar K_{\cdot,T}+\bar K_{T,T})U_k\Lambda_k^{-1/2}",
    r"B=\arg\min_B\|Z_T-T_k B\|_F^2,\quad \hat z_*^{(K)}=t_*B",
    r"s_g^2(y)=(n_g-1)^{-1}\sum_{i\in g}(y_i-\bar y_g)^2,\quad \rho_g=s_g^2(\hat y)/s_g^2(y)",
    r"d_*(x)=\min_{i\in T}\|z-z_i\|,\quad d_0=\max_{i\in T}\min_{j\in T,j\ne i}\|z_i-z_j\|",
    r"s_g^2(y)=s_g^2(\hat y)+s_g^2(y-\hat y)+2\,\mathrm{Cov}_g(\hat y,y-\hat y)",
    r"\Delta_{ba}(y)=s_b^2(y)-s_a^2(y),\quad D_{ba}=\Delta_{ba}(\hat y)-\Delta_{ba}(y)",
    r"t(x)=(x_{A_1},\ldots,x_{A_a},f_T(z_{A^c})_{1:q}),\quad a+q\le k,\quad\widehat x_{A_j}=t_j=x_{A_j}",
]
CONTEXT = [
    "Use one row per material. Fit centering, scale, basis, kernel width and reconstruction only on training materials. Keep related materials in one split block.",
    "PCA scores use standardized traits. Kernel scores are coordinates in a different space. The kernel decoder is a training least-squares predictor of the original traits; a kernel pre-image and physical causal mechanism are not identified.",
    "Group variance ratios refer to the same complete held-out materials. Nearest-training distance describes support; it has no probability calibration. Original phenotypes remain available, including incomplete multi-trait rows. Marker inference requires matching measured genotypes and a separate multiplicity plan across outcomes.",
]
LOCALES = {
    "zh-Hans": ("多性状投影与方差保真度", "降维后，哪些性状的个体差异还保留？", "用独立材料比较线性与高斯核投影，查看原性状和弱方向丢失了多少变异。", "提供性状与单位、训练和留出材料、拆分组和预设维数。"),
    "zh-Hant": ("多性狀投影與變異保真度", "降維後，哪些性狀的個體差異仍然保留？", "用保留材料比較線性與高斯核投影，檢查原性狀與弱方向的變異。", "提供性狀、單位、訓練與保留材料、分組及維數。"),
    "en": ("Multi-trait projection fidelity", "Which sources of variability survive dimension reduction?", "Check linear and Gaussian-kernel projections against held-out traits and prespecified contrasts.", "Supply traits, units, separate training and holdout materials, split blocks and a dimension."),
    "fr": ("Fidélité des projections multicaractères", "Quelle variabilité subsiste après projection ?", "Comparer les projections linéaire et à noyau gaussien sur des individus réservés.", "Fournir les caractères, unités, groupes, individus et dimension."),
    "es": ("Fidelidad de proyecciones multirrasgo", "¿Qué variación se conserva al reducir dimensiones?", "Comparar proyecciones lineales y de núcleo gaussiano en individuos reservados.", "Indique rasgos, unidades, grupos, individuos y dimensión."),
    "ca": ("Fidelitat de les projeccions de trets", "Quina variació es conserva després de la projecció?", "Compara les projeccions lineal i de nucli gaussià en individus reservats.", "Indica trets, unitats, grups, individus i dimensió."),
    "eu-BI": ("Ezaugarri anitzeko proiekzioak", "Zer aldakortasun geratzen da dimentsioa murriztean?", "Alderatu proiekzio lineala eta nukleo gaussiarra gordetako aleetan.", "Eman ezaugarriak, unitateak, taldeak, aleak eta dimentsioa."),
}


def _label(value, field):
    if not isinstance(value, str) or not value.strip() or len(value) > 200:
        raise ValueError(f"Expected a nonempty label for {field}.")
    return value.strip()


def _quantity(value, label):
    if (isinstance(value, bool) or not isinstance(value, (float, int, str))
            or (isinstance(value, int) and value.bit_length()>4000)
            or (isinstance(value, str) and len(value)>2500)):
        raise ValueError(f"{label} requires a finite number or fraction.")
    try:
        for component in str(value).split("/"):
            d = Decimal(component)
            if not d.is_finite() or (d and abs(d.adjusted()) > 1200):
                raise ValueError
        q = Fraction(str(value))
        if max(q.numerator.bit_length(), q.denominator.bit_length()) > 4000:
            raise ValueError
        return q
    except (ArithmeticError, ValueError):
        raise ValueError(f"{label} requires a finite number or fraction.") from None


def _as_float(q):
    try:
        f = float(q)
    except OverflowError:
        f = math.inf
    if not math.isfinite(f) or abs(f) > 1e70 or (q and f == 0):
        raise ValueError("The held-out to training scale ratio exceeds the supported range.")
    return f


def _physical(value, factor):
    """Preserve very small or very large physical variance as decimal text."""
    if value is None or value == 0:
        return value
    if factor == 0:
        return 0.0
    with localcontext() as ctx:
        ctx.prec = 36
        d = Decimal(str(value)) * Decimal(factor.numerator) / Decimal(factor.denominator)
        f = float(d)
    return f if math.isfinite(f) and abs(f)>=np.finfo(float).tiny else str(d)


def _inputs(payload, config):
    if not isinstance(payload, dict) or set(payload) - {"traits","training","heldout","contrasts","group_comparisons"}:
        raise ValueError("Supply traits, training, heldout and optional contrasts.")
    if not isinstance(config, dict) or set(config) - {"components","expected_training_sha256","protected_traits"}:
        raise ValueError("Set components and optionally the hash of a previously fitted training roster.")
    fields = payload.get("traits")
    if not isinstance(fields, list) or not 2 <= len(fields) <= 64:
        raise ValueError("Supply between two and 64 traits with units.")
    traits = {}
    for spec in fields:
        if not isinstance(spec, dict) or set(spec) != {"name","unit"}:
            raise ValueError("Each trait needs a name and a measurement unit.")
        key = _label(spec["name"], "trait")
        if key in traits:
            raise ValueError("Trait names must be unique.")
        traits[key] = _label(spec["unit"], "unit")
    k = config.get("components", 1)
    if type(k) is not int or not 1 <= k <= len(traits):
        raise ValueError("components must be an integer from one to the number of traits.")
    protected=config.get("protected_traits",[])
    if not isinstance(protected,list) or any(not isinstance(t,str) or t not in traits for t in protected) or len(set(protected))!=len(protected):
        raise ValueError("protected_traits must be a list of distinct declared trait names in the intended output order.")
    if len(protected)>k:
        raise ValueError("Each protected trait occupies one dimension of the total component budget.")
    roles, ids, blocks = {}, set(), {}
    for role, limit in (("training",1000),("heldout",5000)):
        rows = payload.get(role)
        if not isinstance(rows,list) or not 1 <= len(rows) <= limit:
            raise ValueError(f"{role} requires 1 to {limit} rows.")
        observed = []
        for r in rows:
            if not isinstance(r,dict) or set(r) - {"id","block","group","traits"}:
                raise ValueError("A row needs id, block and trait values, with an optional audit group.")
            name, block = _label(r.get("id"),"material"), _label(r.get("block"),"split block")
            if name in ids or blocks.get(block,role) != role:
                raise ValueError(f"Repeated material or split block shared by training and holdout: {name} / {block}.")
            ids.add(name)
            blocks[block] = role
            values = r.get("traits")
            if not isinstance(values,dict) or set(values) != set(traits):
                raise ValueError(f"{name}: provide the declared traits, using null for missing.")
            q = [None if values[t] is None else _quantity(values[t], f"{name}/{t}") for t in traits]
            observed.append(dict(id=name,block=block,group=_label(r.get("group","all"),"audit group"),values=q,original=values))
        roles[role] = sorted(observed, key=lambda r:r["id"])
    contrasts = []
    requests = payload.get("contrasts",[])
    if not isinstance(requests,list) or len(requests)>32:
        raise ValueError("Provide at most 32 prespecified standardized-trait contrasts.")
    for spec in requests:
        if not isinstance(spec,dict) or set(spec)!={"name","weights"} or not isinstance(spec["weights"],dict):
            raise ValueError("A contrast needs a name and named weights.")
        name = _label(spec["name"], "contrast")
        if name in traits or name in {c[0] for c in contrasts} or set(spec["weights"])-set(traits):
            raise ValueError("Contrast names must be unique; each coefficient needs a declared trait.")
        w=np.array([_as_float(_quantity(spec["weights"].get(t,0),name)) for t in traits])
        if not w.any() or np.max(np.abs(w))>1e12:
            raise ValueError("Supply a nonzero contrast; rescale coefficients larger than 1e12.")
        contrasts.append((name,w))
    pairs=payload.get("group_comparisons", [])
    if not isinstance(pairs,list) or len(pairs)>64:
        raise ValueError("Supply up to 64 prespecified pairs of held-out groups.")
    checked=[]
    for pair in pairs:
        if not isinstance(pair,list) or len(pair)!=2:
            raise ValueError("Provide each ordered comparison as [first group, second group].")
        a,b=(_label(v,"comparison group") for v in pair)
        if a==b or (a,b) in checked:
            raise ValueError("Comparison groups must differ and comparison pairs must be unique.")
        checked.append((a,b))
    ng=len({r["group"] for r in roles["heldout"]})
    if (ng+len(checked))*(len(traits)+len(contrasts))*2>160000:
        raise ValueError("This request exceeds 160,000 group-by-endpoint report cells. Group independent units by a scientific stratum or split the report.")
    return traits, k, roles, contrasts, checked


def _fit_scale(training, names):
    columns = list(zip(*(r["values"] for r in training)))
    means, spans, scales = [], [], []
    for name, col in zip(names,columns):
        mean=sum(col,Fraction())/len(col)
        span=max(col)-min(col)
        if not span:
            raise ValueError(f"{name}: training variance is zero. Keep it as an original trait outside this projection.")
        ratios = np.array([_as_float((v-mean)/span) for v in col])
        means.append(mean); spans.append(span)
        scales.append(np.linalg.norm(ratios)/math.sqrt(len(col)-1))
    return means, spans, np.array(scales)


def _standardize(rows, means, spans, scales):
    return np.array([[_as_float((v-m)/span) for v,m,span in zip(row["values"],means,spans)]
                     for row in rows],dtype=float).reshape(-1,len(means))/scales


def _selection(values, k, tolerance):
    rank = int(np.sum(values>tolerance))
    if k>rank:
        return "requested_dimension_exceeds_numerical_rank"
    if k<len(values) and values[k-1]-values[k]<=tolerance:
        return "tied_eigenvalues_at_truncation_boundary"
    return "available"


def _sign_columns(v):
    """Use the largest absolute coefficient as an orientation anchor."""
    sign=np.sign(v[np.argmax(np.abs(v),axis=0),np.arange(v.shape[1])])
    return v*sign


def _gaussian(squared_distances, median_squared_distance):
    with np.errstate(over="ignore",under="ignore"):
        return np.exp(-.5*np.divide(squared_distances,median_squared_distance))


def _models(x, h, k, *, cap_rank=False):
    n,p=x.shape
    _,sv,vt=np.linalg.svd(x,full_matrices=False)
    spec=sv**2
    linear_tolerance=max(n,p)*np.finfo(float).eps*spec[0]
    linear_k=min(k,int(np.sum(spec>linear_tolerance))) if cap_rank else k
    linear_state=_selection(spec,linear_k,linear_tolerance) if linear_k else "no_learnable_direction"
    models={}; fits=[dict(method="pca",status=linear_state)]
    if linear_state == "available":
        v=_sign_columns(vt[:linear_k].T)
        t=x@v; th=h@v
        models["pca"]=(th,th@v.T)
        fits[0].update(training_trace_fraction=float(spec[:linear_k].sum()/spec.sum()),tied_retained_axes=bool(np.any(-np.diff(spec[:linear_k])<=linear_tolerance)))
    d=pdist(x,'sqeuclidean')
    width=float(np.median(d[d>0]))
    gamma=_physical(1,Fraction(1,2)/Fraction.from_float(width))
    ds=squareform(d)
    np.fill_diagonal(ds,np.inf)
    support_sq=float(np.max(np.min(ds,axis=1)))
    np.fill_diagonal(ds,0.)
    kernel=_gaussian(ds,width)
    col=kernel.mean(axis=0)
    global_mean=float(col.mean())
    kernel-=col[:,None];kernel-=col[None,:]; kernel+=global_mean
    kernel=(kernel+kernel.T)*.5
    trace=float(kernel.trace())
    smallest=max(0,n-k-1)
    vals,vec=eigh(kernel,subset_by_index=[smallest,n-1])
    vals=vals[::-1]; vec=vec[:,::-1]
    tol=n*np.finfo(float).eps*max(vals[0],1.)
    kernel_k=min(k,int(np.sum(vals>tol))) if cap_rank else k
    state=_selection(vals,kernel_k,tol) if kernel_k else "no_learnable_direction"
    fits.append(dict(method="rbf_kpca",status=state,gamma=gamma))
    hd=cdist(h,x,'sqeuclidean')
    nearest=np.sqrt(hd.min(axis=1)) if len(h) else np.empty(0)
    if state=="available":
        v=_sign_columns(vec[:,:kernel_k])
        scales=np.sqrt(vals[:kernel_k])
        kt=_gaussian(hd,width); kt-=kt.mean(axis=1,keepdims=True);kt-=col;kt+=global_mean
        th=(kt@v)/scales
        decoder=(v.T @ x)/scales[:,None]
        models["rbf_kpca"]=(th,th@decoder)
        fits[1].update(training_trace_fraction=float(vals[:kernel_k].sum()/trace),tied_retained_axes=bool(np.any(-np.diff(vals[:kernel_k])<=tol)))
    return models,fits,nearest,math.sqrt(support_sq)


def _original(value):
    return str(value) if type(value) is int and abs(value)>2**53-1 else value


def _centered(values):
    """Scale exact input differences before converting to binary64 for moments."""
    lo=min(values)
    span=max(values)-lo
    if not span:
        return np.zeros(len(values)), Fraction(0)
    z=np.asarray([float((v-lo)/span) for v in values])
    return z-z.mean(),span


def _audit_units(pairs, exact):
    """Moments of observed, reconstructed and residual values in common physical units."""
    n=len(pairs)
    if not n:
        return [None]*5
    y,hat=zip(*pairs)
    y0,sy=_centered(y)
    raw=Fraction.from_float(float(y0@y0)/(n-1))*sy**2 if n>1 else None
    if exact:
        zero_var=Fraction(0) if n>1 else None
        return raw,raw,zero_var,zero_var,Fraction(0)
    errors=[a-b for a,b in pairs]
    amp=max(abs(e) for e in errors)
    rmse=amp*Fraction.from_float(math.sqrt(np.mean([float(e/amp)**2 for e in errors]))) if amp else Fraction(0)
    if n==1:return None,None,None,None,rmse
    h0,sh=_centered(hat)
    e0,se=_centered(errors)
    return (raw,Fraction.from_float(float(h0@h0)/(n-1))*sh**2,
            Fraction.from_float(float(e0@e0)/(n-1))*se**2,
            Fraction.from_float(2*float(h0@e0)/(n-1))*sh*se,rmse)


def _encoded(x):
    return None if x is None else _physical(1,x)


def _protected_run(traits,k,roles,contrasts,comparisons,config):
    """Carry declared observed axes, and fit the remaining representation on training rows."""
    names=list(traits)
    protected=config['protected_traits']
    other=sorted(set(names)-set(protected))
    slot=k-len(protected)
    ix={n:i for i,n in enumerate(names)}
    train=roles['training']; test=roles['heldout']
    signature_data={'schema':'observed-axes-v1','traits':sorted(traits.items()),'protected':protected,'k':k,
                    'training':[(r['id'],r['block'],[str(r['values'][ix[n]]) for n in sorted(traits)]) for r in train]}
    signature=hashlib.sha256(json.dumps(signature_data,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    if 'expected_training_sha256' in config and signature!=config['expected_training_sha256']:
        raise ValueError('The protected axes, component budget, training identity, measurements or units differ from the frozen fit.')

    def has(r,features):
        return all(r['values'][ix[t]] is not None for t in features)
    training=[r for r in train if has(r,other)]
    # Estimate each protected trait scale only for optional standardized contrasts.
    # Constant/unknown scales never affect its exact physical coordinate.
    means={};sd={}
    for t in names:
        source=train if t in protected or slot==0 else training
        vals=[r['values'][ix[t]] for r in source if r['values'][ix[t]] is not None]
        if not vals:continue
        mean=sum(vals,Fraction())/len(vals)
        means[t]=mean
        if len(vals)>1 and max(vals)!=min(vals):
            span=max(vals)-min(vals)
            z=np.array([float((v-mean)/span) for v in vals])
            sd[t]=span*Fraction.from_float(float(np.linalg.norm(z)/math.sqrt(len(vals)-1)))
    variable=[t for t in other if t in sd]
    hrows=[r for r in test if has(r,variable)]
    nearest={};threshold=None;models={};unsupported=set()
    tags=('pca','rbf_kpca')
    status='available' if slot==0 else ('too_few_complete_training_materials' if len(training)<3 else 'no_learnable_direction')
    fits=[dict(method=tag,status=status) for tag in tags]
    if slot and variable and len(training)>=3:
        def coordinates(row):
            return [_as_float((row['values'][ix[t]]-means[t])/sd[t]) for t in variable]
        values=[];eligible=[]
        for r in hrows:
            try:
                values.append(coordinates(r))
                eligible.append(r)
            except ValueError:
                unsupported.add(r['id'])
        hrows=eligible
        x=np.asarray([coordinates(r) for r in training])
        h=np.asarray(values,dtype=float).reshape(-1,len(variable))
        models,fits,dist,threshold=_models(x,h,slot,cap_rank=True)
        nearest=dict(zip((r['id'] for r in hrows),map(float,dist)))
    hindex={r['id']:i for i,r in enumerate(hrows)}
    axes=[];scores=[];records=[];decoded={tag:[] for tag in tags}
    for fit in fits:
        tag=fit['method'];m=models.get(tag)
        count=m[0].shape[1] if m is not None else 0
        fit.update(protected_dimensions=len(protected),learned_dimensions=count,unused_dimensions=slot-count)
        if 'training_trace_fraction' in fit:
            fit['trace_fraction_scope']='remaining standardized traits for PCA; centered-kernel feature space for kernel PCA'
        for i in range(k):
            observed=i<len(protected)
            axes.append(dict(method=tag,axis=i+1,kind='observed_trait' if observed else 'learned_component',
                             trait=protected[i] if observed else None,unit=traits[protected[i]] if observed else 'dimensionless projection score',
                             available=observed or i<len(protected)+count))
    for r in test:
        i=hindex.get(r['id']);d=nearest.get(r['id'])
        row=dict(id=r['id'],group=r['group'],block=r['block'],complete=has(r,names),
                 nearest_distance=d,beyond_training_loo_range=None if d is None else d>threshold*(1+1e-12))
        if r['id'] in unsupported:
            row['learned_score_status']='outside_supported_numeric_range'
        for t in names:
            records.append(dict(id=r['id'],trait=t,unit=traits[t],value=_original(r['original'][t])))
        for tag in tags:
            hat={t:r['values'][ix[t]] for t in protected}
            for c,t in enumerate(protected,1):
                row[f'{tag}_{c}']=_original(r['original'][t])
            for c in range(len(protected)+1,k+1):
                row[f'{tag}_{c}']=None
            fitted=models.get(tag)
            # With no learned axes, the decoder for the remaining traits is the training mean.
            # A failed/tied fitted model cannot supply a reconstruction of variable coordinates.
            for t in other:
                if slot==0 or t not in variable:
                    hat[t]=means.get(t)
            if fitted is not None and i is not None:
                for c,score in enumerate(fitted[0][i],len(protected)+1):
                    row[f'{tag}_{c}']=float(score)
                for t,z in zip(variable,fitted[1][i]):
                    hat[t]=means[t]+Fraction.from_float(float(z))*sd[t]
            decoded[tag].append(hat)
        scores.append(row)

    specs=[(t,traits[t],None) for t in names]
    for label,weights in contrasts:
        specs.append((label,'standardized contrast',{t:Fraction.from_float(float(w)) for t,w in zip(names,weights) if w}))
    groups={}
    for i,r in enumerate(test):groups.setdefault(r['group'],[]).append(i)
    audit=[];moment={};contr=[]
    for endpoint,unit,w in specs:
        if w is None:
            def value(z):return z.get(endpoint)
            exact=endpoint in protected
        else:
            def value(z):
                if any(z.get(t) is None or t not in sd for t in w):return None
                return sum((co*(z[t]-means[t])/sd[t] for t,co in w.items()),Fraction())
            exact=all(t in protected for t in w)
        raw=[value(dict(zip(names,r['values']))) for r in test]
        for tag in tags:
            yhat=[value(z) for z in decoded[tag]]
            for g,j in sorted(groups.items()):
                data=[(raw[i],yhat[i]) for i in j if raw[i] is not None and yhat[i] is not None]
                obs,rec,err,cross,loss=_audit_units(data,exact)
                moment[(g,tag)]=(obs,rec,len(data))
                audit.append(dict(group=g,target=endpoint,method=tag,unit=unit,n_planned=len(j),n_compared=len(data),
                                  observed_variance=_encoded(obs),reconstructed_variance=_encoded(rec),
                                  residual_variance=_encoded(err),twice_covariance_reconstruction_residual=_encoded(cross),
                                  variance_ratio=_encoded(rec/obs) if obs else None,reconstruction_rmse=_encoded(loss)))
            for a,b in comparisons:
                va,pa,na=moment.get((a,tag),(None,None,0))
                vb,pb,nb=moment.get((b,tag),(None,None,0))
                row=dict(first_group=a,second_group=b,target=endpoint,method=tag,unit=unit,n_first=na,n_second=nb,
                         status='requires_two_complete_materials_in_each_group')
                if va is not None and vb is not None:
                    obs=vb-va;rec=pb-pa
                    tol=Fraction.from_float(32*np.finfo(float).eps)*max(va,pa,vb,pb)
                    direction=('near_zero' if abs(obs)<=tol or abs(rec)<=tol else 'preserved' if (obs>0)==(rec>0) else 'reversed')
                    row.update(status='estimated',observed_variance_difference=_encoded(obs),reconstructed_variance_difference=_encoded(rec),
                               difference_error=_encoded(rec-obs),direction=direction)
                contr.append(row)
    summary=dict(original_traits_retained=True,primary_endpoints='original',components=k,protected_traits=protected,
                 unprotected_traits=other,learned_axis_budget=slot,complete_rows_for_unprotected_training=len(training),
                 training_complete=sum(has(r,names) for r in train),training_planned=len(train),heldout_complete=sum(has(r,names) for r in test),heldout_planned=len(test),
                 heldout_outside_numeric_range=len(unsupported),
                 unavailable_standardizing_scales=sorted(set(names)-set(sd)),fitted_training_sha256=signature,
                 support_distance_limit=threshold,heldout_outside_support=sum(r['beyond_training_loo_range'] is True for r in scores),
                 interpretation='Observed axes are measured in original units and consume the total budget. Other traits use training-fitted coordinates. Fidelity uses matched available observations per endpoint. Transfer by exact material ID.')
    indices=[8]
    if models:indices.extend([0,1,5])
    if 'rbf_kpca' in models:indices.extend([2,3])
    if any(r['observed_variance'] is not None for r in audit):indices.extend([4,6])
    if any(r['status']=='estimated' for r in contr):indices.append(7)
    complete=(all(f['status']=='available' and not f['unused_dimensions'] for f in fits)
              and all(r['n_compared']==r['n_planned'] for r in audit)
              and all(r['status']=='estimated' for r in contr))
    return dict(execution_status='complete' if complete else 'partial',applied_formula_indices=sorted(indices),summary=summary,
                tables=dict(projection_methods=fits,projection_axes=axes,original_traits=records,projection_scores=scores,
                            heldout_fidelity=audit,heldout_variance_contrasts=contr))


def run(payload,config):
    traits,k,roles,contrasts,pairs=_inputs(payload,config)
    if config.get('protected_traits'):
        return _protected_run(traits,k,roles,contrasts,pairs,config)
    train=[r for r in roles["training"] if None not in r["values"]]
    test=[r for r in roles["heldout"] if None not in r["values"]]
    if len(train)<3:
        raise ValueError("At least three complete training materials are required.")
    identity={"traits":list(traits.items()),"k":k,"training":[(r["id"],r["block"],[str(v) for v in r["values"]]) for r in train]}
    signature=hashlib.sha256(json.dumps(identity,ensure_ascii=False,separators=(",",":")).encode()).hexdigest()
    if "expected_training_sha256" in config and config["expected_training_sha256"]!=signature:
        raise ValueError("The training identity, units, values or number of retained axes differs from the frozen fit.")
    means,spans,scales=_fit_scale(train,traits)
    x=_standardize(train,means,spans,scales); h=_standardize(test,means,spans,scales)
    models,fits,nearest,threshold=_models(x,h,k)
    index={r["id"]:i for i,r in enumerate(test)}
    records=[]; scores=[]; fidelity=[]
    for r in roles["heldout"]:
        i=index.get(r["id"])
        record=dict(id=r["id"],block=r["block"],group=r["group"],complete=i is not None,
                    nearest_distance=None if i is None else float(nearest[i]),
                    beyond_training_loo_range=None if i is None else bool(nearest[i]>threshold*(1+1e-12)))
        scores.append(record)
        for t in traits:
            value=r["original"][t]
            if type(value) is int and abs(value)>2**53-1:
                value=str(value)
            records.append(dict(id=r["id"],trait=t,unit=traits[t],value=value))
        if i is not None:
            for name,(axes,_) in models.items():
                for c in range(k):
                    record[f"{name}_{c+1}"]=float(axes[i,c])
    target_specs=[]
    for j,t in enumerate(traits):
        target_specs.append((t,traits[t],np.eye(len(traits))[j],Fraction(str(scales[j]))*spans[j]))
    target_specs.extend((t,"standardized contrast",w,Fraction(1)) for t,w in contrasts)
    counts=Counter(r["group"] for r in roles["heldout"])
    indices={g:[] for g in counts}
    for i,r in enumerate(test):
        indices[r["group"]].append(i)
    moments={}
    for group,ids in sorted(indices.items()):
        planned=counts[group]
        for target,unit,w,sd in target_specs:
            y=h[ids]@w
            for name,(_,recon) in models.items():
                yh=recon[ids]@w
                raw=float(np.var(y,ddof=1)) if len(y)>1 else None
                restored=float(np.var(yh,ddof=1)) if len(y)>1 else None
                residual=y-yh
                residual_var=float(np.var(residual,ddof=1)) if len(y)>1 else None
                cross=float(2*np.dot(yh-yh.mean(),residual-residual.mean())/(len(y)-1)) if len(y)>1 else None
                err=float(np.sqrt(np.mean((y-yh)**2))) if len(y) else None
                moments[(group,target,name)]=(raw,restored,len(y))
                fidelity.append(dict(group=group,target=target,method=name,unit=unit,n_planned=planned,n_compared=len(y),
                    observed_variance=_physical(raw,sd*sd), reconstructed_variance=_physical(restored,sd*sd),
                    residual_variance=_physical(residual_var,sd*sd), twice_covariance_reconstruction_residual=_physical(cross,sd*sd),
                    variance_ratio=None if raw is None or raw==0 else _physical(1,Fraction.from_float(restored)/Fraction.from_float(raw)),
                    reconstruction_rmse=_physical(err,sd)))
    comparisons=[]
    for a,b in pairs:
        for target,unit,_,sd in target_specs:
            for name in models:
                va,pa,na=moments.get((a,target,name),(None,None,0))
                vb,pb,nb=moments.get((b,target,name),(None,None,0))
                row=dict(first_group=a,second_group=b,target=target,method=name,unit=unit,n_first=na,n_second=nb,
                         status="requires_two_complete_materials_in_each_group")
                if va is not None and vb is not None:
                    delta=vb-va; fitted=pb-pa
                    tol=32*np.finfo(float).eps*max(va,vb,pa,pb)
                    first_sign=0 if abs(delta)<=tol else np.sign(delta)
                    second_sign=0 if abs(fitted)<=tol else np.sign(fitted)
                    row.update(status="estimated",observed_variance_difference=_physical(delta,sd*sd),
                               reconstructed_variance_difference=_physical(fitted,sd*sd),difference_error=_physical(fitted-delta,sd*sd),
                               direction="near_zero" if not (first_sign and second_sign) else
                                         ("preserved" if first_sign==second_sign else "reversed"))
                comparisons.append(row)
    summary=dict(original_traits_retained=True,primary_endpoints="original",training_complete=len(train),training_planned=len(roles["training"]),
        heldout_complete=len(test),heldout_planned=len(roles["heldout"]),components=k,fitted_training_sha256=signature,
        support_distance_limit=threshold,heldout_outside_support=sum(r["beyond_training_loo_range"] is True for r in scores),
        interpretation="Variance retention and reconstruction are descriptive within each audit group. A projected score alone cannot establish a vQTL.")
    applied=[0,1,5]
    if any(f["method"]=="rbf_kpca" and f["status"]=="available" for f in fits):
        applied.extend([2,3])
    if test and models and any(v>1 for v in Counter(r["group"] for r in test).values()):
        applied.extend([4,6])
    if any(r["status"]=="estimated" for r in comparisons):
        applied.append(7)
    all_compared=all(r["status"]=="estimated" for r in comparisons)
    usable=len(models)==2 and len(test)==len(roles["heldout"]) and len(train)==len(roles["training"]) and all_compared
    return dict(execution_status="complete" if usable else "partial",
        applied_formula_indices=sorted(applied),summary=summary,
        tables={"projection_methods":fits,"original_traits":records,"projection_scores":scores,"heldout_fidelity":fidelity,
                "heldout_variance_contrasts":comparisons})


def variance_request(result, endpoint, *, marker_calls, annotations, species, assembly, projected=False):
    """Join a single held-out endpoint to measured genotypes by exact material ID."""
    scores=result["tables"]["projection_scores"]
    ids=[r["id"] for r in scores]; expected=set(ids)
    if not isinstance(annotations,dict) or set(annotations)!=expected or not isinstance(marker_calls,dict) or not marker_calls:
        raise ValueError("Supply exactly the held-out material annotations and real marker calls keyed by ID.")
    if any(not isinstance(calls,dict) or set(calls)!=expected for calls in marker_calls.values()):
        raise ValueError("Marker and held-out phenotype IDs must agree exactly; use null for unmeasured genotypes.")
    if projected:
        axes=result["tables"].get("projection_axes")
        available=({f"{r['method']}_{r['axis']}":r['unit'] for r in axes if r['available']} if axes is not None else
                   {f"{f['method']}_{i+1}":"dimensionless projection score" for f in result["tables"]["projection_methods"] if f["status"]=="available"
                    for i in range(result["summary"]["components"])})
        if endpoint not in available:
            raise ValueError("Unknown projected endpoint.")
        if not any(endpoint in r for r in scores):
            raise ValueError("This projected endpoint has no fitted held-out scores.")
        y={r["id"]:r.get(endpoint) for r in scores}; unit=available[endpoint]
    else:
        raw=[r for r in result["tables"]["original_traits"] if r["trait"]==endpoint]
        if not raw:
            raise ValueError("Unknown original trait.")
        y={r["id"]:r["value"] for r in raw}; unit=raw[0]["unit"]
    samples=[]; float_origins={}
    for i in ids:
        annot=annotations[i]
        if not isinstance(annot,dict) or set(annot)-{"population","covariates","cluster"}:
            raise ValueError("Only recorded population, covariates and cluster may be carried to the variance model.")
        value=y[i]
        if value is not None:
            q=_quantity(value,endpoint)
            try: value=float(q)
            except OverflowError: value=math.inf
            if not math.isfinite(value) or (q and value==0):
                raise ValueError(f"{i}/{endpoint}: rescale the original trait to a numerically representable unit for downstream analysis.")
            if value in float_origins and float_origins[value]!=q:
                raise ValueError(f"{i}/{endpoint}: distinct original measurements coincide in binary64. Specify a common exact offset before the raw-scale variance test.")
            float_origins[value]=q
        samples.append(dict(id=i,y=value,**annot))
    return dict(species=_label(species,"species"),assembly=_label(assembly,"assembly"),trait=endpoint,unit=unit,samples=samples,
                markers=[dict(id=_label(m,"marker"),genotypes=[calls[i] for i in ids]) for m,calls in marker_calls.items()])


def _demo(role,n):
    return [dict(id=f"{role}{i}",block=f"{role}{i//4}",group=f"group{i%2}",
                 traits={"length":12+math.sin(i*.77),"width":4+math.cos(i*.93)}) for i in range(n)]


EXAMPLE={"config":{"components":1},"payload":{"traits":[{"name":"length","unit":"cm"},{"name":"width","unit":"mm"}],
         "training":_demo("train",20),"heldout":_demo("test",12)}}
WORKBENCH={METHOD:dict(title_zh=LOCALES["zh-Hans"][0],title_en=LOCALES["en"][0],question=LOCALES["zh-Hans"][1],
    question_en=LOCALES["en"][1],scope=LOCALES["en"][2],inputs=[LOCALES["en"][3]],references=REFERENCES,
    example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

