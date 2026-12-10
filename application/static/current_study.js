/* Public study workspace uses uploaded data or labelled synthetic examples. */
(()=>{'use strict';
 const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const copy={
  title:(globalThis.OryviaRoutes?.names('study')||[]),
  intro:['上传数据或载入合成示例，计算并查看你的结果。','上傳資料或載入合成範例，計算並查看你的結果。','Upload data or load a synthetic example to calculate and review your results.','Importez vos données ou un exemple synthétique pour calculer et examiner les résultats.','Importe datos o un ejemplo sintético para calcular y revisar los resultados.','Inportau datuak edo kargau adibide sintetikoa emaitzak kalkuletako eta aztertzeko.','Importeu dades o un exemple sintètic per calcular i revisar els resultats.'],
  data:['选择数据','選擇資料','Choose data','Choisir les données','Elegir datos','Aukeratu datuak','Tria les dades'],
  example:['载入示例','載入範例','Load example','Charger un exemple','Cargar ejemplo','Kargau adibidea','Carrega un exemple']
 };
 Object.assign(copy,{
  intro:['从已载入的数据继续，或打开一份保存的分析。','從已載入的資料繼續，或開啟一份儲存的分析。','Continue from loaded data or open a saved analysis.','Poursuivez avec les données chargées ou ouvrez une analyse enregistrée.','Continúe con los datos cargados o abra un análisis guardado.','Jarraitu kargatutako datuekin edo zabaldu gordetako analisia.','Continueu amb les dades carregades o obriu una anàlisi desada.'],
  history:['打开分析记录','開啟分析紀錄','Open analysis history','Ouvrir l’historique des analyses','Abrir el historial de análisis','Ireki azterketen historia','Obre l’historial d’anàlisis'],
  inputs:['当前输入','目前輸入','Loaded inputs','Données chargées','Datos cargados','Kargatutako datuak','Dades carregades'],
  outputs:['已打开的结果','已開啟的結果','Open results','Résultats ouverts','Resultados abiertos','Zabalik dagozan emaitzak','Resultats oberts'],
  identifier:['来源编号','來源編號','Source identifier','Identifiant de source','Identificador de origen','Iturriaren identifikatzailea','Identificador d’origen'],
  native:['单倍型与表型矩阵','單倍型與表現型矩陣','Haplotype–phenotype matrices','Matrices haplotypes–phénotypes','Matrices haplotipo–fenotipo','Haplotipo–fenotipo matrizeak','Matrius haplotip–fenotip'],
  workflow:['基因型关联流程','基因型關聯流程','Genotype association workflow','Analyse d’association génotypique','Flujo de asociación genotípica','Genotipo-asoziazinoaren fluxua','Flux d’associació genotípica'],
  gwas:['已有 GWAS 结果','既有 GWAS 結果','Imported GWAS results','Résultats GWAS importés','Resultados GWAS importados','Inportatutako GWAS emaitzak','Resultats GWAS importats'],
  ready:['可继续','可繼續','Ready to continue','Prêt à poursuivre','Listo para continuar','Jarraitzeko prest','A punt per continuar'],
  pending:['待核对输入','待核對輸入','Review inputs','Vérifier les données','Revisar datos','Berrikusi sarrerak','Revisa les dades'],
  files:['个文件','個檔案','files','fichiers','archivos','fitxategi','fitxers'],
  records:['条记录','筆記錄','records','enregistrements','registros','erregistro','registres'],
  review:['检查数据','檢查資料','Review data','Vérifier les données','Revisar datos','Berrikusi datuak','Revisa les dades'],
  open:['查看结果','查看結果','View results','Voir les résultats','Ver resultados','Ikusi emaitzak','Veure resultats'],
  posterior:['后验效应','後驗效應','Posterior effects','Effets a posteriori','Efectos posteriores','Posterior efektuak','Efectes posteriors'],
  association:['关联结果','關聯結果','Association results','Résultats d’association','Resultados de asociación','Asoziazinoaren emaitzak','Resultats d’associació'],
  compare:['比较效应与排名范围','比較效應及排名範圍','Compare effects and rank ranges','Comparer effets et plages de rang','Comparar efectos e intervalos de rango','Alderatu efektuak eta sailkapen-tarteak','Compara efectes i intervals de rang'],
  candidates:['审阅候选','審閱候選','Review candidates','Examiner les candidats','Revisar candidatos','Berrikusi hautagaiak','Revisa candidats'],
  emptyInputs:['选择表型和基因型，或导入已有的关联结果。','選擇表現型及基因型，或匯入既有的關聯結果。','Choose phenotype and genotype data, or import association results.','Choisissez des données phénotypiques et génotypiques, ou importez des résultats d’association.','Seleccione fenotipos y genotipos, o importe resultados de asociación.','Aukeratu fenotipo eta genotipo datuak, edo inportau asoziazio-emaitzak.','Trieu fenotips i genotips, o importeu resultats d’associació.'],
  emptyResults:['尚未打开分析结果。完成计算后，结果会显示在这里。','尚未開啟分析結果。完成計算後，結果會顯示於此。','No analysis result is open. Completed results appear here.','Aucun résultat ouvert. Les résultats apparaîtront ici après le calcul.','No hay resultados abiertos. Los resultados aparecerán aquí al terminar el cálculo.','Ez dago analisi-emaitzarik zabalik. Kalkulua amaitzean hemen agertuko dira.','No hi ha resultats oberts. Apareixeran aquí en acabar el càlcul.'],
  steps:['数据 → 关联 → 效应 → 解释','資料 → 關聯 → 效應 → 解釋','Data → Association → Effects → Interpretation','Données → Association → Effets → Interprétation','Datos → Asociación → Efectos → Interpretación','Datuak → Asoziazinoa → Efektuak → Interpretazinoa','Dades → Associació → Efectes → Interpretació']
 });
 const t=k=>copy[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function snapshot(){
  const s=typeof S==='undefined'?{}:S,w=window.OryviaWorkflow?.state||{},g=window.OryviaGwas?.state||{},inputs=[],outputs=[];
  const count=a=>Array.isArray(a)?a.length:0;
  if(s.dataset||Object.keys(s.files||{}).length)inputs.push({kind:'native',route:'data',id:s.dataset||'',ready:!!s.dataset,count:Object.keys(s.files||{}).length});
  if(w.files?.length)inputs.push({kind:'workflow',route:'workflow',id:'',ready:window.OryviaWorkflow?.hasCore?.()===true,count:w.files.length});
  if(g.text||g.result)inputs.push({kind:'gwas',route:'gwas',id:g.result?.id||'',ready:!!g.result&&!g.dirty,count:count(g.result?.rows),unit:'records'});
  if(s.result?.run_id)outputs.push({kind:'native',route:'results',id:s.result.run_id,count:count(s.result.patterns),posterior:!!s.result.components?.length});
  if(w.result&&(w.result.id||w.result.workflow_id))outputs.push({kind:'workflow',route:'workflow',id:w.result.id||w.result.workflow_id,count:count(w.result.normalized?.rows),posterior:!!w.result.posterior?.rows?.length});
  if(g.result?.id)outputs.push({kind:'gwas',route:'gwas',id:g.result.id,count:count(g.result.rows),posterior:!!g.posterior?.rows?.length});
  return{inputs,outputs};
 }
 const button=(route,key,primary=false)=>`<button class="button ${primary?'primary':''}" data-view="${route}">${e(t(key))}<span aria-hidden="true"> →</span></button>`;
 function render(){
  const {inputs,outputs}=snapshot();
  const rows=(items,isResult)=>items.map(x=>`<article class="study-overview-row"><div><span class="study-overview-state">${e(t(isResult?(x.posterior?'posterior':'association'):(x.ready?'ready':'pending')))}</span><h3>${e(t(x.kind))}</h3><p>${x.count} ${e(t(isResult?'records':x.unit||'files'))}</p>${x.id?`<details class="study-overview-source"><summary>${e(t('identifier'))}</summary><code>${e(x.id)}</code></details>`:''}</div>${button(x.route,isResult?'open':'review')}</article>`).join('');
  document.querySelector('#app').innerHTML=`<section class="study-overview" data-no-i18n><header class="study-overview-heading"><div><h1>${e(t('title'))}</h1><p>${e(t('intro'))}</p></div><div class="study-overview-actions">${button('sources','data',true)}${button('history','history')}</div></header><p class="study-overview-path">${e(t('steps'))}</p><div class="study-overview-columns"><section class="study-overview-section"><h2>${e(t('inputs'))}</h2>${inputs.length?rows(inputs,false):`<p class="study-overview-empty">${e(t('emptyInputs'))}</p>`}</section><section class="study-overview-section"><h2>${e(t('outputs'))}</h2>${outputs.length?rows(outputs,true):`<p class="study-overview-empty">${e(t('emptyResults'))}</p>`}</section></div>${outputs.length?`<footer class="study-overview-actions">${button('candidate-review','candidates')}${outputs.some(x=>x.posterior)?button('crossdisciplinary','compare'):''}</footer>`:''}</section>`;
 }
 window.OryviaCurrentStudy={state:{tab:'ranking',biology:'15',data:null},render,paint:render,snapshot,t};
})();
