'use strict';
// Compact input/output guides supplement existing page introductions without repeating them.
(() => {
 const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const labels={summary:['输入与输出','輸入與輸出','Inputs and outputs','Entrées et sorties','Entradas y salidas','Sarrerak eta irteerak','Entrades i sortides'],input:['输入','輸入','Input','Entrée','Entrada','Sarrerea','Entrada'],output:['输出','輸出','Output','Sortie','Salida','Irteerea','Sortida']};
 // Each entry is input | output. The purpose remains in the existing page heading.
 const definitions={
 data:[
 '共享样本编号的表型与遗传矩阵；可附加协变量、亲缘、亚群和注释|样本对齐、编码检查与可用模块',
 '共享樣本編號的表現型與遺傳矩陣；可附加共變量、親緣、亞群及註解|樣本對齊、編碼檢查及可用模組',
 'Phenotype and genetic matrices with shared sample IDs; optional covariates, kinship, groups and annotation|Sample alignment, encoding checks and available modules',
 'Matrices phénotypiques et génétiques avec identifiants communs ; covariables, apparentement, groupes et annotations facultatifs|Alignement des échantillons, contrôle du codage et modules disponibles',
 'Matrices fenotípicas y genéticas con identificadores comunes; covariables, parentesco, grupos y anotaciones opcionales|Alineación de muestras, revisión de codificación y módulos disponibles',
 'Fenotipo- eta genetika-matrizeak lagin-ID komunagaz; aukerako kobariableak, ahaidetasuna, taldeak eta anotazinoa|Laginen lerrokatzea, kodeketa-egiaztapena eta modulu erabilgarriak',
 'Matrius fenotípiques i genètiques amb identificadors comuns; covariables, parentiu, grups i anotacions opcionals|Alineació de mostres, revisió del codi i mòduls disponibles'],
 questions:[
 '已核对的输入数据与研究目标|本次分析模块及所需附加数据',
 '已核對的輸入資料與研究目標|本次分析模組及所需附加資料',
 'Checked data and research objectives|Selected modules and their additional input requirements',
 'Données vérifiées et objectifs|Modules choisis et données supplémentaires requises',
 'Datos revisados y objetivos|Módulos elegidos y datos adicionales necesarios',
 'Egiaztatutako datuak eta helburuak|Aukeratutako moduluak eta behar diran datu gehigarriak',
 'Dades revisades i objectius|Mòduls seleccionats i dades addicionals necessàries'],
 run:[
 '已对齐矩阵、模块选择、表型方向和效应单位|关联、后验效应、选定分析与运行记录',
 '已對齊矩陣、模組選擇、表現型方向及效應單位|關聯、後驗效應、選定分析及執行紀錄',
 'Aligned matrices, module choices, trait directions and effect units|Associations, posterior effects, selected analyses and run records',
 'Matrices alignées, modules, directions des caractères et unités|Associations, effets a posteriori, analyses choisies et historique',
 'Matrices alineadas, módulos, direcciones y unidades|Asociaciones, efectos posteriores, análisis y registros',
 'Matrize lerrokatuak, moduluak, noranzkoak eta efektu-unitateak|Asoziazinoak, efektu posteriorrak, analisiak eta erregistroak',
 'Matrius alineades, mòduls, direccions i unitats|Associacions, efectes posteriors, anàlisis i registres'],
 results:[
 '已保存的关联与后验结果|按表型整理的候选表、效应区间、风险及材料支持',
 '已儲存的關聯與後驗結果|按表現型整理的候選表、效應區間、風險及材料支持',
 'Saved association and posterior results|Trait-specific candidate tables, intervals, risk and sample support',
 'Associations et résultats a posteriori enregistrés|Tableaux par caractère, intervalles, risque et support des échantillons',
 'Asociaciones y resultados posteriores guardados|Candidatos por carácter, intervalos, riesgo y apoyo de muestras',
 'Gordetako asoziazinoak eta emaitza posteriorrak|Ezaugarrien araberako hautagaiak, tarteak, arriskua eta laginen euskarria',
 'Associacions i resultats posteriors desats|Candidats per caràcter, intervals, risc i suport de mostres'],
 atlas:[
 '当前结果及候选筛选|联动关系图、效应空间和多表型响应矩阵',
 '目前結果及候選篩選|聯動關係圖、效應空間及多表現型反應矩陣',
 'Current results and candidate filters|Linked networks, effect space and response matrices across traits',
 'Résultats actuels et filtres de candidats|Réseaux liés, espace des effets et matrices de réponses',
 'Resultados actuales y filtros|Redes enlazadas, espacio de efectos y matrices de respuesta',
 'Egungo emaitzak eta hautagaien iragazkiak|Lotutako sareak, efektu-espazioa eta erantzun-matrizeak',
 'Resultats actuals i filtres|Xarxes enllaçades, espai d’efectes i matrius de resposta'],
 biological:[
 '已完成的结果与相应亚群、条件或注释信息|生物学问题、现有证据和对应结果清单',
 '已完成的結果與相應亞群、條件或註解資訊|生物學問題、現有證據及對應結果清單',
 'Completed results with relevant groups, conditions or annotation|Biological questions, available evidence and linked result lists',
 'Résultats et informations sur groupes, conditions ou annotations|Questions biologiques, preuves disponibles et listes liées',
 'Resultados e información de grupos, condiciones o anotaciones|Preguntas biológicas, evidencia disponible y listas relacionadas',
 'Emaitzak eta talde, baldintza edo anotazinoei buruzko datuak|Galdera biologikoak, ebidentzia eta lotutako zerrendak',
 'Resultats i informació de grups, condicions o anotacions|Preguntes biològiques, evidència disponible i llistes relacionades'],
 exploration:[
 '已保存结果及所选探索方法要求的数据|效应阈值、名单风险、联合差异或结构分析的独立结果',
 '已儲存結果及所選探索方法要求的資料|效應門檻、名單風險、聯合差異或結構分析的獨立結果',
 'Saved results and inputs required by the selected exploration|Separate outputs for effect thresholds, list risk, joint contrasts or structure',
 'Résultats enregistrés et entrées de l’exploration choisie|Résultats distincts de seuils d’effet, risque des listes, contrastes ou structure',
 'Resultados guardados y entradas de la exploración elegida|Resultados de umbrales, riesgo de listas, contrastes o estructura',
 'Gordetako emaitzak eta aukeratutako esplorazinoaren sarrerak|Efektu-atalaseen, zerrenda-arriskuaren, kontrasteen edo egituraren emaitzak',
 'Resultats desats i entrades de l’exploració triada|Resultats de llindars, risc de llistes, contrastos o estructura'],
 'formula-diy':[
 '当前结果中的数值字段、公式和接入位置|新增辅助列、计算说明及可复用公式配置',
 '目前結果中的數值欄位、公式及接入位置|新增輔助欄、計算說明及可重用公式設定',
 'Numeric result fields, a formula and its insertion point|Derived columns, calculation notes and reusable formula settings',
 'Champs numériques, formule et point d’insertion|Colonnes dérivées, notes de calcul et paramètres réutilisables',
 'Campos numéricos, fórmula y punto de inserción|Columnas derivadas, notas y configuración reutilizable',
 'Zenbakizko eremuak, formulea eta txertatzeko puntua|Zutabe eratorriak, kalkulu-oharrak eta formula-ezarpen berrerabilgarriak',
 'Camps numèrics, fórmula i punt d’inserció|Columnes derivades, notes i configuració reutilitzable'],
 principles:[
 '演示公式与可调参数|参数变化对应的二维或三维原理示意',
 '示範公式及可調參數|參數變化對應的二維或三維原理示意',
 'Demonstration formulas and adjustable parameters|Interactive 2D or 3D illustrations of the mathematical response',
 'Formules de démonstration et paramètres réglables|Illustrations interactives en 2D ou 3D de la réponse mathématique',
 'Fórmulas de demostración y parámetros ajustables|Ilustraciones interactivas 2D o 3D de la respuesta matemática',
 'Erakustaldiko formulak eta parametro doigarriak|Erantzun matematikoaren 2D edo 3D irudi interaktiboak',
 'Fórmules de demostració i paràmetres ajustables|Il·lustracions interactives 2D o 3D de la resposta matemàtica'],
 figures:[
 '已保存的实际结果、版式与标注选择|图形预览、SVG/PDF/PNG 及对应绘图数据',
 '已儲存的實際結果、版式及標註選擇|圖形預覽、SVG/PDF/PNG 及對應繪圖資料',
 'Saved results, a layout and annotation choices|Figure previews, SVG/PDF/PNG files and the plotted data',
 'Résultats enregistrés, mise en page et annotations|Aperçus, fichiers SVG/PDF/PNG et données représentées',
 'Resultados guardados, diseño y anotaciones|Vistas previas, SVG/PDF/PNG y datos representados',
 'Gordetako emaitzak, diseinua eta anotazinoak|Aurrebistak, SVG/PDF/PNG fitxategiak eta irudiko datuak',
 'Resultats desats, disseny i anotacions|Previsualitzacions, SVG/PDF/PNG i dades representades'],
 methods:[
 '方法卡、公式目录与文献来源|方法用途、变量定义、计算状态与参考资料',
 '方法卡、公式目錄及文獻來源|方法用途、變數定義、計算狀態及參考資料',
 'Method cards, formulas and cited sources|Purpose, variable definitions, implementation status and references',
 'Fiches de méthodes, formules et sources citées|Usage, variables, état d’implémentation et références',
 'Fichas de métodos, fórmulas y fuentes|Uso, variables, estado de implementación y referencias',
 'Metodo-fitxak, formulak eta aipatutako iturriak|Erabilerea, aldagaien definizinoak, ezarpen-egoerea eta erreferentziak',
 'Fitxes de mètodes, fórmules i fonts|Ús, variables, estat d’implementació i referències'],
 history:[
 '本地保存的运行记录|打开已有结果、查看状态或下载完整结果包',
 '本機儲存的執行紀錄|開啟已有結果、查看狀態或下載完整結果包',
 'Locally saved run records|Reopened results, run status and complete result downloads',
 'Historique enregistré localement|Résultats rouverts, état des analyses et téléchargements complets',
 'Registros locales de ejecución|Resultados anteriores, estado y descargas completas',
 'Tokian gordetako exekuzino-erregistroak|Aurreko emaitzak, egoerea eta emaitzen deskarga osoak',
 'Registres locals d’execució|Resultats anteriors, estat i descàrregues completes'],
 feedback:[
 '问题描述、复现步骤和建议|保存在本地的反馈记录',
 '問題描述、重現步驟及建議|儲存在本機的回饋紀錄',
 'Issue descriptions, reproduction steps and suggestions|Feedback records saved locally',
 'Description du problème, étapes et suggestions|Retours enregistrés localement',
 'Descripción, pasos de reproducción y sugerencias|Comentarios guardados localmente',
 'Arazoaren azalpena, urratsak eta iradokizunak|Tokian gordetako iritziak',
 'Descripció, passos de reproducció i suggeriments|Comentaris desats localment'],
 workflow:[
 '表型、基因型；可附加协变量、亲缘和同组装注释|关联位点、可选后验、LD 区间候选基因及图形',
 '表現型、基因型；可附加共變量、親緣及同組裝註解|關聯基因座、可選後驗、LD 區間候選基因及圖形',
 'Phenotypes and genotypes; optional covariates, kinship and matching-assembly annotation|Associated loci, optional posteriors, genes in LD intervals and figures',
 'Phénotypes et génotypes ; covariables, apparentement et annotation du même assemblage facultatives|Loci associés, a posteriori facultatifs, gènes des intervalles LD et figures',
 'Fenotipos y genotipos; covariables, parentesco y anotación del mismo ensamblaje opcionales|Loci asociados, posteriores opcionales, genes en intervalos LD y gráficos',
 'Fenotipoak eta genotipoak; aukerako kobariableak, ahaidetasuna eta muntaketa bereko anotazinoa|Lotutako locusak, aukerako posteriorrak, LD tarteetako geneak eta irudiak',
 'Fenotips i genotips; covariables, parentiu i anotació del mateix assemblatge opcionals|Loci associats, posteriors opcionals, gens en intervals LD i figures'],
 gwas:[
 'rMVP、GEMMA、PLINK 或标准关联结果；后验步骤需要效应与 SE|标准关联表、适用的后验效应和关联图',
 'rMVP、GEMMA、PLINK 或標準關聯結果；後驗步驟需要效應及 SE|標準關聯表、適用的後驗效應及關聯圖',
 'rMVP, GEMMA, PLINK or standard associations; posterior analysis needs effects and SE|Standard association tables, applicable posterior effects and plots',
 'Associations rMVP, GEMMA, PLINK ou standard ; effets et SE pour l’analyse a posteriori|Tableaux standard, effets a posteriori applicables et figures',
 'Asociaciones rMVP, GEMMA, PLINK o estándar; efectos y SE para el posterior|Tablas estándar, efectos posteriores aplicables y gráficos',
 'rMVP, GEMMA, PLINK edo asoziazio estandarrak; efektuak eta SE posteriorretarako|Taula estandarrak, efektu posterior erabilgarriak eta irudiak',
 'Associacions rMVP, GEMMA, PLINK o estàndard; efectes i SE per al posterior|Taules estàndard, efectes posteriors aplicables i gràfics'],
 genomic:[
 '先导位点、基因型与同组装注释；或给定区间与注释|LD 支持区间、重叠基因、注释和基因型覆盖信息',
 '先導基因座、基因型及同組裝註解；或給定區間與註解|LD 支持區間、重疊基因、註解及基因型覆蓋資訊',
 'Lead loci, genotypes and matching annotation; or specified intervals and annotation|LD-supported intervals, overlapping genes, annotation and genotype coverage',
 'Loci principaux, génotypes et annotation correspondante ; ou intervalles définis|Intervalles soutenus par LD, gènes chevauchants, annotations et couverture',
 'Loci principales, genotipos y anotación compatible; o intervalos definidos|Intervalos respaldados por LD, genes solapados, anotaciones y cobertura',
 'Locus nagusiak, genotipoak eta anotazio bateragarria; edo zehaztutako tarteak|LD bidezko tarteak, gainjarritako geneak, anotazinoak eta estaldurea',
 'Loci principals, genotips i anotació compatible; o intervals definits|Intervals amb suport LD, gens solapats, anotacions i cobertura'],
 crossdisciplinary:[
 '保存的后验效应；跨条件计算需确认尺度可比|响应幅度、方向抵消、子空间重合与模型状态一致性',
 '儲存的後驗效應；跨條件計算需確認尺度可比|反應幅度、方向抵消、子空間重合及模型狀態一致性',
 'Saved posterior effects; confirm comparable scales for cross-condition calculations|Response magnitude, directional cancellation, subspace overlap and state agreement',
 'Effets a posteriori enregistrés ; échelles comparables pour les calculs entre conditions|Amplitude, annulation directionnelle, recouvrement des sous-espaces et accord des états',
 'Efectos posteriores guardados; escalas comparables entre condiciones|Amplitud, cancelación direccional, solapamiento de subespacios y acuerdo de estados',
 'Gordetako efektu posteriorrak; baldintzen arteko eskala konparagarriak|Anplitudea, noranzko-ezeztapena, azpiespazioen gainjartzea eta egoeren adostasuna',
 'Efectes posteriors desats; escales comparables entre condicions|Amplitud, cancel·lació direccional, solapament de subespais i acord d’estats'],
 guide:[
 'GWAS 术语与操作问题|术语解释、页面导航与待确认的设置',
 'GWAS 術語與操作問題|術語解釋、頁面導覽與待確認的設定',
 'GWAS terms and practical questions|Definitions, page navigation and settings to confirm',
 'Termes GWAS et questions pratiques|Définitions, navigation et réglages à confirmer',
 'Términos GWAS y preguntas prácticas|Definiciones, navegación y ajustes por confirmar',
 'GWAS terminoak eta erabilera-galderak|Definizinoak, orrietako nabigazinoa eta berresteko ezarpenak',
 'Termes GWAS i preguntes pràctiques|Definicions, navegació i ajusts per confirmar'],
 study:["研究实例中的后验、候选及来源记录|效应排名、生物学结果表及原表下载", "研究實例中的後驗、候選及來源紀錄|效應排名、生物學結果表及原表下載", "Study posteriors, candidates and source records|Effect ranks, biological results and source tables", "Postérieurs, candidats et sources de l’étude|Classements des effets, résultats biologiques et tables sources", "Posteriores, candidatos y fuentes del estudio|Clasificaciones de efectos, resultados biológicos y tablas fuente", "Ikerketaren posteriorrak, hautagaiak eta iturriak|Efektuen sailkapenak, emaitza biologikoak eta jatorrizko taulak", "Posteriors, candidats i fonts de l’estudi|Classificacions d’efectes, resultats biològics i taules font"],
 intake:[
 'Excel、CSV、TSV、VCF 或 PLINK；选择数据类型和字段|标准化预览及送入相应分析页的数据',
 'Excel、CSV、TSV、VCF 或 PLINK；選擇資料類型及欄位|標準化預覽及送入相應分析頁的資料',
 'Excel, CSV, TSV, VCF or PLINK; choose the data type and fields|A standardised preview and data routed to the relevant analysis',
 'Excel, CSV, TSV, VCF ou PLINK ; choisir le type et les champs|Aperçu standardisé et données vers l’analyse correspondante',
 'Excel, CSV, TSV, VCF o PLINK; elegir el tipo y los campos|Vista previa estándar y datos para el análisis correspondiente',
 'Excel, CSV, TSV, VCF edo PLINK; aukeratu mota eta eremuak|Aurrebista estandarra eta dagokion analisirako datuak',
 'Excel, CSV, TSV, VCF o PLINK; triar el tipus i els camps|Previsualització estàndard i dades per a l’anàlisi corresponent']
 };
 definitions['phenotype-graph']=[
 '样本 × 性状矩阵，或同模型的候选效应轮廓；至少 3 个变化性状|带符号相关图、图频率能量、平滑与剩余分量及 PCA',
 '樣本 × 性狀矩陣，或同模型的候選效應輪廓；至少 3 個變化性狀|帶符號相關圖、圖頻率能量、平滑與剩餘分量及 PCA',
 'Samples × traits, or candidate-effect profiles from one model; at least 3 varying traits|Signed correlation graphs, graph-frequency energy, smooth/residual profiles and PCA',
 'Échantillons × caractères, ou profils d’effets d’un même modèle ; au moins 3 caractères variables|Graphes signés, énergie fréquentielle, profils lissés/résidus et PCA',
 'Muestras × caracteres, o perfiles de efectos de un modelo; al menos 3 caracteres variables|Grafos con signo, energía de frecuencia, perfiles suavizados/residuos y PCA',
 'Laginak × ezaugarriak, edo eredu bereko efektu-profilak; gutxienez 3 ezaugarri aldakor|Zeindun grafoak, maiztasun-energia, profil leunduak/hondarrak eta PCA',
 'Mostres × caràcters, o perfils d’efectes d’un model; almenys 3 caràcters variables|Grafs amb signe, energia de freqüència, perfils suavitzats/residus i PCA'
 ];
 const selected=()=>Math.max(0,locales.indexOf(window.OryviaI18n?.locale));
 const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const opened=new Set();let frame=0;
 function install(){
  frame=0;const app=document.getElementById('app'),view=typeof S==='undefined'?null:S.view;
  if(!app||!definitions[view]||!app.children.length)return;
  const key=view+':'+selected(),old=app.querySelector('.module-intro');
  if(old?.dataset.introKey===key)return;
  old?.remove();const [input,output]=definitions[view][selected()].split('|');
  const box=document.createElement('details');box.className='module-intro';box.dataset.noI18n='';box.dataset.introKey=key;box.open=opened.has(view);
  box.innerHTML=`<summary><span aria-hidden="true">ⓘ</span>${escape(labels.summary[selected()])}</summary><div class="module-intro-content"><div><strong>${escape(labels.input[selected()])}</strong><p>${escape(input)}</p></div><span class="module-intro-arrow" aria-hidden="true">→</span><div><strong>${escape(labels.output[selected()])}</strong><p>${escape(output)}</p></div></div>`;
  box.addEventListener('toggle',()=>box.open?opened.add(view):opened.delete(view));
  const head=app.querySelector('.page-head,.page-header,header');
  if(head&&head.parentElement!==document.body&&!head.closest('dialog'))head.after(box);else app.prepend(box);
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(install)};
 new MutationObserver(mutations=>{if(mutations.some(m=>m.type==='childList'&&[...m.addedNodes,...m.removedNodes].some(n=>n.nodeType===1&&!n.classList?.contains('module-intro'))))schedule()}).observe(document.getElementById('app'),{childList:true,subtree:true});
 window.addEventListener('oryvia-language-changed',schedule);schedule();
 window.OryviaModuleIntros={install,definitions,labels,locales};
})();
