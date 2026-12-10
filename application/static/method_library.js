/* Browse, reproduce and extend registered analyses with explicit inputs. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
 savedWorkflowUnavailable:["此方法需要原生保存结果。请在下方选择有后验分布的原生分析，或导入输入模板。","此方法需要原生儲存結果。請在下方選擇有後驗分布的原生分析，或匯入輸入範本。","This method needs a native saved result. Select a native analysis with posterior distributions below or import the input template.","Choisissez ci-dessous une analyse native avec des distributions a posteriori ou importez les données selon le modèle.","Seleccione abajo un análisis nativo con distribuciones posteriores o importe los datos con la plantilla.","Aukeratu hemen jatorrizko analisi gordea banaketa posteriorrakaz, edo inportatu sarrera-txantiloia.","Trieu a sota una anàlisi nativa amb distribucions posteriors o importeu les dades amb la plantilla."],
 savedWorkflowNoPosterior:["此工作流缺少保存的后验分布。请返回来源分析，完成后验估计，再继续此方法。","此工作流程缺少已儲存的後驗分布。請返回來源分析完成後驗估計，再繼續。","The workflow has no saved posterior distributions. Return to the source analysis and complete posterior estimation before continuing.","Ce flux n’a pas de distributions a posteriori enregistrées. Revenez à l’analyse source et estimez-les avant de poursuivre.","El flujo carece de distribuciones posteriores guardadas. Vuelva al análisis de origen y complete su estimación antes de continuar.","Lan-fluxuak ez dau banaketa posteriorrik gordeta. Itzuli jatorrizko analisira eta egin estimazinoa jarraitu aurretik.","El flux no té distribucions posteriors desades. Torneu a l’anàlisi d’origen i estimeu-les abans de continuar."],
 importHeading:["导入此方法的输入文件","匯入此方法的輸入檔","Import inputs for this method","Importer les données de cette méthode","Importar los datos de este método","Inportatu metodo honen sarrerak","Importeu les dades d’aquest mètode"],
 importHelp:["下载模板查看字段名和数据排布。填入自己的数据后，将 JSON 导入这里。","下載範本查看欄位名稱與資料排列。填入你的資料後，將 JSON 匯入此處。","Download the template for field names and layout. Fill in your data, then import the JSON here.","Téléchargez le modèle pour voir les champs et leur organisation. Renseignez vos données, puis importez le JSON ici.","Descargue la plantilla para ver los nombres y el formato. Introduzca sus datos e importe el JSON aquí.","Deskargatu txantiloia eremuen izenak eta egitura ikusteko. Sartu zure datuak eta inportatu JSONa hemen.","Baixeu la plantilla per veure els camps i la disposició. Empleneu-la amb les dades i importeu aquí el JSON."],
 importSyntax:["无法读取此 JSON。检查括号、引号和逗号，或下载模板重新填入数据。","無法讀取此 JSON。檢查括號、引號與逗號，或下載範本重新填入資料。","This JSON could not be read. Check brackets, quotation marks, and commas, or fill out a fresh template.","Ce JSON est illisible. Vérifiez les crochets, guillemets et virgules, ou remplissez un nouveau modèle.","No se pudo leer este JSON. Revise los corchetes, comillas y comas, o rellene una plantilla nueva.","Ezin izan da JSON hau irakurri. Egiaztatu parentesiak, komatxoak eta komak, edo bete beste txantiloi bat.","No s’ha pogut llegir el JSON. Reviseu els claudàtors, les cometes i les comes o empleneu una altra plantilla."],
 importMethod:["此输入文件应使用以下方法编号","此輸入檔應使用下列方法編號","Expected method_id for this input","Identifiant method_id attendu","method_id esperado","Espero dan method_id","method_id esperat"],
 importPayload:["在模板 payload 对象中填写数据并重新导入。","在範本 payload 物件填入資料並重新匯入。","Fill in the template’s payload object and import the file again.","Renseignez l’objet payload du modèle, puis réimportez le fichier.","Rellene el objeto payload de la plantilla y vuelva a importar el archivo.","Bete txantiloiaren payload objektua eta inportatu fitxategia barriro.","Empleneu l’objecte payload de la plantilla i torneu a importar el fitxer."],
 importConfig:["配置 config 应为 JSON 对象。使用默认设置时可省略它。","設定 config 應為 JSON 物件。使用預設設定時可省略。","Use a JSON object for config, or omit it to use the method defaults.","Utilisez un objet JSON pour config ou omettez-le pour conserver les réglages par défaut.","Utilice un objeto JSON para config u omítalo para usar los valores predeterminados.","Erabili JSON objektua config eremuan, edo kendu lehenetsitako ezarpenak erabiltzeko.","Feu servir un objecte JSON per a config o ometeu-lo per usar els valors per defecte."],
 preflightHeading:["运行前还需核对","執行前還需核對","Complete before running","À compléter avant le calcul","Complete antes de ejecutar","Kalkulau aurretik osotu","Completeu abans de calcular"],
 mrRuntimeRetry:["暂时无法检查本机 CAUSE 环境。请确认工作站仍在运行，再点击重试。","暫時無法檢查本機 CAUSE 環境。請確認工作站仍在執行，再按重試。","The local CAUSE environment could not be checked. Make sure the workstation is running, then retry.","L’environnement CAUSE local n’a pas pu être vérifié. Assurez-vous que la station fonctionne et réessayez.","No se pudo comprobar el entorno CAUSE local. Compruebe que la aplicación siga abierta y vuelva a intentarlo.","Ezin izan da tokiko CAUSE ingurunea egiaztatu. Ziurtatu lan-estazinoa martxan dagoala eta saiatu barriro.","No s’ha pogut comprovar l’entorn CAUSE local. Comproveu que l’aplicació funcioni i torneu-ho a provar."],
 mrMatched:["填写 100 000–250 000 个匹配变异 ID。","填入 100 000–250 000 個相符變異 ID。","Supply 100,000–250,000 matched variant IDs.","Fournissez 100 000 à 250 000 identifiants de variants appariés.","Aporte entre 100 000 y 250 000 identificadores de variantes emparejadas.","Emon parekatutako 100 000 eta 250 000 arteko aldaera-ID.","Aporteu entre 100 000 i 250 000 identificadors de variants aparellades."],
 mrReference:["参考组装必须一致；先对齐坐标与等位基因，再导入。","參考組裝必須一致；先對齊座標與等位基因，再匯入。","Use the same reference assembly for both studies. Align coordinates and alleles before importing.","Utilisez le même assemblage de référence pour les deux études. Alignez les coordonnées et les allèles avant l’importation.","Use el mismo ensamblaje de referencia en ambos estudios. Alinee coordenadas y alelos antes de importar.","Erabili erreferentzia-mihiztadura bera bi ikerketetan. Lerrokatu koordenatuak eta aleloak inportatu aurretik.","Feu servir el mateix assemblatge en ambdós estudis. Alineeu coordenades i al·lels abans d’importar."],
 mrColumnLength:["下列字段需要与 snp 一一对应","下列欄位需要與 snp 一一對應","These arrays must have one value per snp","Ces tableaux doivent avoir une valeur par snp","Estas matrices requieren un valor por snp","Matrize hauek snp bakoitzeko balio bat behar dabe","Aquestes matrius necessiten un valor per snp"],
 mrMetadata:["填写下列字段（每项最多 4 000 个字符）","填寫下列欄位（每項最多 4 000 個字元）","Fill in these fields (up to 4,000 characters each)","Renseignez ces champs (4 000 caractères au plus par champ)","Rellene estos campos (hasta 4 000 caracteres cada uno)","Bete eremu hauek (4 000 karaktere gehienez bakoitzean)","Empleneu aquests camps (fins a 4 000 caràcters per camp)"],
 mrLD:["各自填写 LD 剪枝后的变异 ID。参数估计至少需要 100 000 个可用位点，拟合至少需要 5 个通过暴露 P 值阈值的位点。","分別填入 LD 剪枝後的變異 ID。參數估計至少需要 100 000 個可用位點，配適至少需要 5 個通過暴露 P 值門檻的位點。","Provide both LD-pruned ID sets. Estimation needs at least 100,000 usable variants and fitting needs at least five variants passing the exposure P-value threshold.","Indiquez les deux ensembles élagués selon le LD. L’estimation exige au moins 100 000 variants utilisables et l’ajustement au moins cinq variants au seuil P d’exposition.","Indique ambos conjuntos depurados por LD. La estimación requiere al menos 100 000 variantes utilizables y el ajuste al menos cinco según el umbral P de exposición.","Emon LD bidez iragazitako bi multzoak. Estimazinoak gutxienez 100 000 aldaera erabilgarri behar dauz, eta doikuntzak, esposizinoaren P atalasea gainditzen daben bost.","Indiqueu els dos conjunts depurats per LD. L’estimació necessita almenys 100 000 variants utilitzables i l’ajust cinc variants que passin el llindar P d’exposició."],
 finiteInterval:["可填范围","可填範圍","Accepted range","Plage acceptée","Intervalo permitido","Onartutako tartea","Interval permès"],
 wholeInterval:["整数范围","整數範圍","Accepted whole numbers","Entiers acceptés","Enteros permitidos","Onartutako zenbaki osoak","Enters permesos"],
 exclusiveMass:["大于 0、小于 1，例如 0.95。","大於 0、小於 1，例如 0.95。","Strictly between 0 and 1, for example 0.95.","Strictement entre 0 et 1, par exemple 0,95.","Estrictamente entre 0 y 1, por ejemplo 0,95.","0 baino handiagoa eta 1 baino txikiagoa, adibidez 0,95.","Estrictament entre 0 i 1, per exemple 0,95."],
 nonnegativeDelta:["填入有限非负值。按结局的原始单位填写。","填入有限非負值。按結局的原始單位填寫。","Enter a finite nonnegative value in the outcome’s original unit.","Saisissez une valeur finie positive ou nulle dans l’unité d’origine du résultat.","Introduzca un valor finito no negativo en la unidad original del desenlace.","Sartu balio finitu ez-negatiboa emaitzaren jatorrizko unitatean.","Introduïu un valor finit no negatiu en la unitat original del resultat."],
 causalArrays:["从 JSON 模板导入 1 到 20 000 行。每行的 ID、结局和暴露须一一对应；暴露用 0 或 1，缺失填 null。","從 JSON 範本匯入 1 至 20 000 列。每列的 ID、結局及暴露須一一對應；暴露用 0 或 1，缺失填 null。","Use the JSON template for 1 to 20,000 rows. IDs, outcomes and exposures must align by row; use 0 or 1 for exposure and null for missing values.","Utilisez le modèle JSON pour 1 à 20 000 lignes. Identifiants, résultats et expositions doivent être alignés ; utilisez 0 ou 1 pour l’exposition et null pour les valeurs manquantes.","Use la plantilla JSON para 1 a 20 000 filas. Alinee identificadores, desenlaces y exposiciones; use 0 o 1 para exposición y null para valores ausentes.","Erabili JSON txantiloia 1 eta 20 000 arteko lerroetarako. Lerrokatu IDak, emaitzak eta esposizinoak; erabili 0 edo 1 esposizinorako eta null falta diran balioetarako.","Feu servir la plantilla JSON per a 1 a 20 000 files. Alineeu els identificadors, els resultats i les exposicions per fila; feu servir 0 o 1 per a l’exposició i null per als valors absents."],
 varianceGroup:['方差与群体差异','變異數與族群差異','Variance and population differences','Variance et écarts entre populations','Varianza y diferencias poblacionales','Bariantza eta populazioen arteko aldeak','Variància i diferències poblacionals'],
 transferTool:["跨环境标记效应", "跨環境標記效應", "Marker effects across environments", "Effets des marqueurs entre environnements", "Efectos de marcadores entre ambientes", "Markatzaileen efektuak inguruneen artean", "Efectes dels marcadors entre ambients"],
 leafTool:["叶片叶绿素预测","葉片葉綠素預測","Leaf chlorophyll","Chlorophylle foliaire","Clorofila foliar","Hostoen klorofila","Clorofil·la foliar"],
 causalStability:['目标效应稳定性','目標效應穩定性','Target-effect stability','Stabilité de l’effet cible','Estabilidad del efecto objetivo','Helburu-efektuaren egonkortasuna','Estabilitat de l’efecte objectiu'],
 causalHC3:['HC3 抽样标准误','HC3 抽樣標準誤','HC3 sampling standard error','Erreur type d’échantillonnage HC3','Error estándar de muestreo HC3','HC3 laginketa-errore estandarra','Error estàndard de mostreig HC3'],
 causalDeletionChange:['逐个去除拟合样本的最大效应变化','逐一移除擬合樣本的最大效應變化','Largest change after deleting one fit subject','Variation maximale après retrait d’un sujet de l’ajustement','Cambio máximo al retirar un sujeto del ajuste','Doikuntzako subjektu bat kentzean aldaketarik handiena','Canvi màxim en retirar un subjecte de l’ajust'],
 causalUnresolved:['无法计算的样本诊断','無法計算的樣本診斷','Unresolved subject diagnostics','Diagnostics individuels non calculables','Diagnósticos individuales no calculables','Kalkulatu ezin diren subjektu-diagnostikoak','Diagnòstics individuals no calculables'],
 causalInfluenceScope:['逐个移除样本重新拟合时，原目标群体保持不变。HC3 是抽样标准误；原贝叶斯后验保持不变。诊断不会自动删除样本。完整逐样本结果见下方表格及下载文件。','逐一移除樣本重新擬合時，原目標人群保持不變。HC3 是抽樣標準誤；原貝葉斯後驗保持不變。診斷不會自動刪除樣本。完整逐樣本結果見下方表格及下載檔案。','Each deletion holds the original target population fixed. HC3 is a sampling standard error; the Bayesian posterior is unchanged. Diagnostics never remove subjects automatically. Per-subject results appear in the tables and download.','Chaque retrait conserve la population cible initiale. HC3 est une erreur type d’échantillonnage ; la distribution a posteriori reste inchangée. Aucun sujet n’est retiré automatiquement. Les résultats individuels figurent dans les tableaux et le téléchargement.','Cada eliminación mantiene fija la población objetivo original. HC3 es un error estándar de muestreo; la distribución a posteriori no cambia. No se eliminan sujetos automáticamente. Los resultados individuales están en las tablas y la descarga.','Ezabaketa bakoitzean jatorrizko helburu-populazioa finko mantentzen da. HC3 laginketa-errore estandarra da; Bayesiar a posteriori banaketa ez da aldatzen. Ez da subjekturik automatikoki kentzen. Banakako emaitzak tauletan eta deskargan daude.','Cada eliminació manté fixa la població objectiu original. HC3 és un error estàndard de mostreig; la distribució a posteriori no canvia. No s’eliminen subjectes automàticament. Els resultats individuals són a les taules i la descàrrega.'],
 relatedMethods:['按当前方法重新分析','依目前方法重新分析','Run a current analysis','Lancer une analyse actuelle','Ejecutar un análisis actual','Egin uneko analisia','Executa una anàlisi actual'],
 bayesianAnalysis:["贝叶斯与因果推断", "貝葉斯與因果推斷", "Bayesian and causal analysis", "Analyses bayésiennes et causales", "Análisis bayesiano y causal", "Bayesiar eta kausa-analisia", "Anàlisi bayesiana i causal"],
 bayesEffectIntro:["关联效应、可信区间与阈值概率。", "關聯效應、可信區間及閾值機率。", "Association effects, credible intervals and threshold probabilities.", "Effets d’association, intervalles de crédibilité et probabilités de seuil.", "Efectos de asociación, intervalos creíbles y probabilidades de umbral.", "Asoziazino-efektuak, sinesgarritasun-tarteak eta atalase-probabilitateak.", "Efectes d’associació, intervals creïbles i probabilitats de llindar."],
 bayesCausalIntro:["个体表型、二元暴露与事前协变量。", "個體表現型、二元暴露及事前共變量。", "Individual phenotypes, binary exposure and pre-exposure covariates.", "Phénotypes individuels, exposition binaire et covariables antérieures.", "Fenotipos individuales, exposición binaria y covariables previas.", "Banakako fenotipoak, esposizino bitarra eta aurretiko kobariableak.", "Fenotips individuals, exposició binària i covariables prèvies."],
 bayesMrIntro:["两组 GWAS/QTL 汇总数据与 LD 信息。", "兩組 GWAS/QTL 摘要資料及 LD 資訊。", "Two GWAS/QTL summary datasets with LD information.", "Deux jeux de statistiques GWAS/QTL et informations LD.", "Dos conjuntos de estadísticas GWAS/QTL con información LD.", "GWAS/QTL laburpen-datu multzo bi eta LD informazinoa.", "Dos conjunts de resums GWAS/QTL amb informació LD."],
 configureBayes:["配置贝叶斯效应", "設定貝葉斯效應", "Configure Bayesian effects", "Configurer les effets bayésiens", "Configurar efectos bayesianos", "Konfigurau Bayesiar efektuak", "Configura els efectes bayesians"],

 bibliography:['参考文献','參考文獻','References','Références','Referencias','Erreferentziak','Referències'],
 confidenceLevel:['置信水平','信賴水準','Confidence level','Niveau de confiance','Nivel de confianza','Konfiantza-maila','Nivell de confiança'],
 optimizationPoints:['优化采样点数','最佳化採樣點數','Optimization points','Points d’optimisation','Puntos de optimización','Optimizazino-puntuak','Punts d’optimització'],
 pooledVariance:['合并方差','合併變異數','Pooled variance','Variance commune','Varianza combinada','Bariantza bateratua','Variància combinada'],
 twoSidedP:['双侧 P 值','雙側 P 值','Two-sided P value','Valeur P bilatérale','Valor P bilateral','Bi aldeko P balioa','Valor P bilateral'],
 conditionalOR:['条件优势比','條件勝算比','Conditional odds ratio','Rapport de cotes conditionnel','Razón de momios condicional','Odds ratio baldintzatua','Raó d’oportunitats condicional'],
 pairedOR:['不一致对优势比','不一致配對勝算比','Discordance odds ratio','Rapport de cotes des paires discordantes','Razón de momios de pares discordantes','Parekide diskordanteen odds ratioa','Raó d’oportunitats de parelles discordants'],
 confidenceInterval:['置信区间','信賴區間','Confidence interval','Intervalle de confiance','Intervalo de confianza','Konfiantza-tartea','Interval de confiança'],
 notIdentifiable:['不可识别','不可識別','Not identifiable','Non identifiable','No identificable','Ezin da identifikau','No identificable'],
 eventProportions:['事件比例','事件比例','Event proportions','Proportions de l’événement','Proporciones del evento','Gertaeraren proportzinoak','Proporcions de l’esdeveniment'],
 proportionDifference:['事件比例差','事件比例差','Event-proportion difference','Différence de proportions','Diferencia de proporciones','Proportzinoen aldea','Diferència de proporcions'],
 percentagePoints:['百分点','百分點','percentage points','points de pourcentage','puntos porcentuales','ehuneko puntu','punts percentuals'],
 sampleTotal:['样本数','樣本數','Observations','Observations','Observaciones','Behaketak','Observacions'],
 pairedTotal:['配对数','配對數','Pairs','Paires','Pares','Bikoteak','Parelles'],
 design:['观测设计','觀測設計','Observation design','Plan d’observation','Diseño de observación','Behaketa-diseinua','Disseny d’observació'],
 independent:['两个独立组','兩個獨立組','Two independent groups','Deux groupes indépendants','Dos grupos independientes','Bi talde independente','Dos grups independents'],
 paired:['同一样本的两次分类','同一樣本的兩次分類','Paired classifications','Classifications appariées','Clasificaciones pareadas','Sailkapen parekatuak','Classificacions aparellades'],
 phase:['条件','條件','Condition','Condition','Condición','Baldintza','Condició'],
 pairedIntro:['同一批样本的两次分类：行是条件 1 的类别，列是条件 2 的类别。','同一批樣本的兩次分類：列是條件 1 的類別，欄是條件 2 的類別。','Classify the same samples twice: rows refer to condition 1; columns to condition 2.','Classez les mêmes échantillons deux fois : condition 1 en lignes, condition 2 en colonnes.','Clasifique las mismas muestras dos veces: condición 1 en filas y condición 2 en columnas.','Sailkatu lagin berberak birritan: 1. baldintza errenkadetan eta 2. baldintza zutabeetan.','Classifica les mateixes mostres dues vegades: condició 1 a les files i condició 2 a les columnes.'],
 sampling:['抽样设计','抽樣設計','Sampling design','Plan d’échantillonnage','Diseño de muestreo','Laginketa-diseinua','Disseny de mostreig'],
 unspecified:['未指定','未指定','Unspecified','Non précisé','Sin especificar','Zehaztu barik','Sense especificar'],
 independent_binomial:['两组独立二项抽样','兩組獨立二項抽樣','Independent binomial samples','Échantillons binomiaux indépendants','Muestras binomiales independientes','Lagin binomial independenteak','Mostres binomials independents'],
 fixed_margins:['行列边际均固定','列欄邊際皆固定','Fixed row and column margins','Marges fixes des lignes et colonnes','Márgenes de filas y columnas fijos','Errenkada eta zutabeetako marjina finkoak','Marges de files i columnes fixos'],
 testMethods:['检验方法','檢驗方法','Test methods','Méthodes de test','Métodos de prueba','Proba-metodoak','Mètodes de contrast'],
 unconditionalNote:['Barnard / Boschloo 适用于独立二项抽样，总样本数不超过 400。','Barnard / Boschloo 適用於獨立二項抽樣，總樣本數不超過 400。','Barnard / Boschloo: independent binomial sampling, at most 400 observations.','Barnard / Boschloo : échantillonnage binomial indépendant, 400 observations au maximum.','Barnard / Boschloo: muestreo binomial independiente, máximo 400 observaciones.','Barnard / Boschloo: laginketa binomial independentea, gehienez 400 behaketa.','Barnard / Boschloo: mostreig binomial independent, màxim 400 observacions.'],
 countsTitle:['2 × 2 分类计数','2 × 2 分類計數','2 × 2 count table','Tableau de contingence 2 × 2','Tabla de contingencia 2 × 2','2 × 2 kontingentzia-taula','Taula de contingència 2 × 2'],
 countIntro:['填写人数或样本数，行代表两组，列代表两类结果。','填寫人數或樣本數，列代表兩組，欄代表兩類結果。','Enter sample counts: two groups in rows and two outcome categories in columns.','Saisissez les effectifs : deux groupes en lignes et deux catégories de résultats en colonnes.','Introduzca los recuentos: dos grupos en filas y dos categorías de resultado en columnas.','Sartu lagin kopuruak: bi talde errenkadetan eta bi emaitza-kategoria zutabeetan.','Introdueix els recomptes: dos grups a les files i dues categories de resultat a les columnes.'],
 group:['组别','組別','Group','Groupe','Grupo','Taldea','Grup'],
 outcome:['类别','類別','Category','Catégorie','Categoría','Kategoria','Categoria'],
 count:['样本数','樣本數','Sample count','Effectif','Número de muestras','Lagin kopurua','Nombre de mostres'],
 chooseMethod:['选择方法','選擇方法','Choose a method','Choisir une méthode','Elegir método','Aukeratu metodoa','Tria un mètode'],
 partial:['部分完成','部分完成','Partially completed','Partiellement terminé','Parcialmente completado','Zati bat amaituta','Parcialment completat'],
 partialResultNote:['部分结果已生成，可以查看和下载。请检查各项状态以及不可用项目的说明。','部分結果已產生，可以檢視及下載。請檢查各項狀態及不可用項目的說明。','Some results are available to view and download. Review each result’s status and the explanations for unavailable items.','Certains résultats sont disponibles à consulter et à télécharger. Vérifiez leur état et les explications des éléments indisponibles.','Hay resultados disponibles para consultar y descargar. Revise su estado y las explicaciones de los elementos no disponibles.','Emaitza batzuk ikusteko eta deskargatzeko prest dagoz. Begiratu emaitzen egoera eta eskuragarri ez dagozanen azalpenak.','Hi ha resultats disponibles per consultar i descarregar. Reviseu-ne l’estat i les explicacions dels elements no disponibles.'],
 title:(globalThis.OryviaRoutes?.names('method-library')||[]),
 intro:['按研究问题选择方法，查看所需数据、公式和结果。','依研究問題選擇方法，查看所需資料、公式及結果。','Choose a question, inspect the inputs and explore the results.','Choisissez une question, examinez les entrées et explorez les résultats.','Elija una pregunta, revise las entradas y explore los resultados.','Aukeratu galdera, aztertu sarrerak eta arakatu emaitzak.','Tria una pregunta, revisa les entrades i explora els resultats.'],
 search:['搜索问题或方法','搜尋問題或方法','Find a method','Rechercher une méthode','Buscar un método','Bilatu galderak edo metodoak','Cerca preguntes o mètodes'],
 all:['全部','全部','All','Tout','Todos','Guztiak','Tots'],
 executable:['可在此计算','可在此計算','Run here','Calculer ici','Calcular aquí','Kalkulau hemen','Calcula aquí'],
 workflow:['已有分析流程','既有分析流程','Analysis workflow','Parcours d’analyse','Flujo de análisis','Analisi-prozesua','Flux d’anàlisi'],
 archive:['历史研究结果','歷史研究結果','Archived research','Recherche archivée','Investigación archivada','Artxibatutako ikerketa','Recerca arxivada'],
 inputs:['输入与计算','輸入與計算','Inputs and computation','Entrées et calcul','Entradas y cálculo','Sarrerak eta kalkulua','Entrades i càlcul'],
 formulas:['原理与公式','原理與公式','Principles and equations','Principes et équations','Principios y ecuaciones','Printzipioak eta ekuazinoak','Principis i equacions'],
 evidence:['方法来源','方法來源','Method sources','Sources des méthodes','Fuentes del método','Metodoaren iturriak','Fonts del mètode'],
 outputs:['计算结果','計算結果','Results','Résultats','Resultados','Emaitzak','Resultats'],
 open:['打开分析页面','開啟分析頁面','Open analysis','Ouvrir l’analyse','Abrir análisis','Ireki analisia','Obre l’anàlisi'],
 example:['载入示例','載入範例','Load example','Charger un exemple','Cargar ejemplo','Kargau adibidea','Carrega un exemple'],
 current:['使用当前结果','使用目前結果','Use current result','Utiliser le résultat actuel','Usar resultado actual','Erabili uneko emaitza','Utilitza el resultat actual'],
 saved:['选择已保存运行','選擇已儲存執行','Select a saved run','Choisir une analyse enregistrée','Elegir ejecución guardada','Aukeratu gordetako exekuzinoa','Tria una execució desada'],
 template:['下载输入模板','下載輸入範本','Download input template','Télécharger le modèle','Descargar plantilla','Deskargau txantiloia','Descarrega la plantilla'],
 upload:["导入输入 JSON", "匯入輸入 JSON", "Import input JSON", "Importer les entrées JSON", "Importar entradas JSON", "Inportau JSON sarrerak", "Importa les entrades JSON"],
 parameters:['计算设置','計算設定','Calculation settings','Paramètres du calcul','Parámetros del cálculo','Kalkuluaren parametroak','Paràmetres del càlcul'],
 run:['运行分析','執行分析','Run analysis','Lancer l’analyse','Ejecutar el análisis','Exekutatu azterketa','Executa l’anàlisi'],
 running:['正在计算','正在計算','Computing','Calcul en cours','Calculando','Kalkuletan','Calculant'],
 synthetic:['模拟数据','模擬資料','Simulated data','Données simulées','Datos simulados','Simulatutako datuak','Dades simulades'],
 userData:['已选择输入','已選擇輸入','Input selected','Entrées sélectionnées','Entradas seleccionadas','Sarrerak aukeratuta','Entrades seleccionades'],
 pending:['请先选择数据','請先選擇資料','Choose data to continue','Choisissez les données','Seleccione los datos','Aukeratu datuak','Tria les dades'],
 noResult:['先打开一个已完成的分析结果。','先開啟已完成的分析結果。','Open a completed analysis first.','Ouvrez d’abord une analyse terminée.','Abra primero un análisis completo.','Ireki amaitutako analisia lehenengo.','Obre primer una anàlisi completada.'],
 download:["下载结果包", "下載結果套件", "Download result bundle", "Télécharger les résultats", "Descargar resultados", "Deskargau emaitza-paketea", "Descarrega els resultats"],
 empty:['没有匹配方法','沒有符合的方法','No matching methods','Aucune méthode correspondante','No hay métodos coincidentes','Ez dago bat datorren metodorik','No hi ha mètodes coincidents'],
 rows:['行','列','rows','lignes','filas','errenkada','files'],
 next:['下一页','下一頁','Next','Suivant','Siguiente','Hurrengoa','Següent'],
 previous:['上一页','上一頁','Previous','Précédent','Anterior','Aurrekoa','Anterior'],
 historyNote:["查看原研究的结果与解释。", "查看原研究的結果與解釋。", "View the original study results and interpretation.", "Consultez les résultats et l’interprétation de l’étude.", "Consulte los resultados y la interpretación del estudio.", "Ikusi jatorrizko ikerketaren emaitzak eta interpretazinoa.", "Consulta els resultats i la interpretació de l’estudi."],
 ready:['完成','完成','Complete','Terminé','Completado','Amaituta','Completat'],
 inspect:['查看原始结构','檢視原始結構','Inspect full structure','Voir la structure complète','Ver estructura completa','Ikusi egitura osoa','Mostra l’estructura completa'],
 unitConfirm:['确认所选条件的效应单位和比较对象一致','確認所選條件的效應單位及比較對象一致','Confirm common effect units and comparison across conditions','Confirmer les mêmes unités d’effet et la même comparaison','Confirmar unidades de efecto y comparación comunes','Berretsi efektuen unitateak eta konparazinoa berberak dirala','Confirma unitats d’efecte i comparació comunes'],
 fresh:['新增计算','新增計算','New calculation','Nouveau calcul','Nuevo cálculo','Kalkulu barria','Càlcul nou']
};
Object.assign(L,{
 inputVariants:['输入方案','輸入方案','Input options','Choix des données','Opciones de entrada','Sarrera aukerak','Opcions d’entrada'],
 currentInput:['我的输入','我的輸入','My input','Mes données','Mis datos','Nire datuak','Les meves dades'],
 baseDemo:['基础示例','基礎範例','Basic example','Exemple simple','Ejemplo básico','Oinarrizko adibidea','Exemple bàsic'],
 hapReferenceDemo:['对照参考群体的 HAP 计数','對照參考族群的 HAP 計數','Compare HAP counts to a reference','Comparer les effectifs HAP à une référence','Comparar recuentos HAP con una referencia','Alderatu HAP kopuruak erreferentziarekin','Compara recomptes HAP amb una referència'],
 hapReferenceHelp:['以独立群体的 HAP 组计数作参照，查看哪些组在这份数据中不能区分。保留原始记录，差异需要独立核实。','以獨立族群的 HAP 組計數為參照，檢視哪些組在這份資料中無法區分。保留原始紀錄，差異須獨立核實。','Use HAP group counts from an independent population and inspect groups the data cannot distinguish. Original records stay intact; discrepancies require independent verification.','Comparez les effectifs HAP à ceux d’une population indépendante et repérez les groupes indiscernables. Les données originales sont conservées ; les écarts demandent une vérification indépendante.','Compare los recuentos HAP con una población independiente e identifique grupos indistinguibles. Los originales se conservan; las diferencias requieren verificación independiente.','Alderatu HAP taldeen kopuruak populazio independente bategaz eta aztertu bereizi ezin diren taldeak. Jatorrizko datuak mantentzen dira; aldeak aparte egiaztatu behar dira.','Compareu els recomptes HAP amb una població independent i identifiqueu els grups indistingibles. Els originals es conserven; les diferències necessiten verificació independent.'],
 windowFamilyDemo:['检验预设窗口','檢定預設視窗','Test prespecified windows','Tester les fenêtres prédéfinies','Evaluar ventanas predefinidas','Probatu aurrez zehaztutako leihoak','Avalua finestres predefinides'],
 windowFamilyHelp:['示例对预先指定的测量窗口检验左右两侧的均值差，用 Holm 方法校正整组比较。','範例針對預先指定的測量視窗檢定左右兩側平均值差，以 Holm 方法校正整組比較。','Test left–right mean differences in prespecified measurement windows. Holm adjustment covers the full set of comparisons.','Testez les différences de moyennes gauche–droite dans les fenêtres de mesure prédéfinies. La correction de Holm porte sur toute la famille.','Evalúe las diferencias de medias entre lados de ventanas de medición predefinidas. Holm ajusta todo el conjunto de comparaciones.','Probatu aurrez zehaztutako neurketa-leihoen ezker-eskuin batezbestekoen aldeak. Holm zuzenketak konparazio guztiak hartzen ditu.','Avalueu les diferències de mitjanes entre els dos costats de finestres predefinides. Holm ajusta tot el conjunt de comparacions.'],
 applyHint:['编辑后先点“使用此输入”，再运行或调整下方参数。','編輯後先點「使用此輸入」，再執行或調整下方參數。','Apply your edits before running or changing the settings below.','Appliquez vos modifications avant de lancer le calcul ou de modifier les paramètres ci-dessous.','Aplique los cambios antes de ejecutar el cálculo o ajustar los parámetros de abajo.','Aplikau aldaketak kalkulua abiarazo edo beheko ezarpenak aldatu aurretik.','Apliqueu els canvis abans d’executar el càlcul o ajustar els paràmetres de sota.'],
 variantsHelp:['选择示例会载入合成数据。切回原选项，可继续编辑先前的输入和草稿，或查看已有结果。','選擇範例會載入合成資料。切回原選項，可繼續編輯先前的輸入與草稿，或查看已有結果。','Examples use synthetic data. Switch back to resume editing your input or draft, or to see its previous result.','Les exemples utilisent des données simulées. Revenez au choix précédent pour retrouver vos données, votre brouillon ou son résultat.','Los ejemplos usan datos simulados. Vuelva a la opción anterior para recuperar los datos, el borrador o su resultado.','Adibideek simulatutako datuak erabilten ditue. Itzuli aurreko aukerara datuak, zirriborroa edo emaitza berreskuratzeko.','Els exemples fan servir dades simulades. Torneu a l’opció anterior per recuperar les dades, l’esborrany o el resultat.'],
 scanModeHelp:['沿用户声明的共线区块顺序比较两个组装的保留差异，按预设独立单位翻转差异符号，评估整个窗口扫描。','沿使用者指定的共線區塊順序比較兩個組裝的保留差異，按預設獨立單位翻轉差異符號，評估整個視窗掃描。','Compare retention in two assemblies along the supplied block order; assess the window scan by flipping contrast signs across prespecified independent units.','Comparez la rétention dans deux assemblages selon l’ordre des blocs fourni ; évaluez le balayage par randomisation des blocs.','Compare la retención en dos ensamblajes según el orden dado de los bloques y evalúe el barrido mediante aleatorización por bloques.','Alderatu bi muntaketetan gordetako locusak, adierazitako blokeen ordenari jarraituz; ebaluatu leihoak bloke mailako ausazkotzeaz.','Compareu la retenció en dos assemblatges segons l’ordre dels blocs i avalueu l’escaneig mitjançant aleatorització per blocs.'],
 ldModeHelp:['用预先指定、样本独立的无信号区段估计 Z 分数的额外误差方差，再用于目标区段。','以預先指定、樣本獨立的無訊號區段估計 Z 分數的額外誤差變異數，再用於目標區段。','Estimate extra Z-score error variance from independent prespecified null regions, then apply it to the target region.','Estimez la variance d’erreur supplémentaire des scores Z dans des régions nulles indépendantes définies à l’avance, puis appliquez-la à la région cible.','Estime la varianza adicional del error de las puntuaciones Z en regiones nulas independientes prefijadas y aplíquela a la región objetivo.','Estimau Z puntuazioen errore-bariantza gehigarria aurretik aukeratutako eskualde nulu independenteetan; erabili estimazioa xede-eskualdean.','Estimeu la variància addicional de l’error de les puntuacions Z en regions nul·les independents predefinides i apliqueu-la a la regió d’estudi.'],
 sparseModeHelp:['只在训练区块内比较惩罚强度；另外留出的区块用于检验最终预测。','僅在訓練區塊內比較懲罰強度；另外留出的區塊用於檢驗最終預測。','Compare penalties within training blocks. Separate held-out blocks assess the final predictions.','Comparez les pénalités à l’intérieur des blocs d’entraînement. Des blocs réservés évaluent les prédictions finales.','Compare las penalizaciones dentro de los bloques de entrenamiento. Evalúe las predicciones finales en bloques reservados.','Alderatu penalizazioak entrenamendu-blokeen barruan. Erabili aparte utzitako blokeak azken iragarpenak ebaluatzeko.','Compareu les penalitzacions dins dels blocs d’entrenament. Avalueu les prediccions finals en blocs reservats.'],
 noCurrentResults:['当前输入尚无计算结果。','目前輸入尚無計算結果。','No results for the current inputs.','Aucun résultat pour les données actuelles.','No hay resultados para los datos actuales.','Ez dago emaitzarik oraingo sarreretarako.','No hi ha resultats per a les dades actuals.'],
 pairTitle:['候选区分与补测设计','候選區分與補測設計','Candidate identifiability','Identifiabilité des candidats','Identificabilidad de candidatos','Hautagaien identifikagarritasuna','Identificabilitat dels candidats'],
 pairIntro:['检验现有样本能否区分两个候选，并查看哪些材料的补测能够增加区分信息。','檢驗現有樣本能否區分兩個候選，並查看哪些材料的補測能增加區分資訊。','Assess whether the observed samples distinguish two candidates and which additional measurements would improve their separation.','Évaluez si les échantillons observés distinguent deux candidats et quelles mesures supplémentaires amélioreraient leur séparation.','Evalúe si las muestras observadas distinguen dos candidatos y qué mediciones adicionales mejorarían su separación.','Aztertu behatutako laginek bi hautagai bereizten dabezan eta zein neurketa gehigarrik bereizketa hobetuko leukien.','Avalua si les mostres observades distingeixen dos candidats i quines mesures addicionals en millorarien la separació.'],
 aligned:['使用已对齐矩阵','使用已對齊矩陣','Use aligned matrices','Utiliser les matrices alignées','Usar matrices alineadas','Erabili lerrokatutako matrizeak','Utilitza les matrius alineades'],
 alignedTitle:['已对齐数据','已對齊資料','Aligned data','Données alignées','Datos alineados','Lerrokatutako datuak','Dades alineades'],
 importMatrices:['导入并对齐矩阵','匯入並對齊矩陣','Import and align matrices','Importer et aligner les matrices','Importar y alinear matrices','Inportau eta lerrokatu matrizeak','Importa i alinea les matrius'],
 needMatrices:['先在数据页导入表型和携带状态矩阵。也可以载入示例或输入模板。','先在資料頁匯入表現型與攜帶狀態矩陣。亦可載入範例或輸入範本。','Import phenotype and carrier matrices in Data, or load an example or input template.','Importez les matrices de phénotypes et de présence dans Données, ou chargez un exemple ou modèle.','Importe matrices de fenotipos y presencia en Datos, o cargue un ejemplo o plantilla.','Inportau fenotipoen eta presentziaren matrizeak Datuetan, edo kargau adibide edo txantiloi bat.','Importa matrius de fenotips i presència a Dades, o carrega un exemple o plantilla.'],
 carrierRequired:['本诊断使用 0/1 携带状态。请在导入时明确编码；剂量数据不会自动转成携带状态。','本診斷使用 0/1 攜帶狀態。請在匯入時明確編碼；劑量資料不會自動轉成攜帶狀態。','This diagnostic uses 0/1 carrier indicators. Specify the encoding during import; dosage is not converted automatically.','Ce diagnostic utilise des indicateurs de présence 0/1. Précisez le codage à l’importation ; les dosages ne sont pas convertis automatiquement.','Este diagnóstico usa indicadores de presencia 0/1. Especifique la codificación al importar; las dosis no se convierten automáticamente.','Diagnostikoak 0/1 presentzia-adierazleak darabilz. Zehaztu kodeketa inportetean; dosia ez da automatikoki bihurtzen.','Aquest diagnòstic usa indicadors de presència 0/1. Especifica la codificació en importar; les dosis no es converteixen automàticament.'],
 phenotype:['表型','表現型','Phenotype','Phénotype','Fenotipo','Fenotipoa','Fenotip'],
 candidate:['候选','候選','Candidate','Candidat','Candidato','Hautagaia','Candidat'],
 choose:['请选择','請選擇','Select','Sélectionner','Seleccionar','Aukeratu','Selecciona'],
 addPair:['添加配对','新增配對','Add pair','Ajouter une paire','Añadir par','Gehitu bikotea','Afegeix una parella'],
 removePair:['移除配对','移除配對','Remove pair','Retirer la paire','Eliminar par','Kendu bikotea','Elimina la parella'],
 selectedPairs:['已选配对','已選配對','Selected pairs','Paires sélectionnées','Pares seleccionados','Aukeratutako bikoteak','Parelles seleccionades'],
 pairMissing:['选择一个表型和至少一对不同候选。','選擇一個表現型及至少一對不同候選。','Select a phenotype and at least one pair of distinct candidates.','Sélectionnez un phénotype et au moins une paire de candidats distincts.','Seleccione un fenotipo y al menos un par de candidatos distintos.','Aukeratu fenotipo bat eta hautagai desbardinen bikote bat gutxienez.','Selecciona un fenotip i almenys una parella de candidats diferents.'],
 pairInvalid:['请选择矩阵中的两个不同候选；同一配对只需添加一次。','請選擇矩陣中的兩個不同候選；相同配對僅需新增一次。','Select two different matrix columns; add each pair only once.','Sélectionnez deux colonnes distinctes ; ajoutez chaque paire une seule fois.','Seleccione dos columnas distintas; añada cada par una sola vez.','Aukeratu matrizeko bi zutabe desbardin; gehitu bikote bakotxa behin bakarrik.','Selecciona dues columnes diferents; afegeix cada parella una sola vegada.'],
 matricesChanged:['矩阵已更换，请重新选择表型与配对。','矩陣已更換，請重新選擇表現型與配對。','The matrices changed. Select the phenotype and pairs again.','Les matrices ont changé. Sélectionnez à nouveau le phénotype et les paires.','Las matrices han cambiado. Seleccione de nuevo el fenotipo y los pares.','Matrizeak aldatu dira. Aukeratu barriro fenotipoa eta bikoteak.','Les matrius han canviat. Torna a seleccionar el fenotip i les parelles.'],
 carriers:['携带状态','攜帶狀態','Carrier states','États de présence','Estados de presencia','Presentzia-egoerak','Estats de presència'],
 stateLegend:['按 A/B 顺序；1 表示携带，0 表示不携带。','依 A/B 順序；1 表示攜帶，0 表示未攜帶。','Order: A/B; 1 indicates presence, 0 absence.','Ordre : A/B ; 1 indique la présence, 0 l’absence.','Orden: A/B; 1 indica presencia, 0 ausencia.','Ordena: A/B; 1 presentzia da, 0 absentzia.','Ordre: A/B; 1 indica presència, 0 absència.'],
 allGenotyped:['基因型完整','基因型完整','Complete genotypes','Génotypes complets','Genotipos completos','Genotipo osoak','Genotips complets'],
 traitObserved:['已测表型','已測表現型','Phenotype observed','Phénotype observé','Fenotipo observado','Behatutako fenotipoa','Fenotip observat'],
 modelObserved:['纳入设计','納入設計','Included in design','Inclus dans le plan','Incluidos en el diseño','Diseinuan sartutakoak','Inclosos en el disseny'],
 residualRank:['可辨识维度','可辨識維度','Identifiable dimensions','Dimensions identifiables','Dimensiones identificables','Dimentsino identifikagarriak','Dimensions identificables'],
 separated:['两列可分别估计','兩欄可分別估計','Both columns estimable','Deux colonnes estimables','Ambas columnas estimables','Bi zutabeak estimagarriak','Ambdues columnes estimables'],
 oneDirection:['仅一个独立方向','僅一個獨立方向','One independent direction','Une direction indépendante','Una dirección independiente','Norabide independente bakarra','Una direcció independent'],
 noDirection:['无剩余独立方向','無剩餘獨立方向','No independent direction','Aucune direction indépendante','Ninguna dirección independiente','Norabide independenterik ez','Cap direcció independent'],
 conditionalInfo:['条件信息量','條件資訊量','Conditional information','Information conditionnelle','Información condicional','Informazino baldintzatua','Informació condicional'],
 missingMaterials:['可补测材料','可補測材料','Materials awaiting measurement','Matériels à mesurer','Materiales pendientes de medir','Neurtu bako materialak','Materials pendents de mesurar'],
 aliasBreakers:['可解除当前别名','可解除目前別名','Resolves current alias','Lève l’alias actuel','Resuelve el alias actual','Uneko aliasa kentzen dau','Resol l’àlies actual'],
 noAliasBreak:['不解除当前别名','不解除目前別名','Does not resolve current alias','Ne lève pas l’alias actuel','No resuelve el alias actual','Ez dau uneko aliasa kentzen','No resol l’àlies actual'],
 dimensionAdded:['增加一个区分维度','增加一個區分維度','Adds one dimension','Ajoute une dimension','Añade una dimensión','Dimentsino bat gehitzen dau','Afegeix una dimensió'],
 rankMaintained:['保持当前维度','維持目前維度','Maintains current dimensions','Conserve les dimensions actuelles','Mantiene las dimensiones actuales','Uneko dimentsinoak mantentzen dauz','Manté les dimensions actuals'],
 noMissingMaterials:['没有设计信息完整且表型缺测的材料。','沒有設計資訊完整且表現型缺測的材料。','No material has complete design information and a missing phenotype.','Aucun matériel ne possède un plan complet avec un phénotype manquant.','Ningún material tiene información de diseño completa y fenotipo faltante.','Ez dago diseinu osoa eta fenotipo falta daukan materialik.','Cap material té informació de disseny completa i el fenotip mancant.'],
 material:['材料','材料','Material','Matériel','Material','Materiala','Material'],
 measurement:['补测后','補測後','After measurement','Après mesure','Tras medir','Neurtu ondoren','Després de mesurar'],
 details:['查看详情','檢視詳情','View details','Voir les détails','Ver detalles','Ikusi xehetasunak','Mostra els detalls'],
 showAll:['显示全部材料','顯示全部材料','Show all materials','Afficher tous les matériels','Mostrar todos los materiales','Erakutsi material guztiak','Mostra tots els materials'],
 showLess:['收起材料','收起材料','Show fewer materials','Réduire la liste','Reducir lista','Laburtu zerrendea','Redueix la llista'],
 allTables:['完整结果表','完整結果表','Complete result tables','Tableaux complets','Tablas completas','Emaitza-taula osoak','Taules completes'],
 designScope:['结果描述样本设计的区分能力；补测情景只增加该材料的设计行，不预测其表型或检验功效。','結果描述樣本設計的區分能力；補測情境僅增加該材料的設計列，不預測其表現型或檢定力。','These results describe design estimability. A measurement scenario adds the material’s design row without predicting its phenotype or statistical power.','Ces résultats décrivent l’estimabilité du plan. Un scénario ajoute la ligne du matériel sans prédire son phénotype ni la puissance statistique.','Los resultados describen la estimabilidad del diseño. Cada escenario añade la fila del material sin predecir su fenotipo ni la potencia estadística.','Emaitzek diseinuaren estimagarritasuna erakusten dabe. Eszenarioak materialaren errenkadea gehitzen dau, fenotipoa edo ahalmen estatistikoa iragarri barik.','Els resultats descriuen l’estimabilitat del disseny. Cada escenari afegeix la fila del material sense predir-ne el fenotip ni la potència estadística.'],
 inputLoading:['正在读取输入','正在讀取輸入','Reading input','Lecture des entrées','Leyendo entrada','Sarrerea irakurten','Llegint les entrades'],
 runFailed:['计算未完成','計算未完成','Calculation failed','Échec du calcul','Error de cálculo','Kalkuluak huts egin dau','El càlcul ha fallat'],
 wrongMethod:['结果与所选方法不符','結果與所選方法不符','The result does not match the selected method','Le résultat ne correspond pas à la méthode choisie','El resultado no corresponde al método elegido','Emaitza ez dator bat aukeratutako metodoagaz','El resultat no correspon al mètode seleccionat'],
 fileLimit:['输入 JSON 不能超过 20 MB','輸入 JSON 不得超過 20 MB','Input JSON must be at most 20 MB','Le JSON doit faire au plus 20 Mo','El JSON no puede superar 20 MB','JSON sarrereak gehienez 20 MB izan behar dauz','El JSON no pot superar els 20 MB']
});
Object.assign(L,{
 causalTitle:['贝叶斯因果标准化','貝葉斯因果標準化','Bayesian causal standardization','Standardisation causale bayésienne','Estandarización causal bayesiana','Estandarizazino kausal bayestarra','Estandardització causal bayesiana'],
 exposure:['二元暴露','二元暴露','Binary exposure','Exposition binaire','Exposición binaria','Esposizino bitarra','Exposició binària'],
 causalOutcome:['连续结局','連續結局','Continuous outcome','Résultat continu','Resultado continuo','Emaitza jarraitua','Resultat continu'],
 preexposure:['预暴露协变量','預暴露共變量','Pre-exposure covariates','Covariables préexposition','Covariables previas a la exposición','Esposizinoaren aurretiko kobariableak','Covariables prèvies a l’exposició'],
 causalSource:['选择已对齐原始列或导入样本级 JSON。每行对应一名独立个体；模型使用所选预暴露协变量，不沿用关联分析的亲缘协方差。','選取已對齊原始欄位或匯入樣本層級 JSON。每列對應一名獨立個體；模型使用所選預暴露共變量，不沿用關聯分析的親緣共變異。','Select aligned original columns or import sample-level JSON. Use one independent subject per row. Adjustment uses the selected pre-exposure covariates without transferring the association model’s kinship covariance.','Choisissez les colonnes originales ou importez un JSON individuel. Utilisez un sujet indépendant par ligne. L’ajustement emploie les covariables préexposition sélectionnées sans reprendre la covariance d’apparentement du modèle d’association.','Seleccione columnas originales o importe JSON por muestra. Use un individuo independiente por fila. El ajuste emplea las covariables previas seleccionadas sin trasladar la covarianza de parentesco del modelo de asociación.','Aukeratu jatorrizko zutabeak edo inportau lagin-mailako JSONa. Erabili subjektu independente bat errenkada bakotxean. Doikuntzak hautatutako aurretiko kobariableak erabiltzen dauz, asoziazio-ereduaren ahaidetasun-kobariantza ekarri barik.','Tria columnes originals o importa JSON per mostra. Utilitza un individu independent per fila. L’ajust empra les covariables prèvies seleccionades sense transferir la covariància de parentiu del model d’associació.'],
 causalUnit:['结局单位','結局單位','Outcome unit','Unité du résultat','Unidad del resultado','Emaitzaren unitatea','Unitat del resultat'],
 causalDirection:['有利方向','有利方向','Favourable direction','Direction favorable','Dirección favorable','Aldeko norabidea','Direcció favorable'],
 higher:['增大','增大','Higher','Plus élevé','Mayor','Handiagoa','Més alt'],lower:['降低','降低','Lower','Plus faible','Menor','Txikiagoa','Més baix'],
 causalEstimand:['目标效应','目標效應','Target effect','Effet cible','Efecto objetivo','Helburuko efektua','Efecte objectiu'],
 ate:['ATE · 分析群体','ATE · 分析人群','ATE · analysis population','ATE · population analysée','ATE · población analizada','ATE · aztertutako populazinoa','ATE · població analitzada'],
 att:['ATT · 暴露群体','ATT · 暴露人群','ATT · exposed population','ATT · population exposée','ATT · población expuesta','ATT · esposizinoa daukan populazinoa','ATT · població exposada'],
 causalMass:['可信区间概率','可信區間機率','Credible interval probability','Probabilité de l’intervalle de crédibilité','Probabilidad del intervalo de credibilidad','Sinesgarritasun-tartearen probabilitatea','Probabilitat de l’interval de credibilitat'],
 causalDelta:['效应阈值 δ','效應閾值 δ','Effect threshold δ','Seuil d’effet δ','Umbral del efecto δ','Efektuaren δ atalasea','Llindar de l’efecte δ'],
 causalDesign:['研究设计','研究設計','Study design','Plan d’étude','Diseño del estudio','Ikerketaren diseinua','Disseny de l’estudi'],
 randomized:['随机分配暴露','隨機分配暴露','Randomized exposure','Exposition randomisée','Exposición aleatorizada','Ausazko esposizinoa','Exposició aleatoritzada'],
 observational:['观察性研究','觀察性研究','Observational study','Étude observationnelle','Estudio observacional','Behaketa-ikerketa','Estudi observacional'],
 exposureDefinition:['暴露干预的定义','暴露介入的定義','Exposure intervention definition','Définition de l’intervention','Definición de la intervención','Interbentzinoaren definizinoa','Definició de la intervenció'],
 adjustmentRationale:['调整集与因果依据','調整集與因果依據','Adjustment set and causal rationale','Ajustement et justification causale','Ajuste y justificación causal','Doikuntza eta justifikazino kausala','Ajust i justificació causal'],
 populationLabel:['目标群体','目標人群','Target population','Population cible','Población objetivo','Helburuko populazinoa','Població objectiu'],
 interactions:['暴露与协变量交互','暴露與共變量交互','Exposure–covariate interactions','Interactions exposition–covariables','Interacciones exposición–covariables','Esposizino-kobariable alkarrekintzak','Interaccions exposició–covariables'],
 credibleInterval:['可信区间','可信區間','Credible interval','Intervalle de crédibilité','Intervalo creíble','Sinesgarritasun-tartea','Interval creïble'],
 benefit:['有利效应概率','有利效應機率','Favourable-effect probability','Probabilité d’effet favorable','Probabilidad de efecto favorable','Aldeko efektuaren probabilitatea','Probabilitat d’efecte favorable'],
 equivalent:['阈值内效应概率','閾值內效應機率','Within-threshold probability','Probabilité dans le seuil','Probabilidad dentro del umbral','Atalase barruko probabilitatea','Probabilitat dins del llindar'],
 harm:['不利效应概率','不利效應機率','Adverse-effect probability','Probabilité d’effet défavorable','Probabilidad de efecto adverso','Aurkako efektuaren probabilitatea','Probabilitat d’efecte advers'],
 causalScope:['因果解释依据暴露定义、研究设计、预暴露调整集及暴露组的协变量重叠。','因果解釋依據暴露定義、研究設計、預暴露調整集及暴露組的共變量重疊。','Causal interpretation uses the intervention definition, study design, pre-exposure adjustment and covariate overlap between exposure groups.','L’interprétation causale repose sur l’intervention, le plan, l’ajustement préexposition et le recouvrement des covariables entre groupes d’exposition.','La interpretación causal se basa en intervención, diseño, ajuste previo y solapamiento de covariables entre grupos de exposición.','Interpretazino kausalak interbentzinoa, diseinua, aurretiko doikuntza eta esposizino-taldeen arteko kobariableen gainjartzea erabiltzen dauz.','La interpretació causal es basa en intervenció, disseny, ajust previ i solapament de covariables entre grups d’exposició.'],
 causalRaw:['样本级原始数据','樣本層級原始資料','Raw sample-level data','Données individuelles originales','Datos originales por muestra','Lagin-mailako jatorrizko datuak','Dades originals per mostra'],
 noCovariates:['未选择协变量','未選取共變量','No covariates selected','Aucune covariable sélectionnée','Sin covariables seleccionadas','Kobariablerik aukeratu barik','Cap covariable seleccionada']
});
Object.assign(L,{
 mrSource:['两组 GWAS/QTL 汇总统计','兩組 GWAS/QTL 摘要統計','Two GWAS/QTL summary datasets','Deux jeux de statistiques GWAS/QTL','Dos conjuntos de estadísticas GWAS/QTL','Bi GWAS/QTL laburpen multzo','Dos conjunts d’estadístiques GWAS/QTL'],
 mrIntro:['按同一套变异 ID 对齐暴露和结局。为每项研究填写参考组装、群体、效应单位及样本重叠情况，并说明如何做的 LD 剪枝。','依同一套變異 ID 對齊暴露與結局。為每項研究填寫參考組裝、族群、效應單位及樣本重疊情況，並說明 LD 剪枝方法。','Align exposure and outcome on shared variant IDs. Record assembly, population, effect units, whether samples overlap and how LD pruning was performed.','Alignez exposition et résultat par identifiant de variant. Indiquez assemblage, population, unités d’effet, chevauchement des échantillons et méthode d’élagage LD.','Alinee exposición y desenlace por identificador de variante. Indique ensamblaje, población, unidades del efecto, solapamiento de muestras y método de poda por LD.','Lerrokatu esposizinoa eta emaitza aldaeren IDen bidez. Adierazo mihiztadura, populazinoa, efektu-unitateak, laginen gainjartzea eta LD inausketa.','Alineeu exposició i desenllaç per identificador de variant. Indiqueu assemblatge, població, unitats de l’efecte, solapament de mostres i poda per LD.'],
 mrImportHeading:['导入暴露和结局数据','匯入暴露與結局資料','Import exposure and outcome data','Importer les données d’exposition et de résultat','Importar datos de exposición y desenlace','Inportau esposizinoaren eta emaitzaren datuak','Importa les dades d’exposició i desenllaç'],
 mrImportHelp:['下载 JSON 模板，将两项研究的效应、标准误、效应等位基因及另一等位基因填入相应列。模板还区分估计参数与拟合时所用的 LD 剪枝变异集合。','下載 JSON 範本，填入兩項研究的效應、標準誤、效應等位基因及另一等位基因。範本另區分估計參數及配適所用的 LD 剪枝變異集合。','Use the JSON template for both sets of effects, standard errors, effect alleles and other alleles. It has separate fields for the LD-pruned variants used in parameter estimation and model fitting.','Le modèle JSON contient les effets, erreurs-types et deux allèles pour chaque étude. Il sépare les ensembles élagués utilisés pour estimer les paramètres et ajuster le modèle.','Use la plantilla JSON para los efectos, errores estándar y dos alelos de ambos estudios. Distinga los conjuntos depurados para estimar parámetros y ajustar el modelo.','Erabili JSON txantiloia ikerketa bien efektu, errore estandar eta aleloetarako. Bereizi parametroetarako eta eredua doitzeko LD bidez iragazitako multzoak.','Feu servir la plantilla JSON per als efectes, errors estàndard i dos al·lels dels dos estudis. Separeu els conjunts depurats per estimar paràmetres i ajustar el model.'],
 mrNative:['使用本地 R / CAUSE 环境计算。','使用本機 R / CAUSE 環境計算。','Runs in the local R / CAUSE environment.','Calcul dans l’environnement local R / CAUSE.','Se ejecuta en el entorno local R / CAUSE.','Tokiko R / CAUSE ingurunean kalkuletan da.','S’executa en l’entorn local R / CAUSE.'],
 mrThreshold:['暴露关联筛选 P 阈值','暴露關聯篩選 P 閾值','Exposure-association P threshold','Seuil P d’association à l’exposition','Umbral P de asociación a exposición','Esposizino-alkarketaren P atalasea','Llindar P d’associació a exposició'],
 mrPriorAlpha:['共享比例先验 α','共享比例先驗 α','Shared-fraction prior α','A priori de fraction partagée α','Prior de fracción compartida α','Zatiki partekatuaren α priorra','Prior de fracció compartida α'],
 mrPriorBeta:['共享比例先验 β','共享比例先驗 β','Shared-fraction prior β','A priori de fraction partagée β','Prior de fracción compartida β','Zatiki partekatuaren β priorra','Prior de fracció compartida β'],
 mrSeed:['随机种子','隨機種子','Random seed','Graine aléatoire','Semilla aleatoria','Ausazko hazia','Llavor aleatòria'],
 mrTimeout:['最长运行时间（秒）','最長執行時間（秒）','Time limit (seconds)','Durée maximale (secondes)','Tiempo máximo (segundos)','Gehieneko denporea (segundoak)','Temps màxim (segons)'],
 mrModelComparison:['因果与共享多效性模型比较','因果與共享多效性模型比較','Causal versus shared-pleiotropy comparison','Comparaison causalité et pléiotropie partagée','Comparación causal frente a pleiotropía compartida','Kausalitatearen eta pleiotropia partekatuaren konparazinoa','Comparació causal i pleiotropia compartida']
});
Object.assign(L,{
 checkingRuntime:['检查本地计算环境','檢查本機計算環境','Checking the local environment','Vérification de l’environnement local','Comprobando el entorno local','Tokiko ingurunea egiaztatzen','Comprovant l’entorn local'],
 nativeReady:['CAUSE 环境就绪','CAUSE 環境就緒','CAUSE environment ready','Environnement CAUSE prêt','Entorno CAUSE listo','CAUSE ingurunea prest','Entorn CAUSE preparat'],
 nativeMissing:['请在电脑上安装 CAUSE 计算环境后重试。','請在電腦安裝 CAUSE 計算環境後重試。','Install the CAUSE environment on this computer, then check again.','Installez l’environnement CAUSE sur cet ordinateur, puis vérifiez à nouveau.','Instale el entorno CAUSE en este equipo y compruebe de nuevo.','Instalau CAUSE ingurunea ordenagailu honetan eta egiaztatu barriro.','Instal·la l’entorn CAUSE en aquest ordinador i torna a comprovar.'],
 nativeRetry:['重新检查','重新檢查','Check again','Vérifier à nouveau','Comprobar de nuevo','Egiaztatu barriro','Torna a comprovar'],
 conditionalContrast:['标准化条件效应','標準化條件效應','Standardized conditional contrast','Contraste conditionnel standardisé','Contraste condicional estandarizado','Kontraste baldintzatu estandarizatua','Contrast condicional estandarditzat'],
 extrapolatedContrast:['含外推的标准化效应','含外推的標準化效應','Standardized contrast with extrapolation','Contraste standardisé avec extrapolation','Contraste estandarizado con extrapolación','Estrappolazinodun kontraste estandarizatua','Contrast estandarditzat amb extrapolació'],
 declaredTotalEffect:['指定识别条件下的总效应','指定識別條件下的總效應','Total effect under the declared identification assumptions','Effet total sous les hypothèses d’identification déclarées','Efecto total bajo los supuestos de identificación declarados','Adierazotako identifikazino-baldintzen menpeko efektu osoa','Efecte total sota els supòsits d’identificació declarats'],
 analysisSamples:['纳入样本','納入樣本','Analysis samples','Échantillons analysés','Muestras analizadas','Aztertutako laginak','Mostres analitzades'],
 excludedSamples:['缺失排除','遺漏排除','Excluded for missing data','Exclus pour données manquantes','Excluidas por datos faltantes','Datu faltagaitik baztertuak','Excloses per dades mancants']
});
Object.assign(L,{"browseTopics":["按主题浏览","依主題瀏覽","Browse by topic","Parcourir par thème","Explorar por tema","Arakatu gaika","Explora per tema"],"catalogueFile":["下载方法目录","下載方法目錄","Download method catalogue","Télécharger le catalogue","Descargar catálogo","Deskargau metodoen katalogoa","Descarrega el catàleg"],"associationGroup":["关联与观测模型","關聯與觀測模型","Association and observations","Associations et observations","Asociación y observaciones","Elkarketa eta behaketak","Associació i observacions"],"environmentGroup":["表型与环境结构","表現型與環境結構","Phenotypes and environments","Phénotypes et environnements","Fenotipos y ambientes","Fenotipoak eta inguruneak","Fenotips i ambients"],"effectGroup":["后验效应","後驗效應","Posterior effects","Effets a posteriori","Efectos posteriores","A posteriori efektuak","Efectes posteriors"],"causalGroup":["因果、网络与演化","因果、網絡與演化","Causality, networks and evolution","Causalité, réseaux et évolution","Causalidad, redes y evolución","Kausalitatea, sareak eta eboluzinoa","Causalitat, xarxes i evolució"],"validationGroup":["验证与候选比较","驗證與候選比較","Validation and candidate comparison","Validation et comparaison","Validación y comparación","Balidazinoa eta hautagaien konparazinoa","Validació i comparació"],"geneGroup":["集合与基因注释","集合與基因註解","Sets and gene annotation","Groupes et annotation génique","Conjuntos y anotación génica","Multzoak eta geneen anotazinoa","Conjunts i anotació gènica"],"archiveGroup":["研究档案","研究檔案","Research archive","Archives de recherche","Archivo de investigación","Ikerketa-artxiboa","Arxiu de recerca"],"otherGroup":["其他方法","其他方法","Other methods","Autres méthodes","Otros métodos","Beste metodoak","Altres mètodes"]});
const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
Object.assign(L,{
 retryCatalog:['重新加载方法目录','重新載入方法目錄','Retry method catalogue','Recharger le catalogue','Recargar el catálogo','Kargau metodoen katalogoa barriro','Torna a carregar el catàleg'],
 loadingCatalog:['正在加载方法目录…','正在載入方法目錄…','Loading methods…','Chargement des méthodes…','Cargando métodos…','Metodoak kargatzen…','S’estan carregant els mètodes…'],
 catalogUnavailable:['方法目录暂时无法加载。','方法目錄暫時無法載入。','The method catalogue could not be loaded.','Le catalogue des méthodes n’a pas pu être chargé.','No se pudo cargar el catálogo de métodos.','Ezin izan da metodoen katalogoa kargau.','No s’ha pogut carregar el catàleg de mètodes.'],
 retryHistory:['重新加载历史记录','重新載入歷史記錄','Retry saved analyses','Recharger les analyses enregistrées','Recargar los análisis guardados','Kargau gordetako analisiak barriro','Torna a carregar les anàlisis desades'],
 historyUnavailable:['历史记录暂时无法加载，其他输入方式仍可使用。','歷史記錄暫時無法載入，其他輸入方式仍可使用。','Saved analyses could not be loaded; other input sources remain available.','Les analyses enregistrées n’ont pas pu être chargées ; les autres sources restent disponibles.','No se pudieron cargar los análisis guardados; las demás fuentes siguen disponibles.','Ezin izan dira gordetako analisiak kargau; beste sarrera-iturriak erabilgarri dagoz.','No s’han pogut carregar les anàlisis desades; les altres fonts continuen disponibles.'],
 historyLoading:['正在加载历史记录…','正在載入歷史記錄…','Loading saved analyses…','Chargement des analyses enregistrées…','Cargando análisis guardados…','Gordetako analisiak kargatzen…','S’estan carregant les anàlisis desades…']
});
Object.assign(L,{"clearFilters": ["清除筛选", "清除篩選", "Clear filters", "Effacer les filtres", "Borrar filtros", "Garbitu iragazkiak", "Neteja els filtres"], "methodCount": ["项方法", "項方法", "methods", "méthodes", "métodos", "metodo", "mètodes"], "emptySearchHelp": ["调整关键词或清除筛选，查看全部方法。", "調整關鍵詞或清除篩選，查看全部方法。", "Edit the query or clear filters to see all methods.", "Modifiez la recherche ou effacez les filtres pour voir toutes les méthodes.", "Cambie la búsqueda o borre los filtros para ver todos los métodos.", "Aldatu bilaketa edo garbitu iragazkiak metodo guztiak ikusteko.", "Canvia la cerca o neteja els filtres per veure tots els mètodes."]});
Object.assign(L,{"savedInputGuidance": ["选择当前结果、已保存的分析，或按模板导入数据。", "選擇目前結果、已儲存的分析，或依範本匯入資料。", "Choose the current result, a saved analysis, or import data with the input template.", "Choisissez le résultat actuel, une analyse enregistrée ou importez les données avec le modèle.", "Elija el resultado actual, un análisis guardado o importe datos con la plantilla.", "Aukeratu uneko emaitza, gordetako analisia edo inportatu datuak txantiloiarekin.", "Tria el resultat actual, una anàlisi desada o importa dades amb la plantilla."], "inputSpecification": ["输入字段规范", "輸入欄位規範", "Input field specification", "Spécification des champs", "Especificación de campos", "Sarrerako eremuen zehaztapena", "Especificació dels camps"]});
Object.assign(L,{
 "localWorkflows": [
  "下载分析流程与导入请求",
  "下載分析流程與匯入請求",
  "Download workflows and import requests",
  "Télécharger les procédures et importer des requêtes",
  "Descargar flujos e importar solicitudes",
  "Deskargatu lan-fluxuak eta inportatu eskaerak",
  "Descarrega fluxos i importa sol·licituds"
 ],
 "localWorkflowHelp": [
  "下载所需流程的脚本和输入说明。将生成的分析请求（JSON）载入下方，核对输入后即可运行。",
  "下載所需流程的腳本與輸入說明。於下方載入產生的分析請求（JSON），核對輸入後即可執行。",
  "Download a workflow with its scripts and input guide. Open a generated analysis request (JSON) below, check the inputs and run it.",
  "Téléchargez les scripts et leur guide. Ouvrez ensuite une requête JSON ci-dessous, vérifiez les données et lancez le calcul.",
  "Descargue los scripts y su guía. Abra una solicitud JSON, compruebe los datos y ejecute el análisis.",
  "Deskargatu scriptak eta gida. Ireki sortutako JSON eskaera, egiaztatu sarrerak eta exekutatu.",
  "Descarrega els scripts i la guia. Obre una sol·licitud JSON, comprova les dades i executa l’anàlisi."
 ],
 "localHistory": [
  "历年材料基准与小区株高预测",
  "歷年材料基準與小區株高預測",
  "Historical material baselines and plot-based height forecasts",
  "Références historiques et prédiction de hauteur par parcelle",
  "Referencias históricas y predicción de altura por parcela",
  "Materialen erreferentzia historikoak eta lurzatiko altuera-iragarpena",
  "Referències històriques i predicció d’alçada per parcel·la"
 ],
 "leafDownload": ["叶片叶绿素校准与预测","葉片葉綠素校準與預測","Leaf chlorophyll calibration and prediction","Étalonnage de la chlorophylle foliaire","Calibración de clorofila foliar","Hostoetako klorofilaren kalibrazioa","Calibratge de clorofil·la foliar"],
 "phenotypeWorkflows": ["多性状、人工定级与生理预测", "多性狀、人工定級與生理預測", "Trait, rating and physiology workflows", "Caractères, notes et physiologie", "Rasgos, calificaciones y fisiología", "Ezaugarriak, balorazioak eta fisiologia", "Caràcters, qualificacions i fisiologia"],
 "regionalWorkflow": ["区域多信号精细定位（分块输入）", "區域多信號精細定位（分塊輸入）", "Multi-signal fine-mapping from sample blocks", "Cartographie fine régionale par blocs", "Mapeo fino regional por bloques", "Eskualdeko doitasun-mapeaketa blokeka", "Mapatge fi regional per blocs"],
 "localOls": [
  "历史多位点回归",
  "歷史多基因座迴歸",
  "Historical multi-marker regression",
  "Régression multi-marqueurs historique",
  "Regresión histórica con varios marcadores",
  "Markatzaile anitzeko erregresio historikoa",
  "Regressió històrica amb múltiples marcadors"
 ],
 "localDosage": [
  "跨平台剂量重建",
  "跨平台劑量重建",
  "Cross-platform dosage reconstruction",
  "Reconstruction des dosages entre plateformes",
  "Reconstrucción de dosis entre plataformas",
  "Plataformen arteko dosien berreraikuntza",
  "Reconstrucció de dosi entre plataformes"
 ],
 "localStrength": [
  "表达工具强度验证",
  "表現量工具強度驗證",
  "Expression instrument strength",
  "Force de l’instrument pour l’expression",
  "Fuerza del instrumento para la expresión",
  "Adierazpenerako tresnaren indarra",
  "Força de l’instrument per a l’expressió"
 ],
 "localImport": [
  "载入分析请求（JSON）",
  "載入分析請求（JSON）",
  "Open analysis request (JSON)",
  "Ouvrir une requête d’analyse (JSON)",
  "Abrir solicitud de análisis (JSON)",
  "Ireki analisi-eskaera (JSON)",
  "Obre una sol·licitud d’anàlisi (JSON)"
 ],
 "localImportInvalid": [
  "请选择流程导出的分析请求文件，文件应包含 method_id、payload 和有效的 config。",
  "請選擇流程匯出的分析請求檔案，檔案應包含 method_id、payload 與有效的 config。",
  "Choose a generated analysis request with a method_id, a payload and a valid config.",
  "Choisissez une requête contenant method_id, payload et une configuration valide.",
  "Elija una solicitud con method_id, payload y una configuración válida.",
  "Aukeratu method_id, payload eta konfigurazio baliozkoa dituen eskaera.",
  "Tria una sol·licitud amb method_id, payload i una configuració vàlida."
 ],
 "localBusy": [
  "该方法正在处理另一个输入，请在完成后载入。",
  "該方法正在處理另一份輸入，請於完成後載入。",
  "This method is busy. Open the request when it finishes.",
  "Cette méthode est occupée. Ouvrez la requête après son exécution.",
  "El método está ocupado. Abra la solicitud cuando termine.",
  "Metodoa lanean ari da. Ireki eskaera amaitzean.",
  "El mètode està ocupat. Obre la sol·licitud quan acabi."
 ]
});
const state={causeRuntime:null,causeRuntimeLoading:false,mobileCatalogOpen:false,topicBrowseOpen:false,catalog:null,loading:false,catalogAttempted:false,catalogError:'',method:'response_similarity',query:'',filter:'all',requests:{},results:{},runs:[],runsLoading:false,runsAttempted:false,runsError:'',busy:false,error:'',table:'',page:0,tab:'inputs',selectionEpoch:0,inputSequence:{},inputLoading:{},revisions:{},jobs:{},pairDraft:{dataset_id:null,trait:'',a:'',b:''},pairResultIndex:0,allMaterials:false};
let catalogueViewKey='';
const routes={explore:'exploration',phenotype_graph:'phenotype-graph',environment:'environment-structure',research:'research-extensions',historical_methods:'method-library'};
const zh=()=>['zh-Hans','zh-Hant'].includes(window.OryviaI18n?.locale),localized=m=>m.id==='phase_order'?{...(m.i18n?.[window.OryviaI18n?.locale]||{}),title:sl('phaseTitle'),question:sl('phaseQuestion'),inputs:[sl('phaseOrderHelp'),sl('phaseCouplingHelp')]}:m.i18n?.[window.OryviaI18n?.locale]||{},title=m=>localized(m).title||(m.id==='pair_identifiability'?t('pairTitle'):zh()?m.title_zh:m.title_en);
const active=()=>state.catalog?.methods.find(m=>m.id===state.method),category=m=>m.callable?'executable':m.status==='existing_workflow'?'workflow':'archive';
const savedResultMethods=new Set(['posterior_value','list_risk','posterior_check','response_geometry','sign_state_agreement','response_similarity','ranking_sensitivity']);
const request=()=>state.requests[state.method],result=()=>state.results[state.method];
const fmt=v=>v==null?'—':typeof v==='number'?OryviaNumbers.format(v,{digits:6}):typeof v==='object'?JSON.stringify(v):String(v??'—');
function invalidateResult(method){state.revisions[method]=(state.revisions[method]||0)+1;delete state.results[method];if(state.method===method){state.table='';state.page=0;state.pairResultIndex=0;state.allMaterials=false}}
function replaceRequest(method,value,preserveForm=false){const issue=window.OryviaAnalysisWorkspace?.validateMethodRequest(value);if(issue){state.error=issue;return false}if(!preserveForm){delete signalDraft[method];window.OryviaRobustMethods?.reset(method)}state.inputSequence[method]=(state.inputSequence[method]||0)+1;state.inputLoading[method]=false;invalidateResult(method);state.requests[method]=value;if(state.method===method)state.error='';return true}
// Cross-page inputs enter through the same revision and file-read ownership gate.
function replaceExternalRequest(value){
 if(!value||!(value.method_id==='functional_evidence'||window.OryviaStudyUI?.handles(value.method_id)||window.OryviaBayesianUI?.handles(value.method_id)||window.OryviaSignalUI?.handles(value.method_id))||!value.payload||typeof value.payload!=='object'||Array.isArray(value.payload))throw Error(t('wrongMethod'));
 const method=value.method_id;
 if(state.jobs[method]||state.inputLoading[method])return false;
 const snapshot=structuredClone(value);
 if(!replaceRequest(method,snapshot))return false;state.query='';state.filter='all';switchMethod(method);
 if(typeof goto==='function')goto('method-library');render();return true;
}
function beginInput(method,preserveResult=false){const token={method,epoch:state.selectionEpoch,sequence:(state.inputSequence[method]||0)+1};state.inputSequence[method]=token.sequence;state.inputLoading[method]=true;if(!preserveResult)invalidateResult(method);if(state.method===method)state.error='';render();return token}
const ownsInput=token=>state.method===token.method&&state.selectionEpoch===token.epoch&&state.inputSequence[token.method]===token.sequence;
function finishInput(token){if(state.inputSequence[token.method]===token.sequence)state.inputLoading[token.method]=false;render()}
function switchMethod(method){const previous=state.method;state.inputSequence[previous]=(state.inputSequence[previous]||0)+1;state.inputLoading[previous]=false;state.selectionEpoch++;state.method=method;window.OryviaResearchPaths?.selectForMethod(method);state.mobileCatalogOpen=false;state.topicBrowseOpen=false;state.error='';state.table='';state.page=0;state.tab='inputs';state.pairResultIndex=0;state.allMaterials=false;render()}
async function loadCatalog(force=false){
 if(state.loading||state.catalog&&!force||state.catalogAttempted&&!force)return;
 state.catalogAttempted=true;state.loading=true;state.catalogError='';render();
 try{const value=await api('/api/method-library-catalog');
  if(!Array.isArray(value?.methods)||!value.methods.every(m=>m&&typeof m.id==='string'&&/^[a-z][a-z0-9_]{1,80}$/.test(m.id))||new Set(value.methods.map(m=>m.id)).size!==value.methods.length)throw Error(t('catalogUnavailable'));
  state.catalog=value;
 }catch(error){state.catalogError=error?.message||t('catalogUnavailable')}
 finally{state.loading=false;render()}
}
async function loadRuns(force=false){
 if(state.runsLoading||state.runsAttempted&&!force)return;
 state.runsAttempted=true;state.runsLoading=true;state.runsError='';render();
 try{const value=await api('/api/runs');if(!Array.isArray(value?.runs))throw Error(t('historyUnavailable'));
  state.runs=value.runs.filter(r=>r&&typeof r.id==='string'&&r.status==='complete');
 }catch(error){state.runsError=error?.message||t('historyUnavailable')}
 finally{state.runsLoading=false;render()}
}
function savedContext(){
 const c=state.entryContext;
 if(c?.workflow_id){
  const m=active(),r=window.OryviaWorkflow?.state.result;
  if(!m?.continuation?.workflow_posterior_supported)return {issue:'savedWorkflowUnavailable'};
  if(r?.id!==c.workflow_id||!Array.isArray(r.posterior?.rows)||!r.posterior.rows.some(row=>row?.components))return {issue:'savedWorkflowNoPosterior'};
  return {workflow_id:c.workflow_id};
 }
 if(c?.parent_run_id)return {run_id:c.parent_run_id};
 return {};
}
function savedSourceMarkup(){
 const {issue}=savedContext();
 return (issue?'<p class="ml-source-state" role="status">'+e(t(issue))+'</p>':'')+'<div class="ml-source-bar">'+(issue?'':'<button class="button" data-ml-current>'+e(t('current'))+'</button>')+'<select data-ml-saved aria-label="'+e(t('saved'))+'" '+(state.runsLoading?'disabled':'')+'><option value="">'+t(state.runsLoading?'historyLoading':'saved')+'</option>'+state.runs.map(r=>'<option value="'+e(r.id)+'">'+e(r.name||window.OryviaRunRecord?.t('unnamed')||'')+'</option>').join('')+'</select></div>'+(state.runsError?'<p class="ml-error" role="status">'+e(t('historyUnavailable'))+' <button type="button" class="button small" data-ml-retry-history>'+e(t('retryHistory'))+'</button></p>':'');
}
function alignedInfo(){const d=window.OryviaAnalysisWorkspace?.matrixSource?.()??{id:typeof S!=='undefined'?S.dataset:null,p:typeof S!=='undefined'?S.preview:null},preview=d.p,encoding=preview?.encoding;return {id:d.id,preview,mode:typeof encoding==='object'?encoding?.mode:encoding,haps:preview?.hap_names||[],traits:preview?.trait_names||[]}}
function pairReady(r){if(!r||!Array.isArray(r.payload?.pairs)||!r.payload.pairs.length)return false;if(r.dataset_id){const d=alignedInfo();return r.dataset_id===d.id&&['binary','categorical'].includes(d.mode)&&d.traits.includes(r.payload.trait)}return Array.isArray(r.payload?.genotype)&&Array.isArray(r.payload?.hap_ids)}
function useAligned(){const d=alignedInfo();if(!d.id||!d.preview){goto('data');return}if(!['binary','categorical'].includes(d.mode)){state.error=t('carrierRequired');render();return}state.pairDraft={dataset_id:d.id,trait:'',a:'',b:''};replaceRequest('pair_identifiability',{method_id:'pair_identifiability',dataset_id:d.id,payload:{trait:'',pairs:[]},config:{}});render()}

function causalSettings(r){return {estimand:'ATE',credible_mass:.95,effect_delta:0,direction:'higher',design:'unspecified',...r?.config}}
function causalIssues(r){
 if(!r)return [];
 const c=causalSettings(r),p=r.payload||{},issues=[];
 if(!['ATE','ATT'].includes(c.estimand))issues.push([t('causalEstimand'),'ATE, ATT']);
 if(!['randomized','observational'].includes(c.design))issues.push([t('causalDesign'),[t('randomized'),t('observational')].join(' / ')]);
 if(typeof c.outcome_unit!=='string'||!c.outcome_unit.trim())issues.push([t('causalUnit')]);
 if(typeof c.exposure_definition!=='string'||!c.exposure_definition.trim())issues.push([t('exposureDefinition')]);
 const q=r.dataset_id?(p.covariates||[]).length:(p.covariate_names||p.covariates?.[0]||[]).length;
 if((c.design==='observational'||q>0)&&(typeof c.preexposure_rationale!=='string'||!c.preexposure_rationale.trim()))issues.push([t('adjustmentRationale')]);
 if(!(Number.isFinite(c.credible_mass)&&c.credible_mass>0&&c.credible_mass<1))issues.push([t('causalMass'),t('exclusiveMass')]);
 if(!(Number.isFinite(c.effect_delta)&&c.effect_delta>=0))issues.push([t('causalDelta'),t('nonnegativeDelta')]);
 if(r.dataset_id){
  const d=alignedInfo();
  if(r.dataset_id!==d.id||!['binary','categorical'].includes(d.mode))issues.push([t('carrierRequired')]);
  if(!d.traits.includes(p.trait))issues.push([t('causalOutcome')]);
  if(!d.haps.includes(p.exposure))issues.push([t('exposure')]);
  if(!Array.isArray(p.covariates))issues.push([t('preexposure')]);
 }else{
  const n=Array.isArray(p.outcome)?p.outcome.length:0;
  if(n<1||n>20000||!['sample_ids','exposure'].every(k=>Array.isArray(p[k])&&p[k].length===n))issues.push([t('causalArrays'),'sample_ids, outcome, exposure']);
 }
 return issues;
}
function causalReady(r){return !!r&&!causalIssues(r).length}
function useCausalAligned(){const d=alignedInfo();if(!d.id||!d.preview){goto('data');return}if(!['binary','categorical'].includes(d.mode)){state.error=t('carrierRequired');render();return}replaceRequest('bayesian_gformula',{method_id:'bayesian_gformula',dataset_id:d.id,payload:{trait:'',exposure:'',covariates:[]},config:structuredClone(active()?.config_template||{}),synthetic:false});render()}
function causalInputPanel(){
 const r=request(),d=alignedInfo(),p=r?.payload||{},c=causalSettings(r),aligned=!!r?.dataset_id&&r.dataset_id===d.id;
 let html='<section class="ml-pair-input"><div class="ml-pair-source"><div><h3>'+t('causalRaw')+'</h3><p>'+t('causalSource')+'</p></div><button class="button" data-ml-causal-dataset '+(aligned?'disabled':'')+'>'+t(d.id?'aligned':'importMatrices')+'</button></div>';
 const select=(key,label,choices,value)=>'<label>'+t(label)+'<select data-ml-causal-select="'+key+'"><option value="">'+t('choose')+'</option>'+choices.map(v=>'<option value="'+e(v)+'" '+(value===v?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label>';
 if(aligned){const covs=d.preview.covariate_names||[];html+='<div class="ml-settings">'+select('trait','causalOutcome',d.traits,p.trait)+select('exposure','exposure',d.haps,p.exposure)+'</div><fieldset class="ml-settings"><legend>'+t('preexposure')+'</legend>'+(covs.length?covs.map(v=>'<label class="ml-check"><input type="checkbox" data-ml-causal-cov="'+e(v)+'" '+((p.covariates||[]).includes(v)?'checked':'')+'>'+e(v)+'</label>').join(''):'<p>'+t('noCovariates')+'</p>')+'</fieldset>'}
 else if(r)html+='<p>'+e(p.sample_ids?.length||0)+' '+t('sampleTotal')+' · '+e(p.exposure_name||t('exposure'))+' → '+e(p.outcome_name||t('causalOutcome'))+'</p>';
 if(!r)return html+'</section>';
 const number=(key,label,range)=>'<label>'+e(t(label))+'<input type="text" inputmode="decimal" data-ml-causal-config="'+key+'" data-kind="number" aria-describedby="ml-'+key+'-range" value="'+e(c[key]??'')+'"><small id="ml-'+key+'-range">'+e(t(range))+'</small></label>';
 const text=(key,label)=>'<label>'+t(label)+'<input type="text" data-ml-causal-config="'+key+'" value="'+e(c[key]||'')+'"></label>';
 const choice=(key,label,choices)=>'<label>'+t(label)+'<select data-ml-causal-config="'+key+'">'+choices.map(([v,name])=>'<option value="'+v+'" '+(c[key]===v?'selected':'')+'>'+t(name)+'</option>').join('')+'</select></label>';
 html+='<fieldset class="ml-settings"><legend>'+t('parameters')+'</legend>'+choice('estimand','causalEstimand',[['ATE','ate'],['ATT','att']])+text('outcome_unit','causalUnit')+choice('direction','causalDirection',[['higher','higher'],['lower','lower']])+number('credible_mass','causalMass','exclusiveMass')+number('effect_delta','causalDelta','nonnegativeDelta')+choice('design','causalDesign',[['unspecified','unspecified'],['randomized','randomized'],['observational','observational']])+text('population_label','populationLabel')+'<label class="ml-check"><input type="checkbox" data-ml-causal-config="interactions" '+(c.interactions?'checked':'')+'>'+t('interactions')+'</label></fieldset><div class="ml-settings">'+text('exposure_definition','exposureDefinition')+'<label>'+t('adjustmentRationale')+'<textarea rows="3" data-ml-causal-config="preexposure_rationale">'+e(c.preexposure_rationale||'')+'</textarea></label></div><p class="ml-pair-note">'+t('causalScope')+'</p>';
 return html+'</section>';
}
function causalInfluenceSummary(a){const d=a.diagnostics?.target_influence;if(!d||typeof d!=='object')return '';const v=x=>e(x==null?'—':fmt(x)),unit=e(d.outcome_unit||'');return '<section class="ml-causal-influence"><h4>'+e(t('causalStability'))+'</h4><dl><div><dt>'+e(t('causalHC3'))+'</dt><dd>'+v(d.hc3_sampling_se)+' '+unit+'</dd></div><div><dt>'+e(t('causalDeletionChange'))+'</dt><dd>'+v(d.max_absolute_target_change)+' '+unit+'</dd></div><div><dt>'+e(t('causalUnresolved'))+'</dt><dd>'+v(d.unresolved_n)+' / '+v(d.sample_n)+'</dd></div></dl>'+(d.status==='partial'?'<p role="status">'+e(t('partialResultNote'))+'</p>':'')+'<p>'+e(t('causalInfluenceScope'))+'</p></section>'}
function causalSummary(r){if(r.method_id!=='bayesian_gformula')return '';const a=r.analysis||{},s=a.summary||{},scope=a.interpretation?.scope||'standardized_conditional_contrast',label=scope==='total_effect_under_declared_identification_assumptions'?'declaredTotalEffect':scope==='standardized_contrast_with_extrapolation'?'extrapolatedContrast':'conditionalContrast';return '<section class="ml-categorical-summary ml-causal-summary"><p>'+t(label)+'</p><h3>'+e(s.estimand||'')+' · '+e(a.target?.population_label||t('causalEstimand'))+'</h3><dl><div><dt>'+t('causalEstimand')+'</dt><dd class="ml-effect-number">'+e(fmt(s.mean))+' <small>'+e(s.unit||'')+'</small></dd><dd>'+fmt(100*(s.credible_mass??.95))+'% '+t('credibleInterval')+': ['+e(fmt(s.lower))+', '+e(fmt(s.upper))+']</dd></div>'+[['prob_benefit','benefit'],['prob_equivalent','equivalent'],['prob_harm','harm']].map(([key,label])=>'<div><dt>'+t(label)+'</dt><dd class="ml-effect-number">'+e(s[key]==null?'—':fmt(100*s[key])+'%')+'</dd></div>').join('')+'</dl><p>'+t('analysisSamples')+': '+e(a.diagnostics?.analysis_n??'—')+' · '+t('excludedSamples')+': '+e(a.diagnostics?.excluded_n??'—')+'</p><p>'+t('causalScope')+'</p>'+causalInfluenceSummary(a)+'</section>'}

async function loadCauseRuntime(){state.causeRuntimeLoading=true;try{const r=await api('/api/runtime-capabilities');state.causeRuntime=r.cause||{available:false}}catch{state.causeRuntime={available:false,checkFailed:true}}finally{state.causeRuntimeLoading=false;render()}}
// CAUSE's limits and defaults mirror cause_mr.parameters. The native runner validates harmonised data.
const causeFields={
 pval_thresh:['mrThreshold',.001,1e-300,.01],
 credible_mass:['causalMass',.95,.5,.9999],
 effect_delta:['causalDelta',0,0,1e12],
 q_alpha:['mrPriorAlpha',1,.01,1000],
 q_beta:['mrPriorBeta',10,.01,1000],
 seed:['mrSeed',1,0,2147483647,true],
 timeout:['mrTimeout',7200,30,86400,true],
};
const causeMetadata=['exposure_name','outcome_name','exposure_unit','outcome_unit','assembly_exposure','assembly_outcome','population_exposure','population_outcome','sample_overlap','ld_provenance'];
const causeArrays=['beta_exposure','se_exposure','beta_outcome','se_outcome','effect_allele_exposure','other_allele_exposure','effect_allele_outcome','other_allele_outcome'];
function editableNumber(value){
 const draft=String(value??'').trim();
 return /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(draft)?Number(draft.replace(',','.')):null;
}
function causeSettings(r){return {...Object.fromEntries(Object.entries(causeFields).map(([k,field])=>[k,field[1]])),direction:'higher',...r?.config}}
function causeFieldValid(value,field){const [, ,lo,hi,integer]=field;return Number.isFinite(value)&&(!integer||Number.isInteger(value))&&value>=lo&&value<=hi}
function causeFieldRange(field){const [,,lo,hi,integer]=field;return t(integer?'wholeInterval':'finiteInterval')+' ['+lo+', '+hi+']'}
function causeIssues(r){
 if(!r)return [];
 const p=r.payload||{},c=causeSettings(r),issues=[];
 const n=Array.isArray(p.snp)?p.snp.length:0;
 if(n<100000||n>250000)issues.push([t('mrMatched'),'snp']);
 const ld=[['parameter_variants',100000],['fit_variants',5]].filter(([k,min])=>!Array.isArray(p[k])||p[k].length<min).map(([k])=>k);
 if(ld.length)issues.push([t('mrLD'),ld.join(', ')]);
 const metadata=causeMetadata.filter(k=>typeof p[k]!=='string'||p[k].length>4000||!p[k].trim());
 if(metadata.length)issues.push([t('mrMetadata'),metadata.join(', ')]);
 if(!metadata.includes('assembly_exposure')&&!metadata.includes('assembly_outcome')&&p.assembly_exposure.trim()!==p.assembly_outcome.trim())issues.push([t('mrReference')]);
 const arrays=causeArrays.filter(k=>!Array.isArray(p[k])||p[k].length!==n);
 if(arrays.length)issues.push([t('mrColumnLength'),arrays.join(', ')]);
 for(const [k,field] of Object.entries(causeFields))if(!causeFieldValid(c[k],field))issues.push([t(field[0]),causeFieldRange(field)]);
 if(!['higher','lower'].includes(c.direction))issues.push([t('causalDirection'),[t('higher'),t('lower')].join(' / ')]);
 return issues;
}
function causeReady(r){return !!r&&!causeIssues(r).length}
function causeInputPanel(m){const p=request()?.payload||{};return '<section class="ml-pair-input"><h3>'+t('mrSource')+'</h3><p>'+t('mrIntro')+'</p><p>'+e(localized(m).source_note||'')+'</p>'+(p.snp?.length?'<p>'+e(p.exposure_name||'X')+' → '+e(p.outcome_name||'Y')+' · '+e(p.snp.length)+' SNP</p>':'')+'<p class="ml-pair-note">'+t('mrNative')+'</p><p role="status">'+t(state.causeRuntimeLoading||state.causeRuntime===null?'checkingRuntime':state.causeRuntime?.available?'nativeReady':state.causeRuntime?.checkFailed?'mrRuntimeRetry':'nativeMissing')+'</p>'+(!state.causeRuntimeLoading&&state.causeRuntime&&!state.causeRuntime.available?'<button type="button" class="button" data-ml-cause-retry>'+t('nativeRetry')+'</button>':'')+'</section>'}
function causeParameters(){
 const r=request();if(!r)return '';const c=causeSettings(r);
 return '<fieldset class="ml-settings"><legend>'+e(t('parameters'))+'</legend>'+Object.entries(causeFields).map(([k,field])=>{
  const [label,,,,integer]=field,id='ml-cause-range-'+k;
  return '<label>'+e(t(label))+'<input type="text" inputmode="'+(integer?'numeric':'decimal')+'" data-ml-param="'+k+'" data-kind="number" aria-describedby="'+id+'" aria-invalid="'+!causeFieldValid(c[k],field)+'" value="'+e(c[k])+'"><small id="'+id+'">'+e(causeFieldRange(field))+'</small></label>';
 }).join('')+'<label>'+e(t('causalDirection'))+'<select data-ml-param="direction"><option value="higher" '+(c.direction==='higher'?'selected':'')+'>'+e(t('higher'))+'</option><option value="lower" '+(c.direction==='lower'?'selected':'')+'>'+e(t('lower'))+'</option></select></label></fieldset>';
}
function causeSummary(r){if(r.method_id!=='bayesian_mr_cause')return '';const a=r.analysis||{},s=a.summary||{};return '<section class="ml-categorical-summary ml-causal-summary"><h3>CAUSE · γ</h3><dl><div><dt>'+t('causalEstimand')+'</dt><dd class="ml-effect-number">'+e(fmt(s.mean))+' <small>'+e(s.unit||'')+'</small></dd><dd>'+fmt(100*(s.credible_mass??.95))+'% '+t('credibleInterval')+': ['+e(fmt(s.lower))+', '+e(fmt(s.upper))+']</dd></div>'+[['prob_benefit','benefit'],['prob_equivalent','equivalent'],['prob_harm','harm']].map(([key,label])=>'<div><dt>'+t(label)+'</dt><dd>'+e(s[key]==null?'—':fmt(100*s[key])+'%')+'</dd></div>').join('')+'</dl><details><summary>'+t('mrModelComparison')+'</summary><pre>'+e(JSON.stringify(a.causal_comparison||{},null,2))+'</pre></details></section>'}
function pairNames(pair){return Array.isArray(pair)?pair:[pair.hap_a,pair.hap_b]}
function pairInputPanel(){
 const r=request(),d=alignedInfo(),current=!!r?.dataset_id&&r.dataset_id===d.id,hasData=!!d.id&&!!d.preview,allowed=['binary','categorical'].includes(d.mode);
 let html='<section class="ml-pair-input"><div class="ml-pair-source"><div><h3>'+t('alignedTitle')+'</h3><p>'+e(hasData?d.preview.n+' '+t('sampleTotal')+' · '+d.haps.length+' '+t('candidate'):t('needMatrices'))+'</p></div><button class="button" data-ml-dataset '+(current?'disabled':'')+'>'+t(hasData?'aligned':'importMatrices')+'</button></div>';
 if(hasData&&!allowed)html+='<p class="ml-pair-note">'+t('carrierRequired')+'</p>';
 if(current){const draft=state.pairDraft;if(draft.dataset_id!==d.id)state.pairDraft={dataset_id:d.id,trait:r.payload.trait||'',a:'',b:''};const pick=state.pairDraft;
 html+='<label class="ml-pair-trait">'+t('phenotype')+'<select data-ml-pair-trait><option value="">'+t('choose')+'</option>'+d.traits.map(v=>'<option value="'+e(v)+'" '+(v===r.payload.trait?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label><div class="ml-pair-selectors">'+['a','b'].map(k=>'<label>'+t('candidate')+' '+k.toUpperCase()+'<input type="text" list="ml-pair-hap-options" data-ml-pair-choice="'+k+'" value="'+e(pick[k])+'" placeholder="'+e(t('choose'))+'" autocomplete="off"></label>').join('')+'<button class="button" data-ml-pair-add>'+t('addPair')+' +</button></div><datalist id="ml-pair-hap-options">'+d.haps.map(v=>'<option value="'+e(v)+'"></option>').join('')+'</datalist>';
 }
 if(r?.payload?.pairs?.length)html+='<div class="ml-pair-list"><h4>'+t('selectedPairs')+'</h4><ul>'+r.payload.pairs.map((p,i)=>{const [a,b]=pairNames(p);return '<li><span><b>A</b> '+e(a)+' <span aria-hidden="true">↔</span> <b>B</b> '+e(b)+'</span>'+(current?'<button type="button" class="button" data-ml-pair-remove="'+i+'" aria-label="'+e(t('removePair')+' '+a+' / '+b)+'">'+t('removePair')+'</button>':'')+'</li>'}).join('')+'</ul></div>';
 else if(current)html+='<p class="ml-pair-note">'+t('pairMissing')+'</p>';
 return html+'</section>';
}
function pairSummary(r){
 if(r.method_id!=='pair_identifiability')return '';
 const pairs=r.analysis?.pairs||[];if(!pairs.length)return '';
 state.pairResultIndex=Math.min(Math.max(0,state.pairResultIndex),pairs.length-1);const p=pairs[state.pairResultIndex],g=p.geometry||{},rank=g.residual_pair_rank||0;
 const rows=[...(p.candidate_materials||[])].sort((a,b)=>Number(b.breaks_alias)-Number(a.breaks_alias)||String(a.sample_id).localeCompare(String(b.sample_id)));
 const displayed=state.allMaterials?rows:rows.slice(0,10),scope=['all_genotyped','trait_observed','model_observed'],scopeLabels=['allGenotyped','traitObserved','modelObserved'];
 return '<section class="ml-pair-result" aria-label="'+e(t('pairTitle'))+'">'+(pairs.length>1?'<label class="ml-pair-trait">'+t('selectedPairs')+'<select data-ml-pair-result>'+pairs.map((v,i)=>'<option value="'+i+'" '+(i===state.pairResultIndex?'selected':'')+'>'+e(v.hap_a+' / '+v.hap_b)+'</option>').join('')+'</select></label>':'')+'<header><div><p class="ml-pair-identity"><span>A · '+e(p.hap_a)+'</span><span>B · '+e(p.hap_b)+'</span></p><h3>'+t(rank===2?'separated':rank===1?'oneDirection':'noDirection')+'</h3></div><div class="ml-pair-rank"><strong>'+rank+'<small> / 2</small></strong><span>'+t('residualRank')+'</span></div></header><div class="ml-pair-support"><h4>'+t('carriers')+'</h4><p>'+t('stateLegend')+'</p><div class="ml-pair-scroll"><table><thead><tr><th>'+t('sampleTotal')+'</th>'+['00','01','10','11'].map(v=>'<th>'+v+'</th>').join('')+'<th>n</th></tr></thead><tbody>'+scope.map((key,i)=>{const s=p[key]||{},counts=s.state_counts||{};return '<tr><th>'+t(scopeLabels[i])+'</th>'+['00','01','10','11'].map(v=>'<td><span class="ml-support-value" style="--support:'+Math.min(100,Math.max(0,100*(counts[v]||0)/Math.max(1,s.n||0)))+'%">'+e(counts[v]||0)+'</span></td>').join('')+'<td>'+e(s.n||0)+'</td></tr>'}).join('')+'</tbody></table></div></div><div class="ml-pair-information"><span>'+t('conditionalInfo')+' <b>A | B</b> '+e(fmt(g.conditional_information_a_given_b))+'</span><span><b>B | A</b> '+e(fmt(g.conditional_information_b_given_a))+'</span></div><details class="ml-pair-diagnostics"><summary>'+t('details')+'</summary><pre>'+e(JSON.stringify({geometry:g,excluded_counts:p.excluded_counts},null,2))+'</pre></details><section class="ml-materials"><header><div><h4>'+t('missingMaterials')+'</h4><p>'+t('aliasBreakers')+' · '+e(p.single_measurement_alias_breaker_n||0)+' / '+rows.length+'</p></div></header>'+(rows.length?'<div class="ml-material-list">'+displayed.map(row=>'<details class="ml-material '+(row.breaks_alias?'is-informative':'')+'"><summary><strong>'+e(row.sample_id)+'</strong><span class="ml-material-state">'+e(row.state)+'</span><span>'+e(row.before_residual_rank)+' → '+e(row.after_residual_rank)+'</span><span>'+t(row.breaks_alias?'aliasBreakers':row.after_residual_rank>row.before_residual_rank?'dimensionAdded':'rankMaintained')+'</span><span aria-hidden="true">⌄</span></summary><div><p>'+t('measurement')+' · '+t('conditionalInfo')+': A | B <b>'+e(fmt(row.after_geometry?.conditional_information_a_given_b))+'</b>; B | A <b>'+e(fmt(row.after_geometry?.conditional_information_b_given_a))+'</b></p><pre>'+e(JSON.stringify(row,null,2))+'</pre></div></details>').join('')+'</div>':'<p>'+t('noMissingMaterials')+'</p>')+(rows.length>10?'<button class="button" data-ml-materials>'+t(state.allMaterials?'showLess':'showAll')+' · '+rows.length+'</button>':'')+'</section><p class="ml-pair-note">'+t('designScope')+'</p></section>';
}
function save(value,name){const u=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
function parameters(){if(state.method==='reference_noise_filter')return '';if(state.method==='trait_projection_review')return window.OryviaTraitMeasurement.projection(request());if(state.method==='variance_repeatability'&&request()?.config?.mode==='binomial_replicates')return '';if(state.method==='variance_association')return varianceParameters(request());if(window.OryviaStudyUI?.handles(state.method))return window.OryviaStudyUI.parameters(active(),request());if(window.OryviaSignalUI?.handles(state.method))return window.OryviaSignalUI.parameters(active(),request());if(window.OryviaBayesianUI?.handles(state.method))return window.OryviaBayesianUI.parameters(active(),request());if(['functional_evidence','bayesian_gformula'].includes(state.method))return '';if(state.method==='bayesian_mr_cause')return causeParameters();if(state.method==='categorical_association')return categoricalParameters();let cfg=request()?.config;if(cfg&&(reviewedModes[state.method]||isMemberModel(state.method,cfg?.mode)))cfg=Object.fromEntries(Object.entries(cfg).filter(([key])=>key!=='mode'));if(!cfg||!Object.keys(cfg).length)return '';if(qcMethod(state.method)&&!cfg.mode)cfg={update_policy:'none',...cfg};const isJointTree=cfg.mode==='phylogenetic_joint'||cfg.trait_model==='known_correlated';const binaryTree=cfg.mode==='phylogenetic_binary_ctmc';const treeMode=state.method==='ordered_effect_filter'&&(isJointTree||binaryTree||cfg.mode==='phylogenetic_signal');return '<fieldset class="ml-settings"><legend>'+t('parameters')+'</legend>'+Object.entries(cfg).map(([k,v])=>{const ogKey=state.method==='orthogroup_prior_refit'&&({held_og:'ogTargetGroup',backend:'ogPriorMethod',risk_limit:'ogRiskCap',target:'ogTargets',directions:'ogDirections'})[k];const label=ogKey?sl(ogKey):k==='commensurate_scale_confirmed'?t('unitConfirm'):(treeMode||qcMethod(state.method))&&Object.hasOwn(diagnosticLabels,k)?diag(k):k.replaceAll('_',' ');
 if(state.method==='orthogroup_prior_refit'&&['backend','held_og'].includes(k)){
  const payload=request().payload;
  const memberships=Array.isArray(payload.patterns)?payload.patterns.flatMap(row=>Array.isArray(row?.members)?row.members.flatMap(h=>Array.isArray(h?.orthogroups)?h.orthogroups.filter(x=>typeof x==='string'):[]):[]):Object.values(payload.dataset?.annotations||{}).flatMap(a=>String(typeof a==='string'?a:(a?.og_id||a?.og||a?.OG||'')).split(';').map(x=>x.trim()).filter(Boolean));
  const traits=payload.traits||payload.dataset?.trait_names||[];
  const choices=k==='backend'?(traits.length>=2?['native_mash','single_trait_eb']:['single_trait_eb']):Array.from(new Set([v,...memberships])).sort();
  return '<label>'+e(label)+'<select data-ml-param="'+e(k)+'" data-kind="string">'+choices.map(id=>'<option value="'+e(id)+'" '+(id===v?'selected':'')+'>'+e(k==='held_og'?id:sl(id==='native_mash'?'ogMultivariate':'ogUnivariate'))+'</option>').join('')+'</select></label>';
 }
 if(treeMode&&['mode','trait_model'].includes(k))return '<label>'+e(label)+'<output>'+e(binaryTree?diag('binaryMode'):isJointTree?diag('jointMode'):k==='mode'?t('treeDemo'):diag('traitsSeparately'))+'</output></label>';
 if(qcMethod(state.method)){
  const menus={weighting:['material_equal','observation_equal'],scale_mode:['raw_residual','propagated_variance'],update_policy:['none','verified_copy'],action:['keep','audit','correct_copy'],scope:['per_material','whole_target_panel_bonferroni']};
  const choices=Object.hasOwn(menus,k)?menus[k]:null;
  if(choices){const proof=result()?.summary;
    if(k==='update_policy')return '<label>'+e(label)+'<select data-ml-param="update_policy" data-kind="string" aria-label="'+e(label)+'" aria-describedby="ml-numerical-choice-help">'+choices.map(key=>'<option value="'+key+'" '+(v===key?'selected':'')+'>'+e(diag(key==='none'?'qcKeepOriginalChoice':'qcExploratoryCopyChoice'))+'</option>').join('')+'</select><small id="ml-numerical-choice-help">'+e(diag('qcExploratoryCopyHelp'))+'</small></label>';
    return '<label>'+e(label)+'<select data-ml-param="'+e(k)+'" data-kind="string">'+choices.map(s=>'<option value="'+s+'" '+(v===s?'selected':'')+' '+(s==='correct_copy'&&v!==s&&(!(proof?.action==='audit'&&proof.reviewed_input_sha256&&proof.reviewed_dictionary_sha256)||proof.identifier_collisions)?'disabled':'')+'>'+e(diag(s))+'</option>').join('')+'</select></label>';
  }
  if(k==='mode')return '<label>'+e(label)+'<output>'+e(v==='haplotype_phenotype'?diag('haplotype_phenotype_audit'):Object.hasOwn(diagnosticLabels,v)?diag(v):v)+'</output></label>';
 }
 if(typeof v==='boolean')return '<label class="ml-check"><input type="checkbox" data-ml-param="'+e(k)+'" '+(v?'checked':'')+'>'+e(label)+'</label>';return '<label>'+e(label)+'<input data-ml-param="'+e(k)+'" data-kind="'+(Array.isArray(v)?'array':typeof v)+'" '+(typeof v==='number'?'type="number" step="any"':'type="text"')+' value="'+e(typeof v==='object'?JSON.stringify(v):v)+'"></label>'}).join('')+'</fieldset>'}
function countRequest(){return request()||{method_id:'categorical_association',payload:{counts:[[null,null],[null,null]],group_labels:[t('group')+' 1',t('group')+' 2'],outcome_labels:[t('outcome')+' 1',t('outcome')+' 2']},config:structuredClone(active()?.config_template||{}),synthetic:false}}
function countsReady(r){if(window.OryviaStudyUI?.handles(r?.method_id))return window.OryviaStudyUI.ready(r);if(window.OryviaSignalUI?.handles(r?.method_id))return window.OryviaSignalUI.ready(r);if(window.OryviaBayesianUI?.handles(r?.method_id))return window.OryviaBayesianUI.ready(r);if(r?.method_id==='bayesian_mr_cause')return causeReady(r)&&state.causeRuntime?.available===true;if(r?.method_id==='bayesian_gformula')return causalReady(r);if(r?.method_id==='functional_evidence')return !!window.OryviaFunctionalUI?.ready(r);if(r?.method_id==='pair_identifiability')return pairReady(r);if(r?.method_id!=='categorical_association')return !!r;const c=r.payload?.counts;if(!Array.isArray(c)||c.length!==2||!c.every(row=>Array.isArray(row)&&row.length===2&&row.every(x=>Number.isSafeInteger(x)&&x>=0)))return false;const n=c.flat().reduce((a,b)=>a+b,0),cfg=r.config||{},paired=cfg.design==='paired',methods=cfg.methods||(paired?['mcnemar']:['fisher']);return n>0&&n<=20000&&(paired||c.every(row=>row[0]+row[1]>0))&&methods.length>0&&(!methods.some(x=>['barnard','boschloo'].includes(x))||(n<=400&&cfg.sampling_design==='independent_binomial'))}
function countPanel(){const r=countRequest(),d=r.payload,paired=r.config.design==='paired',rowKind=paired?'outcome':'group',rowLabels=paired?d.outcome_labels:d.group_labels;return '<fieldset class="ml-counts"><legend>'+t('countsTitle')+'</legend><label class="ml-design">'+t('design')+'<select data-ml-design>'+['independent','paired'].map(x=>'<option value="'+x+'" '+((r.config.design||'independent')===x?'selected':'')+'>'+t(x)+'</option>').join('')+'</select></label><p>'+t(paired?'pairedIntro':'countIntro')+'</p>'+(paired?'<div class="ml-condition-labels">'+[0,1].map(i=>'<label>'+t('phase')+' '+(i+1)+'<input type="text" maxlength="120" data-ml-category-label="group,'+i+'" value="'+e(d.group_labels?.[i]||t('phase')+' '+(i+1))+'"></label>').join('')+'</div>':'')+'<div class="ml-count-table"><table><thead><tr><th>'+t(paired?'outcome':'group')+' / '+t('outcome')+'</th>'+[0,1].map(i=>'<th><input type="text" maxlength="120" data-ml-category-label="outcome,'+i+'" aria-label="'+e(t('outcome')+' '+(i+1))+'" value="'+e(d.outcome_labels?.[i]||t('outcome')+' '+(i+1))+'"></th>').join('')+'</tr></thead><tbody>'+[0,1].map(i=>'<tr><th><input type="text" maxlength="120" data-ml-category-label="'+rowKind+','+i+'" aria-label="'+e(t(rowKind)+' '+(i+1))+'" value="'+e(rowLabels?.[i]||t(rowKind)+' '+(i+1))+'"></th>'+[0,1].map(j=>'<td><input type="number" min="0" step="1" inputmode="numeric" data-ml-count="'+i+','+j+'" aria-label="'+e(t('count')+' '+(i+1)+' / '+(j+1))+'" value="'+e(d.counts?.[i]?.[j]??'')+'"></td>').join('')+'</tr>').join('')+'</tbody></table></div></fieldset>'}
function categoricalParameters(){const cfg=countRequest().config,paired=cfg.design==='paired',methods=cfg.methods||(paired?['mcnemar']:['fisher']),allowed=cfg.sampling_design==='independent_binomial';return '<fieldset class="ml-settings"><legend>'+t('parameters')+'</legend>'+(!paired?'<label>'+t('sampling')+'<select data-ml-sampling>'+['unspecified','independent_binomial','fixed_margins'].map(x=>'<option value="'+x+'" '+((cfg.sampling_design||'unspecified')===x?'selected':'')+'>'+t(x)+'</option>').join('')+'</select></label>':'')+'<label>'+t('confidenceLevel')+'<input type="number" min="0" max="1" step="0.01" data-ml-cat-number="confidence_level" value="'+e(cfg.confidence_level??.95)+'"></label><div class="ml-test-choices"><span>'+t('testMethods')+'</span>'+(paired?'<strong>McNemar</strong>':['fisher','barnard','boschloo'].map(k=>'<label class="ml-check"><input type="checkbox" data-ml-test="'+k+'" '+(methods.includes(k)?'checked':'')+' '+(k!=='fisher'&&!allowed?'disabled':'')+'>'+k[0].toUpperCase()+k.slice(1)+'</label>').join(''))+'</div>'+(!paired?'<p class="ml-test-note">'+t('unconditionalNote')+'</p>':'')+(methods.some(x=>['barnard','boschloo'].includes(x))?'<label>'+t('optimizationPoints')+'<select data-ml-cat-number="optimization_points">'+[32,64,128].map(n=>'<option '+((cfg.optimization_points||32)===n?'selected':'')+'>'+n+'</option>').join('')+'</select></label>':'')+(methods.includes('barnard')?'<label class="ml-check"><input type="checkbox" data-ml-pooled '+(cfg.pooled!==false?'checked':'')+'>'+t('pooledVariance')+'</label>':'')+'</fieldset>'}

function relatedMethods(m){const items=(m.related_executable_methods||[]).map(id=>state.catalog?.methods.find(x=>x.id===id&&x.callable)).filter(Boolean);return items.length?'<section class="ml-related-methods"><h3>'+e(t('relatedMethods'))+'</h3><div class="ml-actions">'+items.map(item=>'<button class="button" data-ml-method="'+e(item.id)+'">'+e(title(item))+' →</button>').join('')+'</div></section>':''}
Object.assign(L,{
 rsiTsvTitle:['从配对预测表导入','從配對預測表匯入','Import paired predictions','Importer les prévisions appariées','Importar predicciones emparejadas','Inportatu parekatutako iragarpenak','Importa prediccions aparellades'],
 rsiTsvIntro:['先载入示例或自己的 JSON，确定模型版本、分组和验证设置。','先載入範例或自己的 JSON，確定模型版本、分組及驗證設定。','Load an example or your JSON to set the model versions, groups and review design.','Chargez un exemple ou votre JSON pour fixer les versions, les groupes et le plan.','Cargue el ejemplo o su JSON para fijar versiones, grupos y diseño.','Kargatu adibidea edo zure JSONa bertsioak, taldeak eta diseinua zehazteko.','Carrega l’exemple o el teu JSON per fixar les versions, els grups i el disseny.'],
 rsiTsvHelp:['每行一条观测。前三个字段为观测编号、独立组和实测值，随后每个模型一列预测。表头顺序可调。','每列一筆觀測。前三個欄位為觀測編號、獨立組及實測值，其後每個模型一欄預測。欄位順序可調。','One observation per row. Supply its ID, independent group, measured value and a prediction from every listed model. Columns may be reordered.','Une observation par ligne : identifiant, groupe indépendant, mesure et prévision de chaque modèle. Les colonnes peuvent être réordonnées.','Una observación por fila: identificador, grupo independiente, valor medido y predicción de cada modelo. Puede reordenar las columnas.','Behaketa bat lerroko: identifikatzailea, talde independentea, neurketa eta eredu bakoitzaren iragarpena. Zutabeen ordena alda daiteke.','Una observació per fila: identificador, grup independent, valor mesurat i predicció de cada model. Pots reordenar les columnes.'],
 rsiTsvFile:['本地 TSV 文件','本機 TSV 檔案','Local TSV file','Fichier TSV local','Archivo TSV local','Tokiko TSV fitxategia','Fitxer TSV local'],
 rsiTsvMetric:['预测误差','預測誤差','Prediction loss','Perte de prédiction','Pérdida de predicción','Iragarpen-galera','Pèrdua de predicció'],
 rsiTsvUnit:['观测量单位','觀測量單位','Measurement unit','Unité de mesure','Unidad de medida','Neurri-unitatea','Unitat de mesura'],
 rsiTsvAbsolute:['绝对误差','絕對誤差','Absolute error','Erreur absolue','Error absoluto','Errore absolutua','Error absolut'],
 rsiTsvSquared:['平方误差','平方誤差','Squared error','Erreur quadratique','Error cuadrático','Errore karratua','Error quadràtic'],
 rsiTsvBrier:['二分类 Brier 评分','二元 Brier 評分','Binary Brier score','Score de Brier binaire','Puntuación de Brier binaria','Brier puntuazio bitarra','Puntuació de Brier binària'],
 rsiTsvApply:['核对并载入','核對並載入','Check and load','Vérifier et charger','Comprobar y cargar','Egiaztatu eta kargatu','Comprova i carrega'],
 rsiTsvLoaded:['已载入配对观测','已載入配對觀測','Paired observations loaded','Observations appariées chargées','Observaciones emparejadas cargadas','Parekatutako behaketak kargatuta','Observacions aparellades carregades'],
 rsiTsvLine:['行','行','Line','Ligne','Línea','Lerroa','Línia'],
 rsiTsvColumn:['列','欄','Column','Colonne','Columna','Zutabea','Columna'],
 rsiTsvMissing:['缺少字段或值','缺少欄位或數值','Missing field or value','Champ ou valeur manquants','Falta un campo o valor','Eremua edo balioa falta da','Falta un camp o valor'],
 rsiTsvDuplicate:['重复的名称或观测编号','重複的名稱或觀測編號','Duplicate name or observation ID','Nom ou identifiant en double','Nombre o identificador duplicado','Izen edo behaketa-ID bikoiztua','Nom o identificador duplicat'],
 rsiTsvUnknown:['未知字段或未登记的观测','未知欄位或未登記的觀測','Unknown column or unregistered observation','Colonne inconnue ou observation non enregistrée','Columna desconocida u observación no registrada','Zutabe ezezaguna edo erregistratu gabeko behaketa','Columna desconeguda o observació no registrada'],
 rsiTsvNumber:['请填有限小数、科学计数或分数','請填有限小數、科學記號或分數','Enter a finite decimal, scientific notation or fraction','Saisissez un décimal fini, une notation scientifique ou une fraction','Introduzca un decimal finito, notación científica o fracción','Sartu zenbaki hamartar finitu, idazkera zientifiko edo zatiki bat','Introdueix un decimal finit, notació científica o una fracció'],
 rsiTsvRange:['实测值应为 0 或 1，预测概率应在 0 至 1 之间','實測值應為 0 或 1，預測機率應介於 0 至 1','Outcomes must be 0 or 1 and predicted probabilities between 0 and 1','La réponse doit valoir 0 ou 1 et la probabilité doit être comprise entre 0 et 1','El resultado debe ser 0 o 1 y la probabilidad debe estar entre 0 y 1','Emaitzak 0 edo 1 izan behar du, eta probabilitatea 0 eta 1 artekoa','El resultat ha de ser 0 o 1 i la probabilitat entre 0 i 1'],
 rsiTsvGroup:['分组与验证名册冲突','分組與驗證名冊衝突','Group conflicts with confirmation roster','Groupe incompatible avec le registre de confirmation','El grupo entra en conflicto con el registro de confirmación','Taldea ez dator bat berrespen-zerrendarekin','El grup entra en conflicte amb el registre de confirmació'],
 rsiTsvShort:['表格行与表头列数不符','資料列與表頭欄數不符','Row length differs from header','Longueur de ligne différente de l’en-tête','La fila tiene distinta longitud que la cabecera','Lerroaren luzera ez dator bat goiburuarekin','La longitud de la fila difereix de la capçalera'],
 rsiTsvRoster:['确认模式需要载入导出的完整验证名册和对应误差单位。','確認模式需要載入匯出的完整驗證名冊與對應誤差單位。','For confirmation, load the exported roster and its matching loss scale.','Pour confirmer, chargez le registre exporté et son échelle de perte.','Para confirmar, cargue el registro exportado y su escala de pérdida.','Berrespenerako, kargatu esportatutako zerrenda eta dagokion galera-eskala.','Per confirmar, carrega el registre exportat i l’escala de pèrdua corresponent.'],
 rsiTsvChoose:['选择','選擇','Choose','Choisir','Elegir','Aukeratu','Tria'],
 rsiTsvHeader:['表头','表頭','Header','En-tête','Cabecera','Goiburua','Capçalera'],
 rsiTsvQuote:['引号或字段格式有误','引號或欄位格式有誤','Invalid quoting or field format','Guillemets ou champ invalides','Comillas o formato de campo no válidos','Komatxo edo eremu-formatu baliogabea','Cometes o format de camp no vàlids'],
 rsiTsvFewGroups:['开发集至少需要两个独立组','開發集至少需要兩個獨立組','Development needs at least two independent groups','Le développement nécessite au moins deux groupes indépendants','El desarrollo requiere al menos dos grupos independientes','Garapenak gutxienez bi talde independente behar ditu','El desenvolupament requereix almenys dos grups independents']
});

const reviewMethod='recursive_model_review';
const reviewMetrics={absolute:'mean absolute prediction error',squared:'mean squared prediction error',brier:'binary Brier score'};
function reviewTemplate(req){
 const data=req?.payload||{},cfg=req?.config||{},confirm=cfg.mode==='evaluate',base=confirm?data.plan?.content:data;
 if(!base)return null;
 const names=confirm?[...new Set([base.baseline,base.selected])]:Object.keys(base.versions||{});
 if(!names.length||names.some(n=>typeof n!=='string'))return null;
 const metric=cfg.metric||Object.keys(reviewMetrics).find(k=>reviewMetrics[k]===base.loss_name)||(!confirm&&base.loss_name==='absolute prediction error'?'absolute':'');
 const raw=cfg.outcome_unit||base.loss_unit||'';
 const unit=cfg.outcome_unit||((metric==='squared'&&raw!=='1')?(/^\((.+)\)\^2$/.exec(raw)?.[1]||''):raw);
 return {data,confirm,names,metric,unit};
}
function reviewHeader(names){return ['unit','group','observed',...names.map(n=>['unit','group','observed'].includes(n)||n.startsWith('pred:')?'pred:'+n:n)];}
function reviewTsvPanel(method,req,locked){
 if(method!==reviewMethod)return '';
 const meta=reviewTemplate(req);
 let body='<p>'+e(t('rsiTsvIntro'))+'</p>';
 if(meta){
  const disabled=locked?' disabled':'', frozen=meta.confirm||req.config?.input_format==='predictions';
  if(meta.confirm&&(!meta.metric||!meta.unit||!Array.isArray(meta.data.rows)))body='<p>'+e(t('rsiTsvRoster'))+'</p>';
  else body='<p>'+e(t('rsiTsvHelp'))+'</p><p>'+e(t('rsiTsvHeader'))+' <code>'+e(reviewHeader(meta.names).join(' · '))+'</code></p>'+
   '<form data-review-tsv-form><label>'+e(t('rsiTsvFile'))+' <input type="file" name="paired" accept=".tsv,.txt,text/tab-separated-values" required'+disabled+'></label> '+
   '<label>'+e(t('rsiTsvMetric'))+' <select name="metric" required'+(frozen?' disabled':disabled)+'><option value="">'+e(t('rsiTsvChoose'))+'</option>'+
   ['absolute','squared','brier'].map(k=>'<option value="'+k+'" '+(meta.metric===k?'selected':'')+'>'+e(t({absolute:'rsiTsvAbsolute',squared:'rsiTsvSquared',brier:'rsiTsvBrier'}[k]))+'</option>').join('')+'</select></label> '+
   '<label>'+e(t('rsiTsvUnit'))+' <input name="unit" value="'+e(meta.unit)+'" maxlength="300" required'+(frozen?' readonly':disabled)+'></label> '+
   '<button class="button" type="submit"'+disabled+'>'+e(t('rsiTsvApply'))+'</button><p role="alert" data-review-error></p></form>';
 }
 const count=req?.config?.input_format==='predictions'&&Array.isArray(req.payload?.rows)?req.payload.rows.length:0;
 return '<details class="ml-transfer" data-review-import><summary>'+e(t('rsiTsvTitle'))+'</summary>'+body+'</details>'+
  (count?'<p role="status" tabindex="-1" data-review-loaded>'+e(t('rsiTsvLoaded'))+' · '+count+'</p>':'');
}
function reviewProblem(code,line,column,detail){
 const location=[line?t('rsiTsvLine')+' '+line:'',column?t('rsiTsvColumn')+' '+column:''].filter(Boolean).join(' · ');
 throw Error([location,t(code),detail].filter(Boolean).join(' · '));
}
function reviewTsvRows(source){
 const text=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const records=[];let fields=[],value='',quoted=false,closed=false,line=1,start=1;
 function finish(){fields.push(value);records.push({fields,line:start});fields=[];value='';closed=false;}
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'){if(text[i+1]==='"'){value+='"';i++;}else {quoted=false;closed=true;}}
   else {value+=ch;if(ch==='\n')line++;}
  }else if(ch==='\t'){fields.push(value);value='';closed=false;}
  else if(ch==='\n'){finish();line++;start=line;}
  else if(ch==='"'&&!value&&!closed){quoted=true;}
  else if(closed||ch==='"'){reviewProblem('rsiTsvQuote',line,fields.length+1);}
  else value+=ch;
 }
 if(quoted)reviewProblem('rsiTsvQuote',start,fields.length+1);
 if(fields.length||value||closed)finish();
 return records;
}
function reviewNumber(token,line,column,role,brier){
 if(!token)reviewProblem('rsiTsvMissing',line,column);
 let num,den;
 const ratio=/^([+-]?\d{1,160})\/(\+?\d{1,160})$/.exec(token);
 const decimal=/^([+-]?)(\d*(?:\.\d*)?)(?:[eE]([+-]?\d+))?$/.exec(token);
 if(ratio){num=BigInt(ratio[1]);den=BigInt(ratio[2]);}
 else if(decimal&&/\d/.test(decimal[2])){
  const digits=decimal[2].replace('.',''),scale=(Number(decimal[3]||0)-(decimal[2].split('.')[1]||'').length);
  if(digits.replace(/^0+/,'').length>160||Math.abs(scale)>600)reviewProblem('rsiTsvNumber',line,column);
  if(!brier)return;
  num=BigInt((decimal[1]||'')+digits)*10n**BigInt(Math.max(0,scale));den=10n**BigInt(Math.max(0,-scale));
 }else reviewProblem('rsiTsvNumber',line,column);
 if(!den)reviewProblem('rsiTsvNumber',line,column);
 if(brier&&(num<0n||num>den||(role==='observed'&&num!==0n&&num!==den)))reviewProblem('rsiTsvRange',line,column);
}
function requestFromReviewTsv(req,text,metric,unit){
 const meta=reviewTemplate(req);if(!meta)reviewProblem('rsiTsvIntro');
 if(!Object.hasOwn(reviewMetrics,metric)||!unit||unit!==unit.trim()||unit.length>300||(metric==='brier'&&unit!=='1'))reviewProblem('rsiTsvMissing',null,null,t('rsiTsvUnit'));
 if((meta.confirm||req.config?.input_format==='predictions')&&(metric!==meta.metric||unit!==meta.unit))reviewProblem('rsiTsvRoster');
 const records=reviewTsvRows(text),header=records[0]?.fields||[],required=reviewHeader(meta.names);
 const columns=new Map();header.forEach((name,i)=>{if(!required.includes(name))reviewProblem('rsiTsvUnknown',1,i+1,name);if(columns.has(name))reviewProblem('rsiTsvDuplicate',1,i+1,name);columns.set(name,i);});
 for(const name of required)if(!columns.has(name))reviewProblem('rsiTsvMissing',1,name);
 const prior=meta.confirm?meta.data.rows:meta.data.confirmation_design;
 if(!Array.isArray(prior)||!prior.length)reviewProblem('rsiTsvRoster');
 const roster=new Map(prior.map(r=>[r.unit,r.group])),reserved=new Set(roster.values()),seen=new Set(),groups=new Set(),rows=[];
 for(const {line,fields} of records.slice(1)){
  if(fields.length!==header.length)reviewProblem('rsiTsvShort',line,Math.min(fields.length,header.length)+1);
  const get=key=>fields[columns.get(key)], id=get('unit'),group=get('group');
  for(const [key,v] of [['unit',id],['group',group]])if(!v||v!==v.trim()||v.length>300)reviewProblem('rsiTsvMissing',line,key);
  if(seen.has(id))reviewProblem('rsiTsvDuplicate',line,'unit',id);
  if(meta.confirm&&!roster.has(id))reviewProblem('rsiTsvUnknown',line,'unit',id);
  if(meta.confirm?roster.get(id)!==group:roster.has(id)||reserved.has(group))reviewProblem('rsiTsvGroup',line,'group',group);
  seen.add(id);groups.add(group);
  const observed=get('observed'),pairs=[];
  reviewNumber(observed,line,'observed','observed',metric==='brier');
  meta.names.forEach((name,i)=>{const h=required[i+3],v=get(h);reviewNumber(v,line,h,'prediction',metric==='brier');pairs.push([name,v]);});
  rows.push({unit:id,group,observed,predictions:Object.fromEntries(pairs)});
 }
 if(meta.confirm){for(const [id] of roster)if(!seen.has(id))reviewProblem('rsiTsvMissing',records.at(-1).line+1,'unit',id);}
 else if(groups.size<2)reviewProblem('rsiTsvFewGroups',records.at(-1).line+1,'group');
 const next=structuredClone(req);next.config={...next.config,input_format:'predictions',mode:meta.confirm?'evaluate':'freeze',metric,outcome_unit:unit};
 next.payload.rows=rows;
 if(!meta.confirm){delete next.payload.loss_name;delete next.payload.loss_unit;}
 delete next.synthetic;
 return next;
}
function bindReviewTsv(root){
 const form=root.querySelector('[data-review-tsv-form]');
 if(!form)return;
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  const req=request(),epoch=state.selectionEpoch,seq=state.inputSequence[reviewMethod],file=form.elements.paired.files[0];
  const button=form.querySelector('[type=submit]'),error=form.querySelector('[data-review-error]');
  if(!file||button.disabled||state.jobs[reviewMethod])return;
  button.disabled=true;error.textContent='';
  try{
   if(file.size>20*1024**2)throw Error(t('fileLimit'));
   const source=await file.text();
   if(!form.isConnected||state.method!==reviewMethod||state.jobs[reviewMethod]||state.selectionEpoch!==epoch||state.inputSequence[reviewMethod]!==seq||file!==form.elements.paired.files[0])return;
   const next=requestFromReviewTsv(req,source,form.elements.metric.value,form.elements.unit.value);
   if(!replaceRequest(reviewMethod,next))throw Error(state.error);
   render();root.querySelector('[data-review-loaded]')?.focus();
  }catch(exc){error.textContent=exc.message;}
  finally{button.disabled=false;}
 });
}
const varianceMethod='variance_association';
Object.assign(L,{
 vqTitle:['导入表型和基因型','匯入表現型與基因型','Import phenotypes and genotypes','Importer les phénotypes et génotypes','Importar fenotipos y genotipos','Inportatu fenotipoak eta genotipoak','Importa fenotips i genotips'],
 vqTraitFile:['表型表（TSV）','表現型表（TSV）','Phenotypes (TSV)','Phénotypes (TSV)','Fenotipos (TSV)','Fenotipoak (TSV)','Fenotips (TSV)'],
 vqGenFile:['基因型表（TSV）','基因型表（TSV）','Genotypes (TSV)','Génotypes (TSV)','Genotipos (TSV)','Genotipoak (TSV)','Genotips (TSV)'],
 vqTraitHelp:['每个样本一行。必需列为 sample_id、y。可加 population、cluster、role 和以 cov: 开头的数值协变量列。','每個樣本一列。必填欄位為 sample_id、y。可加 population、cluster、role 及以 cov: 開頭的數值共變量欄。','One row per sample. Include sample_id and y. Optional columns are population, cluster, role and numeric covariates named cov:… .','Une ligne par échantillon. Inclure sample_id et y. Colonnes facultatives : population, cluster, role et covariables numériques nommées cov:… .','Una fila por muestra con sample_id e y. Puede añadir population, cluster, role y covariables numéricas con el prefijo cov:.','Lagin bakoitzeko errenkada bat, sample_id eta y zutabeekin. Aukeran, population, cluster, role eta cov: aurrizkiko zenbakizko kobariableak.','Una fila per mostra amb sample_id i y. Podeu afegir population, cluster, role i covariables numèriques amb el prefix cov:.'],
 vqGenHelp:['同一批样本，每个标记一列。按 sample_id 对齐，可改变行序。空单元格、NA 或单个点均表示缺失。','同一批樣本，每個標記一欄。依 sample_id 對齊，可更改列序。空欄、NA 或單點代表缺值。','Use the same samples, with one column per marker. Rows are matched by sample_id in any order. An empty cell, NA or a single dot denotes a missing genotype.','Utilisez les mêmes échantillons et une colonne par marqueur. L’ordre des lignes est libre, l’appariement utilise sample_id. Une cellule vide, NA ou un point indique une valeur manquante.','Use las mismas muestras y una columna por marcador. El orden es libre; las filas se emparejan por sample_id. Una celda vacía, NA o un punto indican un genotipo faltante.','Erabili lagin berak eta zutabe bat markatzaile bakoitzeko. Errenkadak sample_id bidez lotzen dira edozein ordenatan. Gelaxka hutsa, NA edo puntu bat datua falta dela adierazteko.','Utilitzeu les mateixes mostres i una columna per marcador. Les files es relacionen per sample_id en qualsevol ordre. Una cel·la buida, NA o un punt indica un genotip mancant.'],
 vqSpecies:['物种','物種','Species','Espèce','Especie','Espeziea','Espècie'],
 vqType:['性状类型','性狀類型','Trait type','Type de caractère','Tipo de carácter','Ezaugarri mota','Tipus de caràcter'],
 vqContinuous:['连续测量值','連續測量值','Continuous measurement','Mesure continue','Medida continua','Neurketa jarraitua','Mesura contínua'],
 vqCount:['事件计数','事件計數','Event count','Nombre d’événements','Recuento de eventos','Gertaera kopurua','Recompte d’esdeveniments'],
 vqExposure:['计数须为非负整数。若各样本观测时长或测序暴露量不同，可在 exposure 列填写同一单位的正值。','計數須為非負整數。若各樣本觀測時長或定序暴露量不同，可在 exposure 欄填寫相同單位的正值。','Counts must be nonnegative integers. For unequal observation times or sequencing exposures, add positive values in an exposure column using a common unit.','Les comptages sont des entiers positifs ou nuls. Si les durées d’observation ou les expositions de séquençage diffèrent, ajoutez une colonne exposure avec des valeurs positives dans la même unité.','Los recuentos deben ser enteros no negativos. Si varían los tiempos de observación o la exposición de secuenciación, añada valores positivos en una columna exposure con una unidad común.','Kopuruak zenbaki oso ez-negatiboak dira. Behaketa-denborak edo sekuentziazio-esposizioak desberdinak badira, jarri balio positiboak exposure zutabean, unitate berean.','Els recomptes han de ser enters no negatius. Si varien els temps d’observació o les exposicions de seqüenciació, afegiu valors positius a la columna exposure amb una unitat comuna.'],
 vqCountNeeded:['检测到 exposure，请选择事件计数','偵測到 exposure，請選擇事件計數','Select event count to use exposure','Choisissez le comptage pour utiliser exposure','Seleccione recuento para utilizar exposure','Hautatu gertaera kopurua exposure erabiltzeko','Seleccioneu recompte per emprar exposure'],
 vqInteger:['计数必须是可精确表示的非负整数','計數必須是可精確表示的非負整數','Enter an exactly representable nonnegative integer','Indiquez un entier positif ou nul représentable exactement','Introduzca un entero no negativo representable exactamente','Sartu zehazki adieraz daitekeen zenbaki oso ez-negatiboa','Introduïu un enter no negatiu representable exactament'],
 vqPositive:['暴露量必须大于零','暴露量必須大於零','Exposure must be positive','L’exposition doit être strictement positive','La exposición debe ser positiva','Esposizioak positiboa izan behar du','L’exposició ha de ser positiva'],
 vqExposureComplete:['请为每个样本填写暴露量。整列留空时所有样本按单位暴露量 1 计算。','請為每個樣本填寫暴露量。整欄留空時所有樣本按單位暴露量 1 計算。','Enter exposure for every sample. If the entire column is empty, all samples use unit exposure (1).','Renseignez l’exposition de chaque échantillon. Si la colonne est entièrement vide, l’exposition vaut 1 partout.','Indique la exposición de cada muestra. Si toda la columna está vacía, se usa una exposición de 1 para todas.','Idatzi lagin bakoitzaren esposizioa. Zutabe osoa hutsik badago, lagin guztien esposizioa 1 izango da.','Introduïu l’exposició de cada mostra. Si tota la columna és buida, totes les mostres tenen exposició 1.'],
 vqAssembly:['参考基因组版本','參考基因體版本','Genome assembly','Assemblage du génome','Ensamblaje del genoma','Genomaren muntaia','Assemblatge del genoma'],
 vqTrait:['性状名称','性狀名稱','Trait','Caractère','Rasgo','Ezaugarria','Caràcter'],
 vqUnit:['表型单位','表現型單位','Phenotype unit','Unité du phénotype','Unidad del fenotipo','Fenotipoaren unitatea','Unitat del fenotip'],
 vqMissing:['表型或协变量缺失可留空，也可填 NA 或点号。零值会保留。','表現型或共變量缺值可留空，也可填 NA 或點號。零值會保留。','For missing phenotypes or covariates, leave the cell empty or enter NA or a dot. Zero is retained.','Pour un phénotype ou une covariable manquante, laissez la cellule vide ou saisissez NA ou un point. Les zéros sont conservés.','Para un fenotipo o una covariable faltantes, deje la celda vacía o escriba NA o un punto. Se conservan los ceros.','Fenotipoa edo kobariablea falta denean, utzi gelaxka hutsik edo idatzi NA edo puntu bat. Zeroak gordetzen dira.','Si manca un fenotip o una covariable, deixeu la cel·la buida o escriviu NA o un punt. Es conserven els zeros.'],
 vqLoad:['按样本编号导入','依樣本編號匯入','Import by sample ID','Importer par identifiant','Importar por identificador','Inportatu lagin-IDaren arabera','Importa per identificador'],
 vqScale:['表型尺度','表現型尺度','Phenotype scale','Échelle du phénotype','Escala del fenotipo','Fenotipoaren eskala','Escala del fenotip'],
 vqRaw:['原始单位','原始單位','Original units','Unités d’origine','Unidades originales','Jatorrizko unitateak','Unitats originals'],
 vqLog:['自然对数','自然對數','Natural logarithm','Logarithme naturel','Logaritmo natural','Logaritmo naturala','Logaritme natural'],
 vqFixed:['预先指定幂指数','預先指定冪指數','Prespecified power','Puissance prédéfinie','Potencia preespecificada','Aurrez zehaztutako berretzailea','Potència preespecificada'],
 vqRep:['每个独立簇的读数','每個獨立簇的讀數','Readings per independent cluster','Mesures par groupe indépendant','Mediciones por grupo independiente','Neurketak talde independente bakoitzean','Mesures per grup independent'],
 vqAll:['使用全部读数，按簇推断','使用全部讀數，按簇推論','All readings, clustered inference','Toutes les mesures, inférence par groupe','Todas, inferencia por grupo','Guztiak, taldeko inferentzia','Totes, inferència per grup'],
 vqOne:['按编号预选一条','依編號預選一筆','Select one by ID','Une mesure prédéfinie par identifiant','Elegir una por identificador','Hautatu bat identifikatzailearen arabera','Tria’n una per identificador'],
 vqBound:["比较物理量程内的原始方差","比較物理量程內的原始變異數","Compare raw variances using known limits","Comparer les variances avec des bornes physiques","Comparar varianzas con límites físicos","Alderatu bariantzak muga fisikoekin","Compara variàncies amb límits físics"],
 vqBoundHelp:["限值须来自仪器或表型定义。每个群体内按所列顺序两两比较，后一个基因型减前一个。有重复材料时，请预选每簇一条。","限值須來自儀器或表現型定義。各族群依所列順序兩兩比較，後一型減前一型。重複材料請預選每簇一筆。","Use instrument or trait limits. Within each population, subtract each earlier genotype variance from each later one. For replicated samples, preselect one reading per cluster.","Utilisez les bornes de l’instrument ou du caractère. Dans chaque population, soustrayez la variance de chaque génotype précédent de celle des suivants. En cas de répétitions, présélectionnez une mesure par groupe.","Use los límites del instrumento o del carácter. En cada población se resta la varianza de cada genotipo anterior de la de cada genotipo posterior. Con réplicas, preseleccione una medida por grupo.","Erabili tresnaren edo ezaugarriaren mugak. Populazio bakoitzean, kendu aurreko genotipoaren bariantza ondorengoari. Erreplikekin, hautatu aldez aurretik neurketa bat talde bakoitzeko.","Useu els límits de l’instrument o del caràcter. Dins de cada població, resteu la variància de cada genotip anterior de la de cada genotip posterior. Amb rèpliques, preseleccioneu una mesura per grup."],
 vqBoundLo:["量程下限","量程下限","Lower limit","Borne inférieure","Límite inferior","Beheko muga","Límit inferior"],
 vqBoundHi:["量程上限","量程上限","Upper limit","Borne supérieure","Límite superior","Goiko muga","Límit superior"],
 vqBoundBasis:["量程依据","量程依據","Basis for these limits","Justification des bornes","Fundamento de los límites","Mugen oinarria","Fonament dels límits"],
 vqBoundGenotypes:["预定基因型顺序（每行一个）","預定基因型順序（每行一個）","Prespecified genotypes in order (one per line)","Génotypes prédéfinis dans l’ordre (un par ligne)","Genotipos predefinidos por orden (uno por línea)","Aurrez hautatutako genotipoak, ordenan (bat lerroko)","Genotips predefinits en ordre (un per línia)"],
 vqBoundMargin:["最小有意义方差差（原单位的平方，可留空）","最小有意義變異數差（原單位平方，可留空）","Minimum meaningful difference (squared units, optional)","Différence minimale pertinente (unités au carré, facultatif)","Diferencia mínima relevante (unidades al cuadrado, opcional)","Gutxieneko alde esanguratsua (unitate karratuak, aukerakoa)","Diferència mínima rellevant (unitats al quadrat, opcional)"],
 vqBoundApply:["应用量程设置","套用量程設定","Apply range settings","Appliquer les bornes","Aplicar los límites","Aplikatu mugak","Aplica els límits"],
 vqBoundCheck:["请核对上下限、依据和至少两个互异基因型。","請核對上下限、依據與至少兩種不同基因型。","Check both limits, their basis and at least two distinct genotypes.","Vérifiez les bornes, leur justification et au moins deux génotypes distincts.","Revise ambos límites, su fundamento y al menos dos genotipos distintos.","Egiaztatu mugak, haien oinarria eta gutxienez bi genotipo desberdin.","Reviseu els límits, el seu fonament i almenys dos genotips diferents."],
 vqBoundOutside:["表型超出声明的量程","表現型超出聲明量程","Phenotype exceeds its declared limits","Le phénotype dépasse les bornes déclarées","El fenotipo supera los límites declarados","Fenotipoa ezarritako mugetatik kanpo dago","El fenotip supera els límits declarats"],
 vqGrid:['允许的表型伸缩','允許的表現型伸縮','Phenotype rescaling range','Plage de transformation du phénotype','Rango de transformación del fenotipo','Fenotipoaren transformazio-tartea','Rang de transformació del fenotip'],
 vqCompress:['原尺度与压缩（λ 从 0 到 1）','原尺度與壓縮（λ 從 0 到 1）','Original scale and compression (λ 0–1)','Échelle originale et compression (λ 0–1)','Escala original y compresión (λ 0–1)','Jatorrizko eskala eta konpresioa (λ 0–1)','Escala original i compressió (λ 0–1)'],
 vqBoth:['同时比较高值拉伸（λ 从 0 到 2）','同時比較高值拉伸（λ 從 0 到 2）','Also compare expansion of high values (λ 0–2)','Comparer aussi la dilatation des grandes valeurs (λ 0–2)','Comparar también la expansión de valores altos (λ 0–2)','Alderatu balio handien hedapena ere (λ 0–2)','Compara també l’expansió dels valors alts (λ 0–2)'],
 vqQuantile:['比较两组的四分位数以选尺度','比較兩組的四分位數以選尺度','Select a scale from quartile profiles','Choix de l’échelle par quartiles','Elegir escala por cuartiles','Hautatu eskala kuartilen bidez','Tria de l’escala per quartils'],
 vqAnchor:['预先选定的二分类协变量列（从 1 起）','預先選定的二分類共變項欄（從 1 起）','Prespecified binary covariate column (1-based)','Colonne binaire prédéfinie (à partir de 1)','Columna binaria predefinida (desde 1)','Aurrez hautatutako zutabe bitarra (1etik hasita)','Columna binària predefinida (des d’1)'],
 vqPower:['用独立样本校准幂变换','用獨立樣本校準冪轉換','Power transform fitted on calibration samples','Transformation de puissance ajustée sur les échantillons de calibration','Transformación de potencia ajustada con muestras de calibración','Berretura-eraldaketa, kalibrazio-laginekin doituta','Transformació de potència ajustada amb mostres de calibratge'],
 vqRoleHelp:['role 默认为 analysis。独立校准样本填 calibration；两组样本编号须不同。','role 預設為 analysis。獨立校準樣本填 calibration；兩組樣本編號須不同。','The default role is analysis. Mark independent calibration samples as calibration and use distinct IDs for the two sets.','Le rôle par défaut est analysis. Indiquez calibration pour les échantillons de calibration indépendants, avec des identifiants distincts.','El rol predeterminado es analysis. Marque las muestras de calibración independientes como calibration y utilice identificadores distintos.','Rol lehenetsia analysis da. Eman calibration rola kalibrazio-lagin independenteei eta erabili ID desberdinak bi taldeetan.','El rol per defecte és analysis. Marqueu les mostres de calibratge independents com a calibration i feu servir identificadors diferents.'],
 vqMin:['每种基因型至少所需样本数','每種基因型至少所需樣本數','Minimum samples per genotype','Effectif minimal par génotype','Mínimo de muestras por genotipo','Gutxieneko lagin kopurua genotipoko','Mínim de mostres per genotip'],
 vqLoaded:['已按样本编号配对','已依樣本編號配對','Matched by sample ID','Appariés par identifiant','Emparejados por identificador','Lagin-IDaren arabera parekatuta','Aparellats per identificador'],
 vqMarkers:['标记','標記','markers','marqueurs','marcadores','markatzaile','marcadors'],
 vqSamples:['样本','樣本','samples','échantillons','muestras','lagin','mostres'],
 vqFileLimit:['单份 TSV 超过 20 MiB','單份 TSV 超過 20 MiB','A TSV file exceeds 20 MiB','Un fichier TSV dépasse 20 Mio','Un archivo TSV supera los 20 MiB','TSV fitxategi batek 20 MiB gainditzen ditu','Un fitxer TSV supera els 20 MiB'],
 vqIdMismatch:['两张表的样本编号必须完全对应','兩張表的樣本編號必須完全對應','Sample IDs must match across the two tables','Les identifiants doivent correspondre dans les deux tables','Los identificadores deben coincidir en ambas tablas','Bi tauletako lagin-IDek bat etorri behar dute','Els identificadors han de coincidir a les dues taules']
});
function vqTable(text,kind){
 const records=reviewTsvRows(text),header=records.shift()?.fields||[],required=kind==='traits'?['sample_id','y']:['sample_id'];
 if(!records.length)reviewProblem('rsiTsvMissing',2,'sample_id');
 const columns=new Map();
 header.forEach((h,i)=>{
  if(!h||h!==h.trim()||/[\r\n\t]/.test(h))reviewProblem('rsiTsvMissing',1,i+1);
  if(columns.has(h))reviewProblem('rsiTsvDuplicate',1,h);
  if(kind==='traits'&&!['sample_id','y','population','cluster','role','exposure','genotype_id','measurement_id','oryvia_source'].includes(h)&&!/^cov:\S.*$/u.test(h))reviewProblem('rsiTsvUnknown',1,h);
  columns.set(h,i);
 });
 for(const k of required)if(!columns.has(k))reviewProblem('rsiTsvMissing',1,k);
 if(kind==='genotypes'&&columns.size<2)reviewProblem('rsiTsvMissing',1,2);
 const byId=new Map();
 for(const row of records){
  const {fields,line}=row;
  if(fields.length!==header.length)reviewProblem('rsiTsvShort',line,Math.min(fields.length,header.length)+1);
  const id=fields[columns.get('sample_id')];
  if(!id||id!==id.trim()||/[\r\n\t]/.test(id))reviewProblem('rsiTsvMissing',line,'sample_id');
  if(byId.has(id))reviewProblem('rsiTsvDuplicate',line,'sample_id',id);
  byId.set(id,row);
 }
 return {columns,byId,header};
}
function missingVarianceValue(s){return s===''||s==='.'||s==='NA';}
function vqNumber(s,line,field,seen){
 if(missingVarianceValue(s))return null;
 try{return window.OryviaExactPhenotype.binary64(s,seen);}
 catch{reviewProblem('rsiTsvNumber',line,field);}
}
function exactVarianceCount(token,value){
 if(value===null)return true;
 try{return window.OryviaExactPhenotype.integerCount(token,value);}
 catch{return false;}
}
function matchesSyntheticHandoff(phenotypes,context){
 if(!context?.syntheticPhenotypes)return false;
 const saved=vqTable(context.syntheticPhenotypes,'traits');
 if(saved.byId.size!==phenotypes.byId.size)return false;
 for(const [id,{fields}] of phenotypes.byId){
  const old=saved.byId.get(id);
  if(!old)return false;
  const previous=old.fields[saved.columns.get('y')],current=fields[phenotypes.columns.get('y')];
  if(missingVarianceValue(current)||missingVarianceValue(previous)){
   if(missingVarianceValue(current)!==missingVarianceValue(previous))return false;
  }else if(!window.OryviaExactPhenotype.sameValue(current,previous))return false;
 }
 return true;
}
function requestFromVarianceTables(traitSource,genotypeSource,metadata,config,projectionFile){
 const ph=vqTable(traitSource,'traits'),gt=vqTable(genotypeSource,'genotypes');
 const count=config?.trait_type==='count';
 const transferred=['genotype_id','measurement_id','oryvia_source'].filter(k=>ph.columns.has(k));
 if(transferred.length&&transferred.length!==3)reviewProblem('rsiTsvMissing',1,'genotype_id, measurement_id, oryvia_source');
 const byMeasurement=new Map(),mapping=[],genotypeIds=new Set(),readouts=new Set(),groups=new Map();let parent=null;
 for(const [id,{fields,line}] of ph.byId){
  let material=id;
  if(transferred.length){
   material=fields[ph.columns.get('genotype_id')];
   const measurement=fields[ph.columns.get('measurement_id')],cluster=fields[ph.columns.get('cluster')];
   if(!material||!measurement||!cluster||material!==material.trim()||measurement!==measurement.trim()||readouts.has(measurement))reviewProblem('rsiTsvUnknown',line,'measurement_id',measurement);
   if(groups.has(material)&&groups.get(material)!==cluster)reviewProblem('rsiTsvUnknown',line,'cluster',cluster);
   let rowSource;
   try{rowSource=JSON.parse(fields[ph.columns.get('oryvia_source')]);}catch{reviewProblem('rsiTsvUnknown',line,'oryvia_source');}
   if(typeof rowSource?.unit==='string'&&rowSource.unit!==metadata.unit)throw Error(t('vqUnit')+' · '+rowSource.unit+' ≠ '+metadata.unit);
   if(!rowSource||rowSource.method!=='reference_noise_filter'||typeof rowSource.synthetic!=='boolean'||!['raw_signal','net_signal'].includes(rowSource.field)||
      !['raw','fixed','ols','lcmv'].includes(rowSource.filter)||rowSource.unit!==metadata.unit||
      !/^[a-f0-9]{64}$/.test(rowSource.input_sha256)||!/^[a-f0-9]{64}$/.test(rowSource.config_sha256)||
      (parent&&JSON.stringify(parent)!==JSON.stringify(rowSource)))reviewProblem('rsiTsvUnknown',line,'oryvia_source');
   parent=rowSource;readouts.add(measurement);groups.set(material,cluster);mapping.push([id,material,measurement]);
  }
  if(!gt.byId.has(material))reviewProblem('vqIdMismatch',null,'genotype_id',material);
  byMeasurement.set(id,material);genotypeIds.add(material);
 }
 for(const id of gt.byId.keys())if(!genotypeIds.has(id))reviewProblem('vqIdMismatch',null,'sample_id',id);
 const cov=ph.header.filter(k=>k.startsWith('cov:'));
 if(cov.length>64)reviewProblem('rsiTsvUnknown',1,cov[64]);
 const expColumn=ph.columns.get('exposure');
 const hasExposure=expColumn!==undefined&&Array.from(ph.byId.values()).some(row=>!['','.','NA'].includes(row.fields[expColumn]));
 const grouped=ph.columns.has('cluster')&&Array.from(ph.byId.values()).some(row=>row.fields[ph.columns.get('cluster')]);
 const precision=new Map(['y','exposure',...cov].map(k=>[k,new Map()]));
 const samples=Array.from(ph.byId,([id,{fields,line}])=>{
  const val=k=>fields[ph.columns.get(k)];
  const obj={id,y:vqNumber(val('y'),line,'y',precision.get('y'))};
  if(count&&!exactVarianceCount(val('y'),obj.y))reviewProblem('vqInteger',line,'y');
  if(ph.columns.has('exposure')){
   const v=vqNumber(val('exposure'),line,'exposure',precision.get('exposure'));
   if(!count&&v!==null)reviewProblem('vqCountNeeded',line,'exposure');
   if(count&&hasExposure&&v===null)reviewProblem('vqExposureComplete',line,'exposure',id);
   if(count&&v!==null&&v<=0)reviewProblem('vqPositive',line,'exposure');
   if(count)obj.exposure=v??1;
  }
  else if(count)obj.exposure=1;
  if(grouped&&!val('cluster'))reviewProblem('rsiTsvMissing',line,'cluster',id);
  for(const k of ['population','cluster','role']){
   const v=val(k);
   if(!v)continue;
   if(v!==v.trim()||/[\r\n\t]/.test(v)||(k==='role'&&!['analysis','calibration'].includes(v)))reviewProblem('rsiTsvUnknown',line,k,v);
   obj[k]=v;
  }
  if(cov.length)obj.covariates=cov.map(k=>vqNumber(val(k),line,k,precision.get(k)));
  return obj;
 });
 const markers=gt.header.filter(k=>k!=='sample_id').map(id=>({id,genotypes:samples.map(s=>{
  const {fields,line}=gt.byId.get(byMeasurement.get(s.id)),v=fields[gt.columns.get(id)];
  if(v===''||v==='.'||v==='NA')return null;
  if(v!==v.trim()||/[\r\n\t]/.test(v))reviewProblem('rsiTsvUnknown',line,id,v);
  return v;
 })}));
 const settings={...config,trait_type:count?'count':'continuous',scale:count?'raw':config?.scale||'raw',min_group:config?.min_group??8};
 if(count){delete settings.power;delete settings.anchor_covariate;delete settings.power_grid;delete settings.bounded_variance;}
 return {method_id:varianceMethod,payload:{...metadata,samples,markers},config:settings,
  ...(parent?{reference_handoff:{...parent,mapping}}:{}),
  ...((parent?.synthetic||matchesSyntheticHandoff(ph,projectionFile))?{synthetic:true}:{})};
}
function varianceBoundPanel(cfg,count){
 if(count)return '';
 const bound=cfg.bounded_variance,option=bound||{};
 const field=(key,label,numeric=false)=>'<label>'+e(t(label))+'<input data-vq-bound="'+key+'" type="'+(numeric?'number':'text')+'" '+(numeric?'step="any" ':'')+(key==='margin'?'':'required ')+'value="'+e(option[key]??'')+'"></label>';
 return '<label><input type="checkbox" data-vq-bounded-toggle'+(bound?' checked':'')+'> '+e(t('vqBound'))+'</label><section data-vq-bound-panel'+(bound?'':' hidden')+'><p>'+e(t('vqBoundHelp'))+'</p>'+field('lower','vqBoundLo',true)+field('upper','vqBoundHi',true)+field('basis','vqBoundBasis')+'<label>'+e(t('vqBoundGenotypes'))+'<textarea data-vq-bound="genotypes" required rows="2">'+e((option.genotypes||[]).join('\n'))+'</textarea></label>'+field('margin','vqBoundMargin')+'<button type="button" data-vq-bounded-apply>'+e(t('vqBoundApply'))+'</button><span role="alert" data-vq-bound-error></span></section>';
}
function bindVarianceBounds(root){
 const toggle=root.querySelector('[data-vq-bounded-toggle]'),panel=root.querySelector('[data-vq-bound-panel]');
 if(!toggle||!panel)return;
 const save=()=>{
  const r=structuredClone(request());
  r.config={...r.config};
  if(toggle.checked){
   const val=key=>panel.querySelector('[data-vq-bound="'+key+'"]').value.trim();
   const options={...r.config.bounded_variance,basis:val('basis'),genotypes:val('genotypes').split(/[\n,，]+/).map(x=>x.trim()).filter(Boolean)};
   for(const k of ['lower','upper'])options[k]=val(k)===''?null:Number(val(k));
   if(val('margin'))options.margin=val('margin');else delete options.margin;
   r.config.bounded_variance=options;
  }
  else delete r.config.bounded_variance;
  return replaceRequest(varianceMethod,r);
 };
 toggle.addEventListener('change',()=>{panel.hidden=!toggle.checked;save();if(toggle.checked)panel.querySelector('input').focus();});
 for(const field of panel.querySelectorAll('[data-vq-bound]'))field.addEventListener('input',save);
 panel.querySelector('[data-vq-bounded-apply]').addEventListener('click',()=>{
  for(const field of panel.querySelectorAll('[data-vq-bound]'))if(!field.reportValidity())return;
  if(!save())return;
  const settings=request().config.bounded_variance,groups=settings.genotypes;
  const valid=settings.lower<settings.upper&&settings.basis&&groups.length>=2&&new Set(groups).size===groups.length&&(!settings.margin||/^[+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(settings.margin));
  if(valid)render();else panel.querySelector('[data-vq-bound-error]').textContent=t('vqBoundCheck');
 });
}
const qtMethod='quantitative_table_scan';
const qtCopy={
 'zh-Hans':['一张表导入','每行一个样本。标记列名写作 g:标记名，协变量写作 cov:名称。缺失填 NA，实测为零填 0。','测量类型','定量性状','已归一化或已处理的实测表达量','性状或基因','测量单位或表达尺度','物种','参考组装','选择 CSV 或 TSV','载入表格','已载入','每个基因型最少独立样本数','检验的均值项','检验的离散度项','均值通过 BY 0.05','离散度通过 BY 0.05','模板'],
 'zh-Hant':['單表匯入','每列一個樣本。標記欄名使用 g:名稱，共變量使用 cov:名稱。缺失填 NA，實測為零填 0。','測量類型','定量性狀','已處理的實測表達量','性狀或基因','單位或表達尺度','物種','參考組裝','選擇 CSV 或 TSV','載入表格','已載入','每個基因型最少獨立樣本數','可檢驗的平均值項','可檢驗的離散度項','平均值通過 BY 0.05','離散度通過 BY 0.05','範本'],
 en:['Import one table','One row per sample. Label markers g:name and covariates cov:name. Use NA for missing and 0 for measured zero.','Measurement','Quantitative phenotype','Measured, processed expression','Trait or gene','Unit or expression scale','Species','Reference assembly','Select a CSV or TSV','Load table','Loaded','Minimum independent samples per genotype','Mean tests estimated','Dispersion tests estimated','Mean BY ≤ 0.05','Dispersion BY ≤ 0.05','Template'],
 fr:['Importer un tableau','Une ligne par échantillon. Préfixes g: pour un marqueur et cov: pour une covariable. NA indique une valeur manquante.','Mesure','Phénotype quantitatif','Expression mesurée et traitée','Caractère ou gène','Unité ou échelle','Espèce','Assemblage','Choisir un CSV ou TSV','Charger','Chargé','Effectif indépendant minimal par génotype','Tests de moyenne estimés','Tests de dispersion estimés','Moyenne BY ≤ 0,05','Dispersion BY ≤ 0,05','Modèle'],
 es:['Importar una tabla','Una fila por muestra. Prefijos g: para marcadores y cov: para covariables. NA indica un dato ausente.','Medición','Fenotipo cuantitativo','Expresión medida y procesada','Rasgo o gen','Unidad o escala','Especie','Ensamblaje','Elija CSV o TSV','Cargar tabla','Cargado','Mínimo de muestras independientes por genotipo','Pruebas de media estimadas','Pruebas de dispersión estimadas','Media BY ≤ 0,05','Dispersión BY ≤ 0,05','Plantilla'],
 ca:['Importa una taula','Una fila per mostra. Prefix g: per als marcadors i cov: per a les covariables. NA indica una dada absent.','Mesura','Fenotip quantitatiu','Expressió mesurada i processada','Tret o gen','Unitat o escala','Espècie','Assemblatge','Tria CSV o TSV','Carrega la taula','Carregada','Mínim de mostres independents per genotip','Proves de mitjana estimades','Proves de dispersió estimades','Mitjana BY ≤ 0,05','Dispersió BY ≤ 0,05','Plantilla'],
 'eu-BI':['Taula bat inportatu','Lagin bat lerro bakoitzeko. g: markatzaileentzat eta cov: kobariableentzat. NA balio falta da.','Neurketa','Fenotipo kuantitatiboa','Neurtutako eta prozesatutako espresioa','Ezaugarria edo genea','Unitatea edo eskala','Espeziea','Erreferentzia','Hautatu CSV edo TSV','Kargatu taula','Kargatuta','Genotipoko gutxieneko lagin independenteak','Batezbestekoaren probak','Sakabanaketaren probak','Batezbestekoa BY ≤ 0,05','Sakabanaketa BY ≤ 0,05','Txantiloia']
};
const qtAuto={'zh-Hans':'按列名自动识别','zh-Hant':'依欄名自動判別',en:'Detect from column name',fr:'Selon le nom de colonne',es:'Detectar por columna',ca:'Detectar per columna','eu-BI':'Zutabe-izenaren arabera'};
function qtText(){return qtCopy[window.OryviaI18n?.locale]||qtCopy.en}
function qtPanel(req,locked){
 const c=qtText(),p=req?.synthetic?{}:(req?.payload||{});
 const fields=[['trait',5],['unit',6],['species',7],['assembly',8]].map(([name,i])=>'<label>'+e(c[i])+'<input '+(i<7?'required':'')+' name="'+name+'" maxlength="200" value="'+e(p[name]||'')+'"></label>').join('');
 const template='sample_id,value,g:marker_1\n';
 return '<section class="ml-pair-input"><h3>'+e(c[0])+'</h3><p>'+e(c[1])+'</p><form data-qt-import><fieldset class="ml-settings" '+(locked?'disabled':'')+'><label>'+e(c[2])+'<select name="kind"><option value="auto">'+e(qtAuto[window.OryviaI18n?.locale]||qtAuto.en)+'</option><option value="phenotype" '+(p.kind==='phenotype'?'selected':'')+'>'+e(c[3])+'</option><option value="expression" '+(p.kind==='expression'?'selected':'')+'>'+e(c[4])+'</option></select></label>'+fields+'<label>'+e(c[12])+'<input name="minimum" type="number" min="3" step="1" required value="'+e(req?.synthetic?8:(req?.config?.min_group??8))+'"></label><label>'+e(c[9])+'<input type="file" required name="tableFile" accept=".tsv,.csv,.txt"></label><a download="association.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent(template)+'">'+e(c[17])+'</a><button class="button" type="submit">'+e(c[10])+'</button></fieldset><p role="alert" data-qt-error></p></form>'+(p.table?'<p role="status">'+e(c[11])+' · '+e(p.trait)+' · '+e(p.unit)+'</p>':'')+'</section>';
}
function bindQt(root){
 const form=root.querySelector('[data-qt-import]');if(!form)return;
 const runButton=root.querySelector('[data-ml-run]');
 form.addEventListener('input',()=>{
  if(runButton)runButton.disabled=true;
  state.inputSequence[qtMethod]=(state.inputSequence[qtMethod]||0)+1;
 });
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();const el=form.elements,file=el.tableFile.files[0];if(!file)return;
  const err=form.querySelector('[data-qt-error]'),seq=(state.inputSequence[qtMethod]||0)+1;
  state.inputSequence[qtMethod]=seq;
  const epoch=state.selectionEpoch;err.textContent='';if(runButton)runButton.disabled=true;
  try{
   if(file.size>8*1024*1024)throw new Error('8 MiB');
   const payload=Object.fromEntries(['kind','trait','unit','species','assembly'].map(k=>[k,el[k].value.trim()]));
   const min_group=Number(el.minimum.value);payload.table=await file.text();
   if(!form.isConnected||state.selectionEpoch!==epoch||file!==el.tableFile.files[0]||state.method!==qtMethod||state.inputSequence[qtMethod]!==seq||state.jobs[qtMethod])return;
   if(!replaceRequest(qtMethod,{method_id:qtMethod,synthetic:false,payload,config:{scale:'raw',min_group}}))throw new Error(state.error);
   render();
  }catch(error){err.textContent=String(error.message||error)}
 });
}
function qtResults(result){
 if(result.method_id!==qtMethod)return '';
 const c=qtText(),s=result.summary||{};
 return '<dl class="ml-settings">'+[['mean_tested',13],['variance_tested',14],['mean_calls_q05',15],['variance_calls_q05',16]].map(([key,i])=>'<div><dt>'+e(c[i])+'</dt><dd>'+e(String(s[key]??'—'))+'</dd></div>').join('')+'</dl>';
}
function varianceImportPanel(req,locked){
 const p=req?.payload||{},disable=locked?' disabled':'';
 const count=req?.config?.trait_type==='count';
 const type='<label>'+e(t('vqType'))+'<select name="trait_type"><option value="continuous"'+(count?'':' selected')+'>'+e(t('vqContinuous'))+'</option><option value="count"'+(count?' selected':'')+'>'+e(t('vqCount'))+'</option></select></label><p data-vq-exposure-help'+(count?'':' hidden')+'>'+e(t('vqExposure'))+' '+e(t('vqExposureComplete'))+'</p>';
 const text=(name,label)=>'<label>'+e(t(label))+'<input name="'+name+'" required maxlength="200" value="'+e(p[name]||'')+'"></label>';
 const file=(name,label)=>{
  const headers=name==='phenotypes'?'sample_id\ty\tpopulation\tcluster\trole\tcov:PC1'+(count?'\texposure':'')+'\n':'sample_id\tmarker_1\tmarker_2\n';
  return '<label>'+e(t(label))+'<input type="file" name="'+name+'" accept=".tsv,.txt,text/tab-separated-values" required></label><a class="button small" download="vqtl_'+name+'.tsv" href="data:text/tab-separated-values;charset=utf-8,'+encodeURIComponent(headers)+'">'+e(t('template'))+'</a>';
 };
 const loaded=p.samples?.length&&p.markers?.length?'<p role="status" tabindex="-1" data-vq-loaded>'+e(t('vqLoaded'))+' · '+p.samples.length+' '+e(t('vqSamples'))+' · '+p.markers.length+' '+e(t('vqMarkers'))+'</p>':'';
 return '<section class="ml-pair-input"><h3>'+e(t('vqTitle'))+'</h3><form data-vq-import><fieldset class="ml-settings"'+disable+'><legend>'+e(t('vqTraitFile'))+'</legend>'+type+'<p>'+e(t('vqTraitHelp'))+' '+e(t('vqMissing'))+'</p><p>'+e(t('vqRoleHelp'))+'</p>'+file('phenotypes','vqTraitFile')+text('species','vqSpecies')+text('assembly','vqAssembly')+text('trait','vqTrait')+text('unit','vqUnit')+'</fieldset><fieldset class="ml-settings"'+disable+'><legend>'+e(t('vqGenFile'))+'</legend><p>'+e(t('vqGenHelp'))+'</p>'+file('genotypes','vqGenFile')+'</fieldset><button class="button" type="submit"'+disable+'>'+e(t('vqLoad'))+'</button><p role="alert" data-vq-error></p></form>'+loaded+'</section>';
}
function varianceParameters(req){
 if(!req)return '';
 const cfg=req.config||{},sel=cfg.scale||'raw',disabled=state.busy?' disabled':'';
 const count=cfg.trait_type==='count';
 const scales=count?[['raw','vqRaw']]:[['raw','vqRaw'],['log','vqLog'],['fixed_power','vqFixed'],['calibrated_power','vqPower'],['quantile_power','vqQuantile']];
 const replicates='<label>'+e(t('vqRep'))+'<select data-vq-setting="cluster_mode">'+[['all','vqAll'],['one_per_cluster','vqOne']].map(([v,k])=>'<option value="'+v+'"'+((cfg.cluster_mode||'all')===v?' selected':'')+'>'+e(t(k))+'</option>').join('')+'</select></label>';
 const fitted=['quantile_power','calibrated_power'].includes(sel);
 const grid=fitted?'<label>'+e(t('vqGrid'))+'<select data-vq-setting="power_grid">'+[['compressive','vqCompress'],['bidirectional','vqBoth']].map(([value,key])=>'<option value="'+value+'"'+((cfg.power_grid||'compressive')===value?' selected':'')+'>'+e(t(key))+'</option>').join('')+'</select></label>':'';
 const anchor=sel==='quantile_power'?'<label>'+e(t('vqAnchor'))+'<input type="number" min="1" max="64" step="1" required data-vq-setting="anchor_covariate" value="'+e(cfg.anchor_covariate??1)+'"></label>':'';
 const power=sel==='fixed_power'?'<label>λ <input type="number" min="-2" max="2" step="any" required data-vq-setting="power" value="'+e(cfg.power??1)+'"></label>':'';
 return '<fieldset class="ml-settings"'+disabled+'><legend>'+e(t('parameters'))+'</legend><label>'+e(t('vqScale'))+'<select data-vq-setting="scale"'+(count?' disabled':'')+'>'+scales.map(([v,key])=>'<option value="'+v+'"'+(sel===v?' selected':'')+'>'+e(t(key))+'</option>').join('')+'</select></label>'+power+anchor+grid+replicates+varianceBoundPanel(cfg,count)+'<label>'+e(t('vqMin'))+'<input type="number" min="3" step="1" required data-vq-setting="min_group" value="'+e(cfg.min_group??8)+'"></label></fieldset>';
}
function bindVariance(root){
 bindVarianceBounds(root);
 const form=root.querySelector('[data-vq-import]');
 if(!form)return;
 form.elements.trait_type.addEventListener('change',()=>{
  const count=form.elements.trait_type.value==='count';
  form.querySelector('[data-vq-exposure-help]').hidden=!count;
  const link=form.querySelector('[download="vqtl_phenotypes.tsv"]');
  link.href='data:text/tab-separated-values;charset=utf-8,'+encodeURIComponent('sample_id\ty\tpopulation\tcluster\trole\tcov:PC1'+(count?'\texposure':'')+'\n');
 });
 for(const el of root.querySelectorAll('[data-vq-setting]')){
  el.addEventListener('change',()=>{
   if(!el.reportValidity()||state.busy)return;
   const r=structuredClone(request()),key=el.dataset.vqSetting;
   r.config={...r.config,[key]:['scale','cluster_mode','power_grid'].includes(key)?el.value:Number(el.value)};
   if(key==='scale'&&el.value==='fixed_power')r.config.power??=1;
   if(key==='scale'&&!['quantile_power','calibrated_power'].includes(el.value))delete r.config.power_grid;
   if(key==='scale'&&el.value!=='quantile_power')delete r.config.anchor_covariate;
   if(key==='scale'&&el.value!=='fixed_power')delete r.config.power;
   if(replaceRequest(varianceMethod,r))render();
  });
 }
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();
  const ph=form.elements.phenotypes.files[0],gt=form.elements.genotypes.files[0],button=form.querySelector('[type=submit]'),error=form.querySelector('[data-vq-error]');
  if(!ph||!gt||button.disabled||state.jobs[varianceMethod])return;
  const epoch=state.selectionEpoch,seq=state.inputSequence[varianceMethod],traitType=form.elements.trait_type.value,meta={};
  for(const k of ['species','assembly','trait','unit']){
   meta[k]=form.elements[k].value.trim();
   if(!meta[k]){form.elements[k].focus();return;}
  }
  button.disabled=true;error.textContent='';
  try{
   if(ph.size>20*1024**2||gt.size>20*1024**2)throw Error(t('vqFileLimit'));
   const [phenotypes,genotypes]=await Promise.all([ph.text(),gt.text()]);
   if(!form.isConnected||state.method!==varianceMethod||state.jobs[varianceMethod]||state.selectionEpoch!==epoch||state.inputSequence[varianceMethod]!==seq||ph!==form.elements.phenotypes.files[0]||gt!==form.elements.genotypes.files[0])return;
   if(traitType!==form.elements.trait_type.value||Object.entries(meta).some(([key,value])=>form.elements[key].value.trim()!==value))return;
   const next=requestFromVarianceTables(phenotypes,genotypes,meta,{...request()?.config,trait_type:traitType},state.entryContext?.projectionFile);
   if(!replaceRequest(varianceMethod,next))throw Error(state.error);
   render();root.querySelector('[data-vq-loaded]')?.focus();
  }catch(exc){error.textContent=exc.message;}
  finally{button.disabled=false;}
 });
}
Object.assign(L,{
 driftExamples:['选择模拟示例','選擇模擬示例','Choose a simulated example','Choisir un exemple simulé','Elegir un ejemplo simulado','Aukeratu adibide simulatu bat','Trieu un exemple simulat'],
 driftLeaf:['叶端等位基因计数','葉端等位基因計數','Allele count at a tip','Comptage allélique à une feuille','Recuento alélico en una hoja','Hosto bateko alelo kopurua','Recompte al·lèlic en una fulla'],
 driftJoint:['三个节点的联合频率路径','三個節點的聯合頻率路徑','Joint frequencies along three nodes','Fréquences conjointes sur trois nœuds','Frecuencias conjuntas en tres nodos','Hiru nodotako maiztasun bateratuak','Freqüències conjuntes en tres nodes'],
 driftLeafHelp:['输入亲本等位基因频率、分支平均漂变时间和叶端基因拷贝数，比较两种中性过程的计数分布。','輸入親本等位基因頻率、分支平均漂變時間及葉端基因拷貝數，比較兩種中性過程的計數分布。','Compare two neutral count distributions using the parental allele frequency, mean branch drift time and number of sampled gene copies.','Comparer deux distributions neutres à partir de la fréquence parentale, du temps moyen de dérive et du nombre de copies échantillonnées.','Compare dos distribuciones neutras con la frecuencia parental, el tiempo medio de deriva y el número de copias muestreadas.','Alderatu bi banaketa neutral gurasoaren alelo-maiztasuna, batez besteko jito-denbora eta lagindutako gene-kopuruak erabilita.','Compareu dues distribucions neutres amb la freqüència parental, el temps mitjà de deriva i el nombre de còpies mostrejades.'],
 driftJointHelp:['示例含三种模拟历史。沿同一条有向路径追踪三个节点的联合抽样，可查看相邻变化的协方差、抵消和相容历史的后验质量。','示例含三種模擬歷史。沿同一條有向路徑追蹤三個節點的聯合抽樣，可查看相鄰變化的共變異數、抵消及相容歷史的後驗質量。','Three simulated histories illustrate how joint draws along the same directed path determine covariance, cancellation and posterior mass on compatible histories.','Trois histoires simulées illustrent la covariance des variations successives, leur compensation et la masse a posteriori des histoires compatibles sur un même chemin orienté.','Tres historias simuladas ilustran la covarianza de cambios sucesivos, su compensación y la masa posterior de las historias compatibles en una misma ruta dirigida.','Hiru historia simulaturekin, noranzko bereko ibilbideko aldaketen kobariantza, konpentsazioa eta historia bateragarrien a posteriori probabilitatea ikus daitezke.','Tres històries simulades il·lustren la covariància dels canvis successius, la compensació i la massa posterior de les històries compatibles en un mateix camí dirigit.'],
 driftLoad:['载入所选示例','載入所選示例','Load selected example','Charger l’exemple choisi','Cargar el ejemplo elegido','Kargatu hautatutako adibidea','Carregueu l’exemple triat'],
 driftDownload:['下载示例 JSON','下載示例 JSON','Download example JSON','Télécharger l’exemple JSON','Descargar el ejemplo JSON','Deskargatu adibidea JSON formatuan','Descarregueu l’exemple JSON']
});
Object.assign(L,{
 bgPair:['样本与配对空白的净计数率','樣本與配對空白的淨計數率','Net rate with paired blanks','Taux net avec blancs appariés','Tasa neta con blancos emparejados','Tasa garbia zuri parekatuekin','Taxa neta amb blancs aparellats'],
 bgBlank:['同批空白文库与目标组成','同批空白文庫與目標組成','Target composition against batch-matched blanks','Composition cible par rapport aux blancs du même lot','Composición objetivo frente a blancos del mismo lote','Helburu-konposizioa eta lote bereko kontrol zuriak','Composició objectiu respecte als blancs del mateix lot'],
 bgPairHelp:['从样本和配对空白的观测计数及暴露量估计净信号率和区间。','從樣本及配對空白的觀測計數與暴露量估計淨訊號率及區間。','Use counts and exposures from samples and paired blanks to estimate a net signal rate and its interval.','Estimez le taux net et son intervalle à partir des comptages et des expositions des échantillons et de leurs blancs appariés.','Estime la tasa neta y su intervalo con los recuentos y exposiciones de muestras y blancos emparejados.','Kalkulatu seinale-tasa garbia eta haren tartea laginen eta kontrol zuri parekatuen kopuru eta esposizioetatik.','Estimeu la taxa neta i el seu interval amb els recomptes i les exposicions de les mostres i dels blancs aparellats.'],
 bgBlankHelp:['每个文库提供特征计数和总数。独立的三组空白分别用于拟合、选择模型和校准，再与同批目标文库比较。','每個文庫提供特徵計數及總數。以三組獨立空白分別擬合、選擇模型及校準，再與同批目標文庫比較。','Each library supplies a feature count and total. Separate blank libraries fit, select and calibrate the model before comparison with targets from the same batch.','Chaque bibliothèque fournit un comptage et un total. Des blancs indépendants servent à ajuster, choisir et étalonner le modèle avant comparaison aux cibles du même lot.','Cada biblioteca aporta un recuento y un total. Grupos independientes de blancos ajustan, seleccionan y calibran el modelo antes de comparar los objetivos del mismo lote.','Liburutegi bakoitzak ezaugarriaren kopurua eta guztizkoa ematen ditu. Kontrol zuri bereiziak erabiltzen dira eredua doitu, hautatu eta kalibratzeko, lote bereko helburuekin alderatu aurretik.','Cada biblioteca aporta un recompte i un total. Grups independents de blancs ajusten, seleccionen i calibren el model abans de comparar els objectius del mateix lot.']
});
const selectedDemoModes={};
Object.assign(L,{
 efDefault:['效应、等效与不确定','效應、等效與不確定','Meaningful, equivalent and unresolved effects','Effets pertinents, équivalents ou incertains','Efectos relevantes, equivalentes e inciertos','Efektu esanguratsuak, baliokideak eta ebatzi gabeak','Efectes rellevants, equivalents i incerts'],
 efDefaultHelp:['三个以毫米计的模拟效应使用同一个 0.1 mm 最小界值，比较效应估计、精度和多重校正后的结论。','三個以毫米計的模擬效應使用相同的 0.1 mm 最小界值，比較效應估計、精度及多重校正後的結論。','Three simulated effects share a practical margin of 0.1 mm. Compare estimates, precision and multiplicity-adjusted conclusions.','Trois effets simulés partagent une marge pratique de 0,1 mm. Comparez estimations, précision et conclusions ajustées.','Tres efectos simulados comparten un margen práctico de 0,1 mm. Compare estimaciones, precisión y conclusiones ajustadas.','Hiru efektu simulatuek 0,1 mm-ko atalase praktikoa partekatzen dute. Alderatu estimazioak, zehaztasuna eta konparazio anitzetarako doitutako ondorioak.','Tres efectes simulats comparteixen un marge pràctic de 0,1 mm. Compareu estimacions, precisió i conclusions ajustades.'],
 efReplication:['重复验证','重複驗證','Independent replication','Réplication indépendante','Réplica independiente','Erreplikazio independentea','Rèplica independent'],
 efRepHelp:['两次独立研究使用相同单位和方向。查看哪些界值结论在两次研究中均获支持。','兩次獨立研究使用相同單位及方向。查看哪些界值結論在兩次研究中均獲支持。','Two independent studies use the same unit and effect direction. Inspect which threshold claims hold in both.','Deux études indépendantes utilisent la même unité et le même sens de l’effet. Examinez les conclusions confirmées dans les deux études.','Dos estudios independientes usan la misma unidad y dirección. Compruebe qué conclusiones se sostienen en ambos.','Bi ikerketa independentek unitate eta efektu-noranzko bera erabiltzen dute. Egiaztatu bietan zein atalase-ondoriok irauten duen.','Dos estudis independents utilitzen la mateixa unitat i direcció. Comproveu quines conclusions es mantenen en tots dos.'],
 efPrior:['给定先验的区间概率','給定先驗的區間機率','Posterior region probabilities','Probabilités a posteriori par région','Probabilidades posteriores por región','Tarteetako a posteriori probabilitateak','Probabilitats posteriors per regió'],
 efPriorHelp:['本例指定均值为零、标准差为 0.2 mm 的正态先验和正态似然，估计效应位于三个区域的后验概率。','本例指定均值為零、標準差為 0.2 mm 的常態先驗與常態概似，估計效應落入三個區域的後驗機率。','This example specifies a zero-centred normal prior with SD 0.2 mm and a Gaussian likelihood to estimate posterior probability in three regions.','Cet exemple utilise un a priori normal centré d’écart-type 0,2 mm et une vraisemblance gaussienne pour trois probabilités a posteriori.','Este ejemplo usa una priori normal centrada con DE 0,2 mm y una verosimilitud gaussiana para estimar tres probabilidades posteriores.','Adibideak zeroan zentratutako 0,2 mm-ko desbideratze estandarreko a priori normala eta egiantza gaussiarra erabiltzen ditu hiru tartetako probabilitateak kalkulatzeko.','Aquest exemple fa servir una a priori normal centrada amb DE 0,2 mm i una versemblança gaussiana per estimar tres probabilitats posteriors.'],
 efChart:['效应大小与实际意义','效應大小與實際意義','Effect size and practical relevance','Amplitude et pertinence pratique','Magnitud y relevancia práctica','Efektuaren tamaina eta garrantzi praktikoa','Magnitud i rellevància pràctica'],
 efMargin:['实际意义界值','實際意義界值','Practical margin','Marge pratique','Margen práctico','Atalase praktikoa','Marge pràctic'],
 efScaleKey:['点表示估计，横线表示置信区间，中央竖线为零。','點表示估計，橫線表示信賴區間，中央豎線為零。','Points show estimates, bars show confidence intervals, and the centre line is zero.','Les points indiquent les estimations, les barres les intervalles de confiance et le caractère central le zéro.','Los puntos muestran estimaciones, las barras intervalos de confianza y la línea central el cero.','Puntuak estimazioak dira, barrak konfiantza-tarteak eta erdiko marra zeroa.','Els punts indiquen estimacions, les barres intervals de confiança i la línia central el zero.'],
 efBandKey:['阴影为预设等效区。判断使用 Holm 校正后的界值检验。','陰影為預設等效區。判斷使用 Holm 校正後的界值檢定。','Shading marks the prespecified equivalence region. Labels report Holm-adjusted threshold tests.','La zone ombrée représente la région d’équivalence définie à l’avance. Les conclusions reposent sur des tests de seuil ajustés par Holm.','El sombreado indica la región de equivalencia predefinida. Las conclusiones proceden de pruebas de umbral ajustadas por Holm.','Itzalak aurrez ezarritako baliokidetasun-tartea adierazten du. Emaitzak Holm bidez zuzendutako atalase-probetakoak dira.','L’ombrejat indica la regió d’equivalència predefinida. Les conclusions provenen de proves de llindar ajustades per Holm.'],
 efAbove:['高于正界值','高於正界值','Above the positive margin','Au-dessus de la marge positive','Por encima del margen positivo','Atalase positibotik gora','Per damunt del marge positiu'],
 efBelow:['低于负界值','低於負界值','Below the negative margin','Sous la marge négative','Por debajo del margen negativo','Atalase negatibotik behera','Per sota del marge negatiu'],
 efWithin:['落在等效区内','落在等效區內','Within the equivalence region','Dans la région d’équivalence','Dentro de la región de equivalencia','Baliokidetasun-tartean','Dins la regió d’equivalència'],
 efUnresolved:['证据尚不足','證據尚不足','Unresolved','Non résolu','Sin resolver','Ebatzi gabe','Sense resoldre'],
 efMagnitude:['仅估算效应大小','僅估算效應大小','Magnitude only','Amplitude seule','Solo tamaño del efecto','Tamaina soilik','Només mida de l’efecte']
});
Object.assign(L,{
 popDemoDefault:['相同单位的群体比较','相同單位的族群比較','Population contrast in a common unit','Comparaison en unité commune','Comparación con una unidad común','Populazioen konparazioa unitate berean','Comparació amb una unitat comuna'],
 popDemoDefaultHelp:['两组均以厘米记录株高。按相同的环境组成对比均值和分布。','兩組均以公分記錄株高。依相同的環境組成比較平均值及分布。','Both groups record plant height in centimetres. Compare their means and distributions at the same mix of environments.','Les deux groupes mesurent la hauteur en centimètres. Comparez leurs moyennes et distributions à composition environnementale identique.','Ambos grupos miden la altura en centímetros. Compare medias y distribuciones con la misma composición de ambientes.','Bi taldeek zentimetrotan neurtu dute landarearen altuera. Alderatu batezbestekoak eta banaketak inguruneen osaera berdinduta.','Ambdós grups mesuren l’alçària en centímetres. Compareu mitjanes i distribucions amb la mateixa composició d’ambients.'],
 popDemoUnits:['厘米与毫米换算','公分與毫米換算','Centimetres and millimetres','Centimètres et millimètres','Centímetros y milímetros','Zentimetroak eta milimetroak','Centímetres i mil·límetres'],
 popDemoUnitsHelp:['两组用相同方法测量成熟籽粒长度，A 组记录厘米，B 组记录毫米。各组的测量对象、分母和观察窗一致时，可换算并以厘米比较。','兩組以相同方法測量成熟籽粒長度，A 組以公分記錄，B 組以毫米記錄。測量對象、分母及觀察窗一致時，可換算並以公分比較。','Both groups measure mature grain length by the same protocol. A records centimetres and B millimetres. Match the endpoint, denominator and observation window before comparing in centimetres.','Les deux groupes mesurent la longueur des grains mûrs selon le même protocole, A en centimètres et B en millimètres. Vérifiez le caractère, le dénominateur et la fenêtre d’observation avant la comparaison en centimètres.','Ambos grupos miden la longitud de los granos maduros con el mismo protocolo, A en centímetros y B en milímetros. Compruebe la variable, el denominador y la ventana de observación antes de comparar en centímetros.','Bi taldeek ale helduen luzera protokolo berarekin neurtzen dute, A-k zentimetrotan eta B-k milimetrotan. Egiaztatu ezaugarria, izendatzailea eta behaketa-aldia zentimetrotan alderatu aurretik.','Ambdós grups mesuren la llargada dels grans madurs amb el mateix protocol, A en centímetres i B en mil·límetres. Comproveu la variable, el denominador i la finestra d’observació abans de comparar en centímetres.'],
 popDemoAbsent:['一个群体不具备该性状','一個族群不具備該性狀','Trait inapplicable in one group','Caractère non applicable à un groupe','Rasgo no aplicable a un grupo','Ezaugarria ezin zaio talde bati aplikatu','Tret no aplicable a un grup'],
 popDemoAbsentHelp:['测量已长出的芒的长度。B 组无芒，每根芒的平均长度在该组没有定义。示例保留缺失值并说明可比较的范围。','測量已長出的芒的長度。B 組無芒，每根芒的平均長度在該組沒有定義。示例保留缺失值並說明可比較的範圍。','The endpoint is length per existing awn. B is awnless, so its mean per awn is undefined. Missing values remain explicit in the comparison.','Le caractère est la longueur par arête présente. Le groupe B est sans arêtes et sa moyenne par arête est indéfinie. Les valeurs manquantes restent explicites.','La variable es la longitud por arista presente. El grupo B carece de aristas y su media por arista no está definida. Se conservan los valores faltantes.','Aldagaia dagoen bizar bakoitzaren luzera da. B taldeak ez du bizarrik eta haren bizar bakoitzeko batezbestekoa ez dago definituta. Falta diren balioak bere horretan uzten dira.','La variable és la llargada per aresta present. El grup B no té arestes i la seva mitjana per aresta és indefinida. Es conserven els valors mancants.']
});
const reviewedModes={
 ancestral_variance:[['leaf_counts','driftLeaf','driftLeafHelp'],['joint_path','driftJoint','driftJointHelp',jointDriftExample]],
 background_likelihood:[['paired_counts','bgPair','bgPairHelp'],['blank_composition','bgBlank','bgBlankHelp',blankCompositionExample]],
 population_bias:[['common_units','popDemoDefault','popDemoDefaultHelp'],['mixed_units','popDemoUnits','popDemoUnitsHelp',()=>populationUnitExample(true)],['inapplicable','popDemoAbsent','popDemoAbsentHelp',()=>populationUnitExample(false)]],
 effect_relevance:[['threshold','efDefault','efDefaultHelp'],['replication','efReplication','efRepHelp',()=>effectExample('replication')],['prior','efPrior','efPriorHelp',()=>effectExample('prior')]]
};
function jointDriftExample(){
 const path=['root','middle','tip'];
 return {method_id:'ancestral_variance',synthetic:true,config:{mode:'joint_path'},payload:{
  path,states:['A1','A2','OTHER'],known_a_states:['A1','A2'],other_state:'OTHER',
  histories:[
   {id:'H1',weight:.6,path,particles:[
    {weight:.25,draw:[[.10,.20,.70],[.30,.10,.60],[.20,.25,.55]]},
    {weight:.75,draw:[[.20,.10,.70],[.40,.25,.35],[.45,.20,.35]]}]},
   {id:'H2',weight:.3,path:['prior',...path],particles:[
    {weight:.6,draw:[[.35,.10,.55],[.20,.30,.50],[.10,.15,.75]]},
    {weight:.4,draw:[[.40,.25,.35],[.10,.30,.60],[.27,.08,.65]]}]},
   {id:'H3',weight:.1,path:['root','tip']}
  ]}};
}
function blankCompositionExample(){
 const libraries=[];
 for(const [role,counts] of Object.entries({fit:[1,6,3,2,5,1,4,2],tune:[1,4,2,6],calibrate:[2,1,3,1,5,2,4,2,3,5,0,7,1,2,4,3,2,1,2,3],target:[3,11]})){
  counts.forEach((count,i)=>libraries.push({id:role+'-'+(i+1),role,count,total:100,batch:'B1'}));
 }
 return {method_id:'background_likelihood',synthetic:true,config:{mode:'blank_composition'},payload:{unit:'reads per library',feature:'feature-A',libraries}};
}
function populationUnitExample(mixedUnits){
 const groupMeasures={},rows=[];
 for(const group of ['A','B']){
  const applicable=mixedUnits||group==='A';
  const unit=mixedUnits&&group==='B'?'mm':'cm';
  groupMeasures[group]={endpoint:mixedUnits?'mature grain length':'length of existing awns',basis:mixedUnits?'per mature grain':'per existing awn',window:'grain maturity',protocol:mixedUnits?'longitudinal caliper length':'awn base to tip',unit,applicable};
  for(const [index,offset] of [-.02,0,.01,.03].entries()){
   for(const [stratum,shift] of [['E1',0],['E2',.04]]){
    const length=.72+shift+offset+(group==='B'?.05:0);
    rows.push({id:[group,stratum,index+1].join('-'),group,stratum,y:applicable?(unit==='mm'?10*length:length):null});
   }
  }
 }
 return {method_id:'population_bias',synthetic:true,config:{},payload:{species:'Oryza sativa',trait:mixedUnits?'Mature grain length':'Length per existing awn',unit:'cm',groups:['A','B'],group_measurements:groupMeasures,rows}};
}
function effectExample(variant){
 const effects=[{id:'E1',estimate:.24,se:.03},{id:'E2',estimate:.03,se:.005},{id:'E3',estimate:.22,se:.16}];
 const config={threshold:.1,confidence:.95,threshold_source:'illustrative margin'};
 if(variant==='replication'){
  const repeats=[[.21,.035],[.025,.008],[-.04,.14]];
  effects.forEach((effect,i)=>{effect.df=55;effect.replication={source:'independent simulated cohort',estimate:repeats[i][0],se:repeats[i][1],df:49,independent:true}});
 }else config.prior_sd=.2;
 return {method_id:'effect_relevance',synthetic:true,config,payload:{unit:'mm',effects}};
}
function reviewExamplePanel(id,req,locked){
 const opts=reviewedModes[id],key=selectedDemoModes[id]??req?.config?.mode;
 const current=opts.find(row=>row[0]===key)||opts[0];
 const choices=opts.map(([value,label])=>'<option value="'+value+'"'+(value===current[0]?' selected':'')+'>'+e(t(label))+'</option>').join('');
 return '<fieldset class="ml-settings" data-model-examples'+(locked?' disabled':'')+'><legend>'+e(t('synthetic'))+'</legend><label>'+e(t('driftExamples'))+'<select data-demo-mode>'+choices+'</select></label><p data-demo-note>'+e(t(current[2]))+'</p><div class="ml-actions"><button class="button" type="button" data-demo-load>'+e(t('driftLoad'))+'</button><button class="button" type="button" data-demo-download>'+e(t('driftDownload'))+'</button></div></fieldset>';
}
function selectReviewExample(root,download){
 const el=root.querySelector('[data-demo-mode]'),id=state.method,opts=reviewedModes[id];
 if(!opts||!el||el.closest('fieldset').disabled)return;
 const selected=opts.find(row=>row[0]===el.value);
 if(!selected)return;
 if(!selected[3])return useExample(download);
 const example=selected[3]();
 if(download){save(example,'ORYVIA_'+id+'_'+el.value+'_synthetic.json');return}
 if(replaceRequest(id,example))render();
}
function bindReviewExamples(root){
 const modes=root.querySelector('[data-demo-mode]');
 if(!modes)return;
 const id=state.method;
 modes.addEventListener('change',()=>{selectedDemoModes[id]=modes.value;root.querySelector('[data-demo-note]').textContent=t(reviewedModes[id].find(row=>row[0]===modes.value)[2])});
 root.querySelector('[data-demo-load]').addEventListener('click',()=>selectReviewExample(root,false));
 root.querySelector('[data-demo-download]').addEventListener('click',()=>selectReviewExample(root,true));
}
const historicalCompanions={
 historical_weak_full:'bayesian_sparse', historical_og_sets:'multitrait_set',
 historical_set_contribution:'mobius_contributions', historical_nongaussian:'observation_likelihood',
 historical_host_background:'environment_structure', historical_direction_closure:'sign_state_agreement',
 historical_interaction:'pair_identifiability', historical_order_dominance:'carrier_comparison'
};
L.relatedNewRun=['打开相关分析','開啟相關分析','Open related analysis','Ouvrir une analyse associée','Abrir un análisis relacionado','Ireki erlazionatutako analisia','Obre una anàlisi relacionada'];
function companionAction(m){
 const next=state.catalog?.methods.find(v=>v.id===historicalCompanions[m.id]&&v.callable);
 return next?'<button type="button" class="button" data-ml-related="'+e(next.id)+'">'+e(t('relatedNewRun'))+' · '+e(title(next))+' →</button>':'';
}

function methodInputTransfer(m){
 const actions='<div class="ml-actions"><button class="button" type="button" data-ml-template>'+e(t('template'))+
  '</button><button type="button" class="button ml-file-control" data-ml-choose-file>'+e(t('upload'))+
  '</button><input type="file" data-ml-file accept=".json,application/json" hidden></div>';
 if(m.id==='bayesian_mr_cause'){
  return '<section class="ml-transfer ml-cause-transfer" aria-labelledby="ml-cause-import"><h3 id="ml-cause-import">'+
   e(t('mrImportHeading'))+'</h3><p>'+e(t('mrImportHelp'))+'</p>'+actions+'</section>';
 }
 if(m.id==='bayesian_gformula'||(m.input_required&&!window.OryviaStudyUI?.handles(m.id)&&!window.OryviaSignalUI?.handles(m.id)&&!window.OryviaBayesianUI?.handles(m.id)&&!['functional_evidence',qtMethod,varianceMethod,'reference_noise_filter'].includes(m.id)&&!reviewedModes[m.id])){
  return '<section class="ml-transfer ml-actionable-transfer" aria-labelledby="ml-data-import"><h3 id="ml-data-import">'+e(t('importHeading'))+'</h3><p>'+e(t('importHelp'))+'</p>'+actions+'</section>';
 }
 return '<details class="ml-transfer"><summary>'+e(t('template'))+' / JSON</summary><p>'+e(t('importHelp'))+'</p>'+actions+'</details>';
}
function inputPreflight(r,method){
 const issues=method==='bayesian_mr_cause'?causeIssues(r):method==='bayesian_gformula'?causalIssues(r):[];
 return issues.length?'<strong>'+e(t('preflightHeading'))+'</strong><ul>'+issues.map(([label,detail])=>'<li>'+e(label)+(detail?' · '+e(detail):'')+'</li>').join('')+'</ul>':'';
}
function syncInputPreflight(root,r){
 const status=root.querySelector('[data-ml-preflight]');
 if(status)status.innerHTML=inputPreflight(r,state.method);
 const button=root.querySelector('[data-ml-run]');
 if(button)button.disabled=state.busy||!!state.inputLoading[state.method]||!countsReady(r);
}
function inputPanel(m){
 const r=request(),otherRoute=(routes[m.route]||m.route)!=='method-library',reading=!!state.inputLoading[m.id];
 return (state.entryContext&&(state.entryContext.workflow_id&&state.entryContext.workflow_id===window.OryviaWorkflow?.state.result?.id||state.entryContext.parent_run_id&&state.entryContext.parent_run_id===S.result?.run_id)?'<p class="ml-continuation">'+e(window.OryviaWorkflowSupplement?.t('source')||'Source')+' · <code>'+e(state.entryContext.workflow_id||state.entryContext.parent_run_id)+'</code> <button class="button small" data-view="'+(state.entryContext.parent_run_id?'results':'workflow')+'">'+e(window.OryviaWorkflowSupplement?.t('continue')||'Continue')+' →</button></p>':'')+'<div class="ml-inputs '+(m.id==='categorical_association'?'ml-categorical-inputs':'')+'">'+(reviewedModes[m.id]?reviewExamplePanel(m.id,r,state.busy||reading):m.id==='reference_noise_filter'?window.OryviaReferenceFilter.panel(r,state.busy||reading):m.id===qtMethod?qtPanel(r,state.busy||reading):m.id===varianceMethod?varianceImportPanel(r,state.busy||reading):window.OryviaStudyUI?.handles(m.id)?window.OryviaStudyUI.inputPanel(m,r,state.busy||reading,state.entryContext):window.OryviaSignalUI?.handles(m.id)?window.OryviaSignalUI.inputPanel(m,r,state.busy||reading,state.entryContext):window.OryviaBayesianUI?.handles(m.id)?window.OryviaBayesianUI.inputPanel(m,r,state.busy||reading,state.entryContext):m.id==='functional_evidence'?window.OryviaFunctionalUI?.inputPanel(r,m,state.busy||reading)||'':isMemberModel(m.id,r?.config?.mode)?'<p class="ml-input-guidance">'+e(memberLabel('input'))+'</p>':m.id==='pair_identifiability'?pairInputPanel():m.id==='bayesian_gformula'?causalInputPanel():m.id==='bayesian_mr_cause'?causeInputPanel(m):m.id==='categorical_association'?countPanel():(m.callable&&savedResultMethods.has(m.id)?'<p class="ml-input-guidance">'+e(t('savedInputGuidance'))+'</p><details class="ml-input-contract"><summary>'+e(t('inputSpecification'))+'</summary><ul>'+m.inputs.map(v=>'<li>'+e(v)+'</li>').join('')+'</ul></details>':'<ul>'+(localized(m).inputs||m.inputs).map(v=>'<li>'+e(v)+'</li>').join('')+'</ul>'))+signalEditor(m,r)+reviewTsvPanel(m.id,r,state.busy||reading)+'<div class="ml-actions">'+(m.id==='posterior_recovery'?'<button class="button primary" data-ml-configure-bayes>'+t('configureBayes')+' →</button>':'')+(historicalCompanions[m.id]?companionAction(m):otherRoute?'<button class="button primary" data-ml-open>'+t('open')+' →</button>':'')+(m.callable&&(!m.input_required||m.id==='bayesian_mr_cause')&&m.id!=='phase_order'&&!reviewedModes[m.id]&&!variantMethods[m.id]?'<button class="button" data-ml-example>'+t(m.id==='bayesian_mr_cause'?'synthetic':'example')+(m.id==='bayesian_mr_cause'?' · 100,000 SNP':'')+'</button>':'')+'</div>'+(m.callable?(savedResultMethods.has(m.id)?savedSourceMarkup():'')+methodInputTransfer(m)+'<p class="ml-source-state" role="status">'+t(reading?'inputLoading':r?(r.synthetic?'synthetic':'userData'):'pending')+(r?.run_id?' · '+e(r.run_id):'')+'</p>'+parameters()+(['bayesian_mr_cause','bayesian_gformula'].includes(m.id)?'<div class="ml-preflight" data-ml-preflight aria-live="polite">'+inputPreflight(r,m.id)+'</div>':'')+(window.OryviaCompleteUI?.readinessPanel(r,m.id)||'')+'<button class="button primary" data-ml-run '+(!countsReady(r)||state.busy||reading||m.id in signalDraft?'disabled':'')+'>'+t(state.busy?'running':'run')+' →</button>':'<p class="ml-note">'+t('historyNote')+'</p>'+relatedMethods(m))+(m.callable?relatedMethods(m):'')+contractPanel(m)+'</div>';
}
Object.assign(L,{
 definition:['完整推断定义（英文原文）','完整推斷定義（英文原文）','Full inference definition (English)','Définition complète (original anglais)','Definición completa (original inglés)','Inferentziaren definizino osoa (ingelesez)','Definició completa (original anglès)'],
 definitionNote:['逐项查看估计对象、分析单位、损失、区间和校正范围。这里呈现计算模块保存的原始定义。','逐項檢視估計對象、分析單位、損失、區間及校正範圍。此處呈現計算模組保存的原始定義。','Inspect the target, analysis unit, loss, interval and correction scope. These are the definitions retained by the calculation module.','Consultez la cible, l’unité, la perte, les intervalles et les corrections conservés par le module de calcul.','Consulte el objetivo, la unidad, la pérdida, los intervalos y las correcciones que conserva el módulo de cálculo.','Ikusi kalkulu-moduluak gordetako helburua, analisi-unitatea, galera, tarteak eta zuzenketen irismena.','Consulta l’objectiu, la unitat, la pèrdua, els intervals i les correccions que conserva el mòdul de càlcul.'],
 definitionTarget:['估计对象','估計對象','Estimand','Quantité estimée','Cantidad estimada','Estimatu beharreko kantitatea','Quantitat estimada'],
 definitionUnit:['分析单位','分析單位','Analysis unit','Unité d’analyse','Unidad de análisis','Analisi-unitatea','Unitat d’anàlisi'],
 definitionLaw:['似然或损失','概似或損失','Likelihood or loss','Vraisemblance ou perte','Verosimilitud o pérdida','Egiantza edo galera','Versemblança o pèrdua'],
 definitionParameters:['条件与参数角色','條件與參數角色','Conditioning and parameter roles','Conditions et rôle des paramètres','Condiciones y papel de los parámetros','Baldintzak eta parametroen zeregina','Condicions i paper dels paràmetres'],
 definitionIntervals:['区间含义','區間意義','Interval interpretation','Interprétation des intervalles','Interpretación de los intervalos','Tarteen interpretazinoa','Interpretació dels intervals'],
 definitionFamily:['多重比较范围','多重比較範圍','Multiplicity scope','Comparaisons multiples','Comparaciones múltiples','Konparazino anizkoitzak','Comparacions múltiples'],
 definitionCorrection:['校正的适用条件','校正的適用條件','Correction conditions','Conditions des corrections','Condiciones de corrección','Zuzenketen baldintzak','Condicions de correcció'],
 definitionValidation:['验证覆盖的性质','驗證涵蓋的性質','What validation checks','Propriétés vérifiées','Propiedades verificadas','Egiaztatutako propietateak','Propietats verificades'],
 definitionBoundary:['尚未建立的结论','尚未建立的結論','Claims not established','Conclusions non établies','Conclusiones no establecidas','Frogatu bako ondorioak','Conclusions no establertes'],
 definitionSources:['实现与验证位置','實作與驗證位置','Implementation and validation locations','Implémentation et validation','Implementación y validación','Inplementazinoa eta baliozkotzea','Implementació i validació'],
 symbolDefinitions:['符号定义','符號定義','Symbol definitions','Définition des symboles','Definición de los símbolos','Sinboloen definizinoak','Definició dels símbols'],
 formulaConditions:['公式条件','公式條件','Equation conditions','Conditions de l’équation','Condiciones de la ecuación','Ekuazinoaren baldintzak','Condicions de l’equació'],
 formulaText:['计算规则','計算規則','Calculation rule','Règle de calcul','Regla de cálculo','Kalkulu-araua','Regla de càlcul'],
 formulaUnits:['量纲与单位','量綱與單位','Dimensions and units','Dimensions et unités','Dimensiones y unidades','Dimentsinoak eta unitateak','Dimensions i unitats'],
 formulaReferences:['公式依据','公式依據','Equation references','Références de l’équation','Referencias de la ecuación','Ekuazinoaren erreferentziak','Referències de l’equació']
});
function contractPanel(m){
 const c=m.inference_contract;if(!c||c.method_id!==m.id)return '';
 const fields=[['estimand','definitionTarget'],['analysis_unit','definitionUnit'],['likelihood_or_loss','definitionLaw'],['conditioning_and_parameter_roles','definitionParameters'],['interval_type','definitionIntervals'],['multiplicity','definitionFamily'],['correction_applicability','definitionCorrection'],['validation_can_establish','definitionValidation'],['validation_not_established','definitionBoundary']];
 const locations=[...(c.source_anchors||[]),...(c.documentation||[]),...(c.validation_sources||[])];
 return '<details class="ml-inference-definition" data-ml-inference-definition="'+e(m.id)+'"><summary>'+e(t('definition'))+'</summary><p>'+e(t('definitionNote'))+'</p><dl>'+fields.filter(([key])=>typeof c[key]==='string'&&c[key].trim()).map(([key,label])=>'<div><dt>'+e(t(label))+'</dt><dd lang="en">'+e(c[key])+'</dd></div>').join('')+'</dl>'+(locations.length?'<details class="ml-definition-sources"><summary>'+e(t('definitionSources'))+'</summary><ul>'+locations.map(s=>'<li><code>'+e(s)+'</code></li>').join('')+'</ul></details>':'')+'</details>';
}
let formulaSizeObserver;
const equationControls={
 'zh-Hans':['查看完整公式','向左查看公式','向右查看公式'],
 'zh-Hant':['查看完整公式','向左查看公式','向右查看公式'],
 en:['Read full equation','Scroll equation left','Scroll equation right'],
 fr:['Lire la formule entière','Faire défiler vers la gauche','Faire défiler vers la droite'],
 es:['Ver la fórmula completa','Desplazar la fórmula a la izquierda','Desplazar la fórmula a la derecha'],
 'eu-BI':['Ikusi formula osoa','Mugitu formula ezkerrera','Mugitu formula eskuinera'],
 ca:['Veure la fórmula completa','Desplaçar la fórmula a l’esquerra','Desplaçar la fórmula a la dreta']
};
let katexUnavailable=false;
function renderEquations(){
 formulaSizeObserver?.disconnect();
 const regions=[...document.querySelectorAll('.ml-equation')];
 if(!regions.length)return;
 if(!window.katex&&!katexUnavailable&&window.OryviaLazy){window.OryviaLazy.katex().then(()=>renderEquations(),()=>{katexUnavailable=true;renderEquations()});return}
 const labels=equationControls[window.OryviaI18n?.locale]||equationControls.en;
 const refresh=el=>{
  const bar=el.nextElementSibling;
  if(!bar?.matches('.ml-equation-scroll'))return;
  const max=el.scrollWidth-el.clientWidth;
  bar.hidden=max<=2;
  const buttons=bar.querySelectorAll('button');
  buttons[0].disabled=el.scrollLeft<=1;
  buttons[1].disabled=el.scrollLeft>=max-1;
 };
 formulaSizeObserver=new ResizeObserver(entries=>entries.forEach(({target})=>refresh(target)));
 for(const el of regions){
  try{katex.render(el.dataset.latex,el,{displayMode:true,throwOnError:false})}catch{el.textContent=el.dataset.latex}
  const bar=document.createElement('div');bar.className='ml-equation-scroll';bar.hidden=true;
  const label=document.createElement('span');label.textContent=labels[0];bar.append(label);
  for(const [direction,title] of [[-1,labels[1]],[1,labels[2]]]){
   const button=document.createElement('button');button.type='button';button.textContent=direction<0?'←':'→';
   button.title=title;button.setAttribute('aria-label',title);
   button.onclick=()=>{el.scrollBy({left:direction*Math.max(1,el.clientWidth*.8),behavior:'instant'});refresh(el)};
   bar.append(button);
  }
  el.after(bar);el.addEventListener('scroll',()=>refresh(el),{passive:true});
  formulaSizeObserver.observe(el);refresh(el);
 }
 document.fonts?.ready.then(()=>regions.filter(el=>el.isConnected).forEach(refresh));
}
function formulaNotes(value){
 if(Array.isArray(value))return '<ul class="ml-assumptions">'+value.map(item=>'<li>'+e(item)+'</li>').join('')+'</ul>';
 return '<p>'+e(value)+'</p>';
}
function formulaSymbols(symbols){
 if(typeof symbols!=='object'||Array.isArray(symbols))return formulaNotes(symbols);
 return '<dl class="ml-symbol-definitions">'+Object.entries(symbols).map(([term,definition])=>
  '<div><dt>'+e(term)+'</dt><dd>'+e(definition)+'</dd></div>').join('')+'</dl>';
}
function formulaPanel(m){
 const locale=window.OryviaI18n?.locale||'zh-Hans';
 const formulas=(m.formulas||[]).map(f=>{
  const display=f.i18n?.[locale]||{},latex=f.latex||f.formula;
  const meaning=display.meaning||f.meaning||f.description,symbols=display.symbols||f.symbols;
  const conditions=display.conditions||display.assumptions||f.conditions||f.assumptions,units=display.units||f.units;
  const refs=(f.reference_urls||[]).filter(url=>typeof url==='string'&&/^https:\/\//.test(url));
  const equation=latex?'<div class="ml-equation" tabindex="0" role="region" aria-label="'+e(t('formulas'))+'" data-latex="'+e(latex)+'"></div>':f.expression?'<p class="ml-formula-rule"><strong>'+e(t('formulaText'))+'</strong><code>'+e(f.expression)+'</code></p>':'';
  return '<article data-ml-formula="'+e(f.id||'')+'" data-ml-formula-key="'+e(m.id+'/'+f.id)+'">'+equation+
   (meaning?'<p>'+e(meaning)+'</p>':'')+
   (symbols?'<details class="ml-symbols"><summary>'+e(t('symbolDefinitions'))+'</summary>'+formulaSymbols(symbols)+'</details>':'')+
   (units?'<p><strong>'+e(t('formulaUnits'))+'</strong> '+e(units)+'</p>':'')+
   (conditions?'<div class="ml-formula-conditions"><strong>'+e(t('formulaConditions'))+'</strong>'+formulaNotes(conditions)+'</div>':'')+
   (refs.length?'<details class="ml-definition-sources"><summary>'+e(t('formulaReferences'))+'</summary><ul>'+refs.map(url=>'<li><a href="'+e(url)+'" target="_blank" rel="noopener">'+e(url)+' ↗</a></li>').join('')+'</ul></details>':'')+'</article>';
 });
 return '<div class="ml-formulas">'+formulas.join('')+'<p>'+e(localized(m).scope||m.scope)+'</p>'+contractPanel(m)+(m.id==='functional_evidence'?'<p>'+e(window.OryviaFunctionalUI?.t('sampling')||'')+'</p>':'')+'</div>';
}
function evidencePanel(m){return '<div class="ml-evidence">'+(m.references||[]).map(r=>'<a href="'+e(r.url)+'" target="_blank" rel="noopener">'+e(r.title)+' ↗</a>').join('')+'<details><summary>'+t('inspect')+'</summary><pre>'+e(JSON.stringify(m.evidence,null,2))+'</pre></details></div>'}
function categoricalSummary(r){if(r.method_id!=='categorical_association')return '';const a=r.analysis||{},s=a.summary||{},v=a.analysis||{},groups=a.input?.group_labels||['A','B'],paired=s.design==='paired',number=(x,status)=>status==='positive_infinity'?'∞':status==='negative_infinity'?'−∞':x==null?t('notIdentifiable'):fmt(x),proportions=v.event_proportions||[],tests=v.tests||[];return '<section class="ml-categorical-summary" aria-label="'+e(t('outputs'))+'"><div class="ml-cat-tests"><span>'+t('twoSidedP')+'</span><div>'+tests.map(x=>'<p><strong>'+e(x.method)+'</strong><b>'+e(fmt(x.pvalue))+'</b></p>').join('')+'</div></div><dl><div><dt>'+t(paired?'pairedOR':'conditionalOR')+'</dt><dd class="ml-effect-number">'+e(number(s.estimate,s.estimate_status))+'</dd><dd>'+fmt(100*(s.confidence_level??.95))+'% '+t('confidenceInterval')+': ['+e(number(s.ci_low,s.ci_low_status))+', '+e(number(s.ci_high,s.ci_high_status))+']</dd></div><div><dt>'+t('eventProportions')+'</dt>'+proportions.map((x,i)=>'<dd>'+e(groups[i])+': <b>'+e(x==null?'—':fmt(x*100)+'%')+'</b></dd>').join('')+'<dd>'+t(paired?'pairedTotal':'sampleTotal')+': '+e(s.n)+'</dd></div><div><dt>'+t('proportionDifference')+'</dt><dd>'+e(groups[0])+' − '+e(groups[1])+'</dd><dd class="ml-effect-number">'+e(s.event_proportion_difference_A_minus_B==null?'—':fmt(100*s.event_proportion_difference_A_minus_B))+' <small>'+t('percentagePoints')+'</small></dd></div></dl></section>'}

const signalLabels={
funcYeast:["酵母祖先锚点（公开数据）","酵母祖先錨點（公開資料）","Ancestral yeast anchors (public data)","Ancrages ancestraux de levures (données publiques)","Anclas ancestrales de levaduras (datos públicos)","Legamien arbasoen aingurak (datu publikoak)","Àncores ancestrals de llevats (dades públiques)"],
funcDescriptive:["尚未确认配对设计假设，仅列观测计数","尚未確認配對設計假設，僅列觀測計數","Design assumptions unconfirmed; counts only","Hypothèses non confirmées, effectifs observés seulement","Supuestos sin confirmar, solo recuentos observados","Diseinu-hipotesiak baieztatu gabe, behatutako kopuruak bakarrik","Hipòtesis sense confirmar, només recomptes observats"],
funcPairs:["功能类的配对保留","功能類的配對保留","Matched functional retention","Rétention par fonction appariée","Retención funcional emparejada","Funtzio-klaseen atxikipen parekatua","Retenció funcional aparellada"],
funcRead:["每个独立共线区块预先选一个功能类锚点和一个对照。两个锚点呈相反的单谱系保留时才提供方向信息。缺失保留为未知。","各獨立共線區塊預先選一個功能類錨點與一個對照。兩者呈相反的單譜系保留才提供方向資訊。缺測保留為未知。","Prespecify one focal anchor and one comparison per independent block. Opposite lineage-specific fates inform direction. Unassessed calls remain unknown.","Fixez un ancrage cible et un témoin par bloc indépendant. Des rétentions propres à des lignées opposées renseignent le sens. Les appels non évalués restent inconnus.","Prefije un ancla focal y una de comparación por bloque independiente. Las retenciones en linajes opuestos informan la dirección. Las llamadas sin evaluar siguen pendientes.","Aurrez hautatu aingura fokal bat eta kontrol bat bloke independente bakoitzeko. Kontrako leinuetan soilik atxikitako bikoteek ematen dute noranzkoa. Ebaluatu gabeko deiak ezezagun geratzen dira.","Prefixeu una àncora focal i una de comparació per bloc independent. Les retencions en llinatges oposats informen del sentit. Les crides sense avaluar continuen sent desconegudes."],
funcInform:["有方向信息的配对区块","有方向資訊的配對區塊","Informative matched blocks","Blocs appariés informatifs","Bloques emparejados informativos","Noranzkoa ematen duten bloke parekatuak","Blocs aparellats informatius"],
funcNo:["没有可区分方向的配对，显示先验","沒有可區分方向的配對，顯示先驗","No directional pair; prior only","Aucune paire directionnelle, a priori seul","Sin pares direccionales, solo la distribución a priori","Noranzko-bikoterik ez, a priori banaketa bakarrik","Cap parell direccional, només la a priori"],
funcProbability:["超过预设优势比的后验概率","超過預設勝算比的後驗機率","Posterior probability above specified odds","Probabilité a posteriori de dépasser le seuil des cotes","Probabilidad posterior de superar el umbral de odds","Ezarritako odds atalasea gainditzeko a posteriori probabilitatea","Probabilitat posterior de superar el llindar d’odds"],
funcRange:["补全未知判读后的概率范围","補全未知判讀後的機率範圍","Range across completions of unknown calls","Étendue selon les appels inconnus","Rango al completar las llamadas desconocidas","Dei ezezagunak osatzean lortzen den tartea","Rang en completar les crides desconegudes"],
funcOdds:["条件优势比的可信区间","條件勝算比的可信區間","Credible interval for conditional odds","Intervalle de crédibilité des cotes conditionnelles","Intervalo creíble de las odds condicionales","Baldintzapeko oddsen sinesgarritasun-tartea","Interval creïble de les odds condicionals"],
 gpuRows:['GPU 批量计算','GPU 批次計算','GPU batch rows','Lignes traitées par GPU','Filas en GPU','GPUko errenkadak','Files en GPU'],
 cpuBatchRows:['CPU 批量计算','CPU 批次計算','CPU batch rows','Lignes CPU par lot','Filas CPU por lotes','PUZeko lote-errenkadak','Files CPU per lots'],
 scalarRows:['CPU 逐行计算','CPU 逐列計算','Scalar CPU rows','Lignes CPU individuelles','Filas CPU individuales','PUZean banan-banan','Files CPU individuals'],
 missingRows:['缺失，未计算','缺失，未計算','Missing, not computed','Manquantes, non calculées','Faltantes, sin calcular','Falta dira, kalkulatu gabe','Absents, sense calcular'],
 phaseTitle:['周期相位：集中度与时间耦合','週期相位：集中度與時間耦合','Phase alignment and temporal coupling','Concentration et couplage temporel des phases','Concentración y acoplamiento temporal de fases','Fase-kontzentrazioa eta denborazko akoplamendua','Concentració i acoblament temporal de fases'],
 phaseQuestion:['各节点在同一时点有多一致？知道相邻节点的相位，能改善下一时段的预测吗？','各節點在同一時點有多一致？知道相鄰節點的相位，能改善下一時段的預測嗎？','How closely do phases align? Do the phases of neighbouring nodes improve prediction of the next interval?','Les phases sont-elles alignées ? Les phases des voisins améliorent-elles la prédiction à l’intervalle suivant ?','¿Coinciden las fases? ¿Mejoran las fases de los vecinos la predicción del siguiente intervalo?','Zenbateraino lerrokatzen dira faseak? Auzokoen faseek hurrengo tartearen iragarpena hobetzen al dute?','Fins a quin punt coincideixen les fases? Les fases dels veïns milloren la predicció de l’interval següent?'],
 phaseOrderMode:['相位集中度','相位集中度','Phase alignment','Concentration des phases','Concentración de fases','Fase-kontzentrazioa','Concentració de fases'],
 phaseCouplingMode:['时间耦合','時間耦合','Temporal coupling','Couplage temporel','Acoplamiento temporal','Denborazko akoplamendua','Acoblament temporal'],
 phaseTemplateHelp:['选择一项载入示例。切回时会保留该模式的输入、草稿和结果。','選擇一項載入範例。切回時會保留該模式的輸入、草稿和結果。','Choose a mode to load its example. Switching back restores your input, draft and results.','Choisissez un mode pour charger son exemple. Vos données, votre brouillon et vos résultats sont conservés pour chaque mode.','Elija un modo para cargar su ejemplo. Al volver se recuperan los datos, el borrador y los resultados.','Hautatu modua adibidea kargatzeko. Itzultzean, sarrera, zirriborroa eta emaitzak berreskuratuko dituzu.','Trieu un mode per carregar-ne l’exemple. En tornar-hi es recuperen les dades, l’esborrany i els resultats.'],
 phaseOrderHelp:['按时点比较角度；可给出权重。无需网络或连续轨迹。','按時點比較角度；可給出權重。無須網絡或連續軌跡。','Compare measured angles at each observation, optionally weighted. No graph or continuous trajectory is needed.','Comparez les angles observés à chaque instant, avec des poids facultatifs. Aucun réseau ni suivi continu n’est requis.','Compare los ángulos observados en cada instante, con pesos opcionales. No requiere una red ni trayectorias continuas.','Alderatu une bakoitzean neurtutako angeluak, aukeran pisuekin. Ez da graforik edo ibilbide jarraiturik behar.','Compareu els angles observats a cada instant, amb pesos opcionals. No cal cap xarxa ni trajectòria contínua.'],
 phaseCouplingHelp:['输入共同采样时间、已展开的实测相位和已知连接。在前段估计速度与耦合，用后段比较一步预测。','輸入共同採樣時間、已展開的實測相位和已知連接。在前段估計速度與耦合，用後段比較一步預測。','Supply shared sampling times, measured unwrapped phases and known links. Fit on the first intervals and compare one-step predictions on later intervals.','Indiquez les temps communs, les phases mesurées déroulées et les liens connus. Ajustez les premiers intervalles et comparez les prévisions à un pas sur les suivants.','Indique tiempos comunes, fases medidas sin envoltura y conexiones conocidas. Ajuste los primeros intervalos y compare las predicciones a un paso en los posteriores.','Eman laginketa-denbora komunak, neurtutako fase jarraituak eta lotura ezagunak. Doitu lehen tarteekin eta alderatu urrats bateko iragarpenak a posteriori tarteetan.','Indiqueu els temps comuns, les fases mesurades sense embolcall i les connexions conegudes. Ajusteu els primers intervals i compareu les prediccions a un pas als següents.'],
 phaseK:['全局耦合系数 K','全域耦合係數 K','Global coupling K','Couplage global K','Acoplamiento global K','K akoplamendu globala','Acoblament global K'],
 node_rates:['节点速度','節點速度','Node speeds','Vitesses des nœuds','Velocidades de los nodos','Nodoen abiadurak','Velocitats dels nodes'],
 heldout_predictions:['留出时段的逐步预测','留出時段的逐步預測','One-step holdout predictions','Prévisions à un pas hors échantillon','Predicciones a un paso en prueba','Probako urrats bateko iragarpenak','Prediccions a un pas en prova'],
 node:['节点','節點','Node','Nœud','Nodo','Nodoa','Node'],
 degree:['相邻节点数','相鄰節點數','Neighbours','Voisins','Vecinos','Auzokoak','Veïns'],
 training_count:['训练时段数','訓練時段數','Training intervals','Intervalles d’ajustement','Intervalos de ajuste','Doikuntza-tarteak','Intervals d’ajust'],
 drift_rad_per_time:['节点漂移速度','節點漂移速度','Fitted drift','Vitesse ajustée','Velocidad ajustada','Doitutako abiadura','Velocitat ajustada'],
 baseline_rad_per_time:['基线恒定速度','基線恆定速度','Baseline speed','Vitesse de référence','Velocidad de referencia','Erreferentziako abiadura','Velocitat de referència'],
 interval:['时段','時段','Interval','Intervalle','Intervalo','Tartea','Interval'],
 start_time:['起始时点','起始時點','Start time','Début','Inicio','Hasiera','Inici'],
 end_time:['结束时点','結束時點','End time','Fin','Fin','Amaiera','Final'],
 observed_increment_rad:['观测增量（rad）','觀測增量（rad）','Observed change (rad)','Variation observée (rad)','Cambio observado (rad)','Behatutako aldaketa (rad)','Canvi observat (rad)'],
 baseline_increment_rad:['恒速预测增量（rad）','恆速預測增量（rad）','Constant-speed change (rad)','Variation à vitesse constante (rad)','Cambio a velocidad constante (rad)','Abiadura konstanteko aldaketa (rad)','Canvi a velocitat constant (rad)'],
 coupled_increment_rad:['耦合预测增量（rad）','耦合預測增量（rad）','Coupled change (rad)','Variation avec couplage (rad)','Cambio con acoplamiento (rad)','Akoplamendu bidezko aldaketa (rad)','Canvi amb acoblament (rad)'],
 baseline_error_rad:['恒速残差（rad）','恆速殘差（rad）','Baseline residual (rad)','Résidu de référence (rad)','Residuo de referencia (rad)','Erreferentziako hondarra (rad)','Residu de referència (rad)'],
 coupled_error_rad:['耦合残差（rad）','耦合殘差（rad）','Coupled-model residual (rad)','Résidu avec couplage (rad)','Residuo con acoplamiento (rad)','Eredu akoplatuaren hondarra (rad)','Residu amb acoblament (rad)'],
 phaseHeld:['留出节点时段数','留出節點時段數','Scored node-intervals','Intervalles-nœuds évalués','Intervalos de nodo evaluados','Ebaluatutako nodo-tarteak','Intervals de node avaluats'],
 phaseBase:['恒速基线 RMSE（rad）','恆速基線 RMSE（rad）','Constant-speed RMSE (rad)','RMSE à vitesse constante (rad)','RMSE a velocidad constante (rad)','Abiadura konstanteko RMSE (rad)','RMSE a velocitat constant (rad)'],
 phaseFit:['耦合模型 RMSE（rad）','耦合模型 RMSE（rad）','Coupled-model RMSE (rad)','RMSE du modèle couplé (rad)','RMSE del modelo acoplado (rad)','Eredu akoplatuaren RMSE (rad)','RMSE del model acoblat (rad)'],
 phaseCompare:['与恒速基线相比','與恆速基線相比','Compared with constant speed','Comparaison à la vitesse constante','Comparación con velocidad constante','Abiadura konstantearekiko alderaketa','Comparació amb velocitat constant'],
 improved:['误差更小','誤差較小','Lower error','Erreur plus faible','Menor error','Errore txikiagoa','Error més baix'],
 worse:['误差更大','誤差較大','Higher error','Erreur plus élevée','Mayor error','Errore handiagoa','Error més alt'],
 phaseTestable:['可区分耦合的留出观测','可區分耦合的留出觀測','Held observations sensitive to coupling','Observations sensibles au couplage','Observaciones sensibles al acoplamiento','Akoplamenduarekiko sentikorrak','Observacions sensibles a l’acoblament'],
 no_held_coupling_contrast:['留出观测无法区分耦合效应','留出觀測無法區分耦合效應','Held data cannot distinguish coupling','Couplage indiscernable sur les observations exclues','Los datos reservados no distinguen el acoplamiento','Erreserbako datuek ez dute akoplamendua bereizten','Les dades reservades no distingeixen l’acoblament'],
 no_detectable_difference:['误差无可分辨差异','誤差無可分辨差異','No resolvable difference','Pas de différence discernable','Sin diferencia discernible','Ez dago bereiz daitekeen alderik','Cap diferència discernible'],
 not_comparable:['无法比较','無法比較','Not comparable','Non comparable','No comparable','Ez dira alderagarriak','No comparable'],
 phaseNotIdentified:['不可识别：训练段中相邻节点的相位驱动变化不足','不可識別：訓練段中相鄰節點的相位驅動變化不足','Not identifiable: too little variation in the phase drive during training','Non identifiable : variation insuffisante du terme de couplage pendant l’ajustement','No identificable: variación insuficiente del término de acoplamiento durante el ajuste','Ezin da identifikatu: akoplamendu-terminoaren aldakuntza eskasa doikuntza-tartean','No identificable: variació insuficient del terme d’acoblament durant l’ajust'],
 plot:['效应轨迹','效應軌跡','Effect trajectory','Trajectoire de l’effet','Trayectoria del efecto','Efektuaren ibilbidea','Trajectòria de l’efecte'],
 observed:['观测','觀測','Observed','Observé','Observado','Behatua','Observat'],
 filtered:['滤波','濾波','Filtered','Filtré','Filtrado','Iragazia','Filtrat'],
 smoothed:['平滑','平滑','Smoothed','Lissé','Suavizado','Leundua','Suavitzat'],
 axis:['坐标','座標','Position','Position','Posición','Kokapena','Posició'],
 effect:['效应','效應','Effect','Effet','Efecto','Efektua','Efecte'],
 display:['绘图位置 / 全部位置','繪圖位置 / 全部位置','Plotted / total positions','Positions tracées / total','Posiciones dibujadas / total','Irudikatutako kokapenak / guztiak','Posicions representades / total'],
 thinning:['长序列按区段保留端点与极值。完整数值见下表。','長序列按區段保留端點與極值。完整數值見下表。','For long series the plot retains block endpoints and extrema. The table contains all positions.','Pour les séries longues, le tracé conserve les extrémités et les extrema par bloc. Le tableau est complet.','En series largas se conservan los extremos y los valores mínimos y máximos por bloque. La tabla incluye todas las posiciones.','Serie luzeetan blokeen muturrak eta muturreko balioak ageri dira; taulak kokapen guztiak ditu.','En sèries llargues es conserven els extrems i els valors mínims i màxims per bloc. La taula inclou totes les posicions.'],
 exact:['分数或需要保留的精确小数请加引号，例如 "1/3"。允许缺失的字段填 null。图表显示可以取整，下载结果保留计算输出。','分數或需保留的精確小數請加引號，例如 "1/3"。可缺失的欄位填 null。圖表顯示可取近似值，下載結果保留計算輸出。','Quote fractions and precision-sensitive decimals, e.g. "1/3". Use null where missing values are allowed. Plots may round values; downloads retain the calculation output.','Mettez les fractions et les décimales exactes entre guillemets, par exemple "1/3". Indiquez null si une valeur manquante est admise. Le tracé peut arrondir les valeurs ; le fichier conserve les résultats du calcul.','Escriba entre comillas las fracciones y los decimales que requieran precisión, por ejemplo "1/3". Use null donde se admitan valores faltantes. El gráfico puede redondear; la descarga conserva los resultados del cálculo.','Jarri komatxo artean zatikiak eta doitasuna behar duten hamartarrak, adibidez "1/3". Erabili null falta diren balioak onartzen direnean. Grafikoak biribildu dezake; deskargak kalkuluaren emaitzak gordetzen ditu.','Poseu entre cometes les fraccions i els decimals que requereixin precisió, com ara "1/3". Useu null on s’admetin valors mancants. El gràfic pot arrodonir; la descàrrega conserva els resultats del càlcul.'],
 variants:['区域位点','區域基因座','Regional variants','Variants régionaux','Variantes regionales','Eskualdeko aldaerak','Variants regionals'],
 scenarios:['可计算的情景 / 总数','可計算情境 / 總數','Evaluated / requested scenarios','Scénarios évalués / demandés','Escenarios evaluados / solicitados','Ebaluatutako / eskatutako agertokiak','Escenaris avaluats / sol·licitats'],
 credible:['报告可信集的情景','有可信集的情境','Scenarios with a credible set','Scénarios avec ensemble crédible','Escenarios con conjunto creíble','Sinesgarritasun-multzoa duten agertokiak','Escenaris amb conjunt creïble'],
 gain:['全模型评分增益','完整模型評分增益','Full-model score gain','Gain du modèle complet','Mejora del modelo completo','Eredu osoaren puntuazio-irabazia','Guany del model complet'],
 groups:['位点组','基因座組','Locus groups','Groupes de locus','Grupos de loci','Locus taldeak','Grups de loci'],
 terms:['非空子集','非空子集','Nonempty subsets','Sous-ensembles non vides','Subconjuntos no vacíos','Azpimultzo ez-hutsak','Subconjunts no buits'],
 rate:['过程方差率','過程變異率','Process variance rate','Taux de variance du processus','Tasa de varianza del proceso','Prozesuaren bariantza-tasa','Taxa de variància del procés'],
 held:['验证观测数','驗證觀測數','Validation observations','Observations de validation','Observaciones de validación','Balidazio-behaketak','Observacions de validació'],
 loss:['平均预测负对数似然','平均預測負對數概似','Mean predictive negative log likelihood','Log-vraisemblance prédictive négative moyenne','Log-verosimilitud predictiva negativa media','Iragarpenaren batez besteko log-egiantz negatiboa','Log-versemblança predictiva negativa mitjana'],
 rmse:['留出观测 RMSE','保留觀測 RMSE','Holdout RMSE','RMSE hors échantillon','RMSE de prueba','Probako RMSE','RMSE de prova'],
 nz:['非零系数','非零係數','Nonzero coefficients','Coefficients non nuls','Coeficientes no nulos','Koefiziente ez-nuluak','Coeficients no nuls'],
 paired:['两侧均可判定位点','兩側均可判定基因座','Loci callable on both sides','Locus évaluables des deux côtés','Loci evaluables en ambos lados','Bi aldeetan ebaluatutako locusak','Loci avaluables als dos costats'],
 bounds:['含未决位点的差值范围','含未決基因座的差值範圍','Bounds including unresolved loci','Bornes avec les locus non résolus','Límites con loci no resueltos','Ebatzi gabeko locusak barne hartutako mugak','Límits amb loci no resolts'],
 rep:['图的重复抽样数','圖的重複抽樣數','Graph replicates','Répétitions du graphe','Réplicas del grafo','Grafoaren errepikapenak','Rèpliques del graf'],
 treeTipCount:['末端数','末端數','Tips','Feuilles','Puntas','Muturrak','Puntes'],
 ogTargetGroup:["留出的直系同源组", "留出的直系同源組", "Orthogroup to hold out", "Orthogroupe exclu", "Ortogrupo excluido", "Baztertutako ortotaldea", "Ortogrup exclòs"],
 ogPriorMethod:["先验拟合方法", "先驗擬合方法", "Prior model", "Modèle a priori", "Modelo a priori", "Aurretiko eredua", "Model a priori"],
 ogRiskCap:["名单平均失败风险上限", "名單平均失敗風險上限", "Maximum mean failure risk", "Risque moyen maximal", "Riesgo medio máximo", "Batez besteko arrisku muga", "Risc mitjà màxim"],
 ogTargets:["各性状最低有利效应", "各性狀最低有利效應", "Minimum benefit by trait", "Bénéfice minimal par caractère", "Efecto mínimo por carácter", "Gutxieneko onura ezaugarrika", "Efecte mínim per caràcter"],
 ogDirections:["各性状有利方向", "各性狀有利方向", "Favourable direction by trait", "Sens favorable par caractère", "Dirección favorable por carácter", "Norabide onuragarria ezaugarrika", "Direcció favorable per caràcter"],
 ogMultivariate:["多性状联合收缩（mashr）", "多性狀聯合收縮（mashr）", "Joint multivariate shrinkage (mashr)", "Rétraction multivariée (mashr)", "Contracción multivariante (mashr)", "Aldagai anitzeko uzkurdura (mashr)", "Contracció multivariant (mashr)"],
 ogUnivariate:["逐性状经验贝叶斯", "逐性狀經驗貝氏", "Empirical Bayes per trait", "Bayes empirique par caractère", "Bayes empírico por carácter", "Bayes enpirikoa ezaugarrika", "Bayes empíric per caràcter"],
 ogPatterns:['携带模式','攜帶模式','Carrier patterns','Profils de portage','Patrones de portadores','Eramaile ereduak','Patrons de portadors'],
 ogExcluded:['留出模式','留出模式','Held patterns','Profils exclus','Patrones excluidos','Baztertutako ereduak','Patrons exclosos'],
 treeTraitCount:['性状数','性狀數','Traits','Caractères','Rasgos','Ezaugarriak','Caràcters'],
 treeMeasured:['已测／全部末端性状','已測／全部末端性狀','Observed / possible tip traits','Mesures observées / possibles','Mediciones observadas / posibles','Behatutako / guztizko mutur-ezaugarriak','Mesures observades / possibles'],
 nodes:['节点数','節點數','Nodes','Sommets','Nodos','Nodoak','Nodes'],
 edges:['边数','邊數','Edges','Arêtes','Aristas','Ertzak','Arestes'],
 observations:['观测时点','觀測時點','Observation groups','Groupes d’observations','Grupos de observación','Behaketa taldeak','Grups d’observació'],
 phaseRange:['相位一致度范围','相位一致度範圍','Range of phase alignment','Étendue de l’alignement des phases','Rango de alineación de fases','Fase-lerrokatzearen tartea','Interval d’alineació de fases'],
 growthWeight:['训练所得择优权重','訓練所得擇優權重','Fitted degree weight','Poids estimé du degré','Peso estimado del grado','Graduaren pisu doitua','Pes ajustat del grau'],
 heldArrivals:['留出的到达事件','留出的到達事件','Held-out arrivals','Arrivées de validation','Llegadas de validación','Kanpoan utzitako gertaerak','Arribades de validació'],
 choices:['已观测的连接选择','已觀測的連接選擇','Observed attachment choices','Choix d’attachement observés','Elecciones de conexión observadas','Behatutako lotura-aukerak','Eleccions de connexió observades'],
 lr:['度数模型相对均匀模型的对数似然比','度數模型相對均勻模型的對數概似比','Log likelihood ratio: degree vs uniform','Log du rapport de vraisemblance : degré / uniforme','Logaritmo del cociente de verosimilitudes: grado / uniforme','Log-egiantzen aldea: gradua / uniformea','Logaritme de la raó de versemblances: grau / uniforme'],
 intervals:['可计算效应 / 总数','可計算效應 / 總數','Estimated / requested effects','Effets estimés / demandés','Efectos estimados / solicitados','Estimatutako / eskatutako efektuak','Efectes estimats / sol·licitats'],
 coverage:['目标覆盖率','目標覆蓋率','Target coverage','Couverture cible','Cobertura objetivo','Helburuko estaldura','Cobertura objectiu'],
 windows:['可计算区段 / 总数','可計算區段 / 總數','Estimated / requested contrasts','Contrastes estimés / demandés','Contrastes estimados / solicitados','Estimatutako / eskatutako kontrasteak','Contrastos estimats / sol·licitats'],
 unit:['效应单位','效應單位','Effect unit','Unité d’effet','Unidad del efecto','Efektu-unitatea','Unitat de l’efecte'],
};
function sl(k){const i=locales.indexOf(window.OryviaI18n?.locale||'zh-Hans');return signalLabels[k][i<0?2:i]}
function sn(x){if(x==null||x==='')return NaN;if(typeof x==='string'&&x.includes('/')){const q=x.split('/');if(q.length!==2||!q[1])return NaN;return Number(q[0])/Number(q[1])}return Number(x)}
function sd(v){if(v==null)return '—';if(typeof v!=='number')return String(v);if(!Number.isFinite(v))return '—';if(v===0)return '0';return Math.abs(v)<.001||Math.abs(v)>=1e5?window.OryviaNumbers.scientific(v,3):+v.toPrecision(5)+''}
function trajectoryFigure(r){
 const a=r.tables?.trajectory;if(!Array.isArray(a)||a.length<2)return '';
 const input=request()?.payload,sum=r.summary||{},cx=sum.plot_centered_axis===true,cy=sum.plot_centered_effect===true;
 const saved=a.every(q=>Object.hasOwn(q,'observed_value')&&Object.hasOwn(q,'observed_offset_from_origin'));
 const aligned=Array.isArray(input?.axis)&&input.axis.length===a.length&&Array.isArray(input.effect)&&input.effect.length===a.length&&a.every((q,i)=>sn(input.axis[i])===sn(q.position));
 const vals=a.map((row,i)=>[!row.observed?NaN:saved?sn(cy?row.observed_offset_from_origin:row.observed_value):aligned?sn(input.effect[i]):NaN,sn(cy?row.filtered_mean_offset_from_origin:row.filtered_mean),sn(cy?row.smoothed_mean_offset_from_origin:row.smoothed_mean)]),x=a.map(q=>sn(cx?q.position_offset_from_origin:q.position));
 const chartWidth=window.matchMedia?.('(max-width: 760px)')?.matches?450:700,l=68,rr=chartWidth-16,u=16,b=167;
 function extent(values){let lo=Infinity,hi=-Infinity;for(const v of values)if(Number.isFinite(v)){if(v<lo)lo=v;if(v>hi)hi=v}return [lo,hi]}
 const xr=extent(x),yr=extent(vals.flat());
 if(!xr.every(Number.isFinite)||!yr.every(Number.isFinite)||xr[0]===xr[1])return '';
 function norm(v,range){const [lo,hi]=range;if(lo===hi)return .5;const width=hi-lo;if(Number.isFinite(width))return (v-lo)/width;return (v/2-lo/2)/(hi/2-lo/2)}
 const xx=i=>l+norm(x[i],xr)*(rr-l), yy=v=>b-norm(v,yr)*(b-u);
 let indexes;
 if(a.length<=180)indexes=a.map((_,i)=>i);
 else{const kept=new Set();const step=Math.ceil(a.length/36);
 for(let i=0;i<a.length;i+=step){const end=Math.min(i+step,a.length);kept.add(i);kept.add(end-1);
 for(let k=0;k<3;k++){let min=-1,max=-1;for(let j=i;j<end;j++){const v=vals[j][k];if(!Number.isFinite(v))continue;if(min<0||v<vals[min][k])min=j;if(max<0||v>vals[max][k])max=j}if(min>=0){kept.add(min);kept.add(max)}}}
 indexes=[...kept].sort((a,b)=>a-b)}
 function line(k){
  const kept=new Set(indexes),segments=[];
  let connected=false;
  for(let i=0;i<a.length;i++){
   if(!Number.isFinite(x[i])||!Number.isFinite(vals[i][k])){connected=false;continue}
   if(kept.has(i)){segments.push((connected?'L':'M')+xx(i).toFixed(2)+' '+yy(vals[i][k]).toFixed(2));connected=true}
  }
  return segments.join(' ');
 }
 const pts=indexes.filter(i=>Number.isFinite(x[i])&&Number.isFinite(vals[i][0])).map(i=>'<circle class="ml-track-observed" cx="'+xx(i).toFixed(2)+'" cy="'+yy(vals[i][0]).toFixed(2)+'" r="2.7"/>').join('');
 const axis='<path class="ml-track-axis" d="M'+l+' '+u+'V'+b+'H'+rr+'"/>';
 const labels=yr[0]===yr[1]?[[yr[0],yy(yr[0])]]:[[yr[0],b],[yr[1],u]];
 const yl=labels.map(([v,y])=>'<text class="ml-track-tick" x="'+(l-6)+'" y="'+(y+4)+'" text-anchor="end">'+e(sd(v))+'</text>').join('');
 const xl='<text class="ml-track-tick" x="'+l+'" y="189">'+e(sd(xr[0]))+'</text><text class="ml-track-tick" x="'+rr+'" y="189" text-anchor="end">'+e(sd(xr[1]))+'</text>';
 const caption=(cx?'Δ ':'')+sl('axis')+' ('+(sum.axis_unit||'—')+')'+(cx?' · x₀='+sum.axis_origin_exact:'')+', '+(cy?'Δ ':'')+sl('effect')+' ('+(sum.effect_unit||'—')+')'+(cy?' · μ₀='+sum.effect_origin_exact:'');
 const series=(aligned||saved?['observed','filtered','smoothed']:['filtered','smoothed']);
 return '<figure class="ml-trajectory"><figcaption><strong>'+e(sl('plot'))+'</strong><span>'+e(caption)+'</span></figcaption><div class="ml-track-legend">'+series.map(s=>'<span class="ml-legend-'+s+'">'+e(sl(s))+'</span>').join('')+'</div><svg viewBox="0 0 '+chartWidth+' 198" role="img" aria-label="'+e(sl('plot')+'; '+caption)+'"><title>'+e(sl('plot')+'; '+caption)+'</title>'+axis+xl+yl+'<path class="ml-track-smooth" d="'+line(2)+'"/><path class="ml-track-filter" d="'+line(1)+'"/>'+pts+'</svg><div class="ml-track-note">'+e(sl('display'))+': '+indexes.length+' / '+a.length+(indexes.length!==a.length?' · '+e(sl('thinning')):'')+'</div></figure>';
}
function blockContributionMatrix(result){
 const rows=result.tables?.block_group_attribution;
 if(!rows?.length)return '';
 const groups=[...new Set(rows.map(row=>row.group))], blocks=[...new Set(rows.map(row=>row.block))];
 const shownGroups=groups.slice(0,8), shownBlocks=blocks.slice(0,6);
 const matrix=new Map();
 for(const row of rows){
  if(!matrix.has(row.group))matrix.set(row.group,new Map());
  matrix.get(row.group).set(row.block,row);
 }
 const unit=result.details?.evaluation?.score_unit||'';
 const headers=shownBlocks.map(block=>'<th scope="col">'+e(block)+'</th>').join('');
 const body=shownGroups.map(group=>{
  const values=shownBlocks.map(block=>{
   const row=matrix.get(group)?.get(block);
   if(!row)return '<td>—</td>';
   const exact=row.shapley_exact, sign=exact==='0'?'zero':exact.startsWith('-')?'negative':'positive';
   const text=row.shapley_display;
   return '<td class="ml-sign-'+sign+'">'+e(sign==='positive'?'+'+text:text)+'</td>';
  }).join('');
  return '<tr><th scope="row">'+e(group)+'</th>'+values+'</tr>';
 }).join('');
 const clipped=groups.length>shownGroups.length||blocks.length>shownBlocks.length;
 return '<figure class="ml-block-matrix"><figcaption><strong>'+e(t('blockScoreCaption'))+'</strong> '+e(unit)+'</figcaption><p>'+e(t('blockScoresHelp'))+'</p><div tabindex="0" role="region" aria-label="'+e(t('blockScoreCaption'))+'"><table><thead><tr><th scope="col">'+e(t('blockScoreGroup'))+'</th>'+headers+'</tr></thead><tbody>'+body+'</tbody></table></div>'+(clipped?'<small>'+e(t('blockPreview'))+' · '+shownGroups.length+'/'+groups.length+' × '+shownBlocks.length+'/'+blocks.length+'</small>':'')+'</figure>';
}
function scientificReading(r){
 const s=r.summary||{},tables=r.tables||{},id=r.method_id;let cells=[];
 switch(id){
 case 'regional_ld_sensitivity': cells=s.mode==='fixed_covariance_certificate'?[['candidate_count',s.candidate_count],['coordinate_count',s.coordinate_count],['all_logdet_tolerances_met',diag(s.all_logdet_tolerances_met?'yes':'no')]]:s.whole_region_tested!=null?[['whole_region_log10_p',s.whole_region_log10_p],['minimum_typed_signal_mass',s.minimum_typed_signal_mass],['models_with_sets',s.models_with_sets]]:s.templates_plus_joint!=null?[['planned_templates',s.planned_templates],['templates_plus_joint',s.templates_plus_joint],['models_with_sets',s.models_with_sets]]:s.planned_templates!=null?[['planned_templates',s.planned_templates],['evaluated_templates',s.evaluated_templates],['models_with_sets',s.models_with_sets]]:s.mode==='reference_panel_envelope'?[['requested_models',s.requested_models],['models_with_sets',s.models_with_sets],[s.certified?'minimum_union_mass':'minimum_typed_signal_mass',s.certified?s.minimum_union_mass:s.minimum_typed_signal_mass]]:[['variants',s.variants],['scenarios',s.completed_scenarios+' / '+s.requested_scenarios],['credible',(tables.scenario_results||[]).filter(x=>x.set_status==='attained').length]];break;
 case 'mobius_contributions': cells=[['gain',s.net_improvement],['groups',tables.group_attribution?.length],['terms',tables.subset_terms?.length]];break;
 case 'ordered_effect_filter': cells=tables.binary_tree_scenarios?[['nodes',s.nodes],['treeTipCount',s.tips],['treeMeasured',s.observed_tips+' / '+s.tips]]:tables.joint_tree_states?[['nodes',s.nodes],['treeTipCount',s.tips],['treeTraitCount',s.traits.length],['treeMeasured',s.observed_total+' / '+(s.tips*s.traits.length)]]:s.mode==='phylogenetic_signal'?[['nodes',s.nodes],['treeTipCount',s.tips],['treeTraitCount',s.traits],['treeMeasured',s.observed_tip_traits+' / '+(s.tips*s.traits)]]:[['rate',s.variance_rate],['held',s.validation_observations],['loss',s.mean_validation_predictive_nll]];break;
 case 'orthogroup_prior_refit': if(s.mode==='orthogroup_member_covariance'){cells=['observations','members','orthogroups','design_rank'].map(key=>[key,s[key]]);break;}cells=[['ogPatterns',s.patterns],['ogExcluded',s.held],['treeTraitCount',s.traits]];break;
 case 'sparse_operator_recovery': cells=[['rmse',s.holdout_rmse],['nz',(tables.coefficients||[]).filter(x=>x.coefficient!==0).length]];break;
 case 'synteny_retention': {
   cells=[['paired',s.n_paired+' / '+s.n_loci],['bounds',s.full_panel_difference_bounds?.map(sd).join(' … ')]];
   const f=s.functional_retention;
   if(f)cells.push(['funcInform',f.informative_pairs+' / '+f.pair_count],
       ['funcProbability',f.evidence_status==='prior_only'?sl('funcNo'):f.evidence_status==='descriptive_only'?sl('funcDescriptive'):f.probability_above_minimum_odds],
       ['funcOdds',[f.odds_equal_tail_lower,f.odds_equal_tail_upper].map(sd).join(' … ')],
       ['funcRange',[f.completion_lower_probability,f.completion_upper_probability].map(sd).join(' … ')]);
   break;
 }
 case 'bond_percolation': cells=[['nodes',s.node_count],['edges',s.edge_count],['rep',s.repetitions]];break;
 case 'phase_order':{if(s.mode==='coupling'){
    cells=[['phaseK',s.identifiable?sd(s.global_coupling)+' rad / '+s.time_unit:sl('phaseNotIdentified')],['phaseHeld',s.heldout_scored],...(s.heldout_coupling_sensitive==null?[]:[['phaseTestable',s.heldout_coupling_sensitive]]),['phaseBase',s.baseline_rmse_rad],['phaseFit',s.coupled_rmse_rad],['phaseCompare',sl(s.heldout_comparison||'not_comparable')]];
   }else{const a=(tables.rows||[]).map(row=>row.phase_order).filter(Number.isFinite);let lo=Infinity,hi=-Infinity;for(const x of a){if(x<lo)lo=x;if(x>hi)hi=x}cells=[['observations',(tables.rows||[]).length],['phaseRange',a.length?sd(lo)+' … '+sd(hi):null]];}break}
 case 'attachment_comparison':cells=tables.attachment_prediction?[['choices',s.target_choices],['growthWeight',s.degree_weight_mle],['heldArrivals',s.heldout_events]]:[['choices',s.target_choices],['lr',s.degree_model_zero_likelihood?'−∞':s.log_likelihood_ratio_degree_over_uniform]];break;
 case 'external_tail_intervals':
   cells=[['intervals',s.estimated+' / '+s.requested],['coverage',s.declared_coverage],['unit',s.effect_unit]];
   if(s.execution_backend){
     if(s.accelerated_rows>0)cells.push([s.execution_backend==='opencl_fp64'?'gpuRows':'cpuBatchRows',s.accelerated_rows]);
     if(s.scalar_rows>0)cells.push(['scalarRows',s.scalar_rows]);
     if(s.requested>s.estimated)cells.push(['missingRows',s.requested-s.estimated]);
   }
   break;
 case 'regional_signal_contrasts': cells=[['windows',s.estimated+' / '+s.requested],['unit',s.effect_unit]];break;
 case 'measurement_qc':
   if(tables.prediction_loss_components)cells=[['paired_materials',s.paired_materials],['paired_rows',s.paired_rows],['excess_mse',s.excess_mse==null?null:s.excess_mse+' '+s.squared_unit],['skill',s.skill]];
   else if(tables.paired_calibration_contrast){const a=tables.paired_calibration_contrast[0]||{};cells=[['raw_estimate_exact',a.raw_estimate_exact],['calibrated_estimate_exact',a.calibrated_estimate_exact],['change_exact',a.change_exact],['change_delta_se',a.change_delta_se]];}
   else if(tables.independent_repeat_assessment){const a=tables.independent_repeat_assessment;cells=[['repeatTargets',a.length],['corroborated_deviation',a.filter(v=>v.status==='corroborated_deviation').length],['inconsistent_records',a.filter(v=>v.status==='inconsistent_records').length]];}
   else if(tables.haplotype_reference_envelope)cells=[['qcGroups',s.groups],['reference_called',s.reference_called],['observed_called',s.target_called],['qcFlagGroups',s.flagged_groups]];
   else if(tables.haplotype_phenotype_audit)cells=[['target_n',s.target_n],['assessable',s.assessable],['unit',s.unit]];
   else if(tables.target_measurements)cells=[['qcCalibrated',s.complete_reference_blocks+' / '+s.reference_blocks],['target_blocks',s.target_blocks],['flagged_slots',(tables.target_blocks||[]).reduce((n,b)=>n+b.flagged_slots,0)],['qcVerified',s.verified_updates]];
   else if(tables.metadata_audit)cells=[['alias_matches',s.alias_matches],['identifier_collisions',s.identifier_collisions],['records_changed_in_source',s.records_changed_in_source],['records_changed_in_copy',s.records_changed_in_copy]];
   else return '';
   break;
 default:return '';
 }
 return '<section class="ml-scientific-reading" aria-label="'+e(t('outputs'))+'"><dl>'+cells.map(([key,v])=>'<div><dt>'+e(isMemberModel(id,s.mode)?memberLabel(key):qcMethod(id)||s.mode==='fixed_covariance_certificate'||s.mode==='reference_panel_envelope'?diag(key):sl(key))+'</dt><dd>'+e(sd(v))+'</dd></div>').join('')+'</dl>'+(isMemberModel(id,s.mode)?'<p>'+e(memberLabel('note'))+'</p>':'')+(id==='ordered_effect_filter'?trajectoryFigure(r):id==='mobius_contributions'?blockContributionMatrix(r):'')+'</section>';
}

const diagnosticLabels={
ld_support_conflicts:["不符合零噪声 LD 的位点","不符合零雜訊 LD 的基因座","Variants incompatible with zero-noise LD","Variants incompatibles avec le LD sans bruit","Variantes incompatibles con LD sin ruido","Zaratarik gabeko LDarekin bateraezinak diren aldaerak","Variants incompatibles amb LD sense soroll"],
members:["涉及位点","涉及基因座","Variants involved","Variants concernés","Variantes implicadas","Inplikatutako aldaerak","Variants implicades"],
constraint:["检验的约束","檢驗的約束","Constraint checked","Contrainte vérifiée","Restricción comprobada","Egiaztatutako baldintza","Restricció comprovada"],
relative_deviation:["按本组分数缩放的偏差","依本組分數縮放的偏差","Deviation on the local score scale","Écart à l’échelle locale des scores","Desviación en la escala local","Desbideratzea tokiko eskalan","Desviació a l’escala local"],
ld_block_null_space:["区块零空间约束","區塊零空間約束","LD block null space","Noyau du bloc de LD","Espacio nulo del bloque de LD","LD blokearen nukleoa","Espai nul del bloc de LD"],
identical_or_opposite_ld_columns:["完全连锁的有符号分数一致性","完全連鎖的有符號分數一致性","Signed scores at exact LD aliases","Scores signés des variants en LD parfait","Puntuaciones con signo en LD exacto","LD zehatzeko puntuazio zeinudunak","Puntuacions amb signe en LD exacte"],
exact_ld_group_membership:["完全连锁位点的组内证据", "完全連鎖基因座的組內證據", "Evidence within exact LD groups", "Preuves au sein des groupes de LD parfait", "Evidencia en grupos de LD exacto", "LD zehatzeko taldeen ebidentzia", "Evidència dins dels grups de LD exacte"],
group_id:["组代表位点", "組代表基因座", "Group representative", "Représentant du groupe", "Representante del grupo", "Taldearen ordezkaria", "Representant del grup"],
member_count:["组内位点数", "組內基因座數", "Variants per group", "Variants par groupe", "Variantes por grupo", "Taldeko aldaerak", "Variants per grup"],
orientation_to_group_reference:["相对代表位点的方向", "相對代表基因座的方向", "Orientation relative to representative", "Orientation par rapport au représentant", "Orientación respecto al representante", "Ordezkariarekiko orientazioa", "Orientació respecte al representant"],
group_pip:["整组后验概率", "整組後驗機率", "Group posterior probability", "Probabilité a posteriori du groupe", "Probabilidad posterior del grupo", "Taldearen a posteriori probabilitatea", "Probabilitat posterior del grup"],
log_group_pip:["整组后验概率（ln）", "整組後驗機率（ln）", "Log group posterior", "Log de la probabilité du groupe", "Log de la probabilidad del grupo", "Taldearen probabilitatearen logaritmoa", "Log de la probabilitat del grup"],
conditional_prior:["组内位置先验", "組內位置先驗", "Prior within group", "A priori dans le groupe", "Previa dentro del grupo", "Talde barruko aurretikoa", "Prèvia dins del grup"],
conditional_posterior:["组内位置后验", "組內位置後驗", "Posterior within group", "A posteriori dans le groupe", "Posterior dentro del grupo", "Talde barruko ondorengoa", "Posterior dins del grup"],
log_conditional_prior:["组内位置先验（ln）", "組內位置先驗（ln）", "Log prior within group", "Log de l’a priori dans le groupe", "Log de la distribución a priori en el grupo", "Talde barruko aurretikoaren logaritmoa", "Log de la a priori dins del grup"],
log_conditional_posterior:["组内位置后验（ln）", "組內位置後驗（ln）", "Log posterior within group", "Log de l’a posteriori dans le groupe", "Log de la posterior en el grupo", "Talde barruko ondorengoaren logaritmoa", "Log de la posterior dins del grup"],
matched_functional_units:["独立区块的功能配对","獨立區塊的功能配對","Functional pairs by independent block","Paires fonctionnelles par bloc indépendant","Pares funcionales por bloque independiente","Funtzio-bikoteak bloke independenteka","Parells funcionals per bloc independent"],
functional_retention_effect:["功能保留的条件估计","功能保留的條件估計","Conditional functional retention","Rétention fonctionnelle conditionnelle","Retención funcional condicional","Atxikipen funtzional baldintzatua","Retenció funcional condicional"],
focal:["目标类锚点","目標類錨點","Focal anchor","Ancrage cible","Ancla focal","Aingura fokala","Àncora focal"],
comparison:["对照锚点","對照錨點","Comparison anchor","Ancrage témoin","Ancla de comparación","Konparazio-aingura","Àncora de comparació"],
can_favor_focal_left:["目标偏左是否可能","目標偏左是否可能","Focal-left direction possible","Orientation cible à gauche possible","Posible orientación focal a la izquierda","Fokala ezkerrean posible","Orientació focal a l’esquerra possible"],
can_favor_comparison_left:["对照偏左是否可能","對照偏左是否可能","Comparison-left direction possible","Orientation témoin à gauche possible","Posible orientación de comparación a la izquierda","Kontrola ezkerrean posible","Orientació del control a l’esquerra possible"],
can_be_uninformative:["是否可能不提供方向","是否可能無方向資訊","Can be uninformative","Peut être non informatif","Puede no aportar dirección","Noranzkorik gabe gera daiteke","Pot no aportar direcció"],
focal_left:["目标锚点 · 左侧","目標錨點 · 左側","Focal anchor · left","Ancrage cible · gauche","Ancla focal · izquierda","Aingura fokala · ezkerra","Àncora focal · esquerra"],
focal_right:["目标锚点 · 右侧","目標錨點 · 右側","Focal anchor · right","Ancrage cible · droite","Ancla focal · derecha","Aingura fokala · eskuina","Àncora focal · dreta"],
comparison_left:["对照锚点 · 左侧","對照錨點 · 左側","Comparison anchor · left","Ancrage témoin · gauche","Ancla de comparación · izquierda","Konparazio-aingura · ezkerra","Àncora de comparació · esquerra"],
comparison_right:["对照锚点 · 右侧","對照錨點 · 右側","Comparison anchor · right","Ancrage témoin · droite","Ancla de comparación · derecha","Konparazio-aingura · eskuina","Àncora de comparació · dreta"],
funcUninformative:["不提供方向","無方向資訊","No directional information","Aucune information directionnelle","Sin información direccional","Noranzko-informaziorik ez","Sense informació direccional"],
funcUnresolved:["判读未定","判讀未定","Calls unresolved","Appels indéterminés","Llamadas sin resolver","Deiak ebazteke","Crides sense resoldre"],
funcPresent:["确认保留","確認保留","Retained","Retenu","Retenido","Atxikia","Retingut"],
funcAbsent:["确认缺失","確認缺失","Assessed absence","Absence établie","Ausencia verificada","Ez egotea egiaztatuta","Absència verificada"],
certificateMode:["协方差数值审计", "協方差數值審核", "Covariance audit", "Audit des covariances", "Auditoría de covarianzas", "Kobariantza-auditoria", "Auditoria de covariàncies"],
certificateRead:["比较同一观测在固定协方差模型下的权重。示例给出两个模型。数值区间仅度量计算精度。", "比較同一觀測在固定協方差模型下的權重。範例給出兩個模型。數值區間僅衡量計算精度。", "Compare weights of fixed covariance models for one observation. The two-model example measures numerical uncertainty.", "Comparez deux modèles de covariance fixes pour une observation. Les intervalles mesurent la précision numérique.", "Compare los pesos de dos modelos de covarianza fijos para una observación. Los intervalos miden la precisión numérica.", "Konparatu bi kobariantza-eredu finkoren pisuak behaketa berean. Tarteek zenbakizko doitasuna neurtzen dute.", "Compareu els pesos de dos models de covariància fixos per a una observació. Els intervals mesuren la precisió numèrica."],
candidate_certificates:["模型数值区间", "模型數值區間", "Model enclosures", "Intervalles numériques des modèles", "Intervalos numéricos de modelos", "Ereduen zenbakizko tarteak", "Intervals numèrics dels models"],
candidate_count:["候选模型", "候選模型", "Candidate models", "Modèles candidats", "Modelos candidatos", "Eredu hautagaiak", "Models candidats"],
coordinate_count:["观测维数", "觀測維數", "Observation dimensions", "Dimensions observées", "Dimensiones observadas", "Behaketa-dimentsioak", "Dimensions observades"],
all_logdet_tolerances_met:["达到指定误差", "達到指定誤差", "Within tolerance", "Tolérance respectée", "Dentro de la tolerancia", "Tolerantziaren barruan", "Dins la tolerància"],
candidate_id:["模型", "模型", "Model", "Modèle", "Modelo", "Eredua", "Model"],
spectral_bounds:["特征值范围", "特徵值範圍", "Spectral bounds", "Bornes spectrales", "Cotas espectrales", "Espektro-mugak", "Cotes espectrals"],
logdet_interval:["对数行列式区间", "對數行列式區間", "Log-determinant interval", "Intervalle du log-déterminant", "Intervalo del log-determinante", "Log-determinantearen tartea", "Interval del log-determinant"],
exact_ldl_reference_logdet:["精确分解对照区间", "精確分解對照區間", "Exact-factorization reference", "Référence par factorisation exacte", "Referencia de factorización exacta", "Faktorizazio zehatzaren erreferentzia", "Referència per factorització exacta"],
trace_truncation_bound:["截断误差上界", "截斷誤差上界", "Truncation error bound", "Borne de troncature", "Cota de truncamiento", "Trunkatze-errorearen muga", "Cota de truncament"],
quadratic_interval:["二次型区间", "二次型區間", "Quadratic-form interval", "Intervalle de la forme quadratique", "Intervalo de forma cuadrática", "Forma koadratikoaren tartea", "Interval de la forma quadràtica"],
logdet_half_width_within_tolerance:["达到对数行列式容差", "達到對數行列式容差", "Log-determinant within tolerance", "Log-déterminant dans la tolérance", "Log-determinante dentro de la tolerancia", "Log-determinantea tolerantziaren barruan", "Log-determinant dins la tolerància"],
log_unnormalized_weight_interval:["未归一对数权重区间", "未歸一對數權重區間", "Unnormalized log weight", "Log-poids non normalisé", "Log-peso sin normalizar", "Normalizatu gabeko log-pisua", "Log-pes sense normalitzar"],
log_posterior_weight_interval:["后验对数权重区间","後驗對數權重區間","Log posterior weight interval","Intervalle du log-poids a posteriori","Intervalo del log-peso posterior","A posterioriko log-pisuaren tartea","Interval del log-pes posterior"],
posterior_weight_interval:["后验权重区间", "後驗權重區間", "Posterior weight interval", "Intervalle du poids a posteriori", "Intervalo de peso posterior", "A posterioriko pisu-tartea", "Interval del pes posterior"],
selective_intervals:["筛选后效应区间","篩選後效應區間","Post-selection effect interval","Intervalle après sélection","Intervalo tras selección","Hautaketaren ondorengo tartea","Interval després de la selecció"],
selection_constraints:["实际筛选条件","實際篩選條件","Recorded selection constraints","Contraintes de sélection","Restricciones de selección","Hautaketa-murriztapenak","Restriccions de selecció"],
target:["目标量","目標量","Target","Cible","Objetivo","Helburua","Objectiu"],
effect_unit:["效应单位","效應單位","Effect unit","Unité d’effet","Unidad del efecto","Efektuaren unitatea","Unitat de l’efecte"],
estimate:["观测估计","觀測估計","Observed estimate","Estimation observée","Estimación observada","Behatutako estimazioa","Estimació observada"],
estimate_exact:["观测估计（精确值）","觀測估計（精確值）","Exact observed estimate","Estimation observée exacte","Estimación observada exacta","Behatutako estimazio zehatza","Estimació observada exacta"],
sampling_sd:["筛选前标准差","篩選前標準差","Pre-selection SD","Écart-type avant sélection","Desviación estándar a priori","Hautatu aurreko desbideratzea","Desviació estàndard a priori"],
variance_exact:["筛选前方差（精确值）","篩選前變異數（精確值）","Exact pre-selection variance","Variance exacte avant sélection","Varianza exacta a priori","Hautatu aurreko bariantza zehatza","Variància exacta a priori"],
lower:["下限","下限","Lower endpoint","Borne inférieure","Límite inferior","Beheko muga","Límit inferior"],
upper:["上限","上限","Upper endpoint","Borne supérieure","Límite superior","Goiko muga","Límit superior"],
lower_offset_sd:["下限相对观测值的偏移（标准差）","下限相對觀測值的偏移（標準差）","Lower offset from observation (SD)","Écart inférieur à l’observation (ÉT)","Desplazamiento inferior (DE)","Beheko desplazamendua (DE)","Desplaçament inferior (DE)"],
upper_offset_sd:["上限相对观测值的偏移（标准差）","上限相對觀測值的偏移（標準差）","Upper offset from observation (SD)","Écart supérieur à l’observation (ÉT)","Desplazamiento superior (DE)","Goiko desplazamendua (DE)","Desplaçament superior (DE)"],
truncation_lower_exact:["截断分布下界（精确值）","截斷分布下界（精確值）","Exact lower truncation bound","Troncature inférieure exacte","Truncamiento inferior exacto","Beheko trunkatze-muga zehatza","Truncament inferior exacte"],
truncation_upper_exact:["截断分布上界（精确值）","截斷分布上界（精確值）","Exact upper truncation bound","Troncature supérieure exacte","Truncamiento superior exacto","Goiko trunkatze-muga zehatza","Truncament superior exacte"],
lower_unbounded:["截断分布无下界","截斷分布無下界","Support unbounded below","Support non borné en bas","Soporte sin límite inferior","Euskarria behetik mugagabea","Suport sense límit inferior"],
upper_unbounded:["截断分布无上界","截斷分布無上界","Support unbounded above","Support non borné en haut","Soporte sin límite superior","Euskarria goitik mugagabea","Suport sense límit superior"],
constraint_id:["条件标识","條件識別碼","Constraint ID","Identifiant de contrainte","ID de restricción","Murriztapenaren IDa","ID de restricció"],
direction:["约束方向","約束方向","Bound direction","Sens de la borne","Sentido del límite","Mugaren noranzkoa","Sentit del límit"],
slack_exact:["观测到约束面的余量","觀測到約束面的餘量","Constraint slack","Marge de la contrainte","Holgura de la restricción","Murriztapenaren marjina","Marge de la restricció"],
projection_slope_exact:["沿目标方向的系数","沿目標方向的係數","Slope along contrast","Pente selon le contraste","Pendiente del contraste","Kontrastearen norabideko malda","Pendent del contrast"],
offset_bound_exact:["界限相对观测值的偏移","界限相對觀測值的偏移","Bound offset from observation","Écart de la borne à l’observation","Desplazamiento del límite","Mugaren desplazamendua","Desplaçament del límit"],
nuisance:["仅约束其余分量","僅約束其餘分量","Nuisance-only constraint","Contrainte sur les autres composantes","Restricción de componentes auxiliares","Gainerako osagaien murriztapena","Restricció dels altres components"],
use_centered_endpoints:["请使用相对观测值的端点偏移","請使用相對觀測值的端點偏移","Use offsets from observation","Utiliser les écarts à l’observation","Use desplazamientos respecto a la observación","Erabili behaketarekiko desplazamenduak","Utilitzeu els desplaçaments respecte a l’observació"],
outside_recorded_event:["观测未满足筛选规则","觀測未滿足篩選規則","Observation outside selection event","Observation hors sélection","Observación fuera de la selección","Behaketa hautaketatik kanpo","Observació fora de la selecció"],
zero_width_selection_event:["筛选支持区间宽度为零","篩選支持區間寬度為零","Zero-width selection support","Support de largeur nulle","Soporte de ancho cero","Zero zabalerako euskarria","Suport d’amplada zero"],
observation_on_selection_boundary:["观测位于筛选边界","觀測位於篩選邊界","Observation on selection boundary","Observation à la frontière","Observación en el límite","Behaketa hautaketa-mugan","Observació al límit"],
unrepresentable_sampling_sd:["标准差超出数值范围","標準差超出數值範圍","SD outside numeric range","Écart-type hors plage","Desviación fuera de rango","Desbideratzea barrutitik kanpo","Desviació fora de rang"],
unresolved_interval_at_numeric_precision:["当前精度下端点未解出","目前精度下端點未解出","Unresolved endpoints at numeric precision","Bornes non résolues à cette précision","Extremos sin resolver a esta precisión","Muturrak ezin dira zehaztasun honekin kalkulatu","Extrems no resolts amb aquesta precisió"],
toPopulation:["用于群体关联", "用於族群關聯", "Use for population association", "Utiliser pour une analyse d’association", "Usar en el análisis de asociación", "Erabili populazioko asoziazioan", "Utilitza en l’anàlisi d’associació"],
qcTrait:["表型测量项", "表現型測量項", "Phenotype measurement", "Mesure du phénotype", "Medida del fenotipo", "Fenotipoaren neurketa", "Mesura del fenotip"],
qcUseRaw:["使用原值", "使用原值", "Use original values", "Utiliser les valeurs initiales", "Usar valores originales", "Erabili jatorrizko balioak", "Utilitza els valors originals"],
qcUseCopy:["选用核实副本", "選用核實副本", "Use verified copy", "Utiliser la copie vérifiée", "Usar copia verificada", "Erabili kopia egiaztatua", "Utilitza la còpia verificada"],
qcReplaceCurrent:["继续将替换当前选定的表型表。", "繼續將替換目前選取的表現型表。", "Continuing replaces the currently selected phenotype table.", "Continuer remplacera la table de phénotypes sélectionnée.", "Continuar sustituirá la tabla de fenotipos seleccionada.", "Jarraituz gero, hautatutako fenotipo-taula ordezkatuko da.", "Continuar substituirà la taula de fenotips seleccionada."],
qcGroupIdentity:["此测量项有多个可能的材料。请给相应输入行填写 sample_id，再运行质控。", "此測量項有多個可能的材料。請為相應輸入列填寫 sample_id，再執行品管。", "Some rows have multiple possible materials. Set sample_id on those input rows and rerun QC.", "Précisez sample_id pour les lignes ambiguës et relancez le contrôle.", "Indica sample_id en las filas ambiguas y repite el control.", "Zehaztu sample_id zalantzazko errenkadetan eta errepikatu kontrola.", "Indica sample_id a les files ambigües i repeteix el control."],
qcRange:["数值超出群体关联可读取的范围，请换算单位后重试。", "數值超出族群關聯可讀取的範圍，請換算單位後重試。", "Values exceed the association reader’s numeric range. Rescale the units and retry.", "Valeurs hors plage numérique. Changez d’unité et réessayez.", "Valores fuera del rango numérico. Cambia la unidad y vuelve a intentarlo.", "Balioak barruti numerikotik kanpo daude. Aldatu unitatea eta saiatu berriro.", "Valors fora del rang numèric. Canvia la unitat i torna-ho a provar."],
qcBusy:["当前群体任务正在运行，请等它结束后再选择表型。", "目前族群工作執行中，請在結束後選擇表現型。", "Wait for the current population task to finish before selecting another phenotype.", "Attendez la fin de la tâche en cours avant de choisir un phénotype.", "Espera a que termine la tarea actual antes de elegir otro fenotipo.", "Itxaron uneko lana amaitu arte beste fenotipo bat hautatu aurretik.", "Espera que acabi la tasca abans de triar un altre fenotip."],
qcOld:["重新运行这份质控输入后，即可在这里按材料编号传递表型。", "重新執行此品管輸入後，即可在此依材料編號傳遞表現型。", "Rerun this QC input to transfer phenotypes by sample ID.", "Relancez ce contrôle pour transférer les phénotypes par identifiant.", "Repite el control para transferir los fenotipos por identificador.", "Errepikatu kontrola fenotipoak lagin-IDaren arabera eramateko.", "Repeteix el control per transferir els fenotips per identificador."],

 growthDemo:["拟合择优／均匀混合规则","擬合擇優／均勻混合規則","Fit mixed attachment rules","Ajuster un mélange de règles","Ajustar una mezcla de reglas","Doitu lotura-arauen nahasketa","Ajusta una mescla de regles"],
 growthRead:["用早期到达事件估计“按节点度数选择”和“均匀选择”的混合权重。然后在后续已知到达事件中逐次预测连接目标，与两种规则分别比较；并不预测整张未来网络。","以早期到達事件估計「依節點度數選擇」與「均勻選擇」的混合權重，再於後續已知事件逐次預測連接目標並與兩種規則比較，並非預測整張未來網路。","Fit the mix of degree-based and uniform attachment on early arrivals. Score the next target choices, given the observed arrivals and past choices, against both simple rules. This does not forecast the whole future graph.","Estimez le mélange entre degré et choix uniforme sur les premières arrivées. Comparez les prédictions des cibles suivantes aux deux règles simples, en conditionnant sur les arrivées observées ; le graphe futur entier n’est pas prédit.","Estime la mezcla de elección por grado y uniforme en las primeras llegadas. Compare las predicciones de los objetivos siguientes con las dos reglas, dadas las llegadas observadas; no se predice toda la red futura.","Doitu graduaren araberako eta ausazko hautaketen nahasketa hasierako gertaeretan. Alderatu ondorengo helburuen iragarpena bi arauekin, ikusitako gertaerak kontuan hartuta. Ez da etorkizuneko sare osoa iragartzen.","Estimeu la mescla de selecció per grau i uniforme en les primeres arribades. Compareu les prediccions dels objectius següents amb les dues regles, condicionades a les arribades observades; no es prediu tota la xarxa futura."],
 attachment_prediction:["训练与留出事件预测","訓練與留出事件預測","Training and held-out predictions","Prédictions en apprentissage et en validation","Predicciones en entrenamiento y validación","Entrenamenduko eta kanpoko iragarpenak","Prediccions d’entrenament i de validació"],
 rule:["连接规则","連接規則","Attachment rule","Règle d’attachement","Regla de conexión","Lotura-araua","Regla de connexió"],
 segment:["时间段","時段","Time segment","Période","Tramo temporal","Denbora-tartea","Tram temporal"],
 degree_weight:["择优规则权重","擇優規則權重","Degree-rule weight","Poids de la règle par degré","Peso de la regla por grado","Gradu-arauaren pisua","Pes de la regla per grau"],
 target_choices:["目标选择次数","目標選擇次數","Target choices","Choix de cibles","Elecciones de objetivo","Helburuen hautaketak","Seleccions d’objectiu"],
 log_likelihood:["对数似然","對數概似","Log likelihood","Log-vraisemblance","Log-verosimilitud","Log-egiantza","Log-versemblança"],
 log_ratio_to_uniform:["相对均匀规则的对数似然比","相對均勻規則的對數概似比","Log ratio to uniform","Log-rapport au choix uniforme","Log-razón frente a elección uniforme","Hautaketa uniformearekiko log-erlazioa","Log-raó respecte la selecció uniforme"],
 log_score_per_target:["每次选择的对数评分","每次選擇的對數分數","Log score per choice","Score logarithmique par choix","Puntuación logarítmica por elección","Hautaketa bakoitzeko log-puntuazioa","Puntuació logarítmica per selecció"],
 train:["训练段","訓練段","Training","Apprentissage","Entrenamiento","Entrenamendua","Entrenament"],
 heldout:["留出段","留出段","Held out","Validation","Validación","Kanpoan utzita","Validació"],
 uniform:["均匀选择","均勻選擇","Uniform choice","Choix uniforme","Elección uniforme","Hautaketa uniformea","Selecció uniforme"],
 degree:["按度数选择","依度數選擇","Degree-based choice","Choix par degré","Elección por grado","Graduaren araberako hautaketa","Selecció per grau"],
 training_mle_mixture:["训练段拟合的混合规则","訓練段擬合的混合規則","Training-fitted mixture","Mélange ajusté en apprentissage","Mezcla ajustada en entrenamiento","Entrenamenduan doitutako nahasketa","Mescla ajustada en entrenament"],
 zero_probability:["该选择的模型概率为零","該選擇的模型機率為零","Choice has zero model probability","Probabilité nulle pour ce choix","Elección con probabilidad nula","Hautaketaren probabilitatea nulua da","Elecció amb probabilitat nul·la"],
 log_mass_outside_union:['并集之外的对数后验质量（含零模型）','聯集之外的對數後驗質量（含零模型）','Log mass outside union, including null','Log-masse hors de l’union, nul inclus','Logaritmo de la masa fuera de la unión, incluido el nulo','Bilduratik kanpoko masaren logaritmoa, nulua barne','Logaritme de la massa fora de la unió, nul inclòs'],
 varianceFit:["拟合过程方差","擬合過程變異數","Fit process variance","Estimer la variance du processus","Ajustar la varianza del proceso","Egokitu prozesuaren bariantza","Ajusta la variància del procés"],
 varianceFitRead:["用训练段估计有序信号在位置或时间间隔内的变化方差，再检查留出观测。区分过程变化与测量误差。","用訓練段估計有序訊號隨位置或時間變化的變異數，再檢查留出觀測。區分過程變化與測量誤差。","Estimate process variance from the training segment, then inspect held-out observations. Variation along the sequence is distinct from measurement error.","Estimez la variance du processus sur le segment d’apprentissage, puis examinez les observations réservées. Distinguez variation du processus et erreur de mesure.","Estime la varianza del proceso en el tramo de entrenamiento y revise las observaciones reservadas. No confunda la variación del proceso con el error de medición.","Estimatu prozesuaren bariantza entrenamendu-tartean eta aztertu kanpoan utzitako behaketak. Bereizi sekuentziaren aldakuntza eta neurketa-errorea.","Estimeu la variància del procés al tram d’entrenament i reviseu les observacions reservades. Distingiu variació del procés i error de mesura."],
 outside_panel_model:["不在模型内的情况","模型未涵蓋的情況","Outside the modeled scenarios","Situations non modélisées","Situaciones no modeladas","Ereduak hartzen ez dituen egoerak","Situacions no modelades"],
 situation:["情形","情況","Situation","Situation","Situación","Egoera","Situació"],
 modeled:["模型是否涵盖","是否由模型涵蓋","Modeled","Modélisée","Modelada","Modelatuta","Modelada"],
 multiple_causal_signals:["区域内有多个因果信号","區域內有多個因果訊號","Multiple causal signals in the region","Plusieurs signaux causaux dans la région","Varias señales causales en la región","Eskualdeko seinale kausal anitz","Diversos senyals causals a la regió"],
 untyped_causal_variant:["因果变异未分型","因果變異未定型","Untyped causal variant","Variant causal non génotypé","Variante causal no genotipada","Genotipatu gabeko aldaera kausala","Variant causal no genotipada"],
 unlisted_reference_population:["未纳入的参考群体","未納入的參考族群","Unlisted reference population","Population de référence non étudiée","Población de referencia no incluida","Sartu gabeko erreferentzia-populazioa","Població de referència no inclosa"],
 evidence_id:["原始证据编号","原始證據編號","Source observation ID","Identifiant de l’observation source","ID de la observación fuente","Jatorrizko behaketaren IDa","ID de l’observació font"],
 observed_trait_count:["实测性状数","實測性狀數","Observed traits","Caractères mesurés","Rasgos observados","Behatutako ezaugarriak","Caràcters observats"],
 other_observed_coordinates:["其他末端实测数","其他末端實測數","Observations at other tips","Observations aux autres feuilles","Observaciones en otras puntas","Beste muturretako behaketak","Observacions en altres puntes"],
 observed_values:["原始观测向量","原始觀測向量","Observed vector","Vecteur observé","Vector observado","Behatutako bektorea","Vector observat"],
 loo_mean:["留出后的预测均值","留出後的預測平均值","Held-out predictive mean","Moyenne prédite hors échantillon","Media predictiva al omitir","Kanpoan utzitakoaren iragarpen-batezbestekoa","Mitjana predictiva en ometre"],
 loo_latent_covariance:["留出后的状态协方差","留出後的狀態共變異數","Held-out state covariance","Covariance de l’état tenu à l’écart","Covarianza del estado omitido","Kanpoan utzitako egoeraren kobariantza","Covariància de l’estat omès"],
 loo_observation_covariance:["留出测量的预测协方差","留出測量的預測共變異數","Held-out measurement covariance","Covariance prédite de la mesure retirée","Covarianza predictiva de la medición omitida","Kendutako neurketaren iragarpen-kobariantza","Covariància predictiva de la mesura omesa"],
 loo_residual:["留出预测残差","留出預測殘差","Held-out residuals","Résidus de prédiction hors échantillon","Residuos de predicción al omitir","Kanpoan utzitako iragarpen-hondarrak","Residus de predicció en ometre"],
 loo_offset_from_root_prior:["留出均值与根先验之差","留出平均值與根先驗之差","Held-out mean minus root prior","Écart de la moyenne à l’a priori racine","Media omitida menos la distribución a priori de raíz","Kanpoko batezbestekoa ken sustraiaren aurretikoa","Mitjana omesa menys la a priori de l’arrel"],
 posterior_covariance:["后验协方差","後驗共變異數","Posterior covariance","Covariance a posteriori","Covarianza posterior","Ondorengo kobariantza","Covariància posterior"],
 increment_covariance:["分支增量协方差","分支增量共變異數","Branch increment covariance","Covariance des accroissements","Covarianza de los incrementos","Adarreko gehikuntzen kobariantza","Covariància dels increments"],
 mean_offset_from_root_prior:["均值相对根先验的变化","平均值相對根先驗的變化","Mean relative to root prior","Moyenne par rapport à l’a priori racine","Media respecto a la distribución a priori de la raíz","Sustraiaren aurretikoarekiko batezbestekoa","Mitjana respecte de la a priori de l’arrel"],
 length_exact:["枝长","枝長","Branch length","Longueur de branche","Longitud de rama","Adarraren luzera","Longitud de branca"],
 label:["对比名称","對比名稱","Contrast name","Nom du contraste","Nombre del contraste","Kontrastearen izena","Nom del contrast"],
 covariance_source:["协方差依据","共變異數依據","Covariance source","Source de covariance","Fuente de covarianza","Kobariantzaren iturria","Font de covariància"],
 n_terms:["对比项数","對比項數","Contrast terms","Termes du contraste","Términos del contraste","Kontrastearen terminoak","Termes del contrast"],
 raw_sampling_variance_exact:["原始估计方差","原始估計變異數","Raw sampling variance","Variance initiale","Varianza original","Hasierako bariantza","Variància original"],
 calibrated_delta_variance_exact:["校准估计方差","校準估計變異數","Calibrated variance","Variance étalonnée","Varianza calibrada","Kalibratutako bariantza","Variància calibrada"],
 raw_calibrated_delta_covariance_exact:["校准前后协方差","校準前後共變異數","Before–after covariance","Covariance avant–après","Covarianza antes–después","Aurreko eta osteko kobariantza","Covariància abans–després"],
 change_delta_variance_exact:["变化量方差","變化量變異數","Change variance","Variance du changement","Varianza del cambio","Aldaketaren bariantza","Variància del canvi"],
 calibration_group:["校准标准品组","校準標準品組","Calibration standard group","Groupe de calibration","Grupo de calibración","Kalibrazio-erreferentzia taldea","Grup de calibratge"],
 shared_variance_in_contrast_exact:["共享标准品的方差贡献","共用標準品的變異數貢獻","Shared variance contribution","Contribution de la variance commune","Aporte de la varianza compartida","Bariantza partekatuaren ekarpena","Contribució de la variància compartida"],
 fieldCheckTitle:["用田间参照家系校正株高（可选）", "用田間參照家系校正株高（可選）", "Adjust height using field checks (optional)", "Ajuster la hauteur avec des témoins au champ (facultatif)", "Ajustar la altura con testigos de campo (opcional)", "Egokitu altuera landako kontrol-familiekin (aukerakoa)", "Ajusta l’alçada amb testimonis de camp (opcional)"],
 fieldCheckHelp:["每个文件只含一对来源和目标环境，单位为厘米。参照表每行填同一家系在两个环境的实测均值。软件将参照家系的平均变化加到每份预测，保留原值和排序。", "每個檔案只含一對來源和目標環境，單位為公分。參照表每行填同一家系在兩個環境的實測均值。將參照家系的平均變化加到每份預測，保留原值和排序。", "Use one source–target environment pair, in centimetres. Enter each check family’s measured mean in both environments. Its average change across families shifts every prediction. The download retains the original values and rankings.", "Utilisez une seule paire de milieux et des hauteurs en centimètres. Saisissez les deux moyennes mesurées de chaque famille témoin. Le décalage moyen s’applique à chaque prédiction. Les valeurs initiales et le classement sont conservés.", "Use un solo par de ambientes y alturas en centímetros. Indique las dos medias observadas de cada familia testigo. El cambio medio se suma a cada predicción. Se conservan los valores originales y el orden.", "Erabili iturri- eta xede-inguruneen bikote bakarra, eta eman altuerak zentimetrotan. Eman kontrol-familia bakoitzaren bi inguruneetako batezbestekoak. Gehitu familien batez besteko aldaketa iragarpen bakoitzari. Jatorrizko balioak eta ordena gordetzen dira.", "Utilitzeu un sol parell d’ambients i alçades en centímetres. Introduïu les dues mitjanes observades de cada família testimoni. El canvi mitjà se suma a cada predicció. Es conserven els valors originals i l’ordre."],
 fieldCheckRefs:["配对参照家系（TSV）", "配對參照家系（TSV）", "Paired field checks (TSV)", "Familles témoins appariées (TSV)", "Familias testigo emparejadas (TSV)", "Kontrol-familia parekatuak (TSV)", "Famílies testimoni aparellades (TSV)"],
 fieldCheckPred:["待校正的预测（TSV）", "待校正的預測（TSV）", "Predictions to adjust (TSV)", "Prédictions à ajuster (TSV)", "Predicciones para ajustar (TSV)", "Egokitu beharreko iragarpenak (TSV)", "Prediccions per ajustar (TSV)"],
 fieldCheckGet:["计算并下载校正结果", "計算並下載校正結果", "Calculate and download", "Calculer et télécharger", "Calcular y descargar", "Kalkulatu eta deskargatu", "Calcula i baixa"],
 fieldCheckOffset:["平均偏移（cm）", "平均偏移（cm）", "Mean shift (cm)", "Décalage moyen (cm)", "Desplazamiento medio (cm)", "Batez besteko aldaketa (cm)", "Desplaçament mitjà (cm)"],
 fieldCheckInvalid:["请核对表头和单位。每个材料编号须唯一，参照与预测的材料须不同。实测株高须为正数，空值请先核对。", "請核對表頭與單位。每個材料編號須唯一，參照與預測材料須不同。實測株高須為正數，請先核對缺值。", "Check the headers and units. Use unique IDs and separate check and prediction families. Measured heights must be positive, with a value in each required cell.", "Vérifiez les en-têtes et les unités. Chaque famille doit avoir un identifiant unique. Séparez témoins et prédictions. Renseignez les valeurs requises et des hauteurs mesurées positives.", "Revise los encabezados y las unidades. Use identificadores únicos y familias distintas para controles y predicciones. Complete los campos y use alturas medidas positivas.", "Egiaztatu goiburuak eta unitateak. Erabili ID bakarrak eta familia desberdinak kontroletarako eta iragarpenetarako. Bete beharrezko gelaxkak; neurtutako altuerek positiboak izan behar dute.", "Reviseu les capçaleres i les unitats. Useu identificadors únics i famílies diferents per als testimonis i les prediccions. Ompliu els camps obligatoris amb alçades mesurades positives."],
 fieldCheckFail:["未能读取文件或生成下载，请重新选择文件。", "未能讀取檔案或產生下載，請重新選擇檔案。", "Could not read the files or generate the download. Select the files again.", "Lecture des fichiers ou téléchargement impossible. Sélectionnez les fichiers à nouveau.", "No se pudieron leer los archivos o generar la descarga. Vuelva a seleccionarlos.", "Ezin izan dira fitxategiak irakurri edo deskarga sortu. Hautatu berriro.", "No s’han pogut llegir els fitxers o generar la baixada. Torneu-los a seleccionar."],
 riceBaselineTable:["下载株高模型与传统方法的实测对照（TSV）", "下載株高模型與傳統方法的實測對照（TSV）", "Download field comparisons with standard height models (TSV)", "Télécharger les comparaisons sur le terrain des modèles de hauteur (TSV)", "Descargar la comparación en campo de los modelos de altura (TSV)", "Deskargatu altuera-modeloen landa-konparazioa (TSV)", "Baixa la comparació de camp dels models d’alçada (TSV)"],
 riceTransferCase:["下载水稻株高训练与预测示例（ZIP）", "下載水稻株高訓練與預測範例（ZIP）", "Download the rice height training and prediction example (ZIP)", "Télécharger l’exemple de prédiction de la hauteur du riz (ZIP)", "Descargar el ejemplo de entrenamiento y predicción de la altura del arroz (ZIP)", "Deskargatu arrozaren altuera iragartzeko entrenamendu-adibidea (ZIP)", "Baixa l’exemple d’entrenament i predicció de l’alçada de l’arròs (ZIP)"],
 frozen_prediction_loss:["\u51bb\u7ed3\u9884\u6d4b\u4e0e\u8bad\u7ec3\u5747\u503c", "\u51cd\u7d50\u9810\u6e2c\u8207\u8a13\u7df4\u5747\u503c", "Frozen predictions vs training mean", "Pr\u00e9dictions fig\u00e9es et moyenne d\u2019entra\u00eenement", "Predicciones fijadas y media de entrenamiento", "Iragarpen finkoak eta entrenamenduko batezbestekoa", "Prediccions fixades i mitjana d\u2019entrenament"],
 frozenLossHelp:["\u540c\u4e00\u6750\u6599\u3001\u540c\u4e00\u5b63\u8282\u6bd4\u8f83\u4e24\u79cd\u5e73\u65b9\u8bef\u5dee\u3002\u6b63\u5dee\u8868\u793a\u6a21\u578b\u8bef\u5dee\u8f83\u5927\u3002\u6309\u6750\u6599\u7b49\u6743\u53ef\u907f\u514d\u591a\u5b63\u6d4b\u91cf\u7684\u6750\u6599\u5360\u66f4\u5927\u6743\u91cd\u3002", "\u540c\u4e00\u6750\u6599\u3001\u540c\u4e00\u5b63\u7bc0\u6bd4\u8f03\u5169\u7a2e\u5e73\u65b9\u8aa4\u5dee\u3002\u6b63\u5dee\u8868\u793a\u6a21\u578b\u8aa4\u5dee\u8f03\u5927\u3002\u6309\u6750\u6599\u7b49\u6b0a\u53ef\u907f\u514d\u591a\u5b63\u6e2c\u91cf\u7684\u6750\u6599\u5360\u66f4\u5927\u6b0a\u91cd\u3002", "Compare squared errors for the same material and season. Positive differences favor the training mean. Equal material weights balance repeated seasons.", "Comparez les erreurs quadratiques pour le m\u00eame mat\u00e9riel et la m\u00eame saison. Un \u00e9cart positif favorise la moyenne d\u2019entra\u00eenement. Le poids \u00e9gal par mat\u00e9riel \u00e9quilibre les saisons r\u00e9p\u00e9t\u00e9es.", "Compare errores cuadrados del mismo material y estaci\u00f3n. Una diferencia positiva favorece la media de entrenamiento. Los pesos iguales por material equilibran las estaciones repetidas.", "Alderatu material eta sasoi bereko errore karratuak. Diferentzia positiboak entrenamenduko batezbestekoa hobesten du. Materialen pisu berdinek sasoi errepikatuak orekatzen dituzte.", "Compareu errors quadr\u00e0tics del mateix material i temporada. Una difer\u00e8ncia positiva afavoreix la mitjana d\u2019entrenament. Els pesos iguals per material equilibren les temporades repetides."],
 weighting:["\u6c47\u603b\u6743\u91cd", "\u5f59\u7e3d\u6b0a\u91cd", "Aggregation weights", "Pond\u00e9ration", "Ponderaci\u00f3n", "Agregazio-pisuak", "Ponderaci\u00f3"],
 material_equal:["\u6bcf\u4efd\u6750\u6599\u7b49\u6743", "\u6bcf\u4efd\u6750\u6599\u7b49\u6b0a", "Equal per material", "Poids \u00e9gal par mat\u00e9riel", "Peso igual por material", "Pisu bera material bakoitzeko", "Pes igual per material"],
 observation_equal:["\u6bcf\u4e2a\u5b8c\u6574\u6750\u6599\u5b63\u7b49\u6743", "\u6bcf\u500b\u5b8c\u6574\u6750\u6599\u5b63\u7b49\u6b0a", "Equal per complete material-season", "Poids \u00e9gal par mat\u00e9riel-saison complet", "Peso igual por material y estaci\u00f3n completos", "Pisu bera material-sasoi oso bakoitzeko", "Pes igual per material i temporada complets"],
 predictions_and_reference_frozen:["\u5df2\u5728\u67e5\u770b\u9a8c\u8bc1\u8868\u578b\u524d\u51bb\u7ed3\u9884\u6d4b\u548c\u8bad\u7ec3\u5747\u503c", "已在查看驗證表現型前凍結預測和訓練均值", "Predictions and training mean fixed before observing validation phenotypes", "Pr\u00e9dictions et moyenne fix\u00e9es avant les ph\u00e9notypes de validation", "Predicciones y media fijadas antes de observar los fenotipos de validaci\u00f3n", "Iragarpenak eta batezbestekoa baliozkotzeko fenotipoak ikusi aurretik finkatuta", "Prediccions i mitjana fixades abans d\u2019observar els fenotips de validaci\u00f3"],
 paired_rows:["\u5b8c\u6574\u6750\u6599\u5b63", "\u5b8c\u6574\u6750\u6599\u5b63", "Paired material-seasons", "Mat\u00e9riels-saisons complets", "Materiales-estaciones completos", "Material-sasoi osoak", "Materials-temporades complets"],
 paired_materials:["\u6709\u5b8c\u6574\u6d4b\u91cf\u7684\u6750\u6599", "\u6709\u5b8c\u6574\u6e2c\u91cf\u7684\u6750\u6599", "Materials with paired observations", "Mat\u00e9riels avec observations appari\u00e9es", "Materiales con observaciones pareadas", "Behaketa parekatuak dituzten materialak", "Materials amb observacions aparellades"],
 missing_rows:["\u4e0d\u5b8c\u6574\u6750\u6599\u5b63", "\u4e0d\u5b8c\u6574\u6750\u6599\u5b63", "Incomplete material-seasons", "Mat\u00e9riels-saisons incomplets", "Materiales-estaciones incompletos", "Material-sasoi osatugabeak", "Materials-temporades incomplets"],
 prediction_loss_components:["\u9884\u6d4b\u8bef\u5dee\u5206\u89e3", "\u9810\u6e2c\u8aa4\u5dee\u5206\u89e3", "Prediction error decomposition", "D\u00e9composition de l\u2019erreur", "Descomposici\u00f3n del error", "Errorearen deskonposizioa", "Descomposici\u00f3 de l\u2019error"],
 paired_prediction_errors:["\u9010\u6761\u9884\u6d4b\u8bef\u5dee", "\u9010\u689d\u9810\u6e2c\u8aa4\u5dee", "Paired errors by observation", "Erreurs appari\u00e9es par observation", "Errores pareados por observaci\u00f3n", "Behaketa bakoitzaren errore parekatuak", "Errors aparellats per observaci\u00f3"],
 material_prediction_loss:["\u9010\u6750\u6599\u9884\u6d4b\u8bef\u5dee", "\u9010\u6750\u6599\u9810\u6e2c\u8aa4\u5dee", "Prediction error by material", "Erreur par mat\u00e9riel", "Error por material", "Material bakoitzaren errorea", "Error per material"],
 model_mse:["\u6a21\u578b\u5747\u65b9\u8bef\u5dee", "\u6a21\u578b\u5747\u65b9\u8aa4\u5dee", "Model MSE", "Erreur quadratique moyenne du mod\u00e8le", "Error cuadr\u00e1tico medio del modelo", "Ereduaren batez besteko errore karratua", "Error quadr\u00e0tic mitj\u00e0 del model"],
 baseline_mse:["\u8bad\u7ec3\u5747\u503c\u7684\u5747\u65b9\u8bef\u5dee", "\u8a13\u7df4\u5747\u503c\u7684\u5747\u65b9\u8aa4\u5dee", "Training-mean MSE", "Erreur quadratique de la moyenne d\u2019entra\u00eenement", "Error cuadr\u00e1tico de la media de entrenamiento", "Entrenamenduko batezbestekoaren errore karratua", "Error quadr\u00e0tic de la mitjana d\u2019entrenament"],
 excess_mse:["\u6a21\u578b\u51cf\u8bad\u7ec3\u5747\u503c\u7684\u5747\u65b9\u8bef\u5dee", "\u6a21\u578b\u6e1b\u8a13\u7df4\u5747\u503c\u7684\u5747\u65b9\u8aa4\u5dee", "Excess MSE (model \u2212 reference)", "\u00c9cart d\u2019erreur quadratique (mod\u00e8le \u2212 r\u00e9f\u00e9rence)", "Diferencia de error (modelo \u2212 referencia)", "Errore karratuen aldea (eredua \u2212 erreferentzia)", "Difer\u00e8ncia d\u2019error (model \u2212 refer\u00e8ncia)"],
 squared_bias_change:["\u504f\u5dee\u5e73\u65b9\u4e4b\u5dee", "\u504f\u5dee\u5e73\u65b9\u4e4b\u5dee", "Change in squared bias", "Diff\u00e9rence des biais quadratiques", "Diferencia de sesgos cuadrados", "Alborapen karratuen aldea", "Difer\u00e8ncia dels biaixos quadr\u00e0tics"],
 prediction_variance:["\u9884\u6d4b\u503c\u7684\u52a0\u6743\u65b9\u5dee", "預測值的加權變異數", "Weighted prediction variance", "Variance pond\u00e9r\u00e9e des pr\u00e9dictions", "Varianza ponderada de predicciones", "Iragarpenen bariantza haztatua", "Vari\u00e0ncia ponderada de prediccions"],
 negative_twice_covariance:["\u8d1f\u4e8c\u500d\u9884\u6d4b\u4e0e\u5b9e\u6d4b\u7684\u534f\u65b9\u5dee", "\u8ca0\u4e8c\u500d\u9810\u6e2c\u8207\u5be6\u6e2c\u7684\u5171\u8b8a\u7570\u6578", "\u22122 \u00d7 prediction\u2013observation covariance", "\u22122 \u00d7 covariance pr\u00e9diction\u2013observation", "\u22122 \u00d7 covarianza predicci\u00f3n\u2013observaci\u00f3n", "\u22122 \u00d7 iragarpen-behaketa kobariantza", "\u22122 \u00d7 covari\u00e0ncia predicci\u00f3\u2013observaci\u00f3"],
 paired_type:["\u9010\u6761\u6bd4\u8f83", "\u9010\u689d\u6bd4\u8f03", "Paired comparison", "Comparaison appari\u00e9e", "Comparaci\u00f3n pareada", "Konparazio parekatua", "Comparaci\u00f3 aparellada"],
 model_lower_loss:["\u6a21\u578b\u8bef\u5dee\u66f4\u5c0f", "\u6a21\u578b\u8aa4\u5dee\u66f4\u5c0f", "Lower model loss", "Erreur du mod\u00e8le plus faible", "Menor error del modelo", "Ereduaren errorea txikiagoa", "Error del model inferior"],
 model_higher_loss:["\u6a21\u578b\u8bef\u5dee\u66f4\u5927", "\u6a21\u578b\u8aa4\u5dee\u66f4\u5927", "Higher model loss", "Erreur du mod\u00e8le plus \u00e9lev\u00e9e", "Mayor error del modelo", "Ereduaren errorea handiagoa", "Error del model superior"],
 unscored:["\u7f3a\u5c11\u89c2\u6d4b\u6216\u9884\u6d4b", "\u7f3a\u5c11\u89c0\u6e2c\u6216\u9810\u6e2c", "Missing observation or forecast", "Observation ou pr\u00e9diction manquante", "Falta la observaci\u00f3n o la predicci\u00f3n", "Behaketa edo iragarpena falta da", "Manca l\u2019observaci\u00f3 o la predicci\u00f3"],
 tie:["\u8bef\u5dee\u76f8\u540c", "\u8aa4\u5dee\u76f8\u540c", "Equal loss", "Erreurs \u00e9gales", "Errores iguales", "Errore berdina", "Errors iguals"],
 season:["\u5b63\u8282", "\u5b63\u7bc0", "Season", "Saison", "Estaci\u00f3n", "Sasoia", "Temporada"],
 skill:["\u76f8\u5bf9\u8bad\u7ec3\u5747\u503c\u7684\u8bef\u5dee\u6539\u5584\u6bd4\u4f8b", "\u76f8\u5c0d\u8a13\u7df4\u5747\u503c\u7684\u8aa4\u5dee\u6539\u5584\u6bd4\u4f8b", "Relative improvement over training mean", "Am\u00e9lioration relative \u00e0 la moyenne d\u2019entra\u00eenement", "Mejora relativa a la media de entrenamiento", "Hobekuntza erlatiboa entrenamenduko batezbestekoarekiko", "Millora relativa a la mitjana d\u2019entrenament"],
 frozenImport:["\u5bfc\u5165\u5916\u90e8\u9884\u6d4b\u8868\uff08TSV\uff09", "\u532f\u5165\u5916\u90e8\u9810\u6e2c\u8868\uff08TSV\uff09", "Import an external prediction table (TSV)", "Importer des pr\u00e9dictions externes (TSV)", "Importar predicciones externas (TSV)", "Inportatu kanpoko iragarpenak (TSV)", "Importa prediccions externes (TSV)"],
 predictor_source:["\u51bb\u7ed3\u6a21\u578b\u7684\u540d\u79f0\u6216\u7248\u672c", "\u51cd\u7d50\u6a21\u578b\u7684\u540d\u7a31\u6216\u7248\u672c", "Frozen model name or version", "Nom ou version du mod\u00e8le fig\u00e9", "Nombre o versi\u00f3n del modelo fijado", "Eredu finkoaren izena edo bertsioa", "Nom o versi\u00f3 del model fixat"],
 training_mean_source:["\u8bad\u7ec3\u5747\u503c\u7684\u6765\u6e90", "\u8a13\u7df4\u5747\u503c\u7684\u4f86\u6e90", "Training mean source", "Source de la moyenne d\u2019entra\u00eenement", "Fuente de la media de entrenamiento", "Entrenamenduko batezbestekoaren jatorria", "Font de la mitjana d\u2019entrenament"],
 evaluation_source:["\u9a8c\u8bc1\u7fa4\u4f53\u7684\u540d\u79f0\u6216\u6765\u6e90", "驗證族群的名稱或來源", "Evaluation cohort name or source", "Nom ou source de la cohorte d\u2019\u00e9valuation", "Nombre o fuente de la cohorte de evaluaci\u00f3n", "Ebaluazio-kohortearen izena edo jatorria", "Nom o font de la cohort d\u2019avaluaci\u00f3"],
 squared_unit:["\u635f\u5931\u5355\u4f4d", "\u640d\u5931\u55ae\u4f4d", "Loss unit", "Unit\u00e9 de perte", "Unidad de p\u00e9rdida", "Galeraren unitatea", "Unitat de p\u00e8rdua"],
 missing_fields:["\u7f3a\u5c11\u5b57\u6bb5", "\u7f3a\u5c11\u6b04\u4f4d", "Missing fields", "Champs manquants", "Campos faltantes", "Falta diren eremuak", "Camps mancants"],
 model_loss_exact:["\u6a21\u578b\u5e73\u65b9\u8bef\u5dee", "\u6a21\u578b\u5e73\u65b9\u8aa4\u5dee", "Model squared error", "Erreur quadratique du mod\u00e8le", "Error cuadr\u00e1tico del modelo", "Ereduaren errore karratua", "Error quadr\u00e0tic del model"],
 baseline_loss_exact:["\u8bad\u7ec3\u5747\u503c\u5e73\u65b9\u8bef\u5dee", "\u8a13\u7df4\u5747\u503c\u5e73\u65b9\u8aa4\u5dee", "Reference squared error", "Erreur quadratique de r\u00e9f\u00e9rence", "Error cuadr\u00e1tico de referencia", "Erreferentziaren errore karratua", "Error quadr\u00e0tic de refer\u00e8ncia"],
 excess_loss_exact:["\u6a21\u578b\u51cf\u57fa\u7ebf\u7684\u5e73\u65b9\u8bef\u5dee", "\u6a21\u578b\u6e1b\u57fa\u7dda\u7684\u5e73\u65b9\u8aa4\u5dee", "Model minus reference squared error", "Erreur du mod\u00e8le moins celle de r\u00e9f\u00e9rence", "Error del modelo menos el de referencia", "Ereduaren eta erreferentziaren errore-aldea", "Error del model menys el de refer\u00e8ncia"],
 overall_weight_exact:["\u8be5\u884c\u5360\u603b\u4f53\u7684\u6743\u91cd", "\u8a72\u884c\u5360\u7e3d\u9ad4\u7684\u6b0a\u91cd", "Weight in overall loss", "Poids dans la perte globale", "Peso en la p\u00e9rdida global", "Galeran duen pisua", "Pes en la p\u00e8rdua global"],
 cohort:["\u6574\u4e2a\u9a8c\u8bc1\u7fa4\u4f53", "整個驗證族群", "Overall cohort", "Cohorte enti\u00e8re", "Cohorte total", "Kohorte osoa", "Cohort sencera"],
 delete_one_material_lower:["\u5220\u4e00\u6750\u6599\u540e\u7684\u6700\u4f4e\u5dee\u503c", "\u522a\u4e00\u6750\u6599\u5f8c\u7684\u6700\u4f4e\u5dee\u503c", "Lowest difference after omitting one material", "\u00c9cart minimal apr\u00e8s retrait d\u2019un mat\u00e9riel", "Diferencia m\u00ednima al omitir un material", "Material bat kendutako gutxieneko aldea", "Difer\u00e8ncia m\u00ednima en ometre un material"],
 delete_one_material_upper:["\u5220\u4e00\u6750\u6599\u540e\u7684\u6700\u9ad8\u5dee\u503c", "\u522a\u4e00\u6750\u6599\u5f8c\u7684\u6700\u9ad8\u5dee\u503c", "Highest difference after omitting one material", "\u00c9cart maximal apr\u00e8s retrait d\u2019un mat\u00e9riel", "Diferencia m\u00e1xima al omitir un material", "Material bat kendutako gehieneko aldea", "Difer\u00e8ncia m\u00e0xima en ometre un material"],
 pairedRepeatDemo:["技术复测前后对比", "技術複測前後對比", "Technical repeat contrast", "Contraste de mesures répétées", "Contraste de mediciones repetidas", "Neurketa errepikatuen kontrastea", "Contrast de mesures repetides"],
 variance_propagation:["方差计算方法", "變異數計算方法", "Variance calculation", "Calcul de variance", "Cálculo de la varianza", "Bariantzaren kalkulua", "Càlcul de la variància"],
 repeat_covariance_source:["复测误差协方差来源", "複測誤差共變異數來源", "Repeat error covariance source", "Source de la covariance des erreurs de répétition", "Fuente de covarianza de errores repetidos", "Neurketa errepikatuen erroreen kobariantzaren iturria", "Font de la covariància dels errors repetits"],
 exact_fixed_linear_weights:["固定权重的精确线性传播", "固定權重的精確線性傳播", "Exact linear propagation with fixed weights", "Propagation linéaire exacte à poids fixes", "Propagación lineal exacta con pesos fijos", "Pisu finkoko hedapen lineal zehatza", "Propagació lineal exacta amb pesos fixos"],
 first_order_delta:["一阶误差传播", "一階誤差傳播", "First-order uncertainty propagation", "Propagation au premier ordre", "Propagación de primer orden", "Lehen ordenako hedapena", "Propagació de primer ordre"],
 copy_estimated_repeat_standard_covariance_unspecified:["复测误差与标准品之间的协方差未知", "複測誤差與標準品之間的共變異數未知", "Repeat–standard covariance unavailable", "Covariance entre répétitions et étalons inconnue", "Covarianza entre repeticiones y patrón desconocida", "Errepikapenen eta estandarraren arteko kobariantza ezezaguna", "Covariància entre repeticions i patró desconeguda"],
 pairedRepeatHelp:["比较同一组材料的原始与复测估计。默认使用原值。要查看复测副本及变化量的标准误，请选择生成核实副本，并提供测量误差的联合协方差。", "比較同一組材料的原始與複測估計。預設使用原值。若要查看複測副本和變化量的標準誤，請選擇產生核實副本，並提供測量誤差的聯合共變異數。", "Compare original and repeated measurements for the same materials. The default uses original values. Select a verified copy and supply the joint error covariance to estimate the change and its standard error.", "Comparez les mesures initiales et répétées des mêmes échantillons. Les valeurs initiales sont utilisées par défaut. Pour obtenir la variation et son erreur type (SE), choisissez une copie vérifiée et renseignez la covariance conjointe des erreurs.", "Compare las mediciones originales y repetidas de las mismas muestras. Por defecto se usan los valores originales. Seleccione una copia verificada e indique la covarianza conjunta de los errores para estimar el cambio y su error estándar.", "Alderatu lagin beretako jatorrizko eta errepikatutako neurketak. Lehenespenez, jatorrizko balioak erabiltzen dira. Aldaketa eta haren errore estandarra kalkulatzeko, hautatu egiaztatutako kopia eta zehaztu erroreen kobariantza bateratua.", "Compareu les mesures originals i repetides de les mateixes mostres. Per defecte es fan servir els valors originals. Seleccioneu una còpia verificada i indiqueu la covariància conjunta dels errors per estimar el canvi i el seu error estàndard."],
 pairedDemo:["校准前后对比","校準前後對比","Before–after calibration contrast","Contraste avant et après calibration","Contraste antes y después de calibrar","Kalibrazio aurreko eta osteko kontrastea","Contrast abans i després de calibrar"],
 boundDemo:["仪器误差界","儀器誤差界","Instrument error bounds","Bornes d’erreur instrumentale","Cotas de error instrumental","Tresnaren errore-mugak","Límits d’error instrumental"],
 pairedHelp:["在同一批测量上按预设权重计算校准前后的对比。共享标准品会让两次对比相关，变化量的方差包含这项协方差；校准误差采用一阶近似。","對同一批測量依預設權重計算校準前後的對比。共用標準品使兩次對比相關；變化量納入其共變異數。校準誤差採一階近似。","Compare the same prespecified linear contrast before and after calibration. A shared standard links the estimates; the variance of their difference includes that covariance. Calibration uncertainty uses a first-order approximation.","Comparez le même contraste linéaire avant et après calibration. L’étalon commun relie les estimations ; la variance de leur différence inclut cette covariance. L’incertitude de calibration est approchée au premier ordre.","Compare el mismo contraste antes y después de calibrar. El patrón compartido correlaciona las estimaciones; la varianza del cambio incluye esa covarianza. La incertidumbre de calibración es de primer orden.","Alderatu kontraste lineal bera kalibratu aurretik eta ondoren. Erreferentzia komunak estimazioak lotzen ditu; aldearen bariantzak kobariantza hori dakar. Kalibrazioaren ziurgabetasuna lehen ordenakoa da.","Compareu el mateix contrast abans i després de calibrar. El patró compartit relaciona les estimacions; la variància del canvi inclou la covariància. La incertesa del calibratge s’aproxima a primer ordre."],
 boundHelp:["按仪器在测试条件下已核实的非量化误差上限，加上读数的量化误差半宽，得到与复测相容的可行范围。这是确定性误差界，不是置信区间。","以測試條件下經核實的非量化誤差上限，加上讀數的量化誤差半寬，得到與複測相容的可行範圍。這是確定性界限，不是信賴區間。","Add the documented non-quantization error bound to the half-width from readout quantization. This gives the feasible range for the repeat under the stated conditions. It is a deterministic bound, not a confidence interval.","Ajoutez la borne d’erreur hors quantification à la demi-largeur de quantification de la lecture. La plage obtenue est une borne déterministe sous les conditions indiquées, pas un intervalle de confiance.","Sume la cota de error no debida a cuantización y la semiamplitud de cuantización de la lectura. El rango factible es determinista bajo las condiciones declaradas; no es un intervalo de confianza.","Gehitu kuantizaziotik kanpoko errore-muga eta irakurketaren kuantizazio-tartearen erdia. Emandako baldintzetan lortutako tartea determinista da, ez konfiantza-tartea.","Sumeu el límit d’error aliè a la quantització i la semiamplada de quantització de la lectura. El rang factible és determinista en les condicions indicades; no és un interval de confiança."],
 paired_calibration_contrast:["校准前后的配对对比","校準前後的配對對比","Paired calibration contrast","Contraste apparié de calibration","Contraste de calibración emparejado","Kalibrazio-kontraste parekatua","Contrast de calibratge aparellat"],
 raw_estimate_exact:["原始估计","原始估計","Original estimate","Estimation initiale","Estimación original","Jatorrizko estimazioa","Estimació original"],
 calibrated_estimate_exact:["校准后的估计","校準後估計","Calibrated estimate","Estimation étalonnée","Estimación calibrada","Kalibratutako estimazioa","Estimació calibrada"],
 change_exact:["配对变化量","配對變化量","Paired change","Variation appariée","Cambio emparejado","Aldaketa parekatua","Canvi aparellat"],
 change_delta_se:["变化的标准误","變化標準誤","Change SE","Erreur-type du changement","Error estándar del cambio","Aldaketaren errore estandarra","Error estàndard del canvi"],
 paired_contrast_estimated:["已估计配对对比","已估計配對對比","Paired contrast estimated","Contraste apparié estimé","Contraste emparejado estimado","Kontraste parekatua estimatuta","Contrast aparellat estimat"],
 binaryMode:["二态性状的获得与丢失","二態性狀的獲得與丟失","Binary character gain and loss","Gains et pertes d’un caractère binaire","Ganancias y pérdidas de un carácter binario","Karaktere bitarraren irabaziak eta galerak","Guanys i pèrdues d’un caràcter binari"],
 binaryRead:["为每个速率和根先验方案读取节点概率。分支的预期获得与丢失次数可大于一。未知末端提供中性似然，两个状态的驻留时间之和等于枝长。","逐一查看各速率及根先驗設定的節點機率。每條分支可能多次獲得或丟失性狀。未知末端提供中性概似，兩個狀態的駐留時間之和等於枝長。","Compare node probabilities across the supplied rates and root priors. A branch may gain or lose the character more than once. Unknown tips supply no state evidence. Residence times sum to branch length.","Comparez les probabilités des nœuds selon les taux et les a priori à la racine. Une branche peut changer plusieurs fois. Une feuille inconnue n’apporte aucune information. Les temps de séjour totalisent la longueur de branche.","Compare las probabilidades de los nodos entre tasas y distribuciones de la raíz. Una rama puede cambiar varias veces. Las puntas desconocidas no aportan información. Los tiempos suman la longitud de la rama.","Konparatu nodoetako probabilitateak tasen eta sustraiaren banaketen arabera. Adar batean hainbat aldaketa gerta daitezke. Mutur ezezagunek ez dute informaziorik ematen. Egoeretako denboren batura adarraren luzera da.","Compareu les probabilitats dels nodes segons les taxes i la distribució de l’arrel. Una branca pot canviar diverses vegades. Les puntes desconegudes no aporten informació. Els temps sumen la longitud de la branca."],
 binary_tree_nodes:["节点状态后验","節點狀態後驗","Node state probabilities","Probabilités des états aux nœuds","Probabilidades de los estados nodales","Nodoetako egoeren probabilitateak","Probabilitats dels estats dels nodes"],
 binary_tree_branches:["分支变化与驻留时间","分支變化與駐留時間","Branch changes and residence times","Changements et temps de séjour par branche","Cambios y permanencias por rama","Adarreko aldaketak eta egoera-denborak","Canvis i temps de permanència per branca"],
 binary_tree_scenarios:["速率与根先验方案","速率與根先驗方案","Rate and root-prior scenarios","Scénarios de taux et de racine","Escenarios de tasas y raíz","Tasen eta sustraiaren agertokiak","Escenaris de taxes i arrel"],
 expected_gains:["预期获得次数","預期獲得次數","Expected gains","Gains attendus","Ganancias esperadas","Espero diren irabaziak","Guanys esperats"],
 expected_losses:["预期丢失次数","預期丟失次數","Expected losses","Pertes attendues","Pérdidas esperadas","Espero diren galerak","Pèrdues esperades"],
 time_state0:["状态 0 的驻留时间","狀態 0 的駐留時間","Time in state 0","Temps dans l’état 0","Tiempo en estado 0","0 egoerako denbora","Temps en l’estat 0"],
 time_state1:["状态 1 的驻留时间","狀態 1 的駐留時間","Time in state 1","Temps dans l’état 1","Tiempo en estado 1","1 egoerako denbora","Temps en l’estat 1"],
 scenario:["方案","方案","Scenario","Scénario","Escenario","Agertokia","Escenari"],
 state:["状态","狀態","Status","Statut","Estado","Egoera","Estat"],
 terminal:["末端节点","末端節點","Terminal node","Nœud terminal","Nodo terminal","Muturreko nodoa","Node terminal"],
 rate_source:["速率依据","速率依據","Rate source","Source des taux","Fuente de las tasas","Tasen iturria","Font de les taxes"],
 root_prior_source:["根先验依据","根先驗依據","Root prior source","Source de l’a priori racine","Fuente del prior de la raíz","Sustraiaren aurretikoaren iturria","Font de la distribució inicial"],
 root_p1:["根的状态 1 先验概率","根的狀態 1 先驗機率","Root prior P(1)","P(1) a priori à la racine","P(1) a priori en la raíz","Sustraiaren hasierako P(1)","P(1) a priori a l’arrel"],
 rate_per_branch_unit:["计率所用枝长单位","計率所用枝長單位","Rate per branch unit","Unité des longueurs pour les taux","Unidad de rama para tasas","Tasaren adar-unitatea","Unitat de branca per a les taxes"],
 gain_rate:["获得速率","獲得速率","Gain rate","Taux de gain","Tasa de ganancia","Irabazi-tasa","Taxa de guany"],
 loss_rate:["丢失速率","丟失速率","Loss rate","Taux de perte","Tasa de pérdida","Galera-tasa","Taxa de pèrdua"],
 informative_tips:["有状态信息的末端","有狀態資訊的末端","Informative tips","Feuilles informatives","Puntas informativas","Mutur informatiboak","Puntes informatives"],
 missing_uninformative_confirmed:["确认缺测本身不提供状态信息","確認缺測本身不提供狀態資訊","Confirm missingness gives no state information","Confirmer que les données manquantes n’informent pas l’état","Confirmar que el dato faltante no informa sobre el estado","Baieztatu falta den datuak ez duela egoerari buruzko informaziorik","Confirmeu que la dada mancant no informa de l’estat"],
 conditional_on_scenario:["给定方案的条件结果","給定方案的條件結果","Conditional on scenario","Conditionnel au scénario","Condicional al escenario","Agertokiaren baldintzapean","Condicional a l’escenari"],
 no_state_information:["观测未区分两个状态","觀測未區分兩個狀態","Calls provide no state information","Observations sans information sur l’état","Sin información sobre el estado","Egoerari buruzko informaziorik ez","Sense informació sobre l’estat"],
 zero_observation_probability:["观测在此方案下概率为零","觀測在此方案下機率為零","Observations impossible under this scenario","Observations impossibles dans ce scénario","Observaciones imposibles según este escenario","Behaketak ezinezkoak agertoki honetan","Observacions impossibles en aquest escenari"],
 branch_precision_limit:["分支数值范围超限","分支數值範圍超限","Branch arithmetic limit exceeded","Limite numérique de branche dépassée","Límite numérico de rama superado","Adarraren zenbakizko muga gainditua","Límit numèric de branca superat"],
 p_state0:["P(0)","P(0)","P(0)","P(0)","P(0)","P(0)","P(0)"],
 p_state1:["P(1)","P(1)","P(1)","P(1)","P(1)","P(1)","P(1)"],
 p00:["P(0→0)","P(0→0)","P(0→0)","P(0→0)","P(0→0)","P(0→0)","P(0→0)"],
 p01:["P(0→1)","P(0→1)","P(0→1)","P(0→1)","P(0→1)","P(0→1)","P(0→1)"],
 p10:["P(1→0)","P(1→0)","P(1→0)","P(1→0)","P(1→0)","P(1→0)","P(1→0)"],
 p11:["P(1→1)","P(1→1)","P(1→1)","P(1→1)","P(1→1)","P(1→1)","P(1→1)"],
 joint_tree_states:["相关性状的节点状态","相關性狀的節點狀態","Joint node states","États conjoints aux nœuds","Estados conjuntos por nodo","Nodoetako baterako egoerak","Estats conjunts als nodes"],
 joint_tree_branches:["相关性状的分支变化","相關性狀的分支變化","Joint branch changes","Variations conjointes par branche","Cambios conjuntos por rama","Adarretako baterako aldaketak","Canvis conjunts per branca"],
 joint_tree_tip_loo:["整组性状的末端留出","整組性狀的末端留出","Leave out the whole tip vector","Retrait du vecteur de la feuille","Omisión del vector completo de una punta","Muturreko bektore osoa kanpoan","Omissió del vector complet d’una punta"],
 certified_bound:["有凭据的误差硬界","有憑據的誤差硬界","Certified error bound","Borne d’erreur certifiée","Cota de error certificada","Egiaztatutako errore-muga","Límit d’error certificat"],
 deterministic_feasible_set:["确定性可行范围","確定性可行範圍","Deterministic feasible range","Plage réalisable déterministe","Rango factible determinista","Tarte egingarri determinista","Rang factible determinista"],
 error_model:["测量误差模型","測量誤差模型","Measurement error model","Modèle d’erreur de mesure","Modelo de error de medición","Neurketa-errorearen eredua","Model d’error de mesura"],
 interval_kind:["范围类型","範圍類型","Interval interpretation","Interprétation de l’intervalle","Interpretación del intervalo","Tartearen interpretazioa","Interpretació de l’interval"],
 shared_calibration_factors:["共享校准参数","共用校準參數","Shared calibration factors","Facteurs de calibration communs","Factores de calibración compartidos","Partekatutako kalibrazio-faktoreak","Factors de calibratge compartits"],
 source:["来源","來源","Source","Source","Fuente","Iturria","Font"],
 wholeRegionMode:["检验整个预设区域", "檢驗整個預設區域", "Test a prespecified region", "Tester une région prédéfinie", "Contrastar una región predefinida", "Aztertu aurrez zehaztutako eskualdea", "Contrasta una regió predefinida"],
 wholeRegionRead:["先确定区域，再检验其中的关联分数是否整体偏离零。各参考模型取最大的 P 值。区域检验通过后，具体位点仍可能难以区分。同时比较多个方向时，读合并后的 Holm 校正列。", "先確定區域，再檢驗其中的關聯分數是否整體偏離零。各參考模型取最大的 P 值。具體基因座仍可能難以區分。同時比較多個方向時，讀合併後的 Holm 校正欄。", "Fix the region in advance and test whether its score vector has zero mean. Use the largest P value across reference models. A region can show association while individual markers remain unresolved. Read the combined Holm column when testing directions together.", "Fixez la région avant de tester si son vecteur de scores a une moyenne nulle. Retenez la plus grande valeur P des modèles. Une association régionale peut laisser les marqueurs indiscernables. Pour plusieurs directions, lisez la correction conjointe de Holm.", "Fije la región antes de contrastar si su vector de puntuaciones tiene media cero. Tome el mayor valor P de los modelos. Una asociación regional puede dejar los marcadores sin resolver. Para varias direcciones, use la corrección conjunta de Holm.", "Finkatu eskualdea puntuazioen batezbestekoa zero den aztertu aurretik. Hartu erreferentzia-ereduetako P baliorik handiena. Eskualdean lotura egonda ere, markatzaileak bereizezinak izan daitezke. Norabide anitzetarako erabili Holm zuzenketa bateratua.", "Fixeu la regió abans de contrastar si el vector de puntuacions té mitjana zero. Preneu el valor P més gran dels models. Una associació regional pot deixar els marcadors sense resoldre. Per a diverses direccions, utilitzeu la correcció conjunta de Holm."],
 whole_region_family:["全区域与预设方向的检验", "全區域與預設方向的檢驗", "Whole region and fixed directions", "Région entière et directions fixées", "Región completa y direcciones fijas", "Eskualde osoa eta norabide finkoak", "Regió completa i direccions fixades"],
 whole_region_scenarios:["各参考模型的全区域检验", "各參考模型的全區域檢驗", "Whole-region test by reference model", "Test régional par modèle", "Prueba regional por modelo", "Eskualde-proba ereduz eredu", "Prova regional per model"],
 whole_region:["全区域", "全區域", "Whole region", "Région entière", "Región completa", "Eskualde osoa", "Regió completa"],
 posterior_typed_signal:["区域内已分型信号的后验概率", "區域內已分型訊號的後驗機率", "Posterior probability of a typed regional signal", "Probabilité a posteriori d’un signal régional typé", "Probabilidad posterior de una señal regional genotipada", "Eskualdeko seinale genotipatuaren a posteriori probabilitatea", "Probabilitat posterior d’un senyal regional genotipat"],
 minimum_typed_signal_mass:["各模型最低区域信号概率", "各模型最低區域訊號機率", "Lowest regional signal probability", "Probabilité régionale minimale", "Probabilidad regional mínima", "Eskualdeko seinalearen gutxieneko probabilitatea", "Probabilitat regional mínima"],
 whole_region_log10_p:["全区域最不利 log₁₀(P)", "全區域最不利 log₁₀(P)", "Worst-case regional log₁₀(P)", "log₁₀(P) régional maximal", "log₁₀(P) regional máximo", "Eskualdeko log₁₀(P) handiena", "log₁₀(P) regional màxim"],
 subspaceMode:["联合检验预设方向", "聯合檢驗預設方向", "Test fixed directions jointly", "Tester ensemble les directions fixées", "Contrastar conjuntamente las direcciones", "Probatu norabide finkoak batera", "Contrasta conjuntament les direccions"],
 template_conditional_directions:["控制其余方向后的独有分量", "控制其餘方向後的獨有分量", "Unique component given other directions", "Composante propre après les autres directions", "Componente propia dadas las otras direcciones", "Beste norabideekiko osagai berezia", "Component propi donades les altres direccions"],
 subspaceRead:["联合检验只问这组方向是否整体偏离零。自由度由可识别的秩决定。若同时解释各方向和联合结果，请读「含联合检验」一列；它对所有模板和一个联合检验一起校正。 独有分量表描述控制其余方向后剩下多少信号，不另报 P。", "聯合檢驗只問這組方向是否整體偏離零。自由度由可識別的秩決定。同時解讀各方向與聯合結果時，請讀「含聯合檢驗」一欄；它對所有模板加上一個聯合檢驗一起校正。 獨有分量表描述控制其餘方向後剩下多少訊號，不另報 P。", "Test whether all fixed directions have zero mean together. Degrees of freedom use identifiable rank. When interpreting individual directions and the joint test together, use the Holm column that includes every direction plus the joint test. The conditional table describes what each direction adds beyond the others, without another P-value.", "Le test conjoint porte sur la nullité simultanée des directions fixées. Les degrés de liberté dépendent du rang identifiable. Pour interpréter les directions et leur test conjoint, utilisez la correction de Holm qui les inclut tous. La table conditionnelle décrit l’apport propre de chaque direction, sans P supplémentaire.", "Se contrasta si todas las direcciones fijadas tienen media cero. El rango identificable determina los grados de libertad. Para interpretar las direcciones y la prueba conjunta, use la columna Holm que las incluye a todas. La tabla condicional describe qué añade cada dirección a las demás, sin otro P.", "Norabide finko guztien batezbestekoa zero den aztertzen da. Askatasun-graduak identifika daitekeen heinetik datoz. Norabide guztiak eta proba bateratua interpretatzeko, erabili guztiak biltzen dituen Holm zutabea. Baldintzapeko taulak norabide bakoitzaren ekarpen berezia deskribatzen du, beste P baliorik eman gabe.", "Es contrasta si totes les direccions fixades tenen mitjana zero. El rang identificable determina els graus de llibertat. Per interpretar-les juntament amb la prova conjunta, feu servir la columna de Holm que les inclou totes. La taula condicional descriu l’aportació pròpia de cada direcció, sense una altra P."],
 template_and_joint_family:["各方向与联合检验的家族校正", "各方向與聯合檢驗的家族校正", "Directions and joint test: family adjustment", "Directions et test conjoint : correction familiale", "Direcciones y contraste conjunto: ajuste familiar", "Norabideen eta proba bateratuaren familia-zuzenketa", "Direccions i prova conjunta: ajust familiar"],
 template_joint_scenarios:["各情景的联合检验与秩", "各情境的聯合檢驗與秩", "Joint test and rank by scenario", "Test conjoint et rang par scénario", "Contraste conjunto y rango por escenario", "Egoera bakoitzeko proba bateratua eta heina", "Prova conjunta i rang per escenari"],
 log10_p_holm_including_joint:["含联合检验的 Holm log₁₀(P)", "含聯合檢驗的 Holm log₁₀(P)", "Holm log₁₀(P), including joint test", "log₁₀(P) Holm avec test conjoint", "log₁₀(P) Holm con prueba conjunta", "Holm log₁₀(P), proba bateratua barne", "log₁₀(P) Holm amb prova conjunta"],
 hypothesis_kind:["检验对象", "檢驗對象", "Hypothesis", "Hypothèse", "Hipótesis", "Hipotesia", "Hipòtesi"],
 fixed_direction:["单个预设方向", "單一預設方向", "One fixed direction", "Une direction fixée", "Una dirección fijada", "Norabide finko bat", "Una direcció fixada"],
 joint_subspace:["预设方向整体", "預設方向整體", "Joint template span", "Espace engendré", "Espacio conjunto", "Norabideen espazioa", "Espai conjunt"],
 templates_plus_joint:["含联合检验的假设数", "含聯合檢驗的假設數", "Hypotheses including joint test", "Hypothèses avec test conjoint", "Hipótesis con el contraste conjunto", "Hipotesiak proba bateratuarekin", "Hipòtesis amb la prova conjunta"],
 template_rank:["模板秩", "模板秩", "Template rank", "Rang des directions", "Rango de plantillas", "Txantiloien heina", "Rang de plantilles"],
 template_count:["模板数", "模板數", "Template count", "Nombre de directions", "Número de plantillas", "Txantiloi kopurua", "Nombre de plantilles"],
 effective_df:["有效自由度", "有效自由度", "Identified degrees of freedom", "Degrés de liberté identifiés", "Grados de libertad identificados", "Identifikatutako askatasun-graduak", "Graus de llibertat identificats"],
 statistic:["检验统计量", "檢驗統計量", "Test statistic", "Statistique de test", "Estadístico de contraste", "Probako estatistikoa", "Estadístic de contrast"],
 log10_p:["log₁₀(P)", "log₁₀(P)", "log₁₀(P)", "log₁₀(P)", "log₁₀(P)", "log₁₀(P)", "log₁₀(P)"],
 template_ids:["模板名称", "模板名稱", "Template names", "Noms des directions", "Nombres de las plantillas", "Txantiloien izenak", "Noms de les plantilles"],
 weight_normalizers:["各模板权重尺度", "各模板權重尺度", "Weight scales", "Échelles des poids", "Escalas de pesos", "Pisuen eskalak", "Escales dels pesos"],
 scaled_projection_scores:["缩放后的投影分数", "縮放後的投影分數", "Scaled projections", "Projections normalisées", "Proyecciones escaladas", "Proiekzio eskalatuak", "Projeccions escalades"],
 covariance_divisor:["协方差缩放因子", "共變異數縮放因子", "Covariance scale factor", "Facteur d’échelle de covariance", "Factor de escala de covarianza", "Kobariantzaren eskala-faktorea", "Factor d’escala de covariància"],
 normalized_covariance:["缩放后协方差矩阵", "縮放後共變異數矩陣", "Scaled covariance matrix", "Matrice de covariance réduite", "Matriz de covarianza escalada", "Kobariantza-matrize eskalatua", "Matriu de covariància escalada"],
 projected_support_residual:["支持空间外残差", "支持空間外殘差", "Residual outside support", "Résidu hors support", "Residuo fuera del soporte", "Euskarritik kanpoko hondarra", "Residu fora del suport"],
 score_support_tolerance:["支持空间容差", "支持空間容差", "Support tolerance", "Tolérance du support", "Tolerancia de soporte", "Euskarriaren tolerantzia", "Tolerància del suport"],
 omnibus_not_assessable:["联合检验不可判定", "聯合檢驗不可判定", "Joint test unresolved", "Test conjoint indéterminé", "Prueba conjunta indeterminada", "Ebatzi gabeko proba bateratua", "Prova conjunta indeterminada"],
 unresolved_template_rank:["模板秩不可判定", "模板秩不可判定", "Template rank unresolved", "Rang des directions indéterminé", "Rango de plantillas indeterminado", "Txantiloien heina ezin ebatzi", "Rang de plantilles indeterminat"],
 unresolved_projected_rank:["投影秩不可判定", "投影秩不可判定", "Projected rank unresolved", "Rang projeté indéterminé", "Rango proyectado indeterminado", "Proiekzioaren heina ezin ebatzi", "Rang projectat indeterminat"],
 outside_projected_null_support:["超出零模型投影支持", "超出虛無模型投影支持", "Outside projected null support", "Hors support de la projection nulle", "Fuera del soporte de la proyección nula", "Proiekzio nuluaren euskarritik kanpo", "Fora del suport de la projecció nul·la"],
 no_projected_information:["投影没有可辨信息", "投影沒有可辨資訊", "No identifiable projected information", "Projection sans information identifiable", "Proyección sin información identificable", "Proiekzioan ez dago informazio identifikagarririk", "Projecció sense informació identificable"],
 increment_df:["新增自由度", "新增自由度", "Additional degrees of freedom", "Degrés de liberté ajoutés", "Grados de libertad añadidos", "Askatasun-gradu gehigarriak", "Graus de llibertat afegits"],
 signed_conditional_z:["有符号条件 Z", "帶正負號條件 Z", "Signed conditional Z", "Z conditionnel signé", "Z condicional con signo", "Baldintzapeko Z zeinuduna", "Z condicional amb signe"],
 unique_chi2:["独有 χ² 增量", "獨有 χ² 增量", "Unique χ² increment", "Incrément propre de χ²", "Incremento propio de χ²", "χ² gehikuntza berezia", "Increment propi de χ²"],
 fraction_of_joint_statistic:["独有增量与联合统计量之比", "獨有增量與聯合統計量之比", "Unique increment / joint statistic", "Incrément propre / statistique conjointe", "Incremento propio / estadístico conjunto", "Gehikuntza berezia / estatistiko bateratua", "Increment propi / estadístic conjunt"],
 identified:["可识别", "可識別", "Identified", "Identifiée", "Identificada", "Identifikatua", "Identificada"],
 shared_span:["该方向已由其余方向涵盖", "此方向已由其餘方向涵蓋", "Already spanned by other directions", "Déjà engendrée par les autres directions", "Ya contenido en las otras direcciones", "Gainerako norabideek barne hartua", "Ja continguda en les altres direccions"],
 conditional_rank_unresolved:["条件秩不可判定", "條件秩不可判定", "Conditional rank unresolved", "Rang conditionnel indéterminé", "Rango condicional indeterminado", "Baldintzapeko heina ezin ebatzi", "Rang condicional indeterminat"],
 conditional_direction_unresolved:["独有方向不可判定", "獨有方向不可判定", "Unique direction unresolved", "Direction propre indéterminée", "Dirección propia indeterminada", "Norabide berezia ezin ebatzi", "Direcció pròpia indeterminada"],
 conditional_geometry_unresolved:["条件投影不可判定", "條件投影不可判定", "Conditional projection unresolved", "Projection conditionnelle indéterminée", "Proyección condicional indeterminada", "Baldintzapeko proiekzioa ezin ebatzi", "Projecció condicional indeterminada"],
 conditional_statistic_outside_range:["条件统计量超出精度", "條件統計量超出精度", "Conditional statistic out of range", "Statistique conditionnelle hors limites", "Estadístico condicional fuera de rango", "Baldintzapeko estatistikoa tartetik kanpo", "Estadístic condicional fora de rang"],
 conditional_z_resolution_estimate:["条件 Z 的数值分辨限","條件 Z 的數值解析限","Numerical resolution of conditional Z","Résolution numérique du Z conditionnel","Resolución numérica del Z condicional","Baldintzapeko Z-ren zenbakizko bereizmena","Resolució numèrica de la Z condicional"],
 increment_below_numeric_resolution:["增量低于数值分辨限","增量低於數值解析限","Increment below numerical resolution","Incrément inférieur à la résolution numérique","Incremento bajo resolución numérica","Gehikuntza zenbakizko bereizmenetik behera","Increment per sota de la resolució numèrica"],
 conditional_input_support_unresolved:["无法判别条件输入的支持空间","無法判別條件輸入的支持空間","Conditional input support unresolved","Support conditionnel indéterminé","Soporte condicional indeterminado","Baldintzapeko euskarria ezin ebatzi","Suport condicional indeterminat"],
 log10_unique_chi2:["独有 χ² 增量的 log₁₀", "獨有 χ² 增量的 log₁₀", "log₁₀ of unique χ² increment", "log₁₀ de l’incrément propre de χ²", "log₁₀ del incremento propio de χ²", "χ² gehikuntza bereziaren log₁₀", "log₁₀ de l’increment propi de χ²"],
 log10_fraction_of_joint_statistic:["独有增量占比的 log₁₀", "獨有增量占比的 log₁₀", "log₁₀ of unique / joint statistic", "log₁₀ de la part propre", "log₁₀ de la fracción propia", "Zati bereziaren log₁₀", "log₁₀ de la fracció pròpia"],
 log10_statistic:["联合统计量的 log₁₀", "聯合統計量的 log₁₀", "log₁₀ of joint statistic", "log₁₀ de la statistique conjointe", "log₁₀ del estadístico conjunto", "Estatistiko bateratuaren log₁₀", "log₁₀ de l’estadístic conjunt"],
 identified_log_scale:["可识别，以对数记录", "可識別，以對數記錄", "Identified on the log scale", "Identifié sur l’échelle logarithmique", "Identificado en escala logarítmica", "Eskala logaritmikoan identifikatua", "Identificat en escala logarítmica"],
 statistic_below_numeric_range:["统计量小于可表示范围", "統計量小於可表示範圍", "Statistic below representable range", "Statistique sous la limite numérique", "Estadístico bajo el límite numérico", "Estatistikoa zenbakizko tartetik behera", "Estadístic sota el límit numèric"],
 statistic_outside_numeric_range:["统计量超出数值范围", "統計量超出數值範圍", "Statistic outside representable range", "Statistique hors limites numériques", "Estadístico fuera del rango numérico", "Estatistikoa zenbakizko tartetik kanpo", "Estadístic fora del rang numèric"],
 tail_outside_numeric_range:["尾概率超出数值范围", "尾機率超出數值範圍", "Tail probability outside representable range", "Probabilité de queue hors limites", "Probabilidad de cola fuera de rango", "Isats-probabilitatea tartetik kanpo", "Probabilitat de cua fora de rang"],
 indefinite_input_ld:["输入 LD 非半正定", "輸入 LD 非半正定", "Input LD is not positive semidefinite", "LD d’entrée non semi-définie positive", "LD de entrada no semidefinida positiva", "Sarrerako LD ez da erdidefinitu positiboa", "LD d’entrada no semidefinida positiva"],
 unresolved_input_ld_support:["无法确定输入 LD 的支持空间", "無法確定輸入 LD 的支持空間", "Input LD support unresolved", "Support du LD d’entrée indéterminé", "Soporte de la LD de entrada indeterminado", "Sarrerako LDaren euskarria ezin ebatzi", "Suport de la LD d’entrada indeterminat"],
 subspacePrecision:["完全连锁时按原始 LD 核对秩。显示 0 表示结果为零；“—”表示没有可报告的数值。可识别的极小增量可能仅以 log₁₀ 表示；低于分辨限时不判正负。", "完全連鎖時按原始 LD 核對秩。0 表示結果為零；「—」表示沒有可報告的數值。可識別的極小增量可能只以 log₁₀ 表示；低於解析限時不判正負。", "With perfect LD, rank is checked against the input matrix. Zero is a numerical result; a dash means no value is reported. Tiny identifiable increments may appear only on the log₁₀ scale. Below resolution, the sign is withheld.", "En LD parfait, le rang est vérifié sur la matrice d’entrée. Un tiret indique une valeur non rapportée ; zéro est un résultat. Les très petits incréments identifiables peuvent apparaître uniquement en log₁₀. Le signe est omis sous la résolution.", "Con LD perfecto el rango se comprueba en la matriz original. El guion indica un valor no informado; cero es un resultado. Los incrementos identificables muy pequeños pueden aparecer solo en log₁₀. Bajo el límite de resolución no se asigna signo.", "LD osoan heina sarrerako matrizearekin egiaztatzen da. Marrak baliorik ez dela eman adierazten du; zero emaitza da. Gehikuntza txiki identifikagarriak log₁₀ eskalan soilik ager daitezke. Bereizmenetik behera ez da zeinurik ematen.", "Amb LD perfecte el rang es comprova amb la matriu original. Un guió indica un valor no informat; zero és un resultat. Els increments identificables molt petits poden aparèixer només en log₁₀. Sota el límit de resolució no s’assigna signe."],
 template_conditional_stability:["独有分量对面板与噪声的敏感性", "獨有分量對面板與雜訊的敏感性", "Unique component across reference and noise models", "Composante propre selon le panel et le bruit", "Componente propia según panel y ruido", "Osagai berezia panel eta zarata mailen arabera", "Component propi segons panell i soroll"],
 always_redundant:["始终冗余", "始終冗餘", "Always redundant", "Toujours redondante", "Siempre redundante", "Beti erredundantea", "Sempre redundant"],
 consistently_positive:["各情景均为正", "各情境均為正", "Positive in every scenario", "Positive dans tous les scénarios", "Positiva en todos los escenarios", "Positiboa egoera guztietan", "Positiva en tots els escenaris"],
 consistently_negative:["各情景均为负", "各情境均為負", "Negative in every scenario", "Négative dans tous les scénarios", "Negativa en todos los escenarios", "Negatiboa egoera guztietan", "Negativa en tots els escenaris"],
 direction_reversal:["方向翻转", "方向翻轉", "Direction reverses", "Inversion du signe", "Cambio de signo", "Zeinu-aldaketa", "Canvi de signe"],
 model_dependent_identifiability:["可识别性随情景而变", "可識別性隨情境而變", "Identifiability varies by scenario", "Identifiabilité variable selon le scénario", "Identificabilidad distinta según el escenario", "Identifikagarritasuna egoeraren araberakoa", "Identificabilitat segons l’escenari"],
 below_numeric_resolution:["低于数值分辨限", "低於數值解析限", "Below numerical resolution", "Sous la résolution numérique", "Bajo resolución numérica", "Zenbakizko bereizmenetik behera", "Sota la resolució numèrica"],
 observed_zero:["观测分量为零", "觀測分量為零", "Observed component is zero", "Composante observée nulle", "Componente observada nula", "Behatutako osagaia zero", "Component observat nul"],
 direction_includes_zero:["有零分量情景", "含零分量情境", "Direction includes zero", "Direction incluant zéro", "La dirección incluye cero", "Norabideak zero barne", "La direcció inclou zero"],
 not_assessable:["不可判定", "不可判定", "Not assessable", "Non évaluable", "No evaluable", "Ezin da ebaluatu", "No avaluable"],
 no_unique_direction:["没有独有方向", "沒有獨有方向", "No unique direction", "Aucune direction propre", "Sin dirección propia", "Ez dago norabide berezirik", "Sense direcció pròpia"],
 all_zero:["全为零", "全部為零", "All zero", "Toutes nulles", "Todos cero", "Guztiak zero", "Tots zero"],
 includes_exact_zero:["含可确定的零", "含可確定的零", "Includes a determined zero", "Inclut un zéro déterminé", "Incluye un cero determinado", "Zero zehaztua barne", "Inclou un zero determinat"],
 positive:["全为正值", "全為正值", "All values positive", "Toutes les valeurs positives", "Todos los valores positivos", "Balio guztiak positiboak", "Tots els valors positius"],
 direction_among_identified:["可识别情景中的方向", "可識別情境中的方向", "Direction where identifiable", "Sens lorsque identifiable", "Dirección cuando es identificable", "Norabidea identifika daitekeenean", "Direcció quan és identificable"],
 log10_range_status:["对数范围状态", "對數範圍狀態", "Log range status", "État de la plage logarithmique", "Estado del rango logarítmico", "Tarte logaritmikoaren egoera", "Estat del rang logarítmic"],
 min_log10_unique_chi2:["最小 log₁₀ 独有增量", "最小 log₁₀ 獨有增量", "Minimum log₁₀ increment", "Incrément log₁₀ minimal", "Incremento log₁₀ mínimo", "Gutxieneko log₁₀ gehikuntza", "Increment log₁₀ mínim"],
 max_log10_unique_chi2:["最大 log₁₀ 独有增量", "最大 log₁₀ 獨有增量", "Maximum log₁₀ increment", "Incrément log₁₀ maximal", "Incremento log₁₀ máximo", "Gehieneko log₁₀ gehikuntza", "Increment log₁₀ màxim"],
 min_positive_log10_unique_chi2:["正增量的最小 log₁₀", "正增量的最小 log₁₀", "Minimum log₁₀ among positive increments", "Minimum log₁₀ des incréments positifs", "Mínimo log₁₀ entre incrementos positivos", "Gehikuntza positiboen gutxieneko log₁₀", "Mínim log₁₀ entre increments positius"],
 present_models:["已提供结果的情景", "已有結果的情境", "Scenarios with a result row", "Scénarios avec résultat", "Escenarios con resultado", "Emaitza duten egoerak", "Escenaris amb resultat"],
 missing_models:["无结果行情景", "無結果列的情境", "Scenarios with no result row", "Scénarios sans résultat", "Escenarios sin resultado", "Emaitzarik gabeko egoerak", "Escenaris sense resultat"],
 shared_span_models:["方向冗余的情景", "方向冗餘的情境", "Scenarios with redundant direction", "Scénarios avec direction redondante", "Escenarios con dirección redundante", "Norabide erredundantea duten egoerak", "Escenaris amb direcció redundant"],
 zero_score_models:["观测分量为零的情景", "觀測分量為零的情境", "Scenarios with zero observed score", "Scénarios à score observé nul", "Escenarios con puntuación observada nula", "Behatutako puntuazioa zero duten egoerak", "Escenaris amb puntuació observada nul·la"],
 positive_signed_models:["正方向情景", "正方向情境", "Positive direction scenarios", "Scénarios de signe positif", "Escenarios con signo positivo", "Zeinu positiboko egoerak", "Escenaris de signe positiu"],
 negative_signed_models:["负方向情景", "負方向情境", "Negative direction scenarios", "Scénarios de signe négatif", "Escenarios con signo negativo", "Zeinu negatiboko egoerak", "Escenaris de signe negatiu"],
 below_resolution_models:["低于分辨限的情景", "低於解析限的情境", "Scenarios below resolution", "Scénarios sous la résolution", "Escenarios bajo resolución", "Bereizmenetik beherako egoerak", "Escenaris sota la resolució"],
 unresolved_models:["不可判定的情景", "不可判定的情境", "Unresolved scenarios", "Scénarios indéterminés", "Escenarios indeterminados", "Ebatzi gabeko egoerak", "Escenaris indeterminats"],
 positive_square_underflow_models:["正增量仅能以对数记录的情景", "正增量僅能以對數記錄的情境", "Scenarios with a positive square below range", "Scénarios à carré positif sous la limite", "Escenarios con cuadrado positivo bajo el límite", "Karratu positiboa tartetik behera duten egoerak", "Escenaris amb quadrat positiu sota el límit"],
 templateMode:["检验预设区域方向", "檢驗預設區域方向", "Test a fixed regional direction", "Tester une direction régionale fixée", "Contrastar una dirección regional fijada", "Probatu aurrez finkatutako eskualdeko norabidea", "Contrasta una direcció regional fixada"],
 templateRead:["用外部预设权重合并同一 GWAS 的位点分数；取各面板与噪声条件下最大的双侧 P，再对全部模板做 Holm 校正。此结果检验区域方向，不能定位变异。", "用外部預設權重合併同一 GWAS 的基因座分數；取各面板及雜訊條件下最大的雙側 P，再對全部模板做 Holm 校正。此結果檢驗區域方向，不能定位變異。", "Combine the same GWAS scores using externally fixed weights. Take the largest two-sided P across panels and noise levels, then adjust the full template family with Holm. This tests a regional direction; it does not locate a variant.", "Les poids fixés à l’extérieur combinent les scores du même GWAS. Le plus grand P bilatéral des scénarios est corrigé par Holm sur toutes les directions prévues. Ce test régional ne localise pas de variant.", "Se combinan las puntuaciones del mismo GWAS con pesos externos prefijados. El P bilateral máximo de todos los escenarios se corrige con Holm para todas las plantillas. Se contrasta una dirección regional; no se localiza una variante.", "Kanpoan finkatutako pisuek GWAS bereko puntuazioak uztartzen dituzte. Egoeretako alde biko P handiena hartu eta Holm zuzenketa aplikatzen zaie aurrez finkatutako txantiloi guztiei. Ez du aldaera bat kokatzen.", "Els pesos externs prefixats combinen puntuacions del mateix GWAS. Es pren la P bilateral més gran dels escenaris i s’aplica Holm a totes les plantilles. El contrast regional no localitza una variant."],
 template_family_scores:["预设方向与家族校正", "預設方向與家族校正", "Fixed directions and family adjustment", "Directions fixées et correction familiale", "Direcciones fijadas y ajuste familiar", "Norabide finkoak eta familia-zuzenketa", "Direccions fixades i ajust familiar"],
 template_scenario_scores:["各情景的加权分数", "各情境的加權分數", "Weighted scores by scenario", "Scores pondérés par scénario", "Puntuaciones ponderadas por escenario", "Egoera bakoitzeko puntuazio haztatuak", "Puntuacions ponderades per escenari"],
 template_id:["模板", "模板", "Template", "Modèle de poids", "Plantilla", "Txantiloia", "Plantilla"],
 log10_p_worst:["最不利 log₁₀(P)", "最不利 log₁₀(P)", "Worst-case log₁₀(P)", "log₁₀(P) maximal", "log₁₀(P) máximo", "Gehieneko log₁₀(P)", "log₁₀(P) màxim"],
 weight_normalizer:["原权重最大绝对值", "原權重最大絕對值", "Largest absolute input weight", "Poids absolu maximal", "Peso absoluto máximo", "Pisu absolutu handiena", "Pes absolut màxim"],
 scaled_score:["缩放后的加权分数", "縮放後的加權分數", "Rescaled weighted score", "Score pondéré remis à l’échelle", "Puntuación ponderada reescalada", "Eskala berriko puntuazio haztatua", "Puntuació ponderada reescalada"],
 scaled_null_sd:["缩放后的零模型标准差", "縮放後的虛無模型標準差", "Rescaled null SD", "Écart-type nul remis à l’échelle", "DE nula reescalada", "Eredu nuluaren desbideratze eskalatua", "DE nul·la reescalada"],
 standardized_score:["标准化区域分数", "標準化區域分數", "Standardized regional score", "Score régional standardisé", "Puntuación regional estandarizada", "Eskualdeko puntuazio estandarizatua", "Puntuació regional estandarditzada"],
 null_variance_unresolved:["零模型方差不足以区分", "虛無模型變異數不足以區分", "Unresolved null variance", "Variance nulle non résolue", "Varianza nula no resoluble", "Eredu nuluaren bariantza ezin ebatzi", "Variància nul·la no resoluble"],
 template_not_assessable:["至少一种情景不可判定", "至少一種情境不可判定", "At least one scenario is unresolved", "Au moins un scénario indéterminé", "Al menos un escenario indeterminado", "Gutxienez egoera bat ebatzi gabe", "Almenys un escenari indeterminat"],
 planned_templates:["预设模板", "預設模板", "Planned templates", "Modèles de poids prévus", "Plantillas previstas", "Aurreikusitako txantiloiak", "Plantilles previstes"],
 evaluated_templates:["可完整检验的模板", "可完整檢驗的模板", "Fully tested templates", "Modèles entièrement testés", "Plantillas evaluables", "Osorik ebaluatutako txantiloiak", "Plantilles avaluables"],
 panelMode:["比较多个参考 LD 面板","比較多個參考 LD 面板","Compare reference LD panels","Comparer des panels de LD","Comparar paneles de LD","Alderatu LD erreferentzia-panelak","Compara panells de LD"],
 panelRead:["同一份关联分数和先验按每组面板与噪声条件分别计算。只有每种模型都能得到可信集，才核对并集的最低后验质量。交集另报；模型个数不是独立重复次数。","同一份關聯分數與先驗在各面板及雜訊條件下分別計算。每個模型均能取得可信集，才核對聯集的最低後驗質量。交集另報；模型數不是獨立重複次數。","The same scores and prior are fitted separately under each panel and noise level. The union is checked in every model only if each model yields a credible set. The intersection is descriptive; model counts are not independent replications.","Les mêmes scores et le même a priori sont ajustés séparément pour chaque panel et niveau de bruit. L’union n’est vérifiée que si tous les modèles donnent un ensemble crédible. L’intersection est descriptive ; les modèles ne sont pas des répétitions indépendantes.","Se usan los mismos puntajes y la misma distribución a priori en cada panel y nivel de ruido. La unión se verifica solo si cada modelo obtiene un conjunto creíble. La intersección es descriptiva; los modelos no son réplicas independientes.","Puntuazioak eta a priori banaketa berberak dira panel eta zarata-maila guztietan. Eredu bakotxak sinesgarritasun-multzo bat badauka, bildura guztietan egiaztatzen da. Ebakidura deskriptiboa da; ereduak ez dira errepikapen independenteak.","Es fan servir les mateixes puntuacions i la mateixa distribució a priori per a cada panell i nivell de soroll. La unió es comprova només si cada model obté un conjunt creïble. La intersecció és descriptiva; els models no són rèpliques independents."],
 jointMode:["已知树上的相关性状","已知樹上的相關性狀","Correlated traits on a known tree","Caractères corrélés sur un arbre connu","Rasgos correlacionados en un árbol conocido","Ezaugarri korrelatuak zuhaitz ezagunean","Caràcters correlacionats en un arbre conegut"],
 jointRead:["使用给定的亲缘树和性状间协方差联合估计。请记录协方差的来源；共同变化不等于一个性状导致另一个。","使用指定的親緣樹與性狀間共變異數聯合估計。請記錄共變異數的來源；共同變化不等於因果。","Use the fixed tree and supplied cross-trait covariances for a joint estimate. Document the source of those covariances. Shared variation does not imply a causal link between traits.","Utilisez l’arbre fixé et les covariances entre caractères pour une estimation conjointe. Indiquez leur source. Une variation commune ne prouve pas la causalité.","Use el árbol fijado y las covarianzas entre caracteres para la estimación conjunta. Documente su origen. La variación compartida no implica causalidad.","Erabili aurrez finkatutako zuhaitza eta ezaugarrien arteko kobariantzak batera estimatzeko. Adierazi kobariantzen iturria. Baterako aldakuntzak ez dau kausalitatea frogatzen.","Feu servir l’arbre fixat i les covariàncies entre caràcters en l’estimació conjunta. Indiqueu-ne la font. La variació compartida no implica causalitat."],
 reference_panel_models:["各面板与噪声条件的结果","各面板與雜訊條件的結果","Results by panel and noise level","Résultats par panel et bruit","Resultados por panel y ruido","Emaitzak panel eta zarata mailaren arabera","Resultats per panell i soroll"],
 panel_membership:["可信集成员对比","可信集成員比較","Membership across sets","Appartenance aux ensembles","Pertenencia a los conjuntos","Multzoen arteko kideak","Pertinença als conjunts"],
 panel_variant_posteriors:["各模型的位点后验","各模型的基因座後驗","Variant posteriors by model","Probabilités a posteriori par modèle","Probabilidades posteriores por modelo","Aldaeren a posteriori probabilitateak ereduka","Probabilitats posteriors per model"],
 panel_id:["参考面板","參考面板","Reference panel","Panel de référence","Panel de referencia","Erreferentzia-panela","Panell de referència"],
 ld_source:["LD 来源","LD 來源","LD source","Source du LD","Fuente de LD","LDaren iturria","Font de LD"],
 population:["群体","族群","Population","Population","Población","Populazioa","Població"],
 sample_size:["面板样本数","面板樣本數","Panel sample size","Effectif du panel","Tamaño del panel","Panelaren lagin-tamaina","Mida del panell"],
 ld_rank:["LD 矩阵秩","LD 矩陣秩","LD rank","Rang du LD","Rango de LD","LD matrizearen heina","Rang de LD"],
 flipped_variants:["已对齐方向的位点","已對齊方向的基因座","Allele flips","Allèles réorientés","Alelos reorientados","Orientazioa aldatutako aleloak","Al·lels reorientats"],
 posterior_null:["无区域信号的后验概率","無區域訊號的後驗機率","Posterior null probability","Probabilité a posteriori du nul","Probabilidad posterior del nulo","Eredu nuluaren a posteriori probabilitatea","Probabilitat posterior del nul"],
 log_posterior_null:["无信号后验对数","無訊號後驗對數","Log posterior null probability","Log-probabilité du nul","Logaritmo posterior del nulo","Probabilitate nuluaren logaritmoa","Logaritme posterior del nul"],
 leading_variant_ids:["首位候选（含并列）","首位候選（含並列）","Leading variants, including ties","Variants en tête, ex æquo inclus","Variantes líderes, incluidos empates","Lehen aldaerak, berdinketak barne","Variants capdavanteres, inclosos empats"],
 credible_members:["本模型可信集","本模型可信集","This model’s credible set","Ensemble crédible de ce modèle","Conjunto creíble del modelo","Eredu honen sinesgarritasun-multzoa","Conjunt creïble del model"],
 credible_mass:["本模型可信集质量","本模型可信集質量","Mass of this model’s set","Masse de l’ensemble du modèle","Masa del conjunto del modelo","Ereduaren multzoaren masa","Massa del conjunt del model"],
 union_mass:["本模型下并集的后验质量","本模型下聯集的後驗質量","Union mass under this model","Masse de l’union dans ce modèle","Masa de la unión en este modelo","Bilduraren masa eredu honetan","Massa de la unió en aquest model"],
 intersection_mass:["本模型下交集的后验质量","本模型下交集的後驗質量","Intersection mass under this model","Masse de l’intersection dans ce modèle","Masa de la intersección en este modelo","Ebakiduraren masa eredu honetan","Massa de la intersecció en aquest model"],
 membership_count:["进入可信集的模型数","進入可信集的模型數","Models whose set includes variant","Modèles incluant le variant","Modelos que incluyen la variante","Aldaera hartzen duten ereduak","Models que inclouen la variant"],
 models_with_sets:["达到目标的模型数","達到目標的模型數","Models reaching target","Modèles atteignant la cible","Modelos que alcanzan el objetivo","Helburua lortzen duten ereduak","Models que arriben a l’objectiu"],
 requested_models:["预设模型数","預設模型數","Planned models","Modèles prévus","Modelos previstos","Aurrez finkatutako ereduak","Models previstos"],
 evaluated_models:["可评估模型数","可評估模型數","Evaluable models","Modèles évaluables","Modelos evaluables","Ebaluatu daitezkeen ereduak","Models avaluables"],
 minimum_pip:["最低纳入概率","最低納入機率","Minimum PIP","PIP minimale","PIP mínima","Gutxieneko PIPa","PIP mínima"],
 maximum_pip:["最高纳入概率","最高納入機率","Maximum PIP","PIP maximale","PIP máxima","Gehieneko PIPa","PIP màxima"],
 union_member:["并集成员","聯集成員","In union","Dans l’union","En la unión","Bilduran","A la unió"],
 intersection_member:["交集成员","交集成員","In intersection","Dans l’intersection","En la intersección","Ebakiduran","A la intersecció"],
 minimum_union_mass:["并集的最低后验质量","聯集的最低後驗質量","Minimum union mass","Masse minimale de l’union","Masa mínima de la unión","Bilduraren gutxieneko masa","Massa mínima de la unió"],
 pip:["位点纳入概率","基因座納入機率","Variant PIP","PIP du variant","PIP de la variante","Aldaeraren PIPa","PIP de la variant"],
 log_pip:["纳入概率的对数","納入機率的對數","Log PIP","Log-PIP","Log-PIP","PIP logaritmikoa","Log-PIP"],
 log_bf:["对数贝叶斯因子","對數貝葉斯因子","Log Bayes factor","Log-facteur de Bayes","Logaritmo del factor de Bayes","Bayes faktorearen logaritmoa","Logaritme del factor de Bayes"],
 member:["属于本模型的可信集","屬於本模型的可信集","In this model’s set","Dans l’ensemble du modèle","En el conjunto del modelo","Ereduaren multzoan","En el conjunt del model"],
 effect_allele:["效应等位基因","效應等位基因","Effect allele","Allèle d’effet","Alelo de efecto","Efektu-aleloa","Al·lel d’efecte"],
 attained:["达到目标","達到目標","Target attained","Cible atteinte","Objetivo alcanzado","Helburua lortuta","Objectiu assolit"],
 insufficient_unconditional_mass:["总信号后验不足","總訊號後驗不足","Insufficient posterior signal mass","Masse a posteriori du signal insuffisante","Masa posterior de señal insuficiente","Seinalearen a posteriori masa ez da nahikoa","Massa posterior del senyal insuficient"],
 incompatible_numerical_ld_support:["分数与此 LD 的支持空间不相容","分數與此 LD 的支撐空間不相容","Scores outside LD support","Scores hors du support du LD","Puntuaciones fuera del soporte de LD","Puntuazioak LDaren euskarritik kanpo","Puntuacions fora del suport de LD"],
 fixed_tree_confirmed:['系统树及枝长已预先确定','系統樹與枝長已預先確定','Tree and branch lengths fixed beforehand','Arbre et longueurs fixés au préalable','Árbol y longitudes prefijados','Zuhaitza eta adarren luzerak aurrez finkatuta','Arbre i longituds fixats abans'],
 independent_errors_confirmed:['测量误差相互独立','測量誤差彼此獨立','Independent measurement errors','Erreurs de mesure indépendantes','Errores de medición independientes','Neurketa-errore independenteak','Errors de mesura independents'],
 trait_model:['多性状处理','多性狀處理','Trait model','Modèle des caractères','Modelo de caracteres','Ezaugarrien eredua','Model dels caràcters'],
 traitsSeparately:['每个性状单独拟合','每個性狀分別擬合','Fit each trait separately','Ajuster chaque caractère séparément','Ajustar cada carácter por separado','Egokitu ezaugarri bakotxa bere aldetik','Ajusta cada caràcter per separat'],
 tree_trait_coverage:["各性状的观测覆盖","各性狀的觀測覆蓋","Trait coverage","Couverture par caractère","Cobertura por carácter","Ezaugarrien estaldura","Cobertura per caràcter"],
 tree_states:["节点状态估计","節點狀態估計","Node estimates","Estimations aux nœuds","Estimaciones por nodo","Nodoetako estimazioak","Estimacions als nodes"],
 tree_branches:["分支变化","分支變化","Branch changes","Variations par branche","Cambios por rama","Adarretako aldaketak","Canvis per branca"],
 tree_tip_loo:["逐末端留出诊断","逐末端留出診斷","Leave-one-tip-out diagnostics","Diagnostic par retrait d’une feuille","Diagnóstico al omitir una punta","Mutur bana kanpoan utzita","Diagnòstic en ometre una punta"],
 treeRead:["每行将一个末端的测量留出，再比较加回它前后的根节点估计。变化取决于给定的树、枝长和方差模型，不能当成适应性证据或可相加的祖先贡献。","每列留出一個末端的測量，再比較加回它前後的根節點估計。變化取決於指定的樹、枝長與變異數模型，不能當作適應性證據或可相加的祖先貢獻。","Each row leaves out one tip measurement, then compares root estimates before and after restoring it. The change depends on the tree, branch lengths and variance model. It is neither a share of ancestry nor a test for adaptation.","Chaque ligne retire la mesure d’une feuille et compare l’estimation de la racine avant et après sa réintroduction. L’écart dépend de l’arbre, des longueurs et des variances ; il ne mesure ni une part d’ascendance ni une adaptation.","Cada fila omite la medición en una punta y compara la estimación de la raíz antes y después de reincorporarla. El cambio depende del árbol, las longitudes y las varianzas; no mide una fracción de ascendencia ni demuestra adaptación.","Errenkada bakotxean mutur bateko neurketa kendu, eta sustraiaren estimazioa neurketa berriro sartu aurretik eta ondoren alderatzen da. Aldaketa zuhaitzaren, adarren luzeren eta bariantzen araberakoa da; ez dau arbasoen ekarpena edo egokitzapena frogatzen.","Cada fila omet la mesura d’una punta i compara l’estimació de l’arrel abans i després de reincorporar-la. El canvi depèn de l’arbre, de les longituds i de les variàncies; no és una fracció d’ascendència ni una prova d’adaptació."],
 trait:["性状","性狀","Trait","Caractère","Rasgo","Ezaugarria","Caràcter"],
 tip:["末端","末端","Tip","Feuille","Punta","Muturra","Punta"],
 node:["节点","節點","Node","Nœud","Nodo","Nodoa","Node"],
 parent:["亲本节点","親本節點","Parent node","Nœud parent","Nodo parental","Guraso-nodoa","Node pare"],
 child:["子节点","子節點","Child node","Nœud enfant","Nodo hijo","Seme-nodoa","Node fill"],
 length:["枝长","枝長","Branch length","Longueur de branche","Longitud de rama","Adarraren luzera","Longitud de branca"],
 observed_tips:["已测末端数","已測末端數","Observed tips","Feuilles observées","Puntas observadas","Behatutako muturrak","Puntes observades"],
 posterior_mean:["后验均值","後驗平均值","Posterior mean","Moyenne a posteriori","Media posterior","A posteriori batezbestekoa","Mitjana posterior"],
 posterior_variance:["后验方差","後驗變異數","Posterior variance","Variance a posteriori","Varianza posterior","Ondorengo bariantza","Variància posterior"],
 prior_increment_variance:["分支增量的先验方差","分支增量的先驗變異數","Prior increment variance","Variance a priori de l’accroissement","Varianza a priori del incremento","Gehikuntzaren a priori bariantza","Variància a priori de l’increment"],
 increment_mean:["增量均值","增量平均值","Mean increment","Accroissement moyen","Incremento medio","Batez besteko gehikuntza","Increment mitjà"],
 increment_variance:["增量方差","增量變異數","Increment variance","Variance de l’accroissement","Varianza del incremento","Gehikuntzaren bariantza","Variància de l’increment"],
 parent_child_covariance:["父子节点协方差","父子節點共變異數","Parent–child covariance","Covariance parent–enfant","Covarianza entre nodos","Nodoen arteko kobariantza","Covariància entre nodes"],
 loo_latent_mean:["留出后的状态均值","留出後的狀態平均值","State mean without tip","Moyenne sans la feuille","Media sin la punta","Muturra barik kalkulatutako batezbestekoa","Mitjana sense la punta"],
 loo_latent_variance:["留出后的状态方差","留出後的狀態變異數","State variance without tip","Variance sans la feuille","Varianza sin la punta","Muturra barik kalkulatutako bariantza","Variància sense la punta"],
 loo_measurement_variance:["留出测量的预测方差","留出測量的預測變異數","Held-out measurement variance","Variance prédite de la mesure retirée","Varianza predictiva de la medición omitida","Kendutako neurketaren iragarpen-bariantza","Variància predictiva de la mesura omesa"],
 residual:["残差","殘差","Residual","Résidu","Residuo","Hondarra","Residu"],
 standardized_residual:["标准化残差","標準化殘差","Standardized residual","Résidu standardisé","Residuo estandarizado","Hondar estandarizatua","Residu estandarditzat"],
 measurement_precision:["测量精度（方差倒数）","測量精度（變異數倒數）","Measurement precision (inverse variance)","Précision (inverse de la variance)","Precisión (inversa de la varianza)","Zehaztasuna (bariantzaren alderantzizkoa)","Precisió (inversa de la variància)"],
 measurement_exact:["测量方差为零","測量變異數為零","Zero measurement variance","Variance de mesure nulle","Varianza de medición nula","Neurketa-bariantza nulua","Variància de mesura nul·la"],
 root_mean_without_tip:["留出后的根均值","留出後的根平均值","Root mean without tip","Moyenne de la racine sans la feuille","Media de la raíz sin la punta","Sustraiaren batezbestekoa mutur barik","Mitjana de l’arrel sense la punta"],
 root_variance_without_tip:["留出后的根方差","留出後的根變異數","Root variance without tip","Variance de la racine sans la feuille","Varianza de la raíz sin la punta","Sustraiaren bariantza mutur barik","Variància de l’arrel sense la punta"],
 root_mean_shift_if_included:["加回后的根均值变化","加回後的根平均值變化","Root mean change on inclusion","Variation de la moyenne après inclusion","Cambio en la media al reincorporar","Sustraiaren batezbesteko aldaketa muturra sartzean","Canvi de la mitjana en reincorporar"],
 root_variance_reduction_if_included:["加回后的根方差减少量","加回後的根變異數減少量","Root variance reduction on inclusion","Baisse de variance après inclusion","Reducción de varianza al reincorporar","Sustraiaren bariantza-murrizketa muturra sartzean","Reducció de variància en reincorporar"],
 root_precision_gain_if_included:["加回后的根精度增量","加回後的根精度增量","Root precision gain on inclusion","Gain de précision après inclusion","Ganancia de precisión al reincorporar","Sustraiaren zehaztasun-irabazia muturra sartzean","Guany de precisió en reincorporar"],
 root_precision_status:["根精度状态","根精度狀態","Root precision status","État de la précision à la racine","Estado de la precisión de la raíz","Sustraiaren zehaztasun-egoera","Estat de la precisió de l’arrel"],
 unbounded_gain:["精度增量无界","精度增量無界","Unbounded gain","Gain non borné","Ganancia no acotada","Mugarik gabeko irabazia","Guany no acotat"],
 already_exact:["原估计已无方差","原估計已無變異數","Already exact","Déjà exact","Ya exacto","Lehendik zehatza","Ja exacte"],
 prior_only:["仅有先验","僅有先驗","Prior only","A priori seul","Solo a priori","Aurretiko informazioa bakarrik","Només la a priori"],
 exactly_predicted:["预测无偏差且方差为零","預測無偏差且變異數為零","Exactly predicted","Prédiction exacte","Predicción exacta","Iragarpen zehatza","Predicció exacta"],
 repeat_source:["复测来源","複測來源","Repeat source","Source de la mesure répétée","Fuente de la repetición","Errepikapenaren iturria","Font de la repetició"],
 repeat_id:["复测编号","複測編號","Repeat ID","Identifiant de la répétition","ID de la repetición","Errepikapenaren IDa","ID de la repetició"],
 repeat_value:["复测值","複測值","Repeat reading","Mesure répétée","Lectura repetida","Errepikatutako irakurketa","Lectura repetida"],
 repeat_se:["复测标准误","複測標準誤","Repeat standard error","Erreur-type de la répétition","Error estándar de la repetición","Errepikapenaren errore estandarra","Error estàndard de la repetició"],
 precision_source:["误差依据","誤差依據","Source of precision","Source de la précision","Fuente de la precisión","Zehaztasunaren iturria","Font de la precisió"],
 band_direction:["与预测带的位置","與預測帶的位置","Side of prediction band","Position par rapport à la bande","Lado de la banda predictiva","Iragarpen-bandarekiko aldea","Costat de la banda de predicció"],
 repeat_lower:["复测均值区间下限","複測平均值區間下限","Repeat mean: lower limit","Moyenne répétée : limite inférieure","Media repetida: límite inferior","Errepikapeneko batezbestekoa: beheko muga","Mitjana repetida: límit inferior"],
 repeat_upper:["复测均值区间上限","複測平均值區間上限","Repeat mean: upper limit","Moyenne répétée : limite supérieure","Media repetida: límite superior","Errepikapeneko batezbestekoa: goiko muga","Mitjana repetida: límit superior"],
 original_screen:["初筛结果","初篩結果","Original screen","Résultat initial","Cribado inicial","Hasierako baheketa","Cribratge inicial"],
 family_slots:["预设测量格数","預設測量格數","Planned family size","Nombre de mesures prévues","Número de mediciones previstas","Aurrez ezarritako neurketa kopurua","Nombre de mesures previstes"],
 family_confidence_exact:["同时置信水平","同時信賴水準","Simultaneous confidence level","Niveau de confiance simultané","Nivel de confianza simultáneo","Aldibereko konfiantza-maila","Nivell de confiança simultani"],
 individual_alpha_exact:["每格错误概率预算","每格錯誤機率預算","Error budget per slot","Risque alloué par mesure","Error asignado por medición","Neurketa bakoitzari esleitutako errorea","Error assignat per mesura"],
 margin_exact:["预设容差","預設容差","Prespecified tolerance","Tolérance prédéfinie","Tolerancia predefinida","Aurrez ezarritako tolerantzia","Tolerància predefinida"],
 margin_source:["容差依据","容差依據","Tolerance basis","Justification de la tolérance","Justificación de la tolerancia","Tolerantziaren oinarria","Justificació de la tolerància"],
 selection:["复测抽样规则","複測抽樣規則","Repeat sampling rule","Sélection des répétitions","Selección para repetición","Errepikapenak hautatzeko araua","Selecció per repetir"],
 observed_modified:["原值已修改","原值已修改","Original reading changed","Mesure initiale modifiée","Lectura original modificada","Jatorrizko irakurketa aldatuta","Lectura original modificada"],
 contained:["区间全部在容差内","區間全在容差內","Interval inside tolerance","Intervalle dans la tolérance","Intervalo dentro de tolerancia","Tarte osoa tolerantziaren barruan","Interval dins la tolerància"],
 disjoint:["区间与容差不相交","區間與容差不相交","Interval outside tolerance","Intervalle disjoint de la tolérance","Intervalo sin solapamiento","Tarteak ez dau tolerantzia ukitzen","Interval sense solapament"],
 overlap:["区间部分重叠","區間部分重疊","Partial overlap","Chevauchement partiel","Solapamiento parcial","Tarteek zati bat baino ez dabe partekatzen","Solapament parcial"],
 above:["高于预测上界","高於預測上界","Above upper limit","Au-dessus de la limite supérieure","Sobre el límite superior","Goiko mugaren gainetik","Per sobre del límit superior"],
 below:["低于预测下界","低於預測下界","Below lower limit","Sous la limite inférieure","Por debajo del límite inferior","Beheko mugaren azpitik","Per sota del límit inferior"],
 all_targets:["所有预设目标","所有預設目標","All planned targets","Toutes les cibles prévues","Todos los objetivos previstos","Aurreikusitako xede guztiak","Tots els objectius previstos"],
 selected_before_repeats:["复测前选定","複測前選定","Selected before remeasurement","Sélection avant la nouvelle mesure","Selección previa a la repetición","Berriro neurtu aurretik hautatua","Selecció a priori a la repetició"],
 missing_original:["原始测量缺失","原始測量缺失","Original reading missing","Mesure initiale manquante","Falta la lectura inicial","Jatorrizko irakurketa falta da","Falta la lectura inicial"],
 missing_repeat:["复测值缺失","複測值缺失","Repeat reading missing","Nouvelle mesure manquante","Falta la lectura repetida","Errepikatutako irakurketa falta da","Falta la lectura repetida"],
 uncertainty_unavailable:["缺少精度或其依据","缺少精度或其依據","Precision or its source unavailable","Précision ou source manquante","Falta la precisión o su fuente","Zehaztasuna edo iturria falta da","Falta la precisió o la font"],
 different_material_or_condition:["材料或条件未经匹配","材料或條件未經配對","Material or conditions not matched","Matériel ou conditions non appariés","Material o condiciones sin emparejar","Materiala edo baldintzak ez dira parekatu","Material o condicions sense aparellar"],
 repeat_not_blind_independent_unbiased:["未核实独立盲测且无系统偏差","未核實獨立盲測且無系統偏差","Blinding, independence or bias control unconfirmed","Insu, indépendance ou absence de biais non confirmés","Cegamiento, independencia o control del sesgo sin confirmar","Itsutasuna, independentzia edo alborapenaren kontrola baieztatu barik","Cegament, independència o control del biaix sense confirmar"],
 known_gaussian_se_not_established:["正态误差或已知标准误未经确认","常態誤差或已知標準誤未確認","Normal errors or known precision unconfirmed","Normalité des erreurs ou précision connue non confirmées","Errores normales o precisión conocida sin confirmar","Errore normalak edo zehaztasun ezaguna baieztatu barik","Errors normals o precisió coneguda sense confirmar"],
 independent_repeat_assessment:['独立盲法复测','獨立盲法複測','Independent blinded repeat','Nouvelle mesure indépendante en aveugle','Repetición independiente a ciegas','Neurketa itsu independentea','Repetició independent a cegues'],
 repeatHelp:['在相同条件下对同一材料盲法复测。先看复测均值的区间是否落在原值的预设容差内，再看整个区间是否仍越过原来的预测边界。复现偏离不等于发现基因效应；不一致也不指明哪次测错。','在相同條件下對同一材料盲法複測。先看複測平均值的區間是否落在原值的預設容差內，再看整個區間是否仍越過原來的預測邊界。重現偏離不等於發現基因效應；不一致也不指明哪次測錯。','Re-measure the same material under the same conditions, blinded to the first reading. Check whether the full interval for the repeat mean lies within tolerance of the original and beyond the same prediction limit. Agreement does not establish a genetic cause; disagreement does not identify the erroneous reading.','Répétez la mesure en aveugle sur le même matériel dans les mêmes conditions. Vérifiez si tout l’intervalle de la moyenne répétée est dans la tolérance de la mesure initiale et au-delà de la même limite de prédiction. Un écart reproduit ne prouve pas une cause génétique ; un désaccord ne désigne pas la mesure erronée.','Repita la medición a ciegas en el mismo material y bajo las mismas condiciones. Compruebe si todo el intervalo de la media repetida cabe en la tolerancia de la lectura inicial y rebasa el mismo límite de predicción. Reproducir la desviación no prueba una causa genética; discrepar no indica qué lectura es errónea.','Neurtu material bera berriro, baldintza beretan eta hasierako irakurketa ezagutu barik. Egiaztatu batezbestekoaren tarte osoa hasierako balioaren tolerantziaren barruan eta iragarpen-muga beretik harago dagoen. Desbideratzea berresteak ez dau kausa genetikoa frogatzen; desadostasunak ez dau neurketa okerra identifikatzen.','Repetiu la mesura a cegues amb el mateix material i en les mateixes condicions. Comproveu si tot l’interval de la mitjana repetida queda dins la tolerància de la lectura inicial i supera el mateix límit de predicció. Reproduir la desviació no prova una causa genètica; el desacord no identifica la lectura errònia.'],
 repeatTargets:['预设复核测量格','預設複核測量格','Planned measurement slots','Mesures prévues','Mediciones previstas','Aurreikusitako neurketak','Mesures previstes'],
 raw_agreement:['与原记录的一致性','與原紀錄的一致性','Agreement with the original','Accord avec la mesure initiale','Concordancia con el registro original','Jatorrizko neurketarekiko adostasuna','Concordança amb el registre original'],
 corroborated_deviation:['独立复测支持偏离','獨立複測支持偏離','Deviation corroborated','Écart corroboré','Desviación corroborada','Desbideratzea berretsita','Desviació corroborada'],
 compatible_direction_unresolved:['相容；偏离方向未确认','相容；偏離方向未確認','Compatible; deviation not confirmed','Compatible ; écart non confirmé','Compatible; desviación sin confirmar','Bateragarria; desbideratzea baieztatu barik','Compatible; desviació sense confirmar'],
 inconsistent_records:['记录不一致','紀錄不一致','Inconsistent readings','Mesures discordantes','Lecturas discordantes','Irakurketak ez datoz bat','Lectures discordants'],
 undecided:['证据未决','證據未決','Inconclusive','Non concluant','No concluyente','Emaitza zehaztugabea','No concloent'],
 cannot_assess:['无法评估','無法評估','Cannot assess','Non évaluable','No evaluable','Ezin da ebaluatu','No avaluable'],
 not_remeasured:['未复测','未複測','Not re-measured','Non remesuré','Sin nueva medición','Ez da berriro neurtu','Sense nova mesura'],
 consistent_with_raw:['与原记录相容','與原紀錄相容','Compatible with original','Compatible avec la mesure initiale','Compatible con el registro original','Jatorrizko neurketagaz bateragarria','Compatible amb el registre original'],
 coverage:['预设覆盖率','預設覆蓋率','Prespecified coverage','Couverture prédéfinie','Cobertura predefinida','Aurrez ezarritako estaldura','Cobertura predefinida'],
 scale_mode:['残差尺度','殘差尺度','Residual scale','Échelle des résidus','Escala de residuos','Hondarren eskala','Escala dels residus'],
 predictor_frozen_before_calibration:['校准前已固定预测模型','校準前已固定預測模型','Predictor fixed before calibration','Prédicteur fixé avant calibration','Modelo predictivo fijado antes de calibrar','Iragarlea kalibratu aurretik finkatua','Model predictiu fixat abans del calibratge'],
 complete_roster_prespecified:['全部预期测量项已事先列明','全部預期測量項已事先列明','Full measurement roster fixed in advance','Liste complète des mesures définie à l’avance','Lista completa de mediciones prefijada','Neurketa-zerrenda osoa aurrez finkatuta','Llista completa de mesures predefinida'],
 exchangeable_blocks_confirmed:['研究设计支持区块可交换性','研究設計支持區塊可交換性','Design supports block exchangeability','Le plan justifie l’échangeabilité des blocs','El diseño justifica la intercambiabilidad de los bloques','Diseinuak blokeen trukagarritasuna bermatzen dau','El disseny justifica la intercanviabilitat dels blocs'],
 scale_fixed_without_evaluated_responses:['误差尺度未使用待评估的响应值','誤差尺度未使用待評估的反應值','Scale fixed without evaluated responses','Échelle fixée sans les réponses évaluées','Escala fijada sin usar las respuestas evaluadas','Eskala ebaluatu beharreko erantzunak erabili barik ezarrita','Escala fixada sense les respostes avaluades'],
 raw_residual:['原始残差','原始殘差','Raw residual','Résidu brut','Residuo sin estandarizar','Jatorrizko hondarra','Residu sense estandarditzar'],
 propagated_variance:['按误差传播方差标准化','依誤差傳遞變異數標準化','Standardize using propagated variance','Standardiser par la variance propagée','Estandarizar con varianza propagada','Estandarizatu hedatutako bariantzarekin','Estandarditza amb variància propagada'],
 qcHelp:['先核对超出预测范围的测量。差异可能来自测量误差、预测偏差，也可能是真实的少见值。区间适用于一个新的可交换区块；复测值单独保存，原始值不改动。','先核對超出預測範圍的測量。差異可能來自測量誤差、預測偏差，也可能是真實的罕見值。區間適用於一個新的可交換區塊；複測值另存，原始值不變。','Review measurements outside the prediction band first. A discrepancy may reflect measurement error, prediction error or a genuine rare value. Coverage concerns one new exchangeable block. Verified remeasurements stay separate from the originals.','Examinez d’abord les mesures hors de la bande de prédiction. Il peut s’agir d’une erreur de mesure, d’une erreur de prédiction ou d’une valeur rare réelle. La couverture vise un nouveau bloc échangeable. Les mesures vérifiées restent distinctes des originales.','Revise primero las mediciones fuera de la banda de predicción. Una discrepancia puede deberse a un error de medición, un error de predicción o un valor raro real. La cobertura se refiere a un nuevo bloque intercambiable. Las mediciones verificadas se guardan por separado.','Begiratu lehenengo iragarpen-bandatik kanpoko neurketak. Aldea neurketa-akatsa, iragarpen-akatsa edo benetako balio urria izan daiteke. Estaldura bloke trukagarri berri bati dagokio. Egiaztatutako neurketak jatorrizkoetatik aparte gordetzen dira.','Reviseu primer les mesures fora de la banda de predicció. La diferència pot ser un error de mesura, un error de predicció o un valor rar real. La cobertura correspon a un nou bloc intercanviable. Les mesures verificades es guarden per separat.'],
 qcVerified:['独立核实的更新数','獨立核實的更新數','Independently verified updates','Mises à jour vérifiées indépendamment','Actualizaciones verificadas independientemente','Independenteki egiaztatutako aldaketak','Actualitzacions verificades independentment'],
 update_policy:["数值矫正（可选探索）", "數值矯正（可選探索）", "Numerical correction (optional exploration)", "Correction des valeurs (exploration facultative)", "Corrección de valores (exploración opcional)", "Balioak zuzentzea (aukerako esplorazioa)", "Correcció de valors (exploració opcional)"],
 qcKeepOriginalChoice:["不矫正，使用原值（默认）", "不矯正，使用原值（預設）", "Use original values (default)", "Conserver les valeurs initiales (par défaut)", "Usar valores originales (por defecto)", "Erabili jatorrizko balioak (lehenetsia)", "Utilitza els valors originals (per defecte)"],
 qcExploratoryCopyChoice:["生成探索副本，仅改已核实的值", "產生探索副本，僅改已核實的值", "Create an exploratory copy with verified changes only", "Créer une copie exploratoire avec les seules corrections vérifiées", "Crear una copia exploratoria solo con cambios verificados", "Sortu esploraziorako kopia egiaztatutako aldaketekin soilik", "Crea una còpia exploratòria només amb canvis verificats"],
 qcExploratoryCopyHelp:["即使已有复测，也可以保留原值。探索副本不会自动用于后续分析。", "即使已有複測，也可以保留原值。探索副本不會自動用於後續分析。", "You can keep the original even after a repeat measurement. Later analyses use the copy only if you select it.", "Même après une nouvelle mesure, vous pouvez conserver la valeur initiale. La copie ne sert aux analyses suivantes que si vous la choisissez.", "Puedes conservar el valor original aun después de repetir la medición. La copia solo se usa en análisis posteriores si la eliges.", "Neurketa errepikatu arren, jatorrizko balioa gorde dezakezu. Hurrengo analisiek kopia erabiliko dute zuk hautatzen baduzu soilik.", "Pots conservar el valor original encara que hagis repetit la mesura. Les anàlisis posteriors només utilitzen la còpia si la selecciones."],
 copy_estimated_repeat_covariance_unspecified:["已算副本差值；复测协方差未知", "已算副本差值；複測共變異數未知", "Copy difference estimated; repeat covariance unknown", "Écart calculé ; covariance des répétitions inconnue", "Diferencia calculada; covarianza de las réplicas desconocida", "Aldea kalkulatuta; errepikapenen kobariantza ezezaguna", "Diferència calculada; covariància de les rèpliques desconeguda"],
 copy_estimated_cross_standard_covariance_unspecified:["已算副本差值；不同标准间的协方差未知", "已算副本差值；不同標準間的共變異數未知", "Copy difference estimated; covariance between standards unknown", "Écart calculé ; covariance entre étalons inconnue", "Diferencia calculada; covarianza entre patrones desconocida", "Aldea kalkulatuta; estandarren arteko kobariantza ezezaguna", "Diferència calculada; covariància entre patrons desconeguda"],
 copy_estimated_raw_standard_covariance_unspecified:["已算副本差值；原测量与标准的协方差未知", "已算副本差值；原測量與標準的共變異數未知", "Copy difference estimated; measurement–standard covariance unknown", "Écart calculé ; covariance mesure–étalon inconnue", "Diferencia calculada; covarianza medición–patrón desconocida", "Aldea kalkulatuta; neurketaren eta estandarraren arteko kobariantza ezezaguna", "Diferència calculada; covariància mesura–patró desconeguda"],
 copy_estimated_with_unresolved_updates:["已算副本差值；部分改值未能确定", "已算副本差值；部分改值未能確定", "Copy difference estimated; some corrections unresolved", "Écart calculé ; certaines corrections restent indéterminées", "Diferencia calculada; algunas correcciones siguen sin resolverse", "Aldea kalkulatuta; zenbait zuzenketa zehaztu gabe", "Diferència calculada; algunes correccions continuen sense resoldre"],
 original_contrast_estimated:["已按原值计算", "已依原值計算", "Estimated from original values", "Estimé sur les valeurs initiales", "Estimado con valores originales", "Jatorrizko balioetatik zenbatetsia", "Estimat amb els valors originals"],
 action:['标签处理方式','標籤處理方式','Label handling','Traitement des libellés','Tratamiento de etiquetas','Etiketen tratamendua','Tractament de les etiquetes'],
 none:['仅评估原始测量','僅評估原始測量','Assess original measurements only','Évaluer uniquement les mesures initiales','Evaluar solo las mediciones originales','Ebaluatu jatorrizko neurketak bakarrik','Avalua només les mesures originals'],
 keep:['保留原始值（只读核对）','保留原始值（唯讀核對）','Keep original values (read-only audit)','Conserver les valeurs originales (lecture seule)','Conservar los valores originales (solo lectura)','Ikusi jatorrizko etiketak bakarrik','Consulta només les etiquetes originals'],
 audit:['预览字典匹配','預覽字典比對','Preview dictionary matches','Prévisualiser les correspondances du dictionnaire','Previsualizar coincidencias del diccionario','Ikusi hiztegiko parekatzeak','Previsualitza les coincidències del diccionari'],
 correct_copy:['生成核对后的标签副本','產生核對後的標籤副本','Create a checked label copy','Créer une copie des libellés vérifiés','Crear una copia de etiquetas comprobadas','Sortu egiaztatutako etiketen kopia','Crea una còpia de les etiquetes comprovades'],
 metadata_dictionary:['按来源字典核对标签','按來源字典核對標籤','Check labels against a source dictionary','Vérifier les libellés avec le dictionnaire source','Verificar las etiquetas con el diccionario de origen','Egiaztatu etiketak jatorrizko hiztegiarekin','Comprova les etiquetes amb el diccionari d’origen'],
 haplotype_reference:['独立群体 HAP 参照','獨立族群 HAP 參照','Independent HAP reference','Référence HAP indépendante','Referencia HAP independiente','HAP erreferentzia independentea','Referència HAP independent'],
 metadata_audit:['标签核对表','標籤核對表','Label audit','Vérification des libellés','Verificación de etiquetas','Etiketen egiaztapena','Verificació d’etiquetes'],
 metadataHelp:['根据注明来源的别名词典预览标签。默认不写副本；逐行核对结果后，才能按同一份数据和字典生成新副本。标识冲突必须先解决。','依據註明來源的別名字典預覽標籤。預設不寫副本；逐列核對後，方可依同一份資料與字典產生副本。識別碼衝突須先解決。','Preview labels against a documented dictionary. No copy is created by default. Review the rows before producing a copy from the same data and dictionary. Resolve identifier conflicts first.','Prévisualisez les libellés avec le dictionnaire documenté. Aucune copie par défaut. Vérifiez les lignes avant de créer une copie avec les mêmes données et le même dictionnaire ; résolvez d’abord les conflits d’identifiants.','Revise las etiquetas con el diccionario documentado. Por defecto no se crea copia. Revise las filas y resuelva los conflictos de identificadores antes de crear una copia con los mismos datos y diccionario.','Alderatu etiketak dokumentatutako hiztegiarekin. Ez da kopiarik sortzen lehenespenez. Aztertu errenkadak eta konpondu identifikatzaile-gatazkak datu eta hiztegi beretik kopia sortu aurretik.','Reviseu les etiquetes amb el diccionari documentat. Per defecte no es crea cap còpia. Reviseu les files i resoleu els conflictes d’identificadors abans de crear una còpia amb les mateixes dades i diccionari.'],
 haplotype_phenotype_audit:['按 HAP、群体与环境核对表型','依 HAP、族群與環境核對表現型','Phenotypes matched by HAP, population and environment','Phénotypes appariés par HAP, population et milieu','Fenotipos emparejados por HAP, población y ambiente','HAP, populazio eta ingurunearen arabera parekatutako fenotipoak','Fenotips aparellats per HAP, població i ambient'],
 hapPhenHelp:['在相同 HAP 组、群体与环境内，用训练材料的表型中位数和独立校准材料比较目标材料。不能分开的 HAP 合并解释；差异不是遗传效应，也不直接说明记录错误。','在相同 HAP 組、族群與環境內，以訓練材料的表現型中位數及獨立校準材料比較目標材料。無法區分的 HAP 合併解讀；差異並非遺傳效應，也不直接證明紀錄有誤。','Compare a target phenotype with the training median and independent calibration materials matched on HAP group, population and environment. Interpret unresolved HAPs together. A difference is neither a genetic effect nor proof of a recording error.','Comparez le phénotype cible à la médiane d’entraînement et à des individus de calibration indépendants de mêmes groupe HAP, population et milieu. Les HAP indiscernables restent groupés. L’écart ne prouve ni effet génétique ni erreur de saisie.','Compare el fenotipo objetivo con la mediana de entrenamiento y materiales de calibración independientes del mismo grupo HAP, población y ambiente. Interprete juntos los HAP indistinguibles. La diferencia no demuestra un efecto genético ni un error de registro.','Alderatu xede-fenotipoa HAP talde, populazio eta ingurune bereko entrenamendu-medianarekin eta kalibrazio-material independenteekin. HAP bereizezinak batera interpretatu. Aldeak ez dau frogatzen ez efektu genetikorik ez erregistro-akatsik.','Compareu el fenotip d’estudi amb la mediana d’entrenament i materials de calibratge independents del mateix grup HAP, població i ambient. Interpreteu junts els HAP indistingibles. La diferència no demostra un efecte genètic ni un error de registre.'],
 target_n:['目标材料数','目標材料數','Target materials','Individus cibles','Materiales objetivo','Xede-materialak','Materials d’estudi'],
 assessable:['可评估材料数','可評估材料數','Assessable materials','Individus évaluables','Materiales evaluables','Ebaluatzeko materialak','Materials avaluables'],
 material_id:['材料编号','材料編號','Material ID','ID de matériel','ID de material','Materialaren IDa','ID del material'],
 observable_hap_group:['可观察的 HAP 组','可觀察的 HAP 組','Observable HAP group','Groupe HAP observable','Grupo HAP observable','HAP talde behagarria','Grup HAP observable'],
 group_members:['组内 HAP','組內 HAP','HAP members','HAP du groupe','HAP del grupo','Taldeko HAPak','HAP del grup'],
 ancestry:['祖源分层','祖源分層','Ancestry stratum','Strate d’ascendance','Estrato de ascendencia','Jatorri-geruza','Estrat d’ascendència'],
 environment:['环境','環境','Environment','Milieu','Ambiente','Ingurunea','Ambient'],
 observed:['实测表型','實測表現型','Measured phenotype','Phénotype mesuré','Fenotipo medido','Neurtutako fenotipoa','Fenotip mesurat'],
 expected_median_exact:['训练组中位数（精确值）','訓練組中位數（精確值）','Training median (exact)','Médiane d’entraînement (exacte)','Mediana de entrenamiento (exacta)','Entrenamendu-mediana (zehatza)','Mediana d’entrenament (exacta)'],
 residual_exact:['实测减中位数（精确值）','實測減中位數（精確值）','Measured minus median (exact)','Mesure moins médiane (exact)','Medición menos mediana (exacta)','Neurketa ken mediana (zehatza)','Mesura menys mediana (exacta)'],
 lower_exact:['下界（精确值）','下界（精確值）','Lower bound (exact)','Borne inférieure (exacte)','Límite inferior (exacto)','Beheko muga (zehatza)','Límit inferior (exacte)'],
 upper_exact:['上界（精确值）','上界（精確值）','Upper bound (exact)','Borne supérieure (exacte)','Límite superior (exacto)','Goiko muga (zehatza)','Límit superior (exacte)'],
 training_observed:['实测训练材料数','實測訓練材料數','Observed training materials','Individus d’entraînement mesurés','Materiales de entrenamiento medidos','Neurtutako entrenamendu-materialak','Materials d’entrenament mesurats'],
 calibration_planned:['预设校准材料数','預設校準材料數','Planned calibration materials','Individus de calibration prévus','Materiales de calibración previstos','Aurreikusitako kalibrazio-materialak','Materials de calibratge previstos'],
 calibration_scored:['可评分校准材料数','可計分校準材料數','Scored calibration materials','Individus de calibration évalués','Materiales de calibración evaluados','Ebaluatutako kalibrazio-materialak','Materials de calibratge avaluats'],
 required_rank:['所需校准秩','所需校準秩','Required calibration rank','Rang de calibration requis','Rango de calibración requerido','Behar den kalibrazio-maila','Rang de calibratge requerit'],
 HAP_group_missing:['HAP 组缺失','HAP 組缺失','Missing HAP group','Groupe HAP manquant','Falta el grupo HAP','HAP taldea falta da','Falta el grup HAP'],
 no_matching_training_material:['无匹配训练材料','無匹配訓練材料','No matched training materials','Aucun individu d’entraînement apparié','Sin material de entrenamiento emparejado','Ez dago parekatutako entrenamendu-materialik','Sense material d’entrenament aparellat'],
 insufficient_matching_calibration:['匹配校准材料不足','匹配校準材料不足','Insufficient matched calibration','Calibration appariée insuffisante','Calibración emparejada insuficiente','Ez dago nahikoa kalibrazio parekaturik','Calibratge aparellat insuficient'],
 scope:['覆盖范围','覆蓋範圍','Coverage scope','Portée de la couverture','Alcance de la cobertura','Estalduraren irismena','Abast de la cobertura'],
 per_material:['逐材料','逐一材料','Per material','Par individu','Por material','Material bakoitzeko','Per material'],
 whole_target_panel_bonferroni:['全部目标材料（Bonferroni）','全部目標材料（Bonferroni）','Whole target panel (Bonferroni)','Tous les individus cibles (Bonferroni)','Todos los materiales objetivo (Bonferroni)','Xede-material guztiak (Bonferroni)','Tot el grup d’estudi (Bonferroni)'],
 derived_metadata:['派生标签副本','衍生標籤副本','Derived label copy','Copie des libellés dérivés','Copia derivada de etiquetas','Etiketen kopia eratorria','Còpia derivada d’etiquetes'],
 row_id:['行标识','列識別碼','Row ID','ID de ligne','ID de fila','Errenkadaren IDa','ID de fila'],
 value:['值','值','Value','Valeur','Valor','Balioa','Valor'],
 original_value:['原始标签','原始標籤','Original label','Libellé initial','Etiqueta original','Jatorrizko etiketa','Etiqueta original'],
 proposed_value:['拟用标签','擬用標籤','Proposed label','Libellé proposé','Etiqueta propuesta','Proposatutako etiketa','Etiqueta proposada'],
 missing:['缺失','缺失','Missing','Manquant','Ausente','Falta da','Mancant'],
 documented_alias:['有记录的别名','有紀錄的別名','Documented alias','Alias documenté','Alias documentado','Dokumentatutako ezizena','Àlies documentat'],
 canonical_or_unmapped:['已规范或无对应项','已標準化或無對應項','Canonical or unmapped','Canonique ou sans correspondance','Canónica o sin correspondencia','Kanonikoa edo parekatu gabea','Canònica o sense correspondència'],
 identifier_collision:['标识冲突','識別碼衝突','Identifier conflict','Conflit d’identifiants','Conflicto de identificadores','Identifikatzaile-gatazka','Conflicte d’identificadors'],
 alias_matches:['字典匹配数','字典比對數','Dictionary matches','Correspondances du dictionnaire','Coincidencias del diccionario','Hiztegiko parekatzeak','Coincidències del diccionari'],
 identifier_collisions:['标识冲突数','識別碼衝突數','Identifier conflicts','Conflits d’identifiants','Conflictos de identificadores','Identifikatzaile-gatazkak','Conflictes d’identificadors'],
 records_changed_in_source:['更改的原始记录数','更改的原始紀錄數','Original records changed','Enregistrements initiaux modifiés','Registros originales modificados','Aldatutako jatorrizko erregistroak','Registres originals modificats'],
 records_changed_in_copy:['副本中的更改数','副本中的更改數','Changes in the copy','Modifications dans la copie','Cambios en la copia','Kopiako aldaketak','Canvis en la còpia'],
 haplotype_reference_envelope:['参考群体的 HAP 组计数范围','參考族群的 HAP 組計數範圍','HAP group counts against the reference','Effectifs des groupes HAP comparés à la référence','Recuentos de grupos HAP frente a la referencia','HAP taldeen kopuruak eta erreferentzia','Recomptes de grups HAP respecte de la referència'],
 hapBandHelp:['参考范围基于可分型样本，并对预设组作多重比较校正。同组不能区分的 HAP 只能报告组合计数。超界不等于分型错误，未分型样本已计入总体频率的上下界。','參考範圍以可定型樣本為基礎，並針對預設組校正多重比較。同組無法區分的 HAP 只報告合併計數。超界不代表定型錯誤；總體頻率的上下界計入未定型樣本。','The reference bands cover called samples, with adjustment across prespecified groups. Indistinguishable haplotypes share one count. An outlying count does not establish a genotyping error; frequency bounds include uncalled samples.','Les bandes portent sur les génotypes appelés et sont ajustées pour les groupes prédéfinis. Les haplotypes indiscernables partagent un effectif. Un écart ne prouve pas une erreur de génotypage ; les bornes de fréquence incluent les non-appelés.','Las bandas se basan en muestras tipadas, con ajuste por grupos prefijados. Los haplotipos indistinguibles comparten un recuento. Superar una banda no demuestra error de genotipado; los límites de frecuencia incluyen los no tipados.','Bandak genotipatutako laginetan oinarritzen dira, aurrez finkatutako taldeak zuzenduta. Haplotipo bereizezinek kopuru bakarra dute. Bandatik irteteak ez dau genotipatze-akatsa frogatzen; maiztasun-mugek genotipatu bakoak be hartzen ditue.','Les bandes es basen en mostres tipades, amb ajust pels grups predefinits. Els haplotips indistingibles comparteixen un recompte. Un valor fora de banda no demostra un error de genotipatge; els límits de freqüència inclouen les mostres no tipades.'],
 qcGroups:['预设 HAP 组数','預設 HAP 組數','Prespecified HAP groups','Groupes HAP prédéfinis','Grupos HAP predefinidos','Aurrez ezarritako HAP taldeak','Grups HAP predefinits'],
 qcFlagGroups:['超出参考计数范围的组数','超出參考計數範圍的組數','Groups outside reference band','Groupes hors de la bande de référence','Grupos fuera de la banda de referencia','Erreferentzia-bandatik kanpoko taldeak','Grups fora de la banda de referència'],
 group:['HAP 组','HAP 組','HAP group','Groupe HAP','Grupo HAP','HAP taldea','Grup HAP'],
 members:['组内 HAP','組內 HAP','HAP members','HAP du groupe','HAP del grupo','Taldeko HAPak','HAP del grup'],
 observed_called:['目标群体已分型计数','目標族群已定型計數','Target called count','Effectif génotypé cible','Recuento tipado objetivo','Xedean genotipatutako kopurua','Recompte tipat d’estudi'],
 reference_called:['参考群体已分型计数','參考族群已定型計數','Reference called count','Effectif génotypé de référence','Recuento tipado de referencia','Erreferentzian genotipatutako kopurua','Recompte tipat de referència'],
 expected_called_exact:['预测计数均值（精确值）','預測計數平均值（精確值）','Expected count (exact)','Effectif attendu (exact)','Recuento esperado (exacto)','Espero den kopurua (zehatza)','Recompte esperat (exacte)'],
 predictive_variance_exact:['预测方差（精确值）','預測變異數（精確值）','Predictive variance (exact)','Variance prédictive (exacte)','Varianza predictiva (exacta)','Iragarpen-bariantza (zehatza)','Variància predictiva (exacta)'],
 family_lower:['校正后计数下界','校正後計數下界','Adjusted lower count bound','Borne inférieure ajustée','Límite inferior de recuento ajustado','Kopuruaren beheko muga zuzendua','Límit inferior ajustat del recompte'],
 family_upper:['校正后计数上界','校正後計數上界','Adjusted upper count bound','Borne supérieure ajustée','Límite superior de recuento ajustado','Kopuruaren goiko muga zuzendua','Límit superior ajustat del recompte'],
 log10_predictive_tail:['预测双尾概率（log₁₀）','預測雙尾機率（log₁₀）','Two-tail predictive probability (log₁₀)','Probabilité prédictive bilatérale (log₁₀)','Probabilidad predictiva bilateral (log₁₀)','Bi isatseko iragarpen-probabilitatea (log₁₀)','Probabilitat predictiva bilateral (log₁₀)'],
 attributable_to:['能区分的层级','能區分的層級','Resolvable level','Niveau distinguable','Nivel distinguible','Bereiz daitekeen maila','Nivell distingible'],
 all_target_frequency_lower_exact:['全目标群体频率下界','全目標族群頻率下界','Whole-target frequency lower bound','Borne inférieure de fréquence sur toute la cible','Frecuencia mínima en todo el objetivo','Xede osoko maiztasunaren beheko muga','Freqüència mínima de tot el grup d’estudi'],
 all_target_frequency_upper_exact:['全目标群体频率上界','全目標族群頻率上界','Whole-target frequency upper bound','Borne supérieure de fréquence sur toute la cible','Frecuencia máxima en todo el objetivo','Xede osoko maiztasunaren goiko muga','Freqüència màxima de tot el grup d’estudi'],
 outside_reference_envelope:['超出参考计数范围','超出參考計數範圍','Outside reference band','Hors de la bande de référence','Fuera de la banda de referencia','Erreferentzia-bandatik kanpo','Fora de la banda de referència'],
 within_reference_envelope:['位于参考计数范围内','位於參考計數範圍內','Within reference band','Dans la bande de référence','Dentro de la banda de referencia','Erreferentzia-bandaren barruan','Dins de la banda de referència'],
 group_only:['只能区分到组','僅能區分至組','Group only','Groupe uniquement','Solo el grupo','Taldea bakarrik','Només el grup'],
 callable_class:['可分型类别','可定型類別','Callable class','Classe génotypable','Clase tipable','Genotipatu daitekeen klasea','Classe tipable'],
 reference_verified_without_residual_selection:['独立核实参考记录，未按残差选取','獨立核實參考紀錄，未按殘差選取','Reference verified without selecting on residuals','Référence vérifiée sans sélection sur les résidus','Referencia verificada sin selección por residuos','Erreferentzia egiaztatuta, hondarren bidez hautatu barik','Referència verificada sense selecció pels residus'],
 prior_per_member:['每个基本类别的先验计数','每個基本類別的先驗計數','Prior count per elementary class','Effectif a priori par classe élémentaire','Recuento previo por clase elemental','Oinarrizko klaseko a priori kopurua','Recompte previ per classe elemental'],
 alpha:['预设错误概率 α','預設錯誤機率 α','Prespecified error probability α','Probabilité d’erreur α prédéfinie','Probabilidad de error α prefijada','Aurrez ezarritako α errore-probabilitatea','Probabilitat d’error α predefinida'],
 prior_basis:['先验依据','先驗依據','Basis for the prior','Justification de l’a priori','Fundamento de la distribución a priori','Aurretiko banaketaren oinarria','Fonament de la distribució a priori'],
 mode:['分析模式','分析模式','Analysis mode','Mode d’analyse','Modo de análisis','Analisi modua','Mode d’anàlisi'],
 method:['核实方法','核實方法','Verification method','Méthode de vérification','Método de verificación','Egiaztapen-metodoa','Mètode de verificació'],
 verification_status:['核实状态','核實狀態','Verification status','État de vérification','Estado de verificación','Egiaztapen-egoera','Estat de verificació'],
 verification_detail:['核实明细','核實明細','Verification details','Détails de vérification','Detalles de verificación','Egiaztapen-xehetasunak','Detalls de verificació'],
 qcCalibrated:['完整参考区块 / 全部参考区块','完整參考區塊 / 全部參考區塊','Complete / total reference blocks','Blocs de référence complets / total','Bloques de referencia completos / total','Erreferentzia-bloke osoak / guztiak','Blocs de referència complets / total'],
 reference_blocks:['参考区块','參考區塊','Reference blocks','Blocs de référence','Bloques de referencia','Erreferentzia-blokeak','Blocs de referència'],
 target_blocks:['目标区块','目標區塊','Target blocks','Blocs cibles','Bloques objetivo','Xede-blokeak','Blocs d’estudi'],
 target_measurements:['逐项核对实测值与预测','逐項核對實測值與預測','Review individual measurements','Examiner les mesures individuelles','Revisar mediciones individuales','Aztertu banakako neurketak','Revisa les mesures individuals'],
 verified_copy:['独立复测后的副本','獨立複測後的副本','Independently verified copy','Copie vérifiée indépendamment','Copia verificada de forma independiente','Independenteki egiaztatutako kopia','Còpia verificada independentment'],
 block_id:['区块','區塊','Block','Bloc','Bloque','Blokea','Bloc'],
 slot:['测量项','測量項','Measurement slot','Mesure prévue','Medición prevista','Aurreikusitako neurketa','Mesura prevista'],
 unit:['单位','單位','Unit','Unité','Unidad','Unitatea','Unitat'],
 expected_slots:['预设测量数','預設測量數','Expected measurements','Mesures prévues','Mediciones previstas','Aurreikusitako neurketak','Mesures previstes'],
 eligible_slots:['可比较测量数','可比較測量數','Comparable measurements','Mesures comparables','Mediciones comparables','Neurketa konparagarriak','Mesures comparables'],
 scored_slots:['已计算测量数','已計算測量數','Scored measurements','Mesures évaluées','Mediciones puntuadas','Ebaluatutako neurketak','Mesures avaluades'],
 flagged_slots:['待复核测量数','待複核測量數','Measurements to review','Mesures à vérifier','Mediciones por revisar','Berrikusteko neurketak','Mesures per revisar'],
 max_score_squared_exact:['最大平方分数（精确值）','最大平方分數（精確值）','Maximum squared score (exact)','Score carré maximal (exact)','Puntuación cuadrática máxima (exacta)','Puntuazio karratu maximoa (zehatza)','Puntuació quadràtica màxima (exacta)'],
 block_rank_p_exact:['区块秩检验 P（精确值）','區塊秩檢定 P（精確值）','Block rank P (exact)','P du rang du bloc (exact)','P de rango del bloque (exacta)','Blokearen mailako P (zehatza)','P de rang del bloc (exacta)'],
 observed_raw:['原始测量','原始測量','Raw measurement','Mesure brute','Medición original','Jatorrizko neurketa','Mesura original'],
 prediction_raw:['原始预测','原始預測','Original prediction','Prédiction initiale','Predicción original','Jatorrizko iragarpena','Predicció original'],
 measured_minus_predicted_exact:['实测减预测（精确值）','實測減預測（精確值）','Measured minus predicted (exact)','Mesure moins prédiction (exact)','Medición menos predicción (exacta)','Neurketa ken iragarpena (zehatza)','Mesura menys predicció (exacta)'],
 difference_variance_exact:['差值方差（精确值）','差值變異數（精確值）','Variance of difference (exact)','Variance de la différence (exacte)','Varianza de la diferencia (exacta)','Aldearen bariantza (zehatza)','Variància de la diferència (exacta)'],
 score_squared_exact:['平方分数（精确值）','平方分數（精確值）','Squared score (exact)','Score carré (exact)','Puntuación cuadrática (exacta)','Puntuazio karratua (zehatza)','Puntuació quadràtica (exacta)'],
 issues:['影响判读的情况','影響判讀的情況','Interpretation notes','Points à vérifier','Aspectos a revisar','Berrikusteko oharrak','Aspectes per revisar'],
 interval_status:['预测区间状态','預測區間狀態','Prediction band status','État de la bande de prédiction','Estado de la banda de predicción','Iragarpen-bandaren egoera','Estat de la banda de predicció'],
 candidate_lower:['预测下界','預測下界','Lower prediction bound','Borne prédictive inférieure','Límite predictivo inferior','Iragarpenaren beheko muga','Límit predictiu inferior'],
 candidate_upper:['预测上界','預測上界','Upper prediction bound','Borne prédictive supérieure','Límite predictivo superior','Iragarpenaren goiko muga','Límit predictiu superior'],
 halfwidth_squared_exact:['区间半宽的平方（精确值）','區間半寬平方（精確值）','Squared half-width (exact)','Demi-largeur au carré (exacte)','Semianchura al cuadrado (exacta)','Zabalera-erdiaren karratua (zehatza)','Semiamplada al quadrat (exacta)'],
 original:['原始值','原始值','Original value','Valeur initiale','Valor original','Jatorrizko balioa','Valor original'],
 verified_copy_value:['核实副本的值','核實副本的值','Value in verified copy','Valeur dans la copie vérifiée','Valor en la copia verificada','Egiaztatutako kopiako balioa','Valor en la còpia verificada'],
 update_applied:['副本已更新','副本已更新','Copy updated','Copie mise à jour','Copia actualizada','Kopia eguneratuta','Còpia actualitzada'],
 independent_source:['独立复核来源','獨立複核來源','Independent verification source','Source de vérification indépendante','Fuente de verificación independiente','Egiaztapen independenteen iturria','Font de verificació independent'],
 measurement_id:['复测记录编号','複測紀錄編號','Remeasurement record ID','ID de la nouvelle mesure','ID de la nueva medición','Bigarren neurketaren IDa','ID de la nova mesura'],
 original_status:['原始判读','原始判讀','Original assessment','Évaluation initiale','Evaluación original','Jatorrizko ebaluazioa','Avaluació original'],
 copy_status_against_original_band:['按原区间核对副本','依原區間核對副本','Copy vs original band','Copie et bande initiale','Copia frente a la banda original','Kopia eta jatorrizko banda','Còpia i banda original'],
 complete:['完整','完整','Complete','Complet','Completo','Osoa','Complet'],
 finite:['有限区间','有限區間','Finite band','Bande finie','Banda finita','Banda finitua','Banda finita'],
 conservative_unbounded_score:['保守处理为无界分数','保守處理為無界分數','Conservative unbounded score','Score non borné par prudence','Puntuación conservadora no acotada','Puntuazio mugagabe kontserbadorea','Puntuació conservadora no acotada'],
 incomplete_target:['目标区块不完整','目標區塊不完整','Incomplete target block','Bloc cible incomplet','Bloque objetivo incompleto','Xede-blokea osatu barik','Bloc d’estudi incomplet'],
 unbounded_calibration:['校准未给出有限区间','校準未得有限區間','Unbounded calibration band','Bande de calibration non bornée','Banda de calibración no acotada','Kalibrazio-banda mugagabea','Banda de calibratge no acotada'],
 scale_or_predictor_unavailable:['缺少尺度或预测值','缺少尺度或預測值','Scale or prediction unavailable','Échelle ou prédiction indisponible','Falta escala o predicción','Eskala edo iragarpena falta da','Falta escala o predicció'],
 unsubmitted_slot:['未提交该测量项','未提交該測量項','Measurement slot not submitted','Mesure prévue non fournie','Medición prevista no enviada','Neurketa ez da bidali','Mesura prevista no enviada'],
 missing_observed:['缺少实测值','缺少實測值','Measurement missing','Mesure manquante','Falta medición','Neurketa falta da','Falta la mesura'],
 missing_prediction:['缺少预测值','缺少預測值','Prediction missing','Prédiction manquante','Falta predicción','Iragarpena falta da','Falta la predicció'],
 missing_uncertainty:['缺少不确定度信息','缺少不確定度資訊','Uncertainty missing','Incertitude manquante','Falta información de incertidumbre','Ziurgabetasuna falta da','Falta informació d’incertesa'],
 zero_difference_variance:['差值方差为零','差值變異數為零','Zero difference variance','Variance de différence nulle','Varianza de diferencia nula','Aldearen bariantza nulua','Variància de la diferència nul·la'],
 insufficient_calibration:['校准不足','校準不足','Insufficient calibration','Calibration insuffisante','Calibración insuficiente','Kalibrazio eskasa','Calibratge insuficient'],
 review_discrepancy:['超出范围，需复核','超出範圍，需複核','Outside band: review','Hors bande : à vérifier','Fuera de la banda: revisar','Bandatik kanpo: berrikusi','Fora de la banda: cal revisar'],
 within_prediction_band:['位于预测范围内','位於預測範圍內','Within prediction band','Dans la bande de prédiction','Dentro de la banda de predicción','Iragarpen-bandaren barruan','Dins de la banda de predicció'],
 yes:['是','是','Yes','Oui','Sí','Bai','Sí'],no:['否','否','No','Non','No','Ez','No'],
 variant_resolution_and_ld_qc:['候选位点区分度与 LD 核查','候選基因座區分度與 LD 核查','Candidate resolution and LD checks','Distinction des variants et contrôle du LD','Distinción entre variantes y control de LD','Aldaeren bereizmena eta LD azterketa','Distinció entre variants i control de LD'],
 prespecified_window_family:['预设窗口的多重检验','預設視窗的多重檢定','Multiple tests for prespecified windows','Tests multiples des fenêtres prédéfinies','Pruebas múltiples de ventanas predefinidas','Aurrez zehaztutako leihoen proba anizkoitzak','Proves múltiples de finestres predefinides'],
 resolutionHelp:['保留信息比例越接近 0，模型越难把该位点与最相似的候选位点区分开。目标功效下的最小效应以分数为单位，不是表型效应或致因概率。','保留資訊比例越接近 0，模型越難將該基因座與最相似的候選基因座區分開。目標檢定力下的最小效應以分數為單位，不是表現型效應或致因機率。','A retained fraction near zero means this model struggles to distinguish the variant from its closest rival. The minimum effect at target power is in score units; it is neither a trait effect nor a causal probability.','Une fraction d’information proche de zéro indique que le modèle distingue mal le variant de son concurrent le plus proche. L’effet minimal à la puissance visée est en unités de score, pas en unités du caractère ni en probabilité causale.','Una fracción cercana a cero indica que el modelo distingue mal la variante de su competidora más parecida. El efecto mínimo a la potencia fijada se expresa en unidades de puntuación, no en unidades del carácter ni como probabilidad causal.','Mantendutako informazinoa zerotik gertu badago, ereduak nekez bereizten dau aldaera hurbileneko hautagaitik. Helburuko ahalmenerako gutxieneko efektua puntuazio-unitateetan dago; ez da ezaugarriaren efektua edo kausazko probabilitatea.','Una fracció propera a zero indica que el model distingeix malament la variant de la candidata més semblant. L’efecte mínim a la potència fixada és en unitats de puntuació, no en unitats del caràcter ni com a probabilitat causal.'],
 familyHelp:['数值为 log₁₀(P)，越负，P 越小。Holm 校正涵盖全部预设窗口，包括未出结果的窗口。|Z| > 16 时显示保守上界；“—”表示没有可报告的检验。','數值為 log₁₀(P)，越負，P 越小。Holm 校正涵蓋全部預設視窗，包括未得結果的視窗。|Z| > 16 時顯示保守上界；「—」表示無可報告的檢定。','Values are log₁₀(P); more negative values mean smaller P. Holm correction counts every prespecified window, including untested ones. For |Z| > 16, the reported values are conservative upper bounds; a dash means no test.','Les valeurs sont des log₁₀(P) : plus elles sont négatives, plus P est faible. Holm compte toutes les fenêtres prévues, même non testées. Pour |Z| > 16, les valeurs sont des bornes supérieures prudentes ; un tiret indique l’absence de test.','Los valores son log₁₀(P): cuanto más negativos, menor P. Holm incluye todas las ventanas prefijadas, incluso las no evaluadas. Para |Z| > 16 se indican cotas superiores conservadoras; un guion significa que no hay prueba.','Balioak log₁₀(P) dira: zenbat eta negatiboago, orduan eta txikiagoa P. Holm zuzenketak aurrez ezarritako leiho guztiak hartzen ditu, probatu bakoak be bai. |Z| > 16 denean goiko muga kontserbadoreak dira; marratxoak probarik eza adierazten dau.','Els valors són log₁₀(P): com més negatius, més petita és P. Holm inclou totes les finestres predefinides, fins i tot les no avaluades. Per a |Z| > 16 s’indiquen límits superiors conservadors; un guió indica que no hi ha prova.'],
 powerSetup:['如需报告可检出的效应，在 config 中加入 resolution_design。示例 α=0.05、目标功效=0.8，请换为查看分数前确定的设计值。不可区分的候选没有有限阈值。','若要報告可檢出的效應，在 config 中加入 resolution_design。範例 α=0.05、目標檢定力=0.8，請改用檢視分數前訂定的值。不可區分的候選沒有有限閾值。','For a detectable-effect threshold, add resolution_design to config. Replace the example α=0.05 and power=0.8 with the values fixed before inspecting scores. Indistinguishable rivals have no finite threshold.','Pour obtenir un seuil d’effet détectable, ajoutez resolution_design dans config. Remplacez α=0,05 et la puissance de 0,8 par les valeurs choisies avant l’examen des scores. Des concurrents indiscernables n’ont pas de seuil fini.','Para estimar el efecto detectable, añada resolution_design en config. Sustituya α=0,05 y potencia=0,8 por los valores definidos antes de examinar las puntuaciones. Las variantes indistinguibles no tienen umbral finito.','Efektu detektagarriaren atalasea lortzeko, gehitu resolution_design config atalean. Erabili puntuazioak aztertu aurretik zehaztutako balioak, adibideko α=0,05 eta ahalmena=0,8 ordezkatuta. Hautagai bereizezinek ez dute atalase finiturik.','Per estimar l’efecte detectable, afegiu resolution_design a config. Substituïu α=0,05 i potència=0,8 pels valors fixats abans d’examinar les puntuacions. Les variants indistingibles no tenen un llindar finit.'],
 familySetup:['仅用于测量模式。在 config 中加入 window_inference 前，请确认误差服从已知协方差的高斯模型、窗口事先固定，且缺失与误差独立。','僅用於測量模式。在 config 中加入 window_inference 前，請確認誤差符合已知共變異數的高斯模型、視窗事先固定，且缺失與誤差獨立。','Measurement mode only. Add window_inference to config only for prespecified windows, known Gaussian sampling covariance, and missingness independent of measurement errors.','En mode mesure uniquement : ajoutez window_inference dans config si les fenêtres sont prédéfinies, les erreurs gaussiennes de covariance connue et les données manquantes indépendantes des erreurs.','Solo en modo de medición: añada window_inference en config para ventanas prefijadas, errores gaussianos de covarianza conocida y datos faltantes independientes de los errores.','Neurketa moduan bakarrik: gehitu window_inference config atalean leihoak aurrez finkatu badira, erroreak kovariantza ezaguneko gaussiarrak badira eta falta diren datuak erroreen independenteak badira.','Només en mode de mesura: afegiu window_inference a config quan les finestres són predefinides, els errors gaussians tenen covariància coneguda i les dades mancants són independents dels errors.'],
 variant_id:['位点','基因座','Variant','Variant','Variante','Aldaera','Variant'],
 noise_variance:['额外误差方差','額外誤差變異數','Extra error variance','Variance d’erreur supplémentaire','Varianza adicional del error','Errore-bariantza gehigarria','Variància addicional de l’error'],
 closest_rivals:['最难区分的候选位点','最難區分的候選基因座','Closest competing variants','Variants les plus difficiles à distinguer','Variantes más difíciles de distinguir','Bereizteko zailenak diren hautagaiak','Variants més difícils de distingir'],
 single_template_information:['单一候选的信息量','單一候選的資訊量','Single-candidate information','Information pour un seul candidat','Información con un solo candidato','Hautagai bakarraren informazinoa','Informació amb un sol candidat'],
 information_after_closest_rival:['计入最相似候选后的信息量','計入最相似候選後的資訊量','Information after closest rival','Information après prise en compte du concurrent','Información al incluir la competidora','Hurbileneko hautagaia kontuan hartutako informazinoa','Informació en incloure la competidora'],
 retained_information_fraction:['保留信息比例','保留資訊比例','Retained information fraction','Fraction d’information conservée','Fracción de información conservada','Mantendutako informazino-zatia','Fracció d’informació conservada'],
 resolution_status:['区分结果','區分結果','Resolution status','Résultat de distinction','Resultado de distinción','Bereizmenaren egoera','Resultat de distinció'],
 minimum_abs_score_effect_at_target_power:['目标功效下的最小绝对效应（分数单位）','目標檢定力下的最小絕對效應（分數單位）','Minimum absolute effect at target power (score units)','Effet absolu minimal à la puissance visée (unités de score)','Efecto absoluto mínimo a la potencia fijada (unidades de puntuación)','Helburuko ahalmenerako gutxieneko efektu absolutua (puntuazio-unitateak)','Efecte absolut mínim a la potència fixada (unitats de puntuació)'],
 null_conditional_status:['零模型条件诊断状态','虛無模型條件診斷狀態','Conditional null check','Diagnostic conditionnel sous le modèle nul','Diagnóstico condicional bajo el modelo nulo','Baldintzapeko eredu nuluaren egoera','Diagnòstic condicional sota el model nul'],
 observed_score:['观测分数','觀測分數','Observed score','Score observé','Puntuación observada','Behatutako puntuazioa','Puntuació observada'],
 null_conditional_mean:['零模型条件均值','虛無模型條件平均值','Conditional null mean','Moyenne nulle conditionnelle','Media condicional bajo el modelo nulo','Eredu nuluaren baldintzapeko batezbestekoa','Mitjana condicional sota el model nul'],
 null_conditional_sd:['零模型条件标准差','虛無模型條件標準差','Conditional null SD','Écart-type nul conditionnel','DE condicional bajo el modelo nulo','Eredu nuluaren baldintzapeko desbideratze estandarra','DE condicional sota el model nul'],
 null_standardized_residual:['零模型标准化残差','虛無模型標準化殘差','Standardized null residual','Résidu standardisé sous le modèle nul','Residuo estandarizado bajo el modelo nulo','Eredu nuluaren hondar estandarizatua','Residu estandarditzat sota el model nul'],
 window:['窗口','視窗','Window','Fenêtre','Ventana','Leihoa','Finestra'],
 family_size:['预设窗口总数','預設視窗總數','Prespecified window count','Nombre de fenêtres prévues','Número de ventanas prefijadas','Aurrez ezarritako leiho kopurua','Nombre de finestres predefinides'],
 log10_p_two_sided:['双侧 log₁₀(P)','雙側 log₁₀(P)','Two-sided log₁₀(P)','log₁₀(P) bilatéral','log₁₀(P) bilateral','Bi aldeko log₁₀(P)','log₁₀(P) bilateral'],
 log10_p_holm:['Holm 校正 log₁₀(P)','Holm 校正 log₁₀(P)','Holm-adjusted log₁₀(P)','log₁₀(P) corrigé par Holm','log₁₀(P) ajustado por Holm','Holm-ek zuzendutako log₁₀(P)','log₁₀(P) ajustat per Holm'],
 status:['状态','狀態','Status','État','Estado','Egoera','Estat'],
 tail_evaluation:['尾概率计算','尾機率計算','Tail calculation','Calcul de la queue','Cálculo de la cola','Isatsaren kalkulua','Càlcul de la cua'],
 estimable:['可估计','可估計','Estimable','Estimable','Estimable','Estimatzeko modukoa','Estimable'],
 estimated:['已估计','已估計','Estimated','Estimé','Estimado','Estimatuta','Estimat'],
 missing_input:['有输入缺失','有輸入缺失','Missing input','Donnée manquante','Falta un dato','Datu bat falta da','Falta una dada'],
 no_sampling_variation:['无抽样变异','無抽樣變異','No sampling variation','Aucune variation d’échantillonnage','Sin variación muestral','Laginketa-aldakuntzarik ez','Sense variació mostral'],
 mills_upper_bound:['Mills 上界','Mills 上界','Mills upper bound','Borne supérieure de Mills','Cota superior de Mills','Millsen goiko muga','Límit superior de Mills'],
 normal_log_tail:['正态对数尾概率','常態對數尾機率','Normal log-tail','Log-queue normale','Logaritmo de la cola normal','Isats normalaren logaritmoa','Logaritme de la cua normal'],
 no_other_typed_candidate:['无其他已分型候选','無其他已定型候選','No other typed candidate','Aucun autre candidat génotypé','Sin otra candidata genotipada','Ez dago genotipatutako beste hautagairik','Cap altra candidata genotipada'],
 numerically_indistinguishable:['数值上不可区分','數值上不可區分','Numerically indistinguishable','Indiscernables numériquement','Numéricamente indistinguibles','Zenbakiz bereizezina','Numèricament indistingibles'],
 separable_in_model:['在模型内可区分','在模型內可區分','Separable in this model','Distinguables dans ce modèle','Distinguibles en el modelo','Ereduan bereizgarria','Distingibles en el model'],
 determined_by_other_scores:['由其余分数确定','由其餘分數決定','Determined by other scores','Déterminé par les autres scores','Determinado por otras puntuaciones','Gainerako puntuazioek zehaztuta','Determinat per altres puntuacions'],
 numerical_precision_unresolved:['数值精度不足','數值精度不足','Unresolved at numerical precision','Précision numérique insuffisante','Precisión numérica insuficiente','Zenbakizko zehaztasuna ez da nahikoa','Precisió numèrica insuficient'],
 regularization_below_eigensystem_precision:['正则化低于特征分解精度','正則化低於特徵分解精度','Regularization below eigensystem precision','Régularisation inférieure à la précision spectrale','Regularización inferior a la precisión espectral','Erregularizazioa deskonposizioaren zehaztasunetik behera','Regularització inferior a la precisió espectral']
};
const diagnosticTables=new Set(['variant_resolution_and_ld_qc','prespecified_window_family','matched_functional_units','functional_retention_effect']);
const panelTables=new Set(['ld_support_conflicts','exact_ld_group_membership','candidate_certificates','whole_region_family','whole_region_scenarios','template_conditional_stability','template_conditional_directions','template_joint_scenarios','template_and_joint_family','template_family_scores','template_scenario_scores','reference_panel_models','panel_membership','panel_variant_posteriors','outside_panel_model']);
const treeTables=new Set(['binary_tree_nodes','binary_tree_branches','binary_tree_scenarios','tree_trait_coverage','tree_states','tree_branches','tree_tip_loo','joint_tree_states','joint_tree_branches','joint_tree_tip_loo']);
const qcTables=new Set(['prediction_loss_components','paired_prediction_errors','material_prediction_loss','reference_blocks','target_blocks','target_measurements','verified_copy','haplotype_reference_envelope','haplotype_phenotype_audit','metadata_audit','derived_metadata','independent_repeat_assessment','paired_calibration_contrast','shared_calibration_factors']);
const qcMethod=id=>id==='measurement_qc';
const memberModelLabels={
 "input": [
  "提供成员剂量的分组统计量或正交分解摘要、成员与直系同源组的载荷、残差标准差及候选先验。对比向量按成员顺序排列。",
  "提供成員劑量的分組統計量或正交分解摘要、成員與同源基因群（orthogroup）的負荷、殘差標準差及候選先驗。對比向量依成員順序排列。",
  "Supply grouped dosage statistics or a QR summary, member-to-orthogroup loadings, residual SD and candidate priors. List contrast weights in member order.",
  "Renseignez les statistiques de dosage groupées ou un résumé QR, les charges des membres par orthogroupe, l’écart-type résiduel et les lois a priori candidates. Ordonnez les contrastes selon les membres.",
  "Introduzca los estadísticos de dosis agrupados o un resumen QR, las cargas por ortogrupo, la desviación residual y las distribuciones a priori candidatas. Ordene los contrastes como los miembros.",
  "Eman dosien taldeko estatistikak edo QR laburpena, ortotaldeetako kargak, hondarren desbideratze estandarra eta hautagai diren a priori banaketak. Jarri kontrasteak kideen ordenan.",
  "Introduïu els estadístics de dosi agrupats o un resum QR, les càrregues per ortogrup, la desviació residual i les distribucions a priori candidates. Ordeneu els contrastos com els membres."
 ],
 "note": [
  "“可由分型估计”说明观测设计能区分该效应。无法区分的成员仍可有后验均值，其拆分取决于设定的先验。",
  "「可由分型估計」意指觀測設計可區分該效應。無法區分的成員仍可有後驗平均值，其拆分取決於設定的先驗。",
  "An estimable effect can be distinguished by the observed dosage design. For indistinguishable members, individual posterior means depend on the specified priors.",
  "Un effet estimable est distingué par les doses observées. Pour des membres indiscernables, les moyennes a posteriori individuelles dépendent des lois a priori.",
  "El diseño de dosis observado distingue los efectos estimables. Cuando dos miembros son indistinguibles, sus medias posteriores dependen de las distribuciones a priori.",
  "Behaturiko dosien diseinuak efektu estimagarriak bereizten ditu. Kideak bereizezinak direnean, banakako batezbestekoak a priori banaketen araberakoak dira.",
  "El disseny de dosis observades distingeix els efectes estimables. Quan dos membres són indistingibles, les mitjanes posteriors individuals depenen de les distribucions a priori."
 ],
 "observations": [
  "观测数",
  "觀測數",
  "Observations",
  "Observations",
  "Observaciones",
  "Behaketak",
  "Observacions"
 ],
 "members": [
  "成员数",
  "成員數",
  "Members",
  "Membres",
  "Miembros",
  "Kideak",
  "Membres"
 ],
 "orthogroups": [
  "直系同源组数",
  "同源基因群（orthogroup）數",
  "Orthogroups",
  "Orthogroupes",
  "Ortogrupos",
  "Ortotaldeak",
  "Ortogrups"
 ],
 "design_rank": [
  "中心化剂量矩阵的秩",
  "中心化劑量矩陣的秩",
  "Rank of the centred dosage matrix",
  "Rang de la matrice de dosage centrée",
  "Rango de la matriz de dosis centrada",
  "Dosien matrize zentratuaren heina",
  "Rang de la matriu de dosis centrada"
 ],
 "member_effects": [
  "成员与对比效应",
  "成員與對比效應",
  "Member and contrast effects",
  "Effets des membres et contrastes",
  "Efectos de miembros y contrastes",
  "Kideen eta kontrasteen efektuak",
  "Efectes de membres i contrastos"
 ],
 "variance_candidates": [
  "候选方差模型",
  "候選變異數模型",
  "Candidate variance models",
  "Modèles de variance candidats",
  "Modelos candidatos de varianza",
  "Bariantzaren eredu hautagaiak",
  "Models de variància candidats"
 ],
 "term": [
  "估计项",
  "估計項",
  "Term",
  "Terme",
  "Término",
  "Terminoa",
  "Terme"
 ],
 "kind": [
  "效应类别",
  "效應類別",
  "Effect type",
  "Type d’effet",
  "Tipo de efecto",
  "Efektu mota",
  "Tipus d’efecte"
 ],
 "posterior_mean": [
  "后验均值",
  "後驗平均值",
  "Posterior mean",
  "Moyenne a posteriori",
  "Media posterior",
  "A posteriori batezbestekoa",
  "Mitjana posterior"
 ],
 "posterior_sd": [
  "后验标准差",
  "後驗標準差",
  "Posterior SD",
  "Écart-type a posteriori",
  "Desviación posterior",
  "A posteriori desbideratze estandarra",
  "Desviació posterior"
 ],
 "design_estimable": [
  "可由分型估计",
  "可由分型估計",
  "Estimable from the design",
  "Estimable selon le plan",
  "Estimable con el diseño",
  "Diseinuarekin estimagarria",
  "Estimable amb el disseny"
 ],
 "relative_null_space_component": [
  "零空间投影的相对长度",
  "零空間投影的相對長度",
  "Relative length of null-space projection",
  "Longueur relative de la projection sur le noyau",
  "Longitud relativa de la proyección sobre el núcleo",
  "Nulugunerako proiekzioaren luzera erlatiboa",
  "Longitud relativa de la projecció sobre el nucli"
 ],
 "candidate": [
  "候选模型",
  "候選模型",
  "Candidate model",
  "Modèle candidat",
  "Modelo candidato",
  "Eredu hautagaia",
  "Model candidat"
 ],
 "group_variance": [
  "组共享先验方差",
  "群組共享先驗變異數",
  "Shared group prior variance",
  "Variance a priori commune du groupe",
  "Varianza a priori compartida del grupo",
  "Taldearen a priori bariantza partekatua",
  "Variància a priori compartida del grup"
 ],
 "member_variance": [
  "成员特异先验方差",
  "成員特異先驗變異數",
  "Member-specific prior variance",
  "Variance a priori propre au membre",
  "Varianza a priori específica del miembro",
  "Kidearen a priori berariazko bariantza",
  "Variància a priori específica del membre"
 ],
 "logdet_relative_to_noise": [
  "相对噪声的对数行列式",
  "相對雜訊的對數行列式",
  "Log determinant relative to noise",
  "Log-déterminant relatif au bruit",
  "Logaritmo del determinante relativo al ruido",
  "Zaratarekiko log-determinatzailea",
  "Logaritme del determinant relatiu al soroll"
 ],
 "quadratic_whitened": [
  "白化二次型",
  "白化二次型",
  "Whitened quadratic form",
  "Forme quadratique blanchie",
  "Forma cuadrática blanqueada",
  "Forma koadratiko zuritua",
  "Forma quadràtica blanquejada"
 ],
 "posterior_weight": [
  "后验权重",
  "後驗權重",
  "Posterior weight",
  "Poids a posteriori",
  "Peso posterior",
  "A posteriori pisua",
  "Pes posterior"
 ],
 "log_posterior_weight": [
  "对数后验权重",
  "對數後驗權重",
  "Log posterior weight",
  "Log-poids a posteriori",
  "Logaritmo del peso posterior",
  "A posteriori pisuaren logaritmoa",
  "Logaritme del pes posterior"
 ],
 "prior_weight": [
  "先验权重",
  "先驗權重",
  "Prior weight",
  "Poids a priori",
  "Peso previo",
  "A priori pisua",
  "Pes previ"
 ],
 "total_member": [
  "成员总效应",
  "成員總效應",
  "Total member effect",
  "Effet total du membre",
  "Efecto total del miembro",
  "Kidearen efektu osoa",
  "Efecte total del membre"
 ],
 "contrast": [
  "成员效应对比",
  "成員效應對比",
  "Member contrast",
  "Contraste de membres",
  "Contraste de miembros",
  "Kideen kontrastea",
  "Contrast de membres"
 ],
 "latent_group": [
  "潜在组效应",
  "潛在群組效應",
  "Latent group effect",
  "Effet latent du groupe",
  "Efecto latente del grupo",
  "Taldeko ezkutuko efektua",
  "Efecte latent del grup"
 ],
 "member_deviation": [
  "成员偏差",
  "成員偏差",
  "Member deviation",
  "Écart du membre",
  "Desviación del miembro",
  "Kidearen desbideratzea",
  "Desviació del membre"
 ]
};
const memberModelTables=new Set(['variance_candidates','member_effects']);
function memberLabel(key){const i=locales.indexOf(window.OryviaI18n?.locale);return memberModelLabels[key][i<0?2:i]}
function isMemberModel(id,mode){return id==='orthogroup_prior_refit'&&mode==='orthogroup_member_covariance'}
const readableTable=(id,table)=>id==='external_tail_intervals'&&['selective_intervals','selection_constraints'].includes(table)||diagnosticTables.has(table)||id==='attachment_comparison'&&table==='attachment_prediction'||id==='regional_ld_sensitivity'&&panelTables.has(table)||id==='ordered_effect_filter'&&treeTables.has(table)||qcMethod(id)&&qcTables.has(table);
function diag(k){const i=locales.indexOf(window.OryviaI18n?.locale);return diagnosticLabels[k][i<0?2:i]}
function diagCell(id,table,key,val){
 if(id==='regional_ld_sensitivity'&&table==='ld_support_conflicts'){
  if(key==='constraint'&&Object.hasOwn(diagnosticLabels,val))return diag(val);
  if(key==='members'&&Array.isArray(val))return val.join(', ');
 }
 if(id==='orthogroup_prior_refit'&&memberModelTables.has(table)){
  if(typeof val==='boolean')return diag(val?'yes':'no');
  if(key==='kind'&&Object.hasOwn(memberModelLabels,val))return memberLabel(val);
 }
 if(!readableTable(id,table))return fmt(val);
 if(table==='matched_functional_units'){
  if(typeof val==='boolean')return diag(val?'yes':'no');
  if(val==null||val==='unknown'||val==='unresolved')return diag('funcUnresolved');
  if(val==='uninformative')return diag('funcUninformative');
  if(val==='retained'||val==='absent')return diag(val==='retained'?'funcPresent':'funcAbsent');
  if(key==='status'&&(val==='comparison_left'||val==='focal_left'))return diag(val);
 }
 if(table.startsWith('binary_tree_')&&typeof val==='boolean')return diag(val?'yes':'no');
 if(table==='binary_tree_scenarios'&&key==='state'&&Object.hasOwn(diagnosticLabels,val))return diag(val);
 if(table==='candidate_certificates'&&Array.isArray(val))return val.join(' … ');
 if(table==='candidate_certificates'&&typeof val==='boolean')return diag(val?'yes':'no');
 if(['closest_rivals','members','group_members','leading_variant_ids','credible_members','flipped_variants'].includes(key)&&Array.isArray(val))return val.length?val.join(', '):'—';
 if(id==='external_tail_intervals'&&key==='direction'&&Object.hasOwn(diagnosticLabels,val))return diag(val);
 if(key==='issues'&&Array.isArray(val))return val.length?val.map(k=>Object.hasOwn(diagnosticLabels,k)?diag(k):k).join('; '):'—';
 if(key==='normalized_covariance'&&Array.isArray(val)&&val.length>4)return val.length+' × '+val.length;
 if(['scope','paired_type','weighting','direction_among_identified','log10_range_status','hypothesis_kind','tail_evaluation','status','rule','segment','situation','interval_kind','error_model','root_precision_status','raw_agreement','band_direction','original_screen','selection','resolution_status','null_conditional_status','original_status','interval_status','copy_status_against_original_band','attributable_to','verification_status','method'].includes(key)&&typeof val==='string'&&Object.hasOwn(diagnosticLabels,val))return diag(val);
 if(['update_applied','observed_modified','measurement_exact','modeled','union_member','intersection_member','member'].includes(key)&&typeof val==='boolean')return diag(val?'yes':'no');
 return fmt(val);
}
function diagnosticGuide(method,names,current){
 const id=method==='synteny_retention'&&names.includes('matched_functional_units')?'matched_functional_units':method==='ordered_effect_filter'&&names.includes('binary_tree_branches')?'binary_tree_branches':method==='regional_ld_sensitivity'&&names.includes('candidate_certificates')?'candidate_certificates':method==='external_tail_intervals'&&names.includes('selective_intervals')?'selective_intervals':method==='regional_ld_sensitivity'&&names.includes('whole_region_family')?'whole_region_family':method==='attachment_comparison'&&names.includes('attachment_prediction')?'attachment_prediction':method==='ordered_effect_filter'&&names.includes('joint_tree_tip_loo')?'joint_tree_tip_loo':method==='regional_ld_sensitivity'&&names.includes('template_and_joint_family')?'template_and_joint_family':method==='regional_ld_sensitivity'&&names.includes('template_family_scores')?'template_family_scores':method==='regional_ld_sensitivity'&&names.includes('reference_panel_models')?'reference_panel_models':method==='ordered_effect_filter'&&names.includes('tree_tip_loo')?'tree_tip_loo':qcMethod(method)?['paired_calibration_contrast','independent_repeat_assessment','target_measurements','haplotype_reference_envelope','haplotype_phenotype_audit','metadata_audit'].find(n=>names.includes(n)):names.find(n=>diagnosticTables.has(n));if(!id)return '';
 const extraButton=id==='template_and_joint_family'&&names.includes('template_conditional_stability')?'<button type="button" class="button" data-ml-diagnostic-table="template_conditional_stability" aria-pressed="'+(current==='template_conditional_stability')+'">'+e(diag('template_conditional_stability'))+'</button>':'';
 const note=id==='binary_tree_branches'?'binaryRead':id==='candidate_certificates'?'certificateRead':id==='whole_region_family'?'wholeRegionRead':id==='template_and_joint_family'?'subspaceRead':id==='template_family_scores'?'templateRead':id==='attachment_prediction'?'growthRead':id==='paired_calibration_contrast'?(result()?.tables?.paired_calibration_contrast?.[0]?.variance_propagation==='exact_fixed_linear_weights'||request()?.payload?.paired_contrast?.repeat_error_covariance?'pairedRepeatHelp':'pairedHelp'):id==='independent_repeat_assessment'&&result()?.tables?.independent_repeat_assessment?.some(r=>r.error_model==='certified_bound')?'boundHelp':id==='joint_tree_tip_loo'?'jointRead':id==='reference_panel_models'?'panelRead':id==='tree_tip_loo'?'treeRead':id==='independent_repeat_assessment'?'repeatHelp':id==='metadata_audit'?'metadataHelp':id==='haplotype_phenotype_audit'?'hapPhenHelp':id==='haplotype_reference_envelope'?'hapBandHelp':id==='target_measurements'?'qcHelp':id==='variant_resolution_and_ld_qc'?'resolutionHelp':'familyHelp';
 return '<aside class="ml-table-reader"><button type="button" class="button" data-ml-diagnostic-table="'+id+'" aria-pressed="'+(current===id)+'">'+e(diag(id))+'</button>'+extraButton+'<p>'+e(id==='matched_functional_units'?sl('funcRead'):id==='selective_intervals'?t('selectRead'):diag(note))+(id==='template_and_joint_family'?' '+e(diag('subspacePrecision')):'')+'</p></aside>';
}
function diagnosticSetup(id){
 const family=id==='regional_signal_contrasts';if(!family&&id!=='regional_ld_sensitivity')return '';
 const key=family?'window_inference':'resolution_design';
 const value=family?{error_model:'gaussian_known_covariance',windows_fixed_before_scores:true,missingness_independent_of_errors:true}:{two_sided_alpha:0.05,target_power:0.8,specified_before_scores:true};
 return '<details class="ml-diagnostic-setup"><summary>'+e(diag(family?'prespecified_window_family':'minimum_abs_score_effect_at_target_power'))+'</summary><p>'+e(diag(family?'familySetup':'powerSetup'))+'</p><pre>'+e(JSON.stringify({[key]:value},null,2))+'</pre></details>';
}
function qcPopulationPanel(result){
 if(result.method_id!=='measurement_qc'||!result.tables?.target_measurements)return '';
 const handoff=result.population_handoff;
 if(!handoff?.series?.length)return '<p class="ml-note">'+e(diag('qcOld'))+'</p>';
 return '<section class="ml-settings" data-ml-qc-population><h3>'+e(diag('toPopulation'))+'</h3><label>'+e(diag('qcTrait'))+'<select data-qc-trait>'+handoff.series.map((v,i)=>'<option value="'+i+'">'+e(v.slot)+' ('+e(handoff.unit)+', n='+e(v.samples)+')</option>').join('')+'</select></label><div class="ml-actions"><button type="button" class="button" data-qc-send="original_tsv">'+e(diag('qcUseRaw'))+'</button><button type="button" class="button" data-qc-send="verified_tsv">'+e(diag('qcUseCopy'))+'</button></div><p class="ml-note" role="status" data-qc-message></p></section>';
}
function bindQcPopulation(root){
 const panel=root.querySelector('[data-ml-qc-population]');
 if(!panel)return;
 const source=result(),popup=panel.querySelector('[data-qc-trait]'),status=panel.querySelector('[data-qc-message]');
 const buttons=Array.from(panel.querySelectorAll('[data-qc-send]')),pop=window.OryviaPopulation;
 function selected(){return source.population_handoff.series[Number(popup.value)];}
 function update(){
  const row=selected();
  buttons.forEach(b=>{b.disabled=!row[b.dataset.qcSend]||!pop;});
  status.textContent=row.issue?diag(row.issue==='material_mapping_required'?'qcGroupIdentity':'qcRange'):pop?.state.files.phenotype?diag('qcReplaceCurrent'):'';
 }
 popup.addEventListener('change',update);update();
 for(const button of buttons)button.addEventListener('click',async()=>{
  if(pop.busy()){status.textContent=diag('qcBusy');return;}
  const row=selected(),kind=button.dataset.qcSend;
  const id=String(source.id||source.provenance?.input_sha256||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,64);
  const filename=(source.source_provenance?.synthetic?'example-':'')+'phenotype-qc-'+id+'-'+popup.value+'-'+(kind==='original_tsv'?'original':'verified')+'.tsv';
  const file=new File([row[kind]],filename,{type:'text/tab-separated-values;charset=utf-8'});
  popup.disabled=true;buttons.forEach(b=>{b.disabled=true;});
  try{await pop.useQcPhenotype(file,row.trait,()=>panel.isConnected&&result()===source);}
  catch(error){if(panel.isConnected){update();status.textContent=error.message;}}
  finally{if(panel.isConnected){popup.disabled=false;buttons.forEach(b=>{b.disabled=!selected()[b.dataset.qcSend];});}}
 });
}
Object.assign(L,{"gainBoundsTitle":["缺测会改变模型排名吗？","缺測會改變模型排名嗎？","Could missing outcomes change the ranking?","Les mesures manquantes peuvent-elles modifier le classement ?","¿Podrían las mediciones faltantes cambiar el orden?","Falta diren neurketek sailkapena alda dezakete?","Les mesures mancants poden canviar l’ordre?"],"gainBoundsCoverage":["已测材料 / 预登记材料","已測材料 / 預登記材料","Measured / registered materials","Matériels mesurés / enregistrés","Materiales medidos / registrados","Neurtutako / erregistratutako materialak","Materials mesurats / registrats"],"gainBoundsSupport":["预先给定的表型范围","預先給定的表現型範圍","Prespecified phenotype range","Plage phénotypique fixée à l’avance","Intervalo fenotípico predefinido","Aurrez zehaztutako fenotipo-tartea","Interval fenotípic predefinit"],"gainBoundsMeaning":["表中给出各组等权时，全部预登记材料的均方误差改善范围。正值表示候选方法的预测误差更小。","表中列出各組等權時，全部預登記材料的均方誤差改善範圍。正值表示候選方法的預測誤差較小。","Bounds on the reduction in mean squared error across all registered materials, giving each group equal weight. Positive values favour the candidate.","Les bornes décrivent la réduction de l’erreur quadratique moyenne sur tous les matériels enregistrés, à poids égal par groupe. Une valeur positive favorise le candidat.","Los límites describen la reducción del error cuadrático medio en todos los materiales registrados, con igual peso por grupo. Los valores positivos favorecen al candidato.","Mugek erregistratutako material guztien batez besteko errore koadratikoaren murrizketa adierazten dute, taldeei pisu bera emanda. Balio positiboek hautagaia hobesten dute.","Els límits descriuen la reducció de l’error quadràtic mitjà en tots els materials registrats, amb el mateix pes per grup. Els valors positius afavoreixen el candidat."],"gainBoundsCandidate":["候选方法","候選方法","Candidate","Candidat","Candidato","Hautagaia","Candidat"],"gainBoundsReference":["参照方法","參照方法","Reference","Référence","Referencia","Erreferentzia","Referència"],"gainBoundsObserved":["已测材料的改善","已測材料的改善","Gain on measured materials","Gain sur les matériels mesurés","Mejora en materiales medidos","Neurtutako materialen hobekuntza","Millora en materials mesurats"],"gainBoundsInterval":["全部材料的改善范围","全部材料的改善範圍","Gain across all materials","Gain sur tous les matériels","Mejora en todos los materiales","Material guztien hobekuntza","Millora en tots els materials"],"gainBoundsRanking":["如何解读","如何解讀","Interpretation","Interprétation","Interpretación","Interpretazioa","Interpretació"],"gainBoundsCross":["范围跨过零，缺测可能改变排名。","範圍跨過零，缺測可能改變排名。","The interval crosses zero. Missing outcomes could reverse the ranking.","L’intervalle traverse zéro. Les mesures manquantes pourraient inverser le classement.","El intervalo cruza el cero. Las mediciones faltantes podrían invertir el orden.","Tarteak zero zeharkatzen du. Falta diren neurketek sailkapena alderantzika lezakete.","L’interval travessa el zero. Les mesures mancants podrien invertir l’ordre."],"gainBoundsTie":["范围包含零，两种方法可能并列。","範圍包含零，兩種方法可能並列。","The interval includes zero. A tie is possible.","L’intervalle inclut zéro. Une égalité est possible.","El intervalo incluye cero. Es posible un empate.","Tarteak zero hartzen du. Berdinketa gerta daiteke.","L’interval inclou el zero. És possible un empat."],"gainBoundsPositive":["在给定范围内，候选方法的误差较小。","在給定範圍內，候選方法的誤差較小。","The candidate has lower error throughout the specified range.","L’erreur du candidat est plus faible sur toute la plage spécifiée.","El candidato tiene menor error en todo el intervalo especificado.","Zehaztutako tarte osoan hautagaiak errore txikiagoa du.","El candidat té menys error en tot l’interval especificat."],"gainBoundsNegative":["在给定范围内，参照方法的误差较小。","在給定範圍內，參照方法的誤差較小。","The reference has lower error throughout the specified range.","L’erreur de la référence est plus faible sur toute la plage spécifiée.","La referencia tiene menor error en todo el intervalo especificado.","Zehaztutako tarte osoan erreferentziak errore txikiagoa du.","La referència té menys error en tot l’interval especificat."],"gainBoundsHistorical":["历史均值","歷史均值","Historical mean","Moyenne historique","Media histórica","Batezbesteko historikoa","Mitjana històrica"],"gainBoundsMaterial":["同一材料的历史记录","同一材料的歷史記錄","Previous observations of the same material","Observations antérieures du même matériel","Observaciones anteriores del mismo material","Material beraren aurreko neurketak","Observacions anteriors del mateix material"]});
Object.assign(L,{"gainBoundsBasis":["范围依据","範圍依據","Source of the range","Source de la plage","Origen del intervalo","Tartearen iturria","Origen de l’interval"],"workflowHashes":["下载校验值 (SHA‑256)","下載校驗值 (SHA‑256)","Download checksums (SHA‑256)","Télécharger les sommes de contrôle (SHA‑256)","Descargar sumas de comprobación (SHA‑256)","Deskargatu kontrol-baturak (SHA‑256)","Baixa les sumes de verificació (SHA‑256)"]});
function fullCohortGainPanel(r){
 if(r.method_id!=='multiobjective_loss')return '';
 const analysis=r.analysis||r,source=analysis.provenance,limits=source?.full_cohort_gain_bounds;
 if(limits?.population!=='full_frozen_cohort'||limits.weighting!=='equal_group'||!Array.isArray(limits.comparisons)||!Array.isArray(analysis.baseline_gains))return '';
 const support=limits.outcome_support;
 if(!Number.isFinite(support?.low)||!Number.isFinite(support?.high)||support.low>support.high||typeof limits.squared_unit!=='string')return '';
 const signed=value=>value>0?'+'+fmt(value):fmt(value);
 const endpoint=(value,exact)=>{
  if(Number.isFinite(value))return {text:signed(value),sign:Math.sign(value)};
  if(typeof exact!=='string'||!/^[-]?\d+(?:\/[1-9]\d*)?$/.test(exact))return null;
  return {text:exact,sign:exact[0]==='-'?-1:exact.split('/')[0]==='0'?0:1};
 };
 const name=id=>id==='historical_mean'?t('gainBoundsHistorical'):id==='previous_material'?t('gainBoundsMaterial'):id;
 const rows=[];
 for(const item of limits.comparisons){
  if(!item||typeof item.candidate!=='string'||typeof item.reference!=='string')continue;
  const gain=analysis.baseline_gains.find(g=>g.candidate_id===item.candidate&&g.reference===item.reference);
  const low=endpoint(item.lower,item.lower_exact),high=endpoint(item.upper,item.upper_exact);
  if(!gain||!low||!high||low.sign>high.sign)continue;
  const meaning=low.sign<0&&high.sign>0?'gainBoundsCross':low.sign===0||high.sign===0?'gainBoundsTie':low.sign>0?'gainBoundsPositive':'gainBoundsNegative';
  rows.push('<tr><th scope="row">'+e(name(item.candidate))+'</th><td>'+e(name(item.reference))+'</td><td>'+e(Number.isFinite(gain.mse_gain)?signed(gain.mse_gain):'—')+'</td><td>['+e(low.text)+', '+e(high.text)+']</td><td>'+e(t(meaning))+'</td></tr>');
 }
 if(!rows.length)return '';
 const n=source.n_measured??analysis.baseline_gains[0]?.n,total=source.n_frozen??n;
 const coverage=Number.isSafeInteger(n)&&Number.isSafeInteger(total)&&total>=n&&n>=0?' · '+e(t('gainBoundsCoverage'))+' '+n+' / '+total:'';
 const unit=limits.squared_unit.replace(/\^2$/,'²');
 const heads=['gainBoundsCandidate','gainBoundsReference','gainBoundsObserved','gainBoundsInterval','gainBoundsRanking'].map((key,i)=>'<th scope="col">'+e(t(key))+(i===2||i===3?' ('+e(unit)+')':'')+'</th>').join('');
 const basis=typeof support.source==='string'&&support.source.trim()?'<p><small>'+e(t('gainBoundsBasis'))+' · '+e(support.source)+'</small></p>':'';
 return '<section class="ml-cohort-bounds" data-ml-full-cohort><h3>'+e(t('gainBoundsTitle'))+'</h3><p>'+e(t('gainBoundsMeaning'))+'</p><p>'+e(t('gainBoundsSupport'))+' ['+e(fmt(support.low))+', '+e(fmt(support.high))+'] '+e(support.unit||'')+coverage+'</p>'+basis+'<div class="ml-table" tabindex="0" role="region" aria-label="'+e(t('gainBoundsTitle'))+'"><table><thead><tr>'+heads+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div></section>';
}
Object.assign(L,{
 reviewHold:['保留现用模型','保留現用模型','Keep the current model','Conserver le modèle actuel','Conservar el modelo actual','Mantendu egungo eredua','Mantén el model actual'],
 reviewAdopt:['采用候选模型','採用候選模型','Adopt the candidate model','Adopter le modèle candidat','Adoptar el modelo candidato','Erabili hautagai den eredua','Adopta el model candidat'],
 reviewGroupGain:['各试验组的误差变化','各試驗組的誤差變化','Error change by validation group','Variation de l’erreur par groupe','Cambio del error por grupo','Errore-aldaketa taldeka','Canvi de l’error per grup'],
 reviewGainScale:['右侧表示误差降低，左侧表示误差增加。中线为零。','右側表示誤差降低，左側表示誤差增加。中線為零。','Right means lower error, left means higher error. The centre marks zero.','À droite, l’erreur diminue. À gauche, elle augmente. Le centre marque zéro.','Derecha: menor error. Izquierda: mayor error. El centro marca cero.','Eskuinean errorea txikiagoa da eta ezkerrean handiagoa. Erdikoa zero da.','A la dreta baixa l’error i a l’esquerra puja. El centre marca zero.'],
 reviewExtremes:['显示两端各四组，完整数据见下表。','顯示兩端各四組，完整資料見下表。','Showing four groups at each end. The table lists all groups.','Quatre groupes à chaque extrémité. Le tableau les présente tous.','Se muestran los cuatro grupos de cada extremo. La tabla los recoge todos.','Mutur bakoitzeko lau talde ikusgai. Taulan talde guztiak ageri dira.','Es mostren quatre grups de cada extrem. La taula els inclou tots.'],
 reviewZero:['所有组的误差相同。','所有組的誤差相同。','Errors are identical in every group.','Les erreurs sont identiques dans chaque groupe.','Los errores son iguales en todos los grupos.','Erroreak berdinak dira talde guztietan.','Els errors són iguals a tots els grups.']
});

// The server exports decimal strings beyond the exponent range of JavaScript numbers.
// Compare their decimal order before converting only the bounded visual ratio to a number.
function reviewMagnitude(token){
 const match=/^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(String(token));
 if(!match)return null;
 const digits=match[2]+(match[3]||''), first=digits.search(/[1-9]/);
 if(first<0)return {sign:0,order:0,digits:'0'};
 return {sign:match[1]==='-'?-1:1,order:match[2].length-1-first+Number(match[4]||0),digits:digits.slice(first).replace(/0+$/,'')};
}
function compareReviewMagnitude(a,b){
 if(!a.sign||!b.sign)return Number(!!a.sign)-Number(!!b.sign);
 if(a.order!==b.order)return a.order-b.order;
 return a.digits<b.digits?-1:a.digits>b.digits?1:0;
}
function reviewLossPanel(r){
 if(![reviewMethod,'normalization_review'].includes(r.method_id)||r.summary?.mode!=='evaluate')return '';
 const data=(r.tables?.confirmation_groups||[]).map(x=>({...x,mag:reviewMagnitude(x.gain)}));
 if(!data.length||data.some(x=>!x.mag))return '';
 data.sort((a,b)=>a.mag.sign-b.mag.sign||a.mag.sign*compareReviewMagnitude(a.mag,b.mag));
 const top=data.reduce((m,x)=>compareReviewMagnitude(m,x.mag)<0?x.mag:m,data[0].mag);
 const selected=data.length>8?[...data.slice(0,4),...data.slice(-4)]:data;
 const mant=x=>Number(x.digits[0]+'.'+x.digits.slice(1,16));
 const bars=selected.map(x=>{
  const v=x.mag;
  const span=v.sign?Math.min(50,50*(mant(v)/mant(top))*10**(v.order-top.order)):0;
  const numeric=String(x.gain), pretty=v.sign===0?'0':(v.sign>0?'+':'−')+(v.order>=5||v.order<=-4?(v.digits[0]+(v.digits.length>1?'.'+v.digits.slice(1,5):'')+'e'+v.order):Number(Math.abs(Number(numeric)).toPrecision(5)).toString());
  return '<li><span class="ml-review-name">'+e(x.group)+'</span><span class="ml-review-track" aria-hidden="true"><i class="'+(v.sign<0?'loss':'gain')+'" style="width:'+span+'%;"></i></span><span class="ml-review-number" title="'+e(numeric)+'">'+e(pretty)+'</span></li>';
 }).join('');
 const plan=r.receipt?.content||r.analysis?.receipt?.content||{};
 const stay=r.summary.decision==='retain',unit=plan.loss_unit||plan.rsi_receipt?.content?.loss_unit||'';
 return '<section class="ml-review-outcome" data-review-outcome><header><h3>'+e(t(stay?'reviewHold':'reviewAdopt'))+'</h3><span>'+e(r.summary.next_baseline)+'</span></header><h4>'+e(t('reviewGroupGain'))+(unit?' ('+e(unit)+')':'')+'</h4><p>'+e(t(top.sign?'reviewGainScale':'reviewZero'))+'</p><ul>'+bars+'</ul>'+(data.length>8?'<p>'+e(t('reviewExtremes'))+'</p>':'')+'</section>';
}

Object.assign(L,{
 efCI:['置信区间','信賴區間','Confidence interval','Intervalle de confiance','Intervalo de confianza','Konfiantza-tartea','Interval de confiança'],
 efSE:['标准误','標準誤','Standard error','Erreur standard','Error estándar','Errore estandarra','Error estàndard'],
 efDF:['自由度','自由度','Degrees of freedom','Degrés de liberté','Grados de libertad','Askatasun-graduak','Graus de llibertat'],
 efNullP:['零效应检验 P','零效應檢定 P','Zero-effect P value','Valeur P pour un effet nul','Valor P para efecto nulo','Efektu nulurako P balioa','Valor P per a efecte nul'],
 efEquivCI:['等效检验区间','等效檢定區間','Equivalence-test interval','Intervalle du test d’équivalence','Intervalo de la prueba de equivalencia','Baliokidetasun-probaren tartea','Interval de la prova d’equivalència']
});
function effectIntervalPanel(r){
 if(r.method_id!=='effect_relevance')return '';
 const all=r.tables?.effect_intervals||[];
 if(!all.length)return '';
 const summary=r.summary||{},unit=String(summary.unit||''),delta=summary.threshold,hasMargin=Number.isFinite(delta);
 const limit=all.reduce((x,v)=>Math.max(x,Math.abs(v.ci_low),Math.abs(v.ci_high)),hasMargin?delta:0)||1;
 const pct=value=>Math.max(0,Math.min(100,50+50*(value/limit)));
 const start=state.table==='effect_intervals'?20*state.page:0,rows=all.slice(start,start+20);
 const outcomes={above:'efAbove',below:'efBelow',within:'efWithin',unresolved:'efUnresolved',magnitude_only:'efMagnitude'};
 const n=x=>e(fmt(x)),cell=(label,value)=>'<div><dt>'+e(label)+'</dt><dd>'+value+'</dd></div>';
 const interval=(lo,hi)=>'['+n(lo)+', '+n(hi)+'] '+e(unit);
 const mass=new Map((r.tables?.posterior_regions||[]).map(z=>[z.id,z]));
 const repeats=new Map((r.tables?.replication||[]).map(z=>[z.id,z]));
 const elements=rows.map(row=>{
  const left=pct(row.ci_low),right=pct(row.ci_high),center=pct(row.estimate);
  const status=outcomes[row.conclusion]||'efUnresolved';
  const box=hasMargin?'<i class="ef-zone" style="left:'+pct(-delta)+'%;width:'+(pct(delta)-pct(-delta))+'%"></i>':'';
  const extras=[cell(t('efSE'),n(row.se)+' '+e(unit))];
  if(row.df!=null)extras.push(cell(t('efDF'),n(row.df)));
  if(Number.isFinite(row.zero_effect_p)){
   const text=row.zero_effect_p>0?n(row.zero_effect_p):Number.isFinite(row.zero_effect_log10_p)
    ?'log₁₀ P ≈ '+n(row.zero_effect_log10_p):'P &lt; 10⁻³²³';
   extras.push(cell(t('efNullP'),text));
  }
  if(Number.isFinite(row.equivalence_ci_low))extras.push(cell(n(100*summary.equivalence_interval_level)+'% '+t('efEquivCI'),interval(row.equivalence_ci_low,row.equivalence_ci_high)));
  const p=mass.get(row.id),rep=repeats.get(row.id);
  if(p)for(const [key,label] of [['below','efBelow'],['within','efWithin'],['above','efAbove']])extras.push(cell(t('efPrior')+' · '+t(label),n(100*p[key])+'%'));
  if(rep)extras.push(cell(t('efReplication'),n(rep.replication_estimate)+' '+e(unit)+' · '+e(t(outcomes[rep.replicated_conclusion]||'efUnresolved'))));
  return '<details class="ef-entry"><summary><span class="ef-id">'+e(row.id)+'</span><span class="ef-track" aria-hidden="true">'+box+'<i class="ef-zero"></i><i class="ef-ci" style="left:'+left+'%;width:'+(right-left)+'%"></i><i class="ef-point" style="left:'+center+'%"></i></span><span class="ef-value"><strong>'+n(row.estimate)+' '+e(unit)+'</strong> '+interval(row.ci_low,row.ci_high)+'</span><span class="ef-decision">'+e(t(status))+'</span></summary><dl class="ef-evidence">'+extras.join('')+'</dl></details>';
 }).join('');
 return '<figure class="ml-effect-intervals" aria-labelledby="ef-title"><figcaption><h3 id="ef-title">'+e(t('efChart'))+'</h3><div class="ef-spec"><span>'+n(100*summary.confidence)+'% '+e(t('efCI'))+'</span>'+(hasMargin?'<span>'+e(t('efMargin'))+' ±'+n(delta)+' '+e(unit)+'</span>':'')+'</div><p>'+e(t('efScaleKey'))+(hasMargin?' '+e(t('efBandKey')):'')+'</p></figcaption>'+elements+(all.length>20?'<p>'+n(start+1)+'–'+n(start+rows.length)+' / '+n(all.length)+'</p>':'')+'</figure>';
}
Object.assign(L,{
 normConfirmFile:['导入独立组实测值','匯入獨立組實測值','Import independent outcomes','Importer les valeurs de confirmation','Importar observaciones independientes','Inportatu talde berrien neurketak','Importa les observacions independents'],
 normConfirmHelp:['导入实测值后，按材料编号匹配已锁定的预测。表头','匯入實測值後，依材料編號配對已鎖定的預測。表頭','Match measurements to frozen forecasts by ID. TSV columns','Associer les mesures aux prédictions figées par identifiant. Colonnes TSV','Empareje las medidas con las predicciones fijadas por identificador. Columnas TSV','Lotu neurketak finkatutako iragarpenekin identifikatzailearen bidez. TSV zutabeak','Aparelleu les mesures amb les prediccions fixades per identificador. Columnes TSV']
});
function normalizationConfirmation(r){
 if(!['normalization_review','variance_forecast_review'].includes(r.method_id)||!r.forecast_record)return '';
 return '<section class="ml-note"><label><strong>'+e(t('normConfirmFile'))+'</strong><input type="file" data-normalization-outcomes accept=".tsv,.txt,text/tab-separated-values"></label><p>'+e(t('normConfirmHelp'))+' <code>'+(r.forecast_record.content.target==='paired_difference'?'id · y1 · y2':'id · y')+'</code></p></section>';
}
function bindNormalizationConfirmation(root){
 const chooser=root.querySelector('[data-normalization-outcomes]');
 if(!chooser)return;
 chooser.addEventListener('change',async()=>{
  const file=chooser.files[0],current=result(),id=current?.method_id;
  if(!file||!['normalization_review','variance_forecast_review'].includes(id))return;
  try{
   if(file.size>8*1024*1024)throw Error(t('normConfirmHelp'));
   const rows=reviewTsvRows(await file.text()),header=rows.shift()?.fields||[];
   const saved=current.forecast_record.content, keys=saved.target==='paired_difference'?['id','y1','y2']:['id','y'];
   if(header.length!==keys.length||!keys.every(k=>header.includes(k)))throw Error(t('normConfirmHelp')+' '+keys.join(' · '));
   const expected=new Set((id==='normalization_review'?saved.forecasts:saved.design).map(r=>r.id));
   const outcomes=rows.map(({fields,line})=>{
    if(fields.length!==keys.length)reviewProblem('rsiTsvShort',line);
    const id=fields[header.indexOf('id')];
    if(!expected.delete(id))reviewProblem('rsiTsvUnknown',line,'id',id);
    const row={id};
    keys.slice(1).forEach(k=>{const y=fields[header.indexOf(k)];reviewNumber(y,line,k,'observed',false);row[k]=y;});
    return row;
   });
   if(expected.size)reviewProblem('rsiTsvMissing',rows.length+2,'id',[...expected][0]);
   if(!chooser.isConnected||file!==chooser.files[0]||result()!==current||state.jobs[id])return;
   const next={method_id:id,synthetic:Boolean(current.source_provenance?.synthetic),config:{mode:'evaluate'},payload:{forecast_record:current.forecast_record,outcomes}};
   if(replaceRequest(id,next)){state.tab='inputs';render();document.querySelector('[data-ml-run]')?.focus({preventScroll:true});}
  }catch(err){if(chooser.isConnected){state.error=err.message;render();}}
 });
}
function outputPanel(){
 const r=result();if(!r)return '<p class="ml-note">'+t('noCurrentResults')+'</p>';
 const handoff=r.method_id==='ordered_effect_filter'&&r.execution_status==='complete'&&request()?.payload?.axis?.length>=2&&request().payload.axis.length<=128?'<button type="button" class="button" data-ml-signal-next>'+e(t('signalNext'))+' →</button>':'';const names=Object.keys(r.tables||{});if(!names.includes(state.table))state.table=qcMethod(r.method_id)&&names.includes('paired_calibration_contrast')?'paired_calibration_contrast':qcMethod(r.method_id)&&names.includes('independent_repeat_assessment')?'independent_repeat_assessment':qcMethod(r.method_id)&&names.includes('target_measurements')?'target_measurements':r.method_id==='categorical_association'&&names.includes('categorical_tests')?'categorical_tests':r.method_id==='conditional_joint'&&names.includes('final__joint_effects')?'final__joint_effects':names[0]||'';
 const rows=(r.tables?.[state.table]||[]),cols=[...new Set(rows.flatMap(Object.keys))];if(['prediction_loss_components','material_prediction_loss','paired_prediction_errors'].includes(state.table)){
 const visible=state.table==='paired_prediction_errors'?['material_id','season','paired_type','observed_raw','prediction_raw','model_loss_exact','baseline_loss_exact','excess_loss_exact','overall_weight_exact','missing_fields']:['scope','label','squared_unit','paired_materials','paired_rows','missing_rows','model_mse','baseline_mse','excess_mse','squared_bias_change','prediction_variance','negative_twice_covariance','delete_one_material_lower','delete_one_material_upper'];
 cols.splice(0,cols.length,...visible.filter(k=>cols.includes(k)));
 }if(state.table==='independent_repeat_assessment'){const priority=['block_id','slot','status','raw_agreement','band_direction','original','repeat_value','repeat_lower','repeat_upper','unit','repeat_source'];cols.sort((a,b)=>(priority.includes(a)?priority.indexOf(a):priority.length)-(priority.includes(b)?priority.indexOf(b):priority.length));}state.page=Math.max(0,Math.min(state.page,Math.ceil(rows.length/20)-1));const start=state.page*20;
 const tables=!names.length?'<dl class="ml-settings">'+Object.entries(r.summary||{}).filter(([,v])=>v==null||typeof v!=='object').map(([k,v])=>'<div><dt>'+e(k.replaceAll('_',' '))+'</dt><dd>'+e(fmt(v))+'</dd></div>').join('')+'</dl>':'<label class="ml-table-select">'+t('outputs')+'<select data-ml-table>'+names.map(n=>'<option value="'+e(n)+'" '+(n===state.table?'selected':'')+'>'+e(isMemberModel(r.method_id,r.summary?.mode)&&memberModelTables.has(n)?memberLabel(n):readableTable(r.method_id,n)?diag(n):r.method_id==='phase_order'&&signalLabels[n]?sl(n):n)+'</option>').join('')+'</select></label><div class="ml-table" '+(readableTable(r.method_id,state.table)?'data-ml-diagnostic-grid ':'')+'tabindex="0" role="region" aria-label="'+e(t('outputs'))+'"><table><thead><tr>'+cols.map(k=>'<th scope="col">'+e(isMemberModel(r.method_id,r.summary?.mode)&&memberModelTables.has(state.table)&&Object.hasOwn(memberModelLabels,k)?memberLabel(k):readableTable(r.method_id,state.table)&&Object.hasOwn(diagnosticLabels,k)?diag(k):r.method_id==='phase_order'&&signalLabels[k]?sl(k)+(['drift_rad_per_time','baseline_rad_per_time'].includes(k)?' (rad / '+r.summary.time_unit+')':''):k.replaceAll('_',' '))+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(start,start+20).map(row=>'<tr>'+cols.map(k=>'<td>'+e(diagCell(r.method_id,state.table,k,row[k]))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="ml-pagination"><span>'+rows.length+' '+t('rows')+'</span><button class="button" data-ml-page="-1" '+(start===0?'disabled':'')+'>'+t('previous')+'</button><button class="button" data-ml-page="1" '+(start+20>=rows.length?'disabled':'')+'>'+t('next')+'</button></div>';
 return (window.OryviaTraitProjectionHandoff?.render(r)||'')+normalizationConfirmation(r)+window.OryviaReferenceFilter.result(r)+qtResults(r)+effectIntervalPanel(r)+reviewLossPanel(r)+qcPopulationPanel(r)+handoff+'<div class="ml-result-head"><span class="ml-badge">'+t(r.execution_status==='partial'?'partial':'ready')+'</span>'+(r.source_provenance?.synthetic?'<span class="ml-badge">'+t('synthetic')+'</span>':'')+(r.download_url?'<a class="button" href="'+e(r.download_url)+'">'+t('download')+' ↓</a>':'')+(r.id&&r.download_url?'<a class="button" download="'+e(r.method_id)+'.json" href="/api/method-library-result/'+encodeURIComponent(r.id)+'">'+t('download')+' JSON ↓</a>':'')+'</div>'+(r.execution_status==='partial'?'<p class="ml-source-state ml-partial-result" role="status">'+e(t('partialResultNote'))+'</p>':'')+(window.OryviaPopulationFigures?.markup(r)||'')+(['cohort_meta','nested_stacking','pipeline_validation','honest_association','calibrated_prediction'].includes(r.method_id)&&window.OryviaIterativeResults?window.OryviaIterativeResults.markup(r):(window.OryviaStudyUI?.summary(r)||''))+fullCohortGainPanel(r)+(window.OryviaEvidenceDimensions?.markup(r)||'')+scientificReading(r)+diagnosticGuide(r.method_id,names,state.table)+categoricalSummary(r)+pairSummary(r)+causalSummary(r)+causeSummary(r)+(window.OryviaSignalUI?.summary(r)||'')+(window.OryviaBayesianUI?.summary(r)||'')+(window.OryviaFunctionalUI?.summary(r)||'')+(['cohort_meta','pair_identifiability','functional_evidence','bayesian_gformula','bayesian_mr_cause','spectral_signal','matched_filter','ordinal_association','hap_omnibus','phenotype_validation','gxe_mixed','generalized_kinship','variant_set','multitrait_set','pipeline_validation','nested_stacking','honest_association','calibrated_prediction','bayesian_horseshoe','sparse_calibration','regulatory_network','carrier_comparison','robust_loss','distribution_shift','diffusion_validation'].includes(r.method_id)?'<details class="ml-complete-tables"><summary>'+t('allTables')+'</summary>'+tables+'</details>':tables)+'<details><summary>'+t('inspect')+'</summary><pre>'+e(JSON.stringify(r.summary,null,2))+'</pre><code>'+e(r.provenance?.input_sha256)+'</code></details>';
}
const signalDraft=Object.create(null);
const phaseBuffers=Object.create(null),phaseMode=r=>(r?.payload?.mode||r?.config?.mode)==='coupling'?'coupling':'order';
function phaseModes(r){
 const current=(r||'phase_order' in signalDraft)?phaseMode(r):'',locked=state.busy||state.inputLoading.phase_order;
 return '<div class="ml-phase-modes"><p>'+e(sl('phaseTemplateHelp'))+'</p><div class="ml-actions" role="group" aria-label="'+e(sl('phaseTitle'))+'">'+['order','coupling'].map(mode=>'<button type="button" class="button '+(current===mode?'primary':'')+'" data-ml-phase="'+mode+'" '+(mode==='order'?'data-ml-example ':'')+'aria-pressed="'+(current===mode)+'" '+(locked?'disabled':'')+'>'+e(sl(mode==='order'?'phaseOrderMode':'phaseCouplingMode'))+'</button>').join('')+'</div><p>'+e(sl(current==='coupling'?'phaseCouplingHelp':'phaseOrderHelp'))+'</p></div>';
}
async function choosePhase(mode){
 const method='phase_order';if(state.method!==method||state.jobs[method]||state.inputLoading[method])return;
 const old=request(),oldMode=phaseMode(old);if((old||method in signalDraft)&&oldMode===mode)return;
 const token={method,epoch:state.selectionEpoch,sequence:(state.inputSequence[method]||0)+1};
 state.inputSequence[method]=token.sequence;state.inputLoading[method]=true;state.error='';render();
 try{
   const target=phaseBuffers[mode]||{req:await api('/api/method-library-example/phase_order'+(mode==='coupling'?'/coupling':''))};
   if(!ownsInput(token))return;
   if(target.req&&(target.req.method_id!==method||phaseMode(target.req)!==mode))throw Error(t('wrongMethod'));
   const saved={req:old,draft:signalDraft[method],result:state.results[method]};
   if(!replaceRequest(method,target.req))return;
   if(saved.req||saved.draft!==undefined)phaseBuffers[oldMode]=saved;
   if(target.draft!==undefined)signalDraft[method]=target.draft;
   if(target.result)state.results[method]=target.result;
 }catch(err){if(ownsInput(token))state.error=err.message}finally{finishInput(token)}
}
Object.assign(L,{
 blankDemo:["用空白样本检验弱信号","以空白樣本檢驗弱訊號","Test a weak signal against blanks","Tester un signal faible sur des témoins blancs","Contrastar una señal débil con blancos","Egiaztatu seinale ahula zuri-laginekin","Contrasta un senyal feble amb blancs"],
 blankHelp:["同一测量尺度下，把目标与独立空白样本比较。先选定模板，再检验各投影及整组模板。","在同一量測尺度下，比較目標與獨立空白樣本。先選定模板，再檢驗各投影與整組模板。","Compare the target with independent blanks on the same measurement scale. Prespecify the templates, then test each projection and the whole family.","Comparez la cible à des blancs indépendants mesurés sur la même échelle. Fixez les gabarits avant de tester les projections et leur famille.","Compare el objetivo con blancos independientes en la misma escala. Fije las plantillas antes de contrastar las proyecciones y la familia.","Alderatu helburua eta zuri-lagin independenteak eskala berean. Finkatu txantiloiak proiekzioak eta familia osoa aztertu aurretik.","Compareu l’objectiu amb blancs independents en la mateixa escala. Fixeu les plantilles abans de contrastar les projeccions i la família."],
 finiteColocDemo:["双研究 · 多信号共定位","雙研究 · 多訊號共定位","Two studies · multiple signals","Deux études · signaux multiples","Dos estudios · múltiples señales","Bi ikerketa · seinale anitz","Dos estudis · senyals múltiples"],
 finiteColocHelp:["两项独立研究各自提供有符号 z 值、LD 和效应等位基因。示例每项最多两个信号。在请求编辑器中，按零个、一个、两个直到预设上限的顺序填写各研究的计数权重。","兩項獨立研究各自提供有號 z 值、LD 與效應等位基因。範例每項最多兩個訊號。編輯請求時，依序填入每項研究從零到預設上限的數目權重。","Supply signed z scores, signed LD and effect alleles from each independent study. The example allows two signals per study. In the request editor, enter count weights from zero to each study’s prespecified upper limit.","Fournissez les scores z, le LD signé et les allèles d’effet de chaque étude indépendante. L’exemple admet deux signaux par étude. Dans la requête, indiquez les poids de zéro au maximum fixé pour chaque étude.","Indique las puntuaciones z, el LD con signo y los alelos de efecto por estudio independiente. El ejemplo admite dos señales. En la solicitud, dé los pesos desde cero hasta el máximo fijado para cada estudio.","Eman ikerketa independente bakoitzeko z puntuazioak, zeinudun LD eta efektu-aleloak. Adibidean bi seinale onartzen dira. Eskaeran, eman kopuruen pisuak zerotik ikerketa bakoitzerako finkatutako mugara.","Introduïu les puntuacions z, el LD amb signe i els al·lels d’efecte de cada estudi independent. L’exemple admet dos senyals. A la sol·licitud, indiqueu els pesos de zero al màxim fixat per a cada estudi."],
 advancedDemo:['下载扩展示例','下載擴展示例','Download extended example','Télécharger l’exemple avancé','Descargar el ejemplo avanzado','Deskargatu adibide aurreratua','Baixa l’exemple avançat'],
 growthDemo:["拟合择优／均匀混合规则","擬合擇優／均勻混合規則","Fit mixed attachment rules","Ajuster un mélange de règles","Ajustar una mezcla de reglas","Doitu lotura-arauen nahasketa","Ajusta una mescla de regles"],
 growthRead:["用早期到达事件估计“按节点度数选择”和“均匀选择”的混合权重。然后在后续已知到达事件中逐次预测连接目标，与两种规则分别比较；并不预测整张未来网络。","以早期到達事件估計「依節點度數選擇」與「均勻選擇」的混合權重，再於後續已知事件逐次預測連接目標並與兩種規則比較，並非預測整張未來網路。","Fit the mix of degree-based and uniform attachment on early arrivals. Score the next target choices, given the observed arrivals and past choices, against both simple rules. This does not forecast the whole future graph.","Estimez le mélange entre degré et choix uniforme sur les premières arrivées. Comparez les prédictions des cibles suivantes aux deux règles simples, en conditionnant sur les arrivées observées ; le graphe futur entier n’est pas prédit.","Estime la mezcla de elección por grado y uniforme en las primeras llegadas. Compare las predicciones de los objetivos siguientes con las dos reglas, dadas las llegadas observadas; no se predice toda la red futura.","Doitu graduaren araberako eta ausazko hautaketen nahasketa hasierako gertaeretan. Alderatu ondorengo helburuen iragarpena bi arauekin, ikusitako gertaerak kontuan hartuta. Ez da etorkizuneko sare osoa iragartzen.","Estimeu la mescla de selecció per grau i uniforme en les primeres arribades. Compareu les prediccions dels objectius següents amb les dues regles, condicionades a les arribades observades; no es prediu tota la xarxa futura."],
 linearDemo:['线性位置或时间','線性位置或時間','Positions or time points','Positions ou dates','Posiciones o tiempos','Posizioak edo denbora-puntuak','Posicions o temps'],
 treeDemo:['已知系统树','已知系統樹','Known phylogenetic tree','Arbre phylogénétique connu','Árbol filogenético conocido','Zuhaitz filogenetiko ezaguna','Arbre filogenètic conegut'],
 treeHelp:['输入已经确定的亲缘树、枝长和测量值。计算沿树的分支进行；材料的表格行序不代表进化顺序。','輸入已確定的親緣樹、枝長和測量值。計算沿樹的分支進行；材料的表格列序不代表演化先後。','Supply a known phylogenetic tree, its branch lengths and the observations. The calculation follows branches; the order of samples in the table does not define ancestry.','Fournissez un arbre phylogénétique connu, ses longueurs de branches et les mesures. Le calcul suit les branches ; l’ordre des échantillons dans le tableau ne définit pas leur ascendance.','Indique un árbol conocido, las longitudes de sus ramas y las mediciones. El cálculo sigue las ramas; el orden de las muestras en la tabla no define su ascendencia.','Eman ezaguna den zuhaitz filogenetikoa, adarren luzerak eta neurketak. Kalkuluak adarrei jarraitzen deutse; taulako laginen ordenak ez dau ahaidetasuna adierazten.','Indiqueu un arbre conegut, les longituds de les branques i les mesures. El càlcul segueix les branques; l’ordre de les mostres a la taula no defineix l’ascendència.'],
 scanDemo:['扫描共线区块的保留差异','掃描共線區塊的保留差異','Regional retention scan','Analyse régionale de rétention','Barrido regional de retención','Eskualdeko atxikipenaren azterketa','Anàlisi regional de retenció'],
 ldDemo:['用无信号区段校准','用無訊號區段校準','External null-block calibration','Calibration sur blocs nuls externes','Calibración con bloques nulos externos','Kanpoko bloke nuluen kalibrazioa','Calibratge amb blocs nuls externs'],
 sparseDemo:['按区块选择惩罚强度','按區塊選擇懲罰強度','Penalty selection on training folds','Sélection de la pénalité sur plis d’entraînement','Selección de penalización en pliegues de entrenamiento','Penalizazioa entrenamendu-multzoetan hautatu','Selecció de la penalització amb plecs d’entrenament'],
 signalEdit:['编辑输入和参数','編輯輸入及參數','Edit input and settings','Modifier les données et paramètres','Editar datos y ajustes','Editatu datuak eta ezarpenak','Edita les dades i els paràmetres'],
 signalApply:['使用此输入','使用此輸入','Use this input','Utiliser ces données','Usar estos datos','Erabili datu hauek','Utilitza aquestes dades'],
 signalNext:['对比相邻区段','比較相鄰區段','Compare adjacent regions','Comparer des régions voisines','Comparar regiones contiguas','Alderatu ondoko eskualdeak','Compara regions adjacents']
});
function fieldCheckForm(){
 return '<details class="ml-transfer"><summary>'+e(diag('fieldCheckTitle'))+'</summary><p>'+e(diag('fieldCheckHelp'))+'</p><form data-ml-field-check-form>'+
 '<label>'+e(diag('fieldCheckRefs'))+'<code>material_id · source_cm · target_cm</code><input type="file" accept=".tsv,.txt" required name="references"></label>'+
 '<label>'+e(diag('fieldCheckPred'))+'<code>material_id · prediction_cm</code><input type="file" accept=".tsv,.txt" required name="predictions"></label>'+
 '<button type="submit" class="button">'+e(diag('fieldCheckGet'))+'</button><output aria-live="polite"></output></form></details>';
}
function frozenLossImport(r){
 if(r?.config?.mode!=='frozen_prediction_loss')return '';
 const fields=['unit','predictor_source','training_mean_source','evaluation_source'].map(k=>'<label>'+e(diag(k))+'<input type="text" maxlength="320" required data-ml-loss-source="'+k+'"></label>').join('');
 return fieldCheckForm()+'<details class="ml-transfer"><summary>'+e(diag('frozenImport'))+'</summary><p><code>material_id · season · observed · prediction · training_mean</code></p><form data-ml-loss-import>'+fields+'<input type="file" required accept=".tsv,.txt" aria-label="TSV"><button type="submit" class="button">'+e(diag('frozenImport'))+'</button></form></details>';
}
Object.assign(L,{
 "bridgeTitle": [
  "两平台分型一致性",
  "兩平台分型一致性",
  "Cross-platform genotype agreement",
  "Concordance entre plateformes",
  "Concordancia entre plataformas",
  "Plataformen arteko genotipo-adostasuna",
  "Concordança entre plataformes"
 ],
 "bridgeIntro": [
  "用两种平台测过的同一批材料，找出难以重复的位点。先查看一致率，再决定是否导出给固定参考轴投影用的副本。",
  "用兩種平台測過的同一批材料，找出難以重複的基因座。先查看一致率，再決定是否匯出供固定參考軸投影使用的副本。",
  "Use repeat assays of the same samples to identify unreliable markers. Review agreement before exporting a copy for projection on fixed reference axes.",
  "Repérez les marqueurs peu reproductibles sur les mêmes échantillons avant de projeter une copie sur des axes fixes.",
  "Identifique marcadores poco reproducibles en las mismas muestras antes de proyectar una copia sobre ejes fijos.",
  "Lagin berdinen neurketekin identifikatu markatzaile errepikaezinak, eta aztertu adostasuna ardatz finkoetara proiektatu aurretik.",
  "Identifiqueu marcadors poc reproduïbles en les mateixes mostres abans de projectar una còpia sobre eixos fixos."
 ],
 "bridgeBasis": [
  "参考基因组版本",
  "參考基因體版本",
  "Genome assembly",
  "Assemblage du génome",
  "Ensamblaje del genoma",
  "Genomaren muntaketa",
  "Assemblatge del genoma"
 ],
 "bridgeMap": [
  "共用位点表",
  "共用基因座表",
  "Shared variant map",
  "Carte commune des variants",
  "Mapa común de variantes",
  "Aldaeren mapa partekatua",
  "Mapa comú de variants"
 ],
 "bridgeRef": [
  "参考平台 · 训练材料",
  "參考平台 · 訓練材料",
  "Reference assay · training samples",
  "Plateforme de référence · entraînement",
  "Plataforma de referencia · entrenamiento",
  "Erreferentziako plataforma · entrenamendua",
  "Plataforma de referència · entrenament"
 ],
 "bridgePair": [
  "目标平台 · 同一批训练材料",
  "目標平台 · 同一批訓練材料",
  "Target assay · same training samples",
  "Plateforme cible · mêmes échantillons",
  "Plataforma de destino · mismas muestras",
  "Helburuko plataforma · lagin berak",
  "Plataforma de destinació · mateixes mostres"
 ],
 "bridgeTarget": [
  "目标平台 · 新材料",
  "目標平台 · 新材料",
  "Target assay · new samples",
  "Plateforme cible · nouveaux échantillons",
  "Plataforma de destino · muestras nuevas",
  "Helburuko plataforma · lagin berriak",
  "Plataforma de destinació · mostres noves"
 ],
 "bridgeRule": [
  "三张剂量表的列须按同一参考版本、位置和 ALT 等位基因对齐。每个位点至少有 50 对有效分型，且完全相同的比例达到 95%，才计入投影副本。",
  "三張劑量表須按同一參考版本、位置與 ALT 等位基因對齊。每個基因座至少有 50 對有效分型且一致率達 95%，才計入投影副本。",
  "Align all dosage columns to the same assembly, position and ALT allele. The projection copy retains loci with ≥50 paired calls and ≥95% exact agreement.",
  "Alignez les colonnes sur le même assemblage, la même position et le même allèle ALT. La copie retient les loci avec ≥50 paires et ≥95 % d’accord.",
  "Alinee las columnas por ensamblaje, posición y alelo ALT. La copia conserva loci con ≥50 pares y ≥95 % de concordancia.",
  "Lerrokatu zutabeak muntaketa, posizio eta ALT alelo berera. Kopian gutxienez 50 pare eta %95eko adostasuna duten locusak gordetzen dira.",
  "Alineeu les columnes per assemblatge, posició i al·lel ALT. La còpia conserva loci amb ≥50 parells i ≥95 % de concordança."
 ],
 "bridgeCheck": [
  "计算位点一致率",
  "計算基因座一致率",
  "Check marker agreement",
  "Calculer la concordance",
  "Calcular concordancia",
  "Kalkulatu adostasuna",
  "Calcula la concordança"
 ],
 "bridgeReport": [
  "下载逐位点报告",
  "下載逐基因座報告",
  "Download marker report",
  "Télécharger le rapport",
  "Descargar informe",
  "Deskargatu txostena",
  "Descarrega l’informe"
 ],
 "bridgeCopy": [
  "导出投影用副本",
  "匯出投影用副本",
  "Export masked target copy",
  "Exporter la copie masquée",
  "Exportar copia enmascarada",
  "Esportatu kopia maskaratua",
  "Exporta la còpia emmascarada"
 ],
 "bridgeKept": [
  "保留位点",
  "保留基因座",
  "Markers retained",
  "Marqueurs retenus",
  "Marcadores conservados",
  "Atxikitako markatzaileak",
  "Marcadors conservats"
 ],
 "bridgeBad": [
  "请核对表头、基因组坐标、非回文双等位位点及 0/1/2 分型。两套训练表须含相同材料，目标材料须单独提供。",
  "請核對表頭、基因組座標、非回文雙等位基因座與 0/1/2 分型。兩套訓練表須含相同材料，目標材料須獨立。",
  "Check headers, coordinates, non-palindromic biallelic loci and 0/1/2 hard calls. Pair identical training IDs and use disjoint target IDs.",
  "Vérifiez les en-têtes, les coordonnées, les allèles et les appels 0/1/2. Appariez les identifiants d’entraînement et séparez les cibles.",
  "Revise cabeceras, coordenadas, alelos y genotipos 0/1/2. Empareje las muestras de entrenamiento y separe las de destino.",
  "Egiaztatu goiburuak, koordenatuak, aleloak eta 0/1/2 genotipoak. Parekatu entrenamenduko IDak eta bereizi helburukoak.",
  "Reviseu capçaleres, coordenades, al·lels i genotips 0/1/2. Aparelleu les mostres d’entrenament i separeu les de destinació."
 ]
});
Object.assign(L,{"bridgeCaveat":["验证对象为水稻 44K 与 HDRA 芯片的前两个主成分。稀少亚群请单独核对留出材料的误差，尤其是芳香稻。","驗證對象為水稻 44K 與 HDRA 晶片的前兩個主成分。稀少亞群請單獨核對留出材料的誤差，尤其是芳香稻。","Validated on the first two rice 44K/HDRA principal components. Check held-out error within rare subgroups, especially aromatic rice.","Validé sur les deux premières composantes des puces de riz 44K/HDRA. Vérifiez l’erreur sur les sous-groupes rares, notamment les riz aromatiques.","Validado en los dos primeros componentes de arroz 44K/HDRA. Compruebe el error en subgrupos poco frecuentes, especialmente arroz aromático.","Arrozaren 44K/HDRA txipetako lehen bi osagaietan balioztatua. Egiaztatu aparteko laginetako errorea azpitalde urrietan, bereziki arroz aromatikoan.","Validat en els dos primers components de l’arròs 44K/HDRA. Comproveu l’error en subgrups poc freqüents, sobretot l’arròs aromàtic."],"bridgeFormat":["剂量取值为 0、1、2，缺失填 NA。","劑量取值為 0、1、2，缺失填 NA。","Use 0, 1 or 2 copies of ALT and NA for missing calls.","Saisissez 0, 1 ou 2 copies de ALT et NA pour une donnée manquante.","Use 0, 1 o 2 copias de ALT y NA para datos faltantes.","Erabili ALT aleloaren 0, 1 edo 2 kopia, eta NA falta diren datuetarako.","Feu servir 0, 1 o 2 còpies d’ALT i NA per als valors mancants."]});
Object.assign(L,{"bridgeLimit":["每张表解压后最多 32 MiB。更大的表可用 Linux 流程。","每張表解壓後最多 32 MiB。更大的表可用 Linux 流程。","Each table must fit in 32 MiB after decompression. Use the Linux workflow for larger files.","Chaque table décompressée est limitée à 32 Mio. Utilisez le flux Linux pour les tables plus grandes.","Cada tabla descomprimida admite hasta 32 MiB. Use el flujo Linux para tablas mayores.","Taula bakoitzak gehienez 32 MiB izan ditzake deskonprimituta. Erabili Linux fitxategi handiagoetarako.","Cada taula descomprimida admet fins a 32 MiB. Feu servir el flux Linux per a taules més grans."],"bridgeIdentity":["两个训练表必须包含相同的材料编号；新材料不能出现在训练表中。","兩個訓練表須含相同材料編號，新材料不可出現在訓練表中。","Training tables must contain the same sample IDs. Target IDs must be new.","Les deux tables d’entraînement doivent avoir les mêmes identifiants. Les cibles doivent être distinctes.","Las tablas de entrenamiento deben contener los mismos identificadores. Los de destino deben ser nuevos.","Entrenamendu-taulek lagin-ID berak behar dituzte. Helburuko IDek berriak izan behar dute.","Les taules d’entrenament han de compartir els identificadors. Els de destinació han de ser nous."],"bridgeHeaders":["剂量表首列为 sample_id，其余列须与共用位点表同序。请检查重复编号和行列数。","劑量表首欄為 sample_id，其餘欄須與基因座表同序。請檢查重複編號與列數。","Start dosage tables with sample_id, then all markers in map order. Check duplicate IDs and row lengths.","Commencez par sample_id, puis les marqueurs dans l’ordre de la carte. Vérifiez les doublons et la longueur des lignes.","Use sample_id y después los marcadores en el orden del mapa. Revise duplicados y longitudes de fila.","Hasi sample_id zutabearekin eta jarri markatzaileak mapako ordenan. Egiaztatu ID bikoiztuak eta errenkaden luzera.","Comenceu amb sample_id i ordeneu els marcadors segons el mapa. Reviseu els duplicats i la longitud de les files."]});
Object.assign(L, {"bridgeSubgroupUse":["小亚群请在独立留出的同组材料上比较原始与掩蔽投影。只有群体中心变准、个体误差仍大时，个体分析沿用原值。", "小亞群請在獨立留出的同組材料上比較原始與掩蔽投影。若僅族群中心變準，個體分析沿用原值。", "Compare raw and masked projections on held-out members of each subgroup. If only its centre improves, keep raw values for individual analyses.", "Comparez les projections brutes et masquées sur des individus réservés dans chaque sous-groupe. Si seul le centre s’améliore, gardez les valeurs brutes pour les individus.", "Compare las proyecciones originales y enmascaradas en individuos reservados de cada subgrupo. Si solo mejora el centro, conserve los valores originales para los individuos.", "Azpitalde bakoitzean, alderatu proiekzio gordinak eta maskaratuak bereizitako banakoetan. Zentroa bakarrik hobetzen bada, erabili jatorrizko balioak banakoetarako.", "Compareu les projeccions originals i emmascarades en individus reservats de cada subgrup. Si només millora el centre, conserveu els valors originals per als individus."]});
Object.assign(L, {
 prDeclared: ["参考轴来源：两张表声明的 axis_id 一致","參考軸來源：兩張表聲明的 axis_id 一致","Axis source: matching IDs declared in both tables","Référence : identifiants concordants dans les deux tables","Referencia: identificadores coincidentes en las dos tablas","Erreferentzia: bi taulek adierazitako IDak bat datoz","Referència: els identificadors declarats a les dues taules coincideixen"],
 prVerified: ["参考轴来源：已核对原生投影回执","參考軸來源：已核對原生投影回執","Axis source: matching native projection receipts","Référence : justificatifs des projections concordants","Referencia: registros originales de proyección concordantes","Erreferentzia: jatorrizko proiekzioen egiaztagiriak bat datoz","Referència: els registres originals de projecció coincideixen"],
 prTitle: ["小亚群投影核验","小亞群投影核驗","Review subgroup projections","Évaluer les projections par sous-groupe","Evaluar proyecciones por subgrupo","Azpitaldeen proiekzioak aztertu","Avalua les projeccions per subgrup"],
 prIntro: ["用独立留出的双平台材料，比较原始投影与掩蔽位点后的投影。先查看各组误差，再决定是否导出新坐标。","用獨立留出的雙平台材料，比較原始投影與遮蔽基因座後的投影。先查看各組誤差，再決定是否匯出新座標。","Use held-out samples measured on both platforms to compare raw and masked projections. Review each group before exporting coordinates.","Comparez les projections brutes et masquées sur des échantillons réservés mesurés sur les deux plateformes, puis examinez chaque groupe avant l’export.","Compare las proyecciones originales y enmascaradas en muestras reservadas medidas en ambas plataformas. Revise cada grupo antes de exportar.","Alderatu proiekzio gordinak eta maskaratuak bi plataformetan neurtutako lagin erreserbatuetan. Aztertu talde bakoitza koordenatuak esportatu aurretik.","Compareu les projeccions originals i emmascarades en mostres reservades mesurades a totes dues plataformes. Reviseu cada grup abans d’exportar."],
 prGroups: ["预先指定的亚群（每行一个）","預先指定的亞群（每行一個）","Prespecified groups (one per line)","Sous-groupes prédéfinis (un par ligne)","Subgrupos predefinidos (uno por línea)","Aldez aurretik zehaztutako taldeak (bat lerroko)","Subgrups predefinits (un per línia)"],
 prCal: ["留出校准材料 · 双平台坐标","留出校準材料 · 雙平台座標","Held-out calibration · paired coordinates","Échantillons réservés · coordonnées appariées","Calibración reservada · coordenadas pareadas","Kalibrazio-lagin erreserbatuak · parekatutako koordenatuak","Calibratge reservat · coordenades aparellades"],
 prTarget: ["新材料 · 待评估坐标","新材料 · 待評估座標","New samples · coordinates to assess","Nouveaux échantillons · coordonnées à évaluer","Muestras nuevas · coordenadas a evaluar","Lagin berriak · aztertzeko koordenatuak","Mostres noves · coordenades per avaluar"],
 prReceipts: ["原生投影回执（可选，多选 JSON）","原生投影回執（選填，可複選 JSON）","Native projection receipts (optional JSON files)","Justificatifs des projections d’origine (JSON facultatifs)","Registros originales de proyección (archivos JSON opcionales)","Jatorrizko proiekzioen egiaztagiriak (aukerako JSON fitxategiak)","Registres originals de projecció (fitxers JSON opcionals)"],
 prFormat: ["坐标文件格式与参考轴","座標檔案格式與參考軸","Coordinate files and reference axes","Fichiers de coordonnées et axes de référence","Archivos de coordenadas y ejes de referencia","Koordenatu-fitxategiak eta erreferentzia-ardatzak","Fitxers de coordenades i eixos de referència"],
 prAxis: ["两表使用同一冻结参考投影的 axis_id。若表中无此字段，选择上游各投影的 gwas.json 回执。校准材料应独立于位点筛选及参考轴拟合；新材料不能出现在校准表中。每张 TSV 解压后最多 4 MiB。","兩表使用同一凍結參考投影的 axis_id。若無此欄位，選擇上游各投影的 gwas.json 回執。校準材料應獨立於基因座篩選及參考軸擬合；新材料不可出現在校準表。每張 TSV 解壓後最多 4 MiB。","Both tables must use the same frozen reference axis_id. If absent, select the upstream gwas.json receipts. Reserve calibration samples before marker selection and axis fitting. New samples must be disjoint. Limit 4 MiB per uncompressed TSV.","Utilisez le même axis_id de référence figée dans les deux tables. Sinon, fournissez les fichiers gwas.json d’origine. Réservez les échantillons de calibration avant la sélection des marqueurs et l’ajustement des axes. Les cibles doivent être distinctes. Limite de 4 Mio par TSV décompressé.","Use el mismo axis_id de referencia fija en las dos tablas. Si falta, seleccione los gwas.json originales. Reserve las muestras de calibración antes de elegir marcadores y ajustar ejes; las nuevas deben ser distintas. Máximo 4 MiB por TSV descomprimido.","Bi tauletan erabili erreferentzia finkoaren axis_id bera. Falta bada, hautatu jatorrizko gwas.json fitxategiak. Gorde kalibrazio-laginak markatzaileak aukeratu eta ardatzak doitu aurretik. Lagin berriek desberdinak izan behar dute. Gehienez 4 MiB deskonprimitutako TSV bakoitzeko.","Feu servir el mateix axis_id de referència fixa a les dues taules. Si falta, trieu els gwas.json originals. Reserveu les mostres de calibratge abans de seleccionar marcadors i ajustar eixos; les noves han de ser diferents. Màxim 4 MiB per TSV descomprimit."],
 prRun: ["比较亚群误差","比較亞群誤差","Compare subgroup errors","Comparer les erreurs par groupe","Comparar errores por subgrupo","Konparatu azpitaldeen erroreak","Compara els errors per subgrup"],
 prReport: ["下载核验报告","下載核驗報告","Download review","Télécharger le rapport","Descargar el informe","Deskargatu txostena","Descarrega l’informe"],
 prExport: ["导出所选坐标副本","匯出所選座標副本","Export selected coordinates","Exporter les coordonnées retenues","Exportar las coordenadas elegidas","Esportatu hautatutako koordenatuak","Exporta les coordenades escollides"],
 prN: ["校准数","校準數","Calibration n","Effectif","Muestras","Laginak","Mostres"],
 prChoice: ["建议","建議","Recommendation","Choix proposé","Recomendación","Gomendioa","Recomanació"],
 prRaw: ["保留原始投影","保留原始投影","Keep raw","Garder la projection brute","Conservar la original","Mantendu jatorrizkoa","Conserva l’original"],
 prMasked: ["采用掩蔽投影","採用遮蔽投影","Use masked","Utiliser la projection masquée","Usar la enmascarada","Erabili maskaratua","Utilitza l’emmascarada"],
 prGain: ["平均平方误差减少量","平均平方誤差減少量","Mean squared error reduction","Réduction de l’erreur quadratique moyenne","Reducción del error cuadrático medio","Batez besteko errore koadratikoaren murrizketa","Reducció de l’error quadràtic mitjà"],
 prInvalid: ["请核对表头、坐标数值、样本编号、预设亚群及冻结参考轴。","請核對表頭、座標數值、樣本編號、預設亞群及凍結參考軸。","Check the headers, coordinates, sample IDs, group list and frozen reference axes.","Vérifiez les en-têtes, coordonnées, identifiants, groupes et axes de référence.","Revise las cabeceras, coordenadas, muestras, grupos y ejes de referencia.","Egiaztatu goiburuak, koordenatuak, lagin-IDak, taldeak eta erreferentzia-ardatzak.","Reviseu les capçaleres, coordenades, mostres, grups i eixos de referència."],
 prLarge: ["坐标 TSV 解压后每表最多 4 MiB，回执文件合计最多 2 MiB。","座標 TSV 解壓後每表最多 4 MiB，回執檔案合計最多 2 MiB。","Limit each uncompressed TSV to 4 MiB and all receipts together to 2 MiB.","Maximum de 4 Mio par TSV décompressé et 2 Mio au total pour les justificatifs.","Máximo 4 MiB por TSV descomprimido y 2 MiB en total para los registros.","Gehienez 4 MiB deskonprimitutako TSV bakoitzeko eta 2 MiB egiaztagiri guztientzat.","Màxim 4 MiB per TSV descomprimit i 2 MiB en total per als registres."],
 prWait: ["正在核对坐标…","正在核對座標…","Checking coordinates…","Vérification des coordonnées…","Comprobando las coordenadas…","Koordenatuak egiaztatzen…","S’estan comprovant les coordenades…"],
 prGroup: ["亚群","亞群","Group","Sous-groupe","Subgrupo","Azpitaldea","Subgrup"],
 prDone: ["已生成新坐标副本","已產生新座標副本","Coordinate copy exported","Copie des coordonnées exportée","Copia de coordenadas exportada","Koordenatuen kopia esportatu da","S’ha exportat la còpia de coordenades"],
 prRule: ["仅当该组改善超过一个标准误且校正后的单侧符号检验 p ≤ 0.05，才建议采用掩蔽坐标。未经登记的目标亚群保留原坐标。","僅當改善超過一個標準誤且校正後單側符號檢驗 p ≤ 0.05，才建議採用遮蔽座標。未登記的目標亞群保留原座標。","Recommend masked coordinates only when the gain exceeds one standard error and the Holm-adjusted one-sided sign test gives p ≤ 0.05. Unlisted target groups keep raw coordinates.","La projection masquée est proposée si le gain dépasse une erreur type (SE) et si le test des signes unilatéral ajusté par Holm donne p ≤ 0,05. Les groupes cibles non déclarés gardent leurs coordonnées brutes.","Se recomienda enmascarar si la ganancia supera un error estándar y la prueba unilateral de signos ajustada por Holm da p ≤ 0,05. Los grupos no declarados conservan las coordenadas originales.","Maskaratutako koordenatuak gomendatzeko, hobekuntzak errore estandar bat gainditu behar du, eta Holm bidez doitutako alde bakarreko zeinu-testaren p balioak ≤ 0,05 izan behar du. Zerrendatik kanpoko taldeek jatorrizko balioak gordetzen dituzte.","Es recomana la projecció emmascarada quan el guany supera un error estàndard i la prova unilateral dels signes ajustada per Holm dona p ≤ 0,05. Els grups no declarats conserven les coordenades originals."],
 prErrAxis: ["两张表与所有回执须使用同一冻结参考轴；请检查 axis_id 和 gwas.json。","兩張表及所有回執須使用相同的凍結參考軸；請檢查 axis_id 與 gwas.json。","Both tables and all receipts must share the same frozen reference. Verify axis_id and gwas.json.","Les tables et les justificatifs doivent partager la même référence figée. Vérifiez axis_id et gwas.json.","Las tablas y registros deben usar la misma referencia fija. Revise axis_id y gwas.json.","Taulek eta egiaztagiriek erreferentzia finko bera behar dute. Egiaztatu axis_id eta gwas.json.","Les taules i els registres han d’utilitzar la mateixa referència fixa. Reviseu axis_id i gwas.json."],
 prErrSample: ["校准材料与新材料须互不重复，每张表内的 sample_id 也须唯一。","校準與新材料須無重疊，每張表內的 sample_id 也須唯一。","Calibration and new samples must be disjoint. Each sample_id must be unique.","Les échantillons de calibration et les cibles doivent être distincts. Chaque sample_id doit être unique.","Las muestras de calibración y de destino deben ser distintas. Cada sample_id debe ser único.","Kalibrazio-laginek eta lagin berriek desberdinak izan behar dute. sample_id bakoitzak bakarra izan behar du.","Les mostres de calibratge i les noves han de ser diferents. Cada sample_id ha de ser únic."],
});
function projectionReviewPanel(){
 const label=(name,key,extra='')=>'<label>'+e(t(key))+'<input type="file" name="'+name+'" '+extra+'></label>';
 const fmt=['sample_id','group','axis_id'];
 const pc=['raw_PC1','raw_PC2','masked_PC1','masked_PC2'];
 return '<details class="ml-transfer ml-projection-review"><summary>'+e(t('prTitle'))+'</summary><p>'+e(t('prIntro'))+'</p><form data-projection-review><div class="ml-bridge-inputs">'+
  label('calibration','prCal','required accept=".tsv,.txt,.gz"')+label('target','prTarget','required accept=".tsv,.txt,.gz"')+
  '<label>'+e(t('prGroups'))+'<textarea name="groups" rows="2" required spellcheck="false"></textarea></label>'+label('receipts','prReceipts','multiple accept=".json"')+'</div>'+
  '<details class="ml-projection-format"><summary>'+e(t('prFormat'))+'</summary><p>'+e(t('prAxis'))+'</p>'+
  [[t('prCal'),[...fmt,'ref_PC1','ref_PC2',...pc]],[t('prTarget'),[...fmt,...pc]]].map(([name,cols])=>'<p>'+e(name)+'<br><code>'+e(cols.join(' · '))+'</code></p>').join('')+'</details>'+
  '<div class="ml-bridge-actions"><button class="button" type="submit">'+e(t('prRun'))+'</button><button class="button" type="button" data-pr-report hidden>'+e(t('prReport'))+'</button><button class="button" type="button" data-pr-export hidden>'+e(t('prExport'))+'</button></div>'+
  '<output aria-live="polite"></output><div data-pr-results></div><p class="ml-bridge-scope">'+e(t('prRule'))+'</p></form></details>';
}
function bindProjectionReview(root){
 const form=root.querySelector('[data-projection-review]');
 if(!form)return;
 const output=form.querySelector('output'), results=form.querySelector('[data-pr-results]');
 const submit=form.querySelector('[type=submit]'), reportButton=form.querySelector('[data-pr-report]'), exportButton=form.querySelector('[data-pr-export]');
 let revision=0, report=null, request=null;
 function reset(){
  revision++;report=request=null;output.textContent='';results.replaceChildren();
  reportButton.hidden=exportButton.hidden=true;submit.disabled=exportButton.disabled=false;
 }
 const current=run=>run===revision&&form.isConnected;
 const problem=err=>{
  const msg=String(err?.message||err);
  if(/large|exceeds|limit|too big/i.test(msg))return t('prLarge');
  if(/duplicate.*sample ID|duplicate target|overlap/i.test(msg))return t('prErrSample');
  if(/axis|axes|receipt|reference model|sha256/i.test(msg))return t('prErrAxis');
  return t('prInvalid');
 };
 function show(data){
  const rows=Object.entries(data.groups);
  const keys=['prGroup','prN','prGain','prChoice'];
  const cell=(key,text,full='')=>'<td data-label="'+e(t(key))+'"><span'+(full?' title="'+e(full)+'"':'')+'>'+e(text)+'</span></td>';
  const displayGain=token=>{
   if(token==null)return '—';
   const approximate=Number(token);
   if(!Number.isFinite(approximate)||approximate===0)return token;
   return window.OryviaNumbers.scientific(approximate,3);
  };
  results.innerHTML='<table><thead><tr>'+keys.map(k=>'<th scope="col">'+e(t(k))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([group,r])=>'<tr><th scope="row">'+e(group)+'</th>'+cell('prN',r.n)+cell('prGain',displayGain(r.mean_squared_error_gain),r.mean_squared_error_gain)+cell('prChoice',t(r.choice==='masked'?'prMasked':'prRaw'))+'</tr>').join('')+'</tbody></table>';
 }
 form.addEventListener('input',reset);
 form.addEventListener('submit',async ev=>{
  ev.preventDefault();reset();const run=revision;submit.disabled=true;output.textContent=t('prWait');
  try{
   const {readTable}=await import('/paired_platform_qc.js');
   const [calibration_tsv,target_tsv]=await Promise.all(['calibration','target'].map(k=>readTable(form.elements[k].files[0],4*1024*1024)));
   const groups=form.elements.groups.value.split(/\r?\n/).map(k=>k.trim()).filter(Boolean);
   const files=Array.from(form.elements.receipts.files);
   if(files.reduce((n,f)=>n+f.size,0)>2*1024*1024)throw Error('large');
   const payload={groups,calibration_tsv,target_tsv};
   if(files.length)payload.axis_receipts=await Promise.all(files.map(async file=>JSON.parse((await file.text()).replace(/^\uFEFF/,''))));
   if(!current(run))return;
   const answer=await api('/api/method-library-projection-review',payload);
   if(!current(run))return;
   request=payload;report=answer.projection_review;show(report);
   output.textContent=t('prN')+' '+report.calibration_samples+' · '+t('prTarget')+' '+report.target_samples+' · '+t(answer.summary.axis_evidence==='native_receipts'?'prVerified':'prDeclared');
   reportButton.hidden=exportButton.hidden=false;
  }catch(err){if(current(run))output.textContent=problem(err);}
  finally{if(current(run))submit.disabled=false;}
 });
 reportButton.addEventListener('click',()=>{if(report)save(report,'subgroup_projection_review.json');});
 exportButton.addEventListener('click',async()=>{
  if(!request)return;
  const run=revision;exportButton.disabled=true;output.textContent=t('prWait');
  try{
   const answer=await api('/api/method-library-projection-review',{...request,apply:true});
   if(!current(run))return;
   save(answer.tables.derived_projection_coordinates,'subgroup_projection_coordinates.json');
   output.textContent=t('prDone');
  }catch(err){if(current(run))output.textContent=problem(err);}
  finally{if(current(run))exportButton.disabled=false;}
 });
}
function bridgePanel(){
 const files=[['variantMap','bridgeMap'],['ref','bridgeRef'],['paired','bridgePair'],['target','bridgeTarget']];
 return '<details class="ml-transfer ml-bridge"><summary>'+e(t('bridgeTitle'))+'</summary><p>'+e(t('bridgeIntro'))+'</p><form data-bridge-form><div class="ml-bridge-inputs"><label>'+e(t('bridgeBasis'))+'<input name="assembly" required maxlength="320" placeholder="IRGSP-1.0"></label>'+
 files.map(([name,label])=>'<label>'+e(t(label))+'<input required type="file" name="'+name+'" accept=".tsv,.txt,.gz"></label>').join('')+'</div><p>'+e(t('bridgeRule'))+' '+e(t('bridgeFormat'))+' '+e(t('bridgeSubgroupUse'))+'</p><div class="ml-bridge-actions"><button type="submit" class="button">'+e(t('bridgeCheck'))+'</button><button type="button" class="button" data-bridge-report hidden>'+e(t('bridgeReport'))+'</button><button type="button" class="button" data-bridge-copy hidden>'+e(t('bridgeCopy'))+'</button></div><output aria-live="polite"></output><p class="ml-bridge-scope">'+e(t('bridgeCaveat'))+'</p></form></details>';
}
function bindBridge(root){
 const form=root.querySelector('[data-bridge-form]');if(!form)return;
 const report=form.querySelector('[data-bridge-report]'),copy=form.querySelector('[data-bridge-copy]'),button=form.querySelector('[type=submit]'),status=form.querySelector('output');
 let result=null,revision=0;
 function reset(){revision++;result=null;report.hidden=true;copy.hidden=true;status.textContent='';}
 form.addEventListener('input',reset);
 form.addEventListener('submit',async event=>{
  event.preventDefault();reset();const run=revision;button.disabled=true;
  try{
   const {readTable,assess}=await import('/paired_platform_qc.js');
   const [a,b,c,m]=await Promise.all(['ref','paired','target','variantMap'].map(k=>readTable(form.elements[k].files[0])));
   if(run!==revision||!form.isConnected)return;
   result=assess(a,b,c,m,form.elements.assembly.value.trim());
   status.textContent=t('bridgeKept')+' '+result.retained+' / '+result.total;
   report.hidden=false;copy.hidden=!result.retained;
  }catch(err){if(run===revision)status.textContent=t(({large:'bridgeLimit',identity:'bridgeIdentity',calls:'bridgeFormat',structure:'bridgeHeaders'})[err.message]||'bridgeBad');}
  finally{button.disabled=false;}
 });
 function download(text,name){const url=URL.createObjectURL(new Blob([text],{type:'text/tab-separated-values;charset=utf-8'})),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 report.addEventListener('click',()=>{if(result)download(result.report,'marker_agreement.tsv')});
 copy.addEventListener('click',()=>{if(result?.retained)download(result.maskedCopy(),'masked_target.tsv')});
}
Object.assign(L,{
 logPredictorsLabel:['同时比较这些变量的对数形式','同時比較這些變數的對數形式','Also compare log-transformed predictors','Comparer aussi ces prédicteurs sur une échelle logarithmique','Comparar también estos predictores en escala logarítmica','Aldagai hauen logaritmoak ere alderatu','Compara també aquests predictors en escala logarítmica'],
 logPredictorsHelp:['选取有实际零点且严格为正的变量。普通回归仍使用原始值。','選取有實際零點且嚴格為正的變數。普通迴歸仍使用原始值。','Choose strictly positive variables with a meaningful zero. Ordinary regression keeps the original values.','Choisissez des variables strictement positives avec un zéro significatif. La régression ordinaire conserve les valeurs initiales.','Elija variables estrictamente positivas con un cero con significado. La regresión ordinaria conserva los valores originales.','Aukeratu benetako zeroa duten aldagai hertsiki positiboak. Erregresio arruntak jatorrizko balioak erabiltzen ditu.','Tria variables estrictament positives amb un zero significatiu. La regressió ordinària conserva els valors originals.']
});
Object.assign(L,{
 scaleRiskCarried:['沿用上一轮冻结的上限','沿用上一輪凍結的上限','Limit carried over from the previous round','Limite fixée au tour précédent','Límite fijado en la ronda anterior','Aurreko txandan finkatutako muga','Límit fixat en la ronda anterior'],
 scaleRiskLimit:['每组可接受的误差增加','每組可接受的誤差增加','Acceptable increase in error per group','Hausse d’erreur acceptable par groupe','Aumento de error aceptable por grupo','Taldeko errorearen igoera onargarria','Augment d’error acceptable per grup'],
 scaleRiskFixed:['指定上限（默认 0）','指定上限（預設 0）','Set a limit (default 0)','Fixer une limite (0 par défaut)','Fijar un límite (0 por defecto)','Ezarri muga (0 lehenespenez)','Fixa un límit (0 per defecte)'],
 scaleRiskDevelopment:['用开发组的基线均方误差作上限','用開發組的基線均方誤差作上限','Use the development baseline mean squared error','Utiliser l’erreur quadratique moyenne de référence des groupes de développement','Usar el error cuadrático medio de referencia en los grupos de desarrollo','Erabili garapen-taldeetako oinarrizko ereduaren batez besteko errore koadratikoa','Utilitza l’error quadràtic mitjà de referència dels grups de desenvolupament'],
 scaleRiskAmount:['上限（测量单位的平方）','上限（測量單位的平方）','Limit in squared measurement units','Limite en unités de mesure au carré','Límite en unidades de medida al cuadrado','Muga neurketa-unitate karratuetan','Límit en unitats de mesura al quadrat']
});
const manualScaleLimits=new WeakMap();
function normalizationPredictors(method,req){
 if(method!=='normalization_review'||req?.config?.mode==='evaluate')return '';
 const names=req?.payload?.predictors;
 if(!Array.isArray(names)||!names.length||!names.every(name=>typeof name==='string'))return '';
 const chosen=new Set(Array.isArray(req.config?.log_predictors)?req.config.log_predictors:[]);
 const disabled=state.busy||state.inputLoading[method]||method in signalDraft;
 const options=names.map((name,i)=>'<label><input type="checkbox" data-normalization-log-index="'+i+'"'+(chosen.has(name)?' checked':'')+'> '+e(name)+'</label>').join('');
 const auto=req.config?.group_harm_reference==='development_baseline_mse';
 const risk='<label>'+e(t('scaleRiskLimit'))+'<select data-scale-risk><option value="fixed">'+e(t('scaleRiskFixed'))+'</option><option value="development"'+(auto?' selected':'')+'>'+e(t('scaleRiskDevelopment'))+'</option></select></label>';
 const amount=auto?'':'<label>'+e(t('scaleRiskAmount'))+'<input type="text" data-scale-risk-amount value="'+e(req.config?.group_harm_limit??'0')+'"></label>';
 const prior=req.payload.previous_receipt;
 const storedLimit=prior?.content?.risk_policy?.group_harm_limit??req.payload.previous_forecast_record?.content?.risk_policy?.group_harm_limit;
 const riskFields=prior?'<p>'+e(t('scaleRiskCarried'))+(storedLimit==null?'':' <output>'+e(storedLimit)+'</output>')+'</p>':risk+amount;
 return '<fieldset class="ml-settings" data-normalization-predictors'+(disabled?' disabled':'')+'><legend>'+e(t('logPredictorsLabel'))+'</legend><p>'+e(t('logPredictorsHelp'))+'</p><div class="ml-actions">'+options+'</div></fieldset><fieldset class="ml-settings" data-normalization-risk'+(disabled||prior?' disabled':'')+'>'+riskFields+'</fieldset>';
}
function bindNormalizationPredictors(root){
 const panel=root.querySelector('[data-normalization-predictors]');
 if(!panel)return;
 const id='normalization_review';
 const update=(target,change,selector)=>{
  if(target.matches(':disabled')||state.method!==id||id in signalDraft)return;
  const current=request(),next=structuredClone(current);
  next.config??={};
  if(manualScaleLimits.has(current))manualScaleLimits.set(next,manualScaleLimits.get(current));
  change(next,current);
  if(replaceRequest(id,next)){
   render();
   root.querySelector(selector)?.focus();
  }
 };
 panel.addEventListener('change',ev=>{
  if(!ev.target.matches('[data-normalization-log-index]'))return;
  update(ev.target,next=>{
   const fields=Array.from(panel.querySelectorAll('input:checked'),input=>next.payload.predictors[Number(input.dataset.normalizationLogIndex)]);
   if(fields.length)next.config.log_predictors=fields;
   else delete next.config.log_predictors;
  },'[data-normalization-log-index="'+Number(ev.target.dataset.normalizationLogIndex)+'"]');
 });
 const mode=root.querySelector('[data-scale-risk]');
 mode?.addEventListener('change',()=>update(mode,(next,current)=>{
  if(mode.value==='development'){
   manualScaleLimits.set(next,next.config.group_harm_limit);
   delete next.config.group_harm_limit;
   next.config.group_harm_reference='development_baseline_mse';
  }else{
   delete next.config.group_harm_reference;
   const prior=manualScaleLimits.get(current);
   if(prior!==undefined)next.config.group_harm_limit=prior;
  }
 },'[data-scale-risk]'));
 const amount=root.querySelector('[data-scale-risk-amount]');
 amount?.addEventListener('change',()=>update(amount,next=>{
  const value=amount.value.trim();
  if(value)next.config.group_harm_limit=value;
  else delete next.config.group_harm_limit;
 },'[data-scale-risk-amount]'));
}
function signalEditor(m,r){
 if(!m.workstation_signal)return ['regional_colocalization','matched_filter'].includes(m.id)?variantOptions(m,r):'';
 const x=signalDraft[m.id]??JSON.stringify(r||{method_id:m.id,payload:{},config:{}},null,2);
 return (m.id==='variance_repeatability'?window.OryviaTraitMeasurement.repeat(r):'')+(variantMethods[m.id]?variantOptions(m,r):m.id==='phase_order'?phaseModes(r):'')+(m.id==='measurement_qc'?bridgePanel()+projectionReviewPanel():'')+normalizationPredictors(m.id,r)+frozenLossImport(r)+'<p class="ml-input-precision">'+e(sl('exact'))+'</p><details class="ml-transfer ml-signal-editor" '+(m.id in signalDraft?'open':'')+'><summary>'+e(t('signalEdit'))+' · JSON</summary><label>'+e(t('inputs'))+'<textarea spellcheck="false" style="display:block;width:100%;box-sizing:border-box;font-family:monospace" rows="10" data-ml-signal-text>'+e(x)+'</textarea></label><button type="button" class="button" data-ml-signal-apply>'+e(t('signalApply'))+'</button><p class="ml-variant-note">'+e(t('applyHint'))+'</p>'+diagnosticSetup(m.id)+'</details>';
}
Object.assign(L,{selectDemo:["筛选后的效应区间", "篩選後的效應區間", "Interval after selection", "Intervalle après sélection", "Intervalo tras la selección", "Hautaketaren ondorengo tartea", "Interval després de la selecció"],selectRead:["输入参与筛选的全部观测值、已知协方差和真实选择规则。示例选取绝对分数最大的位点，并记录方向。", "輸入參與篩選的全部觀測值、已知協方差及實際選擇規則。範例選取絕對分數最大的基因座，並記錄方向。", "Supply all observed scores, their known covariance, and the actual selection rule. The example records which absolute score won and its sign.", "Indiquez tous les scores mesurés, leur covariance connue et la règle de sélection. L’exemple retient le score absolu maximal et son signe.", "Introduzca todas las puntuaciones observadas, su covarianza conocida y la regla de selección. El ejemplo guarda el máximo absoluto y su signo.", "Sartu puntuazio guztiak, haien kobariantza ezaguna eta hautaketa-araua. Adibideak balio absolutu handienaren indizea eta zeinua gordetzen ditu.", "Introduïu totes les puntuacions observades, la covariància coneguda i la regla de selecció. L’exemple conserva el màxim absolut i el signe."]});
Object.assign(L,{
"ogMemberPrior": ["同源组与成员效应", "同源組與成員效應", "Orthogroup and member effects", "Effets des orthogroupes et des membres", "Efectos de ortogrupos y miembros", "Ortotaldeen eta kideen efektuak", "Efectes d’ortogrups i membres"], "ogMemberPriorHelp": ["比较组内共享与成员特异的先验方差，并核对哪些成员或对比能由分型区分。", "比較組內共享與成員特異的先驗變異數，並核對哪些成員或對比能由分型區分。", "Compare shared and member-specific variance and check which contrasts the genotypes can distinguish.", "Comparer les variances partagées et propres aux membres, et vérifier les contrastes estimables.", "Compare varianzas compartidas y específicas y compruebe los contrastes estimables.", "Konparatu bariantza partekatua eta kideena eta egiaztatu kontraste estimagarriak.", "Compareu variàncies compartides i específiques i comproveu els contrastos estimables."],
 "blockScoresDemo": [
  "比较验证区块",
  "比較驗證區塊",
  "Compare validation blocks",
  "Comparer les blocs",
  "Comparar bloques",
  "Balidazio-blokeak konparatu",
  "Comparar blocs"
 ],
 "blockScoresHelp": [
  "比较每个区块的预测得分。正值表示加入位点后得分改善，负值表示变差。",
  "比較各區塊的預測評分。正值表示改善，負值表示變差。",
  "Compare predictive performance within each block. Positive contributions improve the score; negative contributions worsen it.",
  "Comparez les performances par bloc. Un signe positif indique une amélioration, un signe négatif une dégradation.",
  "Compare el rendimiento por bloque. Un valor positivo indica mejora y uno negativo, deterioro.",
  "Alderatu iragarpenak blokeka. Balio positiboek hobekuntza adierazten dute eta negatiboek okertzea.",
  "Compareu el rendiment per bloc. Un valor positiu indica millora i un de negatiu, empitjorament."
 ],
 "blockScoreCaption": [
  "各验证区块的位点贡献",
  "各驗證區塊的基因座貢獻",
  "Locus contributions by validation block",
  "Contributions des locus par bloc",
  "Contribuciones por locus y bloque",
  "Locusen ekarpenak balidazio-blokeka",
  "Contribucions per locus i bloc"
 ],
 "blockScoreGroup": [
  "位点或连锁区块",
  "基因座或連鎖區塊",
  "Locus or LD block",
  "Locus ou bloc de liaison",
  "Locus o bloque de ligamiento",
  "Locus edo LD blokea",
  "Locus o bloc de lligament"
 ],
 "blockPreview": [
  "显示的位点与区块",
  "顯示的基因座與區塊",
  "Loci and blocks shown",
  "Locus et blocs affichés",
  "Loci y bloques visibles",
  "Ikusgai dauden locusak eta blokeak",
  "Loci i blocs visibles"
 ]
});
const variantMethods={orthogroup_prior_refit:['ogMemberPrior','ogMemberPriorHelp'],mobius_contributions:['blockScoresDemo','blockScoresHelp'],matched_filter:['blankDemo','blankHelp'],regional_colocalization:['finiteColocDemo','finiteColocHelp'],external_tail_intervals:['selectDemo','selectRead'],attachment_comparison:['growthDemo','growthRead'],ordered_effect_filter:['treeDemo','treeHelp'],synteny_retention:['scanDemo','scanModeHelp'],regional_ld_sensitivity:['ldDemo','ldModeHelp'],sparse_operator_recovery:['sparseDemo','sparseModeHelp'],regional_signal_contrasts:['windowFamilyDemo','windowFamilyHelp'],measurement_qc:['hapReferenceDemo','hapReferenceHelp']};
Object.assign(L,{"metaEntry": ["元数据与样本标签核对", "中繼資料與樣本標籤核對", "Metadata and sample label audit", "Vérification des métadonnées et des étiquettes des échantillons", "Revisión de metadatos y etiquetas de muestras", "Metadatuak eta laginen etiketak egiaztatzea", "Revisió de metadades i etiquetes de mostres"], "metaExample": ["载入合成标签示例", "載入合成標籤範例", "Load example labels (synthetic)", "Charger un exemple d’étiquettes synthétiques", "Cargar un ejemplo de etiquetas sintéticas", "Kargatu etiketa sintetikoen adibidea", "Carrega un exemple d’etiquetes sintètiques"], "metaStart": ["打开自己的标签核对 JSON，或载入合成示例。选择标签处理方式后运行，可查看原始记录和副本各改动了多少条。", "開啟自己的標籤核對 JSON，或載入合成範例。選擇標籤處理方式後執行，即可查看原始紀錄和副本各變動了幾筆。", "Open your label-audit JSON or load the synthetic example. Choose how to handle labels and run the audit to see how many original and copied records changed.", "Ouvrez votre fichier JSON de vérification ou chargez l’exemple synthétique. Choisissez le traitement des étiquettes et lancez la vérification pour compter les modifications dans les originaux et la copie.", "Abra su JSON de revisión o cargue el ejemplo sintético. Elija cómo tratar las etiquetas y ejecute la revisión para contar los cambios en los originales y en la copia.", "Ireki etiketak egiaztatzeko zure JSON fitxategia edo kargatu adibide sintetikoa. Aukeratu etiketen tratamendua eta exekutatu egiaztapena jatorrizko datuetan eta kopian zenbat erregistro aldatu diren ikusteko.", "Obriu el vostre JSON de revisió o carregueu l’exemple sintètic. Trieu el tractament de les etiquetes i executeu la revisió per comptar els canvis als originals i a la còpia."], "metaOwn": ["打开标签核对 JSON", "開啟標籤核對 JSON", "Open label-audit JSON", "Ouvrir le JSON de vérification", "Abrir JSON de revisión", "Ireki etiketak egiaztatzeko JSONa", "Obre el JSON de revisió"]});
const variantState=Object.create(null);
function variants(id){return variantState[id]||(variantState[id]={active:'mine',slots:Object.create(null)})}
function variantOptions(m,r){
 const id=m.id,current=variants(id).active,locked=state.busy||state.inputLoading[id];
 const [label,help]=variantMethods[id], choices=[['mine',t('currentInput')],['basic',qcMethod(id)?diag('target_measurements'):id==='ordered_effect_filter'?t('linearDemo'):t('baseDemo')],['extended',t(label)]];
 if(id==='synteny_retention')choices.push(['functionalPairs',sl('funcPairs')],['yeastPublic',sl('funcYeast')]);
 if(id==='regional_ld_sensitivity')choices.push(['panels',diag('panelMode')],['templates',diag('templateMode')],['subspace',diag('subspaceMode')],['wholeRegion',diag('wholeRegionMode')],['certificate',diag('certificateMode')]);
 if(id==='ordered_effect_filter')choices.push(['varianceFit',diag('varianceFit')],['treeJoint',diag('jointMode')],['treeBinary',diag('binaryMode')]);
 if(qcMethod(id))choices.push(['phenotype',diag('haplotype_phenotype_audit')],['metadata',diag('metadata_dictionary')],['repeat',diag('independent_repeat_assessment')],['bounds',diag('boundDemo')],['paired',diag('pairedDemo')],['pairedRepeat',diag('pairedRepeatDemo')],['frozenLoss',diag('frozen_prediction_loss')]);
 const branchNote=current==='frozenLoss'?diag('frozenLossHelp'):['functionalPairs','yeastPublic'].includes(current)?sl('funcRead'):current==='certificate'?diag('certificateRead'):current==='extended'?t(help):current==='phenotype'?diag('hapPhenHelp'):current==='metadata'?diag('metadataHelp'):current==='repeat'?diag('repeatHelp'):current==='varianceFit'?diag('varianceFitRead'):current==='pairedRepeat'?diag('pairedRepeatHelp'):current==='paired'?diag('pairedHelp'):current==='bounds'?diag('boundHelp'):current==='wholeRegion'?diag('wholeRegionRead'):current==='subspace'?diag('subspaceRead'):current==='templates'?diag('templateRead'):current==='panels'?diag('panelRead'):current==='treeBinary'?diag('binaryRead'):current==='treeJoint'?diag('jointRead'):t('variantsHelp');
 const downloadPath=['metadata','phenotype','repeat','panels','templates','subspace','wholeRegion','certificate','treeJoint','treeBinary','bounds','paired','pairedRepeat','frozenLoss','varianceFit'].includes(current)?variantUrl(id,current):variantUrl(id,'extended');
 return '<section class="ml-input-variants" aria-labelledby="ml-variant-title"><h3 id="ml-variant-title">'+e(t('inputVariants'))+'</h3><div class="ml-variant-choices" role="group" aria-labelledby="ml-variant-title">'+choices.map(([mode,key])=>'<button type="button" data-ml-variant="'+mode+'" '+(mode==='basic'?'data-ml-example ':'')+'aria-pressed="'+(current===mode)+'" '+(locked?'disabled':'')+'>' +e(key)+'</button>').join('')+'</div><p class="ml-variant-note">'+e(branchNote)+'</p><div class="ml-variant-actions">'+(current!=='mine'&&r?'<button type="button" class="button primary" data-ml-variant-run '+(locked||id in signalDraft||!countsReady(r)?'disabled':'')+'>'+e(t('run'))+'</button>':'')+'<a href="'+e(downloadPath)+'" download="ORYVIA_'+e(id)+'_'+e(['metadata','phenotype','repeat','panels','templates','subspace','wholeRegion','certificate','treeJoint','treeBinary','bounds','paired','pairedRepeat','frozenLoss','varianceFit'].includes(current)?current:'extended')+'.json">'+e(t('advancedDemo'))+'</a></div></section>';
}
function variantUrl(id,mode){
 if(id==='orthogroup_prior_refit'&&mode==='extended')return '/api/method-library-example/orthogroup_prior_refit/member-covariance';
 if(id==='mobius_contributions'&&mode==='extended')return '/api/method-library-example/mobius_contributions/blocks';
 if(id==='synteny_retention'&&mode==='yeastPublic')return '/api/method-library-example/synteny_retention/yeast-public';
 if(id==='synteny_retention'&&mode==='functionalPairs')return '/api/method-library-example/synteny_retention/function-pairs';
 if(id==='matched_filter'&&mode==='extended')return '/api/method-library-example/matched_filter/blank-calibration';
 if(id==='regional_colocalization'&&mode==='extended')return '/api/method-library-example/regional_colocalization/finite-multisignal';
 if(id==='regional_ld_sensitivity'&&mode==='certificate')return '/api/method-library-example/regional_ld_sensitivity/covariance-certificate';
 if(qcMethod(id)&&mode==='frozenLoss')return '/api/method-library-example/measurement_qc/frozen-loss';
 if(qcMethod(id)&&mode==='pairedRepeat')return '/api/method-library-example/measurement_qc/paired-repeat';
 if(qcMethod(id)&&mode==='paired')return '/api/method-library-example/measurement_qc/paired-calibration';
 if(qcMethod(id)&&mode==='bounds')return '/api/method-library-example/measurement_qc/error-bounds';
 if(id==='regional_ld_sensitivity'&&mode==='wholeRegion')return '/api/method-library-example/regional_ld_sensitivity/whole-region';
 if(id==='regional_ld_sensitivity'&&mode==='subspace')return '/api/method-library-example/regional_ld_sensitivity/subspace';
 if(id==='regional_ld_sensitivity'&&mode==='templates')return '/api/method-library-example/regional_ld_sensitivity/templates';
 if(id==='regional_ld_sensitivity'&&mode==='panels')return '/api/method-library-example/regional_ld_sensitivity/panels';
 if(id==='ordered_effect_filter'&&mode==='varianceFit')return '/api/method-library-example/ordered_effect_filter/variance-fit';
 if(id==='ordered_effect_filter'&&mode==='treeBinary')return '/api/method-library-example/ordered_effect_filter/tree-binary';
 if(id==='ordered_effect_filter'&&mode==='treeJoint')return '/api/method-library-example/ordered_effect_filter/tree-joint';
 if(id==='attachment_comparison'&&mode==='extended')return '/api/method-library-example/attachment_comparison/growth-prediction';
 if(mode==='extended')return id==='ordered_effect_filter'?'/api/method-library-example/ordered_effect_filter/tree':'/api/method-library-extended-example/'+id;
 return '/api/method-library-example/'+id+(mode==='metadata'?'/metadata':mode==='phenotype'?'/hap-phenotype':mode==='repeat'?'/repeat':'');
}
async function chooseVariant(mode){
 const id=state.method,slots=variantMethods[id]&&variants(id);
 if(!slots||!(qcMethod(id)?['mine','basic','extended','metadata','phenotype','repeat','bounds','paired','pairedRepeat','frozenLoss']:['mine','basic','extended',...(id==='synteny_retention'?['functionalPairs','yeastPublic']:id==='regional_ld_sensitivity'?['panels','templates','subspace','wholeRegion','certificate']:id==='ordered_effect_filter'?['treeJoint','treeBinary','varianceFit']:[])]).includes(mode)||slots.active===mode||state.jobs[id]||state.inputLoading[id])return;
 const token={method:id,epoch:state.selectionEpoch,sequence:(state.inputSequence[id]||0)+1};
 state.inputSequence[id]=token.sequence;state.inputLoading[id]=true;state.error='';render();
 try{
   let next=slots.slots[mode];
   if(!next){
     if(mode==='mine')next={};
     else{
       const req=await api(variantUrl(id,mode));
       if(req?.method_id!==id||req.synthetic!==(mode!=='yeastPublic'))throw Error(t('wrongMethod'));
       next={req};
     }
   }
   if(!ownsInput(token))return;
   const saved={req:request(),draft:signalDraft[id],result:state.results[id]};
   if(next.req){if(!replaceRequest(id,next.req))return}
   else{invalidateResult(id);delete state.requests[id];delete signalDraft[id]}
   slots.slots[slots.active]=saved;slots.active=mode;
   if(next.draft!==undefined)signalDraft[id]=next.draft;
   if(next.result)state.results[id]=next.result;
 }catch(err){if(ownsInput(token))state.error=err.message}finally{
   finishInput(token);
   if(state.method===id&&state.selectionEpoch===token.epoch)document.querySelector('[data-ml-variant="'+slots.active+'"]')?.focus({preventScroll:true});
 }
}
const methodGroups=[
 ['varianceGroup',['reference_noise_filter','quantitative_table_scan','normalization_review','variance_forecast_review','variance_association','variance_repeatability','count_shape_diagnostics','population_bias','paired_allelic_balance','ancestral_variance','background_likelihood','effect_relevance']],
  ['associationGroup',['observation_likelihood','stratified_sample_allocation','adjusted_association','categorical_association','ordinal_association','generalized_kinship','hap_omnibus','carrier_comparison','conditional_joint','sample_identity']],
 ['environmentGroup',['ordered_effect_filter','regional_signal_contrasts','phase_order','phenotype_graph','environment_structure','gxe_mixed','stress_response','measurement_sensitivity','response_geometry','response_similarity','matched_signal','spectral_signal','matched_filter','sign_state_agreement']],
 ['effectGroup',['orthogroup_prior_refit','mobius_contributions','sparse_operator_recovery','cohort_meta','posterior_recovery','bayesian_joint','bayesian_sparse','bayesian_horseshoe','posterior_check','joint_contrasts','subgroup_signal']],
 ['causalGroup',['attachment_comparison','bond_percolation','causal_identification','coalescent_laplace','bayesian_gformula','bayesian_causal_forest','bayesian_mr_cause','regulatory_network','bayesian_phylogeny','bayesian_selection','population_structure','domestication_simulation']],
  ['validationGroup',['measurement_qc','external_tail_intervals','inference_diagnostics','fixed_graph_risk','multiobjective_loss','nested_stacking','honest_association','calibrated_prediction','robust_loss','distribution_shift','diffusion_validation','grouped_decision_tree','phenotype_validation','pipeline_validation','sparse_calibration','pair_identifiability','contrast_support_plan','material_influence','posterior_value','list_risk','ranking_sensitivity','subgroup_support']],
 ['geneGroup',['regional_ld_sensitivity','synteny_retention','regional_colocalization','variant_set','multitrait_set','functional_evidence','regional_annotation','annotation_discrimination']]
];
function catalogueGroups(methods){
 const assigned=new Set(methodGroups.flatMap(([,ids])=>ids));
 const groups=methodGroups.map(([key,ids])=>[key,methods.filter(m=>ids.includes(m.id))]);
 groups.push(['archiveGroup',methods.filter(m=>!assigned.has(m.id)&&category(m)==='archive')]);
 groups.push(['otherGroup',methods.filter(m=>!assigned.has(m.id)&&category(m)!=='archive')]);
 return groups.filter(([,items])=>items.length).map(([key,items])=>'<section class="ml-method-group" aria-labelledby="ml-group-'+key+'"><h3 id="ml-group-'+key+'">'+e(t(key))+'</h3>'+items.map(v=>'<button type="button" data-ml-method="'+e(v.id)+'" aria-current="'+(state.method===v.id?'true':'false')+'"><strong>'+e(title(v))+'</strong>'+(category(v)==='executable'?'':'<small>'+e(t(category(v)))+'</small>')+'</button>').join('')+'</section>').join('');
}
function centerCatalogueSelection(){const n=document.querySelector('.ml-catalog nav'),selected=n?.querySelector('[aria-current=true]');if(n&&selected&&typeof n.getBoundingClientRect==='function'&&typeof selected.getBoundingClientRect==='function'){const box=n.getBoundingClientRect(),item=selected.getBoundingClientRect();n.scrollTop+=item.top-box.top-n.clientHeight/2+item.height/2}}
function focusCatalogueSelection(){if(window.matchMedia?.('(max-width:1100px)')?.matches){document.querySelector('[data-ml-toggle]')?.focus();document.querySelector('.ml-detail')?.scrollIntoView?.({block:'start'})}else{centerCatalogueSelection();document.querySelector('.ml-catalog [aria-current=true]')?.focus({preventScroll:true})}}
function cataloguePanel(methods,m){
 const catalogCount=state.catalog
  ? '<div class="ml-catalog-count" role="status" aria-live="polite"><span>'+methods.length+' / '+state.catalog.methods.length+' '+e(t('methodCount'))+'</span> · <span>'+countLabel()+'</span></div>'
  : '';
 const shortcuts=(window.OryviaStudyUI?.entries(state.catalog?.methods||[],state.method)||'')+bayesianEntries()+(window.OryviaSignalUI?.entries(state.catalog?.methods||[],state.method)||'');
 return '<aside class="ml-catalog '+(state.mobileCatalogOpen?'is-open':'')+'"><button type="button" class="ml-mobile-switch" data-ml-toggle aria-controls="ml-method-browser" aria-expanded="'+state.mobileCatalogOpen+'"><span>'+e(t('chooseMethod'))+'</span><strong>'+e(m?title(m):'…')+'</strong><i aria-hidden="true">⌄</i></button><div class="ml-catalog-controls" id="ml-method-browser"><div class="ml-catalog-query"><input data-ml-search type="search" placeholder="'+e(t('search'))+'" aria-label="'+e(t('search'))+'" value="'+e(state.query)+'"><button type="button" data-ml-clear aria-label="'+e(t('clearFilters'))+'" title="'+e(t('clearFilters'))+'"'+(!state.query&&state.filter==='all'?' disabled':'')+'>×</button></div>' + catalogCount + '<div class="ml-filters">'+['all','executable','workflow','archive'].map(f=>'<button type="button" data-ml-filter="'+f+'" aria-pressed="'+(state.filter===f)+'">'+e(t(f))+'</button>').join('')+'</div>'+(shortcuts?'<details class="ml-topic-browser" data-ml-topics'+(state.topicBrowseOpen?' open':'')+'><summary>'+e(t('browseTopics'))+'</summary><div class="ml-topic-links">'+shortcuts+'</div></details>':'')+(state.catalogError?'<p class="ml-error" role="status">'+e(t('catalogUnavailable'))+' <button type="button" class="button small" data-ml-retry-catalog>'+e(t('retryCatalog'))+'</button></p>':'')+'<nav aria-label="'+e(t('title'))+'">'+(metadataSearch(state.query)&&methods.some(m=>qcMethod(m.id))?'<section class="ml-method-group"><button type="button" data-ml-meta-entry><strong>'+e(t('metaEntry'))+'</strong></button></section>':'')+(methods.length?catalogueGroups(methods):'<p class="ml-empty">'+e(t(state.loading?'loadingCatalog':'empty'))+(!state.loading&&state.catalog?'<small>'+e(t('emptySearchHelp'))+'</small>':'')+'</p>')+'</nav><a class="ml-catalog-download" href="/api/method-library-catalog" target="_blank" rel="noopener">'+e(t('catalogueFile'))+' · JSON ↓</a></div></aside>';
}
const localWorkflows=[
 ['material-history','localHistory'],['frozen-marker-ols','localOls'],
 ['dosage-transfer','localDosage'],['expression-strength','localStrength'],['regional-susie','regionalWorkflow'],['phenotype-workflows','phenotypeWorkflows'],['leaf-chlorophyll','leafDownload']
];
let workflowRequestSequence=0;
function localWorkflowPanel(){

 return '<details class="ml-transfer" data-ml-local-workflows><summary>'+e(t('localWorkflows'))+'</summary><label class="button">'+e(t('localImport'))+' <input type="file" accept=".json,application/json" data-ml-local-request></label><p role="alert" data-ml-local-error hidden></p></details>';
}
async function openWorkflowRequest(file,root){
 if(!file)return;
 const sequence=++workflowRequestSequence,epoch=state.selectionEpoch;
 const current=()=>sequence===workflowRequestSequence&&state.selectionEpoch===epoch&&root.isConnected;
 try{
  if(file.size>20*1024**2)throw Error(t('fileLimit'));
  const contents=await file.text();
  if(!current())return;
  let r;
  try{r=JSON.parse(contents)}catch{throw Error(t('localImportInvalid'))}
  const allowed=['inference_diagnostics','multiobjective_loss','causal_identification'];
  if(r?.method_id==='bayesian_sparse'&&r.payload?.regional_sufficient?.schema==='oryvia.regional_gaussian_ss.v1')allowed.push('bayesian_sparse');
  if(!r||!allowed.includes(r.method_id)||!state.catalog?.methods.some(m=>m.id===r.method_id&&m.callable)||!r.payload||typeof r.payload!=='object'||Array.isArray(r.payload)||r.config!==undefined&&(!r.config||typeof r.config!=='object'||Array.isArray(r.config)))throw Error(t('localImportInvalid'));
  if(state.jobs[r.method_id]||state.inputLoading[r.method_id])throw Error(t('localBusy'));
  const issue=window.OryviaAnalysisWorkspace?.validateMethodRequest(r);
  if(issue)throw Error(issue);
  if(!installFileRequest(r.method_id,r))throw Error(state.error||t('localImportInvalid'));
  openMethod(r.method_id);
  const heading=document.querySelector('.ml-detail h2');
  if(heading){heading.tabIndex=-1;heading.focus()}
 }catch(err){
  if(!current())return;
  const message=root.querySelector('[data-ml-local-error]');
  message.textContent=err.message;message.hidden=false;
 }
}
function installFileRequest(id,r){
 const slot=variantMethods[id]&&variants(id);
 const previous=slot&&slot.active!=='mine'?{req:state.requests[id],draft:signalDraft[id],result:state.results[id]}:null;
 if(!replaceRequest(id,r))return false;
 if(previous){slot.slots[slot.active]=previous;slot.active='mine'}
 return true;
}
function bayesianEntries(){const ids=[['posterior_recovery','bayesEffectIntro'],['bayesian_joint',null],['bayesian_sparse',null],['bayesian_gformula','bayesCausalIntro'],['bayesian_causal_forest',null],['bayesian_mr_cause','bayesMrIntro'],['bayesian_phylogeny',null],['bayesian_selection',null],['conditional_joint',null]],catalog=state.catalog?.methods||[];if(!catalog.length)return '';return '<details class="ml-family"'+(ids.some(([id])=>id===state.method)?' open':'')+'><summary>'+e(t('bayesianAnalysis'))+'</summary><section class="ml-bayesian-entry" aria-label="'+e(t('bayesianAnalysis'))+'"><div>'+ids.map(([id,key])=>{const m=catalog.find(x=>x.id===id);return m?'<button type="button" data-ml-shortcut="'+id+'" aria-pressed="'+(state.method===id)+'"><strong>'+e(title(m))+'</strong><span>'+e(key?t(key):(localized(m).question||m.question_en||''))+'</span></button>':''}).join('')+'</div></section></details>'}
Object.assign(L,{"allReferences":["全部参考文献","全部參考文獻","All references","Toutes les références","Todas las referencias","Erreferentzia guztiak","Totes les referències"],"pageSources":["本页的公式与来源","本頁的公式與來源","This page’s formulas and sources","Formules et sources de cette page","Fórmulas y fuentes de esta página","Orri honetako formulak eta iturriak","Fórmules i fonts d’aquesta pàgina"]});
// The count is the registry's runnable methods for this page (static/generated/method_registry.json, page_counts) and the
// catalogue's reading notes and historical results, counted and labelled separately.
let registryListed=null,registryRequested=false;
// Fails soft: without fetch, or when the file is missing, no registry count is shown and nothing is reported.
function loadRegistryCounts(){if(registryRequested)return;registryRequested=true;if(typeof fetch!=='function')return;let request;try{request=fetch('/generated/method_registry.json',{cache:'no-store'})}catch{return}request.then(r=>r.ok?r.json():null).then(d=>{if(!d)return;registryListed=Array.isArray(d.methods)&&d.methods.some(m=>Array.isArray(m.listed_on))?d.methods.filter(m=>(m.listed_on||[]).includes('method-library')).length:null;if(typeof S!=='undefined'&&S.view==='method-library')render()}).catch(()=>{})}
function countLabel(){loadRegistryCounts();const all=state.catalog?.methods||[];const runnable=all.filter(m=>category(m)==='executable').length;const archived=all.filter(m=>category(m)==='archive').length;const shown=registryListed!=null&&registryListed===runnable?registryListed:runnable;return shown+' '+e(t('executable'))+' · '+archived+' '+e(t('archive'))}
function render(){state.busy=!!state.jobs[state.method];if(typeof S==='undefined'||S.view!=='method-library')return;const keepMethodFocus=focusedMethodInput?.epoch===state.selectionEpoch&&document.activeElement===focusedMethodInput?.element;focusedMethodInput=null;const nextCatalogueKey=state.query+'|'+state.filter,previousCatalogue=document.querySelector('.ml-catalog nav'),catalogueScroll=catalogueViewKey===nextCatalogueKey?(previousCatalogue?.scrollTop||0):0;catalogueViewKey=nextCatalogueKey;if(['pair_identifiability','bayesian_gformula','bayesian_joint','bayesian_sparse','conditional_joint','bayesian_causal_forest','spectral_signal','ordinal_association','hap_omnibus','phenotype_validation','gxe_mixed','generalized_kinship','variant_set','multitrait_set','pipeline_validation','nested_stacking','honest_association','calibrated_prediction','bayesian_horseshoe','sparse_calibration','regulatory_network','carrier_comparison','robust_loss','distribution_shift','diffusion_validation'].includes(state.method)&&request()?.dataset_id&&request().dataset_id!==alignedInfo().id){const method=state.method;replaceRequest(method,undefined);state.error=t('matricesChanged')}const methods=(state.catalog?.methods||[]).filter(m=>(state.filter==='all'||category(m)===state.filter)&&([m.id,title(m),m.title_zh,m.title_en,m.question,m.question_en].join(' ').toLowerCase().includes(state.query.toLowerCase())||(qcMethod(m.id)&&metadataSearch(state.query))));let m=active();document.querySelector('#app').innerHTML='<section class="method-library" data-no-i18n><header class="ml-header"><div><h1>'+t('title')+'</h1><p>'+t('intro')+'</p></div><div class="ml-header-actions"><a class="ml-reference-link" href="/effect_transfer.html?lang='+e(window.OryviaI18n?.locale||'zh-Hans')+'">'+t('transferTool')+' ↗</a><a class="ml-reference-link" href="/leaf_physiology.html?lang='+e(window.OryviaI18n?.locale||'zh-Hans')+'">'+t('leafTool')+' ↗</a><a class="ml-reference-link" href="/method_references.html?lang='+e(window.OryviaI18n?.locale||'zh-Hans')+'" target="_blank" rel="noopener">'+t('allReferences')+' ↗</a><button class="ml-reference-link" data-view="methods">'+t('pageSources')+' →</button></div></header><div class="ml-layout">'+cataloguePanel(methods,m)+'<div class="ml-detail">'+(m?'<header><div class="ml-overline"><span>'+t(category(m))+'</span>'+'</div><h2>'+e(title(m))+'</h2><p>'+e(localized(m).question||(m.id==='pair_identifiability'?t('pairIntro'):zh()?m.question:(m.question_en||m.title_en)))+'</p></header><div class="ml-tabs" role="tablist">'+['inputs','formulas','evidence','outputs'].map(k=>'<button role="tab" tabindex="'+(state.tab===k?'0':'-1')+'" data-ml-tab="'+k+'" aria-selected="'+(state.tab===k)+'">'+t(k)+'</button>').join('')+'</div><div class="ml-body">'+(state.error?'<p role="alert" class="ml-error">'+e(state.error)+'</p>':'')+(state.tab==='inputs'?metadataPanel(m)+inputPanel(m):state.tab==='formulas'?formulaPanel(m):state.tab==='evidence'?evidencePanel(m):outputPanel())+'</div>':'')+'</div></div>'+localWorkflowPanel()+(window.OryviaResearchPaths?.render({catalog:state.catalog,method:m,title,sourceAvailable:!!alignedInfo().id})||'')+'</section>';bind();const catalogueNav=document.querySelector('.ml-catalog nav');if(catalogueNav)catalogueNav.scrollTop=catalogueScroll;renderEquations();if(keepMethodFocus)pendingMethodFocus=state.selectionEpoch;focusMethodInput(m);if(state.method==='bayesian_mr_cause'&&state.tab==='inputs'&&state.causeRuntime===null&&!state.causeRuntimeLoading)loadCauseRuntime();if(!state.catalog&&!state.catalogAttempted&&!state.loading)loadCatalog();if(state.catalog&&savedResultMethods.has(state.method)&&state.tab==='inputs'&&!state.runsAttempted&&!state.runsLoading)loadRuns()}
async function useExample(download=false){
 if(state.method==='functional_evidence'&&(state.jobs[state.method]||state.inputLoading[state.method]))return;
 const method=state.method,epoch=state.selectionEpoch,token=download?null:beginInput(method,true);
 try{const endpoint=download&&method==='bayesian_mr_cause'?'/api/method-library-template/':'/api/method-library-example/';const r=await api(endpoint+method+(download&&method==='phase_order'&&phaseMode(request())==='coupling'?'/coupling':''));if(r.method_id!==method)throw Error(t('wrongMethod'));if(download){save(r,'ORYVIA_'+method+'_input.json');return}if(ownsInput(token))replaceRequest(method,r)}
 catch(err){if(download?state.method===method&&state.selectionEpoch===epoch:ownsInput(token))state.error=err.message}
 finally{if(token)finishInput(token);else render()}
}
function currentResult(run_id){
 const m=active();if(!m||!savedResultMethods.has(m.id))return;
 const {issue,...source}=run_id?{run_id}:savedContext();
 if(issue||!Object.keys(source).length&&!S.result){state.error=t(issue||'noResult');render();return}
 replaceRequest(m.id,{method_id:m.id,payload:Object.keys(source).length?{}:{saved_result:structuredClone(S.result)},config:structuredClone(m.config_template||{}),...source,synthetic:false});render();
}
async function run(){
 const method=state.method,req=request();if(method in signalDraft||!countsReady(req)||state.jobs[method]||state.inputLoading[method])return;
 const issue=window.OryviaAnalysisWorkspace?.validateMethodRequest(req);if(issue){state.error=issue;render();return}
 const snapshot=structuredClone(req),token={revision:state.revisions[method]||0,fingerprint:JSON.stringify(snapshot),epoch:state.selectionEpoch};state.jobs[method]=token;state.error='';render();
 const owns=()=>state.jobs[method]===token&&(state.revisions[method]||0)===token.revision&&JSON.stringify(state.requests[method])===token.fingerprint;
 try{const job=await api('/api/method-library-run',snapshot);let status;do{await new Promise(r=>setTimeout(r,400));status=await api(job.status_url)}while(['queued','running'].includes(status.status));const available=status.status==='complete'||status.status==='partial'&&status.result_available===true;if(!available)throw Error(status.error||status.message||t('runFailed'));const r=await api(job.result_url);if(r.method_id!==method)throw Error(t('wrongMethod'));if(owns()){state.results[method]=r;if(state.method===method&&state.selectionEpoch===token.epoch){state.tab='outputs';state.table='';state.page=0;state.pairResultIndex=0;state.allMaterials=false}}}
 catch(err){if(owns()&&state.method===method)state.error=method===varianceMethod?err.message.replace('Phenotype exceeds its declared limits',t('vqBoundOutside')):err.message}
 finally{if(state.jobs[method]===token)delete state.jobs[method];render()}
}
async function importInput(file){
 if(!file||state.method==='functional_evidence'&&(state.jobs[state.method]||state.inputLoading[state.method]))return;
 const method=state.method,token=beginInput(method,true);
 try{
  if(file.size>20*1024**2)throw Error(t('fileLimit'));
  const contents=(await file.text()).replace(/^\uFEFF/,'');if(!ownsInput(token))return;
  let r;
  if(active()?.workstation_signal)r=await api('/api/method-library-signal-input',{method_id:method,text:contents});
  else try{r=JSON.parse(contents)}catch{throw Error(t('importSyntax'))}
  if(!r||r.method_id!==method)throw Error(t('importMethod')+' · '+method);
  if(!r.payload||typeof r.payload!=='object'||Array.isArray(r.payload))throw Error(t('importPayload'));
  if(r.config!==undefined&&(!r.config||typeof r.config!=='object'||Array.isArray(r.config)))throw Error(t('importConfig'));
 if(method==='categorical_association'){r.config=r.config||{};if(!Array.isArray(r.payload.counts)||r.payload.counts.length!==2||r.payload.counts.some(row=>!Array.isArray(row)||row.length!==2))throw Error('counts must be a 2 x 2 table');if(r.config.methods!==undefined&&(!Array.isArray(r.config.methods)||r.config.methods.some(x=>typeof x!=='string')))throw Error('methods must be a list of method names');for(const key of ['group_labels','outcome_labels'])if(r.payload[key]!==undefined&&(!Array.isArray(r.payload[key])||r.payload[key].length!==2||r.payload[key].some(x=>typeof x!=='string')))throw Error(key+' must contain two labels');r.payload.group_labels=r.payload.group_labels||['Group A','Group B'];r.payload.outcome_labels=r.payload.outcome_labels||['Event','Other']}
 if(method==='pair_identifiability'&&(!Array.isArray(r.payload.pairs)||r.payload.pairs.some(p=>{const names=pairNames(p||{});return names.length!==2||names.some(v=>typeof v!=='string')})))throw Error(t('pairInvalid'));
 if(ownsInput(token))installFileRequest(method,r);
 }catch(err){if(ownsInput(token))state.error=err.message}finally{finishInput(token)}
}
function bind(){
 window.OryviaResearchPaths?.bind(document.querySelector('#app'),{refresh:render,openMethod});
 window.OryviaMethodPicker?.onWorkspaceRender(document.querySelector('#app'),state.method);
 const root=document.querySelector('.method-library');if(!root)return;
 bindQcPopulation(root);
  bindBridge(root);
  bindProjectionReview(root);
  window.OryviaTraitProjectionHandoff?.bind(root,result(),openMethod,state.entryContext);
  if(state.method==='trait_projection_review'||state.method==='variance_repeatability'){
    const method=state.method;
    window.OryviaTraitMeasurement.bind(root,method,request(),value=>{if(state.method===method&&replaceRequest(method,value))render();},reviewTsvRows);
  }
  window.OryviaReferenceFilter.bind(root,{state,api,replaceRequest,render});
  window.OryviaReferenceFilter.draw(root,result());
  bindQt(root);
  bindVariance(root);
  bindReviewExamples(root);
 window.OryviaIterativeResults?.bind(root,result());
 root.querySelector('[data-ml-retry-catalog]')?.addEventListener('click',()=>loadCatalog(true));
 root.querySelector('[data-ml-retry-history]')?.addEventListener('click',()=>loadRuns(true));
 window.OryviaStudyUI?.bind(root,{method:state.method,entry:active(),request,result,context:state.entryContext,setContext:v=>state.entryContext=v,sequence:state.inputSequence[state.method]||0,currentSequence:()=>state.inputSequence[state.method]||0,selection:state.selectionEpoch,currentSelection:()=>state.selectionEpoch,replace:r=>replaceRequest(state.method,r,true),render,busy:state.busy||!!state.inputLoading[state.method],currentMethod:()=>state.method,error:message=>state.error=message});
 window.OryviaSignalUI?.bind(root,{method:state.method,entry:active(),request,context:state.entryContext,setContext:v=>state.entryContext=v,sequence:state.inputSequence[state.method]||0,currentSequence:()=>state.inputSequence[state.method]||0,selection:state.selectionEpoch,currentSelection:()=>state.selectionEpoch,replace:r=>replaceRequest(state.method,r,true),render,busy:state.busy||!!state.inputLoading[state.method],currentMethod:()=>state.method,error:message=>state.error=message});
 window.OryviaBayesianUI?.bind(root,{method:state.method,entry:active(),request,context:state.entryContext,setContext:v=>state.entryContext=v,selection:state.selectionEpoch,currentSelection:()=>state.selectionEpoch,replace:r=>replaceRequest(state.method,r,true),render,busy:state.busy||!!state.inputLoading[state.method],currentMethod:()=>state.method,error:message=>state.error=message});
  const editor=root.querySelector('[data-ml-signal-text]');
 if(editor){
 const lockDraftControls=()=>root.querySelectorAll('[data-ml-run],[data-ml-variant-run],[data-ml-param],[data-normalization-predictors],[data-normalization-risk]').forEach(b=>b.disabled=true);
 if(state.method in signalDraft)lockDraftControls();
 editor.disabled=!!state.inputLoading[state.method]||!!state.jobs[state.method];
 root.querySelector('[data-ml-signal-apply]').disabled=editor.disabled;
 if(editor.disabled)root.querySelectorAll('[data-ml-param]').forEach(b=>b.disabled=true);
 editor.oninput=()=>{signalDraft[state.method]=editor.value;lockDraftControls()};
 root.querySelector('[data-ml-signal-apply]').onclick=async()=>{const id=state.method,token=beginInput(id);try{const r=await api('/api/method-library-signal-input',{method_id:id,text:editor.value});if(ownsInput(token))replaceRequest(id,r)}catch(err){if(ownsInput(token))state.error=err.message}finally{finishInput(token)}};}
 bindNormalizationConfirmation(root);
 bindNormalizationPredictors(root);
 root.querySelector('[data-ml-signal-next]')?.addEventListener('click',()=>{const r=request(),dest='regional_signal_contrasts',ids=r.payload.axis.map((_,i)=>'s'+(i+1));
 const req={method_id:dest,synthetic:result().source_provenance?.synthetic===true,config:{mode:'smoothed'},payload:{ids,ordered_request:{payload:structuredClone(r.payload),config:structuredClone(r.config)},windows:[{label:'1',first:ids[0],last_left:ids[Math.floor(ids.length/2)-1],last:ids.at(-1)}]}};
 if(replaceRequest(dest,req))switchMethod(dest)});
 if(state.method==='functional_evidence'&&window.OryviaFunctionalUI){const method=state.method;
  const locked=()=>!!state.jobs[method]||!!state.inputLoading[method];
  const showError=message=>{state.error=message;const existing=root.querySelector('.ml-error');if(existing)existing.textContent=message;else{const el=document.createElement('p');el.className='ml-error';el.setAttribute('role','alert');el.textContent=message;root.querySelector('.ml-body')?.prepend(el)}};
  window.OryviaFunctionalUI.bind(root,{get:()=>state.requests[method],replace:r=>{replaceRequest(method,r);root.querySelector('.ml-error')?.remove?.()},invalidate:()=>invalidateResult(method),locked,begin:()=>beginInput(method),owns:ownsInput,finish:finishInput,error:showError,userLabel:()=>t('userData')});
 if(locked())root.querySelectorAll('[data-ml-example],[data-ml-file],[data-ml-template],[data-ml-choose-file]').forEach(el=>el.disabled=true);
 }

 root.querySelector('[data-ml-topics]')?.addEventListener('toggle',ev=>{state.topicBrowseOpen=!!ev.target.open});
 root.querySelector('[data-ml-toggle]')?.addEventListener('click',()=>{state.mobileCatalogOpen=!state.mobileCatalogOpen;render();if(state.mobileCatalogOpen){centerCatalogueSelection();document.querySelector('[data-ml-search]')?.focus({preventScroll:true})}else document.querySelector('[data-ml-toggle]')?.focus()});
 root.querySelector('.ml-catalog')?.addEventListener('keydown',ev=>{if(ev.key!=='Escape'||!state.mobileCatalogOpen&&!state.topicBrowseOpen)return;ev.preventDefault();ev.stopPropagation();state.mobileCatalogOpen=false;state.topicBrowseOpen=false;render();document.querySelector(window.matchMedia?.('(max-width:1100px)')?.matches?'[data-ml-toggle]':'[data-ml-topics] > summary')?.focus()});
 root.querySelector('[data-ml-search]')?.addEventListener('input',ev=>{const pos=ev.target.selectionStart;state.query=ev.target.value;render();const el=document.querySelector('[data-ml-search]');el?.focus();el?.setSelectionRange(pos,pos)});
 root.querySelector('[data-ml-clear]')?.addEventListener('click',()=>{state.query='';state.filter='all';render();document.querySelector('[data-ml-search]')?.focus()});
 root.querySelectorAll('[data-ml-filter]').forEach(el=>el.onclick=()=>{state.filter=el.dataset.mlFilter;render();document.querySelector('[data-ml-filter="'+state.filter+'"]')?.focus()});
 root.querySelector('[data-ml-meta-entry]')?.addEventListener('click',openMetadata);
 root.querySelector('[data-ml-meta-example]')?.addEventListener('click',()=>chooseVariant('metadata'));
 root.querySelector('[data-ml-meta-own]')?.addEventListener('click',()=>root.querySelector('[data-ml-file]')?.click());
 root.querySelectorAll('[data-ml-method]').forEach(el=>el.onclick=()=>{switchMethod(el.dataset.mlMethod);focusCatalogueSelection()});
 root.querySelectorAll('[data-ml-shortcut]').forEach(el=>el.onclick=()=>{state.query='';state.filter='all';switchMethod(el.dataset.mlShortcut);document.querySelector('.ml-detail')?.scrollIntoView?.({block:'start'})});
 root.querySelector('[data-ml-configure-bayes]')?.addEventListener('click',()=>{goto('workflow');window.OryviaAdvancedWorkflow?.focusStep('supplement')});
 root.querySelectorAll('[data-ml-tab]').forEach(el=>{el.onclick=()=>{state.tab=el.dataset.mlTab;render();document.querySelector('[data-ml-tab="'+state.tab+'"]')?.focus()};el.onkeydown=ev=>{const tabs=['inputs','formulas','evidence','outputs'];let n=tabs.indexOf(state.tab);if(ev.key==='ArrowRight')n=(n+1)%4;else if(ev.key==='ArrowLeft')n=(n+3)%4;else if(ev.key==='Home')n=0;else if(ev.key==='End')n=3;else return;ev.preventDefault();state.tab=tabs[n];render();document.querySelector('[data-ml-tab="'+state.tab+'"]')?.focus()}});
 root.querySelector('[data-ml-related]')?.addEventListener('click',event=>openMethod(event.currentTarget.dataset.mlRelated));
 root.querySelector('[data-ml-open]')?.addEventListener('click',()=>{const m=active(),route=routes[m.route]||m.route;if(route!=='method-library'){if(m.id==='historical_og_sets'||m.id==='historical_set_contribution'){OryviaCurrentStudy.state.tab='biology';OryviaCurrentStudy.state.biology='15'}goto(route)}else root.querySelector('[data-ml-saved]')?.focus()});
 root.querySelectorAll('[data-ml-variant]').forEach(b=>b.addEventListener('click',()=>chooseVariant(b.dataset.mlVariant)));root.querySelector('[data-ml-variant-run]')?.addEventListener('click',run);
 root.querySelector('[data-ml-example]:not([data-ml-phase]):not([data-ml-variant])')?.addEventListener('click',()=>useExample());root.querySelectorAll('[data-ml-phase]').forEach(b=>b.addEventListener('click',()=>choosePhase(b.dataset.mlPhase)));
 root.querySelector('[data-ml-template]')?.addEventListener('click',()=>reviewedModes[state.method]?selectReviewExample(root,true):useExample(true));
 root.querySelector('[data-ml-choose-file]')?.addEventListener('click',()=>root.querySelector('[data-ml-file]')?.click());
 root.querySelector('[data-ml-current]')?.addEventListener('click',()=>currentResult());
 root.querySelector('[data-ml-saved]')?.addEventListener('change',ev=>{if(ev.target.value)currentResult(ev.target.value)});
 root.querySelector('[data-ml-field-check-form]')?.addEventListener('submit',async ev=>{
  ev.preventDefault();
  const form=ev.currentTarget,button=form.querySelector('button'),status=form.querySelector('output');
  const refs=form.elements.references.files[0],preds=form.elements.predictions.files[0];
  if (!refs||!preds||button.disabled)return;
  button.disabled=true;status.textContent='';
  try{
   if(Math.max(refs.size,preds.size)>4*1024**2){status.textContent=t('fileLimit');return}
   const [{calibrateFieldChecks},a,b]=await Promise.all([import('/rice_field_checks.js'),refs.text(),preds.text()]);
   if(!form.isConnected)return;
   const ans=calibrateFieldChecks(a,b),url=URL.createObjectURL(new Blob([ans.text],{type:'text/tab-separated-values;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='field-check-adjusted-heights.tsv';document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   status.textContent=diag('fieldCheckOffset')+' '+ans.shift;
  }catch(err){status.textContent=diag(['value','headers','ids','overlap'].includes(err.message)?'fieldCheckInvalid':'fieldCheckFail')}
  finally{button.disabled=false}
 });
 root.querySelector('[data-ml-loss-import]')?.addEventListener('submit',async ev=>{
  ev.preventDefault();
  const form=ev.currentTarget, file=form.querySelector('input[type=file]').files[0];
  if(!file)return;
  const sources=Object.fromEntries([...form.querySelectorAll('[data-ml-loss-source]')].map(el=>[el.dataset.mlLossSource,el.value.trim()]));
  const method=state.method,token=beginInput(method);
  try{
   if(file.size>4*1024**2)throw Error(t('fileLimit'));
   const next=await api('/api/method-library-frozen-loss-input',{...sources,text:await file.text()});
   if(ownsInput(token)){replaceRequest(method,next);variants(method).active='mine';}
  }catch(err){if(ownsInput(token))state.error=err.message}finally{finishInput(token)}
 });
 root.querySelector('[data-ml-local-request]')?.addEventListener('change',ev=>{const field=ev.target,file=field.files[0];field.value='';openWorkflowRequest(file,root)});
 root.querySelector('[data-ml-file]')?.addEventListener('change',ev=>importInput(ev.target.files[0]));
 bindReviewTsv(root);
 root.querySelector('[data-ml-dataset]')?.addEventListener('click',useAligned);
 root.querySelector('[data-ml-cause-retry]')?.addEventListener('click',()=>{state.causeRuntime=null;render()});
 root.querySelector('[data-ml-causal-dataset]')?.addEventListener('click',useCausalAligned);
 root.querySelectorAll('[data-ml-causal-select]').forEach(el=>el.addEventListener('change',()=>{const r=structuredClone(request());r.payload[el.dataset.mlCausalSelect]=el.value;replaceRequest(state.method,r);render()}));
 root.querySelectorAll('[data-ml-causal-cov]').forEach(el=>el.addEventListener('change',()=>{const r=structuredClone(request());r.payload.covariates=[...root.querySelectorAll('[data-ml-causal-cov]:checked')].map(n=>n.dataset.mlCausalCov);replaceRequest(state.method,r);render()}));
 root.querySelectorAll('[data-ml-causal-config]').forEach(el=>el.addEventListener(el.type==='checkbox'||el.tagName==='SELECT'?'change':'input',()=>{const r=structuredClone(request());r.config={...r.config,[el.dataset.mlCausalConfig]:el.type==='checkbox'?el.checked:el.dataset.kind==='number'?editableNumber(el.value):el.value};replaceRequest(state.method,r);syncInputPreflight(root,r)}));

 root.querySelector('[data-ml-pair-trait]')?.addEventListener('change',ev=>{const r=structuredClone(request());r.payload.trait=ev.target.value;state.pairDraft.trait=ev.target.value;replaceRequest('pair_identifiability',r);render()});
 root.querySelectorAll('[data-ml-pair-choice]').forEach(el=>el.addEventListener('input',()=>{state.pairDraft[el.dataset.mlPairChoice]=el.value}));
 root.querySelector('[data-ml-pair-add]')?.addEventListener('click',()=>{const d=alignedInfo(),{a,b}=state.pairDraft,r=structuredClone(request());if(!r||r.dataset_id!==d.id||!d.haps.includes(a)||!d.haps.includes(b)||a===b||r.payload.pairs.some(p=>{const n=pairNames(p);return n.includes(a)&&n.includes(b)})){state.error=t('pairInvalid');render();return}r.payload.pairs.push([a,b]);replaceRequest('pair_identifiability',r);state.pairDraft.a='';state.pairDraft.b='';render()});
 root.querySelectorAll('[data-ml-pair-remove]').forEach(el=>el.addEventListener('click',()=>{const r=structuredClone(request());r.payload.pairs.splice(Number(el.dataset.mlPairRemove),1);replaceRequest('pair_identifiability',r);render()}));
 root.querySelector('[data-ml-pair-result]')?.addEventListener('change',ev=>{state.pairResultIndex=Number(ev.target.value);state.allMaterials=false;render()});
 root.querySelector('[data-ml-materials]')?.addEventListener('click',()=>{state.allMaterials=!state.allMaterials;render()});
 root.querySelector('[data-ml-design]')?.addEventListener('change',ev=>{const paired=ev.target.value==='paired',r=countRequest();r.synthetic=false;r.config={design:ev.target.value,methods:[paired?'mcnemar':'fisher'],confidence_level:r.config.confidence_level??.95,...(paired?{}:{sampling_design:'unspecified'})};r.payload={counts:[[null,null],[null,null]],group_labels:[t(paired?'phase':'group')+' 1',t(paired?'phase':'group')+' 2'],outcome_labels:[t('outcome')+' 1',t('outcome')+' 2']};replaceRequest(state.method,r);render()});
 root.querySelector('[data-ml-sampling]')?.addEventListener('change',ev=>{const r=countRequest();r.config.sampling_design=ev.target.value;if(ev.target.value!=='independent_binomial'){r.config.methods=['fisher'];delete r.config.optimization_points;delete r.config.pooled}replaceRequest(state.method,r);render()});
 root.querySelectorAll('[data-ml-test]').forEach(el=>el.addEventListener('change',()=>{const r=countRequest();r.config.methods=[...root.querySelectorAll('[data-ml-test]:checked')].map(x=>x.dataset.mlTest);if(!r.config.methods.includes('barnard'))delete r.config.pooled;if(!r.config.methods.some(x=>['barnard','boschloo'].includes(x)))delete r.config.optimization_points;replaceRequest(state.method,r);render()}));
 root.querySelectorAll('[data-ml-cat-number]').forEach(el=>el.addEventListener('change',()=>{const r=countRequest();r.config[el.dataset.mlCatNumber]=Number(el.value);replaceRequest(state.method,r)}));
 root.querySelector('[data-ml-pooled]')?.addEventListener('change',ev=>{const r=countRequest();r.config.pooled=ev.target.checked;replaceRequest(state.method,r)});
 root.querySelectorAll('[data-ml-count],[data-ml-category-label]').forEach(el=>el.addEventListener('input',()=>{const r=countRequest();r.synthetic=false;if(el.dataset.mlCount){const [i,j]=el.dataset.mlCount.split(',').map(Number);r.payload.counts[i][j]=el.value.trim()===''?null:Number(el.value)}else{const [kind,i]=el.dataset.mlCategoryLabel.split(',');r.payload[kind==='group'?'group_labels':'outcome_labels'][Number(i)]=el.value;root.querySelectorAll('[data-ml-category-label="'+kind+','+i+'"]').forEach(other=>{if(other!==el)other.value=el.value})}replaceRequest(state.method,r);const label=root.querySelector('.ml-source-state');if(label)label.textContent=t('userData');const b=root.querySelector('[data-ml-run]');if(b)b.disabled=state.busy||!countsReady(r)}));
 root.querySelectorAll('[data-ml-param]').forEach(el=>el.onchange=async()=>{try{const r=structuredClone(request());
 if(active()?.workstation_signal){const method=state.method,key=el.dataset.mlParam,priorResult=result()?.summary,token=beginInput(method);
 try{const c={...r.config};delete c[key];
 if(method==='orthogroup_prior_refit'&&key==='backend'&&el.value==='single_trait_eb')delete c.mash;
 if(qcMethod(method)&&key==='action'){
  if(el.value==='correct_copy'&&priorResult?.action==='audit'){
    c.reviewed_input_sha256=priorResult.reviewed_input_sha256;c.reviewed_dictionary_sha256=priorResult.reviewed_dictionary_sha256;
  }else if(el.value!=='correct_copy'){delete c.reviewed_input_sha256;delete c.reviewed_dictionary_sha256}
 }const prefix=JSON.stringify({...r,config:undefined}).slice(0,-1);const fields=JSON.stringify(c).slice(1,-1);const raw=el.type==='checkbox'?JSON.stringify(el.checked):['number','array','object'].includes(el.dataset.kind)?el.value:JSON.stringify(el.value);
 const text=prefix+',"config":{'+(fields?fields+',':'')+JSON.stringify(key)+':'+raw+'}}';const next=await api('/api/method-library-signal-input',{method_id:method,text});
 if(ownsInput(token))replaceRequest(method,next)}catch(err){if(ownsInput(token))state.error=err.message}finally{finishInput(token)}return;}
 const key=el.dataset.mlParam;
 if(state.method==='bayesian_mr_cause'){
  const value=causeFields[key]?editableNumber(el.value):el.value;
  r.config={...r.config,[key]:value};replaceRequest(state.method,r);
  if(causeFields[key])el.setAttribute?.('aria-invalid',String(!causeFieldValid(value,causeFields[key])));
  syncInputPreflight(root,r);
 }else{
  r.config[key]=el.type==='checkbox'?el.checked:el.dataset.kind==='number'?Number(el.value):['array','object'].includes(el.dataset.kind)?JSON.parse(el.value):el.value;
  replaceRequest(state.method,r);
 }}catch(err){state.error=err.message;render()}});
 root.querySelector('[data-ml-run]')?.addEventListener('click',run);
 root.querySelector('[data-ml-diagnostic-table]')?.addEventListener('click',ev=>{const wanted=ev.currentTarget.dataset.mlDiagnosticTable;if(state.table!==wanted){state.table=wanted;state.page=0;render()}document.querySelector('[data-ml-table]')?.focus({preventScroll:true})});
 root.querySelector('[data-ml-table]')?.addEventListener('change',ev=>{state.table=ev.target.value;state.page=0;render()});
 if(state.tab==='outputs'&&result()?.method_id==='functional_evidence')window.OryviaFunctionalUI?.bindSource(root,result().analysis?.candidate_provenance);
 root.querySelectorAll('[data-ml-page]').forEach(el=>el.onclick=()=>{state.page+=Number(el.dataset.mlPage);render()});
}
function restoreSaved(r){if(!r||typeof r.method_id!=='string')return;state.selectionEpoch++;const method=r.method_id;state.inputSequence[method]=(state.inputSequence[method]||0)+1;state.inputLoading[method]=false;invalidateResult(method);delete state.jobs[method];delete state.requests[method];state.error='';state.mobileCatalogOpen=false;state.topicBrowseOpen=false;state.method=method;window.OryviaResearchPaths?.selectForMethod(method);state.results[method]=r;state.tab='outputs';state.table='';state.page=0;state.pairResultIndex=0;state.allMaterials=false;render()}
window.addEventListener('oryvia-language-changed',render);
function metadataSearch(query){
 const fold=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
 const words=fold(query).split(/\s+/).filter(Boolean);
 const keywords='元数据 元數據 中继资料 中繼資料 样本标签 样本标签核对 样本标签字典 樣本標籤 樣本標籤核對 样本编号 样品标签 样本标记 元数据核对 元数据校正 保留原值 保留原始标签 原始记录 metadata metadata_dictionary sample labels identifier aliases dictionary audit retain originals original records metadonnees etiquettes metadatos etiquetas metadatuak etiketak metadades etiquetes';
 const text=fold([keywords,...L.metaEntry,...L.metaStart].join(' '));
 return Boolean(words.length)&&words.every(word=>text.includes(word));
}
function openMetadata(){
 return openMethod('measurement_qc',{metadataAudit:true});
}
function metadataPanel(m){
 if(m.id!=='measurement_qc'||!state.entryContext?.metadataAudit)return '';
 const active=variants(m.id).active==='metadata',locked=!!state.jobs[m.id]||!!state.inputLoading[m.id];
 return '<section class="ml-input-variants" data-ml-meta-panel aria-labelledby="ml-meta-title"><h3 id="ml-meta-title" tabindex="-1">'+e(t('metaEntry'))+'</h3><p>'+e(t('metaStart'))+'</p><div class="ml-actions"><button type="button" class="button" data-ml-meta-own '+(locked?'disabled':'')+'>'+e(t('metaOwn'))+'</button><button type="button" class="button" data-ml-meta-example '+(locked||active?'disabled':'')+'>'+e(t('metaExample'))+'</button></div></section>';
}
const methodInputTargets={
 functional_evidence:'[data-fe-field="candidate_genes"]',
 regional_colocalization:'[data-rc-table]',
 fixed_graph_risk:'[data-fgr-table="profiles"]',
 bayesian_gformula:'[data-ml-causal-dataset]',
 bayesian_mr_cause:'[data-ml-choose-file]',
};
let pendingMethodFocus=null,focusedMethodInput=null;
function focusMethodInput(m){
 if(!m||pendingMethodFocus!==state.selectionEpoch||state.tab!=='inputs')return;
 pendingMethodFocus=null;
 const root=document.querySelector('.ml-body');
 if(!root)return;
 const target=(methodInputTargets[m.id]?root.querySelector(methodInputTargets[m.id]):null)||root.querySelector('[data-ml-current], [data-ml-saved], [data-ml-open]')||root.querySelector('[data-ml-choose-file]');
 if(target&&!target.disabled){
  const section=target.closest?.('details');
  if(section)section.open=true;
  target.focus?.();focusedMethodInput={element:target,epoch:state.selectionEpoch};
 }
}
function openMethod(id,context=null,{focusInput=false}={}){if(typeof id!=='string'||!/^[a-z][a-z0-9_]{1,80}$/.test(id))return false;state.query='';state.filter='all';state.entryContext=context?{...context}:null;const previous=state.requests[id];if(focusInput&&savedResultMethods.has(id)&&previous&&(context?.workflow_id&&previous.workflow_id!==context.workflow_id||context?.parent_run_id&&previous.run_id!==context.parent_run_id))replaceRequest(id,undefined);switchMethod(id);if(focusInput)pendingMethodFocus=state.selectionEpoch;goto('method-library');if(focusInput)focusMethodInput(active());return true}
function followLibraryHash(){
 if(location.hash==='#method-library' && S.view!=='method-library') goto('method-library');
}
window.addEventListener('hashchange',followLibraryHash);
if(document.readyState==='complete') followLibraryHash();
else window.addEventListener('load',followLibraryHash,{once:true});
window.OryviaMethodLibrary={openMethod,openMetadata,metadataSearch,metadataTitle:()=>t('metaEntry'),render,t,state,restoreSaved,run,replaceRequest:replaceExternalRequest,canReplaceRequest:method=>!state.jobs[method]&&!state.inputLoading[method],navigationGroups:methodGroups,translations:L};
})();
