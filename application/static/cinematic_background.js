// photo_motion.js brings three.js; it is imported only when the home page is shown.
const photoState={container:null,options:{},paused:true};
let photoModule=null,photoImport=null;
// The three.js module and the videos wait until the first screen is usable and 1.5 s have passed (mediaReady); the poster shows until then.
let mediaReady=false;
function requestPhoto(){
 if(!mediaReady||!options.footage||options.motion!=='full')return;
 if(photoModule||photoImport||!document.body.classList.contains('oryvia-at-home'))return;
 photoImport=import('./photo_motion.js').then(m=>{photoModule=m;if(photoState.container?.isConnected){m.mount(photoState.container,photoState.options);m.pause(photoState.paused)}}).catch(()=>{photoImport=null});
}
const photoMotion={
 mount(container,options){photoState.container=container;photoState.options={...options};if(photoModule)return photoModule.mount(container,options);requestPhoto();return null},
 setOptions(options){photoState.options={...photoState.options,...options};photoModule?.setOptions(options)},
 pause(value){photoState.paused=!!value;photoModule?.pause(photoState.paused)},
 dispose(){photoState.container=null;photoModule?.dispose()},
};

// Default scenes are local stills. The original film collection remains available in settings.
const stills={photo:'media/home-panicle.webp',field:'media/home-field.webp',macro:'media/home-leaf.webp'};
const sourceFiles=['media/rice-field-1080p.mp4','media/rice-wind-1080p.mp4'];
const posterFiles=['media/rice-field-1080p-poster.webp','media/rice-wind-1080p-poster.webp'];
let active=null,requestedProgress=0,manualPause=false,lastPresentation='';
const metrics={applyCalls:0,playRequests:0,optionUpdates:0};
const pendingPlay=new WeakSet();
function play(video){if(!mediaReady)return;if(!video.paused||pendingPlay.has(video))return;if(!video.getAttribute('src')&&video.dataset.src){if(video.dataset.poster)video.poster=video.dataset.poster;video.src=video.dataset.src;}pendingPlay.add(video);metrics.playRequests++;const task=video.play();Promise.resolve(task).catch(()=>{}).finally(()=>pendingPlay.delete(video));}
function sceneVisible(){
 if(!active?.container.isConnected||!active.container.getClientRects().length)return false;
 const box=active.container.getBoundingClientRect();
 return box.width>0&&box.height>0&&box.bottom>0&&box.top<innerHeight&&box.right>0&&box.left<innerWidth;
}
function presentation(){return [document.hidden,sceneVisible(),document.body.classList.contains('oryvia-at-home'),document.documentElement.classList.contains('oryvia-loading'),!!document.querySelector('#oryviaIntro'),!!document.querySelector('#navigatorOverlay.is-open'),manualPause].join('|');}
let options={scene:'auto',motion:matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced':'full',speed:1,shade:.63,glow:true,particles:false,reading:false,footage:false,textScale:1,customAsset:null};
const clamp=n=>Math.max(0,Math.min(1,n));
function updateStill(){
 if(!active||options.scene==='custom'&&active.customElement)return;
 const hero=active.container.closest('.ws-hero'),bounds=hero?.getBoundingClientRect();
 const progress=bounds?.height?clamp(-bounds.top/bounds.height):0;
 const scene=options.scene==='field'||options.scene==='macro'?options.scene:
  options.scene==='auto'&&progress>=.30?(progress<.70?'field':'macro'):'photo';
 if(active.still.dataset.scene!==scene){
  active.still.dataset.scene=scene;
  active.still.src=stills[scene];
 }
}
function dispose(){
 if(!active)return;
 document.removeEventListener('visibilitychange',active.visibility);
 window.removeEventListener('scroll',active.scroll);cancelAnimationFrame(active.scrollFrame);
 active.videos.forEach(video=>{video.pause();video.removeAttribute('src');video.load()});
 if(active.customElement?.tagName==='VIDEO')active.customElement.pause();
 if(active.leafVideo){active.leafVideo.pause();active.leafVideo.removeAttribute('src');active.leafVideo.load()}
 if(active.customURL)URL.revokeObjectURL(active.customURL);
 photoMotion.dispose();active.container.innerHTML='';active=null;
}
function mount(container){
 dispose();if(!container)return null;
 container.innerHTML=`<div class="cinematic-background"><img class="cinematic-fallback" src="${stills.photo}" decoding="async" fetchpriority="high" alt=""><div class="cinematic-photo"></div><video class="cinematic-video video-field" muted loop playsinline preload="none" data-poster="${posterFiles[0]}" data-src="${sourceFiles[0]}"></video><video class="cinematic-video video-macro" muted loop playsinline preload="none" data-poster="${posterFiles[1]}" data-src="${sourceFiles[1]}"></video><div class="cinematic-custom"></div><div class="cinematic-light"></div><div class="cinematic-dust" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--x:${(i*37)%100}%;--y:${(i*23)%100}%;--delay:${i*-2}s;--size:${2+i%3}px"></i>`).join('')}</div><div class="cinematic-shade"></div></div>`;
 const videos=[...container.querySelectorAll('.cinematic-video')];
 videos.forEach(video=>{video.muted=true;video.addEventListener('loadeddata',()=>video.classList.add('has-frame'));video.addEventListener('error',()=>video.classList.add('unavailable'))});
 const visibility=()=>apply();document.addEventListener('visibilitychange',visibility);
 const photo=photoMotion.mount(container.querySelector('.cinematic-photo'),{speed:options.speed,glow:options.glow,motion:options.motion});
 const leafVideo=document.createElement('video');leafVideo.muted=true;leafVideo.loop=true;leafVideo.playsInline=true;leafVideo.preload='none';leafVideo.dataset.src='media/rice-leaf-loop-1080p.mp4';leafVideo.dataset.poster='media/rice-leaf-generated-v1.webp';leafVideo.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity 1s ease;pointer-events:none';container.querySelector('.cinematic-photo').appendChild(leafVideo);
 const scroll=()=>{
  if(!active||active.scrollFrame||options.scene!=='auto')return;
  active.scrollFrame=requestAnimationFrame(()=>{if(active){active.scrollFrame=0;updateStill()}});
 };
 window.addEventListener('scroll',scroll,{passive:true});
 active={container,videos,visibility,photo,scroll,scrollFrame:0,still:container.querySelector('.cinematic-fallback'),leafVideo,leafReady:false,photoOpacity:1,photoPaused:true,photoEffectivePaused:null,customURL:null,customElement:null};
 leafVideo.addEventListener('loadeddata',()=>{if(active?.leafVideo===leafVideo){active.leafReady=true;leafVideo.style.opacity='1';apply()}});
 if(options.customAsset){const blob=options.customAsset;options.customAsset=null;configure({customAsset:blob})}
 apply();return active;
}
function apply(){
 if(!active)return;
 requestPhoto();
 metrics.applyCalls++;lastPresentation=presentation();
 const {container,videos}=active,stage=container.querySelector('.cinematic-background');
 const hiddenReading=options.reading&&!document.body.classList.contains('oryvia-at-home');
 const covered=document.documentElement.classList.contains('oryvia-loading')||!!document.querySelector('#oryviaIntro,#navigatorOverlay.is-open');
 const canMove=sceneVisible()&&!document.hidden&&!manualPause&&options.motion==='full'&&!options.paused&&!hiddenReading&&!covered&&document.body.classList.contains('oryvia-at-home');
 document.body.classList.toggle('oryvia-background-suspended',!canMove);
 const custom=options.scene==='custom'&&!!active.customElement;
 const autoWeight=clamp((requestedProgress-.20)/.25)*(1-clamp((requestedProgress-.76)/.20));
 const field=options.scene==='field'?1:0;
 const macro=options.scene==='macro'?1:options.scene==='auto'?autoWeight:0;
 const photo=custom||field||options.scene==='macro'?0:options.scene==='auto'?1-autoWeight:1;
 updateStill();
 const footage=options.footage&&options.motion==='full'&&!custom;
 const weights=footage?[field,macro]:[0,0];
 stage.dataset.medium=custom?'custom':footage?'footage':'still';
 videos.forEach((video,i)=>{video.style.opacity=String(weights[i]);video.playbackRate=Number(options.speed)||1;if(canMove&&weights[i]>.01)play(video);else if(!video.paused)video.pause()});
 container.querySelector('.cinematic-photo').style.opacity=String(footage?photo:0);
 active.photoOpacity=photo;active.photoPaused=!canMove||!footage||photo<.01;const photoPaused=active.photoPaused||active.leafReady;if(photoPaused!==active.photoEffectivePaused){active.photoEffectivePaused=photoPaused;photoMotion.pause(photoPaused)}
 active.leafVideo.playbackRate=Number(options.speed)||1;if(canMove&&footage&&photo>.01)play(active.leafVideo);else if(!active.leafVideo.paused)active.leafVideo.pause();
 if(active.customElement?.tagName==='VIDEO'){active.customElement.playbackRate=Number(options.speed)||1;if(canMove&&custom)play(active.customElement);else if(!active.customElement.paused)active.customElement.pause()}
 container.querySelector('.cinematic-custom').style.opacity=custom?'1':'0';
 stage.dataset.motion=canMove?'full':'paused';stage.dataset.glow=options.glow?'on':'off';stage.dataset.particles=options.particles?'on':'off';stage.dataset.scene=options.scene;
 document.body.style.setProperty('--oryvia-shade',String(Math.max(.3,Math.min(.9,Number(options.shade)||.63))));
 document.body.dataset.readingMode=options.reading?'true':'false';document.body.style.setProperty('--oryvia-text-scale',String(options.textScale||1));
}
function setProgress(value){const next=clamp(Number(value)||0);if(Math.abs(next-requestedProgress)<.0001&&lastPresentation===presentation())return;requestedProgress=next;apply()}
function pause(value=true){const next=!!value;if(next===manualPause&&lastPresentation===presentation())return;manualPause=next;apply()}
function configure(next={}){
 const previous=options.customAsset;options={...options,...next};
 metrics.optionUpdates++;photoMotion.setOptions({speed:options.speed,glow:options.glow,motion:options.motion});
 if(active&&Object.hasOwn(next,'customAsset')&&previous!==next.customAsset){
  if(active.customElement?.tagName==='VIDEO')active.customElement.pause();
  if(active.customURL)URL.revokeObjectURL(active.customURL);
  const host=active.container.querySelector('.cinematic-custom');host.innerHTML='';active.customURL=null;active.customElement=null;
  if(next.customAsset instanceof Blob){
   const url=URL.createObjectURL(next.customAsset),element=document.createElement(next.customAsset.type.startsWith('video/')?'video':'img');element.src=url;
   if(element.tagName==='VIDEO'){element.muted=true;element.loop=true;element.playsInline=true;element.preload='metadata'}
   element.className='cinematic-custom-asset';host.appendChild(element);active.customURL=url;active.customElement=element;
  }
 }
 apply();return{...options,customAsset:options.customAsset?{type:options.customAsset.type,size:options.customAsset.size}:null};
}
window.addEventListener('oryvia-presentation-changed',()=>{if(lastPresentation!==presentation())apply()});
// When the first screen is usable, the background loads in an idle moment (a short timeout where idle callbacks are missing).
// Posters, the three.js module and the videos wait 1.5 s after the first screen, then start in an idle moment.
window.addEventListener('oryvia-workspace-ready',()=>setTimeout(()=>{mediaReady=true;const later=()=>{if(active)apply()};('requestIdleCallback' in window)?requestIdleCallback(later,{timeout:3000}):later()},1500));
window.addEventListener('oryvia-motion-changed',()=>pause(typeof StudioVisuals!=='undefined'&&StudioVisuals.paused));
const menu=document.querySelector('#navigatorOverlay');if(menu)new MutationObserver(()=>{if(lastPresentation!==presentation())apply()}).observe(menu,{attributes:true,attributeFilter:['class']});
window.OryviaScene={mount,setProgress,pause,configure,dispose,get state(){return{progress:requestedProgress,metrics:{...metrics},options:{...options,customAsset:options.customAsset?{type:options.customAsset.type,size:options.customAsset.size}:null},photo:active?{width:active.photo?.canvas?.width||0,height:active.photo?.canvas?.height||0,opacity:active.photoOpacity,paused:active.photoPaused}:null,leaf:active?{paused:active.leafVideo.paused,time:active.leafVideo.currentTime}:null,videos:active?.videos.map(video=>({width:video.videoWidth,height:video.videoHeight,time:video.currentTime,paused:video.paused,src:video.currentSrc}))||[]}}};
window.dispatchEvent(new Event('oryvia-scene-ready'));
export{mount,setProgress,pause,configure,dispose};
