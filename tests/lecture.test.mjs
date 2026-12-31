// Textes réalistes venus d'autres apps, de sites et d'assistants, dont plusieurs pièges. Un champ absent doit rester null.
import test from 'node:test'; import assert from 'node:assert/strict';
import { lire, nombre, ecartEnergie, calculee, DEMANDE, MAX } from '../js/lecture.js';
const _ = null, voir = (t, o) => lire(t, o).lignes.filter((l) => !l.total).map((x) => [x.n, x.g, ...x.v]);
const CAS = {
  'format fixe demandé à l’assistant': ['Poulet grillé; 150; 248; 46,5; 0; 5,4; 0\nRiz blanc cuit; 180; 234; 4,9; 50,8; 0,5; 0,7', [['Poulet grillé', 150, 248, 46.5, 0, 5.4, 0], ['Riz blanc cuit', 180, 234, 4.9, 50.8, 0.5, 0.7]]],
  'format fixe avec politesse, en-tête et inconnu': ['Voici mon estimation :\n\nnom; grammes; kcal; protéines; glucides; lipides; fibres\nSaumon; 140; 290; 31; 0; 18; ?\nBrocoli; 90; 31; 2,5; 6; 0,3; 2,4\n\nCe sont des estimations.', [['Saumon', 140, 290, 31, 0, 18, _], ['Brocoli', 90, 31, 2.5, 6, 0.3, 2.4]]],
  'format fixe avec unités et puces': ['- Œufs brouillés; 120 g; 180 kcal; 12 g; 2 g; 13 g; 0 g', [['Œufs brouillés', 120, 180, 12, 2, 13, 0]]],
  'format fixe sans grammes : l’énergie tranche': ['Chili; 420; 32; 38; 15; 9', [['Chili', _, 420, 32, 38, 15, 9]]],
  'format fixe avec total': ['Pâtes; 250; 390; 14; 78; 2; 4\nSauce; 120; 90; 3; 12; 3; 3\nTotal; 370; 480; 17; 90; 5; 7', [['Pâtes', 250, 390, 14, 78, 2, 4], ['Sauce', 120, 90, 3, 12, 3, 3]]],
  'phrase française, nombre avant': ['Bol de poulet teriyaki : 650 kcal, 42 g de protéines, 78 g de glucides, 18 g de lipides, 6 g de fibres', [['Bol de poulet teriyaki', _, 650, 42, 78, 18, 6]]],
  'phrase anglaise, nombre avant': ['Turkey sandwich - 430 calories, 28g protein, 45g carbs, 14g fat', [['Turkey sandwich', _, 430, 28, 45, 14, _]]],
  'nom avant le nombre, avec deux-points': ['Calories : 520\nProtéines : 38 g\nGlucides : 55 g\nLipides : 16 g\nFibres : 7 g', [['', _, 520, 38, 55, 16, 7]]],
  'lettres P G L': ['P 32 G 45 L 12', [['', _, _, 32, 45, 12, _]]],
  'lettres collées, kcal devant': ['Shake 310 kcal P32 C28 F8', [['Shake', _, 310, 32, 28, 8, _]]],
  'lettres après le nombre': ['Burrito 720 cal 41P/68C/29F', [['Burrito', _, 720, 41, 68, 29, _]]],
  'piège : G de grammes n’est pas glucides': ['Bœuf haché 113 g 250 kcal P: 22 G: 0 L: 18', [['Bœuf haché', 113, 250, 22, 0, 18, _]]],
  'milliers avec espace et virgule': ['Pizza complète : 1 850 kcal, 78,5 g protéines, 210 g glucides, 74 g lipides', [['Pizza complète', _, 1850, 78.5, 210, 74, _]]],
  'milliers à l’anglaise': ['Family meal 1,250 calories 60.5 g protein 130 g carbs 52 g fat', [['Family meal', _, 1250, 60.5, 130, 52, _]]],
  'kJ et kcal ensemble': ['Barre énergie 1050 kJ (251 kcal), protéines 10 g, glucides 28 g, lipides 11 g', [['Barre', _, 251, 10, 28, 11, _]]],
  'kJ seulement': ['Energy 1046 kJ\nProtein 12 g\nCarbohydrate 30 g\nFat 9 g', [['', _, 250, 12, 30, 9, _]]],
  'étiquette canadienne avec sous-lignes et pourcentages': ['Valeur nutritive\nPortion 1 tasse (250 mL)\nCalories 160\nLipides 5 g 8 %\nsaturés 3 g\n+ trans 0,1 g\nGlucides 17 g\nFibres 0 g 0 %\nSucres 12 g 12 %\nProtéines 9 g\nCholestérol 20 mg\nSodium 115 mg 5 %', [['', _, 160, 9, 17, 5, 0]]],
  'étiquette américaine': ['Nutrition Facts\nCalories 230\nCalories from Fat 72\nTotal Fat 8g 10%\nSaturated Fat 1g 5%\nTrans Fat 0g\nSodium 160mg 7%\nTotal Carbohydrate 37g 13%\nDietary Fiber 4g 14%\nTotal Sugars 12g\nProtein 3g', [['', _, 230, 3, 37, 8, 4]]],
  'piège : pour 100 g': ['Houmous, pour 100 g : 237 kcal, protéines 7,8 g, glucides 15 g, lipides 17 g, fibres 5,5 g', [['Houmous', 100, 237, 7.8, 15, 17, 5.5]]],
  'piège : gras dans le nom': ['Fromage faible en gras 30 g : 70 kcal, protéines 8 g, lipides 4 g', [['Fromage faible en gras', 30, 70, 8, _, 4, _]]],
  'piège : pourcentage dans le nom': ['Yogourt grec 0 % 175 g : 100 kcal, 18 g protéines, 6 g glucides, 0 g lipides', [['Yogourt grec 0 %', 175, 100, 18, 6, 0, _]]],
  'piège : mangé sur cible': ['Énergie 1 771 / 2 650 kcal\nProtéines 172 / 155 g\nGlucides 191 / 315 g\nLipides 37 / 85 g', [['', _, 1771, 172, 191, 37, _]]],
  'piège : objectif et restant ignorés': ['Dîner : 610 kcal, 40 g protéines, 60 g glucides, 22 g lipides\nObjectif : 2 400 kcal, 160 g protéines\nRestant : 1 790 kcal, 120 g protéines', [['Dîner', _, 610, 40, 60, 22, _]]],
  'piège : moins de 1 g reste vide': ['Banane 105 kcal, 27 g glucides, <1 g lipides, 1,3 g protéines, 3 g fibres', [['Banane', _, 105, 1.3, 27, _, 3]]],
  'piège : glucides nets': ['Pain keto 90 kcal, protéines 6 g, glucides nets 3 g, lipides 5 g', [['Pain keto', _, 90, 6, _, 5, _]]],
  'fourchette d’assistant': ['Environ 450-500 kcal, 30 g de protéines, 40 g de glucides, 20 g de lipides', [['', _, 475, 30, 40, 20, _]]],
  'réponse en Markdown par aliment': ['**Poulet (150 g)**\n- Calories : 248\n- Protéines : 46 g\n- Glucides : 0 g\n- Lipides : 5 g\n\n**Riz (180 g)**\n- Calories : 234\n- Protéines : 5 g\n- Glucides : 51 g\n- Lipides : 0,5 g\n\n**Total**\n- Calories : 482\n- Protéines : 51 g\n- Glucides : 51 g\n- Lipides : 5,5 g', [['Poulet', 150, 248, 46, 0, 5, _], ['Riz', 180, 234, 5, 51, 0.5, _]]],
  'tableau Markdown': ['| Aliment | Quantité | Calories | Protéines | Glucides | Lipides |\n|---|---|---|---|---|---|\n| Tofu | 120 g | 173 | 18,8 g | 3 g | 10,4 g |\n| Quinoa | 150 g | 180 | 6,6 g | 32 g | 2,9 g |\n| **Total** | | 353 | 25,4 g | 35 g | 13,3 g |', [['Tofu', 120, 173, 18.8, 3, 10.4, _], ['Quinoa', 150, 180, 6.6, 32, 2.9, _]]],
  'CSV anglais avec guillemets': ['Food Name,Amount,Energy (kcal),Protein (g),Carbs (g),Fat (g),Fiber (g),Sodium (mg)\n"Rice, white",158 g,205,4.3,44.5,0.4,0.6,2\nEggs,2 large (100 g),143,12.6,0.7,9.5,0,142', [['Rice, white', 158, 205, 4.3, 44.5, 0.4, 0.6], ['Eggs', 100, 143, 12.6, 0.7, 9.5, 0]]],
  'CSV français, point-virgule et virgule': ['Aliment;Poids (g);Énergie (kJ);Énergie (kcal);Protéines;Glucides;dont sucres;Lipides;Fibres\nLentilles;200;970;232;18;40;3,6;0,8;15,8', [['Lentilles', 200, 232, 18, 40, 0.8, 15.8]]],
  'texte de site, étiquette et valeur sur deux lignes': ['Salade césar\nCalories\n470\nProtéines\n12 g\nGlucides\n18 g\nLipides\n40 g', [['Salade césar', _, 470, 12, 18, 40, _]]],
  'JSON anglais imbriqué avec total': ['{"meal":"Lunch","total":{"calories":520,"protein":35},"items":[{"name":"Wrap","grams":210,"nutrition":{"calories":420,"protein_g":30,"carbs_g":44,"fat_g":13}},{"name":"Apple","calories":100,"protein":0.5,"carbohydrates":26,"fat":0.3,"fiber":4.4}]}', [['Wrap', 210, 420, 30, 44, 13, _], ['Apple', _, 100, 0.5, 26, 0.3, 4.4]]],
  'JSON français avec unités en texte': ['Voici :\n```json\n[{"aliment":"Soupe","grammes":300,"energie_kcal":"180","proteines":"9 g","glucides":"25 g","lipides":"4,5 g","fibres":null}]\n```', [['Soupe', 300, 180, 9, 25, 4.5, _]]],
  'aucun nutriment : rien n’est inventé': ['Rendez-vous le 12 à 14 h 30, apporte 2 pommes et 500 g de farine', []],
  'piège : trois nombres sans nom': ['40/30/12', []],
};
for (const [n, [t, att]] of Object.entries(CAS)) test(`lecture : ${n}`, () => assert.deepEqual(voir(t), att));
test('CSV de plusieurs jours : la journée choisie, sinon la dernière, et c’est dit', () => { const t = 'Date,Meal,Calories,Fat (g),Carbohydrates (g),Fiber,Protein (g)\n2026-01-03,Breakfast,400,10,50,5,25\n2026-01-04,Breakfast,380,9,52,6,22\n2026-01-04,Lunch,610,20,66,8,41'; assert.deepEqual(voir(t, { jour: '2026-01-03' }), [['Breakfast', null, 400, 25, 50, 10, 5]]); const r = lire(t, { jour: '2026-02-01' }); assert.equal(r.lignes.length, 2); assert.match(r.avis.join(), /2 jours/); });
test('le texte de demande collé par erreur est reconnu', () => { const r = lire(DEMANDE); assert.equal(r.lignes.length, 0); assert.match(r.avis[0], /pas la réponse/); });
test('une sauvegarde Ergol n’est pas lue comme un repas', () => assert.match(lire('{"app":"ergol","entrees":[]}').avis[0], /Réglages/));
test('valeurs impossibles laissées vides, et c’est dit', () => { const r = lire('Truc; 100; 99999999; 5000; 10; 2; 1'); assert.deepEqual(r.lignes[0].v, [null, null, 10, 2, 1]); assert.ok(r.avis.length); });
for (const [n, t] of Object.entries({ long: 'a'.repeat(3e6), nombres: '1 '.repeat(5e5), mots: 'protéines '.repeat(5e4), pv: ';'.repeat(1e5), accolades: '{'.repeat(1e5), crochets: '[1,'.repeat(1e4), guillemets: '"'.repeat(1e5), geant: '9'.repeat(1e5) + ' kcal', lignes: 'x y; 1; 2; 3; 4; 5; 6\n'.repeat(5e3), paires: 'Calories 5\nProtéines 3 g\n'.repeat(5e3), pages: 'bonjour à tous\n'.repeat(1e5), html: '\0\u202E<img src=x onerror=alert(1)>; 10; 20; 1; 2; 1; 0' })) test(`entrée hostile : ${n}`, () => { const t0 = performance.now(), r = lire(t); assert.ok(r.lignes.length <= MAX.lignes); for (const l of r.lignes) { assert.ok(l.n.length <= MAX.nom); for (const x of l.v) assert.ok(x === null || (Number.isFinite(x) && x >= 0)); } assert.ok(performance.now() - t0 < 1500, `${Math.round(performance.now() - t0)} ms`); });
test('nombres : virgule, point et milliers', () => { for (const [s, e, x] of [['4,9', 0, 4.9], ['4.9', 0, 4.9], ['1 250', 1, 1250], ['1,250', 1, 1250], ['1.250', 1, 1250], ['0,125', 1, 0.125], ['1,234.5', 1, 1234.5], ['1.234,5', 1, 1234.5], ['12,500', 0, 12.5]]) assert.equal(nombre(s, !!e), x, s); });
test('énergie calculée 4/4/9 et écart inhabituel', () => { assert.equal(calculee([null, 30, 40, 10, null]), 370); assert.equal(calculee([null, 30, null, 10, null]), null); assert.equal(ecartEnergie([380, 30, 40, 10, null]), null); assert.equal(ecartEnergie([900, 30, 40, 10, null]), 370); assert.equal(ecartEnergie([null, 30, 40, 10, null]), null); });
// Trouvés à la troisième attaque : l'énergie en dernier décalait les macros, et une liste numérotée prenait le poids pour des protéines.
const v4 = (t, k = 0) => lire(t).lignes[k]?.v.slice(0, 4);
test('énergie en dernier : les macros ne glissent pas', () => {
  const A = ['Protéines : 32 g', 'Glucides : 45 g', 'Lipides : 12 g', 'Énergie : 416 kcal'];
  for (const s of ['\n', ' ', ', ', ' | ']) assert.deepEqual(v4(A.join(s)), [416, 32, 45, 12], JSON.stringify(s));
  assert.deepEqual(v4('Lipides 12 g\nGlucides 45 g\nProtéines 32 g\nCalories 416 kcal'), [416, 32, 45, 12]);
  assert.deepEqual(v4('32 g protéines\n45 g glucides\n12 g lipides\n416 kcal'), [416, 32, 45, 12]);
  assert.deepEqual(v4('416 kcal\n32 g de protéines\n45 g de glucides\n12 g de lipides'), [416, 32, 45, 12]);
  assert.deepEqual(v4('Protein\n32 g\nCarbs\n45 g\nFat\n12 g\nEnergy\n416 kcal'), [416, 32, 45, 12]);
});
test('liste numérotée ou quantité : le poids du nom n’est pas une protéine', () => {
  for (const n of ['', '1. ', '2) ', '- ', '3 - ', '2 ', '2 x ']) assert.deepEqual(v4(`${n}Barre de protéines 60 g : 200 kcal, protéines 20 g, glucides 22 g, lipides 7 g`), [200, 20, 22, 7], n);
  assert.deepEqual(v4('32 grammes de protéines, 45 grammes de glucides, 12 grammes de lipides'), [null, 32, 45, 12]);
});
test('« 100 g carbs » dans une liste n’est pas un titre de colonne', () => {
  const r = lire('- Poulet vanille, 650 calories, 28 g protein, 100 g carbs, 15,3 g fat, 5 g fiber\n- Lait faible en gras, 751 calories, 30 g protein, 98,5 g carbs, 26,3 g fat, 5 g fiber').lignes;
  assert.deepEqual(r.map((x) => x.v), [[650, 28, 100, 15.3, 5], [751, 30, 98.5, 26.3, 5]]);
  assert.deepEqual(lire('Nom;kcal/100g;Protéines pour 100 g;Glucides_100g;Lipides (100 g)\nRiz;130;2,7;28;0,3').lignes[0].v.slice(0, 4), [130, 2.7, 28, 0.3]);
});
test('noms qui contiennent un nutriment, avec quantité, fraction, volume ou poids devant', () => {
  const corps = [': 210 kcal, 21 g de protéines, 23 g de glucides, 5 g de lipides, 3 g de fibres', ' : protéines 21 g, glucides 23 g, lipides 5 g, fibres 3 g, 210 kcal', ': 210 calories, 21g protein, 23g carbs, 5g fat, 3g fiber', ' – 210 kcal | P: 21 g | G: 23 g | L: 5 g'], V = [210, 21, 23, 5, 3];
  for (const a of ['', '1. 2 ', '1/2 ', '1,5 ', 'x2 ', '(2) ', '250 ml de ', 'Collation 1 : ', '60 g de ', '150g ']) for (const m of ['barre de protéines', 'protéine en poudre', 'pain aux fibres', 'protein bar', 'fat free yogurt', 'gras de canard', 'poulet']) for (const p of ['', ' (60 g)', ', 60 g']) for (const c of corps) { const l = lire(a + m + p + c).lignes; assert.equal(l.length, 1); l[0].v.forEach((y, i) => assert.ok(y == null || y === V[i], `${a}${m}${p}${c} : ${l[0].v}`)); }
});
test('titres de colonne avec 100 g, écrits de plusieurs façons', () => { for (const f of [(n) => `${n}, 100 g`, (n) => `${n}: 100g`, (n) => `${n} - 100 g`, (n) => `${n} [100g]`, (n) => `100 g ${n}`]) { const r = lire(`Aliment;${['Calories', 'Protéines', 'Glucides', 'Lipides'].map(f).join(';')}\nPâtes;463;13;63;23`).lignes; assert.equal(r.length, 1); assert.deepEqual([r[0].n, ...r[0].v.slice(0, 4), r[0].par100], ['Pâtes', 463, 13, 63, 23, true], f('X')); } });
test('valeur au-dessus du nom : un seul aliment', () => { const r = lire('Omelette\n300 kcal\nCalories\n23 g\nProtéines\n4 g\nGlucides\n21 g\nLipides').lignes; assert.equal(r.length, 1); assert.deepEqual(r[0].v.slice(0, 4), [300, 23, 4, 21]); });
// Réponses sur plusieurs lignes : un seul aliment coupé en deux comptait double.
const FORMES = [
  ['**Barre de protéines (60 g)**\n- Calories : 200 kcal\n- Protéines : 20 g\n- Glucides : 22 g\n- Lipides : 7 g', [[200, 20, 22, 7]], 60, 'Barre de protéines'],
  ['Voici l’estimation pour ta barre de protéines de 60 g :\n- Calories : 200\n- Protéines : 20 g\n- Glucides : 22 g\n- Lipides : 7 g', [[200, 20, 22, 7]], 60],
  ['Here’s the breakdown for 2 protein bars:\n- Calories: 400\n- Protein: 40g\n- Carbs: 44g\n- Fat: 14g', [[400, 40, 44, 14]]],
  ['Calories : 416 kcal\nProtéines : 32 g (128 kcal)\nGlucides : 45 g (180 kcal)\nLipides : 12 g (108 kcal)', [[416, 32, 45, 12]]],
  ['Protéines : 32 g (≈ 128 kcal), glucides : 45 g (≈ 180 kcal), lipides : 12 g (≈ 108 kcal), total 416 kcal', [[416, 32, 45, 12]]],
  ['Poulet : 248 kcal, 46 g protéines, 0 g glucides, 5 g lipides\nRiz : 234 kcal, 5 g protéines, 51 g glucides, 0,5 g lipides\n👉 Total : 482 kcal, 51 g protéines, 51 g glucides, 5,5 g lipides', [[248, 46, 0, 5], [234, 5, 51, 0.5]]],
  ['Nutrition Facts\nServing size 2/3 cup (55g)\nCalories 230\n% Daily Value*\nTotal Fat 8g 10%\nSaturated Fat 1g 5%\nTotal Carbohydrate 37g 13%\nDietary Fiber 4g 14%\nProtein 3g', [[230, 3, 37, 8]]],
  ['Énergie (kJ) 1046\nÉnergie (kcal) 250\nMatières grasses (g) 9\ndont saturés (g) 3\nGlucides (g) 30\nProtéines (g) 12', [[250, 12, 30, 9]]],
  ['Yogourt 2 % de matières grasses, 175 g : 130 kcal, 15 g de protéines, 8 g de glucides, 3,5 g de lipides', [[130, 15, 8, 3.5]], 175],
  ['Barre de protéines 60 g, 200 kcal (20P/22G/7L)', [[200, 20, 22, 7]], 60], ['Poulet (150 g) — 248 kcal — 46 g P — 0 g G — 5 g L', [[248, 46, 0, 5]], 150],
  ['Calories : 416 kcal\nProtéines : 32 g\nGlucides : 45 g\nLipides : 12 g\n\nAstuce : ajoute 20 g de protéines au souper.', [[416, 32, 45, 12]]],
  ['Protéines : 32 g → 128 kcal\nGlucides : 45 g → 180 kcal\nLipides : 12 g → 108 kcal\nTotal : 416 kcal', [[416, 32, 45, 12]]], ['Protéines : 32 g × 4 = 128 kcal\nGlucides : 45 g × 4 = 180 kcal\nLipides : 12 g × 9 = 108 kcal\nTotal : 416 kcal', [[416, 32, 45, 12]]],
  ['Protéines – 32 g, Glucides – 45 g, Lipides – 12 g, Calories – 416', [[416, 32, 45, 12]]],
];
for (const [t, v, g, n] of FORMES) test(`réponse courante : ${t.slice(0, 44).replace(/\n/g, ' / ')}`, () => { const x = lire(t); assert.deepEqual(x.lignes.filter((l) => !l.total).map((l) => l.v.slice(0, 4)), v); assert.equal(x.choisir, x.lignes.length > 1); if (g) assert.equal(x.lignes[0].g, g); if (n) assert.equal(x.lignes[0].n, n); });
test('texte libre de plusieurs lignes : à cocher soi-même; une ligne, un tableau ou un JSON : non', () => {
  for (const t of ['Ton assiette contient environ 250 kcal.\n- Poulet (150 g) : 248 kcal, 46 g de protéines, 0 g de glucides, 5 g de lipides', '- Poulet : 248 kcal, 46 g de protéines, 0 g de glucides, 5 g de lipides\nEn résumé, environ 250 kcal et 46 g de protéines.', 'Soupe : 200 kcal\nBol du midi : protéines 20 g, glucides 22 g, lipides 7 g']) { const x = lire(t); assert.equal(x.lignes.length, 2); assert.ok(x.choisir && x.doute); }
  assert.ok(lire('[{"name":"Poulet","calories":248},{"name":"Riz","calories":234}]').choisir); assert.ok(lire('Aliment;kcal;Protéines\nPoulet;248;46\nRiz;234;5').choisir);
  for (const t of ['Poulet : 248 kcal, 46 g de protéines', 'Poulet; 150; 248; 46; 0; 5; 0\nRiz; 180; 234; 5; 51; 0,5; 1', 'Aliment;kcal;Protéines\nPoulet;248;46']) assert.ok(!lire(t).choisir && !lire(t).doute, t);
});
test('tableau tourné et colonnes P, G, L', () => {
  const x = lire('| Nutriment | Poulet | Riz |\n|---|---|---|\n| Calories | 248 | 234 |\n| Protéines | 46 g | 5 g |\n| Glucides | 0 g | 51 g |\n| Lipides | 5 g | 0,5 g |'); assert.deepEqual(x.lignes.map((l) => [l.n, ...l.v.slice(0, 4)]), [['Poulet', 248, 46, 0, 5], ['Riz', 234, 5, 51, 0.5]]); assert.ok(x.choisir);
  assert.deepEqual(lire('| Aliment | kcal | P | G | L |\n|---|---|---|---|---|\n| Poulet | 248 | 46 | 0 | 5 |').lignes[0].v.slice(0, 4), [248, 46, 0, 5]);
});
test('total avant, après, arrondi ou par repas : décoché, jamais retiré', () => {
  const B = 'Burger : 540 kcal, 28 g protéines, 40 g glucides, 29 g lipides', F = 'Frites : 319 kcal, 4 g protéines, 41 g glucides, 15 g lipides', M = '850 kcal, 32 g protéines, 81 g glucides, 44 g lipides', T = (t) => lire(t).lignes.map((l) => !!l.total);
  assert.deepEqual(T(`Burger et frites : ${M}\n- ${B}\n- ${F}`), [true, false, false]); assert.deepEqual(T(`${B}\n${F}\nEn tout : environ ${M}`), [false, false, true]); assert.deepEqual(T(`Dîner : 860 kcal\n${B}\n${F}`), [true, false, false]);
  assert.deepEqual(T(`Ton repas : ${M}\n${B}\n${F}\nBilan : ${M}`), [true, false, false, true]);
  assert.deepEqual(T(`Déjeuner : 300 kcal\nPain : 180 kcal, 6 g protéines, 34 g glucides, 2 g lipides\nBeurre : 120 kcal, 0 g protéines, 0 g glucides, 13 g lipides\nDîner : 859 kcal\n${B}\n${F}`), [true, false, false, true, false, false]);
  assert.deepEqual(T('Aliment;kcal;Protéines;Glucides;Lipides\nBurger;540;28;40;29\nFrites;319;4;41;15\nRepas;859;32;81;44'), [false, false, true]);
  const x = lire(`${B}\n${F}`); assert.equal(x.lignes.length, 2); assert.equal(lire(`${B}\n${F}\nEn tout : ${M}`).lignes.length, 3);
});
test('tableau avec 100 g et portion : la portion, sans recalcul', () => {
  const a = lire('| Aliment | Calories (100 g) | Calories (portion) | Protéines (portion) |\n|---|---|---|---|\n| Poulet | 165 | 248 | 46 |'); assert.deepEqual(a.lignes[0].v.slice(0, 2), [248, 46]); assert.ok(a.choisir && a.avis.length);
  const b = lire('Aliment;Quantité (g);kcal/100 g;kcal;Protéines;Glucides;Lipides\nPoulet;150;165;248;46;0;5'); assert.deepEqual([b.lignes[0].g, ...b.lignes[0].v.slice(0, 4)], [150, 248, 46, 0, 5]);
  const c = lire('Aliment;Quantité (g);kcal/100 g;Protéines/100 g\nPoulet;150;165;31'); assert.deepEqual(c.lignes[0].v.slice(0, 2), [247.5, 46.5]); assert.ok(!c.choisir);
  assert.deepEqual(lire('Aliment;kcal;Protéines (%);Protéines (g)\nPoulet;240–260;74;46').lignes[0].v.slice(0, 2), [250, 46]);
});
test('ce qui reste à manger n’est pas un repas', () => { const x = lire('| Repas | Calories | Protéines |\n|---|---|---|\n| Déjeuner | 450 | 30 |\n| Dîner | 712 | 45 |\n| Total | 1162 | 75 |\n| Il te reste | 1208 | 65 |'); assert.deepEqual(x.lignes.filter((l) => !l.total).map((l) => l.n), ['Déjeuner', 'Dîner']); });
test('deux aliments sur une ligne : pas coché d’avance', () => { const x = lire('Burger 512 kcal, frites 347 kcal, cola 150 kcal'); assert.equal(x.lignes.length, 1); assert.ok(x.choisir); });
test('aucune ligne ne disparaît : « restants », « Total 0 % », objectif et reste mis de côté', () => {
  for (const n of ['Restants de lasagne', 'Poulet restant d’hier', 'Reste de pâté chinois', 'Lasagne restante']) for (const t of [`${n} : 420 kcal, 26 g de protéines`, `Riz; 150; 200; 4; 45; 0; 1\n${n}; 300; 420; 26; 38; 18; 4`, `Aliment;kcal;Protéines\nRiz;200;4\n${n};420;26`]) assert.ok(lire(t).lignes.some((l) => l.v[0] === 420), t);
  const x = lire('Poutine; 400; 740; 22; 80; 37; 6\nIl te reste; ; 1660; 158; 170; 43; '); assert.equal(x.lignes.length, 2); assert.ok(x.lignes[1].total && x.choisir && x.avis.some((a) => /il te reste/i.test(a)));
  assert.ok(lire('Riz : 234 kcal, 5 g de protéines\nTotal 0 % nature : 90 kcal, 18 g de protéines').lignes.some((l) => l.v[0] === 90));
});
test('un compte à la fin ne décale pas les macros', () => { for (const z of ['(2 portions)', '(1 bol)', '(3 pointes)', ', 2 portions']) assert.deepEqual(lire(`Gruau : 300 kcal, 10 g de protéines, 50 g de glucides, 6 g de lipides ${z}`).lignes[0].v.slice(0, 4), [300, 10, 50, 6], z); });
test('valeurs à l’unité ou pour 100 g annoncées à côté : dites et décochées', () => {
  for (const t of ['2 œufs : 70 kcal, 6 g de protéines, 0,5 g de glucides et 5 g de lipides chacun', 'Food,Servings,Calories per serving,Protein,Carbs,Fat\nYogurt,2,100,17,6,0', 'Valeurs pour 100 g :\nPoulet : 165 kcal, 31 g de protéines, 0 g de glucides, 3,6 g de lipides']) { const x = lire(t); assert.ok(x.choisir && x.avis.length, t); }
  assert.equal(lire('{"name":"Barre","calories":120,"protein":6,"carbs":15,"fat":4,"per_100g":{"calories":400,"protein":20,"carbs":50,"fat":13}}').lignes[0].v[0], 120);
});
test('une mesure à la fin de la ligne ne décale pas les macros', () => { for (const z of ['(1/2 tasse)', '(2 c. à soupe)', '(2 œufs)', '(1 L)', ', 12 h 30', '(2 portions)', '']) for (const [n, ...v] of [['Gruau', 300, 10, 50, 6], ['Poutine', 740, 22, 80, 37], ['Pomme', 95, 0, 25, 0], ['Smoothie', 480, 34, 48, 17]]) { assert.deepEqual(lire(`${n} : ${v[0]} kcal, ${v[1]} g de protéines, ${v[2]} g de glucides, ${v[3]} g de lipides ${z}`).lignes[0].v.slice(0, 4), v, `${n} ${z}`); assert.deepEqual(lire(`${n} : ${v[0]} kcal, protéines ${v[1]} g, glucides ${v[2]} g, lipides ${v[3]} g ${z}`).lignes[0].v.slice(0, 4), v, `${n} ${z}, inverse`); } });
test('« par crêpe », « per cookie » : dit et décoché; « Chacun son burger », « Budget Bytes » : non', () => { for (const t of ['3 crêpes : 90 kcal, 3 g de protéines, 12 g de glucides, 3 g de lipides par crêpe', '2 cookies: 150 kcal, 2 g protein, 20 g carbs, 7 g fat per cookie']) { const x = lire(t); assert.ok(x.choisir && x.avis.length, t); } for (const n of ['Chacun son burger', 'Budget Bytes chili', 'Goal Protein Bar']) { const x = lire(`${n} : 512 kcal, 27 g de protéines, 41 g de glucides, 26 g de lipides`); assert.ok(!x.choisir && !x.lignes[0].total, n); } });
test('aliments riches en fibres et valeur de plus à la fin : le sens de la ligne, pas l’énergie', () => { for (const z of ['fibres 8 g', 'sodium 300 mg', 'sucres 3 g']) assert.deepEqual(lire(`Framboises : 64 kcal, 1,5 g de protéines, 15 g de glucides, 0,8 g de lipides, ${z}`).lignes[0].v.slice(0, 4), [64, 1.5, 15, 0.8], z); });
test('« 2x », « 2 × » et « chacune des 2 » : dit et décoché', () => { const m = '200 kcal, 20 g de protéines, 22 g de glucides, 7 g de lipides'; for (const t of [`2x barre : ${m} par barre`, `2 × taco : ${m} par taco`, `Chacune des 2 crêpes : ${m}`]) { const x = lire(t); assert.ok(x.choisir && x.avis.length, t); } });
