/* Compare user-selected assemblies in the reference library. Uploads only begin on Run. */
(() => {
'use strict';
const langs=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const copy={
 cliRequest:['用 GenoEffects 估计效应','用 GenoEffects 估計效應','Estimate effects with GenoEffects','Estimer les effets avec GenoEffects','Estimar efectos con GenoEffects','Zenbatetsi efektuak GenoEffects erabilita','Estima els efectes amb GenoEffects'],
 cliCompatibility:[
  '使用 native.28 r3 包时，将命令中的 genoeffects 换成 oryvia-science。',
  '使用 native.28 r3 套件時，將指令中的 genoeffects 換成 oryvia-science。',
  'With the native.28 r3 archive, use oryvia-science in place of genoeffects.',
  'Avec l’archive native.28 r3, utilisez oryvia-science à la place de genoeffects.',
  'Con el archivo native.28 r3, use oryvia-science en lugar de genoeffects.',
  'Native.28 r3 artxiboagaz, erabili oryvia-science genoeffects erabili beharrean.',
  'Amb l’arxiu native.28 r3, feu servir oryvia-science en lloc de genoeffects.'
 ],
 cliHelp:["解压本次结果，把实测表型保存为同目录的 phenotypes.tsv。首列为材料编号，其余各列为带单位的性状，例如 height_cm。按编号匹配，可调整配置后运行。 β 按性状原单位估计。排序前请在 config.directions 中为各性状指定 higher 或 lower。默认为 lower；有利方向和原始 β 的正负分别报告。", "解壓本次結果，將實測表現型存為同目錄的 phenotypes.tsv。首欄為材料編號，其餘各欄標示性狀及單位，例如 height_cm。依編號配對，可調整設定後執行。 β 按性狀原單位估計。排序前請在 config.directions 中為各性狀指定 higher 或 lower。預設為 lower；有利方向與原始 β 的正負分別報告。", "Extract the result ZIP. Save measured traits as phenotypes.tsv alongside the request. Use sample IDs in the first column and trait names with units (such as height_cm) in the others. Samples match by ID. Edit the request as needed. β uses each trait’s original unit. Set config.directions for each trait to higher or lower before ranking. The default is lower. The favourable direction and the sign of the raw β are reported separately.", "Décompressez les résultats. Placez phenotypes.tsv à côté de la configuration. Indiquez les identifiants des échantillons dans la première colonne et les caractères avec leur unité (par exemple height_cm) dans les suivantes. Les identifiants servent à apparier les tables. La configuration est modifiable. β conserve l’unité du caractère. Avant le classement, précisez higher ou lower par caractère dans config.directions. La valeur par défaut est lower. Le sens favorable et le signe de β sont distincts.", "Extrae los resultados. Guarda phenotypes.tsv junto a la configuración. Usa identificadores de muestra en la primera columna y caracteres con unidad (por ejemplo height_cm) en las demás. Las tablas se emparejan por identificador. Puedes editar la configuración. β usa la unidad original del carácter. Antes de ordenar, indica higher o lower por carácter en config.directions. El valor predeterminado es lower. El sentido favorable y el signo de β se muestran por separado.", "Deskonprimitu emaitzak. Gorde phenotypes.tsv konfigurazioaren ondoan. Jarri laginaren identifikatzailea lehen zutabean eta ezaugarriak unitateekin (adibidez, height_cm) gainerakoetan. Taulak identifikatzailearen arabera lotzen dira. Konfigurazioa alda dezakezu. β jatorrizko unitatean adierazten da. Sailkatu aurretik, ezarri higher edo lower ezaugarri bakoitzerako config.directions atalean. Balio lehenetsia lower da. Aldeko noranzkoa eta jatorrizko β-ren zeinua bereizita ematen dira.", "Descomprimeix els resultats. Desa phenotypes.tsv al costat de la configuració. Posa els identificadors de mostra a la primera columna i els caràcters amb unitats (per exemple height_cm) a les altres. Les taules s’aparellen per identificador. Pots editar la configuració. β conserva la unitat original del caràcter. Abans de classificar, selecciona higher o lower per a cada caràcter a config.directions. El valor per defecte és lower. El sentit favorable i el signe de β es mostren per separat."],
 title:['比较基因组组装','比較基因組組裝','Compare genome assemblies','Comparer les assemblages','Comparar ensamblajes','Konparatu genoma-muntaketak','Compara assemblatges'],
 intro:['每行选一份组装或代表蛋白集。含多份组装的 NCBI Datasets ZIP 可以单独提交。','每行選一份組裝或代表蛋白集。含多份組裝的 NCBI Datasets ZIP 可單獨提交。','Select one assembly or representative protein set per row. A single NCBI Datasets ZIP may contain multiple assemblies.','Sélectionnez un assemblage ou un jeu de protéines par ligne. Un ZIP NCBI Datasets peut contenir plusieurs assemblages.','Elige un ensamblaje o conjunto de proteínas por fila. Un ZIP de NCBI Datasets puede incluir varios ensamblajes.','Aukeratu muntaketa edo proteina multzo bat errenkadako. NCBI Datasets ZIP bakar batek hainbat muntaketa izan ditzake.','Tria un assemblatge o conjunt de proteïnes per fila. Un ZIP de NCBI Datasets pot contenir diversos assemblatges.'],
 assembly:['组装','組裝','Assembly','Assemblage','Ensamblaje','Muntaketa','Assemblatge'],
 label:['组装名称','組裝名稱','Assembly name','Nom de l’assemblage','Nombre del ensamblaje','Muntaketaren izena','Nom de l’assemblatge'],
 taxon:['物种学名','物種學名','Species name','Nom scientifique','Nombre científico','Espeziearen izena','Nom científic'],
 format:['输入来源','輸入來源','Input source','Source des données','Fuente de datos','Datu-iturria','Font de dades'],
 pair:['基因组 FASTA 与 GFF3','基因組 FASTA 與 GFF3','Genome FASTA and GFF3','FASTA génomique et GFF3','FASTA genómico y GFF3','Genomaren FASTA eta GFF3','FASTA genòmic i GFF3'],
 gffProtein:['GFF3 与蛋白 FASTA','GFF3 與蛋白 FASTA','GFF3 and protein FASTA','GFF3 et FASTA protéique','GFF3 y FASTA proteico','GFF3 eta proteinen FASTA','GFF3 i FASTA proteic'],
 cdsLimit:['没有对应的基因组 FASTA 时，可比较蛋白；编码序列及同义差异仍需相同组装版本的 DNA。','沒有對應的基因組 FASTA 時，可比較蛋白；編碼序列及同義差異仍需相同組裝版本的 DNA。','Proteins can be compared without genome FASTA. Recovering coding DNA or synonymous differences requires the matching genome.','La comparaison des protéines est possible sans le FASTA génomique. Les séquences codantes et les différences synonymes nécessitent le génome correspondant.','Puedes comparar proteínas sin FASTA genómico. Las secuencias codificantes y diferencias sinónimas requieren el genoma correspondiente.','Proteinak genoma FASTA gabe aldera daitezke. DNA kodetzailea eta aldaketa sinonimoak aztertzeko, dagokion genoma behar da.','Pots comparar proteïnes sense FASTA genòmic. Les seqüències codificants i diferències sinònimes requereixen el genoma corresponent.'],
 genbank:['带注释的 GenBank','帶註解的 GenBank','Annotated GenBank','GenBank annoté','GenBank anotado','GenBank anotatua','GenBank anotat'],
 proteins:['蛋白序列 FASTA','蛋白序列 FASTA','Protein FASTA','FASTA protéique','FASTA de proteínas','Proteinen FASTA','FASTA de proteïnes'],
 genome:['基因组 FASTA','基因組 FASTA','Genome FASTA','FASTA génomique','FASTA genómico','Genomaren FASTA','FASTA genòmic'],
 package:['NCBI Datasets ZIP','NCBI Datasets ZIP','NCBI Datasets ZIP','ZIP NCBI Datasets','ZIP de NCBI Datasets','NCBI Datasets ZIP','ZIP de NCBI Datasets'],
 reference:['本地参考库','本機參考庫','Local reference library','Bibliothèque locale','Biblioteca de referencias local','Tokiko erreferentzia-liburutegia','Biblioteca de referències local'],
 profile:['可选核基因预测模型','可選核基因預測模型','Optional nuclear gene predictor','Modèle nucléaire facultatif','Predictor nuclear opcional','Nukleoko geneen aukerako iragarlea','Predictor nuclear opcional'],
 off:['使用现有序列与注释','使用現有序列與註解','Use supplied sequences and annotation','Utiliser les séquences et annotations fournies','Usar secuencias y anotaciones disponibles','Erabili emandako sekuentziak eta anotazioak','Usa les seqüències i anotacions proporcionades'],
 add:['添加组装','新增組裝','Add assembly','Ajouter un assemblage','Añadir ensamblaje','Gehitu muntaketa','Afegeix assemblatge'],
 remove:['移除这一行','移除這一列','Remove row','Retirer cette ligne','Quitar fila','Kendu errenkada','Elimina la fila'],
 run:['开始比较','開始比較','Compare assemblies','Comparer','Comparar','Konparatu','Compara'],
 required:['至少需要两份组装，或一个含多份组装的 NCBI ZIP。请补全已填写的行，并使用不同的组装名称。','至少需要兩份組裝，或一個含多份組裝的 NCBI ZIP。請補全已填列，並使用不同的組裝名稱。','Supply two assemblies or one multi-assembly NCBI ZIP. Complete each started row and use distinct names.','Fournissez deux assemblages ou un ZIP NCBI multiple. Complétez chaque ligne et utilisez des noms distincts.','Añade dos ensamblajes o un ZIP NCBI múltiple. Completa cada fila y usa nombres distintos.','Eman bi muntaketa edo hainbat dituen NCBI ZIP bat. Osatu hasitako errenkadak eta erabili izen desberdinak.','Afegeix dos assemblatges o un ZIP NCBI múltiple. Completa cada fila i usa noms diferents.'],
 missingRef:['选择已下载的参考包','選擇已下載的參考包','Choose a downloaded reference','Choisir une référence téléchargée','Elige una referencia descargada','Aukeratu deskargatutako erreferentzia','Tria una referència descarregada'],
 phenotype:['要估计单倍型效应，需另行提供按样本编号对齐的携带状态或剂量、表型测量与单位。组装的序列差异可先单独比较。','若要估計單倍型效應，需另行提供依樣本編號對齊的攜帶狀態或劑量、表現型測量與單位。可先比較組裝的序列差異。','To estimate haplotype effects, supply carrier status or dosage and phenotype measurements with units, linked by sample ID. Sequence comparison can run on its own.','Pour estimer les effets haplotypiques, reliez par identifiant les porteurs ou dosages aux phénotypes mesurés avec unités. Les séquences peuvent être comparées seules.','Para estimar efectos de haplotipos, vincula portadores o dosis con fenotipos y unidades por identificador de muestra. Las secuencias pueden compararse por separado.','Haplotipoen efektuak kalkulatzeko, lotu eramaile-egoera edo dosia fenotipoekin eta unitateekin, laginaren IDaren arabera. Sekuentziak bereiz konpara daitezke.','Per estimar efectes dels haplotips, vincula portadors o dosis amb fenotips i unitats segons la mostra. Les seqüències es poden comparar per separat.'],
 uploading:['上传','上傳','Uploading','Envoi','Subiendo','Igotzen','Pujant'],
 queued:['已排队','已排隊','Queued','En attente','En cola','Ilaran','En cua'],
 running:['正在比较','正在比較','Comparing','Comparaison en cours','Comparando','Konparatzen','Comparant'],
 complete:['比较完成','比較完成','Comparison complete','Comparaison terminée','Comparación completa','Konparazioa amaitu da','Comparació completada'],
 partial:['已读入，待补材料','已讀入，待補資料','Inputs read; more data needed','Données lues, compléments requis','Datos leídos; faltan materiales','Datuak irakurrita; materiala falta da','Dades llegides; falta material'],
 failed:['比较未完成','比較未完成','Comparison failed','Échec de la comparaison','No se completó la comparación','Konparazioa ez da amaitu','No s’ha completat la comparació'],
 cross_species_orthogroups:['跨物种同源基因群（orthogroup）','跨物種同源基因群（orthogroup）','Cross-species orthogroups','Orthogroupes interspécifiques','Ortogrupos entre especies','Espezieen arteko ortotaldeak','Ortogrups entre espècies'],
 assembly_homology_groups:['按组装划分的同源簇','按組裝劃分的同源簇','Homology clusters by assembly','Groupes homologues par assemblage','Grupos homólogos por ensamblaje','Muntaketaren araberako homologia-taldeak','Grups homòlegs per assemblatge'],
 group:['同源基因群（orthogroup）数','同源基因群（orthogroup）數','Orthogroups','Orthogroupes','Ortogrupos','Ortotaldeak','Ortogrups'],
 groupClusters:['同源簇数','同源簇數','Homology clusters','Groupes homologues','Grupos homólogos','Homologia-taldeak','Grups homòlegs'],
 members:['蛋白记录','蛋白紀錄','Protein records','Protéines','Registros proteicos','Proteina-erregistroak','Registres proteics'],
 needs:['需要补充','需要補充','Additional inputs','Données à compléter','Datos adicionales','Behar diren datuak','Dades addicionals'],
 download:['下载本次结果 ZIP','下載本次結果 ZIP','Download result ZIP','Télécharger le ZIP','Descargar ZIP de resultados','Deskargatu emaitzen ZIPa','Descarrega el ZIP de resultats'],
 details:['组装与注释明细','組裝與註解明細','Assembly and annotation details','Assemblages et annotations','Ensamblajes y anotaciones','Muntaketak eta anotazioak','Assemblatges i anotacions'],
 orderAudit:['检查蛋白顺序对分组的影响','檢查蛋白順序對分組的影響','Check sensitivity to protein order','Évaluer la sensibilité à l’ordre des protéines','Comprobar la sensibilidad al orden de las proteínas','Egiaztatu proteinen ordenarekiko sentikortasuna','Comprova la sensibilitat a l’ordre de les proteïnes'],
 orderHelp:['再计算一次，将每个物种的蛋白顺序反转。下载两次均同组的蛋白子组和每条蛋白的变化。','再計算一次，將每個物種的蛋白順序反轉。下載兩次均同組的蛋白子組和每條蛋白的變化。','Repeat clustering in reverse order within each species. Download the subgroups retained in both runs and changes for each protein.','Répéter le regroupement en ordre inverse dans chaque espèce. Télécharger les sous-groupes communs et les changements par protéine.','Repetir el agrupamiento en orden inverso dentro de cada especie. Descargar los subgrupos comunes y los cambios por proteína.','Errepikatu taldekatzea espezie bakoitzaren barruko ordena alderantzikatuta. Deskargatu bi analisietako azpitalde komunak eta proteina bakoitzaren aldaketak.','Repeteix l’agrupament en ordre invers dins de cada espècie. Descarrega els subgrups comuns i els canvis per proteïna.'],
 orderResult:['两次均同组的蛋白对：{shared}；同组伙伴有变化的蛋白：{changed}/{total}。','兩次均同組的蛋白對：{shared}；同組夥伴有變化的蛋白：{changed}/{total}。','Protein pairs grouped together in both runs: {shared}. Proteins with changed partners: {changed}/{total}.','Paires regroupées dans les deux analyses : {shared}. Protéines dont les partenaires ont changé : {changed}/{total}.','Pares agrupados en ambas ejecuciones: {shared}. Proteínas con cambios de compañeros: {changed}/{total}.','Bi analisietan elkartutako proteina-bikoteak: {shared}. Taldekideak aldatu zaizkien proteinak: {changed}/{total}.','Parelles agrupades en totes dues execucions: {shared}. Proteïnes amb canvis de companys: {changed}/{total}.'],
 reciprocal:['用双向最佳蛋白匹配复核同源基因群（orthogroup）','用雙向最佳蛋白匹配複核同源基因群（orthogroup）','Check orthogroups with reciprocal best protein hits','Vérifier les orthogroupes par meilleurs alignements protéiques réciproques','Comprobar los ortogrupos mediante los mejores alineamientos proteicos recíprocos','Egiaztatu ortotaldeak bi noranzkoetako proteina-pare onenekin','Comprova els ortogrups amb els millors alineaments proteics recíprocs'],
 pairsFound:['双向唯一最佳匹配 {pairs} 对；另有 {ties} 组查询出现并列最佳。','雙向唯一最佳匹配 {pairs} 對；另有 {ties} 組查詢出現並列最佳。','Unique reciprocal pairs: {pairs}. Query–assembly comparisons with tied best hits: {ties}.','Paires réciproques uniques : {pairs}. Comparaisons requête–assemblage avec ex æquo : {ties}.','Pares recíprocos únicos: {pairs}. Comparaciones consulta–ensamblaje con empates: {ties}.','Bi noranzkoetako pare bakarrak: {pairs}. Emaitza onenean berdinketa izan duten kontsulta-muntaketak: {ties}.','Parelles recíproques úniques: {pairs}. Comparacions consulta–assemblatge amb empats: {ties}.'],
 pairsFailed:['双向蛋白匹配未完成。请在本次输入与运行详情中查看原因。','雙向蛋白匹配未完成。請在本次輸入與執行詳情中查看原因。','Reciprocal protein matching failed. See the run details for the cause.','La recherche réciproque a échoué. Consultez les détails de l’analyse.','La comparación recíproca falló. Consulta los detalles de la ejecución.','Bi noranzkoetako bilaketak huts egin du. Ikusi exekuzioaren xehetasunak.','La comparació recíproca ha fallat. Consulteu els detalls de l’execució.'],
 pairsNeed:['双向蛋白匹配需要至少两份含可比较蛋白的组装。','雙向蛋白匹配需要至少兩份含可比較蛋白的組裝。','Reciprocal matching needs comparable proteins from at least two assemblies.','La recherche réciproque requiert des protéines comparables dans au moins deux assemblages.','La comparación recíproca requiere proteínas comparables de al menos dos ensamblajes.','Bi noranzkoetako bilaketarako gutxienez bi muntaketako proteina konparagarriak behar dira.','La comparació recíproca requereix proteïnes comparables d’almenys dos assemblatges.'],
 reciprocalInfo:['在组装间寻找彼此唯一最佳的蛋白匹配。并列命中单列，可与同源基因群（orthogroup）对照。','在組裝間尋找彼此唯一最佳的蛋白匹配。並列命中單列，可與同源基因群（orthogroup）對照。','Find proteins in different assemblies that are each other’s unique best hit. Tied hits are listed separately for comparison with the orthogroups.','Recherchez entre assemblages les protéines qui sont le meilleur alignement unique l’une de l’autre. Les ex æquo sont listés séparément pour la comparaison avec les orthogroupes.','Busca entre ensamblajes proteínas que sean la mejor coincidencia única una de otra. Los empates se listan por separado para compararlos con los ortogrupos.','Bilatu muntaketa desberdinetan bi noranzkoetan onen bakarrak diren proteina-pareak. Berdinketak bereiz ageri dira, ortotaldeekin alderatzeko.','Cerca entre assemblatges proteïnes que siguin la millor coincidència única l’una de l’altra. Els empats es llisten per separat per comparar-los amb els ortogrups.'],
 derive:['从组装生成携带表（可选）','從組裝產生攜帶表（選用）','Derive a carrier table from assemblies (optional)','Dériver une table de porteurs (facultatif)','Derivar una tabla de portadores (opcional)','Sortu eramaileen taula muntaketetatik (aukerakoa)','Deriva una taula de portadors (opcional)'],
 declaration:['我确认每份组装代表同一物种的一个单倍体或已证实纯合的材料，生成 0/1 携带表。','我確認每份組裝代表同一物種的一個單倍體或已證實純合的材料，產生 0/1 攜帶表。','Generate a 0/1 table. I confirm each assembly represents one haploid or verified homozygous sample of the same species.','Produire une table 0/1. Je confirme que chaque assemblage représente un échantillon haploïde ou homozygote confirmé de la même espèce.','Generar una tabla 0/1. Confirmo que cada ensamblaje representa una muestra haploide u homocigota verificada de la misma especie.','Sortu 0/1 taula. Muntaketa bakoitza espezie bereko lagin haploide edo homozigoto egiaztatu bati dagokiola baieztatzen dut.','Genera una taula 0/1. Confirmo que cada assemblatge correspon a una mostra haploide o homozigota verificada de la mateixa espècie.'],
 useCarrier:['在效应分析中使用此携带表','在效應分析中使用此攜帶表','Use these carriers for effect analysis','Analyser les effets avec cette matrice','Usar esta matriz para analizar efectos','Erabili eramaile-matrize hau efektuak aztertzeko','Analitza els efectes amb aquesta matriu'],
 replaceCarrier:['替换当前输入中的携带表和对应注释？','取代目前輸入中的攜帶表與註解？','Replace the current carrier matrix and its annotations?','Remplacer la matrice actuelle et ses annotations ?','¿Reemplazar la matriz actual y sus anotaciones?','Ordeztu uneko matrizea eta haren anotazioak?','Voleu substituir la matriu actual i les anotacions?'],
 carrierBusy:['请等当前分析完成后再载入携带表。','請等目前的分析完成後再載入攜帶表。','Load the carriers after the current analysis finishes.','Attendez la fin de l’analyse en cours.','Espere a que termine el análisis actual.','Itxaron uneko analisia amaitu arte.','Espereu que acabi l’anàlisi actual.'],
 carrierReadError:['未能读取这次比较的携带表和注释。可从本页下载后核对。','無法讀取此比較的攜帶表和註解。可從本頁下載檢查。','Could not read the carrier matrix and annotations. Download them here to inspect.','Lecture impossible. Téléchargez la matrice et les annotations pour les vérifier.','No se han podido leer la matriz y las anotaciones. Descárguelas para revisarlas.','Ezin izan dira matrizea eta anotazioak irakurri. Deskargatu hemen egiaztatzeko.','No s’han pogut llegir la matriu i les anotacions. Baixeu-les per revisar-les.'],
 deriveInfo:['相位未知或杂合的一致序列请保留此项未勾选。材料编号取组装名称，多组装包取各自的 accession。导出携带表后补充实测表型；编号不一致时再提供映射。NA 表示无法判定，不能改为 0。','相位未知或雜合的一致序列請保持未勾選。材料編號取組裝名稱，多組裝包取各自的 accession。匯出攜帶表後補充實測表現型；編號不同時再提供對照。NA 表示無法判定，不能改為 0。','Leave unchecked for unphased or heterozygous consensus sequences. Sample IDs use the assembly name or each accession in multi-assembly packages. Add measured phenotypes after export and map IDs only when they differ. NA means unresolved and must stay distinct from 0.','Laisser décoché pour des consensus non phasés ou hétérozygotes. Les identifiants proviennent du nom de l’assemblage ou de chaque accession d’un paquet multiple. Ajouter les phénotypes mesurés après export et une correspondance si les identifiants diffèrent. NA signifie indéterminé, distinct de 0.','Déjalo sin marcar para consensos sin fase o heterocigotos. Los identificadores proceden del nombre del ensamblaje o de cada accesión de un paquete múltiple. Añade fenotipos medidos tras exportar y mapea los identificadores solo si difieren. NA indica indeterminado, distinto de 0.','Utzi markatu gabe faserik gabeko edo heterozigotoen adostasun-sekuentzietan. Laginaren IDa muntaketaren izena edo pakete anitzeko bakoitzaren atzipen-kodea da. Esportatu ondoren, gehitu neurtutako fenotipoak; lotu IDak desberdinak badira. NA zehaztu gabea da eta 0tik bereizi behar da.','Deixa-ho desmarcat per als consensos sense fase o heterozigots. Els identificadors provenen del nom de l’assemblatge o de cada accessió d’un paquet múltiple. Afegeix fenotips mesurats després d’exportar i vincula els identificadors només si difereixen. NA és indeterminat i diferent de 0.'],
 derived:['携带表已生成，可使用其中的材料编号匹配实测表型。','攜帶表已產生，可使用其中的材料編號配對實測表現型。','Carrier table generated. Match measured phenotypes to its sample IDs.','Table de porteurs générée. Reliez les phénotypes mesurés aux identifiants.','Tabla de portadores generada. Vincula los fenotipos medidos por identificador.','Eramaileen taula sortuta. Lotu neurtutako fenotipoak laginen IDen arabera.','Taula de portadors generada. Vincula els fenotips mesurats pels identificadors.'],
 notDerived:['本次没有可导出的携带型。需在同一物种的不同材料中比较可区分的完整编码序列，并排除拷贝数歧义。','本次沒有可匯出的攜帶型。需在同一物種的不同材料中比較可區分的完整編碼序列，並排除拷貝數歧義。','No carrier matrix was produced. Check that distinct samples of the same species have complete, distinguishable coding sequences and unambiguous copy number.','Aucune matrice produite. Vérifiez les séquences codantes complètes, leurs différences et le nombre de copies dans des échantillons distincts de la même espèce.','No se generó una matriz. Comprueba que distintas muestras de la misma especie tengan secuencias codificantes completas y distinguibles y un número de copias inequívoco.','Ez da matrizerik sortu. Egiaztatu espezie bereko lagin desberdinek sekuentzia kodetzaile oso eta bereizgarriak eta kopia-kopuru argia dituztela.','No s’ha generat cap matriu. Comproveu les seqüències codificants completes i diferenciables i el nombre de còpies en mostres diferents de la mateixa espècie.'],
 measured:['估计效应时，请用材料编号匹配实测表型和单位。','估計效應時，請用材料編號配對實測表現型和單位。','Match measured phenotypes and units by sample ID to estimate effects.','Pour estimer les effets, reliez les phénotypes mesurés et leurs unités par identifiant.','Vincula los fenotipos medidos y sus unidades por identificador para estimar efectos.','Efektuak kalkulatzeko, lotu neurtutako fenotipoak eta unitateak laginaren IDaren arabera.','Relacioneu els fenotips mesurats i les unitats per identificador per estimar els efectes.'],
 clearFile:['移除文件','移除檔案','Remove file','Retirer le fichier','Quitar el archivo','Kendu fitxategia','Treu el fitxer'],
 pick:['选择文件','選擇檔案','Choose file','Choisir un fichier','Elegir archivo','Aukeratu fitxategia','Tria un fitxer'],
 previous:['最近一次运行','最近一次執行','Most recent run','Dernière exécution','Última ejecución','Azken exekuzioa','Darrera execució'],
 extraProtein:['独立蛋白 FASTA（可选）','獨立蛋白 FASTA（選用）','Independent protein FASTA (optional)','FASTA protéique indépendant (facultatif)','FASTA proteico independiente (opcional)','Proteinen FASTA independentea (aukerakoa)','FASTA proteic independent (opcional)'],
 compatible:['核对蛋白和注释的版本','核對蛋白和註解的版本','Check protein and annotation versions','Vérifier les versions des protéines et annotations','Comprueba las versiones de proteínas y anotaciones','Egiaztatu proteinen eta anotazioen bertsioak','Comprova les versions proteiques i d’anotació'],
 needCDS:['请补充与组装版本匹配的编码区注释或蛋白序列；裸核基因组也可选择匹配的预测模型。','請補充與組裝版本相符的編碼區註解或蛋白序列；裸核基因組亦可選相符的預測模型。','Supply matching coding annotations or proteins; a bare nuclear genome can also use a matching predictor.','Fournir les annotations codantes ou protéines correspondantes, ou un modèle adapté pour un génome nucléaire nu.','Añade anotaciones codificantes o proteínas compatibles; un genoma nuclear sin anotar también admite un predictor adecuado.','Eman bat datozen anotazio kodetzaileak edo proteinak; genoma nuklear hutserako iragarle egoki bat ere erabil daiteke.','Afegeix anotacions codificants o proteïnes compatibles; un genoma nuclear sense anotar també admet un predictor adequat.'],
 needGenome:['请补充同一组装版本的基因组 FASTA 并核对序列编号。','請補充同一組裝版本的基因組 FASTA 並核對序列編號。','Supply genome FASTA from the same build and check sequence identifiers.','Fournir le FASTA du même assemblage et vérifier les identifiants.','Añade el FASTA del mismo ensamblaje y verifica los identificadores.','Gehitu muntaketa bereko FASTA eta egiaztatu sekuentzien IDak.','Afegeix el FASTA del mateix assemblatge i verifica els identificadors.'],
 needOrganelle:['细胞器序列需要对应的细胞器注释。','胞器序列需要相應的胞器註解。','Organelle sequences require matching organelle annotations.','Les séquences d’organites nécessitent leurs propres annotations.','Las secuencias de orgánulos requieren sus anotaciones.','Organuluen sekuentziek beren anotazioak behar dituzte.','Les seqüències d’orgànuls requereixen anotacions pròpies.'],
 needProfile:['请选与物种匹配的核基因预测模型，或提供原有注释。','請選與物種相符的核基因預測模型，或提供已有註解。','Select a species-matched nuclear prediction profile or provide annotation.','Choisir un modèle adapté à l’espèce ou fournir une annotation.','Elige un modelo nuclear adecuado para la especie o añade la anotación.','Aukeratu espezieari dagokion eredu nuklearra edo eman anotazioak.','Tria un model nuclear adient per a l’espècie o afegeix l’anotació.'],
 predicted:['预测的核基因编码区','預測的核基因編碼區','Predicted nuclear CDS','CDS nucléaires prédits','CDS nucleares predichas','Nukleoko CDS iragarriak','CDS nuclears predites'],
 effect:['打开单倍型效应分析','開啟單倍型效應分析','Open haplotype effect analysis','Ouvrir l’analyse des effets haplotypiques','Abrir el análisis de efectos de haplotipos','Ireki haplotipoen efektuen analisia','Obre l’anàlisi dels efectes dels haplotips'],
 included:['参与比较的组装','參與比較的組裝','Assemblies compared','Assemblages comparés','Ensamblajes comparados','Alderatutako muntaketak','Assemblatges comparats'],
 check:['查看任务状态','查看任務狀態','Check job status','Vérifier l’état','Consultar estado','Begiratu egoera','Consulta l’estat'],
};
const t=k=>copy[k]?.[Math.max(0,langs.indexOf(window.OryviaI18n?.locale))]||k;
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const button=(label,fn)=>{const b=node('button',label);b.type='button';b.className='button';b.onclick=fn;return b;};
const row=()=>({label:'',taxon:'',type:'pair',profile:'',ref:'',files:{},ids:{}});
const state={rows:[row(),row()],busy:false,job:null,result:null,error:'',stage:'',upload:'',local:[],derive:false,deriveOpen:false,reciprocal:false,auditOrder:false};
const jobKey='oryvia-assembly-comparison-v1';
function rememberJob(id){
 try{if(id)sessionStorage.setItem(jobKey,id);else sessionStorage.removeItem(jobKey);}catch{}
}
function restoreJob(){
 let id;try{id=sessionStorage.getItem(jobKey);}catch{return;}
 if(!id||!/^[A-Za-z0-9_]{1,100}$/.test(id))return;
 state.job={id,status:'queued',status_url:'/api/genome-comparison-status/'+id,result_url:'/api/genome-comparison-result/'+id};
}
restoreJob();
const types=['pair','gffProtein','genbank','proteins','package','genome','reference'];
const roles={pair:['genome','gff3'],gffProtein:['gff3','proteins'],genbank:['genbank'],proteins:['proteins'],genome:['genome'],package:['package'],reference:[]};
const availableRoles=kind=>['pair','genbank','genome'].includes(kind)?[...roles[kind],'proteins']:roles[kind];
const accept={genome:'.fa,.fna,.fasta,.gz',gff3:'.gff,.gff3,.gz',genbank:'.gb,.gbk,.gbff,.genbank,.gz',proteins:'.fa,.faa,.fasta,.gz',package:'.zip'};
function field(name,control){const l=node('label',name);l.append(control);return l;}
function select(options,current,change){const s=node('select');for(const [v,name] of options){const o=node('option',name);o.value=v;s.append(o);}s.value=current;s.onchange=()=>change(s.value);return s;}
function filled(r){return !!(r.label.trim()||r.taxon.trim()||r.ref||r.profile||Object.keys(r.files).length);}
function valid(rows){return rows.length>0&&(rows.length>=2||['package','reference'].includes(rows[0].type))&&rows.every(r=>r.type==='reference'?!!r.ref:roles[r.type].every(k=>!!r.files[k]))&&new Set(rows.map((r,i)=>r.label.trim()||'assembly-'+(i+1))).size===rows.length;}
function invalidateDerivation(){state.derive=false;const field=rendering()?.querySelector('[data-derive-carriers]');if(field)field.checked=false;}
function rendering(){return document.querySelector('#referenceComparisonForm');}
function message(){
 const n=rendering()?.querySelector('[data-comparison-status]');if(n)n.textContent=(state.error&&t(state.error))||((state.stage?t(state.stage):'')+(state.upload?' · '+state.upload:''));
}
function rowView(r,index){
 const box=node('fieldset');box.dataset.assemblyRow=String(index);box.disabled=state.busy;
 box.append(node('legend',t('assembly')+' '+(index+1)));
 const grid=node('div');grid.className='gc-grid';
 const label=node('input');label.type='text';label.value=r.label;label.placeholder='assembly-'+(index+1);label.maxLength=120;label.dataset.assemblyLabel='';label.oninput=()=>{r.label=label.value;invalidateDerivation();};
 const taxon=node('input');taxon.type='text';taxon.value=r.taxon;taxon.placeholder='Oryza sativa';taxon.maxLength=120;taxon.dataset.assemblyTaxon='';taxon.oninput=()=>{r.taxon=taxon.value;invalidateDerivation();};
 const type=select(types.map(k=>[k,t(k)]),r.type,v=>{invalidateDerivation();r.type=v;for(const key of Object.keys(r.files))if(!availableRoles(v).includes(key)){delete r.files[key];delete r.ids[key];}r.profile='';r.ref='';mount();});type.dataset.assemblyType='';
 grid.append(field(t('label'),label),field(t('taxon'),taxon),field(t('format'),type));
 if(r.type==='reference'){
  const options=state.local.map(v=>[v.id,[v.accession,v.official_metadata?.organism||v.assembly?.organism_name].filter(Boolean).join(' · ')||v.id]);
  const refs=select([['',t('missingRef')],...options],r.ref,id=>{r.ref=id;invalidateDerivation();});refs.dataset.assemblyReference='';grid.append(field(t('reference'),refs));
 }
 for(const role of availableRoles(r.type)){
  const f=node('input');f.type='file';f.accept=accept[role];f.dataset.role=role;
  const attachment=node('div');attachment.className='gc-file';
  const filename=node('small',r.files[role]?.name||'');
  const clear=button(t('clearFile'),()=>{
   delete r.files[role];delete r.ids[role];f.value='';filename.textContent='';clear.hidden=true;invalidateDerivation();f.focus();
  });
  clear.dataset.clearRole=role;clear.className='gc-clear-file';clear.hidden=!r.files[role];
  const showName=()=>{filename.textContent=r.files[role].name;clear.setAttribute('aria-label',t('clearFile')+' '+r.files[role].name);clear.hidden=false;};
  if(r.files[role])showName();
  f.onchange=()=>{if(!f.files[0])return;invalidateDerivation();r.files[role]=f.files[0];delete r.ids[role];showName();};
  const picker=node('span',t('pick'));picker.className='gc-picker';picker.append(f);const label=field(!roles[r.type].includes(role)?t('extraProtein'):role==='gff3'?'GFF3':t(role),picker);label.append(filename);attachment.append(label,clear);grid.append(attachment);
 }
 if(['genome','package','reference'].includes(r.type)){
  const profile=select([['',t('off')],['arabidopsis','Arabidopsis thaliana'],['rice','Oryza sativa'],['maize','Zea mays']],r.profile,v=>{r.profile=v;invalidateDerivation();});
  profile.dataset.assemblyProfile='';grid.append(field(t('profile'),profile));
 }
 const remove=button(t('remove'),()=>{invalidateDerivation();state.rows.splice(index,1);if(!state.rows.length)state.rows.push(row());mount();});remove.className='gc-remove';
 box.append(grid);if(r.type==='gffProtein')box.append(node('p',t('cdsLimit')));box.append(remove);return box;
}
function needText(v){
 const text=String(v);const pairs=[[/organelle/i,'needOrganelle'],[/profile does not match/i,'needProfile'],[/protein versions|disagree|supplemental protein/i,'compatible'],[/matching genom|identifiers are absent/i,'needGenome'],[/coding annotations|no usable coding|no coding features|coordinate annotations|genome sequence was read/i,'needCDS']];
 const match=pairs.find(([pattern])=>pattern.test(text));return match?t(match[1]):text;
}
async function openCarriers(result,matrix,control){
 const active=()=>S.busy||['queued','running'].includes(S.job?.status);
 if(active()){toast(t('carrierBusy'));return;}
 const old=S.files,previousHap=old.haplotype,previousAnnotation=old.annotation,project=S.name,dataset=S.dataset;
 if((previousHap||previousAnnotation)&&!window.confirm(t('replaceCarrier')))return;
 control.disabled=true;
 try{
  const load=async file=>{
   const response=await fetch('/api/genome-comparison-file/'+encodeURIComponent(result.id)+'/'+encodeURIComponent(file));
   if(!response.ok||Number(response.headers.get('content-length'))>65*1024*1024)throw Error();
   const blob=await response.blob();if(blob.size>65*1024*1024)throw Error();
   return {filename:file,text:await blob.text()};
  };
  const [haplotype,annotation]=await Promise.all([load(matrix.file),load(matrix.marker_file)]);
  if(!haplotype.text.startsWith('sample_id\t')||!annotation.text.startsWith('hap_id\t'))throw Error();
  if(!control.isConnected||state.result?.id!==result.id||S.files!==old||S.name!==project||S.dataset!==dataset||old.haplotype!==previousHap||old.annotation!==previousAnnotation)return;
  if(active()){toast(t('carrierBusy'));return;}
  Object.assign(S.files,{haplotype,annotation});
  Object.assign(S.options,{hap_encoding:'binary',haplotype_orientation:'samples_rows'});
  S.dataset=null;S.preview=null;window.OryviaDirectionReview?.reset();goto('data');
 }catch{toast(t('carrierReadError'));}finally{control.disabled=false;}
}
function resultView(result){
 const section=node('section');section.className='gc-results';section.dataset.comparisonResult=result.execution_status;
 section.append(node('h3',t(result.execution_status)),node('small',t('previous')+' · '+result.id));
 if(result.scope&&result.scope!=='preparation')section.append(node('p',t(result.scope)+' · '+t(result.scope==='assembly_homology_groups'?'groupClusters':'group')+' '+result.group_count+' · '+t('members')+' '+result.member_count));
 if(result.scope!=='preparation'&&result.included_assemblies?.length)section.append(node('p',t('included')+' · '+result.included_assemblies.join(', ')));
 if(result.needs?.length){section.append(node('h4',t('needs')));const ul=node('ul');for(const a of result.needs){for(const msg of a.requirements||[])ul.append(node('li',a.assembly+' · '+needText(msg)));}section.append(ul);}
 const detail=node('details');detail.append(node('summary',t('details')));const list=node('ul');
 const names={genbank:'genbank',gff3_with_matching_genome:'pair',protein_records:'proteins',genome_without_CDS:'genome',predicted_nuclear_CDS:'predicted'};
 for(const a of result.assemblies||[]){
   const item=node('li',[a.assembly,a.species||a.organism,t('members')+' '+a.proteins,names[a.summary?.annotation_source]&&t(names[a.summary.annotation_source])].filter(Boolean).join(' · '));
   if(a.needs?.length){const notes=node('ul');for(const msg of a.needs)notes.append(node('li',needText(msg)));item.append(notes);}list.append(item);
 }
 detail.append(list);section.append(detail);
 const audit=result.order_sensitivity;
 if(audit)section.append(node('p',t('orderResult').replace('{shared}',audit.shared_pairs).replace('{changed}',audit.changed_co_members).replace('{total}',audit.members)));
 const hits=result.reciprocal_protein_search;
 if(hits&&['complete','search_failed','insufficient_assemblies'].includes(hits.status)){
  const outcome=hits.status==='complete'?t('pairsFound').replace('{pairs}',String(hits.pairs)).replace('{ties}',String(hits.tied_query_assembly_groups)):t(hits.status==='search_failed'?'pairsFailed':'pairsNeed');
  const line=node('p',outcome);line.dataset.reciprocalOutcome=hits.status;section.append(line);
 }
 const carrier=result.carrier_export;
 if(carrier&&['generated','no_eligible_calls'].includes(carrier.status)){
  const files=new Set(result.files||[]);
  const matrices=(carrier.matrices||[]).filter(m=>m.file&&files.has(m.file)&&m.marker_file&&files.has(m.marker_file));
  const notice=node('p',matrices.length?t('derived'):t('notDerived'));notice.dataset.carrierOutcome=matrices.length?'generated':'no_eligible_calls';
  section.append(notice);
  for(const matrix of matrices){
   const control=button(t('useCarrier')+' · '+matrix.species,()=>openCarriers(result,matrix,control));
   control.dataset.useCarrier=matrix.file;section.append(control);
   if(matrix.effects_request&&files.has(matrix.effects_request)&&/^effects_request_[1-9]\d*\.json$/.test(matrix.effects_request)){
    const instructions=node('details');instructions.dataset.cliHandoff=matrix.effects_request;
     instructions.append(node('summary',t('cliRequest')+' · '+matrix.species),node('p',t('cliHelp')),node('p',t('cliCompatibility')));
     const invocation='genoeffects effects --request '+matrix.effects_request;
     const command=node('pre');command.append(node('code',invocation+' --validate\n'+invocation+' --output effects_'+matrix.effects_request.match(/\d+/)[0]));
    instructions.append(command);section.append(instructions);
   }
  }
 }
 if(result.download_url){const a=node('a',t('download'));a.href=result.download_url;a.download='';a.dataset.comparisonBundle='';section.append(a);}
 if(result.files?.length){const links=node('ul');for(const file of result.files){if(typeof file!=='string')continue;const li=node('li'),a=node('a',file);a.href='/api/genome-comparison-file/'+encodeURIComponent(result.id)+'/'+file.split('/').map(encodeURIComponent).join('/');a.download=file.split('/').pop();li.append(a);links.append(li);}if(links.children.length)section.append(links);}
 return section;
}
let comparisonMode=sessionStorage.getItem('oryvia-comparison-view')==='trees'?'trees':'assemblies';
function modePicker(host){
 const nav=node('div');nav.className='gc-actions';nav.setAttribute('role','group');nav.setAttribute('aria-label',t('title'));
 const modes=[['assemblies',t('title')],['trees',window.OryviaTreeSupport.title()]];
 for(const [mode,label] of modes){
   const control=button(label,()=>{comparisonMode=mode;sessionStorage.setItem('oryvia-comparison-view',mode);mount();rendering()?.querySelector('[data-comparison-mode="'+mode+'"]')?.focus();});
   control.dataset.comparisonMode=mode;control.setAttribute('aria-pressed',String(comparisonMode===mode));
   control.classList.toggle('primary',comparisonMode===mode);
   control.disabled=state.busy;nav.append(control);
 }
 host.prepend(nav);
}
function mount(local){if(Array.isArray(local))state.local=local;const host=rendering();if(!host)return;
 host.className='genome-comparison-form';
 if(window.OryviaTreeSupport && comparisonMode==='trees'){
   const content=node('div');content.dataset.orthologyPage='';host.replaceChildren(content);modePicker(host);window.OryviaTreeSupport.mount(content);return;
 }
 host.replaceChildren(node('h2',t('title')),node('p',t('intro')));const form=node('form');form.dataset.comparisonForm='';
 for(const [index,r] of state.rows.entries())form.append(rowView(r,index));
 const bar=node('div');bar.className='gc-actions';const add=button(t('add'),()=>{invalidateDerivation();state.rows.push(row());mount();rendering()?.querySelector('fieldset:last-of-type [data-assembly-label]')?.focus();});add.disabled=state.busy;add.dataset.addAssembly='';
 const go=node('button',t('run'));go.type='submit';go.className='button primary';go.disabled=state.busy;go.dataset.comparisonRun='';bar.append(add,go);
 if(state.job&&!state.busy&&!state.result){const check=button(t('check'),resume);check.dataset.comparisonResume='';bar.append(check);}
 const settings=node('details');settings.className='gc-derive';settings.open=state.deriveOpen;settings.ontoggle=()=>{if(settings.isConnected)state.deriveOpen=settings.open;};
 const summary=node('summary',t('derive'));const choice=node('label');const tick=node('input');tick.type='checkbox';tick.checked=state.derive;tick.disabled=state.busy;tick.dataset.deriveCarriers='';tick.onchange=()=>state.derive=tick.checked;
 choice.append(tick,node('span',t('declaration')));settings.append(summary,choice,node('p',t('deriveInfo')));const reciprocal=node('div');reciprocal.className='gc-protein-check';
 const proteinLabel=node('label');const proteinToggle=node('input');proteinToggle.type='checkbox';proteinToggle.checked=state.reciprocal;proteinToggle.disabled=state.busy;
 proteinToggle.dataset.reciprocalProteins='';proteinToggle.onchange=()=>{state.reciprocal=proteinToggle.checked;};
 const proteinHelp=node('small',t('reciprocalInfo'));proteinHelp.id='comparisonReciprocalHelp';proteinToggle.setAttribute('aria-describedby',proteinHelp.id);
 proteinLabel.append(proteinToggle,node('span',t('reciprocal')));reciprocal.append(proteinLabel,proteinHelp);
 const order=node('div');order.className='gc-protein-check';
 const orderLabel=node('label'),orderToggle=node('input'),orderHelp=node('small',t('orderHelp'));
 orderToggle.type='checkbox';orderToggle.checked=state.auditOrder;orderToggle.disabled=state.busy;
 orderToggle.dataset.auditOrder='';orderToggle.onchange=()=>{state.auditOrder=orderToggle.checked;};
 orderHelp.id='comparisonOrderHelp';orderToggle.setAttribute('aria-describedby',orderHelp.id);
 orderLabel.append(orderToggle,node('span',t('orderAudit')));order.append(orderLabel,orderHelp);
 form.append(settings,reciprocal,order,bar);form.onsubmit=e=>{e.preventDefault();run();};host.append(form);
 if(window.OryviaTreeSupport)modePicker(host);
 const status=node('p');status.setAttribute('role','status');status.dataset.comparisonStatus='';host.append(status);message();
 if(state.result)host.append(resultView(state.result));
 host.append(node('p',t(state.result?.carrier_export?.status==='generated'?'measured':'phenotype')),button(t('effect'),()=>goto('data')));
}
async function watch(){
 let item=state.job;
 while(['queued','running'].includes(item.status)){state.stage=item.status;message();await new Promise(r=>setTimeout(r,600));item=await api(state.job.status_url);}
 if(!['complete','partial'].includes(item.status))throw Error(item.error||t('failed'));
 const result=await api(state.job.result_url);state.result=result;state.stage=result.execution_status;
}
async function resume(){if(state.busy)return;state.busy=true;state.error='';mount();try{await watch();}catch(e){state.error=e.message;}finally{state.busy=false;mount();}}
async function run(){
 if(state.busy)return;const rows=state.rows.filter(filled);if(!valid(rows)){state.error='required';message();return;}
 state.busy=true;state.error='';state.result=null;state.job=null;state.stage='uploading';state.upload='';mount();
 try{
   const assemblies=[];
   for(const r of rows){
     const assembly={label:r.label.trim(),taxon:r.taxon.trim()};
     if(r.profile)assembly.profile=r.profile;
     if(r.type==='reference')assembly.reference_id=r.ref;
     else{assembly.files={};for(const role of availableRoles(r.type)){
       const file=r.files[role];if(!file)continue;if(!r.ids[role]){
          const uploaded=await OryviaUploads.upload(file,(n,size)=>{state.upload=file.name+' '+Math.floor(100*n/(size||1))+'%';message();});
          if(typeof uploaded?.upload_id!=='string'||!uploaded.upload_id)throw Error(t('failed'));r.ids[role]=uploaded.upload_id;
       }
       assembly.files[role]=r.ids[role];
     }}assemblies.push(assembly);
   }
   state.upload='';const payload={assemblies};if(state.auditOrder)payload.audit_order=true;if(state.derive)payload.derive_carriers=true;if(state.reciprocal)payload.reciprocal_protein_search=true;state.job=await api('/api/genome-comparison',payload);rememberJob(state.job.id);await watch();
 }catch(error){state.error=error.message||t('failed');}
 finally{state.busy=false;state.upload='';mount();}
}
function restoreSaved(result){
 comparisonMode=['orthology_tree_support','orthology_sequence_evidence','orthology_alignment_evidence'].includes(result.scope)?'trees':'assemblies';
 sessionStorage.setItem('oryvia-comparison-view',comparisonMode);
 if(comparisonMode==='trees'){window.OryviaTreeSupport.restoreSaved(result);return;}
 state.error='';state.job={id:result.id,status:result.execution_status};state.result=result;state.stage=result.execution_status;rememberJob(result.id);
}
window.OryviaGenomeComparison={mount,restoreSaved,isBusy:()=>state.busy||Boolean(window.OryviaTreeSupport?.isBusy())};
})();
