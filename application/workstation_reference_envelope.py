"""Sensitivity envelope over prespecified signed LD reference panels. Workstation only.

Every posterior is fitted to exactly the same regional scores and prior by finemap._run_single.
A union certificate applies only to the listed panel × noise scenarios; no Bayesian model
probabilities, independent replications, causal validation, or multiple-signal effects are inferred.
"""
import math
import re
import numpy as np
from scipy.special import logsumexp

BASE={'region_id','assembly','summary_source','variant_ids','effect_alleles','other_alleles','z_scores'}
LD={'ld_source','ld_assembly','ld_measure','same_forward_strand_confirmed','ld_variant_ids',
    'ld_effect_alleles','ld_other_alleles','ld_correlation'}
META={'contig','start_bp','end_bp','positions_bp','panels_frozen_before_scores','noise_grid_frozen_before_scores','panel_selection_source','reference_panels'}
PANEL={'panel_id','population','sample_size','ld_contig','ld_positions_bp'}
CFG={'mode','noise_variances','prior_score_sd','prior_null_probability','credible_mass','variant_prior_weights','prior_source'}
CAP_PANELS=4
CAP_VARIANTS=128
CAP_NOISE=8

def text(x,key):
    if not isinstance(x,str) or not x.strip() or x!=x.strip() or len(x)>512:raise ValueError('Document '+key+' without surrounding whitespace (up to 512 characters).')
    return x

def coord(x):
    if type(x) is not int or not 1<=x<=2**53-1:raise ValueError('Use exact positive 1-based coordinates in this assembly.')
    return x

def mass_and_test(rows, lognull, members, threshold):
    """Compare *unconditional* mass with threshold via inside:outside odds, including the null outside."""
    inside=[r['log_pip'] for r in rows if r['variant_id'] in members]
    if not inside:return 0.,False
    outside=[lognull]+[r['log_pip'] for r in rows if r['variant_id'] not in members]
    a=float(logsumexp(inside)); b=float(logsumexp(outside));d=a-b
    mass=math.exp(-np.logaddexp(0.,-d))
    return mass,d>=threshold

def credible(rows,lognull,target):
    # Numerical ties enlarge the cutoff set; we never drop a member only on the
    # basis of sorting order. Center the log posterior before summing odds.
    n=len(rows)
    ranking=sorted(rows,key=lambda r:(-r['log_pip'],r['variant_id']))
    lp=[r['log_pip'] for r in ranking]
    prefix=np.logaddexp.accumulate(lp)
    suffix=np.logaddexp.accumulate([lognull]+lp[::-1])[::-1]
    threshold=math.log(target)-math.log1p(-target)
    for j in range(n):
        if prefix[j]-suffix[j+1]<threshold:continue
        # Centered log posterior includes the prior odds. A large common BF
        # must never become a tolerance that erases a resolvable difference in priors.
        for cut in range(j,n):
            edge=ranking[cut]['log_pip']
            chosen={r['variant_id'] for r in ranking if r['log_pip']>=edge}
            mass,ok=mass_and_test(ranking,lognull,chosen,threshold)
            if ok:return chosen,mass
        break
    return None,None

def run_envelope(data,cfg,engine):
    from finemap import _scalar, _labels
    if not isinstance(data,dict) or set(data)-{'regional_score_templates','whole_region_null'}!=BASE|META:raise ValueError('Provide a single shared regional summary, explicit coordinates and the predeclared reference panels.')
    if type(cfg) is not dict or set(cfg)-CFG or cfg.get('mode')!='reference_panel_envelope':raise ValueError('Use a common prior and fixed noise grid. Separate null calibrations or panel-specific priors cannot certify this envelope.')
    grid=cfg.get('noise_variances')
    if not isinstance(grid,list) or not 1<=len(grid)<=CAP_NOISE:raise ValueError('Specify one to eight noise scenarios shared by every panel.')
    mass=_scalar(cfg.get('credible_mass'),'credible_mass')
    if not 0<mass<1:raise ValueError('Use a target posterior mass strictly between zero and one.')
    threshold=math.log(mass)-math.log1p(-mass)
    if data['panels_frozen_before_scores'] is not True or data['noise_grid_frozen_before_scores'] is not True:raise ValueError('Freeze the panel choices and noise grid before inspecting the target scores.')
    selection=text(data['panel_selection_source'],'panel selection')
    for k in ('assembly','region_id','contig','summary_source'):text(data[k],k)
    ids=_labels(data['variant_ids'],'variant_ids',distinct=True)
    if not 1<=len(ids)<=CAP_VARIANTS:raise ValueError('Reference-panel envelope: 1–128 fixed regional variants; no variants are dropped.')
    pos=data['positions_bp'];start,end=coord(data['start_bp']),coord(data['end_bp'])
    if start>end or not isinstance(pos,list) or len(pos)!=len(ids) or any(not start<=coord(v)<=end for v in pos):
        raise ValueError('All coordinates must lie within the same prespecified closed region.')
    for k in ('effect_alleles','other_alleles'):
        av=data[k]
        if not isinstance(av,list) or len(av)!=len(ids) or any(not isinstance(a,str) or len(a)>256 or not re.fullmatch('[ACGT]+',a) for a in av):
            raise ValueError('Supply normalized uppercase forward-strand A/C/G/T biallelic alleles.')
    genes=list(zip(data['effect_alleles'],data['other_alleles']))
    if len({(q,tuple(sorted(pair))) for q,pair in zip(pos,genes)})!=len(ids):raise ValueError('Repeated genomic variant under multiple IDs.')
    expected=dict(zip(ids,pos));panels=data['reference_panels'];panel_ids=set();sources=set()
    if not isinstance(panels,list) or not 2<=len(panels)<=CAP_PANELS:raise ValueError('Supply two to four identified reference panels.')
    common={k:data[k] for k in BASE};settings={k:v for k,v in cfg.items() if k!='mode'}
    postrows=[];fits=[];models=[]
    templates=None;score_rows=[];joint=False;joint_rows=[]
    full_design = None
    full_rows = []
    if 'whole_region_null' in data:
        import workstation_projection_omnibus as om
        full_design = data['whole_region_null']
        if (not isinstance(full_design, dict) or set(full_design) != {'source','region_fixed_before_scores','gaussian_null_confirmed'}
                or full_design['region_fixed_before_scores'] is not True or full_design['gaussian_null_confirmed'] is not True):
            raise ValueError('Document a prespecified full region and the Gaussian null covariance assumption.')
        origin = text(full_design['source'], 'region definition source')
        if origin.casefold() == data['summary_source'].casefold():
            raise ValueError('Describe the independent source used to define the region before inspecting its target scores.')
    if 'regional_score_templates' in data:
        import workstation_regional_templates as rt
        template_source,templates=rt.prepare(data['regional_score_templates'], data)
        joint=data['regional_score_templates'].get('include_joint_subspace',False)
        if joint:import workstation_projection_omnibus as om
    for p in panels:
        if not isinstance(p,dict) or set(p)!=LD|PANEL:raise ValueError('Each panel needs source, cohort, size, coordinates, alleles and signed correlations.')
        name=text(p['panel_id'],'panel_id');src=text(p['ld_source'],'ld_source');text(p['population'],'population')
        if name.casefold() in panel_ids or src.casefold() in sources:raise ValueError('Panel IDs and documented data sources must be distinct.')
        panel_ids.add(name.casefold());sources.add(src.casefold())
        if type(p['sample_size']) is not int or not 2<=p['sample_size']<=2**53-1:raise ValueError('Each panel needs an exact sample size of at least two.')
        names=_labels(p['ld_variant_ids'],'ld_variant_ids',distinct=True);pp=p['ld_positions_bp']
        if p['ld_contig']!=data['contig'] or set(names)!=set(ids) or not isinstance(pp,list) or len(pp)!=len(ids) or any(coord(v)!=expected[j] for j,v in zip(names,pp)):
            raise ValueError('Panel '+name+': contig, variant IDs and positions must match the shared summary after reordering.')
        opts={'include_geometry':False}
        if templates is not None or full_design is not None:
            def collect(eig,Q,z,tol,scenarios,aligned_ld):
                if full_design is not None:
                    full_rows.extend(om.panel_omnibus(None,name,eig,Q,z,tol,scenarios,aligned_ld,whole_region_only=True))
                if templates is not None:
                    args=(templates,name,eig,Q,z,tol,scenarios)
                    score_rows.extend(rt.panel_scores(*args))
                    if joint:joint_rows.extend(om.panel_omnibus(*args,aligned_ld=aligned_ld))
            opts['null_observer']=collect
        try:res=engine({**common,**{k:p[k] for k in LD}},settings,**opts)
        except ValueError as err:raise ValueError(f'Panel {name}: {err}') from err
        for sc in sorted(res['scenarios'],key=lambda a:a['noise_variance']):
            row=dict(panel_id=name,ld_source=src,population=p['population'],sample_size=p['sample_size'],noise_variance=sc['noise_variance'],
                     ld_rank=res['ld_rank'],flipped_variants=res['ld_columns_flipped'],status=sc['status'],
                     posterior_null=sc.get('posterior_null'),log_posterior_null=sc.get('log_posterior_null'),posterior_typed_signal=None,
                     leading_variant_ids=None,credible_members=None,credible_mass=None,union_mass=None,intersection_mass=None,log_mass_outside_union=None)
            models.append(row);scrows=sc.get('rows') or []
            if sc['status']!='complete':
                fits.append(None);continue
            null=sc['log_posterior_null'];chosen,attained=credible(scrows,null,mass)
            row['posterior_typed_signal']=min(1.,math.exp(float(logsumexp([r['log_pip'] for r in scrows]))))
            best=max(r['log_pip'] for r in scrows)
            row['leading_variant_ids']=sorted(r['variant_id'] for r in scrows if r['log_pip']==best)
            row.update(status='attained' if chosen is not None else 'insufficient_unconditional_mass',credible_members=sorted(chosen) if chosen is not None else None,credible_mass=attained)
            fits.append((scrows,null,chosen))
            for r in scrows:
                postrows.append(dict(panel_id=name,noise_variance=sc['noise_variance'],variant_id=r['variant_id'],effect_allele=r['effect_allele'],pip=r['pip'],log_pip=r['log_pip'],log_bf=r['log_bf'],member=(r['variant_id'] in chosen) if chosen is not None else None))
    every=all(f and f[2] is not None for f in fits)
    union=inter=None; floor=inter_floor=None;cert=False
    if every:
        sets=[f[2] for f in fits];union=set.union(*sets);inter=set.intersection(*sets)
        passed=[]
        for row,(rs,nu,_) in zip(models,fits):
            row['union_mass'],ok=mass_and_test(rs,nu,union,threshold);passed.append(ok)
            row['intersection_mass'],_=mass_and_test(rs,nu,inter,threshold)
            # When union mass rounds to 1, retain the finite log probability
            # outside the union (null included) for readers and downstream checks.
            denom=float(logsumexp([nu]+[r['log_pip'] for r in rs]))
            row['log_mass_outside_union']=float(logsumexp([nu]+[r['log_pip'] for r in rs if r['variant_id'] not in union]))-denom
        floor=min(r['union_mass'] for r in models);inter_floor=min(r['intersection_mass'] for r in models);cert=all(passed)
    attained_n=sum(f is not None and f[2] is not None for f in fits)
    variants=[]
    for idv in sorted(ids):
        relevant=[r for r in postrows if r['variant_id']==idv]
        variants.append(dict(variant_id=idv,membership_count=sum(r['member'] is True for r in relevant),models_with_sets=attained_n,
                             requested_models=len(models),evaluated_models=len(relevant),minimum_pip=min((r['pip'] for r in relevant),default=None),maximum_pip=max((r['pip'] for r in relevant),default=None),
                             union_member=None if not every else idv in union,intersection_member=None if not every else idv in inter))
    result=dict(status='complete' if cert else 'partial',summary=dict(mode='reference_panel_envelope',region=data['region_id'],assembly=data['assembly'],contig=data['contig'],interval=[start,end],
               summary_source=data['summary_source'],selection_source=selection,requested_models=len(models),panels=len(panels),variants=len(ids),
               computed_models=sum(f is not None for f in fits),models_with_sets=attained_n,target_mass=mass,certified=cert,union=sorted(union) if cert else None,minimum_union_mass=floor if cert else None,
               intersection=sorted(inter) if every else None,minimum_intersection_mass=inter_floor,prior_source=settings['prior_source']),
           tables={'reference_panel_models':models,'panel_membership':variants,'panel_variant_posteriors':postrows,
                   'outside_panel_model':[dict(situation='multiple_causal_signals',modeled=False),dict(situation='untyped_causal_variant',modeled=False),dict(situation='unlisted_reference_population',modeled=False)]},
           formulae=[r'k_m=\min\{k:\sum_{i=1}^{k}P_m(j_i)\geq q\},\quad C_m=\{j:P_m(j)\geq P_m(j_{k_m})\}\quad(P_m(j_i)\text{ nonincreasing})',
                    r'U=\bigcup_m C_m,\quad I=\bigcap_m C_m,\quad B_U=\min_m \sum_{j\in U}P_m(j)\geq q',
                    r'B_I=\min_m\sum_{j\in I}P_m(j)\quad(\text{not necessarily }\geq q)'],
           references=['https://doi.org/10.1038/s41588-026-02780-y','https://doi.org/10.1371/journal.pgen.1010299'],
           method_basis='Published external-LD mismatch studies motivate sensitivity analysis. This union certificate follows from set inclusion and monotonicity of probability and is not an implementation of RSparsePro or multi-signal SuSiE.',
           definition='For each model, use unconditional posterior mass including its explicit null. A cutoff includes all equal centered posterior log probabilities; no tolerance based on a common, possibly huge Bayes factor is applied. Exactly equal or opposite LD templates share their sufficient statistics; priors still distinguish posterior odds. Form U as the union and I as the intersection only if each declared model admits a set. Audit P_m(U), P_m(I) separately for all models.',
           scope='An envelope over only the stated panels and noise grid, treating their LD matrices as given. Reusing one GWAS is not independent evidence. No multiplication, averaging, causal proof, empirical coverage guarantee, panel-sampling model or guarantee for unlisted populations. The intersection is descriptive; untyped and multiple causal signals are outside the model.')
    if all(f is not None for f in fits):
        result['summary']['minimum_typed_signal_mass']=min(r['posterior_typed_signal'] for r in models)
        result['summary']['maximum_typed_signal_mass']=max(r['posterior_typed_signal'] for r in models)
    if templates is not None:rt.finish(result,template_source,templates,score_rows,len(panels)*len(grid))
    if joint:
        planned_models=[(p['panel_id'],_scalar(v,'noise_variances')) for p in panels for v in grid]
        rt.finish_joint(result,joint_rows,om.summarize_omnibus(joint_rows,len(planned_models)),planned_models)
    if full_design is not None:
        from workstation_regional_templates import adjust
        robust=om.summarize_omnibus(full_rows,len(models))
        family=result['tables'].get('template_and_joint_family') or result['tables'].get('template_family_scores',[])
        tests=[dict(hypothesis_kind=row.get('hypothesis_kind','fixed_direction'),template_id=row['template_id'],
                    status=row['status'],log10_p_worst=row['log10_p_worst'],log10_p_holm=None) for row in family]
        tests.append(dict(hypothesis_kind='whole_region',template_id=None,status=robust['status'],
                          log10_p_worst=robust['log10_p_worst'],log10_p_holm=None))
        adjust(tests,'log10_p_holm')
        result['tables'].update(whole_region_family=tests,whole_region_scenarios=full_rows)
        result['summary'].update(whole_region_tested=robust['status']=='complete',
                                 whole_region_log10_p=robust['log10_p_worst'],
                                 whole_region_log10_p_holm=tests[-1]['log10_p_holm'])
        result['formulae'].append(r'T_m=z^T S_m^+z,\quad T_m\sim\chi^2_{\mathrm{rank}(S_m)},\quad p_{\mathrm{region}}=\max_m p_m')
        if om.SOURCE not in result['references']:result['references'].append(om.SOURCE)
        result['whole_region_scope']='Fixed whole-region zero-mean Gaussian test on the submitted scores; the largest tail probability is reported only when every prespecified covariance is assessable. The tested family includes all requested directions and joint tests. Use the combined Holm column when interpreting them together. LD sampling uncertainty and selection among regions need separate handling. A regional test cannot identify a causal marker.'
        if robust['status']!='complete':result['status']='partial'
    return result
