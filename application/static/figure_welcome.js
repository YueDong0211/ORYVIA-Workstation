/* Figure examples show reproducible synthetic data; user results remain unchanged. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 zoom:['缩放','縮放','Zoom','Zoom','Zoom','Zooma','Zoom'],
 title:['图形预览','圖形預覽','Figure preview','Aperçu des figures','Vista previa de figuras','Irudien aurrebista','Previsualització de figures'],
 example:['示例 · 合成数据','範例 · 合成資料','Example · synthetic data','Exemple · données synthétiques','Ejemplo · datos sintéticos','Adibidea · datu sintetikoak','Exemple · dades sintètiques'],
 effect:['效应与区间','效應與區間','Effects and intervals','Effets et intervalles','Efectos e intervalos','Efektuak eta tarteak','Efectes i intervals'],
 association:['曼哈顿图','曼哈頓圖','Manhattan plot','Diagramme de Manhattan','Gráfico de Manhattan','Manhattan grafikoa','Gràfic de Manhattan'],
 correlation:['性状相关结构','性狀相關結構','Trait correlations','Corrélations des caractères','Correlaciones entre caracteres','Ezaugarrien korrelazinoak','Correlacions entre caràcters'],
 effect_evidence:['效应与收缩对照','效應與收縮對照','Effects and shrinkage','Effets et régularisation','Efectos y contracción','Efektuak eta uzkurketea','Efectes i contracció'],
 evidenceNote:['同一组 7 条已保存记录，联合展示后验区间与收缩前后的估计。','同一組 7 條已儲存紀錄，並列呈現後驗區間與收縮前後的估計。','Compare posterior intervals with original and posterior estimates for the same seven saved records.','Comparer les intervalles a posteriori aux estimations initiales et régularisées pour les sept mêmes observations enregistrées.','Compare los intervalos posteriores con las estimaciones originales y posteriores de los mismos siete registros guardados.','Alderatu zazpi erregistro berberen tarte posteriorrak jatorrizko estimazinoekin eta estimazino posteriorrekin.','Compareu els intervals posteriors amb les estimacions originals i posteriors dels mateixos set registres desats.'],
 effectNote:['比较候选的后验均值与 90% 可信区间。','比較候選的後驗均值與 90% 可信區間。','Compare posterior means and 90% credible intervals.','Comparer les moyennes a posteriori et leurs intervalles de crédibilité à 90 %.','Compare medias posteriores e intervalos de credibilidad del 90 %.','Alderatu batezbesteko posteriorrak eta % 90eko sinesgarritasun-tarteak.','Compareu mitjanes posteriors i intervals de credibilitat del 90 %.'],
 associationNote:['按染色体位置查看关联信号，保留全部 360 个检验。','按染色體位置查看關聯訊號，保留全部 360 個檢驗。','Locate association signals by chromosome; all 360 tests are shown.','Repérer les signaux par chromosome ; les 360 tests sont affichés.','Localice señales por cromosoma; se muestran las 360 pruebas.','Kokatu seinaleak kromosomaren arabera; 360 testak erakusten dira.','Localitzeu senyals per cromosoma; es mostren les 360 proves.'],
 correlationNote:['比较性状之间的相关方向与强度。','比較性狀之間的相關方向與強度。','Compare the direction and strength of correlations among traits.','Comparer la direction et l’intensité des corrélations entre caractères.','Compare la dirección e intensidad de las correlaciones entre caracteres.','Alderatu ezaugarrien arteko korrelazinoen norabidea eta indarra.','Compareu la direcció i intensitat de les correlacions entre caràcters.'],
 sourceNote:['打开已保存的分析，即可用自己的结果作图。','開啟已儲存的分析，即可用自己的結果繪圖。','Open a saved analysis to plot your results.','Ouvrez une analyse enregistrée pour tracer vos résultats.','Abra un análisis guardado para representar sus resultados.','Ireki gordetako analisi bat zure emaitzak irudikatzeko.','Obriu una anàlisi desada per representar els vostres resultats.'],
 expand:['放大查看','放大檢視','View larger','Agrandir','Ampliar','Handitu','Amplia'],
 close:['关闭预览','關閉預覽','Close preview','Fermer l’aperçu','Cerrar vista previa','Itxi aurrebista','Tanca la previsualització'],
 svg:['示例 SVG','範例 SVG','Example SVG','Exemple SVG','Ejemplo SVG','SVG adibidea','Exemple SVG'],
 pdf:['示例 PDF','範例 PDF','Example PDF','Exemple PDF','Ejemplo PDF','PDF adibidea','Exemple PDF'],
 formats:['SVG · PDF · PNG · TIFF','SVG · PDF · PNG · TIFF','SVG · PDF · PNG · TIFF','SVG · PDF · PNG · TIFF','SVG · PDF · PNG · TIFF','SVG · PDF · PNG · TIFF','SVG · PDF · PNG · TIFF'],
 choose:['选择图形','選擇圖形','Choose a figure','Choisir une figure','Elegir una figura','Aukeratu irudi bat','Trieu una figura'],
 previous:['上一张','上一張','Previous figure','Figure précédente','Figura anterior','Aurreko irudia','Figura anterior'],
 next:['下一张','下一張','Next figure','Figure suivante','Figura siguiente','Hurrengo irudia','Figura següent'],
 fit:['全图','全圖','Fit figure','Vue complète','Vista completa','Irudi osoa','Vista completa'],
 detail:['查看细节','檢視細節','Inspect details','Voir les détails','Ver detalles','Ikusi xehetasunak','Mostra els detalls'],
 download:['下载','下載','Download','Télécharger','Descargar','Deskargau','Descarrega'],
 sourceData:['源数据','來源資料','Source data','Données sources','Datos fuente','Iturburuko datuak','Dades font'],
 caption:['图注','圖說','Caption','Légende','Leyenda','Irudi-oina','Llegenda']
};
Object.assign(words,{
 yourResults:['使用自己的结果','使用自己的結果','Use your results','Utiliser vos résultats','Usar sus resultados','Erabili zure emaitzak','Utilitza els teus resultats'],
 startNote:['打开已保存的分析，或导入外部关联结果，再选择图形与导出格式。','開啟已儲存分析，或匯入外部關聯結果，再選擇圖形與匯出格式。','Open a saved analysis or import association results, then choose a figure and export format.','Ouvrez une analyse enregistrée ou importez des résultats, puis choisissez la figure et le format.','Abra un análisis guardado o importe resultados y elija la figura y el formato de exportación.','Ireki gordetako analisi bat edo inportau asoziazio-emaitzak; gero aukeratu irudia eta esportazino-formatua.','Obriu una anàlisi desada o importeu resultats i trieu la figura i el format d’exportació.'],
 saved:['打开已保存分析','開啟已儲存分析','Open a saved analysis','Ouvrir une analyse enregistrée','Abrir un análisis guardado','Ireki gordetako analisi bat','Obre una anàlisi desada'],
 importResults:['导入 GWAS 结果','匯入 GWAS 結果','Import GWAS results','Importer des résultats GWAS','Importar resultados GWAS','Inportau GWAS emaitzak','Importa resultats GWAS'],
 figureFiles:['图形文件','圖形檔案','Figure files','Fichiers des figures','Archivos de figuras','Irudi-fitxategiak','Fitxers de figures'],
 supporting:['数据与图注','資料與圖說','Data and caption','Données et légende','Datos y leyenda','Datuak eta irudi-oina','Dades i llegenda']
});
const t=k=>words[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||window.OryviaExampleModes?.t(k)||k;
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const items=[{key:'effect',file:'effect',note:'effectNote'},{key:'association',file:'association',note:'associationNote'},{key:'correlation',file:'trait_correlation',note:'correlationNote'},{key:'shrinkage',file:'shrinkage',note:'shiftNote'},{key:'volcano',file:'volcano',note:'pNote'},{key:'qq',file:'qq',note:'qqNote'},{key:'network',file:'trait_network',note:'networkNote'},{key:'effect_evidence',file:'effect_evidence',note:'evidenceNote'}];
let selected='effect',reader=null;
const base='media/figure_atelier/';
function active(){return items.find(x=>x.key===selected)||items[0]}
function icon(key){const shapes={effect:'<path d="M4 7h16M7 13h11M3 19h13"/><circle cx="13" cy="7" r="2"/><circle cx="12" cy="13" r="2"/><circle cx="8" cy="19" r="2"/>',association:'<path d="M3 21h20M5 18v-3m3 3v-6m3 6v-13m3 13v-9m3 9v-4m3 4v-7"/>',correlation:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',shrinkage:'<path d="M4 6h14M5 13h15M4 20h9"/><circle cx="18" cy="6" r="2"/><circle cx="20" cy="13" r="2"/><circle cx="13" cy="20" r="2"/>',volcano:'<path d="M3 21h20M6 7l6 13 8-16" stroke-dasharray="1 4" stroke-width="3"/>',qq:'<path d="M3 3v18h19M4 20L21 3"/><path d="M4 20l10-6 4-9 3-3" stroke-width="2"/>',network:'<path d="M5 5l14 14M5 19L19 5M5 5h14v14H5Z"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="19" r="2"/>'};return `<svg viewBox="0 0 26 26" aria-hidden="true">${shapes[key]||shapes.effect}</svg>`}
function gallery(){const a=active(),index=items.findIndex(x=>x.key===selected);return `<section id="figureWelcome" class="figure-welcome" data-no-i18n aria-label="${e(t('title'))}"><div class="figure-welcome-start"><div><strong>${t('yourResults')}</strong><p>${t('startNote')}</p></div><div class="figure-welcome-start-actions"><button class="button primary" type="button" data-view="history">${t('saved')}</button><button class="button" type="button" data-view="gwas">${t('importResults')}</button></div></div><div class="figure-welcome-heading"><span class="figure-welcome-example"><i aria-hidden="true"></i>${t('example')}</span><div class="figure-welcome-tools" data-figure-tools-slot></div></div><div class="figure-welcome-layout"><nav class="figure-welcome-tabs" role="tablist" aria-orientation="vertical" aria-label="${e(t('choose'))}"><span class="figure-welcome-directory">${t('choose')}</span>${items.map(x=>`<button id="figureWelcomeTab-${x.key}" role="tab" aria-selected="${x.key===selected}" aria-controls="figureWelcomePanel" tabindex="${x.key===selected?'0':'-1'}" data-figure-preview="${x.key}">${icon(x.key)}<span>${t(x.key)}</span></button>`).join('')}</nav><div class="figure-welcome-mobile"><label for="figureWelcomeSelect">${t('choose')}</label><div><button data-figure-step="-1" aria-label="${e(t('previous'))}">←</button><select id="figureWelcomeSelect">${items.map(x=>`<option value="${x.key}" ${x.key===selected?'selected':''}>${t(x.key)}</option>`).join('')}</select><button data-figure-step="1" aria-label="${e(t('next'))}">→</button></div></div><div id="figureWelcomePanel" class="figure-welcome-panel" role="tabpanel" aria-labelledby="figureWelcomeTab-${a.key}"><div class="figure-welcome-caption"><div><span class="figure-welcome-number">${String(index+1).padStart(2,'0')} / ${String(items.length).padStart(2,'0')}</span><h2>${t(a.key)}</h2><p>${t(a.note)}</p></div><button class="figure-welcome-expand" data-figure-preview-open aria-label="${e(t('expand')+': '+t(a.key))}">⤢ <span>${t('expand')}</span></button></div><button class="figure-welcome-image" data-figure-preview-open aria-label="${e(t('expand')+': '+t(a.key))}"><img src="${base+a.file}.svg" alt="${e(t('example')+' — '+t(a.key))}" loading="eager" decoding="async"></button><div class="figure-welcome-downloads"><span>${t('figureFiles')}</span><nav aria-label="${e(t('figureFiles'))}"><a href="${base+a.file}.svg" download>SVG ↓</a><a href="${base+a.file}.pdf" download>PDF ↓</a><a href="${base+a.file}.png" download>PNG ↓</a></nav><nav class="figure-welcome-supporting" aria-label="${e(t('supporting'))}"><a href="${base+a.file}.data.tsv" download title="TSV" data-figure-source-data>${t('sourceData')} ↓</a><a href="${base+a.file}.caption.txt" download title="TXT" data-figure-caption>${t('caption')} ↓</a></nav></div></div></div></section>`}
const announce=()=>document.dispatchEvent(new CustomEvent('oryvia-figure-welcome-rendered'));
Object.assign(words,{
 paperTitle:['论文原图复算 · 番茄区域关联','論文原圖複算 · 番茄區域關聯','Published example · tomato locus','Exemple publié · locus de la tomate','Ejemplo publicado · locus de tomate','Argitaratutako adibidea · tomatearen locusa','Exemple publicat · locus de tomàquet'],
 paperCaption:['同一个位点，上排 MLM 显示 117 个 SNP 和 3 个结构变异，下排 LASSO 显示 3 个结构变异。圆点和三角形区分变异类型；两条虚线分别对应各模型的阈值。','同一個基因座，上排 MLM 顯示 117 個 SNP 和 3 個結構變異，下排 LASSO 顯示 3 個結構變異。圓點和三角形區分變異類型；兩條虛線分別對應各模型的閾值。','At the same locus, MLM shows 117 SNPs and 3 structural variants. LASSO shows 3 structural variants. Symbols identify variant classes and dashed lines mark model-specific thresholds.','Au même locus, le MLM montre 117 SNP et 3 variants structuraux, et le LASSO 3 variants structuraux. Les symboles distinguent les classes et les pointillés indiquent le seuil de chaque modèle.','En el mismo locus, MLM muestra 117 SNP y 3 variantes estructurales; LASSO muestra 3 variantes estructurales. Los símbolos indican la clase y las líneas discontinuas el umbral de cada modelo.','Locus berean, MLMk 117 SNP eta 3 egitura-aldaera erakusten ditu, eta LASSOk 3 egitura-aldaera. Ikurrek klasea bereizten dute eta lerro etenek ereduaren atalasea.','Al mateix locus, MLM mostra 117 SNP i 3 variants estructurals; LASSO mostra 3 variants estructurals. Els símbols indiquen la classe i les línies discontínues el llindar de cada model.'],
 paperLink:['论文图 3c','論文圖 3c','Original Fig. 3c','Figure 3c originale','Figura 3c original','Jatorrizko 3c irudia','Figura 3c original']
});
Object.assign(words,{
 redraw:['按原始数据重绘','依原始資料重繪','Redrawn from data','Tracé d’après les données','Reconstrucción con datos','Datuetatik marraztua','Reconstrucció amb dades'],
 publisherPanel:['期刊原图（裁切）','期刊原圖（裁切）','Published panel (crop)','Panneau publié (recadré)','Panel publicado (recorte)','Argitaratutako panela (mozketa)','Panell publicat (retall)'],
 benchmarkTitle:['论文原图复算 · 11 种方法的基准比较','論文原圖複算 · 11 種方法的基準比較','Published benchmark · 11 methods','Comparaison publiée · 11 méthodes','Comparación publicada · 11 métodos','Argitaratutako konparazioa · 11 metodo','Comparació publicada · 11 mètodes'],
 benchmarkCaption:['五个数据集，共 268 次运行。黑点表示每次运行，柱高表示均值，误差线表示重复之间的标准差。NA 表示论文未报告该组合的结果。','五個資料集，共 268 次執行。黑點表示每次執行，柱高表示平均值，誤差線表示重複之間的標準差。NA 表示論文未報告該組合的結果。','Across five datasets, dots show 268 runs. Bars show means and whiskers show standard deviations across repeats. NA marks an unreported combination.','Sur cinq jeux de données, les points représentent 268 essais. Les barres indiquent les moyennes et les moustaches les écarts-types entre répétitions. NA indique un résultat non publié.','Los puntos representan 268 ejecuciones en cinco conjuntos de datos. Las barras muestran las medias y las líneas, las desviaciones estándar entre repeticiones. NA indica un resultado no publicado.','Puntuek bost datu-multzotako 268 exekuzio adierazten dituzte. Barrek batezbestekoak erakusten dituzte, eta errore-barrek errepikapenen arteko desbideratze estandarrak. NA ikurrak argitaratu gabeko emaitza adierazten du.','Els punts representen 268 execucions en cinc conjunts de dades. Les barres indiquen les mitjanes i les línies, les desviacions estàndard entre repeticions. NA indica un resultat no publicat.'],
 summaryData:['分组统计','分組統計','Group summaries','Statistiques par groupe','Estadísticas por grupo','Taldeen estatistikak','Estadístiques per grup']
});
const publishedPanels=[];
Object.assign(words,{
 comparePanels:['并排看原图和重绘图','並排看原圖和重繪圖','Compare original and redraw','Comparer l’original et le tracé','Comparar el original y el redibujo','Alderatu jatorrizkoa eta berreraikuntza','Compara l’original i el redibuix'],
 errorTitle:['论文图 1a 复算 · 双扰动预测误差','論文圖 1a 複算 · 雙擾動預測誤差','Published Fig. 1a · double-perturbation prediction error','Figure publiée 1a · erreur de prédiction des doubles perturbations','Figura publicada 1a · error de predicción de perturbaciones dobles','Argitaratutako 1a irudia · perturbazio bikoitzen iragarpen-errorea','Figura publicada 1a · error de predicció de pertorbacions dobles'],
 publishedScale:['论文量程（12.5）','論文量程（12.5）','Published range (12.5)','Échelle publiée (12,5)','Escala publicada (12,5)','Argitaratutako eskala (12,5)','Escala publicada (12,5)'],
 fullScale:['完整量程','完整量程','Full range','Échelle complète','Escala completa','Eskala osoa','Escala completa'],
 methodMeans:['各方法均值','各方法平均值','Means by method','Moyennes par méthode','Medias por método','Metodo bakoitzaren batezbestekoa','Mitjanes per mètode'],
 errorCaption:[
  '每个点表示预测与实测基因表达之间的 L₂ 距离，越低越好。论文源表中，9 种方法各有 310 个值（每次划分 62 个，共 5 次）。论文纵轴到 12.5。完整量程显示全部 2,790 个值，包括 CPA 超出 12.5 的 147 个值。',
  '每個點表示預測與實測基因表達之間的 L₂ 距離，越低越好。論文來源資料中，9 種方法各有 310 個值（每次劃分 62 個，共 5 次）。論文縱軸到 12.5。完整量程顯示全部 2,790 個值，包括 CPA 超過 12.5 的 147 個值。',
  'Each point is the L₂ distance between predicted and observed gene expression. Lower is better. The published data contain 310 values for each of nine methods (62 per split, five splits). The published axis ends at 12.5. The full range shows all 2,790 values, including 147 CPA values above 12.5.',
  'Chaque point est la distance L₂ entre les expressions prédites et observées. Une faible valeur indique une meilleure prédiction. Les données publiées comportent 310 valeurs pour chacune des neuf méthodes (62 par partition, cinq partitions). L’axe publié s’arrête à 12,5. L’échelle complète montre les 2 790 valeurs, dont 147 pour CPA au-dessus de 12,5.',
  'Cada punto es la distancia L₂ entre la expresión génica predicha y la observada. Un valor menor indica un error menor. Los datos publicados contienen 310 valores por cada uno de los nueve métodos (62 en cada una de cinco particiones). El eje publicado llega a 12,5. La escala completa muestra los 2790 valores, incluidos los 147 de CPA que superan 12,5.',
  'Puntu bakoitza iragarritako eta behatutako gene-adierazpenen arteko L₂ distantzia da. Zenbat eta txikiagoa, orduan eta hobea. Argitaratutako datuetan, bederatzi metodoetako bakoitzak 310 balio ditu (62 zatiketa bakoitzean, bost zatiketa). Argitaratutako ardatza 12,5eraino doa. Eskala osoak 2.790 balioak erakusten ditu, 12,5etik gorako CPAren 147 balioak barne.',
  'Cada punt indica la distància L₂ entre l’expressió gènica predita i l’observada. Un valor més baix indica menys error. Les dades publicades contenen 310 valors per a cadascun dels nou mètodes (62 en cadascuna de cinc particions). L’eix publicat arriba a 12,5. L’escala completa mostra els 2.790 valors, inclosos els 147 de CPA superiors a 12,5.'
 ]
});
function attachReaderLink(link,entries,key,commit){
 link.classList.add('figure-paper-reader-link');
 link.setAttribute('aria-haspopup','dialog');
 const label=document.createElement('span');
 label.textContent=t('expand');link.append(label);
 link.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  event.preventDefault();
  openReader(entries,key(),link,commit);
 });
}
function publishedExample(hub){
 const locale=window.OryviaI18n?.locale||'zh-Hans';
 for(const panel of publishedPanels){
  const previous=hub.querySelector(panel.selector);
  if(previous?.dataset.locale===locale)continue;
  const dir='media/figure_atelier/'+panel.directory+'/';
  const versions=panel.versions||[['redraw','figure.svg'],['publisherPanel','original.png']];
  const tables=panel.support||[['sourceData','source.tsv'],...(panel.groups?[['summaryData','groups.tsv']]:[])];
  const support=tables.map(([name,file])=>[t(name),'TSV',dir+file]);
  const sources=[[panel.citation+' · Fig. '+panel.figureId,panel.url],...(panel.sources||[]),['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']];
  const sourceLinks=sources.slice(1).map(([label,url])=>`<a href="${e(url)}" target="_blank" rel="noopener">${e(label)}</a>`).join(' · ');
  const downloads=[...versions,...tables].map(([label,file])=>`<a href="${e(dir+file)}" download>${e(t(label))} · ${e(file.split('.').pop().toUpperCase())} ↓</a>`).join('');
  const block=document.createElement('details');
  block.className='figure-paper-example';block.dataset[panel.key]='';block.dataset.locale=locale;block.dataset.noI18n='';
  block.open=Boolean(previous?.open);
  block.innerHTML=`<summary>${e(t(panel.title))}</summary><figure><a target="_blank" rel="noopener"><img loading="lazy" alt=""></a><figcaption>${e(t(panel.caption))}<small>${e(panel.citation)} · ${sourceLinks}</small></figcaption></figure><nav><a href="${e(panel.url)}" target="_blank" rel="noopener">${e(t('paperLink').replace('3c',panel.figureId))}</a>${downloads}</nav>`;
  const switcher=document.createElement('div');
  switcher.className='figure-paper-switch';switcher.setAttribute('role','group');switcher.setAttribute('aria-label',t(panel.title));
  const link=block.querySelector('figure a');
  const entries=versions.map(([key,file])=>({
   key,title:t(panel.title),note:t(panel.caption),origin:panel.redrawnVersions?.includes(key)?t('redraw')+' · '+t(key):t(key),image:dir+file,sources,files:[[file.split('.').pop(),dir+file]],support
  }));
  const active=previous?.querySelector('.figure-paper-switch [aria-pressed="true"]')?.dataset.version||versions[0][0];
  function showVersion(key){
   const selected=versions.find(item=>item[0]===key);
   const img=block.querySelector('img');img.src=dir+selected[1];img.alt=t(key)+' · '+t(panel.caption);
   link.href=img.src;link.dataset.readerKey=key;
   link.setAttribute('aria-label',t('expand')+' · '+t(panel.title)+' · '+t(key));
   for(const item of switcher.children)item.setAttribute('aria-pressed',String(item.dataset.version===key));
  }
  attachReaderLink(link,entries,()=>link.dataset.readerKey,showVersion);
  const comparison=document.createElement('details');
  comparison.className='figure-paper-comparison';
  const label=document.createElement('summary');label.textContent=t('comparePanels');comparison.append(label);
  const pair=document.createElement('div');pair.className='figure-paper-pair';comparison.append(pair);
  comparison.addEventListener('toggle',()=>{
   if(!comparison.open || pair.childElementCount)return;
   const originals=[entries.find(item=>item.key==='publisherPanel'),entries[0]];
   for(const entry of originals){
    const figure=document.createElement('figure');
    const caption=document.createElement('figcaption');caption.textContent=entry.origin;
    const anchor=document.createElement('a');anchor.href=entry.image;
    const img=document.createElement('img');img.src=entry.image;img.alt=entry.title+' · '+entry.origin;
    anchor.append(img);figure.append(caption,anchor);pair.append(figure);
    attachReaderLink(anchor,entries,()=>entry.key,showVersion);
   }
  });
  block.querySelector('figure').after(comparison);

  for(const [key] of versions){
   const button=document.createElement('button');button.type='button';button.dataset.version=key;button.textContent=t(key);
   button.addEventListener('click',()=>showVersion(key));switcher.append(button);
  }
  block.querySelector('summary').after(switcher);showVersion(active);
  if(previous)previous.replaceWith(block);else hub.append(block);
 }
}
Object.assign(words,{
 validations:['实测结果 · 六项验证','實測結果 · 六項驗證','Measured results · six validation studies','Résultats mesurés · six validations','Resultados medidos · seis validaciones','Neurtutako emaitzak · sei balidazio','Resultats mesurats · sis validacions'],
 fullLegend:['图注与数据出处（中文）','圖註與資料出處（中文）','Figure legends and sources (Chinese)','Légendes et sources (chinois)','Leyendas y fuentes (chino)','Irudi-oinak eta iturriak (txineraz)','Llegendes i fonts (xinès)'],
 case1:['株高预测与历史均值','株高預測與歷史均值','Plant height and the historical mean','Hauteur des plantes et moyenne historique','Altura de planta y media histórica','Landareen altuera eta batezbesteko historikoa','Alçada de les plantes i mitjana històrica'],
 case2:['保留实测速度的收益与代价','保留實測速度的收益與代價','Trade-offs when retaining measured speed','Effets de la conservation de la vitesse mesurée','Coste y beneficio de conservar la velocidad medida','Neurtutako abiadura mantentzearen ondorioak','Cost i benefici de conservar la velocitat mesurada'],
 case3:['水稻群体分布与技术空白','水稻族群分布與技術空白','Rice population distributions and technical blanks','Distributions des populations de riz et blancs techniques','Distribuciones poblacionales del arroz y blancos técnicos','Arroz-populazioen banaketak eta zuri teknikoak','Distribucions poblacionals de l’arròs i blancs tècnics'],
 case4:['松树均值与方差预测','松樹均值與變異數預測','Mean and variance across pine provenances','Moyenne et variance entre provenances de pins','Media y varianza entre procedencias de pino','Batezbestekoa eta bariantza pinuen jatorrien artean','Mitjana i variància entre procedències de pi'],
 case5:['跨平台误差与保留原值','跨平台誤差與保留原值','Cross-platform error and unadjusted values','Erreur entre plateformes et valeurs brutes','Error entre plataformas y valores sin ajustar','Plataformen arteko errorea eta jatorrizko balioak','Error entre plataformes i valors sense ajustar'],
 case6:['FLC 固定位点与 FRI 对照','FLC 固定基因座與 FRI 對照','Fixed FLC instrument and FRI control','Instrument FLC fixé et témoin FRI','Instrumento FLC fijado y control FRI','FLC tresna finkoa eta FRI kontrola','Instrument FLC fixat i control FRI']
});
Object.assign(words,{
 "caseNote1": [
  "美国新季有 321 株，菲律宾湿季有 141 个小区。两种预测对象各自与历史均值比较。",
  "美國新季有 321 株，菲律賓濕季有 141 個小區。兩種預測對象各自與歷史均值比較。",
  "The US trials include 321 plants and the Philippine wet seasons include 141 plots. Each prediction target has its own historical-mean baseline.",
  "Les essais américains comptent 321 plantes et les saisons humides philippines, 141 parcelles. Chaque cible est comparée à sa moyenne historique.",
  "Los ensayos de EE. UU. incluyen 321 plantas y las estaciones húmedas filipinas, 141 parcelas. Cada objetivo se compara con su media histórica.",
  "AEBko saioetan 321 landare daude eta Filipinetako urtaro hezeetan 141 lursail. Helburu bakoitza bere batezbesteko historikoarekin alderatzen da.",
  "Els assaigs dels EUA inclouen 321 plantes i les estacions humides filipines, 141 parcel·les. Cada objectiu es compara amb la seva mitjana històrica."
 ],
 "caseNote2": [
  "在 189 只留出小鼠中，直接保留速度使它的重建误差降到零，其余三个性状误差均增加。",
  "在 189 隻留出小鼠中，直接保留速度使其重建誤差降至零，其餘三個性狀的誤差均增加。",
  "In 189 held-out mice, retaining speed eliminated its reconstruction error and increased error for the other three traits.",
  "Pour 189 souris de validation, conserver la vitesse annule son erreur de reconstruction et augmente celle des trois autres caractères.",
  "En 189 ratones de validación, conservar la velocidad eliminó su error de reconstrucción y aumentó el de los otros tres caracteres.",
  "Balidaziorako 189 saguetan, abiadura zuzenean gordetzeak haren berreraikuntza-errorea ezabatu zuen, eta beste hiru ezaugarrien errorea handitu.",
  "En 189 ratolins de validació, conservar la velocitat va eliminar el seu error de reconstrucció i va augmentar el dels altres tres caràcters."
 ],
 "caseNote3": [
  "两次技术空白实验互换训练与验证角色后，ACTB 的越界率从 32.0% 降至 3.5%，反方向从 0% 升至 4.17%。",
  "兩次技術空白實驗互換訓練與驗證角色後，ACTB 的越界率從 32.0% 降至 3.5%，反方向從 0% 升至 4.17%。",
  "Across technical blanks, the ACTB exceedance rate changed from 32.0% to 3.5% in one transfer direction and from 0% to 4.17% in reverse.",
  "Sur les blancs techniques, le taux de dépassement pour ACTB passe de 32,0 % à 3,5 % dans un sens, et de 0 % à 4,17 % dans l’autre.",
  "En los blancos técnicos, la tasa de excedencia de ACTB pasó del 32,0 % al 3,5 % en un sentido y del 0 % al 4,17 % en el inverso.",
  "Zuri teknikoetan, ACTBren muga gainditzeko tasa % 32,0tik % 3,5era aldatu zen noranzko batean, eta % 0tik % 4,17ra bestean.",
  "En els blancs tècnics, la taxa de superació d’ACTB va passar del 32,0 % al 3,5 % en un sentit i del 0 % al 4,17 % en l’altre."
 ],
 "caseNote4": [
  "五个留出种源中，两个种源的方差预测更适合比例模型。",
  "五個留出種源中，兩個種源的變異數預測較適合比例模型。",
  "Two of five held-out pine provenances favoured the proportional variance model.",
  "Deux des cinq provenances de pins en validation favorisent le modèle de variance proportionnelle.",
  "Dos de las cinco procedencias de pino en validación favorecieron el modelo de varianza proporcional.",
  "Balidaziorako bost pinu-jatorrietatik bitan bariantza proportzionalaren eredua hobeto moldatu zen.",
  "Dues de les cinc procedències de pi en validació van afavorir el model de variància proporcional."
 ],
 "caseNote5": [
  "拟南芥中，掩蔽风险位点在两个投影方向都降低了群体中心误差，却同时增加了个体误差。",
  "擬南芥中，遮蔽風險基因座在兩個投影方向都降低了族群中心誤差，卻同時增加了個體誤差。",
  "In Arabidopsis, masking markers reduced population-centre error and increased individual error in both projection directions.",
  "Chez Arabidopsis, masquer les marqueurs réduit l’erreur du centre de la population et augmente l’erreur individuelle dans les deux sens de projection.",
  "En Arabidopsis, enmascarar marcadores redujo el error del centro poblacional y aumentó el error individual en ambas direcciones.",
  "Arabidopsisen, markatzaileak ezkutatzeak populazio-zentroaren errorea txikitu eta banakoen errorea handitu zuen bi proiekzio-noranzkoetan.",
  "En Arabidopsis, emmascarar marcadors va reduir l’error del centre poblacional i augmentar l’error individual en ambdues direccions."
 ],
 "caseNote6": [
  "FLC 指定位点的 89 份实测分型均为 T/T，第一阶段 F 无法估计。右图单独检验了五个采集地的 FRI 表达对照。",
  "FLC 指定基因座的 89 份實測分型均為 T/T，第一階段 F 無法估計。右圖另行檢驗五個採集地的 FRI 表達對照。",
  "All 89 observed genotypes at the specified FLC marker were T/T, leaving its first-stage F undefined. The FRI expression contrast uses five collection sites.",
  "Les 89 génotypes observés au marqueur FLC sont T/T. Le F de première étape est indéfini. Le contraste d’expression FRI porte sur cinq sites.",
  "Los 89 genotipos observados en el marcador FLC fueron T/T. Su F de primera etapa queda indefinida. El contraste de expresión FRI incluye cinco sitios.",
  "FLC markatzaileko 89 genotipo behatuak T/T ziren. Lehen etapako F ezin da estimatu. FRI adierazpenaren kontrasteak bost bilketa-gune hartzen ditu.",
  "Els 89 genotips observats al marcador FLC eren T/T. La F de primera etapa queda indefinida. El contrast d’expressió FRI inclou cinc llocs."
 ]
});
// Dataset identifiers and references are shared with validation/figure-legends.zh.md.
const validationSources=[
 [['Zenodo 21775417','https://zenodo.org/records/21775417'],['Zenodo 21539862','https://zenodo.org/records/21539862'],['Dryad j9kd51ctd','https://doi.org/10.5061/dryad.j9kd51ctd']],
 [['Bailey et al.','https://doi.org/10.1111/j.1601-183X.2008.00415.x'],['4_Bailey2008.csv','https://raw.githubusercontent.com/rcorty/mvqtl_reanalyses_Bailey_Kumar_supporting_files/e07404a808c2f587e58926da1370840ae85156a8/4_Bailey2008.csv']],
 [['RDP1','https://doi.org/10.1038/ncomms1467'],['RDP2','https://doi.org/10.1038/ncomms10532'],['Figshare 7860092.v1','https://doi.org/10.6084/m9.figshare.7860092.v1']],
 [['R · Loblolly','https://stat.ethz.ch/R-manual/R-devel/library/datasets/html/Loblolly.html']],
 [['RDP2','https://doi.org/10.1038/s41467-018-05538-1'],['Arabidopsis · Nature Genetics','https://doi.org/10.1038/ng.1042'],['1001 Genomes','https://1001genomes.org/']],
 [['Nature Plants','https://doi.org/10.1038/s41477-026-02352-2'],['ENA ERZ1886920','https://www.ebi.ac.uk/ena/browser/view/ERZ1886920'],['FRI · Nature Communications','https://doi.org/10.1038/s41467-022-28800-z']]
];
function validationGallery(hub){
 const locale=window.OryviaI18n?.locale||'zh-Hans';
 const previous=hub.querySelector('[data-figure-validations]');
 if(previous?.dataset.locale===locale)return;
 const block=document.createElement('details');
 block.className='figure-paper-example figure-validation';block.dataset.figureValidations='';block.dataset.locale=locale;block.dataset.noI18n='';
 const current=previous?.querySelector('select')?.value||'1';
 block.open=Boolean(previous?.open);
 block.innerHTML='<summary>'+e(t('validations'))+'</summary><select aria-label="'+e(t('validations'))+'">'+Array.from({length:6},(_,i)=>'<option value="'+(i+1)+'">'+e(t('case'+(i+1)))+'</option>').join('')+'</select><figure><a target="_blank" rel="noopener"><img loading="lazy" aria-describedby="figureCaseCaption"></a><figcaption id="figureCaseCaption" aria-live="polite"></figcaption></figure><nav><a download>SVG ↓</a><a download>'+e(t('sourceData'))+' · TSV ↓</a><a href="media/figure_atelier/validation/figure-legends.zh.md" download>'+e(t('fullLegend'))+'</a></nav>';
 const select=block.querySelector('select');select.value=current;
 const link=block.querySelector('figure a');
 const entries=validationSources.map((sources,i)=>{
  const key=String(i+1),path=base+'validation/case-'+key;
  return {key,title:t('case'+key),note:t('caseNote'+key),origin:t('validations'),image:path+'.svg',sources,
   files:[['svg',path+'.svg']],support:[[t('sourceData'),'TSV',path+'.tsv'],[t('fullLegend'),'MD',base+'validation/figure-legends.zh.md']]};
 });
 function display(){
  const path='media/figure_atelier/validation/case-'+select.value;
  const img=block.querySelector('img');img.src=path+'.svg';img.alt=t('case'+select.value);
  block.querySelector('figcaption').textContent=t('caseNote'+select.value);
  link.href=img.src;link.setAttribute('aria-label',t('expand')+' · '+img.alt);
  const [svg,tsv]=block.querySelectorAll('nav a[download]');svg.href=path+'.svg';tsv.href=path+'.tsv';
 }
 attachReaderLink(link,entries,()=>select.value,key=>{select.value=key;display()});
 select.addEventListener('change',display);display();
 if(previous)previous.replaceWith(block);else hub.append(block);
}
function mount(){if(typeof S==='undefined'||S.view!=='figures')return;const hub=document.querySelector('.figure-source-hub');if(!hub)return;publishedExample(hub);validationGallery(hub);const ready=window.OryviaFigureSources?.sources?.().some(x=>x.ready);if(ready){hub.querySelector('#figureWelcome')?.remove();hub.classList.remove('figure-welcome-empty');return}if(hub.querySelector('#figureWelcome'))return;hub.classList.add('figure-welcome-empty');hub.querySelector('header')?.insertAdjacentHTML('afterend',gallery());announce()}
function refresh(focus){const host=document.querySelector('#figureWelcome');if(!host)return;host.outerHTML=gallery();if(focus){const target=matchMedia('(max-width:760px)').matches?'#figureWelcomeSelect':`#figureWelcomeTab-${selected}`;document.querySelector(target)?.focus({preventScroll:true})}announce()}
function select(key,focus=false){if(!items.some(x=>x.key===key))return false;selected=key;refresh(focus);return true}
function close(){
 if(reader?.dialog.open)reader.dialog.close();
}
// Older home-page panels share a native dialog with unrelated tools. Upgrade
// only their original image, leaving its caption and file links in place.
const legacyDialog=document.getElementById('dialog');
if(legacyDialog){
 new MutationObserver(()=>{
  if(!legacyDialog.open)return;
  const body=legacyDialog.querySelector('#dialogBody');
  const img=body?.querySelector('.example-original > img, .ws-expanded-figure > img, :scope > img[src*="scientific_previews/"]');
  if(!img)return;
  if(img.parentElement===body){
   const figure=document.createElement('figure');
   figure.className='example-original';img.replaceWith(figure);figure.append(img);
  }
  const tools=document.createElement('div');
  tools.className='legacy-figure-tools';tools.setAttribute('role','group');tools.setAttribute('aria-label',t('zoom'));
  const area=document.createElement('div');
  area.className='legacy-figure-image';area.setAttribute('role','region');area.setAttribute('aria-labelledby','dialogTitle');area.tabIndex=0;
  img.replaceWith(tools,area);area.append(img);
  for(const mode of ['fit','detail']){
   const button=document.createElement('button');
   button.type='button';button.textContent=t(mode);button.dataset.legacyZoom=mode;
   button.setAttribute('aria-pressed',String(mode==='fit'));
   tools.append(button);
  }
  tools.addEventListener('click',event=>{
   const mode=event.target.closest('button')?.dataset.legacyZoom;
   if(!mode)return;
   area.classList.toggle('is-detail',mode==='detail');
   for(const button of tools.children)button.setAttribute('aria-pressed',String(button.dataset.legacyZoom===mode));
   area.scrollTo(0,0);
  });
 }).observe(legacyDialog,{attributes:true,attributeFilter:['open']});
}
function open(key,trigger=document.activeElement){
 const galleryAtOpen=selected;
 const entries=items.map(item=>{
  const prefix=base+item.file+'.';
  return {key:item.key,title:t(item.key),note:t(item.note),origin:t('example'),image:prefix+'svg',
   files:['svg','pdf','png'].map(ext=>[ext,prefix+ext]),support:[[t('sourceData'),'TSV',prefix+'data.tsv'],[t('caption'),'TXT',prefix+'caption.txt']]};
 });
 openReader(entries,key||selected,trigger,key=>{if(key!==galleryAtOpen)select(key)});
}
function openReader(entries,key,trigger,commit){
 if(reader?.dialog.open){
  const next=reader.entries.find(x=>x.key===key);
  if(next)reader.showFigure(next,true);
  return;
 }
 if(reader)reader.dialog.remove();
 const initial=entries.find(x=>x.key===key)||entries[0];
 const dialog=document.createElement('dialog');
 dialog.id='figureWelcomeDialog';
 dialog.className='figure-welcome-dialog';
 dialog.dataset.noI18n='';
 dialog.setAttribute('aria-labelledby','figureReaderTitle');
 dialog.setAttribute('aria-describedby','figureReaderCaption');
 dialog.innerHTML=`
  <header class="figure-reader-head">
   <div class="figure-reader-heading"><span class="figure-reader-origin"></span><h2 id="figureReaderTitle"></h2></div>
   <div class="figure-reader-navigation" role="group" aria-label="${e(t('choose'))}">
    <button type="button" data-reader-step="-1" aria-label="${e(t('previous'))}" title="${e(t('previous'))}">‹</button>
    <output id="figureReaderPosition" aria-live="off"></output>
    <button type="button" data-reader-step="1" aria-label="${e(t('next'))}" title="${e(t('next'))}">›</button>
   </div>
   <button type="button" class="figure-reader-close" data-figure-preview-close aria-label="${e(t('close'))}" title="${e(t('close'))}" autofocus>×</button>
  </header>
  <div class="figure-reader-layout">
   <div class="figure-reader-workspace">
    <div class="figure-welcome-dialog-toolbar" role="group" aria-label="${e(t('zoom'))}">
     <span aria-hidden="true">${e(t('zoom'))}</span>
     <button type="button" data-figure-zoom="fit" aria-pressed="true">${e(t('fit'))}</button>
     <button type="button" data-figure-zoom="detail" aria-pressed="false">${e(t('detail'))}</button>
    </div>
    <div class="figure-welcome-dialog-image" role="region" aria-labelledby="figureReaderTitle" tabindex="0"><img alt=""></div>
   </div>
   <aside class="figure-reader-notes">
    <div class="figure-reader-caption"><h3>${e(t('caption'))}</h3><p id="figureReaderCaption"></p><div class="figure-reader-sources"></div></div>
    <section><h3>${e(t('figureFiles'))}</h3><div class="figure-reader-formats"></div></section>
    <section class="figure-reader-support"><h3>${e(t('supporting'))}</h3><div></div></section>
   </aside>
  </div>
  <div class="figure-reader-announcement" role="status" aria-atomic="true"></div>`;
 const imageArea=dialog.querySelector('.figure-welcome-dialog-image');
 const img=imageArea.querySelector('img');
 img.addEventListener('load',()=>{
  if(img.naturalWidth && img.naturalHeight){
   imageArea.style.setProperty('--figure-reader-aspect',img.naturalWidth+' / '+img.naturalHeight);
   imageArea.style.setProperty('--figure-reader-ratio',String(img.naturalWidth/img.naturalHeight));
  }
 });
 let current=initial;
 function setZoom(mode){
  imageArea.classList.toggle('is-detail',mode==='detail');
  for(const button of dialog.querySelectorAll('[data-figure-zoom]')){
   button.setAttribute('aria-pressed',String(button.dataset.figureZoom===mode));
  }
  imageArea.scrollTo(0,0);
 }
 function showFigure(item,announceChange){
  current=item;
  const counter=(entries.indexOf(item)+1)+' / '+entries.length;
  dialog.querySelector('#figureReaderTitle').textContent=item.title;
  dialog.querySelector('#figureReaderCaption').textContent=item.note;
  dialog.querySelector('.figure-reader-origin').textContent=item.origin;
  dialog.querySelector('.figure-reader-sources').innerHTML=(item.sources||[]).map(([label,url])=>`<a href="${e(url)}" target="_blank" rel="noopener">${e(label)}</a>`).join('');
  dialog.querySelector('#figureReaderPosition').textContent=counter;
  img.alt=item.title+' · '+item.origin;
  img.src=item.image;
  dialog.querySelector('.figure-reader-formats').innerHTML=item.files.map(([ext,url])=>`<a data-reader-file="${e(ext)}" href="${e(url)}" download>${e(ext.toUpperCase())}</a>`).join('');
  dialog.querySelector('.figure-reader-support > div').innerHTML=item.support.map(([label,ext,url])=>`<a data-reader-file="${e(url.split('/').pop())}" href="${e(url)}" download><span>${e(label)}</span><small>${e(ext)} ↓</small></a>`).join('');
  setZoom('fit');
  if(announceChange)dialog.querySelector('[role="status"]').textContent=item.title+' · '+item.origin+' · '+counter;
 }
 function step(amount){showFigure(entries[(entries.indexOf(current)+amount+entries.length)%entries.length],true)}
 reader={dialog,entries,showFigure};
 dialog.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(button?.hasAttribute('data-figure-preview-close'))close();
  else if(button?.hasAttribute('data-reader-step'))step(Number(button.dataset.readerStep));
  else if(button?.hasAttribute('data-figure-zoom'))setZoom(button.dataset.figureZoom);
  else if(event.target===dialog){
   const r=dialog.getBoundingClientRect();
   if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
  }
 });
 dialog.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.target===imageArea&&imageArea.classList.contains('is-detail'))return;
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();step(event.key==='ArrowLeft'?-1:1)}
 });
 dialog.addEventListener('close',()=>{
  dialog.remove();
  if(reader?.dialog!==dialog)return;
  reader=null;
  commit(current.key);
  const triggerClass=trigger?.classList.contains('figure-welcome-image')?'.figure-welcome-image':'.figure-welcome-expand';
  const restore=trigger?.isConnected?trigger:document.querySelector('#figureWelcome '+triggerClass);
  restore?.focus({preventScroll:true});
 },{once:true});
 document.body.append(dialog);
 showFigure(initial,false);
 dialog.showModal();
}
document.addEventListener('click',ev=>{const tab=ev.target.closest('[data-figure-preview]'),step=ev.target.closest('[data-figure-step]'),opener=ev.target.closest('[data-figure-preview-open]');if(tab)select(tab.dataset.figurePreview,true);else if(step){const i=items.findIndex(x=>x.key===selected);select(items[(i+Number(step.dataset.figureStep)+items.length)%items.length].key,true)}else if(opener)open(undefined,opener)});
document.addEventListener('change',ev=>{if(ev.target.id==='figureWelcomeSelect')select(ev.target.value,true)});
document.addEventListener('keydown',ev=>{if(!ev.target.matches('[data-figure-preview]')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(ev.key))return;ev.preventDefault();let i=items.findIndex(x=>x.key===selected);i=ev.key==='Home'?0:ev.key==='End'?items.length-1:(i+(['ArrowRight','ArrowDown'].includes(ev.key)?1:-1)+items.length)%items.length;select(items[i].key,true)});
window.addEventListener('oryvia-language-changed',()=>{close();queueMicrotask(()=>{document.querySelector('#figureWelcome')?.remove();mount()})});
const original=render;render=function(){const result=original.apply(this,arguments);mount();return result};
window.OryviaFigureWelcome={mount,select,open,close,getSelected:()=>selected,gallery,translations:words,items:items.map(x=>({...x}))};mount();
})();
