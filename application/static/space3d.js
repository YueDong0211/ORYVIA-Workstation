import * as THREE from './vendor/three.module.js';
let cleanup=null;
function dispose(){cleanup?.();cleanup=null}
const words={
 'zh-Hans':['图中表型','已绘 / 所选表型','后验效应','可信下界','没有可用的三轴观测','拖动旋转 · 滚轮缩放 · 点击候选'],
 'zh-Hant':['圖中表型','已繪 / 所選表型','後驗效應','可信下界','沒有可用的三軸觀測','拖動旋轉 · 滾輪縮放 · 點選候選'],
 en:['Trait','Plotted / selected trait','Posterior effect','Lower credible bound','No complete three-axis observations','Drag to rotate · scroll to zoom · select a point'],
 fr:['Caractère','Tracés / caractère choisi','Effet a posteriori','Borne de crédibilité inférieure','Aucune observation complète pour les trois axes','Faire glisser pour tourner · molette pour zoomer · sélectionner un point'],
 es:['Rasgo','Trazados / rasgo elegido','Efecto posterior','Límite inferior de credibilidad','Sin observaciones completas para los tres ejes','Arrastrar para girar · rueda para acercar · seleccionar un punto'],
 'eu-BI':['Ezaugarria','Irudikatuta / hautatutako ezaugarria','Ondorengo efektua','Sinesgarritasunaren beheko muga','Hiru ardatzetarako behaketa osorik ez','Arrastatu biratzeko · erabili gurpila zooma egiteko · hautatu puntu bat'],
 ca:['Tret','Traçats / tret seleccionat','Efecte posterior','Límit inferior de credibilitat','Cap observació completa per als tres eixos','Arrossegueu per girar · roda per ampliar · seleccioneu un punt']
};
export function coordinates(rows,requestedTrait){
 const traits=[...new Set(rows.map(r=>r.trait))],trait=traits.includes(requestedTrait)?requestedTrait:traits[0];
 const selected=rows.filter(r=>r.trait===trait),data=[];
 for(const row of selected){
  const mean=OryviaNumbers.value(row.mean),lower=OryviaNumbers.value(row.lower);
  const risk=OryviaNumbers.probabilityLog(row.risk,null);
  if(mean!==null&&lower!==null&&risk!==null)data.push({row,mean,lower,risk});
 }
 return {traits,trait,selectedCount:selected.length,data};
}
function mount(container,rows,onPick,requestedTrait){
 dispose();container.replaceChildren();
 const labels=words[window.OryviaI18n?.locale]||words['zh-Hans'];
 const {traits,trait,selectedCount,data:eligible}=coordinates(rows,requestedTrait),data=eligible.slice(0,2000);
 const control=document.createElement('div');control.dataset.noI18n='';control.className='space-trait-controls';
 control.style.cssText='position:absolute;z-index:2;top:10px;right:12px;display:flex;gap:8px;align-items:center;background:#16352e;color:#e4eee6;padding:4px 8px;font-size:12px';
 if(traits.length>1){const label=document.createElement('label'),sel=document.createElement('select');label.textContent=labels[0]+' ';sel.dataset.spaceTrait='';
  traits.forEach(t=>sel.add(new Option(String(t),String(t),t===trait,t===trait)));sel.onchange=()=>{mount(container,rows,onPick,sel.value);container.querySelector('[data-space-trait]')?.focus()};label.append(sel);control.append(label);}
 const count=document.createElement('span');count.textContent=labels[1]+' '+data.length+' / '+selectedCount;control.append(count);container.append(control);
 if(!data.length){const empty=document.createElement('div');empty.className='chart-placeholder';empty.textContent=labels[4];container.append(empty);return;}
 let renderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true})}catch{container.insertAdjacentHTML('beforeend','<div class="chart-placeholder">当前设备未提供WebGL2，请使用响应矩阵和二维效应图。</div>');return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor('#16352e');container.appendChild(renderer.domElement);
 renderer.domElement.setAttribute('aria-label',String(trait)+' · '+labels[2]+' / '+labels[3]+' / −log₁₀ P(B≤δ)');renderer.domElement.tabIndex=0;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,100),group=new THREE.Group();scene.add(group);
 const axes=[data.map(r=>r.mean),data.map(r=>r.lower),data.map(r=>r.risk)];
 const scales=axes.map(v=>{const factor=Math.max(...v.map(Math.abs));if(!factor)return ()=>0;
  const norm=v.map(x=>x/factor),lo=Math.min(...norm),hi=Math.max(...norm);return hi===lo?()=>0:x=>(x/factor-lo)/(hi-lo)*4-2;});
 const geometry=new THREE.BufferGeometry(),positions=[],colors=[];
 data.forEach(r=>{positions.push(scales[0](r.mean),scales[1](r.lower),scales[2](r.risk));const c=new THREE.Color('#b3d89c');colors.push(c.r,c.g,c.b);});
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
 const textureCanvas=document.createElement('canvas');textureCanvas.width=32;textureCanvas.height=32;const context=textureCanvas.getContext('2d');context.fillStyle='#fff';context.beginPath();context.arc(16,16,13,0,Math.PI*2);context.fill();const texture=new THREE.CanvasTexture(textureCanvas);
 const material=new THREE.PointsMaterial({size:8,sizeAttenuation:false,vertexColors:true,map:texture,transparent:true,alphaTest:.1,opacity:1});const points=new THREE.Points(geometry,material);group.add(points);
 const box=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4,4,4)),new THREE.LineBasicMaterial({color:'#709b81',transparent:true,opacity:.5}));group.add(box);
 const grid=new THREE.GridHelper(4,8,'#638a71','#426951');grid.position.y=-2;group.add(grid);
 function textSprite(text,x,y,z){const c=document.createElement('canvas');c.width=512;c.height=80;const g=c.getContext('2d');g.fillStyle='#c5d9c3';g.font='27px Microsoft YaHei';g.textAlign='center';g.fillText(text,256,47);const tx=new THREE.CanvasTexture(c),mat=new THREE.SpriteMaterial({map:tx,transparent:true,depthTest:false}),sp=new THREE.Sprite(mat);sp.position.set(x,y,z);sp.scale.set(2.5,.4,1);group.add(sp)}
 textSprite(labels[2],0,-2.45,2);textSprite(labels[3],-2.7,0,2);textSprite('−log₁₀ P(B≤δ)',2.6,-2,0);
 let theta=.64,phi=1.06,distance=10.5,drag=null,moved=false,loop=null;
 const tip=document.createElement('div');tip.style.cssText='position:absolute;top:18px;left:22px;color:#c7dec7;font-size:11px;pointer-events:none;max-width:80%;';tip.textContent=labels[5];container.appendChild(tip);
 const ray=new THREE.Raycaster();ray.params.Points.threshold=.1;const pointer=new THREE.Vector2();
 function resize(){const w=container.clientWidth,h=container.clientHeight;renderer.setSize(w,h);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();loop?.invalidate()}const ro=new ResizeObserver(resize);ro.observe(container);resize();
 function tick(time,dt,moving){if(!drag&&moving)theta+=dt*.000048;camera.position.set(distance*Math.sin(phi)*Math.sin(theta),distance*Math.cos(phi),distance*Math.sin(phi)*Math.cos(theta));camera.lookAt(0,0,0);renderer.render(scene,camera)}loop=OryviaFrameLoop.create(container,tick,{onDetach:dispose});
 renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};moved=false;renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;theta-=dx*.008;phi=Math.max(.15,Math.min(Math.PI-.15,phi+dy*.008));if(Math.abs(dx)+Math.abs(dy)>1)moved=true;drag={x:e.clientX,y:e.clientY};loop.invalidate()}});
 renderer.domElement.addEventListener('pointerup',e=>{drag=null;if(moved)return;const rect=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObject(points);if(hits.length){const point=data[hits[0].index],r=point.row;tip.textContent=r.hap+' · '+r.trait+' · '+labels[2]+' '+OryviaNumbers.format(point.mean)+' · −log₁₀ P(B≤δ) '+OryviaNumbers.format(point.risk);onPick(r)}});
 renderer.domElement.addEventListener('pointercancel',()=>{drag=null;moved=true});renderer.domElement.addEventListener('lostpointercapture',()=>{drag=null});
 renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();distance=Math.max(5,Math.min(18,distance+e.deltaY*.008));loop.invalidate()},{passive:false});
 renderer.domElement.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')theta-=.1;if(e.key==='ArrowRight')theta+=.1;if(e.key==='ArrowUp')phi=Math.max(.15,phi-.1);if(e.key==='ArrowDown')phi=Math.min(Math.PI-.15,phi+.1);if(e.key.startsWith('Arrow')){e.preventDefault();loop.invalidate()}});
 cleanup=()=>{loop?.dispose();ro.disconnect();scene.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});renderer.dispose();renderer.forceContextLoss();container.replaceChildren()};
}
window.Studio3D={mount,dispose};
