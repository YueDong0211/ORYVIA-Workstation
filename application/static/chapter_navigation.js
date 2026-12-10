/* One deliberate gesture advances one home chapter. Scientific workspaces
 * and scrollable controls retain their normal browser interaction. */
(() => {
 'use strict';
 const state={lastWheel:-Infinity,consumed:false,total:0,direction:0,busyUntil:0,frame:0,home:null,touch:null};
 const home=()=>document.body.classList.contains('oryvia-at-home')&&document.querySelector('.oryvia-home');
 const overlay=()=>document.documentElement.classList.contains('oryvia-loading')||document.querySelector('dialog[open],#navigatorOverlay.is-open,#oryviaIntro');
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||(typeof StudioVisuals!=='undefined'&&StudioVisuals.paused);
 // Flow coordinates are unaffected by the workspace entrance transform.
 const top=el=>{let y=0;for(let node=el;node;node=node.offsetParent)y+=node.offsetTop;return y};
 function context(){
  const node=home();
  if(node!==state.home){cancelAnimationFrame(state.frame);state.home=node;state.busyUntil=0;state.lastWheel=-Infinity;state.consumed=false;state.total=0;}
  return node&&!node.classList.contains('home-compact-entry')&&!overlay();
 }
 function nested(target){
  if(!(target instanceof Element))return false;
  if(target.closest('input,textarea,select,[contenteditable="true"],[role="slider"]'))return true;
  for(let el=target;el&&el!==document.body;el=el.parentElement){
   const css=getComputedStyle(el);
   if(/auto|scroll/.test(css.overflowY)&&el.scrollHeight>el.clientHeight+3)return true;
  }
  return false;
 }
 function positions(){
  const node=home();if(!node)return [];
  const maximum=Math.max(0,document.documentElement.scrollHeight-innerHeight);
  const points=[0];const step=Math.max(240,innerHeight-96);
  node.querySelectorAll('.oryvia-chapter,.oryvia-desktop').forEach(el=>{
   const start=top(el),last=start+el.getBoundingClientRect().height-innerHeight;
   points.push(start);
   // Short displays, translations and enlarged text may need more than one
   // viewport. Preserve every part of the content before the next chapter.
   if(last>start+24){for(let y=start+step;y<last-24;y+=step)points.push(y);points.push(last);}
  });
  points.push(maximum);
  return points.map(y=>y<12?0:Math.max(0,Math.min(maximum,y))).sort((a,b)=>a-b).filter((y,i,a)=>!i||y-a[i-1]>3);
 }
 function animateTo(destination){
  if(!context())return false;
  cancelAnimationFrame(state.frame);
  const start=scrollY,target=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,destination));
  if(Math.abs(start-target)<2)return false;
  const currentHome=state.home,begin=performance.now(),duration=reduced()?0:Math.max(340,Math.min(620,360+Math.abs(target-start)*.17));
  state.busyUntil=begin+duration+90;
  if(!duration){window.scrollTo({top:target,behavior:'instant'});return true;}
  function tick(now){
   if(home()!==currentHome||overlay()){cancel();return;}
   const t=Math.min(1,(now-begin)/duration),ease=t*t*t*(t*(t*6-15)+10);
   window.scrollTo({top:start+(target-start)*ease,behavior:'instant'});
   if(t<1)state.frame=requestAnimationFrame(tick);else{state.frame=0;state.busyUntil=0;}
  }
  state.frame=requestAnimationFrame(tick);return true;
 }
 function move(direction){
  if(!context())return false;
  const points=positions();
  const target=direction>0?points.find(y=>y>scrollY+8):points.slice().reverse().find(y=>y<scrollY-8);
  return target===undefined?false:animateTo(target);
 }
 window.addEventListener('wheel',event=>{
  if(!context()||event.ctrlKey||event.metaKey||event.shiftKey||Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY||nested(event.target))return;
  const now=performance.now(),direction=Math.sign(event.deltaY);
  const newGesture=now-state.lastWheel>210;
  if(newGesture){state.consumed=false;state.total=0;state.direction=direction;}
  state.lastWheel=now;
  if(event.cancelable)event.preventDefault();
  // Trackpad inertia belongs to the initial gesture, even after animation.
  // A deliberate new gesture may reverse the current animation; trackpad
  // inertia from the original gesture remains consumed.
  if(state.consumed)return;
  if(direction!==state.direction){state.direction=direction;state.total=0;}
  state.total+=Math.abs(event.deltaY)*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);
  if(state.total<8)return;
  state.consumed=true;move(direction);
 },{passive:false});
 window.addEventListener('keydown',event=>{
  if(!context()||event.ctrlKey||event.altKey||event.metaKey||nested(event.target)||event.target.closest?.('button,a,[role="button"]'))return;
  const direction=event.key==='PageDown'||event.key==='ArrowDown'||(event.key===' '&&!event.shiftKey)?1:event.key==='PageUp'||event.key==='ArrowUp'||(event.key===' '&&event.shiftKey)?-1:0;
  if(!direction)return;
  event.preventDefault();if(!event.repeat)move(direction);
 });
 window.addEventListener('touchstart',event=>{
  if(!context()||event.touches.length!==1||nested(event.target)){state.touch=null;return;}
  const p=event.touches[0];state.touch={x:p.clientX,y:p.clientY,done:false};
 },{passive:true});
 window.addEventListener('touchmove',event=>{
  const t=state.touch;if(!t||!context()||event.touches.length!==1)return;
  const p=event.touches[0],dy=t.y-p.clientY,dx=t.x-p.clientX;
  if(Math.abs(dy)<10||Math.abs(dx)>Math.abs(dy))return;
  if(event.cancelable)event.preventDefault();
  if(!t.done&&Math.abs(dy)>=36){t.done=true;move(Math.sign(dy));}
 },{passive:false});
 for(const name of ['touchend','touchcancel'])window.addEventListener(name,()=>state.touch=null,{passive:true});
 function cancel(){cancelAnimationFrame(state.frame);state.frame=0;state.busyUntil=0;state.touch=null;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel()});
 window.addEventListener('oryvia-presentation-changed',()=>{if(!home()||overlay())cancel()});
 window.OryviaChapters={move,positions,state,cancel,goToId(id){const node=document.getElementById(id);return node?animateTo(top(node)):false;}};
})();
