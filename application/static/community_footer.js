/* Contribution links and local feedback remain available in the workstation footer. */
(() => {
'use strict';
const EMAIL='yuedong02@outlook.com';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 community:['参与与贡献','參與與貢獻','Participate & contribute','Participer et contribuer','Participar y contribuir','Parte hartu eta ekarpenak egin','Participa i contribueix'],
 title:['一起完善 ORYVIA','一起完善 ORYVIA','Shape ORYVIA with us','Améliorons ORYVIA ensemble','Mejoremos ORYVIA juntos','Hobetu daigun ORYVIA alkarregaz','Millorem ORYVIA plegats'],
 intro:['反馈问题、分享方法与示例，或交流研究合作。','回報問題、分享方法與範例，或交流研究合作。','Report an issue, share a method or example, or discuss research collaboration.','Signalez un problème, partagez une méthode ou un exemple, ou proposez une collaboration scientifique.','Comunica un problema, comparte un método o ejemplo, o propón una colaboración científica.','Jakinarazo arazo bat, partekatu metodo edo adibide bat, edo proposatu ikerketa-lankidetza.','Comunica un problema, comparteix un mètode o exemple, o proposa una col·laboració científica.'],
 feedback:['反馈问题','回報問題','Report an issue','Signaler un problème','Comunicar un problema','Arazo bat jakinarazo','Comunica un problema'],
 feedbackDesc:['页面、操作或分析结果中的问题。','頁面、操作或分析結果中的問題。','Problems with a page, workflow or analysis output.','Problèmes de page, de procédure ou de résultat d’analyse.','Problemas de interfaz, proceso o resultados.','Interfazeko, lan-prozesuko edo analisiko arazoak.','Problemes d’interfície, procés o resultats.'],
 contribute:['分享方法与示例','分享方法與範例','Share methods & examples','Partager des méthodes et exemples','Compartir métodos y ejemplos','Partekatu metodoak eta adibideak','Comparteix mètodes i exemples'],
 contributeDesc:['计算方法、示例数据与使用经验。','計算方法、範例資料與使用經驗。','Computational methods, example datasets and practical experience.','Méthodes de calcul, jeux de données d’exemple et retours d’expérience.','Métodos de cálculo, datos de ejemplo y experiencia práctica.','Kalkulu-metodoak, adibide-datuak eta erabilera-esperientzia.','Mètodes de càlcul, dades d’exemple i experiència pràctica.'],
 collaborate:['研究合作','研究合作','Research collaboration','Collaboration scientifique','Colaboración científica','Ikerketa-lankidetza','Col·laboració científica'],
 collaborateDesc:['应用研究、方法验证与功能开发。','應用研究、方法驗證與功能開發。','Applied research, method validation and feature development.','Recherche appliquée, validation de méthodes et développement.','Investigación aplicada, validación de métodos y desarrollo.','Ikerketa aplikatua, metodoen baliozkotzea eta garapena.','Recerca aplicada, validació de mètodes i desenvolupament.'],
 email:['邮箱','電子郵件','Email','Courriel','Correo','Helbide elektronikoa','Correu'],
 copy:['复制邮箱','複製郵箱','Copy email','Copier l’adresse','Copiar correo','Kopiatu helbidea','Copia el correu'],
 copied:['邮箱已复制。','郵箱已複製。','Email copied.','Adresse copiée.','Correo copiado.','Helbidea kopiatu da.','Correu copiat.'],
 copyFail:['请选中邮箱后复制。','請選取郵箱後複製。','Select the email address to copy it.','Sélectionnez l’adresse pour la copier.','Selecciona la dirección para copiarla.','Aukeratu helbidea kopiatzeko.','Selecciona l’adreça per copiar-la.'],
 draft:['选择主题，打开邮件草稿。','選擇主題，開啟郵件草稿。','Choose a topic to open an email draft.','Choisissez un sujet pour ouvrir un brouillon.','Elige un tema para abrir un borrador.','Aukeratu gaia posta-zirriborroa zabaltzeko.','Tria un tema per obrir un esborrany.'],
 details:['具体内容：','詳細內容：','Details:','Détails :','Detalles:','Xehetasunak:','Detalls:'],
 close:['关闭','關閉','Close','Fermer','Cerrar','Itxi','Tanca'],
 allFeedback:['查看全部反馈','查看全部回饋','View all feedback','Voir tous les retours','Ver todos los comentarios','Ikusi iritzi guztiak','Mostra tots els comentaris'],
};
const locale=()=>window.OryviaI18n?.locale||'zh-Hans',t=k=>words[k][Math.max(0,locales.indexOf(locale()))];
const icon=(paths)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths+'</svg>';
const icons={mail:icon('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/>'),arrow:icon('<path d="M6 18 18 6M7 6h11v11"/>'),forward:icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),copy:icon('<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V3H3v13h5"/>'),close:icon('<path d="m6 6 12 12M18 6 6 18"/>'),feedback:icon('<path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M8 9h8M8 13h5"/>'),contribute:icon('<path d="M5 4h14v16H5zM9 8h6M9 12h6M9 16h3"/>'),collaborate:icon('<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20v-2a6 6 0 0 1 12 0v2M15 15a4 4 0 0 1 7 3v2"/>')};
const footer=document.querySelector('.shell>footer');if(!footer)return;
const bar=document.createElement('div');bar.className='cc-footer';bar.dataset.noI18n='';
bar.innerHTML='<button type="button" class="cc-community-open">'+icons.mail+'<span data-cc-text="community"></span>'+icons.forward+'</button>';
footer.appendChild(bar);
const community=document.createElement('dialog');community.id='oryviaCommunityDialog';community.className='cc-dialog';community.dataset.noI18n='';community.setAttribute('aria-labelledby','ccCommunityTitle');
community.innerHTML='<div class="cc-dialog-head"><h2 id="ccCommunityTitle" data-cc-text="title"></h2><button type="button" class="cc-close">'+icons.close+'</button></div><div class="cc-dialog-body"><p class="cc-intro" data-cc-text="intro"></p><div class="cc-topics">'+['feedback','contribute','collaborate'].map(k=>'<a class="cc-topic" data-cc-topic="'+k+'"><span class="cc-topic-icon">'+icons[k]+'</span><span><strong data-cc-text="'+k+'"></strong><small data-cc-text="'+k+'Desc"></small></span>'+icons.arrow+'</a>').join('')+'</div><p class="cc-draft" data-cc-text="draft"></p><div class="cc-email-row"><div><small data-cc-text="email"></small><a class="cc-email" href="mailto:'+EMAIL+'">'+EMAIL+'</a></div><button type="button" class="cc-copy">'+icons.copy+'<span data-cc-text="copy"></span></button></div><p class="cc-status" role="status" aria-live="polite"></p><button type="button" class="button" data-cc-feedback data-cc-text="allFeedback"></button></div>';
document.body.append(community);
function refresh(){
  for(const root of [bar,community])for(const el of root.querySelectorAll('[data-cc-text]'))el.textContent=t(el.dataset.ccText);
  community.querySelector('.cc-close').setAttribute('aria-label',t('close'));
  for(const link of community.querySelectorAll('[data-cc-topic]'))link.href='mailto:'+EMAIL+'?subject='+encodeURIComponent('ORYVIA · '+t(link.dataset.ccTopic))+'&body='+encodeURIComponent(t('details'));
}
function open(){if(!community.open)community.showModal();refresh();community.querySelector('.cc-close').focus();}
bar.querySelector('.cc-community-open').addEventListener('click',open);
community.querySelector('.cc-close').addEventListener('click',()=>community.close());
community.querySelector('[data-cc-feedback]').addEventListener('click',()=>{community.close();goto('feedback');});
community.querySelector('.cc-copy').addEventListener('click',async()=>{const status=community.querySelector('.cc-status');try{await navigator.clipboard.writeText(EMAIL);status.textContent=t('copied')}catch{const range=document.createRange();range.selectNodeContents(community.querySelector('.cc-email'));const selection=getSelection();selection.removeAllRanges();selection.addRange(range);status.textContent=t('copyFail')}});
community.addEventListener('close',()=>{community.querySelector('.cc-status').textContent='';});
window.OryviaCommunity={open,close:()=>community.close(),refresh};
window.addEventListener('oryvia-language-changed',refresh);refresh();
})();
