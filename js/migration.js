// Passage des données de la version 1 à la version 2. Rien n'est effacé : on complète, et la personne confirme son plan ensuite.
import { cle } from './dates.js';
import { nbSeries, somme } from './calc.js';
import { seuil } from './motivation.js';
const QUOTIDIEN = [[1.2, 'assis'], [1.375, 'mixte'], [1.55, 'debout'], [1.725, 'physique']];
export function migrerProfil(p, auj = cle()) {
  if (!p || p.v >= 2) return p; const { activite, seances, deficit, protKg, manuel, ...r } = p, q = { ...r, v: 2, depuis: auj, aCompleter: true };
  q.quotidien = QUOTIDIEN.reduce((a, b) => (Math.abs(b[0] - (activite ?? 1.2)) < Math.abs(a[0] - (activite ?? 1.2)) ? b : a))[1]; q.gym = Math.max(2, Math.min(5, seances || 3)); q.objectif = deficit === 0 ? 'maintien' : deficit >= 0.15 ? 'gras' : 'leger';
  q.sport = { id: null, jours: [] }; q.zones = []; q.experience = 'moins_1'; q.equipement = 'gym_de_base'; q.sante = []; q.articulations = p.articulations || []; if (protKg && protKg !== 2) q.protKg = protKg; if (manuel) q.manuel = manuel; return q;
}
// Version 3 : les douleurs notées pendant un repos allaient sur l'exercice suivant, et « Toujours » s'enregistrait en chaîne. Les deux sont remis à leur place.
export function migrerV3(P, seances) {
  const corriges = []; for (const s of seances) { if (!s.douleur?.length || !s.exos?.length) continue; let ch = false; const D = s.douleur.map((d) => { if (!d.x || s.exos.some((f) => f.x === d.x && f.s.length)) return d; let x = null, t = -1; for (const f of s.exos) for (const q of f.s) if (q.t <= d.t && q.t > t) { t = q.t; x = f.x; } if (!x) return d; ch = true; return { ...d, x }; }); if (ch) corriges.push({ ...s, douleur: D }); }
  const R = { ...(P.remplace || {}) }; for (const k of Object.keys(R)) { const vus = [k]; let v = R[k]; while (v && R[v] && v !== k && !vus.includes(v)) { vus.push(v); v = R[v]; } if (vus.length > 1) { for (const m of vus.slice(1)) delete R[m]; if (v === k) delete R[k]; else R[k] = v; } }
  return { P: { ...P, v: 3, ...(P.remplace ? { remplace: R } : {}) }, corriges };
}
// Profils d'avant ce changement : « avis » voulait dire autre chose selon la réponse santé. Il ne vaut plus rien; « Charges normales » se choisit à nouveau.
// Un départ dans le futur vient d'une horloge fausse : sans correction, aucune séance n'apparaîtrait avant cette date.
// Une horloge remise à 1970 le temps d'une ouverture ne corrige rien : sa date n'est pas croyable.
export function soigner(P, auj = cle()) {
  const { avis, ...r } = P; let ch = avis !== undefined; for (const k of ['depuis', 'depuisDeficit']) if (auj >= '2025-01-01' && r[k] > auj) { r[k] = auj; ch = true; } return ch ? r : P;
}
// Le barème a changé. Le niveau déjà gagné est conservé : la différence devient un crédit de points.
export function creditNiveau(S, p1, nouveaux) {
  const J = {}; for (const e of S.entrees) (J[e.d] ||= { e: [], s: [], m: 0 }).e.push(e); for (const s of S.seances) (J[s.d] ||= { e: [], s: [], m: 0 }).s.push(s); for (const m of S.mesures) (J[m.d] ||= { e: [], s: [], m: 0 }).m++;
  let pts = 0; for (const j of Object.values(J)) { let vu = false; for (const s of j.s) { if (s.type === 'muscu') { if (!vu && nbSeries(s)) { pts += 100; vu = true; } } else pts += 80; } pts += Math.min(3, j.s.reduce((a, s) => a + (s.exos || []).reduce((x, f) => x + f.s.filter((q) => q.pr).length, 0), 0)) * 40; if (p1?.kg && somme(j.e)[1] >= (p1.protKg || 2) * p1.kg * 0.95) pts += 50; if (new Set(j.e.map((e) => e.r)).size >= 2) pts += 20; if (j.m) pts += 10; }
  let n = 1; while (125 * (n + 1) * n <= pts) n++; return Math.max(0, seuil(n) - nouveaux);
}
