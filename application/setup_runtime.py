"""Prepare and inspect project-local dependencies; startup never installs packages."""
from __future__ import annotations
import argparse
import contextlib
import datetime
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import subprocess
import sys
import tarfile
import threading
import zipfile
import urllib.request
from urllib.parse import urlsplit
import uuid
import network_gate
from platform_runtime import clean_environment, find_executable, kill_tree, r_environment, run_bounded

HERE = Path(__file__).resolve().parent
IMPORTS = {'numpy': 'numpy', 'scipy': 'scipy', 'pandas': 'pandas', 'openpyxl': 'openpyxl',
           'xlrd': 'xlrd', 'matplotlib': 'matplotlib', 'pillow': 'PIL', 'fonttools': 'fontTools',
           'kiwisolver': 'kiwisolver', 'contourpy': 'contourpy', 'pymupdf': 'pymupdf'}

class SetupError(RuntimeError):
    def __init__(self, code, message, action=''):
        super().__init__(message)
        self.code, self.action = code, action

def action(repair=False):
    return ('Run SETUP.cmd' + (' -Repair' if repair else '')) if os.name == 'nt' else ('Run bash SETUP.sh --python' + (' --repair' if repair else ''))

def setup_environment():
    env = clean_environment(HERE)
    for key in list(env):
        if key.upper().startswith('PIP_') or key.upper() == 'VIRTUAL_ENV':
            env.pop(key)
    env.update(PIP_CONFIG_FILE=os.devnull, PIP_DISABLE_PIP_VERSION_CHECK='1', PIP_NO_INPUT='1')
    return env

def write_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_name(path.name + '.' + uuid.uuid4().hex + '.tmp')
    temp.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding='utf8')
    temp.replace(path)

INSTALL_TIMEOUT_SECONDS = 4 * 60 * 60   # the whole dependency installation; a stalled installer is ended with its process tree


def run(command, log, env):
    log.parent.mkdir(parents=True, exist_ok=True)
    with log.open('a', encoding='utf8') as stream:
        stream.write('\nCOMMAND: ' + json.dumps([str(x) for x in command]) + '\n')
        stream.flush()
        process = subprocess.Popen([str(x) for x in command], cwd=HERE, env=env, stdin=subprocess.DEVNULL,
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, encoding='utf8', errors='replace',
            creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        stopped = []

        def stop():
            stopped.append(True)
            kill_tree(process.pid)

        watchdog = threading.Timer(INSTALL_TIMEOUT_SECONDS, stop)
        watchdog.start()
        try:
            with process.stdout as stdout:
                for line in stdout:
                    print(line, end='', flush=True)
                    stream.write(line)
            code = process.wait()
        finally:
            watchdog.cancel()
        if stopped:
            raise SetupError('INSTALL_COMMAND_FAILED', 'Dependency preparation stopped after ' + str(INSTALL_TIMEOUT_SECONDS // 3600)
                             + ' hours without finishing. Details: ' + str(log), 'Check the log, then run the setup again.')
        if code:
            raise SetupError('INSTALL_COMMAND_FAILED', 'Dependency preparation failed. Details: ' + str(log),
                             'Check the log. For an offline installation, provide compatible wheels with --offline --wheelhouse.')

def locked_python():
    result = {}
    for line in (HERE / 'requirements_isolated.lock').read_text(encoding='utf8').splitlines():
        match = re.match(r'^([A-Za-z0-9_.-]+)==([^\s;\\]+)', line)
        if match:
            result[match[1].lower().replace('_', '-')] = match[2]
    if not result:
        raise SetupError('PACKAGE_LOCK_INVALID', 'The Python package lock is missing or empty.', 'Restore the complete application package.')
    return result


def dependency_list():
    """Read declared profiles without probing, installing, or using the network."""
    core = json.loads((HERE / 'runtime_r.lock.json').read_text(encoding='utf8'))
    advanced = json.loads((HERE / 'runtime_bayesian.lock.json').read_text(encoding='utf8'))
    return {'schema': 'ORYVIA_DEPENDENCY_PROFILES_V1', 'default_profile': 'python',
            'automatic_installation_at_startup': False, 'language_models': [],
            'default_windows_bundle': {'python': '3.12.10', 'R': core['reference_R'],
                'core_R_packages': {row['package']: row.get('reference_windows_version', row['version']) for row in core['packages']},
                'scope': 'Internal validation package; includes source files.'},
            'unix_policy': 'Native Python and R for the target OS/architecture, configured explicitly; no Windows runtime is bundled.',
            'profiles': {
                'python': {'required': True, 'interpreter': 'Python >=3.12',
                           'lock': 'requirements_isolated.lock', 'packages': locked_python(),
                           'location_windows': 'runtime/python + vendor, or .venv for source installations',
                           'location_unix': '.venv', 'windows': 'SETUP.cmd', 'unix': 'bash SETUP.sh --python'},
                'r': {'required': False, 'purpose': 'Native mashr/ashr and FarmCPU/rMVP',
                      'interpreter': 'Bundled Windows R or user-selected native R via HAP_RSCRIPT; native R required on Unix',
                      'lock': 'runtime_r.lock.json',
                      'packages': {row['package']: row['version'] for row in core['packages']},
                      'private_libraries': {'Windows': 'r_library', 'Darwin': 'r_library_macos', 'Linux': 'r_library_linux'},
                      'windows': 'SETUP.cmd -R', 'unix': 'bash SETUP.sh --r'},
                'bayesian': {'required': False, 'purpose': 'SuSiE, BCF, MCMCglmm, horseshoe and GHS',
                             'lock': 'runtime_bayesian.lock.json', 'targets': advanced['targets'],
                             'packages': {row['package']: row['version'] for row in advanced['packages']},
                             'windows': 'SETUP.cmd -Bayesian', 'unix': 'bash SETUP.sh --bayesian'},
                'cause': {'required': False, 'purpose': 'Native CAUSE summary-data causal analysis',
                          'targets': {'cause': '1.2.0.0335', 'loo': '2.4.1'},
                          'windows': 'SETUP.cmd -Cause', 'unix': 'bash SETUP.sh --cause'},
                'plink2': {'required': False, 'purpose': 'PLINK BED/PGEN genotype conversion',
                           'selection': 'HAP_PLINK2', 'installation': 'User-supplied matching native binary'},
                'bowtie2': {'required': False, 'purpose': 'Read alignment',
                            'selection': 'HAP_BOWTIE2_ALIGN_S / HAP_BOWTIE2_BUILD_S',
                            'installation': 'User-supplied matching native binaries'}},
            'system_toolchains': {
                'Windows': 'R source compilation needs Rtools matching the selected R version.',
                'Darwin': 'R source compilation may require Xcode Command Line Tools and a compatible Fortran compiler.',
                'Linux': 'R source compilation may require C/C++/Fortran compilers and GSL/BLAS/LAPACK development libraries.'},
            'r_package_policy': 'Installation writes only the application-private R library. System and user R libraries are not installation targets.'}

def linked(path):
    return path.is_symlink() or (hasattr(path, 'is_junction') and path.is_junction())

def target_info():
    bundled = HERE / 'runtime/python/python.exe'
    # A damaged portable package remains a portable package. Do not silently
    # create a source .venv merely because its bundled executable was lost.
    if os.name == 'nt' and (bundled.parent.exists() or (HERE / 'vendor').is_dir()):
        return 'bundled', HERE / 'runtime/python', bundled
    target = HERE / '.venv'
    return 'venv', target, target / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')

def selected_rscript():
    # Python packaging and R selection are independent. HAP_RSCRIPT remains
    # authoritative, including when it is invalid; never silently substitute R.
    return find_executable('Rscript', 'HAP_RSCRIPT', 'runtime/R/bin/Rscript.exe', HERE)

def venv_issues(target):
    if linked(target):
        return ['Project .venv is a link or junction; automatic changes are disabled.']
    if not target.exists():
        return ['Project .venv is missing.']
    cfg = target / 'pyvenv.cfg'
    if not cfg.is_file():
        return ['pyvenv.cfg is missing.']
    entries = dict((key.strip().lower(), val.strip()) for line in cfg.read_text(encoding='utf8').splitlines()
                   if '=' in line for key, val in [line.split('=', 1)])
    issues = []
    if entries.get('include-system-site-packages', '').lower() != 'false':
        issues.append('Project .venv does not explicitly isolate system packages.')
    stamp = target / 'oryvia_environment.json'
    if stamp.exists():
        try:
            saved = json.loads(stamp.read_text(encoding='utf8'))
            if Path(saved['root']).resolve() != HERE.resolve(): issues.append('Project .venv was moved to a different application folder.')
            if saved['system'] != platform.system() or saved['architecture'] != platform.machine():
                issues.append('Project .venv was created for a different operating system or architecture.')
        except (OSError, ValueError, KeyError, TypeError): issues.append('Project environment receipt is unreadable.')
    elif ' -m venv ' in entries.get('command', ''):
        # CPython records the original destination; do not split paths containing spaces.
        command = entries['command'].rstrip('"\' ')
        if not os.path.normcase(command).endswith(os.path.normcase(str(target.resolve()))):
            issues.append('The recorded .venv destination differs from this application folder.')
    return issues

PROBE = r'''
import importlib, importlib.metadata, json, os, platform, site, sys
from pathlib import Path
root, mode = Path(sys.argv[1]), sys.argv[2]
expected, imports = json.loads(sys.argv[3]), json.loads(sys.argv[4])
allowed = [root / '.venv'] if mode == 'venv' else [root / 'vendor', root / 'runtime/python']
if mode == 'bundled': sys.path.insert(0, str(root / 'vendor'))
def local(path):
    p = Path(path).resolve()
    return any(p.is_relative_to(base.resolve()) for base in allowed)
rows = []
for name, version in expected.items():
    row = {'name': name, 'expected': version, 'ready': False}
    try:
        dist = importlib.metadata.distribution(name)
        row['version'] = dist.version
        if dist.version != version: raise RuntimeError('Installed version differs from the lock')
        if not local(dist.locate_file('')): raise RuntimeError('Package metadata is outside the private environment')
        if name in imports:
            module = importlib.import_module(imports[name])
            if not local(module.__file__): raise RuntimeError('Imported package is outside the private environment')
        row['ready'] = True
    except Exception as exc: row['error'] = type(exc).__name__ + ': ' + str(exc)
    rows.append(row)
interpreter_ready = sys.version_info >= (3,12) and bool(sys.flags.isolated) and not site.ENABLE_USER_SITE and local(sys.prefix)
print('ORYVIA_ENV_JSON=' + json.dumps({'python': platform.python_version(), 'architecture': platform.machine(),
 'system': platform.system(), 'interpreter_ready': interpreter_ready,
 'packages': rows, 'ready': interpreter_ready and all(row['ready'] for row in rows)}))
'''

def python_status():
    mode, target, python = target_info()
    issues = venv_issues(target) if mode == 'venv' else []
    result = {'mode': mode, 'executable': str(python), 'ready': False, 'status': 'UNAVAILABLE',
              'issues': issues, 'action': action(True)}
    if mode == 'bundled': result['action'] = 'Restore the complete Windows package with its matching runtime and vendor folders; keep your analysis files.'
    if not python.is_file():
        result['issues'].append('The private Python executable is missing.'); return result
    if issues: return result
    try:
        process = run_bounded([str(python), '-I', '-B', '-X', 'utf8', '-c', PROBE, str(HERE), mode,
                                  json.dumps(locked_python()), json.dumps(IMPORTS)], cwd=HERE, env=setup_environment(),
                                 capture_output=True, text=True, encoding='utf8', errors='replace', timeout=90,
                                 creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        marker = next((line[len('ORYVIA_ENV_JSON='):] for line in process.stdout.splitlines() if line.startswith('ORYVIA_ENV_JSON=')), None)
        if process.returncode or marker is None:
            result['issues'].append('Private Python could not start or probe dependencies: ' + process.stderr[-1500:])
        else:
            result.update(json.loads(marker))
            if not result['interpreter_ready']: result['issues'].append('Python version, isolation, or private prefix does not match the application requirements.')
    except (OSError, subprocess.SubprocessError, ValueError, SetupError) as exc:
        result['issues'].append(str(exc))
    result['status'] = 'READY' if result['ready'] else 'FAILED'
    return result

def inspect_environment():
    python = python_status()
    optional = {'status': 'UNAVAILABLE', 'required': False, 'reason': 'Native R is not installed; Python analyses remain available.'}
    rscript = selected_rscript()
    if not rscript:
        optional.update(reason='R is optional and is not included in the default installation.',
                        action='Install native R, select HAP_RSCRIPT, then explicitly run SETUP -R (Windows) or SETUP.sh --r (macOS/Linux).')
    if rscript:
        try:
            # r_runtime inspects namespaces without writing or installing any packages.
            code = '''a<-commandArgs(TRUE);source(file.path(a[1],"r_runtime.R"));x<-oryvia_r_report(a[1]);
for(p in c("mashr","jsonlite","rMVP","bigmemory")) {
 ok<-!p %in% x$missing;v<-as.character(x$packages[[p]]);
 err<-if(ok) "" else gsub("[\\t\\r\\n]"," ",x$errors[[p]]);
 cat(paste(c("ORYVIA_R_PACKAGE",p,if(ok) "READY" else "UNAVAILABLE",v,err),collapse="\\t"),"\\n",sep="")
}'''
            # Windows Rscript forwards a multiline -e expression incorrectly;
            # one expression preserves the following path argument verbatim.
            code = ' '.join(code.splitlines())
            checked = run_bounded([str(rscript), '--vanilla', '-e', code, str(HERE)], cwd=HERE, env=r_environment(HERE),
                                     capture_output=True, text=True, encoding='utf8', errors='replace', timeout=60,
                                     creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            expected = {row['package']: row['version'] for row in json.loads((HERE / 'runtime_r.lock.json').read_text(encoding='utf8'))['packages']}
            packages = {}
            for line in checked.stdout.splitlines():
                parts = line.split('\t', 4)
                if len(parts) == 5 and parts[0] == 'ORYVIA_R_PACKAGE':
                    _, name, state, version, error = parts
                    packages[name] = {'version': version, 'expected': expected.get(name), 'ready': state == 'READY' and version == expected.get(name), 'error': error}
                    if state == 'READY' and version != expected.get(name): packages[name]['error'] = 'Installed version differs from the package lock.'
            ready = checked.returncode == 0 and len(packages) == 4 and all(row['ready'] for row in packages.values())
            optional = {'status': 'READY' if ready else 'UNAVAILABLE', 'required': False,
                        'packages': packages,
                        'modules': {name: all(packages.get(p, {}).get('ready', False) for p in needs) for name, needs in
                                    {'mash': ['mashr', 'jsonlite'], 'FarmCPU': ['rMVP', 'bigmemory', 'jsonlite']}.items()},
                        'reason': 'Private R packages loaded and match the lock.' if ready else 'Optional R packages are missing, incompatible, or differ from the lock.',
                        'action': ('Restore the complete Windows package with its matching R runtime and private R library.' if python.get('mode') == 'bundled'
                                   else 'Run SETUP.cmd -R' if os.name == 'nt' else 'Run bash SETUP.sh --r')}
            if not packages: optional['reason'] += ' ' + checked.stderr[-1000:]
        except (OSError, subprocess.SubprocessError, ValueError, KeyError) as exc:
            optional['reason'] = 'Optional R check could not finish: ' + str(exc)
    return {'status': 'PASS' if python['ready'] else 'FAIL', 'system': platform.system(),
            'architecture': platform.machine(), 'python': python, 'optional_r': optional}

def write_check(result):
    write_json(HERE / 'logs/environment_check.json', result)
    p = result['python']
    lines = ['ORYVIA environment: ' + result['status'], 'Python: ' + p['status'] + ' (' + p['mode'] + ')',
             'Optional R: ' + result['optional_r']['status']]
    lines += p.get('issues', [])
    lines += [r['name'] + ': ' + r.get('error', 'not ready') for r in p.get('packages', []) if not r['ready']]
    lines += ['R/' + name + ': ' + row.get('error', 'not ready') for name, row in result['optional_r'].get('packages', {}).items() if not row['ready']]
    if not p['ready']: lines.append(p['action'])
    if result['optional_r']['status'] != 'READY' and result['optional_r'].get('action'): lines.append('Optional: ' + result['optional_r']['action'])
    text = '\n'.join(lines) + '\n'
    (HERE / 'logs/environment_check.txt').write_text(text, encoding='utf8')
    print(text, end='')
    print('Report: ' + str(HERE / 'logs/environment_check.json'))

@contextlib.contextmanager
def setup_lock():
    path = HERE / 'logs/.setup.lock'; path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('a+b') as stream:
        if path.stat().st_size == 0: stream.write(b'0'); stream.flush()
        stream.seek(0)
        try:
            if os.name == 'nt':
                import msvcrt
                msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(stream.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError as exc:
            raise SetupError('SETUP_BUSY', 'Another dependency setup is running.', 'Wait for the other setup window to finish.') from exc
        try: yield
        finally:
            stream.seek(0)
            if os.name == 'nt': msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)
            else: fcntl.flock(stream.fileno(), fcntl.LOCK_UN)

def pip_ok(python):
    try:
        return run_bounded([str(python), '-I', '-X', 'utf8', '-m', 'pip', '--isolated', 'check'], env=setup_environment(),
                              cwd=HERE, capture_output=True, timeout=60,
                              creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0)).returncode == 0
    except (OSError, subprocess.SubprocessError): return False

def python_setup(args):
    if sys.version_info < (3, 12): raise SetupError('PYTHON_VERSION', 'Native Python 3.12+ is required.', 'Select Python with HAP_PYTHON.')
    before = python_status()
    mode, target, python = target_info()
    repair = getattr(args, 'repair', False)
    if mode == 'bundled':
        if before['ready']: return {'status': 'REUSED', 'mode': mode, 'verification': before}
        raise SetupError('BUNDLE_REPAIR_REQUIRED', 'The bundled environment is incomplete or incompatible.', before['action'])
    if before['ready'] and not repair and pip_ok(python):
        return {'status': 'REUSED', 'mode': mode, 'verification': before}
    wheelhouse = Path(args.wheelhouse).resolve() if getattr(args, 'wheelhouse', None) else None
    if wheelhouse and not wheelhouse.is_dir(): raise SetupError('WHEELHOUSE_INVALID', 'Wheelhouse must be an existing directory.')
    if args.offline and wheelhouse is None: raise SetupError('WHEELHOUSE_REQUIRED', 'Offline setup needs compatible wheels.', 'Use --offline --wheelhouse PATH.')
    backup = None
    structural = repair or bool(before['issues']) or not before.get('interpreter_ready', False)
    if target.exists() or linked(target):
        if linked(target): raise SetupError('VENV_LINK', 'Refusing to change a linked .venv.', 'Use an ordinary project folder and native Python.')
        if target.parent.resolve() != HERE.resolve(): raise SetupError('VENV_LOCATION', 'Environment target is outside this application.')
        if structural:
            if not repair: raise SetupError('VENV_REBUILD_REQUIRED', 'The existing private environment cannot be reused.', action(True))
            if Path(sys.prefix).resolve() == target.resolve(): raise SetupError('VENV_IN_USE', 'SETUP is running inside the environment that needs rebuilding.', 'Select a native Python with HAP_PYTHON and retry repair.')
            backup = HERE / 'logs/environment_backups' / ('venv_' + datetime.datetime.now().strftime('%Y%m%dT%H%M%S') + '_' + uuid.uuid4().hex[:6])
            backup.parent.mkdir(parents=True, exist_ok=True)
            if linked(backup.parent) or not backup.parent.resolve().is_relative_to(HERE.resolve()): raise SetupError('BACKUP_LOCATION', 'Environment backup directory is outside this application.')
            target.rename(backup)
            print('Previous environment retained: ' + str(backup), flush=True)
    env, log = setup_environment(), HERE / 'logs/python_setup.log'
    if not python.is_file(): run([sys.executable, '-I', '-X', 'utf8', '-m', 'venv', target], log, env)
    issues = venv_issues(target)
    if issues: raise SetupError('VENV_ISOLATION', '; '.join(issues), action(True))
    # ensurepip is CPython's bundled, offline pip bootstrap, not a system install.
    if not pip_ok(python): run([python, '-I', '-X', 'utf8', '-m', 'ensurepip', '--upgrade'], log, env)
    command = [python, '-I', '-X', 'utf8', '-m', 'pip', '--isolated', '--require-virtualenv', 'install',
               '--require-hashes', '--only-binary=:all:', '--no-deps', '--timeout', '30', '--retries', '1',
               '--report', HERE / 'logs/python_install_report.json', '-r', HERE / 'requirements_isolated.lock']
    if repair or any(not row['ready'] and row.get('version') for row in before.get('packages', [])):
        command.append('--force-reinstall')
    if args.offline: command += ['--no-index', '--find-links', wheelhouse]
    else:
        command += ['--index-url', 'https://pypi.org/simple']
        if wheelhouse: command += ['--find-links', wheelhouse]
    if args.offline: run(command, log, env)
    else: network_gate.guard(lambda: run(command, log, env), host='pypi.org', purpose='install Python packages (setup)')
    run([python, '-I', '-X', 'utf8', '-m', 'pip', '--isolated', 'check'], log, env)
    after = python_status()
    if not after['ready']: raise SetupError('PACKAGE_VERIFICATION_FAILED', 'Installed packages did not pass import and isolation checks.', 'Run CHECK_ENVIRONMENT and review logs/python_setup.log.')
    write_json(target / 'oryvia_environment.json', {'root': str(HERE.resolve()), 'system': platform.system(),
               'architecture': platform.machine(), 'python': after.get('python')})
    return {'status': 'PREPARED', 'mode': mode, 'backup': str(backup) if backup else None, 'verification': after}

def r_setup(args):
    rscript = selected_rscript()
    if not rscript: raise SetupError('R_MISSING', 'Native Rscript is required for optional R modules.', 'Install native R and select it with HAP_RSCRIPT. Python analyses do not require R.')
    lock = json.loads((HERE / 'runtime_r.lock.json').read_text(encoding='utf8'))
    cache = HERE / 'runtime_sources/r'; cache.mkdir(parents=True, exist_ok=True)
    records = []
    for row in lock['packages']:
        filename = row['filename']
        if Path(filename).name != filename or '\\' in filename: raise ValueError('Invalid archive filename in R lock')
        target = cache / filename
        valid = target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == row['sha256']
        if not valid:
            if args.offline: raise SetupError('R_OFFLINE_SOURCE_INVALID', 'Offline R source is missing or checksum differs: ' + filename, 'Restore the matching locked archive or rerun R setup online.')
            last = None
            for url in row['urls']:
                if not url.startswith(('https://cran.r-project.org/', 'https://cloud.r-project.org/')): raise ValueError('R source is outside the fixed CRAN origins')
                try:
                    with network_gate.open(None, url, purpose='R package source (setup)', timeout=45,
                                           allowed=network_gate.SETUP_HOSTS) as response: data = response.read()
                    if hashlib.sha256(data).hexdigest() != row['sha256']: raise ValueError('Source checksum does not match: ' + filename)
                    temp = target.with_name(filename + '.' + uuid.uuid4().hex + '.tmp')
                    temp.write_bytes(data); temp.replace(target); break
                except Exception as exc: last = exc
            else: raise SetupError('R_DOWNLOAD_FAILED', 'Cannot fetch fixed R source ' + filename + ': ' + str(last))
        records.append([row['package'], row['version'], str(target.resolve()), ','.join(row['depends'])])
    manifest = HERE / 'logs/r_install_sources.tsv'; manifest.parent.mkdir(parents=True, exist_ok=True)
    manifest.write_text('package\tversion\tfile\tdepends\n' + '\n'.join('\t'.join(x) for x in records) + '\n', encoding='utf8')
    command = [rscript, '--vanilla', HERE / 'setup_r_locked.R', HERE, manifest]
    if getattr(args, 'repair', False): command.append('--repair')
    run(command, HERE / 'logs/r_install.log', r_environment(HERE))
    return {'status': 'PREPARED', 'receipt': 'logs/r_locked_setup_receipt.json'}

def cause_setup(args):
    """Optional CAUSE profile; never invoked by normal application startup."""
    rscript = selected_rscript()
    if not rscript:
        raise SetupError('R_MISSING', 'Native R is required for CAUSE.', 'Select native R with HAP_RSCRIPT and run SETUP --cause.')
    from platform_runtime import r_library_code
    code = r_library_code(HERE) + 'oryvia_require("cause");stopifnot(packageVersion("cause")==package_version("1.2.0.0335"),packageVersion("loo")==package_version("2.4.1"));cat("ORYVIA_CAUSE_READY")'
    probe = run_bounded([rscript, '--vanilla', '-e', code], capture_output=True, text=True,
                           encoding='utf8', errors='replace', timeout=45, env=r_environment(HERE),
                           creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    if probe.returncode == 0 and 'ORYVIA_CAUSE_READY' in probe.stdout:
        return {'status': 'READY', 'mode': 'existing', 'version': '1.2.0.0335',
                'upstream_commit': '6257e6c66e6c1518c8750d1e4d2b4d6e42644fa5'}
    commit = '6257e6c66e6c1518c8750d1e4d2b4d6e42644fa5'
    expected = '3d368392de418bf2899e85db5955b35e7fd580bdabea93dbdd68e201feecef8b'
    archive = HERE / 'runtime_sources' / 'cause' / ('cause-' + commit + '.tar.gz')
    archive.parent.mkdir(parents=True, exist_ok=True)
    if not archive.is_file() or hashlib.sha256(archive.read_bytes()).hexdigest() != expected:
        if args.offline:
            raise SetupError('CAUSE_OFFLINE_SOURCE_MISSING', 'The pinned CAUSE source archive is missing.', 'Supply the matching archive in runtime_sources/cause or run this optional setup online.')
        url = 'https://codeload.github.com/jean997/cause/legacy.tar.gz/' + commit
        with network_gate.open(None, url, purpose='optional CAUSE source archive (setup)', timeout=90,
                               allowed=network_gate.SETUP_HOSTS) as response:
            data = response.read(64 * 1024**2 + 1)
        if len(data) > 64 * 1024**2 or hashlib.sha256(data).hexdigest() != expected:
            raise SetupError('CAUSE_SOURCE_CHECKSUM', 'CAUSE source checksum does not match the pinned release.')
        temp = archive.with_name(archive.name + '.' + uuid.uuid4().hex + '.tmp')
        temp.write_bytes(data); temp.replace(archive)
    loo_archive = archive.parent / 'loo_2.4.1.tar.gz'
    loo_sha = 'bc21fb6b4a93a7e95ee1be57e4e787d731895fb8b4743c26b30b43adee475b50'
    if not loo_archive.is_file() or hashlib.sha256(loo_archive.read_bytes()).hexdigest() != loo_sha:
        if args.offline:
            raise SetupError('CAUSE_LOO_OFFLINE_SOURCE_MISSING', 'The locked loo 2.4.1 archive is missing.', 'Run the optional CAUSE setup online or restore the matching source archive.')
        with network_gate.open(None, 'https://cloud.r-project.org/src/contrib/Archive/loo/loo_2.4.1.tar.gz', timeout=90,
                               purpose='R package archive loo 2.4.1 (setup)', allowed=network_gate.SETUP_HOSTS) as response:
            data = response.read(8 * 1024**2 + 1)
        if len(data) > 8 * 1024**2 or hashlib.sha256(data).hexdigest() != loo_sha:
            raise SetupError('CAUSE_LOO_CHECKSUM', 'The loo source checksum does not match the verified interface version.')
        temp = loo_archive.with_name(loo_archive.name + '.' + uuid.uuid4().hex + '.tmp')
        temp.write_bytes(data); temp.replace(loo_archive)
    # Offline mode must never let R resolve dependencies from the network.
    if args.offline:
        code = r_library_code(HERE) + 'oryvia_require("cause");stopifnot(packageVersion("cause")==package_version("1.2.0.0335"),packageVersion("loo")==package_version("2.4.1"))'
        run([rscript, '--vanilla', '-e', code], HERE / 'logs/cause_setup.log', r_environment(HERE))
        return {'status': 'READY', 'mode': 'offline_existing', 'upstream_commit': commit}
    network_gate.guard(lambda: run([rscript, '--vanilla', HERE / 'setup_cause.R', HERE, archive, loo_archive],
                                   HERE / 'logs/cause_setup.log', r_environment(HERE)),
                       host='cloud.r-project.org', purpose='install CAUSE R packages from CRAN (setup)')
    return {'status': 'PREPARED', 'receipt': 'logs/cause_setup_receipt.json', 'upstream_commit': commit, 'source_sha256': expected, 'loo_version': '2.4.1', 'loo_source_sha256': loo_sha}


BAYESIAN_TARGETS = {'susieR': '0.14.2', 'bcf': '2.0.2', 'posterior': '1.7.0', 'jsonlite': '2.0.0',
                    'MCMCglmm': '2.36', 'horseshoe': '0.2.0', 'GHS': '0.1'}


def bayesian_lock():
    """Validate the optional closure without changing the existing core R lock."""
    try:
        lock = json.loads((HERE / 'runtime_bayesian.lock.json').read_text(encoding='utf8'))
        core_bytes = (HERE / 'runtime_r.lock.json').read_bytes()
        core = json.loads(core_bytes)
        if lock.get('schema') != 'ORYVIA_BAYESIAN_R_SOURCE_LOCK_V1' or lock.get('targets') != BAYESIAN_TARGETS:
            raise ValueError('Optional native target versions differ from the supported APIs')
        if lock.get('core_lock_sha256') != hashlib.sha256(core_bytes).hexdigest():
            raise ValueError('The preserved core R lock does not match the optional profile')
        rows, core_rows = {}, {row['package']: row for row in core['packages']}
        base = lock['base_packages']
        for row in lock['packages']:
            name, version = row['package'], row['version']
            if not re.fullmatch(r'[A-Za-z][A-Za-z0-9.]*', name) or not re.fullmatch(r'[0-9][A-Za-z0-9.+-]*', version) or name in rows:
                raise ValueError('Invalid or duplicate locked package')
            if not isinstance(row['depends'], list) or any(not isinstance(p, str) for p in row['depends']):
                raise ValueError('Invalid dependency list for ' + name)
            if row.get('needs_compilation', 'no') not in ('yes', 'no'):
                raise ValueError('Invalid native compilation flag for ' + name)
            bayesian_artifact(row, name, version, 'source')
            binary = row.get('windows_binary')
            if binary:
                if binary['version'] != version or not re.fullmatch(r'[0-9]+\.[0-9]+', binary['r_minor']):
                    raise ValueError('Windows binary version/R minor differs for ' + name)
                bayesian_artifact(binary, name, version, 'win.binary')
            if row.get('source_lock') == 'runtime_r.lock.json':
                original = core_rows.get(name, {})
                for field in ('version', 'filename', 'sha256', 'reference_windows_version'):
                    if row.get(field) != original.get(field):
                        raise ValueError('Optional profile changes the preserved core pin for ' + name)
            rows[name] = row
        if any(rows.get(p, {}).get('version') != v for p, v in BAYESIAN_TARGETS.items()):
            raise ValueError('A required native target version is missing or mismatched')
        todo, ordered = set(rows), []
        for row in rows.values():
            if any(p not in rows and p not in base for p in row['depends']):
                raise ValueError('Dependency closure is incomplete for ' + row['package'])
        while todo:
            ready = sorted(p for p in todo if not todo.intersection(rows[p]['depends']))
            if not ready:
                raise ValueError('Cyclic optional native dependency closure')
            ordered.extend(rows[p] for p in ready)
            todo.difference_update(ready)
        return lock, ordered
    except (KeyError, TypeError, ValueError, OSError) as exc:
        raise SetupError('BAYESIAN_LOCK_INVALID', str(exc), 'Restore matching runtime_bayesian.lock.json and runtime_r.lock.json.') from exc


def bayesian_url(url):
    parsed = urlsplit(url)
    if parsed.scheme != 'https' or parsed.hostname not in ('cran.r-project.org', 'cloud.r-project.org') or parsed.netloc != parsed.hostname or parsed.query or parsed.fragment or not parsed.path.startswith(('/src/contrib/', '/bin/windows/contrib/')):
        raise ValueError('Optional R archive is outside the fixed official CRAN origins')
    return url


def bayesian_artifact(row, package, version, kind):
    suffix = '.zip' if kind == 'win.binary' else '.tar.gz'
    filename = row['filename']
    if filename != package + '_' + version + suffix:
        raise ValueError('Invalid archive filename for ' + package)
    if not re.fullmatch(r'[a-f0-9]{64}', row['sha256']) or type(row['bytes']) is not int or not 0 < row['bytes'] <= 256 * 1024**2:
        raise ValueError('Invalid archive checksum/size for ' + package)
    if row.get('cache_subdirectory') not in (('bayesian_windows',) if kind == 'win.binary' else ('r', 'bayesian')):
        raise ValueError('Invalid private archive cache directory')
    if not isinstance(row['urls'], list) or not row['urls']:
        raise ValueError('No official archive URL for ' + package)
    for url in row['urls']:
        bayesian_url(url)
        if urlsplit(url).path.rsplit('/', 1)[-1] != filename:
            raise ValueError('Archive URL/filename mismatch')
    return dict(row, package=package, version=version, type=kind)


def bayesian_r_call(rscript, arguments, timeout=120):
    try:
        result = run_bounded([str(rscript), '--vanilla', *map(str, arguments)], capture_output=True, text=True,
                                encoding='utf8', errors='replace', timeout=timeout, env=r_environment(HERE),
                                creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    except (OSError, subprocess.SubprocessError) as exc:
        raise SetupError('BAYESIAN_R_PROBE_FAILED', 'Cannot inspect the selected native R: ' + str(exc)) from exc
    if result.returncode:
        raise SetupError('BAYESIAN_R_PROBE_FAILED', (result.stderr or result.stdout)[-4000:])
    return result.stdout


def bayesian_r_info(rscript):
    code = 'cat("ORYVIA_R\\t",R.version$major,".",strsplit(R.version$minor,".",fixed=TRUE)[[1]][1],"\\t",.Platform$OS.type,"\\n",sep="")'
    for line in bayesian_r_call(rscript, ['-e', code]).splitlines():
        if line.startswith('ORYVIA_R\t'):
            _, minor, system = line.split('\t')
            if re.fullmatch(r'[0-9]+\.[0-9]+', minor) and system in ('windows', 'unix'):
                return {'r_minor': minor, 'os_type': system}
    raise SetupError('BAYESIAN_R_PROBE_FAILED', 'Selected R did not report its native version/platform.')


def bayesian_plan(rows, info):
    records = []
    for row in rows:
        binary = row.get('windows_binary')
        use_binary = info['os_type'] == 'windows' and binary and binary['r_minor'] == info['r_minor']
        artifact = bayesian_artifact(binary if use_binary else row, row['package'], binary['version'] if use_binary else row['version'], 'win.binary' if use_binary else 'source')
        accepted = [artifact['version']]
        # Only the preserved core lock can authorize the pre-existing Windows pin.
        if info['os_type'] == 'windows' and row.get('source_lock') == 'runtime_r.lock.json':
            reference = row.get('reference_windows_version')
            if reference and reference not in accepted:
                accepted.append(reference)
        artifact.update(depends=row['depends'], accepted=accepted, needs_compilation=row.get('needs_compilation', 'no'))
        records.append(artifact)
    return records


def bayesian_private_path(path):
    root = HERE.resolve()
    if not path.resolve().is_relative_to(root):
        raise SetupError('BAYESIAN_PATH_INVALID', 'Optional R cache/manifest resolves outside this application.')
    part = path
    while part != HERE and part != part.parent:
        if linked(part):
            raise SetupError('BAYESIAN_PATH_INVALID', 'Linked optional R cache/manifest paths cannot be used.')
        part = part.parent
    return path


def bayesian_manifest(records, name):
    manifest = bayesian_private_path(HERE / 'logs' / name)
    manifest.parent.mkdir(parents=True, exist_ok=True)
    fields = ('package', 'version', 'accepted', 'file', 'type', 'depends', 'needs_compilation')
    data = []
    for row in records:
        archive = bayesian_private_path(HERE / 'runtime_sources' / row['cache_subdirectory'] / row['filename'])
        values = [row['package'], row['version'], '|'.join(row['accepted']), str(archive.resolve()), row['type'], ','.join(row['depends']), row['needs_compilation']]
        if any(any(c in value for c in '\t\r\n') for value in values):
            raise SetupError('BAYESIAN_PATH_INVALID', 'Control characters cannot appear in a native installation manifest.')
        data.append('\t'.join(values))
    manifest.write_text('\t'.join(fields) + '\n' + '\n'.join(data) + '\n', encoding='utf8')
    return manifest


def bayesian_probe(rscript, manifest):
    output = bayesian_r_call(rscript, [HERE / 'setup_bayesian.R', HERE, manifest, '--probe'])
    packages = {}
    for line in output.splitlines():
        if line.startswith('ORYVIA_PACKAGE\t'):
            fields = line.split('\t', 4)
            if len(fields) == 5:
                _, name, version, usable, error = fields
                packages[name] = {'version': version, 'ready': usable == 'TRUE', 'error': error}
    return packages


def bayesian_archive_metadata(path, row):
    """Only inspect an archive after its complete checksum and size match."""
    wanted = row['package'] + '/DESCRIPTION'
    try:
        if row['type'] == 'win.binary':
            with zipfile.ZipFile(path) as archive:
                content = archive.read(wanted)
        else:
            with tarfile.open(path, 'r:gz') as archive:
                member = archive.getmember(wanted)
                if not member.isfile() or member.size > 1024**2:
                    raise ValueError('Invalid package DESCRIPTION')
                content = archive.extractfile(member).read(1024**2 + 1)
        if len(content) > 1024**2:
            raise ValueError('Package DESCRIPTION is too large')
        fields = dict(re.findall(r'^([A-Za-z][A-Za-z0-9/]+):\s*(.*)$', content.decode('utf8'), re.MULTILINE))
        if fields.get('Package', '').strip() != row['package'] or fields.get('Version', '').strip() != row['version']:
            raise ValueError('Archive Package/Version differs from its verified lock record')
        if row['type'] == 'win.binary' and not re.match(r'R ' + re.escape(row['r_minor']) + r'(?:\.|;)', fields.get('Built', '')):
            raise ValueError('Windows archive was built for another R minor')
    except (ValueError, KeyError, OSError, UnicodeError, tarfile.TarError, zipfile.BadZipFile) as exc:
        raise SetupError('BAYESIAN_ARCHIVE_INVALID', row['filename'] + ': ' + str(exc)) from exc


def bayesian_fetch(row, offline=False):
    target = bayesian_private_path(HERE / 'runtime_sources' / row['cache_subdirectory'] / row['filename'])
    valid = target.is_file() and target.stat().st_size == row['bytes'] and hashlib.sha256(target.read_bytes()).hexdigest() == row['sha256']
    if not valid:
        if offline:
            raise SetupError('BAYESIAN_OFFLINE_ARCHIVE_INVALID', 'Offline optional R archive is missing or checksum differs: ' + row['filename'], 'Restore the exact locked archive in runtime_sources or run SETUP --bayesian online.')
        last = None
        for url in row['urls']:
            try:
                bayesian_url(url)
                with network_gate.open(None, url, purpose='optional Bayesian R package archive (setup)', timeout=90,
                                       allowed=network_gate.SETUP_HOSTS) as response:
                    if hasattr(response, 'geturl'):
                        bayesian_url(response.geturl())
                    data = response.read(row['bytes'] + 1)
                if len(data) != row['bytes'] or hashlib.sha256(data).hexdigest() != row['sha256']:
                    raise ValueError('Archive checksum or size does not match the lock')
                target.parent.mkdir(parents=True, exist_ok=True)
                temp = target.with_name(target.name + '.' + uuid.uuid4().hex + '.tmp')
                try:
                    temp.write_bytes(data)
                    bayesian_archive_metadata(temp, row)
                    temp.replace(target)
                finally:
                    temp.unlink(missing_ok=True)
                break
            except (OSError, ValueError, SetupError) as exc:
                last = exc
        else:
            raise SetupError('BAYESIAN_DOWNLOAD_FAILED', 'Cannot fetch verified optional R archive ' + row['filename'] + ': ' + str(last))
    bayesian_archive_metadata(target, row)
    return target


def bayesian_setup(args):
    """Verified optional closure; no repository resolution or user-library fallback."""
    lock, rows = bayesian_lock()
    rscript = selected_rscript()
    if not rscript:
        raise SetupError('R_MISSING', 'Native R is required for SuSiE/BCF.', 'Select native R with HAP_RSCRIPT and run SETUP --bayesian.')
    info = bayesian_r_info(rscript)
    records = bayesian_plan(rows, info)
    manifest = bayesian_manifest(records, 'bayesian_probe_manifest.tsv')
    before = bayesian_probe(rscript, manifest)
    def ready(status, row):
        item = status.get(row['package'], {})
        return item.get('ready') is True and item.get('version') in row['accepted']
    missing = [row for row in records if not ready(before, row)]
    installed, compiler_checked = [], False
    if missing:
        for row in missing:
            install_manifest = bayesian_manifest([row], 'bayesian_install_manifest.tsv')
            # A matching package can have failed its first import only because
            # an earlier dependency was absent. Retry after repairing dependencies
            # before downloading or replacing the otherwise compatible package.
            if before.get(row['package'], {}).get('version') in row['accepted']:
                if ready(bayesian_probe(rscript, install_manifest), row):
                    continue
            if row['type'] == 'source' and row['needs_compilation'] == 'yes' and not compiler_checked:
                try:
                    bayesian_r_call(rscript, [HERE / 'setup_bayesian.R', HERE, install_manifest, '--compiler-check'])
                except SetupError as exc:
                    raise SetupError('BAYESIAN_COMPILER_REQUIRED', 'A locked source dependency requires a native compiler. ' + str(exc), 'Install the matching native R toolchain (Rtools for Windows; C/C++ and Fortran development tools on Unix), then rerun optional SETUP --bayesian. Base startup does not install this profile.') from exc
                compiler_checked = True
            bayesian_fetch(row, getattr(args, 'offline', False))
            try:
                run([rscript, '--vanilla', HERE / 'setup_bayesian.R', HERE, install_manifest, '--install'], HERE / 'logs/bayesian_native_setup.log', r_environment(HERE))
            except SetupError as exc:
                raise SetupError('BAYESIAN_INSTALL_FAILED', 'Verified optional R archive failed to install: ' + row['filename'] + '. See logs/bayesian_native_setup.log.',
                                 'Check the selected native R version, its matching Rtools/compiler and system dependencies. The optional profile is separate from base startup; no user R library is used.') from exc
            installed.append(row)
        after = bayesian_probe(rscript, manifest)
        if any(not ready(after, row) for row in records):
            raise SetupError('BAYESIAN_VERIFICATION_FAILED', 'The installed optional closure did not pass private namespace/version checks.', 'Review logs/bayesian_native_setup.log and the private R library. No user-library fallback is allowed.')
    else:
        after = before
    receipt = {'status': 'PASS', 'mode': 'prepared' if installed else 'reused', **info, 'targets': BAYESIAN_TARGETS,
               'lock_sha256': hashlib.sha256((HERE / 'runtime_bayesian.lock.json').read_bytes()).hexdigest(),
               'core_lock_sha256': lock['core_lock_sha256'], 'packages': after,
               'installed': [row['package'] for row in installed], 'reused': [row['package'] for row in records if row not in installed],
               'offline': bool(getattr(args, 'offline', False)), 'isolation': 'application_private_library_and_selected_R_base_recommended_only',
               'archives': [{'package': row['package'], 'version': row['version'], 'type': row['type'], 'filename': row['filename'], 'sha256': row['sha256']} for row in installed]}
    write_json(bayesian_private_path(HERE / 'logs/bayesian_native_setup_receipt.json'), receipt)
    return {'status': 'PREPARED' if installed else 'REUSED', 'receipt': 'logs/bayesian_native_setup_receipt.json', 'targets': BAYESIAN_TARGETS,
            'installed_count': len(installed), 'reused_count': len(records) - len(installed)}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    for flag in ('python', 'r', 'cause', 'bayesian', 'all', 'offline', 'check', 'repair', 'list'): parser.add_argument('--' + flag, action='store_true')
    parser.add_argument('--wheelhouse', default=os.environ.get('HAP_WHEELHOUSE'))
    args = parser.parse_args(argv)
    if args.list:
        print(json.dumps(dependency_list(), ensure_ascii=False, indent=2))
        return 0
    (HERE / 'logs').mkdir(exist_ok=True)
    # Install, repair and update remove the launcher's dependency stamp: the next start verifies the dependencies again.
    (HERE / 'logs' / 'python_dependencies_ok.json').unlink(missing_ok=True)
    if args.check:
        result = inspect_environment(); write_check(result)
        return 0 if result['status'] == 'PASS' else 1
    if not (args.python or args.r or args.cause or args.bayesian or args.all): args.python = True
    receipt = {'status': 'RUNNING', 'system': platform.system(), 'repair': args.repair, 'offline': args.offline, 'steps': {}}
    try:
        with setup_lock():
            if args.python or args.all: receipt['steps']['python'] = python_setup(args)
            if args.r or args.all: receipt['steps']['r'] = r_setup(args)
            if args.cause: receipt['steps']['cause'] = cause_setup(args)
            if args.bayesian: receipt['steps']['bayesian'] = bayesian_setup(args)
        receipt['status'] = 'PASS'
        print('Private environment ready. Start ORYVIA with START.')
        return 0
    except Exception as exc:
        receipt.update(status='FAIL', code=getattr(exc, 'code', 'SETUP_FAILED'), error=str(exc), action=getattr(exc, 'action', 'Review the setup log and retry.'))
        print('SETUP_ERROR [' + receipt['code'] + ']: ' + str(exc) + '\n' + receipt['action'], file=sys.stderr)
        return 1
    finally:
        write_json(HERE / 'logs/setup_receipt.json', receipt)

def _oryvia_public_main():
    raise SystemExit(main())
