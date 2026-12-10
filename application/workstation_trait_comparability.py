"""Assess two measurement definitions before comparing population distributions."""
from copy import deepcopy
import math
from numeric_json import finite_scalar
from workstation_variance_association import label

# Canonical spelling and the multiplier into the stated base measurement unit.
UNITS={
    'm':('length',1.),'cm':('length',.01),'mm':('length',.001),'µm':('length',1e-6),
    'kg':('mass',1.),'g':('mass',.001),'mg':('mass',1e-6),'µg':('mass',1e-9),
    'h':('time',3600.),'min':('time',60.),'s':('time',1.),
    '%':('fraction',.01),'fraction':('fraction',1.),
}
KEYS={'endpoint','basis','window','protocol','unit','applicable'}
def comparable(payload):
    stated=payload.get('group_measurements')
    if 'group_measurements' not in payload:
        return payload,{'status':'shared_definition_declared_by_input','unit':payload.get('unit')},None
    allowed={'species','trait','unit','groups','rows','group_measurements'}
    if set(payload)-allowed:raise ValueError("Unknown population-comparison input fields.")
    groups=payload.get('groups')
    if not isinstance(groups,list) or len(groups)!=2 or not isinstance(stated,dict):
        raise ValueError("Supply two named groups and their measurement definitions.")
    groups=[label(k,'group') for k in groups]
    if groups[0]==groups[1] or set(stated)!=set(groups):raise ValueError("Each group needs exactly one definition.")
    for key in ('species','trait','unit'):label(payload.get(key),key)
    target=payload['unit'];problems=[];factors={}
    for key in groups:
        spec=stated[key]
        if not isinstance(spec,dict) or set(spec)!=KEYS or type(spec['applicable']) is not bool:
            raise ValueError("Each group needs endpoint, basis, window, protocol, unit and boolean applicable.")
        for field in KEYS-{'applicable'}:label(spec[field],field)
        if not spec['applicable']:problems.append({'group':key,'reason':'endpoint_inapplicable'})
        unit=spec['unit']
        if unit==target:factors[key]=1.
        elif unit in UNITS and target in UNITS and UNITS[unit][0]==UNITS[target][0]:
            factors[key]=UNITS[unit][1]/UNITS[target][1]
        else:problems.append({'group':key,'reason':'no_verified_unit_conversion','from':unit,'to':target})
    for field in ('endpoint','basis','window','protocol'):
        if stated[groups[0]][field]!=stated[groups[1]][field]:
            problems.append({'field':field,'reason':'measurement_definitions_differ'})
    report={'status':'definitions_do_not_support_pooled_comparison' if problems else 'declared_definitions_agree',
            'group_measurements':deepcopy(stated),'output_unit':target,'multipliers':factors,'issues':problems}
    data={k:v for k,v in payload.items() if k!='group_measurements'}
    if not isinstance(data.get('rows'),list) or not data['rows']:raise ValueError("Provide observation rows.")
    if problems:
        summary={group:{'group':group,'rows':0,'observed':0,'missing':0,'unit':stated[group]['unit'],'applicable':stated[group]['applicable']} for group in groups}
        seen=set()
        for r in data['rows']:
            if not isinstance(r,dict) or r.get('group') not in summary:raise ValueError("An observation has no declared group.")
            i=label(r.get('id'),'observation ID')
            if i in seen:raise ValueError('Duplicate observation ID.')
            seen.add(i);g=summary[r['group']];g['rows']+=1
            if r.get('y') is None:g['missing']+=1
            else:finite_scalar(r['y'],'measurement');g['observed']+=1
        result={'execution_status':'partial','summary':{'status':'measurement_definitions_incompatible','comparability':report,'standardized':None},
                'tables':{'measurement_groups':list(summary.values()),'comparability_issues':problems}}
        return data,report,result
    rows=[]
    for r in data['rows']:
        if not isinstance(r,dict) or r.get('group') not in factors:raise ValueError("An observation has no declared group.")
        new=dict(r)
        if r.get('y') is not None:new['y']=finite_scalar(r['y'],'measurement')*factors[r['group']]
        if new.get('y') is not None and not math.isfinite(new['y']):raise ValueError("Unit conversion exceeds numeric range.")
        rows.append(new)
    return dict(data,rows=rows),report,None

