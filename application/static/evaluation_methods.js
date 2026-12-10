/* Same-page editors for supplied prediction losses and explicit coalescent models. */
(()=>{'use strict';
const base=window.OryviaStudyUI,ids=['multiobjective_loss','coalescent_laplace'],locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
if(!base)throw Error('Study UI must load first');
const words={
 trialErrors:["各组的预测误差", "各組的預測誤差", "Prediction error by group", "Erreur de prédiction par groupe", "Error de predicción por grupo", "Talde bakoitzeko iragarpen-errorea", "Error de predicció per grup"],
 trialGroup:["组别", "組別", "Group", "Groupe", "Grupo", "Taldea", "Grup"],
 trialN:["观测数", "觀測數", "Observations", "Observations", "Observaciones", "Behaketak", "Observacions"],
 trialBias:["平均偏差", "平均偏差", "Mean error", "Erreur moyenne", "Error medio", "Batez besteko errorea", "Error mitjà"],
 trialCentered:["组内中心化 RMSE", "組內中心化 RMSE", "Centered RMSE", "RMSE centrée", "RMSE centrado", "RMSE zentratua", "RMSE centrat"],
 trialGuide:["平均偏差为实测减预测，正值表示低估。中心化 RMSE 衡量扣除该组平均偏差后的误差。预测新地点时，该地点的实测偏差尚不可用。每组仅一条观测时，组内误差显示为「—」。", "平均偏差為實測減預測，正值表示低估。中心化 RMSE 衡量扣除該組平均偏差後的誤差。預測新地點時，該地點的實測偏差尚不可用。組內僅一筆觀測時，組內誤差顯示為「—」。", "Mean error is observed minus predicted. A positive value indicates underprediction. Centered RMSE removes the group mean error. The observed offset is unavailable before predicting a new site. A dash means the group has only one observation or the value is unavailable.", "L’erreur moyenne est la mesure moins la prédiction. Une valeur positive indique une sous-estimation. La RMSE centrée retire l’erreur moyenne du groupe, inconnue avant la mesure sur un nouveau site. Une observation seule ne permet pas d’estimer la dispersion du groupe.", "El error medio es el valor observado menos el predicho. Un valor positivo indica subestimación. El RMSE centrado elimina el error medio del grupo, desconocido antes de medir un sitio nuevo. Con una sola observación se omite la dispersión del grupo.", "Batez besteko errorea behatutako balioa ken iragarritakoa da. Positiboa bada, balioa gutxietsi da. RMSE zentratuak taldearen batez besteko errorea kentzen du. Toki berri batean neurtu aurretik, errore hori ezezaguna da. Behaketa bakarrarekin ezin da taldeko sakabanaketa ebaluatu.", "L’error mitjà és el valor observat menys el predit. Un valor positiu indica subestimació. L’RMSE centrat elimina l’error mitjà del grup, desconegut abans de mesurar un lloc nou. Amb una sola observació no es pot avaluar la dispersió del grup."],
 trialAll:["完整表", "完整表", "Full table", "Tableau complet", "Tabla completa", "Taula osoa", "Taula completa"],

 gainTitle:["相对基准的预测增益","相對基準的預測增益","Prediction gain over the reference","Gain par rapport à la référence","Mejora frente a la referencia","Erreferentziarekiko hobekuntza","Guany respecte a la referència"],
 gainGuide:["增益为基准模型的均方误差减去候选模型的均方误差。正值表示误差降低。","增益為基準模型的均方誤差減去候選模型的均方誤差。正值表示誤差降低。","Gain is reference MSE minus candidate MSE. A positive value means lower error.","Le gain est l’EQM de référence moins celle du candidat. Une valeur positive indique une erreur plus faible.","La mejora es el ECM de referencia menos el del candidato. Un valor positivo indica menor error.","Irabazia erreferentziaren eta hautagaiaren errore koadratikoen batezbestekoen arteko aldea da. Balio positiboak errore txikiagoa adierazten du.","El guany és l’EQM de referència menys el del candidat. Un valor positiu indica menys error."],
 relativeGain:["相对降幅","相對降幅","Relative reduction","Réduction relative","Reducción relativa","Murrizketa erlatiboa","Reducció relativa"],
 gainUnit:["均方误差降幅","均方誤差降幅","MSE reduction","Réduction de l’EQM","Reducción del ECM","Batez besteko errore koadratikoaren murrizketa","Reducció de l’EQM"],
 data:['评价数据','評估資料','Evaluation data','Données d’évaluation','Datos de evaluación','Ebaluazio-datuak','Dades d’avaluació'],
 apply:['应用表格','套用表格','Apply table','Appliquer le tableau','Aplicar tabla','Aplikatu taula','Aplica taula'],
 predictions:['留出预测表（sample_id、observed、每个模型一列；可选 group 和外层验证折 outer_fold）','留出預測表（sample_id、observed、每個模型一欄；可選 group 和外層驗證折 outer_fold）','Prediction TSV with sample_id, observed and one column per model. Optional group and outer_fold.','TSV avec sample_id, observed et une colonne par modèle. group et outer_fold sont facultatifs.','TSV con sample_id, observed y una columna por modelo. group y outer_fold son opcionales.','TSV taula, sample_id, observed eta eredu bakoitzeko zutabe batekin. group eta outer_fold aukerakoak dira.','TSV amb sample_id, observed i una columna per model. group i outer_fold són opcionals.'],
 stage:['预测来源','預測來源','Prediction stage','Étape de prédiction','Etapa de predicción','Iragarpen-etapa','Etapa de predicció'],
 unit:['原始表型单位','原始表現型單位','Original phenotype unit','Unité du phénotype','Unidad del fenotipo','Fenotipoaren unitatea','Unitat del fenotip'],
 source:['参数依据与单位','參數依據與單位','Parameter rationale and units','Justification et unités','Justificación y unidades','Parametroaren oinarria eta unitateak','Justificació i unitats'],
 tilt:['风险倾斜参数 t（逗号分隔）','風險傾斜參數 t（逗號分隔）','Risk tilts t (comma separated)','Paramètres t (séparés par virgules)','Parámetros t (separados por comas)','t parametroak (komaz bereizita)','Paràmetres t (separats per comes)'],
 note:['默认仅比较误差向量与 Pareto 候选。正 t 强调大误差，负 t 强调小误差；在外层结果中选出的方案需要另行验证。','預設僅比較誤差向量及 Pareto 候選。正 t 強調大誤差，負 t 強調小誤差；於外層結果選出的方案需要另行驗證。','Default: loss vectors and Pareto candidates. Positive t emphasizes large errors, negative t small errors. A choice made on outer results needs new validation.','Par défaut : pertes et candidats Pareto. t positif accentue les grandes erreurs. Un choix sur les résultats externes nécessite une nouvelle validation.','Por defecto: pérdidas y candidatos Pareto. t positivo enfatiza errores grandes. Elegir con resultados externos requiere nueva validación.','Lehenetsia: galera-bektoreak eta Pareto hautagaiak. t positiboak errore handiak azpimarratzen ditu. Kanpoko emaitzetan hautatzeak beste balidazio bat behar du.','Per defecte: pèrdues i candidats Pareto. t positiu destaca errors grans. Triar amb resultats externs requereix nova validació.'],
 advanced:['权重、约束与来源','權重、約束與來源','Weights, constraints and sources','Poids, contraintes et sources','Pesos, restricciones y fuentes','Pisuak, mugak eta iturriak','Pesos, restriccions i fonts'],
 material:['材料等权','材料等權','Equal material weights','Poids égaux par individu','Pesos iguales por individuo','Banakoen pisu berdina','Pesos iguals per individu'],
 group:['声明群体等权','聲明族群等權','Equal declared-group weights','Poids égaux par groupe','Pesos iguales por grupo','Taldeen pisu berdina','Pesos iguals per grup'],
 blocks:['区块表：block_id、pair_type、callable_length、mutation_count','區塊表：block_id、pair_type、callable_length、mutation_count','Blocks: block_id, pair_type, callable_length, mutation_count','Blocs : block_id, pair_type, callable_length, mutation_count','Bloques: block_id, pair_type, callable_length, mutation_count','Blokeak: block_id, pair_type, callable_length, mutation_count','Blocs: block_id, pair_type, callable_length, mutation_count'],
 models:['固定候选模型表：模型名、两种溯祖率、两个向后迁移率及参数来源','固定候選模型表：模型名、兩種溯祖率、兩個向後遷移率及參數來源','Fixed models: ID, two coalescence rates, two backward migration rates, parameter source','Modèles fixes : identifiant, taux de coalescence et migration rétrospective, source','Modelos fijos: ID, tasas de coalescencia y migración retrospectiva, fuente','Eredu finkoak: ID, koaleszentzia- eta atzerako migrazio-tasak, iturria','Models fixos: ID, taxes de coalescència i migració retrospectiva, font'],
 clock:['每碱基、每条谱系的突变率（须与模型时间单位一致）','每鹼基、每條譜系的突變率（須與模型時間單位一致）','Mutation rate per base per lineage (same time unit as model rates)','Taux de mutation par base et lignée (même unité de temps)','Tasa de mutación por base y linaje (misma unidad temporal)','Mutazio-tasa base eta leinu bakoitzeko (denbora-unitate bera)','Taxa de mutació per base i llinatge (mateixa unitat temporal)'],
 historyNote:['这是两条谱系、两个群体的固定中性模型比较；输入包括零突变区块。不会从 RNA 表达量自动生成遗传历史或补填突变时钟。','這是兩條譜系、兩個族群的固定中性模型比較；輸入包括零突變區塊。不會由 RNA 表達量自動產生遺傳歷史或補填突變時鐘。','Fixed neutral two-lineage, two-deme comparisons; include zero-mutation blocks. Expression values do not provide a mutation clock or genetic history.','Comparaison neutre de deux lignées et populations ; inclure les blocs sans mutation. Les valeurs d’expression ne fournissent pas d’horloge.','Comparación neutral de dos linajes y poblaciones; incluya bloques sin mutaciones. La expresión no aporta un reloj mutacional.','Bi leinu eta bi populazioren eredu neutral finkoak; mutaziorik gabeko blokeak ere sartu. Adierazpenak ez du mutazio-erlojurik ematen.','Comparació neutral de dos llinatges i poblacions; incloeu blocs sense mutacions. L’expressió no aporta un rellotge mutacional.'],
 assumptions:['模型与采样条件（按数据实际情况确认）','模型與抽樣條件（依資料實況確認）','Model and sampling conditions (confirm from the data)','Conditions du modèle et échantillonnage','Condiciones del modelo y muestreo','Ereduaren eta laginketaren baldintzak','Condicions del model i mostreig'],
 neutral_blocks_confirmed:['中性区块有依据','中性區塊有依據','Neutral blocks supported','Neutralité justifiée','Neutralidad justificada','Neutraltasuna arrazoituta','Neutralitat justificada'],
 within_block_recombination_negligible_confirmed:['块内重组可忽略','區塊內重組可忽略','Negligible within-block recombination','Recombinaison interne négligeable','Recombinación interna despreciable','Bloke barruko birkonbinazio arbuiagarria','Recombinació interna negligible'],
 infinite_sites_confirmed:['无限位点近似适用','無限基因座近似適用','Infinite-sites approximation applies','Approximation des sites infinis','Aproximación de sitios infinitos','Gune infinituen hurbilketa','Aproximació de llocs infinits'],
 ascertainment_accounted_confirmed:['已处理发现与可调用区域偏倚','已處理發現及可呼叫區域偏差','Ascertainment and callable-region bias addressed','Biais de détection pris en compte','Sesgo de detección considerado','Detekzio-alborapena kontuan hartuta','Biaix de detecció considerat'],
 independent_blocks_confirmed:['区块独立性有依据','區塊獨立性有依據','Block independence supported','Indépendance des blocs justifiée','Independencia de bloques justificada','Blokeen independentzia arrazoituta','Independència de blocs justificada']};
const t=k=>(words[k]||[])[(locales.includes(window.OryviaI18n?.locale)?locales.indexOf(window.OryviaI18n.locale):2)]||k;
Object.assign(words,{
 aggregation:['评价权重','評估權重','Evaluation weighting','Pondération de l’évaluation','Ponderación de evaluación','Ebaluazioaren haztapena','Ponderació de l’avaluació'],
 limits:['误差上限（留空表示不约束）','誤差上限（留空表示不約束）','Error limit (blank: no constraint)','Limite d’erreur (vide : aucune)','Límite de error (vacío: ninguno)','Errore-muga (hutsik: mugarik ez)','Límit d’error (buit: cap)'],
 weights:['决策权重（留空表示不用总分）','決策權重（留空表示不用總分）','Decision weight (blank: no score)','Poids de décision (vide : aucun score)','Peso de decisión (vacío: sin puntuación)','Erabaki-pisua (hutsik: puntuaziorik ez)','Pes de decisió (buit: sense puntuació)'],
 metric_scales:['误差尺度（与表型单位相同）','誤差尺度（與表現型單位相同）','Error scale (same phenotype unit)','Échelle d’erreur (unité du phénotype)','Escala de error (unidad del fenotipo)','Errore-eskala (fenotipoaren unitatea)','Escala d’error (unitat del fenotip)'],
 constraint_source:['误差上限的应用依据','誤差上限的應用依據','Application basis for limits','Justification des limites','Justificación de los límites','Mugen aplikazio-oinarria','Justificació dels límits'],
 weight_source:['决策权重的依据','決策權重的依據','Basis for decision weights','Justification des poids','Justificación de los pesos','Erabaki-pisuen oinarria','Justificació dels pesos'],
 scale_source:['误差尺度的依据与单位','誤差尺度的依據與單位','Basis and units for error scales','Justification et unités des échelles','Justificación y unidades de las escalas','Eskalen oinarria eta unitateak','Justificació i unitats de les escales'],
 mae:['平均绝对误差','平均絕對誤差','Mean absolute error','Erreur absolue moyenne','Error absoluto medio','Batez besteko errore absolutua','Error absolut mitjà'],
 rmse:['均方根误差','均方根誤差','Root mean squared error','Racine de l’erreur quadratique moyenne','Raíz del error cuadrático medio','Batez besteko errore koadratikoaren erroa','Arrel de l’error quadràtic mitjà'],
 worst_group_mae:['最差已观测群体误差','最差已觀測族群誤差','Worst observed-group error','Erreur du groupe observé le plus défavorable','Error del peor grupo observado','Behatutako talde txarrenaren errorea','Error del pitjor grup observat'],
 retainedRows:['已保留完整预测表；大表无需逐格渲染，可继续设置参数。材料数：','已保留完整預測表；大表無需逐格呈現，可繼續設定參數。材料數：','Full prediction table retained; parameters remain editable without rendering every cell. Materials: ','Table complète conservée ; les paramètres restent modifiables sans afficher chaque cellule. Individus : ','Tabla completa conservada; puede ajustar parámetros sin dibujar cada celda. Individuos: ','Taula osoa gordeta; parametroak editagarri dira gelaxka guztiak marraztu gabe. Banakoak: ','Taula completa conservada; els paràmetres es poden editar sense dibuixar cada cel·la. Individus: ']
});
Object.assign(words,{
 pairTitle:["独立留出集的两方案比较","獨立留出集的兩方案比較","Compare two predictors on an independent holdout","Comparer deux prédicteurs sur un jeu indépendant","Comparar dos predictores en una muestra independiente","Konparatu bi iragarle proba-multzo independente batean","Compara dos predictors en una mostra independent"],
 pairDesign:["两套预测须在查看留出结局前冻结。参考方案也是预测值；observed 应来自独立测量。","兩套預測須在檢視留出結局前凍結。參考方案也是預測值；observed 應來自獨立測量。","Freeze both predictors before inspecting holdout outcomes. The reference is another predictor; observed must come from an independent measurement.","Figer les deux prédicteurs avant de consulter les résultats du jeu indépendant. La référence est un prédicteur ; observed provient d’une mesure indépendante.","Fije ambos predictores antes de examinar los resultados de prueba. La referencia es otro predictor; observed procede de una medición independiente.","Finkatu bi iragarleak probako emaitzak ikusi aurretik. Erreferentzia beste iragarle bat da; observed neurketa independente batetik dator.","Fixeu tots dos predictors abans de consultar els resultats de prova. La referència és un altre predictor; observed prové d’una mesura independent."],
 pairEnable:["设置比较","設定比較","Set up comparison","Configurer la comparaison","Configurar comparación","Konfiguratu konparazioa","Configura la comparació"],
 pairClear:["移除这项比较","移除此項比較","Remove this comparison","Retirer cette comparaison","Quitar esta comparación","Kendu konparazio hau","Treu aquesta comparació"],
 pairExample:["载入模拟示例并替换本页输入","載入模擬範例並替換本頁輸入","Load simulated example and replace current inputs","Charger l’exemple simulé et remplacer les entrées","Cargar el ejemplo simulado y sustituir las entradas","Kargatu simulatutako adibidea eta ordeztu sarrerak","Carrega l’exemple simulat i substitueix les entrades"],
 pairReference:["参考预测方案","參考預測方案","Reference predictor","Prédicteur de référence","Predictor de referencia","Erreferentziazko iragarlea","Predictor de referència"],
 pairCandidate:["待比较预测方案","待比較預測方案","Candidate predictor","Prédicteur candidat","Predictor candidato","Hautagai-iragarlea","Predictor candidat"],
 pairCap:["单次绝对误差的截顶值","單次絕對誤差的截頂值","Cap on each absolute error","Plafond de chaque erreur absolue","Tope de cada error absoluto","Errore absolutu bakoitzaren goiko muga","Límit de cada error absolut"],
 pairMargin:["可接受的平均误差增量","可接受的平均誤差增量","Acceptable increase in mean error","Hausse acceptable de l’erreur moyenne","Aumento aceptable del error medio","Batez besteko errorearen igoera onargarria","Augment acceptable de l’error mitjà"],
 pairAlpha:["单侧错误概率 α","單側錯誤機率 α","One-sided error probability α","Probabilité d’erreur unilatérale α","Probabilidad de error unilateral α","Alde bakarreko errore-probabilitatea α","Probabilitat d’error unilateral α"],
 pairConditions:["截顶值 B 与容许增量 δ 均使用表型原单位。要求 0 ≤ δ < B 且 0 < α < 1。","截頂值 B 與容許增量 δ 均使用表現型原單位。須滿足 0 ≤ δ < B 且 0 < α < 1。","Use outcome units for cap B and margin δ. Require 0 ≤ δ < B and 0 < α < 1.","Le plafond B et la marge δ sont dans l’unité du résultat. Il faut 0 ≤ δ < B et 0 < α < 1.","El tope B y el margen δ usan la unidad del resultado. Se requiere 0 ≤ δ < B y 0 < α < 1.","B mugak eta δ marjinak emaitzaren unitatea dute. Baldintzak: 0 ≤ δ < B eta 0 < α < 1.","El límit B i el marge δ usen la unitat del resultat. Cal 0 ≤ δ < B i 0 < α < 1."],
 pairBlock:["独立抽样单位","獨立抽樣單位","Independent sampling unit","Unité d’échantillonnage indépendante","Unidad de muestreo independiente","Laginketa-unitate independentea","Unitat de mostreig independent"],
 pairMap:["独立单位与所属层（每行两列，以制表符分隔）","獨立單位與所屬層（每列兩欄，以定位字元分隔）","Block ID and stratum (two tab-separated columns per line)","Identifiant du bloc et strate (deux colonnes séparées par une tabulation)","ID de bloque y estrato (dos columnas separadas por tabulador)","Blokearen IDa eta geruza (bi zutabe, tabuladorez bereizita)","ID de bloc i estrat (dues columnes separades per tabulador)"],
 pairWeights:["目标层与占比（每行两列，包括没有留出样本的层）","目標層與占比（每列兩欄，包括沒有留出樣本的層）","Target stratum and probability (two columns; include strata absent from the holdout)","Strate cible et probabilité (deux colonnes ; inclure les strates non observées)","Estrato objetivo y probabilidad (dos columnas; incluya los estratos sin muestra)","Helburuko geruza eta probabilitatea (bi zutabe; sartu proban ez dauden geruzak)","Estrat objectiu i probabilitat (dues columnes; incloeu els estrats sense mostra)"],
 pairSource:["设计依据及预先登记位置","設計依據及預先登記位置","Design rationale and protocol source","Justification et source du protocole","Fundamento y fuente del protocolo","Diseinuaren arrazoia eta protokolo-iturria","Fonament i font del protocol"],
 pairFrozen:["查看留出结局前已确定预测方案、层权重、上限和容许增量","檢視留出結局前已確定預測方案、層權重、上限和容許增量","Predictors, target weights, cap and margin were fixed before seeing holdout outcomes","Prédicteurs, poids, plafond et marge fixés avant d’examiner les résultats","Predictores, pesos, tope y margen fijados antes de examinar los resultados","Iragarleak, pisuak, muga eta marjina probako emaitzak ikusi aurretik finkatu dira","Predictors, pesos, límit i marge fixats abans de consultar els resultats"],
 pairIndependent:["参考结局来自独立留出观测，各层内按声明的独立单位抽样","參考結局來自獨立留出觀測，各層內按聲明的獨立單位抽樣","Outcomes come from an independent holdout; blocks are independently sampled within strata","Résultats issus d’un jeu indépendant ; blocs échantillonnés indépendamment par strate","Resultados de una muestra independiente; bloques independientes en cada estrato","Emaitzak proba-multzo independente batekoak dira; blokeak geruza bakoitzean independenteki lagindu dira","Resultats d’una mostra independent; blocs independents en cada estrat"],
 pairStage:["仅适用于 heldout_test。交叉验证折可继续用于描述性比较。","僅適用於 heldout_test。交叉驗證折仍可用於描述性比較。","Requires heldout_test. Cross-validation folds support descriptive comparisons.","Nécessite heldout_test. La validation croisée permet des comparaisons descriptives.","Requiere heldout_test. Los pliegues de validación cruzada permiten comparar de forma descriptiva.","heldout_test behar da. Balidazio gurutzatuko tolesturak konparazio deskribatzaileetarako dira.","Cal heldout_test. Els plecs de validació creuada permeten comparacions descriptives."],
 pairApply:["应用比较设置","套用比較設定","Apply comparison settings","Appliquer les réglages","Aplicar parámetros","Aplikatu ezarpenak","Aplica els paràmetres"],
 pairInvalid:["核对两套方案、数值范围、两个确认项及层信息。每个独立单位只映射一次，目标占比之和应为 1。","核對兩套方案、數值範圍、兩個確認項及分層。每個獨立單位只對應一次，目標占比總和須為 1。","Check the two predictors, ranges, both design confirmations and strata. Map each block once; target probabilities must sum to one.","Vérifier les prédicteurs, valeurs, deux confirmations et strates. Attribuer chaque bloc une fois ; la somme des poids vaut un.","Revise predictores, valores, confirmaciones y estratos. Asigne cada bloque una vez; los pesos deben sumar uno.","Egiaztatu iragarleak, balioak, bi baieztapenak eta geruzak. Esleitu bloke bakoitza behin; pisuen batura bat izan behar da.","Reviseu predictors, valors, confirmacions i estrats. Assigneu cada bloc un cop; els pesos han de sumar u."],
 pairPending:["有尚未应用的比较设置","有尚未套用的比較設定","Comparison settings have unapplied edits","Modifications en attente","Hay cambios sin aplicar","Aldaketak aplikatu gabe daude","Hi ha canvis pendents"],
 pairEffect:["候选减参考的平均截顶误差差值范围","候選減參考的平均截頂誤差差值範圍","Mean capped-error difference, candidate minus reference: compatible range","Écart moyen d’erreur plafonnée, candidat moins référence : plage compatible","Diferencia media del error acotado, candidato menos referencia: intervalo compatible","Errore mugatuen batez besteko aldea, hautagaia ken erreferentzia: tarte bateragarria","Diferència mitjana de l’error limitat, candidat menys referència: interval compatible"],
 pairUpper:["平均误差差值的单侧置信上界","平均誤差差值的單側信賴上界","One-sided upper confidence bound on mean error difference","Borne de confiance unilatérale supérieure de l’écart moyen","Límite superior de confianza unilateral de la diferencia media","Batez besteko aldearen alde bakarreko konfiantza-goi muga","Límit superior de confiança unilateral de la diferència mitjana"],
 pairMissing:["未观测目标层所占比例","未觀測目標層所占比例","Target probability in unobserved strata","Part de la cible dans les strates non observées","Proporción objetivo en estratos no observados","Behatu gabeko geruzen helburuko proportzioa","Proporció objectiu dels estrats no observats"],
 pairOrder:["多个备选方案的预设优先顺序（可选，每行一个方案 ID）","多個備選方案的預設優先順序（選填，每行一個方案 ID）","Prespecified order of alternatives (optional, one ID per line)","Ordre prévu des alternatives (facultatif, un ID par ligne)","Orden previsto de las alternativas (opcional, un ID por línea)","Aukeren aurrez ezarritako ordena (hautazkoa, ID bat lerroko)","Ordre preestablert de les alternatives (opcional, un ID per línia)"],
 pairChoice:["按预设顺序和全组误差界推荐","按預設順序與全組誤差界推薦","Recommended by prespecified order and simultaneous bounds","Choix par ordre prévu et bornes simultanées","Propuesta por orden previsto y cotas simultáneas","Aurretiko ordenaz eta aldibereko mugez gomendatua","Proposta segons l’ordre previst i els límits simultanis"],
 pairSupport:["上界达到预设的非劣效标准。","上界達到預設的非劣效標準。","The upper bound meets the prespecified noninferiority criterion.","La borne satisfait au critère de non-infériorité prévu.","El límite cumple el criterio de no inferioridad predefinido.","Goiko mugak aurrez zehaztutako ez-gutxiagotasun irizpidea betetzen du.","El límit compleix el criteri de no inferioritat predefinit."],
 pairUnresolved:["上界超过容许增量，本次数据不足以确认非劣效。","上界超過容許增量，本次資料不足以確認非劣效。","The upper bound exceeds the margin. These data do not establish noninferiority.","La borne dépasse la marge. Ces données ne permettent pas de conclure à la non-infériorité.","El límite supera el margen. Estos datos no establecen no inferioridad.","Goiko mugak marjina gainditzen du. Datu hauek ez dute ez-gutxiagotasuna frogatzen.","El límit supera el marge. Aquestes dades no estableixen no inferioritat."],
 pairStrata:["各目标层","各目標層","Target strata","Strates cibles","Estratos objetivo","Helburuko geruzak","Estrats objectiu"],
 pairN:["独立单位数","獨立單位數","Independent blocks","Blocs indépendants","Bloques independientes","Bloke independenteak","Blocs independents"],
 pairMass:["目标占比","目標占比","Target probability","Probabilité cible","Probabilidad objetivo","Helburuko probabilitatea","Probabilitat objectiu"],
 pairRange:["层内误差差值范围","層內誤差差值範圍","Within-stratum difference range","Plage de la différence dans la strate","Rango de diferencia en el estrato","Geruza barruko aldearen tartea","Interval de diferència dins l’estrat"],
 pairHelp:["预测缺失时用该项误差的允许范围；没有观测的目标层仍保留原权重。置信上界另计有限抽样的不确定性。","預測缺失時採用該項誤差的容許範圍；無觀測的目標層仍保留原權重。信賴上界另計有限抽樣的不確定性。","Missing predictions contribute their allowed loss range. Unobserved target strata retain their original weights. The confidence bound also includes sampling uncertainty.","Une prédiction manquante contribue sa plage d’erreur admissible. Une strate non observée garde son poids. La borne inclut aussi l’incertitude d’échantillonnage.","Las predicciones faltantes aportan su rango de pérdida admisible. Los estratos sin observaciones conservan su peso. El límite incluye la incertidumbre de muestreo.","Falta diren iragarpenek galera-tarte onargarria dute. Behatu gabeko geruzek pisuak mantentzen dituzte. Mugak laginketa-ziurgabetasuna ere hartzen du barne.","Les prediccions mancants aporten el rang d’error admissible. Els estrats no observats conserven el pes. El límit inclou la incertesa del mostreig."]
});
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const handles=id=>ids.includes(id),field=(key,label,value,type='text')=>`<label>${e(t(label))}<input data-eval-key="${key}" type="${type}" ${type==='number'?'step="any"':''} value="${e(value??'')}"></label>`;
function tsv(rows,keys){return [keys.join('\t'),...(rows||[]).map(r=>keys.map(k=>r[k]??'').join('\t'))].join('\n')}
function editor(kind,label,value){return `<label>${e(t(label))}<textarea rows="7" data-eval-table="${kind}" spellcheck="false">${e(value)}</textarea></label><button type="button" class="button small" data-eval-apply="${kind}">${e(t('apply'))}</button>`}
function inputPanel(m,r,busy,context){if(!handles(m.id))return base.inputPanel(m,r,busy,context);const p=r?.payload||{};let html='';
 if(m.id==='multiobjective_loss'){const keys=p.candidate_ids||[],skipTable=(p.rows?.length||0)*(keys.length+3)>20000,rows=(skipTable?[]:(p.rows||[])).map(v=>({sample_id:v.sample_id,observed:v.observed,...(v.group!=null?{group:v.group}:{}),...(v.outer_fold!=null?{outer_fold:v.outer_fold}:{}),...Object.fromEntries(Object.entries(v.predictions||{}).map(([k,value])=>['prediction:'+k,value]))}));const columns=['sample_id','observed',...(rows.some(v=>v.group!=null)?['group']:[]),...(rows.some(v=>v.outer_fold!=null)?['outer_fold']:[]),...keys.map(k=>'prediction:'+k)];html=(skipTable?`<p data-eval-retained-rows="${e(p.rows.length)}">${e(t('retainedRows'))}${e(p.rows.length)}</p>`:editor('predictions','predictions',tsv(rows,columns)))+field('payload.outcome_unit','unit',p.outcome_unit)+`<label>${e(t('stage'))}<select data-eval-key="payload.evaluation_stage">${['outer_oof','heldout_test','training_cv','in_sample','simulation'].map(v=>`<option ${p.evaluation_stage===v?'selected':''}>${v}</option>`).join('')}</select></label><p>${e(t('note'))}</p>`}
 else{html=editor('blocks','blocks',tsv(p.blocks,['block_id','pair_type','callable_length','mutation_count']))+editor('models','models',tsv(p.models,['model_id','coal_rate_A','coal_rate_B','migration_A_to_B','migration_B_to_A','parameter_source']))+field('payload.mutation_rate_per_base','clock',p.mutation_rate_per_base,'number')+field('payload.mutation_rate_source','source',p.mutation_rate_source)+`<label>rate_unit<select data-eval-key="payload.rate_unit">${['per_generation','per_coalescent_unit'].map(v=>`<option ${p.rate_unit===v?'selected':''}>${v}</option>`).join('')}</select></label>`+field('payload.block_source','source',p.block_source)+`<p>${e(t('historyNote'))}</p><details><summary>${e(t('assumptions'))}</summary>${Object.keys(words).filter(k=>k.endsWith('_confirmed')).map(k=>`<label><input type="checkbox" data-eval-key="assumptions.${k}" ${p.assumptions?.[k]===true?'checked':''}>${e(t(k))}</label>`).join('')}</details>`}
 return `<section class="complete-input evaluation-input"><h3>${e(t('data'))}</h3>${html}</section>`;
}
const pairDrafts=new WeakMap();
const pairFields=['reference','candidate','cap','margin','alpha','block_unit','stratum_by_block','target_weights','design_source','predeclared','independent_holdout'];
const pairBlank=()=>({reference:'',candidate:'',cap:null,margin:null,alpha:null,block_unit:'sample_id',stratum_by_block:{},target_weights:{},design_source:'',predeclared:false,independent_holdout:false});
const pairTable=value=>Object.entries(value||{}).map(([key,v])=>key+'\t'+v).join('\n');
function pairValid(c,p){
 if(!c||typeof c!=='object'||Object.keys(c).some(k=>!pairFields.includes(k)&&k!=='selection_order')||pairFields.some(k=>!Object.hasOwn(c,k)))return false;
 if(p.evaluation_stage!=='heldout_test'||c.predeclared!==true||c.independent_holdout!==true||!c.design_source?.trim())return false;
 if(!p.candidate_ids?.includes(c.reference)||!p.candidate_ids?.includes(c.candidate)||c.reference===c.candidate)return false;
 if(Object.hasOwn(c,'selection_order')&&(!Array.isArray(c.selection_order)||c.selection_order.length<1||c.selection_order.length>32||new Set(c.selection_order).size!==c.selection_order.length||!c.selection_order.includes(c.candidate)||c.selection_order.some(id=>!p.candidate_ids?.includes(id)||id===c.reference)))return false;
 if(![c.cap,c.margin,c.alpha].every(Number.isFinite)||!(c.cap>c.margin&&c.margin>=0&&c.alpha>0&&c.alpha<1))return false;
 if(!['sample_id','group'].includes(c.block_unit)||!c.stratum_by_block||!c.target_weights||Array.isArray(c.stratum_by_block)||Array.isArray(c.target_weights))return false;
 const blocks=new Set((p.rows||[]).map(r=>r[c.block_unit])),mapped=Object.entries(c.stratum_by_block),weights=Object.entries(c.target_weights);
 if(!blocks.size||blocks.size!==mapped.length||!weights.length||weights.some(([k,w])=>!k.trim()||!Number.isFinite(w)||w<0||w>1))return false;
 if(mapped.some(([k,s])=>!k.trim()||!blocks.has(k)||typeof s!=='string'||!Object.hasOwn(c.target_weights,s)))return false;
 let sum=0,correction=0;for(const [,w] of weights){const y=w-correction,next=sum+y;correction=(next-sum)-y;sum=next}
 return Math.abs(sum-1)<=1e-12;
}
function parsePairTable(text,numeric){
 if(!text.trim())return {};
 const entries=text.replace(/\r/g,'').split('\n').filter(row=>row.trim()).map(row=>{
  const cells=row.split('\t');if(cells.length!==2||cells.some(c=>!c.trim()))throw Error(t('pairInvalid'));
  const [key,value]=cells;const w=numeric?window.OryviaNumbers.parseInput(value):value;
  if(numeric&&!Number.isFinite(w))throw Error(t('pairInvalid'));
  return [key,w];
 });
 if(new Set(entries.map(([id])=>id)).size!==entries.length)throw Error(t('pairInvalid'));
 return Object.fromEntries(entries);
}
function pairEditor(r){
 const c=r?.config?.paired_comparison,d=pairDrafts.get(r),p=r?.payload||{};
 const button=(action,label)=>'<button type="button" class="button small" data-eval-pair-action="'+action+'">'+e(t(label))+'</button>';
 const example=button('example','pairExample');
 let body='<p>'+e(t('pairDesign'))+'</p>';
 if(!c)return '<details class="ml-complete-tables" data-eval-pair-section><summary>'+e(t('pairTitle'))+'</summary>'+body+button('enable','pairEnable')+' '+example+'</details>';
 const get=k=>d?.[k]??c[k];
 const input=(k,label,type)=>'<label>'+e(t(label))+'<input data-eval-pair="'+k+'" type="'+type+'" '+(type==='number'?'step="any"':'')+' value="'+e(get(k)??'')+'"></label>';
 const select=(k,label,opts)=>'<label>'+e(t(label))+'<select data-eval-pair="'+k+'"><option value="">—</option>'+opts.map(id=>'<option value="'+e(id)+'" '+(id===get(k)?'selected':'')+'>'+e(id)+'</option>').join('')+'</select></label>';
 const table=(k,label)=>'<label>'+e(t(label))+'<textarea data-eval-pair="'+k+'" rows="4" spellcheck="false">'+e(d?.[k]??pairTable(c[k]))+'</textarea></label>';
 const check=(k,label)=>'<label><input data-eval-pair="'+k+'" type="checkbox" '+(get(k)===true?'checked':'')+'>'+e(t(label))+'</label>';
 const ids=p.candidate_ids||[];
 body+=(p.evaluation_stage==='heldout_test'?'':'<p>'+e(t('pairStage'))+'</p>')+select('reference','pairReference',ids)+select('candidate','pairCandidate',ids)
      +'<p>'+e(t('pairConditions'))+(p.outcome_unit?' ('+e(p.outcome_unit)+')':'')+'</p>'
      +input('cap','pairCap','number')+input('margin','pairMargin','number')+input('alpha','pairAlpha','number')
      +select('block_unit','pairBlock',['sample_id','group'])+table('stratum_by_block','pairMap')+table('target_weights','pairWeights')
      + '<label>'+e(t('pairOrder'))+'<textarea data-eval-pair="selection_order" rows="2" spellcheck="false">'+e(d?.selection_order??(c.selection_order||[]).join('\n'))+'</textarea></label>'
      +input('design_source','pairSource','text')+check('predeclared','pairFrozen')+check('independent_holdout','pairIndependent')
      +button('apply','pairApply')+' '+button('clear','pairClear')+' '+example
      +'<p data-eval-pair-status role="status">'+e(d?t('pairPending'):'')+'</p>';
 return '<details class="ml-complete-tables" open data-eval-pair-section><summary>'+e(t('pairTitle'))+'</summary>'+body+'</details>';
}
function groupErrorSummary(analysis, wrapper) {
 const groups = [analysis.group_losses, wrapper.tables?.loss_group_metrics]
  .find(rows => Array.isArray(rows) && rows.some(row => row && Object.hasOwn(row,'centered_rmse')));
 if (!groups) return '';
 const format = value => {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(value.trim()))) return '—';
  if (!Number.isFinite(Number(value))) return '—';
  return e(window.OryviaNumbers?.continuous(Number(value), 5) ?? String(value));
 };
 // Present every candidate for a group together. Retain the full table in the download.
 const byGroup = new Map();
 for (const row of groups) {
  if (!byGroup.has(row.group)) byGroup.set(row.group, []);
  byGroup.get(row.group).push(row);
 }
 const preview = [];
 for (const rows of byGroup.values()) {
  if (preview.length && preview.length + rows.length > 24) break;
  preview.push(...rows);
 }
 const headings = [t('trialGroup'), t('pairCandidate'), t('trialN'), 'RMSE', t('trialBias'), t('trialCentered')];
 const headers = headings.map(title => '<th scope="col">' + e(title) + '</th>').join('');
 const body = preview.map(row => '<tr><th scope="row">' + e(row.group) + '</th><td>' + e(row.candidate_id)
  + '</td><td>' + e(row.n) + '</td><td>' + format(row.rmse) + '</td><td>' + format(row.mean_error)
  + '</td><td>' + format(row.centered_rmse) + '</td></tr>').join('');
 const count = preview.length < groups.length ? ' · ' + preview.length + ' / ' + groups.length : '';
 return '<details class="ml-complete-tables" data-eval-group-errors><summary>'+ e(t('trialErrors')) + count
  + '</summary><p>' + e(t('trialGuide')) + '</p><div class="ml-table-wrap"><table><caption>'
  + e(analysis.outcome_unit || '') + '</caption><thead><tr>' + headers + '</tr></thead><tbody>' + body
  + '</tbody></table></div><small>' + e(t('trialAll')) + ' · <code>loss_group_metrics.tsv</code></small></details>';
}
function summary(wrapper){
 let original=base.summary?.(wrapper)||'';
 if(wrapper?.method_id!=='multiobjective_loss')return original;
 const a=wrapper.analysis||{},v=a.paired_comparison||wrapper.tables?.paired_target_risk?.[0];
 const gains=a.baseline_gains||wrapper.tables?.loss_baseline_gains;
 if(Array.isArray(gains)&&gains.length){
  const num=x=>Number.isFinite(x)?(window.OryviaNumbers?.continuous(x,5)??String(x)):'—';
  const headers=[t('pairCandidate'),t('gainUnit')+(a.outcome_unit?' ('+a.outcome_unit+'²)':''),t('relativeGain')];
  const body=gains.map(g=>'<tr><td>'+e(g.candidate_id)+'</td><td>'+e(num(g.mse_gain))+'</td><td>'+e(Number.isFinite(g.skill_mse)?num(100*g.skill_mse)+'%':'—')+'</td></tr>').join('');
  original+='<section class="ml-complete-tables" data-eval-gains><h3>'+e(t('gainTitle'))+'</h3><p>'+e(t('pairReference'))+' · '+e(gains[0].reference)+'</p><p>'+e(t('gainGuide'))+'</p><div class="ml-table-wrap"><table><thead><tr>'+headers.map(h=>'<th>'+e(h)+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table></div></section>';
 }
 original += groupErrorSummary(a, wrapper);
 if(!v)return original;
 const format=x=>Number.isFinite(x)?(window.OryviaNumbers?.continuous(x,5)??String(x)):'—';
 const unit=a.outcome_unit||'',value=x=>format(x)+(unit?' '+unit:''),pair=v.candidate+' − '+v.reference;
 const percent=x=>Number.isFinite(x)?(window.OryviaNumbers?.format(100*x,{digits:5})??String(100*x))+'%':'—';
 const row=(name,v)=>'<dt>'+e(t(name))+'</dt><dd>'+e(v)+'</dd>';
 const strata=v.strata||wrapper.tables?.paired_target_strata||wrapper.tables?.paired_comparison__strata||[];
 const blockRows=strata.slice(0,16).map(s=>'<tr><td>'+e(s.stratum)+'</td><td>'+e(format(s.target_weight))+'</td><td>'+e(s.independent_blocks)+'</td><td>'+e(value(s.lower_difference)+' … '+value(s.upper_difference))+'</td></tr>').join('');
 const table=blockRows?'<details><summary>'+e(t('pairStrata'))+' (1–'+Math.min(strata.length,16)+' / '+strata.length+')</summary><div class="ml-table-wrap"><table><thead><tr>'+['pairStrata','pairMass','pairN','pairRange'].map(k=>'<th scope="col">'+e(t(k))+'</th>').join('')+'</tr></thead><tbody>'+blockRows+'</tbody></table></div></details>':'';
 const decisions=v.selection?.decisions||wrapper.tables?.paired_target_choices||[];
 const recommended=v.selection?.recommended??(decisions.find(item=>item.supported===true||item.supported==='True')?.candidate||v.reference);
 const choice=decisions.length?'<p data-eval-family-choice>'+e(t('pairChoice'))+' · <strong>'+e(recommended)+'</strong></p>':'';
 return original+'<section class="ml-complete-tables" data-eval-pair-result><h3>'+e(t('pairTitle'))+'</h3><p><strong>'+e(pair)+'</strong></p><dl>'
  +row('pairEffect',value(v.capped_error_difference_lower)+' … '+value(v.capped_error_difference_upper))+row('pairUpper',value(v.one_sided_upper)+' ('+percent(v.confidence)+')')+row('pairMargin',value(v.margin))+row('pairMissing',percent(v.unobserved_target_mass))+row('pairN',String(v.independent_blocks))+'</dl><p>'+e(t(v.noninferiority_supported?'pairSupport':'pairUnresolved'))+'</p><p>'+e(t('pairHelp'))+'</p>'+choice+table+'</section>';
}

function parameters(m,r){if(!handles(m.id))return base.parameters(m,r);const c=r?.config||{};if(m.id==='coalescent_laplace')return `<fieldset class="ml-settings evaluation-settings"><label>Laplace s<input data-eval-key="config.laplace_s" value="${e((c.laplace_s||[0]).join(','))}"></label><details><summary>${e(t('advanced'))}</summary><label>model_prior (JSON)<textarea data-eval-json="model_prior">${e(c.model_prior?JSON.stringify(c.model_prior):'')}</textarea></label></details></fieldset>`;
 const refs=(r?.payload?.candidate_ids||[]).map(id=>'<option value="'+e(id)+'"'+(id===c.reference_prediction?' selected':'')+'>'+e(id)+'</option>').join('');
 const refSelect='<label>'+e(t('pairReference'))+'<select data-eval-reference><option value="">—</option>'+refs+'</select></label>';
 const objectives=['mae','rmse','worst_group_mae'].map(metric=>`<fieldset class="evaluation-objective"><legend>${e(t(metric))}</legend>${['limits','weights','metric_scales'].map(key=>`<label>${e(t(key))}<input type="number" step="any" min="0" data-eval-objective="${key}.${metric}" value="${e(c[key]?.[metric]??'')}"></label>`).join('')}</fieldset>`).join('');
 return `<fieldset class="ml-settings evaluation-settings">${refSelect}${field('config.tilts','tilt',(c.tilts||[0]).join(','))}${field('config.tilt_source','source',c.tilt_source)}<label>${e(t('aggregation'))}<select data-eval-key="config.aggregation">${['material','equal_group'].map(v=>`<option value="${v}" ${c.aggregation===v?'selected':''}>${e(t(v==='material'?'material':'group'))}</option>`).join('')}</select></label><details ${c.paired_comparison?'open':''}><summary>${e(t('advanced'))}</summary><div class="evaluation-objectives">${objectives}</div><div class="evaluation-sources">${['constraint_source','weight_source','scale_source'].map(k=>field('config.'+k,k,c[k])).join('')}</div>${pairEditor(r)}</details></fieldset>`;
}
function ready(r){if(!handles(r?.method_id))return base.ready(r);try{const p=r.payload||{},c=r.config||{},text=v=>typeof v==='string'&&v.trim(),num=v=>typeof v==='number'&&Number.isFinite(v),object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 if(r.method_id==='multiobjective_loss'){
  if(!Array.isArray(p.rows)||!p.rows.length||!Array.isArray(p.candidate_ids)||!p.candidate_ids.length||!text(p.outcome_unit)||!['outer_oof','heldout_test','training_cv','in_sample','simulation'].includes(p.evaluation_stage))return false;
  if(p.rows.some(row=>Object.hasOwn(row,'outer_fold'))&&(p.evaluation_stage!=='outer_oof'||p.rows.some(row=>!Number.isSafeInteger(row.outer_fold)||row.outer_fold<1)))return false;
  if(Object.hasOwn(c,'reference_prediction')&&!p.candidate_ids.includes(c.reference_prediction))return false;
  if(pairDrafts.has(r)||(Object.hasOwn(c,'paired_comparison')&&!pairValid(c.paired_comparison,p)))return false;
  const tilts=c.tilts??[0];if(!Array.isArray(tilts)||!tilts.length||tilts.some(v=>!num(v))||new Set(tilts).size!==tilts.length||tilts.some(v=>v!==0)&&!text(c.tilt_source))return false;
  const limits=c.limits??{},weights=c.weights??{},scales=c.metric_scales??{};if(![limits,weights,scales].every(object))return false;
  if(Object.keys(limits).length&&!text(c.constraint_source))return false;
  if(Object.keys(weights).length&&(!text(c.weight_source)||!text(c.scale_source)||Object.keys(weights).sort().join()!==Object.keys(scales).sort().join()||!Object.values(weights).some(v=>num(v)&&v>0)))return false;
  if(Object.values(limits).some(v=>!num(v)||v<0)||Object.values(weights).some(v=>!num(v)||v<0)||Object.values(scales).some(v=>!num(v)||v<=0))return false;
  return true;
 }
 if(!(p.blocks?.length&&p.models?.length&&num(p.mutation_rate_per_base)&&p.mutation_rate_per_base>=0&&text(p.mutation_rate_source)&&text(p.block_source)&&['per_generation','per_coalescent_unit'].includes(p.rate_unit)))return false;
 if(p.models.some(v=>!text(v.model_id)||!text(v.parameter_source)||!['coal_rate_A','coal_rate_B'].every(k=>num(v[k])&&v[k]>0)||!['migration_A_to_B','migration_B_to_A'].every(k=>num(v[k])&&v[k]>=0)))return false;
 if(c.model_prior&&!Object.keys(words).filter(k=>k.endsWith('_confirmed')).every(k=>p.assumptions?.[k]===true))return false;
 return true;
 }catch{return false}}

function readFold(value){
 const fold=Number(value);
 if(!value.trim()||!Number.isSafeInteger(fold)||fold<1)throw Error('outer_fold must be a positive integer');
 return fold;
}
function parseTable(text,kind){const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(v=>v.length>0).map(v=>v.split('\t'));if(lines.length<2)throw Error('TSV requires a header and data');const head=lines.shift();if(new Set(head).size!==head.length)throw Error('Duplicate columns');const raw=lines.map(v=>{if(v.length!==head.length)throw Error('Column count mismatch');return Object.fromEntries(head.map((k,i)=>[k,v[i]]))});const number=v=>{if(v.trim()==='')return null;const n=Number(v);if(!Number.isFinite(n))throw Error('Nonfinite numeric value');return n};
 if(kind==='predictions'){if(!head.includes('sample_id')||!head.includes('observed'))throw Error('Require sample_id and observed');const prediction_columns=head.filter(k=>k.startsWith('prediction:'));const candidate_ids=prediction_columns.map(k=>k.slice(11));if(head.some(k=>!['sample_id','observed','group','outer_fold',...prediction_columns].includes(k)))throw Error('Prediction headers must start with prediction:');if(!candidate_ids.length||candidate_ids.some(k=>!k))throw Error('Require prediction columns');return {candidate_ids,rows:raw.map(v=>({sample_id:v.sample_id,observed:number(v.observed),...(head.includes('group')?{group:v.group}:{}),...(head.includes('outer_fold')?{outer_fold:readFold(v.outer_fold)}:{}),predictions:Object.fromEntries(candidate_ids.map(k=>[k,number(v['prediction:'+k])]))}))}}
 const required=kind==='blocks'?['block_id','pair_type','callable_length','mutation_count']:['model_id','coal_rate_A','coal_rate_B','migration_A_to_B','migration_B_to_A','parameter_source'];if(head.length!==required.length||required.some(k=>!head.includes(k)))throw Error('Required columns: '+required.join(', '));return raw.map(v=>Object.fromEntries(required.map(k=>[k,['block_id','pair_type','model_id','parameter_source'].includes(k)?v[k]:number(v[k])])));
}
function bindPair(root,ctx,update){
 if(ctx.method!=='multiobjective_loss')return;
 const active=()=>!ctx.busy&&root.isConnected!==false&&(!ctx.currentMethod||ctx.currentMethod()===ctx.method);
 const elements=()=>Array.from(root.querySelectorAll('[data-eval-pair]'));
 const read=()=>Object.fromEntries(elements().map(el=>[el.dataset.evalPair,el.type==='checkbox'?el.checked:el.value]));
 const message=key=>{const el=root.querySelector('[data-eval-pair-status]');if(el)el.textContent=t(key)};
 for(const el of elements())el.addEventListener(el.type==='checkbox'||el.tagName==='SELECT'?'change':'input',()=>{
  if(!active()||!ctx.request())return;
  pairDrafts.set(ctx.request(),read());const run=root.querySelector('[data-ml-run]');if(run)run.disabled=true;message('pairPending');
 });
 for(const el of root.querySelectorAll('[data-eval-pair-action]'))el.addEventListener('click',async()=>{
  if(!active())return;
  const action=el.dataset.evalPairAction,current=ctx.request(),snapshot=ctx.currentSequence?.(),selection=ctx.currentSelection?.();
  if(action==='example'){
   const draft=pairDrafts.get(current);el.disabled=true;
   try{
    const response=await fetch('tutorials/paired_target_loss.json');if(!response.ok)throw Error(String(response.status));
    const wrapped=await response.json(),req=wrapped.request;
    if(!active()||current!==ctx.request()||snapshot!==ctx.currentSequence?.()||selection!==ctx.currentSelection?.()||draft!==pairDrafts.get(current))return;
    if(req?.method_id!==ctx.method||req.synthetic!==true||!pairValid(req.config?.paired_comparison,req.payload))throw Error(t('pairInvalid'));
    if(ctx.replace(req)!==false){ctx.error('');ctx.render()}
   }catch(err){if(active())ctx.error(err.message)}finally{el.disabled=false}
   return;
  }
  if(action==='enable'){update(r=>{r.config.paired_comparison=pairBlank()},true);return}
  if(action==='clear'){if(current)pairDrafts.delete(current);update(r=>{delete r.config.paired_comparison},true);return}
  if(action==='apply'&&current){
   try{
    const d=read(),c={...d};
    for(const k of ['cap','margin','alpha'])c[k]=d[k].trim()===''?null:window.OryviaNumbers.parseInput(d[k]);
    c.stratum_by_block=parsePairTable(d.stratum_by_block,false);
    c.target_weights=parsePairTable(d.target_weights,true);
    const family=(d.selection_order||'').split(/\r?\n/).map(id=>id.trim()).filter(Boolean);if(family.length)c.selection_order=family;else delete c.selection_order;
    if(!pairValid(c,current.payload))throw Error(t('pairInvalid'));
    pairDrafts.delete(current);update(r=>{r.config.paired_comparison=c},true);
   }catch{pairDrafts.set(current,read());const run=root.querySelector('[data-ml-run]');if(run)run.disabled=true;message(current.payload.evaluation_stage==='heldout_test'?'pairInvalid':'pairStage')}
  }
 });
}

function bind(root,ctx){if(!handles(ctx.method))return base.bind(root,ctx);const update=(fn,redraw=false)=>{if(ctx.busy)return;try{
 // Configuration edits do not rewrite prediction rows or rebuild focused DOM.
 // Preserve immutable tables by reference; clone only the editable envelope.
 const current=ctx.request()||{method_id:ctx.method,synthetic:false,payload:{},config:{}},r={...current,payload:{...current.payload},config:structuredClone(current.config||{})};
 if(pairDrafts.has(current))pairDrafts.set(r,pairDrafts.get(current));
 if(current.payload?.assumptions)r.payload.assumptions={...current.payload.assumptions};
 fn(r);ctx.replace(r);ctx.error('');if(redraw)ctx.render();else{const run=root.querySelector?.('[data-ml-run]');if(run)run.disabled=!ready(r);root.querySelector?.('.ml-error[role="alert"]')?.remove()}
 }catch(error){ctx.error(error.message);ctx.render()}};
 root.querySelectorAll('[data-eval-key]').forEach(el=>el.addEventListener('change',()=>update(r=>{const [part,key]=el.dataset.evalKey.split('.');const target=part==='assumptions'?(r.payload.assumptions??={}):(r[part]??={});let value=el.type==='checkbox'?el.checked:el.value;if(['tilts','laplace_s'].includes(key)){value=String(value).split(',').map(v=>v.trim()===''?null:Number(v));if(value.some(v=>v===null||!Number.isFinite(v)))throw Error('Provide finite comma-separated values')}else if(el.type==='number'){value=el.value.trim()===''?null:Number(el.value)}target[key]=value})));
 root.querySelector('[data-eval-reference]')?.addEventListener('change',ev=>update(r=>{r.config??={};if(ev.target.value)r.config.reference_prediction=ev.target.value;else delete r.config.reference_prediction}));
 root.querySelectorAll('[data-eval-json]').forEach(el=>el.addEventListener('change',()=>update(r=>{const key=el.dataset.evalJson;if(el.value.trim()==='')delete r.config[key];else r.config[key]=JSON.parse(el.value)})));
 root.querySelectorAll('[data-eval-objective]').forEach(el=>el.addEventListener('change',()=>update(r=>{const [key,metric]=el.dataset.evalObjective.split('.');r.config??={};const values=r.config[key]??={};if(el.value.trim()==='')delete values[metric];else{const value=Number(el.value);if(!Number.isFinite(value)||value<0||key==='metric_scales'&&value===0)throw Error('Provide a nonnegative value, with positive scales');values[metric]=value}})));
 root.querySelectorAll('[data-eval-apply]').forEach(el=>el.addEventListener('click',()=>update(r=>{const kind=el.dataset.evalApply,parsed=parseTable(root.querySelector('[data-eval-table="'+kind+'"]').value,kind);if(kind==='predictions')Object.assign(r.payload,parsed);else r.payload[kind]=parsed},true)));
 bindPair(root,ctx,update);
 if(ctx.busy)root.querySelectorAll('[data-eval-key],[data-eval-json],[data-eval-objective],[data-eval-apply],[data-eval-table],[data-eval-pair],[data-eval-pair-action]').forEach(el=>el.disabled=true);
}
window.OryviaEvaluationUI={words,inputPanel,parameters,ready,bind,parseTable,summary};
window.OryviaStudyUI={...base,handles:id=>handles(id)||base.handles(id),ready,inputPanel,parameters,bind,summary};
})();
