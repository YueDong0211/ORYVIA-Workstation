"""Out-of-model measurement checks. Raw observations and independent remeasurements remain separate."""
from bisect import bisect_left
from decimal import Decimal, localcontext, ROUND_CEILING, ROUND_FLOOR
from fractions import Fraction
from math import isfinite, isqrt
import re


METHOD = 'measurement_qc'
NULLS = ('measurement_variance','prediction_variance','covariance')
REFERENCES = [
    {'title':'Lei et al. (2018), Distribution-Free Predictive Inference for Regression',
     'url':'https://doi.org/10.1080/01621459.2017.1307116'},
    {'title':'JCGM 100:2008, §5.2 (correlated input quantities)',
     'url':'https://www.bipm.org/documents/20126/2071204/JCGM_100_2008_E.pdf'}]


def name(x):
    if not isinstance(x,str) or not x or x.strip()!=x or len(x)>320:
        raise ValueError('Use nonempty, unambiguous identifiers without surrounding whitespace (up to 320 characters).')
    return x


def schema(obj, required, optional=()):
    if not isinstance(obj,dict) or not set(required)<=set(obj) or set(obj)-set(required)-set(optional):
        raise ValueError('Missing or unrecognized fields; expected: '+', '.join(required)+('; optional: '+', '.join(optional) if optional else ''))


def ids(x, limit, label):
    if not isinstance(x,list) or not 1<=len(x)<=limit:raise ValueError(f'{label} must contain 1 to {limit} distinct identifiers.')
    v=[name(i) for i in x]
    if len(v)!=len(set(v)):raise ValueError(f'Duplicated {label}.')
    return v


def exact(x):
    if isinstance(x,bool) or not isinstance(x,(int,float,str)) or isinstance(x,float) and not isfinite(x):
        raise ValueError('Expected a finite number, decimal/e-notation string, or integer ratio; use null for missing.')
    if isinstance(x,int) and x.bit_length()>430:raise ValueError('Numeric input exceeds 128 digits.')
    t=str(x)
    if len(t)>128:raise ValueError('Numeric input exceeds 128 characters.')
    if re.fullmatch(r'[+-]?\d+/[+-]?\d+',t):
        a,b=map(int,t.split('/'))
        if not b:raise ValueError('Undefined input ratio: denominator is zero.')
        return Fraction(a,b)
    if not re.fullmatch(r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?',t):raise ValueError('Invalid numeric token; whitespace, NaN, and infinity are not measurements.')
    e=re.split('[eE]',t)
    if len(e)>1 and abs(int(e[1]))>500:raise ValueError('Decimal exponent exceeds the declared +/-500 range.')
    return Fraction(t)


def out(x, rounding):
    with localcontext() as ctx:
        ctx.prec=26;ctx.rounding=rounding
        return format(Decimal(x.numerator)/Decimal(x.denominator),'E')


def root_upper(x):
    """An exact rational upper bound for sqrt(x), at 38 or more significant digits."""
    if not x:return Fraction(0)
    a=x.numerator;b=x.denominator
    k=40-(len(str(a))-len(str(b)))//2
    step=Fraction(10)**(-k)
    t=x/step**2
    n=isqrt(t.numerator//t.denominator)
    return step*(n if n*n*t.denominator==t.numerator else n+1)


def row_state(row, scaled, absent):
    rv=lambda k: None if row.get(k) is None else exact(row[k])
    obs,pred=rv('observed'),rv('prediction')
    reason=[];var=Fraction(1)
    if absent:reason.append('unsubmitted_slot')
    if obs is None:reason.append('missing_observed')
    if pred is None:reason.append('missing_prediction')
    if scaled:
        vy,vp,cov=[rv(k) for k in NULLS]
        if (vy is not None and vy<0) or (vp is not None and vp<0):raise ValueError('Variances must be nonnegative, in squared measurement units.')
        if None in (vy,vp,cov):
            var=None;reason.append('missing_uncertainty')
        elif cov*cov>vy*vp:raise ValueError('Covariance is outside the positive semidefinite bound: covariance² <= measurement_variance × prediction_variance.')
        else:
            var=vy+vp-2*cov
            if var==0:reason.append('zero_difference_variance')
    residual=obs-pred if obs is not None and pred is not None else None
    score=residual**2/var if residual is not None and var else None
    return dict(reasons=reason,obs=obs,pred=pred,var=var,score=score,residual=residual)


def interpret(st, threshold):
    reasons=st['reasons']
    if 'unsubmitted_slot' in reasons:return 'unsubmitted_slot'
    if 'missing_observed' in reasons:return 'missing_observed'
    if 'missing_prediction' in reasons:return 'missing_prediction'
    if 'missing_uncertainty' in reasons:return 'missing_uncertainty'
    if 'zero_difference_variance' in reasons:return 'zero_difference_variance'
    if threshold is None:return 'insufficient_calibration'
    return 'review_discrepancy' if st['score']>threshold else 'within_prediction_band'


def _affine_update(rec,row,unit,source):
    from workstation_measurement_fusion import invert_affine
    audit=invert_affine(rec)
    if rec['effect_unit']!=unit or source!=rec['calibration_source'] or source.casefold()==row['measurement_source'].casefold() or exact(rec['original'])!=exact(row['observed']) or exact(rec['original_se'])**2!=exact(row['measurement_variance']):
        raise ValueError('External calibration must bind the actual measurement, unit, original error variance and an independent standard source.')
    return audit

def projection_review(payload, config):
    """Use the standalone tool's fixed-axis, held-out subgroup decision."""
    from paired_projection_review import projection_axis_id, review

    schema(config, ['mode'], ['apply'])
    schema(payload, ['calibration', 'target', 'groups'], ['axis_receipts'])
    apply = config.get('apply', False)
    if type(apply) is not bool:
        raise ValueError('apply must be a boolean')
    calibration, target = payload['calibration'], payload['target']
    if not isinstance(calibration, list) or not isinstance(target, list) or not isinstance(payload['groups'], list):
        raise ValueError('Expected calibration rows, target rows and a list of prespecified groups')
    if 'axis_receipts' in payload:
        if not isinstance(payload['axis_receipts'], list) or not all(isinstance(r,dict) for r in payload['axis_receipts']):
            raise ValueError('Expected native projection receipt objects')
        axis = projection_axis_id(payload['axis_receipts'])
        def bind_axis(rows):
            if not isinstance(rows, list) or not all(isinstance(r, dict) for r in rows):
                raise ValueError('Expected coordinate rows')
            bound = []
            for row in rows:
                if 'axis_id' in row and row['axis_id'] != axis:
                    raise ValueError('Row axis_id differs from the native projection receipts')
                bound.append(dict(row, axis_id=axis))
            return bound
        calibration, target = bind_axis(calibration), bind_axis(target)
    report, coordinates = review(calibration, target, payload['groups'], apply=apply)
    tables = {'projection_groups': [dict(info, group=group) for group, info in report['groups'].items()]}
    if apply:
        tables['derived_projection_coordinates'] = coordinates
    summary = {k:v for k,v in report.items() if k!='groups'}
    summary['axis_evidence'] = 'native_receipts' if 'axis_receipts' in payload else 'declared_matching_id'
    return {'status':'complete', 'summary':summary,
            'projection_review':report, 'tables':tables}


def projection_review_tsv(request):
    """Parse the two local TSVs without converting their decimal tokens to binary floats."""
    import csv
    import io
    schema(request, ['calibration_tsv', 'target_tsv', 'groups'], ['axis_receipts', 'apply'])
    def rows(text):
        if not isinstance(text, str) or len(text.encode('utf-8')) > 4*1024**2:
            raise ValueError('Projection table exceeds 4 MiB')
        reader = csv.DictReader(io.StringIO(text.removeprefix('\ufeff'), newline=''), delimiter='\t', strict=True)
        try:
            names = reader.fieldnames
            if not names or len(names)!=len(set(names)):
                raise ValueError('Duplicate or missing projection header')
            result = []
            for row in reader:
                if None in row or None in row.values():
                    raise ValueError('Projection row width differs from the header')
                result.append(row)
            return result
        except csv.Error as exc:
            raise ValueError('Invalid tab-separated projection table') from exc
    data = {key: rows(request[key+'_tsv']) for key in ('calibration','target')}
    data['groups'] = request['groups']
    if 'axis_receipts' in request:
        data['axis_receipts'] = request['axis_receipts']
    return run(data, {'mode':'paired_projection_review', 'apply':request.get('apply',False)})


def run(payload,config):
    if isinstance(config,dict) and config.get("mode")=="paired_projection_review":
        return projection_review(payload,config)
    if isinstance(config,dict) and config.get("mode")=="frozen_prediction_loss":
        from workstation_prediction_loss import run as frozen_loss
        return frozen_loss(payload,config)
    if isinstance(config,dict) and config.get("mode")=="haplotype_phenotype":
        from workstation_haplotype_qc import phenotype
        return phenotype(payload,config)
    if isinstance(config,dict) and config.get("mode")=="haplotype_reference":
        from workstation_haplotype_qc import run as haplotype_run
        return haplotype_run(payload,config)
    if isinstance(config,dict) and config.get('mode')=='metadata_dictionary':
        from workstation_metadata_qc import run as metadata_run
        return metadata_run(payload,config)
    schema(payload,['unit','predictor_source','calibration_source','exchangeability_basis','scale_source','training_materials','slots','blocks'],['verified_updates','repeat_assessment','paired_contrast'])
    schema(config,['coverage','scale_mode','predictor_frozen_before_calibration','complete_roster_prespecified','exchangeable_blocks_confirmed','scale_fixed_without_evaluated_responses','reference_verified_without_residual_selection'],['update_policy'])
    for k in ('unit','predictor_source','calibration_source','exchangeability_basis','scale_source'):name(payload[k])
    for k in ('predictor_frozen_before_calibration','complete_roster_prespecified','exchangeable_blocks_confirmed','scale_fixed_without_evaluated_responses','reference_verified_without_residual_selection'):
        if config[k] is not True:raise ValueError('Required design confirmation: '+k)
    level=exact(config['coverage'])
    if not 0<level<1:raise ValueError('Coverage must lie strictly between 0 and 1.')
    mode=config['scale_mode']
    if mode not in ('propagated_variance','raw_residual'):raise ValueError('Select propagated_variance or raw_residual before seeing reference/target responses.')
    scaled=mode=='propagated_variance'; unit=payload['unit'];slots=ids(payload['slots'],128,'measurement slots')
    mat=set(ids(payload['training_materials'],20000,'training material IDs'))
    blocks=payload['blocks']
    if not isinstance(blocks,list) or not 1<=len(blocks)<=2000 or len(blocks)*len(slots)>5000:raise ValueError('Supply at least one target block and at most 5,000 block-slot combinations.')
    allowed_slots=set(slots);seen={};refs=[];targets=[];nmat=len(mat);single_material={}
    for block in blocks:
        schema(block,['id','role','materials','rows'])
        bid=name(block['id']);role=block['role']
        if role not in ('reference','target') or bid in seen:raise ValueError('Use distinct block IDs and roles reference/target.')
        materials=set(ids(block['materials'],20000,'block material IDs'));nmat+=len(materials)
        if nmat>60000:raise ValueError('Limit the declared material roster to 60,000 IDs.')
        if mat.intersection(materials):raise ValueError('Training/reference/target materials overlap across declared blocks. Group related or repeated units together.')
        mat.update(materials)
        if len(materials)==1:single_material[bid]=next(iter(materials))
        raw=block['rows']
        if not isinstance(raw,list) or len(raw)>len(slots):raise ValueError('Use at most one row per prespecified slot.')
        data={}
        for row in raw:
            schema(row,['slot','observed','prediction'],(*NULLS,'measurement_source','sample_id') if scaled else ('measurement_source','sample_id'))
            if 'measurement_source' in row:name(row['measurement_source'])
            if 'sample_id' in row and name(row['sample_id']) not in materials:
                raise ValueError('A row sample_id must belong to this block material roster.')
            slot=name(row['slot'])
            if slot not in allowed_slots or slot in data:raise ValueError('Unknown or repeated measurement slot.')
            data[slot]=row
        states={slot:row_state(data.get(slot,{}),scaled,slot not in data) for slot in slots}
        seen[bid]=(role,data,states)
        (refs if role=='reference' else targets).append(bid)
    if not targets:raise ValueError('At least one declared target block is required.')
    B=len(refs);rank=(level*(B+1)).__ceil__()
    finite=[];reference=[]
    for bid in refs:
        states=seen[bid][2];scores=[s['score'] for s in states.values() if s['score'] is not None]
        good=len(scores)==len(slots);mx=max(scores) if good else None
        if good:finite.append(mx)
        reference.append(dict(block_id=bid,expected_slots=len(slots),scored_slots=len(scores),
                              status='complete' if good else 'conservative_unbounded_score',max_score_squared_exact=None if mx is None else str(mx)))
    finite.sort()
    q=finite[rank-1] if rank<=len(finite) else None
    cal='finite' if q is not None else ('no_reference_blocks' if not B else 'rank_exceeds_reference_count' if rank>B else 'incomplete_reference_blocks_limit_resolution')
    raw_out=[];block_out=[];by_id={}
    for bid in targets:
        _,data,states=seen[bid]
        eligible=[];flagged=0
        for slot in slots:
            row=data.get(slot,{});st=states[slot];pred=st['pred'];var=st['var'];sc=st['score']
            bounds=pred is not None and var and q is not None
            if sc is not None:eligible.append(sc)
            status=interpret(st,q);flagged+=status=='review_discrepancy'
            outrow={'block_id':bid,'slot':slot,'sample_id':row.get('sample_id',single_material.get(bid)),'unit':unit,'observed_raw':row.get('observed'),'prediction_raw':row.get('prediction'),
                    'measured_minus_predicted_exact':str(st['residual']) if st['residual'] is not None else None,
                    'difference_variance_exact':str(var) if scaled and var is not None else None,
                    'score_squared_exact':str(sc) if sc is not None else None,'status':status,'issues':st['reasons'],
                    'interval_status':'finite' if bounds else 'unbounded_calibration' if pred is not None and var and q is None else 'scale_or_predictor_unavailable',
                    'candidate_lower':None,'candidate_upper':None,'halfwidth_squared_exact':None}
            if bounds:
                w2=q*var;r=root_upper(w2)
                outrow.update(candidate_lower=out(pred-r,ROUND_FLOOR),candidate_upper=out(pred+r,ROUND_CEILING),halfwidth_squared_exact=str(w2))
            raw_out.append(outrow);by_id[bid,slot]=outrow
        complete=len(eligible)==len(slots);maximum=max(eligible) if complete else None
        # Missing reference maxima are replaced with +infinity, not complete-case deletion.
        pcount=(B-bisect_left(finite,maximum)+1) if complete else None
        block_out.append(dict(block_id=bid,eligible_slots=len(eligible),expected_slots=len(slots),flagged_slots=flagged,
                  block_rank_p_exact=str(Fraction(pcount,B+1)) if complete and B else None,
                  status='review_discrepancy' if flagged else 'incomplete_target' if not complete else 'insufficient_calibration' if q is None else 'within_prediction_band'))
    updates=payload.get('verified_updates',[])
    policy=config.get('update_policy','none')
    if policy not in ('none','verified_copy'):raise ValueError('Select update_policy none or verified_copy.')
    if policy=='verified_copy' and (not isinstance(updates,list) or len(updates)>len(raw_out)):raise ValueError('Supply at most one verified update per target slot.')
    overrides={};measureids=set()
    for upd in (updates if policy=='verified_copy' else []):
        base=['block_id','slot','expected_original','unit','independent_source','measurement_id','independently_verified']
        if not isinstance(upd,dict):raise ValueError('Invalid verified update.')
        method=upd.get('method','verified_remeasurement')
        if method not in ('verified_remeasurement','combine_repeat','external_affine'):raise ValueError('Select verified_remeasurement, combine_repeat, or external_affine.')
        schema(upd,base+(['replacement_value'] if method=='verified_remeasurement' else ['record']),['method'])
        key=(name(upd['block_id']),name(upd['slot']));source=name(upd['independent_source']);mid=name(upd['measurement_id'])
        if key not in by_id or key in overrides or mid in measureids or upd['unit']!=unit or upd['independently_verified'] is not True or source.casefold() in (payload['predictor_source'].casefold(),payload['calibration_source'].casefold()):
            raise ValueError('Updates require a unique target, matching unit, and identified independent verification; do not replace data with predictions.')
        orig=by_id[key]['observed_raw'];expected=upd['expected_original']
        if (orig is None)!=(expected is None) or (orig is not None and (type(orig) is not type(expected) or orig!=expected)):raise ValueError('Expected original does not match the submitted raw measurement.')
        if 'unsubmitted_slot' in by_id[key]['issues']:raise ValueError('A correction requires an identified target row. Supply an explicit original row, including null when the measurement is missing.')
        row=seen[key[0]][1][key[1]]
        audit=None
        if method=='verified_remeasurement':
            value=upd['replacement_value'];exact(value)
            if source.casefold()==str(row.get('measurement_source','')).casefold():raise ValueError('Independent repeat source must differ from the original measurement source.')
        else:
            if not scaled or orig is None or row.get('measurement_variance') is None or not row.get('measurement_source'):
                raise ValueError('Link this correction to the actual row: original observation, measurement_source, and measurement_variance are required.')
            rec=upd['record']
            if not isinstance(rec,dict):raise ValueError('Supply the independent correction evidence record.')
            if method=='combine_repeat':
                from workstation_measurement_fusion import combine_repeat
                audit=combine_repeat(rec)
                if rec['effect_unit']!=unit or rec['original_source']!=row['measurement_source'] or rec['repeat_source']!=source or exact(rec['original'])!=exact(orig) or exact(rec['original_se'])**2!=exact(row['measurement_variance']):
                    raise ValueError('Repeat value evidence does not match the measured row, its error variance, unit and source.')
            else:
                audit=_affine_update(rec,row,unit,source)
            value=audit.get('derived_value_exact')
        overrides[key]=(upd,method,value,audit);measureids.add(mid)
    copies=[]
    if overrides:
        for (bid,slot),old in by_id.items():
            record=overrides.get((bid,slot));upd,method,value,audit=record if record else (None,None,None,None)
            applied=bool(upd) and value is not None
            if not applied:value=old['observed_raw']
            st=dict(seen[bid][2][slot])
            if applied:
                obs=Fraction(value) if method!='verified_remeasurement' else exact(value)
                st['obs']=obs;st['reasons']=[r for r in st['reasons'] if r!='missing_observed']
                st['score']=(obs-st['pred'])**2/st['var'] if st['pred'] is not None and st['var'] else None
            copies.append(dict(block_id=bid,slot=slot,unit=unit,original=old['observed_raw'],verified_copy_value=value,
                update_applied=applied,method=method,verification_status=(audit.get('status') if audit else 'independently_remeasured') if upd else 'unchanged',
                independent_source=upd['independent_source'] if upd else None,verification_detail=audit,
                measurement_id=upd['measurement_id'] if upd else None,original_status=old['status'],
                copy_status_against_original_band=interpret(st,q)))
    # Preserve shared calibration uncertainty in O(rows) rather than allocating an n² matrix.
    standard_groups={};transfer=[]
    for entry in copies:
        detail=entry['verification_detail'] or {}
        if not entry['update_applied'] or 'delta_transfer' not in detail:continue
        tr=detail['delta_transfer'];key=tr['source'].strip().casefold()
        signature=tuple(tr[k] for k in ('unit','offset','gain','offset_variance','gain_variance','offset_gain_covariance'))
        if key in standard_groups and signature!=standard_groups[key]:raise ValueError('One external standard ID has conflicting calibration coefficients or covariance. Give distinct calibrations distinct IDs.')
        standard_groups[key]=signature
        transfer.append(dict(block_id=entry['block_id'],slot=entry['slot'],calibration_group=key,**tr))
    from workstation_repeat_evidence import assess as assess_repeats
    repeat_table=assess_repeats(payload,seen,by_id)
    downstream=[]
    if 'paired_contrast' in payload:
        from workstation_qc_contrast import contrast
        downstream=[contrast(payload['paired_contrast'],by_id,seen,transfer,copies,original_only=policy=='none')]
    eligible_rows=sum(r['eligible_slots'] for r in block_out)
    complete_targets=sum(r['eligible_slots']==len(slots) for r in block_out)
    return {'execution_status':'complete' if q is not None and complete_targets==len(targets) and (not downstream or downstream[0]['status'] in ('original_contrast_estimated','paired_contrast_estimated')) else 'partial','summary':dict(
        unit=unit,scale_mode=mode,coverage_exact=str(level),reference_blocks=B,complete_reference_blocks=len(finite),
        target_blocks=len(targets),complete_target_blocks=complete_targets,eligible_target_rows=eligible_rows,slots_per_block=len(slots),critical_rank=rank,rank_resolution_exact=str(Fraction(1,B+1)),
        critical_score_squared_exact=None if q is None else str(q),calibration_status=cal,
        observed_values_overwritten=0,update_policy=policy,supplied_updates=len(updates) if isinstance(updates,list) else None,verified_updates=sum(int(x['update_applied']) for x in copies),predictor_source=payload['predictor_source'],
        calibration_source=payload['calibration_source'],exchangeability_basis=payload['exchangeability_basis'],scale_source=payload['scale_source'],
        scope='Coverage is marginal for all prespecified slots of one new exchangeable block, not simultaneously for all submitted target blocks. An incomplete reference contributes an unbounded score. Flags can reflect a genuine rare value, model mismatch or measurement error. No imputation, causal attribution, or automatic correction. Variances and covariance are for the two estimation errors in squared measurement units, not the population covariance of responses and predictions. Verified-copy statuses compare a replacement to the original interval; no coverage claim for a selectively remeasured value. Exact scores bind the decisions; outward-rounded interval endpoints are for display.'),
        'population_handoff':_association_inputs(slots,unit,raw_out,copies),
        'tables':{'reference_blocks':reference,'target_blocks':block_out,'target_measurements':raw_out,'verified_copy':copies,**({'independent_repeat_assessment':repeat_table} if repeat_table else {}),**({'shared_calibration_factors':transfer} if transfer else {}),**({'paired_calibration_contrast':downstream} if downstream else {})}}


def _association_inputs(slots, unit, observations, copies):
    """Make complete single-trait phenotype tables for the population reader."""
    import csv
    import io
    from collections import defaultdict
    by_slot = defaultdict(list)
    for row in observations:
        by_slot[row['slot']].append(row)
    replacements = {(r['block_id'], r['slot']): r for r in copies if r['update_applied']}
    def numeric_token(value):
        if value is None:
            return ''
        token = str(value)
        if '/' in token:
            numerator, denominator = token.split('/')
            rational = Fraction(int(numerator), int(denominator))
        else:
            rational = Fraction(token)
        number = float(rational)
        if not isfinite(number) or (number == 0 and rational != 0):
            raise OverflowError
        return repr(number) if '/' in str(value) else str(value)
    def table(rows, trait, use_copy):
        stream = io.StringIO(newline='')
        writer = csv.writer(stream, delimiter='\t', lineterminator='\r\n')
        writer.writerow(['sample_id',trait])
        try:
            for row in rows:
                update = replacements.get((row['block_id'],row['slot'])) if use_copy else None
                value = update['verified_copy_value'] if update else row['observed_raw']
                writer.writerow([row['sample_id'],numeric_token(value)])
        except OverflowError:
            return None
        return stream.getvalue()
    series = []
    for slot in slots:
        rows = by_slot[slot]
        trait = slot if slot != 'sample_id' else 'phenotype'
        orig = derived = None
        issue = None
        if any(r['sample_id'] is None for r in rows):
            issue = 'material_mapping_required'
        else:
            orig = table(rows, trait, False)
            changed = any((r['block_id'], slot) in replacements for r in rows)
            if changed:
                derived = table(rows, trait, True)
            if orig is None or (changed and derived is None):
                issue = 'outside_population_numeric_range'
        series.append(dict(slot=slot, trait=trait, samples=len(rows), original_tsv=orig, verified_tsv=derived, issue=issue))
    return dict(unit=unit, series=series)


def example():
    def block(i,role,r):
        return dict(id=f'{role}-{i}',role=role,materials=[f'synthetic-{role}-{i}'],rows=[
            {'slot':'A','observed':str(100+r),'prediction':'100','measurement_variance':'4','prediction_variance':'1','covariance':'1'},
            {'slot':'B','observed':'202','prediction':'200','measurement_variance':'4','prediction_variance':'1','covariance':'1'}])
    return dict(payload=dict(unit='mm',predictor_source='frozen synthetic model v1',calibration_source='independent synthetic calibration',
            exchangeability_basis='Independent matched material blocks with identical paired readings A and B.',
            scale_source='Prespecified paired-error covariance in square millimetres.',
            slots=['A','B'],training_materials=['synthetic-fit-01'],blocks=[block(i,'reference',i) for i in range(1,10)]+[block(1,'target',13)]),
            config=dict(coverage='9/10',scale_mode='propagated_variance',predictor_frozen_before_calibration=True,
                    complete_roster_prespecified=True,exchangeable_blocks_confirmed=True,scale_fixed_without_evaluated_responses=True,reference_verified_without_residual_selection=True))


WORKBENCH={METHOD:dict(title_zh='实测与独立预测：区块质控',title_en='Measurement quality against frozen predictions',
    question='哪些实测值超出独立参考区块的预测范围，值得复核？',question_en='Which measurements fall outside the range calibrated on independent reference blocks?',
    inputs=['unit, predictor_source, calibration_source, exchangeability_basis, scale_source, training_materials, slots and labelled reference/target blocks',
            'rows: observed, prediction, slot; for propagated_variance supply measurement_variance, prediction_variance and covariance in squared measurement units; null stays missing.',
            'Optional config update_policy=verified_copy (default none). Choose verified_remeasurement, combine_repeat or external_affine. A repeat combination or external affine calibration must bind the actual measurement and its stated error variance; an unresolved calibration gain keeps the original.',
            'Optional paired_contrast.repeat_error_covariance supplies named raw and repeated measurement error covariance for the selected contrast. A single combined pair reuses the variances and covariance documented with that pair.',
            'Alternative config.mode=haplotype_reference takes the separately prespecified independent haplotype population reference; it never edits genotypes. Alternative config.mode=metadata_dictionary previews an independently verified metadata alias dictionary and only writes a derived copy when requested.'],
    formula=r's_i^2=v_{y,i}+v_{\hat y,i}-2c_i,\quad A_b^2=\max_{i\in b}(y_i-\hat y_i)^2/s_i^2,\quad k=\lceil(B+1)(1-\alpha)\rceil,\quad C_i=\hat y_i\pm s_i\sqrt{A^2_{(k)}}',
    scope='A single frozen external predictor and one measurement unit. Prespecify slots, blocks and error scales independently of their responses. Within-block dependence is allowed. Coverage is per exchangeable new block. Flags request verification; original observations stay unchanged.',
    references=REFERENCES,example=example(),run=run)}
