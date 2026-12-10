/* Announces each error notice once. Pages re-render their blocks, which inserts role="alert" nodes again with the
   same text; a message that is already on screen is downgraded to role="status" so it is not read out again.
   A message is announced again only after it has left the page. */
(() => {
  'use strict';
  const ATTR = 'data-notice-repeat';
  const shown = new Map();   // message text -> the element that announced it
  let queued = false;
  const textOf = el => el.textContent.replace(/\s+/g, ' ').trim();
  function sweep() {
    queued = false;
    const present = new Set();
    const next = new Map();
    document.querySelectorAll(`[role="alert"], [${ATTR}]`).forEach(el => {
      const text = textOf(el);
      if (!text) {
        if (el.hasAttribute(ATTR)) { el.setAttribute('role', 'alert'); el.removeAttribute(ATTR); }
        return;
      }
      present.add(text);
      const repeat = next.has(text) || (shown.has(text) && shown.get(text) !== el);
      if (repeat) { el.setAttribute('role', 'status'); el.setAttribute(ATTR, ''); }
      else { el.setAttribute('role', 'alert'); el.removeAttribute(ATTR); next.set(text, el); }
    });
    for (const text of [...shown.keys()]) if (!present.has(text)) shown.delete(text);
    for (const [text, el] of next) shown.set(text, el);
  }
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(sweep); } };
  const start = () => {
    new MutationObserver(schedule).observe(document.body, {childList: true, subtree: true, characterData: true});
    schedule();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
