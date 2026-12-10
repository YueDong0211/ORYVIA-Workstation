/* Bibliographic discovery; never launches analysis or changes analysis parameters. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const text={
skip:['跳到文献','跳至文獻','Skip to references','Aller aux références','Ir a referencias','Joan erreferentzietara','Vés a les referències'],
language:['语言','語言','Language','Langue','Idioma','Hizkuntza','Idioma'],
title:['方法有出处，参数有依据。','方法有出處，參數有依據。','Methods, with their foundations.','Les méthodes et leurs fondements.','Métodos y sus fundamentos.','Metodoak eta euren oinarriak.','Mètodes i els seus fonaments.'],
intro:['按分析步骤查找原始论文与工具文档，查看它们支持的计算步骤和适用范围。','依分析步驟查找原始論文與工具文件，查看所支持的計算步驟與適用範圍。','Find primary papers and tool documentation by analysis step, with the computation each source supports and its scope.','Retrouvez les articles originaux et la documentation par étape, avec le calcul étayé et son domaine d’application.','Busque artículos originales y documentación por etapa, con el cálculo que respaldan y su ámbito de aplicación.','Bilatu jatorrizko artikuluak eta tresnen dokumentazinoa analisi-urratsaren arabera, sostengatzen daben kalkulua eta erabilera-eremua ikusita.','Cerca articles originals i documentació per etapa, amb el càlcul que sustenten i el seu àmbit d’aplicació.'],
layers:['输入表示 → 关联模型 → 后验效应。三个层面分别选择，保留每一步的参数与来源。','輸入表示 → 關聯模型 → 後驗效應。三個層面分別選擇，保留每一步的參數與來源。','Input representation → association model → posterior effect. Select each layer separately and retain its settings and provenance.','Représentation → modèle d’association → effet a posteriori. Choisissez chaque niveau et conservez ses paramètres et sa provenance.','Representación → modelo de asociación → efecto posterior. Seleccione cada nivel y conserve sus parámetros y procedencia.','Sarreraren adierazpena → asoziazio-eredua → posterior efektua. Aukeratu maila bakoitza eta gorde parametroak eta jatorria.','Representació → model d’associació → efecte posterior. Tria cada nivell i conserva’n els paràmetres i la procedència.'],
parameters:['查看参数依据 ↗','查看參數依據 ↗','Parameter rationale ↗','Fondement des paramètres ↗','Fundamento de los parámetros ↗','Parametroen oinarria ↗','Fonament dels paràmetres ↗'],
searchLabel:['查找文献','查找文獻','Find a reference','Rechercher une référence','Buscar referencias','Bilatu erreferentzia','Cerca referències'],
searchPlaceholder:['方法、作者、标题或 DOI','方法、作者、標題或 DOI','Method, author, title or DOI','Méthode, auteur, titre ou DOI','Método, autor, título o DOI','Metodoa, egilea, izenburua edo DOI','Mètode, autor, títol o DOI'],
topicLabel:['研究步骤','研究步驟','Research step','Étape de recherche','Etapa de investigación','Ikerketa-urratsa','Etapa de recerca'],
recent:['近十年论文与工具文档','近十年論文與工具文件','Papers from the past decade and tool docs','Articles des dix dernières années et documentation','Artículos de la última década y documentación','Azken hamarkadako artikuluak eta dokumentazinoa','Articles de la darrera dècada i documentació'],
recentHint:['基础方法的早期原始论文也保留在完整列表中。','基礎方法的早期原始論文亦保留於完整列表。','The full list also retains earlier foundational papers.','La liste complète conserve les travaux fondateurs plus anciens.','La lista completa conserva también los trabajos fundacionales anteriores.','Zerrenda osoak aurreko oinarrizko artikuluak be gordetzen ditu.','La llista completa també conserva els treballs fundacionals anteriors.'],
exportHint:['导出当前筛选的文献。','匯出目前篩選的文獻。','Export the current selection.','Exporter la sélection actuelle.','Exportar la selección actual.','Esportau uneko hautapena.','Exporta la selecció actual.'],
methodGuide:['计算方法与公式 ↗','計算方法與公式 ↗','Methods and equations ↗','Méthodes et équations ↗','Métodos y ecuaciones ↗','Metodoak eta ekuazinoak ↗','Mètodes i equacions ↗'],
sortLabel:['排序','排序','Order','Ordre','Orden','Ordena','Ordre'],
newest:['年份从新到旧','年份由新至舊','Newest first','Plus récent en premier','Más recientes primero','Barrienak lehenengo','Més recents primer'],
alphabetical:['标题 A–Z','標題 A–Z','Title A–Z','Titre A–Z','Título A–Z','Izenburua A–Z','Títol A–Z'],
metadataNote:['文献标题与作者保留原始语言。','文獻標題與作者保留原始語言。','Reference titles and authors retain their original language.','Les titres et les auteurs des références conservent leur langue originale.','Los títulos y autores de las referencias conservan su idioma original.','Erreferentzien izenburuek eta egileek jatorrizko hizkuntza gordetzen dabe.','Els títols i autors de les referències conserven la llengua original.'],
updates:['版本与更新记录 ↗','版本與更新記錄 ↗','Versions and release notes ↗','Versions et notes de publication ↗','Versiones y notas de actualización ↗','Bertsinoak eta eguneraketak ↗','Versions i notes de publicació ↗'],
all:['全部步骤','全部步驟','All steps','Toutes les étapes','Todas las etapas','Urrats guztiak','Totes les etapes'],
association:['关联与编码','關聯與編碼','Association & encoding','Association et codage','Asociación y codificación','Asoziazinoa eta kodeketa','Associació i codificació'],
bayes:['贝叶斯效应','貝葉斯效應','Bayesian effects','Effets bayésiens','Efectos bayesianos','Bayes efektuak','Efectes bayesians'],
structure:['群体结构与参数','族群結構與參數','Structure & parameters','Structure et paramètres','Estructura y parámetros','Egitura eta parametroak','Estructura i paràmetres'],
ld:['LD 与候选区间','LD 與候選區間','LD & candidate intervals','LD et intervalles candidats','LD e intervalos candidatos','LD eta hautagai-tarteak','LD i intervals candidats'],
functional:['功能注释与富集','功能註解與富集','Annotation & enrichment','Annotation et enrichissement','Anotación y enriquecimiento','Anotazinoa eta aberastea','Anotació i enriquiment'],
environment:['多环境与响应','多環境與反應','Environments & responses','Environnements et réponses','Ambientes y respuestas','Inguruneak eta erantzunak','Ambients i respostes'],
ranking:['排名与不确定性','排名與不確定性','Ranking & uncertainty','Classement et incertitude','Clasificación e incertidumbre','Sailkapena eta ziurgabetasuna','Classificació i incertesa'],
causal:['因果识别与 MR','因果識別與 MR','Causal identification & MR','Identification causale et MR','Identificación causal y MR','Kausa-identifikazinoa eta MR','Identificació causal i MR'],
validation:['验证与模型选择','驗證與模型選擇','Validation & model selection','Validation et sélection du modèle','Validación y selección de modelos','Baliozkotzea eta eredu-hautaketa','Validació i selecció de models'],
count:['篇文献','篇文獻','references','références','referencias','erreferentzia','referències'],
loading:['正在读取文献…','正在讀取文獻…','Loading references…','Chargement des références…','Cargando referencias…','Erreferentziak kargatzen…','S’estan carregant les referències…'],
empty:['没有匹配文献。试试更短的关键词或其他步骤。','無符合文獻。請嘗試較短的關鍵字或其他步驟。','No matches. Try a shorter keyword or another step.','Aucun résultat. Essayez un mot plus court ou une autre étape.','Sin resultados. Pruebe una palabra más corta u otra etapa.','Ez dago emaitzarik. Saiatu berba laburrago bategaz edo beste urrats bategaz.','Cap resultat. Prova una paraula més curta o una altra etapa.'],
error:['未能读取文献目录。','無法讀取文獻目錄。','Could not load the reference catalogue.','Impossible de charger le catalogue.','No se pudo cargar el catálogo.','Ezin izan da katalogoa kargau.','No s’ha pogut carregar el catàleg.'],
retry:['重新读取','重新讀取','Retry','Réessayer','Reintentar','Saiatu barriro','Torna-ho a provar'],
details:['方法用途与适用范围','方法用途與適用範圍','Method use and scope','Utilisation et portée','Uso y alcance','Erabilera eta irismena','Ús i abast'],
furtherReading:['延伸阅读','延伸閱讀','Further reading','Lectures complémentaires','Lecturas adicionales','Irakurgai gehiago','Lectures addicionals'],
noDoi:['无 DOI','無 DOI','No DOI','Pas de DOI','Sin DOI','DOIrik ez','Sense DOI'],
supports:['方法用途','方法用途','Use','Utilisation','Uso','Erabilera','Ús'],
scope:['适用范围','適用範圍','Scope','Portée','Alcance','Irismena','Abast'],
copy:['复制引用','複製引用','Copy citation','Copier la citation','Copiar cita','Kopiau aipamena','Copia la citació'],
copied:['引用已复制','引用已複製','Citation copied','Citation copiée','Cita copiada','Aipamena kopiauta','Citació copiada'],
copyFailed:['无法复制；已下载引用文本。','無法複製；已下載引用文字。','Clipboard unavailable; citation downloaded.','Presse-papiers indisponible ; citation téléchargée.','Portapapeles no disponible; cita descargada.','Arbela ez dago erabilgarri; aipamena deskargauta.','Porta-retalls no disponible; citació descarregada.'],
documentation:['工具文档','工具文件','Tool documentation','Documentation','Documentación','Dokumentazinoa','Documentació'],
paper:['原始方法与研究','原始方法與研究','Methods & research','Méthodes et recherche','Métodos e investigación','Metodoak eta ikerketa','Mètodes i recerca']
};
text.book=['方法专著','方法專著','Book','Ouvrage','Libro','Liburua','Llibre'];
text.book_chapter=['书籍章节','書籍章節','Book chapter','Chapitre d’ouvrage','Capítulo de libro','Liburu-atala','Capítol de llibre'];
text.conference_paper=['会议论文','會議論文','Conference paper','Article de conférence','Artículo de congreso','Biltzarreko artikulua','Article de congrés'];
text.foundation=['方法基础','方法基礎','Method foundation','Fondement méthodologique','Fundamento metodológico','Metodoaren oinarria','Fonament metodològic'];
text.external_reference=['外部方法参考','外部方法參考','External method reference','Référence externe','Referencia externa','Kanpoko erreferentzia','Referència externa'];
text.implemented=['已实现相关计算','已實作相關計算','Related calculation implemented','Calcul associé implémenté','Cálculo relacionado implementado','Dagokion kalkulua inplementauta','Càlcul relacionat implementat'];
text.implemented_adaptation=['已适配实现','已適配實作','Adapted implementation','Implémentation adaptée','Implementación adaptada','Egokitutako inplementazinoa','Implementació adaptada'];
text.reference_only=['方法参考','方法參考','Method reference','Référence méthodologique','Referencia metodológica','Metodoaren erreferentzia','Referència metodològica'];
text.further_reading=['延伸阅读','延伸閱讀','Further reading','Lectures complémentaires','Lecturas complementarias','Irakurketa osagarriak','Lectures complementàries'];
text.optional_native=['可选原生工具','可選原生工具','Optional native tool','Outil natif facultatif','Herramienta nativa opcional','Aukerako jatorrizko tresna','Eina nativa opcional'];
text.preprint=['预印本','預印本','Preprint','Prépublication','Prepublicación','Aurreargitalpena','Prepublicació'];
text.standard=['标准与指南','標準與指南','Standard or guidance','Norme ou guide','Norma o guía','Araua edo gida','Norma o guia'];
text.software_release=['软件版本','軟體版本','Software release','Version logicielle','Versión de software','Software-bertsinoa','Versió de programari'];
text.software_source=['软件源码','軟體原始碼','Software source','Code source','Código fuente','Iturburu-kodea','Codi font'];
text.supplementary_material=['论文补充材料','論文補充材料','Article supplement','Supplément de l’article','Suplemento del artículo','Artikuluaren material osagarria','Suplement de l’article'];
text.author_resource=['作者资料页','作者資料頁','Author resource','Ressource de l’auteur','Recurso del autor','Egilearen baliabidea','Recurs de l’autor'];
text.sourceLinks=['来源与对应公式','來源與對應公式','Sources and associated formulas','Sources et formules associées','Fuentes y fórmulas asociadas','Iturriak eta lotutako formulak','Fonts i fórmules associades'];
const topics=['association','bayes','structure','ld','functional','environment','ranking','causal','validation'];
const q=new URLSearchParams(location.search);let language=q.get('lang')==='zh'?'zh-Hans':q.get('lang');
try{if(!locales.includes(language))language=localStorage.getItem('oryvia-locale')||localStorage.getItem('oryvia-language')}catch{}
 if(!locales.includes(language))language='en';
let records=[],failed=false,noticeTimer;
const t=k=>text[k]?.[locales.indexOf(language)]||k;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=s=>{try{const u=new URL(s);return u.protocol==='https:'?u.href:''}catch{return ''}};
const local=value=>typeof value==='object'&&value!==null?value[language]||value[language.startsWith('zh')?'zh':'en']||'':String(value||'');
function select(items,search,topic,recent,sort,year=new Date().getFullYear()){
 const normalize=s=>String(s??'').toLocaleLowerCase().replace(/[_\u2010-\u2015-]/g,'');
 const words=normalize(search).trim().split(/\s+/).filter(Boolean);
 return items.filter(r=>(topic==='all'||r.topics.includes(topic))&&(!recent||r.year===null||r.year>=year-10)&&words.every(w=>normalize([r.id,r.title,...r.authors,...r.methods,...r.topics.map(k=>text[k]?.join(' ')||k),r.doi,r.url,r.related_doi,r.kind,r.journal,r.booktitle,r.year,JSON.stringify(r.source_links||[]),JSON.stringify(r.supports),JSON.stringify(r.scope)].join(' ')).includes(w))).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):((b.year||0)-(a.year||0)||a.title.localeCompare(b.title)));
}
const filtered=()=>select(records,document.querySelector('#search').value,document.querySelector('#topic').value,document.querySelector('#recent').checked,document.querySelector('#sort').value);
const citation=r=>`${r.authors.join(', ')}${r.year?' ('+r.year+')':''}. ${r.title}. ${r.doi?'https://doi.org/'+r.doi:(r.url||'')}`;
const bibValue=s=>String(s??'').replace(/\\/g,'\\textbackslash{}').replace(/[{}%&#_$]/g,c=>'\\'+c);
const sourceTypes={
 book:['book','BOOK','book'],book_chapter:['incollection','CHAP','book_chapter'],conference_paper:['inproceedings','CONF','conference_paper'],
 documentation:['misc','ELEC','documentation'],official_documentation:['misc','ELEC','documentation'],
 preprint:['misc','UNPB','preprint'],standard:['techreport','STAND','standard'],software_release:['misc','COMP','software_release'],
 software_source:['misc','COMP','software_source'],supplementary_material:['misc','GEN','supplementary_material'],author_resource:['misc','ELEC','author_resource']
};
const sourceType=r=>sourceTypes[r.kind]||['article','JOUR','paper'];
function sourceLinks(r){
 if(!r.source_links?.length)return '';
 const rows=r.source_links.filter(s=>safe(s.url)).map(s=>{
  const terms=[...s.methods,...s.formula_ids].map(term=>`<code>${esc(term)}</code>`).join(' · ');
  return `<li><a href="${esc(safe(s.url))}" target="_blank" rel="noopener">${esc(new URL(s.url).hostname)}</a> · ${terms}</li>`;
 });
 return rows.length?`<dt>${esc(t('sourceLinks'))}</dt><dd><ul>${rows.join('')}</ul></dd>`:'';
}
function bib(items){return items.map(r=>{
 const kind=sourceType(r)[0];
 const fields=[['title',r.title],['author',r.authors.map(bibValue).join(' and '),true],['year',r.year],['doi',r.doi],['booktitle',r.booktitle],['journal',r.journal],['volume',r.volume],['number',r.issue],['pages',r.pages],['publisher',r.publisher],['edition',r.edition],['isbn',r.isbn],['eid',r.article_number],['eprint',r.arxiv_id],['archiveprefix',r.arxiv_id?'arXiv':null],['note',r.related_doi?'Supplement to DOI '+r.related_doi:null],['url',r.url]];
 return '@'+kind+'{'+r.id+',\n'+fields.filter(([,v])=>v!==undefined&&v!==null&&v!=='').map(([k,v,escaped])=>'  '+k+' = {'+(escaped?v:bibValue(v))+'}').join(',\n')+'\n}';
 }).join('\n\n')+'\n'}
function ris(items){return items.map(r=>{
 const kind=sourceType(r)[1];
 const pages=String(r.pages||'').split(/\s*[-–]\s*/,2);
 return ['TY  - '+kind,'ID  - '+r.id,'TI  - '+r.title,...r.authors.map(x=>'AU  - '+x),...(r.year?['PY  - '+r.year]:[]),...(r.doi?['DO  - '+r.doi]:[]),...(r.booktitle?['T2  - '+r.booktitle]:[]),...(r.journal?['JO  - '+r.journal]:[]),...(r.volume?['VL  - '+r.volume]:[]),...(r.issue?['IS  - '+r.issue]:[]),...(pages[0]?['SP  - '+pages[0]]:[]),...(pages[1]?['EP  - '+pages[1]]:[]),...(r.article_number?['N1  - Article number: '+r.article_number]:[]),...(r.related_doi?['N1  - Supplement to DOI '+r.related_doi]:[]),...(r.publisher?['PB  - '+r.publisher]:[]),...(r.edition?['ET  - '+r.edition]:[]),...(r.isbn?['SN  - '+r.isbn]:[]),...(r.url?['UR  - '+r.url]:[]),'ER  - '].join('\n');
 }).join('\n\n')+'\n'}
function download(value,name,type='text/plain;charset=utf-8'){const u=URL.createObjectURL(new Blob([value],{type})),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function notify(s){const n=document.querySelector('#notice');n.textContent=s;n.classList.add('visible');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>n.classList.remove('visible'),3000)}
function render(){const all=filtered(),items=[...all.filter(r=>!r.uncited),...all.filter(r=>r.uncited)],host=document.querySelector('#results');document.querySelector('#count').textContent=failed?t('error'):`${items.length} / ${records.length} ${t('count')}`;document.querySelector('#export-bib').disabled=!items.length;document.querySelector('#export-ris').disabled=!items.length;
 host.innerHTML=failed?`<div class="empty">${esc(t('error'))}<button id="retry">${esc(t('retry'))}</button></div>`:!items.length?`<p class="empty">${esc(t('empty'))}</p>`:items.map((r,i)=>(r.uncited&&(i===0||!items[i-1].uncited)?`<h3 class="reference-group" id="further-reading">${esc(t('furtherReading'))}</h3>`:'')+`<article class="reference" id="ref-${esc(r.id)}"><div class="reference-top"><span class="reference-year">${r.year||'↗'}</span><span>${esc(t(sourceType(r)[2]))}</span>${r.implementation&&text[r.implementation]?`<span class="implementation">${esc(t(r.implementation))}</span>`:''}</div><h2>${r.url?`<a href="${esc(safe(r.url))}" target="_blank" rel="noopener">${esc(r.title)} ↗</a>`:esc(r.title)}</h2><p class="authors">${esc(r.authors.join(' · '))}</p><div class="reference-tags">${r.topics.filter(k=>topics.includes(k)).map(k=>`<button type="button" data-topic="${esc(k)}">${esc(t(k))}</button>`).join('')}</div><details><summary>${esc(t('details'))}</summary><dl><dt>${esc(t('supports'))}</dt><dd>${esc(local(r.supports))}</dd><dt>${esc(t('scope'))}</dt><dd>${esc(local(r.scope))}</dd>${sourceLinks(r)}</dl></details><div class="reference-actions">${r.doi||r.url?`<a class="reference-doi" href="${esc(safe(r.doi?'https://doi.org/'+r.doi:r.url))}" target="_blank" rel="noopener">${esc(r.doi?'DOI · '+r.doi:new URL(r.url).hostname)} ↗</a>`:`<span class="reference-doi">${esc(t('noDoi'))}</span>`}${(r.aliases||[]).filter(a=>safe(a)).map(a=>`<a class="reference-doi" href="${esc(safe(a))}" target="_blank" rel="noopener">${esc(new URL(a).hostname)} ↗</a>`).join('')}<button type="button" class="reference-copy" data-copy="${esc(r.id)}">${esc(t('copy'))}</button></div></article>`).join('');
 host.querySelector('#retry')?.addEventListener('click',load);host.querySelectorAll('[data-topic]').forEach(b=>b.addEventListener('click',()=>{document.querySelector('#topic').value=b.dataset.topic;render()}));host.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{const r=records.find(x=>x.id===b.dataset.copy);try{await navigator.clipboard.writeText(citation(r));notify(t('copied'))}catch{download(citation(r)+'\n',r.id+'.txt');notify(t('copyFailed'))}}));
}
function translate(){document.documentElement.lang=language;document.title='ORYVIA · '+t('title');document.querySelectorAll('[data-text]').forEach(el=>el.textContent=t(el.dataset.text));document.querySelector('#language').value=language;document.querySelector('#search').placeholder=t('searchPlaceholder');const el=document.querySelector('#topic'),current=el.value||q.get('topic')||'all';el.innerHTML=['all',...topics].map(k=>`<option value="${k}">${esc(t(k))}</option>`).join('');el.value=topics.includes(current)?current:'all';render()}
async function load(){document.querySelector('#count').textContent=t('loading');try{const embedded=document.querySelector('#reference-data')?.textContent?.trim();let data;if(embedded)data=JSON.parse(embedded);else{const r=await fetch('method_references.json');if(!r.ok)throw Error('HTTP '+r.status);data=await r.json()}if(!Array.isArray(data.references))throw Error('Invalid reference catalogue');records=data.references.filter(r=>r.id&&r.title&&Array.isArray(r.authors)&&Array.isArray(r.topics)&&Array.isArray(r.methods)&&(!r.url||safe(r.url)));failed=false}catch{failed=true}render()}
document.querySelector('#language').addEventListener('change',e=>{language=e.target.value;const u=new URL(location.href);u.searchParams.set('lang',language);history.replaceState(null,'',u);translate()});['search','topic','recent','sort'].forEach(id=>document.querySelector('#'+id).addEventListener(id==='search'?'input':'change',render));document.querySelector('#export-bib').addEventListener('click',()=>download(bib(filtered()),'ORYVIA_references.bib'));document.querySelector('#export-ris').addEventListener('click',()=>download(ris(filtered()),'ORYVIA_references.ris'));
window.OryviaReferences={select,bib,ris,citation,safe,translations:text,locales,topics};translate();load();
})();
