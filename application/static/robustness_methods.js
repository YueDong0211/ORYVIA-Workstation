/* Uploaded-data robustness forms; all calculations run through the method service. */
(()=>{'use strict';
const base=window.OryviaStudyUI, ids=['robust_loss','distribution_shift','diffusion_validation'];
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
iteration_limit:["已达迭代上限","已達迭代上限","Iteration limit reached","Limite d’itérations atteinte","Se alcanzó el límite de iteraciones","Iterazio-mugara heldu da","S’ha assolit el límit d’iteracions"],
iteration_work_limit:["已达计算量上限","已達計算量上限","Computation limit reached","Limite de calcul atteinte","Se alcanzó el límite de cálculo","Kalkulu-mugara heldu da","S’ha assolit el límit de càlcul"],
unresolved_log_scaling:["数值缩放未能稳定","數值縮放未能穩定","Numerical scaling did not stabilize","La mise à l’échelle numérique a échoué","El escalado numérico no se estabilizó","Zenbakizko eskalatzea ez da egonkortu","L’escalat numèric no s’ha estabilitzat"],
baseline_unavailable:["缺少可行的基准运输方案","缺少可行的基準運輸方案","No feasible baseline transport plan","Aucun plan de référence réalisable","Sin plan de transporte de referencia factible","Ez dago oinarrizko garraio-plan egingarririk","Cap pla de transport de referència factible"],
debiased_unavailable:["自身成本校正未完成","自身成本校正未完成","Self-cost correction incomplete","Correction de l’autocoût incomplète","Corrección del coste propio incompleta","Autokostuaren zuzenketa osatu gabe","Correcció del cost propi incompleta"],
self_support_unspecified:["只给出了跨群允许边，群内允许边未定义","只給出跨群允許邊，群內允許邊未定義","Between-group edges given; within-group edges unspecified","Arêtes entre groupes fournies, arêtes internes non définies","Se indicaron los enlaces entre grupos, pero no dentro de cada grupo","Taldeen arteko ertzak zehaztu dira, talde barnekoak ez","S’han indicat les arestes entre grups, però no les internes"],
self_edge_limit:["自身运输超过边数上限","自身運輸超過邊數上限","Self-transport edge limit exceeded","Limite d’arêtes de l’autotransport dépassée","Se excedió el límite de aristas de autotransporte","Autogarraiorako ertzen muga gainditu da","S’ha superat el límit d’arestes de l’autotransport"],
otCrossStatus:["跨群求解","跨群求解","Between-group solve","Calcul entre groupes","Cálculo entre grupos","Talde arteko kalkulua","Càlcul entre grups"],
otEnt:["熵正则化运输","熵正則化運輸","Entropy-regularized transport","Transport régularisé par entropie","Transporte regularizado por entropía","Entropiaz erregularizatutako garraioa","Transport regularitzat per entropia"],
otEps:["正则化强度 ε","正則化強度 ε","Regularization strength ε","Intensité de régularisation ε","Intensidad de regularización ε","Erregularizazioaren indarra ε","Intensitat de regularització ε"],
otEpsSrc:["选择 ε 的依据","選擇 ε 的依據","Basis for choosing ε","Justification du choix de ε","Justificación de la elección de ε","ε aukeratzeko oinarria","Justificació de l’elecció d’ε"],
otDebias:["同时计算扣除自身运输成本的散度","同時計算扣除自身運輸成本的散度","Also compute the divergence corrected for self-transport","Calculer aussi la divergence corrigée de l’autotransport","Calcular también la divergencia corregida por autotransporte","Kalkulatu autogarraioaren kostua kendutako dibergentzia ere","Calcula també la divergència corregida per autotransport"],
otSolver:["求解精度","求解精度","Solver accuracy","Précision du solveur","Precisión del solucionador","Ebazlearen zehaztasuna","Precisió del solucionador"],
otLimit:["最大迭代次数","最大迭代次數","Maximum iterations","Nombre maximal d’itérations","Número máximo de iteraciones","Gehieneko iterazioak","Nombre màxim d’iteracions"],
otMassTol:["边际质量容差","邊際質量容差","Marginal mass tolerance","Tolérance sur les masses marginales","Tolerancia de masa marginal","Masa marjinalaren tolerantzia","Tolerància de massa marginal"],
otGapTol:["目标函数间隙容差","目標函數間隙容差","Objective gap tolerance","Tolérance sur l’écart d’objectif","Tolerancia de la brecha del objetivo","Helburuaren tartearen tolerantzia","Tolerància de la bretxa de l’objectiu"],
otRaw:["正则化方案的运输成本","正則化方案的運輸成本","Transport cost of regularized plan","Coût de transport du plan régularisé","Coste de transporte del plan regularizado","Plan erregularizatuaren garraio-kostua","Cost de transport del pla regularitzat"],
otObjective:["含惩罚的目标函数上界","含懲罰的目標函數上界","Upper bound on penalized objective","Borne supérieure de l’objectif pénalisé","Cota superior del objetivo penalizado","Helburu penalizatuaren goiko muga","Cota superior de l’objectiu penalitzat"],
otGapUpper:["原始与对偶目标间隙上界","原始與對偶目標間隙上界","Upper bound on primal–dual gap","Borne supérieure de l’écart primal-dual","Cota superior de la brecha primal-dual","Tarte primal-dualaren goiko muga","Cota superior de la bretxa primal-dual"],
otDebiasVal:["扣除自身成本的散度","扣除自身成本的散度","Self-cost-corrected divergence","Divergence corrigée de l’autocoût","Divergencia corregida por el coste propio","Autokostua kendutako dibergentzia","Divergència corregida pel cost propi"],
otConverged:["满足求解容差","符合求解容差","Solver tolerances met","Tolérances du solveur respectées","Se cumplen las tolerancias","Ebazlearen tolerantziak bete dira","Es compleixen les toleràncies"],
otNotConverged:["未得到通过容差检查的解","尚未取得通過容差檢查的解","No solution certified at the requested tolerances","Aucune solution certifiée aux tolérances demandées","Sin solución certificada con las tolerancias indicadas","Ez dago eskatutako tolerantziekin egiaztatutako soluziorik","Cap solució certificada amb les toleràncies indicades"],
ot:["离散最优运输","離散最優運輸","Discrete optimal transport","Transport optimal discret","Transporte óptimo discreto","Garraio optimo diskretua","Transport òptim discret"],
otDemo:["载入加权运输示例","載入加權運輸範例","Load weighted transport example","Charger l’exemple pondéré","Cargar ejemplo de transporte ponderado","Kargatu garraio haztatuaren adibidea","Carrega l’exemple ponderat"],
otRestore:["恢复之前的输入","恢復之前的輸入","Restore preceding input","Rétablir la saisie précédente","Restaurar entrada anterior","Leheneratu aurreko sarrera","Restaura l’entrada anterior"],
otMetric:["距离函数","距離函數","Distance function","Fonction de distance","Función de distancia","Distantzia-funtzioa","Funció de distància"],
otId:["距离定义名称","距離定義名稱","Metric definition ID","Identifiant de métrique","ID de la métrica","Metrikaren IDa","ID de la mètrica"],
otUnit:["距离单位","距離單位","Distance unit","Unité de distance","Unidad de distancia","Distantzia-unitatea","Unitat de distància"],
otSource:["两组共用尺度的依据","兩組共用尺度的依據","Source of common feature scales","Source des échelles communes","Fuente de las escalas comunes","Eskala komunen iturria","Font de les escales comunes"],
otFeatureUnit:["特征单位","特徵單位","Feature unit","Unité de la variable","Unidad de la característica","Ezaugarriaren unitatea","Unitat de la característica"],
otScale:["每距离单位对应的特征单位数","每距離單位對應的特徵單位數","Feature units per distance unit","Unités de variable par unité de distance","Unidades de característica por unidad de distancia","Ezaugarri-unitateak distantzia-unitateko","Unitats de característica per unitat de distància"],
otWeights:["样本权重（留空为组内等权；可按样本 ID 填 JSON）","樣本權重（留空為組內等權；可按樣本 ID 填 JSON）","Weights by sample ID as JSON (blank for equal weights)","Poids par identifiant en JSON (vide pour des poids égaux)","Pesos por ID en JSON (vacío para pesos iguales)","Pisuak IDaren arabera JSONen (hutsik pisu berdinetarako)","Pesos per ID en JSON (buit per a pesos iguals)"],
otEdges:["允许的样本配对（可选 JSON，参考组在前）","允許的樣本配對（選填 JSON，參考組在前）","Allowed ID pairs (optional JSON; reference first)","Paires permises (JSON facultatif, référence en premier)","Pares permitidos (JSON opcional, referencia primero)","Onartutako ID-bikoteak (aukerako JSONa, erreferentzia lehenik)","Parelles permeses (JSON opcional, referència primer)"],
otBound:["估计共有条件均值的差异上界","估計共有條件均值的差異上界","Bound the shift in a shared conditional mean","Borner l’écart d’une moyenne conditionnelle commune","Acotar la diferencia de una media condicional común","Baldintzapeko batezbesteko komunaren aldea mugatu","Acota el canvi d’una mitjana condicional comuna"],
otL:["预先给出的全域 Lipschitz 常数","預先給出的全域 Lipschitz 常數","Prespecified global Lipschitz constant","Constante de Lipschitz globale fixée à l’avance","Constante de Lipschitz global preespecificada","Aurrez zehaztutako Lipschitz konstante globala","Constant de Lipschitz global preespecificada"],
otOutcome:["目标量单位","目標量單位","Outcome unit","Unité du résultat","Unidad del resultado","Emaitzaren unitatea","Unitat del resultat"],
otEvidence:["常数的外部依据","常數的外部依據","External basis for the bound","Justification externe de la borne","Justificación externa para la cota","Mugaren kanpoko oinarria","Justificació externa de la cota"],
otCheck:["常数已预先确定，两组在该度量上的条件均值函数相同","常數已預先確定，兩組在該度量上的條件均值函數相同","The constant was fixed in advance and both cohorts share the conditional mean in this metric","La constante est fixée à l’avance et les cohortes partagent la moyenne conditionnelle pour cette métrique","La constante se fijó de antemano y la media condicional es común bajo esta métrica","Konstantea aurrez finkatu da eta taldeek baldintzapeko batezbestekoa partekatzen dute metrika honetan","La constant s’ha fixat prèviament i les cohorts comparteixen la mitjana condicional amb aquesta mètrica"],
otCost:["最小运输成本","最小運輸成本","Minimum transport cost","Coût de transport minimal","Costo mínimo de transporte","Gutxieneko garraio-kostua","Cost mínim de transport"],
otGap:["原始与对偶目标差","原始與對偶目標差","Primal–dual gap","Écart primal-dual","Brecha primal-dual","Tarte primal-duala","Bretxa primal-dual"],
otResidual:["最大边缘质量残差","最大邊際質量殘差","Maximum marginal residual","Écart marginal maximal","Residuo marginal máximo","Gehieneko hondar marjinala","Residu marginal màxim"],
optimal:["已核验最优解","已核驗最優解","Verified optimum","Optimum vérifié","Óptimo verificado","Optimo egiaztatua","Òptim verificat"],
infeasible_allowed_edges:["允许的配对不能满足两侧权重","允許的配對無法符合兩側權重","Allowed pairs cannot meet both marginals","Les paires permises ne satisfont pas les marges","Los pares permitidos no satisfacen los marginales","Onartutako bikoteek ez dituzte bi marjinalak betetzen","Les parelles permeses no satisfan els marginals"],
group_has_zero_weight:["一组总权重为零","一組總權重為零","One cohort has zero total weight","Une cohorte a un poids total nul","Un grupo tiene peso total cero","Talde baten pisu osoa zero da","Una cohort té pes total zero"],
missing_positive_mass_features:["正权重材料的特征缺失","正權重材料的特徵缺失","Features missing for positive-weight materials","Données manquantes pour des individus de poids positif","Faltan características de muestras con peso positivo","Pisu positiboko materialen ezaugarriak falta dira","Manquen característiques de mostres amb pes positiu"],
exact_arithmetic_limit:["精确分母超过计算限额","精確分母超過計算限額","Exact denominator budget exceeded","Limite des dénominateurs exacts dépassée","Se supera el límite de denominadores exactos","Izendatzaile zehatzen muga gainditu da","Límit de denominadors exactes superat"],
exact_edge_limit:["支持点组合超过求解上限","支持點組合超過求解上限","Too many support-point pairs","Trop de paires de supports","Demasiados pares de soporte","Euskarri-bikote gehiegi","Massa parelles de suport"],
exact_work_limit:["已达到精确求解运算上限","已達精確求解運算上限","Exact solver work limit reached","Limite de calcul exact atteinte","Límite del cálculo exacto alcanzado","Kalkulu zehatzaren muga lortu da","Límit del càlcul exacte assolit"],
transport_unavailable:["未取得可行运输方案","未取得可行運輸方案","No feasible measured transport cost","Coût de transport indisponible","Coste de transporte no disponible","Garraio-kostua ez dago erabilgarri","Cost de transport no disponible"],
assumptions_unconfirmed:["尚未确认常数与共同条件均值假设","尚未確認常數與共同條件均值假設","The bound assumptions are unconfirmed","Hypothèses de la borne non confirmées","Supuestos de la cota sin confirmar","Mugaren hipotesiak baieztatu gabe","Supòsits de la cota no confirmats"],
 tablePreview:['预览文件前几行','預覽檔案前幾行','Preview first rows','Aperçu des premières lignes','Vista de las primeras filas','Lehen errenkaden aurrebista','Vista de les primeres files'],
 inputReview:['本次分析的数据','本次分析的資料','Data for this analysis','Données de cette analyse','Datos de este análisis','Analisi honetako datuak','Dades d’aquesta anàlisi'],
 inputUnits:['材料 / 节点','材料 / 節點','Materials / nodes','Matériels / nœuds','Materiales / nodos','Materialak / nodoak','Materials / nodes'],
 inputVariables:['已选变量','已選變數','Selected variables','Variables choisies','Variables elegidas','Aukeratutako aldagaiak','Variables triades'],
 missingCells:['输入中的缺失值','輸入中的缺失值','Missing input values','Valeurs manquantes','Valores faltantes','Falta diran balioak','Valors mancants'],
 sourceFiles:['文件来源','檔案來源','Source files','Fichiers sources','Archivos de origen','Jatorrizko fitxategiak','Fitxers d’origen'],
 readyToRun:['输入已准备，可检查参数后运行。','輸入已準備，可檢查參數後執行。','Input prepared. Review the settings and run.','Entrées prêtes. Vérifiez les réglages puis lancez.','Datos preparados. Revise los ajustes y ejecute.','Sarrera prest. Berrikusi ezarpenak eta exekutatu.','Dades preparades. Revisa els ajustos i executa.'],
 finishInput:['补齐下面的数据选择和参数后即可运行。','補齊下面的資料選擇及參數後即可執行。','Complete the data selection and settings below.','Complétez les données et réglages ci-dessous.','Complete los datos y ajustes siguientes.','Osatu beheko datu-aukeraketa eta ezarpenak.','Completa les dades i els ajustos següents.'],
 unit:['表型单位（可选）','表現型單位（可選）','Outcome unit (optional)','Unité du résultat (facultatif)','Unidad del desenlace (opcional)','Emaitzaren unitatea (hautazkoa)','Unitat del desenllaç (opcional)'],
 family:['稳健性与迁移检查','穩健性與遷移檢查','Robustness and transfer checks','Robustesse et transfert','Robustez y transferencia','Sendotasuna eta transferentzia','Robustesa i transferència'],
 robust_loss:['稳健损失与材料影响','穩健損失與材料影響','Robust loss and material influence','Pertes robustes et influence','Pérdidas robustas e influencia','Galera sendoak eta eragina','Pèrdues robustes i influència'],
 distribution_shift:['分布偏移检查','分布偏移檢查','Distribution shift','Décalage des distributions','Cambio de distribución','Banaketaren aldaketa','Canvi de distribució'],
 diffusion_validation:['图扩散留出验证','圖擴散留出驗證','Held-out graph diffusion','Validation de diffusion sur graphe','Validación de difusión en grafos','Grafo-difusinoaren balidazinoa','Validació de difusió en grafs'],
 importTable:['上传表格并选择列','上傳表格並選擇欄','Upload a table and map columns','Importer et associer les colonnes','Subir tabla y asignar columnas','Igo taula eta lotu zutabeak','Puja una taula i assigna columnes'],
 regression:['表型、预测变量与协变量表','表現型、預測變數及共變量表','Outcome, predictor and covariate table','Table des résultats et prédicteurs','Tabla de desenlace y predictores','Emaitzen eta aurresaleen taula','Taula de desenllaç i predictors'],
 features:['数值特征表','數值特徵表','Numeric feature table','Table de caractéristiques numériques','Tabla de características numéricas','Zenbakizko ezaugarrien taula','Taula de característiques numèriques'],
 signals:['节点测量表','節點測量表','Node measurement table','Mesures des nœuds','Mediciones de nodos','Nodoen neurketak','Mesures dels nodes'],
 groups:['材料分组表','材料分組表','Material group table','Groupes des matériels','Grupos de materiales','Materialen taldeak','Grups de materials'],
 edges:['外部网络边表','外部網路邊表','External graph edge table','Arêtes du graphe externe','Aristas de la red externa','Kanpoko sarearen ertzak','Arestes de la xarxa externa'],
 id_column:['材料／节点 ID 列','材料／節點 ID 欄','Material / node ID column','Colonne ID du matériel / nœud','Columna ID de material / nodo','Material / nodo ID zutabea','Columna ID de material / node'],
 outcome_column:['表型列','表現型欄','Outcome column','Colonne du résultat','Columna de desenlace','Emaitzaren zutabea','Columna del desenllaç'],
 predictor_columns:['预测变量列（最多 16 个）','預測變數欄（最多 16 個）','Predictor columns (up to 16)','Prédicteurs (16 au maximum)','Predictores (hasta 16)','Aurresaleak (gehienez 16)','Predictors (fins a 16)'],
 covariate_columns:['协变量列','共變量欄','Covariate columns','Covariables','Covariables','Kobariableak','Covariables'],
 value_columns:['数值测量列','數值測量欄','Numeric measurement columns','Colonnes de mesures numériques','Columnas de medidas numéricas','Zenbakizko neurketen zutabeak','Columnes de mesures numèriques'],
 group_column:['分组列','分組欄','Group column','Colonne du groupe','Columna de grupo','Talde-zutabea','Columna del grup'],
 block_column:['置换分层列（可选）','排列分層欄（可選）','Permutation stratum (optional)','Strate de permutation (facultatif)','Estrato de permutación (opcional)','Permutazino-geruza (hautazkoa)','Estrat de permutació (opcional)'],
 from_column:['起点节点列','起點節點欄','Source-node column','Colonne du nœud source','Columna de nodo origen','Jatorri-nodoaren zutabea','Columna del node origen'],
 to_column:['终点节点列','終點節點欄','Target-node column','Colonne du nœud cible','Columna de nodo destino','Helburu-nodoaren zutabea','Columna del node destí'],
 weight_column:['正权重列','正權重欄','Positive-weight column','Colonne de poids positifs','Columna de peso positivo','Pisu positiboen zutabea','Columna de pes positiu'],
 reference_group:['参考组','參考組','Reference group','Groupe de référence','Grupo de referencia','Erreferentzia-taldea','Grup de referència'],
 validation_node_ids:['预先指定的留出节点','預先指定的留出節點','Prespecified held-out nodes','Nœuds réservés à la validation','Nodos reservados previamente','Aurrez zehaztutako balidazino-nodoak','Nodes reservats prèviament'],
 graph_source:['网络来源与构建依据','網路來源及建構依據','Graph source and construction','Source et construction du graphe','Fuente y construcción de la red','Sarearen iturria eta eraikuntza','Font i construcció de la xarxa'],
 independent_units_confirmed:['每行是一个独立材料，无重复测量或未建模的亲缘相关。','每行是一個獨立材料，無重複測量或未建模的親緣相關。','Each row is an independent material, without repeated measurements or unmodelled relatedness.','Chaque ligne est indépendante, sans mesures répétées ni apparentement non modélisé.','Cada fila es independiente, sin medidas repetidas ni parentesco sin modelar.','Lerro bakoitza material independentea da, errepikapen edo modelatu gabeko ahaidetasun barik.','Cada fila és independent, sense mesures repetides ni parentiu no modelat.'],
 exchangeability_confirmed:['按研究设计，组标签可在指定分层内交换（启用置换检验）。','依研究設計，組別標籤可在指定分層內交換（啟用排列檢驗）。','The study design permits group-label exchange within each stratum (enable permutation testing).','Le plan permet de permuter les groupes dans chaque strate.','El diseño permite permutar las etiquetas dentro de cada estrato.','Diseinuak talde-etiketak geruza barruan trukatzea onartzen dau.','El disseny permet permutar les etiquetes dins de cada estrat.'],
 independent_graph_confirmed:['该网络未使用本次任何节点的测量值构建。','此網路未使用本次任何節點的測量值建構。','The graph was built without using any measurements being evaluated in this analysis.','Le graphe est construit sans aucune mesure évaluée dans cette analyse.','La red se construyó sin ninguna medición evaluada en este análisis.','Sarea analisi honetan ebaluatutako neurketak erabili barik eraiki da.','La xarxa es va construir sense cap mesura avaluada en aquesta anàlisi.'],
 commensurate_scale_confirmed:['所选测量的单位与数值尺度可用于同一损失比较。','所選測量的單位及數值尺度可用於同一損失比較。','Selected measurements have units and scales suitable for a shared loss.','Les unités et échelles permettent une perte commune.','Las unidades y escalas permiten una pérdida conjunta.','Unitateek eta eskalek galera bateratua onartzen dabe.','Les unitats i escales permeten una pèrdua conjunta.'],
 huber_c:['Huber 阈值 c','Huber 閾值 c','Huber threshold c','Seuil Huber c','Umbral Huber c','Huber atalasea c','Llindar Huber c'],
 student_df:['Student-t 自由度 ν','Student-t 自由度 ν','Student-t degrees of freedom ν','Degrés de liberté ν','Grados de libertad ν','Askatasun-graduak ν','Graus de llibertat ν'],
 huber_grid:['Huber 候选阈值','Huber 候選閾值','Huber threshold grid','Grille des seuils Huber','Cuadrícula de umbrales Huber','Huber atalase-sarea','Graella de llindars Huber'],
 student_df_grid:['Student-t 候选自由度','Student-t 候選自由度','Student-t df grid','Grille des degrés de liberté','Cuadrícula de grados de libertad','Askatasun-graduen sarea','Graella de graus de llibertat'],
 cv_folds:['交叉验证折数','交叉驗證折數','Cross-validation folds','Plis de validation croisée','Pliegues de validación cruzada','Balidazino gurutzatuko zatiak','Particions de validació creuada'],
 bandwidth:['核带宽 σ','核頻寬 σ','Kernel bandwidth σ','Largeur du noyau σ','Ancho del núcleo σ','Nukleo-zabalera σ','Amplada del nucli σ'],
 permutations:['置换次数','排列次數','Permutations','Permutations','Permutaciones','Permutazinoak','Permutacions'],
 tau:['扩散时间 τ','擴散時間 τ','Diffusion time τ','Temps de diffusion τ','Tiempo de difusión τ','Difusino-denbora τ','Temps de difusió τ'],
 tau_grid:['扩散时间候选值','擴散時間候選值','Diffusion-time grid','Grille des temps de diffusion','Cuadrícula de tiempos de difusión','Difusino-denboren sarea','Graella de temps de difusió'],
 prepared:['数据已读取','資料已讀取','Data loaded','Données chargées','Datos cargados','Datuak kargatuta','Dades carregades'],
 lossHelp:['每个预测变量分别调整所选协变量，保留三种拟合及材料影响诊断。','每個預測變數分別調整所選共變量，保留三種擬合及材料影響診斷。','Fit each predictor with the selected covariates; retain all three fits and material influence diagnostics.','Ajuster chaque prédicteur et conserver les trois modèles et diagnostics.','Ajustar cada predictor y conservar los tres modelos y diagnósticos.','Doitu aurresale bakoitza eta gorde hiru ereduak eta diagnostikoak.','Ajusta cada predictor i conserva els tres models i diagnòstics.'],
 shiftHelp:['先选两组与参考组，再比较均值偏移和整体分布差异。默认带宽由不使用组标签的距离中位数确定。','先選兩組及參考組，再比較均值偏移與整體分布差異。預設頻寬以不使用組別標籤的距離中位數決定。','Compare two groups against a declared reference. Default bandwidth uses a label-blind median distance.','Comparer deux groupes ; largeur par distance médiane sans étiquettes.','Comparar dos grupos; ancho por distancia mediana sin etiquetas.','Alderatu bi talde; zabalera etiketarik gabeko distantzia medianotik.','Compara dos grups; amplada segons la distància mediana sense etiquetes.'],
 diffusionHelp:['上传节点测量与独立网络，指定留出节点。以训练均值为基线，检验网络是否改善留出预测。','上傳節點測量及獨立網路，指定留出節點。以訓練均值為基線，檢驗網路是否改善留出預測。','Upload measurements and an independent graph. Reserve nodes and compare predictions with the training-mean baseline.','Importer mesures et graphe indépendant ; comparer aux moyennes d’apprentissage.','Subir medidas y red independiente; comparar con la media de entrenamiento.','Igo neurketak eta sare independentea; alderatu entrenamenduaren batezbestekoagaz.','Puja mesures i xarxa independent; compara amb la mitjana d’entrenament.'],
 beta:['效应估计 β','效應估計 β','Effect estimate β','Effet estimé β','Efecto estimado β','Efektu-estimazioa β','Efecte estimat β'],
 model:['模型','模型','Model','Modèle','Modelo','Eredua','Model'],
 status:['状态','狀態','Status','État','Estado','Egoera','Estat'],
 importError:['请选择互不重复的列，并核对材料 ID。','請選擇互不重複的欄，並核對材料 ID。','Select distinct columns and check material IDs.','Choisissez des colonnes distinctes et vérifiez les ID.','Seleccione columnas distintas y revise los ID.','Aukeratu zutabe desberdinak eta egiaztau IDak.','Selecciona columnes diferents i comprova els ID.'],
 graphReady:['网络已按节点 ID 对齐','網路已依節點 ID 對齊','Graph aligned by node ID','Graphe aligné par ID','Red alineada por ID','Sarea ID bidez lerrokatuta','Xarxa alineada per ID'],
 fitComparison:['并列拟合结果','並列擬合結果','Fit comparison','Comparaison des modèles','Comparación de ajustes','Ereduen konparazinoa','Comparació dels ajustos'],
 bias:['标准化均值差','標準化均值差','Standardized mean difference','Différence moyenne standardisée','Diferencia de medias estandarizada','Batezbesteko-diferentzia estandarizatua','Diferència de mitjanes estandarditzada'],
 sourceNote:['来源与参数随结果一并保存。','來源與參數隨結果一併儲存。','Sources and settings are saved with the result.','Sources et paramètres sont conservés.','Se conservan fuentes y parámetros.','Iturriak eta parametroak gordeten dira.','Es conserven fonts i paràmetres.'],
};
Object.assign(L,{
 conditions:L.value_columns,
 marker_id:['预测变量','預測變數','Predictor','Prédicteur','Predictor','Aurresalea','Predictor'],
 mae:['平均绝对误差','平均絕對誤差','Mean absolute error','Erreur absolue moyenne','Error absoluto medio','Batezbesteko errore absolutua','Error absolut mitjà'],
 reference_mean:['参考组均值','參考組均值','Reference mean','Moyenne de référence','Media de referencia','Erreferentziaren batezbestekoa','Mitjana de referència'],
 comparison_mean:['比较组均值','比較組均值','Comparison mean','Moyenne de comparaison','Media de comparación','Konparazioaren batezbestekoa','Mitjana de comparació'],
 ols:['普通最小二乘','普通最小二乘','Ordinary least squares','Moindres carrés ordinaires','Mínimos cuadrados ordinarios','Karratu txikien arruntak','Mínims quadrats ordinaris'],
 huber:['Huber','Huber','Huber','Huber','Huber','Huber','Huber'],
 student_t:['Student-t','Student-t','Student-t','Student-t','Student-t','Student-t','Student-t'],
 smd:L.bias,
 feature_id:['特征','特徵','Feature','Caractéristique','Característica','Ezaugarria','Característica'],
 signal_id:['测量','測量','Measurement','Mesure','Medida','Neurketa','Mesura'],
 selected_tau:L.tau,
 rmse:['预测 RMSE','預測 RMSE','Prediction RMSE','RMSE de prédiction','RMSE de predicción','Aurreikuspenaren RMSE','RMSE de predicció'],
 baseline_rmse:['基线 RMSE','基線 RMSE','Baseline RMSE','RMSE de référence','RMSE de referencia','Oinarriaren RMSE','RMSE de referència'],
 mse_improvement_over_baseline:['MSE 改善量','MSE 改善量','MSE improvement','Amélioration de MSE','Mejora de MSE','MSE hobekuntza','Millora de MSE'],
 mmd_squared_unbiased:['MMD²（去除对角项）','MMD²（去除對角項）','MMD² (off-diagonal)','MMD² (hors diagonale)','MMD² (sin diagonal)','MMD² (diagonaletik kanpo)','MMD² (sense diagonal)'],
 p_value:['置换 P 值','排列 P 值','Permutation P','P de permutation','P de permutación','Permutazino P','P de permutació'],
 permutation_status:['置换检验状态','排列檢驗狀態','Permutation status','État des permutations','Estado de permutación','Permutazino-egoera','Estat de permutació'],
 complete:['完成','完成','Complete','Terminé','Completo','Amaituta','Complet'],
 assumptions_not_confirmed:['尚未确认交换条件','尚未確認交換條件','Exchangeability not confirmed','Échangeabilité non confirmée','Intercambiabilidad sin confirmar','Trukagarritasuna baieztatu barik','Intercanviabilitat sense confirmar'],
 no_exchangeable_label_movement:['分层内无法交换标签','分層內無法交換標籤','No movable labels within strata','Aucune étiquette échangeable','Sin etiquetas intercambiables','Ez dago etiketa trukagarririk','Sense etiquetes intercanviables'],
 not_requested:['未启用','未啟用','Not enabled','Non activé','No activado','Gaitu barik','No activat'],
 validationComparison:['留出预测与基线比较','留出預測與基線比較','Held-out prediction against baseline','Prédiction réservée et référence','Predicción reservada y referencia','Balidazino-aurreikuspena eta oinarria','Predicció reservada i referència']
});
const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||window.OryviaCompleteUI?.t(k)||k;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>window.OryviaNumbers?.format(v,{digits:4})??String(v??'—');
const handles=id=>ids.includes(id), source=r=>!!(r?.dataset_id||r?.matrix_run_id);
const uploads={},saved={},pending={}; let epoch=0;
function reset(id){if(!handles(id))return;if(id==='distribution_shift')transportPrevious=null;epoch++;delete pending[id];for(const key of Object.keys(uploads))if(key.startsWith(id+':'))delete uploads[key];}
const current=()=>window.OryviaAnalysisWorkspace?.matrixSource?.()??({id:typeof S!=='undefined'?S.dataset:null,p:typeof S!=='undefined'?S.preview:null});
const preview=r=>r?.matrix_run_id?saved[r.matrix_run_id]:current().p;
const choices=(key,options,selected,attr='data-rm-list')=>'<fieldset class="complete-selection"><legend>'+e(t(key))+'</legend><div class="complete-choice-list">'+options.map(v=>'<label class="complete-check"><input type="checkbox" '+attr+'="'+e(key)+'" value="'+e(v)+'" '+(selected?.includes(v)?'checked':'')+'>'+e(v)+'</label>').join('')+'</div></fieldset>';
const numericKeys=new Set(['header_row','huber_c','student_df','cv_folds','bandwidth','permutations','tau','inner_folds','seed','confidence_level','max_iter']);
const valueOr=(c,k,d)=>Object.hasOwn(c,k)?c[k]:d;
const control=(key,value,options,attr='data-rm-config')=>'<label><span>'+e(t(key))+'</span>'+(options?'<select '+attr+'="'+e(key)+'">'+options.map(v=>'<option value="'+e(v)+'" '+(value===v?'selected':'')+'>'+e(attr==='data-rm-config'?t(v):v)+'</option>').join('')+'</select>':'<input '+attr+'="'+e(key)+'" '+(numericKeys.has(key)?'type="number" step="any"':'type="text"')+' value="'+e(Array.isArray(value)?value.join(', '):value)+'">')+'</label>';
const check=(key,value)=>'<label class="complete-check"><input type="checkbox" data-rm-config="'+e(key)+'" '+(value?'checked':'')+'>'+e(t(key))+'</label>';
const fields={regression:['id_column','outcome_column','predictor_columns','covariate_columns'],features:['id_column','value_columns'],signals:['id_column','value_columns'],groups:['id_column','group_column','block_column'],edges:['from_column','to_column','weight_column']};
const multi=k=>k.endsWith('_columns');
function tablePanel(id,kind){const u=uploads[id+':'+kind];let h='<section class="complete-table-import"><header><strong>'+e(t(kind))+'</strong><label class="button ml-file-control">'+e(t('importTable'))+'<input data-rm-file="'+kind+'" type="file" accept=".csv,.tsv,.txt,.xls,.xlsx" hidden></label></header>';
 if(u?.scan?.preview?.length)h+='<details class="rm-file-preview"><summary>'+e(t('tablePreview'))+'</summary><div class="complete-table-preview" tabindex="0"><table><tbody>'+u.scan.preview.slice(0,6).map(row=>'<tr>'+row.slice(0,12).map(cell=>'<td>'+e(cell)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></details>';
 if(u){h+='<div class="complete-grid">'+control('header_row',u.mapping.header_row,null,'data-rm-map-'+kind)+(u.scan.sheets?.length?control('sheet',u.mapping.sheet,u.scan.sheets,'data-rm-map-'+kind):'')+'</div>';
 if(!u.needsScan)h+='<div class="complete-grid">'+fields[kind].map(k=>multi(k)?'<fieldset><legend>'+e(t(k))+'</legend><div class="complete-choice-list">'+u.scan.headers.map((name,i)=>'<label class="complete-check"><input data-rm-column="'+kind+':'+k+'" type="checkbox" value="'+i+'" '+(u.mapping[k]?.includes(i)?'checked':'')+'>'+e(name||i+1)+'</label>').join('')+'</div></fieldset>':'<label>'+e(t(k))+'<select data-rm-column="'+kind+':'+k+'"><option value="">'+e(t('choose'))+'</option>'+u.scan.headers.map((name,i)=>'<option value="'+i+'" '+(u.mapping[k]===i?'selected':'')+'>'+e(name||i+1)+'</option>').join('')+'</select></label>').join('')+'</div>';
 h+='<button class="button" data-rm-read="'+kind+'">'+e(t(u.needsScan?'rescan':'apply'))+'</button>'+(u.loaded?'<p role="status">'+e(t('prepared'))+' · '+e(u.loaded.source.row_count)+'</p>':'');}
 return h+'</section>';}
function dataReview(r){
 if(!r?.payload)return '';const p=r.payload,d=preview(r),linked=source(r),id=r.method_id;
 const n=linked?(d?.n??d?.sample_n):((p.sample_ids||p.node_ids)?.length);
 const variables=id==='robust_loss'?[p.trait,...(p.marker_ids||p.markers||[])]:id==='distribution_shift'?(p.feature_names||p.conditions||[]):(p.signal_names||[]);
 const values=linked?null:[p.phenotype||[],...(p.genotype||[]),...(p.covariates||[]),...(p.features||[]),...(p.signals||[])].flat();
 const files=[...Object.values(p.provenance?.tables||{}),p.group_table_source].filter(Boolean).map(v=>v.filename).filter(Boolean);
 const item=(key,value)=>'<div><dt>'+e(t(key))+'</dt><dd>'+e(value)+'</dd></div>';
 return '<aside class="rm-data-review" aria-label="'+e(t('inputReview'))+'"><strong>'+e(t('inputReview'))+'</strong><dl>'+item('inputUnits',n??'—')+item('inputVariables',variables.filter(Boolean).join(' · ')||'—')+(values?item('missingCells',values.filter(v=>v===null).length):'')+(files.length?item('sourceFiles',files.join(' · ')):'')+'</dl><p role="status">'+e(t(ready(r)?'readyToRun':'finishInput'))+'</p></aside>';
}
function inputPanel(m,r,busy,context){if(!handles(m.id))return base.inputPanel(m,r,busy,context);const id=m.id,p=r?.payload||{},d=preview(r),parent=context?.parent_run_id;
 let h='<section class="complete-input" data-robust-method="'+id+'"><p>'+e(t(id==='robust_loss'?'lossHelp':id==='distribution_shift'?'shiftHelp':'diffusionHelp'))+'</p>';
 if(id!=='diffusion_validation')h+='<div class="complete-actions"><button class="button" data-rm-current>'+e(t('current'))+'</button>'+(parent?'<button class="button" data-rm-saved="'+e(parent)+'">'+e(t('saved'))+'</button>':'')+'</div>';
 if(source(r)){if(id==='robust_loss')h+=control('trait',p.trait||'',['',...(d?.trait_names||[])],'data-rm-payload')+choices('markers',d?.hap_names||[],p.markers)+choices('covariates',d?.covariate_names||[],p.covariates);else h+=choices('conditions',d?.trait_names||[],p.conditions);}
 else h+=tablePanel(id,id==='robust_loss'?'regression':id==='distribution_shift'?'features':'signals');
 if(id==='robust_loss'&&r)h+=control('unit',p.unit||'',null,'data-rm-payload');
 if(id==='distribution_shift'){h+='<button type="button" class="button" data-ot-example>'+e(t('otDemo'))+'</button>'+(transportPrevious?'<button type="button" class="button" data-ot-restore>'+e(t('otRestore'))+'</button>':'');h+=tablePanel(id,'groups');const groups=source(r)?p.group_rows?.map(v=>v.group):p.groups;h+=control('reference_group',p.reference_group||'',['',...new Set(groups||[])],'data-rm-payload');}
 if(id==='diffusion_validation')h+=tablePanel(id,'edges')+control('graph_source',p.graph_source||'',null,'data-rm-payload')+choices('validation_node_ids',p.node_ids||[],p.validation_node_ids)+(p.adjacency?'<p role="status">'+e(t('graphReady'))+'</p>':'');
 return h+dataReview(r)+'<p class="complete-note">'+e(t('sourceNote'))+'</p></section>';}
let transportPrevious=null;
function transportNames(r){return (r.payload?.feature_names||r.payload?.conditions||[])}
function transportSeed(r){return {metric_id:'',metric:'manhattan',distance_unit:'',scale_source:'',
 features:Object.fromEntries(transportNames(r).map(name=>[name,{unit:'',units_per_distance:'1'}])),weights:'equal_within_group'};}
function transportForm(r){
 const c=r?.config?.transport;
 let h='<fieldset class="complete-parameters"><legend>'+e(t('ot'))+'</legend><label class="complete-check"><input type="checkbox" data-ot-enable '+(c?'checked':'')+'>'+e(t('ot'))+'</label>';
 if(!c)return h+'</fieldset>';
 const val=(attr,k,v,title,unit='')=>'<label><span>'+e(t(title))+(unit?' ('+e(unit)+')':'')+'</span><input type="text" '+attr+'="'+e(k)+'" value="'+e(v??'')+'"></label>';
 h+='<div class="complete-grid">'+val('data-ot-key','metric_id',c.metric_id,'otId')+val('data-ot-key','distance_unit',c.distance_unit,'otUnit')+
 '<label><span>'+e(t('otMetric'))+'</span><select data-ot-key="metric">'+['manhattan','chebyshev'].map(k=>'<option value="'+k+'" '+(k===c.metric?'selected':'')+'>'+e(k==='manhattan'?'L₁ · Manhattan':'L∞ · Chebyshev')+'</option>').join('')+'</select></label>'+
 val('data-ot-key','scale_source',c.scale_source,'otSource')+'</div>';
 for(const name of transportNames(r)){const a=c.features?.[name]||{};h+='<fieldset><legend>'+e(name)+'</legend><div class="complete-grid">'+
 val('data-ot-unit',name,a.unit,'otFeatureUnit')+val('data-ot-scale',name,a.units_per_distance,'otScale')+'</div></fieldset>';}
 const jsonField=(key,title,v)=>'<label><span>'+e(t(title))+'</span><textarea data-ot-json="'+key+'" rows="2">'+e(typeof v==='string'?v:v?JSON.stringify(v):'')+'</textarea></label>';
 h+='<div class="complete-grid">'+jsonField('weights','otWeights',c.weights==='equal_within_group'?'':c.weights)+jsonField('allowed_pairs','otEdges',c.allowed_pairs)+'</div>'+
 '<label class="complete-check"><input type="checkbox" data-ot-bound '+(c.conditional_mean?'checked':'')+'>'+e(t('otBound'))+'</label>';
 const z=c.conditional_mean;
 if(z)h+='<div class="complete-grid">'+val('data-ot-risk','lipschitz',z.lipschitz,'otL')+val('data-ot-risk','outcome_unit',z.outcome_unit,'otOutcome')+
 val('data-ot-risk','source',z.source,'otEvidence')+'</div><label class="complete-check"><input type="checkbox" data-ot-assert '+(z.prespecified&&z.shared_conditional_mean_confirmed?'checked':'')+'>'+e(t('otCheck'))+'</label>';
 h+='<label class="complete-check"><input type="checkbox" data-ot-entropic '+(c.entropic?'checked':'')+'>'+e(t('otEnt'))+'</label>';
 if(c.entropic){
  const z=c.entropic;
  h+='<div class="complete-grid">'+val('data-ot-ent-param','epsilon',z.epsilon,'otEps',z.distance_unit)+
    val('data-ot-ent-param','source',z.source,'otEpsSrc')+'</div>'+
    '<label class="complete-check"><input type="checkbox" data-ot-debias '+(z.debias?'checked':'')+'>'+e(t('otDebias'))+'</label>'+
    '<details><summary>'+e(t('otSolver'))+'</summary><div class="complete-grid">'+
    val('data-ot-ent-param','max_iterations',z.max_iterations,'otLimit')+val('data-ot-ent-param','mass_tolerance',z.mass_tolerance,'otMassTol')+
    val('data-ot-ent-param','gap_tolerance',z.gap_tolerance,'otGapTol',z.distance_unit)+'</div></details>';
 }
 return h+'</fieldset>';
}
function positiveBelowOne(value){
 const s=String(value).trim().replace(/^\+/,'');
 if(s.includes('/')){
  const [n,d]=s.split('/').map(v=>v.replace(/^0+/, '')||'0');
  return n.length<d.length||(n.length===d.length&&n<d);
 }
 const [base,exponent='0']=s.toLowerCase().split('e');
 const digits=base.replace('.',''),integerLength=base.split('.')[0].length;
 return integerLength-digits.search(/[1-9]/)+Number(exponent)<=0;
}
function transportReady(r){
 const c=r.config?.transport;if(!c)return true;
 const valid=q=>typeof q==='string'&&!!q.trim();
 const ratio=q=>/^[-+]?(?:\d+\/[1-9]\d*|(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)$/i.test(String(q).trim());
 const nonzero=q=>/[1-9]/.test(String(q).trim().split(/[eE/]/)[0]);
 const sign=q=>!String(q).trim().startsWith('-')||!nonzero(q);
 return valid(c.metric_id)&&valid(c.distance_unit)&&valid(c.scale_source)&&['manhattan','chebyshev'].includes(c.metric)&&
 transportNames(r).length===Object.keys(c.features||{}).length&&transportNames(r).every(n=>{const f=c.features?.[n];return f&&valid(f.unit)&&ratio(f.units_per_distance)&&sign(f.units_per_distance)&&nonzero(f.units_per_distance)})&&
 (!c.entropic||(c.entropic.distance_unit===c.distance_unit&&valid(c.entropic.source)&&(c.entropic.debias==null||typeof c.entropic.debias==='boolean')&&
    (!('max_iterations' in c.entropic)||(Number.isSafeInteger(c.entropic.max_iterations)&&c.entropic.max_iterations>=1&&c.entropic.max_iterations<=20000))&&
    ['epsilon','mass_tolerance','gap_tolerance'].every(k=>(k!=='epsilon'&&!(k in c.entropic))||(ratio(c.entropic[k])&&sign(c.entropic[k])&&nonzero(c.entropic[k])))&&
    (!('mass_tolerance' in c.entropic)||positiveBelowOne(c.entropic.mass_tolerance))))&&
 (c.weights==='equal_within_group'||c.weights&&typeof c.weights==='object'&&!Array.isArray(c.weights))&&
 (!('allowed_pairs' in c)||Array.isArray(c.allowed_pairs))&&
 (!c.conditional_mean||(c.conditional_mean.metric_id===c.metric_id&&c.conditional_mean.distance_unit===c.distance_unit&&valid(c.conditional_mean.source)&&valid(c.conditional_mean.outcome_unit)&&ratio(c.conditional_mean.lipschitz)&&sign(c.conditional_mean.lipschitz)));
}
function transportSummary(q){
 if(!q)return '';
 const term=(k,v)=>'<div style="min-width:0"><dt>'+e(t(k))+'</dt><dd style="overflow-wrap:anywhere">'+e(v??'—')+'</dd></div>';
 const ent=q.entropic;
 let entHtml='';
 if(ent){
  const measured=v=>v==null?null:v+' '+q.distance_unit;
  entHtml='<h3>'+e(t('otEnt'))+'</h3><dl data-ot-ent-result class="complete-metrics">'+
    term('status',t(ent.status==='converged'?'otConverged':(L[ent.status]?ent.status:'otNotConverged')))+
    (ent.cross?.status&&ent.cross.status!==ent.status?term('otCrossStatus',t(ent.cross.status==='converged'?'otConverged':(L[ent.cross.status]?ent.cross.status:'otNotConverged'))):'')+
    term('otRaw',measured(ent.cross?.raw_cost))+term('otObjective',measured(ent.cross?.objective_upper))+
    term('otGapUpper',measured(ent.cross?.gap_upper))+term('otResidual',ent.cross?.max_marginal_residual_exact)+
    (ent.debiased?term('otDebiasVal',ent.debiased.value==null?t(L[ent.debiased.status]?ent.debiased.status:'otNotConverged'):
      measured(ent.debiased.value+(ent.debiased.lower!=null&&ent.debiased.upper!=null?' ['+ent.debiased.lower+', '+ent.debiased.upper+']':''))):'')+'</dl>';
 }
 return '<h3>'+e(t('ot'))+'</h3><dl class="complete-metrics">'+term('status',t(q.status))+term('otCost',q.cost_exact==null?null:q.cost_exact+' '+q.distance_unit)+
 term('otResidual',q.max_marginal_residual_exact)+term('otGap',q.primal_dual_gap_exact)+
 (q.bound_status==='not_requested'?'':term('otBound',q.mean_difference_bound_exact==null?t(q.bound_status):q.mean_difference_bound_exact+' '+q.outcome_unit))+'</dl>'+entHtml;
}
function parameters(m,r){if(!handles(m.id))return base.parameters(m,r);if(!r)return '';const c=r.config||{},id=m.id;let h=control('mode',c.mode||'default',['default','manual','data_driven']);
 if(id==='robust_loss'){h+=check('independent_units_confirmed',c.independent_units_confirmed);if(c.mode==='manual')h+=control('huber_c',valueOr(c,'huber_c',1.345))+control('student_df',valueOr(c,'student_df',5));if(c.mode==='data_driven')h+=control('huber_grid',c.huber_grid||[1,1.345,2])+control('student_df_grid',c.student_df_grid||[3,5,10])+control('cv_folds',valueOr(c,'cv_folds',5));}
 if(id==='distribution_shift'){h+=check('independent_units_confirmed',c.independent_units_confirmed)+check('exchangeability_confirmed',c.exchangeability_confirmed)+control('permutations',valueOr(c,'permutations',999));if(c.mode==='manual')h+=control('bandwidth',valueOr(c,'bandwidth',1));}
 if(id==='diffusion_validation'){h+=check('independent_graph_confirmed',c.independent_graph_confirmed)+check('commensurate_scale_confirmed',c.commensurate_scale_confirmed);if(c.mode==='manual')h+=control('tau',valueOr(c,'tau',1));if(c.mode==='data_driven')h+=control('tau_grid',c.tau_grid||[0,.25,.5,1,2,4,8])+control('inner_folds',valueOr(c,'inner_folds',3));}
 const advanced=(id!=='diffusion_validation'?control('missing_policy',c.missing_policy||'error',['error','complete_case']):'')+control('seed',valueOr(c,'seed',20261023))+(id==='robust_loss'?control('confidence_level',valueOr(c,'confidence_level',.95))+control('max_iter',valueOr(c,'max_iter',300)):'');
 return (id==='distribution_shift'?transportForm(r):'')+'<fieldset class="complete-parameters"><legend>'+e(t('settings'))+'</legend><div class="complete-grid">'+h+'</div></fieldset><details class="complete-advanced"><summary>'+e(t('advancedSettings'))+'</summary><div class="complete-grid">'+advanced+'</div></details>';}
function ready(r){if(!handles(r?.method_id))return base.ready(r);if(!r?.payload||!r.config||Array.isArray(r.payload)||Array.isArray(r.config)||pending[r.method_id])return false;const p=r.payload,id=r.method_id,c=r.config,mode=c.mode||'default';
 const valid=(k,lo,hi,integer=false)=>!Object.hasOwn(c,k)||(typeof c[k]==='number'&&Number.isFinite(c[k])&&c[k]>=lo&&c[k]<=hi&&(!integer||Number.isInteger(c[k])));
 const grid=(k,lo,hi,max)=>!Object.hasOwn(c,k)||(Array.isArray(c[k])&&c[k].length>=2&&c[k].length<=max&&new Set(c[k]).size===c[k].length&&c[k].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi));
 if(!['default','manual','data_driven'].includes(mode)||!valid('seed',0,2147483647,true))return false;
 if(id==='robust_loss'&&(!valid('huber_c',.25,10)||!valid('student_df',2.01,100)||!valid('cv_folds',2,10,true)||!valid('max_iter',10,2000,true)||!valid('confidence_level',.5,.999)||!grid('huber_grid',.25,10,6)||!grid('student_df_grid',2.01,100,6)))return false;
 if(id==='distribution_shift'&&(!valid('bandwidth',1e-6,1e6)||!valid('permutations',0,1999,true)))return false;
 if(id==='diffusion_validation'&&(!valid('tau',0,16)||!valid('inner_folds',2,5,true)||!grid('tau_grid',0,16,16)))return false;
 if(source(r)&&r.dataset_id!==undefined&&r.dataset_id!==current().id)return false;
 if(id==='robust_loss')return r.config.independent_units_confirmed===true&&(source(r)?!!p.trait&&p.markers?.length>0:p.sample_ids?.length>=12&&p.phenotype?.length===p.sample_ids.length);
 if(id==='distribution_shift')return transportReady(r)&&!!p.reference_group&&(source(r)?p.conditions?.length>0&&p.group_rows?.length>0:p.features?.length>0&&p.groups?.length===p.sample_ids?.length);
 return !!p.adjacency&&!!p.signals&&p.validation_node_ids?.length>=2&&!!p.graph_source?.trim()&&r.config.independent_graph_confirmed===true&&r.config.commensurate_scale_confirmed===true;}
function bind(root,ctx){if(!handles(ctx.method))return base.bind(root,ctx);window.OryviaCompleteUI.bindFigureExports(root,ctx.method);const id=ctx.method,get=()=>ctx.request(),render=()=>ctx.currentMethod()===id&&ctx.render();
 const blank=()=>({method_id:id,payload:{},config:structuredClone(ctx.entry.config_template||{mode:'default'}),synthetic:false});
 let updatingForm=false;
 const update=fn=>{if(updatingForm||ctx.busy||pending[id]||ctx.currentMethod()!==id)return;updatingForm=true;
 try{const r=structuredClone(get()||blank());fn(r);
 const ot=r.config?.transport;
 if(id==='distribution_shift'&&ot){const names=transportNames(r);const previous=ot.features||{};
  if(names.length!==Object.keys(previous).length||names.some(n=>!Object.hasOwn(previous,n))){
   ot.features=Object.fromEntries(names.map(n=>[n,previous[n]||{unit:'',units_per_distance:'1'}]));
   if(ot.conditional_mean)ot.conditional_mean.prespecified=ot.conditional_mean.shared_conditional_mean_confirmed=false;
  }}
 ctx.replace(r);ctx.error('');render()}finally{updatingForm=false}};
 const own=(token,r,sequence)=>token===epoch&&ctx.currentMethod()===id&&ctx.currentSelection()===ctx.selection&&ctx.currentSequence()===sequence&&get()===r;
 const clearUploads=()=>{for(const key of Object.keys(uploads))if(key.startsWith(id+':'))delete uploads[key];};
 root.querySelector('[data-ot-example]')?.addEventListener('click',async()=>{if(ctx.busy||pending[id])return;const original=get(),seq=ctx.currentSequence(),token=++epoch;pending[id]=token;
 try{const z=await api('/api/method-library-example/distribution_shift/transport');if(own(token,original,seq)){transportPrevious=original?structuredClone(original):null;ctx.replace(z);ctx.error('')}}catch(err){if(own(token,original,seq))ctx.error(err.message)}finally{if(pending[id]===token){delete pending[id];render()}}});
 root.querySelector('[data-ot-restore]')?.addEventListener('click',()=>{if(!ctx.busy&&transportPrevious){const r=transportPrevious;transportPrevious=null;ctx.replace(r);ctx.error('');render()}});
 root.querySelector('[data-ot-enable]')?.addEventListener('change',ev=>update(r=>{if(ev.target.checked)r.config.transport=transportSeed(r);else delete r.config.transport;}));
 root.querySelectorAll('[data-ot-key],[data-ot-unit],[data-ot-scale],[data-ot-risk],[data-ot-json],[data-ot-assert],[data-ot-bound],[data-ot-entropic],[data-ot-ent-param],[data-ot-debias]').forEach(el=>el.addEventListener('change',()=>update(r=>{
   const c=r.config.transport,d=el.dataset;
   if('otKey' in d){c[d.otKey]=el.value;if(c.entropic&&d.otKey==='distance_unit')c.entropic.distance_unit=el.value;if(c.conditional_mean){if(d.otKey==='metric_id'||d.otKey==='distance_unit')c.conditional_mean[d.otKey]=el.value;c.conditional_mean.prespecified=c.conditional_mean.shared_conditional_mean_confirmed=false}}
   else if('otUnit' in d||'otScale' in d){const name=d.otUnit??d.otScale, f=c.features[name]||(c.features[name]={unit:'',units_per_distance:'1'});f['otUnit' in d?'unit':'units_per_distance']=el.value;if(c.conditional_mean)c.conditional_mean.prespecified=c.conditional_mean.shared_conditional_mean_confirmed=false}
   else if('otEntropic' in d){
    if(el.checked)c.entropic={epsilon:'1',distance_unit:c.distance_unit,source:'',debias:true,max_iterations:3000,mass_tolerance:'1e-9',gap_tolerance:'1e-8'};
    else delete c.entropic;
   }
   else if('otDebias' in d)c.entropic.debias=el.checked;
   else if('otEntParam' in d){
    const key=d.otEntParam;
    if(!el.value.trim()&&['max_iterations','mass_tolerance','gap_tolerance'].includes(key))delete c.entropic[key];
    else c.entropic[key]=key==='max_iterations'&&/^\d+$/.test(el.value.trim())?Number(el.value):el.value;
   }
   else if('otBound' in d){if(el.checked)c.conditional_mean={metric_id:c.metric_id,distance_unit:c.distance_unit,outcome_unit:'',lipschitz:'',source:'',prespecified:false,shared_conditional_mean_confirmed:false};else delete c.conditional_mean}
   else if('otAssert' in d)c.conditional_mean.prespecified=c.conditional_mean.shared_conditional_mean_confirmed=el.checked;
   else if('otRisk' in d){c.conditional_mean[d.otRisk]=el.value;c.conditional_mean.prespecified=c.conditional_mean.shared_conditional_mean_confirmed=false}
   else if('otJson' in d){const raw=el.value.trim(),k=d.otJson;if(!raw){if(k==='weights')c.weights='equal_within_group';else delete c[k]}else{try{c[k]=JSON.parse(raw)}catch{c[k]=raw}}}
 })));
 root.querySelector('[data-rm-current]')?.addEventListener('click',()=>{if(ctx.busy)return;const d=current();if(!d.id){goto('data');return}++epoch;delete pending[id];clearUploads();const r=blank();r.dataset_id=d.id;r.payload=id==='robust_loss'?{trait:'',markers:[],covariates:[]}:{conditions:[]};ctx.replace(r);ctx.setContext(null);ctx.error('');render()});
 root.querySelector('[data-rm-saved]')?.addEventListener('click',async ev=>{if(ctx.busy||pending[id])return;const run=ev.currentTarget.dataset.rmSaved,r=get(),sequence=ctx.currentSequence(),token=++epoch;pending[id]=token;render();try{const d=await api('/api/bayesian-saved-input/'+encodeURIComponent(run));if(!own(token,r,sequence))return;if(d.source_run_id!==run)throw Error(t('sourceMismatch'));saved[run]=d;clearUploads();const next=blank();next.matrix_run_id=run;next.payload=id==='robust_loss'?{trait:'',markers:[],covariates:[]}:{conditions:[]};ctx.replace(next);ctx.error('')}catch(err){if(own(token,r,sequence))ctx.error(err.message)}finally{if(pending[id]===token){delete pending[id];render()}}});
 root.querySelectorAll('[data-rm-payload]').forEach(el=>el.addEventListener('change',()=>update(r=>{const k=el.dataset.rmPayload;if(k==='unit'&&!el.value.trim())delete r.payload[k];else r.payload[k]=el.value;})));
 root.querySelectorAll('[data-rm-list]').forEach(el=>el.addEventListener('change',()=>update(r=>{const key=el.dataset.rmList;r.payload[key]=[...root.querySelectorAll('[data-rm-list="'+key+'"]:checked')].map(x=>x.value)})));
 root.querySelectorAll('[data-rm-config]').forEach(el=>el.addEventListener('change',()=>update(r=>{const k=el.dataset.rmConfig;r.config[k]=el.type==='checkbox'?el.checked:el.type==='number'?(el.value.trim()===''?null:Number(el.value)):k.endsWith('_grid')?el.value.split(/[,\s]+/).filter(Boolean).map(Number):el.value;
 if(k==='mode'){for(const key of ['huber_c','student_df','huber_grid','student_df_grid','cv_folds','bandwidth','tau','tau_grid','inner_folds'])delete r.config[key];if(el.value==='manual')Object.assign(r.config,id==='robust_loss'?{huber_c:1.345,student_df:5}:id==='distribution_shift'?{bandwidth:1}:{tau:1});if(el.value==='data_driven')Object.assign(r.config,id==='robust_loss'?{huber_grid:[1,1.345,2],student_df_grid:[3,5,10],cv_folds:5}:id==='diffusion_validation'?{tau_grid:[0,.25,.5,1,2,4,8],inner_folds:3}:{});}
 })));
 for(const kind of Object.keys(fields)){
 root.querySelectorAll('[data-rm-map-'+kind+']').forEach(el=>el.addEventListener('change',()=>{if(ctx.busy||pending[id])return;const u=uploads[id+':'+kind],key=el.getAttribute('data-rm-map-'+kind);if(!u)return;u.mapping[key]=key==='header_row'?Number(el.value):el.value;u.needsScan=true;delete u.loaded;invalidate(kind);render()}));}
 function invalidate(kind){const r=structuredClone(get()||blank());if(kind==='groups'){delete r.payload.group_rows;delete r.payload.block_rows;delete r.payload.groups;delete r.payload.exchangeability_blocks;delete r.payload.reference_group;delete r.payload.group_table_source;delete r.payload.provenance?.tables?.groups;r.config.exchangeability_confirmed=false;}else if(kind==='edges'){delete r.payload.adjacency;delete r.payload.provenance?.tables?.edges;r.config.independent_graph_confirmed=false;}else{r.payload={};delete r.dataset_id;delete r.matrix_run_id;for(const other of ['groups','edges'])if(uploads[id+':'+other])delete uploads[id+':'+other].loaded;for(const key of ['independent_units_confirmed','exchangeability_confirmed','independent_graph_confirmed','commensurate_scale_confirmed'])if(key in r.config)r.config[key]=false;}r.synthetic=false;ctx.replace(r);}
 root.querySelectorAll('[data-rm-column]').forEach(el=>el.addEventListener('change',()=>{if(ctx.busy||pending[id])return;const[kind,k]=el.dataset.rmColumn.split(':'),u=uploads[id+':'+kind];if(!u)return;if(multi(k))u.mapping[k]=[...root.querySelectorAll('[data-rm-column="'+kind+':'+k+'"]:checked')].map(x=>Number(x.value));else if(el.value==='')delete u.mapping[k];else u.mapping[k]=Number(el.value);delete u.loaded;invalidate(kind);render()}));
 root.querySelectorAll('[data-rm-file]').forEach(el=>el.addEventListener('change',async ev=>{const file=ev.target.files?.[0],kind=el.dataset.rmFile;if(ctx.busy||pending[id]||!file)return;invalidate(kind);const r=get(),sequence=ctx.currentSequence(),token=++epoch;pending[id]=token;delete uploads[id+':'+kind];render();try{if(file.size>20*1024**2)throw Error(t('fileLimit'));const uploaded=await window.OryviaUploads.upload(file);if(!own(token,r,sequence))return;const scan=await api('/api/table-inspect',{upload_id:uploaded.upload_id,config:{header_row:1,allow_sheet_selection:true}});if(!own(token,r,sequence))return;uploads[id+':'+kind]={...uploaded,scan,needsScan:!!scan.requires_sheet_selection,mapping:{kind,header_row:1,sheet:scan.sheet}};ctx.error('')}catch(err){if(own(token,r,sequence))ctx.error(err.message)}finally{if(pending[id]===token){delete pending[id];render()}}}));
 root.querySelectorAll('[data-rm-read]').forEach(el=>el.addEventListener('click',async()=>{if(ctx.busy||pending[id])return;const kind=el.dataset.rmRead,u=uploads[id+':'+kind];if(!u||!get())return;if(!u.needsScan)invalidate(kind);const r=get();const sequence=ctx.currentSequence(),token=++epoch;pending[id]=token;render();try{
 if(u.needsScan){const scan=await api('/api/table-inspect',{upload_id:u.upload_id,config:{sheet:u.mapping.sheet,header_row:u.mapping.header_row,allow_sheet_selection:true}});if(!own(token,r,sequence))return;u.scan=scan;u.needsScan=!!scan.requires_sheet_selection;for(const k of fields[kind])delete u.mapping[k];return;}
 const result=await api('/api/robustness-table',{upload_id:u.upload_id,config:u.mapping});if(!own(token,r,sequence))return;const next=structuredClone(r);
 if(kind==='groups'){if(source(next)){Object.assign(next.payload,result.payload);next.payload.group_table_source=structuredClone(result.source);}else{const align=(rows,k)=>{const map=new Map(rows.map(v=>[v.sample_id,v[k]]));if(map.size!==next.payload.sample_ids?.length||!next.payload.sample_ids.every(v=>map.has(v)))throw Error(t('sourceMismatch'));return next.payload.sample_ids.map(v=>map.get(v))};next.payload.groups=align(result.payload.group_rows,'group');if(result.payload.block_rows)next.payload.exchangeability_blocks=align(result.payload.block_rows,'block');}}
 else if(kind!=='edges')next.payload={...result.payload};
 const edgeData=kind==='edges'?result:uploads[id+':edges']?.loaded;
 if(kind==='edges'&&!next.payload.node_ids)throw Error(t('sourceMismatch'));
 if(id==='diffusion_validation'&&next.payload.node_ids&&edgeData){const graph=await api('/api/robustness-graph',{node_ids:next.payload.node_ids,edges:edgeData.payload.edges});if(!own(token,r,sequence))return;next.payload.adjacency=graph.adjacency;}
 u.loaded=result;
 if(!source(next)){next.payload.provenance={tables:Object.fromEntries(Object.entries(uploads).filter(([k,v])=>k.startsWith(id+':')&&v.loaded).map(([k,v])=>[k.split(':')[1],v.loaded.source]))};}
 next.synthetic=false;ctx.replace(next);ctx.error('');
 }catch(err){if(own(token,r,sequence))ctx.error(err.message)}finally{if(pending[id]===token){delete pending[id];render()}}}));
 if(ctx.busy||pending[id])root.querySelectorAll('[data-robust-method] input,[data-robust-method] select,[data-robust-method] button,[data-rm-config],[data-ml-example],[data-ml-file]').forEach(el=>el.disabled=true);
}
function entries(methods,active){return base.entries(methods,active)+'<nav class="complete-entries"><details '+(handles(active)?'open':'')+'><summary>'+e(t('family'))+'</summary><div>'+ids.filter(id=>methods.some(m=>m.id===id)).map(id=>'<button data-ml-shortcut="'+id+'" aria-pressed="'+(active===id)+'">'+e(t(id))+'</button>').join('')+'</div></details></nav>';}
function dotChart(rows,title){const clean=rows.filter(v=>typeof v.value==='number'&&Number.isFinite(v.value));if(!clean.length)return '';const lo=Math.min(0,...clean.map(v=>Math.min(v.value,Number.isFinite(v.low)?v.low:v.value))),hi=Math.max(0,...clean.map(v=>Math.max(v.value,Number.isFinite(v.high)?v.high:v.value))),span=hi-lo||1,x=v=>240+(v-lo)/span*370,H=clean.length*28+65;let svg='<svg viewBox="0 0 680 '+H+'" role="img" aria-label="'+e(title)+'"><title>'+e(title)+'</title><line x1="'+x(0)+'" x2="'+x(0)+'" y1="10" y2="'+(H-42)+'" stroke="#a5b5a3" stroke-dasharray="4 4"/>';clean.forEach((v,i)=>{const y=23+i*28;svg+='<g><title>'+e(v.label+' · '+fmt(v.value))+'</title><text x="222" y="'+(y+4)+'" text-anchor="end">'+e(v.label.length>29?v.label.slice(0,27)+'…':v.label)+'</text>'+(Number.isFinite(v.low)&&Number.isFinite(v.high)&&v.low<=v.high?'<line data-coefficient-interval="" x1="'+x(v.low)+'" x2="'+x(v.high)+'" y1="'+y+'" y2="'+y+'" stroke="'+(v.color||'#527b62')+'" stroke-width="2.5"/>':'')+'<circle cx="'+x(v.value)+'" cy="'+y+'" r="4" fill="'+(v.color||'#315c46')+'"/></g>'});for(let i=0;i<5;i++){const v=lo+i*span/4;svg+='<text x="'+x(v)+'" y="'+(H-17)+'" text-anchor="middle">'+e(fmt(v))+'</text>'}return window.OryviaCompleteUI.figure(title,svg+'</svg>')}
function summary(r){if(!handles(r?.method_id))return base.summary(r);const a=r.analysis||r,rows=a.rows||[],s=a.summary||{},id=r.method_id;let h='',columns=[];
 const table=(cols)=>'<div class="complete-table-preview"><table><thead><tr>'+cols.map(k=>'<th>'+e(t(k))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+cols.map(k=>'<td>'+e(typeof row[k]==='number'?fmt(row[k]):row[k]===null||row[k]===undefined?'—':['model','status'].includes(k)?t(row[k]):row[k])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 if(id==='robust_loss'){h=dotChart(rows.map(v=>({label:v.marker_id+' · '+t(v.model),value:v.beta,low:v.intervals?.[v.marker_id]?.lower,high:v.intervals?.[v.marker_id]?.upper,color:{ols:'#315c46',huber:'#487d96',student_t:'#b48158'}[v.model]})),[t('beta'),a.unit||'',Number.isFinite(a.config?.confidence_level)?fmt(100*a.config.confidence_level)+'% CI':''].filter(Boolean).join(' · '));columns=['marker_id','model','beta','mae','status'];}
 if(id==='distribution_shift'){h='<dl class="complete-metrics">'+['mmd_squared_unbiased','bandwidth','p_value','permutation_status'].map(k=>'<div><dt>'+e(t(k))+'</dt><dd>'+e(typeof s[k]==='number'?fmt(s[k]):s[k]?t(s[k]):'—')+'</dd></div>').join('')+'</dl>'+dotChart(rows.map(v=>({label:v.feature_id,value:v.smd})),t('bias'));h+=transportSummary(a.transport);columns=['feature_id','reference_mean','comparison_mean','smd'];}
 if(id==='diffusion_validation'){h=dotChart(rows.flatMap(v=>[{label:v.signal_id+' · '+t('rmse'),value:v.rmse,color:'#315c46'},{label:v.signal_id+' · '+t('baseline_rmse'),value:v.baseline_rmse,color:'#b48158'}]),t('validationComparison'));columns=['signal_id','selected_tau','rmse','baseline_rmse','mse_improvement_over_baseline'];}
 return '<section class="complete-result" data-complete-method="'+e(id)+'" data-robust-method="'+e(id)+'">'+h+table(columns)+'</section>';}
const apiUI={handles,ready,inputPanel,parameters,bind,entries,summary,reset,translations:L,t};window.OryviaRobustMethods=apiUI;window.OryviaStudyUI={...base,handles:id=>handles(id)||base.handles(id),ready,inputPanel,parameters,bind,entries,summary};
})();
