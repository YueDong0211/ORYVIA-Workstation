(()=>{'use strict';
// Page names, descriptions and categories live in route_registry.js.
const newApps=[['research-chat','questions'],['research-harness','questions'],['population','data'],['method-library','methods'],['research-extensions','exploration'],['read-mapping','data'],['environment-structure','exploration'],['reference-library','data'],['tutorials','methods'],['research-hub','questions'],['workflow','data'],['gwas','data'],['genomic','atlas'],['crossdisciplinary','exploration'],['intake','data'],['study','atlas'],['candidate-review','results'],['phenotype-graph','exploration'],['sources','data']];
const populationPages={'population-start':'gwasRun','population-records':'savedResults'};
const menuLanguages=OryviaRoutes.locales;
const menuLocale=()=>Math.max(0,menuLanguages.indexOf(window.OryviaI18n?.locale));
const menuCopy={
 category:['分析阶段','分析階段','Analysis stages','Étapes de l’analyse','Etapas del análisis','Azterketaren etapak','Etapes de l’anàlisi'],
 empty:['没有匹配工具，请更换关键词或分类。','沒有符合條件的工具，請更換關鍵詞或分類。','No matching tool. Try another keyword or category.','Aucun outil correspondant. Essayez un autre terme ou catégorie.','No hay herramientas coincidentes. Cambie la palabra o categoría.','Ez dago bat datorren tresnarik. Aldatu hitza edo kategoria.','No hi ha eines coincidents. Canvieu el terme o la categoria.']
};
const menuText=k=>menuCopy[k]?.[menuLocale()]||OryviaRoutes.groupLabel(k);
const menuGroups=Object.freeze(Object.fromEntries(Object.entries(OryviaRoutes.groups()).map(([key,ids])=>[key,Object.freeze(ids)])));
let menuCategory='all';
const appName=id=>OryviaRoutes.name(id);
const appDescription=id=>OryviaRoutes.description(id);
const groupOf=id=>OryviaRoutes.group(id)||'methods';
for(const[id,glyph]of newApps){if(!OryviaApps.some(a=>a[0]===id))OryviaApps.push([id,appName(id),appDescription(id),String(OryviaApps.length+1),glyph]);views[id]=appName(id);
 const nav=document.createElement('button');nav.dataset.view=id;nav.dataset.newApp=id;nav.setAttribute('data-no-i18n','');nav.innerHTML='<i>'+OryviaRoutes.icon(id)+'</i><span class="nav-name">'+esc(appName(id))+'</span>';document.querySelector('#navigation').appendChild(nav);
 const tile=document.createElement('button');tile.className='navigator-tile';tile.dataset.navTarget=id;tile.dataset.newApp=id;tile.setAttribute('data-no-i18n','');tile.innerHTML='<span class="application-icon">'+OryviaRoutes.icon(id)+'</span><span class="app-number"></span><strong>'+esc(appName(id))+'</strong><small>'+esc(appDescription(id))+'</small><span class="app-arrow" aria-hidden="true">→</span>';document.querySelector('.navigator-grid').appendChild(tile);
}
const menuGrid=document.querySelector('.navigator-grid');const categories=document.createElement('div');categories.className='menu-categories';categories.setAttribute('data-no-i18n','');categories.setAttribute('role','group');menuGrid.before(categories);const menuEmpty=document.createElement('p');menuEmpty.className='menu-empty';menuEmpty.setAttribute('role','status');menuEmpty.setAttribute('data-no-i18n','');menuGrid.after(menuEmpty);
function categoryState(){categories.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.menuCategory===menuCategory)))}
function filterMenu(){
 categoryState();
 // After enhancement, one filter owns category, query, saved and recent scopes together.
 if(window.OryviaNavigationCraft?.filter){window.OryviaNavigationCraft.filter();return}
 const query=document.querySelector('#appMenuSearch').value.trim().toLowerCase();let count=0;
 for(const tile of menuGrid.querySelectorAll('.navigator-tile[data-nav-target]')){
  const id=tile.dataset.navTarget,allowed=id!=='biological'||S.traitDomain==='disease';
  const group=menuCategory==='all'||groupOf(id)===menuCategory;
  const found=!query||(tile.dataset.search+' '+tile.textContent).toLowerCase().includes(query);
  tile.hidden=!(allowed&&group&&found);if(!tile.hidden)count++;
 }
 menuEmpty.textContent=menuText('empty');menuEmpty.hidden=count>0;
}
function selectCategory(group){menuCategory=group==='all'||Object.hasOwn(menuGroups,group)?group:'all';filterMenu()}
function arrangeMenu(){
 const current=[...menuGrid.querySelectorAll('.navigator-tile[data-nav-target]')];
 const byId=new Map(current.map(tile=>[tile.dataset.navTarget,tile]));
 const order=[...Object.values(menuGroups).flat().filter(id=>byId.has(id)),...current.map(tile=>tile.dataset.navTarget).filter(id=>!Object.values(menuGroups).some(ids=>ids.includes(id)))];
 for(const[id,index]of order.map((id,index)=>[id,index])){
  const tile=byId.get(id);tile.dataset.menuGroup=groupOf(id);tile.dataset.routeStep=String(id==='questions'||id==='run');tile.style.setProperty('--order',index);
  const number=tile.querySelector('.app-number');if(number)number.textContent=String(index+1).padStart(2,'0');
 }
 // Avoid moving focused cards on every page render or language change.
 if(current.map(tile=>tile.dataset.navTarget).join('|')!==order.join('|'))for(const id of order)menuGrid.appendChild(byId.get(id));
 const wanted=['all',...Object.keys(menuGroups)];
 if([...categories.querySelectorAll('button')].map(b=>b.dataset.menuCategory).join('|')!==wanted.join('|')){
  categories.replaceChildren(...wanted.map(key=>{const button=document.createElement('button');button.type='button';button.dataset.menuCategory=key;return button}));
 }
 categories.querySelectorAll('button').forEach(button=>{const label=menuText(button.dataset.menuCategory);if(button.textContent!==label)button.textContent=label});
 categories.setAttribute('aria-label',menuText('category'));filterMenu();
}
categories.addEventListener('click',event=>{const button=event.target.closest('[data-menu-category]');if(button){selectCategory(button.dataset.menuCategory);menuGrid.scrollTop=0}});
document.querySelector('#appMenuSearch').addEventListener('input',()=>{if(!window.OryviaNavigationCraft?.filter)filterMenu()});
const previousNavigatorToggle=navigatorToggle;navigatorToggle=open=>{previousNavigatorToggle(open);if(open){document.querySelector('#appMenuSearch').value='';selectCategory('all')}};
// Every navigation button takes its name (label, aria-label) and its title
// (one-line description) from the route registry.
function labelButton(button,id){
 const title=appName(id),description=appDescription(id);
 button.setAttribute('data-no-i18n','');let label=button.querySelector('.nav-name')||button.querySelector('span:not([id])');
 if(!label){label=document.createElement('span');for(const node of [...button.childNodes])if(node.nodeType===3)node.remove();const glyph=button.querySelector('i');if(glyph)glyph.after(label);else button.appendChild(label)}label.classList.add('nav-name');
 if(label.textContent!==title)label.textContent=title;button.title=description||title;button.setAttribute('aria-label',title);
}
function names(){
 views.home=appName('home');
 for(const [page,key] of Object.entries(populationPages))views[page]=window.OryviaPopulation?.t(key)||'GWAS';
 for(const app of OryviaApps){
  const id=app[0],title=appName(id),description=appDescription(id);views[id]=title;app[1]=title;app[2]=description;
  const tile=menuGrid.querySelector('[data-nav-target="'+id+'"]');
  if(tile){tile.setAttribute('data-no-i18n','');for(const[selector,value]of [['strong',title],['small',description]]){const node=tile.querySelector(selector);if(node&&node.textContent!==value)node.textContent=value}tile.dataset.search=title+' '+description}
 }
 for(const button of document.querySelectorAll('#navigation [data-view]'))if(OryviaRoutes.has(button.dataset.view))labelButton(button,button.dataset.view);
 // The sidebar foot opens pages in this window, so it carries no external-link arrow.
 for(const link of document.querySelectorAll('.sidebar-bottom [data-view],.sidebar-bottom>a[href="/#study"]')){
  const id=link.dataset.view||'study';link.dataset.view=id;link.removeAttribute('target');link.removeAttribute('rel');
  if(link.tagName==='A'&&!link.onclick)link.onclick=event=>{event.preventDefault();goto(id)};
  link.setAttribute('data-no-i18n','');if(link.textContent!==appName(id))link.textContent=appName(id);link.title=appDescription(id);
 }
 // The route catalogue also owns the breadcrumb. Legacy routes are not
 // rerendered by a language event, so never leave their old translated title.
 const breadcrumb=document.querySelector('#viewTitle');
 if(breadcrumb&&(S.view==='home'||populationPages[S.view]||OryviaApps.some(app=>app[0]===S.view))){breadcrumb.setAttribute('data-no-i18n','');breadcrumb.textContent=views[S.view]}
 arrangeMenu();
}
window.OryviaTools=Object.freeze({groups:menuGroups,groupOf,name:appName,description:appDescription,groupLabel:menuText,selectCategory,refresh:names,get category(){return menuCategory}});
 const oldRender=render;render=()=>{names();if(!populationPages[S.view]&&!newApps.some(a=>a[0]===S.view)){oldRender();return}StudioVisuals.clear();window.Studio3D?.dispose();window.PremiumScene?.dispose();OryviaState.scrollObserver?.disconnect();document.body.dataset.view=S.view;document.body.classList.remove('oryvia-at-home');document.querySelector('#viewTitle').textContent=views[S.view];document.querySelector('#app').innerHTML='';
 if(S.view==='research-chat')window.OryviaHomeResearch?.render();
  else if(S.view==='population')window.OryviaGwasStudio?.render('population');
  else if(S.view==='research-harness')window.OryviaGwasStudio?.render('harness');
  else if(populationPages[S.view])window.OryviaPopulation?.render();
 if(S.view==='method-library')window.OryviaMethodLibrary?.render();
 if(S.view==='research-extensions')window.OryviaResearchExtensions?.render();
 if(S.view==='environment-structure')window.OryviaEnvironmentStructure?.render();
 if(S.view==='reference-library')window.OryviaReferenceLibrary?.render();
 if(S.view==='read-mapping')window.OryviaReadMapping?.render();
 if(S.view==='tutorials')window.OryviaTutorials?.render();
 if(S.view==='research-hub')window.OryviaResearchHub?.render();
 if(S.view==='sources')window.OryviaSources?.render();
 if(S.view==='candidate-review')OryviaCandidateReview.render();
 if(S.view==='phenotype-graph')OryviaPhenotypeGraph.render();
 if(S.view==='intake')OryviaIntake.render();
 if(S.view==='study')OryviaCurrentStudy.render();
 if(S.view==='workflow')OryviaWorkflow.render();
 if(S.view==='gwas'){document.querySelector('#app').innerHTML='<div id="gwasImport" data-no-i18n></div>';OryviaGwas.mount('#gwasImport')}
 if(S.view==='genomic'){document.querySelector('#app').innerHTML='<div id="genomicAnnotation" data-no-i18n></div>';OryviaGenome.mount('#genomicAnnotation')}
 if(S.view==='guide'){goto('research-chat');return}
 if(S.view==='crossdisciplinary')window.OryviaCrossLab?.render();
 window.OryviaScene?.setProgress(.76);document.querySelectorAll('#navigation [data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===S.view));
};
 window.addEventListener('oryvia-language-changed',()=>{names();if(populationPages[S.view]||newApps.some(a=>a[0]===S.view))render()});names();if(S.view==='home')render();
 function openLegacyGuide(){
  if(location.hash!=='#guide')return;
  const url=new URL(location.href);url.hash='research-chat';
  history.replaceState(history.state,'',url);
  if(S.view!=='research-chat')goto('research-chat');
 }
 window.addEventListener('hashchange',openLegacyGuide);
 openLegacyGuide();
 if(location.hash==='#study')setTimeout(()=>{if(location.hash==='#study'&&S.view==='home')goto('study')},350);
 else if(location.hash==='#population')setTimeout(()=>{if(S.view==='home')goto('population')},0);
})();
