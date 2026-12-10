/* Load KaTeX and three.js modules only when a page needs them (HANDOFF_STATUS section 10).
   OryviaLazy.katex() resolves with window.katex once the stylesheet and script are in place;
   OryviaLazy.module(path) imports an ES module once. Both return the same promise on repeat calls. */
(() => {
'use strict';
const loads = new Map();
function once(key, start) {
  if (!loads.has(key)) loads.set(key, start().catch(error => { loads.delete(key); throw error; }));
  return loads.get(key);
}
function stylesheet(href) {
  if (document.querySelector(`link[rel="stylesheet"][href$="${href}"]`)) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = href;
  document.head.append(link);
}
function script(src) {
  return new Promise((resolve, reject) => {
    const tag = document.createElement('script');
    tag.src = src; tag.async = true;
    tag.onload = resolve; tag.onerror = () => reject(new Error('Could not load ' + src));
    document.head.append(tag);
  });
}
function katex() {
  if (window.katex) return Promise.resolve(window.katex);
  return once('katex', async () => {
    stylesheet('/vendor/katex/katex.min.css');
    await script('/vendor/katex/katex.min.js');
    if (!window.katex) throw new Error('KaTeX did not register');
    return window.katex;
  });
}
function module(path) {
  return once('module:' + path, () => import(path));
}
window.OryviaLazy = Object.freeze({katex, module});
})();
