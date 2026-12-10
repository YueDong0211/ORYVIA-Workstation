(() => {
'use strict';
const locales = ['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const labels = {
 "name": [
  "用空白样本检验弱信号",
  "以空白樣本檢驗弱訊號",
  "Test a weak signal against blanks",
  "Tester un signal faible sur des témoins blancs",
  "Contrastar una señal débil con blancos",
  "Egiaztatu seinale ahula zuri-laginekin",
  "Contrasta un senyal feble amb blancs"
 ],
 "help": [
  "同一测量尺度下，把目标与独立空白样本比较。先选定模板，再检验各投影及整组模板。",
  "在同一量測尺度下，比較目標與獨立空白樣本。先選定模板，再檢驗各投影與整組模板。",
  "Compare the target with independent blanks on the same measurement scale. Prespecify the templates, then test each projection and the whole family.",
  "Comparez la cible à des blancs indépendants mesurés sur la même échelle. Fixez les gabarits avant de tester les projections et leur famille.",
  "Compare el objetivo con blancos independientes en la misma escala. Fije las plantillas antes de contrastar las proyecciones y la familia.",
  "Alderatu helburua eta zuri-lagin independenteak eskala berean. Finkatu txantiloiak proiekzioak eta familia osoa aztertu aurretik.",
  "Compareu l’objectiu amb blancs independents en la mateixa escala. Fixeu les plantilles abans de contrastar les projeccions i la família."
 ],
 "design": [
  "空白检验模型",
  "空白檢驗模型",
  "Blank comparison model",
  "Modèle de comparaison aux blancs",
  "Modelo de comparación con blancos",
  "Zuri-laginekin alderatzeko eredua",
  "Model de comparació amb blancs"
 ],
 "rank": [
  "可交换秩检验",
  "可交換秩檢驗",
  "Exchangeable rank test",
  "Test de rang échangeable",
  "Prueba de rangos intercambiables",
  "Trukagarritasunaren heineko proba",
  "Prova de rangs intercanviables"
 ],
 "gauss": [
  "固定投影的高斯预测检验",
  "固定投影的高斯預測檢驗",
  "Gaussian fixed-projection prediction test",
  "Test prédictif gaussien à projection fixe",
  "Prueba predictiva gaussiana de proyección fija",
  "Proiekzio finkoko iragarpen-proba gaussiarra",
  "Prova predictiva gaussiana de projecció fixa"
 ],
 "alpha": [
  "预设检验水平 α",
  "預設檢驗水準 α",
  "Prespecified level α",
  "Seuil fixé α",
  "Nivel prefijado α",
  "Aurreikusitako α maila",
  "Nivell prefixat α"
 ],
 "unit": [
  "分数单位",
  "分數單位",
  "Score unit",
  "Unité du score",
  "Unidad de la puntuación",
  "Puntuazioaren unitatea",
  "Unitat de puntuació"
 ],
 "fixed": [
  "模板在观察目标之前已确定",
  "觀察目標前已確定模板",
  "Templates were fixed before observing the target",
  "Gabarits fixés avant d’observer la cible",
  "Plantillas fijadas antes de observar el objetivo",
  "Txantiloiak helburua ikusi aurretik finkatu ziren",
  "Plantilles fixades abans d’observar l’objectiu"
 ],
 "exch": [
  "零假设下目标与空白样本可交换",
  "虛無假設下目標與空白樣本可交換",
  "The target and blanks are exchangeable under the null",
  "La cible et les blancs sont échangeables sous l’hypothèse nulle",
  "Bajo la hipótesis nula, el objetivo y los blancos son intercambiables",
  "Hipotesi nuluan, helburua eta zuri-laginak trukagarriak dira",
  "Sota la hipòtesi nul·la, l’objectiu i els blancs són intercanviables"
 ],
 "ind": [
  "模板的确定独立于校准空白",
  "模板的確定獨立於校準空白",
  "Templates were chosen independently of calibration blanks",
  "Gabarits choisis indépendamment des blancs de calibration",
  "Plantillas elegidas independientemente de los blancos de calibración",
  "Txantiloiak kalibrazio-laginak erabili gabe hautatu ziren",
  "Plantilles triades independentment dels blancs de calibratge"
 ],
 "norm": [
  "抽样单位独立，固定投影符合高斯模型",
  "抽樣單位獨立，固定投影符合高斯模型",
  "Sampling units are independent and the fixed projections are Gaussian",
  "Les unités sont indépendantes et les projections fixes sont gaussiennes",
  "Las unidades son independientes y las proyecciones fijas son gaussianas",
  "Unitateak independenteak dira eta proiekzio finkoak gaussiarrak",
  "Les unitats són independents i les projeccions fixes són gaussianes"
 ],
 "data": [
  "条件、模板与观测值",
  "條件、模板與觀測值",
  "Conditions, templates and observations",
  "Conditions, gabarits et observations",
  "Condiciones, plantillas y observaciones",
  "Baldintzak, txantiloiak eta behaketak",
  "Condicions, plantilles i observacions"
 ],
 "apply": [
  "应用输入",
  "套用輸入",
  "Apply input",
  "Appliquer la saisie",
  "Aplicar datos",
  "Aplikatu sarrera",
  "Aplica les dades"
 ],
 "invalid": [
  "请检查数据格式、来源说明和模型假设。",
  "請檢查資料格式、來源說明與模型假設。",
  "Check the data format, sources and model assumptions.",
  "Vérifiez le format, les sources et les hypothèses.",
  "Revise los datos, las fuentes y los supuestos.",
  "Egiaztatu datuak, jatorria eta hipotesiak.",
  "Reviseu les dades, les fonts i els supòsits."
 ],
 "dirty": [
  "输入已修改，应用后可运行",
  "已修改輸入，套用後可執行",
  "Apply the edited input to run",
  "Appliquez la saisie modifiée",
  "Aplique los cambios para ejecutar",
  "Aplikatu aldaketak exekutatzeko",
  "Apliqueu els canvis per executar"
 ],
 "family": [
  "整组模板的 P 值",
  "整組模板的 P 值",
  "Template-family P value",
  "Valeur P de la famille",
  "Valor P de la familia",
  "Familia osoaren P balioa",
  "Valor P de la família"
 ],
 "blanks": [
  "空白样本数",
  "空白樣本數",
  "Number of blanks",
  "Nombre de blancs",
  "Número de blancos",
  "Zuri-lagin kopurua",
  "Nombre de blancs"
 ],
 "resolution": [
  "可达到的最小秩 P 值",
  "可達到的最小秩 P 值",
  "Smallest attainable rank P",
  "Plus petite valeur P de rang",
  "Valor P de rango mínimo",
  "Heinaren P balio txikiena",
  "Valor P de rang mínim"
 ],
 "template": [
  "模板",
  "模板",
  "Template",
  "Gabarit",
  "Plantilla",
  "Txantiloia",
  "Plantilla"
 ],
 "contrast": [
  "目标与空白均值之差",
  "目標與空白均值之差",
  "Target minus blank mean",
  "Écart cible–moyenne des blancs",
  "Objetivo menos media de blancos",
  "Helburua ken zurien batezbestekoa",
  "Objectiu menys mitjana dels blancs"
 ],
 "p": [
  "单模板 P 值",
  "單模板 P 值",
  "Individual P value",
  "Valeur P individuelle",
  "Valor P individual",
  "Banakako P balioa",
  "Valor P individual"
 ],
 "holm": [
  "Holm 校正 P 值",
  "Holm 校正 P 值",
  "Holm-adjusted P",
  "Valeur P ajustée de Holm",
  "Valor P ajustado por Holm",
  "Holm-en P balio doitua",
  "Valor P ajustat per Holm"
 ]
};
Object.assign(labels,{"auto": ["按事先声明自动选择", "依事前聲明自動選擇", "Select from prior declarations", "Selon les hypothèses déclarées", "Selección según supuestos previos", "Hautatu aurretiko baldintzen arabera", "Selecciona segons els supòsits previs"], "shape": ["已知响应形状的分辨率", "已知反應形狀的解析度", "Resolution of known response shapes", "Résolution des formes de réponse connues", "Resolución de las formas de respuesta conocidas", "Erantzun-forma ezagunen bereizmena", "Resolució de les formes de resposta conegudes"], "left": ["响应形状 A", "反應形狀 A", "Response shape A", "Forme A", "Forma A", "A forma", "Forma A"], "right": ["响应形状 B", "反應形狀 B", "Response shape B", "Forme B", "Forma B", "B forma", "Forma B"], "info": ["可区分的信息比例", "可區分的資訊比例", "Fraction of distinguishing information", "Fraction d’information distinctive", "Fracción de información distinguible", "Informazio bereizgarriaren zatia", "Fracció d’informació distingible"], "alias": ["允许幅度变化时可区分", "允許振幅改變時可區分", "Distinguishable up to gain", "Distinction à un gain près", "Distinguible salvo ganancia", "Irabazia kenduta bereizgarria", "Distingible llevat del guany"], "yes": ["能", "能", "Yes", "Oui", "Sí", "Bai", "Sí"], "no": ["不能", "不能", "No", "Non", "No", "Ez", "No"], "applied": ["实际使用的检验", "實際使用的檢驗", "Test used", "Test appliqué", "Prueba aplicada", "Erabilitako proba", "Prova aplicada"]});
Object.assign(labels,{"tooFew": ["当前空白样本数无法达到预设 α，所需最少空白数", "目前空白樣本數無法達到預設 α，所需最少空白數", "Blanks needed to attain the chosen α", "Blancs nécessaires pour atteindre α", "Blancos necesarios para alcanzar α", "Hautatutako α lortzeko behar diren zuri-laginak", "Blancs necessaris per assolir α"], "unavailable": ["无法校准", "無法校準", "Uncalibrated", "Non calibré", "Sin calibrar", "Kalibratu gabe", "Sense calibrar"], "decision": ["选用的检验", "選用的檢驗", "Selected test", "Test retenu", "Prueba elegida", "Hautatutako proba", "Prova triada"]});
const t = key => labels[key][Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'en'))];
const e = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const drafts = new WeakMap();
const fields = {fixed_before_target:'fixed',exchangeable_confirmed:'exch',templates_independent_of_blanks:'ind',gaussian_independent_confirmed:'norm'};
const designLabel = design => t(design==='auto'?'auto':design==='gaussian_fixed_projection'?'gauss':'rank');
// Preserve the accepted scientific and fractional tokens at the form boundary.
function rational(x){
 if(typeof x!=='string'&&typeof x!=='number')return null;
 const s=String(x).trim();if(!s||s.length>100)return null;
 const f=/^([+-]?\d+)\/(\d+)$/.exec(s);
 if(f){const d=BigInt(f[2]);return d===0n?null:[BigInt(f[1]),d]}
 const m=/^([+-]?)(\d+(?:\.\d*)?|\.\d+)(?:e([+-]?\d{1,4}))?$/i.exec(s);
 if(!m)return null;
 const e=Number(m[3]||0);if(Math.abs(e)>512)return null;
 const [a,b='']=m[2].split('.');
 const z=(m[1]==='-'?-1n:1n)*BigInt((a||'0')+b),power=e-b.length;
 return power>=0?[z*10n**BigInt(power),1n]:[z,10n**BigInt(-power)];
}
const num=x=>rational(x)!==null;
const validLevel=x=>{const q=rational(x);return q!==null&&q[0]>0n&&q[0]<q[1]};
const unique = x => Array.isArray(x)&&x.length>0&&x.every(s=>typeof s==='string'&&s.trim()===s&&s.length>0)&&new Set(x).size===x.length;
const vector = (v,n) => Array.isArray(v)&&v.length===n&&v.every(num);
function matches(r){return r?.method_id==='matched_filter'&&Object.hasOwn(r?.payload||{},'blank_calibration')}
function structurallyValid(r){
 if(!matches(r)||Object.keys(r.payload).length!==1||Object.keys(r.config||{}).length||r.dataset_id||r.matrix_run_id||r.run_id)return false;
 const b=r.payload.blank_calibration;if(!b||typeof b!=='object'||!unique(b.condition_ids))return false;
 const n=b.condition_ids.length;
 return ['auto','exchangeable_rank','gaussian_fixed_projection'].includes(b.design)&&
  ['target_id','template_source','blank_source','score_unit'].every(k=>typeof b[k]==='string'&&b[k].trim())&&
  n<=128&&validLevel(b.alpha)&&vector(b.target_profile,n)&&
  ['weights','blank_profiles'].every(k=>Array.isArray(b[k])&&unique(b[k].map(v=>v?.id))&&b[k].every(v=>vector(v.values,n)))&&
  b.weights.length<=32&&b.blank_profiles.length>=2&&b.blank_profiles.length<=4095&&n*b.weights.length*(b.blank_profiles.length+1)<=600000&&
  b.weights.every(w=>w.values.some(x=>rational(x)[0]!==0n))&&
  ['fixed_before_target','exchangeable_confirmed','templates_independent_of_blanks'].every(k=>b[k]===true)&&
  !b.blank_profiles.some(v=>v.id===b.target_id)&&(b.design!=='gaussian_fixed_projection'||b.gaussian_independent_confirmed===true);
}
function inputs(r,busy){
 const b=r.payload.blank_calibration,draft=drafts.get(r),v=draft||b,lock=busy?' disabled':'';
 const data={...b};for(const k of ['design','alpha','score_unit',...Object.keys(fields)])delete data[k];
 const values=draft?.raw??JSON.stringify(data,null,2);
 return '<section class="signal-input" data-blank-editor><h3>'+e(t('name'))+'</h3><p>'+e(t('help'))+'</p><div class="rc-meta"><label>'+e(t('design'))+'<select data-blank-field="design"'+lock+'>'+['auto','exchangeable_rank','gaussian_fixed_projection'].map(k=>'<option value="'+k+'"'+(v.design===k?' selected':'')+'>'+e(designLabel(k))+'</option>').join('')+'</select></label><label>'+e(t('alpha'))+'<input data-blank-field="alpha" inputmode="decimal" value="'+e(v.alpha)+'"'+lock+'></label><label>'+e(t('unit'))+'<input data-blank-field="score_unit" value="'+e(v.score_unit)+'"'+lock+'></label></div>'+
 Object.entries(fields).map(([k,caption])=>'<label class="rc-check" data-blank-check="'+k+'"'+(k==='gaussian_independent_confirmed'&&v.design==='exchangeable_rank'?' hidden':'')+'><input type="checkbox" data-blank-field="'+k+'"'+(v[k]===true?' checked':'')+lock+'><span>'+e(t(caption))+'</span></label>').join('')+
 '<details class="rc-json"'+(draft?' open':'')+'><summary>'+e(t('data'))+' · JSON</summary><textarea rows="12" spellcheck="false" data-blank-field="raw"'+lock+'>'+e(values)+'</textarea></details><button type="button" class="button" data-blank-apply'+lock+'>'+e(t('apply'))+'</button> <span role="status" data-blank-status>'+e(draft?t('dirty'):'')+'</span></section>';
}
function bind(root,ctx){
 const original=ctx.request?.();if(ctx.method!=='matched_filter'||!matches(original))return;
 const form=root.querySelector('[data-blank-editor]');if(!form)return;
 const active=()=>ctx.request?.()===original&&form.isConnected&&ctx.currentMethod?.()==='matched_filter'&&!ctx.busy&&!window.OryviaMethodLibrary?.state.jobs.matched_filter;
 const field=k=>form.querySelector('[data-blank-field="'+k+'"]');
 function value(){const data={};for(const f of form.querySelectorAll('[data-blank-field]'))data[f.dataset.blankField]=f.type==='checkbox'?f.checked:f.value;return data}
 function mark(){
  if(!active())return;drafts.set(original,value());
  form.querySelector('[data-blank-check="gaussian_independent_confirmed"]').hidden=field('design').value==='exchangeable_rank';
  root.querySelectorAll('[data-ml-run],[data-ml-variant-run]').forEach(b=>b.disabled=true);
  form.querySelector('[data-blank-status]').textContent=t('dirty');
 }
 for(const f of form.querySelectorAll('[data-blank-field]'))f.addEventListener(f.type==='checkbox'||f.tagName==='SELECT'?'change':'input',mark);
 form.querySelector('[data-blank-apply]').addEventListener('click',()=>{
  if(!active())return;
  try{
   const v=value(),data=JSON.parse(v.raw);if(!data||Array.isArray(data)||typeof data!=='object')throw Error();
   delete v.raw;for(const k of Object.keys(v))if(Object.hasOwn(data,k))throw Error();
   if(v.design==='exchangeable_rank')delete v.gaussian_independent_confirmed;
   v.alpha=v.alpha.trim();
   const changedData=Object.keys(data).some(k=>JSON.stringify(data[k])!==JSON.stringify(original.payload.blank_calibration[k]));
   const request={...original,synthetic:original.synthetic===true&&!changedData,payload:{blank_calibration:{...data,...v}},config:{}};
   if(!structurallyValid(request))throw Error();
   if(ctx.replace(request)===false)return;drafts.delete(original);ctx.error('');ctx.render();
  }catch{form.querySelector('[data-blank-status]').textContent=t('invalid')}
 });
}
function summary(result){
 const a=result.analysis||result,s=a.summary||{};if(!['exchangeable_rank','gaussian_fixed_projection'].includes(s.mode)||!Array.isArray(a.rows))return '';
 const scoreUnit=s.score_unit||a.score_unit||'';
 const pairs=a.resolution_pairs||a.tables?.resolution_pairs||result.tables?.resolution_pairs||[];
 const shape=pairs.length?'<h4>'+e(t('shape'))+'</h4><div class="signal-scroll"><table data-blank-geometry><thead><tr>'+['left','right','info','alias'].map(k=>'<th scope="col">'+e(t(k))+'</th>').join('')+'</tr></thead><tbody>'+pairs.map(p=>'<tr>'+[p.left,p.right,p.unique_information_fraction_exact,t(p.indistinguishable_up_to_gain?'no':'yes')].map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':'';
 const line=(label,value)=>'<span><strong>'+e(t(label))+'</strong> '+e(value)+'</span>';
 const probability=(v,log,exact)=>v==null?t('unavailable'):v===0&&log!=null?'log(P) = '+String(log):exact!=null?String(exact)+' ('+String(v)+')':String(v);
 const family=probability(s.family_p_value,s.family_log_p,s.family_p_exact);
 const limit=s.mode==='exchangeable_rank'&&s.rank_can_reach_alpha===false?'<p data-blank-limited>'+e(t('tooFew'))+' · '+e(s.minimum_blanks_for_rank_alpha)+'</p>':'';
 return '<section class="signal-result" data-blank-result><h3>'+e(designLabel(s.design||s.mode))+'</h3><div class="signal-metrics">'+line('blanks',s.blank_count)+line('family',family)+(s.mode==='exchangeable_rank'?line('resolution',s.minimum_rank_p):'')+'</div>'+limit+'<div class="signal-scroll"><table><thead><tr>'+[t('template'),t('contrast')+(scoreUnit?' ('+scoreUnit+')':''),t('p'),t('holm')].map(h=>'<th scope="col">'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+a.rows.map(row=>'<tr>'+[row.template_id,row.contrast,probability(row.p_value,row.log_p_value,row.p_value_exact),probability(row.p_adjusted,row.log_p_adjusted,row.p_adjusted_exact)].map(v=>'<td>'+e(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+shape+'</section>';
}
window.OryviaBlankDetection={matches,ready:r=>structurallyValid(r)&&!drafts.has(r),inputs,bind,summary};
})();