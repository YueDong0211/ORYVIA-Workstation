/* i18n-locale-table: every row holds the seven interface languages in this order:
   zh-Hans, zh-Hant, en, fr, es, eu-BI, ca.
   Shared pieces for result pages: the "What was run" record, a copy-ready Methods paragraph
   built only from fields of the run record, and SVG downloads with a legend (n, model,
   threshold). Pages pass facts in; this file never invents a value. */
(() => {
'use strict';
const LOCALES = ['zh-Hans', 'zh-Hant', 'en', 'fr', 'es', 'eu-BI', 'ca'];
const locale = () => {
  let l = window.OryviaI18n?.locale;
  try { l = l || localStorage.getItem('oryvia-locale'); } catch {}
  return LOCALES.includes(l) ? l : 'en';
};
const index = () => Math.max(0, LOCALES.indexOf(locale()));
const pick = row => Array.isArray(row) ? (row[index()] ?? row[2]) : String(row ?? '');
const fill = (text, args) => String(text ?? '').replace(/\{(\d+)\}/g, (_, i) => args[+i] ?? '');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

const L = {
  record: ['运行记录', '執行紀錄', 'What was run', 'Ce qui a été calculé', 'Qué se calculó', 'Zer kalkulatu den', 'Què s’ha calculat'],
  record_note: ['以下内容只取自这次运行保存的记录文件。', '以下內容只取自這次執行儲存的紀錄檔。', 'Everything below is read from the record files saved with this run.',
    'Tout ce qui suit est lu dans les fichiers d’enregistrement de cette analyse.', 'Todo lo que sigue se lee de los archivos de registro de esta ejecución.',
    'Behean dagoen guztia exekuzio honekin gordetako erregistro-fitxategietatik irakurtzen da.', 'Tot el que segueix es llegeix dels fitxers de registre d’aquesta execució.'],
  inputs: ['进入分析的文件', '進入分析的檔案', 'Files analysed', 'Fichiers analysés', 'Archivos analizados', 'Aztertutako fitxategiak', 'Fitxers analitzats'],
  role: ['用途', '用途', 'Role', 'Rôle', 'Función', 'Funtzioa', 'Funció'],
  file: ['文件', '檔案', 'File', 'Fichier', 'Archivo', 'Fitxategia', 'Fitxer'],
  bytes: ['大小（字节）', '大小（位元組）', 'Size (bytes)', 'Taille (octets)', 'Tamaño (bytes)', 'Tamaina (byte)', 'Mida (bytes)'],
  hash: ['SHA-256', 'SHA-256', 'SHA-256', 'SHA-256', 'SHA-256', 'SHA-256', 'SHA-256'],
  no_inputs: ['这次运行的记录中没有文件校验值。', '這次執行的紀錄中沒有檔案校驗值。', 'The record of this run holds no file checksums.',
    'L’enregistrement de cette analyse ne contient aucune somme de contrôle.', 'El registro de esta ejecución no contiene sumas de comprobación.',
    'Exekuzio honen erregistroak ez du fitxategien kontroleko baturarik.', 'El registre d’aquesta execució no conté sumes de comprovació.'],
  methods: ['方法段落（可直接复制）', '方法段落（可直接複製）', 'Methods paragraph (ready to copy)', 'Paragraphe Méthodes (prêt à copier)', 'Párrafo de métodos (listo para copiar)',
    'Metodoen paragrafoa (kopiatzeko prest)', 'Paràgraf de mètodes (a punt per copiar)'],
  methods_note: ['每个数字都来自运行记录；引用文献列在段落后。投稿前请核对与研究设计相关的描述。', '每個數字都來自執行紀錄；引用文獻列在段落後。投稿前請核對與研究設計相關的描述。',
    'Every number comes from the run record; references follow the paragraph. Check the description of your study design before submission.',
    'Chaque nombre provient de l’enregistrement de l’analyse ; les références suivent le paragraphe. Vérifiez la description du plan d’étude avant soumission.',
    'Cada número procede del registro de la ejecución; las referencias siguen al párrafo. Revise la descripción del diseño del estudio antes de enviarlo.',
    'Zenbaki guztiak exekuzio-erregistrotik datoz; erreferentziak paragrafoaren ondoren daude. Egiaztatu azterketa-diseinuaren deskribapena bidali aurretik.',
    'Cada nombre prové del registre de l’execució; les referències segueixen el paràgraf. Reviseu la descripció del disseny de l’estudi abans d’enviar-lo.'],
  refs: ['参考文献', '參考文獻', 'References', 'Références', 'Referencias', 'Erreferentziak', 'Referències'],
  copy: ['复制', '複製', 'Copy', 'Copier', 'Copiar', 'Kopiatu', 'Copia'],
  // Shown where an item has no name; the item's id is never printed in its place.
  unnamed: ['未命名', '未命名', 'Untitled', 'Sans nom', 'Sin nombre', 'Izengabea', 'Sense nom'],
  copied: ['已复制', '已複製', 'Copied', 'Copié', 'Copiado', 'Kopiatuta', 'Copiat'],
  copy_fail: ['请选中文字后复制', '請選取文字後複製', 'Select the text to copy it', 'Sélectionnez le texte pour le copier', 'Seleccione el texto para copiarlo', 'Hautatu testua kopiatzeko', 'Seleccioneu el text per copiar-lo'],
  loading: ['正在读取运行记录…', '正在讀取執行紀錄…', 'Reading the run record…', 'Lecture de l’enregistrement…', 'Leyendo el registro…', 'Erregistroa irakurtzen…', 'S’està llegint el registre…'],
  unavailable: ['无法读取运行记录文件。', '無法讀取執行紀錄檔。', 'The run record files could not be read.', 'Les fichiers d’enregistrement n’ont pas pu être lus.',
    'No se pudieron leer los archivos de registro.', 'Ezin izan dira erregistro-fitxategiak irakurri.', 'No s’han pogut llegir els fitxers de registre.'],
  svg_legend: ['下载 SVG（含图例）', '下載 SVG（含圖例）', 'Download SVG (with legend)', 'Télécharger le SVG (avec légende)', 'Descargar SVG (con leyenda)', 'Deskargatu SVGa (legendarekin)', 'Baixa l’SVG (amb llegenda)'],
};
const t = (key, ...args) => fill(pick(L[key]), args);

function row([label, value, raw]) {
  return `<div class="rr-row"><dt>${esc(label)}</dt><dd>${raw ? value : esc(value)}</dd></div>`;
}
function inputsTable(inputs) {
  if (!inputs?.length) return `<p class="rr-small">${esc(t('no_inputs'))}</p>`;
  return `<div class="rr-scroll"><table class="rr-inputs"><thead><tr><th>${esc(t('role'))}</th><th>${esc(t('file'))}</th><th>${esc(t('bytes'))}</th><th>${esc(t('hash'))}</th></tr></thead><tbody>
    ${inputs.map(f => `<tr><td>${esc(f.role)}</td><td>${esc(f.name)}</td><td>${f.bytes == null ? '–' : Number(f.bytes).toLocaleString(locale())}</td><td><code class="rr-hash">${esc(f.sha256 || '–')}</code></td></tr>`).join('')}</tbody></table></div>`;
}
/* rows: [[label, value, valueIsHtml?]]; inputs: [{role, name, bytes, sha256}]; inputsNote: text under the
   file table; methods: paragraph text; references: [text]. */
function panel({rows = [], inputs, inputsNote = '', methods = '', references = [], open = false} = {}) {
  const methodsText = methods + (references.length ? '\n\n' + references.join('\n') : '');
  return `<details class="rr-panel" ${open ? 'open' : ''}><summary>${esc(t('record'))}</summary>
    <p class="rr-small">${esc(t('record_note'))}</p><dl class="rr-grid">${rows.map(row).join('')}</dl>
    ${inputs === undefined ? '' : `<h4 class="rr-h">${esc(t('inputs'))}</h4>${inputsTable(inputs)}${inputsNote ? `<p class="rr-small">${esc(inputsNote)}</p>` : ''}`}
    ${methods ? `<h4 class="rr-h">${esc(t('methods'))}</h4><p class="rr-small">${esc(t('methods_note'))}</p>
      <div class="rr-methods" lang="${esc(locale() === 'eu-BI' ? 'eu' : locale())}"><p>${esc(methods)}</p>${references.length ? `<p class="rr-refs-h">${esc(t('refs'))}</p><ol class="rr-refs">${references.map(r => `<li>${esc(r)}</li>`).join('')}</ol>` : ''}</div>
      <p><button type="button" class="rr-copy" data-rr-copy="${esc(methodsText)}">${esc(t('copy'))}</button></p>` : ''}</details>`;
}
async function copyText(button, text) {
  try {
    if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
    else {
      const field = document.createElement('textarea'); field.value = text; field.style.position = 'fixed'; field.style.opacity = '0';
      document.body.append(field); field.select(); const ok = document.execCommand('copy'); field.remove(); if (!ok) throw Error();
    }
    button.textContent = t('copied');
  } catch { button.textContent = t('copy_fail'); }
}
function bind(root = document) {
  root.querySelectorAll('[data-rr-copy]').forEach(b => { b.onclick = () => copyText(b, b.dataset.rrCopy); });
  root.querySelectorAll('[data-rr-svg]').forEach(b => {
    b.onclick = async e => {
      e.preventDefault();
      try { await downloadSvg(b.dataset.rrSvg, b.dataset.rrName || 'figure.svg', JSON.parse(b.dataset.rrLegend || '[]')); }
      catch { location.href = b.dataset.rrSvg + (b.dataset.rrSvg.includes('?') ? '&' : '?') + 'download=1'; }
    };
  });
}
/* Append legend lines under an SVG figure. The figure keeps its own drawing; the canvas grows. */
function withLegend(svgText, lines) {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const svg = doc.documentElement;
  if (!svg || svg.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('not an SVG');
  const ns = 'http://www.w3.org/2000/svg';
  const box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  let [x, y, w, h] = box.length === 4 && box.every(Number.isFinite) ? box : [0, 0, parseFloat(svg.getAttribute('width')) || 600, parseFloat(svg.getAttribute('height')) || 400];
  const lineH = 15, extra = lines.length ? lines.length * lineH + 12 : 0;
  const g = doc.createElementNS(ns, 'g');
  g.setAttribute('class', 'oryvia-legend'); g.setAttribute('font-family', 'system-ui, -apple-system, "Segoe UI", sans-serif'); g.setAttribute('font-size', '11');
  const bg = doc.createElementNS(ns, 'rect');
  bg.setAttribute('x', x); bg.setAttribute('y', y + h); bg.setAttribute('width', w); bg.setAttribute('height', extra); bg.setAttribute('fill', '#ffffff');
  g.append(bg);
  lines.forEach((line, i) => {
    const text = doc.createElementNS(ns, 'text');
    text.setAttribute('x', x + 8); text.setAttribute('y', y + h + 14 + i * lineH); text.setAttribute('fill', '#2c3430');
    text.textContent = line; g.append(text);
  });
  svg.append(g);
  const desc = doc.createElementNS(ns, 'desc'); desc.textContent = lines.join('\n'); svg.prepend(desc);
  svg.setAttribute('viewBox', `${x} ${y} ${w} ${h + extra}`);
  if (svg.hasAttribute('height')) {
    const height = parseFloat(svg.getAttribute('height'));
    if (Number.isFinite(height) && h) svg.setAttribute('height', String(Math.round(height * (h + extra) / h)));
  }
  return new XMLSerializer().serializeToString(doc);
}
async function downloadSvg(url, filename, lines) {
  const r = await fetch(url, {cache: 'no-store'});
  if (!r.ok) throw new Error(String(r.status));
  const text = withLegend(await r.text(), lines);
  const blob = new Blob([text], {type: 'image/svg+xml'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function svgButton(url, filename, legend, label) {
  return `<a href="${esc(url)}" class="rr-svg" data-rr-svg="${esc(url)}" data-rr-name="${esc(filename)}" data-rr-legend="${esc(JSON.stringify(legend))}">${esc(label || t('svg_legend'))}</a>`;
}
window.OryviaRunRecord = Object.freeze({panel, bind, withLegend, downloadSvg, svgButton, t, pick, fill, locale, esc});
})();
