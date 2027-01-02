// Convertit le Fichier canadien sur les éléments nutritifs (FCÉN) vers data/foods.json.
// Entrée : la conversion JSON du FCÉN 2026 (valeurs officielles aux 100 g, non modifiées). Les portions fausses sont corrigées par corrections.mjs.
// Ligne : code, nom, autres noms, groupe, kcal, protéines, glucides, lipides, fibres, portions, et l'alcool en grammes s'il y en a.
// Usage : node tools/build-foods.mjs cnf-2026.1.json data/foods.json
import fs from 'node:fs';
import { corrigerPortions } from './corrections.mjs';
const [, , src, out] = process.argv;
const d = JSON.parse(fs.readFileSync(src, 'utf8'));
const ix = Object.fromEntries(d.nutrients.map((c, i) => [c, i]));
const r = (v, k = 100) => (v == null ? null : Math.round(v * k) / k);
const skipGroups = new Set([3]); // aliments pour bébés
let dropped = 0;
const foods = [];
for (const [code, , fr, , aliasFr, grp, , , n, port] of d.foods) {
  if (skipGroups.has(grp)) continue;
  const v = [208, 203, 205, 204, 291].map((c) => r(n[ix[c]]));
  if (v.slice(0, 4).some((x) => x == null)) { dropped++; continue; } // jamais de valeur inventée
  const p = (port || []).filter((x) => x[1] && x[2] > 0).map((x) => [x[1], r(x[2], 10)]);
  const alcool = r(n[ix[221]]);
  foods.push([code, fr, aliasFr || '', grp, ...v, p, ...(alcool > 0 ? [alcool] : [])]);
}
corrigerPortions(foods);
fs.writeFileSync(out, JSON.stringify({
  edition: d.edition,
  source: 'Fichier canadien sur les éléments nutritifs, 2026, Santé Canada',
  licence: 'Licence du gouvernement ouvert, Canada',
  licenceUrl: 'https://ouvert.canada.ca/fr/licence-du-gouvernement-ouvert-canada',
  groups: Object.fromEntries(d.groups.map(([i, , f]) => [i, f])),
  foods,
}));
console.log(foods.length, 'aliments,', dropped, 'écartés (macro manquante),', foods.filter((f) => f[8] == null).length, 'sans fibres mesurées');
