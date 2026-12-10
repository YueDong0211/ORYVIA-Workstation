"""Compare frozen, moment-matched count laws on independent held-out observations."""
from collections import defaultdict
from decimal import Decimal, localcontext
from fractions import Fraction
from functools import lru_cache
import math

import numpy as np
from scipy import special


METHOD = "count_shape_diagnostics"
REFERENCES = [
    dict(title="Lambert, Zero-inflated Poisson regression", url="https://www.stat.cmu.edu/technometrics/90-00/vol-34-01/v3401001.pdf"),
    dict(title="Cameron and Trivedi, Regression-based tests for overdispersion", url="https://doi.org/10.1016/0304-4076(90)90014-K"),
    dict(title="Gneiting and Raftery, Strictly proper scoring rules", url="https://doi.org/10.1198/016214506000001437"),
]
FORMULAS = [
    r"\hat\mu=\bar y_{\rm train},\quad\hat\phi=(s^2_{\rm train}-\hat\mu)/\hat\mu^2,\quad \mathrm{Var}(Y)=\mu+\phi\mu^2",
    r"r_{\rm NB}=1/\phi,\ p_{\rm NB}=1/(1+\mu\phi);\quad \pi_{\rm ZIP}=\phi/(1+\phi),\ \lambda_{\rm ZIP}=\mu(1+\phi)",
    r"P_{\rm NB}(0)=(1+\mu\phi)^{-1/\phi},\quad P_{\rm ZIP}(0)=\pi+(1-\pi)e^{-\lambda}",
    r"E_{\rm NB}[(Y)_3]=\mu^3(1+\phi)(1+2\phi),\quad E_{\rm ZIP}[(Y)_3]=\mu^3(1+\phi)^2",
    r"d_i=\log p_{\rm ZIP}(y_i)-\log p_{\rm NB}(y_i),\quad \widehat{\Delta}=\sum_s (n_s/N)\bar d_s",
]
CONTEXT = [
    "Use unfiltered integer counts with recorded zeros and one observation per independent unit. Split train and test before examining outcomes.",
    "Match exposure within each predefined group. Report zero and tail frequencies as probabilities, third factorial moments in count products, and log scores in natural logarithms per held-out observation.",
    "The comparison describes predictive distributions under the submitted measurement protocol. A better score cannot establish structural zeros, a genetic mechanism or a background-corrected count.",
]
LOCALES = {
    "zh-Hans": ("计数分布与零值", "两种具有相同均值和方差的模型，哪种更符合留出计数？", "核对零值、尾部、三阶阶乘矩和整体预测。", "提交未截断的计数、独立观测编号、训练和留出标记，并预先指定尾阈值。"),
    "zh-Hant": ("計數分布與零值", "兩種均值與變異數相同的模型，何者更符合保留計數？", "檢查零值、尾端、三階階乘矩及整體預測。", "提供未截斷計數、獨立觀測編號、訓練與測試標記，並預定尾端門檻。"),
    "en": ("Count distributions and zeros", "Which of two distributions with the same mean and variance predicts held-out counts better?", "Compare zeros, tails, third factorial moments and log scores.", "Supply untruncated counts, independent unit IDs, train/test roles and a prespecified tail threshold."),
    "fr": ("Distribution des comptages", "Quel modèle de même moyenne et variance prédit le mieux les comptages réservés ?", "Comparer les zéros, la queue, le troisième moment factoriel et les scores logarithmiques.", "Fournir les comptages non tronqués, les unités indépendantes, les lots d’apprentissage et de test, et un seuil fixé à l’avance."),
    "es": ("Distribución de los recuentos", "¿Qué modelo con igual media y varianza predice mejor los recuentos reservados?", "Compara ceros, colas, tercer momento factorial y puntuación logarítmica.", "Incluye recuentos sin truncar, unidades independientes, grupos de entrenamiento y prueba y un umbral predefinido."),
    "ca": ("Distribució dels recomptes", "Quin model amb la mateixa mitjana i variància prediu millor els recomptes reservats?", "Compara zeros, cues, tercer moment factorial i puntuació logarítmica.", "Calen recomptes sense truncar, unitats independents, grups d’entrenament i prova i un llindar predefinit."),
    "eu-BI": ("Zenbaketen banaketa", "Batezbesteko eta bariantza bereko zein ereduk aurreikusten ditu hobeto probako zenbaketak?", "Konparatu zeroak, isatsak, hirugarren momentu faktoriala eta puntuazio logaritmikoa.", "Eman iragazi gabeko zenbaketak, unitate independenteak, entrenamendu eta proba taldeak eta aurrez ezarritako atalasea."),
}
MAX_COUNT = 2**53 - 1


def _label(value, field):
    if not isinstance(value, str) or not value.strip() or len(value) > 256:
        raise ValueError(f"{field} must be a nonempty label of at most 256 characters.")
    return value.strip()


def _integer(value, field, minimum):
    if type(value) not in (int, float) or not minimum <= value <= MAX_COUNT or int(value) != value:
        raise ValueError(f"{field} must be an exact integer between {minimum} and {MAX_COUNT}.")
    return int(value)


def _parse(payload, config):
    fields = {"trait", "unit", "observations"}
    if not isinstance(payload, dict) or not fields.issubset(payload) or set(payload) - fields - {"observation_scheme"}:
        raise ValueError("Supply trait, unit and observations. The optional observation_scheme is complete_counts.")
    if payload.get("observation_scheme", "complete_counts") != "complete_counts":
        raise ValueError("This comparison requires complete counts including zeros. Truncated or censored measurements need their own observation likelihood.")
    trait = _label(payload["trait"], "trait")
    unit = _label(payload["unit"], "unit")
    if not isinstance(config, dict) or set(config) - {"exposure_mode", "tail_threshold"}:
        raise ValueError("Unknown count-distribution setting.")
    threshold = _integer(config.get("tail_threshold"), "tail_threshold", 1)
    mode = config.get("exposure_mode", "common")
    if mode not in ("common", "exact_strata"):
        raise ValueError("Use common or exact_strata exposure matching.")
    rows = payload["observations"]
    if not isinstance(rows, list) or not rows:
        raise ValueError("At least one observation is required.")
    groups = defaultdict(lambda: {"train": [], "test": []})
    ids, units, exposures, presence = set(), set(), set(), set()
    for row in rows:
        if not isinstance(row, dict) or set(row) - {"id", "independent_unit", "role", "group", "count", "exposure"}:
            raise ValueError("Unknown count observation field.")
        row_id = _label(row.get("id"), "id")
        donor = _label(row.get("independent_unit", row_id), "independent_unit")
        if row_id in ids or donor in units:
            raise ValueError("Use one observation per independent unit, with no units shared across train and test.")
        ids.add(row_id)
        units.add(donor)
        role = row.get("role")
        if role not in ("train", "test"):
            raise ValueError("Each observation requires role train or test.")
        count = _integer(row.get("count"), "count", 0)
        presence.add(("exposure" in row, "independent_unit" in row, "group" in row))
        value = row.get("exposure", 1)
        if type(value) not in (int, float) or value <= 0 or (type(value) is float and not math.isfinite(value)):
            raise ValueError("Exposure must be positive and finite.")
        exposure = Decimal(str(value))
        group = _label(row.get("group", "all"), "group")
        exposures.add(exposure)
        groups[group, exposure][role].append(count)
    if len(presence) != 1:
        raise ValueError("Specify exposure, group and independent_unit consistently for all observations.")
    if mode == "common" and len(exposures) != 1:
        raise ValueError("Different exposures require exact_strata matching or a separate exposure model.")
    return trait, unit, threshold, mode, groups


def _training_moments(y):
    n, total = len(y), sum(y)
    mu = Fraction(total, n)
    variance = Fraction(n * sum(v*v for v in y) - total*total, n*(n-1))
    phi = (variance-mu)/(mu*mu) if total else None
    return mu, variance, phi


def _as_decimal(f):
    return Decimal(f.numerator) / Decimal(f.denominator)


def _lgamma_decimal(z):
    # Stirling expansion after recurrence; used only when large terms cancel.
    c = Decimal(0)
    while z < 40:
        c -= z.ln()
        z += 1
    u = 1/z
    correction = u*(Decimal(1)/12 + u*u*(-Decimal(1)/360 + u*u*(Decimal(1)/1260 + u*u*(-Decimal(1)/1680 + u*u/1188))))
    half_log_2pi = Decimal("0.9189385332046727417803297364056176398613974736377834")
    return (z-Decimal("0.5"))*z.ln()-z+half_log_2pi+correction+c


def _large_logpmf(k, mean, phi):
    with localcontext() as c:
        c.prec = max(65, len(str(phi.denominator)) + 40 if phi else 65)
        m, n = _as_decimal(mean), Decimal(k)
        if not phi:
            return float(n*m.ln()-m-_lgamma_decimal(n+1))
        r = 1/_as_decimal(phi)
        return float(_lgamma_decimal(n+r)-_lgamma_decimal(r)-_lgamma_decimal(n+1)
                     + n*(m/(m+r)).ln() + r*(r/(m+r)).ln())


def _poisson_log(k, mean):
    m = float(mean)
    if k > 1_000_000:
        return _large_logpmf(k, mean, None)
    return float(special.xlogy(k, m) - m - special.gammaln(k+1))


def _law(name, mu, phi, threshold):
    m, f = float(mu), float(phi)
    if name == "Poisson":
        def logpmf(k):
            return _poisson_log(k, mu)
        third, tail = m**3, special.gammainc(threshold, m)
    elif name == "NB":
        r = 1/f
        q = m*f/(1+m*f)
        p = 1/(1+m*f)
        def logpmf(k):
            if not k:
                return -math.log1p(m*f)/f
            if k > 1_000_000 or (r > 1e5 and k > 100):
                return _large_logpmf(k, mu, phi)
            if r > 1e5:
                extra = math.fsum(math.log1p(j*f) for j in range(k))
                return extra + k*(math.log(m)-math.log1p(m*f))-math.lgamma(k+1)-math.log1p(m*f)/f
            return float(-math.log(k)-special.betaln(k, r)+k*math.log(q)-r*math.log1p(m*f))
        tail = special.betainc(threshold, r, q) if q <= .5 else special.betaincc(r, threshold, p)
        third = m**3*(1+f)*(1+2*f)
    else:
        active_mean = mu*(1+phi)
        active = float(active_mean)
        log_active = -math.log1p(f)
        def logpmf(k):
            if not k:
                return float(np.logaddexp(math.log(f)+log_active, -active+log_active))
            return log_active+_poisson_log(k, active_mean)
        tail = math.exp(log_active)*special.gammainc(threshold, active)
        third = m**3*(1+f)**2
    return lru_cache(maxsize=4096)(logpmf), float(third), float(tail)


def _stratum(group, exposure, splits, threshold):
    train, test = splits["train"], splits["test"]
    key = {"group": group, "exposure": format(exposure, "f")}
    base = dict(key, train_n=len(train), test_n=len(test), eligible_for_comparison=False)
    moments = []
    if test:
        base.update(observed_zero_count=test.count(0), observed_tail_count=sum(k >= threshold for k in test),
                    observed_zero_frequency=test.count(0)/len(test),
                    observed_tail_frequency=sum(k >= threshold for k in test)/len(test),
                    observed_third_factorial=sum(k*(k-1)*(k-2) for k in test)/len(test))
    if len(train) < 2:
        return dict(base, status="insufficient_training_units"), moments, []
    mu, variance, phi = _training_moments(train)
    base.update(training_mean=float(mu), training_variance=float(variance),
                training_excess_dispersion=float(phi) if phi is not None else None)
    if not test:
        return dict(base, status="no_test_units"), moments, []
    if mu == 0:
        impossible = sum(k > 0 for k in test)
        moments.append(dict(key, model="Poisson boundary", expected_zero=1., expected_tail=0.,
                            expected_third_factorial=0., mean_log_score=None if impossible else 0.,
                            support_violations=impossible))
        return dict(base, status="no_training_events"), moments, []
    if phi <= 0:
        names = ("Poisson",)
        status = "underdispersed_poisson_reference" if phi < 0 else "identical_poisson_boundary"
    else:
        names = ("Poisson", "NB", "ZIP")
        status = "compared"
    scores = {}
    for name in names:
        logp, third, tail = _law(name, mu, max(Fraction(0), phi), threshold)
        values = [logp(k) for k in test]
        if not (all(math.isfinite(v) and v <= 1e-9 for v in values) and
                math.isfinite(third) and math.isfinite(tail) and 0 <= tail <= 1):
            raise ArithmeticError("Count distribution could not be resolved numerically at this scale.")
        scores[name] = values
        parameters = {"mean": float(mu)}
        if name == "NB":
            parameters.update(size=float(1/phi), success_probability=float(1/(1+mu*phi)))
        elif name == "ZIP":
            parameters.update(structural_zero_probability=float(phi/(1+phi)), poisson_rate=float(mu*(1+phi)))
        moments.append(dict(key, model=name, fitted_parameters=parameters, expected_zero=math.exp(logp(0)),
                            expected_tail=tail, expected_third_factorial=third,
                            mean_log_score=math.fsum(values)/len(test), support_violations=0))
    if phi <= 0:
        return dict(base, status=status), moments, []
    ds = [z-b for z,b in zip(scores["ZIP"], scores["NB"])]
    base.update(status=status, eligible_for_comparison=True,
                zip_minus_nb_log_score=math.fsum(ds)/len(ds),
                conditional_se=float(np.std(ds, ddof=1)/math.sqrt(len(ds))) if len(ds)>1 else None)
    return base, moments, ds


def run(payload, config):
    trait, unit, threshold, mode, strata = _parse(payload, config)
    results, diagnostics, differences = [], [], []
    for (group, exposure), roles in sorted(strata.items()):
        record, models, ds = _stratum(group, exposure, roles, threshold)
        results.append(record)
        diagnostics.extend(models)
        if ds:
            differences.append(ds)
    n = sum(map(len, differences))
    se = None
    if differences and all(len(v) > 1 for v in differences):
        se = math.sqrt(sum(len(v)*float(np.var(v,ddof=1)) for v in differences))/n
    comparable = len(differences)
    summary = dict(trait=trait, unit=unit, exposure_mode=mode, tail_at_or_above=threshold,
                   observation_scheme="complete_counts",
                   strata=len(results), compared_strata=comparable, total_test_units=sum(r["test_n"] for r in results),
                   compared_test_units=n,
                   mean_zip_minus_nb_log_score=math.fsum(math.fsum(v) for v in differences)/n if n else None,
                   conditional_se_fixed_stratum_weights=se,
                   interpretation="Positive contrasts favor ZIP in mean held-out log probability. SE is conditional on the fitted training moments and observed stratum sizes. Missing scores in a zero-training stratum with positive test counts denote log probability minus infinity; Poisson boundaries are reported separately.",
                   zero_interpretation="Zero frequencies describe counts observed by this protocol. Unrecorded measurements, undetected events and filtered low counts need a separate detection or ascertainment model.")
    applied = list(range(len(FORMULAS))) if comparable else []
    if not comparable and any(r.get("training_excess_dispersion") is not None for r in results):
        applied.append(0)
    return dict(execution_status="complete" if comparable == len(results) else "partial", summary=summary,
                applied_formula_indices=applied,
                tables={"count_strata": results, "predictive_shapes": diagnostics})


EXAMPLE = {
    "config": {"exposure_mode": "common", "tail_threshold": 5},
    "payload": {"trait": "events per survey", "unit": "events",
                "observations": [{"id": f"u{i}", "count": y, "role": "train" if i < 12 else "test"}
                                 for i, y in enumerate([0, 2, 0, 4, 0, 1, 8, 0, 0, 1, 3, 5, 0, 1, 4, 0, 3, 7])]},
}
WORKBENCH = {METHOD: dict(title_zh=LOCALES["zh-Hans"][0], title_en=LOCALES["en"][0],
                          question=LOCALES["zh-Hans"][1], question_en=LOCALES["en"][1],
                          scope=LOCALES["en"][2], inputs=[LOCALES["en"][3]], references=REFERENCES,
                          example=EXAMPLE, formula=FORMULAS[0], formulae=FORMULAS[1:], run=run)}
