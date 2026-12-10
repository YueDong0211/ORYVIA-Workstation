"""Notebook-style conversation over the local workstation manual."""
import http.client
import json
import re
import time
from fractions import Fraction

import assistant_conversation as conversation
import research_home as home


def _turns(payload):
    turns = payload.get("history", [])
    if not isinstance(turns, list) or len(turns) > 3:
        raise ValueError("Expected up to three preceding turns.")
    for row in turns:
        if not isinstance(row, dict) or any(not isinstance(row.get(k), str) or len(row[k])>1200 for k in ("question","answer")):
            raise ValueError("Invalid conversation history.")
    return turns


def _topic(book, question, previous, locale):
    candidates = home.retrieve(book, question, locale)
    short_follow = home.follows_previous(question) or re.search(
        r"^(?:那如果|那换成|那为什么|那是不是|那还|换成|那么呢|那这|这些|刚才|继续说|what if|and if|what about|in that case|does that|et si|y si|i si|eta orduan)", question, re.I)
    if previous and short_follow and not home.named_entries(book, question):
        prior = home.retrieve(book, previous, locale)
        if prior:
            return prior[:2]
    return (home.named_entries(book, question) or candidates)[:3]


def _rank_count(question, previous, sources):
    if "calibration_blank_rank" not in sources:
        return None
    intent = r"最低|最小|下限|smallest|minimum|minimal|lower bound"
    change = r"那如果|换成|換成|改用|增加到|what if|what about|instead"
    if not (re.search(intent,question,re.I) or (re.search(change,question,re.I) and re.search(intent,previous,re.I))):
        return None
    direct = re.findall(r"(?<![-.\d])([1-9]\d{0,6})\s*(?:份|个|個|组|組|次)?\s*(?:独立|獨立|independent\s+)?(?:的)?(?:阴性|陰性|空白|blanks?|negative controls?)",question,re.I)
    if not direct and previous and re.search(change,question,re.I):
        direct = re.findall(r"(?<![-.\d])([1-9]\d{0,6})\s*(?:份|个|個|组|組|blanks?)",question,re.I)
    return int(direct[0]) if len(direct)==1 else None


def _rank_answer(k, locale):
    ratio = f"1/{k + 1} ≈ {1/(k+1):.8g}" if (10**8) % (k+1) else f"1/{k + 1} = {1/(k+1):.8g}"
    if locale=="zh-Hans":
        return f"{k} 份独立阴性对照时，最低可达到的秩检验 P 值为 {ratio}。前提是检测模板已独立固定，零假设下目标与对照可交换，且所有对照得分都低于目标。实际 P 值还要用观察到的得分计算。"
    if locale=="zh-Hant":
        return f"{k} 份獨立陰性對照時，最低可達的秩檢驗 P 值為 {ratio}。模板須預先獨立固定，虛無假設下目標與對照可交換，且所有對照分數都低於目標。實際 P 值取決於觀察分數。"
    return f"With {k} exchangeable negative controls and an independently fixed template, the smallest attainable rank P value is {ratio}. This requires the target score to exceed every control score. The observed P value depends on the actual scores."


def _observed_rank(question, locale):
    """Use only an explicit total and inclusive upper-tail count for one target."""
    if re.search(r"\d\s*[-–~至到]\s*\d|至少\s*\d|至多|大约|大約|不到|少[于於]|不超[过過]|多[于於]|不(?:是|[为為])\s*\d|at (?:least|most)\s+\d|about\s+\d|less than|more than|not\s+\d", question, re.I):
        return None
    number = r"(?<![-.,\d])([0-9]{1,7})(?![.,]\d)"
    totals = re.findall(number + r"\s*(?:份|个|個|次)?\s*(?:[独獨]立(?:的)?\s*|independent\s+)?(?:[阴陰]性[对對]照|空白[对對]照|negative controls?|calibration blanks?)", question, re.I)
    count_patterns = [
        number + r"\s*(?:份|个|個|次)(?:的)?(?:[对對]照)?(?:得分|分[数數])?\s*(?:达到或超过|達到或超過|不低[于於]|大[于於]或等[于於]|≥)\s*目[标標]",
        number + r"\s*(?:of (?:them|the controls)\s+)?(?:scored?\s+)?(?:at (?:or above|least as (?:high|large) as)|met or exceeded|matched or exceeded) (?:the )?target",
    ]
    counts = [match for pattern in count_patterns for match in re.findall(pattern, question, re.I)]
    if len(totals) != 1 or len(counts) != 1:
        return None
    total, count = int(totals[0]), int(counts[0])
    if total < 1 or count > total:
        return {"zh-Hans":"请核对总数和达到或超过目标的对照数。后者须在零与对照总数之间。",
                "zh-Hant":"請核對總數及達到或超過目標的對照數。後者須介於零與對照總數之間。",
                "en":"Please check the total and the number tying or exceeding the target. The latter must be between zero and the total."}[locale]
    probability = Fraction(count + 1, total + 1)
    fraction = f"({count}+1)/({total}+1) = {count+1}/{total+1}"
    display = f"{float(probability):.8g}"
    fraction += (" = " if Fraction(display) == probability else " ≈ ") + display
    if locale == "zh-Hans":
        return f"单侧秩检验的观察 P 值为 {fraction}。分子计入与目标同分或更高的 {count} 份对照，再加上目标本身。这个计算要求预先独立固定模板，并假设零假设下目标与对照可交换。"
    if locale == "zh-Hant":
        return f"單側秩檢驗的觀察 P 值為 {fraction}。分子計入與目標同分或更高的 {count} 份對照，再加上目標本身。此計算要求預先獨立固定模板，並假設虛無假設下目標與對照可交換。"
    return f"The observed one-sided rank P value is {fraction}. The numerator includes the {count} controls tying or exceeding the target plus the target itself. This assumes an independently fixed template and exchangeability under the null."


_LENGTH_MM = {"m": 1000, "cm": 10, "mm": 1}
_SCALE_TEXT = {
    "zh-Hans": "从 {u} 换成 {v} 时，测量值、标准差和同尺度估计量的标准误都乘以 {c}。方差乘以 {c2}，单位从 {u}² 变为 {v}²。",
    "zh-Hant": "從 {u} 換成 {v} 時，測量值、標準差和同尺度估計量的標準誤均乘以 {c}。變異數乘以 {c2}，單位從 {u}² 變為 {v}²。",
    "en": "Converting {u} to {v} multiplies the measurements, their standard deviation and standard errors on that scale by {c}. Multiply the variance by {c2}; its unit changes from {u}² to {v}².",
    "fr": "De {u} à {v}, les mesures, leur écart-type et les erreurs-types exprimées sur cette échelle sont multipliés par {c}. La variance est multipliée par {c2} et passe de {u}² à {v}².",
    "es": "Al pasar de {u} a {v}, las medidas, su desviación estándar y los errores estándar en esa escala se multiplican por {c}. La varianza se multiplica por {c2} y pasa de {u}² a {v}².",
    "ca": "En passar de {u} a {v}, les mesures, la seva desviació estàndard i els errors estàndard en aquesta escala es multipliquen per {c}. La variància es multiplica per {c2} i passa de {u}² a {v}².",
    "eu-BI": "{u} → {v}: neurriak, desbideratze estandarra eta eskala horretako errore estandarrak {c} faktoreaz biderkatzen dira. Bariantza {c2} faktoreaz biderkatzen da ({u}² → {v}²).",
}


_VARIANCE_LABEL = r"\b(?:variance|varianza|variància|bariantza)\b|方差|變異數|变异数"
_LINEAR_LABEL = (r"\b(?:SE|SD|standard (?:deviation|error)|écart[ -]type|erreur[ -]type|"
                 r"desviación estándar|desviació estàndard|error estándar|error estàndard)\b|"
                 r"[标標][准準](?:差|[误誤])")
_SPREAD_READING = re.compile(
    rf"(?:(?P<variance>{_VARIANCE_LABEL})|(?P<linear>{_LINEAR_LABEL}))\s*"
    r"(?:(?:of|is|was|de|es|est|és|为|為|是|=)\s*)?"
    r"(?P<value>[+-]?(?:[0-9]{1,24}(?:\.[0-9]{1,24})?|\.[0-9]{1,24})(?:[eE][+-]?[0-9]{1,2})?)\s*",
    re.I,
)


def _converted_readings(question, first, second, factor):
    """Only substitute explicitly labelled source-scale readings with matching dimensions."""
    equations, unused = [], []
    end = 0
    for match in _SPREAD_READING.finditer(question):
        unit = home.METRIC_LENGTH_TOKEN.match(question, match.end())
        if not unit or unit.lastgroup != first:
            return None
        power = re.match(r"(?:²|\^2)", question[unit.end():])
        if bool(match['variance']) != bool(power):
            return None
        unused.append(question[end:match.start()])
        end = unit.end() + (len(power[0]) if power else 0)
        if re.match(r"\s*(?:[/·⋅^²³⁻]|per\b|par (?:seconde|heure)|每)", question[end:], re.I):
            return None
        value = Fraction(match['value'])
        if value < 0:
            return None
        multiplier = factor**2 if power else factor
        suffix = '²' if power else ''
        equations.append(f"{match['value']} {first}{suffix} × {multiplier} = {value * multiplier} {second}{suffix}")
    unused.append(question[end:])
    if not equations or re.search(r"\d", "".join(unused)):
        return None
    return "\n".join(equations)


def _scale_rule(question, locale):
    """For Y' = cY, SD and same-scale SE multiply by |c| and variance by c²."""
    units = home.metric_scale_change(question)
    if not units or locale not in _SCALE_TEXT:
        return None
    first, second = units
    c = Fraction(_LENGTH_MM[first], _LENGTH_MM[second])
    rule = _SCALE_TEXT[locale].format(u=first, v=second, c=c, c2=c*c)
    if re.search(r"\d", question):
        readings = _converted_readings(question, first, second, c)
        return rule + "\n\n" + readings if readings else None
    return rule


def calculated_answer(question, previous, ids, locale, focus):
    if focus != "answer" or len(ids) != 1:
        return None
    if ids[0] == "calibration_blank_rank" and locale in {"zh-Hans", "zh-Hant", "en"}:
        observed = _observed_rank(question, locale)
        total = _rank_count(question, previous, ids)
        lower = _rank_answer(total, locale) if total is not None else None
        if observed and lower:
            return observed + "\n\n" + lower
        return observed or lower
    if ids[0] == "phenotype_measurement_units":
        return _scale_rule(question, locale)
    return None

def _calculated_bound(questions, sources):
    k = _rank_count(questions[-1], questions[-2] if len(questions)>1 else "", sources)
    return _rank_answer(k,"en") if k is not None else ""


def _dialogue_lines(history):
    """Recent turns for the prompt. A turn whose answer is empty (a model-written reply that is not
    stored) keeps its question line only: no empty 'A:' line is written."""
    lines = []
    for turn in history:
        lines.append("Q: " + turn["question"][:500])
        if str(turn.get("answer") or "").strip():
            lines.append("A: " + turn["answer"][:600])
    return "\n".join(lines)


def _grounding_source(question, previous, facts, focus, workspace=None):
    """Text an answer may state numbers from: the focus part of each supplied extract, the verified
    numerical check, the run record and the user's own questions."""
    parts = []
    for row in facts:
        selected = row.get(focus) or row["answer"]
        parts.append(row["title"] + " " + (" ".join(map(str, selected)) if isinstance(selected, list) else str(selected)))
    parts.append(str(_calculated_bound([previous, question] if previous else [question], [row["id"] for row in facts]) or ""))
    if workspace:
        parts.append(json.dumps(workspace, ensure_ascii=False)[:5000])
    parts += [question, previous or ""]
    return "\n".join(parts)


def _messages(question, history, locale, facts, focus, previous, workspace=None):
    # A switch to an explicit unrelated method starts its own evidence context.
    # Keep context for named comparisons that explicitly refer to earlier turns.
    if previous and not re.search(r"previous|earlier|above|之前|上[一述]|前面|刚才|剛才", question, re.I):
        book = home.knowledge()
        current = home.named_entries(book, question)
        if current and not {row["id"] for row in current}.intersection(
                row["id"] for row in home.retrieve(book, previous, locale)):
            history, previous = [], ""
    is_zh=locale.startswith("zh")
    if is_zh:
        instructions=("你在 ORYVIA 工作站与研究者讨论自然群体基因组数据。直接回答这一问，像和同事讨论。"
            "给判断时说明具体依据；有不同解释时说清区分它们还需要哪一项观察。"
            "简单问题两三句话足够；比较多个方法时分开解释再说怎样衔接。"
            "没有观察到实验数值时不要补造。把原始数据、模型预测和假设例子分清。"
            "新问题明确时以新问题为准。问题给出数值时使用本题数值；手册算例的数字仅在说明该算例时使用。"
            "计算先写出适用公式，再代入数值与单位。分数、名次、校正 P 值和后验概率各有定义，只有材料明确给出的量才可换算。"
            "只写自然的最终答复，勿重复问题、拟写角色标签或描述思考过程。")
    else:
        instructions=("You are discussing natural-population genomics with a researcher using ORYVIA. "
            "Answer the current question directly in plain language. Ground conclusions in the sources below. "
            "Use the user's numbers for their calculation and label any separate manual example. Show the operation and units. "
            "Identify what a score measures before interpreting it as a probability. For a comparison, give the deciding assumption or observation. "
            "Distinguish observations from predictions. Ask a focused question when the design is underspecified. "
            "Write only the final answer in the requested language.")
    instructions += " " + home.PROJECT_KNOWLEDGE + home.REPLY_SHAPE
    if any(fact["id"] == "direction" for fact in facts):
        instructions += " " + home.direction_response_rules(question, locale)
    instructions += (" Grounding rules: answer only from the manual extracts, the verified numerical check and the workspace record "
                     "supplied below. Quote each number exactly as written in its source, next to the term it describes, and do not "
                     "compute or convert numbers the sources do not give. If the extracts do not answer the question, say so in one "
                     "sentence and name the closest extract title. Use a list only where the extract itself lists items. Write in the "
                     "answer language named below unless the question asks for another language.")
    if isinstance(workspace,dict) and isinstance(workspace.get("run"),dict):
        instructions += RUN_RULES
    if not facts and not (isinstance(workspace,dict) and isinstance(workspace.get("run"),dict)):
        instructions += (" No manual extract matches this question. Answer from established statistical-genetics knowledge and the "
                         "workstation description above, say which part would need the user's own data, and never present a "
                         "computed result that was not supplied. If the message is not about research, reply briefly and naturally.")
    purpose={"inputs":"Give the specific required inputs and units.","example":"Use the concrete worked example given below."}.get(focus,"")
    if any(row["id"] == "qc_original_or_verified_copy" for row in facts):
        purpose += (" 本题关心罕见表型的真实性。两次读数之差只能用作描述，"
                    "材料没有给出仪器容差或总体重复性就不得给出数值阈值。"
                    "同一植株只能复测；跨区组重复应是同一材料的其他独立植株。"
                    "差异大时核查标签、单位和可追溯记录；证据未决时保留原值并标记待核查。"
                    "只在独立证据确认具体错误后，才可选择另存校正值。只给一次答复。" if is_zh else
                    " Independent plants of the same material in different blocks test biological repeatability. "
                    "Repeated readings of one plant address measurement repeatability. No tolerance is supplied. "
                    "An unusual value or large disagreement prompts verification. Keep the observation when evidence is inconclusive. "
                    "An optional corrected copy requires independent evidence identifying the particular error.")
    cards=[]
    for row in facts:
        selected=row.get(focus) or row["answer"]
        if isinstance(selected,list):
            selected=" ".join(str(x) for x in selected)
        if row["id"] == "phenotype_measurement_units" and focus=="answer" and re.search(r"合[并併]|核[对對]|pool|combin|harmoni",question,re.I):
            selected=str(selected)+" "+str(row["inputs"])
        cards.append(row["title"]+"\n"+str(selected))
    bound=_calculated_bound([previous,question] if previous else [question], [x["id"] for x in facts])
    if not bound and any(row["id"] == "phenotype_measurement_units" for row in facts):
        bound = _scale_rule(question, locale) or ""
    dialogue=_dialogue_lines(history)
    if not dialogue and previous:
        dialogue=previous
    context=("\nRecent conversation:\n"+dialogue) if dialogue else ""
    manual="\n\n".join(cards)
    if workspace:
        context += ("\nWorkspace (files the user loaded on this page; recognition, sample matching, runnable analyses and "
                    "proposed settings, no results yet):\n" + json.dumps(workspace, ensure_ascii=False)[:5000])
    prompt=(instructions+"\nAnswer language: "+home.LOCALES[locale]+"\n"+purpose+context+"\nManual extracts:\n"+(manual or "(none for this question)")
            +("\nVerified numerical check:\n"+bound if bound else "")+"\nCurrent question:\n"+question
            +"\nWrite the final answer in "+home.LOCALES[locale]+".")
    shape=home.reply_shape(question,locale)
    if shape:
        prompt+="\n"+shape
    return [{"role":"user","content":prompt}]


def retrieval_for(book, question, previous, locale):
    """The manual entries respond() would use for a question (the language request is removed first)."""
    cleaned, _ = home.request_language(question)
    return _topic(book, conversation.strip_greeting(cleaned), previous, locale)


def retrieval_tier(book, question, previous, locale):
    """(tier, entries): 'answer' with the entries respond() answers from; 'clarify' with the candidate entries
    offered as suggestions; 'low' with none. Same decision as respond()."""
    cleaned, _ = home.request_language(question)
    q = conversation.strip_greeting(cleaned)
    entries = _topic(book, q, previous, locale)
    if entries:
        return "answer", entries
    candidates = home.clarify_candidates(book, q, locale)
    return ("clarify", candidates) if candidates else ("low", [])


def _start_if_needed(pending, allow_start, emit):
    if pending.model_releasing:
        return False
    if home.status(management=False)["ready"]:
        return True
    if not allow_start or home.launcher_path() is None:
        return False
    emit({"type":"progress","stage":"loading"})
    if home.start().get("state") not in {"starting","ready"}:
        return False
    for _ in range(40):
        if pending.cancelled:
            raise InterruptedError("Request cancelled.")
        if home.status(management=False)["ready"]:
            return True
        time.sleep(.5)
    return False


def _finished(emit):
    """Clean the final answer of a dangling 'Next step' label before it is sent."""
    def send(event):
        if event.get("type")=="done" and isinstance(event.get("result"),dict):
            result=event["result"]
            result["answer"]=home.drop_dangling_next_step(result.get("answer"))
        emit(event)
    return send


# "Explain this result": the request carries the open run's record (workspace.run, built by runFacts in
# gwas_studio.js). The answer uses only that record: its method, parameters, lambda GC and counts. It does not
# compute, and it does not propose changed parameters as if they had been run.
RUN_RULES = (" Explain only the saved run record supplied below: its method, parameters, lambda GC values and counts. "
             "Do not compute anything, do not state a value the record does not contain, and do not propose changed "
             "parameters as if they had been run; if the user wants other settings, say that a new run is needed. "
             "Quote numbers exactly as they appear in the record.")

_RUN_TEXT = {
    "zh-Hans": {"title": "以下只依据运行记录「{name}」，不重新计算，也不提出改动参数。",
                "method": "检验：{test}，模型：{model}；多重检验：{multiplicity}，检验族：{family}。",
                "data": "样本数：{samples}，文件中的标记数：{markers}。",
                "params": "运行时使用的参数：{params}。由你设置的：{user}。",
                "structure": "群体结构主成分：加入 {components} 个（请求 {requested}）。",
                "trait": "性状 {trait}：检验 {tested} 个标记，λGC {lambda}，Bonferroni 阈值 {bonf_thr}，Bonferroni 显著 {bonf_hits} 个，BH 校正后 p < 0.05 的 {bh_hits} 个。",
                "excluded": "质控排除：样本 {excluded_samples} 个，标记 {excluded_markers} 个。",
                "closing": "要比较其他设置，需要用新参数重新运行。",
                "none": "无", "nr": "未记录"},
    "zh-Hant": {"title": "以下只依據執行紀錄「{name}」，不重新計算，也不提出改動參數。",
                "method": "檢定：{test}，模型：{model}；多重檢定：{multiplicity}，檢定族：{family}。",
                "data": "樣本數：{samples}，檔案中的標記數：{markers}。",
                "params": "執行時使用的參數：{params}。由你設定的：{user}。",
                "structure": "族群結構主成分：加入 {components} 個（請求 {requested}）。",
                "trait": "性狀 {trait}：檢定 {tested} 個標記，λGC {lambda}，Bonferroni 門檻 {bonf_thr}，Bonferroni 顯著 {bonf_hits} 個，BH 校正後 p < 0.05 的 {bh_hits} 個。",
                "excluded": "品質管制排除：樣本 {excluded_samples} 個，標記 {excluded_markers} 個。",
                "closing": "要比較其他設定，需要用新參數重新執行。",
                "none": "無", "nr": "未紀錄"},
    "en": {"title": "This explains the saved run \"{name}\" from its record only. Nothing is recalculated and no parameter is proposed as changed.",
           "method": "Test: {test}, model: {model}; multiplicity: {multiplicity}, family: {family}.",
           "data": "Samples: {samples}; markers in the file: {markers}.",
           "params": "Parameters used: {params}. Set by you: {user}.",
           "structure": "Population-structure components added: {components} (requested {requested}).",
           "trait": "Trait {trait}: {tested} markers tested, λGC {lambda}, Bonferroni threshold {bonf_thr}, Bonferroni hits {bonf_hits}, BH hits at 0.05 {bh_hits}.",
           "excluded": "QC exclusions: {excluded_samples} samples, {excluded_markers} markers.",
           "closing": "To compare other settings, run the analysis again with those settings.",
           "none": "none", "nr": "not recorded"},
    "fr": {"title": "Ce qui suit ne repose que sur l’enregistrement « {name} » : aucun recalcul et aucun paramètre proposé comme modifié.",
           "method": "Test : {test}, modèle : {model} ; multiplicité : {multiplicity}, famille : {family}.",
           "data": "Échantillons : {samples} ; marqueurs dans le fichier : {markers}.",
           "params": "Paramètres utilisés : {params}. Définis par vous : {user}.",
           "structure": "Composantes de structure de population ajoutées : {components} (demandées : {requested}).",
           "trait": "Caractère {trait} : {tested} marqueurs testés, λGC {lambda}, seuil de Bonferroni {bonf_thr}, positifs Bonferroni {bonf_hits}, positifs BH à 0,05 {bh_hits}.",
           "excluded": "Exclusions de contrôle qualité : {excluded_samples} échantillons, {excluded_markers} marqueurs.",
           "closing": "Pour comparer d’autres réglages, il faut relancer l’analyse avec ces réglages.",
           "none": "aucun", "nr": "non enregistré"},
    "es": {"title": "Lo siguiente se basa solo en el registro «{name}»: no se recalcula y no se propone ningún parámetro como modificado.",
           "method": "Prueba: {test}, modelo: {model}; multiplicidad: {multiplicity}, familia: {family}.",
           "data": "Muestras: {samples}; marcadores en el archivo: {markers}.",
           "params": "Parámetros usados: {params}. Definidos por usted: {user}.",
           "structure": "Componentes de estructura poblacional añadidos: {components} (solicitados: {requested}).",
           "trait": "Rasgo {trait}: {tested} marcadores probados, λGC {lambda}, umbral de Bonferroni {bonf_thr}, positivos de Bonferroni {bonf_hits}, positivos BH a 0,05 {bh_hits}.",
           "excluded": "Exclusiones de control de calidad: {excluded_samples} muestras, {excluded_markers} marcadores.",
           "closing": "Para comparar otros ajustes, hay que volver a ejecutar el análisis con esos ajustes.",
           "none": "ninguno", "nr": "no registrado"},
    "eu-BI": {"title": "Honako hau exekuzio-erregistro honetan oinarritzen da bakarrik, «{name}»: ez da berriz kalkulatzen eta ez da parametrorik aldatzeko proposatzen.",
              "method": "Proba: {test}, eredua: {model}; anitzeko probak: {multiplicity}, familia: {family}.",
              "data": "Laginak: {samples}; fitxategiko markatzaileak: {markers}.",
              "params": "Erabilitako parametroak: {params}. Zuk ezarriak: {user}.",
              "structure": "Populazio-egituraren osagai nagusiak gehituta: {components} (eskatuak: {requested}).",
              "trait": "Ezaugarria {trait}: {tested} markatzaile probatu, λGC {lambda}, Bonferroni atalasea {bonf_thr}, Bonferroni positiboak {bonf_hits}, BH positiboak 0,05ean {bh_hits}.",
              "excluded": "Kalitate-kontroleko baztertzeak: {excluded_samples} lagin, {excluded_markers} markatzaile.",
              "closing": "Beste ezarpenak alderatzeko, analisia ezarpen horiekin berriro exekutatu behar da.",
              "none": "bat ere ez", "nr": "erregistratu gabe"},
    "ca": {"title": "Això es basa només en el registre «{name}»: no es recalcula i no es proposa cap paràmetre com a modificat.",
           "method": "Prova: {test}, model: {model}; multiplicitat: {multiplicity}, família: {family}.",
           "data": "Mostres: {samples}; marcadors al fitxer: {markers}.",
           "params": "Paràmetres usats: {params}. Establerts per vostè: {user}.",
           "structure": "Components d’estructura poblacional afegits: {components} (sol·licitats: {requested}).",
           "trait": "Caràcter {trait}: {tested} marcadors provats, λGC {lambda}, llindar de Bonferroni {bonf_thr}, positius de Bonferroni {bonf_hits}, positius BH a 0,05 {bh_hits}.",
           "excluded": "Exclusions de control de qualitat: {excluded_samples} mostres, {excluded_markers} marcadors.",
           "closing": "Per comparar altres ajustos, cal tornar a executar l’anàlisi amb aquests ajustos.",
           "none": "cap", "nr": "no registrat"},
}


def _run_value(value, text):
    return text["nr"] if value is None or value == "" else str(value)


def explain_run_answer(run, locale):
    """The explanation written from the run record alone (no model). Every number is copied from the record."""
    text = _RUN_TEXT.get(locale, _RUN_TEXT["en"])
    method = run.get("method") or {}
    parameters = run.get("parameters_used") or {}
    params = ", ".join(f"{key}={value}" for key, value in parameters.items() if value is not None) or text["nr"]
    user = ", ".join(run.get("parameters_set_by_user") or []) or text["none"]
    structure = run.get("structure") or {}
    excluded = run.get("excluded") or {}
    lines = [text["title"].format(name=_run_value(run.get("name"), text)),
             text["method"].format(test=_run_value(method.get("test"), text), model=_run_value(method.get("model"), text),
                                   multiplicity=_run_value(method.get("multiplicity"), text),
                                   family=_run_value(method.get("family"), text)),
             text["data"].format(samples=_run_value(run.get("samples"), text), markers=_run_value(run.get("markers_in_file"), text)),
             text["params"].format(params=params, user=user),
             text["structure"].format(components=_run_value(structure.get("components_added"), text),
                                      requested=_run_value(structure.get("requested"), text))]
    for trait in run.get("traits") or []:
        values = {"trait": _run_value(trait.get("trait"), text), "tested": _run_value(trait.get("markers_tested"), text),
                  "lambda": _run_value(trait.get("lambda_gc"), text),
                  "bonf_thr": _run_value(trait.get("bonferroni_threshold"), text),
                  "bonf_hits": _run_value(trait.get("bonferroni_hits"), text),
                  "bh_hits": _run_value(trait.get("bh_hits_0_05"), text)}
        lines.append(text["trait"].format(**values))
    lines.append(text["excluded"].format(excluded_samples=_run_value(excluded.get("samples_missing_genotypes"), text),
                                         excluded_markers=_run_value(excluded.get("markers_at_intake"), text)))
    lines.append(text["closing"])
    return "\n".join(lines)


def _run_source(run, question, previous):
    """Text the explanation may state numbers from: the record, the question and the previous question."""
    return "\n".join([json.dumps(run, ensure_ascii=False), question or "", previous or ""])


def _respond_run(run, question, history, previous, locale, pending, allow_start, emit, *, generate=True):
    """Answer from the attached run record. A model may phrase it; its numbers must appear in the record."""
    from research_stream import stream_text
    source = _run_source(run, question, previous)
    reference = explain_run_answer(run, locale)
    answer = None
    if generate and _start_if_needed(pending, allow_start, emit):
        emit({"type": "progress", "stage": "generating"})

        def forward(text):
            if pending.cancelled:
                raise InterruptedError("Request cancelled.")
            emit({"type": "delta", "text": text})
        try:
            answer = stream_text(_messages(question, history, locale, [], "answer", previous, {"run": run}), pending,
                                 on_text=forward, complexity=False, reasoning_budget=96, max_tokens=640,
                                 temperature=.2, timeout=100).strip() or None
        except InterruptedError:
            raise
        except (OSError, ValueError, http.client.HTTPException) as exc:
            if pending.cancelled:
                raise InterruptedError("Request cancelled.") from exc
    if pending.cancelled:
        raise InterruptedError("Request cancelled.")
    if answer and not home.unsupported_numbers(answer, source):
        result = {"origin": "deepseek", "state": "generated", "answer": answer}
    else:
        result = {"origin": "reference", "state": "grounding_rejected" if answer else "run_record", "answer": reference}
    result.update(reference=reference, focus="answer", sources=[], evidence=[], actions=[], manual_candidates=[])
    emit({"type": "delta", "text": result["answer"]})
    emit({"type": "done", "result": result})


def _workspace_limit(workspace):
    return 20000 if isinstance(workspace, dict) and isinstance(workspace.get("run"), dict) else 6000


def respond(payload, emit, *, allow_start=True):
    from research_stream import stream_text
    emit=_finished(emit)
    q=payload.get("question")
    if not isinstance(q,str) or not 1<=len(q.strip())<=1200:
        raise ValueError("Enter a question of 1–1200 characters.")
    q=q.strip()
    mode = payload.get("mode", "automatic")
    if not isinstance(mode, str) or mode not in home.MODES:
        raise ValueError("Unknown research mode.")
    generate = mode != "reference"
    raw=payload.get("locale","zh-Hans")
    if not isinstance(raw,str):
        raise ValueError("Invalid language.")
    locale=home.ALIASES.get(raw,raw)
    if locale not in home.LOCALES: locale="en"
    # A request for another language ("answer in English") is honoured for this turn only; the phrase is
    # removed before retrieval, and the answer is written in the requested language.
    q, requested = home.request_language(q)
    answer_locale = requested or locale
    talk=conversation.classify(q)
    if talk:
        # Greetings, thanks and "what can you do" get a direct, natural reply.
        loaded=payload.get("workspace")
        result=conversation.reply(talk,answer_locale,loaded if isinstance(loaded,dict) else None)
        emit({"type":"delta","text":result["answer"]})
        emit({"type":"done","result":result})
        return
    q=conversation.strip_greeting(q)
    short=home.wants_one_sentence(q)
    if short:
        send=emit
        def emit(event):
            if event["type"] == "delta":
                return
            if event["type"] == "done":
                result=event["result"]
                result["answer"]=home.finish_short_answer(result["answer"], locale)
                send({"type":"delta","text":result["answer"]})
            send(event)
    history=_turns(payload)
    previous=payload.get("previous","") or (history[-1]["question"] if history else "")
    if not isinstance(previous,str) or len(previous)>1200:
        raise ValueError("Invalid previous question.")
    focus=payload.get("focus","answer")
    if not isinstance(focus,str) or focus not in home.FOCUSES:
        raise ValueError("Invalid answer focus.")
    with home.request_scope(payload) as pending:
        emit({"type":"progress","stage":"retrieving"})
        from research_diagnostics import answer as diagnostic_answer
        diagnostic = diagnostic_answer(q, answer_locale, payload.get("diagnostic"))
        if diagnostic is not None:
            emit({"type":"delta","text":diagnostic["answer"]})
            emit({"type":"done","result":diagnostic})
            return
        route=payload.get("route")
        if route not in (None,"general"):
            raise ValueError("Unknown research route.")
        retrieval_locale=locale
        locale=answer_locale  # the answer, its evidence and any model prompt use the answer language
        workspace=payload.get("workspace")
        if workspace is not None and (not isinstance(workspace,dict) or len(json.dumps(workspace,ensure_ascii=False))>_workspace_limit(workspace)):
            raise ValueError("The workspace summary must be a small object.")
        run=workspace.get("run") if isinstance(workspace,dict) else None
        if isinstance(run,dict) and run:
            _respond_run(run,q,history,previous,locale,pending,allow_start,emit,generate=generate)
            return
        parameter_answer=home.workspace_parameter_answer(q,workspace,locale)
        if parameter_answer is not None:
            emit({"type":"delta","text":parameter_answer["answer"]})
            emit({"type":"done","result":parameter_answer})
            return
        book=home.knowledge()
        # "None of these" sends the same question straight to the general path: no manual answer, no clarify options.
        entries=[] if route=="general" else _topic(book,q,previous,retrieval_locale)
        if not entries:
            candidates=[] if route=="general" else home.clarify_candidates(book,q,retrieval_locale)
            if candidates:
                # Tier two: ask which topic is meant and offer the top entry titles. No answer, no model.
                result=home.clarify_result(candidates,locale)
                emit({"type":"delta","text":result["answer"]})
                emit({"type":"done","result":result})
                return
            # No manual entry matches (tier three). The local model answers from the project knowledge and
            # the loaded files; without the model, the closest manual entries are offered.
            result=home.manual_lookup(book, q, locale)
            # The general path gives the model the five nearest manual entries as context, in the answer language.
            # The number check then accepts figures from those entries and from nothing else.
            context=home.general_context(book, q, locale)
            if generate and _start_if_needed(pending,allow_start,emit):
                emit({"type":"progress","stage":"generating"})
                def forward_only(text):
                    if pending.cancelled: raise InterruptedError("Request cancelled.")
                    emit({"type":"delta","text":text})
                try:
                    answer=stream_text(_messages(q,history,locale,context,focus,previous,workspace),pending,on_text=forward_only,
                        complexity=False,reasoning_budget=96,max_tokens=640,temperature=.2,timeout=100)
                    if answer.strip():
                        if home.unsupported_numbers(answer, _grounding_source(q,previous,context,focus,workspace)):
                            result.update(state="grounding_rejected")  # keep the manual lookup text
                        else:
                            result.update(origin="deepseek",state="generated",answer=answer.strip())
                except InterruptedError:
                    raise
                except (OSError,ValueError,http.client.HTTPException) as exc:
                    if pending.cancelled:
                        raise InterruptedError("Request cancelled.") from exc
            if pending.cancelled: raise InterruptedError("Request cancelled.")
            emit({"type":"done","result":result})
            return
        facts=book.evidence(entries,locale)
        worked=None
        if locale=="zh-Hans" and len(facts)==1 and facts[0]["id"]=="qc_original_or_verified_copy":
            trait=next((x for x in ("株高","穗长") if x in q),None)
            if trait and not re.search(r"\d", q) and (focus=="example" or (focus=="answer" and re.search(r"举.*例|例子|算例|示例",q))):
                numbers=("156.8","157.2") if trait=="株高" else ("31.8","32.2")
                worked=(f"假设同一株水稻的{trait}读数为 {numbers[0]} cm，另一名测量者按同一规程读得 {numbers[1]} cm，"
                    "两次相差 0.4 cm。这是同一株的技术复测。要判断差值有多大，需参照同一规程下独立估计的重复测量误差。"
                    "若要看表型能否重现，应在其他区组测量同一材料的不同植株，并对照发育期和环境条件。"
                    "只有一株出现极端值时，保留原始读数，核查标签、单位及原始记录。"
                    "即便差异超过复测容差，仍要查明具体错误才有依据另存校正副本。")
                facts=[{**facts[0],"answer":worked,"example":worked}]
        sources,actions=book.metadata(entries, home.named_entries(book, q))
        evidence=[{"id":x["id"],"title":x["title"]} for x in facts]
        sections=[]
        for f in facts:
            section=f.get(focus) or f["answer"]
            if isinstance(section,list): section="\n".join(map(str,section))
            sections.append((f["title"]+"\n" if len(facts)>1 else "")+str(section))
        reference="\n\n".join(sections)
        documented = None if worked is not None else home.documented_answer(facts, q, focus)
        result={"origin":"reference","answer":reference,"reference":reference,"focus":focus,
                "state":"model_offline" if generate else "reference","sources":sources,"evidence":evidence,"actions":actions}
        if documented is not None:
            result.update(state="documented", answer=documented, reference=documented)
            emit({"type": "delta", "text": documented})
            emit({"type": "done", "result": result})
            return
        if worked is not None:
            result.update(state="worked_example", answer=worked)
            emit({"type":"delta","text":worked})
            emit({"type":"done","result":result})
            return
        exact = calculated_answer(q, previous, [f["id"] for f in facts], locale, focus)
        if exact is not None:
            result.update(origin="reference", state="calculated", answer=exact)
            emit({"type":"delta","text":exact})
            emit({"type":"done","result":result})
            return
        if generate and _start_if_needed(pending,allow_start,emit):
            emit({"type":"progress","stage":"generating"})
            def forward(text):
                if pending.cancelled: raise InterruptedError("Request cancelled.")
                emit({"type":"delta","text":text})
            complex_task=len(entries)>1 or bool(re.search(r"权衡|比较|比較|为什么|推导|推導|假设|假設|compare|assumption|trade.?off",q,re.I))
            try:
                direction = focus == "answer" and any(fact["id"] == "direction" for fact in facts)
                answer=stream_text(_messages(q,history,locale,facts,focus,previous,workspace),pending,
                    on_text=(lambda _piece: None) if direction else forward,complexity=complex_task,reasoning_budget=160 if complex_task else 96,
                    max_tokens=832 if complex_task else 640,temperature=.2,timeout=100)
                if (home.unsupported_numbers(answer, _grounding_source(q,previous,facts,focus,workspace)) or
                        (direction and home.direction_claim_conflicts(answer, q))):
                    result.update(state="grounding_rejected", answer=result["reference"])  # the manual text
                else:
                    result.update(origin="deepseek",state="generated",answer=answer.strip())
                if direction:
                    forward(result["answer"])
            except InterruptedError:
                raise
            except (OSError,ValueError,http.client.HTTPException) as exc:
                if pending.cancelled:
                    raise InterruptedError("Request cancelled.") from exc
                result["state"]="generation_unavailable"
        if pending.cancelled: raise InterruptedError("Request cancelled.")
        emit({"type":"done","result":result})

