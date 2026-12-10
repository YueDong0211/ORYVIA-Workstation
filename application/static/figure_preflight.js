/* Local artwork preflight. Original bytes are never changed or uploaded. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
title:['导出前检查','匯出前檢查','Artwork check','Vérifier la figure','Revisar figura','Irudia egiaztau','Revisa la figura'],
intro:['选择 SVG 或 PNG，按成图宽度检查尺寸与可读性。','選擇 SVG 或 PNG，依成圖寬度檢查尺寸與可讀性。','Check an SVG or PNG at its intended figure width.','Vérifiez un SVG ou PNG à sa largeur finale.','Revise un SVG o PNG a su anchura final.','Egiaztau SVG edo PNG bat azken zabaleran.','Comproveu un SVG o PNG a l’amplada final.'],
choose:['选择图件','選擇圖件','Choose artwork','Choisir une figure','Elegir figura','Aukeratu irudia','Tria una figura'],
example:['使用效应图示例','使用效應圖範例','Use effect example','Exemple d’effets','Ejemplo de efectos','Efektuen adibidea','Exemple d’efectes'],
current:['检查当前预览','檢查目前預覽','Check current preview','Vérifier l’aperçu','Revisar vista actual','Egiaztau uneko aurrebista','Revisa la vista actual'],
width:['成图宽度（mm）','成圖寬度（mm）','Figure width (mm)','Largeur finale (mm)','Anchura final (mm)','Azken zabalerea (mm)','Amplada final (mm)'],
minimum:['字号下限（pt）','字級下限（pt）','Minimum font size (pt)','Taille minimale (pt)','Tamaño mínimo (pt)','Gutxieneko letra (pt)','Mida mínima (pt)'],
dpi:['位图目标分辨率（dpi）','點陣圖目標解析度（dpi）','Raster target (dpi)','Résolution cible (dpi)','Resolución objetivo (dpi)','Raster bereizmen helburua (dpi)','Resolució objectiu (dpi)'],
original:['原色','原色','Original','Couleurs','Original','Jatorrizkoa','Original'],
gray:['灰阶预览','灰階預覽','Grayscale preview','Aperçu en gris','Vista en grises','Gris-eskalako aurrebista','Vista en grisos'],
download:['下载检查记录','下載檢查紀錄','Download check','Télécharger le contrôle','Descargar revisión','Deskargau egiaztapena','Descarrega la revisió'],
empty:['SVG · 可编辑文字与尺寸检查；PNG · 像素与分辨率检查','SVG · 可編輯文字與尺寸檢查；PNG · 像素與解析度檢查','SVG · text and dimensions; PNG · pixels and resolution','SVG · texte et dimensions ; PNG · pixels et résolution','SVG · texto y dimensiones; PNG · píxeles y resolución','SVG · testua eta neurriak; PNG · pixelak eta bereizmena','SVG · text i dimensions; PNG · píxels i resolució'],
local:['文件在浏览器内检查；原图保持不变。','檔案在瀏覽器內檢查；原圖保持不變。','Checked in your browser; the original artwork is unchanged.','Vérification dans le navigateur ; la figure reste inchangée.','Revisión en el navegador; la figura original no cambia.','Arakatzailean egiaztatuta; jatorrizko irudia ez da aldatzen.','Comprovació al navegador; la figura original no canvia.'],
size:['成图尺寸','成圖尺寸','Figure dimensions','Dimensions finales','Dimensiones finales','Azken neurriak','Dimensions finals'],
resolution:['有效分辨率','有效解析度','Effective resolution','Résolution effective','Resolución efectiva','Benetako bereizmena','Resolució efectiva'],
font:['最小可识别字号','最小可識別字級','Smallest measurable font','Plus petit texte mesurable','Texto mínimo medible','Neurtu daitekeen letra txikiena','Text mínim mesurable'],
text:['文字对象','文字物件','Text objects','Objets texte','Objetos de texto','Testu-objektuak','Objectes de text'],
vector:['矢量图','向量圖','Vector artwork','Figure vectorielle','Figura vectorial','Irudi bektoriala','Figura vectorial'],
unknown:['无法测量','無法測量','Not measurable','Non mesurable','No medible','Ezin da neurtu','No mesurable'],
ok:['达到所选下限','達到所選下限','Meets selected minimum','Minimum choisi atteint','Cumple el mínimo elegido','Hautatutako gutxienekoa beteta','Compleix el mínim triat'],
small:['低于所选下限','低於所選下限','Below selected minimum','Sous le minimum choisi','Por debajo del mínimo','Hautatutako gutxienekoaren azpitik','Per sota del mínim'],
review:['需要查看原图','需要檢視原圖','Inspect the original','Examiner l’original','Revisar el original','Aztertu jatorrizkoa','Reviseu l’original'],
none:['未发现可编辑文字','未發現可編輯文字','No editable text found','Aucun texte modifiable','No se encontró texto editable','Ez dago testu editagarririk','No s’ha trobat text editable'],
partial:['部分文字样式无法可靠换算，请核对最终 PDF。','部分文字樣式無法可靠換算，請核對最終 PDF。','Some text styles cannot be measured reliably; inspect the final PDF.','Certains styles sont non mesurables ; vérifiez le PDF final.','Algunos estilos no son medibles; revise el PDF final.','Estilo batzuk ezin dira neurtu; egiaztau azken PDFa.','Alguns estils no es poden mesurar; reviseu el PDF final.'],
raster:['嵌入位图按成图宽度核对，取可测图层中最低的分辨率。','嵌入點陣圖依成圖寬度檢查，採可測圖層中的最低解析度。','Resolution is the lowest measured among embedded raster layers at the selected width.','La résolution indiquée est la plus basse des images mesurables à la largeur choisie.','Se muestra la resolución más baja de las capas medibles a la anchura elegida.','Aukeratutako zabaleran neurtutako raster geruzen bereizmen txikiena erakusten da.','Es mostra la resolució més baixa de les capes mesurables a l’amplada triada.'],
layers:['可测位图图层','可測點陣圖圖層','Measurable raster layers','Images matricielles mesurables','Capas ráster medibles','Neur daitezkeen raster geruzak','Capes ràster mesurables'],
scope:['此处检查文件尺寸和文字大小；重叠、坐标含义与统计定义需结合图面核对。','此處檢查尺寸與字級；重疊、座標含義及統計定義需配合圖面核對。','This checks dimensions and text size. Review overlap, axes and statistical definitions in the figure.','Contrôle des dimensions et du texte. Vérifiez aussi chevauchements, axes et définitions statistiques.','Se revisan dimensiones y texto. Compruebe solapamientos, ejes y definiciones estadísticas.','Neurriak eta testua egiaztatzen dira. Berrikusi gainjartzeak, ardatzak eta estatistikak.','Es comproven dimensions i text. Reviseu solapaments, eixos i definicions estadístiques.'],
source:['尺寸与作图规范','尺寸及繪圖規範','Figure specifications','Spécifications des figures','Especificaciones de figuras','Irudien zehaztapenak','Especificacions de figures'],
close:['关闭','關閉','Close','Fermer','Cerrar','Itxi','Tanca'],
error:['无法读取。请选择 20 MB 以下的有效 SVG 或 PNG；SVG 应自包含且不含脚本或外部资源。','無法讀取。請選擇 20 MB 以下的有效 SVG 或 PNG；SVG 應自包含且不含指令碼或外部資源。','Could not read this file. Choose a valid SVG or PNG under 20 MB. SVG must be self-contained, without scripts or external resources.','Lecture impossible. Choisissez un SVG ou PNG valide de moins de 20 Mo, sans script ni ressource externe.','No se puede leer. Elija SVG o PNG válido de menos de 20 MB, sin scripts ni recursos externos.','Ezin irakurri. Aukeratu 20 MB baino txikiagoko SVG edo PNG balioduna, script edo kanpoko baliabiderik barik.','No es pot llegir. Trieu un SVG o PNG vàlid de menys de 20 MB, sense scripts ni recursos externs.'],
loading:['正在读取图件','正在讀取圖件','Reading artwork','Lecture de la figure','Leyendo figura','Irudia irakurtzen','Llegint la figura']
};
const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const state={asset:null,width:183,floor:5,dpi:450,gray:false,error:false,busy:false,version:0};let dialog,lastFocus,blobURL;
const num=x=>Number.isFinite(x)?Math.round(x*100)/100:null;
function length(value,parent=null){const m=String(value??'').trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+))(px|pt|mm|cm|in|pc|em|%)?$/);if(!m)return null;const v=Number(m[1]),unit=m[2]||'px';return v*({px:1,pt:96/72,mm:96/25.4,cm:96/2.54,in:96,pc:16,em:parent,'%':parent===null?null:parent/100}[unit]??NaN)}
function transform(value){const g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('transform',value||'');const m=g.transform.baseVal.consolidate()?.matrix;return m?new DOMMatrix([m.a,m.b,m.c,m.d,m.e,m.f]):new DOMMatrix()}
function pixelSize(href){
 const match=/^data:image\/(png|jpeg);base64,/i.exec(href||'');
 if(!match)return null;
 // PNG has fixed header offsets. JPEG frame markers may follow metadata.
 const head=href.slice(match[0].length,match[0].length+(match[1].toLowerCase()==='png'?128:1048576)).replace(/\s/g,'');
 let bytes;try{bytes=Uint8Array.from(atob(head.slice(0,head.length-head.length%4)),c=>c.charCodeAt(0))}catch{return null}
 const v=new DataView(bytes.buffer);
 if(match[1].toLowerCase()==='png'){
  if(bytes.length<24||v.getUint32(0)!==0x89504e47||v.getUint32(4)!==0x0d0a1a0a||v.getUint32(12)!==0x49484452)return null;
  return [v.getUint32(16),v.getUint32(20)];
 }
 if(bytes[0]!==255||bytes[1]!==216)return null;
 for(let p=2;p+4<=bytes.length;){
  if(bytes[p++]!==255)return null;
  while(bytes[p]===255)p++;
  const marker=bytes[p++];if(p+2>bytes.length)return null;
  // Exif can rotate the intrinsic pixel axes. Without an orientation decoder
  // the layer needs inspection at its placed dimensions.
  if(marker===0xe1&&String.fromCharCode(...bytes.subarray(p+2,p+6))==='Exif')return null;
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
   return p+7<=bytes.length?[v.getUint16(p+5),v.getUint16(p+3)]:null;
  }
  const size=v.getUint16(p);if(size<2||marker===0xda||marker===0xd9)return null;p+=size;
 }
 return null;
}
function imageScales(doc,root,w,h,vb,hasVB){
 const images=[...doc.querySelectorAll('image,feImage')],measured=[];
 if(!images.length)return {raster_images:0,raster_display_scales:measured};
 const referenced=new Set([...doc.querySelectorAll('use')].map(el=>(el.getAttribute('href')||el.getAttributeNS('http://www.w3.org/1999/xlink','href')||'').slice(1)).filter(Boolean));
 const geometryCSS=[...doc.querySelectorAll('style')].some(el=>/(?:^|[;{])\s*(?:transform|width|height|all|zoom|scale|rotate)\s*:/i.test(el.textContent));
 for(const el of images){
  if(el.localName==='feImage'||geometryCSS||root.hasAttribute('transform'))continue;
  const size=pixelSize(el.getAttribute('href')||el.getAttributeNS('http://www.w3.org/1999/xlink','href'));
  const iw=length(el.getAttribute('width')),ih=length(el.getAttribute('height'));
  if(!size||!size.every(n=>n>0)||!(iw>0&&ih>0))continue;
  const chain=[];for(let x=el;x;x=x.parentElement)chain.unshift(x);
  if(chain.some(x=>(x!==root&&x!==el&&x.localName!=='g'&&x.localName!=='a')||referenced.has(x.id)||/(?:^|;)\s*(?:transform|width|height|all|zoom|scale|rotate)\s*:/i.test(x.getAttribute('style')||'')))continue;
  function viewportScale(x,y,policy){
   const token=(policy||'').trim();
   if(/^none(?:\s|$)/.test(token))return [x,y];
   const factor=/\bslice\b/.test(token)?Math.max(x,y):Math.min(x,y);
   return [factor,factor];
  }
  const [rx,ry]=hasVB?viewportScale(w/vb[2],h/vb[3],root.getAttribute('preserveAspectRatio')):[1,1];
  let matrix=new DOMMatrix().scale(rx,ry);
  for(const x of chain)matrix=matrix.multiply(transform(x.getAttribute('transform')));
  const [sx,sy]=viewportScale(iw/size[0],ih/size[1],el.getAttribute('preserveAspectRatio'));
  const {a,b,c,d}=matrix.scale(sx,sy);
  // Largest singular value gives the coarsest sampling direction, including shear.
  const largest=(Math.hypot(a+d,b-c)+Math.hypot(a-d,b+c))/2;
  if(largest>0&&Number.isFinite(largest))measured.push(largest/w);
 }
 return {raster_images:images.length,raster_display_scales:measured};
}
function svgDetails(text){
 if(/<!ENTITY|<\?xml-stylesheet/i.test(text))throw Error('entity-or-stylesheet');
 const doc=new DOMParser().parseFromString(text,'image/svg+xml'),root=doc.documentElement;
 if(root.localName!=='svg'||doc.querySelector('parsererror')||doc.querySelectorAll('*').length>100000)throw Error('svg');
 const vb=(root.getAttribute('viewBox')||'').trim().split(/[\s,]+/).map(Number),hasVB=vb.length===4&&vb.every(Number.isFinite)&&vb[2]>0&&vb[3]>0;
 const declaredW=length(root.getAttribute('width')),declaredH=length(root.getAttribute('height'));
 const w=declaredW>0?declaredW:hasVB?vb[2]:null,h=declaredH>0?declaredH:hasVB?(declaredW>0?declaredW/vb[2]*vb[3]:vb[3]):null;
 if(!(w>0&&h>0))throw Error('dimensions');
 const scale=hasVB?Math.min(w/vb[2],h/vb[3]):1;
 let partial=/none|slice/.test(root.getAttribute('preserveAspectRatio')||'');
 for(const el of doc.querySelectorAll('*')){
  if(['script','foreignObject','iframe','object','embed','audio','video','animate','animateMotion','animateTransform','set'].includes(el.localName))throw Error('active');
  for(const a of el.attributes){if(/^on/i.test(a.name))throw Error('event');if(/(^|:)href$/.test(a.name)&&a.value&&!a.value.startsWith('#')&&!/^data:image\/(png|jpeg);base64,/i.test(a.value))throw Error('resource');if(/url\(/i.test(a.value)&&!/^(?:(?!url\().)*url\(\s*['"]?#[^)'" ]+['"]?\s*\)(?:(?!url\().)*$/i.test(a.value))throw Error('external-url')}
  if(el.localName==='style'){if(/@import|@font-face|url\(/i.test(el.textContent))throw Error('css-resource');if(/font|transform|display|visibility/i.test(el.textContent))partial=true}
 }
 const fonts=[];let unknown=0,textObjects=0;
 for(const el of doc.querySelectorAll('text,tspan')){
  if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue;
  textObjects++;let font=null,matrix=new DOMMatrix(),hidden=false,unresolved=false;
  const chain=[];for(let x=el;x&&x!==root.parentElement;x=x.parentElement)chain.unshift(x);
  for(const x of chain){const style=document.createElement('span').style;style.cssText=x.getAttribute('style')||'';
   const value=style.fontSize||x.getAttribute('font-size');if(value){font=length(value,font);if(!Number.isFinite(font))unresolved=true}
   if(style.transform||x.localName==='svg'&&x!==root)unresolved=true;
   if(style.display==='none'||style.visibility==='hidden'||x.getAttribute('display')==='none'||x.getAttribute('visibility')==='hidden')hidden=true;
   matrix=matrix.multiply(transform(x.getAttribute('transform')));
  }
  if(hidden)continue;
  const vertical=Math.hypot(matrix.c,matrix.d);
  if(unresolved||!(font>0&&vertical>0))unknown++;else fonts.push(font*vertical*scale/w*72/25.4);
 }
 return {kind:'svg',pixel_width:w,pixel_height:h,ratio:h/w,intrinsic_width_mm:declaredW>0?declaredW*25.4/96:null,text_objects:textObjects,unknown_fonts:unknown,partial_styles:partial,font_pt_per_mm:fonts,...imageScales(doc,root,w,h,vb,hasVB),preview:new XMLSerializer().serializeToString(doc)};
}
function pngDetails(buffer){const a=new Uint8Array(buffer),v=new DataView(buffer);if(a.length<33||[137,80,78,71,13,10,26,10].some((x,i)=>a[i]!==x)||String.fromCharCode(...a.slice(12,16))!=='IHDR')throw Error('png');const w=v.getUint32(16),h=v.getUint32(20);if(!w||!h||w*h>100000000)throw Error('png-size');return{kind:'png',pixel_width:w,pixel_height:h,ratio:h/w,intrinsic_width_mm:null,text_objects:null,unknown_fonts:null,raster_images:1};}
function metrics(asset=state.asset,width=state.width,floor=state.floor,dpi=state.dpi){
 if(!asset)return null;
 const svg=asset.kind==='svg',scales=asset.raster_display_scales||[];
 const min=svg&&asset.font_pt_per_mm.length?Math.min(...asset.font_pt_per_mm)*width:null;
 const effective=svg?(scales.length?25.4/(width*Math.max(...scales)):null):asset.pixel_width*25.4/width;
 const measured=svg?scales.length:1,unmeasured=asset.raster_images-measured;
 const resolution=!asset.raster_images?'vector':effective!==null&&effective<dpi*(1-1e-12)?'below_minimum':unmeasured?'partial':'meets_minimum';
 return {width_mm:width,height_mm:num(width*asset.ratio),font_floor_pt:floor,raster_target_dpi:dpi,minimum_font_pt:num(min),effective_dpi:num(effective),measured_raster_layers:measured,unmeasured_raster_layers:unmeasured,font_status:!svg?'not_measured':asset.partial_styles||asset.unknown_fonts?'partial':min===null?'no_editable_text':min+1e-7<floor?'below_minimum':'meets_minimum',resolution_status:resolution};
}
function report(){const a=state.asset,m=metrics();return{schema:'oryvia.figure_preflight.v1',created_at:new Date().toISOString(),file:a?.name,source_sha256:a?.sha256,hash_status:a?.hash_status,bytes:a?.bytes,format:a?.kind,original_unchanged:true,uploaded:false,measurement:m,text_objects:a?.text_objects,unknown_font_objects:a?.unknown_fonts,embedded_raster_images:a?.raster_images,scope:'File dimensions, SVG text-size estimates and measurable raster resolution at the selected width. Does not certify scientific interpretation, PDF font embedding, text collision, accessibility or journal acceptance.',references:['https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/','https://www.nature.com/nature/for-authors/final-submission','https://developer.mozilla.org/en-US/docs/Web/SVG/Reference/Attribute/viewBox']};}
function body(){const a=state.asset,m=metrics();return `<header><div><h2 id="fpTitle">${t('title')}</h2><p class="fp-intro">${t('intro')}</p></div><button type="button" data-fp-close aria-label="${t('close')}">×</button></header><div class="fp-body"><div class="fp-actions"><label class="button"><span>${t('choose')}</span><input type="file" accept=".svg,.png,image/svg+xml,image/png" data-fp-file></label><button class="button" data-fp-example>${t('example')}</button><button class="button" data-fp-current ${currentURL()?'': 'disabled'}>${t('current')}</button></div>${state.error?`<p class="fp-error" role="alert">${t('error')}</p>`:''}<div class="fp-grid"><section class="fp-preview"><div class="fp-preview-toolbar"><span>${esc(a?.name||'SVG / PNG')}</span><button data-fp-gray aria-pressed="${state.gray}">${t(state.gray?'original':'gray')}</button></div><div class="fp-paper ${state.gray?'fp-gray':''}">${state.busy?`<p role="status">${t('loading')}</p>`:a?`<img src="${blobURL}" alt="${esc(a.name)}">`:`<p>${t('empty')}</p>`}</div></section><section class="fp-settings"><label>${t('width')}<input type="number" min="20" max="500" step="1" value="${state.width}" data-fp-width></label><div class="fp-width-presets"><button data-fp-preset="89" aria-pressed="${state.width===89}">89 mm</button><button data-fp-preset="183" aria-pressed="${state.width===183}">183 mm</button></div><label>${t('minimum')}<input type="number" min="1" max="24" step="0.5" value="${state.floor}" data-fp-floor></label><label>${t('dpi')}<select data-fp-dpi>${[300,450,600].map(x=>`<option ${x===state.dpi?'selected':''}>${x}</option>`).join('')}</select></label><div class="fp-metrics" aria-live="polite">${a?metricHTML(a,m):''}</div><button class="button primary" data-fp-download ${a?'':'disabled'}>${t('download')} ↓</button><small>${t('local')}</small></section></div><footer><p>${t('scope')}</p><a href="https://research-figure-guide.nature.com/figures/preparing-figures-our-specifications/" target="_blank" rel="noopener">${t('source')} ↗</a></footer></div>`;}
function metricHTML(a,m){const fontStatus=m.font_status==='meets_minimum'?t('ok'):m.font_status==='below_minimum'?t('small'):m.font_status==='no_editable_text'?t('none'):t('review');return `<dl><div><dt>${t('size')}</dt><dd>${num(m.width_mm)} × ${m.height_mm} mm</dd></div><div><dt>${t('resolution')}</dt><dd>${m.resolution_status==='vector'?t('vector'):m.effective_dpi===null?t('unknown'):m.effective_dpi+' dpi'}</dd>${m.resolution_status==='vector'?'':`<small class="${m.resolution_status==='below_minimum'?'fp-warning':''}">${t(m.resolution_status==='below_minimum'?'small':m.resolution_status==='partial'?'review':'ok')}</small>`}</div>${a.kind==='svg'?`<div><dt>${t('text')}</dt><dd>${a.text_objects}</dd></div><div><dt>${t('font')}</dt><dd>${m.minimum_font_pt===null?t('unknown'):m.minimum_font_pt+' pt'}</dd><small class="${m.font_status==='below_minimum'?'fp-warning':''}">${fontStatus}</small></div>`:''}</dl>${a.kind==='svg'&&(a.partial_styles||a.unknown_fonts)?`<p>${t('partial')}</p>`:''}${a.kind==='svg'&&a.raster_images?`<p>${t('raster')} ${t('layers')} · ${m.measured_raster_layers} / ${a.raster_images}</p>`:''}`;}
function paint(){
 if(!dialog)return;
 const active=document.activeElement;
 const attr=dialog.contains(active)&&active.getAttributeNames().find(name=>name.startsWith('data-fp-'));
 const value=attr&&active.getAttribute(attr);
 const scrollTop=dialog.querySelector('.fp-body')?.scrollTop||0;
 dialog.innerHTML=body();
 if(attr)dialog.querySelector('['+attr+'="'+CSS.escape(value)+'"]')?.focus({preventScroll:true});
 dialog.querySelector('.fp-body').scrollTop=scrollTop;
}
async function load(blob,name){const version=++state.version;let pendingURL;state.busy=true;state.error=false;paint();try{if(blob.size>20*1024*1024)throw Error('size');const bytes=await blob.arrayBuffer();let a;if(/\.svg$/i.test(name)||blob.type==='image/svg+xml')a=svgDetails(new TextDecoder().decode(bytes));else a=pngDetails(bytes);const hash=globalThis.crypto?.subtle?await crypto.subtle.digest('SHA-256',bytes):null;a.sha256=hash?[...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join(''):null;a.hash_status=hash?'computed':'unavailable_in_browser_context';a.bytes=blob.size;a.name=name;pendingURL=URL.createObjectURL(a.kind==='svg'?new Blob([a.preview],{type:'image/svg+xml'}):new Blob([bytes],{type:'image/png'}));const preview=new Image();preview.src=pendingURL;await preview.decode();if(version!==state.version)return;if(blobURL)URL.revokeObjectURL(blobURL);blobURL=pendingURL;pendingURL=null;delete a.preview;state.asset=a;state.width=a.intrinsic_width_mm?Math.min(500,Math.max(20,num(a.intrinsic_width_mm))):183;state.gray=false;}catch(e){if(version===state.version){state.error=true;state.asset=null;if(blobURL)URL.revokeObjectURL(blobURL);blobURL=null}}finally{if(pendingURL)URL.revokeObjectURL(pendingURL);if(version===state.version){state.busy=false;paint()}}}
async function loadURL(url){try{const u=new URL(url,location.href);if(u.origin!==location.origin||!/^https?:$/.test(u.protocol))throw Error('origin');const response=await fetch(u);if(!response.ok)throw Error('http');await load(await response.blob(),decodeURIComponent(u.pathname.split('/').pop()));}catch(e){state.error=true;paint()}}
function currentURL(){const visible=x=>x&&x.getClientRects().length>0;const native=document.querySelector('#publicationPreview .pub-image-link img');if(visible(native)){const p=window.OryviaPublication?.state;const f=p?.output?.files?.find(f=>f.format==='svg'&&f.page===p.page);return f?.url||native.src}const gwas=[...document.querySelectorAll('#figureSourcePlots .gwasfig-image-link img,#gwasFiguresMount .gwasfig-image-link img')].find(visible);if(gwas)return gwas.src;const welcome=document.querySelector('#figureWelcome .figure-welcome-image img');if(visible(welcome))return welcome.src.replace(/\.png(?:\?.*)?$/,'.svg');return null;}
function close(){state.version++;state.busy=false;if(dialog){dialog.close();dialog.remove();dialog=null}lastFocus?.focus();lastFocus=null;if(blobURL)URL.revokeObjectURL(blobURL);blobURL=null;state.asset=null;}
function open(url){if(dialog){dialog.focus();if(url)loadURL(url);return}lastFocus=document.activeElement;state.error=false;dialog=document.createElement('dialog');dialog.className='figure-preflight';dialog.id='figurePreflight';dialog.dataset.noI18n='';dialog.setAttribute('aria-labelledby','fpTitle');document.body.append(dialog);paint();dialog.addEventListener('cancel',ev=>{ev.preventDefault();close()});dialog.addEventListener('click',ev=>{const q=s=>ev.target.closest(s);if(q('[data-fp-close]'))return close();if(ev.target===dialog){const rect=dialog.getBoundingClientRect();if(ev.clientX<rect.left||ev.clientX>rect.right||ev.clientY<rect.top||ev.clientY>rect.bottom)return close()}if(q('[data-fp-example]'))loadURL('/media/figure_atelier/effect.svg');if(q('[data-fp-current]')){const url=currentURL();if(url)loadURL(url);else{state.error=true;paint()}}if(q('[data-fp-gray]')){state.gray=!state.gray;paint()}if(q('[data-fp-preset]')){state.width=Number(q('[data-fp-preset]').dataset.fpPreset);paint()}if(q('[data-fp-download]')&&state.asset){const url=URL.createObjectURL(new Blob([JSON.stringify(report(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='figure-preflight.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});dialog.addEventListener('change',ev=>{const el=ev.target;if(el.matches('[data-fp-file]')){if(el.files[0])load(el.files[0],el.files[0].name);return}for(const[key,min,max]of[['width',20,500],['floor',1,24],['dpi',300,600]])if(el.hasAttribute('data-fp-'+key)){const n=Number(el.value);if(Number.isFinite(n)&&n>=min&&n<=max)state[key]=n;paint()}});dialog.showModal();if(url)loadURL(url);}
function mount(){if(document.querySelector('[data-figure-preflight]:not(.fp-entry)')){document.querySelectorAll('.fp-entry').forEach(x=>x.remove());return}const host=document.querySelector('[data-figure-tools-slot]')||document.querySelector('.figure-source-hub>header');if(host&&!host.querySelector('[data-figure-preflight]')){const b=document.createElement('button');b.className='button small fp-entry';b.dataset.figurePreflight='';b.dataset.noI18n='';b.textContent=t('title');host.append(b)}}
document.addEventListener('click',ev=>{if(ev.target.closest('[data-figure-preflight]'))open()});
window.addEventListener('oryvia-language-changed',()=>{document.querySelectorAll('.fp-entry').forEach(b=>b.textContent=t('title'));paint();mount()});
document.addEventListener('oryvia-figure-welcome-rendered',mount);
new MutationObserver(records=>{if(records.some(r=>[...r.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('[data-figure-preflight]')||n.querySelector?.('[data-figure-preflight]')))))mount()}).observe(document.getElementById('app')||document.body,{childList:true,subtree:true});
const originalRender=window.render;if(typeof originalRender==='function')window.render=function(){const result=originalRender.apply(this,arguments);mount();return result};
window.OryviaFigurePreflight={open,close,load,loadURL,svgDetails,pngDetails,metrics,report,state,mount};mount();
})();
