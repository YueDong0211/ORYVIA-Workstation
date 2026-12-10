/* Render actionable diagnostics at the point where a file or run was rejected. */
(() => {
  'use strict';
  const locales = ['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
  const copy = {
    import: ['检查导入文件','檢查匯入檔案','Check the input file','Vérifiez le fichier','Revisa el archivo','Egiaztatu fitxategia','Revisa el fitxer'],
    analysis: ['分析未完成','分析未完成','Analysis did not finish','Analyse inachevée','Análisis incompleto','Analisia ez da amaitu','Anàlisi incompleta'],
    choices: ['可选列','可選欄','Matching columns','Colonnes possibles','Columnas posibles','Aukerako zutabeak','Columnes possibles'],
    row: ['记录行','資料列','Record','Enregistrement','Registro','Erregistroa','Registre'],
    col: ['列','欄','Column','Colonne','Columna','Zutabea','Columna'],
    file: ['文件','檔案','File','Fichier','Archivo','Fitxategia','Fitxer'],
    field: ['字段','欄位','Field','Champ','Campo','Eremua','Camp'],
    value: ['读到的值','讀取的值','Value read','Valeur lue','Valor leído','Irakurritako balioa','Valor llegit'],
    range: ['允许范围','允許範圍','Allowed range','Intervalle autorisé','Intervalo permitido','Onartutako tartea','Interval permès'],
    integer: ['仅整数','僅限整數','Integers only','Entiers uniquement','Solo enteros','Zenbaki osoak soilik','Només enters'],
    expected: ['应有列数','應有欄數','Columns expected','Colonnes attendues','Columnas esperadas','Espero diren zutabeak','Columnes esperades'],
    found: ['实际列数','實際欄數','Columns found','Colonnes trouvées','Columnas encontradas','Aurkitutako zutabeak','Columnes trobades'],
    rowWidth: ['这一行的列数与表头不一致。','這一列的欄數與標題不符。','This record has a different number of columns from the header.','Cette ligne contient un nombre de colonnes différent de l’en-tête.','Esta fila tiene un número de columnas distinto al de la cabecera.','Erregistro honek goiburuak baino zutabe kopuru desberdina du.','Aquesta fila té un nombre de columnes diferent del de la capçalera.'],
    rowWidthHelp: ['请核对分隔符和引号。若某项未测量，保留该列并将该格留空。','請核對分隔符號和引號。若某項未測量，保留該欄並將儲存格留空。','Check the delimiter and quotation marks. Leave a missing measurement blank in its own column.','Vérifiez le séparateur et les guillemets. Laissez vide la cellule d’une mesure manquante.','Revisa el separador y las comillas. Deja vacía la celda si falta la medición.','Egiaztatu bereizlea eta komatxoak. Neurketa falta bada, utzi gelaxka hutsik.','Revisa el separador i les cometes. Deixa la cel·la buida si falta la mesura.'],
    connection: ['无法连接本机分析服务。请确认工作站仍在运行，再重试当前操作。','無法連接本機分析服務。請確認工作站仍在執行，再重試目前操作。','Cannot reach the local analysis service. Check that the workstation is running, then retry.','Le service local est inaccessible. Vérifiez que la station fonctionne, puis réessayez.','No se puede conectar al servicio local. Comprueba que la estación está en marcha y vuelve a intentarlo.','Ezin da tokiko zerbitzura konektatu. Egiaztatu lan-estazioa martxan dagoela eta saiatu berriz.','No es pot contactar amb el servei local. Comproveu que l’estació funciona i torneu-ho a provar.'],
    ask: ['问研究助手','詢問研究助手','Ask the research assistant','Demander à l’assistant','Preguntar al asistente','Galdetu laguntzaileari','Pregunta a l’assistent'],
    mapping: ['选择对应列','選擇對應欄','Choose the matching column','Choisir la colonne','Elegir columna','Aukeratu zutabea','Tria la columna'],
    details: ['查看原始提示','檢視原始提示','Original message','Message d’origine','Mensaje original','Jatorrizko mezua','Missatge original'],
    ambiguous_columns: ['多个表头都可能对应这个字段。请按表中实际含义选择。','多個欄名都可能對應此欄位。請依實際含義選擇。','Several headers fit this field. Select the one used in this table.','Plusieurs colonnes correspondent. Choisissez celle à utiliser.','Coinciden varias columnas. Elige la que corresponde.','Hautatu eremuari dagokion zutabea.','Hi ha diverses columnes possibles. Tria la que correspon.'],
    missing_column: ['核对表头行，并指定所需字段所在列。','核對標題列，並指定所需欄位。','Check the header row and map the required field.','Vérifiez l’en-tête et associez le champ requis.','Revisa la cabecera y asigna el campo requerido.','Egiaztatu goiburua eta hautatu eremua.','Revisa la capçalera i assigna el camp necessari.'],
    invalid_value: ['检查这一格的值、单位和缺失标记，再预览。','檢查此儲存格的值、單位和缺失標記，再預覽。','Check this cell, its unit and the missing-value marker, then preview again.','Vérifiez la valeur, son unité et le code des valeurs manquantes.','Revisa la celda, su unidad y la marca de datos ausentes.','Egiaztatu gelaxka, unitatea eta falta diren balioen marka.','Revisa la cel·la, la unitat i la marca de valors absents.'],
    invalid_setting: ['按下面的允许范围修改设置，再试一次。','依下方允許範圍修改設定後再試。','Adjust the setting to the allowed range below, then try again.','Corrigez le réglage selon l’intervalle autorisé ci-dessous, puis réessayez.','Ajusta el valor al intervalo permitido y vuelve a intentarlo.','Doitu ezarpena beheko tartearen arabera eta saiatu berriz.','Ajusta el valor segons l’interval permès i torna-ho a provar.'],
    file_format: ['核对文件类型、分隔符和表头行，再查看预览。','核對檔案類型、分隔符號和標題列，再檢視預覽。','Check the file type, delimiter and header row in the preview.','Vérifiez le type de fichier, le séparateur et l’en-tête.','Revisa el formato, el delimitador y la cabecera.','Egiaztatu formatua, bereizlea eta goiburua.','Revisa el format, el separador i la capçalera.'],
    no_shared_samples: ['核对两张表的样本编号，包括前导零和大小写。','核對兩張表的樣本編號，包括前導零和大小寫。','Compare sample IDs across the two tables, including leading zeros and case.','Comparez les identifiants, les zéros initiaux et la casse.','Compara los identificadores, los ceros iniciales y las mayúsculas.','Alderatu bi tauletako IDak, hasierako zeroak eta maiuskulak.','Compara els identificadors, els zeros inicials i les majúscules.'],
    duplicate_ids: ['确认重复编号代表同一材料还是独立观测，再决定怎样整理重复项。','確認重複編號代表同一材料或獨立觀測，再整理重複項。','Check whether repeated IDs refer to one sample or to separate observations.','Vérifiez si les identifiants répétés désignent le même échantillon.','Comprueba si los ID repetidos corresponden a una misma muestra.','Egiaztatu errepikatutako IDak lagin berari dagozkion.','Comprova si els ID repetits corresponen a la mateixa mostra.'],
    fit_failed: ['查看拟合诊断，核对有效样本数、性状变异和模型设置。','檢視擬合診斷，核對有效樣本數、性狀變異和模型設定。','Inspect the fit diagnostics, usable samples, trait variation and model settings.','Vérifiez l’ajustement, les échantillons, la variabilité et les paramètres.','Revisa el ajuste, las muestras, la variación y los parámetros.','Egiaztatu doikuntza, laginak, aldakortasuna eta ezarpenak.','Revisa l’ajust, les mostres, la variació i els paràmetres.']
  };
  function t(key) {
    const language = window.OryviaI18n?.locale || document.documentElement.lang || 'en';
    const i = locales.indexOf(language);
    return copy[key]?.[i < 0 ? 2 : i] || '';
  }
  const clean = value => String(value ?? '').slice(0,600);
  const escape = value => clean(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function group(code, stage) {
    if (/ambiguous|conflicting_header/.test(code)) return 'ambiguous_columns';
    if (/duplicate.*(id|sample)|(id|sample).*duplicate/.test(code)) return 'duplicate_ids';
    if (/no_overlap|no_shared|no_common|sample_mismatch/.test(code)) return 'no_shared_samples';
    if (/missing.*(column|header|field)|(column|header|field).*missing/.test(code)) return 'missing_column';
    if (/invalid_plan_setting|invalid_parameter/.test(code)) return 'invalid_setting';
    if (/invalid_numeric|non_numeric|invalid_value|not_numeric|invalid_number|nonfinite|invalid_dosage|binary_call_contains_two|out_of_range/.test(code)) return 'invalid_value';
    if (/file_format|delimiter|ragged|row_width|encoding|invalid_utf|invalid_quoting|unreadable_file|unsupported_format/.test(code)) return 'file_format';
    if (/fit_fail|converg|not_estimable|singular/.test(code)) return 'fit_failed';
    if (/network_error|service_unavailable/.test(code)) return 'connection';
    return stage === 'analysis' ? 'analysis_failed' : 'import_failed';
  }
  function numericRange(limits) {
    if (!limits || typeof limits !== 'object') return '';
    const min = Number.isFinite(limits.min) ? limits.min : null;
    const max = Number.isFinite(limits.max) ? limits.max : null;
    if (min === null && max === null) return limits.integer === true ? t('integer') : '';
    const left = min === null || limits.min_inclusive === false ? '(' : '[';
    const right = max === null || limits.max_inclusive === false ? ')' : ']';
    const bounds = left + (min ?? '−∞') + ', ' + (max ?? '∞') + right;
    return limits.integer === true ? bounds + ' · ' + t('integer') : bounds;
  }
  function card(error, options={}) {
    const stage = options.stage === 'analysis' ? 'analysis' : 'import';
    const diagnostic = error?.diagnostic || error?.details?.diagnostic || error?.details || error || {};
    const code = String(diagnostic.code || error?.code || '');
    const kind = group(code,stage);
    const message = clean(error?.message || diagnostic.message || (typeof error==='string'?error:'') || options.message);
    const hint = clean(diagnostic.hint || error?.hint);
    const rowWidth = code==='row_width' && Number.isInteger(diagnostic.expected_columns) && Number.isInteger(diagnostic.actual_columns);
    const explanation = rowWidth ? t('rowWidth') : kind==='connection' ? t(kind) : (message || t(kind) || hint || t(stage));
    const guidance = rowWidth ? [t('rowWidthHelp')] : [...new Set([hint,t(kind)].filter(v=>v && v!==explanation))];
    const location = [];
    if (options.filename) location.push([t('file'), String(options.filename).split(/[\\/]/).pop()]);
    if (Number.isInteger(diagnostic.row) && diagnostic.row>0) location.push([t('row'),diagnostic.row]);
    if (Number.isInteger(diagnostic.column) && diagnostic.column>0) location.push([t('col'),diagnostic.column]);
    if (diagnostic.field) location.push([t('field'),diagnostic.field]);
    const allowedRange = numericRange(diagnostic.limits);
    if (allowedRange) location.push([t('range'),allowedRange]);
    if (Number.isInteger(diagnostic.expected_columns) && Number.isInteger(diagnostic.actual_columns)) {
      location.push([t('expected'),diagnostic.expected_columns],[t('found'),diagnostic.actual_columns]);
    }
    if (kind==='invalid_value'||kind==='invalid_setting') {
      const observed = diagnostic.value ?? (Array.isArray(diagnostic.sample) ? diagnostic.sample[0] : undefined);
      if (typeof observed==='number' || typeof observed==='string') location.push([t('value'),String(observed).slice(0,96)]);
    }
    if (Array.isArray(diagnostic.candidates)) {
      const names = diagnostic.candidates.slice(0,8).map(c=>typeof c==='string'?c:c?.header || c?.name).filter(Boolean);
      if (names.length) location.push([t('choices'),names.join(' · ')]);
    }
    const technical = message!==explanation ? [message,rowWidth?hint:''].filter(Boolean).join(' ') : '';
    const action = options.focus ? `<button type="button" class="od-action" data-diag-focus="${escape(options.focus)}">${escape(t('mapping'))}</button>` : '';
    const helpKind = kind==='connection'||kind==='invalid_setting' ? (stage==='analysis' ? 'analysis_failed' : 'import_failed') : kind;
    return `<section class="input-diagnostic" role="alert" tabindex="-1" data-no-i18n>
      <div class="od-main"><h3>${escape(t(stage))}</h3><p>${escape(explanation)}</p>${guidance.map(v=>`<p>${escape(v)}</p>`).join('')}
      ${location.length?`<dl>${location.map(([k,v])=>`<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>`:''}
      ${technical?`<details><summary>${escape(t('details'))}</summary><p dir="auto">${escape(technical)}</p></details>`:''}</div>
      <div class="od-actions">${action}<button type="button" class="od-link" data-diag-help="${helpKind}" data-diag-stage="${stage}">${escape(t('ask'))}</button></div>
    </section>`;
  }
  document.addEventListener('click', event => {
    const help = event.target.closest?.('[data-diag-help]');
    if (help) window.OryviaHomeResearch?.openDiagnostic?.({stage:help.dataset.diagStage,code:help.dataset.diagHelp});
    const focus = event.target.closest?.('[data-diag-focus]');
    if (focus) {
      const field = document.querySelector(focus.dataset.diagFocus);
      field?.scrollIntoView({block:'center'});
      field?.focus({preventScroll:true});
    }
  });
  window.OryviaInputDiagnostic = {card};
})();
