"""Worker process of one server job: python -I -X utf8 job_worker.py <kind> <job folder> <application root> [owner PID].

Started by subprocess_jobs.py, never by hand. The job's computation is the same function the server used to run on
its thread pool; only the process it runs in has changed. The watchdog ends a cancelled job and watches the controller on POSIX.
"""
import sys
from pathlib import Path


def main():
    kind, folder, root = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    sys.path.insert(0, str(root))
    import subprocess_jobs
    owner_pid = int(sys.argv[4]) if len(sys.argv) > 4 else None
    subprocess_jobs.watch(folder, owner_pid)
    spec = subprocess_jobs.load_spec(folder)
    if kind == 'population':
        from population_service import run_job
        run_job(folder, spec)
        return 0
    import server
    ident = folder.name
    if kind == 'run':
        server.JOBS[ident] = subprocess_jobs.read_status(folder)
        server.execute(ident, spec['dataset'], spec['config'])
    elif kind == 'exploration':
        server.execute_exploration(ident, spec['parent'], spec['config'])
    elif kind == 'publication':
        server.execute_publication(ident, spec['parent'], spec['exploration_id'], spec['options'])
    else:
        raise SystemExit(f'Unknown job kind: {kind}')
    return 0


def _oryvia_public_main():
    sys.exit(main())
