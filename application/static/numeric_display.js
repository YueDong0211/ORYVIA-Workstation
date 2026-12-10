/* Human-readable scientific notation. Numeric storage and exports remain numeric. */
(function(root){'use strict';
 const powers={'-':'⁻','+':'⁺','0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹'};
 // A nonzero decimal that underflows binary64 is invalid, not a scientific zero.
 function parseInput(x){
  if(typeof x==='number')return Number.isFinite(x)?x:NaN;
  if(typeof x!=='string')return NaN;
  const raw=x.trim(),match=raw.match(/^[+-]?((?:\d+(?:\.\d*)?|\.\d+))(?:[eE][+-]?\d+)?$/);
  if(!match)return NaN;
  const n=Number(raw);return Number.isFinite(n)&&!(n===0&&/[1-9]/.test(match[1]))?n:NaN;
 }
 const value=x=>{const n=parseInput(x);return Number.isFinite(n)?n:null};
 function exponent(text){return String(text).replace(/([+-]?(?:\d+(?:\.\d*)?|\.\d+))[eE]([+-]?\d+)/g,(_,m,p)=>m+' × 10'+String(Number(p)).split('').map(c=>powers[c]).join(''))}
 function scientific(x,decimals=2){const v=value(x);if(v===null)return '—';if(v===0)return '0';return exponent(v.toExponential(Math.max(0,Math.min(15,decimals))))}
 function format(x,options={}){
  const v=value(x);if(v===null)return '—';if(v===0)return '0';
  const digits=Math.max(1,Math.min(15,options.digits??4)),a=Math.abs(v);
  if(options.scientific||a<(options.minimum??.001)||a>=(options.maximum??100000))return scientific(v,options.decimals??digits-1);
  if(options.fixed!==undefined){const s=v.toFixed(Math.max(0,Math.min(15,options.fixed)));return exponent(options.trim===false?s:String(Number(s)))}
  return exponent(String(Number(v.toPrecision(digits))));
 }
 // A saved log-probability is a usable magnitude even when P cannot be stored.
 // Reported zero without a saved magnitude is intentionally not ranked as -Infinity.
 const absent=x=>x===null||x===undefined||(typeof x==='string'&&x.trim()==='');
 function probabilityLog(x,negativeLog){const p=value(x),s=value(negativeLog);if(p!==null&&p>0&&p<=1)return -Math.log10(p);return (absent(x)||p===0)&&s!==null&&s>=0?s:null}
 function probabilityText(x,negativeLog,symbol='P',options={}){
  const p=value(x),s=value(negativeLog);
  if(p!==null&&p>0&&p<=1)return format(p,options);
  if((absent(x)||p===0)&&s!==null&&s>=0)return '−log₁₀('+symbol+') = '+format(s,options);
  if(p===0)return options.zeroLabel||'0 (reported; magnitude unknown)';
  return '—';
 }
 const bhWithheldCopy={
  "zh-Hans": "部分检验集合未计算 BH q。原表至少有一个 P 值记为 0，且未给出 −log₁₀(P)。请补齐这些原始对数 P 值后重新导入。",
  "zh-Hant": "部分檢驗集合未計算 BH q。原表至少有一個 P 值記為 0，且未提供 −log₁₀(P)。請補齊這些原始對數 P 值後重新匯入。",
  "en": "BH q was withheld for affected test families because a P value was reported as zero without its −log₁₀(P). Add the original log P values and reimport the table.",
  "fr": "Le q de BH reste vide dans les familles concernées où un P est indiqué comme nul sans son −log₁₀(P). Ajoutez les valeurs logarithmiques d’origine et réimportez la table.",
  "es": "En las familias afectadas no se calculó el q de BH porque un valor P figura como cero sin su −log₁₀(P). Añada los valores logarítmicos originales y vuelva a importar la tabla.",
  "eu-BI": "Eragindako test-familietan BH q kalkulau barik dago, P balio bat zero lez agertu dalako −log₁₀(P) barik. Gehitu jatorrizko P logaritmikoak eta inportatu taula barriro.",
  "ca": "El q de BH queda buit en les famílies afectades perquè un valor P figura com a zero sense el seu −log₁₀(P). Afegiu els valors logarítmics originals i torneu a importar la taula."
};
 function bhWithheldNotice(rows,locale){
  return rows.some(row=>row.input_subset_bh_status==='unavailable_reported_zero_without_log')?(bhWithheldCopy[locale]||bhWithheldCopy.en):'';
 }
 const continuous=(x,digits=4)=>scientific(x,Math.max(1,Math.min(16,digits))-1);
 // Machine notation for anything a program reads (exports, JSON, replay commands, copied data): plain 'e' with a two-digit exponent.
 function machine(x,decimals=2){const v=value(x);if(v===null)return '';if(v===0)return '0';return v.toExponential(Math.max(0,Math.min(15,decimals))).replace(/e([+-])(\d)$/,(_,s,d)=>'e'+s+'0'+d)}
 const api=Object.freeze({format,scientific,continuous,exponent,machine,value,parseInput,probabilityLog,probabilityText,bhWithheldNotice,version:'2026.10.30.1'});
 root.OryviaNumbers=api;if(root.window)root.window.OryviaNumbers=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis==='object'?globalThis:this);
