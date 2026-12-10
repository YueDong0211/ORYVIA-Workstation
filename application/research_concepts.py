"""Concept layer for the methods-manual retriever.

A concept has one id across languages. Its surface forms are the seven-language rows of i18n/terms.tsv (and the
variants listed there), the old forms in i18n/replacements.tsv, the abbreviations the manual uses (GWAS, eQTL, VCF,
FASTQ, FST, LD, GO, ASE, MLM, BLUP ...), the page names of static/route_registry.js, and the keyword phrases the
manual lists for its entries. A question and an entry share a concept when both contain one of its forms.
Traditional characters are folded to Simplified for matching only; the text the user sees is never changed.
"""
import ast
import csv
import difflib
import math
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

LANGUAGES = ("zh-Hans", "zh-Hant", "en", "fr", "es", "eu", "ca")
CJK = re.compile(r"[㐀-鿿]")
VARIANT = re.compile(r"^[A-Za-z\-]+:\s*(.+)$")
ABBREVIATION = re.compile(r"(?<![A-Za-z])[A-Za-z]?[A-Z][A-Za-z0-9]{1,7}(?![A-Za-z0-9])")
PIECES = re.compile(r"[（）()]")
PUNCTUATION = " ·-–—/,."
PLAIN_WORDS = re.compile(r"[a-z0-9]+(?: [a-z0-9]+)*")
KEYWORD_PHRASES = True


def plain(text):
    text = unicodedata.normalize("NFKC", text).casefold()
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def pieces(form):
    """Return the full surface form and its parenthesized parts, including abbreviations such as MAF."""
    out = [form.strip(PUNCTUATION)] + [part.strip(PUNCTUATION) for part in PIECES.split(form)]
    return [p for p in dict.fromkeys(out) if len(p) >= 2]


def canonical_word(word):
    """A word without a plural s (four or more letters), so that genotype and genotypes match."""
    return word[:-1] if len(word) >= 4 and word.endswith("s") and not word.endswith("ss") else word


def trie_pattern(keys):
    """One regular expression for many literal keys, sharing their prefixes; at each position the longest key wins."""
    trie = {}
    for key in keys:
        node = trie
        for ch in key:
            node = node.setdefault(ch, {})
        node[""] = {}

    def build(node):
        branches = [re.escape(ch) + build(child) for ch, child in sorted(node.items()) if ch != ""]
        if not branches:
            return ""
        group = "(?:" + "|".join(branches) + ")"
        return group + "?" if "" in node else group

    return re.compile(build(trie))


class Folder:
    """Traditional-to-Simplified folding, learned from paired texts. A pair votes for a character only when the
    difference is a one-to-one swap of at most three characters; a character needs two votes to be used."""

    def __init__(self, pairs):
        votes = defaultdict(Counter)
        for trad, simp in pairs:
            if not trad or not simp:
                continue
            matcher = difflib.SequenceMatcher(None, trad, simp, autojunk=False)
            for tag, i1, i2, j1, j2 in matcher.get_opcodes():
                if tag == "replace" and i2 - i1 == j2 - j1 <= 3:
                    for a, b in zip(trad[i1:i2], simp[j1:j2]):
                        if a != b and CJK.match(a) and CJK.match(b):
                            votes[a][b] += 1
        self.map = {a: c.most_common(1)[0][0] for a, c in votes.items() if c.most_common(1)[0][1] >= 2}

    def __call__(self, text):
        return "".join(self.map.get(c, c) for c in plain(text))


class Lexicon:
    def __init__(self, root, entries):
        self.root = Path(root)
        self.forms = {}       # folded surface form -> concept id
        self.exact = {}       # short ASCII abbreviation -> concept id, matched in its exact case
        term_rows = self._rows("i18n/terms.tsv")
        pairs = [(row["zh-Hant"], row["zh-Hans"]) for row in term_rows]
        for entry in entries:
            locales = entry["locales"]
            if "zh-Hant" in locales and "zh-Hans" in locales:
                pairs.append((locales["zh-Hant"]["question"], locales["zh-Hans"]["question"]))
        self.fold = Folder(pairs)
        for row in term_rows:
            for language in LANGUAGES:
                self._add(row[language], row["key"])
            for _, form in self._variants(row.get("variants", "")):
                self._add(form, row["key"])
        for row in self._rows("i18n/replacements.tsv"):
            concept = self.concept_of(row["new"])
            if concept:
                self._add(row["old"], concept)
        for page, names in self._page_names().items():
            for name in names:
                self._add(name, "page:" + page)
        if KEYWORD_PHRASES:
            # The method names the manual lists as keywords: each phrase is a surface form of its own concept.
            for entry in entries:
                for keyword in entry.get("keywords", ()):
                    self._add(keyword, self.concept_of(keyword) or "kw:" + plain(keyword))
        for entry in entries:
            for text in self._entry_texts(entry):
                for token in ABBREVIATION.findall(text):
                    if sum(c.isupper() for c in token) >= 2 and self.concept_of(token) is None:
                        self._add(token, "abbr:" + plain(token))
        self._compile()
        self.entry_concepts = [set().union(*(self.concepts(text) for text in self._entry_texts(entry)))
                               for entry in entries]
        count = Counter(c for concepts in self.entry_concepts for c in concepts)
        self.idf = {c: math.log((len(entries) + 1) / (n + .5)) + 1 for c, n in count.items()}
        self.unseen_idf = math.log((len(entries) + 1) / .5) + 1  # a concept no entry carries

    def _rows(self, name):
        path = self.root / name
        if not path.is_file():
            return []
        with path.open(encoding="utf-8-sig", newline="") as handle:
            return list(csv.DictReader(handle, delimiter="\t"))

    @staticmethod
    def _variants(text):
        out = []
        for item in text.split(" | "):
            match = VARIANT.match(item.strip())
            if match:
                out.append(("", match.group(1).strip()))
        return out

    def _page_names(self):
        path = self.root / "static" / "route_registry.js"
        if not path.is_file():
            return {}
        text = path.read_text(encoding="utf-8")
        found = re.search(r"const rows=\[\n(.*?)\n\];", text, re.S)
        if not found:
            return {}
        body = "\n".join(line for line in found.group(1).split("\n") if not line.strip().startswith("//"))
        rows = ast.literal_eval("[" + re.sub(r"\bnull\b", "None", body) + "]")
        return {row[0]: [name for name in row[2] if name] for row in rows}

    @staticmethod
    def _entry_texts(entry):
        texts = [" ".join(entry.get("keywords", ()))]
        for doc in entry["locales"].values():
            texts.append(doc["question"])
            texts.append(doc.get("answer", ""))
        return texts

    def concept_of(self, text):
        for piece in pieces(text):
            concept = self.forms.get(self.fold(piece))
            if concept:
                return concept
        return None

    def _add(self, form, concept):
        for piece in pieces(form):
            if piece.isascii() and len(piece) <= 2:
                self.exact.setdefault(piece, concept)
            else:
                self.forms.setdefault(self.fold(piece), concept)

    def _compile(self):
        phrases, literal = {}, []
        for form, concept in self.forms.items():
            if PLAIN_WORDS.fullmatch(form):
                phrases.setdefault(tuple(canonical_word(word) for word in form.split(" ")), concept)
            else:
                literal.append(form)
        self.phrases = phrases
        self.max_words = max((len(key) for key in phrases), default=1)
        self.literal = trie_pattern(literal) if literal else None

    def concepts(self, text):
        """The concept ids whose surface forms occur in the text."""
        found = set()
        if not text:
            return found
        for token in re.findall(r"[A-Za-z0-9]+", unicodedata.normalize("NFKC", text)):
            if token in self.exact:
                found.add(self.exact[token])
        folded = self.fold(text)
        if self.literal is not None:
            for match in self.literal.finditer(folded):
                found.add(self.forms[match.group(0)])
        words = [canonical_word(word) for word in re.findall(r"[a-z0-9]+", folded)]
        for start in range(len(words)):
            for size in range(1, min(self.max_words, len(words) - start) + 1):
                concept = self.phrases.get(tuple(words[start:start + size]))
                if concept:
                    found.add(concept)
        return found

    def score(self, query, index):
        """Cosine of the idf-weighted concept sets of a question and an entry."""
        entry = self.entry_concepts[index]
        shared = query & entry
        if not shared:
            return 0.
        weight = lambda c: self.idf.get(c, self.unseen_idf) ** 2
        top = sum(weight(c) for c in shared)
        return top / (math.sqrt(sum(weight(c) for c in query)) * math.sqrt(sum(weight(c) for c in entry)))
