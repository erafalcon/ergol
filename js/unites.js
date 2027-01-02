// Quantités d'un aliment : grammes et onces pèsent, cuillères, millilitres et tasses mesurent un volume. Le journal garde toujours des grammes.
import { nb } from './ui.js';
export const UNITES = { g: { g: 1, nom: 'grammes' }, oz: { g: 28.35, nom: 'onces, en poids' }, tsp: { ml: 5, nom: 'cuillères à thé, 5 ml' }, tbsp: { ml: 15, nom: 'cuillères à soupe, 15 ml' }, ml: { ml: 1, nom: 'millilitres' }, tasse: { ml: 250, nom: 'tasses, 250 ml' } };
export const FRAC = [[0.25, '¼'], [0.5, '½'], [0.75, '¾']], DENSITE = [0.01, 2.5]; // grammes par ml : du persil séché au sel tassé
export const plausible = (d) => d >= DENSITE[0] && d <= DENSITE[1];
/* Grammes par ml, lus dans les portions en ml de l'aliment. Rien n'est deviné : des volumes qui se contredisent (râpé, en dés, fondu) ne donnent rien.
   « 100 ml » tout court passe avant « 100 ml haché ». note : la coupe que ce volume suppose. */
export function densite(por) {
  const G = {}; for (const [n, g] of por || []) { const m = /^(\d+(?:[.,]\d+)?)\s*ml\b[\s,]*(.*)$/i.exec(n); if (m && g > 0) (G[m[2].trim()] ||= []).push([+m[1].replace(',', '.'), g]); }
  const un = (l, max) => { const q = l.map(([ml, g]) => g / ml), [ml, g] = l.reduce((a, b) => (b[0] > a[0] ? b : a)); return Math.max(...q) / Math.min(...q) <= max && plausible(g / ml) ? g / ml : null; };
  if (G['']) { const d = un(G[''], 1.3); return d ? { d, note: '' } : null; } const l = Object.values(G).flat(); if (!l.length) return null; const d = un(l, 1.1); return d ? { d, note: Object.keys(G)[0] } : null;
}
export const parUnite = (u, d) => UNITES[u]?.g ?? (d > 0 && UNITES[u] ? UNITES[u].ml * d : null);
export const arrondir = (q) => Math.round(q * 1000) / 1000;
// « 1 ½ tbsp », « 0,33 tasse », « 45 g »
export function ecrireQte(q, u) { const e = Math.floor(q + 0.005), f = FRAC.find(([v]) => Math.abs(q - e - v) < 0.005); return `${u !== 'g' && u !== 'ml' && f ? `${e ? `${nb(e)}\u00a0` : ''}${f[1]}` : nb(q, u === 'g' || u === 'ml' ? 1 : 2)}\u00a0${u === 'tasse' && q >= 2 ? 'tasses' : u}`; }
