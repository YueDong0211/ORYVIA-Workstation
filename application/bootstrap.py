"""Launch ORYVIA from its application-local runtimes, without an installer."""
from __future__ import annotations
import argparse, ctypes, hashlib, json, os, platform, re, shutil, struct, subprocess, sys, threading, time, traceback, urllib.request, uuid, webbrowser
from pathlib import Path
from contextlib import contextmanager
from datetime import datetime,timezone
from platform_runtime import find_executable, r_environment, r_library, platform_info, clean_environment, run_bounded
import network_gate

ROOT=Path(__file__).resolve().parent
STATE=ROOT/'launcher_state.json'
CONNECTION=ROOT/'connection.json'
LOGS=ROOT/'logs'
HIDDEN=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0
SYSTEM_ROOT=Path(os.environ.get('SystemRoot','C:/Windows'))
POWERSHELL=SYSTEM_ROOT/'System32/WindowsPowerShell/v1.0/powershell.exe'
DIAGNOSTIC=LOGS/'startup_diagnostic.json'
STARTUP={'application':'ORYVIA','folder':str(ROOT),'launcher_python':sys.executable,
         'initial_working_directory':str(Path.cwd()),'status':'starting','phase':'preflight',
         'started_at':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'probes':[]}

def read_json(path):
    try:return json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError,ValueError):return None

def write_json(path,data):
    path=Path(path);tmp=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp')
    try:
        tmp.write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
        for attempt in range(10):
            try:tmp.replace(path);break
            except PermissionError:
                if attempt==9:raise
                time.sleep(.02)
    finally:tmp.unlink(missing_ok=True)

@contextmanager
def startup_lock():
    """Serialize double-clicks for this directory; OS releases locks after a crash."""
    handle=(ROOT/'.oryvia_launcher.lock').open('a+b')
    locked=False
    try:
        deadline=time.monotonic()+360;announced=False
        while not locked:
            handle.seek(0)
            try:
                if os.name=='nt':
                    import msvcrt
                    msvcrt.locking(handle.fileno(),msvcrt.LK_NBLCK,1)
                else:
                    import fcntl
                    fcntl.flock(handle.fileno(),fcntl.LOCK_EX|fcntl.LOCK_NB)
                locked=True
            except (BlockingIOError,PermissionError,OSError) as exc:
                if getattr(exc,'errno',None) not in (11,13,35,36) and getattr(exc,'winerror',None) not in (32,33):raise
                if not announced:print('Another start is finishing for this folder. Waiting for its result.',flush=True);announced=True
                if time.monotonic()>=deadline:raise RuntimeError('Another startup is still in progress for this folder. Check logs/startup_diagnostic.json.') from exc
                time.sleep(.2)
        yield
    finally:
        if locked:
            handle.seek(0)
            if os.name=='nt':
                import msvcrt
                msvcrt.locking(handle.fileno(),msvcrt.LK_UNLCK,1)
            else:
                import fcntl
                fcntl.flock(handle.fileno(),fcntl.LOCK_UN)
        handle.close()

def startup_phase(phase,**details):
    STARTUP.update(phase=phase,**details)
    LOGS.mkdir(exist_ok=True)
    write_json(DIAGNOSTIC,STARTUP)

def _now():
    return datetime.now(timezone.utc).isoformat(timespec='milliseconds')

def record_step(name,started_at,clock,**details):
    """One start step in the startup record: its start and end time (UTC) and its duration in seconds."""
    step={'name':name,'started_at':started_at,'ended_at':_now(),'seconds':round(time.perf_counter()-clock,3)}
    step.update(details)
    STARTUP.setdefault('steps',[]).append(step)
    try:startup_phase(STARTUP['phase'])
    except OSError:pass
    return step

def timed_step(name,function,*args,**kwargs):
    started_at,clock=_now(),time.perf_counter()
    failed=None
    try:return function(*args,**kwargs)
    except BaseException as exc:
        failed=type(exc).__name__
        raise
    finally:
        record_step(name,started_at,clock,**({'failed':failed} if failed else {}))

def preflight():
    """Check the actual folder; a read failure is not presumed to mean ZIP extraction."""
    required=['server.py','isolated_entry.py','ensure_r_dependencies.R','r_runtime.R','platform_runtime.pyd','mash_bridge.pyd','static/index.html']
    for name in required:
        path=ROOT/name
        try:
            with path.open('rb') as handle:handle.read(1)
        except OSError as exc:
            raise RuntimeError(f'Cannot read required file: {path}. {exc.strerror or exc}') from exc
    probe=ROOT/('.oryvia_write_probe_'+uuid.uuid4().hex)
    try:probe.write_text('ORYVIA',encoding='ascii')
    except OSError as exc:
        raise RuntimeError(f'This folder is not writable: {ROOT}. Move the complete folder to a writable location such as Documents. {exc}') from exc
    finally:
        if probe.exists():probe.unlink()
    startup_phase('preflight_complete')

def record_probe(name,exe,run=None,error=None):
    """Keep the dependency error that previously disappeared behind a generic message."""
    record={'name':name,'executable':str(exe),'returncode':getattr(run,'returncode',None),
            'stdout':getattr(run,'stdout','')[-16000:],'stderr':getattr(run,'stderr','')[-16000:]}
    if error:record['error']=str(error)
    STARTUP['probes'].append(record)
    try:startup_phase(STARTUP['phase'])
    except OSError:pass
    return record

def _darwin_argv(pid):
    """Read exact NUL-delimited argv; ps command text loses argument boundaries."""
    libc=ctypes.CDLL(None,use_errno=True)
    mib=(ctypes.c_int*3)(1,49,int(pid))  # CTL_KERN, KERN_PROCARGS2, pid
    size=ctypes.c_size_t()
    if libc.sysctl(mib,3,None,ctypes.byref(size),None,0)!=0:raise OSError(ctypes.get_errno(),'Cannot read process arguments')
    buffer=ctypes.create_string_buffer(size.value)
    if libc.sysctl(mib,3,buffer,ctypes.byref(size),None,0)!=0:raise OSError(ctypes.get_errno(),'Cannot read process arguments')
    return _parse_darwin_argv(buffer.raw[:size.value])

def _parse_darwin_argv(raw):
    if len(raw)<5:return []
    argc=struct.unpack_from('i',raw)[0]
    cursor=raw.find(b'\0',4)+1
    if argc<=0 or cursor<=4:return []
    while cursor<len(raw) and raw[cursor]==0:cursor+=1
    return [os.fsdecode(part) for part in raw[cursor:].split(b'\0')[:argc]]

def _darwin_created(pid):
    # PROC_PIDTBSDINFO ABI: fixed-width header/name/tail followed by the exact
    # creation timeval. This avoids ps lstart's one-second PID-reuse ambiguity.
    # https://github.com/apple-oss-distributions/xnu/blob/main/bsd/sys/proc_info.h
    class BSDInfo(ctypes.Structure):
        _fields_=[('header',ctypes.c_uint32*12),('names',ctypes.c_char*48),
                  ('tail',ctypes.c_uint32*6),('seconds',ctypes.c_uint64),('microseconds',ctypes.c_uint64)]
    lib=ctypes.CDLL('/usr/lib/libproc.dylib',use_errno=True)
    fn=lib.proc_pidinfo
    fn.argtypes=[ctypes.c_int,ctypes.c_int,ctypes.c_uint64,ctypes.c_void_p,ctypes.c_int];fn.restype=ctypes.c_int
    info=BSDInfo();size=ctypes.sizeof(info)
    if fn(int(pid),3,0,ctypes.byref(info),size)!=size or info.header[3]!=int(pid) or info.header[1]==5:return None
    return f'{info.seconds}.{info.microseconds:06d}' if info.seconds else None

def process_info(pid):
    """Return argv and creation identity. A missing/unknown identity is not stoppable."""
    try:pid=int(pid)
    except (TypeError,ValueError):return None
    if pid<=0:return None
    if platform.system()=='Windows':
        from windows_process_identity import process_identity
        return process_identity(pid)
    if platform.system()=='Darwin':
        try:
            created=_darwin_created(pid);argv=_darwin_argv(pid)
            if not created or not argv or created!=_darwin_created(pid):return None
            return {'pid':pid,'argv':argv,'created':created}
        except (OSError,ValueError,struct.error,subprocess.TimeoutExpired):return None
    folder=Path('/proc')/str(pid)
    try:
        argv=[v.decode(errors='replace') for v in (folder/'cmdline').read_bytes().split(b'\0') if v]
        stat=(folder/'stat').read_text();rest=stat[stat.rfind(')')+2:].split()
        if rest[0]=='Z':return None
        return {'pid':pid,'argv':argv,'created':rest[19]}
    except OSError:return None

def is_project_server(info, created=None, require_creation=False):
    if not info or (require_creation and (not created or not info.get('created'))):
        return False
    if created and created not in (info.get('created'), info.get('legacy_created')):
        return False
    argv = info.get('argv') or []
    if not argv or not re.fullmatch(r'pythonw?(?:\d+(?:\.\d+)*)?(?:\.exe)?', Path(argv[0]).name, re.I):
        return False
    if info.get('image') and not re.fullmatch(r'pythonw?(?:\d+(?:\.\d+)*)?(?:\.exe)?', Path(info['image']).name, re.I):
        return False
    index = 1
    while index < len(argv):
        if argv[index] in ('-I', '-B', '-u', '-Xutf8'):
            index += 1
        elif argv[index:index + 2] == ['-X', 'utf8']:
            index += 2
        else:
            break

    def is_path(value, expected):
        path = Path(value)
        return path.is_absolute() and os.path.normcase(str(path.resolve())) == os.path.normcase(str((ROOT/expected).resolve()))

    if index < len(argv) and is_path(argv[index], 'isolated_entry.py'):
        index += 1
    return index < len(argv) and is_path(argv[index], 'server.py')


def healthy(url,expected=None):
    if not isinstance(url,str) or not url.startswith('http://127.0.0.1:'):return False
    try:
        opener=network_gate.build_opener(urllib.request.ProxyHandler({}))
        with network_gate.open(opener,url+'/api/identity',purpose='local health check',timeout=3) as response:
            identity=json.loads(response.read())
        project_id=hashlib.sha256(os.path.normcase(str(ROOT)).encode('utf8')).hexdigest()
        if identity.get('application')!='ORYVIA' or identity.get('project_id')!=project_id:return False
        if expected:
            saved=expected.get('identity') or {}
            if identity.get('pid')!=expected.get('pid'):return False
            if not saved.get('instance_id') or identity.get('instance_id')!=saved['instance_id']:return False
        return True
    except Exception:return False

PYTHON_PROBE_CODE = "import sys,json,platform,site; from pathlib import Path; p=Path(sys.argv[1]); sys.path.insert(0,str(p/'vendor')) if sys.platform=='win32' and sys.version_info[:2]==(3,12) and (p/'vendor').is_dir() else None; import numpy,scipy,pandas,openpyxl; assert sys.version_info>=(3,11), 'Python 3.11 or newer is required'; print(json.dumps({'python':sys.version,'executable':sys.executable,'prefix':sys.prefix,'base_prefix':sys.base_prefix,'isolated':bool(sys.flags.isolated),'user_site_enabled':bool(site.ENABLE_USER_SITE),'platform':platform.system(),'architecture':platform.machine(),'numpy':numpy.__version__,'scipy':scipy.__version__,'pandas':pandas.__version__,'openpyxl':openpyxl.__version__,'package_paths':{m.__name__:str(Path(m.__file__).resolve()) for m in (numpy,scipy,pandas,openpyxl)}}))"

def python_probe(exe):
    try:
        run=run_bounded([str(exe),'-I','-X','utf8','-c',PYTHON_PROBE_CODE,str(ROOT)],capture_output=True,text=True,encoding='utf8',errors='replace',timeout=45,creationflags=HIDDEN,cwd=ROOT,env=clean_environment(ROOT))
        record_probe('python_dependencies',exe,run)
        return json.loads(run.stdout.strip().splitlines()[-1]) if run.returncode==0 else None
    except (OSError,ValueError,IndexError,subprocess.TimeoutExpired) as exc:
        record_probe('python_dependencies',exe,error=exc);return None

PYTHON_STAMP=LOGS/'python_dependencies_ok.json'

def app_version():
    """The release version from CITATION.cff (the same single identity the engine reports)."""
    try:
        values=re.findall(r'^version:[ \t]*(.*?)[ \t]*$',(ROOT/'CITATION.cff').read_text(encoding='utf8'),re.M)
    except OSError:return None
    return values[0].strip().strip('"\'') if len(values)==1 else None

def runtime_manifest_sha256():
    """Hash of the bundled runtime's manifest: the dependency record of the runtime the stamp was written for."""
    path=ROOT/'runtime'/'RUNTIME_PROVENANCE.json'
    try:return hashlib.sha256(path.read_bytes()).hexdigest()
    except OSError:return None

def _python_key(exe):
    """What a stamp is bound to: the interpreter file, the runtime manifest hash and the app version (no subprocess).
    Any change of these makes the stamp stale; a stale stamp is ignored and the probe runs again."""
    stat=Path(exe).stat()
    return {'python':str(Path(exe).resolve()),'size':stat.st_size,'mtime_ns':stat.st_mtime_ns,
            'manifest_sha256':runtime_manifest_sha256(),'app_version':app_version()}

def forget_python_stamp():
    """Install and update remove the stamp: the next start probes the dependencies again."""
    PYTHON_STAMP.unlink(missing_ok=True)

def stamped_python_info(exe):
    """The dependency report of an earlier successful probe, when the interpreter and packages are unchanged.
    A changed interpreter or package set (or no record) returns None, and the probe runs."""
    stamp=read_json(PYTHON_STAMP)
    try:key=_python_key(exe)
    except (OSError,ImportError):return None
    if stamp and stamp.get('key')==key and isinstance(stamp.get('info'),dict):
        print('Python dependency record unchanged; the probe is skipped.',flush=True)
        return dict(stamp['info'])
    return None

def remember_python_info(exe,info):
    try:write_json(PYTHON_STAMP,{'key':_python_key(exe),'info':info,'written_at':_now()})
    except (OSError,ImportError):pass

def prepare_python():
    if platform.system()=='Windows':
        portable=ROOT/'runtime/python/python.exe'
        if not portable.is_file():
            raise RuntimeError('The bundled Python runtime is missing. Extract the complete ORYVIA ZIP into a writable folder, then run START.cmd.')
        info=stamped_python_info(portable)
        if info is None:
            info=python_probe(portable)
            if info:remember_python_info(portable,info)
        if not info:
            last=STARTUP['probes'][-1] if STARTUP['probes'] else {}
            reason=(last.get('stderr') or last.get('error') or 'No dependency report was returned.').strip().splitlines()[-1]
            raise RuntimeError(f'Bundled Python could not load its dependencies: {reason}. Exact import details: {DIAGNOSTIC}')
        info['application_local']=True
        print('ORYVIA bundled Python is ready.',flush=True)
        return str(portable),info
    venv_python=ROOT/'.venv/bin/python'
    selected=find_executable('python3','HAP_PYTHON',root=ROOT) if os.environ.get('HAP_PYTHON') else None
    candidates=[Path(selected)] if selected else []
    if not os.environ.get('HAP_PYTHON'):candidates=[venv_python]
    for candidate in candidates:
        if candidate.is_file():
            if candidate==venv_python:
                config=ROOT/'.venv/pyvenv.cfg'
                if not config.is_file() or 'include-system-site-packages = true' in config.read_text(encoding='utf8').lower():
                    raise RuntimeError('The project .venv must exclude system site packages. Prepare a private environment with SETUP.sh --python.')
            info=python_probe(candidate)
            if info:
                if candidate==venv_python and any(not Path(p).resolve().is_relative_to((ROOT/'.venv').resolve()) for p in info.get('package_paths',{}).values()):
                    raise RuntimeError('A Python dependency resolved outside the project .venv. Prepare a private environment with SETUP.sh --python.')
                info['application_local']=candidate==venv_python
                info['selection']='explicit_HAP_PYTHON' if os.environ.get('HAP_PYTHON') else 'application_venv'
                print('Python dependencies ready: '+str(candidate),flush=True)
                return str(candidate),info
    raise RuntimeError('The application-private Python environment is unavailable. START does not install packages. Run bash SETUP.sh --python once, or explicitly select a prepared interpreter with HAP_PYTHON. Exact import errors: '+str(DIAGNOSTIC))

def configure_r():
    """The R environment and the interpreter choice. No R process starts here: the engine inherits this environment,
    so this runs before the engine starts, and the capability probe runs later (finish_r_probe)."""
    windows=platform.system()=='Windows'
    if windows:
        portable=ROOT/'runtime/R/bin/Rscript.exe'
        # R is optional. Respect an explicit interpreter and do not treat a
        # Python-only installation as a damaged legacy all-in-one bundle.
        if portable.is_file() and not os.environ.get('HAP_RSCRIPT'):
            os.environ['HAP_RSCRIPT']=str(portable)
            os.environ['R_HOME']=str(ROOT/'runtime/R')
        os.environ['R_LIBS_USER']=str(ROOT/'r_library')
        os.environ['R_LIBS_SITE']=str(ROOT/'r_library')
        os.environ['R_LIBS']=str(ROOT/'r_library')
        # Unix locale names inherited from developer tools are invalid on
        # Windows. R >= 4.2 uses its Windows UCRT UTF-8 locale by default.
        for key in ('LC_ALL','LC_COLLATE','LC_CTYPE','LC_MONETARY','LC_NUMERIC','LC_TIME','LANG','LANGUAGE'):
            os.environ.pop(key,None)
    rscript=find_executable('Rscript','HAP_RSCRIPT','runtime/R/bin/Rscript.exe',ROOT)
    return rscript

def prepare_r(python,timeout=180):
    """configure_r plus the capability probe (a bounded Rscript run). The launcher runs the probe after the engine is ready."""
    rscript=configure_r()
    log_path=LOGS/'r_dependency_setup.log'
    def unavailable(reason,info=None):
        value={'available':False,'rscript':rscript,'reason':reason,'application_local':False,
               'modules':{'mashr':{'available':False,'reason':reason},'farmcpu':{'available':False,'reason':reason}},
               'runtime':info or {},'log':str(log_path),'platform':platform_info()}
        print('Optional R modules unavailable: '+reason,flush=True)
        print('The workstation will start. Native mashr and FarmCPU require native R packages; no model is substituted.',flush=True)
        return value
    if not rscript:
        return unavailable('Native Rscript was not found; check HAP_RSCRIPT or PATH.')
    os.environ['HAP_RSCRIPT']=rscript
    bundled_r=bool(rscript and Path(rscript).resolve().is_relative_to((ROOT/'runtime/R').resolve()))
    print('Checking '+('bundled' if bundled_r else 'selected native')+' R module availability.',flush=True)
    LOGS.mkdir(exist_ok=True)
    try:
        run=run_bounded([rscript,'--vanilla',str(ROOT/'ensure_r_dependencies.R'),str(ROOT)],capture_output=True,text=True,encoding='utf8',errors='replace',creationflags=HIDDEN,cwd=ROOT,timeout=timeout,env=r_environment(ROOT))
        record_probe('r_dependencies',rscript,run)
        with log_path.open('a',encoding='utf8') as log:log.write(run.stdout+'\n'+run.stderr+'\n')
    except (OSError,subprocess.TimeoutExpired) as exc:
        record_probe('r_dependencies',rscript,error=exc)
        value=unavailable(str(exc) or 'R did not answer')
        if isinstance(exc,subprocess.TimeoutExpired):value['status']='unavailable: timed out'
        return value
    packages={};info={}
    for line in run.stdout.splitlines():
        fields=line.split('\t')
        if len(fields)==3 and fields[0]=='ORYVIA_R_PACKAGE':packages[fields[1]]=None if fields[2]=='MISSING' else fields[2]
        if len(fields)==3 and fields[0]=='ORYVIA_R_INFO':info[fields[1]]=fields[2]
        if line.startswith('ORYVIA_R_JSON='):
            try:info.update(json.loads(line.split('=',1)[1]))
            except ValueError:pass
    if not packages:return unavailable((run.stderr.strip() or 'Native R returned no capability report.')[-2000:],info)
    info['packages']=packages;modules={}
    for name,needed in {'mashr':['mashr','jsonlite'],'farmcpu':['rMVP','bigmemory','jsonlite']}.items():
        missing=[p for p in needed if not packages.get(p)]
        modules[name]={'available':not missing,'missing_packages':missing,'reason':'Missing native R packages: '+', '.join(missing) if missing else ''}
    value={'available':all(v['available'] for v in modules.values()),'application_local':bundled_r,'rscript':rscript,'runtime':info,'modules':modules,'log':str(log_path),'platform':platform_info()}
    disabled=[name for name,item in modules.items() if not item['available']]
    if disabled:print('Optional modules currently unavailable: '+', '.join(disabled)+'. Other analyses remain available.',flush=True)
    return value

def pending_r_value(rscript):
    """The R entry until the background probe finishes: the page shows it as 'checking', not as missing."""
    reason='Checking R modules in the background. The workstation is already running.'
    return {'available':None,'status':'checking','reason':reason,'rscript':rscript,'application_local':False,
            'modules':{'mashr':{'available':None,'reason':reason},'farmcpu':{'available':None,'reason':reason}},
            'log':str(LOGS/'r_dependency_setup.log'),'platform':platform_info()}

def finish_r_probe(timeout=60):
    """Hidden mode (--r-probe), run as its own process after the engine is ready: the R capability probe, whose result
    replaces the 'checking' entry in runtime_environment.json. The probe's own timing goes to logs/r_probe_record.json."""
    started_at,clock=_now(),time.perf_counter()
    try:value=prepare_r(None,timeout=timeout)
    except Exception as exc:
        value={'available':False,'reason':str(exc)[-2000:],'modules':{}}
    value.setdefault('status','ready' if value.get('available') else 'unavailable')
    current=read_json(ROOT/'runtime_environment.json') or {}
    current['R']=value
    write_json(ROOT/'runtime_environment.json',current)
    LOGS.mkdir(exist_ok=True)
    write_json(LOGS/'r_probe_record.json',{'name':'r_probe_background','started_at':started_at,'ended_at':_now(),
                                           'seconds':round(time.perf_counter()-clock,3),'status':value.get('status')})
    return 0

R_PROBE_SECONDS=60

def probe_r_in_engine(timeout=R_PROBE_SECONDS):
    """Run the R capability probe in a thread of the engine process, after the engine is listening. The thread is a
    daemon: it ends with the engine. The probe itself is limited to timeout seconds (a timeout is recorded as
    'unavailable: timed out'), and the engine does not wait for it."""
    thread=threading.Thread(target=finish_r_probe,kwargs={'timeout':timeout},name='r-probe',daemon=True)
    thread.start()
    return thread

def start_owned_server(python, port, log):
    command = [python, '-I', '-X', 'utf8', str(ROOT/'isolated_entry.py'), str(ROOT/'server.py'), '--port', str(port)]
    options = dict(cwd=ROOT, env=clean_environment(ROOT))
    if os.name == 'nt':
        from platform_runtime import start_windows_job
        return start_windows_job(command, log=log, **options)
    return subprocess.Popen(command, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
                            start_new_session=True, **options)


def release_server(child):
    if os.name == 'nt':
        from windows_process_identity import release_started_job
        release_started_job(child)


def rollback_server(child, connection, previous_connection, previous_state):
    # The original process/job handle still owns the child and any Windows venv redirector descendants.
    # Take the identity snapshot before termination and never replace another launcher's record.
    current = read_json(CONNECTION)
    owned = connection or (current if current and current.get('pid') == child.pid else None)
    if os.name == 'nt':
        child.end_tree()
    elif child.poll() is None:
        child.terminate()
    try:
        child.wait(timeout=10)
    except subprocess.TimeoutExpired:
        child.kill()
        child.wait(timeout=10)
    try:
        if owned:
            instance = (owned.get('identity') or {}).get('instance_id')
            for path, prior in ((CONNECTION, previous_connection), (STATE, previous_state)):
                now = read_json(path)
                if (instance and now and now.get('pid') == owned.get('pid') and
                        (now.get('identity') or {}).get('instance_id') == instance):
                    if prior:
                        write_json(path, prior)
                    else:
                        path.unlink(missing_ok=True)
    finally:
        if os.name == 'nt':
            child.close()


def launch(args):
    timed_step('preflight',preflight)
    previous_state=read_json(STATE)
    if previous_state and is_project_server(process_info(previous_state.get('pid')),previous_state.get('process_created'),require_creation=True) and healthy(previous_state.get('url'),previous_state):
        print('WORKSTATION_ALREADY_RUNNING='+previous_state['url'],flush=True)
        startup_phase('ready',status='ready',url=previous_state['url'],reused_instance=True)
        return None,previous_state['url']
    if previous_state:
        startup_phase('checking_python',ignored_saved_state=True,saved_folder=previous_state.get('server_script'),
                      saved_state_action='Not reused because project/process/instance verification did not pass. No process was stopped.')
    else:startup_phase('checking_python')
    python,python_info=timed_step('python_check',prepare_python)
    startup_phase('checking_r')
    rscript=timed_step('r_environment',configure_r)
    r_info=pending_r_value(rscript)
    LOGS.mkdir(exist_ok=True)
    from runtime_isolation import environment_fingerprint
    write_json(ROOT/'runtime_environment.json',{'python':python_info,'R':r_info,'project':str(ROOT),'platform':platform_info(),'isolation_fingerprint':environment_fingerprint(ROOT)})
    previous_connection=read_json(CONNECTION)
    log_path=LOGS/'server.log'
    spawned_at,spawn_clock=_now(),time.perf_counter()
    with log_path.open('ab',buffering=0) as log:
        child=start_owned_server(python,args.port,log)
    connection=None
    try:
        startup_phase('waiting_for_server',child_pid=child.pid,server_log=str(log_path))
        deadline=time.monotonic()+90;connection=None
        while time.monotonic()<deadline:
            if child.poll() is not None:raise RuntimeError('The workstation stopped during startup. See logs/server.log.')
            candidate=read_json(CONNECTION)
            if candidate and candidate.get('pid')==child.pid and healthy(candidate.get('url'),candidate):
                connection=candidate;break
            time.sleep(.2)
        if connection:record_step('engine_ready',spawned_at,spawn_clock,pid=child.pid)
        if not connection:
            raise RuntimeError('Startup did not become ready within 90 seconds. See logs/server.log.')
        info=process_info(child.pid)
        if not is_project_server(info) or not info.get('created'):
            raise RuntimeError('Could not verify the project server process identity.')
        state={'pid':child.pid,'process_created':info.get('created'),'server_script':str(ROOT/'server.py'),'url':connection['url'],'identity':connection['identity'],'python':python,'log':str(log_path),'previous_connection':previous_connection,'started_at':connection.get('started_at')}
        write_json(STATE,state)
        release_server(child)
    except BaseException:
        rollback_server(child,connection,previous_connection,previous_state)
        raise
    startup_phase('ready',status='ready',url=connection['url'],reused_instance=False)
    print('ORYVIA_STUDIO_URL='+connection['url'],flush=True)
    print('HAP_WORKSTATION_URL='+connection['url'],flush=True)
    print('Server log: '+str(log_path),flush=True)
    print('Stop this project with STOP.cmd on Windows or bash STOP.sh on macOS/Linux.',flush=True)
    return child,connection['url']

def open_browser(url):
    """A browser preference must not turn a healthy server into a failed start."""
    try:
        opened = bool(webbrowser.open(url))
    except Exception as error:
        print('Could not open the default browser: ' + str(error), file=sys.stderr, flush=True)
        opened = False
    if not opened:
        print('Open this address in a browser: ' + url, flush=True)
    return opened

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--no-browser',action='store_true')
    parser.add_argument('--foreground',action='store_true')
    parser.add_argument('--r-probe',action='store_true',help=argparse.SUPPRESS)
    args=parser.parse_args()
    if args.r_probe:return finish_r_probe()
    if not 0<=args.port<=65535:raise ValueError('Port must be 0 through 65535')
    with startup_lock():child,url=launch(args)
    if not args.no_browser:open_browser(url)
    if child is not None:
        try:
            if args.foreground:
                try:return child.wait()
                except KeyboardInterrupt:
                    from stop import stop_workstation
                    stop_workstation();return 0
        finally:
            if os.name=='nt':child.close()
    return 0

if __name__=='__main__':
    try:raise SystemExit(main())
    except Exception as exc:
        STARTUP.update(status='failed',error=str(exc),traceback=traceback.format_exc())
        try:startup_phase(STARTUP['phase'])
        except OSError:pass
        print('STARTUP_ERROR: '+str(exc),file=sys.stderr,flush=True)
        print('Application folder: '+str(ROOT),file=sys.stderr,flush=True)
        if DIAGNOSTIC.is_file():print('Diagnostic report: '+str(DIAGNOSTIC),file=sys.stderr,flush=True)
        raise SystemExit(1)
