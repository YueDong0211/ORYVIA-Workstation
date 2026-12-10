/* i18n-locale-table: the single source of every workstation page name.
   Each `data-view` id has one entry: name and one-line description in
   zh-Hans, zh-Hant, en, fr, es, eu-BI, ca (in that order), its tool-library
   group and its icon. The sidebar, the tool library, the home cards, page
   headings and the assistant's navigation actions read names from here, so a
   page is called the same thing everywhere. Terms follow
   docs/terminology_ledger.tsv and gwas_studio_strings.js where they exist. */
(()=>{'use strict';
const locales=Object.freeze(['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca']);
const P={
 home:'<path d="m3 11 9-8 9 8M5 10v10h14V10M9 20v-7h6v7"/>',
 population:'<path d="M12 5v14M5 12h14"/><rect x="3" y="3" width="18" height="18" rx="3"/>',
 'research-chat':'<path d="M20 11a7 7 0 0 1-7 7H8l-5 3 1.5-5.3A7 7 0 0 1 11 4h2a7 7 0 0 1 7 7Z"/><path d="M8 9h8m-8 4h5"/>',
 'research-harness':'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
 'read-mapping':'<path d="M3 5h7M3 9h11M3 15h7M3 19h11M17 4v16M14 7l3-3 3 3M14 17l3 3 3-3"/>',
 'research-hub':'<circle cx="12" cy="12" r="8"/><path d="m15 9-2 4-4 2 2-4 4-2ZM12 2v2M12 20v2M2 12h2M20 12h2"/>',
 sources:'<path d="M4 14v6h16v-6M12 16V3M7 8l5-5 5 5"/>',
 'reference-library':'<path d="M4 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4ZM14 7a3 3 0 0 1 3-3h3v14h-3a3 3 0 0 0-3 3M7 8h4M7 12h4"/>',
 intake:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M14 6h4v5M17 10l1 1 1-1M10 18H6v-5M5 14l1-1 1 1"/>',
 workflow:'<circle cx="4" cy="5" r="2"/><circle cx="20" cy="19" r="2"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M6 5h6v4M12 15v4h6"/>',
 data:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 4v16M15 9v11M3 14h18"/>',
 gwas:'<path d="M3 20h18M5 16v-3M8 16V9M11 16V4M14 16v-5M17 16v-8M20 16v-3"/><path d="M3 8h5"/>',
 questions:'<path d="M3 4h18v13H9l-5 4v-4H3ZM8 8h8M8 12h5"/>',
 run:'<circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4Z"/>',
 study:'<path d="M5 3h10l4 4v14H5ZM15 3v5h4M8 12h8M8 16h5"/>',
 'candidate-review':'<path d="M4 6h12M4 12h8M4 18h7M14 16l3 3 5-7"/>',
 results:'<path d="M4 4v16h16M7 9h9M11 6v6M10 16h10M16 13v6"/>',
 genomic:'<path d="M4 6h16M4 18h16M6 3v6M18 15v6M9 10h6v4H9ZM12 6v4M12 14v4"/>',
 atlas:'<circle cx="12" cy="12" r="3"/><circle cx="4" cy="4" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="5" cy="20" r="2"/><circle cx="20" cy="20" r="2"/><path d="m6 6 4 4m4 0 4-4M7 18l3-4m4 0 4 4"/>',
 figures:'<path d="M4 3v17h17M7 16l4-5 4 2 5-7"/><circle cx="7" cy="16" r="1"/><circle cx="11" cy="11" r="1"/><circle cx="15" cy="13" r="1"/>',
 'research-extensions':'<path d="M3 12h3l3-7 6 14 3-7h3M12 2v3M12 19v3"/>',
 tutorials:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="m10 8 5 3-5 3ZM8 21h8M12 17v4"/>',
 'environment-structure':'<path d="M3 19h18M5 16V8M12 16V4M19 16v-5M3 6l5-2 8 4 5-2"/>',
 'phenotype-graph':'<path d="M2 12c4 0 2-8 6-8s4 16 8 16 2-8 6-8M2 12h20"/>',
 exploration:'<path d="M9 3h6M10 3v6L4 19a1 1 0 0 0 1 2h14a1 1 0 0 0 1-2L14 9V3M7 15h10"/>',
 crossdisciplinary:'<path d="M4 18c3-12 13-12 16 0M4 6c3 12 13 12 16 0M3 12h18"/><circle cx="12" cy="12" r="3"/>',
 principles:'<path d="M5 5h14M5 19h14M16 5l-6 7 6 7"/>',
 'formula-diy':'<path d="M4 6h6M7 3v6M4 17h6M15 5l5 5M20 5l-5 5M15 16h5M15 20h5"/>',
 methods:'<path d="M9 21V7a4 4 0 0 1 7-3M5 10h10M7 21h4"/>',
 'method-library':'<path d="M4 19V5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2Zm0 0a2 2 0 0 0 2 2h12M8 7h6M8 11h4"/>',
 history:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6M12 6v6l4 2"/>',
 feedback:'<path d="M3 4h18v13H9l-5 4v-4H3ZM8 9h.01M12 9h.01M16 9h.01"/>',
 biological:'<path d="M5 3c0 7 14 11 14 18M19 3c0 7-14 11-14 18M7 6h10M8 18h8M8 10h8M8 14h8"/>'
};
// [id, tool-library group, name ×7, description ×7]. `home` has no group:
// it is reached from the brand mark and the sidebar, not the tool library.
const rows=[
 ['home',null,
  ['首页','首頁','Home','Accueil','Inicio','Hasiera','Inici'],
  ['按已有数据选择入口，或按任务查找工具','依已有資料選擇入口，或依任務尋找工具','Choose an entry by the data you have, or find a tool by task','Choisir une entrée selon vos données, ou trouver un outil par tâche','Elegir una entrada según sus datos o buscar una herramienta por tarea','Aukeratu sarrera bat dituzun datuen arabera, edo bilatu tresna bat zereginaren arabera','Tria una entrada segons les teves dades o cerca una eina per tasca']],
 // Data preparation
 ['sources','prepare',
  ['输入格式与模板','輸入格式與範本','Input formats and templates','Formats d’entrée et modèles','Formatos de entrada y plantillas','Sarrera-formatuak eta txantiloiak','Formats d’entrada i plantilles'],
  ['按数据类型查看支持的格式，下载示例表','依資料類型檢視支援的格式，下載範例表','See the supported formats for each data type and download example tables','Voir les formats acceptés pour chaque type de données et télécharger des tableaux d’exemple','Ver los formatos admitidos para cada tipo de datos y descargar tablas de ejemplo','Ikusi datu mota bakoitzerako onartutako formatuak eta deskargatu adibide-taulak','Consulta els formats admesos per a cada tipus de dades i baixa taules d’exemple']],
 ['intake','prepare',
  ['格式识别与转换','格式識別與轉換','Format detection and conversion','Détection et conversion des formats','Detección y conversión de formatos','Formatuen detekzioa eta bihurketa','Detecció i conversió de formats'],
  ['扫描文件，确认行列含义，转换为标准输入','掃描檔案，確認行列含義，轉換為標準輸入','Scan files, confirm what rows and columns mean, and convert them to standard input','Analyser les fichiers, confirmer le sens des lignes et des colonnes, puis les convertir en entrée standard','Analizar los archivos, confirmar el significado de filas y columnas y convertirlos a entrada estándar','Eskaneatu fitxategiak, berretsi errenkaden eta zutabeen esanahia eta bihurtu sarrera estandarrera','Analitza els fitxers, confirma el significat de files i columnes i converteix-los a entrada estàndard']],
 ['reference-library','prepare',
  ['参考基因组与基因树','參考基因體與基因樹','Reference genomes and gene trees','Génomes de référence et arbres de gènes','Genomas de referencia y árboles génicos','Erreferentzia-genomak eta gene-zuhaitzak','Genomes de referència i arbres gènics'],
  ['选择 NCBI 组装与注释，导入参考文件，比较基因树','選擇 NCBI 組裝與註解，匯入參考檔案，比較基因樹','Select NCBI assemblies and annotations, import references and compare gene trees','Choisir des assemblages et annotations NCBI, importer des références et comparer des arbres de gènes','Elegir ensamblajes y anotaciones NCBI, importar referencias y comparar árboles génicos','Aukeratu NCBI muntaketak eta anotazioak, inportatu erreferentziak eta alderatu gene-zuhaitzak','Tria assemblatges i anotacions NCBI, importa referències i compara arbres gènics']],
 ['read-mapping','prepare',
  ['FASTQ 读段比对','FASTQ 讀段比對','FASTQ read alignment','Alignement des lectures FASTQ','Alineamiento de lecturas FASTQ','FASTQ irakurketen lerrokatzea','Alineament de lectures FASTQ'],
  ['将短读段比对到参考序列，汇总质量并导出 SAM','將短讀段比對到參考序列，彙總品質並匯出 SAM','Align short reads to a reference, summarise quality and export SAM','Aligner des lectures courtes sur une référence, résumer la qualité et exporter en SAM','Alinear lecturas cortas con una referencia, resumir la calidad y exportar SAM','Lerrokatu irakurketa laburrak erreferentzia batekin, laburbildu kalitatea eta esportatu SAM','Alinea lectures curtes amb una referència, resumeix la qualitat i exporta SAM']],
 // Association and effect estimation
 ['population','association',
  ['新建分析','新建分析','New analysis','Nouvelle analyse','Nuevo análisis','Azterketa berria','Nova anàlisi'],
  ['添加文件，核对样本与参数，在后台运行分析','新增檔案，核對樣本與參數，在背景執行分析','Add files, check samples and settings, and run the analysis in the background','Ajouter des fichiers, vérifier les échantillons et les paramètres, puis lancer l’analyse en arrière-plan','Añadir archivos, comprobar muestras y parámetros, y ejecutar el análisis en segundo plano','Gehitu fitxategiak, egiaztatu laginak eta ezarpenak, eta exekutatu azterketa atzeko planoan','Afegeix fitxers, comprova mostres i paràmetres, i executa l’anàlisi en segon pla']],
 ['research-hub','association',
  ['分析路线','分析路線','Analysis routes','Parcours d’analyse','Rutas de análisis','Azterketa-ibilbideak','Itineraris d’anàlisi'],
  ['按数据类型查看所需文件、分析步骤与结果','依資料類型檢視所需檔案、分析步驟與結果','See the required files, analysis steps and results for each data type','Voir les fichiers requis, les étapes et les résultats pour chaque type de données','Ver los archivos necesarios, los pasos y los resultados de cada tipo de datos','Ikusi datu mota bakoitzak behar dituen fitxategiak, urratsak eta emaitzak','Consulta els fitxers necessaris, els passos i els resultats de cada tipus de dades']],
 ['workflow','association',
  ['GWAS 分步流程','GWAS 分步流程','Step-by-step GWAS','GWAS pas à pas','GWAS paso a paso','GWAS urratsez urrats','GWAS pas a pas'],
  ['从表型与基因型到关联位点、LD 区间、基因注释与图形','從表現型與基因型到關聯基因座、LD 區間、基因註解與圖形','From phenotypes and genotypes to associated loci, LD intervals, gene annotation and figures','Des phénotypes et génotypes aux loci associés, intervalles LD, annotation génique et figures','De fenotipos y genotipos a loci asociados, intervalos LD, anotación génica y figuras','Fenotipo eta genotipoetatik lotutako locusetara, LD tarteetara, gene-anotaziora eta irudietara','De fenotips i genotips a loci associats, intervals LD, anotació gènica i figures']],
 ['gwas','association',
  ['导入 GWAS 汇总统计','匯入 GWAS 彙總統計','Import GWAS summary statistics','Importer des statistiques résumées de GWAS','Importar estadísticos resumidos de GWAS','Inportatu GWAS laburpen-estatistikoak','Importa estadístics resum de GWAS'],
  ['导入效应、标准误和 p 值，继续后验分析与作图','匯入效應、標準誤與 p 值，繼續後驗分析與繪圖','Import effects, standard errors and p values for posterior analysis and figures','Importer effets, erreurs types et valeurs p pour l’analyse a posteriori et les figures','Importar efectos, errores estándar y valores p para el análisis a posteriori y las figuras','Inportatu efektuak, errore estandarrak eta p balioak a posteriori azterketarako eta irudietarako','Importa efectes, errors estàndard i valors p per a l’anàlisi a posteriori i les figures']],
 ['data','association',
  ['效应估计','效應估計','Effect estimation','Estimation des effets','Estimación de efectos','Efektuen estimazioa','Estimació d’efectes'],
  ['从基因型和表型估计标记效应及其不确定性（自适应收缩 ASH）','從基因型和表現型估計標記效應及其不確定性（自適應收縮 ASH）','Estimate marker effects and their uncertainty from genotypes and phenotypes (adaptive shrinkage, ASH)','Estimer les effets des marqueurs et leur incertitude à partir des génotypes et phénotypes (rétrécissement adaptatif, ASH)','Estimar los efectos de los marcadores y su incertidumbre a partir de genotipos y fenotipos (contracción adaptativa, ASH)','Estimatu markatzaileen efektuak eta haien ziurgabetasuna genotipo eta fenotipoetatik (uzkurtze moldagarria, ASH)','Estima els efectes dels marcadors i la seva incertesa a partir de genotips i fenotips (contracció adaptativa, ASH)']],
 ['questions','association',
  ['分析模块','分析模組','Analysis modules','Modules d’analyse','Módulos de análisis','Azterketa-moduluak','Mòduls d’anàlisi'],
  ['按研究问题选择效应估计模块，查看所需数据','依研究問題選擇效應估計模組，檢視所需資料','Choose effect-estimation modules by research question and see the data each needs','Choisir les modules d’estimation des effets selon la question et voir les données requises','Elegir módulos de estimación de efectos según la pregunta y ver los datos necesarios','Aukeratu efektuen estimazio-moduluak ikerketa-galderaren arabera eta ikusi behar dituzten datuak','Tria mòduls d’estimació d’efectes segons la pregunta i consulta les dades necessàries']],
 ['run','association',
  ['运行效应估计','執行效應估計','Run effect estimation','Lancer l’estimation des effets','Ejecutar la estimación de efectos','Exekutatu efektuen estimazioa','Executa l’estimació d’efectes'],
  ['设置效应方向，运行关联与后验估计','設定效應方向，執行關聯與後驗估計','Set effect directions, then run association and posterior estimation','Définir le sens des effets, puis lancer l’association et l’estimation a posteriori','Definir la dirección de los efectos y ejecutar la asociación y la estimación a posteriori','Ezarri efektuen norabidea, eta exekutatu asoziazioa eta a posteriori estimazioa','Defineix la direcció dels efectes i executa l’associació i l’estimació a posteriori']],
 // Phenotypes and environments
 ['phenotype-graph','phenotypes',
  ['表型图信号分析','表現型圖訊號分析','Phenotype graph signal analysis','Analyse des signaux sur graphe des phénotypes','Análisis de señales en grafos de fenotipos','Fenotipoen grafo-seinaleen azterketa','Anàlisi de senyals en grafs de fenotips'],
  ['构建性状相关图，进行图傅里叶分解、滤波与主成分分析','建構性狀相關圖，進行圖傅立葉分解、濾波與主成分分析','Build a trait correlation graph for graph Fourier decomposition, filtering and PCA','Construire un graphe de corrélation des caractères pour la décomposition de Fourier sur graphe, le filtrage et l’ACP','Construir un grafo de correlación de caracteres para la descomposición de Fourier en grafos, el filtrado y el PCA','Eraiki ezaugarrien korrelazio-grafo bat grafo-Fourier deskonposiziorako, iragazketarako eta PCArako','Construeix un graf de correlació de caràcters per a la descomposició de Fourier en grafs, el filtratge i la PCA']],
 ['environment-structure','phenotypes',
  ['基因型×环境互作','基因型×環境交互作用','Genotype × environment interaction','Interaction génotype × environnement','Interacción genotipo × ambiente','Genotipo × ingurune elkarrekintza','Interacció genotip × ambient'],
  ['比较环境均值与材料响应，分解交互结构并评估稳定性','比較環境均值與材料反應，分解交互結構並評估穩定性','Compare environment means and genotype responses, decompose the interaction and assess stability','Comparer les moyennes des environnements et les réponses des génotypes, décomposer l’interaction et évaluer la stabilité','Comparar las medias ambientales y las respuestas de los genotipos, descomponer la interacción y evaluar la estabilidad','Alderatu ingurune-batezbestekoak eta genotipoen erantzunak, deskonposatu elkarrekintza eta ebaluatu egonkortasuna','Compara les mitjanes ambientals i les respostes dels genotips, descompon la interacció i avalua l’estabilitat']],
 ['research-extensions','phenotypes',
  ['胁迫、群体与进化分析','逆境、族群與演化分析','Stress, population and evolution analyses','Analyses du stress, des populations et de l’évolution','Análisis de estrés, poblaciones y evolución','Estresaren, populazioen eta eboluzioaren azterketak','Anàlisis d’estrès, poblacions i evolució'],
  ['胁迫响应、测量扰动、群体距离树、选择与漂变、多模型比较','逆境反應、測量擾動、族群距離樹、選擇與漂變、多模型比較','Stress response, measurement perturbation, population distance trees, selection and drift, model comparison','Réponse au stress, perturbations de mesure, arbres de distances entre populations, sélection et dérive, comparaison de modèles','Respuesta al estrés, perturbaciones de medida, árboles de distancias entre poblaciones, selección y deriva, comparación de modelos','Estres-erantzuna, neurketa-perturbazioak, populazioen arteko distantzia-zuhaitzak, hautespena eta jitoa, ereduen konparazioa','Resposta a l’estrès, pertorbacions de mesura, arbres de distàncies entre poblacions, selecció i deriva, comparació de models']],
 // Results and evidence
 ['results','results',
  ['候选与效应','候選與效應','Candidates and effects','Candidats et effets','Candidatos y efectos','Hautagaiak eta efektuak','Candidats i efectes'],
  ['查看效应估计、后验区间与材料稳定性','檢視效應估計、後驗區間與材料穩定性','Effect estimates, posterior intervals and accession stability','Estimations des effets, intervalles a posteriori et stabilité des accessions','Estimaciones de efectos, intervalos a posteriori y estabilidad de las accesiones','Efektu-estimazioak, a posteriori tarteak eta akzesioen egonkortasuna','Estimacions d’efectes, intervals a posteriori i estabilitat de les accessions']],
 ['candidate-review','results',
  ['候选筛选','候選篩選','Candidate filtering','Filtrage des candidats','Filtrado de candidatos','Hautagaien iragazketa','Filtratge de candidats'],
  ['按效应下界、区间是否含零与材料支持筛选候选','依效應下界、區間是否含零與材料支持篩選候選','Filter candidates by effect lower bound, whether the interval includes zero, and accession support','Filtrer les candidats selon la borne inférieure de l’effet, la présence de zéro dans l’intervalle et le support des accessions','Filtrar candidatos por el límite inferior del efecto, si el intervalo incluye el cero y el apoyo de las accesiones','Iragazi hautagaiak efektuaren beheko mugaren, tarteak zeroa barne duen eta akzesioen euskarriaren arabera','Filtra candidats pel límit inferior de l’efecte, si l’interval inclou el zero i el suport de les accessions']],
 ['crossdisciplinary','results',
  ['后验效应比较','後驗效應比較','Posterior effect comparison','Comparaison des effets a posteriori','Comparación de efectos a posteriori','Efektuen a posteriori konparazioa','Comparació d’efectes a posteriori'],
  ['比较效应、可区分的排名范围与跨条件响应结构','比較效應、可區分的排名範圍與跨條件反應結構','Compare effects, distinguishable rank ranges and response structure across conditions','Comparer les effets, les plages de rangs distinguables et la structure des réponses entre conditions','Comparar efectos, rangos distinguibles y estructura de respuesta entre condiciones','Alderatu efektuak, bereiz daitezkeen sailkapen-tarteak eta baldintzen arteko erantzun-egitura','Compara efectes, rangs distingibles i estructura de resposta entre condicions']],
 ['exploration','results',
  ['排名敏感性与风险','排名敏感性與風險','Ranking sensitivity and risk','Sensibilité du classement et risque','Sensibilidad de la clasificación y riesgo','Sailkapenaren sentikortasuna eta arriskua','Sensibilitat de la classificació i risc'],
  ['用已保存的结果检查排名敏感性、响应形状与后验风险','用已儲存的結果檢查排名敏感性、反應形狀與後驗風險','Use a saved result to check ranking sensitivity, response shape and posterior risk','Vérifier, sur un résultat enregistré, la sensibilité du classement, la forme des réponses et le risque a posteriori','Comprobar con un resultado guardado la sensibilidad de la clasificación, la forma de respuesta y el riesgo a posteriori','Egiaztatu gordetako emaitza batekin sailkapenaren sentikortasuna, erantzunaren forma eta a posteriori arriskua','Comprova amb un resultat desat la sensibilitat de la classificació, la forma de resposta i el risc a posteriori']],
 ['biological','phenotypes',
  ['生物学问题与证据','生物學問題與證據','Biological questions and evidence','Questions biologiques et preuves','Preguntas biológicas y evidencia','Galdera biologikoak eta ebidentzia','Preguntes biològiques i evidència'],
  ['按研究问题查看已有结果、所需数据与方法','依研究問題檢視已有結果、所需資料與方法','See existing results, required data and methods for each research question','Voir les résultats existants, les données requises et les méthodes pour chaque question','Ver los resultados existentes, los datos necesarios y los métodos de cada pregunta','Ikusi galdera bakoitzaren emaitzak, behar diren datuak eta metodoak','Consulta els resultats existents, les dades necessàries i els mètodes de cada pregunta']],
 ['genomic','results',
  ['位点与候选基因','基因座與候選基因','Loci and candidate genes','Loci et gènes candidats','Loci y genes candidatos','Locusak eta gene hautagaiak','Loci i gens candidats'],
  ['查看 LD 区间内的基因及注释','檢視 LD 區間內的基因及註解','Genes and annotations within LD intervals','Gènes et annotations dans les intervalles LD','Genes y anotaciones dentro de los intervalos LD','LD tarteetako geneak eta anotazioak','Gens i anotacions dins dels intervals LD']],
 ['atlas','results',
  ['交互图谱','互動圖譜','Interactive atlas','Atlas interactif','Atlas interactivo','Atlas interaktiboa','Atles interactiu'],
  ['候选关系网络、效应空间与多性状响应矩阵','候選關係網路、效應空間與多性狀反應矩陣','Candidate networks, effect space and multi-trait response matrices','Réseaux de candidats, espace des effets et matrices de réponses multicaractères','Redes de candidatos, espacio de efectos y matrices de respuesta multicarácter','Hautagaien sareak, efektu-espazioa eta ezaugarri anitzeko erantzun-matrizeak','Xarxes de candidats, espai d’efectes i matrius de resposta multicaràcter']],
 ['figures','results',
  ['作图与导出','作圖與匯出','Figures and export','Figures et export','Figuras y exportación','Irudiak eta esportazioa','Figures i exportació'],
  ['从已保存的结果生成图形与数据表','從已儲存的結果產生圖形與資料表','Make figures and data tables from saved results','Créer des figures et des tableaux à partir des résultats enregistrés','Crear figuras y tablas a partir de resultados guardados','Sortu irudiak eta datu-taulak gordetako emaitzetatik','Crea figures i taules a partir dels resultats desats']],
 ['study','results',
  ['当前研究','目前研究','Current study','Étude en cours','Estudio actual','Uneko ikerketa','Estudi actual'],
  ['查看当前输入与已打开的结果','檢視目前輸入與已開啟的結果','Current inputs and open results','Données actuelles et résultats ouverts','Entradas actuales y resultados abiertos','Uneko sarrerak eta irekitako emaitzak','Entrades actuals i resultats oberts']],
 // Methods, help and records
 ['research-chat','methods',
  ['稻引','稻引','Harness Pilot','Harness Pilot','Harness Pilot','Harness Pilot','Harness Pilot'],
  ['讨论研究设计、方法与结果','討論研究設計、方法與結果','Discuss study design, methods and results','Discuter du protocole, des méthodes et des résultats','Debatir el diseño del estudio, los métodos y los resultados','Eztabaidatu ikerketaren diseinua, metodoak eta emaitzak','Comenta el disseny de l’estudi, els mètodes i els resultats']],
 ['research-harness','methods',
  ['调参台','調參台','Tuning Bench','Banc de réglage','Banco de ajuste','Doikuntza-mahaia','Banc d’ajust'],
  ['稻引读取文件，给出带依据、可修改的 GWAS 参数','稻引讀取檔案，給出附依據、可修改的 GWAS 參數','Harness Pilot reads your files and proposes editable GWAS settings with their sources','Harness Pilot lit vos fichiers et propose des paramètres GWAS modifiables, avec leurs sources','Harness Pilot lee sus archivos y propone parámetros GWAS editables, con sus fuentes','Harness Pilotek zure fitxategiak irakurri eta GWAS ezarpen editagarriak proposatzen ditu, iturriekin','Harness Pilot llegeix els vostres fitxers i proposa paràmetres GWAS editables, amb les seves fonts']],
 ['method-library','methods',
  ['研究方法库','研究方法庫','Research method library','Bibliothèque de méthodes de recherche','Biblioteca de métodos de investigación','Ikerketa-metodoen liburutegia','Biblioteca de mètodes de recerca'],
  ['按研究问题选择方法，查看所需数据、公式与结果','依研究問題選擇方法，檢視所需資料、公式與結果','Choose methods by research question; see the data, formulas and results of each','Choisir des méthodes selon la question ; voir les données, formules et résultats de chacune','Elegir métodos según la pregunta; ver los datos, fórmulas y resultados de cada uno','Aukeratu metodoak galderaren arabera; ikusi bakoitzaren datuak, formulak eta emaitzak','Tria mètodes segons la pregunta; consulta les dades, fórmules i resultats de cadascun']],
 ['methods','methods',
  ['公式与参考文献','公式與參考文獻','Formulas and references','Formules et références','Fórmulas y referencias','Formulak eta erreferentziak','Fórmules i referències'],
  ['按分析步骤查阅公式、符号定义与文献','依分析步驟查閱公式、符號定義與文獻','Formulas, symbol definitions and references for each analysis step','Formules, définitions des symboles et références pour chaque étape','Fórmulas, definiciones de símbolos y referencias de cada paso','Azterketa-urrats bakoitzeko formulak, ikurren definizioak eta erreferentziak','Fórmules, definicions de símbols i referències de cada pas']],
 ['principles','methods',
  ['交互式模型演示','互動式模型示範','Interactive model demonstrations','Démonstrations interactives des modèles','Demostraciones interactivas de modelos','Ereduen erakustaldi interaktiboak','Demostracions interactives de models'],
  ['用合成数据调整参数，观察收缩、条件差异与响应结构','用合成資料調整參數，觀察收縮、條件差異與反應結構','Adjust parameters on synthetic data to see shrinkage, condition differences and response structure','Modifier les paramètres sur des données synthétiques pour observer le rétrécissement, les différences entre conditions et la structure des réponses','Ajustar parámetros con datos sintéticos para ver la contracción, las diferencias entre condiciones y la estructura de respuesta','Doitu parametroak datu sintetikoekin uzkurtzea, baldintzen arteko aldeak eta erantzun-egitura ikusteko','Ajusta paràmetres amb dades sintètiques per veure la contracció, les diferències entre condicions i l’estructura de resposta']],
 ['formula-diy','methods',
  ['自定义公式','自訂公式','Custom formulas','Formules personnalisées','Fórmulas personalizadas','Formula pertsonalizatuak','Fórmules personalitzades'],
  ['用自定义表达式生成辅助列与排名，来源结果保持不变','用自訂運算式產生輔助欄與排名，來源結果維持不變','Create auxiliary columns and rankings from your own expressions; source results stay unchanged','Créer des colonnes et des classements auxiliaires à partir de vos expressions ; les résultats sources restent inchangés','Crear columnas y clasificaciones auxiliares con sus propias expresiones; los resultados de origen no cambian','Sortu zutabe eta sailkapen lagungarriak zure adierazpenekin; jatorrizko emaitzak ez dira aldatzen','Crea columnes i classificacions auxiliars amb les teves expressions; els resultats d’origen no canvien']],
 ['tutorials','methods',
  ['操作教程','操作教學','Tutorials','Tutoriels','Tutoriales','Tutorialak','Tutorials'],
  ['带语音讲解和章节的示例操作','附語音解說與章節的範例操作','Example walkthroughs with narration and chapters','Démonstrations commentées, découpées en chapitres','Demostraciones narradas, divididas en capítulos','Adibide-ibilbideak, ahots-azalpenarekin eta kapituluekin','Demostracions narrades, dividides en capítols']],
 ['history','methods',
  ['分析记录','分析紀錄','Analysis history','Historique des analyses','Historial de análisis','Azterketen historia','Historial d’anàlisis'],
  ['恢复输入矩阵、查看运行并导出完整结果','恢復輸入矩陣、檢視執行並匯出完整結果','Restore input matrices, review runs and export full results','Restaurer les matrices d’entrée, consulter les exécutions et exporter les résultats complets','Recuperar matrices de entrada, consultar ejecuciones y exportar resultados completos','Berreskuratu sarrera-matrizeak, ikusi exekuzioak eta esportatu emaitza osoak','Recupera matrius d’entrada, consulta execucions i exporta resultats complets']],
 ['feedback','methods',
  ['反馈与建议','回饋與建議','Feedback and suggestions','Retours et suggestions','Comentarios y sugerencias','Iruzkinak eta iradokizunak','Comentaris i suggeriments'],
  ['报告问题、复现步骤与改进建议','回報問題、重現步驟與改進建議','Report issues, steps to reproduce them and suggestions','Signaler un problème, les étapes pour le reproduire et des suggestions','Informar de problemas, los pasos para reproducirlos y sugerencias','Jakinarazi arazoak, haiek errepikatzeko urratsak eta iradokizunak','Informa de problemes, els passos per reproduir-los i suggeriments']]
];
// Tool-library categories, in display order, and the four sidebar sections.
const groupNames={
 all:['全部工具','全部工具','All tools','Tous les outils','Todas las herramientas','Tresna guztiak','Totes les eines'],
 prepare:['数据准备','資料準備','Data preparation','Préparation des données','Preparación de datos','Datuen prestaketa','Preparació de dades'],
 association:['关联与效应','關聯與效應','Association and effects','Association et effets','Asociación y efectos','Asoziazioa eta efektuak','Associació i efectes'],
 phenotypes:['表型与环境','表現型與環境','Phenotypes and environments','Phénotypes et environnements','Fenotipos y ambientes','Fenotipoak eta inguruneak','Fenotips i ambients'],
 results:['结果与证据','結果與證據','Results and evidence','Résultats et preuves','Resultados y evidencia','Emaitzak eta ebidentzia','Resultats i evidència'],
 methods:['方法与帮助','方法與說明','Methods and help','Méthodes et aide','Métodos y ayuda','Metodoak eta laguntza','Mètodes i ajuda']
};
const sidebarNames={
 start:['工作区','工作區','Workspace','Espace de travail','Espacio de trabajo','Lan-eremua','Espai de treball'],
 analysis:['分析','分析','Analysis','Analyse','Análisis','Azterketa','Anàlisi'],
 evidence:['结果与证据','結果與證據','Results and evidence','Résultats et preuves','Resultados y evidencia','Emaitzak eta ebidentzia','Resultats i evidència'],
 resources:['资源与记录','資源與紀錄','Resources and records','Ressources et historique','Recursos e historial','Baliabideak eta historia','Recursos i historial']
};
const sidebarLayout=[['start',['home','population','research-chat']],['analysis',['data','method-library','research-extensions']],['evidence',['results','figures','genomic']],['resources',['reference-library','history']]];

const freezeAll=list=>Object.freeze(list.slice());
const entries=new Map(rows.map(([id,group,name,description])=>{
 if(name.length!==7||description.length!==7)throw new Error('route_registry: '+id+' needs seven names and descriptions');
 if(!P[id])throw new Error('route_registry: '+id+' has no icon');
 return [id,Object.freeze({id,group,name:freezeAll(name),description:freezeAll(description),icon:P[id]})];
}));
const sidebarOf=new Map(sidebarLayout.flatMap(([key,ids])=>ids.map(id=>[id,key])));
const groupOrder=Object.freeze(['prepare','association','phenotypes','results','methods']);
const index=locale=>Math.max(0,locales.indexOf(locale||window.OryviaI18n?.locale||'zh-Hans'));
const pick=(list,locale)=>list?.[index(locale)]??list?.[0]??'';
const entry=id=>entries.get(id);
const svg=(id,className='nav-icon')=>entry(id)?'<svg class="'+className+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+entry(id).icon+'</svg>':'';

const api=Object.freeze({
 locales,
 groupOrder,
 ids:()=>[...entries.keys()],
 has:id=>entries.has(id),
 entry,
 name:(id,locale)=>pick(entry(id)?.name,locale)||String(id),
 description:(id,locale)=>pick(entry(id)?.description,locale),
 // Seven-language arrays, for modules whose own string tables are indexed the same way.
 names:id=>entry(id)?.name.slice()||locales.map(()=>String(id)),
 descriptions:id=>entry(id)?.description.slice()||locales.map(()=>''),
 group:id=>entry(id)?.group||null,
 groupIds:group=>rows.filter(row=>row[1]===group).map(row=>row[0]),
 groups:()=>Object.fromEntries(groupOrder.map(key=>[key,rows.filter(row=>row[1]===key).map(row=>row[0])])),
 groupLabel:(key,locale)=>pick(groupNames[key],locale)||String(key),
 sidebar:()=>sidebarLayout.map(([key,ids])=>[key,ids.slice()]),
 sidebarGroup:id=>sidebarOf.get(id)||null,
 sidebarLabel:(key,locale)=>pick(sidebarNames[key],locale)||String(key),
 icon:svg,
 iconPaths:id=>entry(id)?.icon||''
});
// The page global; node test contexts that have no window read it from globalThis.
globalThis.OryviaRoutes=api;
if(typeof window!=='undefined')window.OryviaRoutes=api;
})();
