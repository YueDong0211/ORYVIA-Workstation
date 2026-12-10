'use strict';
const copy={"back":["方法库","方法庫","Methods","Méthodes","Métodos","Metodoak","Mètodes"],"title":["跨环境标记效应","跨環境標記效應","Marker effects across environments","Effets des marqueurs entre environnements","Efectos de marcadores entre ambientes","Markatzaileen efektuak inguruneen artean","Efectes dels marcadors entre ambients"],"intro":["用独立试验估计遗传效应在另一环境中能保留多少，以及重复验证估计可能落在哪里。","用獨立試驗估計遺傳效應在另一環境中能保留多少，以及重複驗證估計可能落在哪裡。","Use independent trials to estimate how much of a genetic effect persists and where a repeat measurement may fall.","Estimez la persistance d’un effet génétique et l’intervalle de sa mesure dans un autre essai.","Estime cuánto persiste un efecto genético y qué valores puede tomar su medición en otro ensayo.","Saiakuntza independenteekin, estimatu efektu genetikoaren iraupena eta beste neurketa baten tartea.","Estimeu quant persisteix un efecte genètic i quin valor pot prendre en un altre assaig."],"action":["分析步骤","分析步驟","Analysis step","Étape","Paso","Urratsa","Pas"],"train":["训练迁移模型","訓練遷移模型","Train model","Ajuster le modèle","Ajustar modelo","Doitu eredua","Ajustar el model"],"predict":["预测重复验证效应","預測重複驗證效應","Predict replication","Prédire la réplication","Predecir la replicación","Aurreikusi erreplika","Predir la replicació"],"source":["来源效应表","來源效應表","Source effects","Effets de départ","Efectos de origen","Jatorrizko efektuak","Efectes d’origen"],"cal":["独立校准试验","獨立校準試驗","Calibration trials","Essais de calibration","Ensayos de calibración","Kalibrazio-saiakuntzak","Assaigs de calibratge"],"env":["来源环境名称","來源環境名稱","Source environment","Environnement de départ","Ambiente de origen","Jatorrizko ingurunea","Ambient d’origen"],"design":["试验设计 JSON（可选，可含材料编号）","試驗設計 JSON（可選，可含材料編號）","Study design JSON (optional, may include material IDs)","Plan d’étude JSON (facultatif, peut inclure les identifiants)","Diseño JSON (opcional, puede incluir identificadores)","Diseinua JSON formatuan (aukerakoa, materialak identifika ditzake)","Disseny JSON (opcional, pot incloure identificadors)"],"declare":["已核对等位基因方向和效应单位；来源与校准材料独立，校准信息在评价目标前已获得。","已核對等位基因方向和效應單位；來源與校準材料獨立，校準資料在評估目標前已取得。","I verified effect alleles and units, independent source and calibration materials, and that calibration preceded target evaluation.","J’ai vérifié les allèles et les unités, l’indépendance des matériels et la disponibilité de la calibration avant l’évaluation.","He verificado alelos, unidades e independencia de los materiales. La calibración precedió a la evaluación.","Aleloak, unitateak eta materialen independentzia egiaztatu ditut. Kalibrazioa ebaluazioa baino lehen egin da.","He verificat els al·lels, les unitats i la independència dels materials. El calibratge va precedir l’avaluació."],"model":["冻结模型 JSON","凍結模型 JSON","Frozen model JSON","Modèle figé JSON","Modelo fijado JSON","Eredu finkoa JSON","Model fixat JSON"],"target":["目标标记与标准误","目標標記與標準誤","Target markers and standard errors","Marqueurs cibles et erreurs types","Marcadores objetivo y errores estándar","Helburuko markatzaileak eta errore estandarrak","Marcadors objectiu i errors estàndard"],"run":["计算","計算","Run","Calculer","Calcular","Kalkulatu","Calcular"],"example":["载入合成示例","載入合成範例","Load synthetic example","Charger l’exemple simulé","Cargar ejemplo simulado","Kargatu adibide simulatua","Carregar un exemple simulat"],"columns":["表格列名","表格欄名","Table columns","Colonnes","Columnas","Zutabeak","Columnes"],"unit":["beta 和 se 必须使用相同的效应单位。用目标实际标准误得到的区间针对另一试验的测量结果。","beta 和 se 必須使用相同的效應單位。用目標實際標準誤得到的區間針對另一試驗的測量結果。","Use the same effect unit for beta and se. A measured target SE gives an interval for the repeat measurement.","Utilisez la même unité pour beta et se. Une erreur type mesurée donne un intervalle pour la mesure répétée.","Use la misma unidad para beta y se. El error estándar observado da un intervalo para la medición repetida.","Erabili unitate bera beta eta se balioetarako. Helburuan neurtutako erroreak beste neurketaren tartea ematen du.","Feu servir la mateixa unitat per a beta i se. L’error estàndard observat dona un interval per a la mesura repetida."],"result":["计算结果","計算結果","Results","Résultats","Resultados","Emaitzak","Resultats"],"method":["方法","方法","Method","Méthode","Método","Metodoa","Mètode"],"mean":["预测效应","預測效應","Predicted effect","Effet prédit","Efecto predicho","Efektu aurreikusia","Efecte predit"],"download":["下载完整结果","下載完整結果","Download full result","Télécharger le résultat","Descargar resultado completo","Deskargatu emaitza osoa","Descarregar el resultat complet"],"ready":["已载入合成数据","已載入合成資料","Synthetic data loaded","Données simulées chargées","Datos simulados cargados","Datu simulatuak kargatuta","Dades simulades carregades"],"saved":["已载入本次训练的模型","已載入本次訓練的模型","The fitted model is available","Le modèle ajusté est disponible","El modelo ajustado está disponible","Doitutako eredua prest dago","El model ajustat està disponible"],"done":["已完成","已完成","Completed","Terminé","Completado","Eginda","Completat"],"running":["正在计算…","正在計算…","Computing…","Calcul en cours…","Calculando…","Kalkulatzen…","Calculant…"],"required":["请补全本步输入，并核对试验设计。","請補全本步輸入，並核對試驗設計。","Complete the inputs and check the study design.","Complétez les entrées et vérifiez le plan d’étude.","Complete los datos y revise el diseño.","Osatu sarrerak eta egiaztatu diseinua.","Completeu les entrades i reviseu el disseny."],"limit":["单次网页请求上限为 32 MiB。较大研究可使用 Linux 命令。","單次網頁請求上限為 32 MiB。較大研究可使用 Linux 指令。","The web limit is 32 MiB per request. Use the CLI for larger studies.","La limite web est de 32 Mio par requête. Utilisez la ligne de commande au-delà.","El límite web es 32 MiB por solicitud. Use la terminal para estudios mayores.","Web-eskabideen muga 32 MiB da. Erabili komando-lerroa handiagoetarako.","El límit web és de 32 MiB per petició. Feu servir la línia d’ordres per a estudis més grans."],"busy":["有一项迁移计算正在运行，请稍后重试。","有一項遷移計算正在執行，請稍後重試。","A transfer computation is running. Try again shortly.","Un calcul est en cours. Réessayez dans un instant.","Hay un cálculo en curso. Inténtelo de nuevo.","Kalkulu bat abian da. Saiatu berriz laster.","Hi ha un càlcul en curs. Torneu-ho a provar."]};
Object.assign(copy,{"score": ["评价重复验证", "評價重複驗證", "Score replications", "Évaluer les réplications", "Evaluar las replicaciones", "Ebaluatu erreplikak", "Avaluar les rèpliques"], "observed": ["重复验证表（含 beta 和 se）", "重複驗證表（含 beta 和 se）", "Observed replications (include beta and se)", "Réplications observées (beta et se)", "Réplicas observadas (beta y se)", "Behatutako erreplikak (beta eta se)", "Rèpliques observades (beta i se)"], "logscore": ["对数预测密度", "對數預測密度", "Log predictive density", "Log-densité prédictive", "Logdensidad predictiva", "Iragarpenaren log-dentsitatea", "Logdensitat predictiva"], "trait": ["性状", "性狀", "Trait", "Caractère", "Rasgo", "Ezaugarria", "Tret"], "coverage": ["90% 覆盖率", "90% 覆蓋率", "90% coverage", "Couverture à 90 %", "Cobertura del 90 %", "% 90eko estaldura", "Cobertura del 90 %"], "unchanged": ["来源 ASH", "來源 ASH", "Source ASH", "ASH initial", "ASH inicial", "Jatorrizko ASH", "ASH inicial"], "drift": ["环境误差", "環境誤差", "environment variance", "variance entre milieux", "varianza ambiental", "ingurune-bariantza", "variància ambiental"], "amp": ["效应大小", "效應大小", "effect magnitude", "amplitude", "magnitud", "magnitudea", "magnitud"], "atten": ["效应衰减", "效應衰減", "attenuation", "atténuation", "atenuación", "atenuazioa", "atenuació"]});
Object.assign(copy,{"language": ["界面语言", "介面語言", "Interface language", "Langue de l’interface", "Idioma de la interfaz", "Interfazearen hizkuntza", "Idioma de la interfície"], "marker": ["标记", "標記", "Marker", "Marqueur", "Marcador", "Markatzailea", "Marcador"], "interval": ["90% 预测区间", "90% 預測區間", "90% prediction interval", "Intervalle prédictif à 90 %", "Intervalo predictivo del 90 %", "% 90eko iragarpen-tartea", "Interval predictiu del 90 %"], "choose": ["选择文件", "選擇檔案", "Choose file", "Choisir un fichier", "Elegir archivo", "Hautatu fitxategia", "Trieu un fitxer"], "noFile": ["尚未选择", "尚未選擇", "No file selected", "Aucun fichier sélectionné", "Ningún archivo seleccionado", "Ez da fitxategirik hautatu", "Cap fitxer seleccionat"], "exampleFile": ["使用示例数据", "使用範例資料", "Using example data", "Données de l’exemple", "Datos del ejemplo", "Adibideko datuak", "Dades de l’exemple"], "envOptional": ["目标或重复验证表可加 environment 列，便于区分试验。", "目標或重複驗證表可加 environment 欄，以區分試驗。", "Add an optional environment column to identify target or replication trials.", "Ajoutez la colonne facultative environment pour identifier les essais cibles ou de réplication.", "La columna opcional environment identifica los ensayos objetivo o de replicación.", "Hautazko environment zutabeak helburuko edo erreplikako saiakuntzak identifikatzen ditu.", "La columna opcional environment identifica els assaigs objectiu o de replicació."], "gaussian": ["单高斯收缩", "單高斯收縮", "Gaussian shrinkage", "Rétraction gaussienne", "Contracción gaussiana", "Uzkurdura gaussiarra", "Contracció gaussiana"], "zero": ["恒零", "恆零", "Zero effect", "Effet nul", "Efecto nulo", "Zero efektua", "Efecte nul"], "details": ["技术详情", "技術詳情", "Technical details", "Détails techniques", "Detalles técnicos", "Xehetasun teknikoak", "Detalls tècnics"], "badData": ["请核对表头、标记和试验设计。", "請核對表頭、標記和試驗設計。", "Check the columns, markers and study design.", "Vérifiez les colonnes, les marqueurs et le plan d’étude.", "Revise las columnas, los marcadores y el diseño.", "Egiaztatu zutabeak, markatzaileak eta saiakuntzaren diseinua.", "Reviseu les columnes, els marcadors i el disseny."], "sealed": ["预测表含实测效应 beta。请移除此列，或切换到“评价重复验证”。", "預測表含實測效應 beta。請移除此欄，或切換到「評價重複驗證」。", "The prediction table contains observed beta values. Remove beta or switch to Score replications.", "Le tableau contient des valeurs beta observées. Retirez beta ou choisissez Évaluer les réplications.", "La tabla contiene valores beta observados. Quite beta o seleccione Evaluar las replicaciones.", "Taulak behatutako beta balioak ditu. Kendu beta edo hautatu Ebaluatu erreplikak.", "La taula conté valors beta observats. Traieu beta o trieu Avaluar les rèpliques."]});
Object.assign(copy,{"srcPriorNull":["来源先验：偏零惩罚，λ0 = {0}（Stephens 2017）","來源先驗：偏零懲罰，λ0 = {0}（Stephens 2017）","Source prior: null-biased penalty, λ0 = {0} (Stephens 2017)","A priori source : pénalité orientée vers le nul, λ0 = {0} (Stephens 2017)","A priori de origen: penalización sesgada hacia el nulo, λ0 = {0} (Stephens 2017)","Jatorriko a priori-a: nulurantz alboratutako zigorra, λ0 = {0} (Stephens 2017)","A priori d’origen: penalització esbiaixada cap al nul, λ0 = {0} (Stephens 2017)"],
"srcPriorUniform":["来源先验：不加惩罚（最大似然）","來源先驗：不加懲罰（最大概似）","Source prior: no penalty (maximum likelihood)","A priori source : sans pénalité (maximum de vraisemblance)","A priori de origen: sin penalización (máxima verosimilitud)","Jatorriko a priori-a: zigorrik gabe (egiantz handiena)","A priori d’origen: sense penalització (màxima versemblança)"],
"primaryTag":["主模型（事先指定）","主模型（事先指定）","primary model (pre-specified)","modèle principal (prédéfini)","modelo principal (preespecificado)","eredu nagusia (aurrez zehaztua)","model principal (preespecificat)"],
"sensitivityTag":["敏感性比较","敏感性比較","sensitivity comparison","comparaison de sensibilité","comparación de sensibilidad","sentikortasun-konparazioa","comparació de sensibilitat"],
"noPrimary":["未事先指定主模型：各模型分数只作比较，不能在同一份重复验证数据上挑出最好的一个作为确认结论（Varma 和 Simon, 2006）。","未事先指定主模型：各模型分數只作比較，不能在同一份重複驗證數據上挑出最好的一個作為確認結論（Varma 與 Simon, 2006）。","No primary model was pre-specified: the scores compare models only; picking the best one on the same replicates cannot serve as a confirmatory result (Varma and Simon, 2006).","Aucun modèle principal n’a été prédéfini : les scores ne servent qu’à comparer les modèles ; choisir le meilleur sur les mêmes réplications ne peut pas constituer un résultat confirmatoire (Varma et Simon, 2006).","No se preespecificó un modelo principal: las puntuaciones solo comparan modelos; elegir el mejor con las mismas replicaciones no sirve como resultado confirmatorio (Varma y Simon, 2006).","Ez da eredu nagusirik aurrez zehaztu: puntuazioek ereduak alderatzeko baino ez dute balio; erreplika berberetan onena aukeratzea ezin da emaitza berresle gisa erabili (Varma eta Simon, 2006).","No s’ha preespecificat cap model principal: les puntuacions només comparen models; triar el millor amb les mateixes rèpliques no serveix com a resultat confirmatori (Varma i Simon, 2006)."],
"primaryNote":["事先指定的主模型列在最前；其余行为敏感性比较。","事先指定的主模型列在最前；其餘列為敏感性比較。","The pre-specified primary model is listed first; the other rows are sensitivity comparisons.","Le modèle principal prédéfini figure en premier ; les autres lignes sont des comparaisons de sensibilité.","El modelo principal preespecificado aparece primero; las demás filas son comparaciones de sensibilidad.","Aurrez zehaztutako eredu nagusia lehenengo agertzen da; gainerako errenkadak sentikortasun-konparazioak dira.","El model principal preespecificat apareix primer; les altres files són comparacions de sensibilitat."],
"repeatAssume":["重复验证效应为正的概率按拟合的来源混合先验计算，先验权重作为已知代入；标准误视为已知；标记间连锁会使不确定性偏小。模型正确时它是校准的，但不包含这三项误差。","重複驗證效應為正的機率按擬合的來源混合先驗計算，先驗權重作為已知代入；標準誤視為已知；標記間連鎖會使不確定性偏小。模型正確時它是校準的，但不包含這三項誤差。","The probability of a positive repeat estimate is computed under the fitted source mixture prior, with its weights plugged in as known; standard errors are treated as known; linkage between markers makes the uncertainty too small. It is calibrated when the model is right, but it does not include these three sources of error.","La probabilité d’une estimation répétée positive est calculée sous le mélange a priori source ajusté, ses poids étant pris comme connus ; les erreurs types sont considérées comme connues ; la liaison entre marqueurs sous-estime l’incertitude. Elle est calibrée si le modèle est correct, mais n’inclut pas ces trois sources d’erreur.","La probabilidad de una estimación positiva en la replicación se calcula con la mezcla a priori de origen ajustada, tomando sus pesos como conocidos; los errores estándar se tratan como conocidos; el ligamiento entre marcadores hace que la incertidumbre sea demasiado pequeña. Está calibrada si el modelo es correcto, pero no incluye estas tres fuentes de error.","Errepikapeneko estimazioa positiboa izateko probabilitatea doitutako jatorriko nahaste a priori-arekin kalkulatzen da, pisuak ezagunak balira bezala; errore estandarrak ezagunak direla jotzen da; markatzaileen arteko loturak ziurgabetasuna txikiegia egiten du. Eredua zuzena denean kalibratuta dago, baina ez ditu hiru errore-iturri horiek barne hartzen.","La probabilitat d’una estimació positiva en la replicació es calcula amb la mescla a priori d’origen ajustada, prenent els pesos com a coneguts; els errors estàndard es consideren coneguts; el lligament entre marcadors fa que la incertesa sigui massa petita. Està calibrada si el model és correcte, però no inclou aquestes tres fonts d’error."]});
const languages=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const $=id=>document.getElementById(id);
const select=$('lang');
const params=new URLSearchParams(location.search);
const requested=params.get('lang');
const assistantSource=params.get('from');
const assistantBack=['返回助手对话','返回助手對話','Return to chat','Revenir à la discussion','Volver a la conversación','Itzuli elkarrizketara','Torna a la conversa'];
let stored=null;try{stored=localStorage.getItem('oryvia-locale')}catch{}
select.value=languages.includes(requested)?requested:languages.includes(stored)?stored:'en';
const t=id=>copy[id][languages.indexOf(select.value)];
let demo=null, frozen=null, result=null, notice='', errorText='', pending=false;
let errorDetail='';
Object.assign(copy,{"poolLabel": ["校准试验的用法", "校準試驗的用法", "Use of calibration trials", "Utilisation des essais de calibration", "Uso de los ensayos de calibración", "Kalibrazio-saiakuntzen erabilera", "Ús dels assaigs de calibratge"], "useDesign": ["按研究设计（默认仅校准）", "依研究設計（預設僅校準）", "Study design (calibration only by default)", "Plan d’étude (calibration seule par défaut)", "Diseño del estudio (por defecto, solo calibración)", "Ikerketa-diseinua (kalibrazioa soilik, lehenetsita)", "Disseny de l’estudi (per defecte, només calibratge)"], "usePool": ["逐标记合并，并与原模型比较", "逐標記合併，並與原模型比較", "Pool each marker across trials and compare", "Combiner chaque marqueur entre essais et comparer", "Combinar cada marcador entre ensayos y comparar", "Markatzaile bakoitza saiakuntzetan bateratu eta alderatu", "Combina cada marcador entre assaigs i compara"], "noPool": ["仅校准来源效应", "僅校準來源效應", "Calibrate source effects only", "Calibrer uniquement les effets sources", "Calibrar solo los efectos de origen", "Jatorrizko efektuak bakarrik kalibratu", "Calibra només els efectes d’origen"], "poolName": ["跨环境汇聚", "跨環境彙整", "Across-trial pooling", "Combinaison entre essais", "Combinación entre ensayos", "Saiakuntzen arteko bateratzea", "Combinació entre assaigs"], "eqMean": ["等权均值", "等權平均", "Equal-weight mean", "Moyenne équipondérée", "Media con igual peso", "Pisu bereko batezbestekoa", "Mitjana amb pesos iguals"], "ivMean": ["逆方差加权", "反變異數加權", "Inverse-variance mean", "Moyenne par variance inverse", "Media por varianza inversa", "Alderantzizko bariantza", "Mitjana per variància inversa"], "pointView": ["查看来源效应的保守点预测", "查看來源效應的保守點預測", "Compare conservative source point predictions", "Comparer les estimations ponctuelles prudentes", "Comparar predicciones puntuales conservadoras", "Alderatu jatorrizko puntu-iragarpen kontserbadoreak", "Compara prediccions puntuals conservadores"], "avgEnv": ["环境等权", "環境等權", "Average environment", "Environnement moyen", "Ambiente medio", "Batez besteko ingurunea", "Ambient mitjà"], "worstEnv": ["最坏校准环境", "最差校準環境", "Worst calibration environment", "Environnement le moins favorable", "Peor ambiente de calibración", "Kalibrazio-ingurunerik txarrena", "Pitjor ambient de calibratge"]});
Object.assign(copy,{"pointScores": ["比较两种点规则的重复验证误差", "比較兩種點規則的重複驗證誤差", "Compare errors of the two point rules", "Comparer les erreurs des deux règles ponctuelles", "Comparar los errores de las dos reglas puntuales", "Alderatu bi puntu-erregelen erroreak", "Compara els errors de les dues regles puntuals"], "pairs": ["重复验证数", "重複驗證數", "Replicates", "Mesures répétées", "Mediciones", "Erreplikak", "Mesures"]});
Object.assign(copy, {
 "signMode": [
  "跨环境效应方向",
  "跨環境效應方向",
  "Effect direction across environments",
  "Sens de l’effet entre environnements",
  "Dirección entre ambientes",
  "Noranzkoa inguruneen artean",
  "Direcció entre ambients"
 ],
 "signDesign": [
  "按设计文件（默认保留方向）",
  "依設計檔（預設保留方向）",
  "Use study design (preserve direction by default)",
  "Suivre le plan (sens conservé par défaut)",
  "Según el diseño (por defecto, conservar la dirección)",
  "Erabili diseinua (lehenespenez, noranzkoari eutsi)",
  "Segons el disseny (per defecte, conservar la direcció)"
 ],
 "signCompare": [
  "另比较历史效应可反向的模型",
  "另比較歷史效應可反向的模型",
  "Also fit a model allowing historical sign reversal",
  "Comparer aussi un modèle autorisant une inversion historique",
  "Comparar también un modelo con inversión histórica",
  "Konparatu iraganeko noranzkoa alderantzikatzea onartzen duen eredua ere",
  "Comparar també un model amb inversió històrica"
 ],
 "signKeep": [
  "仅拟合保持方向的模型",
  "僅擬合保持方向的模型",
  "Fit direction-preserving models only",
  "Ajuster uniquement les modèles conservant le sens",
  "Ajustar solo modelos que conservan la dirección",
  "Doitu noranzkoari eusten dioten ereduak soilik",
  "Ajustar només models que conserven la direcció"
 ],
 "signedFit": [
  "可反向斜率",
  "可反向斜率",
  "Signed slope",
  "Pente signée",
  "Pendiente con signo",
  "Zeinu biko malda",
  "Pendent amb signe"
 ],
 "repeatPositive": [
  "重复验证效应为正的概率",
  "重複驗證效應為正的機率",
  "Probability of a positive repeat estimate",
  "Probabilité d’une estimation répétée positive",
  "Probabilidad de una estimación positiva en la replicación",
  "Errepikapeneko estimazioa positiboa izateko probabilitatea",
  "Probabilitat d’una estimació positiva en la replicació"
 ],
 "directionBrier": [
  "方向 Brier 评分",
  "方向 Brier 評分",
  "Direction Brier score",
  "Score de Brier du sens",
  "Puntuación de Brier de la dirección",
  "Noranzkoaren Brier puntuazioa",
  "Puntuació de Brier de la direcció"
 ],
 "signedCount": [
  "有方向的重复验证数",
  "有方向的重複驗證數",
  "Signed replications",
  "Réplications de signe défini",
  "Réplicas con signo definido",
  "Noranzko ezaguneko errepikapenak",
  "Rèpliques amb signe definit"
 ]
});
function formatInterval(row) {
 const bounds = [row.lower90, row.upper90];
 if (!bounds.every(Number.isFinite)) return '—';
 const labels = bounds.map(x=>x.toPrecision(5));
 if (labels[0]===labels[1] && row.interval90_width>0 && Number.isFinite(row.interval_origin)) {
  const offsets = [row.lower90_offset, row.upper90_offset].map(x=>x.toPrecision(5));
  const roundedOrigin = row.interval_origin.toPrecision(5);
  const origin = Number(roundedOrigin)===row.interval_origin ? roundedOrigin : String(row.interval_origin);
  let correction = '';
  if (row.interval_origin_correction_exact) {
   const value = row.interval_origin_correction;
   correction = Number.isFinite(value) && value!==0
    ? (value<0?' − ':' + ')+window.OryviaNumbers.scientific(Math.abs(value),5)
    : ' + ('+row.interval_origin_correction_exact+')';
  }
  return origin+correction+' + ['+offsets.join(', ')+']';
 }
 return labels.join(' … ');
}
function formatDirection(row) {
 const p = row.prob_repeat_positive, q = row.prob_repeat_negative;
 if (!Number.isFinite(p) || !Number.isFinite(q)) return '—';
 if (p === 0) return '≈ 0';
 if (q === 0) return '≈ 1';
 if (Number(p.toPrecision(5)) === 1) return '1 − ' + window.OryviaNumbers.scientific(q,3);
 return p.toPrecision(5);
}
function label(key){
 const source=t('unchanged');
 const names={pooled_ash:t('poolName')+' · ASH',pooled_gaussian:t('poolName')+' · '+t('gaussian'),pooled_mean:t('eqMean'),pooled_ivw:t('ivMean'),identity:source,h:source+' · '+t('drift'),h_t:source+' · '+t('drift')+' + '+t('amp'),
 a_h:source+' · '+t('atten')+' + '+t('drift'),a_h_t:source+' · '+t('atten')+' + '+t('drift')+' + '+t('amp'),
 raw:'OLS',raw_a_h_t:'OLS · a, h, t',gaussian:t('gaussian'),gaussian_a_h_t:t('gaussian')+' · a, h, t',zero:t('zero'),zero_h:t('zero')+' + h'};
 if (['signed_a_h_t','raw_signed_a_h_t','gaussian_signed_a_h_t'].includes(key)) {
  const family = key==='signed_a_h_t' ? 'ASH' : key.startsWith('raw_') ? 'OLS' : t('gaussian');
  return family+' · '+t('signedFit')+' + '+t('drift')+' + '+t('amp');
 }
 return names[key]||'—';
}
const mode=()=>document.querySelector('input[name=mode]:checked').value;
const limit=32*1024*1024;
const fields=['source','calibration','targets','modelFile','design'];
function paintTable(action) {
   const body=$('preview').querySelector('tbody');body.replaceChildren();
   const headers=$('preview').querySelectorAll('thead th');
   const pointOnly=result.some(row=>row.point_policies)&&$('policyView').checked;
   const pointScores=pointOnly && action==='score';
   const titles=pointScores?[t('method'),t('trait'),t('pairs'),t('avgEnv')+' · RMSE',t('worstEnv')+' · RMSE']:pointOnly?[t('method'),t('trait'),t('marker'),t('avgEnv'),t('worstEnv')]:action==='score'?[t('method'),t('trait'),'RMSE',t('coverage'),t('logscore'),t('directionBrier'),t('signedCount')]:[t('method'),t('trait'),t('marker'),t('mean'),t('interval'),t('repeatPositive')];
   headers.forEach((h,i)=>{h.hidden=i>=titles.length;if(i<titles.length)h.textContent=titles[i]});
   let lines;
   if(pointScores) {
    const groups=new Map();
    for(const row of result) {
     if(!row.point_policies)continue;
     const key=JSON.stringify([row.method,row.trait,row.environment]);
     const group=groups.get(key)||{method:row.method,trait:row.trait,env:row.environment,n:0,avg:0,worst:0};
     group.n+=1;
     const previous=Math.sqrt((group.n-1)/group.n),scale=Math.sqrt(group.n);
     group.avg=Math.hypot(previous*group.avg,(row.point_policies.average_environment-row.observed_beta)/scale);
     group.worst=Math.hypot(previous*group.worst,(row.point_policies.worst_environment-row.observed_beta)/scale);
     groups.set(key,group);
    }
    lines=Array.from(groups.values(),g=>[label(g.method),g.env?g.trait+' · '+g.env:g.trait,String(g.n),g.avg,g.worst]);
   }else if(pointOnly) {
    lines=result.filter(row=>row.point_policies).slice(0,30).map(row=>[label(row.method),row.trait+(row.environment?' · '+row.environment:''),row.marker,row.point_policies.average_environment,row.point_policies.worst_environment]);
   }else if(action==='score'){
    const groups=new Map();
    for(const row of result){
     const key=JSON.stringify([row.method,row.trait,row.environment]);
     const v=groups.get(key)||{n:0,rmse:0,hit:0,d:0,brier:0,nSigned:0,method:row.method,trait:row.trait,env:row.environment,role:row.comparison_role};
     v.n++;v.rmse=Math.hypot(Math.sqrt((v.n-1)/v.n)*v.rmse,(row.mean-row.observed_beta)/Math.sqrt(v.n));v.hit+=Number(row.coverage90);v.d+=row.log_density;
     if(Number.isFinite(row.brier_direction)){v.brier+=row.brier_direction;v.nSigned++;}
     groups.set(key,v);
    }
    // A pre-specified primary model is listed first; the others are sensitivity comparisons (review 4-2).
    const roleTag=v=>v.role==='primary'?' · '+t('primaryTag'):v.role==='sensitivity_comparison'?' · '+t('sensitivityTag'):'';
    lines=Array.from(groups.values()).sort((a,b)=>(b.role==='primary')-(a.role==='primary')).map(v=>[label(v.method)+roleTag(v),v.env?v.trait+' · '+v.env:v.trait,v.rmse,new Intl.NumberFormat(select.value,{style:'percent',maximumFractionDigits:2}).format(v.hit/v.n),v.d/v.n,v.nSigned?v.brier/v.nSigned:null,String(v.nSigned)]);
   }else lines=result.slice(0,22).map(row=>[label(row.method),row.environment?row.trait+' · '+row.environment:row.trait,row.marker,row.mean,formatInterval(row),formatDirection(row)]);
   const note=$('tableNote');
   if(note){
    const roles=new Set(result.map(row=>row.comparison_role).filter(Boolean));
    const text=action==='score'&&!pointOnly?(roles.has('no_prespecified_primary')?t('noPrimary'):roles.has('primary')?t('primaryNote'):''):action!=='score'&&!pointOnly&&result.some(row=>Number.isFinite(row.prob_repeat_positive))?t('repeatAssume'):'';
    note.textContent=text;note.hidden=!text;
   }
   for(const line of lines) {
     const tr=document.createElement('tr');
     for(const value of line){const c=document.createElement('td');c.textContent=typeof value==='number'?value.toPrecision(5):String(value??'—');tr.append(c);}
     body.append(tr);
   }
}
function render() {
 document.documentElement.lang=select.value;
 select.setAttribute('aria-label',t('language'));
 const back=document.querySelector('header a[data-i=back]');
 const fromChat=['assistant','research-chat'].includes(assistantSource);
 const backPath=assistantSource==='assistant'?'/assistant':'/';
 back.href=backPath+'?lang='+encodeURIComponent(select.value)+(fromChat?'#research-chat':'#method-library');
 for(const name of fields){
  const field=$(name),placeholder=document.querySelector('[data-file="'+name+'"]');
  const hasDemo=!!(demo&&(name==='source'||name==='calibration'||name==='design'||(name==='targets'&&demo[mode()==='score'?'replicates':'targets'])));
  placeholder.textContent=field.files[0]?.name||(hasDemo?t('exampleFile'):t('noFile'));
 }
 document.querySelectorAll('[data-i]').forEach(n=>{if(!(result&&n.closest('thead')))n.textContent=t(n.dataset.i)});
 if(fromChat)back.textContent=assistantBack[languages.indexOf(select.value)]||assistantBack[2];
 document.title=t('title')+' · ORYVIA';
 $('targetLabel').textContent=t(mode()==='score'?'observed':'target');
 $('fit').hidden=mode()!=='train';$('apply').hidden=mode()==='train';
 // The frozen model records the objective of its source prior (review 4-5).
 const priors=frozen?[...new Set(Object.values(frozen.traits||{}).map(x=>x.source_prior).filter(Boolean).map(sp=>sp.prior==='uniform'?t('srcPriorUniform'):t('srcPriorNull').replace('{0}',String(sp.null_weight))))]:[];
 $('modelState').textContent=frozen?[t('saved'),...priors].join(' · '):'';
 $('status').textContent=errorText?t(errorText):(notice?t(notice):'');
 $('status').dataset.error=String(!!errorText);
 $('errorDetail').hidden=!errorText||!errorDetail;$('errorDetail').querySelector('span').textContent=errorDetail;
 $('guideTarget').textContent=t(mode()==='score'?'observed':'target');
 $('guideFields').textContent=mode()==='score'?'trait · marker · beta · se':'trait · marker · se';
 $('result').hidden=!result;
 $('preview').hidden=!Array.isArray(result);
 $('policyControl').querySelector('span').textContent=t(mode()==='score'?'pointScores':'pointView');
 $('policyControl').hidden=!(Array.isArray(result)&&result.some(row=>row.point_policies));
 if(Array.isArray(result))paintTable(mode());
 document.querySelectorAll('#form input,#form button,#form select').forEach(n=>n.disabled=pending);
}
async function readFile(id, fallback, required=true) {
 const f=$(id).files[0];
 if(f) { if(f.size>limit)throw Error('limit'); return (await f.text()).replace(/^\uFEFF/,''); }
 if(fallback!==undefined && fallback!==null)return fallback;
 if(required)throw Error('required');
 return null;
}
fields.forEach(id=>$(id).addEventListener('change',()=>{
 if(id==='source'||id==='calibration'||id==='design'){
  if(demo)$('env').value='';demo=null;$('agreed').checked=false;frozen=null;
 } else if(id==='modelFile'){
  demo=null;frozen=null;
 } else if(id==='targets'){if(demo)demo={...demo,[mode()==='score'?'replicates':'targets']:null};}
 result=null;notice='';errorText='';render();
}));
$('env').addEventListener('input',()=>{if(demo)demo=null;frozen=null;result=null;
 $('agreed').checked=false;notice='';errorText='';render()});
$('policyView').addEventListener('change',render);
$('signChoice').addEventListener('change',()=>{frozen=null;result=null;notice='';errorText='';render()});
$('pool').addEventListener('change',()=>{frozen=null;result=null;notice='';errorText='';render()});
$('agreed').addEventListener('change',()=>{result=null;notice='';errorText='';render()});
document.querySelectorAll('input[name=mode]').forEach(n=>n.addEventListener('change',()=>{$('targets').value='';result=null;notice='';errorText='';render()}));
select.addEventListener('change',()=>{const u=new URL(location.href);u.searchParams.set('lang',select.value);history.replaceState(null,'',u);render()});
$('example').addEventListener('click',async()=>{
 try{
  const response=await fetch('/api/effect-transfer/example',{cache:'no-store'});
  if(!response.ok)throw Error('required');
  demo=await response.json();frozen=null;result=null;
  fields.forEach(id=>$(id).value='');$('env').value=demo.design.source_environment;
  $('agreed').checked=true;document.querySelector('input[value=train]').checked=true;
  notice='ready';errorText='';
 }catch(e){errorText='required';errorDetail=''}
 render();
});
$('form').addEventListener('submit',async ev=>{
 ev.preventDefault();if(pending)return;
 pending=true;notice='running';errorText='';result=null;render();
 try {
  const action=mode();let payload;
  if(action==='train') {
   const text=await readFile('design',null,false);
   if(!$('agreed').checked)throw Error('required');
   const env=$('env').value.trim();
   const overrides={};
   if($('signChoice').value!=='design')overrides.allow_sign_reversal=$('signChoice').value==='yes';
   if($('pool').value!=='design')overrides.pool_environments=$('pool').value==='yes';
   payload={source:await readFile('source',demo?.source),calibration:await readFile('calibration',demo?.calibration),design_overrides:overrides};
   if(text!==null){
    payload.design_json=text;
    if(env)payload.expected_source_environment=env;
   }else{
    if(!env)throw Error('required');
    payload.design={...demo?.design,source_environment:env,same_effect_allele:true,same_effect_scale:true,
                    independent_source_calibration:true,calibration_precedes_target:true};
   }
  }else{
   const text=await readFile('modelFile',null,false);
   if(text===null&&!frozen)throw Error('required');
   const field=action==='score'?'replicates':'targets';
   payload={[field]:await readFile('targets',demo?.[field])};
   if(text!==null)payload.model_json=text;
   else payload.model=frozen;
  }
  const body=JSON.stringify(payload);if(new TextEncoder().encode(body).length>limit)throw Error('limit');
  const session=await (await fetch('/api/bootstrap',{cache:'no-store'})).json();
  const resp=await fetch('/api/effect-transfer/'+action,{method:'POST',headers:{'Content-Type':'application/json','X-Workstation-Token':session.token},body});
  const data=await resp.json();if(!resp.ok)throw Error(resp.status===413?'limit':resp.status===429?'busy':String(data.error||'required'));
  if(action==='train'){frozen=data.model;$('modelFile').value='';result=frozen;}
  else {
   result=data.predictions;
  }
  notice='done';
 }catch(e){notice='';errorDetail='';if(Object.hasOwn(copy,e.message)){errorText=e.message}else if(e instanceof SyntaxError){errorText='required'}else if(e.message.includes('remove target beta')){errorText='sealed'}else{errorText='badData';errorDetail=e.message}}
 finally{pending=false;render();}
});
$('download').addEventListener('click',()=>{
 if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download=Array.isArray(result)?(mode()==='score'?'replication-scores.json':'replication-predictions.json'):'effect-transfer-model.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
render();
