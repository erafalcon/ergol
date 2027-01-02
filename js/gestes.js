// Gestes de l'entraîneur : ce que font les boutons des conseils. Aucun affichage ici, l'écran annonce le résultat.
import { S, D, mettre, oter, ecrireProfil, ecrireJour, semaine, assurer, changerSemaine, changerCible, plusTard } from './store.js';
import { cle, plus, lundi } from './dates.js';
import * as E from './entrainement.js';
import { rejuger } from './calc.js';
const RE = () => D.regles.entrainement, seance = (W, c) => W.seances.find((s) => s.c === c);

export const deplacer = (c, d, garder) => changerSemaine((W) => { const s = seance(W, c); if (!s) return; if (garder) W.seances = W.seances.map((q) => (q !== s && q.d === d && !q.fac && !S.seances.some((x) => x.d === d && x.type === 'muscu') ? { ...q, d: s.d } : q)); const t = seance(W, c); t.d = d; delete t.saut; if (t.fac) t.oui = 1; W.seances.sort((a, b) => (a.d < b.d ? -1 : 1)); });
export const sauter = (c, raison = 'choix') => changerSemaine((W) => { const s = seance(W, c); if (s) s.saut = raison; });
export const confirmerBonus = (oui) => changerSemaine((W) => { const s = W.seances.find((q) => q.fac); if (s) oui ? (s.oui = 1) : delete s.oui; });
export const sportLe = (d, joue) => changerSemaine((W) => { W.sport = joue ? [...new Set([...W.sport, d])].sort() : W.sport.filter((x) => x !== d); }, d);
export async function malade(d, oui) { await ecrireJour(d, { malade: oui || undefined }); const W = semaine(d); if (W) await changerSemaine((w) => { for (const s of w.seances) if (s.d === d && !S.seances.some((x) => x.d === d && x.type === 'muscu')) { if (oui) s.saut = 'maladie'; else if (s.saut === 'maladie') delete s.saut; } }, d); if (oui) await ecrireProfil({ ...S.profil, suspendu: plus(d, D.regles.nutrition.eau_jours) }); }
export async function alleger(v) { await changerSemaine((W) => { if (v === 'report') { W.allege = false; W.report = (W.report || 0) + 1; delete W.auto; } else if (v) { W.allege = true; W.vu = 1; } else delete W.allege; }); }
export async function debloquer(x) { const autre = E.enDeblocage(S.profil), q = S.profil.debloques?.[x]; if ((autre && autre !== x) || q?.palier > 0 || q?.pause > cle() || E.gardes(S.seances, D).epaule) return false; const h = S.seances.filter((s) => s.type === 'muscu').flatMap((s) => s.exos.filter((f) => f.x === x && f.s.length)).at(-1); await ecrireProfil({ ...S.profil, debloques: { ...(S.profil.debloques || {}), [x]: { palier: 1, ok: 0, ...(h ? { ref: E.poidsTravail(h.s).kg } : {}) } } }); await changerSemaine(() => {}); return true; }
// La personne recule elle-même d'un palier, ou garde le remplaçant.
export async function palier(x, quoi) { const q = S.profil.debloques?.[x]; if (!q) return; await ecrireProfil({ ...S.profil, debloques: { ...S.profil.debloques, [x]: { ...q, ok: 0, palier: quoi === 'stop' ? 0 : Math.max(1, q.palier - 1) } } }); await changerSemaine(() => {}); }
// « Toujours » : gardé sous l'exercice du programme. Choisir celui du programme efface le remplacement.
export async function remplacer(base, x) { const R = { ...(S.profil.remplace || {}) }; if (!x || x === base) delete R[base]; else R[base] = x; await ecrireProfil({ ...S.profil, remplace: R }); await changerSemaine(() => {}); }
// Une pause d'urgence se lève seulement par la personne. La première séance ensuite est facile.
export async function lever(k) { const { [k]: _, ...A } = S.profil.arrets || {}; await ecrireProfil({ ...S.profil, arrets: A, levees: { ...(S.profil.levees || {}), [k]: cle() } }); await changerSemaine(() => {}); }
export async function arreter(A) { if (!Object.keys(A).length) return; await ecrireProfil({ ...S.profil, arrets: { ...(S.profil.arrets || {}), ...A } }); await changerSemaine(() => {}); }
// Lendemain « pire » : un exercice en déblocage recule d'un palier, sauf s'il a déjà reculé pour cette séance. Les autres repartent plus légers.
export async function lendemain(id, r) {
  const s = S.seances.find((q) => q.id === id); if (!s) return null; await mettre('seances', { ...s, lendemain: r, lendemainLe: cle() }); if (r !== 'pire') return null; const mal = (x) => (s.douleur || []).some((d) => d.x === x && E.forte(d));
  const f = s.exos.find((q) => S.profil.debloques?.[q.x]?.palier && (q.palier || mal(q.x)) && !(s.pal || []).some((p) => p.x === q.x && p.ap.palier < p.av.palier)); if (f) await ecrireProfil({ ...S.profil, debloques: E.reculer(S.profil.debloques, f.x, cle(), RE()) }); await changerSemaine(() => {});
  if (f) return { x: f.x, palier: true }; const d = (s.douleur || []).find((q) => q.x && E.forte(q)); return d ? { x: d.x, a: E.questionDouleur(s).a } : null;
}
export const pause = () => { const a = cle(); return ecrireProfil({ ...S.profil, pause: { de: a, a: plus(a, 9) } }); };
export const ajouterVolume = async (m) => { await ecrireProfil({ ...S.profil, extra: { ...(S.profil.extra || {}), [m]: 1 }, extraLe: cle() }); await changerSemaine(() => {}); };

// Heures d'une activité : elle finit maintenant si c'est aujourd'hui, sinon vers 19 h ce jour-là. Une activité corrigée garde ses heures si le jour ne change pas.
export function horaire(d, min, vieux) { if (vieux?.d === d) return { d, t0: vieux.t0, t1: vieux.t0 + min * 6e4 }; if (d === cle()) { const t1 = Date.now(), t0 = t1 - min * 6e4; return { d: cle(new Date(t0)), t0, t1 }; } const [a, m, j] = d.split('-').map(Number), t1 = new Date(a, m - 1, j, 19).getTime(); return { d, t0: t1 - min * 6e4, t1 }; }
// Dose de la semaine : ce qui a été fait si la séance s'est arrêtée, ce qui était prévu sinon.
const doser = (W, s) => { const t = s.c && seance(W, s.c); if (!t) return; delete t.saut; delete t.arret; if (s.arret) t.vol = E.volumeExos(s.exos.map((f) => ({ x: f.x, n: f.s.length, ech: f.ech })), D.exo); else if (s.vol) t.vol = s.vol; else delete t.vol; };
// Fin de séance : paliers, pauses d'urgence, journal, dose. Rejouable sans rien compter deux fois si une écriture échoue en chemin.
export async function finirSeance(s) {
  const deja = S.seances.find((q) => q.id === s.id); let info = null, deb = null;
  if (!deja) { const r = E.suivreDeblocage(S.profil.debloques, s, RE(), !!E.gardes([...S.seances, s], D, s.d).epaule), av = S.profil.debloques || {}; info = r.info; const pal = Object.keys(r.debloques).filter((x) => r.debloques[x] !== av[x]).map((x) => ({ x, av: av[x], ap: r.debloques[x] })); if (pal.length) { s = { ...s, pal }; deb = r.debloques; } } else s = deja;
  const A = E.nouveauxArrets(s), pal = deb || Object.fromEntries((s.pal || []).map((p) => [p.x, p.ap])); await mettre('seances', s);
  if (Object.keys(pal).length || Object.keys(A).length) await ecrireProfil({ ...S.profil, ...(Object.keys(pal).length ? { debloques: { ...(S.profil.debloques || {}), ...pal } } : {}), ...(Object.keys(A).length ? { arrets: { ...(S.profil.arrets || {}), ...A } } : {}) });
  await changerSemaine((W) => doser(W, s), s.d); if (Object.keys(A).length) await changerSemaine(() => {}); return info;
}
// Séance retirée du journal : la dose prévue revient, et le palier gagné ou perdu ce jour-là aussi, si rien ne l'a changé depuis.
const meme = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function paliers(s, de, a) { const P = (s.pal || []).filter((p) => meme(S.profil.debloques?.[p.x], p[de])); if (P.length) await ecrireProfil({ ...S.profil, debloques: { ...S.profil.debloques, ...Object.fromEntries(P.map((p) => [p.x, p[a]])) } }); }
// Après un changement de programme, une séance supprimée ne doit pas laisser derrière elle une séance de l'ancien.
const remettrePlan = (s) => (lundi(s.d) === lundi(cle()) ? assurer() : null);
let retiree = null; // le plan d'avant, pour qu'« Annuler » le rende tel quel si rien n'a changé depuis
export async function supprimerSeance(s) { const W0 = structuredClone(semaine(s.d) || null); await oter('seances', s.id); await paliers(s, 'ap', 'av'); await changerSemaine((W) => { const t = s.c && seance(W, s.c); if (t && !S.seances.some((q) => q.d >= W.id && q.d <= plus(W.id, 6) && E.codeDe(q) === s.c)) delete t.vol; }, s.d); await remettrePlan(s); retiree = { id: s.id, W: W0, P: S.profil, n: S.seances.length, apres: JSON.stringify(semaine(s.d)) }; }
export async function remettreSeance(s) { const r = retiree, W = r?.id === s.id && r.P === S.profil && r.n === S.seances.length && r.apres === JSON.stringify(semaine(s.d)) ? r.W : null; retiree = null; await mettre('seances', s); await paliers(s, 'av', 'ap'); await changerSemaine((W) => doser(W, s), s.d); await remettrePlan(s); if (W) await changerSemaine((X) => { for (const k of Object.keys(X)) delete X[k]; Object.assign(X, structuredClone(W)); }, s.d); }
export async function corrigerSeance(s) { const n = rejuger({ ...s, exos: s.exos.filter((f) => f.s.length) }, S.seances, D.exo); await mettre('seances', n); await changerSemaine((W) => doser(W, n), n.d); return n; }
export async function executer(a) {
  const [n, r = ''] = a.split(/:(.*)/s), [x, y, z] = r.split('|');
  switch (n) {
    case 'plus-tard': return plusTard(x, y); case 'cible': return changerCible(x, y, z); case 'alleger': return alleger(x === 'report' ? x : x === '1'); case 'vu-semaine': return changerSemaine((W) => { W.vu = 1; });
    case 'placer': return deplacer(x, y); case 'sauter': return sauter(x); case 'pause': return pause(); case 'debloquer': return debloquer(x); case 'lendemain': return lendemain(x, y); case 'volume': return ajouterVolume(x); case 'gueri': return malade(x, false); case 'lever': return lever(x);
    default: return undefined;
  }
}
export const purs = new Set(['plus-tard', 'cible', 'alleger', 'vu-semaine', 'placer', 'sauter', 'pause', 'debloquer', 'lendemain', 'volume', 'gueri', 'lever']);
