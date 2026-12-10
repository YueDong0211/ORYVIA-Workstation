"""Bounded, local-only static delivery without changing the source HTML list.

Only adjacent root stylesheets and compatible classic scripts are combined.
Modules, vendor files, global-scope scripts, inline code and special attributes
remain independent. CSS cascade order and classic-script strictness are kept.
The homepage/API never use this module's revalidation headers.
"""
from __future__ import annotations

from collections import OrderedDict
from dataclasses import dataclass
import gzip
import hashlib
import html
from html.parser import HTMLParser
import json
import mimetypes
from pathlib import Path, PurePosixPath
import re
import threading
from urllib.parse import quote, unquote, urlsplit, urlunsplit


BUNDLE_PREFIX = '/__static_bundle/'
BUNDLE_AUDIT_FILE = 'delivery_bundle_audit.json'
STATIC_CACHE_CONTROL = 'private, max-age=0, must-revalidate'
# A fingerprinted bundle never changes under its name.
BUNDLE_CACHE_CONTROL = 'private, max-age=31536000, immutable'
# Media and pinned vendor files change only with a new file name or lock entry;
# one day of reuse stops a page from fetching the same image several times.
LONG_LIVED_PREFIXES = ('/media/', '/vendor/')
LONG_LIVED_CACHE_CONTROL = 'private, max-age=86400'
MAX_SOURCE_BYTES = 16 * 1024 * 1024
MAX_BUNDLE_BYTES = 32 * 1024 * 1024
MAX_BUNDLE_CACHE_BYTES = 64 * 1024 * 1024
MAX_FILE_CACHE_BYTES = 32 * 1024 * 1024
MAX_FILE_CACHE_ITEMS = 32
_JS_TYPES = {'', 'text/javascript', 'application/javascript'}
_LEADING_TRIVIA = re.compile(r'\A(?:\s+|/\*.*?\*/|//[^\n]*(?:\n|$))*', re.S)
_DIRECTIVE = re.compile(r'''\A(['"])([^'"\\\r\n]*)\1[ \t]*(?:;|(?=\r?\n|$))''')
_CSS_TOKEN = re.compile(
    r'''(?P<comment>/\*.*?\*/)|(?P<url>url\(\s*(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^)'"\s][^)]*|)\s*\))|(?P<string>"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')''',
    re.I | re.S)


def accepts_gzip(value):
    """Respect explicit q=0 rather than treating a substring as consent."""
    values = {}
    for item in (value or '').split(','):
        parts = [x.strip() for x in item.split(';')]
        name = parts[0].lower()
        if not name:
            continue
        quality = 1.0
        for part in parts[1:]:
            if part.lower().startswith('q='):
                try:
                    quality = float(part[2:])
                except ValueError:
                    quality = 0.0
        values[name] = quality if 0 <= quality <= 1 else 0.0
    return values.get('gzip', values.get('*', 0)) > 0


def etag_matches(header, etag):
    # If-None-Match uses weak comparison for GET, including W/ validators.
    return any(part.strip() == '*' or part.strip().removeprefix('W/') == etag
               for part in (header or '').split(','))


@dataclass
class Asset:
    body: bytes
    content_type: str
    sha256: str
    encoded: bytes | None = None

    @classmethod
    def make(cls, body, content_type):
        compressible = (content_type.startswith('text/') or content_type.split(';')[0]
                        in {'application/javascript', 'application/json', 'image/svg+xml'})
        encoded = gzip.compress(body, compresslevel=5, mtime=0) if compressible and len(body) >= 1024 else None
        if encoded is not None and len(encoded) >= len(body):
            encoded = None
        return cls(body, content_type, hashlib.sha256(body).hexdigest(), encoded)

    @property
    def memory_bytes(self):
        return len(self.body) + len(self.encoded or b'')

    def response(self, accept_encoding='', if_none_match='', cache_control=STATIC_CACHE_CONTROL):
        compressed = self.encoded is not None and accepts_gzip(accept_encoding)
        body = self.encoded if compressed else self.body
        etag = '"' + self.sha256 + ('.gzip' if compressed else '.identity') + '"'
        headers = {'Cache-Control': cache_control, 'ETag': etag, 'Vary': 'Accept-Encoding'}
        if compressed:
            headers['Content-Encoding'] = 'gzip'
        status = 304 if etag_matches(if_none_match, etag) else 200
        return {'status': status, 'content_type': self.content_type,
                'body': b'' if status == 304 else body, 'headers': headers}


@dataclass
class Tag:
    start: int
    end: int
    name: str
    attrs: dict
    raw: str
    duplicate_attributes: bool = False


class _IndexTags(HTMLParser):
    """Find replacements by offsets, preserving every unrelated source byte."""
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.text = text
        self.lines = [0]
        self.lines.extend(m.end() for m in re.finditer('\n', text))
        self.tags = []
        self.script = None
        self.has_base = False
        self.feed(text)

    def absolute_offset(self):
        line, column = self.getpos()
        return self.lines[line - 1] + column

    def handle_starttag(self, tag, attrs):
        if tag == 'base':
            self.has_base = True
        if tag not in {'link', 'script'}:
            return
        start = self.absolute_offset()
        raw = self.get_starttag_text()
        record = Tag(start, start + len(raw), tag, dict(attrs), raw,
                     len(dict(attrs)) != len(attrs))
        if tag == 'script':
            self.script = record
        else:
            self.tags.append(record)

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag == 'script':
            self.script = None

    def handle_endtag(self, tag):
        if tag == 'script' and self.script is not None:
            end = self.text.find('>', self.absolute_offset()) + 1
            self.script.end = end
            self.script.raw = self.text[self.script.start:end]
            self.tags.append(self.script)
            self.script = None


def _script_shape(text):
    remaining = _LEADING_TRIVIA.sub('', text)
    strict = False
    while match := _DIRECTIVE.match(remaining):
        strict = strict or match[2] == 'use strict'
        remaining = _LEADING_TRIVIA.sub('', remaining[match.end():])
    # Keep files with top-level lexical declarations independent: combining
    # them could move a later declaration's temporal dead zone into an earlier
    # script. IIFEs keep their declaration scopes and original global exports.
    iife = bool(re.match(r'^\(\s*(?:\(\s*\)\s*=>|function\b)', remaining))
    sensitive = bool(re.search(r'\bdocument\s*\.\s*(?:currentScript|write|writeln)\b', text))
    return strict, iife and not sensitive


class StaticDelivery:
    def __init__(self, root):
        self.root = Path(root).resolve()
        self.lock = threading.RLock()
        self._files = OrderedDict()
        self._file_bytes = 0
        self._bundles = {}
        self._previous_bundles = {}
        self._index_body = None
        self._index_signatures = ()
        self._index_dependencies = ()
        self._index_audit_signature = None
        self.stats = {'index_builds': 0, 'file_reads': 0, 'bundles': 0}

    def local_path(self, value):
        if not isinstance(value, str) or '\\' in value or any(ord(c) < 32 for c in value):
            raise ValueError('Invalid local static resource path')
        parsed = urlsplit(value)
        if parsed.scheme or parsed.netloc or value.startswith('//'):
            raise ValueError('Static resources must be local; network sources are not bundled')
        decoded = unquote(parsed.path)
        if '\\' in decoded or '\x00' in decoded or ':' in decoded:
            raise ValueError('Invalid local static resource path')
        relative = PurePosixPath(decoded.lstrip('/'))
        if not decoded or '..' in relative.parts:
            raise ValueError('Static resource path leaves its directory')
        candidate = self.root / Path(relative)
        if not candidate.resolve().is_relative_to(self.root) or not candidate.is_file():
            raise FileNotFoundError('Static resource was not found within the static directory')
        return candidate

    def _signature(self, path):
        # Resolve on every check so replacing a file with a symlink cannot
        # reuse a cached representation from before the replacement.
        if not path.resolve().is_relative_to(self.root) or not path.is_file():
            raise FileNotFoundError('Static resource is no longer available')
        value = path.stat()
        return str(path), value.st_size, value.st_mtime_ns, value.st_ctime_ns

    def _file(self, path, source=False):
        signature = self._signature(path)
        if source and signature[1] > MAX_SOURCE_BYTES:
            raise ValueError('Static source exceeds the local compilation budget')
        key = str(path)
        existing = self._files.get(key)
        if existing and existing[0] == signature:
            self._files.move_to_end(key)
            return existing[1]
        if existing:
            self._file_bytes -= existing[1].memory_bytes
            del self._files[key]
        body = path.read_bytes()
        if self._signature(path) != signature:
            raise ValueError('Static source changed while it was being read; reload the page')
        suffix = path.suffix.lower()
        content_type = {'.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
                        '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8'}.get(suffix)
        content_type = content_type or mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
        asset = Asset.make(body, content_type)
        self.stats['file_reads'] += 1
        if asset.memory_bytes <= MAX_FILE_CACHE_BYTES:
            self._files[key] = (signature, asset)
            self._file_bytes += asset.memory_bytes
            while self._files and (len(self._files) > MAX_FILE_CACHE_ITEMS or self._file_bytes > MAX_FILE_CACHE_BYTES):
                _, (_, discarded) = self._files.popitem(last=False)
                self._file_bytes -= discarded.memory_bytes
        return asset

    def _css(self, text, path):
        def replace(match):
            if not match['url']:
                return match[0]
            raw = re.sub(r'^url\(\s*|\s*\)$', '', match[0], flags=re.I).strip()
            value = raw[1:-1] if raw[:1] in {'"', "'"} else raw
            if value.startswith('#') or value.lower().startswith('data:') or not value:
                return match[0]
            if '\\' in value:
                raise ValueError('Escaped CSS URL requires an independent stylesheet')
            parsed = urlsplit(value)
            local = value if parsed.path.startswith('/') or parsed.scheme or parsed.netloc else '/' + (path.parent.relative_to(self.root) / parsed.path).as_posix()
            target = self.local_path(local)
            absolute = '/' + quote(target.relative_to(self.root).as_posix(), safe='/')
            absolute = urlunsplit(('', '', absolute, parsed.query, parsed.fragment))
            return 'url("' + absolute.replace('"', '%22') + '")'
        return _CSS_TOKEN.sub(replace, text)

    def _source_snapshot(self, path):
        signature = self._signature(path)
        asset = self._file(path, source=True)
        if self._signature(path) != signature:
            raise ValueError('Static source changed during compilation; reload the page')
        return asset, signature

    @staticmethod
    def _reference(tag, url):
        key = 'href' if tag.name == 'link' else 'src'
        attrs = ' '.join(k if v is None else k + '="' + html.escape(url if k == key else v, quote=True) + '"'
                         for k, v in tag.attrs.items())
        return '<link ' + attrs + '>' if tag.name == 'link' else '<script ' + attrs + '></script>'

    def render_index(self):
        with self.lock:
            audit_path = self.root / BUNDLE_AUDIT_FILE
            audit_signature = self._signature(audit_path) if audit_path.exists() else None
            if (self._index_body is not None and audit_signature == self._index_audit_signature
                    and tuple(self._signature(p) for p in self._index_dependencies) == self._index_signatures):
                return self._index_body
            index = self.local_path('/index.html')
            source, index_signature = self._source_snapshot(index)
            text = source.body.decode('utf-8-sig')
            parser = _IndexTags(text)
            if parser.has_base:
                # A base changes relative module/import/form semantics; leave
                # such pages wholly untouched rather than guessing a base.
                return text.encode('utf8')
            entries = []
            dependencies = [index]
            signatures = {index: index_signature}
            audited_scripts = {}
            if audit_signature is not None:
                audit_asset, audit_signature = self._source_snapshot(audit_path)
                dependencies.append(audit_path)
                signatures[audit_path] = audit_signature
                try:
                    audit = json.loads(audit_asset.body)
                    if (audit.get('schema') == 'ORYVIA_STATIC_BUNDLE_AUDIT_V1'
                            and isinstance(audit.get('scripts'), dict)):
                        audited_scripts = audit['scripts']
                except (ValueError, TypeError, AttributeError):
                    # No valid AST receipt means ordinary independent files,
                    # never a heuristic attempt to change execution scopes.
                    pass
            for tag in sorted(parser.tags, key=lambda t: t.start):
                attr = 'href' if tag.name == 'link' else 'src'
                if tag.duplicate_attributes or not tag.attrs.get(attr):
                    continue
                if tag.name == 'link' and tag.attrs.get('rel', '').lower() != 'stylesheet':
                    continue
                path = self.local_path(tag.attrs[attr])
                dependencies.append(path)
                asset, signature = self._source_snapshot(path)
                if path in signatures and signatures[path] != signature:
                    raise ValueError('Static source changed during compilation; reload the page')
                signatures[path] = signature
                parsed = urlsplit(tag.attrs[attr])
                query = (parsed.query + '&' if parsed.query else '') + 'oryvia_v=' + asset.sha256[:20]
                versioned = urlunsplit(('', '', parsed.path, query, parsed.fragment))
                entry = {'tag': tag, 'path': path, 'asset': asset, 'key': None,
                         'replacement': self._reference(tag, versioned)}
                root_file = path.parent == self.root
                if tag.name == 'link' and root_file and path.suffix.lower() == '.css' and set(tag.attrs) == {'rel', 'href'}:
                    css = asset.body.decode('utf-8-sig')
                    # @import and @namespace ordering/scope do not survive
                    # concatenation. Vendor CSS also stays in its own file.
                    if not re.search(r'@(?:import|namespace|charset)\b', css, re.I):
                        entry.update(key=('css',), content=self._css(css, path))
                elif tag.name == 'script' and root_file and path.suffix.lower() == '.js' and set(tag.attrs) <= {'src', 'type'} and tag.attrs.get('type', '').lower() in _JS_TYPES:
                    js = asset.body.decode('utf-8-sig')
                    strict, safe_scope = _script_shape(js)
                    audit = audited_scripts.get(path.name)
                    if (safe_scope and isinstance(audit, dict)
                            # Both byte representations are independently AST
                            # reviewed by the development audit generator. Do
                            # not normalize incoming source to widen this set.
                            and asset.sha256 in (audit.get('sha256'), audit.get('sha256_lf'))
                            and audit.get('strict') is strict
                            and audit.get('standalone_iife') is True):
                        entry.update(key=('js', strict), content=js)
                entries.append(entry)
            groups = []
            for entry in entries:
                if (groups and entry['key'] is not None and groups[-1][-1]['key'] == entry['key']
                        and not text[groups[-1][-1]['tag'].end:entry['tag'].start].strip()):
                    groups[-1].append(entry)
                else:
                    groups.append([entry])
            bundles = {}
            replacements = []
            for group in groups:
                first, last = group[0], group[-1]
                if len(group) == 1 or first['key'] is None:
                    replacements.append((first['tag'].start, first['tag'].end, first['replacement']))
                    continue
                kind = first['key'][0]
                chunks = ["'use strict';\n" if kind == 'js' and first['key'][1] else '']
                for entry in group:
                    name = entry['path'].relative_to(self.root).as_posix().replace('*/', '* /')
                    chunks.append(('\n;\n' if kind == 'js' else '\n') + '/* ORYVIA source: ' + name + ' */\n' + entry['content'] + '\n')
                body = ''.join(chunks).encode('utf8')
                if len(body) > MAX_BUNDLE_BYTES:
                    raise ValueError('Combined static resource exceeds the local compilation budget')
                asset = Asset.make(body, 'text/javascript; charset=utf-8' if kind == 'js' else 'text/css; charset=utf-8')
                url = BUNDLE_PREFIX + asset.sha256 + '.' + kind
                bundles[url] = asset
                replacements.append((first['tag'].start, last['tag'].end, self._reference(first['tag'], url)))
            if sum(a.memory_bytes for a in bundles.values()) > MAX_BUNDLE_CACHE_BYTES:
                raise ValueError('Compiled page exceeds the bounded static cache')
            for start, end, replacement in sorted(replacements, reverse=True):
                text = text[:start] + replacement + text[end:]
            dependencies = tuple(dict.fromkeys(dependencies))
            captured = tuple(signatures[p] for p in dependencies)
            if tuple(self._signature(p) for p in dependencies) != captured:
                raise ValueError('Static source changed during compilation; reload the page')
            self._index_body = text.encode('utf8')
            self._index_dependencies = dependencies
            self._index_signatures = captured
            self._index_audit_signature = audit_signature
            # A page already in flight may still request its old fingerprint.
            # Retain at most the preceding generation within the same budget.
            remaining = MAX_BUNDLE_CACHE_BYTES - sum(a.memory_bytes for a in bundles.values())
            previous = {}
            for url, asset in self._bundles.items():
                if url not in bundles and asset.memory_bytes <= remaining:
                    previous[url] = asset
                    remaining -= asset.memory_bytes
            self._previous_bundles = previous
            self._bundles = bundles
            self.stats.update(index_builds=self.stats['index_builds'] + 1, bundles=len(bundles),
                              previous_bundles=len(previous))
            return self._index_body

    def response(self, url, accept_encoding='', if_none_match=''):
        with self.lock:
            if url.startswith(BUNDLE_PREFIX):
                if not re.fullmatch(re.escape(BUNDLE_PREFIX) + r'[a-f0-9]{64}\.(?:js|css)', url):
                    raise FileNotFoundError('Invalid compiled resource identifier')
                # A fingerprint already identifies an immutable representation.
                # Refresh the source snapshot on homepage requests, not once
                # for every bundle fetched by that same homepage.
                if url not in self._bundles and url not in self._previous_bundles:
                    self.render_index()
                if url not in self._bundles and url not in self._previous_bundles:
                    raise FileNotFoundError('Compiled resource expired; reload the page')
                asset = self._bundles.get(url) or self._previous_bundles[url]
                return asset.response(accept_encoding, if_none_match, BUNDLE_CACHE_CONTROL)
            asset = self._file(self.local_path(url))
            policy = LONG_LIVED_CACHE_CONTROL if url.startswith(LONG_LIVED_PREFIXES) else STATIC_CACHE_CONTROL
            return asset.response(accept_encoding, if_none_match, policy)
