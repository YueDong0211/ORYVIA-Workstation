"""Research questions on the local ORYVIA home page."""
import functools
from contextlib import contextmanager
import http.client
import socket
import json
import io
import select
import time
import os
import re
from pathlib import Path
from platform_runtime import run_bounded, kill_tree
import shutil
import subprocess
import tempfile
import threading
import urllib.error
import urllib.parse
import urllib.request

import network_gate
from research_knowledge import ALIASES, Knowledge, LOCALES, UNKNOWN, _tokens

ROOT = Path(__file__).resolve().parent
MODEL = "oryvia-deepseek"
MODES = {"automatic", "reference", "deepseek", "harness"}
FOCUSES = {"answer", "inputs", "example"}
_start_lock = threading.Lock()
_launcher = None


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, msg, headers, newurl):
        return None


def endpoint():
    value = os.environ.get("ORYVIA_RESEARCH_URL", "http://127.0.0.1:54348/v1").rstrip("/")
    url = urllib.parse.urlsplit(value)
    if url.scheme != "http" or url.hostname not in {"127.0.0.1", "::1"} or url.username is not None or url.password is not None or url.query or url.fragment or url.path != "/v1" or not url.port:
        raise ValueError("The research model needs a loopback HTTP /v1 endpoint.")
    return value


class _Pending:
    def __init__(self):
        self.lock = threading.Lock()
        self.cancelled = False
        self.stop = None

    def attach(self, stop):
        with self.lock:
            if self.cancelled:
                stop()
                raise InterruptedError("Request cancelled.")
            self.stop = stop

    def interrupt(self):
        with self.lock:
            self.cancelled = True
            if self.stop:
                try:
                    self.stop()
                except OSError:
                    pass

_pending = {}
_pending_lock = threading.Lock()
_releasing_model = False


def cancel(payload):
    key = payload.get("request_id")
    if not isinstance(key,str) or not re.fullmatch(r"[a-zA-Z0-9_-]{12,80}",key):
        raise ValueError("Invalid research request ID.")
    with _pending_lock:
        run = _pending.get(key)
    if run:
        run.interrupt()
    return {"cancelled":run is not None}


class _InterruptibleReader(io.RawIOBase):
    def __init__(self, sock, pending, timeout):
        self.sock, self.pending = sock, pending
        self.deadline = time.monotonic()+timeout

    def readable(self):
        return True

    def readinto(self, buffer):
        while not self.pending.cancelled:
            left = self.deadline-time.monotonic()
            if left<=0:
                raise TimeoutError("Local model timed out.")
            if select.select([self.sock],[],[],min(left,0.15))[0]:
                return self.sock.recv_into(buffer)
        raise InterruptedError("Request cancelled.")

    def makefile(self, mode):
        return io.BufferedReader(self)


_MODEL_ROOT_LINE = re.compile(r"^\$root='([^'\r\n]+)'", re.M)


def model_dir():
    """Folder of the local model: the model file, the inference engine and the service key.

    ORYVIA_RESEARCH_MODEL_DIR sets it, as it does for the launcher. Without it, the folder that the launcher's own
    $root line names, so this file holds no machine-specific path. None when neither is available.
    """
    configured = os.environ.get("ORYVIA_RESEARCH_MODEL_DIR")
    if configured:
        return Path(configured)
    for launcher in bundled_model_launchers():
        if launcher.is_file():
            found = _MODEL_ROOT_LINE.search(launcher.read_text(encoding="utf-8-sig"))
            if found:
                return Path(found.group(1))
    return None


def key_file():
    """The service's API key file: ORYVIA_RESEARCH_KEY_FILE, or service/api-key.txt in the model folder."""
    configured = os.environ.get("ORYVIA_RESEARCH_KEY_FILE")
    if configured:
        return Path(configured)
    folder = model_dir()
    return folder / "service" / "api-key.txt" if folder is not None else None


def local_headers():
    headers = {"Content-Type": "application/json"}
    token = os.environ.get("ORYVIA_RESEARCH_TOKEN")
    if not token:
        keyfile = key_file()
        if keyfile is not None and keyfile.is_file():
            token = keyfile.read_text(encoding="utf-8-sig").strip()
    if token:
        headers["Authorization"] = "Bearer " + token
    return headers


def local_json(path, body=None, timeout=2, pending=None):
    headers = local_headers()
    request = urllib.request.Request(endpoint()+path, data=None if body is None else json.dumps(body, ensure_ascii=False).encode(), headers=headers)
    if pending is not None:
        target = urllib.parse.urlsplit(request.full_url)
        client = network_gate.connection(target, purpose='local research model', timeout=timeout)
        try:
            client.connect()
            def disconnect():
                if client.sock:
                    client.sock.shutdown(socket.SHUT_RDWR)
            pending.attach(disconnect)
            client.request(request.get_method(),target.path,body=request.data,headers=headers)
            # A cancellable buffered reader also handles chunked responses and
            # cancellation after headers, including Winsock's blocking reads.
            reader = _InterruptibleReader(client.sock, pending, timeout)
            with http.client.HTTPResponse(reader, method=request.get_method()) as response:
                response.begin()
                if response.status != 200:
                    raise ValueError("The local model declined the request.")
                data = response.read(1500001)
            if len(data)>1500000:
                raise ValueError("Unexpected model response size.")
            return json.loads(data)
        finally:
            client.close()
    opener = network_gate.build_opener(urllib.request.ProxyHandler({}), _NoRedirect())
    with network_gate.open(opener, request, purpose='local research model', timeout=timeout) as response:
        data = response.read(1500001)
    if len(data) > 1500000:
        raise ValueError("Unexpected model response size.")
    return json.loads(data)


def bundled_model_launchers():
    for directory in (ROOT.parent, ROOT.parent.parent):
        yield directory / "start_local_deepseek.ps1"
        yield directory / "启动本地DeepSeek.ps1"  # Original Windows packages.
    yield ROOT / "desktop" / "windows" / "optional" / "start_local_deepseek.ps1"


def launcher_path():
    configured = os.environ.get("ORYVIA_RESEARCH_START_SCRIPT")
    candidates = [Path(configured)] if configured else bundled_model_launchers()
    return next((path for path in candidates if path.is_file()), None)


def can_start_model():
    if os.name != "nt" or launcher_path() is None:
        return False
    folder = model_dir()
    return bool(folder and folder.is_absolute()
                and (folder / "DeepSeek-R1-Distill-Llama-8B-Q4_K_M.gguf").is_file()
                and (folder / "inference" / "b11712-vulkan" / "llama-server.exe").is_file())


# What the workstation offers, given to the model with every question (facts only, no results).
PROJECT_KNOWLEDGE = (
    "ORYVIA Workstation data types and where they go: genotypes (tables in either orientation, VCF, PLINK, HapMap) "
    "and phenotype tables run a genome-wide association scan (GLM) on the New analysis page; haplotype or carrier matrices "
    "with phenotypes go to haplotype effect analysis; covariates adjust the GLM; marker positions order Manhattan plots; "
    "a kinship matrix or sample groups open the full workflow (MLM); GWAS summary statistics (rMVP, GEMMA, PLINK) give "
    "posterior effects; reference genomes and annotation go to locus and gene annotation; sequences and alignments go "
    "to gene trees and gene families; sequencing reads go to read alignment; environments and trials go to environment "
    "structure; trial yields with sowing lists go to effect transfer; leaf spectra go to chlorophyll calibration. "
    "Harness Pilot leaves the default minimum allele frequency at zero and initially screens by minor allele count. "
    "The default count is 10 when the matched sample size and encoding can support it, and zero otherwise. "
    "For binary carrier data the count is the size of the smaller group. Inspect uncertainty when counts are low. "
    "For a common-variant study, specify a minimum allele frequency. The default marker missing rate is 0.2. "
    "Principal component suggestions use the usable genotype rank and leave residual degrees of freedom. "
    "The scan limits the block size to its working memory and available markers. "
    "ORYVIA's own methods: Effect estimation fits the adaptive-shrinkage (ASH) model of Stephens (2017) with a verified convergence "
    "bound and matches R ashr when priors are aligned (do not claim it is generally better); prob_repeat_positive/negative give the "
    "probability that an independent study measures the same direction; reference_interval_scope=within_trait gives simultaneous "
    "intervals for candidates picked after screening; direction calibration is optional and cannot foresee future reversals; the "
    "single-table eQTL/vGWAS entry tests mean and variance separately with BY correction; RSI keeps the baseline unless a frozen "
    "candidate gains in separate confirmation groups."
)
REPLY_SHAPE = (
    " Start with the direct answer in one sentence. Then give the basis from the supplied extracts or workspace. "
    "If the user can act on this page, end with one line that begins with the requested language's word for 'Next step'. "
    "Write plain sentences; no greetings, no headings, no lists of three for decoration, no closing summary."
)


def harness_folder():
    """The local Harness folder: ORYVIA_RESEARCH_HARNESS_DIR, or the deepseek-harness folder beside the tools folder
    that holds the model (model_dir().parents[2]). None when no model folder is known."""
    configured = os.environ.get("ORYVIA_RESEARCH_HARNESS_DIR")
    if configured:
        return Path(configured)
    folder = model_dir()
    if folder is None or len(folder.parents) < 3:
        return None
    return folder.parents[2] / "deepseek-harness"


def harness_paths():
    folder = harness_folder() or Path("harness-not-configured")
    return folder/".venv"/"Scripts"/"python.exe", folder/"ask_local.py"


def _managed_script():
    """Only the local installation's canonical endpoint and fixed launcher are stoppable."""
    if os.name != "nt":
        return None
    try:
        if endpoint() != "http://127.0.0.1:54348/v1":
            return None
    except ValueError:
        return None
    chosen = launcher_path()
    if chosen is None:
        return None
    return next((path for path in bundled_model_launchers()
                 if path.is_file() and chosen.resolve() == path.resolve()), None)


def _launcher_status(script, action):
    if action not in {"Status", "Stop"}:
        raise ValueError("Unsupported local model operation.")
    binary = Path(os.environ["SystemRoot"])/"System32"/"WindowsPowerShell"/"v1.0"/"powershell.exe"
    result = run_bounded([str(binary), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", str(script), "-Action", action],
                            capture_output=True, timeout=22, creationflags=subprocess.CREATE_NO_WINDOW)
    if result.returncode:
        raise OSError("The local launcher could not verify the model process.")
    doc = json.loads(result.stdout.decode("utf-8-sig"))
    if not isinstance(doc,dict) or doc.get("endpoint")!="http://127.0.0.1:54348/v1" or doc.get("model")!=MODEL:
        raise ValueError("Unknown launcher response.")
    return doc


def _owned_ready(script):
    try:
        doc = _launcher_status(script, "Status")
        return doc.get("status")=="ready" and doc.get("managed") is True
    except (ValueError, OSError, subprocess.TimeoutExpired):
        return False


def status(management=True):
    try:
        ready = any(row.get("id") == MODEL for row in local_json("/models").get("data", []) if isinstance(row, dict))
    except (ValueError, OSError, TypeError, AttributeError):
        ready = False
    with _pending_lock:
        busy = bool(_pending)
        releasing = _releasing_model
    script = _managed_script() if ready and management and not releasing else None
    return {"ready":ready, "harness_installed":all(p.is_file() for p in harness_paths()), "model_id":MODEL,
            "can_start":can_start_model(), "can_release":bool(script and _owned_ready(script)),
            "research_busy":busy, "release_in_progress":releasing}


def start():
    global _launcher
    with _start_lock:
        now = status()
        if now["ready"]:
            return {**now, "state":"ready"}
        script = launcher_path()
        if not now["can_start"] or script is None:
            return {**now, "state":"unavailable"}
        if _launcher is None or _launcher.poll() is not None:
            binary = Path(os.environ["SystemRoot"])/"System32"/"WindowsPowerShell"/"v1.0"/"powershell.exe"
            _launcher = subprocess.Popen([str(binary), "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", str(script)],
                                         stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                         creationflags=subprocess.CREATE_NO_WINDOW)
        return {**now, "state":"starting"}


def release_model():
    """An explicit desktop action. Reserve the model before checking the live owner."""
    global _releasing_model
    script = _managed_script()
    if script is None:
        return {"state":"unmanaged"}
    if not _start_lock.acquire(blocking=False):
        return {"state":"busy", "reason":"operation_in_progress"}
    claimed = False
    try:
        with _pending_lock:
            if _pending:
                return {"state":"busy", "reason":"requests_active"}
            if _releasing_model:
                return {"state":"busy", "reason":"operation_in_progress"}
            _releasing_model=claimed=True
        if not _owned_ready(script):
            return {"state":"unmanaged"}
        try:
            doc = _launcher_status(script,"Stop")
        except (OSError, ValueError, subprocess.TimeoutExpired):
            return {"state":"release_failed"}
        if doc.get("status")=="busy":
            return {"state":"busy", "reason":"connections_active"}
        if doc.get("status")=="unmanaged":
            return {"state":"unmanaged"}
        return {"state":"released" if doc.get("status")=="stopped" else "release_failed"}
    finally:
        if claimed:
            with _pending_lock:
                _releasing_model=False
        _start_lock.release()


@functools.lru_cache(maxsize=1)
def knowledge(*, load_ranker=True):
    data = json.loads((ROOT/"static"/"guide_answer_knowledge.json").read_text(encoding="utf-8-sig"))
    data["entries"] = [entry for entry in data["entries"] if entry["id"] not in {"guide_scope","local_guide_updates"}]
    additions = json.loads((ROOT/"static"/"home_research_topics.json").read_text(encoding="utf-8-sig"))
    for topic in additions:
        key = topic["id"]
        data["sources"].append({"id":key, "title":topic["citation"], "url":topic["source"],
                                "local_documents":["docs/"+topic["doc"]]})
        aliases = topic.get("aliases", [[] for _ in LOCALES])
        languages = {lang:{"question":topic["title"][idx], "answer":topic["answer"][idx], "aliases":aliases[idx]}
                     for idx, lang in enumerate(LOCALES)}
        data["entries"].append({"id":key,"locales":languages,"keywords":topic["keywords"],
                                "source_ids":[key], "page":topic["page"],
                                **{field:dict(zip(LOCALES,topic[field])) for field in ("inputs","example")}})
    book = Knowledge(ROOT, data=data)
    model_file = ROOT / "static" / "research_ranker.json"
    if load_ranker and model_file.is_file():
        from research_retriever import ManualRanker
        asset = json.loads(model_file.read_text(encoding="utf-8"))
        from research_concepts import Lexicon
        book.research_ranker = ManualRanker(book.entries, asset, lexicon=Lexicon(ROOT, book.entries))
        # Lower bound of the clarify band per locale (tier two); the answer threshold is the ranker's own.
        book.research_ranker.clarify_thresholds = {k: float(v) for k, v in (asset.get("clarify_score_by_locale") or {}).items()}
        # The independent multilingual evaluation has not cleared hybrid ranking for routine use.
        if os.environ.get("ORYVIA_RESEARCH_HYBRID") == "1":
            from research_embedding import load_entry_vectors
            from research_retriever import load_hybrid_parameters
            vectors = load_entry_vectors(book.entries)
            parameters = load_hybrid_parameters() if vectors is not None else None
            if parameters is not None:
                book.research_ranker.attach_semantic(vectors, parameters)
    return book


def measurement_record_question(question):
    """Recognize a decision about an observed value; distribution tails alone are inconclusive."""
    unusual = re.search(
        r"罕[见見]|稀有|[极極]端|[异異]常|偏[离離]|偏[高低矮]|反常|"
        r"\b(?:unusual(?:ly)?|outliers?|outlying|atypical|unexpectedly|extreme|outside the predicted range)\b|"
        r"\brare (?:phenotype|observation|measurement|value)\b|atypique|inusual|at[ií]pic|ezohiko", question, re.I)
    adjudication = re.search(
        r"改值|[改纠糾校矯矫]正|[测測]量[错錯誤误]|[错錯誤误][值差]|核[查實实]|改原|改[写寫]|保留|保存|[删刪]除|"
        r"\b(?:measurement error|measured incorrectly|mistake|miscoded|wrong|flag|retain|keep|discard|correct(?:ed)?|replace)\b|"
        r"erreur de mesure|error de (?:medición|mesura)|neurketa.akats|corrig[ée]|corregir", question, re.I)
    documented_unit = re.search(
        r"(?:已核[实實]|[确確][认認]|查明|原始[记記][录錄]|verified|confirmed|documented|original record).{0,65}"
        r"(?:[单單]位|unit|transcription|[录錄]入|[转轉][录錄])", question, re.I)
    return bool(unusual and adjudication or documented_unit and re.search(
        r"副本|原[值表]|另存|校正|更正|保留|derived|copy|correct|retain|preserve", question, re.I))


def sample_alignment_question(question):
    """Identify a table-join question without overriding sequence-alignment or plotting questions."""
    sample_key = re.search(
        r"(?:[样樣]本|材料|行).{0,6}(?:[顺順]序|次序|[编編][号號]|ID)|"
        r"(?:[样樣]本|材料).{0,7}(?:[对對]不上|前[导導]零)|"
        r"\b(?:sample (?:ids?|identifiers?|order)|row order|leading zero(?:es|s)?)\b|"
        r"(?:ordre|orden|ordre des lignes|ordre de les files|identifiant|identificador|lagin.{0,14}ordena)",
        question, re.I)
    table_join = re.search(
        r"[对對]齐|對齊|核[对對]|[对對]不上|匹配|[导導匯]入|前[导導]零|"
        r"基因型.{0,15}表型|表型.{0,15}基因型|"
        r"\b(?:align(?:ing|ment)?|match(?:ing)?|join(?:ing)?|import(?:ing)?|tables?|phenotypes?)\b|"
        r"(?:tableaux|phénotyp|taules|tablas|fenotip|tauletan|inport|correspondent|concord)",
        question, re.I)
    return bool(sample_key and table_join)


_SIGN_DEFINITION = r"^\s*(?:(?:什么是|什麼是|what is(?: the)?|define)\s*)?(?:lfsr|local false sign rate)\s*(?:表示什么|表示什麼|是什么意思|是什麼意思)?[？?.!！ ]*$"
_GENETIC_DEFINITION = (
    r"^\s*(?:(?:什么是|什麼是|what is(?: (?:a|the))?|what does|define)\s*)?"
    r"(?:{term})(?:\s*(?:是什么意思|是什麼意思|表示什么|表示什麼|mean))?"
    r"(?:[？?，,。 ]*(?:(?:in|using) (?:one|a single) sentence|[请請]?用一句[话話](?:回答|解释|解釋)?))?"
    r"[？?.!！。 ]*$"
)
_GENETIC_DEFINITIONS = {
    "ld": _GENETIC_DEFINITION.format(term=r"连锁不平衡|連鎖不平衡|linkage disequilibrium|LD"),
    "haplotype": _GENETIC_DEFINITION.format(term=r"单倍型|單倍型|haplotypes?"),
}


def _linked_marker_topic(question):
    markers = r"\blinked (?:markers?|variants?|SNPs?)\b|\bmarkers? in (?:high |strong )?LD\b|[连連][锁鎖](?:的)?[标標][记記]"
    signals = r"\b(?:peaks?|association signals?|marginal associations?)\b|[关關][联聯][信訊][号號]|[边邊][际際][关關][联聯]|[峰峯]"
    interpretation = r"\b(?:why|explain|tag(?:s|ging)?)\b|[为為][什甚][么麼]|[为為]何|[解说說][释釋明]"
    if not all(re.search(pattern, question, re.I) for pattern in (markers, signals, interpretation)):
        return None
    conditioning = r"\bconditional (?:association|analysis|tests?)\b|\bconditioning on\b|[条條]件(?:[关關][联聯]|[检檢][验驗]|分析)"
    return "conditional_joint" if re.search(conditioning, question, re.I) else "ld"


# SI symbols are case-sensitive (mm is a length; mM is a concentration).
_LENGTH_WORDS = {
    "m": (r"met(?:er|re)s?|m[èe]tres?|metros?", r"米|公尺"),
    "cm": (r"centimet(?:er|re)s?|centimètres?|centímet(?:ro|re)s?|zentimetro", r"厘米|釐米|公分"),
    "mm": (r"millimet(?:er|re)s?|millimètres?|milímet(?:ro|re)s?|mil·límetres?|milimetro", r"毫米|公釐"),
}
_LENGTH_BOUNDARY = "A-Za-zÀ-ÖØ-öø-ÿμµ_"
METRIC_LENGTH_TOKEN = re.compile("|".join(
    rf"(?P<{unit}>(?<![{_LENGTH_BOUNDARY}])(?:{unit}|(?i:{words}))(?![{_LENGTH_BOUNDARY}])"
    rf"|(?<![千微纳奈皮厘毫公玉])(?:{chinese}))"
    for unit, (words, chinese) in _LENGTH_WORDS.items()
))
_SPREAD = re.compile(
    r"\b(?:variances?|standard (?:deviations?|errors?)|SD|SE|varianzas?|variànci(?:a|es)|"
    r"écarts?[ -]types?|desviaci(?:ón|ó) (?:estándar|estàndard)|bariantza\w*|"
    r"(?:errore|desbideratze) estandar\w*)\b|方差|變異數|变异数|[标標][准準](?:差|[误誤])", re.I)
_LENGTH_CONNECTOR = re.compile(
    r"\s*(?:(?:to|into)(?:\s+(?:a|the))?|à|aux|a|en|→|->|[换換](?:算)?[为為成到至]?|"
    r"[转轉](?:[换換])?[为為成到至]|改[为為成]|到|至)\s*", re.I)


def metric_scale_change(question):
    """Return one directed change of the measured length for spread on its original scale."""
    if not _SPREAD.search(question):
        return None
    # Basque marks the source and destination on the unit names themselves.
    question = re.sub(r"\b(zentimetro|milimetro|metro|cm|mm|m)-?(?:eta|ta)?tik\s+"
                      r"(zentimetro|milimetro|metro|cm|mm|m)-?(?:eta|ta)?ra\b",
                      r"\1 → \2", question)
    if re.search(r"\b(?:log(?:arithm(?:ic)?)?|log[12]0?|ln|standardized|standardised|"
                 r"coefficient of variation|coefficient de variation|coeficient[e]? de variaci[oó]n?|"
                 r"logarithm\w*|logaritm\w*|corr[eé]l\w*|covari\w*|squared|square|cubic)\b"
                 r"|[对對][数數]|[标標][准準]化|[协協]方差|[变變][异異]系[数數]"
                 r"|(?:only|just) (?:the )?label|without (?:re)?scal|只改.{0,4}[标標][签籤]"
                 r"|\b(?:not|never) convert|\bdo(?:n.t| not) convert|不(?:予|要)?[转轉换換]", question, re.I):
        return None
    tokens = list(METRIC_LENGTH_TOKEN.finditer(question))
    pairs = [(left, right) for left, right in zip(tokens, tokens[1:])
             if _LENGTH_CONNECTOR.fullmatch(question[left.end():right.start()])]
    if len(pairs) != 1:
        return None
    left, right = pairs[0]
    if re.search(r"(?:[/·⋅]|\bper)\s*$", question[:left.start()], re.I) or re.match(
            r"\s*(?:[/·⋅^²³⁻]|[23]\b|per\b|par (?:seconde|heure)|每)", question[right.end():], re.I):
        return None
    return left.lastgroup, right.lastgroup


DIRECTION_GUIDANCE = (
    "Separate three decisions in this answer. State the counted allele or explicit contrast and the coding of "
    "the measured trait, which define the raw coefficient's sign. Explain that changing the breeding goal alone "
    "leaves that raw coefficient unchanged; the goal determines whether the change is desirable. In a height "
    "example, a positive slope on height means taller per counted allele; a short-stem goal favours shorter plants. "
    "A goal-oriented benefit field is distinct from the original beta."
)


def _allele_dosage_contrast(question):
    """Recognize a question about changing the counted allele on the regression scale."""
    allele = r"(?:allele|allèle|alelo|al·lel)\w*\b(?!['’]s?\b)"
    verb = (r"(?:switch|swap|revers|recod|chang|permut|invers|cambi|intercambi|"
            r"canvi|intercanvi|aldat|truk)\w*")
    qualifier = r"(?:the |which |my |an? |the two |l['’]|el |los |d['’]|un |counted |effect |reference |coded |tested |dosage )"
    switch = re.search(r"等位基因.{0,14}(?:[换換]成|互[换換]|[对對][调調]|改[为為])|"
                       r"(?:交[换換]|互[换換]|更[换換]|重[编編][码碼]|改[为為]|[对對][调調])"
                       r"(?:了|所|被|[计計][数數]|[效應应]+|[参參]考|另一[种種個个]?|两[个個种種]|兩[个個種]){0,3}等位基因|"
                       + r"\b" + verb + r"\s+" + qualifier + r"{0,4}" + allele + r"|\b"
                       + allele + r"\s+(?:(?:compté|contado|comptat|zenbatua|zenbatutako)\w*\s+)?" + verb, question, re.I)
    slope = re.search(r"β|[变變][号號]|斜率|符[号號]|[係系][数數]|"
                      r"\b(?:beta|slope|coefficient|coeficient|sign|signe|signo|zeinu|malda|pendiente|pendent)\w*", question, re.I)
    # A breeding target can change while the allele coding explicitly stays fixed.
    unchanged = re.search(r"(?:不|未|没有|沒有)(?:曾|再)?(?:改[变變]|更[换換]|[调調][换換]|改[换換])"
                          r".{0,8}等位基因|等位基因.{0,6}(?:不[变變]|保持原[样樣])|"
                          r"(?:without|did not|do not|not) (?:chang|switch|swapp|recod)\w*.{0,16}allele", question, re.I)
    return bool(switch and slope and not unchanged)


def _reverses_contrast(question):
    return bool(re.search(r"等位基因.{0,18}(?:[换換]成|互[换換]|[对對][调調])|"
                          r"(?:交[换換]|互[换換]|[对對][调調]|改[为為]另一).{0,14}(?:等位基因|[对對]照|[组組])|"
                          r"(?:翻[转轉]|反[转轉]).{0,10}(?:性[状狀]|表型)[编編][码碼]|"
                          r"(?:switch|swap|revers)\w*.{0,24}(?:allele|contrast|phenotype coding)", question, re.I))


def direction_response_rules(question, locale):
    if locale not in ("zh-Hans", "zh-Hant"):
        return DIRECTION_GUIDANCE
    if _reverses_contrast(question):
        return ("根据题意讨论重编码：恒定倍性、同一批观测、含截距的加性模型中，改计数另一等位基因或交换对照，"
                "原始斜率反号。只改变育种目标仍不会改变原始斜率。先回答本题的比较，区分两种改变。")
    return ("分别说明这个系数描述什么，以及该变化是否符合目标。若问只改育种目标会不会使系数变号，答案是不会。"
            "编码和模型保持不变时，单独改变育种目标不会改变原始 β，原来为正仍为正。"
            "按厘米记录时，计数等位基因的正 β 表示每多一份预计株高增加。"
            "如果育种目标为矮秆，增高不利；改为负号的是按目标另算的效益分，并非原始回归系数。"
            "回答原始系数与是否有利这两件事即可。除非题目明确更换计数等位基因或翻转表型编码，请不要举重编码或换单位的例子。")


def direction_claim_conflicts(text, question=""):
    """Detect an inverted interpretation; preserve genuine discussion of changing the allele or contrast."""
    sign = r"(?:(?:原始|回[归歸])?[效係系][应應数數]的?(?:正[负負]|符[号號]|方向)|(?:原始)?(?:β|beta)的?(?:符[号號]|正[负負]|方向))"
    goal = r"(?:(?:研究|育[种種]|[选選][择擇]|育成)目[标標的]|目[标標])"
    direct = (re.search(sign + r"(?:是|取[决決])?(?:于|於|由)" + goal, text, re.I) or
              re.search(goal + r"(?:本身|会|會)?[决決]定(?:了)?" + sign, text, re.I) or
              re.search(r"(?:sign|direction) of (?:the |a |an )?(?:raw )?(?:effect|coefficient|beta|β) "
                        r"(?:is determined by|depends on) (?:the )?(?:breeding|selection|research|study) (?:goal|objective)", text, re.I))
    if direct:
        return True
    is_chinese = bool(re.search(r"[\u4e00-\u9fff]", text))
    if is_chinese:
        # A bare yes/no or an ungrounded conclusion may sound plausible without explaining what defines β.
        # Require positive evidence for the factual claim, in addition to rejecting contradictions.
        raw = r"(?:β|beta|效[应應](?:值|方向)?|[係系][数數]|斜率|符[号號])"
        if re.search(r"(?<!有利)效[应應](?:的)?方向(?:[与與]|需要?根[据據]|要看|取[决決]).{0,10}" + goal, text):
            return True
        if _reverses_contrast(question):
            for clause in re.split(r"[。；;！？!?\n]|然而|但是|不过|不過", text):
                if re.search(r"(?:不|未|没有|沒有|并非|並非).{0,6}(?:[变變]|翻|反)", clause):
                    continue
                if re.search(r"(?:反[号號]|[变變][号號]|符[号號].{0,3}相反|正[负負].{0,3}(?:互[换換]|反[转轉]))", clause) and re.search(raw, clause, re.I):
                    return False
            return True
        fixed_sign = (r"(?:不[会會]?|未|保持不|[维維]持不)(?:受.{0,6}影[响響]|[发發]生.{0,3}[变變]|"
                      r"(?:改[变變]|[变變](?:[为為成号號])?|反[号號]|翻[转轉]))|"
                      r"(?:仍(?:然)?|依然|保持|[维維]持).{0,4}(?:正|原[样樣]|原有符[号號])")
        stable = bool(re.search(raw + r".{0,18}(?:" + fixed_sign + r")|(?:" + fixed_sign + r").{0,12}" + raw, text, re.I))
        coded = bool(re.search(r"(?:等位基因|[编編][码碼]|[对對]照).{0,26}(?:增(?:高|加)|更高|符[号號]|正[负負]|方向)|"
                               r"(?:符[号號]|效[应應]方向).{0,16}(?:等位基因|[编編][码碼]|[对對]照)", text))
        if not (stable or coded):
            return True
        if re.search(r"[变變][负負号號]|(?:beta|β|效[应應]).{0,12}(?:反[号號]|翻[转轉])", question, re.I):
            if not stable or text.lstrip().startswith(("不一定", "可能会", "可能會")):
                return True
        if re.search(r"有利|是否[好坏壞]|favo[u]?rable", question, re.I) and not re.search(
                r"有利|不利|有益|[违違]背|偏[离離]|不符合|[远遠][离離]", text):
            return True
    if re.search(r"[换換调調].{0,10}(?:等位基因|[对對]照)|等位基因.{0,16}(?:互[换換]|[调調][换換]|[换換]成)|"
                 r"swap|exchange|recode|reverse the contrast", question, re.I):
        return False
    # In a goal-only question a positive raw effect cannot become negative. Qualifiers about a goal-oriented
    # score or a separately changed allele are valid in their own clauses.
    for clause in re.split(r"[。；;！？!?\n]", text):
        if re.search(r"效益|有利方向效[应應]|目[标標][导導]向|重新[编編][码碼]|[调調][换換]|互[换換]|"
                     r"goal[- ]oriented|benefit score|swapp|switch.*allele|revers.*contrast", clause, re.I):
            continue
        if re.search(r"(?:原(?:来|來|始)的?正效[应應]|原始回[归歸]系[数數]|原始效[应應]|β\s*值?|beta).{0,7}"
                     r"(?<!不)(?:就|也|[将將会會]){0,3}(?:[变變](?:[为為成]|[号號])|翻[转轉]|反[号號])", clause, re.I):
            if not re.search(r"(?:不|未|没有|沒有|并非|並非).{0,5}(?:[变變]|翻|反)", clause):
                return True
        if re.search(r"(?:raw beta|raw coefficient|original positive effect).{0,10}(?:will|would|does) (?:flip|change sign|turn negative)", clause, re.I):
            return True
    return False


_RESULT_FIELDS = {
    "lfsr": r"(?<![a-z])lfsr(?![a-z])|local false sign rate|局[部域].{0,6}(?:符[号號]|[误誤]判)",
    "bayesian_sparse": r"(?<![a-z])(?:pip|bf)(?![a-z])|posterior inclusion probabilit|bayes factor|"
                       r"[贝貝][叶葉]斯因[子數]|后[验驗][纳納]入|後驗納入",
    "multiple_testing": r"(?<![a-z])q[- _]?(?:values?|值)|(?<![a-z])(?:bh|fdr)(?![a-z])|"
                        r"adjusted p[- ]?value|[校調调]正.{0,3}p\s*值",
    "effect": r"(?<![a-z])(?:beta|se)(?![a-z])|β|standard error|[標标][準准][误誤]|"
              r"(?<![a-z])p[- _]?(?:values?|值)",
}


def _result_field_topics(question):
    """Use authored field definitions for direct glossary questions in result tables."""
    requested = re.search(
        r"衡量什[么麼]|代表什[么麼]|是什[么麼]|什[么麼]是|有什[么麼](?:区[别別]|區別)|定[义義]|"
        r"(?:what (?:is|are)|what (?:does|do).{0,55}(?:mean|measure)|"
        r"define|definition|difference between|que signifie|qu.est.ce que|"
        r"qu[èé] (?:es|significa|és)|zer (?:da|neurtzen|adierazten))", question, re.I)
    case_specific = re.search(
        r"\b(?:my|our) (?:samples?|data|results?|table|study)|\bwhat (?:is|are) (?:the )?(?:best|optimal)|"
        r"\b(?:given|when|if)\b.{0,30}\d|(?:我的|我们的|我們的).{0,6}(?:样本|樣本|数据|資料|结果|結果)|"
        r"(?:已知|[假若]设|假設|如果).{0,32}\d", question, re.I)
    if not requested or case_specific or _allele_dosage_contrast(question) or metric_scale_change(question):
        return []
    topics = [topic for topic, expression in _RESULT_FIELDS.items() if re.search(expression, question, re.I)]
    if "multiple_testing" in topics and "effect" in topics:
        # The P in "adjusted P value" belongs to the adjusted field.
        raw = re.sub(r"adjusted p[- ]?value|[校調调]正.{0,3}p\s*值", "", question, flags=re.I)
        if not re.search(_RESULT_FIELDS["effect"], raw, re.I):
            topics.remove("effect")
    return topics


def named_entries(book, question):
    normalized = question.strip().rstrip("?？.!。").casefold()
    if normalized:
        exact = [entry for entry in book.entries if any(
            translation["question"].strip().rstrip("?？.!。").casefold() == normalized
            for translation in entry["locales"].values())]
        if len(exact) == 1:
            return exact
    fields = _result_field_topics(question)
    if fields:
        by_id = {entry["id"]: entry for entry in book.entries}
        return [by_id[topic] for topic in fields]

    patterns = {
        "two_file_gwas": r"^\s*how (?:to|(?:do|can) i) (?:run|perform|conduct|analy[sz]e|analysis) "
                         r"(?:a |an )?gwas(?:\s*[?!.]|\s*$|\s+(?:plz|please|with (?:only )?genotyp))",
        "lfsr": _SIGN_DEFINITION,
        **_GENETIC_DEFINITIONS,
        "repeated_trial_counts": r"(?:每皿|每批|不同分母|三[次皿]).{0,22}(?:種子數|种子数|萌[发發]率|[计計][数數]噪[声聲])|(?:replicate|trial).{0,20}(?:denominators|binomial count noise)",
        "vqtl_scale_projection": r"SIQReg|v(?:qtl|gwas).{0,32}(?:拉伸|伸缩|伸縮|尺度|降維|降维|scale|quartile|投影)|(?:方差|變異數).{0,12}(?:非线性降维|非線性降維)",
        "paired_training_mean": r"(?:历史|歷史|[发發][现現]群[体體]|[训訓][练練](?:集|群体|資料|数据)?).{0,3}(?:均值|平均值?).{0,16}(?:配对|配對|比较|比較|对照|對照)|(?:[预預][测測]|模型).{0,30}(?:与|與|和|比).{0,12}(?:历史|歷史|[训訓][练練]).{0,3}均值|(?:compar\w+|paired).{0,48}(?:training|historical) mean",
        "frozen_prediction_pair": (
            r"(?:獨立|独立|留出|held[ -]out|independent).{0,40}(?:两[个套种]|兩[個套種]|two).{0,10}(?:[预預][测測]|模型|predict|model)|"
            r"(?:两[个套种]|兩[個套種]|two).{0,10}(?:[预預][测測]|模型|predict|model).{0,45}(?:獨立|独立|留出|held[ -]out|independent)"
        ),
        "roster_marker_projection": r"project-baseline|\bOLS64\b|(?:播[种種]名[册冊]|产量标记|產量標記).{0,28}(?:预测|預測|输入|輸入|变号|變號|效应|效應)|(?:yield marker.{0,30}change sign|marker sign change|historical precision table|trial roster.{0,24}(?:marker|yield))",
        "multiple_genome_inputs": r"(?:几个|几份|多个|多份|兩個|幾份|多個|两份|两套|好几个|多[个個]水稻).{0,8}(?:基因[組组]|[组組][装裝])|多基因组比较|multiple (?:genomes|assemblies)|several genomes|NCBI Datasets|GenBank|(?:[组組][装裝]|基因[组組]|assembl(?:y|ies)).{0,12}FASTA|FASTA.{0,18}(?:[组組][装裝]|表型|phenotyp|assembl)",
        "batch_carrier_alias": r"(?:批次|批別|批别|batch).{0,65}(?:[携攜][带帶]|基因型|genotype|carrier)|(?:[携攜][带帶]|基因型|genotype|carrier).{0,65}(?:批次|批別|批别|batch)|(?:完全|部分).{0,4}(?:混[杂雜]|共[线線]).{0,12}批次",
        "hap_effect_by_annotation": r"(?<![a-z])og(?![a-z])|直系同源|orthogroup",
        "qc_original_or_verified_copy": r"(?:罕[见見]|稀有).{0,9}(?:表型|性[状狀]|株高|穗[长長])|[極极]端.{0,4}表型|rare.{0,12}phenotype|observed and predicted measurements",
        "calibration_blank_rank": r"(阴性|陰性|空白).{0,6}(对照|對照)|calibration blanks|matched filter|匹配[滤濾]波",
        "branch_gain_loss": r"未判[读讀]|祖先[状狀][态態]|(分支|树枝|樹枝).{0,6}(丢失|喪失|获得|獲得)|undetected tip|gain and loss",
    }
    linked_topic = _linked_marker_topic(question)
    if linked_topic is not None:
        patterns[linked_topic] = r"^"
    tree = r"\b(?:decision|classification|regression) trees?\b|[决決]策[树樹]|\bCART\b"
    prediction = r"\bpredict\w*\b|\b(?:Brier|regression tree|classification tree)\b|[预預][测測]|[分类類]{2}|回[归歸]"
    if re.search(tree, question, re.I) and re.search(prediction, question, re.I):
        if not re.search(r"causal (?:tree|forest)|因果[树樹森]", question, re.I):
            patterns["grouped_decision_tree"] = tree
    allocation = r"\b(?:stratified sample allocation|Neyman allocation)\b|奈曼分配|分[層层]抽[样樣]"
    if re.search(allocation, question, re.I) or (
        re.search(r"\bstratified sampling\b", question, re.I)
        and re.search(r"\ballocat\w*\b|\bsample size\b", question, re.I)
    ):
        patterns["stratified_sample_allocation"] = r"^"
    contrast = r"\b(?:linear contrast|contrast estimab\w*)\b|[线線]性[对對]比|[对對]比.{0,10}(?:可[估辨识識]|能否估)"
    rank = r"\b(?:rank deficient|rank-deficient|null space|row space|estimab\w*)\b|[秩零核][亏虧空]|行空[间間]|可估[计計]"
    collection = r"\b(?:follow-up measurements?|additional measurement blocks?|minimum.cost)\b|[补補][测測]|最低成本"
    if re.search(collection, question, re.I) and re.search(
            r"\b(?:estimab\w*|cubic contrast|higher.order contrast|contrast support plan)\b|[对對]比|可[辨识識]|高[阶階]项", question, re.I):
        patterns["contrast_support_plan"] = r"^"
    elif re.search(contrast, question, re.I) and re.search(rank, question, re.I):
        patterns["linear_contrast_identification"] = contrast
    trial = r"\b(?:sites?|multi.environment|locations?)\b|[试試][点點]|[试試][验驗]地点|多[环環]境"
    replicate = r"\breplicat\w*\b|\brepeat(?:ed)? measurements?\b|重[复複覆]|[复複][测測]"
    comparison = r"\b(?:pool\w*|compar\w*|variet\w*|cultivar\w*|phenotyp\w*|plant height)\b|品[种種]|表型|株高|合[并併]"
    if all(re.search(pattern, question, re.I) for pattern in (trial, replicate, comparison)):
        patterns["multisite_trial_replicates"] = trial
    if re.search(r"\b(?:negative controls?|blanks?)\b", question, re.I) and re.search(
            r"\brank\b|\bscore[ds]?\b|p[ -]?value|smallest attainable", question, re.I):
        patterns["calibration_blank_rank"] += r"|\b(?:negative controls?|blanks?)\b"
    adjustment = r"(?<![a-z])(?:BH|Benjamini[– -]Hochberg|FDR)(?![a-z])|多重[检檢][验驗]|false discovery rate"
    if re.search(adjustment, question, re.I) and re.search(
            r"校正|家族|范[围圍]|[筛篩][选選]|[概機机]率|控制|lfsr|posterior|chance|probabil|family|adjust|control|only", question, re.I):
        patterns["multiple_testing"] = adjustment
    elif re.search(r"(?<![a-z])lfsr(?![a-z])|local false sign rate", question, re.I) and re.search(
            r"零[点點]|[点點][质質]量|mass at zero|point mass|one half|0\.5", question, re.I):
        patterns["lfsr"] = r"(?<![a-z])lfsr(?![a-z])|local false sign rate"
    else:
        significance = r"(?<![a-z])p\s*(?:[-–]?\s*values?\b|值)|\bstatistical(?:ly)?\s+significan\w*|[统統][计計](?:上)?[显顯]著"
        practical_meaning = (
            r"(?:[实實][际際]|育[种種])(?:意[义義]|[价價]值)|"
            r"\bpractical (?:benefits?|significance|relevance|importance|value)\b"
        )
        breeding = r"育[种種]|[产產]量|\b(?:breeding|yield|marker[ -]assisted selection)\b"
        usefulness = (
            r"(?:作[为為]|用[于於来來]).{0,8}(?:育[种種]|[标標][记記])|"
            r"(?:[产產]量差|效[应應]|效果).{0,10}(?:小|不大|很弱)|"
            r"\b(?:useful|usefulness|worth using|too small to matter|"
            r"(?:little|tiny|small|negligible) (?:effects?|impact|benefits?))\b"
        )
        if re.search(significance, question, re.I) and (
            re.search(practical_meaning, question, re.I)
            or (re.search(breeding, question, re.I) and re.search(usefulness, question, re.I))
        ):
            patterns["effect_relevance_margin"] = significance
    if (re.search(r"候[选選].{0,10}(?:榜|排[名序]|[优優]先)|(?:rank|priorit)\w*.{0,20}(?:candidate|locus|gene)|candidate.{0,20}(?:rank|priorit)", question, re.I)
            and re.search(r"致因|因果|[概機机]率|caus|probabil", question, re.I)):
        patterns["ranking"] = r"候[选選]|rank|priorit|candidate"
    if (re.search(r"kinship|relatedness|亲缘|親緣", question, re.I)
            and re.search(r"\bPCs?\b|principal components?|主成分", question, re.I)
            and re.search(r"random effect|mixed model|simple regression|随机效应|隨機效應|混合模型", question, re.I)):
        patterns["glm_mlm"] = r"kinship|relatedness|亲缘|親緣"
    height_context = re.search(r"株高|表型|[测測]量|plant height|phenotyp|measur", question, re.I)
    if metric_scale_change(question):
        patterns["phenotype_measurement_units"] = r"^"
    elif height_context and re.search(r"厘米|毫米|公分|公釐|釐米|centim[eè]tr|millim[eè]tr|\b(?:cm|mm)\b", question, re.I):
        patterns["phenotype_measurement_units"] = r"厘米|毫米|公分|公釐|釐米|centim[eè]tr|millim[eè]tr|\b(?:cm|mm)\b"
    matches = [(match.start(), identifier) for identifier, pattern in patterns.items()
               if (match := re.search(pattern, question, re.I))]
    if sample_alignment_question(question):
        matches.append((0, "sample_alignment"))
    if measurement_record_question(question) and not any(key == "qc_original_or_verified_copy" for _, key in matches):
        matches.append((0, "qc_original_or_verified_copy"))
    sign = re.search(r"[正负負]效[应應]|效[应應]方向|[变變][号號]|[变變](?:正|[负負])|符[号號]|β|\bbeta\b|"
                     r"(?:positive|negative) (?:effect|slope)|(?:effect sign|sign of|change sign|flip sign)", question, re.I)
    interpretation = re.search(r"有利|不利|育[种種]|矮[秆稈]|有益|目[标標]|favou?rable|benefit|desirable|breeding goal|shorter plants|"
                               r"等位基因|[对對]照[组組]|表型(?:[编編][码碼]|反[转轉])|比[较較][顺順]序|counted allele|"
                               r"effect allele|reference allele|group contrast|phenotype coding", question, re.I)
    if (sign and interpretation) or _allele_dosage_contrast(question):
        if not metric_scale_change(question) and not re.search(r"度量|[单單]位|换算|換算|unit|convert", question, re.I):
            matches = [(pos, key) for pos, key in matches if key != "phenotype_measurement_units"]
        matches.append((0, "direction"))
    by_id = {entry["id"]: entry for entry in book.entries}
    return [by_id[identifier] for _, identifier in sorted(matches) if identifier in by_id]


def documented_answer(facts, question, focus):
    """Return the localized input contract or a design-identifiability result."""
    fields = _result_field_topics(question) if focus == "answer" else []
    if fields and fields == [fact["id"] for fact in facts]:
        definitions = []
        for fact in facts:
            if fact["id"] == "bayesian_sparse":
                definitions.append(fact["example"].rsplit("\n\n", 1)[-1])
            elif fact["id"] == "multiple_testing":
                definitions.append(fact["example"] or fact["answer"])
            else:
                definitions.append(fact["answer"])
        return "\n\n".join(definitions)
    if len(facts) != 1 or focus not in {"answer", "inputs", "example"}:
        return None
    fact = facts[0]
    topic = fact["id"]
    if focus == "answer" and topic == "direction" and _allele_dosage_contrast(question):
        return fact.get("example") or None
    if focus == "answer" and topic in {"ld", "haplotype", "conditional_joint"}:
        first, separator, rest = fact["answer"].partition("\n\n")
        if separator:
            definition = _GENETIC_DEFINITIONS.get(topic)
            if definition and re.fullmatch(definition, question, re.I):
                return first
            if _linked_marker_topic(question) == topic:
                return rest.split("\n\n", 1)[0] if topic == "ld" else first
    if topic == "glm_mlm" and focus == "answer" and re.search(
            r"\bPCs?\b|principal components?|主成分", question, re.I) and re.search(
            r"kinship|relatedness|亲缘|親緣", question, re.I):
        return fact["answer"]
    # These entries describe identifiable quantities on the original measurement
    # scale. A paraphrase can reverse the conclusion after within-group scaling.
    if topic in {"shared_trait_normalization", "effect_relevance_margin", "adaptive_scale_cv_residual",
                 "vqtl_scale_projection", "repeated_trial_counts", "grouped_decision_tree",
                 "stratified_sample_allocation", "linear_contrast_identification", "contrast_support_plan",
                 "multisite_trial_replicates"}:
        reply = fact.get(focus) or fact["answer"]
        return "\n".join(map(str,reply)) if isinstance(reply,list) else str(reply)
    if (topic == "phenotype_measurement_units" and focus == "answer" and wants_one_sentence(question)
            and re.search(r"有什么用|有什麼用|为[什甚]么|為什麼|意义|意義|why|what.*purpose|à quoi|pourquoi|por qué|per què|zergatik", question, re.I)
            and not re.search(r"\d|举例|舉例|例如|换算成|換算成|方差|误差传播|誤差傳播|variance|example|convert.*(?:to|into)", question, re.I)):
        return fact["answer"]
    same_carriers = topic == "hap_effect_by_annotation" and re.search(
        r"同一批|完全相同|identical carrier|same (?:set|individuals)", question, re.I)
    undetected_tip = topic == "branch_gain_loss" and re.search(
        r"没有检出|沒有檢出|未检出|未檢出|未判读|未判讀|undetected|not detected", question, re.I)
    assembly_inputs = topic == "multiple_genome_inputs" and (
        focus == "inputs" or question.strip() == fact.get("title") or re.search(
            r"提供|需要|输入|輸入|哪些文[件檔]|哪些檔案|只有|僅有|仅有|没有.{0,10}表型|沒有.{0,10}表型|"
            r"what.*(?:need|file)|inputs?|files?|without.*phenotyp|only.*fasta|fournir|necesit|calen",
            question, re.I))
    sign_definition = topic == "lfsr" and focus == "answer" and (
        question.strip() == fact.get("title") or re.fullmatch(_SIGN_DEFINITION, question, re.I)
        or re.search(r"零[点點]|[点點][质質]量|mass at zero|point mass|one half|0\.5", question, re.I))
    conceptual = focus == "answer" and (
        topic == "ranking" and re.search(r"致因|因果|caus", question, re.I)
        or topic == "multiple_testing" and re.search(
            r"概率|機率|可能性|FDR|全[体體部]|[筛篩][选選]|家族|chance|probability|family|posterior|only.*hits", question, re.I))
    if conceptual and topic == "ranking":
        return fact["answer"].split("\n\n", 1)[0]
    if conceptual and topic == "multiple_testing" and not re.search(r"lfsr|q_value|列名|字段|欄位|工作站|ORYVIA|column", question, re.I):
        return fact["answer"].split("\n\n", 1)[0]
    sample_join = topic == "sample_alignment" and (sample_alignment_question(question) or question.strip() == fact.get("title"))
    documented_qc = topic == "qc_original_or_verified_copy" and measurement_record_question(question)
    roster_request = topic == "roster_marker_projection" and (focus in {"inputs", "example"} or question.strip() == fact.get("title"))
    reference_comparison = topic in {"paired_training_mean", "frozen_prediction_pair"} and not re.search(r"\d", question)
    if not (sign_definition or conceptual or sample_join or roster_request or reference_comparison or topic == "batch_carrier_alias" or assembly_inputs or same_carriers or undetected_tip or documented_qc):
        return None
    field = focus
    if same_carriers and focus == "answer":
        qualified = re.search(
            r"(?:部分|不完全|并非|並非|并不|並不|不是|不屬於|不属于|不总是|不總是|未必|不一定|not|partly|partially)"
            r".{0,14}(?:同一批|完全相同|相同|identical|same)", question, re.I)
        if not qualified:
            field = "example"
    reply = fact.get(field) or fact["answer"]
    return "\n".join(map(str,reply)) if isinstance(reply,list) else str(reply)


# A request for the answer in another language, in each interface language. The matched phrase is removed
# from the retrieval question, and the requested locale becomes the answer language for that turn.
_LANGUAGE_REQUESTS = (
    (r"(?:請|请)?(?:用|以)英(?:文|語|语)(?:回答|回复|回覆|作答|解释|說明|说明)?|英(?:文|語|语)(?:回答|回复|回覆|作答)", "en"),
    (r"\b(?:answer|reply|respond|write|explain|say)\b[^.?!]{0,14}\bin eng(?:lish)?\b|\bin eng(?:lish)?\b|english please|please (?:answer )?in english", "en"),
    (r"r[ée]ponds?\s+en\s+anglais|en\s+anglais", "en"),
    (r"responde(?:r)?\s+en\s+ingl[ée]s|en\s+ingl[ée]s", "en"),
    (r"respon\s+en\s+angl[èe]s|en\s+angl[èe]s", "en"),
    (r"ingelesez(?:\s+erantzun)?", "en"),
    (r"en\s+fran[cç]ais|r[ée]ponds?\s+en\s+fran[cç]ais|用法语|用法文|請用法文|请用法语", "fr"),
    (r"en\s+espa[nñ]ol|en\s+castellano|用西班牙[文语語]", "es"),
    (r"en\s+catal[àa]|用加泰[羅罗]尼亞語|用加泰罗尼亚语|用加泰[羅罗]尼[亞亚]語?", "ca"),
    (r"en\s+euskara|euskaraz", "eu-BI"),
)
_FILLER_WORDS = re.compile(r"(?<![A-Za-z])(?:plz|pls|please|thx)(?![A-Za-z])", re.I)


def request_language(question):
    """Return (question without the language request and filler words, requested locale or None)."""
    text = question
    requested = None
    for pattern, locale in _LANGUAGE_REQUESTS:
        match = re.search(pattern, text, re.I)
        if match:
            requested = locale
            text = text[:match.start()] + text[match.end():]
            break
    text = _FILLER_WORDS.sub(" ", text)
    text = re.sub(r"\s+", " ", text).strip(" ，,：:；;？?！!。.")
    return (text or question), requested


# Deterministic grounding check for a model answer: every number it states must appear in the supplied
# extract or the user's question. Numbers are compared by value, so 0,05 and 0.05 match and 100 000 and 100,000 match.
_NUMBER_TOKEN = re.compile(r"(?<![\w.])\d+(?:[.,]\d+)*")


def number_values(text):
    values = set()
    text = re.sub(r"(?<=\d)[   ](?=\d{3}(?!\d))", "", str(text or ""))  # 100 000 -> 100000
    for token in _NUMBER_TOKEN.findall(text):
        if re.fullmatch(r"[1-9]\d{0,2}(?:[.,]\d{3})+", token):
            token = re.sub(r"[.,]", "", token)  # thousands separators
        else:
            token = token.replace(",", ".")
        try:
            values.add(float(token))
        except ValueError:
            pass
    return values


def unsupported_numbers(answer, source):
    """Numbers stated in the answer that are neither in the supplied extract nor in the question."""
    return sorted(number_values(answer) - number_values(source))


def follows_previous(question):
    """Recognize a question that requests another facet of the preceding topic."""
    t = question.strip().casefold().strip(" ?？!！.。¿¡")
    return bool(re.fullmatch(
        r"(?:那|那么|那麼|它|这个|這個|这项|這項|具体|具體|请问|請問|请|請)*"
        r"(?:需要(?:哪些|什么|什麼|甚麼|哪些具体)?(?:输入|輸入|数据|資料|材料)|可以举个例子吗|可以舉個例子嗎|"
        r"举(?:个|一個|一个)?例(?:子)?|舉個例(?:子)?|如何设置|如何設置|怎么算|怎麼算|为什么|為什麼)(?:呢|吗|嗎)?"
        r"|(?:what (?:inputs|data)(?: (?:do i need|are needed|are required))?(?:,? then)?|can you give (?:me )?an example|"
        r"show me an example|why|why does it matter|pourquoi est-ce important|por qué importa|zergatik da garrantzitsua|per què importa|為什麼要看這個|为什么要看这个|which inputs|un exemple|quelles données(?: faut-il)?(?:,? alors)?|un ejemplo|(?:y )?qué datos(?: necesito)?(?:,? entonces)?|un exemple concret|ze datu|zein datu behar dira(?:,? orduan)?|(?:i )?quines dades calen(?:,? aleshores)?|de quelles données(?: a-t-on besoin)?|qué datos necesito|(?:y )?qué (?:entradas|insumos) (?:necesito|hacen falta))", t))


# Three tiers for a research question. Tier one (answer): the best manual score reaches the answer threshold.
# Tier two (clarify): it is in the band below that threshold and at or above the clarify threshold; the assistant
# neither answers nor refuses, it asks which topic is meant and offers the top entry titles. Tier three (low):
# nothing close, so small talk or the model path applies as before.
CLARIFY_TEXT = {
    "zh-Hans": "你问的是哪个主题？请选一个，或换个说法再问：",
    "zh-Hant": "你問的是哪個主題？請選一個，或換個說法再問：",
    "en": "Which topic do you mean? Choose one below, or ask in other words:",
    "fr": "Quel sujet voulez-vous dire ? Choisissez-en un ci-dessous, ou reformulez votre question :",
    "es": "¿Qué tema quiere decir? Elija uno de abajo o pregunte de otra manera:",
    "eu-BI": "Zein gai nahi duzu esan? Aukeratu bat behean, edo galdetu beste modu batean:",
    "ca": "Quin tema voleu dir? Trieu-ne un de sota, o pregunteu d’una altra manera:",
}


# The fourth clarify choice: "none of these" sends the same question to the general path, with the nearest entries as
# context. The client shows it after the three options and re-sends the question with route "general".
GENERAL_CHOICE = {
    "zh-Hans": "以上都不是，改用一般方式回答",
    "zh-Hant": "以上都不是，改用一般方式回答",
    "en": "None of these: answer in general",
    "fr": "Aucune de ces options : répondre de façon générale",
    "es": "Ninguna de estas: responder en general",
    "eu-BI": "Horietako bat ere ez: orokorrean erantzun",
    "ca": "Cap d’aquestes: respon de manera general",
}


def clarify_candidates(book, question, locale):
    """Up to three entries to offer when the manual gives no single clear answer; empty when the manual is not used."""
    ranker = getattr(book, "research_ranker", None)
    if ranker is None:
        return []
    tier, entries = ranker.decide(question, locale)
    return entries if tier == "clarify" else []


def general_context(book, question, locale, limit=5):
    """The manual entries the general path gives the model as context: the nearest few, in the answer language.
    They are context only; the decision has already been made as 'low', so they are never offered as the answer."""
    ranker = getattr(book, "research_ranker", None)
    if ranker is None:
        return []
    return book.evidence(ranker.nearest(question, locale, limit), locale)


def clarify_result(entries, locale):
    """The clarify answer: a question back to the user, and the entry titles as clickable suggestions."""
    text = CLARIFY_TEXT.get(locale, CLARIFY_TEXT["en"])
    titles = [entry["locales"].get(locale, entry["locales"]["en"])["question"] for entry in entries]
    return {"origin": "reference", "state": "clarify", "answer": text, "reference": text, "sources": [], "evidence": [],
            "actions": [], "manual_candidates": [], "suggestions": titles,
            "general_label": GENERAL_CHOICE.get(locale, GENERAL_CHOICE["en"])}


def retrieve(book, question, locale):
    match = book.exact_match(question)
    if match:
        return [match]
    named = named_entries(book, question)
    if named:
        return named
    ranker = getattr(book, "research_ranker", None)
    if ranker is not None:
        return ranker.retrieve(question, locale)
    entries = book.retrieve(question, locale)
    tokens = _tokens(question)
    # Common phrases alone do not identify a research topic; require a distinctive
    # term belonging to a retrieved record. Exact authored questions bypass this check.
    generic = {"研究","与研","与研究","與研","與研究","科研","工作站","the","this","research","project","would","please"}
    for entry in entries:
        index = book.entries.index(entry)
        if any(book.idf.get(token, 0) >= 2.1 and token not in generic and token in book.documents[index] for token in tokens):
            return entries
    return []



@contextmanager
def request_scope(payload):
    key = payload.get("request_id")
    if key is None:
        key = object()  # Legacy callers also participate in the model lifecycle.
    elif not isinstance(key,str) or not re.fullmatch(r"[a-zA-Z0-9_-]{12,80}",key):
        raise ValueError("Invalid research request ID.")
    pending = _Pending()
    with _pending_lock:
        if key in _pending:
            raise ValueError("The request is already in progress.")
        pending.model_releasing = _releasing_model
        _pending[key] = pending
    try:
        yield pending
    finally:
        with _pending_lock:
            _pending.pop(key, None)


# The word for "Next step" in each language, as the workstation prints it.
NEXT_STEP_LABELS = ("下一步操作", "下一步", "下一步驟", "Next step", "Next steps", "Prochaine étape", "Prochaines étapes",
                    "Siguiente paso", "Siguientes pasos", "Pasos siguientes", "Hurrengo urratsa", "Hurrengo urratsak",
                    "Pas següent", "Següent pas", "Propers passos")
_DANGLING_NEXT_STEP = re.compile(
    r"(?:^|\n)[ \t>*_#-]*(?:" + "|".join(re.escape(label) for label in sorted(NEXT_STEP_LABELS, key=len, reverse=True))
    + r")[ \t*_]*[:：]?[ \t*_]*\Z", re.I)


def drop_dangling_next_step(answer):
    """Remove a last line that holds only the 'Next step' label, with nothing after it."""
    if not isinstance(answer, str):
        return answer
    return _DANGLING_NEXT_STEP.sub("", answer.rstrip()).rstrip()


def query(payload):
    with request_scope(payload) as pending:
        result = _query(payload, pending)
        if wants_one_sentence(payload["question"]):
            result["answer"] = finish_short_answer(result["answer"], payload.get("locale","zh-Hans"))
        result["answer"] = drop_dangling_next_step(result["answer"])
        return result


def manual_lookup(book, question, locale):
    """Offer independently browsable manual entries without treating them as answer evidence."""
    candidates = []
    for entry in book.retrieve(question, locale, limit=3):
        content = entry["locales"].get(locale, entry["locales"]["en"])
        sources, _ = book.metadata([entry])
        candidates.append({"id": entry["id"], "title": content["question"],
                           "answer": content["answer"], "sources": sources})
    return {"origin": "reference", "state": "no_source", "answer": UNKNOWN[locale],
            "sources": [], "actions": [], "evidence": [], "manual_candidates": candidates}


_PARAMETER_FIELDS = {
    'maf_min': ('MAF 下限', 'MAF 下限', 'Minimum MAF', 'MAF minimale', 'MAF mínima', 'Gutxieneko MAF', 'MAF mínima'),
    'missing_max': ('标记缺失率上限', '標記缺失率上限', 'Maximum marker missing rate', 'Taux maximal par marqueur',
                    'Ausencia máxima por marcador', 'Gehieneko falta markatzaileko', 'Absència màxima per marcador'),
    'sample_missing_max': ('样本缺失率上限', '樣本缺失率上限', 'Maximum sample missing rate', 'Taux maximal par échantillon',
                           'Ausencia máxima por muestra', 'Gehieneko falta lagineko', 'Absència màxima per mostra'),
    'mac_min': ('MAC 下限', 'MAC 下限', 'Minimum MAC', 'MAC minimal', 'MAC mínimo', 'Gutxieneko MAC', 'MAC mínim'),
    'structure_pcs': ('结构校正的主成分个数', '結構校正的主成分個數', 'Population-structure PCs', 'CP de structure',
                      'CP de estructura', 'Egitura-osagai nagusiak', 'CP d’estructura'),
    'block_size': ('每块标记数', '每區塊標記數', 'Markers per block', 'Marqueurs par bloc',
                   'Marcadores por bloque', 'Markatzaileak blokeko', 'Marcadors per bloc'),
}
_PARAMETER_QUERY = re.compile(
    r"参数|參數|调参|調參|推荐|推薦|建議值|能改|修改|调整|調整|范围|範圍|"
    r"\b(parameters?|settings?|ranges?|recommend(?:ed|ations?)?|limit[es]?|par[áaà]metr\w*|"
    r"r[ée]glages?|recomen\w*|ezarpen\w*|gomend\w*)\b", re.I)
_CURRENT_INPUT = re.compile(
    r"当前|目前|當前|上传|上傳|这批|這批|我的数据|我的資料|这个数据|這個資料|匹配样本|配對樣本|"
    r"\b(current(?:ly)?|my data(?:set)?|this data(?:set)?|loaded|upload(?:ed)?|matched|actuel\w*|"
    r"actual(?:es)?|cargad\w*|uneko|carregad\w*)\b", re.I)
_PARAMETER_NAMES = {
    'maf_min': re.compile(r'\bmaf\b|maf_min|次要等位基因频率|次要等位基因頻率', re.I),
    'mac_min': re.compile(r'\bmac\b|mac_min|次要等位基因计数|次要等位基因計數', re.I),
    'structure_pcs': re.compile(r'\bpcs?\b|structure_pcs|主成分', re.I),
    'missing_max': re.compile(r'\bmarker missing\b|\bmissing_max\b|标记.*缺失|標記.*缺失', re.I),
    'sample_missing_max': re.compile(r'\bsample missing\b|sample_missing_max|样本.*缺失|樣本.*缺失', re.I),
    'block_size': re.compile(r'\bblock size\b|block_size|块大小|區塊大小|每块标记', re.I),
}
_PARAMETER_LOCALES = ('zh-Hans', 'zh-Hant', 'en', 'fr', 'es', 'eu-BI', 'ca')
_PARAMETER_REPORT = (
    ('参数可在调参台直接修改。输入范围包含两个端点。', '推荐 {0}，已校验 {1}，允许 {2}–{3}{4}。', '（整数）',
     '调参台还有设置等待检查。下面是最近一次通过校验的值。', '数据或参数还在检查，或尚未具备生成参数的条件。到调参台查看缺项和具体错误。'),
    ('參數可在調參台直接修改。輸入範圍包含兩個端點。', '建議 {0}，已驗證 {1}，允許 {2}–{3}{4}。', '（整數）',
     '調參台還有設定等待檢查。下列是最近一次通過驗證的值。', '資料或參數還在檢查，或尚未具備產生參數的條件。到調參台查看缺項與具體錯誤。'),
    ('Edit these fields in the Parameter Bench. The ranges include both endpoints.', 'Suggested {0}, checked {1}, allowed {2}–{3}{4}.', ' (whole numbers)',
     'The bench has edits to check. These are the last checked values.', 'The data or settings are being checked, or a plan is not available yet. Open the Parameter Bench to see what is missing.'),
    ('Vous pouvez modifier ces champs dans le banc de réglage. Les bornes sont incluses.', 'Suggéré {0}, vérifié {1}, autorisé {2}–{3}{4}.', ' (entiers)',
     'Des modifications restent à vérifier. Voici les dernières valeurs vérifiées.', 'Les données ou les réglages sont en cours de vérification, ou le plan n’est pas encore disponible. Ouvrez le banc de réglage pour en savoir plus.'),
    ('Edite estos campos en el banco de parámetros. Los extremos están incluidos.', 'Sugerido {0}, validado {1}, permitido {2}–{3}{4}.', ' (enteros)',
     'Faltan cambios por validar. Estos son los últimos valores validados.', 'Los datos o los parámetros están en revisión, o el plan aún no está disponible. Consulte el banco de parámetros.'),
    ('Editatu eremuak parametroen panelean. Barrutiek muturrak barne hartzen dituzte.', 'Gomendioa {0}, egiaztatua {1}, onartua {2}–{3}{4}.', ' (zenbaki osoak)',
     'Aldaketa batzuk egiaztatzeko daude. Hauek dira azken balio egiaztatuak.', 'Datuak edo ezarpenak egiaztatzen ari dira, edo plana oraindik ez dago eskuragarri. Ireki parametroen panela.'),
    ('Editeu els camps al banc de paràmetres. Els intervals inclouen els extrems.', 'Suggerit {0}, validat {1}, admès {2}–{3}{4}.', ' (enters)',
     'Hi ha canvis pendents de validar. Aquests són els últims valors validats.', 'S’estan comprovant les dades o els paràmetres, o el pla encara no està disponible. Consulteu el banc de paràmetres.'),
)


def workspace_parameter_answer(question, workspace, locale):
    """Report the bench's checked values for a question about the current uploads."""
    plan = workspace.get('parameter_plan') if isinstance(workspace, dict) else None
    if not isinstance(plan, dict) or not _PARAMETER_QUERY.search(question):
        return None
    named = [field for field, matcher in _PARAMETER_NAMES.items() if matcher.search(question)]
    if not named and not _CURRENT_INPUT.search(question):
        return None
    index = _PARAMETER_LOCALES.index(locale) if locale in _PARAMETER_LOCALES else 2
    intro, template, whole, pending, unavailable = _PARAMETER_REPORT[index]
    status, settings = plan.get('status'), plan.get('settings')
    rows = []
    if status in ('ready', 'edited', 'invalid') and isinstance(settings, dict):
        for field in named or _PARAMETER_FIELDS:
            data = settings.get(field)
            if not isinstance(data, dict):
                continue
            values = [data.get(key) for key in ('recommended', 'checked', 'min', 'max')]
            if not all(type(value) in (float, int) and abs(value) <= 9007199254740991 for value in values):
                continue
            suggested, current, lower, upper = values
            if not (lower <= suggested <= upper and lower <= current <= upper):
                continue
            line = template.format(*values, whole if data.get('integer') is True else '')
            rows.append(f"- **{_PARAMETER_FIELDS[field][index]}**  {line}")
    answer = "\n\n".join([intro if status == 'ready' else pending, "\n".join(rows)]) if rows else unavailable
    return {'answer': answer, 'reference': answer, 'origin': 'reference', 'state': 'parameter_plan',
            'focus': 'answer', 'sources': [], 'evidence': [], 'actions': [{'id': 'research-harness'}], 'manual_candidates': []}


def _query(payload, pending):
    question = payload.get("question")
    if not isinstance(question, str) or not 1 <= len(question.strip()) <= 1200:
        raise ValueError("Enter a question of 1–1200 characters.")
    question = question.strip()
    mode, focus = payload.get("mode", "automatic"), payload.get("focus", "answer")
    if mode not in MODES or focus not in FOCUSES:
        raise ValueError("Unknown research mode or answer type.")
    locale = ALIASES.get(payload.get("locale"), payload.get("locale"))
    locale = locale if locale in LOCALES else "en"
    previous = payload.get("previous", "")
    if not isinstance(previous, str) or len(previous)>1200:
        raise ValueError("Invalid previous question.")
    workspace = payload.get("workspace")
    if workspace is not None and (not isinstance(workspace, dict) or len(json.dumps(workspace, ensure_ascii=False)) > 6000):
        raise ValueError("The workspace summary must be a small object.")
    from assistant_conversation import classify, reply, strip_greeting
    talk = classify(question)
    if talk:
        return reply(talk, locale, workspace)
    question = strip_greeting(question)
    from research_diagnostics import answer as diagnostic_answer
    diagnostic_question, requested_language = request_language(question)
    diagnostic = diagnostic_answer(diagnostic_question, requested_language or locale, payload.get("diagnostic"))
    if diagnostic is not None:
        return diagnostic
    parameter_answer = workspace_parameter_answer(diagnostic_question, workspace, requested_language or locale)
    if parameter_answer is not None:
        return parameter_answer
    book = knowledge()
    from research_dialogue import _topic, calculated_answer
    entries = _topic(book, question, previous, locale)
    if not entries:
        return manual_lookup(book, question, locale)
    evidence = book.evidence(entries, locale)
    chosen = named_entries(book, question) or [entries[0]]
    content = None
    documented = documented_answer(evidence, question, focus)
    state = "documented" if documented is not None else "reference"
    if documented is None:
        computed = calculated_answer(question, previous, [e["id"] for e in evidence], locale, focus)
        if computed is not None:
            documented, state = computed, "calculated"
    if documented is None and mode != "reference":
        if not (pending and pending.model_releasing) and status(management=False)["ready"]:
            try:
                chosen, content = explain(question, previous, locale, focus, entries, evidence, mode, pending if payload.get("request_id") is not None else None, workspace)
                state = "generated"
                if focus == "answer" and any(item["id"] == "direction" for item in chosen) and direction_claim_conflicts(content, question):
                    state, content = "grounding_rejected", None
            except (OSError, http.client.HTTPException, ValueError, KeyError, IndexError, TypeError, AttributeError):
                state = "generation_unavailable"
        else:
            state = "model_offline"
    facts = book.evidence(chosen, locale)
    excerpts = []
    for fact in facts:
        parts = fact[focus] or fact["answer"]
        excerpt = "\n\n".join(map(str, parts)) if isinstance(parts, list) else str(parts)
        excerpts.append(excerpt if len(facts) == 1 else fact["title"] + "\n" + excerpt)
    reference = documented if documented is not None else "\n\n".join(excerpts)
    sources, actions = book.metadata(chosen, named_entries(book, question))
    return {"origin":("harness" if mode=="harness" else "deepseek") if content is not None else "reference", "state":state, "answer":content or reference,
            "reference":reference, "sources":sources, "actions":actions,
            "evidence":[{"id":item["id"], "title":item["title"]} for item in facts]}


def wants_one_sentence(question):
    """Recognize an explicit response format in the current turn only."""
    if re.search(r"(?:不用|无需|無需|不要|不必)(?:只|仅|僅)?(?:用|限于|限於)?一句|(?:not|more than)\s+(?:just\s+)?(?:one|a single)\s+sentence", question, re.I):
        return False
    return bool(re.search(
        r"(?:用|限|写|寫|给我|給我|只要|只需|只说|只說|只答|就|仅|僅)(?:简短的|簡短的)?(?:一句[话話]?|一[个個]句子)|一句[话話](?:回答|解释|解釋|概括|说明|說明|总结|總結)|"
        r"\b(?:in|using|only|just|exactly)\s+(?:(?:a|one)\s+single|one|1)\s+(?:short\s+)?sentence\b|"
        r"\b(?:en|une seule|una sola)\s+(?:(?:une|una)\s+(?:seule\s+|sola\s+)?)?(?:phrase|frase|oración)\b|esaldi bakarrean",
        question, re.I))


def finish_short_answer(answer, locale):
    """Join complete Chinese prose clauses without cutting numbers, quotes, links or math."""
    text = answer.strip()
    if ALIASES.get(locale,locale) not in ("zh-Hans","zh-Hant"):
        return text
    labelled = re.fullmatch(r"(?s)(.+?)[。\s]+(?:最终答案|最終答案|答案|答复|答覆)\s*[:：]\s*(.+)", text)
    if labelled and labelled[1].strip("。 \t\r\n") == labelled[2].strip("。 \t\r\n"):
        text = labelled[2].strip()
    protected = (r"\x60{3}[\s\S]*?\x60{3}|\x60[^\x60]*\x60|\$\$[\s\S]*?\$\$|\$[^\n$]*\$|"
                 r"\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]|“[^”]*”|「[^」]*」|"
                 r"\[[^\]]*\]\([^)\s]*\)|https?://[^\s。，！？]+")
    pattern = r"(?P<keep>" + protected + r")|。[ \t\r\n]*(?=[\u3400-\u9fffA-Za-z0-9])"
    return re.sub(pattern, lambda match: match["keep"] if match["keep"] is not None else "，", text)


def reply_shape(question, locale):
    if not wants_one_sentence(question):
        return ""
    if locale in ("zh-Hans", "zh-Hant"):
        return "按当前问题要求，只写一个完整的句子，将理由与结论放在同一句中，保留必要数值、单位和适用条件，句末只用一个句号，不列标题、列表或第二句。"
    return ("Write exactly one complete sentence, incorporating the reason and conclusion together. "
            "Retain necessary numbers, units and conditions. Omit headings, lists and a second sentence.")


def explain(question, previous, locale, focus, entries, evidence, mode, pending, workspace=None):
    ids = [r["id"] for r in entries]
    schema = {"type":"object", "properties":{
        "sources":{"type":"array","items":{"type":"string","enum":ids},"minItems":1,"maxItems":len(ids)},
        "answer":{"type":"string"}}, "required":["sources","answer"], "additionalProperties":False}
    instruction = (
        "You answer callers on the home page of ORYVIA, a natural-population genomics workstation. "
        "Use only the supplied manual extracts. Explain in the requested language. "
        "When evidence is insufficient, state the one missing observation or design assumption. "
        "Use the question's quantities with their units; figures from a manual example belong only to that example. "
        "When comparing scores, define the score, its reference set and what its scale represents. "
        "Do not invent analyses, settings, file paths, citations or measured results. "
        "A request about an outlier does not authorize changing data. Identify the source entries that support your answer. Return JSON."
    )
    instruction += " " + PROJECT_KNOWLEDGE + REPLY_SHAPE
    if "direction" in ids:
        instruction += " " + DIRECTION_GUIDANCE
    if workspace:
        instruction += (" The workspace field describes files the user loaded on this page: what each file was recognised as, "
                        "sample matching, the analyses it can run and the proposed settings. Use it to say what the data is "
                        "and which analysis to run next; never invent results that have not been computed.")
    instruction += " " + (reply_shape(question, locale) or "Use two to four short sentences.")
    if focus == "example":
        instruction += (" The user selected a worked example. Lead with the concrete example from the example field, "
                        "including its measured trait or counts and its decision. Use it to answer the question.")
    elif focus == "inputs":
        instruction += (" The user selected required inputs. Begin with the inputs field of the matching manual entry "
                        "and include its required units or design assumptions.")
    else:
        instruction += " State the conditions under which any numerical bound or conclusion holds."
    if ids == ["direction"] and focus == "answer":
        instruction = ("Use the evidence to answer in the specified language. Identify the source in JSON. "
                       + direction_response_rules(question, locale))
    # Only the typed question and published local manual extracts are sent to this endpoint.
    data = {"model":MODEL,"messages":[{"role":"user","content":instruction+"\n"+json.dumps(
        {"language":LOCALES[locale],"requested_focus":focus,"previous_question":previous,"question":question,"manual":evidence,"workspace":workspace or None},ensure_ascii=False)}],
        "temperature":0.2,"max_tokens":768,"stream":False,
        "response_format":{"type":"json_schema","json_schema":{"name":"research_reply","strict":True,"schema":schema}}}
    if mode == "harness":
        runner, script = harness_paths()
        if not runner.is_file() or not script.is_file():
            raise ValueError("The local Harness runner is unavailable.")
        prompt = data["messages"][0]["content"] + '\nReturn only the JSON object {"sources":["entry_id"],"answer":"..."} using the IDs above.'
        if len(prompt.encode()) > 8192:
            # Shorten the set rather than cutting off a source in mid-sentence.
            if len(entries)>1:
                return explain(question, previous, locale, focus, entries[:-1], evidence[:-1], mode, pending, workspace)
            raise ValueError("The selected source is too long for the local Harness runner.")
        cmd = [str(runner), "-I", "-B", "-X", "utf8", str(script)]
        scratch = Path(tempfile.mkdtemp(prefix="oryvia_harness_"))
        prompt_path, output_path, error_path = scratch / "prompt.bin", scratch / "output.bin", scratch / "error.bin"
        prompt_path.write_bytes(prompt.encode())
        output = b""
        run = None
        try:
            with prompt_path.open("rb") as stdin_file, output_path.open("wb") as stdout_file, error_path.open("wb") as stderr_file:
                run = subprocess.Popen(cmd, stdin=stdin_file, stdout=stdout_file, stderr=stderr_file,
                                       cwd=script.parent, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
                try:
                    if pending:
                        pending.attach(lambda: kill_tree(run.pid))
                    run.wait(timeout=120)
                except (subprocess.TimeoutExpired, InterruptedError) as exc:
                    kill_tree(run.pid)
                    run.wait()
                    raise ValueError("The local Harness stopped before finishing.") from exc
            output = output_path.read_bytes()
        finally:
            if (pending and pending.cancelled) or (run is not None and run.returncode):
                run_bounded(cmd + ["--cleanup-sessions"], cwd=script.parent,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                            timeout=10, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            shutil.rmtree(scratch, ignore_errors=True)
        if run.returncode or len(output) > 32768:
            raise ValueError("The local Harness could not complete the request.")
        item = json.loads(output)
        if item.get("provider")!="oryvia-local" or item.get("model")!=MODEL:
            raise ValueError("The configured local model was not used.")
        value = item["text"].strip()
        fenced = re.fullmatch(r"```(?:json)?\s*(.*?)\s*```",value,flags=re.S)
        obj = json.loads(fenced.group(1) if fenced else value)
    else:
        response = local_json("/chat/completions", data, timeout=85, pending=pending)
        reply = response["choices"][0]
        if reply.get("finish_reason") == "length":
            raise ValueError("The model did not finish its answer.")
        obj = json.loads(reply["message"]["content"])
    cites, answer = obj["sources"], obj["answer"]
    if not isinstance(cites,list) or not cites or any(not isinstance(c,str) or c not in ids for c in cites):
        raise ValueError("The response has no matching local evidence.")
    if not isinstance(answer,str) or not answer.strip() or len(answer)>2600 or "<think" in answer.lower():
        raise ValueError("The answer is incomplete.")
    by_id = {entry["id"]:entry for entry in entries}
    return [by_id[key] for key in dict.fromkeys(cites)], answer.strip()

