// Corrections et ajouts d'Ergol aux aliments. Lu par build-foods.mjs, build-savoir.mjs et les tests : une reconstruction les garde.
// Aucune valeur pour 100 g du FCÉN n'est modifiée. Seules des portions fausses sont corrigées ou retirées, avec le calcul écrit à côté.
const V = (ml, g, de) => `${String(g).replace('.', ',')} g pour ${de} ml, ramené à ${ml} ml`;

/* ---------- Portions : code, portion, poids publié, poids corrigé (null : retirée), calcul ou raison, nouveau nom au besoin ----------
   Une portion est corrigée par calcul quand les autres portions du même aliment donnent la réponse. Sinon elle est retirée : il reste les grammes. */
export const PORTIONS = [
  ...[1326, 1328].map((c) => [c, '250 ml', 10.6, 105.7, V(250, 42.265, 100)]),
  [1578, '250 ml', 73.7, 174.3, V(250, 69.738, 100)],
  [2182, '125 ml', 129.2, 76.6, V(125, 153.212, 250)],
  [2205, '15 ml', 33.8, 5.1, V(15, 33.812, 100)],
  [2297, '60 ml', 8.1, 0.8, V(60, 3.4, 250)],
  [2297, '125 ml', 4.7, 1.7, V(125, 3.4, 250)],
  [2517, '125 ml', 239.9, null, 'Quatre fois trop lourd : les mêmes graines non rôties donnent 54,5 g pour 100 ml'],
  [2529, '125 ml', 64.9, 135.1, V(125, 108.1, 100)],
  [2643, '60 ml', 30.4, 60.8, V(60, 101.4, 100)],
  [2915, '125 ml', 273.7, 136.8, V(125, 109.47, 100)],
  [3255, '250 ml', 103, 206, `${V(250, 82.418, 100)}. Les autres haricots secs du FCÉN pèsent de 158 à 227 g pour 250 ml.`],
  [4878, '250 ml égoutté', 264.2, 158.5, V(250, 63.398, 100)],
  [5510, '10 ml', 92.1, 9.2, V(10, 92.1, 100)],
  [6739, '200 ml', 65.4, 130.8, V(200, 163.5, 250)],
  [7134, '100 ml', 42.3, 8.5, V(100, 10.567, 125)],
  ...[7463, 7465, 7466, 7467, 7470, 7574, 7575].map((c) => [c, '5 ml', 48, 4.8, V(5, 95.9, 100)]),
  [7568, '125 ml', 54.5, 84.5, V(125, 67.6, 100)],
  ...[7827, 7828].map((c) => [c, '100 ml', 1, 101, 'Même volume que les yogourts grecs nature 6979 et 7469 du FCÉN : 101 g pour 100 ml']),
  [7658, '20 g', 2, 20, 'Le nom de la portion donne le poids'],
  [6176, '4 g', 40, 4, 'Le nom de la portion donne le poids'],
  [6606, '04-Jan', 44.3, 44.3, '« 1/4 » changé en date par un tableur : 177 g pour 1 gros, divisé par 4', '1/4 de gros naan'],
  [3754, '06-Jan', 85, 85, '« 1/6 » changé en date par un tableur : 64 g pour 1/8, donc 85 g pour 1/6', '1/6 gâteau'],
  [2517, '60 ml', 57.6, null, 'Deux fois trop lourd : les mêmes graines non rôties donnent 54,5 g pour 100 ml'],
  [2517, '100 ml', 95.9, null, 'Deux fois trop lourd : les mêmes graines non rôties donnent 54,5 g pour 100 ml'],
  [3793, '06-Jan', 85, null, 'Date à la place d’une fraction, et aucun calcul ne redonne 85 g'],
  [3858, '8 mini gaufrettes', 1160, null, '1 160 g pour 8 mini gaufrettes : impossible, et rien pour calculer le bon poids'],
  [7664, '3 biscuits', 1180, null, '1 180 g pour 3 biscuits : impossible, et rien pour calculer le bon poids'],
  [7203, '0.5g', 50, null, 'Le nom dit 0,5 g, le poids dit 50 g'],
  [7324, '1 portion du guide alimentaire = 90g', 75, null, 'Le nom dit 90 g, le poids dit 75 g'],
  ...[['100 ml non pressé', 95.5], ['250 ml non pressé', 153.2]].map(([n, g]) => [147, n, g, null, 'Les deux volumes se contredisent']),
  ...[['15 ml', 9.6], ['60 ml', 23.8]].map(([n, g]) => [6310, n, g, null, 'Les deux volumes se contredisent']),
  ...[['100 ml', 16.1], ['125 ml', 57.6], ['250 ml', 115.2]].map(([n, g]) => [2325, n, g, null, 'Les volumes se contredisent']),
  ...[['100 ml', 24.1], ['125 ml', 59.2], ['250 ml', 118.4]].map(([n, g]) => [4108, n, g, null, 'Les volumes se contredisent']),
  [6639, '30 ml', 29.8, null, 'Poids de la crème liquide, pas de la crème fouettée'],
  ...[['100 ml', 170.8], ['125 ml', 213.5], ['250 ml', 426.9]].map(([n, g]) => [6227, n, g, null, 'Une mousse ne peut pas être plus lourde que le miel']),
  ...[['100 ml', 159.7], ['125 ml', 199.7], ['250 ml', 399.3]].map(([n, g]) => [7373, n, g, null, 'Une soupe ne peut pas être plus lourde que le miel']),
  ...[['5 ml', 8.2], ['100 ml', 163.3]].map(([n, g]) => [5457, n, g, null, 'Une poudre à boisson ne peut pas être plus lourde que le miel']),
  ...[['100 ml', 65.9], ['250 ml', 164.8]].map(([n, g]) => [4421, n, g, null, 'Volume de l’avoine en grain. Cette fiche servait aux flocons, deux fois plus légers']),
];
// Portions ajoutées : code, portion, poids, source ou calcul.
const TASSE = ['1/3 tasse = 30 g sur l’étiquette de flocons d’avoine vendus au Canada, donc 90 g pour une tasse de 250 ml. Selon la marque, le FCÉN donne de 100 à 111 g', 'https://voila.ca/products/robin-hood-large-flake-oats-1-kg/280532EA'];
export const AJOUTEES = [[1464, '125 ml', 45, ...TASSE], [1464, '250 ml', 90, ...TASSE]];

// foods : lignes au format de foods.json. S'arrête si le fichier d'origine a changé : la correction est alors à revoir.
export function corrigerPortions(foods, L = PORTIONS, plus = AJOUTEES) {
  const M = new Map(foods.map((f) => [f[0], f])), trouver = (c) => M.get(c) || (() => { throw new Error(`Aliment absent : ${c}`); })();
  for (const [c, n, avant, apres, , nom] of L) { const por = trouver(c)[9], i = por.findIndex((p) => p[0] === n && Math.abs(p[1] - avant) < 0.06); if (i < 0) throw new Error(`Portion à revoir, la source a changé : ${c} ${n} ${avant}`); if (apres == null) por.splice(i, 1); else por[i] = [nom || n, apres]; }
  for (const [c, n, g] of plus) { const por = trouver(c)[9]; if (por.some((p) => p[0] === n)) throw new Error(`Portion déjà là : ${c} ${n}`); por.push([n, g]); }
  for (const c of new Set([...L, ...plus].map((x) => x[0]))) trouver(c)[9].sort((a, b) => a[1] - b[1]);
  return foods;
}

/* ---------- Énergie contre macros : 4, 4 et 9 kcal par gramme, 0 à 4 pour les fibres, 7 pour l'alcool ---------- */
// Produits sucrés aux polyols, aux édulcorants ou faits surtout d'acide citrique : leurs « glucides » donnent environ 2,4 kcal par gramme.
export const POLYOLS = [5457, 5523, 5529, 5632, 5714, 7075];
// Écarts qui ont une explication connue.
export const EXPLIQUES = { 4002: 'levure chimique : des sels comptés comme glucides', 4003: 'levure chimique : des sels comptés comme glucides', 4004: 'levure chimique : des sels comptés comme glucides', 4223: 'cacao : facteurs d’énergie propres à cet aliment', 4224: 'cacao : facteurs d’énergie propres à cet aliment', 4493: 'son d’avoine : facteurs d’énergie propres à cet aliment', 7245: 'stevia : aucune énergie', 4232: 'gélatine à l’aspartame', 2320: 'algue : facteurs d’énergie propres à cet aliment' };
// Écarts sans explication : l'énergie publiée ne va pas avec les macros publiées. Rien n'est corrigé, parce qu'on ne sait pas quel chiffre est faux. L'app le dit.
export const DOUTEUX = [1144, 1939, 2212, 2789, 3220, 3595, 4781, 5912, 5928, 6312, 6543, 6771, 7931];
export function ecartMacros([c, , , , k, p, g, l, f, , alcool = 0]) { const fib = Math.min(g, f || 0), kg = POLYOLS.includes(c) ? 2.4 : 4, b = 4 * p + 9 * l + 7 * alcool, haut = b + 4 * g, bas = b + kg * (g - fib); return k > haut ? k - haut : k < bas ? k - bas : 0; }
export const horsNorme = (f) => Math.abs(ecartMacros(f)) > Math.max(25, 0.2 * f[4]);

/* ---------- Liste rapide ---------- */
// Une fiche prend la place d'une autre, dans la liste et dans les repas modèles. Les repas déjà notés gardent leurs chiffres.
export const REMPLACE = { 4421: { par: 1464, nom: 'Flocons d’avoine secs', syn: 'gruau, avoine, oatmeal, gros flocons' } };
// Fiches qui ne sortent plus en premier. Elles restent dans la table.
export const RETIRES = { 7229: 'Isolat à 58 % de protéines : décrit mal un isolat ordinaire', 4913: 'Tofu soyeux léger : deux fois moins d’énergie que le tofu ferme', 2246: 'Patate douce en double', 1616: 'Orange en double', 1512: 'Avocat en double', 1619: 'Jus d’orange en double' };
export const SYNONYMES = { 7231: 'isolat, whey isolate', 6979: 'skyr', 4523: 'basmati, jasmin' };
// Poids et valeurs d'avant la cuisson, puis aliments courants qui manquaient. Code, nom, portion de départ en grammes, synonymes.
export const AJOUTS = [
  [841, 'Poitrine de poulet crue, sans peau', 125, 'poulet cru, blanc de poulet'],
  [853, 'Haut de cuisse de poulet cru, sans peau', 125, 'poulet cru'],
  [4996, 'Bœuf haché extra-maigre cru', 125, 'steak haché, viande hachée'],
  [1931, 'Filet de porc cru', 125, 'filet de porc'],
  [3182, 'Saumon atlantique cru', 125, 'filet de saumon, pavé de saumon'],
  [4471, 'Riz blanc sec', 45, 'riz cru, basmati, jasmin'],
  [4515, 'Pâtes sèches', 85, 'pâtes crues, spaghetti, macaroni, penne, orzo, nouilles'],
  [4516, 'Pâtes de blé entier sèches', 85, 'pâtes crues, spaghetti, penne'],
  [4495, 'Quinoa sec', 45, 'quinoa cru, kinoa'],
  [4869, 'Lentilles roses sèches', 50, 'lentilles crues, lentilles corail, lentilles rouges'],
  [2850, 'Vin rouge', 150, 'verre de vin'],
  [2852, 'Vin blanc', 150, 'verre de vin'],
  [2926, 'Cola diète', 355, 'coke zero, pepsi diète, coke diète, liqueur diète'],
  [4063, 'Pain baguette', 50, 'baguette, ciabatta, pain croûté, pain français'],
  [4069, 'Chapelure', 30, 'panko'],
  [4736, 'Tomates broyées en conserve', 125, 'tomates en dés, canne de tomates'],
  [2436, 'Frites de restaurant', 85, 'patates frites, petite frite'],
  [6764, 'Sushi au poisson et légumes', 156, 'maki, sushis'],
  [6704, 'Café au lait', 250, 'latte, cappuccino'],
  [6981, 'Yogourt grec à la vanille 0 %', 175, 'yaourt grec vanille, skyr'],
  [1135, 'Moutarde de Dijon', 5, 'moutarde brune, moutarde forte'],
];
// Phrase montrée dans la fenêtre de portion.
export const NOTES = {
  7229: 'Fiche officielle : 58 % de protéines, moins qu’un isolat ordinaire. Scanne ton pot pour le vrai chiffre.',
  ...Object.fromEntries(DOUTEUX.map((c) => [c, 'L’énergie publiée ne concorde pas avec les macros publiées. Chiffres officiels, laissés tels quels.'])),
};
// Ce que l'app a changé, pour la page « Sources ».
export const journal = (nom) => ({
  portions: PORTIONS.map(([c, n, avant, apres, calcul, nn]) => ({ c, nom: nom(c), portion: nn || n, avant, apres, calcul })),
  ajoutees: AJOUTEES.map(([c, n, g, calcul, url]) => ({ c, nom: nom(c), portion: n, avant: null, apres: g, calcul, url })),
  retires: Object.entries(RETIRES).map(([c, r]) => ({ c: +c, nom: nom(+c), raison: r })),
  ecarts: Object.entries(EXPLIQUES).map(([c, r]) => ({ c: +c, nom: nom(+c), raison: r })),
  douteux: DOUTEUX.map((c) => ({ c, nom: nom(c) })),
});
