"""Small, exact CART-style trees with nested whole-group validation."""
from collections import defaultdict
from dataclasses import dataclass
from decimal import Decimal, ROUND_FLOOR
from fractions import Fraction
from math import lcm

from workstation_measurement_qc import exact, ids, name, out, schema


METHOD = "grouped_decision_tree"
REFERENCES = [
    {"title": "Breiman et al., Classification and Regression Trees", "url": "https://doi.org/10.1201/9781315139470"},
    {"title": "Varma and Simon (2006), Bias in error estimation when using cross-validation for model selection",
     "url": "https://doi.org/10.1186/1471-2105-7-91"},
    {"title": "Scikit-learn: cross-validation on grouped data",
     "url": "https://scikit-learn.org/stable/modules/cross_validation.html#cross-validation-iterators-for-grouped-data"},
]
FORMULAS = [
    r"\hat y_A=s_A/|A|,\qquad \Delta=\frac{(n_R s_L-n_L s_R)^2}{(n_L+n_R)n_L n_R}",
    r"R=\frac{1}{|G|}\sum_{g\in G}\frac{1}{|g|}\sum_{i\in g}(y_i-\hat y_{i,-F(g)})^2,\qquad \mathrm{gain}=R_{\mathrm{mean}}-R_{\mathrm{tree}}",
]
FORMULA_CONTEXT = (
    "A: node's training rows; s_A: sum of their outcomes. L and R are children, n_L and n_R their row counts. "
    "G: evaluation groups. F(g): the entire outer fold containing group g.",
    "Predictions and split thresholds use the outcome and predictor units respectively. Squared loss and split gain "
    "use squared outcome units; binary leaf probabilities and Brier loss are dimensionless.",
    "Use numeric predictors available at prediction time and genuinely separable groups. Choose maximum depth on "
    "inner held-out groups. Squared error or Brier loss is evaluated on untouched outer groups. No causal interpretation.",
)
LOCALES = {
    "zh-Hans": ("分组验证决策树", "能否用已有特征预测新组的连续或二元结局？",
                "内层按组选择深度，外层在相同留出组比较树和训练均值。预测分裂不等于因果。",
                "载入 JSON 示例或导入自己的文件。每行需有 ID、独立组、数值特征及结局；注明特征和结局单位。二元结局用 0、1，单位填 1。"),
    "zh-Hant": ("分組驗證決策樹", "能否用既有特徵預測新組的連續或二元結果？",
                "內層按組選擇深度，外層在相同保留組比較樹和訓練平均值。預測分裂不等於因果。",
                "載入 JSON 範例或匯入自己的檔案。每列需有 ID、獨立組、數值特徵和結果，並註明單位。二元結果用 0、1，單位填 1。"),
    "en": ("Decision tree with group holdout", "Can numeric predictors predict a continuous or binary outcome in new groups?",
           "Select depth on inner groups and compare the tree with the training mean on identical outer groups. Splits describe prediction.",
           "Load the JSON example or import your own. Give unique IDs, independent groups, numeric predictors, outcomes and units. Use 0/1 and unit 1 for binary outcomes."),
    "fr": ("Arbre de décision validé par groupes", "Les prédicteurs numériques prédisent-ils le résultat dans de nouveaux groupes ?",
           "Sélection de la profondeur par groupes internes et comparaison à la moyenne sur les groupes réservés.",
           "Fournissez les identifiants, groupes indépendants, prédicteurs numériques, résultats et unités."),
    "es": ("Árbol de decisión validado por grupos", "¿Predicen las variables numéricas el resultado en grupos nuevos?",
           "Seleccione la profundidad en grupos internos y compare con la media en los grupos reservados.",
           "Indique identificadores, grupos independientes, predictores numéricos, resultados y unidades."),
    "eu-BI": ("Taldeka baliozkotutako erabaki-zuhaitza", "Zenbakizko aldagaiek talde berrietako emaitzak iragartzen dituzte?",
              "Aukeratu sakonera barne-taldeetan eta konparatu batezbestekoarekin kanpoko taldeetan.",
              "Eman identifikatzaileak, talde independenteak, zenbakizko aldagaiak, emaitzak eta unitateak."),
    "ca": ("Arbre de decisió validat per grups", "Els predictors numèrics prediuen el resultat en grups nous?",
           "Trieu la profunditat en grups interns i compareu amb la mitjana en grups reservats.",
           "Indiqueu identificadors, grups independents, predictors numèrics, resultats i unitats."),
}


def _settings(config):
    defaults = {"depths": [0, 1, 2, 3], "min_leaf": 2, "outer_folds": 3, "inner_folds": 2, "seed": 20261127}
    schema(config, (), tuple(defaults))
    settings = {**defaults, **config}
    depths = settings["depths"]
    if (not isinstance(depths, list) or not depths or any(type(d) is not int or not 0 <= d <= 5 for d in depths)
            or len(set(depths)) != len(depths)):
        raise ValueError("depths must be a nonempty list of distinct integers from 0 through 5.")
    for key, low, high in (("min_leaf", 1, 1200), ("outer_folds", 2, 5), ("inner_folds", 2, 5), ("seed", 0, 2**31 - 1)):
        value = settings[key]
        if type(value) is not int or not low <= value <= high:
            raise ValueError(f"{key} must be an integer in [{low}, {high}].")
    return {**settings, "depths": sorted(depths)}


def _rows(raw, width, observed):
    if not isinstance(raw, list) or len(raw) > 1200 or width * len(raw) > 12000:
        raise ValueError("Each tree matrix supports at most 1200 rows and 12000 cells.")
    fields = ("id", "x", "group", "y") if observed else ("id", "x")
    rows = []
    for row in raw:
        schema(row, fields)
        if not isinstance(row["x"], list) or len(row["x"]) != width:
            raise ValueError("Numeric predictor columns must match the declared feature order.")
        parsed = {"id": name(row["id"]), "x": tuple(map(exact, row["x"]))}
        if observed:
            parsed.update(group=name(row["group"]), y=exact(row["y"]))
        rows.append(parsed)
    if rows:
        ids([row["id"] for row in rows], 1200, "row IDs")
    return rows


@dataclass
class Node:
    prediction: Fraction
    n: int
    feature: int | None = None
    threshold: Fraction | None = None
    left: "Node | None" = None
    right: "Node | None" = None


def _split(rows, feature_order, min_leaf, total):
    """Compare exact gains by cross-multiplication, omitting the common node size."""
    best_num, best_den = 0, 1
    best = None
    n = len(rows)
    for feature in feature_order:
        ordered = sorted(rows, key=lambda row: row["x"][feature])
        prefix = 0
        for i, row in enumerate(ordered[:-1], start=1):
            prefix += row["scaled_y"]
            if i < min_leaf or n - i < min_leaf:
                continue
            a, b = row["x"][feature], ordered[i]["x"][feature]
            if a == b:
                continue
            num, den = (n * prefix - i * total)**2, i * (n - i)
            if num * best_den > best_num * den:
                best_num, best_den = num, den
                best = (feature, i, a, b, ordered)
    if best is None:
        return None
    feature, i, a, b, ordered = best
    return feature, (a + b) / 2, ordered[:i], ordered[i:]


def _fit(rows, depth, feature_order, min_leaf, scale):
    total = sum(row["scaled_y"] for row in rows)
    node = Node(Fraction(total, len(rows) * scale), len(rows))
    if depth and len(rows) >= 2 * min_leaf:
        split = _split(rows, feature_order, min_leaf, total)
        if split:
            node.feature, node.threshold, left, right = split
            node.left = _fit(left, depth - 1, feature_order, min_leaf, scale)
            node.right = _fit(right, depth - 1, feature_order, min_leaf, scale)
    return node


def _predict(node, x, max_depth):
    for _ in range(max_depth):
        if node.feature is None:
            break
        node = node.left if x[node.feature] <= node.threshold else node.right
    return node.prediction


def _node_rows(node, features, index=1, depth=0):
    record = dict(node=index, depth=depth, n_train=node.n, prediction_exact=str(node.prediction),
                  feature_id=None, feature_unit=None, threshold_exact=None, left=None, right=None)
    if node.feature is not None:
        feature = features[node.feature]
        record.update(feature_id=feature["id"], feature_unit=feature["unit"], threshold_exact=str(node.threshold),
                      left=2 * index, right=2 * index + 1)
    yield record
    if node.feature is not None:
        yield from _node_rows(node.left, features, record["left"], depth + 1)
        yield from _node_rows(node.right, features, record["right"], depth + 1)


def _splits(rows, count, seed):
    from phenotype_validation import _folds

    for test in _folds(len(rows), [row["group"] for row in rows], "group", count, seed):
        indices = set(test)
        yield [row for i, row in enumerate(rows) if i not in indices], [rows[i] for i in test]


def _mean(values):
    return sum(values) / len(values)


def _group_mse(rows, predictions):
    losses = defaultdict(list)
    for row, pred in zip(rows, predictions):
        losses[row["group"]].append((row["y"] - pred)**2)
    return {group: _mean(errors) for group, errors in losses.items()}


def _plot_losses(tree, baseline):
    peak = max(*tree.values(), *baseline.values())
    power = Decimal(out(peak, ROUND_FLOOR)).adjusted() if peak else 0
    divisor = Fraction(10)**power

    def coordinate(loss):
        plotted = float(loss / divisor)
        return plotted if plotted or not loss else None

    points = [dict(group=group, tree=coordinate(tree[group]), baseline=coordinate(baseline[group]))
              for group in sorted(tree)]
    return dict(power10=power, points=points)


def _tune(rows, settings, build, scope, scores):
    depths = settings["depths"]
    held_out = {depth: {} for depth in depths}
    for train, test in _splits(rows, settings["inner_folds"], settings["seed"]):
        tree = build(train, depths[-1])
        for depth in depths:
            held_out[depth].update(_group_mse(test, [_predict(tree, row["x"], depth) for row in test]))
    risks = {depth: _mean(list(groups.values())) for depth, groups in held_out.items()}
    selected = min(depths, key=lambda depth: (risks[depth], depth))
    scores.extend(dict(scope=scope, depth=depth, group_mse_exact=str(risks[depth]), selected=depth == selected)
                  for depth in depths)
    return selected


def run(payload, config):
    schema(payload, ("features", "rows", "unit", "task"), ("prediction_rows",))
    settings = _settings(config)
    unit, task = name(payload["unit"]), payload["task"]
    if task not in ("regression", "binary") or task == "binary" and unit != "1":
        raise ValueError("task must be regression or binary; binary outcomes use dimensionless unit '1'.")
    features = payload["features"]
    if not isinstance(features, list) or not 1 <= len(features) <= 24:
        raise ValueError("Declare between 1 and 24 predictors.")
    for feature in features:
        schema(feature, ("id", "unit"))
        name(feature["unit"])
    feature_names = ids([v["id"] for v in features], 24, "predictor IDs")
    features_in_order = sorted(range(len(features)), key=feature_names.__getitem__)
    rows = _rows(payload["rows"], len(features), observed=True)
    new = _rows(payload.get("prediction_rows", []), len(features), observed=False)
    if {row["id"] for row in new} & {row["id"] for row in rows}:
        raise ValueError("New prediction IDs must be distinct from the fitted rows.")
    groups = {row["group"] for row in rows}
    if not 3 <= len(groups) <= 40:
        raise ValueError("Group holdout requires 3 to 40 independent groups and enough groups inside each outer split.")
    if task == "binary" and any(row["y"] not in (0, 1) for row in rows):
        raise ValueError("Binary outcomes must be exactly 0 or 1.")

    # This common denominator only changes representation; it cannot change any fit or split.
    scale = 1
    for row in rows:
        scale = lcm(scale, row["y"].denominator)
        if scale.bit_length() > 3072:
            raise ValueError("The combined exact outcome scale exceeds 3072 denominator bits.")
    for row in rows:
        row["scaled_y"] = row["y"].numerator * (scale // row["y"].denominator)

    def build(train, depth):
        return _fit(train, depth, features_in_order, settings["min_leaf"], scale)

    folds, scores, predictions, group_loss = [], [], [], []
    tree_risks, mean_risks = {}, {}
    for fold, (train, test) in enumerate(_splits(rows, settings["outer_folds"], settings["seed"]), start=1):
        depth = _tune(train, settings, build, f"outer_{fold}", scores)
        tree = build(train, depth)
        pred = [_predict(tree, row["x"], depth) for row in test]
        base = tree.prediction
        tree_losses = _group_mse(test, pred)
        mean_losses = _group_mse(test, [base] * len(test))
        tree_risks.update(tree_losses)
        mean_risks.update(mean_losses)
        folds.append(dict(fold=fold, selected_depth=depth, train_n=len(train), test_n=len(test),
                          train_groups=sorted({row["group"] for row in train}), test_groups=sorted(tree_losses),
                          train_events=sum(row["y"] == 1 for row in train) if task == "binary" else None))
        group_loss.extend(dict(group=g, fold=fold, tree_loss_exact=str(tree_losses[g]), baseline_loss_exact=str(mean_losses[g]),
                               loss_gain_exact=str(mean_losses[g] - tree_losses[g])) for g in sorted(tree_losses))
        predictions.extend(dict(id=row["id"], group=row["group"], fold=fold, outcome_exact=str(row["y"]),
                                prediction_exact=str(p), baseline_exact=str(base)) for row, p in zip(test, pred))

    final_depth = _tune(rows, settings, build, "full_data", scores)
    final_tree = build(rows, final_depth)
    tree_loss = _mean(list(tree_risks.values()))
    baseline_loss = _mean(list(mean_risks.values()))
    summary = dict(task=task, metric="brier" if task == "binary" else "mse", unit=unit,
                   loss_unit="1" if task == "binary" else f"({unit})^2", input_rows=len(rows), groups=len(groups),
                   final_depth=final_depth, tree_loss_exact=str(tree_loss), baseline_loss_exact=str(baseline_loss),
                   loss_gain_exact=str(baseline_loss - tree_loss), settings=settings,
                   interpretation="Outer scores evaluate the selection procedure on held-out groups, with equal group weights. "
                   "The full-data tree and its new predictions were not scored on those rows as an external validation.")
    tables = dict(group_losses=group_loss, tree_nodes=list(_node_rows(final_tree, features)), tree_folds=folds,
                  tree_depth_scores=scores, outer_predictions=predictions)
    if new:
        tables["new_predictions"] = [dict(id=row["id"], prediction_exact=str(_predict(final_tree, row["x"], final_depth))) for row in new]
    return dict(summary=summary, tables=tables, loss_plot=_plot_losses(tree_risks, mean_risks))


def example():
    offsets = {"site-1": "-0.5", "site-2": "0", "site-3": "0.5",
               "site-4": "-0.5", "site-5": "0", "site-6": "0.5"}
    rows = [dict(id=f"{group}-{x}", group=group, x=[x], y=str(exact(delta) + (8 if x > 0 else 4)))
            for group, delta in offsets.items() for x in (-2, -1, 1, 2)]
    return dict(payload=dict(task="regression", unit="cm", features=[dict(id="sensor", unit="V")], rows=rows,
                             prediction_rows=[dict(id="future-a", x=["3/2"])]),
                config=dict(depths=[0, 1, 2, 3], min_leaf=2, outer_folds=3, inner_folds=2, seed=20261127))


WORKBENCH = {METHOD: dict(title_zh=LOCALES["zh-Hans"][0], title_en=LOCALES["en"][0],
    question=LOCALES["zh-Hans"][1], question_en=LOCALES["en"][1], scope=LOCALES["en"][2],
    inputs=[LOCALES["en"][3]], references=REFERENCES, formula=FORMULAS[0], formulae=FORMULAS[1:],
    run=run, example=example())}
