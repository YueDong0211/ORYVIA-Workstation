/* i18n-locale-table: the seven-language rows below (I7, GROUPS7, TYPES) and static/gwas_studio_strings.js hold all text.
   GWAS studio for the workstation shell: the Start work page and the Harness Pilot page.
   Upload -> recognise -> match -> settings -> background run -> results. Talks to /api/v1 only. */
(() => {
'use strict';
const q = (s, r = document) => r.querySelector(s);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const num = (v, d = 3) => v == null || Number.isNaN(v) ? '–' : (Math.abs(v) < 1e-3 && v !== 0 ? window.OryviaNumbers.scientific(v,2) : String(+Number(v).toFixed(d)));
const size = n => n > 1e9 ? (n / 1e9).toFixed(2) + ' GB' : n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
const lang = () => { let l = window.OryviaI18n?.locale; try { l = l || localStorage.getItem('oryvia-locale'); } catch {} return (l || 'en').startsWith('zh') ? 'zh' : 'en'; };


/* ---- seven-language strings for the data input step (order: zh-Hans, zh-Hant, en, fr, es, eu-BI, ca) ---- */
const LOCALES7 = ['zh-Hans', 'zh-Hant', 'en', 'fr', 'es', 'eu-BI', 'ca'];
const lang7 = () => { let l = window.OryviaI18n?.locale; try { l = l || localStorage.getItem('oryvia-locale'); } catch {} return LOCALES7.includes(l) ? l : 'en'; };
const t7 = row => row[Math.max(0, LOCALES7.indexOf(lang7()))] ?? row[2];
const I7 = {
  s1: ['添加数据', '新增資料', 'Add data', 'Ajouter des données', 'Añadir datos', 'Gehitu datuak', 'Afegeix dades'],
  s1_do: ['先在左侧选择数据类型，再在右侧添加一个或多个文件。不确定时选“自动识别”。', '先在左側選擇資料類型，再在右側新增一個或多個檔案。不確定時選「自動識別」。',
    'Choose a data type on the left, then add one or more files on the right. If unsure, choose “Recognise automatically”.',
    'Choisissez un type de données à gauche, puis ajoutez un ou plusieurs fichiers à droite. En cas de doute, choisissez « Reconnaissance automatique ».',
    'Elija un tipo de datos a la izquierda y añada uno o varios archivos a la derecha. Si no está seguro, elija «Reconocer automáticamente».',
    'Aukeratu datu mota ezkerrean, eta gehitu fitxategi bat edo gehiago eskuinean. Zalantzarik baduzu, aukeratu «Automatikoki ezagutu».',
    'Trieu un tipus de dades a l’esquerra i afegiu-hi un o més fitxers a la dreta. Si no n’esteu segur, trieu «Reconeix automàticament».'],
  types: ['数据类型', '資料類型', 'Data type', 'Type de données', 'Tipo de datos', 'Datu mota', 'Tipus de dades'],
  drop: ['拖放文件到这里，可一次放多个', '將檔案拖放到這裡，可一次放多個', 'Drop files here; several at once is fine', 'Déposez les fichiers ici, plusieurs à la fois si besoin',
    'Suelte aquí los archivos; puede soltar varios a la vez', 'Jaregin fitxategiak hemen; batera hainbat jar ditzakezu', 'Deixa anar els fitxers aquí; en pots deixar diversos alhora'],
  choose: ['选择文件', '選擇檔案', 'Choose files', 'Choisir des fichiers', 'Seleccionar archivos', 'Hautatu fitxategiak', 'Selecciona fitxers'],
  example: ['使用示例数据', '使用範例資料', 'Use example data', 'Utiliser des données d’exemple', 'Usar datos de ejemplo', 'Erabili adibide-datuak', 'Fes servir dades d’exemple'],
  paste: ['粘贴文本', '粘貼文本', 'Paste text', 'Coller du texte', 'Pegar texto', 'Itsatsi testua', 'Enganxa text'],
  paste_ph: ['粘贴从 Excel 或文本文件复制的行，第一行是列名。', '貼上從 Excel 或文字檔複製的列，第一列是欄名。', 'Paste rows copied from Excel or a text file. The first row holds the column names.',
    'Collez des lignes copiées depuis Excel ou un fichier texte. La première ligne contient les noms de colonnes.', 'Pegue filas copiadas de Excel o de un archivo de texto. La primera fila contiene los nombres de columna.',
    'Itsatsi Exceletik edo testu-fitxategi batetik kopiatutako errenkadak. Lehen errenkadan zutabe-izenak daude.', 'Enganxeu files copiades d’Excel o d’un fitxer de text. La primera fila conté els noms de columna.'],
  add_as: ['作为文件添加', '作為檔案新增', 'Add as file', 'Ajouter comme fichier', 'Añadir como archivo', 'Gehitu fitxategi gisa', 'Afegeix com a fitxer'],
  formats: ['格式', '格式', 'Formats', 'Formats', 'Formatos', 'Formatuak', 'Formats'],
  none: ['还没有文件', '尚無檔案', 'No files yet', 'Aucun fichier pour l’instant', 'Todavía no hay archivos', 'Oraindik ez dago fitxategirik', 'Encara no hi ha cap fitxer'],
  remove: ['移除', '移除', 'Remove', 'Retirer', 'Retirar', 'Kendu', 'Retira'],
  uploading: ['正在上传', '正在上傳', 'Uploading', 'Envoi en cours', 'Subiendo', 'Igotzen', 'S’està pujant'],
  recognised: ['识别为', '識別為', 'Recognised as', 'Reconnu comme', 'Reconocido como', 'Honela ezagutua:', 'Reconegut com a'],
  combined: ['个文件已合并', '個檔案已合併', 'files combined', 'fichiers combinés', 'archivos combinados', 'fitxategi konbinatuta', 'fitxers combinats'],
  ids_note: ['样本编号按文本匹配：S001 和 S1 是两个不同的样本。', '樣本編號依文字比對：S001 與 S1 是兩個不同的樣本。', 'Sample IDs are matched as text, so S001 and S1 are different samples.',
    'Les identifiants d’échantillon sont comparés comme du texte : S001 et S1 sont deux échantillons différents.', 'Los identificadores de muestra se comparan como texto: S001 y S1 son muestras distintas.',
    'Laginen identifikatzaileak testu gisa alderatzen dira: S001 eta S1 bi lagin desberdin dira.', 'Els identificadors de mostra es comparen com a text: S001 i S1 són mostres diferents.'],
  s2: ['核对样本和数据', '核對樣本與資料', 'Check samples and data', 'Vérifier les échantillons et les données', 'Comprobar muestras y datos', 'Egiaztatu laginak eta datuak', 'Comprova les mostres i les dades'],
  s2_do: ['只有两个文件中都出现的样本进入分析。', '只有兩個檔案中都出現的樣本才會進入分析。', 'Only samples present in both files are analysed.', 'Seuls les échantillons présents dans les deux fichiers sont analysés.',
    'Solo se analizan las muestras presentes en ambos archivos.', 'Bi fitxategietan dauden laginak bakarrik aztertzen dira.', 'Només s’analitzen les mostres presents en tots dos fitxers.'],
  s3: ['参数设置', '參數設定', 'Settings', 'Paramètres', 'Parámetros', 'Ezarpenak', 'Paràmetres'],
  s4: ['运行', '執行', 'Run', 'Lancer', 'Ejecutar', 'Exekutatu', 'Executa'],
  can_h: ['这些数据能做什么', '這些資料能做什麼', 'What this data can do', 'Ce que ces données permettent', 'Qué permiten estos datos', 'Datu hauekin zer egin daitekeen', 'Què permeten aquestes dades'],
  open: ['打开', '開啟', 'Open', 'Ouvrir', 'Abrir', 'Ireki', 'Obre'],
  here: ['在本页运行', '在本頁執行', 'Runs on this page', 'S’exécute sur cette page', 'Se ejecuta en esta página', 'Orri honetan exekutatzen da', 'S’executa en aquesta pàgina'],
  needs: ['需要：', '需要：', 'Needs: ', 'Nécessite : ', 'Necesita: ', 'Behar du: ', 'Necessita: '],
  start_title: (globalThis.OryviaRoutes?.names('population')||[]),
  start_lead: ['添加数据后，工作站判断这些数据能做哪些分析。按下“运行”之前不会计算；开始运行后，关掉窗口也会在后台算完。', '新增資料後，工作站會判斷這些資料能做哪些分析。按下「執行」之前不會計算；開始執行後，關閉視窗也會在背景算完。',
    'Add your data and the workstation lists the analyses it supports. Nothing is computed until you press Run; a started run finishes in the background even if you close the window.',
    'Ajoutez vos données : la station de travail indique les analyses possibles. Rien n’est calculé avant « Lancer » ; une analyse lancée se termine en arrière-plan même si vous fermez la fenêtre.',
    'Añada sus datos y la estación de trabajo indicará qué análisis admiten. No se calcula nada hasta pulsar «Ejecutar»; un análisis iniciado termina en segundo plano aunque cierre la ventana.',
    'Gehitu zure datuak, eta lan-estazioak zer azterketa egin daitezkeen adieraziko du. «Exekutatu» sakatu arte ez da ezer kalkulatzen; hasitako azterketa atzeko planoan amaitzen da, leihoa itxi arren.',
    'Afegiu les dades i l’estació de treball indicarà quines anàlisis permeten. No es calcula res fins que premeu «Executa»; una anàlisi iniciada acaba en segon pla encara que tanqueu la finestra.'],
};
const GROUPS7 = {
  genetic: ['遗传数据', '遺傳資料', 'Genetic data', 'Données génétiques', 'Datos genéticos', 'Datu genetikoak', 'Dades genètiques'],
  design: ['表型与设计', '表現型與設計', 'Phenotypes and design', 'Phénotypes et plan d’expérience', 'Fenotipos y diseño', 'Fenotipoak eta diseinua', 'Fenotips i disseny'],
  results: ['已有结果', '既有結果', 'Existing results', 'Résultats existants', 'Resultados existentes', 'Lehendik dauden emaitzak', 'Resultats existents'],
  genome: ['基因组与序列', '基因組與序列', 'Genomes and sequences', 'Génomes et séquences', 'Genomas y secuencias', 'Genomak eta sekuentziak', 'Genomes i seqüències'],
  field: ['田间与生理', '田間與生理', 'Field and physiology', 'Terrain et physiologie', 'Campo y fisiología', 'Landa eta fisiologia', 'Camp i fisiologia'],
};
// id, group, formats, accept attribute, names, one-line description
const TYPES = [
  ['auto', null, 'TSV · CSV · TXT · XLSX · VCF · PLINK · HapMap', '',
    ['自动识别', '自動識別', 'Recognise automatically', 'Reconnaissance automatique', 'Reconocer automáticamente', 'Automatikoki ezagutu', 'Reconeix automàticament'],
    ['任何文件都可以放这里，工作站按内容判断它是什么。', '任何檔案都可以放這裡，工作站會依內容判斷它是什麼。', 'Put any file here; the workstation reads its content to tell what it is.',
     'Déposez n’importe quel fichier : la station de travail lit son contenu pour l’identifier.', 'Ponga aquí cualquier archivo; la estación de trabajo lee su contenido para identificarlo.',
     'Jarri hemen edozein fitxategi; lan-estazioak edukia irakurtzen du zer den jakiteko.', 'Poseu aquí qualsevol fitxer; l’estació de treball en llegeix el contingut per identificar-lo.']],
  ['genotype', 'genetic', 'TSV · CSV · TXT · XLSX · VCF · PLINK (.bed/.bim/.fam, .ped/.map, .raw) · HapMap', '',
    ['基因型', '基因型', 'Genotypes', 'Génotypes', 'Genotipos', 'Genotipoak', 'Genotips'],
    ['每行一个样本或每行一个标记；0/1/2、剂量或碱基均可。按染色体分开的多个文件会合并。', '每列一個樣本或每列一個標記；0/1/2、劑量或鹼基皆可。依染色體分開的多個檔案會合併。',
     'One row per sample or per marker; 0/1/2, dosages or nucleotides. Files split by chromosome are combined.',
     'Une ligne par échantillon ou par marqueur ; 0/1/2, dosages ou nucléotides. Les fichiers séparés par chromosome sont combinés.',
     'Una fila por muestra o por marcador; 0/1/2, dosis o nucleótidos. Los archivos separados por cromosoma se combinan.',
     'Errenkada bat lagin edo markatzaile bakoitzeko; 0/1/2, dosiak edo nukleotidoak. Kromosomaka banatutako fitxategiak batu egiten dira.',
     'Una fila per mostra o per marcador; 0/1/2, dosis o nucleòtids. Els fitxers separats per cromosoma es combinen.']],
  ['haplotype', 'genetic', 'TSV · CSV · TXT · XLSX', '',
    ['单倍型', '單倍型', 'Haplotype', 'Haplotype', 'Haplotipo', 'Haplotipoa', 'Haplotip'],
    ['单倍型或携带模式矩阵：0/1 携带或类别标签，用于效应估计和关联分析。', '單倍型或攜帶模式矩陣：0/1 攜帶或類別標籤，用於效應估計與關聯分析。',
     'Haplotype or carrier-pattern matrix: 0/1 carrier status or category labels, for haplotype effect analysis and association.',
     'Matrice d’haplotypes ou de profils de porteurs : statut 0/1 ou étiquettes de catégorie, pour l’analyse des effets d’haplotypes et l’association.',
     'Matriz de haplotipos o de patrones de portadores: estado 0/1 o etiquetas de categoría, para el análisis de efectos de haplotipos y la asociación.',
     'Haplotipo edo eramaile-ereduen matrizea: 0/1 egoera edo kategoria-etiketak, haplotipo-efektuen azterketarako eta asoziaziorako.',
     'Matriu d’haplotips o de patrons de portadors: estat 0/1 o etiquetes de categoria, per a l’anàlisi d’efectes d’haplotips i l’associació.']],
  ['variant_map', 'genetic', 'TSV · CSV · .bim · .map', '',
    ['位点位置', '基因座位置', 'Marker positions', 'Positions des marqueurs', 'Posiciones de los marcadores', 'Markatzaileen posizioak', 'Posicions dels marcadors'],
    ['marker_id、chromosome、position，可加 ref、alt、effect_allele；曼哈顿图按染色体排列需要它。', 'marker_id、chromosome、position，可加 ref、alt、effect_allele；曼哈頓圖依染色體排列需要它。',
     'marker_id, chromosome and position, optionally ref, alt and effect_allele; needed to order a Manhattan plot by chromosome.',
     'marker_id, chromosome et position, éventuellement ref, alt et effect_allele ; nécessaire pour ordonner un graphique de Manhattan par chromosome.',
     'marker_id, chromosome y position, y opcionalmente ref, alt y effect_allele; necesario para ordenar un gráfico de Manhattan por cromosoma.',
     'marker_id, chromosome eta position, eta aukeran ref, alt eta effect_allele; Manhattan grafikoa kromosomaka ordenatzeko behar da.',
     'marker_id, chromosome i position, i opcionalment ref, alt i effect_allele; cal per ordenar un gràfic de Manhattan per cromosoma.']],
  ['kinship', 'genetic', 'TSV · CSV', '',
    ['亲缘关系矩阵', '親緣關係矩陣', 'Kinship matrix', 'Matrice d’apparentement', 'Matriz de parentesco', 'Ahaidetasun-matrizea', 'Matriu de parentiu'],
    ['n×n 样本亲缘关系矩阵，用于混合线性模型（MLM）。', 'n×n 樣本親緣關係矩陣，用於混合線性模型（MLM）。', 'An n × n sample relationship matrix for the mixed linear model (MLM).',
     'Matrice n × n d’apparentement entre échantillons, pour le modèle linéaire mixte (MLM).', 'Matriz n × n de parentesco entre muestras, para el modelo lineal mixto (MLM).',
     'Laginen arteko n × n ahaidetasun-matrizea, eredu lineal mistorako (MLM).', 'Matriu n × n de parentiu entre mostres, per al model lineal mixt (MLM).']],
  ['phenotype', 'design', 'TSV · CSV · TXT · XLSX', '',
    ['表型', '表現型', 'Phenotype', 'Phénotype', 'Fenotipo', 'Fenotipoa', 'Fenotip'],
    ['每行一个样本：一列编号，其余为数值性状。多个年份或地点的表会按样本编号合并。', '每列一個樣本：一欄編號，其餘為數值性狀。多個年份或地點的表會依樣本編號合併。',
     'One row per sample: an ID column and numeric traits. Tables from several years or sites are joined on sample ID.',
     'Une ligne par échantillon : une colonne d’identifiants et des caractères numériques. Les tableaux de plusieurs années ou sites sont joints par identifiant.',
     'Una fila por muestra: una columna de identificadores y caracteres numéricos. Las tablas de varios años o sitios se unen por identificador.',
     'Errenkada bat lagin bakoitzeko: identifikatzaile-zutabe bat eta zenbakizko ezaugarriak. Urte edo leku desberdinetako taulak identifikatzailearen arabera batzen dira.',
     'Una fila per mostra: una columna d’identificadors i caràcters numèrics. Les taules de diversos anys o llocs s’uneixen per identificador.']],
  ['covariates', 'design', 'TSV · CSV · TXT · XLSX', '',
    ['协变量', '協變數', 'Covariates', 'Covariables', 'Covariables', 'Kobariatuak', 'Covariables'],
    ['每行一个样本的数值列，例如批次、环境或已有主成分。', '每列一個樣本的數值欄，例如批次、環境或既有主成分。', 'Numeric columns per sample, such as batch, environment or existing principal components.',
     'Colonnes numériques par échantillon, comme le lot, l’environnement ou des composantes principales existantes.', 'Columnas numéricas por muestra, como lote, ambiente o componentes principales existentes.',
     'Lagin bakoitzeko zenbakizko zutabeak, adibidez sorta, ingurunea edo lehendik dauden osagai nagusiak.', 'Columnes numèriques per mostra, com ara el lot, l’entorn o components principals existents.']],
  ['groups', 'design', 'TSV · CSV', '',
    ['样本分组', '樣本分組', 'Sample groups', 'Groupes d’échantillons', 'Grupos de muestras', 'Lagin-taldeak', 'Grups de mostres'],
    ['每个样本所属的亚群或处理组。', '每個樣本所屬的亞群或處理組。', 'The subpopulation or treatment group of each sample.', 'La sous-population ou le groupe de traitement de chaque échantillon.',
     'La subpoblación o el grupo de tratamiento de cada muestra.', 'Lagin bakoitzaren azpipopulazioa edo tratamendu-taldea.', 'La subpoblació o el grup de tractament de cada mostra.']],
  ['environment', 'design', 'TSV · CSV · XLSX', '',
    ['环境与试验', '環境與試驗', 'Environments and trials', 'Environnements et essais', 'Ambientes y ensayos', 'Inguruneak eta saiakuntzak', 'Entorns i assaigs'],
    ['地点、年份和环境变量，用于环境结构和基因型×环境比较。', '地點、年份與環境變數，用於環境結構與基因型×環境比較。', 'Sites, years and environmental variables, for environment structure and genotype × environment interaction (G×E) comparison.',
     'Sites, années et variables environnementales, pour la structure des environnements et l’interaction génotype × environnement.', 'Sitios, años y variables ambientales, para la estructura ambiental y la interacción genotipo × ambiente.',
     'Lekuak, urteak eta ingurune-aldagaiak, ingurune-egiturarako eta genotipo × ingurune elkarreraginerako.', 'Llocs, anys i variables ambientals, per a l’estructura d’entorns i la interacció genotip × entorn.']],
  ['gwas_summary', 'results', 'TSV · CSV · TXT (rMVP · GEMMA · PLINK)', '',
    ['GWAS 汇总统计', 'GWAS 彙總統計', 'GWAS summary statistics', 'Statistiques résumées de GWAS', 'Estadísticos resumidos de GWAS', 'GWAS laburpen-estatistikoak', 'Estadístics resum de GWAS'],
    ['已有关联结果：标记、效应、标准误和 p 值，用于后验效应和作图。', '既有關聯結果：標記、效應、標準誤與 p 值，用於後驗效應與作圖。', 'Existing association results: marker, effect, standard error and p value, for posterior effects and figures.',
     'Résultats d’association existants : marqueur, effet, erreur type et valeur p, pour les effets a posteriori et les figures.', 'Resultados de asociación existentes: marcador, efecto, error estándar y valor p, para efectos a posteriori y figuras.',
     'Lehendik dauden asoziazio-emaitzak: markatzailea, efektua, errore estandarra eta p balioa, a posteriori efektuetarako eta irudietarako.', 'Resultats d’associació existents: marcador, efecte, error estàndard i valor p, per a efectes a posteriori i figures.']],
  ['reference', 'genome', 'FASTA · GFF3 · GTF · NCBI .zip', '.fa,.fasta,.fna,.gz,.gff,.gff3,.gtf,.zip',
    ['参考基因组与注释', '參考基因體與註解', 'Reference genome and annotation', 'Génome de référence et annotation', 'Genoma de referencia y anotación', 'Erreferentzia-genoma eta anotazioa', 'Genoma de referència i anotació'],
    ['组装序列和基因注释，用于位点与基因注释、基因组比较。', '組裝序列與基因註解，用於基因座與基因註解、基因組比較。', 'Assembly sequences and gene annotation, for locus and gene annotation and genome comparison.',
     'Séquences d’assemblage et annotation des gènes, pour l’annotation des locus et des gènes et la comparaison de génomes.', 'Secuencias del ensamblaje y anotación génica, para la anotación de loci y genes y la comparación de genomas.',
     'Mihiztadura-sekuentziak eta gene-anotazioa, loci eta geneen anotaziorako eta genomen konparaziorako.', 'Seqüències de l’assemblatge i anotació gènica, per a l’anotació de loci i gens i la comparació de genomes.']],
  ['sequences', 'genome', 'FASTA · aligned FASTA · PHYLIP · Newick', '.fa,.fasta,.faa,.aln,.phy,.nwk',
    ['序列与比对', '序列與比對', 'Sequences and alignments', 'Séquences et alignements', 'Secuencias y alineamientos', 'Sekuentziak eta lerrokatzeak', 'Seqüències i alineaments'],
    ['基因或蛋白序列、多序列比对，用于基因树和基因家族。', '基因或蛋白序列、多序列比對，用於基因樹與基因家族。', 'Gene or protein sequences and multiple alignments, for gene trees and gene families.',
     'Séquences de gènes ou de protéines et alignements multiples, pour les arbres de gènes et les familles de gènes.', 'Secuencias de genes o proteínas y alineamientos múltiples, para árboles génicos y familias génicas.',
     'Gene edo proteina-sekuentziak eta lerrokatze anitzak, gene-zuhaitzetarako eta gene-familietarako.', 'Seqüències de gens o proteïnes i alineaments múltiples, per a arbres gènics i famílies gèniques.']],
  ['reads', 'genome', 'FASTQ · BAM', '.fastq,.fq,.gz,.bam',
    ['测序读段', '定序讀段', 'Sequencing reads', 'Lectures de séquençage', 'Lecturas de secuenciación', 'Sekuentziazio-irakurketak', 'Lectures de seqüenciació'],
    ['原始读段或比对结果，用于读段比对。', '原始讀段或比對結果，用於讀序比對。', 'Raw reads or aligned reads, for read alignment.', 'Lectures brutes ou alignées, pour l’alignement des lectures.',
     'Lecturas crudas o alineadas, para el mapeo de lecturas.', 'Irakurketa gordinak edo lerrokatuak, irakurketen mapaketarako.', 'Lectures en brut o alineades, per al mapatge de lectures.']],
  ['trials', 'field', 'TSV · CSV', '',
    ['试验产量与播种名册', '試驗產量與播種名冊', 'Trial yields and sowing lists', 'Rendements d’essais et listes de semis', 'Rendimientos de ensayos y listas de siembra', 'Saiakuntzen etekinak eta erein-zerrendak', 'Rendiments d’assaigs i llistes de sembra'],
    ['历年产量和新试验播种名册，用于跨环境标记效应。', '歷年產量與新試驗播種名冊，用於跨環境標記效應。', 'Past yields and the sowing list of a new trial, for marker effects across environments.',
     'Rendements passés et liste de semis d’un nouvel essai, pour les effets des marqueurs entre environnements.', 'Rendimientos anteriores y lista de siembra de un nuevo ensayo, para efectos de marcadores entre ambientes.',
     'Aurreko etekinak eta saiakuntza berri baten erein-zerrenda, inguruneen arteko markatzaile-efektuetarako.', 'Rendiments anteriors i llista de sembra d’un assaig nou, per als efectes dels marcadors entre entorns.']],
  ['spectra', 'field', 'TSV · CSV', '',
    ['叶片光谱', '葉片光譜', 'Leaf spectra', 'Spectres foliaires', 'Espectros foliares', 'Hosto-espektroak', 'Espectres foliars'],
    ['反射光谱与叶绿素测定值，用于叶绿素校准。', '反射光譜與葉綠素測定值，用於葉綠素校準。', 'Reflectance spectra and chlorophyll measurements, for chlorophyll calibration.',
     'Spectres de réflectance et mesures de chlorophylle, pour l’étalonnage de la chlorophylle.', 'Espectros de reflectancia y mediciones de clorofila, para la calibración de la clorofila.',
     'Islapen-espektroak eta klorofila-neurketak, klorofilaren kalibraziorako.', 'Espectres de reflectància i mesures de clorofil·la, per al calibratge de la clorofil·la.']],
];
const TYPE_BY_ID = Object.fromEntries(TYPES.map(r => [r[0], r]));

const STR = () => window.OryviaGwasStrings;
const li = () => Math.max(0, LOCALES7.indexOf(lang7()));
const pick = row => Array.isArray(row) ? (row[li()] ?? row[2]) : row;
const fill = (text, args) => String(text ?? '').replace(/\{(\d+)\}/g, (_, i) => args[+i] ?? '');
const t = (k, ...a) => {
  const v = STR().S[k];
  if (v === undefined) return k;
  if (Array.isArray(v) && Array.isArray(v[0])) return v[li()] ?? v[2];
  if (Array.isArray(v)) return fill(pick(v), a);
  return Object.fromEntries(Object.entries(v).map(([key, row]) => [key, fill(pick(row), a)]));
};
const encName = id => pick(STR().ENC[id]) || id;
const capName = c => pick(STR().CAP[c.id]) || c.label;
// Codes whose English message names the file, marker or value at fault keep it as a detail.
const ERR_DETAIL = new Set(['duplicate_markers', 'empty_file', 'mixed_genotype_tokens', 'vcf_without_header', 'invalid_request', 'counted_allele_conflict', 'allele_mismatch', 'variant_map_columns', 'matrix_labels_not_samples']);
const errText = e => {
  if (e.code === 'invalid_plan_setting' && e.params) {
    const {field, kind, allowed} = e.params;
    if (kind === 'number') return `${t('p')[field] || field} · ${numericHint(e.params)}`;
    if (kind === 'traits') return t('param_traits_needed');
    if (kind === 'choice' && allowed) return `${t('p')[field] || t('model_label')} · ${allowed.join(' / ')}`;
  }
  const coded = e.code && STR().ERR[e.code] ? fill(pick(STR().ERR[e.code]), Object.values(e.params || {})) : null;
  if (coded) return ERR_DETAIL.has(e.code) && e.message && lang7() !== 'en' ? `${coded} (${e.message})` : coded;
  return lang7().startsWith('zh') && window.OryviaI18n?.translate ? window.OryviaI18n.translate(e.message || String(e)) : (e.message || String(e));
};
function reasonText(k, params, plan) {
  const R = STR().REASON, n = plan.input_shape?.matched_samples;
  if (params[k].set_by_user && params[k].domain) return t('param_applied', params[k].value);
  if (k === 'structure_pcs') {
    const ev = params[k].evidence;
    if (!ev) return fill(pick(R.structure_rule), [n]);
    const stats = (ev.tests || []).slice(0, Math.max(1, ev.recommended_components + 1)).map(x => `PC${x.component} TW=${x.statistic.toFixed(2)}`).join(', ');
    if (ev.recommended_components !== params[k].value) return t('param_applied', params[k].value);
    return fill(pick(ev.recommended_components ? R.structure_tw : R.structure_none), [n, params[k].value, stats]);
  }
  if (k === 'traits') return fill(pick(R.traits), [(params.traits.default || params.traits.value).length]);
  if (!R[k]) return lang7().startsWith('zh') ? params[k].reason_zh || params[k].reason || '' : params[k].reason || '';
  return fill(pick(R[k]), [n, params[k].value, params[k].domain?.max]);
}
const G = {goal: 'auto', type: 'auto', files: [], dataset: null, plan: null, overrides: {}, numericDrafts: {}, fieldErrors: new Set(), pendingSettings: new Set(), mode: 'population', page: 'new', runId: null, trait: null, offset: 0, poll: null, building: false};

// Uploaded files stay on the server; the list and choices survive a page reload in this tab.
const STORE_KEY = 'oryvia-gwas-session-v1';
function save() {
  const files = G.files.filter(f => f.upload_id).map(({key, name, size, type, upload_id, role, encoding, id_column, idChoices, example, sha256}) => ({key, name, size, type, upload_id, role, encoding, id_column, idChoices, example, sha256}));
  try { sessionStorage.setItem(STORE_KEY, JSON.stringify({goal: G.goal, type: G.type, overrides: G.overrides, numericDrafts: G.numericDrafts, files})); } catch {}
}
function restore() {
  try {
    const s = JSON.parse(sessionStorage.getItem(STORE_KEY) || 'null');
    if (s && Array.isArray(s.files)) {
      const numericDrafts = s.numericDrafts || {};
      Object.assign(G, {goal: s.goal || 'auto', type: s.type || 'auto', overrides: s.overrides || {}, numericDrafts,
        pendingSettings: new Set(Object.keys(numericDrafts)), files: s.files.map(f => ({...f, progress: 1}))});
    }
  } catch {}
}
restore();
const grouped = v => v == null ? '–' : Number(v).toLocaleString(lang7());
const root = () => q('#app');
const view = () => (typeof S !== 'undefined' ? S.view : null);
const toastMsg = m => (typeof toast === 'function' ? toast(m) : null);

async function token(fresh = false) {
  if (!fresh && typeof S !== 'undefined' && S.token) return S.token;
  const b = await (await fetch('/api/bootstrap', {cache: 'no-store'})).json();
  if (typeof S !== 'undefined') S.token = b.token;
  return b.token;
}
// A restarted service issues a new token; fetch it once and repeat the request before reporting.
async function api(path, body, retried = false) {
  const opts = body === undefined ? {} : {method: 'POST', headers: {'Content-Type': 'application/json', 'X-Workstation-Token': await token(retried)}, body: JSON.stringify(body)};
  const r = await fetch(path, opts);
  if (r.status === 403 && body !== undefined && !retried) return api(path, body, true);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = r.status === 403 && body !== undefined ? {code: 'token_expired', message: 'Reload the workstation.'} : (data.error || {});
    const err = new Error(typeof e === 'string' ? e : e.message || r.statusText); if (typeof e === 'object') Object.assign(err, e); if(data.diagnostic)err.diagnostic=data.diagnostic; throw err;
  }
  return data;
}

function upload(file, entry) {
  return token().then(first => new Promise((resolve, reject) => {
    let tok = first, renewed = false, waits = 0;
    const send = () => {
      if (!G.files.includes(entry)) return resolve(null);
      const x = new XMLHttpRequest();
      x.open('POST', '/api/v1/files?filename=' + encodeURIComponent(file.name));
      x.setRequestHeader('Content-Type', 'application/octet-stream');
      x.setRequestHeader('X-Workstation-Token', tok);
      entry.abortUpload = () => x.abort();
      x.upload.onprogress = e => { if (e.lengthComputable) { entry.progress = e.loaded / e.total; const bar = q(`[data-gs-progress="${entry.key}"] i`); if (bar) bar.style.width = Math.round(entry.progress * 100) + '%'; } };
      x.onload = () => {
        if (x.status === 409 && waits++ < 2) return setTimeout(send, 800);
        if (x.status === 403 && !renewed) { renewed = true; return token(true).then(fresh => { tok = fresh; send(); }, () => reject(new Error(pick(STR().ERR.token_expired)))); }
        if (x.status === 403) return reject(new Error(pick(STR().ERR.token_expired)));
        let d = {}; try { d = JSON.parse(x.responseText); } catch {}
        if (x.status === 201) resolve(d);
        else {const issue=typeof d.error==='object'&&d.error?d.error:d;reject(Object.assign(new Error(issue.message || d.error || 'Upload failed'), {code:issue.code, diagnostic:issue.diagnostic || issue.details, hint:issue.hint}));}
      };
      x.onerror = () => reject(new Error('Upload failed'));
      x.onabort = () => resolve(null);
      x.send(file);
    };
    send();
  }));
}
let queue = Promise.resolve();
// SHA-256 of the file's bytes as hex. A file whose digest is already in the list is refused before upload.
async function fileSha256(file) {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function inputFiles() {
  return G.files.map(f => ({upload_id: f.upload_id, type: f.type && f.type !== 'auto' ? f.type : undefined, role: f.role, encoding: f.encoding, id_column: f.id_column}));
}
const inputKey = () => JSON.stringify(inputFiles());
const inputsMatch = () => G.inputKey === inputKey();
const pendingUpload = () => G.files.some(f => !f.upload_id && !f.error);
const failedUpload = () => G.files.some(f => f.error);
function queueUpload(entry) {
  queue = queue.then(async () => {
    if (!G.files.includes(entry)) return;
    const file = entry.file;
    entry.sha256 ??= await fileSha256(file).catch(() => null);
    if (!G.files.includes(entry)) return;
    const same = entry.sha256 && G.files.find(f => f !== entry && f.upload_id && f.sha256 === entry.sha256);
    if (same) { G.files = G.files.filter(f => f !== entry); toastMsg(t('dup_file', file.name)); return; }
    try {
      const result = await upload(file, entry);
      if (result && G.files.includes(entry)) {
        entry.upload_id = result.upload_id;
        delete entry.file;
      }
    } catch (error) {
      if (G.files.includes(entry)) { entry.error = error.message; entry.issue = error; }
    } finally { delete entry.abortUpload; }
  });
}
function addFiles(list, type = G.type, {example = false} = {}) {
  if (!list.length) return;
  for (const file of list) {
    const entry = {key: Math.random().toString(36).slice(2), name: file.name, size: file.size, progress: 0, type, example, file};
    G.files.push(entry);
    queueUpload(entry);
  }
  paint();
  queue.then(buildDataset);
}
function retryUpload(entry) {
  if (!entry?.file || !entry.error) return;
  delete entry.error;
  delete entry.issue;
  entry.progress = 0;
  queueUpload(entry);
  paint();
  queue.then(buildDataset);
}
// Loading the example again replaces example files retained by a restored session.
const isExampleFile = f => f.example || /^example_(genotype|phenotype)[.]tsv$/.test(f.name || '');
async function useExample() {
  const removed = G.files.filter(isExampleFile);
  G.files = G.files.filter(f => !isExampleFile(f));
  removed.forEach(file => file.abortUpload?.());
  paint();
  for (const name of ['genotype', 'phenotype']) addFiles([new File([await (await fetch('/api/v1/examples/' + name + '.tsv')).blob()], 'example_' + name + '.tsv', {type: 'text/tab-separated-values'})], name, {example: true});
}
// Builds can overlap (each uploaded file starts one). Only the newest build may store its answer:
// an older answer that arrives later would otherwise replace the dataset with a file list that is already out of date.
async function buildDataset(restoring = false) {
  const files = inputFiles(), key = JSON.stringify(files);
  const seq = G.buildSeq = (G.buildSeq || 0) + 1;
  const current = () => seq === G.buildSeq && key === inputKey();
  G.runError = null;
  if (!files.length) {
    Object.assign(G, {dataset: null, inputKey: key, datasetError: null, plan: null, planError: null, planBusy: false, building: false});
    paint();
    return;
  }
  if (pendingUpload() || failedUpload()) {
    G.building = false; G.planBusy = false;
    paint();
    return;
  }
  G.building = true; paint();
  try {
    const dataset = await api('/api/v1/datasets', {files});
    if (!current()) return;
    if (dataset.dataset_id !== G.dataset?.dataset_id) {
      G.plan = null;
      const traits = dataset.files?.find(file => file.role === 'phenotype')?.traits;
      if (Array.isArray(traits) && Array.isArray(G.overrides.traits) && G.overrides.traits.some(name => !traits.some(trait => trait.name === name))) delete G.overrides.traits;
      if (dataset.files?.find(file => file.role === 'genotype')?.format !== 'vcf') delete G.overrides.dosage_field;
    }
    G.dataset = dataset;
    G.inputKey = key;
    G.datasetError = null;
    if (G.dataset.ready) await buildPlan(); else { G.plan = null; G.planError = null; G.planBusy = false; }
    if (!current()) return;
  } catch (e) {
    if (!current()) return;
    G.dataset = null; G.plan = null; G.planError = null; G.planBusy = false;
    G.inputKey = key;
    // Keep the file list visible so the user can correct one file without losing the others.
    G.datasetError = e;
    const diagnostic=e.details || e.diagnostic;
    const entry=diagnostic && G.files.find(file=>file.upload_id===diagnostic.upload_id);
    if(entry && Array.isArray(diagnostic.indexed_candidates))entry.idChoices=diagnostic.indexed_candidates;
  }
  G.building = false; paint();
}
async function buildPlan() {
  const dataset = G.dataset;
  if (!dataset?.ready || !inputsMatch() || failedUpload() || pendingUpload()) return;
  const key = G.inputKey;
  const seq = G.planSeq = (G.planSeq || 0) + 1;
  const current = () => G.dataset === dataset && G.planSeq === seq && key === inputKey();
  G.planBusy = true;
  G.runError = null;
  refreshSettingsStatus();
  try {
    const plan = await api('/api/v1/plans', {dataset_id: dataset.dataset_id, overrides: {...G.overrides}});
    if (!current()) return;
    G.plan = plan;
    G.planError = null;
  } catch (error) {
    if (!current()) return;
    G.planError = error;
    if (!G.plan && Object.keys(G.overrides).length) {
      // A reopened draft can be outside the domain of newly matched samples.
      // Load their plan so the user can correct the saved values in place.
      try {
        const defaults = await api('/api/v1/plans', {dataset_id: dataset.dataset_id, overrides: {}});
        if (current()) G.plan = defaults;
      } catch {
        // Keep the original error visible when the defaults request fails too.
      }
    }
  } finally {
    if (current()) G.planBusy = false;
  }
}
function planReadyToRun() {
  return G.dataset?.ready && inputsMatch() && !failedUpload() && !pendingUpload() &&
    G.plan && !G.building && !G.planBusy && !G.planError && !G.fieldErrors.size && !G.pendingSettings.size && !G.submitting;
}
function settingsStatus() {
  if (failedUpload()) return t('param_upload_failed');
  if (pendingUpload()) return t('param_upload_pending');
  if (G.building || G.planBusy || !inputsMatch()) return t('param_checking');
  if (G.fieldErrors.size || G.planError) return t('param_fix');
  if (G.pendingSettings.size) return t('param_pending');
  return '';
}
function refreshSettingsStatus() {
  const run = q('#gsRun'), feedback = q('#gsRunStatus'), apply = q('#gsApply');
  if (run) run.disabled = !planReadyToRun();
  if (feedback) feedback.textContent = settingsStatus();
  if (apply) apply.disabled = !G.pendingSettings.size;
}
function numericDomain(key, setting) {
  if (setting?.domain) return setting.domain;
  if (['maf_min', 'missing_max', 'sample_missing_max'].includes(key)) return {min: 0, max: key === 'maf_min' ? .5 : 1, integer: false};
  return {min: key === 'block_size' ? 1 : 0, max: Number.MAX_SAFE_INTEGER, integer: true};
}
function decimalParts(text) {
  const [mantissa, power = '0'] = text.split(/[eE]/);
  const [whole, fraction = ''] = mantissa.replace(/^[+-]/, '').split(/[.,]/);
  const trimmed = (whole + fraction).replace(/^0+/, '');
  const digits = trimmed.replace(/0+$/, '');
  return {digits, exponent: Number(power) + trimmed.length - fraction.length, negative: !!digits && mantissa.startsWith('-')};
}
function compareDecimal(a, b) {
  if (!a.digits || !b.digits) return a.digits ? (a.negative ? -1 : 1) : b.digits ? (b.negative ? 1 : -1) : 0;
  if (a.negative !== b.negative) return a.negative ? -1 : 1;
  const order = Math.sign(a.exponent - b.exponent) || (a.digits < b.digits ? -1 : a.digits > b.digits ? 1 : 0);
  return a.negative ? -order : order;
}
function numericValue(raw, domain) {
  const text = raw.trim();
  if (!text) return undefined;
  const n = Number(text.replace(',', '.'));
  if (!/^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(text) || !Number.isFinite(n) ||
      (domain.integer && !Number.isSafeInteger(n)) || n < domain.min || n > domain.max) return null;
  const decimal = decimalParts(text);
  // Binary64 can round a non-integer or a value outside a closed bound onto its endpoint.
  if (decimal.digits && (n === 0 || (domain.integer && decimal.exponent < decimal.digits.length))) return null;
  if (n === domain.min && compareDecimal(decimal, decimalParts(String(domain.min))) < 0) return null;
  if (n === domain.max && compareDecimal(decimal, decimalParts(String(domain.max))) > 0) return null;
  return n;
}

/* ------------------------------------------------------------------ rendering */
function render(mode) {
  G.mode = mode;
  G.renderEpoch = (G.renderEpoch || 0) + 1;
  clearTimeout(G.poll);
  if (!G.restored) { G.restored = true; if (G.files.length && !G.dataset) buildDataset(true); }
  const app = root(); if (!app) return;
  if (mode === 'harness' && G.page === 'runs') G.page = 'new';
  if (mode === 'harness') {
    const section = document.createElement('section');
    section.id = 'gsHarness'; section.className = 'gs'; section.setAttribute('data-no-i18n', '');
    section.innerHTML = harnessHead() + '<div id="gsBody"></div>';
    app.replaceChildren(section);
  } else {
    app.innerHTML = `<section class="gs" data-no-i18n>${popHead()}<div id="gsBody"></div></section>`;
  }
  qa('[data-gs-tab]').forEach(b => b.onclick = () => { G.page = b.dataset.gsTab; render(G.mode); });
  paint();
}
function popHead() {
  return `<header class="gs-head"><h1>${esc(t7(I7.start_title))}</h1>    <div class="gs-tabs" role="tablist">${['new', 'runs'].map(p => `<button role="tab" aria-selected="${G.page === p || (p === 'runs' && G.page === 'run')}" data-gs-tab="${p}">${t(p === 'new' ? 'tab_input' : 'tab_runs')}</button>`).join('')}</div></header>`;
}
function harnessHead() {
  return `<header class="gs-head gs-bench-head"><h1>${esc(t('bench'))}</h1>
    <a href="#research-chat">${esc(t('har_name'))}</a><p class="gs-lead">${t('har_lead')}</p></header>
    <details class="gs-skills"><summary>${t('skills_h')}</summary>
      <dl>${STR().SKILLS.map(pick).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl><p class="gs-note">${t('rule_note')}</p></details>`;
}
function paint() {
  save();
  const body = q('#gsBody'); if (!body) return;
  if (G.page === 'runs') return runsPage(body);
  if (G.page === 'run') return runPage(body, G.runId);
  const focused = document.activeElement;
  const focusId = body.contains?.(focused) ? focused.id : null;
  const selection = focusId && focused.value != null && typeof focused.selectionStart === 'number'
    ? [focused.value, focused.selectionStart, focused.selectionEnd, focused.selectionDirection] : null;
  const d = G.dataset, reached = [true, !!d || !!G.datasetError, !!(d?.ready && G.plan), !!(d?.ready && G.plan)];
  const nav = `<ol class="gs-stepnav">${t('steps_nav').map((n, i) => `<li class="${reached[i] ? 'is-on' : ''}"><button type="button" data-gs-jump="${i}"><span>${i + 1}</span>${n}</button></li>`).join('')}</ol>`;
  const steps = nav + `<ol class="gs-steps">${stepFiles()}${stepCheck()}${stepSettings()}${stepRun()}</ol>`;
  body.innerHTML = G.mode === 'harness'
    ? `<section class="gs-bench" aria-label="${esc(t('bench'))}">${steps}</section>`
    : steps;
  bindSteps();
  if (focusId && q('#' + focusId)) {
    const replacement = q('#' + focusId);
    replacement.focus({preventScroll: true});
    if (selection && replacement.value === selection[0]) replacement.setSelectionRange?.(...selection.slice(1));
  }
}

function stepFiles() {
  const d = G.dataset, groups = {};
  for (const row of TYPES) if (row[1]) (groups[row[1]] ??= []).push(row);
  const count = id => G.files.filter(f => (f.type || 'auto') === id).length;
  const item = row => `<button type="button" class="gs-type ${G.type === row[0] ? 'is-on' : ''}" data-gs-type="${row[0]}"><span>${esc(t7(row[4]))}</span>${count(row[0]) ? `<b>${count(row[0])}</b>` : ''}</button>`;
  // Automatic recognition is the default. A named type is one row inside More options.
  const left = `<div class="gs-field gs-type-field"><span class="gs-label">${esc(t('type_pick'))}</span><div class="gs-types" role="group" aria-label="${esc(t7(I7.types))}">${item(TYPE_BY_ID.auto)}${Object.entries(groups).map(([g, rows]) => `<div class="gs-type-group"><span>${esc(t7(GROUPS7[g]))}</span>${rows.map(item).join('')}</div>`).join('')}</div></div>`;
  const type = TYPE_BY_ID[G.type] || TYPE_BY_ID.auto;
  // The automatic panel is the overview of every file; a specific type lists its own files.
  const mine = type[0] === 'auto' ? G.files : G.files.filter(f => (f.type || 'auto') === type[0]);
  const card = f => {
    const c = d?.files?.find(x => x.upload_id === f.upload_id);
    const merged = (d?.merges || []).find(m => m.files.includes(f.name));
    const extra = (d?.extra_files || []).find(x => x.upload_id === f.upload_id);
    const idChoices=c?.field_candidates?.sample_id || f.idChoices || [];
    const selectId=(idChoices.length>1 || (idChoices.length && Number.isInteger(f.id_column)))?
      `<label class="gs-id-choice">${esc(t7(['样本编号列','樣本編號欄','Sample ID column','Colonne des identifiants','Columna de ID de muestra','Lagin IDaren zutabea','Columna de l’ID de mostra']))}
        <select data-gs-id="${esc(f.key)}"><option value="">${esc(t7(['手动选择','手動選擇','Select a column','Choisir une colonne','Elegir columna','Aukeratu zutabea','Tria una columna']))}</option>
        ${idChoices.map(choice=>`<option value="${Number(choice.index)}" ${f.id_column===choice.index?'selected':''}>${choice.index+1} · ${esc(choice.name)}</option>`).join('')}</select></label>`:'';
    let note = '';
    if (merged) note = `${merged.files.length} ${t7(I7.combined)}`;
    else if (c && f.type === 'auto') note = `${t7(I7.recognised)} ${t('roles')[c.role] || c.role}`;
    else if (c?.encoding?.encoding && c.role === 'genotype') note = encName(c.encoding.encoding);
    else if (c?.traits) note = t('traits_found', c.traits.length, c.traits.slice(0, 6).map(x => x.name).join(', ') + (c.traits.length > 6 ? ' …' : '')) + (c.layout?.orientation === 'traits_by_samples' ? ' ' + t('layout_transposed') : '');
    const coding = c && c.role === 'genotype' ? `<label class="gs-small">${t('coding')} <select data-gs-encoding="${f.key}">${Object.keys(STR().ENC).map(id => `<option value="${id}" ${id === c.encoding?.encoding ? 'selected' : ''}>${esc(encName(id))}</option>`).join('')}</select></label>` : '';
    return `<li class="gs-file"><span class="gs-name">${esc(f.name)}</span><span class="gs-small">${size(f.size)}${extra ? '' : ''}</span>
      <button type="button" class="gs-link" data-gs-remove="${f.key}">${esc(t7(I7.remove))}</button>
      ${f.upload_id || f.error ? '' : `<div class="gs-bar" data-gs-progress="${f.key}"><i style="width:${Math.round(f.progress * 100)}%"></i></div>`}
      ${f.error ? (window.OryviaInputDiagnostic?.card(f.issue||f.error,{filename:f.name}) || `<span class="gs-bad">${esc(f.error)}</span>`) + (f.file ? `<button type="button" class="gs-link" data-gs-retry-upload="${f.key}">${esc(t('param_upload_retry'))}</button>` : '') : f.upload_id ? `<span class="gs-small">${esc(note || '')}</span>${coding}` : `<span class="gs-small">${esc(t7(I7.uploading))}…</span>`}${selectId}</li>`;
  };
  const tray = `<div class="gs-tray" id="gsTray"><strong>${esc(t7(I7.drop))}</strong>
      <div><button type="button" class="gs-btn" id="gsChoose">${esc(t7(I7.choose))}</button>${['auto', 'genotype', 'phenotype'].includes(type[0]) ? ` <button type="button" class="gs-btn gs-quiet" id="gsExample">${esc(t7(I7.example))}</button>` : ''}</div>
      <p class="gs-small gs-formats">${esc(t7(I7.formats))}: ${esc(type[2])}</p>
      <input type="file" id="gsPicker" multiple hidden ${type[3] ? `accept="${type[3]}"` : ''}></div>`;
  const paste = ['reference', 'sequences', 'reads'].includes(type[0]) ? '' : `<div class="gs-field"><label for="gsPasteText">${esc(t7(I7.paste))}</label><textarea id="gsPasteText" rows="4" placeholder="${esc(t7(I7.paste_ph))}"></textarea><div><button type="button" class="gs-btn gs-quiet" id="gsPasteAdd">${esc(t7(I7.add_as))}</button></div></div>`;
  const goals = t('goals');
  const goal = `<div class="gs-field"><label for="gsGoal">${esc(t('goal_h'))}</label><select id="gsGoal">${Object.keys(goals).map(g => `<option value="${g}" ${G.goal === g ? 'selected' : ''}>${esc(goals[g])}</option>`).join('')}</select></div>`;
  const more = `<details class="gs-more" ${G.moreOpen ? 'open' : ''}><summary>${esc(t('more_options'))}</summary><div class="gs-more-body">${left}${paste}${goal}</div></details>`;
  const right = `<section class="gs-type-panel" aria-live="polite">${G.type === 'auto' ? '' : `<h4>${esc(t7(type[4]))}</h4><p class="gs-small">${esc(t7(type[5]))}</p>`}
    ${tray}
    <ul class="gs-filelist">${mine.length ? mine.map(card).join('') : `<li class="gs-small gs-empty-line">${esc(t7(I7.none))}</li>`}</ul>
    ${more}</section>`;
  return `<li class="gs-step ${d?.ready ? 'is-done' : ''}">
    <div class="gs-intake">${right}</div></li>`;
}

function bars(hist, w = 240, h = 56) {
  if (!hist || !hist.counts?.length) return '';
  const max = Math.max(...hist.counts, 1), bw = w / hist.counts.length;
  return `<svg viewBox="0 0 ${w} ${h + 14}" class="gs-hist" role="img">${hist.counts.map((c, i) => `<rect x="${i * bw + 1}" y="${h - c / max * h}" width="${bw - 2}" height="${c / max * h}"/>`).join('')}
    <text x="0" y="${h + 12}">${num(hist.edges[0], 2)}</text><text x="${w}" y="${h + 12}" text-anchor="end">${num(hist.edges[hist.edges.length - 1], 2)}</text></svg>`;
}
function stepCheck() {
  const d = inputsMatch() ? G.dataset : null;
  const error = inputsMatch() ? G.datasetError : null;
  if (!d && !error && G.files.length) return `<li class="gs-step"><p class="gs-small" role="status">${esc(settingsStatus())}</p></li>`;
  // Before the files are in, the step has nothing to show: the stepper says it is not reached yet.
  if (!d && !error) return '';
  const issues = error ? [error] : (d.issues || []);
  const m = d?.sample_match;
  let match = '';
  if (m) {
    const g = m.genotype_n - m.matched_n, p = m.phenotype_n - m.matched_n, total = m.matched_n + g + p || 1;
    match = `<div class="gs-match"><div class="gs-track"><span class="both" style="width:${m.matched_n / total * 100}%"></span><span class="g" style="width:${g / total * 100}%"></span><span class="p" style="width:${p / total * 100}%"></span></div>
      <div class="gs-legend"><span><i class="both"></i>${t('both', m.matched_n)}</span><span><i class="g"></i>${t('gonly', g)}</span><span><i class="p"></i>${t('ponly', p)}</span></div>
      ${(m.only_genotype_preview?.length || m.only_phenotype_preview?.length) ? `<p class="gs-small">${t('unmatched')} ${esc([...m.only_genotype_preview, ...m.only_phenotype_preview].slice(0, 6).join(', '))}</p>` : ''}</div>`;
  }
  const prof = d?.profile;
  // The core's robust flag: modified z by MAD, or Tukey fences when MAD is 0. A flag is a prompt to look, never a removal.
  const traitFlag = tr => {
    if (tr.flagged_n == null) return '';
    const tip = {tukey_3_iqr: 'prof_flag_tip_tukey', none: 'prof_flag_tip_none'}[tr.flag_rule] || 'prof_flag_tip';
    return `<span class="gs-flag" title="${esc(t(tip))}">${esc(t('prof_outliers', tr.flagged_n))}</span>`;
  };
  let profile = '';
  if (prof?.genotype || prof?.phenotype?.length) {
    const gp = prof.genotype;
    profile = `<div class="gs-profile">${gp ? `<figure><figcaption>${t('prof_maf')}</figcaption>${bars(gp.maf)}</figure><figure><figcaption>${t('prof_miss')}</figcaption>${bars(gp.missing)}</figure>` : ''}
      ${(prof.phenotype || []).slice(0, 4).map(tr => `<figure><figcaption>${esc(tr.name)}</figcaption>${bars(tr.histogram)}<p class="gs-small">${esc(t('prof_trait', tr.n, num(tr.mean), num(tr.sd), num(tr.skewness, 2)))}${traitFlag(tr)}</p></figure>`).join('')}</div>
      ${gp ? `<p class="gs-small">${t('prof_note', gp.markers_profiled)}</p>` : ''}`;
  }
  const roles = new Set([...(d?.files || []).map(c => c.role), ...(d?.extra_files || []).map(c => c.type)]);
  const roleLabels = t('roles');
  const caps = (d?.capabilities || []).map(c => {
    const label = esc(capName(c)), mark = G.goal === c.id ? ' is-goal' : '';
    const missing = (c.needs || []).filter(r => !roles.has(r));
    const action = !c.runnable ? (missing.length
      ? `<span class="gs-small">${esc(t('can_need', missing.map(r => roleLabels[r] || (TYPE_BY_ID[r] ? t7(TYPE_BY_ID[r][4]) : r)).join(' + ')))}
        <button type="button" class="gs-link" data-gs-add-missing>${esc(t7(I7.choose))}</button></span>`
      : `<span class="gs-small">${esc(t('can_check_issues'))}</span>`)
      : c.where === 'here' ? `<span class="gs-small">${c.id === 'gwas' ? t('can_here') : t('can_below')}</span>`
      : `<button type="button" class="gs-btn gs-quiet" data-gs-open="${esc(c.where)}">${t('can_open')} →</button>`;
    return `<li class="${c.runnable ? 'is-ok' : ''}${mark}"><span>${label}</span>${action}</li>`;
  }).join('');
  const capList = caps ? `<h4 class="gs-subtle">${t('can_h')}</h4><ul class="gs-caps">${caps}</ul>` : '';
  const list = issues.length ? `<ul class="gs-issues">${issues.map(i => `<li class="${i.severity === 'warning' ? 'warn' : ''}">${i.severity==='warning' ? esc(errText(i)) : (window.OryviaInputDiagnostic?.card(i,{message:errText(i)}) || esc(errText(i)))}</li>`).join('')}</ul>` : '';
  return `<li class="gs-step ${d?.ready ? 'is-done' : ''}">${G.building ? '<div class="gs-wait"><i></i></div>' : ''}${match}${capList}${list}${profile}</li>`;
}
function numericHint(domain = {}) {
  return t(domain.integer ? 'param_integer_range' : 'param_range', domain.min, domain.max);
}
function stepSettings() {
  if (!inputsMatch() || failedUpload() || pendingUpload()) return '';
  const ready = G.dataset?.ready, plan = G.plan;
  // No grey placeholder: the step appears when the plan exists; a plan error is the only thing shown meanwhile.
  if (!ready || !plan) return G.planError ? `<li class="gs-step"><ul class="gs-issues"><li>${window.OryviaInputDiagnostic?.card(G.planError,{stage:'analysis',message:errText(G.planError)})||esc(errText(G.planError))}</li></ul><button type="button" class="gs-btn gs-quiet" id="gsRecheck">${t('param_recheck')}</button></li>` : '';
  const p = plan.params, labels = t('p');
  const reason = k => `<p class="gs-reason" id="gsReason_${k}">${esc(reasonText(k, p, plan))}${p[k].source && !p[k].set_by_user ? `<span class="gs-src">${t('source')}: ${esc(p[k].source === 'oryvia_default' ? t('src_default') : plan.sources[p[k].source])}</span>` : ''}</p>`;
  const recommended = k => p[k].default ?? p[k].value;
  const changed = k => p[k].set_by_user ? `<span class="gs-changed">${esc(t('changed', Array.isArray(recommended(k)) ? recommended(k).length : recommended(k)))}</span>` : '';
  // Settings appear only when this plan has them, so plans from older cores still render.
  const field = k => {
    if (!p[k]) return '';
    const domain = numericDomain(k, p[k]);
    const value = G.numericDrafts[k] ?? G.overrides[k] ?? p[k].value;
    const invalid = G.planError?.params?.field === k && !Object.hasOwn(G.numericDrafts, k) || numericValue(String(value), domain) === null;
    if (Object.hasOwn(G.numericDrafts, k)) {
      if (invalid) G.fieldErrors.add(k); else G.fieldErrors.delete(k);
    }
    return `<div class="gs-set"><label for="gs_${k}">${labels[k]}</label><div>
      <input type="text" inputmode="${domain.integer ? 'numeric' : 'decimal'}" id="gs_${k}" data-gs-set="${k}" value="${esc(value)}"
        aria-invalid="${invalid}" aria-describedby="gsRange_${k} gsReason_${k} gsNumeric_${k}">
      <div class="gs-setting-details" id="gsRange_${k}"><span>${esc(t('changed', recommended(k)))}</span><span>${esc(numericHint(domain))}</span></div>
      ${reason(k)}<p class="gs-param-error" id="gsNumeric_${k}" role="alert" ${invalid ? '' : 'hidden'}>${esc(t('param_value_invalid', numericHint(domain)))}</p>
    </div></div>`;
  };
  const toggle = k => p[k] ? `<div class="gs-set"><label for="gs_${k}">${labels[k]}${changed(k)}</label><div><input type="checkbox" id="gs_${k}" data-gs-bool="${k}" ${p[k].value ? 'checked' : ''}>${reason(k)}</div></div>` : '';
  const choice = (k, options) => p[k] ? `<div class="gs-set"><label for="gs_${k}">${labels[k]}${changed(k)}</label><div><select id="gs_${k}" data-gs-choice="${k}">${options.map(o => `<option ${o === p[k].value ? 'selected' : ''}>${o}</option>`).join('')}</select>${reason(k)}</div></div>` : '';
  const traits = (G.dataset.files.find(c => c.role === 'phenotype')?.traits || []).map(x => x.name);
  const chosen = G.overrides.traits ?? p.traits.value;
  const any = Object.keys(G.overrides).length > 0 || G.pendingSettings.size > 0;
  return `<li class="gs-step is-done">
    <div class="gs-sets"><div class="gs-set"><span id="gsTraitsLabel">${labels.traits}${changed('traits')}</span><div><div class="gs-traits" role="group" aria-labelledby="gsTraitsLabel" aria-describedby="gsReason_traits">${traits.map(n => `<label><input type="checkbox" data-gs-trait value="${esc(n)}" ${chosen.includes(n) ? 'checked' : ''}> ${esc(n)}</label>`).join('')}</div>${reason('traits')}${G.planError?.params?.field === 'traits' ? `<p class="gs-param-error" role="alert">${esc(errText(G.planError))}</p>` : ''}</div></div>
    ${field('maf_min')}${field('missing_max')}${field('sample_missing_max')}${field('mac_min')}${field('structure_pcs')}${choice('dosage_field', ['GT', 'DS'])}${toggle('fdr_all_traits')}${field('block_size')}</div>
    <p class="gs-small">${esc(t('param_blank'))}</p>
    ${G.planError && !G.planError.params?.field ? `<p class="gs-param-error" role="alert">${esc(errText(G.planError))}</p>` : ''}
    ${modelBlock(plan)}${qcNotes(plan)}
    <div class="gs-actions gs-setting-controls"><button type="button" class="gs-btn gs-quiet" id="gsApply" ${G.pendingSettings.size ? '' : 'disabled'}>${t('param_apply')}</button>
    ${any ? `<button type="button" class="gs-link" id="gsReset">${t('reset')}</button>` : ''}
    ${G.planError && !G.planError.params?.field ? `<button type="button" class="gs-link" id="gsRecheck">${t('param_recheck')}</button>` : ''}</div></li>`;
}
// Model choice (GLM by default). An MLM recommendation is shown and only applied when the user picks it.
function modelOf(sm, rec) {
  const m = rec?.summary?.model || sm?.plan?.model;
  if (m) return String(m).toUpperCase();
  return (sm?.traits || []).some(x => x.mlm) ? 'MLM' : 'GLM';
}
function modelBlock(plan) {
  const model = String(plan.model || 'GLM').toUpperCase(), rec = plan.model_recommendation;
  const pairs = G.dataset?.profile?.kinship?.pairs_at_or_above_threshold;
  const thr = num(rec?.threshold ?? 0.125, 3);
  const recText = rec && !rec.applied ? (pairs != null ? t('rec_mlm', pairs, thr) : t('rec_mlm_nocount', thr)) : '';
  const source = plan.sources?.yu2006 ? `<span class="gs-src">${esc(t('source'))}: ${esc(plan.sources.yu2006)}</span>` : '';
  return `<div class="gs-set gs-model"><label for="gs_model">${esc(t('model_label'))}</label><div>
    <select id="gs_model" data-gs-model>${['GLM', 'MLM'].map(m => `<option value="${m}" ${m === model ? 'selected' : ''}>${esc(t('model_' + m.toLowerCase()))}</option>`).join('')}</select>
    <p class="gs-reason">${esc(t('model_reason_' + model.toLowerCase()))}</p>${source}
    ${recText ? `<div class="gs-hint" role="note"><p>${esc(recText)}</p><p><button type="button" class="gs-btn gs-quiet" id="gsUseMlm">${esc(t('rec_use_mlm'))}</button></p></div>` : ''}</div></div>`;
}
// Result page: the model used, and for MLM the per-trait heritability and mean-filled cells with the LOCO statement.
function modelPanel(model, traits) {
  const head = `<p class="gs-small">${esc(t('model_used', t('model_' + model.toLowerCase())))}</p>`;
  if (model !== 'MLM') return head;
  const rows = traits.filter(x => x.mlm).map(x => {
    const m = x.mlm || {};
    return `<tr><td>${esc(x.trait)}</td><td>${num(m.h)}</td><td>${grouped(m.missing_genotype_cells_filled ?? 0)}</td><td>${grouped(m.markers_with_filled_cells ?? 0)}</td></tr>`;
  }).join('');
  return `${head}<div class="gs-table gs-mlm"><table class="gs-hits"><thead><tr><th>${esc(t('mlm_trait'))}</th><th>${esc(t('mlm_h'))}</th><th>${esc(t('mlm_filled'))}</th><th>${esc(t('mlm_filled_markers'))}</th></tr></thead><tbody>${rows}</tbody></table></div><p class="gs-small">${esc(t('loco_note'))}</p>`;
}
function traitsWithMlm(traits, rec) {
  const byName = Object.fromEntries((rec?.analysis?.summary?.traits || []).map(x => [x.trait, x.mlm]));
  return traits.map(x => ({...x, mlm: x.mlm || byName[x.trait]}));
}
function setByUser(params) {
  return Object.fromEntries(Object.entries(params || {}).filter(([, v]) => v?.set_by_user).map(([k, v]) => [k, v.value]));
}
// Reruns the same dataset and the user's settings with MLM; the GLM run stays as it is.
async function rerunWithMlm(id, s, sm) {
  const dataset_id = s.dataset_id || G.dataset?.dataset_id;
  const overrides = {...setByUser(sm.plan?.params), model: 'MLM'};
  try { await api('/api/v1/runs', {dataset_id, overrides, name: `${s.name || 'GWAS'} · MLM`, source: G.mode}); toastMsg(t('started')); G.page = 'runs'; render(G.mode); }
  catch (e) { toastMsg(errText(e)); }
}
// Plan notes from the core (ui_followups_core 5), shown in the interface language.
function qcNotes(plan) {
  const notes = plan.qc_notes || [];
  if (!notes.length) return '';
  const text = n => n.id === 'hwe' ? t('qc_note_hwe') : n.id === 'second_pass' ? t('qc_note_second') : (lang7().startsWith('zh') ? n.text_zh || n.text : n.text);
  return `<details class="gs-qcnotes"><summary>${esc(t('qc_notes_h'))}</summary><ul>${notes.map(n => `<li class="gs-small">${esc(text(n))}</li>`).join('')}</ul></details>`;
}
// Expected output size and time before the run. The back end gives them as plan.expected_output {bytes, seconds};
// until it does, the step says so instead of guessing (see handoff ui_needs_backend.md).
function expectLine(plan) {
  const out = plan?.expected_output || {};
  if (!plan) return '';
  const parts = [];
  if (Number.isFinite(out.bytes)) parts.push(t('expect_bytes', size(out.bytes)));
  if (Number.isFinite(out.seconds)) parts.push(t('expect_seconds', out.seconds < 90 ? Math.max(1, Math.round(out.seconds)) + ' s' : Math.round(out.seconds / 60) + ' min'));
  return parts.length ? `<p class="gs-small gs-expect">${esc(parts.join(' · '))}</p>` : '';
}
function stepRun() {
  const enabled = G.dataset?.ready && G.plan;
  const genotype = G.dataset?.files?.find(c => c.role === 'genotype');
  const name = G.runName || (genotype ? genotype.name.replace(/\.[^.]+$/, '') : 'GWAS');
  // The run row appears only when the analysis can run: no disabled placeholder.
  if (!enabled) return '';
  return `<li class="gs-step">
    <div class="gs-field"><label for="gsRunName">${t('name')}</label><input type="text" id="gsRunName" value="${esc(name)}" maxlength="120"></div>
    ${expectLine(G.plan)}
    <p class="gs-actions"><button class="gs-btn" id="gsRun" ${planReadyToRun() ? '' : 'disabled'}>${t('run')}</button></p>
    <p class="gs-small gs-run-status" id="gsRunStatus" role="status">${esc(settingsStatus())}</p>
    ${G.runError ? `<div role="alert">${window.OryviaInputDiagnostic?.card(G.runError,{stage:'analysis',message:errText(G.runError)}) || `<p class="gs-param-error">${esc(errText(G.runError))}</p>`}</div>` : ''}</li>`;
}
async function applySettings(keys = [...G.pendingSettings], focusInvalid = true) {
  if (!G.dataset?.ready || !G.plan || G.building || !inputsMatch() || failedUpload() || pendingUpload()) return;
  const values = keys.filter(key => G.plan.params[key] && Object.hasOwn(G.numericDrafts, key))
    .map(key => [key, numericValue(G.numericDrafts[key], numericDomain(key, G.plan.params[key]))]);
  const invalid = values.filter(([, value]) => value === null);
  if (invalid.length) {
    invalid.forEach(([key]) => G.fieldErrors.add(key));
    refreshSettingsStatus();
    if (focusInvalid) q('#gs_' + invalid[0][0])?.focus();
    return;
  }
  if (!values.length) return;
  for (const [key, value] of values) {
    G.pendingSettings.delete(key);
    G.fieldErrors.delete(key);
    if (value === undefined) delete G.overrides[key]; else G.overrides[key] = value;
    delete G.numericDrafts[key];
  }
  save();
  await buildPlan();
  if (!G.planBusy) paint();
}
function bindSteps() {
  const tray = q('#gsTray'), picker = q('#gsPicker');
  q('#gsChoose').onclick = () => picker.click();
  const example = q('#gsExample'); if (example) example.onclick = () => useExample().catch(e => toastMsg(e.message));
  picker.onchange = () => { addFiles([...picker.files]); picker.value = ''; };
  tray.ondragover = e => { e.preventDefault(); tray.classList.add('is-over'); };
  tray.ondragleave = () => tray.classList.remove('is-over');
  tray.ondrop = e => { e.preventDefault(); tray.classList.remove('is-over'); addFiles([...e.dataTransfer.files]); };
  qa('[data-gs-type]').forEach(b => b.onclick = () => { G.type = b.dataset.gsType; paint(); });
  // The progress strip doubles as navigation: each item scrolls to its step.
  qa('[data-gs-jump]').forEach(b => b.onclick = () => qa('.gs-steps>.gs-step')[+b.dataset.gsJump]?.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start'}));
  const goalSel = q('#gsGoal'); if (goalSel) goalSel.onchange = () => { G.goal = goalSel.value; paint(); };
  const more = q('.gs-more'); if (more) more.ontoggle = () => { G.moreOpen = more.open; };
  const pasteAdd = q('#gsPasteAdd');
  if (pasteAdd) pasteAdd.onclick = () => {
    const text = q('#gsPasteText').value.trim(); if (!text) return;
    addFiles([new File([text.replace(/\r\n/g, '\n') + '\n'], `pasted_${G.type}.tsv`, {type: 'text/tab-separated-values'})]);
  };
  qa('[data-gs-add-missing]').forEach(b => b.onclick = () => { G.type = 'auto'; picker.click(); });
  qa('[data-gs-open]').forEach(b => b.onclick = () => {
    const where = b.dataset.gsOpen;
    if (where.startsWith('method:')) window.OryviaMethodLibrary?.openMethod(where.slice(7));
    else if (where.startsWith('view:') && typeof goto === 'function') goto(where.slice(5));
    else if (where.startsWith('page:/')) window.open(where.slice(5), '_blank', 'noopener');
  });
  qa('[data-gs-remove]').forEach(b => b.onclick = () => {
    const file = G.files.find(f => f.key === b.dataset.gsRemove);
    G.files = G.files.filter(f => f !== file);
    file?.abortUpload?.();
    buildDataset();
  });
  qa('[data-gs-retry-upload]').forEach(b => b.onclick = () => retryUpload(G.files.find(f => f.key === b.dataset.gsRetryUpload)));
  qa('[data-gs-id]').forEach(s=>s.onchange=()=>{
    const file=G.files.find(f=>f.key===s.dataset.gsId);
    if(!file)return;
    if(s.value==='')delete file.id_column;else file.id_column=Number(s.value);
    save();buildDataset();
  });
  qa('[data-gs-role]').forEach(s => s.onchange = () => { G.files.find(x => x.key === s.dataset.gsRole).role = s.value || undefined; buildDataset(); });
  qa('[data-gs-encoding]').forEach(s => s.onchange = () => { G.files.find(x => x.key === s.dataset.gsEncoding).encoding = s.value || undefined; buildDataset(); });
  qa('[data-gs-set]').forEach(input => {
    const key = input.dataset.gsSet;
    const domain = numericDomain(key, G.plan?.params?.[key]);
    input.oninput = () => {
      if (input.isConnected === false) return;
      G.numericDrafts[key] = input.value;
      G.pendingSettings.add(key);
      const invalid = numericValue(input.value, domain) === null;
      if (invalid) G.fieldErrors.add(key); else G.fieldErrors.delete(key);
      input.setAttribute('aria-invalid', String(invalid));
      const feedback = q('#gsNumeric_' + key);
      if (feedback) feedback.hidden = !invalid;
      save();
      refreshSettingsStatus();
    };
    input.onchange = () => {
      input.oninput();
      return applySettings([key], false);
    };
    input.onkeydown = event => {
      if (event.key === 'Enter' && !event.isComposing && Object.hasOwn(G.numericDrafts, key)) {
        event.preventDefault();
        return applySettings([key]);
      }
    };
  });
  const apply = q('#gsApply'); if (apply) apply.onclick = () => applySettings();
  const recheck = q('#gsRecheck'); if (recheck) recheck.onclick = async () => { await buildPlan(); paint(); };
  qa('[data-gs-bool]').forEach(i => i.onchange = async () => { G.overrides[i.dataset.gsBool] = i.checked; await buildPlan(); paint(); });
  qa('[data-gs-choice]').forEach(i => i.onchange = async () => { G.overrides[i.dataset.gsChoice] = i.value; await buildPlan(); paint(); });
  qa('[data-gs-trait]').forEach(c => c.onchange = async () => { G.overrides.traits = qa('[data-gs-trait]:checked').map(x => x.value); await buildPlan(); paint(); });
  const modelSel = q('#gs_model'); if (modelSel) modelSel.onchange = async () => { G.overrides.model = modelSel.value; await buildPlan(); paint(); };
  const useMlm = q('#gsUseMlm'); if (useMlm) useMlm.onclick = async () => { G.overrides.model = 'MLM'; await buildPlan(); paint(); };
  const reset = q('#gsReset'); if (reset) reset.onclick = async () => {
    G.overrides = {}; G.numericDrafts = {}; G.fieldErrors.clear(); G.pendingSettings.clear();
    save(); await buildPlan(); paint();
  };
  const runName = q('#gsRunName'); if (runName) runName.oninput = e => { G.runName = e.target.value; };
  const runBtn = q('#gsRun'); if (runBtn) runBtn.onclick = async () => {
    if (!planReadyToRun()) return;
    const dataset = G.dataset, launchKey = G.inputKey, launchView = view(), launchEpoch = G.renderEpoch;
    const current = () => G.dataset === dataset && launchKey === inputKey() && view() === launchView && launchEpoch === G.renderEpoch;
    G.submitting = true;
    refreshSettingsStatus();
    try {
      const r = await api('/api/v1/runs', {dataset_id: dataset.dataset_id, overrides: {...G.overrides}, name: q('#gsRunName').value, source: G.mode});
      toastMsg(r.deduplicated ? t('dedup') : t('started'));
      watched.add(r.id);
      if (current()) {
        G.page = 'run'; G.runId = r.id; G.trait = null; G.offset = 0; render(G.mode);
      }
    } catch (err) {
      if (current()) G.runError = err;
    } finally {
      G.submitting = false;
      if (view() === launchView && G.page === 'new') paint();
      else refreshSettingsStatus();
    }
  };
}

async function runsPage(body) {
  const {runs} = await api('/api/v1/runs');
  const c = t('c'), st = t('st');
  body.innerHTML = `<p class="gs-lead">${t('runs_lead')}</p>` + (runs.length ? `<div class="gs-table"><table class="gs-runs"><thead><tr>${c.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>
    ${runs.map(r => `<tr data-gs-run="${r.id}" tabindex="0"><td>${esc(r.name)}</td><td><span class="gs-dot" data-s="${r.status}"></span>${esc(st[r.status] || r.status)}</td><td>${esc(new Date(r.created_at).toLocaleString())}</td><td>${r.result?.sample_n ?? '–'}</td><td>${r.result?.variant_n ?? '–'}</td></tr>`).join('')}</tbody></table></div>`
    : `<div class="gs-empty"><p>${t('none')}</p><button class="gs-btn" data-gs-tab="new">${t('tab_new')}</button></div>`);
  qa('[data-gs-run]').forEach(tr => { tr.onclick = () => { G.page = 'run'; G.runId = tr.dataset.gsRun; G.trait = null; G.offset = 0; render(G.mode); }; tr.onkeydown = e => { if (e.key === 'Enter') tr.click(); }; });
  qa('#gsBody [data-gs-tab]').forEach(b => b.onclick = () => { G.page = b.dataset.gsTab; render(G.mode); });
}

async function runPage(body, id) {
  clearTimeout(G.poll);
  let s;
  try { s = await api('/api/v1/runs/' + id); } catch (e) { body.innerHTML = `<p>${esc(errText(e))}</p>`; return; }
  const active = ['queued', 'starting', 'running'].includes(s.status);
  const stage = t('stage')[s.progress?.stage] || '';
  let html = `<p><button class="gs-link" id="gsBack">← ${t('back')}</button></p><h2 class="gs-runname">${esc(s.name)}</h2>
    <div class="gs-status"><span class="gs-dot" data-s="${s.status}"></span><strong>${esc(t('st')[s.status] || s.status)}</strong><span class="gs-small">${active ? esc(stage) : ''}</span></div>`;
  if (active) html += `<div class="gs-wait"><i></i></div><p><button class="gs-btn gs-quiet" id="gsCancel">${t('cancel')}</button></p>`;
  if (['failed', 'interrupted', 'cancelled'].includes(s.status)) {
    const e = s.error || {};
    html += (s.error ? (window.OryviaInputDiagnostic?.card(e,{stage:'analysis',message:errText(e)}) || `<p>${esc(errText(e))}</p>`) : '') + `<p><button class="gs-btn" id="gsRetry">${t('again')}</button></p>`;
  }
  body.innerHTML = html + (s.status === 'complete' ? '<div id="gsDone"></div>' : '');
  q('#gsBack').onclick = () => { G.page = G.mode === 'harness' ? 'new' : 'runs'; render(G.mode); };
  const c = q('#gsCancel'); if (c) c.onclick = async () => { await api(`/api/v1/runs/${id}/cancel`, {}); paint(); };
  const r = q('#gsRetry'); if (r) r.onclick = async () => { await api(`/api/v1/runs/${id}/retry`, {}); paint(); };
  const here = view();
  if (active) G.poll = setTimeout(() => { if (view() === here && G.page === 'run' && G.runId === id) paint(); }, 1500);
  if (s.status === 'complete') done(id, s);
}

// What the run did about population structure, read from the run record rather than the plan.
function structureState(sm) {
  const st = sm.structure || {}, planned = Number(sm.plan?.params?.structure_pcs?.value) || 0;
  if (st.skipped) return {added: 0, requested: planned, skipped: true, ratio: []};
  const added = Number(st.components) || 0;
  const requested = st.requested != null ? Number(st.requested) : st.components != null ? added : planned;
  return {added, requested, skipped: false, markers: st.markers?.markers_with_variation, ratio: st.explained_variance_ratio || []};
}
function structureLines(st) {
  if (st.skipped) return [['gs-warnline', t('structure_skipped', st.requested)]];
  const out = [];
  if (st.added) {
    out.push(['', t('structure', st.added, (st.ratio.reduce((a, b) => a + b, 0) * 100).toFixed(1))]);
    if (st.markers) out.push(['', t('structure_markers', grouped(st.markers))]);
  } else if (!st.requested) out.push(['', t('structure_zero')]);
  if (st.added < st.requested) out.push(['gs-warnline', t('structure_partial', st.requested, st.added)]);
  return out;
}
const LAMBDA_HINT = 1.1;   // hint only; see S.lambda_hint for its source
const REFS = {
  yu2006: 'Yu J et al. (2006) A unified mixed-model method for association mapping that accounts for multiple levels of relatedness. Nat Genet 38:203-208. doi:10.1038/ng1702',
  vanraden2008: 'VanRaden PM (2008) Efficient methods to compute genomic predictions. J Dairy Sci 91:4414-4423. doi:10.3168/jds.2007-0980',
  bh1995: 'Benjamini Y, Hochberg Y (1995) Controlling the false discovery rate: a practical and powerful approach to multiple testing. J R Stat Soc B 57:289–300. doi:10.1111/j.2517-6161.1995.tb02031.x',
  devlin1999: 'Devlin B, Roeder K (1999) Genomic control for association studies. Biometrics 55:997–1004. doi:10.1111/j.0006-341x.1999.00997.x',
  marees2018: 'Marees AT et al. (2018) A tutorial on conducting genome-wide association studies: quality control and statistical analysis. Int J Methods Psychiatr Res 27:e1608. doi:10.1002/mpr.1608',
  price2006: 'Price AL et al. (2006) Principal components analysis corrects for stratification in genome-wide association studies. Nat Genet 38:904–909. doi:10.1038/ng1847',
  patterson2006: 'Patterson N, Price AL, Reich D (2006) Population structure and eigenanalysis. PLoS Genet 2:e190. doi:10.1371/journal.pgen.0020190',
};
// summary.json and analysis.json of a finished run, read once per run.
const records = new Map();
function runRecord(id) {
  if (!records.has(id)) {
    const read = name => fetch(`/api/v1/runs/${id}/files/${name}`, {cache: 'no-store'}).then(r => r.ok ? r.json() : null).catch(() => null);
    records.set(id, Promise.all([read('summary.json'), read('analysis.json')]).then(([summary, analysis]) => ({summary, analysis})));
  }
  return records.get(id);
}
function userCovariates(analysis) {
  const sa = analysis?.method?.structure_adjustment;
  if (sa) return sa.user_covariates || [];
  const names = analysis?.summary?.traits?.[0]?.covariates || [];
  return names.filter(n => !/^PC\d+$/.test(n));
}
const shown = v => typeof v === 'number' ? String(+v.toPrecision(6)) : String(v);
function settingsUsed(pp) {
  const labels = t('p');
  return ['maf_min', 'missing_max', 'sample_missing_max', 'mac_min', 'structure_pcs', 'dosage_field', 'fdr_all_traits']
    .filter(k => pp[k]).map(k => `${labels[k] || k} = ${k === 'fdr_all_traits' ? (pp[k].value ? '✓' : '✗') : shown(pp[k].value)}${pp[k].set_by_user ? t('rr_user') : ''}`)
    .concat(pp.traits?.set_by_user ? [`${labels.traits} = ${pp.traits.value.join(', ')}${t('rr_user')}`] : []).join(' · ');
}
function methodsParagraph(sm, st, rec, traits) {
  const M = STR().METHODS, f = (k, ...a) => fill(pick(M[k]), a), pp = sm.plan?.params || {};
  const user = userCovariates(rec.analysis), refs = new Set(['bh1995', 'devlin1999']);
  const cov = st.added && user.length ? f('cov_both', st.added, user.join(', ')) : st.added ? f('cov_pcs', st.added) : user.length ? f('cov_user', user.join(', ')) : '';
  const mlm = modelOf(sm, rec) === 'MLM';
  const parts = [f(mlm ? 'main_mlm' : 'main', rec.summary?.core_version || '–', cov), f('data', grouped(sm.sample_n), grouped(sm.variant_n), traits.length)];
  if (mlm) { refs.add('yu2006'); refs.add('vanraden2008'); parts.push(f('loco')); }
  const citeQc = !pp.maf_min?.set_by_user && !pp.missing_max?.set_by_user;
  if (citeQc) refs.add('marees2018');
  let extra = '';
  if (Number(pp.mac_min?.value) > 0) extra += f('qc_mac', pp.mac_min.value, pp.mac_min.set_by_user ? '' : f('soft_default'));
  if (pp.sample_missing_max && Number(pp.sample_missing_max.value) < 1) { extra += f('qc_samples', pp.sample_missing_max.value); if (!pp.sample_missing_max.set_by_user) refs.add('marees2018'); }
  parts.push(f('qc', pp.maf_min?.value, pp.missing_max?.value, extra, citeQc ? f('qc_cite') : ''));
  if (st.added) {
    const src = pp.structure_pcs || {};
    const how = src.set_by_user ? f('pcs_user') : src.source === 'patterson2006' ? f('pcs_tw') : f('pcs_default');
    refs.add('price2006'); if (!src.set_by_user && src.source === 'patterson2006') refs.add('patterson2006');
    parts.push(f('pcs', how));
  } else parts.push(f('no_pcs'));
  const all = traits.some(x => x.fdr_all_traits_hits_0_05 != null);
  parts.push(f('fdr', all ? f('fdr_all') : ''));
  const lams = traits.map(x => x.lambda_gc).filter(Number.isFinite);
  if (lams.length === 1) parts.push(f('lambda_one', lams[0].toFixed(3)));
  else if (lams.length > 1) parts.push(f('lambda_range', Math.min(...lams).toFixed(3), Math.max(...lams).toFixed(3)));
  const zh = lang7().startsWith('zh');
  return {text: parts.join(zh ? '' : ' '), references: [...refs].sort().map(k => REFS[k])};
}
function recordPanel(id, s, sm, st, traits, rec) {
  const RR = window.OryviaRunRecord;
  if (!RR) return '';
  const pp = sm.plan?.params || {}, user = userCovariates(rec.analysis);
  const all = traits.some(x => x.fdr_all_traits_hits_0_05 != null);
  const structure = (st.added ? t('rr_pcs_v', st.added) : st.skipped ? t('structure_skipped', st.requested) : t('leg_nopcs')) + (user.length ? t('rr_covariates', user.join(', ')) : '');
  const rows = [[t('rr_method'), t('rr_method_v')], [t('rr_model'), t(modelOf(sm, rec) === 'MLM' ? 'rr_model_v_mlm' : 'rr_model_v')], [t('rr_test'), t('rr_test_v')],
    [t('rr_family'), t('rr_family_trait') + (all ? t('rr_family_all') : '')], [t('rr_structure'), structure], [t('rr_params'), settingsUsed(pp)],
    [t('rr_samples'), `${grouped(sm.sample_n)} · ${grouped(sm.variant_n)} · ${traits.length}`]];
  if (rec.summary?.analysis?.counted_allele?.rule) rows.push([t('rr_counted'), rec.summary.analysis.counted_allele.rule]);
  if (rec.summary?.core_version) rows.push([t('rr_version'), `oryvia_core ${rec.summary.core_version}${rec.summary.schema ? ' · ' + rec.summary.schema : ''}`]);
  if (s.finished_at) rows.push([t('rr_finished'), new Date(s.finished_at).toLocaleString(lang7())]);
  const inputs = rec.analysis?.input_report?.sources;
  const methods = rec.summary ? methodsParagraph(sm, st, rec, traits) : {text: '', references: []};
  return RR.panel({rows, inputs: inputs || [], inputsNote: inputs?.length ? t('rr_inputs_note') : '', methods: methods.text, references: methods.references});
}
function legendLines(kind, sm, st, trait, rec) {
  const report = rec.analysis?.summary?.traits?.find(x => x.trait === trait.trait);
  const user = userCovariates(rec.analysis);
  const model = t('model_' + modelOf(sm, rec).toLowerCase()) + ' · ' + (st.added ? t('leg_pcs', st.added) : t('leg_nopcs')) + (user.length ? t('rr_covariates', user.join(', ')) : '');
  const lam = Number.isFinite(trait.lambda_gc) ? trait.lambda_gc.toFixed(3) : '–';
  const lines = [t('leg_n', trait.trait, grouped(report?.sample_n ?? sm.sample_n), grouped(trait.tested_n)), t('leg_model', model)];
  lines.push(kind === 'manhattan' ? t('leg_threshold', trait.tested_n, num(trait.bonferroni_threshold), lam) : t('leg_qq', lam));
  lines.push('ORYVIA' + (rec.summary?.core_version ? ` · oryvia_core ${rec.summary.core_version}` : ''));
  return lines;
}
function replayCommand(s, sm, st, rec) {
  const pp = sm.plan?.params || {}, used = rec?.summary?.replay?.settings || {}, quote = v => /^[A-Za-z0-9_.\/-]+$/.test(v) ? v : `'${String(v).replace(/'/g, `'\\''`)}'`;
  const vcf = sm.intake?.genotype_format === 'vcf';
  const parts = ['genoeffects gwas -g', vcf ? 'genotype.vcf' : 'genotype.tsv', '-p phenotype.tsv', '--model', modelOf(sm, rec).toLowerCase()];
  if (pp.traits?.set_by_user) parts.push('--traits', ...pp.traits.value.map(quote));
  const added = rec?.summary?.replay?.principal_components_added ?? st.added;
  parts.push('--maf-min', used.maf_min ?? pp.maf_min?.value, '--missing-max', used.missing_max ?? pp.missing_max?.value, '--pcs', added, '-o', (s.name || 'gwas').replace(/[^A-Za-z0-9_.-]+/g, '_'));
  // A setting appears as a flag only when it differs from its default (GenoEffects gwas flags, handoff ui_needs_backend.md).
  const DEFAULTS = {sample_missing_max: 0.2, mac_min: 10, dosage_field: 'GT'};
  const differs = k => pp[k] && pp[k].value !== (pp[k].default ?? DEFAULTS[k]);
  if (differs('sample_missing_max')) parts.push('--sample-missing-max', pp.sample_missing_max.value);
  if (differs('mac_min')) parts.push('--mac-min', pp.mac_min.value);
  const fdrDefault = pp.fdr_all_traits?.default ?? ((sm.traits || []).length > 1);
  if (pp.fdr_all_traits && pp.fdr_all_traits.value !== fdrDefault) parts.push(pp.fdr_all_traits.value ? '--fdr-all-traits' : '--no-fdr-all-traits');
  if (vcf && differs('dosage_field')) parts.push('--dosage-field', pp.dosage_field.value);
  return {cmd: parts.join(' '), unsupported: []};
}

const replayMarkup = replay => `<pre class="gs-cmd">${esc(replay.cmd)}</pre><p class="gs-small">${esc(t('repro_pcs'))}${replay.unsupported.length ? ' ' + esc(t('repro_unsupported', replay.unsupported.join('; '))) : ''}</p>`;
// Three sentences for the first screen, all from the run record (summary.json, analysis.json).
// The sample-removal warning needs the analysis record, so it is added once that record has loaded.
function firstScreen(sm, traits, rec) {
  const T = (k, ...a) => fill(pick(STR().S[k]), a);
  const sum = key => traits.reduce((a, x) => a + (Number(x[key]) || 0), 0);
  const n = traits.length;
  let loci = T('first_loci', sum('fdr_hits_0_05'), sum('bonferroni_hits'), n);
  if (traits.some(x => x.fdr_all_traits_hits_0_05 != null)) loci += ' ' + T('first_loci_all', sum('fdr_all_traits_hits_0_05'), sum('bonferroni_all_traits_hits'));
  const warn = [];
  const high = traits.filter(x => Number.isFinite(x.lambda_gc) && x.lambda_gc > LAMBDA_HINT).map(x => x.trait);
  if (high.length) warn.push(T('first_w_lambda', high.join(', ')));
  const markers = Object.values(sm.intake?.excluded_markers || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  if (markers) warn.push(T('first_w_markers', grouped(markers)));
  const samples = rec?.analysis?.method?.sample_qc?.excluded_n;
  if (samples) warn.push(T('first_w_samples', grouped(samples)));
  // Markers actually tested (after QC) per trait, not the markers in the file.
  const tested = [...new Set(traits.map(x => x.tested_n).filter(v => v != null))].map(v => grouped(v)).join('–');
  let html = `<p>${esc(T('first_tested', grouped(sm.sample_n), tested || grouped(sm.variant_n), n, t('model_short_' + modelOf(sm, rec).toLowerCase())))} ${esc(loci)}</p>`;
  if (warn.length) html += `<p class="gs-warn-line"><strong>${esc(T('first_warn_h'))}</strong> ${warn.map(esc).join(' ')}</p>`;
  else if (rec?.analysis) html += `<p>${esc(T('first_w_none'))}</p>`;
  if (rec?.analysis) html += `<p><button type="button" class="gs-btn gs-quiet" data-gs-explain>${esc(T('explain_btn'))}</button></p>`;
  return html;
}
// Facts of this run for the assistant: read from the record only; the assistant does not compute.
function runFacts(s, sm, st, traits, rec) {
  const pp = sm.plan?.params || {}, used = rec.summary?.replay?.settings || {}, method = rec.analysis?.method || {};
  const multiple = method.multiple_testing || {};
  return {
    kind: 'gwas_run', name: s.name || '', core_version: rec.summary?.core_version || null,
    method: {test: method.test || null, model: modelOf(sm, rec), multiplicity: multiple.per_trait?.method || method.multiplicity || null, family: multiple.per_trait?.family || null,
      all_traits_family: multiple.all_traits?.computed ? multiple.all_traits.family : null},
    samples: sm.sample_n, markers_in_file: sm.variant_n,
    parameters_used: used, parameters_set_by_user: Object.entries(pp).filter(([, v]) => v?.set_by_user).map(([k]) => k),
    structure: {components_added: st.added, requested: st.requested, skipped: !!st.skipped, markers_used: st.markers ?? null,
      method: method.structure_adjustment?.principal_component_method ?? null},
    covariates: userCovariates(rec.analysis),
    traits: traits.map(x => ({trait: x.trait, markers_tested: x.tested_n, lambda_gc: x.lambda_gc, bonferroni_threshold: x.bonferroni_threshold,
      bonferroni_hits: x.bonferroni_hits, bh_hits_0_05: x.fdr_hits_0_05, bonferroni_all_traits_hits: x.bonferroni_all_traits_hits ?? null,
      bh_all_traits_hits_0_05: x.fdr_all_traits_hits_0_05 ?? null})),
    excluded: {samples_missing_genotypes: method.sample_qc?.excluded_n ?? null, markers_at_intake: sm.intake?.excluded_markers ?? null},
    counted_allele: method.counted_allele?.rule ?? null,
    input_files: (rec.analysis?.input_report?.sources || []).map(f => ({role: f.role, name: f.name})),
  };
}
// Opens the assistant with this run attached; the attachment is sent with the next question only.
function explainRun(facts) {
  window.OryviaActiveRun = facts;
  if (typeof goto === 'function') goto('research-chat');
  setTimeout(() => {
    const field = document.querySelector('#research-composer textarea');
    if (field) { field.value = t('explain_q'); field.dispatchEvent(new Event('input')); field.focus(); }
  }, 300);
}
function done(id, s) {
  const sm = s.summary || {}, traits = [...(sm.traits || [])].sort((a, b) => (a.min_p ?? 1) - (b.min_p ?? 1));
  if (!G.trait || !traits.some(x => x.trait === G.trait)) G.trait = traits[0]?.trait;
  const k = t('k'), th = t('th'), st = structureState(sm);
  const structure = structureLines(st).map(([cls, text]) => `<p class="gs-small ${cls}">${esc(text)}</p>`).join('');
  const replay = replayCommand(s, sm, st);
  const tips = [null, null, t('tip_lambda'), null, t('tip_bonf'), t('tip_bh')];
  const allBonf = traits.some(x => x.bonferroni_all_traits_hits != null), allBh = traits.some(x => x.fdr_all_traits_hits_0_05 != null);
  const heads = [...th, ...(allBonf ? [t('th_all_bonf')] : []), ...(allBh ? [t('th_all_bh')] : [])];
  const high = traits.filter(x => Number.isFinite(x.lambda_gc) && x.lambda_gc > LAMBDA_HINT);
  const workflow = (globalThis.OryviaRoutes?.name?.('workflow', lang7())) || 'GWAS';
  const lambdaCell = x => Number.isFinite(x.lambda_gc) && x.lambda_gc > LAMBDA_HINT ? `<span class="gs-flag" title="${esc(t('lambda_flag'))}">${num(x.lambda_gc)} ▲</span>` : num(x.lambda_gc);
  const totalTests = traits.reduce((a, x) => a + (x.tested_n || 0), 0);
  const familyNote = t('family_note') + ' ' + (allBonf || allBh ? t('family_all', grouped(totalTests)) : traits.length > 1 ? t('family_all_none') : '');
  const fig = kind => `/api/v1/runs/${id}/figures/${encodeURIComponent(G.trait)}/${kind}.svg?lang=${lang7()}`;
  const downloads = {...t('d'), ...t('d_more')};
  if (!st.added) delete downloads['covariates_with_pcs.tsv'];
  const zeroReason = !st.added && !st.requested && !st.skipped && sm.plan?.params?.structure_pcs ? `<p class="gs-small">${esc(reasonText('structure_pcs', sm.plan.params, sm.plan))}</p>` : '';
  q('#gsDone').innerHTML = `<section class="gs-first" id="gsFirst">${firstScreen(sm, traits, null)}</section><div class="gs-stats">${[sm.sample_n, sm.variant_n, traits.length].map((v, i) => `<div><b>${grouped(v)}</b>${k[i]}</div>`).join('')}</div>${structure}${zeroReason}<div id="gsModelPanel">${modelPanel(modelOf(sm), traits)}</div>
    <div class="gs-table gs-traitlist"><table class="gs-hits"><thead><tr>${heads.map((h, i) => `<th>${tips[i] ? `<span class="gs-term" title="${esc(tips[i])}">${h}</span>` : h}</th>`).join('')}</tr></thead>
    <tbody>${traits.map(x => `<tr><td><button class="gs-link" data-gs-pick="${esc(x.trait)}">${esc(x.trait)}</button></td><td>${x.tested_n}</td><td>${lambdaCell(x)}</td><td>${num(x.min_p)}</td><td>${x.bonferroni_hits}</td><td>${x.fdr_hits_0_05}</td>${allBonf ? `<td>${x.bonferroni_all_traits_hits ?? '–'}</td>` : ''}${allBh ? `<td>${x.fdr_all_traits_hits_0_05 ?? '–'}</td>` : ''}</tr>`).join('')}</tbody></table></div>
    <p class="gs-small">${esc(familyNote)}</p>
    ${high.length ? `<div class="gs-hint" role="note"><p>${esc(t('lambda_hint', high.map(x => `${x.trait} (${num(x.lambda_gc)})`).join(', '), workflow))}</p><p><button type="button" class="gs-btn gs-quiet" data-gs-goto="workflow">${esc(t('can_open'))} · ${esc(workflow)} →</button></p>${modelOf(sm) === 'GLM' ? `<p><button type="button" class="gs-btn" data-gs-mlm>${esc(t('lambda_mlm_btn'))}</button></p>` : ''}</div>` : ''}
    <h3 class="gs-sub">${t('plots')} <select id="gsTrait">${traits.map(x => `<option ${x.trait === G.trait ? 'selected' : ''}>${esc(x.trait)}</option>`).join('')}</select></h3>
    <div class="gs-plots"><figure><img alt="${t('manhattan')}" src="${fig('manhattan')}"><figcaption>${t('manhattan')}, <a href="${fig('manhattan')}&download=1" data-gs-svg="manhattan">${esc(window.OryviaRunRecord?.t('svg_legend') || t('svg'))}</a></figcaption></figure>
      <figure><img alt="${t('qq')}" src="${fig('qq')}"><figcaption>${t('qq')}, <a href="${fig('qq')}&download=1" data-gs-svg="qq">${esc(window.OryviaRunRecord?.t('svg_legend') || t('svg'))}</a></figcaption></figure></div>
    <p class="gs-small">${t('caveat')}</p><h3 class="gs-sub">${t('top')}</h3><div id="gsHits"></div>
    <div id="gsRecord">${window.OryviaRunRecord ? `<p class="gs-small">${esc(window.OryviaRunRecord.t('loading'))}</p>` : ''}</div>
    <h3 class="gs-sub">${t('dl')}</h3><div class="gs-downloads">${Object.entries(downloads).map(([f, label]) => `<a class="gs-btn gs-quiet" href="/api/v1/runs/${id}/files/${f}">${label}</a>`).join('')}</div>
    <p class="gs-small">${t('repro')}</p><div id="gsReplay">${replayMarkup(replay)}</div>`;
  q('#gsTrait').onchange = e => { G.trait = e.target.value; G.offset = 0; done(id, s); };
  qa('[data-gs-pick]').forEach(b => b.onclick = () => { G.trait = b.dataset.gsPick; G.offset = 0; done(id, s); });
  qa('[data-gs-goto]').forEach(b => b.onclick = () => { if (typeof goto === 'function') goto(b.dataset.gsGoto); });
  qa('[data-gs-mlm]').forEach(b => b.onclick = () => rerunWithMlm(id, s, sm));
  qa('[data-gs-svg]').forEach(a => a.onclick = async e => {
    if (!window.OryviaRunRecord) return;
    e.preventDefault();
    const kind = a.dataset.gsSvg, trait = traits.find(x => x.trait === G.trait);
    const name = `${String(G.trait).replace(/[^A-Za-z0-9_.-]+/g, '_')}_${kind}.svg`;
    try { await window.OryviaRunRecord.downloadSvg(fig(kind), name, legendLines(kind, sm, st, trait, await runRecord(id))); }
    catch { location.href = fig(kind) + '&download=1'; }
  });
  const here = G.runId, trait = G.trait;
  runRecord(id).then(rec => {
    const host = q('#gsRecord');
    if (!host || G.runId !== here || G.trait !== trait) return;
    const replayHost = q('#gsReplay'); if (replayHost) replayHost.innerHTML = replayMarkup(replayCommand(s, sm, st, rec));
    const first = q('#gsFirst');
    if (first) {
      first.innerHTML = firstScreen(sm, traits, rec);
      first.querySelector('[data-gs-explain]')?.addEventListener('click', () => explainRun(runFacts(s, sm, st, traits, rec)));
    }
    const mp = q('#gsModelPanel'); if (mp) mp.innerHTML = modelPanel(modelOf(sm, rec), traitsWithMlm(traits, rec));
    host.innerHTML = rec.summary || rec.analysis ? recordPanel(id, s, sm, st, traits, rec) : `<p class="gs-small">${esc(window.OryviaRunRecord?.t('unavailable') || '')}</p>`;
    window.OryviaRunRecord?.bind(host);
  });
  hits(id);
}
let hitsRequest=0;
async function hits(id) {
  const host=q('#gsHits');
  if(!host)return;
  const current=++hitsRequest,trait=G.trait,offset=G.offset;
  const active=()=>current===hitsRequest&&host.isConnected;
  const focusInside=host.contains(document.activeElement);
  host.tabIndex=-1;
  host.setAttribute('aria-busy','true');
  const status=document.createElement('p');status.className='gs-load-state';status.setAttribute('role','status');
  status.textContent=t('hits_loading');
  host.replaceChildren(status);
  if(focusInside)host.focus({preventScroll:true});
  const size = 50;
  let r;
  try{
    r=await api(`/api/v1/runs/${id}/results?trait=${encodeURIComponent(trait)}&offset=${offset}&limit=${size}`);
    if(!Array.isArray(r.rows)||!Number.isSafeInteger(r.total)||r.total<0)throw Error('Invalid marker table');
  }catch{
    if(!active())return;
    host.setAttribute('aria-busy','false');status.textContent=t('hits_error');
    const retry=document.createElement('button');retry.type='button';retry.className='gs-btn gs-quiet';
    retry.textContent=t('hits_retry');retry.onclick=()=>hits(id);host.append(retry);return;
  }
  if(!active())return;
  if(offset>=r.total && offset>0){G.offset=Math.max(0,Math.floor((r.total-1)/size)*size);return hits(id)}
  host.setAttribute('aria-busy','false');
  const rows = r.rows, hh = t('hh');
  if(!rows.length){status.textContent=t('hits_empty');return}
  // Columns added by later cores appear only when the run has them.
  const hasAll = rows.some(row => row.q_value_all_traits != null), hasMac = rows.some(row => row.mac != null);
  const cols = ['marker_id', 'chromosome', 'position', 'effect_allele', 'n', 'beta', 'se', 'p_value', 'q_value', ...(hasAll ? ['q_value_all_traits'] : []), 'maf', ...(hasMac ? ['mac'] : [])];
  const heads = [hh[0], hh[1], hh[2], t('h_effect_allele'), hh[3], hh[4], hh[5], hh[6], hh[7], ...(hasAll ? [t('h_q_all')] : []), hh[8], ...(hasMac ? [t('h_mac')] : [])];
  const numeric = new Set(['beta', 'se', 'p_value', 'q_value', 'q_value_all_traits', 'maf']);
  const cell = (row, c) => {
    if (c === 'effect_allele') return row.effect_allele ? `<td title="${esc(t('h_other_allele') + ': ' + (row.other_allele || '–'))}">${esc(row.effect_allele)}${row.other_allele ? `<span class="gs-small"> / ${esc(row.other_allele)}</span>` : ''}</td>` : '<td>–</td>';
    if (c === 'mac') return `<td>${row.mac == null ? '–' : grouped(Math.round(row.mac * 1000) / 1000)}</td>`;
    return `<td>${numeric.has(c) ? num(row[c], 4) : esc(row[c] ?? '–')}</td>`;
  };
  host.innerHTML = `<div class="gs-table"><table class="gs-hits" aria-label="${esc(t('top'))}"><thead><tr>${heads.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>
    ${rows.map(row => `<tr>${cols.map(c => cell(row, c)).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="gs-small">${esc(t('ea_note'))}</p>
    <div class="gs-pager"><button class="gs-btn gs-quiet" id="gsPrev" ${G.offset ? '' : 'disabled'}>${t('prev')}</button><span class="gs-small" role="status">${t('of', offset + 1, offset + rows.length, r.total)}</span><button class="gs-btn gs-quiet" id="gsNext" ${offset + size < r.total ? '' : 'disabled'}>${t('next')}</button></div>`;
  q('#gsPrev').onclick = () => { G.offset -= size; hits(id); };
  q('#gsNext').onclick = () => { G.offset += size; hits(id); };
}

document.addEventListener('click', e => {
  const start = e.target.closest('[data-start-gwas]'), records = e.target.closest('[data-open-gwas-records]');
  if (!start && !records) return;
  e.preventDefault(); e.stopImmediatePropagation();
  G.page = records ? 'runs' : 'new';
  if (typeof goto === 'function') goto('population');
}, true);
const watched = new Set();
let lastPoll = 0;
// Check every 5 s while a run is active, every 30 s otherwise, and not at all while the window is hidden.
async function pollRuns() {
  if (!document.hidden && Date.now() - lastPoll >= (watched.size ? 5000 : 30000)) {
    lastPoll = Date.now();
    try {
      const {runs} = await api('/api/v1/runs');
      for (const r of runs) {
        if (['queued', 'starting', 'running'].includes(r.status)) watched.add(r.id);
        else if (watched.has(r.id)) { watched.delete(r.id); if (r.status === 'complete') toastMsg(t('done_toast', r.name)); }
      }
    } catch {}
  }
  setTimeout(pollRuns, 5000);
}
setTimeout(pollRuns, 5000);
addEventListener('oryvia-language-changed', () => { if (view() === 'population' || view() === 'research-harness') render(G.mode); });
function summary() {
  const fileChange = G.files.length > 0 && !inputsMatch();
  const waiting = pendingUpload(), failed = failedUpload();
  if (fileChange || waiting || failed) return {
    files: G.files.slice(0, 8).map(f => ({name: f.name?.slice(0, 100), recognised_as: f.role || (f.type !== 'auto' ? f.type : undefined),
      status: f.error ? 'failed' : f.upload_id ? 'uploaded' : 'uploading'})),
    other_files: [], sample_match: null, runnable: [], issues: failed ? ['upload_failed'] : [],
    parameter_plan: {status: failed ? 'needs_data' : 'checking', settings: {}}, proposed_settings: null,
  };
  const d = G.dataset;
  if (!d && !G.building) return null;
  const files = (d?.files || []).slice(0, 8).map(c => ({name: c.name?.slice(0, 100), recognised_as: c.role, format: c.format, coding: c.encoding?.encoding || null,
    samples: c.sample_n || null, traits: c.traits ? c.traits.length : undefined}));
  const extra = (d?.extra_files || []).slice(0, 8).map(e => ({name: e.name?.slice(0, 100), declared_as: e.type}));
  const p = G.plan?.params;
  const status = G.building || G.planBusy ? 'checking' : !d?.ready ? 'needs_data' : G.planError ? 'invalid'
    : G.pendingSettings.size ? 'edited' : p ? 'ready' : 'unavailable';
  const settings = p && !['checking', 'needs_data'].includes(status) ? Object.fromEntries(
    Object.entries(p).filter(([, value]) => value.domain).map(([field, value]) => [field, {
      recommended: value.default ?? value.value, checked: value.value, min: value.domain.min, max: value.domain.max,
      integer: value.domain.integer, edited: Boolean(value.set_by_user),
    }])) : {};
  return {files, other_files: extra, sample_match: d?.sample_match ? {matched: d.sample_match.matched_n, genotype: d.sample_match.genotype_n, phenotype: d.sample_match.phenotype_n} : null,
    runnable: (d?.capabilities || []).filter(c => c.runnable).slice(0, 8).map(c => c.label), issues: (d?.issues || []).slice(0, 8).map(i => i.code),
    parameter_plan: {status, settings},
    proposed_settings: p && status !== 'checking' ? Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Array.isArray(v.value) ? v.value.length + ' traits' : v.value])) : null};
}
function openSettings() {
  G.page = 'new';
  G.renderEpoch = (G.renderEpoch || 0) + 1;
}
window.OryviaGwasStudio = Object.freeze({render: mode => render(mode === 'harness' ? 'harness' : 'population'), openSettings, summary, replayCommand});
})();
