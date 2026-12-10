/* ADR-011: offline mode, refusal reasons and the network log. The engine decides; the page shows what it decided. */
(() => {
'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const C={
title:['离线模式','離線模式','Offline mode','Mode hors ligne','Modo sin conexión','Lineaz kanpoko modua','Mode fora de línia'],
intro:['开启后，工作站不连接任何外部主机；参考基因组的检索与下载不可用。','開啟後，工作站不連接任何外部主機；參考基因體的檢索與下載不可用。','While it is on, the workstation contacts no outside host; reference-genome search and download are unavailable.','Tant qu’il est activé, la station ne se connecte à aucun hôte extérieur ; la recherche et le téléchargement de génomes de référence sont indisponibles.','Mientras esté activado, la estación no se conecta a ningún servidor externo; la búsqueda y la descarga de genomas de referencia no están disponibles.','Piztuta dagoen bitartean, lan-estazioak ez du kanpoko hostrik kontaktatzen; erreferentzia-genomen bilaketa eta deskarga ez daude erabilgarri.','Mentre estigui activat, l’estació no es connecta a cap servidor extern; la cerca i la descàrrega de genomes de referència no estan disponibles.'],
offlineReason:['离线模式已开启，工作站不发起任何网络请求。请先在设置中关闭离线模式。','離線模式已開啟，工作站不發出任何網路請求。請先在設定中關閉離線模式。','Offline mode is on, so the workstation makes no network request. Turn offline mode off in Settings first.','Le mode hors ligne est activé : la station n’envoie aucune requête réseau. Désactivez-le d’abord dans les réglages.','El modo sin conexión está activado, así que la estación no hace ninguna solicitud de red. Desactívalo primero en Ajustes.','Lineaz kanpoko modua piztuta dago, beraz lan-estazioak ez du sareko eskaerarik egiten. Lehenik itzali ezarpenetan.','El mode fora de línia és activat, així que l’estació no fa cap sol·licitud de xarxa. Primer desactiva’l a Configuració.'],
hostNotAllowed:['该主机不在此请求的允许列表中，因此未发送任何内容。','此主機不在此請求的允許清單中，因此未傳送任何內容。','This host is not on the list allowed for this request, so nothing was sent.','Cet hôte ne figure pas dans la liste autorisée pour cette requête ; rien n’a été envoyé.','Este servidor no está en la lista permitida para esta solicitud, así que no se envió nada.','Ostalari hau ez dago eskaera honetarako baimendutako zerrendan; ez da ezer bidali.','Aquest servidor no és a la llista permesa per a aquesta sol·licitud; no s’ha enviat res.'],
logUnavailable:['无法写入网络日志，因此未发出任何请求。','無法寫入網路日誌，因此未發出任何請求。','The network log cannot be written, so no request was made.','Le journal réseau ne peut pas être écrit ; aucune requête n’a été envoyée.','No se puede escribir el registro de red, así que no se hizo ninguna solicitud.','Sare-egunkaria ezin da idatzi; ez da eskaerarik egin.','No es pot escriure el registre de xarxa; no s’ha fet cap sol·licitud.'],
openSettings:['打开设置','開啟設定','Open Settings','Ouvrir les réglages','Abrir Ajustes','Ireki ezarpenak','Obre Configuració'],
networkLog:['网络日志','網路日誌','Network log','Journal réseau','Registro de red','Sare-egunkaria','Registre de xarxa'],
logNote:['日志只保存在这台计算机上。','日誌只保存在這台電腦上。','The log stays on this computer.','Le journal reste sur cet ordinateur.','El registro se queda en este equipo.','Egunkaria ordenagailu honetan geratzen da.','El registre es queda en aquest ordinador.'],
clearLog:['清空日志','清空日誌','Clear log','Effacer le journal','Borrar registro','Garbitu egunkaria','Esborra el registre'],
empty:['尚无对外请求记录。','尚無對外請求記錄。','No outside request has been recorded.','Aucune requête externe n’a été enregistrée.','No se ha registrado ninguna solicitud externa.','Ez da kanpoko eskaerarik erregistratu.','No s’ha registrat cap sol·licitud externa.'],
time:['时间','時間','Time','Heure','Hora','Ordua','Hora'],
host:['主机','主機','Host','Hôte','Servidor','Ostalaria','Servidor'],
purpose:['用途','用途','Purpose','Finalité','Finalidad','Helburua','Finalitat'],
outcome:['结果','結果','Outcome','Résultat','Resultado','Emaitza','Resultat'],
outcomeOk:['完成','完成','Completed','Terminé','Completado','Osatua','Completat'],
outcomeTimeout:['超时','逾時','Timed out','Délai dépassé','Tiempo agotado','Denbora-muga','Temps esgotat'],
outcomeError:['失败','失敗','Failed','Échec','Fallido','Huts egin du','Ha fallat'],
outcomeRefusedHost:['主机被拒绝','主機被拒絕','Host refused','Hôte refusé','Servidor rechazado','Ostalaria baztertua','Servidor refusat'],
outcomeRefusedOffline:['离线模式拒绝','離線模式拒絕','Refused offline','Refusé (hors ligne)','Rechazado (sin conexión)','Baztertua (lineaz kanpo)','Refusat (fora de línia)'],
outcomeConnection:['已建立连接','已建立連線','Connection opened','Connexion ouverte','Conexión abierta','Konexioa irekita','Connexió oberta'],
saveFailed:['离线模式未能保存。','離線模式未能儲存。','The offline setting could not be saved.','Le réglage hors ligne n’a pas pu être enregistré.','No se pudo guardar el ajuste de modo sin conexión.','Lineaz kanpoko ezarpena ezin izan da gorde.','No s’ha pogut desar la configuració fora de línia.'],
loadFailed:['无法读取网络设置。','無法讀取網路設定。','The network settings could not be read.','Les réglages réseau n’ont pas pu être lus.','No se pudieron leer los ajustes de red.','Ezin izan dira sare-ezarpenak irakurri.','No s’han pogut llegir els ajustos de xarxa.'],
logFailed:['无法读取网络日志。','無法讀取網路日誌。','The network log could not be read.','Le journal réseau n’a pas pu être lu.','No se pudo leer el registro de red.','Ezin izan da sare-egunkaria irakurri.','No s’ha pogut llegir el registre de xarxa.'],
};
const idx=()=>Math.max(0,locales.indexOf(window.OryviaI18n?.locale));
const t=key=>C[key]?.[idx()]??C[key]?.[2]??key;
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const REASON={NETWORK_OFFLINE:'offlineReason',NETWORK_HOST_NOT_ALLOWED:'hostNotAllowed',NETWORK_LOG_UNAVAILABLE:'logUnavailable'};
const OUTCOME={ok:'outcomeOk',timeout:'outcomeTimeout',error:'outcomeError',refused_host:'outcomeRefusedHost',refused_offline:'outcomeRefusedOffline',connection_opened:'outcomeConnection'};
const state={offline:null,loaded:false,loading:null,busy:false,error:'',entries:[],logError:'',mounted:null};
const isOffline=()=>state.offline===true;
const callApi=(path,body)=>(typeof api==='function'?api(path,body):Promise.reject(Error('api unavailable')));

function changed(){window.dispatchEvent(new CustomEvent('oryvia-network-changed',{detail:{offline:state.offline}}))}

// Reads the switch from the engine. A failure leaves the state unknown, so requests are not blocked by the page.
function load(){
  if(state.loading)return state.loading;
  state.loading=(async()=>{
    try{const value=await callApi('/api/network/settings');state.offline=value?.offline===true;state.loaded=true;state.error='';changed()}
    catch{state.error=t('loadFailed');paint()}
    finally{state.loading=null}
  })();
  return state.loading;
}
function ensure(){if(!state.loaded&&!state.loading)load()}

async function setOffline(value){
  if(state.busy)return;
  state.busy=true;state.error='';paint();
  try{const reply=await callApi('/api/network/settings',{offline:Boolean(value)});state.offline=reply?.offline===true;state.loaded=true}
  catch{state.error=t('saveFailed')}
  finally{state.busy=false;changed();paint()}
}
async function refreshLog(){
  try{const reply=await callApi('/api/network/log');state.entries=Array.isArray(reply?.entries)?reply.entries:[];state.logError=''}
  catch{state.logError=t('logFailed')}
  paint();
}
async function clearLog(){
  try{await callApi('/api/network/log/clear',{});state.entries=[];state.logError=''}
  catch{state.logError=t('logFailed')}
  paint();
}

// The reason a refused request should show. Uses the code when the server gives one; otherwise the
// English sentence in the message; otherwise, while offline mode is on, the offline reason (the only refusal
// the gate makes for a configured host). Returns null for any other failure, which keeps its own message.
function reasonFor(code){const key=REASON[code];return key?t(key):null}
function refusal(error){
  const message=String(error?.message??error??'');
  const code=(typeof error?.code==='string'&&/^NETWORK_[A-Z_]+$/.test(error.code))?error.code:((message.match(/^(NETWORK_[A-Z_]+)\b/)||[])[1]||null);
  if(code)return reasonFor(code);
  if(/Offline mode is on/.test(message))return reasonFor('NETWORK_OFFLINE');
  if(isOffline())return reasonFor('NETWORK_OFFLINE');
  return null;
}
function refusalMarkup(reason,role='alert'){
  return '<div class="net-offline" role="'+role+'"><p>'+e(reason)+'</p>'+(isOffline()?'<button type="button" class="button small" data-net-open>'+e(t('openSettings'))+'</button>':'')+'</div>';
}
function offlineLine(){return isOffline()?refusalMarkup(t('offlineReason'),'status'):''}

function outcomeText(outcome){
  const value=String(outcome??'');
  if(OUTCOME[value])return t(OUTCOME[value]);
  if(/^http_\d+$/.test(value))return 'HTTP '+value.slice(5);
  if(/^exit_\d+$/.test(value))return 'exit '+value.slice(5);
  return value;
}
function timeText(value){const date=new Date(value);return Number.isNaN(date.getTime())?String(value??''):date.toLocaleString()}

function sectionMarkup(){
  const rows=state.entries.map(entry=>'<tr><td>'+e(timeText(entry.t))+'</td><td>'+e(entry.host)+'</td><td>'+e(entry.purpose)+'</td><td>'+e(outcomeText(entry.outcome))+'</td></tr>').join('');
  return '<section class="settings-network" id="oryviaNetworkSection" aria-labelledby="oryviaNetworkTitle">'
   +'<h3 id="oryviaNetworkTitle">'+e(t('title'))+'</h3>'
   +'<label class="settings-switch"><input type="checkbox" id="oryviaOfflineSwitch"'+(isOffline()?' checked':'')+((state.busy||!state.loaded)?' disabled':'')+'><span><strong>'+e(t('title'))+'</strong><small>'+e(t('intro'))+'</small></span></label>'
   +(state.error?'<p class="settings-status" role="status">'+e(state.error)+'</p>':'')
   +'<h3>'+e(t('networkLog'))+'</h3><p class="settings-local-note">'+e(t('logNote'))+'</p>'
   +(state.logError?'<p role="alert">'+e(state.logError)+'</p>':'')
   +(rows?'<div class="net-log-wrap"><table class="net-log"><thead><tr><th scope="col">'+e(t('time'))+'</th><th scope="col">'+e(t('host'))+'</th><th scope="col">'+e(t('purpose'))+'</th><th scope="col">'+e(t('outcome'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>'+e(t('empty'))+'</p>')
   +'<div class="settings-actions"><button type="button" class="button" id="oryviaClearLog">'+e(t('clearLog'))+'</button></div>'
   +'</section>';
}
function bind(panel){
  panel.querySelector('#oryviaOfflineSwitch')?.addEventListener('change',event=>setOffline(event.target.checked));
  panel.querySelector('#oryviaClearLog')?.addEventListener('click',()=>clearLog());
}
// Mounted into the settings dialog each time it opens. Re-rendering keeps focus on the switch.
function mount(panel){
  if(!panel)return;
  state.mounted=panel;
  ensure();
  refreshLog();
  paint();
}
function paint(){
  const panel=state.mounted;
  if(!panel||!panel.isConnected)return;
  const focusId=document.activeElement?.id||'';
  panel.querySelector('#oryviaNetworkSection')?.remove();
  const holder=document.createElement('div');
  holder.innerHTML=sectionMarkup();
  const section=holder.children[0];
  panel.append(section);
  bind(section);
  if(focusId)section.querySelector('#'+focusId)?.focus?.({preventScroll:true});
}

window.addEventListener('oryvia-language-changed',paint);
document.addEventListener('click',event=>{
  if(event.target?.closest?.('[data-net-open]'))window.OryviaSettings?.open?.();
});

window.OryviaNetworkPolicy=Object.freeze({
  ensure,load,isOffline,setOffline,refreshLog,clearLog,mount,
  refusal,reasonFor,offlineLine,refusalMarkup,
  status:()=>({offline:state.offline,loaded:state.loaded}),
  texts:C
});
})();
