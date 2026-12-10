'use strict';
(() => {
 const languages=[['zh-Hans','简体中文','zh-Hans'],['zh-Hant','繁體中文','zh-Hant'],['en','English','en'],['fr','Français','fr'],['es','Español','es'],['eu-BI','Bizkaiera','eu-x-bizkaiera'],['ca','Català','ca']];
 const originals=new WeakMap(),renderedText=new WeakMap(),attributes=new WeakMap(),packs=new Map();
 let locale='en',dictionary={},numericTemplates=[],parameterTemplates=[],scheduled=false,applying=false,languageRevision=0,isReady=false;
 const pendingRoots=new Set(),pendingAttributes=new Set();
 const diagnostics={fullPasses:0,subtreePasses:0,textNodesVisited:0,attributeElementsVisited:0,observerBatches:0};
 const hardSkip='script,style,pre,code,annotation,[data-no-i18n],.locale-switch,.intro-wordmark,.intro-chinese,.preview td,.table-title,#bioFigureTable td';
 let resolveReady;const ready=new Promise(resolve=>{resolveReady=resolve});
 const normalize=s=>String(s||'').trim().replace(/\s+/g,' ');
 const escapeRegExp=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 // Backend messages are written in English; in Simplified Chinese they are shown from locales/zh-Hans.backend.json.
 const backendZh={exact:new Map(),templates:[]};
 fetch('locales/zh-Hans.backend.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(data=>{if(!data?.translations)return;for(const[raw,value]of Object.entries(data.translations)){const key=String(raw||'').trim().replace(/\s+/g,' ');if(/\{[A-Za-z]\w*\}/.test(key)){const names=[];let cursor=0,pattern='^';for(const m of key.matchAll(/\{([A-Za-z]\w*)\}/g)){pattern+=escapeRegExp(key.slice(cursor,m.index))+'(.+?)';names.push(m[1]);cursor=m.index+m[0].length}pattern+=escapeRegExp(key.slice(cursor))+'$';backendZh.templates.push({pattern:new RegExp(pattern),names,translated:value})}else backendZh.exact.set(key,value)}}).catch(()=>{});
 function backendChinese(key){const hit=backendZh.exact.get(key);if(hit)return hit;for(const item of backendZh.templates){const m=key.match(item.pattern);if(!m)continue;const unique=new Set(item.names).size===item.names.length;let i=0;return item.translated.replace(/\{([A-Za-z]\w*)\}/g,(token,name)=>{const index=unique?item.names.indexOf(name):i++;return index<0||index>=item.names.length?token:m[index+1]})}return null}
 const numeric=/[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi;
 function compileTemplates(){numericTemplates=[];parameterTemplates=[];for(const [key,value]of Object.entries(dictionary)){
  if(/\{[A-Za-z]\w*\}/.test(key)){const names=[];let cursor=0,pattern='^';for(const m of key.matchAll(/\{([A-Za-z]\w*)\}/g)){const numericName=/^(count|carriers|noncarriers|index|total|rank|weights|metrics|top|within|failures|error|shown)$/.test(m[1]);pattern+=escapeRegExp(key.slice(cursor,m.index))+(numericName?'([-+]?\\d+(?:\\.\\d+)?(?:[eE][-+]?\\d+)?|—)':'(.+?)');names.push(m[1]);cursor=m.index+m[0].length}pattern+=escapeRegExp(key.slice(cursor))+'$';parameterTemplates.push({pattern:new RegExp(pattern),names,translated:value});continue}
  const a=key.match(numeric),b=value.match(numeric);if(!a||!b||a.length!==b.length||key.length<8||key.length>250||/SIM_|Hap_|Pattern_|https?:|[A-Z]:[\\/]/.test(key))continue;let index=0;const translated=value.replace(numeric,()=>'{'+index+++'}');const chunks=key.split(numeric).map(escapeRegExp);numericTemplates.push({pattern:new RegExp('^'+chunks.join('([-+]?\\d+(?:\\.\\d+)?(?:e[-+]?\\d+)?)')+'$','i'),translated})}}
 function translate(source,depth=0){source=String(source??'');const key=normalize(source);const curated=window.OryviaAcademicCopy?.[locale]?.[key];if(curated)return source.replace(source.trim(),curated);if(locale==='zh-Hans'&&key&&!/[\u3400-\u9fff]/.test(key)){const zh=backendChinese(key);if(zh)return source.replace(source.trim(),zh)}if(locale==='zh-Hans'||!key||!/[\u3400-\u9fff]/.test(key)||/^(?:[A-Za-z]:[\\/]|\/(?:data|home|Users)\/)/.test(key))return source;if(Object.hasOwn(dictionary,key))return source.replace(source.trim(),dictionary[key]);for(const item of parameterTemplates){const match=key.match(item.pattern);if(match)return source.replace(source.trim(),item.translated.replace(/\{([A-Za-z]\w*)\}/g,(token,name)=>{const i=item.names.indexOf(name);return i<0?token:match[i+1]}))}if(/\d/.test(key))for(const item of numericTemplates){const match=key.match(item.pattern);if(match)return item.translated.replace(/\{(\d+)\}/g,(_,n)=>match[Number(n)+1])}
  // Composite status lines contain stable UI phrases beside untouched run IDs.
  if(depth<3&&/ · |；|：/.test(key)){const separator=source.includes(' · ')?/( · )/:source.includes('；')?/(；)/:/(：)/;const parts=source.split(separator);const rendered=parts.map((part,i)=>i%2?part:translate(part,depth+1)).join('');if(rendered!==source)return rendered}
  return source}
 function excluded(element,attribute=false){if(!element)return true;if(element.closest(hardSkip))return true;if(element.closest('.katex')&&!element.closest('.mord.text,mtext'))return true;if(!attribute&&element.closest('.brand,.history-card h3'))return true;if(!attribute&&element.tagName==='OPTION'&&/ · \d{8}T\d{6}Z_[\w-]+$/.test(element.textContent))return true;if(!attribute&&element.closest('.page-head h1')&&typeof S!=='undefined'&&S.view==='results'&&S.result?.project_name)return true;return false}
 function localizeText(node,forceSource){
   if(excluded(node.parentElement))return;
   diagnostics.textNodesVisited++;
   if(!forceSource&&renderedText.has(node)&&node.nodeValue===renderedText.get(node))return;
   let original=originals.get(node);
   if(original===undefined||(!forceSource&&renderedText.has(node)&&node.nodeValue!==renderedText.get(node))){original=node.nodeValue;originals.set(node,original)}
   const rendered=translate(original);renderedText.set(node,rendered);if(node.nodeValue!==rendered)node.nodeValue=rendered;
 }
 function localizeAttributes(element,forceSource){
   if(!element.matches?.('[placeholder],[aria-label],[title]'))return;
   if(excluded(element,true))return;let values=attributes.get(element);if(!values){values={};attributes.set(element,values)}
   diagnostics.attributeElementsVisited++;
   for(const attr of ['placeholder','aria-label','title']){
    const current=element.getAttribute(attr);if(current===null)continue;
    if(!forceSource&&values[attr]&&current===values[attr].rendered)continue;
    if(!values[attr]||(!forceSource&&current!==values[attr].rendered))values[attr]={source:current,rendered:current};
    const rendered=translate(values[attr].source);values[attr].rendered=rendered;if(current!==rendered)element.setAttribute(attr,rendered);
   }
 }
 function localize(root=document.querySelector('#app')||document.body,forceSource=false){
  if(!root||applying)return;
  if(root.nodeType===Node.TEXT_NODE){localizeText(root,forceSource);return}
  if(root.nodeType!==Node.ELEMENT_NODE&&root.nodeType!==Node.DOCUMENT_FRAGMENT_NODE)return;
  if(root.nodeType===Node.ELEMENT_NODE&&root.closest(hardSkip))return;
  applying=true;root===document.body?diagnostics.fullPasses++:diagnostics.subtreePasses++;
  try{
   if(root.nodeType===Node.ELEMENT_NODE)localizeAttributes(root,forceSource);
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT,{acceptNode:node=>node.nodeType===Node.ELEMENT_NODE&&node.matches(hardSkip)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});let node;
   while(node=walker.nextNode())if(node.nodeType===Node.TEXT_NODE)localizeText(node,forceSource);else localizeAttributes(node,forceSource);
  }finally{applying=false}
 }
 function coveredByRoots(node,roots,includeSelf=false){let parent=includeSelf?node:node.parentNode;while(parent){if(roots.has(parent))return true;parent=parent.parentNode}return false}
 function flushPending(){
  scheduled=false;if(applying)return;
  const roots=new Set([...pendingRoots].filter(node=>node.isConnected));const attrs=[...pendingAttributes];pendingRoots.clear();pendingAttributes.clear();
  for(const root of roots)if(!coveredByRoots(root,roots))localize(root);
  for(const element of attrs)if(element.isConnected&&!coveredByRoots(element,roots,true))localizeAttributes(element,false);
 }
 function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(flushPending)}
 function enqueue(node){if(!node||![Node.TEXT_NODE,Node.ELEMENT_NODE].includes(node.nodeType))return;const element=node.nodeType===Node.TEXT_NODE?node.parentElement:node;if(!element||element.closest(hardSkip))return;if(node.nodeType===Node.TEXT_NODE&&(excluded(element)||renderedText.has(node)&&node.nodeValue===renderedText.get(node)))return;pendingRoots.add(node)}
 function collectMutations(mutations){
  diagnostics.observerBatches++;
  for(const mutation of mutations){
   if(mutation.type==='childList'){for(const added of mutation.addedNodes)enqueue(added)}
   else if(mutation.type==='characterData')enqueue(mutation.target);
   else if(mutation.type==='attributes'){
    const element=mutation.target;if(excluded(element,true))continue;
    const known=attributes.get(element)?.[mutation.attributeName];if(known&&element.getAttribute(mutation.attributeName)===known.rendered)continue;
    pendingAttributes.add(element);
   }
  }
  if(pendingRoots.size||pendingAttributes.size)schedule();
 }
 async function setLocale(next,{persist=true}={}){
  if(!languages.some(x=>x[0]===next))throw Error('Unsupported interface language');const revision=++languageRevision;let pack={translations:{}};
  if(next!=='zh-Hans'){
   if(!packs.has(next)){const response=await fetch('locales/'+encodeURIComponent(next)+'.json',{cache:'no-store'});if(!response.ok)throw Error('Language resources are unavailable');const data=await response.json();if(!data.translations||typeof data.translations!=='object')throw Error('Invalid language resources');packs.set(next,data)}
   pack=packs.get(next);
  }
  if(revision!==languageRevision)return locale;
  // Capture pending author updates before restoring the original-language text.
  collectMutations(observer.takeRecords());flushPending();
  const previous=locale;locale='zh-Hans';dictionary={};numericTemplates=[];parameterTemplates=[];localize(document.body,true);
  locale=next;dictionary=pack.translations;compileTemplates();document.documentElement.lang=languages.find(x=>x[0]===next)[2];document.documentElement.dataset.locale=next;
  document.documentElement.classList.toggle('locale-latin',!next.startsWith('zh-'));
  if(persist)try{localStorage.setItem('oryvia-locale',next)}catch{}
  // Restore an existing desktop preference as well as a newly selected one.
  if(persist||next===saved)try{window.chrome?.webview?.postMessage({type:'oryvia-locale',locale:next})}catch{}
  const select=document.querySelector('#oryviaLocale');if(select)select.value=next;
  localize(document.body,true);window.dispatchEvent(new CustomEvent('oryvia-language-changed',{detail:{locale:next,previous}}));return next;
 }
 const selector=document.createElement('label');selector.className='locale-switch';selector.setAttribute('aria-label','Interface language');selector.innerHTML='<span aria-hidden="true">◎</span><select id="oryviaLocale" aria-label="Interface language">'+languages.map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+'</select>';
 document.querySelector('.topright').prepend(selector);selector.querySelector('select').addEventListener('change',async event=>{const previous=locale;try{await setLocale(event.target.value)}catch(error){event.target.value=previous;window.toast?.(error.message)}});
 const observer=new MutationObserver(collectMutations);
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
 let saved;try{saved=localStorage.getItem('oryvia-locale')}catch{}
 const requested=new URLSearchParams(location.search).get('lang');
 const initial=[requested,saved].find(value=>languages.some(([id])=>id===value))||'en';
 function searchText(value){const texts=[];function visit(v){if(typeof v==='string')texts.push(translate(v));else if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')Object.values(v).forEach(visit)}visit(value);return JSON.stringify(value)+' '+texts.join(' ')}
 window.OryviaI18n={languages,setLocale,translate,localize,searchText,ready,get isReady(){return isReady},get locale(){return locale},get coverage(){return Object.keys(dictionary).length},get diagnostics(){return{...diagnostics,pendingRoots:pendingRoots.size,pendingAttributes:pendingAttributes.size}}};
 const transient={persist:false};
 setLocale(initial,transient).catch(()=>setLocale('en',transient)).catch(()=>setLocale('zh-Hans',transient)).then(()=>{collectMutations(observer.takeRecords());flushPending();isReady=true;resolveReady(locale);window.dispatchEvent(new CustomEvent('oryvia-i18n-ready',{detail:{locale}}))});
})();
