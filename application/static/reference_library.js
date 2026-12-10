/* Exact-version NCBI reference selection. No analysis starts in this module. */
(() => {
'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const rows={
comparison:["组装比较与基因树", "組裝比較與基因樹", "Assemblies and gene trees", "Assemblages et arbres de gènes", "Ensamblajes y árboles génicos", "Muntaketak eta gene-zuhaitzak", "Assemblatges i arbres gènics"],
title:(globalThis.OryviaRoutes?.names('reference-library')||[]),
intro:['检索 NCBI，选择具体组装版本及注释文件，也可导入已下载的 ZIP。','檢索 NCBI，選擇特定組裝版本及註解檔案，亦可匯入已下載的 ZIP。','Search NCBI, select an assembly version and annotation files, or import a downloaded ZIP.','Rechercher dans NCBI, choisir une version et ses annotations, ou importer un ZIP téléchargé.','Busca en NCBI, elige una versión y sus anotaciones, o importa un ZIP descargado.','Bilatu NCBIn, aukeratu muntaketa-bertsioa eta anotazinoak, edo inportau deskargautako ZIPa.','Cerca a NCBI, tria una versió i les anotacions, o importa un ZIP descarregat.'],
scope:['参考基因组用于坐标与基因注释；样本的基因型和表型需另行导入。','參考基因體用於座標及基因註解；樣本的基因型及表現型須另行匯入。','A reference supplies coordinates and gene annotation. Import sample genotypes and phenotypes separately.','La référence fournit les coordonnées et les annotations. Importer séparément les génotypes et phénotypes des échantillons.','La referencia aporta coordenadas y anotaciones. Los genotipos y fenotipos de las muestras se importan aparte.','Erreferentziak koordenatuak eta gene-anotazinoak emoten ditu. Inportau laginen genotipoak eta fenotipoak bereizita.','La referència aporta coordenades i anotacions. Importa per separat els genotips i fenotips de les mostres.'],
comparisonScope:["用组装比较同源基因，或直接提交四条已比对的 DNA 估计基因对的序列证据。已有基因树抽样或拓扑似然表也可单独分析。", "可比較組裝中的同源基因，或提交四條已比對的 DNA、後驗基因樹或拓撲概似表分析基因對。", "Compare homologs across assemblies, or use four aligned DNA sequences to assess a gene pair. Posterior tree draws and topology likelihood tables have their own inputs.", "Comparez des gènes homologues entre assemblages, ou étudiez une paire avec quatre séquences d’ADN alignées, des arbres a posteriori ou une table de vraisemblances.", "Compara genes homólogos entre ensamblajes o analiza pares a partir de cuatro secuencias de ADN alineadas, árboles posteriores o una tabla de verosimilitudes.", "Konparatu gene homologoak muntaketetan, edo aztertu pareak lau DNA-sekuentzia lerrokatu, zuhaitz posterior edo egiantz-taula batekin.", "Compara gens homòlegs entre assemblatges o analitza parells a partir de quatre seqüències de DNA alineades, arbres posteriors o una taula de versemblances."],
catalog:['NCBI 目录','NCBI 目錄','NCBI catalogue','Catalogue NCBI','Catálogo NCBI','NCBI katalogoa','Catàleg NCBI'],
local:['本地参考库','本機參考庫','Local library','Bibliothèque locale','Biblioteca local','Tokiko liburutegia','Biblioteca local'],
upload:['导入参考 ZIP','匯入參考 ZIP','Import reference ZIP','Importer un ZIP de référence','Importar ZIP de referencia','Inportau erreferentzia ZIPa','Importa ZIP de referència'],
taxon:['物种或 TaxID','物種或 TaxID','Taxon or TaxID','Taxon ou TaxID','Taxón o TaxID','Taxona edo TaxID','Tàxon o TaxID'],
query:['品种、组装名或完整 accession.version','品種、組裝名或完整 accession.version','Cultivar, assembly name or full accession.version','Cultivar, nom ou accession.version complète','Cultivar, nombre o accession.version completa','Barietatea, izena edo accession.version osoa','Cultivar, nom o accession.version completa'],
search:['检索','檢索','Search','Rechercher','Buscar','Bilatu','Cerca'],
source:['数据库','資料庫','Database','Base de données','Base de datos','Datu-basea','Base de dades'],
all:['全部','全部','All','Toutes','Todas','Guztiak','Totes'],
annotated:['有注释记录','有註解記錄','Annotation reported','Annotation déclarée','Con anotación registrada','Anotazinoa erregistrauta','Amb anotació registrada'],
noAnnotation:['未报告注释','未回報註解','No annotation reported','Annotation non déclarée','Sin anotación registrada','Anotazinorik ez da erregistrau','Sense anotació registrada'],
load:['加载 NCBI 参考目录','載入 NCBI 參考目錄','Load NCBI references','Charger les références NCBI','Cargar referencias NCBI','Kargau NCBI erreferentziak','Carrega referències NCBI'],
rice:['稻属 · 栽培稻与野生稻','稻屬 · 栽培稻與野生稻','Oryza · cultivated and wild rice','Oryza · riz cultivés et sauvages','Oryza · arroz cultivado y silvestre','Oryza · arroz landatua eta basatia','Oryza · arròs cultivat i silvestre'],
japonica:['粳稻','粳稻','Japonica rice','Riz japonica','Arroz japonica','Japonica arroza','Arròs japonica'],
indica:['籼稻','秈稻','Indica rice','Riz indica','Arroz indica','Indica arroza','Arròs indica'],
choose:['选择具体组装版本','選擇特定組裝版本','Choose an assembly version','Choisir une version','Elige una versión','Aukeratu muntaketa-bertsioa','Tria una versió'],
files:['文件与大小','檔案及大小','Files and size','Fichiers et taille','Archivos y tamaño','Fitxategiak eta tamaina','Fitxers i mida'],
official:['NCBI 官方记录','NCBI 官方記錄','Official NCBI record','Notice officielle NCBI','Registro oficial NCBI','NCBIren erregistro ofiziala','Registre oficial NCBI'],
completeCatalog:['查看完整目录','查看完整目錄','Open full catalogue','Ouvrir le catalogue','Abrir catálogo completo','Ireki katalogo osoa','Obre el catàleg complet'],
empty:['检索后显示官方结果，可按页继续查看。','檢索後顯示官方結果，可逐頁查看。','Search to view official results, with pagination.','Lancer une recherche pour consulter les résultats paginés.','Busca para consultar los resultados oficiales por páginas.','Bilatu emaitza ofizialak orrika ikusteko.','Cerca per consultar els resultats oficials per pàgines.'],
none:['当前没有记录。','目前沒有記錄。','No records yet.','Aucune entrée.','No hay registros.','Oraindino ez dago erregistrorik.','Encara no hi ha registres.'],
matches:['匹配记录','符合記錄','Matching records','Résultats','Registros encontrados','Bat datozen erregistroak','Registres trobats'],
retrieved:['查询时间','查詢時間','Retrieved','Consulté le','Consultado','Kontsulta-data','Consultat'],
previous:['上一页','上一頁','Previous','Précédent','Anterior','Aurrekoa','Anterior'],
next:['下一页','下一頁','Next','Suivant','Siguiente','Hurrengoa','Següent'],
loading:['正在读取…','正在讀取…','Loading…','Chargement…','Cargando…','Kargatzen…','Carregant…'],
assembly:['组装','組裝','Assembly','Assemblage','Ensamblaje','Muntaketa','Assemblatge'],
status:['状态','狀態','Status','Statut','Estado','Egoera','Estat'],
date:['发布于','發布於','Released','Publication','Publicación','Argitalpena','Publicació'],
size:['序列长度','序列長度','Sequence length','Longueur des séquences','Longitud de secuencia','Sekuentzien luzera','Longitud de seqüència'],
version:['版本','版本','Version','Version','Versión','Bertsioa','Versió'],
annotation:['注释','註解','Annotation','Annotation','Anotación','Anotazinoa','Anotació'],
group:['所需文件','所需檔案','Files to obtain','Fichiers à obtenir','Archivos necesarios','Behar diren fitxategiak','Fitxers necessaris'],
analysis:['基因组 FASTA + GFF3 + 序列信息','基因組 FASTA + GFF3 + 序列資訊','Genome FASTA + GFF3 + sequence report','Génome FASTA + GFF3 + rapport des séquences','Genoma FASTA + GFF3 + informe de secuencias','Genoma FASTA + GFF3 + sekuentzia-txostena','Genoma FASTA + GFF3 + informe de seqüències'],
annotationGroup:['GFF3 + 序列信息','GFF3 + 序列資訊','GFF3 + sequence report','GFF3 + rapport des séquences','GFF3 + informe de secuencias','GFF3 + sekuentzia-txostena','GFF3 + informe de seqüències'],
genome:['基因组 FASTA + 序列信息','基因組 FASTA + 序列資訊','Genome FASTA + sequence report','Génome FASTA + rapport des séquences','Genoma FASTA + informe de secuencias','Genoma FASTA + sekuentzia-txostena','Genoma FASTA + informe de seqüències'],
estimate:['NCBI 估算包大小','NCBI 估計套件大小','NCBI estimated package size','Taille estimée par NCBI','Tamaño estimado por NCBI','NCBIk estimautako paketearen tamaina','Mida estimada per NCBI'],
download:['下载到参考库','下載至參考庫','Download to library','Télécharger dans la bibliothèque','Descargar a la biblioteca','Deskargau liburutegira','Descarrega a la biblioteca'],
browserDownload:['浏览器直接下载','瀏覽器直接下載','Download in browser','Télécharger dans le navigateur','Descargar en el navegador','Deskargau nabigatzailean','Descarrega al navegador'],
missing:['当前版本缺少所选文件，可调整文件组合或上传自己的注释。','目前版本缺少所選檔案，可調整檔案組合或上傳自己的註解。','This version lacks a selected file. Choose another file group or supply your annotation.','Un fichier manque pour cette version. Choisir un autre groupe ou fournir une annotation.','Falta un archivo en esta versión. Elige otro grupo o aporta tu anotación.','Bertsio honek aukeratutako fitxategi bat falta dau. Aukeratu beste multzo bat edo ekarri zeure anotazinoa.','A aquesta versió li falta un fitxer. Tria un altre grup o aporta la teva anotació.'],
limit:['本地下载上限为 2 GiB；更大的包可由浏览器下载后导入。','本機下載上限為 2 GiB；較大的套件可經瀏覽器下載後匯入。','The local download limit is 2 GiB. Download larger packages in the browser, then import them.','Limite locale : 2 Gio. Télécharger les paquets plus volumineux dans le navigateur, puis les importer.','Límite local: 2 GiB. Descarga los paquetes mayores en el navegador e impórtalos.','Tokiko deskargaren muga 2 GiB da. Deskargau pakete handiagoak nabigatzailean eta inportau.','Límit local: 2 GiB. Descarrega els paquets més grans al navegador i importa’ls.'],
use:['用于当前分析','用於目前分析','Use in current analysis','Utiliser pour l’analyse','Usar en el análisis actual','Erabili uneko analisian','Utilitza a l’anàlisi actual'],
replace:['采用后更新当前参考文件，并重新核对组装；保留已有基因型和表型。','採用後更新目前參考檔案並重新核對組裝；保留已有基因型及表現型。','Using this reference replaces the current reference files and checks assembly compatibility. Existing genotypes and phenotypes remain.','Cette référence remplace les fichiers de référence et déclenche la vérification des assemblages. Les génotypes et phénotypes sont conservés.','Esta referencia sustituye los archivos de referencia y comprueba el ensamblaje. Se conservan genotipos y fenotipos.','Erreferentzia honek uneko erreferentzia-fitxategiak ordezten ditu eta muntaketa egiaztatzen dau. Genotipoak eta fenotipoak mantentzen dira.','Aquesta referència substitueix els fitxers de referència i comprova l’assemblatge. Es conserven genotips i fenotips.'],
saveZip:['保存 ZIP','儲存 ZIP','Save ZIP','Enregistrer le ZIP','Guardar ZIP','Gorde ZIPa','Desa ZIP'],
cancel:['取消下载','取消下載','Cancel download','Annuler le téléchargement','Cancelar descarga','Ezeztatu deskarga','Cancel·la la descàrrega'],
details:['来源与详细记录','來源及詳細記錄','Source and details','Source et détails','Fuente y detalles','Iturria eta xehetasunak','Font i detalls'],
error:['参考文件操作失败。','參考檔案操作失敗。','The reference file operation failed.','L’opération sur le fichier de référence a échoué.','Falló la operación con el archivo de referencia.','Erreferentzia-fitxategiaren eragiketak huts egin du.','L’operació amb el fitxer de referència ha fallat.'],
catalogFailure:['无法加载 NCBI 组装目录。','無法載入 NCBI 組裝目錄。','The NCBI assembly catalog could not be loaded.','Le catalogue des assemblages NCBI n’a pas pu être chargé.','No se pudo cargar el catálogo de ensamblajes del NCBI.','Ezin izan da NCBIren mihiztaketen katalogoa kargatu.','No s’ha pogut carregar el catàleg d’assemblatges de l’NCBI.'],
previewFailure:['无法读取所选组装的文件清单。','無法讀取所選組裝的檔案清單。','The files for this assembly could not be listed.','La liste des fichiers de cet assemblage est indisponible.','No se pudo obtener la lista de archivos de este ensamblaje.','Ezin izan da mihiztaketa honen fitxategi-zerrenda eskuratu.','No s’ha pogut obtenir la llista de fitxers d’aquest assemblatge.'],
localFailure:['无法读取本地参考库。','無法讀取本機參考庫。','The local reference library could not be read.','La bibliothèque locale de références est inaccessible.','No se pudo leer la biblioteca local de referencias.','Ezin izan da tokiko erreferentzien liburutegia irakurri.','No s’ha pogut llegir la biblioteca local de referències.'],
retry:['重试','重試','Retry','Réessayer','Reintentar','Saiatu berriro','Torna-ho a provar'],
uploaded:['选择已下载的 NCBI Datasets ZIP。多组装包须指定完整 accession.version。独立 FASTA、GFF3 或 GTF 可在数据导入页上传。','選擇已下載的 NCBI Datasets ZIP。多組裝套件須指定完整 accession.version。獨立 FASTA、GFF3 或 GTF 可在資料匯入頁上傳。','Select a downloaded NCBI Datasets ZIP. For a package with several assemblies, specify accession.version. Upload separate FASTA, GFF3 or GTF files in data import.','Choisir un ZIP NCBI Datasets. Pour plusieurs assemblages, préciser accession.version. Importer les fichiers FASTA, GFF3 ou GTF séparés dans les données.','Elige un ZIP de NCBI Datasets. Si contiene varios ensamblajes, indica accession.version. Los archivos FASTA, GFF3 o GTF sueltos se cargan en la importación de datos.','Aukeratu NCBI Datasets ZIPa. Muntaketa bat baino gehiago badago, adierazi accession.version. FASTA, GFF3 edo GTF bereiziak datuen inportazinoan kargatu.','Tria un ZIP de NCBI Datasets. Si conté diversos assemblatges, indica accession.version. Els fitxers FASTA, GFF3 o GTF separats es carreguen a la importació de dades.'],
optional:['组装版本（单组装包可留空）','組裝版本（單組裝套件可留空）','Assembly version (optional for one assembly)','Version (facultative pour un assemblage unique)','Versión (opcional para un solo ensamblaje)','Bertsioa (aukerakoa muntaketa bakarrerako)','Versió (opcional si només hi ha un assemblatge)'],
input:['导入其他参考文件','匯入其他參考檔案','Import other reference files','Importer d’autres références','Importar otros archivos','Inportau beste erreferentzia-fitxategi batzuk','Importa altres fitxers de referència'],
refresh:['刷新','重新整理','Refresh','Actualiser','Actualizar','Barritu','Actualitza'],
needsAnnotation:['已保存序列；候选基因注释还需要匹配的 GFF3/GTF。','已儲存序列；候選基因註解仍需相符的 GFF3/GTF。','Sequences saved. Candidate gene annotation also requires a matching GFF3/GTF.','Séquences enregistrées. L’annotation des gènes candidats nécessite un GFF3/GTF compatible.','Secuencias guardadas. La anotación de genes candidatos requiere un GFF3/GTF compatible.','Sekuentziak gordeta. Gene hautagaien anotazinorako GFF3/GTF bateragarria be behar da.','Seqüències desades. L’anotació dels gens candidats també requereix un GFF3/GTF compatible.'],
queued:['等待下载','等待下載','Queued','En attente','En cola','Zain','En cua'],
running:['正在下载或导入','正在下載或匯入','Downloading or importing','Téléchargement ou importation','Descargando o importando','Deskargatzen edo inportatzen','Descarregant o important'],
validating:['正在检查文件','正在檢查檔案','Checking files','Vérification des fichiers','Comprobando archivos','Fitxategiak egiaztatzen','Comprovant fitxers'],
complete:['已入库','已入庫','Saved to library','Enregistré','Guardado en la biblioteca','Liburutegian gordeta','Desat a la biblioteca'],
failed:['未完成','未完成','Not completed','Non terminé','No completado','Amaitu barik','No completat'],
cancelled:['已取消','已取消','Cancelled','Annulé','Cancelado','Ezeztatuta','Cancel·lat'],
interrupted:['上次下载已中断','上次下載已中斷','Previous transfer interrupted','Transfert interrompu','Transferencia interrumpida','Aurreko transferentzia eten da','Transferència interrompuda'],
current:['当前版本','目前版本','Current','Actuelle','Actual','Unekoa','Actual'],
suppressed:['NCBI 已停止推荐此记录','NCBI 已停止推薦此記錄','Suppressed by NCBI','Notice retirée par NCBI','Registro suprimido por NCBI','NCBIk kendutako erregistroa','Registre suprimit per NCBI'],
replaced:['已被后续版本替代','已被後續版本取代','Replaced by a later version','Remplacée par une version ultérieure','Sustituida por una versión posterior','Geroagoko bertsio batek ordeztua','Substituïda per una versió posterior'],
busyWorkflow:['当前分析运行中，完成后再更换参考。','目前分析執行中，完成後再更換參考。','An analysis is running. Change its reference after it finishes.','Une analyse est en cours. Attendre sa fin pour changer de référence.','Hay un análisis en curso. Cambia la referencia cuando termine.','Analisi bat martxan dago. Amaitutakoan aldatu erreferentzia.','Hi ha una anàlisi en curs. Canvia la referència quan acabi.']
};
Object.assign(rows,{"commonAssemblies": ["常用与历史参考组装", "常用與歷史參考組裝", "Common and historical assemblies", "Assemblages courants et historiques", "Ensamblajes habituales e históricos", "Ohiko eta aurreko muntaketak", "Assemblatges habituals i històrics"], "referencePurpose": ["先确认数据的坐标版本，再选择匹配的基因注释。关联计算无需先下载参考。", "先確認資料的座標版本，再選擇相符的基因註解。關聯計算無須先下載參考。", "Confirm the coordinate build, then choose matching gene annotation. Association testing does not require a reference download.", "Confirmez les coordonnées, puis choisissez une annotation compatible. Le test d’association ne nécessite pas de télécharger la référence.", "Confirme la versión de coordenadas y elija una anotación compatible. La asociación no requiere descargar la referencia.", "Berretsi koordenatuen bertsioa eta aukeratu bat datorren gene-anotazioa. Asoziazio-probak ez du erreferentzia deskargatzea behar.", "Confirma la versió de coordenades i tria una anotació compatible. L’associació no requereix descarregar la referència."], "coordinateBuild": ["坐标版本", "座標版本", "Coordinate build", "Version des coordonnées", "Versión de coordenadas", "Koordenatuen bertsioa", "Versió de coordenades"], "sourceVersions": ["来源与版本说明", "來源與版本說明", "Source and versions", "Source et versions", "Fuente y versiones", "Jatorria eta bertsioak", "Font i versions"], "selectAnnotation": ["选择注释版本", "選擇註解版本", "Select annotation release", "Choisir une version d’annotation", "Elegir versión de anotación", "Aukeratu anotazio-bertsioa", "Tria una versió d’anotació"], "allVersions": ["全部版本（含历史）", "全部版本（含歷史）", "All versions (including previous)", "Toutes les versions (y compris anciennes)", "Todas las versiones (incluidas anteriores)", "Bertsio guztiak (aurrekoak barne)", "Totes les versions (incloses les anteriors)"], "backPopulation": ["返回群体分析", "返回族群分析", "Return to population analysis", "Retour à l’analyse de population", "Volver al análisis de población", "Itzuli populazio-analisira", "Torna a l’anàlisi de població"], "selectFilesHelp": ["选择一条检索结果，查看该版本的文件、注释和下载大小。", "選擇一筆檢索結果，查看該版本的檔案、註解及下載大小。", "Select a result to inspect its files, annotation and download size.", "Sélectionnez un résultat pour voir ses fichiers, son annotation et la taille du téléchargement.", "Seleccione un resultado para ver sus archivos, anotación y tamaño de descarga.", "Aukeratu emaitza bat fitxategiak, anotazioa eta deskargaren tamaina ikusteko.", "Tria un resultat per veure els fitxers, l’anotació i la mida de descàrrega."], "noMatches": ["没有匹配的组装。调整关键词，或清除筛选重新检索。", "沒有相符的組裝。調整關鍵詞，或清除篩選重新檢索。", "No matching assemblies. Edit the query or clear filters and search again.", "Aucun assemblage correspondant. Modifiez la recherche ou effacez les filtres.", "No hay ensamblajes coincidentes. Cambie la búsqueda o borre los filtros.", "Ez dago bat datorren muntaketarik. Aldatu bilaketa edo garbitu iragazkiak.", "No hi ha assemblatges coincidents. Canvia la cerca o neteja els filtres."], "clearFilters": ["清除筛选并检索", "清除篩選並檢索", "Clear filters and search", "Effacer les filtres et rechercher", "Borrar filtros y buscar", "Garbitu iragazkiak eta bilatu", "Neteja els filtres i cerca"], "httpForbidden": ["官方文件返回 HTTP 403", "官方檔案傳回 HTTP 403", "Official file returned HTTP 403", "Le fichier officiel a renvoyé HTTP 403", "El archivo oficial devolvió HTTP 403", "Fitxategi ofizialak HTTP 403 itzuli du", "El fitxer oficial ha retornat HTTP 403"], "tlsUnverified": ["本次未能验证证书链", "本次未能驗證憑證鏈", "Certificate chain was not verified", "La chaîne de certificats n’a pas été vérifiée", "No se verificó la cadena de certificados", "Ziurtagiri-katea ez da egiaztatu", "No s’ha verificat la cadena de certificats"], "unverifiedDownload": ["本次未核实下载状态", "本次未核實下載狀態", "Download status was not verified", "État du téléchargement non vérifié", "Estado de descarga no verificado", "Deskargaren egoera ez da egiaztatu", "Estat de descàrrega no verificat"]});
Object.assign(rows,{
customBuild:['自定义组装版本','自訂組裝版本','Custom assembly version','Version d’assemblage personnalisée','Versión de ensamblaje personalizada','Muntaketa-bertsio pertsonalizatua','Versió d’assemblatge personalitzada'],
noCoordinates:['无物理坐标的单倍型 / Pattern','無物理座標的單倍型 / Pattern','Haplotype / pattern without physical coordinates','Haplotype / motif sans coordonnées physiques','Haplotipo / patrón sin coordenadas físicas','Koordenatu fisikorik gabeko haplotipoa / patroia','Haplotip / patró sense coordenades físiques'],
inputsChanged:['当前分析的输入已改变；参考文件未替换。请核对当前输入后重新选择参考。','目前分析的輸入已改變；參考檔案未替換。請核對目前輸入後重新選擇參考。','The analysis inputs changed; reference files were not replaced. Review the current inputs and select the reference again.','Les données de l’analyse ont changé ; les fichiers de référence n’ont pas été remplacés. Vérifiez les données et sélectionnez de nouveau la référence.','Las entradas cambiaron; no se sustituyeron los archivos de referencia. Revise las entradas y seleccione la referencia de nuevo.','Analisiaren sarrerak aldatu dira; erreferentzia-fitxategiak ez dira ordeztu. Berrikusi sarrerak eta hautatu erreferentzia berriro.','Les entrades han canviat; no s’han substituït els fitxers de referència. Revisa les entrades i torna a triar la referència.'],
invalidUpload:['上传未返回有效文件标识，尚未导入参考文件。请重试。','上傳未傳回有效檔案識別碼，尚未匯入參考檔案。請重試。','Upload returned no valid file identifier; the reference was not imported. Please retry.','Le transfert n’a pas renvoyé d’identifiant de fichier valide ; la référence n’a pas été importée. Réessayez.','La carga no devolvió un identificador válido; no se importó la referencia. Inténtelo de nuevo.','Igoerak ez du baliozko fitxategi-identifikatzailerik itzuli; erreferentzia ez da inportatu. Saiatu berriro.','La pujada no ha retornat cap identificador vàlid; no s’ha importat la referència. Torna-ho a provar.'],
invalidInspection:['检查未返回有效的文件清单；输入未替换。请重试。','檢查未傳回有效的檔案清單；輸入未替換。請重試。','Inspection returned no valid file inventory; inputs were not replaced. Please retry.','La vérification n’a pas renvoyé d’inventaire valide ; les données n’ont pas été remplacées. Réessayez.','La comprobación no devolvió un inventario válido; no se sustituyeron las entradas. Inténtelo de nuevo.','Egiaztapenak ez du baliozko fitxategi-zerrendarik itzuli; sarrerak ez dira ordeztu. Saiatu berriro.','La comprovació no ha retornat cap inventari vàlid; no s’han substituït les entrades. Torna-ho a provar.']
});
Object.assign(rows,{
netSearch:['连接 api.ncbi.nlm.nih.gov。发送：检索词、物种和筛选条件。','連接 api.ncbi.nlm.nih.gov。傳送：檢索詞、物種和篩選條件。','Connects to api.ncbi.nlm.nih.gov. Sends the search text, the taxon and the filters.','Se connecte à api.ncbi.nlm.nih.gov. Envoie le texte de recherche, le taxon et les filtres.','Se conecta a api.ncbi.nlm.nih.gov. Envía el texto de búsqueda, el taxón y los filtros.','api.ncbi.nlm.nih.gov-era konektatzen da. Bilaketa-testua, taxona eta iragazkiak bidaltzen ditu.','Es connecta a api.ncbi.nlm.nih.gov. Envia el text de cerca, el tàxon i els filtres.'],
netPreview:['连接 api.ncbi.nlm.nih.gov。发送：所显示的组装编号。','連接 api.ncbi.nlm.nih.gov。傳送：所顯示的組裝編號。','Connects to api.ncbi.nlm.nih.gov. Sends the assembly accession shown.','Se connecte à api.ncbi.nlm.nih.gov. Envoie le numéro d’assemblage affiché.','Se conecta a api.ncbi.nlm.nih.gov. Envía el número de ensamblaje mostrado.','api.ncbi.nlm.nih.gov-era konektatzen da. Bidaltzen du: agerian dagoen muntaketa-zenbakia.','Es connecta a api.ncbi.nlm.nih.gov. Envia el número d’assemblatge mostrat.'],
netDownload:['连接 api.ncbi.nlm.nih.gov 与 ftp.ncbi.nlm.nih.gov。发送：所显示的组装编号。','連接 api.ncbi.nlm.nih.gov 與 ftp.ncbi.nlm.nih.gov。傳送：所顯示的組裝編號。','Connects to api.ncbi.nlm.nih.gov and ftp.ncbi.nlm.nih.gov. Sends the assembly accession shown.','Se connecte à api.ncbi.nlm.nih.gov et ftp.ncbi.nlm.nih.gov. Envoie le numéro d’assemblage affiché.','Se conecta a api.ncbi.nlm.nih.gov y ftp.ncbi.nlm.nih.gov. Envía el número de ensamblaje mostrado.','api.ncbi.nlm.nih.gov eta ftp.ncbi.nlm.nih.gov-era konektatzen da. Bidaltzen du: agerian dagoen muntaketa-zenbakia.','Es connecta a api.ncbi.nlm.nih.gov i a ftp.ncbi.nlm.nih.gov. Envia el número d’assemblatge mostrat.'],
netDownloadLink:['在新标签页打开 NCBI 下载。地址中含所显示的组装编号。','在新分頁開啟 NCBI 下載。網址中含所顯示的組裝編號。','Opens the NCBI download in a new tab. The accession shown is in its address.','Ouvre le téléchargement NCBI dans un nouvel onglet. Le numéro affiché figure dans son adresse.','Abre la descarga de NCBI en una pestaña nueva. El número mostrado figura en su dirección.','NCBIren deskarga fitxa berri batean irekitzen da. Agerian dagoen zenbakia haren helbidean dago.','Obre la descàrrega de NCBI en una pestanya nova. El número mostrat és a la seva adreça.'],
netOpenAccession:['在新标签页打开 NCBI 页面。地址中含所显示的组装编号。','在新分頁開啟 NCBI 頁面。網址中含所顯示的組裝編號。','Opens an NCBI page in a new tab. The accession shown is in its address.','Ouvre une page NCBI dans un nouvel onglet. Le numéro affiché figure dans son adresse.','Abre una página de NCBI en una pestaña nueva. El número mostrado figura en su dirección.','NCBIren orri bat fitxa berri batean irekitzen da. Agerian dagoen zenbakia haren helbidean dago.','Obre una pàgina de NCBI en una pestanya nova. El número mostrat és a la seva adreça.'],
netOpenNone:['在新标签页打开 NCBI 页面。本工作站不发送任何内容。','在新分頁開啟 NCBI 頁面。本工作站不傳送任何內容。','Opens NCBI pages in a new tab. Nothing from this workstation is sent.','Ouvre des pages NCBI dans un nouvel onglet. Cette station n’envoie rien.','Abre páginas de NCBI en una pestaña nueva. Esta estación no envía nada.','NCBIren orriak fitxa berri batean irekitzen dira. Lan-estazio honek ez du ezer bidaltzen.','Obre pàgines de NCBI en una pestanya nova. Aquesta estació no envia res.'],
netQuick:['连接 api.ncbi.nlm.nih.gov。发送：所显示的物种（Oryza）。','連接 api.ncbi.nlm.nih.gov。傳送：所顯示的物種（Oryza）。','Connects to api.ncbi.nlm.nih.gov. Sends the taxon shown (Oryza).','Se connecte à api.ncbi.nlm.nih.gov. Envoie le taxon affiché (Oryza).','Se conecta a api.ncbi.nlm.nih.gov. Envía el taxón mostrado (Oryza).','api.ncbi.nlm.nih.gov-era konektatzen da. Bidaltzen du: agerian dagoen takonomia (Oryza).','Es connecta a api.ncbi.nlm.nih.gov. Envia el tàxon mostrat (Oryza).'],
netQuickCatalog:['打开完整目录时连接 api.ncbi.nlm.nih.gov。发送：所显示的物种。','開啟完整目錄時連接 api.ncbi.nlm.nih.gov。傳送：所顯示的物種。','Opens the full catalogue and searches api.ncbi.nlm.nih.gov for the taxon shown.','Ouvre le catalogue complet et interroge api.ncbi.nlm.nih.gov pour le taxon affiché.','Abre el catálogo completo y busca en api.ncbi.nlm.nih.gov el taxón mostrado.','Katalogo osoa irekitzean api.ncbi.nlm.nih.gov bilatzen da agerian dagoen takonomiarentzat.','Obre el catàleg complet i cerca a api.ncbi.nlm.nih.gov el tàxon mostrat.'],
notFetched:['尚未从 NCBI 获取任何记录。','尚未從 NCBI 取得任何紀錄。','Nothing has been fetched from NCBI yet.','Rien n’a encore été récupéré depuis NCBI.','Todavía no se ha obtenido nada de NCBI.','Oraindik ez da ezer eskuratu NCBItik.','Encara no s’ha obtingut res de NCBI.'],
cachedAt:['本机保存的目录，获取于 {date}。','本機保存的目錄，取得於 {date}。','Kept on this computer, fetched {date}.','Conservé sur cet ordinateur, récupéré le {date}.','Guardado en este equipo, obtenido el {date}.','Ordenagailu honetan gordeta, {date}-n eskuratua.','Guardat en aquest ordinador, obtingut el {date}.'],
fetchNcbi:['从 NCBI 获取','從 NCBI 取得','Fetch from NCBI','Récupérer depuis NCBI','Obtener de NCBI','NCBItik eskuratu','Obté de NCBI']
});
const translations=Object.fromEntries(locales.map((lc,i)=>[lc,Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,v[i]]))]));
const t=k=>(translations[window.OryviaI18n?.locale]||translations.en)[k]||k;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const offline=()=>window.OryviaNetworkPolicy?.isOffline()===true;
const state={tab:'catalog',taxon:'Oryza',query:'',source:'all',assemblyVersion:'all',annotated:false,records:[],local:[],selected:null,preview:null,group:'analysis',busy:false,error:'',total:null,next:null,token:'',history:[],retrieved:null,job:null,uploadAccession:'',quick:[],quickTaxon:'Oryza',quickBusy:false};
const presets=[['Oryza','rice'],['Oryza sativa Japonica Group','japonica'],['Oryza sativa Indica Group','indica'],...['Oryza rufipogon','Oryza nivara','Oryza glaberrima','Oryza barthii','Oryza glumaepatula','Oryza officinalis','Oryza punctata','Oryza brachyantha','Oryza longistaminata'].map(x=>[x,x])];
let sequence=0,previewSequence=0,pollTimer=null,quickSequence=0,localLoaded=false,pollFailures=0,transferPending=false,referenceApplying=false;
let builtins=null,builtinsRequested=false,builtinChoice='IRGSP-1.0',builtinAnnotation='';
const bilingual=(zh,en)=>String(window.OryviaI18n?.locale||'').startsWith('zh')?zh:en;
function builtinPanel(){
 const records=builtins?.presets||[{id:'IRGSP-1.0',label:'IRGSP-1.0 · Nipponbare',source_url:'https://rapdb.dna.naro.go.jp/download/irgsp1.html',files:[]}];
 const selected=records.find(r=>r.id===builtinChoice)||records[0],annotations=selected.annotations||[],ann=annotations.find(a=>a.id===builtinAnnotation);
 return '<section class="ref-builtins" aria-labelledby="referenceBuildTitle"><header><h2 id="referenceBuildTitle">'+e(t('commonAssemblies'))+'</h2><p>'+e(t('referencePurpose'))+'</p></header><div class="ref-build-grid"><div><label>'+e(t('coordinateBuild'))+'<select id="referenceBuiltin">'+records.map(r=>'<option value="'+e(r.id)+'"'+(r.id===selected.id?' selected':'')+'>'+e(r.id==='custom'?t('customBuild'):r.id==='no_coordinates'?t('noCoordinates'):r.label)+'</option>').join('')+'</select></label><p class="ref-build-description">'+e(bilingual(selected.description_zh||'',selected.description_en||''))+'</p><div class="ref-links">'+(selected.source_url?link(selected.source_url,t('sourceVersions')):'')+(selected.files||[]).map(fileLink).join('')+'</div></div><div><label>'+e(t('annotation'))+'<select id="referenceBuiltinAnnotation"><option value="">'+e(t('selectAnnotation'))+'</option>'+annotations.map(a=>'<option value="'+e(a.id)+'"'+(ann?.id===a.id?' selected':'')+'>'+e(a.name+' · '+a.release)+'</option>').join('')+'</select></label>'+(ann?'<p class="ref-build-description">'+e(ann.provider)+' · '+e(ann.release)+'</p><div class="ref-links">'+(ann.files||[]).map(fileLink).join('')+'</div>':'')+'</div></div></section>';
}
async function loadBuiltins(){
 if(builtinsRequested)return;builtinsRequested=true;
 try{builtins=await api('/api/reference-library/presets');paint();}catch{builtinsRequested=false;}
}
const call=(path,payload)=>api('/api/reference-library/'+path,payload);
const active=()=>typeof S!=='undefined'&&S.view==='reference-library';
let referenceFailure=null;
const setError=(err,operation='')=>{state.error=String(err?.message||err||'');state.refusal=window.OryviaNetworkPolicy?.refusal(err)||null;referenceFailure=operation?{operation,message:state.error}:null;paint();};
const bytes=n=>Number.isFinite(Number(n))?(Number(n)/1024**2).toLocaleString(undefined,{maximumFractionDigits:1})+' MiB':'—';
const statusLabel=s=>rows[String(s||'').toLowerCase()]?t(String(s).toLowerCase()):s||'—';
const recordLabel=r=>[r.organism,r.cultivar||r.isolate,r.assembly_name,r.accession,r.annotation_available?t('annotated'):t('noAnnotation')].filter(Boolean).join(' · ');
const link=(url,label,cls='')=>!/^https:\/\/[^/]|^\/api\/reference-library\/file\//.test(String(url||''))?'':(offline()&&/^https:\/\//.test(String(url))?'<span class="'+e(cls)+' ref-link-off" aria-disabled="true">'+e(label)+' ↗</span>':'<a class="'+e(cls)+'" href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+' ↗</a>');
function fileLink(f){return link(f.url,f.label)+(f.access_status&&f.access_status!=='reachable'?'<small class="ref-source-status">'+e((f.access_status==='HTTP 403'?t('httpForbidden'):f.access_status==='TLS verification unavailable'?t('tlsUnverified'):t('unverifiedDownload'))+' · '+(f.access_checked_at||''))+'</small>':'');}
const button=(action,label,disabled=false,extra='')=>'<button type="button" data-ref-action="'+action+'" '+extra+(disabled?' disabled':'')+'>'+e(label)+'</button>';
const presetOptions=value=>presets.map(([v,k])=>'<option value="'+e(v)+'"'+(v===value?' selected':'')+'>'+e(t(k))+'</option>').join('');
function notice(){
 if(!state.error)return '';
 const operation=referenceFailure?.message===state.error?referenceFailure.operation:'';
 const labels={catalog:'catalogFailure',preview:'previewFailure',local:'localFailure'};
 const tab=operation==='local'?'local':(operation==='catalog'||operation==='preview')?'catalog':'';
 const reason=state.refusal;
 const actions=reason?'':labels[operation]?button('retry-'+operation,t('retry'),state.busy)+button('upload',t('upload'),isWorking()):'';
 return '<div class="ref-notice" role="alert" data-notice-tab="'+tab+'" '+(tab&&tab!==state.tab?'hidden':'')+'>'+(reason?window.OryviaNetworkPolicy.refusalMarkup(reason,'status'):'<p>'+e(t(labels[operation]||'error'))+'</p>')+actions+'<details><summary>'+e(t('details'))+'</summary><pre>'+e(state.error)+'</pre></details></div>';
}
function card(r){return '<article class="ref-card'+(state.selected?.accession===r.accession?' is-selected':'')+'"><div class="ref-card-top"><span class="ref-organism">'+e(r.organism)+'</span><span class="ref-badge '+(r.annotation_available?'has-annotation':'')+'">'+e(t(r.annotation_available?'annotated':'noAnnotation'))+'</span></div><h3>'+e(r.assembly_name||r.accession)+'</h3><p>'+e([r.cultivar,r.isolate].filter(Boolean).join(' · '))+'</p><code>'+e(r.accession)+'</code><dl><div><dt>'+e(t('status'))+'</dt><dd>'+e(statusLabel(r.assembly_status))+'</dd></div><div><dt>'+e(t('date'))+'</dt><dd>'+e((r.release_date||'—').slice(0,10))+'</dd></div><div><dt>'+e(t('size'))+'</dt><dd>'+e(r.sequence_length_bp?Number(r.sequence_length_bp).toLocaleString()+' bp':'—')+'</dd></div></dl>'+button('select',t('files'),offline(),'data-ref-accession="'+e(r.accession)+'" aria-controls="referenceDetail" aria-expanded="'+(state.selected?.accession===r.accession)+'"')+'<small class="ref-net">'+e(t('netPreview'))+'</small></article>';}
function detail(){
 const r=state.selected,p=state.preview;
 if(!r)return '<aside class="ref-detail ref-detail-empty"><h2>'+e(t('choose'))+'</h2><p>'+e(t('selectFilesHelp'))+'</p></aside>';
 const tooLarge=p&&Number(p.estimated_size_mb)*1024**2>p.local_download_limit_bytes;
 return '<aside class="ref-detail" id="referenceDetail" tabindex="-1"><span class="ref-step">NCBI DATASETS</span><h2>'+e(r.assembly_name||r.accession)+'</h2><p>'+e(r.organism)+' · '+e(r.cultivar||r.isolate||'')+'</p><code>'+e(r.accession)+'</code><p>'+e(t('status'))+': '+e(statusLabel(r.assembly_status))+'</p><p>'+e(t('annotation'))+': '+e([r.annotation_name||t('noAnnotation'),r.annotation_provider,r.annotation_date].filter(Boolean).join(' · '))+'</p><label>'+e(t('group'))+'<select id="referenceFileGroup">'+['analysis','annotation','genome'].map(g=>'<option value="'+g+'"'+(state.group===g?' selected':'')+'>'+e(t(g==='annotation'?'annotationGroup':g))+'</option>').join('')+'</select></label>'+
 (p?'<div class="ref-size"><span>'+e(t('estimate'))+'</span><strong>'+e(p.estimated_size_mb==null?'—':p.estimated_size_mb+' MB')+'</strong></div><ul class="ref-file-list">'+p.files.map(f=>'<li><span>'+e(f.type)+'</span><b>'+e(f.file_count)+'</b></li>').join('')+'</ul>'+(!p.downloadable?'<p class="ref-notice">'+e(t('missing'))+'</p>':'')+(tooLarge?'<p class="ref-notice">'+e(t('limit'))+'</p>':'')+button('download',t('download'),!p.downloadable||tooLarge||isWorking()||offline())+'<small class="ref-net">'+e(t('netDownload'))+'</small><div class="ref-links">'+(p.downloadable?link(p.download_url,t('browserDownload'))+'<small class="ref-net">'+e(t('netDownloadLink'))+'</small>':'')+'</div>':'<p aria-live="polite">'+e(t('loading'))+'</p>')+
 '<div class="ref-links">'+link(r.assembly_url,t('official'))+'</div>'+(r.assembly_url?'<small class="ref-net">'+e(t('netOpenAccession'))+'</small>':'')+'<details><summary>'+e(t('details'))+'</summary><pre>'+e(JSON.stringify(p||r,null,2))+'</pre></details></aside>';
}
function isWorking(){return transferPending||['queued','running','validating'].includes(state.job?.status);}
function jobPanel(){const j=state.job;if(!j)return '';const reasonText=j.status==='failed'?window.OryviaNetworkPolicy?.reasonFor(j.error_code):null;const n=Number(j.received_bytes||0),total=Number(j.total_bytes||0);return '<section class="ref-job" aria-live="polite"><div><strong>'+e(reasonText?t('failed'):t(j.status))+'</strong>'+(reasonText?'<p class="net-reason">'+e(reasonText)+'</p>':'')+'<p><code>'+e(j.accession||state.uploadAccession||'NCBI Datasets ZIP')+'</code> · '+e(bytes(n))+(total?' / '+e(bytes(total)):'')+'</p></div>'+(total?'<progress value="'+n+'" max="'+total+'"></progress>':'')+(isWorking()&&j.id?button('cancel',t('cancel')):'')+(j.status==='complete'&&(j.result?.workspace_importable||(state.returnToPopulation&&j.result?.upload?.upload_id))?button('use',t('use'),false,'data-ref-id="'+e(j.id)+'"'):'')+(j.error?'<details><summary>'+e(t('details'))+'</summary><pre>'+e(j.error_code+': '+j.error)+'</pre></details>':'')+'</section>';}
function catalogView(){return '<form id="referenceSearch" class="ref-search"><label>'+e(t('taxon'))+'<select id="referencePreset">'+presetOptions(state.taxon)+'</select><input id="referenceTaxon" value="'+e(state.taxon)+'" maxlength="150" aria-label="'+e(t('taxon'))+'"></label><label>'+e(t('query'))+'<input id="referenceQuery" value="'+e(state.query)+'" maxlength="200" placeholder="Nipponbare / IRGSP / GCF_034140825.1"></label><label>'+e(t('source'))+'<select id="referenceSource">'+['all','refseq','genbank'].map(x=>'<option value="'+x+'"'+(state.source===x?' selected':'')+'>'+e(x==='all'?t('all'):x==='refseq'?'RefSeq':'GenBank')+'</option>').join('')+'</select></label><label>'+e(t('version'))+'<select id="referenceVersions"><option value="all"'+(state.assemblyVersion==='all'?' selected':'')+'>'+e(t('allVersions'))+'</option><option value="current"'+(state.assemblyVersion==='current'?' selected':'')+'>'+e(t('current'))+'</option></select></label><label class="ref-checkbox"><input type="checkbox" id="referenceAnnotated"'+(state.annotated?' checked':'')+'>'+e(t('annotated'))+'</label><button type="submit"'+(state.busy||offline()?' disabled':'')+'>'+e(t(state.busy?'loading':'search'))+'</button></form><p class="ref-net">'+e(t('netSearch'))+'</p><div class="ref-layout"><div><p class="ref-results-note" aria-live="polite">'+e(state.total===null?t('empty'):t('matches')+': '+state.total+(state.retrieved?' · '+t('retrieved')+': '+new Date(state.retrieved).toLocaleString():''))+'</p><div class="ref-cards">'+state.records.map(card).join('')+'</div>'+(!state.busy&&state.total===0?'<div class="ref-empty"><p>'+e(t('noMatches'))+'</p>'+button('clear-search',t('clearFilters'),offline())+'</div>':'')+'<div class="ref-pagination">'+button('previous',t('previous'),!state.history.length||state.busy||offline())+button('next',t('next'),!state.next||state.busy||offline())+'</div></div>'+detail()+'</div>';}
function localView(){return '<div class="ref-local-top"><h2>'+e(t('local'))+'</h2>'+button('refresh',t('refresh'))+'</div><p class="ref-muted">'+e(t('replace'))+'</p><div class="ref-local-grid">'+(state.local.length?state.local.map(r=>'<article class="ref-card"><span class="ref-badge">'+e(t('complete'))+'</span><h3>'+e(r.official_metadata?.assembly_name||r.assembly?.assembly_name||r.accession)+'</h3><code>'+e(r.accession)+'</code><p>'+e(r.official_metadata?.organism||r.assembly?.organism_name||'')+'</p><p>'+e(bytes(r.package_bytes))+'</p>'+button('use',t('use'),!(r.workspace_importable||(state.returnToPopulation&&r.upload?.upload_id)),'data-ref-id="'+e(r.id)+'"')+(!r.workspace_importable?'<p class="ref-muted">'+e(t('needsAnnotation'))+'</p>':'')+'<div class="ref-links">'+link(r.file_url,t('saveZip'))+'</div><details><summary>'+e(t('details'))+'</summary><pre>'+e(JSON.stringify(r,null,2))+'</pre></details></article>').join(''):'<p>'+e(t('none'))+'</p>')+'</div>';}
const tabs=['catalog','local','upload','comparison'];
function tabButton(tab){return button(tab,t(tab),false,'id="referenceTab-'+tab+'" role="tab" data-ref-tab="'+tab+'" aria-selected="'+(state.tab===tab)+'" aria-controls="referencePanel-'+tab+'" tabindex="'+(state.tab===tab?'0':'-1')+'"');}
function tabPanel(tab,body){return '<section id="referencePanel-'+tab+'" role="tabpanel" aria-labelledby="referenceTab-'+tab+'" tabindex="0"'+(state.tab===tab?'':' hidden')+'>'+body+'</section>';}
function uploadView(){return '<section class="ref-upload" id="referenceUpload"><h2>'+e(t('upload'))+'</h2><p>'+e(t('uploaded'))+'</p><div class="ref-upload-fields"><label>'+e(t('optional'))+'<input id="referenceUploadAccession" placeholder="GCF_034140825.1" value="'+e(state.uploadAccession)+'"></label>'+button('pick-upload',t('upload'),isWorking())+button('input',t('input'))+'</div><input id="referenceZipInput" type="file" accept=".zip,application/zip" hidden></section>';}
function selectTab(tab,focus=false){
 if(!tabs.includes(tab))return;
 state.tab=tab;
 const host=document.querySelector('#app');if(!host)return;
 const notice=host.querySelector('.ref-notice[data-notice-tab]');if(notice)notice.hidden=Boolean(notice.dataset.noticeTab&&notice.dataset.noticeTab!==tab);
 // Visibility changes preserve native form controls and file input objects.
 // No catalogue, download, import or reference-selection request is made here.
 for(const key of tabs){
  const control=host.querySelector('#referenceTab-'+key),panel=host.querySelector('#referencePanel-'+key);
  control?.setAttribute('aria-selected',String(key===tab));control?.setAttribute('tabindex',key===tab?'0':'-1');
  if(panel)panel.hidden=key!==tab;
 }
 if(focus)host.querySelector('#referenceTab-'+tab)?.focus();
}
function tabKeydown(ev){
 const current=tabs.indexOf(ev.currentTarget.dataset.refTab);let next;
 if(ev.key==='ArrowRight')next=(current+1)%tabs.length;
 else if(ev.key==='ArrowLeft')next=(current+tabs.length-1)%tabs.length;
 else if(ev.key==='Home')next=0;
 else if(ev.key==='End')next=tabs.length-1;
 else return;
 ev.preventDefault();selectTab(tabs[next],true);
}
function render(){
 window.OryviaNetworkPolicy?.ensure?.();
 const host=document.querySelector('#app');if(!host)return;
 host.innerHTML='<section class="reference-library" data-no-i18n="true"><header class="ref-hero"><div><span class="ref-step">NCBI · NLM · NIH</span><h1>'+e(t('title'))+'</h1><p>'+e(t('intro'))+'</p><p class="ref-muted">'+e(t(state.tab==='comparison'?'comparisonScope':'scope'))+'</p><div class="ref-links">'+link('https://www.ncbi.nlm.nih.gov/datasets/genome/?taxon=4527','NCBI Datasets')+link('https://www.ncbi.nlm.nih.gov/','NCBI / NLM / NIH')+'</div><small class="ref-net">'+e(t('netOpenNone'))+'</small></div><svg class="ref-leaf" viewBox="0 0 130 170" aria-hidden="true"><path d="M65 160C57 102 73 56 112 14M65 132C29 118 14 88 18 58C56 69 72 91 65 132M74 94C106 85 122 62 119 37C90 44 77 62 74 94" fill="none" stroke="currentColor" stroke-width="2"/><path d="M30 77L64 128M108 52L77 87" stroke="currentColor"/></svg></header><nav class="ref-tabs" role="tablist" aria-label="'+e(t('title'))+'">'+tabs.map(tabButton).join('')+'</nav>'+(window.OryviaNetworkPolicy?.offlineLine()||'')+notice()+jobPanel()+tabPanel('catalog',builtinPanel()+catalogView())+tabPanel('local',localView())+tabPanel('upload',uploadView())+tabPanel('comparison','<div id="referenceComparisonForm"></div>')+'</section>';
 window.OryviaGenomeComparison?.mount(state.local);
 host.querySelectorAll('[data-ref-action]').forEach(b=>b.addEventListener('click',()=>action(b.dataset.refAction,b)));
 host.querySelectorAll('[data-ref-tab]').forEach(b=>b.addEventListener('keydown',tabKeydown));
 if(state.returnToPopulation){host.querySelector('.ref-hero')?.insertAdjacentHTML('afterbegin','<button type="button" class="ref-return" data-ref-return>'+e(t('backPopulation'))+'</button>');host.querySelector('[data-ref-return]')?.addEventListener('click',()=>goto('population'));}
 host.querySelector('#referenceBuiltin')?.addEventListener('change',ev=>{builtinChoice=ev.target.value;builtinAnnotation='';paint();});
 host.querySelector('#referenceBuiltinAnnotation')?.addEventListener('change',ev=>{builtinAnnotation=ev.target.value;paint();});
 if(!builtins&&!builtinsRequested)queueMicrotask(loadBuiltins);
 host.querySelector('#referenceSearch')?.addEventListener('submit',ev=>{ev.preventDefault();state.taxon=document.querySelector('#referenceTaxon').value;state.query=document.querySelector('#referenceQuery').value;state.source=document.querySelector('#referenceSource').value;state.annotated=document.querySelector('#referenceAnnotated').checked;state.assemblyVersion=document.querySelector('#referenceVersions').value;search(true);});
 host.querySelector('#referencePreset')?.addEventListener('change',ev=>{state.taxon=ev.target.value;document.querySelector('#referenceTaxon').value=ev.target.value;});
 for(const [id,key,event] of [['referenceTaxon','taxon','input'],['referenceQuery','query','input'],['referenceSource','source','change'],['referenceVersions','assemblyVersion','change']])host.querySelector('#'+id)?.addEventListener(event,ev=>{state[key]=ev.target.value;});
 host.querySelector('#referenceAnnotated')?.addEventListener('change',ev=>{state.annotated=ev.target.checked;});
 host.querySelector('#referenceFileGroup')?.addEventListener('change',ev=>{state.group=ev.target.value;selectRecord(state.selected);});
 host.querySelector('#referenceUploadAccession')?.addEventListener('input',ev=>state.uploadAccession=ev.target.value.trim());
 host.querySelector('#referenceZipInput')?.addEventListener('change',ev=>{if(ev.target.files[0])upload(ev.target.files[0]);});
 if(!localLoaded){localLoaded=true;queueMicrotask(loadLocal);}
}
function paint(){if(active())render();}
async function search(reset=true){
 if(offline())return;const id=++sequence;if(reset){state.history=[];state.token='';}state.busy=true;state.error='';paint();
 try{const r=await call('catalog',{taxon:state.taxon,query:state.query,source:state.source,assembly_version:state.assemblyVersion,annotated_only:state.annotated,page_size:12,page_token:state.token});if(id!==sequence)return;state.records=r.records||[];state.total=r.total_count;state.next=r.next_page_token;state.retrieved=r.retrieved_at;}
 catch(err){if(id===sequence)setError(err,'catalog');}
 finally{if(id===sequence){state.busy=false;paint();}}
}
async function selectRecord(r){
 if(!r||offline())return;const epoch=++previewSequence;state.selected=r;state.preview=null;state.error='';paint();const group=state.group;
 try{const p=await call('preview',{accession:r.accession,file_group:group});if(p.accession!==r.accession||p.record?.accession!==r.accession)throw Error('ACCESSION_CHANGED: the returned assembly does not match the selected version.');if(epoch===previewSequence&&state.selected?.accession===r.accession&&state.group===group){state.preview=p;state.selected=p.record;paint();if(state.tab==='catalog'&&innerWidth<900)document.querySelector('#referenceDetail')?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}}
 catch(err){if(epoch===previewSequence&&state.selected?.accession===r.accession&&state.group===group)setError(err,'preview');}
}
async function loadLocal(){try{const r=await call('local');state.local=r.records||[];if(!state.job){state.job=(r.jobs||[]).find(j=>['queued','running','validating'].includes(j.status))||null;if(state.job)poll();}if(referenceFailure?.operation==='local'){state.error='';referenceFailure=null}paint();}catch(err){setError(err,'local');}}
async function poll(){
 clearTimeout(pollTimer);if(!state.job?.id)return;const id=state.job.id;
 try{const updated=await call('jobs/'+encodeURIComponent(id));if(state.job?.id!==id)return;state.job=updated;pollFailures=0;paint();if(isWorking())pollTimer=setTimeout(poll,1500);else await loadLocal();}
 catch(err){if(state.job?.id!==id)return;setError(err);if(++pollFailures<6)pollTimer=setTimeout(poll,5000);}
}
async function download(){
 if(!state.preview?.downloadable||isWorking()||offline())return;
 // Lock before awaiting: a double click must not create two background jobs.
 const request={accession:state.selected.accession,file_group:state.group};transferPending=true;state.error='';paint();
 try{state.job=await call('download',request);transferPending=false;paint();poll();}catch(err){setError(err);}finally{transferPending=false;paint();}
}
async function upload(file){
 if(isWorking())return;
 if(!file.name.toLowerCase().endsWith('.zip'))return setError('NCBI Datasets ZIP required.');
 const accession=state.uploadAccession||null,uploading={status:'running',accession,received_bytes:0};
 transferPending=true;state.error='';state.job=uploading;paint();
 try{const item=await OryviaUploads.upload(file,(received,total)=>{if(state.job===uploading){uploading.received_bytes=received;uploading.total_bytes=total;paint();}});
  if(typeof item?.upload_id!=='string'||!item.upload_id.trim())throw Error(t('invalidUpload'));
  state.job=await call('import',{upload_id:item.upload_id,accession});transferPending=false;paint();poll();
 }catch(err){state.job=null;setError(err);}finally{transferPending=false;paint();}
}
async function useReference(id){
 const selected=state.local.find(x=>x.id===id)||(state.job?.result?.id===id?state.job.result:null);
 if(state.returnToPopulation&&window.OryviaReferencePicker&&selected?.upload){try{window.OryviaReferencePicker.useLibraryReference(selected);goto('population');}catch(err){setError(err);}return;}
 const w=window.OryviaWorkflow?.state;if(!w)return;
 if(w.busy)return setError(t('busyWorkflow'));
 if(referenceApplying)return;
 const row=state.local.find(x=>x.id===id)||(state.job?.result?.id===id?state.job.result:null);if(!row?.workspace_importable)return;
 const originalFiles=JSON.stringify(w.files||[]),originalAssembly=w.assembly,originalResult=w.result,originalGeneration=w.generation;
 referenceApplying=true;
 try{
   const kinds=new Set(['ncbi_reference','gff3','gtf','fasta','assembly_report','sequence_report','feature_table','bed_annotation']);
   const inventory=Array.isArray(w.inventory)?w.inventory:(w.inventory?.files||[]);
   const next=(w.files||[]).filter(f=>{const known=inventory.find(x=>x.name===f.name);return !kinds.has(f.role)&&!kinds.has(f.kind)&&!kinds.has(known?.kind);});
   next.push({...row.upload});
   const inventoryNew=await api('/api/workflow-inspect',{files:next});
   if(window.OryviaWorkflow?.state!==w||w.busy||w.generation!==originalGeneration||JSON.stringify(w.files||[])!==originalFiles||w.assembly!==originalAssembly||w.result!==originalResult)throw Error(t('inputsChanged'));
   if(!Array.isArray(inventoryNew?.files))throw Error(t('invalidInspection'));
   w.files=next;w.inventory=inventoryNew.files||[];w.assembly=row.accession;w.result=null;
   window.dispatchEvent(new CustomEvent('oryvia-reference-selected',{detail:{accession:row.accession,reference_id:id}}));
   goto('workflow');
   await window.OryviaAdvancedWorkflow?.preflight();
 }catch(err){setError(err);}finally{referenceApplying=false;}
}
function chooseUpload(){state.tab='upload';if(!active()){goto('reference-library');}selectTab('upload');document.querySelector('#referenceZipInput')?.click();}
function action(name,node){
 if(name==='retry-catalog')return search(false);
 if(name==='retry-preview')return selectRecord(state.selected);
 if(name==='retry-local')return loadLocal();
 if(name==='clear-search'){state.query='';state.source='all';state.assemblyVersion='all';state.annotated=false;return search(true);}
 if(name==='select')return selectRecord(state.records.find(x=>x.accession===node.dataset.refAccession));
 if(name==='download')return download();if(name==='use')return useReference(node.dataset.refId);
 if(tabs.includes(name))return selectTab(name);
 if(name==='refresh')return loadLocal();
 if(name==='pick-upload')return chooseUpload();
 if(name==='input')return goto('workflow');
 if(name==='next'&&state.next){state.history.push(state.token);state.token=state.next;return search(false);}
 if(name==='previous'&&state.history.length){state.token=state.history.pop();return search(false);}
 if(name==='cancel'&&state.job?.id)return call('cancel',{id:state.job.id}).then(j=>{state.job=j;paint();}).catch(setError);
}
const CATALOG_CACHE='oryvia-reference-catalog-v1';
// The last catalogue fetched on this computer, per taxon, with its date. Only a user's fetch writes it.
function readCatalogCache(taxon){try{const all=JSON.parse(localStorage.getItem(CATALOG_CACHE)||'null');const row=all&&all[taxon];return row&&Array.isArray(row.records)?row:null}catch{return null}}
function writeCatalogCache(taxon,value){try{const all=JSON.parse(localStorage.getItem(CATALOG_CACHE)||'null')||{};all[taxon]={taxon,retrieved_at:value?.retrieved_at||new Date().toISOString(),records:(value?.records||[]).slice(0,20)};localStorage.setItem(CATALOG_CACHE,JSON.stringify(all))}catch{}}
const quickCache=()=>readCatalogCache(state.quickTaxon);
const quickList=()=>state.quick.length?state.quick:(quickCache()?.records||[]);
async function quickLoad(){
 if(offline())return;const id=++quickSequence;state.quickBusy=true;state.error='';mountWorkflow(true);
 try{const taxon=state.quickTaxon;const r=await call('catalog',{taxon,page_size:20});if(id===quickSequence){state.quick=r.records||[];writeCatalogCache(taxon,r)}}
 catch(err){if(id===quickSequence){referenceFailure=null;state.error=String(err.message||err);state.refusal=window.OryviaNetworkPolicy?.refusal(err)||null}}
 finally{if(id===quickSequence){state.quickBusy=false;mountWorkflow(true)}}
}
// Mounting makes no request. The list is the cached one, or an empty state with a fetch button.
function mountWorkflow(refresh=false){
 window.OryviaNetworkPolicy?.ensure?.();
 const host=document.querySelector('#workflowReference');if(!host)return;
 let box=document.querySelector('#workflowReferenceLibrary');if(box&&!refresh)return;
 if(!box){box=document.createElement('section');box.id='workflowReferenceLibrary';box.className='ref-compact';box.dataset.noI18n='true';host.prepend(box);}
 const list=quickList(),cache=state.quick.length?null:quickCache();
 const status=state.quickBusy?'':cache?'<p class="ref-net">'+e(t('cachedAt').replace('{date}',new Date(cache.retrieved_at||0).toLocaleString()))+'</p>':!list.length?'<p class="ref-net">'+e(t('notFetched'))+'</p>':'';
 box.innerHTML='<div class="ref-compact-head"><strong>'+e(t('title'))+'</strong>'+link('https://www.ncbi.nlm.nih.gov/datasets/genome/?taxon=4527','NCBI / NLM / NIH')+'</div><p>'+e(t('scope'))+'</p><div class="ref-compact-selects"><label>'+e(t('taxon'))+'<select data-reference-quick="taxon">'+presetOptions(state.quickTaxon)+'</select></label><label>'+e(t('choose'))+'<select data-reference-quick="assembly"'+(!list.length?' disabled':'')+'><option value="">'+e(t(state.quickBusy?'loading':'choose'))+'</option>'+list.map(r=>'<option value="'+e(r.accession)+'">'+e(recordLabel(r))+'</option>').join('')+'</select></label><small class="ref-net">'+e(t('netPreview'))+'</small></div>'+(window.OryviaNetworkPolicy?.offlineLine()||'')+status+'<div class="ref-compact-actions">'+button('quick-load',t('fetchNcbi'),state.quickBusy||offline())+'<small class="ref-net">'+e(t('netQuick'))+'</small>'+button('quick-catalog',t('completeCatalog'),offline())+'<small class="ref-net">'+e(t('netQuickCatalog'))+'</small>'+button('quick-upload',t('upload'))+'</div>'+(state.error?'<details><summary>'+e(t('error'))+'</summary><pre>'+e(state.error)+'</pre></details>':'');
 box.querySelector('[data-reference-quick="taxon"]').addEventListener('change',ev=>{state.quickTaxon=ev.target.value;state.quick=[];quickSequence++;state.quickBusy=false;mountWorkflow(true);});
 box.querySelector('[data-reference-quick="assembly"]').addEventListener('change',ev=>{const r=quickList().find(x=>x.accession===ev.target.value);if(r){state.tab='catalog';state.taxon=state.quickTaxon;goto('reference-library');selectRecord(r);}});
 box.querySelectorAll('[data-ref-action]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.refAction==='quick-load')quickLoad();if(b.dataset.refAction==='quick-catalog'){state.taxon=state.quickTaxon;state.tab='catalog';goto('reference-library');search(true);}if(b.dataset.refAction==='quick-upload')chooseUpload();}));
}
window.OryviaReferenceLibrary={catalogCache:{key:CATALOG_CACHE,read:readCatalogCache,write:writeCatalogCache},render,mountWorkflow,t,state,translations,search,selectRecord,loadLocal,useReference,chooseUpload,presets,recordLabel};
window.addEventListener('oryvia-language-changed',()=>{paint();mountWorkflow(true);});
window.addEventListener('oryvia-network-changed',()=>{paint();mountWorkflow(true);});
window.addEventListener('oryvia-workflow-settings-changed',()=>queueMicrotask(()=>mountWorkflow()));
})();
