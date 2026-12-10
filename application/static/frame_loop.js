/* Draw visible scenes only. Paused scenes redraw on direct interaction. */
(()=>{'use strict';
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),loops=new Set();
// A paused/offscreen element may never receive another animation or intersection
// callback. One shared observer releases detached scenes in that state as well.
const detached=new MutationObserver(()=>{for(const loop of [...loops])loop.checkDetached()});
const paused=()=>!!window.StudioVisuals?.paused||reduced.matches||['paused','reduced'].includes(document.body?.dataset.oryviaMotion);
function create(element,paint,{fps=30,animate=()=>!paused(),onDetach=()=>{}}={}){
 let raf=0,last=0,dirty=true,visible=false,stopped=false,frames=0;
 const period=1000/fps;
 function schedule(){if(!stopped&&!document.hidden&&visible&&!raf)raf=requestAnimationFrame(tick)}
 function checkDetached(){if(!stopped&&!element.isConnected){dispose();onDetach();return true}return false}
 function tick(now){raf=0;if(stopped||checkDetached())return;if(document.hidden||!visible){last=0;return}
  const moving=animate();if(dirty||moving&&(!last||now-last>=period-.5)){const dt=last?Math.min(66,now-last):period;dirty=false;last=now;paint(now,dt,moving);frames++}
  if(moving||dirty)schedule();
 }
 function invalidate(){dirty=true;schedule()}
 function wake(){if(checkDetached())return;if(document.hidden||!visible){cancelAnimationFrame(raf);raf=0;last=0}else invalidate()}
 const io=new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting&&e.intersectionRect.width>0&&e.intersectionRect.height>0);wake()},{threshold:0});io.observe(element);
 const events=['oryvia-motion-changed','oryvia-settings-changed'];for(const event of events)addEventListener(event,wake);
 document.addEventListener('visibilitychange',wake);reduced.addEventListener('change',wake);
 function dispose(){if(stopped)return;stopped=true;cancelAnimationFrame(raf);raf=0;io.disconnect();for(const event of events)removeEventListener(event,wake);document.removeEventListener('visibilitychange',wake);reduced.removeEventListener('change',wake);loops.delete(api);if(!loops.size)detached.disconnect()}
 const api={invalidate,dispose,checkDetached,get state(){return{frames,visible,pending:!!raf,stopped}}};loops.add(api);if(loops.size===1)detached.observe(document.documentElement,{childList:true,subtree:true});return api;
}
window.OryviaFrameLoop={create,paused,get states(){return [...loops].map(x=>x.state)}};
})();
