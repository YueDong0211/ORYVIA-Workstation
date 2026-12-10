"""Translate paired out-of-sample predictions to the workstation's grouped model comparison."""
from decimal import Decimal, localcontext
from fractions import Fraction

METRICS = {
    "absolute": ("mean absolute prediction error", lambda err: abs(err)),
    "squared": ("mean squared prediction error", lambda err: err * err),
    "brier": ("binary Brier score", lambda err: err * err),
}


def loss_text(value):
    """Keep exact decimal and rational differences inside the review engine's input limits."""
    from workstation_rsi import quantity
    ratio = str(value)
    if len(str(value.numerator)) <= 160 and len(str(value.denominator)) <= 160:
        return ratio
    with localcontext() as context:
        context.prec = 160
        decimal = Decimal(value.numerator) / Decimal(value.denominator)
        token = str(decimal.normalize())
    if Fraction(decimal) == value:
        try:
            if quantity(token) == value:
                return token
        except ValueError:
            pass
    raise ValueError("The exact loss exceeds the supported precision. Rescale all measurements and review margins consistently.")


def convert(data, config):
    from workstation_rsi import keys, label, quantity, unseal
    if config.get("input_format", "losses") == "losses":
        if set(config) - {"mode", "input_format"}:
            raise ValueError("Loss-table settings accept mode and input_format.")
        return data, {k:v for k,v in config.items() if k != "input_format"}
    keys(config, ["mode", "input_format", "metric", "outcome_unit"])
    if config["input_format"] != "predictions" or config["mode"] not in {"freeze", "evaluate"}:
        raise ValueError("Use predictions with freeze or evaluate.")
    metric = config["metric"]
    if not isinstance(metric, str) or metric not in METRICS:
        raise ValueError("Choose absolute, squared, or brier loss.")
    unit = label(config["outcome_unit"])
    if metric == "brier" and unit != "1":
        raise ValueError("Binary probabilities use outcome_unit=1.")
    loss_name, score = METRICS[metric]
    loss_unit = (f"({unit})^2" if unit != "1" else "1") if metric == "squared" else unit
    payload = dict(data)
    if config["mode"] == "freeze":
        if "loss_name" in data or "loss_unit" in data:
            raise ValueError("The metric and outcome unit define the loss scale.")
        payload.update(loss_name=loss_name, loss_unit=loss_unit)
    else:
        plan = unseal(data.get("plan"), "plan")
        if (plan["loss_name"], plan["loss_unit"]) != (loss_name, loss_unit):
            raise ValueError("Confirmation must use the same metric and measurement units as the frozen plan.")
    records = data.get("rows")
    if not isinstance(records, list) or not records:
        raise ValueError("Provide paired prediction rows with unit, group, observed and predictions.")
    rows = []
    for position, row in enumerate(records, 1):
        keys(row, ["unit", "group", "observed", "predictions"])
        try:
            observed = quantity(row["observed"])
        except ValueError as error:
            raise ValueError(f"Row {position}, observed ({row['unit']!r}): {error}") from None
        forecast = row["predictions"]
        if not isinstance(forecast, dict) or not forecast:
            raise ValueError("Each observed unit needs paired predictions from the named versions.")
        if metric == "brier" and observed not in (0, 1):
            raise ValueError("Binary Brier scoring requires a 0/1 observed outcome.")
        losses = {}
        for candidate, token in forecast.items():
            try:
                prediction = quantity(token)
                if metric == "brier" and not 0 <= prediction <= 1:
                    raise ValueError("A forecast probability must lie between zero and one.")
                losses[candidate] = loss_text(score(prediction - observed))
            except ValueError as error:
                raise ValueError(f"Row {position}, unit {row['unit']!r}, candidate {candidate!r}: {error}") from None
        rows.append({"unit":row["unit"],"group":row["group"],"losses":losses})
    payload["rows"] = rows
    return payload, {"mode":config["mode"]}

