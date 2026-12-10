/* Compare supplied rooted gene trees against one fixed species tree. */
(() => {
'use strict';
const locales=['zh-Hans','zh-Hant','en','fr','es','eu-BI','ca'];
const words={
treeError:["请提供有根、完全二叉的物种树，叶名唯一并覆盖叶映射中的全部物种。", "請提供有根且完全二叉的物種樹，葉名須唯一並包含所有映射物種。", "Supply a rooted, resolved binary species tree with unique tips covering all mapped species.", "Fournissez un arbre d’espèces enraciné, binaire et résolu, avec des feuilles uniques pour toutes les espèces associées.", "Aporta un árbol de especies enraizado y binario, con hojas únicas para todas las especies asignadas.", "Eman espezie-zuhaitz errotu eta bitarra, mapatutako espezie guztientzako hosto bakarrekin.", "Aporta un arbre d’espècies arrelat i binari, amb fulles úniques per a totes les espècies assignades."],
speciesCount:["至少需要两个物种。物种编号仅用字母、数字、点、下划线或连字符。", "至少需要兩個物種。物種編號僅使用字母、數字、點、底線或連字號。", "Map the four genes to at least two species. Use letters, digits, dots, hyphens or underscores in species IDs.", "Associez les quatre gènes à au moins deux espèces. Utilisez lettres, chiffres, points, tirets ou soulignés dans les identifiants.", "Asigna los cuatro genes a dos especies como mínimo. Usa letras, cifras, puntos o guiones en los ID.", "Mapatu lau geneak gutxienez bi espezietara. Erabili letrak, digituak, puntuak, marratxoak edo azpimarrak IDetan.", "Assigna els quatre gens a almenys dues espècies. Usa lletres, xifres, punts, guions o guions baixos als ID."],
rootSpecies:["外群物种在映射中只能有一个基因拷贝，且须为物种树根的直接子叶。请核对外群，或留空以比较全部五种根。", "外群物種只能映射一個基因拷貝，並須為物種樹根的直接子葉。可將外群留空以比較五個根。", "The outgroup species must map to one gene copy and be a direct tip at the species-tree root. Check the outgroup or leave it blank to compare all five edges.", "Le groupe externe doit avoir une seule copie et être une feuille directement reliée à la racine de l’arbre d’espèces. Laissez vide pour comparer les cinq racines.", "La especie externa debe tener una sola copia y ser una hoja hija de la raíz del árbol de especies. Deja el campo vacío para comparar las cinco raíces.", "Kanpo-espezieak gene-kopia bakarra izan behar du eta espezie-zuhaitzaren erroaren zuzeneko hostoa izan. Utzi hutsik bost erroak alderatzeko.", "L’espècie externa ha de tenir una sola còpia i ser una fulla filla de l’arrel de l’arbre d’espècies. Deixa el camp buit per comparar les cinc arrels."],
unrootedError:["输入明确标记为未定根树。请根据外部证据提供已定根的树，或用四条已比对 DNA 保留所有可能的基因树根。", "輸入明確標記為未定根樹。請提供有外部依據的定根樹，或以四條已比對 DNA 保留所有候選根。", "This tree is explicitly unrooted. Supply a biologically rooted tree or use four aligned DNA sequences to retain all candidate gene-tree roots.", "Cet arbre est explicitement non enraciné. Fournissez un arbre enraciné indépendamment, ou utilisez quatre séquences d’ADN alignées pour conserver toutes les racines géniques possibles.", "El árbol se declara sin raíz. Proporciona un árbol enraizado por evidencia externa o usa cuatro secuencias alineadas para conservar todas las raíces génicas posibles.", "Zuhaitza errotu gabe dago. Eman kanpotik errotutako zuhaitza edo lau DNA lerrokatu gene-zuhaitzaren erro guztiak gordetzeko.", "L’arbre és explícitament sense arrel. Aporta un arbre arrelat amb evidència externa o usa quatre seqüències alineades per conservar totes les arrels gèniques possibles."],
 dna:["从四条 DNA 比对估计序列证据", "從四條 DNA 比對估計序列證據", "Estimate evidence from four aligned DNA sequences", "Estimer l’apport de quatre séquences d’ADN alignées", "Estimar evidencia con cuatro secuencias de ADN alineadas", "Estimatu ebidentzia lerrokatutako lau DNA-sekuentziatatik", "Estima l’evidència de quatre seqüències de DNA alineades"],
 alignment:["已比对 DNA 序列", "已比對 DNA 序列", "Aligned DNA sequences", "Séquences d’ADN alignées", "Secuencias de ADN alineadas", "Lerrokatutako DNA-sekuentziak", "Seqüències de DNA alineades"],
 dnaIntro:["提交同一家族四条等长的 DNA 比对序列，可以来自同一物种的不同拷贝。工作站比较三种无根树，分别使用两套 JC69 枝长先验估计似然。任一序列出现缺口或模糊碱基的列将排除。", "提交同一家族四條等長且已比對的 DNA 序列，可含同一物種的不同拷貝。工作站比較三種無根樹，使用兩套 JC69 枝長先驗。任何序列含缺口或模糊鹼基的欄均排除。", "Supply four aligned DNA sequences from one family. Multiple copies per species are allowed. Three unrooted splits are evaluated under two JC69 branch-length priors. A column is omitted if any sequence has a gap or an ambiguous base.", "Fournissez quatre séquences d’ADN alignées d’une même famille. Plusieurs copies par espèce sont admises. Trois topologies non enracinées sont évaluées sous deux a priori de longueurs de branches JC69. Une colonne comportant une lacune ou une base ambiguë est omise.", "Carga cuatro secuencias de ADN alineadas de una familia. Se admiten varias copias por especie. Se evalúan tres topologías sin raíz con dos distribuciones a priori de longitudes de rama JC69. Se excluyen columnas con huecos o bases ambiguas.", "Eman familia bereko lau DNA-sekuentzia lerrokatu. Espezie bereko kopiak onartzen dira. Erro gabeko hiru topologiak JC69 adar-luzeren bi a priori banaketarekin ebaluatzen dira. Hutsune edo base anbiguoa duten zutabeak baztertzen dira.", "Carrega quatre seqüències de DNA alineades d’una família. S’admeten diverses còpies per espècie. S’avaluen tres topologies sense arrel amb dues distribucions prèvies de longituds de branca JC69. S’ometen columnes amb buits o bases ambigües."],
 rooting:["给定基因树外群（可选）", "指定基因樹外群（可選）", "Gene-tree outgroup (optional)", "Groupe externe de l’arbre génique (facultatif)", "Grupo externo génico (opcional)", "Gene-zuhaitzaren kanpo-taldea (aukerakoa)", "Grup extern de l’arbre gènic (opcional)"],
 rootHelp:["无已知根时留空，每种无根树的五条边等权。只有其他证据支持外群时才填写该叶节点的 FASTA 编号。JC69 序列似然不能推断根。", "未知根請留空，各無根樹的五條邊等權。僅在有其他證據時輸入該外群的 FASTA 編號。JC69 序列概似無法推斷根。", "Leave blank for equal prior weight on all five edges per split. Enter a FASTA identifier only if external evidence supports that outgroup. The reversible JC69 likelihood cannot locate the root.", "Laissez vide pour pondérer les cinq arêtes de chaque topologie à égalité. Entrez un identifiant FASTA si un groupe externe est justifié indépendamment. JC69 ne situe pas la racine.", "Deja vacío para dar igual peso a las cinco ramas por topología. Introduce un ID FASTA solo si otra evidencia sustenta el grupo externo. JC69 no localiza la raíz.", "Utzi hutsik topologia bakoitzeko bost ertzei pisu bera emateko. Idatzi FASTA IDa bestelako ebidentziak kanpo-taldea babesten badu soilik. JC69k ezin du erroa kokatu.", "Deixa-ho buit per donar el mateix pes a les cinc branques per topologia. Introdueix un ID FASTA només si hi ha evidència externa del grup extern. JC69 no situa l’arrel."],
 psa:["载入水稻和玉米的 psaA / psaB", "載入水稻和玉米的 psaA / psaB", "Load rice and maize psaA / psaB", "Charger psaA / psaB du riz et du maïs", "Cargar psaA / psaB de arroz y maíz", "Kargatu arrozaren eta artoaren psaA / psaB", "Carrega psaA / psaB d’arròs i blat de moro"],
 fixed_speciation:["分化由候选树固定", "分化由候選樹固定", "Speciation fixed by candidate trees", "Spéciation imposée par les arbres", "Especiación fijada por los árboles", "Zuhaitzek espeziazioa finkatzen dute", "Especiació fixada pels arbres"],
 fixed_duplication:["复制由候选树固定", "複製由候選樹固定", "Duplication fixed by candidate trees", "Duplication imposée par les arbres", "Duplicación fijada por los árboles", "Zuhaitzek bikoizketa finkatzen dute", "Duplicació fixada pels arbres"],
 retained:["保留位点／输入位点", "保留基因座／輸入基因座", "Retained / input sites", "Sites retenus / fournis", "Sitios retenidos / de entrada", "Atxikitako / sarrerako guneak", "Llocs retinguts / d’entrada"],
 unknownRoot:["基因树根未知，每种无根树保留五种根位置", "基因樹根未知，每棵無根樹保留五個根位置", "Gene-tree root unknown; five root positions per split", "Racine génique inconnue ; cinq positions par topologie", "Raíz génica desconocida; cinco posiciones por topología", "Gene-zuhaitzaren erroa ezezaguna; bost kokapen topologiako", "Arrel gènica desconeguda; cinc posicions per topologia"],
 fixedRoot:["外部指定的根", "外部指定的根", "Externally specified root", "Racine imposée de l’extérieur", "Raíz especificada externamente", "Kanpotik zehaztutako erroa", "Arrel especificada externament"],
 rawTable:["下载计算得到的拓扑似然表", "下載計算得到的拓撲概似表", "Download computed topology likelihoods", "Télécharger les vraisemblances calculées", "Descargar las verosimilitudes calculadas", "Deskargatu kalkulatutako egiantzak", "Descarrega les versemblances calculades"],
 modelSpec:["下载比对与模型设置", "下載比對與模型設定", "Download alignment and model settings", "Télécharger les paramètres du modèle et de l’alignement", "Descargar los ajustes de alineamiento y modelo", "Deskargatu lerrokatze eta eredu ezarpenak", "Descarrega els ajustos d’alineament i model"],
 rootSensitivity:["下载根先验敏感性（TSV）", "下載根先驗敏感性（TSV）", "Download root-prior sensitivity (TSV)", "Télécharger la sensibilité à la racine (TSV)", "Descargar sensibilidad al prior de la raíz (TSV)", "Deskargatu erroaren aurretikoaren sentikortasuna (TSV)", "Descarrega la sensibilitat al prior de l’arrel (TSV)"],
 rootMeaning:["每种无根拓扑内部，最多可将同一比例的根先验重新分配给最不利的根。表中给出恰能抵消序列支持变化的最小比例。", "每種無根拓撲內部，將同一比例的根先驗重分配給最不利的根。表中給出恰能抵消序列支持變化的最小比例。", "Within each split, allow the same fraction of root-prior mass to move to its least favorable root. The table gives the smallest fraction that can erase the shift in sequence support.", "Pour chaque topologie, réaffectez la même fraction du poids a priori à la racine la plus défavorable. Le tableau donne la fraction minimale annulant le changement de soutien.", "Para cada topología permite reasignar la misma fracción del prior a su raíz más desfavorable. La tabla da la fracción mínima que anula el cambio en el apoyo.", "Topologia bakoitzean erroaren a priori pisuaren zatiki bera errorik kaltegarrienera eraman daiteke. Taulak sostengu-aldaketa ezabatzeko gutxieneko zatikia ematen du.", "Per a cada topologia permet reassignar la mateixa fracció del prior a l’arrel més desfavorable. La taula dona la fracció mínima que anul·la el canvi en el suport."],
 fastaError:["请提供同一家族四条已比对的 DNA 序列。每条以 > 和唯一编号起行，序列等长。", "請提供同一家族四條等長的已比對 DNA 序列，每條以 > 和唯一編號起行。", "Supply four aligned DNA FASTA entries. Each needs a unique >identifier and the same aligned length.", "Fournissez quatre séquences d’ADN alignées de même longueur, chacune avec un >identifiant unique.", "Proporciona cuatro secuencias de ADN alineadas de igual longitud, cada una con un >ID único.", "Eman luzera bereko lau DNA-sekuentzia lerrokatu, bakoitza >ID bakarrarekin.", "Aporta quatre seqüències de DNA alineades de la mateixa longitud, cadascuna amb un >ID únic."],
 dnaAlphabet:["比对只能含 DNA、IUPAC 模糊碱基和缺口。请先将蛋白比对映射回编码序列。", "比對只能含 DNA、IUPAC 模糊鹼基和缺口。請將蛋白質比對映射回編碼序列。", "Use DNA, IUPAC ambiguity symbols or gaps. Back-translate a protein alignment to the coding sequences first.", "Utilisez ADN, bases ambiguës IUPAC et lacunes. Retraduisez d’abord l’alignement protéique en séquences codantes.", "Usa ADN, símbolos IUPAC o huecos. Proyecta primero el alineamiento proteico sobre las secuencias codificantes.", "Erabili DNA, IUPAC ikurrak edo hutsuneak. Mapatu proteina-lerrokatzea sekuentzia kodetzaileetara.", "Usa DNA, símbols IUPAC o buits. Projecta primer l’alineament proteic sobre les seqüències codificants."],
 mappingError:["叶映射应逐行列出四个 FASTA 编号，可以将多个基因拷贝映射到同一物种。", "葉映射應逐列列出四個 FASTA 編號，可將多個基因拷貝映至同一物種。", "Map each of the four FASTA identifiers once. Several gene copies may map to the same species.", "Associez chacun des quatre identifiants FASTA une fois. Plusieurs copies peuvent appartenir à la même espèce.", "Asigna cada uno de los cuatro ID FASTA una vez. Varias copias pueden pertenecer a la misma especie.", "Mapatu lau FASTA IDak behin. Hainbat gene-kopia espezie berekoak izan daitezke.", "Assigna cadascun dels quatre ID FASTA una vegada. Diverses còpies poden pertànyer a la mateixa espècie."],
 noSites:["四条序列中没有共同明确的 A/C/G/T 位点。请核对比对、缺口和模糊碱基。", "四條序列中沒有共同明確的 A/C/G/T 基因座。請核對比對及缺口。", "No column has an A, C, G or T in all four sequences. Check the alignment, gaps and ambiguous calls.", "Aucune colonne n’a de base A, C, G ou T pour les quatre séquences. Vérifiez l’alignement et les lacunes.", "Ninguna columna tiene A, C, G o T en las cuatro secuencias. Revisa el alineamiento y los huecos.", "Ez dago lau sekuentzietan A, C, G edo T duen zutaberik. Egiaztatu lerrokatzea eta hutsuneak.", "Cap columna té A, C, G o T a les quatre seqüències. Revisa l’alineament i els buits."],
 outgroupError:["请选择一个与 FASTA 编号完全一致的外群；不知道根时留空。", "請選擇與 FASTA 編號一致的外群；未知根時留空。", "Enter an exact FASTA identifier for the outgroup or leave it empty if the root is unknown.", "Entrez l’identifiant FASTA exact du groupe externe ou laissez vide si la racine est inconnue.", "Escribe el ID FASTA exacto del grupo externo o déjalo vacío si se desconoce la raíz.", "Idatzi kanpo-taldearen FASTA ID zehatza edo utzi hutsik erroa ezezaguna bada.", "Escriu l’ID FASTA exacte del grup extern o deixa’l buit si es desconeix l’arrel."],
 pairsError:["基因对须使用两个不同的 FASTA 编号，每对只列一次。", "基因對須使用兩個不同的 FASTA 編號，每對只列一次。", "Each pair must contain two distinct FASTA identifiers. List each pair once.", "Chaque paire doit contenir deux identifiants FASTA distincts et apparaître une seule fois.", "Cada par debe contener dos ID FASTA distintos y figurar una sola vez.", "Pare bakoitzak bi FASTA ID desberdin behar ditu eta behin agertu.", "Cada parell ha de contenir dos ID FASTA diferents i aparèixer una sola vegada."],
 chooseInput:["请按输入选择分析方式：比对用 DNA，后验抽样用 Newick，边际似然用候选拓扑 TSV。", "請依輸入選擇：比對用 DNA，後驗抽樣用 Newick，邊際概似用候選拓撲 TSV。", "Select the analysis for your input: aligned DNA, posterior Newick draws, or a topology likelihood TSV.", "Choisissez selon vos données : ADN aligné, arbres Newick a posteriori ou TSV de vraisemblances.", "Elige la opción para tu entrada: ADN alineado, árboles Newick posteriores o TSV de verosimilitudes.", "Aukeratu sarreraren arabera: DNA lerrokatua, Newick lagin posteriorrak edo egiantzen TSV.", "Tria segons l’entrada: DNA alineat, arbres Newick posteriors o TSV de versemblances."],
 idError:["FASTA 编号请仅用字母、数字、点、下划线或连字符。", "FASTA 編號請僅用字母、數字、點、底線或連字號。", "Use letters, digits, dots, underscores or hyphens for FASTA identifiers.", "Utilisez lettres, chiffres, points, tirets ou soulignés dans les identifiants FASTA.", "Usa letras, cifras, puntos, guiones o guiones bajos para los ID FASTA.", "Erabili letrak, digituak, puntuak, marratxoak edo azpimarrak FASTA IDetan.", "Usa lletres, xifres, punts, guions o guions baixos per als ID FASTA."],
 minFraction:["可抵消支持的根先验比例", "可抵消支持的根先驗比例", "Root fraction to neutral", "Fraction pour annuler le soutien", "Fracción para neutralizar", "Sostengua ezabatzeko zatikia", "Fracció per neutralitzar"],
 mixedData:["候选表混用了不同的序列摘要。请把不同序列比对分别提交。", "候選表混用了不同的序列摘要。請將不同比對分別提交。", "Different alignment digests occur in this table. Submit separate analyses for distinct alignments.", "Ce tableau contient plusieurs empreintes d’alignement. Lancez une analyse par alignement.", "La tabla mezcla huellas distintas. Envía cada alineamiento por separado.", "Taulan lerrokatze ezberdinen laburpenak daude. Bidali lerrokatzeak banan-banan.", "La taula barreja empremtes diferents. Envia cada alineament per separat."],
 all_event_calls_unresolved:['全部候选树均无法判定关系','全部候選樹均無法判定關係','Unresolved on every candidate tree','Relation indéterminée sur tous les arbres candidats','Relación sin resolver en todos los árboles candidatos','Erlazioa ebatzi gabe zuhaitz hautagai guztietan','Relació no resolta en tots els arbres candidats'],
 digestHint:["可在表末加 data_sha256，填入同一份序列比对文件的 SHA-256。", "可在表末加 data_sha256，填入同一份序列比對檔的 SHA-256。", "Optional last column: data_sha256, the SHA-256 of the same input alignment.", "Colonne finale facultative : data_sha256, le SHA-256 du même alignement.", "Columna final opcional: data_sha256, el SHA-256 del mismo alineamiento.", "Aukerako azken zutabea: data_sha256, lerrokatze beraren SHA-256 balioa.", "Columna final opcional: data_sha256, el SHA-256 del mateix alineament."],
 dataBasis:["输入序列", "輸入序列", "Input alignment", "Alignement d’entrée", "Alineamiento de entrada", "Sarrerako lerrokatzea", "Alineament d’entrada"],
 declared:["由提交者声明为同一数据", "由提交者聲明為同一資料", "Same alignment declared by the submitter", "Alignement commun déclaré par l’utilisateur", "El usuario declara un alineamiento común", "Erabiltzaileak lerrokatze bera adierazi du", "L’usuari declara un alineament comú"],
 digestMatched:["各行标注同一文件摘要", "各列標註相同檔案摘要", "All rows declare the same file digest", "Même empreinte déclarée pour chaque ligne", "Todas las filas declaran la misma huella", "Errenkada guztiek laburpen bera adierazten dute", "Totes les files declaren la mateixa empremta"],
 mode:["分析方式", "分析方式", "Analysis", "Analyse", "Análisis", "Analisia", "Anàlisi"],
 drawMode:["后验树支持度", "後驗樹支持度", "Posterior tree support", "Soutien des arbres a posteriori", "Apoyo de árboles posteriores", "Zuhaitz posteriorren sostengua", "Suport dels arbres posteriors"],
 evidenceMode:["序列为基因对增加了多少证据", "序列為基因對增加了多少證據", "How much evidence does the sequence add?", "Quelle information la séquence apporte-t-elle ?", "¿Qué evidencia aporta la secuencia?", "Zer ebidentzia eransten du sekuentziak?", "Quina evidència aporta la seqüència?"],
 evidenceIntro:["对同一基因对，比较观察序列前后支持物种分化的赔率。各模型须使用同一序列和同一批定根候选树。请逐树列出预先指定的先验权重及自然对数边际似然。后验抽样次数不能代替似然。", "對同一基因對，比較觀察序列前後支持物種分化的勝算。各模型須使用相同序列和定根候選樹，逐樹列出預先指定的先驗權重及自然對數邊際概似。後驗抽樣次數不能代替概似。", "On the same alignment, compare the odds of speciation before and after observing the sequence. Enumerate the same rooted candidate trees for every model. Enter prespecified prior weights and natural-log marginal likelihoods. Posterior draw counts cannot supply likelihoods.", "Sur le même alignement, comparez les cotes de spéciation avant et après observation. Énumérez les mêmes arbres candidats enracinés pour chaque modèle, avec leurs poids a priori prédéfinis et leurs log-vraisemblances marginales naturelles. Les effectifs de tirage ne fournissent pas les vraisemblances.", "Compara las odds de especiación antes y después de observar el mismo alineamiento. Enumera los mismos árboles candidatos enraizados en cada modelo con pesos previos predefinidos y logaritmos naturales de verosimilitudes marginales. Los recuentos posteriores no proporcionan verosimilitudes.", "Lerrokatze berean, alderatu espeziazioaren aldeko odds-ak sekuentzia ikusi aurretik eta ondoren. Zerrendatu eredu guztietan errotutako zuhaitz hautagai berak, aurrez ezarritako pisuekin eta egiantz marjinalen logaritmo naturalekin. Lagin posteriorren kopuruek ez dute egiantzik ematen.", "Compara les odds d’especiació abans i després d’observar el mateix alineament. Enumera els mateixos arbres candidats arrelats en cada model, amb pesos previs predefinits i logaritmes naturals de les versemblances marginals. Els recomptes posteriors no proporcionen versemblances."],
 topologies:["候选拓扑及序列似然", "候選拓撲及序列概似", "Candidate topologies and sequence likelihoods", "Topologies candidates et vraisemblances", "Topologías candidatas y verosimilitudes", "Topologia hautagaiak eta egiantzak", "Topologies candidates i versemblances"],
 full:["载入四种植物的 rbcL · 475 个密码子", "載入四種植物的 rbcL · 475 個密碼子", "Load rbcL from four plant species · 475 codons", "Charger rbcL de quatre espèces végétales · 475 codons", "Cargar rbcL de cuatro especies vegetales · 475 codones", "Kargatu lau landare-espezieren rbcL · 475 kodon", "Carrega rbcL de quatre espècies vegetals · 475 codons"],
 short:["载入四种植物 rbcL 的前 15 个密码子", "載入四種植物 rbcL 的前 15 個密碼子", "Load the first 15 rbcL codons from four plant species", "Charger les 15 premiers codons de rbcL chez quatre espèces végétales", "Cargar los primeros 15 codones de rbcL de cuatro especies vegetales", "Kargatu lau landare-espezieren rbcL genearen lehen 15 kodonak", "Carrega els primers 15 codons de rbcL de quatre espècies vegetals"],
 evidenceRun:["计算序列证据", "計算序列證據", "Calculate sequence evidence", "Calculer l’apport de la séquence", "Calcular la evidencia de secuencia", "Kalkulatu sekuentziaren ebidentzia", "Calcula l’evidència de seqüència"],
 evidenceResults:["序列对物种分化的支持", "序列對物種分化的支持", "Sequence evidence for speciation", "Apport de la séquence en faveur de la spéciation", "Evidencia de secuencia a favor de la especiación", "Espeziazioaren aldeko sekuentzia-ebidentzia", "Evidència de seqüència a favor de l’especiació"],
 evidenceNote:["log₁₀ BF 为 1 表示序列使分化相对复制的赔率乘以 10，为 0 表示赔率不变。范围覆盖全部提交模型与可允许的未定拓扑归类；不表示抽样置信区间。若候选树已决定事件，则无法估算序列贡献。", "log₁₀ BF 為 1 表示序列使分化相對複製的勝算乘以 10，為 0 表示勝算不變。範圍涵蓋各模型與未定拓撲的容許歸類，並非抽樣信賴區間。若候選樹已決定事件，就無法估計序列貢獻。", "A log₁₀ BF of 1 multiplies the speciation-to-duplication odds by 10; zero leaves them unchanged. Bounds span the supplied models and admissible assignments of unresolved topologies. They describe sensitivity, not sampling error. An event already fixed by the candidate trees has no estimable sequence contribution.", "Un log₁₀ BF de 1 multiplie par 10 la cote de spéciation contre duplication ; zéro la conserve. Les bornes reflètent les modèles et les affectations admissibles des topologies non résolues. Elles ne mesurent pas l’erreur d’échantillonnage. Un événement imposé par les arbres ne permet pas d’estimer l’apport de la séquence.", "Un log₁₀ BF de 1 multiplica por 10 las odds de especiación frente a duplicación; cero las conserva. Los límites abarcan los modelos y las asignaciones admisibles de topologías sin resolver. No miden el error de muestreo. Si los árboles fijan el evento, no se puede estimar el aporte de la secuencia.", "log₁₀ BF = 1 balioak bikoizketaren aurrean espeziazioaren odds-ak hamarrez biderkatzen ditu; zeroak bere horretan uzten ditu. Mugek ereduak eta ebazpenik gabeko topologien esleipen onargarriak hartzen dituzte, ez laginketa-errorea. Zuhaitzek gertaera zehazten badute, sekuentziaren ekarpena ezin da estimatu.", "Un log₁₀ BF d’1 multiplica per 10 les odds d’especiació respecte de duplicació; zero les conserva. Els límits inclouen els models i les assignacions admissibles de topologies no resoltes. No mesuren l’error de mostreig. Si els arbres fixen l’esdeveniment, no es pot estimar l’aportació de la seqüència."],
 modelCount:["模型数", "模型數", "Models", "Modèles", "Modelos", "Ereduak", "Models"],
 status:["判读", "判讀", "Interpretation", "Interprétation", "Interpretación", "Interpretazioa", "Interpretació"],
 low:["log₁₀ BF 下界", "log₁₀ BF 下界", "Lower log₁₀ BF", "Borne inf. log₁₀ BF", "Límite inf. log₁₀ BF", "log₁₀ BF behe-muga", "Límit inf. log₁₀ BF"],
 high:["log₁₀ BF 上界", "log₁₀ BF 上界", "Upper log₁₀ BF", "Borne sup. log₁₀ BF", "Límite sup. log₁₀ BF", "log₁₀ BF goi-muga", "Límit sup. log₁₀ BF"],
 modelDownload:["下载逐模型明细（TSV）", "下載各模型明細（TSV）", "Download estimates by model (TSV)", "Télécharger par modèle (TSV)", "Descargar por modelo (TSV)", "Deskargatu eredukako emaitzak (TSV)", "Descarrega per model (TSV)"],
 positive_all_models:["均支持分化", "均支持分化", "All favor speciation", "Tous en faveur de la spéciation", "Todos favorecen la especiación", "Denak espeziazioaren alde", "Tots afavoreixen l’especiació"],
 negative_all_models:["均支持复制", "均支持複製", "All favor duplication", "Tous en faveur de la duplication", "Todos favorecen la duplicación", "Denak bikoizketaren alde", "Tots afavoreixen la duplicació"],
 model_or_resolution_sensitive:["随模型或拓扑归类而变", "隨模型或拓撲歸類而變", "Sensitive to model or resolution", "Sensible au modèle ou à la résolution", "Sensible al modelo o a la resolución", "Ereduaren edo ebazpenaren araberakoa", "Sensible al model o a la resolució"],
 uninformative:["序列未改变赔率", "序列未改變勝算", "Odds unchanged", "Cotes inchangées", "Odds sin cambios", "Odds-ak ez dira aldatu", "Odds sense canvis"],
 structurally_unidentified:["无法由候选树区分", "無法由候選樹區分", "Unidentifiable from candidate trees", "Non identifiable sur ces arbres", "No identificable con estos árboles", "Zuhaitz hautagaiekin identifikaezina", "No identificable amb aquests arbres"],
 boundsKind:["边界性质", "邊界性質", "Bounds", "Bornes", "Límites", "Mugak", "Límits"],
 exact:["精确", "精確", "Exact", "Exactes", "Exactos", "Zehatzak", "Exactes"],
 outer:["保守外界", "保守外界", "Conservative outer bounds", "Bornes externes prudentes", "Límites externos conservadores", "Kanpo-muga kontserbadoreak", "Límits externs conservadors"],
 partial:["部分归类无法定义", "部分歸類無法定義", "Some assignments undefined", "Certaines affectations indéfinies", "Algunas asignaciones indefinidas", "Esleipen batzuk definitu gabe", "Algunes assignacions indefinides"],
 reading:["输入文件和序列来源", "輸入檔案和序列來源", "Example inputs and sequence sources", "Entrées et sources des séquences", "Entradas y fuentes de secuencia", "Adibidearen sarrerak eta sekuentzien iturriak", "Entrades i fonts de seqüència"],
 study:['水稻叶绿体实例','水稻葉綠體實例','Rice chloroplast example','Exemple du chloroplaste du riz','Ejemplo del cloroplasto del arroz','Arrozaren kloroplastoaren adibidea','Exemple del cloroplast de l’arròs'],
 file:['下载数据、假设与来源','下載資料、假設與來源','Download data, assumptions and sources','Télécharger données, hypothèses et sources','Descargar datos, supuestos y fuentes','Deskargatu datuak, hipotesiak eta iturriak','Descarrega dades, supòsits i fonts'],
 studyText:['两种稻的 rbcL 在 475 个共同密码子下得到 2,000/2,000 支持，仅取前 15 个密码子时为 669/2,000。四物种模型采用固定外群根；部分基因对的支持来自该根约束。','兩種稻的 rbcL 在 475 個共同密碼子下得到 2,000/2,000 支持，僅取前 15 個密碼子時為 669/2,000。四物種模型採用固定外群根；部分基因對的支持來自該根約束。','For the two rice rbcL genes, 2,000/2,000 draws supported orthology with 475 shared codons, versus 669/2,000 with only the first 15. The four-species model fixes the outgroup root, which accounts for the support of some pairs.','Pour les deux rbcL de riz, 2 000/2 000 tirages soutiennent l’orthologie avec 475 codons communs, contre 669/2 000 avec les 15 premiers. La racine externe est fixée et détermine le soutien de certaines paires.','Los dos rbcL de arroz recibieron apoyo en 2.000/2.000 árboles con 475 codones comunes y en 669/2.000 con los primeros 15. La raíz externa fija determina el apoyo de ciertos pares.','Arrozaren bi rbcL geneetarako, 475 kodonekin 2.000/2.000 laginek sostengatu zuten ortologia; lehen 15 kodonekin, 669/2.000k. Kanpo-taldeko erro finkoak pare batzuen sostengua zehazten du.','Els dos rbcL de l’arròs reben suport en 2.000/2.000 arbres amb 475 codons comuns i en 669/2.000 amb els primers 15. L’arrel externa fixada determina el suport d’alguns parells.'],
 title:['基因树与直系同源','基因樹與直系同源','Gene trees and orthology','Arbres de gènes et orthologie','Árboles génicos y ortología','Gene-zuhaitzak eta ortologia','Arbres gènics i ortologia'],
 intro:['给定同一家族的已定根后验基因树，在固定物种树上判定基因对最近共同祖先是物种分化还是基因复制。每棵树权重相同。','給定同一家族的已定根後驗基因樹，在固定物種樹上判定基因對最近共同祖先是物種分化還是基因複製。每棵樹權重相同。','For one family, classify each gene pair’s common ancestor as a speciation or duplication on a fixed species tree. Each rooted posterior draw has equal weight.','Pour une famille, classez l’ancêtre commun de chaque paire en spéciation ou duplication sur un arbre d’espèces fixe. Chaque tirage enraciné a le même poids.','En una familia, clasifica el ancestro común de cada par como especiación o duplicación en un árbol de especies fijo. Cada árbol posterior enraizado tiene el mismo peso.','Familia berean, gene-pareen arbaso komuna espeziazio edo bikoizketa gisa sailkatzen da espezie-zuhaitz finko batean. Errotutako lagin posteriorrek pisu bera dute.','Per a una família, classifica l’ancestre comú de cada parell com a especiació o duplicació en un arbre d’espècies fix. Cada arbre posterior arrelat té el mateix pes.'],
 gene_trees:['已定根的基因树，每行一棵','已定根的基因樹，每行一棵','Rooted gene trees, one per line','Arbres de gènes enracinés, un par ligne','Árboles génicos enraizados, uno por línea','Errotutako gene-zuhaitzak, bat lerroko','Arbres gènics arrelats, un per línia'],
 species_tree:['已定根的物种树','已定根的物種樹','Rooted species tree','Arbre d’espèces enraciné','Árbol de especies enraizado','Errotutako espezie-zuhaitza','Arbre d’espècies arrelat'],
 leaf_map:['叶节点与物种映射','葉節點與物種映射','Gene leaf to species map','Correspondance feuille–espèce','Correspondencia hoja–especie','Hostoen eta espezieen arteko mapa','Correspondència fulla–espècie'],
 pairs:['要比较的基因对','要比較的基因對','Gene pairs to compare','Paires de gènes à comparer','Pares génicos que comparar','Alderatzeko gene-pareak','Parells de gens per comparar'],
 upload:['读取本地文件','讀取本機檔案','Read local file','Lire un fichier local','Leer archivo local','Irakurri tokiko fitxategia','Llegeix un fitxer local'],
 sample:['载入四棵示例树','載入四棵範例樹','Load four example trees','Charger quatre arbres exemples','Cargar cuatro árboles de ejemplo','Kargatu lau adibide-zuhaitz','Carrega quatre arbres d’exemple'],
 run:['计算基因对支持度','計算基因對支持度','Calculate pair support','Calculer le soutien par paire','Calcular el apoyo por par','Kalkulatu pareen sostengua','Calcula el suport per parell'],
 progress:['正在核对树和基因对…','正在核對樹和基因對…','Checking trees and pairs…','Vérification des arbres et des paires…','Comprobando árboles y pares…','Zuhaitzak eta pareak egiaztatzen…','S’estan comprovant arbres i parells…'],
 missing:['请补全四项输入。','請補全四項輸入。','Complete all four inputs.','Renseignez les quatre entrées.','Completa las cuatro entradas.','Bete lau sarrerak.','Completa les quatre entrades.'],
 invalid:['文件须为 UTF-8 文本，总计最多 8 MiB。','檔案須為 UTF-8 文字，總計最多 8 MiB。','Supply UTF-8 text, up to 8 MiB in total.','Fournir du texte UTF-8, 8 Mio au total.','Usa texto UTF-8, hasta 8 MiB en total.','Erabili UTF-8 testua, guztira 8 MiB gehienez.','Fes servir text UTF-8, fins a 8 MiB en total.'],
 draws:['基因树抽样数','基因樹抽樣數','Gene-tree draws','Tirages d’arbres de gènes','Muestras de árboles génicos','Gene-zuhaitzen laginak','Mostres d’arbres gènics'],
 results:['基因对支持度','基因對支持度','Pair support','Soutien par paire','Apoyo por par','Pareen sostengua','Suport per parell'],
 pair:['基因对','基因對','Gene pair','Paire de gènes','Par génico','Gene-parea','Parell de gens'],
 support:['分化／可判','分化／可判','Speciation / resolved','Spéciations / résolus','Especiación / resueltos','Espeziazioak / ebatzitakoak','Especiació / resolts'],
 unresolved:['拓扑未定','拓撲未定','Unresolved','Non résolus','No resueltos','Ebatzi gabe','No resolts'],
 absent:['缺叶','缺葉','Missing leaf','Feuille absente','Hoja faltante','Hostoa falta','Fulla mancant'],
 bounds:['全部树的支持范围','全部樹的支持範圍','Support bounds across all draws','Bornes sur tous les arbres','Límites sobre todos los árboles','Zuhaitz guztietako mugak','Límits sobre tots els arbres'],
 note:['可判树只计物种分化与基因复制。缺叶或未定树分别按 0 或 1 计可得全部树的上下界。此范围取决于所给树、根和复制–丢失模型，无法衡量序列本身的证据或抽样误差。','可判樹只計物種分化與基因複製。缺葉或未定樹分別按 0 或 1 計可得全部樹的上下界。此範圍取決於所給樹、根和複製–丟失模型，無法衡量序列本身的證據或抽樣誤差。','Resolved draws classify a speciation or duplication. Counting missing or unresolved draws as zero or one yields the all-draw bounds. These depend on the supplied trees, rooting and duplication–loss model. They do not measure sequence evidence or sampling error.','Les tirages résolus classent une spéciation ou duplication. Compter les tirages manquants ou non résolus comme zéro ou un donne les bornes sur tous les arbres. Ces bornes dépendent des arbres, de l’enracinement et du modèle duplication–perte, et ne mesurent ni l’information des séquences ni l’erreur d’échantillonnage.','Los árboles resueltos indican especiación o duplicación. Contar como cero o uno los faltantes o no resueltos da los límites sobre todos los árboles. Dependen de los árboles, la raíz y el modelo de duplicación y pérdida, sin medir la evidencia de secuencia ni el error de muestreo.','Ebazpenak espeziazioa edo bikoizketa adierazten du. Ebatzi gabeko edo hostorik gabeko laginei zero edo bat emanez lortzen dira mugak. Zuhaitzen, erroaren eta bikoizketa–galera ereduaren araberakoak dira; ez dute sekuentzien ebidentzia edo laginketa-errorea neurtzen.','Els arbres resolts indiquen especiació o duplicació. Comptar com a zero o u els mancants o no resolts dona els límits sobre tots els arbres. Depenen dels arbres, l’arrel i el model de duplicació i pèrdua, i no mesuren l’evidència de seqüència ni l’error de mostreig.'],
 table:['下载完整结果（TSV）','下載完整結果（TSV）','Download full results (TSV)','Télécharger les résultats (TSV)','Descargar los resultados (TSV)','Deskargatu emaitza guztiak (TSV)','Descarrega els resultats (TSV)'],
 sources:['输入与来源（ZIP）','輸入與來源（ZIP）','Inputs and sources (ZIP)','Entrées et sources (ZIP)','Entradas y fuentes (ZIP)','Sarrerak eta iturriak (ZIP)','Entrades i fonts (ZIP)'],
 preview:['已显示／总基因对','已顯示／總基因對','Pairs shown / total','Paires affichées / total','Pares mostrados / total','Bistaratutako pareak / guztira','Parells mostrats / total']
};
const supportScope='orthology_tree_support', evidenceScope='orthology_sequence_evidence', alignmentScope='orthology_alignment_evidence';
let mode=alignmentScope,outgroup='',dnaExamples=null;
const isEvidence=()=>mode!==supportScope;
const isDna=()=>mode===alignmentScope;
const fieldKeys=()=>[isDna()?'alignment':isEvidence()?'topologies':'gene_trees','species_tree','leaf_map','pairs'];
const example={gene_trees:'((a,b),c);\n((a,c),b);\n(a,b,c);\n(a,c);',species_tree:'((A,B),C);',leaf_map:'leaf_id\tspecies_id\na\tA\nb\tB\nc\tC',pairs:'leaf_a\tleaf_b\na\tb'};
const formats={alignment:'FASTA · DNA',topologies:'TSV · model_id, topology_id, prior_weight, log_likelihood, gene_tree',gene_trees:'Newick',species_tree:'Newick',leaf_map:'TSV · leaf_id, species_id',pairs:'TSV · leaf_a, leaf_b'};
const blank=()=>Object.fromEntries(['gene_trees','topologies','alignment','species_tree','leaf_map','pairs'].map(k=>[k,{text:'',name:''}]));
let input=blank(),savedInputs={},savedResults={},caseData=null,result=null,busy=false,error='',host=null,pendingReads=0;
const el=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
const loc=()=>locales.includes(window.OryviaI18n?.locale)?window.OryviaI18n.locale:'en';
const t=k=>words[k][locales.indexOf(loc())];
function link(url,title){const a=el('a',title);a.href=url;a.download='';a.className='button';return a;}

function invalidateResult(){
 if(!result)return;
 result=null;delete savedResults[mode];sessionStorage.removeItem('oryvia-tree-result');
 host?.querySelector('[data-orthology-result],[data-orthology-evidence-result]')?.remove();
}
function switchMode(next){
 if(busy||pendingReads||next===mode){render(host);return;}
 savedResults[mode]=result;savedInputs[mode]=input;
 mode=next;input=savedInputs[next]||blank();result=savedResults[next]||null;error='';
 sessionStorage.setItem('oryvia-tree-mode',mode);
 if(result)sessionStorage.setItem('oryvia-tree-result',result.id);
 else sessionStorage.removeItem('oryvia-tree-result');
 render(host);
}
function modePicker(parent){
 const label=el('label',t('mode')+' '),select=el('select');
 select.dataset.treeMode='';select.disabled=busy;
 for(const [id,key] of [[alignmentScope,'dna'],[supportScope,'drawMode'],[evidenceScope,'evidenceMode']]){
   const option=el('option',t(key));option.value=id;select.append(option);
 }
 select.value=mode;select.onchange=()=>switchMode(select.value);label.append(select);parent.append(label);
}
function evidenceValue(row,bound){
 const value=row[bound],kind=row[bound+'_kind'];
 if(kind==='positive_infinity')return '+∞';
 if(kind==='negative_infinity')return '−∞';
 if(kind!=='finite'||!Number.isFinite(value))return '—';
 return new Intl.NumberFormat(loc()==='eu-BI'?'eu':loc(),{maximumSignificantDigits:6,notation:value!==0&&(Math.abs(value)<.001||Math.abs(value)>=1e6)?'scientific':'standard'}).format(value);
}
function evidenceResults(parent,r){
 const section=el('section');section.className='gc-results';section.dataset.orthologyEvidenceResult='';
 section.append(el('h3',t('evidenceResults')),el('p',t('evidenceNote')));
 const model=r.alignment_model;
 if(model){
   const facts=el('p',t('retained')+' · '+model.retained_columns+' / '+model.source_columns+' · '+(model.outgroup?t('fixedRoot')+' · '+model.outgroup:t('unknownRoot')));
   facts.dataset.quartetRoot='';section.append(facts);
 }
 const digest=r.diagnostics.data_sha256;
 const identity=el('small',t('dataBasis')+' · '+t(digest?'digestMatched':'declared'));if(digest){identity.append(' · ');const code=el('code',digest);code.style.overflowWrap='anywhere';identity.append(code);}section.append(identity);
 const scroll=el('div');scroll.style.overflowX='auto';scroll.tabIndex=0;
 const table=el('table'),thead=el('thead'),head=el('tr');
 for(const key of ['pair','status','low','high','modelCount','boundsKind']){
   const column=el('th',t(key));column.scope='col';head.append(column);
 }
 thead.append(head);table.append(thead);
 const tbody=el('tbody');
 for(const row of r.preview){
   const tr=el('tr'),pair=el('th',row.leaf_a+' / '+row.leaf_b);pair.scope='row';tr.append(pair);
   const kind=row.min_log10_bf_kind==='undefined'?'—':t(row.all_bounds_exact?'exact':'outer');
   const qualifier=row.unidentifiable_completion_possible&&kind!=='—'?' · '+t('partial'):'';
   for(const value of [t(row.fixed_event||row.status),evidenceValue(row,'min_log10_bf'),evidenceValue(row,'max_log10_bf'),row.model_count,kind+qualifier])tr.append(el('td',String(value)));
   tbody.append(tr);
 }
 table.append(tbody);scroll.append(table);section.append(scroll,el('small',t('preview')+' · '+r.preview.length+' / '+r.pair_count));
 const prefix='/api/genome-comparison-file/'+encodeURIComponent(r.id)+'/',bar=el('div');bar.className='gc-actions';
 bar.append(link(prefix+'orthology_sequence_evidence.tsv',t('table')),link(prefix+'orthology_sequence_evidence_by_model.tsv',t('modelDownload')),link(r.download_url,t('sources')));
 if(model)bar.append(link(prefix+'topology_evidence.tsv',t('rawTable')),link(prefix+'alignment_model.json',t('modelSpec')));
 if(r.files.includes('root_sensitivity.tsv')){
   const note=el('p',t('rootMeaning'));note.dataset.rootSensitivity='';section.append(note);
   const rootSummary=new Map();
   for(const item of r.root_sensitivity_preview||[]){
     if(item.root_fraction_to_neutral==null)continue;
     const key=item.leaf_a+' / '+item.leaf_b,group=rootSummary.get(key)||[];
     group.push(item.root_fraction_to_neutral);rootSummary.set(key,group);
   }
   const percent=new Intl.NumberFormat(loc()==='eu-BI'?'eu':loc(),{style:'percent',maximumFractionDigits:2});
   if(rootSummary.size){
     const list=el('ul');list.setAttribute('aria-label',t('minFraction'));
     for(const [pair,items] of rootSummary){const lo=Math.min(...items),hi=Math.max(...items);list.append(el('li',pair+' · '+percent.format(lo)+(lo===hi?'':' – '+percent.format(hi))));}
     section.append(list);
   }
   bar.append(link(prefix+'root_sensitivity.tsv',t('rootSensitivity')));
 }
 section.append(bar);parent.append(section);
}
function results(parent,r){
 const section=el('section');section.className='gc-results';section.dataset.orthologyResult='';
 section.append(el('h3',t('results')),el('p',t('draws')+' · '+r.diagnostics.draws_total),el('p',t('note')));
 const scroll=el('div');scroll.style.overflowX='auto';scroll.tabIndex=0;
 const table=el('table'),thead=el('thead'),header=el('tr');
 for(const key of ['pair','support','unresolved','absent','bounds']){const th=el('th',t(key));th.scope='col';header.append(th);}
 thead.append(header);table.append(thead);const tbody=el('tbody');
 const percent=new Intl.NumberFormat(loc()==='eu-BI'?'eu':loc(),{style:'percent',maximumFractionDigits:2});
 for(const row of r.preview){
   const tr=el('tr'),th=el('th',row.leaf_a+' / '+row.leaf_b);th.scope='row';tr.append(th);
   for(const value of [(row.orthology_support_conditional===null?'—':percent.format(row.orthology_support_conditional))+' ('+row.speciation_draws+'/'+row.resolved_draws+')',row.unresolved_draws,row.missing_draws,percent.format(row.orthology_lower_all_draws)+' – '+percent.format(row.orthology_upper_all_draws)])tr.append(el('td',String(value)));
   tbody.append(tr);
 }
 table.append(tbody);scroll.append(table);section.append(scroll,el('small',t('preview')+' · '+r.preview.length+' / '+r.pair_count));
 const bar=el('div');bar.className='gc-actions';bar.append(link('/api/genome-comparison-file/'+encodeURIComponent(r.id)+'/orthology_tree_support.tsv',t('table')),link(r.download_url,t('sources')));section.append(bar);parent.append(section);
}
function errorKey(message){
 const code=String(message).match(/\[quartet:(\w+)\]/)?.[1];
 const translated={fasta:'fastaError',four:'fastaError',length:'fastaError',id:'idError',alphabet:'dnaAlphabet',mapping:'mappingError',missing:'noSites',outgroup:'outgroupError',pairs:'pairsError',which:'chooseInput',draws:'chooseInput',tree:'treeError',rootSpecies:'rootSpecies',species:'speciesCount'};
 if(translated[code])return translated[code];
 if(/explicitly declared unrooted/i.test(message))return 'unrootedError';
 if(/same (source |input |observations |alignment )?(data )?(hash|digest)|different (sequences|observation|alignment|data)/i.test(message))return 'mixedData';
 return message;
}
function render(node){
 host=node;if(!host?.isConnected)return;
 host.replaceChildren(el('h3',t('title')));modePicker(host);host.append(el('p',t(isDna()?'dnaIntro':isEvidence()?'evidenceIntro':'intro')));
 const keys=fieldKeys();
 const form=el('form'),grid=el('div');grid.className='gc-grid';
 for(const k of keys){
   const box=el('fieldset');box.disabled=busy;box.append(el('legend',t(k)));
   const area=el('textarea');area.id='tree-text-'+k;area.setAttribute('aria-label',t(k));area.rows=4;area.wrap='off';area.spellcheck=false;area.style.width='100%';area.style.boxSizing='border-box';area.value=input[k].text;
   const hint=el('small',formats[k]+(k==='topologies'?' · '+t('digestHint'):'')),label=el('label',t('upload')),file=el('input');file.type='file';file.accept=k==='alignment'?'.fa,.fasta,.fna,.txt':k==='gene_trees'||k==='species_tree'?'.nwk,.newick,.tre,.trees,.tree,.txt':'.tsv,.txt';file.dataset.treeFile=k;label.append(file);
   const source=el('small',input[k].name);area.oninput=()=>{invalidateResult();input[k]={text:area.value,name:''};source.textContent='';};
   file.onchange=async()=>{const f=file.files[0];if(!f)return;pendingReads++;area.disabled=true;try{
     if(f.size>8*1024**2)throw Error(t('invalid'));
     const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await f.arrayBuffer());
     invalidateResult();input[k]={text:raw,name:f.name};area.value=raw;source.textContent=f.name;
   }catch(e){invalidateResult();input[k]={text:'',name:''};error='invalid';render(host);}finally{pendingReads--;area.disabled=false;}};
   box.append(hint,area,label,source);grid.append(box);
 }
 if(isDna()){
   const box=el('fieldset'),legend=el('legend',t('rooting')),field=el('input');box.disabled=busy;
   field.type='text';field.value=outgroup;field.dataset.quartetOutgroup='';field.setAttribute('aria-label',t('rooting'));
   field.oninput=()=>{invalidateResult();outgroup=field.value;};box.append(legend,field,el('small',t('rootHelp')));grid.append(box);
 }
 const bar=el('div');bar.className='gc-actions';
 function loadExample(rows, names){
   invalidateResult();
   for(const k of keys)input[k]={text:rows[k],name:names[k]};
   error='';render(host);
 }
 if(!isEvidence()){
   const sample=el('button',t('sample'));sample.type='button';sample.dataset.treeExample='';sample.disabled=busy;
   sample.onclick=()=>{if(!pendingReads)loadExample(example,Object.fromEntries(keys.map(k=>[k,'example_'+k+(k.includes('tree')?'.nwk':'.tsv')])));};bar.append(sample);
 }
 const submit=el('button',t(isEvidence()?'evidenceRun':'run'));submit.type='submit';submit.dataset.treeSubmit='';submit.disabled=busy;
 bar.append(submit);form.append(grid,bar);host.append(form);
 const status=el('p',busy?t('progress'):(words[error]?t(error):error));status.setAttribute('role','status');host.append(status);
 form.onsubmit=async e=>{e.preventDefault();if(busy||pendingReads)return;
   if(keys.some(k=>!input[k].text.trim())){error='missing';render(host);return;}
   busy=true;error='';result=null;const data=Object.fromEntries(keys.map(k=>[k,{...input[k]}]));render(host);
   try{
     const job=await api('/api/genome-comparison',{mode,tree_inputs:data,...(isDna()?{outgroup:outgroup.trim()}:{})});
     sessionStorage.setItem('oryvia-tree-result',job.id);
     let progress=job;while(['queued','running'].includes(progress.status)){await new Promise(r=>setTimeout(r,400));progress=await api(job.status_url);}
     if(progress.status!=='complete')throw Error(progress.error||progress.status);
     result=await api(job.result_url);savedResults[mode]=result;
   }catch(e){error=errorKey(e.message);sessionStorage.removeItem('oryvia-tree-result');}finally{busy=false;render(host);}
 };
 if(result)(isEvidence()?evidenceResults:results)(host,result);


}
let restoring=false;
async function mount(node){
 const lastMode=sessionStorage.getItem('oryvia-tree-mode');if([supportScope,evidenceScope,alignmentScope].includes(lastMode))mode=lastMode;
 render(node);
 const id=sessionStorage.getItem('oryvia-tree-result');
 if(!id||!/^\d{8}T\d{6}Z_[a-z0-9]+$/i.test(id)||result||busy||restoring)return;
 restoring=true;busy=true;render(host);
 try{
   let state=await api('/api/genome-comparison-status/'+id);
   while(['queued','running'].includes(state.status)){await new Promise(r=>setTimeout(r,400));state=await api('/api/genome-comparison-status/'+id);}
   if(state.status==='complete'){
     const saved=await api('/api/genome-comparison-result/'+id);
     if([supportScope,evidenceScope,alignmentScope].includes(saved.scope)){mode=saved.scope;result=saved;savedResults[mode]=result;sessionStorage.setItem('oryvia-tree-mode',mode);}
   }else if(state.error)error=state.error;
 }catch{sessionStorage.removeItem('oryvia-tree-result');}finally{restoring=false;busy=false;render(host);}
}
window.OryviaTreeSupport={title:()=>t('title'),mount,isBusy:()=>busy||pendingReads>0,restoreSaved:r=>{savedInputs[mode]=input;input=blank();mode=r.scope;error='';result=r;savedResults[mode]=r;sessionStorage.setItem('oryvia-tree-mode',mode);sessionStorage.setItem('oryvia-tree-result',r.id);}};
})();