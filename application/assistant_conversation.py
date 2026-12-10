"""Everyday conversation for Harness Pilot: greetings, thanks, "who are you", "what can you do".

A short message that is not a research question gets a natural reply in the
user's language instead of a "no manual entry" notice. A greeting in front of a
real question ("Hello, how do I set MAF?") is removed so the question is answered.
Replies mention what the page already holds (loaded files, runnable analyses)
and offer follow-up questions that the method manual can answer.
"""
from __future__ import annotations

import re

NAME = {"zh-Hans": "稻引", "zh-Hant": "稻引"}
DEFAULT_NAME = "Harness Pilot"

_GREETING = (r"你好|您好|嗨|哈[喽囉]|早上好|下午好|晚上好|早安|午安|晚安|在吗|在嗎|(?:hello|hiya|hi|hey)(?: there)?|good (?:morning|afternoon|evening)"
             r"|bonjour|bonsoir|salut|(?:hola|buenas)(?:[ ,]+¿?qu[ée] tal)?|buenos d[ií]as|buenas(?: tardes| noches)?|qu[ée] tal|kaixo|egun on|arratsalde on|bon dia|bona tarda|bona nit|hola[ ,]+qu[èe] tal")
_THANKS = (r"谢谢|謝謝|多谢|多謝|感谢|感謝|辛苦了|(?:谢谢|謝謝|多谢|多謝|感谢|感謝)[你您]?的?[^，。！？?,.!]{0,8}|thanks?(?: a lot| so much)?(?:,? (?:that|it|this) (?:helped|was helpful))?|thank you(?: very much| so much)?|cheers"
           r"|merci(?: beaucoup)?|(?:muchas )?gracias|eskerrik asko|mila esker|(?:moltes )?gr[àa]cies")
_FAREWELL = (r"再见|再見|拜拜|掰掰|掰|回头见|回頭見|先这样|先這樣|好的|好吧|好|bye(?: for now| now)?|goodbye|see you|(?:ok|okay|vale|bon|d[’']acord|ados|ondo)(?:,? )?|au revoir|[àa] (?:plus tard|bient[ôo]t)|a plus tard|adi[óo]s|hasta luego|agur|gero arte|ad[ée]u|fins aviat")
_IDENTITY = (r"你是谁|你是誰|你叫什么|你叫什麼|你是什么|你是甚麼|介绍一下你自己|介紹一下你自己|who are you|what are you|your name"
             r"|qui es-tu|qui [êe]tes-vous|qui[ée]n eres|c[óo]mo te llamas|nor zara|nor zaraz|qui ets|com et dius")
_CAPABILITIES = (r"你能做什么|你能做什麼|你会什么|你會什麼|你可以做什么|你可以做什麼|能帮我(?:做)?什么|能幫我(?:做)?什麼|怎么用你|怎麼用你|有什么功能|有什麼功能"
                 r"|what can you do|how can you help|what do you do|how do i use you"
                 r"|que (?:peux-tu|pouvez-vous) faire|qu.est-ce que tu (?:peux|sais) faire|qu[ée] puedes hacer|en qu[ée] (?:me )?puedes ayudar"
                 r"|zer egin (?:dezakezu|leikezu|daikezu)|qu[èe] pots fer|en qu[èe] em pots ajudar")
_FILLER = r"[\s,，、。.!！?？¿¡~～…:：;；呀啊哦呢吧嘛哈]*"


def _whole(pattern, text):
    return re.fullmatch(_FILLER + r"(?:" + pattern + r")" + _FILLER + r"(?:(?:" + pattern + r")" + _FILLER + r")*", text, re.I) is not None


def classify(question: str):
    """Return 'greeting', 'thanks', 'farewell', 'identity', 'capabilities' or None for a research question."""
    text = question.strip()
    if len(text) > 160:
        return None
    if re.search(_CAPABILITIES, text, re.I):
        return "capabilities"
    if re.search(_IDENTITY, text, re.I):
        return "identity"
    for intent, pattern in (("greeting", _GREETING), ("thanks", _THANKS), ("farewell", _FAREWELL)):
        if _whole(pattern, text):
            return intent
    return None


def strip_greeting(question: str) -> str:
    """Remove a leading greeting and preserve the remainder of the question."""
    match = re.match(_FILLER + r"(?:" + _GREETING + r")" + _FILLER, question, re.I)
    rest = question[match.end():].strip() if match else question
    return rest or question


# Follow-up questions; tests check that each one reaches a manual entry.
SUGGESTIONS = {
    "zh-Hans": ["只有基因型和表型矩阵，怎么做 GWAS？", "次要等位基因频率（MAF）阈值怎么定？", "QQ 图和 λGC 说明了什么？"],
    "zh-Hant": ["只有基因型和表現型矩陣，怎麼做 GWAS？", "次要等位基因頻率（MAF）閾值怎麼定？", "QQ 圖和 λGC 說明了什麼？"],
    "en": ["How do I run a GWAS with only a genotype and a phenotype matrix?", "How should I set the minor allele frequency (MAF) threshold?", "What do the quantile–quantile (QQ) plot and λGC tell me?"],
    "fr": ["Comment lancer une GWAS avec seulement une matrice de génotypes et une de phénotypes ?", "Comment fixer le seuil de fréquence de l’allèle mineur (MAF) ?", "Que m’indiquent le diagramme quantile-quantile (QQ) et λGC ?"],
    "es": ["¿Cómo hago un GWAS solo con una matriz de genotipos y otra de fenotipos?", "¿Cómo fijo el umbral de frecuencia del alelo menor (MAF)?", "¿Qué me dicen el gráfico cuantil-cuantil (QQ) y λGC?"],
    "eu-BI": ["Nola egin GWAS genotipo- eta fenotipo-matrizeakaz bakarrik?", "Nola ezarri alelo minoritarioaren maiztasunaren (MAF) muga?", "Zer adierazten dabe kuantil-kuantil (QQ) grafikoak eta λGC-k?"],
    "ca": ["Com faig un GWAS només amb una matriu de genotips i una de fenotips?", "Com fixo el llindar de freqüència de l’al·lel menor (MAF)?", "Què em diuen el gràfic quantil-quantil (QQ) i λGC?"],
}

_TEXT = {
    "zh-Hans": {
        "greeting": "你好！我是{name}，ORYVIA 里的研究助手。可以问我方法怎么选、参数为什么这样设、结果图怎么读；也可以在“新建分析”加入数据，我来判断能做哪些分析。今天想从哪里开始？",
        "greeting_data": "你好！我看到这一页已经加入了 {files}。{runnable}想先看设置的理由，还是直接去运行？",
        "thanks": "不客气。还有想弄清的结果或方法，随时问我。",
        "farewell": "好的。正在运行的分析会在后台继续，结果保存在分析记录里。下次见！",
        "identity": "我是{name}，ORYVIA 工作站里的研究助手，在这台电脑上运行。我的回答依据工作站的方法手册和你在页面上加入的数据；还没算出来的结果，我不会替你编。",
        "capabilities": "我主要帮你做四件事：认出你加入的文件是什么数据，并说明能运行哪些分析；解释参数，比如 MAF、缺失率和主成分数为什么这样设；帮你读结果，比如曼哈顿图、QQ 图和 λGC；回答方法比较和计算问题，并注明手册出处。可以先在“新建分析”加数据，也可以直接问我一个问题。",
        "runnable": "可以运行：{items}。", "none": "现在还不能运行分析，先看看页面上的提示。", "join": "、",
    },
    "zh-Hant": {
        "greeting": "你好！我是{name}，ORYVIA 裡的研究助手。可以問我方法怎麼選、參數為什麼這樣設、結果圖怎麼讀；也可以在「新建分析」加入資料，我來判斷能做哪些分析。今天想從哪裡開始？",
        "greeting_data": "你好！我看到這一頁已經加入了 {files}。{runnable}想先看設定的理由，還是直接去執行？",
        "thanks": "不客氣。還有想弄清楚的結果或方法，隨時問我。",
        "farewell": "好的。正在執行的分析會在背景繼續，結果保存在分析紀錄裡。下次見！",
        "identity": "我是{name}，ORYVIA 工作站裡的研究助手，在這台電腦上執行。我的回答依據工作站的方法手冊和你在頁面上加入的資料；還沒算出來的結果，我不會替你編。",
        "capabilities": "我主要幫你做四件事：認出你加入的檔案是什麼資料，並說明能執行哪些分析；解釋參數，例如 MAF、缺失率和主成分數為什麼這樣設；幫你讀結果，例如曼哈頓圖、QQ 圖和 λGC；回答方法比較和計算問題，並註明手冊出處。可以先在「新建分析」加資料，也可以直接問我一個問題。",
        "runnable": "可以執行：{items}。", "none": "現在還不能執行分析，先看看頁面上的提示。", "join": "、",
    },
    "en": {
        "greeting": "Hi! I'm {name}, the research assistant in ORYVIA. Ask me which method fits, why a setting has its value, or how to read a result. You can also add data in New analysis and I'll tell you which analyses it supports. Where would you like to begin?",
        "greeting_data": "Hi! I can see {files} on this page. {runnable}Would you like the reasons behind the settings first, or go straight to running it?",
        "thanks": "You're welcome. Ask me any time about a result or a method.",
        "farewell": "Okay. Running analyses continue in the background and their results stay in Analysis history. See you!",
        "identity": "I'm {name}, the research assistant built into the ORYVIA workstation. I run on this computer. My answers come from the workstation's method manual and the data you add on the page; I won't make up results that haven't been computed.",
        "capabilities": "I can help in four ways: recognise what your files contain and which analyses they support; explain settings such as MAF, missing rate and the number of principal components; help you read results such as Manhattan plots, quantile–quantile (QQ) plots and λGC; and answer method comparisons and calculations, citing the manual. Add data in New analysis, or just ask me a question.",
        "runnable": "Ready to run: {items}. ", "none": "Nothing can run yet; check the notes on the page. ", "join": ", ",
    },
    "fr": {
        "greeting": "Bonjour ! Je suis {name}, l’assistant de recherche d’ORYVIA. Demandez-moi quelle méthode convient, pourquoi un réglage a cette valeur ou comment lire un résultat. Vous pouvez aussi ajouter des données dans « Nouvelle analyse » : je vous dirai quelles analyses elles permettent. Par quoi voulez-vous commencer ?",
        "greeting_data": "Bonjour ! Je vois {files} sur cette page. {runnable}Voulez-vous d’abord la justification des réglages, ou lancer directement l’analyse ?",
        "thanks": "Avec plaisir. Posez-moi vos questions sur un résultat ou une méthode quand vous voulez.",
        "farewell": "Entendu. Les analyses en cours continuent en arrière-plan et leurs résultats restent dans l’Historique des analyses. À bientôt !",
        "identity": "Je suis {name}, l’assistant de recherche intégré à la station ORYVIA. Je fonctionne sur cet ordinateur. Mes réponses s’appuient sur le manuel des méthodes et sur les données ajoutées à la page ; je n’invente pas de résultats non calculés.",
        "capabilities": "Je peux vous aider de quatre façons : reconnaître le contenu de vos fichiers et les analyses possibles ; expliquer des réglages comme la MAF, le taux de données manquantes ou le nombre de composantes principales ; lire des résultats comme les graphiques de Manhattan, les diagrammes quantile-quantile (QQ) et λGC ; répondre aux comparaisons de méthodes et aux calculs, avec la source du manuel. Ajoutez des données dans « Nouvelle analyse », ou posez-moi directement une question.",
        "runnable": "Prêt à lancer : {items}. ", "none": "Aucune analyse n’est encore possible ; consultez les indications de la page. ", "join": ", ",
    },
    "es": {
        "greeting": "¡Hola! Soy {name}, el asistente de investigación de ORYVIA. Pregúntame qué método conviene, por qué un ajuste tiene ese valor o cómo leer un resultado. También puedes añadir datos en «Nuevo análisis» y te diré qué análisis permiten. ¿Por dónde quieres empezar?",
        "greeting_data": "¡Hola! Veo {files} en esta página. {runnable}¿Quieres primero la justificación de los ajustes o ejecutarlo directamente?",
        "thanks": "De nada. Pregúntame cuando quieras por un resultado o un método.",
        "farewell": "De acuerdo. Los análisis en curso siguen en segundo plano y sus resultados quedan en el Historial de análisis. ¡Hasta pronto!",
        "identity": "Soy {name}, el asistente de investigación integrado en la estación ORYVIA. Funciono en este ordenador. Mis respuestas se basan en el manual de métodos y en los datos que añadas en la página; no invento resultados que no se hayan calculado.",
        "capabilities": "Puedo ayudarte de cuatro maneras: reconocer qué contienen tus archivos y qué análisis permiten; explicar ajustes como la MAF, la tasa de datos faltantes o el número de componentes principales; leer resultados como los gráficos de Manhattan, los gráficos cuantil-cuantil (QQ) y λGC; y responder comparaciones de métodos y cálculos, citando el manual. Añade datos en «Nuevo análisis» o hazme directamente una pregunta.",
        "runnable": "Listo para ejecutar: {items}. ", "none": "Todavía no se puede ejecutar ningún análisis; revisa las indicaciones de la página. ", "join": ", ",
    },
    "eu-BI": {
        "greeting": "Kaixo! {name} naz, ORYVIA-ko ikerketa-laguntzailea. Galdetu eidazu zein metodo dan egokia, ezarpen batek zergaitik daukan balio hori edo emaitza bat nola irakurri. «Azterketa berria» orrian datuak gehitu be egin leikezuz, eta zein analisi egin leikezan esango deutsut. Nondik hasi gura dozu?",
        "greeting_data": "Kaixo! Orri honetan {files} ikusten dodaz. {runnable}Ezarpenen arrazoiak lehenago ikusi gura dozuz, ala zuzenean exekutatu?",
        "thanks": "Ez horregaitik. Emaitza edo metodo bati buruz edozein unetan galdetu eidazu.",
        "farewell": "Ondo. Martxan dagozan analisiek atzeko planoan jarraituko dabe, eta emaitzak «Azterketen historia» orrian geratuko dira. Gero arte!",
        "identity": "{name} naz, ORYVIA estazinoan txertatutako ikerketa-laguntzailea. Ordenagailu honetan nabil. Nire erantzunak metodoen eskuliburuan eta orrian gehitzen dozuzan datuetan oinarritzen dira; kalkulatu ez diren emaitzarik ez dot asmatzen.",
        "capabilities": "Lau eratara lagundu leiketsut: zure fitxategiek zer daukien eta zein analisi ahalbidetzen daben ezagutu; MAF, datu falten tasa edo osagai nagusien kopurua lako ezarpenak azaldu; Manhattan grafikoak, kuantil-kuantil (QQ) grafikoak eta λGC lako emaitzak irakurten lagundu; eta metodoen konparazinoei eta kalkuluei erantzun, eskuliburuko iturria emonda. Gehitu datuak «Azterketa berria» orrian, edo egin eidazu zuzenean galdera bat.",
        "runnable": "Exekutatzeko prest: {items}. ", "none": "Oraindik ezin da analisirik exekutatu; begiratu orriko oharrei. ", "join": ", ",
    },
    "ca": {
        "greeting": "Hola! Soc {name}, l’assistent de recerca d’ORYVIA. Pregunta’m quin mètode convé, per què un ajust té aquest valor o com llegir un resultat. També pots afegir dades a «Nova anàlisi» i et diré quines anàlisis permeten. Per on vols començar?",
        "greeting_data": "Hola! Veig {files} en aquesta pàgina. {runnable}Vols primer la justificació dels ajustos o executar-ho directament?",
        "thanks": "De res. Pregunta’m quan vulguis per un resultat o un mètode.",
        "farewell": "D’acord. Les anàlisis en curs continuen en segon pla i els resultats queden a l’Historial d’anàlisis. Fins aviat!",
        "identity": "Soc {name}, l’assistent de recerca integrat a l’estació ORYVIA. Funciono en aquest ordinador. Les meves respostes es basen en el manual de mètodes i en les dades que afegeixis a la pàgina; no m’invento resultats que no s’hagin calculat.",
        "capabilities": "Et puc ajudar de quatre maneres: reconèixer què contenen els teus fitxers i quines anàlisis permeten; explicar ajustos com la MAF, la taxa de dades que falten o el nombre de components principals; llegir resultats com els gràfics de Manhattan, els gràfics quantil-quantil (QQ) i λGC; i respondre comparacions de mètodes i càlculs, citant el manual. Afegeix dades a «Nova anàlisi» o fes-me directament una pregunta.",
        "runnable": "A punt per executar: {items}. ", "none": "Encara no es pot executar cap anàlisi; revisa les indicacions de la pàgina. ", "join": ", ",
    },
}


def _files(workspace, words):
    files = [f for f in (workspace or {}).get("files") or [] if isinstance(f, dict)]
    names = [str(f.get("name") or "")[:60] for f in files if f.get("name")]
    return words["join"].join(names[:4]) + ("…" if len(names) > 4 else "")


def reply(intent: str, locale: str, workspace=None) -> dict:
    """A complete assistant result for one conversational message."""
    words = _TEXT.get(locale, _TEXT["en"])
    name = NAME.get(locale, DEFAULT_NAME)
    files = _files(workspace, words)
    if intent == "greeting" and files:
        runnable = [str(x) for x in (workspace or {}).get("runnable") or []][:4]
        ready = words["runnable"].format(items=words["join"].join(runnable)) if runnable else words["none"]
        answer = words["greeting_data"].format(files=files, runnable=ready)
    else:
        answer = words[intent].format(name=name)
    show_more = intent in ("greeting", "identity", "capabilities")
    return {"origin": "assistant", "state": "conversation", "answer": answer, "reference": "",
            "sources": [], "evidence": [], "focus": "answer",
            "actions": [{"id": "population"}] if show_more and not files else [],
            "suggestions": SUGGESTIONS.get(locale, SUGGESTIONS["en"]) if show_more else []}
