/* Each panel is a projection of the saved estimate, with no refit in the browser. */
(() => {
'use strict';
const locales = ['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words = {
  observed:['实测','實測','Observed','Observé','Observado','Behatua','Observat'],
  expected:['预测','預測','Predicted','Prédit','Predicho','Iragarria','Predit'],
  blank:['拟合空白','擬合空白','Fitted blank','Blanc ajusté','Blanco ajustado','Hondo doitua','Blanc ajustat'],
  enrichment:['相对空白的富集','相對空白的富集','Enrichment over blanks','Enrichissement sur blanc','Enriquecimiento sobre blancos','Hondoarekiko aberastea','Enriquiment sobre blancs'],
  model:['模型比较','模型比較','Model comparison','Comparaison des modèles','Comparación de modelos','Ereduen alderaketa','Comparació de models'],
  selected:['选定','選定','Selected','Retenu','Elegido','Hautatua','Triat'],
  depth:['文库总计数','文庫總計數','Library count','Taille de la bibliothèque','Recuento de biblioteca','Liburutegiko kontaketa','Recompte de biblioteca'],
  fraction:['比例','比例','Fraction','Fraction','Fracción','Frakzioa','Fracció'],
  desc:['描述性估计','描述性估計','Descriptive estimates','Estimations descriptives','Estimaciones descriptivas','Zenbatespen deskribatzaileak','Estimacions descriptives'],
  unit:['原始量尺','原始量尺','Original scale','Échelle originale','Escala original','Jatorrizko eskala','Escala original'],
  qloss:['交叉验证分位损失','交叉驗證分位損失','Cross-validated quantile loss','Perte quantile en validation croisée','Pérdida cuantil en validación cruzada','Kuantil-galera balidazio gurutzatuan','Pèrdua quantílica en validació creuada'],
  gain:['相对基线的增益','相對基線的增益','Gain over baseline','Gain sur la référence','Mejora sobre referencia','Erreferentziarekiko hobekuntza','Guany sobre referència'],
  rank:['基因型方差排序','基因型變異數排序','Genotype variance rank','Rang des variances par génotype','Rango de varianza por genotipo','Genotipoen bariantza-maila','Rang de variància per genotip'],
  raw:['原始','原始','Original','Initial','Original','Jatorrizkoa','Original'],
  alternate:['变换后','變換後','Transformed','Transformé','Transformado','Eraldatua','Transformat'],
  noise:['重复测量噪声','重複量測噪聲','Replicate variability','Variabilité des répétitions','Variabilidad de réplicas','Errepliken aldakortasuna','Variabilitat de rèpliques'],
  adjusted:['扣除噪声后的方差','扣除噪聲後的變異數','Noise-adjusted variance','Variance corrigée du bruit','Varianza corregida por ruido','Zarataren araberako bariantza zuzendua','Variància corregida pel soroll'],
  empirical:['重复间估计','重複間估計','Between replicates','Entre répétitions','Entre réplicas','Errepliken artean','Entre rèpliques'],
  binomial:['条件二项','條件二項','Conditional binomial','Binomial conditionnel','Binomial condicional','Binomial baldintzatua','Binomial condicional'],
  bounded:['有界方差组差','有界變異數組差','Bounded variance contrast','Contraste de variances bornées','Contraste de varianzas acotadas','Bariantza mugatuen kontrastea','Contrast de variàncies acotades'],
  family:['同时置信区间','同時信賴區間','Simultaneous interval','Intervalle simultané','Intervalo simultáneo','Aldibereko tartea','Interval simultani'],
  replicate:['重复验证','重複驗證','Independent replication','Réplication indépendante','Replicación independiente','Erreplikazio independentea','Replicació independent'],
  discovery:['原队列','原族群','Discovery','Découverte','Descubrimiento','Aurkikuntza','Descobriment'],
  posterior:['效应的后验区域概率','效應的後驗區域機率','Posterior region probability','Probabilité a posteriori par région','Probabilidad posterior por región','Eskualdeko a posteriori probabilitatea','Probabilitat posterior per regió'],
  confirmation:['独立确认','獨立確認','Held-out confirmation','Confirmation indépendante','Confirmación independiente','Balidazio independentea','Confirmació independent'],
  residual:['预测残差','預測殘差','Prediction residual','Résidu de prédiction','Residuo de predicción','Iragarpen-hondarra','Residu de predicció'],
  target:['方差目标与预测','變異數目標與預測','Variance target and predictions','Cible de variance et prédictions','Objetivo de varianza y predicciones','Bariantza-helburua eta iragarpenak','Objectiu de variància i prediccions'],
  group:['按组','分組','By group','Par groupe','Por grupo','Taldeka','Per grup'],
  split:['方差分解','變異數分解','Variance decomposition','Décomposition de la variance','Descomposición de varianza','Bariantzaren deskonposizioa','Descomposició de la variància'],
  transport:['分布间距离分解','分布間距離分解','Distribution distance components','Composantes de la distance entre distributions','Componentes de la distancia entre distribuciones','Banaketen distantziaren osagaiak','Components de la distància entre distribucions'],
  additive:['加性','加性','Additive','Additif','Aditivo','Gehigarria','Additiu'],
  proportional:['比例','比例','Proportional','Proportionnel','Proporcional','Proportzionala','Proporcional'],
  within:['层内','層內','Within strata','Intrastrate','Intraestratos','Geruzen barruan','Dins dels estrats'],
  between:['层间','層間','Between strata','Interstrates','Entre estratos','Geruzen artean','Entre estrats'],
  total:['总量','總量','Total','Total','Total','Guztira','Total'],
  location:['位置','位置','Location','Position','Ubicación','Kokapena','Localització'],
  scale:['尺度','尺度','Scale','Échelle','Escala','Eskala','Escala'],
  shape:['形状','形狀','Shape','Forme','Forma','Forma','Forma'],
  pathway:['祖先路径','祖先路徑','Ancestral path','Chemin ancestral','Ruta ancestral','Arbasoen bidea','Camí ancestral'],
  bounds:['识别界限','識別界限','Identification bounds','Bornes d’identification','Límites de identificación','Identifikazio-mugak','Límits d’identificació'],
  conditional:['模型条件下','模型條件下','Conditional on the model','Sous le modèle','Condicional al modelo','Eredupean','Condicional al model'],
  selection:['调参数据','調參資料','Tuning data','Données de réglage','Datos de ajuste','Doikuntza-datuak','Dades d’ajust'],
  point:['百分点','百分點','percentage points','points de pourcentage','puntos porcentuales','ehuneko-puntu','punts percentuals']
};
const t = key => words[key][Math.max(0,locales.indexOf(window.OryviaI18n?.locale || 'zh-Hans'))];
const join = (...terms) => terms.filter(v => v !== undefined && v !== null && v !== '').join(' · ');
const F = (label,key,lo,hi) => ({label,key,lo,hi});
const table = (tables,key) => Array.isArray(tables[key]) ? tables[key] : [];
const finite = v => typeof v === 'number' && Number.isFinite(v);
const has = v => finite(v) || (typeof v === 'string' &&
  (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(v.trim()) && Number.isFinite(Number(v)) ||
   /^[+-]?\d+\/(?!0+$)\d+$/.test(v.trim())));
const keyfields = (...keys) => row => join(...keys.map(k=>row[k]));
const seRows = (rows,est,se) => rows.map(row => {
  if (!finite(row[est]) || !finite(row[se]) || row[se]<0) return row;
  const lo=row[est]-row[se],hi=row[est]+row[se];
  return {...row,one_se_lo:finite(lo)?lo:null,one_se_hi:finite(hi)?hi:null};
});
function panels(r) {
  const tables=r.tables||{},s=r.summary||{},out=[];
  const data=key=>table(tables,key);
  const add=(source,rows,title,axis,identify,series,note,options={})=>{
    const used=series.filter(q=>rows.some(row=>has(row[q.key]) || (has(row[q.lo])&&has(row[q.hi]))));
    if(!used.length)return;
    const visible=rows.filter(row=>(!options.xKey || has(row[options.xKey]))&&used.some(q=>has(row[q.key])||(has(row[q.lo])&&has(row[q.hi]))));
    if(visible.length)out.push({source,rows:visible,title,axis,identify,series:used,note,...options});
  };
  const from=(source,...args)=>add(source,data(source),...args);
  const xy=(xLabel,xKey)=>({mode:'xy',xLabel,xKey});
  const plan=r.receipt?.content?.review_plan?.content || {};
  const lossUnit=s.loss_unit||plan.loss_unit;
  const unit=s.measurement_unit||s.unit||((lossUnit||'').match(/^\((.+)\)(?:\^2|²)$/)||[])[1]||t('unit');
  const squared='('+unit+')²',des=t('desc'),group=keyfields('group');
  if(r.method_id==='variance_repeatability' && s.mode==='binomial_replicates'){
    const vu=s.unit==='percent'?'('+t('point')+')²':'p²';
    const label=v=>join(v.population,v.group,`n=${v.n_complete}/${v.n_submitted}`);
    const bin=F(t('binomial'),'binomial_mean_variance'),emp=F(t('empirical'),'empirical_mean_variance');
    from('replicate_noise_groups',join(t('noise'),t('group')),vu,label,[bin,emp],des);
    from('replicate_noise_groups',t('adjusted'),vu,label,[F(t('observed'),'observed_variance'),F(t('binomial'),'binomial_adjusted_variance'),F(t('empirical'),'empirical_adjusted_variance')],des);
    from('replicate_noise_contrasts','Δ · '+t('adjusted'),vu,v=>join(v.population,v.group_b+' − '+v.group_a,'n='+v.n_b+'/'+v.n_a),[F(t('observed'),'difference_observed_variance'),F(t('binomial'),'difference_binomial_adjusted_variance'),F(t('empirical'),'difference_empirical_adjusted_variance')],des);
    from('replicate_noise_materials',t('noise'),vu,v=>join(v.id,v.group,v.measured+'/'+v.planned),[bin,emp],des,xy(s.unit==='percent'?'%':t('fraction'),'observed_mean'));
  }
  if(r.method_id==='background_likelihood' && s.mode==='blank_composition'){
    const mark=v=>join(v.id,v.feature,v.batch);
    from('target_enrichment',join(t('enrichment'),s.feature),s.unit||t('fraction'),mark,[F(t('observed'),'observed_fraction'),F(t('blank'),'fitted_blank_fraction')],des,xy(t('depth'),'total'));
    from('target_enrichment',t('enrichment')+' · P, q','P, q',mark,[F('P (rank)','rank_p'),F('q (BY)','q_BY')],t('conditional'),xy('Δ '+t('fraction'),'signed_fraction_difference'));
    from('blank_model_selection',join(t('blank'),t('model')),'ln Pr(Y) [nat]',v=>join(v.family,v.selected?t('selected'):''),[F('⟨ln Pr(Y)⟩','mean_tuning_log_probability')],t('selection'));
  }
  if(r.method_id==='variance_association'){
    const review=s.scale_fit?.quantile_scale_review, scores=Array.isArray(review?.scores)?review.scores:[];
    const src='summary.scale_fit.quantile_scale_review.scores';
    const label=v=>join('λ = '+v.power,v.power===s.scale_fit?.power?t('selected'):'');
    const scored=join('K='+review?.group_folds,'n='+review?.calibration_groups,'L / yₘₐₓ');
    add(src,scores,t('qloss'),'L [1]',label,[F('L','loss')],scored);
    add(src,seRows(scores,'gain_over_raw','cluster_gain_se'),join(t('qloss'),t('gain')),'ΔL [1]',label,[F('L₁ − Lλ','gain_over_raw','one_se_lo','one_se_hi')],join(scored,'±1 SE'));
    const ranks=[];
    for(const row of data('scale_direction'))for(const [gt,raw] of Object.entries(row.raw_rank||{}))
      ranks.push({gt,raw,alternative:row.alternative_rank?.[gt],marker:row.marker,population:row.population});
    add('scale_direction',ranks,t('rank'),'rank (0, 1, …)',keyfields('marker','population','gt'),[F(t('raw'),'raw'),F(t('alternate'),'alternative')],des);
    const bounded=data('bounded_variance_contrasts');
    for(const alpha of new Set(bounded.map(row=>row.alpha))){
      const subset=bounded.filter(row=>row.alpha===alpha);
      const bounds=subset.map(v=>({...v,negMargin:has(v.margin)?'-'+String(v.margin).trim().replace(/^[+-]/,''):null}));
      add('bounded_variance_contrasts',bounds,t('bounded'),squared,v=>join(v.marker,v.population,v.genotype_b+' − '+v.genotype_a,'n='+v.n_b+'/'+v.n_a),[F('Δs²','difference','ci_lower','ci_upper'),F('−δ','negMargin'),F('+δ','margin')],join(t('family'),finite(alpha)?Number(((1-alpha)*100).toPrecision(6))+'%':'', 'm='+subset[0].family_size));
    }
  }
  if(r.method_id==='effect_relevance'){
    const rep=data('replication'), label=keyfields('id','source');
    const discovery=new Map(data('effect_intervals').map(x=>[x.id,x]));
    const stages=rep.flatMap(x=>{
      const first=discovery.get(x.id), second={id:x.id,source:x.source||t('replicate'),b:x.replication_estimate,se:x.replication_se};
      return first?[{id:x.id,source:t('discovery'),b:first.estimate,se:first.se},second]:[second];
    });
    add('effect_intervals / replication',seRows(stages,'b','se'),t('replicate'),unit,label,[F('β̂','b','one_se_lo','one_se_hi')],'±1 SE');
    add('replication',seRows(rep,'difference','difference_se'),t('replicate')+' − '+t('discovery'),unit,label,[F('Δβ̂','difference','one_se_lo','one_se_hi')],'±1 SE');
    from('posterior_regions',t('posterior'),'Pr',keyfields('id'),[F('Pr(β < −δ)','below'),F('Pr(|β| ≤ δ)','within'),F('Pr(β > δ)','above')],t('conditional'),{limits:[0,1]});
  }
  if(r.method_id==='normalization_review'){
    const res=data('confirmation_residuals');
    for(const model of new Set(res.map(v=>v.model))){
      const rows=res.filter(v=>v.model===model);
      add('confirmation_residuals',rows,join(t('confirmation'),t('residual'),model),join('y − ŷ',unit),keyfields('id','group'),[F('y − ŷ','raw_prediction_residual')],des,xy(join('ŷ',unit),'prediction'));
    }
    from('confirmation_groups',join(t('confirmation'),t('gain')),lossUnit||'ΔL',v=>join(v.group,'n='+v.units),[F('ΔL','gain')],des);
  }
  if(r.method_id==='variance_forecast_review'){
    const label=keyfields('group','id','condition');
    const loss=[F('L · '+t('additive'),'additive_loss'),F('L · '+t('proportional'),'proportional_loss')];
    const target=s.target==='paired_difference'?'(y₁ − y₂)² / 2':'(y − m)²';
    from('confirmation_observations',join(t('confirmation'),t('target')),s.squared_response_unit||squared,label,[F(target,'variance_target'),F(t('additive'),'additive_variance'),F(t('proportional'),'proportional_variance')],des,xy(join('m',unit),'mean'));
    for(const key of ['development_groups','confirmation_groups']){
      const note=key==='confirmation_groups'?t('confirmation'):t('selection');
      from(key,join(note,t('model')),s.loss_unit||'1',group,loss,des);
      from(key,join(note,t('gain')),s.loss_unit||'1',group,[F('L (A) − L (P)','additive_minus_proportional')],join('A = '+t('additive'),'P = '+t('proportional')));
    }
  }
  if(r.method_id==='count_shape_diagnostics'){
    const label=v=>join(v.group,'E='+v.exposure,'n='+v.test_n);
    add('count_strata',seRows(data('count_strata'),'zip_minus_nb_log_score','conditional_se'),t('model')+' · ZIP − NB','Δ ln Pr(Y) [nat]',label,[F('Δ ln Pr(Y)','zip_minus_nb_log_score','one_se_lo','one_se_hi')],join(t('conditional'),'±1 SE'));
  }
  if(r.method_id==='population_bias'){
    from('variance_components',t('split'),s.variance_unit||squared,keyfields('level','group'),[F(t('total'),'total'),F(t('within'),'within_strata'),F(t('between'),'between_strata')],des);
    from('distribution_transport','W₂² · '+t('transport'),squared,keyfields('scope','stratum'),[F(t('location'),'location_squared'),F(t('scale'),'scale_squared'),F(t('shape'),'shape_squared')],des);
  }
  if(r.method_id==='ancestral_variance' && s.mode==='joint_path'){
    from('histories',t('pathway')+' · Pr(h)','Pr(h)',keyfields('history'),[F('Pr(h)','posterior_mass'),F('Pr(h | C)','conditional_history_weight')],t('conditional'),{limits:[0,1]});
    from('ancestral_node_frequencies',t('pathway')+' · E[p]','E[p]',keyfields('node','state'),[F('E[p]','mean')],t('conditional'),{limits:[0,1]});
    const steps=s.path||[];
    from('signed_changes',t('pathway')+' · Δp','Δp',keyfields('state'),[F('Δ₁','first_change'),F('Δ₂','second_change'),F('Δ₁ + Δ₂','net_change')],join(t('conditional'),steps.join(' → ')));
    from('covariance_decomposition',t('pathway')+' · '+t('split'),'p²',keyfields('state','component'),[F('Var(Δ₁)','first_variance'),F('Var(Δ₂)','second_variance'),F('Cov(Δ₁, Δ₂)','adjacent_covariance')],t('conditional'));
    from('path_total_variation',t('pathway')+' · TV','TV',v=>v.from_node+' → '+v.to_node,[F('TV(E[p])','TV_of_means'),F('E[TV]','mean_TV','mean_TV_lower','mean_TV_upper')],t('bounds'),{limits:[0,1]});
  }
  return out;
}
window.OryviaVarianceFollowup={panels};
})();
