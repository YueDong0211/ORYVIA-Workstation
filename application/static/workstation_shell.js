/* One navigation frame for every page. Scientific forms remain owned by their
   existing modules; this file only manages navigation, focus and context. */
(()=>{'use strict';
const locales=OryviaRoutes.locales;
const words={
 menu:['展开工作区导航','展開工作區導覽','Open workspace navigation','Ouvrir la navigation','Abrir navegación','Ireki nabigazioa','Obre la navegació'],
 close:['收起导航','收起導覽','Close navigation','Fermer la navigation','Cerrar navegación','Itxi nabigazioa','Tanca la navegació'],
 unassigned:['当前输入未载入','目前輸入尚未載入','Current input not loaded','Entrées actuelles non chargées','Entrada actual sin cargar','Uneko sarrera ez dago kargatuta','Entrada actual no carregada'],
 unnamed:['已选择输入，尚未命名','已選擇輸入，尚未命名','Input selected; not yet named','Entrées sélectionnées, sans nom','Entrada seleccionada, aún sin nombre','Sarrera hautatuta; oraindik izenik ez','Entrada seleccionada, encara sense nom'],
 input:['基因型与表型','基因型與表現型','Genotypes and phenotypes','Génotypes et phénotypes','Genotipos y fenotipos','Genotipoak eta fenotipoak','Genotips i fenotips'],
 estimate:['效应与不确定性','效應與不確定性','Effects and uncertainty','Effets et incertitude','Efectos e incertidumbre','Efektuak eta ziurgabetasuna','Efectes i incertesa'],
 interpretation:['效应的后验分布','效應的後驗分布','Posterior distribution of the effect','Distribution a posteriori de l’effet','Distribución posterior del efecto','Efektuaren a posteriori banaketa','Distribució posterior de l’efecte'],
 local:['本地研究工作站','本地研究工作站','Local research workstation','Station de recherche locale','Estación de investigación local','Tokiko ikerketa-estazioa','Estació de recerca local'],
 settings:['设置','設定','Settings','Réglages','Ajustes','Ezarpenak','Configuració'],
 continue:['继续','繼續','Continue','Reprendre','Continuar','Jarraitu','Continua'],
 stateDone:['完成','完成','Done','Terminé','Terminado','Amaituta','Completat'],
 stateRunning:['运行中','執行中','Running','En cours','En curso','Martxan','En curs'],
 stateFailed:['失败','失敗','Failed','Échec','Error','Huts egin du','Fallit'],
 traitsN:['{0} 个性状','{0} 個性狀','{0} traits','{0} caractères','{0} rasgos','{0} ezaugarri','{0} caràcters'],
 markersSamples:['{0} 个标记 × {1} 个样本','{0} 個標記 × {1} 個樣本','{0} markers × {1} samples','{0} marqueurs × {1} échantillons','{0} marcadores × {1} muestras','{0} marka × {1} lagin','{0} marcadors × {1} mostres']
};
const t=key=>words[key][Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'zh-Hans'))];
const route=id=>OryviaRoutes.name(id);
// The rail carries these eight destinations, in this order, with no group labels. Every other page
// stays reachable from the tools button (last here), which searches all of them.
const railIds=['home','population','data','history','figures','method-library','research-chat'];
const body=document.body,sidebar=document.querySelector('.sidebar'),nav=document.querySelector('#navigation'),top=document.querySelector('.topbar');
// Keep one scene instance across route renders. Its media is visible only in
// the home cover; retaining the element also preserves a selected local asset.
const coverScene=document.querySelector('#natureStage');
if(!sidebar||!nav||!top)return;
body.classList.add('workstation-shell');
// Native select, not an unrelated custom 'locale-trigger', owns language input.
const languageIcon=document.querySelector('.locale-switch>span');
if(languageIcon){languageIcon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg>';languageIcon.setAttribute('data-no-i18n','')}
let measuredHeader=0;
function measureHeader(){const height=Math.ceil(top.getBoundingClientRect().height);if(height!==measuredHeader){measuredHeader=height;body.style.setProperty('--oryvia-header-height',height+'px')}}
new ResizeObserver(measureHeader).observe(top);
let scrollPending=false;
addEventListener('scroll',()=>{if(scrollPending)return;scrollPending=true;requestAnimationFrame(()=>{scrollPending=false;body.dataset.workspaceScrolled=String(scrollY>8)})},{passive:true});
measureHeader();
const toggle=document.createElement('button');toggle.id='workspaceMenuToggle';toggle.type='button';toggle.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';toggle.setAttribute('aria-controls','navigation');toggle.setAttribute('aria-expanded','false');top.prepend(toggle);
const backdrop=document.createElement('button');backdrop.id='workspaceNavBackdrop';backdrop.type='button';backdrop.tabIndex=-1;backdrop.hidden=true;body.append(backdrop);
const closeDrawer=document.createElement('button');closeDrawer.id='workspaceNavClose';closeDrawer.type='button';closeDrawer.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';sidebar.prepend(closeDrawer);
let opener=null;
function syncDrawerAccessibility(){
 const closed=innerWidth<=1024&&!body.classList.contains('workspace-nav-open');
 sidebar.inert=closed;
 if(closed)sidebar.setAttribute('aria-hidden','true');else sidebar.removeAttribute('aria-hidden');
 toggle.setAttribute('aria-label',t(body.classList.contains('workspace-nav-open')?'close':'menu'));
}
function setOpen(open,restore=true){
 if(open===body.classList.contains('workspace-nav-open')){syncDrawerAccessibility();return}
 body.classList.toggle('workspace-nav-open',open);backdrop.hidden=!open;toggle.setAttribute('aria-expanded',String(open));
 syncDrawerAccessibility();
 if(open){
  opener=document.activeElement;
  const current=nav.querySelector('button[aria-current="page"]') || nav.querySelector('button.active') || nav.querySelector('button[data-primary-nav=true]');
  current?.focus();
 }
 else if(restore&&opener?.isConnected)opener.focus();
}
toggle.onclick=()=>setOpen(!body.classList.contains('workspace-nav-open'));
backdrop.onclick=()=>setOpen(false);
closeDrawer.onclick=()=>setOpen(false);
sidebar.addEventListener('keydown',event=>{
 if(!body.classList.contains('workspace-nav-open'))return;
 if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOpen(false);return}
 if(event.key==='Tab'){
  const nodes=[...sidebar.querySelectorAll('a,button')].filter(n=>!n.disabled&&n.getClientRects().length),first=nodes[0],last=nodes.at(-1);
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
 }
});
// Capture before the application's delegated route handler, so the same native
// controls open inside the existing step workspace and keep the original state.
nav.addEventListener('click',event=>{
 const button=event.target.closest('[data-view]');
 if(button?.dataset.view==='data')window.OryviaAnalysisWorkspace?.adopt({kind:'native',model:'ORYVIA',stage:'inputs',entry:'native-direct'});
 if(button && body.classList.contains('workspace-nav-open')){
  setOpen(false,false);
  // A keyboard activation leaves the old drawer inert. Continue reading at the destination.
  if(event.detail===0)requestAnimationFrame(()=>document.querySelector('#main')?.focus({preventScroll:true}));
 }
},true);
function sidebarGroups(){
 const current=nav.querySelector('[data-view="'+S.view+'"]');
 for(const label of nav.querySelectorAll('.navcraft-group,.workspace-nav-group'))label.remove();
 const main=new Set(railIds);
 for(const b of nav.querySelectorAll('[data-view]'))b.dataset.primaryNav=String(main.has(b.dataset.view));
 for(const id of railIds){const b=nav.querySelector('[data-view="'+id+'"]');if(b)nav.append(b)}
 const all=document.querySelector('#navcraftAllTools');if(all)nav.append(all);
 // While a page outside the rail is open, the tools button shows it as the current place.
 all?.classList.toggle('active',Boolean(current&&!main.has(S.view)));
 for(const b of nav.querySelectorAll('[data-view]'))delete b.dataset.workspaceCurrent;
}
// The location line: a top-level page shows its name once; a page reached from the tool library shows
// that library's name, one separator, then its own name. The CSS sets one typeface for the whole line.
function locate(){
 const crumb=top.querySelector('.breadcrumbs'),title=document.getElementById('viewTitle');
 if(!crumb||!title)return;
 for(const node of [...crumb.childNodes])if(node.nodeType===3||(node.nodeType===1&&node.tagName==='SPAN'&&node.id!=='crumbParent'&&!node.classList.contains('crumb-sep')))node.remove();
 let parent=document.getElementById('crumbParent');
 if(!parent){parent=document.createElement('span');parent.id='crumbParent';crumb.prepend(parent)}
 let sep=crumb.querySelector('.crumb-sep');
 if(!sep){sep=document.createElement('span');sep.className='crumb-sep';sep.setAttribute('aria-hidden','true');sep.textContent='/';crumb.insertBefore(sep,title)}
 const nested=S.view!=='home'&&!railIds.includes(S.view);
 parent.textContent=nested?(document.querySelector('#navcraftAllTools .nav-name')?.textContent||''):'';
 parent.hidden=!nested;sep.hidden=!nested;
}
// The foot keeps two things: settings (the appearance dialog, which also holds the motion pause)
// and feedback (already added by oryvia.js). The connection line is not shown here.
function footSettings(){
 const foot=document.querySelector('.sidebar-bottom');if(!foot)return;
 let b=foot.querySelector('#footSettings');
 if(!b){b=document.createElement('button');b.id='footSettings';b.type='button';b.className='oryvia-feedback-link';b.onclick=()=>window.OryviaSettings?.open?.();foot.prepend(b)}
 b.textContent=t('settings');
 const pin=document.getElementById('navigationPin');if(pin&&pin.parentElement!==foot)foot.append(pin);
}
function home(){
 const root=document.querySelector('.atelier-home');
 const cover=root?.querySelector('.ws-hero');
 if(coverScene){
  const host=cover||body;
  if(coverScene.parentElement!==host){host.prepend(coverScene);window.dispatchEvent(new Event('oryvia-presentation-changed'))}
 }
 if(!root)return;
 const hero=root.querySelector('.ws-hero');
 /* The formula trio under the question box was decoration (ui_quality_standard 4): removed. */
 root.querySelectorAll('[data-shell-flow]').forEach(n=>n.textContent=t(n.dataset.shellFlow));
 moveReplayToMenu();
 continueBlock(root,hero);
}
// "Replay introduction" leaves the task panel (no longer on home) and joins the ··· menu. The menu
// copy carries the same data-oryvia-action, so the existing delegated handler still runs it.
function moveReplayToMenu(){
 const replay=document.querySelector('.desktop-tools [data-oryvia-action="replay"]');
 const menu=document.getElementById('atelierOptionsPanel');
 if(!replay||!menu)return;
 let item=menu.querySelector('[data-shell-replay]');
 if(!item){item=replay.cloneNode(true);item.dataset.shellReplay='';item.className='button small';menu.append(item)}
 item.textContent=replay.textContent;
}
// The resume section opens recent analyses in the records page and is hidden when empty.
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const dateText=v=>{const d=new Date(v);return isNaN(d)?'':d.toLocaleString(window.OryviaI18n?.locale||'en',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})};
// A string from the table with its {0} and {1} filled in.
const fill=(key,...values)=>t(key).replace(/\{(\d)\}/g,(m,i)=>values[+i]??'');
// One continue row: name · trait · model (only those known), markers × samples, then date and status.
const continueRow=(r,locale)=>{
 const res=r.result||{};
 const names=(res.traits||[]).map(x=>x&&x.trait).filter(Boolean);
 const trait=names.length===1?names[0]:names.length>1?fill('traitsN',names.length):'';
 const model=typeof res.model==='string'&&res.model?res.model.toUpperCase():'';
 const title=[r.name||'GWAS',trait,model].filter(Boolean).map(esc).join(' · ');
 const sample=Number.isFinite(res.sample_n)&&Number.isFinite(res.variant_n)?fill('markersSamples',res.variant_n.toLocaleString(locale),res.sample_n.toLocaleString(locale)):'';
 return `<li><button type="button" data-continue="${esc(r.id)}"><span class="home-continue-main"><span class="home-continue-title">${title}</span>${sample?`<span class="home-continue-sub">${esc(sample)}</span>`:''}</span><span class="home-continue-meta">${esc(dateText(r.created_at))} · ${esc(stateText(r.status))}</span></button></li>`;
};
const stateText=s=>{const v=String(s||'').toLowerCase();if(/done|complete|succe|finish/.test(v))return t('stateDone');if(/run|queue|pend|progress|start/.test(v))return t('stateRunning');if(/fail|error|cancel/.test(v))return t('stateFailed');return String(s||'')};
let continueAt=0;
async function continueBlock(root,hero){
 if(!hero)return;
 let box=root.querySelector('#homeContinue');
 // A box the page has just rebuilt is empty, so it loads at once; an existing one refreshes every 30 s.
 const fresh=!box;
 if(fresh){
  box=document.createElement('section');box.id='homeContinue';box.className='home-continue';box.hidden=true;hero.after(box);
  box.addEventListener('click',e=>{if(e.target.closest('[data-continue]'))goto('history')});
 }
 if(!fresh&&Date.now()-continueAt<30000)return;
 continueAt=Date.now();
 try{
  const j=await fetch('/api/v1/runs').then(r=>r.ok?r.json():null);
  const runs=(j?.runs||[]).slice().sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||''))).slice(0,3);
  box.hidden=!runs.length;
  const locale=window.OryviaI18n?.locale||'en';
  box.innerHTML=runs.length?`<h2>${esc(t('continue'))}</h2><ul>${runs.map(r=>continueRow(r,locale)).join('')}</ul>`:'';
 }catch(e){box.hidden=true}
}
let previousName='',queued=false;
function refresh(){
 sidebarGroups();footSettings();locate();syncDrawerAccessibility();backdrop.setAttribute('aria-label',t('close'));closeDrawer.setAttribute('aria-label',t('close'));
 let study=document.querySelector('#workspaceStudy');if(!study){study=document.createElement('div');study.id='workspaceStudy';study.setAttribute('data-no-i18n','');top.querySelector('.breadcrumbs')?.after(study)}
 const inputName=String(S.name||'').trim(),hasInput=Boolean(S.dataset||S.preview||Object.values(S.files||{}).some(Boolean));
 // A saved result is not the current input. Selected files also do not imply
 // validation, so the unnamed state describes selection rather than readiness.
 // The top bar shows the input only when there is one: no permanent 'not loaded' note on every page.
 const label=inputName||(hasInput?t('unnamed'):'');if(label!==previousName){study.textContent=label;previousName=label}study.title=inputName?route('study')+': '+inputName:label;study.style.display=label?'':'none';
 const brand=sidebar.querySelector('.brand small');if(brand){brand.textContent=t('local');brand.dataset.noI18n=''}
 home();
}
function schedule(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;refresh()})}
const priorGoto=goto;goto=function(...args){
 if(args[0]==='data'&&!(window.OryviaAnalysisWorkspace?.state.active&&window.OryviaAnalysisWorkspace.state.entry==='native-direct'))window.OryviaAnalysisWorkspace?.adopt({kind:'native',model:'ORYVIA',stage:'inputs',entry:'native-direct'});
 const value=priorGoto.apply(this,args);setOpen(false,false);refresh();return value;
};
const priorRender=render;render=function(...args){const value=priorRender.apply(this,args);refresh();return value};
const priorNavigator=navigatorToggle;navigatorToggle=function(...args){if(args[0])setOpen(false,false);const value=priorNavigator.apply(this,args);sidebarGroups();return value};
document.addEventListener('input',event=>{if(event.target.matches('[data-project-name]'))schedule()});
window.addEventListener('oryvia-language-changed',schedule);
window.addEventListener('oryvia-home-arranged',home);
window.addEventListener('resize',()=>{if(window.innerWidth>1024)setOpen(false,false);syncDrawerAccessibility()},{passive:true});
window.OryviaWorkspaceShell={refresh,rail:[...railIds],translations:words,setOpen};
refresh();
})();
