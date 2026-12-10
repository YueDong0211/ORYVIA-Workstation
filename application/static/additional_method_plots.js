/* Method-specific statistical views. The saved tables retain exact input precision. */
(() => {
'use strict';
const localeNames = ['zh-Hans', 'zh-Hant', 'en', 'fr', 'es', 'eu-BI', 'ca'];
const words = {
 collectionCost: ['补测成本与预算','補測成本與預算','Follow-up costs and budget','Coûts de mesure et budget','Costes de medición y presupuesto','Neurketen kostuak eta aurrekontua','Costos de mesura i pressupost'],
 cost: ['成本','成本','Cost','Coût','Coste','Kostua','Cost'],
 minimumCost: ['最低成本','最低成本','Minimum cost','Coût minimal','Coste mínimo','Kostu txikiena','Cost mínim'],
 greedyCost: ['按秩增益选组','依秩增益選組','Greedy rank gain','Gain de rang glouton','Ganancia de rango voraz','Hein-irabaziaren araberakoa','Guany de rang voraç'],
 costBudget: ['预算','預算','Budget','Budget','Presupuesto','Aurrekontua','Pressupost'],
 collectionRead: ['预算与两个可估计方案的规划成本。','預算與兩個可估計方案的規劃成本。','Budget and planning costs for two plans that make the target estimable.','Budget et coûts de deux plans qui rendent le contraste estimable.','Presupuesto y costes de dos planes que hacen estimable el contraste.','Aurrekontua eta kontrastea estimagarri egiten duten bi planen kostuak.','Pressupost i costos de dos plans que fan estimable el contrast.'],
 collectionImpossible: ['全部补测组仍不能使目标对比可估计。请查看零空间证书。','全部補測組仍無法使目標對比可估計。請查看零空間證書。','The full menu cannot make the contrast estimable. See the null-space certificate.','Tous les blocs réunis laissent le contraste non estimable. Consultez le certificat.','Ni todos los bloques juntos hacen estimable el contraste. Consulte el certificado.','Bloke guztiak batera ere ez dira nahikoak. Ikusi ziurtagiria.','Ni tots els blocs junts fan estimable el contrast. Consulteu el certificat.'],
 input: ['输入量尺','輸入量尺','Input scale','Échelle d’entrée','Escala de entrada','Sarrerako eskala','Escala d’entrada'],
 model: ['模型计算值','模型計算值','Model-implied values','Valeurs du modèle','Valores del modelo','Ereduaren balioak','Valors del model'],
 desc: ['各点为描述量','各點為描述量','Descriptive estimates','Estimations descriptives','Estimaciones descriptivas','Estimazio deskribatzaileak','Estimacions descriptives'],
 count: ['计数','計數','Count','Effectif','Recuento','Kopurua','Recompte'],
 effect: ['效应','效應','Effect','Effet','Efecto','Efektua','Efecte'],
 range: ['各设定的范围','各設定的範圍','Range across settings','Étendue entre réglages','Rango entre ajustes','Ezarpenen arteko tartea','Rang entre ajustos'],
 post: ['后验','後驗','Posterior','A posteriori','Posterior','Ondorengoa','Posterior'],
 prior: ['先验','先驗','Prior','A priori','Previa','Aurretikoa','Prèvia'],
 median: ['中位数','中位數','Median','Médiane','Mediana','Mediana','Mediana'],
 unitless: ['无量纲','無量綱','Dimensionless','Sans dimension','Adimensional','Dimentsiorik gabe','Adimensional'],
 fitted: ['拟合','擬合','Fitted','Ajusté','Ajustado','Doitua','Ajustat'],
 raw: ['观测','觀測','Observed','Observé','Observado','Behatua','Observat'],
 expected: ['期望','期望','Expected','Attendu','Esperado','Espero dena','Esperat'],
 development: ['开发集','開發集','Development set','Jeu de développement','Desarrollo','Garapen-multzoa','Desenvolupament'],
 group: ['组别','組別','Group','Groupe','Grupo','Taldea','Grup'],
 mass: ['概率质量','機率質量','Probability mass','Masse de probabilité','Masa de probabilidad','Probabilitate-masa','Massa de probabilitat'],
 ci: ['置信区间','信賴區間','confidence interval','intervalle de confiance','intervalo de confianza','konfiantza-tartea','interval de confiança'],
 cri: ['可信区间','可信區間','credible interval','intervalle de crédibilité','intervalo de credibilidad','sinesgarritasun-tartea','interval de credibilitat'],
 oneSE: ['误差线为 ±1 标准误','誤差線為 ±1 標準誤','Whiskers show ±1 standard error','Barres : ±1 erreur type (SE)','Barras de ±1 error estándar','Barrak: ±1 errore estandar','Barres de ±1 error estàndard'],
 oneSD: ['误差线为 ±1 后验标准差','誤差線為 ±1 後驗標準差','Whiskers show ±1 posterior SD','Barres : ±1 écart-type a posteriori','Barras de ±1 DE posterior','Barrak: ±1 ondorengo desbideratze estandar','Barres de ±1 DE posterior'],
 means: ['均值','均值','Mean','Moyenne','Media','Batezbestekoa','Mitjana'],
 selected: ['给定入选模型','給定入選模型','Conditional on the selected model','Conditionnel au modèle sélectionné','Condicionado al modelo seleccionado','Hautatutako ereduaren baldintzapean','Condicionat al model seleccionat'],
 settings: ['参数设定','參數設定','Settings','Réglages','Ajustes','Ezarpenak','Ajustos'],
 groupLoss: ['按组留出的预测损失','按組留出的預測損失','Held-out prediction loss by group','Perte de prédiction par groupe réservé','Pérdida predictiva por grupo reservado','Proba-taldearen araberako iragarpen-galera','Pèrdua predictiva per grup reservat'],
 tree: ['决策树','決策樹','Decision tree','Arbre de décision','Árbol de decisión','Erabaki-zuhaitza','Arbre de decisió'],
 trainingMean: ['训练组均值','訓練組平均值','Training mean','Moyenne d’apprentissage','Media de entrenamiento','Entrenamenduko batezbestekoa','Mitjana d’entrenament'],
 groupLossRead: ['两套预测在同一留出组评分；每组一行。点是损失值，无置信区间。','兩套預測在同一保留組評分；每組一列。點為損失值，無信賴區間。','Both predictions are scored on the same held-out groups. Points are losses.','Les deux prédictions sont évaluées sur les mêmes groupes réservés. Les points sont des pertes.','Ambas predicciones se evalúan en los mismos grupos reservados. Los puntos son pérdidas.','Bi iragarpenak proba-talde beretan ebaluatu dira. Puntuek galerak adierazten dituzte.','Ambdues prediccions s’avaluen en els mateixos grups reservats. Els punts són pèrdues.'],
 allocation: ['各层的计划样本数','各層的計畫樣本數','Planned sample counts by stratum','Effectifs prévus par strate','Tamaño previsto por estrato','Geruza bakoitzeko lagin kopurua','Mida prevista per estrat'],
 optimum: ['最小预计方差','最小預計變異數','Minimum planning variance','Variance planifiée minimale','Varianza prevista mínima','Gutxieneko plangintza-bariantza','Variància prevista mínima'],
 proportional: ['等标准差参照','等標準差參照','Equal-SD reference','Référence : écarts-types égaux','Referencia: desviaciones iguales','Erreferentzia: desbideratze berdinak','Referència: desviacions iguals'],
 allocationRead: ['两种分配使用相同的总样本数和各层上下界。','兩種分配使用相同的總樣本數及各層上下界。','Both allocations use the same total count and stratum bounds.','Les deux allocations respectent le même total et les mêmes bornes.','Ambos planes respetan el mismo total y los mismos límites.','Bi esleipenek guztizko eta muga berak dituzte.','Les dues assignacions respecten el mateix total i els mateixos límits.']
};
const t = key => words[key][Math.max(0, localeNames.indexOf(window.OryviaI18n?.locale || 'zh-Hans'))];
const join = (...values) => values.filter(v => v != null && v !== '').join(' · ');
const field = (label,key,lo,hi) => ({label,key,lo,hi});
const asNumber = value => typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
const obs = (v,k) => Number.isFinite(asNumber(v[k]));
const groups = (rows, key) => {
 const map = new Map();
 for(const row of rows){const value = row[key] || ''; if(!map.has(value)) map.set(value,[]); map.get(value).push(row);}
 return map;
};
function errors(rows,key,uncertainty){
 return rows.map(row=>{
  const value=asNumber(row[key]), sd=asNumber(row[uncertainty]);
  if(!Number.isFinite(value)||!Number.isFinite(sd)||sd<0) return row;
  return {...row,plot_lower:value-sd,plot_upper:value+sd};
 });
}
function panels(r){
 const a=r.analysis || r, s=a.summary || {}, params=a.parameters || {}, out=[];
 const tables=r.tables||a.tables||{};
 const get=name=>Array.isArray(tables[name])?tables[name]:[];
 const rows=get('rows');
 const unit=s.unit||s.effect_unit||a.outcome_unit||a.unit||params.trait_unit||t('input');
 const label=(...keys)=>v=>join(...keys.map(k=>Array.isArray(v[k])?v[k].join(', '):v[k]));
 const pct=(n,key)=>join(Number.isFinite(asNumber(n))?(100*asNumber(n)).toLocaleString(undefined,{maximumFractionDigits:5})+'%':'',t(key));
 const add=(title,axis,data,identify,series,source,note=t('desc'),limits)=>{
  if(!data.length || !data.some(row=>series.some(f=>[f.key,f.lo,f.hi].some(k=>k&&obs(row,k)))))return;
  out.push({title,axis,rows:data,identify,series,source,note,limits});
 };
 const from=(name,title,axis,identify,series,note,limits)=>add(title,axis,get(name),identify,series,name,note,limits);
 switch(r.method_id || a.method_id){
 case 'sample_identity':
  from('pairwise__preview','d / m',t('unitless'),v=>join(v.sample_a,v.sample_b,'m = '+v.shared_observed_n),[field('d / m','dosage_discordance_fraction'),field('m / M','shared_fraction')],t('desc'),[0,1]);break;
 case 'stress_response':
  from('rows','y₀, y₁',unit,label('sample_id'),[field('y₀ (control)','control'),field('y₁ (stress)','stress')],t('raw'));
  if(s.bootstrap?.intervals){
   const boot=s.bootstrap,values=Object.entries(boot.intervals).map(([name,v])=>({name,...v}));
   add('μ₀, μ₁, Δμ',unit,values,label('name'),[field(t('means'),'estimate','lower','upper')],'summary.bootstrap.intervals',join(pct(boot.confidence_level,'ci'),boot.method,'B = '+boot.replicates));
  }break;
 case 'domestication_simulation':{
  const g=errors(get('endpoint_summary'),'mean','mean_monte_carlo_se');
  add('p(t)', 'p = k / 2N',g,v=>join(v.arm,'t = '+v.generation,'B = '+v.replicates),[field(t('means'),'mean','plot_lower','plot_upper')],'endpoint_summary','±1 MCSE',[0,1]);break;}
 case 'environment_structure':
  from('spectrum','AMMI','σⱼ² / Σσ²',label('axis'),[field('σⱼ² / Σσ²','fraction')],t('desc'),[0,1]);
  from('gge__spectrum','GGE','σⱼ² / Σσ²',label('axis'),[field('σⱼ² / Σσ²','fraction')],t('desc'),[0,1]);break;
 case 'matched_filter':{
  if(!s.blank_count)break;
  from('rows','p (blank)',t('unitless'),label('template_id'),[field('p','p_value'),field('p (adjusted)','p_adjusted')],join('n = '+s.blank_count,s.design),[0,1]);
  break;}
 case 'measurement_sensitivity':{
  const name='summary',g=get(name);
  add('θₘₐₓ','°',g,v=>join(v.scenario,'σ = '+v.noise_scale,'B = '+v.valid_replicates),[field(t('means'),'max_angle_deg_mean','max_angle_deg_lower','max_angle_deg_upper')],name,join(g[0]?.interval_type,g[0]?.interval_level));
  break;}
 case 'ordered_effect_filter':{
  const sd=v=>Number.isFinite(asNumber(v))&&asNumber(v)>=0?Math.sqrt(asNumber(v)):null;
  for(const [trait,g] of groups(get('tree_states'),'trait')){
    const values=g.map(v=>({...v,plot_sd:sd(v.posterior_variance)}));
    add(trait,g[0].unit||unit,errors(values,'posterior_mean','plot_sd'),label('node'),[field(t('means'),'posterior_mean','plot_lower','plot_upper')],'tree_states',t('oneSD'));
  }
  if(get('joint_tree_states').length)(s.traits||[]).forEach((trait,j)=>{
   const g=get('joint_tree_states').map(v=>({...v,mu:v.posterior_mean?.[j],sd:sd(v.posterior_covariance?.[j]?.[j])}));
   add(trait,s.units?.[j]||unit,errors(g,'mu','sd'),label('node'),[field(t('means'),'mu','plot_lower','plot_upper')],'joint_tree_states',t('oneSD'));
  });
  from('binary_tree_nodes','Pr(Xᵤ = 1)',t('mass'),label('scenario','node'),[field(s.state_labels?.[1]||'Pr(1)','p_state1')],t('post'),[0,1]);break;}
 case 'phenotype_graph':
  from('fourier__spectrum','Graph Fourier','Eⱼ / ΣE',label('index'),[field('Eⱼ / ΣE','energy_fraction')],t('desc'),[0,1]);break;
 case 'population_structure':
  from('fst_summary','Hudson Fₛₜ','Fₛₜ',v=>join(v.group_a,v.group_b,'m = '+v.eligible_marker_n),[field('Fₛₜ','hudson_fst')],t('desc'));break;
 case 'attachment_comparison':
  from('attachment_rules','log L', 'log L',label('attachment_rule'),[field('log L','conditional_log_likelihood')],t('model'));
  from('attachment_prediction','Δlog L','log L − log L₀',label('segment','rule'),[field('Δlog L','log_ratio_to_uniform')],t('model')); break;
 case 'bond_percolation':{
  const c=errors(get('curve'),'mean_largest_component_fraction','monte_carlo_se');
  add('|Cₘₐₓ| / |V|','E(|Cₘₐₓ| / |V|)',c,v=>'p = '+v.occupancy,[field(t('means'),'mean_largest_component_fraction','plot_lower','plot_upper')],'curve',join('±1 MCSE','B = '+s.repetitions),[0,1]);break;}
 case 'mobius_contributions':{
  const axis=a.details?.evaluation?.score_unit||a.config?.evaluation?.score_unit||a.evaluation?.score_unit||t('input');
  from('group_attribution','Shapley',axis,label('group'),[field('φ','shapley_display')],t('model'));
  from('subset_terms','Möbius',axis,v=>join(Array.isArray(v.subset)?v.subset.join(' × '):v.subset,'k = '+v.order),[field('Δ','dividend_display')],t('model'));break;}
 case 'phase_order':
  from('rows','R','R = |Σw exp(iθ)| / Σw',v=>join(v.observation,'n = '+v.n_used),[field('R','phase_order')],t('desc'),[0,1]);
  from('rows','θ','rad',label('observation'),[field('arg Σw exp(iθ)','mean_direction_radians')],t('desc'));break;
 case 'sparse_operator_recovery':{
  const measurementUnit=s.measurement_unit||unit;
  add('RMSE(λ)',measurementUnit,errors(get('penalty_candidates'),'mean_block_rmse','descriptive_se'),v=>'λ / λₘₐₓ = '+v.lambda_fraction,[field('RMSE','mean_block_rmse','plot_lower','plot_upper')],'penalty_candidates',join(t('development'),'± SD(fold RMSE) / √K'));
  const scaled=get('coefficients').map(v=>{
   const b=asNumber(v.coefficient),rms=asNumber(v.training_rms);
   const value=Number.isFinite(b)&&Number.isFinite(rms)&&rms>=0?b*rms:NaN;
   return {...v,amplitude:Number.isFinite(value)?value:null};
  });
  add('βⱼ × RMS(Aⱼ)',measurementUnit,scaled,label('feature'),[field('βⱼ × RMS(Aⱼ)','amplitude')],'coefficients',join(t('fitted'),'RMS(Aⱼ) = √mean(train Aⱼ²)'));
  from('predictions','y, ŷ',measurementUnit,v=>join(v.row,v.held_out?'test':'train'),[field(t('raw'),'observed'),field('ŷ','predicted')],t('desc'));break;}
 case 'regional_signal_contrasts':{
  for(const [kind,group] of groups(get('regional_contrasts'),'uncertainty_type')){
   const useSE=kind==='sampling_standard_error', useSD=kind==='posterior_standard_deviation';
   const g=(useSE||useSD)?errors(group,'right_minus_left','uncertainty'):group;
   add('Δ = μ₂ − μ₁',unit,g,v=>join(v.window,'n₁ = '+v.left_n,'n₂ = '+v.right_n),
    [field('Δ','right_minus_left',useSE||useSD?'plot_lower':undefined,useSE||useSD?'plot_upper':undefined)],'regional_contrasts',useSE?t('oneSE'):useSD?t('oneSD'):t('desc'));
  }
  from('prespecified_window_family','log₁₀ p', 'log₁₀ p',label('window'),[field('p','log10_p_two_sided'),field('p (Holm)','log10_p_holm')],t('model'));
  break;}
 case 'fixed_graph_risk':
  from('curve','MSE(τ)',s.risk_unit||unit,v=>'τ = '+v.tau,[field('MSE(τ)','mean_risk_estimate_mse')],t('fitted'));break;
 case 'coalescent_laplace':
  from('candidate_models','L / Lₘₐₓ','L / Lₘₐₓ',label('model_id'),[field('L / Lₘₐₓ','relative_likelihood_to_best_evaluable')],t('model'),[0,1]);
  from('laplace_curves','E[exp(−sT)]',t('unitless'),v=>join(v.model_id,v.pair_type,'s = '+v.s),[field('E[exp(−sT)]','coalescence_time_transform'),field('E[exp(−sL)]','total_branch_length_transform')],t('model'),[0,1]);break;
 case 'orthogroup_prior_refit':
  for(const [trait,g] of groups(get('posterior_effects'),'trait'))add(join(t('effect'),trait),join(t('input'),trait),errors(g,'mean','sd'),label('pattern','fit'),[field(t('means'),'mean','plot_lower','plot_upper')],'posterior_effects',t('oneSD'));
  add(t('effect'),s.phenotype_unit||unit,errors(get('member_effects'),'posterior_mean','posterior_sd'),label('term','kind'),[field(t('means'),'posterior_mean','plot_lower','plot_upper')],'member_effects',t('oneSD'));
  from('variance_candidates','Pr(M)',t('mass'),label('candidate'),[field(t('prior'),'prior_weight'),field(t('post'),'posterior_weight')],t('model'),[0,1]);break;
 case 'finite_df_projection':
  from('effect_posteriors',t('effect'),unit,label('marker_id'),[field(t('post'),'posterior_mean','credible_lower','credible_upper'),field('β̂','raw_beta')],pct(params.credible_mass,'cri'));break;
 case 'observation_likelihood':{
  const counters=['exact_observed_n','censored_n','truncated_n','missing_n','uninformative_n'];
  const values=counters.filter(key=>obs(s,key)).map(key=>({name:key,n:s[key]}));
  add(t('count'),'n',values,label('name'),[field('n','n')],'summary',t('desc'));break;}
  case 'recursive_model_review':
   from('development_comparison',t('development'),s.loss_unit||a.plan?.content?.loss_unit||unit,label('candidate'),[field('mean ΔL','mean_excess_loss'),field('max ΔL','worst_excess_loss')],t('development'));break;
  case 'grouped_decision_tree':{
   const plot=r.loss_plot;
   if(!plot)break;
   const units=plot.power10?'10^'+plot.power10+' × '+s.loss_unit:s.loss_unit;
   const metric=s.metric==='brier'?'Brier':'MSE';
   add(t('groupLoss'),join(metric,units),plot.points,label('group'),
       [field(t('tree'),'tree'),field(t('trainingMean'),'baseline')],'group_losses',t('groupLossRead'),[0,0]);
   break;}
  case 'stratified_sample_allocation':
   from('allocation',t('allocation'),t('count')+' (n)',label('id'),
        [field(t('optimum'),'n'),field(t('proportional'),'proportional_reference_n')],t('allocationRead'),[0,0]);break;
   case 'contrast_support_plan':{
    const costs=[{name:t('costBudget'),value:s.budget},{name:t('minimumCost'),value:s.minimum_cost},
                 {name:t('greedyCost'),value:s.greedy_cost}].filter(row=>row.value!=null);
    add(t('collectionCost'),join(t('cost'),s.cost_unit),costs,label('name'),
        [field(t('cost'),'value')],'summary',t(s.minimum_cost==null?'collectionImpossible':'collectionRead'),[0,0]);
    break;}
  case 'causal_identification':
  from('rows','Anderson–Rubin',t('unitless'),v=>join('β = '+(Array.isArray(v.effects)?v.effects.join(', '):Object.values(v.effects||{}).join(', ')),'#'+v.candidate_index),[field('AR','statistic'),field('cα','critical_value')],t('model'));break;
 case 'inference_diagnostics':
  from('rows','rᵢ / sᵢ',t('unitless'),label('sample_id'),[field('rᵢ / sᵢ','standardized_residual')],t('fitted'));
  from('rows','diag(H)',t('unitless'),label('sample_id'),[field('hᵢᵢ','leverage')],t('fitted'),[0,1]);break;
 case 'multiobjective_loss':
  from('metrics','MAE, RMSE',unit,label('candidate_id'),[field('MAE','mae'),field('RMSE','rmse'),field('max MAE','worst_group_mae')],t('desc'));
  from('risk_curves','E[exp(−s|e|)]',t('unitless'),v=>join(v.candidate_id,'s = '+v.laplace_s),[field('E[exp(−s|e|)]','laplace_transform')],t('desc'),[0,1]);break;
 case 'functional_evidence':
  from('functional_terms',t('count'),'n',label('term_id','term_name'),[field(t('raw'),'k'),field(t('expected'),'expected_overlap')],t('desc'));
  from('functional_terms','−log₁₀ q','−log₁₀ q',label('term_id','term_name'),[field('−log₁₀ q','minus_log10_q')],t('model'));break;
 case 'categorical_association':
  from('categorical_counts',t('count'),'n',label('row','column'),[field(t('raw'),'count'),field(t('expected'),'expected_count')],t('desc'));
  for(const row of get('categorical_effect'))add(t('effect'),row.name,[row],label('direction','name'),[field(t('effect'),'estimate','ci_low','ci_high')],'categorical_effect',join(pct(row.confidence_level,'ci'),row.interval_method));
  break;
 case 'pair_identifiability':{
  const name='support_counts',g=get(name).flatMap(row=>['00','01','10','11'].map(state=>({pair:row.pair_id,scope:row.scope,state,n:row[state]})));
  add(t('count'),'n',g,label('pair','scope','state'),[field('n','n')],name,t('desc'));break;}
 case 'bayesian_sparse':
  from('credible_sets','SuSiE CS','Pr(CS) · min |r|',v=>join(v.set_id,'m = '+v.group_n),[field('Pr(CS)','coverage'),field('min |r|','min_abs_corr')],t('post'),[0,1]);break;
 case 'bayesian_gformula':
 case 'bayesian_mr_cause':
 case 'bayesian_causal_forest':{
  const name=get('causal_effect').length?'causal_effect':'summary',global=name==='summary'?[s]:get(name);
  add(t('effect'),global[0]?.unit||unit,global,label('estimand'),[field(t('means'),'mean','lower','upper')],name,pct(global[0]?.credible_mass,'cri'));
  const comparison=get('causal_comparison').flatMap(v=>Array.isArray(v.elpd)?v.elpd:[]);
  add('ΔELPD','ΔELPD',errors(comparison,'delta_elpd','se_delta_elpd'),label('model1','model2'),[field('ΔELPD','delta_elpd','plot_lower','plot_upper')],'causal_comparison.elpd',t('oneSE'));
  const local=get('pointwise_cate').length?'pointwise_cate':'rows';
  if(get(local).some(v=>'sample_id' in v))from(local,'CATE',unit,label('sample_id'),[field(t('means'),'mean','lower','upper')],pct(s.credible_mass,'cri'));break;}
 case 'bayesian_phylogeny':
  for(const row of rows)add(row.parameter,row.unit,[row],label('distribution'),[field(t('median'),'median','lower','upper')],'rows',pct(params.credible_mass,'cri'));break;
 case 'bayesian_selection':
  from('observation_rows','p(t)','p = k / n',v=>join('t = '+v.generation,'n = '+v.sampled_allele_copies),[field('k / n','observed_frequency')],t('raw'),[0,1]);
  add('s',s.unit||'s',[s],v=>join('Nₑ = '+v.Ne_fixed,'h = '+v.h_fixed),[field(t('median'),'median','lower','upper')],'summary',pct(params.credible_mass,'cri'));
  from('prior_sensitivity','s',s.unit||'s',label('prior'),[field(t('median'),'median','lower','upper')],pct(params.credible_mass,'cri'));break;
 case 'conditional_joint':{
  const name='final__joint_effects';
  add(t('effect'),join(t('input'),'Δy / Δg'),errors(get(name),'beta','se'),label('marker_id'),[field('β̂','beta','plot_lower','plot_upper')],name,join(t('oneSE'),t('selected')));break;}
 case 'posterior_value':
  for(const [trait,g] of groups(rows,'trait'))add(join(t('effect'),trait),join(t('input'),trait),g,label('pattern','model'),[field('E[(Y−δ)₊]','expected_excess'),field('E[(δ−Y)₊]','expected_shortfall')],'rows',t('post'));break;
 case 'posterior_check':
  from('rows','CDF / DKW',t('unitless'),v=>join(v.pattern,v.trait,'n = '+v.draw_n),[field('sup |Fₙ − F|','CDF_supremum_error'),field('ε(DKW)','DKW_bound')],t('model'));break;
 case 'list_risk':
  from('rows','Pr(error)',t('unitless'),v=>join(v.trait,v.ordering,'n = '+v.candidate_n),[field('Pr(sign error)','mean_direction_risk_envelope'),field('Pr(target failure)','mean_target_risk_envelope')],t('range'),[0,1]);break;
 case 'ranking_sensitivity':
  from('summary',t('range'),'rank',label('pattern','trait','stratum'),[field(t('median'),'rank_median','rank_min','rank_max')],t('range'));break;
 case 'response_similarity':
  from('rows','cos θ','cos θ',label('pattern_a','pattern_b','model'),[field('cos θ','signed_cosine')],t('desc'),[-1,1]);
  from('spectrum_rows','σⱼ² / Σσ²',t('unitless'),label('model','index'),[field('σⱼ² / Σσ²','energy_share')],t('desc'),[0,1]);break;
 case 'response_geometry':
  from('modules__response_geometry__profile_rows','C',t('unitless'),label('pattern','model'),[field('C','cancellation')],t('desc'),[0,1]);break;
 case 'sign_state_agreement':
  from('modules__sign_state_agreement__rows','TV / 1−TV',t('unitless'),label('pattern','trait','model_a','model_b'),[field('TV','total_variation'),field('1 − TV','shared_state_mass')],t('desc'),[0,1]);break;
 case 'hypothesis_family':{
  const converted=get('family_tests').map(v=>({...v,raw:obs(v,'log_p_value')?-asNumber(v.log_p_value)/Math.LN10:null,adjusted:obs(v,'log_adjusted_p_value')?-asNumber(v.log_adjusted_p_value)/Math.LN10:null}));
  add('−log₁₀ p','−log₁₀ p',converted,label('test_id'),[field('p','raw'),field('p ('+(s.adjustment||'adjusted')+')','adjusted')],'family_tests',join('α = '+s.alpha,s.error_target));break;}
 }
 return out;
}
window.OryviaAdditionalMethodPlots={panels};
})();
