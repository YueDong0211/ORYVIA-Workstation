/* One visible analysis workspace. Scientific forms retain their original owners,
   configuration objects, validators and execution handlers. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 title:['分析工作区','分析工作區','Analysis workspace','Espace d’analyse','Espacio de análisis','Analisi-eremua','Espai d’anàlisi'],
 inputs:['输入数据','輸入資料','Inputs','Données','Datos','Datuak','Dades'],
 model:['选择方法','選擇方法','Method','Méthode','Método','Metodoa','Mètode'],
 parameters:['配置与运行','設定及執行','Configure and run','Configurer et lancer','Configurar y ejecutar','Konfiguratu eta exekutatu','Configura i executa'],
 results:['查看结果','檢視結果','Results','Résultats','Resultados','Emaitzak','Resultats'],
 followup:['接续分析','接續分析','Continue analysis','Poursuivre l’analyse','Continuar análisis','Jarraitu analisia','Continua l’anàlisi'],
 source:['本次输入','本次輸入','Analysis inputs','Données de l’analyse','Datos del análisis','Analisiaren datuak','Dades de l’anàlisi'],
 unnamed:['未命名分析','未命名分析','Unnamed analysis','Analyse sans nom','Análisis sin nombre','Izenik gabeko analisia','Anàlisi sense nom'],
 back:['上一步','上一步','Previous','Précédent','Anterior','Aurrekoa','Anterior'],
 next:['下一步','下一步','Next','Suivant','Siguiente','Hurrengoa','Següent'],
 methods:['选择其他后续方法','選擇其他後續方法','Choose another follow-up method','Choisir une autre méthode complémentaire','Elegir otro método complementario','Aukeratu beste jarraipen-metodo bat','Tria un altre mètode complementari'],
 full:['展开完整页面','展開完整頁面','Show full page','Afficher la page complète','Mostrar página completa','Erakutsi orri osoa','Mostra la pàgina completa'],
 fullHelp:['展开该工具的完整页面，保留已选输入和设置；可返回分步工作区继续。','展開此工具的完整頁面，保留所選輸入及設定；可返回分步工作區繼續。','Show this tool’s full page while retaining selected inputs and settings; return to the step-by-step workspace to continue.','Affichez la page complète de cet outil en conservant les données et paramètres sélectionnés ; vous pouvez revenir au parcours guidé.','Muestre la página completa conservando entradas y ajustes; puede volver al espacio paso a paso para continuar.','Erakutsi tresnaren orri osoa hautatutako sarrerak eta ezarpenak mantenduz; itzuli urratsez urratseko eremura jarraitzeko.','Mostra la pàgina completa conservant entrades i ajusts; pots tornar a l’espai pas a pas per continuar.'],
 resume:['返回当前分析工作区','返回目前分析工作區','Return to the current analysis','Revenir à l’analyse actuelle','Volver al análisis actual','Itzuli uneko analisira','Torna a l’anàlisi actual'],
 change:['更换方法','更換方法','Change method','Changer de méthode','Cambiar método','Aldatu metodoa','Canvia el mètode'],
 pending:['运行完成后可查看结果。','執行完成後可檢視結果。','Results appear after a run.','Les résultats apparaissent après le calcul.','Los resultados aparecen al terminar.','Emaitzak exekuzioaren ostean agertzen dira.','Els resultats apareixen en acabar.'],
 changed:['输入已更改。检查新的文件后，确认本次分析使用它们。','輸入已更改。檢查新檔案後，確認本次分析使用這些檔案。','Inputs changed. Review the new files and confirm their use for this analysis.','Les données ont changé. Vérifiez les nouveaux fichiers et confirmez leur utilisation.','Los datos cambiaron. Revise los archivos y confirme su uso.','Datuak aldatu dira. Berrikusi fitxategiak eta berretsi erabilera.','Les dades han canviat. Revisa els fitxers i confirma’n l’ús.'],
 confirm:['确认使用当前输入','確認使用目前輸入','Confirm current inputs','Confirmer les données actuelles','Confirmar datos actuales','Berretsi uneko datuak','Confirma les dades actuals'],
 mismatch:['该数据不属于本工作区。请明确导入所需数据，或返回原分析继续。','該資料不屬於本工作區。請明確匯入所需資料，或返回原分析繼續。','These data belong to another analysis. Import the required data explicitly or return to that analysis.','Ces données appartiennent à une autre analyse. Importez explicitement les données requises.','Estos datos pertenecen a otro análisis. Importe explícitamente los datos necesarios.','Datuak beste analisi batenak dira. Inportatu behar diren datuak berariaz.','Aquestes dades pertanyen a una altra anàlisi. Importa explícitament les dades necessàries.'],
 matrixNeeded:['此方法需要原始材料矩阵；结果表不能替代原始输入。','此方法需要原始材料矩陣；結果表不能取代原始輸入。','This method requires original sample matrices; a result table does not replace them.','Cette méthode exige les matrices originales, pas uniquement les résultats.','Este método necesita matrices originales, no solo resultados.','Metodoak jatorrizko matrizeak behar ditu, ez emaitza-taula soilik.','Aquest mètode requereix matrius originals, no només resultats.'],
 prepareMatrix:['使用本次输入','使用本次輸入','Use this analysis’s inputs','Utiliser les données de cette analyse','Usar los datos de este análisis','Erabili analisi honetako datuak','Utilitza les dades d’aquesta anàlisi'],
 preparingMatrix:['正在准备本次材料矩阵…','正在準備本次材料矩陣…','Preparing these sample matrices…','Préparation des matrices…','Preparando estas matrices…','Matrizeak prestatzen…','Preparant aquestes matrius…'],
 savedMatrixPurpose:['为此方法读取来源分析的材料矩阵，保留已保存结果。','為此方法讀取來源分析的材料矩陣，保留已儲存結果。','Load the source analysis’s sample matrices for this method while retaining saved results.','Chargez les matrices de l’analyse source en conservant les résultats enregistrés.','Cargue las matrices del análisis de origen conservando los resultados guardados.','Kargatu jatorrizko analisiaren matrizeak, gordetako emaitzak mantenduz.','Carrega les matrius de l’anàlisi d’origen conservant els resultats desats.'],
 matrixReady:['已连接本次原始矩阵；选择性状和分析设置后运行。','已連接本次原始矩陣；選擇性狀及分析設定後執行。','Original matrices connected. Choose traits and analysis settings before running.','Matrices originales connectées. Choisissez les caractères et paramètres avant le calcul.','Matrices originales conectadas. Elija caracteres y ajustes antes de ejecutar.','Jatorrizko matrizeak konektatuta. Hautatu ezaugarriak eta ezarpenak exekutatu aurretik.','Matrius originals connectades. Tria els caràcters i els ajustos abans d’executar.'],
 matrixPurpose:['将本次上传的材料矩阵接入此方法，保留关联结果。','將本次上傳的材料矩陣接入此方法，保留關聯結果。','Connect the uploaded sample matrices to this method while retaining association results.','Connectez les matrices chargées à cette méthode en conservant les résultats d’association.','Conecte las matrices cargadas a este método conservando los resultados de asociación.','Konektatu igotako matrizeak metodo honetara, asoziazio-emaitzak mantenduz.','Connecta les matrius pujades a aquest mètode conservant els resultats d’associació.'],
 matrixResponse:['材料矩阵准备未返回有效数据，请重试。','材料矩陣準備未傳回有效資料，請重試。','Matrix preparation returned no valid dataset. Please retry.','La préparation n’a renvoyé aucun jeu de données valide. Réessayez.','La preparación no devolvió datos válidos. Vuelva a intentarlo.','Prestaketak ez du baliozko daturik itzuli. Saiatu berriro.','La preparació no ha retornat dades vàlides. Torna-ho a provar.'],
 populationSource:['来源关联记录','來源關聯記錄','Source association','Association source','Asociación de origen','Jatorrizko asoziazioa','Associació d’origen'],
 populationBackground:['保留来源记录供核对；在下方选择本方法的输入。','保留來源記錄供核對；在下方選擇本方法的輸入。','Source retained for reference; select this method’s inputs below.','Source conservée comme référence ; sélectionnez les données de cette méthode ci-dessous.','Origen conservado como referencia; seleccione las entradas de este método debajo.','Jatorria erreferentzia gisa gordeta; hautatu metodoaren sarrerak behean.','Origen conservat com a referència; selecciona les entrades del mètode a continuació.'],
 populationChanged:['来源分析已切换，请从对应结果重新选择后续方法。','來源分析已切換，請由對應結果重新選擇後續方法。','The source analysis changed. Choose the follow-up method again from its results.','L’analyse source a changé. Choisissez à nouveau la méthode depuis ses résultats.','Cambió el análisis de origen. Elija de nuevo el método desde sus resultados.','Jatorrizko analisia aldatu da. Hautatu berriro metodoa haren emaitzetatik.','Ha canviat l’anàlisi d’origen. Torna a triar el mètode des dels seus resultats.'],
 populationInputsChanged:['当前上传或设置与来源结果不一致。请明确导入所需矩阵，或从当前输入开始新的分析。','目前上傳或設定與來源結果不一致。請明確匯入所需矩陣，或由目前輸入開始新的分析。','Current uploads or settings differ from the source result. Import the required matrices explicitly, or begin a new analysis with the current inputs.','Les fichiers ou paramètres diffèrent du résultat source. Importez les matrices requises ou commencez une nouvelle analyse.','Los archivos o ajustes difieren del resultado de origen. Importe las matrices necesarias o inicie otro análisis.','Fitxategiak edo ezarpenak ez datoz bat jatorrizko emaitzarekin. Inportatu behar diren matrizeak edo hasi beste analisi bat.','Els fitxers o ajustos difereixen del resultat d’origen. Importa les matrius necessàries o inicia una altra anàlisi.'],
 populationDownload:['下载完整关联表','下載完整關聯表','Download full association table','Télécharger la table complète','Descargar tabla completa','Deskargatu asoziazio-taula osoa','Descarrega la taula completa'],
};
const t=k=>words[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
const renderedMarkup=new WeakMap();
function writeMarkup(node,html){if(renderedMarkup.get(node)===html)return false;renderedMarkup.set(node,html);node.innerHTML=html;return true}
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stages=['inputs','model','parameters','results','followup'];
// The population workflow page is the population module's view; the registry route 'population' hosts the GWAS studio.
const POPULATION_PAGE='population-start';
const families={data:['data','intake','sources','reference-library','read-mapping'],analysis:[POPULATION_PAGE,'workflow','questions','run','gwas'],methods:['method-library','research-extensions','environment-structure','phenotype-graph','crossdisciplinary','formula-diy'],results:['results','atlas','genomic','candidate-review','study','figures'],planning:['home','research-hub','biological','exploration','principles','methods','tutorials','guide'],operations:['history','feedback','workstation-status']};
// 'population' is the start-analysis page, which carries its own steps.
const routes=new Set(['data',POPULATION_PAGE,'workflow','questions','run','results','method-library','research-extensions']);
const state={active:false,suspended:false,kind:'population',entry:'standard',model:'GLM',stage:'inputs',panel:'model',owner:null,epoch:0,navigationEpoch:0,route:null,sourceChanged:false,derivedMatrix:null,matrixPreparing:false,matrixError:'',matrixToken:0};
const matrixMethods=new Set(['pair_identifiability','bayesian_gformula','bayesian_joint','bayesian_sparse','conditional_joint','bayesian_causal_forest','spectral_signal','ordinal_association','hap_omnibus','phenotype_validation','gxe_mixed','generalized_kinship','variant_set','multitrait_set','pipeline_validation','nested_stacking','honest_association','calibrated_prediction','bayesian_horseshoe','sparse_calibration','regulatory_network','carrier_comparison','robust_loss','distribution_shift']);
const matrixButtons=['[data-complete-current]','[data-bayes-aligned]','[data-study-current]','[data-signal-current]','[data-rm-current]','[data-ml-causal-dataset]','[data-ml-dataset]'];
const population=()=>window.OryviaPopulation?.state,workflow=()=>window.OryviaWorkflow?.state;
function draftSettings(kind){
 const pick=(value,keys)=>Object.fromEntries(keys.map(key=>[key,value?.[key]]));
 if(kind==='native')return JSON.stringify({...pick(S,['options','directions','deltas','bayesBackendPreference','minCarriers','traitDomain']),selected:[...(S.selected||[])].sort()});
 if(kind==='population')return JSON.stringify(pick(population(),['encoding','ploidy','dosage_field','vcf_filter_policy','reference','custom_reference','trait','maf_min','missing_max','block_size']));
 return JSON.stringify({workflow:pick(workflow(),['domain','direction','unit','assembly','leadRule','leadMarkers','alpha','r2','radius','count']),modules:[...(workflow()?.modules||[])].sort(),advanced:pick(window.OryviaAdvancedWorkflow?.state,['hypothesisUnit','model','encoding','hardcallsConfirmed','parameterMode','pca','pcMode','pcCount','pcPathMax','varianceMode','varianceGrid','h2','kinship','maf','missing','study','contrasts','includeOriginal','declarations','aliases'])});
}
// Capture initial form defaults, not UI filters, catalogue caches or progress.
// Merely opening a blank workflow is not a recoverable analysis; edited
// scientific settings remain recoverable even before an input is uploaded.
const initialDraftSettings=Object.fromEntries(['native','population','workflow'].map(kind=>[kind,draftSettings(kind)]));
function meaningfulDraft(){
 const source=state.kind==='native'?S:state.kind==='workflow'?workflow():population(),owner=state.owner;
 const hasFiles=value=>(Array.isArray(value)?value:Object.values(value||{})).some(Boolean);
 return !!(owner?.dataset_id||owner?.run_id||owner?.workflow_id||source?.dataset||source?.result||source?.job||hasFiles(owner?.files)||hasFiles(source?.files)||String(owner?.name||source?.name||(state.kind==='workflow'?S.name:'')||'').trim()||draftSettings(state.kind)!==initialDraftSettings[state.kind]);
}
const filesKey=files=>JSON.stringify((Array.isArray(files)?files:Object.values(files||{})).map(f=>[f.upload_id||f.source_upload_id||'',f.role||'',f.sha256||'',f.name||f.filename||'']));
function identity(kind=state.kind){if(kind==='native')return String(S.dataset||'');if(kind==='workflow')return filesKey(workflow()?.files);return filesKey(population()?.files)}
function capture(kind=state.kind){const p=population(),w=workflow();return {kind,key:identity(kind),dataset_id:kind==='native'?S.dataset:null,run_id:kind==='native'?S.result?.run_id:null,workflow_id:kind==='workflow'?w?.result?.id:null,name:kind==='population'?p?.name:S.name,files:structuredClone(kind==='population'?p?.files||{}:kind==='workflow'?w?.files||[]:S.files||{}),population_generation:p?.generation,population_files:filesKey(p?.files)}}
function adopt({kind='population',model='GLM',stage='parameters',entry='standard'}={}){if(!['population','workflow','native'].includes(kind)||!['GLM','MLM','FarmCPU','ORYVIA','BATCH'].includes(model))return false;state.active=true;state.suspended=false;state.kind=kind;state.entry=kind==='native'&&entry==='native-direct'?'native-direct':'standard';state.model=model;state.stage=stage;state.owner=kind==='population'?null:capture(kind);state.sourceChanged=false;state.epoch++;return true}
function validOwner(){return !state.owner||identity(state.owner.kind)===state.owner.key}
function samePopulationInputs(){return !state.owner||(state.owner.population_generation===population()?.generation&&state.owner.population_files===filesKey(population()?.files))}
function populationKey(){try{return JSON.stringify(window.OryviaPopulation?.request?.())}catch{return null}}
function matrixSource(){
 if(!state.active&&!state.suspended)return undefined;
 if(state.kind==='native')return validOwner()?{id:state.owner?.dataset_id||S.dataset,p:S.preview}:{id:null,p:null};
 const d=state.derivedMatrix,p=population();
 if(state.kind==='population'&&d&&d.generation===p?.generation&&d.filesKey===filesKey(p?.files)&&d.requestKey===populationKey())return{id:d.dataset_id,p:d.preview};
 return{id:null,p:null};
}
function matrixTarget(){return state.active&&['population','native'].includes(state.kind)&&S.view==='method-library'&&matrixMethods.has(window.OryviaMethodLibrary?.state.method)}
function nativeMatrixRestorable(){return state.kind==='native'&&validOwner()&&!!S.result?.run_id&&state.owner?.run_id===S.result.run_id&&!matrixSource()?.id&&typeof window.OryviaSavedRecords?.ensureNativeInputs==='function'}
async function prepareNativeMatrix(selector=null){
 if(!matrixTarget()||!nativeMatrixRestorable()||state.matrixPreparing||busy())return false;
 const library=window.OryviaMethodLibrary,runId=S.result.run_id,owner=state.owner,token=++state.matrixToken,epoch=state.epoch,navigation=state.navigationEpoch,method=library.state.method,selection=library.state.selectionEpoch,inherited=library.state.entryContext;
 const stable=()=>token===state.matrixToken&&epoch===state.epoch&&navigation===state.navigationEpoch&&matrixTarget()&&method===library.state.method&&selection===library.state.selectionEpoch&&library.state.entryContext===inherited&&!busy();
 const current=()=>stable()&&state.owner===owner&&owner.run_id===S.result?.run_id&&validOwner();
 state.matrixPreparing=true;state.matrixError='';decorate();
 try{
  const loaded=await window.OryviaSavedRecords.ensureNativeInputs(runId,{isCurrent:current});if(!loaded||!stable())return false;
  if(S.result?.run_id!==runId||!S.dataset)throw Error(t('matrixResponse'));
  state.owner=capture('native');state.sourceChanged=false;library.state.entryContext={...(inherited||{}),parent_run_id:runId,workspace_dataset_id:S.dataset};state.matrixPreparing=false;render();
  const root=document.querySelector('#app'),button=selector?root?.querySelector(selector):matrixButtons.map(s=>root?.querySelector(s)).find(Boolean);if(button&&!button.disabled)button.click();
  return true;
 }catch(error){if(stable())state.matrixError=error.message;return false}finally{if(token===state.matrixToken){state.matrixPreparing=false;decorate()}}
}
async function prepareMatrix(){
 if(state.kind==='native')return prepareNativeMatrix();
 if(!matrixTarget()||state.matrixPreparing||busy())return false;
 const inherited=window.OryviaMethodLibrary?.state.entryContext;
 if(inherited?.population_run_id&&(!populationContextValid(inherited)||!window.OryviaPopulation?.continuationContext?.()?.population_inputs_match_result)){state.matrixError=t(populationContextValid(inherited)?'populationInputsChanged':'populationChanged');decorate();return false;}
 const pop=window.OryviaPopulation,library=window.OryviaMethodLibrary;
 let request;try{pop.validate(true);request=structuredClone(pop.request())}catch(error){state.matrixError=error.message;decorate();return false}
 const token=++state.matrixToken,epoch=state.epoch,navigation=state.navigationEpoch,generation=pop.state.generation,sourceKey=JSON.stringify(request),sourceFiles=filesKey(pop.state.files),method=library.state.method,selection=library.state.selectionEpoch;
 const current=()=>token===state.matrixToken&&epoch===state.epoch&&navigation===state.navigationEpoch&&matrixTarget()&&method===library.state.method&&selection===library.state.selectionEpoch&&generation===pop.state.generation&&sourceFiles===filesKey(pop.state.files)&&sourceKey===populationKey()&&!busy()&&(!inherited?.population_run_id||(library.state.entryContext===inherited&&populationContextValid(inherited)&&window.OryviaPopulation?.continuationContext?.()?.population_inputs_match_result));
 state.matrixPreparing=true;state.matrixError='';decorate();
 try{
  const reply=await api('/api/population/continue',{...request,target:'native'});
  if(!current())return false;
  if(reply?.target!=='native'||reply.status!=='ready'||typeof reply.dataset_id!=='string'||!reply.dataset_id||!Array.isArray(reply.preview?.trait_names)||!Array.isArray(reply.preview?.hap_names)||!reply.files?.phenotype?.server_managed||!reply.files?.haplotype?.server_managed)throw Error(t('matrixResponse'));
  state.derivedMatrix={dataset_id:reply.dataset_id,preview:reply.preview,provenance:reply.provenance||{},generation,filesKey:sourceFiles,requestKey:sourceKey};
  state.matrixPreparing=false;render();
  const root=document.querySelector('#app'),button=matrixButtons.map(selector=>root?.querySelector(selector)).find(Boolean);
  if(button&&!button.disabled)button.click();
  return true;
 }catch(error){if(current())state.matrixError=error.message;return false}finally{if(token===state.matrixToken){state.matrixPreparing=false;decorate()}}
}
function busy(){return !!(window.OryviaPopulation?.busy?.()||workflow()?.busy||window.OryviaWorkflow?.hasPendingJob?.()||S.busy||['running','queued'].includes(S.job?.status)||window.OryviaMethodLibrary?.state?.busy)}
function batch(){return state.model==='BATCH'?window.OryviaResearchExtensions?.state:null}
function resultReady(){if(batch())return !!batch().results?.batch_gwas;return state.kind==='native'?!!S.result?.run_id:state.kind==='workflow'?!!workflow()?.result:!!population()?.result}
function context(){if(state.kind==='native'){const id=S.result?.run_id;return id?{parent_run_id:id,workspace_dataset_id:state.owner?.dataset_id}:{workspace_dataset_id:state.owner?.dataset_id}}if(state.kind==='workflow')return workflow()?.result?.id?{workflow_id:workflow().result.id}:null;return window.OryviaPopulation?.continuationContext?.()||null}
function populationContextValid(value){const current=window.OryviaPopulation?.continuationContext?.();return !!current&&current.population_run_id===value?.population_run_id&&current.population_job_epoch===value?.population_job_epoch}
function validateMethodRequest(request){
 if(!state.active||S.view!=='method-library'||!request)return '';
 if(!validOwner())return t('changed');
 const inherited=window.OryviaMethodLibrary?.state.entryContext;if(state.kind==='population'&&inherited?.population_run_id&&!populationContextValid(inherited))return t('populationChanged');
 const owner=state.owner||{},nativeRun=state.kind==='native'?S.result?.run_id:null;
 if(request.dataset_id&&request.dataset_id!==matrixSource()?.id)return t('mismatch');
 if(request.matrix_run_id&&(!nativeRun||request.matrix_run_id!==nativeRun))return t('mismatch');
 if(request.run_id&&(!nativeRun||request.run_id!==nativeRun))return t('mismatch');
 if(request.workflow_id&&(owner.kind!=='workflow'||request.workflow_id!==workflow()?.result?.id))return t('mismatch');
 const saved=request.payload?.saved_result;
 if(saved&&(owner.kind==='native'?saved.run_id!==nativeRun:owner.kind==='workflow'?saved.id!==workflow()?.result?.id:true))return t('mismatch');
 return '';
}
function openMethod(id){if(!window.OryviaMethodLibrary?.openMethod||busy()||!validOwner())return false;state.active=true;state.stage='followup';const opened=window.OryviaMethodLibrary.openMethod(id,context());if(opened&&matrixMethods.has(id)&&nativeMatrixRestorable())state.matrixTask=prepareNativeMatrix();return opened}
function requireOwner(){if(!state.active)return true;const expected=['questions','run','results'].includes(S.view)?'native':S.view==='workflow'?'workflow':state.kind;if(expected===state.kind&&validOwner())return true;state.sourceChanged=true;decorate();return false}
function route(view,stage){state.stage=stage;goto(view)}
function openPopulationResult(source){
 if(busy()||!populationContextValid(source))return false;
 const previous=state.stage;
 state.stage='results';
 if(window.OryviaPopulation?.openResult?.(source.population_run_id,source.population_job_epoch))return true;
 state.stage=previous;
 return false;
}
function openPopulationMethods(){
 const source=window.OryviaPopulation?.continuationContext?.(), library=window.OryviaMethodLibrary;
 if(!source||!library?.state||busy())return false;
 const model=['GLM','MLM','FarmCPU','ORYVIA'].includes(source.population_model)?source.population_model:'GLM';
 adopt({kind:'population',model,stage:'followup'});
 library.state.entryContext=source;
 library.state.query='';
 library.state.filter='all';
 route('method-library','followup');
 return true;
}
function choose(stage){
 if(!stages.includes(stage)||!state.active)return false;
 if(stage==='results'&&!resultReady()&&!population()?.job&&!workflow()?.job&&!S.job)return false;
 if(state.kind==='native'&&state.entry==='native-direct'){
  if(stage==='followup'){state.stage=stage;const library=window.OryviaMethodLibrary;if(library?.state?.method&&library.openMethod)return openMethod(library.state.method);route('method-library',stage);return true}
  route(({inputs:'data',model:'questions',parameters:'run',results:'results'})[stage],stage);return true;
 }
 if(stage==='inputs'){state.stage=stage;if(S.view==='workflow'&&window.OryviaWorkflow?.populationInputIssues?.().length){state.panel='data';decorate();return true}route(POPULATION_PAGE,stage);return true}
 if(stage==='model'){route(POPULATION_PAGE,stage);return true}
 if(stage==='parameters'){
  const model=window.OryviaPopulationMethods?.state?.externalModel||'GLM';
  if(state.kind==='workflow'&&model===state.model&&validOwner()&&samePopulationInputs()){state.panel='model';route(model==='BATCH'?'research-extensions':'workflow',stage);return true}
  if(state.kind==='native'&&model==='ORYVIA'&&validOwner()&&samePopulationInputs()){route(S.preview?'run':'questions',stage);return true}
  if(model==='GLM'){adopt({kind:'population',model,stage});route(POPULATION_PAGE,stage);return true}
  window.OryviaPopulationMethods?.enterModel?.(model);return true;
 }
 if(stage==='results'){
  if(state.kind==='population'&&openPopulationResult(context()))return true;
  route(batch()?'research-extensions':state.kind==='native'?'results':state.kind==='workflow'?'workflow':POPULATION_PAGE,stage);return true;
 }
 if(stage==='followup'){if(state.kind==='population'&&openPopulationMethods())return true;route(POPULATION_PAGE,stage);return true}
 return false;
}
function focusPanel(panel){if(!state.active||S.view!=='workflow')return false;state.stage=panel==='data'?'inputs':'parameters';state.panel=panel==='outputs'?'supplement':panel;decorate();const target=document.querySelector('[data-wf-step="'+state.panel+'"]');target?.focus?.({preventScroll:true});return true}
function show(node,visible){if(!node)return;if(!node.hasAttribute('data-workspace-original-hidden'))node.setAttribute('data-workspace-original-hidden',node.hidden?'1':'0');node.hidden=!visible}
function resetHidden(root){root?.querySelectorAll('[data-workspace-original-hidden]').forEach(node=>{node.hidden=node.getAttribute('data-workspace-original-hidden')==='1';node.removeAttribute('data-workspace-original-hidden')})}
function applyStage(root){
 resetHidden(root);
 if(S.view===POPULATION_PAGE){
  const direct=root.querySelector('.pop-direct'),heading=root.querySelector('.pop-heading');
  if(direct){
   // The direct page owns its input, run and result sections as one surface.
   show(heading?.firstElementChild,false);
   return;
  }
  for(const [selector,allowed] of [['#population-inputs',['inputs']],['#population-models',['model','parameters']],['#population-results',['results']],['#population-methods',['followup']]])show(root.querySelector(selector),allowed.includes(state.stage));
  // Input/upload errors belong to the current step, even before any run exists.
  // Keep a previous run's progress out of that input error surface.
  const runState=root.querySelector('#population-run-state'),showProgress=['parameters','results'].includes(state.stage);
  show(runState,showProgress||!!runState?.querySelector('.pop-error'));
  show(runState?.querySelector('.pop-progress'),showProgress);
  show(root.querySelector('[data-pop-primary-methods]'),state.stage==='model');show(root.querySelector('[data-pop-supporting-tools]'),state.stage==='model');
  show(root.querySelector('.pop-local-model'),state.stage==='parameters'&&window.OryviaPopulationMethods?.selected());
  show(heading,false);show(root.querySelector('.pop-step-nav'),false);
 }else if(S.view==='workflow'){
  const content=root.querySelector('.general-workflow');if(!content)return;
  show(content.querySelector('.gw-head'),false);show(content.querySelector('.gw-domain'),false);
  for(const node of content.querySelectorAll('[data-wf-step]'))show(node,state.stage==='parameters'?node.dataset.wfStep===state.panel:state.stage==='inputs'&&node.dataset.wfStep==='data');
  show(content.querySelector('#wfSteps'),state.stage==='parameters');
  content.querySelectorAll('[data-wf-jump]').forEach(button=>{if(button.dataset.wfJump===state.panel)button.setAttribute('aria-current','step');else button.removeAttribute('aria-current')});
  show(content.querySelector('#workflowStudy'),state.stage==='parameters'&&state.panel==='traits');
  show(content.querySelector('#wfAssembly')?.closest('.gw-panel'),state.stage==='parameters'&&state.panel==='reference');
  for(const node of content.querySelectorAll('#workflowResults,#workflowContinue,[data-robustness-anchor],#savedResultContext'))show(node,state.stage==='results');
 }else if(S.view==='research-extensions'&&batch()){
  for(const selector of ['.rx-head','.rx-tabs','.rx-intro'])show(root.querySelector(selector),false);
  for(const selector of ['.rx-inputs','.rx-saved'])show(root.querySelector(selector),state.stage==='parameters');
  for(const selector of ['.rx-output','.rx-empty'])show(root.querySelector(selector),state.stage==='results');
 }else if(S.view==='data'||S.view==='questions'||S.view==='run'||S.view==='results'){
  const head=root.querySelector('.page-head'),actions=head?.querySelector('.row');
  if(S.view==='results'&&actions){show(head,true);for(const node of head.children)show(node,node===actions)}
  else show(head,false);
  show(root.querySelector('.run-flow'),false)
 }
 if(S.view==='method-library'){
  show(root.querySelector('.ml-header'),false);
  show(root.querySelector('.ml-catalog'),state.entry==='native-direct'||state.kind==='population'&&populationContextValid(window.OryviaMethodLibrary?.state.entryContext));
  const bad=!matrixSource()?.id||!validOwner();
  for(const selector of matrixButtons){const b=root.querySelector(selector);if(!b)continue;
   if(bad||state.matrixPreparing){b.disabled=state.matrixPreparing||!nativeMatrixRestorable();b.title=t(state.matrixPreparing?'preparingMatrix':'matrixNeeded')}
   if(!b.dataset.workspaceNativeMatrix){b.dataset.workspaceNativeMatrix='1';b.addEventListener('click',event=>{if(!matrixSource()?.id&&nativeMatrixRestorable()){event.preventDefault();event.stopImmediatePropagation();state.matrixTask=prepareNativeMatrix(selector)}},true)}
  }
  const posterior=root.querySelector('[data-ml-current]');if(posterior&&(state.kind!=='native'||!validOwner())){posterior.disabled=true;posterior.title=t('matrixNeeded')}
 }
 if(state.kind==='population'&&S.view==='method-library'){const inherited=window.OryviaMethodLibrary?.state.entryContext;if(inherited?.population_run_id&&!populationContextValid(inherited)){const run=root.querySelector('[data-ml-run]');if(run)run.disabled=true;}}
 if(state.sourceChanged)for(const selector of ['#wfRun','[data-action="start"]','[data-ml-run]']){const b=root.querySelector(selector);if(b)b.disabled=true}
}
function populationMethodSource(){
 const source=window.OryviaMethodLibrary?.state.entryContext;
 return state.kind==='population'&&S.view==='method-library'&&source?.population_run_id?source:null;
}
function header(){const inherited=populationMethodSource(),name=inherited?(inherited.population_source_name||inherited.population_run_id):state.kind==='population'?population()?.name:state.owner?.name||S.name,model=state.kind==='workflow'&&state.model!=='BATCH'?window.OryviaAdvancedWorkflow?.state.model:state.model;return '<header class="analysis-workspace-head"><div><p>'+e(t('title'))+'</p><h1>'+e(name||t('unnamed'))+'</h1></div><div class="analysis-workspace-context"><span>'+e(model||'')+'</span>'+(S.view==='method-library'&&state.stage==='followup'?'<button type="button" data-workspace-methods>'+e(t('methods'))+'</button>':'')+'<button type="button" data-workspace-full title="'+e(t('fullHelp'))+'" aria-description="'+e(t('fullHelp'))+'">'+e(t('full'))+'</button></div></header><nav aria-label="'+e(t('title'))+'" class="analysis-workspace-steps">'+stages.map((stage,i)=>'<button type="button" data-workspace-step="'+stage+'"'+(state.stage===stage?' aria-current="step"':'')+(stage==='results'&&!resultReady()&&!population()?.job&&!workflow()?.job&&!S.job?' disabled':'')+'><span>'+(i+1)+'</span>'+e(t(stage))+'</button>').join('')+'</nav>'+sourceMarkup()}
function populationSourceMarkup(){
 const c=populationMethodSource();if(!c)return '';
 const current=populationContextValid(c),valid=typeof c.population_run_id==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(c.population_run_id);
 return '<section class="analysis-workspace-source" data-population-continuation><strong>'+e(t('populationSource'))+' · '+e(c.population_source_name||c.population_run_id)+'</strong><p>'+e(c.population_model||'')+' · <code>'+e(c.population_run_id)+'</code>'+(c.population_reference_label?' · '+e(c.population_reference_label):'')+(c.population_result_trait?' · '+e(c.population_result_trait):'')+'</p><p role="status">'+e(t(current?'populationBackground':'populationChanged'))+'</p><div><button type="button" data-workspace-population-result '+(!current?'disabled':'')+'>'+e(t('results'))+'</button>'+(current&&valid?'<a download href="/api/population/download/'+encodeURIComponent(c.population_run_id)+'/association.tsv">'+e(t('populationDownload'))+'</a>':'')+'</div></section>';
}
function sourceMarkup(){const source=state.kind==='native'?S:state.kind==='workflow'?workflow():population(),files=populationMethodSource()?{}:state.owner?.files||source?.files||{},names=(Array.isArray(files)?files:Object.values(files)).filter(Boolean).map(f=>f.original_name||f.name||f.filename).filter(Boolean);return (names.length?'<div class="analysis-workspace-source"><span>'+e(t('source'))+'</span><p>'+names.map(e).join(' · ')+'</p></div>':'')+populationSourceMarkup()+(matrixTarget()?'<div class="analysis-workspace-matrix"><p role="status">'+e(t(matrixSource()?.id?'matrixReady':state.kind==='native'?'savedMatrixPurpose':'matrixPurpose'))+'</p>'+(!matrixSource()?.id?'<button type="button" class="button" data-workspace-matrix '+(state.matrixPreparing||busy()?'disabled':'')+'>'+e(t(state.matrixPreparing?'preparingMatrix':'prepareMatrix'))+'</button>':'')+(state.matrixError?'<p role="alert" class="analysis-workspace-error">'+e(state.matrixError)+'</p>':'')+'</div>':'')+(state.sourceChanged?'<div class="analysis-workspace-error" role="alert">'+e(t('changed'))+' <button type="button" data-workspace-confirm>'+e(t('confirm'))+'</button></div>':'')}
function footer(){const i=stages.indexOf(state.stage),next=i===0?'model':i===1?'parameters':i===2&&resultReady()?'results':i===3?'followup':null;return '<footer class="analysis-workspace-footer">'+(i?'<button type="button" data-workspace-step="'+stages[i-1]+'">'+e(t('back'))+'</button>':'<span></span>')+(S.view==='questions'?'<button type="button" data-workspace-native="run">'+e(OryviaRoutes.name('run'))+'</button>':S.view==='run'?'<button type="button" data-workspace-native="questions">'+e(OryviaRoutes.name('questions'))+'</button>':'')+(next?'<button type="button" class="button primary" data-workspace-step="'+next+'">'+e(t(next))+'</button>':'')+'</footer>'}
let positionedStepNav=null,positionedStepStage=null,positionedStepLeft=0;
function captureStepNavigation(){if(positionedStepNav?.isConnected)positionedStepLeft=positionedStepNav.scrollLeft||0}
function revealCurrentStep(root){const nav=root.querySelector('.analysis-workspace-steps'),current=nav?.querySelector('[aria-current="step"]');if(!nav||!current)return;const stage=current.dataset.workspaceStep;if(nav===positionedStepNav&&stage===positionedStepStage)return;const retained=positionedStepNav&&stage===positionedStepStage?positionedStepLeft:undefined;positionedStepNav=nav;positionedStepStage=stage;nav.addEventListener('scroll',()=>{if(nav===positionedStepNav&&nav.isConnected)positionedStepLeft=nav.scrollLeft||0},{passive:true});if(retained!==undefined){nav.scrollLeft=retained;positionedStepLeft=nav.scrollLeft||0;return}positionedStepLeft=0;const bounds=nav.getBoundingClientRect?.(),button=current.getBoundingClientRect?.(),width=nav.clientWidth;if(!bounds||!button||!width||nav.scrollWidth<=width)return;let left=nav.scrollLeft||0;if(button.left<bounds.left)left-=bounds.left-button.left+8;else if(button.right>bounds.right)left+=button.right-bounds.right+8;nav.scrollLeft=Math.max(0,Math.min(left,nav.scrollWidth-width));positionedStepLeft=nav.scrollLeft||0}
function bind(root){root.querySelectorAll('[data-workspace-step]').forEach(b=>b.onclick=()=>choose(b.dataset.workspaceStep));root.querySelectorAll('[data-workspace-native]').forEach(b=>b.onclick=()=>route(b.dataset.workspaceNative,'parameters'));const sourceResult=root.querySelector('[data-workspace-population-result]');if(sourceResult)sourceResult.onclick=()=>openPopulationResult(window.OryviaMethodLibrary?.state.entryContext);const matrix=root.querySelector('[data-workspace-matrix]');if(matrix)matrix.onclick=prepareMatrix;const methods=root.querySelector('[data-workspace-methods]');if(methods)methods.onclick=()=>choose('followup');const full=root.querySelector('[data-workspace-full]');if(full)full.onclick=leave;const confirm=root.querySelector('[data-workspace-confirm]');if(confirm)confirm.onclick=()=>{if(busy())return;state.owner=capture(state.kind);state.sourceChanged=false;render()}}
function resume(){state.active=true;state.suspended=false;const view=state.stage==='followup'&&window.OryviaMethodLibrary?.state.method?'method-library':state.kind==='native'?(state.entry==='native-direct'?({inputs:'data',model:'questions',parameters:'run',results:'results',followup:'method-library'})[state.stage]:(state.stage==='results'?'results':'run')):state.kind==='workflow'?(batch()?'research-extensions':'workflow'):POPULATION_PAGE;route(view,state.stage);return true}
function returnBar(app){if((!state.owner&&!state.suspended)||!meaningfulDraft()){app.querySelector(':scope > .analysis-workspace-return')?.remove();return;}let bar=app.querySelector(':scope > .analysis-workspace-return');if(!bar){bar=document.createElement('div');bar.className='analysis-workspace-return';bar.setAttribute('data-no-i18n','');app.prepend(bar)}const name=state.owner?.name||(state.kind==='population'?population()?.name:S.name);const html='<button type="button" data-workspace-resume>← '+e(t('resume'))+'</button><span>'+e(name||t('unnamed'))+' · '+e(state.model)+'</span>';writeMarkup(bar,html);bar.querySelector('[data-workspace-resume]').onclick=resume}
let decorating=false,scheduled=false;
function decorate(){
  if(decorating||typeof S==='undefined')return;
  captureStepNavigation();
 if(!state.active&&S.view===POPULATION_PAGE&&!state.suspended)adopt({kind:'population',model:window.OryviaPopulationMethods?.state.externalModel||'GLM',stage:'inputs'});
 const app=document.querySelector('#app');if(!app||!app.firstChild)return;
 app.dataset.workspaceFamily=Object.keys(families).find(key=>families[key].includes(S.view))||'other';
 if(!state.active||!routes.has(S.view)){returnBar(app);return}
 decorating=true;
 try{
  app.querySelector(':scope > .analysis-workspace-return')?.remove();
  state.route=S.view;state.sourceChanged=!validOwner();
  let shell=app.querySelector(':scope > .analysis-workspace'),content;
  if(!shell){shell=document.createElement('section');shell.className='analysis-workspace';content=document.createElement('div');content.className='analysis-workspace-content';while(app.firstChild)content.appendChild(app.firstChild);shell.appendChild(content);app.appendChild(shell)}else content=shell.querySelector('.analysis-workspace-content');
  shell.dataset.stage=state.stage;shell.dataset.route=S.view;
  let top=shell.querySelector('.analysis-workspace-chrome');if(!top){top=document.createElement('div');top.className='analysis-workspace-chrome';top.setAttribute('data-no-i18n','');shell.prepend(top)}
  const html=header();writeMarkup(top,html);
  let bottom=shell.querySelector('.analysis-workspace-controls');if(!bottom){bottom=document.createElement('div');bottom.className='analysis-workspace-controls';bottom.setAttribute('data-no-i18n','');shell.appendChild(bottom)}const foot=footer();writeMarkup(bottom,foot);
  applyStage(content);bind(shell);revealCurrentStep(shell);
 }finally{decorating=false}
}
function schedule(){if(scheduled||decorating)return;scheduled=true;queueMicrotask(()=>{scheduled=false;decorate()})}
function syncProjectName(event){
 if(!event.target?.hasAttribute?.('data-project-name')||!state.active||state.kind==='population'||!routes.has(S.view)||!validOwner())return;
 // A name is editable session metadata, not a new dataset or a saved-result rename.
 if(state.owner)state.owner.name=S.name;
 schedule();
}
function leave(){state.active=false;state.suspended=true;state.epoch++;const app=document.querySelector('#app'),shell=app?.querySelector(':scope > .analysis-workspace'),content=shell?.querySelector('.analysis-workspace-content');if(content){resetHidden(content);const nodes=[...content.childNodes];shell.remove();app.append(...nodes)}if(app)returnBar(app)}
const originalRender=render;render=function(...args){captureStepNavigation();const result=originalRender.apply(this,args);decorate();return result};
const originalGoto=goto;goto=function(view,...args){if(view!==S.view)state.navigationEpoch++;if(state.active&&((view==='method-library'&&state.stage!=='followup'&&!meaningfulDraft())||!routes.has(view)||(['questions','run','results'].includes(view)&&state.kind!=='native')||(view==='data'&&!(state.kind==='native'&&state.entry==='native-direct'))||(view==='workflow'&&state.kind!=='workflow')))state.active=false;if(state.active){if(view==='method-library')state.stage='followup';else if(view==='data')state.stage='inputs';else if(view==='questions'||view==='run')state.stage=state.entry==='native-direct'&&view==='questions'?'model':'parameters';else if(view==='results')state.stage='results'}return originalGoto.call(this,view,...args)};
window.OryviaAnalysisWorkspace={state,adopt,choose,openMethod,openPopulationMethods,context,populationContextValid,validateMethodRequest,validOwner,requireOwner,samePopulationInputs,identity,capture,decorate,focusPanel,leave,resume,matrixSource,prepareMatrix,prepareNativeMatrix,nativeMatrixRestorable,t,families,translations:words};
const app=document.querySelector('#app');if(app&&typeof MutationObserver==='function')new MutationObserver(schedule).observe(app,{childList:true,subtree:true});
window.addEventListener('oryvia-language-changed',schedule);
window.addEventListener('input',syncProjectName);
window.addEventListener('change',syncProjectName);
decorate();
})();
