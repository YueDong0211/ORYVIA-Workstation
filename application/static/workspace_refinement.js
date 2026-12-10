/* Layout affordances only: section index uses the page's actual headings.
   It neither replaces controls nor reads or writes research data. */
(() => {
  'use strict';
  if (window.OryviaWorkspaceRefinement) return;
  const app = document.getElementById('app');
  if (!app) return;
  document.body.classList.add('workspace-refined');
  const languages = ['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
  const titles = ['本页内容','本頁內容','On this page','Dans cette page','En esta página','Orrialde honetan','En aquesta pàgina'];
  let pending = false, signature = '', targets = [];
  let observer = null;
  const selector = [
    '#app>.panel>.panel-head h2', '#app>.panel>h2',
    '#app>.research-hub>.rh-planner>header h2', '#app>.research-hub>.rh-path h3',
    '#app>.research-extensions>.rx-method>h3',
    '#app>.reference-library>.ref-upload>h2',
    '#app>.data-intake>.intake-panel>h2',
    '#app>.phenotype-graph>section>h2', '#app>.genome-workbench>.genome-card>h2',
    '#app>.read-mapping-page>.mapping-result>header h2',
    '#app>.figure-source-hub>header h1'
  ].join(',');
  function currentTitle() { return titles[Math.max(0,languages.indexOf(window.OryviaI18n?.locale))]; }
  function enhance() {
    pending = false;
    const home = app.querySelector('.atelier-home');
    if (home) {
      const workflow = home.querySelector('.ws-workflow'), directory = home.querySelector('.ws-desktop');
      if (home.dataset.homeCompact !== 'true' && workflow && directory && workflow.nextElementSibling !== directory) workflow.after(directory);
    }
    // Workflow and method library already provide their own navigable indexes.
    const skip = home || app.querySelector('.general-workflow,.method-library,.record-browser');
    const headings = skip ? [] : Array.from(app.querySelectorAll(selector)).filter(n => n.textContent.trim() && !n.closest('[hidden]'));
    const unique = headings.filter((n,i,a) => a.findIndex(x => x.textContent.trim() === n.textContent.trim()) === i).slice(0,10);
    const next = unique.map(n => n.textContent.trim()).join('\n') + currentTitle();
    if (signature === next && targets.every(n => n.isConnected)) return;
    signature = next; targets = unique;
    observer?.disconnect(); observer = null;
    app.querySelector('.workspace-page-map')?.remove();
    if (unique.length < 3) return;
    const map = document.createElement('details');
    map.className = 'workspace-page-map'; map.dataset.noI18n = '';
    map.open = matchMedia('(min-width:761px)').matches;
    const summary = document.createElement('summary'); summary.textContent = currentTitle(); map.append(summary);
    const nav = document.createElement('nav'); nav.setAttribute('aria-label', currentTitle()); map.append(nav);
    unique.forEach((heading,index) => {
      heading.classList.add('workspace-section-anchor');
      const button = document.createElement('button'); button.type = 'button'; button.textContent = heading.textContent.trim();
      button.addEventListener('click', () => {
        for (let parent = heading.parentElement; parent && parent !== app; parent = parent.parentElement) if (parent.tagName === 'DETAILS') parent.open = true;
        heading.setAttribute('tabindex','-1');
        heading.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
        heading.focus({preventScroll:true});
        nav.querySelectorAll('button').forEach((b,i) => b.setAttribute('aria-current',String(i === index)));
      });
      nav.append(button);
    });
    const header = app.querySelector(':scope>.page-head,:scope>section>header,:scope>.research-hub>.rh-hero');
    if (header) header.after(map); else app.prepend(map);
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        const current = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (current) nav.querySelectorAll('button').forEach((b,i) => b.setAttribute('aria-current',String(unique[i] === current.target)));
      }, {rootMargin:'-100px 0px -55% 0px'});
      unique.forEach(heading => observer.observe(heading));
    }
  }
  function schedule() { if (!pending) { pending = true; requestAnimationFrame(enhance); } }
  new MutationObserver(records => {
    if (records.some(record => !record.target.closest?.('.workspace-page-map'))) schedule();
  }).observe(app,{childList:true,subtree:true});
  window.addEventListener('oryvia-language-changed',schedule);
  window.OryviaWorkspaceRefinement = {enhance};
  schedule();
})();
