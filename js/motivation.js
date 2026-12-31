// Points, série, défis et médailles. On récompense le plan suivi, repos compris, et les gestes que la personne contrôle.
// Rien ici ne regarde si la personne a mangé moins, ni son poids. Rien ne récompense une séance de trop.
import { plus, ecart, lundi, jours } from './dates.js';
import { somme, nbSeries } from './calc.js';
import { codeDe, typeJour } from './entrainement.js';

export const POINTS = { seance: 40, bonus: 10, sport: 25, repos: 10, allege: 50, reserve: 5, retour: 20, max: 50, repas: 5, repasMax: 20, complete: 10, proteines: 15, fibres: 10, repartition: 5, apresSport: 5, regularite: 25, pause: 25, retourRepas: 10 };
export const seuil = (niv) => 60 * niv * (niv - 1); // points cumulés pour atteindre un niveau : 0, 120, 360, 720...
export const niveau = (pts) => { let n = 1; while (seuil(n + 1) <= pts) n++; return { n, bas: seuil(n), haut: seuil(n + 1), pts, part: (pts - seuil(n)) / (seuil(n + 1) - seuil(n)) }; };
const essentielles = (W) => (W ? W.seances.filter((s) => !s.fac && s.saut !== 'douleur' && s.saut !== 'maladie').length : null);

// x : { cib, semaines, jours, auj, pauses, fibres(lundi), sans, bonus }
// Chaque journée est jugée avec les cibles qu'elle avait ce jour-là (pm protéines, pr par prise, fb fibres). Changer un réglage ne retire donc pas de points gagnés.
export function parJour(S, x) {
  const J = {}, g = (d) => (J[d] ||= { e: [], s: [], m: 0, rec: 0, pE: 0, pN: 0 }), W = new Map((x.semaines || []).map((w) => [w.id, w])), N = new Map((x.jours || []).map((j) => [j.id, j])), auj = x.auj;
  for (const e of S.entrees) g(e.d).e.push(e); for (const m of S.mesures) g(m.d).m++;
  for (const s of S.seances) { const j = g(s.d); j.s.push(s); for (const f of s.exos || []) if (f.s.some((q) => q.pr)) j.rec++; } for (const j of x.jours || []) if (j.malade || j.complet || j.forme) g(j.id);
  const dates = Object.keys(J).sort(), vus = {}; let derM = null, derE = null;
  for (const d of dates) {
    const j = J[d], w = lundi(d), v = (vus[w] ||= { ess: 0, sport: 0, repos: 0, notes: 0 }), P = W.get(w), n = N.get(d) || {}; j.malade = !!n.malade; j.complet = !!n.complet && !j.e.some((e) => e.ac); let q = 0;
    // S'arrêter pour une douleur ou un malaise compte, même avant la première série.
    const M = j.s.filter((s) => s.type === 'muscu' && (nbSeries(s) || s.arret)); j.tot = somme(j.e);
    if (M.length) { if (!j.malade) { const s = M.find((y) => codeDe(y) !== 'F') || M[0], prevu = essentielles(P) ?? 5; if (codeDe(s) === 'F') q += POINTS.bonus; else if (v.ess < prevu) { q += POINTS.seance; v.ess++; j.ess = true; } if (M.some((y) => y.exos.some((f) => f.rir != null))) q += POINTS.reserve; if (derM && ecart(derM, d) >= 14) q += POINTS.retour; } derM = d; }
    if (!j.malade && v.sport < 3 && j.s.some((s) => s.type !== 'muscu')) { q += POINTS.sport; v.sport++; } j.pE = Math.min(POINTS.max, q);
    const R = {}; for (const e of j.e) R[e.r] = (R[e.r] || 0) + ((e.p[1] || 0) * e.g) / 100; j.repas = Object.keys(R).length; let k = Math.min(POINTS.repasMax, j.repas * POINTS.repas);
    if (j.complet && j.e.length) k += POINTS.complete; const pm = n.pm ?? x.cib.protMin, pr = n.pr ?? x.cib.prise; j.protOk = pm > 0 && j.tot[1] >= pm - 0.5; if (j.protOk) k += POINTS.proteines; j.reparti = pr > 0 && Object.values(R).filter((y) => y >= pr).length >= 3; if (j.reparti) k += POINTS.repartition;
    const sp = j.s.find((s) => s.type === 'sport'); if (sp && j.e.some((e) => e.t >= sp.t1)) k += POINTS.apresSport; if (j.e.length) { if (++v.notes === 5) k += POINTS.regularite; if (derE && ecart(derE, d) >= 14) k += POINTS.retourRepas; derE = d; } j.pN = k; j.actif = j.s.length > 0 || j.e.length > 0 || j.m > 0;
  }
  // Repos respecté, allègement suivi, fibres de la semaine : jugés une fois la journée ou la semaine passée.
  for (const [l, P] of W) { if (!vus[l]) continue; const ds = jours(l, plus(l, 6)); let r = 0; for (const d of ds) { if (d >= auj || (x.depuis && d < x.depuis) || typeJour(d, P, S.seances, null) !== 'repos' || J[d]?.malade) continue; const j = g(d); j.tot ||= [0, 0, 0, 0, 0]; j.repos = true; if (r < 2 && S.seances.some((s) => s.d >= l && s.d <= plus(l, 6))) { j.pE = Math.min(POINTS.max, j.pE + POINTS.repos); r++; } } if (P.allege && plus(l, 6) < auj && vus[l].ess >= Math.max(1, essentielles(P) - 1)) { const j = g(plus(l, 6)); j.tot ||= [0, 0, 0, 0, 0]; j.pE += POINTS.allege; } }
  if (x.fibres) for (const l in vus) { if (plus(l, 6) >= auj) continue; const v = jours(l, plus(l, 6)).filter((d) => J[d]?.complet), c = v.map((d) => N.get(d)?.fb).find((q) => q != null) ?? (x.sans ? null : x.fibres(l)); if (c && v.length >= 4 && v.reduce((a, d) => a + J[d].tot[4], 0) / v.length >= c * 0.97) { const j = g(plus(l, 6)); j.tot ||= [0, 0, 0, 0, 0]; j.pN += POINTS.fibres; } }
  for (const d of x.pauses || []) if (d < auj) { const j = g(d); j.tot ||= [0, 0, 0, 0, 0]; j.pN += POINTS.pause; }
  for (const d in J) { J[d].pts = J[d].pE + J[d].pN; J[d].tenu = !!(J[d].actif || J[d].repos || J[d].malade); } return J;
}
export const totalPoints = (J, bonus = 0) => Object.values(J).reduce((a, j) => a + j.pts, bonus);

/* ---------- Série de jours : un repos prévu, une maladie ou un allègement ne la brise jamais. En plus, 2 jours libres par 7 jours. ---------- */
export function serie(J, auj, libres = 2) {
  const ok = (k) => J[k]?.tenu ?? J[k]?.actif; let k = auj, n = 0, vides = []; if (!ok(k)) k = plus(k, -1);
  for (let i = 0; i < 4000; i++, k = plus(k, -1)) { if (ok(k)) n++; else { vides = [...vides.filter((v) => ecart(k, v) < 7), k]; if (vides.length > libres) break; } } return n;
}
function serieMax(J, auj, libres = 2) {
  const ok = (k) => J[k]?.tenu ?? J[k]?.actif, c = Object.keys(J).filter(ok).sort(); let max = serie(J, auj, libres), n = 0, vides = [];
  if (c.length) for (const k of jours(c[0], c.at(-1))) { if (ok(k)) n++; else { vides = [...vides.filter((v) => ecart(v, k) < 7), k]; if (vides.length > libres) { n = 0; vides = []; } } if (n > max) max = n; } return max;
}
// Semaines réussies : les séances essentielles, moins une au besoin. Une semaine de maladie met la série en pause.
export function semainesReussies(J, semaines, auj) {
  let n = 0, max = 0, tot = 0; const r = {}; for (const W of [...semaines].sort((a, b) => (a.id < b.id ? -1 : 1))) { const p = essentielles(W), ds = jours(W.id, plus(W.id, 6)), f = ds.filter((d) => J[d]?.ess).length, mal = ds.filter((d) => J[d]?.malade).length; if (!p || mal >= 3 || W.pause) continue; const ok = f >= Math.max(1, p - 1); r[W.id] = ok; if (ok) { n++; tot++; } else if (plus(W.id, 6) < auj) n = 0; max = Math.max(max, n); } return { n, max, tot, r };
}

const cpt = (J, d, f) => d.filter((k) => J[k] && f(J[k])).length;
export const DEFIS = [
  { id: 'seances', nom: (n) => `Tes ${n} séances prévues`, but: (W) => essentielles(W) || 3, v: (J, d) => cpt(J, d, (j) => j.ess) },
  { id: 'prot', nom: () => 'Zone de protéines 5 jours sur 7', but: () => 5, v: (J, d) => cpt(J, d, (j) => j.protOk) },
  { id: 'reserve', nom: () => 'Note ta réserve à 3 séances', but: (W) => Math.min(3, essentielles(W) || 3), v: (J, d) => cpt(J, d, (j) => j.s.some((s) => (s.exos || []).some((f) => f.rir != null))) },
  { id: 'saisie', nom: () => 'Repas notés 5 jours sur 7', but: () => 5, v: (J, d) => cpt(J, d, (j) => j.repas >= 2) },
  { id: 'reparti', nom: () => 'Des protéines à 3 moments, 4 jours', but: () => 4, v: (J, d) => cpt(J, d, (j) => j.reparti) },
];
const SANS_CIBLE = new Set(['prot', 'reparti']);
export function defi(J, W, auj, sans) {
  const l = lundi(auj), L = sans ? DEFIS.filter((d) => !SANS_CIBLE.has(d.id)) : DEFIS, n = Math.floor(ecart('2024-01-01', l) / 7), D = L[((n % L.length) + L.length) % L.length], but = D.but(W), v = D.v(J, jours(l, plus(l, 6)));
  return { id: D.id, nom: D.nom(but), but, v, part: Math.min(1, v / but), fini: v >= but, reste: 6 - ecart(l, auj) };
}

export const MEDAILLES = [
  ['premier', 'Premier pas', '1 séance terminée', 1, (x) => x.nbS], ['rythme', 'Rythme trouvé', '4 semaines réussies de suite', 4, (x) => x.semaines], ['complet', 'Corps complet', 'Tous les muscles du plan allumés', 1, (x) => x.complets],
  ['repos', 'Repos intelligent', '1 semaine légère suivie', 1, (x) => x.alleges], ['jugement', 'Bon jugement', '1 séance adaptée ou arrêtée', 1, (x) => x.adaptees], ['retour', 'De retour', 'Reprise après 14 jours ou plus', 1, (x) => x.retours],
  ['tirage', 'Tireur d’élite', '100 séries de tirage', 100, (x) => x.tirage], ['orbite', 'Mise en orbite', '10 séances', 10, (x) => x.nbS], ['croisiere', 'Croisière', '50 séances', 50, (x) => x.nbS],
  ['semaine', 'Semaine pleine', 'Série de 7 jours, repos compris', 7, (x) => x.serieMax], ['mois', 'Mois plein', 'Série de 30 jours, repos compris', 30, (x) => x.serieMax], ['record1', 'Première marque', '1 record battu', 1, (x) => x.rec],
  ['record25', 'Chasse aux marques', '25 records battus', 25, (x) => x.rec], ['prot30', 'Matière première', '30 jours dans la zone de protéines', 30, (x) => x.prot], ['journal', 'Journal de bord', '60 jours notés', 60, (x) => x.saisie],
];
export function medailles(S, J, x) {
  const V = Object.values(J), M = S.seances.filter((s) => s.type === 'muscu'), ds = [...new Set(M.map((s) => s.d))].sort(), sem = semainesReussies(J, x.semaines || [], x.auj);
  const v = { nbS: M.filter((s) => nbSeries(s)).length, semaines: sem.max, complets: x.complets || 0, alleges: (x.semaines || []).filter((w) => w.allege && sem.r[w.id] && plus(w.id, 6) < x.auj).length, adaptees: M.filter((s) => s.arret || s.legere || s.courte).length, retours: ds.filter((d, i) => i && ecart(ds[i - 1], d) >= 14).length, tirage: M.reduce((a, s) => a + s.exos.reduce((t, f) => t + (/^tirage/.test(x.exo?.[f.x]?.mouvement || '') ? f.s.length : 0), 0), 0), serieMax: serieMax(J, x.auj), rec: V.reduce((a, j) => a + j.rec, 0), prot: V.filter((j) => j.protOk).length, saisie: V.filter((j) => j.repas >= 2).length };
  return MEDAILLES.map(([id, nom, desc, but, f]) => ({ id, nom, desc, but, v: Math.min(but, f(v)), fini: f(v) >= but }));
}
