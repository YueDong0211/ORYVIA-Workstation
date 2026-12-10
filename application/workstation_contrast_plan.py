"""Find the cheapest set of collection blocks that makes a target estimable."""
from fractions import Fraction
from math import lcm

from workstation_measurement_qc import exact, ids, name, schema


METHOD = "contrast_support_plan"
REFERENCES = [{
    "title": "Searle (1965), Additional Results Concerning Estimable Functions and Generalized Inverse Matrices",
    "url": "https://doi.org/10.1111/j.2517-6161.1965.tb00608.x",
}]
FORMULAS = [
    r"c^{\mathsf T}\beta\ \mathrm{estimable}\iff \exists\lambda:\ A_S^{\mathsf T}\lambda=c;\qquad \exists v:\ A_Sv=0,\ c^{\mathsf T}v=1\ \mathrm{certifies\ failure}",
    r"C_*=\min_{S\subseteq\mathcal B:\,c\in\mathrm{row}(A_S)}\ \sum_{b\in S}C_b;\qquad g_b(S)=\frac{\operatorname{rank}(A_{S\cup\{b\}})-\operatorname{rank}(A_S)}{C_b}",
]
FORMULA_CONTEXT = (
    "A_S stacks the observed design and rows of selected blocks S. c is the target contrast; "
    "lambda is a row-weight certificate; v is an indistinguishable coefficient direction. C_b is a block cost; "
    "g_b is the greedy comparator's marginal rank gain per cost unit.",
    "Row values and the target must use the submitted model coding. Costs and budget use one declared integer cost unit.",
    "Fixed linear mean model and a fixed, jointly compatible menu with positive additive costs. "
    "Exact estimability does not establish precision, causal identification, or future availability.",
)
LOCALES = {
    "zh-Hans": ("高阶对比的最低成本补测", "哪些可补测组能以最低成本让指定对比可估计？",
                "检查目标对比而非要求全设计满秩。输出精确证书，并与按秩增益选组的基线比较。",
                "提供同一列编码的现有设计、目标对比、候选组设计行、整数成本及预算，无需结局。"),
    "zh-Hant": ("高階對比的最低成本補測", "哪些可補測組能以最低成本讓指定對比可估計？",
                "檢查目標對比，輸出精確證書，並與依秩增益選組的基線比較。",
                "提供同一欄位編碼的現有設計、目標對比、候選組設計列、整數成本及預算，無須結果。"),
    "en": ("Minimum-cost measurements for an estimable contrast", "Which collection blocks make the target contrast estimable at minimum cost?",
           "Check the target direction, certify the result and compare with greedy rank gain.",
           "Supply the design, target contrast and candidate block rows in the same column coding, plus integer costs and budget. No outcomes are needed."),
    "fr": ("Mesures à coût minimal pour un contraste estimable", "Quels blocs rendent le contraste estimable au moindre coût ?",
           "Certifiez le contraste et comparez le coût au choix glouton par gain de rang.",
           "Indiquez le plan, le contraste, les lignes candidates, les coûts entiers et le budget."),
    "es": ("Mediciones de coste mínimo para un contraste estimable", "¿Qué bloques permiten estimar el contraste al menor coste?",
           "Certifique el contraste y compare con la selección voraz por ganancia de rango.",
           "Indique el diseño, el contraste, los bloques candidatos, los costes enteros y el presupuesto."),
    "eu-BI": ("Kontraste estimagarrirako kostu txikieneko neurketak", "Zein blokek egiten dute kontrastea estimagarri kostu txikienean?",
               "Egiaztatu kontrastea eta alderatu heina handitzen duen hautapenarekin.",
               "Eman diseinua, kontrastea, blokeetako errenkadak, zenbaki osoko kostuak eta aurrekontua."),
    "ca": ("Mesures de cost mínim per a un contrast estimable", "Quins blocs fan estimable el contrast al menor cost?",
           "Certifiqueu el contrast i compareu amb la selecció voraç per guany de rang.",
           "Indiqueu el disseny, el contrast, els blocs candidats, els costos enters i el pressupost."),
}


def _vector(raw, width):
    if not isinstance(raw, list) or len(raw) != width:
        raise ValueError("Each design row and the target must match the declared columns.")
    row = tuple(map(exact, raw))
    denominator = lcm(*(v.denominator for v in row))
    largest = max(abs(v.numerator) * (denominator // v.denominator) for v in row)
    if max(denominator.bit_length(), largest.bit_length()) > 256:
        raise ValueError("A design row or the target exceeds 256 bits on its common exact scale.")
    return row


def _rows(raw, width, block=None):
    if not isinstance(raw, list) or len(raw) > 128:
        raise ValueError("Supply a design row list, with at most 128 rows in total.")
    return [((block, i), _vector(row, width)) for i, row in enumerate(raw, start=1)]


def _integer(value, field, minimum, maximum):
    if type(value) is not int or not minimum <= value <= maximum:
        raise ValueError(f"{field} must be an integer in [{minimum}, {maximum}].")
    return value


def _reduce(vector, basis):
    residual = list(vector)
    factors = []
    for pivot, row in basis:
        factor = residual[pivot]
        if factor:
            residual = [x - factor * y for x, y in zip(residual, row)]
            factors.append((pivot, factor))
    return residual, factors


def _extend(basis, rows, weights=None):
    """Keep echelon rows; optionally record each pivot row's original-row weights."""
    for key, row in rows:
        if len(basis) == len(row):
            break
        residual, factors = _reduce(row, basis)
        pivot = next((j for j, value in enumerate(residual) if value), None)
        if pivot is None:
            continue
        scale = residual[pivot]
        basis = sorted([*basis, (pivot, tuple(x / scale for x in residual))])
        if weights is not None:
            source = {key: Fraction(1)}
            for earlier, factor in factors:
                for origin, weight in weights[earlier].items():
                    source[origin] = source.get(origin, 0) - factor * weight
            weights[pivot] = {origin: weight / scale for origin, weight in source.items() if weight}
    return basis


def _estimable(basis, target):
    return len(basis) == len(target) or not any(_reduce(target, basis)[0])


def _plans(blocks, observed, target, budget):
    def visit(basis, start, chosen, cost):
        yield dict(blocks=list(chosen), cost=cost, rank=len(basis), within_budget=cost <= budget,
                   target_estimable=_estimable(basis, target))
        for i in range(start, len(blocks)):
            key, extra, rows = blocks[i]
            yield from visit(_extend(basis, rows), i + 1, (*chosen, key), cost + extra)

    return list(visit(observed, 0, (), 0))


def _greedy(basis, blocks, target):
    """Same target stop rule; choose positive marginal rank gain per unit cost."""
    remaining = list(blocks)
    selected, cost = [], 0
    while not _estimable(basis, target):
        choices = []
        for i, (_, extra, rows) in enumerate(remaining):
            extended = _extend(basis, rows)
            gain = len(extended) - len(basis)
            if gain:
                choices.append((Fraction(gain, extra), -extra, -i, extended))
        if not choices:
            return [], None
        _, _, index, basis = max(choices)
        key, extra, _ = remaining.pop(-index)
        selected.append(key)
        cost += extra
    return selected, cost


def _target_weights(target, rows):
    weights = {}
    residual, factors = _reduce(target, _extend([], rows, weights))
    assert not any(residual)
    original = {}
    for pivot, factor in factors:
        for key, weight in weights[pivot].items():
            original[key] = original.get(key, 0) + factor * weight
    return [dict(block=key[0], row=key[1], weight_exact=str(original[key]))
            for key, _ in rows if original.get(key)]


def _null_direction(target, basis, columns):
    residual, _ = _reduce(target, basis)
    free = next(i for i, value in enumerate(residual) if value)
    v = [Fraction(0)] * len(target)
    v[free] = 1 / residual[free]
    for pivot, row in reversed(basis):
        v[pivot] = -sum(a * b for a, b in zip(row, v))
    return [dict(column=column, direction_exact=str(value)) for column, value in zip(columns, v)]


def run(payload, config):
    schema(payload, ("columns", "target", "observed", "blocks", "cost_unit"))
    schema(config, ("budget",))
    columns = ids(payload["columns"], 10, "design columns")
    width = len(columns)
    target = _vector(payload["target"], width)
    if not any(target):
        raise ValueError("Declare a nonzero target contrast.")
    cost_unit = name(payload["cost_unit"])
    budget = _integer(config["budget"], "budget", 0, 10**10)
    observed = _rows(payload["observed"], width)
    raw = payload["blocks"]
    if not isinstance(raw, list) or len(raw) > 10:
        raise ValueError("Supply at most 10 jointly compatible candidate collection blocks.")
    for block in raw:
        schema(block, ("id", "cost", "rows"))
    if raw:
        ids([block["id"] for block in raw], 10, "block IDs")
    blocks = [(block["id"], _integer(block["cost"], "block cost", 1, 10**9), _rows(block["rows"], width, block["id"]))
              for block in sorted(raw, key=lambda b: b["id"])]
    if any(not rows for _, _, rows in blocks) or len(observed) + sum(len(rows) for _, _, rows in blocks) > 128:
        raise ValueError("Candidate blocks must be nonempty, with at most 128 design rows in total.")

    basis = _extend([], observed)
    plans = _plans(blocks, basis, target, budget)
    available = sorted((plan for plan in plans if plan["target_estimable"]),
                       key=lambda plan: (plan["cost"], len(plan["blocks"]), plan["blocks"]))
    greedy, greedy_cost = _greedy(basis, blocks, target) if available else ([], None)
    selected = available[0] if available else None
    total_rows = [row for _, _, rows in blocks for row in rows]
    full_basis = _extend(basis, total_rows)
    tables = dict(candidate_plans=plans)
    if selected is None:
        decision = "unavailable_in_menu"
        tables["null_direction"] = _null_direction(target, full_basis, columns)
    else:
        additional = [row for block, _, rows in blocks if block in selected["blocks"] for row in rows]
        tables["target_weights"] = _target_weights(target, [*observed, *additional])
        decision = ("already_estimable" if not additional else
                    "within_budget" if selected["within_budget"] else "above_budget")
    minimum = selected["cost"] if selected is not None else None
    summary = dict(decision=decision, cost_unit=cost_unit, budget=budget, columns=width,
                   observed_rank=len(basis), full_menu_rank=len(full_basis),
                   selected_rank=selected["rank"] if selected is not None else None,
                   selected_blocks=selected["blocks"] if selected is not None else [],
                   minimum_cost=minimum, greedy_blocks=greedy, greedy_cost=greedy_cost,
                   tied_minimum_plans=sum(plan["cost"] == minimum for plan in available),
                   enumerated_plans=len(plans),
                   interpretation="The exact certificate applies to the submitted mean model and collection menu. "
                                  "Check sampling variance and independent replication separately.")
    return dict(summary=summary, tables=tables)


WORKBENCH = {METHOD: dict(
    title_zh=LOCALES["zh-Hans"][0], title_en=LOCALES["en"][0],
    question=LOCALES["zh-Hans"][1], question_en=LOCALES["en"][1], scope=LOCALES["en"][2],
    inputs=[LOCALES["en"][3]], references=REFERENCES, formula=FORMULAS[0], formulae=FORMULAS[1:], run=run,
    example=dict(payload=dict(
        columns=["intercept", "x", "x2", "x3", "batch"], target=[0, 0, 0, 1, 0],
        observed=[[1, 0, 0, 0, 0], [1, 1, 1, 1, 0]], cost_unit="staff hours",
        blocks=[
            dict(id="level-2", cost=3, rows=[[1, 2, 4, 8, 0]]),
            dict(id="level-3", cost=3, rows=[[1, 3, 9, 27, 0]]),
            dict(id="same-level-new-batch", cost=1, rows=[[1, 0, 0, 0, 1]]),
        ]), config=dict(budget=6)))}
