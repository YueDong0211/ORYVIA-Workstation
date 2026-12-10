/* WP-45a self-test page hooks. Injected before any page script, only by ORYVIA.Workstation.exe --self-test.
   It hooks errors and failed requests, answers window.confirm with true, and exposes synchronous helpers
   that the host calls. It changes no application code. ASCII only. */
(function () {
  'use strict';
  if (window.__st) { return; }
  var consoleErrors = [];
  var fetchFailures = [];
  var contractMessages = [];
  var listening = false;

  var originalError = console.error;
  console.error = function () {
    try { consoleErrors.push('console.error: ' + Array.prototype.map.call(arguments, String).join(' ').slice(0, 300)); } catch (e) { }
    return originalError.apply(this, arguments);
  };
  window.addEventListener('error', function (e) {
    consoleErrors.push('error: ' + (e.message || '') + ' @ ' + (e.filename || '') + ':' + (e.lineno || 0));
  });
  window.addEventListener('unhandledrejection', function (e) {
    consoleErrors.push('unhandledrejection: ' + String((e.reason && (e.reason.message || e.reason)) || '').slice(0, 300));
  });
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t !== window && t.tagName) { consoleErrors.push('resource: ' + t.tagName + ' ' + (t.src || t.href || '')); }
  }, true);
  var originalFetch = window.fetch;
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : ((input && input.url) || '');
    return originalFetch.apply(this, arguments).then(function (response) {
      if (!response.ok) { fetchFailures.push('fetch ' + response.status + ' ' + url); }
      return response;
    }, function (error) {
      if (url !== 'https://outside.invalid/oryvia-probe') fetchFailures.push('fetch failed ' + url + ' ' + String(error));
      throw error;
    });
  };
  window.confirm = function () { return true; };

  function listen() {
    if (listening || !window.chrome || !chrome.webview) { return; }
    listening = true;
    chrome.webview.addEventListener('message', function (event) {
      contractMessages.push(event.data);
    });
  }
  function send(object) { listen(); chrome.webview.postMessage(object); }
  function visible(selector) { var el = document.querySelector(selector); return el ? el : null; }

  window.__st = {
    errors: function () {
      var out = { console: consoleErrors.splice(0), fetch: fetchFailures.splice(0) };
      return JSON.stringify(out);
    },
    rendered: function (id) {
      var app = document.getElementById('app');
      return !!app && app.dataset.page === id;
    },
    go: function (id) {
      if (window.OryviaAnalysisWorkspace) window.OryviaAnalysisWorkspace.leave();
      if (typeof goto === 'function') goto(id); else location.hash = '#' + id;
      return true;
    },
    observed: function () {
      var app = document.getElementById('app');
      return JSON.stringify({ page: app ? app.dataset.page : null, hash: location.hash });
    },
    snapshot: function (n) {
      var app = document.getElementById('app');
      var text = app ? (app.textContent || '') : '';
      var actions = Array.from(document.querySelectorAll('#gsBody button[id]')).map(function (node) {
        return {id: node.id, bound: typeof node.onclick === 'function', disabled: node.disabled};
      });
      return JSON.stringify({ page: app ? app.dataset.page : null, hash: location.hash, actions: actions,
        errors: window.__st.errors(), text: text.replace(/\s+/g, ' ').slice(0, n) });
    },
    gwasOpenDemo: function (kind) {
      if (window.OryviaGwas && typeof window.OryviaGwas.openDemo === 'function') { window.OryviaGwas.openDemo(kind); return true; }
      return false;
    },
    // Sets a visible numeric field and fires the events the page listens to. False when the field is not on screen.
    setParam: function (id, value) {
      var el = document.getElementById(id);
      if (!el || el.offsetParent === null) return false;
      el.value = value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    // Request rule check: the page asks for an outside address. The shell must refuse it (HTTP 403), so the fetch fails and
    // the address appears in the shell's blocked-request list. Nothing leaves the machine: the request never reaches the network.
    outsideProbe: function () {
      window.__outsideResult = 'pending';
      fetch('https://outside.invalid/oryvia-probe', { cache: 'no-store' }).then(
        function () { window.__outsideResult = 'allowed'; },
        function () { window.__outsideResult = 'refused'; });
      return true;
    },
    outsideResult: function () { return String(window.__outsideResult || 'none'); },
    exists: function (selector) { return !!visible(selector); },
    clickSel: function (selector) { var el = visible(selector); if (el) { el.click(); return true; } return false; },
    gwasRunReady: function () {
      var el = document.getElementById('gsRun');
      return !!el && !el.disabled && el.offsetParent !== null;
    },
    clickVisible: function (selector) {
      var nodes = document.querySelectorAll(selector);
      for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        if (el.offsetParent !== null && !el.disabled) { el.click(); return true; }
      }
      return false;
    },
    gwasRun: function () {
      var el = visible('#gsRun');
      return JSON.stringify({ exists: !!el, disabled: el ? !!el.disabled : null });
    },
    runStatus: function () {
      var row = visible('[data-gs-run]');
      var dot = row ? row.querySelector('.gs-dot') : null;
      return JSON.stringify({ id: row ? row.getAttribute('data-gs-run') : null, status: dot ? dot.getAttribute('data-s') : null });
    },
    save: function (path, suggestedName) {
      send({ op: 'save', path: path, suggestedName: suggestedName, id: 'save-1', reveal: false });
      return true;
    },
    streamContract: function () {
      listen();
      contractMessages.length = 0;
      send({ op: 'stream', id: 'contract-ok', method: 'GET', path: '/api/identity' });
      send({ op: 'stream', id: 'contract-abort', method: 'GET', path: '/media/rice-leaf-loop-1080p.mp4' });
      send({ op: 'abort', id: 'contract-abort' });
      send({ op: 'stream', id: 'contract-abort', method: 'GET', path: '/api/identity' });
      send({ op: 'stream', id: 'contract bad id', method: 'GET', path: '/api/identity' });
      send({ op: 'stream', id: 'contract-nope', method: 'PUT', path: '/api/identity' });
      send({ op: 'stream', id: 'contract-hdr', method: 'GET', path: '/api/identity', headers: { 'Host': 'example.com' } });
      send({ op: 'teleport', id: 'contract-unknown' });
      send({ op: 'abort', id: 'nothing-here' });
      return true;
    },
    messages: function () { listen(); return JSON.stringify(contractMessages.splice(0)); },
    videoStart: function () {
      var old = document.getElementById('st-video');
      if (old) { old.remove(); }
      var v = document.createElement('video');
      v.id = 'st-video';
      v.muted = true;
      v.preload = 'auto';
      v.style.cssText = 'position:fixed;right:0;bottom:0;width:160px;pointer-events:none;z-index:2147483647';
      v.src = '/media/rice-leaf-loop-1080p.mp4';
      document.body.appendChild(v);
      var p = v.play();
      if (p && p.catch) { p.catch(function () { }); }
      return true;
    },
    videoState: function () {
      var v = document.getElementById('st-video');
      if (!v) { return JSON.stringify({ present: false }); }
      return JSON.stringify({
        present: true,
        duration: isFinite(v.duration) ? v.duration : null,
        currentTime: v.currentTime,
        readyState: v.readyState,
        seeking: v.seeking,
        paused: v.paused,
        errorCode: v.error ? v.error.code : null
      });
    },
    videoSeek: function (seconds) {
      var v = document.getElementById('st-video');
      if (!v) { return false; }
      v.currentTime = seconds;
      v.play().catch(function () {});
      return true;
    },
    videoRemove: function () { var v = document.getElementById('st-video'); if (v) { v.remove(); } return true; }
  };
})();
