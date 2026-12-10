"""Local troubleshooting for file intake and scientific runs. No source data leave the app."""
import re
import unicodedata


LANGUAGES = ("zh-Hans", "zh-Hant", "en", "fr", "es", "eu-BI", "ca")
SHARED_CODES = {"ambiguous_columns", "missing_column", "no_shared_samples", "duplicate_ids",
                "file_format", "invalid_value", "fit_failed", "not_estimable"}
STAGES = {"import": SHARED_CODES | {"import_failed"}, "analysis": SHARED_CODES | {"analysis_failed"}}
ANSWERS = {
    "invalid_value": (
        "先查看这一格的原始文本和该列声明的单位。小数逗号、百分号或缺失标记可能改变数值解释。真实的极端值应与原始记录核对；缺失保留为缺失。确认原因后在副本中改格式，再比较预览。",
        "先查看這一格的原始文字和該欄宣告的單位。小數逗號、百分號或缺失標記可能改變數值解讀。極端值請核對原始紀錄；缺失保留為缺失。確認原因後才在副本中改格式。",
        "Compare the original cell text with the declared unit. Check decimal separators, percent signs and missing-value codes. Verify an extreme observation against its source and preserve missing values. If the format is wrong, correct a copy and compare the preview.",
        "Comparez le texte de la cellule avec l’unité déclarée. Vérifiez le séparateur décimal, le symbole de pourcentage et les codes manquants. Vérifiez les valeurs extrêmes à la source avant de modifier une copie.",
        "Compare el texto original de la celda con la unidad declarada. Revise el separador decimal, el signo de porcentaje y los códigos de datos ausentes. Compruebe los valores extremos en su fuente antes de corregir una copia.",
        "Alderatu gelaxkako jatorrizko testua eta adierazitako unitatea. Egiaztatu bereizle hamartarra, ehunekoaren ikurra eta falta diren balioen kodeak. Alderatu muturreko balioa iturriarekin kopia bat aldatu aurretik.",
        "Compareu el text original de la cel·la amb la unitat declarada. Reviseu el separador decimal, el signe de percentatge i els codis de dades absents. Comproveu els valors extrems a la font abans de corregir una còpia."),
    "ambiguous_columns": (
        "哪一列标识每一份材料？请对照另一张表里的样本编号再确认。如果一列是地块号、另一列是材料号，两者用途不同。确认后再指定样本列，保留原表。",
        "哪一欄識別每一份材料？請對照另一張表裡的樣本編號再確認。如果一欄是地塊號、另一欄是材料號，兩者用途不同。確認後再指定樣本欄，保留原表。",
        "Which column identifies each sample? Compare its values with the other table. A plot identifier and an accession identifier can both look unique but refer to different things. Confirm the sample column before continuing.",
        "Quelle colonne identifie chaque échantillon ? Comparez ses valeurs à celles de l’autre table. Un numéro de parcelle et un identifiant de lignée peuvent tous deux être uniques. Confirmez la colonne avant de continuer.",
        "¿Qué columna identifica cada muestra? Compare sus valores con los de la otra tabla. Una parcela y una accesión pueden tener identificadores únicos distintos. Confirme la columna antes de continuar.",
        "Zein zutabek identifikatzen du lagin bakoitza? Alderatu balioak beste taulakoekin. Lursailaren eta laginaren kodeak biak izan daitezke bakarrak. Baieztatu laginaren zutabea jarraitu aurretik.",
        "Quina columna identifica cada mostra? Compareu-ne els valors amb els de l’altra taula. Una parcel·la i una accessió poden tenir identificadors únics diferents. Confirmeu la columna abans de continuar."),
    "no_shared_samples": (
        "先从基因型表和表型表各找同一份材料，核对样本编号、前导零和空格。两张表若分别使用材料号和地块号，请用有依据的对应表连接。按行号硬配会把性状分给错误的材料。",
        "先從基因型表和表型表各找同一份材料，核對樣本編號、前導零和空格。若兩表分別使用材料號和地塊號，請用有依據的對應表連接。按列序硬配會把性狀分給錯誤的材料。",
        "Find the same sample in both tables and compare the IDs, including spaces and leading zeros. If one table uses accessions and the other uses plots, use a verified mapping. Pairing by row order can assign traits to the wrong sample.",
        "Repérez le même échantillon dans les deux tables. Comparez les identifiants, les espaces et les zéros initiaux. Pour relier parcelles et lignées, utilisez une table de correspondance vérifiée.",
        "Localice la misma muestra en ambas tablas. Compare identificadores, espacios y ceros iniciales. Para relacionar parcelas con accesiones, use una tabla de correspondencias comprobada.",
        "Bilatu lagin bera bi tauletan. Egiaztatu identifikatzaileak, zuriuneak eta hasierako zeroak. Lursailak eta laginak lotzeko, erabili egiaztatutako baliokidetasun-taula.",
        "Localitzeu la mateixa mostra a les dues taules. Compareu els identificadors, els espais i els zeros inicials. Per relacionar parcel·les i accessions, feu servir una correspondència verificada."),
    "duplicate_ids": (
        "先核对重复编号对应的是录入重复、不同材料，还是同一材料的多次测量。重复测量应保留材料号和重复编号；只有确认是重复录入后，才在副本中合并。",
        "先核對重複編號對應的是重複登錄、不同材料，還是同一材料的多次測量。重複測量應保留材料號與重複編號；確認重複登錄後才在副本中合併。",
        "Check whether the repeated ID marks a duplicate entry, a different sample or a repeated measurement. Keep sample and replicate IDs for genuine repeats. Merge records in a copy only after checking their origin.",
        "Vérifiez si l’identifiant répété correspond à un doublon, à deux échantillons ou à des mesures répétées. Conservez les identifiants d’échantillon et de répétition pour les vraies répétitions.",
        "Compruebe si el identificador repetido corresponde a una entrada duplicada, a muestras distintas o a mediciones repetidas. Conserve los identificadores de muestra y réplica para las repeticiones reales.",
        "Egiaztatu kode errepikatuak sarrera bikoiztua, lagin desberdinak edo neurketa errepikatuak adierazten dituen. Benetako errepikapenetan, gorde laginaren eta errepikapenaren kodeak.",
        "Comproveu si l’identificador repetit correspon a un duplicat, a mostres diferents o a mesures repetides. Conserveu els identificadors de mostra i rèplica per a les repeticions reals."),
    "missing_column": (
        "请在输入预览里核对文件用途和表头。关联分析需要能对应的样本编号，以及要分析的性状或基因型列。先确认缺的是哪一项，再补列或改用正确的文件。",
        "請在輸入預覽核對檔案用途和表頭。關聯分析需要能對應的樣本編號，以及要分析的性狀或基因型欄。先確認缺少哪一項，再補欄或改用正確的檔案。",
        "Check the file role and headers in the preview. Association analysis needs matching sample IDs and a trait or genotype column. Identify the missing field before adding a column or choosing another file.",
        "Vérifiez le rôle du fichier et ses en-têtes dans l’aperçu. Vérifiez la présence d’identifiants communs et de la colonne de caractère ou de génotype attendue.",
        "Revise la función del archivo y las cabeceras en la vista previa. Compruebe los identificadores de muestra y la columna de rasgo o genotipo requerida.",
        "Egiaztatu fitxategiaren funtzioa eta goiburuak aurrebistan. Bilatu laginen identifikatzaile bateragarriak eta behar den ezaugarriaren edo genotipoaren zutabea.",
        "Reviseu la funció del fitxer i les capçaleres a la previsualització. Comproveu els identificadors de mostra i la columna de tret o genotip requerida."),
    "file_format": (
        "在输入预览里看第一行是否正确分列。若整行挤在一格，检查逗号、制表符和带引号的字段；若出现乱码，核对文件编码。另存副本后重新预览。",
        "在輸入預覽查看第一行是否正確分欄。若整行擠在一格，檢查逗號、定位字元及引號；若出現亂碼，核對檔案編碼。另存副本後重新預覽。",
        "Look at the first row in the preview. If it appears as one column, check commas, tabs and quoted fields. If characters are garbled, check the text encoding. Save a copy and preview it again.",
        "Examinez la première ligne dans l’aperçu. Si elle forme une seule colonne, vérifiez les séparateurs et les guillemets. Si les caractères sont illisibles, vérifiez l’encodage.",
        "Revise la primera fila de la vista previa. Si aparece en una sola columna, compruebe separadores y comillas. Si los caracteres son ilegibles, revise la codificación.",
        "Begiratu lehen errenkada aurrebistan. Zutabe bakarrean agertzen bada, egiaztatu bereizleak eta komatxoak. Karaktereak irakurtezinak badira, begiratu kodeketa.",
        "Reviseu la primera fila a la previsualització. Si apareix en una sola columna, comproveu els separadors i les cometes. Si els caràcters són il·legibles, reviseu la codificació."),
    "import_failed": (
        "导入停在哪一步？先看输入预览能否分出各列，再看文件用途和样本编号能否对应。请告诉我是读不进文件、选不准列，还是两张表对不上。",
        "匯入停在哪一步？先看輸入預覽能否分出各欄，再看檔案用途和樣本編號能否對應。請說明是讀不進檔案、選不準欄，還是兩張表對不上。",
        "Where does import stop? Check whether the preview separates the columns, then check the file role and sample IDs. Does the file fail to open, is a column ambiguous, or do the tables fail to match?",
        "À quelle étape l’importation s’arrête-t-elle ? Vérifiez l’aperçu des colonnes, le rôle du fichier et les identifiants communs. Est-ce la lecture, le choix d’une colonne ou la correspondance qui échoue ?",
        "¿En qué paso falla la importación? Revise las columnas de la vista previa, la función del archivo y los identificadores. ¿Falla la lectura, la selección de una columna o el cruce de tablas?",
        "Zein urratsetan gelditu da inportazioa? Egiaztatu zutabeak aurrebistan, fitxategiaren funtzioa eta lagin-kodeak. Arazoa irakurtzean, zutabea aukeratzean edo taulak lotzean ageri da?",
        "En quin pas falla la importació? Reviseu les columnes de la previsualització, la funció del fitxer i els identificadors. Falla la lectura, la selecció d’una columna o l’encreuament de taules?"),
    "fit_failed": (
        "先查看拟合诊断中的收敛状态、有效样本数和设计矩阵秩。常数列或重复协变量会妨碍估计。若样本和设计均合适，再核对迭代设置；比较重跑前后的系数与不确定性。",
        "先查看擬合診斷中的收斂狀態、有效樣本數和設計矩陣秩。常數欄或重複共變量會妨礙估計。若樣本和設計均合適，再核對迭代設定，並比較係數與不確定性。",
        "Check convergence, the number of usable samples and the rank of the design matrix. Constant columns or duplicate covariates can prevent estimation. If the design is identifiable, review the iteration settings and compare estimates and uncertainty after refitting.",
        "Vérifiez la convergence, l’effectif utilisable et le rang de la matrice du modèle. Repérez les colonnes constantes et les covariables redondantes avant d’ajuster les paramètres d’itération.",
        "Revise la convergencia, el número de muestras utilizables y el rango de la matriz de diseño. Busque columnas constantes y covariables redundantes antes de ajustar las iteraciones.",
        "Egiaztatu konbergentzia, lagin erabilgarrien kopurua eta diseinu-matrizearen heina. Begiratu zutabe konstanteak eta kobariable errepikatuak iterazioen ezarpenak aldatu aurretik.",
        "Reviseu la convergència, el nombre de mostres utilitzables i el rang de la matriu de disseny. Cerqueu columnes constants i covariables redundants abans d’ajustar les iteracions."),
    "not_estimable": (
        "查看该性状或标记的有效样本数、非缺失取值和各组计数。如果材料间没有可比较的变化，效应就无法估计。保留缺失标记，并在结果表里查看该行的原因。",
        "查看該性狀或標記的有效樣本數、非缺失取值和各組計數。若材料間沒有可比較的變化，效應便無法估計。保留缺失標記，在結果表查看該列的原因。",
        "Check the usable sample count, observed values and group sizes for this trait or marker. An effect needs variation in the samples that remain. Keep missing entries marked and inspect the reason reported for that row.",
        "Vérifiez l’effectif utilisable, les valeurs observées et la taille des groupes pour ce caractère ou marqueur. L’estimation exige une variation parmi les échantillons utilisables. Consultez la raison indiquée pour la ligne.",
        "Compruebe las muestras utilizables, los valores observados y el tamaño de los grupos. La estimación requiere variación entre las muestras disponibles. Revise la causa indicada en esa fila.",
        "Egiaztatu lagin erabilgarriak, behatutako balioak eta taldeen tamaina. Efektua estimatzeko aldakortasuna behar da erabil daitezkeen laginetan. Irakurri errenkadako arrazoia.",
        "Comproveu les mostres utilitzables, els valors observats i la mida dels grups. L’estimació necessita variació entre les mostres disponibles. Reviseu el motiu indicat en aquella fila."),
    "analysis_failed": (
        "打开这次运行的状态记录，看看最后完成的是哪一步。是读入数据后停止、拟合时失败，还是只有某个结果为空？告诉我步骤或错误类别，就能缩小排查范围。",
        "開啟這次執行的狀態記錄，看看最後完成哪一步。是讀入資料後停止、擬合時失敗，還是只有某個結果為空？請告訴我步驟或錯誤類別。",
        "Open the run status and find the last completed step. Did it stop after reading the input, during fitting, or with a single empty result? The stage or error category will narrow down what to check.",
        "Ouvrez l’état de l’analyse et repérez la dernière étape terminée. L’arrêt a-t-il eu lieu après la lecture, pendant l’ajustement ou uniquement pour un résultat vide ?",
        "Abra el estado de la ejecución y busque el último paso completado. ¿Se detuvo tras la lectura, durante el ajuste o solo quedó vacío un resultado?",
        "Ireki exekuzioaren egoera eta bilatu amaitutako azken urratsa. Datuak irakurri ondoren gelditu da, eredua doitzean edo emaitza bakar bat falta da?",
        "Obriu l’estat de l’execució i cerqueu l’últim pas completat. S’ha aturat després de la lectura, durant l’ajust o només ha quedat buit un resultat?"),
}

_CUES = (
    ("ambiguous_columns",r"quelle colonne|qu[ée] columna|quina columna|zein zutabe"),
    ("duplicate_ids",r"identifiants? (?:en double|dupliqu)|identificadores? duplicados?|identificadors? duplicats?|kode\w* errepikatu"),
    ("no_shared_samples",r"(?:identifiants|échantillons) ne correspondent pas|(?:identificadores|muestras) no coinciden|(?:identificadors|mostres) no coincideixen|lagin\w* ez datoz bat"),
    ("missing_column",r"colonne manquante|falta (?:una |la )?columna|zutabe\w* falta"),
    ("file_format",r"une seule colonne|una sola columna|zutabe bakarrean|caractères illisibles|caracteres ilegibles|caràcters il·legibles"),
    ("fit_failed",r"ne converge pas|no converge(?:ix)?\b|ez du konbergitzen"),
    ("not_estimable",r"non estimable|no (?:se puede|es pot) estimar|ezin da estimatu"),
    ("import_failed",r"(?:l.importation|l'import|chargement).{0,14}(?:échou|bloqu)|(?:no puedo|no puc) (?:importar|cargar|carregar)|(?:importación|importació).{0,10}(?:fall|error)|ezin dut inportatu"),
    ("analysis_failed",r"(?:analyse|l'exécution).{0,12}(?:échou|bloqu)|(?:análisis|anàlisi).{0,12}(?:fall|bloque|bloquej)|analisi\w*.{0,10}(?:huts egin|gelditu)"),
    ("invalid_value",r"(?:这|這|那|某)(?:一)?格.{0,12}(?:[读讀]错|[读讀]錯|解析不了|变了|變了|[数數][值字]不[对對])|(?:invalid|misread|wrong|unparseable).{0,18}(?:cell value|numeric value|decimal separator)|(?:cell|decimal value).{0,12}(?:read wrong|misread|invalid)|valeur de cellule invalide|valor de celda inv[aá]lido|valor de cel·la invàlid|gelaxkako balio baliogabea"),
    ("duplicate_ids",r"(?:样本|樣本|材料|编号|編號|ids?).{0,14}(?:重复|重複|duplicat)|(?:重复|重複|duplicat\w*).{0,12}(?:样本|樣本|编号|編號|samples?|ids?)"),
    ("ambiguous_columns",r"(?:两|兩|多个|多個|好几|好幾|几|幾).{0,4}(?:列|欄).{0,12}(?:像|编号|編號|id|选|選)|(?:哪|选|選).{0,8}(?:一列|一欄|列是编号|列是樣本)|(?:地块号|地塊號|材料号|材料號|编号|編號).{0,30}(?:选哪个|選哪個|用哪个|用哪個|哪个才|哪個才)|ambiguous (?:headers?|columns?)|which (?:id |sample )?column|(?:two|several|multiple) (?:possible |sample |id )?(?:columns|identifiers|ids)|(?:accession|plot id|sample id).{0,60}which (?:one|id) (?:do|should|is)"),
    ("no_shared_samples",r"(?:样本|樣本|编号|編號|材料|两张表|兩張表).{0,16}(?:[对對]不[上齐齊]|匹配不上|没有交集|沒有交集|不匹配)|no (?:shared|matching|overlapping) (?:samples?|ids?)|(?:samples?|tables?|ids?).{0,10}(?:don.t match|do not match|no overlap|mismatch)"),
    ("missing_column",r"(?:缺少|缺了|找不到).{0,8}(?:列|欄|表头|表頭)|(?:missing|required).{0,14}(?:column|header)"),
    ("file_format",r"乱码|亂碼|(?:挤|擠|全在|都在).{0,4}(?:一格|一列|一欄)|garbled|(?:all|everything).{0,15}(?:one|single) column|unrecognized file format|unrecognised file format"),
    ("fit_failed",r"(?:拟合|擬合|模型).{0,10}(?:不收[敛斂]|失[败敗]|跑不)|(?:did not|didn.t|fails? to|failed to) converge|(?:model|fit) (?:failed|won.t converge|didn.t converge)|不收[敛斂]"),
    ("not_estimable",r"无法估计|無法估計|估不出来|估不出來|(?:结果|結果|效应|效應).{0,8}(?:全空|都是空|都.{0,3}NA)|not estimable|(?:all|only) (?:missing estimates|na results)"),
    ("import_failed",r"(?:[传傳]不上[去来來]?|[导導匯]不[进進入]|(?:[导導匯]入|上[传傳]|[读讀]表).{0,9}(?:失[败敗]|[报報][错錯]|不了|不[动動]|[卡坏壞]|停了|没反应|沒反應)|[读讀]不[进進].{0,4}(?:文件|檔案|表)|(?:表格|表文件|資料表|数据表).{0,5}(?:打不[开開]|[读讀]不了))|(?:can.t|cannot|couldn.t|unable to) (?:import|upload|load my file)|(?:import|upload).{0,10}(?:fail|stuck|not work|won.t work)"),
    ("analysis_failed",r"(?:计算|計算|分析|任务|任務|模型|运行|運行).{0,10}(?:出[错錯]|[报報][错錯]|失[败敗]|跑不|没跑完|沒跑完|[卡崩]了)|(?:my )?(?:analysis|run|job).{0,10}(?:crash|fail|stuck|not finish|won.t run)"),
)
_HELP = re.compile(
    r"^(?:(?:这|這|那|这个|這個|这次|這次|刚才|剛才|我|请问|請問|现在|現在|该|該|应该|應該|到底|这一步|這一步|[，, ])*"
    r"(?:怎么[办处处理理做改修解]|怎麼[辦處做改修解]|咋办|为什么|為什麼|哪里出错|哪裡出錯|出了什么问题|出了什麼問題)"
    r"(?:理|复|復|决|決|了|呢|这个问题|這個問題|这个错误|這個錯誤|这个导入问题|這個匯入問題|[？?。！! ])*"
    r"|(?:how (?:can|do|should) i (?:fix|resolve|handle) (?:this|that)(?: (?:import|analysis|run|file))?(?: (?:error|problem|issue))?"
    r"|what (?:went wrong|should i (?:do|check)(?: next)?)|why did (?:this|it|the import|the run|the analysis) fail"
    r"|comment corriger (?:ce problème|cette erreur)|cómo (?:puedo )?corregir este (?:problema|error)|com (?:puc )?corregir aquest (?:problema|error)"
    r"|nola konpondu (?:arazo|errore) hau)[?.! ]*)$",re.I)
_OTHER = re.compile(r"天气|天氣|照片|密码|密碼|头像|頭像|支付|邮箱|郵箱|weather|holiday|photo|password|payment|email attachment",re.I)
_REPEATED_MEASURE = re.compile(r"重复测量|重複測量|技术重复|技術重複|生物学重复|生物學重複|repeated measures?|biological replicates?|technical replicates?",re.I)
_SCIENTIFIC_DESIGN = re.compile(r"建模|混合模型|方差|变异|變異|标准误|標準誤|精度|实验设计|實驗設計|mixed model|variance|standard error|precision|study design",re.I)


def answer(question, locale, diagnostic=None):
    """Resolve a supported troubleshooting request without reading files or calling a model."""
    text = unicodedata.normalize("NFKC",question).strip().lstrip("¿¡").casefold().replace("’","'")
    if _OTHER.search(text):
        return None
    inferred = next((name for name, cue in _CUES if re.search(cue,text,re.I)),None)
    if inferred == "duplicate_ids" and _REPEATED_MEASURE.search(text) and _SCIENTIFIC_DESIGN.search(text):
        return None
    if isinstance(diagnostic,dict):
        stage, code = diagnostic.get("stage"), diagnostic.get("code")
        known = isinstance(stage,str) and isinstance(code,str) and code in STAGES.get(stage,set())
        if known and (inferred or _HELP.search(text) and len(text)<65):
            if inferred is None or inferred == stage+"_failed" or code == inferred:
                inferred = code
    if inferred is None:
        return None
    index = LANGUAGES.index(locale) if locale in LANGUAGES else 2
    return {"origin":"reference","state":"documented","answer":ANSWERS[inferred][index],
            "sources":[],"actions":[],"evidence":[],"diagnostic_code":inferred}
