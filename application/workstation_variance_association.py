"""Location and dispersion association for quantitative traits and event counts."""
import hashlib
import math
from decimal import Decimal, localcontext
from fractions import Fraction

import numpy as np
from scipy import stats
from functional_evidence import adjust_log_pvalues
from numeric_json import finite_scalar
from workstation_f_tail import both_bonferroni, probability, store_f
import workstation_bounded_variance as bv

METHOD = "variance_association"
REFERENCES = [
    {"title":"Phenotype-scale optimisation using SIQReg", "url":"https://doi.org/10.1038/s41588-026-02826-1"},
    {"title":"Rönnegård and Valdar, detecting variance QTL", "url":"https://doi.org/10.1534/genetics.111.127068"},
    {"title":"Brown and Forsythe, robust tests for equality of variances", "url":"https://doi.org/10.1080/01621459.1974.10482955"},
    {"title":"Cameron and Trivedi, regression-based tests for overdispersion in the Poisson model","url":"https://doi.org/10.1016/0304-4076(90)90014-K"},
    {"title":"Box and Cox, an analysis of transformations", "url":"https://doi.org/10.1111/j.2517-6161.1964.tb00553.x"},
    {"title":"Benjamini and Yekutieli, multiple testing under dependency", "url":"https://doi.org/10.1214/aos/1013699998"},
    {"title":"Hoeffding, bounded averages and U-statistic concentration","url":"https://doi.org/10.1080/01621459.1963.10500830"},
]
FORMULAS = [
    r"E(Y_i^*|G_i,P_i,X_i)=\mu_{G_i,P_i}+X_i^\top\beta,\quad E[e_i^2/(1-h_i)|G_i,P_i,X_i]\simeq Z_i^\top\gamma",
    r"W=(C\hat\gamma)^\top(C\widehat V C^\top)^{-1}(C\hat\gamma),\quad F=W/\mathrm{rank}(C)",
    r"T_\lambda(y)=\mathrm{expm1}[\lambda\log(y/u)]/\lambda,\quad T_0(y)=\log(y/u)",
    r"q_{(i)}=\min\{1,\min_{j\ge i}mH_m p_{(j)}/j\},\quad H_m=\sum_{k=1}^m 1/k",
    r"\log\mu_i=\log t_i+x_i^\top\beta,\quad {\rm Var}(Y_i|x_i,z_i)=\mu_i+\mu_i^2\phi_i",
    r"a_i=Y_i(Y_i-1)/\mu_i^2-2Y_i/\mu_i+1,\quad E[a_i|x_i,z_i]=\phi_i=z_i^\top\gamma",
    r"\widetilde q_{a,t}=\tfrac12(q_{0,t}+q_{1,t})+(a-\tfrac12)\,\overline{(q_{1,t}-q_{0,t})},\quad \rho_t(e)=e(t-\mathbf{1}_{e<0})",
    r"p_{\cap}=\max(p_{\rm raw},p_{\rm alt}),\quad p_{\rm adj}=\min(1,Mp_{\cap})",
    r"h_{ij}=(Y_i-Y_j)^2/2,\quad U_g=s_g^2,\quad\Delta=\sigma_B^2-\sigma_A^2,\quad H=(b-a)^2/2,\quad m_g=\lfloor n_g/2\rfloor",
    r"I_g=\{t\in[0,1/2]:m_g\,\mathrm{kl}(s_g^2/H,t)\le\log(8K/\alpha)\},\quad r=H\sqrt{\tfrac12(m_A^{-1}+m_B^{-1})\log(4K/\alpha)}",
    r"I_\Delta=\left(H[I_B-I_A]\right)\cap[\widehat\Delta-r,\widehat\Delta+r]\cap[-H/2,H/2]",
    r"E(Y_i^*\mid G_i,P_i,X_i)=\alpha_{P_i}+X_i^\top\beta+\theta_{G_i},\quad H_0:\theta_1=\cdots=\theta_K",
    r"\hat d_g=\hat\theta_g-\hat\theta_{g_0},\quad I_g=\hat d_g\pm t_{0.975,\nu}\sqrt{c_g^\top\widehat Vc_g}",
    r"a_i=|e_i-\mathrm{median}_{j:(G_j,P_j)=(G_i,P_i)} e_j|,\quad E(a_i\mid Z_i)=Z_i^\top\eta,\quad H_0:C\eta=0",
]
CONTEXT = [
    "Y*: phenotype on the specified scale. G: observed genotype category. P: population. X: prespecified numeric covariates. Z: population, covariates and estimable genotype indicators. C: all genotype contrasts.",
    "Group variance is in squared phenotype units on the raw scale. P and q are dimensionless. The log or fitted-power scale uses a stated reference unit u.",
    "Independent sampling units or independent declared clusters; adequate numbers of clusters and carriers. Conditional mean is correctly specified and fourth moments exist. Genotype classes and null distribution are specific to the submitted population and scale. The mean absolute deviation of residuals from their genotype-by-population cell median can differ even when groups have equal variances.",
]
CONTINUOUS_INFERENCE = (
    "The primary dispersion test compares within-cell absolute deviations of location residuals from the cell median. "
    "Different distribution shapes can produce a signal at equal variance. The leverage-corrected squared-residual "
    "contrast is reported separately and supplies the primary result only if the absolute-deviation fit is unavailable. "
    "Mean and dispersion contrasts have separate BY families across submitted marker-scale pairs. "
    "Wald covariance uses HC3 for independent observations and CR1 for repeated clusters."
)
COUNT_INFERENCE = (
    "Conditional log event-rate mean with exposure offset; signed excess dispersion with stacked cluster-robust "
    "uncertainty. Each test family is BY-adjusted across the submitted markers."
)
LOCALES = {
 "zh-Hans":("表型方差关联 · vQTL / vGWAS","哪些基因型的表型波动不同？换一种测量尺度后，这个差别还在吗？","比较同一群体中的基因型，核对均值、方差以及离群值的影响。","导入含材料编号与定量表型或事件计数的样本表，以及按编号对应的分型表。用于选尺度的材料须与检验材料分开。"),
 "zh-Hant":("表型變異數關聯 · vQTL / vGWAS","各基因型的表型波動有何差異？改用其他測量尺度後是否仍可觀察到？","比較群體內各基因型的平均值與變異數。","匯入含材料編號與定量表型或事件計數的樣本表及分型表。請以獨立材料選擇尺度。"),
 "en":("Phenotypic variance · vQTL / vGWAS","Which genotypes differ in phenotypic variability, and does this depend on scale?","Compare location and dispersion within populations on the same observations.","Supply sample IDs, a quantitative trait or event counts and matching genotype classes. Reserve separate samples for learned scales."),
 "fr":("Variance phénotypique · vQTL / vGWAS","La dispersion varie-t-elle selon le génotype et l’échelle de mesure ?","Comparer moyenne et dispersion au sein des populations.","Fournir les identifiants, une mesure quantitative ou un comptage et les génotypes correspondants. Réserver des échantillons distincts pour choisir l’échelle."),
 "es":("Varianza fenotípica · vQTL / vGWAS","¿Cambia la variabilidad con el genotipo o con la escala de medición?","Comparar medias y dispersión dentro de cada población.","Importe un rasgo cuantitativo o un recuento y genotipos con identificadores coincidentes. Reserve muestras independientes para elegir la escala."),
 "ca":("Variància fenotípica · vQTL / vGWAS","La variabilitat canvia amb el genotip o amb l’escala de mesura?","Compareu mitjanes i dispersió dins de cada població.","Importeu un tret quantitatiu o un recompte i genotips amb identificadors coincidents. Reserveu mostres independents per triar l’escala."),
 "eu-BI":("Fenotipoaren bariantza · vQTL / vGWAS","Genotipoaren edo neurketa-eskalaren arabera aldatzen al da aldakortasuna?","Alderatu batezbestekoak eta sakabanatzea populazio bakoitzean.","Eman laginen identifikatzaileak, ezaugarri kuantitatiboa edo gertaera-kopurua eta genotipoak. Erabili lagin independenteak eskala aukeratzeko."),
}

def label(value,name):
    if type(value) is not str or not value.strip() or len(value)>256:
        raise ValueError("Expected a nonempty label for "+name)
    return value.strip()

def phenotype_number(value, trait_type):
    if value is None:
        return np.nan
    fitted = finite_scalar(value, 'phenotype')
    if trait_type == 'count':
        valid = 0 <= fitted <= 2**53 - 1 and fitted.is_integer()
        if valid and isinstance(value, str):
            token = value.strip()
            if '/' in token:
                numerator, denominator = map(int, token.split('/'))
                valid = numerator % denominator == 0
            else:
                valid = Decimal(token) == int(fitted)
        if not valid:
            raise ValueError("Event counts must be nonnegative exact integers in the supported range.")
    return fitted

def dummy(values):
    levels,index=np.unique(values,return_inverse=True)
    return (index[:,None]==np.arange(1,len(levels))).astype(float)

def design(cov,pop):
    """Standardization improves conditioning without changing the covariate span."""
    if cov.shape[1]:
        # Multiplication by a power of two changes units without rounding normal
        # binary significands. Subtract an observed origin before averaging.
        exponents=np.frexp(np.max(np.abs(cov),axis=0))[1]
        offsets=np.ldexp(cov,-exponents)
        offsets-=offsets[0].copy()
        varying=np.any(offsets!=0,axis=0)
        offsets=offsets[:,varying]
        offsets-=offsets.mean(axis=0)
        cov=offsets/np.sqrt(np.mean(np.square(offsets),axis=0))
    return np.column_stack((np.ones(len(pop)),dummy(pop),cov))

def in_original_units(value,exponent):
    """Return a JSON number when normal, scientific decimal text beyond that range."""
    if value==0:
        return 0.0
    mantissa,binary_exponent=math.frexp(float(value))
    power=binary_exponent+int(exponent)
    if -1021<=power<=1024:
        return math.ldexp(mantissa,power)
    with localcontext() as ctx:
        ctx.prec=24
        return format(Decimal.from_float(mantissa)*Decimal(2)**power,'.16E')

def transformed(y,lam,log_unit):
    if (y<=0).any():raise ValueError("Log and power scales require strictly positive phenotypes in the declared samples.")
    logy=np.log(y)-log_unit
    out=logy if lam==0 else np.expm1(lam*logy)/lam
    if not np.isfinite(out).all():raise ValueError("Transform overflows; choose a suitable measurement unit.")
    return out

def prepare_inputs(data,cfg):
    if not isinstance(data,dict) or set(data)-{'species','assembly','trait','unit','samples','markers'}:raise ValueError("Unrecognised variance-scan input fields.")
    for name in ('species','assembly','trait','unit'):label(data.get(name),name)
    if set(cfg)-{'scale','min_group','power','trait_type','anchor_covariate','cluster_mode','power_grid','bounded_variance'}:raise ValueError("Unrecognised variance-scan configuration.")
    cluster_mode=cfg.get('cluster_mode','all')
    if cluster_mode not in ('all','one_per_cluster'):
        raise ValueError("cluster_mode must be all or one_per_cluster.")
    trait_type=cfg.get('trait_type','continuous')
    if trait_type not in ('continuous','count'):
        raise ValueError("Choose a quantitative measurement or an event count.")
    if trait_type=='count' and 'bounded_variance' in cfg:
        raise ValueError("Hard measurement bounds apply to quantitative phenotypes on their observed scale.")
    if trait_type=='count' and cfg.get('scale','raw')!='raw':
        raise ValueError("Counts use their observed scale and positive exposure.")
    selected=cfg.get('scale','raw')
    if selected not in ('raw','log','calibrated_power','fixed_power','quantile_power'):raise ValueError("Unknown phenotype scale.")
    if 'power_grid' in cfg and selected not in ('calibrated_power','quantile_power'):
        raise ValueError("Choose a power grid only when fitting the scale on calibration materials.")
    if 'anchor_covariate' in cfg and selected!='quantile_power':raise ValueError("An anchor covariate applies only to the quantile scale comparison.")
    if 'power' in cfg and selected!='fixed_power':raise ValueError("Use power only for a prespecified fixed_power scale.")
    minimum=cfg.get('min_group',8)
    if type(minimum)!=int or minimum<3:raise ValueError("min_group must be an integer of at least 3.")
    samples=data.get('samples')
    if not isinstance(samples,list) or not samples:raise ValueError("Sample records required.")
    ids=[];ys=[];pops=[];clusters=[];roles=[];cov=[];cluster_field=[]
    exposures=[]
    for row in samples:
        if not isinstance(row,dict) or set(row)-{'id','y','population','cluster','role','covariates','exposure'}:raise ValueError("Unknown sample field.")
        i=label(row.get('id'),'sample ID');ids.append(i)
        ys.append(phenotype_number(row.get('y'), trait_type))
        exposure=row.get('exposure')
        if exposure is not None:
            if trait_type!='count':raise ValueError("Exposure is applicable to counts only.")
            exposure=finite_scalar(exposure,'exposure')
            if exposure<=0:raise ValueError("Exposure must be positive.")
        exposures.append(exposure)
        pops.append(label(row.get('population','all'),'population'))
        cluster_field.append('cluster' in row)
        clusters.append(label(row.get('cluster',i),'cluster'))
        role=row.get('role','analysis')
        if role not in ('analysis','calibration'):raise ValueError("Use analysis or calibration as the role.")
        roles.append(role);x=row.get('covariates',[])
        if not isinstance(x,list) or len(x)>64:raise ValueError("Expected a list of up to 64 numeric covariates.")
        cov.append([np.nan if v is None else finite_scalar(v,'covariate') for v in x])
    if len(set(ids))!=len(ids) or len(set(map(len,cov)))!=1 or len(set(cluster_field))!=1:raise ValueError("Unique sample IDs, a common covariate schema and consistent cluster labels are required.")
    if any(x is None for x in exposures) and not all(x is None for x in exposures):
        raise ValueError("Provide exposure for every sample or omit the entire column.")
    exposure=np.array(exposures,float) if exposures[0] is not None else np.ones(len(samples))
    y=np.array(ys);pop=np.array(pops);clusters=np.array(clusters);roles=np.array(roles);cov=np.array(cov,float)
    usable=np.isfinite(y)&np.all(np.isfinite(cov),axis=1)
    analysis_roster=roles=='analysis'
    selected_roster=analysis_roster.copy()
    repeated=bool(len(np.unique(clusters[analysis_roster]))<np.sum(analysis_roster))
    if cluster_mode=='one_per_cluster':
        representatives={}
        for index in np.flatnonzero(analysis_roster):
            key=(hashlib.sha256(ids[index].encode('utf8')).digest(),ids[index])
            cluster=clusters[index]
            if cluster not in representatives or key<representatives[cluster][0]:
                representatives[cluster]=(key,index)
        selected_roster[:]=False
        selected_roster[[item[1] for item in representatives.values()]]=True
    use=usable&selected_roster;cal=usable&(roles=='calibration')
    if not use.any():raise ValueError("No complete analysis phenotype and covariates.")
    if set(clusters[roles=='analysis'])&set(clusters[roles=='calibration']):raise ValueError("A cluster spans calibration and analysis samples.")
    panel={'raw':y};fit={'trait_type':trait_type,'scale':selected,'calibration_n':int(cal.sum()),'analysis_n':int(use.sum()),'incomplete_samples':int((~usable).sum())}
    if 'bounded_variance' in cfg:
        fit['bounded_variance']=bv.configure(cfg['bounded_variance'],y,pop[analysis_roster],repeated,cluster_mode,ids)
    fit.update(cluster_mode=cluster_mode,analysis_roster_n=int(analysis_roster.sum()),
               selected_analysis_rows=int(selected_roster.sum()),repeated_analysis_clusters=repeated,
               analysis_selection=('minimum SHA-256 of UTF-8 sample ID per analysis cluster before phenotype, covariate or genotype filtering; missing representatives are never replaced'
                                    if cluster_mode=='one_per_cluster' else 'all submitted analysis rows'))
    if selected!='raw':
        if selected=='quantile_power':
            from workstation_quantile_scale import select
            ordinal=cfg.get('anchor_covariate',1)
            if type(ordinal)!=int or not 1<=ordinal<=cov.shape[1]:raise ValueError("Choose the 1-based column of a prespecified two-level calibration covariate.")
            if not cal.any():raise ValueError("Quantile scale selection requires independent calibration samples.")
            lam,review=select(y[cal],pop[cal],clusters[cal],cov[cal,ordinal-1],cfg.get('power_grid','compressive'))
            fit['quantile_scale_review']={**review,'anchor_covariate':ordinal}
            logu=float(np.mean(np.log(y[cal])))
        elif selected=='calibrated_power':
            if not cal.any():raise ValueError("Calibrated power needs an independent calibration subset.")
            X=design(cov[cal],pop[cal]);rank=np.linalg.matrix_rank(X)
            if cal.sum()-rank<10:raise ValueError("Scale calibration needs at least 10 residual degrees of freedom.")
            if np.any(y[cal]<=0):raise ValueError("Calibration phenotypes must be strictly positive.")
            logu=float(np.mean(np.log(y[cal])));ly=np.log(y[cal])-logu
            from workstation_quantile_scale import candidate_powers
            grid=cfg.get('power_grid','compressive')
            scores=[]
            for lam in sorted(candidate_powers(grid)):
                with np.errstate(over='ignore',invalid='ignore'):
                    try: yy=transformed(y[cal],lam,logu)
                    except ValueError:
                        scores.append({'lambda':lam,'negative_profile_log_likelihood_per_sample':None})
                        continue
                size=np.max(np.abs(yy))
                if size==0:raise ValueError("Degenerate scale calibration.")
                z=yy/size
                residual=z-X@np.linalg.lstsq(X,z,rcond=None)[0]
                v=np.mean(residual*residual)
                if v<=0 or not np.isfinite(v):raise ValueError("Degenerate scale calibration.")
                score=float(np.log(size)+.5*np.log(v)-(lam-1)*ly.mean()+logu)
                scores.append({'lambda':lam,'negative_profile_log_likelihood_per_sample':score})
            valid=[s for s in scores if s['negative_profile_log_likelihood_per_sample'] is not None]
            if not valid:raise ValueError("No supported power on the supplied calibration measurements.")
            lam=min(valid,key=lambda s:(s['negative_profile_log_likelihood_per_sample'],-s['lambda']))['lambda']
            fit['power_grid']=grid
            fit['calibration_profile']=scores
        else:
            logu=0.;lam=0. if selected=='log' else finite_scalar(cfg.get('power'),'power')
            if not -2<=lam<=2:raise ValueError("Use a prespecified power between -2 and 2.")
        fit.update(power=lam,reference_unit=float(np.exp(logu)))
        # A power of one differs from the submitted scale only by an affine map.
        if selected=='quantile_power' and lam!=1 and ((y[use]<=0).any() or set(pop[use])-set(pop[cal]) or set(cov[use,ordinal-1])-set(cov[cal,ordinal-1])):
            fit['transfer_status']='raw_only_outside_calibrated_populations_anchor_or_positive_support'
        elif lam!=1:
            try:
                with np.errstate(over='ignore',invalid='ignore'):
                    alternative=transformed(y[use],lam,logu)
            except ValueError:
                if selected not in ('calibrated_power','quantile_power'):raise
                fit['transfer_status']='raw_only_outside_fitted_transform_domain_or_numeric_range'
            else:
                a=np.full(len(y),np.nan);a[use]=alternative;panel[selected]=a
        else:fit['affine_equivalent_to_raw']=True
    if trait_type=='count':
        fit['dispersion_units']={'count_rate':{'mean_unit':'count','variance_unit':'count^2'}}
    else:
        fit['dispersion_units']={scale:({'mean_unit':data['unit'],'variance_unit':'('+data['unit']+')^2'}
                                        if scale=='raw' else {'mean_unit':'1','variance_unit':'1'})
                                 for scale in panel}
    return ids,use,cov,pop,clusters,panel,minimum,exposure,selected_roster,fit

def contrast_geometry(X,contrasts,clusters):
    """Factor the design once for the three responses tested at this marker."""
    n,p=X.shape
    if n<=p+1:return None
    Q,R=np.linalg.qr(X,mode='reduced')
    if np.linalg.matrix_rank(R,tol=max(n,p)*np.finfo(float).eps*np.linalg.norm(R,2))!=p:return None
    inv=np.linalg.solve(R,Q.T)
    h=(Q*Q).sum(1)
    if np.max(h)>=1-1e-10:return None
    groups,ix=np.unique(clusters,return_inverse=True);g=len(groups)
    return inv,h,g,ix

def robust_test(X,y,contrasts,geometry,df_cap=None,exact_covariates=None,details=None):
    """HC3 for distinct individuals, or CR1 scored by independent clusters."""
    if geometry is None:return None
    inv,h,g,ix=geometry
    n,p=X.shape
    original=y
    y=y-y[0]
    if not np.any(y):
        if details is not None:details.update(coef=np.zeros(len(contrasts)),power=0)
        return None
    response_power=int(np.frexp(np.max(np.abs(y)))[1])
    y=np.ldexp(y,-response_power)
    coef=inv@y;res=y-X@coef
    b=coef[contrasts]
    if details is not None:details.update(coef=b,power=response_power)
    if np.max(np.abs(res))<=np.sqrt(np.finfo(float).eps)*np.max(np.abs(y)):
        predictors=exact_covariates() if exact_covariates else X[:,1:]
        reduced,power,slopes=_exact_within_cell_remainder(original,predictors,np.zeros(n,dtype=int))
        # The tested indicators are the last columns on both the submitted and
        # standardized designs. A large nuisance slope can obscure their effects.
        scaled_effects=[float(v*Fraction(2)**(-response_power)) for v in slopes[-len(contrasts):]]
        b=np.array(scaled_effects)+np.ldexp((inv@reduced)[contrasts],power-response_power)
        if details is not None:details.update(coef=b)
        if not np.any(reduced):return None
        res=np.ldexp(reduced-X@(inv@reduced),power-response_power)
    if g==n:
        scores=inv[contrasts]*(res/(1-h))
        V=scores@scores.T;df=n-p
    else:
        if g<=len(contrasts)+1:return None
        scores=np.zeros((g,len(contrasts)))
        np.add.at(scores,ix,inv[contrasts].T*res[:,None])
        V=scores.T@scores*g/(g-1)*(n-1)/(n-p);df=g-1
    if df_cap is not None:
        df=min(df,df_cap)
    if details is not None:details.update(covariance=V,df=int(df))
    if np.linalg.matrix_rank(V)<len(b):return None
    stat=max(0,float(b@np.linalg.solve(V,b)/len(b)))
    if not math.isfinite(stat):return None
    return float(stats.f.sf(stat,len(b),df)),float(stat),int(df)

def cluster_support(populations,calls,clusters,levels,minimum):
    """Check that supported within-population comparisons connect every tested class."""
    counts={str(g):len(np.unique(clusters[calls==g])) for g in levels}
    neighbours={g:set() for g in levels}
    for pop in np.unique(populations):
        in_pop=populations==pop
        supported=[g for g in levels if len(np.unique(clusters[in_pop&(calls==g)]))>=minimum]
        for g in supported:neighbours[g].update(supported)
    reached=set(levels[:1]);pending=list(reached)
    while pending:
        available=neighbours[pending.pop()]-reached
        pending.extend(available);reached.update(available)
    return counts,len(reached)==len(levels)

def descriptive_strata(marker,scale,pop,g,yy,exposure):
    result=[]
    for pv in np.unique(pop):
        for lev in np.unique(g[pop==pv]):
            take=(pop==pv)&(g==lev); vals=yy[take];n=len(vals)
            exponent=int(np.frexp(np.max(np.abs(vals)))[1])
            scaled=np.ldexp(vals,-exponent);delta=scaled-scaled[0]
            row=dict(marker=marker,scale=scale,population=pv,genotype=lev,n=n,
                     mean=in_original_units(scaled.mean(),exponent),
                     sample_variance=in_original_units(np.var(delta,ddof=1),2*exponent) if n>1 else None)
            if exposure is not None:
                events=sum(int(x) for x in vals);effort=math.fsum(exposure[take])
                row.update(events=events,total_exposure=effort,observed_rate=events/effort)
            result.append(row)
    return result

def _exact_within_cell_remainder(y,cov,origins):
    """Subtract a cell intercept and an interpolating linear covariate fit exactly.

    The remaining response has the same least-squares residual. Elimination uses
    the submitted binary measurements only if ordinary projection loses precision.
    """
    pivots = {}
    remainder = []
    for i, origin in enumerate(origins):
        row = [Fraction(float(a))-Fraction(float(b)) for a,b in zip(cov[i],cov[origin])]
        row.append(Fraction(float(y[i]))-Fraction(float(y[origin])))
        for j, basis in pivots.items():
            factor = row[j]
            if factor:
                row = [a-factor*b for a,b in zip(row,basis)]
        pivot = next((j for j,value in enumerate(row[:-1]) if value), None)
        if pivot is None:
            remainder.append(row[-1])
        else:
            pivots[pivot] = [a/row[pivot] for a in row]
            remainder.append(Fraction(0))
    maximum = max(map(abs,remainder))
    slopes=[Fraction(0)]*cov.shape[1]
    for j,basis in reversed(list(pivots.items())):
        slopes[j]=basis[-1]-sum(a*b for a,b in zip(basis[:-1],slopes))
    if not maximum:
        return np.zeros(len(y)),0,slopes
    exponent = maximum.numerator.bit_length()-maximum.denominator.bit_length()+1
    factor = Fraction(2)**(-exponent)
    return np.array([float(v*factor) for v in remainder]),exponent,slopes


def _location_residuals(y,cov,cells,Q):
    """Anchor each cell before projection, and retain the residual's physical scale."""
    _, first = np.unique(cells,return_index=True)
    origins = first[cells]
    with np.errstate(over='ignore'):
        diffs = y-y[origins]
    if np.isfinite(diffs).all():
        exponent = int(np.frexp(np.max(np.abs(diffs)))[1])
        centered = np.ldexp(diffs,-exponent)
    else:
        exponent = int(np.frexp(np.max(np.abs(y)))[1])
        scaled = np.ldexp(y,-exponent)
        centered = scaled-scaled[origins]
    if not np.any(centered):
        return centered,0
    if Q.shape[1] == len(first):
        means=np.array([math.fsum(centered[cells==j])/n for j,n in enumerate(np.bincount(cells))])
        residual=centered-means[cells]
    else:
        residual = centered-Q@(Q.T@centered)
        if np.max(np.abs(residual)) <= np.sqrt(np.finfo(float).eps)*np.max(np.abs(centered)):
            centered,exponent,_ = _exact_within_cell_remainder(y,cov,origins)
            residual = centered-Q@(Q.T@centered)
    residual_exponent = int(np.frexp(np.max(np.abs(residual)))[1])
    return np.ldexp(residual,-residual_exponent),exponent+residual_exponent


MEAN_CONTRAST_FIELDS=('marker','scale','reference_genotype','genotype','estimate','standard_error','ci95_low','ci95_high',
                      'df','effect_unit','uncertainty_method','interval_scope','n','independent_units','status')


def _mean_contrast_rows(row,levels,details,exponent,unit,clustered):
    if 'coef' not in details:return []
    power=exponent+details['power']
    df=details.get('df')
    output=[]
    for j,(level,b) in enumerate(zip(levels[1:],details['coef'])):
        item=dict(marker=row['marker'],scale=row['scale'],reference_genotype=str(levels[0]),genotype=str(level),
                  estimate=in_original_units(b,power),standard_error=None,ci95_low=None,ci95_high=None,df=df,
                  effect_unit=unit,uncertainty_method='CR1' if clustered else 'HC3',
                  interval_scope='pointwise_95_percent_unadjusted',n=row['n'],independent_units=row['independent_units'],
                  status='uncertainty_not_estimable')
        if df is not None and details['covariance'][j,j]>0:
            se=math.sqrt(details['covariance'][j,j])
            half=stats.t.isf(.025,df)*se
            item.update(standard_error=in_original_units(se,power),ci95_low=in_original_units(b-half,power),
                        ci95_high=in_original_units(b+half,power),status='estimated')
        output.append(item)
    return output


CONSTANT_CELL_TIED_FRACTION=0.5

def analyze_marker(marker,prepared,seen,mean_contrasts=None):
    ids,use,cov,pop,cluster,panel,minimum,exposure,_,fit=prepared
    if not isinstance(marker,dict) or set(marker)!={'id','genotypes'}:raise ValueError("Each marker needs id and genotypes.")
    mid=label(marker['id'],'marker ID')
    if mid in seen:raise ValueError("Duplicate marker ID: "+mid)
    seen.add(mid)
    gs=marker['genotypes']
    if not isinstance(gs,list) or len(gs)!=len(ids):raise ValueError("Genotype count differs from the sample roster.")
    g=np.array(['' if s is None else label(s,'genotype category') for s in gs])
    samples=use&(g!='');levels,cnts=np.unique(g[samples],return_counts=True)
    pp=pop[samples];gg=g[samples];cc=cluster[samples]
    repeated=fit['repeated_analysis_clusters']
    unit_min=max(minimum,8) if repeated else minimum
    if repeated:
        counts,connected=cluster_support(pp,gg,cc,levels,unit_min)
    else:
        counts=dict(zip(levels.tolist(),cnts.tolist()));connected=True
    df_cap=min(counts.values())-1 if repeated and counts else None
    unit=('one_prespecified_reading_per_cluster' if fit['cluster_mode']=='one_per_cluster'
          else ('independent_clusters' if repeated else 'independent_individuals'))
    rows=[];strata=[]
    for scale,y in panel.items():
        row={'marker':mid,'scale':'count_rate' if fit['trait_type']=='count' else scale,'n':int(samples.sum()),
             'genotype_counts':dict(zip(levels.tolist(),cnts.tolist())), 'genotype_independent_units':counts,
             'minimum_independent_units_per_genotype':unit_min,'inference_unit':unit,
             'independent_units':len(np.unique(cc))}
        rows.append(row)
        if len(levels)>=2 and repeated and (min(counts.values())<unit_min or not connected):
            row['status']='insufficient_independent_genotype_clusters'
            strata.extend(descriptive_strata(mid,row['scale'],pp,gg,y[samples],
                               exposure[samples] if fit['trait_type']=='count' else None))
            continue
        if len(levels)<2 or min(cnts)<minimum:row['status']='underrepresented_genotype';continue
        yy=y[samples];n=len(yy)
        # Saturate the location fit in observed genotype × population cells. A location
        # interaction must not be mistaken for a pooled change of dispersion.
        base=design(cov[samples],pp);G=dummy(gg);Z=np.column_stack((base,G))
        _,cells=np.unique(np.column_stack((pp,gg)),axis=0,return_inverse=True)
        X=np.column_stack((np.ones(n),dummy(cells),base[:,1+dummy(pp).shape[1]:]))
        row.update(populations=int(len(np.unique(pp))),independent_units=int(len(set(cc))))
        contrasts=np.arange(base.shape[1],Z.shape[1])
        if fit['trait_type']=='continuous':
            geometry=contrast_geometry(Z,contrasts,cc)
            exponent=int(np.frexp(np.max(np.abs(yy)))[1])
            standard=np.ldexp(yy,-exponent)
            offsets=standard-standard[0]
            delta=offsets-offsets.mean()
            unit=float(np.max(np.abs(delta)))
            details={} if mean_contrasts is not None else None
            mean=robust_test(Z,standard,contrasts,geometry,df_cap,
                             exact_covariates=lambda:np.column_stack((dummy(pp),cov[samples],G)),details=details)
            if mean_contrasts is not None:
                mean_contrasts.extend(_mean_contrast_rows(row,levels,details,exponent,fit['dispersion_units'][scale]['mean_unit'],len(np.unique(cc))<n))
            row['common_mean_p']=mean[0] if mean else None
            if mean:
                row.update(common_mean_F=mean[1],mean_denominator_df=mean[2])
                store_f(row,'common_mean_p',mean[0],mean[1],len(contrasts),mean[2])
        if np.linalg.matrix_rank(Z)!=Z.shape[1] or np.linalg.matrix_rank(X)!=X.shape[1] or n-X.shape[1]<3:
            row['status']='confounded_or_insufficient_df';continue
        if fit['trait_type']=='count':
            from workstation_count_dispersion import fit_count
            row['scale']='count_rate'
            if any(np.sum(yy[cells==cell])==0 for cell in np.unique(cells)):
                row['status']='zero_events_in_mean_cell'
                continue
            part=fit_count(yy,exposure[samples],X,Z,cc,contrasts)
            row.update({k:part[k] for k in ('status','variance_p','variance_F','denominator_df','common_mean_p') if k in part})
            for prob,stat,df_field in [('variance_p','variance_F','denominator_df'),('common_mean_p','common_mean_F','mean_denominator_df')]:
                if part.get(stat) is not None:
                    df=part[df_field] if df_cap is None else min(df_cap,part[df_field])
                    raw=float(stats.f.sf(part[stat],len(contrasts),df)) if df!=part[df_field] else part[prob]
                    store_f(row,prob,raw,part[stat],len(contrasts),df)
                    row[df_field]=df
            row['absolute_deviation_p']=None
            if part['status']=='tested':
                for ppv in np.unique(pp):
                    for lev in levels:
                        take=(pp==ppv)&(gg==lev)
                        k=int(take.sum())
                        if k<minimum:continue
                        vv=yy[take];ex=exposure[samples][take]
                        strata.append(dict(marker=mid,scale=row['scale'],population=ppv,genotype=lev,n=k,
                            mean=float(vv.mean()),sample_variance=float(vv.var(ddof=1)),events=int(vv.sum()),
                            total_exposure=float(ex.sum()),observed_rate=float(vv.sum()/ex.sum()),
                            fitted_mean=float(np.mean(part['fitted_mean'][take])),mean_auxiliary_dispersion=float(np.mean(part['auxiliary'][take]))))
            continue
        Q=np.linalg.qr(X,mode='reduced')[0];h=(Q*Q).sum(1)
        if X.shape[1]==len(np.unique(cells)):
            h=1.0/np.bincount(cells)[cells]
        if np.max(h)>=1-1e-10:row['status']='constant_or_singleton_cell';continue
        e,residual_exponent=_location_residuals(yy,cov[samples],cells,Q)
        if not np.any(e):
            row['status']='no_residual_variation'
            descriptions=descriptive_strata(mid,scale,pp,gg,yy,None)
            for description in descriptions:
                description['adjusted_mean_squared_residual']=0.0
            strata.extend(descriptions)
            continue
        z=delta/unit
        v=e*e/(1-h)
        primary=robust_test(Z,v,contrasts,geometry,df_cap)
        absdev=e.copy()
        for cell in np.unique(cells):
            m=cells==cell;absdev[m]=np.abs(e[m]-np.median(e[m]))
        robust=robust_test(Z,absdev,contrasts,geometry,df_cap)
        row['absolute_deviation_p']=robust[0] if robust else None
        if robust:store_f(row,'absolute_deviation_p',robust[0],robust[1],len(contrasts),robust[2])
        # Primary variance test at every cell size: the Brown-Forsythe type
        # absolute-deviation HC3 Wald test. The squared-residual HC3 test is reported
        # as variance_squared_p. It is liberal in small or unbalanced cells (9.2% at
        # nominal 5%, n = 60, MAF 0.4) and not robust to heavy-tailed errors (7.0% at
        # n = 300 with t3 errors and balanced cells).
        covariance = 'HC3' if row['independent_units'] == n else 'CR1'
        if primary is not None:
            row.update(variance_squared_F=primary[1],denominator_df_squared=primary[2])
            store_f(row,'variance_squared_p',primary[0],primary[1],len(contrasts),primary[2])
        if robust is not None:
            row.update(variance_p=robust[0],variance_F=robust[1],denominator_df=robust[2],variance_primary='absolute_deviation_'+covariance,status='tested')
            store_f(row,'variance_p',robust[0],robust[1],len(contrasts),robust[2])
        elif primary is not None:
            # Fallback only when the absolute-deviation contrast cannot be estimated.
            row.update(variance_p=primary[0],variance_F=primary[1],denominator_df=primary[2],variance_primary='squared_residual_'+covariance+'_fallback',status='tested')
            store_f(row,'variance_p',primary[0],primary[1],len(contrasts),primary[2])
        else:
            row['status']='variance_contrast_not_estimable'
        if row.get('variance_p') is not None:
            # A genotype x population cell with no spread (or mostly tied values, for
            # example a detection floor) contributes no dispersion information. The
            # test still runs; the flag says its result rests on such a cell.
            constant=[]
            for cell in np.unique(cells):
                m=cells==cell
                if int(m.sum())<2:continue
                _,value_counts=np.unique(yy[m],return_counts=True)
                tied=float(value_counts.max()/m.sum())
                if np.ptp(yy[m])==0 or tied>CONSTANT_CELL_TIED_FRACTION:
                    constant.append({'population':str(pp[m][0]),'genotype':str(gg[m][0]),'n':int(m.sum()),'most_common_fraction':tied})
            row['constant_cells']=constant
            if constant:row['result_flag']='tested_with_constant_cell'
        row['smallest_genotype_population_cell']=int(np.bincount(cells).min())
        if len(set(pp))==1 and base.shape[1]==1 and len(set(cc))==n:
            vals=[z[gg==lev] for lev in levels]
            dev=[np.abs(vv-np.median(vv)) for vv in vals]
            if any(np.ptp(vv)>0 for vv in dev):
                bf=stats.levene(*vals,center='median')
                if np.isfinite(bf.pvalue) and np.isfinite(bf.statistic):
                    store_f(row,'brown_forsythe_p',float(bf.pvalue),float(bf.statistic),len(levels)-1,n-len(levels))
        for p in np.unique(pp):
            for lev in levels:
                take=(pp==p)&(gg==lev);k=int(take.sum())
                if k<minimum:continue
                vals=yy[take]
                local_exp=int(np.frexp(np.max(np.abs(vals)))[1])
                scaled=np.ldexp(vals,-local_exp)
                local_offset=scaled-scaled[0]
                raw_var=in_original_units(np.var(local_offset,ddof=1),2*local_exp)
                adj_var=in_original_units(float(np.mean(v[take])),2*residual_exponent)
                strata.append(dict(marker=mid,scale=scale,population=p,genotype=lev,n=k,
                    mean=in_original_units(scaled.mean(),local_exp),sample_variance=raw_var,
                    adjusted_mean_squared_residual=adj_var,median_abs_deviation=in_original_units(np.median(np.abs(local_offset-np.median(local_offset))),local_exp)))
    if len(rows)==2 and all(row.get('variance_p') is not None for row in rows):
        # Intersection-union test of a variance association on both assessed scales.
        # The two tests share samples and may be arbitrarily dependent.
        shared=max(rows,key=lambda rr: rr['log_variance_p'])
        for row in rows:
            row['both_scales_p']=shared['variance_p'];row['log_both_scales_p']=shared['log_variance_p']
    for record in strata:
        record.update(fit['dispersion_units'][record['scale']])
    return rows,strata

def scale_directions(strata):
    """Compare within-population observed genotype variance orders on two scales."""
    from collections import defaultdict
    by_marker_pop=defaultdict(dict)
    for row in strata:
        if row.get('sample_variance') is None:continue
        key=(row['marker'],row['population'])
        by_marker_pop[key].setdefault(row['scale'],{})[row['genotype']]=Decimal(str(row['sample_variance']))
    results=[]
    for (marker,pop), scales in by_marker_pop.items():
        if len(scales)!=2 or 'raw' not in scales:continue
        alt=next(scale for scale in scales if scale!='raw')
        names=sorted(set(scales['raw']) & set(scales[alt]))
        if len(names)<2:continue
        ranks=[]
        for scale in ('raw',alt):
            unique=sorted({scales[scale][n] for n in names})
            lookup={v:j for j,v in enumerate(unique)}
            ranks.append({n:lookup[scales[scale][n]] for n in names})
        first,second=ranks
        tiers=defaultdict(list)
        for n in names:tiers[first[n]].append(second[n])
        largest=-1;reversed_pair=False
        for k in sorted(tiers):
            if min(tiers[k])<largest:reversed_pair=True;break
            largest=max(largest,max(tiers[k]))
        order=('reversal' if reversed_pair else 'no_observed_order' if len(tiers)==1 and len(set(second.values()))==1
               else 'same_order' if first==second else 'ties_differ')
        results.append(dict(marker=marker,population=pop,alternative_scale=alt,genotype_classes=len(names),
                            sample_variance_order=order,raw_rank=first,alternative_rank=second))
    return results


def finish(rows,strata,fit,data):
    markers=len({r['marker'] for r in rows})
    for row in rows:both_bonferroni(row,markers)
    families={'variance_p':'variance_q_BY','common_mean_p':'mean_q_BY','absolute_deviation_p':'absolute_deviation_q_BY',
              'variance_squared_p':'variance_squared_q_BY'}
    for col,target in families.items():
        # Reserve the full marker × evaluated-scale family, including untestable cells.
        adj=adjust_log_pvalues([r.get('log_'+col,0.) for r in rows],"BY")
        for r,logq in zip(rows,adj):
            r['log_'+target]=logq if r.get(col) is not None else None
            r[target]=probability(logq) if r.get(col) is not None else None
    summary={k:data[k] for k in ('species','assembly','trait','unit')}
    summary.update(scale_fit=fit,marker_count=len({r['marker'] for r in rows}),family_size=len(rows),tested=sum(r['status']=='tested' for r in rows),tested_with_constant_cell=sum(r.get('result_flag')=='tested_with_constant_cell' for r in rows),variance_calls_q05=sum(r['log_variance_q_BY'] is not None and r['log_variance_q_BY']<=math.log(.05) for r in rows),
                   mean_tested=sum(r.get('common_mean_p') is not None for r in rows),
                   mean_calls_q05=sum(r['log_mean_q_BY'] is not None and r['log_mean_q_BY']<=math.log(.05) for r in rows),
                   inference=CONTINUOUS_INFERENCE)
    if fit['trait_type']=='count':
        summary['inference']=COUNT_INFERENCE
    if fit['repeated_analysis_clusters']:
        summary['cluster_inference']='Require at least max(8, min_group) independent clusters per genotype and connected supported within-population contrasts. Report descriptive cells when independent replication is insufficient. F-reference degrees of freedom are capped at the smallest genotype carrier-cluster count minus one. The Wald approximation can remain inaccurate with few or influential clusters.'
    tables={'variance_association':rows,'population_dispersion':strata}
    if len({row['scale'] for row in rows})>1:
        tables['scale_direction']=scale_directions(strata)
    return {'execution_status':'complete' if summary['tested'] else 'partial','summary':summary,'tables':tables}

def run(payload,config):
    spec=prepare_inputs(payload,config);rows=[];strata=[];seen=set();mean_contrasts=[]
    markers=payload.get('markers')
    if not isinstance(markers,list) or not markers:raise ValueError("At least one marker is required.")
    bounded=spec[-1].get('bounded_variance')
    intervals=[]
    for marker in markers:
        r,s=analyze_marker(marker,spec,seen,mean_contrasts);rows.extend(r);strata.extend(s)
        if bounded:
            for cell in bv.marker_cells(r[0]['marker'],marker['genotypes'],spec):
                intervals.extend(bv.contrasts(cell,bounded,bv.family_size(bounded,len(markers))))
    result=finish(rows,strata,spec[-1],payload)
    if mean_contrasts:result['tables']['common_mean_contrasts']=mean_contrasts
    if bounded:
        result['tables']['bounded_variance_contrasts']=intervals
        result['summary']['bounded_variance_family_size']=bv.family_size(bounded,len(markers))
    return result

EXAMPLE={'config':{'scale':'raw','min_group':8},'payload':{'species':'Mus musculus','assembly':'example','unit':'g','trait':'body mass',
    'samples':[{'id':f'm{i}','y':28+(1 if i%2 else 2.4)*math.sin(i*1.71)+i%2} for i in range(48)],
    'markers':[{'id':'demonstration','genotypes':[str(i%2) for i in range(48)]}]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],question_en=LOCALES['en'][1],
    scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

