"""Local feedback records and portable reports; no external delivery service."""
import hashlib, io, json, re, secrets, zipfile
from datetime import datetime, timezone
from pathlib import Path
from workstation_errors import input_error

CATEGORIES = {'interface', 'calculation', 'methods', 'data', 'feature', 'other'}
STATES = {'open', 'in_progress', 'resolved'}

def checked_id(value):
    value = str(value)
    if not re.fullmatch(r'\d{8}T\d{6}Z_[0-9a-f]{8}', value):
        raise input_error('feedback_id')
    return value

def record_feedback(root, payload, *, app_version=None):
    text = str(payload.get('message', '')).strip()
    if not 5 <= len(text) <= 12000:
        raise input_error('feedback_length')
    category = str(payload.get('category', 'other'))
    if category not in CATEGORIES:
        raise input_error('feedback_category')
    now = datetime.now(timezone.utc)
    ident = now.strftime('%Y%m%dT%H%M%SZ') + '_' + secrets.token_hex(4)
    record = {'id': ident, 'created_at': now.isoformat(), 'status': 'open', 'category': category,
              'message': text, 'steps': str(payload.get('steps', ''))[:12000],
              'expected': str(payload.get('expected', ''))[:4000],
              'contact': str(payload.get('contact', ''))[:300],
              'view': str(payload.get('view', ''))[:80],
              'run_id': str(payload.get('run_id', ''))[:100],
              'app_version': app_version, 'delivery': 'local_file'}
    if payload.get('include_environment'):
        record['environment'] = {'browser': str(payload.get('browser', ''))[:500],
                                 'viewport': str(payload.get('viewport', ''))[:100]}
    directory = Path(root) / 'feedback'
    directory.mkdir(exist_ok=True)
    (directory / (ident + '.json')).write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding='utf-8')
    return record

def list_feedback(root):
    directory = Path(root) / 'feedback'
    if not directory.exists():
        return []
    records = []
    for path in sorted(directory.glob('*.json'), reverse=True):
        records.append(json.loads(path.read_text(encoding='utf-8')))
    return records

def update_feedback(root, ident, state):
    ident = checked_id(ident)
    if state not in STATES:
        raise input_error('feedback_state')
    path = Path(root) / 'feedback' / (ident + '.json')
    record = json.loads(path.read_text(encoding='utf-8'))
    record.update(status=state, updated_at=datetime.now(timezone.utc).isoformat())
    path.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding='utf-8')
    return record

def export_feedback(root, ident=None):
    rows = list_feedback(root)
    if ident is not None:
        ident = checked_id(ident)
        rows = [r for r in rows if r['id'] == ident]
        if not rows:
            raise input_error('feedback_missing', kind=FileNotFoundError)
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('README.txt', 'ORYVIA feedback export\nIncludes the submitted description and run identifier. Analysis matrices are excluded.\n')
        for row in rows:
            raw = json.dumps(row, ensure_ascii=False, indent=2).encode()
            z.writestr(row['id'] + '.json', raw)
            z.writestr(row['id'] + '.md', '# ORYVIA feedback\n\n' + row['message'] + '\n\n## Steps to reproduce\n\n' + row['steps'] + '\n\n## Expected result\n\n' + row['expected'] + '\n')
        manifest = [{'id': r['id'], 'status': r['status'], 'category': r['category']} for r in rows]
        z.writestr('manifest.json', json.dumps(manifest, ensure_ascii=False, indent=2))
    return stream.getvalue()
