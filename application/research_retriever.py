"""A small field-weighted retriever for the workstation's curated methods manual."""
from collections import Counter, defaultdict
import math
import re
import unicodedata

import json
from pathlib import Path

import research_embedding
from research_candidates import CandidateIndex, fuse

ROOT = Path(__file__).resolve().parent
HYBRID_FILE = ROOT / "static" / "research_hybrid.json"
HYBRID_SCHEMA = "oryvia.hybrid-ranker.v1"
# Reciprocal rank fusion constant: the usual value; the fused score has no scale to tune.
RRF_K = 60

FIELDS = ("question", "keywords", "answer", "inputs", "example")
SCHEMA = "oryvia.manual-ranker.v1"
# Weight of the shared-concept score added to the ranker score (see research_concepts.py). Chosen on the development set.
CONCEPT_WEIGHT = 0.02
# Lead the best entry needs over the second, as a fraction of the best score. One value for all languages. Chosen by
# grouped cross-validation on the development set (question groups), after the refit; the upper limit is set by the
# pinned GWAS question, whose lead after the refit is 0.0757, so that question keeps being answered directly.
MARGIN = 0.07
# Per-language margin and answer-threshold scale: maximise answered-right subject to answered-wrong <= 5%, both estimated
# by grouped cross-validation on the development set (seven versions of a question in one fold). The grid runs to 0.9 and
# 3.0; no chosen value is on its edge. en is held by the pinned GWAS question (margin <= 0.0757, scale <= 1.63).
MARGIN_BY_LOCALE = {"zh-Hans": 0.46, "zh-Hant": 0.48, "en": 0.07, "fr": 0.19, "es": 0.15, "eu-BI": 0.13, "ca": 0.12}
ANSWER_SCALE_BY_LOCALE = {"zh-Hans": 1.1, "zh-Hant": 1.4, "en": 1.6, "fr": 2.15, "es": 1.55, "eu-BI": 1.85, "ca": 1.6}


def terms(value):
    text = unicodedata.normalize("NFKC", value).casefold()
    text = "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))
    bag = Counter()
    for word in re.findall(r"[㐀-鿿]+|[^\W_]+", text, re.UNICODE):
        if '㐀' <= word[0] <= '鿿':
            for size in (2, 3):
                bag.update(word[start:start+size] for start in range(len(word)-size+1))
        else:
            bag[word] += 1
            if len(word) >= 5:
                for start in range(len(word)-2):
                    bag["~" + word[start:start+3]] += 1
    return bag


def field_text(entry, locale):
    doc = entry["locales"].get(locale, entry["locales"]["en"])
    def localized(field):
        text = entry.get(field, {}).get(locale, "")
        return " ".join(text) if isinstance(text, list) else text
    return (doc["question"], " ".join(entry.get("keywords", ())), doc["answer"],
            localized("inputs"), localized("example"))


class FieldIndex:
    def __init__(self, entries, locale):
        self.ids = [row["id"] for row in entries]
        self.postings = defaultdict(list)
        document_frequency = Counter()
        for index, entry in enumerate(entries):
            seen = set()
            for field, value in enumerate(field_text(entry, locale)):
                words = terms(value)
                seen.update(words)
                for token, count in words.items():
                    self.postings[token].append((index, field, count))
            document_frequency.update(seen)
        self.idf = {key: math.log1p((len(entries)-freq+.5)/(freq+.5))
                    for key, freq in document_frequency.items()}
        # A query with one known word and many unseen terms should keep their
        # mass in the cosine denominator. Use the same IDF formula at df=0.
        self.unseen_idf = math.log1p((len(entries)+.5)/.5)
        self.norm = [[0.] * len(FIELDS) for _ in entries]
        for token, postings in self.postings.items():
            scale = self.weight(token)
            for row, field, count in postings:
                self.norm[row][field] += (scale * (1+math.log(count)))**2
        self.norm = [[math.sqrt(x) for x in row] for row in self.norm]

    def weight(self, token):
        return self.idf.get(token, self.unseen_idf) * (.40 if token.startswith("~") else 1.)

    def features(self, query):
        words = terms(query)
        values = [[0.] * len(FIELDS) for _ in self.ids]
        query_square = 0.
        for token, count in words.items():
            scale = self.weight(token)
            q = scale * (1+math.log(count))
            query_square += q*q
            for row, field, tf in self.postings.get(token, ()):
                values[row][field] += q * scale * (1+math.log(tf))
        length = math.sqrt(query_square)
        if length:
            for row, norms in zip(values, self.norm):
                for j, norm in enumerate(norms):
                    if norm:
                        row[j] /= length * norm
        return values

    def rank(self, query, coefficients):
        scores = [sum(k*v for k,v in zip(coefficients, row)) for row in self.features(query)]
        return sorted(((s, i) for i,s in enumerate(scores) if s > 0),
                      key=lambda x: (-x[0], self.ids[x[1]]))


def load_hybrid_parameters(path=HYBRID_FILE):
    """The hybrid thresholds per locale, or None when the file is absent or does not match this code."""
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    if data.get("schema") != HYBRID_SCHEMA or data.get("rrf_k") != RRF_K:
        return None
    keys = ("answer_threshold", "margin", "clarify_bound")
    if any(not isinstance(data.get(key), dict) for key in keys):
        return None
    return {key: {locale: float(value) for locale, value in data[key].items()} for key in keys}


class ManualRanker:
    def __init__(self, entries, asset, lexicon=None):
        self.entries = entries
        if asset.get("schema") != SCHEMA or asset.get("fields") != list(FIELDS):
            raise ValueError("Incompatible methods-manual retrieval model.")
        self.coefficients = [float(x) for x in asset["coefficients"]]
        self.thresholds = {lang: float(value) for lang,value in asset["min_score_by_locale"].items()}
        if len(self.coefficients) != len(FIELDS) or any(not math.isfinite(x) or x < 0 for x in self.coefficients):
            raise ValueError("Invalid methods-manual coefficients.")
        if "en" not in self.thresholds or any(not math.isfinite(x) or x <= 0 for x in self.thresholds.values()) or not math.isclose(sum(self.coefficients), 1, abs_tol=1e-6):
            raise ValueError("Invalid methods-manual ranker scale.")
        self.lexicon = lexicon
        self.index = {}
        self.candidate_index = {}
        self.clarify_thresholds = {}  # the clarify bound per locale, set by research_home.knowledge()
        self.vectors = None  # stored entry vectors per locale (research_embedding), when the model is available
        self.hybrid = None  # hybrid parameters (research_hybrid.json), used together with the vectors

    def ranked(self, question, locale):
        """(score, entry index), best first, for entries with a positive score: the ranker score plus the
        weighted shared-concept score."""
        if locale not in self.index:
            self.index[locale] = FieldIndex(self.entries, locale)
        base = self.index[locale].rank(question, self.coefficients)
        if self.lexicon is None or not CONCEPT_WEIGHT:
            return base
        scores = {i: s for s, i in base}
        query = self.lexicon.concepts(question)
        for i in range(len(self.entries)):
            shared = self.lexicon.score(query, i)
            if shared:
                scores[i] = scores.get(i, 0.) + CONCEPT_WEIGHT * shared
        return sorted(((s, i) for i, s in scores.items() if s > 0),
                      key=lambda x: (-x[0], self.entries[x[1]]["id"]))

    def candidates(self, question, locale, ranked):
        """Entry indexes, best first: the character n-gram order fused with the ranked order."""
        if locale not in self.candidate_index:
            self.candidate_index[locale] = CandidateIndex(self.entries, locale)
        return fuse(self.candidate_index[locale].rank(question), [i for _, i in ranked])

    def concept_entries(self, concepts):
        """Entry indexes that share a concept with the question, best shared first."""
        scored = [(self.lexicon.score(concepts, i), i) for i in range(len(self.entries))]
        return [i for score, i in sorted(scored, key=lambda x: (-x[0], x[1])) if score > 0]

    def nearest(self, question, locale, limit=5):
        """The entries nearest a question, for the general path: the candidate order, decided or not."""
        ranked = self.ranked(question, locale)
        return [self.entries[i] for i in self.candidates(question, locale, ranked)[:limit]]

    def decide_lexical(self, question, locale):
        """('answer', entries), ('clarify', up to three entries) or ('low', []): the decision table.

        A question that names a concept (term, abbreviation, method or page name) is answered when its best score
        clears the locale's threshold and leads the second entry by MARGIN. Otherwise it is clarified with the best
        three, so it does not get an empty reply. A question with no concept is never answered from the manual: it is
        clarified with the best three when its best score reaches the locale's clarify bound, and otherwise 'low',
        which sends it to the general path."""
        concepts = self.lexicon.concepts(question) if self.lexicon is not None else set()
        ranked = self.ranked(question, locale)
        top = ranked[0][0] if ranked else 0.
        second = ranked[1][0] if len(ranked) > 1 else 0.
        if concepts:
            threshold = self.thresholds.get(locale, self.thresholds["en"]) * ANSWER_SCALE_BY_LOCALE.get(locale, 1.0)
            margin = MARGIN_BY_LOCALE.get(locale, MARGIN)
            if top >= threshold and top - second >= margin * top:
                cutoff = top * .40
                return "answer", [self.entries[i] for score, i in ranked[:3] if score >= cutoff]
            candidates = self.candidates(question, locale, ranked)[:3] or self.concept_entries(concepts)[:3]
            if candidates:
                return "clarify", [self.entries[i] for i in candidates]
            return "low", []
        bound = self.clarify_thresholds.get(locale)
        if ranked and bound is not None and top >= bound:
            return "clarify", [self.entries[i] for i in self.candidates(question, locale, ranked)[:3]]
        return "low", []

    def attach_semantic(self, vectors, params):
        """Turn on hybrid ranking with the stored entry vectors per locale and the hybrid parameters."""
        self.vectors = vectors
        self.hybrid = params

    def semantic_active(self):
        return self.vectors is not None and self.hybrid is not None and research_embedding.encoder() is not None

    def dense_ranked(self, question, locale):
        """(cosine, entry index) for every entry, best first; empty when the semantic model is not available."""
        vector = research_embedding.query_vector(question)
        if vector is None or locale not in self.vectors:
            return []
        scores = self.vectors.scores(locale, vector)
        order = sorted(range(len(scores)), key=lambda i: (-float(scores[i]), i))
        return [(float(scores[i]), i) for i in order]

    def hybrid_ranked(self, question, locale):
        """(fused score, entry index), best first: reciprocal rank fusion of the lexical and the dense rankings."""
        fused = {}
        for rank, (_, i) in enumerate(self.ranked(question, locale)):
            fused[i] = fused.get(i, 0.) + 1. / (RRF_K + rank + 1)
        for rank, (_, i) in enumerate(self.dense_ranked(question, locale)):
            fused[i] = fused.get(i, 0.) + 1. / (RRF_K + rank + 1)
        return sorted(((score, i) for i, score in fused.items()), key=lambda x: (-x[0], self.entries[x[1]]["id"]))

    def decide(self, question, locale):
        """The decision for a question: hybrid when the semantic model is loaded, otherwise the lexical decision."""
        if self.semantic_active():
            return self.decide_hybrid(question, locale)
        return self.decide_lexical(question, locale)

    def decide_hybrid(self, question, locale):
        """The decision table on the fused scores, with the hybrid thresholds (chosen by grouped cross-validation)."""
        concepts = self.lexicon.concepts(question) if self.lexicon is not None else set()
        ranked = self.hybrid_ranked(question, locale)
        top = ranked[0][0] if ranked else 0.
        second = ranked[1][0] if len(ranked) > 1 else 0.
        params = self.hybrid
        if concepts:
            if top >= params["answer_threshold"][locale] and top - second >= params["margin"][locale] * top:
                cutoff = top * .40
                return "answer", [self.entries[i] for score, i in ranked[:3] if score >= cutoff]
            candidates = [i for _, i in ranked[:3]] or self.concept_entries(concepts)[:3]
            if candidates:
                return "clarify", [self.entries[i] for i in candidates]
            return "low", []
        if ranked and top >= params["clarify_bound"][locale]:
            return "clarify", [self.entries[i] for _, i in ranked[:3]]
        return "low", []

    def retrieve(self, question, locale, limit=3):
        tier, entries = self.decide(question, locale)
        return entries[:limit] if tier == "answer" else []
