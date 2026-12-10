/* WP-40 bridge probe. Injected before any page script by BridgeProbe.exe
   (AddScriptToExecuteOnDocumentCreatedAsync). It changes no page content and
   reports only through chrome.webview.postMessage. ASCII only. */
(function () {
  'use strict';
  if (window.__wp40) { return; }

  var MB = 1024 * 1024;
  var EXPECTED_BYTES = 250 * MB;
  var errors = [];

  var originalError = console.error;
  console.error = function () {
    try { errors.push('console.error: ' + Array.prototype.map.call(arguments, String).join(' ').slice(0, 300)); } catch (e) { }
    return originalError.apply(this, arguments);
  };
  window.addEventListener('error', function (e) {
    errors.push('error: ' + e.message + ' @ ' + (e.filename || '') + ':' + (e.lineno || 0));
  });
  window.addEventListener('unhandledrejection', function (e) {
    errors.push('unhandledrejection: ' + String(e.reason && (e.reason.message || e.reason)).slice(0, 300));
  });

  function post(obj) {
    try { chrome.webview.postMessage(JSON.stringify(obj)); } catch (e) { errors.push('post failed: ' + e); }
  }
  function sleep(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }
  function r1(x) { return Math.round(x * 10) / 10; }
  function hex(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
  }
  function waitFor(test, timeoutMs) {
    var end = performance.now() + timeoutMs;
    function step() {
      if (test()) { return Promise.resolve(true); }
      if (performance.now() >= end) { return Promise.resolve(false); }
      return sleep(100).then(step);
    }
    return step();
  }

  /* ---- check a: the shell appears from disk through the virtual host ---- */
  function checkShell(out) {
    return waitFor(function () { return document.getElementById('app') !== null; }, 30000).then(function (found) {
      out.app_present = found;
      out.ms_since_navigation = r1(performance.now());
      out.url = location.href;
      out.path = location.pathname;
      out.ready_state = document.readyState;
      out.open_navigator_present = document.getElementById('openNavigator') !== null;
      out.pass = found;
    });
  }

  /* ---- check b: JSON endpoints through the pipe ---- */
  function getJson(path) {
    var t = performance.now();
    return fetch(path, { cache: 'no-store' }).then(function (response) {
      return response.text().then(function (text) {
        var parsed = null, parseError = null;
        try { parsed = JSON.parse(text); } catch (e) { parseError = String(e.message || e); }
        return { status: response.status, content_type: response.headers.get('content-type'),
                 bytes: text.length, ms: r1(performance.now() - t), parse_error: parseError, json: parsed };
      });
    });
  }
  function checkJson(out) {
    return getJson('/api/identity').then(function (id) {
      return getJson('/api/v1/runs').then(function (runs) {
        var j = id.json || {};
        out.identity = { status: id.status, ms: id.ms, bytes: id.bytes, parse_error: id.parse_error,
                         application: j.application || null, release: j.release || null,
                         pid: j.pid || null, instance_id_length: String(j.instance_id || '').length };
        out.api_v1_runs = { status: runs.status, ms: runs.ms, bytes: runs.bytes, parse_error: runs.parse_error,
                            keys: (runs.json && typeof runs.json === 'object') ? Object.keys(runs.json).slice(0, 12) : null };
        out.pass = id.status === 200 && j.application === 'ORYVIA' && id.parse_error === null &&
                   runs.status === 200 && runs.parse_error === null;
      });
    });
  }

  /* ---- check c: a 250 MB binary response, hashed in the page ---- */
  function checkBytes(out) {
    var t0 = performance.now();
    return fetch('/__probe/bytes', { cache: 'no-store' }).then(function (response) {
      var expectedSha = response.headers.get('x-probe-sha256');
      var declared = Number(response.headers.get('content-length')) || EXPECTED_BYTES;
      var buffer = new Uint8Array(declared);
      var offset = 0, reads = 0, overrun = false;
      var reader = response.body.getReader();
      function pump() {
        return reader.read().then(function (step) {
          if (step.done) { return; }
          if (offset + step.value.byteLength > buffer.byteLength) { overrun = true; return; }
          buffer.set(step.value, offset);
          offset += step.value.byteLength;
          reads += 1;
          return pump();
        });
      }
      return pump().then(function () {
        var tRead = performance.now();
        return crypto.subtle.digest('SHA-256', buffer.buffer).then(function (digest) {
          var tDigest = performance.now();
          var sha = hex(digest);
          out.status = response.status;
          out.declared_bytes = declared;
          out.bytes = offset;
          out.reads = reads;
          out.overrun = overrun;
          out.transfer_ms = r1(tRead - t0);
          out.digest_ms = r1(tDigest - tRead);
          out.total_ms = r1(tDigest - t0);
          out.mb_per_s = r1((offset / MB) / ((tRead - t0) / 1000));
          out.sha256 = sha;
          out.expected_sha256 = expectedSha;
          out.expected_bytes = EXPECTED_BYTES;
          out.pass = !overrun && offset === EXPECTED_BYTES && sha === expectedSha;
          out.match = out.pass;
        });
      });
    });
  }

  /* ---- check d: streaming, read with a stream reader ---- */
  function summarizeArrivals(out, arrivals, records) {
    var sent = records.map(function (r) { return r.sent_ms; });
    var sendSpan = sent.length > 1 ? sent[sent.length - 1] - sent[0] : 0;
    var arrivalSpan = arrivals.length > 1 ? arrivals[arrivals.length - 1] - arrivals[0] : 0;
    var maxGap = 0;
    for (var i = 1; i < arrivals.length; i++) { maxGap = Math.max(maxGap, arrivals[i] - arrivals[i - 1]); }
    out.chunks = records.length;
    out.reads = arrivals.length;
    out.first_arrival_ms = arrivals.length ? arrivals[0] : null;
    out.last_arrival_ms = arrivals.length ? arrivals[arrivals.length - 1] : null;
    out.arrival_span_ms = r1(arrivalSpan);
    out.max_gap_ms = r1(maxGap);
    out.server_send_span_ms = r1(sendSpan);
    out.arrivals_ms = arrivals;
    out.chunk_sent_ms = sent;
    out.verdict = (arrivalSpan >= 0.5 * sendSpan && arrivals.length >= 5) ? 'progressive' : 'all_at_end';
    out.pass = records.length === 20 && out.verdict === 'progressive';
  }
  function checkStreamPull(out) {
    var t0 = performance.now();
    return fetch('/__probe/stream', { cache: 'no-store' }).then(function (response) {
      var reader = response.body.getReader();
      var decoder = new TextDecoder('utf-8');
      var text = '', arrivals = [];
      function pump() {
        return reader.read().then(function (step) {
          var t = r1(performance.now() - t0);
          if (step.done) { return; }
          arrivals.push(t);
          text += decoder.decode(step.value, { stream: true });
          return pump();
        });
      }
      return pump().then(function () {
        text += decoder.decode();
        var records = text.split('\n').filter(function (line) { return line.length > 0; })
                          .map(function (line) { return JSON.parse(line); });
        out.status = response.status;
        summarizeArrivals(out, arrivals, records);
      });
    });
  }

  /* ---- check e: fallback, the host pushes lines with PostWebMessageAsString ---- */
  var pushListening = false;
  var pushState = null;
  function listenForPush() {
    if (pushListening) { return; }
    pushListening = true;
    chrome.webview.addEventListener('message', function (ev) {
      if (!pushState) { return; }
      var t = r1(performance.now() - pushState.t0);
      var text = typeof ev.data === 'string' ? ev.data : JSON.stringify(ev.data);
      if (text === '{"end":true}') {
        pushState.endArrival = t;
        pushState.finish();
      } else {
        pushState.arrivals.push(t);
        pushState.records.push(JSON.parse(text));
      }
    });
  }
  function checkStreamPush(out) {
    listenForPush();
    return new Promise(function (resolve) {
      pushState = { t0: performance.now(), arrivals: [], records: [], endArrival: null, finish: resolve };
      post({ type: 'push-request' });
      setTimeout(resolve, 60000);
    }).then(function () {
      var state = pushState;
      pushState = null;
      out.end_seen = state.endArrival !== null;
      out.end_arrival_ms = state.endArrival;
      summarizeArrivals(out, state.arrivals, state.records);
    });
  }

  function uniquePaths() {
    var seen = {}, list = [];
    performance.getEntriesByType('resource').forEach(function (entry) {
      var path;
      try { path = new URL(entry.name).pathname; } catch (e) { path = entry.name; }
      if (!seen[path] && list.length < 200) { seen[path] = true; list.push(path); }
    });
    return list;
  }

  function run() {
    var started = performance.now();
    var results = {};
    var steps = [
      ['a_home_from_disk', checkShell],
      ['b_json_endpoints', checkJson],
      ['c_large_binary', checkBytes],
      ['d_streaming_pull', checkStreamPull],
      ['d_streaming_push_fallback', checkStreamPush]
    ];
    var chain = Promise.resolve();
    steps.forEach(function (step) {
      chain = chain.then(function () {
        var out = {};
        results[step[0]] = out;
        return step[1](out).catch(function (e) {
          out.pass = false;
          out.error = String((e && e.message) || e);
        });
      }).then(function () {
        post({ type: 'progress', name: step[0], pass: results[step[0]].pass === true });
      });
    });
    chain.then(function () {
      post({ type: 'probe-done', results: results, console_errors: errors.slice(0, 200),
             resource_paths: uniquePaths(), page_elapsed_ms: r1(performance.now() - started) });
    });
  }

  window.__wp40 = {
    start: function () {
      if (window.__wp40_started) { return; }
      window.__wp40_started = true;
      run();
    }
  };
})();
