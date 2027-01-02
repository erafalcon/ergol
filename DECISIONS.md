# Décisions à revoir

| Choix | Raison | Autre option |
|---|---|---|
| Nom : Ergol | Mot français, court, lié à l'énergie et aux fusées | Poussée, Apogée |
| Le corps est au centre de l'accueil | C'est ce que l'entraînement change | Jauge d'énergie au centre |
| Corps 3D : base MakeHuman (CC0), remodelée | Aucune attribution exigée, forme libre | Modèle anatomique sous licence CC BY |
| Surface éclairée = dose | Le front est placé selon l'aire réelle du muscle, calculée au chargement. Avant, 75 % de dose pouvait n'éclairer que 59 % de surface | Front placé selon la distance |
| « Trapèzes » = haut et milieu; « milieu du dos » = bas du trapèze, rhomboïdes, coiffe | Deux zones lisibles de dos | Découpage strictement anatomique |
| Accueil : « x % du corps allumé » | Plus parlant que « 0 muscle sur 19 » en début de semaine | Compte de muscles, visible en touchant le chiffre |
| Noms d'exercices en anglais | Ce sont les noms affichés dans la plupart des gyms; la recherche accepte les deux langues | Noms en français |
| Police D-DIN modifiée et renommée | Chiffres à chasse fixe; la licence interdit de garder le nom | Barlow |
| Aliments : conversion du FCÉN trouvée dans Musclog | Site officiel bloqué. Données du gouvernement, valeurs déclarées inchangées | Refaire la conversion depuis le fichier officiel, puis comparer |
| Gros écart de couleur mesuré entre bleu et orange, mais teintes plus claires que la règle interne des graphiques | Effet lumineux voulu sur fond noir | Teintes plus sombres |
| Restaurer remplace tout, après un essai en mémoire. Les données d'avant restent récupérables 14 jours | Simple et sans doublon, avec une sortie de secours | Fusion |
| Une démo ne peut pas être restaurée dans les vraies données | Éviter un mélange | |
| L’orange s’allume aussi sous le doigt, sur l’action principale | C’est la mise à feu : on voit ce qui est en train d’agir. Une réaction blanche sur un bouton blanc ne se voyait pas | Garder l’orange à l’entraînement seulement |
| Mouvement réduit suivi par défaut, avec une proposition unique | Le réglage du téléphone peut être un vrai besoin, ou une économie de batterie oubliée | Mouvement complet d’office |
| Code-barres à saisir au clavier si le navigateur ne lit pas la caméra | Pas de bibliothèque à charger | Lecteur en JavaScript inclus dans l'app |

## Un seul entraîneur : ordre de priorité quand deux règles se contredisent

L'accueil montre un seul conseil. `js/coach.js` les classe dans cet ordre, et un conseil fort retire ceux qui le contredisent.

| Rang | Conseil | Retire |
|---|---|---|
| 0 | Santé : signe d'urgence (région en pause), puis maladie | Tout ce qui propose de s'entraîner |
| 1 | Trop peu mangé : 3 journées complètes sur 7 sous le minimum | Toute baisse de calories, progrès, données |
| 2 | Lendemain d'une douleur ou d'un exercice débloqué | Nouveau déblocage |
| 3 | Perte trop rapide, seule ou avec fatigue, avec ou sans déficit : remonter les calories | Ajustement, plateau, pause, volume |
| 4 | Allègement, sans toucher à l'énergie | Pause, ajustement, volume, plateau |
| 5 | Reprise après 14 jours | Séance manquée, ajustement |
| 6 | Jambes la veille du sport | Séance manquée |
| 7 | Plafond de 20 séries dépassé pour un muscle | Séance manquée, volume |
| 7 | Séance manquée à replacer, ou à laisser aller si elle donne trois jours de jambes de suite | |
| 8 | Pause au maintien | Ajustement, plateau |
| 9 | Nouvelle cible, puis progrès ou plateau | Plateau, si la cible bouge ou si les signaux sont bons |
| 10 | Déblocage, volume, données manquantes | |

## Points laissés ouverts par les experts, tranchés ici

| Question | Choix | Raison |
|---|---|---|
| Allègement ou pause en premier? | Allègement. Mais une perte trop rapide passe avant les deux | L'énergie manquante est la cause la plus probable quand le poids chute |
| Seuil de force de 2,5 % en 28 jours | Gardé, sur 2 exercices, atteint aujourd'hui ET il y a 7 jours, avec la médiane de 3 séances | Le seuil est proche du bruit |
| 1RM à 10 répétitions au plus, réserve comprise | Respecté pour les records de force. La tendance accepte 15 répétitions et n'est jamais montrée comme un maximum | Avec des séries de 8 à 12, la règle stricte ne laissait presque aucune donnée |
| Perte rapide | 1 % par semaine pendant 2 semaines; 0,7 % suffit avec fatigue ou baisse de force | Lien demandé entre les deux domaines |
| Baisse de la cible | Jamais si le déficit réel atteint déjà le déficit visé, ni dans les 28 jours après une remontée | Sans cela, la simulation remontait puis coupait |
| Petites corrections | Rien sous 40 kcal | Éviter un conseil pour du bruit |
| Séance bonus | Elle ne compte pas dans le total prévu. Confirmée, la journée devient un jour de gym et les jours restants absorbent la différence; le sport garde sa part | Le total de la semaine ne bouge pas |
| Cible changée en cours de semaine | Les journées passées ne sont pas remboursées | Ne jamais compenser |
| Journée fixée | Au premier repas noté, le type et les glucides ne changent plus | Accord des deux experts |
| Dimanche | Aucun rattrapage; samedi permis, jambes légères si le sport est dimanche | Règle de l'expert, plus la demande |
| Allègement | Placé d'avance après 6 semaines, reportable 2 fois. Un débutant : au besoin, jusqu'à la semaine 12 | L'expert ne dit pas quand finit « débutant » |
| Forme du jour | Une note de 1 à 5 pour sommeil, énergie et courbatures ensemble | Une touche au lieu de trois |
| Petits haltères | Si l'arrondi retire plus de 25 % de la charge, on garde la charge et on ajoute de la réserve | 10 lb à 90 % donnerait 5 lb |
| Deux sports ou plus | Le plus gros programme qui laisse un jour de repos complet | Règle des 6 jours |
| Zones prioritaires | Une seule zone possible, montée en 5 semaines | L'expert livre les deux ensemble; on garde la différence, étiquetée |
| Objectif et articulations | « Perdre du gras » passe de 15 à 10 % si une épaule ou un genou est à renforcer | Règle de l'expert en nutrition |
| Poids de calcul | Il bouge par pas de 2 kg | La cible ne suit pas la balance |
| Niveau de la version 1 | Conservé par un crédit de points | Le barème a changé |

## Douleur, arrêts et cas limites

| Question | Choix | Raison |
|---|---|---|
| Séance qui traverse minuit | Elle compte pour le jour et la semaine où elle a commencé, même le dimanche | C'est la séance prévue ce jour-là; la nouvelle semaine reste intacte |
| Douleur notée pendant le repos | Elle vise l'exercice de la dernière série. Le nom est affiché et se change | C'est lui qui vient de faire mal |
| Douleur de 3 ou 4 | La fois suivante : un pas et environ 15 % de moins. « Pire » le lendemain : encore un cran | L'expert dit « réduire » sans donner de chiffre |
| Douleur de 5 ou plus, ou articulation instable | Un remplaçant qui épargne l'articulation. L'exercice revient, plus léger, après une séance de la même région sans douleur | L'expert ne dit pas quand il revient |
| Après une douleur de 5 ou plus, un signe d'instabilité ou d'urgence, ou « Pire » le lendemain | Pendant 28 jours, aucun déblocage, aucune offre et aucun palier qui avance. Tous les exercices qui sollicitent l'articulation sont ménagés, pas seulement celui qui a fait mal | Avant, le reste de la séance continuait de monter. Le chiffre de 28 jours est un choix prudent, sans étude qui le fixe |
| Retour après cet événement | Séance suivante : moitié des séries, 2 répétitions de plus en réserve, charge environ 15 % plus basse. Après une séance calme : deux tiers des séries, 1 répétition de plus en réserve, même charge. Après deux : séries normales, la charge remonte d'un pas à la fois, jamais au-dessus de celle d'avant la douleur pendant les 28 jours | Une douleur de 3 ou plus remet le compte à zéro. Sans séance calme, on ménage encore après 28 jours |
| Ce qui compte comme séance calme | Une séance où l'articulation a travaillé, sans douleur de 3 ou plus | Une séance de jambes ne dit rien d'une épaule |
| Droite ou gauche | Une douleur d'un côté ménage l'articulation des deux côtés | Presque tous les exercices font travailler les deux |
| Exercice d'épaule déjà débloqué | Son remplaçant revient tant que l'épaule n'est pas calme | C'est un exercice qui ouvre plus l'épaule |
| Séances notées avant cette règle | Elles comptent. Retirer la note de douleur dans le journal retire la précaution | Tout se calcule à partir du journal, rien n'est gardé à part |
| Charge réduite exprès | Hors du calcul de la fatigue et de la tendance de force | L'app y verrait une perte de force et proposerait de manger plus ou d'alléger |
| Aucun remplaçant n'épargne l'articulation | Un autre exercice du même muscle, avec 2 répétitions de plus en réserve | Garder le muscle au programme sans forcer |
| Signe d'urgence au genou ou à l'épaule | Toute la région (bas ou haut du corps) est retirée jusqu'à ce que la personne relance. La première séance ensuite : moitié des séries, facile | L'expert demande l'arrêt des jambes; même logique pour l'épaule |
| Séance à qui il reste moins de 3 exercices | Retirée de la semaine, sans pénalité | Se déplacer pour un exercice n'a pas de sens |
| Poitrine, coup à la tête, urine foncée | Tout l'entraînement est en pause | Reprise après un avis, selon l'expert |
| Exercice débloqué qui fait mal | Il recule aussi, d'un seul palier par séance | Un événement, un recul |
| Cible à la main sous le minimum | Le minimum est gardé et l'app dit pourquoi | Règle « toute cible calculée ou ajustée » |
| Macros à la main | Le total vaut toujours l'énergie : les glucides s'ajustent, ou les lipides si on fixe les glucides | Sinon l'énergie affichée est fausse |
| Cœur, tension ou autre suivi | Un rappel, sans bloquer l’objectif, la cible à la main ni l’ajustement automatique. Le minimum calorique reste. Le conseil de voir un médecin est dit une fois, au départ, si « Cœur » est coché | La personne décide. Diabète traité, reins, grossesse, trouble alimentaire et moins de 18 ans gardent leurs règles, et leur message passe toujours avant |
| « Charges normales » avec « Cœur » coché | Un geste à refaire : l’ancien « avis favorable » ne compte plus, et recocher « Cœur » repart en séries plus faciles | L’ancien avis pouvait avoir été donné pour autre chose |
| Diabète traité | Aucun déficit calculé, ni gardé d’avant. Une cible à la main reste possible au-dessus du minimum, avec le message d’en parler à l’équipe de soins | La personne décide avec ses soignants |
| 18 ans cette année, mois inconnu | Traité comme 17 ans, et le mois est demandé. Personne d’autre ne voit cette question | L’année seule trompait de 12 mois au plus |
| Les fichiers des experts contredisent une décision de l’app | `tools/build-savoir.mjs` garde la décision, et s’arrête si un verrou revient ou si une protection manque | Une régénération ramenait l’ancienne règle |
| Sport ajouté quand des journées sont déjà fixées | La semaine peut finir au-dessus ou en dessous. L'app donne l'écart, sans rembourser | Ne jamais compenser |
| Version courte et temps limité | Les exercices des zones prioritaires sont retirés en dernier. Landmine press et 45-degree hip extension leur cèdent la place. Ensuite, une série à la fois, là où il y en a le plus | Les abdos passaient de 9 séries à 1. En échange, les élévations latérales peuvent disparaître d'une séance courte. Sans zone choisie, l'ordre ne change pas |
| Repos des gros exercices | 120 s au lieu des 150 s de l'expert | Peu de différence visible au-delà de 90 s, et le haut du corps tient en 60 à 65 minutes |
| Séries d'approche | Exercices chargés à 120 s de repos ou plus, trois par séance. Toujours affichées avant la première série, même si un record est en vue | Elles disparaissaient environ une fois sur quatre |
| Consigne pendant la série | Une seule. Si l'articulation est cochée ou à ménager et qu'une consigne existe (épaule et genou), c'est elle, à chaque série. Sinon les trois consignes de l'exercice, une par série | Toucher le nom pour ouvrir la fiche |
| Temps par séance | 60 minutes par défaut pour un nouveau plan. Un plan existant ne change pas | Valeur de l'expert |
| Remplacement qui change de muscle | L'app le dit, et la dose prévue ne bouge pas | Le muscle reste à travailler dans la semaine |
| Deux onglets | Chaque écriture prévient l'autre onglet, qui relit tout | Aucun réglage perdu |
| Mise à jour de la base (version 3) | Pas de retour en arrière possible vers la version d’avant. Une copie des données d’avant est gardée 30 jours, à enregistrer en fichier dans Réglages. La version d’avant peut relire ce fichier sur un téléphone vidé | Les photos demandaient un nouveau magasin |
| Points | Chaque journée est jugée avec les cibles qu’elle avait ce jour-là | Changer un réglage retirait des points déjà gagnés |
| Un nutriment dans le nom (« Barre de protéines 60 g ») | Le nombre qui suit est le poids de l’aliment. Dans le doute, la valeur reste vide | Une valeur fausse est pire qu’une valeur absente |

## Règles laissées de côté

Série en plus du côté faible et médaille « Des deux côtés » (il faudrait noter chaque côté); intervalles et progression du cardio; charge du sport comparée à 4 semaines; pairage d'exercices; disponibilité énergétique (exige un taux de gras mesuré); repères d'eau, caféine et créatine (aucun écran pour l'instant); direction de l'instabilité de l'épaule; question sur une grande perte de poids au démarrage, parce que l'objectif choisi par la personne décide.

## Finition visuelle

| Choix | Raison | Autre option |
|---|---|---|
| À 100 %, tout le corps s'illumine; visage, mains et pieds en bronze foncé | Demande du client, sans évoquer un corps nu doré | Même éclat partout |
| Unités : impérial (lb, pi, po) ou métrique (kg, cm), un seul choix au départ | Des livres à côté de centimètres semblaient une erreur | Deux choix au départ. Les réglages restent séparés |
| Après un arrêt, les points et la médaille sont donnés en silence | La santé passe avant la fête | Les retirer |
| Pendant 24 heures après un arrêt, « J’ai un avis favorable » est un bouton secondaire | Reprendre ne doit pas être l'action mise de l'avant | |
| Lundi, le bilan prend la place du panneau du bas, sans feuille | L'extinction du corps se voyait à travers un voile | Feuille de bilan |
| « Record » se compte par exercice, pas par série | Trois séries de suite qui montent ne font pas trois records | Compter chaque série |
| Une activité hors plan est un losange gris | Les ronds pleins correspondent au compte « 3 / 4 séances » | Tout remplir |

## Macros, photos et poids

| Choix | Raison | Autre option |
|---|---|---|
| L'app ne reconnaît aucun plat, et le dit | Aucun serveur, aucune clé, 0 $ par mois | Un service payant de reconnaissance d'images |
| La photo part seulement par le menu de partage du téléphone, après un texte clair | La personne choisit l'app et voit ce qui sort | Envoi automatique |
| Le texte de demande est toujours copié en plus d'être partagé | Beaucoup d'apps ne gardent que la photo, et le navigateur ne dit pas lesquelles | Partager le texte seulement |
| Énergie calculée (4, 4 et 9) seulement si les trois macros sont là | Avec une macro absente, le chiffre serait faux | Calculer quand même |
| « < 1 g » et « glucides nets » restent vides | Les lire comme un vrai chiffre serait inventer | Mettre 0, ou ajouter les fibres |
| Fourchette (450 à 500) : milieu, et c'est dit | Une valeur est nécessaire, la personne la vérifie | Laisser vide |
| Photo sans chiffres : la journée ne compte pas comme complète | Elle ferait croire à une journée où l'on a peu mangé | |
| Photos réduites à 1024 px; captures d'écran à 768 px de large | Une capture très haute deviendrait illisible à 1024 px | |
| Sauvegarde sans photos par défaut. Restaurer sans photos garde celles du téléphone | Fichier léger, rien de perdu | |
| Photo prise puis app fermée : reprise pendant 6 heures, ensuite « à compléter » | Rien n'est perdu, et rien n'encombre l'ouverture | |
| Macros sur 12 semaines : une barre par semaine | 84 barres dans la largeur d'un téléphone ne se lisent pas | Une barre par jour |
| Moyennes de macros sur les journées complètes seulement | Une journée à moitié notée tire la moyenne vers le bas | |
| On compare la tendance de 7 jours à la ligne objectif | Une pesée seule bouge avec l'eau et le sel | La pesée du jour |
| Rythme du poids visé : celui du déficit réel, au plus 0,7 % du poids par semaine; la moitié pour une prise | Règle de nutrition existante. La moitié pour la prise est un choix prudent, sans source dans l'app | |
| Le poids visé ne change pas la cible de calories | La ligne montre, la cible se règle ailleurs | Lier les deux |
| Rappel de pesée dans l'app seulement | Une vraie notification demande un serveur | |

## Cible, idées de repas, aliments et recettes

| Choix | Raison | Autre option |
|---|---|---|
| L'ajustement automatique s'arrête seulement si l'énergie ou les glucides sont fixés à la main. Protéines, lipides et fibres le laissent travailler | Il déplace l'énergie, puis les glucides. Avant, une cible de fibres suffisait à l'arrêter sans un mot | S'arrêter à toute modification |
| Protéines et lipides fixés qui dépassent à eux seuls l'énergie : il s'arrête aussi | Une nouvelle cible ne changerait rien, et reviendrait tous les 14 jours | |
| « Relancer l'ajustement » repart de la cible calculée et garde protéines, lipides et fibres. L'écran annonce la cible avant le toucher, et « Annuler » revient en arrière | Aucune surprise | Repartir de la valeur fixée à la main |
| Une cible à la main d'avant cette version reste telle quelle | La personne l'a choisie. L'écran dit maintenant ce qu'elle arrête | Relancer d'office |
| « Avant l'effort » ne change que les collations | Un souper de gym devenait un bagel, et une journée de sport finissait sous 70 % de la cible | Demander l'heure du sport |
| Passé 760 kcal et 50 g de protéines, ce qui reste ne départage plus les repas | Le même gros plat sortait en premier tous les jours d'effort | |
| Un repas mangé depuis 5 jours passe après les autres, et un petit tirage change chaque jour | Ne pas montrer toujours les mêmes | Tirage complet au hasard |
| Les favoris n'entrent pas dans les idées si la personne a des aliments à éviter | Leurs allergènes sont inconnus | Les montrer avec un avertissement |
| Un plat de plus d'une heure sort au souper seulement s'il reste le temps de le cuire | Une palette de 4 h 15 à 17 h ne sert à rien | |
| Portion fausse : corrigée si les autres portions du même aliment donnent la réponse, sinon retirée | Ne rien inventer. Il reste toujours les grammes | Chercher chaque poids ailleurs |
| Énergie qui ne va pas avec les macros, sans raison connue (13 aliments) : rien n'est changé, l'app le dit dans la portion | On ne sait pas quel chiffre est faux | Recalculer l'énergie |
| 250 ml de flocons d'avoine = 90 g | Étiquettes vendues au Canada : 1/3 tasse = 30 g. Le FCÉN donne de 100 à 111 g selon la marque | 100 g |
| « Cru », « Sec » et « Cuit » écrits à côté du poids, sans couleur nouvelle | Peser cru et noter cuit faussait de 30 à 50 % | Deux boutons qui passent d'une fiche à l'autre |
| Une recette s'ajoute en une seule ligne du journal, en portions | Seize ingrédients par repas rendraient le journal illisible | Une ligne par ingrédient |
| Une recette déjà notée garde ses chiffres, même si la fiche change | Le passé ne bouge pas | |
| Ingrédients affichés pour le plat complet; le choix ½ à 2 règle ce que l'on mange | Ce sont deux questions différentes | Multiplier aussi la recette |
| Palette : calculée sans le gras, avec l'écart écrit (environ 100 kcal par portion) | Calculé avec les deux fiches du FCÉN, maigre et maigre avec gras | Calculer avec le gras |
| Recettes composées et calculées, mais jamais cuisinées | Temps, sel et texture restent à confirmer aux fourneaux | |
| Poisson à 70 °C | Affiche de Santé Canada. Un guide pour les 60 ans et plus dit 74 °C. Lu par extraits | 74 °C |

## Unités, valeurs modifiées et part de la cible

| Choix | Raison | Autre option |
|---|---|---|
| g, oz, tsp, tbsp, ml et tasse. oz est toujours un poids (28,35 g), et l'écran le dit | Les mots du propriétaire. Une once liquide vaut environ 30 ml : les confondre fausse les aliments légers | Deux onces différentes |
| tsp 5 ml, tbsp 15 ml, tasse 250 ml | Mesures canadiennes | Tasse américaine de 237 ml |
| Un volume se convertit avec les portions en ml de l'aliment. Si elles se contredisent (râpé, en dés, fondu) ou manquent, l'app demande une fois combien pèse la mesure | Rien n'est deviné | Densité moyenne par famille |
| Le journal garde des grammes, plus l'unité et la quantité choisies. Changer d'unité ne touche pas aux grammes | Aucun écart après plusieurs changements | Recalculer à chaque fois |
| Changer plus tard le poids d'une cuillère ne modifie pas les repas déjà notés | Le passé ne bouge pas | |
| Une seule version par aliment, à côté de l'original (`ver:` et son identifiant). Elle passe avant lui dans la recherche, les récents et les favoris | Retrouver l'original reste possible, et « Revenir aux valeurs d'origine » suffit | Modifier l'original |
| Un aliment créé par la personne se modifie sur place | C'est déjà le sien | En faire une version |
| Depuis un repas noté, la correction vaut pour ce repas. « Garder aussi pour les prochaines fois » est éteint au départ | Aucun changement caché | Allumé au départ |
| Écart entre énergie et macros : un avertissement. Macros plus lourdes que l'aliment, ou plus de 9,5 kcal par gramme : refusé | Le premier arrive avec l'alcool et les fibres. Le second est impossible | |
| Recettes et repas modèles gardent les valeurs d'origine, même si un de leurs aliments a une version | Leurs macros sont vérifiées par test | Suivre la version |
| Le pour cent reste à 99 tant que la cible n'est pas atteinte, et n'est jamais plafonné | Un 100 affiché trop tôt serait faux | Arrondi ordinaire |
| Sans cible (fibres au début, règle de santé) ou en mode sans calories : aucun pour cent | Un pour cent de rien trompe | 0 % |
| Chaque journée garde ses cinq cibles au dernier ajout fait ce jour-là. Les journées d'avant ergol-12 prennent la cible du profil et leurs glucides d'alors | Hier se lit avec la cible d'hier | Cible d'aujourd'hui partout |

## Copie dans Google Drive

| Choix | Raison | Autre option |
|---|---|---|
| Accès limité aux fichiers créés par Ergol (`drive.file`) | L'app ne peut rien lire d'autre dans le Drive | Accès complet |
| Un fichier par semaine, mis à jour dans la semaine | Un an de recul en 52 petits fichiers | Un seul fichier, ou un par jour |
| L'app ne supprime jamais rien dans Drive, même un vieux fichier | Une erreur de l'app ne peut pas détruire une copie | Ménage automatique après un an |
| En cas de doute, un nouveau fichier à côté, sans poser de question | Une question en fin de séance dérange, et la mauvaise réponse détruirait la bonne copie | Demander |
| Le fichier de la semaine est remplacé seulement s'il perd au plus 5 éléments en tout et au plus un cinquième du fichier, et aucune séance. Les identifiants sont comparés, pas les totaux | 100 repas remplacés par 100 autres donnent le même total. Un pourcentage laissait filer la perte copie après copie | Fusionner les deux |
| La première copie après une restauration va toujours dans un nouveau fichier | Revenir à une vieille copie ne doit pas effacer la plus récente | |
| Après chaque accès donné par Google, l'adresse est vérifiée avant tout envoi. Autre compte : rien ne part, la personne choisit | Google peut répondre avec le compte de quelqu'un d'autre sur le même téléphone | Suivre le compte qui répond |
| Le fichier d'un autre appareil n'est jamais remplacé | Deux téléphones ne s'écrasent pas | Le plus récent gagne |
| Taille et empreinte SHA-256 comparées avant d'écrire « Copié » | Le navigateur calcule SHA-256 lui-même, pas MD5 | |
| Photos non copiées par défaut. Avec les photos, chaque semaine les contient toutes, jusqu'à 100 Mo | Simple et restaurable d'un seul fichier, mais lourd | Photos dans des fichiers séparés |
| Copie automatique après chaque séance, sport et cardio compris, une fois la séance enregistrée. Aucune fenêtre après un malaise, un arrêt ou un coup à la tête : l'écran dit « 1 séance pas encore copiée » | La séance et la santé passent avant, et rien n'est annoncé comme copié à tort | Une fois par 20 heures |
| Délier ne retire pas l'accès chez Google, et donne l'adresse pour le faire soi-même | Avec cette portée, un retrait pourrait rendre les anciennes copies invisibles pour l'app. À vérifier sur le vrai Google | Retirer l'accès |
| Une fenêtre de Google sans réponse est abandonnée après 10 minutes | Une première connexion peut être longue. « Rouvrir » et « Annuler » évitent le blocage | |
| L'adresse du compte Google est affichée et gardée sur ce téléphone | Voir quel compte est relié, et éviter que Google redemande lequel choisir | Ne rien afficher |
| La ligne « plus de 7 jours » remplace le rappel de sauvegarde en fichier quand Drive est relié | Un seul rappel à la fois | |
| L'app dit à Google de quel site elle vient, le temps du script et de la fenêtre seulement | Google vérifie le site avant de donner l'accès | |

## Confidentialité
Aucune donnée réelle dans le code, les tests ou la démo. Appels externes faits par l'app : Open Food Facts, avec le numéro du code-barres, et Google, seulement si la personne relie son Drive. La copie va directement du téléphone à son Drive. L'accès de Google dure une heure et reste en mémoire : il n'est jamais écrit. L'adresse IP du téléphone y est visible, comme pour tout site. Une photo de repas sort du téléphone seulement si la personne la partage elle-même vers une autre app; les règles de cette app s'appliquent alors.

## Troisième attaque
Le pavé répond au contact, donc glisser le doigt à partir d'une touche écrit un chiffre. C'est gardé : la réponse immédiate compte plus, et la touche d'effacement est à côté.

## Texte collé de plusieurs lignes
Rien n'est coché d'avance : la personne coche ce qu'elle a mangé, ou « Tout cocher ». Un résumé, un total ou un reste à manger ressemble trop à un aliment pour être deviné. Même règle pour un tableau, un CSV ou un JSON de plusieurs lignes, et pour une ligne qui donne plusieurs valeurs d'un même nutriment. Une ligne claire et le format demandé par l'app restent cochés. Un total probable reste visible et n'entre pas dans « Tout cocher ».
Aucune ligne lue ne disparaît : un total, un objectif ou un reste à manger est montré, nommé dans un avis et laissé hors de « Tout cocher ». Des valeurs annoncées pour 100 g ou pour une unité sont dites et décochées.
