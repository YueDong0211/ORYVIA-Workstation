import * as THREE from './vendor/three.module.js';
let destroy=null;
function dispose(){destroy?.();destroy=null}
function mount(el){
 dispose();if(!el)return;let renderer;
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{el.innerHTML='<div class="hero-fallback">∿</div>';return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;el.appendChild(renderer.domElement);
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,50),world=new THREE.Group();scene.add(world);camera.position.set(.15,.2,8.4);camera.lookAt(.15,0,0);
 scene.add(new THREE.AmbientLight('#8ebcac',1.4));const key=new THREE.DirectionalLight('#eaffc7',5);key.position.set(-3,6,5);scene.add(key);const light=new THREE.PointLight('#56bcac',35,20);light.position.set(3,-1,3);scene.add(light);const rim=new THREE.PointLight('#80a0cf',38,20);rim.position.set(-2,-1,-2);scene.add(rim);
 const torus=new THREE.TorusKnotGeometry(1.22,.31,240,32,2,3),material=new THREE.MeshPhysicalMaterial({color:'#65a899',metalness:.7,roughness:.27,clearcoat:1,clearcoatRoughness:.18});
 const knot=new THREE.Mesh(torus,material);world.add(knot);const wire=new THREE.Mesh(torus,new THREE.MeshBasicMaterial({color:'#b9e5c4',wireframe:true,transparent:true,opacity:.045}));world.add(wire);
 const orbit=new THREE.Group();world.add(orbit);
 for(let k=0;k<5;k++){const pts=[];for(let i=0;i<=240;i++){const t=i/240*Math.PI*2,rr=2.1+k*.09;pts.push(new THREE.Vector3(Math.cos(t)*rr,Math.sin(t)*rr,0))}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:k%2?'#729f8e':'#afc8a0',transparent:true,opacity:.13}));line.rotation.set(k*.36+.3,k*.49-.5,k*.2);orbit.add(line)}
 const positions=[],colors=[],colorA=new THREE.Color('#b5d99d'),colorB=new THREE.Color('#63aaa6');
 for(let i=0;i<1800;i++){const t=i*2.3999632297,y=1-2*i/1799,r=Math.sqrt(1-y*y),radius=2.05+.37*(.5+.5*Math.sin(i*7.233));positions.push(Math.cos(t)*r*radius,y*radius,Math.sin(t)*r*radius);const c=colorA.clone().lerp(colorB,(i%23)/22);colors.push(c.r,c.g,c.b)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));const points=new THREE.Points(geo,new THREE.PointsMaterial({size:1.8,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.55,depthWrite:false}));world.add(points);
 const halo=new THREE.Group();scene.add(halo);for(let j=0;j<9;j++){const pts=[];for(let i=0;i<130;i++){const x=(i/129-.5)*9,env=Math.exp(-x*x/11);pts.push(new THREE.Vector3(x,Math.sin(x*1.9+j*.25)*env*.2-2.0+j*.035,Math.cos(x*.8)*.3-1.4))}const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:'#81bba2',transparent:true,opacity:.10+j*.008}));halo.add(line)}
 world.rotation.set(.58,.2,.08);world.position.set(.33,.13,0);let yaw=0,tilt=0,targetYaw=0,targetTilt=0,drag=null,loop=null,sceneTime=0;
 function resize(){const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();loop?.invalidate()}const observer=new ResizeObserver(resize);observer.observe(el);resize();
 function paint(time,dt,moving){if(moving){sceneTime+=dt;if(!drag)targetYaw+=dt*.00006;const ease=1-Math.pow(.945,dt/16.667);yaw+=(targetYaw-yaw)*ease;tilt+=(targetTilt-tilt)*ease}else{yaw=targetYaw;tilt=targetTilt}world.rotation.y=yaw+.2;world.rotation.x=.58+tilt;world.rotation.z=.08+Math.sin(sceneTime*.0001)*.025;points.rotation.y=-yaw*.4;orbit.rotation.z=yaw*.2;world.position.y=.13+Math.sin(sceneTime*.0005)*.055;light.position.x=3+Math.sin(sceneTime*.0004)*.7;renderer.render(scene,camera)}loop=OryviaFrameLoop.create(el,paint,{onDetach:dispose});
 el.style.cursor='grab';renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};el.style.cursor='grabbing';renderer.domElement.setPointerCapture(e.pointerId)});
 renderer.domElement.addEventListener('pointermove',e=>{if(drag){targetYaw+=(e.clientX-drag.x)*.008;targetTilt=Math.max(-1,Math.min(1,targetTilt+(e.clientY-drag.y)*.006));drag={x:e.clientX,y:e.clientY};loop.invalidate()}});renderer.domElement.addEventListener('pointerup',()=>{drag=null;el.style.cursor='grab'});
 const releaseDrag=()=>{drag=null;el.style.cursor='grab'};renderer.domElement.addEventListener('pointercancel',releaseDrag);renderer.domElement.addEventListener('lostpointercapture',releaseDrag);
 destroy=()=>{loop?.dispose();observer.disconnect();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.forceContextLoss();el.replaceChildren()};
}
window.PremiumScene={mount,dispose};window.dispatchEvent(new Event('premium-scene-ready'));
