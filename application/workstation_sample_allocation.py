"""Exact, bounded integer allocation for stratified simple random sampling."""
from fractions import Fraction
from heapq import heappop, heappush

from workstation_measurement_qc import exact, ids, name, schema


METHOD = "stratified_sample_allocation"
REFERENCES = [
    {"title": "Wright (2017), Exact optimal sample allocation: More efficient than Neyman",
     "url": "https://doi.org/10.1016/j.spl.2017.04.026"},
    {"title": "U.S. Census Bureau: Two Optimal Exact Sample Allocation Algorithms",
     "url": "https://www.census.gov/library/working-papers/2016/adrm/rrs2016-03.html"},
]
FORMULAS = [
    r"\widehat{\bar Y}_{\rm st}=\sum_h W_h\bar y_h,\qquad V=\sum_h W_h^2 S_h^2(1/n_h-1/N_h),\qquad W_h=N_h/\sum_j N_j",
    r"\Delta_h(k)=\frac{W_h^2 S_h^2}{k(k+1)},\qquad \ell_h\le n_h\le u_h,\quad \sum_h n_h=n",
]
FORMULA_CONTEXT = (
    "N_h: population size; n_h: planned sample count; W_h: population share; S_h: supplied planning SD. "
    "l_h and u_h: allowed bounds; Delta_h(k): variance decrease from increasing count k by one.",
    "S_h uses the declared common outcome unit. Planning variance and successive improvements use its square. Counts are individuals.",
    "Independent SRS without replacement within disjoint strata, fixed sample size, equal per-unit costs. "
    "Optimization is conditional on supplied planning SDs. It does not assign treatments or draw the sample.",
)
LOCALES = {
    "zh-Hans": ("分层抽样的整数分配", "已知各层人数和规划标准差，固定样本数如何分配？",
                "在可行整数上下界内，最小化分层总体均值的预计抽样方差。",
                "载入 JSON 示例或导入自己的人数、同单位标准差、各层上下界和总样本量。各层独立、不放回、每单位成本相同。"),
    "zh-Hant": ("分層抽樣的整數分配", "已知各層人數及規劃標準差，固定樣本數如何分配？",
                "在可行整數上下界內，最小化分層總體平均值的預計抽樣變異數。",
                "載入 JSON 範例或匯入各層人數、同單位標準差、上下界及總樣本量。各層獨立、不放回、每單位成本相同。"),
    "en": ("Integer allocation for stratified sampling", "How should a fixed sample size be allocated when stratum sizes and SDs are known?",
           "Minimize planning variance of the stratified population mean under integer bounds.",
           "Load the JSON example or import sizes, common-unit planning SDs, optional bounds, and the total sample count. Assumes equal costs and independent sampling without replacement."),
    "fr": ("Allocation entière par strate", "Comment répartir un effectif fixé entre les strates ?",
           "Minimisez la variance planifiée de la moyenne stratifiée sous contraintes entières.",
           "Indiquez les effectifs, écarts-types de planification, bornes et taille totale."),
    "es": ("Asignación entera por estrato", "¿Cómo distribuir una muestra fija entre estratos?",
           "Minimice la varianza prevista de la media estratificada con límites enteros.",
           "Indique tamaños, desviaciones de planificación, límites y tamaño total."),
    "eu-BI": ("Laginketa geruzatuaren esleipen osoa", "Nola banatu lagin finko bat geruzen artean?",
              "Minimizatu batezbesteko geruzatuaren plangintza-bariantza muga osoen barruan.",
              "Eman tamainak, desbideratze estandarrak, mugak eta guztizko lagin kopurua."),
    "ca": ("Assignació entera per estrat", "Com repartim una mostra fixa entre estrats?",
           "Minimitzeu la variància prevista de la mitjana estratificada amb límits enters.",
           "Indiqueu mides, desviacions de planificació, límits i mida total."),
}


def _integer(value, field, low, high):
    if type(value) is not int or not low <= value <= high:
        raise ValueError(f"{field} must be an integer in [{low}, {high}].")
    return value


def _priority(weight, n):
    return weight / (n * (n + 1))


def _allocate(weights, lower, upper, budget):
    counts = lower.copy()
    pending = []
    for i, n in enumerate(counts):
        if n < upper[i]:
            heappush(pending, (-_priority(weights[i], n), i))
    for _ in range(budget - sum(counts)):
        _, i = heappop(pending)
        counts[i] += 1
        if counts[i] < upper[i]:
            heappush(pending, (-_priority(weights[i], counts[i]), i))
    return counts


def _certificate(weights, counts, lower, upper):
    """Maximum possible one-unit exchange gain, with distinct donor and recipient."""
    removable = [(_priority(w, n - 1), i) for i, (w, n) in enumerate(zip(weights, counts)) if n > lower[i]]
    addable = [(_priority(w, n), i) for i, (w, n) in enumerate(zip(weights, counts)) if n < upper[i]]
    gain = max((benefit - cost for benefit, dest in addable for cost, src in removable if src != dest), default=None)
    if gain is None:
        return "fixed_by_bounds", None
    if gain > 0:
        raise ArithmeticError("Allocation failed the exact exchange certificate.")
    return ("multiple_optima" if gain == 0 else "unique_optimum"), str(gain)


def _variance_terms(weights, counts, sizes):
    return [w * (Fraction(1, n) - Fraction(1, N)) for w, n, N in zip(weights, counts, sizes)]


def _bounded_sum(terms):
    total = Fraction(0)
    for term in terms:
        total += term
        if total.denominator.bit_length() > 8192:
            raise ValueError("The variance calculation exceeds 8192 combined denominator bits.")
    return total


def run(payload, config):
    schema(payload, ("unit", "strata"))
    schema(config, ("sample_size",))
    unit = name(payload["unit"])
    budget = _integer(config["sample_size"], "sample_size", 1, 10000)
    strata = payload["strata"]
    if not isinstance(strata, list) or not 1 <= len(strata) <= 128:
        raise ValueError("Provide 1 through 128 disjoint strata.")
    for row in strata:
        schema(row, ("id", "N"), ("sd", "min_n", "max_n"))
    ids([row["id"] for row in strata], 128, "stratum IDs")
    strata = sorted(strata, key=lambda row: row["id"])
    labels, sizes, lower, upper, deviations = [], [], [], [], []
    for row in strata:
        label = row["id"]
        N = _integer(row["N"], f"{label}: N", 1, 10**12)
        lo = _integer(row.get("min_n", 1), f"{label}: min_n", 1, N)
        hi = _integer(row.get("max_n", N), f"{label}: max_n", lo, N)
        sd = None if row.get("sd") is None else exact(row["sd"])
        if sd is not None and (sd < 0 or N == 1 and sd != 0):
            raise ValueError(f"{label}: SD must be nonnegative (zero or omitted for a singleton census).")
        labels.append(label)
        sizes.append(N)
        lower.append(lo)
        upper.append(hi)
        deviations.append(sd)
    cap = sum(upper)
    if not sum(lower) <= budget <= cap:
        raise ValueError("Requested sample_size is not feasible under the submitted bounds.")
    for label, N, lo, hi, sd in zip(labels, sizes, lower, upper, deviations):
        if sd is None and max(lo, budget - (cap - hi)) < N:
            raise ValueError(f"{label}: a planning SD is required unless the stratum is forced to census.")

    population_size = sum(sizes)
    shares = [Fraction(N, population_size) for N in sizes]
    reference_weights = [share**2 for share in shares]
    weights = [w * (sd or Fraction(0))**2 for w, sd in zip(reference_weights, deviations)]
    selected = _allocate(weights, lower, upper, budget)
    reference = _allocate(reference_weights, lower, upper, budget)
    terms = _variance_terms(weights, selected, sizes)
    ref_terms = _variance_terms(weights, reference, sizes)
    variance, ref_variance = _bounded_sum(terms), _bounded_sum(ref_terms)
    decrease = _bounded_sum([ref_variance, -variance])
    optimality, exchange = _certificate(weights, selected, lower, upper)
    rows = [
        dict(id=label, N=N, n=n, proportional_reference_n=ref, min_n=lo, max_n=hi,
             planning_sd_exact=None if sd is None else str(sd), sampling_fraction_exact=str(Fraction(n, N)),
             variance_exact=str(v), proportional_reference_variance_exact=str(rv))
        for label, N, n, ref, lo, hi, sd, v, rv in zip(
            labels, sizes, selected, reference, lower, upper, deviations, terms, ref_terms)
    ]
    summary = dict(unit=unit, variance_unit=f"({unit})^2", population_size=population_size, sample_size=budget,
                   strata=len(rows), variance_exact=str(variance), proportional_reference_variance_exact=str(ref_variance),
                   variance_reduction_exact=str(decrease), optimality=optimality, max_exchange_gain_exact=exchange,
                   one_draw_non_census=[row["id"] for row in rows if row["n"] == 1 < row["N"]],
                   interpretation="The proportional reference optimizes the same bounds under an equal-SD assumption "
                   "and is scored using the supplied SDs. This is variance planning, conditional on those SDs.")
    return dict(summary=summary, tables=dict(allocation=rows))


WORKBENCH = {METHOD: dict(title_zh=LOCALES["zh-Hans"][0], title_en=LOCALES["en"][0],
    question=LOCALES["zh-Hans"][1], question_en=LOCALES["en"][1], scope=LOCALES["en"][2],
    inputs=[LOCALES["en"][3]], references=REFERENCES, formula=FORMULAS[0], formulae=FORMULAS[1:], run=run,
    example=dict(payload=dict(unit="cm", strata=[
        dict(id="upland", N=240, sd="3/2", min_n=2),
        dict(id="lowland", N=480, sd="0.75", min_n=2),
        dict(id="terrace", N=160, sd="2.25", min_n=2, max_n=20)]), config=dict(sample_size=60)))}
