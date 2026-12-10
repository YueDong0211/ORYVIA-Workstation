// Matching sample identifiers and a shared, allele-harmonized map are part of the input contract.
const limit = 32 * 1024 * 1024;
const missing = new Set(['NA']);
const id = s => typeof s === 'string' && s.length > 0 && s.length <= 320 && s.trim() === s && !/[\x00-\x1f]/.test(s);
function lines(text) {
  const rows = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').split('\n');
  if (rows.at(-1) === '') rows.pop();
  if (rows.length < 2) throw Error('structure');
  return rows;
}
function parseMap(text, assembly) {
  const [header, ...rows] = lines(text);
  const cols=header.split('\t'), ix=['marker_id','chromosome','position','ref','alt'].map(k=>cols.indexOf(k));
  if (new Set(cols).size!==cols.length || ix.includes(-1)) throw Error('map');
  const loci = new Set(), markers = new Set();
  for (const row of rows) {
    const fields = row.split('\t');
    const [marker, chromosome, pos, ref, alt] = ix.map(j=>fields[j]);
    if(cols.includes('assembly') && fields[cols.indexOf('assembly')]!==assembly) throw Error('map');
    if (fields.length !== cols.length || !id(marker) || !id(chromosome) || !/^\d+$/.test(pos) || BigInt(pos)<1n ||
        !/^[ACGT]$/.test(ref) || !/^[ACGT]$/.test(alt) || ref === alt ||
        ['AT','TA','CG','GC'].includes(ref+alt)) throw Error('map');
    const seq=chromosome.toLowerCase().replace(/^chr(?=.)/,'');
    const locus=(/^\d+$/.test(seq)?String(BigInt(seq)):seq)+'\t'+String(BigInt(pos));
    if (markers.has(marker) || loci.has(locus)) throw Error('map');
    markers.add(marker); loci.add(locus);
  }
  return markers;
}
function matrix(text, expected) {
  const [header,...rows] = lines(text), [label,...markers] = header.split('\t');
  if (label !== 'sample_id' || !markers.length || new Set(markers).size !== markers.length ||
      markers.length !== expected.size || markers.some(m => !expected.has(m))) throw Error('structure');
  const ordered=[...expected];
  if(markers.some((m,j)=>m!==ordered[j])) throw Error('structure');
  const byId = new Map();
  for (const row of rows) {
    const [name, ...cells] = row.split('\t');
    if (!id(name) || byId.has(name) || cells.length !== markers.length) throw Error('structure');
    if (cells.some(c => !['0','1','2'].includes(c) && !missing.has(c))) throw Error('calls');
    byId.set(name,cells);
  }
  return {markers,byId,header};
}
export function assess(referenceText, pairedText, targetText, mapText, assembly) {
  if (!id(assembly)) throw Error('map');
  const canonical=parseMap(mapText, assembly), ref=matrix(referenceText,canonical), paired=matrix(pairedText,canonical), target=matrix(targetText,canonical);
  if (ref.header !== paired.header || ref.header !== target.header) throw Error('structure');
  if (ref.byId.size !== paired.byId.size || [...ref.byId.keys()].some(k=>!paired.byId.has(k)) ||
      [...target.byId.keys()].some(k=>ref.byId.has(k))) throw Error('identity');
  const joint = new Uint32Array(canonical.size), agree = new Uint32Array(canonical.size);
  for (const [name,a] of ref.byId) {
    const b=paired.byId.get(name);
    for (let j=0; j<a.length; j++) {
      if (missing.has(a[j]) || missing.has(b[j])) continue;
      joint[j]++; if (a[j]===b[j]) agree[j]++;
    }
  }
  const keep=Array.from(joint,(n,j)=>n>=50 && agree[j]*100>=95*n);
  const retained=keep.filter(Boolean).length;
  const report=['marker_id\tn_pairs\tn_concordant\tstatus', ...ref.markers.map((m,j)=>
    [m,joint[j],agree[j],keep[j]?'pass':joint[j]<50?'insufficient_pairs':'discordant'].join('\t'))].join('\n')+'\n';
  function maskedCopy() {
    if (!retained) throw Error('empty');
    const rows=[target.header];
    for (const [name,cells] of target.byId) rows.push([name,...cells.map((v,j)=>keep[j]?v:'NA')].join('\t'));
    return rows.join('\n')+'\n';
  }
  return {retained,total:keep.length,training:ref.byId.size,targets:target.byId.size,report,maskedCopy};
}
export async function readTable(file, maxBytes=limit) {
  if (!file || file.size>maxBytes) throw Error('large');
  let stream=file.stream();
  if (/\.gz$/i.test(file.name)) stream=stream.pipeThrough(new DecompressionStream('gzip'));
  const reader=stream.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let total=0, parts=[];
  try {
    while (true) {
      const {done,value}=await reader.read(); if(done)break;
      total+=value.byteLength;
      if(total>maxBytes){await reader.cancel();throw Error('large')}
      parts.push(decoder.decode(value,{stream:true}));
    }
    parts.push(decoder.decode()); return parts.join('');
  } finally {reader.releaseLock();}
}

