'use strict';
window.StudioVisuals=(()=>{
 const active=new Set(),mounted=new WeakMap();let paused=false;
 const palette=['#d6e7ac','#87bfa0','#78a9aa','#d4b987','#b9d8c1'];
 function mount(canvas,mode='hero',rows=[],onPick=null){
  if(!canvas)return;mounted.get(canvas)?.();const ctx=canvas.getContext('2d');let frame=0,w=1,h=1,hover=null,pointer={x:-999,y:-999},loop=null;
  const resize=()=>{w=canvas.clientWidth||500;h=canvas.clientHeight||400;const d=Math.min(2,devicePixelRatio||1);canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);loop?.invalidate()};
  const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
  const gradient=()=>{const g=ctx.createRadialGradient(w*.5,h*.42,1,w*.5,h*.5,w*.65);g.addColorStop(0,'#254e42');g.addColorStop(1,'#142e2a');ctx.fillStyle=g;ctx.fillRect(0,0,w,h)};
  function hero(t){
   gradient();const cx=w*.5,cy=h*.49,R=Math.min(w,h)*.34;
   ctx.strokeStyle='#81b39614';ctx.lineWidth=.5;
   for(let i=0;i<4;i++){ctx.beginPath();ctx.ellipse(cx,cy,R*(.72+i*.16),R*(.22+i*.025),-.5+i*.38,0,Math.PI*2);ctx.stroke()}
   const nodes=[];
   for(let j=0;j<13;j++)for(let i=0;i<19;i++){
    const u=i/18*Math.PI*2+t*.055,v=(j/12-.5)*Math.PI*.94;
    const x=Math.cos(v)*Math.cos(u),y=Math.sin(v),z=Math.cos(v)*Math.sin(u);
    const xx=x*.87+z*.3,zz=-x*.3+z*.87;
    nodes.push({x:cx+xx*R,y:cy+(y*.84+zz*.16)*R,z:zz,a:i,b:j});
   }
   nodes.sort((a,b)=>a.z-b.z);
   for(const p of nodes){const radius=1.9+(p.z+1)*1.3;ctx.globalAlpha=.2+(p.z+1)*.35;ctx.fillStyle=palette[(p.a+p.b*2)%palette.length];
    ctx.beginPath();ctx.roundRect(p.x-radius,p.y-radius,radius*2,radius*2,1.2);ctx.fill();
    if(p.a%4===0&&p.b%3===0){ctx.strokeStyle='#8fbea654';ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(p.x,p.y);ctx.stroke()}
   }
   ctx.globalAlpha=1;ctx.fillStyle='#a0c4ad';ctx.font='9px Consolas';ctx.fillText('PHENOTYPE × HAPLOTYPE',Math.max(20,cx-R),cy+R+32);
   for(let i=0;i<9;i++){const x=(.16+i*.09)*w,y=h*.14+Math.sin(t*.25+i)*10;ctx.fillStyle='#a8caae';ctx.globalAlpha=.15+.2*((i%3)/2);ctx.beginPath();ctx.arc(x,y,1.3,0,7);ctx.fill()}ctx.globalAlpha=1;
  }
  function flow(t){gradient();const xs=[.14,.38,.63,.87],ys=xs.map(()=>h*.6),labels=['矩阵对齐','调整效应','后验估计','候选排序'];
   for(let j=0;j<3;j++){ctx.strokeStyle='#93b49b35';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(w*xs[j],ys[j]);ctx.bezierCurveTo(w*(xs[j]+.12),ys[j]-50,w*(xs[j+1]-.12),ys[j]+50,w*xs[j+1],ys[j]);ctx.stroke();
    for(let i=0;i<4;i++){const u=((t*.16+i*.25+j*.2)%1),x=w*(xs[j]+(xs[j+1]-xs[j])*u),y=ys[j]-Math.sin(u*Math.PI*2)*15;ctx.fillStyle=palette[(i+j)%5];ctx.beginPath();ctx.arc(x,y,2.5,0,7);ctx.fill()}}
   xs.forEach((x,i)=>{ctx.fillStyle='#254e40';ctx.strokeStyle='#90b893';ctx.beginPath();ctx.arc(x*w,ys[i],21,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#d7e6be';ctx.font='13px Georgia';ctx.textAlign='center';ctx.fillText(String(i+1),x*w,ys[i]+4);ctx.font='10px Microsoft YaHei';ctx.fillStyle='#a4c3ac';ctx.fillText(labels[i],x*w,ys[i]+43)});ctx.textAlign='left';
  }
  let network=null;
  function makeNetwork(){const selected=rows.slice(0,90),traits=[...new Set(selected.map(r=>r.trait))],haps=[...new Set(selected.map(r=>r.hap))];const nodes=traits.map((id,i)=>({id,type:'trait',angle:i/Math.max(1,traits.length)*Math.PI*2,radius:.17})).concat(haps.map((id,i)=>({id,type:'hap',angle:i/Math.max(1,haps.length)*Math.PI*2,radius:.39+(i%3)*.014})));const map=new Map(nodes.map(n=>[n.id+'|'+n.type,n]));return {nodes,edges:selected.map(r=>({a:map.get(r.hap+'|hap'),b:map.get(r.trait+'|trait'),r}))}}
  function drawNetwork(t){gradient();if(!network)network=makeNetwork();hover=null;const R=Math.min(w,h),cx=w/2,cy=h*.47;
   network.nodes.forEach(n=>{const rotation=t*.018*(n.type==='trait'?-1:1);n.x=cx+Math.cos(n.angle+rotation)*R*n.radius;n.y=cy+Math.sin(n.angle+rotation)*R*n.radius*.84;if(Math.hypot(n.x-pointer.x,n.y-pointer.y)<12)hover=n});
   for(const e of network.edges){const isActive=!hover||e.a===hover||e.b===hover;ctx.strokeStyle=e.r.mean>=0?'#8fc994':'#d39684';ctx.globalAlpha=isActive?.13+.15*(hover?1:0):.025;ctx.lineWidth=hover?1.8:.7;ctx.beginPath();ctx.moveTo(e.a.x,e.a.y);ctx.quadraticCurveTo(cx,cy,e.b.x,e.b.y);ctx.stroke();if(isActive){const u=(t*.075+e.r.mean*.1)%1;ctx.fillStyle=e.r.mean>=0?'#b9de9e':'#e2a691';ctx.globalAlpha=.65;const v=1-u,x=v*v*e.a.x+2*v*u*cx+u*u*e.b.x,y=v*v*e.a.y+2*v*u*cy+u*u*e.b.y;ctx.beginPath();ctx.arc(x,y,1.8,0,7);ctx.fill()}}
   ctx.globalAlpha=1;network.nodes.forEach(n=>{const sel=hover===n;ctx.fillStyle=n.type==='trait'?'#dceab5':'#8ab59c';ctx.beginPath();ctx.arc(n.x,n.y,sel?8:n.type==='trait'?7:4,0,7);ctx.fill();if(n.type==='trait'||sel){ctx.font='10px Microsoft YaHei';ctx.fillStyle='#d5e4d8';ctx.textAlign='center';ctx.fillText(n.id.length>22?n.id.slice(0,21)+'…':n.id,n.x,n.y-14)}});ctx.textAlign='left';canvas.style.cursor=hover?'pointer':'default';
  }
  function draw(now,dt,moving){if(moving)frame+=dt/1000;const t=frame;mode==='hero'?hero(t):mode==='flow'?flow(t):drawNetwork(t)}
  const pointerMove=e=>{const b=canvas.getBoundingClientRect();pointer={x:e.clientX-b.left,y:e.clientY-b.top};loop?.invalidate()};
  const pointerLeave=()=>{pointer={x:-999,y:-999};loop?.invalidate()};
  const pick=()=>{if(hover&&onPick)onPick(hover)};
  function stop(){loop?.dispose();ro.disconnect();canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerleave',pointerLeave);canvas.removeEventListener('click',pick);active.delete(stop);if(mounted.get(canvas)===stop)mounted.delete(canvas)}active.add(stop);mounted.set(canvas,stop);
  canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerleave',pointerLeave);
  canvas.addEventListener('click',pick);loop=OryviaFrameLoop.create(canvas,draw,{onDetach:stop});return stop;
 }
 return {mount,clear(){[...active].forEach(stop=>stop())},toggle(){paused=!paused;document.body.classList.toggle('no-motion',paused);dispatchEvent(new Event('oryvia-motion-changed'));return paused},get paused(){return paused}};
})();
