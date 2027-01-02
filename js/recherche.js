// Recherche en français, hors ligne : sans accents, pluriels et genres rapprochés, synonymes québécois.
export const plat = (s) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%,.]+/g, ' ').trim();
const racine = (m) => (m.length > 4 ? m.replace(/(aux|eaux|es|e|s|x)$/, '') : m.length > 3 ? m.replace(/[sx]$/, '') : m);
const SYN = { patate: ['pomme de terre'], patates: ['pomme de terre'], yaourt: ['yogourt'], whey: ['lactoserum'], steak: ['bifteck'], avoine: ['gruau'], hambourgeois: ['hache'], peanut: ['arachide'], pinotte: ['arachide'], pinottes: ['arachide'], liqueur: ['gazeuses'], shake: ['frappe'], toast: ['pain'], toasts: ['pain'], roties: ['pain'], hummus: ['houmous'], humus: ['houmous'], hoummos: ['houmous'], fromage: ['cheddar', 'mozzarella'], poisson: ['saumon', 'tilapia', 'thon'] };
const VIDES = new Set(['de', 'du', 'la', 'le', 'les', 'des', 'et', 'au', 'aux', 'a', 'l', 'd', 'en']);
const RARE = /\b(abat|foie|pied|coeur|gesier|cou|cervelle|deshydrat|bebe|farine|feuill)/; // rarement ce qu'on cherche
/* Cru, sec ou cuit : le poids et les macros pour 100 g changent beaucoup à la cuisson. Lu dans le nom officiel, seulement pour ce qui se cuit :
   viandes, volailles, poissons, œufs, légumes, légumineuses, grains, pâtes et céréales chaudes. */
const SE_CUIT = new Set([5, 7, 10, 11, 13, 15, 16, 17, 20]), CRU = /\b(crue?s?|non (cuite?s?|chauffee?s?|preparee?s?))\b/, CUIT = /\b(cuite?s?|rotie?s?|grillee?s?|bouillie?s?|braisee?s?|sautee*s?|pochee?s?|mijotee?s?|frite?s?|rissolee?s?|etuvee|preparee?s?|rechauffee?s?|a la vapeur)\b/, SEC = /\b(secs?|seches?)\b/;
export function etatAliment(off, grp) {
  const n = plat(off || ''); if (!(SE_CUIT.has(grp) || (grp === 8 && /chaude/.test(n)) || (grp === 1 && /^oeuf/.test(n)))) return null; 
  if (grp === 11 && /^(concombre|laitue|radis|roquette|cresson|endive|luzerne)/.test(n) || grp === 16 && /^(tofu|arachide|beurre|soya, (isolat|sauce|concentre|farine))/.test(n)) return null; // mangés tels quels, ou « préparé » veut dire fabriqué
  if (CRU.test(n)) return 'cru'; if (grp === 7 || grp === 10 && /^porc, sale/.test(n)) return CUIT.test(n) ? 'cuit' : null;
  const grain = grp === 16 || grp === 20 || grp === 8; if (grain && SEC.test(n.replace(/\b(?:rotie?s?|grillee?s?) a sec\b/g, '')) && !/\b(cuit|bouilli)/.test(n)) return 'sec'; return CUIT.test(n.replace(/pret a (cuire|frire)/g, '')) ? 'cuit' : null;
}
export const ETATS = { cru: ['Cru', 'Pèse-le cru, avant la cuisson.'], sec: ['Sec', 'Pèse-le sec, avant la cuisson.'], cuit: ['Cuit', 'Pèse-le cuit, prêt à manger.'] };
let X = [];
const mots = (s) => s.split(/[ ,]+/).filter(Boolean).map(racine);
const prep = (a) => { const n = plat(a.n), o = plat(`${a.off || ''} ${a.alias || ''} ${a.etat || ''}`); return { a, tout: `${n} ${o}`, mn: mots(n), mo: mots(o), l: n.length }; };
export const indexer = (l) => { X = l.map(prep); };
export function chercher(q, perso = [], max = 40) {
  const t = plat(q).split(/[ ,]+/).filter((m) => m && !VIDES.has(m)); if (!t.length) return [];
  const res = [];
  for (const x of [...perso.map(prep), ...X]) {
    let s = 0;
    for (const m of t) {
      let mieux = 0;
      for (const y of [m, ...(SYN[m] || [])]) { let v = 0; if (y.includes(' ')) v = x.tout.includes(y) ? 9 : 0; else { const r = racine(y), i = x.mn.findIndex((w) => w.startsWith(r)); if (i >= 0) v = 10 + (x.mn[i] === r ? 6 : 0) + (i === 0 ? 8 : 0); else if (x.mo.some((w) => w.startsWith(r))) v = 5; } if (y !== m) v *= 0.8; if (v > mieux) mieux = v; }
      if (!mieux) { s = -1; break; } s += mieux;
    }
    if (s > 0) res.push([s + (x.a.courant ? 14 : 0) + (x.a.id.startsWith('fcen') ? 0 : 16) - Math.min(8, x.l / 14) - (RARE.test(x.mn.join(' ')) && !RARE.test(t.join(' ')) ? 9 : 0) - (x.a.etat === 'sec' && x.a.grp !== 8 && !SEC.test(t.join(' ')) && !CRU.test(t.join(' ')) ? 24 : 0), x.a]); // « riz » : le riz cuit d'abord. Noter du cuit sur la fiche sèche triplerait les calories. Le gruau, lui, se mesure sec
  }
  const L = res.sort((a, b) => b[0] - a[0]).map((r) => r[1]);
  // La version de la personne sort toujours avant l'original.
  for (const v of L.filter((a) => a.de)) { const i = L.findIndex((a) => a.id === v.de), j = L.indexOf(v); if (i >= 0 && i < j) { L.splice(j, 1); L.splice(i, 0, v); } }
  return L.slice(0, max);
}
