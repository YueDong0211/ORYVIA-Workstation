"""Optional, explicitly enabled LAN browser pairing; computation stays on host."""
from __future__ import annotations
import hashlib, hmac, ipaddress, json, secrets, socket, threading, time
from http.cookies import SimpleCookie, CookieError
from urllib.parse import urlparse
from workstation_errors import input_error

PAIR_PAGE='''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ORYVIA · Connect</title><style>*{box-sizing:border-box}body{margin:0;background:#081c16;color:#e5ebdc;font:16px/1.7 system-ui;min-height:100svh;display:grid;place-items:center;padding:24px}main{width:min(100%,440px);padding:30px;border:1px solid #48654e;border-radius:20px;background:#122b21}h1{font:28px Georgia;letter-spacing:5px}p{color:#c4d1bd}select{font:inherit;color:inherit;background:#122b21;border:1px solid #6c876b;border-radius:6px;padding:4px 8px;max-width:100%}input,button{font:inherit;width:100%;min-height:48px;border-radius:10px;padding:12px;margin:8px 0}input{background:#071a13;border:1px solid #6c876b;color:white;letter-spacing:8px}button{background:#d6dfb4;color:#17311c;border:0;cursor:pointer}#status{min-height:3em;font-size:14px}</style></head><body><main><h1>ORYVIA</h1><select id="language" aria-label="Language"><option value="en">English</option><option value="zh-Hans">简体中文</option><option value="zh-Hant">繁體中文</option><option value="fr">Français</option><option value="es">Español</option><option value="ca">Català</option><option value="eu">Euskara</option></select><h2 id="title">Connect to your workstation</h2><p id="intro">Read the pairing code on the computer. Analyses run on that computer.</p><form><label id="label" for="code">Six-digit pairing code</label><input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required autofocus><button id="submit">Connect</button></form><p id="status" role="status"></p></main><script>
const dict={zh:['连接电脑工作站','在电脑的手机访问窗口读取配对码。分析在电脑运行。','六位配对码','连接','配对未完成，请检查配对码或稍后重试。'],en:['Connect to your workstation','Read the pairing code on the computer. Analyses run on that computer.','Six-digit pairing code','Connect','Pairing failed. Check the code or try again later.'],fr:['Connexion au poste de travail','Consultez le code sur l’ordinateur. Les analyses y sont exécutées.','Code à six chiffres','Connexion','Échec de connexion. Vérifiez le code ou réessayez plus tard.'],es:['Conectar con la estación','Consulte el código en el ordenador. Los análisis se ejecutan allí.','Código de seis cifras','Conectar','Compruebe el código o inténtelo más tarde.'],ca:['Connexió amb l’estació','Consulteu el codi a l’ordinador. Les anàlisis s’hi executen.','Codi de sis xifres','Connecta','Comproveu el codi o torneu-ho a provar més tard.'],eu:['Lan-estazinora konektau','Irakurri kodea ordenagailuan. Analisiak bertan egiten dira.','Sei zifrako kodea','Konektau','Egiaztatu kodea edo saiatu barriro geroago.']};
dict['zh-Hans']=dict.zh;
dict['zh-Hant']=['連接電腦工作站','在電腦的手機存取視窗讀取配對碼。分析在電腦執行。','六位配對碼','連接','配對未完成，請檢查配對碼或稍後重試。'];
const picker=document.getElementById('language');
function renderLanguage(value) {
  const language=Array.from(picker.options).some(option=>option.value===value)?value:'en';
  picker.value=language;
  document.documentElement.lang=language;
  const labels=dict[language];
  ['title','intro','label','submit'].forEach((id,index)=>document.getElementById(id).textContent=labels[index]);
  if(document.getElementById('status').textContent)document.getElementById('status').textContent=labels[4];
}
let preferred;
try { preferred=localStorage.getItem('oryvia-locale'); } catch {}
renderLanguage(preferred);
picker.addEventListener('change',()=>{
  renderLanguage(picker.value);
  try { localStorage.setItem('oryvia-locale',picker.value); } catch {}
});
document.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=document.getElementById('submit');b.disabled=true;try{const r=await fetch('/mobile/pair',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:document.getElementById('code').value})});if(!r.ok)throw Error();location.replace('/');}catch(e){document.getElementById('status').textContent=dict[picker.value][4];}finally{b.disabled=false}};
</script></body></html>'''

class MobileAccess:
    def __init__(self):
        self.lock=threading.RLock();self.server=None;self.sessions={};self.attempts={};self.code=None;self.expires=0;self.hosts=set();self.urls=[];self.cookie=''

    @staticmethod
    def addresses():
        found=set()
        try:
            for entry in socket.getaddrinfo(socket.gethostname(),None,socket.AF_INET):
                ip=ipaddress.ip_address(entry[4][0])
                if ip.is_private and not ip.is_loopback and not ip.is_link_local:found.add(str(ip))
        except OSError:pass
        return sorted(found)

    def status(self,computer=True):
        if not computer:return {'client':'phone','enabled':self.server is not None}
        with self.lock:
            now=time.time();self.sessions={k:v for k,v in self.sessions.items() if v['expires']>now}
            return {'client':'computer','enabled':self.server is not None,'urls':list(self.urls),'code':self.code if self.expires>now else None,'code_expires_at':self.expires if self.server else None,'connected_devices':len(self.sessions)}

    def start(self,factory,handler):
        with self.lock:
            if self.server:
                if self.expires<=time.time():self.code=f'{secrets.randbelow(1000000):06d}';self.expires=time.time()+600
                return self.status()
            ips=self.addresses()
            if not ips:raise input_error('mobile_network')
            server=factory(('0.0.0.0',0),handler);server.is_mobile=True
            self.server=server;self.hosts=set(ips)|{'127.0.0.1','localhost'}
            self.urls=[f'http://{ip}:{server.server_port}' for ip in ips]
            self.code=f'{secrets.randbelow(1000000):06d}';self.expires=time.time()+600
            self.cookie='oryvia_mobile_'+secrets.token_hex(6);self.sessions={};self.attempts={}
            threading.Thread(target=server.serve_forever,name='ORYVIA-mobile',daemon=True).start()
            return self.status()

    def close(self):
        with self.lock:
            server=self.server;self.server=None;self.code=None;self.expires=0;self.sessions={};self.hosts=set();self.urls=[]
        if server:server.shutdown();server.server_close()
        return self.status()

    def valid_host(self,handler):
        try:
            u=urlparse('http://'+handler.headers.get('Host',''))
            return self.server is handler.server and u.username is None and u.hostname in self.hosts and u.port==handler.server.server_port
        except ValueError:return False

    @staticmethod
    def valid_origin(handler):
        origin=handler.headers.get('Origin')
        return (origin is None or origin=='http://'+handler.headers.get('Host','')) and handler.headers.get('Sec-Fetch-Site')!='cross-site'

    def session(self,handler):
        try:
            c=SimpleCookie();c.load(handler.headers.get('Cookie',''));value=c[self.cookie].value
            key=hashlib.sha256(value.encode()).hexdigest()
        except (KeyError,ValueError,CookieError):return None
        with self.lock:
            current=self.sessions.get(key)
            if current and current['expires']>time.time():return current
            self.sessions.pop(key,None);return None

    def pair(self,handler):
        if not self.valid_host(handler) or not self.valid_origin(handler):return handler.send({'error':'Connection origin rejected'},403)
        try:
            size=int(handler.headers.get('Content-Length','0'))
            if not 0<size<=1024:return handler.send({'error':'Pairing request too large'},413)
            payload=json.loads(handler.rfile.read(size))
            if not isinstance(payload,dict):return handler.send({'error':'Invalid pairing request'},400)
            code=str(payload.get('code',''))
            if len(code)!=6 or not code.isascii() or not code.isdigit():code=''
        except (ValueError,TypeError):return handler.send({'error':'Invalid pairing request'},400)
        now=time.time();peer=handler.client_address[0]
        with self.lock:
            self.attempts={ip:[t for t in ts if now-t<60] for ip,ts in self.attempts.items() if any(now-t<60 for t in ts)}
            attempts=self.attempts.setdefault(peer,[])
            if len(self.attempts)>256 or len(attempts)>=5 or sum(map(len,self.attempts.values()))>=30:return handler.send({'error':'Try pairing again later'},429)
            attempts.append(now)
            if self.expires<=now or not self.code or not hmac.compare_digest(code,self.code):return handler.send({'error':'Pairing code invalid or expired'},403)
            self.sessions={k:v for k,v in self.sessions.items() if v['expires']>now}
            if len(self.sessions)>=16:return handler.send({'error':'Maximum connected devices reached'},429)
            secret=secrets.token_urlsafe(32);self.sessions[hashlib.sha256(secret.encode()).hexdigest()]={'expires':now+28800,'csrf':secrets.token_urlsafe(32)}
            cookie=f'{self.cookie}={secret}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800'
        return handler.send({'paired':True},headers={'Set-Cookie':cookie})

    def gate_get(self,handler,path):
        if not self.valid_host(handler):handler.send({'error':'Host not allowed'},403);return False
        if self.session(handler):return True
        if path in ('/','/mobile/pair'):handler.send(PAIR_PAGE.encode('utf8'),ctype='text/html; charset=utf-8')
        else:handler.send({'error':'Pair the phone with the workstation first.', 'translations':{'zh-Hans':'请先在手机上完成配对。'}, 'pairing_required':True},401)
        return False

MOBILE=MobileAccess()
