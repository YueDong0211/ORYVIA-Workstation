/* Standard population workflow. Files stay on the server; only bounded previews
   and result pages enter the browser. No model inference or automatic remapping. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
dosageVcfHelp:["VCF 剂量模式仅使用双等位位点；GT 必须含 P 个等位基因，DS 按 0–P 解释。多等位编号不能当作拷贝数。", "VCF 劑量模式僅使用雙等位基因座；GT 須含 P 個等位基因，DS 按 0–P 解讀。多等位編號不可當作拷貝數。", "VCF dosage mode uses biallelic loci only. GT must contain P alleles; DS is interpreted on 0–P. Multiallelic indices are not copy counts.", "Le mode dosage VCF utilise uniquement les loci bialléliques. GT doit contenir P allèles ; DS est interprété sur 0–P. Les indices multialléliques ne sont pas des copies.", "El modo de dosis VCF usa solo loci bialélicos. GT debe contener P alelos; DS se interpreta entre 0 y P. Los índices multialélicos no son copias.", "VCF dosi moduak locus bialelikoak bakarrik erabiltzen ditu. GTk P alelo behar ditu; DS 0–P tartekoa da. Indize multialelikoak ez dira kopia-kopuruak.", "El mode de dosi VCF utilitza només loci bial·lèlics. GT ha de contenir P al·lels; DS s’interpreta entre 0 i P. Els índexs multial·lèlics no són còpies."],
categoryMatrix:["类别标签请上传 TSV、CSV 或 XLSX 矩阵；VCF 请使用剂量模式。", "類別標籤請上傳 TSV、CSV 或 XLSX 矩陣；VCF 請使用劑量模式。", "Upload category labels as a TSV, CSV or XLSX matrix; use dosage mode for VCF.", "Importez les catégories en TSV, CSV ou XLSX ; utilisez le mode dosage pour VCF.", "Cargue categorías como matriz TSV, CSV o XLSX; para VCF use dosis.", "Kargatu kategoriak TSV, CSV edo XLSX matrizean; erabili dosi modua VCFrako.", "Carrega categories en una matriu TSV, CSV o XLSX; per a VCF utilitza dosi."],
backendUpgrade:["当前运行服务尚未提供此输入类型，请更新并重启工作站。", "目前服務尚未提供此輸入類型，請更新並重新啟動工作站。", "The running service does not support this input type yet. Update and restart the workstation.", "Le service actif ne prend pas encore en charge ce type. Mettez à jour et redémarrez la station.", "El servicio activo aún no admite este tipo. Actualice y reinicie la estación.", "Zerbitzuak ez du sarrera mota hau onartzen oraindik. Eguneratu eta berrabiarazi lan-estazioa.", "El servei actiu encara no admet aquest tipus. Actualitza i reinicia l’estació."],
ploidyInvalid:["倍性 P 必须是 1–127 的整数。", "倍數性 P 必須為 1–127 的整數。", "Ploidy P must be an integer from 1 to 127.", "La ploïdie P doit être un entier entre 1 et 127.", "La ploidía P debe ser un entero entre 1 y 127.", "Ploidia P 1 eta 127 arteko osokoa izan behar da.", "La ploïdia P ha de ser un enter entre 1 i 127."],
ploidyRoute:["非二倍体剂量请在当前页运行分块 GLM；其他模型的衔接目前只接受二倍体剂量，不能直接传递或裁切。", "非二倍體劑量請於目前頁面執行分塊 GLM；其他模型目前僅接受二倍體劑量，不可直接傳遞或裁切。", "Run non-diploid dosage with the block GLM on this page. Other model adapters currently accept diploid dosage only; values cannot be passed through or clipped.", "Exécutez les dosages non diploïdes avec le GLM par blocs ici. Les autres adaptateurs acceptent uniquement les dosages diploïdes, sans troncature.", "Ejecute dosis no diploides con el GLM por bloques de esta página. Los otros adaptadores solo aceptan dosis diploides; no recorte los valores.", "Erabili orri honetako blokekako GLM dosi ez-diploideetarako. Beste egokigailuek dosi diploideak bakarrik onartzen dituzte; ez moztu balioak.", "Executa dosis no diploides amb el GLM per blocs d’aquesta pàgina. Els altres adaptadors només accepten dosis diploides; no retallis els valors."],
categoryRoute:["类别标签需使用效应估计。请选择 ORYVIA，保留原标签准备对比；不会将 A/T/C/G 排成数值大小。", "類別標籤需使用效應估計。請選 ORYVIA，保留原標籤準備對比；不會將 A/T/C/G 排成數值大小。", "Category labels use Effect estimation. Choose ORYVIA to prepare contrasts with the original labels; A/T/C/G are not numerically ordered.", "Les catégories utilisent l’estimation des effets. Choisissez ORYVIA pour conserver les étiquettes ; A/T/C/G ne sont pas ordonnés numériquement.", "Las categorías usan la estimación de efectos. Elija ORYVIA para conservar las etiquetas; A/T/C/G no se ordenan numéricamente.", "Kategoriek efektuen estimazioa erabiltzen dute. Aukeratu ORYVIA etiketak gordetzeko; A/T/C/G ez dira zenbakiz ordenatzen.", "Les categories utilitzen l’estimació d’efectes. Tria ORYVIA per conservar les etiquetes; A/T/C/G no s’ordenen numèricament."],
categoryAction:["准备类别对比分析", "準備類別對比分析", "Prepare category contrasts", "Préparer les contrastes de catégories", "Preparar contrastes de categorías", "Prestatu kategorien kontrasteak", "Prepara contrastos de categories"],
missingHelp:["0 是有效观测；缺失请留空或写 NA，不要填 0。", "0 是有效觀測；缺失請留空或填 NA，不要填 0。", "Zero is observed data; use a blank or NA for missing values, never zero.", "Zéro est une observation ; utilisez une cellule vide ou NA pour les valeurs manquantes.", "Cero es un dato observado; use una celda vacía o NA para datos faltantes, nunca cero.", "Zero behatutako datua da; hutsik edo NA erabili faltan diren balioetarako, ez zero.", "Zero és una observació; deixa la cel·la buida o posa NA per als valors mancants, mai zero."],
binaryHelp:["使用已整理好的 0/1 指示矩阵：0=未携带，1=携带。VCF 不会自动转换为携带状态。", "使用已整理的 0/1 指示矩陣：0=未攜帶，1=攜帶。VCF 不會自動轉換為攜帶狀態。", "Use a prepared 0/1 indicator matrix: 0=absent, 1=present. VCF is not automatically recoded to carrier status.", "Utilisez une matrice indicatrice 0/1 : 0=absent, 1=présent. Le VCF n’est pas automatiquement recodé.", "Use una matriz indicadora 0/1: 0=ausente, 1=presente. El VCF no se recodifica automáticamente.", "Erabili 0/1 adierazle-matrizea: 0=ez, 1=bai. VCF ez da automatikoki birkodetzen.", "Utilitza una matriu indicadora 0/1: 0=absent, 1=present. El VCF no es recodifica automàticament."],
categoricalHelp:["每个位点一列，标签按原样区分。A/T/C/G、AA/AG 或数字 0–4 都可以表示类别；数字类别不表示拷贝数。自研分析比较“该类别”与“其余已观测类别”，不推断相位、倍性或 AG=GA。", "每個基因座一欄，標籤依原樣區分。A/T/C/G、AA/AG 或數字 0–4 均可表示類別；數字類別不表示拷貝數。自研分析比較「該類別」與「其餘已觀測類別」，不推斷相位、倍數性或 AG=GA。", "One locus per column; labels remain literal. A/T/C/G, AA/AG or numbers 0–4 may denote categories, not copy counts. Native analysis compares each category with other observed categories; it does not infer phase, ploidy or AG=GA.", "Un locus par colonne ; les étiquettes restent littérales. A/T/C/G, AA/AG ou 0–4 peuvent désigner des catégories, pas des copies. L’analyse native compare chaque catégorie aux autres catégories observées, sans inférer phase, ploïdie ou AG=GA.", "Un locus por columna; se conservan las etiquetas literales. A/T/C/G, AA/AG o 0–4 pueden ser categorías, no copias. El análisis nativo compara cada categoría con las demás observadas, sin inferir fase, ploidía ni AG=GA.", "Locus bat zutabeko; etiketak bere horretan. A/T/C/G, AA/AG edo 0–4 kategoriak izan daitezke, ez kopia-kopuruak. Analisi natiboak kategoria bakoitza behatutako besteekin alderatzen du; ez du fasea, ploidia edo AG=GA ondorioztatzen.", "Un locus per columna; les etiquetes es conserven literalment. A/T/C/G, AA/AG o 0–4 poden ser categories, no còpies. L’anàlisi nativa compara cada categoria amb les altres observades, sense inferir fase, ploïdia ni AG=GA."],
copyRange:["当前剂量范围：0–{P}；估计剂量可以是小数。", "目前劑量範圍：0–{P}；估計劑量可為小數。", "Current dosage range: 0–{P}; expected dosage may be fractional.", "Dosage actuel : 0–{P} ; le dosage attendu peut être fractionnaire.", "Rango de dosis: 0–{P}; la dosis esperada admite decimales.", "Dosi-tartea: 0–{P}; espero den dosia zatikizkoa izan daiteke.", "Rang de dosi: 0–{P}; la dosi esperada admet decimals."],
ploidyHelp:["按数据声明倍性：二倍体 P=2、四倍体 P=4、六倍体 P=6。各位点使用同一倍性；混合倍性需拆分。", "依資料指定倍數性：二倍體 P=2、四倍體 P=4、六倍體 P=6。各基因座使用相同倍數性；混合倍數性需拆分。", "Specify the data ploidy: diploid P=2, tetraploid P=4, hexaploid P=6. All loci must share this ploidy; split mixed-ploidy data.", "Précisez la ploïdie : diploïde P=2, tétraploïde P=4, hexaploïde P=6. Tous les loci doivent partager cette ploïdie ; séparez les données mixtes.", "Indique la ploidía: diploide P=2, tetraploide P=4, hexaploide P=6. Todos los loci deben compartirla; separe los datos de ploidía mixta.", "Zehaztu ploidia: diploidea P=2, tetraploidea P=4, hexaploidea P=6. Locus guztiek ploidia bera behar dute; bereizi ploidia mistoak.", "Indica la ploïdia: diploide P=2, tetraploide P=4, hexaploide P=6. Tots els loci l’han de compartir; separa les dades de ploïdia mixta."],
ploidy:["每个位点的等位基因总拷贝数（倍性 P）", "每個基因座的等位基因總拷貝數（倍數性 P）", "Total allele copies per locus (ploidy P)", "Nombre total de copies par locus (ploïdie P)", "Copias totales por locus (ploidía P)", "Alelo-kopia guztiak locus bakoitzeko (ploidia P)", "Còpies totals per locus (ploïdia P)"],
categorical:["类别标签（A/T/C/G、AA/AG、Hap 等）", "類別標籤（A/T/C/G、AA/AG、Hap 等）", "Category labels (A/T/C/G, AA/AG, Hap, etc.)", "Catégories (A/T/C/G, AA/AG, Hap, etc.)", "Categorías (A/T/C/G, AA/AG, Hap, etc.)", "Kategoria-etiketak (A/T/C/G, AA/AG, Hap…)", "Categories (A/T/C/G, AA/AG, Hap, etc.)"],
title:['群体关联分析','族群關聯分析','Population association','Association de population','Asociación poblacional','Populazio-asoziazioa','Associació poblacional'],
intro:["上传表型与基因型，先说明取值含义，再按材料编号对齐并选择分析。", "上傳表現型與基因型，先說明取值含義，再依材料編號對齊並選擇分析。", "Upload phenotypes and genotypes, specify what the values mean, then align sample IDs and choose an analysis.", "Importez phénotypes et génotypes, précisez le sens des valeurs, puis alignez les échantillons et choisissez une analyse.", "Cargue fenotipos y genotipos, indique el significado de los valores, alinee las muestras y elija el análisis.", "Kargatu fenotipoak eta genotipoak, zehaztu balioen esanahia, lerrokatu laginak eta aukeratu analisia.", "Carrega fenotips i genotips, indica què representen els valors, alinea les mostres i tria una anàlisi."],
input:['标准输入','標準輸入','Standard inputs','Entrées standard','Entradas estándar','Sarrera estandarrak','Entrades estàndard'],
model:['关联模型','關聯模型','Association model','Modèle d’association','Modelo de asociación','Asoziazio-eredua','Model d’associació'],
run:['运行分析','執行分析','Run analysis','Lancer l’analyse','Ejecutar análisis','Exekutatu analisia','Executa l’anàlisi'],
results:['结果与后续分析','結果及後續分析','Results and follow-up','Résultats et suites','Resultados y seguimiento','Emaitzak eta hurrengo analisiak','Resultats i seguiment'],
name:['分析名称','分析名稱','Analysis name','Nom de l’analyse','Nombre del análisis','Analisiaren izena','Nom de l’anàlisi'],
nameHint:['为本次分析命名','為本次分析命名','Name this analysis','Nommer cette analyse','Nombre este análisis','Izendatu analisia','Anomena aquesta anàlisi'],
genotype:['基因型矩阵 / VCF','基因型矩陣 / VCF','Genotype matrix / VCF','Matrice génotypique / VCF','Matriz de genotipos / VCF','Genotipo-matrizea / VCF','Matriu de genotips / VCF'],
phenotype:['表型矩阵','表現型矩陣','Phenotype matrix','Matrice phénotypique','Matriz de fenotipos','Fenotipo-matrizea','Matriu de fenotips'],
covariates:['协变量矩阵','共變量矩陣','Covariate matrix','Matrice de covariables','Matriz de covariables','Kobariable-matrizea','Matriu de covariables'],
variant_map:['位点坐标表','基因座標表','Marker coordinates','Coordonnées des marqueurs','Coordenadas de marcadores','Markatzaileen koordenatuak','Coordenades dels marcadors'],
required:['必需','必需','Required','Requis','Obligatorio','Beharrezkoa','Obligatori'],
optional:['可选','可選','Optional','Facultatif','Opcional','Aukerakoa','Opcional'],
choose:['选择文件','選擇檔案','Choose file','Choisir un fichier','Elegir archivo','Aukeratu fitxategia','Tria un fitxer'],
replace:['更换文件','更換檔案','Replace file','Remplacer','Reemplazar','Ordeztu','Substitueix'],
remove:['移除','移除','Remove','Retirer','Quitar','Kendu','Elimina'],
template:['下载模板','下載範本','Download template','Télécharger le modèle','Descargar plantilla','Deskargatu txantiloia','Descarrega la plantilla'],
inspect:['检查输入','檢查輸入','Check inputs','Vérifier les entrées','Verificar entradas','Egiaztatu sarrerak','Comprova les entrades'],
inspectCurrent:['检查当前输入','檢查目前輸入','Check current inputs','Vérifier les entrées actuelles','Verificar entradas actuales','Egiaztatu uneko sarrerak','Comprova les entrades actuals'],
checkChanged:['输入或设置已更改，请重新检查后运行。','輸入或設定已變更，請重新檢查後執行。','Inputs or settings changed. Check them again before running.','Les entrées ou paramètres ont changé. Vérifiez-les avant de lancer.','Las entradas o ajustes cambiaron. Verifíquelos antes de ejecutar.','Sarrerak edo ezarpenak aldatu dira. Egiaztatu berriro exekutatu aurretik.','Les entrades o els ajusts han canviat. Comprova’ls abans d’executar.'],
missingInputs:['尚需上传','尚需上傳','Still required','Fichiers manquants','Faltan archivos','Falta diren fitxategiak','Fitxers pendents'],
completeInputs:['补充输入文件','補充輸入檔案','Add missing inputs','Ajouter les fichiers manquants','Añadir entradas pendientes','Gehitu falta diren sarrerak','Afegeix les entrades pendents'],
checking:['正在检查输入','正在檢查輸入','Checking inputs','Vérification des entrées','Verificando entradas','Sarrerak egiaztatzen','Comprovant les entrades'],
verified:['格式预检完成','格式預檢完成','Format preflight complete','Format vérifié','Formato verificado','Formatua egiaztatuta','Format verificat'],
preview:['文件预览','檔案預覽','File preview','Aperçu du fichier','Vista previa','Fitxategiaren aurrebista','Previsualització'],
optionalPhenotypeQc:["文件格式和材料编号仍需核对。表型质控可跳过；少见表型按原值分析。数值矫正仅供探索，另选副本后才使用更正值。", "檔案格式和材料編號仍需核對。表現型品管可略過；罕見表現型依原值分析。數值矯正僅供探索，另選副本後才使用更正值。", "Input checks verify file formats and sample IDs. Phenotype QC is optional. Rare values are kept. Numerical correction is exploratory; select the copy to use verified changes.", "Le format des fichiers et les identifiants sont vérifiés. Le contrôle des phénotypes est facultatif. Les valeurs rares sont conservées. Pour explorer une correction, choisissez la copie.", "Se comprueban los formatos y los identificadores. El control de los fenotipos es opcional. Se conservan los valores raros. Selecciona la copia para explorar las correcciones.", "Fitxategien formatua eta lagin-identifikatzaileak egiaztatzen dira. Fenotipoen kontrola aukerakoa da. Balio arraroak gordetzen dira. Zuzenketak aztertzeko, hautatu kopia.", "Es comproven els formats i els identificadors. El control dels fenotips és opcional. Es conserven els valors rars. Selecciona la còpia per explorar les correccions."],
previewNote:['仅显示前 8 行、8 列；分析使用完整文件。','僅顯示前 8 列、8 欄；分析使用完整檔案。','Only the first 8 rows and 8 columns are shown; analysis uses the complete file.','Seules 8 lignes et 8 colonnes sont affichées ; le fichier complet est analysé.','Se muestran 8 filas y 8 columnas; se analiza el archivo completo.','Lehen 8 errenkadak eta 8 zutabeak; analisiak fitxategi osoa erabiltzen du.','Es mostren 8 files i 8 columnes; s’analitza el fitxer complet.'],
rules:['输入规则','輸入規則','Input rules','Règles d’entrée','Reglas de entrada','Sarrera-arauak','Regles d’entrada'],
encoding:["基因型取值含义", "基因型取值含義", "Meaning of genotype values", "Signification des valeurs génotypiques", "Significado de los valores genotípicos", "Genotipo-balioen esanahia", "Significat dels valors genotípics"],
dosage:["等位基因拷贝数 / 估计剂量", "等位基因拷貝數 / 估計劑量", "Allele copies / expected dosage", "Copies alléliques / dosage attendu", "Copias alélicas / dosis esperada", "Alelo-kopiak / espero den dosia", "Còpies al·lèliques / dosi esperada"],
binary:["携带状态（0=未携带，1=携带）", "攜帶狀態（0=未攜帶，1=攜帶）", "Carrier status (0=no, 1=yes)", "Portage (0=non, 1=oui)", "Portador (0=no, 1=sí)", "Eramatea (0=ez, 1=bai)", "Portador (0=no, 1=sí)"],
vcfField:["VCF 基因型字段（表格文件不使用）", "VCF 基因型欄位（表格檔案不使用）", "VCF genotype field (not used for tables)", "Champ VCF (sans effet sur les tableaux)", "Campo VCF (no se usa en tablas)", "VCF eremua (ez da tauletan erabiltzen)", "Camp VCF (no s’utilitza en taules)"],
gtCall:["GT · 已判定的基因型", "GT · 已判定的基因型", "GT · genotype calls", "GT · génotype appelé", "GT · genotipo asignado", "GT · genotipo-deiak", "GT · genotip assignat"],
dsDose:["DS · 估计的等位基因拷贝数", "DS · 估計的等位基因拷貝數", "DS · expected allele copies", "DS · copies alléliques attendues", "DS · copias alélicas esperadas", "DS · espero diren alelo-kopiak", "DS · còpies al·lèliques esperades"],
reference:['坐标版本','座標版本','Coordinate build','Version des coordonnées','Versión de coordenadas','Koordenatu-bertsioa','Versió de coordenades'],
custom:['自定义版本','自訂版本','Custom build','Version personnalisée','Versión personalizada','Bertsio pertsonalizatua','Versió personalitzada'],
none:['无物理坐标','無實體座標','No physical coordinates','Sans coordonnées physiques','Sin coordenadas físicas','Koordenatu fisikorik gabe','Sense coordenades físiques'],
traits:['分析性状','分析性狀','Traits to analyse','Caractères à analyser','Rasgos a analizar','Aztertu beharreko ezaugarriak','Trets per analitzar'],
allTraits:['全部性状','全部性狀','All traits','Tous les caractères','Todos los caracteres','Ezaugarri guztiak','Tots els caràcters'],
advanced:['高级分析入口','進階分析入口','Advanced analysis','Analyses avancées','Análisis avanzado','Analisi aurreratuak','Anàlisi avançada'],
advancedModels:['其他关联模型','其他關聯模型','Other association models','Autres modèles d’association','Otros modelos de asociación','Beste asoziazio-ereduak','Altres models d’associació'],
bayes:['多性状贝叶斯效应','多性狀貝葉斯效應','Multitrait Bayesian effects','Effets bayésiens multicaractères','Efectos bayesianos multirrasgo','Ezaugarri anitzeko efektu bayesiarrak','Efectes bayesians multitrets'],
methods:['选择后续方法','選擇後續方法','Choose follow-up methods','Choisir les analyses suivantes','Elegir métodos posteriores','Aukeratu hurrengo metodoak','Tria mètodes posteriors'],
quality:['筛选与运行设置','篩選及執行設定','Filters and execution','Filtres et exécution','Filtros y ejecución','Iragazkiak eta exekuzioa','Filtres i execució'],
cancel:['取消运行','取消執行','Cancel run','Annuler l’exécution','Cancelar ejecución','Ezeztatu exekuzioa','Cancel·la l’execució'],
retry:['重试连接','重試連線','Retry connection','Réessayer la connexion','Reintentar conexión','Saiatu berriro','Reintenta la connexió'],
waiting:['等待运行服务','等待執行服務','Waiting for the service','En attente du service','Esperando el servicio','Zerbitzuaren zain','Esperant el servei'],
unavailable:['运行服务不可用；请启动工作站后重试。','執行服務無法使用；請啟動工作站後重試。','The analysis service is unavailable. Start the workstation and retry.','Service indisponible. Démarrez la station et réessayez.','Servicio no disponible. Inicie la estación y reintente.','Zerbitzua ez dago erabilgarri. Abiarazi lan-estazioa.','Servei no disponible. Inicia l’estació i reintenta.'],
queued:['排队中','排程中','Queued','En attente','En cola','Ilaran','En cua'],
running:['计算中','計算中','Running','En cours','En ejecución','Exekutatzen','En execució'],
complete:['结果文件已生成','結果檔案已產生','Results ready','Résultats disponibles','Resultados disponibles','Emaitzak prest','Resultats disponibles'],
fully_estimable:['全部对比可估计','全部對比可估計','All contrasts estimable','Tous les contrastes sont estimables','Todos los contrastes son estimables','Kontraste guztiak estima daitezke','Tots els contrasts són estimables'],
partially_estimable:['部分对比可估计','部分對比可估計','Some contrasts estimable','Certains contrastes sont estimables','Algunos contrastes son estimables','Kontraste batzuk estima daitezke','Alguns contrasts són estimables'],
not_estimable:['无法估计效应','無法估計效應','Effect not estimable','Effet non estimable','Efecto no estimable','Ezin da efektua estimatu','Efecte no estimable'],
qc_excluded:['未通过质量筛选','未通過品質篩選','Excluded by quality filters','Exclu par le contrôle qualité','Excluido por control de calidad','Kalitate-iragazkiek baztertua','Exclòs pel control de qualitat'],
trait_not_estimable:['表型或协变量缺少有效对比','表現型或共變量缺少有效對比','Trait or covariates lack a usable contrast','Contraste inexploitable pour le caractère ou les covariables','Sin contraste válido para el carácter o sus covariables','Ez dago ezaugarriaren edo kobariableen kontraste baliagarririk','Sense contrast vàlid per al caràcter o les covariables'],
interrupted:['运行中断','執行中斷','Run interrupted','Exécution interrompue','Ejecución interrumpida','Exekuzioa eten da','Execució interrompuda'],
failed:['运行失败','執行失敗','Run failed','Échec de l’exécution','Ejecución fallida','Exekuzioak huts egin du','Ha fallat l’execució'],
cancelled:['已取消','已取消','Cancelled','Annulé','Cancelado','Ezeztatuta','Cancel·lat'],
disconnected:['连接中断，重新连接后可继续查看进度。','連線中斷，重新連線後可繼續查看進度。','Connection interrupted. Reconnect to resume monitoring.','Connexion interrompue. Reconnectez-vous pour suivre la progression.','Conexión interrumpida. Reconecte para ver el progreso.','Konexioa eten da. Berriz konektatu aurrerapena ikusteko.','Connexió interrompuda. Torna a connectar per seguir el progrés.'],
downloads:['下载完整结果','下載完整結果','Download full results','Télécharger tous les résultats','Descargar resultados completos','Deskargatu emaitza osoak','Descarrega els resultats complets'],
previous:['上一页','上一頁','Previous','Précédent','Anterior','Aurrekoa','Anterior'],
next:['下一页','下一頁','Next','Suivant','Siguiente','Hurrengoa','Següent'],
empty:['尚无分析结果','尚無分析結果','No analysis result yet','Aucun résultat','Aún no hay resultados','Ez dago emaitzarik oraindik','Encara no hi ha resultats'],
markers:['位点','基因座','Markers','Marqueurs','Marcadores','Markatzaileak','Marcadors'],
tested:['成功检验','成功檢驗','Tested','Tests réalisés','Pruebas realizadas','Probatuak','Proves realitzades'],
excluded:['未检验','未檢驗','Not tested','Non testés','No evaluados','Probatu gabeak','No avaluats'],
filesReady:['请先上传表型与基因型文件。','請先上傳表現型及基因型檔案。','Upload phenotype and genotype files first.','Importer d’abord phénotypes et génotypes.','Cargue primero fenotipos y genotipos.','Lehenik kargatu fenotipoak eta genotipoak.','Carrega primer els fenotips i genotips.'],
nameRequired:['请输入分析名称。','請輸入分析名稱。','Enter an analysis name.','Saisir un nom d’analyse.','Introduzca un nombre.','Idatzi analisiaren izena.','Introdueix un nom.'],
checkRequired:['文件或设置已更改，请重新检查输入。','檔案或設定已更改，請重新檢查輸入。','Files or settings changed. Check the inputs again.','Entrées modifiées. Vérifiez-les à nouveau.','Se modificaron las entradas. Verifíquelas de nuevo.','Sarrerak aldatu dira. Egiaztatu berriro.','Les entrades han canviat. Torna-les a comprovar.'],
restore:['恢复上次运行','恢復上次執行','Resume last run','Reprendre la dernière exécution','Retomar ejecución anterior','Berreskuratu azken exekuzioa','Reprèn l’última execució']
};
Object.assign(words,{
 followup:['后续方法','後續方法','Follow-up methods','Méthodes complémentaires','Métodos posteriores','Ondorengo metodoak','Mètodes posteriors'],
 modelRun:['模型与运行','模型與執行','Model and run','Modèle et exécution','Modelo y ejecución','Eredua eta exekuzioa','Model i execució'],
 currentInputs:['当前输入','目前輸入','Current inputs','Entrées actuelles','Entradas actuales','Uneko sarrerak','Entrades actuals'],
 contract:['表格规则与工具','表格規則及工具','Table rules and tools','Règles des tableaux et outils','Reglas de tablas y herramientas','Taulen arauak eta tresnak','Regles de taules i eines'],
 annotations:['注释与参考文件','註解及參考檔案','Annotations and reference files','Annotations et fichiers de référence','Anotaciones y archivos de referencia','Anotazioak eta erreferentzia-fitxategiak','Anotacions i fitxers de referència'],
 annotationsHint:['需要基因注释时展开','需要基因註解時展開','Expand when annotating genes','Ouvrir pour annoter les gènes','Abrir para anotar genes','Ireki geneak anotatzeko','Obre per anotar gens'],
 execution:['执行方式','執行方式','Execution mode','Mode d’exécution','Modo de ejecución','Exekuzio-modua','Mode d’execució'],
 blockExecution:['按位点分块计算 · Python','按基因座分塊計算 · Python','Process markers in blocks · Python','Calcul par blocs de marqueurs · Python','Procesar marcadores por bloques · Python','Prozesatu markatzaileak blokeka · Python','Processa marcadors per blocs · Python'],
 advancedParameters:['高级参数与完整配置','進階參數及完整設定','Advanced parameters and full setup','Paramètres avancés et configuration complète','Parámetros avanzados y configuración completa','Parametro aurreratuak eta konfigurazio osoa','Paràmetres avançats i configuració completa'],
 selectedModelRequired:['请在所选方法的参数页运行，或选择 GLM 后使用其运行设置。','請於所選方法的參數頁執行，或選擇 GLM 後使用其執行設定。','Run from the selected model interface, or choose GLM to use its execution settings.','Lancez l’analyse depuis la page du modèle choisi, ou sélectionnez GLM pour ses paramètres d’exécution.','Ejecute desde la página del modelo seleccionado o elija GLM para usar sus ajustes de ejecución.','Exekutatu hautatutako ereduaren orritik, edo aukeratu GLM haren exekuzio-ezarpenak erabiltzeko.','Executa des de la pàgina del model seleccionat, o tria GLM per utilitzar els seus ajusts d’execució.'],
 blockSettings:['性状、筛选与运行设置','性狀、篩選及執行設定','Traits, filters and execution','Caractères, filtres et exécution','Rasgos, filtros y ejecución','Ezaugarriak, iragazkiak eta exekuzioa','Trets, filtres i execució'],
 pendingResults:['运行完成后，在这里查看和下载结果。','執行完成後，在此檢視及下載結果。','View and download results here after the run.','Consultez et téléchargez les résultats après l’exécution.','Vea y descargue aquí los resultados tras la ejecución.','Ikusi eta deskargatu emaitzak hemen exekuzioaren ondoren.','Consulta i descarrega els resultats després de l’execució.'],
 limits:['完整模型会按实际输入检查规模与依赖。','完整模型會依實際輸入檢查規模及依賴。','Full models check input size and dependencies before running.','Les modèles complets vérifient la taille et les dépendances.','Los modelos completos verifican tamaño y dependencias.','Eredu osoek sarreren tamaina eta mendekotasunak egiaztatzen dituzte.','Els models complets comproven la mida i les dependències.'],
 noFile:['未选择','尚未選取','Not selected','Non sélectionné','Sin seleccionar','Hautatu gabe','Sense seleccionar'],
 gwasRun:['运行 GWAS','執行 GWAS','Run GWAS','Lancer la GWAS','Ejecutar GWAS','Exekutatu GWAS','Executa la GWAS'],
 gwasIntro:['选择基因型和定量表型文件。工作站按材料编号匹配，输出各位点的关联结果。','選擇基因型與定量表現型檔案。工作站依材料編號配對，輸出各基因座的關聯結果。','Choose genotype and quantitative phenotype files. The workstation matches sample IDs and reports associations by marker.','Choisissez les fichiers de génotypes et de phénotypes quantitatifs. Les échantillons sont appariés par identifiant.','Elija los archivos de genotipos y fenotipos cuantitativos. Se emparejan las muestras por identificador.','Aukeratu genotipoen eta fenotipo kuantitatiboen fitxategiak. Laginak identifikatzailearen arabera parekatzen dira.','Trieu els fitxers de genotips i fenotips quantitatius. Les mostres s’aparellen per identificador.'],
 savedResults:['打开已有结果','開啟已有結果','Open saved results','Ouvrir les résultats enregistrés','Abrir resultados guardados','Zabaldu gordetako emaitzak','Obre els resultats desats'],
 harnessTitle:['研究助手 Harness','研究助理 Harness','Research Harness','Assistant de recherche Harness','Asistente de investigación Harness','Harness ikerketa-laguntzailea','Assistent de recerca Harness'],
 harnessIntro:['上传分析文件，按输入规模生成 GWAS 参数。核对或修改后再运行。','上傳分析檔案，依輸入規模產生 GWAS 參數。核對或修改後再執行。','Upload analysis files to prepare GWAS settings from the input size. Review or edit them before running.','Importez les fichiers pour proposer des réglages GWAS adaptés à leur taille. Vérifiez-les ou modifiez-les avant de lancer.','Cargue los archivos para preparar parámetros de GWAS según el tamaño de los datos. Revise o edite antes de ejecutar.','Igo analisi-fitxategiak GWAS ezarpenak datuen tamainara egokitzeko. Egiaztatu edo aldatu exekutatu aurretik.','Carregueu els fitxers per preparar paràmetres de GWAS segons la mida de les dades. Reviseu-los o editeu-los abans de l’execució.'],
 uploadRole:['文件类型','檔案類型','File type','Type de fichier','Tipo de archivo','Fitxategi mota','Tipus de fitxer'],
 dropFile:['也可拖入一个文件','也可拖入一個檔案','Or drop one file here','Vous pouvez déposer un fichier ici','También puede arrastrar un archivo','Fitxategi bakarra hona arrastatu dezakezu','També podeu arrossegar-hi un fitxer'],
 confirmEncoding:['选择文件中数值的含义','選擇檔案中數值的含義','Choose what the values represent','Sélectionnez la signification des valeurs','Elija qué representan los valores','Aukeratu balioen esanahia','Trieu què representen els valors'],
 binaryConflict:['如果 2 表示两份等位基因，选择拷贝数；如果是类别编号，选择类别标签。可直接重试。','若 2 表示兩份等位基因，請選擇拷貝數；若是類別編號，請選擇類別標籤。可直接重試。','If 2 means two allele copies, choose allele copies. If it is a category code, choose category labels. You can retry with these files.','Si 2 signifie deux copies alléliques, choisissez les copies. Si c’est un code de catégorie, choisissez les catégories. Vous pouvez réessayer avec ces fichiers.','Si 2 significa dos copias del alelo, elija copias. Si es un código de categoría, elija categorías. Puede volver a intentarlo con estos archivos.','2 bi alelo-kopia bada, aukeratu alelo-kopiak; kategoriaren kodea bada, aukeratu kategoriak. Fitxategi berak berrerabili ditzakezu.','Si 2 indica dues còpies al·lèliques, trieu còpies. Si és un codi de categoria, trieu categories. Podeu tornar-ho a provar amb aquests fitxers.'],
 prepareSettings:['生成参数建议','產生參數建議','Suggest settings','Proposer des réglages','Sugerir parámetros','Proposatu ezarpenak','Suggereix paràmetres'],
 planReady:['已按样本数、位点数和内存预算填写分块设置。已手动修改的参数保留。','已依樣本數、基因座數及記憶體預算填入分塊設定。手動修改的參數保留。','Block settings use sample count, marker count and the memory budget. Manual edits are kept.','La taille des blocs dépend des effectifs, des marqueurs et du budget mémoire. Les modifications manuelles sont conservées.','El tamaño de bloque usa los recuentos de muestras y marcadores y el límite de memoria. Se conservan los cambios manuales.','Bloke-tamainak lagin kopurua, markatzaile kopurua eta memoria-muga darabiltza. Eskuzko aldaketak mantentzen dira.','La mida de bloc usa els recomptes de mostres i marcadors i el límit de memòria. Es conserven els canvis manuals.'],
 chooseTrait:['可先在此选择全部性状，或生成建议后选择单个性状。','可先選擇全部性狀，或產生建議後選擇單一性狀。','Use all traits or generate settings to choose one.','Utilisez tous les caractères, ou générez les réglages pour en choisir un.','Use todos los caracteres o genere parámetros para elegir uno.','Erabili ezaugarri guztiak, edo sortu ezarpenak bat aukeratzeko.','Useu tots els caràcters o genereu els ajustos per triar-ne un.'],
 runContinues:['提交后由本地服务继续计算。可从「打开已有结果」查看进度。','送出後由本機服務繼續計算。可從「開啟已有結果」查看進度。','The local service runs the analysis. Track it under Open saved results.','Le service local exécute l’analyse. Suivez-la dans les résultats enregistrés.','El servicio local ejecuta el análisis. Consulte el progreso en Resultados guardados.','Tokiko zerbitzuak analisia egiten du. Ikusi aurrerapena gordetako emaitzetan.','El servei local executa l’anàlisi. Consulteu el progrés als resultats desats.'],
 formatHelp:['表格支持 TSV、CSV、分隔文本 TXT 和单工作表 XLSX。基因型也支持 VCF / VCF.GZ。PLINK 文件集请先导出为 VCF。','表格支援 TSV、CSV、分隔文字 TXT 及單一工作表 XLSX。基因型也支援 VCF / VCF.GZ。PLINK 檔案集請先匯出為 VCF。','Tables: TSV, CSV, delimited TXT and single-sheet XLSX. Genotypes also accept VCF / VCF.GZ. Export PLINK file sets to VCF first.','Tableaux : TSV, CSV, TXT délimité et XLSX à une feuille. Génotypes : VCF / VCF.GZ également. Exportez les jeux PLINK en VCF.','Tablas: TSV, CSV, TXT delimitado y XLSX de una hoja. Para genotipos, también VCF / VCF.GZ. Exporte los conjuntos PLINK a VCF.','Taulak: TSV, CSV, TXT mugatua eta orri bakarreko XLSX. Genotipoak: VCF / VCF.GZ ere bai. Esportatu PLINK multzoak VCFra.','Taules: TSV, CSV, TXT delimitat i XLSX d’un full. Genotips: també VCF / VCF.GZ. Exporteu els conjunts PLINK a VCF.'],
 dataAttached:['已上传文件','已上傳檔案','Uploaded files','Fichiers importés','Archivos cargados','Igotako fitxategiak','Fitxers carregats']
});
const index=()=>Math.max(0,locales.indexOf(window.OryviaI18n?.locale)),t=k=>words[k]?.[index()]||k;
// Supplementary labels are rendered inside data-no-i18n; provide their own complete locale set.
// Order: Traditional Chinese, English, French, Spanish, Bizkaiera, Catalan.
const supplementalWords={
 '无坐标也可计算效应；基因定位与曼哈顿图需补充坐标。':['無座標亦可計算效應；基因定位及曼哈頓圖需要補充座標。','Effects can be estimated without coordinates; gene mapping and Manhattan plots require positions.','Les effets peuvent être estimés sans coordonnées ; la localisation des gènes et les graphiques de Manhattan nécessitent des positions.','Los efectos pueden estimarse sin coordenadas; la localización de genes y los gráficos Manhattan requieren posiciones.','Efektuak koordenaturik gabe estimatu daitezke; geneak kokatzeko eta Manhattan grafikoak egiteko posizioak behar dira.','Els efectes es poden estimar sense coordenades; la localització de gens i els gràfics Manhattan requereixen posicions.'],
 '官方来源':['官方來源','Official source','Source officielle','Fuente oficial','Iturri ofiziala','Font oficial'],
 '群体关联记录':['群體關聯記錄','Population analysis history','Historique des analyses de population','Historial de análisis poblacionales','Populazio-analisien historia','Historial d’anàlisis poblacionals'],
 '收起':['收起','Close','Fermer','Cerrar','Itxi','Tanca'],
 '正在读取记录':['正在讀取記錄','Loading records','Chargement des analyses','Cargando registros','Erregistroak kargatzen','Carregant registres'],
 '尚无群体关联记录。':['尚無群體關聯記錄。','No population analysis records yet.','Aucune analyse de population enregistrée.','Aún no hay análisis poblacionales guardados.','Ez dago populazio-analisirik gordeta.','Encara no hi ha anàlisis poblacionals desades.'],
 '打开':['開啟','Open','Ouvrir','Abrir','Ireki','Obre'],
 '其他分析记录':['其他分析記錄','Other analysis records','Autres analyses enregistrées','Otros análisis guardados','Gordetako beste analisiak','Altres anàlisis desades'],
 '请等待参考文件上传完成。':['請等待參考檔案上傳完成。','Wait for the reference upload to complete.','Attendez la fin du transfert du fichier de référence.','Espere a que termine la carga de la referencia.','Itxaron erreferentzia-fitxategia kargatu arte.','Espera que acabi la càrrega de la referència.'],
 '名称限 120 字符，不含控制字符。':['名稱限 120 字元，不含控制字元。','Use an analysis name of at most 120 characters, without control characters.','Le nom peut contenir au maximum 120 caractères, sans caractères de contrôle.','El nombre admite hasta 120 caracteres, sin caracteres de control.','Izenak gehienez 120 karaktere izan ditzake, kontrol-karaktererik gabe.','El nom admet fins a 120 caràcters, sense caràcters de control.'],
 '请输入自定义坐标版本。':['請輸入自訂座標版本。','Enter the custom coordinate build.','Indiquez la version personnalisée des coordonnées.','Introduzca la versión personalizada de coordenadas.','Idatzi koordenatu-bertsio pertsonalizatua.','Introdueix la versió personalitzada de coordenades.'],
 '最大缺失率：0–1':['最大缺失率：0–1','Maximum missing rate: 0–1','Taux maximal de valeurs manquantes : 0–1','Proporción máxima de datos faltantes: 0–1','Falta diren datuen gehieneko proportzioa: 0–1','Proporció màxima de dades mancants: 0–1'],
 '筛选与运行参数不能为空。':['篩選及執行參數不可留空。','Filter and execution settings cannot be blank.','Les paramètres de filtrage et d’exécution doivent être renseignés.','Los parámetros de filtrado y ejecución no pueden estar vacíos.','Iragazkien eta exekuzioaren ezarpenak ezin dira hutsik egon.','Els paràmetres de filtratge i execució no poden estar buits.'],
 '分块大小需为可精确表示的正整数。':['分塊大小須為可精確表示的正整數。','Block size must be a positive whole number that can be represented exactly.','La taille des blocs doit être un entier positif représentable exactement.','El tamaño de bloque debe ser un entero positivo representable con exactitud.','Blokearen tamainak zehazki adierazteko moduko zenbaki oso positiboa izan behar du.','La mida del bloc ha de ser un enter positiu representable exactament.'],
 '文件上传连接中断，请重新选择文件。':['檔案上傳連線中斷，請重新選擇檔案。','Upload connection interrupted. Select the file again.','Transfert interrompu. Sélectionnez à nouveau le fichier.','Se interrumpió la carga. Seleccione de nuevo el archivo.','Kargatzeko konexioa eten da. Aukeratu fitxategia berriro.','S’ha interromput la càrrega. Torna a triar el fitxer.'],
 '已取消文件上传。':['已取消檔案上傳。','File upload cancelled.','Transfert du fichier annulé.','Carga del archivo cancelada.','Fitxategiaren karga ezeztatu da.','S’ha cancel·lat la càrrega del fitxer.'],
 '所选文件为空，请重新选择。':['所選檔案為空，請重新選擇。','The selected file is empty. Choose another file.','Le fichier sélectionné est vide. Choisissez un autre fichier.','El archivo seleccionado está vacío. Elija otro archivo.','Aukeratutako fitxategia hutsik dago. Aukeratu beste bat.','El fitxer seleccionat és buit. Tria’n un altre.'],
 '文件超过本地服务允许的上传大小。':['檔案超過本地服務允許的上傳大小。','This file exceeds the upload size allowed by the local service.','Ce fichier dépasse la taille autorisée par le service local.','El archivo supera el tamaño permitido por el servicio local.','Fitxategiak tokiko zerbitzuaren gehieneko tamaina gainditzen du.','El fitxer supera la mida permesa pel servei local.'],
 '请选择 TSV、CSV 或 XLSX；基因型也可使用 VCF / VCF.GZ。旧 XLS 请在高级转换中处理。':['請選擇 TSV、CSV 或 XLSX；基因型亦可使用 VCF / VCF.GZ。舊版 XLS 請使用進階轉換。','Choose TSV, CSV or XLSX; genotypes also accept VCF / VCF.GZ. Use advanced conversion for legacy XLS.','Choisissez TSV, CSV ou XLSX ; les génotypes acceptent aussi VCF / VCF.GZ. Utilisez la conversion avancée pour les anciens XLS.','Elija TSV, CSV o XLSX; los genotipos también admiten VCF / VCF.GZ. Use la conversión avanzada para XLS antiguos.','Aukeratu TSV, CSV edo XLSX; genotipoetarako VCF / VCF.GZ ere onartzen dira. Erabili bihurketa aurreratua XLS zaharretarako.','Tria TSV, CSV o XLSX; els genotips també admeten VCF / VCF.GZ. Utilitza la conversió avançada per als XLS antics.'],
 '此处检查标题和少量行。运行时核验全部数值、重复材料、匹配及每个位点的可估计性。':['此處檢查標題及少量資料列。執行時核驗全部數值、重複材料、匹配及各位點的可估計性。','This preflight checks headers and a few rows. The run validates all values, duplicate IDs, matching and per-marker estimability.','Ce contrôle vérifie les en-têtes et quelques lignes. L’analyse vérifie toutes les valeurs, les doublons, l’appariement et l’estimabilité par marqueur.','Esta revisión comprueba cabeceras y algunas filas. El análisis verifica todos los valores, duplicados, coincidencias y estimabilidad por marcador.','Aurretiazko egiaztapenak goiburuak eta lerro batzuk aztertzen ditu. Exekuzioak balio guztiak, ID bikoiztuak, parekatzea eta markatzaile bakoitzaren estimagarritasuna egiaztatzen ditu.','Aquesta comprovació revisa capçaleres i algunes files. L’anàlisi verifica tots els valors, duplicats, coincidències i estimabilitat per marcador.'],
 '列':['欄','columns','colonnes','columnas','zutabeak','columnes'],
 '材料':['材料','samples','échantillons','muestras','laginak','mostres'],
 '位点总数在运行时逐块统计。':['位點總數於執行時逐塊統計。','Markers are counted in blocks during the run.','Les marqueurs sont comptés par blocs pendant l’analyse.','Los marcadores se cuentan por bloques durante el análisis.','Markatzaileak blokeka zenbatzen dira exekuzioan.','Els marcadors es compten per blocs durant l’anàlisi.'],
 '匹配材料':['匹配材料','Matched samples','Échantillons appariés','Muestras coincidentes','Parekatutako laginak','Mostres coincidents'],
 '基因型未匹配材料':['基因型未匹配材料','Genotype samples without phenotype','Échantillons génotypés sans phénotype','Muestras de genotipo sin fenotipo','Fenotiporik gabeko genotipo-laginak','Mostres de genotip sense fenotip'],
 '表型未匹配材料':['表型未匹配材料','Phenotype samples without genotype','Échantillons phénotypés sans génotype','Muestras de fenotipo sin genotipo','Genotiporik gabeko fenotipo-laginak','Mostres de fenotip sense genotip'],
 '输入匹配与分析规则':['輸入匹配及分析規則','Input matching and analysis rules','Appariement des entrées et règles d’analyse','Coincidencia de entradas y reglas de análisis','Sarreren parekatzea eta analisi-arauak','Coincidència d’entrades i regles d’anàlisi'],
 '每个位点使用该位点和表型均非缺失的材料；P 为双侧 OLS t 检验，q 为每个性状内可估计且通过筛选的位点的 BH 校正。':['各位點使用該位點及表型皆非缺失的材料；P 為雙側 OLS t 檢驗，q 為各性狀內可估計且通過篩選的位點之 BH 校正。','Each marker uses complete cases for that marker and phenotype. P is from a two-sided OLS t test; q uses BH adjustment within each trait over estimable markers passing the filters.','Chaque marqueur utilise les cas complets pour le génotype et le phénotype. P provient du test t bilatéral OLS ; q applique la correction BH, par caractère, aux marqueurs estimables retenus.','Cada marcador usa casos completos de genotipo y fenotipo. P procede de una prueba t bilateral OLS; q aplica el ajuste BH, por rasgo, a los marcadores estimables que pasan los filtros.','Markatzaile bakoitzean genotipoa eta fenotipoa osorik dituzten kasuak erabiltzen dira. P alde biko OLS t probatik dator; q-k BH zuzenketa aplikatzen die iragazkiak gainditzen dituzten markatzaile estimagarriei, ezaugarri bakoitzean.','Cada marcador utilitza casos complets de genotip i fenotip. P prové d’una prova t bilateral OLS; q aplica l’ajust BH, per tret, als marcadors estimables que passen els filtres.'],
 '取消上传':['取消上傳','Cancel upload','Annuler le transfert','Cancelar carga','Ezeztatu karga','Cancel·la la càrrega'],
 '刷新结果':['重新整理結果','Refresh results','Actualiser les résultats','Actualizar resultados','Eguneratu emaitzak','Actualitza els resultats'],
 '在方法库选择贝叶斯效应、稳健性、G×E 或因果分析，并按该方法的输入要求接入数据。':['於方法庫選擇貝葉斯效應、穩健性、G×E 或因果分析，並依該方法的輸入要求接入資料。','Select Bayesian effects, robustness, G×E or causal analysis in the method library, then supply its required inputs.','Choisissez effets bayésiens, robustesse, G×E ou analyse causale dans la bibliothèque, puis fournissez les entrées nécessaires.','Elija efectos bayesianos, robustez, G×E o análisis causal en la biblioteca y aporte las entradas requeridas.','Aukeratu efektu bayesiarrak, sendotasuna, G×E edo kausa-analisia metodoen liburutegian, eta eman beharrezko sarrerak.','Tria efectes bayesians, robustesa, G×E o anàlisi causal a la biblioteca i aporta les entrades necessàries.'],
 '每行一个材料。Sample、IID、样本编号等编号列可放在任意位置，编号须唯一且表间一致。有多个候选时，将选定列命名为 sample_id 并移至首列。':["每一橫列代表一份材料。Sample、IID 或 sample_id 編號欄可在任意位置；編號須唯一且表間一致。如有多個候選，將選定的編號欄命名為 sample_id 並移至首欄。", "One sample per row. A unique Sample, IID or sample_id column may appear anywhere. Match IDs across tables. With multiple candidates, put the intended ID first and name it sample_id.", "Un échantillon par ligne. La colonne unique Sample, IID ou sample_id peut être placée où vous le souhaitez. Utilisez les mêmes identifiants dans chaque tableau. En cas de choix multiple, nommez la colonne retenue sample_id et placez-la en premier.", "Una muestra por fila. La columna única Sample, IID o sample_id puede ocupar cualquier posición. Use los mismos identificadores en las tablas. Si hay varias candidatas, llame sample_id a la elegida y colóquela primero.", "Lagin bat errenkada bakoitzean. Sample, IID edo sample_id identifikatzaile-zutabe bakarra edozein lekutan egon daiteke. Erabili ID berak tauletan. Hautagai bat baino gehiago badago, jarri hautatutako zutabea lehenengo eta eman sample_id izena.", "Una mostra per fila. La columna única Sample, IID o sample_id pot ocupar qualsevol posició. Feu servir els mateixos identificadors a les taules. Si hi ha diverses candidates, anomeneu sample_id la triada i poseu-la primer."],
 '材料编号列':["材料編號欄", "Sample ID column", "Colonne des identifiants", "Columna de identificadores", "Laginen ID zutabea", "Columna dels identificadors"],
 '表型每列一个数值性状；基因型每列一个位点或遗传特征，取值含义由你选择。缺失值留空或 NA。':['每欄一個數值性狀或已編碼 SNP / Hap / Pattern；缺失值留空或使用 NA。','One numeric trait per phenotype column; one locus or genetic feature per genotype column. Choose its value meaning; use blank or NA for missing values.','Un caractère numérique ou SNP / Hap / Pattern codé par colonne ; valeurs manquantes vides ou NA.','Un rasgo numérico o SNP / Hap / Pattern codificado por columna; valores faltantes vacíos o NA.','Zenbakizko ezaugarri bat edo kodetutako SNP / Hap / Pattern bat zutabeko; falta diren balioak hutsik edo NA.','Un tret numèric o SNP / Hap / Pattern codificat per columna; valors mancants buits o NA.'],
 'VCF 请选择文件中实际存在的 GT（已判定基因型）或 DS（估计剂量）；表格矩阵不使用此字段。':['VCF 選擇二倍體 GT 或 DS。關聯分析無須下載參考檔案。','For VCF, choose a field present in the file: GT genotype calls or DS expected dosage. Tables do not use this field.','Pour VCF, choisissez GT diploïde ou DS. L’association ne nécessite pas de téléchargement de référence.','Para VCF, elija GT diploide o DS. La asociación no requiere descargar archivos de referencia.','VCFrako, aukeratu GT diploidea edo DS. Asoziazioak ez du erreferentzia-fitxategirik deskargatzea eskatzen.','Per a VCF, tria GT diploide o DS. L’associació no requereix descarregar fitxers de referència.'],
 '格式转换与列映射':['格式轉換及欄位對應','Format conversion and column mapping','Conversion du format et correspondance des colonnes','Conversión de formato y asignación de columnas','Formatu-bihurketa eta zutabeen mapaketa','Conversió de format i assignació de columnes'],
 '作图工作台':['繪圖工作台','Figure workbench','Atelier de figures','Taller de gráficos','Irudien lan-eremua','Taller de figures'],
 '全部方法与参数':['全部方法及參數','All methods and parameters','Tous les outils et paramètres','Todos los métodos y parámetros','Metodo eta parametro guztiak','Tots els mètodes i paràmetres'],
 '协变量与位点坐标（可选）':['共變數及位點座標（可選）','Covariates and marker coordinates (optional)','Covariables et coordonnées des marqueurs (facultatif)','Covariables y coordenadas de marcadores (opcional)','Kobariableak eta markatzaileen koordenatuak (aukerakoa)','Covariables i coordenades de marcadors (opcional)'],
 '较小携带组频率 ≥':['較小攜帶組頻率 ≥','Minor carrier-group frequency ≥','Fréquence du groupe de portage minoritaire ≥','Frecuencia del grupo de portadores minoritario ≥','Eramaile-talde txikienaren maiztasuna ≥','Freqüència del grup de portadors minoritari ≥'],
 '最大位点缺失率':['最大位點缺失率','Maximum marker missingness','Proportion maximale de valeurs manquantes par marqueur','Proporción máxima de datos faltantes por marcador','Markatzaileko falta diren datuen gehieneko proportzioa','Proporció màxima de dades mancants per marcador'],
 '每块位点数':['每塊位點數','Markers per block','Marqueurs par bloc','Marcadores por bloque','Markatzaileak blokeko','Marcadors per bloc'],
 '保留全部 FILTER 状态':['保留全部 FILTER 狀態','Retain all FILTER values','Conserver toutes les valeurs FILTER','Conservar todos los valores FILTER','Mantendu FILTER balio guztiak','Conserva tots els valors FILTER'],
 '仅 PASS':['僅 PASS','PASS only','PASS uniquement','Solo PASS','PASS bakarrik','Només PASS'],
 'PASS 或未筛选（.）':['PASS 或未篩選（.）','PASS or unfiltered (.)','PASS ou non filtré (.)','PASS o sin filtrar (.)','PASS edo iragazi gabe (.)','PASS o sense filtrar (.)'],
 '调整已上传的数值协变量；不会自动生成主成分或亲缘矩阵。':['調整已上傳的數值共變數；不會自動產生主成分或親緣矩陣。','Adjusts the uploaded numeric covariates; PCA and kinship are not generated automatically.','Ajustement sur les covariables numériques importées ; les composantes principales et la parenté ne sont pas calculées automatiquement.','Ajusta por las covariables numéricas cargadas; no genera automáticamente componentes principales ni parentesco.','Kargatutako zenbakizko kobariableak doitzen ditu; osagai nagusiak eta ahaidetasun-matrizea ez dira automatikoki sortzen.','Ajusta per les covariables numèriques carregades; no genera automàticament components principals ni parentiu.'],
 '未上传群体结构协变量：当前为未调整群体结构的逐位点回归。':['尚未上傳群體結構共變數：目前為未調整群體結構的逐位點迴歸。','No population-structure covariates uploaded: this is unadjusted per-marker regression.','Aucune covariable de structure de population importée : régression par marqueur sans ajustement de structure.','No se cargaron covariables de estructura poblacional: regresión por marcador sin ajuste de estructura.','Ez da populazio-egituraren kobariablerik kargatu: markatzaile bakoitzeko erregresioa egitura doitu gabe egiten da.','No s’han carregat covariables d’estructura poblacional: regressió per marcador sense ajust d’estructura.'],
 'Python 本地计算':['Python 本地計算','Local Python computation','Calcul local Python','Cálculo local con Python','Tokiko Python kalkulua','Càlcul local amb Python'],
 '历史记录':['歷史記錄','History','Historique','Historial','Historia','Historial']
};
const text=(zh,en)=>index()===0?zh:supplementalWords[zh]?.[index()-1]||(index()<2?zh:en);
const messageSources=new Map();
for(const [source,values]of Object.entries(supplementalWords))for(const value of [source,...values])messageSources.set(value,()=>text(source,values[1]));
for(const [key,values]of Object.entries(words))for(const value of values)if(!messageSources.has(value))messageSources.set(value,()=>t(key));
const localMessage=value=>messageSources.get(value)?.()??value;
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const roles=['genotype','phenotype','covariates','variant_map'],terminal=new Set(['complete','failed','cancelled','interrupted']);
function runLabel(job){
 const science=job.scientific_status||job.result?.scientific_status;
 return job.status==='complete'&&science ? t('complete')+' · '+t(science) : t(job.status);
}
 const P={files:{},uploading:{},uploadRequests:new Map(),generation:0,checked:null,inspection:null,capabilities:null,capabilityError:'',capabilityFlight:null,inspectBusy:false,error:'',name:'',encoding:'dosage',ploidy:2,dosage_field:'GT',vcf_filter_policy:'retain_all',presets:[],presetsLoaded:false,runs:[],historyOpen:false,historyBusy:false,historyError:'',detailsOpen:new Map(),focusRestore:null,focusedResultJob:null,reference:'IRGSP-1.0',custom_reference:'',trait:'',maf_min:0,missing_max:1,block_size:1024,job:null,pollTimer:null,pollFlight:false,jobEpoch:0,result:null,resultSource:null,runSource:null,pageRows:[],offset:0,limit:50,pageBusy:false,pageEpoch:0,resultTrait:'',reconnect:false,cancelBusy:false};
 Object.assign(P,{uploadRole:'genotype',encodingConfirmed:false,plan:null,planRequested:false,
                  manualSettings:new Set(),encodingIssue:false,recordId:null});
 // 'population' is now the Start work page (gwas_studio.js); this older workflow keeps its own routes.
const active=()=>typeof S!=='undefined'&&['population-start','population-records'].includes(S.view);
 const direct=()=>active(), harness=()=>S.view==='research-harness', records=()=>S.view==='population-records';
 const vcfFile=()=>/\.vcf(?:\.gz)?$/i.test(P.files.genotype?.name||'');
 const pairedFiles=()=>!!(P.files.genotype&&P.files.phenotype);
 const busy=()=>P.inspectBusy||Object.keys(P.uploading).length>0||!!(P.job&&!terminal.has(P.job.status));
const fmt=x=>x===null||x===undefined?'—':typeof x==='number'?(window.OryviaNumbers?.format(x,{digits:4})??String(x)):String(x);
const size=x=>Number(x)<1048576?(Number(x)/1024).toFixed(1)+' KiB':(Number(x)/1048576).toFixed(1)+' MiB';
function captureView(app){
 for(const node of app.querySelectorAll('details[data-pop-details]'))P.detailsOpen.set(node.dataset.popDetails,node.open);
 const focused=document.activeElement;
 if(focused&&app.contains?.(focused)){
   const attributes=['data-pop-choose','data-pop-template','data-pop-remove','data-pop-setting','data-pop-name','data-pop-inspect','data-pop-run','data-pop-cancel','data-pop-history','data-pop-result-trait','data-pop-model-select','data-pop-model-open','data-pop-upload-role','data-pop-upload-selected','data-pop-start-run','data-pop-recommend'];
  const attribute=attributes.find(key=>focused.hasAttribute?.(key));
  if(attribute)P.focusRestore={attribute,value:focused.getAttribute(attribute),start:focused.selectionStart,end:focused.selectionEnd};
 }else if(focused&&focused!==document.body&&focused!==document.documentElement)P.focusRestore=null;
 return {left:Number(window.scrollX)||0,top:Number(window.scrollY)||0};
}
function restoreView(app,position){
 for(const node of app.querySelectorAll('details[data-pop-details]'))if(P.detailsOpen.has(node.dataset.popDetails))node.open=P.detailsOpen.get(node.dataset.popDetails);
 const saved=P.focusRestore;
 if(saved){const target=Array.from(app.querySelectorAll('['+saved.attribute+']')).find(node=>node.getAttribute(saved.attribute)===saved.value);if(target&&!target.disabled){target.focus?.({preventScroll:true});if(Number.isInteger(saved.start)&&typeof target.setSelectionRange==='function')try{target.setSelectionRange(saved.start,saved.end)}catch{}}}
 if(typeof window.scrollTo==='function')window.scrollTo({left:position.left,top:position.top,behavior:'instant'});
}
 function focusResults(){if(!direct()&&window.OryviaAnalysisWorkspace?.state.active&&window.OryviaAnalysisWorkspace.state.stage!=='results')return;if(!active()||!P.job?.id||P.focusedResultJob===P.job.id)return;const heading=document.querySelector('#population-results-title');if(!heading)return;P.focusedResultJob=P.job.id;P.focusRestore=null;heading.focus?.({preventScroll:true});heading.scrollIntoView?.({block:'start',behavior:'instant'})}
function notify(){if(active())render()}
 function invalidate(){P.generation++;P.checked=null;P.error='';P.encodingIssue=false}
 function inputsChanged(role){
  invalidate();
  P.plan=null;P.planRequested=false;P.inspection=null;
  if(role==='genotype'){P.encodingConfirmed=false;P.manualSettings.delete('dosage_field')}
  if(role==='phenotype'){P.trait='';P.manualSettings.delete('trait')}
 }
function referenceChanged(context,changeAssembly=false){
 const changed=JSON.stringify(P.reference_context??null)!==JSON.stringify(context??null);
 P.reference_context=context;
 const summary=document.querySelector('[data-pop-reference-summary]');if(summary)summary.textContent=referenceSummary();
 if(changeAssembly){P.reference='custom';P.custom_reference=context.assembly_label}
 if(changed||changeAssembly){
  invalidate();
  // Keep the annotation-name input focused while invalidating the prior check.
  const app=document.querySelector('#app');
  app?.querySelector('.pop-verified')?.remove();
  const run=app?.querySelector('[data-pop-run]');if(run)run.disabled=true;
  const traits=app?.querySelector('[data-pop-setting="trait"]');if(traits)traits.disabled=true;
 }
 if(changeAssembly)render();
}
function modelAvailable(){const c=P.capabilities;if(!c||c.available===false||c.enabled===false)return false;const models=c.models;if(Array.isArray(models))return models.some(v=>(typeof v==='string'?v:v.id||v.name||v.model)==='GLM'&&(typeof v==='string'||v.available!==false));return c.model==='GLM'||c.available===true}
async function capabilities(){if(P.capabilityFlight)return P.capabilityFlight;P.capabilityError='';P.capabilityFlight=(async()=>{try{P.capabilities=await api('/api/population/capabilities');if(!modelAvailable())P.capabilityError='unavailable'}catch(error){P.capabilities=null;P.capabilityError='unavailable'}finally{P.capabilityFlight=null;notify()}})();return P.capabilityFlight}
async function referencePresets(){if(P.presetsLoaded)return;P.presetsLoaded=true;try{const value=await api('/api/reference-library/presets');P.presets=Array.isArray(value.presets)?value.presets:[];const target=document.querySelector('[data-pop-reference-links]');if(target&&!window.OryviaReferencePicker)target.innerHTML=referenceLinks();const choices=document.querySelector('[data-pop-setting="reference"]');if(choices)choices.innerHTML=referenceOptions()}catch{/* Coordinates remain usable when optional source links are offline. */}}
function referenceOptions(){const values=['IRGSP-1.0',...P.presets.map(v=>v.id).filter(v=>v!=='IRGSP-1.0'&&v!=='custom'&&v!=='no_coordinates'),'custom','none'];return values.map(v=>'<option value="'+e(v)+'" '+(P.reference===v?'selected':'')+'>'+e(v==='custom'||v==='none'?t(v):P.presets.find(p=>p.id===v)?.label||v)+'</option>').join('')}
function referenceLinks(){const preset=P.presets.find(v=>v.id===P.reference);const safe=url=>typeof url==='string'&&/^https:\/\//.test(url)&&!/[<>"']/u.test(url);if(P.reference==='none')return '<p>'+e(text('无坐标也可计算效应；基因定位与曼哈顿图需补充坐标。','Effects can be estimated without coordinates; gene mapping and Manhattan plots require positions.'))+'</p>';if(!preset)return P.reference==='IRGSP-1.0'?'<a href="https://rapdb.dna.naro.go.jp/download/irgsp1.html" target="_blank" rel="noopener noreferrer">RAP-DB · IRGSP-1.0</a>':'';return '<p>'+e(index()<2?preset.description_zh:preset.description_en)+'</p><div>'+[[text('官方来源','Official source'),preset.source_url],...(preset.files||[]).filter(v=>v.type!=='checksum').map(v=>[v.label,v.url])].filter(v=>safe(v[1])).map(([label,url])=>'<a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a>').join('')+'</div>'}
 async function history(){if(P.historyBusy)return;P.historyOpen=true;P.historyBusy=true;P.historyError='';notify();try{const value=await api('/api/population/runs');P.runs=Array.isArray(value.runs)?value.runs:[]}catch(error){P.historyError=error.message}finally{P.historyBusy=false;notify()}}
 function historyMarkup(){
  if(!P.historyOpen)return'';
  const rows=P.runs.map(run=>`<li><div><strong>${e(run.name||window.OryviaRunRecord?.t('unnamed')||'')}</strong><small>${e(runLabel(run))} · ${e(run.created_at||'')}</small></div>
   <button data-pop-open-run="${e(run.id)}" ${busy()&&P.job?.id!==run.id?'disabled':''}>${e(text('打开','Open'))}</button></li>`).join('');
  return `<section class="pop-history"><header><h2>${e(text('群体关联记录','Population analysis history'))}</h2>
   ${records()?'':`<button data-pop-close-history>${e(text('收起','Close'))}</button>`}</header>
   ${P.historyError?`<p role="alert">${e(P.historyError)}</p><button data-pop-history>${e(t('retry'))}</button>`:
    P.historyBusy?`<p role="status">${e(text('正在读取记录','Loading records'))}</p>`:rows?`<ul>${rows}</ul>`:`<p>${e(text('尚无群体关联记录。','No population analysis records yet.'))}</p>`}
   <button data-view="history">${e(text('其他分析记录','Other analysis records'))}</button></section>`;
 }
function genotypeCapabilities(){return P.capabilities?.genotype_encodings||{}}
function dosageLabel(){return t('dosage')+' (0–'+(Number.isInteger(Number(P.ploidy))&&Number(P.ploidy)>0?P.ploidy:'P')+')'}
function encodingLabel(){return P.encoding==='dosage'?dosageLabel():t(P.encoding)}
function encodingHelp(){return (P.encoding==='categorical'?t('categoricalHelp'):P.encoding==='binary'?t('binaryHelp'):t('copyRange').replace('{P}',P.ploidy)+' '+t('ploidyHelp')+' '+t('dosageVcfHelp'))+' '+t('missingHelp')}
function continuationError(model){if(P.encoding==='categorical'&&model!=='ORYVIA')return t('categoryRoute');if(P.encoding==='dosage'&&Number(P.ploidy)!==2)return t('ploidyRoute');return ''}
 function config(simple=direct()){
  const c={name:P.name.trim(),model:'GLM',encoding:simple&&vcfFile()?'dosage':P.encoding,dosage_field:P.dosage_field,
   vcf_filter_policy:P.vcf_filter_policy,maf_min:Number(P.maf_min),missing_max:Number(P.missing_max),block_size:Number(P.block_size),max_preview_rows:100};
  if(c.encoding==='dosage'&&genotypeCapabilities().dosage)c.ploidy=Number(P.ploidy);
  if(P.trait)c.traits=[P.trait];
  if(simple){
   c.name||=(P.files.phenotype?.name||'').replace(/\.(csv|tsv|txt|xlsx)(\.gz)?$/i,'').slice(0,120).trim()||t('gwasRun');
   c.reference_label=vcfFile()||P.files.variant_map?'unspecified':'no_coordinates';
  }else{
   c.reference_label=P.reference==='custom'?P.custom_reference.trim():P.reference==='none'?'no_coordinates':P.reference;
   const referenceContext=window.OryviaReferencePicker?.value({reference:P.reference,customLabel:P.custom_reference});
   if(referenceContext)c.reference_context=referenceContext;
  }
  return c;
 }
 function request(simple=direct()){return{files:roles.filter(role=>P.files[role]).map(role=>({upload_id:P.files[role].upload_id,role})),config:config(simple)}}
 function validate(requireName=false,simple=false){
  const encoding=simple&&vcfFile()?'dosage':P.encoding;
  if(!['dosage','binary','categorical'].includes(encoding))throw Error(t('encoding'));
  if(encoding==='categorical'&&!genotypeCapabilities().categorical)throw Error(t('backendUpgrade'));
  if(encoding==='categorical'&&vcfFile())throw Error(t('categoryMatrix'));
  if(encoding==='dosage'){
   const ploidy=Number(P.ploidy);
   if(!Number.isInteger(ploidy)||ploidy<1||ploidy>127)throw Error(t('ploidyInvalid'));
   if(ploidy!==2&&!genotypeCapabilities().dosage)throw Error(t('backendUpgrade'));
  }
  if(!simple&&window.OryviaReferencePicker?.busy())throw Error(text('请等待参考文件上传完成。','Wait for the reference upload to complete.'));
  if(!pairedFiles())throw Error(t('filesReady'));
  if(requireName&&!P.name.trim())throw Error(t('nameRequired'));
  if(P.name.length>120||/[\x00-\x1f]/.test(P.name))throw Error(text('名称限 120 字符，不含控制字符。','Use an analysis name of at most 120 characters, without control characters.'));
  if(!simple&&P.reference==='custom'&&!P.custom_reference.trim())throw Error(text('请输入自定义坐标版本。','Enter the custom coordinate build.'));
  if(!Number.isFinite(Number(P.maf_min))||P.maf_min<0||P.maf_min>.5)throw Error('MAF: 0–0.5');
  if(!Number.isFinite(Number(P.missing_max))||P.missing_max<0||P.missing_max>1)throw Error(text('最大缺失率：0–1','Maximum missing rate: 0–1'));
  if(P.maf_min===''||P.missing_max===''||P.block_size==='')throw Error(text('筛选与运行参数不能为空。','Filter and execution settings cannot be blank.'));
  if(!Number.isSafeInteger(Number(P.block_size))||P.block_size<1)throw Error(text('分块大小需为可精确表示的正整数。','Block size must be a positive whole number that can be represented exactly.'));
 }
 function rawUpload(file,role){return new Promise((resolve,reject)=>{const xhr=new XMLHttpRequest();P.uploadRequests.set(role,xhr);xhr.open('POST','/api/population/upload?filename='+encodeURIComponent(file.name));xhr.setRequestHeader('Content-Type','application/octet-stream');xhr.setRequestHeader('X-Workstation-Token',S.token||'');xhr.responseType='json';xhr.upload.onprogress=event=>{if(P.uploadRequests.get(role)!==xhr)return;P.uploading[role]={name:file.name,loaded:event.loaded,total:event.lengthComputable?event.total:file.size};const bar=document.querySelector('[data-pop-upload-progress="'+role+'"]');if(bar){bar.value=file.size?event.loaded/file.size:0;const note=document.querySelector('[data-pop-upload-note="'+role+'"]');if(note)note.textContent=Math.min(100,Math.round(event.loaded/file.size*100))+'% · '+size(event.loaded)+' / '+size(file.size)}};xhr.onerror=()=>reject(Error(text('文件上传连接中断，请重新选择文件。','Upload connection interrupted. Select the file again.')));xhr.onabort=()=>reject(Error(text('已取消文件上传。','File upload cancelled.')));xhr.onload=()=>{const value=xhr.response||{};if(xhr.status<200||xhr.status>=300)return reject(Error(value.error||'Upload HTTP '+xhr.status));if(!value.upload_id)return reject(Error('Upload response is missing upload_id'));resolve(value)};xhr.send(file)})}
async function useQcPhenotype(file, trait, stillSelected){
 if(busy()) return false;
 const generation=P.generation;
 P.uploading.phenotype={name:file.name,loaded:0,total:file.size};
 try{
  const uploaded=await rawUpload(file,'phenotype');
  if(generation!==P.generation||!stillSelected())return false;
  invalidate();
  P.inspection=null;P.files.phenotype=uploaded;P.trait=trait;
  resetQcAnalysisResult();
  window.OryviaAnalysisWorkspace?.adopt({kind:'population',model:window.OryviaPopulationMethods?.state?.externalModel||'GLM',stage:'inputs'});
  goto('population');
  return true;
 }finally{
  P.uploadRequests.delete('phenotype');delete P.uploading.phenotype;notify();
 }
}
function resetQcAnalysisResult(){
 clearTimeout(P.pollTimer);
 P.jobEpoch++;P.pageEpoch++;P.job=null;P.result=null;P.resultSource=null;P.runSource=null;
 P.pageRows=[];P.offset=0;P.resultTrait='';P.focusedResultJob=null;P.reconnect=false;
}
 const tableFormats=['.tsv','.csv','.xlsx','.txt','.tsv.gz','.csv.gz'];
 const acceptFor=role=>role==='genotype'?[...tableFormats,'.vcf','.vcf.gz']:tableFormats;
 async function upload(file,role){
  if(!roles.includes(role)||!file||busy())return;
  if(!file.size)P.error=text('所选文件为空，请重新选择。','The selected file is empty. Choose another file.');
  else if(P.capabilities?.max_upload_bytes&&file.size>P.capabilities.max_upload_bytes)P.error=text('文件超过本地服务允许的上传大小。','This file exceeds the upload size allowed by the local service.');
  else if(!acceptFor(role).some(ext=>file.name.toLowerCase().endsWith(ext)))P.error=t('formatHelp');
  else{
   P.error='';P.uploading[role]={name:file.name,loaded:0,total:file.size};
   notify();
   try{
    const uploaded=await rawUpload(file,role);
    inputsChanged(role);
    P.files[role]=uploaded;
    if(direct()&&role==='genotype'&&vcfFile()){P.encoding='dosage';P.dosage_field='GT'}
    if(direct()&&role==='genotype'&&!P.files.phenotype)P.uploadRole='phenotype';
    else if(direct()&&role==='phenotype'&&!P.files.genotype)P.uploadRole='genotype';
   }catch(error){P.error=error.message}
   finally{P.uploadRequests.delete(role);delete P.uploading[role]}
  }
  notify();
 }
async function inspect(){if(busy()||window.OryviaPopulationMethods?.state.transferBusy)return;if(P.encoding==='categorical'){if(window.OryviaPopulationMethods?.continueModel)return window.OryviaPopulationMethods.continueModel('ORYVIA');P.error=t('backendUpgrade');notify();return}try{validate(false,direct());const snapshot=request(),generation=P.generation;P.error='';P.inspectBusy=true;notify();try{const value=await api('/api/population/inspect',snapshot);if(generation!==P.generation)return;P.checked={generation,value};P.inspection=value;if(P.trait&&!traitNames().includes(P.trait))P.trait=''}finally{P.inspectBusy=false;notify()}}catch(error){P.error=error.message;notify()}}
function saveJob(id){try{sessionStorage.setItem('oryvia.population.lastJob',id)}catch{}}
function savedJob(){try{return sessionStorage.getItem('oryvia.population.lastJob')||''}catch{return''}}
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,120}$/.test(id);
 async function run({simple=false}={}){
   if(busy())return;
   try{
    validate(!simple,simple);
    if(simple&&!vcfFile()&&!P.encodingConfirmed)throw Error(t('confirmEncoding'));
    if(P.encoding==='categorical'&&!(simple&&vcfFile()))throw Error(t('categoryRoute'));
   if(!modelAvailable())throw Error(t('unavailable'));
    if(!simple){
    if(window.OryviaPopulationMethods&&(window.OryviaPopulationMethods.state.transferBusy||!window.OryviaPopulationMethods.selected()))throw Error(t('selectedModelRequired'));
    if(!checkedCurrent())throw Error(t('checkRequired'));
   }
    const snapshot=request(simple);
    P.error='';P.encodingIssue=false;P.job={id:null,status:'queued',progress:{message:t('queued')}};
   P.result=null;P.resultSource=null;P.runSource=null;P.pageRows=[];P.offset=0;P.resultTrait='';P.jobEpoch++;
   notify();
   try{
    const value=await api('/api/population/run',snapshot);
    if(!validId(value.id))throw Error('Invalid population job ID');
     P.job={...value,status:value.status||'queued'};P.runSource={id:value.id,request_key:JSON.stringify(snapshot),simple};
    saveJob(value.id);notify();void poll();
   }catch(error){P.job=null;throw error}
  }catch(error){P.error=error.message;notify()}
 }
 async function poll(){
  if(!P.job?.id||terminal.has(P.job.status)||P.pollFlight)return;
  const id=P.job.id,epoch=P.jobEpoch;
  P.pollFlight=true;P.reconnect=false;clearTimeout(P.pollTimer);
  try{
   const value=await api('/api/population/status/'+encodeURIComponent(id));
   if(epoch!==P.jobEpoch||P.job?.id!==id)return;
   if(value.id&&value.id!==id)throw Error('Job response does not match the requested analysis');
   if(value.status!=='queued'&&value.status!=='running'&&!terminal.has(value.status))throw Error('Unrecognized analysis status');
   P.job={...value,id};
   if(value.status==='complete'){
    P.result=value.result||null;
    P.resultSource=P.result&&typeof P.result==='object'&&!Array.isArray(P.result)?
     {job_id:id,job_epoch:epoch,request_key:P.runSource?.id===id?P.runSource.request_key:null}:null;
    await loadPage(0);
   }else if(value.status==='failed'||value.status==='interrupted'){
    P.error=typeof value.error==='string'?value.error:JSON.stringify(value.error||t('failed'));
    P.encodingIssue=value.error_code==='binary_call_contains_two';
   }
   notify();
   if(value.status==='complete')focusResults();
   if(P.encodingIssue&&active()&&!records()){
    const encoding=document.querySelector('[data-pop-setting="encoding"]');
    if(encoding?.offsetParent)encoding.focus();
   }
   if(!terminal.has(value.status))P.pollTimer=setTimeout(poll,1200);
  }catch(error){if(epoch===P.jobEpoch){P.error=t('disconnected')+' '+error.message;P.reconnect=true;notify()}}
  finally{P.pollFlight=false}
 }
 async function restore(id=savedJob()){
  if(!validId(id))return;
  if(P.job?.id===id&&busy()){notify();return}
  if(busy())return;
  clearTimeout(P.pollTimer);P.jobEpoch++;
  if(!direct()){P.files={};P.checked=null;P.inspection=null;P.name='';P.plan=null;P.planRequested=false}
  P.job={id,status:'queued'};P.result=null;P.resultSource=null;P.runSource=null;P.pageRows=[];P.resultTrait='';P.offset=0;P.error='';P.encodingIssue=false;P.reconnect=false;
  notify();await poll();
  if(active()&&!direct()&&P.job?.id===id&&P.job.status==='complete'&&window.OryviaAnalysisWorkspace?.state.active){step('results');focusResults()}
 }
async function cancel(){if(!P.job?.id||terminal.has(P.job.status)||P.cancelBusy)return;P.cancelBusy=true;P.error='';notify();try{await api('/api/population/cancel',{id:P.job.id});clearTimeout(P.pollTimer);if(!P.pollFlight)await poll()}catch(error){P.error=error.message}finally{P.cancelBusy=false;notify()}}
async function loadPage(offset=0){if(!P.job?.id)return;const id=P.job.id,epoch=P.jobEpoch,pageEpoch=++P.pageEpoch;P.pageBusy=true;P.error='';notify();try{const query=new URLSearchParams({offset:String(offset),limit:String(P.limit)});if(P.resultTrait)query.set('trait',P.resultTrait);const value=await api('/api/population/result/'+encodeURIComponent(id)+'?'+query);if(epoch!==P.jobEpoch||pageEpoch!==P.pageEpoch||P.job?.id!==id)return;P.result={...P.result,...value};P.pageRows=(value.rows||value.top_rows||[]).slice(0,P.limit);P.offset=offset}catch(error){if(epoch===P.jobEpoch&&pageEpoch===P.pageEpoch)P.error=error.message}finally{if(pageEpoch===P.pageEpoch){P.pageBusy=false;notify()}}}
 function traitNames(){const value=P.inspection||(direct()?P.plan:null);const list=value?.trait_names||value?.summary?.trait_names||value?.files?.find(x=>x.role==='phenotype')?.trait_names||[];return Array.isArray(list)?list:[]}
function boundedTable(headers,rows){const columns=(headers||[]).slice(0,8);return '<div class="pop-table-scroll"><table><thead><tr>'+columns.map(x=>'<th scope="col">'+e(x)+'</th>').join('')+'</tr></thead><tbody>'+(rows||[]).slice(0,8).map(row=>'<tr>'+columns.map((key,i)=>'<td>'+e(Array.isArray(row)?row[i]:row[key])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function previews(){const value=P.inspection;if(!value)return'';let files=value.files||value.sources||[];if(!Array.isArray(files))files=Object.entries(files).map(([role,v])=>({role,...v}));return '<section class="pop-preview"><h3>'+e(t('preview'))+'</h3><p>'+e(t('previewNote'))+'</p><p>'+e(text('此处检查标题和少量行。运行时核验全部数值、重复材料、匹配及每个位点的可估计性。','This preflight checks headers and a few rows. The run validates all values, duplicate IDs, matching and per-marker estimability.'))+'</p>'+files.map(v=>'<details data-pop-details="preview-'+e(v.role)+'"><summary>'+e(t(v.role))+' · '+e(v.name||P.files[v.role]?.name||'')+'</summary><p>'+e(v.format||'')+(v.column_n?' · '+e(v.column_n)+' '+e(text('列','columns')):'')+(v.sample_n?' · '+e(v.sample_n)+' '+e(text('材料','samples')):'')+(v.variant_n?' · '+e(v.variant_n)+' '+e(t('markers')):'')+(v.sample_id_column?' · '+e(text('材料编号列','Sample ID column'))+' '+e(v.sample_id_column.position)+' ('+e(v.sample_id_column.name)+')':'')+'</p>'+(Array.isArray(v.headers)&&v.headers.length?boundedTable(v.headers,v.preview||v.rows):Array.isArray(v.preview_sample_ids)?'<p>'+e(v.preview_sample_ids.slice(0,8).join(', '))+'</p><p>'+e(text('位点总数在运行时逐块统计。','Markers are counted in blocks during the run.'))+'</p>':'')+'</details>').join('')+(Array.isArray(value.warnings)&&value.warnings.length?'<ul class="pop-warnings">'+value.warnings.map(v=>'<li>'+e(typeof v==='string'?v:v.message||JSON.stringify(v))+'</li>').join(''):'')+'</section>'}
// A page of ranked rows is never used as the complete downstream input.
// The completed job owns this small navigation receipt, including after history restore.
function continuationContext(){
 const source=P.resultSource,r=P.result;
 if(!source||!r||P.job?.status!=='complete'||!validId(P.job.id)||source.job_id!==P.job.id||source.job_epoch!==P.jobEpoch)return null;
 const traits=r.summary?.trait_names||r.trait_names||[];
  let sameInputs=false;try{sameInputs=!!source.request_key&&source.request_key===JSON.stringify(request(P.runSource?.simple===true))}catch{}
 return {population_run_id:source.job_id,population_job_epoch:source.job_epoch,
  population_source_name:String(r.name||source.job_id),population_model:String(r.model||r.summary?.model||'GLM'),
  population_reference_label:String(r.method?.reference_label||''),
  population_result_trait:traits.includes(P.resultTrait)?P.resultTrait:'',population_inputs_match_result:sameInputs};
}
function resultContext(){const report=P.result?.input_report;if(!report)return'';const pairs=[[text('匹配材料','Matched samples'),report.matched_sample_n],[text('基因型未匹配材料','Genotype samples without phenotype'),report.genotype_without_matching_phenotype],[text('表型未匹配材料','Phenotype samples without genotype'),report.phenotype_without_matching_genotype]];return '<details class="pop-result-context" data-pop-details="result-context"><summary>'+e(text('输入匹配与分析规则','Input matching and analysis rules'))+'</summary><dl>'+pairs.filter(([,v])=>v!==undefined).map(([label,v])=>'<div><dt>'+e(label)+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl><ul>'+(report.sources||[]).map(v=>'<li>'+e(t(v.role))+': '+e(v.name)+'</li>').join('')+'</ul><p>'+e(text('每个位点使用该位点和表型均非缺失的材料；P 为双侧 OLS t 检验，q 为每个性状内可估计且通过筛选的位点的 BH 校正。','Each marker uses complete cases for that marker and phenotype. P is from a two-sided OLS t test; q uses BH adjustment within each trait over estimable markers passing the filters.'))+'</p></details>'}

function template(role){if(!roles.includes(role))return;const link=document.createElement('a');link.href='/api/population/template/'+role+'.tsv';link.download='ORYVIA_'+role+'_template.tsv';link.click()}

function uploadRow(role){const file=P.files[role],progress=P.uploading[role],required=['genotype','phenotype'].includes(role);return '<div class="pop-file-row"><div><label for="population-file-'+role+'">'+e(t(role))+'</label><span class="pop-requirement">'+e(t(required?'required':'optional'))+'</span><p>'+e(file?.name||progress?.name||(role==='genotype'?'TSV / CSV / XLSX / VCF / VCF.GZ':'TSV / CSV / XLSX'))+(file?' <span>'+size(file.size)+'</span>':'')+'</p>'+(progress?'<progress data-pop-upload-progress="'+role+'" max="1" value="'+(progress.loaded/(progress.total||1))+'"></progress><small data-pop-upload-note="'+role+'">'+size(progress.loaded)+' / '+size(progress.total)+'</small><button type="button" data-pop-upload-cancel="'+role+'">'+e(text('取消上传','Cancel upload'))+'</button>':'')+'</div><div class="pop-file-actions"><button type="button" class="pop-file-button" data-pop-choose="'+role+'" aria-label="'+e(t(role)+': '+t(file?'replace':'choose'))+'" '+(busy()?'disabled':'')+'>'+e(t(file?'replace':'choose'))+'</button><input id="population-file-'+role+'" data-pop-file="'+role+'" type="file" hidden accept="'+(role==='genotype'?'.tsv,.csv,.xlsx,.vcf,.vcf.gz,.tsv.gz,.csv.gz':'.tsv,.csv,.xlsx,.tsv.gz,.csv.gz')+'" '+(busy()?'disabled':'')+'><button type="button" data-pop-template="'+role+'">'+e(t('template'))+'</button>'+(file?'<button type="button" data-pop-remove="'+role+'" '+(busy()?'disabled':'')+'>'+e(t('remove'))+'</button>':'')+'</div></div>'}
function numberField(key,label,min,max,step){return '<label>'+e(label)+'<input type="number" data-pop-setting="'+key+'" value="'+e(P[key])+'" min="'+min+'" max="'+max+'" step="'+step+'" '+(busy()?'disabled':'')+'></label>'}
function progress(){if(!P.job)return'';const p=P.job.progress||{},total=Number(p.total),completed=Number(p.completed);return '<section class="pop-progress" aria-live="polite"><div><strong>'+e(runLabel(P.job))+'</strong><span>'+e(P.job.status==='complete'?'':p.message||p.stage||'')+'</span></div>'+(!terminal.has(P.job.status)?'<progress max="'+(total>0?total:1)+'" '+(total>0?'value="'+Math.min(total,completed||0)+'"':'')+' aria-label="'+e(t('running'))+'"></progress>':'')+'<div class="pop-progress-actions">'+(total>0?'<span>'+e(completed||0)+' / '+e(total)+'</span>':'')+(!terminal.has(P.job.status)?'<button data-pop-cancel '+(P.cancelBusy?'disabled':'')+'>'+e(t('cancel'))+'</button>':'')+(P.reconnect?'<button data-pop-reconnect>'+e(t('retry'))+'</button>':'')+'</div></section>'}
 function results(){
  if(!P.result)return'';
  const summary=P.result.summary||{},traits=summary.trait_names||[],artifacts=P.result.artifacts||P.result.artefacts||[];
  const headers=['marker_id','trait'];
  if(P.result.has_coordinates??P.pageRows.some(row=>row.chromosome!=null&&row.position!=null))headers.push('chromosome','position');
  headers.push('n','beta','se','p_value','q_value','status');
  const rows=P.pageRows,total=Number(P.result.total??P.result.total_rows??summary.rows_n)||0;
  const tested=P.result.tested_n??summary.tested_n,science=P.result.scientific_status;
  const downloads=artifacts.map(artifact=>{
   const file=typeof artifact==='string'?artifact:artifact.relative_path||artifact.filename||'';
   if(!file||/[\\/]/.test(file))return '';
   const label=direct()?(file==='association.tsv'?t('downloads')+' (TSV)':file):artifact.name||file;
   return `<a download href="/api/population/download/${encodeURIComponent(P.job.id)}/${encodeURIComponent(file)}">${e(label)}</a>`;
  }).join('');
  const related=continuationContext()?`<div class="pop-followup"><div><h3>${e(t('methods'))}</h3>
   <p>${e(text('在方法库选择贝叶斯效应、稳健性、G×E 或因果分析，并按该方法的输入要求接入数据。','Select Bayesian effects, robustness, G×E or causal analysis in the method library, then supply its required inputs.'))}</p></div>
   <button type="button" data-pop-followup-methods>${e(t('methods'))}</button></div>`:'';
  return `<section class="pop-results" id="population-results"><header><h2 id="population-results-title" tabindex="-1">${e(t('results'))}</h2>
   <span>${e(P.result.name||P.result.config?.name||P.name)}</span></header>${resultContext()}
   ${science?`<p class="pop-estimability" role="status">${e(t(science))}</p>`:''}
   <dl class="pop-counts">${[['markers',summary.marker_n],['tested',tested],
    ['excluded',P.result.tested_n!=null?total-tested:summary.excluded_n]].map(([key,value])=>`<div><dt>${e(t(key))}</dt><dd>${e(value??'—')}</dd></div>`).join('')}</dl>
   <div class="pop-downloads">${downloads}</div>
   <div class="pop-result-toolbar">${traits.length>1?`<label>${e(t('traits'))}<select data-pop-result-trait ${P.pageBusy?'disabled':''}>
   <option value="">${e(t('allTraits'))}</option>${traits.map(value=>`<option value="${e(value)}" ${value===P.resultTrait?'selected':''}>${e(value)}</option>`).join('')}</select></label>`:''}
   <button data-pop-refresh-results ${P.pageBusy?'disabled':''}>${e(text('刷新结果','Refresh results'))}</button>
   ${rows.length?`<span>${P.offset+1}–${P.offset+rows.length} / ${total}</span>`:''}</div>
   <div class="pop-table-scroll" role="region" aria-labelledby="population-results-title" tabindex="0"><table><thead><tr>${headers.map(key=>`<th scope="col">${e(key)}</th>`).join('')}</tr></thead>
   <tbody>${rows.map(row=>'<tr>'+headers.map(key=>`<td>${e(['n','position'].includes(key)?row[key]??'—':key==='status'&&row[key]?t(row[key]):fmt(row[key]))}</td>`).join('')+'</tr>').join('')}</tbody></table></div>
   <div class="pop-pages"><button data-pop-page="-1" ${P.pageBusy||P.offset===0?'disabled':''}>${e(t('previous'))}</button>
   <button data-pop-page="1" ${P.pageBusy||rows.length<P.limit||P.offset+rows.length>=total?'disabled':''}>${e(t('next'))}</button></div>${related}</section>`;
 }
function step(key){
 if(window.OryviaAnalysisWorkspace?.state.active)return window.OryviaAnalysisWorkspace.choose({input:'inputs',model:'model',results:'results',methods:'followup'}[key]);
 const id={input:'population-inputs',model:'population-models',results:P.result?'population-results':'population-run-state',methods:'population-methods'}[key];
 if(!id||(key==='results'&&!P.job&&!P.result))return false;
 const target=document.querySelector('#app')?.querySelector('#'+id);if(!target)return false;
 target.focus?.({preventScroll:true});target.scrollIntoView?.({behavior:'instant',block:'start'});
 if(key==='methods')target.querySelector?.('[data-pop-method-search]')?.focus?.({preventScroll:true});
 return true;
}
function referenceSummary(){const context=P.reference_context||{},annotation=context.annotation||{};return [P.reference==='custom'?P.custom_reference:P.reference==='none'?t('none'):P.reference,annotation.name||annotation.label||annotation.id,annotation.release].filter(Boolean).join(' · ')}
function inputSummary(){return '<div class="pop-analysis-summary"><h3>'+e(t('currentInputs'))+'</h3><dl>'+['genotype','phenotype'].map(role=>'<div><dt>'+e(t(role))+'</dt><dd>'+e(P.files[role]?.name||t('noFile'))+'</dd></div>').join('')+'<div><dt>'+e(t('encoding'))+'</dt><dd>'+e(encodingLabel())+'</dd></div></dl><p class="pop-scale-note">'+e(t('limits'))+'</p></div>'}
// The rules list of the input contract, for the direct layout (which shows its own tool links).
function contractRules(){const html=inputContract();return html.slice(html.indexOf('<ul>'),html.indexOf('</ul>')+5)}
function inputContract(){return '<details class="pop-contract" data-pop-details="contract"><summary>'+e(t('contract'))+'</summary><ul><li>'+e(text('每行一个材料。Sample、IID、样本编号等编号列可放在任意位置，编号须唯一且表间一致。有多个候选时，将选定列命名为 sample_id 并移至首列。','One sample per row. A unique Sample, IID or sample_id column may appear anywhere. Match IDs across tables. With multiple candidates, put the intended ID first and name it sample_id.'))+'</li><li>'+e(text('表型每列一个数值性状；基因型每列一个位点或遗传特征，取值含义由你选择。缺失值留空或 NA。','One numeric trait per phenotype column; one locus or genetic feature per genotype column. Choose its value meaning; use blank or NA for missing values.'))+'</li><li>'+e(text('VCF 请选择文件中实际存在的 GT（已判定基因型）或 DS（估计剂量）；表格矩阵不使用此字段。','For VCF, choose a field present in the file: GT genotype calls or DS expected dosage. Tables do not use this field.'))+'</li><li>'+e(text('类别编号不能当作拷贝数。单个位点的 Hap 类别可在“效应估计”中使用类别输入；多倍体需要相应的倍性和剂量模型，不能裁切成 0–2。','Category labels are not copy counts. Use categorical Hap input in Effect estimation. Polyploid data need a matching ploidy/dosage model; do not clip them to 0–2.'))+'</li></ul><div class="pop-tool-links"><button data-view="intake">'+e(OryviaRoutes.name('intake'))+'</button><button data-view="figures">'+e(OryviaRoutes.name('figures'))+'</button><button data-view="method-library">'+e(text('全部方法与参数','All methods and parameters'))+'</button></div></details>'}
 function errorMarkup(){return P.error?`<div class="pop-error" role="alert">${e(localMessage(P.error))}${P.encodingIssue&&!records()?`<p>${e(t('binaryConflict'))}</p>`:''}</div>`:''}
function inputPanel(disabled,inlineError=false){return `<section class="pop-inputs" id="population-inputs" tabindex="-1"><header class="pop-section-heading"><span>01</span><h2>${e(t('input'))}</h2></header>
 <label class="pop-name"><span>${e(t('name'))}<small class="pop-requirement">${e(t('required'))}</small></span><input data-pop-name maxlength="120" value="${e(P.name)}" placeholder="${e(t('nameHint'))}" ${disabled?'disabled':''}></label>
 <div class="pop-required-files">${uploadRow('genotype')}${uploadRow('phenotype')}</div>${inlineError?errorMarkup():''}
 <details class="pop-optional" data-pop-details="optional"><summary>${e(text('协变量与位点坐标（可选）','Covariates and marker coordinates (optional)'))}</summary>${uploadRow('covariates')}${uploadRow('variant_map')}</details>
 <div class="pop-input-settings"><label>${e(t('encoding'))}<select data-pop-setting="encoding" ${disabled?'disabled':''}><option value="dosage" ${P.encoding==='dosage'?'selected':''}>${e(dosageLabel())}</option><option value="binary" ${P.encoding==='binary'?'selected':''}>${e(t('binary'))}</option>${genotypeCapabilities().categorical?'<option value="categorical" '+(P.encoding==='categorical'?'selected':'')+'>'+e(t('categorical'))+'</option>':''}</select></label>${P.encoding==='dosage'&&genotypeCapabilities().dosage?numberField('ploidy',t('ploidy'),1,127,1):''}${P.encoding==='dosage'?`<label>${e(t('vcfField'))}<select data-pop-setting="dosage_field" ${disabled?'disabled':''}><option value="GT" ${P.dosage_field==='GT'?'selected':''}>${e(t('gtCall'))}</option><option value="DS" ${P.dosage_field==='DS'?'selected':''}>${e(t('dsDose'))}</option></select></label>`:''}</div>
 <p class="pop-scale-note pop-encoding-help" data-pop-encoding-help>${e(encodingHelp())}</p>
 <div class="pop-coordinate-setting"><label>${e(t('reference'))}<select data-pop-setting="reference" ${disabled?'disabled':''}>${referenceOptions()}</select></label>${P.reference==='custom'?'<label>'+e(t('custom'))+'<input data-pop-setting="custom_reference" maxlength="120" value="'+e(P.custom_reference)+'" '+(disabled?'disabled':'')+'></label>':''}</div>
 <details class="pop-reference-detail" data-pop-details="reference"><summary><span>${e(t('annotations'))}</span><small data-pop-reference-summary>${e(referenceSummary()||t('annotationsHint'))}</small></summary><div class="pop-reference-links" data-pop-reference-links>${referenceLinks()}</div></details>
 ${inputContract()}<p class="pop-input-status" id="population-qc-choice">${e(t('optionalPhenotypeQc'))}</p><div class="pop-check-row"><button class="pop-secondary" data-pop-inspect="input" aria-describedby="population-input-readiness population-qc-choice" ${disabled||!P.files.genotype||!P.files.phenotype?'disabled':''}>${e(t(P.inspectBusy?'checking':P.encoding==='categorical'?'categoryAction':'inspect'))}</button>${P.checked?'<span class="pop-verified">'+e(t('verified'))+'</span>':''}</div><p class="pop-input-status" id="population-input-readiness" role="status">${e(['genotype','phenotype'].some(role=>!P.files[role])?t('missingInputs')+': '+['genotype','phenotype'].filter(role=>!P.files[role]).map(t).join(' · '):t(P.inspectBusy?'checking':checkedCurrent()?'verified':'checkRequired'))}</p>${previews()}</section>`}
function checkedCurrent(){return !!P.checked&&P.checked.generation===P.generation}
function inputReadiness(disabled){const missing=['genotype','phenotype'].filter(role=>!P.files[role]),checked=checkedCurrent();return '<div class="pop-input-readiness" data-pop-readiness role="status"><p>'+e(missing.length?t('missingInputs')+' · '+missing.map(t).join(' · '):t(P.inspectBusy?'checking':checked?'verified':P.inspection?'checkChanged':'checkRequired'))+'</p>'+(missing.length?'<button type="button" class="pop-secondary" data-pop-step="input" '+(disabled?'disabled':'')+'>'+e(t('completeInputs'))+'</button>':!checked?'<button type="button" class="pop-secondary" data-pop-inspect="model" '+(disabled?'disabled':'')+'>'+e(t(P.inspectBusy?'checking':P.encoding==='categorical'?'categoryAction':'inspectCurrent'))+'</button>':'')+'</div>'}
function modelPanel(disabled,names){const standard=P.encoding!=='categorical'&&(!window.OryviaPopulationMethods||window.OryviaPopulationMethods.selected());return `<section class="pop-model" id="population-models" tabindex="-1"><header class="pop-section-heading"><span>02</span><h2>${e(t('modelRun'))}</h2></header>
 <div data-pop-primary-methods>${window.OryviaPopulationMethods?.primaryMarkup()||''}</div><div class="pop-local-model" ${standard?'':'hidden'}><div class="pop-execution-mode"><span>${e(t('execution'))}</span><strong>${e(t('blockExecution'))}</strong></div>
 <details class="pop-quality" data-pop-details="quality"><summary>${e(t('blockSettings'))}</summary><label>${e(t('traits'))}<select data-pop-setting="trait" ${disabled||!P.checked?'disabled':''}><option value="">${e(t('allTraits'))}</option>${names.map(v=>'<option value="'+e(v)+'" '+(v===P.trait?'selected':'')+'>'+e(v)+'</option>').join('')}</select></label><div class="pop-input-settings">${numberField('maf_min',P.encoding==='binary'?text('较小携带组频率 ≥','Minor carrier-group frequency ≥'):'MAF ≥',0,.5,'any')}${numberField('missing_max',text('最大位点缺失率','Maximum marker missingness'),0,1,'any')}${numberField('block_size',text('每块位点数','Markers per block'),1,Number.MAX_SAFE_INTEGER,1)}<label>VCF FILTER<select data-pop-setting="vcf_filter_policy" ${disabled?'disabled':''}>${[['retain_all',text('保留全部 FILTER 状态','Retain all FILTER values')],['pass_only',text('仅 PASS','PASS only')],['pass_or_unfiltered',text('PASS 或未筛选（.）','PASS or unfiltered (.)')]].map(([v,label])=>'<option value="'+v+'" '+(P.vcf_filter_policy===v?'selected':'')+'>'+e(label)+'</option>').join('')}</select></label></div><p class="pop-model-equation">y = Cα + gβ + ε</p></details>
 <p class="pop-structure-note">${e(P.files.covariates?text('调整已上传的数值协变量；不会自动生成主成分或亲缘矩阵。','Adjusts the uploaded numeric covariates; PCA and kinship are not generated automatically.'):text('未上传群体结构协变量：当前为未调整群体结构的逐位点回归。','No population-structure covariates uploaded: this is unadjusted per-marker regression.'))}</p>
 ${inputReadiness(disabled)}<div class="pop-run-row"><button class="pop-primary" data-pop-run ${disabled||!checkedCurrent()||!modelAvailable()||(window.OryviaPopulationMethods&&(window.OryviaPopulationMethods.state.transferBusy||!standard))?'disabled':''}>${e(t('run'))}</button><span>${e((P.capabilityError?t(P.capabilityError):'')||(!P.capabilities?t('waiting'):text('Python 本地计算','Local Python computation')))}</span>${P.capabilityError?'<button data-pop-capabilities>'+e(t('retry'))+'</button>':''}</div><button type="button" class="pop-advanced-parameters" data-pop-model-open="GLM" ${disabled||window.OryviaPopulationMethods?.state.transferBusy?'disabled':''}>${e(t('advancedParameters'))} →</button></div>
 ${inputSummary()}<div data-pop-supporting-tools>${window.OryviaPopulationMethods?.auxiliaryMarkup?.()||''}</div></section>`}
 async function recommend(){
  if(!pairedFiles()||busy())return;
  P.inspectBusy=true;P.planRequested=true;P.error='';
  const generation=P.generation,files=request(true).files;
  notify();
  try{
   const plan=await api('/api/population/recommend',{files});
   if(generation!==P.generation)return;
   const settings=plan.settings;
   for(const key of ['block_size','maf_min','missing_max','dosage_field']){
    if(settings[key]!=null&&!P.manualSettings.has(key))P[key]=settings[key];
   }
   if(settings.traits?.length===1&&!P.manualSettings.has('trait'))P.trait=settings.traits[0];
   P.plan=plan;
  }catch(error){P.error=error.message}
  finally{P.inspectBusy=false;notify()}
 }
 function directFiles(disabled){
  const current=P.uploadRole,buttonLabel=P.files[current]?t('replace'):t('choose');
  const shown=roles.filter(role=>P.files[role]||P.uploading[role]);
  return `<div class="pop-upload-area" data-pop-drop>
   <label for="population-upload-role">${e(t('uploadRole'))}</label>
   <div class="pop-upload-control"><select id="population-upload-role" data-pop-upload-role ${disabled?'disabled':''}>
   ${roles.map(role=>`<option value="${role}" ${role===current?'selected':''}>${e(t(role))}${roles.indexOf(role)>1?' · '+e(t('optional')):''}</option>`).join('')}
   </select><button type="button" class="pop-secondary" data-pop-upload-selected ${disabled?'disabled':''}>${e(buttonLabel)}</button>
   <input type="file" id="population-upload-selected" data-pop-file="${current}" accept="${acceptFor(current).join(',')}" hidden>
   </div><p>${e(t('dropFile'))}</p></div>
   ${shown.length?`<ul class="pop-uploaded" aria-label="${e(t('dataAttached'))}">${shown.map(role=>{
    const file=P.files[role],transfer=P.uploading[role];
    return `<li><div><strong>${e(t(role))}</strong><p>${e(transfer?.name||file?.name)}</p></div>
    ${transfer?`<div><progress data-pop-upload-progress="${role}" max="1" value="${transfer.loaded/(transfer.total||1)}" aria-label="${e(transfer.name)}"></progress>
    <small data-pop-upload-note="${role}">${size(transfer.loaded)} / ${size(transfer.total)}</small></div>
    <button type="button" data-pop-upload-cancel="${role}">${e(text('取消上传','Cancel upload'))}</button>`:
    `<small>${size(file.size)}</small><button type="button" data-pop-remove="${role}" aria-label="${e(t('remove')+': '+t(role))}" ${disabled?'disabled':''}>${e(t('remove'))}</button>`}</li>`;
   }).join('')}</ul>`:''}`;
 }
 function directSettings(disabled){
  const isVcf=vcfFile(),coding=isVcf?'dosage':P.encodingConfirmed?P.encoding:'';
  const inputState=disabled?'disabled':'',traits=traitNames();
  const encodings=[['dosage',dosageLabel()],['binary',t('binary')]];
  if(genotypeCapabilities().categorical)encodings.push(['categorical',t('categorical')]);
  return `${P.files.genotype?`<div class="pop-input-settings">
   ${isVcf?`<label>VCF · FORMAT<select data-pop-setting="dosage_field" ${inputState}>${[['GT',t('gtCall')],['DS',t('dsDose')]].map(([v,label])=>`<option value="${v}" ${P.dosage_field===v?'selected':''}>${e(label)}</option>`).join('')}</select></label>`:
   `<label>${e(t('encoding'))}<select data-pop-setting="encoding" ${inputState}><option value="" ${coding?'':'selected'} disabled>${e(t('confirmEncoding'))}</option>
   ${encodings.map(([v,label])=>`<option value="${v}" ${coding===v?'selected':''}>${e(label)}</option>`).join('')}</select></label>`}
   ${coding==='dosage'&&genotypeCapabilities().dosage?numberField('ploidy',t('ploidy'),1,127,1):''}
   </div>${coding?`<p class="pop-scale-note" data-pop-encoding-help>${e(isVcf?t('dosageVcfHelp'):encodingHelp())}</p>`:''}`:''}
   ${pairedFiles()?`<details class="pop-optional" data-pop-details="direct-parameters" ${harness()?'open':''}><summary>${e(t('blockSettings'))}</summary>
   <p class="pop-input-status">${e(P.files.covariates?text('调整已上传的数值协变量；不会自动生成主成分或亲缘矩阵。','Adjusts the uploaded numeric covariates; PCA and kinship are not generated automatically.'):text('未上传群体结构协变量：当前为未调整群体结构的逐位点回归。','No population-structure covariates uploaded: this is unadjusted per-marker regression.'))}</p>
   <div class="pop-input-settings">
    <label>${e(t('name'))} <small>${e(t('optional'))}</small><input data-pop-name value="${e(P.name)}" maxlength="120" placeholder="${e(config(true).name)}" ${inputState}></label>
    <label>${e(t('traits'))}<select data-pop-setting="trait" ${inputState}><option value="">${e(t('allTraits'))}</option>
    ${traits.map(value=>`<option value="${e(value)}" ${value===P.trait?'selected':''}>${e(value)}</option>`).join('')}</select></label>
    ${numberField('maf_min',coding==='binary'?text('较小携带组频率 ≥','Minor carrier-group frequency ≥'):'MAF ≥',0,.5,'any')}
    ${numberField('missing_max',text('最大位点缺失率','Maximum marker missingness'),0,1,'any')}
    ${numberField('block_size',text('每块位点数','Markers per block'),1,Number.MAX_SAFE_INTEGER,1)}
    ${isVcf?`<label>VCF FILTER<select data-pop-setting="vcf_filter_policy" ${inputState}>${[['retain_all',text('保留全部 FILTER 状态','Retain all FILTER values')],['pass_only',text('仅 PASS','PASS only')],['pass_or_unfiltered',text('PASS 或未筛选（.）','PASS or unfiltered (.)')]].map(([v,label])=>`<option value="${v}" ${P.vcf_filter_policy===v?'selected':''}>${e(label)}</option>`).join('')}</select></label>`:''}
   </div>
   <button type="button" data-pop-recommend ${inputState}>${e(t('prepareSettings'))}</button>
   <p class="pop-input-status" role="status">${e(P.inspectBusy?t('checking'):P.plan?t('planReady'):t('chooseTrait'))}</p>
   </details>`:''}`;
 }
 function renderDirect(app){
  const reading=records(),disabled=busy(),state=captureView(app);
  const title=t(reading?'savedResults':harness()?'harnessTitle':'gwasRun');
  const showRun=reading?P.recordId===P.job?.id:!!P.job&&(!P.job.id||P.runSource?.simple&&P.runSource.request_key===JSON.stringify(request(true)));
  const resultPanel=showRun?`<div id="population-run-state">${progress()}${reading?errorMarkup():''}</div>${results()}`:'';
  const header=`<header class="pop-heading"><div><h1>${e(title)}</h1>
    ${reading?'':`<p>${e(t(harness()?'harnessIntro':'gwasIntro'))}</p>`}</div>
    <div class="pop-header-actions">
    ${reading?`<button data-view="population-start">${e(t('gwasRun'))}</button>`:`<button data-pop-records>${e(t('savedResults'))}</button>`}
    ${harness()?`<button data-view="research-chat">${e(OryviaRoutes.name('research-chat'))}</button>`:''}</div></header>`;
  const available=modelAvailable()&&!disabled&&pairedFiles()&&(vcfFile()||P.encodingConfirmed);
  const missing=['genotype','phenotype'].filter(role=>!P.files[role]);
  const category=P.encodingConfirmed&&P.encoding==='categorical'&&!vcfFile();
  const status=missing.length?t('missingInputs')+': '+missing.map(t).join(' · '):!vcfFile()&&!P.encodingConfirmed?t('confirmEncoding'):t('runContinues');
  const input=`<section class="pop-inputs" id="population-inputs" tabindex="-1">
   <h2>${e(t('input'))}</h2>${directFiles(disabled)}${errorMarkup()}${directSettings(disabled)}${pairedFiles()&&!category?`<div class="pop-check-row"><button type="button" class="pop-secondary" data-pop-inspect="input" ${disabled?'disabled':''}>${e(t('inspect'))}</button></div>${previews()}`:''}
   <div class="pop-run-row">
    <button type="button" class="pop-primary" data-pop-start-run ${available?'':'disabled'}>${e(t(category?'categoryAction':'gwasRun'))}</button>
    <span role="status">${e(category?t('categoryRoute'):status)}</span>
    ${P.capabilityError?`<button data-pop-capabilities>${e(t('retry'))}</button>`:''}
   </div>
   <details class="pop-contract" data-pop-details="direct-formats"><summary>${e(t('contract'))}</summary><p>${e(t('formatHelp'))}</p>${contractRules()}
   <div class="pop-tool-links"><button data-pop-template="genotype">${e(t('genotype'))} · ${e(t('template'))}</button>
   <button data-pop-template="phenotype">${e(t('phenotype'))} · ${e(t('template'))}</button>
   <button data-view="intake">${e(OryviaRoutes.name('intake'))}</button>
   <button data-view="population">${e(t('advancedModels'))}</button></div></details></section>`;
  app.innerHTML=`<div class="population-workflow pop-direct" data-no-i18n>${header}
   ${reading?(P.recordId?`<div class="pop-record-back"><button data-pop-records>${e(t('savedResults'))}</button></div>${resultPanel}`:historyMarkup()):input+resultPanel}</div>`;
  bind(app);restoreView(app,state);
  if(reading&&!P.recordId&&!P.historyOpen){void history();return}
  if(reading)return;
  if(!P.capabilities&&!P.capabilityError&&!P.capabilityFlight)void capabilities();
  if(harness()&&pairedFiles()&&!P.planRequested&&!disabled)void recommend();
 }
 function render(){
  if(!active())return;const app=document.querySelector('#app');if(!app)return;
  if(direct()){renderDirect(app);return}
 const viewState=captureView(app),disabled=busy(),names=traitNames(),stage=P.result?'results':P.job?'model':P.checked?'model':'input';
 const inlineError=window.OryviaAnalysisWorkspace?.state?.active&&window.OryviaAnalysisWorkspace.state.stage==='inputs';
 const steps=[['input','input'],['model','modelRun'],['results','results'],['methods','followup']];
 app.innerHTML='<div class="population-workflow" data-no-i18n><header class="pop-heading"><div><h1>'+e(t('title'))+'</h1><p>'+e(t('intro'))+'</p></div><button type="button" data-pop-history>'+e(text('历史记录','History'))+'</button></header>'+historyMarkup()+'<nav class="pop-step-nav" aria-label="'+e(t('title'))+'"><ol class="pop-steps">'+steps.map(([key,label],i)=>'<li class="'+(stage===key?'is-current':'')+'"><button type="button" data-pop-step="'+key+'" '+(key==='results'&&!P.job&&!P.result?'disabled':'')+(stage===key?' aria-current="step"':'')+'><span>'+(i+1)+'</span>'+e(t(label))+'</button></li>').join('')+'</ol></nav><div class="pop-workspace">'+inputPanel(disabled,inlineError)+modelPanel(disabled,names)+'</div><div id="population-run-state" tabindex="-1">'+progress()+(inlineError?'':errorMarkup())+'</div>'+results()+'<section class="pop-methods-section" id="population-methods" tabindex="-1" data-pop-methods>'+(window.OryviaPopulationMethods?.markup()||'')+'</section>'+(!P.job&&validId(savedJob())?'<button class="pop-restore" data-pop-restore>'+e(t('restore'))+'</button>':'')+'</div>';
 bind();window.OryviaReferencePicker?.mount(app.querySelector('[data-pop-reference-links]'),{reference:P.reference,customLabel:P.custom_reference,disabled:busy(),onChange:referenceChanged});restoreView(app,viewState);
 if(!P.capabilities&&!P.capabilityError&&!P.capabilityFlight)capabilities();referencePresets();
}
 function bindSetting(el,app){
  const key=el.dataset.popSetting,inline=key==='custom_reference'||el.type==='number'||el.tagName==='INPUT';
  const save=()=>{if(busy())return;const value=el.value;if(inline&&String(P[key])===value)return;P[key]=value;P.manualSettings.add(key);invalidate();
   if(key==='encoding'){P.encodingConfirmed=true;if(value==='categorical'&&window.OryviaPopulationMethods?.state)window.OryviaPopulationMethods.state.externalModel='ORYVIA'}
   if(key==='ploidy'){const help=app.querySelector('[data-pop-encoding-help]');if(help)help.textContent=vcfFile()&&direct()?t('dosageVcfHelp'):encodingHelp();const label=app.querySelector('[data-pop-setting="encoding"] option[value="dosage"]');if(label)label.textContent=dosageLabel()}if(!inline){notify();return}
  app.querySelector('.pop-verified')?.remove?.();const run=app.querySelector('[data-pop-run]');if(run)run.disabled=true;const traits=app.querySelector('[data-pop-setting="trait"]');if(traits)traits.disabled=true;
  const readiness=app.querySelector('[data-pop-readiness]');if(readiness){readiness.innerHTML=inputReadiness(false).replace(/^<div[^>]*>|<\/div>$/g,'');readiness.querySelector('[data-pop-inspect]')?.addEventListener?.('click',inspect)}
  if(key==='custom_reference'){const summary=app.querySelector('[data-pop-reference-summary]');if(summary)summary.textContent=referenceSummary();const referenceHost=app.querySelector('[data-pop-reference-links]');window.OryviaReferencePicker?.mount(referenceHost,{reference:P.reference,customLabel:P.custom_reference,disabled:busy(),onChange:referenceChanged})}
 };
 el.onchange=save;if(inline)el.oninput=save;
}
 function openDirect(saved=false){
  if(saved){
   P.recordId=null;
   if(!records())goto('population-records');
   void history();
  }else goto('population-start');
 }
 function openResult(id,epoch){
  const source=continuationContext();
  if(!source||source.population_run_id!==id||source.population_job_epoch!==epoch)return false;
  P.recordId=id;
  P.focusedResultJob=null;
  goto('population-records');
  focusResults();
  return true;
 }
 function startRun(){
  if(P.encoding==='categorical'&&!vcfFile()){
   P.name=config(true).name;
   goto('population');
   void inspect();
  }else void run({simple:true});
 }
 function bind(app=document.querySelector('#app')){
  app.querySelectorAll('[data-pop-step]').forEach(el=>el.onclick=()=>step(el.dataset.popStep));
  if(!direct()){
   for(const selector of ['[data-pop-primary-methods]','.pop-local-model','[data-pop-supporting-tools]'])window.OryviaPopulationMethods?.bindPrimary(app.querySelector(selector));
   window.OryviaPopulationMethods?.bind(app.querySelector('[data-pop-methods]'));
  }
  app.querySelectorAll('[data-pop-choose]').forEach(el=>el.onclick=()=>{if(!busy())app.querySelector('#population-file-'+el.dataset.popChoose)?.click()});
  app.querySelectorAll('[data-pop-file]').forEach(el=>el.onchange=()=>upload(el.files[0],el.dataset.popFile));
  app.querySelectorAll('[data-pop-template]').forEach(el=>el.onclick=()=>template(el.dataset.popTemplate));
  app.querySelectorAll('[data-pop-remove]').forEach(el=>el.onclick=()=>{
   if(busy())return;
   const role=el.dataset.popRemove;delete P.files[role];inputsChanged(role);
   if(direct())P.uploadRole=role;
   notify();
  });
  const name=app.querySelector('[data-pop-name]');
  if(name)name.oninput=()=>{P.name=name.value;P.error='';window.OryviaAnalysisWorkspace?.decorate?.()};
  const role=app.querySelector('[data-pop-upload-role]'),file=app.querySelector('#population-upload-selected');
  if(role)role.onchange=()=>{P.uploadRole=role.value;notify()};
  const drop=app.querySelector('[data-pop-drop]');
  if(drop){
   drop.ondragover=event=>event.preventDefault();
   drop.ondrop=event=>{
    event.preventDefault();
    if(event.dataTransfer.files.length===1)void upload(event.dataTransfer.files[0],P.uploadRole);
   };
  }
  app.querySelectorAll('[data-pop-setting]').forEach(el=>bindSetting(el,app));
  app.querySelectorAll('[data-pop-upload-cancel]').forEach(el=>el.onclick=()=>P.uploadRequests.get(el.dataset.popUploadCancel)?.abort());
  const actions={inspect,run:()=>run(),cancel,reconnect:poll,capabilities,restore:()=>restore(),history,
   'refresh-results':()=>loadPage(P.offset),'upload-selected':()=>file.click(),
   'start-run':startRun,recommend,records:()=>openDirect(true),
   'followup-methods':()=>window.OryviaAnalysisWorkspace?.openPopulationMethods()};
  for(const [key,action] of Object.entries(actions))app.querySelectorAll('[data-pop-'+key+']').forEach(el=>el.onclick=action);
  app.querySelectorAll('[data-pop-page]').forEach(el=>el.onclick=()=>loadPage(P.offset+Number(el.dataset.popPage)*P.limit));
  app.querySelectorAll('[data-pop-open-run]').forEach(el=>el.onclick=()=>{
   const id=el.dataset.popOpenRun;
   P.historyOpen=false;
   if(records())P.recordId=id;
   void restore(id);
  });
  const closeHistory=app.querySelector('[data-pop-close-history]');
  if(closeHistory)closeHistory.onclick=()=>{P.historyOpen=false;notify()};
  const trait=app.querySelector('[data-pop-result-trait]');
  if(trait)trait.onchange=()=>{P.resultTrait=trait.value;loadPage(0)};
 }
 window.OryviaPopulation={render,state:P,t,upload,useQcPhenotype,inspect,run,cancel,restore,capabilities,loadPage,history,request,validate,boundedTable,template,busy,step,continuationContext,continuationError,openDirect,openResult};
window.addEventListener('oryvia-language-changed',notify);
})();
