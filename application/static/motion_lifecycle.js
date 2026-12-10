/* Startup hand-off and interruptible route motion. This module never fits or mutates analysis data. */
(()=>{'use strict';
 const html=document.documentElement,media=matchMedia('(prefers-reduced-motion: reduce)');
 const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
 const copy={
  connecting:['正在连接本机分析服务…','正在連接本機分析服務…','Connecting to the local analysis service…','Connexion au service d’analyse local…','Conectando con el servicio de análisis local…','Tokiko analisi-zerbitzuarekin konektatzen…','S’està connectant al servei d’anàlisi local…'],
  reconnecting:['本机分析服务暂时没有响应，正在重连…','本機分析服務暫時沒有回應，正在重新連線…','The local analysis service has not responded. Reconnecting…','Le service d’analyse local ne répond pas. Reconnexion…','El servicio de análisis local no responde. Reconectando…','Tokiko analisi-zerbitzuak ez du erantzun. Berriro konektatzen…','El servei d’anàlisi local no respon. S’està tornant a connectar…'],
  intro:['ORYVIA 开场','ORYVIA 開場','ORYVIA introduction','Introduction ORYVIA','Introducción a ORYVIA','ORYVIA aurkezpena','Introducció a ORYVIA'],
  enter:['进入工作站','進入工作站','Enter workspace','Ouvrir l’espace de travail','Abrir espacio de trabajo','Sartu lan-eremura','Obre l’espai de treball'],
  preparing:['正在准备界面…','正在準備介面…','Preparing workspace…','Préparation de l’espace de travail…','Preparando el espacio de trabajo…','Lan-eremua prestatzen…','S’està preparant l’espai de treball…'],
  bootFail:['本地计算服务没有响应。','本地計算服務沒有回應。','The local calculation service has not responded.','Le service de calcul local ne répond pas.','El servicio de cálculo local no responde.','Tokiko kalkulu-zerbitzuak ez du erantzun.','El servei de càlcul local no respon.'],
  retry:['重试','重試','Retry','Réessayer','Reintentar','Berriro saiatu','Torna-ho a provar'],
 };
 const read=k=>{try{return sessionStorage.getItem(k)}catch{return null}};
 const storedLocale=()=>{try{return localStorage.getItem('oryvia-locale')}catch{return null}};
 const language=()=>window.OryviaI18n?.isReady?OryviaI18n.locale:(storedLocale()||window.OryviaI18n?.locale||'en');
 const t=k=>copy[k][Math.max(0,locales.indexOf(language()))];
 const paused=()=>media.matches||document.body.dataset.oryviaMotion==='paused'||document.body.dataset.oryviaMotion==='reduced'||(typeof StudioVisuals!=='undefined'&&StudioVisuals.paused);
 const state={ready:false,intro:null,closing:false,requestedClose:false,started:0,routeCount:0,routeAnimations:0,cancelledTransitions:0,routeDurations:[],releaseReason:null};
 let entryTimer=0,transition=null,enterFrame=0,inert=[],previousFocus=null,previousView=typeof S!=='undefined'?S.view:null;
 const frames=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const bounded=(promise,ms)=>new Promise(resolve=>{const timer=setTimeout(()=>resolve('timeout'),ms);Promise.resolve(promise).then(v=>{clearTimeout(timer);resolve(v)},()=>{clearTimeout(timer);resolve('unavailable')})});
 const sceneChanged=()=>dispatchEvent(new Event('oryvia-presentation-changed'));
 function unlock(){for(const[el,value]of inert)if(el.isConnected)el.inert=value;inert=[];html.classList.remove('oryvia-intro-open')}
 function remember(){try{sessionStorage.setItem('oryvia-entered','yes')}catch{}}
 function refresh(){const n=state.intro;if(!n)return;n.setAttribute('aria-label',t('intro'));n.querySelector('#oryviaEnter').textContent=t(state.requestedClose&&!state.ready?'preparing':'enter')+' →'}
 function removeIntro(){const n=state.intro;if(!n)return;n.remove();state.intro=null;state.closing=false;unlock();const target=previousFocus?.isConnected&&previousFocus!==document.body&&previousFocus.getClientRects().length?previousFocus:document.querySelector('.atelier-options-trigger');(target||document.querySelector('#main'))?.focus({preventScroll:true});previousFocus=null;sceneChanged()}
 function close(){
  if(!state.intro||state.closing)return;state.requestedClose=true;refresh();
  if(!state.ready)return;
  clearTimeout(entryTimer);state.closing=true;remember();
  const n=state.intro;n.classList.add('intro-exit');
  if(paused()){removeIntro();return}
  const done=e=>{if(e.target===n&&e.propertyName==='opacity'){n.removeEventListener('transitionend',done);if(state.intro===n)removeIntro()}};
  n.addEventListener('transitionend',done);entryTimer=setTimeout(()=>{if(state.intro===n)removeIntro()},500);
 }
 function intro(force=false){
  if(state.intro){if(force){state.requestedClose=false;refresh()}return}
  // The scientific workspace opens directly. The introduction is an explicit action.
  if(!force)return;
  if(document.querySelector('#navigatorOverlay.is-open'))navigatorToggle(false);
  state.started=performance.now();state.closing=false;state.requestedClose=false;previousFocus=document.activeElement?.closest('#atelierOptionsPanel')?document.querySelector('.atelier-options-trigger'):document.activeElement;
  const n=document.createElement('div');n.id='oryviaIntro';n.className='oryvia-intro';n.setAttribute('role','dialog');n.setAttribute('aria-modal','true');n.setAttribute('data-no-i18n','');
  n.innerHTML='<div class="intro-halo" aria-hidden="true"></div><div class="intro-grain" aria-hidden="true"></div><div class="intro-brand"><img src="brand/oryvia-mark.svg" alt=""><div class="intro-wordmark">ORYVIA</div><button id="oryviaEnter" type="button"></button></div>';
  state.intro=n;document.body.appendChild(n);html.classList.add('oryvia-intro-open');
  inert=['.shell','.sidebar','#touchTaskDock'].map(s=>document.querySelector(s)).filter(Boolean).map(el=>[el,el.inert]);for(const[el]of inert)el.inert=true;
  const button=n.querySelector('button');button.onclick=close;refresh();
  n.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}if(e.key==='Tab'){e.preventDefault();button.focus({preventScroll:true})}});
  button.focus({preventScroll:true});sceneChanged();
  // This introduction is opened explicitly. Keep it until Enter or Escape,
  // including for reduced-motion users; motion preferences do not hide content.
 }
 // The native hand-over message. A plain browser has no webview and posts nothing; a failed post never breaks the page.
function postReady(phase){try{window.chrome?.webview?.postMessage({type:'oryvia-ready',ms:Math.round(performance.now()),reason:state.releaseReason,phase})}catch{}}
addEventListener('load',()=>{if(state.ready)postReady('load')});
function release(reason){if(state.ready)return;state.ready=true;state.releaseReason=reason;clearTimeout(window.__oryviaBootTimer);html.classList.remove('oryvia-loading','oryvia-boot');window.__oryviaReleased=true;(window.__oryviaCoverFinish?window.__oryviaCoverFinish():document.getElementById('oryviaCover')?.remove());window.__oryviaFirstScreen=true;refresh();sceneChanged();
  if(state.intro){if(state.requestedClose)close()}else remember();
  dispatchEvent(new Event('oryvia-workspace-ready'));
  // Desktop window hand-over: the native splash gives way on this message. It is posted here (phase 'release'), and again
  // at the window's load event if that comes after release (phase 'load'), because a message posted during load can be lost.
  postReady('release');
 }
 // Release waits for the built interface and its text only: no animation frames, no font or image readiness.
 // The text wait is bounded at 1.5 s; the watchdog in index.html releases at 3 s in any case.
 async function prepare(){
  if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
  window.__oryviaStep?.('preparing');
  const status=await bounded(window.OryviaI18n?.ready||Promise.resolve(),1500);
  release(status==='timeout'?'text-timeout':'interface-ready');
 }
 // Keep the open page and its inputs while the local engine becomes ready.
 function watchBootstrap(){
  const boot=window.__oryviaBoot;if(!boot)return;
  const check=()=>{
   let note=document.getElementById('oryviaBootNotice');
   if(boot.state==='ok'){note?.remove();return}
   if(performance.now()-boot.at<2200)return;
   if(!note){
    note=document.createElement('div');note.id='oryviaBootNotice';note.className='notice';note.setAttribute('data-no-i18n','');
    const text=document.createElement('p');text.setAttribute('role','status');
    const retry=document.createElement('button');retry.type='button';retry.className='button small';
    retry.onclick=()=>window.dispatchEvent(new Event('oryvia-retry-bootstrap'));
    note.append(text,retry);document.body.appendChild(note);
   }
   const waiting=boot.state==='pending';
   note.querySelector('p').textContent=t(waiting?'connecting':'reconnecting');
   const retry=note.querySelector('button');retry.hidden=waiting;retry.textContent=t('retry');
  };
  addEventListener('oryvia-bootstrap',check);
  check();
  setTimeout(check,Math.max(0,2201-(performance.now()-boot.at)));
  addEventListener('oryvia-language-changed',check);
 }
 function cancelTransition(){cancelAnimationFrame(enterFrame);enterFrame=0;const app=document.querySelector('#app');if(app)app.dataset.routeState='settled';if(transition){transition.cancel();transition=null;state.cancelledTransitions++}}
 function route(){
  const view=typeof S!=='undefined'?S.view:null,changed=view!==previousView;previousView=view;
  if(!changed)return;state.routeCount++;cancelTransition();window.OryviaChapters?.cancel?.();sceneChanged();
  if(!state.ready||state.intro||paused())return;
  const app=document.querySelector('#app');if(!app?.animate)return;
  app.dataset.routeState='entering';enterFrame=requestAnimationFrame(()=>{enterFrame=0;if(view!==S.view||paused()){app.dataset.routeState='settled';return}transition=app.animate([{opacity:.78,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:180,easing:'cubic-bezier(.2,.65,.3,1)'});state.routeAnimations++;const current=transition;current.finished.then(()=>{if(transition===current){transition=null;app.dataset.routeState='settled'}},()=>{})});
 }
 const priorGoto=goto;goto=function(){const start=performance.now();const result=priorGoto.apply(this,arguments);state.routeDurations.push(performance.now()-start);if(state.routeDurations.length>80)state.routeDurations.shift();route();return result};
 function motionChanged(){if(paused())cancelTransition();sceneChanged()}
 media.addEventListener('change',motionChanged);addEventListener('oryvia-settings-changed',motionChanged);addEventListener('oryvia-motion-changed',motionChanged);document.querySelector('#motionToggle')?.addEventListener('click',motionChanged);
 addEventListener('oryvia-language-changed',refresh);
 addEventListener('pageshow',event=>{if(event.persisted){cancelTransition();if(state.ready){html.classList.remove('oryvia-boot','oryvia-loading');if(state.intro)close()}sceneChanged()}});
 window.OryviaMotion={intro,close,release,cancelTransition,refresh,state,t};
 intro(!!window.__oryviaIntroForce);if(state.intro)frames().then(()=>{html.classList.remove('oryvia-boot');state.intro?.querySelector('button')?.focus({preventScroll:true})});
 watchBootstrap();
 prepare().catch(()=>release('startup-fallback'));
})();
