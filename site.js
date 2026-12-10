/* The complete document and dataset are available without JavaScript. */
(function () {
  'use strict';
  var list = document.querySelector('.tablist');
  if (!list) {
    var alternate = document.querySelector('.lang');
    if (alternate) alternate.addEventListener('click', function () { alternate.hash = location.hash; });
    return;
  }
  var tabs = Array.from(list.querySelectorAll('[role="tab"]'));
  var panels = tabs.map(function (tab) { return document.getElementById(tab.getAttribute('aria-controls')); });
  if (!panels.length || panels.some(function (panel) { return !panel; })) return;
  function show(index, moveFocus) {
    tabs.forEach(function (tab, position) {
      var active = position === index;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[position].hidden = !active;
    });
    if (moveFocus) tabs[index].focus();
  }
  panels.forEach(function (panel, index) {
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabs[index].id);
    panel.tabIndex = 0;
  });
  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () { show(index, false); });
    tab.addEventListener('keydown', function (event) {
      var next;
      switch (event.key) {
        case 'ArrowRight': next = (index + 1) % tabs.length; break;
        case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
        case 'Home': next = 0; break;
        case 'End': next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      show(next, true);
    });
  });
  function showLinkTarget() {
    var matched = panels.findIndex(function (panel) { return '#' + panel.id === location.hash; });
    if (matched >= 0) show(matched, false);
  }
  show(0, false);
  list.hidden = false;
  showLinkTarget();
  window.addEventListener('hashchange', showLinkTarget);
  var language = document.querySelector('.lang');
  if (language) language.addEventListener('click', function () {
    var target = location.hash;
    if (target === '#evidence') {
      var selected = tabs.findIndex(function (tab) { return tab.getAttribute('aria-selected') === 'true'; });
      if (selected >= 0) target = '#' + panels[selected].id;
    }
    language.hash = target;
  });
})();
