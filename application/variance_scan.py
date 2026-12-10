"""Scan a genotype TSV (one marker per row) with a frozen phenotype scale and global BY correction."""
import argparse
from contextlib import ExitStack, contextmanager
import csv
import gzip
import hashlib
import io
import json
import math
import os
from pathlib import Path
import sqlite3
import workstation_bounded_variance as bv
import tempfile

from workstation_variance_association import (CONTINUOUS_INFERENCE, COUNT_INFERENCE, MEAN_CONTRAST_FIELDS,
                                             analyze_marker, prepare_inputs, scale_directions)
from workstation_f_tail import both_bonferroni, probability

PRIMARY = ('variance_p','common_mean_p','absolute_deviation_p','variance_squared_p')
ADJUSTED = ('variance_q_BY','mean_q_BY','absolute_deviation_q_BY','variance_squared_q_BY')

class _HashReader(io.RawIOBase):
    def __init__(self, source, digest):
        self.source = source
        self.digest = digest

    def readable(self):
        return True

    def readinto(self, buffer):
        n = self.source.readinto(buffer)
        if n:
            self.digest.update(memoryview(buffer)[:n])
        return n


@contextmanager
def op(path, digest=None):
    """Hash the exact input bytes as they are read, before any decompression or text decoding."""
    with ExitStack() as stack:
        source = stack.enter_context(path.open('rb'))
        initial = os.fstat(source.fileno())
        stream = (stack.enter_context(io.BufferedReader(_HashReader(source, digest)))
                  if digest is not None else source)
        if path.suffix.lower() == '.gz':
            stream = stack.enter_context(gzip.GzipFile(fileobj=stream))
        reader = stack.enter_context(io.TextIOWrapper(stream, encoding='utf-8-sig', newline=''))
        yield reader
        final = os.fstat(source.fileno())
        if ((initial.st_size, initial.st_mtime_ns) != (final.st_size, final.st_mtime_ns)
                or not os.path.samestat(final, path.stat())):
            raise ValueError(f'Input changed while it was being read: {path.name}. Run the scan with a stable copy.')


def parse_samples(path, digest=None):
    with op(path, digest) as f:
        reader=csv.DictReader(f,delimiter='\t');head=['id' if h=='sample_id' else h for h in (reader.fieldnames or [])];reader.fieldnames=head
        if len(set(head))!=len(head) or not {'id','y'}<=set(head):raise ValueError('Sample table requires unique headers id and y.')
        cov=[h for h in head if h.startswith('cov:')]
        if set(head)-set(cov)-{'id','y','population','cluster','role','exposure'}:raise ValueError('Use cov:NAME for numeric covariates.')
        # Keep numeric tokens intact until the shared model parser has checked their range and type.
        def val(x):return None if x.strip() in ('','NA','.') else x
        samples=[]
        for row in reader:
            if None in row or None in row.values():raise ValueError('Unequal sample-table row lengths.')
            s={h:row[h] for h in ('id','population','cluster','role') if h in head}
            if 'exposure' in head:s['exposure']=val(row['exposure'])
            s.update(y=val(row['y']),covariates=[val(row[h]) for h in cov]);samples.append(s)
    return samples,cov

def scan(samples,markers,meta,config,dest):
    if dest.exists():raise FileExistsError('Choose a new output directory.')
    if not dest.parent.is_dir():raise ValueError('Output parent directory is missing.')
    sample_hash, marker_hash = hashlib.sha256(), hashlib.sha256()
    sample_rows,cov_names=parse_samples(samples, sample_hash)
    payload={**meta,'samples':sample_rows}
    prep=prepare_inputs(payload,config); ids=prep[0]
    with tempfile.TemporaryDirectory(prefix='.oryvia-variance-',dir=dest.parent) as nm:
        stage=Path(nm);out=stage/'results';out.mkdir()
        db=sqlite3.connect(stage/'rows.db')
        db.create_function('rank_ln',1,math.log,deterministic=True)
        try:
            bounded=prep[-1].get('bounded_variance')
            if bounded:
                db.execute('CREATE TABLE bounded_cells (data TEXT NOT NULL)')
            db.execute('CREATE TABLE rows (i INTEGER PRIMARY KEY, marker TEXT NOT NULL, scale TEXT NOT NULL, data TEXT NOT NULL,p0 REAL,p1 REAL,p2 REAL,p3 REAL,q0 REAL,q1 REAL,q2 REAL,q3 REAL, UNIQUE(marker,scale))')
            count=0; tested=0; nmks=0
            with op(markers, marker_hash) as f,(out/'population_dispersion.tsv').open('w',encoding='utf8',newline='') as sf,(out/'scale_direction.tsv').open('w',encoding='utf8',newline='') as df,(out/'common_mean_contrasts.tsv').open('w',encoding='utf8',newline='') as mf:
                effects=csv.DictWriter(mf,fieldnames=MEAN_CONTRAST_FIELDS,delimiter='\t',lineterminator='\n')
                effects.writeheader()
                directions=csv.DictWriter(df,fieldnames=['marker','population','alternative_scale','genotype_classes','sample_variance_order','raw_rank','alternative_rank'],delimiter='\t',lineterminator='\n');directions.writeheader()
                rd=csv.reader(f,delimiter='\t');head=next(rd,[])
                if not head or head[0] not in ('marker','marker_id') or len(head)!=len(ids)+1 or set(head[1:])!=set(ids):
                    raise ValueError('Genotype table must start with marker and list each sample ID exactly once.')
                order={s:j for j,s in enumerate(head)};indices=[order[s] for s in ids]
                sw=csv.DictWriter(sf,fieldnames=['marker','scale','population','genotype','n','mean','sample_variance','adjusted_mean_squared_residual','median_abs_deviation','events','total_exposure','observed_rate','fitted_mean','mean_auxiliary_dispersion','mean_unit','variance_unit'],delimiter='\t',lineterminator='\n')
                sw.writeheader()
                for entry in rd:
                    if len(entry)!=len(head):raise ValueError('Unequal genotype-table row length.')
                    g=[None if entry[j] in ('','.','NA') else entry[j] for j in indices]
                    mean_contrasts=[]
                    r,st=analyze_marker({'id':entry[0],'genotypes':g},prep,set(),mean_contrasts)
                    effects.writerows(mean_contrasts)
                    if bounded:
                        db.executemany('INSERT INTO bounded_cells VALUES (?)',((json.dumps(cell,ensure_ascii=False),) for cell in bv.marker_cells(r[0]['marker'],g,prep)))
                    for record in r:
                        count+=1;tested+=int(record['status']=='tested')
                        db.execute('INSERT INTO rows(i,marker,scale,data,p0,p1,p2,p3) VALUES(?,?,?,?,?,?,?,?)',(count,record['marker'],record['scale'],json.dumps(record,allow_nan=False),*(record.get('log_'+k) for k in PRIMARY)))
                    for row in scale_directions(st):
                        directions.writerow({**row,**{k:json.dumps(row[k],ensure_ascii=False) for k in ('raw_rank','alternative_rank')}})
                    nmks+=1;sw.writerows(st)
            if not nmks:raise ValueError('The genotype table has no markers.')
            if bounded:
                family=bv.family_size(bounded,nmks)
                with (out/'bounded_variance_contrasts.tsv').open('w',encoding='utf8',newline='') as bf:
                    writer=csv.DictWriter(bf,fieldnames=bv.FIELDS,delimiter='\t',lineterminator='\n')
                    writer.writeheader()
                    for (body,) in db.execute('SELECT data FROM bounded_cells ORDER BY rowid'):
                        writer.writerows(bv.contrasts(json.loads(body),bounded,family))
            H=math.fsum(1/j for j in range(1,count+1))
            for j in range(len(PRIMARY)):
                # All p/q columns in this scratch database store natural logarithms.
                # Untestable hypotheses have reserved log(p)=0 for the full family size.
                # Sort once per family on disk; ranks include tied values and all skipped rows.
                db.execute(f'''WITH ordered AS (
                    SELECT i, COALESCE(p{j},0.) AS p, ROW_NUMBER() OVER (ORDER BY COALESCE(p{j},0.),i) AS r FROM rows
                ), adjusted AS (
                    SELECT i,MIN(p+?+?-rank_ln(r)) OVER (ORDER BY r DESC ROWS UNBOUNDED PRECEDING) AS q FROM ordered
                ) UPDATE rows SET q{j}=MIN(0.,(SELECT q FROM adjusted WHERE adjusted.i=rows.i)) WHERE p{j} IS NOT NULL''',(math.log(count),math.log(H)))
            with (out/'variance_association.tsv').open('w',encoding='utf8',newline='') as f:
                fields=['marker','scale','n','genotype_counts','populations','independent_units','status','variance_p','variance_q_BY','variance_F','denominator_df','common_mean_p','mean_q_BY','absolute_deviation_p','absolute_deviation_q_BY','brown_forsythe_p']
                fields+=['both_scales_p','both_scales_p_bonferroni','genotype_independent_units','minimum_independent_units_per_genotype','inference_unit','result_flag','constant_cells','variance_primary','smallest_genotype_population_cell','variance_squared_p','variance_squared_F','denominator_df_squared']
                fields+=['variance_squared_q_BY','mean_denominator_df','common_mean_F']+['log_'+field for field in (*PRIMARY,*ADJUSTED,'brown_forsythe_p','both_scales_p','both_scales_p_bonferroni')]
                w=csv.DictWriter(f,fieldnames=fields,delimiter='\t',lineterminator='\n');w.writeheader()
                for body,*q in db.execute('SELECT data,q0,q1,q2,q3 FROM rows ORDER BY i'):
                    row=json.loads(body)
                    for key,logq in zip(ADJUSTED,q):
                        row['log_'+key]=logq
                        row[key]=probability(logq) if logq is not None else None
                    row['genotype_counts']=json.dumps(row['genotype_counts'],ensure_ascii=False);row['genotype_independent_units']=json.dumps(row['genotype_independent_units'],ensure_ascii=False);row['constant_cells']=json.dumps(row.get('constant_cells',[]),ensure_ascii=False)
                    both_bonferroni(row,nmks)
                    w.writerow(row)
            mean_tested,mean_calls=db.execute('SELECT COUNT(p1),COUNT(CASE WHEN q1<=? THEN 1 END) FROM rows',(math.log(.05),)).fetchone()
            summary={**meta,'scale_fit':prep[-1],'marker_count':nmks,'family_size':count,'tested':tested,'variance_calls_q05':db.execute('SELECT COUNT(*) FROM rows WHERE q0<=?',(math.log(.05),)).fetchone()[0],
                     'mean_tested':mean_tested,'mean_calls_q05':mean_calls,
                     'inference':COUNT_INFERENCE if prep[-1]['trait_type']=='count' else CONTINUOUS_INFERENCE,
                     'configuration':config,'covariate_names':cov_names,'input_sha256':{'samples':sample_hash.hexdigest(),'markers':marker_hash.hexdigest()}}
            if bounded:
                summary['bounded_variance_family_size']=family
            (out/'summary.json').write_text(json.dumps(summary,indent=2,ensure_ascii=False,allow_nan=False)+'\n','utf8')
        finally:db.close()
        if dest.exists():raise FileExistsError(dest)
        os.rename(out,dest)
    return summary

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for n in ('samples','markers','out'):p.add_argument('--'+n,type=Path,required=True)
    for n in ('species','assembly','trait','unit'):p.add_argument('--'+n,required=True)
    p.add_argument('--trait-type',choices=('continuous','count'),default='continuous')
    p.add_argument('--scale',choices=('raw','log','calibrated_power','fixed_power','quantile_power'),default='raw')
    p.add_argument('--cluster-mode',choices=['all','one_per_cluster'],default='all')
    p.add_argument('--anchor-covariate',type=int,help='Prespecified two-level covariate column, 1-based, for quantile_power')
    p.add_argument('--power-grid',choices=['compressive','bidirectional'],help='Allow fitted powers up to 1 or up to 2 for positive traits')
    p.add_argument('--power', help='Fixed power as a decimal, exponent or integer ratio');p.add_argument('--min-group',type=int,default=8)
    p.add_argument('--bounded-variance-json',type=Path,help='UTF-8 JSON with lower, upper, basis, ordered genotypes and optional squared-unit margin or alpha.')
    a=p.parse_args();c={'trait_type':a.trait_type,'scale':a.scale,'min_group':a.min_group,'cluster_mode':a.cluster_mode}
    if a.anchor_covariate is not None:c['anchor_covariate']=a.anchor_covariate
    if a.power_grid is not None:c['power_grid']=a.power_grid
    if a.power is not None:c['power']=a.power
    if a.bounded_variance_json is not None:
        c['bounded_variance']=json.loads(a.bounded_variance_json.read_text(encoding='utf-8-sig'))
    r=scan(a.samples,a.markers,{k:getattr(a,k) for k in ('species','assembly','trait','unit')},c,a.out)
    print(json.dumps(r,ensure_ascii=False))
def _oryvia_public_main():
    main()

