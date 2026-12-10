'use strict';
const StudioIcons={
 home:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3"/>',
 data:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
 questions:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm-9 5 9 5 9-5m-9 5v10"/>',
 run:'<path d="m9 5 11 7-11 7Z"/><path d="M4 5v14"/>',
 results:'<path d="M4 4h16M4 10h9M4 16h7M4 22h16m-5-8 3 3 5-7"/>',
 atlas:'<circle cx="12" cy="12" r="3"/><circle cx="4" cy="4" r="2"/><circle cx="20" cy="5" r="2"/><circle cx="5" cy="20" r="2"/><circle cx="20" cy="19" r="2"/><path d="m6 6 4 4m4 0 4-4M6 18l4-4m4 0 4 3"/>',
 exploration:'<path d="M9 2h6m-5 0v7L4 19c-1 2 0 3 2 3h12c2 0 3-1 2-3L14 9V2M7 15h10"/><circle cx="11" cy="18" r=".6"/>',
 methods:'<path d="M5 4h14v17H5Zm4 5h6m-6 4h3m-3 4h6"/>',
 history:'<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7m2-5v7l4 3"/>'};
function icon(name){return `<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true">${StudioIcons[name]||StudioIcons.home}</svg>`}
views.exploration=OryviaRoutes.name('exploration','zh-Hans');
if(!$('#navigation [data-view=exploration]'))$('#navigation [data-view=methods]').insertAdjacentHTML('beforebegin',`<button data-view="exploration"><i>${icon('exploration')}</i>${OryviaRoutes.name('exploration','zh-Hans')}<span>5</span></button>`);
$$('#navigation [data-view]').forEach(b=>{const i=$('i',b);if(i)i.innerHTML=icon(b.dataset.view)});
$('.topright').insertAdjacentHTML('afterbegin',`<button class="button small navigator-trigger" id="openNavigator" aria-label="展开工作空间菜单" aria-expanded="false">${icon('questions')}<span>工作空间</span><kbd>⌘ K</kbd></button>`);
document.body.insertAdjacentHTML('afterbegin',`<svg class="ambient-waves" viewBox="0 0 800 600" aria-hidden="true">${Array.from({length:17},(_,i)=>`<ellipse cx="400" cy="300" rx="${80+i*20}" ry="${28+i*15}" transform="rotate(${i*3-23} 400 300)"/>`).join('')}</svg>`);
const navItems=['home','data','questions','run','results','atlas','exploration','methods','history'].map(id=>[id,OryviaRoutes.name(id,'zh-Hans'),OryviaRoutes.description(id,'zh-Hans')]);
document.body.insertAdjacentHTML('beforeend',`<div class="menu-overlay" id="navigatorOverlay" role="dialog" aria-modal="true" aria-label="工作空间导航" aria-hidden="true"><div class="navigator-panel"><div class="navigator-head"><div><h2>下一步，探索什么？</h2></div><button class="navigator-close" id="closeNavigator" aria-label="关闭菜单">×</button></div><div class="navigator-grid">${navItems.map(([id,title,desc],i)=>`<button class="navigator-tile" style="--order:${i}" data-nav-target="${id}">${icon(id)}<strong>${title}</strong><small>${desc}</small></button>`).join('')}</div><p class="navigator-note">ESC 关闭 · Ctrl / ⌘ K 随时唤出工作空间</p></div></div>`);
let priorFocus=null;
function navigatorToggle(open){
 const overlay=$('#navigatorOverlay');
 if(overlay.classList.contains('is-open')===open)return;
 if(open){
  const focusAtOpen=document.activeElement;
  priorFocus=focusAtOpen;
  overlay.classList.add('is-open');
  overlay.setAttribute('aria-hidden','false');
  $('#openNavigator').setAttribute('aria-expanded','true');
  setTimeout(()=>{
   if(overlay.classList.contains('is-open')&&document.activeElement===focusAtOpen&&!overlay.contains(document.activeElement))
    ($('#appMenuSearch')||$('#closeNavigator'))?.focus({preventScroll:true});
  },50);
 }else{
  overlay.classList.remove('is-open');
  $('#openNavigator').setAttribute('aria-expanded','false');
  priorFocus?.focus({preventScroll:true});
  overlay.setAttribute('aria-hidden','true');
  priorFocus=null;
 }
}
$('#openNavigator').onclick=()=>navigatorToggle(true);$('#closeNavigator').onclick=()=>navigatorToggle(false);
$('#navigatorOverlay').addEventListener('click',e=>{if(e.target.id==='navigatorOverlay')navigatorToggle(false);const b=e.target.closest('[data-nav-target]');if(b){navigatorToggle(false);goto(b.dataset.navTarget)}});
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||document.querySelector('dialog:modal'))return;
 const overlay=$('#navigatorOverlay'),open=overlay.classList.contains('is-open');
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
  e.preventDefault();
  navigatorToggle(!open);
 }else if(open&&e.key==='Escape'){
  e.preventDefault();
  navigatorToggle(false);
 }else if(open&&e.key==='Tab'){
  const buttons=$$('button',overlay),first=buttons[0],last=buttons.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
 }
});

homeView=()=>{
 const p=S.preview;
 $('#app').innerHTML=`<section class="hero"><div class="hero-world" id="immersiveWorld" aria-label="可拖动旋转的三维信号结构示意"></div><div class="hero-copy"><span class="live-pill"><b></b> HAPLOTYPE × PHENOTYPE</span><h1>看见信号。<br>发现值得验证的<br><em>单倍型。</em></h1><div class="hero-subtitle">From patterns to evidence.</div><p>连接表型与单倍型矩阵。让贝叶斯效应、材料稳定性和生物学解释，在同一个工作空间中汇合。</p><div class="row">${btn(p?'继续我的研究 →':'开始一项研究 →','data','primary')}${btn('体验示例数据','demo','ghost')}</div></div><div class="floating-metric"><small>POSTERIOR EFFECT</small><strong>β · E[B]</strong><p>效应与不确定性，一起解读</p></div><div class="floating-metric secondary"><small>RESEARCH QUESTIONS</small><strong>10 + 5</strong><p>生物学模块 · 探索分支</p></div><span class="hero-orbit-note">拖动旋转 · 三维结构示意</span></section>
 <div class="hero-stats"><div><strong>${p?p.n:'02'}</strong><span>${p?'当前材料':'核心矩阵'}<br>${p?'已对齐的材料编号':'表型 × 单倍型'}</span></div><div><strong>50</strong><span>方法卡片<br>用途与执行范围</span></div><div><strong>181</strong><span>公式档案<br>原理、符号与来源</span></div><div><strong>LOCAL</strong><span>本地研究空间<br>数据与结果可追溯</span></div></div>
 <div class="section-head"><div><h2 style="margin-top:10px">让问题，带着分析往前走。</h2></div><span class="welcome-hint">矩阵 → 效应 → 候选 → 生物学解释</span></div><div class="feature-grid"><article class="feature-card"><div style="color:#9ac4a2">${icon('data')}</div><h3 style="margin:21px 0 12px">把数据放进来。</h3><p>拖入矩阵、粘贴表格，或从模板开始。自动核对材料编号、编码与数据结构，保留每一步处理记录。</p>${btn('进入数据工作台 →','data','small')}<span class="feature-no">01</span></article><article class="feature-card"><div style="color:#9ac4a2">${icon('questions')}</div><h3 style="margin:21px 0 12px">选你想回答的问题。</h3><p>关注候选效应、材料稳定性、亚群背景或单倍型效应比较。相关模块共用同一份数据和明确的效应坐标。</p>${btn('选择研究模块 →','questions','small')}<span class="feature-no">02</span></article><article class="feature-card"><div style="color:#9ac4a2">${icon('exploration')}</div><h3 style="margin:21px 0 12px">走进效应的内部。</h3><p>拖动阈值，切换后验设置，旋转三维空间。在探索实验室里检查排序、响应形状与名单风险。</p><button class="button small" data-view="exploration">打开探索实验室 →</button><span class="feature-no">03</span></article></div>
 <div class="chapter-label">THE RESEARCH CONTINUUM</div><div class="research-pills">${[['效应与稳定性','results'],['材料亚群与分波','exploration'],['Hap—OG 关系','atlas'],['完整公式与来源','exploration'],['数据版本与导出','history']].map(([label,v])=>`<button data-view="${v}">${label} →</button>`).join('')}</div><div class="research-route"><b>上传或粘贴矩阵</b><span>→</span><b>调整关联与完整后验</b><span>→</span><b>按效应读候选</b><span>→</span><b>交互探索与导出</b></div><article class="mini-archive"><div class="archive-glyph">∿</div><div><h3>合成示例与方法记录</h3><p>查看示例数据、效应解释与分析方法。</p></div><a class="button small" href="/#study" target="_blank" rel="noopener">打开示例 ↗</a></article>`;
 // The start-up render passes through home before a deep link opens its page; import three.js only if home stays.
 requestAnimationFrame(()=>{if(window.PremiumScene)window.PremiumScene.mount($('#immersiveWorld'));else setTimeout(()=>{if(S.view==='home'&&$('#immersiveWorld')?.isConnected)window.OryviaLazy?.module('/premium3d.js').catch(()=>{})},600)});
};
const previousRender=render;
render=()=>{window.PremiumScene?.dispose();if(S.view==='exploration'){StudioVisuals.clear();window.Studio3D?.dispose();$('#moduleCount').textContent=S.selected.size;window.explorationView?.()}else previousRender();document.body.dataset.view=S.view;$$('.feature-card,.question-card').forEach(el=>{el.onpointermove=e=>{const r=el.getBoundingClientRect();el.style.setProperty('--mx',e.clientX-r.left+'px');el.style.setProperty('--my',e.clientY-r.top+'px')}})};
// Route motion is owned by motion_lifecycle.js.

document.addEventListener('pointerdown',e=>{const target=e.target.closest('.button,.navigator-tile,.tabs button');if(!target||StudioVisuals.paused||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const r=target.getBoundingClientRect(),size=Math.max(r.width,r.height)*.7,span=document.createElement('span');span.className='click-ripple';span.style.cssText=`width:${size}px;height:${size}px;left:${e.clientX-r.left-size/2}px;top:${e.clientY-r.top-size/2}px`;target.appendChild(span);span.addEventListener('animationend',()=>span.remove())});
window.addEventListener('premium-scene-ready',()=>{if(S.view==='home'&&$('#immersiveWorld'))window.PremiumScene.mount($('#immersiveWorld'))});
const originalHistoryView=historyView;
const premiumRun=runView;
runView=()=>{premiumRun();if((typeof resolvedNativeBackend==='function'?resolvedNativeBackend()==='mashr':S.preview?.traits>=2)&&$('#runError'))$('#runError').insertAdjacentHTML('beforebegin',`<details class="runtime-settings" style="margin-top:18px"><summary class="helper">计算设置与复现参数</summary><p class="helper" style="margin:12px 0">这些参数控制误差相关的数值估计与计算复现；不作为候选效应的生物学判定阈值。实际停止原因和迭代轨迹随结果保存。</p><div class="field-grid"><label>EM 最大迭代次数<input data-runtime-param="emMax" type="number" min="1" max="1000" step="1" value="${S.emMax??30}"></label><label>EM 对数似然增量容差<input data-runtime-param="emTol" type="number" min="0.000001" step="any" value="${S.emTol??1}"></label><label>复现用随机种子<input data-runtime-param="seed" type="number" min="0" step="1" value="${S.seed??1}"></label></div><p class="helper" style="margin-top:12px"><a href="https://stephenslab.github.io/mashr/reference/mash_estimate_corr_em.html" target="_blank" rel="noopener">参数定义：mashr EM 误差相关估计</a></p></details>`)};
document.addEventListener('change',e=>{const key=e.target.dataset.runtimeParam;if(key){const v=Number(e.target.value);if(Number.isFinite(v)&&v>=0)S[key]=key==='emTol'?Math.max(1e-6,v):Math.max(key==='emMax'?1:0,Math.round(v))}});
const originalLoadResult=loadResult;
loadResult=async id=>{S.maxRisk=null;S.requireLower=false;S.requireStable=false;return originalLoadResult(id)};
const premiumResults=resultsView;
resultsView=()=>{premiumResults();if(!S.result)return;const d=S.result.quality?.native_em_diagnostics;if(d&&d.converged===false)$('.plot-grid')?.insertAdjacentHTML('beforebegin',`<div class="premium-numerics-status">本次 EM 达到迭代上限，尚未满足停止准则。SIMPLE 与 EM 结果分别保留；正式解读前可在运行配置中增加迭代上限并复核目标函数。实际状态：${esc(d.termination)}。</div>`);const caption=$('.chart-note');if(caption)caption.insertAdjacentHTML('beforeend',' 相同Pattern成员在散点中合并为一个位置，成员名单保留在表中。')};
historyView=async()=>{await originalHistoryView();$$('[data-open-run]').forEach(b=>b.parentElement.insertAdjacentHTML('beforeend',`<button class="button small" data-restore-run="${b.dataset.openRun}">恢复数据继续分析</button>`))};
async function restoreSavedInputs(runId){
 if(window.OryviaSavedRecords?.ensureNativeInputs){try{const restored=await window.OryviaSavedRecords.ensureNativeInputs(runId);if(restored)goto('data');return restored}catch(error){toast(error.message);return false}}
 if(window.OryviaProject?.locked()){toast(OryviaProject.t('locked'));return false}
 if(typeof runId!=='string'||!/^[A-Za-z0-9_]+$/.test(runId))return false;
 const selectedView=S.view,selectedDataset=S.dataset,selectedName=S.name,selectedFiles=Object.entries(S.files||{});
 try{
  const d=await api('/api/restore',{run_id:runId}),prev=await api('/api/result/'+encodeURIComponent(runId));
  if(S.view!==selectedView||S.dataset!==selectedDataset||S.name!==selectedName||selectedFiles.length!==Object.keys(S.files||{}).length||selectedFiles.some(([key,value])=>S.files[key]!==value))return false;
  if(d.source_run_id&&d.source_run_id!==runId||prev.run_id&&prev.run_id!==runId)throw Error('Saved input source does not match the selected run.');
  const originalName=[prev.project_name,d.project_name,prev.name,d.name].find(value=>typeof value==='string'&&value.trim())||'';
  const config=prev.config||{},directions=structuredClone(config.directions||{}),deltas=structuredClone(config.delta||{});
  const options=d.options&&typeof d.options==='object'?structuredClone(d.options):null;
  const selected=new Set(config.modules||['association']),normalized=(prev.rows||[]).map(normalize);
  S.dataset=d.dataset_id;S.preview=d.preview;S.files=d.files&&typeof d.files==='object'?d.files:{};
  if(options)S.options=options;
  S.directions=directions;S.deltas=deltas;S.selected=selected;S.name=originalName;
  S.minCarriers=config.min_carriers??3;S.stabilityTop=String(config.stability_top_n??100);
  S.bayesBackendPreference=['single_trait_eb','mashr'].includes(config.bayes_backend)?config.bayes_backend:'auto';
  S.emMax=config.mash?.em_max_iter??30;S.emTol=config.mash?.em_tol??1;S.seed=config.mash?.seed??1;
  S.job=null;S.editBuffer?.clear?.();S.editPage=null;
  S.result=prev;S.normalized=normalized;goto('data');toast('数据已恢复，可以编辑并建立新运行');return true;
 }catch(err){toast(err.message);return false}
}
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-restore-run]');if(b)await restoreSavedInputs(b.dataset.restoreRun)});
render();
