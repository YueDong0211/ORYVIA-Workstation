"""HTTP adapter for the installed marker-effect transfer model."""
import csv
import io
import json
import threading

import numeric_json
from pathlib import Path

WORKER=threading.BoundedSemaphore(1)
EXAMPLE=Path(__file__).resolve().parent/'examples/effect-transfer'


def example():
    return dict(source=(EXAMPLE/'source.tsv').read_text('utf8'),
                calibration=(EXAMPLE/'calibration.tsv').read_text('utf8'),
                targets=(EXAMPLE/'targets.tsv').read_text('utf8'),
                replicates=(EXAMPLE/'replicates.tsv').read_text('utf8'),
                design=json.loads((EXAMPLE/'design.json').read_bytes()),synthetic=True)


def records(text):
    if not isinstance(text,str) or not text.strip():
        raise ValueError('Upload a non-empty TSV table.')
    reader=csv.DictReader(io.StringIO(text.lstrip('\ufeff'),newline=''),delimiter='\t',strict=True)
    names=reader.fieldnames
    if not names or len(set(names))!=len(names):
        raise ValueError('Column names must be present and unique.')
    rows=[]
    for row in reader:
        if None in row or None in row.values():
            raise ValueError('A data row does not match its column header.')
        rows.append(row)
    return rows


def _uploaded_object(body, key):
    """Decode original JSON tokens before the browser can round or replace them."""
    raw_key = key + "_json"
    if raw_key in body:
        if key in body or not isinstance(body[raw_key], str):
            raise ValueError(f"Supply one {key} object or its original JSON text")
        value = numeric_json.loads(body[raw_key])
    else:
        value = body.get(key)
    if not isinstance(value, dict):
        raise ValueError(f"{key} must be a JSON object")
    return value


BOOLEAN_OPTIONS = {"pool_environments", "allow_sign_reversal", "material_ids_unavailable"}
ID_LIST_OPTIONS = {"source_material_ids"}


def _id_list(value, field):
    if not isinstance(value, list) or not value or any(not isinstance(x, str) or not x.strip() for x in value):
        raise ValueError(field + " must be a nonempty list of material IDs")
    ids = [x.strip() for x in value]
    if len(set(ids)) != len(ids):
        raise ValueError(field + " contains a duplicate material ID")
    return ids


def _calibration_ids(value):
    if not isinstance(value, dict) or not value:
        raise ValueError("calibration_material_ids must map each calibration environment to its material IDs")
    return {str(env): _id_list(ids, "calibration_material_ids[" + str(env) + "]") for env, ids in value.items()}


def _study_design(body):
    design = dict(_uploaded_object(body, "design"))
    expected = body.get("expected_source_environment")
    if expected is not None and design.get("source_environment") != expected:
        raise ValueError("Source environment differs from the uploaded design")
    overrides = body.get("design_overrides", {})
    if not isinstance(overrides, dict):
        raise ValueError("Invalid study design option")
    allowed = BOOLEAN_OPTIONS | ID_LIST_OPTIONS | {"primary_method", "calibration_material_ids"}
    unknown = set(overrides) - allowed
    if unknown:
        raise ValueError("Invalid study design option: " + ", ".join(sorted(map(str, unknown))))
    clean = {}
    for key, value in overrides.items():
        if key in BOOLEAN_OPTIONS:
            if not isinstance(value, bool):
                raise ValueError(key + " must be true or false")
            clean[key] = value
        elif key in ID_LIST_OPTIONS:
            clean[key] = _id_list(value, key)
        elif key == "calibration_material_ids":
            clean[key] = _calibration_ids(value)
        else:
            # The core refuses a name that is not a candidate of this design.
            if not isinstance(value, str) or not value.strip():
                raise ValueError("primary_method must be a model name")
            clean[key] = value.strip()
    design.update(clean)
    return design


def _require_material_column(rows, label):
    if not all("material_id" in row for row in rows):
        raise ValueError(label + " has no material_id column, so the supplied material IDs cannot be confirmed in the data")


def _verify_ids(design, source_rows, calibration_rows):
    """Supplied material IDs must exist in the uploaded tables; otherwise the run is refused."""
    if design.get("source_material_ids") is None and design.get("calibration_material_ids") is None:
        return
    if design.get("material_ids_unavailable") is True:
        raise ValueError("Material IDs were supplied and also declared unavailable; remove one")
    _require_material_column(source_rows, "Source table")
    _require_material_column(calibration_rows, "Calibration table")
    source_present = {str(row["material_id"]) for row in source_rows}
    calibration_present = {(str(row.get("environment", "")), str(row["material_id"])) for row in calibration_rows}
    missing = [mid for mid in design.get("source_material_ids") or [] if mid not in source_present]
    for env, ids in (design.get("calibration_material_ids") or {}).items():
        missing += [f"{env}:{mid}" for mid in ids if (env, mid) not in calibration_present]
    if missing:
        raise ValueError("Material IDs not found in the data: " + ", ".join(missing[:10]))


def _score_ids(body, replicates):
    ids = body.get("material_ids")
    if ids is None:
        return None
    if not isinstance(ids, dict) or not ids:
        raise ValueError("material_ids must map each replicate environment to its material IDs")
    clean = {str(env): _id_list(values, "material_ids[" + str(env) + "]") for env, values in ids.items()}
    _require_material_column(replicates, "Replicate table")
    present = {(str(row.get("environment", "")), str(row["material_id"])) for row in replicates}
    missing = [f"{env}:{mid}" for env, values in clean.items() for mid in values if (env, mid) not in present]
    if missing:
        raise ValueError("Replicate material IDs not found in the data: " + ", ".join(missing[:10]))
    return clean


def execute(path,body):
    if not WORKER.acquire(blocking=False):
        return {'error':'busy'},429
    try:
        if path=='/api/effect-transfer/project-baseline':
            from genotype_projection import project_baseline
            result = project_baseline(body.get('training_tsv'), body.get('genotypes_tsv'),
                                      body.get('roster_tsv'), body.get('markers'), body.get('precision_tsv'),
                                      body.get('source_effects_tsv'))
            return result,200
        import effect_transport
        if path=='/api/effect-transfer/train':
            source_rows,calibration_rows=records(body.get('source')),records(body.get('calibration'))
            design=_study_design(body)
            _verify_ids(design,source_rows,calibration_rows)
            model=effect_transport.train(source_rows,calibration_rows,design)
            return {'model':model},200
        if path=='/api/effect-transfer/predict':
            rows=effect_transport.predict(_uploaded_object(body,'model'),records(body.get('targets')))
            return {'predictions':rows},200
        if path=='/api/effect-transfer/score':
            replicates=records(body.get('replicates'))
            rows=effect_transport.score_replicates(_uploaded_object(body,'model'),replicates,_score_ids(body,replicates))
            return {'predictions':rows},200
        return {'error':'unknown operation'},404
    except (TypeError,ValueError,KeyError,ArithmeticError,csv.Error) as exc:
        return {'error':str(exc)},400
    finally:
        WORKER.release()
