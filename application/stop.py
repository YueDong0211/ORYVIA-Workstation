"""Stop only the verified server process recorded by this project's launcher."""
import json,os,signal,subprocess,sys,time
from pathlib import Path
from bootstrap import ROOT,STATE,CONNECTION,HIDDEN,SYSTEM_ROOT,read_json,write_json,process_info,is_project_server,healthy
from platform_runtime import run_bounded

def stop_workstation():
    from bootstrap import startup_lock
    with startup_lock():
        return _stop_recorded_server()


def _stop_recorded_server():
    state=read_json(STATE)
    if not state:
        print('No server started by this project launcher is recorded. No process was stopped.');return 0
    from contextlib import nullcontext
    pid=state.get('pid')
    if os.name == 'nt':
        from windows_process_identity import pinned_process
        guard = pinned_process(pid)
    else:
        guard = nullcontext(True)
    with guard as present:
        info = process_info(pid) if present and not (os.name == "nt" and present()) else None
        if info is None:
            print('The recorded server has already stopped.')
        elif not is_project_server(info,state.get('process_created'),require_creation=True):
            raise RuntimeError('Recorded PID does not match this project server and creation identity. No process was stopped.')
        else:
            if os.name=='nt':
                run=run_bounded([str(SYSTEM_ROOT/'System32/taskkill.exe'),'/PID',str(int(pid)),'/T','/F'],timeout=30,capture_output=True,text=True,creationflags=HIDDEN)
                # A fresh OpenProcess can fail while termination is in progress.
                # The held handle still identifies exactly the server verified above.
                if not present(10000):
                    if run.returncode:
                        raise RuntimeError('Could not stop the verified process: '+run.stderr)
                    raise RuntimeError('The verified Windows server did not stop after the termination request.')
            else:
                os.kill(int(pid),signal.SIGTERM)
                deadline=time.monotonic()+10
                while time.monotonic()<deadline and process_info(pid) is not None:time.sleep(.2)
                if process_info(pid) is not None:raise RuntimeError('The verified server did not stop after termination request.')
            print('Stopped this project server: PID '+str(pid))
    current=read_json(CONNECTION)
    if (current and current.get('pid') == pid and (current.get('identity') or {}).get('instance_id')
            == (state.get('identity') or {}).get('instance_id')):
        previous=state.get('previous_connection')
        if previous and previous.get('pid')!=pid and process_info(previous.get('pid')) and healthy(previous.get('url')):
            write_json(CONNECTION,previous)
        else:CONNECTION.unlink(missing_ok=True)
    STATE.unlink(missing_ok=True)
    return 0

if __name__=='__main__':
    try:raise SystemExit(stop_workstation())
    except Exception as exc:print('STOP_ERROR: '+str(exc),file=sys.stderr);raise SystemExit(1)
