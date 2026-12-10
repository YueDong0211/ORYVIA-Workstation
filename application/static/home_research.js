/* The home entry and the dedicated chat share a conversation in this browser. */
(() => {
  'use strict';
  const languages=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
  const copy={
    assistant:['研究助手','研究助手','Research assistant','Assistant de recherche','Asistente de investigación','Ikerketa-laguntzailea','Assistent de recerca'],
    popout:['在独立页面打开','在獨立頁面開啟','Open dedicated page','Ouvrir la page dédiée','Abrir página independiente','Ireki aparteko orria','Obre la pàgina independent'],
    browse:['查阅方法库','查閱方法庫','Browse methods','Consulter les méthodes','Consultar métodos','Arakatu metodoak','Consulta els mètodes'],
    candidates:['可自行查阅的手册条目','可自行查閱的手冊條目','Manual entries to explore','Articles du manuel à consulter','Entradas del manual para consultar','Eskuliburuko sarrerak arakatzeko','Entrades del manual per consultar'],
    previous:['跳到某个问题','跳到某個問題','Jump to a question','Aller à une question','Ir a una pregunta','Joan galdera batera','Ves a una pregunta'],
    interfaceLanguage:['界面语言','介面語言','Interface language','Langue de l’interface','Idioma de la interfaz','Interfazearen hizkuntza','Idioma de la interfície'],
    title:['研究对话','研究對話','Research chat','Discussion scientifique','Diálogo de investigación','Ikerketa-elkarrizketa','Conversa de recerca'],
    ask:['提问','提問','Ask','Demander','Preguntar','Galdetu','Pregunta'],
    homeInput:['输入研究问题','輸入研究問題','Ask a research question','Posez une question de recherche','Haz una pregunta de investigación','Egin ikerketa-galdera bat','Fes una pregunta de recerca'],
    contextHint:['可以写下数据类型、单位或观察到的现象。','可以寫下資料類型、單位或觀察到的現象。','Describe your data, units or observations.','Précisez les données, les unités ou vos observations.','Describe los datos, las unidades o lo que observaste.','Azaldu datuak, unitateak edo ikusi duzuna.','Descriu les dades, les unitats o el que has observat.'],
    follow:['继续提问','繼續提問','Ask a follow-up','Poursuivre la discussion','Continuar la conversación','Egin beste galdera bat','Continua la conversa'],
    hint:['怎样区分罕见表型和测量错误？','如何區分罕見表現型與測量錯誤？','How can I distinguish a rare phenotype from a measurement error?','Comment distinguer un phénotype rare d’une erreur de mesure ?','¿Cómo distingo un fenotipo raro de un error de medición?','Nola bereizi fenotipo arraro bat neurketa-akats batetik?','Com distingeixo un fenotip rar d’un error de mesura?'],
    home:['返回首页','返回首頁','Home','Accueil','Inicio','Hasiera','Inici'],
    recent:['打开对话','開啟對話','Open chat','Ouvrir la discussion','Abrir conversación','Ireki elkarrizketa','Obre la conversa'],
    empty:['可以这样问','可以這樣問','Questions to start with','Pour commencer','Ejemplos de preguntas','Hasteko galderak','Preguntes per començar'],
    sample:['如何定位弱关联信号？','如何定位弱關聯訊號？','How can I locate a weak association signal?','Comment localiser un signal d’association faible ?','¿Cómo localizo una señal débil de asociación?','Nola lokalizatu asoziazio-seinale ahul bat?','Com localitzo un senyal feble d’associació?'],
    question:['你的问题','你的問題','Your question','Votre question','Tu pregunta','Zure galdera','La teva pregunta'],
    answer:['研究答复','研究答覆','Response','Réponse','Respuesta','Erantzuna','Resposta'],
    sources:['方法依据与来源','方法依據與來源','Methods and sources','Méthodes et sources','Métodos y fuentes','Metodoak eta iturriak','Mètodes i fonts'],
    clear:['清空对话','清空對話','Clear chat','Effacer la discussion','Borrar conversación','Garbitu elkarrizketa','Esborra la conversa'],
    copy:['复制回答','複製回答','Copy answer','Copier la réponse','Copiar respuesta','Kopiatu erantzuna','Copia la resposta'],
    copied:['已复制','已複製','Copied','Copié','Copiado','Kopiatuta','Copiat'],
    copyFail:['请选择正文后复制','請選取正文後複製','Select the answer to copy it','Sélectionnez la réponse pour la copier','Selecciona el texto para copiarlo','Hautatu testua kopiatzeko','Selecciona la resposta per copiar-la'],
    cancel:['停止回答','停止回答','Stop response','Arrêter la réponse','Detener respuesta','Gelditu erantzuna','Atura la resposta'],
    stopped:['回答已停止','回答已停止','Response stopped','Réponse arrêtée','Respuesta detenida','Erantzuna gelditu da','Resposta aturada'],
    error:['回答中断，可重新提问。','回答中斷，可重新提問。','Connection interrupted. Try again.','Connexion interrompue. Réessayez.','Se interrumpió la conexión. Inténtalo de nuevo.','Konexioa eten da. Saiatu berriz.','S’ha interromput la connexió. Torna-ho a provar.'],
    restarted:['工作站已重新启动，请刷新页面。','工作站已重新啟動，請重新整理頁面。','The workstation has restarted. Reload the page.','La station de travail a redémarré. Rechargez la page.','La estación de trabajo se ha reiniciado. Vuelve a cargar la página.','Lan-estazioa berrabiarazi da. Kargatu berriro orria.','L’estació de treball s’ha reiniciat. Torna a carregar la pàgina.'],
    reload:['刷新页面','重新整理頁面','Reload page','Recharger la page','Recargar la página','Kargatu berriro orria','Torna a carregar la pàgina'],
    loading:['正在准备回答…','正在準備回答…','Preparing a response…','Préparation de la réponse…','Preparando la respuesta…','Erantzuna prestatzen…','Preparant la resposta…'],
    retrieving:['正在查找方法依据…','正在查找方法依據…','Looking up methods…','Recherche des méthodes…','Consultando los métodos…','Metodoak bilatzen…','Consultant els mètodes…'],
    generating:['正在生成回答…','正在產生回答…','Writing the response…','Rédaction de la réponse…','Redactando la respuesta…','Erantzuna idazten…','Redactant la resposta…'],
    focus:['回答重点','回答重點','Answer focus','Angle de réponse','Enfoque','Erantzunaren ikuspegia','Enfocament'],
    general:['方法与判断','方法與判斷','Interpretation','Interprétation','Interpretación','Interpretazioa','Interpretació'],
    inputs:['所需输入','所需輸入','Required inputs','Données requises','Datos necesarios','Behar diren datuak','Dades necessàries'],
    example:['使用示例','使用範例','Worked example','Exemple concret','Ejemplo práctico','Adibide praktikoa','Exemple pràctic'],
    send:['发送','傳送','Send','Envoyer','Enviar','Bidali','Envia'],
    retry:['重新提问','重新提問','Ask again','Poser à nouveau','Volver a preguntar','Galdetu berriz','Torna a preguntar'],
    manual:['工作站手册摘录','工作站手冊摘錄','Workstation manual extract','Extrait du manuel','Extracto del manual','Lan-estazioko eskuliburuko pasartea','Fragment del manual'],
    open:['打开方法','開啟方法','Open method','Ouvrir la méthode','Abrir el método','Ireki metodoa','Obre el mètode'],
    complete:['回答已完成','回答已完成','Response complete','Réponse terminée','Respuesta completa','Erantzuna osatu da','Resposta completada'],
    fallback:['本次显示方法手册中的可核对内容。','本次顯示方法手冊中可核對的內容。','This response comes from the methods manual.','Cette réponse provient du manuel des méthodes.','Esta respuesta procede del manual de métodos.','Erantzun hau metodoen eskuliburutik dator.','Aquesta resposta prové del manual de mètodes.'],
    transfer:['打开标记效应预测','開啟標記效應預測','Open marker-effect projection','Ouvrir la projection des effets','Abrir la proyección de efectos','Ireki markatzaile-efektuen proiekzioa','Obre la projecció d’efectes'],
    rosterQuestion:['播种前能判断新地点的产量标记会不会变号吗？','播種前能判斷新地點的產量標記會不會變號嗎？','Could a yield marker change sign in my next trial?','Un marqueur de rendement peut-il changer de signe dans le prochain essai ?','¿Puede cambiar de signo un marcador de rendimiento en el próximo ensayo?','Etekin-markatzaile baten zeinua alda daiteke hurrengo saiakuntzan?','Pot canviar de signe un marcador de rendiment en el proper assaig?'],
    idRuleLabel:["材料编号导入规则", "材料編號匯入規則", "Sample ID import rule", "Règle d’import des identifiants", "Regla de importación de identificadores", "Lagin-identifikatzaileak inportatzeko araua", "Regla d’importació dels identificadors"],
    idRule:["材料编号按文本匹配，保留前导零。01 和 1 可以代表不同材料。只有原始登记表确认两者为同一材料时，才建立对应关系，并保留原编号。", "材料編號以文字比對，保留前導零。01 與 1 可以代表不同材料。只有原始登記表確認兩者為同一材料時，才建立對照，並保留原編號。", "Match sample IDs as text and keep leading zeros. The labels 01 and 1 may identify different samples. Record a mapping only when the original register confirms the same sample, and retain the original labels.", "Comparez les identifiants comme du texte et conservez les zéros initiaux. 01 et 1 peuvent désigner deux échantillons. Établissez une correspondance seulement si le registre d’origine confirme leur identité, et conservez les libellés d’origine.", "Compare los identificadores como texto y conserve los ceros iniciales. 01 y 1 pueden designar muestras distintas. Registre una equivalencia solo si el registro original confirma que son la misma muestra y conserve ambos identificadores.", "Parekatu identifikatzaileak testu gisa, hasierako zeroak gordez. 01 eta 1 lagin desberdinak izan daitezke. Jatorrizko erregistroak lagin bera dela berresten badu bakarrik lotu bi etiketak, eta gorde jatorrizko identifikatzaileak.", "Compareu els identificadors com a text i conserveu els zeros inicials. 01 i 1 poden identificar mostres diferents. Establiu una correspondència només si el registre original confirma que són la mateixa mostra, i conserveu les etiquetes originals."],
    localResponse:['本地模型答复','本地模型答覆','Local model response','Réponse du modèle local','Respuesta del modelo local','Tokiko ereduaren erantzuna','Resposta del model local'],
    manualResponse:['来自方法手册','來自方法手冊','From the methods manual','Manuel des méthodes','Del manual de métodos','Metodoen eskuliburutik','Del manual de mètodes'],
    calculatedResponse:['本地公式计算','本機公式計算','Calculated locally','Calcul local','Cálculo local','Tokiko kalkulua','Càlcul local'],
    jump:['跳到最新答复','跳至最新答覆','Latest response','Dernière réponse','Última respuesta','Azken erantzuna','Última resposta'],
    keyboard:['Ctrl + Enter 发送','Ctrl + Enter 傳送','Ctrl + Enter to send','Ctrl + Entrée pour envoyer','Ctrl + Intro para enviar','Ctrl + Enter bidaltzeko','Ctrl + Retorn per enviar'],
    attach:['读入 TXT / MD','讀入 TXT / MD','Read TXT / MD','Lire un TXT / MD','Leer TXT / MD','Irakurri TXT / MD','Llegeix TXT / MD'],
    attachError:['无法读取附件。请另存为 UTF-8 文本后重试。','無法讀取附件。請另存為 UTF-8 文字後再試。','Could not read the file. Save it as UTF-8 text and try again.','Fichier illisible. Enregistrez-le en UTF-8, puis réessayez.','No se pudo leer el archivo. Guárdelo como texto UTF-8 y vuelva a intentarlo.','Ezin izan da fitxategia irakurri. Gorde UTF-8 testu gisa eta saiatu berriro.','No s’ha pogut llegir el fitxer. Deseu-lo com a text UTF-8 i torneu-ho a provar.'],
    attachLimit:['文本附件最多 4,800 字节。请截取相关段落。','文字附件最多 4,800 位元組。請擷取相關段落。','Text files can be up to 4,800 bytes. Attach a short excerpt.','Le fichier texte peut contenir jusqu’à 4 800 octets. Joignez un extrait court.','El archivo de texto puede tener hasta 4.800 bytes. Adjunte un fragmento breve.','Testu-fitxategiak gehienez 4.800 byte izan ditzake. Erantsi pasarte labur bat.','El fitxer de text pot tenir fins a 4.800 bytes. Adjunteu un fragment breu.'],
    attachCombined:['问题和附件合计最多 1,200 个字符。请缩短其中一项。','問題和附件合計最多 1,200 個字元。請縮短其中一項。','The question and attachment can contain up to 1,200 characters together. Shorten either one.','La question et la pièce jointe peuvent contenir jusqu’à 1 200 caractères au total. Raccourcissez l’une des deux.','La pregunta y el adjunto pueden sumar hasta 1.200 caracteres. Acorte uno de los dos.','Galderak eta eranskinak batera gehienez 1.200 karaktere izan ditzakete. Laburtu bietako bat.','La pregunta i el fitxer adjunt poden sumar fins a 1.200 caràcters. Escurceu-ne un.'],
    attachEmpty:['附件没有可读文字。请选择有内容的文本文件。','附件沒有可讀文字。請選擇有內容的文字檔。','The attachment is empty. Choose a file containing text.','La pièce jointe est vide. Choisissez un fichier contenant du texte.','El adjunto está vacío. Elija un archivo de texto con contenido.','Eranskina hutsik dago. Aukeratu testua duen fitxategia.','El fitxer adjunt és buit. Trieu un fitxer que contingui text.'],
    inference:['答复方式','答覆方式','Response mode','Mode de réponse','Modo de respuesta','Erantzun-modua','Mode de resposta'],
    automatic:['自动','自動','Automatic','Automatique','Automático','Automatikoa','Automàtic'],
    nextStep:['下一步','下一步','Next step','Étape suivante','Siguiente paso','Hurrengo urratsa','Pas següent'],
    modelSettings:['本地模型','本機模型','Local model','Modèle local','Modelo local','Tokiko eredua','Model local'],
    modelCheck:['正在检查本地模型…','正在檢查本機模型…','Checking the local model…','Vérification du modèle local…','Comprobando el modelo local…','Tokiko eredua egiaztatzen…','S’està comprovant el model local…'],
    modelAvailable:['本地 DeepSeek 正在运行。','本機 DeepSeek 正在執行。','Local DeepSeek is running.','DeepSeek fonctionne en local.','DeepSeek se ejecuta en este equipo.','Tokiko DeepSeek martxan dago.','DeepSeek s’està executant en aquest ordinador.'],
    modelMissing:['配置本地模型后，可以在这里启动。现在仍可使用方法手册和公式计算。','設定本機模型後，可在這裡啟動。現在仍可使用方法手冊及公式計算。','Configure the local model to start it here. The methods manual and formula calculations are available now.','Configurez le modèle pour le lancer ici. Le manuel et les calculs restent disponibles.','Configura el modelo para iniciarlo aquí. El manual y los cálculos ya están disponibles.','Konfiguratu eredua hemen abiarazteko. Eskuliburua eta kalkuluak erabilgarri daude.','Configureu el model per iniciar-lo aquí. El manual i els càlculs ja estan disponibles.'],
    modelPermission:['允许启动已配置的本地 DeepSeek？这会占用本机内存或显存。','允許啟動已設定的本機 DeepSeek？這會使用本機記憶體或顯示記憶體。','Allow the configured local DeepSeek to start? It will use system or GPU memory.','Autoriser le lancement de DeepSeek en local ? Le modèle utilisera la mémoire vive ou vidéo.','¿Permitir el inicio de DeepSeek local? Usará memoria del sistema o de la GPU.','Tokiko DeepSeek abiarazi? Sistemaren edo GPUaren memoria erabiliko du.','Voleu iniciar DeepSeek local? Farà servir memòria del sistema o de la GPU.'],
    modelStart:['允许并启动','允許並啟動','Allow and start','Autoriser et lancer','Permitir e iniciar','Baimendu eta abiarazi','Permet i inicia'],
    modelStarting:['正在启动，首次载入可能需要一分钟。','正在啟動，首次載入可能需要一分鐘。','Starting. The initial load may take a minute.','Démarrage. Le premier chargement peut prendre une minute.','Iniciando. La primera carga puede tardar un minuto.','Abiarazten. Lehen kargak minutu bat har dezake.','S’està iniciant. La primera càrrega pot trigar un minut.'],
    modelFailed:['暂时无法启动或读取模型状态。请检查本地模型配置。','暫時無法啟動或讀取模型狀態。請檢查本機模型設定。','Cannot start the model or read its status. Check the local model configuration.','Impossible de lancer le modèle ou de vérifier son état. Vérifiez sa configuration.','No se puede iniciar el modelo o consultar su estado. Revisa la configuración.','Ezin da eredua abiarazi edo haren egoera irakurri. Egiaztatu konfigurazioa.','No es pot iniciar el model ni consultar-ne l’estat. Reviseu la configuració.'],
    closeSettings:['关闭','關閉','Close','Fermer','Cerrar','Itxi','Tanca'],
    backToChat:['返回助手对话','返回助手對話','Return to chat','Revenir à la discussion','Volver a la conversación','Itzuli elkarrizketara','Torna a la conversa'],
    importAnalysis:['在调参台导入数据','在調參台匯入資料','Import data in Tuning Bench','Importer dans le banc de réglage','Importar en el banco de ajuste','Inportatu doikuntza-mahaian','Importa al banc d’ajust'],
    analysisHint:['表型、基因型和位点文件请在调参台导入。','表現型、基因型及基因座檔案請在調參台匯入。','Use Tuning Bench to import phenotypes, genotypes and marker files.','Importez les phénotypes, les génotypes et les marqueurs dans le banc de réglage.','Importa los fenotipos, genotipos y marcadores en el banco de ajuste.','Fenotipoak, genotipoak eta markatzaileak doikuntza-mahaian inportatu.','Importa els fenotips, genotips i marcadors al banc d’ajust.'],
    removeTurn:['删除这条问答','刪除此則問答','Delete this exchange','Supprimer cet échange','Eliminar este intercambio','Ezabatu truke hau','Suprimeix aquest intercanvi'],
    removedTurn:['已删除这条问答。','已刪除此則問答。','Exchange deleted.','Échange supprimé.','Se eliminó el intercambio.','Trukea ezabatu da.','S’ha suprimit l’intercanvi.'],
    clearDetail:['从此浏览器删除所有问答和当前草稿。','從此瀏覽器刪除所有問答及目前草稿。','Delete every exchange and the current draft from this browser.','Supprimer tous les échanges et le brouillon de ce navigateur.','Eliminar los intercambios y el borrador de este navegador.','Ezabatu nabigatzaile honetako trukeak eta zirriborroa.','Suprimeix els intercanvis i l’esborrany d’aquest navegador.'],
    cleared:['已清空对话及草稿。','已清空對話及草稿。','Chat and draft cleared.','Discussion et brouillon effacés.','Conversación y borrador borrados.','Elkarrizketa eta zirriborroa garbitu dira.','S’han esborrat la conversa i l’esborrany.'],
    deleteFailed:['无法删除本机记录。请检查浏览器存储设置后重试。','無法刪除本機紀錄。請檢查瀏覽器儲存設定後再試。','Could not delete the saved records. Check browser storage and try again.','Impossible de supprimer les données. Vérifiez le stockage du navigateur.','No se pudieron eliminar los registros. Comprueba el almacenamiento del navegador.','Ezin dira erregistroak ezabatu. Egiaztatu nabigatzailearen biltegiratzea.','No s’han pogut suprimir els registres. Comprova l’emmagatzematge del navegador.'],
    keepChat:['取消','取消','Cancel','Annuler','Cancelar','Utzi','Cancel·la']
  };
  const view='research-chat', savedKey='oryvia.research.chat.v1';
  const dedicated=location.pathname==='/assistant';
  const originalTitle=document.title;
  const language=()=>window.OryviaI18n?.locale||'zh-Hans';
  const t=key=>copy[key][Math.max(0,languages.indexOf(language()))];
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
  function action(text,cls,fn){const b=el('button',text,cls);b.type='button';b.addEventListener('click',fn);return b;}
  const topicMethods={paired_training_mean:'multiobjective_loss',calibration_blank_rank:'matched_filter',branch_gain_loss:'ordered_effect_filter',qc_original_or_verified_copy:'measurement_qc',frozen_prediction_pair:'multiobjective_loss',finite_multisignal_sharing:'regional_colocalization',population_transport_distance:'distribution_shift',bayesian_sparse:'bayesian_sparse',synteny_retention:'synteny_retention',
    grouped_decision_tree:'grouped_decision_tree',stratified_sample_allocation:'stratified_sample_allocation',contrast_support_plan:'contrast_support_plan'};
  let turns=[],draft='',focus='answer',queryMode='automatic',active=null,frame=0;
  let pendingDiagnostic=null, attachmentGeneration=0;
  const sharedDiagnosticCodes=['ambiguous_columns','missing_column','no_shared_samples','duplicate_ids',
    'file_format','invalid_value','fit_failed','not_estimable'];
  const diagnosticCodes={
    import:[...sharedDiagnosticCodes,'import_failed'],
    analysis:[...sharedDiagnosticCodes,'analysis_failed']
  };
  function normalizeDiagnostic(value){
    if(!value||!Object.hasOwn(diagnosticCodes,value.stage)||!diagnosticCodes[value.stage].includes(value.code))return null;
    return {stage:value.stage,code:value.code};
  }
  function rememberDiagnostic(value){
    pendingDiagnostic=normalizeDiagnostic(value);
    try {if(pendingDiagnostic)sessionStorage.setItem(savedKey+'.diagnostic',JSON.stringify(pendingDiagnostic));else sessionStorage.removeItem(savedKey+'.diagnostic');}catch{}
  }
  function openDiagnostic(value,question){
    const parsed=normalizeDiagnostic(value);
    if(!parsed)return false;
    rememberDiagnostic(parsed);
    const prompts=['这一步该怎么处理？','這一步該怎麼處理？','What should I check next?','Comment corriger ce problème ?','¿Cómo puedo corregir este problema?','Nola konpondu arazo hau?','Com puc corregir aquest problema?'];
    const prompt=typeof question==='string'&&question.trim()?question:(draft||prompts[languages.indexOf(language())]||prompts[2]);
    saveDraft(prompt.slice(0,1200));
    if(S.view!==view)goto(view);
    const input=document.querySelector('#research-question');
    if(input){input.value=draft;input.focus();}
    controlState();
    return true;
  }
  let languageChange=Promise.resolve();
  const draftKey=savedKey+'.draft', draftEpochKey=savedKey+'.draftEpoch';
  const returnKey=savedKey+'.return';
  const turnPrefix=savedKey+'.turn.', epochKey=savedKey+'.epoch';
  const turnLimit=12, transientTurns=new Map();
  const validTurnKey=key=>typeof key==='string'&&key.startsWith(turnPrefix);
  let returnPoint=null, returnLink=null;
  let observedEpoch=epoch();
  try {
    const storedEpoch=sessionStorage.getItem(draftEpochKey);
    if(storedEpoch===null||storedEpoch===observedEpoch){
      draft=(sessionStorage.getItem(draftKey)||'').slice(0,1200);
      if(draft)pendingDiagnostic=normalizeDiagnostic(JSON.parse(sessionStorage.getItem(savedKey+'.diagnostic')||'null'));
    }else{
      saveDraft('');
      rememberDiagnostic(null);
    }
    const savedReturn=JSON.parse(sessionStorage.getItem(returnKey)||'null');
    if(savedReturn&&Object.hasOwn(savedReturn,'turn'))returnPoint={turn:validTurnKey(savedReturn.turn)?savedReturn.turn:null};
  }catch{}
  function saveDraft(value){
    draft=value;
    try {
      if(value){
        sessionStorage.setItem(draftEpochKey,epoch());
        sessionStorage.setItem(draftKey,value);
      }else{
        sessionStorage.removeItem(draftKey);
        sessionStorage.removeItem(draftEpochKey);
      }
    }catch{}
  }
  function storedKeys(){return Object.keys(localStorage).filter(validTurnKey).sort();}
  function epoch(){try{return localStorage.getItem(epochKey)||'';}catch{return '';}}
  function currentTurn(item,key,current){
    if(typeof item?.question!=='string'||typeof item.result?.answer!=='string')return false;
    if(typeof item.storageEpoch==='string')return item.storageEpoch===current;
    // Older builds stored no epoch. Their turn keys still record the request time.
    return !current||Number(key.slice(turnPrefix.length).split('.',1)[0])>Number(current.split('-',1)[0]);
  }
  function restore(){
    const current=epoch(), rows=new Map();
    try{for(const key of storedKeys()){
      try{
        const row=JSON.parse(localStorage.getItem(key));
        if(currentTurn(row,key,current))rows.set(key,{...row,key});
      }catch{}
    }}catch{}
    for(const [key,row] of transientTurns)if(currentTurn(row,key,current))rows.set(key,{...row,key});
    const keys=[...rows.keys()].sort();
    for(const key of keys.slice(0,Math.max(0,keys.length-turnLimit)))transientTurns.delete(key);
    turns=keys.slice(-turnLimit).map(key=>rows.get(key));
  }
  restore();
  function withdrawn(key){
    if(transientTurns.has(key))return false;
    try{return localStorage.getItem(key)===null;}catch{return false;}
  }
  function storeTurn(turn,job){
    if(job.epoch!==epoch()||[...(job.sourceKeys||[])].some(withdrawn))return;
    const key=turnPrefix+job.time+'.'+job.id;
    const row={...turn,storageEpoch:job.epoch};
    try {
      // Separate keys keep responses from two browser windows from overwriting one another.
      localStorage.setItem(key,JSON.stringify(row));
    }catch{transientTurns.set(key,row);}
    try{
      if(job.epoch!==epoch()||[...(job.sourceKeys||[])].some(withdrawn)){
        localStorage.removeItem(key);
        transientTurns.delete(key);
      }else{
        const keys=storedKeys();
        for(const old of keys.slice(0,Math.max(0,keys.length-turnLimit)))localStorage.removeItem(old);
      }
    }catch{}
    restore();
  }
  function erase(){
    const marker=Date.now()+'-'+Math.random();
    const stored=turns.some(turn=>!transientTurns.has(turn.key));
    try{
      localStorage.setItem(epochKey,marker);
      observedEpoch=marker;
      for(const key of storedKeys()){
        let row;
        try{row=JSON.parse(localStorage.getItem(key));}catch{}
        if(row?.storageEpoch!==epoch())localStorage.removeItem(key);
      }
      localStorage.removeItem(savedKey);
    }catch{if(stored){restore();return false;}}
    transientTurns.clear();
    restore();
    return true;
  }
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key===epochKey){
      const current=epoch();
      if(e.key===null||current!==observedEpoch){
        observedEpoch=current;
        if(active&&(e.key===null||active.epoch!==current))cancel(false);
        clearDraft();
        transientTurns.clear();
        noticeChat('cleared');
      }
    }
    if(validTurnKey(e.key)&&e.newValue===null&&active?.sourceKeys?.has(e.key))cancel(false);
    if(e.key===null||e.key===epochKey||validTurnKey(e.key)){
      restore();if(S.view===view)drawTurns();
    }
  });
  function hasSource(s){try {const a=new URL(s,location.href);return a.protocol==='https:'||(a.origin===location.origin&&a.pathname.startsWith('/api/'));}catch{return false;}}
  function inline(parent,text){
    const pattern=/\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60|\\\((.+?)\\\)|\$([^$\n]+)\$/g;
    let start=0;for(const match of text.matchAll(pattern)){
      parent.append(document.createTextNode(text.slice(start,match.index)));start=match.index+match[0].length;
      if(match[1])parent.append(el('strong',match[1]));else if(match[2])parent.append(el('code',match[2]));else {
        const math=el('span');if(window.katex){try {katex.render(match[3]||match[4],math,{throwOnError:true,trust:false});}catch{math.textContent=match[0];}}else math.textContent=match[0];parent.append(math);
      }
    }parent.append(document.createTextNode(text.slice(start)));
  }
  function displayMath(parent,source,raw){
    const block=el('div',undefined,'rc-math');if(window.katex){try {katex.render(source,block,{displayMode:true,throwOnError:true,trust:false});}catch{block.textContent=raw;}}else block.textContent=raw;parent.append(block);
  }
  const mathPattern=/\\\(|\\\[|\$/;
  function prose(container,text){
    if(!window.katex&&window.OryviaLazy&&mathPattern.test(String(text||'')))window.OryviaLazy.katex().then(()=>{if(container.isConnected)prose(container,text)},()=>{});
    container.replaceChildren();let paragraph=[],list=null;
    const flush=()=>{if(paragraph.length){const p=el('p');inline(p,paragraph.join('\n'));container.append(p);paragraph=[];}};
    const lines=String(text||'').replace(/\r/g,'').split('\n');
    const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
    for(let index=0;index<lines.length;index++){
      const line=lines[index], trimmed=line.trim();
      if(/^\x60{3}/.test(trimmed)){
        flush();list=null;const code=[];while(++index<lines.length&&!/^\x60{3}\s*$/.test(lines[index].trim()))code.push(lines[index]);
        const pre=el('pre');pre.append(el('code',code.join('\n')));container.append(pre);continue;
      }
      if(trimmed==='$$'||trimmed==='\\['){
        const end=trimmed==='$$'?'$$':'\\]',close=lines.findIndex((l,k)=>k>index&&l.trim()===end);
        if(close!==-1){flush();list=null;const raw=lines.slice(index+1,close).join('\n');displayMath(container,raw,lines.slice(index,close+1).join('\n'));index=close;continue;}
      }
      if(line.includes('|')&&lines[index+1]?.includes('|')){
        const heads=cells(line),rules=cells(lines[index+1]);
        if(heads.length>1&&rules.length===heads.length&&rules.every(x=>/^:?-{3,}:?$/.test(x))){
          flush();list=null;const wrap=el('div',undefined,'rc-table-scroll'),table=el('table'),top=el('thead'),body=el('tbody'),row=el('tr');
          for(const h of heads){const cell=el('th');cell.scope='col';inline(cell,h);row.append(cell);}top.append(row);table.append(top,body);index++;
          while(lines[index+1]?.includes('|')&&cells(lines[index+1]).length===heads.length){const row=el('tr');for(const value of cells(lines[++index])){const cell=el('td');inline(cell,value);row.append(cell);}body.append(row);}
          wrap.append(table);container.append(wrap);continue;
        }
      }
      if(!line.trim()){flush();list=null;continue;}
      const math=line.trim().match(/^\$\$(.+)\$\$$|^\\\[(.+)\\\]$/);if(math){flush();list=null;displayMath(container,math[1]||math[2],line);continue;}
      const heading=line.match(/^#{1,5}\s+(.+)$/),bullet=line.match(/^\s*(?:([-*•])\s+|(\d+[.)])\s+|(\d+、)\s*)(.+)$/);
      if(heading){flush();list=null;const h=el('h3');inline(h,heading[1]);container.append(h);continue;}
      if(bullet){flush();const kind=bullet[1]?'ul':'ol';if(!list||list.localName!==kind){list=el(kind);container.append(list);}const li=el('li');inline(li,bullet[4]);list.append(li);continue;}
      list=null;paragraph.push(line);
    }flush();
  }
  function sources(result){
    const details=el('details',undefined,'rc-sources'),body=el('div',undefined,'rc-source-body');
    details.append(el('summary',t('sources')));let any=false;
    if(result.reference&&result.reference.trim()!==result.answer?.trim()){body.append(el('h4',t('manual')));const quote=el('div',undefined,'rc-prose');prose(quote,result.reference);body.append(quote);any=true;}
    const ul=el('ul');const sourcesSeen=new Set();
    for(const src of result.sources||[]){if(typeof src?.url!=='string'||!hasSource(src.url)||sourcesSeen.has(src.url))continue;sourcesSeen.add(src.url);
      const a=el('a',src.title||src.url);a.href=src.url;a.target='_blank';a.rel='noopener noreferrer';const li=el('li');li.append(a);ul.append(li);}
    const topics=new Set();for(const item of result.evidence||[]){if(item.title&&!topics.has(item.title)){topics.add(item.title);ul.append(el('li',item.title));}}
    if(ul.children.length){body.append(ul);any=true;}
    details.append(body);return any?details:null;
  }
  // Labels come only from the route registry, in the interface language. An id the registry does
  // not hold gets no button, so an id is never shown in place of a name.
  function routeLabel(id){const R=window.OryviaRoutes;return R&&typeof R.has==='function'&&R.has(id)?R.name(id,language()):null}
  function rememberReturn(point){
    returnPoint=point;
    try {
      if(point)sessionStorage.setItem(returnKey,JSON.stringify(point));
      else sessionStorage.removeItem(returnKey);
    }catch{}
  }
  function openFromChat(navigate,key=null){
    rememberReturn({turn:validTurnKey(key)?key:null});
    return navigate();
  }
  function openTuningBench(){
    window.OryviaGwasStudio?.openSettings?.();
    return goto('research-harness');
  }
  function syncReturnLink(){
    if(S.view===view||!returnPoint){
      returnLink?.remove();
      returnLink=null;
      return;
    }
    if(!returnLink){
      const app=document.querySelector('#app');
      if(!app)return;
      returnLink=el('a',undefined,'rc-return-link');
      returnLink.id='rc-return-link';
      returnLink.href=dedicated?'/assistant#research-chat':'/#research-chat';
      returnLink.dataset.noI18n='';
      returnLink.addEventListener('click',event=>{
        if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        goto(view);
      });
      app.before(returnLink);
    }
    returnLink.textContent='← '+t('backToChat');
  }
  // A closing line that only names the next step (in any of the seven languages) is dropped: the
  // buttons below carry their own heading, written by the page rather than by the model.
  const NEXT_LABEL=/^\s*(?:#{1,6}\s*)?(?:\*\*)?\s*(?:next steps?|下一步[驟骤]?|prochaine étape|étape suivante|siguiente paso|próximo paso|hurrengo urratsa|pas següent|pròxim pas)\s*[:：]?\s*(?:\*\*)?\s*$/i;
  function stripNextStep(text){const lines=String(text??'').replace(/\s+$/,'').split('\n');while(lines.length&&(!lines[lines.length-1].trim()||NEXT_LABEL.test(lines[lines.length-1])))lines.pop();return lines.join('\n')}
  function relatedMethods(result,key){
    const navigators=el('div',undefined,'rc-links'),seen=new Set();
    for(const a of result.actions||[]){
      if(a.id==='effect-transfer'&&!seen.has(a.id)){
        seen.add(a.id);const link=el('a',t('transfer'),'rc-link');
        const href=new URL('/effect_transfer.html',location.href);
        href.searchParams.set('lang',language());
        href.searchParams.set('from',dedicated?'assistant':'research-chat');
        href.hash='baselineForm';
        link.href=href.pathname+href.search+href.hash;
        link.addEventListener('click',()=>rememberReturn({turn:validTurnKey(key)?key:null}));
        navigators.append(link);continue;
      }
      if(!Object.hasOwn(views,a.id)||a.id===view||a.id==='guide')continue;
      const methods=(result.evidence||[]).filter(i=>topicMethods[i.id]);
      if(a.id==='method-library'&&methods.length&&window.OryviaMethodLibrary){
        for(const m of methods){if(seen.has(m.id))continue;seen.add(m.id);const b=action(t('open')+' · '+m.title,'rc-link',()=>openFromChat(()=>OryviaMethodLibrary.openMethod(topicMethods[m.id]),key));b.dataset.method=topicMethods[m.id];navigators.append(b);}
      }else if(!seen.has(a.id)){
        const label=routeLabel(a.id);if(!label)continue;
        const navigate=a.id==='research-harness'?openTuningBench:()=>goto(a.id);
        seen.add(a.id);navigators.append(action(label,'rc-link',()=>openFromChat(navigate,key)));
      }
    }
    if(!navigators.children.length)return null;
    navigators.prepend(el('p',t('nextStep'),'rc-next-head'));
    return navigators;
  }
  async function copyAnswer(b,answer){
    try {if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(answer);}else {
      const field=el('textarea');field.value=answer;field.className='rc-clipboard';document.body.append(field);field.select();
      const copied=document.execCommand('copy');field.remove();b.focus();if(!copied)throw Error();
    }b.textContent=t('copied');}catch{b.textContent=t('copyFail');}
  }
  // A choice is a button that asks at once; once a choice has been made from a turn, its options are disabled, not removed.
  function option(text,cls,fn){const b=action(text,cls,fn);b.dataset.choice='';return b;}
  const choiceMade=key=>!!key&&(active?.from===key||turns.some(turn=>turn.from===key));
  function syncChoices(){
    for(const node of document.querySelectorAll('#research-turns [data-turn-key]')){
      const chosen=choiceMade(node.dataset.turnKey);
      for(const button of node.querySelectorAll('[data-choice]'))button.disabled=chosen;
    }
  }
  // The fourth choice re-sends the question the user typed, on the general path, with the focus and the history of that turn.
  function generalChoice(item){
    const index=turns.findIndex(turn=>turn.key===item.key);
    ask(item.question,item.focus||'answer',true,{route:'general',from:item.key,priorTurns:index<0?[]:turns.slice(0,index)});
  }
  function turnNode(item,ongoing=false){
    const block=el('article',undefined,'rc-turn');block.tabIndex=-1;
    if(ongoing)block.dataset.pending='';else block.dataset.turnKey=item.key;
    const q=el('h2',item.question,'rc-question');q.setAttribute('aria-label',t('question')+' · '+item.question);block.append(q);
    const sourceLabel=item.result?.state==='calculated'?'calculatedResponse':['deepseek','harness'].includes(item.result?.origin)?'localResponse':item.result?.origin==='reference'?'manualResponse':'answer';
    const title=el('div',undefined,'rc-response-label');title.append(el('span','ORYVIA','rc-wordmark'),el('span',t(sourceLabel)));block.append(title);
    const answer=el('div',undefined,'rc-answer rc-prose');
    if(item.key)answer.id='rc-answer-'+item.key.replace(/[^A-Za-z0-9_-]/g,'_');
    if(languages.includes(item.locale))answer.lang=item.locale==='eu-BI'?'eu':item.locale;
    block.append(answer);
    if(ongoing){
      const status=el('div',t(active.stage),'rc-progress');status.setAttribute('role','status');block.append(status);prose(answer,active.partial);status.hidden=!!active.partial;return block;
    }
    const result=item.result;prose(answer,stripNextStep(result.answer));
    if(result.state==='no_source'){
      const candidates=result.manual_candidates||[];
      if(candidates.length){
        const list=el('section',undefined,'rc-candidates');list.append(el('h3',t('candidates')));
        for(const candidate of candidates){
          const entry=el('details'),summary=el('summary',candidate.title),body=el('div',undefined,'rc-prose');
          prose(body,candidate.answer);entry.append(summary,body);
          const citations=sources(candidate);if(citations)entry.append(citations);
          list.append(entry);
        }
        block.append(list);
      }
      const browse=el('a',t('browse'),'rc-link');
      browse.href='/#method-library';
      browse.addEventListener('click',e=>{e.preventDefault();openFromChat(()=>goto('method-library'),item.key);});
      block.append(browse);
    }
    let copyText=stripNextStep(result.answer);
    if(result.origin==='deepseek'&&(result.evidence||[]).some(item=>item.id==='sample_alignment')){
      const rule=el('aside',undefined,'rc-import-rule');
      rule.append(el('strong',t('idRuleLabel')),el('span',t('idRule')));
      answer.before(rule);
      copyText=t('idRuleLabel')+'\n'+t('idRule')+'\n\n'+copyText;
    }

    if(result.origin==='reference'&&['model_offline','generation_unavailable'].includes(result.state))block.append(el('p',t('fallback'),'rc-note'));
    const controls=el('div',undefined,'rc-turn-tools');
    if(result.answer){const b=action(t('copy'),'rc-text-button',()=>copyAnswer(b,copyText));controls.append(b);}
    if(result.state==='restarted'){
      block.append(el('p',t('restarted'),'rc-note'));
      controls.append(action(t('reload'),'rc-text-button',()=>location.reload()));
    }
    if(result.state==='stopped'||result.state==='interrupted'){
      block.append(el('p',t(result.state==='stopped'?'stopped':'error'),'rc-note'));
      const retry=action(t('retry'),'rc-text-button',()=>ask(item.question,item.focus||focus,true,{from:item.key}));
      retry.dataset.chatRetry='';controls.append(retry);
    }
    const remove=action(t('removeTurn'),'rc-text-button',()=>removeTurn(item.key));
    remove.dataset.chatRemove='';
    remove.setAttribute('aria-label',`${t('removeTurn')} · ${item.question.trim().slice(0,80)}`);
    controls.append(remove);
    const methods=relatedMethods(result,item.key);if(methods)block.append(methods);
    if(result.suggestions?.length||(result.state==='clarify'&&result.general_label)){
      // Follow-up questions after a greeting or "what can you do"; a clarify reply adds its fourth choice, "none of these".
      const next=el('div',undefined,'rc-suggestions');
      next.setAttribute('role','group');
      if(answer.id)next.setAttribute('aria-labelledby',answer.id);
      for(const s of result.suggestions||[])next.append(option(s,'rc-suggestion',()=>ask(s,'answer',false,{from:item.key})));
      if(result.state==='clarify'&&result.general_label)next.append(option(result.general_label,'rc-text-button rc-general-choice',()=>generalChoice(item)));
      block.append(next);
    }
    const details=sources(result),foot=el('div',undefined,'rc-answer-foot');
    if(details)foot.append(details);
    if(controls.children.length)foot.append(controls);
    if(foot.children.length)block.append(foot);
    return block;
  }
  function drawTurns(){
    const log=document.querySelector('#research-turns');if(!log)return;
    const composer=document.querySelector('#research-composer');
    const empty=!turns.length&&!active;
    const historyPicker=document.querySelector('[data-research-turn-picker]');
    if(historyPicker){
      const previous=historyPicker.value;
      historyPicker.replaceChildren(el('option',t('previous')));
      historyPicker.firstChild.value='';
      for(const turn of turns){
        const option=el('option',turn.question);
        option.value=turn.key;
        historyPicker.append(option);
      }
      historyPicker.value=previous;
      historyPicker.hidden=turns.length<2;
    }
    const jump=document.querySelector('[data-chat-jump]');if(jump)jump.hidden=turns.length+(active?1:0)<2;
    const page=log.closest('.rc-page');page?.classList.toggle('rc-empty-state',empty);
    const clear=page?.querySelector('[data-chat-clear]');if(clear)clear.hidden=empty&&!draft;
    const follow=page?.querySelector('[data-chat-follow]');if(follow)follow.hidden=empty;
    const label=composer?.querySelector('label[for="research-question"]');if(label)label.textContent=t(empty?'homeInput':'follow');
    if(empty){
      if(composer&&composer.nextElementSibling!==log)log.before(composer);
      if(!log.querySelector('.rc-empty')){
        const intro=el('div',undefined,'rc-empty'),choices=el('div',undefined,'rc-suggestions');
        intro.append(el('h2',t('empty')),choices);
        for(const sample of [t('hint'),t('sample'),t('rosterQuestion')])choices.append(action(sample,'rc-suggestion',()=>{
          const field=composer.querySelector('textarea');saveDraft(sample);field.value=sample;controlState();field.focus();
        }));
        log.replaceChildren(intro);
      }
      return;
    }
    if(composer&&log.nextElementSibling!==composer)composer.before(log);
    const desired=new Set(turns.map(item=>item.key));
    for(const child of Array.from(log.children))if(!desired.has(child.dataset.turnKey))child.remove();
    // Retain open references, selection and keyboard focus in completed replies.
    const existing=new Map(Array.from(log.children,child=>[child.dataset.turnKey,child]));
    let following=null;
    for(const item of [...turns].reverse()){
      const node=existing.get(item.key)||turnNode(item);
      if(node.parentNode!==log||node.nextElementSibling!==following)log.insertBefore(node,following);
      following=node;
    }
    if(active)log.append(turnNode(active,true));
    syncChoices();
  }
  function updateStream(){
    if(frame)return;
    frame=setTimeout(()=>{frame=0;if(!active)return;
      const current=document.querySelector('.rc-turn[data-pending]');if(!current)return;
      const output=current.querySelector('.rc-answer'),note=current.querySelector('.rc-progress');if(output.dataset.length!==String(active.partial.length)){
        prose(output,active.partial);output.dataset.length=String(active.partial.length);
      }
      note.textContent=t(active.stage);note.hidden=!!active.partial;
    },120);
  }
  function controlState(){for(const form of document.querySelectorAll('#home-research form,#research-composer')){
    const submit=form.querySelector('[type=submit]');
    submit.disabled=!!active||(form.id==='research-composer'&&!form.querySelector('textarea').value.trim());
    const stop=form.querySelector('[data-chat-stop]');if(stop)stop.hidden=!active;
  }
    for(const retry of document.querySelectorAll('[data-chat-retry]'))retry.disabled=!!active;
    const clear=document.querySelector('[data-chat-clear]');
    if(clear)clear.hidden=!turns.length&&!active&&!draft;
  }
  function finish(job,result){
    if(active!==job)return;
    const reading=document.activeElement?.matches('.rc-turn[data-pending]');
    storeTurn({question:job.question,focus:job.focus,locale:job.locale,result,...(job.from?{from:job.from}:{})},job);active=null;drawTurns();controlState();
    if(reading)document.querySelector('#research-turns .rc-turn:last-child')?.focus({preventScroll:true});
    const notice=document.querySelector('#research-chat [data-chat-notice]');if(notice)notice.textContent=t(result.state==='interrupted'?'error':result.state==='restarted'?'restarted':'complete');
  }
  function cancel(keep=true){
    const job=active;if(!job)return;active=null;job.controller.abort();send('cancel',{request_id:job.id}).catch(()=>{});
    if(keep)storeTurn({question:job.question,focus:job.focus,locale:job.locale,result:{state:'stopped',answer:job.partial},...(job.from?{from:job.from}:{})},job);
    drawTurns();controlState();
    if(keep){
      const notice=document.querySelector('[data-chat-notice]');if(notice)notice.textContent=t('stopped');
      document.querySelector('#research-question')?.focus({preventScroll:true});
    }
  }
  function send(path,body,signal){
    return (window.OryviaTransport?.fetch||fetch)('/api/research/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Workstation-Token':S.token||''},body:JSON.stringify(body),signal,cache:'no-store'});
  }
  // A restarted service rejects the old token with 403. Fetch the new token once and repeat the
  // request; if it is still refused, say that the workstation restarted instead of "interrupted".
  async function post(path,body,signal){
    let res=await send(path,body,signal);
    if(res.status===403){
      try{const boot=await (await fetch('/api/bootstrap',{cache:'no-store',signal})).json();if(boot?.token){S.token=boot.token;res=await send(path,body,signal);}}catch(error){if(error?.name==='AbortError')throw error;}
    }
    if(res.status===403)throw Object.assign(Error('restarted'),{restarted:true});
    return res;
  }
  function modelSettingsPanel(){
    const dialog=el('dialog',undefined,'rc-model-dialog');
    const heading=el('h2',t('modelSettings'));
    heading.id='rc-model-title';
    dialog.setAttribute('aria-labelledby',heading.id);
    const status=el('p',t('modelCheck'));
    status.setAttribute('role','status');
    const buttons=el('div',undefined,'rc-model-buttons');
    const close=action(t('closeSettings'),'button',()=>dialog.close());
    close.autofocus=true;
    const start=action(t('modelStart'),'button primary',async()=>{
      start.disabled=true;
      status.textContent=t('modelStarting');
      try{
        const reply=await post('start',{confirmed:true},polling.signal);
        if(!reply.ok)throw Error('model_start_failed');
        const result=await reply.json();
        if(result.state==='starting'){
          await checkStatus(true);
        }else if(result.state==='ready'){
          status.textContent=t('modelAvailable');
          start.hidden=true;
        }else{
          status.textContent=t('modelFailed');
        }
      }catch(error){
        if(error.name!=='AbortError')status.textContent=t('modelFailed');
      }finally{start.disabled=false;}
    });
    start.hidden=true;
    buttons.append(close,start);
    dialog.append(heading,status,buttons);
    let polling;
    const pause=()=>new Promise(resolve=>setTimeout(resolve,2000));
    async function checkStatus(starting=false){
      const {signal}=polling;
      for(let attempt=0;attempt<(starting?46:1);attempt++){
        if(signal.aborted)return;
        const response=await fetch('/api/research/status',{cache:'no-store',signal});
        if(!response.ok)throw Error('model_status_failed');
        const current=await response.json();
        if(current.ready){
          status.textContent=t('modelAvailable');
          start.hidden=true;
          return;
        }
        if(!starting){
          status.textContent=t(current.can_start?'modelPermission':'modelMissing');
          start.hidden=!current.can_start;
          return;
        }
        await pause();
      }
      status.textContent=t('modelFailed');
    }
    dialog.addEventListener('close',()=>polling?.abort());
    const open=action(t('modelSettings'),'rc-text-button',async()=>{
      polling=new AbortController();
      status.textContent=t('modelCheck');
      start.hidden=true;
      dialog.showModal();
      try{await checkStatus();}
      catch(error){if(error.name!=='AbortError')status.textContent=t('modelFailed');}
    });
    open.setAttribute('aria-haspopup','dialog');
    return {open,dialog};
  }
  // Answers written by the model are not sent back: an earlier wrong answer would otherwise be
  // copied into later ones. Manual extracts and local calculations are fixed text and stay.
  const modelWritten=result=>!(result?.origin==='reference'||result?.state==='calculated');
  function chatWorkspace(run){const base=window.OryviaGwasStudio?.summary?.()||null;if(!base&&!run)return undefined;return {...(base||{}),...(run?{run}:{})}}
  function recentHistory(list){
    return list.filter(a=>a.result.answer&&!['interrupted','stopped','restarted'].includes(a.result.state)).slice(-3);
  }
  function chatHistory(list){
    return recentHistory(list).map(a=>({question:a.question.slice(0,800),answer:modelWritten(a.result)?'':a.result.answer.slice(0,800)}));
  }
  async function ask(question,requestedFocus=focus,keepDraft=false,options={}){
    const entryView=S.view;
    const entryEpoch=epoch();
    await languageChange;
    if(active||!question.trim()||S.view!==entryView||entryEpoch!==epoch()||(options.from&&withdrawn(options.from)))return;
    const priorTurns=recentHistory(options.priorTurns||turns).filter(item=>!validTurnKey(item.key)||!withdrawn(item.key));
    const job={question:question.trim(),focus:['answer','inputs','example'].includes(requestedFocus)?requestedFocus:'answer',locale:language(),time:Date.now(),epoch:entryEpoch,id:crypto.randomUUID?.().replaceAll('-','')||Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),controller:new AbortController(),partial:'',stage:'retrieving',from:options.from||null,sourceKeys:new Set(priorTurns.map(item=>item.key).filter(validTurnKey))};
    if(job.from)job.sourceKeys.add(job.from);
    const history=chatHistory(priorTurns);
    // A run attached by "Explain this result" goes with this question only.
    const run=window.OryviaActiveRun||null;window.OryviaActiveRun=null;
    const data={question:job.question,previous:history.at(-1)?.question||'',history,mode:queryMode,focus:job.focus,locale:job.locale,request_id:job.id,workspace:chatWorkspace(run),...(options.route?{route:options.route}:{})};
    if(pendingDiagnostic&&S.view===view){
      data.diagnostic=pendingDiagnostic;
      delete data.workspace;
      data.previous='';
      data.history=[];
      job.sourceKeys.clear();
    }
    rememberDiagnostic(null);
    active=job;if(!keepDraft)saveDraft('');if(S.view!==view)goto(view);else {const field=document.querySelector('#research-composer textarea');if(field)field.value=draft;drawTurns();controlState();}
    const current=document.querySelector('.rc-turn[data-pending]');current?.focus({preventScroll:true});current?.scrollIntoView({block:'start'});
    try {
      if(data.mode==='harness'){
        const reply=await post('query',data,job.controller.signal);
        if(!reply.ok)throw Error('query_failed');
        finish(job,await reply.json());return;
      }
      let res=await post('stream',data,job.controller.signal);
      if([404,405,501].includes(res.status)){
        res=await post('query',data,job.controller.signal);if(!res.ok)throw Error();finish(job,await res.json());return;
      }
      if(!res.ok||!res.body)throw Error();
      const reader=res.body.getReader(),decoder=new TextDecoder();let carry='',doneEvent=false;
      function record(line){
        if(!line.trim()||active!==job)return;const event=JSON.parse(line);
        if(event.type==='progress'){if(['loading','retrieving','generating'].includes(event.stage))job.stage=event.stage;updateStream();}
        if(event.type==='delta'&&typeof event.text==='string'){job.partial+=event.text;job.stage='generating';updateStream();}
        if(event.type==='done'&&typeof event.result?.answer==='string'){doneEvent=true;finish(job,event.result);}
        if(event.type==='error')throw Error('stream_error');
      }
      try {
        while(active===job&&!doneEvent){const chunk=await reader.read();carry+=decoder.decode(chunk.value,{stream:!chunk.done});const lines=carry.split('\n');carry=lines.pop();for(const line of lines)record(line);if(chunk.done){if(carry)record(carry);break;}}
        if(!doneEvent&&active===job)throw Error('stream_ended');
      }finally{reader.releaseLock();}
    }catch(error){if(active===job)finish(job,{state:error?.restarted?'restarted':'interrupted',answer:job.partial});}
  }
  async function attachText(file,input,notice){
    if(!file)return;
    const generation=++attachmentGeneration;
    if(!/.(txt|md)$/i.test(file.name)){notice.textContent=t('analysisHint');return;}
    if(file.size>4800){notice.textContent=t('attachLimit');return;}
    try{
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()).trim();
      if(!input.isConnected||generation!==attachmentGeneration)return;
      const combined=[input.value.trim(),text].filter(Boolean).join('\n\n');
      if(!text){notice.textContent=t('attachEmpty');return;}
      if(combined.length>input.maxLength){notice.textContent=t('attachCombined');return;}
      input.value=combined;saveDraft(combined);controlState();input.focus();
      notice.textContent=file.name;
    }catch{if(generation===attachmentGeneration&&input.isConnected)notice.textContent=t('attachError')}
  }
  function noticeChat(key){
    const notice=document.querySelector('#research-chat [data-chat-storage-notice]');
    if(notice){notice.textContent=t(key);notice.hidden=false;}
  }
  function removeTurn(key){
    if(!validTurnKey(key))return;
    const offset=turns.findIndex(turn=>turn.key===key);
    if(offset<0)return;
    if(transientTurns.has(key)){
      transientTurns.delete(key);
    }else{
      try {
        localStorage.removeItem(key);
      }catch{noticeChat('deleteFailed');return;}
    }
    if(active?.sourceKeys?.has(key))cancel(false);
    restore();
    drawTurns();
    const remaining=document.querySelectorAll('#research-turns .rc-turn[data-turn-key]');
    (remaining[Math.min(offset,remaining.length-1)]||document.querySelector('#research-question'))?.focus({preventScroll:true});
    noticeChat('removedTurn');
  }
  function clearDraft(){
    attachmentGeneration++;
    saveDraft('');
    rememberDiagnostic(null);
    window.OryviaActiveRun=null;
    const field=document.querySelector('#research-question,#home-research-question');
    if(field)field.value='';
    const attachmentNotice=document.querySelector('.rc-attachment-status');
    if(attachmentNotice)attachmentNotice.textContent='';
    controlState();
  }
  function clearChat(){
    cancel(false);
    if(!erase()){noticeChat('deleteFailed');drawTurns();return;}
    clearDraft();
    drawTurns();
    document.querySelector('#research-question')?.focus();
    noticeChat('cleared');
  }
  function clearChatPanel(){
    const dialog=el('dialog',undefined,'rc-model-dialog');
    const heading=el('h2',t('clear'));
    heading.id='rc-clear-title';
    dialog.setAttribute('aria-labelledby',heading.id);
    const controls=el('div',undefined,'rc-model-buttons');
    const keep=action(t('keepChat'),'button',()=>dialog.close());
    keep.autofocus=true;
    const confirm=action(t('clear'),'button danger',()=>{dialog.close();clearChat();});
    confirm.dataset.chatClearConfirm='';
    controls.append(keep,confirm);
    dialog.append(heading,el('p',t('clearDetail')),controls);
    return dialog;
  }
  function render(){
    if(S.view!==view)return;
    const main=el('section',undefined,'rc-page');main.id='research-chat';main.dataset.noI18n='';
    const header=el('header',undefined,'rc-header');const back=el('a','← '+t('home'),'rc-back');back.href='#home';back.addEventListener('click',e=>{e.preventDefault();goto('home');});
    const clearPanel=clearChatPanel();
    const clear=action(t('clear'),'rc-text-button',()=>clearPanel.showModal());clear.dataset.chatClear='';
    clear.setAttribute('aria-haspopup','dialog');
    const jump=action(t('jump'),'rc-text-button',()=>{
      const last=document.querySelector('#research-turns .rc-turn:last-child');
      if(last){last.focus({preventScroll:true});last.scrollIntoView({block:'start'});}
    });jump.dataset.chatJump='';
    const follow=action(t('follow'),'rc-text-button',()=>{
      document.querySelector('#research-question')?.focus();
    });follow.dataset.chatFollow='';
    const modelSettings=modelSettingsPanel();
    const nav=el('div',undefined,'rc-chat-nav');nav.append(modelSettings.open,follow,jump,clear);
    if(dedicated){
      const picker=el('select');picker.dataset.researchTurnPicker='';picker.hidden=true;
      picker.setAttribute('aria-label',t('previous'));
      picker.onchange=()=>{
        const target=[...document.querySelectorAll('.rc-turn[data-turn-key]')].find(turn=>turn.dataset.turnKey===picker.value);
        if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
        picker.value='';
      };
      const lang=el('select');lang.setAttribute('aria-label',t('interfaceLanguage'));lang.dataset.researchLocale='';
      for(const [id,label] of window.OryviaI18n.languages){const option=el('option',label);option.value=id;lang.append(option);}
      lang.value=language();lang.onchange=()=>{
        languageChange=window.OryviaI18n.setLocale(lang.value).catch(error=>{
          lang.value=language();window.toast?.(error.message);
        });
      };
      nav.prepend(picker,lang);
    }
    header.append(...(dedicated?[back,nav]:[nav]));
    const masthead=el('div',undefined,'rc-masthead');
    const heading=el('h1',dedicated?t('assistant'):window.OryviaRoutes.name(view),'rc-title');
    masthead.append(...(dedicated?[header,heading]:[heading,header]));
    if(dedicated)document.title=t('assistant')+' · ORYVIA';
    const notice=el('span',undefined,'rc-sr-only');notice.dataset.chatNotice='';notice.setAttribute('role','status');
    const storageNotice=el('p',undefined,'rc-storage-notice');
    storageNotice.dataset.chatStorageNotice='';
    storageNotice.hidden=true;
    storageNotice.setAttribute('role','status');
    main.append(masthead,notice,storageNotice);
    const log=el('div',undefined,'rc-log');log.id='research-turns';main.append(log);
     const form=el('form',undefined,'rc-composer');form.id='research-composer';
    const label=el('label',t('follow'));label.htmlFor='research-question';const input=el('textarea');input.id=label.htmlFor;input.value=draft;input.maxLength=1200;input.rows=2;input.placeholder=t('contextHint');input.oninput=()=>{saveDraft(input.value);controlState();};
    input.onkeydown=e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();form.requestSubmit();}};
    const tools=el('div',undefined,'rc-compose-tools'),choice=el('label',undefined,'rc-focus');choice.append(el('span',t('focus')));const select=el('select');select.dataset.field='focus';
    for(const [id,key] of [['answer','general'],['inputs','inputs'],['example','example']]){const opt=el('option',t(key));opt.value=id;select.append(opt);}select.value=focus;select.onchange=()=>focus=select.value;choice.append(select);
    // One model: the local DeepSeek, called directly with a fixed reply schema. No switch is offered.
    queryMode='automatic';
    const attachment=el('input');attachment.type='file';attachment.accept='.txt,.md';attachment.hidden=true;
    const attached=el('small',undefined,'rc-attachment-status');attached.setAttribute('role','status');
    const attach=action(t('attach'),'rc-text-button',()=>attachment.click());
    const importData=action(t('importAnalysis'),'rc-text-button',()=>openFromChat(openTuningBench));
    importData.dataset.chatImport='';
    attachment.onchange=()=>{void attachText(attachment.files[0],input,attached);attachment.value=''};
    const sendActions=el('div',undefined,'rc-send-actions'),shortcut=el('kbd',/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ ↵':'Ctrl ↵','rc-shortcut');shortcut.setAttribute('aria-hidden','true');const stop=action(t('cancel'),'rc-text-button',()=>cancel());stop.dataset.chatStop='';const submit=el('button',t('send'),'rc-send');submit.type='submit';submit.title=t('keyboard').replace('Ctrl',shortcut.textContent.startsWith('⌘')?'⌘':'Ctrl');sendActions.append(shortcut,stop,submit);tools.append(choice,attach,importData,sendActions);
    form.append(label,input,attachment,attached,tools);main.append(form,modelSettings.dialog,clearPanel);form.onsubmit=e=>{e.preventDefault();ask(input.value);};document.querySelector('#app').replaceChildren(main);drawTurns();controlState();
  }
  function mountHome(){
    if(typeof S==='undefined'||S.view!=='home')return;
    const host=document.querySelector('.oryvia-home .ws-hero-copy');if(!host||host.querySelector('#home-research'))return;
    const section=el('section');section.id='home-research';section.dataset.noI18n='';
    const form=el('form'),row=el('div',undefined,'rc-home-row');const input=el('input');input.type='text';input.id='home-research-question';input.maxLength=1200;input.placeholder=t('homeInput');input.setAttribute('aria-label',t('homeInput'));input.value=draft;input.oninput=()=>saveDraft(input.value);
    const submit=el('button',t('ask'));submit.type='submit';row.append(input,submit);form.append(row);section.append(form);
    const separate=el('a',t('popout'),'rc-home-link');
    separate.href='/assistant';separate.target='_blank';separate.rel='noopener';
    section.append(separate);
    form.onsubmit=e=>{e.preventDefault();if(input.value.trim())ask(input.value);else goto(view);};host.append(section);controlState();
  }
  // Only registered workspace views participate in browser navigation. Hashes
  // belonging to sections, skip links and standalone tools retain their native behavior.
  let followingAddress=false;
  const priorGoto=goto;
  goto=function(id){
    const previous=S.view;
    if(previous===view&&id!==view&&!returnPoint)rememberReturn({turn:turns.at(-1)?.key||null});
    document.body.classList.toggle('rc-standalone',dedicated&&id===view);
    if(dedicated&&id!==view)document.title=originalTitle;
    const result=priorGoto.apply(this,arguments);
    if(!followingAddress&&previous!==id&&S.view===id&&Object.hasOwn(views,id)&&location.hash!=='#'+id){
      const url=new URL(location.href);
      url.hash=id;
      history.pushState(history.state,'',url);
    }
    syncReturnLink();
    if(previous!==view&&S.view===view&&returnPoint){
      const point=returnPoint;
      rememberReturn(null);
      setTimeout(()=>{
        if(S.view!==view||active)return;
        const turn=[...document.querySelectorAll('#research-turns [data-turn-key]')].find(node=>node.dataset.turnKey===point.turn);
        if(turn){turn.focus({preventScroll:true});turn.scrollIntoView({block:'start'});}
        else document.querySelector('#research-question')?.focus({preventScroll:true});
      },0);
    }
    return result;
  };
  function visitHash(){
    const id=location.hash.slice(1)||(dedicated?view:'home');
    if(!Object.hasOwn(views,id)||id===S.view)return;
    if((id==='results'&&!S.result)||(id==='run'&&!S.preview&&!S.job)||(id==='questions'&&!S.preview))return;
    followingAddress=true;
    try {goto(id);}finally{followingAddress=false;}
  }
  window.addEventListener('hashchange',visitHash);
  window.addEventListener('oryvia-language-changed',()=>{document.querySelector('#home-research')?.remove();mountHome();if(S.view===view)render();syncReturnLink();});
  new MutationObserver(mountHome).observe(document.querySelector('#app'),{childList:true,subtree:true});
  window.OryviaHomeResearch={render,openDiagnostic,focus(){goto(view);document.querySelector('#research-question')?.focus();},history:chatHistory,routeLabel,stripNextStep,nextStepLabel:()=>t('nextStep')};
  if(S.view===view)render();
  if(location.hash||dedicated)visitHash();
  mountHome();
  syncReturnLink();
})();
