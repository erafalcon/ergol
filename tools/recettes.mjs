// Les 12 recettes d'Ergol. Lu par build-savoir.mjs, qui calcule les macros avec foods.json et écrit data/recettes.json.
// Ingrédients : code du FCÉN, grammes pour le plat complet, mesure de cuisine, nom. Viandes crues, riz, pâtes et lentilles secs, sauf indication.
const FROID = 'Au frigo dans les 2 heures, en contenants peu profonds.', CHAUD = 'Réchauffe jusqu’à 74 °C au centre.';
export const SECURITE = { texte: 'Porc et viande hachée à 71 °C, morceaux de volaille à 74 °C, poisson à 70 °C, restes réchauffés à 74 °C. Au frigo dans les 2 heures, en contenants peu profonds.', sources: [
  ['Santé Canada, températures de cuisson sécuritaires', 'https://www.canada.ca/fr/sante-canada/services/conseils-generaux-salubrite/temperatures-securitaires-cuisson-interne.html'],
  ['Santé Canada, affiche « La force du nombre »', 'https://www.canada.ca/fr/services/sante/publications/aliments-et-nutrition/infographie-temperatures-securitaires-interne.html'],
  ['Santé Canada, salubrité des restes', 'https://www.canada.ca/fr/sante-canada/services/conseils-generaux-salubrite/conseils-salubrite-restes-alimentaires.html'],
  ['Santé Canada, guide de rédaction de recettes : restes à 74 °C', 'https://www.canada.ca/en/services/health/food-safety/education/safe-recipe-style-guide.html'],
] };
export const RECETTES = [
  {
    id: 'burrito_dejeuner', nom: 'Burritos-déjeuner à congeler', r: 'dej', portions: 6, part: '1 burrito', min: 35, actif: 30, quand: 'Pour les matins pressés', tags: ['vege', 'riche_en_proteines', 'riche_en_fibres'], allergenes: ['ble', 'lait', 'oeufs'],
    ingredients: [
      [7258, 360, '6 grandes', 'tortillas de blé entier'], [125, 416, '8 gros', 'œufs'], [126, 250, '250 ml', 'blancs d’œufs en carton'], [3377, 275, '375 ml, 1 ½ tasse', 'haricots noirs en conserve, rincés'], [7735, 150, '310 ml, 1 ¼ tasse', 'cheddar fort râpé'], [2484, 160, '1 gros', 'poivron rouge, en dés'],
      [2401, 110, '1 moyen', 'oignon, en dés'], [1025, 135, '125 ml, ½ tasse', 'salsa épaisse'], [451, 9, '10 ml, 2 c. à thé', 'huile de canola'], [182, 4, '10 ml, 2 c. à thé', 'cumin'], [196, 4, '10 ml, 2 c. à thé', 'paprika fumé'], [214, 3, '2 ml, ½ c. à thé', 'sel'],
    ],
    etapes: [
      'Dore l’oignon, le poivron, le cumin et le paprika dans l’huile, 6 minutes à feu vif.', 'Ajoute les haricots et la salsa. Cuis jusqu’à ce que ce soit sec, puis réserve.', 'Bats les œufs, les blancs et le sel. Cuis à feu doux. Arrête quand c’est pris, mais encore brillant : la cuisson finit au réchauffage.', 'Étale tout sur une plaque et laisse refroidir 10 minutes.',
      'Garnis les tortillas, ajoute le fromage et roule serré. Emballe un par un et congèle.', 'Le matin : dans un essuie-tout humide, 2 à 3 minutes au micro-ondes, jusqu’à 74 °C au centre. Puis 2 minutes dans une poêle sèche.',
    ],
    truc: 'Réduis la salsa à sec : la tortilla ne détrempe pas. Le passage à la poêle rend l’extérieur croustillant.', conservation: `${FROID} Frigo 3 jours, congélateur 2 mois. Ne les mange pas sans les réchauffer à 74 °C.`,
  },
  {
    id: 'crepes_cottage', nom: 'Crêpes cottage et avoine, bleuets chauds', r: 'dej', portions: 2, part: '4 petites crêpes, avec bleuets et yogourt', min: 20, actif: 20, quand: 'Pour la fin de semaine, ou 3 heures avant le sport', tags: ['vege', 'riche_en_proteines', 'riche_en_fibres', 'apres_sport'], allergenes: ['ble', 'lait', 'oeufs'],
    ingredients: [
      [107, 250, '260 ml, 1 tasse', 'cottage 1 %'], [125, 156, '3 gros', 'œufs'], [1464, 90, '250 ml, 1 tasse', 'flocons d’avoine'], [216, 4, '5 ml, 1 c. à thé', 'vanille'], [178, 1, '2 ml, ½ c. à thé', 'cannelle'], [4003, 5, '5 ml, 1 c. à thé', 'poudre à pâte'],
      [118, 8, '8 ml, 1 ½ c. à thé', 'beurre'], [6659, 160, '270 ml', 'bleuets sauvages congelés'], [4326, 40, '30 ml, 2 c. à soupe', 'sirop d’érable'], [7469, 120, '120 ml, ½ tasse', 'yogourt grec 2 %'],
    ],
    etapes: ['Passe au mélangeur le cottage, les œufs, l’avoine, la vanille, la cannelle et la poudre à pâte.', 'Laisse reposer 5 minutes.', 'Cuis 8 petites crêpes dans le beurre, à feu moyen-doux, 2 à 3 minutes par côté.', 'Pendant ce temps, chauffe les bleuets avec le sirop jusqu’à ce qu’ils éclatent.', 'Sers avec les bleuets chauds et le yogourt froid.'],
    truc: 'Le repos de 5 minutes : l’avoine boit le liquide et la crêpe gonfle au lieu de s’étaler.', conservation: 'Crêpes cuites : frigo 3 jours, congélateur 2 mois. Réchauffe-les au grille-pain.',
  },
  {
    id: 'bol_shawarma', nom: 'Bol de poulet façon shawarma', r: 'din', portions: 4, min: 40, actif: 25, quand: 'Pour les lunchs à emporter', tags: ['riche_en_proteines', 'apres_sport'], allergenes: ['lait', 'sesame'],
    ingredients: [
      [853, 700, '1 ½ lb', 'hauts de cuisse de poulet désossés, sans peau'], [422, 18, '20 ml, 4 c. à thé', 'huile d’olive'], [1589, 62, '60 ml, ¼ tasse', 'jus de citron'], [2394, 12, '4 gousses', 'ail'], [182, 6, '15 ml, 1 c. à soupe', 'cumin'], [196, 7, '15 ml, 1 c. à soupe', 'paprika fumé'],
      [181, 4, '10 ml, 2 c. à thé', 'coriandre moulue'], [211, 2, '5 ml, 1 c. à thé', 'curcuma'], [178, 1, '2 ml, ½ c. à thé', 'cannelle'], [214, 6, '5 ml, 1 c. à thé', 'sel'], [4471, 260, '330 ml, 1 1/3 tasse', 'riz basmati sec'], [2363, 300, '1', 'concombre, en dés'],
      [2460, 300, '4', 'tomates italiennes, en dés'], [2034, 200, '675 ml', 'chou rouge émincé'], [2405, 16, '60 ml, ¼ tasse', 'persil'], [7469, 300, '300 ml', 'yogourt grec 2 %'], [2598, 28, '30 ml, 2 c. à soupe', 'tahini'],
    ],
    etapes: ['Mélange le poulet, l’huile, la moitié du citron, 3 gousses d’ail hachées, les épices et le sel. 10 minutes suffisent, une nuit au frigo est encore mieux.', 'Chauffe le four à 220 °C (425 °F). Cuis le riz.', 'Étale le poulet sur une plaque. Cuis environ 20 minutes, jusqu’à 74 °C au centre.', 'Finis 3 minutes sous le gril, puis tranche.', 'Sauce : yogourt, tahini, reste du citron, 1 gousse râpée, une pincée de sel et un peu d’eau.', 'Monte les bols. Pour les lunchs, garde les légumes et la sauce à part.'],
    truc: 'Le gril à la fin : les bords noircis donnent le goût du comptoir libanais.', conservation: `${FROID} Frigo 3 jours. Le poulet et le riz se congèlent 2 mois, pas les crudités. ${CHAUD}`,
  },
  {
    id: 'salade_pates_thon', nom: 'Salade de pâtes au thon, feta et citron', r: 'din', portions: 3, min: 20, actif: 20, quand: 'Pour un lunch froid, sans micro-ondes', tags: ['riche_en_proteines', 'riche_en_fibres', 'apres_sport'], allergenes: ['ble', 'lait', 'moutarde', 'poisson'],
    ingredients: [
      [4516, 210, '525 ml, 2 tasses', 'penne de blé entier secs'], [3081, 360, '3 conserves', 'thon pâle dans l’eau, égoutté'], [108, 75, '120 ml, ½ tasse', 'feta émiettée'], [2484, 160, '1 gros', 'poivron rouge, en dés'], [2363, 200, '2/3', 'concombre, en dés'], [2460, 200, '12', 'tomates cerises'], [2401, 40, '¼', 'oignon rouge, en petits dés'],
      [4890, 17, '30 ml, 2 c. à soupe', 'câpres'], [422, 23, '25 ml, 5 c. à thé', 'huile d’olive'], [1589, 46, '45 ml, 3 c. à soupe', 'jus de citron'], [1592, 4, '1 citron', 'zeste de citron'], [1135, 10, '10 ml, 2 c. à thé', 'moutarde de Dijon'], [2405, 16, '60 ml, ¼ tasse', 'persil'],
    ],
    etapes: ['Cuis les pâtes, rince-les à l’eau froide et égoutte-les bien.', 'Fais tremper l’oignon 5 minutes dans le citron.', 'Ajoute l’huile, le zeste et la moutarde, puis fouette. Poivre beaucoup, sale peu : la feta et les câpres sont salées.', 'Mélange d’abord les pâtes et la vinaigrette, puis tout le reste.'],
    truc: 'L’oignon trempé dans le citron perd son piquant. Le zeste fait tout le parfum.', conservation: 'Au frigo tout de suite, jusqu’à 3 jours. Dans la boîte à lunch, mets un sachet réfrigérant.',
  },
  {
    id: 'cari_poulet_lentilles', nom: 'Cari de poulet, lentilles et coco', r: 'din', portions: 6, min: 45, actif: 20, quand: 'Pour les lunchs à réchauffer', tags: ['riche_en_proteines', 'riche_en_fibres', 'apres_sport'], allergenes: [], peut: ['moutarde'], attention: 'Certaines poudres de cari contiennent de la moutarde. Lis l’étiquette.',
    ingredients: [
      [853, 800, '1 ¾ lb', 'hauts de cuisse de poulet désossés, en cubes'], [4869, 240, '300 ml, 1 ¼ tasse', 'lentilles roses sèches'], [2565, 300, '315 ml, 1 ¼ tasse', 'lait de coco en conserve'], [4736, 796, '1 conserve', 'tomates broyées'], [2401, 220, '2', 'oignons, en dés'], [2394, 15, '5 gousses', 'ail'], [2091, 24, '60 ml, ¼ tasse', 'gingembre haché'],
      [183, 18, '45 ml, 3 c. à soupe', 'poudre de cari'], [451, 14, '15 ml, 1 c. à soupe', 'huile de canola'], [214, 9, '7 ml, 1 ½ c. à thé', 'sel'], [2213, 300, '2 sacs', 'bébés épinards'], [1595, 31, '30 ml, 2 c. à soupe', 'jus de lime'], [4471, 330, '420 ml, 1 2/3 tasse', 'riz basmati sec'],
    ],
    etapes: ['Dore les oignons dans l’huile, 8 minutes.', 'Ajoute l’ail, le gingembre et le cari. Remue 1 minute, jusqu’à ce que ça sente fort.', 'Ajoute le poulet, les lentilles rincées, les tomates, le coco, le sel et 750 ml (3 tasses) d’eau.', 'Laisse mijoter 25 minutes en remuant souvent. Le poulet doit atteindre 74 °C.', 'Pendant ce temps, cuis le riz.', 'Hors du feu, ajoute les épinards et la lime. Goûte et ajuste le sel.'],
    truc: 'Le cari rôti une minute dans le gras, et la lime seulement à la fin.', conservation: `${FROID} Frigo 3 jours, congélateur 3 mois, en portions avec le riz. ${CHAUD}`,
  },
  {
    id: 'boeuf_coreen', nom: 'Bol de bœuf coréen, concombre vinaigré', r: 'din', portions: 4, min: 25, actif: 25, quand: 'Pour un souper après le gym', tags: ['riche_en_proteines', 'apres_sport'], allergenes: ['ble', 'sesame', 'soya'],
    ingredients: [
      [4996, 600, '1 1/3 lb', 'bœuf haché extra-maigre'], [3416, 64, '60 ml, ¼ tasse', 'sauce soya réduite en sodium'], [4317, 24, '25 ml, 5 c. à thé', 'cassonade'], [2394, 15, '5 gousses', 'ail, râpé'], [2091, 12, '30 ml, 2 c. à soupe', 'gingembre râpé'], [7593, 20, '15 ml, 1 c. à soupe', 'sriracha'], [424, 9, '10 ml, 2 c. à thé', 'huile de sésame grillé'],
      [4471, 280, '360 ml, 1 ½ tasse', 'riz sec'], [2363, 300, '1', 'concombre, en tranches fines'], [13, 45, '45 ml, 3 c. à soupe', 'vinaigre de riz ou de cidre'], [2380, 200, '4 petites', 'carottes, râpées'], [6218, 200, '305 ml, 1 ¼ tasse', 'edamames écossés congelés'], [2144, 40, '6', 'oignons verts'], [2521, 10, '15 ml, 1 c. à soupe', 'graines de sésame rôties'], [214, 2, '1 ml, ¼ c. à thé', 'sel'],
    ],
    etapes: ['Cuis le riz. Mélange le concombre, le vinaigre et le sel, puis laisse mariner.', 'Étale le bœuf dans une grande poêle très chaude. N’y touche pas pendant 3 minutes, puis défais-le.', 'Cuis-le jusqu’à 71 °C. Ajoute l’ail et le gingembre, 1 minute.', 'Ajoute la sauce soya, la cassonade et la sriracha. Laisse réduire jusqu’à ce que ça colle à la viande.', 'Hors du feu, ajoute l’huile de sésame. Réchauffe les edamames.', 'Sers sur le riz avec le concombre, les carottes, les edamames, les oignons verts et le sésame.'],
    truc: 'Trois minutes sans remuer : la viande brunit au lieu de bouillir. L’huile de sésame hors du feu garde son parfum.', conservation: `${FROID} Viande et riz : frigo 3 jours, congélateur 3 mois. Concombre : le jour même ou le lendemain. ${CHAUD}`,
  },
  {
    id: 'saumon_erable', nom: 'Saumon érable et moutarde, patates et asperges', r: 'din', portions: 2, min: 40, actif: 10, quand: 'Pour un souper de semaine au four', tags: ['riche_en_proteines', 'riche_en_fibres', 'apres_sport'], allergenes: ['ble', 'moutarde', 'poisson', 'soya'],
    ingredients: [
      [3182, 300, '2 pavés', 'saumon'], [2505, 500, '12 à 15', 'patates grelots, coupées en deux'], [1990, 300, '1 botte', 'asperges, ou brocoli en hiver'], [422, 9, '10 ml, 2 c. à thé', 'huile d’olive'], [4326, 20, '15 ml, 1 c. à soupe', 'sirop d’érable'], [1135, 16, '15 ml, 1 c. à soupe', 'moutarde de Dijon'], [3416, 11, '10 ml, 2 c. à thé', 'sauce soya réduite en sodium'], [2394, 3, '1 gousse', 'ail, râpé'], [1589, 15, '15 ml, 1 c. à soupe', 'jus de citron'], [214, 2, '1 ml, ¼ c. à thé', 'sel'],
    ],
    etapes: ['Chauffe le four à 220 °C (425 °F). Sors deux plaques.', 'Sur la première, mets les patates, l’huile et le sel, côté coupé en dessous. Cuis 20 minutes.', 'Mélange l’érable, la moutarde, la sauce soya et l’ail. Badigeonne le saumon.', 'Mets le saumon et les asperges sur la deuxième plaque, sans les tasser.', 'Cuis les deux plaques 10 à 12 minutes, jusqu’à 70 °C au centre du saumon.', 'Arrose de citron et sers.'],
    truc: 'Deux plaques plutôt qu’une : tassé, rien ne dore. Laisse les patates côté coupé sur la plaque, sans les tourner.', conservation: 'Meilleur le jour même. Restes au frigo dans les 2 heures, à manger froids en salade dans les 2 jours.',
  },
  {
    id: 'pates_rosees_poulet', nom: 'Pâtes rosées au poulet et poivrons rôtis', r: 'din', portions: 3, min: 25, actif: 25, quand: 'Pour la veille ou le midi d’un match', tags: ['riche_en_proteines', 'apres_sport'], allergenes: ['ble', 'lait'],
    ingredients: [
      [4515, 270, '675 ml, 2 ¾ tasses', 'penne secs'], [841, 420, '2 petites', 'poitrines de poulet, en lanières'], [107, 250, '260 ml, 1 tasse', 'cottage 1 %'], [6484, 300, '1 pot', 'poivrons rouges rôtis, égouttés'], [6579, 35, '30 ml, 2 c. à soupe', 'pâte de tomate'], [2394, 9, '3 gousses', 'ail, haché'], [40, 30, '90 ml, 6 c. à soupe', 'parmesan râpé'], [422, 14, '15 ml, 1 c. à soupe', 'huile d’olive'], [2213, 120, '4 tasses', 'bébés épinards'], [196, 2, '5 ml, 1 c. à thé', 'paprika fumé'], [214, 3, '2 ml, ½ c. à thé', 'sel'],
    ],
    etapes: ['Cuis les pâtes. Garde 250 ml (1 tasse) d’eau de cuisson.', 'Passe au mélangeur le cottage, les poivrons, la pâte de tomate et le parmesan, jusqu’à ce que ce soit lisse.', 'Dore le poulet, le sel et le paprika dans l’huile, 6 à 7 minutes, jusqu’à 74 °C. Ajoute l’ail, 1 minute.', 'Baisse à feu doux. Ajoute la sauce, les pâtes, les épinards et assez d’eau de cuisson pour napper. Ne fais pas bouillir.'],
    truc: 'L’eau des pâtes lie la sauce. À feu doux, le cottage reste crémeux et ne tourne pas en grains.', conservation: `${FROID} Frigo 3 jours. Réchauffe doucement avec un peu d’eau, jusqu’à 74 °C au centre. Ne se congèle pas bien.`,
  },
  {
    id: 'tacos_porc_ananas', nom: 'Tacos de porc, ananas grillé et chou', r: 'din', portions: 3, part: '3 tacos', min: 30, actif: 30, quand: 'Pour le vendredi soir', tags: ['riche_en_proteines', 'riche_en_fibres', 'apres_sport'], allergenes: ['lait'],
    ingredients: [
      [1931, 480, '1', 'filet de porc, en petits dés'], [177, 8, '15 ml, 1 c. à soupe', 'assaisonnement au chili'], [182, 4, '10 ml, 2 c. à thé', 'cumin'], [2394, 6, '2 gousses', 'ail, râpé'], [451, 9, '10 ml, 2 c. à thé', 'huile de canola'], [4048, 225, '9 de 15 cm', 'tortillas de maïs'], [1734, 250, '360 ml, 1 ½ tasse', 'ananas, en dés'], [2034, 200, '675 ml', 'chou rouge émincé'],
      [3377, 270, '370 ml, 1 ½ tasse', 'haricots noirs en conserve, rincés'], [1511, 100, '½', 'avocat'], [7469, 100, '100 ml', 'yogourt grec 2 %'], [1595, 46, '45 ml, 3 c. à soupe', 'jus de lime'], [2067, 16, '½ botte', 'coriandre fraîche'], [214, 3, '2 ml, ½ c. à thé', 'sel'],
    ],
    etapes: ['Mélange le porc, le chili, le cumin, l’ail, l’huile et la moitié du sel.', 'Grille l’ananas à sec dans une poêle très chaude, 3 minutes. Réserve.', 'Dans la même poêle, saisis le porc 5 à 6 minutes, jusqu’à 71 °C au centre des plus gros morceaux.', 'Masse le chou avec le reste du sel et la moitié de la lime.', 'Écrase l’avocat avec le yogourt et le reste de la lime.', 'Réchauffe les haricots, puis les tortillas 20 secondes à sec. Mets tout sur la table.'],
    truc: 'L’ananas grillé à sec caramélise : sucré, acide et fumé dans la même bouchée.', conservation: `${FROID} Porc, haricots et chou : frigo 3 jours. ${CHAUD} Monte les tacos à la dernière minute.`,
  },
  {
    id: 'bouchees_dattes', nom: 'Bouchées dattes, avoine et cacao', r: 'col', portions: 4, part: '3 bouchées', min: 15, actif: 15, quand: 'De 60 à 90 minutes avant le gym ou le sport', tags: ['vege', 'rapide', 'avant_sport'], allergenes: ['arachides', 'ble'],
    ingredients: [[1710, 130, '18', 'dattes dénoyautées'], [1464, 90, '250 ml, 1 tasse', 'flocons d’avoine'], [6289, 24, '25 ml, 1 ½ c. à soupe', 'beurre d’arachide naturel'], [4294, 50, '35 ml, 7 c. à thé', 'miel'], [4223, 5, '15 ml, 1 c. à soupe', 'cacao'], [214, 1, '1 grosse pincée', 'sel']],
    etapes: ['Grille l’avoine à sec dans une poêle, 4 minutes.', 'Fais tremper les dattes 5 minutes dans l’eau chaude, puis égoutte-les.', 'Passe tout au robot jusqu’à ce que ça se tienne. Ajoute 5 à 10 ml d’eau au besoin.', 'Roule 12 bouchées.'],
    truc: 'L’avoine grillée et le sel : ça goûte le biscuit, pas la barre santé.', conservation: 'Frigo 2 semaines, congélateur 3 mois.',
  },
  {
    id: 'frappe_moka', nom: 'Frappé moka-banane', r: 'col', portions: 1, part: '1 grand verre', min: 4, actif: 4, quand: 'Dans l’heure ou deux après la séance', tags: ['vege', 'rapide', 'riche_en_proteines', 'apres_sport'], allergenes: ['ble', 'lait'], peut: ['soya'],
    ingredients: [[63, 300, '290 ml', 'lait 1 %'], [7231, 30, '1 mesure', 'poudre de protéines, vanille ou chocolat'], [1704, 118, '1', 'banane mûre, congelée en morceaux'], [1464, 20, '30 ml, 2 c. à soupe', 'flocons d’avoine'], [2873, 100, '100 ml', 'café froid, décaféiné le soir'], [4223, 5, '15 ml, 1 c. à soupe', 'cacao']],
    etapes: ['Verse le lait et le café dans le mélangeur, puis ajoute le reste.', 'Mélange 45 secondes, à pleine puissance.'],
    truc: 'La banane congelée remplace la glace : épais comme un lait frappé, jamais dilué.', conservation: 'Bois-le tout de suite, ou garde-le 24 heures au frigo dans un contenant fermé. Brasse avant.',
  },
  {
    id: 'palette_braisee', nom: 'Palette de bœuf braisée, purée à l’ail', r: 'din', portions: 8, min: 255, actif: 35, quand: 'Pour recevoir : 35 minutes de travail, le four fait le reste', tags: ['riche_en_proteines', 'apres_sport'], allergenes: ['ble', 'lait', 'moutarde', 'sulfites'], peut: ['soya'], attention: 'Les sulfites viennent du vin.',
    gras: { code: 5945, texte: 'Calculé avec une viande bien dégraissée. Si tu laisses le gras, compte environ {n} kcal de plus par portion.' },
    ingredients: [
      [5946, 1800, '4 lb une fois le gras retiré. Achète-le un peu plus gros', 'rôti de palette désossé'], [214, 15, '12 ml, 2 ½ c. à thé', 'sel'], [451, 14, '15 ml, 1 c. à soupe', 'huile de canola'], [2401, 330, '3', 'oignons, en quartiers'], [2380, 700, '8 à 10', 'carottes, en gros tronçons'], [2399, 450, '2 barquettes', 'champignons'], [2394, 24, '1 bulbe', 'ail'], [6579, 70, '60 ml, ¼ tasse', 'pâte de tomate'],
      [2850, 248, '250 ml, 1 tasse', 'vin rouge'], [1078, 500, '500 ml, 2 tasses', 'bouillon de bœuf'], [210, 2, '10 ml, 2 c. à thé', 'thym séché'], [2417, 1600, '3 ½ lb', 'pommes de terre, pelées'], [63, 200, '190 ml, ¾ tasse', 'lait chaud'], [118, 40, '40 ml, 8 c. à thé', 'beurre'], [1135, 16, '15 ml, 1 c. à soupe', 'moutarde de Dijon'], [13, 15, '15 ml, 1 c. à soupe', 'vinaigre de cidre'],
    ],
    etapes: ['La veille si possible, retire le gras et sale la viande. Assèche-la bien.', 'Chauffe le four à 150 °C (300 °F). Dore la viande dans l’huile, 5 minutes par face, dans une cocotte. Réserve.', 'Dore les oignons et les champignons. Ajoute la pâte de tomate, 2 minutes. Verse le vin et laisse réduire de moitié.', 'Ajoute le bouillon, le thym, les gousses d’ail non pelées et la viande. Couvre et cuis au four 2 h 30.', 'Ajoute les carottes. Cuis encore 1 heure, jusqu’à ce que la viande se défasse à la fourchette.', 'Bous les pommes de terre. Pile-les avec le lait, le beurre et l’ail pressé hors de sa peau.', 'Dégraisse la sauce et laisse-la réduire. Ajoute la moutarde et le vinaigre, puis sers.'],
    truc: 'Le vinaigre et la moutarde à la fin réveillent une sauce qui a mijoté des heures. Encore meilleur le lendemain.', conservation: `${FROID} Frigo 3 jours, congélateur 3 mois pour la viande et la sauce. ${CHAUD}`,
  },
];
