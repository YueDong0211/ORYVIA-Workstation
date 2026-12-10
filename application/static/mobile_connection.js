'use strict';
(() => {
  const keys = ['title','kicker','intro','enable','disable','refresh','off','on','address','code','copyLink','copyCode','copied','copyFailed','computing','steps','step1','step2','step3','network','devices','close','loading','failed','busy','privacy','codeHint'];
  const words = {
    'zh-Hans': ['手机连接','电脑与手机','在同一 Wi-Fi 下，用手机查看结果、调整设置和提交分析。','启用手机访问','关闭手机访问','刷新连接信息','手机访问未启用','手机访问已启用','手机访问地址','配对码','复制地址','复制配对码','已复制。','请长按选中内容并复制。','计算由这台电脑完成；使用期间请保持电脑和工作站运行。支持 iPhone Safari 与 Android 浏览器。','连接步骤','电脑与手机连接同一 Wi-Fi。','启用手机访问，将下面的地址输入手机浏览器。','在手机页面输入配对码，进入工作站。','尚未找到可用的局域网地址。请连接 Wi-Fi 或局域网后刷新。','已连接设备','关闭','正在读取连接信息…','无法读取连接信息，请重试。','正在更新连接…','配对后的设备可访问此工作站的数据和分析功能。关闭手机访问会结束这些连接。','配对码仅在本次手机访问开启期间有效。'],
    'zh-Hant': ['手機連線','電腦與手機','在同一 Wi-Fi 下，以手機查看結果、調整設定及提交分析。','啟用手機存取','關閉手機存取','重新整理連線資訊','手機存取未啟用','手機存取已啟用','手機存取網址','配對碼','複製網址','複製配對碼','已複製。','請長按選取內容並複製。','計算由這部電腦完成；使用期間請保持電腦與工作站運行。支援 iPhone Safari 與 Android 瀏覽器。','連線步驟','電腦與手機連接同一 Wi-Fi。','啟用手機存取，在手機瀏覽器輸入下方網址。','在手機頁面輸入配對碼，進入工作站。','尚未找到可用的區域網路網址。請連接 Wi-Fi 或區域網路後重新整理。','已連線裝置','關閉','正在讀取連線資訊…','無法讀取連線資訊，請重試。','正在更新連線…','配對後的裝置可存取此工作站的資料與分析功能。關閉手機存取會結束這些連線。','配對碼僅在本次手機存取啟用期間有效。'],
    en: ['Phone connection','Computer and phone','Use a phone on the same Wi-Fi to inspect results, adjust settings and submit analyses.','Enable phone access','Disable phone access','Refresh connection details','Phone access is off','Phone access is on','Phone address','Pairing code','Copy address','Copy code','Copied.','Select and copy the text.','This computer performs the calculations. Keep the computer and workstation running. Supports iPhone Safari and Android browsers.','Connect your phone','Connect the computer and phone to the same Wi-Fi.','Enable phone access and enter the address below in the phone browser.','Enter the pairing code on the phone to open the workstation.','No local network address was found. Connect to Wi-Fi or a local network, then refresh.','Connected devices','Close','Reading connection details…','Connection details could not be read. Try again.','Updating connection…','Paired devices can access this workstation’s data and analysis functions. Disabling phone access ends those connections.','The code is valid only while this phone access session is enabled.'],
    fr: ['Connexion du téléphone','Ordinateur et téléphone','Consulter les résultats, régler les paramètres et soumettre des analyses depuis un téléphone sur le même Wi-Fi.','Activer l’accès mobile','Désactiver l’accès mobile','Actualiser la connexion','Accès mobile désactivé','Accès mobile activé','Adresse pour le téléphone','Code d’association','Copier l’adresse','Copier le code','Copié.','Sélectionner et copier le texte.','Cet ordinateur effectue les calculs. Maintenir l’ordinateur et l’application ouverts. Compatible avec Safari sur iPhone et les navigateurs Android.','Connexion','Connecter l’ordinateur et le téléphone au même Wi-Fi.','Activer l’accès mobile et saisir l’adresse ci-dessous dans le navigateur du téléphone.','Saisir le code sur le téléphone pour ouvrir l’espace de travail.','Aucune adresse réseau locale trouvée. Se connecter au Wi-Fi ou au réseau local, puis actualiser.','Appareils connectés','Fermer','Lecture des informations de connexion…','Impossible de lire les informations de connexion. Réessayer.','Mise à jour de la connexion…','Les appareils associés peuvent accéder aux données et aux fonctions d’analyse de cet espace. Désactiver l’accès mobile met fin à ces connexions.','Le code reste valide pendant cette session d’accès mobile.'],
    es: ['Conexión del teléfono','Ordenador y teléfono','Consultar resultados, ajustar parámetros y enviar análisis desde un teléfono en la misma red Wi-Fi.','Activar acceso móvil','Desactivar acceso móvil','Actualizar conexión','Acceso móvil desactivado','Acceso móvil activado','Dirección para el teléfono','Código de vinculación','Copiar dirección','Copiar código','Copiado.','Seleccionar y copiar el texto.','Este ordenador realiza los cálculos. Mantener el ordenador y la aplicación en funcionamiento. Compatible con Safari en iPhone y navegadores Android.','Conectar el teléfono','Conectar el ordenador y el teléfono a la misma red Wi-Fi.','Activar el acceso móvil e introducir la dirección siguiente en el navegador del teléfono.','Introducir el código en el teléfono para abrir el entorno de trabajo.','No se encontró una dirección de red local. Conectarse a Wi-Fi o a una red local y actualizar.','Dispositivos conectados','Cerrar','Leyendo los datos de conexión…','No se pudieron leer los datos de conexión. Intentarlo de nuevo.','Actualizando la conexión…','Los dispositivos vinculados pueden acceder a los datos y funciones de análisis de este entorno. Desactivar el acceso móvil cierra esas conexiones.','El código es válido mientras esta sesión de acceso móvil esté activa.'],
    'eu-BI': ['Telefonoaren konexinoa','Ordenagailua eta telefonoa','Wi-Fi sare berean, erabili telefonoa emaitzak ikusteko, ezarpenak aldatzeko eta analisiak bidaltzeko.','Gaitu telefonoaren sarbidea','Desgaitu telefonoaren sarbidea','Eguneratu konexinoa','Telefonoaren sarbidea desgaituta dago','Telefonoaren sarbidea gaituta dago','Telefonoarentzako helbidea','Parekatzeko kodea','Kopiatu helbidea','Kopiatu kodea','Kopiatuta.','Aukeratu eta kopiatu testua.','Ordenagailu honek egiten ditu kalkuluak. Mantendu ordenagailua eta aplikazinoa martxan. iPhoneko Safari eta Androideko arakatzaileak erabil daitekez.','Konektatu telefonoa','Konektatu ordenagailua eta telefonoa Wi-Fi sare berera.','Gaitu telefonoaren sarbidea eta sartu beheko helbidea telefonoaren arakatzailean.','Sartu parekatzeko kodea telefonoan, laneremua zabaltzeko.','Ez da tokiko sareko helbiderik aurkitu. Konektatu Wi-Fi edo tokiko sarera eta eguneratu.','Konektatutako gailuak','Itxi','Konexinoaren datuak irakurtzen…','Ezin izan dira konexinoaren datuak irakurri. Saiatu barriro.','Konexinoa eguneratzen…','Parekatutako gailuek laneremuko datuak eta analisi-funtzinoak erabil daikiez. Sarbidea desgaitzeak konexino horreek amaitzen ditu.','Kodeak telefonoaren sarbide-saio hau gaituta dagoan bitartean balio dau.'],
    ca: ['Connexió del telèfon','Ordinador i telèfon','Consulta resultats, ajusta paràmetres i envia anàlisis des d’un telèfon a la mateixa xarxa Wi-Fi.','Activa l’accés mòbil','Desactiva l’accés mòbil','Actualitza la connexió','Accés mòbil desactivat','Accés mòbil activat','Adreça per al telèfon','Codi de vinculació','Copia l’adreça','Copia el codi','Copiat.','Selecciona i copia el text.','Aquest ordinador fa els càlculs. Mantén l’ordinador i l’aplicació en funcionament. Compatible amb Safari a l’iPhone i navegadors Android.','Connecta el telèfon','Connecta l’ordinador i el telèfon a la mateixa xarxa Wi-Fi.','Activa l’accés mòbil i introdueix l’adreça següent al navegador del telèfon.','Introdueix el codi al telèfon per obrir l’entorn de treball.','No s’ha trobat cap adreça de xarxa local. Connecta’t al Wi-Fi o a una xarxa local i actualitza.','Dispositius connectats','Tanca','Llegint les dades de connexió…','No s’han pogut llegir les dades de connexió. Torna-ho a provar.','Actualitzant la connexió…','Els dispositius vinculats poden accedir a les dades i les funcions d’anàlisi d’aquest entorn. Desactivar l’accés mòbil tanca aquestes connexions.','El codi és vàlid mentre aquesta sessió d’accés mòbil estigui activa.']
  };
  const dict = Object.fromEntries(Object.entries(words).map(([language, row]) => [language, Object.fromEntries(keys.map((key, i) => [key, row[i] || words.en[i]]))]));
  const locale = () => window.OryviaI18n?.locale || document.documentElement.dataset.locale || 'zh-Hans';
  const t = key => (dict[locale()] || dict.en)[key] || key;
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  let state = null, busy = false, message = '', error = false, polling = null, requestSerial = 0;
  let button = null, opener = null;
  const dialog = () => document.querySelector('#dialog');
  const active = () => !!document.querySelector('#oryviaMobilePanel') && !!dialog()?.open;
  function addresses() {
    return (Array.isArray(state?.urls) ? state.urls : []).map(item => typeof item === 'string' ? item : item?.url).filter(value => {
      try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password; } catch (_) { return false; }
    }).slice(0, 8);
  }
  function syncButton() {
    if (!button) return;
    button.hidden = state?.client === 'phone';
    button.title = t('title'); button.setAttribute('aria-label', t('title'));
    button.dataset.connected = String(!!state?.enabled);
    document.body.dataset.connectionClient = state?.client === 'phone' ? 'phone' : 'computer';
  }
  function render() {
    syncButton();
    const panel = document.querySelector('#oryviaMobilePanel'); if (!panel) return;
    document.querySelector('#dialogTitle').textContent = t('title');
    document.querySelector('#dialogKicker').textContent = t('kicker');
    const enabled = !!state?.enabled, urls = addresses();
    const code = typeof state?.code === 'string' && /^\d{6}$/.test(state.code) ? state.code : '';
    const focused = panel.contains(document.activeElement) ? document.activeElement.dataset.mobileControl : null;
    panel.innerHTML = `<p class="mobile-intro" id="oryviaMobileIntro">${escape(t('intro'))}</p>
      <div class="mobile-state" data-enabled="${enabled}"><span class="mobile-state-dot" aria-hidden="true"></span><strong>${escape(t(enabled ? 'on' : 'off'))}</strong>${enabled ? `<span class="mobile-device-count">${escape(t('devices'))}: ${Number.isInteger(state?.connected_devices) ? Math.max(0, state.connected_devices) : 0}</span>` : ''}</div>
      <div class="mobile-actions"><button class="button ${enabled ? '' : 'primary'}" data-mobile-control="connection" data-mobile-action="${enabled ? 'stop' : 'start'}" ${busy || !state ? 'disabled' : ''}>${escape(t(enabled ? 'disable' : 'enable'))}</button><button class="button" data-mobile-control="refresh" data-mobile-action="refresh" ${busy ? 'disabled' : ''}>${escape(t('refresh'))}</button></div>
      <div class="mobile-pairing" ${enabled ? '' : 'hidden'}>${urls.length ? `<label>${escape(t('address'))}</label>${urls.map((url, i) => `<div class="mobile-copy-row"><input class="mobile-address" data-mobile-control="address-${i}" aria-label="${escape(t('address'))} ${i + 1}" value="${escape(url)}" readonly spellcheck="false"><button class="button small" data-mobile-control="copy-address-${i}" data-mobile-copy="url" data-index="${i}">${escape(t('copyLink'))}</button></div>`).join('')}` : `<p class="mobile-network-hint">${escape(t('network'))}</p>`}${code ? `<label>${escape(t('code'))}</label><div class="mobile-copy-row mobile-code-row"><input class="mobile-code" data-mobile-control="code" aria-label="${escape(t('code'))}" readonly value="${escape(code)}" inputmode="numeric"><button class="button small" data-mobile-control="copy-code" data-mobile-copy="code">${escape(t('copyCode'))}</button></div><p class="mobile-small">${escape(t('codeHint'))}</p>` : ''}</div>
      <div class="mobile-instructions"><h3>${escape(t('steps'))}</h3><ol><li>${escape(t('step1'))}</li><li>${escape(t('step2'))}</li><li>${escape(t('step3'))}</li></ol></div>
      <p class="mobile-computing">${escape(t('computing'))}</p><p class="mobile-small">${escape(t('privacy'))}</p><p id="oryviaMobileStatus" class="mobile-status" role="status" aria-live="polite" data-error="${error}">${escape(busy ? t('busy') : message)}</p>`;
    if (focused && dialog()?.open) {
      const target = Array.from(panel.querySelectorAll('[data-mobile-control]:enabled')).find(control =>
        control.dataset.mobileControl === focused && !control.closest('[hidden]'));
      (target || document.getElementById('closeDialog'))?.focus({ preventScroll: true });
    }
  }
  async function refresh({ silent = false } = {}) {
    const serial = ++requestSerial;
    try {
      const result = await api('/api/mobile'); if (serial !== requestSerial) return;
      state = result; syncButton();
      if (state.client === 'phone') { if (active()) dialog().close(); return state; }
      if (!silent) { message = ''; error = false; }
      if (active()) render(); return state;
    } catch (err) {
      if (serial !== requestSerial) return;
      if (!silent) { message = t('failed') + (err?.message ? ' ' + err.message : ''); error = true; }
      if (active()) render(); return null;
    }
  }
  async function update(action) {
    if (busy || state?.client === 'phone') return;
    busy = true; message = ''; error = false; render(); ++requestSerial;
    try { await api('/api/mobile/' + action, {}); await refresh(); }
    catch (err) { message = err?.message || t('failed'); error = true; }
    finally { busy = false; if (active()) render(); }
  }
  async function copy(value, input) {
    if (!value) return;
    let copied = false;
    try { if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(value); copied = true; } } catch (_) {}
    if (!copied && input) {
      const previous = document.activeElement;
      input.focus({ preventScroll: true }); input.select(); input.setSelectionRange(0, value.length);
      try { copied = document.execCommand('copy'); } catch (_) {}
      if (copied && previous?.isConnected) previous.focus({ preventScroll: true });
    }
    message = t(copied ? 'copied' : 'copyFailed'); error = false;
    const node = document.querySelector('#oryviaMobileStatus'); if (node) { node.textContent = message; node.dataset.error = 'false'; }
  }
  function open() {
    if (state?.client === 'phone') return false;
    const modal = dialog(), body = document.querySelector('#dialogBody'); if (!modal || !body) return false;
    if (active()) return true;
    if (modal.open) { modal.addEventListener('close', open, { once: true }); modal.close(); return true; }
    opener = document.activeElement;
    modal.dataset.oryviaMobile = 'true'; modal.setAttribute('data-no-i18n', '');
    modal.setAttribute('aria-labelledby', 'dialogTitle'); modal.setAttribute('aria-describedby', 'oryviaMobileIntro');
    body.innerHTML = '<div id="oryviaMobilePanel" data-no-i18n></div>';
    message = state ? '' : t('loading'); error = false; render();
    modal.showModal(); button?.setAttribute('aria-expanded', 'true');
    body.querySelector('[data-mobile-action]:enabled')?.focus({ preventScroll: true });
    modal.scrollTop = 0; body.scrollTop = 0;
    refresh(); clearInterval(polling); polling = setInterval(() => { if (active() && !busy && !document.hidden) refresh({ silent: true }); }, 15000);
    return true;
  }
  document.addEventListener('click', event => {
    const item = event.target.closest('[data-mobile-action],[data-mobile-copy]'); if (!item || !item.closest('#oryviaMobilePanel')) return;
    if (item.dataset.mobileAction === 'refresh') refresh();
    else if (item.dataset.mobileAction) update(item.dataset.mobileAction);
    else { const value = item.dataset.mobileCopy === 'code' ? state?.code : addresses()[Number(item.dataset.index)]; copy(value, item.parentElement.querySelector('input')); }
  });
  dialog()?.addEventListener('close', () => {
    const modal = dialog(); if (modal.dataset.oryviaMobile !== 'true') return;
    delete modal.dataset.oryviaMobile; modal.removeAttribute('data-no-i18n'); modal.removeAttribute('aria-describedby');
    clearInterval(polling); polling = null; button?.setAttribute('aria-expanded', 'false');
    if (opener?.isConnected) opener.focus({ preventScroll: true }); opener = null;
  });
  function install() {
    if (button) return;
    const toolbar = document.querySelector('.topright'); if (!toolbar) return;
    button = document.createElement('button'); button.type = 'button'; button.id = 'oryviaMobileOpen';
    button.className = 'button small oryvia-utility mobile-connect-trigger'; button.setAttribute('data-no-i18n', '');
    button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10 5h4M11 18.5h2"/></svg>';
    button.addEventListener('click', open); toolbar.append(button); syncButton(); refresh({ silent: true });
  }
  window.addEventListener('oryvia-language-changed', () => { syncButton(); if (active()) { message = ''; render(); } });
  window.OryviaMobile = { open, refresh, getState: () => state ? { client: state.client, enabled: !!state.enabled, connected_devices: state.connected_devices } : null };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true }); else install();
})();
