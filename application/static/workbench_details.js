/* Display controls use only rendered values; analysis state and original tables are unchanged. */
(() => {
 'use strict';
 const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const L={
  drop:['拖入文件，或点击选择','拖入檔案，或點選選取','Drop files here, or browse','Déposez des fichiers ou parcourez','Arrastre archivos o selecciónelos','Arrastatu fitxategiak edo aukeratu','Arrossegueu fitxers o seleccioneu-los'],
  browse:['选择文件','選取檔案','Browse files','Parcourir','Elegir archivos','Aukeratu fitxategiak','Tria fitxers'],
  file:['选择数据','選取資料','Choose data','Choisir les données','Elegir datos','Aukeratu datuak','Tria dades'],
  map:['核对行列','核對行欄','Map columns','Associer les colonnes','Asignar columnas','Parekatu zutabeak','Assigna columnes'],
  review:['预览与确认','預覽與確認','Review and confirm','Vérifier et confirmer','Revisar y confirmar','Berrikusi eta berretsi','Revisa i confirma'],
  steps:['导入进度','匯入進度','Import progress','Progression de l’import','Progreso de importación','Inportazinoaren aurrerapena','Progrés d’importació'],
  sourceEdit:['查看或更换来源','檢視或更換來源','Review or change source','Vérifier ou changer la source','Revisar o cambiar origen','Berrikusi edo aldatu iturria','Revisa o canvia la font'],
  collapse:['收起','收合','Collapse','Réduire','Contraer','Tolestu','Replega'],
  fileKinds:['表格、VCF、PLINK、参考注释','表格、VCF、PLINK、參考註解','Tables, VCF, PLINK, reference annotations','Tables, VCF, PLINK, annotations','Tablas, VCF, PLINK, anotaciones','Taulak, VCF, PLINK, anotazinoak','Taules, VCF, PLINK, anotacions'],
  columnSearch:['查找列名','尋找欄名','Find columns','Rechercher une colonne','Buscar columnas','Bilatu zutabeak','Cerca columnes'],
  selectShown:['选择可见列','選取可見欄','Select visible columns','Sélectionner les colonnes visibles','Seleccionar columnas visibles','Hautatu ikusgai dagozan zutabeak','Selecciona columnes visibles'],
  clearShown:['取消可见列','取消可見欄','Clear visible columns','Désélectionner les colonnes visibles','Quitar columnas visibles','Kendu ikusgai dagozan zutabeak','Desmarca columnes visibles'],
  selected:['列已选','欄已選','columns selected','colonnes sélectionnées','columnas seleccionadas','zutabe hautatuta','columnes seleccionades'],
  find:['查找当前页','尋找目前頁面','Find on this page','Rechercher dans cette page','Buscar en esta página','Bilatu orrialde honetan','Cerca en aquesta pàgina'],
  shown:['当前页行数','目前頁面列數','Rows on this page','Lignes de cette page','Filas de esta página','Orrialde honetako lerroak','Files d’aquesta pàgina'],
  copy:['复制可见行','複製可見列','Copy visible rows','Copier les lignes visibles','Copiar filas visibles','Kopiatu ikusgai dagozan lerroak','Copia files visibles'],
  copied:['已复制','已複製','Copied','Copié','Copiado','Kopiatuta','Copiat'],
  copyFailed:['无法复制，请选择内容手动复制','無法複製，請選取內容手動複製','Select the text to copy manually','Sélectionnez le texte pour le copier','Seleccione el texto para copiarlo','Hautatu testua eskuz kopiatzeko','Seleccioneu el text per copiar-lo'],
  compact:['紧凑行距','緊湊行距','Compact rows','Lignes compactes','Filas compactas','Lerro trinkoak','Files compactes'],
  details:['查看字段','檢視欄位','Inspect fields','Voir les champs','Ver campos','Ikusi eremuak','Mostra camps'],
  row:['记录详情','紀錄詳情','Record details','Détail de l’enregistrement','Detalle del registro','Erregistroaren xehetasunak','Detall del registre'],
  displayed:['当前表格显示的字段与数值','目前表格顯示的欄位與數值','Fields and values displayed in this table','Champs et valeurs affichés dans cette table','Campos y valores mostrados en esta tabla','Taula honetan erakutsitako eremuak eta balioak','Camps i valors mostrats en aquesta taula'],
  copyRow:['复制这条记录','複製這筆紀錄','Copy this record','Copier cet enregistrement','Copiar este registro','Kopiatu erregistro hau','Copia aquest registre'],
  previous:['上一条','上一筆','Previous record','Enregistrement précédent','Registro anterior','Aurreko erregistroa','Registre anterior'],
  next:['下一条','下一筆','Next record','Enregistrement suivant','Registro siguiente','Hurrengo erregistroa','Registre següent'],
  close:['关闭','關閉','Close','Fermer','Cerrar','Itxi','Tanca'],
  empty:['当前页没有匹配项','目前頁面沒有符合項目','No matches on this page','Aucun résultat dans cette page','Sin coincidencias en esta página','Ez dago bat datorrenik orrialde honetan','Cap coincidència en aquesta pàgina'],
  reset:['清除查找','清除搜尋','Clear search','Effacer la recherche','Borrar búsqueda','Garbitu bilaketa','Esborra la cerca'],
  left:['向左查看列','向左檢視欄','Scroll columns left','Défiler vers la gauche','Desplazar columnas a la izquierda','Joan ezkerreko zutabeetara','Desplaça les columnes a l’esquerra'],
  right:['向右查看列','向右檢視欄','Scroll columns right','Défiler vers la droite','Desplazar columnas a la derecha','Joan eskumako zutabeetara','Desplaça les columnes a la dreta']
 };
 const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const icon=(type)=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${({upload:'M12 16V3m-5 5 5-5 5 5M4 15v5a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5',search:'M10.5 18a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Zm5.5-2 5 5',copy:'M8 8h12v13H8zM4 16H2V2h12v2',detail:'M5 5h14v14H5zM9 9h6m-6 4h6m-6 4h3'}[type])}"/></svg>`;
 let columnQuery='',columnKey='',dialog,returnFocus;const tableObservers=new Set();
 async function copyText(text,button){
  let ok=false;
  try{await navigator.clipboard.writeText(text);ok=true}catch{}
  if(!ok){const area=document.createElement('textarea');area.value=text;area.style.cssText='position:fixed;left:-9999px;top:0';document.body.append(area);area.select();try{ok=document.execCommand('copy')}catch{}area.remove()}
  const label=button.querySelector('[data-wb-copylabel]')||button,old=label.textContent;label.textContent=t(ok?'copied':'copyFailed');setTimeout(()=>{if(label.isConnected)label.textContent=old},1800);
 }
 const cellText=cell=>cell.innerText.replace(/\s*\n\s*/g,' · ').trim();
 const fields=table=>[...table.tHead.rows[0].cells].filter(c=>!c.classList.contains('wb-inspect-cell')).map(cellText);
 const values=row=>[...row.cells].filter(c=>!c.classList.contains('wb-inspect-cell')).map(cellText);
 const tsv=rows=>rows.map(row=>row.map(v=>String(v??'').replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n');
 function showRecord(table,rows,index,button){
  returnFocus=button||returnFocus;
  if(!dialog){dialog=document.createElement('dialog');dialog.id='wbRecordDialog';dialog.className='wb-record-dialog';dialog.setAttribute('data-no-i18n','');dialog.setAttribute('aria-labelledby','wbRecordTitle');document.body.append(dialog);dialog.addEventListener('click',ev=>{if(ev.target===dialog)dialog.close()});dialog.addEventListener('close',()=>{returnFocus?.isConnected&&returnFocus.focus()})}
  const pagingButton = dialog.querySelector('[data-wb-next]:focus, [data-wb-prev]:focus');
  const names=fields(table),data=values(rows[index]);
  const identifier=rows[index].querySelector('th[scope=row]');
  dialog.innerHTML=`<header><div><small>${t('row')} · ${index+1}/${rows.length}</small><h2 id="wbRecordTitle">${esc(identifier?cellText(identifier):data[0]||t('row'))}</h2></div><button type="button" data-wb-close aria-label="${t('close')}">×</button></header><div class="wb-record-body"><p class="wb-record-note">${t('displayed')}</p><dl>${names.map((name,i)=>`<div><dt>${esc(name)}</dt><dd>${esc(data[i]??'—')}</dd></div>`).join('')}</dl></div><footer><button type="button" data-wb-copyrecord>${icon('copy')}<span data-wb-copylabel>${t('copyRow')}</span></button><div><button type="button" data-wb-prev aria-label="${t('previous')}" ${index===0?'disabled':''}>←</button><button type="button" data-wb-next aria-label="${t('next')}" ${index===rows.length-1?'disabled':''}>→</button></div></footer>`;
  dialog.querySelector('[data-wb-close]').onclick=()=>dialog.close();dialog.querySelector('[data-wb-copyrecord]').onclick=ev=>copyText(tsv([names,data]),ev.currentTarget);
  dialog.querySelector('[data-wb-prev]').onclick=()=>showRecord(table,rows,index-1);dialog.querySelector('[data-wb-next]').onclick=()=>showRecord(table,rows,index+1);
  if(!dialog.open)dialog.showModal();
  else if (pagingButton) {
    const nextDirection = pagingButton.hasAttribute('data-wb-next') ? 'next' : 'prev';
    const chosen = dialog.querySelector('[data-wb-' + nextDirection + ']:enabled') ||
      dialog.querySelector('[data-wb-prev]:enabled, [data-wb-next]:enabled');
    chosen?.focus({preventScroll:true});
  }
 }
 function tableControls(container){
  const table=container.querySelector(':scope > table');if(!table||table.dataset.wbReady||!table.tHead?.rows?.length||!table.tBodies.length)return;
  const rows=[...table.tBodies[0].rows].filter(r=>r.cells.length===table.tHead.rows[0].cells.length&&!r.querySelector('input,select,textarea'));
  if(!rows.length||table.tHead.rows[0].cells.length<2)return;
  table.dataset.wbReady='true';container.classList.add('wb-table-shell');
  const tools=document.createElement('div');tools.className='wb-table-tools';tools.setAttribute('data-no-i18n','');tools.innerHTML=`<label class="wb-table-find">${icon('search')}<input type="search" placeholder="${t('find')}" aria-label="${t('find')}" autocomplete="off"></label><span class="wb-table-count" aria-live="polite"></span><div class="wb-table-actions"><button type="button" data-wb-copy>${icon('copy')}<span data-wb-copylabel>${t('copy')}</span></button><button type="button" class="wb-density" data-wb-density aria-pressed="false" title="${t('compact')}" aria-label="${t('compact')}">≡</button><div class="wb-scroll-controls"><button type="button" data-wb-left aria-label="${t('left')}">‹</button><button type="button" data-wb-right aria-label="${t('right')}">›</button></div></div>`;
  container.before(tools);const empty=document.createElement('p');empty.className='wb-table-empty';empty.setAttribute('data-no-i18n','');empty.hidden=true;empty.innerHTML=`${t('empty')} <button type="button">${t('reset')}</button>`;container.after(empty);
  const header=document.createElement('th');header.className='wb-inspect-cell';header.scope='col';header.innerHTML=`<span class="wb-visually-hidden">${t('details')}</span>`;table.tHead.rows[0].append(header);
  rows.forEach(row=>{const cell=document.createElement('td');cell.className='wb-inspect-cell';cell.innerHTML=`<button type="button" title="${t('details')}" aria-label="${t('details')}: ${esc(values(row)[0])}">${icon('detail')}</button>`;row.append(cell);cell.firstChild.onclick=()=>{const visible=rows.filter(r=>!r.hidden);showRecord(table,visible,visible.indexOf(row),cell.firstChild)}});
  const texts=rows.map(r=>values(r).join(' ').toLocaleLowerCase()),input=tools.querySelector('input');
  function filter(){const q=input.value.trim().toLocaleLowerCase();rows.forEach((row,i)=>row.hidden=q&&!texts[i].includes(q));const n=rows.filter(r=>!r.hidden).length;tools.querySelector('.wb-table-count').textContent=`${n} / ${rows.length}`;tools.querySelector('.wb-table-count').title=t('shown');empty.hidden=n!==0;tools.querySelector('[data-wb-copy]').disabled=n===0}
  input.addEventListener('input',filter);empty.querySelector('button').onclick=()=>{input.value='';filter();input.focus()};
  tools.querySelector('[data-wb-copy]').onclick=ev=>copyText(tsv([fields(table),...rows.filter(r=>!r.hidden).map(values)]),ev.currentTarget);
  tools.querySelector('[data-wb-density]').onclick=ev=>{const on=container.classList.toggle('wb-compact');ev.currentTarget.setAttribute('aria-pressed',on)};
  tools.querySelector('[data-wb-left]').onclick=()=>container.scrollBy({left:-Math.max(160,container.clientWidth*.7),behavior:'smooth'});tools.querySelector('[data-wb-right]').onclick=()=>container.scrollBy({left:Math.max(160,container.clientWidth*.7),behavior:'smooth'});
  const updateScroll=()=>{const max=container.scrollWidth-container.clientWidth;tools.querySelector('.wb-scroll-controls').hidden=max<3;tools.querySelector('[data-wb-left]').disabled=container.scrollLeft<2;tools.querySelector('[data-wb-right]').disabled=container.scrollLeft>=max-2;container.classList.toggle('wb-more-right',max>3&&container.scrollLeft<max-2)};
  container.addEventListener('scroll',updateScroll,{passive:true});const resize=new ResizeObserver(()=>{if(container.isConnected)updateScroll();else resize.disconnect()});resize.observe(container);tableObservers.add({container,resize});filter();updateScroll();
 }
 function uploadControl(input){
  if(!input||input.dataset.wbReady)return;const label=input.closest('label');if(!label)return;
  input.dataset.wbReady='true';label.classList.add('wb-upload-zone');label.setAttribute('data-no-i18n','');label.setAttribute('role','button');label.setAttribute('aria-label',t('browse'));label.setAttribute('aria-disabled',String(input.disabled));label.tabIndex=input.disabled?-1:0;
  [...label.childNodes].filter(n=>n!==input).forEach(n=>n.remove());input.classList.add('wb-native-file');input.tabIndex=-1;input.setAttribute('aria-label',t('browse'));
  const kind=input.id==='intakeFiles'?window.OryviaIntake?.state.role:'';
  const formats=({phenotype:'XLS · XLSX · CSV · TSV',genotype:'VCF · PLINK · XLSX · CSV · TSV',haplotype:'XLS · XLSX · CSV · TSV',annotation:'FASTA · GFF3 · GTF · NCBI ZIP'}[kind]||t('fileKinds'));
  const body=document.createElement('span');body.className='wb-upload-body';body.innerHTML=`<span class="wb-upload-icon">${icon('upload')}</span><span><strong>${t('drop')}</strong><small>${esc(formats)}</small></span><span class="wb-upload-browse">${t('browse')}</span>`;label.prepend(body);
  label.addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)&&ev.target===label){ev.preventDefault();if(!input.disabled)input.click()}});
  let depth=0;label.addEventListener('dragenter',ev=>{ev.preventDefault();depth++;if(!input.disabled)label.classList.add('wb-dragover')});label.addEventListener('dragover',ev=>{ev.preventDefault();ev.dataTransfer.dropEffect=input.disabled?'none':'copy'});label.addEventListener('dragleave',()=>{if(--depth<=0){depth=0;label.classList.remove('wb-dragover')}});
  label.addEventListener('drop',ev=>{ev.preventDefault();depth=0;label.classList.remove('wb-dragover');if(input.disabled||!ev.dataTransfer.files.length)return;try{input.files=ev.dataTransfer.files;input.dispatchEvent(new Event('change',{bubbles:true}))}catch{input.click()}});
 }
 function intakeSteps(){const root=document.querySelector('.data-intake'),I=window.OryviaIntake?.state;if(!root||!I||root.querySelector('.wb-intake-steps'))return;const stage=I.status?3:I.preview?2:I.scan?1:0;const bar=document.createElement('ol');bar.className='wb-intake-steps';bar.setAttribute('data-no-i18n','');bar.setAttribute('aria-label',t('steps'));bar.innerHTML=['file','map','review'].map((k,i)=>`<li class="${i<stage?'is-complete':i===stage?'is-current':''}" ${i===Math.min(stage,2)?'aria-current="step"':''}><span>${i<stage?'✓':String(i+1).padStart(2,'0')}</span>${t(k)}</li>`).join('');root.querySelector(':scope > header')?.after(bar)}
 function sourceSummary(){const root=document.querySelector('.data-intake'),I=window.OryviaIntake?.state,panel=root?.querySelector(':scope > .intake-panel');if(!panel||!I?.scan||!I.source||panel.querySelector('.wb-source-summary'))return;panel.classList.add('wb-source-collapsed');const box=document.createElement('div');box.className='wb-source-summary';box.setAttribute('data-no-i18n','');box.innerHTML=`<div><strong>${esc(I.source.name)}</strong><span>${esc(window.OryviaIntake.t(I.role))}</span></div><button type="button" aria-expanded="false">${t('sourceEdit')} ↓</button>`;panel.querySelector('h2').after(box);box.querySelector('button').onclick=ev=>{const closed=panel.classList.toggle('wb-source-collapsed');ev.currentTarget.textContent=t(closed?'sourceEdit':'collapse')+(closed?' ↓':' ↑');ev.currentTarget.setAttribute('aria-expanded',String(!closed))}}
 function columns(){const group=document.querySelector('.data-intake .intake-columns:has([data-iv])'),I=window.OryviaIntake?.state;if(!group||!I||group.querySelector('.wb-column-tools'))return;
  const key=I.source?.upload_id+':'+I.role;if(key!==columnKey){columnKey=key;columnQuery=''}
  const tools=document.createElement('div');tools.className='wb-column-tools';tools.setAttribute('data-no-i18n','');tools.innerHTML=`<label>${icon('search')}<input type="search" value="${esc(columnQuery)}" aria-label="${t('columnSearch')}" placeholder="${t('columnSearch')}"></label><span>${I.config.value_columns.length} ${t('selected')}</span><button type="button" data-wb-select>${t('selectShown')}</button><button type="button" data-wb-clear>${t('clearShown')}</button>`;group.querySelector('legend').after(tools);
  const labels=[...group.querySelectorAll(':scope > label')],filter=()=>labels.forEach(l=>l.hidden=!l.textContent.toLocaleLowerCase().includes(columnQuery.toLocaleLowerCase()));filter();tools.querySelector('input').oninput=ev=>{columnQuery=ev.target.value;filter()};
  function change(on){const visible=labels.filter(l=>!l.hidden).map(l=>l.querySelector('[data-iv]')).filter(c=>c&&!c.disabled).map(c=>+c.dataset.iv);const chosen=new Set(I.config.value_columns);visible.forEach(i=>on?chosen.add(i):chosen.delete(i));I.config.value_columns=[...chosen].sort((a,b)=>a-b);I.preview=null;window.OryviaIntake.render()}
  tools.querySelector('[data-wb-select]').onclick=()=>change(true);tools.querySelector('[data-wb-clear]').onclick=()=>change(false);
 }
 function enhance(){for(const record of tableObservers)if(!record.container.isConnected){record.resize.disconnect();tableObservers.delete(record)}const root=document.querySelector('#app');if(!root)return;if(!root.querySelector('[data-intake-native]')){uploadControl(root.querySelector('#intakeFiles'));intakeSteps();sourceSummary()}uploadControl(root.querySelector('#wfFiles'));columns();root.querySelectorAll('.intake-table,.wr-table').forEach(tableControls)}
 let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;enhance()})}
 const app=document.querySelector('#app');if(app)new MutationObserver(schedule).observe(app,{childList:true,subtree:true});window.addEventListener('oryvia-language-changed',()=>{if(dialog?.open)dialog.close();schedule()});window.addEventListener('hashchange',()=>{if(dialog?.open)dialog.close()});schedule();
 window.OryviaWorkbenchDetails={refresh:enhance,translations:L,showRecord};
})();
