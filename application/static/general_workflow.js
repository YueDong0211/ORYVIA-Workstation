/* General-trait entry. Optional annotations and domains never become prerequisites. */
(()=>{'use strict';
const langs=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
 resume:['重新连接任务','重新連接任務','Reconnect to run','Reconnecter à l’analyse','Reconectar al análisis','Berriz konektau analisira','Reconnecta amb l’anàlisi'],
 jobMissing:['本地服务中没有找到这次运行，请到分析记录核对。','本機服務中找不到此執行，請至分析紀錄核對。','This run was not found on the local service. Check saved analyses.','Cette analyse est absente du service local. Consultez les analyses enregistrées.','No se encontró este análisis en el servicio local. Revise los análisis guardados.','Ez da analisi hau tokiko zerbitzuan aurkitu. Begiratu gordetako analisiak.','No s’ha trobat aquesta anàlisi al servei local. Consulta les anàlisis desades.'],
 jobMismatch:['运行编号与返回结果不一致。','執行編號與傳回結果不一致。','The returned result does not match the run ID.','Le résultat ne correspond pas à l’identifiant de l’analyse.','El resultado no coincide con el ID del análisis.','Emaitza ez dator bat analisiaren IDagaz.','El resultat no coincideix amb l’ID de l’anàlisi.'],
 reconnectHelp:['连接中断，计算记录已保留。重新连接可继续查看进度。','連線中斷，計算紀錄已保留。重新連線可繼續查看進度。','The connection was interrupted. Reconnect to check the saved run.','Connexion interrompue. Reconnectez-vous pour suivre l’analyse enregistrée.','Conexión interrumpida. Reconecte para consultar el análisis guardado.','Konexinoa eten da. Konektau barriro gordetako analisia ikusteko.','S’ha interromput la connexió. Reconnecta per consultar l’anàlisi desada.'],

 formatMatrix:['数据矩阵','資料矩陣','Data matrix','Matrice de données','Matriz de datos','Datu-matrizea','Matriu de dades'],
 formatTable:['数据表','資料表','Data table','Table de données','Tabla de datos','Datu-taula','Taula de dades'],
 formatSheet:['电子表格','試算表','Spreadsheet','Feuille de calcul','Hoja de cálculo','Kalkulu-orria','Full de càlcul'],
 formatPLINK:['PLINK 文件组成员','PLINK 檔案組成員','PLINK file component','Fichier du jeu PLINK','Archivo del conjunto PLINK','PLINK multzoko fitxategia','Fitxer del conjunt PLINK'],
 formatVariants:['标记位置表','標記位置表','Variant positions','Positions des variants','Posiciones de variantes','Aldaeren posizinoak','Posicions de variants'],
 formatFeatures:['基因注释表','基因註解表','Gene annotation table','Table d’annotation des gènes','Tabla de anotación génica','Gene-anotazinoen taula','Taula d’anotació gènica'],
 formatAssembly:['组装报告','組裝報告','Assembly report','Rapport d’assemblage','Informe del ensamblaje','Mihiztadura-txostena','Informe de l’assemblatge'],
 formatSequences:['序列报告','序列報告','Sequence report','Rapport des séquences','Informe de secuencias','Sekuentzia-txostena','Informe de seqüències'],
 formatAlignment:['序列比对文件','序列比對檔案','Read alignment file','Fichier d’alignement','Archivo de alineamiento','Lerrokadura-fitxategia','Fitxer d’alineament'],
 formatConversion:['需转换格式','需轉換格式','Format conversion required','Conversion de format requise','Conversión de formato necesaria','Formatua bihurtu behar da','Cal convertir el format'],
 formatUnknown:['未识别格式','未識別格式','Unrecognised format','Format non reconnu','Formato no reconocido','Ezagutu bako formatua','Format no reconegut'],
 formatPending:['正在识别…','正在識別…','Identifying format…','Identification du format…','Identificando el formato…','Formatua identifiketan…','Identificant el format…'],
 assembly:['参考组装','參考組裝','Reference assembly','Assemblage de référence','Ensamblaje de referencia','Erreferentzia-mihiztadura','Assemblatge de referència'],
 associationCount:['条关联结果','條關聯結果','association results','résultats d’association','resultados de asociación','asoziazio-emaitza','resultats d’associació'],
 geneCount:['个区间基因','個區間基因','interval genes','gènes dans les intervalles','genes en los intervalos','tarteetako gene','gens als intervals'],
 title:(globalThis.OryviaRoutes?.names('workflow')||[]),
 intro:['表型与基因型 → 关联位点 → LD 区间 → 基因注释与图形','表現型與基因型 → 關聯基因座 → LD 區間 → 基因註解與圖形','Phenotype and genotype → associated loci → LD intervals → genes and figures','Phénotype et génotype → loci associés → intervalles LD → gènes et figures','Fenotipo y genotipo → loci asociados → intervalos LD → genes y figuras','Fenotipoa eta genotipoa → locusak → LD tarteak → geneak eta irudiak','Fenotip i genotip → loci associats → intervals LD → gens i figures'],
 domain:['表型用途','表現型用途','Trait context','Contexte du phénotype','Contexto del fenotipo','Fenotipoaren testuingurua','Context del fenotip'],
 general:['常规性状','一般性狀','General traits','Caractères généraux','Rasgos generales','Ezaugarri orokorrak','Caràcters generals'],
 disease:['抗病响应','抗病反應','Disease response','Réponse aux maladies','Respuesta a enfermedades','Gaixotasunen erantzuna','Resposta a malalties'],
 domainHelp:['株高、开花期、产量等使用常规性状。抗病响应启用专用问题入口；计算仍以实际输入为准。','株高、開花期、產量等使用一般性狀。抗病反應啟用專用問題入口。','Use general traits for height, flowering or yield. Disease response exposes the specialised research questions.','Taille, floraison ou rendement : caractères généraux. La réponse aux maladies ouvre les questions spécialisées.','Altura, floración o rendimiento: caracteres generales. Enfermedades abre las preguntas especializadas.','Altuera, loraldia edo etekina: ezaugarri orokorrak. Gaixotasunek galdera espezifikoak erakusten dabez.','Alçada, floració o rendiment: caràcters generals. Malalties obre les preguntes especialitzades.'],
 files:['导入文件','匯入檔案','Import files','Importer des fichiers','Importar archivos','Inportau fitxategiak','Importa fitxers'],
 fileHelp:['可同时选择表型、VCF／PLINK 文件和注释。矩阵用 sample_id 对齐；OG 可选。','可同時選擇表現型、VCF／PLINK 檔案及註解。矩陣以 sample_id 對齊；OG 可選。','Select phenotype, VCF/PLINK and annotation files together. Matrices align by sample_id; OG is optional.','Sélectionnez phénotypes, VCF/PLINK et annotations. Alignement par sample_id ; OG facultatif.','Seleccione fenotipos, VCF/PLINK y anotaciones. Alineación por sample_id; OG opcional.','Aukeratu fenotipoak, VCF/PLINK eta anotazinoak. sample_id bidez lerrokatu; OG aukerakoa.','Seleccioneu fenotips, VCF/PLINK i anotacions. Alineació per sample_id; OG opcional.'],
 choose:['选择文件','選擇檔案','Choose files','Choisir les fichiers','Elegir archivos','Aukeratu fitxategiak','Tria fitxers'],
 example:['载入示例','載入範例','Load example','Charger un exemple','Cargar ejemplo','Kargau adibidea','Carrega un exemple'],
 pheno:['表型矩阵','表現型矩陣','Phenotype matrix','Matrice phénotypique','Matriz fenotípica','Fenotipo-matrizea','Matriu fenotípica'],
 geno:['基因型矩阵','基因型矩陣','Genotype matrix','Matrice génotypique','Matriz genotípica','Genotipo-matrizea','Matriu genotípica'],
 cov:['协变量','共變量','Covariates','Covariables','Covariables','Kobariableak','Covariables'],
 kin:['亲缘关系矩阵','親緣關係矩陣','Kinship matrix','Matrice d’apparentement','Matriz de parentesco','Ahaidetasun-matrizea','Matriu de parentiu'],
 auto:['自动识别','自動識別','Auto-detect','Détection automatique','Detección automática','Detekzino automatikoa','Detecció automàtica'],
 modules:['本次输出','本次輸出','Outputs for this run','Sorties de cette analyse','Salidas de este análisis','Analisi honen emaitzak','Sortides d’aquesta anàlisi'],
 qc:['输入核对与来源记录 · 必选','輸入核對與來源紀錄 · 必選','Input checks and provenance · required','Contrôles et provenance · requis','Controles y procedencia · obligatorios','Kontrolak eta jatorria · beharrezkoak','Controls i procedència · obligatoris'],
 association:['关联效应、SE 与 P · 必选','關聯效應、SE 與 P · 必選','Association effects, SE and P · required','Effets, SE et P · requis','Efectos, SE y P · obligatorios','Efektuak, SE eta P · beharrezkoak','Efectes, SE i P · obligatoris'],
 posterior:['贝叶斯效应','貝葉斯效應','Bayesian effects','Effets bayésiens','Efectos bayesianos','Bayes efektuak','Efectes bayesians'],
 genes:['LD 区间与候选基因','LD 區間與候選基因','LD intervals and candidate genes','Intervalles LD et gènes candidats','Intervalos LD y genes candidatos','LD tarteak eta gene hautagaiak','Intervals LD i gens candidats'],
 manhattan:['曼哈顿图','曼哈頓圖','Manhattan plot','Graphique Manhattan','Gráfico Manhattan','Manhattan grafikoa','Gràfic Manhattan'],
 qq:['QQ 图','QQ 圖','quantile–quantile (QQ) plot','Graphique QQ','Gráfico QQ','kuantil-kuantil (QQ) grafikoa','Gràfic QQ'],
 volcano:['火山图','火山圖','Volcano plot','Graphique volcan','Gráfico volcán','Sumendi-grafikoa','Gràfic volcà'],
 settings:['分析设置','分析設定','Analysis settings','Paramètres d’analyse','Ajustes del análisis','Analisi-ezarpenak','Paràmetres d’anàlisi'],
 help:['参数说明','參數說明','Parameter guide','Guide des paramètres','Guía de parámetros','Parametroen gida','Guia de paràmetres'],
 direction:['目标方向','目標方向','Target direction','Direction cible','Dirección objetivo','Helburuko norabidea','Direcció objectiu'],
 unknown:['只查看原始方向','只檢視原始方向','Read original direction','Direction originale','Dirección original','Jatorrizko norabidea','Direcció original'],
 higher:['增大为目标','增大為目標','Increase is the target','Augmentation ciblée','Aumento deseado','Igoera helburu','Augment desitjat'],
 lower:['减小为目标','減小為目標','Decrease is the target','Diminution ciblée','Disminución deseada','Jaitsiera helburu','Disminució desitjada'],
 unit:['效应单位','效應單位','Effect unit','Unité d’effet','Unidad del efecto','Efektu-unitatea','Unitat de l’efecte'],
 advanced:['进阶设置','進階設定','Advanced settings','Paramètres avancés','Ajustes avanzados','Ezarpen aurreratuak','Paràmetres avançats'],
 lead:['区间起点','區間起點','Lead selection','Sélection des variants index','Selección de variantes índice','Indize-aldaeren aukeraketa','Selecció de variants índex'],
 bh:['Benjamini–Hochberg 法（BH）后通过阈值的位点','Benjamini–Hochberg 法（BH）後通過閾值的基因座','Variants passing BH threshold','Variants sous le seuil BH','Variantes bajo el umbral BH','BH atalasea beteten daben aldaerak','Variants sota el llindar BH'],
 manual:['指定标记 ID','指定標記 ID','Specified marker IDs','Identifiants indiqués','Identificadores indicados','Zehaztutako markatzaileak','Identificadors indicats'],
 window:['LD 搜索半径（bp）','LD 搜尋半徑（bp）','LD search radius (bp)','Rayon LD (pb)','Radio LD (pb)','LD bilaketa-erradioa (bp)','Radi LD (pb)'],
 count:['PLINK 常染色体数','PLINK 常染色體數','PLINK autosome count','Nombre d’autosomes PLINK','Número de autosomas PLINK','PLINK autosoma kopurua','Nombre d’autosomes PLINK'],
 alphaDomain:["BH α 必须大于 0 且小于 1。", "BH α 必須大於 0 且小於 1。", "BH α must be greater than 0 and less than 1.", "Le seuil BH α doit être strictement compris entre 0 et 1.", "El umbral BH α debe ser mayor que 0 y menor que 1.", "BH α balioak 0 baino handiagoa eta 1 baino txikiagoa izan behar du.", "El llindar BH α ha de ser superior a 0 i inferior a 1."],
 r2Domain:["LD r² 必须在 0 到 1 之间，含两个端点。", "LD r² 必須在 0 至 1 之間，含兩個端點。", "LD r² must be between 0 and 1, inclusive.", "Le r² de LD doit être compris entre 0 et 1, bornes incluses.", "El r² de LD debe estar entre 0 y 1, ambos incluidos.", "LD r² 0 eta 1 artean egon behar da, biak barne.", "El r² de LD ha d’estar entre 0 i 1, inclosos."],
 radiusDomain:["搜索半径须填非负整数，单位为 bp。", "搜尋半徑須填非負整數，單位為 bp。", "Enter a nonnegative whole number of base pairs for the search radius.", "Saisissez un rayon entier positif ou nul en paires de bases.", "Introduzca un radio entero no negativo en pares de bases.", "Sartu bilaketa-erradiorako oinarri-pare kopuru oso ez-negatiboa.", "Introduïu un radi enter no negatiu en parells de bases."],
 leadDomain:["手动标记列表须至少包含一个编号，并且编号不能重复。", "手動標記清單須至少包含一個編號，且編號不得重複。", "Enter at least one lead marker ID, with each ID listed once.", "Saisissez au moins un identifiant de marqueur principal, une seule fois chacun.", "Introduzca al menos un identificador de marcador principal, sin repetirlos.", "Sartu gutxienez markatzaile nagusi baten IDa, behin bakoitza.", "Introduïu almenys un identificador de marcador principal, sense repetir-los."],
 settingsHelp:['BH 阈值、LD r² 与搜索半径决定区间筛选范围。结果记录实际模型、群体结构设置及区间阈值。','BH 閾值、LD r² 及搜尋半徑決定區間篩選範圍。結果記錄實際模型、族群結構設定及區間閾值。','BH threshold, LD r² and search radius define interval selection. Results record the model, structure settings and region thresholds.','Le seuil BH, le r² de LD et le rayon définissent la sélection des intervalles. Les résultats consignent le modèle, la structure et les seuils.','El umbral BH, r² de LD y radio definen la selección de intervalos. Se registran modelo, estructura y umbrales.','BH atalaseak, LD r²-k eta erradioak tarteen hautaketa zehazten dabe. Eredua, egitura eta atalaseak gordetzen dira.','El llindar BH, r² de LD i radi defineixen la selecció d’intervals. Es registren model, estructura i llindars.'],
 run:['运行所选模块','執行所選模組','Run selected modules','Exécuter les modules','Ejecutar módulos','Exekutau moduluak','Executa els mòduls'],
 working:['运行中…','執行中…','Running…','Exécution…','Ejecutando…','Exekutetan…','Executant…'],
 download:['下载完整结果','下載完整結果','Download all results','Télécharger les résultats','Descargar resultados','Deskargau emaitzak','Descarrega els resultats'],
 details:['输入与运行记录','輸入與執行紀錄','Inputs and run record','Entrées et journal','Entradas y registro','Sarrerak eta erregistroa','Entrades i registre'],
 needAnnotation:['需要 GFF3／GTF 或基因注释表','需要 GFF3／GTF 或基因註解表','Requires GFF3/GTF or gene annotation','GFF3/GTF ou annotation requis','Requiere GFF3/GTF o anotación','GFF3/GTF edo anotazinoa behar da','Cal GFF3/GTF o anotació'],
 needDirection:['需设置目标方向与单位','需設定目標方向與單位','Set target direction and unit','Indiquer direction et unité','Indique dirección y unidad','Zehaztu norabidea eta unitatea','Indiqueu direcció i unitat'],
 annotation:['基因／参考注释（可选）','基因／參考註解（可選）','Gene/reference annotation (optional)','Annotation de référence (facultative)','Anotación de referencia (opcional)','Erreferentzia-anotazinoa (aukerakoa)','Anotació de referència (opcional)'],
 ogHelp:["表型关联可以直接使用单倍型数据。要按同源基因群（orthogroup）查看结果，可使用已有的 Hap–OG 映射，或先在参考基因组库处理多个组装。", "表現型關聯可直接使用單倍型資料。若要按同源基因群（orthogroup）查看結果，可使用已有的 Hap–OG 對照，或先在參考基因體庫處理多個組裝。", "Haplotype association can run directly. To group effects by orthogroup, supply an existing Hap–OG map or prepare assemblies in the reference library.", "L’association des haplotypes peut être calculée directement. Pour regrouper les effets, fournissez une table Hap–OG ou préparez les assemblages dans la bibliothèque de références.", "La asociación puede calcularse directamente con haplotipos. Para agrupar efectos, aporte una tabla Hap–OG o prepare los ensamblajes en la biblioteca de referencias.", "Haplotipoen asoziazinoa zuzenean kalkulatu daiteke. Efektuak ortotaldeka ikusteko, emon Hap–OG mapa edo prestatu muntaiak erreferentzia-liburutegian.", "L’associació es pot calcular directament amb haplotips. Per agrupar els efectes, aporteu una taula Hap–OG o prepareu els assemblatges a la biblioteca de referències."],
 genome:(globalThis.OryviaRoutes?.names('genomic')||[]),
 bridge:(globalThis.OryviaRoutes?.names('gwas')||[]),
 guide:['研究问题','研究問題','Research question','Question de recherche','Pregunta de investigación','Ikerketa-galdera','Pregunta de recerca'],
 remove:['移除','移除','Remove','Retirer','Quitar','Kendu','Elimina'],
 plinkFiles:['PLINK 需要完整的 BED/BIM/FAM 或 PGEN/PVAR/PSAM 文件组。','PLINK 需要完整的 BED/BIM/FAM 或 PGEN/PVAR/PSAM 檔案組。','PLINK requires a complete BED/BIM/FAM or PGEN/PVAR/PSAM set.','PLINK nécessite un jeu complet BED/BIM/FAM ou PGEN/PVAR/PSAM.','PLINK requiere un conjunto completo BED/BIM/FAM o PGEN/PVAR/PSAM.','PLINKek BED/BIM/FAM edo PGEN/PVAR/PSAM multzo osoa behar dau.','PLINK requereix un conjunt complet BED/BIM/FAM o PGEN/PVAR/PSAM.'],
 plinkCount:['在高级设置中填写该物种的常染色体数。','在進階設定中填寫該物種的常染色體數。','Enter the species autosome count in advanced settings.','Indiquez le nombre d’autosomes dans les réglages avancés.','Indique el número de autosomas en los ajustes avanzados.','Sartu espeziearen autosoma kopurua ezarpen aurreratuetan.','Indiqueu el nombre d’autosomes als ajustos avançats.'],
 sourceChoice:['请选择一组基因型和一份表型表。','請選擇一組基因型和一份表現型表。','Select one genotype dataset and one phenotype table.','Choisissez un jeu de génotypes et une table phénotypique.','Seleccione un conjunto de genotipos y una tabla fenotípica.','Aukeratu genotipo multzo bat eta fenotipo-taula bat.','Seleccioneu un conjunt de genotips i una taula fenotípica.'],
 gate:['按已提供数据开放模块；未满足条件的模块不可选。','按已提供資料開放模組；未滿足條件的模組不可選。','Modules become available when their inputs are present.','Les modules s’activent selon les données disponibles.','Los módulos se habilitan según los datos disponibles.','Moduluak eskura dagozan datuen arabera gaitzen dira.','Els mòduls s’activen segons les dades disponibles.']
};
const t=k=>L[k]?.[Math.max(0,langs.indexOf(window.OryviaI18n?.locale))]||k;
Object.assign(L,{
 sourceSummary:['当前输入','目前輸入','Current inputs','Données actuelles','Datos actuales','Uneko sarrerak','Dades actuals'],
 sourceReview:['核对输入','核對輸入','Review inputs','Vérifier les données','Revisar datos','Berrikusi sarrerak','Revisa les dades'],
 sourceMissing:['待选择','待選擇','Not selected','À sélectionner','Sin seleccionar','Aukeratu barik','Sense seleccionar'],
 sourceAssembly:['已选组装','已選組裝','Selected assembly','Assemblage sélectionné','Ensamblaje seleccionado','Aukeratutako mihiztadura','Assemblatge seleccionat'],
 sourceFiles:['文件明细','檔案明細','File details','Détail des fichiers','Detalle de archivos','Fitxategien xehetasunak','Detall dels fitxers']
});
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const W={files:[],inventory:[],modules:new Set(['manhattan','qq']),domain:'general',direction:'unknown',unit:'',assembly:'',leadRule:'bh',leadMarkers:'',alpha:.05,r2:.8,radius:100000,count:'',busy:false,error:'',result:null,job:null,generation:0,recoveryChecked:false,monitor:null};
function populationSourceMatches(){return W.populationSourceKey===JSON.stringify(W.files.map(f=>[f.upload_id,f.role||'']))}
function populationInputIssues(){
 const sameRole=role=>W.files.some(f=>f.role===role&&f.upload_id===(W.populationSourceRoles?.[role]||(role==='genotype'?W.populationGenotypeId:null)));
 return(W.populationRequirements||[]).filter(item=>{
  if(item.code==='carrier_encoding')return sameRole('genotype');
  if(item.code==='complete_covariates')return sameRole('covariates');
  if(item.code==='variant_map')return sameRole('genotype')&&!W.files.some(f=>W.inventory.some(i=>i.upload_id===f.upload_id&&i.kind==='variant_map'));
  if(item.code==='variant_map_alleles')return sameRole('genotype')&&sameRole('variant_map');
  return populationSourceMatches();
 }).map(item=>item.message).filter(Boolean);
}
function populationInputConfig(){if(!W.files.some(f=>f.role==='genotype'&&f.upload_id===W.populationGenotypeId))return{};const context=W.populationContext||{};return{dosage_field:context.dosage_field,vcf_filter_policy:context.vcf_filter_policy,reference_context:context.reference_context,source_provenance:W.populationProvenance,population_source_context:context}}
const fileInfo=f=>W.inventory.find(x=>x.upload_id===f.upload_id)||W.inventory.find(x=>x.name===f.name);
// The scanner's matrix code describes structure, not the user's biological role.
function fileFormatLabel(f){
 const kind=fileInfo(f)?.kind;
 const standard={vcf:'VCF',gff3:'GFF3',gtf:'GTF',fasta:'FASTA',fastq:'FASTQ',bcf:'BCF',hapmap:'HapMap',bed_annotation:'BED',ncbi_reference:'NCBI Datasets'};
 const labels={dosage_matrix:'formatMatrix',table_or_unknown:'formatTable',spreadsheet:'formatSheet',plink_component:'formatPLINK',variant_map:'formatVariants',feature_table:'formatFeatures',assembly_report:'formatAssembly',sequence_report:'formatSequences',read_alignment:'formatAlignment',classified_unsupported:'formatConversion',binary_unknown:'formatUnknown'};
 return standard[kind]||t(labels[kind]||(kind?'formatUnknown':'formatPending'));
}
const plinkFiles=()=>W.files.filter(f=>fileInfo(f)?.kind==='plink_component');
function coreIssue(){
 if(W.files.filter(f=>f.role==='phenotype'&&fileInfo(f)?.supported!==false).length!==1)return 'sourceChoice';
 const vcf=W.files.filter(f=>fileInfo(f)?.kind==='vcf'),plink=plinkFiles(),dose=W.files.filter(f=>f.role==='genotype'&&fileInfo(f)?.kind==='dosage_matrix'),maps=W.files.filter(f=>fileInfo(f)?.kind==='variant_map');
 if(Number(vcf.length>0)+Number(plink.length>0)+Number(dose.length>0)!==1)return 'sourceChoice';
 if(vcf.length)return vcf.length===1?'':'sourceChoice';
 if(dose.length)return dose.length===1&&maps.length===1?'':'sourceChoice';
 const exts=plink.map(f=>f.name.toLowerCase().split('.').pop());
 return [['bed','bim','fam'],['pgen','pvar','psam']].some(set=>exts.length===set.length&&set.every(ext=>exts.filter(x=>x===ext).length===1))?'':'plinkFiles';
}
const hasCore=()=>coreIssue()==='';
const plinkCountValid=()=>!plinkFiles().length||(Number.isInteger(Number(W.count))&&Number(W.count)>=1&&Number(W.count)<=95);
function hasAnnotation(){
 if(W.inventory.some(f=>['gff3','gtf','feature_table','bed_annotation'].includes(f.kind)))return true;
 const assemblies=W.inventory.filter(f=>f.kind==='ncbi_reference').flatMap(f=>f.metadata?.assemblies||[]);
 const selected=assemblies.length===1?assemblies[0]:assemblies.find(a=>a.accession===W.assembly);
 return selected?.has_annotation===true;
}
const available=id=>hasCore()&&(id==='genes'?hasAnnotation():id==='posterior'?(window.OryviaWorkflowDetails?OryviaWorkflowDetails.posteriorReady():W.direction!=='unknown'&&W.unit.trim()):true);
const leadIds = () => W.leadMarkers.split(/[,;\s]+/).filter(Boolean);
function annotationParameterIssues() {
 if(!W.modules.has('genes')||!available('genes'))return [];
 const errors=[];
 if(W.leadRule==='bh'&&!(Number.isFinite(W.alpha)&&W.alpha>0&&W.alpha<1))errors.push(t('alphaDomain'));
 if(W.leadRule==='manual'&&(!leadIds().length||new Set(leadIds()).size!==leadIds().length))errors.push(t('leadDomain'));
 if(!(Number.isFinite(W.r2)&&W.r2>=0&&W.r2<=1))errors.push(t('r2Domain'));
 if(!(Number.isSafeInteger(W.radius)&&W.radius>=0))errors.push(t('radiusDomain'));
 return errors;
}
function numericInputValue(raw) {
 if(!raw.trim())return NaN;
 const n=Number(raw);
 return n===0&&/[1-9]/.test(raw.split(/[eE]/)[0])?NaN:n;
}
const roleOpts=[['','auto'],['phenotype','pheno'],['genotype','geno'],['covariates','cov'],['kinship','kin']];
Object.assign(L,{fileRole:['文件用途','檔案用途','File role','Rôle du fichier','Función del archivo','Fitxategiaren funtzinoa','Funció del fitxer'],emptyFiles:['选择表型与基因型文件后，在此核对各文件用途。参考注释和协变量可随后补充。','選擇表現型及基因型檔案後，在此核對各檔案用途。參考註解及共變量可稍後補充。','Choose phenotype and genotype files, then check their roles here. Add annotation and covariates when needed.','Choisissez les fichiers de phénotype et de génotype, puis vérifiez leur rôle ici. Ajoutez annotation et covariables au besoin.','Elija archivos de fenotipo y genotipo y compruebe aquí su función. Añada anotación y covariables cuando las necesite.','Aukeratu fenotipo- eta genotipo-fitxategiak, eta egiaztau hemen funtzinoa. Gehitu anotazinoa eta kobariableak behar diranean.','Trieu fitxers de fenotip i genotip i comproveu-ne aquí la funció. Afegiu anotació i covariables quan calgui.']});

function sourceSummary(){
 const pheno=W.files.filter(f=>f.role==='phenotype');
 const geno=W.files.filter(f=>f.role==='genotype'||['vcf','plink_component'].includes(fileInfo(f)?.kind));
 const packages=W.inventory.filter(f=>f.kind==='ncbi_reference').flatMap(f=>f.metadata?.assemblies||[]);
 const assembly=W.assembly||(packages.length===1?packages[0].accession:'');
 const name=files=>files.length?String(files[0].name)+(files.length>1?' (+'+(files.length-1)+')':''):t('sourceMissing');
 const items=[...(window.OryviaProject?[[null,window.OryviaProject.name()||window.OryviaProject.t('unnamed')]]:[]),['pheno',name(pheno)],['geno',name(geno)],['sourceAssembly',assembly||t('sourceMissing')]];
 return `<aside class="gw-source-summary" aria-label="${e(t('sourceSummary'))}"><dl>${items.map(([key,value])=>`<div><dt>${e(key?t(key):window.OryviaProject.t('name'))}</dt><dd${key?'':' data-project-current'} title="${e(value)}">${e(value)}</dd></div>`).join('')}</dl><div class="gw-source-actions"><details><summary>${e(t('sourceFiles'))} · ${W.files.length}</summary><ul>${W.files.map(f=>`<li><strong>${e(f.name)}</strong><small>${e(fileFormatLabel(f))}</small>${f.sha256?`<code>SHA-256 ${e(f.sha256)}</code>`:''}</li>`).join('')}</ul></details><button class="button small" data-wf-jump="data" data-wf-source-review>${e(t('sourceReview'))}</button></div></aside>`;
}
// The page name leads; the selected association model follows it.
function modelTitle(model=window.OryviaAdvancedWorkflow?.state?.model){return ['GLM','MLM','FarmCPU'].includes(model)?t('title')+' · '+model:t('title')}
function updateIdentity(){
 if(S.view!=='workflow')return;
 const title=modelTitle();
 for(const selector of ['[data-workflow-title]','#viewTitle']){const node=document.querySelector(selector);if(node&&node.textContent!==title)node.textContent=title}
}
function view(){
 if(S.view!=='workflow')return;
 W.domain=S.traitDomain||W.domain;domainNav();const inputIssues=populationInputIssues();
 document.querySelector('#app').innerHTML=`<section class="general-workflow" data-no-i18n><header class="gw-head"><h1 data-workflow-title>${e(modelTitle())}</h1><p>${t('intro')}</p></header>${sourceSummary()}<div class="gw-domain"><label>${t('domain')}<select id="wfDomain"><option value="general" ${W.domain==='general'?'selected':''}>${t('general')}</option><option value="disease" ${W.domain==='disease'?'selected':''}>${t('disease')}</option></select></label><details><summary>${t('help')}</summary><p>${t('domainHelp')}</p></details></div><section class="gw-panel"><h2>01 · ${t('files')}</h2><p>${t('fileHelp')}</p>${window.OryviaProject?.markup('wfProjectName',!W.files.length)||''}<div class="gw-row"><label class="button">${t('choose')}<input type="file" id="wfFiles" multiple></label><button class="button" id="wfDemo">${t('example')}</button><a class="button" href="/templates/workflow_phenotype.tsv" download>TSV ↓</a></div><div class="intake-shortcuts">${['phenotype','genotype','haplotype','annotation','variant_map'].map(role=>`<button class="button small" data-intake-open="${role}">${window.OryviaIntake?.t(role)||role} +</button>`).join('')}</div><div class="gw-filelist">${!W.files.length?`<p class="gw-file-empty" role="status">${e(t('emptyFiles'))}</p>`:''}${W.files.map((f,i)=>`<div data-wf-file-id="${e(f.upload_id)}"><strong>${e(f.name)}</strong><small>${e(fileFormatLabel(f))}</small><label class="gw-role-field"><span>${e(t('fileRole'))}</span><select data-wf-role="${i}" aria-label="${e(t('fileRole')+': '+f.name)}">${roleOpts.map(([v,k])=>`<option value="${v}" ${v===(f.role||'')?'selected':''}>${t(k)}</option>`).join('')}</select></label><button data-wf-remove="${i}" aria-label="${e(t('remove')+': '+f.name)}">×</button></div>`).join('')}</div>${inputIssues.length?`<div class="gw-input-requirements" role="alert"><ul>${inputIssues.map(message=>`<li>${e(message)}</li>`).join('')}</ul></div>`:''}</section>${jobMarkup()}${referenceChoice()}<section class="gw-panel"><h2>02 · ${t('modules')}</h2><p>${t('gate')}</p><div class="gw-modules">${['qc','association','posterior','genes','manhattan','qq','volcano'].map(id=>{let fixed=['qc','association'].includes(id),ready=available(id);return `<label class="${!ready?'gw-unavailable':''}"><input type="checkbox" data-wf-module="${id}" ${fixed||(ready&&W.modules.has(id))?'checked':''} ${fixed||!ready?'disabled':''}><span>${t(id)}${!ready?`<small>${t(!hasCore()?'fileHelp':id==='genes'?'needAnnotation':'needDirection')}</small>`:''}</span></label>`}).join('')}</div></section><section class="gw-panel"><h2>03 · ${t('settings')}</h2><div class="gw-fields"><label>${t('direction')}<select id="wfDirection">${['unknown','higher','lower'].map(v=>`<option value="${v}" ${W.direction===v?'selected':''}>${t(v)}</option>`).join('')}</select></label><label for="wfUnit">${t('unit')}<input id="wfUnit" value="${e(W.unit)}" placeholder="cm"></label></div><details class="gw-advanced"><summary>${t('advanced')}</summary><div class="gw-fields"><label>${t('lead')}<select id="wfLead">${['bh','manual'].map(v=>`<option value="${v}" ${W.leadRule===v?'selected':''}>${t(v)}</option>`).join('')}</select></label><label>Marker IDs<input id="wfMarkers" value="${e(W.leadMarkers)}"></label><label>BH α<input id="wfAlpha" type="number" step="any" min="0" max="1" value="${Number.isFinite(W.alpha)?W.alpha:''}"></label><label>LD r²<input id="wfR2" type="number" min="0" max="1" step="any" value="${Number.isFinite(W.r2)?W.r2:''}"></label><label>${t('window')}<input id="wfRadius" type="number" min="0" step="1" value="${Number.isFinite(W.radius)?W.radius:''}"></label><label>${t('count')}<input id="wfCount" type="number" min="1" max="95" value="${Number.isFinite(Number(W.count))?W.count:''}"></label></div><p>${t('settingsHelp')}</p><p id="wfAnnotationParameterIssues" role="status">${e(annotationParameterIssues().join(' '))}</p><a href="https://www.ncbi.nlm.nih.gov/datasets/genome/" target="_blank" rel="noopener">NCBI Datasets ↗</a> · <a href="https://www.cog-genomics.org/plink/2.0/ld" target="_blank" rel="noopener">LD ↗</a></details><button id="wfRun" class="button primary" ${W.busy||hasPendingJob()||!hasCore()||!plinkCountValid()||populationInputIssues().length||annotationParameterIssues().length?'disabled':''}>${t(W.busy?'working':'run')}</button>${!inputIssues.length&&W.files.length&&coreIssue()?`<p class="gw-note">${t(coreIssue())}</p>`:hasCore()&&!plinkCountValid()?`<p class="gw-note">${t('plinkCount')}</p>`:''}<p id="wfProgress" role="status">${e(W.progress||'')}</p>${W.error?`<p class="error" role="alert">${e(W.error)}</p>`:''}</section>${W.result?output():''}</section>`;
 window.OryviaProject?.bind();
  const $=s=>document.querySelector(s);
 $('[data-wf-source-review]')?.addEventListener('click',()=>{if(window.OryviaAdvancedWorkflow?.focusStep)window.OryviaAdvancedWorkflow.focusStep('data');else $('#wfFiles')?.closest?.('.gw-panel')?.scrollIntoView({block:'start'})});
 document.querySelectorAll('[data-intake-open]').forEach(b=>b.onclick=()=>OryviaIntake.open(b.dataset.intakeOpen,{target:'workflow'}));
 $('#wfAssembly')?.addEventListener('change',ev=>{W.assembly=ev.target.value;reconcile();view()});
 $('#wfFiles').onchange=async ev=>{W.busy=true;W.error='';try{for(const f of ev.target.files){W.progress=f.name;const uploaded=await OryviaUploads.upload(f);uploaded.role=/pheno|trait|表型/i.test(f.name)?'phenotype':/covar|协变量/i.test(f.name)?'covariates':/kinship|亲缘/i.test(f.name)?'kinship':/dosage|genotype/i.test(f.name)?'genotype':'';W.files.push(uploaded)}W.inventory=(await api('/api/workflow-inspect',{files:W.files})).files}catch(err){W.error=err.message}W.progress='';W.busy=false;view()};
 document.querySelectorAll('[data-wf-role]').forEach(n=>n.onchange=()=>{if(W.busy||hasPendingJob())return;const index=+n.dataset.wfRole;W.files[index].role=n.value;reconcile();view();document.querySelector('[data-wf-role="'+index+'"]')?.focus?.({preventScroll:true})});
 document.querySelectorAll('[data-wf-remove]').forEach(n=>n.onclick=()=>{if(W.busy||hasPendingJob())return;const index=+n.dataset.wfRemove;W.files.splice(index,1);W.inventory.splice(index,1);reconcile();view();(document.querySelector('[data-wf-role="'+Math.min(index,W.files.length-1)+'"]')||document.querySelector('#wfFiles'))?.focus?.({preventScroll:true})});
 document.querySelectorAll('[data-wf-module]').forEach(n=>n.onchange=()=>{n.checked?W.modules.add(n.dataset.wfModule):W.modules.delete(n.dataset.wfModule);window.OryviaAdvancedWorkflow?.updateGate()});
 for(const[id,key,numeric]of[['wfDomain','domain'],['wfDirection','direction'],['wfLead','leadRule'],['wfMarkers','leadMarkers'],['wfAlpha','alpha',true],['wfR2','r2',true],['wfRadius','radius',true],['wfCount','count',true]]){const input=$('#'+id),inline=numeric||key==='leadMarkers';const save=ev=>{if(W.busy||hasPendingJob())return;const value=numeric?numericInputValue(ev.target.value):ev.target.value;if(inline&&Object.is(W[key],value))return;W[key]=value;if(!inline){reconcile();view();return}const status=$('#wfAnnotationParameterIssues');if(status)status.textContent=annotationParameterIssues().join(' ');if(window.OryviaAdvancedWorkflow?.updateGate)window.OryviaAdvancedWorkflow.updateGate();else{const button=$('#wfRun');if(button)button.disabled=W.busy||hasPendingJob()||!hasCore()||!plinkCountValid()||populationInputIssues().length>0||annotationParameterIssues().length>0}};input?.addEventListener('change',save);if(inline)input?.addEventListener('input',save)}
 const unit=$('#wfUnit');
 const syncUnit=ev=>{if(W.busy||hasPendingJob())return;W.unit=ev.target.value;window.OryviaWorkflowDetails?.refreshSharedSettings?.();window.OryviaAdvancedWorkflow?.updateGate();};
 unit?.addEventListener('input',syncUnit);unit?.addEventListener('change',syncUnit);
 $('#wfRun').onclick=run;$('#wfDemo').onclick=demo;$('#wfResume')?.addEventListener('click',()=>resume(W.job?.id));
 $('#wfBridge')?.addEventListener('click',openBridge);$('#wfContinue')?.addEventListener('click',()=>document.querySelector('#workflowContinue')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'}));
 window.OryviaWorkflowDetails?.mount();
 window.OryviaAdvancedWorkflow?.mount();
 window.OryviaReferenceLibrary?.mountWorkflow();
 window.OryviaWorkflowResults?.mount();
 window.OryviaWorkflowSupplement?.mount();
 window.OryviaGWASDiagnostics?.mount();window.OryviaInputQuality?.mountResults();window.OryviaResultContext?.mount();window.OryviaRobustness?.mountWorkflow();
  if(W.busy||hasPendingJob())document.querySelectorAll('.general-workflow input,.general-workflow select,.general-workflow textarea,#wfRun,#wfDemo,[data-wf-remove],[data-intake-open]').forEach(node=>node.disabled=true);
  updateIdentity();recoverPending();
}
function referenceChoice(){const packages=W.inventory.filter(x=>x.kind==='ncbi_reference');if(!packages.length)return '';const assemblies=packages.flatMap(x=>x.metadata?.assemblies||[]);if(assemblies.length===1)W.assembly=assemblies[0].accession;return `<section class="gw-panel"><h3>NCBI Datasets</h3><label>${t('assembly')}<select id="wfAssembly"><option value="">—</option>${assemblies.map(a=>`<option value="${e(a.accession)}" ${W.assembly===a.accession?'selected':''}>${e(a.accession)} · ${e(typeof a.organism==='object'?a.organism.organismName||a.organism.name||'':a.organism||'')} · GFF ${a.has_annotation?'✓':'—'}</option>`).join('')}</select></label></section>`}
Object.assign(L,{"hypothesisUnit":["检验单位","檢驗單位","Testing unit","Unité testée","Unidad de contraste","Test-unitatea","Unitat de contrast"],"unitVariant":["每个变异位点","每個變異基因座","Individual variant","Variant individuel","Variante individual","Aldaera bakoitza","Variant individual"],"unitPattern":["相同编码模式 · Pattern","相同編碼模式 · Pattern","Identical encoded pattern","Profil de codage identique","Patrón de codificación idéntico","Kodetze-eredu berdina","Patró de codificació idèntic"],"patternHelp":["对齐后，编码和缺失位置完全相同的位点共享一次检验。GLM 与全局 K 的 MLM 可用；成员坐标单独保留。","對齊後，編碼及缺失位置完全相同的基因座共用一次檢驗。支援 GLM 與全域 K 的 MLM；成員座標另行保留。","After alignment, variants with identical encoded values and missing positions share one test. Available for GLM and global-K MLM; member coordinates are retained.","Après alignement, les variants de codage et de positions manquantes identiques partagent un test. GLM et MLM à K global ; coordonnées des membres conservées.","Tras alinear, variantes con valores codificados y posiciones faltantes idénticos comparten un contraste. GLM y MLM con K global; se conservan las coordenadas.","Lerrokatu ostean, kodetze eta falta-posizino berdineko aldaerek test bakarra partekatzen dabe. GLM eta K orokorreko MLM; kideen koordenatuak gordeten dira.","Després d’alinear, variants amb valors codificats i posicions mancants idèntics comparteixen un contrast. GLM i MLM amb K global; es conserven les coordenades."],"variantHelp":["每个位点单独估计，保留原始标记及坐标。","每個基因座分別估計，保留原始標記與座標。","Estimate each variant separately and retain its marker ID and coordinates.","Estimer chaque variant séparément et conserver son identifiant et ses coordonnées.","Estima cada variante por separado y conserva su ID y coordenadas.","Estimau aldaera bakoitza bereizita; gorde markatzailearen IDa eta koordenatuak.","Estima cada variant per separat i conserva l’ID i les coordenades."],"patternConflict":["Pattern 检验仅支持 GLM 或全局 K 的 MLM；请取消 LOCO 或选择逐位点检验。","Pattern 檢驗僅支援 GLM 或全域 K 的 MLM；請取消 LOCO 或選擇逐基因座檢驗。","Pattern tests require GLM or global-K MLM. Disable LOCO or select individual variants.","Les tests de profils exigent GLM ou MLM à K global. Désactivez LOCO ou testez les variants individuellement.","Los patrones requieren GLM o MLM con K global. Desactive LOCO o elija variantes individuales.","Ereduen testek GLM edo K orokorreko MLM behar dabe. Desaktibau LOCO edo aukeratu aldaera banakoak.","Els patrons requereixen GLM o MLM amb K global. Desactiveu LOCO o trieu variants individuals."],"patternInference":["QQ、BH 与后验学习使用唯一 Pattern。曼哈顿图保留成员位置，同一 Pattern 的点共享一次检验；去重不代表检验相互独立。","QQ、BH 與後驗學習採唯一 Pattern。曼哈頓圖保留成員位置，同一 Pattern 共用一次檢驗；去重不代表檢驗互相獨立。","QQ, BH and posterior learning use unique patterns. Manhattan plots retain member positions sharing one test; deduplication does not establish independence.","QQ, BH et apprentissage a posteriori utilisent les profils uniques. Les points Manhattan d’un profil partagent un test ; la déduplication n’établit pas l’indépendance.","QQ, BH y aprendizaje posterior usan patrones únicos. Los puntos Manhattan de un patrón comparten un contraste; deduplicar no demuestra independencia.","QQ, BH eta posterior ikasketak eredu bakarrak darabilz. Manhattanen eredu bereko puntuek test bakarra partekatzen dabe; bikoiztuak kentzeak ez dakar independentziarik.","QQ, BH i aprenentatge posterior usen patrons únics. Els punts Manhattan d’un patró comparteixen un contrast; deduplicar no estableix independència."],"appliedConfiguration":["本次实际配置","本次實際設定","Applied configuration","Configuration appliquée","Configuración aplicada","Aplikatutako konfigurazinoa","Configuració aplicada"],"legacyMode":["已保存的显式配置","已儲存的明確設定","Saved explicit configuration","Configuration explicite enregistrée","Configuración explícita guardada","Gordetako konfigurazino esplizitua","Configuració explícita desada"],"parameterMode":["参数选择方式","參數選擇方式","Parameter selection","Choix des paramètres","Selección de parámetros","Parametroen hautaketa","Selecció de paràmetres"],"modeDefault":["默认设置","預設設定","Defaults","Valeurs par défaut","Valores predeterminados","Lehenetsitakoak","Valors per defecte"],"modeManual":["手动设置","手動設定","Manual settings","Réglage manuel","Ajustes manuales","Eskuzko ezarpenak","Ajustos manuals"],"modeDriven":["数据驱动","資料驅動","Data-driven","Selon les données","Basado en datos","Datuetan oinarritua","Basat en dades"],"encoding":["变异检验编码","變異檢驗編碼","Variant test coding","Codage du test de variant","Codificación de la variante","Aldaeraren proba-kodea","Codificació de la variant"],"additive":["加性 · 每增加一个 ALT 等位基因","加性 · 每增加一個 ALT 等位基因","Additive · per additional ALT allele","Additif · par allèle ALT supplémentaire","Aditivo · por alelo ALT adicional","Gehigarria · ALT alelo gehigarri bakotxeko","Additiu · per al·lel ALT addicional"],"dominant":["携带者 · 至少一个 ALT 对 0 个","攜帶者 · 至少一個 ALT 對 0 個","Carrier · at least one ALT versus none","Porteur · au moins un ALT contre aucun","Portador · al menos un ALT frente a ninguno","Eramailea · ALT bat gitxienez vs bat be ez","Portador · almenys un ALT versus cap"],"recessive":["ALT 纯合 · 2 个 ALT 对其余","ALT 純合 · 2 個 ALT 對其餘","ALT homozygote · two ALT versus others","Homozygote ALT · deux ALT contre les autres","Homocigoto ALT · dos ALT frente al resto","ALT homozigotoa · bi ALT vs besteak","Homozigot ALT · dos ALT versus la resta"],"pcUsed":["实际 PC 数","實際 PC 數","PCs used","Nombre de PC","PC utilizados","Erabilitako PCak","PC utilitzats"]});
function appliedConfiguration(r){
 const strategy=r.parameter_strategy,encoding=r.association_encoding;
 if(!strategy&&!encoding)return '';
 const modeLabel={default:'modeDefault',manual:'modeManual',data_driven:'modeDriven',legacy_explicit:'legacyMode'};
 const facts=[['parameterMode',strategy?t(modeLabel[strategy.mode]||'legacyMode'):'—'],['encoding',encoding?t(encoding.mode):'—'],['hypothesisUnit',t(r.config?.hypothesis_unit==='pattern'||r.hypothesis_units?'unitPattern':'unitVariant')],['pcUsed',strategy?.actual?.pc_count??'—']];
 return '<div class="gw-applied"><h3>'+t('appliedConfiguration')+'</h3><dl>'+facts.map(([k,v])=>'<div><dt>'+e(t(k))+'</dt><dd>'+e(v)+'</dd></div>').join('')+'</dl></div>'+((r.config?.hypothesis_unit==='pattern'||r.hypothesis_units)?'<p class="gw-pattern-note">'+e(t('patternInference'))+'</p>':'');
}
function output(){let r=W.result;return `<section class="gw-panel" data-robustness-anchor>${r.project_name&&window.OryviaProject?window.OryviaProject.summary(r.project_name):''}<h2 data-workflow-result-model="${e(r.association_model||r.model)}">${r.sample_n} × ${r.variant_n} · ${e(r.association_model||r.model)}</h2>${appliedConfiguration(r)}<div class="gw-row"><a class="button primary" href="${e(r.download_url)}">${t('download')}</a><button class="button primary" id="wfContinue">${window.OryviaWorkflowSupplement?.t('continue')||'Continue analysis'} ↓</button><button class="button" id="wfBridge">${t('bridge')}</button></div><p class="gw-result-count">${e(r.normalized.row_count)} ${t('associationCount')} · ${e(r.candidate_genes?.length??'—')} ${t('geneCount')}</p><div class="gw-preview">${(r.figures?.pages||[]).slice(0,6).map(p=>`<a href="/api/workflow-file/${e(r.id)}/analysis/figures/${e(p.files.pdf)}" target="_blank"><img src="/api/workflow-file/${e(r.id)}/analysis/figures/${e(p.files.png)}" alt="${e(t(p.plot))}"></a>`).join('')}</div><details><summary>${t('details')}</summary><pre>${e(JSON.stringify({modules:r.modules,model:r.model,alignment:r.alignment,model_details:r.model_details,parameter_strategy:r.parameter_strategy,association_encoding:r.association_encoding,hypothesis_units:r.hypothesis_units,excluded:r.exclusions?.length,lead_rule:r.lead_rule},null,2))}</pre></details></section>`}
function reconcile(){for(const id of [...W.modules])if(!available(id))W.modules.delete(id);S.traitDomain=W.domain;domainNav()}
function posteriorSettings(posterior,rows){
 const config=posterior?.config||{},saved=config.delta_by_trait||{},traits=[...new Set(rows.map(row=>row.trait).filter(Boolean))];
 const individual=Object.keys(saved).length>0,deltaByTrait=Object.create(null);
 for(const trait of traits)deltaByTrait[trait]=String(Object.hasOwn(saved,trait)?saved[trait]:config.delta??0);
 return {delta:String(individual&&traits.length===1?deltaByTrait[traits[0]]:config.delta??0),deltaMode:individual&&traits.length>1?'trait':'shared',deltaByTrait,resultView:posterior?'posterior':'source',group:'',page:0};
}
function openBridge(){
 const result=W.result,normalized=result?.normalized;if(!normalized||!window.OryviaGwas)return;
 const rows=normalized.rows||[],one=(key,fallback='')=>{const values=[...new Set(rows.map(r=>r[key]).filter(v=>v!=null&&v!==''))];return values.length===1?values[0]:fallback};
 const declarations=normalized.declarations||{},p=normalized.provenance||{};
 Object.assign(OryviaGwas.state,{requestEpoch:(OryviaGwas.state.requestEpoch||0)+1,text:p.source_text||'',map:p.map_text||'',filename:p.source_name||'workstation_adjusted_associations.tsv',format:'standard',trait:one('trait'),model:one('model'),direction:one('effect_direction','unknown'),unit:one('effect_unit'),scale:one('effect_scale','linear'),mapping:{...normalized.column_mapping},full:declarations.full_results===true,coding:declarations.effect_coding_confirmed===true,comparable:declarations.comparable_effects_confirmed===true,result:normalized,posterior:result.posterior||null,busy:false,error:'',dirty:false,delta:String(result.posterior?.config?.delta??0),mass:String(result.posterior?.config?.credible_mass??.9),...posteriorSettings(result.posterior,rows)});
 goto('gwas');
}
// Only the current tab's job identifier is stored; files and scientific data remain on the server.
const JOB_KEY='oryvia.workflow.active.v1';
const validJob=id=>typeof id==='string'&&/^[A-Za-z0-9_]{1,100}$/.test(id);
function rememberJob(id){try{if(id)window.sessionStorage.setItem(JOB_KEY,JSON.stringify({schema:1,id}));else window.sessionStorage.removeItem(JOB_KEY)}catch{/* History remains available when browser storage is disabled. */}}
function pendingJob(){try{const entry=JSON.parse(window.sessionStorage.getItem(JOB_KEY)||'null');return entry?.schema===1&&validJob(entry.id)?entry.id:null}catch{return null}}
function hasPendingJob(){return !!W.job&&!['complete','failed'].includes(W.job.status)}
function jobMarkup(){if(!W.job||!hasPendingJob()&&!W.busy)return '';return `<section class="gw-panel gw-job-state" role="status" aria-live="polite"><strong>${e(t(W.busy?'working':'resume'))} · ${e(W.job.id)}</strong>${!W.busy?`<p>${e(t('reconnectHelp'))}</p><button class="button" id="wfResume">${e(t('resume'))}</button>`:''}</section>`}
function recoverPending(){if(W.recoveryChecked)return;W.recoveryChecked=true;const id=pendingJob();if(id&&!W.busy)void resume(id)}
async function monitorJob(id,generation){
 for(;;){
  const status=await api('/api/workflow-status/'+encodeURIComponent(id));
  if(generation!==W.generation)return;
  if(status.id!==id)throw Error(t('jobMismatch'));
  W.job={...status,id};
  if(status.status==='failed'){rememberJob(null);throw Error(status.error||t('jobMissing'))}
  if(status.status==='complete'){
   const result=await api('/api/workflow-result/'+encodeURIComponent(id));
   if(generation!==W.generation)return;
   if(result.id!==id)throw Error(t('jobMismatch'));
   W.result=result;rememberJob(null);return;
  }
  if(!['queued','running'].includes(status.status))throw Error(t('jobMismatch'));
  await new Promise(resolve=>setTimeout(resolve,800));
 }
}
function interrupted(error){W.error=error.message;if(W.job&&W.job.status!=='failed'){W.job={...W.job,status:'disconnected'};rememberJob(W.job.id)}}
async function resume(id){
 if(!validJob(id))return false;
 if(W.busy){if(W.job?.id===id)return W.monitor;throw Error(t('working'))}
 const generation=++W.generation;W.recoveryChecked=true;W.busy=true;W.error='';W.job={id,status:'queued'};rememberJob(id);view();
 const task=(async()=>{try{
  const records=await api('/api/workspace-runs');if(generation!==W.generation)return;
  if(!records.runs?.some(row=>row.kind==='workflow'&&row.id===id)){W.job=null;rememberJob(null);throw Error(t('jobMissing'))}
  await monitorJob(id,generation);
 }catch(error){if(generation===W.generation)interrupted(error)}finally{if(generation===W.generation){W.busy=false;W.monitor=null;view()}}})();
 W.monitor=task;return task;
}
async function run(){
 if(window.OryviaAnalysisWorkspace&&!window.OryviaAnalysisWorkspace.requireOwner())return;
 if(W.busy||hasPendingJob()||!hasCore()||!plinkCountValid())return;
 const inputIssues=[...populationInputIssues(),...annotationParameterIssues()];if(inputIssues.length){W.error=inputIssues.join(' ');view();return}
 if(window.OryviaProject&&!window.OryviaProject.requireName())return;
 if(window.OryviaRobustness&&!window.OryviaRobustness.requireValid())return;
  const projectName=String(S.name||'').trim(),followupPlan=window.OryviaWorkflowSupplement?.snapshotPlan?.()||[];
  const generation=++W.generation;W.recoveryChecked=true;W.busy=true;W.error='';W.job=null;view();
 const task=(async()=>{try{
  const details=window.OryviaWorkflowDetails?.payloadConfig()||{},advanced=window.OryviaAdvancedWorkflow?.payloadConfig()||{};
  const job=await api('/api/workflow',{name:projectName,files:W.files,config:{...populationInputConfig(),...details,...advanced,robustness:window.OryviaRobustness?.configuration(),supplementary:window.OryviaWorkflowSupplement?.configuration()||undefined,trait_domain:W.domain,assembly_id:W.assembly||undefined,modules:[...W.modules].filter(available),effect_direction:W.direction,effect_unit:W.unit,lead_rule:W.leadRule,lead_markers:leadIds(),alpha:Number.isFinite(W.alpha)?W.alpha:undefined,autosome_count:W.count,region:{r2_threshold:Number.isFinite(W.r2)?W.r2:undefined,window_bp:Number.isSafeInteger(W.radius)?W.radius:undefined,min_pair_n:5},locale:window.OryviaI18n?.locale||'zh-Hans'}});
  if(generation!==W.generation)return;if(!validJob(job.id))throw Error(t('jobMismatch'));
  window.OryviaWorkflowSupplement?.assignPlan?.(job.id,followupPlan);
  W.job={id:job.id,status:'queued'};W.result=null;rememberJob(job.id);view();
  await monitorJob(job.id,generation);
 }catch(error){if(generation===W.generation)interrupted(error)}finally{if(generation===W.generation){W.busy=false;W.monitor=null;view()}}})();
 W.monitor=task;return task;
}
async function demo(){if(W.busy||hasPendingJob())return;if(window.OryviaProject&&!window.OryviaProject.confirmDemo(W.files.length>0||!!window.OryviaProject.name()))return;W.busy=true;W.error='';view();try{const files=[];for(const[name,role]of[['workflow_phenotype.tsv','phenotype'],['workflow_genotypes.vcf',''],['workflow_annotation.gff3','']]){const response=await fetch('/templates/'+name);if(response.ok===false)throw Error(t('fileHelp'));const text=await response.text();files.push({...await OryviaUploads.upload(new File([text],name)),role})}const inventory=(await api('/api/workflow-inspect',{files})).files;if(inventory.some(f=>f.supported===false))throw Error(t('fileHelp'));W.files=files;W.inventory=inventory;W.result=null;if(window.OryviaProject)S.name=window.OryviaProject.t('demoName');W.direction='higher';W.unit='synthetic cm';W.modules=new Set(['manhattan','qq','volcano','genes']);W.leadRule='manual';W.leadMarkers='v001';window.OryviaAdvancedWorkflow?.configureDemo()}catch(err){W.error=err.message}W.busy=false;view()}

S.traitDomain=S.traitDomain||'general';
const og=MODULES.find(m=>m.id==='og');if(og)og.key='has_og';
readyModule=m=>!!S.preview&&(!m.key||!!S.preview[m.key])&&(!m.multi||S.preview.traits>=2);
const baseQ=questionsView;questionsView=()=>{
 // Until a dataset has been inspected, capability is unknown. Visiting this
 // page can disable controls but must preserve the user's chosen modules.
 if(S.preview){for(const m of MODULES)if(!m.fixed&&!readyModule(m))S.selected.delete(m.id)}
 S.selected.add('association');baseQ();document.querySelectorAll('[data-module]').forEach(el=>{const m=MODULES.find(x=>x.id===el.dataset.module);el.disabled=!!m.fixed||!readyModule(m)});document.querySelector('.question-grid')?.insertAdjacentHTML('beforebegin',`<p class="gw-note" data-native-module-gate data-no-i18n>${t('gate')} ${t('ogHelp')}</p>`)};
const baseData=dataView;dataView=()=>{baseData();const a=document.querySelector('[data-drop="annotation"]');if(a){const h=a.querySelector('h3');h.setAttribute('data-no-i18n','');h.textContent=t('annotation');const p=a.querySelector('p');p.setAttribute('data-no-i18n','');p.textContent='hap_id · gene_id · reference_label. '+t('ogHelp')}document.querySelector('#app').insertAdjacentHTML('afterbegin',`<div class="intake-shortcuts" data-no-i18n>${['phenotype','haplotype'].map(role=>`<button class="button" data-native-intake-role="${role}" onclick="OryviaIntake.open('${role}',{target:'data'})">${window.OryviaIntake?.t(role)||role} · XLS / XLSX / CSV</button>`).join('')}</div><div class="gw-domain" data-no-i18n><label>${t('domain')}<select id="matrixDomain"><option value="general" ${S.traitDomain==='general'?'selected':''}>${t('general')}</option><option value="disease" ${S.traitDomain==='disease'?'selected':''}>${t('disease')}</option></select></label><button class="button" data-view="workflow">${t('title')} →</button></div>`);document.querySelector('#matrixDomain').onchange=ev=>{S.traitDomain=ev.target.value;W.domain=S.traitDomain;domainNav()}};
const baseApi=api;api=(path,payload)=>{if(path==='/api/run'&&payload)payload.config={...payload.config,trait_domain:S.traitDomain};return baseApi(path,payload)};
function domainNav(){document.querySelectorAll('#navigation [data-view="biological"],.navigator-tile[data-nav-target="biological"]').forEach(n=>n.hidden=S.traitDomain!=='disease');}
window.OryviaWorkflow={render:view,state:W,populationInputIssues,annotationParameterIssues,populationInputConfig,demo,translations:L,t,modelTitle,updateIdentity,hasCore,hasAnnotation,available,coreIssue,plinkCountValid,openBridge,formatLabel:fileFormatLabel,run,resume,recoverPending,hasPendingJob,posteriorSettings,storageKey:JOB_KEY};
window.addEventListener('oryvia-workflow-settings-changed',updateIdentity);
// Translate owned labels in place: rebuilding native views discards pending
// parameter edits and browser file selections that have not been uploaded yet.
function refreshNativeLanguage(){
 const annotation=document.querySelector('[data-drop="annotation"]');
 if(annotation){annotation.querySelector('h3').textContent=t('annotation');annotation.querySelector('p').textContent='hap_id · gene_id · reference_label. '+t('ogHelp')}
 document.querySelectorAll('[data-native-intake-role]').forEach(button=>{const role=button.dataset.nativeIntakeRole;if(role)button.textContent=(window.OryviaIntake?.t(role)||role)+' · XLS / XLSX / CSV'});
 const domain=document.querySelector('#matrixDomain');
 if(domain){const label=domain.parentElement;if(label.firstChild?.nodeType===3)label.firstChild.nodeValue=t('domain');for(const option of domain.options)option.textContent=t(option.value);const launch=domain.closest('.gw-domain')?.querySelector('[data-view="workflow"]');if(launch)launch.textContent=t('title')+' →'}
 const gate=document.querySelector('[data-native-module-gate]');if(gate)gate.textContent=t('gate')+' '+t('ogHelp');
}
window.addEventListener('oryvia-language-changed',()=>{if(S.view==='workflow')view();else if(S.view==='data'||S.view==='questions')refreshNativeLanguage();domainNav()});
domainNav();
})();
