/* Display only evidence actually recorded by the owning calculation. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
 preview:['保存阈值处显示计算结果；移动阈值时显示绘图近似。','儲存閾值處顯示計算結果；移動閾值時顯示繪圖近似。','The saved threshold uses computed probabilities; moving it shows a plotting approximation.','Le seuil enregistré utilise les probabilités calculées ; son déplacement affiche une approximation graphique.','El umbral guardado usa las probabilidades calculadas; moverlo muestra una aproximación gráfica.','Gordetako atalaseak kalkulatutako probabilitateak darabilz; mugitzean hurbilketa grafikoa erakusten da.','El llindar desat usa les probabilitats calculades; moure’l mostra una aproximació gràfica.'],
 ranges:['保存的效应阈值概率','儲存的效應閾值機率','Saved effect-threshold probabilities','Probabilités au seuil enregistré','Probabilidades con el umbral guardado','Gordetako efektu-atalaseen probabilitateak','Probabilitats amb el llindar desat'],
 above:['超过 δ','超過 δ','Above δ','Au-dessus de δ','Superior a δ','δ baino handiagoa','Superior a δ'],
 below:['低于 −δ','低於 −δ','Below −δ','Sous −δ','Inferior a −δ','−δ baino txikiagoa','Inferior a −δ'],
 within:['位于 [−δ, δ]','位於 [−δ, δ]','Within [−δ, δ]','Dans [−δ, δ]','Dentro de [−δ, δ]','[−δ, δ] tartean','Dins de [−δ, δ]'],
 zeroOnly:['δ = 0：方向与精确零值','δ = 0：方向及精確零值','δ = 0: direction and point zero','δ = 0 : direction et zéro exact','δ = 0: dirección y cero exacto','δ = 0: norabidea eta zero zehatza','δ = 0: direcció i zero exacte'],
 probability:['概率','機率','probability','probabilité','probabilidad','probabilitatea','probabilitat'],
 count:['个数','個數','count','effectif','recuento','kopurua','recompte'],
 sourceUnit:['单位见原结果','單位見原結果','unit as recorded','unité enregistrée','unidad registrada','erregistratutako unitatea','unitat registrada'],
 title:['本次结果的证据维度','本次結果的證據維度','Evidence in this result','Éléments de preuve du résultat','Evidencia de este resultado','Emaitza honetako ebidentziak','Evidències del resultat'],
 intro:['效应、错误控制、预测和机制各自回答不同的问题。展开查看本次计算的依据。','效應、錯誤控制、預測及機制各自回答不同問題。展開檢視本次計算的依據。','Effects, error control, prediction and mechanism answer different questions. Expand a dimension to inspect its recorded evidence.','Effets, contrôle des erreurs, prédiction et mécanisme répondent à des questions distinctes. Dépliez une dimension pour examiner ses preuves.','Efectos, control de errores, predicción y mecanismo responden a preguntas distintas. Abra una dimensión para revisar su evidencia.','Efektuek, errore-kontrolak, iragarpenak eta mekanismoak galdera desbardinei erantzuten deutse. Ireki dimentsinoa ebidentzia ikusteko.','Efectes, control d’errors, predicció i mecanisme responen a preguntes diferents. Obre una dimensió per revisar-ne les evidències.'],
 observed_computed:['有计算结果','有計算結果','Computed result','Résultat calculé','Resultado calculado','Kalkulatutako emaitza','Resultat calculat'],
 model_conditional:['模型条件下的结果','模型條件下的結果','Conditional on the model','Conditionnel au modèle','Condicionado al modelo','Ereduaren baldintzapean','Condicionat al model'],
 not_evaluated:['本次未评估','本次未評估','Not evaluated here','Non évalué ici','No evaluado aquí','Hemen ebaluau barik','No avaluat aquí'],
 effect_and_uncertainty:['效应大小与不确定性','效應大小與不確定性','Effect size and uncertainty','Effet et incertitude','Efecto e incertidumbre','Efektua eta ziurgabetasuna','Efecte i incertesa'],
 posterior_direction:['后验方向与阈值概率','後驗方向與閾值機率','Posterior direction and thresholds','Direction a posteriori et seuils','Dirección posterior y umbrales','Posteriorraren norabidea eta atalaseak','Direcció posterior i llindars'],
 testing_and_multiplicity:['检验与多重性','檢驗與多重性','Tests and multiplicity','Tests et multiplicité','Pruebas y multiplicidad','Probak eta anizkoiztasuna','Contrastos i multiplicitat'],
 held_out_prediction:['留出预测表现','保留資料的預測表現','Held-out prediction','Prédiction sur données réservées','Predicción en datos reservados','Aparteko datuen iragarpena','Predicció en dades reservades'],
 robustness_and_calibration:['稳健性与校准','穩健性與校準','Robustness and calibration','Robustesse et calibration','Robustez y calibración','Sendotasuna eta kalibrazinoa','Robustesa i calibratge'],
 descriptive_support:['描述与结构信息','描述與結構資訊','Description and structure','Description et structure','Descripción y estructura','Deskribapena eta egitura','Descripció i estructura'],
 mechanism:['机制证据','機制證據','Mechanistic evidence','Preuves mécanistiques','Evidencia mecanística','Mekanismoaren ebidentzia','Evidència mecanística'],
 causal:['因果效应','因果效應','Causal effects','Effets causaux','Efectos causales','Kausa-efektuak','Efectes causals'],
 source:['原结果字段','原結果欄位','Source result field','Champ source','Campo de origen','Jatorrizko eremua','Camp d’origen'],
 definition:['计算含义与适用条件','計算含義及適用條件','Meaning and conditions','Sens et conditions','Significado y condiciones','Esanahia eta baldintzak','Significat i condicions'],
 full:['全部依据随结果包保存','全部依據隨結果套件儲存','All evidence is saved in the result bundle','Toutes les preuves sont enregistrées avec le résultat','Toda la evidencia se guarda con el resultado','Ebidentzia guztia emaitzagaz gordeten da','Totes les evidències es desen amb el resultat']
};
const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'zh-Hans'))]||k;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ids=['effect_and_uncertainty','posterior_direction','testing_and_multiplicity','held_out_prediction','robustness_and_calibration','descriptive_support','mechanism','causal'];
function display(value){if(typeof value==='number')return Number.isFinite(value)?window.OryviaNumbers?.format(value)||String(value):'—';if(value===null||value===undefined)return '—';if(typeof value==='object')return JSON.stringify(value).slice(0,240);return String(value).slice(0,240)}
function markup(result){
 const record=result?.evidence_dimensions;if(record?.schema!=='oryvia.evidence_dimensions.v1'||record.method_id!==result.method_id||!Array.isArray(record.dimensions))return '';
 const rows=ids.map(id=>record.dimensions.find(d=>d?.id===id)).filter(Boolean);
 return '<section class="ml-evidence-dimensions"><h3>'+e(t('title'))+'</h3><p>'+e(t('intro'))+'</p><div class="ml-evidence-rows">'+rows.map(d=>{
  const status=['observed_computed','model_conditional','not_evaluated'].includes(d.status)?d.status:'not_evaluated';
  const items=Array.isArray(d.evidence)?d.evidence.slice(0,4):[];
  return '<details data-evidence-dimension="'+d.id+'"><summary><strong>'+e(t(d.id))+'</strong><span class="ml-evidence-status '+status+'">'+e(t(status))+'</span></summary><div class="ml-evidence-detail">'+(items.length?'<dl>'+items.map(item=>'<div><dt>'+e(String(item.path||'').split('/').pop())+'</dt><dd>'+e(display(item.value))+(item.unit?' <small>'+e(['probability','count'].includes(item.unit)?t(item.unit):item.unit==='source'?t('sourceUnit'):item.unit)+'</small>':'')+'</dd><dt class="ml-evidence-source">'+e(t('source'))+'</dt><dd><code>'+e(item.path)+'</code></dd></div>').join('')+'</dl>':'')+'<details><summary>'+e(t('definition'))+'</summary><p lang="en">'+e(d.description)+'</p>'+items.map(item=>'<p lang="en">'+e(item.quantity)+'</p>').join('')+'</details>'+((d.available_value_n||0)+(d.omitted_value_n||0)>items.length?'<small>'+e(t('full'))+'</small>':'')+'</div></details>';
 }).join('')+'</div></section>';
}
function practicalRanges(models){
 const valid=(Array.isArray(models)?models:[]).filter(m=>{const p=m?.practical_effect;return p&&typeof p.delta==='number'&&Number.isFinite(p.delta)&&p.delta>=0&&['prob_above_delta','prob_below_negative_delta','prob_within_delta'].every(k=>typeof p[k]==='number'&&Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1)});
 if(!valid.length)return '';
 return '<details class="cw-secondary ml-practical-ranges"><summary>'+e(t('ranges'))+'</summary>'+valid.map(m=>{const p=m.practical_effect;return '<article><strong>'+e(m.model||m.Model||'')+'</strong><small>δ = '+e(display(p.delta))+'</small><dl>'+[['above','prob_above_delta'],['within','prob_within_delta'],['below','prob_below_negative_delta']].map(([label,key])=>'<div><dt>'+e(t(label))+'</dt><dd>'+e(display(p[key]))+'</dd></div>').join('')+'</dl>'+(p.delta===0?'<small>'+e(t('zeroOnly'))+'</small>':'')+'</article>'}).join('')+'</details>';
}
function savedProbabilities(raw,model,delta){if(!raw||typeof raw.delta!=='number'||raw.delta!==delta)return null;const models=Array.isArray(raw.model_posteriors)?raw.model_posteriors:[];const source=models.length?models.find(p=>p.model===model||p.Model===model):raw;if(!source)return null;const cdf=source.risk,upper=source.prob_benefit_gt_delta;if(![cdf,upper].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1))return null;return {cdf,upper}}
window.OryviaEvidenceDimensions={markup,practicalRanges,savedProbabilities,previewNote:()=>t('preview'),translations:L};
})();
