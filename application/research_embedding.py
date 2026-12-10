"""Local semantic similarity for the methods-manual retriever.

A small multilingual sentence-embedding model (intfloat/multilingual-e5-small, MIT licence; the choice and the file
hashes are recorded in handoff_20261129/reviews/semantic_model_choice.md), run with ONNX Runtime and the tokenizers
library. Everything is loaded from local files; nothing here downloads anything or imports a network client (ADR-011).

When the model files, the libraries, the stored entry vectors or the manual they were built from are missing or do
not match, available() is False and the retriever keeps its lexical ranking. No message is shown for that case.
"""
import functools
import hashlib
import json
import os
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
MODEL_NAME = "multilingual-e5-small"
MODEL_FILE = "onnx/model_qint8_avx512_vnni.onnx"
MODEL_SHA256 = "dd476dd0c2514e9b9be83aeb3853fac0763e0bdf4a71645407587d77c48a2d88"
TOKENIZER_FILE = "onnx/tokenizer.json"
TOKENIZER_SHA256 = "0b44a9d7b51c3c62626640cda0e2c2f70fdacdc25bbbd68038369d14ebdf4c39"
PREFIX = "query: "  # the publisher's card: the same prefix on both sides for symmetric paraphrase retrieval
DIM = 384
MAX_TOKENS = 512
PAD_ID = 1  # the XLM-RoBERTa padding token
MANUAL_FILES = ("static/guide_answer_knowledge.json", "static/home_research_topics.json")
SCHEMA = "oryvia.entry-embeddings.v1"
MODEL_REVISION = "614241f622f53c4eeff9890bdc4f31cfecc418b3"
VECTORS_FILE = "research_embeddings.npy"
SIDECAR_FILE = "research_embeddings.json"
LOCALES = ("zh-Hans", "zh-Hant", "en", "fr", "es", "eu-BI", "ca")

_encoder_override = None


def model_dir():
    """The model folder: ORYVIA_SEMANTIC_MODEL_DIR, or models/multilingual-e5-small beside the app. None if absent."""
    configured = os.environ.get("ORYVIA_SEMANTIC_MODEL_DIR")
    folder = Path(configured) if configured else ROOT / "models" / MODEL_NAME
    return folder if (folder / MODEL_FILE).is_file() and (folder / TOKENIZER_FILE).is_file() else None


def file_sha256(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for block in iter(lambda: handle.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def manual_sha256(root=ROOT):
    """A hash of the manual files the entries are read from; stored embeddings are valid only for this hash."""
    digest = hashlib.sha256()
    for name in MANUAL_FILES:
        digest.update(name.encode("utf-8") + b"\0")
        digest.update((Path(root) / name).read_bytes())
    return digest.hexdigest()


class Encoder:
    """ONNX Runtime session plus tokenizer. Loading checks the file hashes first; a mismatch raises ValueError."""

    def __init__(self, folder):
        import onnxruntime  # local import: the libraries are optional
        import tokenizers
        folder = Path(folder)
        model_path, tokenizer_path = folder / MODEL_FILE, folder / TOKENIZER_FILE
        if file_sha256(model_path) != MODEL_SHA256 or file_sha256(tokenizer_path) != TOKENIZER_SHA256:
            raise ValueError("The semantic model files do not match their recorded hashes.")
        self.tokenizer = tokenizers.Tokenizer.from_file(str(tokenizer_path))
        self.tokenizer.enable_truncation(max_length=MAX_TOKENS)
        self.tokenizer.enable_padding(pad_id=PAD_ID, pad_token="<pad>")
        self.session = onnxruntime.InferenceSession(str(model_path), providers=["CPUExecutionProvider"])
        self.inputs = {item.name for item in self.session.get_inputs()}

    def encode(self, texts, prefix=PREFIX):
        """Unit-length mean-pooled vectors, one row per text, with the given prefix (query or passage)."""
        encodings = self.tokenizer.encode_batch([prefix + text for text in texts])
        ids = np.array([item.ids for item in encodings], dtype=np.int64)
        mask = np.array([item.attention_mask for item in encodings], dtype=np.int64)
        feeds = {"input_ids": ids, "attention_mask": mask}
        if "token_type_ids" in self.inputs:
            feeds["token_type_ids"] = np.zeros_like(ids)
        hidden = self.session.run(None, feeds)[0]
        weights = mask[:, :, None].astype(np.float32)
        pooled = (hidden * weights).sum(axis=1) / np.clip(weights.sum(axis=1), 1e-9, None)
        return (pooled / np.clip(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-12, None)).astype(np.float32)


@functools.lru_cache(maxsize=1)
def encoder():
    """The shared encoder, or None when the model, the libraries or their hashes are not available."""
    if _encoder_override is not None:
        return _encoder_override
    folder = model_dir()
    if folder is None:
        return None
    try:
        return Encoder(folder)
    except (ImportError, OSError, ValueError):
        return None


def set_encoder(value):
    """Test hook: replace the encoder (None for the fallback path)."""
    global _encoder_override
    _encoder_override = value
    encoder.cache_clear()
    query_vector.cache_clear()


@functools.lru_cache(maxsize=512)
def query_vector(text):
    """The unit vector of one question; cached because one question is decided several times per answer."""
    shared = encoder()
    if shared is None:
        return None
    return shared.encode([text])[0]


def texts_for_entries(entries, locales):
    """The unique texts that are embedded (each entry's question, aliases and keywords in every language), and for each
    language the text ids and the owning entry of every text. Deterministic, so stored vectors line up with it."""
    unique = {}
    per_locale = {}
    keywords = {}
    for index, entry in enumerate(entries):
        keywords[index] = [k for k in entry.get("keywords", []) if isinstance(k, str) and k.strip()]
    for locale in locales:
        text_ids, owners = [], []
        for index, entry in enumerate(entries):
            doc = entry["locales"].get(locale, entry["locales"]["en"])
            candidates = [doc.get("question")] + [a for a in doc.get("aliases", []) if isinstance(a, str)] + keywords[index]
            for text in candidates:
                if not isinstance(text, str) or not text.strip():
                    continue
                if text not in unique:
                    unique[text] = len(unique)
                text_ids.append(unique[text])
                owners.append(index)
        per_locale[locale] = (text_ids, owners)
    return list(unique), per_locale


def texts_sha256(texts):
    return hashlib.sha256(json.dumps(texts, ensure_ascii=False).encode("utf-8")).hexdigest()


class EntryVectors:
    """Stored text vectors (unit length) and, per language, the text ids and owners; an entry scores the best of its
    texts, so that a question phrased like one of an entry's aliases or keywords finds that entry."""

    def __init__(self, matrix, per_locale, count):
        self.matrix = matrix
        self.per_locale = per_locale
        self.count = count

    def __contains__(self, locale):
        return locale in self.per_locale

    def scores(self, locale, query):
        text_ids, owners = self.per_locale[locale]
        sims = self.matrix[np.asarray(text_ids, dtype=np.int64)] @ query
        best = np.full(self.count, -1.0, dtype=np.float32)
        np.maximum.at(best, np.asarray(owners, dtype=np.int64), sims)
        return best


def build_vectors(shared, entries, output_dir, manual_hash, locales):
    """Encode every unique text once and write the vectors (float16, no pickle) and the sidecar with the hashes."""
    texts, _ = texts_for_entries(entries, locales)
    matrix = shared.encode(texts).astype(np.float16)
    output_dir = Path(output_dir)
    np.save(output_dir / VECTORS_FILE, matrix, allow_pickle=False)
    sidecar = {
        "schema": SCHEMA,
        "manual_sha256": manual_hash,
        "model": {"name": MODEL_NAME, "file": MODEL_FILE, "sha256": MODEL_SHA256, "tokenizer_sha256": TOKENIZER_SHA256,
                  "revision": MODEL_REVISION},
        "dim": DIM, "count": len(texts), "texts_sha256": texts_sha256(texts), "vectors": VECTORS_FILE,
        "entries": len(entries), "locales": list(locales),
    }
    (output_dir / SIDECAR_FILE).write_text(json.dumps(sidecar, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return len(texts)


def load_entry_vectors(entries, root=ROOT, folder=None):
    """The stored entry vectors, or None when they are absent, stale (another manual or model) or do not match."""
    folder = Path(folder) if folder else ROOT / "static"
    sidecar_path = folder / SIDECAR_FILE
    if not sidecar_path.is_file() or encoder() is None:
        return None
    try:
        sidecar = json.loads(sidecar_path.read_text(encoding="utf-8"))
        if sidecar.get("schema") != SCHEMA or sidecar.get("manual_sha256") != manual_sha256(root):
            return None
        if sidecar.get("model", {}).get("sha256") != MODEL_SHA256 or sidecar.get("dim") != DIM:
            return None
        texts, per_locale = texts_for_entries(entries, LOCALES)
        if sidecar.get("texts_sha256") != texts_sha256(texts) or sidecar.get("count") != len(texts):
            return None
        matrix = np.load(folder / VECTORS_FILE, allow_pickle=False).astype(np.float32)
    except (OSError, ValueError, KeyError):
        return None
    if matrix.shape != (len(texts), DIM):
        return None
    return EntryVectors(matrix, per_locale, len(entries))
