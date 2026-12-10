"""One-table reference-channel input for quantitative instruments or matched assays."""
import csv
import io
import re

from workstation_quantitative_table import IDS, MISSING
from workstation_measurement_qc import exact

FIELDS = {'group', 'material', 'role', 'kind', 'signal', 'truth', 'pair'}
CHANNEL = re.compile(r'ref:([^\[\]\r\n]+?)(?:\[([^\[\]\r\n]+)\])?\Z')


def from_table(payload):
    keys = {'unit', 'reference_unit', 'protocol', 'table'}
    if not isinstance(payload, dict) or set(payload) - keys:
        raise ValueError('Use unit, reference_unit, protocol and table.')
    for k in ('unit','protocol','table'):
        if not isinstance(payload.get(k),str) or not payload[k].strip():
            raise ValueError(f'Missing {k}.')
    ref_unit = payload.get('reference_unit', '')
    if not isinstance(ref_unit, str):
        raise ValueError('Reference unit must be text.')
    raw = payload['table'].lstrip('\ufeff')
    if not raw.strip():
        raise ValueError('The table has no observations.')
    reader = csv.reader(io.StringIO(raw, newline=''), delimiter='\t' if '\t' in raw.splitlines()[0] else ',', strict=True)
    headers = [t.strip() for t in next(reader)]
    lower = [t.casefold() for t in headers]
    if not all(headers) or len(set(lower)) != len(lower):
        raise ValueError('Nonempty, unique column names are required.')
    keys = [i for i,n in enumerate(lower) if n in IDS]
    if len(keys) != 1 or not {'group','role','kind','signal'}.issubset(lower):
        raise ValueError('Use one sample ID column and group, role, kind, signal, ref:<channel>.')
    identifier = keys[0]
    columns = {n:i for i,n in enumerate(lower) if n in FIELDS}
    channels = {}
    units = {}
    for i,n in enumerate(headers):
        if i == identifier or lower[i] in FIELDS:
            continue
        m = CHANNEL.fullmatch(n)
        if not m:
            raise ValueError('Unknown column '+n+'. Prefix reference channels with ref:.')
        name = m.group(1).strip()
        unit = (m.group(2) or ref_unit).strip()
        if not name or name in units or not unit:
            raise ValueError('Give each reference a unique name and a unit, e.g. ref:dark[mV].')
        units[name] = unit
        channels[i] = name
    if not channels:
        raise ValueError('At least one independent reference channel is required.')
    rows = []
    for raw_row in reader:
        if not raw_row or all(not v.strip() for v in raw_row):
            continue
        if len(raw_row) != len(headers):
            raise ValueError(f'Row {reader.line_num}: expected {len(headers)} columns.')
        values = [x.strip() for x in raw_row]
        def numeric(i):
            token = values[i]
            if token.casefold() in MISSING:
                raise ValueError(f'Row {reader.line_num}: {headers[i]} is missing. A matched reading is required.')
            try:
                exact(token)
            except ValueError as exc:
                raise ValueError(f'Row {reader.line_num}, {headers[i]}: {exc}') from exc
            return token
        row = {name:values[i] for name,i in columns.items() if name in {'group','role','kind','material'}}
        row.update(id=values[identifier], signal=numeric(columns['signal']), references={name:numeric(i) for i,name in channels.items()})
        row.setdefault('material', row['id'])
        for key in ('id','group','material'):
            if not row[key]:
                raise ValueError(f'Row {reader.line_num}: missing {key}.')
        if 'truth' in columns and values[columns['truth']].casefold() not in MISSING:
            row['truth'] = numeric(columns['truth'])
        if 'pair' in columns and values[columns['pair']].casefold() not in MISSING:
            row['pair'] = values[columns['pair']]
        rows.append(row)
    if not rows:
        raise ValueError('The table has no observations.')
    return dict(unit=payload['unit'].strip(), protocol=payload['protocol'].strip(), reference_channels=units, rows=rows)

