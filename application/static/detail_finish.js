/* Arrange the original intake controls without changing their values/listeners. */
(()=>{'use strict';if(window.OryviaDetailFinish)return;const app=document.getElementById('app');if(!app)return;
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={additional:['补充输入类型','補充輸入類型','Additional input types','Types d’entrée complémentaires','Tipos de entrada adicionales','Sarrera mota gehigarriak','Tipus d’entrada addicionals']};
let queued=false,expanded=false;
const t=k=>words[k][Math.max(0,locales.indexOf(window.OryviaI18n?.locale))];
function arrange(){
 const page=app.querySelector('.data-intake');if(!page)return;
 const types=page.querySelector('.intake-types');if(!types||types.closest('.detail-intake-more'))return;
 if(types.dataset.detailGrouped==='true'){const summary=page.querySelector('.detail-intake-more>summary');if(summary&&summary.firstChild?.nodeValue!==t('additional'))summary.firstChild.nodeValue=t('additional');return}
 const secondary=[...types.querySelectorAll(':scope>button')].filter(b=>!['phenotype','genotype','haplotype','gwas','annotation'].includes(b.dataset.ir));
 if(!secondary.length)return;
 const fold=document.createElement('details');fold.className='detail-intake-more';fold.setAttribute('data-no-i18n','');fold.open=expanded||secondary.some(b=>b.getAttribute('aria-pressed')==='true');
 const summary=document.createElement('summary');summary.append(document.createTextNode(t('additional')));fold.append(summary);
 const group=document.createElement('div');group.className='intake-types';secondary.forEach(b=>group.append(b));fold.append(group);types.after(fold);types.dataset.detailGrouped='true';fold.addEventListener('toggle',()=>expanded=fold.open);
}
function schedule(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;arrange()})}
new MutationObserver(schedule).observe(app,{childList:true,subtree:true});window.addEventListener('oryvia-language-changed',schedule);window.OryviaDetailFinish={arrange};schedule();
})();
