"""Candidate recall for the methods-manual retriever: character n-grams over each entry's question, keywords and answer.

Pure Python; no model and no download. The n-gram order is fused with the ranker's order by reciprocal rank, so an
entry that either method ranks high is a candidate. Recall of these candidates is measured separately from the answer
decision (tests/assistant_eval_tests.py, CandidateRecall).
"""
import math
import re
import unicodedata
from collections import Counter, defaultdict

CJK_LOCALES = ("zh-Hans", "zh-Hant")
RRF_K = 60


def _plain(text):
    text = unicodedata.normalize("NFKC", text).casefold()
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def grams(text, locale):
    """Character 2- and 3-grams for Chinese, 3- to 5-grams elsewhere, taken inside each word with boundary marks."""
    sizes = (3, 4, 5)
    if locale in CJK_LOCALES:
        sizes = (2, 3)
    bag = Counter()
    for token in re.findall(r"\w+", _plain(text)):
        padded = " " + token + " "
        for size in sizes:
            for start in range(len(padded) - size + 1):
                bag[padded[start:start + size]] += 1
    return bag


def entry_fields(entry, locale):
    doc = entry["locales"].get(locale, entry["locales"]["en"])
    return doc["question"], " ".join(entry.get("keywords", ())), doc["answer"]


class CandidateIndex:
    """Each field (question, keywords, answer) has its own normalised n-gram vector; the field scores are summed."""

    def __init__(self, entries, locale):
        self.locale = locale
        self.count = len(entries)
        self.fields = []
        for field in range(3):
            bags = [grams(entry_fields(entry, locale)[field], locale) for entry in entries]
            df = Counter()
            for bag in bags:
                df.update(bag.keys())
            idf = {gram: math.log((self.count + 1) / (freq + .5)) + 1 for gram, freq in df.items()}
            postings = defaultdict(list)
            for entry_id, bag in enumerate(bags):
                vector = {gram: (1 + math.log(c)) * idf[gram] for gram, c in bag.items()}
                norm = math.sqrt(sum(v * v for v in vector.values())) or 1.
                for gram, weight in vector.items():
                    postings[gram].append((entry_id, weight / norm))
            self.fields.append((idf, postings))

    def rank(self, question):
        """Entry indexes with a positive n-gram score, best first; ties go to the lower index."""
        bag = grams(question, self.locale)
        scores = [0.] * self.count
        for idf, postings in self.fields:
            query = {gram: (1 + math.log(c)) * idf.get(gram, 0.) for gram, c in bag.items()}
            norm = math.sqrt(sum(v * v for v in query.values())) or 1.
            products = defaultdict(list)
            for gram, weight in query.items():
                for entry_id, document_weight in postings.get(gram, ()):
                    products[entry_id].append(weight * document_weight)
            for entry_id, contributions in products.items():
                scores[entry_id] += sum(contributions) / norm
        order = sorted(range(self.count), key=lambda i: (-scores[i], i))
        return [i for i in order if scores[i] > 0]


def fuse(*orders, k=RRF_K):
    """Reciprocal-rank fusion of several best-first lists of entry indexes."""
    score = Counter()
    for order in orders:
        for rank, i in enumerate(order):
            score[i] += 1. / (k + rank + 1)
    return sorted(score, key=lambda i: (-score[i], i))
