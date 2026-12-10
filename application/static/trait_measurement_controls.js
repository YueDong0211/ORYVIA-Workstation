/* Controls for selecting retained traits and importing repeated trial counts. */
(() => {
  'use strict';
  const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
  const copy={
    axes:['保留原单位的性状','保留原單位的性狀','Traits to keep in original units','Caractères à conserver en unités d’origine','Rasgos que conservar en unidades originales','Jatorrizko unitateetan gordetzeko ezaugarriak','Trets que cal conservar en unitats originals'],
    dimensions:['总维数','總維數','Total dimensions','Dimensions totales','Dimensiones totales','Dimentsio kopurua','Dimensions totals'],
    budget:['每个勾选性状占用一维，按下列顺序保留。剩余维度用于其他性状。','每個勾選性狀佔用一維，依下列順序保留。其餘維度用於其他性狀。','Each selected trait uses one dimension, in the order shown. Remaining dimensions represent the other traits.','Chaque caractère choisi utilise une dimension, dans l’ordre affiché. Les dimensions restantes représentent les autres caractères.','Cada carácter elegido ocupa una dimensión en el orden mostrado. Las restantes representan los demás caracteres.','Hautatutako ezaugarri bakoitzak dimentsio bat hartzen du, agertzen den ordenan. Beste dimentsioak gainerako ezaugarrietarako dira.','Cada caràcter seleccionat ocupa una dimensió en l’ordre mostrat. Les dimensions restants representen els altres caràcters.'],
    budgetError:['选中的性状数超过总维数。','選取的性狀數超過總維數。','Selected traits exceed the dimension budget.','Les caractères choisis dépassent le nombre de dimensions.','Los caracteres elegidos superan el número de dimensiones.','Hautatutako ezaugarriak dimentsioak baino gehiago dira.','Els caràcters triats superen el nombre de dimensions.'],
    apply:['应用设置','套用設定','Apply settings','Appliquer','Aplicar ajustes','Aplikatu ezarpenak','Aplica els ajustos'],
    repeat:['从重复计数导入','從重複計數匯入','Import repeated counts','Importer les comptages répétés','Importar recuentos repetidos','Inportatu zenbaketa errepikatuak','Importa recomptes repetits'],
    help:['每行填写一次计划观测的成功数和总数。缺测时保留该行，两格留空。组别按首次出现顺序比较。','每列填寫一次計畫觀測的成功數和總數。缺測時保留該列，兩格留白。依組別首次出現順序比較。','Enter successes and trials for each planned reading. Keep missing readings as rows with both counts blank. Groups are compared in order of first appearance.','Pour chaque mesure prévue, indiquez les succès et le nombre total. Conservez la ligne en cas de mesure manquante et laissez les deux comptes vides. Les groupes suivent leur ordre de première apparition.','Indique los aciertos y el total de cada lectura prevista. Conserve las filas faltantes con ambos valores vacíos. Los grupos siguen su orden de aparición.','Adierazi arrakastak eta guztizko kopurua aurreikusitako neurketa bakoitzean. Faltan dagoenean utzi errenkada eta bi gelaxkak hutsik. Taldeak agerpen-ordenan konparatzen dira.','Indiqueu els encerts i el total de cada lectura prevista. Conserveu la fila si manca i deixeu buides les dues xifres. Els grups segueixen l’ordre d’aparició.'],
    trait:['性状名称','性狀名稱','Trait name','Nom du caractère','Nombre del carácter','Ezaugarriaren izena','Nom del caràcter'],
    units:['输出单位','輸出單位','Output units','Unités de sortie','Unidades de salida','Irteerako unitateak','Unitats de sortida'],
    frac:['比例（0–1）','比例（0–1）','Proportion (0–1)','Proportion (0–1)','Proporción (0–1)','Proportzioa (0–1)','Proporció (0–1)'],
    pct:['百分数（0–100）','百分數（0–100）','Percent (0–100)','Pourcentage (0–100)','Porcentaje (0–100)','Ehunekoa (0–100)','Percentatge (0–100)'],
    cond:['按每次观测内试验条件独立的二项模型估计计数噪声','依每次觀測內試驗條件獨立的二項模型估計計數雜訊','Estimate count noise assuming conditionally independent binomial trials within each reading','Estimer le bruit de comptage sous indépendance binomiale conditionnelle des essais de chaque mesure','Estimar el ruido suponiendo ensayos binomiales condicionalmente independientes en cada lectura','Zenbaketen zarata kalkulatu neurketa bakoitzeko saiakuntzak baldintzapean binomial independenteak direla suposatuta','Estima el soroll suposant assajos binomials condicionalment independents en cada lectura'],
    rows:['粘贴计数表（TSV）','貼上計數表（TSV）','Paste counts (TSV)','Coller les comptages (TSV)','Pegar los recuentos (TSV)','Itsatsi zenbaketak (TSV)','Enganxa els recomptes (TSV)'],
    load:['使用这张计数表','使用這張計數表','Use these counts','Utiliser ces comptages','Usar estos recuentos','Erabili zenbaketa hauek','Fes servir aquests recomptes'],
    invalid:['请核对列名、材料分组、重复编号和整数计数。','請核對欄名、材料分組、重複編號和整數計數。','Check the column names, material groups, replicate IDs and integer counts.','Vérifier les colonnes, les groupes, les identifiants des répétitions et les comptages entiers.','Revise las columnas, los grupos, los identificadores de réplica y los recuentos enteros.','Egiaztatu zutabeak, materialaren taldeak, errepikapenen IDak eta zenbaki osoak.','Reviseu les columnes, els grups, els identificadors de rèplica i els recomptes enters.']
  };
  function t(key) {
    const i=locales.indexOf(window.OryviaI18n?.locale||'zh-Hans');
    return copy[key][i<0?2:i];
  }
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const columns=['sample_id','group','population','replicate_id','successes','total'];
  function projection(req) {
    const traits=req?.payload?.traits;
    if(!Array.isArray(traits)||!traits.length) return '';
    const cfg=req.config||{}, protectedTraits=cfg.protected_traits||[];
    const order=[...new Set([...protectedTraits,...traits.map(v=>v.name)])]
      .map(name=>traits.findIndex(v=>v.name===name)).filter(index=>index>=0);
    return '<fieldset class="ml-pair-input" data-projected-axes><legend>'+t('axes')+'</legend><p>'+t('budget')+
      '</p><label>'+t('dimensions')+'<input data-dim type="number" min="1" max="'+traits.length+'" value="'+esc(cfg.components??1)+'"></label>'+
      order.map(i=>{const v=traits[i];return '<label><input type="checkbox" data-axis="'+i+'"'+(protectedTraits.includes(v.name)?' checked':'')+'> '+esc(v.name)+' ('+esc(v.unit)+')</label>';}).join('')+
      '<button type="button" class="button" data-apply>'+t('apply')+'</button><p role="status"></p></fieldset>';
  }
  function repeat(req) {
    const active=req?.config?.mode==='binomial_replicates';
    return '<details class="ml-pair-input" data-repeat-counts><summary>'+t('repeat')+'</summary><p>'+t('help')+'</p><label>'+
      t('trait')+'<input data-name value="'+esc(active?req.payload.trait:'')+'"></label><label>'+t('units')+
      '<select data-unit><option value="proportion">'+t('frac')+'</option><option value="percent"'+(active&&req.payload.unit==='percent'?' selected':'')+'>'+t('pct')+
      '</option></select></label><label><input type="checkbox" data-binomial'+(active&&req.config.conditional_binomial?' checked':'')+'> '+t('cond')+
      '</label><label>'+t('rows')+'<textarea rows="5" spellcheck="false" data-counts placeholder="'+columns.join('&#9;')+'"></textarea></label>'+
      '<button type="button" class="button" data-load>'+t('load')+'</button><p role="status"></p></details>';
  }
  function countsRequest(panel,readRows,req) {
    const trait=panel.querySelector('[data-name]').value.trim();
    const input=panel.querySelector('[data-counts]').value;
    if(!trait||input.length>20*1024*1024) throw Error(t('invalid'));
    if(!input.trim()&&req?.config?.mode==='binomial_replicates') return {...req,
      payload:{...req.payload,trait,unit:panel.querySelector('[data-unit]').value},
      config:{...req.config,conditional_binomial:panel.querySelector('[data-binomial]').checked}};
    const tab=readRows(input),header=tab.shift()?.fields||[],pop=header.includes('population');
    const expected=columns.filter(k=>k!=='population'||pop);
    if(!tab.length||header.length!==expected.length||expected.some(k=>!header.includes(k))) throw Error(t('invalid'));
    const groups=new Set(),populations=new Set(), roster=new Map(), ids=new Map();
    for(const {fields,line} of tab) {
      const bad=()=>{throw Error(t('invalid')+' ('+line+')');};
      if(fields.length!==header.length) bad();
      const read=k=>fields[header.indexOf(k)].trim();
      const id=read('sample_id'),group=read('group'),rep=read('replicate_id'),population=pop?read('population'):'';
      if(!id||!group||!rep||(pop&&!population)) bad();
      const unit=roster.get(id)||{id,group,...(pop?{population}:{}),planned_replicates:[],replicates:[]};
      if(!ids.has(id)) ids.set(id,new Set());
      if(unit.group!==group||(pop&&unit.population!==population)||ids.get(id).has(rep)) bad();
      ids.get(id).add(rep);
      unit.planned_replicates.push(rep);
      const s=read('successes'),n=read('total');
      if(s||n) {
        const count=text=>{
          if(text==='') return null;
          if(!/^\d{1,18}$/.test(text)) bad();
          const exact=BigInt(text);
          return exact<=BigInt(Number.MAX_SAFE_INTEGER)?Number(exact):exact.toString();
        };
        const successes=count(s), total=count(n);
        if(successes!==null&&total!==null&&BigInt(successes)>BigInt(total)) bad();
        unit.replicates.push({id:rep,successes,total});
      }
      roster.set(id,unit); groups.add(group);
      if(pop) populations.add(population);
    }
    return {method_id:'variance_repeatability',synthetic:false,
      payload:{trait,unit:panel.querySelector('[data-unit]').value,group_order:[...groups],...(pop?{population_order:[...populations]}:{}),observations:[...roster.values()]},
      config:{mode:'binomial_replicates',conditional_binomial:panel.querySelector('[data-binomial]').checked}};
  }
  function bind(root,id,req,replace,readRows) {
    const axes=root.querySelector('[data-projected-axes]');
    if(id==='trait_projection_review'&&axes) axes.querySelector('[data-apply]').onclick=()=>{
      const k=Number(axes.querySelector('[data-dim]').value), traits=req.payload.traits;
      const selected=Array.from(axes.querySelectorAll('[data-axis]:checked'),el=>traits[Number(el.dataset.axis)].name);
      if(!Number.isInteger(k)||k<1||k>traits.length||selected.length>k) {axes.querySelector('[role=status]').textContent=t('budgetError');return;}
      const config={...req.config,components:k};
      if(selected.length) config.protected_traits=selected; else delete config.protected_traits;
      replace({...req,config});
    };
    const panel=root.querySelector('[data-repeat-counts]');
    if(id==='variance_repeatability'&&panel) panel.querySelector('[data-load]').onclick=()=>{
      try {replace(countsRequest(panel,readRows,req));} catch(e) {panel.querySelector('[role=status]').textContent=e.message;}
    };
  }
  window.OryviaTraitMeasurement={projection,repeat,bind};
})();

