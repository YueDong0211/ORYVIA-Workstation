/* Independent reference measurements, calibrated on blanks. */
(()=> {
'use strict';
const method='reference_noise_filter';
const labels={
 'zh-Hans':['导入配对测量','每行填写一个主读数和对应参照。参照可来自同步通道，或检测时可取得的同板、同批独立空白。拟合、选模、校准与测试各用独立组。','主读数单位','参照通道的默认单位','采集协议和独立组的定义','检测方向','正向','负向','双向','单组错误率 α','标样允许的相对恢复误差（有 guard 时填写）','显示弱信号的 asinh 视图','选择 CSV 或 TSV','载入读数','表头模板','已载入','所选方法','校准空白组','已获得检出判断的目标组','原始与净读数','原单位','弱信号视图','原始读数 →','净读数 ↑','横、纵轴用相同刻度，对角线表示读数没有改变。','测试读数','空白','样本','保留原值','固定比例扣除','空白回归','单位响应滤波'],
 'zh-Hant':['匯入配對量測','每列填寫一個主讀數與對應參照。參照可取自同步通道，或檢測時可取得的同板、同批獨立空白。擬合、選模、校準與測試各用獨立組。','主讀數單位','參照通道的預設單位','量測協議和獨立組定義','檢測方向','正向','負向','雙向','單組錯誤率 α','標準樣品相對恢復誤差上限（有 guard 時填寫）','顯示弱訊號的 asinh 視圖','選取 CSV 或 TSV','載入讀數','標頭範本','已載入','所選方法','校準空白組','可判定的目標組','原始與淨讀數','原單位','弱訊號視圖','原始讀數 →','淨讀數 ↑','橫縱軸使用相同刻度，對角線代表讀數未改變。','測試讀數','空白','樣品','保留原值','固定比例扣除','空白迴歸','單位響應濾波'],
 en:['Import paired readings','Pair each primary reading with a concurrent reference channel or an independent blank from the same plate or batch available at detection. Use separate groups for fitting, selection, calibration and testing.','Primary unit','Default reference unit','Acquisition protocol and independent group definition','Detection direction','Positive','Negative','Two-sided','Per-group error rate α','Relative recovery error limit (required with guard pairs)','Show asinh view for weak signals','Select CSV or TSV','Load readings','Column template','Loaded','Selected method','Calibration blank groups','Test groups with a decision','Raw and net measurements','Original units','Weak-signal view','Raw reading →','Net reading ↑','Both axes have the same scale. The diagonal denotes an unchanged reading.','Test readings','Blank','Sample','Keep original','Fixed subtraction','Blank regression','Unit-response filter'],
 fr:['Importer les mesures appariées','Associez chaque mesure à un canal simultané ou à un blanc indépendant de la même plaque ou du même lot, disponible au moment du test. Séparez les groupes d’ajustement, de sélection, de calibrage et de test.','Unité primaire','Unité de référence','Protocole et groupes indépendants','Direction','Positive','Négative','Bilatérale','Taux par groupe α','Erreur relative admissible (groupes guard)','Vue asinh des signaux faibles','Choisir CSV ou TSV','Charger','En-têtes','Chargé','Méthode retenue','Groupes de blancs','Groupes évaluables','Mesures brutes et nettes','Unités originales','Signaux faibles','Mesure brute →','Mesure nette ↑','Les axes partagent la même échelle. La diagonale représente les mesures inchangées.','Mesures test','Blanc','Échantillon','Valeur brute','Soustraction fixe','Régression sur blancs','Gain unitaire'],
 es:['Importar mediciones pareadas','Empareje cada lectura con un canal simultáneo o un blanco independiente de la misma placa o lote disponible al medir. Use grupos distintos para ajuste, selección, calibración y prueba.','Unidad principal','Unidad de referencia','Protocolo y grupos independientes','Dirección','Positiva','Negativa','Bilateral','Tasa por grupo α','Error relativo admisible (grupos guard)','Vista asinh para señales débiles','Elegir CSV o TSV','Cargar','Cabeceras','Cargado','Método elegido','Grupos de blancos','Grupos evaluables','Lecturas originales y netas','Unidades originales','Señales débiles','Lectura original →','Lectura neta ↑','Los ejes comparten escala. La diagonal indica una lectura sin cambios.','Lecturas de prueba','Blanco','Muestra','Valor original','Resta fija','Regresión de blancos','Ganancia unitaria'],
 ca:['Importa mesures aparellades','Aparelleu cada lectura amb un canal simultani o un blanc independent de la mateixa placa o lot disponible en el moment de mesurar. Separeu els grups d’ajust, selecció, calibratge i prova.','Unitat principal','Unitat de referència','Protocol i grups independents','Direcció','Positiva','Negativa','Bilateral','Taxa per grup α','Error relatiu admissible (grups guard)','Vista asinh de senyals febles','Tria CSV o TSV','Carrega','Capçaleres','Carregat','Mètode triat','Grups de blancs','Grups avaluables','Lectures originals i netes','Unitats originals','Senyals febles','Lectura original →','Lectura neta ↑','Els eixos comparteixen escala. La diagonal indica una lectura sense canvis.','Lectures de prova','Blanc','Mostra','Valor original','Resta fixa','Regressió de blancs','Guany unitari'],
 'eu-BI':['Inportatu neurketa parekatuak','Parekatu irakurketa nagusi bakoitza aldibereko erreferentzia-kanal batekin, edo neurketan eskuragarri dagoen plaka edo lote bereko zuri independente batekin. Erabili talde bereiziak doitzeko, hautatzeko, kalibratzeko eta probatzeko.','Unitate nagusia','Erreferentzia unitatea','Protokoloa eta talde independenteak','Norabidea','Positiboa','Negatiboa','Bi aldekoa','Taldeko tasa α','Errore erlatiboaren muga (guard taldeak)','Seinale ahulen asinh ikuspegia','Hautatu CSV edo TSV','Kargatu','Goiburuak','Kargatuta','Hautatutako metodoa','Kalibrazio taldeak','Ebaluatutako taldeak','Neurketa gordina eta garbia','Jatorrizko unitateak','Seinale ahulak','Neurketa gordina →','Neurketa garbia ↑','Bi ardatzek eskala bera dute. Diagonalean irakurketa ez da aldatu.','Probako irakurketak','Zuria','Lagina','Jatorrizkoa','Kenketa finkoa','Zurien erregresioa','Irabazi unitarioa']
};
const transferText={
 'zh-Hans':['接续方差关联','实测原值','校正净值','下载表型并打开 vGWAS','导出全部测试样本，保留独立组。下一步按编号上传实测分型。','编号或数值不能无损导入；精确读数可在结果 JSON 中查看。'],
 'zh-Hant':['接續變異關聯','原始讀數','校正淨值','下載表型並開啟 vGWAS','匯出全部測試樣本並保留獨立組，下一步按編號上傳分型。','編號或數值無法無損匯入；完整資料見結果 JSON。'],
 en:['Continue to variance association','Original reading','Corrected net reading','Download phenotype and open vGWAS','All test samples and independent groups are retained. Supply matching measured genotypes next.','Some identifiers or values cannot be transferred without loss. Exact records are available in the result JSON.'],
 fr:['Étudier la variance','Mesure brute','Mesure nette','Télécharger le phénotype et ouvrir vGWAS','Tous les échantillons de test et leurs groupes sont conservés. Ajoutez les génotypes mesurés.','Identifiant ou mesure incompatible. Voir le JSON pour les valeurs exactes.'],
 es:['Analizar la varianza','Lectura original','Lectura neta','Descargar fenotipo y abrir vGWAS','Se conservan las muestras de prueba y sus grupos. Añada los genotipos medidos.','Identificador o medida incompatible. Consulte los valores exactos en JSON.'],
 ca:['Analitza la variància','Lectura original','Lectura neta','Descarrega el fenotip i obre vGWAS','Es conserven totes les mostres de prova i els grups. Afegiu els genotips mesurats.','Identificador o mesura incompatible. Consulteu el JSON.'],
 'eu-BI':['Bariantza aztertu','Jatorrizko irakurketa','Irakurketa garbia','Deskargatu fenotipoa eta ireki vGWAS','Probako laginak eta taldeak mantentzen dira. Erantsi neurtutako genotipoak.','Identifikatzailea edo balioa ezin da osorik transferitu. Ikusi JSON emaitzak.']
};
const handWords=()=>transferText[window.OryviaI18n?.locale]||transferText.en;
const evidenceText={
 'zh-Hans':{
  guard:'独立标样组回收验证',passed:'通过',failed:'所有候选均超出回收误差上限，已保留原始读数',absent:'未提供回收标样',unknown:'验证状态未记录',view:'显示刻度',
  batch:'新批次中，信号进入参照的比例若改变，校正可能削弱信号或反转方向。用新批次的配对标样核查方向，用该批独立空白校准阈值。',
  sparse:'个目标组的同长度校准空白太少，最小可得 P 值仍大于 α。保留秩 P 值，检出判断待定。',
  unmatched:'个目标组缺少相同行数的校准空白组，无法计算秩 P 值或判断是否检出。'},
 'zh-Hant':{
  guard:'獨立標樣組回收驗證',passed:'通過',failed:'所有候選均超出回收誤差上限，已保留原始讀數',absent:'未提供回收標樣',unknown:'未記錄驗證狀態',view:'顯示刻度',
  batch:'新批次中，若訊號進入參照的比例改變，校正可能削弱訊號或反轉方向。用新批次的配對標樣核查方向，以該批獨立空白校準閾值。',
  sparse:'個目標組的同長度校準空白太少，最小可得 P 值仍大於 α。保留秩 P 值，檢出判斷待定。',
  unmatched:'個目標組缺少相同行數的校準空白組，無法計算秩 P 值或判斷是否檢出。'},
 en:{
  guard:'Recovery in independent standard groups',passed:'Passed',failed:'Every candidate exceeded the recovery error limit. Original readings retained.',absent:'No recovery standards supplied',unknown:'Validation status unavailable',view:'Display scale',
  batch:'If a new batch changes how much signal enters the reference, correction can attenuate or reverse the signal. Check its direction with paired standards from that batch and calibrate the threshold on independent blanks from it.',
  sparse:'test group(s) have too few calibration blanks of matching size. The smallest attainable P exceeds α. A rank P is available, but detection is unresolved.',
  unmatched:'test group(s) have no calibration blanks of matching size. Both the rank P and the detection decision are unavailable.'},
 fr:{
  guard:'Récupération sur groupes d’étalons indépendants',passed:'Validée',failed:'Tous les candidats dépassent la limite d’erreur de récupération. Mesures brutes conservées.',absent:'Aucun étalon de récupération fourni',unknown:'État de validation inconnu',view:'Échelle d’affichage',
  batch:'Si la part du signal dans la référence change dans un nouveau lot, la correction peut atténuer le signal ou en inverser le sens. Vérifiez le sens avec des étalons appariés du lot et calibrez le seuil sur ses blancs indépendants.',
  sparse:'groupe(s) test avec trop peu de blancs de même taille. La plus petite valeur P possible dépasse α. La valeur P de rang est disponible, la détection reste indéterminée.',
  unmatched:'groupe(s) test sans blancs de calibrage de même taille. La valeur P de rang et la décision de détection sont indisponibles.'},
 es:{
  guard:'Recuperación en grupos de patrones independientes',passed:'Validada',failed:'Todos los candidatos superan el límite de error de recuperación. Se conservan las lecturas originales.',absent:'Sin patrones de recuperación',unknown:'Estado de validación desconocido',view:'Escala de visualización',
  batch:'Si cambia la fracción de señal que llega a la referencia en un lote nuevo, la corrección puede atenuar la señal o invertir su signo. Compruebe el signo con patrones pareados de ese lote y calibre el umbral con blancos independientes del mismo lote.',
  sparse:'grupo(s) de prueba con pocos blancos de calibración de igual tamaño. El valor P mínimo posible supera α. Se conserva el valor P de rango y la detección queda pendiente.',
  unmatched:'grupo(s) de prueba sin blancos de calibración de igual tamaño. El valor P de rango y la decisión de detección quedan sin determinar.'},
 ca:{
  guard:'Recuperació en grups de patrons independents',passed:'Validada',failed:'Tots els candidats superen el límit d’error de recuperació. Es conserven les lectures originals.',absent:'Sense patrons de recuperació',unknown:'Estat de validació desconegut',view:'Escala de visualització',
  batch:'Si en un lot nou canvia la fracció de senyal que arriba a la referència, la correcció pot atenuar el senyal o invertir-ne el signe. Comproveu el signe amb patrons aparellats del lot i calibreu el llindar amb blancs independents del mateix lot.',
  sparse:'grup(s) de prova amb massa pocs blancs de calibratge de la mateixa mida. El valor P mínim possible supera α. Es conserva el valor P de rang i la detecció queda pendent.',
  unmatched:'grup(s) de prova sense blancs de calibratge de la mateixa mida. El valor P de rang i la decisió de detecció queden sense determinar.'},
 'eu-BI':{
  guard:'Berreskurapena estandar talde independenteetan',passed:'Gaindituta',failed:'Hautagai guztiek berreskurapen-errorearen muga gainditu dute. Jatorrizko irakurketak mantendu dira.',absent:'Ez da berreskurapen-estandarrik eman',unknown:'Baliozkotze-egoera ezezaguna',view:'Bistaratze-eskala',
  batch:'Lote berri batean erreferentziara iristen den seinalearen proportzioa aldatzen bada, zuzenketak seinalea ahuldu edo haren zeinua alderantzikatu dezake. Egiaztatu zeinua lote horretako estandar parekatuekin eta kalibratu atalasea bertako zuri independenteekin.',
  sparse:'proba-taldek tamaina bereko kalibrazio-zuri gutxiegi dituzte. Lor daitekeen P baliorik txikiena α baino handiagoa da. Heineko P balioa badago, baina detekzioa zehazteke dago.',
  unmatched:'proba-taldek ez dute tamaina bereko kalibrazio-zuririk. Ezin dira kalkulatu heineko P balioa eta detekzio-erabakia.'}
};
function handoffTable(rows,field,result){
 const seen=new Map(),materials=new Set(rows.map(row=>row.material));
 const origin=result.source_provenance;
 if(!origin||typeof origin.synthetic!=='boolean')throw Error();
 const meta=JSON.stringify({method,field,filter:result.summary.selected_filter,unit:result.summary.unit,
  input_sha256:origin.input_sha256,config_sha256:origin.config_sha256,synthetic:origin.synthetic,
  run_id:result.run_id||result.id||null});
 const lines=['sample_id\ty\tcluster\trole\tgenotype_id\tmeasurement_id\toryvia_source'];
 const safe=v=>{
  if(typeof v!=='string'||!v||v.trim()!==v||/[\t\r\n]/.test(v)||/^[=+@-]/.test(v.normalize('NFKC')))throw Error();
  return v.includes('"')?'"'+v.replaceAll('"','""')+'"':v;
 };
 for(const row of rows){
  const value=field==='net_signal'?(row.net_signal_exact??row[field]):row[field];
  if(value==null||typeof value==='object')throw Error();
  window.OryviaExactPhenotype.binary64(value,seen);
  lines.push([safe(materials.size===rows.length?row.material:row.id),String(value),safe(row.group),'analysis',safe(row.material),safe(row.id),safe(meta)].join('\t'));
 }
 return lines.join('\n')+'\n';
}
const tr=()=>labels[window.OryviaI18n?.locale]||labels.en;
const escape=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
function panel(req,locked){
 const c=tr(),p=req&&!req.synthetic?req.payload:{}, cfg=req&&!req.synthetic?req.config||{}:{};
 const field=(key,index,required=true)=>'<label>'+c[index]+'<input name="'+key+'" '+(required?'required':'')+' value="'+escape(p[key])+'"></label>';
 const template='id,group,material,role,kind,signal,ref:background,truth,pair\n';
 return '<section class="ml-pair-input"><h3>'+c[0]+'</h3><p>'+c[1]+'</p><form data-rf-import><fieldset class="ml-settings" '+(locked?'disabled':'')+'>'+field('unit',2)+field('reference_unit',3,false)+field('protocol',4)+
 '<label>'+c[5]+'<select name="direction">'+['positive','negative','two_sided'].map((key,i)=>'<option value="'+key+'" '+(cfg.direction===key?'selected':'')+'>'+c[6+i]+'</option>').join('')+'</select></label>'+
 '<label>'+c[9]+'<input type="number" name="alpha" step="any" required min="0" max="1" value="'+escape(cfg.alpha??0.05)+'"></label>'+
 '<label>'+c[10]+'<input type="number" name="guard_limit" step="any" min="0" value="'+escape(cfg.guard_max_relative_error)+'"></label>'+
 '<label><input type="checkbox" name="stretch" '+(cfg.display_asinh===false?'':'checked')+'> '+c[11]+'</label>'+
 '<label>'+c[12]+'<input type="file" required name="readings" accept=".csv,.tsv,.txt"></label><a download="reference_readings.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent(template)+'">'+c[14]+'</a><button class="button" type="submit">'+c[13]+'</button></fieldset><p role="alert" data-rf-error></p></form>'+
 (p.table?'<p role="status">'+c[15]+' · '+escape(p.unit)+'</p>':'')+'</section>';
}
function bind(root,{state,api,replaceRequest,render}){
 const form=root.querySelector('[data-rf-import]');
 if(!form)return;
 const run=root.querySelector('[data-ml-run]'),error=form.querySelector('[data-rf-error]');
 form.addEventListener('input',()=>{if(run)run.disabled=true;state.inputSequence[method]=(state.inputSequence[method]||0)+1});
 form.addEventListener('submit',async event=>{
  event.preventDefault();const el=form.elements,file=el.readings.files[0];if(!file)return;
  const seq=state.inputSequence[method]=(state.inputSequence[method]||0)+1,epoch=state.selectionEpoch;
  const valid=()=>form.isConnected&&state.inputSequence[method]===seq&&state.method===method&&el.readings.files[0]===file&&state.selectionEpoch===epoch&&!state.jobs[method];
  try{
   error.textContent='';if(run)run.disabled=true;
   if(file.size>8*1024*1024)throw new Error('8 MiB');
   const alpha=Number(el.alpha.value);if(!(alpha>0&&alpha<1))throw new Error('0 < α < 1');
   const config={alpha,direction:el.direction.value,display_asinh:!!el.stretch.checked};
   if(el.guard_limit.value!=='')config.guard_max_relative_error=Number(el.guard_limit.value);
   const payload={unit:el.unit.value.trim(),reference_unit:el.reference_unit.value.trim(),protocol:el.protocol.value.trim(),table:await file.text()};
   const envelope={method_id:method,config,payload,synthetic:false};
   if(!valid())return;
   await api('/api/method-library-reference-preview',envelope);
   if(!valid())return;
   if(!replaceRequest(method,envelope))throw new Error(state.error);
   render();
  }catch(err){if(valid())error.textContent=String(err.message||err)}
 });
}
function result(r){
 if(r?.method_id!==method)return '';
 const c=tr(),s=r.summary,desc={raw:c[28],fixed:c[29],ols:c[30],lcmv:c[31]};
 const words=evidenceText[window.OryviaI18n?.locale]||evidenceText.en;
 const status={passed_paired_standards:words.passed,all_failed_raw_fallback:words.failed,not_checked_no_standards:words.absent};
 const guardGroups=s.groups_by_role?.guard;
 const guard=(status[s.signal_preservation_status]||words.unknown)+(guardGroups>0?' (n = '+guardGroups+')':'');
 const counts=[[c[16],desc[s.selected_filter]||s.selected_filter],[words.guard,guard],[c[17],s.calibration_groups],[c[18],s.test_groups_with_resolved_decision]];
 const targets=r.tables?.group_detection||[];
 const notices=[['insufficient_rank_resolution',words.sparse],['no_matching_calibration_groups',words.unmatched]].map(([status,label])=>{
  const n=targets.filter(row=>row.status===status).length;
  return n?'<p><strong>'+n+'</strong> '+label+'</p>':'';
 }).join('');
 return '<dl class="ml-settings">'+counts.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+escape(v)+'</dd></div>').join('')+'</dl>'+
 '<p>'+words.batch+'</p>'+notices+
 '<figure data-rf-plot><figcaption><strong>'+c[19]+'</strong> · '+escape(s.unit)+'</figcaption><label>'+words.view+' <select data-rf-view><option value="raw">'+c[20]+'</option>'+((s.display_status==='available'||s.display_scale>0)?'<option value="asinh">'+c[21]+'</option>':'')+'</select></label>'+
 '<canvas role="img" aria-label="'+c[19]+'" style="display:block;width:100%;max-width:32rem;aspect-ratio:1"></canvas><p>'+c[24]+' '+c[26]+' × · '+c[27]+' ●</p></figure>'+transferPanel(r);
}
function transferPanel(r){
 const words=handWords();
 if(!r.tables?.filtered_rows?.some(row=>row.role==='test'&&row.kind==='sample'))return '';
 return '<section class="ml-pair-input" data-rf-transfer><h3>'+words[0]+'</h3><p>'+words[4]+'</p><select aria-label="'+words[0]+'"><option value="raw_signal">'+words[1]+'</option><option value="net_signal">'+words[2]+'</option></select> <button type="button" class="button" data-rf-forward>'+words[3]+'</button><p role="alert"></p></section>';

}
function draw(root,r){
 const fig=root.querySelector('[data-rf-plot]');if(!fig||r?.method_id!==method)return;
 const c=tr(),canvas=fig.querySelector('canvas'),select=fig.querySelector('select'),s=r.summary;
 const transfer=root.querySelector('[data-rf-transfer]');
 if(transfer)transfer.querySelector('button').addEventListener('click',()=>{
  const words=handWords(),field=transfer.querySelector('select').value;
  try{
   const ts=handoffTable(r.tables.filtered_rows.filter(row=>row.role==='test'&&row.kind==='sample'),field,r);
   const filename='reference_filter_'+field+'.tsv',link=document.createElement('a');
   const url=URL.createObjectURL(new Blob([ts],{type:'text/tab-separated-values;charset=utf-8'}));
   link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
   window.OryviaMethodLibrary.openMethod('variance_association',{projectionFile:{filename,trait:words[field==='raw_signal'?1:2],unit:s.unit,syntheticPhenotypes:r.source_provenance?.synthetic?ts:null}});
  }catch{transfer.querySelector('[role=alert]').textContent=words[5]}
 });
 const approx=value=>{
  if(value==null)return NaN;
  if(typeof value==='string'&&value.includes('/')){try{return window.OryviaExactPhenotype.binary64(value);}catch{return NaN;}}
  return Number(value);
 };
 const rows=(r.tables?.filtered_rows||[]).filter(v=>v.role==='test');
 const count=document.createElement('span');fig.querySelector('figcaption').append(count);
 function paint(){
  const size=Math.max(230,Math.min(512,canvas.clientWidth||400)),ratio=Math.min(3,window.devicePixelRatio||1);
  canvas.width=Math.round(size*ratio);canvas.height=Math.round(size*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.scale(ratio,ratio);ctx.fillStyle='#fbfcfa';ctx.fillRect(0,0,size,size);
  const soft=Number(s.display_scale),warp=select.value==='asinh';
  const transform=x=>{x=Number(x);if(!warp)return x;const z=x/soft;return Number.isFinite(z)?Math.asinh(z):Math.sign(x)*(Math.log(Math.abs(x))-Math.log(soft)+Math.LN2)};
  const points=rows.map(row=>{
   if(!warp)return [approx(row.plot_raw_scaled??row.raw_signal),approx(row.plot_net_scaled??row.net_signal),row.kind];
   const x=row.raw_display_asinh??transform(approx(row.raw_signal));
   const y=row.display_asinh??transform(approx(row.net_signal));
   return [approx(x),approx(y),row.kind];
  }).filter(([x,y])=>Number.isFinite(x)&&Number.isFinite(y));
  count.textContent=' · '+c[25]+' '+points.length+'/'+rows.length;
  if(!points.length)return;
  const axisLabel=warp?' · asinh':(s.plot_power10?' · ×10^'+s.plot_power10:'');
  let lo=0,hi=0;for(const [x,y] of points){lo=Math.min(lo,x,y);hi=Math.max(hi,x,y)}
  if(hi===lo){lo=-1;hi=1}
  const factor=Math.max(Math.abs(lo),Math.abs(hi)),low=lo/factor,high=hi/factor;
  const left=62,top=30,right=size-18,bottom=size-50;
  const pos=x=>(x/factor-low)/(high-low), px=x=>left+pos(x)*(right-left),py=y=>bottom-pos(y)*(bottom-top);
  ctx.strokeStyle='#647c70';ctx.beginPath();ctx.moveTo(left,top);ctx.lineTo(left,bottom);ctx.lineTo(right,bottom);ctx.stroke();
  ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(px(lo),py(lo));ctx.lineTo(px(hi),py(hi));ctx.stroke();ctx.setLineDash([]);
  const fmt=x=>Number(x.toPrecision(3)).toString();
  ctx.font='12px system-ui';ctx.fillStyle='#243b34';ctx.textAlign='left';ctx.fillText(c[23]+axisLabel,6,16);ctx.textAlign='right';ctx.fillText(c[22]+axisLabel,right,size-7);
  for(const x of [lo,hi]){ctx.textAlign=x===lo?'left':'right';ctx.fillText(fmt(x),px(x),bottom+17);ctx.textAlign='right';ctx.fillText(fmt(x),left-5,py(x)+4)}
  for(const [x,y,k] of points){const a=px(x),b=py(y);ctx.beginPath();if(k==='blank'){ctx.strokeStyle='#925323';ctx.moveTo(a-3,b-3);ctx.lineTo(a+3,b+3);ctx.moveTo(a+3,b-3);ctx.lineTo(a-3,b+3);ctx.stroke()}else{ctx.fillStyle='rgba(24,99,111,.72)';ctx.arc(a,b,2.8,0,Math.PI*2);ctx.fill()}}
 }
 select.addEventListener('change',paint);
 paint();
}
window.OryviaReferenceFilter={panel,bind,result,draw};
})();

