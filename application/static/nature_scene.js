import * as THREE from './vendor/three.module.js';

/* Oryvia's three chapters are an artistic landscape, not an analytical plot.
   Everything is generated locally. The renderer owns every GPU resource. */
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let current = null;
let requestedProgress = 0;
let requestedPause = false;

function random(seed = 29417) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n = n + Math.imul(n ^ n >>> 7, 61 | n) ^ n; return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}

function fallback(container) {
  container.innerHTML = `<svg class="oryvia-nature-fallback" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="width:100%;height:100%;display:block"><defs><radialGradient id="oryvia-light" cx="83%" cy="29%" r="80%"><stop stop-color="#8caa6f"/><stop offset=".35" stop-color="#294e38"/><stop offset="1" stop-color="#081b17"/></radialGradient><linearGradient id="oryvia-blade" x1="0" y1="1" x2="1" y2="0"><stop stop-color="#174b37"/><stop offset="1" stop-color="#afba70"/></linearGradient><filter id="oryvia-soft"><feGaussianBlur stdDeviation="36"/></filter></defs><rect width="1600" height="1000" fill="url(#oryvia-light)"/><circle cx="1280" cy="240" r="110" fill="#d9c88c" opacity=".18" filter="url(#oryvia-soft)"/><g fill="none" stroke-linecap="round">${Array.from({length: 26}, (_, i) => { const x = 530 + i * 48; const h = 280 + (i * 73 % 430); return `<path d="M${x} 1050 Q${x-35} ${950-h*.55} ${x+45} ${980-h}" stroke="#7c9860" stroke-width="3"/><path d="M${x} 930 Q${x-230} ${790-h*.4} ${x-125} ${680-h*.2} Q${x-40} ${720-h*.3} ${x} 930" fill="url(#oryvia-blade)" stroke="none"/><path d="M${x+45} ${980-h} Q${x+105} ${900-h} ${x+142} ${1020-h}" stroke="#b9ab6b" stroke-width="3"/>${Array.from({length: 13}, (_, j) => `<ellipse cx="${x+60+j*6}" cy="${963-h+j*j*.32}" rx="4" ry="11" fill="#c7b678" transform="rotate(-29 ${x+60+j*6} ${963-h+j*j*.32})"/>`).join('')}`; }).join('')}</g></svg>`;
  return { setProgress() {}, pause() {}, dispose() { container.replaceChildren(); }, renderer: null };
}

function createScene(container, options) {
  const mobile = innerWidth < 760 || matchMedia('(pointer: coarse)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const rand = random();
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: !mobile, powerPreference: 'low-power', stencil: false });
  } catch (_) { return fallback(container); }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.35 : 1.6));
  renderer.setClearColor(0x061a14, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#233e2b', .047);
  const camera = new THREE.PerspectiveCamera(39, 1, .1, 100);
  camera.position.set(.5, .65, 12.2);
  const field = new THREE.Group(), cell = new THREE.Group(), signal = new THREE.Group();
  scene.add(field, cell, signal);
  cell.position.set(2.25, .12, -.25);
  signal.position.set(2.3, .1, -.2);
  const hemi = new THREE.HemisphereLight('#e4ebc3', '#0c3222', 1.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#fff0c1', 3.25);
  sun.position.set(5, 7, 3);
  scene.add(sun);
  const edge = new THREE.DirectionalLight('#88a890', 1.15);
  edge.position.set(-5, 2, -3);
  scene.add(edge);

  const time = { value: 0 }, progress = { value: requestedProgress };
  const fades = [], disposables = new Set();
  const own = object => { disposables.add(object); return object; };
  const fade = (material, group, opacity = material.opacity ?? 1) => { fades.push({material, group, opacity}); return own(material); };

  const skyMaterial = own(new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uTime: time, uProgress: progress, uAspect: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `
      varying vec2 vUv; uniform float uTime; uniform float uProgress; uniform float uAspect;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      float cloud(vec2 p){return noise(p)*.57+noise(p*2.02)*.27+noise(p*4.1)*.12;}
      void main(){
        float biology=smoothstep(.19,.55,uProgress);
        vec3 low=vec3(.008,.026,.018), high=vec3(.032,.067,.041);
        vec3 col=mix(low,high,smoothstep(.05,1.,vUv.y));
        vec2 sunUv=vec2(.83,.76),d=(vUv-sunUv)*vec2(uAspect,1.);
        float glow=exp(-dot(d,d)*7.5),disc=1.-smoothstep(.020,.051,length(d));
        col+=vec3(.19,.159,.068)*glow*(1.-biology*.94);
        col+=vec3(.27,.218,.108)*disc*(1.-biology);
        float mist=cloud(vUv*vec2(4.2,3.2)+vec2(uTime*.009,-uTime*.004));
        col+=vec3(.059,.082,.043)*mist*exp(-pow((vUv.y-.25)*3.,2.))*(1.-biology*.75);
        col+=vec3(.008,.028,.019)*exp(-length((vUv-vec2(.75,.5))*vec2(uAspect,1.))*1.5)*biology;
        col*=1.-.34*smoothstep(.8,1.5,length((vUv-.5)*vec2(1.3,1.)));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  const sky = new THREE.Mesh(own(new THREE.PlaneGeometry(2, 2)), skyMaterial);
  sky.frustumCulled = false;
  sky.renderOrder = -100;
  scene.add(sky);

  function windMaterial(config) {
    const material = new THREE.MeshStandardMaterial({ ...config, transparent: true });
    material.onBeforeCompile = shader => {
      shader.uniforms.uNatureTime = time;
      shader.vertexShader = 'uniform float uNatureTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition=vec4(transformed,1.0);
        #ifdef USE_BATCHING
          mvPosition=batchingMatrix*mvPosition;
        #endif
        #ifdef USE_INSTANCING
          mvPosition=instanceMatrix*mvPosition;
        #endif
        float wh=clamp((mvPosition.y+3.65)/6.8,0.,1.);
        float gust=sin(uNatureTime*.82+mvPosition.x*.32+mvPosition.z*.55)+.38*sin(uNatureTime*1.47+mvPosition.z*.8);
        mvPosition.x+=gust*wh*wh*.24;
        mvPosition.z+=sin(uNatureTime*.64+mvPosition.x*.4)*wh*wh*.12;
        mvPosition=modelViewMatrix*mvPosition;
        gl_Position=projectionMatrix*mvPosition;
      `);
    };
    material.customProgramCacheKey = () => 'oryvia-rice-wind-v1';
    return material;
  }
  const blades = { position: [], color: [], normal: [] }, stems = { position: [], color: [], normal: [] };
  const leafColors = ['#376d35', '#51834a', '#769354', '#3b7551', '#98a45f'].map(v => new THREE.Color(v));
  const stemColor = new THREE.Color('#758651');
  function triangle(target, a, b, c, color) {
    for (const p of [a,b,c]) { target.position.push(p.x,p.y,p.z); target.color.push(color.r,color.g,color.b); }
  }
  function appendTube(points, radius, target, color, segments = 12) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), segments, radius, 6, false);
    const p = g.attributes.position, normals = g.attributes.normal, idx = g.index;
    for (let i = 0; i < idx.count; i++) { const n = idx.getX(i); target.position.push(p.getX(n),p.getY(n),p.getZ(n)); target.normal.push(normals.getX(n),normals.getY(n),normals.getZ(n)); target.color.push(color.r,color.g,color.b); }
    g.dispose();
  }
  function leaf(base, angle, length, width, color) {
    const dir = new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
    const lateral = new THREE.Vector3(-dir.z,0,dir.x);
    const rows = [], segments = 24;
    for (let j = 0; j <= segments; j++) {
      const t = j / segments;
      const center = base.clone().addScaledVector(dir, length * t * .77);
      center.y += length * (Math.sin(t * Math.PI * .92) * .57 + t * .18);
      const w = width * Math.pow(Math.sin(Math.PI * t), .75) * (.95 + t * .05);
      rows.push([center.clone().addScaledVector(lateral,-w), center.clone().add(new THREE.Vector3(0,w*.44,0)), center.clone().addScaledVector(lateral,w)]);
    }
    const positions=[],indices=[];
    for(const row of rows)for(const p of row)positions.push(p.x,p.y,p.z);
    for(let j=0;j<segments;j++)for(let k=0;k<2;k++){const a=j*3+k,b=a+3;indices.push(a,b,b+1,a,b+1,a+1);}
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const normals=geometry.attributes.normal;
    for(const n of indices){blades.position.push(...positions.slice(n*3,n*3+3));blades.normal.push(normals.getX(n),normals.getY(n),normals.getZ(n));blades.color.push(color.r,color.g,color.b);}
    geometry.dispose();
  }
  const grains = [];
  const count = mobile ? 49 : 91;
  for (let i = 0; i < count; i++) {
    const feature = i < 14;
    const x = feature ? .7 + rand()*6.7 : -9 + rand()*20;
    const z = feature ? -.6 + rand()*3 : x<.6 ? -8+rand()*6 : -9 + rand()*13;
    const h = feature ? 5.3 + rand()*1.35 : x<.6 ? 2.55+rand()*1.0 : 2.6 + rand()*3.5;
    const baseY = -3.65 - Math.max(0,-z)*.015;
    const lean = .12 + rand()*.33;
    const root = new THREE.Vector3(x,baseY,z);
    const top = new THREE.Vector3(x+lean,baseY+h,z+.05);
    appendTube([root,new THREE.Vector3(x+lean*.1,baseY+h*.48,z),top], feature ? .021 : .015, stems, stemColor, 10);
    for (let j = 0; j < (feature ? 6 : 4); j++) {
      const f = .13 + j*.106;
      leaf(new THREE.Vector3(x+lean*f,baseY+h*f,z), i*2.399+j*2.5, (feature ? 1.75 : 1.25)+rand()*.75, .050+rand()*.041, leafColors[(i+j)%leafColors.length]);
    }
    const drop = feature ? .85 : .58;
    const panicle = new THREE.CatmullRomCurve3([
      top,
      new THREE.Vector3(top.x+.25,top.y+.22,top.z),
      new THREE.Vector3(top.x+.62,top.y+.12,top.z+.08),
      new THREE.Vector3(top.x+.89,top.y-drop,top.z+.15)
    ]);
    appendTube(panicle.getPoints(14),.010,stems,new THREE.Color('#a59a58'),14);
    for (let j = 0; j < 8; j++) {
      const t = .13+j*.095;
      const p = panicle.getPoint(t);
      const side = j%2 ? -1 : 1;
      const end = p.clone().add(new THREE.Vector3(.08+rand()*.12,-.17-rand()*.11,side*(.07+rand()*.13)));
      appendTube([p,p.clone().lerp(end,.55).add(new THREE.Vector3(0,.035,0)),end],.005,stems,new THREE.Color('#a69b60'),4);
      for (let k = 0; k < 4; k++) {
        const f = .23+k*.23;
        const gp = p.clone().lerp(end,f).add(new THREE.Vector3(k%2 ? .019 : -.018,-.018,side*.013));
        grains.push({p:gp,angle:side*.36+(rand()-.5)*.18,size:.83+rand()*.35,color:i%3});
      }
    }
  }
  function buffer(data) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(data.position,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(data.color,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(data.normal,3)); return own(g);
  }
  const leafMat = fade(windMaterial({vertexColors:true,roughness:.63,metalness:.03,side:THREE.DoubleSide}),'field');
  const stemMat = fade(windMaterial({vertexColors:true,roughness:.71,metalness:.015}),'field');
  field.add(new THREE.Mesh(buffer(blades),leafMat),new THREE.Mesh(buffer(stems),stemMat));
  const grainMat = fade(windMaterial({color:'#cfb971',roughness:.42,metalness:.12}), 'field');
  const grainGeometry = own(new THREE.SphereGeometry(1,12,8));
  const grainMesh = new THREE.InstancedMesh(grainGeometry,grainMat,grains.length);
  const dummy = new THREE.Object3D();
  const grainColors = ['#a8924e','#d4bd7b','#bead67'].map(v=>new THREE.Color(v));
  grains.forEach((g,i)=>{dummy.position.copy(g.p);dummy.rotation.set(.16,g.angle,g.angle-.4);dummy.scale.set(.026*g.size,.073*g.size,.024*g.size);dummy.updateMatrix();grainMesh.setMatrixAt(i,dummy.matrix);grainMesh.setColorAt(i,grainColors[g.color]);});
  grainMesh.instanceMatrix.needsUpdate=true;
  grainMesh.frustumCulled=false;
  field.add(grainMesh);

  // A softly rounded plant-cell wall, with an inner membrane and a traveling response.
  function spow(v,p) { return Math.sign(v)*Math.pow(Math.abs(v),p); }
  function cellPoint(u,v,scale=1) {
    return new THREE.Vector3(2.55*spow(Math.cos(v),.63)*spow(Math.cos(u),.63)*scale,2.32*spow(Math.sin(v),.63)*scale,1.62*spow(Math.cos(v),.63)*spow(Math.sin(u),.63)*scale);
  }
  const wallPositions=[],wallIndices=[],nu=mobile?40:64,nv=mobile?25:40;
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const p=cellPoint(i/nu*Math.PI*2,(j/nv-.5)*Math.PI);wallPositions.push(p.x,p.y,p.z);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;wallIndices.push(a,b,a+1,b,b+1,a+1);}
  const wallGeo=own(new THREE.BufferGeometry());wallGeo.setAttribute('position',new THREE.Float32BufferAttribute(wallPositions,3));wallGeo.setIndex(wallIndices);wallGeo.computeVertexNormals();
  const membraneMat=fade(new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{uTime:time,uOpacity:{value:1}},
    vertexShader:`varying vec3 vPosition;varying vec3 vNormal;varying vec3 vView;uniform float uTime;void main(){vec3 p=position+normal*sin(position.y*3.7+position.x*2.2+uTime*.7)*.018;vPosition=p;vNormal=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(p,1.);vView=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec3 vPosition;varying vec3 vNormal;varying vec3 vView;uniform float uTime;uniform float uOpacity;void main(){float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vView))),2.2);float distance=length(vPosition-vec3(2.28,.62,.8));float pulse=fract(uTime*.19)*5.6;float wave=exp(-pow((distance-pulse)*4.5,2.))*(1.-pulse/5.6);float fine=.5+.5*sin(vPosition.y*44.+vPosition.x*14.);vec3 col=mix(vec3(.12,.31,.19),vec3(.51,.56,.28),rim*.7+wave*.6);col+=wave*vec3(.22,.18,.04);float alpha=(.036+rim*.48+wave*.24+rim*fine*.05)*uOpacity;gl_FragColor=vec4(col,alpha);#include <tonemapping_fragment>\n#include <colorspace_fragment>}`
  }), 'cell');
  // GLSL directives begin on their own line, even in the compact membrane shader.
  membraneMat.fragmentShader=membraneMat.fragmentShader.replace(';#include',';\n#include');
  const wall=new THREE.Mesh(wallGeo,membraneMat);cell.add(wall);
  const innerMat=fade(new THREE.MeshStandardMaterial({color:'#659371',roughness:.42,metalness:.1,transparent:true,opacity:.12,side:THREE.BackSide,depthWrite:false}),'cell');
  const innerWall=new THREE.Mesh(wallGeo,innerMat);innerWall.scale.setScalar(.945);cell.add(innerWall);
  const wallLines=new THREE.Group();cell.add(wallLines);
  for(let i=0;i<13;i++){
    const pts=[];const v=(i/12-.5)*Math.PI*.91;
    for(let j=0;j<=128;j++)pts.push(cellPoint(j/128*Math.PI*2,v,1.008));
    const material=fade(new THREE.LineBasicMaterial({color:i%3?'#8baf7d':'#c5bd81',transparent:true,opacity:i%3?.105:.17,depthWrite:false}),'cell');
    wallLines.add(new THREE.Line(own(new THREE.BufferGeometry().setFromPoints(pts)),material));
  }
  for(let i=0;i<9;i++){
    const pts=[];for(let j=0;j<=80;j++)pts.push(cellPoint(i/9*Math.PI*2,(j/80-.5)*Math.PI,1.01));
    wallLines.add(new THREE.Line(own(new THREE.BufferGeometry().setFromPoints(pts)),fade(new THREE.LineBasicMaterial({color:'#91ad7d',transparent:true,opacity:.08,depthWrite:false}),'cell')));
  }
  const nucleusMat=fade(new THREE.MeshPhysicalMaterial({color:'#b5ae77',roughness:.39,metalness:.08,transparent:true,opacity:.64,clearcoat:.45}),'cell');
  const nucleus=new THREE.Mesh(own(new THREE.IcosahedronGeometry(.67,3)),nucleusMat);nucleus.position.set(.05,.11,.18);nucleus.scale.set(1,.86,.93);cell.add(nucleus);
  const coreMat=fade(new THREE.MeshStandardMaterial({color:'#d7c38b',roughness:.6,transparent:true,opacity:.77}),'cell');
  const core=new THREE.Mesh(own(new THREE.SphereGeometry(.19,14,10)),coreMat);core.position.set(.1,.12,.69);cell.add(core);
  const reticulumMaterial=fade(new THREE.LineBasicMaterial({color:'#c5c098',transparent:true,opacity:.23,depthWrite:false}),'cell');
  for(let k=0;k<11;k++){
    const pts=[];for(let j=0;j<=100;j++){const t=j/100*Math.PI*1.68+.4;const r=.85+k*.037;pts.push(new THREE.Vector3(Math.cos(t)*r+Math.sin(t*4+k*.3)*.05+.04,Math.sin(t)*r*.66+Math.sin(t*5)*.045+.11,Math.sin(t*3+k*.22)*.13-.16+k*.04));}
    cell.add(new THREE.Line(own(new THREE.BufferGeometry().setFromPoints(pts)),reticulumMaterial));
  }
  const organelleGeo=own(new THREE.CapsuleGeometry(.13,.27,3,7));
  const organelleMat=fade(new THREE.MeshStandardMaterial({color:'#527f50',roughness:.5,transparent:true,opacity:.75}),'cell');
  const organelles=[];
  for(let i=0;i<18;i++){const a=i*2.3999,p=new THREE.Vector3(Math.cos(a)*(1.2+rand()*.65),Math.sin(a)*(1.05+rand()*.62),(rand()-.5)*1.8);const m=new THREE.Mesh(organelleGeo,organelleMat);m.position.copy(p);m.rotation.set(rand()*2,rand()*3,a);m.scale.set(.8,1+rand()*.65,.67);cell.add(m);organelles.push(m);}
  const microbes=[],microbeGeo=own(new THREE.CapsuleGeometry(.09,.27,4,8));
  const microbeMats=['#b5a779','#789887','#c4ba8d'].map(color=>fade(new THREE.MeshStandardMaterial({color,roughness:.45,metalness:.08,transparent:true,opacity:.92}),'cell'));
  for(let i=0;i<(mobile?12:21);i++){
    const group=new THREE.Group();const a=i*2.3999;
    const p=new THREE.Vector3(Math.cos(a)*(2.9+rand()*.7),Math.sin(a)*2.6,(rand()-.5)*3.8);
    if(i<8){p.x=2.78+rand()*.8;p.y=.25+rand()*1.5;p.z=.6+rand();}
    group.position.copy(p);group.rotation.set(rand()*Math.PI,rand()*Math.PI,rand()*Math.PI);group.add(new THREE.Mesh(microbeGeo,microbeMats[i%3]));
    const tail=[];for(let j=0;j<=20;j++){const t=j/20;tail.push(new THREE.Vector3(Math.sin(t*8)*.055,-.26-t*.44,Math.cos(t*8)*.05));}
    group.add(new THREE.Line(own(new THREE.BufferGeometry().setFromPoints(tail)),fade(new THREE.LineBasicMaterial({color:'#afbc91',transparent:true,opacity:.3,depthWrite:false}),'cell')));
    cell.add(group);microbes.push({group,p,phase:a});
  }

  // Broad folded surfaces and fine connected filaments carry the final chapter.
  const signalRibbons=[];
  const ribbonColors=['#bdad6f','#528e70','#849f73'];
  for(let k=0;k<3;k++){
    const positions=[],indices=[],segments=100;
    for(let j=0;j<=segments;j++){
      const t=j/segments,x=(t-.5)*6.1,phase=t*Math.PI*2.0+k*1.6;
      const center=new THREE.Vector3(x,Math.sin(phase)*.86+(k-1)*.48,Math.cos(phase)*.72);
      const width=Math.pow(Math.sin(t*Math.PI),.7)*(.25+k*.05);
      for(let side=0;side<3;side++){const f=side-1;positions.push(center.x,center.y+f*width,center.z+Math.abs(f)*width*.43);}
    }
    for(let j=0;j<segments;j++)for(let k=0;k<2;k++){const a=j*3+k,b=a+3;indices.push(a,b,a+1,b,b+1,a+1);}
    const geo=own(new THREE.BufferGeometry());geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=fade(new THREE.MeshPhysicalMaterial({color:ribbonColors[k],roughness:.38,metalness:.17,clearcoat:.65,transparent:true,opacity:.64,side:THREE.DoubleSide,depthWrite:false}),'signal');
    const mesh=new THREE.Mesh(geo,mat);mesh.rotation.set(.08+k*.12,-.12+k*.08,k*.11-.1);signal.add(mesh);signalRibbons.push(mesh);
  }
  const nodes=[];
  for(let i=0;i<(mobile?41:66);i++){
    const t=i/65,a=i*2.39996;
    nodes.push(new THREE.Vector3((rand()-.5)*5.8,Math.sin(a)*(1.1+rand()*.8),Math.cos(a)*(1.1+rand()*.6)));
  }
  const nodeMaterial=fade(new THREE.MeshStandardMaterial({color:'#c3bc83',roughness:.31,metalness:.26,transparent:true,opacity:.96}),'signal');
  const nodeGeo=own(new THREE.IcosahedronGeometry(1,1));
  const nodeMesh=new THREE.InstancedMesh(nodeGeo,nodeMaterial,nodes.length);
  nodes.forEach((p,i)=>{dummy.position.copy(p);dummy.rotation.set(0,0,0);dummy.scale.setScalar(i%7===0?.085:.027+rand()*.024);dummy.updateMatrix();nodeMesh.setMatrixAt(i,dummy.matrix);nodeMesh.setColorAt(i,new THREE.Color(i%4?'#a5bb96':'#d9bd78'));});
  nodeMesh.instanceMatrix.needsUpdate=true;signal.add(nodeMesh);
  const links=[];
  nodes.forEach((p,i)=>{const nearby=nodes.map((v,j)=>({j,d:p.distanceTo(v)})).filter(n=>n.j>i&&n.d<1.48).sort((a,b)=>a.d-b.d).slice(0,3);for(const n of nearby)links.push(p.x,p.y,p.z,nodes[n.j].x,nodes[n.j].y,nodes[n.j].z);});
  const linkGeo=own(new THREE.BufferGeometry());linkGeo.setAttribute('position',new THREE.Float32BufferAttribute(links,3));
  signal.add(new THREE.LineSegments(linkGeo,fade(new THREE.LineBasicMaterial({color:'#97b68c',transparent:true,opacity:.23,depthWrite:false}),'signal')));
  for(let k=0;k<14;k++){
    const pts=[];for(let j=0;j<=130;j++){const t=j/130,x=(t-.5)*6.45;pts.push(new THREE.Vector3(x,Math.sin(t*Math.PI*2+k*.065)*(.83+k*.033)+(k-6.5)*.065,Math.cos(t*Math.PI*2+k*.08)*.92));}
    const curve=new THREE.Line(own(new THREE.BufferGeometry().setFromPoints(pts)),fade(new THREE.LineBasicMaterial({color:k%4?'#79a68b':'#cabc7c',transparent:true,opacity:k%4?.17:.34,depthWrite:false}),'signal'));
    curve.rotation.z=(k-7)*.014;signal.add(curve);
  }

  const dustCount=mobile?230:560,dustPos=[],dustSize=[],dustSeed=[];
  for(let i=0;i<dustCount;i++){dustPos.push((rand()-.5)*21,(rand()-.5)*11,(rand()-.5)*17);dustSize.push(.4+rand()*1.8);dustSeed.push(rand()*Math.PI*2);}
  const dustGeo=own(new THREE.BufferGeometry());dustGeo.setAttribute('position',new THREE.Float32BufferAttribute(dustPos,3));dustGeo.setAttribute('aSize',new THREE.Float32BufferAttribute(dustSize,1));dustGeo.setAttribute('aSeed',new THREE.Float32BufferAttribute(dustSeed,1));
  const dustMat=own(new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    uniforms:{uTime:time,uOpacity:{value:1},uPixelRatio:{value:renderer.getPixelRatio()}},
    vertexShader:`attribute float aSize;attribute float aSeed;uniform float uTime;uniform float uPixelRatio;varying float vAlpha;void main(){vec3 p=position;p.x+=sin(uTime*.13+aSeed)*.21;p.y+=sin(uTime*.17+aSeed*2.)*.17;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*uPixelRatio*24./max(2.,-mv.z),1.,6.);vAlpha=.25+.5*pow(.5+.5*sin(aSeed+uTime*.8),3.);}`,
    fragmentShader:`uniform float uOpacity;varying float vAlpha;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*vAlpha*uOpacity;if(r>1.)discard;gl_FragColor=vec4(.64,.67,.37,a*.42);}`
  }));
  const dust=new THREE.Points(dustGeo,dustMat);dust.frustumCulled=false;scene.add(dust);

  let frame=0,disposed=false,last=0,elapsed=0,target=requestedProgress,actual=requestedProgress;
  let paused=requestedPause,hidden=document.hidden,mouseX=0,mouseY=0,lookX=0,lookY=0;
  const hero=options.mode!=='background';
  function applyState() {
    const rice=1-smooth(.22,.46,actual);
    const cellAlpha=smooth(.23,.47,actual)*(1-smooth(.63,.83,actual));
    const signalAlpha=smooth(.63,.89,actual);
    field.visible=rice>.003;cell.visible=cellAlpha>.003;signal.visible=signalAlpha>.003;
    for(const f of fades){const a=f.group==='field'?rice:f.group==='cell'?cellAlpha:signalAlpha;f.material.opacity=f.opacity*a;if(f.material.uniforms?.uOpacity)f.material.uniforms.uOpacity.value=a;}
    progress.value=actual;
    field.position.z=smooth(.08,.43,actual)*2.4;
    field.rotation.y=-.04+actual*.1;
    cell.rotation.set(.04+lookY*.025,-.27+elapsed*.045+lookX*.04,.015);
    cell.scale.setScalar(.91+smooth(.27,.6,actual)*.08);
    signal.rotation.set(.08+Math.sin(elapsed*.13)*.045,-.23+Math.sin(elapsed*.09)*.10,-.12);
    signal.position.y=Math.sin(elapsed*.3)*.045;
    signalRibbons.forEach((m,i)=>{m.rotation.z=(i*.11-.1)+Math.sin(elapsed*.32+i)*.025;});
    nucleus.rotation.y=elapsed*.07;
    organelles.forEach((m,i)=>{m.rotation.z+=Math.sin(elapsed*.18+i)*.0006;});
    microbes.forEach(({group,p,phase})=>{group.position.set(p.x+Math.sin(elapsed*.35+phase)*.10,p.y+Math.cos(elapsed*.25+phase)*.11,p.z+Math.sin(elapsed*.21+phase)*.07);group.rotation.z=phase*.4+elapsed*.06;});
    const narrow=camera.aspect<.8;
    const shift=narrow?-.82:0;
    cell.position.x=2.25+shift;signal.position.x=2.3+shift;
    camera.position.x=.5+lookX*.075;
    camera.position.y=.65+lookY*.07+smooth(.27,.52,actual)*.12;
    camera.position.z=(narrow?15.0:12.2)-smooth(.26,.48,actual)*.6;
    camera.lookAt(.5+shift*.4,.05,-.5);
    scene.fog.density=.047*(1-cellAlpha*.42-signalAlpha*.55);
    dustMat.uniforms.uOpacity.value=(hero?1:.58)*(1-actual*.15);
  }
  function renderOnce() { if(disposed)return;applyState();renderer.render(scene,camera); }
  function tick(timestamp) {
    frame=0;if(disposed||hidden)return;
    const dt=Math.min((timestamp-last)/1000||.016,.05);last=timestamp;
    const moves=!paused&&!reduced.matches;
    if(moves){elapsed+=dt;lookX+=(mouseX-lookX)*.025;lookY+=(mouseY-lookY)*.025;}
    actual+=(target-actual)*(reduced.matches?1:1-Math.exp(-dt*5));
    time.value=elapsed;
    renderOnce();
    if(moves||Math.abs(actual-target)>.0005)frame=requestAnimationFrame(tick);
  }
  function wake() { if(!disposed&&!hidden&&!frame){last=performance.now();frame=requestAnimationFrame(tick);} }
  function resize() {
    if(disposed)return;
    const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();skyMaterial.uniforms.uAspect.value=w/h;renderOnce();wake();
  }
  const observer=new ResizeObserver(resize);observer.observe(container);
  const onPointer=e=>{if(!hero||reduced.matches)return;mouseX=(e.clientX/innerWidth-.5)*2;mouseY=(e.clientY/innerHeight-.5)*2;};
  const onVisibility=()=>{hidden=document.hidden;if(hidden){cancelAnimationFrame(frame);frame=0;}else wake();};
  const onReduced=()=>{if(reduced.matches){lookX=0;lookY=0;}wake();};
  const onContextLost=e=>{e.preventDefault();cancelAnimationFrame(frame);frame=0;};
  const onContextRestored=()=>{wake();};
  window.addEventListener('pointermove',onPointer,{passive:true});
  document.addEventListener('visibilitychange',onVisibility);
  reduced.addEventListener('change',onReduced);
  renderer.domElement.addEventListener('webglcontextlost',onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored',onContextRestored);
  resize();
  return {
    renderer,
    setProgress(value){target=clamp(Number(value)||0);if(reduced.matches)actual=target;wake();},
    pause(value){paused=!!value;if(paused){cancelAnimationFrame(frame);frame=0;renderOnce();}else wake();},
    dispose(){
      if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer.disconnect();
      window.removeEventListener('pointermove',onPointer);document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener('change',onReduced);
      renderer.domElement.removeEventListener('webglcontextlost',onContextLost);renderer.domElement.removeEventListener('webglcontextrestored',onContextRestored);
      scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)disposables.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])disposables.add(m);});
      for(const resource of disposables)resource.dispose?.();
      renderer.renderLists.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();
    }
  };
}

function mount(container, options = {}) {
  dispose();
  if(!container)return null;
  current=createScene(container,options);
  return current;
}
function setProgress(value) { requestedProgress=clamp(Number(value)||0);current?.setProgress(requestedProgress); }
function pause(value=true) { requestedPause=!!value;current?.pause(requestedPause); }
function dispose() { current?.dispose();current=null; }
window.OryviaScene = { mount, setProgress, pause, dispose };
window.dispatchEvent(new Event('oryvia-scene-ready'));
export { mount, setProgress, pause, dispose };
