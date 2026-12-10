"""Local matrix workstation. Start with python server.py; no scheduler required."""
from __future__ import annotations
from oryvia_core.table_fields import TableProblem
import argparse, base64, copy, csv, errno, gzip, hashlib, io, json, math, mimetypes, os, re, secrets, socket, sys, threading, time, traceback, zipfile
import tempfile
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlparse, unquote

HERE=Path(__file__).resolve().parent
if os.name=='nt' and sys.version_info[:2]==(3,12) and (HERE/'vendor').is_dir():sys.path.insert(0,str(HERE/'vendor'))
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
os.environ.setdefault('MKL_NUM_THREADS','1')
os.environ.setdefault('OMP_NUM_THREADS','1')
from io_tables import BinaryCallContainsTwo, load_dataset, convert_long
from mobile_access import MOBILE
from static_delivery import StaticDelivery, BUNDLE_PREFIX, accepts_gzip
from numeric_result import scientific_cell
from workstation_errors import error_response

STATIC_DELIVERY=StaticDelivery(HERE/'static')

TOKEN=secrets.token_urlsafe(32)

def run_analysis(*args,**kwargs):
    """engine.py loads scipy and its linear-algebra stack. It is imported when the first analysis runs, so the first
    page is not waiting for it at start."""
    from engine import run_analysis as analysis
    return analysis(*args,**kwargs)

def release_version(root=HERE):
    """Use the shipped citation metadata as the single release identity."""
    citation=Path(root)/'CITATION.cff'
    values=re.findall(r'^version:[ \t]*(.*?)[ \t]*$',citation.read_text(encoding='utf8'),re.M)
    if len(values)!=1:raise ValueError('CITATION.cff must contain one release version.')
    value=values[0].strip()
    if value[:1] in ('\"',"'") and value[-1:]==value[:1]:value=value[1:-1]
    if not re.fullmatch(r'[0-9]{4}\.[0-9]{2}\.[0-9]{2}\.[0-9]+',value):
        raise ValueError('CITATION.cff contains an invalid release version.')
    return value

IDENTITY={'application':'ORYVIA','release':release_version(),'pid':os.getpid(),
          'project_id':hashlib.sha256(os.path.normcase(str(HERE)).encode('utf8')).hexdigest(),
          'instance_id':secrets.token_hex(16)}
DATASETS={};JOBS={};POOL=ThreadPoolExecutor(max_workers=1)
from population_service import PopulationService
import subprocess_jobs
POPULATION=PopulationService(HERE,POOL,native_register=lambda dataset:register_population_native(dataset))
from api_v1 import ApiV1
API_V1=ApiV1(HERE,POPULATION.uploads)
import workstation_extensions as EXTENSIONS
EXTENSIONS.configure(POOL,DATASETS)
RUNS=HERE/'runs';RUNS.mkdir(exist_ok=True)
EXPLORATIONS=HERE/'explorations';EXPLORATIONS.mkdir(exist_ok=True)
FORMULAS=HERE/'diy_formulas';FORMULAS.mkdir(exist_ok=True)
FIGURES=HERE/'publication_figures';FIGURES.mkdir(exist_ok=True)
JOB_FOLDERS={'run':RUNS,'exploration':EXPLORATIONS,'publication':FIGURES}
LOCK=threading.Lock()

def clean(x):
    if hasattr(x,'tolist'):return clean(x.tolist())
    if isinstance(x,dict):return {str(k):clean(v) for k,v in x.items()}
    if isinstance(x,(list,tuple)):return [clean(v) for v in x]
    if isinstance(x,float) and (x!=x or abs(x)==float('inf')):return None
    if isinstance(x,Path):return str(x)
    return x
def dumps(x):return json.dumps(clean(x),ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf8')
def save_json(path,x):
    temp=path.with_suffix(path.suffix+'.tmp');temp.write_bytes(dumps(x));subprocess_jobs.replace_file(temp,path)
def stamp():return datetime.now(timezone.utc).isoformat()
def table_text(rows,columns=None):
    if not rows:return ''
    columns=columns or list(dict.fromkeys(k for r in rows for k in r))
    out=io.StringIO();w=csv.writer(out,delimiter='\t',lineterminator='\n');w.writerow(columns)
    for r in rows:
        vals=[]
        for k in columns:
            v=r.get(k)
            if v is None:v=''
            elif isinstance(v,(dict,list)):v=json.dumps(clean(v),ensure_ascii=False)
            if isinstance(v,str) and v.startswith(('=','+','-','@','\t','\r')):v="'"+v
            vals.append(scientific_cell(v))
        w.writerow(vals)
    return '\ufeff'+out.getvalue()
def matrix_tsv(ids,names,values):
    out=io.StringIO();w=csv.writer(out,delimiter='\t',lineterminator='\n');w.writerow(['sample_id']+names)
    for ident,row in zip(ids,values):w.writerow([ident]+[scientific_cell(v) for v in row])
    return out.getvalue()
def standard_bundle(d):
    ids=d['sample_ids'];out={
      'phenotype.tsv':matrix_tsv(ids,d['trait_names'],d['Y']),
      'haplotype.tsv':matrix_tsv(ids,d['hap_names'],d['X']),
      'import_report.json':dumps(d.get('input_report',{})),
      'source_hashes.json':dumps(d.get('source_hashes',{}))}
    if d.get('C') is not None:out['covariates.tsv']=matrix_tsv(ids,d.get('covariate_names',[]),d['C'])
    if d.get('K') is not None:out['kinship.tsv']=matrix_tsv(ids,ids,d['K'])
    if d.get('groups') is not None:out['groups.tsv']=matrix_tsv(ids,['group'],[[v] for v in d['groups']])
    if d.get('annotations'):out['annotations.tsv']=table_text(d['annotations'])
    return out
def zip_bytes(files):
    o=io.BytesIO()
    with zipfile.ZipFile(o,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        for name,contents in files.items():z.writestr(name,contents)
    return o.getvalue()

def save_bundle(target, members):
    """Publish a complete ZIP on the same volume; stream on-disk members."""
    with tempfile.NamedTemporaryFile(dir=target.parent, prefix='.bundle-', suffix='.part', delete=False) as handle:
        staged = Path(handle.name)
    try:
        with zipfile.ZipFile(staged, 'w', zipfile.ZIP_DEFLATED, compresslevel=5, strict_timestamps=False) as archive:
            for name, value in members.items():
                if isinstance(value, Path):
                    archive.write(value, arcname=name)
                else:
                    archive.writestr(name, value)
        subprocess_jobs.replace_file(staged, target)
    finally:
        staged.unlink(missing_ok=True)
def preview_dataset(d):
    return {'sample_ids':d['sample_ids'],'trait_names':d['trait_names'],'hap_names':d['hap_names'],
       'n':len(d['sample_ids']),'traits':len(d['trait_names']),'haps':len(d['hap_names']),
       'has_groups':any(g is not None for g in (d.get('groups') or [])),'has_kinship':d.get('K') is not None,
       'has_covariates':bool(d.get('covariate_names')),'covariate_names':d.get('covariate_names',[]),'has_annotation':any(a.get('og_id') or a.get('gene_id') or a.get('reference_label') for a in d.get('annotations',[])),
       'has_og':any(str(a.get('og_id') or '').strip() for a in d.get('annotations',[])),
       'has_gene_annotation':any(str(a.get('gene_id') or '').strip() for a in d.get('annotations',[])),
       'input_report':d.get('input_report',{}),'encoding':d.get('encoding'),
       'phenotype_preview':{'columns':['sample_id']+d['trait_names'][:10],'rows':[[i]+r[:10] for i,r in list(zip(d['sample_ids'],d['Y']))[:8]]},
       'haplotype_preview':{'columns':['sample_id']+d['hap_names'][:10],'rows':[[i]+r[:10] for i,r in list(zip(d['sample_ids'],d['X']))[:8]]}}

def register_population_native(dataset):
    """Register a validated standard input with the existing effect engine.

    Large raw files stay in the population service; only datasets that passed
    the native engine's size and encoding checks reach this callback.
    """
    dataset=clean(dataset)
    preview=preview_dataset(dataset)
    ident=secrets.token_hex(8)
    with LOCK:
        DATASETS[ident]=dataset
    return {'dataset_id':ident,'preview':preview}
def publish_status(j):
    safe={k:v for k,v in j.items() if k not in ('result','dataset')}
    save_json(RUNS/j['id']/'status.json',safe)
def execute(job_id,dataset,config):
    j=JOBS[job_id];dest=RUNS/job_id
    try:
        config=copy.deepcopy(config)
        if config.get('bayes_backend')=='mashr':config['native_output_dir']=str((dest/'native_mash').resolve())
        save_json(dest/'config.json',config)
        (dest/'dataset.json.gz').write_bytes(gzip.compress(dumps(dataset)))
        j.update(status='running',started_at=stamp(),progress=2,message='Preparing the effect model');publish_status(j)
        def progress(*args,**kwargs):
            if len(args)==2 and isinstance(args[0],(int,float)):value,message=args
            elif len(args)==2 and isinstance(args[1],(int,float)):message,value=args
            elif len(args)==1 and isinstance(args[0],dict):value=args[0].get('progress',j['progress']);message=args[0].get('message','Computing')
            else:value=kwargs.get('progress',j['progress']);message=str(args[0]) if args else kwargs.get('message','Computing')
            j.update(progress=max(2,min(98,float(value))),message=str(message));publish_status(j)
        result=run_analysis(dataset,config,progress=progress)
        from supplement_modules import augment_results
        result=clean(augment_results(dataset,result,config))
        result['run_id']=job_id;result['created_at']=j['created_at']
        result['input_report']=dataset.get('input_report',{});result['source_hashes']=dataset.get('source_hashes',{})
        result['config']=config;result['trait_names']=dataset['trait_names'];result['sample_n']=len(dataset['sample_ids'])
        result['project_name']=j.get('project_name') or j.get('name') or 'Analysis'
        from effect_pipeline import _upstream_fit_status
        # Share the CLI's scientific coverage rule even when no continuation
        # pipeline was selected. Saved files alone do not imply an estimable fit.
        result['core_fit_status']=_upstream_fit_status(result)
        result['execution_status']='complete' if result['core_fit_status']['status']=='complete' else 'partial'
        if config.get('effect_pipeline') is not None:
            from effect_pipeline import calculate as calculate_effect_pipeline
            result['effect_pipeline']=calculate_effect_pipeline(dataset,result,config['effect_pipeline'],dest/'effect_pipeline',progress)
            if result['effect_pipeline']['status']!='complete':result['execution_status']='partial'
        if result.get('robustness'):
            from association_robustness import write_outputs as write_robustness
            result['robustness']['source'].update(run_id=job_id,project_name=result['project_name'])
            result['robustness']=write_robustness(result['robustness'],dest/'robustness')
            result['robustness']['directory']='robustness'
        # One writer for the result document: long per-row lists go to tables/*.tsv.gz once and the
        # saved document keeps a preview with a tables index (result_tables.externalize).
        from result_tables import PREVIEW_ROWS, externalize
        saved,_saved_tables=externalize(dest,result)
        (dest/'results.json.gz').write_bytes(gzip.compress(dumps(saved),compresslevel=5))
        exported={'results.json':dumps(saved),'config.json':dumps(config),'inputs/source_hashes.json':dumps(dataset.get('source_hashes',{}))}
        exported.update({'inputs/'+k:v for k,v in standard_bundle(dataset).items()})
        if len(result.get('rows',[]))<=PREVIEW_ROWS:exported['association_results.tsv']=table_text(result.get('rows',[]))
        if len(result.get('pattern_rows',[]))<=PREVIEW_ROWS:exported['pattern_results.tsv']=table_text(result.get('pattern_rows',[]))
        for file in (dest/'tables').rglob('*'):
            if file.is_file():exported['tables/'+file.relative_to(dest/'tables').as_posix()]=file.read_bytes()
        for file in (dest/'robustness').rglob('*'):
            if file.is_file():exported['robustness/'+file.relative_to(dest/'robustness').as_posix()]=file.read_bytes()
        for file in (dest/'native_mash').rglob('*'):
            if file.is_file():exported['native_mash/'+file.relative_to(dest/'native_mash').as_posix()]=file.read_bytes()
        for file in (dest/'effect_pipeline').rglob('*'):
            if file.is_file():exported['effect_pipeline/'+file.relative_to(dest/'effect_pipeline').as_posix()]=file.read_bytes()
        for name,values in result.get('moduleOutputs',{}).items():
            safe=''.join(c for c in name if c.isalnum() or c in '_-')
            if isinstance(values,list) and (not values or isinstance(values[0],dict)):exported['modules/'+safe+'.tsv']=table_text(values)
            else:exported['modules/'+safe+'.json']=dumps(values)
        for name in ['engine.py','association_robustness.py','eb_power_sensitivity.py','io_tables.py','supplement_modules.py','mash_bridge.py','mash_sampling_design.py','posterior_numeric.py','mash_adapter.R','platform_runtime.py','r_runtime.R','module_catalog.json','methods_notes.md']:
            if (HERE/name).is_file():exported['reproducibility/'+name]=(HERE/name).read_bytes()
        exported['README.txt']='This run contains the standardised inputs, analysis settings, full results and the method code that actually ran. Candidate rankings are shown on each phenotype\'s own scale. The full computation status is in receipt and quality in results.json.\n'
        (dest/'analysis_bundle.zip').write_bytes(zip_bytes(exported))
        partial=result.get('execution_status')=='partial'
        message=('Diagnostics saved. Some posterior estimates or fit diagnostics of the main analysis are not finished; check coverage and fit status.'
                 if result['core_fit_status']['status']!='complete' else
                 'Main analysis saved. Some integration steps are not finished; check the step status.' if partial else 'Analysis finished. Result tables and figures are ready.')
        j.update(status='complete',analysis_status='partial' if partial else 'complete',progress=100,message=message,finished_at=stamp(),row_count=len(result.get('rows',[])));publish_status(j)
    except Exception as e:
        (dest/'error.log').write_text(traceback.format_exc(),encoding='utf8')
        j.update(status='failed',message=str(e),finished_at=stamp());publish_status(j)

def restore_dataset(run_id):
    if not run_id.replace('_','').isalnum():raise ValueError('Invalid run ID.')
    folder=RUNS/run_id;f=folder/'dataset.json.gz'
    if f.exists():return json.loads(gzip.decompress(f.read_bytes()))
    files={};lookup={'phenotype':'phenotype.tsv','haplotype':'haplotype.tsv','groups':'groups.tsv','covariates':'covariates.tsv','kinship':'kinship.tsv','annotation':'annotations.tsv'}
    with zipfile.ZipFile(folder/'analysis_bundle.zip') as z:
        for key,name in lookup.items():
            if 'inputs/'+name in z.namelist():files[key]={'filename':name,'text':z.read('inputs/'+name).decode('utf-8-sig')}
        result=json.loads(z.read('results.json'))
    encoding=result.get('quality',{}).get('coding','binary')
    d=clean(load_dataset(files,{'hap_encoding':'dosage' if encoding=='dosage' else 'binary'}))
    d['encoding']['mode']=encoding
    d['input_report']['original_run_import_report']=result.get('input_report',{})
    d['input_report']['original_source_hashes']=result.get('source_hashes',{})
    d['input_report']['restored_from_run']=run_id
    return d

def saved_result_bytes(run_id):
    if not isinstance(run_id,str) or not re.fullmatch(r'[A-Za-z0-9_]+',run_id):
        raise ValueError('Invalid saved analysis identifier')
    folder=RUNS/run_id
    result_path=folder/'results.json.gz'
    if result_path.is_file():
        return gzip.decompress(result_path.read_bytes())
    with zipfile.ZipFile(folder/'analysis_bundle.zip') as archive:
        return archive.read('results.json')

def restored_input_response(run_id):
    """Reopen saved inputs and validate settings through the scientific engine.

    The browser receives the same effective numeric values as the engine, also
    for older runs with rational strings and no effective-config receipt.
    Register a new dataset only after every source and configuration check.
    """
    if not isinstance(run_id,str) or not re.fullmatch(r'[A-Za-z0-9_]+',run_id):
        raise ValueError('Invalid saved analysis identifier')
    d=restore_dataset(run_id)
    folder=RUNS/run_id
    result=json.loads(saved_result_bytes(run_id))
    if not isinstance(result,dict) or result.get('run_id',run_id)!=run_id:
        raise ValueError('Saved result does not match the selected analysis')
    from engine import validate_config
    receipt=result.get('receipt')
    config=result['config'] if 'config' in result else receipt.get('config',{}) if isinstance(receipt,dict) else {}
    effective=validate_config(config,d)
    lookup={'phenotype.tsv':'phenotype','haplotype.tsv':'haplotype','groups.tsv':'groups','covariates.tsv':'covariates','kinship.tsv':'kinship','annotations.tsv':'annotation'}
    files={lookup[name]:{'filename':name,'text':text} for name,text in standard_bundle(d).items() if name in lookup}
    status_path=folder/'status.json'
    previous=json.loads(status_path.read_text(encoding='utf8')) if status_path.is_file() else {}
    response={'preview':preview_dataset(d),'files':files,'effective_config':effective,
              'options':{'hap_encoding':'dosage' if d.get('encoding',{}).get('mode')=='dosage' else 'binary','phenotype_orientation':'samples_rows','haplotype_orientation':'samples_rows'},
              'project_name':previous.get('project_name') or previous.get('name') or '',
              'source_run_id':run_id,'source_kind':'restored_standard_matrices'}
    ident=secrets.token_hex(8)
    with LOCK:
        DATASETS[ident]=d
    response['dataset_id']=ident
    return response

def execute_exploration(ident,parent_id,config):
    folder=EXPLORATIONS/ident
    state={'id':ident,'parent_run_id':parent_id,'status':'running','message':'Computing exploration modules','created_at':stamp()};save_json(folder/'status.json',state)
    try:
        from exploration import run_explorations
        from exploration_posterior import augment_posterior_exploration
        dataset=restore_dataset(parent_id)
        original_bytes=gzip.decompress((RUNS/parent_id/'results.json.gz').read_bytes())
        from result_tables import rehydrate
        result=rehydrate(RUNS/parent_id,json.loads(original_bytes))
        native_local=RUNS/parent_id/'native_mash'
        if native_local.exists():
            result.setdefault('methods',{})['native_output_dir']=str(native_local.resolve())
        output=run_explorations(dataset,result,config)
        selected=config.get('exploration_modules',config.get('modules',['ranking_sensitivity','matched_signal']))
        if any(k in selected for k in ('posterior_value','list_risk','posterior_check')):
            enriched=augment_posterior_exploration(dataset,copy.deepcopy(result),config)
            output['modules'].update({k:v for k,v in enriched['moduleOutputs'].items() if k in ('posterior_value','list_risk','posterior_check') and k in selected})
        if config.get('biology_modules'):
            from biology_extensions import run_biology_extensions
            biology=run_biology_extensions(dataset,result,config)
            output['modules'].update(biology['modules'])
            output['biology_receipt']=biology.get('receipt',{})
            output['biology_methods']=biology.get('methods',{})
        completion=EXTENSIONS.module_completion([*selected,*config.get('biology_modules',[])], output['modules'])
        output.update(completion)
        output.update(id=ident,parent_run_id=parent_id,parent_result_sha256=hashlib.sha256(original_bytes).hexdigest(),config=config,created_at=stamp())
        save_json(folder/'results.json',output)
        files={'exploration.json':dumps(output),'parent_results.json.gz':gzip.compress(original_bytes),'config.json':dumps(config)}
        for name in ('exploration.py','exploration_posterior.py','biology_extensions.py','biological_questions.json','exploration_catalog.json','methods_notes.md'):
            if (HERE/name).exists():files['methods/'+name]=(HERE/name).read_bytes()
        def add_tables(value,path):
            if isinstance(value,list) and value and isinstance(value[0],dict):files[path+'.tsv']=table_text(value)
            elif isinstance(value,dict):
                for k,v in value.items():add_tables(v,path+'/'+str(k))
        add_tables(output['modules'],'tables')
        (folder/'exploration_bundle.zip').write_bytes(zip_bytes(files))
        state.update(status=completion['execution_status'],scientific_status=completion['scientific_status'],
                     module_statuses=completion['module_statuses'],result_available=True,
                     message='Exploration finished.' if completion['scientific_status']=='complete' else 'Some targets have no estimable result; see the notes of each module.',
                     finished_at=stamp());save_json(folder/'status.json',state)
    except Exception as e:
        (folder/'error.log').write_text(traceback.format_exc(),encoding='utf8');state.update(status='failed',message=str(e));save_json(folder/'status.json',state)

def local_identifier(value):
    if not isinstance(value,str) or not value or len(value)>120 or not value.replace('_','').isalnum():
        raise ValueError('Invalid run ID.')
    return value

def formula_source(payload):
    parent=local_identifier(payload.get('run_id'))
    stage=payload.get('stage','main')
    if stage not in ('main','joint_contrasts','subgroup_support','annotation_discrimination'):
        raise ValueError('Choose a finished result to attach this analysis to.')
    path=RUNS/parent/'results.json.gz'
    original=path.read_bytes();decoded=gzip.decompress(original);result=json.loads(decoded)
    if result.get('run_id')!=parent:raise ValueError('The result ID does not match its source folder.')
    if json.loads((RUNS/parent/'status.json').read_bytes()).get('status')!='complete':
        raise ValueError('Finish this association analysis first.')
    receipt={'parent_run_id':parent,'stage':stage,'parent_result_sha256':hashlib.sha256(decoded).hexdigest(),
             'parent_result_file_sha256':hashlib.sha256(original).hexdigest(),'parent_download_url':'/api/download/'+parent,
             'source_hashes':result.get('source_hashes',{}),'source_file':'sources/parent_results.json.gz','created_at':stamp()}
    sources={'parent_results.json.gz':original}
    if stage=='main':
        rows=result.get('pattern_rows',[])
        receipt.update(source_table='pattern_rows',row_scope='unique Pattern × trait; original ranking retained')
    else:
        ident=local_identifier(payload.get('exploration_id'))
        explore_path=EXPLORATIONS/ident/'results.json'
        explore_bytes=explore_path.read_bytes();exploration=json.loads(explore_bytes)
        if exploration.get('parent_run_id')!=parent or exploration.get('parent_result_sha256')!=receipt['parent_result_sha256']:
            raise ValueError('This exploration was made from an older version of the main ranking. Choose the source again.')
        module=exploration.get('modules',{}).get(stage)
        if not isinstance(module,dict) or module.get('status')!='complete':
            raise ValueError('The chosen source has not run this module yet. Run the corresponding biological analysis first.')
        rows=module.get('rows',[])
        receipt.update(exploration_id=ident,exploration_result_sha256=hashlib.sha256(explore_bytes).hexdigest(),
                       source_table='modules.'+stage+'.rows',source_module_status=module['status'])
        sources['exploration_results.json']=explore_bytes
    if not isinstance(rows,list) or not rows:raise ValueError('The chosen result has no data rows to compute on.')
    receipt['row_count']=len(rows);receipt['source_rows_sha256']=hashlib.sha256(dumps(rows)).hexdigest()
    return rows,receipt,sources

def publication_source(parent,exploration_id=None):
    parent=local_identifier(parent)
    source=RUNS/parent/'results.json.gz';original=source.read_bytes();decoded=gzip.decompress(original)
    result=json.loads(decoded)
    if result.get('run_id')!=parent or json.loads((RUNS/parent/'status.json').read_bytes()).get('status')!='complete':
        raise ValueError('Choose a finished analysis result.')
    receipt={'parent_run_id':parent,'parent_result_sha256':hashlib.sha256(decoded).hexdigest(),
             'parent_result_file_sha256':hashlib.sha256(original).hexdigest(),'created_at':stamp(),
             'source_hashes':result.get('source_hashes',{}),'parent_download_url':'/api/download/'+parent}
    sources={'parent_results.json.gz':original};modules={}
    if exploration_id:
        ident=local_identifier(exploration_id);body=(EXPLORATIONS/ident/'results.json').read_bytes();exploration=json.loads(body)
        if exploration.get('parent_run_id')!=parent or exploration.get('parent_result_sha256')!=receipt['parent_result_sha256']:
            raise ValueError('The exploration data does not match the current result version.')
        if json.loads((EXPLORATIONS/ident/'status.json').read_bytes()).get('status')!='complete':
            raise ValueError('The chosen exploration data is not finished.')
        modules=exploration.get('modules',{});sources['exploration_results.json']=body
        receipt.update(exploration_id=ident,exploration_result_sha256=hashlib.sha256(body).hexdigest())
    return result,modules,receipt,sources

def execute_publication(ident,parent,exploration_id,options):
    folder=FIGURES/ident
    state={'id':ident,'parent_run_id':parent,'status':'running','created_at':stamp(),'message':'Rendering publication figures and checking the layout'}
    save_json(folder/'status.json',state)
    try:
        from publication_figures import render_publication
        result,modules,receipt,sources=publication_source(parent,exploration_id)
        output=clean(render_publication(result,modules,options,folder/'render',receipt))
        files={}
        for record in output.get('files',[]):
            path=Path(record['path']).resolve()
            if not path.is_relative_to(folder.resolve()) or not path.is_file():raise ValueError('Invalid figure output location.')
            relative=path.relative_to(folder.resolve()).as_posix();files[relative]=path
            record['path']=relative
            record['url']='/api/publication-file/'+ident+'/'+relative
        files.update({'sources/'+name:body for name,body in sources.items()})
        for name in ('publication_figures.py','methods_notes.md'):
            files['reproducibility/'+name]=HERE/name
        for path in (HERE/'publication_support').rglob('*'):
            if path.is_file() and path.suffix not in ('.pyc','.tmp'):files['reproducibility/publication_support/'+path.relative_to(HERE/'publication_support').as_posix()]=path
        output.update(id=ident,parent_run_id=parent,download_url='/api/publication-download/'+ident)
        save_json(folder/'api_result.json',output)
        files['api_result.json']=folder/'api_result.json'
        save_bundle(folder/'figure_bundle.zip', files)
        state.update(status='complete',finished_at=stamp(),message='Figure, source data and layout check saved.',file_count=len(files))
        save_json(folder/'status.json',state)
    except Exception as error:
        (folder/'error.log').write_text(traceback.format_exc(),encoding='utf8')
        state.update(status='failed',finished_at=stamp(),message=str(error));save_json(folder/'status.json',state)

class Handler(BaseHTTPRequestHandler):
    server_version='HapWorkbench/1.0'
    def log_message(self,*args):pass
    def handle_one_request(self):
        try:
            return super().handle_one_request()
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            # A closed browser tab ends this response, not the server.
            self.close_connection=True
    def send(self,body,status=200,ctype='application/json; charset=utf-8',download=None,headers=None):
        if not isinstance(body,bytes):body=dumps(body)
        if len(body)>10000 and not download and accepts_gzip(self.headers.get('Accept-Encoding','')):
            body=gzip.compress(body,compresslevel=3);encoding='gzip'
        else:encoding=None
        self.response_headers(status, ctype, len(body), download, headers, encoding)
        self.wfile.write(body)

    def response_headers(self, status, ctype, length, download=None, headers=None, encoding=None):
        self.send_response(status)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(length))
        self.send_header('X-Content-Type-Options','nosniff');self.send_header('Cache-Control','no-store')
        self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY')
        if encoding:self.send_header('Content-Encoding',encoding)
        if download:self.send_header('Content-Disposition','attachment; filename="'+download+'"')
        for name,value in (headers or {}).items():self.send_header(name,value)
        self.end_headers()

    def send_download(self, path, *, ctype, download=None):
        with path.open('rb') as stream:
            remaining = os.fstat(stream.fileno()).st_size
            self.response_headers(200, ctype, remaining, download)
            try:
                while remaining:
                    chunk = stream.read(min(256 * 1024, remaining))
                    if not chunk:
                        self.close_connection = True
                        break
                    self.wfile.write(chunk)
                    remaining -= len(chunk)
            except OSError:
                # The headers are committed. A short transfer must end this connection.
                self.close_connection = True

    def research_dialogue(self, payload, mobile):
        from research_dialogue import respond
        self.send_response(200)
        self.send_header('Content-Type','application/x-ndjson; charset=utf-8')
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Connection','close')
        self.end_headers()
        self.close_connection=True
        def emit(event):
            self.wfile.write((json.dumps(event,ensure_ascii=False)+'\n').encode('utf8'))
            self.wfile.flush()
        try:
            # Sending a question can use an already-running model. Starting one
            # requires the separate confirmation on the desktop.
            respond(payload,emit,allow_start=False)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError, InterruptedError):
            return
        except (ValueError, OSError):
            emit({'type':'error','code':'research_unavailable'})
    def reject_post(self,body,status):
        """Discard a small, framed rejected body before closing the connection.

        Closing with unread POST bytes can reset a Windows socket before the
        client receives its error response. Neither parsing nor execution is
        permitted here; oversized, ambiguous or slow bodies are never awaited.
        """
        self.close_connection=True
        lengths=self.headers.get_all('Content-Length',[])
        if len(lengths)==1 and len(lengths[0].strip())<=6 and re.fullmatch(r'[0-9]+',lengths[0].strip()) and not self.headers.get('Transfer-Encoding'):
            remaining=int(lengths[0])
            if 0<remaining<=128*1024:
                previous_timeout=self.connection.gettimeout()
                deadline=time.monotonic()+.25
                try:
                    while remaining:
                        timeout=deadline-time.monotonic()
                        if timeout<=0:break
                        self.connection.settimeout(timeout)
                        block=self.rfile.read1(min(remaining,64*1024))
                        if not block:break
                        remaining-=len(block)
                except (TimeoutError,OSError):pass
                finally:self.connection.settimeout(previous_timeout)
        return self.send(body,status,headers={'Connection':'close'})
    def safe_local(self):
        if getattr(self.server,'is_mobile',False):return MOBILE.valid_host(self)
        try:
            host=urlparse('http://'+self.headers.get('Host',''))
            return self.client_address[0]=='127.0.0.1' and host.username is None and host.hostname in ('127.0.0.1','localhost') and host.port==self.server.server_port
        except ValueError:return False
    def send_static(self,path):
        """Revalidate public application assets; API responses keep no-store."""
        response=STATIC_DELIVERY.response(path,self.headers.get('Accept-Encoding',''),self.headers.get('If-None-Match',''))
        self.send_response(response['status'])
        self.send_header('Content-Type',response['content_type'])
        if response['status']!=304:self.send_header('Content-Length',str(len(response['body'])))
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY')
        for name,value in response['headers'].items():self.send_header(name,value)
        self.end_headers()
        if response['status']!=304:self.wfile.write(response['body'])
    def send_media(self,path):
        size=path.stat().st_size;start=0;end=size-1;status=200
        header=self.headers.get('Range')
        if header:
            match=re.fullmatch(r'bytes=(\d*)-(\d*)',header.strip())
            if not match or not any(match.groups()):
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.send_header('Content-Length','0');self.end_headers();return
            a,b=match.groups()
            if a:start=int(a);end=min(size-1,int(b)) if b else size-1
            else:start=max(0,size-int(b))
            if start>=size or end<start:
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.send_header('Content-Length','0');self.end_headers();return
            status=206
        self.send_response(status);self.send_header('Content-Type',mimetypes.guess_type(path.name)[0] or 'video/mp4')
        self.send_header('Content-Length',str(end-start+1));self.send_header('Accept-Ranges','bytes');self.send_header('Cache-Control','private, max-age=3600')
        self.send_header('X-Content-Type-Options','nosniff')
        if status==206:self.send_header('Content-Range',f'bytes {start}-{end}/{size}')
        self.end_headers()
        try:
            with path.open('rb') as stream:
                stream.seek(start);left=end-start+1
                while left:
                    block=stream.read(min(128*1024,left))
                    if not block:break
                    self.wfile.write(block);left-=len(block)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    def do_GET(self):
        if not self.safe_local():return self.send({'error':'Local access only'},403)
        p=unquote(urlparse(self.path).path)
        if getattr(self.server,'is_mobile',False) and not MOBILE.gate_get(self,p):return
        try:
            if API_V1.get(self,p):return
            if POPULATION.get(self,p):return
            if p=='/api/research/status':
                from research_home import status as research_status
                return self.send(research_status())
            if p=='/api/assistant/status':
                return self.send({'state':'disabled','installed':False,'running':False,'mode':'local-help',
                                  'message':'This entry is retired. Ask in Harness Pilot instead.','home':'/#home'})
            if EXTENSIONS.get(self,p):return
            if p=='/api/mobile':return self.send(MOBILE.status(not getattr(self.server,'is_mobile',False)))
            if p=='/api/effect-transfer/example':
                from workstation_effect_transfer import example as transfer_example
                return self.send(transfer_example())
            if p=='/api/bootstrap':
                catalog=json.loads((HERE/'module_catalog.json').read_text(encoding='utf8')) if (HERE/'module_catalog.json').exists() else {}
                session=MOBILE.session(self) if getattr(self.server,'is_mobile',False) else None
                return self.send({'token':session['csrf'] if session else TOKEN,'version':'2.1','identity':IDENTITY,'modules':catalog,'templates':[f.name for f in (HERE/'templates').glob('*') if f.is_file()],'engine':'ready','local':True,'client':'phone' if session else 'computer'})
            if p=='/api/identity':return self.send(IDENTITY)
            if p=='/api/workstation-inventory':
                from workstation_inventory import inventory
                return self.send(inventory(HERE))
            if p=='/api/runtime-isolation':
                from runtime_isolation import runtime_isolation_status
                return self.send(runtime_isolation_status(HERE))
            if p=='/api/dependency-profiles':
                from setup_runtime import dependency_list
                return self.send(dependency_list())
            if p=='/api/demo':
                files={};names={'phenotype':'phenotype.tsv','haplotype':'haplotype.tsv','groups':'groups.tsv','covariates':'covariates.tsv','kinship':'kinship.tsv','annotation':'annotation.tsv'}
                for kind,name in names.items():
                    f=HERE/'demo'/name
                    if f.exists():files[kind]={'filename':name,'text':f.read_text(encoding='utf8')}
                return self.send({'files':files,'label':'Synthetic example: 72 samples, 4 phenotypes','synthetic':True})
            if p=='/api/exploration-catalog':return self.send((HERE/'exploration_catalog.json').read_bytes())
            if p=='/api/biological-questions':return self.send((HERE/'biological_questions.json').read_bytes())
            if p=='/api/formulas':
                return self.send({'formulas':[json.loads((f/'summary.json').read_bytes()) for f in sorted(FORMULAS.iterdir(),reverse=True) if (f/'summary.json').is_file()]})
            if p.startswith('/api/formula-download/'):
                ident=local_identifier(p.split('/')[-1])
                return self.send_download(FORMULAS/ident/'formula_bundle.zip',ctype='application/zip',download='ORYVIA_formula_'+ident+'.zip')
            if p.startswith('/api/publication-status/') or p.startswith('/api/publication-result/') or p.startswith('/api/publication-download/'):
                ident=local_identifier(p.split('/')[-1]);folder=FIGURES/ident
                status=(folder/'status.json').read_bytes()
                if '/publication-status/' in p:return self.send(status)
                if json.loads(status).get('status')!='complete':
                    return self.send({'error':'Figure results are available after successful rendering.'},409)
                if '/publication-download/' in p:return self.send_download(folder/'figure_bundle.zip',ctype='application/zip',download='ORYVIA_figures_'+ident+'.zip')
                return self.send((folder/'api_result.json').read_bytes())
            if p.startswith('/api/publication-file/'):
                parts=p[len('/api/publication-file/'):].split('/',1)
                if len(parts)!=2:raise ValueError('Invalid figure path.')
                folder=(FIGURES/local_identifier(parts[0])).resolve();path=(folder/parts[1]).resolve()
                if json.loads((folder/'status.json').read_bytes()).get('status')!='complete':return self.send({'error':'Figure results are available after successful rendering.'},409)
                if not path.is_relative_to(folder) or not path.is_file():raise ValueError('Invalid figure path.')
                return self.send_download(path,ctype=mimetypes.guess_type(path.name)[0] or 'application/octet-stream')
            if p=='/api/feedback':
                from feedback_store import list_feedback
                return self.send({'records':list_feedback(HERE)})
            if p=='/api/feedback-download' or p.startswith('/api/feedback-download/'):
                from feedback_store import export_feedback
                ident=p.split('/')[-1] if p.startswith('/api/feedback-download/') else None
                return self.send(export_feedback(HERE,ident),ctype='application/zip',download='ORYVIA_feedback.zip')
            if p.startswith('/api/exploration-status/') or p.startswith('/api/exploration-result/') or p.startswith('/api/exploration-download/'):
                ident=p.split('/')[-1]
                if not ident.replace('_','').isalnum():raise ValueError('Invalid run ID.')
                folder=EXPLORATIONS/ident
                if '/exploration-download/' in p:return self.send_download(folder/'exploration_bundle.zip',ctype='application/zip',download='HAP_exploration_'+ident+'.zip')
                return self.send((folder/('status.json' if '/exploration-status/' in p else 'results.json')).read_bytes())
            if p=='/api/explorations':
                from run_status_index import list_run_statuses
                return self.send(list_run_statuses(EXPLORATIONS))
            if p=='/api/runs':
                from run_status_index import list_run_statuses
                return self.send(list_run_statuses(RUNS))
            if p.startswith('/api/job/'):
                ident=p.split('/')[-1]
                # The status file is the source of truth: the job's worker process writes it as it runs.
                f=RUNS/ident/'status.json'
                if not ident.replace('_','').isalnum():raise ValueError('Invalid run ID.')
                return self.send(subprocess_jobs.read_json_file(f))
            if p.startswith('/api/result/') and '/table/' in p:
                from api_v1 import result_table,TableChanged
                ident,_,name=p[len('/api/result/'):].partition('/table/')
                if not re.fullmatch(r'[A-Za-z0-9_]+',ident):return self.send({'error':'Invalid run ID.'},400)
                try:body,digest,filename=result_table(RUNS/ident,name)
                except ValueError as error:return self.send({'error':str(error)},400)
                except FileNotFoundError:return self.send({'error':'This table is not listed in the saved result.'},404)
                except TableChanged:return self.send({'error':'This table no longer matches the checksum recorded in its result.'},409)
                return self.send(body,ctype='application/gzip',download=filename,headers={'X-Table-Sha256':digest})
            if p.startswith('/api/result/') or p.startswith('/api/download/'):
                ident=p.split('/')[-1]
                if not ident.replace('_','').isalnum():raise ValueError('Invalid run ID.')
                folder=RUNS/ident
                if '/download/' in p:return self.send_download(folder/'analysis_bundle.zip',ctype='application/zip',download='HAP_analysis_'+ident+'.zip')
                return self.send(saved_result_bytes(ident))
            if p.startswith('/api/template/') or p.startswith('/templates/'):
                name=p.rsplit('/',1)[1]
                if Path(name).name!=name:raise ValueError('Invalid file name.')
                f=HERE/'templates'/name
                return self.send(f.read_bytes(),ctype='application/octet-stream',download=name)
            if p=='/api/templates.zip':return self.send(zip_bytes({f.name:f.read_bytes() for f in (HERE/'templates').glob('*') if f.is_file()}),ctype='application/zip',download='HAP_matrix_templates.zip')
            if p=='/archive':
                return self.send('',302,ctype='text/plain',headers={'Location':'/#study'})
            if p.startswith('/api/'):return self.send({'error':'Endpoint not found.'},404)
            if p=='/assistant/':
                return self.send('',302,ctype='text/plain',headers={'Location':'/assistant'})
            if p in ('/','/index.html','/assistant'):
                return self.send(STATIC_DELIVERY.render_index(),ctype='text/html; charset=utf-8')
            if p.startswith(BUNDLE_PREFIX):return self.send_static(p)
            static=HERE/'static';f=(static/('index.html' if p=='/' else p.lstrip('/'))).resolve()
            if not f.is_relative_to(static.resolve()) or not f.is_file():return self.send({'error':'File not found.'},404)
            if f.suffix.lower() in ('.mp4','.webm'):return self.send_media(f)
            return self.send_static(p)
        except (FileNotFoundError,KeyError) as e:
            detail = error_response(e) if hasattr(e, 'oryvia_code') else {'error':'This result has not been produced yet, or the file does not exist.'}
            self.send(detail,404)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            self.close_connection=True
        except Exception as e:self.send(error_response(e),400)
    def do_POST(self):
        mobile=getattr(self.server,'is_mobile',False)
        if mobile and urlparse(self.path).path=='/mobile/pair':return MOBILE.pair(self)
        session=MOBILE.session(self) if mobile else None
        expected=session['csrf'] if session else (None if mobile else TOKEN)
        if not self.safe_local() or not MOBILE.valid_origin(self) or not expected or not secrets.compare_digest(self.headers.get('X-Workstation-Token',''),expected):return self.reject_post({'error':'Reload the workstation and try again.'},403)
        try:
            p=urlparse(self.path).path
            if p in ('/api/population/upload','/api/v1/files'):return POPULATION.receive(self)
            if p=='/api/uploads/chunk' and self.headers.get_content_type()=='application/octet-stream':
                return EXTENSIONS.receive_upload_chunk(self)
            size=int(self.headers.get('Content-Length',0))
            if p.startswith('/api/effect-transfer/') and not 0<size<=32*1024*1024:
                return self.reject_post({'error':'limit'},413)
            if p.startswith('/api/leaf-chlorophyll/') and not 0<size<=2*1024*1024:
                return self.reject_post({'error':'limit'},413)
            if p.startswith('/api/population/') and not 0<size<=2*1024*1024:
                return self.reject_post({'error':'Analysis settings must be smaller than 2 MiB; send data files through file upload.'},413)
            if size<=0 or size>100*1024*1024:raise ValueError('A single import must be smaller than 100 MB.')
            if p.startswith(('/api/assistant/', '/api/research/')) and size>65536:
                return self.reject_post({'error':'Assistant requests must be smaller than 64 KiB.'},413)
            from numeric_json import loads as load_scientific_json
            payload=load_scientific_json(self.rfile.read(size))
            if not isinstance(payload,dict):raise ValueError('Expected a JSON object')
            if p.startswith('/api/effect-transfer/'):
                from workstation_effect_transfer import execute as transfer_execute
                result,status=transfer_execute(p,payload)
                return self.send(result,status)
            if p.startswith('/api/leaf-chlorophyll/'):
                from workstation_leaf_chlorophyll import execute as leaf_execute
                result,status=leaf_execute(p,payload)
                return self.send(result,status)
            if API_V1.post(self,p,payload):return
            if POPULATION.post(self,p,payload):return
            if p.startswith('/api/job-cancel/'):return self.send(subprocess_jobs.cancel_job(*p[len('/api/job-cancel/'):].partition('/')[::2],JOB_FOLDERS))
            if p=='/api/research/cancel':
                from research_home import cancel as research_cancel
                return self.send(research_cancel(payload))
            if p=='/api/research/stream':
                return self.research_dialogue(payload,mobile)
            if p=='/api/research/query':
                from research_home import query as research_query
                return self.send(research_query(payload))
            if p=='/api/research/release':
                if mobile:return self.send({'error':'Open model settings on the desktop.'},403)
                from research_home import release_model
                return self.send(release_model())
            if p=='/api/research/start':
                if mobile:return self.send({'error':'Open model settings on the desktop.'},403)
                if payload.get('confirmed') is not True:
                    return self.send({'error':'Confirm local model startup in the workstation.'},400)
                from research_home import start as research_start
                return self.send(research_start())
            if p.startswith('/api/assistant/'):
                return self.send({'error':'This entry is retired. Ask in Harness Pilot instead.','home':'/#home','mode':'local-help'},410)
            if EXTENSIONS.post(self,p,payload):return
            if p=='/api/runtime-isolation-check':
                from runtime_isolation import runtime_isolation_status
                return self.send(runtime_isolation_status(HERE,probe=True))
            if p in ('/api/mobile/start','/api/mobile/stop'):
                if mobile:return self.send({'error':'Manage phone access from the computer.'},403)
                return self.send(MOBILE.start(LocalHTTPServer,Handler) if p.endswith('/start') else MOBILE.close())
            if p=='/api/publication':
                parent=payload.get('run_id');exploration_id=payload.get('exploration_id')
                publication_source(parent,exploration_id)
                options=payload.get('options',{})
                if not isinstance(options,dict):raise ValueError('Check the figure settings.')
                ident=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'_'+secrets.token_hex(3)
                folder=FIGURES/ident;folder.mkdir();save_json(folder/'requested_options.json',options)
                state={'id':ident,'parent_run_id':parent,'status':'queued','created_at':stamp(),'message':'Publication figure queued.'}
                save_json(folder/'status.json',state);subprocess_jobs.submit('publication',folder,{'parent':parent,'exploration_id':exploration_id,'options':options},HERE)
                return self.send(state,202)
            if p=='/api/formula-schema':
                from formula_diy import field_schema
                rows,receipt,_=formula_source(payload)
                return self.send({**field_schema(rows),'source_receipt':receipt})
            if p=='/api/formula-evaluate':
                from formula_diy import evaluate_formula
                rows,receipt,sources=formula_source(payload)
                output=clean(evaluate_formula(rows,payload.get('definition',{}),payload.get('stage','main'),receipt))
                ident=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'_'+secrets.token_hex(3)
                output.update(id=ident,download_url='/api/formula-download/'+ident)
                folder=FORMULAS/ident;folder.mkdir()
                save_json(folder/'evaluation.json',output)
                save_json(folder/'definition.json',output['definition'])
                save_json(folder/'source_receipt.json',receipt)
                files={'evaluation.json':folder/'evaluation.json','definition.json':folder/'definition.json',
                       'source_receipt.json':folder/'source_receipt.json','custom_results.tsv':table_text(output['rows'])}
                files.update({'sources/'+name:body for name,body in sources.items()})
                for name in ('formula_diy.py','methods_notes.md'):
                    files['methods/'+name]=HERE/name
                files['README.txt']='Custom expressions were applied to the saved result table. Original sources, definitions, parameters, per-row status and the auxiliary ranking are kept. The auxiliary ranking does not replace posterior effects, probabilities or the main ranking; empty values and errors are explained in formula_status and formula_reason. User citations are recorded as entered and were not checked automatically.\n'
                save_bundle(folder/'formula_bundle.zip',files)
                save_json(folder/'summary.json',{'id':ident,'parent_run_id':receipt['parent_run_id'],'stage':receipt['stage'],
                          'name':output['definition'].get('name'),'summary':output['summary'],'created_at':receipt['created_at'],'download_url':output['download_url']})
                return self.send(output,201)
            if p=='/api/feedback':
                from feedback_store import record_feedback
                return self.send({'record':record_feedback(HERE,payload,app_version=IDENTITY['release'])},201)
            if p=='/api/feedback-update':
                from feedback_store import update_feedback
                return self.send({'record':update_feedback(HERE,payload['id'],payload['status'])})
            if p=='/api/import':
                d=load_dataset(EXTENSIONS.native_matrix_files(payload['files']),payload.get('options',{}))
                ident=secrets.token_hex(8);DATASETS[ident]=d
                return self.send({'dataset_id':ident,'preview':preview_dataset(d)})
            if p=='/api/environment-continue':
                from environment_continue import continue_saved
                if set(payload)!={'run_id'}:raise ValueError('Select one completed environmental-response analysis')
                ident,d=continue_saved(HERE,payload['run_id'],DATASETS)
                return self.send({'dataset_id':ident,'preview':preview_dataset(d),'source_run_id':payload['run_id']})
            if p=='/api/restore':
                return self.send(restored_input_response(payload['run_id']))
            if p=='/api/explore':
                parent=payload['run_id']
                if not parent.replace('_','').isalnum() or not (RUNS/parent/'results.json.gz').exists():raise ValueError('Finish and choose an association result first.')
                ident=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'_'+secrets.token_hex(3)
                folder=EXPLORATIONS/ident;folder.mkdir();config=payload.get('config',{})
                state={'id':ident,'parent_run_id':parent,'created_at':stamp(),'status':'queued','message':'Exploration queued.'};save_json(folder/'status.json',state)
                subprocess_jobs.submit('exploration',folder,{'parent':parent,'config':config},HERE);return self.send(state,202)
            if p=='/api/mash-effect-axes':
                from engine import mash_effect_axes
                return self.send(mash_effect_axes(DATASETS[payload['dataset_id']]))
            if p=='/api/standard':
                d=DATASETS[payload['dataset_id']]
                return self.send(zip_bytes(standard_bundle(d)),ctype='application/zip',download='standard_matrices.zip')
            if p=='/api/matrix':
                d=DATASETS[payload['dataset_id']];kind=payload.get('kind','phenotype')
                field='Y' if kind=='phenotype' else 'X';names=d['trait_names'] if field=='Y' else d['hap_names']
                offset=max(0,int(payload.get('offset',0)));col_offset=max(0,int(payload.get('col_offset',0)))
                return self.send({'kind':kind,'sample_ids':d['sample_ids'][offset:offset+20],'columns':names[col_offset:col_offset+10],
                  'values':[r[col_offset:col_offset+10] for r in d[field][offset:offset+20]],'total_rows':len(d['sample_ids']),
                  'total_cols':len(names),'offset':offset,'col_offset':col_offset})
            if p=='/api/edit':
                d=copy.deepcopy(DATASETS[payload['dataset_id']]);edits=payload.get('edits',[])
                if not edits or len(edits)>10000:raise ValueError('Submit between 1 and 10,000 cell edits at a time.')
                audit=[]
                for e in edits:
                    field='Y' if e.get('kind')=='phenotype' else 'X'
                    names=d['trait_names'] if field=='Y' else d['hap_names'];i=d['sample_ids'].index(e['sample_id']);j=names.index(e['column'])
                    v=e['value'];v=None if v in ('',None,'NA') else float(v)
                    if v is not None and not math.isfinite(v):raise ValueError('An edited value must be a finite number or empty.')
                    if field=='X' and v not in (None,0,1,2):raise ValueError('Haplotype values must use 0/1 carrier or 0/1/2 dosage coding.')
                    encoding=d.get('encoding','binary');encoding=encoding.get('mode','binary') if isinstance(encoding,dict) else str(encoding)
                    if field=='X' and encoding=='categorical':raise ValueError('For categorical haplotypes, edit the labels in the original matrix and import it again so each marker keeps one coding. Phenotype matrices can be edited here.')
                    if field=='X' and 'dosage' not in encoding and v==2:raise ValueError('Carrier coding is active: haplotype values must be 0, 1 or missing.')
                    audit.append({**e,'previous':d[field][i][j],'value':v});d[field][i][j]=v
                d.setdefault('input_report',{})['workstation_edits']=audit
                d['input_report']['parent_dataset_id']=payload['dataset_id']
                d.setdefault('source_hashes',{})['edited_matrix_sha256']=hashlib.sha256(dumps({'X':d['X'],'Y':d['Y']})).hexdigest()
                ident=secrets.token_hex(8);DATASETS[ident]=d
                return self.send({'dataset_id':ident,'preview':preview_dataset(d),'edits':audit})
            if p=='/api/run':
                label=EXTENSIONS.project_name(payload.get('name')) or 'Analysis'
                d=DATASETS[payload['dataset_id']];config=payload.get('config',{})
                from workflow_capabilities import validate_modules
                config=validate_modules(d,config)
                from effect_pipeline import configuration as pipeline_configuration
                config['effect_pipeline']=pipeline_configuration(config.get('effect_pipeline'),d)
                ident=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')+'_'+secrets.token_hex(3)
                folder=RUNS/ident;folder.mkdir();save_json(folder/'config.json',config)
                j={'id':ident,'name':label,'project_name':label,'created_at':stamp(),'status':'queued','progress':0,'message':'Analysis queued.','modules':config.get('modules',[]),'sample_n':len(d['sample_ids']),'hap_n':len(d['hap_names']),'trait_n':len(d['trait_names'])}
                JOBS[ident]=j;publish_status(j);subprocess_jobs.submit('run',folder,{'dataset':d,'config':config},HERE)
                return self.send(j,202)
            if p=='/api/convert':
                out=convert_long(payload['text'],payload.get('kind','phenotype'),payload.get('sample_col','sample_id'),payload.get('feature_col','trait'),payload.get('value_col','value'),payload.get('aggregate','error'))
                return self.send(out)
            return self.send({'error':'Endpoint not found.'},404)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            self.close_connection=True
        except TableProblem as e:
            self.send({'error':str(e),'code':e.details['code'],'diagnostic':e.details},400)
        except BinaryCallContainsTwo as e:
            self.send({'error':str(e),'code':'binary_call_contains_two'},400)
        except Exception as e:self.send(error_response(e),400)

class LocalHTTPServer(ThreadingHTTPServer):
    # Windows SO_REUSEADDR can let two applications bind the same address.
    # An exclusive listener makes occupied-port fallback deterministic.
    allow_reuse_address=False
    allow_reuse_port=False
    # Several tabs or a phone can request the stylesheet/script set together.
    # Keep pending connections until the accept loop starts their workers.
    request_queue_size=128
    is_mobile=False

    def get_request(self):
        connection,address=super().get_request();connection.settimeout(30);return connection,address

    def server_bind(self):
        if os.name=='nt':
            self.socket.setsockopt(socket.SOL_SOCKET,socket.SO_EXCLUSIVEADDRUSE,1)
        super().server_bind()

def main():
    import signal
    def terminate_owned_service(signum, frame):
        raise SystemExit(0)
    signal.signal(signal.SIGTERM, terminate_owned_service)
    parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8765);parser.add_argument('--open',action='store_true');args=parser.parse_args()
    try:server=LocalHTTPServer(('127.0.0.1',args.port),Handler)
    except OSError as exc:
        if args.port==0 or (exc.errno not in (errno.EADDRINUSE,errno.EACCES) and getattr(exc,'winerror',None) not in (10013,10048)):
            raise
        server=LocalHTTPServer(('127.0.0.1',0),Handler)
    url='http://127.0.0.1:'+str(server.server_port)
    save_json(HERE/'connection.json',{'url':url,'pid':os.getpid(),'started_at':stamp(),'identity':IDENTITY})
    # The R capability probe runs in a daemon thread of this engine (60 s limit), after the engine listens: the engine
    # never waits for it, and it ends with the engine.
    import bootstrap
    bootstrap.probe_r_in_engine()
    print('HAP_WORKSTATION_URL='+url,flush=True)
    if args.open:
        import webbrowser;webbrowser.open(url)
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:
        MOBILE.close();server.server_close()
def _oryvia_public_main():
    main()
