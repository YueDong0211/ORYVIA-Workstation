"""Audit RNA allelic fractions against paired DNA counts in confirmed heterozygous donors."""
import math
import numpy as np
from scipy import stats
from workstation_variance_association import label

METHOD='paired_allelic_balance'
REFERENCES=[dict(title='WASP and reference-dependent mapping bias',url='https://doi.org/10.1038/nmeth.3582'),
            dict(title='Read processing for allelic expression',url='https://doi.org/10.1186/s13059-015-0762-6')]
FORMULAS=[r"d_i=a_{Ri}/n_{Ri}-a_{Di}/n_{Di},\quad \hat b=N^{-1}\sum_i d_i",
          r"\hat v_i=\sum_{c\in\{R,D\}}\frac{a_{ci}(n_{ci}-a_{ci})}{n_{ci}^2(n_{ci}-1)},\quad \hat v_{\rm rem}=s_d^2-N^{-1}\sum_i\hat v_i",
          r"\widehat{\mathrm{SE}}(\hat b)^2=\frac{G}{(G-1)N^2}\sum_{g=1}^G[\sum_{i\in g}(d_i-\hat b)]^2"]
CONTEXT=['a and n: counted-allele and total usable fragments per donor and assay. R: RNA. D: DNA. G: independent clusters. s²: across-donor empirical variance.',
         'Differences are allele-fraction units. Variances are squared fractions. Estimates give each biological donor equal weight.',
         'External heterozygous genotype, common allele orientation and disjoint fragments in comparably mapped RNA/DNA are required. Residual variability may include both technical and biological effects.']
LOCALES={
 'zh-Hans':('配对等位表达偏倚','同一个体的 RNA 和 DNA 中，目标等位的比例差多少？','逐个体比较，再按群体估计偏差与测量变异。','提供同一个体的等位计数、独立分型和比对处理说明。'),
 'zh-Hant':('配對等位表現偏差','同一個體的 RNA 與 DNA 中，目標等位所佔比例相差多少？','依個體及群體比較偏差與測量變異。','提供同一個體的計數、獨立分型及比對說明。'),
 'en':('Paired allelic expression','Does the RNA allele fraction depart from the DNA fraction in the same donor?','Compare paired fractions and partition dispersion by population.','Supply matched fragment counts, independently confirmed genotypes and alignment details.'),
 'fr':('Expression allélique appariée','La fraction allélique diffère-t-elle entre ARN et ADN du même individu ?','Comparer les fractions appariées dans chaque population.','Fournir les comptages appariés, les génotypes indépendants et le protocole d’alignement.'),
 'es':('Expresión alélica pareada','¿Difiere la fracción alélica entre el ARN y el ADN del mismo individuo?','Compare ambas fracciones por población.','Indique recuentos pareados, genotipos independientes y el protocolo de alineación.'),
 'ca':('Expressió al·lèlica aparellada','La fracció al·lèlica difereix entre l’ARN i l’ADN del mateix individu?','Compareu les fraccions aparellades per població.','Indiqueu recomptes aparellats, genotips independents i el protocol d’alineament.'),
 'eu-BI':('Adierazpen aleliko parekatua','Desberdina al da aleloaren proportzioa indibiduo beraren RNAn eta DNAn?','Alderatu frakzioak populazioaren arabera.','Eman zenbaketa parekatuak, genotipo independenteak eta lerrokatze-protokoloa.')}
def describe(rows):
    n=len(rows);ds=np.asarray([r['rna_minus_dna'] for r in rows]);m=float(ds.mean())
    obs=float(ds.var(ddof=1)) if n>1 else None
    v=[r['fragment_sampling_variance'] for r in rows];ev=float(np.mean(v)) if all(q is not None for q in v) else None
    clusters=sorted({r['cluster'] for r in rows});g=len(clusters)
    se=lo=hi=p=None
    if g>=3:
        scores=[sum((r['rna_minus_dna']-m) for r in rows if r['cluster']==c) for c in clusters]
        se=math.sqrt(g/(g-1)*sum(s*s for s in scores))/n
        if se>0:
            crit=stats.t.ppf(.975,g-1);lo=float(m-crit*se);hi=float(m+crit*se)
            p=float(2*stats.t.sf(abs(m/se),g-1))
    return dict(donors=n,clusters=g,mean_paired_difference=m,cluster_se=se,ci95_low=lo,ci95_high=hi,p=p,
                variance_across_donors=obs,expected_fragment_variance=ev,remainder_variance=None if obs is None or ev is None else obs-ev,
                pooled_read_difference=sum(r['rna_alt'] for r in rows)/sum(r['rna_total'] for r in rows)-sum(r['dna_alt'] for r in rows)/sum(r['dna_total'] for r in rows))
def run(payload,config):
    if not isinstance(config,dict) or set(config)-{'relevance'} or set(payload)!={'species','assembly','locus','counted_allele','other_allele','genotype_source','mapping_protocol','observations'}:
        raise ValueError('Specify one locus, its assembly, the counted and other allele, genotype provenance, mapping protocol, and paired observations.')
    for k in set(payload)-{'observations'}:label(payload[k],k)
    if payload['counted_allele']==payload['other_allele']:raise ValueError('The two alleles must differ.')
    raw=payload['observations']
    if not isinstance(raw,list) or not raw:raise ValueError('At least one paired individual is required.')
    ids=set();rows=[];skips=[];cluster_flags=set()
    for r in raw:
        if not isinstance(r,dict) or set(r)-{'id','population','cluster','heterozygous','rna_alt','rna_total','dna_alt','dna_total'}:raise ValueError('Unknown observation field.')
        i=label(r.get('id'),'id');pop=label(r.get('population','all'),'population');c=label(r.get('cluster',i),'cluster')
        if i in ids:raise ValueError('Duplicate donor. Combine disjoint technical libraries before this analysis.')
        ids.add(i);cluster_flags.add('cluster' in r)
        het=r.get('heterozygous')
        if het is not None and type(het) is not bool:raise ValueError('heterozygous must be true, false or null.')
        if het is not True:skips.append({'id':i,'reason':'external_heterozygote_unconfirmed'});continue
        cell={};v=0.;ok=True
        for assay in ('rna','dna'):
            a=r.get(assay+'_alt');n=r.get(assay+'_total')
            if a is None or n is None:ok=False;continue
            if type(a)!=int or type(n)!=int or not 0<=a<=n or n>2**53-1:raise ValueError('Use finite nonnegative integer counts with allele count <= total.')
            if not n:ok=False;continue
            cell[assay+'_alt']=a;cell[assay+'_total']=n
            cell[assay+'_fraction']=a/n
            v=v+a*(n-a)/(n*n*(n-1)) if n>1 and v is not None else None
        if not ok:skips.append({'id':i,'reason':'missing_or_zero_depth'});continue
        rows.append(dict(id=i,population=pop,cluster=c,**cell,rna_minus_dna=cell['rna_fraction']-cell['dna_fraction'],fragment_sampling_variance=v))
    if len(cluster_flags)>1:raise ValueError('Supply cluster IDs for every observation or omit them for independent individuals.')
    groups=[]
    if rows:
        for p in sorted({r['population'] for r in rows}):
            groups.append(dict(population=p,**describe([r for r in rows if r['population']==p])))
        # BY across all prespecified population tests, retaining unavailable populations in the family.
        attempted=sorted({r.get('population','all') for r in raw});m=len(attempted)
        ordered=sorted((r for r in groups if r['p'] is not None),key=lambda r:r['p'])
        bound=1.;harm=math.fsum(1/j for j in range(1,m+1))
        for j in reversed(range(len(ordered))):
            bound=min(bound,ordered[j]['p']*m*harm/(j+1));ordered[j]['q_BY']=bound
    summary={k:v for k,v in payload.items() if k!='observations'}
    summary.update(included=len(rows),excluded=len(skips),pooled_donors=describe(rows) if rows else None,
                   scope='Allele fractions in matched assays. The binomial sampling term assumes conditionally independent fragments and assays. The remainder is signed and can include batch, mapping and overdispersion.')
    result=dict(execution_status='complete' if rows else 'partial',summary=summary,tables={'donors':rows,'populations':groups,'excluded':skips})
    if 'relevance' in config:
        from workstation_effect_relevance import attach
        pooled=summary.get('pooled_donors') or {}
        attach(result,config['relevance'],'allele fraction','paired_RNA_minus_DNA',pooled.get('mean_paired_difference'),pooled.get('cluster_se'),pooled.get('clusters',0)-1)
    return result
EXAMPLE={'config':{},'payload':{'species':'Example organism','assembly':'example','locus':'example locus','counted_allele':'A','other_allele':'C','genotype_source':'Independent diploid genotype assay','mapping_protocol':'Matched allele-aware alignment; counted fragments once','observations':[{'id':f'd{i}','population':('A','B')[i%2],'heterozygous':True,'rna_alt':9+i%7,'rna_total':24,'dna_alt':8+i%5,'dna_total':20} for i in range(18)]}}
WORKBENCH={METHOD:dict(title_zh=LOCALES['zh-Hans'][0],title_en=LOCALES['en'][0],question=LOCALES['zh-Hans'][1],question_en=LOCALES['en'][1],
    scope=LOCALES['en'][2],inputs=[LOCALES['en'][3]],references=REFERENCES,example=EXAMPLE,formula=FORMULAS[0],formulae=FORMULAS[1:],run=run)}

