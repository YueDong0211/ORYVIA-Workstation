"use strict";
const words = {
 "library": [
  "研究方法库",
  "研究方法庫",
  "Method library",
  "Bibliothèque de méthodes",
  "Biblioteca de métodos",
  "Metodoen liburutegia",
  "Biblioteca de mètodes"
 ],
 "title": [
  "叶片总叶绿素",
  "葉片總葉綠素",
  "Total leaf chlorophyll",
  "Chlorophylle foliaire totale",
  "Clorofila foliar total",
  "Hostoaren klorofila osoa",
  "Clorofil·la foliar total"
 ],
 "intro": [
  "用历史反射率和独立化验校准模型，再估计新叶片的总叶绿素。",
  "用歷史反射率和獨立化驗校準模型，再估計新葉片的總葉綠素。",
  "Calibrate on leaf reflectance and lab assays, then estimate chlorophyll in new leaves.",
  "Étalonnez le modèle avec les spectres et les dosages de laboratoire, puis estimez la chlorophylle de nouvelles feuilles.",
  "Calibre el modelo con reflectancias y análisis de laboratorio para estimar la clorofila en hojas nuevas.",
  "Kalibratu eredua hostoen islapenarekin eta laborategiko neurketekin, eta estimatu hosto berrien klorofila.",
  "Calibreu el model amb reflectàncies i anàlisis de laboratori per estimar la clorofil·la en fulles noves."
 ],
 "mode": [
  "操作",
  "操作",
  "Task",
  "Opération",
  "Tarea",
  "Zeregina",
  "Tasca"
 ],
 "train": [
  "校准模型",
  "校準模型",
  "Calibrate model",
  "Étalonner le modèle",
  "Calibrar modelo",
  "Kalibratu eredua",
  "Calibra el model"
 ],
 "predict": [
  "预测新叶片",
  "預測新葉片",
  "Predict new leaves",
  "Prédire de nouvelles feuilles",
  "Predecir hojas nuevas",
  "Igarri hosto berrien klorofila",
  "Prediu fulles noves"
 ],
 "trainingTable": [
  "历史测量与化验表",
  "歷史測量與化驗表",
  "Calibration measurements",
  "Mesures d’étalonnage",
  "Mediciones de calibración",
  "Kalibrazio-neurketak",
  "Mesures de calibratge"
 ],
 "targetTable": [
  "新叶片的反射率表",
  "新葉片的反射率表",
  "New leaf reflectance",
  "Réflectance des nouvelles feuilles",
  "Reflectancia de hojas nuevas",
  "Hosto berrien islapena",
  "Reflectància de les fulles noves"
 ],
 "model": [
  "读取已保存的模型（JSON）",
  "讀取已儲存的模型（JSON）",
  "Load a saved model (JSON)",
  "Charger un modèle enregistré (JSON)",
  "Cargar un modelo guardado (JSON)",
  "Kargatu gordetako eredua (JSON)",
  "Carrega un model desat (JSON)"
 ],
 "hasModel": [
  "可直接使用刚校准的模型。",
  "可直接使用剛校準的模型。",
  "The model just fitted is ready to use.",
  "Le modèle qui vient d’être étalonné est disponible.",
  "Puede usar el modelo que acaba de calibrar.",
  "Kalibratu berri den eredua prest dago.",
  "Podeu utilitzar el model que acabeu de calibrar."
 ],
 "geometry": [
  "叶片测量方式",
  "葉片測量方式",
  "Leaf measurement setup",
  "Dispositif de mesure foliaire",
  "Configuración de medida de la hoja",
  "Hostoa neurtzeko modua",
  "Configuració de la mesura foliar"
 ],
 "free": [
  "游离叶片，无白色衬板",
  "游離葉片，無白色襯板",
  "Free leaf, no white backing",
  "Feuille libre, sans fond blanc",
  "Hoja libre, sin fondo blanco",
  "Hosto librea, hondo zuri barik",
  "Fulla lliure, sense fons blanc"
 ],
 "white": [
  "叶片有白色衬板",
  "葉片有白色襯板",
  "Leaf with white backing",
  "Feuille sur fond blanc",
  "Hoja con fondo blanco",
  "Hostoa hondo zurian",
  "Fulla amb fons blanc"
 ],
 "other": [
  "其他或未确定",
  "其他或未確定",
  "Other or unknown",
  "Autre ou inconnu",
  "Otra o desconocida",
  "Bestelakoa edo ezezaguna",
  "Altra o desconeguda"
 ],
 "explore": [
  "允许跨测量方式的探索性预测",
  "允許跨測量方式的探索性預測",
  "Allow exploratory predictions across measurement setups",
  "Autoriser les estimations exploratoires entre dispositifs",
  "Permitir predicciones exploratorias entre configuraciones",
  "Baimendu neurketa-modu desberdinen arteko esplorazio-iragarpenak",
  "Permet prediccions exploratòries entre configuracions"
 ],
 "inputs": [
  "测量要求",
  "測量要求",
  "Measurements",
  "Mesures requises",
  "Mediciones necesarias",
  "Behar diren neurketak",
  "Mesures necessàries"
 ],
 "bands": [
  "四列分别取 550、670、720、800 nm 附近 ±5 nm 的平均反射率，填写 0–1 的比例。",
  "四欄分別取 550、670、720、800 nm 附近 ±5 nm 的平均反射率，填寫 0–1 的比例。",
  "Mean reflectance within ±5 nm of 550, 670, 720 and 800 nm, as fractions from 0 to 1.",
  "Réflectance moyenne à ±5 nm de 550, 670, 720 et 800 nm, en fractions de 0 à 1.",
  "Reflectancia media a ±5 nm de 550, 670, 720 y 800 nm, en fracciones de 0 a 1.",
  "Batez besteko islapena 550, 670, 720 eta 800 nm inguruan (±5 nm), 0 eta 1 arteko balioetan.",
  "Reflectància mitjana a ±5 nm de 550, 670, 720 i 800 nm, en fraccions de 0 a 1."
 ],
 "unit": [
  "每平方厘米叶面积的化验叶绿素总量。每个编号对应一次测量。",
  "每平方公分葉面積的化驗葉綠素總量。每個編號對應一次測量。",
  "Assayed total chlorophyll per square centimetre of leaf. Assign one ID to each measurement.",
  "Chlorophylle totale dosée par centimètre carré de feuille. Un identifiant par mesure.",
  "Clorofila total medida por centímetro cuadrado de hoja. Un identificador por medición.",
  "Laborategian neurtutako klorofila osoa hostoaren zentimetro koadroko. Neurketa bakoitzari ID bana eman.",
  "Clorofil·la total mesurada per centímetre quadrat de fulla. Un identificador per mesura."
 ],
 "limits": [
  "网页支持 TSV 或 TSV.GZ，最多 10,000 行。较大任务可使用命令行。",
  "網頁支援 TSV 或 TSV.GZ，最多 10,000 列。較大任務可使用命令列。",
  "Use TSV or TSV.GZ, up to 10,000 rows. Use the command line for larger tables.",
  "Fichier TSV ou TSV.GZ, jusqu’à 10 000 lignes. Pour les grands tableaux, utilisez la ligne de commande.",
  "TSV o TSV.GZ, hasta 10.000 filas. Utilice la línea de comandos para tablas mayores.",
  "TSV edo TSV.GZ, gehienez 10.000 errenkada. Taula handiagoetarako erabili komando-lerroa.",
  "TSV o TSV.GZ, fins a 10.000 files. Per a taules més grans, utilitzeu la línia d’ordres."
 ],
 "result": [
  "计算结果",
  "計算結果",
  "Results",
  "Résultats",
  "Resultados",
  "Emaitzak",
  "Resultats"
 ],
 "estimate": [
  "总叶绿素（µg/cm²）",
  "總葉綠素（µg/cm²）",
  "Total chlorophyll (µg/cm²)",
  "Chlorophylle totale (µg/cm²)",
  "Clorofila total (µg/cm²)",
  "Klorofila osoa (µg/cm²)",
  "Clorofil·la total (µg/cm²)"
 ],
 "outside": [
  "越界指数数",
  "越界指數數",
  "Indices outside training range",
  "Indices hors étalonnage",
  "Índices fuera de rango",
  "Tartetik kanpoko indizeak",
  "Índexs fora de rang"
 ],
 "saveModel": [
  "下载模型 JSON",
  "下載模型 JSON",
  "Download model JSON",
  "Télécharger le modèle JSON",
  "Descargar modelo JSON",
  "Deskargatu eredua (JSON)",
  "Descarrega el model JSON"
 ],
 "savePred": [
  "下载全部预测 JSON",
  "下載全部預測 JSON",
  "Download all predictions as JSON",
  "Télécharger toutes les prédictions JSON",
  "Descargar predicciones en JSON",
  "Deskargatu iragarpen guztiak (JSON)",
  "Descarrega totes les prediccions en JSON"
 ],
 "working": [
  "正在计算…",
  "正在計算…",
  "Calculating…",
  "Calcul en cours…",
  "Calculando…",
  "Kalkulatzen…",
  "Calculant…"
 ],
 "records": [
  "记录数",
  "記錄數",
  "Measurements",
  "Mesures",
  "Mediciones",
  "Neurketak",
  "Mesures"
 ],
 "method": [
  "模型",
  "模型",
  "Model",
  "Modèle",
  "Modelo",
  "Eredua",
  "Model"
 ],
 "selection": [
  "校准方式",
  "校準方式",
  "Calibration method",
  "Méthode d’étalonnage",
  "Método de calibración",
  "Kalibrazio-metodoa",
  "Mètode de calibratge"
 ],
 "auto": [
  "跨物种选择模型（至少 3 种）",
  "跨物種選擇模型（至少 3 種）",
  "Select across species (at least 3 species)",
  "Choix entre espèces (au moins 3 espèces)",
  "Selección entre especies (al menos 3)",
  "Espezieen arteko hautaketa (gutxienez 3)",
  "Selecció entre espècies (com a mínim 3)"
 ],
 "fixed": [
  "固定红边单指数（同设备校准）",
  "固定紅邊單指數（同設備校準）",
  "Fixed red-edge index (same-setup calibration)",
  "Indice de bord rouge fixe (même dispositif)",
  "Índice de borde rojo fijo (mismo dispositivo)",
  "Ertz gorriko indize finkoa (neurgailu bera)",
  "Índex de vora vermella fix (mateix dispositiu)"
 ],
 "error": [
  "请检查数据、单位和所选的测量方式。",
  "請檢查資料、單位和所選的測量方式。",
  "Check the measurements, units and setup.",
  "Vérifiez les mesures, les unités et le dispositif.",
  "Compruebe las mediciones, las unidades y la configuración.",
  "Egiaztatu neurketak, unitateak eta neurtzeko modua.",
  "Reviseu les mesures, les unitats i la configuració."
 ],
 "limit": [
  "表格超过网页处理上限。请使用命令行。",
  "表格超過網頁處理上限。請使用命令列。",
  "This table exceeds the web limit. Use the command line.",
  "Ce tableau dépasse la limite du navigateur. Utilisez la ligne de commande.",
  "La tabla supera el límite de la interfaz. Use la línea de comandos.",
  "Taulak webeko muga gainditu dau. Erabili komando-lerroa.",
  "La taula supera el límit del web. Utilitzeu la línia d’ordres."
 ],
 "columns": [
  "请核对 TSV 的表头、列数和空行。",
  "請核對 TSV 的表頭、欄數和空列。",
  "Check the TSV header, column count and empty rows.",
  "Vérifiez l’en-tête TSV, le nombre de colonnes et les lignes vides.",
  "Compruebe la cabecera TSV, el número de columnas y las filas vacías.",
  "Egiaztatu TSV goiburua, zutabe kopurua eta errenkada hutsak.",
  "Reviseu la capçalera TSV, les columnes i les files buides."
 ],
 "missingModel": [
  "请先校准模型或选择模型 JSON。",
  "請先校準模型或選擇模型 JSON。",
  "Fit a model or select its JSON file first.",
  "Étalonnez un modèle ou sélectionnez son fichier JSON.",
  "Calibre un modelo o seleccione su archivo JSON.",
  "Kalibratu eredua edo hautatu haren JSON fitxategia.",
  "Calibreu un model o seleccioneu-ne el fitxer JSON."
 ],
 "mismatch": [
  "测量方式与模型不匹配。可换用相同方式的模型，或明确选择探索性预测。",
  "測量方式與模型不相符。可換用相同方式的模型，或明確選擇探索性預測。",
  "The measurement setups differ or are unknown. Choose a matched model or enable exploratory predictions.",
  "Dispositifs différents ou inconnus. Choisissez un modèle compatible ou autorisez les estimations exploratoires.",
  "Las configuraciones difieren o se desconocen. Elija un modelo compatible o active el modo exploratorio.",
  "Neurketa-moduak desberdinak edo ezezagunak dira. Erabili eredu bateragarria edo aktibatu esplorazioa.",
  "Les configuracions difereixen o són desconegudes. Trieu un model compatible o activeu el mode exploratori."
 ],
 "exploratory": [
  "探索性结果，测量方式尚未验证",
  "探索性結果，測量方式尚未驗證",
  "Exploratory, measurement setup unvalidated",
  "Résultat exploratoire, dispositif non validé",
  "Exploratorio, configuración sin validar",
  "Esplorazioa, neurketa-modua balioztatu barik",
  "Exploratori, configuració sense validar"
 ],
 "busy": [
  "另一项叶绿素计算正在运行，请稍后重试。",
  "另一項葉綠素計算正在執行，請稍後重試。",
  "Another chlorophyll calculation is running. Try again shortly.",
  "Un autre calcul est en cours. Réessayez dans un instant.",
  "Hay otro cálculo en marcha. Inténtelo en unos instantes.",
  "Beste kalkulu bat dabil. Saiatu barri laster.",
  "Hi ha un altre càlcul en curs. Torneu-ho a provar d’aquí a poc."
 ],
 "session": [
  "请刷新页面，重新连接本地工作站。",
  "請重新整理頁面並連接本機工作站。",
  "Refresh this page to reconnect to the local workstation.",
  "Actualisez la page pour reconnecter le poste local.",
  "Actualice la página para volver a conectar con la estación local.",
  "Freskatu orria lan-estaziora barri konektatzeko.",
  "Actualitzeu la pàgina per reconnectar amb l’estació local."
 ]
};
const locales = ["zh-Hans", "zh-Hant", "en", "fr", "es", "eu-BI", "ca"];
const node = id => document.getElementById(id);
const limit = 2 * 1024 * 1024;
const fields = {train: "id · study · species · observed · G · R · RE · N", predict: "id · G · R · RE · N"};
let locale = new URLSearchParams(location.search).get("lang");
let storedLocale = null; try { storedLocale = localStorage.getItem("oryvia-locale"); } catch (error) {}
if (!locales.includes(locale)) locale = locales.includes(storedLocale) ? storedLocale : "en";
let mode = "train", fitted = null, output = null, running = false, notice = "", bad = false;
const text = key => words[key][locales.indexOf(locale)];
function display() {
    document.documentElement.lang = locale === "eu-BI" ? "eu" : locale;
    document.title = text("title") + " · ORYVIA";
    document.querySelectorAll("[data-i]").forEach(n => n.textContent = text(n.dataset.i));
    node("language").value = locale;
    node("tableLabel").textContent = text(mode === "train" ? "trainingTable" : "targetTable");
    node("columns").textContent = "TSV · " + fields[mode];
    node("modelBox").hidden = mode === "train";
    node("exploreBox").hidden = mode === "train";
    node("selectionBox").hidden = mode !== "train";
    node("currentModel").textContent = fitted && !node("modelFile").files.length ? text("hasModel") : "";
    node("run").textContent = text(running ? "working" : mode);
    node("notice").textContent = notice ? text(notice) : "";
    node("notice").dataset.bad = String(bad);
    node("result").hidden = !output;
    if (!output) return;
    const method = output.model?.selected || output.selected;
    node("summary").textContent = text("records") + " " + output.records + " · " + text("method") + " " + method;
    node("download").textContent = text(output.model ? "saveModel" : "savePred");
    node("preview").hidden = !output.predictions;
    const body = node("preview").tBodies[0];
    body.replaceChildren();
    if (output.predictions) {
        const number = new Intl.NumberFormat(locale === "eu-BI" ? "eu" : locale, {maximumSignificantDigits: 6});
        for (const p of output.predictions.slice(0, 6)) {
            const tr = body.insertRow();
            for (const v of [p.id, number.format(p.selected), p.outside_selected]) tr.insertCell().textContent = v;
        }
    }
}
async function readFile(file, zipped) {
    if (!file || file.size > limit) throw new Error(file ? "limit" : "columns");
    let stream = file.stream();
    if (zipped && file.name.toLowerCase().endsWith(".gz")) stream = stream.pipeThrough(new DecompressionStream("gzip"));
    const reader = stream.getReader();
    const decoder = new TextDecoder("utf-8", {fatal: true});
    const parts = [];
    let length = 0;
    try {
        for (;;) {
            const part = await reader.read();
            if (part.done) break;
            length += part.value.byteLength;
            if (length > limit) { await reader.cancel(); throw new Error("limit"); }
            parts.push(decoder.decode(part.value, {stream: true}));
        }
        parts.push(decoder.decode());
        return parts.join("");
    } finally {
        reader.releaseLock();
    }
}
function invalidate() { output = null; notice = ""; bad = false; display(); }
node("language").addEventListener("change", e => {
    locale = e.target.value;
    const url = new URL(location.href);
    url.searchParams.set("lang",locale);
    history.replaceState(null, "", url);
    display();
});
document.querySelectorAll("[name=mode]").forEach(r => r.addEventListener("change", () => {
    mode = r.value;
    node("observations").value = "";
    node("explore").checked = false;
    invalidate();
}));
for (const id of ["observations","modelFile","selection","geometry","explore"]) node(id).addEventListener("change", invalidate);
node("leaf").addEventListener("submit", async e => {
    e.preventDefault();
    if (running) return;
    running = true;
    output = null; notice = ""; bad = false;
    const controls = [...node("leaf").elements];
    controls.forEach(n => n.disabled = true);
    display();
    try {
        const payload = {geometry: node("geometry").value, table: await readFile(node("observations").files[0], true)};
        if (mode === "train") payload.selection = node("selection").value;
        else {
            const file = node("modelFile").files[0];
            if (!file && !fitted) throw new Error("missingModel");
            if (file) {
                try { payload.model = JSON.parse(await readFile(file, false)); }
                catch (error) { throw new Error(error.message === "limit" ? "limit" : "missingModel"); }
            } else payload.model = fitted;
            payload.exploratory = node("explore").checked;
        }
        const request = JSON.stringify(payload);
        if (new TextEncoder().encode(request).byteLength > limit) throw new Error("limit");
        const session = await fetch("/api/bootstrap", {cache:"no-store"});
        if (!session.ok) throw new Error("session");
        const token = (await session.json()).token;
        if (!token) throw new Error("session");
        const response = await fetch("/api/leaf-chlorophyll/" + mode, {method: "POST",
            headers: {"Content-Type":"application/json", "X-Workstation-Token":token}, body:request});
        const data = await response.json();
        if (!response.ok) {
            const byStatus = {403:"session",413:"limit",429:"busy"};
            const names = {columns:"columns",table:"columns",model:"missingModel",mismatch:"mismatch"};
            throw new Error(byStatus[response.status] || names[data.error] || "error");
        }
        output = data;
        if (data.model) {
            fitted = data.model;
            node("modelFile").value = "";
        } else if (data.predictions?.[0]?.geometry_status === "exploratory") notice = "exploratory";
    } catch (error) {
        notice = Object.hasOwn(words,error.message) ? error.message : "error";
        bad = true;
    } finally {
        running = false;
        controls.forEach(n => n.disabled = false);
        display();
    }
});
node("download").addEventListener("click", () => {
    if (!output) return;
    const blob = new Blob([JSON.stringify(output.model || output.predictions, null, 2), "\n"], {type:"application/json"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = output.model ? "leaf-chlorophyll-model.json" : "leaf-chlorophyll-predictions.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
});
display();
