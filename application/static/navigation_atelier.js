/* Navigation presentation only: retain the original route handlers and analysis state. */
(()=>{'use strict';
const langs=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const text={
 more:['更多选项','更多選項','More options','Autres options','Más opciones','Aukera gehiago','Més opcions'],
 toolsShort:['工具','工具','Tools','Outils','Herramientas','Tresnak','Eines'],
 library:['工具库','工具庫','Tool library','Bibliothèque d’outils','Biblioteca de herramientas','Tresnen liburutegia','Biblioteca d’eines'],
 language:['界面语言','介面語言','Interface language','Langue de l’interface','Idioma de la interfaz','Interfazearen hizkuntza','Llengua de la interfície'],
 appearance:['界面设置','介面設定','Appearance','Apparence','Apariencia','Itxura','Aparença'],
 chain:['联动分析','聯動分析','Linked analyses','Analyses liées','Análisis enlazados','Lotutako analisiak','Anàlisis enllaçades'],
 mobile:['手机连接','手機連線','Connect a phone','Connecter un téléphone','Conectar un teléfono','Konektau telefonoa','Connecta un telèfon']};
const t=k=>text[k]?.[Math.max(0,langs.indexOf(window.OryviaI18n?.locale))]||k;
const svg=paths=>'<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
// Route icons live in route_registry.js; 'guide' is a legacy alias of the assistant.
const glyphs=new Proxy({guide:'<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 0 1 6 0c0 2-3 2-3 5M12 17h.01"/>'},{get:(local,id)=>OryviaRoutes.iconPaths(id)||local[id]});
const overlay=document.querySelector('#navigatorOverlay');
const grid=overlay?.querySelector('.navigator-grid');
function hierarchy(){
 if(!grid)return;
 grid.querySelectorAll('.atelier-tool-group').forEach(e=>e.remove());
 const scope=overlay.querySelector('[data-nav-scope][aria-pressed="true"]')?.dataset.navScope||'all';
 const category=window.OryviaTools?.category||'all';
 const query=overlay.querySelector('#appMenuSearch')?.value.trim();
 const visible=[...grid.querySelectorAll('.navcraft-card:not([hidden])')];
 if(scope==='all'&&category==='all'&&!query){
  for(const group of Object.keys(window.OryviaTools?.groups||{})){
   const first=visible.find(c=>c.dataset.menuGroup===group);if(!first)continue;
   const heading=document.createElement('div');heading.className='atelier-tool-group';heading.dataset.noI18n='';heading.setAttribute('role','heading');heading.setAttribute('aria-level','3');
   heading.textContent=window.OryviaTools.groupLabel(group);
   first.before(heading);
  }
 }
 for(const card of grid.querySelectorAll('.navcraft-card')){
  const slot=card.querySelector('.application-icon'),id=card.dataset.navTarget;
  if(slot&&glyphs[id]&&slot.dataset.atelierIcon!==id){slot.innerHTML=svg(glyphs[id]);slot.dataset.atelierIcon=id}
 }
 for(const button of document.querySelectorAll('#navigation [data-view]')){const slot=button.querySelector('i'),id=button.dataset.view;if(slot&&glyphs[id]&&slot.dataset.atelierIcon!==id){slot.innerHTML=svg(glyphs[id]);slot.dataset.atelierIcon=id}}
}
let pending=0;function schedule(){if(pending)return;pending=requestAnimationFrame(()=>{pending=0;hierarchy()})}
if(overlay){overlay.classList.add('atelier-tools');overlay.addEventListener('click',schedule);overlay.addEventListener('input',schedule);const toggle=navigatorToggle;navigatorToggle=function(open){const value=toggle.apply(this,arguments);if(open)schedule();return value};}
// Keep three utility actions together; their original handlers remain attached.
const top=document.querySelector('.topright');let more,panel,trigger;
function closeOptions(returnFocus=false){if(!panel)return;panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(returnFocus)trigger.focus({preventScroll:true})}
function utilityText(){document.querySelectorAll('.locale-switch,#oryviaLocale').forEach(n=>n.setAttribute('aria-label',t('language')));const menu=document.querySelector('#openNavigator');if(menu){menu.setAttribute('aria-label',t('library'));let label=menu.querySelector('span');if(!label){label=document.createElement('span');menu.appendChild(label)}label.classList.add('atelier-tools-label');label.setAttribute('data-no-i18n','');label.textContent=t('toolsShort');menu.setAttribute('aria-haspopup','dialog');menu.setAttribute('aria-controls','navigatorOverlay')}if(!more)return;trigger.setAttribute('aria-label',t('more'));trigger.title=t('more');for(const [id,key]of [['oryviaSettingsOpen','appearance'],['oryviaChainOpen','chain'],['oryviaMobileOpen','mobile']]){const b=document.getElementById(id);if(!b)continue;if(b.parentElement!==panel)panel.appendChild(b);b.setAttribute('aria-label',t(key));b.title=t(key);let label=b.querySelector('.atelier-option-label');if(!label){label=document.createElement('span');label.className='atelier-option-label';label.setAttribute('data-no-i18n','');b.appendChild(label)}label.textContent=t(key)}}
if(top){
 const actions=['oryviaSettingsOpen','oryviaChainOpen','oryviaMobileOpen'].map(id=>document.getElementById(id)).filter(Boolean);
 if(actions.length){more=document.createElement('div');more.className='atelier-options';more.setAttribute('data-no-i18n','');trigger=document.createElement('button');trigger.type='button';trigger.className='atelier-options-trigger';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','atelierOptionsPanel');trigger.innerHTML=svg('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>');panel=document.createElement('div');panel.id='atelierOptionsPanel';panel.className='atelier-options-panel';panel.hidden=true;panel.append(...actions);more.append(trigger,panel);top.appendChild(more);trigger.onclick=()=>{const opening=panel.hidden;panel.hidden=!opening;trigger.setAttribute('aria-expanded',String(opening))};panel.addEventListener('click',event=>{
  if(!event.target.closest('button'))return;
  const dialog=document.getElementById('dialog');
  dialog?.addEventListener('close',()=>requestAnimationFrame(()=>{
   const active=document.activeElement;
   if(!document.querySelector('dialog[open]')&&(active===document.body||dialog.contains(active)||panel.contains(active)))trigger.focus({preventScroll:true});
  }),{once:true});
 },true);
 panel.addEventListener('click',()=>closeOptions());more.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();closeOptions(true)}if(e.key==='ArrowDown'&&e.target===trigger){e.preventDefault();panel.hidden=false;trigger.setAttribute('aria-expanded','true');panel.querySelector('button')?.focus()}});document.addEventListener('pointerdown',e=>{if(!more.contains(e.target))closeOptions()});document.addEventListener('focusin',e=>{if(!more.contains(e.target))closeOptions()});utilityText();}
}
addEventListener('oryvia-language-changed',()=>queueMicrotask(()=>{utilityText();schedule()}));hierarchy();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',utilityText,{once:true});
window.OryviaNavigationAtelier={refresh:()=>{utilityText();hierarchy()},refreshHierarchy:hierarchy,version:'20261018'};
})();
