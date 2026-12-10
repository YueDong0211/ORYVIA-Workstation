/* Type-first import and explicit row/column mapping. Original uploads remain unchanged. */
(()=>{'use strict';
const langs=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'],D={
dataType:['数据类型','資料類型','Data type','Type de données','Tipo de datos','Datu mota','Tipus de dades'],
title:(globalThis.OryviaRoutes?.names('intake')||[]),
intro:['选择数据类型，扫描文件，再确认每行和每列的含义。标准化结果会进入对应分析页面。','選擇資料類型，掃描檔案，再確認行列含義。標準化結果將進入相應分析頁面。','Choose a data type, scan the file and confirm what rows and columns represent. The standardised table opens in the matching analysis.','Choisissez le type, analysez le fichier et indiquez le sens des lignes et colonnes. La table normalisée rejoint l’analyse adaptée.','Elija el tipo, examine el archivo y confirme filas y columnas. La tabla normalizada pasa al análisis adecuado.','Aukeratu datu mota, irakurri fitxategia eta zehaztu errenkadak eta zutabeak. Taula analisi egokira doa.','Trieu el tipus, examineu el fitxer i confirmeu files i columnes. La taula normalitzada passa a l’anàlisi adequada.'],
phenotype:['表型','表現型','Phenotype','Phénotype','Fenotipo','Fenotipoa','Fenotip'],genotype:['基因型','基因型','Genotype','Génotype','Genotipo','Genotipoa','Genotip'],haplotype:['单倍型矩阵','單倍型矩陣','Haplotype matrix','Matrice d’haplotypes','Matriz de haplotipos','Haplotipo-matrizea','Matriu d’haplotips'],gwas:['已有 GWAS 结果','已有 GWAS 結果','Existing GWAS results','Résultats GWAS','Resultados GWAS','GWAS emaitzak','Resultats GWAS'],annotation:['参考序列与注释','參考序列與註解','Reference and annotation','Référence et annotation','Referencia y anotación','Erreferentzia eta anotazinoa','Referència i anotació'],variant_map:['位点坐标表','基因座標表','Variant coordinates','Coordonnées des variants','Coordenadas de variantes','Aldaeren koordenatuak','Coordenades de variants'],covariates:['协变量','共變量','Covariates','Covariables','Covariables','Kobariableak','Covariables'],kinship:['亲缘关系矩阵','親緣關係矩陣','Kinship matrix','Matrice d’apparentement','Matriz de parentesco','Ahaidetasun-matrizea','Matriu de parentiu'],
choose:['选择文件并扫描','選擇檔案並掃描','Choose and scan files','Choisir et examiner','Elegir y examinar','Aukeratu eta irakurri','Tria i examina'],format:['格式类型','格式類型','Format type','Type de format','Tipo de formato','Formatu mota','Tipus de format'],auto:['自动识别','自動識別','Auto-detect','Détection automatique','Detección automática','Detekzino automatikoa','Detecció automàtica'],matrix:['数值矩阵','數值矩陣','Numeric matrix','Matrice numérique','Matriz numérica','Zenbakizko matrizea','Matriu numèrica'],category:['Hap 类别名称','Hap 類別名稱','Haplotype categories','Catégories d’haplotypes','Categorías de haplotipos','Haplotipo-kategoriak','Categories d’haplotips'],binary:['0/1 携带','0/1 攜帶','0/1 presence','Présence 0/1','Presencia 0/1','0/1 presentzia','Presència 0/1'],
sheet:['工作表','工作表','Worksheet','Feuille','Hoja','Orria','Full'],header:['列名所在行','欄名所在行','Header row','Ligne d’en-tête','Fila de encabezado','Goiburuko errenkada','Fila de capçalera'],orientation:['行列含义','行列含義','Row and column meaning','Sens des lignes et colonnes','Significado de filas y columnas','Errenkaden eta zutabeen esanahia','Significat de files i columnes'],samples_rows:['每行一个样本；列为性状或位点','每行一個樣本；欄為性狀或基因座','Rows are samples; columns are traits or loci','Lignes : échantillons ; colonnes : caractères ou loci','Filas: muestras; columnas: caracteres o loci','Errenkadak: laginak; zutabeak: ezaugarriak edo locusak','Files: mostres; columnes: caràcters o loci'],samples_columns:['每列一个样本；行为性状或位点','每欄一個樣本；列為性狀或基因座','Columns are samples; rows are traits or loci','Colonnes : échantillons ; lignes : caractères ou loci','Columnas: muestras; filas: caracteres o loci','Zutabeak: laginak; errenkadak: ezaugarriak edo locusak','Columnes: mostres; files: caràcters o loci'],long:['长表：样本、性状或位点、数值','長表：樣本、性狀或基因座、數值','Long table: sample, feature, value','Table longue : échantillon, variable, valeur','Tabla larga: muestra, variable, valor','Taula luzea: lagina, aldagaia, balioa','Taula llarga: mostra, variable, valor'],table:['保留列式结果表','保留欄式結果表','Keep a record table','Conserver une table de résultats','Mantener tabla de resultados','Mantendu emaitzen taula','Mantén la taula de resultats'],id:['标识列（样本或行名称）','識別欄（樣本或列名稱）','Identifier column (sample or row name)','Colonne d’identification','Columna de identificador','Identifikatzaile-zutabea','Columna d’identificador'],values:['保留的数值列／样本列','保留的數值欄／樣本欄','Value or sample columns to keep','Colonnes à conserver','Columnas que se conservarán','Gordetako zutabeak','Columnes que es conservaran'],feature:['性状／位点名称列','性狀／基因座名稱欄','Trait or locus column','Colonne caractère ou locus','Columna de carácter o locus','Ezaugarri edo locus zutabea','Columna de caràcter o locus'],value:['数值列','數值欄','Value column','Colonne de valeur','Columna de valor','Balio-zutabea','Columna de valor'],missing:['缺失值标记（逗号分隔）','缺失值標記（逗號分隔）','Missing tokens (comma-separated)','Valeurs manquantes (séparées par virgules)','Valores faltantes (separados por comas)','Falta diran balioak (komaz bereizita)','Valors mancants (separats per comes)'],preview:['预览标准表','預覽標準表','Preview standard table','Aperçu de la table','Vista previa de tabla','Ikusi taula estandarra','Previsualitza la taula'],apply:['确认并送入分析','確認並送入分析','Confirm and use in analysis','Confirmer et utiliser','Confirmar y usar','Berretsi eta erabili','Confirma i utilitza'],original:['原文件预览','原檔案預覽','Original file preview','Aperçu du fichier original','Vista del archivo original','Jatorrizko fitxategia','Vista del fitxer original'],standard:['转换后的预览','轉換後的預覽','Converted preview','Aperçu après conversion','Vista convertida','Bihurtutako aurrebista','Vista convertida'],inspect:['重新扫描','重新掃描','Rescan','Réexaminer','Examinar de nuevo','Irakurri barriro','Torna a examinar'],status:['已导入；继续添加配套文件或进入分析。','已匯入；繼續新增配套檔案或進入分析。','Imported. Add companion files or continue to analysis.','Importé. Ajoutez les fichiers associés ou poursuivez.','Importado. Añada archivos asociados o continúe.','Inportauta. Gehitu beste fitxategiak edo jarraitu.','Importat. Afegiu fitxers associats o continueu.'],continue:['前往分析页面','前往分析頁面','Continue to analysis','Continuer vers l’analyse','Ir al análisis','Joan analisira','Ves a l’anàlisi'],originalHelp:['原文件保留；不会自动合并重复样本或填补缺失值。','原檔案保留；不會自動合併重複樣本或填補缺失值。','Original files are retained. Repeated samples are not merged and missing values are not imputed.','Les originaux sont conservés, sans fusion de répétitions ni imputation.','Se conservan los originales, sin fusionar réplicas ni imputar valores.','Jatorrizkoak gordetzen dira; ez dira errepikapenak batu edo falta diran balioak bete.','Es conserven els originals, sense fusionar rèpliques ni imputar valors.'],tableHelp:['Excel、CSV、TSV 可选择工作表、列名行和行列方向。VCF、PLINK 按其标准结构读取。','Excel、CSV、TSV 可選工作表、欄名列及方向。VCF、PLINK 按標準結構讀取。','Excel, CSV and TSV allow sheet, header and orientation mapping. VCF and PLINK retain their standard structure.','Excel, CSV et TSV : feuille, en-tête et orientation configurables. Structure standard pour VCF et PLINK.','Excel, CSV y TSV: hoja, encabezado y orientación. VCF y PLINK conservan su estructura.','Excel, CSV eta TSV: orria, goiburua eta orientazinoa. VCF eta PLINK: egitura estandarra.','Excel, CSV i TSV: full, capçalera i orientació. VCF i PLINK mantenen l’estructura.'],delimiter:['分隔符','分隔符','Delimiter','Séparateur','Separador','Bereizlea','Separador'],encoding:['文本编码','文字編碼','Text encoding','Encodage','Codificación','Testu-kodeketa','Codificació']};
Object.assign(D,{
categoricalCovariates:['分类协变量','分類共變量','Categorical covariates','Covariables catégorielles','Covariables categóricas','Kobariable kategorikoak','Covariables categòriques'],
categoricalHelp:['勾选批次、类别等字段，检查数据时按类别编码；数值协变量保持不勾选。','勾選批次、類別等欄位，檢查資料時依類別編碼；數值共變量保持未勾選。','Select batch or category fields to encode as categories during data validation. Leave numerical covariates unselected.','Sélectionnez les lots ou catégories à coder lors de la validation. Laissez les covariables numériques décochées.','Seleccione lotes o categorías para codificar durante la validación. No marque las covariables numéricas.','Hautatu lote edo kategoria eremuak balidazinoan kodetzeko. Ez markau zenbakizko kobariableak.','Seleccioneu lots o categories per codificar en validar les dades. No marqueu covariables numèriques.'],
destination:['用于哪项分析','用於哪項分析','Analysis destination','Analyse de destination','Análisis de destino','Analisiaren helmuga','Anàlisi de destinació'],
data:['单倍型—表型分析','單倍型—表現型分析','Haplotype–phenotype analysis','Analyse haplotype–phénotype','Análisis haplotipo–fenotipo','Haplotipo–fenotipo analisia','Anàlisi haplotip–fenotip'],
workflow:['基因型—表型分析','基因型—表現型分析','Genotype–phenotype analysis','Analyse génotype–phénotype','Análisis genotipo–fenotipo','Genotipo–fenotipo analisia','Anàlisi genotip–fenotip'],
destinationHelp:['文件只加入所选分析；可在另一流程中再次导入。','檔案僅加入所選分析；可於另一流程再次匯入。','Files are added only to the selected analysis. Import them again to use another workflow.','Les fichiers sont ajoutés uniquement à l’analyse choisie. Réimportez-les pour un autre parcours.','Los archivos se añaden solo al análisis elegido. Importe de nuevo para otro flujo.','Fitxategiak aukeratutako analisira baino ez dira gehitzen. Beste prozesu baterako, inportau barriro.','Els fitxers s’afegeixen només a l’anàlisi triada. Torneu a importar-los per a un altre flux.'],
groups:['材料亚群','材料亞群','Sample groups','Groupes d’échantillons','Grupos de muestras','Lagin-taldeak','Grups de mostres'],
hap_annotation:['Hap 与基因注释表','Hap 與基因註解表','Hap and gene metadata','Métadonnées Hap et gènes','Metadatos de Hap y genes','Hap eta geneen metadatuak','Metadades de Hap i gens'],
metadataHelp:['对应 Hap ID，可附基因 ID、OG 和参考标签。OG 可留空。','對應 Hap ID，可附基因 ID、OG 及參考標籤。OG 可留空。','Map Hap IDs; gene IDs, OG and reference labels are optional.','Associez les ID Hap ; les ID de gènes, OG et références sont facultatifs.','Asocie ID Hap; los ID génicos, OG y referencias son opcionales.','Lotu Hap IDak; gene IDak, OG eta erreferentziak aukerakoak dira.','Associeu ID Hap; els ID de gens, OG i referències són opcionals.'],
groupHelp:['选择样本编号与亚群列；其他选中的字段保留。','選擇樣本編號與亞群欄；其他選取欄位保留。','Map sample IDs and groups; other selected fields are retained.','Associez les identifiants et groupes ; les autres champs sélectionnés sont conservés.','Asocie identificadores y grupos; se conservan los demás campos seleccionados.','Lotu lagin IDak eta taldeak; beste eremu hautatuak gordeten dira.','Associeu identificadors i grups; es conserven els altres camps triats.'],
metadataMapping:['字段对应','欄位對應','Field mapping','Correspondance des champs','Correspondencia de campos','Eremuen parekatzea','Correspondència de camps'],
sample_id:['样本编号','樣本編號','Sample ID','Identifiant d’échantillon','ID de muestra','Laginaren IDa','ID de mostra'],
group:['亚群名称','亞群名稱','Group','Groupe','Grupo','Taldea','Grup'],
hap_id:['Hap ID','Hap ID','Hap ID','ID Hap','ID Hap','Hap IDa','ID Hap'],
gene_id:['基因 ID（可选）','基因 ID（可選）','Gene ID (optional)','ID de gène (facultatif)','ID génico (opcional)','Genearen IDa (aukerakoa)','ID de gen (opcional)'],
og_id:['OG（可选）','OG（可選）','OG (optional)','OG (facultatif)','OG (opcional)','OG (aukerakoa)','OG (opcional)'],
reference_label:['参考标签（可选）','參考標籤（可選）','Reference label (optional)','Référence (facultatif)','Referencia (opcional)','Erreferentzia (aukerakoa)','Referència (opcional)'],
unmapped:['不映射','不對應','Not mapped','Non associé','Sin asociar','Parekatze barik','Sense associar'],
tableRequired:['此数据类型需要 Excel、CSV 或 TSV 表格。','此資料類型需要 Excel、CSV 或 TSV 表格。','This data type requires an Excel, CSV or TSV table.','Ce type de données nécessite une table Excel, CSV ou TSV.','Este tipo necesita una tabla Excel, CSV o TSV.','Datu mota honek Excel, CSV edo TSV taula behar dau.','Aquest tipus necessita una taula Excel, CSV o TSV.'],
oneTable:['每次选择一份表格，以核对行列含义。','每次選取一份表格，以核對行欄含義。','Choose one table at a time to map its rows and columns.','Choisissez une table à la fois pour vérifier ses lignes et colonnes.','Elija una tabla cada vez para verificar filas y columnas.','Aukeratu taula bat bakotxean, lerroak eta zutabeak egiaztatzeko.','Trieu una taula cada vegada per comprovar files i columnes.'],
waitAnalysis:['请等待当前分析完成后更换输入。','請等待目前分析完成後更換輸入。','Wait for the current analysis before changing its inputs.','Attendez la fin de l’analyse avant de modifier les entrées.','Espere a que termine el análisis antes de cambiar entradas.','Itxaron analisia amaitu arte, sarrerak aldatu aurretik.','Espereu que acabi l’anàlisi abans de canviar entrades.']
});
Object.assign(D,{
uploadStep:['上传文件','上傳檔案','Upload files','Importer les fichiers','Subir archivos','Igo fitxategiak','Puja fitxers'],
formatStep:['确认格式','確認格式','Confirm format','Confirmer le format','Confirmar formato','Berretsi formatua','Confirma el format'],
reviewStep:['核对数据','核對資料','Review data','Vérifier les données','Revisar datos','Egiaztau datuak','Revisa les dades'],
chooseType:['更改数据类型','變更資料類型','Change data type','Changer le type','Cambiar tipo de datos','Aldatu datu mota','Canvia el tipus de dades'],
layout:['行列与字段','行欄及欄位','Layout and fields','Disposition et champs','Disposición y campos','Diseinua eta eremuak','Disposició i camps'],
reading:['文件读取设置','檔案讀取設定','File reading settings','Paramètres de lecture','Opciones de lectura','Irakurketa-ezarpenak','Opcions de lectura'],
rescanNeeded:['读取设置已更改；重新扫描后继续。','讀取設定已變更；重新掃描後繼續。','Reading settings changed. Rescan to continue.','Paramètres de lecture modifiés. Réexaminez pour continuer.','Cambió la lectura. Examine de nuevo para continuar.','Irakurketa-ezarpenak aldatu dira. Irakurri barriro jarraitzeko.','Han canviat les opcions de lectura. Torneu a examinar per continuar.'],
tab:['制表符','定位字元','Tab','Tabulation','Tabulación','Tabulazinoa','Tabulació'],comma:['逗号','逗號','Comma','Virgule','Coma','Koma','Coma'],semicolon:['分号','分號','Semicolon','Point-virgule','Punto y coma','Puntu eta koma','Punt i coma'],
rows:['数据行','資料列','Data rows','Lignes de données','Filas de datos','Datu-errenkadak','Files de dades'],columns:['数据列','資料欄','Columns','Colonnes','Columnas','Zutabeak','Columnes'],missingCount:['缺失值','缺失值','Missing values','Valeurs manquantes','Valores faltantes','Falta diran balioak','Valors mancants'],
identifier:['标识字段','識別欄位','Identifier field','Champ identifiant','Campo identificador','Identifikatzaile-eremua','Camp identificador'],
processing:['正在处理文件…','正在處理檔案…','Processing files…','Traitement des fichiers…','Procesando archivos…','Fitxategiak prozesetan…','Processant fitxers…'],
inputsChanged:['分析输入已更改，请重新导入这份文件。','分析輸入已變更，請重新匯入此檔案。','Analysis inputs changed. Import this file again.','Les entrées ont changé. Réimportez ce fichier.','Las entradas cambiaron. Importe el archivo de nuevo.','Analisi-sarrerak aldatu dira. Inportau fitxategia barriro.','Les entrades han canviat. Torneu a importar el fitxer.'],
conversionRequired:['该格式需要先转换，再重新导入。','此格式需先轉換，再重新匯入。','Convert this format before importing it.','Convertissez ce format avant de l’importer.','Convierta este formato antes de importarlo.','Bihurtu formatu hau inportau aurretik.','Convertiu aquest format abans d’importar-lo.'],
requestFailed:['文件处理失败，请重试。','檔案處理失敗，請重試。','File processing failed. Try again.','Le traitement a échoué. Réessayez.','Falló el procesamiento. Inténtelo de nuevo.','Fitxategiaren prozesuak huts egin dau. Saiatu barriro.','Ha fallat el processament. Torneu-ho a provar.'],
technicalDetails:['错误详情','錯誤詳細資料','Error details','Détails de l’erreur','Detalles del error','Errorearen xehetasunak','Detalls de l’error']
});
const t=k=>D[k]?.[Math.max(0,langs.indexOf(window.OryviaI18n?.locale))]||k,e=esc;
const I={role:'phenotype',format:'auto',source:null,scan:null,preview:null,config:{},error:'',errorKey:'',busy:false,target:'workflow',destination:'workflow',status:'',generation:0,needsScan:false,imported:[]};
const roles=['phenotype','genotype','haplotype','gwas','annotation','variant_map','covariates','kinship','groups','hap_annotation'];
const sharedRoles=['phenotype','covariates','kinship'];
const metadataRole=()=>['groups','hap_annotation'].includes(I.role);
const backendRole=()=>I.role==='hap_annotation'?'annotation':I.role;
const destination=()=>['haplotype','groups','hap_annotation'].includes(I.role)?'data':I.role==='gwas'?'gwas':sharedRoles.includes(I.role)?I.destination:'workflow';
function targetMarkup(){const target=destination();return `<div class="intake-destination"><label>${t('destination')}<select id="intakeTarget" ${sharedRoles.includes(I.role)?'':'disabled'}>${(target==='gwas'?['gwas']:['workflow','data']).map(v=>`<option value="${v}" ${v===target?'selected':''}>${t(v)}</option>`).join('')}</select></label><small>${t('destinationHelp')}</small></div>`}
function metadataMarkup(){if(!metadataRole())return'';const required=I.role==='groups'?['sample_id','group']:['hap_id'],fields=I.role==='groups'?required:[...required,'gene_id','og_id','reference_label'];return `<fieldset class="intake-metadata"><legend>${t('metadataMapping')}</legend><p>${t(I.role==='groups'?'groupHelp':'metadataHelp')}</p><div class="intake-fields">${fields.map(k=>`<label>${t(k)}${required.includes(k)?' *':''}<select data-im="${k}"><option value="">${t('unmapped')}</option>${I.scan.headers.map((h,i)=>`<option value="${i}" ${I.config.column_mapping?.[k]===i?'selected':''}>${i+1} · ${e(h||'—')}</option>`).join('')}</select></label>`).join('')}</div></fieldset>`}
function categoricalMarkup(){if(I.role!=='covariates'||destination()!=='data'||!I.preview)return'';return `<fieldset class="intake-metadata"><legend>${t('categoricalCovariates')}</legend><p>${t('categoricalHelp')}</p><div class="intake-columns">${I.preview.headers.slice(1).map(h=>`<label><input type="checkbox" data-icat="${e(h)}" ${(I.config.categorical_covariates||[]).includes(h)?'checked':''}>${e(h)}</label>`).join('')}</div></fieldset>`}
function localError(key){return Object.assign(Error(t(key)),{intakeKey:key})}
function inputMutable(target=destination()){if(target==='workflow'&&(OryviaWorkflow.state.busy||OryviaWorkflow.hasPendingJob?.()))throw localError('waitAnalysis');if(target==='data'&&S.job&&['queued','running'].includes(S.job.status))throw localError('waitAnalysis');if(target==='gwas'&&OryviaGwas.state.busy)throw localError('waitAnalysis')}
const clone=value=>JSON.parse(JSON.stringify(value));
const signature=()=>JSON.stringify({role:I.role,format:I.format,destination:destination(),source:I.source?.upload_id,config:I.config});
function invalidate(){I.generation++;I.busy=false;I.preview=null;I.error='';I.errorKey='';I.status=''}
function begin(){const ticket={generation:++I.generation,signature:signature()};I.busy=true;I.error='';I.errorKey='';return ticket}
const current=ticket=>ticket.generation===I.generation&&ticket.signature===signature();
 function finish(ticket){
  if(ticket.generation!==I.generation)return;
  I.busy=false;render();
  if(I.errorKey==='binary_call_contains_two'){
   document.querySelector('#intakeFormat')?.focus();
  }else if(I.error){
   const card=document.querySelector('.input-diagnostic');
   card?.focus?.({preventScroll:true});
   card?.scrollIntoView?.({block:'center',behavior:'instant'});
  }
 }
 function failure(ticket,error){
  if(!current(ticket))return;
  I.error=error.message;I.issue=error;I.errorKey=error.intakeKey||'requestFailed';
  if(error.code==='binary_call_contains_two'){
   I.errorKey=error.code;
   const help=window.OryviaPopulation?.t('binaryConflict');
   if(help)I.error+=' '+help;
  }
 }

function grid(headers,rows){return `<div class="intake-table" tabindex="0" role="region" aria-label="${e(t('preview'))}"><table><thead><tr>${headers.map(h=>`<th>${e(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td title="${e(v)}">${e(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function stepHeading(number,key,detail=''){return `<div class="intake-step-heading"><span aria-hidden="true">${number}</span><div><h2>${t(key)}</h2>${detail?`<p class="intake-filename">${e(detail)}</p>`:''}</div></div>`}
function diagnosticMarkup(){
 if(!I.error)return '';
 const known=I.errorKey&&I.errorKey!=='requestFailed'&&D[I.errorKey];
 const issue=I.issue||{message:I.error};
 const fallback=known?t(I.errorKey):I.error;
 return window.OryviaInputDiagnostic?.card(issue,{message:fallback,filename:I.source?.name||I.attemptedName})
   || `<div class="intake-error" role="alert"><p>${e(fallback)}</p></div>`;
}
function scanWarnings(){
 const scan=I.scan;
 if(!scan)return '';
 const relevant=I.role==='groups'?['sample_id','group']:I.role==='hap_annotation'?['hap_id','gene_id','og_id','reference_label']:
   I.role==='gwas'?['marker_id','chromosome','position','p_value','beta','se','effect_allele','other_allele']:
   I.role==='variant_map'?['marker_id','chromosome','position']:['sample_id'];
 const issues=(scan.diagnostics||[]).filter(issue=>{
   if(issue.field&&!relevant.includes(issue.field))return false;
   if(issue.field==='sample_id'&&Number.isInteger(I.config.id_column))return false;
   if(Number.isInteger(I.config.column_mapping?.[issue.field]))return false;
   return true;
 });
 if(scan.headers.length&&!Number.isInteger(I.config.id_column)&&!issues.some(issue=>issue.field===relevant[0])){
   issues.unshift({code:'missing_column',field:relevant[0]});
 }
 return issues.slice(0,4).map(issue=>window.OryviaInputDiagnostic?.card(issue,{
   filename:I.source?.name,focus:issue.field===relevant[0]?'[data-ic="id_column"]':
     ['group','gene_id','og_id','hap_id','reference_label'].includes(issue.field)?`[data-im="${issue.field}"]`:undefined
 })||'').join('');
}
function mapping(){
 const s=I.scan,c=I.config,options=selected=>`<option value="" ${Number.isInteger(selected)?'':'selected'}>${t('unmapped')}</option>`+s.headers.map((v,i)=>`<option value="${i}" ${i===selected?'selected':''}>${i+1} · ${e(v||'—')}</option>`).join('');
 return `<section class="intake-panel intake-mapping">${stepHeading('02','formatStep',I.source.name)}<fieldset class="intake-edit-fields" ${I.busy?'disabled':''}><legend class="intake-field-heading">${t('reading')}</legend><div class="intake-fields intake-reader-fields">${s.sheets.length?`<label>${t('sheet')}<select data-ic="sheet">${s.sheets.map(v=>`<option ${v===c.sheet?'selected':''}>${e(v)}</option>`).join('')}</select></label>`:''}<label>${t('header')}<input data-ic="header_row" type="number" min="1" value="${c.header_row}"></label><label>${t('delimiter')}<select data-ic="delimiter">${['auto','tab','comma','semicolon'].map(v=>`<option value="${v}" ${v===c.delimiter?'selected':''}>${t(v)}</option>`).join('')}</select></label><label>${t('encoding')}<select data-ic="encoding">${['auto','utf-8-sig','utf-16','gb18030'].map(v=>`<option value="${v}" ${v===c.encoding?'selected':''}>${v==='auto'?t(v):v}</option>`).join('')}</select></label></div><div class="intake-rescan-row"><button class="button" id="intakeRescan">${t('inspect')}</button>${I.needsScan?`<p role="status">${t('rescanNeeded')}</p>`:''}</div><details><summary>${t('original')} · ${s.profiled_rows??s.rows} × ${s.columns}</summary>${grid(s.preview[0]||[],s.preview.slice(1))}</details><h3 class="intake-field-heading">${t('layout')}</h3><div class="intake-fields"><label>${t('orientation')}<select data-ic="orientation" ${metadataRole()?'disabled':''}>${['samples_rows','samples_columns','long','table'].map(v=>`<option value="${v}" ${c.orientation===v?'selected':''}>${t(v)}</option>`).join('')}</select></label><label>${t('id')}<select data-ic="id_column">${options(c.id_column)}</select></label>${c.orientation==='long'?`<label>${t('feature')}<select data-ic="feature_column">${options(c.feature_column)}</select></label><label>${t('value')}<select data-ic="value_column">${options(c.value_column)}</select></label>`:''}<label>${t('missing')}<input id="intakeMissing" value="${e(c.missing_tokens.join(','))}"></label></div><fieldset class="intake-columns"><legend>${t('values')}</legend>${s.headers.map((v,i)=>`<label><input type="checkbox" data-iv="${i}" ${c.value_columns.includes(i)?'checked':''} ${i===c.id_column?'disabled':''}>${e(v||'—')}</label>`).join('')}</fieldset>${metadataMarkup()}<div class="intake-actions"><button id="intakePreview" class="button primary" ${I.needsScan||!Number.isInteger(c.id_column)?'disabled':''}>${t('preview')} →</button></div></fieldset></section>`;
}
function review(){const p=I.preview;return `<section class="intake-panel intake-review">${stepHeading('03','reviewStep',I.source.name)}<dl class="intake-summary">${[['rows',p.receipt.rows],['columns',p.receipt.columns],['missingCount',p.receipt.missing_values],['identifier',p.headers[0]]].map(([key,value])=>`<div><dt>${t(key)}</dt><dd>${e(value??'—')}</dd></div>`).join('')}</dl><h3>${t('standard')}</h3>${grid(p.headers,p.preview)}<fieldset class="intake-edit-fields" ${I.busy?'disabled':''}>${categoricalMarkup()}<p class="intake-note">${t('originalHelp')}</p><div class="intake-actions"><div><span>${t('destination')} · ${t(destination())}</span>${window.OryviaProject?.summary()||''}</div><button id="intakeApply" class="button primary">${t('apply')} →</button></div></fieldset></section>`}
function render(){
 if(S.view!=='intake')return;
 const stage=I.preview||I.status?2:I.scan?1:0;
 document.querySelector('#app').innerHTML=`<section class="data-intake" data-intake-native data-no-i18n aria-busy="${I.busy}"><header><h1>${t('title')}</h1><p>${t('intro')}</p></header>${window.OryviaProject?.markup('intakeProjectName',!I.source&&!Object.keys(S.files||{}).length&&!(window.OryviaWorkflow?.state.files||[]).length)||''}<ol class="intake-steps" aria-label="${e(t('title'))}">${['uploadStep','formatStep','reviewStep'].map((k,i)=>`<li ${stage===i?'aria-current="step"':''} data-complete="${i<stage}"><b>${i+1}</b><span>${t(k)}</span></li>`).join('')}</ol><section class="intake-panel intake-upload">${stepHeading('01','uploadStep')}<div class="intake-selected-type"><strong>${t(I.role)}</strong><span>${D[I.format]?t(I.format):e(I.format)}</span></div><details class="intake-type-choice"><summary>${t('chooseType')}</summary><div class="intake-types" data-detail-grouped="true">${roles.map(r=>`<button type="button" data-ir="${r}" aria-pressed="${r===I.role}">${t(r)}</button>`).join('')}</div></details>${targetMarkup()}<label class="intake-format">${t('format')}<select id="intakeFormat">${(I.role==='genotype'?['auto','VCF','PLINK','matrix']:I.role==='haplotype'?['binary','matrix','category']:['auto','XLS / XLSX','CSV / TSV','long']).map(v=>`<option value="${v}" ${v===I.format?'selected':''}>${D[v]?t(v):v}</option>`).join('')}</select></label><div class="intake-upload-row"><div><p>${t('tableHelp')}</p>${I.source?`<p class="intake-filename">${e(I.source.name)}</p>`:''}</div><label class="button primary" data-intake-upload role="button" tabindex="${I.busy?'-1':'0'}" aria-disabled="${I.busy}" for="intakeFiles">${t('choose')}<input id="intakeFiles" type="file" tabindex="-1" ${['genotype','annotation'].includes(I.role)?'multiple':''} ${I.busy?'disabled':''}></label></div>${I.status?`<div class="intake-complete" role="status"><p>${t('status')}</p>${I.imported.length?`<ul>${I.imported.map(name=>`<li>${e(name)}</li>`).join('')}</ul>`:''}<button class="button primary" id="intakeContinue">${t('continue')} →</button></div>`:''}</section>${I.busy?`<div class="intake-progress" role="status"><span>${t('processing')}</span><progress aria-label="${e(t('processing'))}"></progress></div>`:''}${diagnosticMarkup()}${scanWarnings()}${I.scan?mapping():''}${I.preview?review():''}</section>`;
 window.OryviaProject?.bind();
  document.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>open(b.dataset.ir,{target:I.destination}));
 document.querySelector('#intakeTarget').onchange=ev=>{invalidate();I.destination=ev.target.value;render()};
 document.querySelector('#intakeFormat').onchange=ev=>{invalidate();I.format=ev.target.value;if(I.scan){I.config.hap_encoding=I.format==='category'?'categorical':I.format==='binary'?'binary':'dosage';if(I.format==='long'&&!metadataRole())I.config.orientation='long'}render()};
 document.querySelector('#intakeFiles').onchange=ev=>upload([...ev.target.files]);
 const uploadButton=document.querySelector('[data-intake-upload]');
 uploadButton?.addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)&&ev.target===uploadButton){ev.preventDefault();if(!I.busy)document.querySelector('#intakeFiles').click()}});
 uploadButton?.addEventListener('dragover',ev=>{ev.preventDefault();ev.dataTransfer.dropEffect=I.busy?'none':'copy'});
 uploadButton?.addEventListener('drop',ev=>{ev.preventDefault();if(!I.busy)void upload([...ev.dataTransfer.files])});
 document.querySelector('#intakeContinue')?.addEventListener('click',()=>goto(I.target));
 document.querySelector('#intakeRescan')?.addEventListener('click',()=>scan(false));
 document.querySelectorAll('[data-icat]').forEach(n=>n.onchange=()=>{I.config.categorical_covariates=[...document.querySelectorAll('[data-icat]:checked')].map(x=>x.dataset.icat)});
 document.querySelectorAll('[data-im]').forEach(n=>n.onchange=()=>{invalidate();I.config.column_mapping||={};if(n.value==='')delete I.config.column_mapping[n.dataset.im];else{I.config.column_mapping[n.dataset.im]=+n.value;if(+n.value!==+I.config.id_column&&!I.config.value_columns.includes(+n.value))I.config.value_columns.push(+n.value)}render()});
 document.querySelectorAll('[data-ic]').forEach(n=>n.onchange=()=>{invalidate();const k=n.dataset.ic;I.config[k]=['header_row','id_column','feature_column','value_column'].includes(k)?(n.value===''?null:+n.value):n.value;if(['header_row','sheet','delimiter','encoding'].includes(k))I.needsScan=true;if(metadataRole())I.config.orientation='table';if(k==='id_column')I.config.value_columns=I.scan.headers.map((_,i)=>i).filter(i=>i!==I.config.id_column);render()});
 document.querySelectorAll('[data-iv]').forEach(n=>n.onchange=()=>{invalidate();const i=+n.dataset.iv;I.config.value_columns=n.checked?[...new Set([...I.config.value_columns,i])].sort((a,b)=>a-b):I.config.value_columns.filter(v=>v!==i);render()});
 document.querySelector('#intakeMissing')?.addEventListener('change',ev=>{invalidate();I.config.missing_tokens=ev.target.value.split(',');I.needsScan=true;render()});
 document.querySelector('#intakePreview')?.addEventListener('click',preview);document.querySelector('#intakeApply')?.addEventListener('click',apply);
}
async function scanTable(ticket,reset){
 const config={...clone(I.config),role:backendRole(),analysis_destination:destination()},previous=I.scan;
 const s=await api('/api/table-inspect',{upload_id:I.source.upload_id,config});if(!current(ticket))return;
 if(reset){const identityField=I.role==='hap_annotation'?'hap_id':['gwas','variant_map'].includes(I.role)?'marker_id':'sample_id';const choices=s.field_candidates?.[identityField]||[];const id=choices.length===1?choices[0].index:s.suggested.id_column;I.config={role:backendRole(),analysis_destination:destination(),sheet:s.sheet,header_row:1,delimiter:'auto',encoding:'auto',id_column:id,orientation:['gwas','variant_map'].includes(I.role)||metadataRole()?'table':I.format==='long'?'long':'samples_rows',value_columns:s.headers.map((_,i)=>i).filter(i=>i!==id),feature_column:1,value_column:2,missing_tokens:['','NA','N/A','NaN','null','.'],hap_encoding:I.format==='category'?'categorical':I.format==='binary'?'binary':'dosage'};
  if(metadataRole()){I.config.column_mapping={};for(const k of (I.role==='groups'?['sample_id','group']:['hap_id','gene_id','og_id','reference_label'])){const choices=s.field_candidates?.[k]||[];if(choices.length===1)I.config.column_mapping[k]=choices[0].index}}
 }else if(JSON.stringify(s.headers)!==JSON.stringify(previous?.headers)){
  const previousName=previous?.headers[I.config.id_column];
  const matches=s.headers.map((name,i)=>name===previousName?i:-1).filter(i=>i>=0);
  I.config.id_column=matches.length===1?matches[0]:s.suggested.id_column;
  I.config.value_columns=s.headers.map((_,i)=>i).filter(i=>i!==I.config.id_column);I.config.column_mapping={};
 }
 I.scan=s;I.needsScan=false;ticket.signature=signature();
}
async function scan(reset=true){if(I.busy||!I.source)return;I.preview=null;const ticket=begin();render();try{await scanTable(ticket,reset)}catch(error){failure(ticket,error)}finally{finish(ticket)}}
async function commitWorkflow(additions,ticket){
 const W=OryviaWorkflow.state;inputMutable('workflow');const before=JSON.stringify(W.files);let files=[...W.files];
 for(const file of additions){files=files.filter(f=>f.name!==file.name);files.push(file)}
 const inspected=await api('/api/workflow-inspect',{files});if(ticket&&!current(ticket))return false;
 inputMutable('workflow');if(JSON.stringify(W.files)!==before)throw localError('inputsChanged');
 W.files=files;W.inventory=inspected.files;return true;
}
async function upload(files){
 if(I.busy||!files.length)return;
 I.status='';I.attemptedName=files.length===1?files[0].name:'';I.source=null;I.scan=null;I.preview=null;I.config={};I.needsScan=false;I.imported=[];const ticket=begin();render();
 try{inputMutable();const additions=[];
  for(const f of files){const u=await OryviaUploads.upload(f);if(!current(ticket))return;
   const info=(await api('/api/workflow-inspect',{files:[u]})).files[0];if(!current(ticket))return;
   if(['spreadsheet','table_or_unknown','dosage_matrix','variant_map'].includes(info.kind)&&I.role!=='annotation'){
    if(files.length>1)throw localError('oneTable');I.source=u;ticket.signature=signature();await scanTable(ticket,true);return;
   }
   if(!['annotation','genotype'].includes(I.role))throw localError('tableRequired');
   if(info.supported===false)throw localError('conversionRequired');
   const role=I.role==='annotation'?(info.kind==='ncbi_reference'?'ncbi_reference':''):I.role;additions.push({...u,role});
  }
  if(await commitWorkflow(additions,ticket)){I.target='workflow';I.status='done';I.imported=additions.map(f=>f.name)}
 }catch(error){failure(ticket,error)}finally{finish(ticket)}
}
async function preview(){
 if(I.busy||!I.source||!I.scan||I.needsScan)return;
 I.config.analysis_destination=destination();I.preview=null;const ticket=begin(),config=clone(I.config);render();
 try{const result=await api('/api/table-preview',{upload_id:I.source.upload_id,config});if(current(ticket))I.preview=result}catch(error){failure(ticket,error)}finally{finish(ticket)}
}
async function addWorkflow(file,info){return commitWorkflow([file])}
async function apply(){
 if(I.busy||!I.source||!I.preview||I.needsScan)return;
 const target=destination(),role=backendRole();I.config.analysis_destination=target;const ticket=begin(),config=clone(I.config),headers=[...I.preview.headers];render();
  try{inputMutable(target);const r=await api('/api/table-normalize',{upload_id:I.source.upload_id,config,include_text:target==='gwas'});if(!current(ticket))return;inputMutable(target);
   if(target==='data'){S.files[role]={filename:r.name,upload_id:r.upload_id};if(['phenotype','haplotype'].includes(role))S.options[role+'_orientation']='samples_rows';if(role==='haplotype')S.options.hap_encoding=config.hap_encoding;if(role==='covariates')S.options.categorical_covariates=(config.categorical_covariates||[]).filter(h=>headers.includes(h));S.dataset=null;S.preview=null;
  }else if(target==='gwas'){Object.assign(OryviaGwas.state,{requestEpoch:(OryviaGwas.state.requestEpoch||0)+1,text:r.text,filename:r.name,format:'auto',mapping:{},result:null,posterior:null,dirty:true,error:''});
  }else if(!await commitWorkflow([{...r,role}],ticket))return;
  I.target=target;I.status='done';I.imported=[r.name];I.scan=null;I.preview=null;
 }catch(error){failure(ticket,error)}finally{finish(ticket)}
}
function open(role='phenotype',options={}){
 invalidate();I.role=roles.includes(role)?role:'phenotype';const target=typeof options==='string'?options:options.target;
 if(['data','workflow'].includes(target))I.destination=target;else if(['data','questions','run','results'].includes(S.view))I.destination='data';else if(S.view==='workflow')I.destination='workflow';
 I.format=role==='haplotype'?'binary':'auto';I.scan=null;I.source=null;I.config={};I.needsScan=false;I.imported=[];goto('intake');
}
window.OryviaIntake={open,render,state:I,t,translations:D,addWorkflow,destination,upload,scan,preview,apply,invalidate};
window.addEventListener('oryvia-language-changed',()=>{if(S.view==='intake')render()});
})();
