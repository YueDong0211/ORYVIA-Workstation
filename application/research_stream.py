"""Stream final answer text from the workstation's loopback llama.cpp service."""

import http.client
import json
import math
import re
import socket
import time
import urllib.parse

import network_gate

_MAX_WIRE_BYTES = 1_500_000
_MAX_LINE_BYTES = 65_536
_MAX_VISIBLE_CHARS = 32_768
_MARKERS = ("<think>", "</think>")


class _FinalText:
    """Keep possible tag prefixes between deltas, including during hidden spans."""

    def __init__(self, emit):
        self.emit = emit
        self.tail = ""
        self.depth = 0
        self.parts = []
        self.unclassified = []
        self.seen_boundary = False
        self.just_closed = False
        self.size = 0

    def _visible(self, text):
        if self.depth or not text:
            return
        if text.strip():
            self.just_closed = False
        self.size += len(text)
        if self.size > _MAX_VISIBLE_CHARS:
            raise ValueError("The local answer is too long.")
        if not self.seen_boundary:
            self.unclassified.append(text)
            return
        self.parts.append(text)
        self.emit(text)

    def feed(self, fragment):
        text = self.tail + fragment
        self.tail = ""
        while text:
            pos = text.find("<")
            if pos < 0:
                self._visible(text)
                break
            self._visible(text[:pos])
            text = text[pos:]
            lower = text.lower()
            if lower.startswith(_MARKERS[0]):
                self.just_closed = False
                self.depth += 1
                text = text[len(_MARKERS[0]) :]
            elif lower.startswith(_MARKERS[1]):
                if not self.depth and self.seen_boundary and not self.just_closed:
                    raise ValueError("Unexpected end of a reasoning block.")
                if not self.depth and not self.seen_boundary:
                    # The local model can omit its opening tag. Suppress the prefix.
                    self.unclassified.clear()
                    self.size = 0
                self.depth = max(self.depth - 1, 0)
                if not self.depth:
                    # Some streamed answers repeat the closer, separated only by
                    # whitespace. Visible non-whitespace ends that delimiter run.
                    self.just_closed = True
                    if not self.seen_boundary:
                        self._release_prelude()
                text = text[len(_MARKERS[1]) :]
            elif any(marker.startswith(lower) for marker in _MARKERS):
                self.tail = text
                break
            else:
                self._visible("<")
                text = text[1:]

    def _release_prelude(self):
        self.seen_boundary = True
        for piece in self.unclassified:
            self.parts.append(piece)
            self.emit(piece)
        self.unclassified.clear()

    def finish(self):
        if self.depth or self.tail and self.tail != "<":
            raise ValueError("The local model ended inside a reasoning marker.")
        self._visible(self.tail)
        if not self.seen_boundary:
            self._release_prelude()
        result = "".join(self.parts)
        if not result.strip():
            raise ValueError("The local model supplied no final answer.")
        return result


def _lines(response, pending):
    """Read SSE lines with LF, CR or CRLF even if UTF-8/chunk boundaries differ."""
    tail = bytearray()
    skip_lf = False
    first_line = True
    total = 0
    while True:
        if pending.cancelled:
            raise InterruptedError("Request cancelled.")
        block = response.read1(16_384)
        if not block:
            if tail:
                raise ValueError("Incomplete local model stream.")
            return
        total += len(block)
        if total > _MAX_WIRE_BYTES:
            raise ValueError("Unexpected local model response size.")
        start = 0
        for delim in re.finditer(rb"[\r\n]", block):
            end = delim.start()
            if skip_lf and start == end and block[end] == 10:
                start = end + 1
                skip_lf = False
                continue
            tail.extend(block[start:end])
            if len(tail) > _MAX_LINE_BYTES:
                raise ValueError("Unexpected local model event size.")
            line = tail.decode("utf-8-sig" if first_line else "utf-8")
            first_line = False
            tail.clear()
            yield line
            skip_lf = block[end] == 13
            start = end + 1
        if start < len(block):
            skip_lf = False
            tail.extend(block[start:])
            if len(tail) > _MAX_LINE_BYTES:
                raise ValueError("Unexpected local model event size.")


def _events(response, pending):
    fields = []
    for line in _lines(response, pending):
        if not line:
            if fields:
                yield "\n".join(fields)
                fields.clear()
        else:
            key, _, value = line.partition(":")
            if key == "data":
                fields.append(value.removeprefix(" "))
    if fields:
        raise ValueError("Incomplete local model event.")


def _consume(response, pending, model, on_text):
    answer = _FinalText(on_text)
    stopped = False
    for event in _events(response, pending):
        if pending.cancelled:
            raise InterruptedError("Request cancelled.")
        if event == "[DONE]":
            if not stopped:
                raise ValueError("The local model did not finish its answer.")
            return answer.finish()
        item = json.loads(event)
        if not isinstance(item, dict) or "error" in item:
            raise ValueError("The local model returned a stream error.")
        if item.get("model", model) != model:
            raise ValueError("Unexpected model in local response.")
        choices = item.get("choices")
        if choices == [] and "usage" in item:
            continue
        if not isinstance(choices, list) or len(choices) != 1:
            raise ValueError("Unexpected local model choices.")
        choice = choices[0]
        if not isinstance(choice, dict) or choice.get("index", 0) != 0 or stopped:
            raise ValueError("Unexpected local model answer sequence.")
        delta = choice.get("delta")
        if not isinstance(delta, dict) or delta.get("tool_calls") or delta.get("function_call"):
            raise ValueError("Expected a text-only local model answer.")
        fragment = delta.get("content")
        if fragment is not None:
            if not isinstance(fragment, str):
                raise ValueError("Unexpected local model text.")
            answer.feed(fragment)
        finish = choice.get("finish_reason")
        if finish is not None:
            if finish != "stop":
                raise ValueError("The local model did not finish its answer.")
            stopped = True
    raise ValueError("The local model disconnected before completion.")


def stream_text(
    messages,
    pending=None,
    *,
    on_text,
    max_tokens=512,
    temperature=0.2,
    timeout=120,
    model=None,
    complexity=False,
    reasoning_budget=None,
):
    """Return a complete answer; on_text receives only provisional visible increments.

    The caller selects local evidence and attaches source metadata. A callback may
    receive a preview before a transport error. Commit to history only on return.
    The timeout includes connection, model computation and response consumption.
    """
    import research_home as home

    if model not in (None, home.MODEL) or not callable(on_text):
        raise ValueError("Expected the installed research model and a text callback.")
    if type(max_tokens) is not int or not 1 <= max_tokens <= 2048 or type(complexity) is not bool:
        raise ValueError("Invalid local model token budget.")
    if not isinstance(temperature, (int, float)) or not 0 <= temperature <= 2:
        raise ValueError("Invalid local model temperature.")
    if not isinstance(timeout, (float, int)) or not math.isfinite(timeout) or timeout <= 0:
        raise ValueError("Invalid local model timeout.")
    if (
        not isinstance(messages, list)
        or not messages
        or any(
            not isinstance(m, dict)
            or set(m) != {"role", "content"}
            or m["role"] not in ("system", "user", "assistant")
            or not isinstance(m["content"], str)
            for m in messages
        )
    ):
        raise ValueError("Expected text messages prepared by the local research service.")
    if reasoning_budget is None:
        reasoning_budget = min(192, max_tokens // 3) if complexity else 0
    if type(reasoning_budget) is not int or not 0 <= reasoning_budget < max_tokens:
        raise ValueError("Reserve at least one token for the visible answer.")
    body = json.dumps(
        {
            "model": home.MODEL,
            "messages": messages,
            "max_tokens": max_tokens,
            "temperature": temperature,
            "reasoning_budget_tokens": reasoning_budget,
            "stream": True,
        },
        ensure_ascii=False,
        allow_nan=False,
    ).encode("utf-8")
    headers = dict(home.local_headers(), Accept="text/event-stream")
    target = urllib.parse.urlsplit(home.endpoint())
    pending = home._Pending() if pending is None else pending
    if pending.cancelled:
        raise InterruptedError("Request cancelled.")
    deadline = time.monotonic() + timeout
    client = network_gate.connection(target, purpose='local research model', timeout=timeout)
    try:
        client.connect()

        def disconnect():
            if client.sock:
                client.sock.shutdown(socket.SHUT_RDWR)

        pending.attach(disconnect)
        client.request("POST", target.path + "/chat/completions", body=body, headers=headers)
        reader = home._InterruptibleReader(client.sock, pending, deadline - time.monotonic())
        with http.client.HTTPResponse(reader, method="POST") as response:
            response.begin()
            if response.status != 200:
                raise ValueError(f"The local model declined the request (HTTP {response.status}).")
            if (
                response.getheader("Content-Type", "").split(";", 1)[0].strip().lower()
                != "text/event-stream"
            ):
                raise ValueError("The local model did not return an event stream.")
            answer = _consume(response, pending, home.MODEL, on_text)
            if pending.cancelled:
                raise InterruptedError("Request cancelled.")
            return answer
    except (OSError, http.client.HTTPException, ValueError) as exc:
        if pending.cancelled:
            raise InterruptedError("Request cancelled.") from exc
        raise
    finally:
        client.close()
