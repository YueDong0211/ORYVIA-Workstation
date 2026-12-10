/* i18n-locale-table: rows hold zh-Hans, zh-Hant, en, fr, es, eu-BI, ca.
   Effect estimation (single-trait empirical Bayes) results: what was fitted, read from the saved
   prior records (engine.py _mixture_fit) — weight objective, EM diagnostics, assumptions — and a
   Methods paragraph built from those fields. Results saved before a field existed show only what
   they hold. */
(() => {
'use strict';
const L = {
  method: ['方法', '方法', 'Method', 'Méthode', 'Método', 'Metodoa', 'Mètode'],
  method_v: ['单性状经验贝叶斯：零中心正态混合先验并含零点质量（自适应收缩模型，Stephens 2017）；ORYVIA 自行实现，不调用 R 的 ashr', '單性狀經驗貝氏：零中心常態混合先驗並含零點質量（自適應收縮模型，Stephens 2017）；ORYVIA 自行實作，不呼叫 R 的 ashr', 'Single-trait empirical Bayes: zero-centred normal-mixture prior with a point mass at zero (adaptive shrinkage model, Stephens 2017); implemented in ORYVIA, R ashr is not called', 'Bayes empirique par caractère : mélange de lois normales centrées avec masse ponctuelle en zéro (modèle de rétrécissement adaptatif, Stephens 2017) ; implémenté dans ORYVIA, sans appel à ashr de R', 'Bayes empírico por carácter: mezcla de normales centradas con masa puntual en cero (modelo de contracción adaptativa, Stephens 2017); implementado en ORYVIA, sin llamar a ashr de R', 'Ezaugarri bakarreko Bayes enpirikoa: zeroan zentratutako normalen nahastea, zeroan masa puntualarekin (uzkurdura moldagarriaren eredua, Stephens 2017); ORYVIAn inplementatua, R-ren ashr deitu gabe', 'Bayes empíric per caràcter: mescla de normals centrades amb massa puntual a zero (model de contracció adaptativa, Stephens 2017); implementat a ORYVIA, sense cridar ashr d’R'],
  objective: ['混合权重的目标函数', '混合權重的目標函數', 'Weight objective', 'Objectif des poids', 'Objetivo de los pesos', 'Pisuen helburu-funtzioa', 'Objectiu dels pesos'],
  obj_null: ['偏零惩罚，零效应权重 λ0 = {0}（Stephens 2017；ashr 默认）', '偏零懲罰，零效應權重 λ0 = {0}（Stephens 2017；ashr 預設）', 'Null-biased penalty, null weight λ0 = {0} (Stephens 2017; the ashr default)', 'Pénalité orientée vers le nul, poids nul λ0 = {0} (Stephens 2017 ; valeur par défaut d’ashr)', 'Penalización sesgada hacia el nulo, peso nulo λ0 = {0} (Stephens 2017; la de ashr por defecto)', 'Nulurantz alboratutako zigorra, pisu nulua λ0 = {0} (Stephens 2017; ashr-en lehenetsia)', 'Penalització esbiaixada cap al nul, pes nul λ0 = {0} (Stephens 2017; la d’ashr per defecte)'],
  obj_uniform: ['不加惩罚（最大似然；π0 可能被估为 0，此时 lfsr 偏乐观）', '不加懲罰（最大概似；π0 可能被估為 0，此時 lfsr 偏樂觀）', 'No penalty (maximum likelihood; π0 can be estimated as 0, which makes lfsr optimistic)', 'Sans pénalité (maximum de vraisemblance ; π0 peut être estimé à 0, ce qui rend le lfsr optimiste)', 'Sin penalización (máxima verosimilitud; π0 puede estimarse en 0, lo que hace optimista el lfsr)', 'Zigorrik gabe (egiantz handiena; π0 0 gisa estima daiteke, eta horrek lfsr baikorregia egiten du)', 'Sense penalització (màxima versemblança; π0 es pot estimar com a 0, cosa que fa optimista l’lfsr)'],
  obj_old: ['记录中没有目标函数字段（2026-11-30 之前保存的结果按不加惩罚拟合）', '紀錄中沒有目標函數欄位（2026-11-30 之前儲存的結果以不加懲罰擬合）', 'The record has no objective field (results saved before 2026-11-30 were fitted without a penalty)', 'L’enregistrement n’a pas de champ d’objectif (les résultats antérieurs au 30-11-2026 ont été ajustés sans pénalité)', 'El registro no tiene campo de objetivo (los resultados guardados antes del 30-11-2026 se ajustaron sin penalización)', 'Erregistroak ez du helburu-eremurik (2026-11-30 baino lehen gordetako emaitzak zigorrik gabe doitu ziren)', 'El registre no té camp d’objectiu (els resultats desats abans del 30-11-2026 es van ajustar sense penalització)'],
  convergence: ['拟合诊断', '擬合診斷', 'Fit diagnostics', 'Diagnostic d’ajustement', 'Diagnóstico del ajuste', 'Doikuntzaren diagnostikoa', 'Diagnòstic de l’ajust'],
  conv_line: ['{0}：EM 迭代 {1} 次（{2}）；最终最优性间隙 {3}；{4}', '{0}：EM 迭代 {1} 次（{2}）；最終最優性間隙 {3}；{4}', '{0}: EM {1} iterations ({2}); final optimality gap {3}; {4}', '{0} : EM {1} itérations ({2}) ; écart d’optimalité final {3} ; {4}', '{0}: EM {1} iteraciones ({2}); brecha de optimalidad final {3}; {4}', '{0}: EM {1} iterazio ({2}); azken optimaltasun-tartea {3}; {4}', '{0}: EM {1} iteracions ({2}); bretxa d’optimalitat final {3}; {4}'],
  stop_tol: ['达到相对容差', '達到相對容差', 'stopped at the relative tolerance', 'arrêt à la tolérance relative', 'detenido por la tolerancia relativa', 'tolerantzia erlatiboan gelditua', 'aturat per la tolerància relativa'],
  stop_max: ['达到迭代上限', '達到迭代上限', 'stopped at the iteration limit', 'arrêt à la limite d’itérations', 'detenido por el límite de iteraciones', 'iterazio-mugan gelditua', 'aturat pel límit d’iteracions'],
  conv_yes: ['已收敛', '已收斂', 'converged', 'convergé', 'convergió', 'konbergitu da', 'ha convergit'],
  conv_no: ['未收敛', '未收斂', 'not converged', 'non convergé', 'no convergió', 'ez da konbergitu', 'no ha convergit'],
  conv_note: ['“达到迭代上限”本身不表示未收敛；EM 之后还有 SLSQP 精修与顶点交换，是否收敛以最终最优性间隙是否不超过容差判断。', '「達到迭代上限」本身不表示未收斂；EM 之後還有 SLSQP 精修與頂點交換，是否收斂以最終最優性間隙是否不超過容差判斷。', 'Stopping at the EM iteration limit does not by itself mean non-convergence: SLSQP polishing and vertex exchange follow, and convergence is judged by whether the final optimality gap is within the tolerance.', 'Un arrêt à la limite d’itérations EM ne signifie pas à lui seul une non-convergence : un affinage SLSQP et un échange de sommets suivent, et la convergence se juge à l’écart d’optimalité final par rapport à la tolérance.', 'Detenerse en el límite de iteraciones de EM no significa por sí solo falta de convergencia: siguen un refinado SLSQP y un intercambio de vértices, y la convergencia se juzga por si la brecha de optimalidad final está dentro de la tolerancia.', 'EM iterazio-mugan gelditzeak ez du berez konbergentziarik eza esan nahi: ondoren SLSQP fintzea eta erpin-trukea datoz, eta konbergentzia azken optimaltasun-tartea tolerantziaren barruan dagoen ikusita epaitzen da.', 'Aturar-se al límit d’iteracions de l’EM no vol dir per si sol que no hi hagi convergència: després hi ha un refinament SLSQP i un intercanvi de vèrtexs, i la convergència es jutja per si la bretxa d’optimalitat final és dins de la tolerància.'],
  grid: ['先验网格', '先驗網格', 'Prior grid', 'Grille a priori', 'Cuadrícula a priori', 'Sare a priori-a', 'Graella a priori'],
  grid_v: ['{0} 个标准差点（固定网格）', '{0} 個標準差點（固定網格）', '{0} standard deviations (fixed grid)', '{0} écarts types (grille fixe)', '{0} desviaciones estándar (cuadrícula fija)', '{0} desbideratze estandar (sare finkoa)', '{0} desviacions estàndard (graella fixa)'],
  traits: ['性状', '性狀', 'Traits', 'Caractères', 'Caracteres', 'Ezaugarriak', 'Caràcters'],
  assumptions: ['假设', '假設', 'Assumptions', 'Hypothèses', 'Supuestos', 'Hipotesiak', 'Supòsits'],
  assume_short: ['概率按拟合的混合先验计算，先验权重作为已知代入；标准误视为已知；标记间连锁会使不确定性偏小。模型正确时这些概率是校准的，但不包含这三项误差。', '機率按擬合的混合先驗計算，先驗權重作為已知代入；標準誤視為已知；標記間連鎖會使不確定性偏小。模型正確時這些機率是校準的，但不包含這三項誤差。', 'Probabilities are computed under the fitted mixture prior, with its weights plugged in as known; standard errors are treated as known; linkage between markers makes the uncertainty too small. When the model is right these probabilities are calibrated, but they do not include these three sources of error.', 'Les probabilités sont calculées sous le mélange a priori ajusté, ses poids étant pris comme connus ; les erreurs types sont considérées comme connues ; la liaison entre marqueurs sous-estime l’incertitude. Si le modèle est correct, ces probabilités sont calibrées, mais elles n’incluent pas ces trois sources d’erreur.', 'Las probabilidades se calculan con la mezcla a priori ajustada, tomando sus pesos como conocidos; los errores estándar se tratan como conocidos; el ligamiento entre marcadores hace que la incertidumbre sea demasiado pequeña. Si el modelo es correcto estas probabilidades están calibradas, pero no incluyen estas tres fuentes de error.', 'Probabilitateak doitutako nahaste a priori-arekin kalkulatzen dira, pisuak ezagunak balira bezala; errore estandarrak ezagunak direla jotzen da; markatzaileen arteko loturak ziurgabetasuna txikiegia egiten du. Eredua zuzena denean probabilitate hauek kalibratuta daude, baina ez dituzte hiru errore-iturri horiek barne hartzen.', 'Les probabilitats es calculen amb la mescla a priori ajustada, prenent els pesos com a coneguts; els errors estàndard es consideren coneguts; el lligament entre marcadors fa que la incertesa sigui massa petita. Si el model és correcte aquestes probabilitats estan calibrades, però no inclouen aquestes tres fonts d’error.'],
  a_plug: ['先验权重代入：混合权重 π 由同一数据估计后当作已知使用，其估计误差不进入后验区间、lfsr 和重复验证同向概率；决定先验的标记少时，这些量偏于自信。', '先驗權重代入：混合權重 π 由同一資料估計後當作已知使用，其估計誤差不進入後驗區間、lfsr 與重複驗證同向機率；決定先驗的標記少時，這些量偏於自信。', 'Prior weights plugged in: the mixture weights π are estimated from these data and then used as if known; their estimation error is not carried into posterior intervals, lfsr or repeat-direction probabilities, which are somewhat too confident when few markers inform the prior.', 'Poids a priori insérés : les poids π sont estimés sur ces données puis utilisés comme connus ; leur erreur d’estimation n’entre pas dans les intervalles a posteriori, le lfsr ni les probabilités de même signe à la répétition, un peu trop confiants si peu de marqueurs informent l’a priori.', 'Pesos a priori insertados: los pesos π se estiman con estos datos y luego se usan como conocidos; su error de estimación no entra en los intervalos a posteriori, el lfsr ni las probabilidades de mismo signo en una replicación, algo demasiado seguros cuando pocos marcadores informan el a priori.', 'A priori pisuak txertatuta: π pisuak datu hauetatik estimatzen dira eta ezagunak balira bezala erabiltzen; haien estimazio-errorea ez da a posteriori tarteetara, lfsr-ra edo errepikapeneko zeinu bereko probabilitateetara eramaten; markatzaile gutxik informatzen dutenean, gehiegizko konfiantza dute.', 'Pesos a priori inserits: els pesos π s’estimen amb aquestes dades i després es fan servir com a coneguts; el seu error d’estimació no entra als intervals a posteriori, a l’lfsr ni a les probabilitats de mateix signe en una replicació, una mica massa segurs quan pocs marcadors informen l’a priori.'],
  a_se: ['标准误视为已知：每个标准误被当作该效应估计的精确抽样标准差（正态似然），忽略有限残差自由度和标准误本身的误差。', '標準誤視為已知：每個標準誤被當作該效應估計的精確抽樣標準差（常態概似），忽略有限殘差自由度與標準誤本身的誤差。', 'Standard errors fixed: each standard error is treated as the exact, known sampling SD of its estimate (normal likelihood); finite residual degrees of freedom and error in the SE itself are ignored.', 'Erreurs types fixées : chaque erreur type est traitée comme l’écart-type (SD) d’échantillonnage exact et connu de son estimation (vraisemblance normale) ; les degrés de liberté résiduels finis et l’erreur sur l’erreur type sont ignorés.', 'Errores estándar fijos: cada error estándar se trata como la DE de muestreo exacta y conocida de su estimación (verosimilitud normal); se ignoran los grados de libertad residuales finitos y el error del propio EE.', 'Errore estandar finkoak: errore estandar bakoitza bere estimazioaren laginketa-DE zehatz eta ezagun gisa hartzen da (egiantz normala); hondar-askatasun gradu finituak eta EEaren beraren errorea ez dira kontuan hartzen.', 'Errors estàndard fixos: cada error estàndard es tracta com la DE de mostratge exacta i coneguda de la seva estimació (versemblança normal); s’ignoren els graus de llibertat residuals finits i l’error del mateix EE.'],
  a_ld: ['连锁按独立处理：标记按估计值相互独立合并（边际复合似然）；相同基因型模式只计一次，但不同模式间的连锁不平衡未建模，先验的不确定性被低估。', '連鎖按獨立處理：標記按估計值相互獨立合併（邊際複合概似）；相同基因型模式只計一次，但不同模式間的連鎖不平衡未建模，先驗的不確定性被低估。', 'Linkage treated as independence: markers are combined as if their estimates were independent (marginal composite likelihood); identical genotype patterns count once, but linkage disequilibrium between patterns is not modelled, so uncertainty about the prior is understated.', 'Liaison traitée comme indépendance : les marqueurs sont combinés comme si leurs estimations étaient indépendantes (vraisemblance composite marginale) ; les profils génotypiques identiques comptent une fois, mais le déséquilibre de liaison entre profils n’est pas modélisé et l’incertitude sur l’a priori est sous-estimée.', 'Ligamiento tratado como independencia: los marcadores se combinan como si sus estimaciones fueran independientes (verosimilitud compuesta marginal); los patrones genotípicos idénticos cuentan una vez, pero el desequilibrio de ligamiento entre patrones no se modela y la incertidumbre del a priori se subestima.', 'Lotura independentzia gisa: markatzaileak haien estimazioak independenteak balira bezala konbinatzen dira (egiantz konposatu marjinala); genotipo-eredu berdinak behin zenbatzen dira, baina ereduen arteko lotura-desoreka ez da modelatzen, eta a priori-aren ziurgabetasuna gutxietsi egiten da.', 'Lligament tractat com a independència: els marcadors es combinen com si les estimacions fossin independents (versemblança composta marginal); els patrons genotípics idèntics compten una vegada, però el desequilibri de lligament entre patrons no es modela i la incertesa de l’a priori queda subestimada.'],
  a_family: ['先验族：真实效应服从零中心、对称、含精确零分量的正态尺度混合（Stephens 2017 的单峰假设），标准差取固定网格。', '先驗族：真實效應服從零中心、對稱、含精確零分量的常態尺度混合（Stephens 2017 的單峰假設），標準差取固定網格。', 'Prior family: true effects follow a zero-centred, symmetric scale mixture of normals with an exact zero component (the unimodal assumption of Stephens 2017) on a fixed SD grid.', 'Famille a priori : les effets réels suivent un mélange d’échelle de lois normales centré, symétrique, avec une composante exactement nulle (hypothèse unimodale de Stephens 2017) sur une grille fixe d’écarts types.', 'Familia a priori: los efectos reales siguen una mezcla de escala de normales centrada, simétrica y con un componente exactamente nulo (el supuesto unimodal de Stephens 2017) sobre una cuadrícula fija de DE.', 'A priori familia: benetako efektuek zeroan zentratutako normalen eskala-nahaste simetriko bati jarraitzen diote, zero zehatzeko osagaiarekin (Stephens 2017ren hipotesi unimodala), DE sare finko batean.', 'Família a priori: els efectes reals segueixen una mescla d’escala de normals centrada, simètrica i amb un component exactament nul (el supòsit unimodal de Stephens 2017) sobre una graella fixa de DE.'],
  m_main: ['在 ORYVIA 中，对每个性状的标记效应用经验贝叶斯零中心正态混合先验（含零点质量；自适应收缩，Stephens 2017）做收缩估计，未调用 ashr。共 {0} 个性状；混合权重在 {1} 个标准差的固定网格上{2}拟合。', '在 ORYVIA 中，對每個性狀的標記效應以經驗貝氏零中心常態混合先驗（含零點質量；自適應收縮，Stephens 2017）做收縮估計，未呼叫 ashr。共 {0} 個性狀；混合權重在 {1} 個標準差的固定網格上{2}擬合。', 'Marker effects on each trait were shrunk in ORYVIA with an empirical Bayes zero-centred normal-mixture prior with a point mass at zero (adaptive shrinkage; Stephens, 2017), without calling ashr. For each of {0} trait(s), the mixture weights were fitted on a fixed grid of {1} standard deviations{2}.', 'Dans ORYVIA, les effets des marqueurs de chaque caractère ont été rétrécis par un a priori de Bayes empirique (mélange de lois normales centrées avec masse ponctuelle en zéro ; rétrécissement adaptatif, Stephens, 2017), sans appel à ashr. Pour chacun des {0} caractère(s), les poids du mélange ont été ajustés sur une grille fixe de {1} écarts types{2}.', 'En ORYVIA, los efectos de los marcadores de cada carácter se contrajeron con un a priori de Bayes empírico (mezcla de normales centradas con masa puntual en cero; contracción adaptativa, Stephens, 2017), sin llamar a ashr. Para cada uno de los {0} carácter(es), los pesos de la mezcla se ajustaron sobre una cuadrícula fija de {1} desviaciones estándar{2}.', 'ORYVIAn, ezaugarri bakoitzeko markatzaile-efektuak Bayes enpiriko a priori batekin uzkurtu ziren (zeroan zentratutako normalen nahastea, zeroan masa puntualarekin; uzkurdura moldagarria, Stephens, 2017), ashr deitu gabe. {0} ezaugarrietako bakoitzerako, nahastearen pisuak {1} desbideratze estandarreko sare finko batean doitu ziren{2}.', 'A ORYVIA, els efectes dels marcadors de cada caràcter es van contraure amb un a priori de Bayes empíric (mescla de normals centrades amb massa puntual a zero; contracció adaptativa, Stephens, 2017), sense cridar ashr. Per a cadascun dels {0} caràcter(s), els pesos de la mescla es van ajustar sobre una graella fixa de {1} desviacions estàndard{2}.'],
  m_null: ['，采用偏零惩罚（零效应权重 λ0 = {0}）', '，採用偏零懲罰（零效應權重 λ0 = {0}）', ', maximizing the likelihood with the null-biased penalty (null weight λ0 = {0})', ', en maximisant la vraisemblance avec la pénalité orientée vers le nul (poids nul λ0 = {0})', ', maximizando la verosimilitud con la penalización sesgada hacia el nulo (peso nulo λ0 = {0})', ', egiantza maximizatuz nulurantz alboratutako zigorrarekin (pisu nulua λ0 = {0})', ', maximitzant la versemblança amb la penalització esbiaixada cap al nul (pes nul λ0 = {0})'],
  m_uniform: ['，按最大似然且不加惩罚', '，以最大概似且不加懲罰', ' by maximum likelihood without a penalty', ' par maximum de vraisemblance sans pénalité', ' por máxima verosimilitud sin penalización', ' egiantz handienaren bidez, zigorrik gabe', ' per màxima versemblança sense penalització'],
  m_tail: ['报告后验均值、{0}可信区间和局部错误符号率（lfsr）；计算后验量时把拟合的先验权重当作已知。', '報告後驗平均、{0}可信區間與局部錯誤符號率（lfsr）；計算後驗量時把擬合的先驗權重當作已知。', 'Posterior means, {0}credible intervals and the local false sign rate (lfsr) are reported; the fitted prior weights were treated as known when computing posterior quantities.', 'Les moyennes a posteriori, les intervalles de crédibilité {0}et le taux local de faux signe (lfsr) sont rapportés ; les poids a priori ajustés ont été traités comme connus pour les calculs a posteriori.', 'Se informan las medias a posteriori, los intervalos de credibilidad {0}y la tasa local de signo falso (lfsr); los pesos a priori ajustados se trataron como conocidos al calcular las cantidades a posteriori.', 'A posteriori batez bestekoak, {0}sinesgarritasun-tarteak eta tokiko zeinu faltsuaren tasa (lfsr) ematen dira; a posteriori kantitateak kalkulatzean doitutako a priori pisuak ezagunak bezala hartu ziren.', 'Es donen les mitjanes a posteriori, els intervals de credibilitat {0}i la taxa local de signe fals (lfsr); els pesos a priori ajustats es van tractar com a coneguts en calcular les quantitats a posteriori.'],
  fit_h: ['这次拟合', '這次擬合', 'This fit', 'Cet ajustement', 'Este ajuste', 'Doikuntza hau', 'Aquest ajust'],
  gap_label: ['最终最优性间隙', '最終最優性間隙', 'final optimality gap', 'écart d’optimalité final', 'brecha de optimalidad final', 'azken optimaltasun-tartea', 'bretxa d’optimalitat final'],
  tol_label: ['容差', '容差', 'tolerance', 'tolérance', 'tolerancia', 'tolerantzia', 'tolerància'],
  fit_met: ['达到容差', '達到容差', 'meets the tolerance', 'atteint la tolérance', 'cumple la tolerancia', 'tolerantzia betetzen du', 'compleix la tolerància'],
  fit_not: ['未达到容差，结果需要复核', '未達到容差，結果需要覆核', 'does not meet the tolerance; check this result', 'n’atteint pas la tolérance ; vérifiez ce résultat', 'no cumple la tolerancia; revise este resultado', 'ez du tolerantzia betetzen; begiratu emaitza hau', 'no compleix la tolerància; reviseu aquest resultat'],
  m_mass: ['{0}% ', '{0}% ', '{0}% ', 'à {0} % ', 'del {0} % ', '% {0}eko ', 'del {0} % '],
};
const RR = () => window.OryviaRunRecord;
const t = (key, ...args) => RR().fill(RR().pick(L[key]), args);
const STEPHENS = 'Stephens M (2017) False discovery rates: a new deal. Biostatistics 18:275–294. doi:10.1093/biostatistics/kxw041';
const fmt = v => typeof v !== 'number' || !Number.isFinite(v) ? '–' : v === 0 ? '0' : Math.abs(v) < 1e-3 ? window.OryviaNumbers.scientific(v,2) : String(+v.toPrecision(4));

function ebPriors(result) {
  const priors = result?.priors;
  if (!priors || typeof priors !== 'object') return [];
  return Object.entries(priors).filter(([name, p]) => name !== 'native_mash' && p && typeof p === 'object' && Array.isArray(p.pi));
}
function objective(p) {
  const m = p.mixture_prior;
  if (!m) return t('obj_old');
  return m.prior === 'uniform' ? t('obj_uniform') : t('obj_null', fmt(m.null_weight));
}
function convergence(name, p) {
  if (p.em_iterations == null) return null;
  const stop = p.em_stopped_by === 'max_iter' ? t('stop_max') : t('stop_tol');
  return t('conv_line', name, p.em_iterations, stop, fmt(p.final_optimality_gap), p.converged ? t('conv_yes') : t('conv_no'));
}
function methods(result, priors) {
  const first = priors[0]?.[1] || {};
  const kinds = new Set(priors.map(([, p]) => p.mixture_prior?.prior || 'uniform'));
  if (kinds.size !== 1) return null;   // mixed objectives cannot be described in one sentence
  const grid = first.numerical_settings?.grid_size ?? first.tau?.length;
  if (!grid) return null;   // without the grid size the sentence would have a gap
  const how = first.mixture_prior?.prior === 'nullbiased' ? t('m_null', fmt(first.mixture_prior.null_weight)) : t('m_uniform');
  const mass = result.rows?.find(r => typeof r.credible_mass === 'number')?.credible_mass;
  const zh = RR().locale().startsWith('zh');
  const text = [t('m_main', priors.length, grid ?? '–', how), t('m_tail', mass ? t('m_mass', Math.round(mass * 1000) / 10) : '')].join(zh ? '' : ' ');
  return {text, references: [STEPHENS]};
}
function panel(result) {
  const priors = ebPriors(result);
  if (!priors.length) return '';
  const rows = [[t('method'), t('method_v')], [t('traits'), String(priors.length)]];
  const objectives = [...new Set(priors.map(([, p]) => objective(p)))];
  rows.push([t('objective'), objectives.join(' · ')]);
  const grid = priors[0][1].numerical_settings?.grid_size ?? priors[0][1].tau?.length;
  if (grid) rows.push([t('grid'), t('grid_v', grid)]);
  const lines = priors.map(([name, p]) => convergence(name, p)).filter(Boolean);
  if (lines.length) rows.push([t('convergence'), lines.map(l => RR().esc(l)).join('<br>') + `<br><small>${RR().esc(t('conv_note'))}</small>`, true]);
  const list = [t('a_plug'), t('a_se'), t('a_ld'), t('a_family')].map(x => `<li>${RR().esc(x)}</li>`).join('');
  rows.push([t('assumptions'), `${RR().esc(t('assume_short'))}<details class="rr-more"><summary>${RR().esc(t('assumptions'))}</summary><ul>${list}</ul></details>`, true]);
  const m = methods(result, priors);
  return RR().panel({rows, methods: m?.text || '', references: m?.references || []});
}
// Visible fit line above the candidate tabs: the final optimality gap and whether it met the tolerance.
function fitLine(result) {
  const priors = ebPriors(result);
  if (!priors.length) return null;
  const parts = priors.map(([name, p]) => ({
    name, gap: fmt(p.final_optimality_gap), tol: fmt(p.numerical_settings?.em_relative_tolerance), met: !!p.converged,
  }));
  const node = document.createElement('section');
  node.className = 'eb-fit' + (parts.some(x => !x.met) ? ' eb-fit-warn' : '');
  node.setAttribute('data-no-i18n', '');
  node.innerHTML = `<strong>${RR().esc(t('fit_h'))}</strong> ` + parts.map(x => `${RR().esc(x.name)}: ${RR().esc(t('gap_label'))} ${RR().esc(x.gap)}, ${RR().esc(t('tol_label'))} ${RR().esc(x.tol)} — ${RR().esc(x.met ? t('fit_met') : t('fit_not'))}`).join(' · ');
  return node;
}
function mountFit() {
  const ws = document.querySelector('#candidateWorkspace');
  if (!ws || !RR()) return;
  const key = RR().locale();
  const existing = ws.querySelector(':scope > .eb-fit');
  if (existing && existing.dataset.ebFit === key) return;
  existing?.remove();
  const node = fitLine(S.result);
  if (node) { node.dataset.ebFit = key; ws.prepend(node); }
}
function mount() {
  if (typeof S === 'undefined' || S.view !== 'results' || !S.result || !RR()) return;
  mountFit();
  const host = document.querySelector('#cw-pane-methods') || document.querySelector('#resultTable')?.closest('section');
  if (!host) return;
  const key = RR().locale();
  const existing = host.querySelector(':scope > .rr-panel[data-eb-record]');
  if (existing && existing.dataset.ebRecord === key) return;
  const html = panel(S.result);
  if (!html) return;
  const wrap = document.createElement('div');
  wrap.innerHTML = html;
  const node = wrap.firstElementChild;
  node.dataset.ebRecord = key; node.setAttribute('data-no-i18n', '');
  if (existing) existing.replaceWith(node); else host.prepend(node);
  RR().bind(node);
}
const app = document.querySelector('#app');
if (app) new MutationObserver(() => mount()).observe(app, {childList: true, subtree: true});
addEventListener('oryvia-language-changed', () => setTimeout(mount, 0));
window.OryviaEbRunRecord = Object.freeze({panel, fitLine, mount, translations: L});
})();
