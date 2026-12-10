"""Fit contemporaneous reference-channel background correction on independent blank groups."""
from bisect import bisect_left
from collections import defaultdict
from decimal import Decimal, localcontext
from fractions import Fraction
import math
from statistics import median
import sys

import numpy as np
from scipy.stats import beta

from workstation_measurement_qc import exact, name, schema

METHOD = 'reference_noise_filter'
REFERENCES = [
    dict(title='Widrow et al. (1975), Adaptive noise cancelling: principles and applications', url='https://doi.org/10.1109/PROC.1975.10036'),
    dict(title='Bates et al. (2023), Testing for outliers with conformal p-values', url='https://doi.org/10.1214/22-AOS2244'),
    dict(title='Benjamini and Yekutieli (2001), False discovery rate under dependency', url='https://doi.org/10.1214/aos/1013699998'),
    dict(title='NIST, exact binomial confidence limits', url='https://www.itl.nist.gov/div898/software/dataplot/refman2/auxillar/exacbici.htm'),
    dict(title='Frost (1972), Linearly constrained adaptive array processing (basis for the unit-response constraint)',url='https://doi.org/10.1109/PROC.1972.8817'),
    dict(title='Lupton, Gunn and Szalay (1999), low-signal asinh magnitudes (inspiration for the optional display transform)',url='https://arxiv.org/abs/astro-ph/9903081'),
]
FORMULAS = [
    r'U_i=Y_i-\hat b(R_i),\quad b_{\rm raw}=0,\quad b_{\rm fixed}=\sum_j a_jR_{ij}',
    r'(\hat b_0,\hat b)=\arg\min_{b_0,b}\sum_{g\in T}\frac1{n_g}\sum_{i\in g}(Y_i-b_0-b^\top R_i)^2',
    r'L_f=|V|^{-1}\sum_{g\in V} n_g^{-1}\sum_{i\in g}U_{if}^2',
    r'E_f^2=|H|^{-1}\sum_{g\in H}|P_g|^{-1}\sum_{j\in P_g}[(\Delta U_{jf}-\Delta t_j)/|\Delta t_j|]^2',
    r'S_g=\max_{i\in g}d(U_i),\quad p_g=(1+\#\{h\in C_{n_g}:S_h\ge S_g\})/(1+|C_{n_g}|)',
    r'k_m=\lceil(1+|C_m|)(1-\alpha)\rceil,\quad S_g>S^{(k_m)}_{C_m}',
    r'q_{(i)}=\min\{1,\min_{j\ge i}p_{(j)}MH_M/j\}',
    r'D_i=\operatorname{asinh}(U_i/c),\quad U_i=c\sinh D_i',
    r'I_{1-\gamma}=[L,U],\quad L=\begin{cases}0&x=0\\B^{-1}_{\gamma/2}(x,n-x+1)&x>0\end{cases},\quad U=\begin{cases}1&x=n\\B^{-1}_{1-\gamma/2}(x+1,n-x)&x<n\end{cases}\quad(n>0)',
    r'd=|A|^{-1}\sum_{g\in A}|P_g|^{-1}\sum_{j\in P_g}\Delta z_j/\Delta t_j,\quad z=(Y,R^\top)^\top',
    r'\min_{w:w^\top d=1}w^\top\Sigma_T w,\quad w=\Sigma_T^{-1}d/(d^\top\Sigma_T^{-1}d),\quad U=w^\top(z-\mu_T)',
]
CONTEXT = [
    'Y is the primary measurement, R the concurrent reference channels, U the corrected measurement, and t a known standard on that same net scale. T, V, A, H and C are disjoint groups for blank training, blank selection, paired response fitting, independent paired recovery checks and blank calibration.',
    'Y, U, fitted background, blank score and display scale c share the primary unit. A subtraction slope or unit-response weight converts its input channel to primary units. The response vector d gives channel change per unit standard increment. Blank MSE is in squared primary units. Guard error, rank probabilities and asinh(U/c) are dimensionless. For display, c is the median across training blanks of the within-group median absolute net reading; this adapts an astronomical asinh transform to measurement display.',
    'Reference readings must be available at deployment. Ordinary subtraction assumes a target-free reference. The optional unit-response model requires stable linear response estimated from separate paired standards and checked against independent guard pairs. Blanks and null targets must be exchangeable within the same row count and collection design.',
]
LOCALES = {
    'zh-Hans':('参照通道背景扣除','同批或同步参照能否减小空白波动并保留已知信号？','用独立空白组比较原始读数、固定扣除和线性回归。有两套独立配对标样时，还可校正参照中的信号串扰。','提供主信号、同批或同步参照读数、单位、独立组和材料。可另交响应标样与回收验证标样。'),
    'zh-Hant':('參照通道背景扣除','同批或同步參照能否降低空白波動並保留已知訊號？','以獨立空白組比較原始讀數、固定扣除與線性迴歸。有兩套獨立配對標樣時，亦可校正參照中的訊號串擾。','提供主訊號、同批或同步參照讀數、單位、獨立組及材料。可另交響應標樣與回收驗證標樣。'),
    'en':('Reference-channel background correction','Can a matched reference reduce blank error while retaining known signals?','Compare raw, fixed and regression corrections using independent blanks. Separate paired standards allow a unit-response correction for signal leakage.','Supply paired readings from the same batch or time point, units, independent groups and materials. Optional paired standards measure response and independently check recovery.'),
    'fr':('Correction du fond par référence','La référence réduit-elle le fond et conserve-t-elle le signal connu ?','Comparer la mesure brute, la soustraction fixe et la régression sur blancs. Deux jeux indépendants d’étalons appariés permettent de corriger la fuite de signal par un filtre à gain unitaire.','Indiquer les mesures appariées par lot ou dans le temps, unités, groupes, matériaux et étalons appariés éventuels.'),
    'es':('Corrección del fondo con referencia','¿Reduce la referencia el fondo y conserva la señal conocida?','Compare la lectura original, la resta fija y la regresión con blancos. Dos conjuntos independientes de patrones pareados permiten corregir la fuga de señal con ganancia unitaria.','Indique lecturas emparejadas por lote o por tiempo, unidades, grupos, materiales y, si dispone de ellos, patrones pareados.'),
    'ca':('Correcció del fons amb referència','La referència redueix el fons i preserva el senyal conegut?','Compareu la lectura original, la resta fixa i la regressió amb blancs. Dos conjunts independents de patrons aparellats permeten corregir la fuita de senyal amb guany unitari.','Indiqueu lectures aparellades per lot o per temps, unitats, grups, materials i patrons aparellats, si en disposeu.'),
    'eu-BI':('Erreferentzia bidezko hondo-zuzenketa','Erreferentziak hondoa murrizten eta seinale ezaguna gordetzen al du?','Konparatu irakurketa gordina, kenketa finkoa eta zuriekin doitutako erregresioa. Estandar parekatuen bi multzo independenterekin, irabazi unitarioko iragazkiak seinale-ihesa zuzendu dezake.','Adierazi lote edo une bereko neurketa parekatuak, unitateak, talde independenteak, materialak eta aukerako estandar parekatuak.'),
}
Z = Fraction(0)
ONE = Fraction(1)


def value(x, square_root=False):
    if x is None:return None
    with localcontext() as ctx:
        ctx.prec=38
        v=Decimal(x.numerator)/Decimal(x.denominator)
        if square_root:v=v.sqrt()
        if v and (abs(v)<sys.float_info.min or abs(v)>sys.float_info.max):
            return format(v,'.17E')
        return float(v)


def exact_net_text(x):
    """Preserve derived fractions, including those beyond decimal string conversion limits."""
    # Up to 7,900 bits fit the 2,500-character downstream decimal parser.
    if x is None:return None
    if x.numerator.bit_length()+x.denominator.bit_length()<=7900:
        try:
            return str(x)
        except ValueError:  # Hosts can set a lower decimal conversion limit.
            pass
    return {'numerator_hex':hex(x.numerator),'denominator_hex':hex(x.denominator)}


def average(values):
    return sum(values,Z)/len(values)


def parse(payload,config):
    schema(payload,('unit','reference_channels','protocol','rows'))
    schema(config,(),('alpha','direction','fixed_weights','display_asinh','guard_max_relative_error'))
    unit,protocol=name(payload['unit']),name(payload['protocol'])
    channels=payload['reference_channels']
    if not isinstance(channels,dict) or not 1<=len(channels)<=8:
        raise ValueError('Supply one to eight named concurrent reference channels and their units.')
    refs=tuple(sorted(name(k) for k in channels))
    for r in refs:name(channels[r])
    alpha=exact(config.get('alpha',.05))
    direction=config.get('direction','positive')
    if not 0<alpha<1 or direction not in ('positive','negative','two_sided') or type(config.get('display_asinh',True)) is not bool:
        raise ValueError('Use 0 < alpha < 1, a declared direction and an optional boolean display_asinh.')
    fixed=None
    if 'fixed_weights' in config:
        schema(config['fixed_weights'],refs)
        fixed=[exact(config['fixed_weights'][r]) for r in refs]
    elif len(refs)==1 and channels[refs[0]]==unit:
        fixed=[ONE]
    rows=payload['rows']
    if not isinstance(rows,list) or not rows:raise ValueError('Provide complete measurement rows.')
    seen=set();by_group=defaultdict(list);materials={};group_type={}
    for row in rows:
        schema(row,('id','group','material','role','kind','signal','references'),('truth','pair'))
        ident,g,m=(name(row[k]) for k in ('id','group','material'))
        role,kind=row['role'],row['kind']
        if role not in ('train','select','calibrate','response','guard','test') or kind not in ('blank','sample'):
            raise ValueError('Choose a declared role and a blank or sample kind.')
        if role in ('train','select','calibrate') and kind!='blank':raise ValueError('Training, selection and calibration require measured blanks.')
        if ident in seen or materials.setdefault(m,g)!=g or group_type.setdefault(g,(role,kind))!=(role,kind):
            raise ValueError('Unique row IDs, one independent group per material, and one role and kind per group are required.')
        seen.add(ident)
        if role in ('guard','response'):
            if kind!='sample' or row.get('truth') is None or 'pair' not in row:
                raise ValueError('Response and guard standards require a paired sample and a known net truth.')
            name(row['pair'])
        elif 'pair' in row:raise ValueError('Pair labels are reserved for independent response and guard standards.')
        if row.get('truth') is not None and not (role in ('response','guard','test') and kind=='sample'):
            raise ValueError('Supply truth only for response standards, guard standards or held-out samples.')
        schema(row['references'],refs)
        by_group[g].append(dict(source=row,y=exact(row['signal']),x=tuple(exact(row['references'][r]) for r in refs),
                                 truth=exact(row['truth']) if row.get('truth') is not None else (Z if kind=='blank' else None)))
    groups={role:[g for g,(r,_) in group_type.items() if r==role] for role in ('train','select','guard','calibrate','test','response')}
    if not all(groups[r] for r in ('train','select','calibrate','test')):
        raise ValueError('Provide disjoint train, select, calibrate and test groups.')
    guard_limit=exact(config['guard_max_relative_error']) if 'guard_max_relative_error' in config else None
    if (guard_limit is not None)!=bool(groups['guard']) or (guard_limit is not None and guard_limit<0):
        raise ValueError('Paired guard standards and a prespecified nonnegative guard_max_relative_error must be supplied together.')
    return unit,protocol,refs,alpha,direction,fixed,by_group,groups,guard_limit


def correlation_condition(covariance):
    dim=len(covariance)
    if any(covariance[i][i]<=0 for i in range(dim)):return None
    corr=np.array([[math.copysign(math.sqrt(float(a*a/(covariance[i][i]*covariance[j][j]))),-1 if a<0 else 1)
                    for j,a in enumerate(row)] for i,row in enumerate(covariance)])
    eig=np.linalg.eigvalsh(corr)
    return float(eig[-1]/eig[0]) if eig[0]>0 else None


def solve_positive_system(system):
    """Exact elimination on an augmented positive-definite system; a zero pivot identifies singularity."""
    d=len(system)
    for i in range(d):
        pivot=system[i][i]
        if not pivot:return None
        for j in range(i+1,d):
            w=system[j][i]/pivot
            if w:
                for k in range(i,d+1):system[j][k]-=w*system[i][k]
    b=[Z]*d
    for i in reversed(range(d)):
        b[i]=(system[i][-1]-sum((system[i][j]*b[j] for j in range(i+1,d)),Z))/system[i][i]
    return b


def fit_ols(train,by_group,nchannels):
    if len(train)<nchannels+2:return None,'insufficient_training_groups',None
    # Exact weighted normal equations in the independently measured channel units.
    # Relative reference offsets prevent large intercepts from inflating intermediate products.
    anchor=by_group[train[0]][0]
    d=nchannels+1
    system=[[Z]*(d+1) for _ in range(d)]
    for group in train:
        members=by_group[group];weight=ONE/len(members)
        for row in members:
            a=[ONE]+[v-c for v,c in zip(row['x'],anchor['x'])]
            z=a+[row['y']-anchor['y']]
            for i,ai in enumerate(a):
                if ai:
                    w=weight*ai
                    for j in range(i,d+1):
                        system[i][j]+=w*z[j]
    for i in range(d):
        for j in range(i):system[i][j]=system[j][i]
    covariance=[[system[i][j]-system[0][i]*system[0][j]/system[0][0] for j in range(1,d)] for i in range(1,d)]
    condition=correlation_condition(covariance)
    condition=math.sqrt(condition) if condition is not None else None
    b=solve_positive_system(system)
    if b is None:return None,'rank_deficient_training_references',condition
    b[0]+=anchor['y']-sum((s*x for s,x in zip(b[1:],anchor['x'])),Z)
    return b,'available',condition


def recovery_pairs(groups,rows):
    guard={}
    for g in groups:
        pairs=defaultdict(list)
        for r in rows[g]:
            s=r['source'];pairs[(s['material'],s['pair'])].append(r)
        guard[g]=[]
        for pair in pairs.values():
            if len(pair)!=2 or pair[0]['truth']==pair[1]['truth']:
                raise ValueError('Each response or guard pair must have two distinct known net levels in the same group and material.')
            a,b=sorted(pair,key=lambda v:v['truth'])
            guard[g].append((a,b))
    return guard


def fit_unit_response(train,rows,pairs,guard,refs,unit,reference_units):
    """Estimate a response from independent spikes; fit unit gain and minimum blank variance."""
    d=len(refs)+1
    grouped=[]
    for measured_pairs in pairs.values():
        changes=[]
        for a,b in measured_pairs:
            dz=[b['y']-a['y']]+[v-u for v,u in zip(b['x'],a['x'])]
            changes.append([v/(b['truth']-a['truth']) for v in dz])
        grouped.append([average(list(v)) for v in zip(*changes)])
    response=[average(list(v)) for v in zip(*grouped)]
    estimates=[]
    for i,slope in enumerate(response):
        n=len(grouped)
        se2=sum(((q[i]-slope)**2 for q in grouped),Z)/(n*(n-1)) if n>1 else None
        channel=refs[i-1] if i else None
        estimates.append(dict(channel=channel,axis='reference' if i else 'primary',groups=n,response=value(slope),response_exact=exact_net_text(slope),
                              group_standard_error=value(se2,True),unit=(reference_units[channel] if i else unit)+' / '+unit))
    diagnostics=dict(response_groups=len(grouped),blank_correlation_condition=None,unit_gain=None)
    if not guard:return None,'independent_guard_required',estimates,diagnostics
    if len(grouped)<2:return None,'insufficient_response_groups',estimates,diagnostics
    if len(train)<d+1:return None,'insufficient_training_groups',estimates,diagnostics
    if not any(response):return None,'zero_measured_response',estimates,diagnostics
    groups=[[(r['y'],*r['x']) for r in rows[g]] for g in train]
    mean=[average([average([z[j] for z in members]) for members in groups]) for j in range(d)]
    covariance=[[Z]*d for _ in range(d)]
    for members in groups:
        factor=ONE/(len(members)*len(groups))
        for z in members:
            centered=[v-m for v,m in zip(z,mean)]
            for j in range(d):
                for k in range(j,d):covariance[j][k]+=factor*centered[j]*centered[k]
    for j in range(d):
        for k in range(j):covariance[j][k]=covariance[k][j]
    q=solve_positive_system([c+[r] for c,r in zip(covariance,response)])
    if q is None:return None,'singular_blank_covariance',estimates,diagnostics
    condition=correlation_condition(covariance)
    diagnostics['blank_correlation_condition']=condition
    if condition is None or condition>1e10:return None,'ill_conditioned_blank_covariance',estimates,diagnostics
    gain=sum((x*y for x,y in zip(q,response)),Z)
    w=[v/gain for v in q]
    diagnostics['unit_gain']=value(sum((v*r for v,r in zip(w,response)),Z))
    return [-sum((v*m for v,m in zip(w,mean)),Z),*w],'available',estimates,diagnostics


def directed(x,direction):
    return abs(x) if direction=='two_sided' else (-x if direction=='negative' else x)


def display_number(x,c):
    if not c:return None
    ratio=x/c
    if not ratio:return 0.0
    with localcontext() as ctx:
        ctx.prec=36
        v=Decimal(abs(ratio.numerator))/Decimal(ratio.denominator)
        # A direct asinh ratio can overflow even when the display coordinate is small.
        if v>Decimal('1e100'):
            z=float(v.ln()+Decimal(2).ln())
        elif v<Decimal('1e-100'):
            return value(ratio)
        else:z=math.asinh(float(v))
    return -z if ratio<0 else z


def intervals(success,n):
    if not n:return None,None
    return (float(beta.ppf(.025,success,n-success+1)) if success else 0.0,
            float(beta.isf(.025,success+1,n-success)) if success<n else 1.0)


def run(payload,config):
    unit,protocol,refs,alpha,direction,fixed,rows,groups,guard_limit=parse(payload,config)
    guard=recovery_pairs(groups['guard'],rows)
    fitted,fit_status,condition=fit_ols(groups['train'],rows,len(refs))
    candidates={'raw':[Z]*(1+len(refs))}
    if fixed is not None:candidates['fixed']=[Z]+fixed
    if fitted is not None:candidates['ols']=fitted
    response_rows=[];response_info={};lcmv_status='no_response_standards'
    if groups['response']:
        response_pairs=recovery_pairs(groups['response'],rows)
        constrained,lcmv_status,response_rows,response_info=fit_unit_response(groups['train'],rows,response_pairs,guard,refs,unit,payload['reference_channels'])
        if constrained is not None:candidates['lcmv']=constrained
    scores=[];coefs=[];nets={};ranking={}
    for key,b in candidates.items():
        if key=='lcmv':
            calc={r['source']['id']:b[0]+b[1]*r['y']+sum((a*x for a,x in zip(b[2:],r['x'])),Z)
                  for members in rows.values() for r in members}
        else:
            calc={r['source']['id']:r['y']-b[0]-sum((a*x for a,x in zip(b[1:],r['x'])),Z)
                  for members in rows.values() for r in members}
        def net(r):return calc[r['source']['id']]
        mse=average([average([net(r)**2 for r in rows[g]]) for g in groups['select']])
        recovery=(average([average([((net(v)-net(u))/(v['truth']-u['truth'])-1)**2 for u,v in pairs])
                           for pairs in guard.values()]) if guard else None)
        passes=recovery<=guard_limit**2 if guard else None
        if passes is not False:ranking[key]=mse
        scores.append(dict(filter=key,status='available',selection_mse=value(mse),selection_rmse=value(mse,True),
                           guard_relative_rmse=value(recovery,True),guard_pass=passes))
        coefs.append(dict(filter=key,term='net_intercept' if key=='lcmv' else 'intercept',channel=None,coefficient=value(b[0]),coefficient_exact=exact_net_text(b[0]),coefficient_unit=unit))
        if key=='lcmv':coefs.append(dict(filter=key,term='net_primary_weight',channel=None,coefficient=value(b[1]),coefficient_exact=exact_net_text(b[1]),coefficient_unit='1'))
        coefs.extend(dict(filter=key,term='net_reference_weight' if key=='lcmv' else 'slope',channel=r,coefficient=value(s),coefficient_exact=exact_net_text(s),
                          coefficient_unit=unit+' / '+payload['reference_channels'][r]) for r,s in zip(refs,b[2:] if key=='lcmv' else b[1:]))
        nets[key]=calc
    if fixed is None:scores.append(dict(filter='fixed',status='conversion_weights_required'))
    if fitted is None:scores.append(dict(filter='ols',status=fit_status))
    if groups['response'] and lcmv_status!='available':scores.append(dict(filter='lcmv',status=lcmv_status))
    selected=min(ranking,key=ranking.get) if ranking else 'raw'
    for row in scores:row['selected']=row['filter']==selected
    errors=[]
    for kind in ('blank','sample'):
        subset=[g for g in groups['test'] if rows[g][0]['source']['kind']==kind]
        known=[g for g in subset if all(r['truth'] is not None for r in rows[g])]
        for key,net_values in nets.items():
            # Validation outcomes only enter this descriptive comparison after selection.
            differences=[[net_values[r['source']['id']]-r['truth'] for r in rows[g]] for g in known]
            bias=average([average(v) for v in differences]) if known else None
            mse=average([average([a*a for a in v]) for v in differences]) if known else None
            errors.append(dict(filter=key,selected=key==selected,kind=kind,groups_submitted=len(subset),
                               groups_with_complete_truth=len(known),mean_error=value(bias),
                               rmse=value(mse,True),unit=unit))
    calc=nets[selected]
    def group_score(g):
        return max(directed(calc[r['source']['id']],direction) for r in rows[g])
    by_size=defaultdict(list)
    for g in groups['calibrate']:by_size[len(rows[g])].append(group_score(g))
    sizes=sorted(set(by_size)|{len(rows[g]) for g in groups['test']})
    thresholds=[];limits={}
    for n in sizes:
        calibration=sorted(by_size[n]);by_size[n]=calibration
        count=len(calibration);k=math.ceil((count+1)*(1-alpha))
        cutoff=calibration[k-1] if k<=count else None
        limits[n]=cutoff
        thresholds.append(dict(group_size=n,calibration_groups=count,critical_rank=k,threshold=value(cutoff),threshold_exact=exact_net_text(cutoff),
                               min_rank_p=value(ONE/(count+1)) if count else None,
                               status='calibrated' if cutoff is not None else ('insufficient_rank_resolution' if count else 'no_matching_calibration_groups')))
    detect=[];ranks={};performance=defaultdict(list)
    for g in groups['test']:
        members=rows[g];n=len(members);score=group_score(g);cal=by_size[n];limit=limits[n]
        numerator=1+len(cal)-bisect_left(cal,score) if cal else None
        p=Fraction(numerator,len(cal)+1) if cal else None
        ranks[g]=p if p is not None else ONE
        call=(score>limit) if limit is not None else None
        if call is not None:assert call==(p<=alpha)
        truth=[v['truth'] for v in members]
        expected=(any(directed(t,direction)>0 for t in truth) if all(t is not None for t in truth) else None)
        kind=members[0]['source']['kind']
        detect.append(dict(group=g,kind=kind,group_size=n,score=value(score),score_exact=exact_net_text(score),threshold=value(limit),threshold_exact=exact_net_text(limit),rank_p=value(p),
                           rank_numerator=numerator,rank_denominator=len(cal)+1 if cal else None,
                           detected=call,calibration_groups=len(cal),known_signal_in_direction=expected,
                           status='calibrated' if limit is not None else ('insufficient_rank_resolution' if cal else 'no_matching_calibration_groups')))
        if kind=='blank':performance[n,'blank_false_positive_rate'].append(call)
        elif expected is True:performance[n,'known_signal_detection_rate'].append(call)
    total=len(detect);harmonic=sum((ONE/j for j in range(1,total+1)),Z)
    previous=ONE
    for rank,entry in reversed(list(enumerate(sorted(detect,key=lambda q:ranks[q['group']]),1))):
        previous=min(previous,total*harmonic*ranks[entry['group']]/rank)
        entry['rank_q_BY']=value(previous) if entry['rank_p'] is not None else None
        entry['family_detected']=(previous<=alpha) if entry['detected'] is not None else None
    perf=[]
    for (n,metric),calls in sorted(performance.items()):
        counted=[v for v in calls if v is not None];x=sum(counted);den=len(counted)
        lo,hi=intervals(x,den)
        perf.append(dict(metric=metric,group_size=n,groups_submitted=len(calls),groups_evaluable=den,
                         successes=x,estimate=x/den if den else None,ci95_low=lo,ci95_high=hi))
    c=None
    if config.get('display_asinh',True):
        c=median([median([abs(calc[r['source']['id']]) for r in rows[g]]) for g in groups['train']])
    xmin=tuple(min(r['x'][i] for g in groups['train'] for r in rows[g]) for i in range(len(refs)))
    xmax=tuple(max(r['x'][i] for g in groups['train'] for r in rows[g]) for i in range(len(refs)))
    filtered=[]
    for row in payload['rows']:
        # Output follows the original roster; original scalar spelling and units are retained.
        filtered.append(dict(id=row['id'],group=row['group'],material=row['material'],role=row['role'],kind=row['kind'],
                             pair=row.get('pair'),truth=row.get('truth'),raw_signal=row['signal'],references=dict(row['references'])))
    by_id={r['source']['id']:r for members in rows.values() for r in members}
    # The two visual axes share one power of ten. Scientific inference stays on the original scale.
    peak=max(max(abs(r['y']),abs(calc[r['source']['id']])) for g in groups['test'] for r in rows[g])
    exponent=0
    if peak and (peak>10**300 or peak<Fraction(1,10**300)):
        exponent=(Decimal(peak.numerator)/Decimal(peak.denominator)).adjusted()
    axis_scale=Fraction(10)**exponent
    for row in filtered:
        ident=row['id'];r=by_id[ident];u=calc[ident]
        removed=value(r['y']-u)
        if exponent:
            row.update(plot_raw_scaled=value(r['y']/axis_scale),plot_net_scaled=value(u/axis_scale))
        if c:row['raw_display_asinh']=display_number(r['y'],c)
        row.update(estimated_background=removed if selected!='lcmv' else None,raw_minus_net=removed,net_signal=value(u),net_signal_exact=exact_net_text(u),display_asinh=display_number(u,c),
                   outside_training_reference_range=any(v<a or v>b for v,a,b in zip(r['x'],xmin,xmax)))
    ids=[0,2,4,5,6]
    if fitted is not None:ids.append(1)
    if guard:ids.append(3)
    if c:ids.append(7)
    if any(p['groups_evaluable'] for p in perf):ids.append(8)
    if response_rows:ids.append(9)
    if 'lcmv' in candidates:ids.append(10)
    summary=dict(selected_filter=selected,unit=unit,direction=direction,alpha=value(alpha),protocol=protocol,
                 groups_by_role={k:len(v) for k,v in groups.items()},calibration_groups=len(groups['calibrate']),
                 reference_units=dict(payload['reference_channels']),ols_status=fit_status,standardized_reference_condition=condition,
                 lcmv_status=lcmv_status,lcmv_diagnostics=response_info,
                 signal_preservation_status=('not_checked_no_standards' if not guard else
                                             'passed_paired_standards' if ranking else 'all_failed_raw_fallback'),
                 guard_max_relative_error=value(guard_limit),display_scale=value(c) if c else None,
                 display_scale_exact=exact_net_text(c) if c else None,plot_power10=exponent,
                 display_status=('disabled' if not config.get('display_asinh',True) else 'available' if c else 'zero_training_scale'),
                 test_groups_with_rank_p=sum(q['rank_p'] is not None for q in detect),
                 test_groups_with_resolved_decision=sum(q['detected'] is not None for q in detect),
                 correction_scope='Group maximum matched to calibration groups of identical row count. BY family = all submitted test groups.',
                 uncertainty_scope='Pointwise exact 95% binomial intervals by group size for independent exchangeable held-out groups, conditional on the fitted detector.',
                 interpretation='The net measurement retains its original unit. An unmeasured component shared by reference and target can be removed. Known paired standards assess recovery only in the tested settings.')
    return dict(execution_status=('complete' if ranking and summary['test_groups_with_resolved_decision']==len(detect) else 'partial'),
                summary=summary,applied_formula_indices=sorted(ids),
                tables=dict(candidate_scores=scores,filter_coefficients=coefs,filtered_rows=filtered,
                            calibration_thresholds=thresholds,group_detection=detect,performance=perf,heldout_error=errors,
                            response_estimates=response_rows))


def example():
    rows=[]
    def add(ident,role,kind,ref,noise=0,truth=None,group=None,pair=None):
        group=group or ident
        row=dict(id=ident,group=group,material=group,role=role,kind=kind,signal=4+2*ref+noise+(truth or 0),references={'reference':ref})
        if truth is not None:row['truth']=truth
        if pair:row['pair']=pair
        rows.append(row)
    for i in range(6):add('training-'+str(i),'train','blank',i,(-1,1,0)[i%3])
    for i in range(4):add('selection-'+str(i),'select','blank',i,(-1,0,1,0)[i])
    for role in ('response','guard'):
        for i in range(2):
            for step in (0,5):
                # The standard has a known signal increment in the primary channel,
                # and one fifth of that increment enters the concurrent reference.
                leak=step//5
                add(f'{role}-{i}-{step}',role,'sample',i+1+leak,-2*leak,step,f'{role}-{i}','spike')
    for i in range(12):add('calibration-'+str(i),'calibrate','blank',i%5,(-1,0,1)[i%3])
    add('held-blank','test','blank',3,0)
    add('held-spike','test','sample',4,-2,5)
    return dict(payload=dict(unit='RFU',reference_channels={'reference':'RFU'},
                             protocol='Independent synthetic groups. Concurrent reference receives one fifth of the spike response. Independent paired standards measure and check this coupling; blank and test acquisitions match.',rows=rows),
                config=dict(alpha=.1,direction='positive',display_asinh=True,guard_max_relative_error=.15))


EXAMPLE=example()
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],question_en=LOCALES['en'][1],
                       scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,
                       formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

