import * as THREE from './vendor/three.module.js';

// The photograph is the entire scene. No geometry or generated rice is added.
const ORIGINAL = new URL('./media/rice-leaf-generated-v1.webp', import.meta.url).href;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
let active = null;
let remembered = { assetURL: ORIGINAL, speed: 1, particles: false, glow: true, motion: 'full', reduced: false };
let requestedPause = false;

function options(input = {}, previous = remembered) {
  const next = { ...previous, ...input };
  next.assetURL = typeof next.assetURL === 'string' && next.assetURL ? next.assetURL : ORIGINAL;
  next.speed = Number.isFinite(Number(next.speed)) ? clamp(Number(next.speed), .1, 2) : 1;
  next.glow = next.glow !== false;
  next.particles = !!next.particles;
  next.motion = ['full','reduced','paused'].includes(next.motion) ? next.motion : 'full';
  next.reduced = next.reduced === true;
  return next;
}

function create(container, input) {
  let settings = options(input);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 760;
  const holder = document.createElement('div');
  holder.className = 'oryvia-photo-layer';
  holder.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;isolation:isolate';
  holder.setAttribute('aria-hidden', 'true');
  const still = new Image();
  still.alt = ''; still.decoding = 'async'; still.src = settings.assetURL;
  still.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;display:block';
  holder.appendChild(still); container.appendChild(holder);
  let disposed = false, renderer = null, frame = 0, loadingId = 0, texture = null;
  let elapsed = 0, last = 0, lastDraw = 0, paused = requestedPause, contextLost = false, ready = false;
  let sourceWidth = 1672, sourceHeight = 941;
  let resolveReady;
  const readyPromise = new Promise(resolve => { resolveReady = resolve; });
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, stencil: false, depth: false, powerPreference: 'low-power' });
  } catch (_) {
    resolveReady({ fallback: true });
    return {
      ready: readyPromise, renderer: null, canvas: null,
      setOptions(next) { settings = options(next, settings); still.src = settings.assetURL; },
      pause() {},
      dispose() { disposed = true; holder.remove(); }
    };
  }
  // One output pixel per CSS pixel on desktop: a 1920×1080 stage renders 1920×1080.
  renderer.setPixelRatio(mobile ? Math.min(devicePixelRatio || 1, 1.15) : 1);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.domElement.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;opacity:0';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  holder.appendChild(renderer.domElement);
  const uniforms = {
    uImage: { value: null }, uTime: { value: 0 }, uGlow: { value: settings.glow ? 1 : 0 },
    uCover: { value: new THREE.Vector2(1,1) },
    uPixel: { value: new THREE.Vector2(1/1672,1/941) },
    uImageAspect: { value: 1672/941 },
  };
  const material = new THREE.ShaderMaterial({
    transparent: false, depthTest: false, depthWrite: false,
    uniforms,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
      precision highp float;
      uniform sampler2D uImage;
      uniform float uTime;
      uniform float uGlow;
      uniform float uImageAspect;
      uniform vec2 uCover;
      uniform vec2 uPixel;
      varying vec2 vUv;

      vec2 leafCurve(float t){
        float s=1.-t;
        return s*s*s*vec2(.454,-.035)+3.*s*s*t*vec2(.515,.350)+3.*s*t*t*vec2(.690,.846)+t*t*t*vec2(.841,.791);
      }
      float segmentDistance(vec2 p,vec2 a,vec2 b,out float along){
        vec2 ab=b-a;along=clamp(dot(p-a,ab)/max(dot(ab,ab),.000001),0.,1.);
        return length(p-a-ab*along);
      }
      float leafMask(vec2 uv,out float height){
        vec2 metric=vec2(uImageAspect,1.);
        vec2 p=uv*metric;
        float distance=10.,best=0.;
        vec2 a=leafCurve(0.)*metric;
        for(int i=0;i<12;i++){
          float t=float(i+1)/12.;vec2 b=leafCurve(t)*metric;float f;
          float d=segmentDistance(p,a,b,f);
          if(d<distance){distance=d;best=(float(i)+f)/12.;}
          a=b;
        }
        // This feathered band follows only the original diagonal foreground leaf.
        float width=mix(.038,.046,sin(best*3.14159265));
        float main=1.-smoothstep(width*.74,width*1.18,distance);
        float f;float arcDistance=segmentDistance(p,vec2(.841,.791)*metric,vec2(1.032,.663)*metric,f);
        float arc=(1.-smoothstep(.025,.053,arcDistance))*smoothstep(.80,.86,uv.x);
        height=max(best,arc*.94);
        return max(main,arc);
      }
      float glowSpot(vec2 uv,vec2 point,float radius){
        vec2 d=(uv-point)*vec2(uImageAspect,1.);return exp(-dot(d,d)/(radius*radius));
      }
      void main(){
        vec2 original=(vUv-.5)*uCover+.5;
        float anchor;float foreground=leafMask(original,anchor);
        float wind=sin(uTime*.52)+.19*sin(uTime*.91);
        // At 1080p the anchored leaf moves by at most about 2.5 CSS pixels.
        vec2 leafShift=vec2(.90,-.43)*uPixel*wind*2.08*foreground*pow(clamp(anchor,0.,1.),1.22);
        // Background translation is rigid and below half a pixel; it is not a wave.
        vec2 backgroundShift=uPixel*vec2(sin(uTime*.115)*.38,sin(uTime*.087)*.24)*(1.-foreground);
        float breath=1.+.00038*(1.-cos(uTime*.105));
        vec2 sampleUv=(original-.5)/breath+.5+leafShift+backgroundShift;
        vec4 photograph=texture2D(uImage,clamp(sampleUv,vec2(.00001),vec2(.99999)));
        float sunlight=glowSpot(sampleUv,vec2(.324,.884),.22)*sin(uTime*.14)*.0030;
        float highlights=smoothstep(.43,.79,dot(photograph.rgb,vec3(.2126,.7152,.0722)));
        float dew=glowSpot(sampleUv,vec2(.631,.667),.018)*sin(uTime*.37)*.0080;
        dew+=glowSpot(sampleUv,vec2(.805,.808),.017)*(sin(uTime*.31+.8)-sin(.8))*.0050;
        dew+=glowSpot(sampleUv,vec2(.528,.475),.013)*(sin(uTime*.28+1.7)-sin(1.7))*.0050;
        photograph.rgb*=1.+uGlow*(sunlight+dew*highlights);
        gl_FragColor=vec4(photograph.rgb,1.);
        #include <colorspace_fragment>
      }`
  });
  const geometry = new THREE.PlaneGeometry(2,2);
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const plane = new THREE.Mesh(geometry,material); plane.frustumCulled = false; scene.add(plane);
  const loader = new THREE.TextureLoader();
  const pending = new Set();
  function isMoving() { return !paused && settings.motion === 'full' && !settings.reduced && !reduced.matches && !document.hidden && !contextLost; }
  function draw() {
    if (disposed || !ready || contextLost) return;
    uniforms.uTime.value = elapsed;
    renderer.render(scene,camera);
  }
  function loop(timestamp) {
    frame=0;
    if(disposed || !isMoving())return;
    const delta=Math.min((timestamp-last)/1000 || 0,.1);last=timestamp;
    elapsed+=delta*settings.speed;
    if(timestamp-lastDraw>=(mobile?1000/24:1000/30)){lastDraw=timestamp;draw();}
    frame=requestAnimationFrame(loop);
  }
  function schedule() {
    if(!disposed && ready && isMoving() && !frame){last=performance.now();lastDraw=0;frame=requestAnimationFrame(loop);}
  }
  function halt() { cancelAnimationFrame(frame);frame=0; }
  function resize() {
    if(disposed)return;
    const width=Math.max(1,container.clientWidth),height=Math.max(1,container.clientHeight);
    renderer.setSize(width,height,false);
    const imageAspect=sourceWidth/sourceHeight,screenAspect=width/height;
    const displayedWidth=screenAspect>imageAspect?width:height*imageAspect;
    const displayedHeight=displayedWidth/imageAspect;
    uniforms.uCover.value.set(width/displayedWidth,height/displayedHeight);
    uniforms.uPixel.value.set(1/displayedWidth,1/displayedHeight);
    uniforms.uImageAspect.value=imageAspect;
    draw();schedule();
  }
  function load(url) {
    const id=++loadingId;
    still.src=url;
    const next=loader.load(url,loaded=>{
      pending.delete(loaded);
      if(disposed || id!==loadingId){loaded.dispose();return;}
      texture?.dispose();texture=loaded;
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
      texture.generateMipmaps=false;texture.needsUpdate=true;
      sourceWidth=texture.image.naturalWidth || texture.image.width;
      sourceHeight=texture.image.naturalHeight || texture.image.height;
      uniforms.uImage.value=texture;ready=true;
      resize();renderer.domElement.style.opacity='1';resolveReady({fallback:false,width:sourceWidth,height:sourceHeight});
    },undefined,()=>{
      pending.delete(next);next.dispose();
      if(disposed || id!==loadingId)return;
      // The unchanged photograph remains underneath if a GPU texture cannot load.
      ready=false;halt();renderer.domElement.style.opacity='0';resolveReady({fallback:true});
    });
    pending.add(next);
  }
  const observer=new ResizeObserver(resize);observer.observe(container);
  function visibility(){if(document.hidden)halt();else schedule();}
  function reducedChanged(){if(reduced.matches)halt();else schedule();}
  function lost(event){event.preventDefault();contextLost=true;halt();renderer.domElement.style.opacity='0';}
  function restored(){contextLost=false;if(texture)texture.needsUpdate=true;resize();renderer.domElement.style.opacity=ready?'1':'0';schedule();}
  document.addEventListener('visibilitychange',visibility);
  reduced.addEventListener('change',reducedChanged);
  renderer.domElement.addEventListener('webglcontextlost',lost);
  renderer.domElement.addEventListener('webglcontextrestored',restored);
  resize();load(settings.assetURL);
  return {
    ready:readyPromise,renderer,canvas:renderer.domElement,
    setOptions(next){
      const old=settings;settings=options(next,settings);
      uniforms.uGlow.value=settings.glow?1:0;
      // particles is deliberately accepted without adding artificial optical noise.
      if(settings.assetURL!==old.assetURL)load(settings.assetURL);
      if(Number.isFinite(next.forcePhase)){elapsed=Math.max(0,next.forcePhase);}
      if(!isMoving())halt();draw();schedule();
    },
    pause(value){paused=!!value;if(paused)halt();else schedule();},
    dispose(){
      if(disposed)return;disposed=true;halt();++loadingId;observer.disconnect();
      document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',reducedChanged);
      renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.domElement.removeEventListener('webglcontextrestored',restored);
      texture?.dispose();for(const item of pending)item.dispose();pending.clear();
      geometry.dispose();material.dispose();renderer.renderLists.dispose();renderer.dispose();renderer.forceContextLoss();holder.remove();
      resolveReady({disposed:true});
    }
  };
}

function mount(container, configuration={}) {
  dispose();if(!container)return null;
  remembered=options(configuration,remembered);active=create(container,remembered);return active;
}
function setOptions(configuration={}) {remembered=options(configuration,remembered);active?.setOptions(configuration);}
function pause(value=true) {requestedPause=!!value;active?.pause(requestedPause);}
function dispose() {active?.dispose();active=null;}
window.OryviaPhotoMotion={mount,setOptions,pause,dispose};
window.dispatchEvent(new Event('oryvia-photo-ready'));
export {mount,setOptions,pause,dispose};
