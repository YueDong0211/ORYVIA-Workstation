(()=>{'use strict';
// The rail's primary set and its order belong to workstation_shell.js (railIds); this script only
// removes the old divider lines.
const nav=document.querySelector('#navigation');if(!nav)return;
nav.querySelectorAll('.nav-line').forEach(n=>n.remove());
})();

/* Keep tab navigation within the current modal, including single-button
   scientific plates. The browser still handles Escape and native dismissal. */
document.addEventListener('keydown', event => {
  if (event.key !== 'Tab' || event.ctrlKey || event.metaKey || event.altKey) return;
  const active = document.activeElement;
  const dialog = active?.closest('dialog[open]');
  if (!dialog) return;
  const controls = [...dialog.querySelectorAll('button, a[href], input, select, textarea, summary, [tabindex], [contenteditable="true"]')]
    .filter(el => el.tabIndex >= 0 && !el.matches(':disabled') &&
      !el.closest('[hidden], [inert]') && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' &&
      (!el.closest('details:not([open])') || el.closest('summary')?.parentElement === el.closest('details:not([open])')));
  if (!controls.length) return;
  const edge = event.shiftKey ? controls[0] : controls[controls.length - 1];
  if (active !== edge) return;
  event.preventDefault();
  (event.shiftKey ? controls[controls.length - 1] : controls[0]).focus();
}, true);
