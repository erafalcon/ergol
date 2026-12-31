// Recherche en français, hors ligne : sans accents, pluriels et genres rapprochés, synonymes québécois.
export const plat = (s) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9%,.]+/g, ' ').trim();
const racine = (m) => (m.length > 4 ? m.replace(/(aux|eaux|es|e|s|x)$/, '') : m.length > 3 ? m.replace(/[sx]$/, '') : m);
const SYN = { patate: ['pomme de terre'], patates: ['pomme de terre'], yaourt: ['yogourt'], whey: ['lactoserum'], steak: ['bifteck'], avoine: ['gruau'], hambourgeois: ['hache'], peanut: ['arachide'], pinotte: ['arachide'], pinottes: ['arachide'], liqueur: ['gazeuses'], shake: ['frappe'], toast: ['pain'], toasts: ['pain'], roties: ['pain'], hummus: ['houmous'], humus: ['houmous'], hoummos: ['houmous'], fromage: ['cheddar', 'mozzarella'], poisson: ['saumon', 'tilapia', 'thon'] };
const VIDES = new Set(['de', 'du', 'la', 'le', 'les', 'des', 'et', 'au', 'aux', 'a', 'l', 'd', 'en']);
const RARE = /\b(abat|foie|pied|coeur|gesier|cou|cervelle|deshydrat|bebe|farine|feuill)/; // rarement ce qu'on cherche
let X = [];
const mots = (s) => s.split(/[ ,]+/).filter(Boolean).map(racine);
const prep = (a) => { const n = plat(a.n), o = plat(`${a.off || ''} ${a.alias || ''}`); return { a, tout: `${n} ${o}`, mn: mots(n), mo: mots(o), l: n.length }; };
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
    if (s > 0) res.push([s + (x.a.courant ? 14 : 0) + (x.a.id.startsWith('fcen') ? 0 : 16) - Math.min(8, x.l / 14) - (RARE.test(x.mn.join(' ')) && !RARE.test(t.join(' ')) ? 9 : 0), x.a]);
  }
  return res.sort((a, b) => b[0] - a[0]).slice(0, max).map((r) => r[1]);
}
