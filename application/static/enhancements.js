'use strict';
MODULES.push(
 {id:'carriers',title:'定位携带材料',desc:'回到每个候选对应的材料ID、携带状态、可用表型与亚群分布，生成后续核验清单。',req:'核心矩阵',icon:'⌁'},
 {id:'tradeoff',title:'标注有利与不利响应',desc:'按所声明的表型方向，标出同一模式在哪些条件下有利、在哪些条件下相反。',req:'至少2个表型',multi:true,icon:'⇄'},
 {id:'annotation',title:'对照已有注释',desc:'逐个Hap核对所上传参考中的OG、基因与标签，并列出尚未注释的候选。',req:'Hap–OG 注释',key:'has_annotation',icon:'◈'},
 {id:'subgroup_signal',title:'分解亚群响应形状',desc:'对亚群均值进行标准化与双中心化，查看主要分量，以及不同收缩幅度下保留的响应。',req:'亚群 + 至少2个表型',key:'has_groups',multi:true,icon:'≋'}
);
readyModule=m=>(!m.key||!!S.preview?.[m.key])&&(!m.multi||(S.preview?.traits||0)>=2);
const labels={association:'单倍型关联',stability:'材料稳定性',subgroup:'材料亚群',og:'按直系同源群查看单倍型效应',response:'低维响应结构',coverage:'多表型响应',carriers:'携带材料',tradeoff:'有利与不利响应',annotation:'参考注释',subgroup_signal:'亚群响应分解'};
const colLabels={hap:'单倍型',trait:'表型 / 条件',pattern:'携带模式',og:'OG',og_id:'OG',gene_id:'基因注释',members:'成员',group:'亚群',n:'材料数',sample_id:'材料编号',carrier_n:'携带材料数',noncarrier_n:'非携带材料数',mean:'均值',sample_sd:'组内标准差',benefit_mean:'有利效应',status:'状态',summary:'汇总表',pairwise:'亚群间比较',trait_details:'各条件方向',material_records:'材料明细',component_summary:'分量汇总',components:'分量',raw_means:'原始均值',group_a:'亚群A',group_b:'亚群B',mean_a_minus_b:'均值差 A−B',reference_label:'参考标签',energy_fraction:'解释能量比例',singular_value:'奇异值',component:'分量',scope:'解读范围',attribution:'归属',annotation_status:'注释状态',best_hap_by_mean:'效应最大的Hap',best_benefit_mean:'最高有利效应',hap_count:'Hap数',pattern_count:'携带模式数',positive_credible_lower_n:'正可信下界条件数',expected_trait_count_exceeding_delta:'超过阈值的期望条件数',direction_tradeoff_observed:'是否有方向差异',supported_favorable_traits:'有利方向条件',supported_unfavorable_traits:'相反方向条件'};
function pretty(k){return colLabels[k]||k}
function formatModuleNumber(value){return Number.isInteger(value)?value:f(value,5)}
genericRows=(rows,limit=100)=>{if(!rows.length)return '<p class="helper">本模块没有符合条件的记录。</p>';const cols=[...new Set(rows.flatMap(r=>Object.keys(r)))];return `<p class="helper" style="margin-bottom:12px">共 ${rows.length} 条 · 预览前 ${Math.min(limit,rows.length)} 条</p><div class="table-wrap"><table><thead><tr>${cols.map(c=>`<th title="${esc(c)}">${esc(pretty(c))}</th>`).join('')}</tr></thead><tbody>${rows.slice(0,limit).map(r=>`<tr>${cols.map(c=>resultCell(r,c,formatModuleNumber)).join('')}</tr>`).join('')}</tbody></table></div>`};
function tabularOutputs(value,path=''){
 const found=[];if(Array.isArray(value)&&(!value.length||typeof value[0]==='object'&&!Array.isArray(value[0])))found.push({key:path||'summary',rows:value});
 else if(value&&typeof value==='object'&&!Array.isArray(value))for(const[k,v]of Object.entries(value))found.push(...tabularOutputs(v,path?path+'.'+k:k));return found;
}
const subgroupChartText={
 'zh-Hans':['亚群均值与组内波动','点为亚群均值，横线为均值 ± 1 个组内样本标准差（SD）。SD 缺失时仅显示均值。','响应分量的能量分布','分量'],
 'zh-Hant':['亞群均值與組內波動','點為亞群均值，橫線為均值 ± 1 個組內樣本標準差（SD）。SD 缺失時僅顯示均值。','反應分量的能量分布','分量'],
 en:['Subgroup means and within-group variation','Points show subgroup means. Lines span one sample standard deviation (SD) on either side. A mean appears alone when SD is unavailable.','Energy by response component','Component'],
 fr:['Moyennes et variabilité au sein des sous-groupes','Les points indiquent les moyennes. Les lignes couvrent un écart-type (SD) de chaque côté. La moyenne apparaît seule si le SD manque.','Énergie des composantes de réponse','Composante'],
 es:['Medias de subgrupo y variación interna','Los puntos indican las medias. Las líneas abarcan una desviación estándar muestral (SD) a cada lado. Si falta la SD, aparece solo la media.','Energía por componente de respuesta','Componente'],
 'eu-BI':['Azpitaldeen batezbestekoak eta barne-aldakortasuna','Puntuek azpitaldeen batezbestekoak erakusten dabez. Marrek laginaren desbideratze estandar bat (SD) hartzen dabe alde banatan. SD falta bada, batezbestekoa bakarrik agertzen da.','Energia erantzun-osagaika','Osagaia'],
 ca:['Mitjanes dels subgrups i variació interna','Els punts representen les mitjanes. Les línies abasten una desviació estàndard mostral (SD) a cada costat. Si falta la SD, només apareix la mitjana.','Energia per component de resposta','Component']
};
const subgroupLabels=()=>subgroupChartText[window.OryviaI18n?.locale]||subgroupChartText['zh-Hans'];
function subgroupPlot(value){
 const rows=(value.summary||[]).filter(r=>OryviaNumbers.value(r.mean)!==null);
 if(!rows.length)return '';
 const traits=[...new Set(rows.map(r=>r.trait))],t=traits.includes(S.trait)?S.trait:traits[0];
 const rs=rows.filter(r=>r.trait===t).map(r=>{
   const mean=OryviaNumbers.value(r.mean),s=OryviaNumbers.value(r.sample_sd);
   const sd=s!==null&&s>=0&&Number.isFinite(mean-s)&&Number.isFinite(mean+s)?s:null;
   return {...r,mean,sd};
 });
 const lo=Math.min(...rs.map(r=>r.sd===null?r.mean:r.mean-r.sd)),hi=Math.max(...rs.map(r=>r.sd===null?r.mean:r.mean+r.sd));
 const factor=Math.max(Math.abs(lo),Math.abs(hi))||1;
 const x=v=>hi===lo?452.5:170+565*((v/factor-lo/factor)/(hi/factor-lo/factor)),height=90+rs.length*56;
 const marks=rs.map((r,i)=>{
   const y=35+i*56,spread=r.sd===null?'':`<line data-group-sd x1="${x(r.mean-r.sd)}" x2="${x(r.mean+r.sd)}" y1="${y}" y2="${y}" stroke="#a8c3b2" stroke-width="8" stroke-linecap="round"/>`;
   const label=r.sd===null?`${f(r.mean)} · SD —`:`${f(r.mean)} ± ${f(r.sd)}`;
   return `<text x="15" y="${y+4}">${esc(r.group)} · n=${esc(r.n)}</text>${spread}<circle data-group-mean cx="${x(r.mean)}" cy="${y}" r="6" fill="#286750"/><text x="${x(r.mean)}" y="${y+23}" text-anchor="middle">${label}</text>`;
 }).join('');
 const labels=subgroupLabels(),axisY=height-58;
 const units=[...new Set(rs.map(r=>r.trait_unit||r.phenotype_unit||r.unit||S.result?.config?.effect_pipeline?.trait_metadata?.[t]?.unit).filter(Boolean))];
 const unit=units.length===1?' ('+units[0]+')':'';
 const scaledLow=lo/factor,scaledHigh=hi/factor;
 const ticks=(lo===hi?[.5]:[0,.25,.5,.75,1]).map(q=>{
   const pos=170+565*q,v=q===0?lo:q===1?hi:((1-q)*scaledLow+q*scaledHigh)*factor;
   return `<path d="M${pos} ${axisY}v5" stroke="#55625c"/><text x="${pos}" y="${axisY+19}" text-anchor="middle">${esc(f(v,3))}</text>`;
 }).join('');
 const axis=`<path d="M170 ${axisY}H735" stroke="#55625c"/>${ticks}<text x="452.5" y="${axisY+42}" text-anchor="middle">${esc(t+unit)}</text>`;
 return `<h3 class="module-chart-title" data-no-i18n>${esc(t)} · ${labels[0]}</h3><svg class="module-chart" viewBox="0 0 820 ${height}" role="img" aria-label="${labels[0]}" data-no-i18n><title>${esc(t)} · ${labels[0]}</title><desc>${labels[1]}</desc>${marks}${axis}</svg><p class="helper" data-no-i18n>${labels[1]}</p>`;
}
function energyPlot(value){
 const energy=value.energy_fraction||value.component_summary?.map(r=>r.energy_fraction)||value.components?.map(r=>r.energy_fraction);
 if(!Array.isArray(energy)||!energy.length)return '';
 const labels=subgroupLabels();
 const bars=energy.slice(0,12).map((fraction,i)=>{
   const share=OryviaNumbers.value(fraction),measured=share!==null&&share>=0&&share<=1;
   const bar=measured?`<i style="width:${share*100}%"></i>`:'';
   return `<div><span>${labels[3]} ${i+1}</span><div>${bar}</div><b>${measured?f(share*100,1)+'%':'—'}</b></div>`;
 }).join('');
 return `<h3 class="module-chart-title" data-no-i18n>${labels[2]} · %${energy.length>12?` (1–12 / ${energy.length})`:''}</h3><div class="energy-bars" data-no-i18n>${bars}</div>`;
}
const signalPathTexts = {
 'zh-Hans':['收缩路径','移动滑块，比较不同收缩强度下的亚群与性状响应。','保留的交互能量','有效秩','亚群','固定色标','缺值','各性状先除以其观测样本标准差，色标表示双中心后的交互响应（无量纲）。','双中心交互响应沿用可比性状的原始单位。','来源记录未注明响应单位。','阈值 / 最大奇异值','没有有限的参照值'],
 'zh-Hant':['收縮路徑','移動滑桿，比較不同收縮強度下的亞群與性狀反應。','保留的交互能量','有效秩','亞群','固定色標','缺值','各性狀先除以其觀測樣本標準差，色標表示雙中心後的交互反應（無量綱）。','雙中心交互反應沿用可比性狀的原始單位。','來源紀錄未註明反應單位。','閾值 / 最大奇異值','沒有有限的參照值'],
 en:['Shrinkage path','Move the slider to compare subgroup–trait responses across shrinkage levels.','Interaction energy retained','Effective rank','Subgroup','Fixed colour scale','Missing','Each trait is scaled by its observed sample SD. Colour shows the double-centred interaction (dimensionless).','The double-centred interaction is expressed in the original units of the commensurate traits.','Response units were not recorded.','Threshold / largest singular value','No finite reference value'],
 fr:['Trajectoire de rétrécissement','Déplacer le curseur pour comparer les interactions entre sous-groupes et caractères.','Énergie d’interaction conservée','Rang effectif','Sous-groupe','Échelle de couleur fixe','Manquant','Chaque caractère est divisé par son écart-type observé. La couleur indique l’interaction doublement centrée (sans dimension).','L’interaction doublement centrée conserve les unités d’origine des caractères commensurables.','Unité de réponse non renseignée.','Seuil / valeur singulière maximale','Aucune valeur de référence finie'],
 es:['Trayectoria de contracción','Mueva el control para comparar la respuesta de cada subgrupo y rasgo con distintos grados de contracción.','Energía de interacción retenida','Rango efectivo','Subgrupo','Escala de color fija','Ausente','Cada rasgo se divide por su desviación estándar muestral. El color representa la interacción con doble centrado (adimensional).','La interacción con doble centrado conserva las unidades originales de los rasgos conmensurables.','No se registró la unidad de respuesta.','Umbral / valor singular máximo','Sin valor de referencia finito'],
 'eu-BI':['Uzkurdura-ibilbidea','Mugitu graduatzailea azpitaldeen eta ezaugarrien erantzunak alderatzeko.','Atxikitako interakzio-energia','Hein eraginkorra','Azpitaldea','Kolore-eskala finkoa','Falta da','Ezaugarri bakoitza behatutako laginaren desbideratze estandarraz zatitzen da. Koloreak zentratze bikoitzeko interakzioa adierazten du (dimentsiorik gabe).','Zentratze bikoitzeko interakzioak ezaugarri konparagarrien jatorrizko unitateak gordetzen ditu.','Ez da erantzunaren unitaterik jaso.','Atalasea / balio singular handiena','Ez dago erreferentzia-balio finiturik'],
 ca:['Trajectòria de contracció','Moveu el control per comparar les respostes dels subgrups i els caràcters.','Energia d’interacció conservada','Rang efectiu','Subgrup','Escala de color fixa','Absent','Cada caràcter es divideix per la desviació estàndard mostral. El color representa la interacció amb doble centratge (adimensional).','La interacció amb doble centratge conserva les unitats originals dels caràcters commensurables.','No s’ha registrat la unitat de resposta.','Llindar / valor singular màxim','Cap valor de referència finit']
};
function signalPathText(){return signalPathTexts[window.OryviaI18n?.locale]||signalPathTexts['zh-Hans']}
function signalInteractive(value){
 if(!value.shrinkage_path?.length)return '';
 const [title,hint]=signalPathText();
 return `<div class="signal-control"><h3>${esc(title)}</h3><p class="helper">${esc(hint)}</p><input type="range" aria-label="${esc(title)}" id="signalLevel" min="0" max="${value.shrinkage_path.length-1}" step="1" value="${Math.min(S.signalLevel||0,value.shrinkage_path.length-1)}"><div id="signalReadout"></div></div>`;
}
function signalValueLabel(n,places=3){
 if(!Number.isFinite(n))return '—';
 if(n===0)return '0';
 const magnitude=Math.abs(n);
 return magnitude<.001||magnitude>=1e5?window.OryviaNumbers.scientific(n,3):f(n,places);
}
moduleTables=()=>{const outputs=S.result?.moduleOutputs||{},keys=Object.keys(outputs);if(!keys.length)return '';if(!keys.includes(S.moduleTable))S.moduleTable=keys[0];const value=outputs[S.moduleTable],tables=tabularOutputs(value);if(!tables.some(x=>x.key===S.moduleSubtable))S.moduleSubtable=tables[0]?.key;const selected=tables.find(x=>x.key===S.moduleSubtable);return `<section class="panel" id="biologicalModulePanel"><div class="panel-head"><div><h2>生物学模块结果</h2><p>${esc(MODULES.find(m=>m.id===S.moduleTable)?.desc||'保留模型输出与生物学解释。')}</p></div>${btn('导出完整模块','exportModule','small')}</div><div class="toolbar"><select id="moduleOutputSelect" aria-label="生物学模块">${keys.map(k=>opt(k,labels[k]||k,S.moduleTable)).join('')}</select>${tables.length?`<select id="moduleSubtableSelect" aria-label="模块子表">${tables.map(x=>opt(x.key,pretty(x.key),S.moduleSubtable)).join('')}</select><button class="button small" id="exportSubtable">导出当前表 ↓</button>`:''}</div><div class="panel-body">${S.moduleTable==='subgroup'?subgroupPlot(value):['response','subgroup_signal'].includes(S.moduleTable)?energyPlot(value):''}${S.moduleTable==='subgroup_signal'?signalInteractive(value):''}${selected?genericRows(selected.rows):'<p class="helper">矩阵与数值结构已生成，可在下方展开或下载完整模块。</p>'}<details style="margin-top:20px"><summary class="helper">完整矩阵、设置与解读范围</summary><pre>${esc(JSON.stringify(value,null,2))}</pre></details></div></section>`};

const baseFilteredRows=filteredRows;
filteredRows=()=>baseFilteredRows().filter(r=>(S.maxRisk==null||r.risk!==null&&r.risk<=S.maxRisk)&&(!S.requireLower||r.lower>0)&&(!S.requireStable||r.raw.loo_direction_stable===true));
const baseResultsView=resultsView;
resultsView=()=>{baseResultsView();if(!S.result)return;
 const target=$('.plot-grid');target.insertAdjacentHTML('beforebegin',`<section class="evidence-controls"><div><span class="eyebrow">LINKED EVIDENCE EXPLORER</span><h3>拖动阈值，联动查看候选。</h3><p>筛选同时作用于名单、散点与三维图；保留原始效应、名次及完整导出。</p></div><label>最高 P(B≤δ) <strong id="riskCapValue">${S.maxRisk==null?'不限':f(S.maxRisk,2)}</strong><input id="riskCap" type="range" min="0" max="1" step=".01" value="${S.maxRisk??1}"></label><div class="check-controls"><label><input id="requireLower" type="checkbox" ${S.requireLower?'checked':''}> 仅可信下界大于0</label><label><input id="requireStable" type="checkbox" ${S.requireStable?'checked':''}> 仅删除后方向稳定</label><button class="button small" id="resetEvidence">重置证据筛选</button></div></section>`);
 const isMash=S.result.methods?.bayes_backend==='mashr'||String(S.result.methods?.bayesian||'').includes('mash')||S.result.rows?.some(r=>r.model_posteriors);
 const path=$('.report-list');if(path){path.children[1].textContent='模型 → '+(isMash?'混合模型 / GLS → mashr 多条件后验':'调整关联 → 单性状自适应贝叶斯收缩');path.insertAdjacentHTML('beforeend',`<div>${isMash?(S.result?.pattern_rows?.some(row=>row.model_posteriors?.some(m=>m.model==='SUPPLIED_V'))?'当前使用逐效应误差相关矩阵；效应与区间来自实际 SUPPLIED_V 后验。':'主榜效应取 SIMPLE、EM 较小均值；区间显示两设置包络，点击候选分别查看。'):'当前使用单性状后验；点质量、均值与区间均保存在结果包。'}</div>`)}
 refreshSignal();
};
function refreshSignal(){
 const result=S.result?.moduleOutputs?.subgroup_signal, readout=$('#signalReadout');
 if(!readout||!result?.shrinkage_path?.length)return;
 const idx=Math.min(S.signalLevel||0,result.shrinkage_path.length-1), step=result.shrinkage_path[idx];
 const matrix=result.reconstructions?.[idx]?.interaction_matrix||[];
 let limit=null;
 for(const row of result.double_centered||[])for(const n of row||[])if(Number.isFinite(n))limit=Math.max(limit??0,Math.abs(n));
 const [, ,energy,rank,group,scaleLabel,missing,standardized,raw,unknown,threshold,noReference]=signalPathText();
 const unitMap=S.result?.config?.effect_pipeline?.trait_metadata||{};
 const units=result.traits.map(t=>unitMap[t]?.unit);
 let scaleNote=unknown;
 if(result.scale_mode==='standardized')scaleNote=standardized;
 if(result.scale_mode==='raw')scaleNote=raw+(units.length&&units.every(u=>u&&u===units[0])?' ('+units[0]+')':'');
 const missingFill='repeating-linear-gradient(135deg,#fff 0px,#fff 3px,#c6cec8 3px,#c6cec8 5px)';
 const color=n=>heatColor(n,limit||1);
 const swatch=(bg,label)=>`<span style="display:inline-flex;align-items:center;gap:.25rem"><i aria-hidden="true" style="display:inline-block;width:1rem;height:.8rem;border:1px solid var(--color-border-control);background:${bg}"></i>${esc(label)}</span>`;
 const stops=limit===null?[]:limit===0?[0]:[-limit,0,limit];
 const legend=stops.map(n=>swatch(color(n),(n>0?'+':'')+signalValueLabel(n))).join('');
 const rows=result.groups.map((g,i)=>{
   const cells=result.traits.map((t,j)=>{
     const n=matrix[i]?.[j];
     if(!Number.isFinite(n))return `<td data-signal-missing="true" title="${esc(missing)}" style="color:var(--color-text);background:${missingFill}">—</td>`;
     return `<td title="${n}" style="color:var(--color-text);background:${limit===null?'var(--color-surface)':color(n)}">${esc(signalValueLabel(n))}</td>`;
   }).join('');
   return `<tr><th scope="row">${esc(g)}</th>${cells}</tr>`;
 }).join('');
 const stat=(name,value)=>`<div style="background:#17352c"><span style="color:var(--color-text-on-accent)">${esc(name)}</span><strong style="color:var(--color-text-on-accent)">${value}</strong></div>`;
 const retained=Number.isFinite(step.interaction_energy_retained)?signalValueLabel(step.interaction_energy_retained*100,1)+'%':'—';
 readout.innerHTML=`<div class="nice-signal-grid">${stat(energy,retained)}${stat(rank+' / λ',signalValueLabel(step.effective_rank)+' <small>/ '+signalValueLabel(step.lambda_in_current_scale)+'</small>')}</div>
 <div data-signal-legend style="margin-top:1rem;display:flex;flex-wrap:wrap;align-items:center;gap:.45rem .9rem"><b>${esc(scaleLabel)}</b>${legend||esc(noReference)}${swatch(missingFill,missing)}</div>
 <p class="helper" data-signal-scale-note>${esc(scaleNote)}</p>
 <div class="table-wrap"><table class="signal-matrix"><thead><tr><th scope="col">${esc(group)}</th>${result.traits.map(t=>`<th scope="col">${esc(t)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
 <p class="helper" style="margin-top:.6rem">${esc(threshold)} = ${esc(signalValueLabel(step.threshold_fraction_of_max_singular_value,2))}</p>`;
}
const baseAtlasView=atlasView;
atlasView=()=>{baseAtlasView();refreshSignal()};
const baseScatterSVG=scatterSVG;
scatterSVG=(rows,trait)=>{
 const seen=new Map(),unique=[];
 for(const row of rows){
  if(row.pattern!==null&&row.pattern!==undefined&&row.pattern!==''){
   let patterns=seen.get(row.trait);if(!patterns){patterns=new Set();seen.set(row.trait,patterns);}
   if(patterns.has(row.pattern))continue;
   patterns.add(row.pattern);
  }
  unique.push(row);
 }
 return baseScatterSVG(unique,trait);
};

const baseMethodsView=methodsView;
methodsView=()=>{baseMethodsView();$('.method-banner').insertAdjacentHTML('afterend',`<details class="method-card" open><summary><div><span class="eyebrow">MULTIVARIATE BAYESIAN RECOVERY</span><h3>多条件共享结构与完整混合后验</h3></div></summary><div class="body"><p>多性状分析使用调整效应与标准误，在相关测量误差下由 mashr 学习条件间效应结构。共同 V 路线使用 SIMPLE 与 EM 两种残差相关设置；显式逐效应 V 路线只生成 SUPPLIED_V 后验。</p><div class="formula">β̂<sub>h</sub> | β<sub>h</sub> ∼ N<sub>r</sub>(β<sub>h</sub>, D<sub>h</sub> V<sub>h</sub> D<sub>h</sub>)<br>g(β) = ∑<sub>k</sub> π<sub>k</sub> N<sub>r</sub>(0, U<sub>k</sub>)</div><p>D为标准误对角矩阵。共同路线令所有 V<sub>h</sub>=V；逐效应路线采用用户明确提供的相关矩阵，其来源声明未经独立验证。U是效应先验的候选协方差，π由边际似然学习。原生重放核对已观测边际的后验均值、标准差和lfsr，只验证计算一致性。</p><div class="formula">共同 V：E<sub>h,t</sub> = min(E[B<sub>h,t</sub> | SIMPLE], E[B<sub>h,t</sub> | EM])<br>逐效应 V：E<sub>h,t</sub> = E[B<sub>h,t</sub> | SUPPLIED_V]</div><p>只有共同 V 的两设置路线使用较小的有利均值与区间包络来摘要设置敏感性。SUPPLIED_V 直接保留其单一后验均值、区间和方向概率；详情只提供实际保存的模型。材料删除分析仅在原运行已计算时可解读。</p><p class="reference"><a href="https://stephenslab.github.io/mashr/articles/intro_correlations.html" target="_blank" rel="noopener">mashr：相关测量误差与残差相关估计</a> · <a href="https://stephenslab.github.io/mashr/articles/intro_mash_dd.html" target="_blank" rel="noopener">mashr：数据驱动协方差学习</a></p></div></details>`)};

const baseComponentsFor=componentsFor;
const savedComponentModel=c=>c.model||c.Model||(c.id?.includes('::')?c.id.split('::').at(-1):'');
componentsFor=r=>{const available=(Array.isArray(S.result?.components)?S.result.components:[]).filter(c=>c.pattern===r.pattern&&c.trait===r.trait);if(available.length){const target=available.find(c=>savedComponentModel(c)===S.posteriorModel)||available[0];return target.weights.map((w,i)=>({w,mu:target.means[i],sd:target.sds[i]}))}return baseComponentsFor(r)};
const baseOpenRecord=openRecord;
openRecord=index=>{const r=S.normalized[index];if(!r)return;const cs=(Array.isArray(S.result?.components)?S.result.components:[]).filter(c=>c.pattern===r.pattern&&c.trait===r.trait),models=[...new Set(cs.map(savedComponentModel).filter(Boolean))];S.posteriorModel=models.includes(S.posteriorModel)?S.posteriorModel:(models[0]||null);baseOpenRecord(index);if(models.length){$('#posteriorChart').insertAdjacentHTML('beforebegin',models.length>1?`<div class="row" style="margin:15px 0"><label>后验设置 <select id="posteriorModel">${models.map(model=>`<option value="${esc(model)}" ${model===S.posteriorModel?'selected':''}>${esc(model)}</option>`).join('')}</select></label><span class="helper">分别查看实际保存的模型后验；设置摘要按原运行解释。</span></div>`:`<p class="helper">后验设置：${esc(models[0])} · 实际保存的单一模型后验。</p>`);$('#posteriorChart').innerHTML=densityPanel(r,Number($('#posteriorNumber').value))}const supporting=S.result.moduleOutputs?.carriers?.summary?.find(v=>v.pattern===r.pattern&&v.trait===r.trait);if(supporting){$('#dialogBody').insertAdjacentHTML('beforeend',`<h3 style="margin-top:25px">携带材料支持</h3><p class="helper">${supporting.carrier_n} 份携带材料 / ${supporting.noncarrier_n} 份非携带材料</p><div class="material-chips">${supporting.carrier_ids.map(id=>`<span>${esc(id)}</span>`).join('')}</div>`)} };

const baseRunView=runView;
runView=()=>{baseRunView();if(!S.preview||$('#nativeBayesBackend'))return;const hint=$('.hint');const native=typeof resolvedNativeBackend==='function'?resolvedNativeBackend()==='mashr':S.preview.traits>=2;if(hint)hint.insertAdjacentHTML('afterend',`<div class="backend-note notice" data-no-i18n><strong>${window.OryviaRobustness?.t(native?'backendMash':'backendEB')||(native?'多条件贝叶斯恢复 · mashr':'逐性状经验贝叶斯后验')}${native&&S.mashCorrelationPolicy==='effect_specific'?' · SUPPLIED_V':''}</strong><p>${window.OryviaRobustness?.t(native?'backendMashHelp':'backendEBHelp')||(native?'从调整效应和标准误学习共享结构。':'各表型分别学习经验先验，计算后验效应与方向风险。')}</p></div>`)};
document.addEventListener('change',e=>{const el=e.target;
 if(el.id==='moduleSubtableSelect'){S.moduleSubtable=el.value;S.view==='results'?resultsView():atlasView()}
 if(el.id==='posteriorModel'){S.posteriorModel=el.value;$('#posteriorChart').innerHTML=densityPanel(S.normalized[S.activeRecord],Number($('#posteriorNumber').value))}
 if(el.id==='riskCap'){S.maxRisk=Number(el.value)===1?null:Number(el.value);resultsView()}
 if(el.id==='requireLower'){S.requireLower=el.checked;resultsView()}
 if(el.id==='requireStable'){S.requireStable=el.checked;resultsView()}
 if(el.id==='atlasTrait'){S.trait=el.value;render()}
 if(el.id==='atlasSearch'){S.filter=el.value;render()}
});
document.addEventListener('input',e=>{if(e.target.id==='riskCap')$('#riskCapValue').textContent=e.target.value==='1'?'不限':f(e.target.value,2);if(e.target.id==='signalLevel'){S.signalLevel=Number(e.target.value);refreshSignal()}});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.id==='exportSubtable'){const t=tabularOutputs(S.result.moduleOutputs[S.moduleTable]).find(x=>x.key===S.moduleSubtable);if(t)exportCSV(t.rows,(labels[S.moduleTable]||S.moduleTable)+'_'+t.key)}
 if(b.id==='resetEvidence'){S.maxRisk=null;S.requireLower=false;S.requireStable=false;resultsView()}
 if(b.id==='atlasReset'){S.filter='';S.maxRisk=null;S.requireLower=false;S.requireStable=false;S.trait=S.result.trait_names[0];render()}
});
$('#dialog').addEventListener('cancel',()=>setTimeout(()=>{if(['home','atlas','run','questions'].includes(S.view))render()},0));
