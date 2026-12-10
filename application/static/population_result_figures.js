/* Quantities are read from the finished analysis. Every plotted interval uses the
   bounds saved for that estimand. The table remains the unrounded source. */
(() => {
'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const phrases={
  mean:['均值','均值','Mean','Moyenne','Media','Batezbestekoa','Mitjana'],
  variance:['样本方差','樣本變異數','Sample variance','Variance empirique','Varianza muestral','Lagin-bariantza','Variància mostral'],
  estimate:['估计值','估計值','Estimate','Estimation','Estimación','Estimazioa','Estimació'],
  bounds:['识别界限','識別界限','Identification bounds','Bornes d’identification','Límites de identificación','Identifikazio-mugak','Límits d’identificació'],
  site:['群体与基因型','族群與基因型','Population and genotype','Population et génotype','Población y genotipo','Populazioa eta genotipoa','Població i genotip'],
  standardized:['标准化后','標準化後','Standardized','Standardisé','Estandarizado','Estandarizatua','Estandarditzat'],
  crude:['未标准化','未標準化','Unstandardized','Brut','Sin estandarizar','Estandarizatu gabea','Sense estandarditzar'],
  frequency:['频率','頻率','Frequency','Fréquence','Frecuencia','Maiztasuna','Freqüència'],
  observed:['实测','實測','Observed','Observé','Observado','Behatua','Observat'],
  expected:['预测','預測','Predicted','Prédit','Predicho','Iragarria','Predit'],
  effect:['效应','效應','Effect','Effet','Efecto','Efektua','Efecte'],
  risk:['后验概率','後驗機率','Posterior probability','Probabilité a posteriori','Probabilidad posterior','A posteriori probabilitatea','Probabilitat posterior'],
  prior:['先验概率','先驗機率','Prior probability','Probabilité a priori','Probabilidad a priori','Aurretiko probabilitatea','Probabilitat a priori'],
  marginal:['边际纳入概率','邊際納入機率','Marginal inclusion probability','Probabilité marginale d’inclusion','Probabilidad marginal de inclusión','Inklusio-probabilitate marjinala','Probabilitat marginal d’inclusió'],
  net:['扣除背景后的速率','扣除背景後的速率','Background-adjusted rate','Taux corrigé du bruit de fond','Tasa corregida por el fondo','Hondoa kendutako tasa','Taxa corregida pel fons'],
  retention:['配对保留比例差','配對保留比例差','Paired retention difference','Différence de rétention appariée','Diferencia de retención pareada','Atxikipen parekatuaren aldea','Diferència de retenció aparellada'],
  coverage:['可测范围','可測範圍','Assay support','Couverture de mesure','Cobertura de medición','Neurketa-estaldura','Cobertura de mesura'],
  probability:['概率','機率','Probability','Probabilité','Probabilidad','Probabilitatea','Probabilitat'],
  fitted:['拟合','擬合','Fitted','Ajusté','Ajustado','Doitua','Ajustat'],
  count:['计数','計數','Count','Effectif','Recuento','Kontaketa','Recompte'],
  target:['观测方差目标','觀測變異數目標','Observed variance target','Cible de variance observée','Objetivo de varianza observado','Behatutako bariantza-helburua','Objectiu de variància observat'],
  add:['加性方差','加性變異數','Additive variance','Variance additive','Varianza aditiva','Bariantza gehigarria','Variància additiva'],
  prop:['比例方差','比例變異數','Proportional variance','Variance proportionnelle','Varianza proporcional','Bariantza proportzionala','Variància proporcional'],
  heldout:['留出验证','留出驗證','Held-out validation','Validation indépendante','Validación reservada','Erreserbako balidazioa','Validació reservada'],
  interval:['区间','區間','Interval','Intervalle','Intervalo','Tartea','Interval'],
  missing:['不可估','不可估','Unavailable','Indisponible','No estimable','Ezin estimatu','No estimable'],
  missingSymbol:['— 表示该估计缺失或不可估','— 表示此估計缺失或不可估','— = missing or not estimable','— = valeur manquante ou non estimable','— = valor faltante o no estimable','— = datua falta da edo ezin da estimatu','— = valor mancant o no estimable'],
  rawunit:['输入量尺','輸入量尺','Input scale','Échelle d’entrée','Escala de entrada','Sarrerako eskala','Escala d’entrada'],
  rows:['行','列','Rows','Lignes','Filas','Errenkadak','Files'],
  source:['源表','來源表','Source table','Table source','Tabla fuente','Iturburu-taula','Taula font'],
  prev:['上一页','上一頁','Previous','Précédent','Anterior','Aurrekoa','Anterior'],
  next:['下一页','下一頁','Next','Suivant','Siguiente','Hurrengoa','Següent'],
  descriptive:['描述量，未估计抽样区间','描述量，未估計抽樣區間','Descriptive values, no sampling interval estimated','Valeurs descriptives, sans intervalle estimé','Valores descriptivos, sin intervalo estimado','Balio deskribatzaileak, tarterik estimatu gabe','Valors descriptius, sense interval estimat'],
  exactmodel:['模型给定值','模型給定值','Model-implied values','Valeurs du modèle','Valores del modelo','Ereduaren balioak','Valors del model'],
  scenarios:['跨设定的取值范围','跨設定的取值範圍','Range across evaluated scenarios','Étendue entre scénarios','Rango entre escenarios','Egoeren arteko tartea','Rang entre escenaris'],
  tech:['配对材料的 RNA − DNA 等位基因比例','配對材料的 RNA − DNA 等位基因比例','Paired RNA − DNA allele fraction','Fraction allélique ARN − ADN appariée','Fracción alélica pareada ARN − ADN','RNA − DNA alelo-frakzio parekatua','Fracció al·lèlica aparellada ARN − ADN'],
  decision:['重建误差','重建誤差','Reconstruction error','Erreur de reconstruction','Error de reconstrucción','Berreraikuntza-errorea','Error de reconstrucció'],
  raw:['原始观测值','原始觀測值','Original measurement','Mesure originale','Medición original','Jatorrizko neurketa','Mesura original'],
  scale:['分析量尺','分析量尺','Analysis scale','Échelle analysée','Escala analizada','Analisi-eskala','Escala analitzada'],
  relative:['相对似然','相對概似','Relative likelihood','Vraisemblance relative','Verosimilitud relativa','Egiantz erlatiboa','Versemblança relativa'],
  groups:['层内比较','層內比較','Within-stratum comparison','Comparaison par strate','Comparación por estrato','Geruza barneko alderaketa','Comparació per estrat'],
  margin:['实际意义阈值','實際意義閾值','Practical margin','Seuil pratique','Margen práctico','Marjina praktikoa','Marge pràctic'],
  family:['同时置信区间','同時信賴區間','Simultaneous bounds','Bornes simultanées','Límites simultáneos','Aldibereko mugak','Límits simultanis'],
  informative:['可区分方向','可區分方向','Informative pairs','Paires informatives','Pares informativos','Bikote informatiboak','Parells informatius'],
  uninformative:['方向无信息','方向無資訊','Uninformative pairs','Paires non informatives','Pares no informativos','Informaziorik gabeko bikoteak','Parells no informatius'],
  unresolved:['未确定','未確定','Unresolved pairs','Paires indéterminées','Pares sin resolver','Ebatzi gabeko bikoteak','Parells sense resoldre'],
  shared_variance:['共享方差','共享變異數','Shared variance','Variance partagée','Varianza compartida','Bariantza partekatua','Variància compartida'],
  unshared_variance:['非共享方差','非共享變異數','Unshared variance','Variance non partagée','Varianza no compartida','Partekatu gabeko bariantza','Variància no compartida'],
  average_single_read_variance:['单次测量的平均方差','單次測量的平均變異數','Mean single-reading variance','Variance moyenne d’une mesure','Varianza media por lectura','Irakurketa bakoitzeko batez besteko bariantza','Variància mitjana per lectura'],
  nominal:['区间覆盖目标','區間涵蓋目標','Nominal interval coverage','Couverture nominale','Cobertura nominal','Estaldura nominala','Cobertura nominal'],
  deleteOne:['逐材料留一范围','逐材料留一範圍','Leave-one-material-out range','Étendue après retrait de chaque matériel','Rango al excluir cada material','Material bakoitza kentzeko tartea','Rang en excloure cada material'],
  enclosure:['数值计算界限','數值計算界限','Numerical enclosure','Encadrement numérique','Cotas numéricas','Zenbakizko mugak','Límits numèrics'],
  identical:['同一观测单位','同一觀測單位','Paired observations','Observations appariées','Observaciones emparejadas','Parekatutako behaketak','Observacions aparellades'],
  enlarge:['放大图中文字','放大圖中文字','Enlarge figure text','Agrandir le texte de la figure','Ampliar el texto del gráfico','Handitu grafikoaren testua','Amplia el text del gràfic'],
  fit:['适应宽度','適應寬度','Fit to width','Adapter à la largeur','Ajustar al ancho','Doitu zabalerara','Ajusta a l’amplada'],
  residual:['留出残差','留出殘差','Held-out residual','Résidu de validation','Residuo de validación','Balidazio-hondarra','Residu de validació'],
  netGrid:['净速率候选值','淨速率候選值','Candidate net rate','Taux net candidat','Tasa neta candidata','Tasa garbi hautagaia','Taxa neta candidata'],
  nonnegative:['非负净速率','非負淨速率','Nonnegative net rate','Taux net non négatif','Tasa neta no negativa','Tasa garbi ez-negatiboa','Taxa neta no negativa']
};
const tr=k=>(phrases[k]||[k])[Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'zh-Hans'))]||k;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function num(v){
 if(finite(v))return v;
 if(typeof v!=='string')return null;
 const frac=v.trim().match(/^([+-]?)(\d+)\/(\d+)$/);
 if(frac){
  const n=frac[2].replace(/^0+/,''),d=frac[3].replace(/^0+/,'');
  if(!d)return null;
  if(!n)return 0;
  // Scale both integer mantissas before conversion; never change stored fractions.
  const mant=s=>Number(s[0]+'.'+s.slice(1,17));
  const raw=mant(n)/mant(d),shift=Math.floor(Math.log10(raw));
  const z=Number((frac[1]==='-'?'-':'')+(raw/10**shift)+'e'+(n.length-d.length+shift));
  return Number.isFinite(z)&&z!==0?z:null;
 }
 if(!v.trim()||!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(v.trim()))return null;
 const parsed=Number(v);
 if(!Number.isFinite(parsed)||parsed===0&&/[1-9]/.test(v.split(/e/i)[0]))return null;
 return parsed;
}
const fmt=v=>finite(v)?(v===0?'0':window.OryviaNumbers.scientific(v,3)):'—';
const names=(...xs)=>xs.filter(v=>v!==null&&v!==undefined&&v!=='').join(' · ');
function by(rows,fn){
 const groups=new Map();
 for(const row of rows){const k=String(fn(row));if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row);}
 return groups;
}
const field=(label,key,lo,hi)=>({label,key,lo,hi});
function panels(r){
 const s=r.summary||{},tables=r.tables||{},out=[],unit=s.unit||s.effect_unit||s.measurement_unit||tr('rawunit');
 const data=k=>Array.isArray(tables[k])?tables[k]:[];
 const make=(title,axis,rows,identify,series,source,note,limits)=>{
  if(rows.length)out.push({title,axis,rows,identify,series,source,note,limits});
 };
 const xy=(title,xLabel,yLabel,rows,xKey,series,identify,source,note,limits)=>{
  const obs=rows.filter(v=>num(v[xKey])!==null&&series.some(q=>num(v[q.key])!==null));
  if(obs.length)out.push({mode:'xy',title,axis:yLabel,xLabel,rows:obs,xKey,series,identify,source,note,limits});
 };
 const ci=q=>num(q)!==null?String(Number((q*100).toPrecision(6)))+'% CI':'CI';
 switch(r.method_id){
 case 'variance_association':
  for(const [scale,rs] of by(data('population_dispersion'),v=>v.scale??s.scale_fit?.scale)){
   const u=scale==='raw'?unit:tr('scale')+' / '+scale;
   const lab=v=>names(v.marker,v.population,'G='+v.genotype,'n='+v.n);
   make(tr('site')+' · '+tr('mean')+' · '+scale,u,rs,lab,[field(tr('mean'),'mean')],'population_dispersion',tr('descriptive'));
   make(tr('site')+' · '+tr('variance')+' · '+scale,'('+u+')²',rs,lab,[field('s²','sample_variance'),field('MS (e, adj.)','adjusted_mean_squared_residual')],'population_dispersion',tr('descriptive'));
  }break;
 case 'population_bias':{
  const contrasts=[s.crude,s.standardized].map((v,i)=>({...v,id:tr(i?'standardized':'crude')})).filter(v=>num(v.estimate)!==null);
  make(names(s.comparison+' − '+s.reference,s.trait),unit,contrasts,v=>v.id,[field(tr('effect'),'estimate','ci_low','ci_high')],'summary.crude / summary.standardized',ci(s.confidence)+' · cluster t');
  make(tr('groups'),unit,data('stratum_means'),v=>names(v.group,v.stratum,'n='+v.n),[field(tr('mean'),'mean')],'stratum_means',tr('descriptive'));
  break;}
 case 'paired_allelic_balance':
  make(tr('tech'),'Δp',data('populations'),v=>names(v.population,'n='+v.donors),[field('Δp','mean_paired_difference','ci95_low','ci95_high')],'populations','95% CI · cluster t',[-1,1]);break;
 case 'background_likelihood':
  make(tr('net'),unit,data('paired_count_rates'),v=>v.id,[field(tr('nonnegative'),'net_rate_mle','net_ci_low','net_ci_high'),field('r(on) − r(off)','signed_rate_difference')],'paired_count_rates',ci(s.confidence)+' · '+tr('family')+' (Garwood)');
  for(const [id,rows] of by(data('profile_likelihood'),v=>v.id)){
   xy(names(tr('relative'),id),names(tr('netGrid'),unit),'L / Lmax',rows,'net_rate',[field(tr('relative'),'relative_likelihood')],v=>v.id,'profile_likelihood',tr('exactmodel'),[0,1]);
  }
  break;
 case 'variance_repeatability':
  for(const [metric,rs] of by(data('variance_contrasts'),v=>v.metric)){
   const variance=metric.includes('variance');
   const u=variance?(s.variance_unit||'('+unit+')²'):unit;
   const groups=s.group_order||[],contrast=groups.length===2?groups[1]+' − '+groups[0]:'Δ';
   const env=s.environment_order||[],basis=s.interval_method==='bounded_u_statistic'?'U-statistic':'jackknife t';
   const component=data('variance_components').map(v=>{const mean=num(v[metric]),se=num(v[metric+'_se']);
    return {...v,point:mean,lo:mean!==null&&se!==null?mean-se:null,hi:mean!==null&&se!==null?mean+se:null};});
   make(tr(metric),u,component,v=>names(v.environment,v.group,'n='+v.n_pairs),[field(tr('estimate'),'point','lo','hi')],'variance_components','± 1 SE');
   make(names('Δ '+tr(metric),contrast),u,rs,v=>v.environment,[field(tr('estimate'),'estimate','ci95_low','ci95_high')],'variance_contrasts',names('95% CI',basis));
   const drift=data('variance_stability').filter(v=>v.metric===metric);
   if(env.length===2)make(names('ΔΔ '+tr(metric),contrast),u,drift,()=>env[1]+' − '+env[0],[field(tr('estimate'),'estimate','family_ci_low','family_ci_high')],'variance_stability',names(ci(s.simultaneous_confidence),tr('family'),basis));
  }break;
 case 'count_shape_diagnostics':{
  const obs=data('count_strata').map(v=>({...v,model:tr('observed'),zero:v.observed_zero_frequency,tail:v.observed_tail_frequency}));
  const pred=data('predictive_shapes').map(v=>({...v,zero:v.expected_zero,tail:v.expected_tail}));
  make(tr('frequency'),'p',obs.concat(pred),v=>names(v.group,'E='+v.exposure,v.model,v.test_n!=null?'n='+v.test_n:''),[field('Pr(Y=0)','zero'),field('Pr(Y≥'+s.tail_at_or_above+')','tail')],'count_strata / predictive_shapes',tr('descriptive'),[0,1]);break;}
 case 'normalization_review':
  for(const [model,rows] of by(data('out_of_fold_residuals'),v=>v.model)){
   xy(names(tr('residual'),model),names(tr('expected'),unit),names('y − ŷ',unit),rows,'prediction',[field('y − ŷ','raw_prediction_residual')],v=>names(v.id,v.group,'fold '+v.fold),'out_of_fold_residuals',tr('heldout'));
  }
  make(tr('variance')+' · CV','CV = s / μ',data('original_scale_variability'),v=>names(v.group,'n='+v.n),[field('CV','coefficient_of_variation')],'original_scale_variability',tr('descriptive'));break;
 case 'variance_forecast_review':{
  const table=data('development_observations').length?'development_observations':'frozen_variances';
  xy(names(tr('target'),tr('fitted')),names(tr('mean'),unit),s.squared_response_unit||'('+unit+')²',data(table),'mean',[field(tr('target'),'variance_target'),field(tr('add'),'additive_variance'),field(tr('prop'),'proportional_variance')],v=>names(v.group,v.id),table,tr('descriptive'));
  make(tr('target'),s.squared_response_unit||'('+unit+')²',data(table),v=>names(v.group,v.id),[field(tr('target'),'variance_target'),field(tr('add'),'additive_variance'),field(tr('prop'),'proportional_variance')],table,tr('exactmodel'));break;}
 case 'trait_projection_review':
  for(const [name,rs] of by(data('heldout_fidelity'),v=>names(v.target,v.unit))){
   make(tr('heldout')+' · '+name,(rs[0].unit||tr('rawunit')),rs,v=>names(v.group,v.method,'n='+v.n_compared+'/'+v.n_planned),[field('RMSE','reconstruction_rmse')],'heldout_fidelity',tr('decision')+' · '+tr('descriptive'));
  }break;
 case 'measurement_qc':{
  const metadata=by(data('metadata_audit'),v=>v.status);
  make('n · '+tr('groups'),tr('count'),[...metadata].map(([id,rows])=>({id,n:rows.length})),v=>v.id,[field('n','n')],'metadata_audit',tr('descriptive'));
  make(tr('identical')+' · hap',unit,data('haplotype_phenotype_audit'),v=>names(v.material_id,v.observable_hap_group,'n='+v.calibration_scored+'/'+v.calibration_planned),[field(tr('expected'),'expected_median_exact','lower_exact','upper_exact'),field(tr('observed'),'observed')],'haplotype_phenotype_audit',names(tr('interval'),'split conformal',s.per_target_alpha_exact?'α='+s.per_target_alpha_exact:''));
  make(tr('count')+' · hap',tr('count'),data('haplotype_reference_envelope'),v=>v.group,[field(tr('expected'),'expected_called_exact','family_lower','family_upper'),field(tr('observed'),'observed_called')],'haplotype_reference_envelope',tr('family'));
  for(const [u,rs] of by(data('prediction_loss_components'),v=>v.squared_unit)){
   const lab=v=>names(v.scope,v.label,'n='+v.paired_materials+'/'+v.submitted_materials);
   make('MSE',u,rs,lab,[field('MSE (model)','model_mse'),field('MSE (baseline)','baseline_mse')],'prediction_loss_components',tr('descriptive'));
   make('ΔMSE',u,rs,lab,[field('ΔMSE','excess_mse','delete_one_material_lower','delete_one_material_upper')],'prediction_loss_components',tr('deleteOne'));
  }
  for(const [u,rs] of by(data('independent_repeat_assessment'),v=>v.unit)){
   make(tr('identical'),u,rs,v=>names(v.block_id,v.slot),[field(tr('raw'),'original'),field(tr('observed'),'repeat_value','repeat_lower','repeat_upper')],'independent_repeat_assessment',names(rs[0].interval_kind,rs[0].family_confidence_exact));
  }
  for(const [u,rs] of by(data('paired_calibration_contrast'),v=>v.unit)){
   make(tr('identical'),u,rs,v=>v.label,[field(tr('raw'),'raw_estimate_exact'),field(tr('estimate'),'calibrated_estimate_exact')],'paired_calibration_contrast',tr('identical'));
  }
  make(tr('coverage'),unit,data('target_measurements'),v=>names(v.sample_id,v.slot),[field(tr('expected'),'prediction_raw','candidate_lower','candidate_upper'),field(tr('observed'),'observed_raw')],'target_measurements',names(tr('nominal'),s.coverage_exact));break;
 }
 case 'synteny_retention':
  make(tr('identical')+' · n',tr('count'),data('functional_retention_effect'),v=>names(v.focal_class,v.comparison_class,'n='+v.pair_count),[field(tr('informative'),'informative_pairs'),field(tr('uninformative'),'uninformative_pairs'),field(tr('unresolved'),'unresolved_pairs')],'functional_retention_effect',tr('descriptive'));
  make(tr('retention'),'Δp',data('blocks').map(v=>({...v,lo:v.full_panel_difference_bounds?.[0],hi:v.full_panel_difference_bounds?.[1]})),v=>names(v.block,'n='+v.n_paired+'/'+v.n_loci),[field(tr('estimate'),'paired_retention_difference'),field(tr('bounds'),null,'lo','hi')],'blocks',tr('bounds'),[-1,1]);break;
 case 'regional_ld_sensitivity':
  make(tr('marginal'),'PIP',data('panel_variant_posteriors'),v=>names(v.variant_id,v.effect_allele,v.panel_id,'σ²='+v.noise_variance),[field('PIP','pip')],'panel_variant_posteriors',tr('exactmodel'),[0,1]);
  make(tr('risk'),'Pr(M | data)',data('candidate_certificates').map(v=>({...v,lo:v.posterior_weight_interval?.[0],hi:v.posterior_weight_interval?.[1]})),v=>v.candidate_id,[field(tr('enclosure'),null,'lo','hi')],'candidate_certificates',tr('enclosure'),[0,1]);
  for(const table of ['template_scenario_scores','whole_region_scenarios','template_joint_scenarios','template_conditional_directions']){
   const key={template_scenario_scores:'standardized_score',whole_region_scenarios:'statistic',template_joint_scenarios:'statistic',template_conditional_directions:'signed_conditional_z'}[table];
   const axis=key==='statistic'?'Q':key==='standardized_score'?'Z':'Z (conditional)';
   make(names(axis,tr('fitted')),axis,data(table),v=>names(v.template_id,v.panel_id,'σ²='+v.noise_variance,v.effective_df!=null?'df='+v.effective_df:''),[field(axis,key)],table,tr('exactmodel'));
  }
  make(tr('marginal'),'PIP',data('sensitivity_over_completed_scenarios'),v=>names(v.variant_id,'n='+v.evaluated_scenarios),[field(tr('scenarios'),null,'min_pip_over_grid','max_pip_over_grid')],'sensitivity_over_completed_scenarios',tr('scenarios'),[0,1]);break;
 case 'regional_colocalization':
  make('Pr(H | data)','Pr(H)',data('configuration_events'),v=>v.event,[field(tr('prior'),'prior_probability'),field(tr('risk'),'posterior_probability')],'configuration_events',tr('exactmodel'),[0,1]);
  make(tr('marginal'),'Pr(variant | data)',data('site_probabilities'),v=>names(v.variant_id,v.position),[field('PIP₁','study1_pip'),field('PIP₂','study2_pip'),field('Pr(shared)','shared_site_probability')],'site_probabilities',tr('exactmodel'),[0,1]);
  make('H0–H4','Pr(H)',data('hypothesis_probabilities'),v=>names(v.scenario_id,v.hypothesis),[field(tr('prior'),'prior_probability'),field(tr('risk'),'posterior_probability')],'hypothesis_probabilities',tr('exactmodel'),[0,1]);break;
 case 'effect_relevance':
  make(tr('effect')+' · '+tr('margin'),unit,data('effect_intervals').map(v=>({...v,negative_margin:num(v.margin)!==null?-num(v.margin):null})),v=>v.id,[field(tr('effect'),'estimate','ci_low','ci_high'),field('−δ','negative_margin'),field('+δ','margin')],'effect_intervals',ci(s.confidence));break;
 case 'external_tail_intervals':
  make(tr('effect')+' · '+tr('interval'),unit,data('selective_intervals'),v=>names(v.target,v.status),[{label:tr('estimate'),key:'estimate',lo:'lower',hi:'upper',unboundedLo:'lower_unbounded',unboundedHi:'upper_unbounded'}],'selective_intervals',names(ci(s.declared_coverage),s.event_type));
  make(tr('effect'),unit,data('effect_intervals'),v=>v.effect_id,[field(tr('estimate'),'estimate','lower','upper')],'effect_intervals',names(ci(s.declared_coverage),s.pivot,s.family));break;
 case 'ancestral_variance':{
  // Keep the probability axis common to all parent-frequency facets.
  const peak=data('leaf_counts').reduce((h,v)=>Math.max(h,num(v.wf_probability)??0,num(v.endpoint_probability)??0),0);
  for(const [freq,rows] of by(data('leaf_counts'),v=>v.parent_frequency)){
   xy('Pr(K=k) · p₀ = '+freq,tr('count')+' k','Pr(K=k)',rows,'count',[field('Wright–Fisher','wf_probability'),field('Endpoint','endpoint_probability')],v=>'k='+v.count,'leaf_counts',tr('exactmodel'),[0,peak||1]);
  }
  make(tr('variance'),tr('count')+'²',data('count_moments'),v=>'p₀ = '+fmt(num(v.parent_frequency)),[field('Wright–Fisher','wf_count_variance'),field('Endpoint','endpoint_count_variance')],'count_moments',tr('exactmodel'));break;}
 }
 return out;
}
const colors=['#165f68','#a14b29','#665091'];
const pageSize=12;
function plotButtons(r,p,id,page,limit,svg){
 const pages=Math.ceil(p.rows.length/limit),first=limit*page;
 const btn=(action,label,disabled)=>'<button class="button small" type="button" data-result-plot-action="'+action+'"'+(disabled?' disabled':'')+'>'+esc(label)+'</button>';
 return '<figure data-quantitative-result="'+id+'" data-method="'+esc(r.method_id)+'" data-plot-page="'+page+'" style="max-width:100%;margin:1rem 0"><div data-vector-viewport style="max-width:100%;overflow-x:auto" tabindex="0" aria-label="'+esc(p.title)+'">'+svg+'</div><figcaption>'+esc(p.note)+' · '+esc(tr('source'))+' <code>'+esc(p.source)+'</code></figcaption><div class="ml-actions" style="display:flex;gap:.4rem;flex-wrap:wrap;align-items:center">'+(pages>1?btn('previous',tr('prev'),page===0)+'<span>'+(first+1)+'–'+Math.min(first+limit,p.rows.length)+' / '+p.rows.length+'</span>'+btn('next',tr('next'),page+1>=pages):'')+'<button type="button" class="button small" data-result-plot-action="zoom" aria-pressed="false">'+esc(tr('enlarge'))+'</button>'+btn('svg','SVG ↓',false)+'</div></figure>';
}
const pageLength=p=>p.mode==='xy'?1000:pageSize;
// Wrap scientific identifiers, units and legend text inside the exported SVG.
// Resizing the browser changes its display size, not the label or the data.
let measureContext;
function plotLines(value,width,size=13,bold=false){
 const str=String(value??'').trim();if(!str)return [];
 if(measureContext===undefined)measureContext=document.createElement?.('canvas')?.getContext?.('2d')||null;
 if(measureContext)measureContext.font=(bold?'650 ':'')+size+'px system-ui, sans-serif';
 const pixels=part=>measureContext?measureContext.measureText(part).width:
  Array.from(part).reduce((n,c)=>n+(c.codePointAt(0)>255?size:size*.66),0);
 const lines=[];let current='';
 for(const word of str.split(/\s+/u)){
  const joined=current?current+' '+word:word;
  if(pixels(joined)<=width){current=joined;continue;}
  if(current){lines.push(current);current='';}
  if(pixels(word)<=width){current=word;continue;}
  // Laboratory IDs may contain no whitespace, including long CJK names.
  for(const ch of word){
   if(current&&pixels(current+ch)>width){lines.push(current);current='';}
   current+=ch;
  }
 }
 if(current)lines.push(current);
 return lines;
}
function lineText(x,y,lines,height,attr=''){
 if(!lines.length)return '';
 return '<text x="'+x+'" y="'+y+'" '+attr+'>'+lines.map((line,i)=>
  '<tspan x="'+x+'" dy="'+(i?height:0)+'">'+esc(line)+'</tspan>').join('')+'</text>';
}
function panelHeader(p,width){
 const title=plotLines(p.title,width-36,16,true),legendY=47+(title.length-1)*20;
 const column=(width-22)/p.series.length;
 const labels=p.series.map(s=>plotLines(s.label,column-35));
 const top=legendY+20+16*(Math.max(1,...labels.map(v=>v.length))-1);
 return {title,labels,legendY,column,top};
}
function axisScale(rows,keys,limits,origin){
 let lo=Infinity,hi=-Infinity;
 for(const row of rows)for(const key of keys){const v=num(row[key]);if(v!==null){lo=Math.min(lo,v);hi=Math.max(hi,v);}}
 if(limits){lo=Math.min(lo,limits[0]);hi=Math.max(hi,limits[1]);}
 if(origin){lo=Math.min(lo,0);hi=Math.max(hi,0);}
 if(lo===hi)return {fraction:()=>.5,tick:()=>lo,constant:true};
 const m=Math.max(Math.abs(lo),Math.abs(hi)),a=lo/m,b=hi/m;
 return {fraction:v=>(v/m-a)/(b-a),tick:q=>((1-q)*a+q*b)*m,constant:false};
}
function renderXY(r,p,id,page){
 const w=730,x0=87,x1=693,header=panelHeader(p,w),y0=header.top,y1=y0+181;
 const axisLines=plotLines(p.axis,y1-y0+24,13);
 const xLines=plotLines(p.xLabel,x1-x0,13),notes=plotLines(p.note,w-36,12);
 const noteY=y1+69+16*Math.max(0,xLines.length-1),h=noteY+15*notes.length+8;
 const x=axisScale(p.rows,[p.xKey],null,false),y=axisScale(p.rows,p.series.map(s=>s.key),p.limits,true);
 const txt=(xx,yy,val,attr='')=>'<text x="'+xx+'" y="'+yy+'" '+attr+'>'+esc(val)+'</text>';
 const line=(xa,ya,xb,yb,col)=>'<line x1="'+xa+'" y1="'+ya+'" x2="'+xb+'" y2="'+yb+'" stroke="'+col+'"/>';
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(p.title)+'" style="width:100%;height:auto;display:block;background:white;color:#233732;font:13px system-ui,sans-serif"><title>'+esc(p.title)+'</title><desc>'+esc(names(p.xLabel,p.axis,p.note,p.source))+'</desc>';
 svg+=lineText(14,22,header.title,20,'font-size="16" font-weight="650"');
 const symbol=(j,xx,yy)=>j===1?'<path fill="'+colors[j]+'" d="M'+xx+' '+(yy-3.3)+'l3.3 3.3-3.3 3.3-3.3-3.3Z"/>':j===2?'<rect fill="'+colors[j]+'" x="'+(xx-2.3)+'" y="'+(yy-2.3)+'" width="4.6" height="4.6"/>':'<circle fill="'+colors[j]+'" cx="'+xx+'" cy="'+yy+'" r="2.7"/>';
 p.series.forEach((s,j)=>{const l=20+j*header.column;svg+=symbol(j,l,header.legendY-4)+lineText(l+10,header.legendY,header.labels[j],16);});
 for(let k=0;k<=4;k++){
  const t=k/4,xx=x0+t*(x1-x0),yy=y1-t*(y1-y0);
  if(!x.constant||k===2){
   const value=p.xKey==='count'?Math.round(x.tick(t)):x.tick(t);
   const dx=p.xKey==='count'?x0+x.fraction(value)*(x1-x0):xx;
   if(p.xKey!=='count'||k===0||x.constant||value!==Math.round(x.tick((k-1)/4)))svg+=line(dx,y0,dx,y1,'#e1e7e4')+txt(dx,y1+18,p.xKey==='count'?String(value):fmt(value),'text-anchor="middle" font-size="11"');
  }
  if(!y.constant||k===2)svg+=line(x0,yy,x1,yy,'#e1e7e4')+txt(x0-7,yy+4,fmt(y.tick(t)),'text-anchor="end" font-size="11"');
 }
 const zero=y1-y.fraction(0)*(y1-y0);
 if(zero>=y0&&zero<=y1)svg+=line(x0,zero,x1,zero,'#899b94');
 const limit=pageLength(p),start=limit*page;
 for(const row of p.rows.slice(start,start+limit)){
  const xx=x0+x.fraction(num(row[p.xKey]))*(x1-x0);
  p.series.forEach((s,j)=>{const v=num(row[s.key]);if(v!==null){
   const yy=y1-y.fraction(v)*(y1-y0);
   svg+='<g data-series="'+j+'"><title>'+esc(names(p.identify(row),p.xLabel+' = '+row[p.xKey],s.label+' = '+row[s.key]))+'</title>'+symbol(j,xx,yy)+'</g>';
  }});
 }
 svg+=lineText((x0+x1)/2,y1+41,xLines,16,'text-anchor="middle"')+lineText(0,0,axisLines,15,'transform="translate(17 '+((y0+y1)/2)+') rotate(-90)" text-anchor="middle"')+lineText(14,noteY,notes,15,'font-size="12"')+'</svg>';
 return plotButtons(r,p,id,page,limit,svg);
}
function renderPanel(r,p,id,page){
 if(p.mode==='xy')return renderXY(r,p,id,page);
 const first=page*pageSize,shown=p.rows.slice(first,first+pageSize);
 const left=264,right=706,width=750,header=panelHeader(p,width),top=header.top;
 let axisY=top;
 const labels=shown.map(row=>{
  const full=String(p.identify(row)),lines=plotLines(full,left-30);
  const height=Math.max(36,p.series.length*7+12,lines.length*16+11);
  const center=axisY+height/2;axisY+=height;
  return {full,lines,center};
 });
 let lo=0,hi=0,observed=false;
 for(const row of p.rows)for(const s of p.series)for(const key of [s.key,s.lo,s.hi])if(key){
  const v=num(row[key]);if(v!==null){observed=true;lo=Math.min(lo,v);hi=Math.max(hi,v);}
 }
 if(p.limits){lo=Math.min(lo,p.limits[0]);hi=Math.max(hi,p.limits[1]);}
 const collapsed=lo===hi;
 const mag=Math.max(Math.abs(lo),Math.abs(hi))||1,a=lo/mag,b=hi/mag;
 const x=v=>collapsed?(left+right)/2:left+(v/mag-a)/(b-a)*(right-left);
 const y=(i,j)=>labels[i].center+(j-(p.series.length-1)/2)*7;
 const line=(x1,y1,x2,y2,stroke,attr='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" '+attr+'/>';
 const text=(xx,yy,label,attr='')=>'<text x="'+xx+'" y="'+yy+'" '+attr+'>'+esc(label)+'</text>';
 const marker=(j,xx,yy)=>{
  if(j===1)return '<path d="M'+xx+' '+(yy-4)+'l4 4-4 4-4-4Z" fill="'+colors[j]+'"/>';
  if(j===2)return '<rect x="'+(xx-3)+'" y="'+(yy-3)+'" width="6" height="6" fill="'+colors[j]+'"/>';
  return '<circle cx="'+xx+'" cy="'+yy+'" r="3.5" fill="'+colors[j]+'"/>';
 };
 let svg=lineText(14,23,header.title,20,'font-size="16" font-weight="650"'),missing=false;
 p.series.forEach((s,j)=>{const xx=22+j*header.column,yy=header.legendY-4;svg+=(s.key?marker(j,xx,yy):line(xx-5,yy,xx+5,yy,colors[j],'stroke-width="2"'))+lineText(xx+12,header.legendY,header.labels[j],16);});
 for(let i=0;i<=4;i++){
  if(collapsed&&(i!==2||!observed))continue;
  const frac=i/4,px=left+frac*(right-left),value=((1-frac)*a+frac*b)*mag;
  svg+=line(px,top,px,axisY,'#dce4e1')+text(px,axisY+18,fmt(value),'text-anchor="middle" font-size="11"');
 }
 if(lo<0&&hi>0)svg+=line(x(0),top,x(0),axisY,'#65807a','stroke-dasharray="4 3"');
 shown.forEach((row,i)=>{
  const label=labels[i];svg+='<g data-result-row="'+(first+i)+'"><title>'+esc(label.full)+'</title>'+lineText(left-12,label.center+4-(label.lines.length-1)*8,label.lines,16,'text-anchor="end"');
  p.series.forEach((s,j)=>{
   const v=s.key?num(row[s.key]):null,l=s.lo?num(row[s.lo]):null,h=s.hi?num(row[s.hi]):null,yy=y(i,j);
   const openLo=s.unboundedLo&&row[s.unboundedLo]===true,openHi=s.unboundedHi&&row[s.unboundedHi]===true;
   const interval=l!==null&&h!==null&&l<=h;
   const halfOpen=(openLo||l!==null)&&(openHi||h!==null)&&(openLo||openHi);

   const labelValues=names(s.label,s.key?(v===null?tr('missing'):String(row[s.key])):'',interval||halfOpen?'['+(openLo?'−∞':row[s.lo])+', '+(openHi?'+∞':row[s.hi])+']':s.lo?tr('missing'):'');
   svg+='<g data-series="'+j+'"><title>'+esc(labelValues)+'</title>';
   if(interval)svg+=line(x(l),yy,x(h),yy,colors[j],'stroke-width="2"')+line(x(l),yy-3,x(l),yy+3,colors[j])+line(x(h),yy-3,x(h),yy+3,colors[j]);
   if(halfOpen){
    const a=openLo?left:x(l),b=openHi?right:x(h);
    svg+=line(a,yy,b,yy,colors[j],'stroke-width="2"');
    for(const [xx,sign,open] of [[a,1,openLo],[b,-1,openHi]]){
     svg+=open?line(xx,yy,xx+sign*5,yy-4,colors[j])+line(xx,yy,xx+sign*5,yy+4,colors[j]):line(xx,yy-3,xx,yy+3,colors[j]);
    }
   }
   if(v!==null)svg+=marker(j,x(v),yy);
   if(!interval&&!halfOpen&&v===null){missing=true;svg+=text(right+8,yy+3,'—','fill="#6b7772"');}
   svg+='</g>';
  });svg+='</g>';
 });
 const axisLines=plotLines(p.axis,right-left+10,14);
 const foot=names(p.note,missing?tr('missingSymbol'):''),footLines=plotLines(foot,width-36,12);
 const footY=axisY+62+16*Math.max(0,axisLines.length-1),height=footY+15*footLines.length+4;
 svg+=lineText((left+right)/2,axisY+39,axisLines,16,'text-anchor="middle" font-size="14"')+lineText(14,footY,footLines,15,'font-size="12" fill="#415650"');
 svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" role="img" style="width:100%;height:auto;display:block;background:#fff;color:#243733;font:13px system-ui,sans-serif" aria-label="'+esc(p.title)+'"><title>'+esc(p.title)+'</title><desc>'+esc(names(p.axis,foot,p.source))+'</desc>'+svg+'</svg>';
 return plotButtons(r,p,id,page,pageSize,svg);
}
function allPanels(r){
 const extra=window.OryviaAdditionalMethodPlots?.panels(r)||[];
 return panels(r).concat(extra,window.OryviaVarianceFollowup?.panels(r)||[]).filter(p=>p.rows.length);
}
function drawSummaryPanels(r,items){return items.map((p,i)=>renderPanel(r,p,i,0)).join('');}
function markup(r){return drawSummaryPanels(r,allPanels(r));}
document.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-result-plot-action]');if(!button)return;
 const fig=button.closest('figure[data-quantitative-result]'),state=window.OryviaMethodLibrary?.state;
 const r=state?.results?.[fig?.dataset.method];if(!r)return;
 const id=Number(fig.dataset.quantitativeResult),p=allPanels(r)[id];if(!p)return;
 const page=Number(fig.dataset.plotPage),action=button.dataset.resultPlotAction;
 if(action==='zoom'){
  const large=button.getAttribute('aria-pressed')!=='true',v=fig.querySelector('svg');
  v.style.minWidth=large?v.viewBox.baseVal.width+'px':'';
  button.setAttribute('aria-pressed',String(large));button.textContent=tr(large?'fit':'enlarge');
  return;
 }
 if(action==='svg'){
  const standalone=fig.querySelector('svg').cloneNode(true);
  standalone.style.minWidth='';
  const bounds=standalone.viewBox.baseVal;
  const width=bounds.width, originalHeight=bounds.height;
  const limit=pageLength(p),first=page*limit+1,last=Math.min(first+limit-1,p.rows.length);
  const caption=names(r.method_id,tr('source')+' '+p.source,tr('rows')+' '+first+'–'+last+' / '+p.rows.length);
  const footer=plotLines(caption,width-36,12);
  for(const [i,content] of footer.entries()){
   const text=document.createElementNS('http://www.w3.org/2000/svg','text');
   text.setAttribute('x','14');text.setAttribute('y',String(originalHeight+13+15*i));
   text.setAttribute('font-size','12');text.setAttribute('fill','#415650');
   text.textContent=content;standalone.append(text);
  }
  const height=originalHeight+15*footer.length+5;
  standalone.setAttribute('viewBox','0 0 '+width+' '+height);
  standalone.setAttribute('width',String(width));standalone.setAttribute('height',String(height));
  const blob=new Blob([standalone.outerHTML],{type:'image/svg+xml;charset=utf-8'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');
  link.href=url;link.download=r.method_id+'-'+(id+1)+'-p'+(page+1)+'.svg';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }else{
  const next=page+(action==='next'?1:-1);
  if(next<0||next>=Math.ceil(p.rows.length/pageLength(p)))return;
  const template=document.createElement('template');template.innerHTML=renderPanel(r,p,id,next);
  const updated=template.content.firstElementChild;fig.replaceWith(updated);
  (updated.querySelector('[data-result-plot-action="'+action+'"]:not(:disabled)')||updated.querySelector('button:not(:disabled)'))?.focus();
 }
});
window.OryviaPopulationFigures={markup,panels:allPanels,drawSummaryPanels};
})();

