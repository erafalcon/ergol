// Calculs purs : aucune lecture d'écran ni de base de données. Testés dans tests/calc.test.mjs.
import { plus, ecart, lundi } from './dates.js';
import { force, rirDe } from './entrainement.js';

export const LB = 0.45359237;
export const versKg = (v, u) => (u === 'lb' ? v * LB : v);
export const deKg = (kg, u) => (u === 'lb' ? kg / LB : kg);

/* ---------- Nourriture ---------- */
// p (pour 100 g) et résultat : [kcal, protéines, glucides, lipides, fibres]. null = non mesuré à la source.
// Arrondi au millionième : 42,5 g gardés « pour 100 g » puis relus redonnent 42,5, pas 42,499999. Sans ça, l'affichage pouvait bouger d'une unité.
export const net = (v) => Math.round(v * 1e6) / 1e6;
export const macros = (p100, g) => p100.map((v) => (v == null ? 0 : net((v * g) / 100)));
export const somme = (entrees) => entrees.reduce((s, e) => macros(e.p, e.g).map((v, i) => net(v + s[i])), [0, 0, 0, 0, 0]);

// Âge en années faites. Sans le mois, quelqu'un qui a 18 ans cette année peut encore en avoir 17 : le plan prudent l'emporte jusqu'à ce que le mois soit connu.
export function age(naissance, mois, quand = new Date()) { const n = quand.getFullYear() - naissance; return mois >= 1 ? n - (quand.getMonth() + 1 <= mois ? 1 : 0) : n === 18 ? 17 : n; }
export const moisUtile = (naissance, mois, quand = new Date()) => !mois && quand.getFullYear() - naissance === 18;

/* ---------- Force ----------
   Epley (1985), 10 répétitions au plus, réserve comprise. La réserve vient de la note de la personne, sinon de la cible. */
export const rm = (s, rir = s.rir ?? 2) => force(s, rir);
export const volume = (seance) => (seance.exos || []).reduce((t, e) => t + e.s.reduce((a, s) => a + s.kg * s.r, 0), 0);
export const nbSeries = (seance) => (seance.exos || []).reduce((t, e) => t + e.s.length, 0);
export function meilleur(seances, x, sauf) {
  let b = null;
  for (const s of seances) {
    if (s.id === sauf) continue;
    for (const e of s.exos || []) if (e.x === x) for (const q of e.s) { const v = rm(q, rirDe(e)); if (v > 0 && (!b || v > b.v)) b = { v, kg: q.kg, r: q.r, d: s.d }; }
  }
  return b;
}
export function derniere(seances, x, sauf) {
  let b = null;
  for (const s of seances) if (s.id !== sauf && (!b || s.t0 > b.t0)) { const e = (s.exos || []).find((q) => q.x === x && q.s.length); if (e) b = { t0: s.t0, d: s.d, s: e.s }; }
  return b;
}
// Record : force estimée en hausse, ou plus de répétitions que jamais à la même charge. Il faut une marque précédente et une répétition en réserve.
// Deux paliers, gardés dans la série : pr = true pour la force (le grand record), pr = 'reps' pour la meilleure série à cette charge.
export function typeRecord(set, avant, rir = 2, repsAvant = 0) { if (rir < 1) return null; if (avant && rm(set, rir) > avant.v + 0.05) return true; return repsAvant > 0 && set.r > repsAvant ? 'reps' : null; }
export const estRecord = (set, avant, rir, repsAvant) => !!typeRecord(set, avant, rir, repsAvant);
// Une séance corrigée après coup : ses records sont rejugés contre les séances d'avant. Une série doit aussi battre celles d'avant elle.
export function rejuger(seance, seances, exo) {
  const av = seances.filter((s) => s.id !== seance.id && s.t0 < seance.t0), libre = !(seance.allege || seance.reprise);
  return { ...seance, exos: seance.exos.map((f) => { const x = exo[f.x], fait = [], permis = libre && !f.ech && !f.palier && !(seance.douleur || []).some((d) => d.x === f.x && (d.n >= 3 || d.signal)); return { ...f, s: f.s.map(({ pr, ...s }) => { const L = [...av, { id: 'ici', d: seance.d, exos: [{ ...f, s: fait }] }], t = permis && typeRecord(s, x?.un_rm_estime_utile ? meilleur(L, f.x) : null, f.cible ?? 2, s.kg > 0 && x?.increment?.mode === 'charge' ? repsRecord(L, f.x, s.kg) : 0); fait.push(s); return t ? { ...s, pr: t } : s; }) }; }) };
}
// Un exercice compte une seule fois, même si trois séries de suite dépassent la marque.
export const nbRecords = (seance) => (seance.exos || []).filter((f) => f.s.some((q) => q.pr)).length;
export const repsRecord = (seances, x, kg) => Math.max(0, ...seances.flatMap((s) => (s.exos || []).filter((f) => f.x === x).flatMap((f) => f.s.filter((q) => Math.abs(q.kg - kg) < 0.05).map((q) => q.r))));

/* ---------- Corps : lumière des muscles, du lundi au dimanche ---------- */
// Une série compte 1 pour un muscle principal, 0,5 pour un secondaire. Seuls les exercices confirmés comptent.
export function seriesMuscles(seances, exo, de, a) {
  const r = {};
  for (const s of seances) if (s.d >= de && s.d <= a) for (const e of s.exos || []) { if (e.ech || e.ok === false || (s.encours && !e.ok)) continue; const x = exo[e.x]; if (!x || !e.s.length) continue; for (const m of x.muscles_principaux) r[m] = (r[m] || 0) + e.s.length; for (const m of x.muscles_secondaires || []) r[m] = (r[m] || 0) + e.s.length * 0.5; }
  return r;
}
export const dose = (m, prevu) => (prevu?.[m.id] > 0 ? Math.min(m.dose_semaine, prevu[m.id]) : m.dose_semaine);
export function lumieres(seances, exo, muscles, jour, prevu) {
  const l = lundi(jour), series = seriesMuscles(seances, exo, l, plus(l, 6)), L = {};
  const neutres = prevu ? muscles.filter((m) => !prevu[m.id] && !series[m.id]).map((m) => m.id) : []; // absents du plan de la semaine
  for (const m of muscles) { const r = (series[m.id] || 0) / dose(m, prevu); L[m.id] = r >= 1 - 1e-6 ? 1 : r; }
  const n = muscles.filter((m) => L[m.id] >= 1).length, total = muscles.length - neutres.length;
  return { lundi: l, series, L, n, total, neutres, prevu, complet: total === muscles.length && n === total };
}
// « Presque plein » ne doit jamais ressembler à « plein » : la surface éclairée vaut la dose, le front reste visible à 96 % au plus, et le pourcentage s'arrondit vers le bas.
export const affichees = (L) => Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v >= 1 ? 1 : Math.min(v, 0.96)]));
export const partCorps = (W) => { const v = Object.entries(W.L).filter(([k]) => !W.neutres?.includes(k)).map(([, x]) => x), p = v.reduce((a, b) => a + b, 0) / (v.length || 1); return W.complet ? 100 : Math.min(99, Math.floor(p * 100 + 1e-9)); };

/* ---------- Tendances ---------- */
export function moyenneMobile(points, n = 7) { // points [{d, v}] triés; moyenne des n derniers jours de calendrier
  const r = []; let i = 0;
  for (let j = 0; j < points.length; j++) {
    while (ecart(points[i].d, points[j].d) >= n) i++;
    let t = 0; for (let k = i; k <= j; k++) t += points[k].v;
    r.push({ d: points[j].d, v: t / (j - i + 1), n: j - i + 1 });
  }
  return r;
}
export function variation(points, auj, fen = 28) { // du premier au dernier point de la fenêtre, 7 jours d'écart au minimum
  const p = points.filter((q) => q.d > plus(auj, -fen - 1) && q.d <= auj);
  if (p.length < 2 || ecart(p[0].d, p[p.length - 1].d) < 7) return null;
  return p[p.length - 1].v - p[0].v;
}
export const points = (mesures, champ) => mesures.filter((m) => m[champ] > 0).map((m) => ({ d: m.d, v: m[champ] })).sort((a, b) => (a.d < b.d ? -1 : 1));
export const allure = (min, km) => { if (!(km > 0) || !(min > 0)) return ''; const s = Math.round((min * 60) / km); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} /km`; };
