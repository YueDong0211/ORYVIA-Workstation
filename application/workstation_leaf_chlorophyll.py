"""Bounded local web adapter for the same scientific leaf model used by the command line."""
import csv
import importlib.util
import io
import math
import threading
from functools import lru_cache
from pathlib import Path

MAX_BYTES = 2 * 1024 * 1024
MAX_ROWS = 10000
WORKER = threading.BoundedSemaphore(1)


@lru_cache(maxsize=1)
def science():
    path = Path(__file__).resolve().parent / "examples/leaf-chlorophyll/leaf_chlorophyll.py"
    spec = importlib.util.spec_from_file_location("oryvia_leaf_workstation_core", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def tabular(text, training):
    if not isinstance(text, str) or not text:
        raise ValueError("table")
    table = csv.DictReader(io.StringIO(text.lstrip("\ufeff"), newline=""), delimiter="\t", strict=True)
    header = table.fieldnames or []
    fields = ["id", "G", "R", "RE", "N"] + (["study", "species", "observed"] if training else [])
    if len(set(header)) != len(header) or not set(fields).issubset(header):
        raise ValueError("columns")
    rows = []
    for row in table:
        if len(rows) >= MAX_ROWS:
            raise ValueError("limit")
        if None in row or any(row[k] is None for k in fields):
            raise ValueError("columns")
        rows.append({name: row[name] for name in fields})
    if not rows:
        raise ValueError("table")
    if training and len({r["species"].strip().casefold() for r in rows}) > 200:
        raise ValueError("limit")
    if training and len({r["study"].strip() for r in rows}) > 100:
        raise ValueError("limit")
    return rows


def valid_model(model):
    if not isinstance(model, dict) or not isinstance(model.get("fits"), dict):
        return False
    def number(v):
        return type(v) in (float, int) and math.isfinite(v)
    if not number(model.get("mean")):
        return False
    fixed = model.get("selection") == "fixed-NDRE"
    if fixed and model.get("selected") != "NDRE":
        return False
    methods = (("NDRE", 1),) if fixed else (("NDRE", 1), ("CIre", 1), ("OLS3", 3), ("ridge3", 3))
    for method, n in methods:
        fit = model["fits"].get(method)
        if not isinstance(fit, dict) or not number(fit.get("mean")):
            return False
        for k in ("center","scale","coef","low","high"):
            v = fit.get(k)
            if not isinstance(v, list) or len(v) != n or not all(number(i) for i in v):
                return False
        if min(fit["scale"]) <= 0 or any(x>y for x,y in zip(fit["low"],fit["high"])):
            return False
    return True


def execute(path, payload):
    action = path.rpartition("/")[2]
    if action not in ("train","predict"):
        return {"error":"unknown"}, 404
    if not WORKER.acquire(blocking=False):
        return {"error":"busy"}, 429
    try:
        try:
            rows = tabular(payload.get("table"), action=="train")
        except (ValueError, csv.Error) as error:
            key = str(error)
            return {"error": key if key in ("limit","columns","table") else "table"}, 413 if key=="limit" else 400
        geometry = payload.get("geometry")
        if geometry not in ("free-leaf","white-backed","other"):
            return {"error":"geometry"}, 400
        core = science()
        if action == "train":
            selection = payload.get("selection", "adaptive")
            if selection not in ("adaptive", "fixed-NDRE"):
                return {"error":"selection"}, 400
            model = core.train_records(rows, geometry, selection)
            return {"model":model, "records":len(rows)}, 200
        model = payload.get("model")
        if not valid_model(model) or model.get("geometry") not in ("free-leaf","white-backed","other") or model.get("schema")!=core.SCHEMA or model.get("unit")!="ug/cm2" or model.get("selected") not in core.CANDIDATES:
            return {"error":"model"}, 400
        exploratory = payload.get("exploratory", False)
        if type(exploratory) is not bool:
            return {"error":"geometry"}, 400
        if not exploratory and (geometry == "other" or geometry != model["geometry"]):
            return {"error":"mismatch"}, 422
        predictions = core.predict_records(rows, model, geometry, exploratory=exploratory)
        return {"predictions":predictions, "selected":model["selected"], "records":len(predictions)}, 200
    except (KeyError,TypeError,ValueError,ArithmeticError) as error:
        return {"error":"data","detail":str(error)[:160]}, 400
    finally:
        WORKER.release()
