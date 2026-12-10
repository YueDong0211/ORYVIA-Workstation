/* Keyboard access to internally scrolling data regions; no changes to data or model state. */
(()=>{'use strict';
 const query='.table-wrap,.bio-table-scroll,.fd-table-scroll,.exp-svg-wrap,.bio-figure-plot,.exp-math,.formula';
 let scheduled=false,lastNav='';
 function update(){
  scheduled=false;
  document.querySelectorAll(query).forEach(el=>{
   const overflow=el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2;
   if(overflow&&!el.hasAttribute('tabindex')){el.tabIndex=0;el.dataset.responsiveFocusable='true'}
   else if(!overflow&&el.dataset.responsiveFocusable==='true'){el.removeAttribute('tabindex');delete el.dataset.responsiveFocusable}
  });
  const nav=document.getElementById('navigation'),active=nav?.querySelector('[aria-current="page"]');
  if(nav&&active&&innerWidth<=1024){
   const key=active.dataset.view;
   if(key!==lastNav){
    const a=active.getBoundingClientRect(),n=nav.getBoundingClientRect();
    if(a.left<n.left||a.right>n.right)nav.scrollLeft+=a.left-n.left-(nav.clientWidth-active.clientWidth)/2;
    lastNav=key;
   }
  }
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update)}}
 new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});
 addEventListener('resize',()=>{lastNav='';schedule()},{passive:true});
 document.addEventListener('click',()=>setTimeout(schedule,60),{passive:true});
 addEventListener('load',schedule);schedule();
 window.OryviaResponsive={refresh:schedule};
})();
