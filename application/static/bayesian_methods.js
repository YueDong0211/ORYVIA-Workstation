/* Input adapters for joint effects, sparse signals, causal forests and evolution. */
(()=>{'use strict';
const ids=['bayesian_joint','bayesian_sparse','conditional_joint','bayesian_causal_forest','bayesian_phylogeny','bayesian_selection'];
const matrixIds=ids.slice(0,3),locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
 regionalInput:['同一群体的区域充分统计量','同一族群的區域充分統計量','Within-cohort regional sufficient statistics','Statistiques suffisantes régionales de la cohorte','Estadísticos suficientes regionales de la cohorte','Kohorte bereko eskualdeko estatistiko nahikoak','Estadístics suficients regionals de la cohort'],
 regionalN:['分析样本数','分析樣本數','Samples analysed','Échantillons analysés','Muestras analizadas','Aztertutako laginak','Mostres analitzades'],
 aligned:['使用已对齐矩阵','使用已對齊矩陣','Use aligned matrices','Utiliser les matrices alignées','Usar matrices alineadas','Erabili lerrokatutako matrizeak','Utilitza les matrius alineades'],
 import:['导入表型与基因型','匯入表現型與基因型','Import phenotypes and genotypes','Importer phénotypes et génotypes','Importar fenotipos y genotipos','Inportau fenotipoak eta genotipoak','Importa fenotips i genotips'],
 phenotype:['分析表型','分析表現型','Phenotype','Phénotype','Fenotipo','Fenotipoa','Fenotip'],
 choose:['请选择','請選擇','Select','Sélectionner','Seleccionar','Aukeratu','Selecciona'],
 all:['纳入全部基因型列','納入全部基因型欄','Include all genotype columns','Inclure toutes les colonnes génotypiques','Incluir todas las columnas genotípicas','Sartu genotipo-zutabe guztiak','Inclou totes les columnes genotípiques'],
 markers:['指定候选列，每行一个 ID','指定候選欄，每行一個 ID','Selected marker IDs, one per line','Identifiants des marqueurs, un par ligne','Identificadores de marcadores, uno por línea','Markatzaile IDak, bat lerroko','Identificadors de marcadors, un per línia'],
 adjustment:['同时使用已对齐的协变量与亲缘关系矩阵。完全相同的基因型列合并为一个统计组。','同時使用已對齊的共變量及親緣關係矩陣。完全相同的基因型欄合併為一個統計組。','Use aligned covariates and kinship. Identical genotype columns form one statistical group.','Utiliser les covariables et l’apparentement alignés. Les colonnes identiques forment un seul groupe statistique.','Se usan covariables y parentesco alineados. Las columnas idénticas forman un grupo estadístico.','Erabili lerrokatutako kobariableak eta ahaidetasuna. Zutabe berdinek talde estatistiko bakarra osatzen dabe.','S’utilitzen covariables i parentiu alineats. Les columnes idèntiques formen un grup estadístic.'],
 mode:['参数方案','參數方案','Parameter strategy','Choix des paramètres','Estrategia de parámetros','Parametroen estrategia','Estratègia de paràmetres'],
 default:['推荐设置','建議設定','Recommended','Recommandé','Recomendado','Gomendatua','Recomanat'],
 manual:['手动设置','手動設定','Manual','Manuel','Manual','Eskuzkoa','Manual'],
 data_driven:['数据驱动选择','資料驅動選擇','Data-driven selection','Sélection par les données','Selección por datos','Datu bidezko hautaketa','Selecció basada en dades'],
 ridge_lambda:['收缩强度 λ','收縮強度 λ','Shrinkage λ','Régularisation λ','Contracción λ','Uzkurdura λ','Contracció λ'],
 L:['信号数上限 L','訊號數上限 L','Signal limit L','Nombre maximal de signaux L','Límite de señales L','Seinale-muga L','Límit de senyals L'],
 max_signals:['条件信号数上限','條件訊號數上限','Maximum conditional signals','Nombre maximal de signaux conditionnels','Máximo de señales condicionales','Baldintzapeko seinaleen muga','Màxim de senyals condicionals'],
 credible_mass:['可信水平','可信水準','Credible level','Niveau de crédibilité','Nivel creíble','Sinesgarritasun-maila','Nivell creïble'],
 alpha:['条件检验 α','條件檢定 α','Conditional test α','Test conditionnel α','Prueba condicional α','Baldintzapeko proba α','Contrast condicional α'],
 kinship_h2:['背景亲缘协方差比例','背景親緣共變異數比例','Background kinship covariance fraction','Part de covariance d’apparentement','Fracción de covarianza de parentesco','Ahaidetasun-kobariantza zatia','Fracció de covariància de parentiu'],
 null_reml:['自动估计','自動估計','Estimate automatically','Estimer automatiquement','Estimar automáticamente','Estimau automatikoki','Estima automàticament'],
 refine:['检查局部最优并细化','檢查局部最佳解並細化','Refine local optima','Affiner les optima locaux','Refinar óptimos locales','Findu tokiko optimoak','Refina òptims locals'],
 max_iter:['迭代次数上限','迭代次數上限','Maximum iterations','Itérations maximales','Máximo de iteraciones','Iterazino-muga','Màxim d’iteracions'],
 runtime:['原生计算环境','原生計算環境','Native runtime','Environnement natif','Entorno nativo','Jatorrizko ingurunea','Entorn natiu'],
 checking:['正在检查','正在檢查','Checking','Vérification','Comprobando','Egiaztatzen','Comprovant'],
 ready:['已就绪','已就緒','Ready','Prêt','Listo','Prest','Preparat'],
 missing:['需要配置','需要設定','Setup required','Configuration requise','Requiere configuración','Konfigurazinoa behar da','Cal configurar'],
 nativeDemo:['载入模拟数据','載入模擬資料','Load simulated data','Charger des données simulées','Cargar datos simulados','Kargau simulatutako datuak','Carrega dades simulades'],
 exposure:['二元暴露或携带列','二元暴露或攜帶欄','Binary exposure or carrier column','Exposition binaire ou colonne de présence','Exposición binaria o columna de presencia','Esposizino bitarra edo presentzia-zutabea','Exposició binària o columna de presència'],
 covariates:['暴露前协变量','暴露前共變量','Pre-exposure covariates','Covariables antérieures à l’exposition','Covariables anteriores a la exposición','Esposizino aurreko kobariableak','Covariables anteriors a l’exposició'],
 rationale:['协变量选择依据','共變量選擇依據','Adjustment rationale','Justification de l’ajustement','Justificación del ajuste','Doikuntzaren arrazoia','Justificació de l’ajust'],
 definition:['暴露含义','暴露定義','Exposure definition','Définition de l’exposition','Definición de exposición','Esposizinoaren definizinoa','Definició de l’exposició'],
 design:['研究设计','研究設計','Study design','Plan d’étude','Diseño del estudio','Ikerketa-diseinua','Disseny de l’estudi'],
 unspecified:['未指定','未指定','Unspecified','Non précisé','Sin especificar','Zehaztu barik','Sense especificar'],
 observational:['观察研究','觀察研究','Observational','Observationnel','Observacional','Behaketazkoa','Observacional'],
 randomized:['随机分配','隨機分配','Randomized','Randomisé','Aleatorizado','Ausazkotua','Aleatoritzat'],
 burnin:['预热迭代','暖身迭代','Warm-up iterations','Itérations de chauffe','Iteraciones de calentamiento','Beroketa-iterazinoak','Iteracions d’escalfament'],
 draws:['每链保留抽样','每鏈保留抽樣','Retained draws per chain','Tirages conservés par chaîne','Muestras conservadas por cadena','Kate bakotxeko laginak','Mostres conservades per cadena'],
 chains:['独立链数','獨立鏈數','Independent chains','Chaînes indépendantes','Cadenas independientes','Kate independenteak','Cadenes independents'],
 tree:['带枝长的 Newick 系统树','含枝長的 Newick 系統樹','Newick tree with branch lengths','Arbre Newick avec longueurs de branches','Árbol Newick con longitudes de ramas','Newick zuhaitza adar-luzerekin','Arbre Newick amb longituds de branca'],
 tips:['叶端表型：ID、数值，两列用制表符分隔','葉端表現型：ID、數值，兩欄以定位字元分隔','Tip phenotypes: ID and value, tab-separated','Phénotypes terminaux : ID et valeur séparés par tabulation','Fenotipos terminales: ID y valor separados por tabulación','Muturreko fenotipoak: IDa eta balioa tabuladorez bereizita','Fenotips terminals: ID i valor separats per tabulació'],
 trajectory:['时间频率：世代、目标等位基因数、采样等位基因总数','時間頻率：世代、目標等位基因數、取樣等位基因總數','Time series: generation, allele count, sampled allele copies','Série temporelle : génération, nombre d’allèles, copies échantillonnées','Serie temporal: generación, recuento alélico, copias muestreadas','Denbora-seriea: belaunaldia, alelo kopurua, lagindutako kopiak','Sèrie temporal: generació, recompte al·lèlic, còpies mostrejades'],
 Ne:['有效群体大小 Ne（必填）','有效族群大小 Ne（必填）','Effective population size Ne (required)','Taille efficace Ne (requise)','Tamaño efectivo Ne (obligatorio)','Ne populazio-tamaina eraginkorra (beharrezkoa)','Mida efectiva Ne (obligatòria)'],
 h:['杂合子显性系数 h','異型合子顯性係數 h','Heterozygote dominance h','Dominance de l’hétérozygote h','Dominancia del heterocigoto h','Heterozigotoaren dominantzia h','Dominància de l’heterozigot h'],
 dataNeed:['导入对应数据后选择列，或载入示例。','匯入對應資料後選擇欄位，或載入範例。','Import the matching data and choose columns, or load an example.','Importez les données et choisissez les colonnes, ou chargez un exemple.','Importe los datos y elija columnas, o cargue un ejemplo.','Inportau datuak eta aukeratu zutabeak, edo kargau adibidea.','Importa les dades i tria columnes, o carrega un exemple.'],
 rows:['结果条目','結果項目','Result entries','Résultats','Resultados','Emaitzak','Resultats'],
 sets:['可信集合','可信集合','Credible sets','Ensembles crédibles','Conjuntos creíbles','Multzo sinesgarriak','Conjunts creïbles'],
 convergence:['拟合诊断','擬合診斷','Fit diagnostics','Diagnostic de l’ajustement','Diagnóstico del ajuste','Doikuntzaren diagnostikoa','Diagnòstic de l’ajust'],
 inspect:['查看模型与诊断','檢視模型及診斷','Inspect model and diagnostics','Examiner le modèle et les diagnostics','Examinar modelo y diagnóstico','Ikusi eredua eta diagnostikoa','Examina el model i el diagnòstic']
};
const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Object.assign(L,{
 savedSource:['使用这次分析的原始矩阵','使用此分析的原始矩陣','Use this analysis’s original matrices','Utiliser les matrices originales de cette analyse','Usar las matrices originales de este análisis','Erabili analisi honen jatorrizko matrizeak','Utilitza les matrius originals d’aquesta anàlisi'],
 effectPlot:['联合效应与可信区间','聯合效應與可信區間','Joint effects and credible intervals','Effets conjoints et intervalles crédibles','Efectos conjuntos e intervalos creíbles','Baterako efektuak eta tarte sinesgarriak','Efectes conjunts i intervals creïbles'],
 pipPlot:['候选组纳入概率','候選組納入機率','Group inclusion probabilities','Probabilités d’inclusion des groupes','Probabilidades de inclusión de grupos','Taldeen inklusino-probabilitateak','Probabilitats d’inclusió dels grups'],
 plotLimit:['最多显示 15 组；完整结果见下表。','最多顯示 15 組；完整結果見下表。','Showing up to 15 groups; the complete results are tabulated below.','Jusqu’à 15 groupes ; résultats complets dans le tableau.','Se muestran hasta 15 grupos; resultados completos en la tabla.','Gehienez 15 talde; emaitza guztiak beheko taulan.','Es mostren fins a 15 grups; resultats complets a la taula.'],
 capReached:['已到达设置的信号数上限；请查看选择路径。','已達設定的訊號數上限；請檢視選擇路徑。','The configured signal limit was reached; inspect the selection path.','La limite de signaux est atteinte ; examinez le parcours de sélection.','Se alcanzó el límite de señales; examine la ruta de selección.','Seinale-mugara heldu da; aztertu hautaketa-bidea.','S’ha arribat al límit de senyals; examina la ruta de selecció.']
});
Object.assign(L,{
 L_grid:['候选信号上限（1–6 个整数，范围 1–50）','候選訊號上限（1–6 個整數，範圍 1–50）','Candidate signal limits (1–6 integers, each 1–50)','Limites candidates (1–6 entiers de 1 à 50)','Límites candidatos (1–6 enteros de 1 a 50)','Hautagai-mugak (1–6 zenbaki oso, 1–50 artean)','Límits candidats (1–6 enters d’1 a 50)'],
 folds:['交叉验证折数','交叉驗證折數','Cross-validation folds','Plis de validation croisée','Pliegues de validación cruzada','Balidazino gurutzatuko tolesak','Plecs de validació creuada'],
 seed:['划分随机种子','劃分隨機種子','Split random seed','Graine de partition','Semilla de partición','Partizinoaren ausazko hazia','Llavor de partició'],
 sparseAutomatic:['在训练折内拟合预处理，用留出预测误差从候选范围选择 L。下方可信水平由你设定；不是通过预测误差学习。','在訓練折內擬合前處理，以留出預測誤差從候選範圍選擇 L。下方可信水準由你設定，並非由預測誤差學習。','Preprocessing is fitted within each training fold; held-out prediction error selects L from the candidate limits. You set the credible level separately.','Le prétraitement est ajusté dans chaque pli d’entraînement ; l’erreur hors pli choisit L parmi les candidats. Vous fixez séparément le niveau de crédibilité.','El preprocesamiento se ajusta en cada pliegue de entrenamiento; el error de validación selecciona L entre los candidatos. El nivel creíble se fija por separado.','Aurreprozesatzea entrenamendu-toles bakotxean doitzen da; kanpoan utzitako iragarpen-erroreak L hautatzen dau. Sinesgarritasun-maila zuk ezartzen dozu.','El preprocessament s’ajusta dins de cada plec d’entrenament; l’error de validació tria L entre els candidats. El nivell creïble es fixa per separat.'],
 conditionalDefault:['条件 t 门槛（默认）','條件 t 門檻（預設）','Conditional t gate (default)','Seuil t conditionnel (défaut)','Umbral t condicional (predeterminado)','Baldintzapeko t atalasea (lehenetsia)','Llindar t condicional (predeterminat)'],
 conditionalManual:['条件 t 门槛（手动）','條件 t 門檻（手動）','Conditional t gate (manual)','Seuil t conditionnel (manuel)','Umbral t condicional (manual)','Baldintzapeko t atalasea (eskuzkoa)','Llindar t condicional (manual)'],
 conditionalBic:['BIC 选模','BIC 選模','BIC model selection','Sélection par BIC','Selección por BIC','BIC bidezko eredu-hautaketa','Selecció per BIC'],
 bicScope:['按 BIC 改善进行前向与后向选模；α 不参与这一选择。保存的 α 在切回条件 t 检验时使用。BIC 路径不提供选择后错误率控制。','依 BIC 改善進行前向與後向選模；α 不參與此選擇。儲存的 α 在切回條件 t 檢定時使用。BIC 路徑不提供選擇後錯誤率控制。','Forward and backward moves require a BIC improvement. The saved α is inactive here and is retained for the conditional t gate. The BIC path does not control post-selection error rates.','Chaque pas avant ou arrière exige une amélioration du BIC. Le α conservé est inactif ici et sert au seuil t conditionnel. Ce parcours ne contrôle pas l’erreur après sélection.','Cada paso hacia delante o atrás exige mejorar BIC. El α guardado está inactivo y se conserva para el umbral t condicional. Esta ruta no controla el error posterior a la selección.','Aurrera edo atzera egiteko BIC hobetu behar da. Gordetako α ez da hemen erabiltzen; baldintzapeko t atalaserako gordetzen da. Bideak ez dau hautaketa osteko errore-tasa kontrolatzen.','Cada pas endavant o enrere exigeix millorar BIC. L’α desat és inactiu i es conserva per al llindar t condicional. Aquesta ruta no controla l’error posterior a la selecció.']
});
const runtime={},loading={},savedSources={},manualDrafts=new WeakMap();
let sourceSequence=0;
const handles=id=>ids.includes(id),matrix=id=>matrixIds.includes(id),pkg=id=>id==='bayesian_sparse'?'susieR':id==='bayesian_causal_forest'?'bcf':null;
const aligned=()=>{const d=window.OryviaAnalysisWorkspace?.matrixSource?.()??{id:S.dataset,p:S.preview};return{...d,traits:d.p?.trait_names||[],markers:d.p?.hap_names||[],cov:d.p?.covariate_names||[]}};
const sourceInfo=r=>r?.matrix_run_id?{id:r.matrix_run_id,p:savedSources[r.matrix_run_id],traits:savedSources[r.matrix_run_id]?.trait_names||[],markers:savedSources[r.matrix_run_id]?.hap_names||[],cov:savedSources[r.matrix_run_id]?.covariate_names||[]}:aligned();
const field=(key,value,type='number',attr='data-bayes-config')=>'<label>'+t(key)+'<input '+attr+'="'+e(key)+'" type="'+type+'" '+(type==='number'?'step="any"':'')+' value="'+e(value??'')+'"></label>';
function ready(r){
 if(!r||!handles(r.method_id))return false;const p=r.payload||{},c=r.config||{},valid=v=>typeof v==='number'&&Number.isFinite(v),integer=v=>Number.isSafeInteger(v);
 if(pkg(r.method_id)&&runtime[pkg(r.method_id)]?.available!==true)return false;
 if(c.credible_mass!==undefined&&(!valid(c.credible_mass)||c.credible_mass<=0||c.credible_mass>=1))return false;
 if(c.mode!==undefined&&!['default','manual','data_driven'].includes(c.mode))return false;
 if(typeof c.kinship_h2==='number'&&(!valid(c.kinship_h2)||c.kinship_h2<0||c.kinship_h2>(r.method_id==='bayesian_joint'?.99:.999)))return false;
 if(r.method_id==='bayesian_joint'&&c.mode==='manual'&&(!valid(c.ridge_lambda)||c.ridge_lambda<=0))return false;
 if(r.method_id==='bayesian_joint'&&window.OryviaJointIntervals?.ready(c)===false)return false;
 if(c.L!==undefined&&(!integer(c.L)||c.L<1||c.L>50))return false;
 if(c.max_signals!==undefined&&(!integer(c.max_signals)||c.max_signals<1||c.max_signals>50))return false;
 if(c.alpha!==undefined&&(!valid(c.alpha)||c.alpha<=0||c.alpha>=1))return false;
 if(r.method_id==='bayesian_sparse'){
  if(c.L_grid!==undefined&&(!Array.isArray(c.L_grid)||c.L_grid.length<1||c.L_grid.length>6||!c.L_grid.every(v=>integer(v)&&v>=1&&v<=50)))return false;
  for(const[k,lo,hi]of [['folds',2,5],['seed',0,2147483647],['max_iter',10,1000]])if(c[k]!==undefined&&(!integer(c[k])||c[k]<lo||c[k]>hi))return false;
  if(c.credible_mass!==undefined&&(c.credible_mass<.5||c.credible_mass>.9999))return false;
 }
 if(r.method_id==='bayesian_causal_forest'&&(!['randomized','observational'].includes(c.design)||!c.preexposure_rationale?.trim()||!c.exposure_definition?.trim()||['burnin','draws','chains'].some(k=>c[k]!==undefined&&(!integer(c[k])||c[k]<(k==='chains'?2:100)))))return false;
 if(r.dataset_id||r.matrix_run_id){const d=sourceInfo(r);if((r.dataset_id||r.matrix_run_id)!==d.id||!d.traits.includes(p.trait))return false;if(matrix(r.method_id))return !p.markers||(p.markers.length>0&&p.markers.every(x=>d.markers.includes(x)));return d.markers.includes(p.exposure)&&p.covariates?.length>0&&p.covariates.every(x=>d.cov.includes(x))}
 if(r.method_id==='bayesian_sparse'&&p.regional_sufficient){
  const a=p.regional_sufficient,markers=a.markers;
  return a.schema==='oryvia.regional_gaussian_ss.v1'&&Array.isArray(markers)&&markers.length>=2&&markers.length<=512
   &&Number.isSafeInteger(a.sample_n)&&a.sample_n>a.nuisance_rank&&a.contrast_n===a.sample_n-a.nuisance_rank
   &&Array.isArray(a.XtX)&&a.XtX.length===markers.length&&Array.isArray(a.Xty)&&a.Xty.length===markers.length
   &&c.mode==='manual'&&c.estimate_prior_variance===false&&c.refine===false&&c.kinship_h2===0&&c.L<=markers.length;
 }
 if(matrix(r.method_id))return Array.isArray(p.genotype)&&Array.isArray(p.phenotype)&&p.genotype.length===p.phenotype.length;
 if(r.method_id==='bayesian_phylogeny')return !!p.tree_newick&&p.tip_ids?.length>=3&&p.values?.length===p.tip_ids.length&&p.values.every(valid)&&new Set(p.tip_ids).size===p.tip_ids.length;
 if(r.method_id==='bayesian_selection')return integer(p.Ne)&&p.Ne>=1&&p.Ne<=100&&p.generations?.length>0&&p.allele_counts?.length===p.generations.length&&p.sample_sizes?.length===p.generations.length&&p.generations.every((g,i)=>integer(g)&&g>=0&&(!i||g>p.generations[i-1]))&&p.allele_counts.every((k,i)=>integer(k)&&k>=0&&integer(p.sample_sizes[i])&&k<=p.sample_sizes[i]);
 if(r.method_id==='bayesian_causal_forest')return p.sample_ids?.length>=30&&Array.isArray(p.covariates)&&p.outcome?.length===p.sample_ids.length&&p.exposure?.length===p.sample_ids.length;
 return false;
}
function nativePanel(id){const p=pkg(id);if(!p)return '';const r=runtime[p];return '<aside class="bayes-runtime" role="status"><strong>'+t('runtime')+' · '+p+'</strong><span>'+t(!r?'checking':r.available?'ready':'missing')+(r?.version?' · '+e(r.version):'')+'</span>'+(!r?.available?'<code>SETUP.cmd -Bayesian<br>bash SETUP.sh --bayesian</code>':'')+'<button type="button" class="button small" data-bayes-demo>'+t('nativeDemo')+'</button></aside>'}
function inputPanel(m,r,busy,context){const p=r?.payload||{},d=sourceInfo(r),parent=context?.parent_run_id||context?.run_id;let body='';
 if(m.id==='bayesian_sparse'&&p.regional_sufficient){
  const a=p.regional_sufficient;
  body='<dl class="bayes-source"><dt>'+t('regionalInput')+'</dt><dd>'+t('regionalN')+' · '+e(a.sample_n)+'</dd><dd>'+t('markers')+' · '+e(a.markers?.length)+'</dd><dd>'+t('phenotype')+' · '+e(a.unit)+'</dd></dl>';
 } else if(matrix(m.id)||m.id==='bayesian_causal_forest'){
  body='<div class="bayes-source"><p>'+t('dataNeed')+'</p>'+(parent?'<button class="button primary" data-bayes-saved-source="'+e(parent)+'" '+(busy?'disabled':'')+'>'+t('savedSource')+'</button>':'')+'<button class="button" data-bayes-aligned '+(busy?'disabled':'')+'>'+t(aligned().id?'aligned':'import')+'</button></div>';
  if(d.p&&(r?.dataset_id===d.id||r?.matrix_run_id===d.id)){body+='<label>'+t('phenotype')+'<select data-bayes-payload="trait"><option value="">'+t('choose')+'</option>'+d.traits.map(v=>'<option value="'+e(v)+'" '+(p.trait===v?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>';
   if(matrix(m.id))body+='<p>'+t('adjustment')+'</p><label class="ml-check"><input type="checkbox" data-bayes-all '+(!p.markers?'checked':'')+'>'+t('all')+' · '+d.markers.length+'</label>'+((p.markers)?'<label>'+t('markers')+'<textarea data-bayes-markers rows="5">'+e(p.markers.join('\n'))+'</textarea></label>':'');
   else body+='<label>'+t('exposure')+'<select data-bayes-payload="exposure"><option value="">'+t('choose')+'</option>'+d.markers.map(v=>'<option value="'+e(v)+'" '+(p.exposure===v?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label><fieldset><legend>'+t('covariates')+'</legend>'+d.cov.map(v=>'<label class="ml-check"><input type="checkbox" data-bayes-cov="'+e(v)+'" '+(p.covariates?.includes(v)?'checked':'')+'>'+e(v)+'</label>').join('')+'</fieldset>';
  }
 } else if(m.id==='bayesian_phylogeny')body='<label>'+t('tree')+'<textarea data-bayes-raw="tree_newick" rows="4">'+e(p.tree_newick||'')+'</textarea></label><label>'+t('tips')+'<textarea data-bayes-tip-values rows="8">'+e((p.tip_ids||[]).map((id,i)=>id+'\t'+p.values[i]).join('\n'))+'</textarea></label>';
 else if(m.id==='bayesian_selection')body=field('Ne',p.Ne,'number','data-bayes-payload')+'<label>'+t('trajectory')+'<textarea data-bayes-trajectory rows="7">'+e((p.generations||[]).map((g,i)=>[g,p.allele_counts[i],p.sample_sizes[i]].join('\t')).join('\n'))+'</textarea></label>';
 return '<section class="bayes-input">'+body+nativePanel(m.id)+'</section>';
}
function parameters(m,r){const c=r?.config;if(!c)return '';
 if(m.id==='bayesian_sparse'&&r.payload?.regional_sufficient){
  return '<fieldset class="ml-settings bayes-settings"><legend>'+t('regionalInput')+'</legend>'+field('L',c.L)+field('max_iter',c.max_iter)+field('credible_mass',c.credible_mass)+'</fieldset>';
 }
 let body='';if(matrix(m.id))body='<label>'+t('mode')+'<select data-bayes-config="mode">'+['default','manual','data_driven'].map(v=>'<option value="'+v+'" '+((c.mode||'default')===v?'selected':'')+'>'+t(m.id==='conditional_joint'?{default:'conditionalDefault',manual:'conditionalManual',data_driven:'conditionalBic'}[v]:v)+'</option>').join('')+'</select></label>';
 if(m.id==='bayesian_joint'&&c.mode==='manual')body+=field('ridge_lambda',c.ridge_lambda??'');
 if(m.id==='bayesian_sparse')body+=(c.mode==='data_driven'?'<p class="ml-note" data-bayes-policy="sparse">'+e(t('sparseAutomatic'))+'</p><label>'+e(t('L_grid'))+'<input data-bayes-grid value="'+e(Array.isArray(c.L_grid)?c.L_grid.join(', '):c.L_grid===undefined?'1, 3, 5, 10':'')+'"></label>'+field('folds',c.folds===undefined?3:c.folds)+field('seed',c.seed===undefined?7:c.seed):field('L',c.L===undefined?10:c.L))+field('max_iter',c.max_iter===undefined?100:c.max_iter)+'<label class="ml-check"><input type="checkbox" data-bayes-config="refine" '+(c.refine!==false?'checked':'')+'>'+t('refine')+'</label>';
 if(m.id==='conditional_joint')body+=field('max_signals',c.max_signals===undefined?10:c.max_signals)+(c.mode==='data_driven'?'<p class="ml-note" data-bayes-policy="bic">'+e(t('bicScope'))+'</p>':field('alpha',c.alpha===undefined?.05:c.alpha));
 if(matrix(m.id)){const h=c.kinship_h2??(m.id==='conditional_joint'?0:'null_reml');body+='<label>'+t('kinship_h2')+'<select data-bayes-kinship><option value="auto" '+((h==='null_reml'||h==='auto')?'selected':'')+'>'+t('null_reml')+'</option><option value="0" '+(h===0?'selected':'')+'>0</option><option value="manual" '+(typeof h==='number'&&h!==0?'selected':'')+'>'+t('manual')+'</option></select></label>'+(typeof h==='number'&&h!==0?field('kinship_h2',h):'');}
 if(m.id==='bayesian_causal_forest')body+='<label>'+t('design')+'<select data-bayes-config="design">'+['unspecified','observational','randomized'].map(v=>'<option value="'+v+'" '+(c.design===v?'selected':'')+'>'+t(v)+'</option>').join('')+'</select></label>'+field('definition',c.exposure_definition,'text','data-bayes-design')+field('rationale',c.preexposure_rationale,'text','data-bayes-design')+field('burnin',c.burnin??2000)+field('draws',c.draws??2000)+field('chains',c.chains??4);
 if(m.id==='bayesian_selection')body+=field('h',c.h??.5);
 if(m.id!=='conditional_joint')body+=field('credible_mass',c.credible_mass??.95);
 if(m.id==='bayesian_joint')body+=window.OryviaJointIntervals?.parameters(m.id,r)||'';
 return '<fieldset class="ml-settings bayes-settings"><legend>'+t('mode')+'</legend>'+body+'</fieldset>';
}
async function ensure(m,render){const p=pkg(m.id);if(!p||runtime[p]||loading[p])return;loading[p]=true;try{runtime[p]=await api('/api/bayesian-runtime/'+p)}catch(err){runtime[p]={available:false,reason:err.message}}finally{loading[p]=false;render()}}
 function bind(root,ctx){
  // A method can be preselected while the catalogue request is still pending.
  if(!ctx.entry||!handles(ctx.method))return;
  let owner=ctx.request();const get=()=>ctx.request()||{method_id:ctx.method,payload:{},config:structuredClone(ctx.entry.config_template||{}),synthetic:false};
 const owns=()=>root.isConnected!==false&&!ctx.busy&&ctx.currentMethod()===ctx.method&&ctx.request()===owner&&(!ctx.currentSelection||ctx.currentSelection()===ctx.selection);
 const sourceKey=r=>JSON.stringify([r?.method_id,r?.dataset_id,r?.matrix_run_id,r?.payload]);
 function update(fn,redraw=true){if(!owns())return;const previous=owner,draft=manualDrafts.get(owner),r=structuredClone(get());r.synthetic=false;fn(r);if(ctx.replace(r)===false)return;owner=ctx.request();const next=manualDrafts.get(r)||draft;if(next&&sourceKey(r)===sourceKey(previous))manualDrafts.set(owner,next);if(redraw)ctx.render();else{const b=root.querySelector('[data-ml-run]');if(b)b.disabled=!ready(r);}}
 window.OryviaJointIntervals?.bind(root,ctx,update);
 root.querySelector('[data-bayes-aligned]')?.addEventListener('click',()=>{const d=aligned();if(!d.id){goto('data');return}const r={method_id:ctx.method,dataset_id:d.id,payload:matrix(ctx.method)?{trait:''}:{trait:'',exposure:'',covariates:[]},config:structuredClone(ctx.entry.config_template||{}),synthetic:false};ctx.setContext?.(null);ctx.replace(r);ctx.render()});
 root.querySelector('[data-bayes-saved-source]')?.addEventListener('click',async ev=>{if(ctx.busy)return;const original=ctx.request(),id=ev.target.dataset.bayesSavedSource,token=++sourceSequence,owns=()=>token===sourceSequence&&ctx.currentMethod()===ctx.method&&ctx.request()===original&&(!ctx.currentSelection||ctx.currentSelection()===ctx.selection);ev.target.disabled=true;try{const d=await api('/api/bayesian-saved-input/'+encodeURIComponent(id));if(!owns())return;if(d.source_run_id!==id)throw Error('Saved matrix source mismatch');savedSources[id]=d;ctx.replace({method_id:ctx.method,matrix_run_id:id,payload:matrix(ctx.method)?{trait:''}:{trait:'',exposure:'',covariates:[]},config:structuredClone(ctx.entry.config_template||{}),synthetic:false});ctx.render()}catch(err){if(owns()){ctx.error(err.message);ctx.render()}}});
 root.querySelector('[data-bayes-demo]')?.addEventListener('click',async ev=>{if(ctx.busy)return;ev.target.disabled=true;const original=ctx.request(),token=++sourceSequence,owns=()=>token===sourceSequence&&ctx.currentMethod()===ctx.method&&ctx.request()===original&&(!ctx.currentSelection||ctx.currentSelection()===ctx.selection);try{const r=await api(ctx.method==='bayesian_causal_forest'?'/cases/bayesian-causal-forest.json':'/api/bayesian-native-example/'+ctx.method);if(!owns())return;ctx.replace(r);ctx.render()}catch(err){if(owns()){ctx.error(err.message);ctx.render()}}});
 root.querySelectorAll('[data-bayes-payload]').forEach(el=>el.addEventListener('change',()=>update(r=>r.payload[el.dataset.bayesPayload]=el.type==='number'?OryviaNumbers.parseInput(el.value):el.value)));
 root.querySelector('[data-bayes-all]')?.addEventListener('change',ev=>update(r=>{if(ev.target.checked)delete r.payload.markers;else r.payload.markers=[]}));
 root.querySelector('[data-bayes-markers]')?.addEventListener('change',ev=>update(r=>r.payload.markers=[...new Set(ev.target.value.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean))]));
 root.querySelectorAll('[data-bayes-cov]').forEach(el=>el.addEventListener('change',()=>update(r=>r.payload.covariates=[...root.querySelectorAll('[data-bayes-cov]:checked')].map(x=>x.dataset.bayesCov))));
 root.querySelectorAll('[data-bayes-config]').forEach(el=>el.addEventListener('change',()=>{if(el.disabled)return;update(r=>{if(el.dataset.bayesConfig==='mode'&&ctx.method==='bayesian_joint'){if(r.config.mode==='manual')manualDrafts.set(r,{ridge_lambda:r.config.ridge_lambda??null});if(el.value==='manual'){const saved=manualDrafts.get(owner);r.config.ridge_lambda=saved?saved.ridge_lambda:r.config.ridge_lambda??null;r.config.kinship_h2??=0}else delete r.config.ridge_lambda}r.config[el.dataset.bayesConfig]=el.type==='checkbox'?el.checked:el.type==='number'?(el.value.trim()===''?null:OryviaNumbers.parseInput(el.value)):el.value})}));
 root.querySelector('[data-bayes-grid]')?.addEventListener('change',ev=>update(r=>{r.config.L_grid=ev.target.value.trim()?ev.target.value.trim().split(/[\s,;]+/).map(v=>Number(v)):[]}));
 root.querySelector('[data-bayes-kinship]')?.addEventListener('change',ev=>update(r=>{if(ev.target.value==='auto'&&ctx.method==='bayesian_joint')delete r.config.kinship_h2;else r.config.kinship_h2=ev.target.value==='auto'?'null_reml':ev.target.value==='0'?0:.5}));
 root.querySelectorAll('[data-bayes-design]').forEach(el=>el.addEventListener('input',()=>update(r=>r.config[el.dataset.bayesDesign==='definition'?'exposure_definition':'preexposure_rationale']=el.value,false)));
 root.querySelector('[data-bayes-raw]')?.addEventListener('change',ev=>update(r=>r.payload.tree_newick=ev.target.value));
 root.querySelector('[data-bayes-tip-values]')?.addEventListener('change',ev=>update(r=>{const rows=ev.target.value.trim().split(/\r?\n/).filter(Boolean).map(v=>v.split('\t'));r.payload.tip_ids=rows.map(v=>v[0].trim());r.payload.values=rows.map(v=>v.length===2&&v[1].trim()!==''?Number(v[1]):null)}));
 root.querySelector('[data-bayes-trajectory]')?.addEventListener('change',ev=>update(r=>{const rows=ev.target.value.trim().split(/\r?\n/).filter(Boolean).map(v=>v.split(/[\t,]+/).map(x=>x.trim()===''?null:Number(x)));r.payload.generations=rows.map(v=>v[0]);r.payload.allele_counts=rows.map(v=>v[1]);r.payload.sample_sizes=rows.map(v=>v[2])}));
 ensure(ctx.entry,ctx.render);
}
function effectPlot(r){
 if(!['bayesian_joint','bayesian_sparse'].includes(r.method_id))return '';const sparse=r.method_id==='bayesian_sparse',presentation=window.OryviaJointIntervals?.presentation(r),all=presentation?.rows||r.analysis?.rows||[],valid=v=>typeof v==='number'&&Number.isFinite(v),f=v=>window.OryviaNumbers?.format(v,{digits:3})||String(v);
 const rows=all.filter(v=>sparse?valid(v.pip)&&v.pip>=0&&v.pip<=1:valid(v.mean)&&valid(v.lower)&&valid(v.upper)&&v.lower<=v.upper).sort((a,b)=>sparse?b.pip-a.pip:Math.abs(b.mean)-Math.abs(a.mean)).slice(0,15);if(!rows.length)return '';
 const mobile=(window.innerWidth||1200)<640,left=mobile?110:185,width=mobile?260:450,svgWidth=mobile?400:680,rowHeight=mobile?36:32,height=rows.length*rowHeight+54,minimum=sparse?0:Math.min(0,...rows.map(v=>Math.min(v.mean,v.lower))),maximum=sparse?1:Math.max(0,...rows.map(v=>Math.max(v.mean,v.upper))),
 lo=minimum===maximum?-1:minimum,hi=minimum===maximum?1:maximum,axisScale=Math.max(Math.abs(lo),Math.abs(hi),Number.MIN_VALUE),loAxis=lo/axisScale,spanAxis=(hi/axisScale-loAxis)||1,x=v=>left+(v/axisScale-loAxis)*width/spanAxis,title=presentation?.title||t(sparse?'pipPlot':'effectPlot');
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+svgWidth+' '+height+'" role="img" aria-label="'+e(title)+'"><title>'+e(title)+'</title><line x1="'+x(0)+'" x2="'+x(0)+'" y1="10" y2="'+(height-34)+'" stroke="#abbcaf" stroke-dasharray="3 4"/>';
 rows.forEach((v,i)=>{const y=24+i*rowHeight,id=v.marker_id,tip=sparse?id+' · PIP '+f(v.pip):id+' · '+f(v.mean)+' ['+f(v.lower)+', '+f(v.upper)+']';svg+='<g><title>'+e(tip)+'</title><text x="'+(left-15)+'" y="'+(y+5)+'" text-anchor="end" fill="#274737" font-size="14">'+e(id.length>(mobile?13:23)?id.slice(0,mobile?11:21)+'…':id)+'</text>'+(sparse?'<rect x="'+left+'" y="'+(y-8)+'" width="'+Math.max(0,x(v.pip)-left)+'" height="16" rx="4" fill="#527e69"/><text x="'+(x(v.pip)+7)+'" y="'+(y+5)+'" font-size="13" fill="#274737">'+e(f(v.pip))+'</text>':'<line x1="'+x(v.lower)+'" x2="'+x(v.upper)+'" y1="'+y+'" y2="'+y+'" stroke="#6c927a" stroke-width="2"/><circle cx="'+x(v.mean)+'" cy="'+y+'" r="4" fill="#244e3b"/>')+'</g>'});
 [0,.25,.5,.75,1].forEach(q=>{const v=(1-q)*lo+q*hi;svg+='<text x="'+x(v)+'" y="'+(height-8)+'" text-anchor="middle" font-size="13" fill="#597061">'+e(f(v))+'</text>'});svg+='</svg>';
 return '<figure class="bayes-scientific"><figcaption><strong>'+e(title)+'</strong><span>'+e(sparse?'PIP':Math.round(100*(presentation?.credible_mass??rows[0].credible_mass??.95))+'%')+'</span></figcaption>'+svg+'<p>'+t('plotLimit')+'</p></figure>';
}
function summary(r){if(!handles(r?.method_id))return '';const a=r.analysis||{},n=a.rows?.length||a.final?.joint_effects?.length||0,sets=a.credible_sets?.length;return '<section class="bayes-result-summary"><div><strong>'+t('rows')+'</strong><span>'+n+'</span></div>'+(sets!==undefined?'<div><strong>'+t('sets')+'</strong><span>'+sets+'</span></div>':'')+(a.termination==='max_signals_reached'?'<p role="status">'+t('capReached')+'</p>':'')+effectPlot(r)+(window.OryviaJointIntervals?.markup(r)||'')+'<details><summary>'+t('inspect')+'</summary><pre>'+e(JSON.stringify({summary:a.summary,diagnostics:a.diagnostics,parameters:a.parameters||a.config,termination:a.termination},null,2))+'</pre></details></section>'}
window.OryviaBayesianUI={handles,matrix,ready,inputPanel,parameters,bind,summary,t,translations:L,runtime,savedSources};
})();
