/* Exact arithmetic for matched field checks. Input tables contain one mean per genetic material. */
function gcd(a,b) {
  if (a<0n) a=-a;
  while (b) [a,b]=[b,a%b];
  return a;
}
function fraction(a,b=1n) {
  if (!b) throw Error('value');
  if (b<0n) {a=-a;b=-b}
  const d=gcd(a,b);
  return [a/d,b/d];
}
function add(x,y,sign=1n) {
  const common=gcd(x[1],y[1]);
  const a=x[1]/common, b=y[1]/common;
  const result=fraction(x[0]*b+sign*y[0]*a,a*y[1]);
  if (result[1].toString().length>8192) throw Error('value');
  return result;
}
function readNumber(text) {
  if (text.length>128) throw Error('value');
  const ratio=/^([+-]?\d+)\/(\d+)$/.exec(text);
  if (ratio) return fraction(BigInt(ratio[1]), BigInt(ratio[2]));
  const match=/^([+-]?)(?:(\d+)(?:\.(\d*))?|\.(\d+))(?:[eE]([+-]?\d+))?$/.exec(text);
  if (!match) throw Error('value');
  const decimals=match[3]||match[4]||'';
  const e=Number(match[5]||0)-decimals.length;
  if (Math.abs(e)>1000) throw Error('value');
  const a=BigInt((match[1]||'')+(match[2]||'0')+decimals);
  return e<0?fraction(a,10n**BigInt(-e)):fraction(a*10n**BigInt(e));
}
function scientific([a,b]) {
  if (!a) return '0e+0';
  const sign=a<0n?'-':'';
  if (a<0n) a=-a;
  let exponent=a.toString().length-b.toString().length;
  if (exponent>=0?a<b*10n**BigInt(exponent):a*10n**BigInt(-exponent)<b) exponent--;
  const places=16-exponent;
  let top=a, bottom=b;
  if (places>=0) top*=10n**BigInt(places);else bottom*=10n**BigInt(-places);
  let q=top/bottom;
  const twice=2n*(top%bottom);
  if (twice>bottom || (twice===bottom && q%2n===1n)) q++;
  let s=q.toString();
  if (s.length===18) {s=s.slice(0,17);exponent++}
  return sign+s[0]+'.'+s.slice(1)+'e'+(exponent>=0?'+':'')+exponent;
}
function rows(text, fields) {
  const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/);
  while (lines.length && !lines[lines.length-1].trim()) lines.pop();
  const cols=(lines.shift()||'').split('\t').map(s=>s.trim());
  if (new Set(cols).size!==cols.length || fields.some(f=>!cols.includes(f))) throw Error('headers');
  const index=fields.map(f=>cols.indexOf(f));
  const ids=new Set();
  const selected=lines.map(line=>{
    const data=line.split('\t');
    if (cols.length!==data.length) throw Error('headers');
    const row=index.map(i=>data[i].trim());
    if (!row[0] || ids.has(row[0])) throw Error('ids');
    ids.add(row[0]);return row;
  });
  if (!selected.length) throw Error('headers');
  return selected;
}
export function calibrateFieldChecks(checkText,predictionText) {
  const checks=rows(checkText,['material_id','source_cm','target_cm']);
  const targets=rows(predictionText,['material_id','prediction_cm']);
  const checkIds=new Set(checks.map(row=>row[0]));
  let shiftSum=[0n,1n], targetSum=[0n,1n];
  for (const [,source,target] of checks) {
    const s=readNumber(source), t=readNumber(target);
    if (s[0]<=0n || t[0]<=0n) throw Error('value');
    shiftSum=add(shiftSum,add(t,s,-1n));
    targetSum=add(targetSum,t);
  }
  const m=BigInt(checks.length);
  const shift=fraction(shiftSum[0],shiftSum[1]*m);
  const mean=fraction(targetSum[0],targetSum[1]*m);
  const out=['material_id\tprediction_cm\tpaired_shift_cm\tadjusted_prediction_cm\tadjusted_fraction_cm\ttarget_check_mean_cm\tcheck_families'];
  for (const [id,raw] of targets) {
    if (checkIds.has(id)) throw Error('overlap');
    const value=add(readNumber(raw),shift);
    out.push([id,raw,scientific(shift),scientific(value),value[0]+'/'+value[1],scientific(mean),checks.length].join('\t'));
  }
  return {text:out.join('\n')+'\n', shift:scientific(shift), families:checks.length, targets:targets.length};
}
