/* A compact desktop rail, explicit pinning, and touch-first task navigation. */
(()=>{'use strict';
const locale=()=>['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'].indexOf(window.OryviaI18n?.locale);
const labels={pin:['固定侧栏','固定側欄','Pin sidebar','Épingler le menu','Fijar menú','Finkatu menua','Fixa el menú'],unpin:['自动收起','自動收起','Auto-collapse sidebar','Réduire automatiquement','Contraer automáticamente','Tolestu automatikoki','Contrau automàticament'],home:['首页','首頁','Home','Accueil','Inicio','Hasiera','Inici'],workflow:['分析','分析','Analyse','Analyser','Analizar','Analisia','Analitza'],results:['结果','結果','Results','Résultats','Resultados','Emaitzak','Resultats'],menu:['工具','工具','Tools','Outils','Herramientas','Tresnak','Eines']};
const t=k=>labels[k][Math.max(0,locale())];
// First run on a wide window starts expanded with labels; once the user pins or unpins, that choice is kept.
function readPinned(){const wide=innerWidth>=1280;try{const stored=localStorage.getItem('oryvia-nav-pinned');return stored===null?wide:stored==='true'}catch{return wide}}
const sidebar=document.querySelector('.sidebar');let pinned=readPinned(),timer,motionTimer;
function animateNavigation(){if(innerWidth<=1024)return;clearTimeout(motionTimer);document.body.dataset.navTransition='true';motionTimer=setTimeout(()=>delete document.body.dataset.navTransition,320)}
function revealNavigation(value){if(document.body.dataset.navReveal===String(value))return;animateNavigation();document.body.dataset.navReveal=String(value)}
const pin=document.createElement('button');pin.id='navigationPin';pin.type='button';pin.setAttribute('aria-pressed',String(pinned));pin.setAttribute('aria-controls','navigation');pin.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16m5-11-3 3 3 3"/></svg><span class="nav-pin-label"></span>';sidebar.insertBefore(pin,sidebar.querySelector('.nav-label'));
function sync(){document.body.dataset.navPinned=String(pinned);pin.setAttribute('aria-label',t(pinned?'unpin':'pin'));pin.title=t(pinned?'unpin':'pin');pin.querySelector('.nav-pin-label').textContent=t(pinned?'unpin':'pin');pin.setAttribute('aria-pressed',String(pinned));document.querySelectorAll('#navigation>button').forEach(b=>{[...b.childNodes].filter(n=>n.nodeType===3&&n.textContent.trim()).forEach(n=>{const s=document.createElement('span');s.className='nav-name';n.replaceWith(s);s.appendChild(n)});const id=b.dataset.view;b.title=(window.OryviaRoutes?.has(id)&&OryviaRoutes.description(id))||(b.querySelector('.nav-name')||b).textContent.trim()});}
pin.onclick=()=>{animateNavigation();pinned=!pinned;try{localStorage.setItem('oryvia-nav-pinned',String(pinned))}catch{}sync()};
sidebar.addEventListener('pointerenter',event=>{clearTimeout(timer);if(innerWidth>1024&&event.pointerType!=='touch')revealNavigation(true)});
sidebar.addEventListener('pointerleave',()=>{timer=setTimeout(()=>{const focused=sidebar.contains(document.activeElement)&&document.activeElement.matches(':focus-visible');if(!focused)revealNavigation(false)},180)});
sidebar.addEventListener('focusin',()=>{if(innerWidth>1024)revealNavigation(true)});sidebar.addEventListener('focusout',()=>setTimeout(()=>{if(!sidebar.contains(document.activeElement)&&!sidebar.matches(':hover'))revealNavigation(false)},0));
// A completed route selection hands keyboard focus to the workspace. Leaving it
// on a rail button kept focus-visible disclosure over the next page's inputs.
sidebar.addEventListener('click',event=>{
 const route=event.target.closest('[data-view],[data-nav-target]');
 if(!route||!sidebar.contains(route)||route.disabled)return;
 queueMicrotask(()=>{
  clearTimeout(timer);clearTimeout(motionTimer);
  delete document.body.dataset.navTransition;
  document.body.dataset.navReveal='false';
  document.querySelector('#main')?.focus({preventScroll:true});
 });
});

// Viewport changes restore geometry immediately; only deliberate rail actions animate.
addEventListener('resize',()=>{clearTimeout(timer);clearTimeout(motionTimer);delete document.body.dataset.navTransition;document.body.dataset.navReveal=String(innerWidth>1024&&sidebar.contains(document.activeElement)&&document.activeElement.matches(':focus-visible'))},{passive:true});
const dock=document.createElement('nav');dock.id='touchTaskDock';dock.setAttribute('data-no-i18n','');document.body.appendChild(dock);
function mobile(){dock.innerHTML=['home','workflow','results','menu'].map((k,i)=>`<button data-touch-task="${k}" aria-label="${t(k)}"><span aria-hidden="true">${['⌂','▦','≡','⌘'][i]}</span><small>${t(k)}</small></button>`).join('');dock.querySelectorAll('button').forEach(b=>b.onclick=()=>{if(b.dataset.touchTask==='menu')navigatorToggle(true);else goto(b.dataset.touchTask==='workflow'?'research-hub':b.dataset.touchTask)});}
const originalRender=render;render=()=>{originalRender();sync();dock.querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',(b.dataset.touchTask===S.view||(b.dataset.touchTask==='workflow'&&S.view==='research-hub'))?'page':'false'))};
window.addEventListener('oryvia-language-changed',()=>{sync();mobile()});sync();mobile();
})();
