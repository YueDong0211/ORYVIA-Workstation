/* i18n-locale-table: every row holds zh-Hans, zh-Hant, en, fr, es, eu-BI, ca.
   First-open state of three pages that otherwise show a title and one line: each gets the page's
   purpose (from route_registry.js) and the first step. Page names inside the first step come from
   route_registry.js, so they match the sidebar. Inserted only while the page has no result. */
(() => {
'use strict';
const LOCALES = ['zh-Hans', 'zh-Hant', 'en', 'fr', 'es', 'eu-BI', 'ca'];
const L = {
  first: ['第一步', '第一步', 'First step', 'Première étape', 'Primer paso', 'Lehen urratsa', 'Primer pas'],
  run_step: ['在“{0}”中载入表型与基因型数据，或使用示例数据。', '在「{0}」中載入表現型與基因型資料，或使用範例資料。', 'load phenotype and genotype data in “{0}”, or use the example data.', 'chargez les données de phénotypes et de génotypes dans « {0} », ou utilisez les données d’exemple.', 'cargue los datos de fenotipos y genotipos en «{0}», o use los datos de ejemplo.', 'kargatu fenotipo- eta genotipo-datuak «{0}» atalean, edo erabili adibide-datuak.', 'carregueu les dades de fenotips i genotips a «{0}», o useu les dades d’exemple.'],
  atlas_step: ['完成一次效应估计，并在“{0}”中打开它的结果；之后这里显示关系网络、效应空间和响应矩阵。', '完成一次效應估計，並在「{0}」中開啟它的結果；之後這裡顯示關係網絡、效應空間與反應矩陣。', 'finish an effect estimation and open its results in “{0}”; this page then shows the relation network, the effect space and the response matrix.', 'terminez une estimation des effets et ouvrez ses résultats dans « {0} » ; cette page affiche ensuite le réseau de relations, l’espace des effets et la matrice des réponses.', 'termine una estimación de efectos y abra sus resultados en «{0}»; después esta página muestra la red de relaciones, el espacio de efectos y la matriz de respuestas.', 'amaitu efektuen estimazio bat eta ireki haren emaitzak «{0}» atalean; ondoren orri honek erlazio-sarea, efektu-espazioa eta erantzun-matrizea erakusten ditu.', 'acabeu una estimació d’efectes i obriu-ne els resultats a «{0}»; després aquesta pàgina mostra la xarxa de relacions, l’espai d’efectes i la matriu de respostes.'],
  env_step: ['选择环境列（或导入表型表），然后计算环境结构。', '選擇環境欄（或匯入表現型表），然後計算環境結構。', 'choose the environment column (or import a phenotype table), then compute the environment structure.', 'choisissez la colonne d’environnement (ou importez un tableau de phénotypes), puis calculez la structure environnementale.', 'elija la columna de ambiente (o importe una tabla de fenotipos) y calcule la estructura ambiental.', 'aukeratu ingurune-zutabea (edo inportatu fenotipo-taula bat), eta kalkulatu ingurune-egitura.', 'trieu la columna d’entorn (o importeu una taula de fenotips) i calculeu l’estructura ambiental.'],
};
const index = () => Math.max(0, LOCALES.indexOf(window.OryviaI18n?.locale || 'zh-Hans'));
const pick = row => row[index()] ?? row[2];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const locale = () => LOCALES[index()];
const sentence = (key, ...args) => pick(L[key]).replace(/\{(\d+)\}/g, (_, i) => args[+i] ?? '');
// Pages: id, whether the page already shows a result, and the first-step sentence.
const PAGES = {
  run: {
    ready: () => typeof S !== 'undefined' && !!S.preview,
    step: () => sentence('run_step', OryviaRoutes.name('data', locale())),
  },
  atlas: {
    ready: () => typeof S !== 'undefined' && !!S.result,
    step: () => sentence('atlas_step', OryviaRoutes.name('results', locale())),
  },
  'environment-structure': {
    // The result view alone has the tab strip and the facts row; the input panels do not.
    ready: () => !!document.querySelector('#app .es-tabs, #app .es-facts'),
    step: () => sentence('env_step'),
  },
};
function block(id, page) {
  const purpose = OryviaRoutes.description(id, locale());
  return `<section class="es-empty-state" data-empty-state="${esc(id)}" data-no-i18n>
    <p class="es-empty-purpose">${esc(purpose)}</p>
    <p class="es-empty-step"><strong>${esc(pick(L.first))}</strong> · ${esc(page.step())}</p>
  </section>`;
}
function sync() {
  const app = document.getElementById('app');
  if (!app || typeof S === 'undefined') return;
  const id = S.view;
  const page = PAGES[id];
  const present = app.querySelector('[data-empty-state]');
  if (!page || page.ready()) { present?.remove(); return; }
  if (present && present.dataset.emptyState === id && present.dataset.locale === locale()) return;
  present?.remove();
  const wrap = document.createElement('div');
  wrap.innerHTML = block(id, page);
  const node = wrap.firstElementChild;
  node.dataset.locale = locale();
  const header = app.querySelector(':scope > header, :scope > .page-head, :scope > .environment-structure > header');
  if (header) header.after(node); else app.prepend(node);
}
const app = document.getElementById('app');
if (app) new MutationObserver(() => sync()).observe(app, {childList: true, subtree: true});
addEventListener('oryvia-language-changed', () => setTimeout(sync, 0));
window.OryviaEmptyStates = Object.freeze({sync, translations: L});
})();
