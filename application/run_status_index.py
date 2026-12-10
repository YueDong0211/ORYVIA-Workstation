"""Read independent run receipts without letting one damaged receipt hide history."""
from __future__ import annotations

import json
from pathlib import Path

MAX_STATUS_BYTES = 2 * 1024 * 1024


def list_run_statuses(root: Path) -> dict:
    rows, issues = [], []
    root = Path(root)
    if not root.is_dir():
        return {'runs': rows, 'unreadable_records': issues}
    for folder in sorted(root.iterdir(), reverse=True):
        if not folder.is_dir() or folder.is_symlink() or getattr(folder, 'is_junction', lambda: False)():
            continue
        status = folder / 'status.json'
        try:
            if not status.is_file():
                continue
            if status.is_symlink():
                issues.append({'id': folder.name, 'reason': 'linked_status'})
                continue
            # Bound bytes actually read as well as the size checked before reading.
            with status.open('rb') as stream:
                body = stream.read(MAX_STATUS_BYTES + 1)
            if len(body) > MAX_STATUS_BYTES:
                issues.append({'id': folder.name, 'reason': 'status_too_large'})
                continue
            row = json.loads(body.decode('utf-8-sig'))
            if not isinstance(row, dict):
                issues.append({'id': folder.name, 'reason': 'invalid_status_object'})
                continue
            rows.append(row)
        except (UnicodeError, json.JSONDecodeError):
            issues.append({'id': folder.name, 'reason': 'invalid_status_json'})
        except OSError:
            issues.append({'id': folder.name, 'reason': 'unreadable_status'})
    return {'runs': rows, 'unreadable_records': issues}
