// Short academic titles for the entry and workbench; dictionary source keys remain traceable.
(() => {
 const keys=['从一株水稻，','走向一个','可验证的发现。','响应有差异。','解释需要','材料与证据。','让效应的','强度与边界，','一起被看见。','选择一项任务。','从生物学问题，走到可检查的证据。','让公式随参数变化。'];
 const rows={
 'zh-Hans':['遗传效应研究','遗传效应与','候选比较','样本与响应','效应方向与','遗传背景','后验效应','可信区间与','稳定性','研究工作台','生物学问题与证据','公式与参数'],
 'zh-Hant':['遺傳效應研究','遺傳效應與','候選比較','樣本與反應','效應方向與','遺傳背景','後驗效應','可信區間與','穩定性','研究工作臺','生物學問題與證據','公式與參數'],
 en:['Genetic effect research','Genetic effects and','candidate comparison','Samples and responses','Effect direction and','genetic background','Posterior effects','Credible intervals and','stability','Research workbench','Biological questions and evidence','Formulas and parameters'],
 fr:['Étude des effets génétiques','Effets génétiques et','comparaison des candidats','Échantillons et réponses','Sens de l’effet et','fond génétique','Effets a posteriori','Intervalles de crédibilité et','stabilité','Espace de recherche','Questions biologiques et preuves','Formules et paramètres'],
 es:['Estudio de efectos genéticos','Efectos genéticos y','comparación de candidatos','Muestras y respuestas','Dirección del efecto y','fondo genético','Efectos posteriores','Intervalos de credibilidad y','estabilidad','Entorno de investigación','Preguntas biológicas y evidencia','Fórmulas y parámetros'],
 'eu-BI':['Efektu genetikoen ikerketa','Efektu genetikoak eta','hautagaien konparazinoa','Laginak eta erantzunak','Efektuaren norabidea eta','oinarri genetikoa','A posteriori efektuak','Sinesgarritasun-tarteak eta','egonkortasuna','Ikerketa-laneremua','Galdera biologikoak eta ebidentzia','Formulak eta parametroak'],
 ca:['Estudi dels efectes genètics','Efectes genètics i','comparació de candidats','Mostres i respostes','Direcció de l’efecte i','fons genètic','Efectes posteriors','Intervals de credibilitat i','estabilitat','Entorn de recerca','Preguntes biològiques i evidència','Fórmules i paràmetres']
 };
 window.OryviaAcademicCopy=Object.fromEntries(Object.entries(rows).map(([locale,values])=>[locale,Object.fromEntries(keys.map((key,i)=>[key,values[i]]))]));
})();
