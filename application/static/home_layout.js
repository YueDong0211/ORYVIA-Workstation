/* Home presents entry routes and an explanation of the workflow; the complete
   tool catalogue remains in the navigator. No analysis objects are changed. */
(()=>{'use strict';
const locales=OryviaRoutes.locales;
const copy={
 entryHint:['按手中已有的数据选择入口。','依手中已有的資料選擇入口。','Choose the route that matches your data.','Choisissez une entrée adaptée à vos données.','Elija una entrada según sus datos.','Aukeratu zure datuei dagokien sarrera.','Tria una entrada segons les teves dades.'],
 start:['从数据开始','從資料開始','Start with your data','Partir de vos données','Empezar con sus datos','Hasi zure datuekin','Comença amb les teves dades'],
 newWindow:['在新窗口打开','在新視窗開啟','Opens in a new window','Ouvre une nouvelle fenêtre','Se abre en una ventana nueva','Leiho barri batean irekitzen da','S’obre en una finestra nova'],
 tools:['按任务进入工作区','依任務進入工作區','Workspaces by task','Espaces par tâche','Espacios por tarea','Lan-eremuak zereginaren arabera','Espais per tasca'],
 all:['全部工具','全部工具','All tools','Tous les outils','Todas las herramientas','Tresna guztiak','Totes les eines'],
 resources:['模板与示例','範本與範例','Templates and examples','Modèles et exemples','Plantillas y ejemplos','Txantiloiak eta adibideak','Plantilles i exemples'],
 resourceText:['载入示例熟悉操作，或下载模板准备数据。','載入範例熟悉操作，或下載範本準備資料。','Load an example or download a template to prepare your data.','Charger un exemple ou télécharger un modèle pour préparer vos données.','Cargue un ejemplo o descargue una plantilla para preparar sus datos.','Kargau adibide bat edo deskargau txantiloi bat zure datuak prestetako.','Carrega un exemple o descarrega una plantilla per preparar les dades.'],
 schematic:['方法示意','方法示意','Method schematic','Schéma de méthode','Esquema del método','Metodoaren eskema','Esquema del mètode']
};
Object.assign(copy,{
});
const t=k=>copy[k][Math.max(0,locales.indexOf(window.OryviaI18n?.locale))],
 cardName=(key,target)=>OryviaRoutes.has(target)?OryviaRoutes.name(target):t(key),
 cardText=(key,target)=>OryviaRoutes.has(target)?OryviaRoutes.description(target):t(key+'Text'),
 cardIcon=(symbol,target)=>OryviaRoutes.has(target)?OryviaRoutes.icon(target,'home-route-icon'):icon(symbol),e=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Object.assign(copy, {
 taskLink:['按任务查找','按任務尋找','Browse tasks','Parcourir les tâches','Ver tareas','Bilatu zereginen arabera','Cerca per tasca'],
 roster:['试验产量与播种名册','試驗產量與播種名冊','Trial yields and planting roster','Rendements et matériel prévu','Rendimientos y lista de siembra','Saiakuntzen etekinak eta ereite-zerrenda','Rendiments i llista de sembra'],
 rosterText:['用历年产量和基因型预测新试验的标记效应。','用歷年產量和基因型預測新試驗的標記效應。','Use historical yields and genotypes to predict marker effects in a new trial.','Prédire les effets des marqueurs avec les rendements historiques et les génotypes.','Prediga efectos en el nuevo ensayo con rendimientos históricos y genotipos.','Erabili aurreko etekinak eta genotipoak saiakuntza berriko markatzaileen efektuak aurresateko.','Prediu els efectes en un assaig nou amb rendiments històrics i genotips.'],
 transfer:['跨环境比较标记效应','跨環境比較標記效應','Compare marker effects across trials','Comparer les effets entre essais','Comparar efectos entre ensayos','Alderatu markatzaileen efektuak saiakuntzen artean','Compara efectes entre assaigs'],
 transferText:['用历史效应和标准误拟合模型，再与新试验重复验证对照。','用歷史效應和標準誤擬合模型，再與新試驗重複驗證對照。','Fit historical effects and standard errors, then check a new trial.','Ajuster les effets historiques et leurs erreurs types, puis vérifier sur un nouvel essai.','Ajuste efectos históricos y errores estándar y contraste un ensayo nuevo.','Doitu aurreko efektuak eta errore estandarrak, eta egiaztatu saiakuntza barri batean.','Ajusta els efectes històrics i errors estàndard i contrasta un assaig nou.'],
 optical:['用光谱估计叶绿素','用光譜估計葉綠素','Estimate leaf chlorophyll','Estimer la chlorophylle foliaire','Estimar la clorofila foliar','Estimatu hostoen klorofila','Estima la clorofil·la foliar'],
 opticalText:['校准反射光谱与叶绿素的关系，检验模型能否用于新样本。','校準反射光譜與葉綠素的關係，檢驗模型能否用於新樣本。','Calibrate reflectance against chlorophyll and test on new samples.','Calibrer la réflectance sur la chlorophylle et tester sur de nouveaux échantillons.','Calibre la reflectancia con la clorofila y pruebe muestras nuevas.','Kalibratu islapena klorofilarekiko eta probatu lagin barrietan.','Calibra la reflectància amb la clorofil·la i prova mostres noves.']
});
Object.assign(copy,{
 taskAll:['全部任务','全部任務','All tasks','Toutes les tâches','Todas las tareas','Zeregin guztiak','Totes les tasques'],
 taskGenetics:['遗传与进化','遺傳與演化','Genetics and evolution','Génétique et évolution','Genética y evolución','Genetika eta eboluzioa','Genètica i evolució'],
 taskPrediction:['表型与预测','表現型與預測','Traits and prediction','Caractères et prédiction','Rasgos y predicción','Ezaugarriak eta iragarpena','Caràcters i predicció'],
 taskReview:['验证与结果','驗證與結果','Validation and results','Validation et résultats','Validación y resultados','Baliozkotzea eta emaitzak','Validació i resultats'],
 modelReview:['新模型值得采用吗？','新模型值得採用嗎？','Should I adopt the new model?','Faut-il adopter le nouveau modèle ?','¿Conviene adoptar el nuevo modelo?','Eredu berria erabiltzea komeni da?','Convé adoptar el model nou?'],
 modelReviewText:['先在历史试验选定版本，再用独立试验比较误差。','先在歷史試驗選定版本，再用獨立試驗比較誤差。','Choose a version on historical trials and compare errors on independent trials.','Choisissez une version sur les essais passés et comparez les erreurs sur des essais indépendants.','Elija una versión con ensayos históricos y compare errores en ensayos independientes.','Aukeratu bertsioa aurreko saiakuntzetan eta alderatu erroreak saiakuntza independenteetan.','Trieu una versió amb assajos previs i compareu errors en assajos independents.']
});
const destinations=[
 ['transfer','/effect_transfer.html','exploration','taskGenetics taskPrediction'],
 ['reference','reference-library','atlas','taskGenetics'],
 ['optical','/leaf_physiology.html','results','taskPrediction'],
 ['extensions','research-extensions','exploration','taskPrediction'],
 ['modelReview','method:recursive_model_review','methods','taskReview taskPrediction'],
 ['figures','figures','results','taskReview'],
 ['library','method-library','methods','taskReview taskGenetics']
];
const taskGroups=['taskAll','taskGenetics','taskPrediction','taskReview'];
let currentTaskGroup='taskAll';

function applyTaskGroup(grid){
 grid.querySelectorAll('[data-task-group]').forEach(btn=>{
  btn.setAttribute('aria-pressed', String(btn.dataset.taskGroup===currentTaskGroup));
 });
 grid.querySelectorAll('[data-task-categories]').forEach(row=>{
  row.hidden=currentTaskGroup!=='taskAll' && !row.dataset.taskCategories.split(' ').includes(currentTaskGroup);
 });
}
function drawTasks(grid){
 grid.classList.add('at-task-index','at-task-browser');
 const buttons=taskGroups.map(key=>'<button type="button" data-task-group="'+key+'" aria-controls="home-task-results">'+e(t(key))+'</button>').join('');
 const items=destinations.map(([key,target,symbol,categories])=>{
  const inner='<span class="at-task-icon" aria-hidden="true">'+cardIcon(symbol,target)+'</span><span class="at-task-copy"><strong>'+e(cardName(key,target))+'</strong><small>'+e(cardText(key,target))+'</small></span><span class="at-task-arrow" aria-hidden="true">'+(target.startsWith('/')?'↗':'→')+'</span>';
  return '<div data-task-categories="'+categories+'">'+actionMarkup(target,'at-task-row',inner)+'</div>';
 }).join('');
 grid.innerHTML='<div class="home-task-groups" role="group" aria-label="'+e(t('taskLink'))+'">'+buttons+'</div><div id="home-task-results" class="home-task-results">'+items+'</div>';
 applyTaskGroup(grid);
}
function actionMarkup(target, classes, inner, anchor=''){
 if(target.startsWith('method:'))return '<button type="button" class="'+classes+'" data-home-method="'+target.slice(7)+'">'+inner+'</button>';
 if(target.startsWith('/')){
  const locale=locales.includes(window.OryviaI18n?.locale)?window.OryviaI18n.locale:'zh-Hans';
  // Keep an in-memory analysis and its unsaved inputs in the workstation tab.
  return '<a class="'+classes+'" href="'+target+'?lang='+locale+anchor+'" target="_blank" rel="noopener" aria-description="'+e(t('newWindow'))+'" title="'+e(t('newWindow'))+'">'+inner+'</a>';
 }
 return '<button type="button" class="'+classes+'" data-view="'+target+'">'+inner+'</button>';
}
// Disclosure state is presentation-only and survives a route/locale repaint.
const disclosureState={workflow:false,resources:false};
function captureDisclosureState(){document.querySelectorAll('.atelier-home .home-disclosure[data-home-disclosure]').forEach(node=>{disclosureState[node.dataset.homeDisclosure]=node.open})}
function enterMotion(target){if(!target||matchMedia('(prefers-reduced-motion: reduce)').matches)return;target.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,easing:'cubic-bezier(.16,.75,.22,1)'});const cells=target.querySelectorAll('.entry-matrix>span');cells.forEach((cell,i)=>cell.animate([{opacity:.25},{opacity:1}],{duration:320,delay:Math.floor(i/4)*45,fill:'backwards'}));}
function entryPanel(){
 const routes=document.querySelector('.atelier-home .ws-route-card');if(!routes)return;
 routes.classList.add('route-workbench');
  const actions='';/* The templates link repeated the resources section below it (ui_quality_standard 4): removed. */
 const entries=[
  ['data','data','TSV · CSV · XLSX','data'],
  ['population','population','VCF · TSV · CSV · XLSX','atlas'],
  ['gwas','gwas','TSV · CSV · PLINK','results'],
  ['/effect_transfer.html','roster','TSV','exploration','#genomicBaseline']
 ];
 const routesHtml=entries.map(([view,key,format,symbol,anchor])=>{
  const text='<span class="home-entry-icon">'+cardIcon(symbol,view)+'</span><span class="home-entry-route-copy"><strong>'+e(cardName(key,view))+'</strong><span>'+e(cardText(key,view))+'</span><small>'+e(format)+'</small></span><span class="home-entry-route-arrow" aria-hidden="true">→</span>';
  return actionMarkup(view,'home-entry-route',text,anchor);
 }).join('');
 const jump='<a href="#appDock" class="home-entry-jump">'+e(t('taskLink'))+'<span aria-hidden="true">↓</span></a>';
 routes.innerHTML='<header class="home-entry-heading"><div><h2>'+e(t('start'))+'</h2><p>'+e(t('entryHint'))+'</p></div>'+jump+'</header><div class="home-entry-routes">'+routesHtml+'</div>'+actions;
}


// Keep workspace navigation in the same view and move keyboard focus with the jump.
document.addEventListener('click',event=>{
 const link=event.target.closest?.('.home-templates-link, .home-entry-jump');
 if(!link || event.button!==0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)return;
 const root=link.closest('.atelier-home');
 const templates=link.classList.contains('home-templates-link');
 const target=root?.querySelector(templates?'#story2 > details > summary':'#appDock .desktop-head h2');
 if(!target)return;
 event.preventDefault();
 if(templates){
  target.parentElement.open=true;
  disclosureState.resources=true;
 }else{
  target.tabIndex=-1;
 }
 target.focus({preventScroll:true});
 (templates?target:root.querySelector('#appDock')).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
});

function diagram(step){
 if(step===1)return '<svg viewBox="0 0 520 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><rect x="10" y="27" width="130" height="90" rx="8"/><path d="M155 72h50m-9-7 9 7-9 7"/><rect x="220" y="27" width="280" height="90" rx="8"/><path d="M250 98C290 98 292 45 325 45S360 98 400 98" opacity=".4"/><path d="M260 98C300 98 310 55 340 55S365 98 405 98"/></g><g fill="currentColor" text-anchor="middle" font-family="Georgia,serif" font-size="24"><text x="75" y="80">β̂, SE</text><text x="433" y="79" font-size="19">p(β|D)</text></g></svg>';
 if(step===2)return '<svg viewBox="0 0 520 150" aria-hidden="true"><path d="M260 12v125" stroke="currentColor" opacity=".25" stroke-dasharray="3 5"/><g stroke="currentColor" stroke-width="2"><path d="M325 30h130M295 63h115M225 96h140M180 129h160"/></g><g fill="currentColor"><circle cx="388" cy="30" r="5"/><circle cx="350" cy="63" r="5"/><circle cx="292" cy="96" r="5"/><circle cx="250" cy="129" r="5"/></g><g fill="currentColor" font-family="Georgia,serif" font-size="18"><text x="24" y="37">β₁</text><text x="24" y="70">β₂</text><text x="24" y="103">β₃</text><text x="24" y="136">β₄</text></g></svg>';
 return '<svg viewBox="0 0 520 150" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.3"><rect x="15" y="20" width="140" height="110" rx="8"/><rect x="190" y="20" width="140" height="110" rx="8"/><rect x="365" y="20" width="140" height="110" rx="8"/><path d="M35 52h100M35 69h100M35 86h100M35 103h100M68 52v51M101 52v51M213 103V55m0 48h95m-85-20 24-25 27 17 25-35M390 45h84m-84 19h84m-84 19h59m-59 19h71"/></g></svg>';
}
function detail(){const panel=document.querySelector('.atelier-home #wsStepPanel');if(!panel||panel.dataset.atelierDetail)return;panel.dataset.atelierDetail='true';const active=document.querySelector('[data-home-step][aria-selected=true]'),step=Number(active?.dataset.homeStep||0);panel.querySelector('.ws-result-pills')?.remove();const visual=step===0?panel.querySelector('.ws-matrix-diagram'):null;
 const picture=document.createElement('div');picture.className='at-method-visual';if(visual)picture.append(visual);else picture.innerHTML=diagram(step);picture.insertAdjacentHTML('beforeend','<small>'+e(t('schematic'))+'</small>');panel.append(picture);
}
function studyLink(root){const archive=root?.querySelector('.ws-desktop .oryvia-archive');if(!archive)return;archive.classList.add('at-study-link');archive.setAttribute('data-no-i18n','');const html='<a href="#study" data-view="study"><strong>'+e(OryviaRoutes.name('study'))+'</strong><span>'+e(OryviaRoutes.description('study'))+'</span><b aria-hidden="true">→</b></a>';if(archive.innerHTML!==html)archive.innerHTML=html}
function toolSummary(root){
 const host=root?.querySelector('.ws-hero-copy,.chapter-copy');if(!host)return;
 const languages=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'],i=Math.max(0,languages.indexOf(window.OryviaI18n?.locale));
 const labels=[['导入与对齐','关联与后验','候选与作图'],['匯入與對齊','關聯與後驗','候選與作圖'],['Import and align','Association and posteriors','Candidates and figures'],['Importer et aligner','Association et effets postérieurs','Candidats et figures'],['Importar y alinear','Asociación y efectos posteriores','Candidatos y figuras'],['Inportau eta lerrokatu','Lotura eta posteriorrak','Hautagaiak eta irudiak'],['Importa i alinea','Associació i efectes posteriors','Candidats i figures']];
 let note=host.querySelector('.home-capabilities');if(!note){note=document.createElement('div');note.className='home-capabilities';note.dataset.noI18n='';host.append(note)}
 note.innerHTML=labels[i].map(label=>'<span>'+e(label)+'</span>').join('');
}
function foldSection(root,key){
 const section=root.querySelector(key==='workflow'?'.ws-workflow':'.ws-resources');if(!section)return;
 let disclosure=section.querySelector(':scope > .home-disclosure');
 if(!disclosure){
  disclosure=document.createElement('details');disclosure.className='home-disclosure';disclosure.dataset.homeDisclosure=key;
  disclosure.open=disclosureState[key];
  const summary=document.createElement('summary');summary.className='home-disclosure-summary';
  const copy=document.createElement('span');copy.className='home-disclosure-copy';copy.append(document.createElement('strong'),document.createElement('span'));
  const marker=document.createElement('span');marker.className='home-disclosure-marker';marker.setAttribute('aria-hidden','true');marker.textContent='+';
  summary.append(copy,marker);disclosure.append(summary);
  // Native toggle is queued after the click. Preserve the requested state
  // synchronously if a language/route repaint happens before that task runs.
  summary.addEventListener('click',()=>{disclosureState[key]=!disclosure.open});
  const content=document.createElement('div');content.className='home-disclosure-content';
  while(section.firstChild)content.append(section.firstChild);
  disclosure.append(content);section.append(disclosure);section.classList.add('home-disclosure-section');
  disclosure.addEventListener('toggle',()=>{if(disclosure.isConnected)disclosureState[key]=disclosure.open});
 }
 const header=disclosure.querySelector('.ws-section-head'),title=header?.querySelector('h2'),intro=header?.querySelector('p'),summary=disclosure.querySelector(':scope > summary');
 if(title)summary.querySelector('strong').textContent=title.textContent;
 if(intro)summary.querySelector('.home-disclosure-copy > span').textContent=intro.textContent;
 if(header)header.hidden=true;
}
function arrange(){if(S.view!=='home')return;const root=document.querySelector('.oryvia-home');if(!root)return;toolSummary(root);if(root.dataset.atelierLayout){studyLink(root);return}root.dataset.atelierLayout='true';root.dataset.homeCompact='true';root.classList.add('atelier-home','home-compact-entry');
 const hero=root.querySelector('.ws-hero'),routes=hero?.querySelector('.ws-route-card');
 if(routes){entryPanel();hero.after(routes)}
  const legacyActions=hero?.querySelector('.chapter-actions:not(:has([data-start-gwas]))');
  legacyActions?.remove();
 root.querySelector('.editorial-extension-cards')?.remove();
 const resources=root.querySelector('.ws-resources .ws-section-head');if(resources){resources.querySelector('h2').textContent=t('resources');resources.querySelector('p').textContent=t('resourceText');}
 const dock=root.querySelector('.ws-desktop');if(dock){
  dock.querySelector('.desktop-head h2').textContent=t('tools');dock.querySelector('.desktop-head p')?.remove();
  const utilities=dock.querySelector('.desktop-tools');if(utilities){const replay=utilities.querySelector('[data-oryvia-action="replay"]');utilities.replaceChildren();const all=document.createElement('button');all.type='button';all.className='button';all.dataset.atAllTools='';all.textContent=t('all');utilities.append(all);if(replay){replay.classList.add('home-replay');utilities.append(replay)}}
  const grid=dock.querySelector('.oryvia-app-grid');if(grid)drawTasks(grid);
  studyLink(root);
  if(routes)routes.after(dock);
 }
 foldSection(root,'workflow');foldSection(root,'resources');
 window.dispatchEvent(new Event('oryvia-home-arranged'));
 detail();window.OryviaChapters?.refresh?.();
}
const prior=homeView;homeView=function(){captureDisclosureState();const result=prior.apply(this,arguments);arrange();return result};
new MutationObserver(()=>{if(S.view==='home')arrange()}).observe(document.querySelector('#app'),{childList:true});
document.addEventListener('click',event=>{
 const btn=event.target.closest?.('[data-task-group]');
 if(btn){currentTaskGroup=btn.dataset.taskGroup;applyTaskGroup(btn.closest('.at-task-browser'))}
 const route=event.target.closest?.('[data-home-method]');
 if(route)window.OryviaMethodLibrary.openMethod(route.dataset.homeMethod);
});
document.addEventListener('click',ev=>{if(ev.target.closest('[data-at-all-tools]'))navigatorToggle(true);if(ev.target.closest('[data-home-step]')){detail();enterMotion(document.querySelector('#wsStepPanel'))}});
document.addEventListener('keydown',ev=>{if(ev.target.closest('[data-home-step]'))queueMicrotask(detail)});
window.addEventListener('oryvia-language-changed',captureDisclosureState,true);
window.addEventListener('oryvia-language-changed',()=>{if(S.view==='home'){const root=document.querySelector('.oryvia-home');studyLink(root);toolSummary(root);entryPanel();const grid=root?.querySelector('.at-task-browser');if(grid)drawTasks(grid)}});
window.OryviaHomeLayout={arrange,detail,t,entryPanel,disclosureState};arrange();
})();
