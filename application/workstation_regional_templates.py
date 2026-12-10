"""Frozen score contrasts using the null eigensystem already validated by finemap.
These are frequentist tests of prespecified projections, independent of posterior priors.
"""
import math
import numpy as np
from scipy.special import log_ndtr
from fractions import Fraction

def prepare(spec, data):
    from finemap import _scalar
    from workstation_reference_envelope import text
    if not isinstance(spec,dict) or set(spec)-{'include_joint_subspace'}!={'source','independent_of_target','frozen_before_scores','region_fixed_before_scores','templates'}:
        raise ValueError('Supply template-family provenance, independent_of_target, frozen_before_scores and templates.')
    if 'include_joint_subspace' in spec and type(spec['include_joint_subspace']) is not bool:
        raise ValueError('include_joint_subspace must be true or false.')
    source=text(spec['source'],'template-family source')
    if source.casefold()==data['summary_source'].casefold() or spec['independent_of_target'] is not True or spec['frozen_before_scores'] is not True or spec['region_fixed_before_scores'] is not True:
        raise ValueError('The declared region, directions, weights and full template family must be independent of and fixed before reading the target scores.')
    ts=spec['templates']
    if not isinstance(ts,list) or not 1<=len(ts)<=32:
        raise ValueError('Specify one to 32 fixed regional templates.')
    ids=data['variant_ids'];alleles=dict(zip(ids,zip(data['effect_alleles'],data['other_alleles'])))
    out={}
    for t in ts:
        if not isinstance(t,dict) or set(t)!={'template_id','weights'}: raise ValueError('Each fixed template needs template_id and weights.')
        name=text(t['template_id'],'template_id')
        if name.casefold() in {k.casefold() for k in out}:raise ValueError('Use unique template IDs.')
        rows=t['weights']; lut={}
        if not isinstance(rows,list) or len(rows)!=len(ids):raise ValueError('Every target variant needs one explicit finite weight; missing does not mean zero.')
        for r in rows:
            if not isinstance(r,dict) or set(r)!={'variant_id','counted_allele','weight'}:raise ValueError('Each weight needs variant_id, counted_allele and weight.')
            i=r['variant_id'];a=r['counted_allele']
            if not isinstance(i,str) or i not in alleles or i in lut or a not in alleles[i]:raise ValueError('Template variant ID/allele mismatch or duplicate weight.')
            lut[i]=_scalar(r['weight'],'weight')*(1 if a==alleles[i][0] else -1)
        w=np.array([lut[i] for i in ids]);scale=float(np.max(abs(w)))
        if scale==0:raise ValueError('The regional template has no nonzero weight.')
        wn=w/scale
        if np.any((wn==0)&(w!=0)):raise ValueError('Template weight range exceeds precision after rescaling.')
        out[name]=(wn,scale)
    return source,out


def panel_scores(weights,name,eig,Q,z,tol,scenarios):
    records=[]
    for label,(w,scale) in weights.items():
        # A positive common scale changes neither direction nor standardized statistic.
        sw=math.fsum(float(a)*float(b) for a,b in zip(w,z));n2=math.fsum(float(x)**2 for x in w)
        # fsum fixes summation, not rounding within a product. Re-evaluate a nearly
        # cancelling numerator exactly for the stored double inputs, then round once.
        bound=math.fsum(abs(float(a)*float(b)) for a,b in zip(w,z))
        if abs(sw)<=32*np.finfo(float).eps*bound and bound:
            sw=float(sum(Fraction(float(a))*Fraction(float(b)) for a,b in zip(w,z)))
        proj=Q.T@w;lv=math.fsum(float(ev)*float(q)**2 for ev,q in zip(eig,proj))
        for sc in sorted(scenarios,key=lambda s:s['noise_variance']):
            v=sc['noise_variance'];row=dict(template_id=label,panel_id=name,noise_variance=v,
                status=sc['status'],weight_normalizer=scale,scaled_score=sw,scaled_null_sd=None,
                standardized_score=None,log10_p_two_sided=None)
            if sc['status']=='complete':
                # Factoring the larger variance avoids overflow at large v; even the SD is then finite.
                a,b=math.sqrt(lv),math.sqrt(v)*math.sqrt(n2)
                sd=math.hypot(a,b)
                if sd<=math.sqrt(tol*n2):
                    row['status']='null_variance_unresolved'
                else:
                    t=sw/sd
                    # Near P=1 adding log(2) to log(Phi(-|t|)) cancels even
                    # when log10(P) itself is representable. erf is accurate near zero.
                    lp=(math.log1p(-math.erf(abs(t)/math.sqrt(2.))) if abs(t)<.5
                        else min(0.,math.log(2.)+float(log_ndtr(-abs(t)))))
                    lp10=lp/math.log(10.)
                    if sw and (t==0 or lp10==0):
                        row.update(status='tail_outside_numeric_range',scaled_null_sd=sd,standardized_score=t if t else None)
                    else:row.update(scaled_null_sd=sd,standardized_score=t,log10_p_two_sided=lp10)
            records.append(row)
    return records


def adjust(fam,field):
    # Unavailable hypotheses stay in the predeclared family. Computational placeholders of p=1
    # reserve their multiplicity; they do not get reported as valid evidence.
    sort=sorted(fam,key=lambda r:0. if r['log10_p_worst'] is None else r['log10_p_worst'])
    prev=-math.inf
    for i,row in enumerate(sort):
        if row['log10_p_worst'] is None:continue
        prev=max(prev,min(0.,row['log10_p_worst']+math.log10(len(sort)-i)));row[field]=prev


def finish(result,source,weights,records,expected_models=None):
    fam=[]
    for label in sorted(weights):
        rows=[r for r in records if r['template_id']==label]
        ok=[r for r in rows if r['status']=='complete']
        expected=len(rows) if expected_models is None else expected_models
        if len({(r['panel_id'],r['noise_variance']) for r in rows})!=len(rows) or len(rows)>expected:
            raise ValueError('Duplicated or unexpected scenario in the fixed template family.')
        worst=max((r['log10_p_two_sided'] for r in ok),default=None) if len(ok)==expected else None
        fam.append(dict(template_id=label,source=source,status='complete' if worst is not None else 'template_not_assessable',
            evaluated_models=len(ok),requested_models=expected,log10_p_worst=worst,log10_p_holm=None))
    adjust(fam, "log10_p_holm")
    tested=sum(r['status']=='complete' for r in fam)
    result['summary'].update(planned_templates=len(fam),evaluated_templates=tested)
    if tested!=len(fam):result['status']='partial'
    result['tables'].update(template_family_scores=fam,template_scenario_scores=records)
    result['references']+=['https://doi.org/10.1038/ng.2852','https://www.jstor.org/stable/4615733']
    result['formulae'] += [r'S_m=R_m+v_m I,\quad T_{am}=w_a^Tz/\sqrt{w_a^TS_m w_a},\quad p_a^*=\max_m 2\Phi(-|T_{am}|)',
                          r'p^{\mathrm{Holm}}_{(i)}=\min\{1,\max_{j\le i}(K-j+1)p_{(j)}^*\}']
    result['template_scope']='Two-sided tests of fixed, externally specified projections of the regional marginal z scores. Family-wise control requires a correctly specified Gaussian null covariance among the declared scenarios, independent weights and a complete prespecified testing family. A region chosen on this GWAS is not confirmatory. Reference panels are alternative covariance models, not replications. This test neither locates a causal variant nor converts a p-value into posterior mass.'



def finish_joint(result, joint_rows, joint_summary, planned_models):
    separate=result['tables']['template_family_scores']
    full=joint_summary['status']=='complete'
    added=[dict(hypothesis_kind='fixed_direction',template_id=r['template_id'],status=r['status'],
                requested_models=r['requested_models'],evaluated_models=r['evaluated_models'],
                log10_p_worst=r['log10_p_worst'],log10_p_holm_including_joint=None) for r in separate]
    added.append(dict(hypothesis_kind='joint_subspace',template_id=None,status=joint_summary['status'],
                requested_models=joint_summary['requested_models'],evaluated_models=joint_summary['evaluated_models'],
                log10_p_worst=joint_summary['log10_p_worst'],
                log10_p_holm_including_joint=None))
    adjust(added,'log10_p_holm_including_joint')
    for r,a in zip(separate,added):
        r['log10_p_holm_including_joint']=a['log10_p_holm_including_joint']
    conditional=[]
    for row in joint_rows:
        for item in row.pop('conditional_directions',[]):
            conditional.append({**item,'panel_id':row['panel_id'],'noise_variance':row['noise_variance']})
    result['tables'].update(template_and_joint_family=added,template_joint_scenarios=joint_rows,template_conditional_directions=conditional)
    from workstation_projection_increment import summarize_unique
    if len(planned_models)!=joint_summary['requested_models']:
        raise ValueError('Joint and conditional diagnostic model grids must agree.')
    result['tables']['template_conditional_stability']=summarize_unique(conditional,[r['template_id'] for r in separate],planned_models)
    result['summary'].update(joint_subspace_tested=full,templates_plus_joint=len(added))
    result['formulae']+=[r'u=Wz,\quad V_m=WS_mW^\top,\quad Q_m=u^\top V_m^+u\sim\chi^2_{\operatorname{rank}(V_m)}']
    result['references'].append('https://doi.org/10.1093/biomet/56.1.215')
    result['template_joint_scope']=joint_summary['interpretation']
    if not full:result['status']='partial'
