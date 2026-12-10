(() => {
'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 collectionMenu:['有设计、目标和各补测组的成本','有設計、目標及各補測組的成本','Design, target contrast and costed collection blocks','Plan, contraste cible et coût des blocs de mesure','Diseño, contraste objetivo y costes de los bloques','Diseinua, helburuko kontrastea eta blokeen kostuak','Disseny, contrast objectiu i costos dels blocs'],
 collectionPlan:['高阶对比的最低成本补测','高階對比的最低成本補測','Minimum-cost follow-up measurements','Mesures complémentaires à coût minimal','Mediciones adicionales de coste mínimo','Kostu txikieneko neurketa osagarriak','Mesures addicionals de cost mínim'],
 rCollection:['用相同列编码写出各组设计行。比较可组合的补测组总成本；如果全部组仍不足，计算会给出可复核的零空间方向。','用相同欄位編碼寫出各組設計列。比較可組合補測組的總成本；如果全部組仍不足，計算會給出可複核的零空間方向。','Use the same design coding for each block. Compare total costs across combinations; if the full menu fails, inspect its null-space certificate.','Gardez le même codage et comparez le coût des combinaisons. Si tous les blocs échouent, vérifiez le certificat dans le noyau du plan.','Mantenga la misma codificación y compare costes. Si todos los bloques son insuficientes, compruebe el certificado del espacio nulo.','Erabili kodeketa bera bloke guztietan eta alderatu kostuak. Bloke guztiak nahikoak ez badira, aztertu espazio nuluko ziurtagiria.','Manteniu la mateixa codificació i compareu costos. Si tots els blocs són insuficients, comproveu el certificat de l’espai nul.'],
 title:['按研究问题选方法','按研究問題選方法','Choose a method by question','Choisir selon la question','Elegir según la pregunta','Aukeratu galderaren arabera','Trieu segons la pregunta'],
 qLabel:['想解决什么问题？','想解決什麼問題？','What do you want to learn?','Que cherchez-vous à savoir ?','¿Qué quiere averiguar?','Zer jakin nahi duzu?','Què voleu esbrinar?'],
 eLabel:['你有哪些证据？','你有哪些證據？','What evidence do you have?','De quelles données disposez-vous ?','¿De qué datos dispone?','Zer ebidentzia duzu?','De quines dades disposeu?'],
 choose:['请选择','請選擇','Select…','Sélectionner…','Seleccione…','Hautatu…','Seleccioneu…'],
 open:['打开方法','開啟方法','Open method','Ouvrir la méthode','Abrir el método','Ireki metodoa','Obriu el mètode'],
 back:['返回问题选择','返回問題選擇','Back to question','Revenir à la question','Volver a la pregunta','Itzuli galderara','Torneu a la pregunta'],
 need:['还需要哪些资料','還需要哪些資料','What to add','Données à ajouter','Datos que faltan','Falta diren datuak','Dades que falten'],
 weak:['识别或比较区域弱信号','辨認或比較區域弱訊號','Detect or compare weak regional signals','Détecter ou comparer des signaux régionaux faibles','Detectar o comparar señales regionales débiles','Eskualdeko seinale ahulak hauteman edo alderatu','Detectar o comparar senyals regionals febles'],
 evo:['追溯功能性状的获得、丢失或保留','追溯功能性狀的獲得、丟失或保留','Trace trait gains, losses or retention','Retracer les gains, pertes ou maintiens de caractères','Reconstruir ganancias, pérdidas o conservación de caracteres','Ezaugarrien irabaziak, galerak edo atxikipena aztertu','Reconstruir guanys, pèrdues o conservació de caràcters'],
 measure:['选择下一次测量的位置或通道','選擇下一次測量的位置或通道','Choose the next measurement location or channel','Choisir le prochain point ou canal de mesure','Elegir la próxima posición o canal de medición','Hurrengo neurketaren kokapena edo kanala hautatu','Triar la propera posició o canal de mesura'],
 correct:['评价原值和修正值，或复核罕见观测','評估原值和修正值，或複核罕見觀測','Assess a correction or check a rare observation','Évaluer une correction ou vérifier une observation rare','Evaluar una corrección o revisar una observación rara','Zuzenketa ebaluatu edo behaketa arraroa egiaztatu','Avaluar una correcció o revisar una observació rara'],
 blanks:['预设信号模板，另有独立空白对照','預設訊號模板，另有獨立空白對照','Prespecified template and independent blanks','Gabarit prédéfini et témoins blancs indépendants','Plantilla predefinida y blancos independientes','Aldez aurreko txantiloia eta kontrol zuri independenteak','Plantilla predefinida i blancs independents'],
 signed:['预设效应方向、有符号关联分数及匹配的 LD','預設效應方向、有符號關聯分數及匹配的 LD','Prespecified directions, signed scores and matched LD','Directions prédéfinies, scores signés et LD apparié','Direcciones predefinidas, puntuaciones con signo y LD concordante','Aurrez zehaztutako norabideak, zeinudun puntuazioak eta LD bateragarria','Direccions predefinides, puntuacions amb signe i LD concordant'],
 two:['两个独立研究的同一区域，已对齐变异及等位基因','兩個獨立研究的同一區域，已對齊變異及等位基因','Two independent studies with aligned variants and alleles in one region','Deux études indépendantes, variants et allèles alignés dans une région','Dos estudios independientes con variantes y alelos alineados en una región','Bi ikerketa independente, eskualde bereko aldaera eta alelo lerrokatuekin','Dos estudis independents amb variants i al·lels alineats en una regió'],
 peak:['只有一个可疑的峰','只有一個可疑的峰','Only a candidate peak','Un seul pic candidat','Solo un pico candidato','Gailur hautagai bat soilik','Només un pic candidat'],
 tree:['有根树、枝长单位和叶端二态性状','有根樹、枝長單位和葉端二態性狀','Rooted tree, branch units and binary tip observations','Arbre enraciné, unité des branches et états binaires aux feuilles','Árbol enraizado, unidad de las ramas y caracteres binarios en las puntas','Zuhaitz errotua, adarren unitatea eta puntako bi egoerako behaketak','Arbre arrelat, unitat de les branques i caràcters binaris als extrems'],
 pairs:['祖先共线锚点、成对区块及独立功能注释','祖先共線錨點、成對區塊及獨立功能註解','Ancestral synteny anchors, paired blocks and independent functional annotations','Ancres de synténie ancestrale, blocs appariés et annotations fonctionnelles indépendantes','Anclajes de sintenia ancestral, bloques pareados y anotaciones funcionales independientes','Arbasoen sintenia-aingurak, bloke parekatuak eta funtzio-anotazio independenteak','Ancoratges de sintènia ancestral, blocs aparellats i anotacions funcionals independents'],
 absent:['只有注释缺失','只有註解缺失','Only a gap in annotation','Une lacune d’annotation seulement','Solo falta una anotación','Anotazio bat falta da soilik','Només hi falta una anotació'],
 design:['已给定目标对比及候选通道的噪声、成本','已給定目標對比及候選通道的雜訊、成本','Target contrast, candidate channel noise and costs','Contraste cible, bruit et coûts des canaux candidats','Contraste objetivo, ruido y costes de los canales candidatos','Helburuko kontrastea, kanalen zarata eta kostuak','Contrast objectiu, soroll i costos dels canals candidats'],
 observed:['只有已有测量结果','只有現有測量結果','Existing measurements only','Mesures existantes seulement','Solo mediciones existentes','Lehendik egindako neurketak soilik','Només mesures existents'],
 hold:['两套预测在相同留出样本上有独立观测结局','兩套預測在相同保留樣本上有獨立觀測結局','Both predictions share held-out samples with independently measured outcomes','Deux prédictions sur les mêmes échantillons réservés avec résultats mesurés indépendamment','Ambas predicciones comparten muestras reservadas con resultados medidos de forma independiente','Bi iragarpenek probako lagin berak eta emaitza independenteak dituzte','Ambdues prediccions comparteixen mostres reservades amb resultats mesurats independentment'],
 repeat:['同一材料有独立重复测量','同一材料有獨立重複測量','Independent repeats on the same material','Répétitions indépendantes sur le même matériel','Réplicas independientes del mismo material','Material beraren neurketa errepikatu independenteak','Rèpliques independents del mateix material'],
 rare:['只有偏离群体趋势的单条记录','只有偏離族群趨勢的單筆記錄','A single observation far from the group trend','Une observation éloignée de la tendance du groupe','Una observación alejada de la tendencia del grupo','Taldearen joeratik urrun dagoen behaketa bakarra','Una observació allunyada de la tendència del grup'],
 matched:['匹配滤波与空白校准','匹配濾波與空白校準','Matched filter with blank calibration','Filtre adapté étalonné sur blancs','Filtro adaptado con calibración por blancos','Iragazki egokitua eta kontrol zurien kalibrazioa','Filtre adaptat amb calibratge per blancs'],
 ld:['指定方向的区域 LD 检验','指定方向的區域 LD 檢驗','Directional regional LD test','Test régional directionnel avec LD','Prueba regional direccional con LD','Eskualdeko LD proba norabideduna','Prova regional direccional amb LD'],
 coloc:['区域共定位','區域共定位','Regional colocalization','Colocalisation régionale','Colocalización regional','Eskualdeko kokapen bateratua','Colocalització regional'],
 binary:['树上二态性状的获得与丢失','樹上二態性狀的獲得與丟失','Binary trait gains and losses on a tree','Gains et pertes d’un caractère binaire sur un arbre','Ganancias y pérdidas de un carácter binario en un árbol','Bi egoerako ezaugarriaren irabaziak eta galerak zuhaitzean','Guanys i pèrdues d’un caràcter binari en un arbre'],
 syn:['成对区块的功能保留','成對區塊的功能保留','Functional retention in paired blocks','Maintien fonctionnel dans des blocs appariés','Retención funcional en bloques pareados','Atxikipen funtzionala bloke parekatuetan','Retenció funcional en blocs aparellats'],
 obs:['候选观测通道比较','候選觀測通道比較','Compare candidate measurement channels','Comparer les canaux de mesure candidats','Comparar canales de medición candidatos','Neurketa-kanal hautagaiak alderatu','Comparar canals de mesura candidats'],
 risk:['留出样本上的成对损失比较','保留樣本上的成對損失比較','Paired loss on held-out samples','Pertes appariées sur des échantillons réservés','Pérdidas pareadas en muestras reservadas','Galera parekatua probako laginetan','Pèrdues aparellades en mostres reservades'],
 qc:['独立重复测量核查','獨立重複測量核查','Independent repeat assessment','Vérifier les répétitions indépendantes','Verificar las mediciones repetidas independientes','Neurketa errepikatu independenteak egiaztatu','Verificar les mesures repetides independents'],
 rBlanks:['用独立空白估计模板响应在无信号时的分布。','用獨立空白估計模板響應在無訊號時的分布。','Use blanks to estimate how the template scores under noise alone.','Estimez sur les blancs la réponse du gabarit au bruit seul.','Use los blancos para estimar la respuesta de la plantilla al ruido.','Erabili kontrol zuriak txantiloiak zarata hutsari ematen dion erantzuna estimatzeko.','Useu els blancs per estimar la resposta de la plantilla al soroll.'],
 rSigned:['按预设方向汇总证据，使用匹配的 LD 计算该方向的噪声方差。','按預設方向彙總證據，使用匹配的 LD 計算該方向的雜訊變異數。','Combine scores in the prespecified direction and use matched LD for its noise variance.','Combinez les scores dans la direction prédéfinie et estimez leur variance de bruit avec le LD apparié.','Combine las puntuaciones según la dirección predefinida y use el LD para su varianza bajo ruido.','Konbinatu puntuazioak aurrez zehaztutako norabidean eta erabili LD bateragarria zarataren bariantzarako.','Combineu les puntuacions segons la direcció predefinida i useu el LD per a la variància sota soroll.'],
 rTwo:['比较两个性状共享或各有区域信号的证据；多信号模式还需要各研究匹配的 LD。','比較兩個性狀共用或各有區域訊號的證據；多訊號模式另需各研究匹配的 LD。','Compare evidence for shared and distinct regional signals. The multi-signal option needs matched LD for each study.','Comparez les indices de signaux communs ou distincts. Le mode multisignal exige un LD propre à chaque étude.','Compare señales compartidas y distintas. El modo multiseñal requiere LD correspondiente a cada estudio.','Alderatu seinale partekatuen eta bereizien ebidentzia. Seinale anitzeko aukerak ikerketa bakoitzari dagokion LD behar du.','Compareu senyals compartits i diferents. El mode multisenyal requereix LD concordant per a cada estudi.'],
 rPeak:['保留此峰。检验区域信号，可补同源有符号 LD 或独立空白；分辨具体位点还需位点级证据。','保留此峰。檢驗區域訊號，可補同源有符號 LD 或獨立空白；區辨具體基因座另需基因座層級證據。','Retain the peak. Add matched signed LD or independent blanks for a regional test. Resolving variants requires variant-level evidence.','Conservez le pic. Ajoutez le LD signé correspondant ou des blancs indépendants pour le test régional. La localisation précise exige des données par variant.','Conserve el pico. Añada LD con signo concordante o blancos independientes para la prueba regional. Localizar variantes exige datos por variante.','Gorde gailurra. Eskualdeko probarako, gehitu zeinudun LD bateragarria edo kontrol zuri independenteak. Aldaerak bereizteko, aldaera mailako datuak behar dira.','Conserveu el pic. Afegiu LD amb signe concordant o blancs independents per a la prova regional. Localitzar variants requereix dades per variant.'],
 rTree:['注明两种转变速率、枝长单位和根先验，可估计各分枝的状态概率、转变次数和驻留时间。','註明兩種轉變速率、枝長單位和根先驗，可估計各分枝的狀態機率、轉變次數和駐留時間。','Specify both transition rates, branch units and a root prior to estimate branch states, transition counts and dwell times.','Précisez les deux taux, l’unité des branches et l’a priori à la racine pour estimer états, transitions et durées de séjour.','Indique ambas tasas, la unidad de las ramas y la distribución a priori en la raíz para estimar estados, transiciones y tiempos de permanencia.','Zehaztu bi trantsizio-tasak, adarren unitatea eta erroko aurretiazko banaketa, egoerak, trantsizio kopuruak eta egonaldiak estimatzeko.','Indiqueu ambdues taxes, la unitat de les branques i la distribució a priori a l’arrel per estimar estats, transicions i temps de permanència.'],
 rPairs:['比较配对区块内的功能保留，同时核查拷贝及可判读区间。','比較配對區塊內的功能保留，同時核查拷貝及可判讀區間。','Compare retention within paired blocks, accounting for copies and callable coverage.','Comparez la rétention dans les blocs appariés en tenant compte des copies et de la couverture interprétable.','Compare la retención en bloques pareados teniendo en cuenta copias y cobertura evaluable.','Alderatu atxikipena bloke parekatuetan, kopiak eta ebaluatu daitekeen estaldura kontuan hartuta.','Compareu la retenció en blocs aparellats tenint en compte còpies i cobertura avaluable.'],
 rAbsent:['补充可比较的锚点与可检测范围，或给出有根树和实测叶端性状。缺失注释本身不能区分功能丢失与漏检。','補充可比較的錨點和可偵測範圍，或提供有根樹與實測葉端性狀。缺失註解本身無法區分功能喪失與漏檢。','Add comparable anchors and callable coverage, or a rooted tree with observed tip states. Missing annotation alone cannot distinguish loss from nondetection.','Ajoutez des ancres et une couverture interprétable, ou un arbre enraciné et des états observés. Une annotation absente peut aussi refléter une non-détection.','Añada anclajes y cobertura evaluable, o un árbol enraizado con estados observados. La falta de anotación también puede deberse a una omisión.','Gehitu aingura konparagarriak eta estaldura ebaluagarria edo zuhaitz errotua eta puntako egoera behatuak. Anotazio faltak berez ez ditu galera eta ez-detekzioa bereizten.','Afegiu ancoratges i cobertura avaluable, o un arbre arrelat amb estats observats. La manca d’anotació també pot reflectir una omissió.'],
 rDesign:['用指定噪声和成本，比较各候选通道对目标量不确定性的预期降低。','用指定雜訊和成本，比較各候選通道對目標量不確定性的預期降低。','Compare the expected reduction in target uncertainty under the stated channel noise and cost.','Comparez la réduction attendue de l’incertitude de la cible selon le bruit et le coût des canaux.','Compare la reducción esperada de incertidumbre del objetivo según el ruido y coste de cada canal.','Alderatu helburuaren ziurgabetasunaren espero den murrizketa, kanal bakoitzaren zarata eta kostua kontuan hartuta.','Compareu la reducció esperada d’incertesa de l’objectiu segons el soroll i el cost de cada canal.'],
 rObserved:['提供目标对比、可选测量通道，以及各通道的噪声与成本，才能比较下一次测量。','提供目標對比、可選測量通道，以及各通道的雜訊與成本，才能比較下一次測量。','Define the target contrast, candidate channels and their noise and costs before choosing the next measurement.','Indiquez le contraste cible, les canaux candidats, leur bruit et leur coût pour choisir la prochaine mesure.','Defina el contraste objetivo, los canales, su ruido y sus costes para elegir la próxima medición.','Zehaztu helburuko kontrastea, kanal hautagaiak, haien zarata eta kostuak hurrengo neurketa aukeratzeko.','Definiu el contrast objectiu, els canals, el soroll i els costos per triar la propera mesura.'],
 rHold:['在相同材料或分组上比较两套预测的损失，保留原值，并声明留出设计与结局单位。','在相同材料或分組上比較兩套預測的損失，保留原值，並聲明保留樣本的設計與結局單位。','Compare prediction loss on the same materials or groups. Keep the raw values and specify holdout design and outcome units.','Comparez les pertes sur les mêmes matériaux ou groupes. Conservez les données brutes et précisez le plan de validation et l’unité du résultat.','Compare pérdidas en los mismos materiales o grupos. Conserve los datos originales y declare el diseño de validación y las unidades del resultado.','Alderatu galerak material edo talde beretan. Gorde jatorrizko balioak eta zehaztu probaren diseinua eta emaitzaren unitateak.','Compareu pèrdues en els mateixos materials o grups. Conserveu les dades originals i declareu el disseny de validació i les unitats del resultat.'],
 rRepeat:['让独立复测区分可重复的稀有观测和测量异常，原值由研究者决定是否修正。','以獨立複測區分可重現的罕見觀測和測量異常，由研究者決定是否修正原值。','Use independent repeats to assess reproducibility of a rare observation. The researcher chooses whether to correct it.','Vérifiez la reproductibilité de l’observation rare par des répétitions indépendantes. La correction reste à votre choix.','Evalúe la reproducibilidad de la observación rara mediante replicaciones independientes. Usted decide si aplica una corrección.','Erabili errepikapen independenteak behaketa arraroa errepikatzen den ebaluatzeko. Ikertzaileak aukeratzen du zuzentzea.','Avalueu la reproductibilitat de l’observació rara amb rèpliques independents. Vosaltres decidiu si la corregiu.'],
 rRare:['保留原始记录和来源。可加入同材料的独立复测、批次或采集记录，再判断罕见表型或测量错误。','保留原始紀錄和來源。可加入同材料的獨立複測、批次或採集紀錄，再判斷罕見表現型或測量錯誤。','Keep the observation and its provenance. Add independent repeats, batch or collection records to distinguish rare biology from measurement error.','Conservez la donnée et sa provenance. Ajoutez répétitions indépendantes, lots ou relevés pour distinguer caractère rare et erreur de mesure.','Conserve la observación y su origen. Añada replicaciones independientes o registros de lote y toma para distinguir un carácter raro de un error.','Gorde behaketa eta jatorria. Gehitu errepikapen independenteak edo lote eta bilketa datuak, ezaugarri arraroa eta neurketa-akatsa bereizteko.','Conserveu l’observació i l’origen. Afegiu rèpliques independents o registres de lot i presa per distingir un caràcter rar d’un error.'],
 predict:['预测新地点或新组的结局','預測新地點或新組的結果','Predict outcomes in new groups','Prédire dans de nouveaux groupes','Predecir en grupos nuevos','Talde berrietan iragarri','Predir en grups nous'],
 allocate:['给各抽样层分配固定样本数','為各抽樣層分配固定樣本數','Allocate a fixed sample size across strata','Répartir un effectif fixé entre strates','Distribuir una muestra fija entre estratos','Lagin finkoa geruzen artean banatu','Repartir una mostra fixa entre estrats'],
 identify:['判断数据能否区分指定效应','判斷資料能否區分指定效應','Check if a specified effect can be distinguished','Vérifier si un effet est estimable','Comprobar si se distingue un efecto','Efektu bat bereiz daitekeen egiaztatu','Comprovar si es pot distingir un efecte'],
 labelled:['有独立组标签、数值特征和实测结局','有獨立組標籤、數值特徵及實測結果','Independent group labels, numeric predictors and outcomes','Groupes indépendants, prédicteurs numériques et résultats','Grupos independientes, predictores numéricos y resultados','Talde independenteak, zenbakizko aldagaiak eta emaitzak','Grups independents, predictors numèrics i resultats'],
 ungrouped:['无法确认哪些记录属于同一组','無法確認哪些紀錄屬於同一組','Related rows cannot yet be grouped','Les observations liées ne sont pas regroupées','Aún no se conocen los grupos de filas relacionadas','Ez dakigu zein errenkada diren talde berekoak','Encara no es coneixen els grups de files relacionades'],
 sizesSD:['有各层人数、规划标准差，同单位成本','有各層人數、規劃標準差，每單位成本相同','Stratum sizes and planning SDs, equal unit costs','Effectifs, écarts-types prévus et coûts unitaires égaux','Tamaños, desviaciones previstas y costes unitarios iguales','Geruzen tamainak, desbideratzeak eta unitateko kostu bera','Mides, desviacions previstes i costos unitaris iguals'],
 unknownSD:['缺少非普查层的规划标准差','缺少非普查層的規劃標準差','Planning SDs missing for non-census strata','Écarts-types manquants pour les strates non exhaustives','Faltan desviaciones en estratos sin censo','Desbideratzeak falta dira zentsurik gabeko geruzetan','Falten desviacions en estrats sense cens'],
 carriers:['有两个候选的携带列、协变量及观测状态','有兩個候選的攜帶欄、共變項及觀測狀態','Two carrier columns, covariates and observation status','Deux colonnes de portage, covariables et état d’observation','Dos columnas de portadores, covariables y estado de observación','Bi eramaile-zutabe, kobariableak eta behaketa-egoera','Dues columnes de portadors, covariables i estat d’observació'],
 contrast:['有个体基因型、表型和预先指定的联合对比','有個體基因型、表現型及預先指定的聯合對比','Individual genotypes and phenotypes with a prespecified joint contrast','Génotypes et phénotypes individuels, contraste conjoint prédéfini','Genotipos y fenotipos individuales con contraste conjunto predefinido','Banakoen genotipoak eta fenotipoak, aurrez zehaztutako kontrastearekin','Genotips i fenotips individuals amb contrast conjunt predefinit'],
 fittedOnly:['只有拟合系数或正则化预测','只有擬合係數或正則化預測','Only fitted coefficients or regularized predictions','Coefficients ajustés ou prédictions régularisées seulement','Solo coeficientes ajustados o predicciones regularizadas','Doitutako koefizienteak edo iragarpen erregularizatuak soilik','Només coeficients ajustats o prediccions regularitzades'],
 treePrediction:['分组验证决策树','分組驗證決策樹','Decision tree with group holdout','Arbre de décision validé par groupes','Árbol de decisión validado por grupos','Taldeka baliozkotutako erabaki-zuhaitza','Arbre de decisió validat per grups'],
 strataPlan:['分层抽样的整数分配','分層抽樣的整數分配','Integer allocation for stratified sampling','Allocation entière par strate','Asignación entera por estrato','Laginketa geruzatuaren esleipen osoa','Assignació entera per estrat'],
 carriersCheck:['两列携带效应的可辨识性','兩欄攜帶效應的可辨識性','Identifiability of two carrier effects','Identifiabilité de deux effets de portage','Identificabilidad de dos efectos de portadores','Bi eramaile-efekturen identifikagarritasuna','Identificabilitat de dos efectes de portadors'],
 contrastCheck:['联合效应中的可估计 GLS 对比','聯合效應中的可估計 GLS 對比','Estimable GLS contrasts in joint effects','Contrastes GLS estimables dans les effets conjoints','Contrastes GLS estimables en efectos conjuntos','Efektu bateratuen GLS kontraste estimagarriak','Contrastos GLS estimables en efectes conjunts'],
 rLabelled:['整组留出，内层选深度，外层和训练均值比较；保留最终树和验证结果。','整組保留，內層選深度，外層和訓練平均值比較；保存最終樹及驗證結果。','Hold out whole groups, tune depth inside and compare with a training mean outside.','Réservez des groupes entiers, réglez la profondeur à l’intérieur et comparez à la moyenne à l’extérieur.','Reserve grupos completos, ajuste la profundidad dentro y compare con la media fuera.','Utzi talde osoak proban, doitu sakonera barruan eta alderatu batezbestekoarekin kanpoan.','Reserveu grups complets, ajusteu la profunditat a dins i compareu amb la mitjana a fora.'],
 rUngrouped:['先定义未来预测对象及独立组；同材料的重复记录不可分到训练与验证两边。','先定義未來預測對象及獨立組；同材料的重複紀錄不可分到訓練與驗證兩邊。','Define the prediction target and independent groups before splitting repeated observations.','Définissez la cible et les groupes indépendants avant de séparer les observations répétées.','Defina la población objetivo y los grupos antes de dividir observaciones repetidas.','Definitu iragarpen-helburua eta talde independenteak behaketa errepikatuak banatu aurretik.','Definiu l’objectiu i els grups independents abans de dividir observacions repetides.'],
 rSizesSD:['在整数上下界内，最小化分层总体均值的预计方差；按层独立、不放回抽样。','在整數上下界內最小化分層總體平均值的預計變異數；各層獨立、不放回抽樣。','Minimize planned variance of the population mean with bounded, independent sampling without replacement.','Minimisez la variance prévue de la moyenne avec un tirage indépendant sans remise par strate.','Minimice la varianza prevista de la media con muestreo independiente sin reemplazo.','Minimizatu batezbestekoaren aurreikusitako bariantza geruza bakoitzean ordezkapenik gabe laginduta.','Minimitzeu la variància prevista de la mitjana amb mostreig independent sense reemplaçament.'],
 rUnknownSD:['从先导样本或外部研究补充同单位的标准差。只有各层人数时，比例分配可作参照，无法确认最优。','從先導樣本或外部研究補充同單位標準差。只有各層人數時，比例分配可作參照，無法確認最優。','Use a pilot or external source for common-unit SDs. With sizes alone, proportional allocation is only a reference.','Ajoutez des écarts-types d’un pilote ; sans eux, l’allocation proportionnelle reste une référence.','Estime las desviaciones con un piloto; sin ellas, la asignación proporcional solo sirve de referencia.','Lortu desbideratzeak lagin pilotutik; bestela, esleipen proportzionala erreferentzia hutsa da.','Afegiu desviacions d’un pilot; sense elles, l’assignació proporcional és només una referència.'],
 rCarriers:['检查条件投影后的秩与携带交叉格。只在有新独立方向时，补测才可能分开两个效应。','檢查條件投影後的秩及攜帶交叉格。只有新的獨立方向才可能分開兩個效應。','Check residualized rank and carrier cells. Measurements that add an independent design direction can separate effects.','Vérifiez le rang résiduel et les cellules de portage. Une nouvelle direction indépendante peut séparer les effets.','Compruebe el rango residual y las combinaciones de portadores. Una dirección independiente puede separar efectos.','Egiaztatu hondar-heina eta eramaile-konbinazioak. Norabide independente berri batek efektuak bereiz ditzake.','Comproveu el rang residual i les combinacions de portadors. Una direcció independent pot separar efectes.'],
 rContrast:['在联合效应输入中选择可估计 GLS 对比，核对指定目标是否与设计的零空间正交，并检查有效自由度。','在聯合效應輸入中選擇可估計 GLS 對比，核對目標是否與設計的零空間正交，並檢查有效自由度。','Use estimable GLS contrasts in Joint effects. Check whether the target is orthogonal to the design null space and inspect residual degrees of freedom.','Utilisez les contrastes GLS estimables et vérifiez le noyau du plan et les degrés de liberté résiduels.','Use contrastes GLS estimables y compruebe el espacio nulo y los grados de libertad residuales.','Erabili GLS kontraste estimagarriak; egiaztatu diseinuaren nukleoa eta hondar-askatasun graduak.','Utilitzeu contrastos GLS estimables i comproveu l’espai nul i els graus de llibertat residuals.'],
 rFittedOnly:['先补设计矩阵或携带格、目标对比和协变量。惩罚项可以选出一个解，不能补上数据没有观测的方向。','先補設計矩陣或攜帶格、目標對比及共變項。懲罰項可選出一個解，無法補上資料未觀測的方向。','Add the design, target contrast and covariates. A penalty can select a solution without supplying missing information.','Ajoutez le plan, le contraste et les covariables. Une pénalité ne fournit pas l’information manquante.','Añada el diseño, el contraste y las covariables. La penalización no aporta la información que falta.','Gehitu diseinua, kontrastea eta kobariableak. Zigorrak ez du falta den informazioa gehitzen.','Afegiu el disseny, el contrast i les covariables. Una penalització no aporta la informació que falta.']
};
// Rows bind an evidence choice to a catalogue route and (where available) its existing option.
// The option is a focus target. The picker never invokes it or changes any analysis input.
const questions={
 weak:{
  blanks:{method:'matched_filter',name:'matched',reason:'rBlanks',option:'extended'},
  signed:{method:'regional_ld_sensitivity',name:'ld',reason:'rSigned',option:'templates'},
  two:{method:'regional_colocalization',name:'coloc',reason:'rTwo'},
  peak:{reason:'rPeak'}
 },
 evo:{
  tree:{method:'ordered_effect_filter',name:'binary',reason:'rTree',option:'treeBinary'},
  pairs:{method:'synteny_retention',name:'syn',reason:'rPairs',option:'functionalPairs'},
  absent:{reason:'rAbsent'}
 },
 measure:{design:{method:'observation_likelihood',name:'obs',reason:'rDesign'},observed:{reason:'rObserved'}},
 correct:{
  hold:{method:'multiobjective_loss',name:'risk',reason:'rHold'},
  repeat:{method:'measurement_qc',name:'qc',reason:'rRepeat',option:'repeat'},
  rare:{reason:'rRare'}
 },
 predict:{labelled:{method:'grouped_decision_tree',name:'treePrediction',reason:'rLabelled'},ungrouped:{reason:'rUngrouped'}},
 allocate:{sizesSD:{method:'stratified_sample_allocation',name:'strataPlan',reason:'rSizesSD'},unknownSD:{reason:'rUnknownSD'}},
 identify:{
  carriers:{method:'pair_identifiability',name:'carriersCheck',reason:'rCarriers'},
   contrast:{method:'bayesian_joint',name:'contrastCheck',reason:'rContrast'},
   collectionMenu:{method:'contrast_support_plan',name:'collectionPlan',reason:'rCollection'},
  fittedOnly:{reason:'rFittedOnly'}
 }
};
const grid=document.querySelector('#navigatorOverlay .navigator-grid');
if(!grid)return;
const t=key=>words[key][Math.max(0,locales.indexOf(window.OryviaI18n?.locale||'zh-Hans'))];
const picker=document.createElement('details');
picker.className='research-method-picker';picker.dataset.noI18n='';
picker.innerHTML='<summary tabindex="0"><span></span></summary><div class="rmp-fields"><label><span></span><select tabindex="0" data-picker-question></select></label><label><span></span><select tabindex="0" data-picker-evidence></select></label></div><div class="rmp-result" aria-live="polite" aria-atomic="true"><strong></strong><p></p><button type="button" data-picker-open hidden></button></div>';
grid.prepend(picker);
// Empty search results share the scroll area with the question picker.
const emptyState = grid.parentElement.querySelector('.menu-empty');
if (emptyState) picker.after(emptyState);
const summary=picker.querySelector('summary'), labels=picker.querySelectorAll('label span');
const question=picker.querySelector('[data-picker-question]'),evidence=picker.querySelector('[data-picker-evidence]');
const result=picker.querySelector('.rmp-result'),open=picker.querySelector('[data-picker-open]');
let following=null;
function options(select,keys,value){
 select.replaceChildren(new Option(t('choose'),''),...keys.map(key=>new Option(t(key),key)));
 select.value=keys.includes(value)?value:'';
}
function selection(){return questions[question.value]?.[evidence.value]}
function showResult(){
 const choice=selection();result.hidden=!choice;open.hidden=!choice?.method;open.textContent=t('open');
 result.querySelector('strong').textContent=choice?t(choice.name||'need'):'';
 result.querySelector('p').textContent=choice?t(choice.reason):'';
}
function syncEvidence(value){
 options(evidence,Object.keys(questions[question.value]||{}),value);
 evidence.disabled=!question.value;showResult();
}
function translate(){
 const q=question.value,e=evidence.value;
 summary.querySelector('span').textContent=t('title');
 labels[0].textContent=t('qLabel');labels[1].textContent=t('eLabel');
 options(question,Object.keys(questions),q);syncEvidence(e);
 const back=document.querySelector('[data-picker-back]');if(back)back.textContent=t('back');
}
function resume(){
 window.navigatorToggle(true);picker.open=true;
 requestAnimationFrame(()=>{picker.scrollIntoView({block:'nearest'});evidence.focus({preventScroll:true})});
}
function onWorkspaceRender(app,method){
 if(!following)return;
 if(method!==following.method){following=null;return;}
 const header=app.querySelector('.ml-header-actions');
 if(!header)return;
 let button=header.querySelector('[data-picker-back]');
 if(!button){
  button=document.createElement('button');button.type='button';button.dataset.pickerBack='';
  button.className='button small research-picker-back';button.addEventListener('click',resume);
  header.prepend(button);
 }
 button.textContent=t('back');
 if(!following.moveFocus)return;
 // The catalogue can still be loading. Move focus once the selected method actually renders.
 if(!app.querySelector('[data-ml-method="'+method+'"][aria-current]'))return;
 const option=following.option&&app.querySelector('[data-ml-variant="'+following.option+'"]');
 if(following.option&&!option)return;
 const target=option||button;
 const visit=following;
 requestAnimationFrame(()=>{
  if(following!==visit||!visit.moveFocus||!target.isConnected||grid.closest('#navigatorOverlay').classList.contains('is-open'))return;
  target.focus();
  if(document.activeElement===target)visit.moveFocus=false;
 });
}
question.addEventListener('change',()=>syncEvidence(''));
evidence.addEventListener('change',showResult);
open.addEventListener('click',()=>{
 const choice=selection();if(!choice?.method||!window.OryviaMethodLibrary)return;
 following={method:choice.method,option:choice.option,moveFocus:true};
 window.navigatorToggle(false);
 window.OryviaMethodLibrary.openMethod(choice.method);
});
window.addEventListener('oryvia-language-changed',translate);
window.OryviaMethodPicker={onWorkspaceRender};
translate();
})();
