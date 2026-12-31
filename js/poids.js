// Poids visé : la ligne objectif, sa vitesse et ce qu'on en dit. Fonctions pures, en kg et en dates locales. Testées dans tests/poids.test.mjs.
// but : { v: poids visé, de: tendance au départ, d: jour du départ, r: kg par semaine (positif), a: dernier jour, si un autre objectif l'a remplacé }
import { plus, ecart } from './dates.js';
const borne = (x, a, b) => Math.min(b, Math.max(a, x)), KCAL_KG = 7700;
export const IMC_MIN = 18.5;
export const poidsMin = (cm) => IMC_MIN * (cm / 100) ** 2;
export const maintien = (b) => Math.abs(b.v - b.de) < 0.25;
// Vitesse permise, en kg par semaine : les bornes viennent des règles de nutrition (perte de 0,25 à 0,7 % du poids par semaine). La prise suit la moitié.
export function vitesses(kg, vise, R) { const f = vise > kg ? 0.5 : 1; return { min: 0.05, bas: (kg * R.rythme.perte_pct_min * f) / 100, max: (kg * R.rythme.perte_pct_max * f) / 100 }; }
// Vitesse proposée : celle du déficit (ou du surplus) réel de la cible, dans la zone permise. Sans déficit dans le bon sens, le bas de la zone.
export function vitesseProposee(kg, vise, deficit, R) { const z = vitesses(kg, vise, R), r = ((vise < kg ? deficit : -deficit) * 7) / KCAL_KG; return { r: r > z.min ? borne(r, z.min, z.max) : z.bas, duPlan: r > z.min, plafonnee: r > z.max }; }
// Un rythme nul, venu d'un fichier modifié, n'a pas de date d'arrivée.
export const arrivee = (b) => (maintien(b) || !(b.r >= 1e-3) ? null : plus(b.d, Math.ceil((Math.abs(b.v - b.de) / b.r) * 7)));
export const vitessePour = (b, date) => (Math.abs(b.v - b.de) / Math.max(1, ecart(b.d, date))) * 7;
export function ligne(b, d) { if (maintien(b)) return b.v; const f = borne((ecart(b.d, d) / 7) * b.r, 0, Math.abs(b.v - b.de)); return b.de + Math.sign(b.v - b.de) * f; }
// Tous les objectifs, l'ancien compris : chaque journée garde la ligne qui valait ce jour-là.
export const buts = (P) => [...(P.butsPoids || []), ...(P.butPoids ? [P.butPoids] : [])];
export const butDu = (P, d) => buts(P).filter((b) => b.d <= d && (!b.a || d <= b.a)).at(-1) || null;
export function changerBut(P, b) { const v = P.butPoids, l = [...(P.butsPoids || [])]; if (v && v.d < b.d) l.push({ ...v, a: plus(b.d, -1) }); return { ...P, butsPoids: l.slice(-20), butPoids: b }; }
// Ce qu'on lit : la tendance, jamais la pesée d'un seul jour. nb : jours pesés.
export function lecture(P, T, auj) {
  const n = T.length, der = T.at(-1); if (!der) return { etat: 'vide', n }; const but = P.butPoids; if (n < 4) return { etat: 'forme', n, reste: 4 - n, v: der.v, but }; if (!but) return { etat: 'libre', n, v: der.v };
  const l = ligne(but, der.d), diff = der.v - l, sens = Math.sign(but.v - but.de), m = maintien(but), atteint = !m && (der.v - but.v) * sens >= -0.05; return { etat: atteint ? 'atteint' : 'suivi', n, v: der.v, but, ligne: l, diff, sens, maintien: m, devant: m ? Math.abs(diff) <= 0.5 : diff * sens >= -0.05 };
}
