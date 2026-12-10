// Front-end transport adapter for the port-less desktop shell (WP-45, handoff reviews/wp45_transport_contract.md).
// Active only when the page is served from the virtual origin and the WebView2 bridge exists.
// Otherwise every call is the ordinary fetch, so the HTTP transport is unchanged.
(()=>{'use strict';
const VIRTUAL_ORIGIN='https://workstation.oryvia.example';
const MAX_STREAMS=8, MAX_HEADERS=32, MAX_PATH=2048, MAX_BODY=16*1024*1024, MAX_HEADER_VALUE=4096;
const FORBIDDEN=new Set(['host','connection','content-length','accept-encoding','transfer-encoding','keep-alive','proxy-connection','upgrade','te','trailer','x-oryvia-bridge-token']);
const ID=/^[A-Za-z0-9_-]{1,64}$/, HEADER_NAME=/^[A-Za-z0-9-]{1,64}$/, NAME_BAD=/[\\/:*?"<>|\u0000-\u001f\u007f]/;
const TEXT_TYPES=/^(text\/|application\/json|application\/x-ndjson|application\/javascript|application\/xml|image\/svg\+xml)/i;
const streams=new Map(), saves=new Map();
let sequence=0, listening=false;

const bridge=()=>window.chrome?.webview||null;
function active(){
  const webview=bridge();
  return !!webview&&window.location.origin===VIRTUAL_ORIGIN&&typeof webview.postMessage==='function'&&typeof webview.addEventListener==='function';
}
const newId=prefix=>prefix+'-'+(++sequence).toString(36)+'-'+Math.random().toString(36).slice(2,8);
const fail=reason=>Object.assign(new Error(reason),{transport:reason});
const pathOk=path=>typeof path==='string'&&path.length<=MAX_PATH&&path.startsWith('/')&&!path.startsWith('//')&&!/[\u0000-\u001f\u007f]/.test(path);
const byteLength=text=>new TextEncoder().encode(text).byteLength;

function validateHeaders(headers){
  const out={};
  const entries=Object.entries(headers||{});
  if(entries.length>MAX_HEADERS)throw fail('bad-header');
  for(const [name,value] of entries){
    if(!HEADER_NAME.test(name))throw fail('bad-header');
    if(FORBIDDEN.has(name.toLowerCase()))throw fail('forbidden-header:'+name);
    const text=String(value);
    if(text.length>MAX_HEADER_VALUE||/[\r\n]/.test(text))throw fail('bad-header');
    out[name]=text;
  }
  return out;
}

function ensureListening(){
  if(listening||!active())return;
  listening=true;
  bridge().addEventListener('message',handleMessage);
}

function handleMessage(event){
  const m=event.data;
  if(!m||typeof m!=='object')return;
  if(m.type==='save-result'){
    const pending=saves.get(m.id)||(saves.size===1?saves.values().next().value:null);
    if(!pending)return;
    saves.delete(pending.id);
    if(m.status==='saved')pending.resolve({status:'saved',path:m.path,bytes:m.bytes});
    else if(m.status==='cancelled')pending.resolve({status:'cancelled'});
    else pending.reject(fail(typeof m.data==='string'?m.data:'save-error'));
    return;
  }
  if(m.type==='rejected'){
    const reason='rejected:'+(m.reason||'unknown');
    if(m.id&&streams.has(m.id))failStream(m.id,reason);
    else if(m.id&&saves.has(m.id)){const pending=saves.get(m.id);saves.delete(m.id);pending.reject(fail(reason))}
    return;
  }
  const stream=streams.get(m.id);
  if(!stream)return;
  if(m.type==='head'){
    stream.head=m;
    const noBody=[101,204,205,304].includes(m.status);
    let controller;
    const body=noBody?null:new ReadableStream({start(c){controller=c},cancel(){cancelStream(m.id)}});
    stream.controller=controller;
    const headers=m.contentType?{'Content-Type':m.contentType}:{};
    stream.resolve(new Response(body,{status:m.status,headers}));
  }else if(m.type==='progress'){
    stream.onProgress?.({sent:m.sent,total:m.total});
  }else if(m.type==='chunk'){
    if(!stream.controller)return;
    const bytes=stream.head?.encoding==='base64'?Uint8Array.from(atob(m.data),c=>c.charCodeAt(0)):new TextEncoder().encode(String(m.data));
    stream.controller.enqueue(bytes);
  }else if(m.type==='end'){
    streams.delete(m.id);
    stream.controller?.close();
  }else if(m.type==='error'){
    failStream(m.id,typeof m.data==='string'?m.data:'error');
  }
}

function failStream(id,reason){
  const stream=streams.get(id);
  if(!stream)return;
  streams.delete(id);
  const error=fail(reason);
  if(stream.controller)stream.controller.error(error);
  else stream.reject(error);
}

function cancelStream(id){
  if(!streams.has(id))return;
  bridge().postMessage({op:'abort',id});
  streams.delete(id);
}

// Streamed request through the message channel. Resolves with an ordinary Response whose body
// is the stream, so callers can keep reading res.body.getReader() and res.json().
function stream(method,path,init={}){
  return new Promise((resolve,reject)=>{
    try{
      if(!active())throw fail('engine-unavailable');
      if(method!=='GET'&&method!=='POST')throw fail('bad-method');
      if(!pathOk(path))throw fail('bad-path');
      const headers=validateHeaders(init.headers);
      let body=init.body;
      const encoding=init.bodyEncoding==='base64'?'base64':'utf8';
      if(body!==undefined&&body!==null){
        if(method!=='POST')throw fail('bad-body');
        if(typeof body!=='string')throw fail('bad-body');
        const size=encoding==='base64'?Math.floor(body.length*3/4):byteLength(body);
        if(size>MAX_BODY)throw fail('bad-body');
      }else body=undefined;
      if(streams.size>=MAX_STREAMS)throw fail('too-many-streams');
      ensureListening();
      const id=newId('s');
      const record={resolve,reject,controller:null,head:null,onProgress:init.onProgress};
      streams.set(id,record);
      const signal=init.signal;
      if(signal){
        if(signal.aborted){cancelStream(id);reject(Object.assign(new Error('aborted'),{name:'AbortError'}));return}
        signal.addEventListener('abort',()=>{
          if(streams.has(id)){
            const current=streams.get(id);
            cancelStream(id);
            const error=Object.assign(new Error('aborted'),{name:'AbortError'});
            if(current.controller)current.controller.error(error);else current.reject(error);
          }
        },{once:true});
      }
      const message={op:'stream',id,method,path,headers};
      if(body!==undefined){message.body=body;if(encoding!=='utf8')message.bodyEncoding=encoding}
      bridge().postMessage(message);
    }catch(error){reject(error)}
  });
}

// Drop-in for fetch(url, init) on same-origin paths. Other URLs and inactive transports use fetch.
function transportFetch(url,init={}){
  if(!active())return fetch(url,init);
  const target=new URL(url,window.location.href);
  if(target.origin!==VIRTUAL_ORIGIN)return fetch(url,init);
  return stream((init.method||'GET').toUpperCase(),target.pathname+target.search,init);
}

// Save a server file through the system Save As dialog. The body is written as it arrives.
function save(path,suggestedName,options={}){
  return new Promise((resolve,reject)=>{
    try{
      if(!active())throw fail('engine-unavailable');
      if(!pathOk(path))throw fail('bad-path');
      const name=String(suggestedName||'');
      if(name.length<1||name.length>180||NAME_BAD.test(name)||name==='.'||name==='..')throw fail('bad-name');
      ensureListening();
      const id=newId('d');
      saves.set(id,{id,resolve,reject});
      bridge().postMessage({op:'save',id,path,suggestedName:name,reveal:!!options.reveal});
    }catch(error){reject(error)}
  });
}

// Downloads: when the bridge is active, an anchor with a download attribute on a workstation path
// goes to Save As instead of the browser's download manager. Errors are announced as an event.
function interceptDownloads(){
  document.addEventListener('click',event=>{
    if(!active())return;
    const anchor=event.target?.closest?.('a[download]');
    if(!anchor)return;
    const target=new URL(anchor.getAttribute('href')||'',window.location.href);
    if(target.origin!==VIRTUAL_ORIGIN)return;
    event.preventDefault();
    const fallbackName=decodeURIComponent(target.pathname.split('/').pop()||'download');
    const name=anchor.getAttribute('download')||fallbackName;
    save(target.pathname+target.search,name).catch(error=>{
      window.dispatchEvent(new CustomEvent('oryvia-transport-error',{detail:{kind:'save',reason:error.transport||error.message}}));
    });
  },true);
}

if(active()){ensureListening();interceptDownloads()}

window.OryviaTransport=Object.freeze({
  active,
  fetch:transportFetch,
  stream,
  save,
  limits:Object.freeze({streams:MAX_STREAMS,headers:MAX_HEADERS,path:MAX_PATH,body:MAX_BODY,headerValue:MAX_HEADER_VALUE}),
  openStreams:()=>streams.size,
  origin:VIRTUAL_ORIGIN
});
})();
