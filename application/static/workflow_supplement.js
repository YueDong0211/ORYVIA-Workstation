/* Downstream analysis keeps the completed workflow as its immutable source. */
(()=>{'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const L={
 alphaRange:["输入大于 0、小于 1 的概率，例如 0.05 或 5e-2。","輸入大於 0、小於 1 的機率，例如 0.05 或 5e-2。","Enter a probability strictly between 0 and 1, such as 0.05 or 5e-2.","Saisissez une probabilité strictement comprise entre 0 et 1, par exemple 0,05 ou 5e-2.","Introduzca una probabilidad estrictamente entre 0 y 1, por ejemplo 0,05 o 5e-2.","Sartu 0 baino handiagoa eta 1 baino txikiagoa dan probabilitatea, adibidez 0,05 edo 5e-2.","Introduïu una probabilitat estrictament entre 0 i 1, com ara 0,05 o 5e-2."],
 topRange:["输入 1 至 10 000 的整数，例如 20。","輸入 1 至 10 000 的整數，例如 20。","Enter a whole number from 1 to 10,000, such as 20.","Saisissez un entier de 1 à 10 000, par exemple 20.","Introduzca un entero de 1 a 10 000, por ejemplo 20.","Sartu 1 eta 10 000 arteko zenbaki osoa, adibidez 20.","Introduïu un enter de l’1 al 10 000, com ara 20."],
 graphImport:["在表型网络页导入一列样本 ID 和至少 3 个有变异的数值性状。","在表型網絡頁匯入一欄樣本 ID 和至少 3 個有變異的數值性狀。","Import a sample ID column and at least three variable numeric traits on the phenotype network page.","Dans la page des réseaux, importez un identifiant par échantillon et au moins trois caractères numériques variables.","En la página de redes, importe una columna de ID de muestra y al menos tres rasgos numéricos con variación.","Fenotipo-sareen orrian, inportatu lagin-ID zutabea eta gutxienez hiru zenbakizko ezaugarri aldakor.","A la pàgina de xarxes fenotípiques, importeu una columna d’ID de mostra i almenys tres trets numèrics variables."],
 environmentImport:["导入首列为材料 ID 的表型表，每个环境对应一列同一性状。扫描后设置环境名和计量单位。","匯入首欄為材料 ID 的表型表，每個環境對應一欄同一性狀。掃描後設定環境名及計量單位。","Import a phenotype table with material IDs in the first column and one column per environment for the same trait. After scanning, specify environment names and the unit.","Importez les identifiants en première colonne et une colonne par environnement pour le même caractère. Après lecture, donnez les noms des environnements et l’unité.","Importe identificadores en la primera columna y una columna por ambiente para el mismo rasgo. Tras leer la tabla, indique los nombres de los ambientes y la unidad.","Inportatu materialen IDak lehenengo zutabean eta ezaugarri beraren zutabe bat ingurune bakoitzeko. Eskaneatu ondoren, zehaztu inguruneen izenak eta unitatea.","Importeu els identificadors a la primera columna i una columna per ambient per al mateix tret. Un cop llegides les dades, indiqueu els noms dels ambients i la unitat."],
 environmentConfigure:["已找到原始表型表。打开多环境结构，选择同一性状的环境列，填写环境名和单位。","已找到原始表型表。開啟多環境結構，選取同一性狀的環境欄，填寫環境名和單位。","The original phenotype table is available. Open Multienvironment structure to select columns for the same trait and specify the environment names and unit.","La table d’origine est disponible. Ouvrez la structure multi-environnement pour choisir les colonnes d’un même caractère et préciser les noms et l’unité.","Está disponible la tabla original. Abra Estructura multiambiente para elegir las columnas de un mismo rasgo e indicar los nombres y la unidad.","Jatorrizko fenotipo-taula prest dago. Zabaldu ingurune anitzeko egitura, aukeratu ezaugarri beraren zutabeak eta sartu izenak eta unitatea.","La taula original és disponible. Obriu Estructura multiambient per triar les columnes d’un mateix tret i indicar els noms i la unitat."],
 genesConfigure:["在参考基因组步骤选定与标记坐标一致的参考组装，确认基因注释后再查看区间。","在參考基因組步驟選定與標記座標一致的參考組裝，確認基因註解後再查看區間。","In the reference genome step, choose the assembly used by the marker coordinates and verify its gene annotation before viewing intervals.","À l’étape du génome de référence, choisissez l’assemblage des coordonnées des marqueurs et vérifiez l’annotation avant de consulter les intervalles.","En Genoma de referencia, elija el ensamblaje de las coordenadas de los marcadores y verifique la anotación antes de ver los intervalos.","Erreferentzia-genomaren urratsean, aukeratu markatzaileen koordenatuen mihiztadura eta egiaztatu anotazinoa tarteak ikusi aurretik.","Al pas del genoma de referència, trieu l’assemblatge de les coordenades dels marcadors i comproveu l’anotació abans de consultar els intervals."],
 inputLocation:["打开该方法，在「输入与计算」中按上面的清单导入数据和核对设置。","開啟該方法，在「輸入與計算」中按上方的清單匯入資料並核對設定。","Open the method and use its Inputs and computation tab to supply the listed data and review the settings.","Ouvrez la méthode, puis utilisez l’onglet Entrées pour fournir les données indiquées et vérifier les réglages.","Abra el método y use la pestaña Entradas para aportar los datos indicados y revisar los ajustes.","Zabaldu metodoa eta erabili Sarrerak fitxea adierazitako datuak eta ezarpenak prestatzeko.","Obriu el mètode i feu servir la pestanya Entrades per aportar les dades indicades i revisar la configuració."],
 moduleLocation:["打开说明中的分析入口，按页面提示导入所需数据。","開啟說明中的分析入口，按頁面提示匯入所需資料。","Use the analysis link in the method details to open its input controls.","Suivez le lien dans le détail de la méthode pour accéder aux champs de saisie.","Siga el enlace en los detalles del método para abrir sus controles de entrada.","Erabili metodoaren xehetasunetako esteka sarrera-kontrolak zabaltzeko.","Seguiu l’enllaç dels detalls del mètode per obrir els controls d’entrada."],
 savedLocation:["当前结果编号会带到方法页。在「输入」里确认可重用的数据；还可选择其他保存结果。","目前結果編號會帶到方法頁。在「輸入」內確認可重用的資料；亦可選擇其他已儲存結果。","The method receives this result’s ID. In Inputs, confirm that it contains the required data or select another saved result.","La méthode reçoit l’identifiant du résultat. Dans Entrées et calcul, vérifiez les données requises ou choisissez un autre résultat enregistré.","El método recibe el ID del resultado. En Entradas y cálculo, compruebe los datos requeridos o elija otro resultado guardado.","Metodoak emaitzaren IDa jasoten dau. Sarreretan, baieztatu eskatutako datuak edo aukeratu gordetako beste emaitza bat.","El mètode rep l’ID del resultat. A Entrades i càlcul, comproveu les dades necessàries o trieu un altre resultat desat."],

 queue:['本次后续计划','本次後續計畫','Follow-up plan','Plan de suivi','Plan de seguimiento','Jarraipen-plana','Pla de seguiment'],
 queueHelp:['选一个方法查看所需数据。可先加入计划，再逐项上传资料并运行。','選取方法可查看所需資料。可先加入計畫，再逐項上傳資料並執行。','Select a method to see its required data. Add it to the plan, then supply inputs and run it separately.','Choisissez plusieurs méthodes et vérifiez leurs entrées ici, puis configurez-les. La sélection ne lance aucun calcul et ne remplit pas les données manquantes.','Elija varios métodos y revise sus entradas aquí; después configure cada uno. Seleccionar no inicia cálculos ni rellena datos faltantes.','Aukeratu metodo batzuk eta berrikusi sarrerak hemen; ondoren konfigurau bakoitza. Hautatzeak ez dau kalkulurik abiatzen edo falta diran datuak beteten.','Trieu diversos mètodes i reviseu les entrades aquí; després configureu-los. Seleccionar no inicia càlculs ni omple dades mancants.'],
 requirements:['需要的输入','需要的輸入','Required inputs','Entrées requises','Entradas necesarias','Beharrezko sarrerak','Entrades necessàries'],
 addPlan:['加入计划','加入計畫','Add to plan','Ajouter au plan','Añadir al plan','Gehitu planera','Afegeix al pla'],
 inPlan:['已加入计划','已加入計畫','In plan','Dans le plan','En el plan','Planean','Al pla'],
 removePlan:['移出计划','移出計畫','Remove from plan','Retirer du plan','Quitar del plan','Kendu planetik','Treu del pla'],
 planEmpty:['尚未选择后续方法。','尚未選擇後續方法。','No follow-up methods selected.','Aucune méthode de suivi sélectionnée.','No se han elegido métodos posteriores.','Ez dago jarraipen-metodorik aukeratuta.','No s’han triat mètodes posteriors.'],
 configuredSeparately:['各方法分别保存设置与计算结果；返回此分析后可继续处理计划中的其他方法。','各方法分別儲存設定與計算結果；返回此分析後可繼續處理計畫中其他方法。','Each method keeps its own settings and results. Return to this analysis to continue with other planned methods.','Chaque méthode conserve ses réglages et résultats. Revenez à cette analyse pour poursuivre les autres méthodes prévues.','Cada método conserva sus ajustes y resultados. Vuelva a este análisis para continuar con los demás métodos previstos.','Metodo bakoitzak bere ezarpenak eta emaitzak gordeten ditu. Itzuli analisi honetara beste metodoekin jarraitzeko.','Cada mètode conserva els ajustos i resultats. Torneu a aquesta anàlisi per continuar amb els altres mètodes previstos.'],
 coloc:['区域共定位','區域共定位','Regional colocalization','Colocalisation régionale','Colocalización regional','Eskualdeko kolokalizazinoa','Colocalització regional'],
 colocNeed:['需要两个独立研究的完整区域效应与标准误、相同参考组装及对齐的等位基因；关联结果不能替代第二个研究。','需要兩個獨立研究的完整區域效應與標準誤、相同參考組裝及對齊等位基因；關聯結果不能替代第二個研究。','Requires full regional effects and standard errors from two independent studies, matching assemblies and aligned alleles. This association cannot supply the second study.','Requiert les effets régionaux complets et erreurs-types de deux études indépendantes, des assemblages identiques et des allèles alignés. Cette association ne fournit pas la seconde étude.','Requiere efectos regionales completos y errores estándar de dos estudios independientes, ensamblajes iguales y alelos alineados. Esta asociación no aporta el segundo estudio.','Bi ikerketa independenteren eskualdeko efektu eta errore estandar osoak, mihiztadura berdinak eta alelo lerrokatuak behar dira. Asoziazino honek ez dau bigarren ikerketa emoten.','Calen efectes regionals complets i errors estàndard de dos estudis independents, assemblatges iguals i al·lels alineats. Aquesta associació no aporta el segon estudi.'],
 graphRisk:['图滤波风险与噪声传播','圖濾波風險與雜訊傳播','Graph-filter risk and noise propagation','Risque du filtrage et propagation du bruit','Riesgo de filtrado y propagación del ruido','Grafo-iragazkiaren arriskua eta zarataren hedapena','Risc del filtratge i propagació del soroll'],
 graphRiskNeed:['需要未收缩效应、完整抽样协方差与外部图；单列 P 值或后验标准差不满足输入条件。','需要未收縮效應、完整抽樣共變異數與外部圖；單列 P 值或後驗標準差不滿足輸入條件。','Requires unshrunk effects, full sampling covariance and an external graph. P values or posterior standard deviations alone are insufficient.','Requiert des effets non rétrécis, la covariance d’échantillonnage complète et un graphe externe. Valeurs P ou écarts-types a posteriori seuls insuffisants.','Requiere efectos sin contracción, covarianza de muestreo completa y un grafo externo. Solo valores P o desviaciones posteriores no bastan.','Efektu uzkurtu gabeak, laginketa-kobariantza osoa eta kanpoko grafoa behar dira. P balioak edo posterior desbideratzeak bakarrik ez dira nahikoa.','Calen efectes sense contracció, covariància mostral completa i un graf extern. Només valors P o desviacions posteriors no són suficients.'],
 title:['补充方法','補充方法','Additional methods','Méthodes complémentaires','Métodos complementarios','Metodo osagarriak','Mètodes complementaris'],
 intro:['选择本次要运行的分析。完成关联分析后，可在结果页补做。','選擇關聯後的效應估計與探索方法，亦可在結果頁追加。','Choose effect estimation and downstream analyses, or add them after the scan.','Choisissez les estimations et analyses complémentaires, ou ajoutez-les après le scan.','Seleccione estimaciones y análisis posteriores, o añádalos al terminar.','Aukeratu efektuen estimazinoa eta ondorengo analisiak; eskaneatu ostean be gehitu leitekez.','Trieu estimacions i anàlisis posteriors, o afegiu-les en acabar.'],
 expandHelp:["选择补充方法与后续工具", "選擇補充方法及後續工具", "Choose additional methods and downstream tools", "Choisir les méthodes et outils complémentaires", "Elegir métodos y herramientas posteriores", "Aukeratu metodo eta ondorengo tresna osagarriak", "Trieu mètodes i eines complementàries"],
 selectedCount:["已选方法", "已選方法", "methods selected", "méthodes sélectionnées", "métodos seleccionados", "aukeratutako metodoak", "mètodes seleccionats"],
 continue:['继续分析','繼續分析','Continue analysis','Poursuivre l’analyse','Continuar el análisis','Jarraitu analisiagaz','Continua l’anàlisi'],
 reuse:['沿用本次关联结果；补充计算单独保存。','沿用本次關聯結果；補充計算另行儲存。','Reuse this association result; downstream calculations are saved separately.','Réutilisez ce résultat ; les calculs complémentaires sont enregistrés séparément.','Reutilice este resultado; los cálculos adicionales se guardan por separado.','Berrerabili asoziazio-emaitza hau; kalkulu osagarriak bereizita gordeten dira.','Reutilitzeu aquest resultat; els càlculs addicionals es desen per separat.'],
 effect:['效应与稳定性','效應與穩定性','Effects and stability','Effets et stabilité','Efectos y estabilidad','Efektuak eta egonkortasuna','Efectes i estabilitat'],
 biology:['解释与探索','解釋與探索','Interpretation and exploration','Interprétation et exploration','Interpretación y exploración','Interpretazinoa eta esplorazinoa','Interpretació i exploració'],
 resolution:['候选效应区间与名次','候選效應區間與名次','Candidate effect intervals and ranks','Résolution a posteriori et ensembles candidats','Resolución posterior y conjuntos candidatos','Posterior bereizmena eta hautagai multzoak','Resolució posterior i conjunts candidats'],
 resolutionHelp:['查看同时后验可信区间、名次范围，以及效应超过实际阈值的概率。','查看同時後驗可信區間、名次範圍，以及效應超過實際閾值的機率。','Compare simultaneous posterior credible intervals, rank bounds and probabilities of exceeding a practical effect threshold.','Comparer intervalles simultanés, bornes de rang et probabilités d’effet pratique.','Comparar intervalos simultáneos, límites de rango y probabilidades de efecto práctico.','Alderatu aldibereko tarteak, sailkapen-mugak eta efektu praktikoaren probabilitateak.','Compareu intervals simultanis, límits de rang i probabilitats d’efecte pràctic.'],
 geometry:['多性状响应结构','多性狀反應結構','Multitrait response geometry','Géométrie des réponses multicaractères','Geometría de respuesta multirrasgo','Ezaugarri anitzeko erantzunen geometria','Geometria de resposta multicaràcter'],
 geometryHelp:['比较响应幅度、方向抵消与条件维度。','比較反應幅度、方向抵消及條件維度。','Compare response amplitude, directional cancellation and condition dimension.','Comparer amplitude, compensation directionnelle et dimension des conditions.','Comparar amplitud, cancelación direccional y dimensión de condiciones.','Alderatu erantzunaren anplitudea, norabide-ezeztapena eta baldintzen dimentsinoa.','Compareu amplitud, cancel·lació direccional i dimensió de condicions.'],
 agreement:['效应方向的模型间一致性','效應方向的模型間一致性','Agreement in effect direction across models','Concordance des états entre modèles','Concordancia entre estados de modelos','Eredu-egoeren arteko adostasuna','Concordança entre estats de models'],
 agreementHelp:['比较同一估计目标在两种设置中的后验方向状态。','比較相同估計目標在兩種設定中的後驗方向狀態。','Compare posterior directional states for the same estimand under two settings.','Comparer les états directionnels d’un même paramètre sous deux réglages.','Comparar estados direccionales del mismo parámetro con dos ajustes.','Alderatu estimazio-helburu beraren posterior norabide-egoerak bi ezarpenetan.','Compareu estats direccionals del mateix paràmetre amb dos ajustos.'],
 posteriorNeed:['先启用贝叶斯效应估计','先啟用貝葉斯效應估計','Enable Bayesian effect estimation first','Activer d’abord les effets bayésiens','Active primero los efectos bayesianos','Gaitu lehenengo Bayes efektuen estimazinoa','Activeu primer els efectes bayesians'],
 twoTraits:['需要至少两个性状及共同效应尺度','需要至少兩個性狀及共同效應尺度','Requires at least two traits and a common effect scale','Au moins deux caractères et une échelle commune requis','Requiere dos caracteres y una escala común','Ezaugarri bi eta efektu-eskala komuna behar dira','Calen dos caràcters i una escala comuna'],
 twoModels:['同一个位点或编码模式、同一性状，须有两套模型的后验结果','同一個基因座或編碼模式、同一性狀，須有兩套模型的後驗結果','Requires two sets of posterior estimates for the same variant or encoded pattern and trait','Résultats a posteriori appariés sous deux réglages requis','Requiere posteriores emparejados de dos ajustes','Bi ezarpenetako posterior parekatuak behar dira','Calen posteriors aparellats de dos ajustos'],
 scale:['我已核对所选性状的效应单位、尺度与估计目标可比较','已核對所選性狀的效應單位、尺度及估計目標可比較','I checked that selected traits have comparable effect units, scales and estimands','J’ai vérifié la comparabilité des unités, échelles et paramètres estimés','He comprobado unidades, escalas y parámetros estimados comparables','Egiaztau dot aukeratutako ezaugarrien unitateak, eskalak eta estimazio-helburuak konparagarriak dirala','He comprovat unitats, escales i paràmetres estimats comparables'],
 traits:['比较性状','比較性狀','Traits to compare','Caractères à comparer','Rasgos a comparar','Alderatu beharreko ezaugarriak','Caràcters a comparar'],
 settings:['计算参数','計算參數','Calculation parameters','Paramètres de calcul','Parámetros de cálculo','Kalkuluaren parametroak','Paràmetres de càlcul'],
 alpha:['后验尾部概率上限 α','後驗尾端機率上限 α','Posterior tail probability budget α','Budget de probabilité de queue a posteriori α','Presupuesto de probabilidad en las colas posteriores α','Isats posteriorreko probabilitatearen muga α','Límit de probabilitat de cua posterior α'],
 top:['计划验证数量 k','計劃驗證數量 k','Planned validation capacity k','Capacité de validation prévue k','Capacidad de validación prevista k','Aurreikusitako balidazino kopurua k','Capacitat de validació prevista k'],
 parameterHelp:['在同一比较集合内，后验同时覆盖概率至少为 1 − α。k 是你计划验证的候选数量。','在同一比較集合內，後驗同時覆蓋機率至少為 1 − α。k 是你計畫驗證的候選數量。','Posterior simultaneous coverage is at least 1 − α within one comparison family. Set k to the number of candidates you plan to validate.','La couverture simultanée vaut 1 − α. Fixez k selon la capacité de validation ; effets et ensemble comparé sont conservés.','La cobertura simultánea es 1 − α. Fije k según su capacidad de validación; se conservan efectos y conjunto comparado.','Aldibereko estaldura 1 − α da. Zehaztu k balidau ahal dan kopuruaren arabera; efektuak eta konparazino multzoa mantentzen dira.','La cobertura simultània és 1 − α. Fixeu k segons la capacitat de validació; es conserven efectes i conjunt comparat.'],
 run:['计算所选方法','計算所選方法','Calculate selected methods','Calculer les méthodes sélectionnées','Calcular métodos seleccionados','Kalkulau aukeratutako metodoak','Calcula els mètodes seleccionats'],
 working:['正在计算','正在計算','Calculating','Calcul en cours','Calculando','Kalkulatzen','Calculant'],
 open:['打开分析','開啟分析','Open analysis','Ouvrir l’analyse','Abrir análisis','Zabaldu analisia','Obre l’anàlisi'],
 addInputs:['补充数据','補充資料','Add data','Ajouter les données','Añadir datos','Gehitu datuak','Afegeix dades'],
 needRun:['完成关联分析后可作图。','完成關聯分析後可繪圖。','Plots are available after association analysis.','Les figures sont disponibles après l’analyse d’association.','Los gráficos estarán disponibles tras el análisis de asociación.','Grafikoak asoziazino-analisiaren ostean dagoz eskuragarri.','Els gràfics estaran disponibles després de l’anàlisi d’associació.'],
 annotationInputs:['请准备候选基因、受检背景基因及功能注释表。','請準備候選基因、受檢背景基因及功能註解表。','Supply candidate genes, the tested background genes and a functional annotation table.','Fournissez les gènes candidats, les gènes de fond testés et une table d’annotation fonctionnelle.','Aporte genes candidatos, genes de fondo evaluados y una tabla de anotación funcional.','Emon hautagai-geneak, aztertutako atzeko planoko geneak eta anotazino funtzionalen taula.','Aporteu gens candidats, gens de fons analitzats i una taula d’anotació funcional.'],
 catalogPending:['正在加载方法目录…','正在載入方法目錄…','Loading methods…','Chargement des méthodes…','Cargando métodos…','Metodoak kargatzen…','S’estan carregant els mètodes…'],
 catalogUnavailable:['未能加载方法目录。','無法載入方法目錄。','Could not load the method catalogue.','Impossible de charger le catalogue des méthodes.','No se pudo cargar el catálogo de métodos.','Ezin izan da metodoen katalogoa kargau.','No s’ha pogut carregar el catàleg de mètodes.'],
 catalogEmpty:['目录中没有可运行的方法。','目錄中沒有可執行的方法。','The catalogue contains no runnable methods.','Le catalogue ne contient aucune méthode exécutable.','El catálogo no contiene métodos ejecutables.','Katalogoak ez dau metodo exekutagarririk.','El catàleg no conté mètodes executables.'],
 retryCatalog:['重新加载','重新載入','Retry','Réessayer','Reintentar','Saiatu barriro','Torna-ho a provar'],
 result:['查看补充结果','檢視補充結果','View additional results','Voir les résultats complémentaires','Ver resultados adicionales','Ikusi emaitza osagarriak','Mostra resultats addicionals'],
 completed:['已计算','已計算','Calculated','Calculé','Calculado','Kalkulatuta','Calculat'],
 partial:['部分方法需要补充输入，请查看逐项状态','部分方法需補充輸入，請檢視各項狀態','Some methods need additional inputs; inspect individual statuses','Certaines méthodes nécessitent des données supplémentaires ; consultez leur état','Algunos métodos requieren datos adicionales; revise cada estado','Metodo batzuek datu gehiago behar dabez; ikusi bakoitzaren egoera','Alguns mètodes necessiten dades addicionals; consulteu cada estat'],
 failed:['计算未完成，可重试；关联结果已保留。','計算未完成，可重試；關聯結果已保留。','Calculation did not finish. Retry; the association result is retained.','Le calcul n’a pas abouti. Réessayez ; le résultat d’association est conservé.','El cálculo no terminó. Reintente; la asociación se conserva.','Kalkulua ez da amaitu. Saiatu barriro; asoziazio-emaitza gordeta dago.','El càlcul no ha acabat. Reintenteu; l’associació es conserva.'],
 source:['来源分析','來源分析','Source analysis','Analyse source','Análisis de origen','Jatorrizko analisia','Anàlisi d’origen'],
 busy:['该模块正在计算，请完成后再切换来源。','此模組正在計算，完成後再切換來源。','This module is calculating. Wait before changing its source.','Ce module calcule. Attendez avant de changer sa source.','El módulo está calculando. Espere antes de cambiar su origen.','Modulua kalkulatzen dago. Itxaron jatorria aldatu aurretik.','El mòdul està calculant. Espereu abans de canviar-ne l’origen.'],
 nativePlots:['结果图形与导出','結果圖形及匯出','Result figures and export','Figures et export des résultats','Figuras y exportación de resultados','Emaitzen irudiak eta esportazinoa','Figures i exportació de resultats'],
 plots:['曼哈顿图、QQ 图与火山图','曼哈頓圖、QQ 圖及火山圖','Manhattan, QQ and volcano plots','Graphiques Manhattan, QQ et volcan','Gráficos Manhattan, QQ y volcán','Manhattan, QQ eta sumendi-grafikoak','Gràfics Manhattan, QQ i volcà'],
 genes:['LD 区间与候选基因','LD 區間及候選基因','LD intervals and candidate genes','Intervalles LD et gènes candidats','Intervalos LD y genes candidatos','LD tarteak eta gene hautagaiak','Intervals LD i gens candidats'],
 functional:['候选基因功能证据','候選基因功能證據','Candidate-gene functional evidence','Données fonctionnelles des gènes candidats','Evidencia funcional de genes candidatos','Gene hautagaien ebidentzia funtzionala','Evidència funcional de gens candidats'],
 genesNeed:['需先完成参考组装核对与候选基因注释','須先完成參考組裝核對及候選基因註解','Requires a checked assembly and candidate-gene annotation','Assemblage vérifié et annotation des candidats requis','Requiere ensamblaje comprobado y anotación de candidatos','Egiaztatutako mihiztadura eta hautagaien anotazinoa behar dira','Calen assemblatge comprovat i anotació de candidats'],
 graph:['表型网络与图傅里叶','表現型網絡及圖傅立葉','Phenotype networks and graph Fourier analysis','Réseaux phénotypiques et analyse de Fourier sur graphe','Redes fenotípicas y Fourier en grafos','Fenotipo-sareak eta grafoen Fourier analisia','Xarxes fenotípiques i Fourier en grafs'],
 environment:['多环境结构 · AMMI / GGE','多環境結構 · AMMI / GGE','Multienvironment structure · AMMI / GGE','Structure multi-environnement · AMMI / GGE','Estructura multiambiente · AMMI / GGE','Ingurune anitzeko egitura · AMMI / GGE','Estructura multiambient · AMMI / GGE'],
 phenotypeNeed:['请在分析页面导入表型表，或选择已经核对的表型资料。','請在分析頁面匯入表現型表，或選擇已核對的表現型資料。','Import a phenotype table or select checked phenotypes on the analysis page.','Table phénotypique source requise','Requiere la tabla fenotípica original','Jatorrizko fenotipo-taula behar da','Cal la taula fenotípica original'],
 gformula:['贝叶斯因果标准化','貝葉斯因果標準化','Bayesian causal standardization','Standardisation causale bayésienne','Estandarización causal bayesiana','Bayes estandarizazino kausala','Estandardització causal bayesiana'],
 gformulaNeed:['补充个体层面的暴露、结局与协变量，指定因果模型','補充個體層級的暴露、結局及共變量，指定因果模型','Add individual-level exposure, outcome and covariates; specify a causal model','Ajouter exposition, résultat et covariables individuels ; spécifier le modèle causal','Añada exposición, desenlace y covariables individuales; defina el modelo causal','Gehitu banakoen esposizinoa, emaitza eta kobariableak; zehaztu eredu kausala','Afegiu exposició, desenllaç i covariables individuals; definiu el model causal'],
 cause:['贝叶斯孟德尔随机化 · CAUSE','貝葉斯孟德爾隨機化 · CAUSE','Bayesian Mendelian randomization · CAUSE','Randomisation mendélienne bayésienne · CAUSE','Aleatorización mendeliana bayesiana · CAUSE','Bayes Mendel ausazkotzea · CAUSE','Aleatorització mendeliana bayesiana · CAUSE'],
 causeNeed:['准备暴露和结局的 GWAS 效应、标准误及等位基因，还需已做 LD 剪枝的变异集合。','準備暴露與結局的 GWAS 效應、標準誤及等位基因，另需已做 LD 剪枝的變異集合。','Supply exposure and outcome GWAS effects, standard errors and alleles, plus LD-pruned variant sets.','Fournissez effets GWAS, erreurs-types et allèles d’exposition et de résultat, ainsi que des ensembles élagués selon le LD.','Aporte efectos GWAS de exposición y desenlace, errores estándar, alelos y conjuntos depurados por LD.','Emon esposizinoaren eta emaitzaren GWAS efektuak, errore estandarrak, aleloak eta LD bidez iragazitako aldaerak.','Aporteu efectes GWAS d’exposició i desenllaç, errors estàndard, al·lels i conjunts depurats per LD.'],
 more:['其他工具与方法','其他工具及方法','Other tools and methods','Autres outils et méthodes','Otras herramientas y métodos','Beste tresna eta metodo batzuk','Altres eines i mètodes'],
 choose:['选择方法','選擇方法','Choose a method','Choisir une méthode','Elegir un método','Aukeratu metodo bat','Tria un mètode'],
 library:['浏览全部方法','瀏覽全部方法','Browse all methods','Parcourir les méthodes','Explorar métodos','Arakatu metodo guztiak','Explora els mètodes'],
 prepared:['可从当前结果继续','可由目前結果繼續','Continue from this result','Continuer depuis ce résultat','Continuar desde este resultado','Jarraitu emaitza honetatik','Continua des d’aquest resultat'],
 selected:['随本次分析执行','隨本次分析執行','Run with this analysis','Exécuter avec cette analyse','Ejecutar con este análisis','Exekutau analisi honegaz','Executa amb aquesta anàlisi'],
 selectOne:['请选择至少一种方法。','請選擇至少一種方法。','Select at least one method.','Sélectionnez au moins une méthode.','Seleccione al menos un método.','Aukeratu metodo bat gitxienez.','Seleccioneu almenys un mètode.']
};
const t=k=>L[k]?.[Math.max(0,locales.indexOf(window.OryviaI18n?.locale))]||k;
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cross=[['posterior_resolution','resolution'],['response_geometry','geometry'],['sign_state_agreement','agreement']];
const plan={modules:new Set(),scale:false,traits:[],alpha:.05,top:10,queued:new Set(),preview:''};
const disclosures={native:{source:null,open:false},workflow:{source:null,open:false}};
const records=new Map(),pendingPlans=new Map(),bindings=new WeakMap();let catalog=null,catalogLoading=null,catalogFailed=false;
const W=()=>window.OryviaWorkflow?.state;
const idOf=r=>r?.id||r?.run_id;
const native=r=>!!r&&!r.normalized&&!!r.run_id;
const active=r=>native(r)?typeof S!=='undefined'&&S.result===r:W()?.result===r;
const posteriorRows=r=>r?.posterior?.rows||r?.components||[];
const sourceBody=r=>native(r)?{parent_run_id:idOf(r)}:{workflow_id:idOf(r)};
const locked=()=>!!W()?.busy||!!window.OryviaWorkflow?.hasPendingJob?.();
const safeID=id=>typeof id==='string'&&/^[A-Za-z0-9_]{1,100}$/.test(id);
function entry(r){const id=idOf(r);if(!safeID(id))throw Error(t('failed'));if(!records.has(id))records.set(id,{source:r,queued:new Set(native(r)?[]:pendingPlans.get(id)||[]),preview:'',modules:new Set(),traits:[],scale:false,alpha:.05,top:10,busy:false,error:'',output:null,job:null});return records.get(id)}
function traits(r){return [...new Set((r?r.posterior?.rows||r.pattern_rows||r.rows||r.components||r.normalized?.rows||[]:window.OryviaWorkflowDetails?.selectedRows?.()||[]).map(v=>v.trait||v.name).filter(Boolean))]}
function reason(method,r){
 if(r?!posteriorRows(r).some(v=>v.components||v.weights):!W()?.modules?.has('posterior'))return 'posteriorNeed';
 if(method==='response_geometry'&&traits(r).length<2)return 'twoTraits';
 if(method==='sign_state_agreement'){
  const modelByTarget=new Map();
  for(const row of posteriorRows(r)){
   const variant=row.pattern??row.pattern_id??row.marker_id;
   if(!variant||!row.trait||!row.model||!(row.components||row.weights))continue;
   const target=JSON.stringify([variant,row.trait]),model=JSON.stringify([row.model,row.posterior_model]);
   if(modelByTarget.has(target)&&modelByTarget.get(target)!==model)return '';
   modelByTarget.set(target,model);
  }
  return 'twoModels';
 }
 return '';
}
function reconcile(state,r){for(const m of state.modules)if(reason(m,r))state.modules.delete(m);state.traits=state.traits.filter(v=>traits(r).includes(v))}
function comparisonValue(key,value){
 const draft=String(value??'').trim();
 if(key==='top')return /^\d+$/.test(draft)?Number(draft):NaN;
 return /^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?$/.test(draft)?Number(draft.replace(',','.')):NaN;
}
function comparisonIssue(key,value){
 const n=comparisonValue(key,value);
 return key==='alpha'?!(n>0&&n<1):!(Number.isInteger(n)&&n>=1&&n<=10000);
}
function comparisonField(key,state,r,disabled){
 const id='ws-'+(r?'result':'plan')+'-'+key+'-range',invalid=comparisonIssue(key,state[key]);
 return '<label>'+e(t(key))+'<input data-ws-'+key+' type="text" inputmode="'+(key==='alpha'?'decimal':'numeric')+'" autocomplete="off" aria-invalid="'+invalid+'" aria-describedby="'+id+'" value="'+e(state[key])+'" '+disabled+'><small id="'+id+'" data-ws-range="'+key+'" class="ws-range '+(invalid?'is-invalid':'')+'">'+e(t(key+'Range'))+'</small></label>';
}
function config(state,r){
 reconcile(state,r);if(!state.modules.size)return null;
 for(const key of ['alpha','top'])if(comparisonIssue(key,state[key]))throw Error(t(key)+' · '+t(key+'Range'));
 if(state.modules.has('response_geometry')&&(!state.scale||(state.traits.length||traits(r).length)<2))throw Error(t('twoTraits'));
 return {modules:[...state.modules],alpha:comparisonValue('alpha',state.alpha),top_k:comparisonValue('top',state.top),traits:[...state.traits],commensurate_scale_confirmed:state.scale,subspace_centering:'none'};
}
function comparisonHTML(state,r){
 reconcile(state,r);const frozen=r?state.busy:locked(),disabled=frozen?'disabled':'';
 return '<div class="ws-method-grid">'+cross.map(([method,key])=>{const why=reason(method,r);return '<label class="ws-method '+(why?'is-unavailable':'')+'"><input type="checkbox" data-ws-module="'+method+'" '+(state.modules.has(method)?'checked':'')+' '+(frozen||why?'disabled':'')+'><span><strong>'+e(t(key))+'</strong><small>'+e(t(key+'Help'))+'</small>'+(why?'<em>'+e(t(why))+'</em>':'')+'</span></label>'}).join('')+'</div>'+
 (state.modules.has('response_geometry')?'<fieldset class="ws-traits"><legend>'+t('traits')+'</legend>'+traits(r).map(trait=>'<label><input type="checkbox" data-ws-trait="'+e(trait)+'" '+(!state.traits.length||state.traits.includes(trait)?'checked':'')+' '+disabled+'>'+e(trait)+'</label>').join('')+'</fieldset><label class="ws-scale"><input type="checkbox" data-ws-scale '+(state.scale?'checked':'')+' '+disabled+'>'+t('scale')+'</label>':'')+
 '<details class="ws-parameters" '+(state.parametersOpen?'open':'')+'><summary>'+t('settings')+'</summary><div>'+['alpha','top'].map(key=>comparisonField(key,state,r,disabled)).join('')+'</div><p>'+t('parameterHelp')+'</p></details>';
}
function toolCards(r){
 const geneReady=!!r?.regions?.length&&r.module_status?.genes!=='awaiting_reference_confirmation';
 const phenotype=phenotypeSource(r),posteriorGraph=native(r)&&r.rows?.length;
 const items=[
  {key:'plots',note:r?'prepared':'needRun',disabled:!r},
  {key:'genes',note:geneReady?'prepared':'genesConfigure',action:geneReady?'open':'addInputs'},
  {key:'functional',note:'annotationInputs',action:'addInputs'},
  {key:'graph',note:phenotype||posteriorGraph?'prepared':'graphImport',action:phenotype||posteriorGraph?'open':'addInputs'},
  {key:'environment',note:phenotype?'environmentConfigure':'environmentImport',action:phenotype?'open':'addInputs'},
  ...[['gformula','gformulaNeed'],['cause','causeNeed'],['coloc','colocNeed'],['graphRisk','graphRiskNeed']]
   .map(([key,note])=>({key,note,action:'addInputs'}))
 ];
 return '<ul class="ws-tool-grid">'+items.map(({key,note,action,disabled})=>{
  const heading=t(key==='plots'&&native(r)?'nativePlots':key);
  return '<li><div><h4>'+e(heading)+'</h4><p>'+e(t(note))+'</p></div><button type="button" class="button small" aria-label="'+
   e(t(action||'open')+' · '+heading)+'" data-ws-open="'+key+'" '+(disabled||locked()?'disabled':'')+'>'+e(t(action||'open'))+'</button></li>';
 }).join('')+'</ul>';
}
const availableMethods=()=>catalog?.methods?.filter(m=>m.callable||m.status==='existing_workflow')||[];
function methodOptions(){const methods=availableMethods();const lang=window.OryviaI18n?.locale||'zh-Hans';return '<option value="">'+t('choose')+'</option>'+methods.map(m=>'<option value="'+e(m.id)+'">'+e(m.i18n?.[lang]?.title||(['zh-Hans','zh-Hant'].includes(lang)?m.title_zh:m.title_en))+'</option>').join('')}
function snapshotPlan(){return [...selection(plan).queued].filter(id=>!!methodInfo(id))}
function assignPlan(id,ids){if(!safeID(id)||!Array.isArray(ids)||ids.some(v=>!methodInfo(v)))return false;pendingPlans.set(id,[...new Set(ids)]);return true}
function selection(state){if(!(state.queued instanceof Set))state.queued=new Set();if(typeof state.preview!=='string')state.preview='';return state}
function methodInfo(id){return catalog?.methods?.find(m=>m.id===id&&(m.callable||m.status==='existing_workflow'))}
function methodTitle(m){const lang=window.OryviaI18n?.locale||'zh-Hans';return m.i18n?.[lang]?.title||(['zh-Hans','zh-Hant'].includes(lang)?m.title_zh:m.title_en)||window.OryviaRunRecord?.t('unnamed')||''}
function requirements(m){const lang=window.OryviaI18n?.locale||'zh-Hans',labels=m.i18n?.[lang]?.inputs||m.inputs||[];return '<ul>'+labels.map(v=>'<li>'+e(v)+'</li>').join('')+'</ul>'}
function inputLocation(m,r){
 if(!m.callable)return t('moduleLocation');
 if(r&&m.continuation?.input_reuse==='saved_result'&&(native(r)||m.continuation.workflow_posterior_supported))return t('savedLocation');
 return t('inputLocation');
}
function methodChooser(state,r){
 selection(state);const m=methodInfo(state.preview),disabled=(r?state.busy:false)||locked()?'disabled':'';
 const queued=[...state.queued].map(methodInfo).filter(Boolean);
 const availability=catalog?'ready':catalogFailed?'failed':'loading';
 return '<section class="ws-continuation-plan"><h3>'+e(t('queue'))+'</h3><p>'+e(t('queueHelp'))+'</p><div class="ws-more"><label>'+t('more')+'<select data-ws-method data-ws-selected="'+e(state.preview)+'" aria-label="'+e(t('choose'))+'" '+(disabled||availability!=='ready'?'disabled':'')+'>'+methodOptions()+'</select></label><button type="button" class="button" data-ws-library '+disabled+'>'+t('library')+' →</button></div>'+catalogFeedback(availability)+(m?'<article class="ws-method-preview"><h4>'+e(methodTitle(m))+'</h4><p>'+e(t('requirements'))+'</p>'+requirements(m)+'<p class="ws-input-location">'+e(inputLocation(m,r))+'</p><div class="ws-actions"><button type="button" class="button" data-ws-add="'+e(m.id)+'" '+(disabled||state.queued.has(m.id)?'disabled':'')+'>'+e(t(state.queued.has(m.id)?'inPlan':'addPlan'))+'</button><button type="button" class="button" data-ws-configure="'+e(m.id)+'" '+disabled+'>'+t('open')+' →</button></div></article>':'')+'<ol class="ws-followup-list">'+queued.map(m=>'<li><div><strong>'+e(methodTitle(m))+'</strong><details><summary>'+e(t('requirements'))+'</summary>'+requirements(m)+'<p class="ws-input-location">'+e(inputLocation(m,r))+'</p></details></div><div class="ws-actions"><button type="button" class="button small" data-ws-configure="'+e(m.id)+'" '+disabled+'>'+t('open')+' →</button><button type="button" class="button small" data-ws-remove="'+e(m.id)+'" '+disabled+'>'+e(t('removePlan'))+'</button></div></li>').join('')+'</ol>'+(!queued.length?'<p class="ws-plan-empty">'+e(t('planEmpty'))+'</p>':'')+'<p>'+e(t('configuredSeparately'))+'</p></section>';
}
function catalogFeedback(status){
 const key=status==='loading'?'catalogPending':status==='failed'?'catalogUnavailable':availableMethods().length?'':'catalogEmpty';
 return '<div class="ws-catalog-feedback" data-ws-catalog-feedback><p role="status">'+(key?e(t(key)):'')+'</p>'+
  '<button class="button small" type="button" data-ws-retry '+(status!=='failed'?'hidden':'')+'>'+e(t('retryCatalog'))+'</button></div>';
}
function syncCatalog(status){
 for(const select of document.querySelectorAll('[data-ws-method]')){
  select.innerHTML=methodOptions();select.value=select.dataset?.wsSelected||'';
  select._wsCatalogUpdated?.(status);
 }
}
function ensureCatalog(retry=false){
 if(catalog)return Promise.resolve(catalog);
 if(catalogLoading)return catalogLoading;
 if(catalogFailed&&!retry)return Promise.resolve(null);
 catalogFailed=false;
 catalogLoading=api('/api/method-library-catalog').then(value=>{
  if(!Array.isArray(value?.methods))throw Error(t('failed'));
  catalog=value;
  syncCatalog('ready');
  return catalog;
 }).catch(()=>{catalogFailed=true;syncCatalog('failed');return null}).finally(()=>catalogLoading=null);
 syncCatalog('loading');
 return catalogLoading;
}
function phenotypeSource(r){
 if(r)return r.continuation_inputs?.find(f=>f.role==='phenotype'&&safeID(f.upload_id))||null;
 return W()?.files?.find(f=>f.role==='phenotype'&&safeID(f.upload_id))||null;
}
function mount(){
 const scope=document.querySelector('.general-workflow');if(!scope)return;
 const stage=scope.querySelector('#workflowSupplement');
 if(stage){stage.innerHTML='<header><h2>'+t('title')+'</h2><p>'+t('intro')+'</p></header><div data-ws-core></div><h3>'+t('effect')+'</h3><div data-ws-plan>'+comparisonHTML(plan,null)+'</div><details class="ws-toolbox"><summary>'+t('biology')+'</summary>'+methodChooser(plan,null)+toolCards(null)+'</details>';
  // Move the original checkbox controls so listeners, eligibility and values stay intact.
  const original=scope.querySelector('.gw-modules');if(original){const panel=original.closest('.gw-panel');stage.querySelector('[data-ws-core]').append(original);if(panel&&panel!==stage)panel.remove()}
  bind(stage,plan,null);
 }
 const r=W()?.result;if(r){let host=scope.querySelector('#workflowContinue');if(!host){host=document.createElement('section');host.id='workflowContinue';host.className='gw-panel workflow-supplement';host.setAttribute('data-no-i18n','');const table=scope.querySelector('#workflowResults');if(table)table.before(host);else scope.append(host)}paintResults(host,r)}
 ensureCatalog();
}
function paintResults(host,r){
 if(!host?.isConnected||!active(r))return;if(!safeID(idOf(r)))return;const state=entry(r),saved=state.output||r.supplementary?.output;reconcile(state,r);
 const statuses=saved?.receipt?.module_statuses||{},partial=Object.values(statuses).some(s=>!['complete','ok'].includes(s));
 const route=native(r)?'native':'workflow',disclosure=disclosures[route],source=idOf(r),previous=host.querySelector('.ws-result-disclosure');
 if(disclosure.source!==source){disclosure.source=source;disclosure.open=false}else if(previous&&host.dataset.wsSource===source)disclosure.open=previous.open;
 host.dataset.wsSource=source;
 host.innerHTML='<details class="ws-result-disclosure" '+(disclosure.open?'open':'')+'><summary><strong>'+t('continue')+'</strong><span>'+t('expandHelp')+(state.modules.size?' · '+state.modules.size+' '+t('selectedCount'):'')+'</span></summary><div class="ws-disclosure-body"><p>'+t('reuse')+'</p><small>'+t('source')+' · <code>'+e(idOf(r))+'</code></small><h3>'+t('effect')+'</h3>'+(!posteriorRows(r).length?'<div class="ws-posterior-callout"><span>'+t('posteriorNeed')+'</span><button class="button primary" data-ws-open="posterior">'+t('open')+' →</button></div>':'')+comparisonHTML(state,r)+'<div class="ws-actions"><button class="button primary" data-ws-run '+(state.busy||!state.modules.size||locked()?'disabled':'')+'>'+t(state.busy?'working':'run')+'</button>'+(saved?'<button class="button" data-ws-result>'+t('result')+' →</button>':'')+(saved&&!state.output?'<a class="button" href="/api/workflow-file/'+encodeURIComponent(idOf(r))+'/analysis/supplementary/result.json" download>JSON ↓</a>':'')+'</div>'+(saved?'<p class="ws-completion">'+t(partial?'partial':'completed')+'</p>':'')+(state.error?'<p class="ws-error" role="alert">'+e(state.error)+'</p>':'')+methodChooser(state,r)+'<h3>'+t('biology')+'</h3>'+toolCards(r)+'</div></details>';
 host.querySelector('.ws-result-disclosure')?.addEventListener('toggle',event=>{disclosure.open=event.currentTarget.open});
 bind(host,state,r);ensureCatalog();
 host.querySelector('[data-ws-run]')?.addEventListener('click',()=>run(r));
 host.querySelector('[data-ws-result]')?.addEventListener('click',()=>{if(window.OryviaCrossLab?.state.busy){state.error=t('busy');paintResults(host,r);return}OryviaCrossLab.restoreSaved(state.output||{...saved,receipt:{...saved.receipt,source_receipt:{...saved.receipt.source_receipt,...sourceBody(r)}}});goto('crossdisciplinary')});
}
function refresh(root,state,r){if(r)paintResults(root,r);else{const panel=root.querySelector('[data-ws-plan]');if(panel)panel.innerHTML=comparisonHTML(state,null);bind(root,state,null);window.OryviaAdvancedWorkflow?.updateGate()}}
function bind(root,state,r){
 const token={};bindings.set(root,token);selection(state);
 const owns=n=>bindings.get(root)===token&&root.isConnected!==false&&n?.isConnected!==false&&(!r||active(r))&&!locked()&&(!r||!state.busy);
 root.querySelectorAll('[data-ws-module]').forEach(n=>n.onchange=()=>{if(!owns(n)||reason(n.dataset.wsModule,r))return;n.checked?state.modules.add(n.dataset.wsModule):state.modules.delete(n.dataset.wsModule);refresh(root,state,r)});
 root.querySelectorAll('[data-ws-trait]').forEach(n=>n.onchange=()=>{if(!owns(n))return;const all=traits(r),chosen=new Set(state.traits.length?state.traits:all);n.checked?chosen.add(n.dataset.wsTrait):chosen.delete(n.dataset.wsTrait);state.traits=all.filter(v=>chosen.has(v));if(state.traits.length===all.length)state.traits=[];if(!chosen.size)state.modules.delete('response_geometry');state.scale=false;refresh(root,state,r)});
 const scale=root.querySelector('[data-ws-scale]');if(scale)scale.onchange=ev=>{if(owns(scale)){state.scale=ev.target.checked;if(!r)window.OryviaAdvancedWorkflow?.updateGate()}};
 const parameters=root.querySelector('.ws-parameters');
 if(parameters)parameters.ontoggle=()=>{if(bindings.get(root)===token)state.parametersOpen=parameters.open};
 for(const key of ['alpha','top']){
  const n=root.querySelector('[data-ws-'+key+']');
  if(!n)continue;
  n.oninput=n.onchange=()=>{
   if(!owns(n))return;
   state[key]=n.value;
   const invalid=comparisonIssue(key,n.value);
   n.setAttribute?.('aria-invalid',String(invalid));
   root.querySelector('[data-ws-range="'+key+'"]')?.classList?.toggle('is-invalid',invalid);
  };
 }
 root.querySelectorAll('[data-ws-open]').forEach(n=>n.onclick=()=>{if(!owns(n))return;try{open(n.dataset.wsOpen,r)}catch(err){if(r){state.error=err.message;paintResults(root,r)}}});
 function repaint(focus){if(r)paintResults(root,r);else{const previous=root.querySelector('.ws-continuation-plan');if(!previous)return;const holder=document.createElement('div');holder.innerHTML=methodChooser(state,null);previous.replaceWith(holder.firstChild);bind(root,state,null)}if(focus)root.querySelector(focus)?.focus()}
 const select=root.querySelector('[data-ws-method]');
 const retry=root.querySelector('[data-ws-retry]');
 if(select){
  select.value=state.preview;
  select._wsCatalogUpdated=status=>{
   select.disabled=status!=='ready'||!availableMethods().length||!owns(select);
   const feedback=root.querySelector('[data-ws-catalog-feedback] p');
   const key=status==='loading'?'catalogPending':status==='failed'?'catalogUnavailable':availableMethods().length?'':'catalogEmpty';
   if(feedback)feedback.textContent=key?t(key):'';
   if(retry)retry.hidden=status!=='failed';
  };
  select.onchange=()=>{if(!owns(select))return;state.preview=methodInfo(select.value)?select.value:'';repaint('[data-ws-method]')};
 }
 if(retry)retry.onclick=()=>{if(owns(retry))ensureCatalog(true).then(value=>{if(value&&owns(select)&&!select.disabled)select.focus()})};
 root.querySelectorAll('[data-ws-add]').forEach(n=>n.onclick=()=>{if(!owns(n)||!methodInfo(n.dataset.wsAdd))return;state.queued.add(n.dataset.wsAdd);repaint('[data-ws-method]')});
 root.querySelectorAll('[data-ws-remove]').forEach(n=>n.onclick=()=>{if(!owns(n))return;state.queued.delete(n.dataset.wsRemove);repaint('[data-ws-method]')});
 root.querySelectorAll('[data-ws-configure]').forEach(n=>n.onclick=()=>{if(!owns(n)||!methodInfo(n.dataset.wsConfigure))return;window.OryviaMethodLibrary?.openMethod(n.dataset.wsConfigure,r?sourceBody(r):null,{focusInput:true})});
 const library=root.querySelector('[data-ws-library]');if(library)library.onclick=()=>{if(owns(library))goto('method-library')};
}

async function run(r){
 if(!safeID(idOf(r)))return;const state=entry(r);if(state.busy||locked()||!active(r))return false;let cfg;
 try{cfg=config(state,r);if(!cfg)throw Error(t('selectOne'))}catch(err){state.error=err.message;mountResult(r);return false}
 state.busy=true;state.error='';mountResult(r);
 try{
  const job=await api('/api/crossdisciplinary',{...sourceBody(r),config:cfg});if(!safeID(job.id))throw Error(t('failed'));state.job=job;
  for(;;){const status=await api('/api/crossdisciplinary-status/'+encodeURIComponent(job.id));if(status.id!==job.id)throw Error(t('failed'));if(status.status==='failed'||status.status==='cancelled')throw Error(status.error||t('failed'));if(status.status==='complete')break;if(!['queued','running'].includes(status.status))throw Error(t('failed'));await new Promise(resolve=>setTimeout(resolve,800))}
  const output=await api('/api/crossdisciplinary-result/'+encodeURIComponent(job.id));
  if(output.id!==job.id||output.receipt?.source_receipt?.[native(r)?'parent_run_id':'workflow_id']!==idOf(r))throw Error(t('failed'));
  state.output=output;return true;
 }catch(err){state.error=t('failed')+' '+err.message;return false}finally{state.busy=false;mountResult(r)}
}
function mountResult(r){const host=document.querySelector('#workflowContinue');if(host&&active(r))paintResults(host,r)}
function showResultTab(tab){const ui=window.OryviaWorkflowResults;if(!ui)return;ui.state.tab=tab;ui.render();ui.state.host?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})}
function open(key,r){
 if(locked()||r&&!active(r))return false;
 if(['posterior','plots'].includes(key)){if(native(r)){goto('figures');return true}if(OryviaGwas.state.busy)throw Error(t('busy'));OryviaWorkflow.openBridge();return true}
 if(key==='functional')return window.OryviaMethodLibrary?.openMethod('functional_evidence',r?sourceBody(r):null,{focusInput:true});
 if(key==='genes'){
  const ready=r?.regions?.length&&r.module_status?.genes!=='awaiting_reference_confirmation';
  if(ready){showResultTab('genes');return true}
  if(native(r)){goto('genomic');return true}
  OryviaAdvancedWorkflow.focusStep('reference');return true;
 }
 if(key==='graph'||key==='environment'){
  if(native(r)&&key==='graph'&&r.rows?.length){if(!window.OryviaPhenotypeGraph?.openPosteriorSource(r))throw Error(t('busy'));return true}
  const source=phenotypeSource(r),ui=key==='graph'?window.OryviaPhenotypeGraph:window.OryviaEnvironmentStructure;
  if(!source){
   if(ui?.state?.busy)throw Error(t('busy'));
   goto(key==='graph'?'phenotype-graph':'environment-structure');
   document.querySelector(key==='graph'?'[data-pg-action="import"]':'[data-es-import]')?.focus?.();
   return true;
  }
  if(!ui?.openWorkflowSource(source))throw Error(t('busy'));return true;
 }
 const toolMethod={gformula:'bayesian_gformula',cause:'bayesian_mr_cause',coloc:'regional_colocalization',graphRisk:'fixed_graph_risk'}[key];if(toolMethod)return window.OryviaMethodLibrary?.openMethod(toolMethod,r?sourceBody(r):null,{focusInput:true});
 return false;
}
window.addEventListener('oryvia-workflow-settings-changed',()=>{const stage=document.querySelector('#workflowSupplement'),panel=stage?.querySelector('[data-ws-plan]');if(panel){panel.innerHTML=comparisonHTML(plan,null);bind(stage,plan,null)}});
function mountNative(){if(typeof S==='undefined'||S.view!=='results'||!S.result?.run_id)return;const app=document.querySelector('#app');if(!app)return;let host=document.querySelector('#workflowContinue');if(!host){host=document.createElement('section');host.id='workflowContinue';host.className='gw-panel workflow-supplement';host.setAttribute('data-no-i18n','');const head=app.querySelector('.page-head');if(head)head.after(host);else app.prepend(host)}paintResults(host,S.result)}
if(typeof resultsView==='function'){const previous=resultsView;resultsView=function(...args){previous.apply(this,args);mountNative()}}
window.addEventListener('oryvia-language-changed',()=>{if(typeof S!=='undefined'&&S.view==='results')mountNative()});
window.OryviaWorkflowSupplement={disclosures,mountNative,mount,open,run,plan,records,configuration:()=>config(plan,null),snapshotPlan,assignPlan,ensureCatalog,reason,translations:L,t,phenotypeSource};
})();
