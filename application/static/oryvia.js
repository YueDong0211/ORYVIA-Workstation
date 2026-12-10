'use strict';
// ORYVIA adds the entry, application desktop and local feedback to the scientific workbench.
// Names and descriptions come from route_registry.js; this list keeps order and legacy glyphs.
const OryviaApps=[['data','data'],['questions','questions'],['run','run'],['results','results'],['atlas','atlas'],['biological','questions'],['exploration','exploration'],['formula-diy','methods'],['principles','methods'],['figures','atlas'],['methods','methods'],['history','history'],['feedback','history']].map(([id,glyph],i)=>[id,OryviaRoutes.name(id,'zh-Hans'),OryviaRoutes.description(id,'zh-Hans'),String(i+1).padStart(2,'0'),glyph]);
for(const id of ['home',...OryviaApps.map(app=>app[0])])views[id]=OryviaRoutes.name(id,'zh-Hans');
const OryviaState={cards:65,formulas:237,questions:36,feedback:[],introTimer:null,scrollObserver:null,sceneMounted:false,sceneContainer:null,progress:0};
document.title='ORYVIA · 稻见 — 单倍型与表型研究工作站';
$('.brand').innerHTML='<img class="oryvia-brand-mark" src="brand/oryvia-mark.svg" alt="稻见标志"><div>ORYVIA<small>稻见 · 单倍型研究工作站</small></div>';
$('.brand').setAttribute('aria-label','ORYVIA 首页');
$('.brand').addEventListener('click',e=>{e.preventDefault();goto('home')});

$('.breadcrumbs').firstChild.textContent='ORYVIA ';
document.body.insertAdjacentHTML('afterbegin','<div id="natureStage" class="oryvia-nature-stage" aria-hidden="true"></div><div class="oryvia-atmosphere" aria-hidden="true"></div>');
$('.ambient-waves')?.remove();
$('#navigation').innerHTML='<button data-view="home" class="active"><i>'+OryviaRoutes.icon('home')+'</i>'+OryviaRoutes.name('home','zh-Hans')+'</button>'+OryviaApps.map(([id,title,desc,n,glyph],i)=>`${i===3||i===7?'<div class="nav-line"></div>':''}<button data-view="${id}"><i>${OryviaRoutes.icon(id)}</i>${title}${id==='data'?'<span id="dataCount"></span>':id==='questions'?'<span id="moduleCount"></span>':''}</button>`).join('');
$('#openNavigator').setAttribute('aria-label','应用菜单');
$('#openNavigator').innerHTML=icon('questions')+'<span>应用菜单</span><kbd>⌘ K</kbd>';
$('#navigatorOverlay .navigator-panel').innerHTML=`<div class="navigator-head"><div><span class="eyebrow">ORYVIA APPLICATIONS</span><h2>研究工作台</h2><p>选择一项任务，继续你的分析。</p></div><button class="navigator-close" id="closeNavigator" aria-label="关闭应用菜单">×</button></div><label class="app-search"><span>⌕</span><input id="appMenuSearch" placeholder="查找数据、效应、公式或图形…" aria-label="查找应用"></label><div class="navigator-grid">${OryviaApps.map(([id,title,desc,n,glyph],i)=>`<button class="navigator-tile" style="--order:${i}" data-nav-target="${id}" data-search="${title} ${desc}"><span class="application-icon">${OryviaRoutes.icon(id)}</span><span class="app-number">${n}</span><strong>${title}</strong><small>${desc}</small><span class="app-arrow" aria-hidden="true">→</span></button>`).join('')}</div><div class="navigator-foot"><button class="button small" data-nav-target="home">回到首页</button><span>Ctrl / ⌘ K 打开 · Esc 关闭</span></div>`;
$('#closeNavigator').onclick=()=>navigatorToggle(false);
$('#appMenuSearch').addEventListener('input',e=>{if(window.OryviaTools)return;const s=e.target.value.trim().toLowerCase();$$('.navigator-tile').forEach(b=>b.hidden=!(b.dataset.search+' '+b.textContent).toLowerCase().includes(s))});
$('.sidebar-bottom').insertAdjacentHTML('beforeend','<button class="oryvia-feedback-link" data-view="feedback" data-no-i18n>'+OryviaRoutes.name('feedback')+'</button>');
const baseNavigatorToggle=navigatorToggle;
navigatorToggle=open=>{baseNavigatorToggle(open);if(open&&!window.OryviaTools){$('#appMenuSearch').value='';$$('.navigator-tile').forEach(b=>b.hidden=false)}};
$('#openNavigator').onclick=()=>navigatorToggle(true);
$('.topright').insertAdjacentHTML('beforeend',`<button class="button small oryvia-utility" id="oryviaSettingsOpen" aria-label="Appearance" title="Appearance">☷</button><button class="button small oryvia-utility" id="oryviaChainOpen" aria-label="Linked analyses" title="Linked analyses">${icon('exploration')}</button>`);
$('#oryviaSettingsOpen').onclick=()=>window.OryviaSettings?.open();$('#oryviaChainOpen').onclick=()=>window.OryviaEvidence?.open();

function sceneReady(){
 const container=$('#natureStage');
 if(window.OryviaScene&&OryviaState.sceneContainer!==container){window.OryviaScene.mount(container,{mode:'hero'});OryviaState.sceneContainer=container;OryviaState.sceneMounted=true;window.OryviaScene.pause(!!StudioVisuals.paused)}
 updateChapter();
}
window.addEventListener('oryvia-scene-ready',sceneReady);
function updateChapter(){
 if(S.view!=='home'){window.OryviaScene?.setProgress(.76);return}
 const panels=$$('[data-story-progress]');
 if(!panels.length)return;
 const position=scrollY;
 let progress=0;
 for(let i=0;i<panels.length-1;i++){
  const a=panels[i].offsetTop,b=panels[i+1].offsetTop;
  if(position>=a&&position<b){const ratio=Math.max(0,Math.min(1,(position-a)/(b-a)));progress=Number(panels[i].dataset.storyProgress)*(1-ratio)+Number(panels[i+1].dataset.storyProgress)*ratio;break}
  if(position>=b)progress=Number(panels[i+1].dataset.storyProgress);
 }
 OryviaState.progress=progress;window.OryviaScene?.setProgress(progress);
 $('#storyProgress')?.style.setProperty('--progress',String(Math.min(1,scrollY/Math.max(1,($('#appDock')?.offsetTop||innerHeight*3)))));
 const index=progress<.3?0:progress<.75?1:2;
 $$('[data-story-jump]').forEach((b,i)=>{b.classList.toggle('active',i===index);b.setAttribute('aria-current',i===index?'step':'false')});
}
let scrollQueued=false;
window.addEventListener('scroll',()=>{if(!scrollQueued){scrollQueued=true;requestAnimationFrame(()=>{updateChapter();scrollQueued=false})}},{passive:true});
window.addEventListener('resize',updateChapter,{passive:true});

function appTile(item){const[id,,,n]=item,title=OryviaRoutes.name(id),desc=OryviaRoutes.description(id);return `<button class="oryvia-app-card" data-view="${id}"><span class="application-icon">${OryviaRoutes.icon(id)}</span><span class="app-number">${n}</span><strong>${title}</strong><small>${desc}</small><span class="app-arrow" aria-hidden="true">→</span></button>`}
homeView=()=>{
 const p=S.preview;
 $('#app').innerHTML=`<div class="oryvia-home"><nav class="story-nav" aria-label="首页章节"><button data-story-jump="0" class="active">01 <span>材料</span></button><button data-story-jump="1">02 <span>响应</span></button><button data-story-jump="2">03 <span>效应</span></button><span class="story-nav-line" id="storyProgress"></span></nav>
 <section class="oryvia-chapter chapter-rice" data-story-progress="0" id="story0"><div class="chapter-copy"><span class="oryvia-overline"><b></b> ORYVIA · 稻见</span><h1>从一株水稻，<br>走向一个<br><em>可验证的发现。</em></h1><p>连接材料表型与单倍型。估计调整效应，恢复后验分布，组织值得验证的候选。</p><div class="chapter-actions"><button class="button primary" data-oryvia-action="desktop">进入工作台 <span>→</span></button><button class="button ghost" data-action="demo">载入示例矩阵</button></div><div class="chapter-footnote"><span>HAPLOTYPE × PHENOTYPE</span><small>水稻抗病研究 · 定量性状分析</small></div></div><button class="scroll-cue" data-story-jump="1"><span class="mouse-outline"><i></i></span><span>下滑，进入研究</span><b>↓</b></button><span class="scene-caption">PHOTO · INTERACTIVE RENDER</span></section>
 <section class="oryvia-chapter chapter-cell" data-story-progress="0.5" id="story1"><div class="chapter-copy"><span class="oryvia-overline">02 / BIOLOGICAL RESPONSE</span><h2>响应有差异。<br>解释需要<br><em>材料与证据。</em></h2><p>比较亚群背景，追溯携带材料，连接 Hap 与 OG。抗病、感病、共享响应和条件差异，各自形成可阅读的结果表。</p><div class="chapter-chips"><span>材料支持</span><span>亚群背景</span><span>Hap—OG</span><span>抗感方向</span></div><button class="button ghost" data-view="biological">浏览生物学问题 →</button></div><span class="scene-caption">HD · 1920 × 1080 · Pexels / Dr.Vivasayam</span></section>
 <section class="oryvia-chapter chapter-signal" data-story-progress="1" id="story2"><div class="chapter-copy"><span class="oryvia-overline">03 / EFFECT & UNCERTAINTY</span><h2>让效应的<br>强度与边界，<br><em>一起被看见。</em></h2><p>在同一条件内按后验有利效应排序，同时阅读可信区间、目标支持与材料稳定性。拖动参数，检查排名和响应结构如何变化。</p><div class="chapter-metrics"><div><strong data-oryvia-count="cards">${OryviaState.cards}</strong><span>方法卡片</span></div><div><strong data-oryvia-count="formulas">${OryviaState.formulas}</strong><span>公式与来源</span></div><div><strong data-oryvia-count="questions">${OryviaState.questions}</strong><span>生物学问题</span></div></div><button class="button ghost" data-view="principles">打开原理实验台 →</button></div><span class="scene-caption">PHOTO · EFFECT WORKSPACE</span></section>
 <section class="oryvia-desktop" id="appDock"><div class="desktop-head"><div><span class="oryvia-overline">YOUR RESEARCH DESKTOP</span><h2>选择一项任务。</h2><p>${p?`当前材料 ${p.n} 份，表型 ${p.traits} 列，Hap ${p.haps} 列。`:'从矩阵开始，也可以先浏览公式、图形与已有研究。'}</p></div><div class="desktop-tools"><button class="button small" data-oryvia-action="replay">重播开场</button><button class="button small" data-action="templates">下载矩阵模板 ↓</button></div></div><div class="oryvia-app-grid">${OryviaApps.map(appTile).join('')}</div><article class="oryvia-archive"><div><span class="oryvia-overline">RESEARCH ARCHIVE</span><h3>合成示例与方法记录</h3><p>查看示例数据、效应解释与分析方法</p></div><a class="button ghost" href="/#study" target="_blank" rel="noopener">打开示例 ↗</a></article></section></div>`;
 OryviaState.scrollObserver?.disconnect();
 OryviaState.scrollObserver=new IntersectionObserver(items=>items.forEach(item=>{if(item.isIntersecting)item.target.classList.add('chapter-visible')}),{threshold:.18});
 $$('.oryvia-chapter,.oryvia-desktop').forEach(el=>OryviaState.scrollObserver.observe(el));
 requestAnimationFrame(sceneReady);
};

function introScreen(force=false){
 if(window.OryviaMotion)return window.OryviaMotion.intro(force);
 if(force)window.__oryviaIntroForce=true;
}

async function feedbackView(){
 $('#app').innerHTML=pageHead('FEEDBACK / LOCAL RECORDS','反馈与建议','记录问题及复现步骤。反馈保存到当前工作站，可以导出后交给维护者。')+`<div class="feedback-layout"><section class="panel"><div class="panel-head"><h2>记录一条反馈</h2></div><form class="panel-body" id="feedbackForm"><div class="field-grid"><label>问题类型<select id="feedbackCategory"><option value="interface">界面与交互</option><option value="calculation">计算与结果</option><option value="methods">公式与解释</option><option value="data">数据格式</option><option value="feature">功能建议</option><option value="other">其他</option></select></label><label>关联运行<input id="feedbackRun" value="${esc(S.result?.run_id||'')}" placeholder="可选：运行编号"></label></div><label class="feedback-field">问题或建议<textarea id="feedbackMessage" required minlength="5" maxlength="12000" rows="6" placeholder="请描述实际遇到的问题，或希望增加的功能。"></textarea></label><label class="feedback-field">复现步骤<textarea id="feedbackSteps" rows="3" placeholder="例如：导入哪些类型的矩阵，选择了哪个模块，在哪一步出现问题。"></textarea></label><label class="feedback-field">预期结果<textarea id="feedbackExpected" rows="2" placeholder="你希望看到的结果或行为。"></textarea></label><label class="feedback-field">联系方式（可选）<input id="feedbackContact" placeholder="如需后续联系，可自愿填写"></label><label class="feedback-check"><input id="feedbackEnvironment" type="checkbox" checked>附上浏览器与窗口尺寸</label><p class="helper">关联运行只记录编号。分析矩阵不会自动加入反馈包。</p><div id="feedbackError" role="status"></div><button class="button primary" type="submit">保存反馈</button></form></section><section class="panel"><div class="panel-head"><h2>本地反馈记录</h2><a class="button small" href="/api/feedback-download">导出全部 ↓</a></div><div class="panel-body" id="feedbackRecords"><p class="helper">正在读取…</p></div></section></div>`;
 $('#feedbackForm').addEventListener('submit',async e=>{e.preventDefault();const b=$('button[type=submit]',e.target);b.disabled=true;try{await api('/api/feedback',{category:$('#feedbackCategory').value,message:$('#feedbackMessage').value,steps:$('#feedbackSteps').value,expected:$('#feedbackExpected').value,contact:$('#feedbackContact').value,run_id:$('#feedbackRun').value,view:S.view,include_environment:$('#feedbackEnvironment').checked,browser:navigator.userAgent,viewport:innerWidth+'×'+innerHeight});$('#feedbackMessage').value='';$('#feedbackSteps').value='';$('#feedbackExpected').value='';$('#feedbackError').innerHTML='<p class="feedback-saved">已保存到本地，可以导出分享。</p>';await refreshFeedback()}catch(error){$('#feedbackError').innerHTML=`<p class="error" role="alert">${esc(error.message)}</p>`}finally{b.disabled=false}});
 await refreshFeedback();
}
async function refreshFeedback(){
 try{const result=await api('/api/feedback');OryviaState.feedback=result.records;const names={interface:'界面与交互',calculation:'计算与结果',methods:'公式与解释',data:'数据格式',feature:'功能建议',other:'其他'};const status={open:'待处理',in_progress:'处理中',resolved:'已解决'};const el=$('#feedbackRecords');if(!el)return;el.innerHTML=result.records.length?result.records.map(r=>`<article class="feedback-record"><div class="row"><span class="badge">${names[r.category]||r.category}</span><small>${esc(r.created_at.slice(0,16).replace('T',' '))} UTC</small></div><p>${esc(r.message)}</p>${r.steps?`<details><summary>复现步骤</summary><p>${esc(r.steps)}</p></details>`:''}<div class="row"><select data-feedback-status="${r.id}" aria-label="反馈状态">${Object.entries(status).map(([v,l])=>opt(v,l,r.status)).join('')}</select><a class="button small" href="/api/feedback-download/${r.id}">导出反馈包 ↓</a></div></article>`).join(''):'<div class="feedback-empty">暂无反馈记录。<br><small>提交后会显示编号、状态及导出入口。</small></div>'}catch(e){$('#feedbackRecords').innerHTML=`<p class="error" role="alert">${esc(e.message)}</p>`}
}
document.addEventListener('change',async e=>{const id=e.target.dataset.feedbackStatus;if(id){try{await api('/api/feedback-update',{id,status:e.target.value});toast('反馈状态已更新')}catch(err){toast(err.message)}}});

const oryviaBaseRender=render;
render=()=>{
 OryviaState.scrollObserver?.disconnect();
 if(['biological','principles','figures','feedback','formula-diy'].includes(S.view)){
  StudioVisuals.clear();window.Studio3D?.dispose();window.PremiumScene?.dispose();
  if(S.view==='feedback')feedbackView();else if(S.view==='formula-diy')window.OryviaFormulaDIY?.render();else if(window.BiologyStudio)window.BiologyStudio.render({biological:'questions',principles:'principles',figures:'figures'}[S.view]);else $('#app').innerHTML=pageHead('RESEARCH WORKSPACE',views[S.view],'正在准备当前模块。');
 }else oryviaBaseRender();
 document.body.dataset.view=S.view;document.body.classList.toggle('oryvia-at-home',S.view==='home');
 if($('#moduleCount'))$('#moduleCount').textContent=S.selected.size;
 if($('#dataCount'))$('#dataCount').textContent=Object.keys(S.files).length||'';
 window.OryviaI18n?.localize();
 requestAnimationFrame(sceneReady);
};
const oryviaBaseLoad=loadResult;
loadResult=async id=>{const prior=S.result?.run_id;const r=await oryviaBaseLoad(id);if(prior!==id)S.exploration=null;window.BiologyStudio?.setData({result:S.result,dataset:null,modules:{}});return r};
document.addEventListener('click',e=>{
 const jump=e.target.closest('[data-story-jump]');if(jump){if(window.OryviaChapters)window.OryviaChapters.goToId('story'+jump.dataset.storyJump);else $('#story'+jump.dataset.storyJump)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});return}
 const b=e.target.closest('[data-oryvia-action]');if(!b)return;
 if(b.dataset.oryviaAction==='desktop'){if(window.OryviaChapters)window.OryviaChapters.goToId('appDock');else $('#appDock')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 if(b.dataset.oryviaAction==='replay')introScreen(true);
});
$('#motionToggle').addEventListener('click',()=>setTimeout(()=>window.OryviaScene?.pause(!!StudioVisuals.paused),0));
Promise.all([fetch('/api/exploration-catalog').then(r=>r.json()),fetch('/api/biological-questions').then(r=>r.json())]).then(([methods,questions])=>{const cards=methods.cards||methods.methods||[];OryviaState.cards=cards.length||65;OryviaState.formulas=cards.reduce((s,c)=>s+(c.equations||c.formulas||[]).length,0)||237;OryviaState.questions=(questions.questions||questions.cards||[]).length||36;for(const [k,v]of Object.entries(OryviaState))$$(`[data-oryvia-count="${k}"]`).forEach(el=>el.textContent=v)}).catch(()=>{});
render();introScreen();
// Route motion is owned by motion_lifecycle.js.

document.addEventListener('pointermove',event=>{const card=event.target.closest('.oryvia-app-card,.navigator-tile');if(!card||StudioVisuals.paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const rect=card.getBoundingClientRect(),x=(event.clientX-rect.left)/rect.width-.5,y=(event.clientY-rect.top)/rect.height-.5;card.style.setProperty('--tilt-x',(-y*6)+'deg');card.style.setProperty('--tilt-y',(x*6)+'deg')},{passive:true});
window.addEventListener('oryvia-language-changed',()=>{if(['principles','figures'].includes(S.view))window.BiologyStudio?.refresh()});
window.Oryvia={state:OryviaState,apps:OryviaApps,introScreen,feedbackView,updateChapter};
