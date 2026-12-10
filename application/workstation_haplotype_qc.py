"""Forecast callable haplotype-group counts from a separate reference population."""
from fractions import Fraction
import math
import numpy as np
from scipy.special import logsumexp
from regional_signal_contrasts import rat

def sample():
    return {'method_id':'measurement_qc','synthetic':True,'config':{'mode':'haplotype_reference','prior_per_member':'1/2','alpha':'1/20','prior_basis':'Jeffreys per elementary class; fixed before target inspection'},
      'payload':{'assembly':'example_v1','reference_assembly':'example_v1','dictionary_id':'typed-panel/v1','reference_dictionary_id':'typed-panel/v1','reference_population':'external-matched','target_population':'held-out-matched','stratum':'same natural population and assay panel','independence_basis':'one callable phased haplotype per unrelated line in each disjoint sample','fixed_dictionary_confirmed':True,'exchangeable_sampling_confirmed':True,'disjoint_samples_confirmed':True,
       'reference_uncalled':2,'target_uncalled':3,'reference_total':92,'target_total':48,
       'groups':[{'id':'H1/H2','members':['H1','H2'],'reference_called':75,'target_called':12},{'id':'H3','members':['H3'],'reference_called':13,'target_called':32},{'id':'other','members':['OTHER'],'reference_called':2,'target_called':1}]}}
def count(n):
    if type(n) is not int or not 0<=n<=10**8:raise ValueError('Counts must be recorded nonnegative integers; unknown is not zero.')
    return n
def run(d,c):
    demo=sample()
    if not isinstance(d,dict) or set(d)!=set(demo['payload']) or not isinstance(c,dict) or set(c)!=set(demo['config']) or c['mode']!='haplotype_reference':raise ValueError('Use the reference haplotype template.')
    for f in ('assembly','reference_assembly','dictionary_id','reference_dictionary_id','reference_population','target_population','stratum','independence_basis'):
        if not isinstance(d[f],str) or not d[f].strip():raise ValueError('Document '+f)
    for f in ('fixed_dictionary_confirmed','exchangeable_sampling_confirmed','disjoint_samples_confirmed'):
        if d[f] is not True:raise ValueError('Reference prediction requires '+f)
    if d['assembly']!=d['reference_assembly'] or d['dictionary_id']!=d['reference_dictionary_id'] or d['reference_population'].strip().casefold()==d['target_population'].strip().casefold():raise ValueError('Use disjoint cohorts, one assembly and the same registered haplotype dictionary.')
    prior=rat(c['prior_per_member']);alpha=rat(c['alpha'])
    if not Fraction(1,10**6)<=prior<=10**4 or not Fraction(1,10**12)<=alpha<1 or not isinstance(c['prior_basis'],str) or not c['prior_basis'].strip():raise ValueError('Specify a supported positive Dirichlet mass per elementary class, an error budget and its rationale.')
    groups=d['groups']; seen=set(); ids=set(); total=0;ref=0
    if not isinstance(groups,list) or not 2<=len(groups)<=64:raise ValueError('Register 2–64 disjoint observable groups including the residual class OTHER.')
    for g in groups:
        if not isinstance(g,dict) or set(g)!={'id','members','reference_called','target_called'}:raise ValueError('Use complete haplotype group rows.')
        label=g['id'];m=g['members']
        if not isinstance(label,str) or label!=label.strip() or not label or label in ids or not isinstance(m,list) or not 1<=len(m)<=512 or any(not isinstance(k,str) or not k or k!=k.strip() for k in m) or len(set(m))!=len(m) or seen.intersection(m):raise ValueError('Haplotype members must partition the dictionary; a member cannot occur in two groups.')
        ids.add(label);seen.update(m);total+=count(g['target_called']);ref+=count(g['reference_called'])
    if not any(g['members']==['OTHER'] for g in groups):raise ValueError('Include a separate OTHER class for observed but unlisted callable haplotypes.')
    nr=count(d['reference_uncalled']);nt=count(d['target_uncalled'])
    if ref+nr!=count(d['reference_total']) or total+nt!=count(d['target_total']):raise ValueError('Called and uncalled counts must match each cohort size exactly.')
    if not ref or not total:raise ValueError('At least one callable observation is required in each cohort.')
    if total>50000:raise ValueError('Exact count distribution currently accepts up to 50000 called target observations for one stratum; no thinning was applied.')
    concentration=ref+len(seen)*prior;K=len(groups);out=[];k=np.arange(total,dtype=float)
    tail=float(alpha/(2*K)); lt=math.log(tail)
    for g in groups:
        a=g['reference_called']+len(g['members'])*prior;b=concentration-a;y=g['target_called']
        # Ratio of adjacent beta-binomial masses, then normalization in log space.
        lograt=np.log(total-k)-np.log(k+1)+np.log(float(a)+k)-np.log(float(b)+total-k-1)
        lp=np.r_[0.,np.cumsum(lograt)];lp-=logsumexp(lp)
        lo=np.logaddexp.accumulate(lp);hi=np.logaddexp.accumulate(lp[::-1])[::-1]
        i=int(np.flatnonzero(lo>=lt)[0]);j=int(np.flatnonzero(hi>=lt)[-1])
        mean=total*a/concentration;var=total*a*b*(concentration+total)/(concentration**2*(concentration+1))
        out.append(dict(group=g['id'],members=g['members'],observed_called=y,reference_called=g['reference_called'],
             expected_called_exact=str(mean),predictive_variance_exact=str(var),family_lower=i,family_upper=j,
             log10_predictive_tail=min(0.,(math.log(2)+min(lo[y],hi[y]))/math.log(10)),
             status='outside_reference_envelope' if y<i or y>j else 'within_reference_envelope',
             attributable_to='group_only' if len(g['members'])>1 else 'callable_class',
             all_target_frequency_lower_exact=str(Fraction(y,total+nt)),all_target_frequency_upper_exact=str(Fraction(y+nt,total+nt))))
    return {'execution_status':'complete','summary':dict(groups=K,reference_called=ref,target_called=total,reference_uncalled=nr,target_uncalled=nt,
      flagged_groups=sum(r['status']=='outside_reference_envelope' for r in out),records_changed=0,model_scope='Conditional on a shared population frequency vector and callable panel. Not an error probability, ancestry inference, individual phasing or effect attribution.'),
      'tables':{'haplotype_reference_envelope':out},'alpha_exact':str(alpha),'prior_per_member_exact':str(prior),'family_rule':'Equal-tail Bonferroni across the declared observable groups; posterior predictive, conditional on the reference panel and fixed prior.',
      'formulae':['p|r ~ Dirichlet(r+a); Y_g|r,n ~ BetaBinomial(n,A_g,A_total-A_g)'],'references':['https://mc-stan.org/docs/2_25/functions-reference/beta-binomial-distribution.html']}


def phenotype_sample():
    return {'method_id':'measurement_qc','synthetic':True,'config':{'mode':'haplotype_phenotype','coverage':'9/10','scope':'per_material'},
      'payload':{'trait':'synthetic height','unit':'cm','assembly':'example_v1','dictionary_id':'hap-block/v1','matching_basis':'Same ancestry and growing environment; independent inbred lines, split before reading target heights.',
      'split_fixed_before_outcomes':True,'exchangeable_within_strata':True,'independent_materials_confirmed':True,'groups':[{'id':'linked-H1-H2','members':['H1','H2']}],
      'materials':[{'id':f'line-{i+1}','role':'training' if i<5 else 'calibration' if i<24 else 'target','hap_group':'linked-H1-H2','ancestry':'A','environment':'field-A','phenotype':('132' if i==24 else None if i==25 else str(100+(i%7)-3))} for i in range(26)]}}

def phenotype(d,c):
    if not isinstance(d,dict) or set(d)!=set(phenotype_sample()['payload']) or not isinstance(c,dict) or set(c)!=set(phenotype_sample()['config']) or c['mode']!='haplotype_phenotype':raise ValueError('Use the matched-haplotype phenotype template.')
    def name(v):return isinstance(v,str) and bool(v) and v.strip()==v and len(v)<=400
    for k in ('trait','unit','assembly','dictionary_id','matching_basis'):
        if not name(d[k]):raise ValueError('Document '+k)
    for k in ('split_fixed_before_outcomes','exchangeable_within_strata','independent_materials_confirmed'):
        if d[k] is not True:raise ValueError('Matched phenotype checks require '+k)
    cov=rat(c['coverage']);scope=c['scope']
    if not 0<cov<1 or scope not in ('per_material','whole_target_panel_bonferroni'):raise ValueError('Check coverage and review scope.')
    groups={};seen=set()
    if not isinstance(d['groups'],list) or not 1<=len(d['groups'])<=5000:raise ValueError('Declare the observable HAP groups.')
    for g in d['groups']:
        if not isinstance(g,dict) or set(g)!={'id','members'} or not name(g['id']) or g['id'] in groups or not isinstance(g['members'],list) or not 1<=len(g['members'])<=512 or not all(name(s) for s in g['members']) or len(g['members'])!=len(set(g['members'])) or seen.intersection(g['members']):raise ValueError('The observable HAP groups must form a disjoint dictionary.')
        groups[g['id']]=g['members'];seen.update(g['members'])
    rows=d['materials'];keys={};ids=set();targets=[]
    if not isinstance(rows,list) or not 1<=len(rows)<=100000:raise ValueError('Supply a bounded independent material roster.')
    for r in rows:
        if not isinstance(r,dict) or set(r)!={'id','role','hap_group','ancestry','environment','phenotype'} or not name(r['id']) or r['id'] in ids or r['role'] not in ('training','calibration','target') or not all(name(r[k]) for k in ('ancestry','environment')) or (r['hap_group'] is not None and r['hap_group'] not in groups):
            raise ValueError('Check material disjointness, group dictionary, environment and role.')
        ids.add(r['id']); key=(r['hap_group'],r['ancestry'],r['environment']);y=rat(r['phenotype']) if r['phenotype'] is not None else None
        cell=keys.setdefault(key,{'training':[],'calibration':[]});role=r['role']
        if role=='target':targets.append((r,key,y))
        else:cell[role].append(y)
    if not targets:raise ValueError('At least one held-out target is needed.')
    alpha=(1-cov)/(len(targets) if scope=='whole_target_panel_bonferroni' else 1)
    specs={}
    for key,cell in keys.items():
        train=sorted(v for v in cell['training'] if v is not None);nt=len(train);cal=cell['calibration'];mid=(train[(nt-1)//2]+train[nt//2])/2 if nt and key[0] is not None else None
        scores=sorted(abs(v-mid) for v in cal if v is not None) if mid is not None else []
        k=math.ceil((len(cal)+1)*(1-alpha));w=scores[k-1] if k<=len(scores) else None
        specs[key]=(mid,w,nt,len(cal),k,len(scores))
    output=[];complete=0
    for r,key,y in targets:
        mid,w,n,b,k,f=specs[key];state='HAP_group_missing' if key[0] is None else 'no_matching_training_material' if mid is None else 'missing_observed' if y is None else 'insufficient_matching_calibration' if w is None else 'review_discrepancy' if abs(y-mid)>w else 'within_prediction_band'
        complete+=state in ('within_prediction_band','review_discrepancy')
        output.append(dict(material_id=r['id'],observable_hap_group=key[0],group_members=groups.get(key[0],[]),ancestry=key[1],environment=key[2],observed=r['phenotype'],
          expected_median_exact=None if mid is None else str(mid),residual_exact=None if y is None or mid is None else str(y-mid),
          lower_exact=None if w is None else str(mid-w),upper_exact=None if w is None else str(mid+w),
          training_observed=n,calibration_planned=b,calibration_scored=f,required_rank=k,status=state))
    return {'execution_status':'complete' if len(output)==complete else 'partial','summary':{'target_n':len(output),'assessable':complete,'records_changed':0,'scope':scope,'per_target_alpha_exact':str(alpha),'unit':d['unit'],
      'interpretation':'Distribution of recorded phenotypes among comparable independent carriers; not a genetic effect, expected phenotype in other environments, or diagnosis of a recording error.'},'tables':{'haplotype_phenotype_audit':output},'references':['https://doi.org/10.1111/rssb.12021','https://doi.org/10.1080/01621459.2017.1307116']}
