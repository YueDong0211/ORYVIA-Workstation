/* Layout only. Move the original controls, keeping their listeners and values.
   No input normalisation, model selection or result calculations occur here. */
(()=>{'use strict';
if(window.OryviaWorkbenchAtelier)return;
const app=document.getElementById('app');if(!app)return;
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 optional:['补充数据（可选）','補充資料（選用）','Additional inputs (optional)','Données complémentaires (facultatif)','Datos adicionales (opcionales)','Datu gehigarriak (aukerakoak)','Dades addicionals (opcionals)'],
 count:['类输入','類輸入','input types','types de données','tipos de datos','datu mota','tipus de dades'],
 previous:['上一步','上一步','Previous step','Étape précédente','Paso anterior','Aurreko urratsa','Pas anterior'],
 next:['下一步','下一步','Next step','Étape suivante','Paso siguiente','Hurrengo urratsa','Pas següent'],
 settings:['分析设置','分析設定','Analysis settings','Paramètres de l’analyse','Configuración del análisis','Analisiaren ezarpenak','Configuració de l’anàlisi'],
 resultTitle:['候选与效应','候選與效應','Candidates and effects','Candidats et effets','Candidatos y efectos','Hautagaiak eta efektuak','Candidats i efectes'],
 resultIntro:['查看效应估计、后验区间与材料稳定性。','檢視效應估計、後驗區間及材料穩定性。','Inspect effect estimates, posterior intervals and sample stability.','Examiner les effets estimés, les intervalles a posteriori et la stabilité des échantillons.','Examinar efectos estimados, intervalos posteriores y estabilidad de las muestras.','Aztertu efektu-estimazinoak, posterior tarteak eta laginen egonkortasuna.','Examineu els efectes estimats, els intervals posteriors i l’estabilitat de les mostres.'],
 resultEmpty:['尚无分析结果','尚無分析結果','No analysis results yet','Aucun résultat d’analyse','Aún no hay resultados','Oraindino ez dago analisi-emaitzarik','Encara no hi ha resultats'],
 resultEmptyHelp:['运行分析，或打开已保存的结果。','執行分析，或開啟已儲存的結果。','Run an analysis or open saved results.','Lancer une analyse ou ouvrir des résultats enregistrés.','Ejecutar un análisis o abrir resultados guardados.','Exekutau analisi bat edo zabaldu gordetako emaitzak.','Executeu una anàlisi o obriu resultats desats.'],
 openRecords:['打开分析记录','開啟分析紀錄','Open saved analyses','Ouvrir les analyses enregistrées','Abrir análisis guardados','Zabaldu analisi-erregistroak','Obre les anàlisis desades'],
 atlasTitle:['交互图谱','互動圖譜','Interactive atlas','Atlas interactif','Atlas interactivo','Atlas interaktiboa','Atlas interactiu'],
 atlasIntro:['比较候选关系、效应分布与多性状响应。','比較候選關係、效應分佈及多性狀響應。','Compare candidate relationships, effect distributions and responses across traits.','Comparer les relations entre candidats, les distributions des effets et les réponses multicaractères.','Comparar relaciones entre candidatos, distribuciones de efectos y respuestas multirrasgo.','Alderatu hautagaien loturak, efektuen banaketea eta ezaugarri anitzeko erantzunak.','Compareu relacions entre candidats, distribucions d’efectes i respostes multicaràcter.'],
 atlasEmpty:['先载入分析结果','先載入分析結果','Load analysis results','Charger des résultats d’analyse','Cargar resultados de análisis','Kargau analisi-emaitzak','Carrega resultats d’anàlisi'],
 atlasEmptyHelp:['完成分析后，可查看关系网络、效应空间和响应矩阵。','完成分析後，可檢視關係網絡、效應空間及響應矩陣。','After analysis, explore relationship networks, effect spaces and response matrices.','Après l’analyse, explorer les réseaux de relations, les espaces d’effets et les matrices de réponses.','Tras el análisis, explorar redes de relaciones, espacios de efectos y matrices de respuesta.','Analisia amaitzean, lotura-sareak, efektuen espazioa eta erantzun-matrizeak ikusi ahal izango dozu.','Després de l’anàlisi, exploreu xarxes de relacions, espais d’efectes i matrius de resposta.'],
 beginAnalysis:['开始分析','開始分析','Start analysis','Commencer l’analyse','Iniciar análisis','Hasi analisia','Inicia l’anàlisi']
};
const t=k=>words[k][Math.max(0,locales.indexOf(window.OryviaI18n?.locale))];
let pending=false,activeStep='data',optionalOpen=false;
const steps=['data','traits','model','supplement','reference','review'];
function markActive(){app.querySelectorAll('[data-wf-jump]').forEach(b=>{const current=b.dataset.wfJump===activeStep;b.dataset.atelierCurrent=String(current);if(current)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')})}
function jump(step){
 // Both navigation layers own visibility: opening the accordion alone leaves
 // the original scientific form hidden by the analysis workspace.
 window.OryviaAnalysisWorkspace?.focusPanel(step);
 activeStep=step;
 app.querySelectorAll('[data-atelier-step]').forEach(d=>{const isCurrent=d.dataset.atelierStep===step;d.open=isCurrent;d.classList.toggle('atelier-active-step',isCurrent)});
 markActive();
}
function focusStep(step){
 jump(step);const target=app.querySelector('[data-atelier-step='+step+']');
 if(!target)return false;
 target.setAttribute('tabindex','-1');target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});target.focus({preventScroll:true});
 window.dispatchEvent(new CustomEvent('oryvia-workflow-settings-changed',{detail:{step,model:window.OryviaAdvancedWorkflow?.state?.model}}));
 return true;
}
function emptyResultCopy(){
 if(S.result||!['results','atlas'].includes(S.view))return;
 const content=app.querySelector(':scope > .analysis-workspace > .analysis-workspace-content')||app;
 const empty=content.querySelector(':scope>.empty'),head=content.querySelector(':scope>.page-head');if(!empty||!head)return;
 const atlas=S.view==='atlas';
 const texts=[[head.querySelector('h1'),t(atlas?'atlasTitle':'resultTitle')],[head.querySelector('p'),t(atlas?'atlasIntro':'resultIntro')],[empty.querySelector('h2'),t(atlas?'atlasEmpty':'resultEmpty')],[empty.querySelector('p'),t(atlas?'atlasEmptyHelp':'resultEmptyHelp')],[empty.querySelector('[data-action]'),t(atlas?'beginAnalysis':'openRecords')]];
 for(const[node,value]of texts)if(node){node.setAttribute('data-no-i18n','');if(node.textContent!==value)node.textContent=value}
}
function headerHelp(){
 const head=app.querySelector('.page-head,.bio-heading,section>header,.genome-workbench>header');if(!head)return;
 const h=head.querySelector('h1,h2');if(!h)return;
 const target=h.parentElement;
 let help=target.querySelector(':scope>.atelier-header-help');
 const intro=app.querySelector('.module-intro'),tutorial=head.querySelector('.tutorial-context');
 if(!intro&&!tutorial)return;
 if(!help){help=document.createElement('div');help.className='atelier-header-help';target.append(help)}
 if(tutorial&&tutorial.parentElement!==help)help.append(tutorial);
 if(intro&&intro.parentElement!==help)help.append(intro);
}
function nativeData(){
 if(!['data','run'].includes(S.view))return;
 const head=app.querySelector('.page-head');if(!head)return;
 if(app.firstElementChild!==head)app.prepend(head);
 const intro=app.querySelector('.ar-native-intro');
 if(intro&&!intro.closest('.atelier-route-details')){
  app.querySelectorAll('.atelier-route-details').forEach(details=>{if(!details.querySelector('.ar-native-intro'))details.remove()});
  const details=document.createElement('details');details.className='atelier-route-details';details.setAttribute('data-no-i18n','');
  const summary=document.createElement('summary');summary.textContent=intro.querySelector('h2')?.textContent||t('settings');details.append(summary,intro);
  (head.querySelector('.atelier-header-help')||head).append(details);
 }
 for(const summary of app.querySelectorAll('.atelier-route-details>summary')){const title=window.OryviaAnalysisRoutes?.t('own')||t('settings');if(summary.textContent!==title)summary.textContent=title}
 if(S.view!=='data')return;
 for(const summary of app.querySelectorAll('.atelier-additional-inputs>summary'))if(summary.textContent!==t('optional'))summary.textContent=t('optional');
 const domain=app.querySelector('.gw-domain'),shortcuts=app.querySelector('.intake-shortcuts');
 if(domain||shortcuts){let bar=app.querySelector('.atelier-data-tools');if(!bar){bar=document.createElement('div');bar.className='atelier-data-tools';head.after(bar)}if(domain&&domain.parentElement!==bar)bar.append(domain);if(shortcuts&&shortcuts.parentElement!==bar)bar.append(shortcuts)}
 const grid=app.querySelector('.upload-grid:not(.atelier-optional-grid)');if(!grid)return;
 const extras=[...grid.querySelectorAll(':scope>.upload-card:not(.required)')];
 if(extras.length){
  let details=app.querySelector('.atelier-additional-inputs');
  if(!details){details=document.createElement('details');details.className='atelier-additional-inputs';const sum=document.createElement('summary');sum.setAttribute('data-no-i18n','');sum.textContent=t('optional');details.append(sum);const contents=document.createElement('div');contents.className='upload-grid atelier-optional-grid';details.append(contents);grid.after(details);details.open=optionalOpen;details.addEventListener('toggle',()=>{optionalOpen=details.open})}
  extras.forEach(n=>details.lastElementChild.append(n));
 }
 // Give the two required matrices priority on first import. Move the existing
 // controls so keyboard order, native file pickers and handlers stay aligned.
 if(!S.dataset){
  const container=grid.parentElement,bar=app.querySelector('.atelier-data-tools');
  if(bar&&bar.nextElementSibling!==grid)grid.before(bar);
  const project=container.querySelector(':scope>.project-workspace');
  const steps=container.querySelector(':scope>.steps-inline');
  if(project&&grid.nextElementSibling!==project)grid.after(project);
  if(project&&steps&&project.nextElementSibling!==steps)project.after(steps);
 }
}
function workflow(){
 const scope=app.querySelector('.general-workflow');if(!scope)return;
 const nav=scope.querySelector('#wfSteps');if(!nav)return;
 const workspace=window.OryviaAnalysisWorkspace?.state;
 if(workspace?.active&&S.view==='workflow'){
  const panel=workspace.stage==='inputs'?'data':workspace.panel;
  if(steps.includes(panel))activeStep=panel;
 }
 for(const step of steps){
  const section=scope.querySelector('[data-wf-step='+step+']');if(!section)continue;
  let details=section.closest('[data-atelier-step]');
  if(!details){
   details=document.createElement('details');details.className='atelier-step atelier-workflow-step';details.dataset.atelierStep=step;details.open=step===activeStep;
   const summary=document.createElement('summary');summary.append(document.createElement('h2'));details.append(summary);
   const content=document.createElement('div');content.className='atelier-step-content';
   section.before(details);content.append(section);details.append(content);section.classList.add('atelier-inner-panel');
   const index=steps.indexOf(step),footer=document.createElement('div');footer.className='atelier-step-actions';footer.setAttribute('data-no-i18n','');
   for(const direction of[-1,1]){const next=steps[index+direction];if(!next)continue;const b=document.createElement('button');b.type='button';b.className='button'+(direction===1?' primary':'');b.dataset.atelierJump=next;b.textContent=direction===1?t('next')+' →':'← '+t('previous');footer.append(b)}
   if(footer.children.length)content.append(footer);
   details.addEventListener('toggle',()=>{if(details.open&&activeStep!==step)jump(step)});
  }
  const title=section.querySelector('h2'),summaryTitle=details.querySelector(':scope>summary h2');
  if(title&&summaryTitle){const number=steps.indexOf(step)+1,raw=title.textContent.trim(),text=String(number).padStart(2,'0')+' · '+raw.replace(/^0?\d+\s*[·.]\s*/, '');if(summaryTitle.textContent!==text)summaryTitle.textContent=text}
  if(workspace?.active&&S.view==='workflow')details.open=step===activeStep;
  details.classList.toggle('atelier-active-step',step===activeStep);
 }
 const first=scope.querySelector('[data-atelier-step=data]');if(first&&first.previousElementSibling!==nav)first.before(nav);
 const traits=scope.querySelector('[data-wf-step=traits]'),domain=scope.querySelector('.gw-domain'),study=scope.querySelector('#workflowStudy');
 const traitContent=traits?.closest('[data-atelier-step]')?.querySelector(':scope>.atelier-step-content');
 if(traitContent&&domain&&domain.parentElement!==traitContent)traitContent.prepend(domain);
 if(traitContent&&study&&study.parentElement!==traitContent)traits.after(study);
 const model=scope.querySelector('#workflowModel'),choices=model?.querySelector('.aw-models'),bayes=model?.querySelector('.ar-own-card');
 if(choices&&bayes&&choices.nextElementSibling!==bayes)choices.after(bayes);
 const chain=bayes?.querySelector('.ar-chain');
 if(chain&&!chain.closest('.atelier-method-details')){const d=document.createElement('details');d.className='atelier-method-details';d.setAttribute('data-no-i18n','');const sum=document.createElement('summary');sum.textContent=window.OryviaAnalysisRoutes?.t('layers')||t('settings');d.append(sum);chain.before(d);d.append(chain)}
 markActive();
}
function figureSourceSummary(){
 if(S.view!=='figures')return;
 const cards=app.querySelector('.figure-source-cards'),selected=cards?.querySelector('[aria-pressed=true]');
 if(!cards)return;
 let detail=cards.parentElement.querySelector('.atelier-figure-source-detail');
 if(!selected){detail?.remove();return}
 if(!detail){detail=document.createElement('div');detail.className='atelier-figure-source-detail';detail.setAttribute('data-no-i18n','');detail.append(document.createElement('p'),document.createElement('small'));cards.after(detail)}
 const description=selected.querySelector('small')?.textContent||'',source=selected.querySelector('em')?.textContent||'';
 if(detail.firstElementChild.textContent!==description)detail.firstElementChild.textContent=description;
 if(detail.lastElementChild.textContent!==source)detail.lastElementChild.textContent=source;
}
function enhance(){
 pending=false;if(typeof S==='undefined'||S.view==='home')return;
 // Put the actual title first before resolving the inline help placement.
 if(['data','run'].includes(S.view)){const head=app.querySelector('.page-head');if(head&&app.firstElementChild!==head)app.prepend(head)}
 emptyResultCopy();headerHelp();nativeData();workflow();figureSourceSummary();
 const advanced=window.OryviaAdvancedWorkflow;
 if(advanced&&!advanced.focusStep.atelierAware){const original=advanced.focusStep;advanced.focusStep=function(step){if(!focusStep(step))return original.call(this,step)};advanced.focusStep.atelierAware=true}
}
function schedule(){if(!pending){pending=true;requestAnimationFrame(enhance)}}
app.addEventListener('click',ev=>{
 const n=ev.target.closest('[data-wf-jump],[data-atelier-jump]');if(!n)return;
 const step=n.dataset.atelierJump||n.dataset.wfJump;
 // The old jump target is now inside the grouped panel. Scroll to its heading
 // so purpose controls above the original section remain in view as well.
 ev.preventDefault();ev.stopImmediatePropagation();
 focusStep(step);
},true);
app.addEventListener('invalid',ev=>{const step=ev.target.closest('[data-atelier-step]')?.dataset.atelierStep;if(step)jump(step)},true);
new MutationObserver(records=>{if(records.some(r=>r.type==='childList'))schedule()}).observe(app,{childList:true,subtree:true});
window.addEventListener('oryvia-language-changed',()=>queueMicrotask(schedule));
let scrollFrame=0;window.addEventListener('scroll',()=>{if(!scrollFrame&&S.view==='workflow')scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;markActive()})},{passive:true});
window.addEventListener('resize',()=>{if(S.view==='workflow')requestAnimationFrame(markActive)},{passive:true});
window.OryviaWorkbenchAtelier={enhance,jump,get activeStep(){return activeStep}};
schedule();
})();
