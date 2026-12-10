"""One biallelic locus in two separately sequenced pools of genomic DNA."""
import math
import re
from fractions import Fraction

from scipy.special import betaincinv, betainccinv

from numeric_json import finite_scalar

REFERENCES = [
    {'title': 'Magwene et al. (2011), The Statistics of Bulk Segregant Analysis Using Next Generation Sequencing',
     'url': 'https://doi.org/10.1371/journal.pcbi.1002255', 'supports': 'Two sampling levels and the contrast between phenotypic tails.'},
    {'title': 'Clopper and Pearson (1934), The Use of Confidence or Fiducial Limits Illustrated in the Case of the Binomial',
     'url': 'https://doi.org/10.1093/biomet/26.4.404', 'supports': 'Equal-tail exact binomial interval, conditional on independent read trials.'},
]
FORMULAS = [
    {'id':'B.pool.01','latex':r'q_k=\sum_i w_{ki}G_i/P_i,\quad \theta_k=e_{01,k}+\kappa_k q_k,\quad \widehat q_k=(R_k/d_k-e_{01,k})/\kappa_k',
     'meaning':'Inverse calibrated ALT-read fraction in a realized pool.',
     'symbols':{'w':'normalized DNA contribution, zero for nonmembers','G,P':'ALT dosage and positive ploidy','R,d':'ALT count and biallelic molecule depth','kappa':'1 minus both directional error probabilities'},
     'units':'Allele fraction','assumptions':['Independent DNA molecules, calibrated two-allele channel, nonzero channel slope.'],'reference_urls':[REFERENCES[0]['url']]},
    {'id':'B.pool.02','latex':r'v_k=p(1-p)\sum_i w_{ki}^2/P_i,\quad V_k=v_k+E[\theta_k(1-\theta_k)]/(d_k\kappa_k^2)',
     'meaning':'Repeated population and molecule sampling variance, evaluated at a supplied common null ALT frequency.',
     'symbols':{'p':'hypothesized common source ALT frequency','v_k':'finite-material variance','V_k':'variance of the unclipped inverse'},'units':'Squared allele fraction',
     'assumptions':['Independent allele copies within and across distinct materials. Known contributions, calibrated fixed error rates.'],'reference_urls':[REFERENCES[0]['url']]},
    {'id':'B.pool.03','latex':r'C_{AB}=p(1-p)\sum_i{w_{Ai}w_{Bi}}/{P_i},\quad V_\Delta=V_A+V_B-2C_{AB}',
     'meaning':'Shared materials contribute covariance under the common-frequency null.',
     'symbols':{'C':'population-sampling covariance across pools','Delta':'first minus second ALT frequency'},'units':'Squared allele fraction',
     'assumptions':['Shared IDs identify exactly the same material, independent libraries and no unmodeled relatedness.'],'reference_urls':[REFERENCES[0]['url']]},
    {'id':'B.pool.04','latex':r'\Delta=q_A-q_B,\quad I_\Delta=[L_A-U_B,U_A-L_B]',
     'meaning':'Simultaneous conditional contrast interval by inversion of two binomial intervals, each with noncoverage alpha/2.',
     'symbols':{'L,U':'allele-fraction bounds for each realized pool after calibration and intersection with [0,1]','alpha':'contrast noncoverage level'},
     'units':'Difference of ALT fractions','assumptions':['Counts conditional on realized pools, known channel rates; first pool is high tail in phenotype-tail mode.'],'reference_urls':[r['url'] for r in REFERENCES]},
]


def _fields(obj, required, optional=()):
    if not isinstance(obj, dict):
        raise ValueError('Expected a DNA pool design object')
    missing = set(required) - obj.keys()
    unknown = obj.keys() - set(required) - set(optional)
    if missing or unknown:
        raise ValueError(f'DNA pool fields missing {sorted(missing)} or unknown {sorted(unknown)}')


def _text(value, name):
    if not isinstance(value, str) or not value.strip():
        raise ValueError('Supply ' + name)
    return value.strip()


def _integer(value, name, minimum=0):
    if isinstance(value, bool) or not re.fullmatch(r'[0-9]{1,16}', str(value)):
        raise ValueError(name + ' must be an integer')
    n = int(value)
    if n < minimum or n > 2**53-1:
        raise ValueError(name + ' outside exact integer range')
    return n


def _ratio(value, name):
    finite_scalar(value, name)
    text = str(value).strip()
    if '/' in text:
        a,b = text.split('/')
        return Fraction(int(a), int(b))
    # Avoid expanding irrelevant huge exponents such as 0e99999999.
    return Fraction(0) if float(text) == 0 else Fraction(text)


def _prob(value, name):
    prob = _ratio(value, name)
    if not 0 <= prob <= 1:
        raise ValueError(name + ' must be between zero and one')
    return prob


def _pool(row, alleles):
    _fields(row, ('id','library','read_ref','read_alt','ref_count','alt_count','e01','e10','calibration'), ('members',))
    pool_id = _text(row['id'], 'pool ID')
    library = _text(row['library'], 'sequencing library ID')
    pair = (row['read_ref'], row['read_alt'])
    if pair not in (alleles, alleles[::-1]):
        raise ValueError('Read alleles must match this locus in the forward or explicitly swapped order')
    _text(row['calibration'], 'channel calibration source')
    counts = (row['ref_count'], row['alt_count'])
    if counts == (None, None):
        r = d = None
    else:
        if None in counts:
            raise ValueError('For missing counts specify null for both alleles, or supply both counts')
        n_ref, n_alt = [_integer(n,'read count') for n in counts]
        d = n_ref + n_alt
        if d > 2**31-1:
            raise ValueError('Biallelic read depth exceeds the supported binomial quantile range')
        r = n_alt if pair == alleles else n_ref
    e01,e10 = [_prob(row[key], key) for key in ('e01','e10')]
    if pair != alleles:
        e01,e10 = e10,e01
    membership_known = row.get('members') is not None
    members = row['members'] if membership_known else []
    if membership_known and (not isinstance(members, list) or not 1 <= len(members) <= 20000):
        raise ValueError('Declare 1–20,000 pool materials and their contributions')
    material = {}
    for item in members:
        _fields(item, ('id','ploidy','weight'))
        key = _text(item['id'], 'material ID')
        if key in material:
            raise ValueError('Duplicate material ID within pool ' + pool_id)
        weight = finite_scalar(item['weight'], 'DNA contribution weight')
        if weight <= 0:
            raise ValueError('Recorded pool members require positive contributions')
        material[key] = (_integer(item['ploidy'], 'ploidy', 1), weight)
    largest = max((w for _,w in material.values()),default=1.)
    total = math.fsum(w/largest for _,w in material.values())
    norm = {i: (n,(w/largest)/total) for i,(n,w) in material.items()}
    if any(w==0 or w*w/n==0 for n,w in norm.values()):
        raise ValueError('A normalized contribution or its variance is below the representable range')
    return dict(id=pool_id,library=library,r=r,d=d,e01=e01,e10=e10,k=1-e01-e10,
                members=norm,membership_known=membership_known,swapped=(pair!=alleles),calibration=row['calibration'])


def validated(design):
    _fields(design, ('molecule','sampling','locus','pools','mode','weight_source','read_filter','independent_reads_and_libraries'), ('source_null','tails','confidence'))
    if design['molecule'] != 'DNA' or design['sampling'] != 'biallelic_molecule_counts' or design['independent_reads_and_libraries'] is not True:
        raise ValueError('This calculation requires independently sequenced genomic DNA molecules in two separate libraries. Supply a different sampling model for RNA, duplicate or correlated reads.')
    _text(design['weight_source'], 'material weight source')
    _text(design['read_filter'], 'read selection and deduplication protocol')
    locus = design['locus']
    _fields(locus, ('assembly','chrom','position','ref','alt'))
    for key in ('assembly','chrom','ref','alt'):
        _text(locus[key], 'locus ' + key)
    _integer(locus['position'], 'one-based locus position', 1)
    alleles = (locus['ref'], locus['alt'])
    if alleles[0] == alleles[1] or any(not re.fullmatch('[ACGT]+',v) for v in alleles):
        raise ValueError('Provide two distinct explicit forward-strand REF/ALT DNA alleles')
    if not isinstance(design['pools'],list) or len(design['pools'])!=2:
        raise ValueError('Exactly two ordered pools are required')
    a,b = (_pool(row, alleles) for row in design['pools'])
    if a['id'] == b['id'] or a['library'] == b['library']:
        raise ValueError('Pool IDs and independently sequenced library IDs must differ')
    shared = a['members'].keys() & b['members'].keys()
    if any(a['members'][i][0]!=b['members'][i][0] for i in shared):
        raise ValueError('A shared material must retain its ploidy across pools')
    if design['mode']=='phenotype_tails':
        tails = design.get('tails')
        _fields(tails, ('trait','unit','source_population','high_min','low_max','high_pool','low_pool'))
        for key in ('trait','unit','source_population'):
            _text(tails[key],key)
        if not all(pool['membership_known'] for pool in (a,b)):
            raise ValueError('Named high/low phenotype tails require identifiable, disjoint member lists. For measured read fractions alone select two_realized_pools.')
        if (tails['high_pool'],tails['low_pool']) != (a['id'],b['id']) or shared:
            raise ValueError('Disjoint high and low phenotype tails must identify the first and second pools respectively')
        if not _ratio(tails['low_max'],'low tail cutoff') < _ratio(tails['high_min'],'high tail cutoff'):
            raise ValueError('Low maximum must be below the high minimum in the declared trait units')
    elif design['mode'] != 'two_realized_pools' or 'tails' in design:
        raise ValueError('Select two_realized_pools or declare disjoint phenotype_tails')
    p = None
    if 'source_null' in design:
        if not all(pool['membership_known'] for pool in (a,b)):
            raise ValueError('Finite-material source-null moments need material IDs, DNA contributions and ploidy in both pools; omit source_null to estimate the realized-pool contrast.')
        src = design['source_null']
        _fields(src, ('model','common_alt_frequency','frequency_source','assumptions_confirmed'))
        _text(src['frequency_source'], 'source of common null ALT frequency')
        if src['model']!='independent_allele_copies' or src['assumptions_confirmed'] is not True:
            raise ValueError('Source-null moments require the common-frequency independent-copy model; measured-pool intervals remain available without source_null')
        p = _prob(src['common_alt_frequency'],'common ALT frequency')
    confidence = _prob(design.get('confidence','0.95'), 'confidence')
    tail = float((1-confidence)/4)
    if not 0 < confidence < 1 or tail == 0 or float(confidence)==1 or float(confidence)==0:
        raise ValueError('Confidence level must be numerically distinct from zero and one')
    return a,b,p,confidence


def _outward(value, lower):
    number=float(value)
    if lower and Fraction(number)>value:
        return math.nextafter(number,-math.inf)
    if not lower and Fraction(number)<value:
        return math.nextafter(number,math.inf)
    return number


def _estimate(pool, confidence):
    depth,reads,k = pool['d'],pool['r'],pool['k']
    est = dict(pool=pool['id'],library=pool['library'],membership_known=pool['membership_known'],orientation_swapped=pool['swapped'],alt_reads=reads,
               depth=depth,ref_to_alt=float(pool['e01']),alt_to_ref=float(pool['e10']),channel_slope_exact=str(k),
               **_represented({'channel_slope':k}),
               status='ok',alt_fraction=None,lower=None,upper=None,raw_outside_support=None)
    if not depth or not k:
        est['status'] = ('missing_counts' if depth is None else 'zero_depth') if not depth else 'nonidentifiable_channel'
        return est
    tail = float((1-confidence)/4)
    low = 0.0 if reads==0 else betaincinv(reads,depth-reads+1,tail)
    high = 1.0 if reads==depth else betainccinv(reads+1,depth-reads,tail)
    if not (0 <= low <= high <= 1):
        raise ValueError('Binomial interval numerically unresolved')
    raw = (Fraction(reads,depth)-pool['e01'])/k
    raw_output=_represented({'alt_fraction':raw})
    est['alt_fraction']=raw_output['alt_fraction']
    est['numeric_range_fields'].extend(raw_output['numeric_range_fields'])
    if est['alt_fraction'] is None:
        est['status']='inverse_outside_numeric_range'
    est['raw_outside_support'] = not 0 <= raw <= 1
    l,u = sorted((Fraction(float(x))-pool['e01'])/k for x in (low,high))
    if l > 1 or u < 0:
        est['status']='read_interval_incompatible_with_channel'
    else:
        est.update(lower=_outward(max(0,l),True),upper=_outward(min(1,u),False))
        if l<=0 and u>=1 and est['status']=='ok':
            est['status']='interval_spans_full_support'
    return est


def _represented(fields):
    result={}
    outside=[]
    for key,value in fields.items():
        if value is None:
            result[key]=None
            continue
        try:
            x=float(value)
        except OverflowError:
            x=None
        if x is None or (value and x==0):
            outside.append(key)
            x=None
        result[key]=x
    result['numeric_range_fields']=outside
    return result


def _null(a,b,p):
    # Conditional molecule variance averaged over biological pool sampling.
    pq = p*(1-p)
    ids = sorted(a['members'].keys() | b['members'].keys())
    ploidies = {i:(a['members'].get(i) or b['members'][i])[0] for i in ids}
    weights = [{i:pool['members'].get(i,(0,0.0))[1] for i in ids} for pool in (a,b)]
    factors = [Fraction(math.fsum(w[i]**2/ploidies[i] for i in ids)) for w in weights]
    shared = pq*Fraction(math.fsum(weights[0][i]*weights[1][i]/ploidies[i] for i in ids))
    material_delta = pq*Fraction(math.fsum((weights[0][i]-weights[1][i])**2/ploidies[i] for i in ids))
    moments=[]; contributions=[]
    for pool,factor in zip((a,b),factors):
        term=None
        if pool['d'] and pool['k']:
            e0,e1,k = pool['e01'],pool['e10'],pool['k']
            error = ((1-p)*e0*(1-e0)+p*e1*(1-e1))/(k*k)
            term=(error+pq*(1-factor))/pool['d']
        finite_material=pq*factor
        variance=None if term is None else finite_material+term
        numbers=_represented({'finite_material_variance':finite_material,'molecule_variance':term,'total_null_variance':variance})
        moments.append(dict(pool=pool['id'],effective_copies=float(1/factor),**numbers))
        contributions.append(term)
    total=material_delta+sum(contributions) if None not in contributions else None
    numbers=_represented({'shared_material_covariance':shared,'contrast_material_variance':material_delta,'contrast_null_variance':total})
    if total is None or total==0:
        se=None if total is None else 0.0
    else:
        # Scaling before the square root preserves a representable SE even when
        # its variance lies outside binary64.
        exponent=(total.numerator.bit_length()-total.denominator.bit_length())//2
        scaled=total/(Fraction(2)**(2*exponent))
        try:
            se=math.ldexp(math.sqrt(float(scaled)),exponent)
        except OverflowError:
            se=None
        if se==0:se=None
        if se is None:numbers['numeric_range_fields'].append('contrast_null_se')
    return moments,dict(common_alt_frequency=float(p),common_alt_frequency_exact=str(p),contrast_null_se=se,**numbers)


def analyze(design):
    a,b,p,confidence=validated(design)
    ra,rb=(_estimate(pool,confidence) for pool in (a,b))
    estimable=all(pool['d'] and pool['k'] for pool in (a,b))
    interval=all(row['lower'] is not None for row in (ra,rb))
    delta_raw = None
    if estimable:
        delta_raw = (Fraction(a['r'],a['d'])-a['e01'])/a['k'] - (Fraction(b['r'],b['d'])-b['e01'])/b['k']
        delta_raw=_represented({'difference':delta_raw})['difference']
    contrast=dict(first_pool=a['id'],second_pool=b['id'],alt=design['locus']['alt'],
                  alt_fraction_difference=delta_raw,
                  point_state='finite' if delta_raw is not None else ('outside_numeric_range' if estimable else 'unobserved_or_unidentified'),
                  interval_state='available' if interval else 'see_pool_status',
                  lower=_outward(Fraction(ra['lower'])-Fraction(rb['upper']),True) if interval else None,
                  upper=_outward(Fraction(ra['upper'])-Fraction(rb['lower']),False) if interval else None,
                  confidence=float(confidence),target='realized_pool_alt_frequency_difference')
    rows=[dict(pool=pool['id'],material=i,ploidy=n,normalized_DNA_weight=w)
          for pool in (a,b) for i,(n,w) in pool['members'].items()]
    tables={'pool_estimates':[ra,rb],'pool_contrast':[contrast],'material_weights':rows}
    if p is not None:
        moments,null=_null(a,b,p)
        tables.update(source_null_pools=moments,source_null_contrast=[null])
    shared_n=len(a['members'].keys() & b['members'].keys()) if a['membership_known'] and b['membership_known'] else None
    return {'schema':'oryvia.two_dna_pools.v1','method_id':'observation_likelihood',
            'status':'complete' if delta_raw is not None and interval else 'not_estimable',
            'summary':{**contrast,'mode':design['mode'],'shared_material_count':shared_n,
                       'source_null_requested':p is not None},
            'locus':design['locus'], 'tables':tables,'formulas':FORMULAS,'references':REFERENCES,
            'scope':'Difference in realized genomic-DNA pool ALT fractions. Read intervals condition on the pool composition and the specified error rates. Optional source-null moments describe repeated sampling under the declared independent-copy null. A phenotype-tail contrast estimates enrichment; estimating an individual trait effect or genome-wide QTL requires a separate design.'}
