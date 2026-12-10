'use strict';
(() => {
  const STORAGE_KEY = 'oryvia-scene-settings-v1';
  const DATABASE = 'oryvia-custom-background-v1';
  const STORE = 'assets';
  const ASSET_KEY = 'background';
  const SCHEMA = 'ORYVIA_SCENE_SETTINGS_V1';
  const MAX_FILE = 80 * 1024 * 1024;
  const reducedPreference = matchMedia('(prefers-reduced-motion: reduce)');
  const defaults = () => ({ scene: 'auto', motion: reducedPreference.matches ? 'reduced' : 'full', shade: .63, speed: 1, textScale: 1, reading: false, glow: true, particles: false, footage: false });
  const names = [['zh-Hans','简体中文'],['zh-Hant','繁體中文'],['en','English'],['fr','Français'],['es','Español'],['eu-BI','Bizkaiera'],['ca','Català']];
  const keys = ['title','kicker','intro','language','scene','auto','field','macro','custom','upload','uploadHint','localNote','noFile','currentFile','clear','clearDone','tooLarge','invalidMedia','saveFailed','loading','saved','motion','full','reduced','paused','shade','shadeHelp','speed','speedHelp','textScale','reading','readingHelp','glow','glowHelp','particles','particlesHelp','export','import','reset','resetDone','configHelp','invalidConfig','importDone','exportDone','close','noAsset','assetRestored','storageError','uploadBusy'];
  const words = {
    'zh-Hans': ['场景与阅读设置','显示偏好','更改立即生效。要在另一个浏览器使用相同设置，请导出显示偏好。','界面语言','背景场景','自动 · 随滚动切换','稻田 · 固定全景','水稻 · 固定近景','我的背景','选择图片或视频','图片或视频，最大 80 MB。','文件仅保存在此浏览器，不上传到计算服务。','尚未选择文件','当前文件','清除我的背景','自定义背景已清除。','文件超过 80 MB，请选择较小的文件。','无法读取此图片或视频，请选择浏览器支持的格式。','无法保存文件，请尝试较小的文件。','正在读取本地背景…','显示设置已保存。','动态效果','完整动效','减少动态','全部暂停','背景遮罩','提高遮罩强度可让文字更清晰。','视频速度','仅调整背景播放速度。','字号','阅读模式','分析页隐藏背景，并提高文字与面板对比度。','柔和光影','轻微的光线层次。','细粒子','微弱的漂浮粒子。','导出设置','导入设置','恢复默认','默认显示设置已恢复。','设置文件不包含自定义背景；在此浏览器保留或重新选择该文件。','配置文件无效，原有设置已保留。','显示设置已导入。','设置文件已导出。','关闭','请先选择一张图片或一段视频。','已恢复本地背景。','浏览器无法保存设置，本次仍可使用。','正在验证并保存背景…'],
    'zh-Hant': ['場景與閱讀設定','顯示偏好','變更立即生效。若要在另一個瀏覽器使用相同設定，請匯出顯示偏好。','介面語言','背景場景','自動 · 隨捲動切換','稻田 · 固定全景','水稻 · 固定近景','我的背景','選擇圖片或影片','圖片或影片，最大 80 MB。','檔案僅儲存在此瀏覽器，不上傳至計算服務。','尚未選擇檔案','目前檔案','清除我的背景','自訂背景已清除。','檔案超過 80 MB，請選擇較小的檔案。','無法讀取此圖片或影片，請選擇瀏覽器支援的格式。','無法儲存檔案，請嘗試較小的檔案。','正在讀取本機背景…','顯示設定已儲存。','動態效果','完整動效','減少動態','全部暫停','背景遮罩','提高遮罩強度可讓文字更清晰。','影片速度','僅調整背景播放速度。','字級','閱讀模式','分析頁隱藏背景，並提高文字與面板對比度。','柔和光影','輕微的光線層次。','細粒子','微弱的漂浮粒子。','匯出設定','匯入設定','恢復預設','預設顯示設定已恢復。','設定檔不包含自訂背景；在此瀏覽器保留或重新選擇該檔案。','設定檔無效，原有設定已保留。','顯示設定已匯入。','設定檔已匯出。','關閉','請先選擇圖片或影片。','已恢復本機背景。','瀏覽器無法儲存設定，本次仍可使用。','正在驗證並儲存背景…'],
    en: ['Scene and reading settings','Display preferences','Changes take effect immediately. Export your preferences to use them in another browser.','Interface language','Background scene','Automatic · follows scrolling','Rice field · fixed wide view','Rice · fixed close view','My background','Choose image or video','Image or video, up to 80 MB.','Files stay in this browser and are not uploaded to the computation service.','No file selected','Current file','Clear my background','Custom background cleared.','The file exceeds 80 MB. Choose a smaller file.','This image or video could not be read. Choose a browser-supported format.','The file could not be saved. Try a smaller file.','Loading local background…','Display settings saved.','Motion','Full motion','Reduced motion','Pause all','Background shade','Stronger shading makes text easier to read.','Video speed','Changes background playback speed only.','Text size','Reading mode','Hide the background on analysis pages and increase text and panel contrast.','Soft lighting','Subtle lighting variation.','Fine particles','Faint floating particles.','Export settings','Import settings','Restore defaults','Default display settings restored.','Settings files exclude custom backgrounds; keep the file in this browser or choose it again.','Invalid settings file. Existing preferences were retained.','Display settings imported.','Settings file exported.','Close','Choose an image or video first.','Local background restored.','This browser could not save preferences; they remain active for this session.','Validating and saving background…'],
    fr: ['Réglages de scène et de lecture','Préférences d’affichage','Les changements sont immédiats. Exportez vos préférences pour les utiliser dans un autre navigateur.','Langue de l’interface','Scène de fond','Automatique · selon le défilement','Rizière · vue large fixe','Riz · vue rapprochée fixe','Mon arrière-plan','Choisir une image ou une vidéo','Image ou vidéo, jusqu’à 80 MB.','Les fichiers restent dans ce navigateur, sans envoi au service de calcul.','Aucun fichier sélectionné','Fichier actuel','Effacer mon arrière-plan','Arrière-plan personnalisé effacé.','Le fichier dépasse 80 MB. Choisir un fichier plus petit.','Impossible de lire ce média. Choisir un format accepté par le navigateur.','Impossible d’enregistrer le fichier. Essayer un fichier plus petit.','Chargement de l’arrière-plan local…','Préférences enregistrées.','Animation','Animation complète','Animation réduite','Tout mettre en pause','Voile du fond','Un voile plus intense améliore la lisibilité.','Vitesse de la vidéo','Modifie uniquement la lecture du fond.','Taille du texte','Mode lecture','Masquer le fond des pages d’analyse et renforcer le contraste du texte et des panneaux.','Lumière douce','Variations lumineuses discrètes.','Particules fines','Particules flottantes discrètes.','Exporter les réglages','Importer les réglages','Rétablir les réglages initiaux','Réglages d’affichage initiaux rétablis.','Le fichier de réglages exclut le fond personnalisé ; le conserver dans ce navigateur ou le sélectionner à nouveau.','Fichier de réglages invalide. Les préférences existantes sont conservées.','Réglages importés.','Fichier de réglages exporté.','Fermer','Choisir d’abord une image ou une vidéo.','Arrière-plan local restauré.','Ce navigateur ne peut pas enregistrer les préférences ; elles restent actives pour cette session.','Validation et enregistrement du fond…'],
    es: ['Escena y lectura','Preferencias de visualización','Los cambios se aplican de inmediato. Exporta tus preferencias para usarlas en otro navegador.','Idioma de la interfaz','Escena de fondo','Automático · según el desplazamiento','Arrozal · vista amplia fija','Arroz · vista cercana fija','Mi fondo','Elegir imagen o vídeo','Imagen o vídeo de hasta 80 MB.','Los archivos permanecen en este navegador y no se envían al servicio de cálculo.','Ningún archivo seleccionado','Archivo actual','Borrar mi fondo','Fondo personalizado borrado.','El archivo supera 80 MB. Elegir uno más pequeño.','No se puede leer este medio. Elegir un formato compatible con el navegador.','No se pudo guardar. Probar un archivo más pequeño.','Cargando fondo local…','Preferencias guardadas.','Movimiento','Movimiento completo','Movimiento reducido','Pausar todo','Sombreado del fondo','Un sombreado más intenso mejora la lectura.','Velocidad del vídeo','Solo cambia la reproducción del fondo.','Tamaño del texto','Modo lectura','Ocultar el fondo en análisis y aumentar el contraste de texto y paneles.','Iluminación suave','Variaciones suaves de luz.','Partículas finas','Partículas flotantes tenues.','Exportar ajustes','Importar ajustes','Restaurar valores iniciales','Ajustes iniciales restaurados.','El archivo de ajustes no incluye el fondo personalizado; conservarlo en este navegador o elegirlo otra vez.','Archivo de ajustes inválido. Se conservan las preferencias actuales.','Ajustes importados.','Archivo de ajustes exportado.','Cerrar','Elegir primero una imagen o un vídeo.','Fondo local restaurado.','El navegador no puede guardar las preferencias; siguen activas en esta sesión.','Validando y guardando el fondo…'],
    ca: ['Escena i lectura','Preferències de visualització','Els canvis s’apliquen de seguida. Exporta les preferències per utilitzar-les en un altre navegador.','Llengua de la interfície','Escena de fons','Automàtic · segons el desplaçament','Arrossar · vista ampla fixa','Arròs · vista propera fixa','El meu fons','Tria una imatge o un vídeo','Imatge o vídeo de fins a 80 MB.','Els fitxers resten en aquest navegador i no s’envien al servei de càlcul.','Cap fitxer seleccionat','Fitxer actual','Esborra el meu fons','Fons personalitzat esborrat.','El fitxer supera 80 MB. Tria’n un de més petit.','No es pot llegir aquest mitjà. Tria un format compatible amb el navegador.','No s’ha pogut desar. Prova un fitxer més petit.','Carregant el fons local…','Preferències desades.','Moviment','Moviment complet','Moviment reduït','Pausa-ho tot','Ombrejat del fons','Un ombrejat més intens facilita la lectura.','Velocitat del vídeo','Només canvia la reproducció del fons.','Mida del text','Mode lectura','Amaga el fons a les anàlisis i augmenta el contrast del text i dels plafons.','Il·luminació suau','Variacions subtils de llum.','Partícules fines','Partícules flotants tènues.','Exporta els ajustos','Importa els ajustos','Restaura els valors inicials','Ajustos inicials restaurats.','El fitxer d’ajustos no inclou el fons personalitzat; conserva’l en aquest navegador o torna’l a triar.','Fitxer d’ajustos invàlid. Es conserven les preferències actuals.','Ajustos importats.','Fitxer d’ajustos exportat.','Tanca','Tria primer una imatge o un vídeo.','Fons local restaurat.','El navegador no pot desar les preferències; continuen actives durant aquesta sessió.','Validant i desant el fons…'],
    'eu-BI': ['Eszena eta irakurketa','Bistaratzeko ezarpenak','Aldaketak berehala aplikatzen dira. Esportatu hobespenak beste nabigatzaile batean erabilteko.','Interfazearen hizkuntza','Atzeko eszena','Automatikoa · korritzearen arabera','Arroz-soroa · ikuspegi zabal finkoa','Arroza · hurbileko ikuspegi finkoa','Nire atzeko planoa','Aukeratu irudi edo bideo bat','Irudi edo bideoa, gehienez 80 MB.','Fitxategiak arakatzaile honetan gordetzen dira; ez dira kalkulu-zerbitzura igoten.','Ez da fitxategirik aukeratu','Oraingo fitxategia','Ezabatu nire atzeko planoa','Atzeko plano pertsonalizatua ezabatu da.','Fitxategiak 80 MB gainditzen dau. Aukeratu txikiago bat.','Ezin da irudi edo bideo hau irakurri. Aukeratu arakatzaileak onartutako formatua.','Ezin da fitxategia gorde. Saiatu txikiago bategaz.','Tokiko atzeko planoa kargatzen…','Ezarpenak gordeta.','Mugimendua','Mugimendu osoa','Mugimendu gitxiago','Dena pausau','Atzeko planoaren iluntzea','Iluntze handiagoak testua irakurtzea errazten dau.','Bideoaren abiadura','Atzeko bideoaren abiadura bakarrik aldatzen dau.','Testuaren tamaina','Irakurketa modua','Ezkutatu analisi-orrietako atzeko planoa eta handitu testuaren eta panelen kontrastea.','Argi leuna','Argi-aldaketa txikiak.','Partikula finak','Partikula mugikor ahulak.','Esportau ezarpenak','Inportau ezarpenak','Berrezarri hasierako balioak','Hasierako ezarpenak berrezarri dira.','Ezarpen-fitxategiak ez dau atzeko planoa jasoten; gorde arakatzaile honetan edo aukeratu barriro.','Ezarpen-fitxategi baliobakoa. Lehengo ezarpenak gorde dira.','Ezarpenak inportau dira.','Ezarpen-fitxategia esportau da.','Itxi','Aukeratu lehenengo irudi edo bideo bat.','Tokiko atzeko planoa berreskuratu da.','Arakatzaileak ezin dau ezarpenik gorde; saio honetan aktibo jarraitzen dabe.','Atzeko planoa egiaztatzen eta gordetzen…']
  };
  const dictionary = Object.fromEntries(Object.entries(words).map(([locale, values]) => [locale, Object.fromEntries(keys.map((key, i) => [key, values[i] || words.en[i]]))]));
  const groupLabels = {
    'zh-Hans':['阅读与界面','场景与播放'], 'zh-Hant':['閱讀與介面','場景與播放'],
    en:['Reading and interface','Scene and playback'], fr:['Lecture et interface','Scène et lecture vidéo'],
    es:['Lectura e interfaz','Escena y reproducción'], 'eu-BI':['Irakurketa eta interfazea','Eszena eta erreprodukzinoa'],
    ca:['Lectura i interfície','Escena i reproducció']
  };
  for (const [language, [readingGroup, sceneGroup]] of Object.entries(groupLabels)) {
    Object.assign(dictionary[language], {readingGroup, sceneGroup});
  }
  const sceneLabels = {
    'zh-Hans':['稻穗','田间试验','叶脉','播放本地背景影片'],
    'zh-Hant':['稻穗','田間試驗','葉脈','播放本機背景影片'],
    en:['Rice panicle','Field plots','Leaf veins','Play local background footage'],
    fr:['Panicule de riz','Parcelles d’essai','Nervures de la feuille','Lire les vidéos de fond locales'],
    es:['Panícula de arroz','Parcelas de ensayo','Nervaduras de la hoja','Reproducir vídeos de fondo locales'],
    'eu-BI':['Arroz-panikula','Saiakuntza-lursailak','Hosto-zainak','Erreproduzidu tokiko atzeko bideoak'],
    ca:['Panícula d’arròs','Parcel·les d’assaig','Nervis de la fulla','Reprodueix els vídeos de fons locals']
  };
  for (const [language, [photo,field,macro,footage]] of Object.entries(sceneLabels)) {
    Object.assign(dictionary[language], {photo,field,macro,footage});
  }
  const locale = () => window.OryviaI18n?.locale || document.documentElement.dataset.locale || 'zh-Hans';
  const text = key => (dictionary[locale()] || dictionary.en)[key] || key;
  const clone = value => ({ ...value });
  let state = defaults(), asset = null, dbPromise = null, fileTask = 0, importing = false, uploading = false;
  let panel = null, notification = null, opener = null, initialized = false;
  const allowed = ['scene','motion','shade','speed','textScale','reading','glow','particles','footage'];

  function validate(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('invalidConfig');
    if (Object.keys(value).some(key => !allowed.includes(key))) throw Error('invalidConfig');
    const result = defaults();
    for (const key of allowed) if (Object.hasOwn(value, key)) result[key] = value[key];
    if (!['auto','photo','field','macro','custom'].includes(result.scene) || !['full','reduced','paused'].includes(result.motion)) throw Error('invalidConfig');
    for (const [key, min, max] of [['shade',.45,.85],['speed',.5,1.25]]) if (typeof result[key] !== 'number' || !Number.isFinite(result[key]) || result[key] < min || result[key] > max) throw Error('invalidConfig');
    if (![1,1.1,1.2].includes(result.textScale)) throw Error('invalidConfig');
    for (const key of ['reading','glow','particles','footage']) if (typeof result[key] !== 'boolean') throw Error('invalidConfig');
    result.shade = Math.round(result.shade * 100) / 100;
    result.speed = Math.round(result.speed * 100) / 100;
    return result;
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) state = validate(JSON.parse(stored));
  } catch (_) { state = defaults(); }

  function database() {
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      let request;
      try { request = indexedDB.open(DATABASE, 1); } catch (error) { reject(error); return; }
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
      request.onsuccess = () => { const db = request.result; db.onversionchange = () => { db.close(); dbPromise = null; }; resolve(db); };
      request.onerror = () => { dbPromise = null; reject(request.error); };
      request.onblocked = () => { dbPromise = null; reject(Error('saveFailed')); };
    });
    return dbPromise;
  }
  async function assetStore(action, value) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE, action === 'get' ? 'readonly' : 'readwrite');
      const store = transaction.objectStore(STORE);
      const request = action === 'put' ? store.put(value, ASSET_KEY) : action === 'delete' ? store.delete(ASSET_KEY) : store.get(ASSET_KEY);
      let result;
      request.onsuccess = () => { result = request.result; };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => reject(transaction.error || request.error);
      transaction.onabort = () => reject(transaction.error || Error('saveFailed'));
    });
  }

  function notify(key, kind = 'success') {
    notification = { key, kind };
    const node = panel?.querySelector('#oryviaSettingsStatus');
    if (node) { node.dataset.kind = kind; node.className = 'settings-status notice notice--' + ({error: 'error', success: 'success'}[kind] || 'info'); node.textContent = text(key); }
  }
  function apply({ persist = true } = {}) {
    const body = document.body;
    if (body) {
      body.dataset.readingMode = String(state.reading);
      body.dataset.oryviaMotion = state.motion;
      body.dataset.oryviaTextScale = String(Math.round(state.textScale * 100));
      body.style.setProperty('--oryvia-text-scale', String(state.textScale));
      body.style.setProperty('--oryvia-shade', String(state.shade));
    }
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
      catch (_) { notify('storageError', 'error'); }
    }
    window.OryviaScene?.configure?.({ ...state, customAsset: asset?.blob || null, paused: state.motion === 'paused' });
    window.dispatchEvent(new CustomEvent('oryvia-settings-changed', { detail: clone(state) }));
    refreshControls();
  }
  function format(value, digits = 0) {
    try { return new Intl.NumberFormat(document.documentElement.lang || 'en', { maximumFractionDigits: digits }).format(value); }
    catch (_) { return String(value); }
  }
  function refreshControls() {
    if (!panel) return;
    for (const key of allowed) {
      const input = panel.querySelector(`[data-setting="${key}"]`);
      if (!input) continue;
      if (input.type === 'checkbox') input.checked = state[key];
      else input.value = String(state[key]);
    }
    const shade = panel.querySelector('#oryviaShadeValue'), speed = panel.querySelector('#oryviaSpeedValue');
    if (shade) shade.textContent = format(state.shade * 100) + '%';
    if (speed) speed.textContent = format(state.speed, 2) + '×';
    panel.querySelector('[data-setting="shade"]')?.setAttribute('aria-valuetext', format(state.shade * 100) + '%');
    panel.querySelector('[data-setting="speed"]')?.setAttribute('aria-valuetext', format(state.speed, 2) + '×');
    const fileName = panel.querySelector('#oryviaAssetName');
    if (fileName) fileName.textContent = asset ? `${text('currentFile')}: ${asset.name} · ${format(asset.size / 1024 / 1024, 1)} MB` : text('noFile');
    const clearButton = panel.querySelector('[data-settings-action="clear"]');
    if (clearButton) clearButton.disabled = !asset || uploading;
    const uploadInput = panel.querySelector('#oryviaBackgroundFile');
    if (uploadInput) uploadInput.disabled = uploading;
    const uploadButton = panel.querySelector('[data-settings-action="upload"]');
    if (uploadButton) uploadButton.disabled = uploading;
    const importButton = panel.querySelector('[data-settings-action="import"]');
    if (importButton) importButton.disabled = importing || uploading;
    const resetButton = panel.querySelector('[data-settings-action="reset"]');
    if (resetButton) resetButton.disabled = importing || uploading;
    const language = panel.querySelector('#oryviaSettingsLanguage');
    if (language) language.value = locale();
  }
  function refreshLabels() {
    if (!panel || !document.querySelector('#dialog')?.open) return;
    document.querySelector('#dialogTitle').textContent = text('title');
    document.querySelector('#dialogKicker').textContent = text('kicker');
    document.querySelector('#closeDialog').setAttribute('aria-label', text('close'));
    panel.querySelectorAll('[data-settings-label]').forEach(node => { node.textContent = text(node.dataset.settingsLabel); });
    if (notification) notify(notification.key, notification.kind);
    refreshControls();
  }
  function update(key, value) {
    try { state = validate({ ...state, [key]: value }); apply(); }
    catch (_) { notify('invalidConfig', 'error'); }
  }

  async function readable(blob) {
    const url = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        const media = blob.type.startsWith('image/') ? new Image() : document.createElement('video');
        const timer = setTimeout(() => finish(false), 12000);
        let done = false;
        function finish(ok) {
          if (done) return; done = true; clearTimeout(timer);
          media.onload = media.onerror = media.onloadedmetadata = null;
          if (media.tagName === 'VIDEO') { media.removeAttribute('src'); media.load(); }
          ok ? resolve() : reject(Error('invalidMedia'));
        }
        media.onerror = () => finish(false);
        if (media.tagName === 'IMG') media.onload = () => finish(media.naturalWidth > 0 && media.naturalHeight > 0);
        else { media.preload = 'metadata'; media.muted = true; media.onloadedmetadata = () => finish(media.videoWidth > 0 && media.videoHeight > 0); }
        media.src = url;
      });
    } finally { URL.revokeObjectURL(url); }
  }
  async function chooseBackground(file) {
    if (!file) return;
    if (file.size > MAX_FILE) { notify('tooLarge', 'error'); return; }
    if (!file.size || !/^(image|video)\//.test(file.type)) { notify('invalidMedia', 'error'); return; }
    const task = ++fileTask;
    uploading = true; notify('uploadBusy', 'progress'); refreshControls();
    try {
      await readable(file);
      if (task !== fileTask) return;
      const next = { blob: file, name: file.name || 'background', size: file.size, type: file.type, savedAt: Date.now() };
      await assetStore('put', next);
      if (task !== fileTask) return;
      asset = next; state = validate({ ...state, scene: 'custom' });
      apply(); notify('saved');
    } catch (error) { if (task === fileTask) notify(error.message === 'invalidMedia' ? 'invalidMedia' : 'saveFailed', 'error'); }
    finally { if (task === fileTask) { uploading = false; refreshControls(); } }
  }
  async function clearBackground() {
    if (uploading) return;
    try {
      await assetStore('delete'); asset = null;
      if (state.scene === 'custom') state = validate({ ...state, scene: 'auto' });
      apply(); notify('clearDone');
      const fileInput = panel?.querySelector('#oryviaBackgroundFile');
      if (fileInput) fileInput.value = '';
    } catch (_) { notify('saveFailed', 'error'); }
  }
  function exportSettings() {
    const blob = new Blob([JSON.stringify({ schema: SCHEMA, version: 1, settings: clone(state) }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = 'oryvia-display-settings.json'; link.hidden = true; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); notify('exportDone');
  }
  async function importSettings(file) {
    if (!file) return;
    importing = true; refreshControls();
    try {
      if (!file.size || file.size > 65536) throw Error('invalidConfig');
      const data = JSON.parse(await file.text());
      if (!data || data.schema !== SCHEMA || data.version !== 1 || Object.keys(data).some(key => !['schema','version','settings'].includes(key))) throw Error('invalidConfig');
      const next = validate(data.settings);
      state = next; apply(); notify('importDone');
      if (state.scene === 'custom' && !asset) notify('noAsset', 'info');
    } catch (_) { notify('invalidConfig', 'error'); }
    finally { importing = false; refreshControls(); const input = panel?.querySelector('#oryviaSettingsImport'); if (input) input.value = ''; }
  }
  function reset() { state = defaults(); apply(); notify('resetDone'); }
  function option(value, key) { return `<option value="${value}" data-settings-label="${key}"></option>`; }
  function open() {
    const dialog = document.querySelector('#dialog'), body = document.querySelector('#dialogBody');
    if (!dialog || !body) return false;
    opener = document.activeElement;
    dialog.dataset.oryviaSettings = 'true'; dialog.setAttribute('data-no-i18n', '');
    dialog.setAttribute('aria-labelledby', 'dialogTitle');
    dialog.setAttribute('aria-describedby', 'oryviaSettingsIntro');
    body.innerHTML = `<div class="oryvia-settings" id="oryviaSettingsPanel">
      <p class="settings-intro" id="oryviaSettingsIntro" data-settings-label="intro"></p>
      <div class="settings-grid">
        <fieldset class="settings-group">
          <legend data-settings-label="readingGroup"></legend>
          <label class="settings-control"><span data-settings-label="language"></span><select id="oryviaSettingsLanguage">${names.map(([id,name]) => `<option value="${id}">${name}</option>`).join('')}</select></label>
          <label class="settings-control"><span data-settings-label="textScale"></span><select data-setting="textScale"><option value="1">100%</option><option value="1.1">110%</option><option value="1.2">120%</option></select></label>
          <label class="settings-control"><span data-settings-label="motion"></span><select data-setting="motion">${option('full','full')}${option('reduced','reduced')}${option('paused','paused')}</select></label>
        </fieldset>
        <fieldset class="settings-group">
          <legend data-settings-label="sceneGroup"></legend>
          <label class="settings-control"><span data-settings-label="scene"></span><select data-setting="scene">${option('auto','auto')}${option('photo','photo')}${option('field','field')}${option('macro','macro')}${option('custom','custom')}</select></label>
          <label class="settings-control settings-range"><span class="settings-range-heading"><span data-settings-label="shade"></span><output id="oryviaShadeValue" for="oryviaShade"></output></span><input id="oryviaShade" type="range" min=".45" max=".85" step=".01" data-setting="shade" aria-describedby="oryviaShadeHelp"><small id="oryviaShadeHelp" data-settings-label="shadeHelp"></small></label>
          <label class="settings-control settings-range"><span class="settings-range-heading"><span data-settings-label="speed"></span><output id="oryviaSpeedValue" for="oryviaSpeed"></output></span><input id="oryviaSpeed" type="range" min=".5" max="1.25" step=".01" data-setting="speed" aria-describedby="oryviaSpeedHelp"><small id="oryviaSpeedHelp" data-settings-label="speedHelp"></small></label>
        </fieldset>
      </div>
      <div class="settings-switches">
        <label class="settings-switch"><input type="checkbox" data-setting="footage"><span><strong data-settings-label="footage"></strong></span></label>
        <label class="settings-switch"><input type="checkbox" data-setting="reading"><span><strong data-settings-label="reading"></strong><small data-settings-label="readingHelp"></small></span></label>
        <label class="settings-switch"><input type="checkbox" data-setting="glow"><span><strong data-settings-label="glow"></strong><small data-settings-label="glowHelp"></small></span></label>
        <label class="settings-switch"><input type="checkbox" data-setting="particles"><span><strong data-settings-label="particles"></strong><small data-settings-label="particlesHelp"></small></span></label>
      </div>
      <section class="settings-upload" aria-labelledby="oryviaUploadHeading">
        <h3 id="oryviaUploadHeading" data-settings-label="custom"></h3>
        <p data-settings-label="uploadHint"></p><p class="settings-local-note" data-settings-label="localNote"></p>
        <p class="settings-file-name" id="oryviaAssetName"></p>
        <div class="settings-actions"><button type="button" class="button" data-settings-action="upload" data-settings-label="upload"></button><button type="button" class="button" data-settings-action="clear" data-settings-label="clear"></button></div>
        <input id="oryviaBackgroundFile" type="file" accept="image/*,video/*" hidden>
      </section>
      <p id="oryviaSettingsStatus" class="settings-status" role="status" aria-live="polite" aria-atomic="true"></p>
      <div class="settings-actions settings-bottom"><button type="button" class="button" data-settings-action="export" data-settings-label="export"></button><button type="button" class="button" data-settings-action="import" data-settings-label="import"></button><button type="button" class="button settings-reset" data-settings-action="reset" data-settings-label="reset"></button></div>
      <p class="settings-config-note" data-settings-label="configHelp"></p>
      <input id="oryviaSettingsImport" type="file" accept="application/json,.json" hidden>
    </div>`;
    panel = body.querySelector('#oryviaSettingsPanel'); notification = null; window.OryviaNetworkPolicy?.mount(panel);
    panel.addEventListener('input', event => {
      const input = event.target;
      if (!input.dataset.setting) return;
      const key = input.dataset.setting;
      if (input.type === 'range') update(key, Number(input.value));
    });
    panel.addEventListener('change', event => {
      const input = event.target;
      if (input.id === 'oryviaBackgroundFile') { chooseBackground(input.files?.[0]); return; }
      if (input.id === 'oryviaSettingsImport') { importSettings(input.files?.[0]); return; }
      if (input.id === 'oryviaSettingsLanguage') {
        window.OryviaI18n?.setLocale(input.value).catch(() => refreshControls()); return;
      }
      if (!input.dataset.setting || input.type === 'range') return;
      const key = input.dataset.setting;
      update(key, input.type === 'checkbox' ? input.checked : key === 'textScale' ? Number(input.value) : input.value);
      if (key === 'scene' && state.scene === 'custom' && !asset) notify('noAsset', 'info');
    });
    panel.addEventListener('click', event => {
      const button = event.target.closest('[data-settings-action]'); if (!button) return;
      const action = button.dataset.settingsAction;
      if (action === 'upload') panel.querySelector('#oryviaBackgroundFile').click();
      else if (action === 'import') panel.querySelector('#oryviaSettingsImport').click();
      else if (action === 'clear') clearBackground();
      else if (action === 'export') exportSettings();
      else if (action === 'reset') reset();
    });
    if (!dialog.open) dialog.showModal();
    refreshLabels();
    if (!initialized) notify('loading', 'progress');
    dialog.scrollTop = 0; body.scrollTop = 0;
    panel.querySelector('[data-setting="scene"]').focus({ preventScroll: true });
    return true;
  }
  const dialog = document.querySelector('#dialog');
  dialog?.addEventListener('close', () => {
    if (dialog.dataset.oryviaSettings !== 'true') return;
    delete dialog.dataset.oryviaSettings; dialog.removeAttribute('data-no-i18n'); panel = null;
    dialog.removeAttribute('aria-describedby');
    if (opener?.isConnected) opener.focus(); opener = null;
  });
  window.addEventListener('oryvia-language-changed', refreshLabels);
  window.addEventListener('oryvia-scene-ready', () => apply({ persist: false }));
  reducedPreference.addEventListener('change', () => { if (!localStorage.getItem(STORAGE_KEY)) { state = defaults(); apply({ persist: false }); } });
  window.OryviaSettings = { open, getState: () => clone(state), getAsset: () => asset?.blob || null, reset };
  apply({ persist: false });
  assetStore('get').then(saved => {
    if (!fileTask && saved?.blob instanceof Blob && saved.blob.size > 0 && saved.blob.size <= MAX_FILE && /^(image|video)\//.test(saved.blob.type)) {
      asset = saved; apply({ persist: false }); if (panel) notify('assetRestored');
    }
  }).catch(() => { if (state.scene === 'custom') notify('saveFailed', 'error'); }).finally(() => { initialized = true; if (notification?.key === 'loading') { notification = null; if (panel) { const s = panel.querySelector('#oryviaSettingsStatus'); s.className = 'settings-status'; s.textContent = ''; } } refreshControls(); });
})();
