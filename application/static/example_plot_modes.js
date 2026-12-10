/* Alternate views of the same saved observations. No fitting or selection. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 effectAxis:['效应（性状原单位）','效應（性狀原單位）','Effect (trait units)','Effet (unité du caractère)','Efecto (unidades del carácter)','Efektua (ezaugarriaren unitateak)','Efecte (unitats del caràcter)'],
 rawAxis:['原始效应（性状原单位）','原始效應（性狀原單位）','Original effect (trait units)','Effet initial (unité du caractère)','Efecto original (unidades del carácter)','Jatorrizko efektua (ezaugarriaren unitateak)','Efecte original (unitats del caràcter)'],
 expectedP:['期望 −log₁₀ P','期望 −log₁₀ P','Expected −log₁₀ P','−log₁₀ P attendu','−log₁₀ P esperado','Espero den −log₁₀ P','−log₁₀ P esperat'],
 observedP:['观测 −log₁₀ P','觀測 −log₁₀ P','Observed −log₁₀ P','−log₁₀ P observé','−log₁₀ P observado','Behatutako −log₁₀ P','−log₁₀ P observat'],
 simulatedChr:['染色体（模拟）','染色體（模擬）','Chromosome (simulated)','Chromosome (simulé)','Cromosoma (simulado)','Kromosoma (simulatua)','Cromosoma (simulat)'],
 qqFull:['全部位点','全部基因座','All loci','Tous les locus','Todos los loci','Locus guztiak','Tots els loci'],
 qqDetail:['参考带局部放大','參考帶局部放大','Reference range detail','Détail de la bande de référence','Detalle de la banda de referencia','Erreferentzia-tartearen xehetasuna','Detall de la banda de referència'],
 forest:['效应区间','效應區間','Effect intervals','Intervalles des effets','Intervalos de efecto','Efektuen tarteak','Intervals dels efectes'],
 shrinkage:['收缩前后','收縮前後','Before and after shrinkage','Avant et après régularisation','Antes y después de la contracción','Uzkurketaren aurretik eta ondoren','Abans i després de la contracció'],
 manhattan:['曼哈顿图','曼哈頓圖','Manhattan','Manhattan','Manhattan','Manhattan','Manhattan'],
 volcano:['效应与关联','效應與關聯','Effect and association','Effet et association','Efecto y asociación','Efektua eta asoziazinoa','Efecte i associació'],
 qq:['QQ 图','QQ 圖','quantile–quantile (QQ) plot','Diagramme QQ','Gráfico QQ','kuantil-kuantil (QQ) grafikoa','Gràfic QQ'],
 heatmap:['相关矩阵','相關矩陣','Correlation matrix','Matrice de corrélation','Matriz de correlación','Korrelazino-matrizea','Matriu de correlació'],
 network:['性状关系','性狀關係','Trait relationships','Relations entre caractères','Relaciones entre caracteres','Ezaugarrien arteko erlazinoak','Relacions entre caràcters'],
 view:['图形视图','圖形檢視','Plot view','Vue graphique','Vista gráfica','Grafikoaren ikuspegia','Vista gràfica'],
 viewHint:['同一组数据，不同观察角度','同一組資料，不同觀察角度','One dataset, complementary views','Un jeu de données, plusieurs perspectives','Un conjunto de datos, varias perspectivas','Datu-multzo bat, hainbat ikuspegi','Un conjunt de dades, perspectives complementàries'],
 networkNote:['线宽表示相关强度；所有性状对均保留。','線寬表示相關強度；保留所有性狀對。','Edge width encodes absolute correlation; all trait pairs are retained.','L’épaisseur représente la corrélation absolue ; toutes les paires sont conservées.','El grosor representa la correlación absoluta; se conservan todos los pares.','Lodierak korrelazino absolutua adierazoten dau; bikote guztiak mantentzen dira.','El gruix representa la correlació absoluta; es conserven totes les parelles.'],
 shiftNote:['空心点为原始估计，实心点为后验均值。','空心點為原始估計，實心點為後驗均值。','Open markers show original estimates; filled markers show posterior means.','Points vides : estimations initiales ; points pleins : moyennes a posteriori.','Puntos vacíos: estimaciones originales; llenos: medias posteriores.','Puntu hutsak: jatorrizko estimazinoak; beteak: batezbesteko posteriorrak.','Punts buits: estimacions originals; plens: mitjanes posteriors.'],
 pNote:['横轴为原模型效应，纵轴为原模型关联统计量。','橫軸為原模型效應，縱軸為原模型關聯統計量。','The axes use the original model effect and association statistic.','Les axes présentent l’effet et la statistique d’association du modèle initial.','Los ejes muestran el efecto y la estadística de asociación del modelo original.','Ardatzek jatorrizko ereduaren efektua eta asoziazio-estatistikoa erakusten dabe.','Els eixos mostren l’efecte i l’estadístic d’associació del model original.'],
 gallery:['图形工作室','圖形工作室','Figure studio','Atelier graphique','Estudio de figuras','Irudien lantegia','Estudi de figures'],
 downloadView:['下载当前矢量图','下載目前向量圖','Download current SVG','Télécharger le SVG affiché','Descargar SVG actual','Deskargau uneko SVG','Descarrega l’SVG actual'],
 rawLegend:['原模型估计','原模型估計','Original estimate','Estimation initiale','Estimación original','Jatorrizko estimazinoa','Estimació original'],
 posteriorLegend:['后验均值','後驗均值','Posterior mean','Moyenne a posteriori','Media posterior','Batezbesteko posteriorra','Mitjana posterior'],
 intervalLegend:['90% 可信区间','90% 可信區間','90% credible interval','Intervalle de crédibilité à 90 %','Intervalo de credibilidad del 90 %','% 90eko sinesgarritasun-tartea','Interval de credibilitat del 90 %'],
 selectedLegend:['当前选择','目前選擇','Selected record','Observation sélectionnée','Registro seleccionado','Hautatutako erregistroa','Registre seleccionat'],
 positiveLegend:['正向','正向','Positive','Positive','Positiva','Positiboa','Positiva'],
 negativeLegend:['负向','負向','Negative','Négative','Negativa','Negatiboa','Negativa'],
 referenceLegend:['95% 逐点参考带','95% 逐點參考帶','95% pointwise reference band','Bande de référence ponctuelle à 95 %','Banda de referencia puntual del 95 %','% 95eko puntuz puntuko erreferentzia-bandea','Banda de referència puntual del 95 %'],
 qqNote:['参考带使用已保存的独立均匀零假设分位数，未按 LD 校准。点击任一点查看对应位点。','參考帶使用已儲存的獨立均勻虛無假設分位數，未按 LD 校準。點擊任一點查看對應基因座。','The reference band uses saved pointwise quantiles under an independent uniform null; it is not LD-adjusted. Select a point to inspect its locus.','La bande utilise les quantiles ponctuels enregistrés sous une loi uniforme indépendante ; elle n’est pas ajustée au LD. Sélectionnez un point pour examiner son locus.','La banda usa cuantiles puntuales guardados bajo una hipótesis nula uniforme independiente; no está ajustada por LD. Seleccione un punto para consultar su locus.','Bandeak hipotesi nulu uniforme independente baten gordetako kuantil puntualak darabilz; ez dago LDra doituta. Hautatu puntu bat haren locusa ikusteko.','La banda utilitza quantils puntuals desats sota una hipòtesi nul·la uniforme independent; no està ajustada pel LD. Seleccioneu un punt per consultar-ne el locus.'],
 larger:['放大','放大','Enlarge','Agrandir','Ampliar','Handitu','Amplia'],
 standardError:['原模型标准误','原模型標準誤','Original standard error','Erreur-type initiale','Error estándar original','Jatorrizko errore estandarra','Error estàndard original']
};
const t=k=>words[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))],esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const modes={effects:['forest','shrinkage'],association:['manhattan','volcano','qq'],traits:['heatmap','network']};
const n=(v,d=2)=>OryviaNumbers.format(v,{fixed:d,digits:2});
const text=(x,y,s,opts='')=>`<text x="${x}" y="${y}" ${opts}>${esc(s)}</text>`;
const size=()=>({compact:matchMedia('(max-width:760px)').matches,W:matchMedia('(max-width:760px)').matches?380:760});
function frame(body,title,W,H){return `<svg class="example-svg example-mode-svg" data-example-responsive viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(title)}"><title>${esc(title)}</title>${body}</svg>`}
function ticks(lo,hi,count=4){const raw=(hi-lo)/count||1,unit=10**Math.floor(Math.log10(raw)),f=raw/unit,step=(f>=5?5:f>=2?2:f>=1?1:.5)*unit,out=[];for(let i=Math.ceil(lo/step);i<=Math.floor(hi/step)+1e-9;i++)out.push(Number((i*step).toPrecision(12)));return out}
function top(v){const raw=v/4||1,unit=10**Math.floor(Math.log10(raw)),f=raw/unit,step=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*unit;return Math.ceil(v/step)*step}
function axes(W,H,xmin,xmax,ymax,xlabel,ylabel,customX=false,equalUnits=false){
 const margin=57,edge=W-19,base=H-58,ceiling=30;
 const side=Math.min(edge-margin,base-ceiling),left=equalUnits?(margin+edge-side)/2:margin,right=equalUnits?left+side:edge,bottom=base,upper=equalUnits?bottom-side:ceiling;
 const x=v=>left+(v-xmin)/(xmax-xmin||1)*(right-left),y=v=>bottom-v/ymax*(bottom-upper);let body='';for(const v of ticks(0,ymax)){body+=`<path d="M${left} ${y(v)}H${right}" class="example-grid"/>`+text(left-10,y(v)+4,n(v),'text-anchor="end" class="example-tick"')}if(!customX)for(const v of ticks(xmin,xmax))body+=text(x(v),bottom+24,n(v),'text-anchor="middle" class="example-tick"');body+=`<path d="M${left} ${bottom}H${right}" class="example-axis"/>`+text((left+right)/2,H-12,xlabel,'text-anchor="middle" class="example-axis-title"')+text(left-42,(bottom+upper)/2,ylabel,`text-anchor="middle" class="example-axis-title" transform="rotate(-90 ${left-42} ${(bottom+upper)/2})"`);return {x,y,body,left,right,bottom,upper}}
function selectedLabel(x,y,label,W){const lx=Math.max(104,Math.min(W-65,x)),ly=Math.max(14,y-19);return `<g class="example-selected-label" aria-hidden="true"><rect x="${lx-37}" y="${ly-14}" width="74" height="22" rx="4"/>${text(lx,ly+1,label,'text-anchor="middle"')}</g>`}
function locus(r,i,x,y,selected,color,keyboard=true){return `<circle class="example-locus${selected?' is-selected':''}" data-example-point="${i}" role="button" tabindex="${selected&&keyboard?0:-1}" aria-pressed="${selected}" aria-label="${esc(r.marker+', P '+r.p)}" cx="${x}" cy="${y}" r="${selected?5.5:3}" fill="${selected?'#a96535':color}" opacity="${selected?1:.76}"/>`}
function effectView(mode,state,W,compact){const rows=state.data.effects,showRaw=mode==='shrinkage'||state.raw,values=rows.flatMap(r=>mode==='forest'?[r.q05,r.q95,...(showRaw?[r.beta]:[])]:[r.beta,r.mean]),low=Math.min(0,...values),high=Math.max(...values),pad=(high-low||1)*.08,lo=low-pad,hi=high+pad,left=compact?91:127,right=W-24,x=v=>left+(v-lo)/(hi-lo)*(right-left),H=426;let b='';for(const v of ticks(lo,hi,compact?3:5))b+=`<path d="M${x(v)} 18V365" class="example-grid"/>`+text(x(v),390,n(v),'text-anchor="middle" class="example-tick"');b+=`<path d="M${x(0)} 18V365" class="example-zero"/>`;rows.forEach((r,i)=>{const y=40+i*48,sel=state.effect===i;b+=`<g class="example-observation ${sel?'is-selected':''}" role="button" tabindex="${sel?0:-1}" aria-pressed="${sel}" data-example-effect="${i}" aria-label="${esc(r.hap+', posterior mean '+r.mean+', 90% credible interval '+r.q05+' to '+r.q95)}"><rect x="2" y="${y-21}" width="${W-4}" height="42" rx="4" class="example-row-bg"/>`+text(left-13,y+4,r.hap,'text-anchor="end" class="example-row-label"');if(mode==='forest')b+=`<path d="M${x(r.q05)} ${y}H${x(r.q95)}" class="example-interval"/><path d="M${x(r.q05)} ${y-4}v8M${x(r.q95)} ${y-4}v8" class="example-cap"/>`;if(showRaw)b+=`<path d="M${x(r.beta)} ${y}H${x(r.mean)}" class="example-shrink"/><circle cx="${x(r.beta)}" cy="${y}" r="5" class="example-raw"/>`;b+=`<circle cx="${x(r.mean)}" cy="${y}" r="5" class="example-estimate"/></g>`});return frame(b+text((left+right)/2,H-8,t('effectAxis'),'text-anchor="middle" class="example-axis-title"'),t(mode),W,H)}
function associationView(mode,state,W){const rows=state.data.association,H=420,maxY=top(Math.max(...rows.map(r=>r.neg_log10_p))*1.04),limit=Math.max(...rows.map(r=>Math.abs(r.beta)))*1.12||1,xmax=mode==='manhattan'?Math.max(...rows.map(r=>r.x)):limit,a=axes(W,H,mode==='volcano'?-limit:0,xmax,maxY,mode==='volcano'?t('rawAxis'):t('simulatedChr'),'−log₁₀ P',mode==='manhattan');let b=a.body,points=[];
 if(mode==='manhattan'){const chrs=[...new Set(rows.map(r=>r.chr))];chrs.forEach((chr,k)=>{const group=rows.filter(r=>r.chr===chr);b+=text(a.x((group[0].x+group.at(-1).x)/2),a.bottom+24,chr,'text-anchor="middle" class="example-tick"')});points=rows.map((r,i)=>({r,i,x:a.x(r.x),y:a.y(r.neg_log10_p),color:chrs.indexOf(r.chr)%2?'#a6b8a5':'#347866'}))}
 if(mode==='volcano'){b+=`<path d="M${a.x(0)} ${a.upper}V${a.bottom}" class="example-zero"/>`;points=rows.map((r,i)=>({r,i,x:a.x(r.beta),y:a.y(r.neg_log10_p),color:r.beta>=0?'#347866':'#7d91ac'}))}
 points.filter(p=>p.i!==state.point).forEach(p=>b+=locus(p.r,p.i,p.x,p.y,false,p.color));const p=points.find(p=>p.i===state.point);if(p)b+=`<circle cx="${p.x}" cy="${p.y}" r="10" class="example-selected-halo"/>`+locus(p.r,p.i,p.x,p.y,true,p.color)+selectedLabel(p.x,p.y,p.r.marker,W);return frame(b,t(mode),W,H)}
const color=v=>{const from=[247,247,240],to=v>=0?[38,105,83]:[178,94,56],w=Math.abs(v);return `rgb(${from.map((a,k)=>Math.round(a+(to[k]-a)*w)).join(',')})`};
function qqView(state,W,compact){
 const source=state.data.association,byID=new Map(source.map((r,i)=>[r.marker,i]));
 const q=state.data.qq.filter(r=>byID.has(r.marker)&&Number.isFinite(r.expected)&&Number.isFinite(r.observed));
 if(!q.length)return frame('',t('qq'),W,320);
 const bands=q.every(r=>Number.isFinite(r.lower)&&Number.isFinite(r.upper));
 const reference=top(Math.max(...q.map(r=>Math.max(r.expected,bands?r.upper:0)))*1.04||1);
 const full=top(Math.max(reference,...q.map(r=>r.observed))*1.04);
 const detail=full>2*reference,panels=detail?[full,reference]:[full];
 const panelW=detail&&!compact?W/2:W,panelH=compact?350:390;
 const parts=panels.map((lim,k)=>{
  const a=axes(panelW,panelH,0,lim,lim,t('expectedP'),t('observedP'),false,true);
  const visible=q.filter(r=>Math.max(r.expected,r.observed)<=lim);
  let b=a.body;
  if(bands){
   const points=[...q.map(r=>[a.x(r.expected),a.y(r.upper)]),...q.slice().reverse().map(r=>[a.x(r.expected),a.y(r.lower)])];
   b+='<polygon class="example-reference-band" points="'+points.map(p=>p.join(',')).join(' ')+'"/>';
  }
  b+=`<path d="M${a.x(0)} ${a.y(0)}L${a.x(lim)} ${a.y(lim)}" class="example-reference-line"/>`;
  const selected=q.find(r=>byID.get(r.marker)===state.point);
  for(const r of visible){
   const i=byID.get(r.marker);if(i!==state.point)b+=locus(source[i],i,a.x(r.expected),a.y(r.observed),false,'#347866');
  }
  if(visible.includes(selected)){
   const x=a.x(selected.expected),y=a.y(selected.observed);
   b+=`<circle cx="${x}" cy="${y}" r="10" class="example-selected-halo"/>`+locus(source[state.point],state.point,x,y,true,'#347866',k===0)+selectedLabel(x,y,selected.marker,panelW);
  }
  const title=t(k?'qqDetail':'qqFull')+' · '+visible.length+' / '+q.length;
  return `<g data-qq-panel="${k?'detail':'all'}" transform="translate(${compact?0:k*panelW} ${compact?k*panelH:0})">`+text(a.left,16,title,'class="example-tick"')+b+'</g>';
 });
 return frame(parts.join(''),t('qq'),W,panelH*(compact?panels.length:1));
}
function heatmap(state,W,compact){const d=state.data.traits,left=compact?68:113,cell=compact?71:120,topY=45,H=topY+cell*4+72,offset=(W-left-cell*4)/2;let b='';d.ids.forEach((id,i)=>{b+=text(left+offset+(i+.5)*cell,29,id,'text-anchor="middle" class="example-trait-label"')+text(left+offset-12,topY+(i+.5)*cell+4,id,'text-anchor="end" class="example-trait-label"');d.ids.forEach((other,j)=>{const v=d.correlation[i][j],sel=state.pair[0]===i&&state.pair[1]===j;b+=`<g class="example-correlation" role="button" tabindex="${sel?0:-1}" aria-pressed="${sel}" data-example-pair="${i},${j}" aria-label="${esc(id+' / '+other+', r '+v)}"><rect x="${left+offset+j*cell}" y="${topY+i*cell}" width="${cell-3}" height="${cell-3}" rx="3" fill="${color(v)}" stroke="${sel?'#a96535':'none'}" stroke-width="3"/>`+text(left+offset+(j+.5)*cell-1.5,topY+(i+.5)*cell+4,n(v,Math.abs(v)<.1?3:2),`text-anchor="middle" class="example-cell-value" style="fill:${Math.abs(v)>.65?'white':'var(--color-text-soft)'}"`)+'</g>'})});const barW=compact?190:260,barX=(W-barW)/2+15,barY=H-43;for(let i=0;i<80;i++)b+=`<rect x="${barX+i*barW/80}" y="${barY}" width="${barW/80+.3}" height="8" fill="${color(-1+2*i/79)}"/>`;b+=text(barX-10,barY+8,'−1','text-anchor="end" class="example-tick"')+text(barX+barW+10,barY+8,'1','class="example-tick"')+text(barX+barW/2,H-9,'Pearson r','text-anchor="middle" class="example-axis-title"');return frame(b,t('heatmap'),W,H)}
function network(state,W,compact){const d=state.data.traits,H=420,margin=compact?79:175,points=[[margin,85],[W-margin,85],[W-margin,309],[margin,309]],pairs=[];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)pairs.push([i,j]);const selected=(i,j)=>state.pair.includes(i)&&state.pair.includes(j);pairs.sort((a,b)=>Number(selected(...a))-Number(selected(...b)));let b='';pairs.forEach(([i,j])=>{const p=points[i],q=points[j],v=d.correlation[i][j],sel=selected(i,j);b+=`<g role="button" tabindex="${sel?0:-1}" data-example-pair="${i},${j}" aria-pressed="${sel}" class="example-correlation" aria-label="${esc(d.ids[i]+' / '+d.ids[j]+': '+v)}"><path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="${v>=0?'#347866':'#b56a45'}" stroke-width="${1.4+Math.abs(v)*9}" opacity="${sel?1:.38}"/><path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="transparent" stroke-width="24"/></g>`});points.forEach((p,i)=>{const sel=state.pair.includes(i);b+=`<circle cx="${p[0]}" cy="${p[1]}" r="${compact?35:42}" fill="${sel?'#eff4eb':'#fafbf7'}" stroke="${sel?'#4a7960':'#bbcabe'}" stroke-width="${sel?1.8:1}"/>`+text(p[0],p[1]+5,d.ids[i],'text-anchor="middle" class="example-network-label"')});const [i,j]=state.pair;b+=`<g class="example-network-readout"><rect x="${W/2-83}" y="182" width="166" height="34" rx="6"/>`+text(W/2,204,`r = ${n(d.correlation[i][j],3)}`,'text-anchor="middle"')+'</g>';return frame(b,t('network'),W,H)}
function draw(mode,state){if(!state.data)return null;const {W,compact}=size();if(['forest','shrinkage'].includes(mode))return effectView(mode,state,W,compact);if(mode==='qq')return qqView(state,W,compact);if(['manhattan','volcano'].includes(mode))return associationView(mode,state,W);if(mode==='heatmap')return heatmap(state,W,compact);if(mode==='network')return network(state,W,compact);return null}
function legend(mode,state){let entries=mode==='forest'?[['interval','intervalLegend'],['dot','posteriorLegend'],...(state.raw?[['open','rawLegend']]:[])]:mode==='shrinkage'?[['open','rawLegend'],['dot','posteriorLegend']]:mode==='qq'?[['band','referenceLegend'],['line','y = x']]:['network','volcano'].includes(mode)?[['positive','positiveLegend'],[mode==='volcano'?'negative-blue':'negative','negativeLegend']]:[];if(!['heatmap','network'].includes(mode))entries.push(['selected','selectedLegend']);return entries.length?`<div class="example-legend">${entries.map(([cls,key])=>`<span><i class="example-key ${cls}" aria-hidden="true"></i>${esc(t(key)||key)}</span>`).join('')}</div>`:''}
function note(mode){return t({network:'networkNote',shrinkage:'shiftNote',volcano:'pNote',qq:'qqNote'}[mode])||''}
window.OryviaExampleModes={modes,t,draw,note,legend};
})();
