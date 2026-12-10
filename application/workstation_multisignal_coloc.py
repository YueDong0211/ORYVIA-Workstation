"""Finite regional model, two independent studies with prespecified count priors."""
from fractions import Fraction
from itertools import combinations
from math import lcm
import math
import json
from pathlib import Path

import numpy as np
from scipy.special import logsumexp
from workstation_covariance_certificate import log_bounds, number

MODE="finite_multisignal"
M=24
MAX_CONFIGURATION_PAIRS=100_000
MAX_STUDY_CONFIGURATIONS=4_096
STUDY_KEYS={"study_id","trait","score_scale","assembly","variant_ids","effect_alleles","other_alleles",
            "z_scores","ld_variant_ids","ld_effect_alleles","ld_other_alleles","ld_correlation","ld_measure","ld_assembly","ld_source"}
PAYLOAD={"variant_ids","positions","reference_alleles","alternate_alleles","chromosome","study1","study2","assumptions","sample_ids1","sample_ids2"}
CFG={"mode","count_weights1","count_weights2","member_weights1","member_weights2","score_prior_variance1","score_prior_variance2","shared_enrichment","prior_source"}
FLAGS={"independent_studies_confirmed","complete_prespecified_panel","same_forward_strand","matched_score_ld_confirmed","unshrunk_gaussian_scores"}
URLS=["https://doi.org/10.1371/journal.pgen.1010299","https://doi.org/10.1371/journal.pgen.1009440","https://doi.org/10.1093/bioinformatics/btw018"]
FORMULAS=[
 dict(id="coloc.finite_score_bf",latex=r"z_t|b_t\sim N(R_tb_t,R_t),\quad \log B_t(C)=[W_t z_{t,C}^\top(I+W_tR_{t,CC})^{-1}z_{t,C}-\log\det(I+W_tR_{t,CC})]/2",
 meaning="Integrated zero-mean Gaussian score likelihood ratio against the all-null model for each fixed configuration, including the empty set.",
 symbols={"R":"signed LD in the corresponding study, with alleles aligned to the canonical alternate allele","C":"a subset of distinct typed markers allowed by the count prior","W":"prior variance of each active standardized score-scale latent coefficient; effects independent within and across traits conditional on configurations","B":"configuration-versus-null Bayes factor; empty configuration has B=1"},
 units="Signed marginal z scores and LD are dimensionless. W is on the squared standardized score-effect scale, not the raw phenotype variance.",
 assumptions=["Both studies satisfy the specified Gaussian score model and have independent sampling errors. Singular LD requires the score to lie in its exact column space."],reference_urls=URLS),
 dict(id="coloc.finite_pair_prior",latex=r"p(C,D)\propto p_1(C)p_2(D)\eta^{|C\cap D|},\quad p_t(C)=q_{t,|C|}\prod_{j\in C}u_{tj}/\sum_{|F|=|C|}\prod_{j\in F}u_{tj}",
 meaning="Explicit finite configuration prior. Normalize within cardinality, then normalize the joint prior after the shared-site multiplier.",
 symbols={"q":"normalized base probabilities for k=0 through the prespecified maximum active count for this study","u":"externally fixed positive marker weights","eta":"shared-membership enrichment per shared site; at one the prior factors across studies"},
 units="Count and member probabilities, enrichment odds and model weights are dimensionless.",
 assumptions=["Choices of panel, weights, enrichment and effect variances are fixed before score inspection. Positive enrichment changes marginal cardinality distributions; induced priors are reported."],reference_urls=URLS),
 dict(id="coloc.finite_shared_post",latex=r"p(C,D|z_1,z_2)\propto B_1(C)B_2(D)p(C,D),\quad P_{\rm share}=\sum_{C\cap D\ne\varnothing}p(C,D|z_1,z_2)",
 meaning="Sum over the complete finite configuration grid. Marginal PIP and shared-site probability have separate event definitions.",
 symbols={"P_share":"probability of at least one shared typed marker","PIP_tj":"sum over all pairs in which study t contains site j","P_shared_j":"sum over all pairs in which both studies contain site j"},
 units="Posterior probabilities are dimensionless; logarithms are natural. Sum of shared-site probabilities is the expected number of shared markers.",
 assumptions=["Study-specific fixed count priors, no untyped variant, and independent study likelihoods. Posterior support does not establish mediation or direction."],reference_urls=URLS)]


def text(v,name):
    if not isinstance(v,str) or not v or v.strip()!=v or len(v)>512 or any(ord(c)<32 for c in v):
        raise ValueError(f"Provide a nonempty, unpadded {name}")
    return v


def numbers(values,name,n):
    if not isinstance(values,list) or len(values)!=n:raise ValueError(f"{name} does not match the declared dimension")
    return [number(str(x) if type(x) is float else x,name) for x in values]


def ids(values,name):
    if not isinstance(values,list) or not values:raise ValueError(f"{name} must be a list of distinct IDs")
    rows=[text(x,name) for x in values]
    if len(set(rows))!=len(rows):raise ValueError(f"Duplicate {name}")
    return rows


def check_support(R,z):
    """Exact rational PSD and range test, including perfect LD and zero pivots."""
    work=[row[:] for row in R]; residual=z[:]; n=len(z); rank=0
    for k in range(n):
        d=work[k][k]
        if d<0:raise ValueError("Signed LD is not positive semidefinite; check panel and alignment")
        if d==0:
            if any(work[i][k] for i in range(k+1,n)):raise ValueError("Signed LD has an indefinite zero-pivot block")
            if residual[k]:raise ValueError("Score vector is outside the exact support of this singular LD matrix")
            continue
        rank+=1
        for i in range(k+1,n):
            h=work[i][k]/d
            residual[i]-=h*residual[k]
            for j in range(i,n):
                work[j][i]-=h*work[j][k]
                work[i][j]=work[j][i]
    return rank


def reconcile_ld(matrix,policy):
    """Opt-in reconciliation of paired entries at binary64 round-off scale only."""
    n=len(matrix); pair_count=0; diag_count=0
    largest_asym=Fraction(0);largest_change=Fraction(0)
    for j in range(n):
        diag=matrix[j][j]
        if diag!=1:
            if policy!="roundoff_only" or abs(diag-1)>8*Fraction.from_float(math.ulp(1.0)):
                raise ValueError("LD diagonal must equal one; material diagonal errors cannot be reconciled")
            largest_change=max(largest_change,abs(diag-1));matrix[j][j]=Fraction(1);diag_count+=1
        for k in range(j):
            x,y=matrix[j][k],matrix[k][j]
            if max(abs(x),abs(y))>1+8*Fraction.from_float(math.ulp(1.0)):
                raise ValueError("LD coefficients exceed the signed correlation range")
            tol=8*Fraction.from_float(math.ulp(float(max(abs(x),abs(y)))))
            gap=abs(x-y);largest_asym=max(largest_asym,gap)
            if gap and (policy!="roundoff_only" or gap>tol):
                raise ValueError("LD symmetry mismatch; only explicitly requested binary64 roundoff reconciliation is supported")
            v=(x+y)/2
            if abs(v)>1:
                if policy!="roundoff_only":raise ValueError("Signed LD coefficients must be within [-1,1]")
                v=max(Fraction(-1),min(Fraction(1),v))
            if x!=v or y!=v:
                pair_count+=1;largest_change=max(largest_change,abs(v-x),abs(v-y))
                matrix[j][k]=matrix[k][j]=v
    return dict(ld_roundoff_policy=policy,adjusted_pairs=pair_count,adjusted_diagonals=diag_count,
                max_input_asymmetry=str(largest_asym),max_entry_change=str(largest_change))


def parse_study(study,canonical,ref,alt,policy):
    if not isinstance(study,dict) or set(study)!=STUDY_KEYS:raise ValueError("Each study requires its own labeled z scores, signed LD, sources and assembly")
    for k in ("study_id","trait","assembly","ld_assembly","ld_source"):text(study[k],k)
    if study["assembly"] != study["ld_assembly"] or study["score_scale"]!="standardized_z" or study["ld_measure"]!="signed_r":
        raise ValueError("Use one assembly, unshrunk standardized z scores and signed correlations, in each study")
    n=len(canonical); sids=ids(study["variant_ids"],"study variant ID");lids=ids(study["ld_variant_ids"],"LD variant ID")
    if set(sids)!=set(canonical) or set(lids)!=set(canonical):raise ValueError("Both summary and LD axes must contain the entire canonical panel")
    def align(order,effect,other):
        if not isinstance(effect,list) or not isinstance(other,list) or len(effect)!=n or len(other)!=n:
            raise ValueError("Missing labeled effect/other allele pairs")
        idx={v:j for j,v in enumerate(order)}; perm=[];signs=[]
        for j,v in enumerate(canonical):
            k=idx[v]; pair=(effect[k],other[k])
            if pair not in ((alt[j],ref[j]),(ref[j],alt[j])):raise ValueError(f"Unresolved forward allele pair at {v}")
            perm.append(k);signs.append(1 if pair==(alt[j],ref[j]) else -1)
        return perm,signs
    sp,ss=align(sids,study["effect_alleles"],study["other_alleles"])
    lp,ls=align(lids,study["ld_effect_alleles"],study["ld_other_alleles"])
    rawz=numbers(study["z_scores"],"z_scores",n)
    if max(map(abs,rawz))>10**6:raise ValueError("Score exceeds the supported numerical range; check units")
    z=[rawz[k]*ss[j] for j,k in enumerate(sp)]
    raw=study["ld_correlation"]
    if not isinstance(raw,list) or len(raw)!=n: raise ValueError("LD matrix is not square")
    raw=[numbers(row,"LD coefficients",n) for row in raw]
    if lcm(*(v.denominator for row in raw for v in row)).bit_length()>512:raise ValueError("LD matrix exceeds the supported exact-denominator budget")
    R=[[raw[lp[j]][lp[k]]*ls[j]*ls[k] for k in range(n)] for j in range(n)]
    reconciliation=reconcile_ld(R,policy)
    rank=check_support(R,z)
    return dict(z=z,R=R,diagnostic={**reconciliation,"study_id":study["study_id"],"trait":study["trait"],"assembly":study["assembly"],"ld_source":study["ld_source"],"rank":rank,"score_reordered":sp!=list(range(n)),"ld_reordered":lp!=list(range(n)),"score_flipped_ids":[v for v,k in zip(canonical,ss) if k<0],"ld_flipped_ids":[v for v,k in zip(canonical,ls) if k<0]})


def parameters(config):
    if not isinstance(config,dict) or (not CFG<=set(config) or set(config)-CFG-{"ld_roundoff_policy"}) or config["mode"]!=MODE:raise ValueError("Supply the complete finite two-study prior configuration")
    if config.get("ld_roundoff_policy","strict") not in ("strict","roundoff_only"):raise ValueError("Unknown signed LD roundoff policy")
    text(config["prior_source"],"prior source")
    q=[];wv=[]
    for t in ("1","2"):
        raw=config["count_weights"+t]
        if not isinstance(raw,list) or not 1<=len(raw)<=M+1:
            raise ValueError("Give count weights in order from zero to the maximum active count")
        mass=numbers(raw,"count weights",len(raw))
        if min(mass)<0 or sum(mass)==0:raise ValueError("Count weights must be nonnegative with positive total")
        q.append([v/sum(mass) for v in mass])
        wv.append(numbers([config["score_prior_variance"+t]],"score-effect prior variance",1)[0])
    eta=numbers([config["shared_enrichment"]],"shared enrichment",1)[0]
    if min(wv)<=0 or eta<0:raise ValueError("Prior effect variances must be positive; shared enrichment must be nonnegative")
    return q,wv,eta


def configuration_plan(n,cardinality_priors):
    orders=[list(range(len(prior))) for prior in cardinality_priors]
    def sizes(allowed):
        return [sum(math.comb(n,k) for k in side) for side in allowed]
    def within_budget(counts):
        return max(counts)<=MAX_STUDY_CONFIGURATIONS and math.prod(counts)<=MAX_CONFIGURATION_PAIRS
    full=sizes(orders)
    # Preserve the traditional complete configuration table when it fits. A zero
    # cardinality prior makes every configuration in that layer exactly inactive.
    if within_budget(full):
        return orders,full
    supported=[[k for k,mass in enumerate(prior) if mass>0] for prior in cardinality_priors]
    active=sizes(supported)
    if not within_budget(active):
        raise ValueError(f"Requested {active[0]} × {active[1]} positive-count-prior configurations; local exact enumeration supports at most {MAX_STUDY_CONFIGURATIONS} per study and {MAX_CONFIGURATION_PAIRS} pairs. Prespecify a smaller region or count range.")
    return supported,full


def parse(payload,cfg,*,with_configuration_plan=False):
    q,wv,eta=parameters(cfg)
    if not isinstance(payload,dict) or set(payload)-PAYLOAD or PAYLOAD-{"sample_ids1","sample_ids2"}-set(payload):raise ValueError("Missing or unknown two-study panel fields")
    canonical=ids(payload["variant_ids"],"canonical variant ID");n=len(canonical)
    if not 2<=n<=M:raise ValueError(f"Use 2–{M} prespecified biallelic variants for exact configuration enumeration")
    if any(len(mass)>n+1 for mass in q):
        raise ValueError("The maximum active count exceeds the number of typed markers")
    plan=configuration_plan(n,q)
    text(payload["chromosome"],"chromosome")
    pos,ref,alt=[payload[k] for k in ("positions","reference_alleles","alternate_alleles")]
    if any(not isinstance(row,list) or len(row)!=n for row in (pos,ref,alt)):raise ValueError("Canonical positions/alleles must match variant IDs")
    if any(type(p) is not int or not 1<=p<=2**53-1 or a not in ("A","C","G","T") or b not in ("A","C","G","T") or a==b for p,a,b in zip(pos,ref,alt)) or len({(p,tuple(sorted((a,b)))) for p,a,b in zip(pos,ref,alt)})!=n:
        raise ValueError("Require positive one-based positions and unique forward biallelic SNPs")
    if not isinstance(payload["assumptions"],dict) or set(payload["assumptions"])!=FLAGS or any(v is not True for v in payload["assumptions"].values()):
        raise ValueError("Confirm independent studies, matched signed LD, common strand, complete prespecified panel and Gaussian marginal scores")
    if eta==0 and not any(x>0 and y>0 and j+k<=n for j,x in enumerate(q[0]) for k,y in enumerate(q[1])):
        raise ValueError("No positive-prior pair can satisfy the nonsharing constraint on this panel")
    studies=[parse_study(payload["study"+t],canonical,ref,alt,cfg.get("ld_roundoff_policy","strict")) for t in ("1","2")]
    if payload["study1"]["study_id"]==payload["study2"]["study_id"] or payload["study1"]["assembly"]!=payload["study2"]["assembly"]:
        raise ValueError("Two different studies and one reference assembly are required")
    if ("sample_ids1" in payload)!=("sample_ids2" in payload):raise ValueError("List sample IDs for both studies or declare sampling independence without IDs")
    if "sample_ids1" in payload and set(ids(payload["sample_ids1"],"study 1 sample ID"))&set(ids(payload["sample_ids2"],"study 2 sample ID")):
        raise ValueError("Study samples overlap; the independent study likelihood is inapplicable")
    weights=[]
    for t in ("1","2"):
        v=cfg["member_weights"+t]
        if v=="uniform": u=[Fraction(1)]*n
        elif isinstance(v,dict) and set(v)==set(canonical):u=numbers([v[key] for key in canonical],"member weights",n)
        else:raise ValueError("Member weights must be uniform or keyed by the complete panel IDs")
        if min(u)<=0:raise ValueError("All declared marker weights must be positive")
        weights.append(u)
    parsed=canonical,studies,q,wv,weights,eta
    return (*parsed,plan) if with_configuration_plan else parsed


def logq(x):
    a,b=log_bounds(x)
    return (a+b)/2


def logbf(z,R,C,W):
    if not C:return Fraction(0)
    a=1+W; k=C[0]; quad=W*z[k]**2/a; det=a
    if len(C)==2:
        h=C[1];off=W*R[k][h];d=a-off*off/a
        quad+=W*(z[h]-off*z[k]/a)**2/d;det*=d
    if len(C)>2:
        # Exact LDL elimination of I + W R[C,C]. Positive definiteness follows
        # from W > 0 and the positive semidefinite support check for R.
        A=[[W*R[i][j]+int(i==j) for j in C] for i in C]
        residual=[z[j] for j in C]
        quad=Fraction(0)
        det=Fraction(1)
        for j in range(len(C)):
            pivot=A[j][j]
            det*=pivot
            quad+=W*residual[j]**2/pivot
            for k in range(j+1,len(C)):
                multiplier=A[k][j]/pivot
                residual[k]-=multiplier*residual[j]
                for h in range(k,len(C)):
                    A[h][k]-=multiplier*A[h][j]
    return (quad-logq(det))/2


def prepare_configs(C,study,count_prior,member_prior,W):
    bases=[math.prod((member_prior[j] for j in c),start=Fraction(1)) for c in C]
    sums=[sum(v for c,v in zip(C,bases) if len(c)==k) for k in range(len(count_prior))]
    probs=[count_prior[len(c)] * v/sums[len(c)] for c,v in zip(C,bases)]
    bfs=[logbf(study["z"],study["R"],c,W) for c in C]
    lp=[logq(v) if v else None for v in probs]; ls=[l+b if l is not None else None for l,b in zip(lp,bfs)]
    # Center the exact rational quadratic terms before converting differences to binary64.
    def offset(values):
        shift=max(x for x in values if x is not None)
        return np.array([float(x-shift) if x is not None else -np.inf for x in values])
    return (offset(lp),lp),(offset(ls),ls),bfs


def mass(logweights,mask):
    entries=logweights[mask]
    if not entries.size or not np.isfinite(entries).any():return 0.,None
    ln=min(0.,float(logsumexp(entries)))
    return min(1.,float(np.exp(ln))),ln


def analyze(payload,cfg,outdir=None):
    ids_,studies,q,wv,u,eta,(orders,full_counts)=parse(payload,cfg,with_configuration_plan=True);n=len(ids_)
    panels=[[c for k in side for c in combinations(range(n),k)] for side in orders]
    indicators=[np.array([[int(j in c) for j in range(n)] for c in panel],dtype=np.int8) for panel in panels]
    cards=[a.sum(axis=1) for a in indicators]
    overlap=indicators[0]@indicators[1].T
    P,Q,bf=zip(*(prepare_configs(panels[t],study,q[t],u[t],wv[t]) for t,study in enumerate(studies)))
    enrichment=(np.where(overlap>0,-np.inf,0.) if eta==0 else overlap*float(logq(eta)))
    def pair(x):
        if eta==0:
            # The separate study optima may be incompatible. Center allowed pairs
            # while their quadratic log scores still have rational precision.
            left,right=x[0][1],x[1][1]
            ranked=sorted((j for j,v in enumerate(right) if v is not None),key=lambda j:right[j],reverse=True)
            best=[]
            for j,v in enumerate(left):
                if v is None:continue
                k=next((k for k in ranked if overlap[j,k]==0),None)
                if k is not None:best.append(v+right[k])
            if not best:raise ValueError("No allowed configuration pair has positive mass")
            shift=max(best);joint=np.full(overlap.shape,-np.inf)
            for j,v in enumerate(left):
                if v is None:continue
                for k in ranked:
                    if overlap[j,k]==0:joint[j,k]=float((v+right[k])-shift)
        else:
            joint=x[0][0][:,None]+x[1][0][None,:]+enrichment
        norm=logsumexp(joint)
        if not np.isfinite(norm):raise ValueError("No allowed configuration pair has positive prior under the supplied cardinalities and enrichment")
        return joint-norm
    prior,post=pair(P),pair(Q)
    left,right=cards[0][:,None],cards[1][None,:]
    masks={"neither":(left==0)&(right==0),
           "only_study_1":(left>0)&(right==0),
           "only_study_2":(left==0)&(right>0),
           "both_disjoint":(left>0)&(right>0)&(overlap==0),
           "one_shared":overlap==1,"two_shared":overlap==2}
    for k in range(3,min(map(len,q))):
        masks[f"shared_{k}"]=overlap==k
    classes=[]
    for key,mask in masks.items():
        prob,ln=mass(post,mask); pp,_=mass(prior,mask)
        classes.append(dict(event=key,prior_probability=pp,posterior_probability=prob,log_posterior_probability=ln))
    shared,logshared=mass(post,overlap>0);no_shared,lognone=mass(post,overlap==0)
    variants=[];counts=[]
    margins=[logsumexp(post,axis=axis) for axis in (1,0)]
    prior_margins=[logsumexp(prior,axis=axis) for axis in (1,0)]
    configs=[]
    for t in range(2):
        card=cards[t]
        for k in range(len(q[t])):
            v,z=mass(margins[t],card==k); priorv,_=mass(prior_margins[t],card==k)
            counts.append(dict(study=t+1,active_markers=k,base_count_prior=float(q[t][k]),induced_count_prior=priorv,posterior_probability=v,log_posterior_probability=z))
        for j,c in enumerate(panels[t]):
            z=margins[t][j]
            configs.append(dict(study=t+1,variant_ids=[ids_[k] for k in c],log_bayes_factor=float(bf[t][j]),posterior_probability=float(np.exp(z)) if np.isfinite(z) else 0.,log_posterior_probability=min(0.,float(z)) if np.isfinite(z) else None))
    for j,v in enumerate(ids_):
        a,b=(inc[:,j].astype(bool) for inc in indicators);p1,l1=mass(margins[0],a);p2,l2=mass(margins[1],b); ps,ls=mass(post,a[:,None]&b[None,:])
        variants.append(dict(variant_id=v,position=payload["positions"][j],study1_pip=p1,study2_pip=p2,shared_site_probability=ps,log_study1_pip=l1,log_study2_pip=l2,log_shared_site_probability=ls))
    summary=dict(mode=MODE,variant_n=n,configurations_per_study=len(panels[0]) if len(panels[0])==len(panels[1]) else None,configuration_counts=[len(panel) for panel in panels],maximum_active_counts=[len(mass)-1 for mass in q],configuration_pairs=int(overlap.size),any_shared=shared,no_shared=no_shared,log_any_shared=logshared,log_no_shared=lognone,family_available=True,multiple_causal_variant_model=True,mediation_identified=False)
    summary.update(full_configuration_counts=full_counts,full_configuration_pairs=math.prod(full_counts),
                   zero_prior_counts_omitted=[[k for k in range(len(mass)) if k not in side] for side,mass in zip(orders,q)])
    tables=dict(configuration_events=classes,site_probabilities=variants,counts_by_study=counts,study_configurations=configs,alignment=[s["diagnostic"] for s in studies])
    result=dict(schema="oryvia.finite_multisignal_colocalization.v1",method_id="regional_colocalization",status="complete",summary=summary,tables=tables,rows=classes,config=cfg,
                scope="Finite conditional posterior on this complete typed panel. Each independent study has its own prespecified active-count prior; effects are independent given configurations. Shared support does not identify mediation or direction.",
                numerical_policy="Exact configuration enumeration; rational positive-definite elimination and centered log arithmetic; posterior sums use binary64 logsumexp. A zero probability with a finite log is underflow.",formulas=FORMULAS,references=URLS)
    if outdir is not None:
        dest=Path(outdir);dest.mkdir(parents=True,exist_ok=True)
        (dest/"regional_colocalization.json").write_text(json.dumps(result,ensure_ascii=False,allow_nan=False),encoding="utf8")
        (dest/"regional_colocalization_replay.json").write_text(json.dumps({"payload":payload,"config":cfg},ensure_ascii=False,allow_nan=False),encoding="utf8")
    return result


def example():
    v=["s1","s2","s3","s4"];n=len(v);ref=["A"]*n;alt=["G"]*n;r=[[1 if j==k else 0 for j in range(n)] for k in range(n)]
    def study(k,z):
        return dict(study_id="Synthetic cohort "+str(k),trait="Simulated quantitative trait "+str(k),score_scale="standardized_z",assembly="SYN_v1",variant_ids=v[:],effect_alleles=alt[:],other_alleles=ref[:],z_scores=z,ld_variant_ids=v[:],ld_effect_alleles=alt[:],ld_other_alleles=ref[:],ld_correlation=[row[:] for row in r],ld_measure="signed_r",ld_assembly="SYN_v1",ld_source="Matched synthetic LD study "+str(k))
    return {"method_id":"regional_colocalization","synthetic":True,
            "payload":dict(variant_ids=v,positions=[100,200,300,400],reference_alleles=ref,alternate_alleles=alt,chromosome="SYN1",study1=study(1,[9,8,0,0]),study2=study(2,[9,0,8,0]),assumptions=dict.fromkeys(sorted(FLAGS),True)),
            "config":dict(mode=MODE,count_weights1=["1/2","1/3","1/6"],count_weights2=["1/2","1/3","1/6"],member_weights1="uniform",member_weights2="uniform",score_prior_variance1=4,score_prior_variance2=4,shared_enrichment=1,prior_source="Fixed illustrative synthetic priors independent of scores")}
