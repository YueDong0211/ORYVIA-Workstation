'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const f=(v,d=3)=>OryviaNumbers.format(v,{fixed:d,trim:false,digits:d+1});
const sci=v=>OryviaNumbers.scientific(v,2);
const FILES=[
 {id:'phenotype',title:'表型矩阵',required:true,desc:'每行一个材料，每列一个定量性状或实验条件。第一列为 sample_id。',example:'phenotype.tsv',symbol:'Y'},
 {id:'haplotype',title:'基因型 / Hap / Pattern 矩阵',required:true,desc:'每行一个材料，每列一个已编码的基因型、Hap或Pattern。支持0/1携带、0/1/2剂量，或按位点导入Hap类别。',example:'haplotype.tsv',symbol:'H'},
 {id:'groups',title:'材料亚群',desc:'两列：sample_id、group。用于比较亚群背景、响应均值与组内波动。',example:'groups.tsv',symbol:'G'},
 {id:'covariates',title:'协变量',desc:'样本编号及批次、已计算PC等协变量。数值列或明确类别均可导入。',example:'covariates.tsv',symbol:'C'},
 {id:'kinship',title:'亲缘关系矩阵',desc:'行、列均为材料ID的方阵。导入后检查顺序、对称性与半正定性。',example:'kinship.tsv',symbol:'K'},
 {id:'annotation',title:'Hap 与 OG 注释',desc:'hap_id、og_id，以及可选gene_id、reference_label。连接统计候选与生物学注释。',example:'annotation.tsv',symbol:'A'}];
const MODULES=[
 {id:'association',title:'遗传关联与后验效应',desc:'估计已编码遗传特征与表型的调整关联，获得后验效应、可信区间和候选排序。效应按输入编码定义。',req:'表型 + 已编码基因型 / Hap / Pattern',icon:'β',fixed:true},
 {id:'stability',title:'找出稳健候选',desc:'逐一删除材料，检查效应幅度与方向变化；结合后验风险、效应下界形成综合支持层。',req:'核心矩阵',icon:'◎'},
 {id:'subgroup',title:'比较亚群背景',desc:'比较不同材料亚群的平均响应、组内波动、均值差异与双中心化偏离。',req:'材料亚群',key:'has_groups',icon:'∿'},
 {id:'og',title:'按直系同源群查看单倍型效应',desc:'比较同一注释群中各携带模式的表型效应。OG 编号来自输入的映射表；共享携带模式按同一个估计解读。',req:'Hap–OG 注释',key:'has_annotation',icon:'⋈'},
 {id:'coverage',title:'探索多表型响应',desc:'展示同一携带模式在多个表型或条件下的响应，汇总有利方向与相反方向的支持。',req:'至少2个表型',multi:true,icon:'⋮'},
 {id:'response',title:'解析低维响应结构',desc:'从效应矩阵提取主要响应维度，查看模式得分、条件载荷与解释能量。',req:'至少2个表型',multi:true,icon:'Σ'}];
const views=Object.fromEntries(['home','data','questions','run','results','atlas','methods','history'].map(id=>[id,globalThis.OryviaRoutes?.name(id,'zh-Hans')||id]));
const S={view:'home',bayesBackendPreference:'auto',files:{},dataset:null,preview:null,selected:new Set(['association','stability']),options:{hap_encoding:'binary',phenotype_orientation:'samples_rows',haplotype_orientation:'samples_rows'},directions:{},deltas:{},name:'',token:null,bootstrap:null,result:null,normalized:[],job:null,filter:'',trait:'',status:'all',page:1,sort:'mean',atlas:'network',moduleTable:'',busy:false};
/* Replay-only scientific settings belong to the restored input, never to a page. */
(()=>{'use strict';
 const keys=['credible_mass','eb_grid_size','eb_max_iter','eb_tol','eb_mixture_prior','eb_null_weight','eb_se_adjustment','prior_sd_grid','min_group_n','response_scale','subgroup_shrinkage_fractions','subgroup_signal_scale','support_probability','traits_commensurate','trait_domain','capabilities','mandatory_steps'];
 const owned=new WeakMap();
 function prepare(config){
  if(!config||typeof config!=='object'||Array.isArray(config))throw Error('Saved analysis configuration must be an object.');
  const result={};for(const key of keys)if(Object.hasOwn(config,key))result[key]=structuredClone(config[key]);
  return result;
 }
 function bind(state,config,runId){
  if(typeof state.dataset!=='string'||!state.dataset||typeof runId!=='string'||!/^[A-Za-z0-9_]+$/.test(runId))throw Error('Saved configuration has no matching input owner.');
  const unavailable=MODULES.filter(m=>state.selected?.has(m.id)&&!readyModule(m)).map(m=>m.id);
  owned.set(state,{dataset:state.dataset,preview:state.preview,runId,unavailable,config:prepare(config)});
 }
 function configuration(state){const row=owned.get(state);return row&&row.dataset===state.dataset?structuredClone(row.config):{}}
 function snapshot(state){const row=owned.get(state);return row&&row.dataset===state.dataset?structuredClone({dataset:row.dataset,runId:row.runId,unavailable:row.unavailable,config:row.config}):null}
 function canContinueModules(state,missing){const row=owned.get(state);return !!row&&row.dataset===state.dataset&&row.preview===state.preview&&missing.every(m=>row.unavailable.includes(m.id))}
 function incompleteInputNotice(){const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];return ['原记录中缺少输入的附加模块保留选择，本次只计算具备所需输入的部分。','原記錄中缺少輸入的附加模組保留選擇，本次僅計算具備所需輸入的部分。','Optional modules lacking inputs in the saved run remain selected; only supported parts will be computed.','Les modules optionnels sans entrées dans l’analyse enregistrée restent sélectionnés ; seules les parties disposant des entrées seront calculées.','Los módulos opcionales sin entradas en el análisis guardado siguen seleccionados; solo se calcularán las partes con entradas disponibles.','Gordetako analisian sarrerarik ez zuten aukerako moduluak hautatuta geratzen dira; beharrezko sarrerak dituzten zatiak soilik kalkulatuko dira.','Els mòduls opcionals sense entrades en l’anàlisi desada continuen seleccionats; només es calcularan les parts amb les entrades necessàries.'][Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'zh-Hans'))]}
 function rebindEditedInput(state,previousDataset){const row=owned.get(state);if(row&&row.dataset===previousDataset&&state.dataset)owned.set(state,{...row,dataset:state.dataset,preview:state.preview})}
 window.OryviaNativeReplay={prepare,bind,configuration,snapshot,rebindEditedInput,canContinueModules,incompleteInputNotice};
})();
function submittedStabilityScope(){
 if(window.OryviaRobustness?.nativeScope)return window.OryviaRobustness.nativeScope();
 const value=$('#stabilityTop')?.value??S.stabilityTop??100;
 if(typeof value==='string'&&/^[+-]?\d+$/.test(value)&&Number.isSafeInteger(Number(value)))return Number(value);
 return value;
}
/* Favourable direction is a research declaration, never inferred from numbers. */
S.directionReviewRequired=true;S.directionReviewConfirmed=false;
(()=>{'use strict';
 const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const words={
  confirm:['我已核对每个表型的有利方向和效应阈值（δ=0仅判断方向）。','已核對每個表現型的有利方向及效應閾值（δ=0僅判斷方向）。','I checked each phenotype’s favourable direction and effect threshold (δ=0 assesses direction).','J’ai vérifié le sens favorable et le seuil de chaque caractère (δ=0 évalue le sens).','He comprobado la dirección favorable y el umbral de cada carácter (δ=0 evalúa la dirección).','Ezaugarri bakotxaren aldeko norabidea eta atalasea egiaztatu dodaz (δ=0 norabiderako).','He comprovat la direcció favorable i el llindar de cada caràcter (δ=0 avalua la direcció).'],
  required:['请先核对并确认表型方向与效应阈值。','請先核對並確認表現型方向與效應閾值。','Review and confirm phenotype directions and effect thresholds first.','Vérifiez et confirmez le sens et le seuil des caractères.','Revise y confirme las direcciones y los umbrales.','Egiaztatu eta baieztatu ezaugarrien norabideak eta atalaseak.','Reviseu i confirmeu les direccions i els llindars.'],
  invalid:['每个表型需选择有利方向，并填写非负有限阈值；0为有效选择。','每個表現型需選擇有利方向及非負有限閾值；0為有效選擇。','Each phenotype needs a direction and a finite nonnegative threshold; zero is valid.','Chaque caractère requiert un sens et un seuil fini positif ou nul.','Cada carácter requiere una dirección y un umbral finito no negativo; cero es válido.','Ezaugarri bakoitzak norabidea eta atalase finitu ez-negatiboa behar dau; zero baliozkoa da.','Cada caràcter requereix una direcció i un llindar finit no negatiu; zero és vàlid.']};
 const t=key=>words[key][Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'zh-Hans'))];
 const deltaDrafts=new Map(),deltaOwner=()=>JSON.stringify([S.dataset,S.options?.hap_encoding,S.preview?.trait_names||[]]);
 const deltaValue=trait=>Object.hasOwn(S.deltas,trait)?S.deltas[trait]:0;
 const deltaKey=trait=>JSON.stringify([deltaOwner(),trait]);
 function deltaText(trait){const value=deltaValue(trait),saved=deltaDrafts.get(deltaKey(trait));return saved&&Object.is(saved.value,value)?saved.raw:typeof value==='number'&&Number.isFinite(value)?String(value):''}
 function editDelta(el){const trait=el.dataset.delta;if(!S.preview?.trait_names?.includes(trait)||el.dataset.deltaOwner&&el.dataset.deltaOwner!==deltaOwner())return;const raw=el.value,value=OryviaNumbers.parseInput(raw);deltaDrafts.set(deltaKey(trait),{raw,value});S.deltas[trait]=value;reset()}
 const values=()=> (S.preview?.trait_names||[]).map(trait=>({trait,direction:S.directions[trait]||'lower',delta:deltaValue(trait)}));
 const valid=()=>!!S.dataset&&values().length>0&&values().every(v=>['higher','lower'].includes(v.direction)&&typeof v.delta==='number'&&Number.isFinite(v.delta)&&v.delta>=0);
 const key=()=>JSON.stringify([S.dataset,values()]);
 const isConfirmed=()=>valid()&&S.directionReviewConfirmed===true&&S.directionReviewKey===key();
 function sync(){
  const button=$('[data-action="start"]');if(!button)return;
  const pending=S.busy||['queued','running'].includes(S.job?.status);
  const needsReview=!isConfirmed();
  button.disabled=needsReview||button.dataset.arRuntimeDisabled==='true'||pending;
  button.setAttribute('aria-disabled',String(button.disabled));
  const hint=$('#nativeStartHint');if(!hint)return;
  hint.hidden=!needsReview||pending||button.dataset.arRuntimeDisabled==='true';
  hint.textContent=hint.hidden?'':t(valid()?'required':'invalid');
  if(!hint.hidden)button.setAttribute('aria-describedby',hint.id);
  else button.removeAttribute('aria-describedby');
 }
 function reset(){S.directionReviewRequired=true;S.directionReviewConfirmed=false;S.directionReviewKey=null;const box=$('#nativeDirectionReview');if(box)box.checked=false;sync()}
 function confirm(checked){reset();if(!checked)return false;if(!valid()){toast(t('invalid'));return false}S.directionReviewConfirmed=true;S.directionReviewKey=key();const box=$('#nativeDirectionReview');if(box)box.checked=true;sync();return true}
 function requireValid(){if(isConfirmed())return true;reset();toast(t(valid()?'required':'invalid'));$('#nativeDirectionReview')?.focus();return false}
 const markup=()=>`<label class="helper" style="display:flex;gap:10px;align-items:flex-start;margin-top:16px"><input id="nativeDirectionReview" type="checkbox" ${isConfirmed()?'checked':''}><span data-native-direction-confirm data-no-i18n>${esc(t('confirm'))}</span></label>`;
 window.addEventListener('oryvia-language-changed',()=>{
  const label=$('[data-native-direction-confirm]');
  if(label)label.textContent=t('confirm');
  sync();
 });
 const receipt=()=>({confirmed:isConfirmed(),scope:'phenotype_directions_and_thresholds',source_dataset_id:S.dataset,traits:values()});
 window.OryviaDirectionReview={reset,confirm,isConfirmed,requireValid,markup,receipt,sync,t,deltaText,editDelta,deltaOwner};
})();
/* Shared project identity: all entry routes read and update the existing S.name. */
(()=>{'use strict';
 const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const words={
  name:['项目名称','專案名稱','Project name','Nom du projet','Nombre del proyecto','Proiektuaren izena','Nom del projecte'],
  placeholder:['为这项研究命名','為這項研究命名','Name this study','Nommez cette étude','Nombre este estudio','Emon izena ikerketa honi','Poseu nom a aquest estudi'],
  nameHelp:['名称将写入本次分析记录和结果；原文件名保持不变。','名稱將寫入本次分析紀錄與結果；原檔名維持不變。','The name is saved with each analysis and its results. Original filenames are retained.','Le nom accompagne chaque analyse et ses résultats. Les noms des fichiers sont conservés.','El nombre se guarda con cada análisis y sus resultados. Se conservan los nombres de archivo.','Izena analisi eta emaitzekin gordeten da. Jatorrizko fitxategi-izenak mantentzen dira.','El nom es desa amb cada anàlisi i els seus resultats. Es conserven els noms dels fitxers.'],
  emptyTitle:['从你的数据开始','從你的資料開始','Start with your data','Commencez avec vos données','Empiece con sus datos','Hasi zure datuekin','Comenceu amb les vostres dades'],
  emptyHelp:['上传表型和基因型，核对样本与格式，再选择分析。项目名称可在运行前填写。','上傳表現型與基因型，核對樣本及格式，再選擇分析。專案名稱可於執行前填寫。','Upload phenotypes and genotypes, review samples and formats, then choose an analysis. You can name the project before running it.','Importez phénotypes et génotypes, vérifiez les échantillons et les formats, puis choisissez une analyse. Nommez le projet avant de la lancer.','Suba fenotipos y genotipos, revise muestras y formatos y elija un análisis. Puede nombrar el proyecto antes de ejecutarlo.','Igo fenotipoak eta genotipoak, berrikusi laginak eta formatuak, eta aukeratu analisia. Izena exekutau aurretik ipini daiteke.','Pugeu fenotips i genotips, reviseu mostres i formats i trieu una anàlisi. Podeu anomenar el projecte abans d’executar-lo.'],
  unnamed:['尚未命名','尚未命名','Not named yet','Sans nom','Sin nombre','Oraindino izen barik','Encara sense nom'],
  nameRequired:['请填写项目名称（1–120 个字符），再开始分析。','請填寫專案名稱（1–120 個字元），再開始分析。','Enter a project name (1–120 characters) before running the analysis.','Indiquez un nom de projet (1–120 caractères) avant de lancer l’analyse.','Introduzca un nombre de proyecto (1–120 caracteres) antes de ejecutar el análisis.','Idatzi proiektuaren izena (1–120 karaktere) analisia exekutau aurretik.','Introduïu un nom de projecte (1–120 caràcters) abans d’executar l’anàlisi.'],
  replaceDemo:['载入合成示例将替换当前流程中已选择的输入和项目名称。继续吗？已保存的分析记录会保留。','載入合成示例將取代目前流程已選輸入及專案名稱。是否繼續？已儲存分析紀錄將保留。','Loading the synthetic example replaces the selected inputs and project name in this workflow. Continue? Saved analyses are retained.','L’exemple synthétique remplace les données sélectionnées et le nom du projet de ce parcours. Continuer ? Les analyses enregistrées sont conservées.','El ejemplo sintético sustituye las entradas seleccionadas y el nombre del proyecto de este flujo. ¿Continuar? Se conservan los análisis guardados.','Adibide sintetikoak prozesu honetako sarrerak eta proiektuaren izena ordeztuko ditu. Jarraitu? Gordetako analisiak mantenduko dira.','L’exemple sintètic substitueix les entrades seleccionades i el nom del projecte d’aquest flux. Voleu continuar? Es conserven les anàlisis desades.'],
  demoUnavailable:['合成示例未能载入，请重试。','合成示例無法載入，請重試。','The synthetic example could not be loaded. Try again.','L’exemple synthétique n’a pas pu être chargé. Réessayez.','No se pudo cargar el ejemplo sintético. Inténtelo de nuevo.','Ezin izan da adibide sintetikoa kargau. Saiatu barriro.','No s’ha pogut carregar l’exemple sintètic. Torneu-ho a provar.'],
  demoName:['合成示例研究','合成示例研究','Synthetic example study','Étude synthétique','Estudio sintético','Ikerketa sintetikoa','Estudi sintètic'],
  locked:['请等待当前分析完成后更换输入。','請等待目前分析完成後更換輸入。','Wait for the current analysis before changing its inputs.','Attendez la fin de l’analyse avant de modifier les entrées.','Espere a que termine el análisis antes de cambiar entradas.','Itxaron analisia amaitu arte, sarrerak aldatu aurretik.','Espereu que acabi l’anàlisi abans de canviar entrades.']
 };
 const t=key=>words[key]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||key;
 const name=()=>String(S.name??'').trim();
 const locked=()=>!!S.busy||!!S.job&&['queued','running'].includes(S.job.status)||!!window.OryviaWorkflow?.state.busy||!!window.OryviaWorkflow?.hasPendingJob?.();
 function markup(id,empty=false){return `<section class="project-workspace" data-no-i18n>${empty?`<div class="project-empty"><h2>${t('emptyTitle')}</h2><p>${t('emptyHelp')}</p></div>`:''}<div class="project-name-field"><label for="${esc(id)}">${t('name')}<input id="${esc(id)}" data-project-name type="text" maxlength="120" autocomplete="off" value="${esc(S.name)}" placeholder="${esc(t('placeholder'))}" aria-describedby="${esc(id)}Help ${esc(id)}Error" ${locked()?'disabled':''}></label><p id="${esc(id)}Help">${t('nameHelp')}</p><p id="${esc(id)}Error" data-project-error role="alert" hidden></p></div></section>`}
 function summary(value){const current=value===undefined,label=current?name():value;return `<p class="project-assignment" data-no-i18n>${t('name')} · <strong ${current?'data-project-current':''}>${esc(label||t('unnamed'))}</strong></p>`}
 function bind(){document.querySelectorAll('[data-project-name]').forEach(input=>{const sync=()=>{if(locked())return;S.name=input.value;input.removeAttribute('aria-invalid');document.querySelectorAll('[data-project-error]').forEach(n=>{n.hidden=true;n.textContent=''});document.querySelectorAll('[data-project-current]').forEach(n=>n.textContent=name()||t('unnamed'));document.querySelectorAll('[data-project-name]').forEach(n=>{if(n!==input)n.value=S.name})};input.addEventListener('input',sync);input.addEventListener('change',sync)})}
 function requireName(){if(name().length&&name().length<=120&&!/[\u0000-\u001f\u007f]/.test(name())){S.name=name();return true}const input=document.querySelector('[data-project-name]');if(S.view==='workflow')window.OryviaAdvancedWorkflow?.focusStep?.('data');input?.setAttribute('aria-invalid','true');document.querySelectorAll('[data-project-error]').forEach(n=>{n.hidden=false;n.textContent=t('nameRequired')});input?.focus();input?.scrollIntoView?.({block:'center'});toast(t('nameRequired'));return false}
 function confirmDemo(hasInputs){return !hasInputs||typeof window.confirm==='function'&&window.confirm(t('replaceDemo'))}
 function refreshLanguage(){
  document.querySelectorAll('.project-workspace').forEach(section=>{
   const title=section.querySelector('.project-empty h2'),intro=section.querySelector('.project-empty p');if(title)title.textContent=t('emptyTitle');if(intro)intro.textContent=t('emptyHelp');
   const input=section.querySelector('[data-project-name]');if(input){input.placeholder=t('placeholder');const label=input.closest('label');if(label?.firstChild?.nodeType===3)label.firstChild.nodeValue=t('name');const help=document.getElementById(input.id+'Help');if(help)help.textContent=t('nameHelp')}
   section.querySelectorAll('[data-project-error]').forEach(error=>{if(!error.hidden)error.textContent=t('nameRequired')});
  });
  document.querySelectorAll('.project-assignment').forEach(summary=>{if(summary.firstChild?.nodeType===3)summary.firstChild.nodeValue=t('name')+' · ';const current=summary.querySelector('[data-project-current]');if(current&&!name())current.textContent=t('unnamed')});
 }
 window.OryviaProject={markup,summary,bind,requireName,confirmDemo,locked,name,t,translations:words,refreshLanguage};
 window.addEventListener('oryvia-language-changed',refreshLanguage);
})();
/* End shared project identity. */
let pollTimer=null,searchTimer=null,nativeImportSequence=0;
const toast=txt=>{const e=$('#toast');e.textContent=txt;e.classList.add('visible');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('visible'),4000)};
function badge(text,kind=''){return `<span class="badge ${kind}">${esc(text)}</span>`}
function btn(label,action,cls=''){return `<button class="button ${cls}" data-action="${action}">${label}</button>`}
function pageHead(label,title,desc,actions=''){return `<div class="page-head"><div>${label?`<span class="eyebrow">${label}</span>`:''}<h1>${title}</h1><p>${desc}</p></div><div class="row">${actions}</div></div>`}
function metric(label,val,note='',emphasis=false){return `<div class="metric ${emphasis?'emphasis':''}"><small>${label}</small><strong>${val}</strong><span>${note}</span></div>`}
function opt(v,label,selected,literal=false){return `<option ${literal?'data-no-i18n ':''}value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(label)}</option>`}
// A restarted service issues a new token: fetch it once and repeat the request before reporting the restart.
const RESTARTED={'zh-Hans':'工作站已重新启动，请刷新页面。','zh-Hant':'工作站已重新啟動，請重新整理頁面。',en:'The workstation has restarted. Reload the page.',fr:'La station de travail a redémarré. Rechargez la page.',es:'La estación de trabajo se ha reiniciado. Vuelva a cargar la página.','eu-BI':'Lan-estazioa berrabiarazi da. Kargatu berriro orria.',ca:'L’estació de treball s’ha reiniciat. Torneu a carregar la pàgina.'};
async function api(path,data,renewed=false){
  let reply;
  try {
    reply=await fetch(path,{method:data?'POST':'GET',
      headers:data?{'Content-Type':'application/json','X-Workstation-Token':S.token}:{},
      body:data?JSON.stringify(data):undefined});
  } catch(error) {
    throw Object.assign(Error('Could not reach the local analysis service.',{cause:error}),{code:'network_error'});
  }
  let body, decodingError;
  try{body=await reply.json()}
  catch(error){decodingError=error}
  const issue=body?.error&&typeof body.error==='object'?body.error:body;
  const expired=reply.status===403&&data&&(decodingError||issue?.code==='token_expired'||
    /^(Reload the workstation|Reload the workstation and try again)\.$/.test(body?.error));
  if(expired){
    if(!renewed){
      let boot;
      try{boot=await (await fetch('/api/bootstrap',{cache:'no-store'})).json()}catch{}
      if(boot?.token){
        S.token=boot.token;
        return api(path,data,true);
      }
    }
    throw Object.assign(Error(RESTARTED[window.OryviaI18n?.locale]||RESTARTED.en),{code:'token_expired'});
  }
  if(decodingError){
    throw Object.assign(Error('The local service did not return data in the expected format.',{cause:decodingError}),
      {code:'service_unavailable',status:reply.status});
  }
  if(reply.ok)return body;
  const localized=issue?.translations?.[window.OryviaI18n?.locale];
  const message=localized||issue?.message||(typeof body?.error==='string'&&body.error)||reply.statusText||'The request failed.';
  throw Object.assign(Error(message),{code:issue?.code||body?.code,
    diagnostic:issue?.diagnostic||body?.diagnostic||issue?.details,details:issue?.details,
    hint:issue?.hint,params:issue?.params,status:reply.status});
}
function goto(view){S.view=view;document.querySelector('#app').dataset.page=view;$('#viewTitle').textContent=views[view];$$('#navigation button').forEach(b=>{b.classList.toggle('active',b.dataset.view===view);b.setAttribute('aria-current',b.dataset.view===view?'page':'false')});render();window.scrollTo({top:0,behavior:'instant'})}
function render(){StudioVisuals.clear();window.Studio3D?.dispose();$('#moduleCount').textContent=S.selected.size;$('#dataCount').textContent=Object.keys(S.files).length||'';({home:homeView,data:dataView,questions:questionsView,run:runView,results:resultsView,atlas:atlasView,methods:methodsView,history:historyView}[S.view])();if(S.view==='data'&&S.preview){const panel=$('.panel-head', $('.panel:last-of-type'));panel?.insertAdjacentHTML('beforeend',btn('编辑矩阵与联动重算','editor','small'));}}
function openDialog(title,html,kicker='',literalTitle=false){
  const dialog=$('#dialog'), opener=document.activeElement;
  StudioVisuals.clear();
  $('#dialogTitle').toggleAttribute('data-no-i18n',literalTitle);
  $('#dialogTitle').textContent=title;
  $('#dialogKicker').textContent=kicker;
  $('#dialogBody').innerHTML=html;
  if(dialog.open)return;
  dialog.addEventListener('close',()=>{
    if(['home','atlas','run','questions'].includes(S.view))render();
    const restored=opener?.isConnected?opener:(opener?.id?document.getElementById(opener.id):null);
    if(restored instanceof HTMLElement)restored.focus({preventScroll:true});
  },{once:true});
  dialog.showModal();
}
function download(text,name,mime='text/plain;charset=utf-8'){const blob=text instanceof Blob?text:new Blob([text],{type:mime}),url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),15000)}
function exportCSV(rows,name){if(!rows?.length){toast('当前没有可导出的记录');return}const cols=[...new Set(rows.flatMap(r=>Object.keys(r)))],cell=v=>{if(v===null||v===undefined)v='';else if(typeof v==='object')v=JSON.stringify(v);if(typeof v==='string'&&/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+String(v).replace(/"/g,'""')+'"'};download('\ufeff'+[cols.map(cell).join(','),...rows.map(r=>cols.map(k=>cell(r[k])).join(','))].join('\r\n'),name+'.csv','text/csv;charset=utf-8')}
function empty(title,desc,action='data',label='导入矩阵'){return `<div class="empty"><h2>${title}</h2><p>${desc}</p>${btn(label,action,'primary')}${btn('先用示例体验','demo')}</div>`}
function homeView(){const p=S.preview;$('#app').innerHTML=`<div class="hero"><div class="hero-copy"><span class="eyebrow">HAPLOTYPE × PHENOTYPE</span><h1>从单倍型，<br>走向可验证的效应。<br><em>Evidence in motion.</em></h1><p>以表型与单倍型矩阵为起点，围绕生物学问题组织分析。让调整效应、后验不确定性与稳定性，共同进入你的候选清单。</p><div class="row">${btn(p?'继续我的研究 →':'开始一项研究 →','data','primary')}${btn('运行示例数据','demo','ghost')}</div></div><div class="hero-art"><canvas id="heroCanvas" aria-label="单倍型与表型矩阵的动态示意"></canvas><span class="hero-pill">MATRIX → EFFECT → DISCOVERY</span><div class="art-label"><span>矩阵关系示意</span><span>LOCAL COMPUTATION</span></div></div></div>
 <div class="intro-strip"><div><span class="step-number">01</span><div><h3>放入你的矩阵</h3><p>CSV、TSV、Excel · 自动对齐与格式检查</p></div></div><div><span class="step-number">02</span><div><h3>选择你关心的问题</h3><p>关联、稳定性、亚群背景与单倍型效应比较</p></div></div><div><span class="step-number">03</span><div><h3>探索效应与证据</h3><p>候选排名、交互图谱与完整结果包</p></div></div></div>
 ${p?`<div class="metrics">${metric('当前材料',p.n,'按样本ID对齐',true)}${metric('单倍型列',p.haps,'相同模式在分析中合并')}${metric('表型 / 条件',p.traits,'每个表型保留自己的单位')}${metric('已选研究模块',S.selected.size,'围绕生物学问题')}</div>`:''}
 <div class="section-head"><div><h2>你的研究，从这里展开</h2><p>把数据准备、科学问题和结果解读放在同一个工作空间。</p></div><span class="eyebrow">BUILT AROUND QUESTIONS</span></div><div class="feature-grid"><article class="feature-card"><span class="icon">▦</span><h3>矩阵准备，也是一部分</h3><p>下载模板，粘贴数据，或把长表转换成宽矩阵。核对后可导出标准输入。</p>${btn('打开数据工作台 →','data','small')}<span class="number">01</span></article><article class="feature-card"><span class="icon">◇</span><h3>按生物学问题选模块</h3><p>围绕效应、材料稳健性和背景分化选择任务，由工作站组织计算顺序。</p>${btn('配置研究问题 →','questions','small')}<span class="number">02</span></article><article class="feature-card"><span class="icon">⌘</span><h3>让效应可以被看见</h3><p>从候选清单进入关系图、效应区间与后验分布，在图中继续追问。</p>${btn('查看结果空间 →','results','small')}<span class="number">03</span></article></div>
 <div class="section-head"><h2>查看示例与方法</h2><a href="/#study" target="_blank" rel="noopener">打开示例 ↗</a></div><div class="panel"><div class="panel-body row between"><div><h3>合成示例与方法记录</h3><p class="helper">查看示例数据、效应解释与分析方法。</p></div><span class="badge">示例与说明</span></div></div>`;StudioVisuals.mount($('#heroCanvas'),'hero')}
function dataView(){const p=S.preview;$('#app').innerHTML=pageHead('DATA WORKBENCH','数据导入与核对','核心输入是共享材料编号的两张矩阵。附加信息决定哪些生物学模块可以继续展开。',btn('下载全部模板','templates')+btn('载入完整示例','demo','primary'))+
 `${OryviaProject.markup('dataProjectName',!Object.keys(S.files).length)}<div class="steps-inline"><b>导入文件</b><span>→</span><span>检查编码与对齐</span><span>→</span><span>生成标准输入</span><span>→</span><span>选择研究模块</span></div><div class="upload-grid">${FILES.map(d=>{const file=S.files[d.id];return `<section class="upload-card ${d.required?'required':''}" data-drop="${d.id}"><h3><span id="matrix-name-${d.id}">${d.title}</span>${badge(d.required?'核心输入':'可选',d.required?'':'gray')}</h3><p>${d.desc}</p><div class="file-select"><div><strong${file?' data-no-i18n':''}>${file?esc(file.filename):'拖入文件，或点击选择'}</strong><small>${file?'已载入 · 等待统一检查':'支持 .tsv / .csv / .xlsx'}</small></div><button class="button small" id="matrix-choose-${d.id}" aria-labelledby="matrix-choose-${d.id} matrix-name-${d.id}" data-file="${d.id}">${file?'更换':'选择文件'}</button><input hidden class="file-input" type="file" data-input="${d.id}" accept=".tsv,.csv,.txt,.xlsx"></div><div class="row"><button class="button link" id="matrix-paste-${d.id}" aria-labelledby="matrix-paste-${d.id} matrix-name-${d.id}" data-paste="${d.id}">粘贴文本</button><div class="row" style="margin:0"><a class="button link" href="/api/template/${d.example}">模板 ↓</a>${file?`<button class="button link" data-remove="${d.id}">移除</button>`:''}</div></div></section>`}).join('')}</div>
 <section class="panel" style="margin-top:24px"><div class="panel-head"><div><h2>编码与表格方向</h2><p>方向可以转换；样本编号用于对齐，不依赖上传时的行顺序。</p></div>${btn('长表转换器','converter','small')}</div><div class="panel-body"><div class="field-grid"><label>基因型取值含义<select data-option="hap_encoding">${opt('binary','携带状态（0=未携带，1=携带）',S.options.hap_encoding)}${opt('dosage','二倍体等位基因剂量（0–2）',S.options.hap_encoding)}${opt('categorical','类别标签（A/T/C/G、AA/AG、Hap 等）',S.options.hap_encoding)}</select></label><label>缺失值标记<input id="missingTokens" value="${esc(nativeMissingText())}" aria-label="缺失值标记"></label><label>表型矩阵方向<select data-option="phenotype_orientation">${opt('samples_rows','行是材料，列是表型',S.options.phenotype_orientation)}${opt('samples_columns','行是表型，列是材料',S.options.phenotype_orientation)}</select></label><label>遗传特征矩阵方向<select data-option="haplotype_orientation">${opt('samples_rows','行是材料，列是遗传特征',S.options.haplotype_orientation)}${opt('samples_columns','行是遗传特征，列是材料',S.options.haplotype_orientation)}</select></label></div><div class="hint" data-genotype-meaning>类别按原标签逐类与其余已观测类别比较；数字 0–4 也可作为类别，不能当作拷贝数。缺失留空或填 NA，0 不代表缺失。非二倍体剂量请使用群体关联页的倍性设置与分块 GLM。</div><div class="hint">表型以定量或评分型数据进入高斯效应模型。每个表型的有利方向和效应阈值，在开始分析前分别设置。</div><div id="importError"></div><div class="row">${btn(S.busy?'正在检查…':'检查数据并生成标准格式','validate','primary')}${p?btn('导出标准矩阵','standard'):''}</div></div></section>
 ${p?`<div class="metrics">${metric('共同材料',p.n,'完成ID对齐',true)}${metric('表型列',p.traits)}${metric('遗传特征列',p.haps)}${metric('补充信息',[p.has_groups,p.has_covariates,p.has_kinship,p.has_annotation].filter(Boolean).length,'亚群 / 协变量 / 亲缘 / 注释')}</div><section class="panel"><div class="panel-head"><h2>标准化后预览</h2>${btn('选择生物学问题 →','questions','primary small')}</div><div class="panel-body"><h3 style="margin-bottom:12px">表型矩阵</h3>${previewTable(p.phenotype_preview)}<h3 style="margin:22px 0 12px">基因型 / Hap / Pattern 矩阵</h3>${previewTable(p.haplotype_preview)}<details style="margin-top:20px"><summary>对齐、缺失与编码处理记录</summary><pre>${esc(JSON.stringify(p.input_report,null,2))}</pre></details></div></section>`:''}`;setupDrops();OryviaProject.bind()}
function previewTable(p){return `<div class="table-wrap preview"><table><thead><tr>${p.columns.map(c=>`<th data-no-i18n>${esc(c)}</th>`).join('')}</tr></thead><tbody>${p.rows.map(r=>`<tr>${r.map(v=>`<td>${v===null?'·':esc(typeof v==='number'?f(v,3):v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function readyModule(m){return !m.key&&!m.multi||!!S.preview&&(m.key?S.preview[m.key]:S.preview.traits>=2)}
function questionsView(){$('#app').innerHTML=pageHead('BIOLOGICAL QUESTIONS','分析模块与所需数据','每个模块对应一类结果清单和图谱。工作站按数据依赖组织计算，你只需选择研究目标。',btn('回到数据','data'))+`<div class="question-grid">${MODULES.filter(m=>m.id!=='stability').map(m=>{const ready=readyModule(m);return `<label class="question-card ${S.selected.has(m.id)?'selected':''}"><div class="top"><span class="q-symbol">${m.icon}</span><input type="checkbox" data-module="${m.id}" ${S.selected.has(m.id)?'checked':''} ${m.fixed?'disabled':''} aria-label="${m.title}"></div><h3>${m.title}</h3><p>${m.desc}</p><div class="foot"><span>${m.req}</span>${badge(m.fixed?'核心模块':ready?'数据可用':'需补充数据',ready?'':'amber')}</div></label>`}).join('')}</div><div class="sticky-bar"><div><strong>已选择 ${S.selected.size} 个研究模块</strong><small>${S.preview?'数据已完成检查，可继续设置方向与运行':'先导入两张核心矩阵，运行前会检查模块所需数据'}</small></div>${btn('配置并开始分析 →','run')}</div><div class="section-head"><h2>模块如何相互连接</h2><span class="helper">关联效应作为公共基础，解释模块读取同一份结果。</span></div><div class="run-flow"><canvas id="moduleFlow"></canvas><div class="overlay"><h3>同一套输入，可追溯的分析路径</h3><p>输入模式去重 → 调整关联 → 后验效应 → 稳定性与生物学解释</p></div></div>`;StudioVisuals.mount($('#moduleFlow'),'flow');window.OryviaRobustness?.mountNative('questions')}
function resolvedNativeBackend(){const preference=S.bayesBackendPreference||'auto';return preference==='single_trait_eb'?'single_trait_eb':S.preview?.traits>=2?'mashr':'single_trait_eb'}
function nativeBackendMarkup(){if(!['auto','single_trait_eb','mashr'].includes(S.bayesBackendPreference)||S.bayesBackendPreference==='mashr'&&!(S.preview?.traits>=2))S.bayesBackendPreference='auto';const tr=(key,fallback)=>window.OryviaRobustness?.t(key)||fallback,backend=resolvedNativeBackend();return `<div class="rb-native-backend" data-no-i18n><label>${esc(tr('backendTitle','后验模型'))}<select id="nativeBayesBackend" ${window.OryviaProject?.locked?.()?'disabled':''}>${[['auto',tr('backendAuto','自动选择')],['single_trait_eb',tr('backendEB','逐性状经验贝叶斯 · EB')],['mashr',tr('backendMash','多性状共享结构 · mashr')]].map(([value,label])=>`<option value="${value}" ${S.bayesBackendPreference===value?'selected':''} ${value==='mashr'&&!(S.preview?.traits>=2)?'disabled':''}>${esc(label)}</option>`).join('')}</select></label><p class="helper">${esc(tr(backend==='mashr'?'backendMashHelp':'backendEBHelp',backend==='mashr'?'联合学习多个表型的共享效应结构，需要 R 与 mashr。':'各表型分别学习经验先验，估计后验效应与方向风险。'))}</p>${S.bayesBackendPreference==='auto'?`<p class="helper">${esc(tr('backendAutomaticHelp','自动模式：一个表型采用 EB，两个或以上表型采用 mashr。'))}</p>`:''}${window.OryviaMashDesignUI?.markup(S,backend)||''}</div>`}
function runView(){if(!S.preview){$('#app').innerHTML=pageHead('','创建分析','先检查表型与已编码的遗传特征矩阵，再按数据设置分析。')+empty('先连接你的两张核心矩阵','如果想先了解完整流程，可以载入固定种子的合成示例。');return}const p=S.preview,missing=MODULES.filter(m=>S.selected.has(m.id)&&!readyModule(m));$('#app').innerHTML=pageHead('','效应方向与运行设置','每个表型独立定义有利方向和原始单位。关联模型、后验不确定性与材料稳定性将一起输出。')+
 `<div class="run-flow"><canvas id="runCanvas"></canvas><div class="overlay"><h3 data-no-i18n>${esc(S.name)}</h3><p>${p.n} 份材料 · ${p.haps} 个遗传特征列 · ${p.traits} 个表型 · ${S.selected.size} 个模块</p></div></div><div id="jobStatus">${jobMarkup()}</div><div class="split"><section class="panel"><div class="panel-head"><div><h2>表型方向与效应阈值</h2><p>有利方向统一显示为正值，保留原始效应单位。</p></div></div><div class="panel-body"><div class="direction-row helper"><span>表型</span><span id="nativeDirectionLabel">有利方向</span><span id="nativeDeltaLabel">最低幅度 δ</span></div>${p.trait_names.map((t,i)=>`<div class="direction-row"><strong id="nativeTraitName${i}" data-no-i18n>${esc(t)}</strong><select data-direction="${esc(t)}" aria-labelledby="nativeTraitName${i} nativeDirectionLabel">${opt('lower','数值降低有利',S.directions[t]||'lower')}${opt('higher','数值升高有利',S.directions[t]||'lower')}</select><input type="number" min="0" step="any" data-delta="${esc(t)}" data-delta-owner="${esc(window.OryviaDirectionReview.deltaOwner())}" value="${esc(window.OryviaDirectionReview.deltaText(t))}" aria-labelledby="nativeTraitName${i} nativeDeltaLabel"></div>`).join('')}<p class="helper" style="margin-top:17px">δ=0回答效应方向；δ&gt;0回答效应是否超过你定义的实际幅度。不同单位的表型分别排名。</p>${window.OryviaDirectionReview.markup()}</div></section><section class="panel"><div class="panel-head"><h2>本次运行</h2></div><div class="panel-body"><div class="field-grid" style="grid-template-columns:1fr">${OryviaProject.markup('projectName')}${nativeBackendMarkup()}<p class="helper" data-native-effect-unit>${S.options.hap_encoding==='dosage'?'效应单位：输入剂量每增加1单位的表型变化。':'效应单位：每个已编码列中，携带1相对非携带0的表型差异。'}</p><label>每个已观察基因型组的最少材料数<input id="minCarriers" type="number" min="1" step="1" required value="${esc(S.minCarriers??3)}"></label></div><div class="hint">${p.has_kinship?'已提供亲缘矩阵：采用高斯混合模型调整。':'使用协变量调整的关联模型；提供亲缘矩阵可加入材料相关性。'} 具体计算版本会写入运行记录。</div>${missing.length?`<div class="error" role="alert">待补数据：${missing.map(m=>m.title+'（'+m.req+'）').join('；')}。<small>补充对应矩阵，或在生物学问题页取消该模块。</small></div>`:''}<div id="runError"></div><p id="nativeStartHint" class="helper" role="status" data-no-i18n hidden></p><div class="row" style="margin-top:18px">${btn(S.job&&['running','queued'].includes(S.job.status)?'分析进行中':'运行分析 →','start','primary')}${btn('调整模块','questions')}</div></div></section></div>`;if($('#stabilityTop'))$('#stabilityTop').value=S.stabilityTop??'100';OryviaProject.bind();StudioVisuals.mount($('#runCanvas'),'flow');window.OryviaRobustness?.mountNative('run');window.OryviaDirectionReview.sync();window.OryviaNativePipeline?.mountNative('run');window.OryviaCoreContext?.mount('run')}
function jobMarkup(){if(!S.job)return '';const j=S.job;if(j.status==='failed'&&window.OryviaInputDiagnostic)return window.OryviaInputDiagnostic.card(j.error||j,{stage:'analysis',message:j.message});return `<section class="run-status notice${j.status==='complete'?(j.analysis_status==='partial'?' notice--caution':' notice--success'):j.status==='failed'?' notice--error':''}"${j.status==='failed'?' role="alert"':''}><div class="row between"><h3>${j.status==='complete'?(j.analysis_status==='partial'?(window.OryviaNativePipeline?.statusLabel('partial')||'部分完成'):'计算完成'):j.status==='failed'?'本次运行需要处理':'分析正在进行'} ${['running','queued'].includes(j.status)?'<span class="spinner"></span>':''}</h3><span class="percent">${Math.round(j.progress||0)}<small>%</small></span></div><p role="status">${esc(j.message)}</p><div class="progress-track"><div style="width:${j.progress||0}%"></div></div>${j.status==='complete'?`<div class="row" style="margin-top:20px">${btn('查看候选与效应 →','results','primary')}<a class="button" href="/api/download/${j.id}">下载完整结果包 ↓</a></div>`:''}</section>`}
const matrixUploads=new Map();
async function readFile(file,kind){
 if(file.size>65*1024*1024)throw Error('单个文件请控制在65MB以内');
 const files=S.files,previous=files[kind],selectedView=S.view;
 const upload=window.OryviaUploads.upload(file);
 matrixUploads.set(kind,upload);
 toast('正在上传…');
 try{
  const {name,upload_id}=await upload;
  if(matrixUploads.get(kind)!==upload||S.files!==files||files[kind]!==previous)return;
  files[kind]={filename:name,upload_id};S.dataset=null;S.preview=null;
  if(S.view===selectedView){render();toast('已载入 '+name)}
 }finally{if(matrixUploads.get(kind)===upload)matrixUploads.delete(kind)}
}
function setupDrops(){$$('[data-drop]').forEach(el=>{el.ondragover=e=>{e.preventDefault();el.classList.add('dragover')};el.ondragleave=()=>el.classList.remove('dragover');el.ondrop=e=>{e.preventDefault();el.classList.remove('dragover');if(e.dataTransfer.files[0])readFile(e.dataTransfer.files[0],el.dataset.drop).catch(e=>toast(e.message))}})}
function pasteDialog(kind){openDialog('粘贴'+FILES.find(f=>f.id===kind).title,`<p class="helper" id="pasteHint">从Excel复制时保留第一行列名和第一列材料编号，可直接粘贴。</p><textarea id="pasteText" rows="9" aria-labelledby="dialogTitle" aria-describedby="pasteHint" spellcheck="false" autofocus placeholder="sample_id&#9;trait_1&#9;trait_2&#10;S01&#9;1.5&#9;2.1"></textarea><div class="matrix-paste-actions"><button class="button primary" data-save-paste="${kind}">使用这份数据</button></div>`,'')}
function converterDialog(){openDialog('长表转换为矩阵',`<p class="helper">选择样本、特征和数值列。默认保留独立材料，不自动合并重复测量。</p><textarea id="longText" rows="8" aria-labelledby="dialogTitle" spellcheck="false">sample_id\ttrait\tvalue\nS01\ttrait_1\t1.2\nS01\ttrait_2\t2.3\nS02\ttrait_1\t1.5\nS02\ttrait_2\t2.1</textarea><div class="field-grid"><label>样本列<input id="longSample" value="sample_id"></label><label>特征列<input id="longFeature" value="trait"></label><label>数值列<input id="longValue" value="value"></label><label>重复记录处理<select id="longAgg"><option value="error">报告重复并停止</option><option value="mean">按均值汇总重复测量</option></select></label></div><div class="row" style="margin:17px 0">${btn('转换并预览','convert','primary')}</div><div id="convertResult"></div>`,'')}
// Match io_tables.DEFAULT_MISSING. The importer always treats an empty cell
// as missing, independently of the editable nonempty marker list.
const defaultNativeMissingTokens=['NA','N/A','NaN','nan','NULL','null','.'];
function nativeMissingText(){return (S.options.missing_tokens??defaultNativeMissingTokens).join(',')}
function setNativeMissingTokens(field){
 if(field.id!=='missingTokens')return;
 const tokens=field.value.split(',').map(token=>token.trim()).filter(Boolean);
 if(JSON.stringify(tokens)===JSON.stringify(S.options.missing_tokens??defaultNativeMissingTokens))return;
 S.options.missing_tokens=tokens;
 S.dataset=null;S.preview=null;window.OryviaDirectionReview.reset();
 $('#app [data-action="standard"]')?.remove();
 $('#app .metrics')?.remove();
 $('#app .table-wrap.preview')?.closest('section.panel')?.remove();
}
function explainMissingFile(role){
 const messages={
  phenotype:['请先选择表型矩阵。','請先選擇表現型矩陣。','Select the phenotype matrix first.','Sélectionnez la matrice des phénotypes.','Seleccione la matriz de fenotipos.','Hautatu fenotipoen matrizea.','Seleccioneu la matriu de fenotips.'],
  haplotype:['还需选择基因型或单倍型矩阵。','還需選擇基因型或單倍型矩陣。','Select the genotype or haplotype matrix.','Sélectionnez la matrice des génotypes ou des haplotypes.','Seleccione la matriz de genotipos o haplotipos.','Hautatu genotipoen edo haplotipoen matrizea.','Seleccioneu la matriu de genotips o haplotips.']
 };
 const i=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'].indexOf(window.OryviaI18n?.locale);
 const message=messages[role][Math.max(0,i)];
 toast(message);
 const card=$('[data-drop="'+role+'"]'),button=card?.querySelector('[data-file]');if(!button)return;
 let note=card.querySelector('[data-missing-file]');
 if(!note){note=document.createElement('p');note.id='missing-native-'+role;note.setAttribute('data-missing-file','');note.setAttribute('data-no-i18n','');note.setAttribute('role','alert');card.querySelector('.file-select')?.before(note)}
 note.textContent=message;button.setAttribute('aria-describedby',note.id);button.focus();
}
async function validateData(){
 if(matrixUploads.size){toast('正在上传…');return}
 if(Object.values(S.files).some(file=>file?.server_managed)){
  if(S.dataset&&S.preview){goto('questions');return}
  toast('文件或编码已更改，请在标准输入页重新准备这组数据。');goto('population');return;
 }
 if(!S.files.phenotype||!S.files.haplotype){explainMissingFile(S.files.phenotype?'haplotype':'phenotype');return}
 const ticket=++nativeImportSequence,selectedView=S.view,selectedName=S.name,selectedDataset=S.dataset;
 const workspace=window.OryviaAnalysisWorkspace;
 const opening=workspace?.state;
 const initial=opening?.active && opening.kind==='native' && opening.stage==='inputs' &&
  !opening.owner?.dataset_id && !opening.owner?.run_id && selectedView==='data' && !selectedDataset
  ? {owner:opening.owner,epoch:opening.epoch,navigation:opening.navigationEpoch} : null;
 const members=Object.entries(S.files),optionKey=JSON.stringify(S.options),missingInput=$('#missingTokens'),missingValue=missingInput?.value;
 const tokens=(missingValue??nativeMissingText()).split(',').map(x=>x.trim()).filter(Boolean);
 const files=structuredClone(S.files),options={...structuredClone(S.options),missing_tokens:tokens};
 const current=()=>ticket===nativeImportSequence&&!matrixUploads.size&&S.name===selectedName&&S.dataset===selectedDataset&&optionKey===JSON.stringify(S.options)&&members.length===Object.keys(S.files).length&&members.every(([key,value])=>S.files[key]===value)&&(!missingInput?.isConnected||missingInput.value===missingValue);
 S.busy=true;
 try{
  toast('正在核对样本、编码与矩阵…');const d=await api('/api/import',{files,options});if(!current())return;
  S.dataset=d.dataset_id;S.preview=d.preview;window.OryviaDirectionReview.reset();S.preview.trait_names.forEach(t=>{S.directions[t]??='lower';S.deltas[t]??=0});S.busy=false;
  if(initial&&S.view===selectedView&&opening.active&&opening.epoch===initial.epoch&&
     opening.owner===initial.owner&&opening.navigationEpoch===initial.navigation){
   workspace.adopt({kind:'native',model:opening.model,stage:'inputs',entry:opening.entry});
  }
  if(S.view===selectedView){render();toast('矩阵已对齐，标准格式可以导出')}
 }catch(error){
  if(!current())return;
   if(S.view===selectedView){
    const out=$('#importError');
    if(out){
     out.innerHTML=window.OryviaInputDiagnostic?.card(error)||`<div class="error" role="alert">${esc(error.message)}</div>`;
     if(error.code==='binary_call_contains_two')document.querySelector('[data-option="hap_encoding"]')?.focus();
    }else toast(error.message);
   }
 }finally{
  if(ticket===nativeImportSequence){S.busy=false;const button=S.view==='data'?$('[data-action="validate"]'):null;if(button)button.textContent='检查数据并生成标准格式'}
 }
}
async function loadDemo(){
 if(OryviaProject.locked()){toast(OryviaProject.t('locked'));return}
 if(!OryviaProject.confirmDemo(Object.keys(S.files).length>0||!!OryviaProject.name()))return;
 const previousFiles=Object.entries(S.files),previousName=S.name,previousDataset=S.dataset;S.busy=true;
 try{
  const d=await api('/api/demo');
  if(!d?.files?.phenotype||!d.files.haplotype)throw Error(OryviaProject.t('demoUnavailable'));
  const options={...S.options,hap_encoding:'binary',missing_tokens:['NA','N/A','NaN','null','.']};
  const imported=await api('/api/import',{files:d.files,options});
  if(!imported?.dataset_id||!Array.isArray(imported.preview?.trait_names))throw Error(OryviaProject.t('demoUnavailable'));
  if(S.name!==previousName||S.dataset!==previousDataset||previousFiles.length!==Object.keys(S.files).length||previousFiles.some(([key,value])=>S.files[key]!==value))return;
  S.files=d.files;S.name=OryviaProject.t('demoName');S.options=options;S.dataset=imported.dataset_id;S.preview=imported.preview;window.OryviaDirectionReview.reset();
  S.directions={};S.deltas={};for(const trait of S.preview.trait_names){S.directions[trait]='lower';S.deltas[trait]=0}
  S.result=null;S.normalized=[];S.job=null;S.busy=false;goto('data');
 }catch(error){toast(error.message)}finally{S.busy=false}
}
async function startAnalysis(){if(window.OryviaAnalysisWorkspace&&!window.OryviaAnalysisWorkspace.requireOwner())return;if(!S.dataset){goto('data');toast('先检查两张核心矩阵');return}if(S.job&&['queued','running'].includes(S.job.status)){toast('当前分析正在运行，可在运行记录中查看进度');return}const missing=MODULES.filter(m=>S.selected.has(m.id)&&!readyModule(m));if(missing.length&&!window.OryviaNativeReplay.canContinueModules(S,missing)){toast('请补充 '+missing.map(m=>m.req).join('、'));return}if($('#projectName'))S.name=$('#projectName').value;if(!OryviaProject.requireName())return;if(!window.OryviaDirectionReview.requireValid())return;if(window.OryviaRobustness&&!window.OryviaRobustness.requireValid())return;if(window.OryviaNativePipeline&&!window.OryviaNativePipeline.requireValid())return;const mashIssue=resolvedNativeBackend()==='mashr'?window.OryviaMashDesignUI?.issue(S):'';if(mashIssue){toast(mashIssue);return}const minInput=$('#minCarriers');if(minInput?.reportValidity&&!minInput.reportValidity())return;const minimum=minInput?.value??S.minCarriers??3;S.minCarriers=Number.isSafeInteger(Number(minimum))?Number(minimum):minimum;S.stabilityTop=submittedStabilityScope();const config={credible_mass:.9,min_group_n:8,...window.OryviaNativeReplay.configuration(S),...(window.OryviaNativePipeline?.priorConfiguration?.()||{}),robustness:window.OryviaRobustness?.configuration(),effect_pipeline:window.OryviaNativePipeline?.configuration()??null,modules:[...S.selected],directions:S.directions,delta:S.deltas,direction_review:window.OryviaDirectionReview.receipt(),reference_confidence_level:window.OryviaCoreContext?.referenceConfiguration()??.95,...(S.referenceIntervalScope&&S.referenceIntervalScope!=='pointwise'?{reference_interval_scope:S.referenceIntervalScope}:{}),...(S.fixedEffectIntervalMode&&S.fixedEffectIntervalMode!=='off'?{fixed_effect_interval_mode:S.fixedEffectIntervalMode}:{}),min_carriers:S.minCarriers,stability_top_n:S.stabilityTop,bayes_backend:resolvedNativeBackend(),...(resolvedNativeBackend()==='mashr'?{mash:{em_max_iter:S.emMax??30,em_tol:S.emTol??1,seed:S.seed??1,...(window.OryviaMashDesignUI?.configuration(S)||{})}}:{})};try{if(missing.length)toast(window.OryviaNativeReplay.incompleteInputNotice());S.job=await api('/api/run',{dataset_id:S.dataset,name:S.name,config});runView();pollJob()}catch(e){$('#runError').innerHTML=window.OryviaInputDiagnostic?.card(e,{stage:'analysis'})||`<div class="error" role="alert">${esc(e.message)}</div>`}}
async function pollJob(){clearTimeout(pollTimer);try{S.job=await api('/api/job/'+S.job.id);if(S.view==='run'&&$('#jobStatus'))$('#jobStatus').innerHTML=jobMarkup();if(S.job.status==='complete'){await loadResult(S.job.id);toast(window.OryviaNativePipeline?.completionMessage(S.result,S.job)||'分析完成，候选清单与交互图已就绪');if(S.view==='run')runView();return}if(S.job.status==='failed'){toast(S.job.message);return}pollTimer=setTimeout(pollJob,1300)}catch(e){toast(e.message)}}
function choose(r,keys,fallback=null){for(const k of keys)if(r[k]!==undefined&&r[k]!==null)return r[k];return fallback}
function normalize(r,i){return {raw:r,index:i,hap:choose(r,['hap','hap_id','Hap','RepresentativeHap']),pattern:choose(r,['pattern_id','pattern','PatternID']),trait:choose(r,['trait','trait_id','Strain']),mean:choose(r,['benefit_mean','B_mean','posterior_mean_benefit','effect_mean','posterior_mean']),lower:choose(r,['benefit_q05','B_lower','Q05','lower','credible_lower']),upper:choose(r,['benefit_q95','B_upper','Q95','upper','credible_upper']),risk:choose(r,['risk','risk_le_delta','direction_risk','posterior_risk']),p:choose(r,['p_value','p','pvalue']),q:choose(r,['q_value','q','bh_q']),rank:choose(r,['rank','effect_rank']),layer:choose(r,['pareto_layer','priority_layer']),n:choose(r,['n','N']),carrier:choose(r,['n_carriers','carrier_n','carriers']),status:choose(r,['status'],'UNKNOWN'),V:choose(r,['loo_max_abs_change','V','stability_max_change']),og:choose(r,['og','og_id'],'')}}
async function loadResult(id){S.result=await api('/api/result/'+id);S.normalized=(S.result.rows||[]).map(normalize);S.filter='';S.trait=S.result.trait_names?.[0]||'';S.page=1;S.status='all';if(['results','atlas'].includes(S.view))render()}
function validRows(){return S.normalized.filter(r=>r.mean!==null&&Number.isFinite(Number(r.mean)))}
function filteredRows(){let rows=S.normalized.filter(r=>(!S.filter||[r.hap,r.pattern,r.trait,r.og].join(' ').toLowerCase().includes(S.filter.toLowerCase()))&&(!S.trait||r.trait===S.trait)&&(S.status==='all'||(S.status==='estimable'?r.mean!==null:S.status==='benefit'?Number(r.mean)>0:r.mean===null)));rows.sort((a,b)=>!S.trait&&a.trait!==b.trait?a.trait.localeCompare(b.trait):S.sort==='risk'?((a.risk??Infinity)-(b.risk??Infinity)):S.sort==='lower'?((b.lower??-Infinity)-(a.lower??-Infinity)):((b.mean??-Infinity)-(a.mean??-Infinity)));return rows}
const RP_LANGS=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const rpLang=()=>Math.max(0,RP_LANGS.indexOf(window.OryviaI18n?.locale||'zh-Hans'));
// The replication header and tooltip share the localized term from i18n/terms.tsv.
const RP_HEAD=['重复验证为正的概率','重複驗證為正的機率','Replication: probability positive','Probabilité positive en réplication','Probabilidad positiva en replicación','Erreplikazioan positiboa izateko probabilitatea','Probabilitat positiva en replicació'];
const RP_TIP=['在独立的重复验证样本中，该效应估计为正的概率（由拟合的混合先验计算，不是 p 值）。','在獨立的重複驗證樣本中，該效應估計為正的機率（由擬合的混合先驗計算，不是 p 值）。','The probability that the effect is positive in an independent replication sample, computed from the fitted mixture prior (not a p-value).','Probabilité que l’effet soit positif dans un échantillon indépendant de réplication, calculée à partir de la loi a priori mixte ajustée (ce n’est pas une valeur p).','Probabilidad de que el efecto sea positivo en una muestra independiente de replicación, calculada con la distribución a priori mixta ajustada (no es un valor p).','Efektua positiboa izateko probabilitatea erreplikazio-lagin independente batean, doitutako aurretiko nahastetik kalkulatua (ez da p balioa).','Probabilitat que l’efecte sigui positiu en una mostra independent de replicació, calculada amb la distribució a priori mixta ajustada (no és un valor p).'];
const RP_PREVIEW=['预览：显示前 {shown} 行，共 {total} 行。完整表格在分析包中（下载）。','預覽：顯示前 {shown} 行，共 {total} 行。完整表格在分析包中（下載）。','Preview: the first {shown} of {total} rows are shown. The full table is in the analysis download.','Aperçu : les {shown} premières lignes sur {total} sont affichées. Le tableau complet est dans le téléchargement de l’analyse.','Vista previa: se muestran las primeras {shown} filas de {total}. La tabla completa está en la descarga del análisis.','Aurrebista: {total} errenkadetatik lehenengo {shown} erakusten dira. Taula osoa analisiaren deskargan dago.','Vista prèvia: es mostren les primeres {shown} files de {total}. La taula completa és a la descàrrega de l’anàlisi.'];
// The candidate table is a preview when the result's table index says rows were truncated.
function previewNote(){const tb=S.result?.tables?.rows;if(!tb?.rows_truncated)return '';return '<p class="helper preview-note">'+esc(RP_PREVIEW[rpLang()].replace('{shown}',S.normalized.length).replace('{total}',tb.rows_total??'?'))+'</p>';}
function resultTable(rows){const start=(S.page-1)*30;return `${previewNote()}<div class="table-wrap"><table id="resultTable"><thead><tr><th>Hap / Pattern</th><th>表型</th><th>有利效应</th><th>可信下界</th><th>可信上界</th><th>P(B≤δ)</th><th title="${esc(RP_TIP[rpLang()])}">${esc(RP_HEAD[rpLang()])}</th><th>删除变化</th><th>组内名次</th><th>综合层</th><th>估计样本数</th><th>状态</th></tr></thead><tbody>${rows.slice(start,start+30).map(r=>`<tr><td data-no-i18n><button class="button link" data-record="${r.index}">${esc(r.hap||r.pattern)}</button><small class="helper" style="display:block">${esc(r.pattern)}</small></td><td data-no-i18n>${esc(r.trait)}</td><td class="num tone">${f(r.mean)}</td><td class="num">${f(r.lower)}</td><td class="num">${f(r.upper)}</td><td class="num">${sci(r.risk)}</td><td class="num">${r.raw?.prob_repeat_positive==null?'—':f(r.raw.prob_repeat_positive)}</td><td class="num">${f(r.V)}</td><td class="num">${r.rank??'—'}</td><td class="num">${r.layer??'—'}</td><td class="num">${r.n??'—'}</td><td>${badge(r.status,r.mean===null?'amber':'')}</td></tr>`).join('')||'<tr><td colspan="11">当前筛选没有记录</td></tr>'}</tbody></table></div><div class="pager"><span>共 ${rows.length} 条 · 第 ${S.page} / ${Math.max(1,Math.ceil(rows.length/30))} 页</span><div class="row"><button data-page="-1" ${S.page<=1?'disabled':''}>上一页</button><button data-page="1" ${S.page*30>=rows.length?'disabled':''}>下一页</button></div></div>`}
function resultsView(){if(!S.result){$('#app').innerHTML=pageHead('EFFECTS & CANDIDATES','从效应开始，读懂候选。','运行完成后，这里显示调整效应、后验区间、方向支持和稳定性。')+empty('你的候选名单将在这里生成','先导入矩阵并开始分析，或从运行记录中打开已有结果。','history','打开运行记录');return}const rows=filteredRows(),valid=validRows();S.page=Math.max(1,Math.min(S.page,Math.ceil(rows.length/30)));$('#app').innerHTML=pageHead('EFFECTS & CANDIDATES',esc(S.result.project_name||'遗传关联与后验效应'),'保留所有配对状态。每个表型内按有利效应排序，区间和材料删除变化与名次同时展示。',`<a class="button" href="/api/download/${S.result.run_id}">完整结果包 ↓</a>${btn('导出当前清单','exportResults','primary')}`)+`<div class="metrics">${metric('材料数',S.result.sample_n,'已对齐的材料',true)}${metric('候选配对',S.normalized.length,'包含明确未估计状态')}${metric('有后验效应',valid.length,'当前计算范围')}${metric('表型数',(S.result.trait_names||[]).length,'各表型独立单位')}</div><div class="plot-grid"><section class="panel"><div class="panel-head"><div><h2>效应与可信下界</h2><p>点击一个点，展开这条候选的完整证据。</p></div>${btn('导出图','exportScatter','small')}</div>${scatterSVG(rows)}</section><section class="panel"><div class="panel-head"><h2>本次分析的计算路径</h2></div><div class="panel-body"><div class="report-list"><div>输入 → ${S.result.sample_n} 材料，${(S.result.trait_names||[]).length} 个表型</div><div>模型 → ${esc(typeof S.result.methods==='string'?S.result.methods:choose(S.result.receipt||{},['backend','engine','model'],'查看方法回执'))}</div><div>效应 → 各表型有利方向已统一为正值</div><div>综合支持 → 后验风险、效应下界与已完成的稳定性</div></div><details style="margin-top:17px"><summary class="helper">完整参数、数据质量与运行回执</summary><pre>${esc(JSON.stringify({config:S.result.config,quality:S.result.quality,receipt:S.result.receipt,methods:S.result.methods},null,2))}</pre></details><div class="row" style="margin-top:20px">${btn('进入交互图谱 →','atlas','primary small')}</div></div></section></div><section class="panel"><div class="toolbar"><input type="search" data-filter="filter" value="${esc(S.filter)}" placeholder="搜索遗传特征、Hap、Pattern或OG" aria-label="搜索候选"><select data-filter="trait" aria-label="筛选表型">${opt('','全部表型',S.trait)}${(S.result.trait_names||[]).map(t=>opt(t,t,S.trait,true)).join('')}</select><select data-filter="status" aria-label="筛选估计状态">${opt('all','全部记录',S.status)}${opt('estimable','有后验结果',S.status)}${opt('benefit','有利方向',S.status)}${opt('missing','未估计记录',S.status)}</select><select data-filter="sort" aria-label="显示排序">${opt('mean','平均效应优先',S.sort)}${opt('lower','可信下界优先',S.sort)}${opt('risk','方向支持优先',S.sort)}</select></div>${resultTable(rows)}</section>${moduleTables()}`;window.OryviaRobustness?.mountNative('results');window.OryviaNativePipeline?.mountNative('results');window.OryviaCoreContext?.mount('results')}
const scatterText={
 'zh-Hans':['图中表型','可绘记录','有利效应后验均值','可信下界'],
 'zh-Hant':['圖中表型','可繪紀錄','有利效應後驗均值','可信下界'],
 en:['Trait in this plot','Plotted / eligible','Posterior mean of favourable effect','Lower credible bound'],
 fr:['Caractère représenté','Tracés / admissibles','Moyenne a posteriori de l’effet favorable','Borne de crédibilité inférieure'],
 es:['Rasgo representado','Trazados / elegibles','Media posterior del efecto favorable','Límite inferior de credibilidad'],
 'eu-BI':['Irudiko ezaugarria','Irudikatuta / erabilgarri','Aldeko efektuaren ondorengo batezbestekoa','Sinesgarritasunaren beheko muga'],
 ca:['Tret representat','Traçats / elegibles','Mitjana posterior de l’efecte favorable','Límit inferior de credibilitat']
};
let effectPlotTrait='';
function scatterSVG(rows,requestedTrait=effectPlotTrait){
 const labels=scatterText[window.OryviaI18n?.locale]||scatterText['zh-Hans'];
 const eligible=rows.filter(r=>OryviaNumbers.value(r.mean)!==null&&OryviaNumbers.value(r.lower)!==null);
 if(!eligible.length)return '<div class="chart-placeholder">当前筛选没有可绘制的效应区间</div>';
 const traits=[...new Set(eligible.map(r=>r.trait))],trait=traits.includes(requestedTrait)?requestedTrait:traits[0];
 effectPlotTrait=trait;
 const full=eligible.filter(r=>r.trait===trait),shown=full.slice(0,500);
 const w=710,h=330,l=70,t=34,right=28,bottom=49;
 function dimension(values,p0,p1){
   const norm=Math.max(...values.map(Math.abs));
   if(!norm)return {at:()=>p0+(p1-p0)/2,ticks:[0]};
   const scaled=values.map(v=>v/norm),lo=Math.min(0,...scaled),hi=Math.max(0,...scaled),gap=.07*(hi-lo);
   const at=v=>p0+((v/norm-lo+gap)/(hi-lo+2*gap))*(p1-p0);
   return {at,ticks:[0,.25,.5,.75,1].map(q=>(lo*(1-q)+hi*q)*norm)};
 }
 const x=dimension(shown.map(r=>Number(r.mean)),l,w-right),y=dimension(shown.map(r=>Number(r.lower)),h-bottom,t);
 const xx=x.ticks.map(v=>`<line class="grid" x1="${x.at(v)}" x2="${x.at(v)}" y1="${t}" y2="${h-bottom}"/><text x="${x.at(v)}" y="${h-26}" text-anchor="middle">${f(v,2)}</text>`).join('');
 const yy=y.ticks.map(v=>`<line class="grid" y1="${y.at(v)}" y2="${y.at(v)}" x1="${l}" x2="${w-right}"/><text x="${l-8}" y="${y.at(v)+3}" text-anchor="end">${f(v,2)}</text>`).join('');
 const dots=shown.map(r=>`<circle class="plot-point" role="button" tabindex="0" data-record="${esc(r.index)}" data-no-i18n aria-label="${esc(r.hap)} · ${esc(trait)}" cx="${x.at(r.mean)}" cy="${y.at(r.lower)}" r="4.3" fill="#276d65" opacity=".76"><title>${esc(r.hap)} · ${esc(trait)} · ${labels[2]} ${f(r.mean)} · ${labels[3]} ${f(r.lower)}</title></circle>`).join('');
 const control=traits.length>1?`<label>${labels[0]} <select data-effect-plot-trait>${traits.map(v=>`<option value="${esc(v)}"${v===trait?' selected':''}>${esc(v)}</option>`).join('')}</select></label>`:'';
 return `<div data-effect-scatter-panel><div class="toolbar" data-no-i18n>${control}<span>${labels[1]} · ${shown.length} / ${full.length}</span></div><svg id="effectScatter" class="chart" viewBox="0 0 ${w} ${h}" role="img" data-no-i18n aria-label="${esc(trait)} · ${labels[2]} / ${labels[3]}"><title>${esc(trait)} · ${labels[2]} / ${labels[3]} (${shown.length} / ${full.length})</title><text x="${l}" y="18">${esc(trait)}</text>${xx}${yy}<line x1="${x.at(0)}" x2="${x.at(0)}" y1="${t}" y2="${h-bottom}" stroke="#87969a" stroke-dasharray="3 4"/><line x1="${l}" x2="${w-right}" y1="${y.at(0)}" y2="${y.at(0)}" stroke="#87969a" stroke-dasharray="3 4"/>${dots}<text x="${w/2}" y="${h-3}" text-anchor="middle">${labels[2]}</text><text transform="translate(13,${h/2}) rotate(-90)" text-anchor="middle">${labels[3]}</text></svg></div>`;
}
document.addEventListener('change',ev=>{
 const select=ev.target.closest?.('[data-effect-plot-trait]');
 if(!select)return;
 const parent=select.closest('[data-effect-scatter-panel]');
 if(parent){parent.outerHTML=scatterSVG(filteredRows(),select.value);document.querySelector('[data-effect-plot-trait]')?.focus();}
});
function moduleTables(){const outputs=S.result?.moduleOutputs||{},keys=Object.keys(outputs);if(!keys.length)return '';if(!keys.includes(S.moduleTable))S.moduleTable=keys[0];const value=outputs[S.moduleTable];return `<section class="panel"><div class="panel-head"><div><h2>生物学模块输出</h2><p>按实际计算模块保留完整表格与解释字段。</p></div>${btn('导出本模块','exportModule','small')}</div><div class="toolbar"><select id="moduleOutputSelect" style="flex:1">${keys.map(k=>opt(k,k,S.moduleTable)).join('')}</select></div><div class="panel-body">${Array.isArray(value)&&value.length&&typeof value[0]==='object'?genericRows(value):`<pre>${esc(JSON.stringify(value,null,2))}</pre>`}</div></section>`}
function coreProbabilityText(row,key){
 // Match each probability only to its own saved magnitude. Raw exports remain unchanged.
 const fields={p_value:['minus_log10_p','P'],q_value:['minus_log10_q','q'],q_value_bh_planned:['minus_log10_q_bh_planned','q_BH'],q_value_by:['minus_log10_q_by','q_BY']},field=Object.hasOwn(fields,key)?fields[key]:null;
 if(!field)return null;
 const languages=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const zeroLabels=['0（原记录；数量级未知）','0（原記錄；數量級未知）','0 (reported; magnitude unknown)','0 (valeur rapportée ; ordre de grandeur inconnu)','0 (valor registrado; tamaño del efecto desconocido)','0 (jasotako balioa; magnitudea ezezaguna)','0 (valor registrat; mida de l’efecte desconeguda)'];
 const zeroLabel=zeroLabels[Math.max(0,languages.indexOf(window.OryviaI18n?.locale||'zh-Hans'))];
 return OryviaNumbers.probabilityText(row[key],row[field[0]],field[1],{digits:6,zeroLabel});
}
const literalResultColumns=new Set([
 'hap','haplotype','pattern','feature','marker','variant','snp','locus','gene','og','trait','phenotype',
 'sample','material','accession','group','population','environment','line','family','members',
 'chr','chrom','chromosome','pos','position','allele','ref','alt','filename','file','path',
 '候选','模式','表型','性状','材料','样本','亚群','群体','环境','位点','基因','染色体','位置'
]);
const resultDisplayFields=new Set([
 'status','state','unit','units','role','method','model','mode','scope','reason','note','notes','description',
 'interpretation','direction','type','category','classification','warning','message','decision','来源说明','状态','单位','说明'
]);
function resultCell(row,column,formatNumber){
 const value=row[column],key=column.replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase();
 const identity=literalResultColumns.has(key)||/(?:^|_)(?:id|ids|name|names|label|labels)$/.test(key);
 const structured=value!==null&&typeof value==='object';
 const displayField=resultDisplayFields.has(key)||/(?:_status|_state|_unit|_units|_mode|_scope|_reason|_direction)$/.test(key);
 const literal=value!=null&&(identity||structured||typeof value==='string'&&!displayField);
 const probability=coreProbabilityText(row,column);
 let shown=probability??value;
 if(value==null&&probability===null)shown='—';
 else if(structured)shown=JSON.stringify(value);
 else if(typeof value==='number'&&!identity&&probability===null)shown=formatNumber?formatNumber(value):OryviaNumbers.format(value,{digits:6});
 return `<td${literal?' data-no-i18n':''}>${esc(shown)}</td>`;
}
function genericRows(rows,limit=100){
 const cols=[...new Set(rows.flatMap(r=>Object.keys(r)))];
 return `<p class="helper" style="margin-bottom:10px">共 ${rows.length} 条；页面预览前 ${Math.min(limit,rows.length)} 条，导出包含全部记录。</p><div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,limit).map(r=>`<tr>${cols.map(c=>resultCell(r,c)).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function atlasView(){if(!S.result){$('#app').innerHTML=pageHead('EXPLORATION','在图中继续追问。','分析结果将联动成为关系网络、效应空间和多表型响应矩阵。')+empty('先生成一份分析结果','这里的图表由真实计算输出驱动，可点击候选继续查看。','run','开始分析');return}const tabs=[['network','动态关系网络'],['space','三维效应空间'],['heatmap','多表型响应矩阵'],['modules','生物学模块表']];$('#app').innerHTML=pageHead('EXPLORATION','从单条候选，到整体响应。','选择一个视角，点击图中的候选，返回它的效应、区间与材料证据。',btn('返回候选表','results')+btn('导出当前图','exportAtlas','primary'))+`<div class="tabs">${tabs.map(([id,label])=>`<button data-atlas="${id}" class="${S.atlas===id?'active':''}">${label}</button>`).join('')}</div><div id="atlasContent"></div>`;const container=$('#atlasContent'),rows=filteredRows().filter(r=>r.mean!==null&&Number.isFinite(Number(r.mean))); container.insertAdjacentHTML('beforebegin',`<div class="toolbar" style="margin-bottom:18px;border:1px solid var(--line);border-radius:10px;background:var(--color-surface)"><span class="helper">图谱与候选表共享筛选</span><select id="atlasTrait" aria-label="图谱表型">${opt('','全部表型（分单位解读）',S.trait)}${S.result.trait_names.map(t=>opt(t,t,S.trait,true)).join('')}</select><input id="atlasSearch" type="search" placeholder="搜索Hap / Pattern / OG" value="${esc(S.filter)}"><button class="button small" id="atlasReset">重置图谱筛选</button></div>`);
 if(S.atlas==='network'){container.innerHTML=`<section class="panel"><div class="panel-head"><div><h2>Hap — 表型关系网络</h2><p>绿色表示有利方向，暖色表示相反方向。悬停节点突出它的连接，点击进入清单。</p></div>${badge('当前筛选前90条')}</div><div class="network-wrap"><canvas id="networkCanvas" aria-label="单倍型与表型关系网络"></canvas><div class="network-caption">节点布局用于显示连接，空间距离不代表遗传距离或因果强度。</div></div></section>`;StudioVisuals.mount($('#networkCanvas'),'network',rows,node=>{if(node.type==='trait')S.trait=node.id;else S.filter=node.id;goto('results')})}
 else if(S.atlas==='space'){container.innerHTML=`<section class="panel"><div class="panel-head"><div><h2>三维效应空间</h2><p>拖动旋转，滚轮缩放，点击一个点展开候选。三个轴分别保留可解释的统计量。</p></div>${badge('WebGL · 可旋转')}</div><div id="spaceContainer" style="height:520px;background:#16352e;position:relative"></div><p class="chart-note" style="padding-top:17px">X：后验有利效应；Y：可信下界；Z：−log₁₀ P(B≤δ)。每次显示一个表型，三轴分别缩放。最多展示筛选后2,000条有完整坐标的记录。</p></section>`;const mountSpace=()=>{const host=$('#spaceContainer');if(host&&window.Studio3D)Studio3D.mount(host,rows,r=>openRecord(r.index))};if(window.Studio3D)mountSpace();else{$('#spaceContainer').innerHTML='<div class="chart-placeholder">三维模块正在加载，请稍后重新选择此视图。</div>';window.OryviaLazy?.module('/space3d.js').then(mountSpace,()=>{})}}
 else if(S.atlas==='heatmap')container.innerHTML=atlasHeatmap(filteredRows());
 else container.innerHTML=moduleTables();
}
function atlasHeatmap(selectedRows){
 const terms={
  'zh-Hans':['后验效应响应矩阵','每列按当前显示材料的最大绝对效应着色。暖色为负，浅色为零，绿色为正；数值保留各列原单位。点击单元格查看估计区间。','单位未记录','色标上限','均为零','未估计','多个估计'],
  'zh-Hant':['後驗效應響應矩陣','每欄按目前顯示材料的最大絕對效應著色。暖色為負，淺色為零，綠色為正。數值保留各欄原單位。點選儲存格查看估計區間。','單位未記錄','色標上限','皆為零','未估計','多個估計'],
  en:['Posterior effect matrix','Each column is scaled to its largest displayed absolute effect. Warm tones indicate negative effects, pale tones zero and green positive effects. Cells retain the original units. Select a cell for its interval.','unit unreported','colour limit','all zero','not estimated','multiple estimates'],
  fr:['Matrice des effets a posteriori','Chaque colonne est mise à l’échelle de son effet absolu affiché le plus grand. Les valeurs négatives sont chaudes, zéro est clair et les valeurs positives sont vertes. Sélectionnez une cellule pour voir son intervalle dans les unités originales.','unité non renseignée','limite de couleur','toutes nulles','non estimé','estimations multiples'],
  es:['Matriz de efectos posteriores','Cada columna usa su mayor efecto absoluto visible. Los tonos cálidos indican efectos negativos, el tono claro indica cero y el verde efectos positivos. Cada celda conserva sus unidades y muestra su intervalo al seleccionarla.','unidad sin registrar','límite de color','todos cero','sin estimación','varias estimaciones'],
  'eu-BI':['Ondorengo efektuen matrizea','Zutabe bakoitzaren kolorea erakutsitako efektu absolutu handienaren arabera doitzen da. Tonu beroek balio negatiboak adierazten dituzte, tonu argiak zero eta berdeak positiboak. Hautatu gelaxka bat tartea jatorrizko unitateetan ikusteko.','unitatea zehaztu gabe','kolorearen muga','denak zero','estimatu gabe','hainbat estimazio'],
  ca:['Matriu d’efectes posteriors','Cada columna s’escala pel seu efecte absolut visible més gran. Els tons càlids indiquen efectes negatius, el to clar zero i el verd efectes positius. Seleccioneu una cel·la per veure’n l’interval en les unitats originals.','unitat no indicada','límit de color','tots zero','sense estimació','diverses estimacions']
 };
 const words=terms[window.OryviaI18n?.locale]||terms['zh-Hans'];
 const haps=[...new Set(selectedRows.map(row=>row.hap))].slice(0,120);
 const shown=new Set(haps);
 const metadata=S.result.config?.effect_pipeline?.trait_metadata||S.result.receipt?.config?.effect_pipeline?.trait_metadata||{};
 const byTrait=new Map((S.result.trait_names||[]).map(trait=>[trait,new Map()]));
 for(const row of S.normalized){
  if(!shown.has(row.hap))continue;
  const effect=OryviaNumbers.value(row.mean);
  if(effect===null)continue;
  const unit=[row.raw?.trait_unit,row.raw?.phenotype_unit,row.raw?.unit,metadata[row.trait]?.unit].find(value=>typeof value==='string'&&value.trim())?.trim()||'';
  if(!byTrait.has(row.trait))byTrait.set(row.trait,new Map());
  const groups=byTrait.get(row.trait);
  if(!groups.has(unit))groups.set(unit,new Map());
  const cells=groups.get(unit);
  cells.set(row.hap,cells.has(row.hap)?null:{row,effect});
 }
 const columns=[];
 for(const [trait,groups] of byTrait){
  if(!groups.size)groups.set('',new Map());
  for(const [unit,cells] of groups){
   let limit=0,count=0;
   for(const cell of cells.values())if(cell){limit=Math.max(limit,Math.abs(cell.effect));count++}
   columns.push({trait,unit,cells,limit,count});
  }
 }
 const format=value=>OryviaNumbers.format(value,{digits:5});
 const headers=columns.map(c=>{
  const limit=c.count===0?words[5]:c.limit===0?words[4]:'±'+format(c.limit);
  return '<th scope="col">'+esc(c.trait)+'<br><small>'+esc(c.unit||words[2])+' · '+esc(words[3])+' '+esc(limit)+'</small></th>';
 }).join('');
 const rows=haps.map(hap=>'<tr><th scope="row">'+esc(hap)+'</th>'+columns.map(c=>{
  const cell=c.cells.get(hap);
  if(!cell)return '<td title="'+esc(c.cells.has(hap)?words[6]:words[5])+'">'+(c.cells.has(hap)?esc(words[6]):'—')+'</td>';
  const {row,effect}=cell,display=format(effect),title=hap+' / '+c.trait+' · '+display+' ('+(c.unit||words[2])+')';
  const lo=OryviaNumbers.value(row.lower),hi=OryviaNumbers.value(row.upper);
  const interval=lo!==null&&hi!==null&&lo<=hi?'['+format(lo)+', '+format(hi)+']':'';
  const probability=OryviaNumbers.value(row.raw?.credible_mass??S.result.receipt?.config?.credible_mass??S.result.config?.credible_mass);
  const mass=probability!==null&&probability>0&&probability<1?format(100*probability)+'%':'';
  const detail=interval?title+' · '+credibleIntervalLabel(row)+' '+interval:title;
  return '<td><button data-record="'+row.index+'" data-atlas-interval="'+esc(interval)+'" data-atlas-mass="'+esc(mass)+'" style="background:'+heatColor(effect,c.limit||1)+'" title="'+esc(detail)+'">'+esc(display)+'</button></td>';
 }).join('')+'</tr>').join('');
 return '<section class="panel" data-no-i18n><div class="panel-head"><div><h2>'+esc(words[0])+'</h2><p>'+esc(words[1])+'</p></div>'+badge(haps.length+' × '+columns.length)+'</div><div class="table-wrap"><table class="heatmap"><thead><tr><th scope="col">Hap</th>'+headers+'</tr></thead><tbody>'+rows+'</tbody></table></div></section>';
}
function exportAtlasHeatmap(table){
 const panel=table.closest('section');
 const fmtCanvas=document.createElement('canvas').getContext('2d');
 fmtCanvas.font='14px Arial, sans-serif';
 const widthOf=s=>Math.ceil(fmtCanvas.measureText(s).width);
 const headings=Array.from(table.tHead.rows[0].cells,c=>[c.firstChild?.textContent||'',c.querySelector('small')?.textContent||'']);
 const body=Array.from(table.tBodies[0].rows,row=>Array.from(row.cells,cell=>{
  const button=cell.querySelector('button');
  return {label:cell.textContent.trim(),range:button?.dataset.atlasInterval||'',fill:button?.style.backgroundColor||'#f3f5f2',detail:button?.title||cell.title||cell.textContent};
 }));
 const widths=headings.map(([label,unit],index)=>{
  let widest=Math.max(70,widthOf(label),widthOf(unit));
  for(const row of body)widest=Math.max(widest,widthOf(row[index].label),widthOf(row[index].range));
  return widest+26;
 });
 const margin=22,gridWidth=widths.reduce((sum,n)=>sum+n,0),width=Math.max(660,gridWidth+margin*2);
 const exportNotes={
  'zh-Hans':'各列按最大绝对效应着色。负值暖色，零值浅色，正值绿色。方括号列出原结果中的区间。',
  'zh-Hant':'各欄按最大絕對效應著色。負值暖色，零值淺色，正值綠色。方括號列出原結果中的區間。',
  en:'Each column uses its largest absolute effect as its colour limit. Warm: negative; pale: zero; green: positive. Brackets show intervals from the original result.',
  fr:'Chaque colonne utilise son effet absolu maximal. Chaud : négatif, clair : zéro, vert : positif. Les crochets donnent les intervalles du résultat.',
  es:'Cada columna usa su efecto absoluto máximo. Cálido: negativo, claro: cero, verde: positivo. Los corchetes muestran los intervalos del resultado.',
  'eu-BI':'Zutabe bakoitzak bere gehieneko efektu absolutua erabiltzen du. Beroa: negatiboa, argia: zero, berdea: positiboa. Kortxeteek emaitzako tarteak erakusten dituzte.',
  ca:'Cada columna usa el seu màxim efecte absolut. Càlid: negatiu, clar: zero, verd: positiu. Els claudàtors mostren els intervals del resultat.'
 };
 const masses=new Set(Array.from(table.querySelectorAll('[data-atlas-mass][data-atlas-interval]')).filter(b=>b.dataset.atlasInterval).map(b=>b.dataset.atlasMass));
 const mass=masses.size===1?[...masses][0]:'';
 const caption=(exportNotes[window.OryviaI18n?.locale]||exportNotes['zh-Hans'])+(mass?'  [ ] · '+mass:'');
 const lines=[''];
 for(const ch of caption){
  const last=lines.length-1;
  if(widthOf(lines[last]+ch)>width-margin*2)lines.push(ch);
  else lines[last]+=ch;
 }
 const headerY=62+lines.length*18,gridY=headerY+48;
 const rowHeight=body.some(row=>row.some(c=>c.range))?47:32;
 const height=gridY+rowHeight*body.length+margin;
 const text=(x,y,value,size=14,weight=400)=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="'+weight+'">'+esc(value)+'</text>';
 const fragments=['<svg xmlns="http://www.w3.org/2000/svg" role="img" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'" font-family="Arial, sans-serif" fill="#20382d"><title>'+esc(panel.querySelector('h2').textContent)+'</title><desc>'+esc(caption)+'</desc><rect width="100%" height="100%" fill="white"/>',text(margin,31,panel.querySelector('h2').textContent,21,600)];
 lines.forEach((line,i)=>fragments.push(text(margin,56+i*18,line,13)));
 let x=margin;
 headings.forEach(([name,unit],i)=>{
  fragments.push(text(x+8,headerY+17,name,14,600),text(x+8,headerY+37,unit,12));
  x+=widths[i];
 });
 body.forEach((row,j)=>{
  x=margin;const y=gridY+j*rowHeight;
  row.forEach((cell,i)=>{
   fragments.push('<g><title>'+esc(cell.detail)+'</title><rect x="'+x+'" y="'+y+'" width="'+(widths[i]-1)+'" height="'+(rowHeight-1)+'" fill="'+(i?cell.fill:'#f3f5f2')+'"/>',text(x+8,y+21,cell.label,14,i?400:600));
   if(cell.range)fragments.push(text(x+8,y+38,cell.range,12));
   fragments.push('</g>');x+=widths[i];
  });
 });
 fragments.push('</svg>');
 download(new Blob(fragments,{type:'image/svg+xml;charset=utf-8'}),'ORYVIA_effect_matrix.svg','image/svg+xml');
}
function heatColor(v,max){const a=Math.min(1,Math.abs(v)/max)**.6,start=[244,247,238],end=v>=0?[107,162,111]:[191,135,115];return `rgb(${start.map((x,i)=>Math.round(x+(end[i]-x)*a)).join(',')})`}
function componentsFor(r){const c=S.result.components;if(!c)return [];if(Array.isArray(c)){const out=c.filter(x=>(choose(x,['pattern_id','pattern'])===r.pattern||choose(x,['hap','hap_id'])===r.hap)&&choose(x,['trait','trait_id'])===r.trait);if(out[0]?.weights)return out[0].weights.map((w,i)=>({w,mu:out[0].means[i],sd:out[0].sds[i]}));return out}return c[r.pattern+'|'+r.trait]||c[r.hap+'|'+r.trait]||[]}
function normalCDF(x){const z=Math.abs(x)/Math.SQRT2,t=1/(1+.5*z),q=t*Math.exp(-z*z-1.26551223+t*(1.00002368+t*(.37409196+t*(.09678418+t*(-.18628806+t*(.27886807+t*(-1.13520398+t*(1.48851587+t*(-.82215223+t*.17087277)))))))));return x>=0?1-q/2:q/2}
function componentValues(c){return {w:OryviaNumbers.parseInput(choose(c,['weight','posterior_weight','w'])),mu:OryviaNumbers.parseInput(choose(c,['mean','B_mean','component_mean','B_component_mean','mu'])),sd:OryviaNumbers.parseInput(choose(c,['sd','component_sd','B_component_sd']))}}
function mixturePreviewProbability(cs,delta,upper=false){return cs.reduce((a,c)=>{if(c.sd===0)return a+c.w*(upper?Number(c.mu>delta):Number(c.mu<=delta));const scale=Math.max(Math.abs(delta),Math.abs(c.mu),c.sd),z=(delta/scale-c.mu/scale)/(c.sd/scale);return a+c.w*normalCDF(upper?-z:z)},0)}
function credibleIntervalLabel(r){const mass=OryviaNumbers.value(r?.raw?.credible_mass??S.result?.receipt?.config?.credible_mass??S.result?.config?.credible_mass);return mass!==null&&mass>0&&mass<1?OryviaNumbers.format(mass*100,{digits:6})+'% 区间范围':'区间范围（水平见原结果）'}
function densityPanel(r,delta=0){
 const cs=componentsFor(r).map(componentValues);
 if(!cs.length||!cs.every(c=>Number.isFinite(c.w)&&c.w>=0&&Number.isFinite(c.mu)&&Number.isFinite(c.sd)&&c.sd>=0)||Math.abs(cs.reduce((a,c)=>a+c.w,0)-1)>1e-6)return '<p class="helper">该配对的完整混合成分请见结果包；当前展示保存的后验摘要。</p>';
 const positive=cs.filter(c=>c.w>0),continuous=positive.filter(c=>c.sd>0),atoms=new Map();
 for(const c of positive)if(c.sd===0)atoms.set(c.mu,(atoms.get(c.mu)||0)+c.w);
 const saved=window.OryviaEvidenceDimensions?.savedProbabilities(r.raw,S.posteriorModel,delta);
 const risk=saved?.cdf??mixturePreviewProbability(cs,delta),upper=saved?.upper??mixturePreviewProbability(cs,delta,true);
 const number=v=>esc(OryviaNumbers.format(v,{digits:5}));
 const atom=[...atoms.values()].reduce((sum,v)=>sum+v,0);
 const bounds=[0,delta,r.mean,r.lower,r.upper,...positive.map(c=>c.mu)].filter(Number.isFinite);
 const finiteBound=v=>Math.min(Number.MAX_VALUE,Math.max(-Number.MAX_VALUE,v));
 for(const c of continuous)for(const k of [-4,4])bounds.push(finiteBound(c.mu+k*c.sd));
 const unit=Math.max(...bounds.map(Math.abs))||1,scaled=bounds.map(v=>v/unit);
 let low=Math.min(...scaled),high=Math.max(...scaled);
 if(low===high){low-=1;high+=1;}
 const x=b=>60+650*(b/unit-low)/(high-low),fmt=v=>Number(v.toFixed(3));
 const grid=new Set(Array.from({length:241},(_,i)=>(low*(1-i/240)+high*(i/240))*unit));
 // Capture narrow modes even when they fall between the uniform grid points.
 for(const c of continuous)for(let j=-16;j<=16;j++)grid.add(finiteBound(c.mu+(j/4)*c.sd));
 const values=[...grid].filter(Number.isFinite).sort((a,b)=>a-b);
 const logDensity=b=>{
   const terms=continuous.map(c=>{
     const difference=b-c.mu;
     const z=Number.isFinite(difference)?difference/c.sd:b/c.sd-c.mu/c.sd;
     return Math.log(c.w)-Math.log(c.sd)-0.5*z*z;
   });
   const top=Math.max(...terms);
   if(!Number.isFinite(top))return -Infinity;
   return top+Math.log(terms.reduce((sum,v)=>sum+Math.exp(v-top),0));
 };
 let curve='';
 if(continuous.length){
   const logs=values.map(logDensity),peak=Math.max(...logs);
   const line=values.map((v,i)=>(i?'L':'M')+fmt(x(v))+' '+fmt(155-125*Math.exp(logs[i]-peak))).join(' ');
   curve='<path data-continuous-density="" d="'+line+'" fill="none" stroke="#32685b" stroke-width="2.2"/><text x="16" y="32">1</text><text x="16" y="155">0</text><text x="60" y="17">f(B) / max<tspan baseline-shift="sub" font-size="8">grid</tspan> f</text>';
 }
 const massBase=continuous.length?218:98,massHeight=continuous.length?42:62;
 const atomsSVG=[...atoms].sort((a,b)=>a[0]-b[0]).map(([v,w])=>{
   const px=fmt(x(v)),py=fmt(massBase-massHeight*w);
   return '<g data-point-mass=""><title>Pr(B = '+number(v)+') = '+number(w)+'</title><line x1="'+px+'" x2="'+px+'" y1="'+massBase+'" y2="'+py+'" stroke="#9c5437" stroke-width="2"/><circle cx="'+px+'" cy="'+py+'" r="3.2" fill="#9c5437"/></g>';
 }).join('');
 const base=atoms.size?massBase:155,end=base+46;
 const ticks=Array.from({length:5},(_,i)=>{const p=i/4,v=(low*(1-p)+high*p)*unit;return '<text x="'+fmt(60+p*650)+'" y="'+(base+19)+'" text-anchor="middle">'+number(v)+'</text>';}).join('');
 return '<div class="detail-grid"><div><span>P(B≤δ)</span><strong>'+sci(risk)+'</strong></div><div><span>P(B&gt;δ)</span><strong>'+number(upper)+'</strong></div><div><span>点质量合计</span><strong>'+number(atom)+'</strong></div></div><p class="helper" data-no-i18n>'+esc(window.OryviaEvidenceDimensions?.previewNote()||'')+'</p><svg id="densitySVG" class="chart" viewBox="0 0 770 '+end+'" role="img" aria-label="后验混合密度及效应阈值">'+ (continuous.length?'<line x1="60" x2="710" y1="155" y2="155" stroke="#aebcb5"/>':'')+curve+'<line data-effect-threshold="" x1="'+fmt(x(delta))+'" x2="'+fmt(x(delta))+'" y1="22" y2="'+base+'" stroke="#96552c" stroke-dasharray="4 4"><title>δ = '+number(delta)+'</title></line>'+(atoms.size?'<text x="16" y="'+(massBase-massHeight+2)+'">1</text><text x="16" y="'+massBase+'">0</text><text x="60" y="'+(massBase-massHeight-4)+'">Pr(B = b)</text><line x1="60" x2="710" y1="'+massBase+'" y2="'+massBase+'" stroke="#aebcb5"/>'+atomsSVG:'')+ticks+'<text x="385" y="'+(end-4)+'" text-anchor="middle">原单位中的有利效应 B</text></svg>';
}
function openRecord(index){const r=S.normalized[index];if(!r)return;S.activeRecord=index;const delta=Number(S.result.config?.delta?.[r.trait]||0),max=Math.max(1,Math.abs(r.mean||0)*2,Math.abs(r.upper||0)*1.3);openDialog(`${r.hap||r.pattern} · ${r.trait}`,`<div class="detail-grid"><div><span>有利效应估计</span><strong>${f(r.mean)}</strong></div><div><span>${esc(credibleIntervalLabel(r))}</span><strong style="font-size:17px">${f(r.lower)} ~ ${f(r.upper)}</strong></div><div><span>材料删除最大变化</span><strong>${f(r.V)}</strong></div></div><div class="row between"><h3>后验效应交互</h3>${btn('导出候选','exportRecord','small')}</div><label class="helper" style="display:block;margin-top:15px">最低效应阈值 δ</label><div class="row" style="margin:10px 0 20px"><input id="posteriorDelta" type="range" min="0" max="${max}" step="${max/200}" value="${delta}" style="flex:1;accent-color:var(--color-accent)"><input id="posteriorNumber" type="number" min="0" step="any" value="${delta}" style="width:100px"></div><div id="posteriorChart">${densityPanel(r,delta)}</div><h3 style="margin:25px 0 12px">完整指标与成员信息</h3><dl class="definition-grid">${Object.entries(r.raw).map(([k,v])=>`<dt>${esc(k)}</dt><dd>${esc(coreProbabilityText(r.raw,k)??(typeof v==='object'?JSON.stringify(v):v??'未计算'))}</dd>`).join('')}</dl>`,'POSTERIOR EFFECT',true)}
function methodsView(){const cards=[
 ['材料对齐与携带模式','让每个效应对应同一批材料，并将完全相同的携带列归并为同一Pattern。后验先验学习按模式计数，输出保留所有成员。','h ∼ h′ ⇔ x<sub>h</sub> = x<sub>h′</sub>','同一材料的表型、单倍型、协变量和亲缘矩阵始终使用一致顺序。缺失观测按配对记录实际可用材料。'],
 ['调整后的关联效应','量化一个Hap与表型的关联，同时控制已提供的协变量；有亲缘矩阵时加入材料相关性。','y = Cα + x<sub>h</sub>β<sub>h</sub> + u + ε<br>u ∼ N(0, σ²<sub>g</sub>K), ε ∼ N(0, σ²<sub>e</sub>I)','当前引擎的方差估计与扫描策略、每个配对的可估性和实际样本数写入回执。传统P值与BH结果作为并行参考保留。'],
 ['经验贝叶斯效应恢复','以调整效应和标准误为输入，从数据学习混合先验的权重，得到收缩后的效应分布。','β̂ | β ∼ N(β, s²)<br>g(β) = π₀δ₀ + Σ<sub>k</sub> π<sub>k</sub>N(0, τ²<sub>k</sub>)','后验保留点质量，直接计算均值、分位数和阈值概率。通用矩阵分析与既有SIMPLE/EM研究档案各自保留实际计算方法，运行记录说明使用的后端。'],
 ['有利效应与候选排序','按每个表型预先指定的有利方向解释效应。以效应强度建立主榜，再同时展示风险、下界和稳健性。','B = dβ；d = −1（降低有利）或 +1（升高有利）<br>r(δ) = Pr(B ≤ δ | D)','各表型分别排序；共享模式的成员关系保留。数据支持是后验均值、区间与材料稳定性的组合，具体实验价值结合性状单位判断。'],
 ['材料删除与综合支持','检查单个材料对调整效应的影响，用Pareto分层保留风险、保守效应与稳定性的取舍。','V<sub>h</sub> = max<sub>i</sub>|β̂<sub>h,−i</sub> − β̂<sub>h</sub>|<br>最小化 r；最大化 Q<sub>0.05</sub>(B)；最小化 V','删除检查的范围在运行前设置。未计算的稳定性保留缺失状态；总效应名次与综合支持层分别展示。'],
 ['亚群背景与双中心化','区分材料亚群与性状或条件的平均背景，同时保留组内变异。','R<sub>gs</sub> = M<sub>gs</sub> − M̄<sub>g·</sub> − M̄<sub>·s</sub> + M̄<sub>··</sub>','负偏离表示低于加性基线。样本SD描述组内材料波动；亚群内关联需要对应亚群中存在足够的携带和非携带材料。'],
 ['响应结构与生物学解释','从已估计的响应矩阵提取主要变化维度，将模式得分与表型载荷连接到可查看的结果。','B = UΣVᵀ；能量比例 = σ²<sub>k</sub> / Σ<sub>j</sub>σ²<sub>j</sub>','分解轴描述统计响应结构。OG和已知注释帮助组织解释，相关矩阵、参数与来源一并导出。']];$('#app').innerHTML=pageHead('METHODS / REPRODUCIBILITY','每一步计算，都有明确的用途。','方法说明按输入、计算和输出组织。具体后端、参数与缺失处理随每次运行保存。',`<a class="button" href="/#study" target="_blank" rel="noopener">完整原研究方法 ↗</a>`)+`<div class="method-banner"><strong>Data → Effect → Evidence</strong><p>Hap是输入标签；Pattern是相同携带列的统计单位；有利效应B由表型方向定义；综合支持层保留多项证据的取舍。</p></div>${cards.map((c,i)=>`<details class="method-card" ${i===0?'open':''}><summary><div><h3>${c[0]}</h3></div></summary><div class="body"><p>${c[1]}</p><div class="formula">${c[2]}</div><p>${c[3]}</p></div></details>`).join('')}<section class="panel" style="margin-top:25px"><div class="panel-head"><h2>文献与工具依据</h2></div><div class="panel-body"><p class="reference"><a href="https://doi.org/10.1093/biostatistics/kxw041" target="_blank" rel="noopener">Stephens (2017). False discovery rates: a new deal. Biostatistics.</a> — 自适应收缩、后验方向不确定性与混合先验。</p><p class="reference"><a href="https://doi.org/10.1038/s41588-018-0268-8" target="_blank" rel="noopener">Urbut et al. (2019). Flexible statistical methods for estimating and testing effects in genomic studies with multiple conditions. Nature Genetics.</a> — 多条件效应共享与mash框架。</p><p class="reference"><a href="https://doi.org/10.1038/ng.2310" target="_blank" rel="noopener">Zhou & Stephens (2012). Genome-wide efficient mixed-model analysis for association studies. Nature Genetics.</a> — 混合模型关联估计；当前工作站具体实现另见运行回执。</p><p class="reference"><a href="https://stephenslab.github.io/mashr/" target="_blank" rel="noopener">mashr 官方文档</a> · <a href="https://stephenslab.github.io/ashr/" target="_blank" rel="noopener">ashr 官方文档</a> · <a href="https://threejs.org/docs/" target="_blank" rel="noopener">Three.js 三维图形</a> · <a href="https://d3js.org/d3-force" target="_blank" rel="noopener">D3 网络交互参考</a> · <a href="https://observablehq.github.io/plot/features/interactions" target="_blank" rel="noopener">Observable 交互图参考</a></p></div></section>`}
async function historyView(){$('#app').innerHTML=pageHead('RUNS / PROJECT HISTORY','保留每一次分析的来路。','输入、参数、计算状态与输出保存在本地项目文件夹。打开任一已完成运行，继续探索或导出。',btn('刷新记录','history','small'))+'<div id="historyList"><span class="spinner"></span></div>';try{const d=await api('/api/runs');if(S.view!=='history')return;$('#historyList').innerHTML=d.runs.length?d.runs.map(r=>`<article class="history-card"><div class="history-icon">${r.status==='complete'?(r.analysis_status==='partial'?'◐':'✓'):r.status==='failed'?'!':'◷'}</div><div><h3>${esc(r.name)}</h3><p>${new Date(r.created_at).toLocaleString('zh-CN')} · ${r.sample_n} 材料 / ${r.hap_n} Hap / ${r.trait_n} 表型</p><p>${esc(r.message)}</p></div><div class="right">${badge(r.status==='complete'?(r.analysis_status==='partial'?'部分完成':'已完成'):r.status==='failed'?'需处理':'计算中',r.status==='failed'||r.status==='complete'&&r.analysis_status==='partial'?'amber':'')}${r.status==='complete'?`<button class="button small" data-open-run="${r.id}">打开结果</button><a class="button small" href="/api/download/${r.id}">结果包 ↓</a>`:`<button class="button small" data-follow-run="${r.id}">查看进度</button>`}</div></article>`).join(''):empty('还没有运行记录','载入一套矩阵，选择生物学问题，即可开始第一项分析。')}catch(e){if($('#historyList'))$('#historyList').innerHTML=`<div class="error" role="alert">${esc(e.message)}</div>`}}
async function matrixEditor(kind='phenotype',offset=0,col_offset=0){
 if(!S.dataset){toast('先完成矩阵检查');return}S.editBuffer??=new Map();const d=await api('/api/matrix',{dataset_id:S.dataset,kind,offset,col_offset});S.editPage=d;
 const html=`<p class="helper">直接修改数值或留空。保存会生成新的数据版本，保留本次改动记录；已有结果继续保留。</p><div class="row" style="margin:17px 0"><select id="editMatrixKind">${opt('phenotype','表型矩阵',kind)}${opt('haplotype','单倍型矩阵',kind)}</select><span class="helper">${d.total_rows} 材料 × ${d.total_cols} 列 · 已修改 <strong id="editCount">${S.editBuffer.size}</strong> 格</span></div><div class="table-wrap"><table id="matrixEditorTable"><thead><tr><th>sample_id</th>${d.columns.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${d.values.map((row,i)=>`<tr><th>${esc(d.sample_ids[i])}</th>${row.map((v,j)=>{const key=kind+'|'+d.sample_ids[i]+'|'+d.columns[j],entry=S.editBuffer.get(key);return `<td style="padding:5px"><input data-edit-cell="${esc(key)}" data-sample="${esc(d.sample_ids[i])}" data-column="${esc(d.columns[j])}" type="number" step="any" value="${entry?entry.value:v??''}" style="width:95px;min-width:80px;padding:7px;font:11px Consolas;${entry?'border-color:var(--color-accent);':''}" aria-label="${esc(d.sample_ids[i])} ${esc(d.columns[j])}"></td>`}).join('')}</tr>`).join('')}</tbody></table></div><div class="row between" style="margin:15px 0"><div class="row"><button class="button small" data-edit-page="row:-1" ${offset===0?'disabled':''}>上一组材料</button><button class="button small" data-edit-page="row:1" ${offset+20>=d.total_rows?'disabled':''}>下一组材料</button><button class="button small" data-edit-page="col:-1" ${col_offset===0?'disabled':''}>前10列</button><button class="button small" data-edit-page="col:1" ${col_offset+10>=d.total_cols?'disabled':''}>后10列</button></div><span class="helper">从第 ${offset+1} 个材料 / 第 ${col_offset+1} 列开始</span></div><div id="editorError"></div><div class="row" style="margin-top:18px">${btn('保存为新版本','saveEdits','primary')}${btn('保存并联动重算','saveAndRun')}<span class="helper">新运行使用当前选定的生物学模块与方向设置。</span></div>`;
 if($('#dialog').open){$('#dialogTitle').textContent='编辑矩阵与联动重算';$('#dialogBody').innerHTML=html}else openDialog('编辑矩阵与联动重算',html,'DATA REVISION');
}
async function saveEdits(andRun=false){try{if(!S.editBuffer?.size){toast('没有待保存的修改');return}const previousDataset=S.dataset,d=await api('/api/edit',{dataset_id:previousDataset,edits:[...S.editBuffer.values()]});S.dataset=d.dataset_id;S.preview=d.preview;window.OryviaNativeReplay.rebindEditedInput(S,previousDataset);window.OryviaDirectionReview.reset();S.editBuffer.clear();$('#dialog').close();toast('修改已保存，新数据版本已建立');if(andRun){goto('run');await startAnalysis()}else goto('data')}catch(e){$('#editorError').innerHTML=`<div class="error" role="alert">${esc(e.message)}</div>`}}
const actions={home:()=>goto('home'),data:()=>goto('data'),questions:()=>goto('questions'),run:()=>goto('run'),results:()=>goto('results'),atlas:()=>goto('atlas'),history:()=>goto('history'),templates:()=>{location.href='/api/templates.zip'},demo:loadDemo,validate:validateData,converter:converterDialog,start:startAnalysis,editor:()=>matrixEditor(),saveEdits:()=>saveEdits(false),saveAndRun:()=>saveEdits(true),
 standard:async()=>{try{const r=await fetch('/api/standard',{method:'POST',headers:{'Content-Type':'application/json','X-Workstation-Token':S.token},body:JSON.stringify({dataset_id:S.dataset})});if(!r.ok)throw Error((await r.json()).error);download(await r.blob(),'标准矩阵.zip')}catch(e){toast(e.message)}},
 convert:async()=>{try{const d=await api('/api/convert',{text:$('#longText').value,sample_col:$('#longSample').value,feature_col:$('#longFeature').value,value_col:$('#longValue').value,aggregate:$('#longAgg').value});S.converted=d;const text=d.csv||d.text||d.tsv||d.matrix;$('#convertResult').innerHTML=`<h3>转换结果</h3><pre class="copybox">${esc(typeof text==='string'?text:JSON.stringify(d,null,2))}</pre>${btn('下载转换矩阵','downloadConverted','primary small')}`}catch(e){$('#convertResult').innerHTML=`<div class="error" role="alert">${esc(e.message)}</div>`}},
 downloadConverted:()=>download(S.converted.csv||S.converted.text||S.converted.tsv||S.converted.matrix,S.converted.filename||'转换矩阵.csv'),exportResults:()=>exportCSV(filteredRows().map(r=>r.raw),'候选效应_当前筛选'),exportModule:()=>{const out=S.result.moduleOutputs[S.moduleTable];if(Array.isArray(out))exportCSV(out,S.moduleTable);else download(JSON.stringify(out,null,2),S.moduleTable+'.json')},exportRecord:()=>exportCSV([S.normalized[S.activeRecord].raw],'候选完整证据'),
 exportScatter:()=>exportSVG($('#effectScatter'),'后验效应散点图.svg'),exportAtlas:()=>{const matrix=$('#atlasContent .heatmap');if(matrix)return exportAtlasHeatmap(matrix);const canvas=$('#networkCanvas')||$('#spaceContainer canvas');if(canvas)canvas.toBlob(b=>download(b,'交互图谱.png','image/png'));else exportCSV(validRows().map(r=>r.raw),'多表型响应_完整记录')}
};
function exportSVG(svg,name){if(!svg)return;const copy=svg.cloneNode(true);copy.setAttribute('xmlns','http://www.w3.org/2000/svg');copy.insertAdjacentHTML('afterbegin','<style>text{font:10px sans-serif;fill:#71816f}.grid{stroke:#dce5d7}</style>');download(new XMLSerializer().serializeToString(copy),name,'image/svg+xml')}
document.addEventListener('click',e=>{const b=e.target.closest('button,a,[data-record]');if(!b)return;if(b.dataset.view){goto(b.dataset.view);return}if(b.dataset.action){Promise.resolve(actions[b.dataset.action]?.()).catch(e=>toast(e.message));return}if(b.dataset.file){$(`[data-input="${b.dataset.file}"]`).click();return}if(b.dataset.paste){pasteDialog(b.dataset.paste);return}if(b.dataset.savePaste){S.files[b.dataset.savePaste]={filename:b.dataset.savePaste+'_粘贴.tsv',text:$('#pasteText').value};S.dataset=null;S.preview=null;$('#dialog').close();goto('data');return}if(b.dataset.remove){delete S.files[b.dataset.remove];S.dataset=null;S.preview=null;render();return}if(b.dataset.page){S.page+=Number(b.dataset.page);const y=scrollY;resultsView();window.scrollTo({top:y,behavior:'instant'});return}if(b.dataset.record!==undefined){openRecord(Number(b.dataset.record));return}if(b.dataset.atlas){window.Studio3D?.dispose();S.atlas=b.dataset.atlas;StudioVisuals.clear();atlasView();return}if(b.dataset.openRun){loadResult(b.dataset.openRun).then(()=>goto('results')).catch(e=>toast(e.message));return}if(b.dataset.followRun){api('/api/job/'+b.dataset.followRun).then(j=>{S.job=j;goto('run');pollJob()})}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.input&&el.files[0])readFile(el.files[0],el.dataset.input).catch(e=>toast(e.message));if(el.dataset.option){S.options[el.dataset.option]=el.value;S.dataset=null;S.preview=null}if(el.dataset.module){el.checked?S.selected.add(el.dataset.module):S.selected.delete(el.dataset.module);questionsView();$('#moduleCount').textContent=S.selected.size}if(el.dataset.direction){S.directions[el.dataset.direction]=el.value;window.OryviaDirectionReview.reset()}if(el.dataset.delta)window.OryviaDirectionReview.editDelta(el);if(el.id==='nativeDirectionReview')window.OryviaDirectionReview.confirm(el.checked);if(el.dataset.filter){S[el.dataset.filter]=el.value;S.page=1;resultsView()}if(el.id==='moduleOutputSelect'){S.moduleTable=el.value;S.view==='results'?resultsView():atlasView()}if(el.id==='projectName')S.name=el.value;if(el.id==='stabilityTop')S.stabilityTop=el.value;if(el.id==='nativeBayesBackend'){S.bayesBackendPreference=['auto','single_trait_eb','mashr'].includes(el.value)?el.value:'auto';runView();window.OryviaAnalysisRoutes?.enhance()};});
document.addEventListener('input',e=>{const el=e.target;if(el.id==='missingTokens')setNativeMissingTokens(el);if(el.dataset.delta)window.OryviaDirectionReview.editDelta(el);if(el.dataset.filter&&el.type==='search'){S[el.dataset.filter]=el.value;clearTimeout(searchTimer);const caret=el.selectionStart;searchTimer=setTimeout(()=>{S.page=1;resultsView();const box=$('[data-filter="filter"]');box.focus();box.setSelectionRange(caret,caret)},180)}if(el.id==='posteriorDelta'||el.id==='posteriorNumber'){let v=Math.max(0,Number(el.value));if(el.id==='posteriorDelta')$('#posteriorNumber').value=v;else{if(v>Number($('#posteriorDelta').max))$('#posteriorDelta').max=v*1.1;$('#posteriorDelta').value=v}$('#posteriorChart').innerHTML=densityPanel(S.normalized[S.activeRecord],v)}});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.plot-point')){e.preventDefault();openRecord(Number(e.target.dataset.record))}});
$('#closeDialog').onclick=()=>$('#dialog').close();
$('#motionToggle').onclick=()=>{$('#motionToggle').textContent=StudioVisuals.toggle()?'恢复动态效果':'暂停动态效果'};
document.addEventListener('change',e=>{const el=e.target;if(el.dataset.editCell){S.editBuffer.set(el.dataset.editCell,{kind:S.editPage.kind,sample_id:el.dataset.sample,column:el.dataset.column,value:el.value});el.style.borderColor='var(--color-accent)';$('#editCount').textContent=S.editBuffer.size}if(el.id==='editMatrixKind')matrixEditor(el.value).catch(e=>toast(e.message))});
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit-page]');if(!b)return;const [dimension,change]=b.dataset.editPage.split(':'),p=S.editPage;matrixEditor(p.kind,p.offset+(dimension==='row'?Number(change)*20:0),p.col_offset+(dimension==='col'?Number(change)*10:0)).catch(e=>toast(e.message))});
async function init(){
  homeView();
  const boot=window.__oryviaBoot||{state:'pending',at:performance.now()};
  let pending=false, attempts=0, timer;
  function update(state){
    boot.state=state;
    dispatchEvent(new Event('oryvia-bootstrap'));
  }
  async function connect(){
    if(pending||boot.state==='ok')return;
    clearTimeout(timer);
    pending=true;
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    try{
      const request=window.OryviaTransport?.fetch||window.fetch.bind(window);
      const response=await request('/api/bootstrap',{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Error('Local service unavailable');
      const payload=await response.json();
      if(!payload?.token)throw Error('Local service is starting');
      S.bootstrap=payload;
      S.token=payload.token;
      $('#connectionStatus').textContent='本地计算服务已连接';
      update('ok');
      removeEventListener('focus',connect);
      removeEventListener('oryvia-retry-bootstrap',connect);
    }catch{
      attempts++;
      update('retrying');
      timer=setTimeout(connect,Math.min(15000,1000*2**Math.min(attempts-1,4)));
    }finally{
      clearTimeout(timeout);
      pending=false;
    }
  }
  addEventListener('oryvia-retry-bootstrap',connect);
  addEventListener('focus',connect);
  await connect();
}
init();window.WorkstationQA={S,FILES,MODULES,normalize,componentsFor,normalCDF};
