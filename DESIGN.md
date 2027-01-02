# Système de design d'Ergol

Un ergol est une matière qui propulse une fusée. Ici, c'est la nourriture. Le corps est le véhicule, l'entraînement est la mise à feu.

Lancer : `python3 -m http.server 8080` dans ce dossier, puis http://localhost:8080. Tests : `npm test`.

## Jetons
Tout est dans `css/jetons.css` : couleurs, 8 espaces (multiples de 4), 7 tailles de texte, 3 courbes, 3 durées, 1 coupe.

| Couleur | Sens unique |
|---|---|
| Blanc `#f5f7f8` | Information, action, énergie |
| Froid `#7cc7ff` | Acquis : muscles faits, protéines, force |
| Feu `#ff6a2b` | Effort : muscle visé, jour d'entraînement, volume |
| Or `#f7b538` | Record, niveau, médaille, corps complet |
| Erreur `#ff7a70` | Erreur et suppression, toujours avec du texte |
| Menthe `#74cfa8`, lavande `#c6a2e4`, gris `#9aa7af` | Glucides, lipides, fibres : seulement dans les graphiques de macros, toujours avec le nom écrit |

À 100 %, tout le corps s'illumine, en bleu comme en or : muscles, tibias et cou à pleine force; tête, mains, pieds et bassin plus discrets (`EC`, 0,42). L'or est un métal, pas une lumière : reflets nets, jointures sombres, visage en bronze foncé. C'est ce qui l'éloigne de la peau. Il ne se fond jamais avec le bleu : un front monte des pieds à la tête, et redescend le lundi.

Contraste sur noir : gris1 au-dessus de 9:1, gris2 au-dessus de 6:1.

## Ce que veut dire chaque graduation
- Arc gauche de l'accueil : énergie du jour, pleine échelle à 125 % de la cible. Les deux crochets bornent 95 et 105 %. Le trait en travers est la valeur du moment.
- Arc droit : protéines. Une bobine vaut un dixième de la cible. Le crochet blanc en haut veut dire « cible atteinte ».
- Socle : 19 segments, un par muscle. La longueur allumée est la part du corps allumée cette semaine.
- Cadran de niveau : 40 traits, un quarantième du niveau chacun.
- Compte à rebours : 30 traits, un dixième de seconde chacun.
- Points de la semaine : rond plein, séance prévue et faite; carré, sport; losange gris, activité en plus, hors du compte.
- Chronologie de séance : un point par série. Seuls l'exercice en cours et le suivant portent leur nom.
- Énergie et protéines dans Progrès : une barre par jour sur 4 semaines, une par semaine au-delà. La bande grise va de 95 à 105 % de la cible.
- Ruban de record : un trait par unité de poids, ou cinq si l'écart est grand. L'or est le poids gagné.

- Colonnes de macros : une graduation vaut un dixième de la cible, la colonne pleine 125 %. Plein : noté. Hachuré : en train d'être entré. La ligne blanche est la cible, à la même hauteur pour les cinq.
- Macros dans le temps : plein, journée complète; contour en tirets, journée incomplète, hors de la moyenne. À 12 semaines, une barre par semaine.
- Courbe de poids : ligne nette, tendance des 7 derniers jours; petits points, pesées; tireté, objectif. Un ancien objectif reste en tireté pâle pour le passé.

## Graphiques en direct : `js/vues.js`
`new Macros(hote, { petit, id, jour })`, puis `maj({ tot, plus, cible })` à chaque chiffre et `fondre()` à l'enregistrement. Rien n'est reconstruit : seuls des textes et des transformations changent. Chaque mise à jour envoie l'événement `macros` depuis `.mv`, avec ces trois tableaux dans `detail`, plus `av`, l'état d'avant pour la même journée (`null` sinon); `col[i]` donne les éléments d'une colonne. `id` garde la dernière hauteur quand l'écran est redessiné. `new CourbePoids(hote, lire)` puis `donner(o)`; `neuf: true` joue la chute du point et l'allongement de la ligne (1,15 s).

## Repas venus d'ailleurs
`js/lecture.js` lit texte, CSV et JSON. Un nombre n'est pris que s'il est rattaché à un nutriment nommé; le reste demeure vide. Rien ne s'enregistre avant l'écran « Vérifie avant d'ajouter ». Champs d'une entrée : `tot` portion entière, `kc` énergie calculée, `est` estimation, `ph` photo, `ac` à compléter. Les styles sont dans `css/suivi.css`.

## Recettes : `js/ecrans/recettes.js`, `css/recettes.css`
La fiche se lit debout, à un mètre, les mains prises. Étapes en 19 px, numéros de 30 px, une étape entière se touche pour la cocher et pâlit. Trois raccourcis restent en haut : « Ta portion », « Ingrédients », « Étapes ». L'écran du téléphone reste allumé tant que la fiche est ouverte, si l'appareil le permet, et la fiche l'écrit. Grammes à gauche, alignés à droite; mesure de cuisine en gris dessous. Le bouton du bas ajoute la portion choisie. Aucune photo : on n'en a pas de vraies.
- `ouvrirRecette(id, { r, d, part })` ajoute; `{ entree }` change une entrée. Une entrée : `f: 'rec:<id>'`, `tot: 1`, `g: 100` pour une portion, `p` les macros d'une portion. `enPortions(g)` écrit la quantité. Un repas modèle ou favori marque ses entrées avec `m`, pour faire tourner les idées.
- `.etat-al` : « Cru » et « Sec » en blanc plein, « Cuit » en gris. Lu dans le nom officiel par `etatAliment()`.
- `.ajust` : état de l'ajustement automatique. Carré bleu plein : actif. Carré vide et cadre : arrêté, avec le bouton pour relancer.

## Quantité, version et pour cent
- `js/unites.js` : règles pures (`UNITES`, `densite`, `parUnite`, `ecrireQte`). `js/ecrans/quantite.js` : la seule brique de saisie d'une quantité. `new Quantite({ id, n, por, g, u, q })`, `html()`, `brancher(el, surMaj)`, `toucher(bouton)`; `demanderQuantite()` en fait une petite feuille. Ne pas redemander un poids d'aliment avec `demander()`.
- Une entrée : `g` en grammes, puis `u` et `q` si l'unité n'est pas le gramme. `reglages.unites` et `reglages.densites` (grammes par ml) sont rangés par aliment d'origine.
- `aliment(id)`, `prefere(id)` et `version(id)` sont dans `js/app.js`. Une version : `id: 'ver:<origine>'`, `de: '<origine>'`; `completerAliment()` lui rend les portions et les noms de l'original.
- `.etat-al.toi` : « Ma version », en contour blanc.
- Éditeur de valeurs : la même saisie que « Macros », avec `base`, le poids de la portion. Passer de la portion à 100 g convertit; changer le poids garde les chiffres.
- `pourcent(total, cible)` dans `js/vues.js`. Colonnes : « 83 → 96 % », départ en gris, arrivée en gras. La flèche et le gras portent le sens, pas la couleur. À grande police, les deux chiffres passent sur deux lignes.
- La feuille de portion montre tout le pavé au-dessus du bouton, même à 360 × 780. Une ligne de plus se paie en hauteur de touches, jamais sous 44 px.

## Composants et états
- `.b` action principale, `.b2` secondaire, `.lien` tertiaire. États : pressé (voir « Réaction au doigt »), focus (cadre intérieur), désactivé (gris, sans biseau clair), chargement (barre qui balaie).
- `.ib` icône seule, 48 px. Icônes : grille de 24, trait de 1,5, bouts droits.
- `.puce` choix parmi plusieurs, `.onglets` vues d'un même sujet, `.bascule` oui ou non.
- `.ligne` rangée de liste, `.ligne-champ` valeur à saisir au pavé.
- Feuilles : montent du bas, se ferment en tirant, avec Échap ou le bouton Retour d'Android. `js/pile.js` est le seul endroit qui touche à l'historique du navigateur : une entrée par couche ouverte. Ne jamais appeler `history` ailleurs.
- Écrire d'abord, fermer ensuite. Une feuille qui ajoute quelque chose passe par `unefois()`; une action de `ACT` rend sa promesse, et la garde de `main.js` fait le reste.
- Un réglage qui dépend de l'ancien (une liste) s'écrit avec une fonction : `ecrireProfil((p) => …)`, `ecrireReglages((r) => …)`.
- `.avis` : il se fait une place, il ne couvre jamais un titre ni une action. Feuille : sous le titre. Séance : à la place de la ligne de force estimée, ou sous le corps au repos. Accueil : à la place des tendances. Ailleurs : en haut, et la page descend. Il attend la fin d'une séquence plein écran et suit la personne si elle change d'écran. `.avis.err` dure 6 secondes.
- `.sante` : consigne après un malaise ou un arrêt. Elle est seule avec son numéro d'appel : ni points, ni médaille, ni animation (`gagner(f, { sobre: true })`).
- `.barre-action` : collée au bas de l'écran, mais dans le flux (`position: sticky`). Rien n'est `fixed` dans un `.ecran` : il glisse.
- `fondre()` : tout contenu remplacé passe par un fondu croisé. Rien n'apparaît en une image.
- Consigne de la série (`.geste`) : centrée au-dessus des réglages, sur deux lignes toujours réservées. Le corps cède la place, jamais le bouton principal. Le losange blanc (`.sens`) veut dire : consigne pour une articulation sensible. À côté du corps, `.m-nom` est un petit tableau : approche (première série), dernière fois, visé, en réserve.
- Séance : cinq outils sous le bouton principal. « Malaise » ouvre l'arrêt en deux touches.
- Vide, attente et erreur : `.rien`, `attente()`, `.erreur`. Chaque message dit quoi faire.

## Mouvement
`js/fx.js` : ressorts interruptibles (RAIDE, NET, AMPLE). Les écrans sont rangés côte à côte dans l'ordre de la barre du bas et glissent dans ce sens; changer d'avis repart de la position à l'écran. La séance monte par-dessus tout.

**Règle de l'impact.** Une montée, puis un seul instant où l'onde, la couleur, le son, la vibration et le mot tombent ensemble. Dans le code, cet instant est un rappel (`impact`), jamais un délai choisi à l'oreille.

| Moment | Montée | Impact | Suite |
|---|---|---|---|
| Série faite | aucune | tout de suite : point, son, vibration, onde courte depuis le muscle | cercle de repos en 420 ms, sans rien bloquer |
| Meilleure série à cette charge | 160 ms | muscles en or, deux notes, chiffre à côté du corps | 1,7 s, « Passer » reste disponible |
| Muscle allumé | 560 ms, l'énergie parcourt le muscle | onde sur tout le corps, accord, nom du muscle | la caméra recule après 2,3 s |
| Record de force | le ruban monte vers la marque | à l'image du dépassement | 2,4 s, on peut passer |
| Niveau | le cadran se remplit | les 40 traits se détachent et passent autour de toi | le cadran repart à la vraie part |
| Corps complet | un arc bleu par muscle, puis tout le corps s'éveille | l'or monte des pieds à la tête en 450 ms | le corps finit son tour, puis reste en or jusqu'à dimanche soir |

Deux records, jamais confondus : `pr: true` pour la force estimée (scène plein écran, une fois par exercice), `pr: 'reps'` pour plus de répétitions que jamais à la même charge. Ensuite, dans le même exercice : point doré et vibration seulement.

Mouvement réduit (`html.calme`) : rien ne se déplace, tout se fond en 180 à 320 ms. Le corps est immobile, sa lumière change en douceur.

## Corps : API de `js/corps.js`
Un remplaçant doit garder : `ZONES`, `charger()`, `new Corps(canvas, { h, y, x, tournable, surTouche, dpr, auto })`, `chargement` (promesse), `pret`, `panne`, `gl`, `lumiere(L, anime)`, `viser(ids)`, `choisir(id)`, `acquerir(L, ids, ms, impact, force)`, `cadrer({ x, y, h })`, `tourner(dos)`, `dos`, `surTour`, `demarrer(ms, mi)`, `finir`, `image(L, dos, l, h)`, `rendre()`, `detruire()`. Aussi : `choquer(ids, force, ms, portee)` (onde seule), `dorer(0 ou 1, ms)` (tout le corps), `dorerZones(ids)` (un record), `lumiere(L, anime, monte)` (écart en ms des pieds à la tête, négatif dans l'autre sens). La scène « corps complet » écrit aussi `t`, `or`, `tours`, `main` et `vue.h.v`. Repère : mètres, milieu du corps à y = 0, taille 1,72.

Ajouts de l'intégration : `front(i, dose)` et `part(i, u)`. La surface éclairée d'un muscle vaut sa dose, à 3 points près. Une seule vue active : l'accueil se cache pendant une séance ou une séquence, et chaque écran libère la sienne en partant.

Coût : l'énergie n'est calculée que là où il y en a, le balayage du démarrage a son propre programme, le reflet disparaît quand le corps est éteint, le halo se limite à la colonne du corps. La densité descend si le téléphone peine et remonte après 600 images fluides; une remontée ratée double l'attente. En séance, le canevas garde sa taille : seule la caméra bouge. Une surface posée sur le corps ne doit pas être tout à fait opaque (`.tole`), sinon le navigateur peut mal recadrer le canevas.

## Bande de la semaine
Sept colonnes : la séance en haut, les glucides en barre et en grammes. Orange : gym ou sport. Gris : repos. Elle sert au démarrage, dans Séances et dans la fiche d'une journée. Sur l'accueil, rond = gym, carré = sport, losange gris = activité en plus, trait = repos.

## Données et règles
- `data/` : produit par `node tools/build-foods.mjs FCEN.json data/foods.json`, puis `node tools/build-savoir.mjs DOSSIER_ENTRAINEMENT DOSSIER_NUTRITION`. Ne pas modifier à la main. Corrections, ajouts et synonymes des aliments : `tools/corrections.mjs`. Recettes : `tools/recettes.mjs`; les macros sont calculées. Les deux constructions les reprennent, et s'arrêtent si la source a changé. `programmes.json` : une ligne par exercice, colonnes nommées dans `colonnes`.
- `js/entrainement.js`, `nutrition.js`, `motivation.js`, `coach.js` : règles pures. `js/gestes.js` : effet des boutons. `js/store.js` : état et liens. `js/sauvegarde.js` : contrôle des fichiers restaurés.
- `gardes(seances, D, jour)` dans `js/entrainement.js` : les articulations à ménager, lues dans le journal. `GARDE` tient les nombres. `prescrire` rend `gardes` (la raison à écrire), et chaque exercice touché porte `garde`. Tests : `tests/articulation.test.mjs`.
- `node tests/voir-simulation.mjs` montre 12 semaines pour huit personnes fictives. `tests/ecrans.mjs` : parcours dans un navigateur, à deux tailles de téléphone (Playwright requis, non livré).
- Le « 1 » a deux largeurs : proportionnelle partout, fixe seulement où un chiffre change sur place (chronos, charge, pavé). Voir `font-variant-numeric` et `tools/ajouter-un.py`.

## Copie dans Google Drive : `js/drive.js`, `js/ecrans/drive.js`, `css/drive.css`
- `js/drive.js` n'a aucun écran : `charger()` (script de Google), `jeton()`, `annuler()`, `relier()`, `adopter()`, `copier(faire, suivi)`, `lister()`, `lire(f)`, `delier()`. Chaque erreur est un `ErrDrive` avec un code; la phrase est dans `MOTS`. Le texte de Google et le jeton ne passent jamais dans un message.
- **Fenêtre.** `requestAccessToken` doit partir dans le geste. Un bouton « Google » n'est donc actif qu'une fois le script chargé : à l'ouverture de « Relier », de Réglages si déjà relié, au premier toucher d'une séance et à l'ouverture de Sport ou Cardio. Jamais au démarrage. Un toucher pendant l'attente rouvre la fenêtre, « Annuler » rend la main, abandon après 2 minutes. Chaque fenêtre a son numéro (`tour`) : la réponse d'une fenêtre remplacée ou annulée ne fait rien.
- **Compte.** Après chaque nouveau jeton, l'adresse est lue avant toute autre demande. Autre compte ou adresse illisible : rien ne part.
- **Remplacer un fichier.** `manquants(drive, téléphone)` compare les identifiants de chaque lot. Au plus 5 éléments perdus, et au plus un cinquième du fichier, pour toute la vie du fichier (`ote`), aucune séance; sinon un nouveau fichier. `apresRestauration()` force un nouveau fichier. Les identifiants de la dernière copie sont dans `ergol.drive.ids`; si l'empreinte du fichier a changé, il est relu.
- **État de ce téléphone** : `localStorage`, clé `ergol.drive`. Il n'entre ni dans `exporter`, ni dans la restauration, ni dans la base. `dues` : séances pas encore copiées. `perdu` : la dernière copie n'est plus dans Drive, ou a changé.
- Un fichier de Drive porte sa semaine, son appareil et ses comptes dans `appProperties` : la liste se lit sans télécharger. Le dossier et les fichiers sont reconnus par ces marques, même renommés. L'ordre suit l'horloge de Drive, pas celle du téléphone.
- `.dr` état de la copie : nuage, en route ou jamais faite; crochet bleu, copie récente et complète; info, plus de 7 jours, séance pas encore copiée ou copie disparue. Une erreur reste écrite sous l'état jusqu'à la prochaine réussite.
- Une copie de Drive et un fichier passent par le même `proposer()` de `reglages.js`.
- `node tests/mutations-drive.mjs` retire chaque protection une à une et vérifie qu'un test échoue. À relancer après un changement dans `js/drive.js`.
- `tests/faux-google.mjs` imite Drive pour `tests/drive.test.mjs`, `tests/drive-ecran.test.mjs` et le parcours `drive`. Il ne prouve rien sur le vrai Google.

## Réaction au doigt : `js/vivant.js` et `css/vivant.css`
Règle : la réponse part au contact (`pointerdown`), dans la première image, et déborde du pouce. L'action, elle, n'attend jamais une animation.

- **Matière au repos.** Une lampe au-dessus de l'écran. Ce qui se touche est en relief, ce qui se règle est en creux, ce qui se lit est à plat. Le coin coupé du bouton principal est orange : c'est lui qui s'allume.
- **Contact.** Le bouton s'enfonce et bascule vers le point touché, la lumière entre sous le doigt, deux têtes lumineuses font le tour du contour. **Relâchement** : le contour s'élargit et s'efface, des éclats sortent par le haut, le bouton dépasse sa place puis revient (430 ms). Orange pour l'action principale, blanc pour le reste, bleu pour ce qui s'ajoute, or pour le record.
- **Choix.** La lumière glisse de l'ancien au nouveau. **Valeurs** : rouleau à crans (toucher, maintenir ou glisser, 14 px par cran), chiffre qui tombe, valeur qui vole vers le muscle travaillé ou la colonne Énergie. Un seul affichage en direct par écran, le graphique à cinq colonnes : `vivant.js` écoute son événement `macros` et y pose ses effets. Une pesée qui touche la courbe envoie `posee`.
- **Santé, malaise, suppression** : enfoncement et lumière, jamais d'éclats.
- **Son et vibration.** Une seule table, en haut de `vivant.js`. Aucune vibration sous 14 ms. Les éléments qui défilent sonnent au toucher confirmé, pour ne pas vibrer pendant un défilement.
- **Pavé.** Il agit au contact, comme un clavier. Le `click` qui suit est ignoré.
- **Mouvement réduit.** Rien ne bouge; lumière, contour, couleur, son et vibration restent. Si c'est le téléphone qui le demande, un avis le dit une seule fois (`mvtDit`) et propose « Mouvement complet ».
- **Coût.** Un canevas de 340 px de haut, partagé et caché au repos; une seule boucle, arrêtée dès que plus rien ne bouge.
- `js/morphe.js` : `f.maj()` et `app.maj()` modifient l'écran sur place au lieu de le reconstruire. Conséquence : poser les écouteurs sur `f.el`, jamais sur un bouton après `maj()`, sinon ils s'additionnent. Un objet attaché à un hôte qui reste (graphique, observateur) se libère avec `detruire()` avant d'en créer un autre. Dans un bouton, chercher `$('b', bouton)` et non `firstElementChild` : pendant un toucher, le premier enfant est la lueur.
- Un nouveau bouton réagit tout seul. Pour lui donner une matière, ajouter une ligne à `MAT`.
