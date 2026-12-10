/* Transfer one held-out phenotype to the workstation's ordinary variance importer. */
(() => {
  'use strict';
  const words = {
    'zh-Hans': ['将留出样本用于方差分析','选择表型','原始性状','线性主成分','高斯核主成分','下载样本表','下载并打开方差分析','样本表只含留出材料编号、表型值和分析角色。缺测保留为空。请另备同一批材料的实测分型，按编号对应。','先导入刚下载的样本表，再导入同一批材料的实测分型。检查物种、参考组装、性状和单位后运行。','样本表不完整，或编号、数值无法由方差分析页无损识别。请核对完整结果与数值单位。','已下载留出样本表。','无量纲','这是示例数据。'],
    'zh-Hant': ['將保留樣本用於變異分析','選擇表型','原始性狀','線性主成分','高斯核主成分','下載樣本表','下載並開啟變異分析','樣本表只含保留材料編號、表型值及分析角色。缺測留白。請另備同批材料的實測分型，按編號對應。','先匯入剛下載的樣本表，再匯入同批材料的實測分型。核對物種、參考組裝、性狀及單位後執行。','樣本表不全，或分析頁無法無損識別編號或數值。請核對完整結果及單位。','已下載保留樣本表。','無量綱','這是範例資料。'],
    'en': ['Use held-out samples for variance analysis','Phenotype','Original trait','Linear principal component','Gaussian kernel component','Download sample table','Download and open variance analysis','The table contains held-out IDs, phenotype values and analysis roles. Missing values stay blank. Supply measured genotypes for the same IDs.','Import the downloaded sample table, then the measured genotypes for these IDs. Check species, assembly, trait and unit before running.','The table is incomplete or the variance importer cannot distinguish its IDs or numerical values. Check the full results and measurement units.','Held-out sample table downloaded.','dimensionless','These are example data.'],
    'fr': ['Analyser la variance des échantillons réservés','Phénotype','Caractère original','Composante principale linéaire','Composante du noyau gaussien','Télécharger les échantillons','Télécharger et ouvrir l’analyse de variance','La table contient les identifiants réservés, les valeurs et leur rôle. Les mesures manquantes restent vides. Fournissez les génotypes mesurés pour ces identifiants.','Importez la table téléchargée, puis les génotypes mesurés pour ces identifiants. Vérifiez espèce, assemblage, caractère et unité.','La table est incomplète ou ses identifiants ou valeurs sont illisibles sans perte. Vérifiez les résultats complets et les unités.','Table des échantillons réservés téléchargée.','sans dimension','Ce sont des données de démonstration.'],
    'es': ['Analizar la varianza en muestras reservadas','Fenotipo','Rasgo original','Componente principal lineal','Componente de núcleo gaussiano','Descargar tabla de muestras','Descargar y abrir el análisis de varianza','La tabla contiene identificadores reservados, valores y funciones de análisis. Los valores ausentes quedan en blanco. Añada los genotipos medidos para esos identificadores.','Importe la tabla descargada y los genotipos medidos para esos identificadores. Revise especie, ensamblaje, rasgo y unidad.','La tabla está incompleta o contiene identificadores o valores que no se pueden importar sin pérdida. Revise los resultados y las unidades.','Tabla de muestras reservadas descargada.','adimensional','Son datos de ejemplo.'],
    'ca': ['Analitza la variància de les mostres reservades','Fenotip','Tret original','Component principal lineal','Component de nucli gaussià','Descarrega la taula de mostres','Descarrega i obre l’anàlisi de variància','La taula conté els identificadors reservats, els valors i el rol. Les mesures que falten queden en blanc. Afegeix els genotips mesurats per a aquests identificadors.','Importa la taula descarregada i els genotips mesurats per als mateixos identificadors. Revisa espècie, assemblatge, tret i unitat.','La taula és incompleta o hi ha identificadors o valors que no es poden importar sense pèrdua. Revisa els resultats i les unitats.','S’ha descarregat la taula de mostres reservades.','adimensional','Són dades d’exemple.'],
    'eu-BI': ['Aztertu gordetako laginen bariantza','Fenotipoa','Jatorrizko ezaugarria','Osagai nagusi lineala','Kernel gaussiarreko osagaia','Deskargatu laginen taula','Deskargatu eta ireki bariantza-analisia','Taulak gordetako laginen IDak, neurketak eta analisi-rola ditu. Falta diren balioak hutsik daude. Eman ID horien benetako genotipo-neurketak.','Inportatu deskargatutako taula eta ID horien neurtutako genotipoak. Egiaztatu espeziea, muntaia, ezaugarria eta unitatea.','Taula osatugabea da, edo IDak edo zenbakiak ezin dira bere horretan inportatu. Egiaztatu emaitza osoak eta unitateak.','Gordetako laginen taula deskargatu da.','dimentsiorik gabe','Adibideko datuak dira.']
  };
  function labels() { return words[window.OryviaI18n?.locale || 'zh-Hans'] || words.en; }
  function escape(value) {
    return String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  // Match the projection parser's 2,500-character input budget. Bound exponents
  // before allocating powers of ten, including for fractions supplied as text.
  const decimalPattern=/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;
  function numericText(value) {
    if(typeof value!=='string'&&typeof value!=='number') throw Error();
    const original=String(value);
    if(original.length>2500 || /[\r\n\t]/.test(original)) throw Error();
    const text=original.trim().replace(/(?<=\d)_(?=\d)/g,'');
    if(!text) throw Error();
    return text;
  }
  function ratio(text) {
    const parts=text.split('/');
    if(parts.length>2) throw Error();
    function decimal(term) {
      const m=decimalPattern.exec(term.trim());
      if(!m || !(m[2]||m[3])) throw Error();
      const exponent=Number(m[4]||0);
      if(!Number.isSafeInteger(exponent)||Math.abs(exponent)>2500) throw Error();
      const shift=exponent-(m[3]||'').length;
      const n=BigInt((m[2]+(m[3]||''))||'0')*(m[1]==='-'?-1n:1n);
      return shift>=0 ? [n*10n**BigInt(shift),1n] : [n,10n**BigInt(-shift)];
    }
    const [a,b]=decimal(parts[0]), [c,d]=parts.length===2?decimal(parts[1]):[1n,1n];
    if(c===0n) throw Error();
    return c<0n ? [-a*d,-b*c] : [a*d,b*c];
  }
  function roundedRatio(a,b) {
    if(a===0n) return 0;
    const abs=a<0n?-a:a;
    let exponent=abs.toString(2).length-b.toString(2).length;
    if(exponent>=0 ? abs<(b<<BigInt(exponent)) : (abs<<BigInt(-exponent))<b) exponent--;
    if(exponent>1023 || exponent< -1075) throw Error();
    const unitExponent=Math.max(-1074,exponent-52);
    const numerator=unitExponent<0 ? abs<<BigInt(-unitExponent) : abs;
    const denominator=unitExponent>0 ? b<<BigInt(unitExponent) : b;
    const lower=numerator/denominator, twiceRemainder=2n*(numerator%denominator);
    const upper=twiceRemainder>denominator || (twiceRemainder===denominator && (lower&1n)===1n);
    const value=Number(lower+(upper?1n:0n))*2**unitExponent;
    if(!Number.isFinite(value)||value===0) throw Error();
    return a<0n?-value:value;
  }
  function sameValue(first,second) {
    if(first===second) return true;
    const [a,b]=ratio(numericText(first)),[c,d]=ratio(numericText(second));
    return a*d===b*c;
  }
  function binary64(input,seen) {
    const text=numericText(input);
    let value;
    if(!text.includes('/')) {
      const m=decimalPattern.exec(text);
      if(!m || !(m[2]||m[3]) || Math.abs(Number(m[4]||0))>2500) throw Error();
      value=Number(text);
      if(!Number.isFinite(value)||(value===0 && /[1-9]/.test(m[2]+(m[3]||'')))) throw Error();
    } else {
      value=roundedRatio(...ratio(text));
    }
    if(seen) {
      if(seen.has(value) && !sameValue(text,seen.get(value))) throw Error();
      if(!seen.has(value)) seen.set(value,text);
    }
    return value;
  }
  function integerCount(input,value) {
    if(!Number.isSafeInteger(value)||value<0) return false;
    const [a,b]=ratio(numericText(input));
    return a===BigInt(value)*b;
  }
  window.OryviaExactPhenotype={binary64,integerCount,sameValue};
  function endpoints(result) {
    if(result?.method_id!=='trait_projection_review') return [];
    const raw=result.tables?.original_traits, scores=result.tables?.projection_scores;
    if(!Array.isArray(raw)||!Array.isArray(scores)) return [];
    const fields=new Map();
    for(const r of raw) if(typeof r.trait==='string' && !fields.has(r.trait)) fields.set(r.trait,r.unit);
    const entries=[...fields].map(([key,unit])=>({kind:'raw',key,unit}));
    const axes=result.tables.projection_axes;
    if(Array.isArray(axes)) {
      for(const axis of axes) {
        if(axis.available===false||!['pca','rbf_kpca'].includes(axis.method)) continue;
        entries.push({kind:axis.method,key:axis.method+'_'+axis.axis,axis:axis.axis,
          observed:axis.kind==='observed_trait'?axis.trait:null,
          unit:axis.kind==='observed_trait'?axis.unit:null});
      }
      return entries;
    }
    for(const method of result.tables.projection_methods||[]) {
      if(method.status!=='available'||!['pca','rbf_kpca'].includes(method.method)) continue;
      for(let i=1;i<=result.summary.components;i++)
        entries.push({kind:method.method,key:method.method+'_'+i,axis:i,unit:null});
    }
    return entries;
  }
  function title(entry, t) {
    if(entry.observed) return t[2]+' · '+entry.observed+' ('+entry.unit+') · '+(entry.kind==='pca'?'PCA':'kPCA')+' '+entry.axis;
    return entry.kind==='raw' ? t[2]+' · '+entry.key+' ('+entry.unit+')' : t[entry.kind==='pca'?3:4]+' '+entry.axis;
  }
  function table(result, entry, forAnalysis) {
    const scores=result.tables.projection_scores, values=new Map(), seen=new Map(), ids=new Set();
    if(!scores.length || result.summary.heldout_planned!==scores.length) throw Error();
    if(entry.kind==='raw'||entry.observed) {
      for(const row of result.tables.original_traits) if(row.trait===(entry.observed||entry.key)) {
        if(values.has(row.id)||row.unit!==entry.unit) throw Error();
        values.set(row.id,row.value);
      }
      if(values.size!==scores.length) throw Error();
    }
    const lines=['sample_id\ty\trole'];
    for(const row of scores) {
      if(typeof row.id!=='string'||!row.id||row.id!==row.id.trim()||/[\n\r\t]/.test(row.id)||ids.has(row.id)) throw Error();
      ids.add(row.id);
      const raw=entry.kind==='raw',legacy=!Array.isArray(result.tables.projection_axes);
      if((raw||entry.observed) && !values.has(row.id)) throw Error();
      const hasScore=Object.hasOwn(row,entry.key);
      if(!raw && !hasScore && !(legacy && row.complete===false)) throw Error();
      const value=raw?values.get(row.id):(hasScore?row[entry.key]:null);
      if(value===undefined) throw Error();
      if(!raw && row.complete===true && value===null &&
         (entry.observed||row.learned_score_status!=='outside_supported_numeric_range')) throw Error();
      if(entry.observed) {
        const original=values.get(row.id);
        if((value===null)!==(original===null) || (value!==null&&!sameValue(value,original))) throw Error();
      }
      if(value!==null) {
        if(forAnalysis) binary64(value,seen);
        else ratio(numericText(value));
      }
      const id=row.id.includes('"')?'"'+row.id.replaceAll('"','""')+'"':row.id;
      lines.push(id+'\t'+(value===null?'':String(value))+'\tanalysis');
    }
    return lines.join('\n')+'\n';
  }
  function render(result) {
    const entries=endpoints(result), t=labels();
    if(!entries.length) return '';
    return '<section class="ml-pair-input" data-trait-transfer><h3>'+t[0]+'</h3><p>'+t[7]+
      (result.source_provenance?.synthetic?' '+t[12]:'')+'</p><label>'+t[1]+'<select data-trait-endpoint>'+
      entries.map((v,i)=>'<option value="'+i+'">'+escape(title(v,t))+'</option>').join('')+
      '</select></label><div class="ml-actions"><button type="button" class="button" data-trait-export>'+t[5]+
      '</button><button type="button" class="button" data-trait-open>'+t[6]+
      '</button></div><p role="status" aria-live="polite" data-trait-notice></p></section>';
  }
  function bind(root,result,openMethod,context) {
    const t=labels(), form=root.querySelector('[data-vq-import]');
    const next=context?.projectionFile;
    if(form && next) {
      const note=document.createElement('p');
      note.className='ml-note';note.textContent=t[8]+' '+next.filename;
      form.prepend(note);
      // The real genotype file, species and reference assembly belong to the user.
      if(!next.fields) next.fields={trait:next.trait,unit:next.unit};
      for(const key of ['trait','unit']) {
        const input=form.elements[key];
        input.value=next.fields[key] ?? t[11];
        input.addEventListener('input',()=>{next.fields[key]=input.value;});
      }
    }
    const panel=root.querySelector('[data-trait-transfer]');
    if(!panel) return;
    function download(navigate) {
      try {
        const entry=endpoints(result)[Number(panel.querySelector('[data-trait-endpoint]').value)];
        const content=table(result,entry,navigate);
        const safe=entry.key.replace(/[^\p{L}\p{N}._-]/gu,'_').slice(0,80);
        const filename='oryvia_'+(result.source_provenance?.synthetic?'example_':'')+'heldout_'+(entry.kind==='raw'?'raw_':'')+safe+'.tsv';
        const url=URL.createObjectURL(new Blob([content],{type:'text/tab-separated-values;charset=utf-8'}));
        const link=document.createElement('a');link.href=url;link.download=filename;
        document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);
        panel.querySelector('[data-trait-notice]').textContent=t[10];
        if(navigate) openMethod('variance_association',{projectionFile:{filename,trait:entry.observed||entry.key,unit:entry.unit,
          syntheticPhenotypes:result.source_provenance?.synthetic===true?content:null}});
      } catch {
        panel.querySelector('[data-trait-notice]').textContent=t[9];
      }
    }
    panel.querySelector('[data-trait-export]').addEventListener('click',()=>download(false));
    panel.querySelector('[data-trait-open]').addEventListener('click',()=>download(true));
  }
  window.OryviaTraitProjectionHandoff={render,bind};
})();

