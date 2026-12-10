'use strict';
(() => {
  const words = {
  "title": [
    "个体基因型普通回归对照",
    "個體基因型普通迴歸對照",
    "Ordinary regression using individual genotypes",
    "Régression ordinaire sur génotypes individuels",
    "Regresión ordinaria con genotipos individuales",
    "Banakako genotipoen erregresio arrunta",
    "Regressió ordinària amb genotips individuals"
  ],
  "intro": [
    "用历史杂交种的产量和基因型拟合普通回归，在新试验的播种名册中估计每个标记的效应。这里给出点预测。",
    "用歷史雜交種的產量與基因型擬合普通迴歸，在新試驗的播種名冊中估計各標記的效應。此處提供點預測。",
    "Fit ordinary regression to historical hybrid yields and genotypes. Use the planting roster to predict each marker’s effect in a new trial. Results are point estimates.",
    "Ajustez une régression aux rendements et génotypes des hybrides historiques. La liste de semis permet une estimation ponctuelle de l’effet de chaque marqueur dans le nouvel essai.",
    "Ajuste una regresión a los rendimientos y genotipos históricos. La lista de siembra permite estimar el efecto puntual de cada marcador en el nuevo ensayo.",
    "Doitu erregresioa aurreko saiakuntzetako hibridoen etekin eta genotipoekin. Erabili ereite-zerrenda saiakuntza barriko markatzaile bakoitzaren efektuaren puntu-estimazioa lortzeko.",
    "Ajusteu la regressió als rendiments i genotips històrics. La llista de sembra permet estimar l’efecte puntual de cada marcador en el nou assaig."
  ],
  "training": [
    "历史杂交种产量（TSV）",
    "歷史雜交種產量（TSV）",
    "Historical hybrid yields (TSV)",
    "Rendements historiques des hybrides (TSV)",
    "Rendimientos históricos de híbridos (TSV)",
    "Hibridoen aurreko etekinak (TSV)",
    "Rendiments històrics dels híbrids (TSV)"
  ],
  "roster": [
    "目标试验播种名册（TSV）",
    "目標試驗播種名冊（TSV）",
    "Target planting roster (TSV)",
    "Liste de semis cible (TSV)",
    "Lista de siembra del ensayo objetivo (TSV)",
    "Helburuko ereite-zerrenda (TSV)",
    "Llista de sembra de l’assaig objectiu (TSV)"
  ],
  "designHint": [
    "历史表中，每个试验的每个杂交种填一条产量记录。tester 是测验亲本。目标名册只含上列三栏。验证对新品系的预测时，请把材料分开。",
    "歷史表中，每個試驗的每個雜交種填一筆產量。tester 是測驗親本。目標名冊僅含上述三欄。驗證新品系時，請將材料分開。",
    "Enter one yield per hybrid and trial. The tester is the testcross parent. Supply only the three listed roster columns. For validation on new material, separate training and target hybrids.",
    "Indiquez un rendement par hybride et par essai. Le tester est le parent testeur. La liste de semis comporte uniquement les trois colonnes indiquées. Pour valider sur du matériel inédit, séparez les hybrides d’entraînement et de test.",
    "Introduzca un rendimiento por híbrido y ensayo. El tester es el progenitor probador. La lista de siembra solo lleva las tres columnas indicadas. Para validar material nuevo, separe los híbridos de entrenamiento y prueba.",
    "Sartu etekin bat hibrido eta saiakuntza bakoitzeko. Tester gurutzaketako guraso probatzailea da. Ereite-zerrendak adierazitako hiru zutabeak baino ez daukaz. Material barria baliozkotzeko, bereizi entrenamenduko eta probako hibridoak.",
    "Introduïu un rendiment per híbrid i assaig. El tester és el progenitor provador. La llista de sembra només duu les tres columnes indicades. Per validar material nou, separeu els híbrids d’entrenament i de prova."
  ],
  "genotype": [
    "杂交种基因型矩阵（TSV）",
    "雜交種基因型矩陣（TSV）",
    "Hybrid genotype matrix (TSV)",
    "Matrice des génotypes (TSV)",
    "Matriz de genotipos (TSV)",
    "Hibridoen genotipo-matrizea (TSV)",
    "Matriu de genotips (TSV)"
  ],
  "genoHint": [
    "第一列填杂交种编号，其余每列一个标记。剂量 0、1、2 表示同一计数等位基因的拷贝数。空白、NA 和 −1 表示缺失。",
    "第一欄填雜交種編號，其餘每欄一個標記。劑量 0、1、2 表示同一計數等位基因的拷貝數。空白、NA 和 −1 表示缺失。",
    "Put hybrid IDs in the first column and one marker in each remaining column. Doses 0, 1 and 2 count copies of the same coded allele. An empty cell, NA or -1 marks a missing genotype.",
    "Placez les identifiants des hybrides en première colonne, puis un marqueur par colonne. Les doses 0, 1 et 2 comptent les copies du même allèle. Une cellule vide, NA ou -1 indique une valeur manquante.",
    "Ponga los híbridos en la primera columna y un marcador por columna a continuación. Las dosis 0, 1 y 2 cuentan copias del mismo alelo. Una celda vacía, NA o -1 indica un dato faltante.",
    "Jarri hibridoen IDak lehen zutabean eta markatzaile bana gainerakoetan. 0, 1 eta 2 dosiek alelo beraren kopiak zenbatzen dituzte. Hutsik, NA edo -1 balio faltak dira.",
    "Poseu els híbrids a la primera columna i un marcador per columna a continuació. Les dosis 0, 1 i 2 compten còpies del mateix al·lel. Una cel·la buida, NA o -1 indica una dada mancant."
  ],
  "markers": [
    "待估标记",
    "待估標記",
    "Markers to estimate",
    "Marqueurs à estimer",
    "Marcadores que estimar",
    "Estimatu beharreko markatzaileak",
    "Marcadors que cal estimar"
  ],
  "markerHint": [
    "填写矩阵中的列名，用逗号或换行分隔。",
    "輸入矩陣中的欄名，以逗號或換行分隔。",
    "Use matrix column names, separated by commas or new lines.",
    "Noms de colonnes de la matrice, séparés par des virgules ou des retours à la ligne.",
    "Nombres de columna de la matriz, separados por comas o saltos de línea.",
    "Matrizeko zutabe-izenak, komaz edo lerro-jauziz bereizita.",
    "Noms de columna de la matriu, separats per comes o salts de línia."
  ],
  "run": [
    "运行普通回归",
    "執行普通迴歸",
    "Run regression",
    "Calculer la régression",
    "Ejecutar regresión",
    "Exekutatu erregresioa",
    "Executar la regressió"
  ],
  "output": [
    "目标试验标记效应",
    "目標試驗標記效應",
    "Marker effects in target trials",
    "Effets dans les essais cibles",
    "Efectos en los ensayos objetivo",
    "Helburuko saiakuntzetako efektuak",
    "Efectes als assaigs objectiu"
  ],
  "env": [
    "试验",
    "試驗",
    "Trial",
    "Essai",
    "Ensayo",
    "Saiakuntza",
    "Assaig"
  ],
  "count": [
    "有效杂交种数",
    "有效雜交種數",
    "Eligible hybrids",
    "Hybrides retenus",
    "Híbridos válidos",
    "Hibrido erabilgarriak",
    "Híbrids vàlids"
  ],
  "effect": [
    "每拷贝产量效应",
    "每拷貝產量效應",
    "Yield effect per copy",
    "Effet sur le rendement par copie",
    "Efecto en el rendimiento por copia",
    "Etekinaren aldaketa kopia bakoitzeko",
    "Efecte en el rendiment per còpia"
  ],
  "summary": [
    "得到 {n} 项效应估计，{o} 项无法估计。所用主成分数为 {r}。效应表示在相同测验亲本内，多一份计数等位基因对应的预测产量差，单位沿用历史产量表。",
    "得到 {n} 項效應估計，{o} 項無法估計。使用 {r} 個主成分。效應表示在相同測驗親本內，每多一份計數等位基因的預測產量差，單位沿用歷史產量表。",
    "Estimated {n} effects; {o} could not be estimated. The fit used {r} principal components. Each effect is the predicted yield difference per extra copy of the coded allele within tester groups, in the historical yield units.",
    "{n} effets estimés, {o} non estimables. Le modèle utilise {r} composantes principales. L’effet est la différence de rendement prévue par copie supplémentaire de l’allèle, à parent testeur égal, dans l’unité des rendements historiques.",
    "Se estimaron {n} efectos y quedaron {o} sin estimar. El ajuste usó {r} componentes principales. El efecto es la diferencia de rendimiento prevista por copia adicional del alelo dentro del mismo grupo probador, en las unidades del rendimiento histórico.",
    "{n} efektu estimatu dira eta {o} ezin izan dira estimatu. {r} osagai nagusi erabili dira. Efektua aleloaren kopia gehigarri bakoitzeko aurreikusitako etekin-aldea da, guraso probatzaile beraren barruan, etekin historikoaren unitateetan.",
    "S’han estimat {n} efectes i n’han quedat {o} sense estimar. L’ajust ha fet servir {r} components principals. L’efecte és la diferència de rendiment prevista per còpia addicional de l’al·lel dins del mateix grup provador, en les unitats del rendiment històric."
  ],
  "omitted": [
    "查看未能估计的项目",
    "查看未能估計的項目",
    "Show unestimable effects",
    "Voir les effets non estimables",
    "Ver efectos no estimables",
    "Ikusi estimatu ezin diren efektuak",
    "Veure els efectes no estimables"
  ],
  "download": [
    "下载结果 TSV",
    "下載結果 TSV",
    "Download results (TSV)",
    "Télécharger les résultats (TSV)",
    "Descargar resultados (TSV)",
    "Deskargatu emaitzak (TSV)",
    "Descarregar els resultats (TSV)"
  ],
  "report": [
    "下载解读",
    "下載解讀",
    "Download interpretation",
    "Télécharger l’interprétation",
    "Descargar interpretación",
    "Deskargatu interpretazioa",
    "Descarregar la interpretació"
  ],
  "overlap": [
    "有 {n} 个杂交种同时出现在历史与目标试验中。",
    "有 {n} 個雜交種同時出現在歷史與目標試驗中。",
    "{n} hybrids occur in both historical and target trials.",
    "{n} hybrides figurent dans les essais historiques et cibles.",
    "{n} híbridos aparecen en los ensayos históricos y objetivo.",
    "{n} hibrido aurreko eta helburuko saiakuntzetan ageri dira.",
    "{n} híbrids apareixen als assaigs històrics i objectiu."
  ],
  "page": [
    "显示 {a}–{b} 项，共 {n} 项",
    "顯示第 {a}–{b} 項，共 {n} 項",
    "Showing {a}–{b} of {n}",
    "Résultats {a} à {b} sur {n}",
    "Se muestran {a}–{b} de {n}",
    "{a}–{b} / {n} emaitza",
    "Es mostren {a}–{b} de {n}"
  ],
  "prev": [
    "上一页",
    "上一頁",
    "Previous",
    "Précédent",
    "Anterior",
    "Aurrekoa",
    "Anterior"
  ],
  "next": [
    "下一页",
    "下一頁",
    "Next",
    "Suivant",
    "Siguiente",
    "Hurrengoa",
    "Següent"
  ],
  "invalid": [
    "请核对输入表。",
    "請核對輸入表。",
    "Check the input tables.",
    "Vérifiez les tables saisies.",
    "Revise las tablas.",
    "Egiaztatu sarrerako taulak.",
    "Reviseu les taules."
  ],
  "missing": [
    "请选择三份输入表，并填写至少一个待估标记。",
    "請選取三份輸入表，並填寫至少一個待估標記。",
    "Choose the three input tables and enter at least one marker.",
    "Choisissez les trois tables et indiquez au moins un marqueur.",
    "Seleccione las tres tablas e introduzca al menos un marcador.",
    "Hautatu hiru taulak eta idatzi gutxienez markatzaile bat.",
    "Trieu les tres taules i introduïu almenys un marcador."
  ],
  "eligible": [
    "该试验内标记的有效杂交种数或剂量变异不足。",
    "該試驗內標記的有效雜交種數或劑量變異不足。",
    "Insufficient eligible hybrids or dosage variation within this trial.",
    "Effectif ou variation de dose insuffisants dans cet essai.",
    "Número de híbridos o variación de dosis insuficientes en este ensayo.",
    "Saiakuntzan ez dago nahikoa hibrido erabilgarri edo dosi-aldakortasunik.",
    "Nombre d’híbrids o variació de dosi insuficients en aquest assaig."
  ]
};
  Object.assign(words, {"few":["可用杂交种少于 35 个。","可用雜交種少於 35 個。","Fewer than 35 eligible hybrids.","Moins de 35 hybrides admissibles.","Hay menos de 35 híbridos válidos.","35 hibrido erabilgarri baino gitxiago.","Hi ha menys de 35 híbrids vàlids."],"invariant":["同一测验亲本内的剂量变异不足。","同一測驗親本內的劑量變異不足。","Insufficient dosage variation within tester groups.","Variation de dose insuffisante à parent testeur égal.","Variación de dosis insuficiente dentro de los grupos probadores.","Dosi-aldakortasun txikiegia guraso probatzaile beraren barruan.","Variació de dosi insuficient dins dels grups provadors."],"methodHelp":["计算方法与可估条件","計算方法與可估條件","Model and eligibility","Modèle et critères","Modelo y criterios","Eredua eta baldintzak","Model i criteris"],"methodDetail":["以历史基因型的剂量和杂合状态计算最多 64 个主成分。回归先扣除同一历史试验、同一测验亲本的均值，再对各试验等权拟合。目标试验中，测验亲本组须至少有 3 个已分型杂交种；合计须至少有 35 个，且组内剂量离差平方和须达到 4。","以歷史基因型劑量和雜合狀態計算最多 64 個主成分。先扣除同一歷史試驗、同一測驗親本的平均值，再對各試驗等權迴歸。每個目標測驗親本組須有至少 3 個已分型雜交種；合計至少 35 個，且組內劑量離差平方和至少為 4。","Up to 64 principal components are learned from historical allele dosage and heterozygosity. Regression removes trial–tester means and weights trials equally. A target tester group needs at least three genotyped hybrids. Estimating a marker requires at least 35 eligible hybrids in total and a within-tester dosage sum of squared deviations of at least 4.","Jusqu’à 64 composantes principales sont calculées sur les doses et l’hétérozygotie historiques. La régression centre les observations par essai et parent testeur et accorde le même poids à chaque essai. Chaque groupe cible doit compter au moins 3 hybrides génotypés. Il en faut 35 au total, avec une somme des carrés des écarts de dose au sein des groupes d’au moins 4.","Se calculan hasta 64 componentes principales a partir de dosis y heterocigosidad históricas. La regresión centra por ensayo y probador y pondera por igual los ensayos. Se requieren al menos 3 híbridos genotipados por grupo probador, 35 válidos en total y una suma de cuadrados de las desviaciones de dosis dentro de los grupos de al menos 4.","Aurreko dosi eta heterozigositateetatik 64 osagai nagusi gehienez kalkulatzen dira. Erregresioak saiakuntza eta guraso probatzaile bakoitzaren batezbestekoa kentzen du eta saiakuntzei pisu bera ematen die. Helburuan gutxienez 3 hibrido genotipatu behar dira talde probatzaile bakoitzean, 35 guztira eta talde barruko dosi-desbideratzeen karratuen batura gutxienez 4.","Es calculen fins a 64 components principals a partir de la dosi i l’heterozigosi històriques. La regressió centra per assaig i provador i pondera els assaigs per igual. Calen almenys 3 híbrids genotipats per grup provador, 35 vàlids en total i una suma de quadrats de les desviacions de dosi dins dels grups d’almenys 4."]});
  Object.assign(words, {
  "precision": [
    "预估测量标准误（可选）",
    "預估測量標準誤（選填）",
    "Estimate measurement SE (optional)",
    "Estimer l’erreur type de mesure (facultatif)",
    "Estimar el error estándar de medición (opcional)",
    "Estimatu neurketaren errore estandarra (aukerakoa)",
    "Estimar l’error estàndard de mesura (opcional)"
  ],
  "precisionFile": [
    "历史标记精度表（TSV）",
    "歷史標記精度表（TSV）",
    "Historical marker precision (TSV)",
    "Précision historique des marqueurs (TSV)",
    "Precisión histórica de marcadores (TSV)",
    "Agertutako markatzaileen aurreko doitasuna (TSV)",
    "Precisió històrica dels marcadors (TSV)"
  ],
  "precisionInfo": [
    "至少提供两个与目标不同的历史试验。se 是历史试验内标记效应的稳健标准误。design_se = 1/√Sxx，其中 Sxx 为各测验亲本组内标记剂量离差的平方和。新试验的预估标准误描述抽样测量精度；跨环境区间还需考虑真实效应的变化。",
    "請提供至少兩個與目標不同的歷史試驗。se 為歷史試驗內標記效應的穩健標準誤。design_se = 1/√Sxx，Sxx 是各測驗親本組內標記劑量離差的平方和。新試驗的預估標準誤描述抽樣精度；跨環境區間另需考慮真實效應的變化。",
    "Supply at least two historical trials distinct from the target trials. se is the historical robust standard error of a marker’s effect. design_se = 1/√Sxx, where Sxx sums squared dosage deviations within tester groups. The estimate describes sampling precision in the target trial. Cross-environment intervals also require uncertainty in the underlying effect.",
    "Fournissez au moins deux essais historiques distincts des essais cibles. se est l’erreur type robuste de l’effet historique du marqueur. design_se = 1/√Sxx, où Sxx est la somme des carrés des écarts de dose au sein des groupes testeurs. L’estimation décrit la précision d’échantillonnage de l’essai cible. Un intervalle entre milieux doit aussi tenir compte de la variation de l’effet réel.",
    "Incluya al menos dos ensayos históricos distintos de los ensayos objetivo. se es el error estándar robusto del efecto histórico del marcador. design_se = 1/√Sxx, donde Sxx suma los cuadrados de las desviaciones de dosis dentro de los grupos probadores. Se estima la precisión de muestreo. Los intervalos entre ambientes también requieren la incertidumbre del efecto real.",
    "Sartu helburukoak ez diren gutxienez aurreko bi saiakuntza. se aurreko markatzaile-efektuaren errore estandar sendoa da. design_se = 1/√Sxx; Sxx talde probatzaileen barruko dosi-desbideratzeen karratuen batura da. Zenbatespenak helburuko saiakuntzaren laginketa-doitasuna adierazten du. Ingurune arteko tarteek benetako efektuaren aldakortasuna ere behar dute.",
    "Incloeu almenys dos assaigs històrics diferents dels assaigs objectiu. se és l’error estàndard robust de l’efecte històric del marcador. design_se = 1/√Sxx, on Sxx suma els quadrats de les desviacions de dosi dins dels grups provadors. S’estima la precisió de mostreig. Els intervals entre ambients també requereixen la incertesa de l’efecte real."
  ],
  "precisionDemo": [
    "使用示例精度表",
    "使用範例精度表",
    "Use example precision table",
    "Utiliser la table d’exemple",
    "Usar la tabla de ejemplo",
    "Erabili adibideko doitasun-taula",
    "Fer servir la taula d’exemple"
  ],
  "precisionRemove": [
    "移除精度表",
    "移除精度表",
    "Remove precision table",
    "Retirer la table de précision",
    "Quitar la tabla de precisión",
    "Kendu doitasun-taula",
    "Treure la taula de precisió"
  ],
  "precisionResult": [
    "预估测量标准误",
    "預估測量標準誤",
    "Estimated measurement SE",
    "Erreur type de mesure estimée",
    "Error estándar de medición estimado",
    "Neurketaren errore estandar zenbatetsia",
    "Error estàndard de mesura estimat"
  ],
  "precisionSummary": [
    "标准误沿用历史产量效应的单位，量化目标试验的抽样精度。",
    "標準誤採用歷史產量效應的單位，量化目標試驗的抽樣精度。",
    "Measurement SE uses the historical yield-effect unit and quantifies sampling precision in the target trial.",
    "L’erreur type est exprimée dans l’unité de l’effet historique et quantifie la précision d’échantillonnage de l’essai cible.",
    "El error estándar usa la unidad del efecto histórico y cuantifica la precisión de muestreo en el ensayo objetivo.",
    "Errore estandarrak lehengo etekin-efektuaren unitatea erabiltzen du, eta helburuko saiakuntzaren laginketa-doitasuna neurtzen du.",
    "L’error estàndard usa la unitat de l’efecte històric i quantifica la precisió de mostreig de l’assaig objectiu."
  ]
});
  Object.assign(words, {"minPast":["精度表至少需要两个不同的历史试验。","精度表至少需要兩個不同的歷史試驗。","The precision table needs at least two distinct historical trials.","La table de précision requiert au moins deux essais historiques distincts.","La tabla de precisión requiere al menos dos ensayos históricos distintos.","Doitasun-taulak aurreko bi saiakuntza desberdin behar ditu gutxienez.","La taula de precisió requereix almenys dos assaigs històrics diferents."],"noTarget":["请从历史精度表中移除目标试验。","請從歷史精度表中移除目標試驗。","Remove target trials from the historical precision table.","Retirez les essais cibles de la table de précision historique.","Quite los ensayos objetivo de la tabla de precisión histórica.","Kendu helburuko saiakuntzak aurreko doitasun-taulatik.","Traieu els assaigs objectiu de la taula de precisió històrica."],"validSE":["历史表中的 se 和 design_se 必须是有限正数。","歷史表中的 se 和 design_se 必須是有限正數。","Historical se and design_se must be finite and positive.","Les valeurs historiques se et design_se doivent être finies et positives.","Los valores históricos se y design_se deben ser finitos y positivos.","Aurreko se eta design_se balioek finituak eta positiboak izan behar dute.","Els valors històrics se i design_se han de ser finits i positius."],"medianSE":["先在每个历史试验内按标记取中位数，再对试验等权取中位数。","先在歷史試驗內按標記取中位數，再對試驗等權取中位數。","Take a median across markers within each historical trial, then take the median across trials.","Calculez la médiane des marqueurs dans chaque essai historique, puis la médiane des essais.","Tome la mediana de los marcadores dentro de cada ensayo histórico y luego la mediana entre ensayos.","Hartu markatzaileen mediana aurreko saiakuntza bakoitzean, eta ondoren saiakuntzen mediana.","Preneu la mediana dels marcadors dins de cada assaig històric i després la mediana entre assaigs."]});
  Object.assign(words, {
  "sourceBox": [
    "与历史试验比较方向（可选）",
    "與歷史試驗比較方向（選填）",
    "Compare directions with a historical trial (optional)",
    "Comparer les directions à un essai historique (facultatif)",
    "Comparar la dirección con un ensayo histórico (opcional)",
    "Alderatu norabidea aurreko saiakuntza batekin (aukerakoa)",
    "Comparar la direcció amb un assaig històric (opcional)"
  ],
  "sourceInput": [
    "来源试验的实测标记效应（TSV）",
    "來源試驗的實測標記效應（TSV）",
    "Observed marker effects in the source trial (TSV)",
    "Effets observés dans l’essai source (TSV)",
    "Efectos observados en el ensayo de origen (TSV)",
    "Jatorrizko saiakuntzan behatutako efektuak (TSV)",
    "Efectes observats a l’assaig d’origen (TSV)"
  ],
  "sourceHint": [
    "选一个独立历史试验。beta 是效应估计，须与目标使用相同的计数等位基因和产量单位。判读只比较来源实测值与目标点预测的正负号；缺失或等于零时记为待定。",
    "請選一個獨立歷史試驗。beta 為效應估計，須與目標採用相同的計數等位基因與產量單位。判讀只比較來源實測值與目標點預測的正負號；缺值或等於零時記為待定。",
    "Choose one independent historical trial. Its beta estimates must use the same coded allele and yield unit as the target. Direction compares the observed source sign with the target point prediction; a missing or zero effect leaves the direction undetermined.",
    "Choisissez un essai historique indépendant. Les effets beta doivent porter sur le même allèle compté et la même unité de rendement. On compare le signe observé dans la source au signe prédit dans la cible. Une valeur nulle ou manquante donne une direction indéterminée.",
    "Elija un ensayo histórico independiente. Los efectos beta deben usar el mismo alelo contado y la misma unidad de rendimiento. Se compara el signo observado en el origen con el signo de la predicción puntual. Un valor cero o faltante deja la dirección indeterminada.",
    "Hautatu aurreko saiakuntza independente bat. Beta balioek xedeko alelo zenbatu eta etekin-unitate bera erabili behar dituzte. Jatorrian ikusitako zeinua helburuko puntu-iragarpenaren zeinuarekin alderatzen da. Efektua zero bada edo falta bada, norabidea zehaztu gabe geratzen da.",
    "Trieu un assaig històric independent. Els efectes beta han d’usar el mateix al·lel comptat i la mateixa unitat de rendiment. Es compara el signe observat a l’origen amb el signe de la predicció puntual. Un valor nul o mancant deixa la direcció indeterminada."
  ],
  "sourceRemove": [
    "移除来源表",
    "移除來源表",
    "Remove source table",
    "Retirer la table source",
    "Quitar la tabla de origen",
    "Kendu jatorrizko taula",
    "Treure la taula d’origen"
  ],
  "sourceBeta": [
    "来源效应",
    "來源效應",
    "Source effect",
    "Effet source",
    "Efecto de origen",
    "Jatorrizko efektua",
    "Efecte d’origen"
  ],
  "direction": [
    "相对来源方向",
    "相對來源方向",
    "Direction vs. source",
    "Sens relatif à la source",
    "Dirección respecto al origen",
    "Norabidea jatorriarekiko",
    "Direcció respecte a l’origen"
  ],
  "same": [
    "同向",
    "同向",
    "Same",
    "Même sens",
    "Igual",
    "Berdina",
    "Igual"
  ],
  "opposite": [
    "反向",
    "反向",
    "Opposite",
    "Sens opposé",
    "Opuesta",
    "Aurkakoa",
    "Oposada"
  ],
  "undetermined": [
    "待定",
    "待定",
    "Undetermined",
    "Indéterminé",
    "Indeterminada",
    "Zehaztu gabe",
    "Indeterminada"
  ],
  "sourceSummary": [
    "与历史试验 {s} 的实测效应相比，目标点预测有 {a} 项同向、{b} 项反向、{c} 项待定。",
    "與歷史試驗 {s} 的實測效應相比，目標點預測有 {a} 項同向、{b} 項反向、{c} 項待定。",
    "Against the observed effects in {s}, the target point predictions have {a} matching signs, {b} opposite signs and {c} undetermined.",
    "Par rapport aux effets observés dans {s}, les estimations cibles comptent {a} signes concordants, {b} opposés et {c} indéterminés.",
    "Frente a los efectos observados en {s}, hay {a} predicciones con el mismo signo, {b} con el opuesto y {c} indeterminadas.",
    "{s} saiakuntzan behatutako efektuekin alderatuta, helburuko puntu-iragarpenetan {a} zeinu berdin, {b} aurkako eta {c} zehaztu gabe daude.",
    "En comparar amb els efectes observats a {s}, hi ha {a} prediccions amb el mateix signe, {b} amb signe oposat i {c} d’indeterminades."
  ],
  "singleSource": [
    "来源表只能包含一个与目标不同的历史试验。",
    "來源表只能包含一個與目標不同的歷史試驗。",
    "Use a single historical source trial distinct from every target trial.",
    "N’incluez qu’un essai source historique distinct des essais cibles.",
    "Use un único ensayo histórico distinto de los ensayos objetivo.",
    "Erabili helburukoetatik bereizitako aurreko saiakuntza bakarra.",
    "Feu servir un únic assaig històric diferent dels assaigs objectiu."
  ]
});
  const panel = document.getElementById('genomicBaseline');
  if (!panel) return;
  const form = document.getElementById('baselineForm');
  const fileFields = ['baselineTraining', 'baselineGeno', 'baselineRoster'];
  const allFileFields = [...fileFields, 'baselinePrecision','baselineSource'];
  let hasPrecision = false, hasSource = false;
  const pageSize = 50;
  const id = name => document.getElementById(name);
  const tr = (name, values = {}) => words[name][languages.indexOf(select.value)].replace(/\{(\w+)\}/g, (_, key) => String(values[key]));
  let example = null, response = null, busy = false, status = '', failure = '', page = 0;
  let ticket = 0;
  function rowCell(row, text) {
    const cell = document.createElement('td');
    cell.textContent = text;
    row.append(cell);
  }
  function interpretation() {
    const primary = tr('summary', {n: response.results.length, o: response.omitted.length, r: response.rank});
    const parts=[primary];
    if(response.historical_target_overlap>0)parts.push(tr('overlap',{n:response.historical_target_overlap}));
    if(hasPrecision)parts.push(tr('precisionSummary'));
    if(hasSource){
      const counts={same:0,opposite:0,undetermined:0};
      for(const row of response.results)counts[row.direction_change]++;
      parts.push(tr('sourceSummary',{s:response.source_environment,a:counts.same,b:counts.opposite,c:counts.undetermined}));
    }
    return parts.join(' ');
  }
  function paint() {
    panel.querySelectorAll('[data-bt]').forEach(node => { node.textContent = tr(node.dataset.bt); });
    panel.querySelectorAll('[data-b-common]').forEach(node => { node.textContent = t(node.dataset.bCommon); });
    allFileFields.forEach(name => {
      const file = id(name).files[0];
      panel.querySelector('[data-b-file="'+name+'"]').textContent = file ? file.name : example?.[name] ? t('exampleFile') : t('noFile');
    });
    id('baselinePrecisionExample').hidden=!(example && fileFields.every(name=>example[name]) && !example.baselinePrecision && !id('baselinePrecision').files[0]);
    id('baselinePrecisionClear').hidden=!(example?.baselinePrecision || id('baselinePrecision').files[0]);
    id('baselineSourceClear').hidden=!id('baselineSource').files[0];
    form.querySelectorAll('button,input,textarea').forEach(node => { node.disabled = busy; });
    const msg = id('baselineStatus');
    msg.textContent = status ? (Object.hasOwn(words,status) ? tr(status) : t(status)) : '';
    msg.dataset.bad = String(status === 'invalid' || status === 'missing' || status === 'limit' || status === 'busy' || ['minPast','noTarget','validSE','singleSource'].includes(status));
    id('baselineError').hidden = !failure;
    id('baselineError').querySelector('p').textContent = failure;
    id('baselineResults').hidden = !response;
    if (!response) return;
    const rows = response.results, first = page * pageSize, end = Math.min(rows.length, first+pageSize);
    id('baselineSummary').textContent = interpretation();
    id('baselineSEColumn').hidden=!hasPrecision;
    id('baselineSourceBeta').hidden=id('baselineDirection').hidden=!hasSource;
    const body = id('baselineRows'); body.replaceChildren();
    const format = new Intl.NumberFormat(select.value, {maximumSignificantDigits:7});
    const exponential = new Intl.NumberFormat(select.value, {notation:"scientific",maximumSignificantDigits:7});
    function numeric(value) {
      const magnitude=Math.abs(value);
      return (magnitude>0 && (magnitude<.001 || magnitude>=1e4) ? exponential : format).format(value);
    }
    for (const value of rows.slice(first, end)) {
      const r = document.createElement('tr');
      [value.environment,value.marker,value.n,numeric(value.mean)].forEach(cell => rowCell(r,cell));
      if(hasPrecision)rowCell(r,numeric(value.measurement_se));
      if(hasSource){rowCell(r,value.source_beta==null?'—':numeric(value.source_beta));rowCell(r,tr(value.direction_change));}
      body.append(r);
    }
    const nav=id('baselinePages'); nav.hidden=rows.length<=pageSize;
    id('baselinePrev').disabled=first===0; id('baselineNext').disabled=end>=rows.length;
    id('baselinePage').textContent = nav.hidden ? '' : tr('page',{a:first+1,b:end,n:rows.length});
    const omissions=id('baselineSkipped'), list=omissions.querySelector('ul');
    omissions.hidden=response.omitted.length===0;
    omissions.querySelector('summary').textContent=tr('omitted')+' ('+response.omitted.length+')';
    list.replaceChildren();
    if (omissions.open && !omissions.hidden) {
      for (const value of response.omitted.slice(0,pageSize)) {
        const item=document.createElement('li');
        const reason={fewer_than_35_informative_hybrids:'few',insufficient_within_tester_dosage_variation:'invariant'}[value.reason]||'eligible';
        item.textContent=value.environment+' · '+value.marker+' — '+tr(reason);
        list.append(item);
      }
      if(response.omitted.length>pageSize) {
        const item=document.createElement('li'); item.textContent=tr('page',{a:1,b:pageSize,n:response.omitted.length}); list.append(item);
      }
    }
  }
  function reset() { response=null; status=''; failure=''; page=0; }
  function synthetic() {
    let seed=91247;
    const step=() => { seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296; };
    const markers=Array.from({length:72},(_,index)=>'M'+(index+1));
    const geno=['hybrid\t'+markers.join('\t')], train=['environment\thybrid\ttester\tyield'],target=['environment\thybrid\ttester'];
    for(let i=0;i<150;i++) {
      const hybrid=(i<90?'H':'T')+(i+1),tester='P'+(i%2+1);
      const dose=markers.map((_,index)=>index===71?0:Number(step()<.5)+Number(step()<.5));
      geno.push([hybrid,...dose].join('\t'));
      if(i<90) {
        for(let year=0;year<3;year++) {
          const y=4+i%2+year*.5+dose[0]*.7-dose[1]*.35+.12*(step()-.5);
          train.push(['HIST'+(year+1),hybrid,tester,y.toFixed(6)].join('\t'));
        }
      } else target.push(['NEW',hybrid,tester].join('\t'));
    }
    return {baselineTraining:train.join('\n'),baselineGeno:geno.join('\n'),baselineRoster:target.join('\n')};
  }
    function historicalPrecision(sample) {
    const matrix=sample.baselineGeno.split('\n').slice(1);
    const doses=new Map(matrix.map(line=>{const [name,...vals]=line.split('\t');return [name,vals.slice(0,2).map(Number)];}));
    const trials=new Map();
    for (const line of sample.baselineTraining.split('\n').slice(1)) {
      const [trial,name,tester,yieldValue]=line.split('\t');
      if(!trials.has(trial))trials.set(trial,new Map());
      const groups=trials.get(trial);
      if(!groups.has(tester))groups.set(tester,[]);
      groups.get(tester).push({dose:doses.get(name),y:Number(yieldValue)});
    }
    const rows=['environment\tmarker\tse\tdesign_se'];
    for(const [trial,groups] of trials) {
      for(let j=0;j<2;j++) {
        const centered=[];
        for(const group of groups.values()) {
          const n=group.length;
          const xbar=group.reduce((sum,p)=>sum+p.dose[j],0)/n;
          const ybar=group.reduce((sum,p)=>sum+p.y,0)/n;
          for(const p of group)centered.push({x:p.dose[j]-xbar,y:p.y-ybar,n});
        }
        const sxx=centered.reduce((sum,p)=>sum+p.x*p.x,0);
        const slope=centered.reduce((sum,p)=>sum+p.x*p.y,0)/sxx;
        const hc3=Math.sqrt(centered.reduce((sum,p)=>{
          const leverage=1/p.n+p.x*p.x/sxx;
          const adjusted=p.x*(p.y-slope*p.x)/(1-leverage);
          return sum+adjusted*adjusted;
        },0))/sxx;
        rows.push([trial,'M'+(j+1),hc3,1/Math.sqrt(sxx)].join('\t'));
      }
    }
    return rows.join('\n');
  }

  allFileFields.forEach(name => id(name).addEventListener('change',()=>{
    if(example){ delete example[name]; if(fileFields.includes(name))delete example.baselinePrecision; }
    reset(); paint();
  }));
  id('baselinePrecisionExample').addEventListener('click',()=>{
    if(!example)return;reset();example.baselinePrecision=historicalPrecision(example);paint();
  });
  id('baselineSourceClear').addEventListener('click',()=>{reset();id('baselineSource').value='';paint();});
  id('baselinePrecisionClear').addEventListener('click',()=>{
    reset();id('baselinePrecision').value='';if(example)delete example.baselinePrecision;paint();
  });
  id('baselineMarkers').addEventListener('input',()=>{ reset(); paint(); });
  id('baselineExample').addEventListener('click',()=>{
    reset(); allFileFields.forEach(name=>{id(name).value='';});example=synthetic();
    id('baselineMarkers').value='M1, M2, M72';status='ready'; paint();
  });
  select.addEventListener('change',paint);
  id('baselineSkipped').addEventListener('toggle',paint);
  id('baselinePrev').addEventListener('click',()=>{if(page>0){page--;paint();}});
  id('baselineNext').addEventListener('click',()=>{if((page+1)*pageSize<response.results.length){page++;paint();}});
  form.addEventListener('submit',async event => {
    event.preventDefault(); if(busy) return;
    reset(); busy=true; status='running'; paint();const request=++ticket;
    try {
      const markers=id('baselineMarkers').value.trim().split(/[,\uFF0C\r\n]+/).map(x=>x.trim()).filter(Boolean);
      if (!markers.length || fileFields.some(k=>!(id(k).files[0]||example?.[k]))) throw new Error('missing');
      const [training_tsv,genotypes_tsv,roster_tsv]=await Promise.all(fileFields.map(name=>readFile(name,example?.[name])));
      const payload={training_tsv,genotypes_tsv,roster_tsv,markers};
      if(id('baselinePrecision').files[0] || example?.baselinePrecision)payload.precision_tsv=await readFile('baselinePrecision',example?.baselinePrecision);
      if(id('baselineSource').files[0])payload.source_effects_tsv=await readFile('baselineSource');
      const body=JSON.stringify(payload);
      if(new TextEncoder().encode(body).length>limit) throw new Error('limit');
      const boot=await fetch('/api/bootstrap',{cache:'no-store'});
      if(!boot.ok) throw new Error('HTTP '+boot.status);
      const session=await boot.json();
      const answer=await fetch('/api/effect-transfer/project-baseline',{method:'POST',headers:{'Content-Type':'application/json','X-Workstation-Token':session.token},body});
      if(answer.status===413)throw new Error('limit');
      if(answer.status===429)throw new Error('busy');
      const result=await answer.json();
      if(!answer.ok)throw new Error(result.error||'HTTP '+answer.status);
      if(!Array.isArray(result.results)||!Array.isArray(result.omitted)||!Number.isInteger(result.rank)) throw new Error('Unexpected response');
      if(!result.results.every(r=>Number.isFinite(r.mean)&&Number.isInteger(r.n))) throw new Error('Invalid effect or sample count');
      if(request!==ticket)return;
      hasPrecision=Object.hasOwn(payload,'precision_tsv');
      if(hasPrecision && !result.results.every(r=>Number.isFinite(r.measurement_se)&&r.measurement_se>0))throw new Error('Missing measurement SE in the response.');
      hasSource=Object.hasOwn(payload,'source_effects_tsv');
      if(hasSource && (typeof result.source_environment!=='string' || !result.results.every(r=>['same','opposite','undetermined'].includes(r.direction_change) && (r.source_beta===null || Number.isFinite(r.source_beta)))))throw new Error('Missing direction comparison in the response.');
      response=result; status='done';
    } catch (error) {
      failure='';response=null;
      if(['missing','limit','busy'].includes(error.message)) status=error.message;
      else if(error.message.includes('at least two distinct past trial')) status='minPast';
      else if(error.message.includes('exclude target trial environments'))status='noTarget';
      else if(error.message.includes('single historical source environment') || error.message.includes('historical source must be distinct'))status='singleSource';
      else if(error.message.includes('SE and design factor must be finite and positive'))status='validSE';
      else {status='invalid';failure=error.message;}
    } finally {busy=false;paint();}
  });
  function downloadFile(content,type,name) {
    const url=URL.createObjectURL(new Blob([content],{type}));
    const link=document.createElement('a');link.href=url;link.download=name;
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  function cell(value) { return String(value??'').replace(/[\t\r\n]/g,' '); }
  id('baselineDownload').addEventListener('click',()=>{
    if(!response)return;
    const lines=[['environment','marker','n','mean',...(hasPrecision?['measurement_se']:[]),...(hasSource?['source_environment','source_beta','direction_change']:[]),'status','reason']];
    response.results.forEach(r=>lines.push([r.environment,r.marker,r.n,r.mean,...(hasPrecision?[r.measurement_se]:[]),...(hasSource?[response.source_environment,r.source_beta??'',r.direction_change]:[]),'estimated','']));
    response.omitted.forEach(r=>lines.push([r.environment,r.marker,r.n??'','',...(hasPrecision?['']:[]),...(hasSource?[response.source_environment,'','']:[]),'omitted',r.reason]));
    downloadFile(lines.map(r=>r.map(cell).join('\t')).join('\n')+'\n','text/tab-separated-values;charset=utf-8','oryvia-genotype-ols.tsv');
  });
  id('baselineReport').addEventListener('click',()=>{
    if(!response)return;
    downloadFile(tr('title')+'\n\n'+interpretation()+'\n\n'+t('method')+' · '+response.method+'\n','text/plain;charset=utf-8','oryvia-genotype-ols.txt');
  });
  function openRequestedPanel() {
    if (location.hash !== '#genomicBaseline') return;
    panel.open = true;
    const heading = panel.querySelector('summary');
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  }
  paint();
  if (document.readyState === 'complete') openRequestedPanel();
  else window.addEventListener('load', () => requestAnimationFrame(openRequestedPanel), {once: true});
  window.addEventListener('hashchange', openRequestedPanel);
})();