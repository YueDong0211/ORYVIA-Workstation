/* Local tool preferences and accessible navigation. No analysis state is changed. */
(()=>{'use strict';
const overlay=document.querySelector('#navigatorOverlay'),panel=overlay?.querySelector('.navigator-panel'),grid=panel?.querySelector('.navigator-grid');
if(!panel||!grid)return;
const languages=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const copy={
 title:['工具库','工具庫','Tool library','Bibliothèque d’outils','Biblioteca de herramientas','Tresnen liburutegia','Biblioteca d’eines'],
 subtitle:['按任务浏览，或搜索方法与文件类型。','依任務瀏覽，或搜尋方法及檔案類型。','Browse by task, method or file type.','Parcourir par tâche, méthode ou format de fichier.','Explorar por tarea, método o formato de archivo.','Arakatu zereginaren, metodoaren edo fitxategi motaren arabera.','Explora per tasca, mètode o format de fitxer.'],
 placeholder:['搜索工具、方法或格式…','搜尋工具、方法或格式…','Search tools, methods or formats…','Rechercher un outil, une méthode, un format…','Buscar herramientas, métodos o formatos…','Bilatu tresnak, metodoak edo formatuak…','Cerca eines, mètodes o formats…'],
 all:['全部','全部','All','Tous','Todas','Guztiak','Totes'],
 saved:['收藏','收藏','Saved','Favoris','Favoritas','Gogokoak','Preferides'],
 recent:['最近使用','最近使用','Recent','Récents','Recientes','Azkenak','Recents'],
 save:['收藏工具','收藏工具','Save tool','Ajouter aux favoris','Guardar herramienta','Gorde tresna','Desa l’eina'],
 unsave:['取消收藏','取消收藏','Remove from saved','Retirer des favoris','Quitar de favoritas','Kendu gogokoetatik','Treu de preferides'],
 cards:['卡片视图','卡片檢視','Card view','Vue en cartes','Vista de tarjetas','Txartel-ikuspegia','Vista de targetes'],
 list:['列表视图','清單檢視','List view','Vue en liste','Vista de lista','Zerrenda-ikuspegia','Vista de llista'],
 clear:['清除搜索','清除搜尋','Clear search','Effacer la recherche','Borrar búsqueda','Garbitu bilaketa','Esborra la cerca'],
 count:['项工具','項工具','tools','outils','herramientas','tresna','eines'],
 active:['当前页面','目前頁面','Current page','Page actuelle','Página actual','Uneko orria','Pàgina actual'],
 emptySaved:['点击工具旁的星标，即可收藏。','點選工具旁的星號，即可收藏。','Save a tool with its star to keep it here.','Cliquez sur l’étoile d’un outil pour le retrouver ici.','Marca la estrella de una herramienta para guardarla aquí.','Markau tresnaren izarra hemen gordetzeko.','Marca l’estrella d’una eina per desar-la aquí.'],
 emptyRecent:['使用过的工具会显示在这里。','使用過的工具會顯示於此。','Tools you open will appear here.','Les outils ouverts apparaîtront ici.','Las herramientas que abras aparecerán aquí.','Zabaldutako tresnak hemen agertuko dira.','Les eines que obris apareixeran aquí.'],
 empty:['没有匹配的工具。试试方法名称或文件格式。','沒有相符的工具。試試方法名稱或檔案格式。','No matching tool. Try a method name or file format.','Aucun outil trouvé. Essayez une méthode ou un format.','No hay coincidencias. Prueba un método o formato.','Ez dago bat datorren tresnarik. Saiatu metodo edo formatu bategaz.','Cap coincidència. Prova un mètode o format.'],
 reset:['显示全部工具','顯示全部工具','Show all tools','Afficher tous les outils','Mostrar todas las herramientas','Erakutsi tresna guztiak','Mostra totes les eines'],
 shortcut:['方向键浏览 · Enter 打开 · Esc 关闭','方向鍵瀏覽 · Enter 開啟 · Esc 關閉','Arrows to browse · Enter to open · Esc to close','Flèches : parcourir · Entrée : ouvrir · Échap : fermer','Flechas: explorar · Intro: abrir · Esc: cerrar','Geziak: arakatu · Enter: zabaldu · Esc: itxi','Fletxes: explorar · Retorn: obrir · Esc: tancar'],
 close:['关闭工具库','關閉工具庫','Close tool library','Fermer la bibliothèque','Cerrar biblioteca','Itxi liburutegia','Tanca la biblioteca'],
 home:['返回首页','返回首頁','Back to home','Retour à l’accueil','Volver al inicio','Hasierara','Torna a l’inici'],
 allTools:['工具库','工具庫','Tool library','Bibliothèque d’outils','Biblioteca de herramientas','Tresnen liburutegia','Biblioteca d’eines']
};
const t=k=>(copy[k]||copy.title)[Math.max(0,languages.indexOf(window.OryviaI18n?.locale))];
const svg=(paths)=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+paths+'</svg>';
const star=svg('<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9Z"/>');
const icons={all:svg('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>'),saved:star,recent:svg('<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'),cards:svg('<rect x="4" y="4" width="6" height="16" rx="1"/><rect x="14" y="4" width="6" height="16" rx="1"/>'),list:svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.1M4 12h.1M4 18h.1"/>'),clear:svg('<path d="m6 6 12 12M18 6 6 18"/>')};
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
const readList=key=>{const value=read(key,[]);return Array.isArray(value)?value.filter(x=>typeof x==='string'):[]};
let saved=new Set(readList('oryvia-tools-saved-v1')),recent=readList('oryvia-tools-recent-v1').slice(0,12),scope='all';
let view=read('oryvia-tools-layout-v1','cards')==='list'?'list':'cards',returnFocus=null,inertState=[],previousOverflow='',openTimer=null;
const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const aliases={
 'method-library':'贝叶斯 貝葉斯 因果 推断 推斷 posterior Bayesian gformula g-computation CAUSE Mendelian randomization MR',
 'research-chat':'研究 问题 研究对话 chat question methods ikerketa recherche',
 guide:'龙泡泡 龍泡泡 Longpaopao AI 指引',
 'reference-library':'NCBI NIH FASTA FNA GFF GTF assembly reference annotation 参考 基因组 注释 组装',
 'read-mapping':'FASTQ FQ SAM Bowtie2 mapping paired single reads 测序 比对',
 'environment-structure':'AMMI SVD Finlay Wilkinson Wricke environment stability multienvironment GxE 环境 稳定性 双中心化',
 'phenotype-graph':'PCA Fourier graph filter correlation phenotype 表型 傅里叶 图谱 相关 主成分',
 workflow:'GWAS GLM MLM FarmCPU PCA kinship genotype phenotype association 关联 基因型 表型 主成分 亲缘',
 gwas:'GWAS rMVP GEMMA GAPIT PLINK effect SE import 导入 效应',
 intake:'VCF XLS XLSX CSV TSV indel matrix upload transpose 上传 格式 矩阵 转置',
 sources:'VCF XLS XLSX CSV TSV FASTQ NCBI template 模板 来源 上传',
 figures:'Manhattan QQ volcano forest heatmap PDF SVG TIFF plot 曼哈顿 火山 森林 热图 作图',
 genomic:'LD gene GFF GTF annotation interval candidate 基因 注释 区间',
 'candidate-review':'effect credible interval posterior candidate 效应 后验 区间 候选',
 methods:'formula literature citation 公式 文献 方法',
 history:'restore run export history 记录 恢复 导出',
 tutorials:'video tutorial example guide 视频 示例 教程',
 'formula-diy':'DIY formula custom 公式 自定义'
};
const search=panel.querySelector('#appMenuSearch'),searchBox=search.closest('.app-search');
overlay.classList.add('navigation-crafted');
panel.querySelector('.navigator-head').setAttribute('data-no-i18n','');searchBox.setAttribute('data-no-i18n','');
const toolbar=document.createElement('div');toolbar.className='navcraft-toolbar';toolbar.setAttribute('data-no-i18n','');toolbar.innerHTML='<div class="navcraft-scopes"></div><div class="navcraft-views"></div>';searchBox.after(toolbar);
const clear=document.createElement('button');clear.type='button';clear.className='navcraft-clear';clear.innerHTML=icons.clear;searchBox.appendChild(clear);
const count=document.createElement('output');count.className='navcraft-count';count.setAttribute('aria-live','polite');
const foot=panel.querySelector('.navigator-foot');foot.setAttribute('data-no-i18n','');foot.appendChild(count);
const empty=panel.querySelector('.menu-empty');empty.innerHTML='';const emptyText=document.createElement('span'),reset=document.createElement('button');reset.type='button';reset.className='navcraft-reset';empty.append(emptyText,reset);
// Search-only method shortcut. Ordinary browsing keeps its category and tool counts.
const metadataCard=document.createElement('article');
metadataCard.className='navcraft-card';metadataCard.hidden=true;
const metadataButton=document.createElement('button');
metadataButton.type='button';metadataButton.className='navcraft-open';
const metadataLabel=document.createElement('strong');
metadataButton.append(metadataLabel);metadataCard.append(metadataButton);grid.prepend(metadataCard);
metadataButton.addEventListener('click',()=>{
 navigatorToggle(false);
 window.OryviaMethodLibrary.openMetadata();
 requestAnimationFrame(()=>document.getElementById('ml-meta-title')?.focus({preventScroll:false}));
});
function cards(){return [...grid.querySelectorAll('.navigator-tile[data-nav-target]')]}
function decorate(){for(const old of cards()){
 if(old.classList.contains('navcraft-card'))continue;
 const card=document.createElement('article');for(const a of old.attributes)card.setAttribute(a.name,a.value);card.classList.add('navcraft-card');card.removeAttribute('type');
 const open=document.createElement('button');open.type='button';open.className='navcraft-open';while(old.firstChild)open.appendChild(old.firstChild);card.appendChild(open);
 const bookmark=document.createElement('button');bookmark.type='button';bookmark.className='navcraft-bookmark';bookmark.setAttribute('data-no-i18n','');bookmark.dataset.navBookmark=card.dataset.navTarget;bookmark.innerHTML=star;card.appendChild(bookmark);old.replaceWith(card);
 }}
function updateCard(card){const id=card.dataset.navTarget,name=card.querySelector('strong')?.textContent||id,button=card.querySelector('.navcraft-bookmark'),on=saved.has(id);
 button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',t(on?'unsave':'save')+' · '+name);button.title=t(on?'unsave':'save');
 card.dataset.current=String(S.view===id);card.querySelector('.navcraft-open').setAttribute('aria-label',name+(S.view===id?' · '+t('active'):''));
 if(S.view===id)card.querySelector('.navcraft-open').setAttribute('aria-current','page');else card.querySelector('.navcraft-open').removeAttribute('aria-current');
}
function filter(){decorate();const query=normalize(search.value).trim(),words=query.split(/\s+/).filter(Boolean),category=window.OryviaTools?.category||'all';let n=0;
 for(const card of cards()){
  const id=card.dataset.navTarget,allowed=id!=='biological'||S.traitDomain==='disease';
  const text=normalize((card.dataset.search||'')+' '+card.querySelector('.navcraft-open').textContent+' '+(aliases[id]||''));
  const visible=allowed&&(category==='all'||window.OryviaTools?.groupOf(id)===category)&&words.every(w=>text.includes(w))&&(scope==='all'||(scope==='saved'?saved.has(id):recent.includes(id)));
  card.hidden=!visible;card.style.order=String(scope==='recent'?recent.indexOf(id):0);if(visible)n++;updateCard(card);
 }
 const library=window.OryviaMethodLibrary;
 const showMetadata=scope==='all'&&(category==='all'||category==='methods')&&library?.metadataSearch?.(query);
 metadataCard.hidden=!showMetadata;
 if(showMetadata){metadataLabel.textContent=library.metadataTitle();n++}
 clear.hidden=!search.value;count.hidden=!query;count.textContent=query?n+' '+t('count'):'';empty.hidden=n>0;if(!empty.contains(emptyText))empty.replaceChildren(emptyText,reset);emptyText.textContent=!query&&scope==='saved'?t('emptySaved'):!query&&scope==='recent'?t('emptyRecent'):t('empty');
 reset.textContent=t('reset');toolbar.querySelectorAll('[data-nav-scope]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.navScope===scope)));
 panel.dataset.toolLayout=view;toolbar.querySelectorAll('[data-nav-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.navLayout===view)));
 window.OryviaNavigationAtelier?.refreshHierarchy?.();
}
function selectAll(){scope='all';search.value='';panel.querySelector('[data-menu-category="all"]')?.click();filter();search.focus()}
clear.onclick=()=>{search.value='';filter();search.focus()};reset.onclick=selectAll;
toolbar.addEventListener('click',e=>{const s=e.target.closest('[data-nav-scope]'),v=e.target.closest('[data-nav-layout]');if(s){scope=s.dataset.navScope;filter();grid.scrollTop=0}if(v){view=v.dataset.navLayout;write('oryvia-tools-layout-v1',view);filter()}});
overlay.addEventListener('click',e=>{const b=e.target.closest('[data-nav-bookmark]');if(!b)return;e.preventDefault();e.stopImmediatePropagation();const id=b.dataset.navBookmark;saved.has(id)?saved.delete(id):saved.add(id);write('oryvia-tools-saved-v1',[...saved]);filter()},true);
search.addEventListener('input',filter);
function text(){
 panel.querySelector('.navigator-head h2').textContent=t('title');panel.querySelector('.navigator-head p').textContent=t('subtitle');
 panel.querySelector('.navigator-head .eyebrow').textContent='ORYVIA';search.placeholder=t('placeholder');search.setAttribute('aria-label',t('placeholder'));
 panel.querySelector('#closeNavigator').setAttribute('aria-label',t('close'));overlay.setAttribute('aria-label',t('title'));clear.setAttribute('aria-label',t('clear'));clear.title=t('clear');
 toolbar.querySelector('.navcraft-scopes').innerHTML=['all','saved','recent'].map(k=>'<button type="button" data-nav-scope="'+k+'">'+icons[k]+'<span>'+t(k)+'</span></button>').join('');
 toolbar.querySelector('.navcraft-views').innerHTML=['cards','list'].map(k=>'<button type="button" data-nav-layout="'+k+'" title="'+t(k)+'" aria-label="'+t(k)+'">'+icons[k]+'</button>').join('');
 foot.querySelector('[data-nav-target="home"]').textContent=t('home');foot.querySelector('span').textContent=t('shortcut');sidebar();filter();
}
function sidebar(){const nav=document.querySelector('#navigation');if(!nav)return;
 nav.querySelectorAll('.navcraft-group').forEach(e=>e.remove());
 let all=document.querySelector('#navcraftAllTools');if(!all){all=document.createElement('button');all.id='navcraftAllTools';all.setAttribute('data-no-i18n','');all.onclick=()=>navigatorToggle(true)}
 all.innerHTML='<i>'+icons.all+'</i><span class="nav-name">'+t('allTools')+'</span>';all.setAttribute('aria-label',t('allTools'));all.title=t('allTools');all.dataset.primaryNav='true';all.setAttribute('aria-haspopup','dialog');all.setAttribute('aria-controls','navigatorOverlay');all.setAttribute('aria-expanded',String(overlay.classList.contains('is-open')));const home=nav.querySelector('[data-view="home"]');if(home)home.after(all);else nav.prepend(all);
 const dock=document.querySelector('#touchTaskDock');if(dock){const d={home:svg('<path d="m3 11 9-8 9 8M5 10v10h14V10M9 20v-7h6v7"/>'),workflow:svg('<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/><path d="M14 7h3v7M10 17H7v-7"/>'),results:svg('<path d="M4 20h16M7 16V9M12 16V4M17 16v-5"/>'),menu:icons.all};for(const [id,s]of Object.entries(d)){const slot=dock.querySelector('[data-touch-task="'+id+'"]>span');if(slot)slot.innerHTML=s}}
}
function lock(value){if(value){previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';inertState=['.shell','.sidebar','#touchTaskDock'].map(s=>document.querySelector(s)).filter(Boolean).map(el=>[el,el.inert]);for(const[el]of inertState)el.inert=true}else{document.body.style.overflow=previousOverflow;for(const[el,was]of inertState)el.inert=was;inertState=[]}}
const previousToggle=navigatorToggle;navigatorToggle=open=>{document.querySelector('#navcraftAllTools')?.setAttribute('aria-expanded',String(!!open));const was=overlay.classList.contains('is-open'),focusAtOpen=document.activeElement;if(open&&!was){returnFocus=focusAtOpen;lock(true)}if(!open&&was)lock(false);previousToggle(open);clearTimeout(openTimer);if(open){scope='all';text();grid.scrollTop=0;openTimer=setTimeout(()=>{if(overlay.classList.contains('is-open')&&document.activeElement===focusAtOpen&&!panel.contains(document.activeElement))search.focus({preventScroll:true})},80)}else if(was&&returnFocus?.isConnected)setTimeout(()=>returnFocus.focus({preventScroll:true}),0)};
const previousGoto=goto;goto=function(id){const result=previousGoto.apply(this,arguments);if(OryviaApps.some(a=>a[0]===id)){recent=[id,...recent.filter(v=>v!==id)].slice(0,12);write('oryvia-tools-recent-v1',recent)}sidebar();cards().forEach(updateCard);return result};
overlay.addEventListener('keydown',e=>{
 if(!overlay.classList.contains('is-open'))return;
 if(e.key==='Escape'){e.preventDefault();e.stopPropagation();navigatorToggle(false);return}
 if(e.key==='Tab'){
  const visible=[...panel.querySelectorAll('button,input,[tabindex="0"]')].filter(n=>!n.disabled&&!n.closest('[hidden]')&&n.getClientRects().length),first=visible[0],last=visible.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}
  e.stopPropagation();return;
 }
 const opens=cards().filter(c=>!c.hidden).map(c=>c.querySelector('.navcraft-open'));if(!metadataCard.hidden)opens.unshift(metadataButton);if(!opens.length)return;
 if(document.activeElement===search&&e.key==='Enter'&&opens[0]===metadataButton){e.preventDefault();e.stopImmediatePropagation();metadataButton.click();return}
 const current=opens.indexOf(document.activeElement);
 if(document.activeElement===search&&e.key==='ArrowDown'){e.preventDefault();opens[0].focus();return}
 if(current<0)return;
 let next=current;const columns=Math.max(1,getComputedStyle(grid).gridTemplateColumns.split(' ').length);
 if(e.key==='ArrowDown')next=Math.min(opens.length-1,current+columns);else if(e.key==='ArrowUp')next=Math.max(0,current-columns);else if(e.key==='ArrowRight')next=Math.min(opens.length-1,current+1);else if(e.key==='ArrowLeft')next=Math.max(0,current-1);else if(e.key==='Home')next=0;else if(e.key==='End')next=opens.length-1;else return;
 e.preventDefault();opens[next].focus();opens[next].scrollIntoView({block:'nearest'});
},true);
window.addEventListener('oryvia-language-changed',()=>queueMicrotask(text));
window.addEventListener('storage',e=>{if(e.key==='oryvia-tools-saved-v1'){saved=new Set(readList(e.key));filter()}});
window.OryviaNavigationCraft={refresh:text,filter,version:'20261018'};text();
})();
