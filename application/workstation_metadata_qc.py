"""Exact, evidenced vocabulary remapping for selected metadata; never guess biology."""
from collections import Counter
import hashlib
import json
def digest(x):return hashlib.sha256(json.dumps(x,ensure_ascii=False,sort_keys=True,allow_nan=False,separators=(',',':')).encode()).hexdigest()
def sample():
    return {'method_id':'measurement_qc','synthetic':True,'config':{'mode':'metadata_dictionary','action':'audit'},
        'payload':{'field':'batch_label','dictionary_source':'Example batch notebook, page 3','mapping':[{'alias':'run 01','canonical':'run-01'}],
                   'rows':[{'row_id':'material-1','value':'run 01'},{'row_id':'material-2','value':'run-01'},{'row_id':'material-3','value':None}]}}
def run(d,c):
    if not isinstance(d,dict) or set(d)!={'field','dictionary_source','mapping','rows'} or not isinstance(c,dict) or c.get('mode')!='metadata_dictionary' or c.get('action') not in ('keep','audit','correct_copy'):
        raise ValueError('Choose keep, audit or correct_copy and declare one documented metadata field.')
    apply=c['action']=='correct_copy'
    if set(c)!=({'mode','action','reviewed_input_sha256','reviewed_dictionary_sha256'} if apply else {'mode','action'}):raise ValueError('Match the two hashes from a reviewed audit before creating a corrected copy.')
    field=d['field']
    if field not in ('sample_id','batch_label','population_label','environment_label','technical_replicate_id'):raise ValueError('Use an identifier or label; never recode alleles, phenotype values or genome coordinates with this method.')
    def name(x):return isinstance(x,str) and bool(x.strip()) and len(x)<=256
    if not name(d['dictionary_source']) or not isinstance(d['mapping'],list) or not isinstance(d['rows'],list) or not 1<=len(d['rows'])<=50000 or len(d['mapping'])>50000:raise ValueError('A documented bounded mapping and a nonempty table are required.')
    mp={}
    for v in d['mapping']:
        if not isinstance(v,dict) or set(v)!={'alias','canonical'} or not all(name(v[k]) for k in v) or v['alias'] in mp or v['alias']==v['canonical']:raise ValueError('Dictionary aliases must be unique with a distinct declared canonical value.')
        mp[v['alias']]=v['canonical']
    if set(mp)&set(mp.values()):raise ValueError('A canonical value cannot itself be an alias; flatten chains against the source dictionary.')
    rows=d['rows']; dh=digest({'field':field,'source':d['dictionary_source'],'mapping':sorted(mp.items())});rh=digest({'field':field,'rows':rows})
    if apply and (rh!=c['reviewed_input_sha256'] or dh!=c['reviewed_dictionary_sha256']):raise ValueError('Input or reviewed dictionary changed since the audit.')
    seen=set();out=[];newrows=[]
    is_identifier = field in ('sample_id', 'technical_replicate_id')
    original_counts = Counter()
    candidate_counts = Counter()
    for row in rows:
        if not isinstance(row,dict) or set(row)!={'row_id','value'} or not name(row['row_id']) or row['row_id'] in seen or (row['value'] is not None and not name(row['value'])):raise ValueError('Supply distinct stable row IDs; missing metadata is null.')
        seen.add(row['row_id']);v=row['value'];candidate=mp.get(v,v);changed=candidate!=v
        if is_identifier and v is not None:
            original_counts[v] += 1
            candidate_counts[candidate] += 1
        state='missing' if v is None else 'documented_alias' if changed else 'canonical_or_unmapped'
        out.append({'row_id':row['row_id'],'original_value':v,'proposed_value':None if c['action']=='keep' else candidate,'status':state})
        newrows.append({'row_id':row['row_id'],'value':candidate})
    original_collisions = {value for value, count in original_counts.items() if count > 1}
    candidate_collisions = {value for value, count in candidate_counts.items() if count > 1}
    keeping = c['action'] == 'keep'
    collisions = original_collisions if keeping else candidate_collisions
    if collisions and apply:
        raise ValueError('Mapping would merge identity rows; reconcile source identifiers before applying.')
    for audit, candidate in zip(out, newrows):
        audit['original_identifier_collision'] = audit['original_value'] in original_collisions
        audit['mapped_identifier_collision'] = candidate['value'] in candidate_collisions
        active_value = audit['original_value'] if keeping else candidate['value']
        if active_value in collisions:
            audit['status'] = 'identifier_collision'
    return {
        'execution_status': 'partial' if collisions else 'complete',
        'summary': {
            'field': field, 'source': d['dictionary_source'], 'action': c['action'],
            'alias_matches': sum(row['value'] in mp for row in rows),
            'identifier_collisions': len(collisions),
            'identifier_collision_scope': 'original' if keeping else 'mapped',
            'original_identifier_collisions': len(original_collisions),
            'mapped_identifier_collisions': len(candidate_collisions),
            'records_changed_in_source': 0,
            'records_changed_in_copy': sum(a != b for a, b in zip(rows, newrows)) if apply else 0,
            'reviewed_input_sha256': rh, 'reviewed_dictionary_sha256': dh
        },
        'tables': {'metadata_audit': out, **({'derived_metadata': newrows} if apply else {})}
    }
