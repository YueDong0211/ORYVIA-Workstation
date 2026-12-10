"""Launch a source checkout with its private Python environment and optional R.

This adapter keeps bootstrap's instance checks, port fallback, logs, browser
opening and verified stop records. It does not install dependencies at startup.
"""
from __future__ import annotations
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import traceback

import bootstrap
from platform_runtime import find_executable, platform_info, r_environment, run_bounded

ROOT = Path(__file__).resolve().parent


def source_python():
    if sys.version_info < (3, 12):
        raise RuntimeError('Source installation requires Python 3.12 or newer.')
    if not sys.flags.isolated:
        raise RuntimeError('Start through START_SOURCE or Python -I isolated_entry.py start_source.py.')
    private = ROOT / '.venv'
    is_private = Path(sys.prefix).resolve() == private.resolve()
    selected = os.environ.get('HAP_PYTHON')
    if selected:
        resolved = find_executable('python3', 'HAP_PYTHON', root=ROOT)
        if not resolved or Path(resolved).resolve() != Path(sys.executable).resolve():
            raise RuntimeError('HAP_PYTHON does not identify the running Python interpreter.')
    elif not is_private:
        raise RuntimeError('Prepare the private .venv with SETUP.ps1 or bash SETUP.sh --python, then start again.')
    if is_private:
        config = private / 'pyvenv.cfg'
        settings = {}
        if config.is_file():
            for line in config.read_text(encoding='utf-8-sig').splitlines():
                if '=' in line:
                    key, value = line.split('=', 1)
                    settings[key.strip().lower()] = value.strip().lower()
        if settings.get('include-system-site-packages') != 'false':
            raise RuntimeError('The project .venv must exclude system site packages. Recreate it with SETUP.')
    info = bootstrap.python_probe(sys.executable)
    if not info:
        raise RuntimeError('Python dependencies could not be loaded. Open CHECK_ENVIRONMENT, then repair with SETUP.ps1 -Repair or bash SETUP.sh --python --repair. Details: ' + str(bootstrap.DIAGNOSTIC))
    if is_private and any(not Path(value).resolve().is_relative_to(private.resolve()) for value in info.get('package_paths', {}).values()):
        raise RuntimeError('A Python dependency resolved outside the project .venv.')
    info.update(application_local=is_private, selection='application_venv' if is_private else 'explicit_HAP_PYTHON')
    return sys.executable, info


def parse_r_report(stdout):
    """Read base-R markers even when jsonlite is absent or another package fails."""
    packages, runtime = {}, {}
    for line in stdout.splitlines():
        fields = line.split('\t')
        if len(fields) == 3 and fields[0] == 'ORYVIA_R_PACKAGE':
            packages[fields[1]] = None if fields[2] == 'MISSING' else fields[2]
        elif len(fields) == 3 and fields[0] == 'ORYVIA_R_INFO':
            runtime[fields[1]] = fields[2]
        elif line.startswith('ORYVIA_R_JSON='):
            try:
                parsed = json.loads(line.split('=', 1)[1])
                if isinstance(parsed, dict):
                    runtime.update(parsed)
            except (ValueError, TypeError):
                pass
    runtime['packages'] = packages
    return packages, runtime


def source_r(_python):
    rscript = find_executable('Rscript', 'HAP_RSCRIPT', root=ROOT)
    log_path = bootstrap.LOGS / 'r_dependency_setup.log'
    runtime, packages, reason = {}, {}, ''
    if not rscript:
        reason = 'Native Rscript is not installed or HAP_RSCRIPT is invalid.'
    else:
        os.environ['HAP_RSCRIPT'] = rscript
        try:
            run = run_bounded(
                [rscript, '--vanilla', str(ROOT / 'ensure_r_dependencies.R'), str(ROOT)],
                cwd=ROOT, env=r_environment(ROOT), capture_output=True, text=True,
                encoding='utf8', errors='replace', timeout=180,
                creationflags=bootstrap.HIDDEN,
            )
            bootstrap.record_probe('r_dependencies', rscript, run)
            bootstrap.LOGS.mkdir(parents=True, exist_ok=True)
            with log_path.open('a', encoding='utf8') as stream:
                stream.write(run.stdout + '\n' + run.stderr + '\n')
            packages, runtime = parse_r_report(run.stdout)
            # The upstream helper exits nonzero on Windows when *any* optional
            # package is unavailable. Its individually loaded package markers
            # still determine each module's capability.
            if not packages:
                reason = 'R did not return a dependency report; see logs/r_dependency_setup.log.'
        except (OSError, subprocess.TimeoutExpired) as error:
            bootstrap.record_probe('r_dependencies', rscript, error=error)
            reason = 'R dependency inspection failed; see logs/startup_diagnostic.json.'
    modules = {}
    for name, needed in {'mashr': ('mashr', 'jsonlite'), 'farmcpu': ('rMVP', 'bigmemory', 'jsonlite')}.items():
        missing = [package for package in needed if not packages.get(package)]
        modules[name] = {'available': not missing, 'missing_packages': missing,
                         'reason': (reason or 'Missing private R packages: ' + ', '.join(missing)) if missing else ''}
    value = {'available': all(module['available'] for module in modules.values()),
             'application_local': False, 'rscript': rscript, 'runtime': runtime,
             'modules': modules, 'log': str(log_path), 'platform': platform_info()}
    if reason:
        value['reason'] = reason
    disabled = [name for name, module in modules.items() if not module['available']]
    if disabled:
        print('Optional R modules unavailable: ' + ', '.join(disabled) + '. Other tools remain available.', flush=True)
    return value


def setup_r(arguments):
    parser = argparse.ArgumentParser(description='Prepare checksum-verified R packages in this source checkout.')
    parser.add_argument('--offline', action='store_true')
    args = parser.parse_args(arguments)
    (ROOT / 'logs').mkdir(parents=True, exist_ok=True)
    from setup_runtime import r_setup
    r_setup(args)
    return 0


def server_belongs_to_child(candidate, child):
    """Accept the launched process, or its verified Windows venv child.

    Windows' venv executable can be a redirector: Popen.pid identifies the
    redirector, while os.getpid() in server.py identifies its direct child.
    """
    try:
        pid = int(candidate.get('pid'))
    except (TypeError, ValueError):
        return False
    if pid == child.pid:
        return True
    if os.name != 'nt' or child.poll() is not None:
        return False
    try:
        info = bootstrap.process_info(pid)
        return bool(info and info.get('parent_pid') == child.pid and bootstrap.is_project_server(info))
    except (OSError, ValueError):
        return False



def source_launch(args):
    """Use bootstrap's ownership protocol with Windows venv redirector support."""
    bootstrap.preflight()
    previous = bootstrap.read_json(bootstrap.STATE)
    if previous and bootstrap.is_project_server(bootstrap.process_info(previous.get('pid')), previous.get('process_created'), require_creation=True) and bootstrap.healthy(previous.get('url'), previous):
        print('WORKSTATION_ALREADY_RUNNING=' + previous['url'], flush=True)
        bootstrap.startup_phase('ready', status='ready', url=previous['url'], reused_instance=True)
        return None, previous['url']
    bootstrap.startup_phase('checking_python')
    print('Checking the private Python environment...', flush=True)
    python, python_info = source_python()
    bootstrap.startup_phase('checking_r')
    print('Checking optional R modules...', flush=True)
    r_info = source_r(python)
    from runtime_isolation import environment_fingerprint
    bootstrap.write_json(ROOT / 'runtime_environment.json', {'python': python_info, 'R': r_info,
        'project': str(ROOT), 'platform': platform_info(), 'isolation_fingerprint': environment_fingerprint(ROOT)})
    old_connection = bootstrap.read_json(bootstrap.CONNECTION)
    log_path = bootstrap.LOGS / 'server.log'
    with log_path.open('ab', buffering=0) as log:
        child = bootstrap.start_owned_server(python, args.port, log)
    connection = None
    try:
        bootstrap.startup_phase('waiting_for_server', child_pid=child.pid, server_log=str(log_path))
        deadline = time.monotonic() + 90
        while time.monotonic() < deadline:
            if child.poll() is not None:
                raise RuntimeError('The server stopped during startup. See logs/server.log.')
            candidate = bootstrap.read_json(bootstrap.CONNECTION)
            if candidate and server_belongs_to_child(candidate, child) and bootstrap.healthy(candidate.get('url'), candidate):
                connection = candidate
                break
            time.sleep(.2)
        if not connection:
            raise RuntimeError('The server did not become ready within 90 seconds. See logs/server.log.')
        info = bootstrap.process_info(connection['pid'])
        if not bootstrap.is_project_server(info) or not info.get('created'):
            raise RuntimeError('Could not verify the server process identity.')
        state = {'pid': connection['pid'], 'process_created': info['created'], 'server_script': str(ROOT / 'server.py'),
                 'url': connection['url'], 'identity': connection['identity'], 'python': python, 'log': str(log_path),
                 'previous_connection': old_connection, 'started_at': connection.get('started_at')}
        bootstrap.write_json(bootstrap.STATE, state)
        bootstrap.release_server(child)
    except BaseException:
        bootstrap.rollback_server(child, connection, old_connection, previous)
        raise
    bootstrap.startup_phase('ready', status='ready', url=connection['url'], reused_instance=False)
    if args.port and not connection['url'].endswith(':' + str(args.port)):
        print('Requested port ' + str(args.port) + ' was unavailable; an available local port was selected.', flush=True)
    print('ORYVIA_STUDIO_URL=' + connection['url'], flush=True)
    print('Server log: ' + str(log_path), flush=True)
    print('Stop this checkout with STOP.cmd or bash STOP.sh.', flush=True)
    return child, connection['url']


def main():
    if len(sys.argv) > 1 and sys.argv[1] == '--setup-r':
        return setup_r(sys.argv[2:])
    bootstrap.prepare_python = source_python
    bootstrap.prepare_r = source_r
    bootstrap.launch = source_launch
    return bootstrap.main()


def _oryvia_public_main():
    try:
        raise SystemExit(main())
    except KeyboardInterrupt:
        print('Startup cancelled.', file=sys.stderr)
        raise SystemExit(130)
    except Exception as error:
        bootstrap.STARTUP.update(status='failed', error=str(error), traceback=traceback.format_exc())
        try:
            bootstrap.startup_phase(bootstrap.STARTUP['phase'])
        except OSError:
            pass
        print('STARTUP_ERROR: ' + str(error), file=sys.stderr)
        print('Application folder: ' + str(ROOT), file=sys.stderr)
        print('Details: ' + str(bootstrap.DIAGNOSTIC), file=sys.stderr)
        raise SystemExit(1)
