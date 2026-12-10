"""Local scientific method glossary, sources and navigation. Independent of inference engines."""
from collections import Counter
import json
import math
from pathlib import Path
import re
import unicodedata

LOCALES = {"zh-Hans": "Simplified Chinese", "zh-Hant": "Traditional Chinese", "en": "English", "fr": "French", "es": "Spanish", "eu-BI": "Bizkaiera Basque", "ca": "Catalan"}
# Page ids an answer may link to: every id in static/route_registry.js except the
# assistant's own page (research-chat). Tests check this set against the registry.
NAVIGATION = frozenset({"home", "population", "sources", "intake", "reference-library", "read-mapping", "research-hub", "workflow", "gwas", "data", "questions", "run", "phenotype-graph", "environment-structure", "research-extensions", "results", "candidate-review", "crossdisciplinary", "exploration", "biological", "genomic", "atlas", "figures", "study", "research-harness", "method-library", "methods", "principles", "formula-diy", "tutorials", "history", "feedback"})
ALIASES = {"zh-CN": "zh-Hans", "zh-TW": "zh-Hant", "zh": "zh-Hans", "eu": "eu-BI"}
UNKNOWN = {
    "zh-Hans": "我还没找到能回答这句话的手册条目。你可以查阅方法库，也可以告诉我你手里的数据或正在比较的方法。",
    "zh-Hant": "我還沒找到能回答這句話的手冊條目。你可以查閱方法庫，也可以告訴我你手上的資料或正在比較的方法。",
    "en": "I couldn't match this question to a manual entry with enough confidence. You can browse the methods or tell me which data or methods you're comparing.",
    "fr": "Je n’ai pas trouvé de passage qui réponde clairement à cette question. Vous pouvez consulter le manuel ou préciser les données ou les méthodes que vous comparez.",
    "es": "No he encontrado una entrada que responda con claridad a esta pregunta. Puedes consultar el manual o indicar qué datos o métodos estás comparando.",
    "eu-BI": "Ez dot galderari argi erantzuten deutsan sarrerarik aurkitu. Eskuliburua arakatu edo zer datu edo metodo alderatzen dozuzan azaldu leikezu.",
    "ca": "No he trobat cap entrada que respongui clarament a la pregunta. Pots consultar el manual o indicar quines dades o quins mètodes compares.",
}

def _tokens(text):
    text = unicodedata.normalize("NFKC", str(text)).lower()
    words = re.findall(r"[a-z0-9_]+|[\u3400-\u9fff]+", text)
    result = Counter()
    for word in words:
        if re.search(r"[\u3400-\u9fff]", word):
            for length in (2, 3):
                result.update(word[i:i + length] for i in range(len(word) - length + 1))
        else:
            result[word] += 2
    return result


def _exact_key(text):
    """Normalize complete curated names without prefix or substring matching."""
    return " ".join(unicodedata.normalize("NFKC", str(text)).casefold().split())


class Knowledge:
    def __init__(self, root, data=None):
        if data is None:
            data = json.loads((Path(root) / "static" / "guide_answer_knowledge.json").read_text(encoding="utf-8-sig"))
        self.entries = data["entries"]
        self.sources = {source["id"]: source for source in data["sources"]}
        self.documents = []
        exact_entries = {}
        for entry in self.entries:
            terms = list(entry.get("keywords", []))
            for content in entry.get("locales", {}).values():
                terms.extend([content.get("question", ""), *content.get("aliases", [])])
            self.documents.append(_tokens(" ".join(terms)))
            for term in [entry["id"], *terms]:
                key = _exact_key(term)
                if key:
                    exact_entries.setdefault(key, {})[entry["id"]] = entry
        # Shared aliases describe an ambiguity, not an explicit method choice.
        self.exact_entries = {key: next(iter(entries.values())) for key, entries in exact_entries.items() if len(entries) == 1}
        df = Counter(token for document in self.documents for token in document)
        self.idf = {token: math.log(1 + len(self.documents) / (1 + count)) for token, count in df.items()}

    def exact_match(self, message):
        return self.exact_entries.get(_exact_key(message))

    def retrieve(self, message, locale, limit=3):
        exact = self.exact_match(message)
        if exact is not None:
            return [exact][:limit]
        query = _tokens(message)
        # Named methods take precedence over generic words such as "difference"
        # or "analysis". These mappings select documentation, not analysis models.
        normalized = unicodedata.normalize("NFKC", str(message)).lower()
        preferred = []
        for expression, entry_id in [
            (r"(?<![a-z])glm(?![a-z]).*(?<![a-z])mlm(?![a-z])|(?<![a-z])mlm(?![a-z]).*(?<![a-z])glm(?![a-z])", "glm_mlm"),
            (r"(?<![a-z])farm\s*cpu(?![a-z])", "farmcpu_model"),
            (r"(?<![a-z])fasta(?![a-z])", "ncbi_reference"),
            (r"(?<![a-z])og(?![a-z])|直系同源|ortholog", "optional_og"),
            (r"(?:只有|仅有|仅|only).{0,15}p.{0,15}(?:值|value)|(?:missing|没有|缺少).{0,10}(?:beta|β|se)", "mash_inputs"),
            (r"(?<![a-z])vcf(?![a-z]).*(?:单倍型|單倍型|haplotype|phase)", "vcf_phase"),
        ]:
            if re.search(expression, normalized):
                preferred.append(entry_id)
        scores = []
        for entry, document in zip(self.entries, self.documents):
            overlap = sum(self.idf.get(token, 0) * min(count, document.get(token, 0)) for token, count in query.items())
            score = overlap / math.sqrt(max(1, sum(document.values())))
            if score > 0:
                scores.append((score, entry))
        scores.sort(key=lambda item: (-item[0], item[1]["id"]))
        selected = [entry for entry_id in preferred for entry in self.entries if entry["id"] == entry_id]
        for score, entry in scores:
            if score >= scores[0][0] * .40 and entry not in selected:
                selected.append(entry)
            if len(selected) >= limit:
                break
        return selected[:limit]

    def evidence(self, entries, locale):
        evidence = []
        for entry in entries:
            content = entry["locales"].get(locale, entry["locales"]["en"])
            evidence.append({"id": entry["id"], "title": content["question"], "answer": content["answer"], "inputs": entry.get("inputs", {}).get(locale, ""), "example": entry.get("example", {}).get(locale, ""), "source_ids": entry.get("source_ids", [])})
        return evidence

    def metadata(self, entries, explicit=()):
        """Sources of every entry, and page buttons from the best match (see action_buttons)."""
        sources = {}
        for entry in entries:
            for source_id in entry.get("source_ids", []):
                source = self.sources.get(source_id, {})
                url = source.get("url", "")
                if url.startswith("https://") or url == "/api/exploration-catalog":
                    sources[source_id] = {"id": source_id, "title": source.get("title", source_id), "url": url}
        return list(sources.values()), action_buttons(entries, explicit)


def action_buttons(entries, explicit=(), limit=2):
    """Page buttons for the top-ranked entry and for the entries the question names explicitly.

    Other retrieved entries are evidence for the answer, not destinations; each button
    must be a route registry id, and there are at most `limit` of them.
    """
    buttons = []
    for entry in [*entries[:1], *explicit]:
        page = entry.get("page")
        if page in NAVIGATION and {"id": page} not in buttons:
            buttons.append({"id": page})
    return buttons[:limit]


