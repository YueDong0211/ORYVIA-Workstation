"""Runtime inventory and explicit read-only isolation probes; no installer."""
from __future__ import annotations
import argparse
import datetime
import hashlib
import importlib.metadata
import json
import os
from pathlib import Path
import platform
import site
import subprocess
import sys
import tempfile
import uuid
from platform_runtime import clean_environment, find_executable, r_environment, r_library, run_bounded

HERE = Path(__file__).resolve().parent
PACKAGES = ('numpy','scipy','pandas','openpyxl','xlrd','matplotlib')

def _inside(path, root):
    try: Path(path).resolve().relative_to(Path(root).resolve()); return True
    except (ValueError, OSError, TypeError): return False

def _read(path):
    try: return json.loads(Path(path).read_text(encoding='utf8'))
    except (OSError, ValueError): return None

def _hash(path):
    path = Path(path)
    if path.suffix=='.py' and path.with_suffix('.pyd').is_file(): path=path.with_suffix('.pyd')
    return hashlib.sha256(path.read_bytes()).hexdigest() if path.is_file() else None

def environment_fingerprint(root=None):
    """Small identity/configuration fingerprint; no interpreter subprocess."""
    root=Path(root or HERE).resolve()
    def stamp(path):
        try:
            value=Path(path).stat();return [str(Path(path).resolve()),value.st_size,value.st_mtime_ns]
        except (OSError,TypeError):return None
    versions=[]
    for name in PACKAGES:
        try:
            dist=importlib.metadata.distribution(name);versions.append([name,dist.version,str(dist.locate_file('').resolve())])
        except importlib.metadata.PackageNotFoundError:versions.append([name,None])
    rscript=find_executable('Rscript','HAP_RSCRIPT','runtime/R/bin/Rscript.exe',root)
    value={'root':str(root),'system':platform.system(),'machine':platform.machine(),'python':stamp(sys.executable),
        'prefix':sys.prefix,'versions':versions,'Rscript':stamp(rscript),'selected_native_libraries':os.environ.get('HAP_NATIVE_LIBRARY_PATH',''),
        'policy':{name:_hash(root/name) for name in ('isolated_entry.py','platform_runtime.py','r_runtime.R','runtime_isolation.py','requirements_isolated.lock','runtime_r.lock.json')},
        'r_descriptions':[(p.parent.name,_hash(p)) for p in sorted(r_library(root).glob('*/DESCRIPTION'))]}
    return hashlib.sha256(json.dumps(value,sort_keys=True).encode('utf8')).hexdigest()

def _overall(rows):
    if any(row['status']=='FAIL' for row in rows):return 'FAIL'
    return 'PARTIAL' if any(row['status'] in ('UNAVAILABLE','PARTIAL') for row in rows) else 'PASS'

def _probe(root):
    rows=[]
    env=clean_environment(root)
    flags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0
    with tempfile.TemporaryDirectory(prefix='oryvia_isolation_') as name:
        temporary=Path(name)
        sentinel=temporary/'profile_was_loaded'
        (temporary/'sitecustomize.py').write_text('raise RuntimeError("Inherited sitecustomize loaded")\n')
        (temporary/'numpy.py').write_text('raise RuntimeError("Inherited numpy shadow loaded")\n')
        polluted=dict(os.environ)
        polluted.update(PYTHONPATH=str(temporary),PYTHONHOME=str(temporary),PYTHONSTARTUP=str(temporary/'sitecustomize.py'))
        code="import sys,site,json; from pathlib import Path; root=Path(sys.argv[1]); sys.path.insert(0,str(root/'vendor')) if sys.platform=='win32' else None; import numpy, scipy, pandas, openpyxl, matplotlib; print(json.dumps({'isolated':bool(sys.flags.isolated),'user_site_enabled':bool(site.ENABLE_USER_SITE),'numpy':numpy.__version__,'numpy_path':numpy.__file__,'scalar_check':float(numpy.sum([1,2,3])),'backend':matplotlib.get_backend()}))"
        try:
            run=run_bounded([sys.executable,'-I','-X','utf8','-c',code,str(root)],cwd=temporary,env=clean_environment(root,polluted),capture_output=True,text=True,encoding='utf8',errors='replace',timeout=45,creationflags=flags)
            detail=json.loads(run.stdout.strip().splitlines()[-1]) if not run.returncode else {}
            passed=not run.returncode and detail.get('isolated') and not detail.get('user_site_enabled') and detail.get('scalar_check')==6
            rows.append({'id':'python_pollution','status':'PASS' if passed else 'FAIL','detail':detail,'error':run.stderr[-2000:] if not passed else None})
        except Exception as exc: rows.append({'id':'python_pollution','status':'FAIL','error':str(exc)})
        rscript=find_executable('Rscript','HAP_RSCRIPT','runtime/R/bin/Rscript.exe',root)
        if rscript:
            profile=temporary/'profile.R'
            profile.write_text('writeLines("loaded", '+json.dumps(str(sentinel).replace('\\','/'))+'); stop("Inherited R profile loaded")\n')
            renv=r_environment(root)
            # The actual model command uses both --vanilla and the same private
            # library helper. Deliberately inject a profile to verify --vanilla.
            renv.update(R_PROFILE_USER=str(profile),R_ENVIRON_USER=str(profile))
            try:
                helper=json.dumps(str(root/'r_runtime.R').replace('\\','/'))
                folder=json.dumps(str(root).replace('\\','/'))
                code_r='source('+helper+'); oryvia_r_paths('+folder+'); for(p in .libPaths()) cat("ORYVIA_R_PATH\\t",p,"\\n",sep=""); cat("ORYVIA_R_HOME\\t",R.home(),"\\n",sep=""); info<-oryvia_r_report('+folder+'); for(p in names(info$packages)) cat("ORYVIA_R_PACKAGE\\t",p,"\\t",if(is.na(info$packages[[p]]))"MISSING" else info$packages[[p]],"\\n",sep=""); if(!is.na(info$packages$jsonlite)) cat("ORYVIA_R_JSON=",jsonlite::toJSON(info,auto_unbox=TRUE,null="null",na="null"),"\\n",sep="")'
                run=run_bounded([rscript,'--vanilla','-e',code_r],cwd=temporary,env=renv,capture_output=True,text=True,encoding='utf8',errors='replace',timeout=90,creationflags=flags)
                marker=next((s.split('=',1)[1] for s in run.stdout.splitlines() if s.startswith('ORYVIA_R_JSON=')),None)
                detail=json.loads(marker) if marker else {}
                paths=[s.split('\t',1)[1] for s in run.stdout.splitlines() if s.startswith('ORYVIA_R_PATH\t')]
                r_home=next((s.split('\t',1)[1] for s in run.stdout.splitlines() if s.startswith('ORYVIA_R_HOME\t')),None)
                loaded={s.split('\t')[1]:s.split('\t')[2] for s in run.stdout.splitlines() if s.startswith('ORYVIA_R_PACKAGE\t') and len(s.split('\t'))==3}
                if not detail:detail={'R_home':r_home,'library_paths':paths,'packages':loaded,'available':len(loaded)==4 and all(v!='MISSING' for v in loaded.values())}
                expected={str(r_library(root).resolve()).replace('\\','/').lower(),str(Path(r_home or '')/'library').replace('\\','/').lower()}
                private=bool(paths) and all(str(p).replace('\\','/').lower() in expected for p in paths)
                passed=run.returncode==0 and not sentinel.exists() and private
                rows.append({'id':'r_pollution','status':'PASS' if passed else 'FAIL',
                    'returncode':run.returncode,'detail':{'library_paths':paths,'R_home':r_home,'inherited_profile_loaded':sentinel.exists()},
                    'error':run.stderr[-2000:] if not passed else None})
                ready=run.returncode==0 and bool(detail.get('available'))
                rows.append({'id':'r_packages','status':'PASS' if ready else 'UNAVAILABLE','module_status':'READY' if ready else 'PARTIAL',
                    'returncode':run.returncode,'detail':detail,'error':run.stderr[-2000:] if not ready else None})
            except Exception as exc:
                rows.append({'id':'r_pollution','status':'FAIL','error':str(exc)})
                rows.append({'id':'r_packages','status':'UNAVAILABLE','reason':'R process could not complete its dependency check.'})
        else:
            for check in ('r_pollution','r_packages'):rows.append({'id':check,'status':'UNAVAILABLE','reason':'Native Rscript is not installed or selected.'})
    result={'schema':'ORYVIA_RUNTIME_ISOLATION_CHECK_V2','checked_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),
        'root':str(root),'system':platform.system(),'machine':platform.machine(),'python':sys.executable,
        'environment_fingerprint':environment_fingerprint(root),'checks':rows,'status':_overall(rows),
        'scope':'Interpreter and package isolation checks only; no research data or model ranking is changed.'}
    path=root/'logs/runtime_isolation_check.json';path.parent.mkdir(exist_ok=True)
    temporary=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp');temporary.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');temporary.replace(path)
    return result

def runtime_isolation_status(root=None, probe=False):
    """GET: inventory only. probe=True: optional bounded subprocess checks."""
    root=Path(root or HERE).resolve()
    mode='bundled' if _inside(sys.executable,root/'runtime/python') else 'private_venv' if _inside(sys.prefix,root/'.venv') else 'selected_external'
    packages=[]
    for name in PACKAGES:
        try:
            distribution=importlib.metadata.distribution(name);location=str(distribution.locate_file('').resolve())
            packages.append({'name':name,'version':distribution.version,'path':location,'application_local':_inside(location,root),'available':True})
        except importlib.metadata.PackageNotFoundError:packages.append({'name':name,'available':False})
    fingerprint=environment_fingerprint(root)
    launch_path=root/'runtime_environment.json';launch=_read(launch_path) or {}
    if launch.get('project')!=str(root) or (launch.get('platform') or {}).get('system')!=platform.system() or (launch.get('platform') or {}).get('machine')!=platform.machine():launch={}
    if launch.get('isolation_fingerprint') and launch['isolation_fingerprint']!=fingerprint:launch={}
    cached=_probe(root) if probe else _read(root/'logs/runtime_isolation_check.json')
    stale_check=None
    if cached and (cached.get('root')!=str(root) or cached.get('system')!=platform.system() or cached.get('machine')!=platform.machine() or cached.get('python')!=sys.executable or cached.get('environment_fingerprint')!=fingerprint):
        stale_check={'checked_at':cached.get('checked_at'),'reason':'Runtime, package set or isolation policy changed.'};cached=None
    rscript=find_executable('Rscript','HAP_RSCRIPT','runtime/R/bin/Rscript.exe',root)
    r_detail=next((r.get('detail',{}) for r in (cached or {}).get('checks',[]) if r['id']=='r_packages'),{})
    launch_r=launch.get('R') or {}
    if not rscript or launch_r.get('rscript')!=rscript:launch_r={}
    try:cache_time=datetime.datetime.fromisoformat((cached or {}).get('checked_at','')).timestamp()
    except (ValueError,TypeError):cache_time=0
    launch_time=launch_path.stat().st_mtime if launch else 0
    if launch_r and launch_time>cache_time:
        r_state=launch_r.get('runtime') or {'available':False,'modules':launch_r.get('modules',{}),'reason':launch_r.get('reason','R dependency check was unavailable.')}
    else:r_state=r_detail or launch_r.get('runtime',{})
    if not rscript:r_state={}
    tools=[]
    for name,key,relative in [('PLINK2','HAP_PLINK2','runtime/plink2/plink2.exe'),('Bowtie2','HAP_BOWTIE2_ALIGN_S','runtime/bowtie2/bowtie2-align-s.exe')]:
        path=find_executable('plink2' if name=='PLINK2' else ('bowtie2-align-s' if platform.system()=='Windows' else 'bowtie2'),key,relative,root)
        tools.append({'name':name,'path':path,'present':bool(path),'source':'application' if path and _inside(path,root) else 'selected_native' if path else 'unavailable','execution_checked':False})
    lock=_read(root/'runtime_r.lock.json') or {}
    sources=lock.get('packages',[])
    return {'schema':'ORYVIA_RUNTIME_ISOLATION_STATUS_V1','system':platform.system(),'architecture':platform.machine(),'root':str(root),
        'policy':'application_private_dependencies','os_sandbox':False,
        'python':{'mode':mode,'version':platform.python_version(),'path':sys.executable,'prefix':sys.prefix,'base_prefix':sys.base_prefix,
                  'isolated':bool(sys.flags.isolated),'user_site_enabled':bool(site.ENABLE_USER_SITE),
                  'entry_active':os.environ.get('ORYVIA_ISOLATED_ENTRY')=='1','packages':packages},
        'R':{'path':rscript,'present':bool(rscript),'interpreter_bundled':bool(rscript and _inside(rscript,root/'runtime')),
             'private_library':str(r_library(root)),'library_policy':'application_and_selected_R_base_only','last_capability':r_state},
        'tools':tools,'removed_environment_keys':sorted(set(os.environ.get('ORYVIA_REMOVED_ENV_KEYS','').split(','))-{''}),
        'locks':{'python':{'path':'requirements_isolated.lock','present':(root/'requirements_isolated.lock').is_file(),'sha256':_hash(root/'requirements_isolated.lock')},
                 'R':{'path':'runtime_r.lock.json','present':bool(lock),'sha256':_hash(root/'runtime_r.lock.json'),'packages':len(sources),
                      'cached_sources':sum((root/'runtime_sources/r'/x['filename']).is_file() for x in sources)}},
        'last_check':cached,'stale_check':stale_check,'environment_fingerprint':fingerprint,'setup':{'automatic_downloads':False,'python':'bash SETUP.sh --python','R':'bash SETUP.sh --r',
                                   'offline':'bash SETUP.sh --all --offline --wheelhouse /path/to/native/wheels'},
        'platform_scope':'Windows bundles interpreters. macOS/Linux use a selected native interpreter plus an application-private package environment; the operating-system kernel and drivers are shared.'}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--probe',action='store_true');args=parser.parse_args()
    result=runtime_isolation_status(probe=args.probe)
    print(json.dumps(result,ensure_ascii=False,indent=2))
    return 1 if (result.get('last_check') or {}).get('status')=='FAIL' else 0

def _oryvia_public_main():
    raise SystemExit(main())
