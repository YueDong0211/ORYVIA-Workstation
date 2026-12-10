/* Saved outputs are reopened from disk; browser state is never treated as a run. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
 openingResult:['正在读取本地结果…','正在讀取本機結果…','Opening the local result…','Ouverture du résultat local…','Abriendo el resultado local…','Tokiko emaitza irekitzen…','S’està obrint el resultat local…'],
 openFailed:['结果暂时无法打开，可再次点击重试。','結果暫時無法開啟，可再按一次重試。','This result could not be opened. Select it again to retry.','Impossible d’ouvrir ce résultat. Sélectionnez-le à nouveau pour réessayer.','No se pudo abrir el resultado. Selecciónalo de nuevo para reintentar.','Ezin izan da emaitza ireki. Hautatu berriro beste behin saiatzeko.','No s’ha pogut obrir el resultat. Torna’l a seleccionar per reintentar-ho.'],
 'genome-comparison':['组装与基因树','組裝與基因樹','Assemblies and gene trees','Assemblages et arbres de gènes','Ensamblajes y árboles génicos','Muntaketak eta gene-zuhaitzak','Assemblatges i arbres gènics'],
 'method-library':(globalThis.OryviaRoutes?.names('method-library')||[]),
 'research-extensions':(globalThis.OryviaRoutes?.names('research-extensions')||[]),
 restore:['恢复数据','恢復資料','Restore inputs','Restaurer les données','Restaurar entradas','Berreskuratu sarrerak','Restaura les entrades'],
 progress:['查看进度','檢視進度','View progress','Voir la progression','Ver progreso','Ikusi aurrerapena','Mostra el progrés'],
 wait:['请等待当前计算结束。','請等待目前計算結束。','Wait for the current calculation to finish.','Attendez la fin du calcul en cours.','Espere a que termine el cálculo actual.','Itxaron uneko kalkulua amaitu arte.','Espereu que acabi el càlcul actual.'],
 title:(globalThis.OryviaRoutes?.names('history')||[]),
 intro:['按分析类型查找已保存结果，继续查看、作图或下载。','依分析類型查找已儲存結果，繼續檢視、作圖或下載。','Find saved results by analysis type. Reopen, plot or download them.','Retrouvez les résultats par type d’analyse. Ouvrez, visualisez ou téléchargez-les.','Busque resultados por tipo de análisis. Abra, visualice o descárguelos.','Bilatu emaitzak analisi motaren arabera. Ireki, irudikatu edo deskargau.','Cerca resultats per tipus d’anàlisi. Obre’ls, representa’ls o descarrega’ls.'],
 all:['全部分析','全部分析','All analyses','Toutes les analyses','Todos los análisis','Analisi guztiak','Totes les anàlisis'],
 native:(globalThis.OryviaRoutes?.names('data')||[]),
 workflow:(globalThis.OryviaRoutes?.names('workflow')||[]),
 'gwas-import':(globalThis.OryviaRoutes?.names('gwas')||[]),
 'gwas-posterior':['GWAS 后验效应','GWAS 後驗效應','GWAS posterior effects','Effets a posteriori GWAS','Efectos posteriores GWAS','GWAS efektu posteriorrak','Efectes posteriors GWAS'],
 'gwas-figures':['GWAS 图形','GWAS 圖形','GWAS figures','Figures GWAS','Figuras GWAS','GWAS irudiak','Figures GWAS'],
 'genomic-annotation':(globalThis.OryviaRoutes?.names('genomic')||[]),
 crossdisciplinary:(globalThis.OryviaRoutes?.names('crossdisciplinary')||[]),
 'environment-structure':(globalThis.OryviaRoutes?.names('environment-structure')||[]),
 'read-mapping':(globalThis.OryviaRoutes?.names('read-mapping')||[]),
 'phenotype-graph':(globalThis.OryviaRoutes?.names('phenotype-graph')||[]),
 complete:['已完成','已完成','Completed','Terminée','Completado','Amaituta','Completat'],
 partial:['部分完成','部分完成','Partially completed','Partiellement terminée','Parcialmente completado','Zati bat amaituta','Parcialment completat'],
 failed:['运行失败','執行失敗','Failed','Échec','Fallido','Huts egin dau','Fallat'],
 running:['运行中','執行中','Running','En cours','En curso','Exekutetan','En curs'],
 queued:['等待计算','等待計算','Queued','En attente','En espera','Zain','En espera'],
 unreadable:['记录无法读取','紀錄無法讀取','Unreadable record','Enregistrement illisible','Registro ilegible','Erregistroa ezin da irakurri','Registre il·legible'],
 unknown:['状态未记录','狀態未記錄','Status unrecorded','État non enregistré','Estado no registrado','Egoera ez dago gordeta','Estat no registrat'],
 open:['打开结果','開啟結果','Open result','Ouvrir','Abrir resultado','Ireki emaitza','Obre el resultat'],
 download:['下载结果包','下載結果包','Download results','Télécharger','Descargar resultados','Deskargau emaitzak','Descarrega resultats'],
 refresh:['刷新记录','重新整理','Refresh','Actualiser','Actualizar','Eguneratu','Actualitza'],
 search:['方法、名称、编号或备注','方法、名稱、編號或備註','Method, name, ID or note','Méthode, nom, identifiant ou note','Método, nombre, ID o nota','Metodoa, izena, IDa edo oharra','Mètode, nom, ID o nota'],
 empty:['当前筛选下没有记录。','目前篩選下沒有紀錄。','No records match these filters.','Aucun résultat pour ces filtres.','Ningún registro coincide.','Ez dago iragazkiekin bat datorren erregistrorik.','Cap registre coincideix.'],
 previous:['上一页','上一頁','Previous','Précédente','Anterior','Aurrekoa','Anterior'],
 next:['下一页','下一頁','Next','Suivante','Siguiente','Hurrengoa','Següent'],
 back:['返回记录','返回紀錄','Back to records','Retour aux analyses','Volver a registros','Itzuli erregistroetara','Torna als registres'],
 count:['条记录','筆紀錄','records','enregistrements','registros','erregistro','registres'],
 loadError:['部分记录未能读取，可刷新重试。','部分紀錄無法讀取，可重新整理。','Some records could not be loaded. Refresh to retry.','Certains enregistrements sont indisponibles. Actualisez.','No se pudieron cargar algunos registros. Actualice.','Ezin izan dira erregistro batzuk kargau. Eguneratu.','No s’han pogut carregar alguns registres. Actualitza.']
};
Object.assign(words,{
 purge:['永久删除','永久刪除','Delete permanently','Supprimer définitivement','Eliminar definitivamente','Ezabatu behin betiko','Elimina definitivament'],
 purgeSelected:['永久删除所选','永久刪除所選','Permanently delete selected','Supprimer définitivement la sélection','Eliminar selección definitivamente','Ezabatu aukeratutakoak behin betiko','Elimina definitivament la selecció'],
 emptyTrash:['清空回收站','清空資源回收筒','Empty recycle bin','Vider la corbeille','Vaciar papelera','Hustu birziklatze-ontzia','Buida la paperera'],
 confirmPurge:['永久删除这些分析的结果、图形及任务内文件，无法恢复。原始外部输入文件不会删除；依赖这些记录的重新运行入口将不可用。','永久刪除這些分析的結果、圖形及任務內檔案，無法恢復。外部原始輸入不會刪除；依賴這些紀錄的重跑入口將不可用。','Permanently delete these analyses, figures and files inside their run folders. This cannot be undone. External source inputs remain; replay links depending on these records will no longer work.','Supprimer définitivement ces analyses, figures et fichiers de tâche. Cette action est irréversible. Les entrées externes sont conservées ; les liens de reprise dépendants ne fonctionneront plus.','Eliminar definitivamente estos análisis, figuras y archivos de ejecución. No se puede deshacer. Las entradas externas se conservan; los enlaces de repetición dependientes dejarán de funcionar.','Analisi, irudi eta exekuzio-fitxategi hauek behin betiko ezabatuko dira. Ezin da desegin. Kanpoko sarrerak gordeko dira; mendeko berriz exekutatzeko estekek ez dute funtzionatuko.','Elimina definitivament aquestes anàlisis, figures i fitxers d’execució. No es pot desfer. Les entrades externes es conserven; els enllaços dependents deixaran de funcionar.'],
 purgePartial:['部分文件未能删除。请关闭占用文件后重试；失败项保留在回收站。','部分檔案無法刪除。請關閉占用檔案後重試；失敗項保留於資源回收筒。','Some files could not be deleted. Close files in use and retry; failed items remain in the recycle bin.','Certains fichiers n’ont pas été supprimés. Fermez les fichiers ouverts et réessayez ; les éléments restent dans la corbeille.','No se pudieron eliminar algunos archivos. Cierre los archivos abiertos y reintente; permanecen en la papelera.','Fitxategi batzuk ezin izan dira ezabatu. Itxi erabiltzen ari diren fitxategiak eta saiatu berriro; ontzian geratuko dira.','No s’han pogut eliminar alguns fitxers. Tanqueu els fitxers oberts i torneu-ho a provar; romanen a la paperera.'],
 restoreHelp:['恢复到分析记录。','恢復至分析紀錄。','Restore to saved analyses.','Restaurer dans les analyses enregistrées.','Restaurar en análisis guardados.','Berreskuratu gordetako analisietara.','Restaura a les anàlisis desades.'],
 edit:['编辑','編輯','Edit','Modifier','Editar','Editau','Edita'],
 name:['记录名称','紀錄名稱','Record name','Nom de l’analyse','Nombre del registro','Erregistroaren izena','Nom del registre'],
 note:['备注','備註','Notes','Notes','Notas','Oharrak','Notes'],
 save:['保存','儲存','Save','Enregistrer','Guardar','Gorde','Desa'],
 cancel:['取消','取消','Cancel','Annuler','Cancelar','Utzi','Cancel·la'],
 remove:['删除','刪除','Delete','Supprimer','Eliminar','Ezabatu','Elimina'],
 removeSelected:['删除所选','刪除所選','Delete selected','Supprimer la sélection','Eliminar selección','Ezabatu aukeratutakoak','Elimina la selecció'],
 removeAll:['全部清除','全部清除','Clear all records','Effacer toutes les analyses','Borrar todos los registros','Garbitu erregistro guztiak','Esborra tots els registres'],
 selectFiltered:['选中筛选结果','選取篩選結果','Select filtered records','Sélectionner les analyses filtrées','Seleccionar registros filtrados','Hautatu iragazitako erregistroak','Selecciona els registres filtrats'],
 selectRecord:['选择记录','選擇紀錄','Select record','Sélectionner l’analyse','Seleccionar registro','Aukeratu erregistroa','Selecciona el registre'],
 selected:['已选择','已選取','Selected','Sélectionnées','Seleccionados','Aukeratuta','Seleccionats'],
 trash:['回收站','資源回收筒','Recycle bin','Corbeille','Papelera','Birziklatze-ontzia','Paperera'],
 activeRecords:['分析记录','分析紀錄','Saved analyses','Analyses enregistrées','Análisis guardados','Gordetako analisiak','Anàlisis desades'],
 restoreRecord:['恢复记录','恢復紀錄','Restore record','Restaurer l’analyse','Restaurar registro','Berreskuratu erregistroa','Restaura el registre'],
 restoreSelected:['恢复所选','恢復所選','Restore selected','Restaurer la sélection','Restaurar selección','Berreskuratu aukeratutakoak','Restaura la selecció'],
 confirmTrash:['移入回收站后可恢复。','移入資源回收筒後可恢復。','Records can be restored from the recycle bin.','Les analyses restent récupérables dans la corbeille.','Los registros se pueden restaurar desde la papelera.','Erregistroak birziklatze-ontzitik berreskuratu leitekez.','Els registres es poden restaurar de la paperera.'],
 confirmCount:['将移除的记录','將移除的紀錄','Records to remove','Analyses à retirer','Registros que se eliminarán','Kenduko diran erregistroak','Registres que s’eliminaran'],
 immutable:['可修改名称与备注；分析参数保留在原始记录中。','可修改名稱與備註；分析參數保留於原始紀錄。','Edit the name and notes; analysis parameters remain in the original record.','Modifiez le nom et les notes ; les paramètres restent dans l’analyse d’origine.','Edite nombre y notas; los parámetros permanecen en el registro original.','Editau izena eta oharrak; analisi-parametroak jatorrizko erregistroan geratzen dira.','Editeu nom i notes; els paràmetres romanen al registre original.'],
 busyRecord:['计算中的记录暂不能删除。','計算中的紀錄暫無法刪除。','Running analyses cannot be deleted.','Les analyses en cours ne peuvent pas être supprimées.','No se pueden eliminar análisis en curso.','Exekutetan dagozan analisiak ezin dira ezabatu.','Les anàlisis en curs no es poden eliminar.'],
 managing:['正在保存','正在儲存','Saving','Enregistrement','Guardando','Gordeten','Desant'],
 manageError:['记录未能保存，请刷新后重试。','紀錄無法儲存，請重新整理後重試。','The record could not be saved. Refresh and retry.','Impossible d’enregistrer. Actualisez puis réessayez.','No se pudo guardar. Actualice y reintente.','Ezin izan da gorde. Eguneratu eta saiatu barriro.','No s’ha pogut desar. Actualitzeu i reintenteu.']
});
Object.assign(words,{
 start:['开始分析','開始分析','Start an analysis','Commencer une analyse','Iniciar un análisis','Hasi analisi bat','Inicia una anàlisi'],
 importResults:['导入 GWAS 结果','匯入 GWAS 結果','Import GWAS results','Importer des résultats GWAS','Importar resultados GWAS','Inportau GWAS emaitzak','Importa resultats GWAS'],
 emptyTitle:['还没有保存的分析','尚未儲存分析','No saved analyses yet','Aucune analyse enregistrée','Todavía no hay análisis guardados','Oraindik ez dago gordetako analisirik','Encara no hi ha anàlisis desades'],
 emptyIntro:['导入自己的数据或关联结果，完成分析后会自动出现在这里。','匯入自己的資料或關聯結果，完成分析後會自動顯示於此。','Import your data or association results. Completed analyses appear here automatically.','Importez vos données ou résultats d’association. Les analyses terminées apparaîtront ici.','Importe sus datos o resultados de asociación. Los análisis completados aparecerán aquí.','Inportau zure datuak edo asoziazio-emaitzak. Amaitutako analisiak hemen agertuko dira.','Importeu les vostres dades o resultats d’associació. Les anàlisis completades apareixeran aquí.'],
 noMatchTitle:['没有找到匹配记录','找不到相符紀錄','No matching records','Aucune analyse correspondante','No hay registros coincidentes','Ez dago bat datorren erregistrorik','No hi ha registres coincidents'],
 resetFilters:['重置筛选','重設篩選','Reset filters','Réinitialiser les filtres','Restablecer filtros','Berrezarri iragazkiak','Restableix els filtres'],
 trashEmpty:['回收站为空','資源回收筒是空的','The recycle bin is empty','La corbeille est vide','La papelera está vacía','Birziklatze-ontzia hutsik dago','La paperera és buida'],
 clearSelection:['取消选择','取消選取','Clear selection','Désélectionner','Quitar selección','Kendu aukeraketa','Treu la selecció'],
 loading:['正在读取分析记录…','正在讀取分析紀錄…','Loading saved analyses…','Chargement des analyses…','Cargando análisis guardados…','Gordetako analisiak kargatzen…','S’estan carregant les anàlisis desades…'],
 incompleteTitle:['记录列表尚未完整读取','紀錄清單尚未完整讀取','The record list is incomplete','La liste des analyses est incomplète','La lista de análisis está incompleta','Erregistro-zerrenda osatu gabe dago','La llista d’anàlisis és incompleta'],
 incompleteHelp:['读取失败不代表没有历史记录。请刷新重试；此操作不会删除已保存分析。','讀取失敗不代表沒有歷史紀錄。請重新整理；此操作不會刪除已儲存分析。','A loading failure does not mean no records exist. Refresh to retry; this does not delete saved analyses.','Un échec de chargement ne signifie pas qu’il n’existe aucune analyse. Actualisez pour réessayer ; les analyses enregistrées ne seront pas supprimées.','Un fallo de carga no significa que no existan registros. Actualice para reintentar; esto no elimina los análisis guardados.','Kargatze-hutsak ez du esan nahi erregistrorik ez dagoenik. Eguneratu berriz saiatzeko; horrek ez ditu gordetako analisiak ezabatzen.','Un error de càrrega no vol dir que no hi hagi registres. Actualitza per reintentar; això no elimina les anàlisis desades.'],
 resultActions:['结果操作','結果操作','Result actions','Actions sur les résultats','Acciones de resultados','Emaitzen ekintzak','Accions dels resultats'],
 recordActions:['记录管理','紀錄管理','Manage record','Gérer l’analyse','Gestionar registro','Kudeatu erregistroa','Gestiona el registre']
});
Object.assign(words,{
 continueAnalysis:['接续分析','接續分析','Continue analysis','Poursuivre l’analyse','Continuar análisis','Jarraitu analisiarekin','Continua l’anàlisi'],
 plot:['作图','作圖','Plot results','Créer une figure','Representar resultados','Irudikatu emaitzak','Representa resultats'],
 trashUsable:['无需恢复，即可打开结果、作图、下载或接续分析。恢复记录仅将其移回分析记录列表。','無需恢復，即可開啟結果、作圖、下載或接續分析。恢復紀錄僅將其移回分析紀錄清單。','Open, plot, download or continue analyses directly. Restoring a record only returns it to the saved analyses list.','Ouvrez, visualisez, téléchargez ou poursuivez directement les analyses. Restaurer une analyse la replace seulement dans la liste des analyses enregistrées.','Abra, represente, descargue o continúe los análisis directamente. Restaurar un registro solo lo devuelve a la lista de análisis guardados.','Ireki, irudikatu, deskargatu edo jarraitu analisiak zuzenean. Erregistroa berreskuratzeak gordetako analisien zerrendara itzultzen du soilik.','Obriu, representeu, descarregueu o continueu les anàlisis directament. Restaurar un registre només el retorna a la llista d’anàlisis desades.'],
 missing:['文件已缺失','檔案已缺失','Files missing','Fichiers manquants','Faltan archivos','Fitxategiak falta dira','Falten fitxers'],
 missingHelp:['该记录的任务文件已不存在，无法打开、恢复或接续分析。可永久删除这条历史记录；重新分析需要再次提供输入。','此紀錄的任務檔案已不存在，無法開啟、恢復或接續分析。可永久刪除此歷史紀錄；重新分析需再次提供輸入。','The run files no longer exist, so this record cannot be opened, restored or continued. You can permanently remove its history entry; a new analysis requires the inputs again.','Les fichiers de tâche n’existent plus : cette analyse ne peut être ni ouverte, ni restaurée, ni poursuivie. Vous pouvez supprimer définitivement son entrée ; une nouvelle analyse nécessite les données d’entrée.','Los archivos de ejecución ya no existen: no se puede abrir, restaurar ni continuar este registro. Puede eliminar su entrada del historial; un nuevo análisis requiere volver a aportar las entradas.','Exekuzioko fitxategiak ez daude; erregistro hau ezin da ireki, berreskuratu edo jarraitu. Historiako sarrera behin betiko ezaba dezakezu; analisi berri batek sarrerak berriro behar ditu.','Els fitxers d’execució ja no existeixen: no es pot obrir, restaurar ni continuar aquest registre. Podeu eliminar-ne l’entrada de l’historial; una anàlisi nova requereix aportar les entrades de nou.'],
 replaceInputs:['当前工作区已有输入或未保存设置。打开此记录将加载它自己的输入和参数并替换当前工作区，已保存记录不受影响。是否继续？','目前工作區已有輸入或未儲存設定。開啟此紀錄將載入其輸入與參數並取代目前工作區，已儲存紀錄不受影響。是否繼續？','The workspace already contains inputs or unsaved settings. Opening this record will load its own inputs and parameters and replace the current workspace. Saved records are unaffected. Continue?','L’espace contient déjà des données ou réglages non enregistrés. Ouvrir cette analyse chargera ses données et paramètres et remplacera l’espace actuel, sans modifier les analyses enregistrées. Continuer ?','El espacio ya contiene entradas o ajustes sin guardar. Abrir este registro cargará sus propias entradas y parámetros y sustituirá el espacio actual. Los registros guardados no cambian. ¿Continuar?','Lan-eremuak sarrerak edo gorde gabeko ezarpenak ditu. Erregistro hau irekitzeak haren sarrerak eta parametroak kargatuko ditu, uneko lan-eremua ordeztuz. Gordetako erregistroak ez dira aldatuko. Jarraitu?','L’espai ja conté entrades o paràmetres sense desar. Obrir aquest registre carregarà les seves entrades i paràmetres i substituirà l’espai actual. Els registres desats no canviaran. Voleu continuar?'],
 replaceResultContext:['切换到这份结果会退出当前未保存的输入工作区，避免把不同分析的数据混用。原始文件和已保存记录不变。是否继续？','切換至此結果會退出目前未儲存的輸入工作區，避免混用不同分析的資料。原始檔案和已儲存紀錄不變。是否繼續？','Switching to this result will leave the current unsaved input workspace to avoid mixing analyses. Original files and saved records are unchanged. Continue?','Ouvrir ce résultat quittera l’espace de données non enregistré pour éviter de mélanger les analyses. Les fichiers d’origine et analyses enregistrées restent inchangés. Continuer ?','Abrir este resultado cerrará el espacio de entradas sin guardar para evitar mezclar análisis. Los archivos originales y registros guardados no cambian. ¿Continuar?','Emaitza hau irekitzeak gorde gabeko sarreren lan-eremua utziko du, analisiak ez nahasteko. Jatorrizko fitxategiak eta gordetako erregistroak ez dira aldatuko. Jarraitu?','Obrir aquest resultat deixarà l’espai d’entrades sense desar per evitar barrejar anàlisis. Els fitxers originals i els registres desats no canviaran. Voleu continuar?'],
 reloadFailed:['本次输入未能加载，工作区未切换。请检查原任务输入文件是否仍在，并刷新记录后重试。','本次輸入無法載入，工作區未切換。請檢查原任務輸入檔案是否仍存在，重新整理紀錄後再試。','The saved inputs could not be loaded, so the workspace was not switched. Check that the original run inputs still exist, then refresh and retry.','Les entrées enregistrées n’ont pas pu être chargées ; l’espace n’a pas changé. Vérifiez que les fichiers d’entrée existent encore, puis actualisez et réessayez.','No se pudieron cargar las entradas guardadas; el espacio no ha cambiado. Compruebe que todavía existan los archivos de entrada, actualice y reintente.','Gordetako sarrerak ezin izan dira kargatu; lan-eremua ez da aldatu. Egiaztatu jatorrizko sarrerak badaudela, eguneratu eta saiatu berriro.','No s’han pogut carregar les entrades desades; l’espai no ha canviat. Comproveu que els fitxers d’entrada encara existeixin, actualitzeu i reintenteu.']
});
Object.assign(words,{
 countOne:['条记录','筆紀錄','record','enregistrement','registro','erregistro','registre'],
 typeLabel:['分析类型','分析類型','Analysis type','Type d’analyse','Tipo de análisis','Analisi mota','Tipus d’anàlisi'],
 searchLabel:['搜索记录','搜尋紀錄','Find records','Rechercher','Buscar registros','Bilatu erregistroak','Cerca registres'],
 bulkLabel:['批量管理','批次管理','Manage records','Gestion groupée','Gestión por lotes','Multzoka kudeatu','Gestió en bloc']
});
const t=k=>words[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R={rows:[],methodTitles:{},kind:'',query:'',page:0,loading:false,listIncomplete:false,error:'',epoch:0,detail:null,openEpoch:0,nativeOpening:false,nativeDatasetRunId:null,nativeDatasetId:null,history:{schema:1,revision:0,records:{}},selected:new Set(),trash:false,bulkOpen:false,managementBusy:false};
const recordKey=r=>r.kind+'|'+r.id;
const running=r=>['running','queued','pending'].includes(r.status);
function unavailable(row){return row.purge_pending===true||row.files_missing===true||row.status==='missing'}
function displayRecord(row){
 const m=R.history.records?.[row.kind+'/'+row.id]||{},pending=m.purge_pending===true||row.purge_pending===true,missing=!pending&&(row.files_missing===true||row.status==='missing');
 return{...row,name:m.name||row.name,note:m.note||'',deleted:Object.hasOwn(m,'deleted')?m.deleted===true:row.deleted===true,purge_pending:pending,files_missing:missing,...(pending?{result_available:false,result_url:null,download_url:null,error:t('purgePartial'),status:'partial'}:missing?{result_available:false,result_url:null,download_url:null,error:t('missingHelp'),status:'missing'}:{})};
}
const variantNames={
 orthogroup_member_covariance:['同源组与成员效应','同源組與成員效應','Orthogroup and member effects','Effets des orthogroupes et de leurs membres','Efectos de ortogrupos y miembros','Ortotaldeen eta kideen efektuak','Efectes dels ortogrups i els seus membres'],
 frozen_prediction_loss:['冻结预测与训练均值比较','凍結預測與訓練均值比較','Frozen predictions vs training mean','Prédictions figées et moyenne d’entraînement','Predicciones fijadas y media de entrenamiento','Iragarpen finkoak eta entrenamenduko batezbestekoa','Prediccions fixades i mitjana d’entrenament'],
 one_prespecified_member:['预先指定成员的区间校准','預先指定成員的區間校準','Interval calibration for one prespecified member','Calibration des intervalles pour un membre prédéfini','Calibración de intervalos para un miembro predefinido','Aurrez hautatutako kide baten tarteen kalibrazioa','Calibratge d’intervals per a un membre predefinit'],
 complete_group:['整组同时置信区间校准','整組同時信賴區間校準','Simultaneous interval calibration within a group','Calibration simultanée des intervalles du groupe','Calibración simultánea de intervalos del grupo','Talde barruko tarteen aldibereko kalibrazioa','Calibratge simultani dels intervals del grup'],
 fab_normal:['FAB 区间（正态枢轴）','FAB 區間（常態樞軸）','FAB intervals (normal pivot)','Intervalles FAB (pivot normal)','Intervalos FAB (pivote normal)','FAB tarteak (pibote normala)','Intervals FAB (pivot normal)'],
 fab_student:['FAB 区间（Student t 枢轴）','FAB 區間（Student t 樞軸）','FAB intervals (Student t pivot)','Intervalles FAB (pivot de Student)','Intervalos FAB (pivote t de Student)','FAB tarteak (Student-en t pibotea)','Intervals FAB (pivot t de Student)']
};
const variantMethods={
 orthogroup_member_covariance:'orthogroup_prior_refit',frozen_prediction_loss:'measurement_qc',
 one_prespecified_member:'sparse_calibration',complete_group:'sparse_calibration',
 fab_normal:'sparse_calibration',fab_student:'sparse_calibration'
};
function variantTitle(row){
 if(!Object.hasOwn(variantNames,row.method_variant)||variantMethods[row.method_variant]!==row.method_id)return '';
 const i=locales.indexOf(window.OryviaI18n?.locale||'zh-Hans');
 return variantNames[row.method_variant][i<0?2:i];
}
function methodTitle(row){
 if(!row.method_id)return '';
 const names=R.methodTitles[row.method_id],locale=window.OryviaI18n?.locale||'zh-Hans';
 return names?.[locale]||names?.en||row.method_id;
}
function filtered(){
 const term=R.query.trim().toLowerCase();
 return R.rows.map(displayRecord).filter(r=>r.deleted===R.trash&&(!R.kind||r.kind===R.kind)&&
  (!term||[r.id,r.name,r.note,r.method_id,r.method_variant,variantTitle(r),methodTitle(r),t(r.kind)].some(value=>String(value||'').toLowerCase().includes(term))));
}
function managementMarkup(){
 const hasPendingSelected=R.rows.some(r=>R.selected.has(recordKey(r))&&unavailable(displayRecord(r))),count=R.selected.size,eligible=filtered().filter(r=>!running(r)),all=eligible.length>0&&eligible.every(r=>R.selected.has(recordKey(r))),busy=R.managementBusy||R.loading,disabled=busy?'disabled':'';
 return '<div class="record-management"><div class="record-view-switch"><button class="button small" data-record-mode="active" aria-pressed="'+!R.trash+'">'+t('activeRecords')+'</button><button class="button small" data-record-mode="trash" aria-pressed="'+R.trash+'">'+t('trash')+'</button></div><details class="record-bulk-disclosure" '+(R.bulkOpen?'open':'')+'><summary data-record-bulk-toggle>'+t('bulkLabel')+(count?' ('+count+')':'')+'</summary><div class="record-bulk-actions"><label><input type="checkbox" data-record-select-filtered '+(all?'checked':'')+' '+(busy||!eligible.length?'disabled':'')+'>'+t('selectFiltered')+'</label><span role="status">'+t('selected')+' '+count+'</span>'+(count?'<button class="button small" data-record-clear-selection '+disabled+'>'+t('clearSelection')+'</button>':'')+'<button class="button small" data-record-batch="'+(R.trash?'restore':'trash')+'" '+(count&&!busy&&!(R.trash&&hasPendingSelected)?'':'disabled')+'>'+t(R.trash?'restoreSelected':'removeSelected')+'</button>'+(!R.trash?'<button class="button small record-delete" data-record-clear '+(busy||!R.rows.some(r=>!displayRecord(r).deleted&&!running(r))?'disabled':'')+'>'+t('removeAll')+'</button>':`<button class="button small record-delete" data-record-batch="purge" ${count&&!busy?'':'disabled'}>${t('purgeSelected')}</button><button class="button small record-delete" data-record-purge-all ${busy||!R.rows.some(r=>displayRecord(r).deleted&&!running(r))?'disabled':''}>${t('emptyTrash')}</button>`)+'</div></details></div>';
}
function header(){return `<header class="record-heading"><div><h1>${t('title')}</h1><p>${t('intro')}</p></div><button class="button" data-record-refresh ${R.loading?'disabled':''}>${t('refresh')}</button></header>`}
function emptyMarkup(){
 if(R.loading)return `<div class="record-empty record-loading" role="status">${t('loading')}</div>`;
 if(R.listIncomplete)return `<div class="record-empty record-incomplete"><h2>${t('incompleteTitle')}</h2><p>${t('incompleteHelp')}</p><button class="button primary" data-record-refresh>${t('refresh')}</button></div>`;
 const narrowed=!!R.kind||!!R.query;
 return `<div class="record-empty"><h2>${t(narrowed?'noMatchTitle':R.trash?'trashEmpty':'emptyTitle')}</h2><p>${t(narrowed?'empty':R.trash?'confirmTrash':'emptyIntro')}</p><div>${narrowed?`<button class="button" data-record-reset>${t('resetFilters')}</button>`:R.trash?`<button class="button" data-record-mode="active">${t('activeRecords')}</button>`:`<button class="button primary" data-view="population">${t('start')}</button><button class="button" data-view="gwas">${t('importResults')}</button>`}</div></div>`;
}
function recordMarkup(input){
 const r=displayRecord(input),key=e(recordKey(r)),locked=R.managementBusy||R.loading||running(r)?'disabled':'',blocked=unavailable(r),primary=[];
 const method=methodTitle(r),variant=variantTitle(r),title=r.name||variant||method||window.OryviaRunRecord?.t('unnamed')||'';
 const displayedStatus=r.status==='complete'&&r.analysis_status==='partial'?'partial':r.status;
 // Rows use the secondary level: the history view has no primary action (one per view, ui_quality_standard 2.3).
 if(r.result_available&&!blocked)primary.push(`<button class="button small" data-record-open="${key}" ${R.nativeOpening?'disabled':''}>${t('open')}</button>`);
 if(r.kind==='native'&&r.result_available&&!blocked){
  primary.push(`<button class="button small" data-record-target="figures" data-record-open="${key}" ${R.nativeOpening?'disabled':''}>${t('plot')}</button>`);
  primary.push(`<button class="button small" data-record-target="data" data-record-open="${key}" ${R.nativeOpening?'disabled':''}>${t('continueAnalysis')}</button>`);
 }
 if(r.kind==='native'&&['running','queued'].includes(r.status))primary.push(`<button class="button small" data-follow-run="${e(r.id)}">${t('progress')}</button>`);
 if(r.kind==='workflow'&&['running','queued'].includes(r.status))primary.push(`<button class="button small" data-follow-workflow="${e(r.id)}">${t('progress')}</button>`);
 if(r.download_url&&!blocked)primary.push(`<a class="button small" href="${e(r.download_url)}" download>${t('download')}</a>`);
 return `<article class="record-card"><input class="record-select" type="checkbox" data-record-select="${key}" aria-label="${e(t('selectRecord')+' '+title+' '+(title===r.id?'':r.id))}" ${R.selected.has(recordKey(r))?'checked':''} ${locked}><div class="record-symbol" data-status="${e(displayedStatus)}" aria-hidden="true">${displayedStatus==='complete'?'✓':['failed','missing'].includes(displayedStatus)?'!':displayedStatus==='partial'?'◐':'◷'}</div><div class="record-copy"><span class="record-kind">${e(r.name&&(variant||method)?(variant||method):t(r.kind))}</span><h2>${e(title)}</h2>${title!==r.id?`<code class="record-run-id">${e(r.id)}</code>`:''}${r.note?`<p class="record-note">${e(r.note)}</p>`:''}<p class="record-date">${e(r.created_at?new Date(r.created_at).toLocaleString(window.OryviaI18n?.locale==='eu-BI'?'eu':window.OryviaI18n?.locale):'')}</p>${blocked?`<p class="record-unavailable" role="status">${e(t(r.purge_pending?'purgePartial':'missingHelp'))}</p>`:r.error?`<details><summary>${t('failed')}</summary><p>${e(r.error)}</p></details>`:''}</div><span class="record-status" data-status="${e(displayedStatus)}" data-job-status="${e(r.status)}" data-analysis-status="${e(r.analysis_status||'')}">${e(t(displayedStatus))}</span><div class="record-actions"><div class="record-result-actions" role="group" aria-label="${e(t('resultActions'))}">${primary.join('')}</div><div class="record-secondary-actions" role="group" aria-label="${e(t('recordActions'))}"><button class="button small" data-record-edit="${key}" ${R.managementBusy||R.loading||blocked?'disabled':''}>${t('edit')}</button>${R.trash?`<button class="button small" data-record-manage="${key}" ${locked} ${blocked?'disabled':''}>${t('restoreRecord')}</button><button class="button small record-delete" data-record-purge="${key}" ${locked}>${t('purge')}</button>`:`<button class="button small record-delete" data-record-manage="${key}" ${locked} ${blocked?'disabled':''}>${t('remove')}</button>`}</div></div></article>`;
}
const kinds=['native','workflow','genome-comparison','gwas-import','gwas-posterior','gwas-figures','genomic-annotation','phenotype-graph','crossdisciplinary','environment-structure','read-mapping','research-extensions','method-library'];
function filterBar(){
 const options=kinds.map(k=>'<option value="'+k+'" '+(R.kind===k?'selected':'')+'>'+t(k)+'</option>').join('');
 return '<div class="record-toolbar"><label><span>'+t('typeLabel')+'</span><select id="recordKind"><option value="">'+t('all')+'</option>'+options+'</select></label>'+
  '<label class="record-search"><span>'+t('searchLabel')+'</span><input id="recordQuery" type="search" value="'+e(R.query)+'" placeholder="'+e(t('search'))+'"></label>'+
  '<span class="record-count" role="status" aria-atomic="true"></span></div>';
}
function applySearch(event){
 const input=event.currentTarget;
 if(input.composingRecordQuery||event.isComposing||input.value===R.query)return;
 R.query=input.value;R.page=0;paint();
}
// Keep the native editor alive while an IME holds an uncommitted candidate.
function bindFilters(){
 const kind=document.querySelector('#recordKind'),input=document.querySelector('#recordQuery');
 kind.onchange=()=>{R.kind=kind.value;R.page=0;paint()};
 input.addEventListener('compositionstart',()=>{input.composingRecordQuery=true});
 input.addEventListener('compositionend',event=>{input.composingRecordQuery=false;applySearch(event)});
 input.oninput=applySearch;
}
function updatePart(node,markup){
 if(node.recordMarkup!==markup){node.innerHTML=markup;node.recordMarkup=markup}
}
function paint(){
 if(S.view!=='history')return;
 const rows=filtered(),size=20,pages=Math.max(1,Math.ceil(rows.length/size));
 R.page=Math.min(R.page,pages-1);
 const locale=window.OryviaI18n?.locale||'zh-Hans';
 const oldFocus=document.activeElement,within=oldFocus?.closest?.('[data-record-index]');
 const key=within?Array.from(oldFocus.attributes).filter(a=>a.name.startsWith('data-record-')||a.name==='href'||a.name==='id'):[];
 let root=document.querySelector('#app > [data-record-index]');
 const newPage=!root||root.dataset.recordIndex!==locale;
 const count=R.loading?t('loading'):rows.length+' '+t(rows.length===1?'countOne':'count');
 const management=managementMarkup();
 const notices=(R.trash?'<p class="record-trash-help">'+t('trashUsable')+'</p>':'')+
  (R.listIncomplete||R.error?'<p class="error" role="alert">'+t('loadError')+(R.error?' '+e(R.error):'')+'</p>':'');
 const list=rows.slice(R.page*size,(R.page+1)*size).map(recordMarkup).join('')||emptyMarkup();
 const pager=pages>1?'<nav class="record-pager"><button class="button small" data-record-page="-1" '+(R.page===0?'disabled':'')+'>'+t('previous')+'</button><span>'+(R.page+1)+' / '+pages+'</span><button class="button small" data-record-page="1" '+(R.page+1>=pages?'disabled':'')+'>'+t('next')+'</button></nav>':'';
 if(newPage){
  document.querySelector('#app').innerHTML='<section class="record-browser" data-record-index="'+e(locale)+'" data-no-i18n>'+header()+filterBar()+
   '<div data-record-management>'+management+'</div><div data-record-notices>'+notices+'</div><div class="record-list">'+list+'</div><div data-record-pager>'+pager+'</div></section>';
  bindFilters();
  root=document.querySelector('#app > [data-record-index]');
 }
 if(!root)return;
 const input=root.querySelector('#recordQuery');
 if(!input.composingRecordQuery&&input.value!==R.query)input.value=R.query;
 root.querySelector('#recordKind').value=R.kind;
 root.querySelector('[data-record-refresh]').disabled=R.loading;
 const total=root.querySelector('.record-count');
 if(total.textContent!==count)total.textContent=count;
 for(const [selector,markup] of [['[data-record-management]',management],['[data-record-notices]',notices],['.record-list',list],['[data-record-pager]',pager]]){
  const part=root.querySelector(selector);
  if(newPage)part.recordMarkup=markup;
  else updatePart(part,markup);
 }
 // When rows or bulk actions change, return focus to the corresponding control.
 if(within&&!oldFocus.isConnected&&key.length){
  const selector=key.map(a=>'['+a.name+'="'+CSS.escape(a.value)+'"]').join('');
  const next=root.querySelector(selector);
  if(next&&!next.disabled)next.focus({preventScroll:true});
  else (root.querySelector('[data-record-mode][aria-pressed="true"]')||input).focus({preventScroll:true});
 }
}

async function render(){const epoch=++R.epoch;R.loading=true;R.listIncomplete=false;R.error='';R.detail=null;paint();const all=await Promise.allSettled([api('/api/runs'),api('/api/workspace-runs')]);if(epoch!==R.epoch)return;R.rows=[];for(let i=0;i<all.length;i++){const r=all[i];if(r.status==='rejected'){R.listIncomplete=true;continue}if(i===1){R.methodTitles=r.value.method_titles||{};R.history=r.value.history||{schema:1,revision:0,records:{}};if(r.value.history_error){R.error=r.value.history_error;R.listIncomplete=true;}}R.rows.push(...(r.value.runs||[]).map(x=>i===0?{...x,kind:'native',result_available:x.status==='complete',download_url:x.status==='complete'?'/api/download/'+encodeURIComponent(x.id):null}:x))}R.rows=[...new Map(R.rows.map(r=>[recordKey(r),r])).values()];R.rows.sort((a,b)=>(b.created_at||b.id).localeCompare(a.created_at||a.id));R.loading=false;R.selected=new Set([...R.selected].filter(key=>R.rows.some(r=>recordKey(r)===key)));paint()}
function closeManager(){const dialog=document.querySelector('#recordManager');if(dialog){dialog.close();dialog.remove()}}
function purgeReceiptValid(result,rows){
 const selected=new Set(rows.map(recordKey));
 if(!Array.isArray(result.removed)||!Array.isArray(result.failed)||result.affected!==result.removed.length)return false;
 const records=result.history?.records;if(!records||typeof records!=='object'||Array.isArray(records))return false;
 if(result.removed.some(r=>Object.hasOwn(records,r.kind+'/'+r.id)))return false;
 if(result.failed.some(r=>{const m=records[r.kind+'/'+r.id];return !m||typeof m!=='object'||Array.isArray(m)||m.deleted!==true||m.purge_pending!==true}))return false;
 const returned=[...result.removed,...result.failed].map(recordKey);
 return returned.length===selected.size&&new Set(returned).size===returned.length&&returned.every(k=>selected.has(k))&&(result.status==='partial'?result.failed.length>0:result.failed.length===0);
}
async function manage(action,rows,fields={}){
 if(R.managementBusy||R.loading||R.history.unavailable||!rows.length||action!=='purge'&&rows.some(row=>unavailable(displayRecord(row))))return false;R.managementBusy=true;paint();
 const request={action,records:rows.map(r=>({kind:r.kind,id:r.id})),revision:R.history.revision,...(action==='purge'?{confirm_permanent:true}:{}),...fields};
 try{const result=await api('/api/history-manage',request);const partial=action==='purge'&&result.status==='partial';if((result.status!=='complete'&&!partial)||result.action!==action||(!partial&&result.affected!==rows.length)||result.history?.revision!==request.revision+1||(action==='purge'&&!purgeReceiptValid(result,rows)))throw Error(t('manageError'));if(result.history.revision>=R.history.revision)R.history=result.history;if(action==='purge'){const removed=new Set(result.removed.map(recordKey));R.rows=R.rows.filter(r=>!removed.has(recordKey(r)))}R.error=partial?t('purgePartial'):'';for(const row of rows)R.selected.delete(recordKey(row));closeManager();return !partial}
 catch(err){R.error=err.message;const alert=document.querySelector('#recordManager [role=alert]');if(alert)alert.textContent=t('manageError')+' '+err.message;return false}
 finally{R.managementBusy=false;const button=document.querySelector('#recordManager [data-record-confirm]');if(button)button.disabled=false;paint()}
}
function managerTitle(action,scope,number){if(action==='edit')return 'edit';if(action==='purge')return scope==='all'?'emptyTrash':scope==='single'||!scope&&number===1?'purge':'purgeSelected';if(action==='restore')return number===1?'restoreRecord':'restoreSelected';return scope==='all'?'removeAll':number===1?'remove':'removeSelected'}
function refreshManagerLanguage(){const dialog=document.querySelector('#recordManager');dialog?.querySelectorAll('[data-record-word]').forEach(node=>{node.textContent=t(node.dataset.recordWord)})}
function showManager(action,rows,options={}){
 if(R.managementBusy||R.loading||R.history.unavailable||!rows.length||action!=='purge'&&rows.some(row=>unavailable(displayRecord(row))))return;closeManager();const edit=action==='edit',purge=action==='purge',row=displayRecord(rows[0]);
 const title=managerTitle(action,options.scope,rows.length),help=purge?'confirmPurge':action==='restore'?'restoreHelp':'confirmTrash',confirm=edit?'save':purge?'purge':action==='restore'?'restoreRecord':'remove';
 const word=(key,tag='span',attrs='')=>'<'+tag+' data-record-word="'+key+'" '+attrs+'>'+e(t(key))+'</'+tag+'>';
 const dialog=document.createElement('dialog');dialog.id='recordManager';dialog.className='record-manager';dialog.setAttribute('data-no-i18n','');dialog.setAttribute('aria-labelledby','recordManagerTitle');
 dialog.dataset.recordAction=action;
 dialog.innerHTML='<form><header>'+word(title,'h2','id="recordManagerTitle"')+'</header><div class="record-manager-body">'+ (edit?word('immutable','p')+'<label>'+word('name')+'<input name="recordName" maxlength="120" value="'+e(row.name||'')+'"></label><label>'+word('note')+'<textarea name="recordNote" maxlength="2000" rows="4">'+e(row.note||'')+'</textarea></label>':word(help,'p')+'<p>'+word(action==='restore'?'restoreRecord':'confirmCount')+' · <strong>'+rows.length+'</strong></p><ul class="record-confirm-list">'+rows.map(input=>{const r=displayRecord(input);return '<li><strong>'+e(r.name||window.OryviaRunRecord?.t('unnamed')||'')+'</strong><small>'+word(r.kind)+' · <code>'+e(r.id)+'</code></small></li>'}).join('')+'</ul>')+'<p role="alert"></p></div><div class="record-manager-actions"><button class="button" type="button" data-record-cancel data-record-word="cancel">'+t('cancel')+'</button><button class="button primary" type="submit" data-record-confirm data-record-word="'+confirm+'">'+t(confirm)+'</button></div></form>';
 document.body.append(dialog);dialog.querySelector('[data-record-cancel]').onclick=closeManager;dialog.addEventListener('close',()=>dialog.remove(),{once:true});dialog.querySelector('form').onsubmit=async event=>{event.preventDefault();dialog.querySelector('[data-record-confirm]').disabled=true;const fields=edit?{name:dialog.querySelector('[name=recordName]').value,note:dialog.querySelector('[name=recordNote]').value}:{};await manage(action,rows,fields)};dialog.showModal();
}

document.addEventListener('click',event=>{
 const summary=event.target.closest?.('[data-record-bulk-toggle]');
 if(summary)R.bulkOpen=!summary.parentElement.open;
});
document.addEventListener('change',event=>{const n=event.target;if(n.matches?.('[data-record-select]')){n.checked?R.selected.add(n.dataset.recordSelect):R.selected.delete(n.dataset.recordSelect);paint()}if(n.matches?.('[data-record-select-filtered]')){for(const row of filtered().filter(r=>!running(r)))n.checked?R.selected.add(recordKey(row)):R.selected.delete(recordKey(row));paint()}});
document.addEventListener('click',event=>{
 const n=event.target.closest('[data-record-mode],[data-record-edit],[data-record-manage],[data-record-batch],[data-record-clear],[data-record-reset],[data-record-clear-selection],[data-record-purge],[data-record-purge-all]');if(!n||n.disabled||R.managementBusy)return;
 if(n.dataset.recordMode){R.trash=n.dataset.recordMode==='trash';R.selected.clear();R.bulkOpen=false;R.page=0;paint();return}
 if(n.hasAttribute('data-record-reset')){R.query='';R.kind='';R.page=0;paint();document.querySelector('#recordQuery')?.focus();return}
 if(n.hasAttribute('data-record-clear-selection')){R.selected.clear();paint();return}
 if(n.hasAttribute('data-record-purge-all')){showManager('purge',R.rows.map(displayRecord).filter(r=>r.deleted&&!running(r)),{scope:'all'});return}
 if(n.dataset.recordPurge){const row=R.rows.find(r=>recordKey(r)===n.dataset.recordPurge);if(row)showManager('purge',[row],{scope:'single'});return}
 const key=n.dataset.recordEdit||n.dataset.recordManage;
 if(key){const row=R.rows.find(r=>recordKey(r)===key);if(row)showManager(n.dataset.recordEdit?'edit':R.trash?'restore':'trash',[row]);return}
 if(n.hasAttribute('data-record-clear')){showManager('trash',R.rows.map(displayRecord).filter(r=>!r.deleted&&!running(r)),{scope:'all'});return}
 if(n.dataset.recordBatch){showManager(n.dataset.recordBatch,R.rows.filter(r=>R.selected.has(recordKey(r))&&!running(r)),{scope:'selected'})}
});
function restoreGwas(normalized,posterior=null){const st=OryviaGwas.state,rows=normalized.rows||[],one=(key,fallback='')=>{const values=[...new Set(rows.map(r=>r[key]).filter(v=>v!=null&&v!==''))];return values.length===1?values[0]:fallback},d=normalized.declarations||{},p=normalized.provenance||{};
Object.assign(st,{requestEpoch:(st.requestEpoch||0)+1,text:p.source_text||'',map:p.map_text||'',filename:p.source_name||'',format:'standard',trait:one('trait'),model:one('model'),direction:one('effect_direction','unknown'),unit:one('effect_unit'),scale:one('effect_scale','linear'),mapping:{...normalized.column_mapping},full:d.full_results===true,coding:d.effect_coding_confirmed===true,comparable:d.comparable_effects_confirmed===true,result:normalized,posterior,busy:false,error:'',dirty:false,delta:String(posterior?.config?.delta??0),mass:String(posterior?.config?.credible_mass??.9),...OryviaWorkflow.posteriorSettings(posterior,rows)});}
function nativeSnapshot(){
 const keys=['options','directions','deltas','minCarriers','stabilityTop','bayesBackendPreference','emMax','emTol','seed','referenceConfidenceLevel','referenceIntervalScope','fixedEffectIntervalMode'];
 const moduleSignature=()=>JSON.stringify([window.OryviaMashDesignUI?.configurationSnapshot?.(S),window.OryviaNativePipeline?.configurationSnapshot?.(),window.OryviaNativeReplay?.snapshot?.(S),window.OryviaRobustness?.state?.config]),moduleSettings=moduleSignature();
 const objects={dataset:S.dataset,preview:S.preview,name:S.name,result:S.result,job:S.job};
 const files=Object.entries(S.files||{}),edits=S.editBuffer,editValues=JSON.stringify([...(S.editBuffer||[])]),settings=JSON.stringify(keys.map(k=>S[k])),selected=JSON.stringify([...(S.selected||[])].sort());
 return ()=>Object.entries(objects).every(([k,value])=>S[k]===value)&&files.length===Object.keys(S.files||{}).length&&files.every(([k,value])=>S.files[k]===value)&&S.editBuffer===edits&&JSON.stringify([...(S.editBuffer||[])])===editValues&&JSON.stringify(keys.map(k=>S[k]))===settings&&JSON.stringify([...(S.selected||[])].sort())===selected&&moduleSignature()===moduleSettings;
}
function nativeHasInputs(){return !!S.dataset||Object.keys(S.files||{}).length>0||S.editBuffer?.size>0||String(S.name||'').trim()}
function ownsNativeInputs(id){
 if(!S.dataset)return false;
 if(R.nativeDatasetRunId===id&&R.nativeDatasetId===S.dataset)return true;
 // A newly completed local run also has an input owner. Check its saved
 // source before retaining any current matrices or in-progress edits.
 const evidence=S.result?.config?.direction_review;
 return S.job?.id===id&&S.job.status==='complete'&&S.result?.run_id===id&&
  evidence?.confirmed===true&&evidence.scope==='phenotype_directions_and_thresholds'&&evidence.source_dataset_id===S.dataset;
}
async function ensureNativeInputs(id,{isCurrent=()=>true}={}){
 if(typeof id!=='string'||!/^[A-Za-z0-9_]+$/.test(id))throw Error(t('reloadFailed'));
 const row=R.rows.find(r=>r.kind==='native'&&r.id===id);if(row&&unavailable(displayRecord(row)))throw Error(t(displayRecord(row).purge_pending?'purgePartial':'missingHelp'));
 if(R.nativeOpening||window.OryviaProject?.locked?.())throw Error(t('wait'));
 if(ownsNativeInputs(id))return isCurrent();
 if(!isCurrent())return false;
 // A result-only workspace has no editable input to replace. Existing matrices,
 // files and matrix edits require the same explicit choice as a history reload.
 const resultOnly=S.result?.run_id===id&&!S.dataset&&!Object.keys(S.files||{}).length&&!S.editBuffer?.size;
 if(nativeHasInputs()&&!resultOnly&&!(typeof window.confirm==='function'&&window.confirm(t('replaceInputs'))))return false;
 const view=S.view,epoch=R.epoch,unchanged=nativeSnapshot();
 const current=()=>S.view===view&&R.epoch===epoch&&unchanged()&&isCurrent()&&!window.OryviaProject?.locked?.();
 R.nativeOpening=true;paint();
 try{
  const data=await api('/api/restore',{run_id:id});if(!current())return false;
  const result=await api('/api/result/'+encodeURIComponent(id));if(!current())return false;
  if(data.source_run_id!==id||result.run_id!==id||typeof data.dataset_id!=='string'||!data.dataset_id||!data.preview||typeof data.preview!=='object'||Array.isArray(data.preview))throw Error(t('reloadFailed'));
  const rawConfig=result.config||{},effective=data.effective_config??result.receipt?.config??{};
  if(!rawConfig||typeof rawConfig!=='object'||Array.isArray(rawConfig)||!effective||typeof effective!=='object'||Array.isArray(effective))throw Error(t('reloadFailed'));
  const config={...rawConfig,...effective},traits=data.preview.trait_names||result.trait_names;
  if(!Array.isArray(traits)||!traits.length||traits.some(x=>typeof x!=='string'||!x)||new Set(traits).size!==traits.length)throw Error(t('reloadFailed'));
  const directionMap=Object.hasOwn(config,'directions')?config.directions:{},defaultDirection=Object.hasOwn(config,'direction')?config.direction:'lower',delta=Object.hasOwn(config,'delta')?config.delta:0;
  if(!directionMap||typeof directionMap!=='object'||Array.isArray(directionMap)||!['lower','higher'].includes(defaultDirection)||Object.keys(directionMap).some(x=>!traits.includes(x)))throw Error(t('reloadFailed'));
  const isDeltaMap=delta!==null&&typeof delta==='object'&&!Array.isArray(delta);if(isDeltaMap&&Object.keys(delta).some(x=>!traits.includes(x)))throw Error(t('reloadFailed'));
  const directions={},deltas={};for(const trait of traits){const direction=Object.hasOwn(directionMap,trait)?directionMap[trait]:defaultDirection,raw=isDeltaMap?(Object.hasOwn(delta,trait)?delta[trait]:0):delta,value=typeof OryviaNumbers!=='undefined'?OryviaNumbers.parseInput(raw):typeof raw==='number'?raw:NaN;if(!['lower','higher'].includes(direction)||!Number.isFinite(value)||value<0)throw Error(t('reloadFailed'));directions[trait]=direction;deltas[trait]=value}
  const backend=config.bayes_backend??'single_trait_eb';if(!['single_trait_eb','mashr'].includes(backend))throw Error(t('reloadFailed'));
  const selected=new Set(config.modules??['association','stability','subgroup','og','response','coverage']),normalized=(result.rows||[]).map(normalize),options=data.options&&typeof data.options==='object'?structuredClone(data.options):null;
  const name=[result.project_name,data.project_name,result.name,data.name].find(v=>typeof v==='string'&&v.trim())||'';
  const confidence=Number(config.reference_confidence_level??.95);if(!Number.isFinite(confidence)||confidence<=0||confidence>=1)throw Error(t('reloadFailed'));
  const familyScope=config.reference_interval_scope??'pointwise';if(!['pointwise','within_trait','whole_analysis'].includes(familyScope))throw Error(t('reloadFailed'));
  const fixedMode=config.fixed_effect_interval_mode??'off';if(!['off','centered','hull'].includes(fixedMode))throw Error(t('reloadFailed'));
  const mash=window.OryviaMashDesignUI?.prepareSavedConfiguration?.(config),pipeline=window.OryviaNativePipeline?.prepareSavedConfiguration?.(config),replay=window.OryviaNativeReplay?.prepare?.(rawConfig);if(!current())return false;
  // Commit only after both responses and every source/owner check have passed.
  S.dataset=data.dataset_id;S.preview=data.preview;S.files=data.files&&typeof data.files==='object'?data.files:{};if(options)S.options=options;
  S.directions=directions;S.deltas=deltas;S.selected=selected;S.name=name;S.minCarriers=config.min_carriers??3;S.stabilityTop=String(config.stability_top_n??100);S.bayesBackendPreference=backend;S.emMax=config.mash?.em_max_iter??30;S.emTol=config.mash?.em_tol??1;S.seed=config.mash?.seed??1;S.referenceConfidenceLevel=confidence;S.referenceIntervalScope=familyScope;S.fixedEffectIntervalMode=fixedMode;
  window.OryviaMashDesignUI?.restoreSavedConfiguration?.(S,mash);window.OryviaNativePipeline?.restoreSavedConfiguration?.(pipeline);window.OryviaNativeReplay?.bind?.(S,replay,id);
  S.job=null;S.editBuffer?.clear?.();S.editPage=null;S.result=result;S.normalized=normalized;R.nativeDatasetRunId=id;R.nativeDatasetId=S.dataset;
  window.OryviaRobustness?.restore(result,'native');window.BiologyStudio?.setData({result,dataset:S.dataset,modules:{}});return true;
 }finally{R.nativeOpening=false;paint()}
}
async function open(kind,id,target='results'){if(!/^[A-Za-z0-9_]+$/.test(id)||!['native','workflow','genome-comparison','gwas-import','gwas-posterior','gwas-figures','genomic-annotation','phenotype-graph','crossdisciplinary','environment-structure','read-mapping','research-extensions','method-library'].includes(kind))return;
 const known=R.rows.find(row=>row.kind===kind&&row.id===id);if(known&&unavailable(displayRecord(known)))throw Error(t(displayRecord(known).purge_pending?'purgePartial':'missingHelp'));
 if(R.nativeOpening)throw Error(t('wait'));
 if(window.OryviaGenomeComparison?.isBusy?.()||window.OryviaMethodLibrary?.state.busy||window.OryviaEnvironmentStructure?.state.busy||window.OryviaReadMapping?.state.busy||OryviaWorkflow.state.busy||OryviaGwas.state.busy||OryviaGenome.state.busy||OryviaPhenotypeGraph.state.busy||OryviaCrossLab.state.busy||['running','queued'].includes(S.job?.status))throw Error(t('wait'));
 const key=encodeURIComponent(id),serial=++R.openEpoch,view=S.view,epoch=R.epoch,valid=()=>serial===R.openEpoch&&view===S.view&&epoch===R.epoch;
 if(kind==='native'){
  const continuing=target==='data',sameDataset=ownsNativeInputs(id);
  if(!continuing&&nativeHasInputs()&&!sameDataset&&!(typeof window.confirm==='function'&&window.confirm(t('replaceResultContext'))))return false;
  if(!continuing){
   const unchanged=nativeSnapshot();
   const r=await api('/api/result/'+key);if(!valid()||!unchanged())return false;
   if(r?.run_id!==id||!Array.isArray(r.rows))throw Error(t('loadError'));const normalized=r.rows.map(normalize);
   if(!sameDataset){S.dataset=null;S.preview=null;S.files={};S.editBuffer?.clear?.();S.editPage=null;S.job=null;R.nativeDatasetRunId=null;R.nativeDatasetId=null;S.name=r.project_name||'';}
   S.result=r;S.normalized=normalized;S.filter='';S.trait=r.trait_names?.[0]||'';S.page=1;S.status='all';S.maxRisk=null;S.requireLower=false;S.requireStable=false;S.exploration=null;
   window.BiologyStudio?.setData({result:r,dataset:sameDataset?S.dataset:null,modules:{}});window.OryviaAnalysisWorkspace?.adopt({kind:'native',model:'ORYVIA',stage:'results',entry:'native-direct'});goto(target==='figures'?'figures':'results');return true;
  }
  const restored=await ensureNativeInputs(id,{isCurrent:valid});if(!restored)return false;
  window.OryviaAnalysisWorkspace?.adopt({kind:'native',model:'ORYVIA',stage:'inputs',entry:'native-direct'});goto('data');return true;
 }
 const r=await api('/api/'+kind+'-result/'+key);if(!valid())return;
 if(kind==='genome-comparison'){OryviaGenomeComparison.restoreSaved(r);OryviaReferenceLibrary.state.tab='comparison';goto('reference-library');return true;}
 if(kind==='workflow'){OryviaWorkflow.state.recoveryChecked=true;OryviaWorkflow.state.result=r;goto('workflow');document.querySelector('#savedResultContext, #workflowResults')?.scrollIntoView({block:'start'});return}
 if(kind==='gwas-import'){restoreGwas(r);goto('gwas');return}
 if(kind==='gwas-posterior'){if(!r.import_id)throw Error('Saved posterior import ID missing');const n=await api('/api/gwas-import-result/'+encodeURIComponent(r.import_id));if(!valid())return;if(r.source_sha256&&r.source_sha256!==n.provenance?.source_sha256)throw Error('Posterior source mismatch');restoreGwas(n,r);goto('gwas');return}
 if(kind==='genomic-annotation'){Object.assign(OryviaGenome.state,{result:r,page:0,selected:'',error:''});goto('genomic');return}
 if(kind==='research-extensions'){OryviaResearchExtensions.restoreSaved(r);goto('research-extensions');return}
 if(kind==='method-library'){OryviaMethodLibrary.restoreSaved(r);goto('method-library');return}
 if(kind==='environment-structure'){OryviaEnvironmentStructure.restoreSaved(r);goto('environment-structure');return}
 if(kind==='read-mapping'){Object.assign(OryviaReadMapping.state,{result:r,error:'',progress:'',job:null});goto('read-mapping');return}
 if(kind==='phenotype-graph'){OryviaPhenotypeGraph.restoreSaved(r);goto('phenotype-graph');return}
 if(kind==='crossdisciplinary'){OryviaCrossLab.restoreSaved(r);goto('crossdisciplinary');return}
 if(kind==='gwas-figures'){R.detail=r;showFigures(r);return}
}
async function followWorkflow(id){
 if(!/^[A-Za-z0-9_]{1,100}$/.test(id))return;
 if(OryviaWorkflow.state.busy&&OryviaWorkflow.state.job?.id!==id)throw Error(t('wait'));
 const task=OryviaWorkflow.resume(id);goto('workflow');return task;
}
function showFigures(r){const base=r.file_url||r.file_base_url||'/api/gwas-figures-file/'+encodeURIComponent(r.id)+'/render/';const url=name=>base+String(name).split('/').map(encodeURIComponent).join('/');document.querySelector('#app').innerHTML=`<section class="record-browser" data-no-i18n>${header()}<div class="record-toolbar"><button class="button" data-record-back>${t('back')}</button><span>${e(r.id)}</span><a class="button" href="${e(r.download_url)}" download>${t('download')}</a></div><div class="record-gallery">${(r.pages||[]).map(p=>`<article><h2>${e(p.trait)} · ${e(p.model)}</h2><p>${e(p.plot)}</p>${p.files?.png?`<img src="${e(url(p.files.png))}" alt="${e(p.plot)}" loading="lazy">`:''}<div>${['pdf','svg','png'].filter(f=>p.files?.[f]).map(f=>`<a class="button small" href="${e(url(p.files[f]))}" download>${f.toUpperCase()} ↓</a>`).join('')}</div></article>`).join('')}</div></section>`;}
async function openFromButton(button){
 const [kind,id]=button.dataset.recordOpen.split('|');
 const card=button.closest('.record-card');
 const note=card?.querySelector('[data-record-open-status]')||document.createElement('p');
 if(card&&!note.isConnected){
  note.dataset.recordOpenStatus='';
  note.setAttribute('role','status');
  card.append(note);
 }
 const ticket=String(++openStatusSequence);
 note.dataset.request=ticket;
 note.textContent=t('openingResult');
 button.disabled=true;
 button.setAttribute('aria-busy','true');
 try{
  await open(kind,id,button.dataset.recordTarget||'results');
  if(note.dataset.request===ticket)note.remove();
 }catch(error){
  if(note.dataset.request===ticket)note.textContent=[t('openFailed'),error.message].filter(Boolean).join(' ');
 }finally{
  if(button.isConnected){
   button.disabled=false;
   button.removeAttribute('aria-busy');
  }
 }
}
let openStatusSequence=0;
document.addEventListener('click',ev=>{const n=ev.target.closest('[data-record-open],[data-record-refresh],[data-record-page],[data-record-back],[data-follow-workflow]');if(!n||n.disabled)return;if(n.hasAttribute('data-record-refresh')||n.hasAttribute('data-record-back'))render();if(n.dataset.recordPage){R.page+=Number(n.dataset.recordPage);paint()}if(n.dataset.followWorkflow){n.disabled=true;followWorkflow(n.dataset.followWorkflow).catch(err=>{n.disabled=false;toast(err.message)})}if(n.dataset.recordOpen)openFromButton(n)});
historyView=render;window.OryviaSavedRecords={render,state:R,manage,filtered,displayRecord,showManager,managementMarkup,emptyMarkup,recordMarkup,unavailable,managerTitle,refreshManagerLanguage,translations:words,open,ensureNativeInputs,restoreGwas,followWorkflow,t};
window.addEventListener('oryvia-language-changed',()=>{refreshManagerLanguage();if(S.view==='history'){if(R.detail)showFigures(R.detail);else paint()}});
})();
