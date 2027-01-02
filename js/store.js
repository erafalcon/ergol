// État de l'application. Tout est en mémoire pour l'affichage et écrit aussitôt sur l'appareil.
import { ouvrir, effacer, BASE } from './db.js';
import { cle, ecart, plus, lundi, jours } from './dates.js';
import * as C from './calc.js';
import * as E from './entrainement.js';
import * as N from './nutrition.js';
import * as M from './motivation.js';
import { conseils } from './coach.js';
import { etatAliment } from './recherche.js';
import { migrerProfil, migrerV3, soigner, creditNiveau } from './migration.js';
import { LOTS, exporter } from './sauvegarde.js';
import { apresRestauration } from './drive.js';

export const S = { pret: false, demo: false };
export const D = {}; // données livrées avec l'app : exercices, programmes, règles, aliments
let db, bilanMemo = null;
// Un navigateur peut refuser jusqu'à la lecture de localStorage. L'app doit quand même pouvoir le dire à l'écran.
const memoire = { lire: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, ecrire: (k, v) => { try { localStorage.setItem(k, v); } catch { /* sans marque, l’autre onglet se met à jour à son prochain retour */ } }, oter: (k) => { try { localStorage.removeItem(k); } catch { /* rien à retirer */ } } };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const REGLAGES = { poids: 'lb', longueur: 'po', son: true, vibration: true, mouvement: 'auto', sansCalories: false, evites: [], vege: false, rappelPesee: true, photosSauve: false, vus: {}, sauvegardeLe: null, demarrageLe: null, tuto: false };
const lireJson = async (f) => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(f); return r.json(); };

export async function chargerDonnees() {
  const [ex, pr, re, co, rp, mu, rc] = await Promise.all(['exercices', 'programmes', 'regles', 'courants', 'repas-modeles', 'muscles', 'recettes'].map(lireJson));
  Object.assign(D, { exercices: ex.exercices, cardio: ex.cardios, sports: ex.sports, programmes: pr.programmes, listes: pr.listes, duree: pr.duree, echSport: pr.echauffement_sport, ensembles: ex.ensembles, sportMuscles: mu.sport, muscles: mu.muscles, nomMuscle: Object.fromEntries([...mu.muscles, ...mu.compteurs_non_visibles].map((m) => [m.id, m.nom])), regles: re, messages: { ...re.messages, ...E.MESSAGES }, courants: co.aliments, modeles: rp.repas, recettes: rc.recettes, notes: co.notes || {} });
  D.muscle = Object.fromEntries(D.muscles.map((m) => [m.id, m]));
  // Les exercices portent leur nom anglais partout. Le français reste cherchable.
  for (const x of D.exercices) { x.nom_fr = x.nom; x.nom = x.nom_en || x.nom; }
  D.exo = Object.fromEntries(D.exercices.map((e) => [e.id, e]));
}
let foodsP;
export const chargerAliments = () => (foodsP ||= lireJson('foods').then((j) => {
  const nom = new Map(D.courants.map(([c, n, g, syn]) => [c, [n, g, syn]]));
  D.groupes = j.groups; D.edition = j;
  D.aliments = j.foods.map(([c, n, alias, grp, k, p, g, l, f, por]) => { const q = nom.get(c); return { id: `fcen:${c}`, n: q ? q[0] : n, off: n, alias: q?.[2] ? `${alias} ${q[2]}` : alias, grp, p: [k, p, g, l, f], por, g0: q ? q[1] : por[0]?.[1] || 100, courant: !!q, etat: etatAliment(n, grp) }; });
  D.aliment = new Map(D.aliments.map((a) => [a.id, a]));
  return D.aliments;
}).catch((e) => { foodsP = null; throw e; }));

export async function ouvrirEtat() {
  S.demo = memoire.lire('ergol.mode') === 'demo';
  db?.fermer();
  db = await ouvrir(S.demo ? BASE.demo : BASE.reel, cle());
  await lireTout(); S.pret = true;
  if (S.profil && !(S.profil.v >= 2)) { const p1 = S.profil; S.profil = migrerProfil(p1); await assurer(); const b = creditNiveau(S, p1, bilan().pts); if (b) S.profil.credit = b; await ecrireProfil(S.profil); }
  if (S.profil && !(S.profil.v >= 3)) { const { P, corriges } = migrerV3(S.profil, S.seances); if (corriges.length) await mettre('seances', corriges); await ecrireProfil(P); }
  if (S.profil) { const P = soigner(S.profil); if (P !== S.profil) await ecrireProfil(P); }
  await menagePhotos(); if (S.profil) { await assurer(); await daterCibles(); } if (S.avantMaj && ecart(S.avantMaj.le, cle()) > 30) { await graver(async () => { await db.ecrire('avantMaj', null); await db.ecrire('avantMajLe', null); }); S.avantMaj = null; } if (S.copie && ecart(S.copie.le, cle()) > 14) { await graver(() => db.ecrire('avant', null)); S.copie = null; }
}
async function lireTout() {
  const N = {}; for (const l of LOTS) N[l] = await db.tout(l); N.entrees.sort((a, b) => a.t - b.t); N.seances.sort((a, b) => a.t0 - b.t0); N.mesures.sort((a, b) => a.t - b.t);
  N.profil = (await db.lire('profil')) || null; N.reglages = { ...REGLAGES, ...(await db.lire('reglages')) }; N.actif = (await db.lire('actif')) || null; const av = await db.lire('avant'); N.copie = av ? { le: av.le } : null; N.avantMaj = (await db.lire('avantMajLe')) || null;
  N.photos = await db.tout('photos'); N.brouillon = (await db.lire('brouillon')) || null; Object.assign(S, N); change();
}
export const persister = async () => { try { return (await navigator.storage?.persisted?.()) || (await navigator.storage?.persist?.()) || false; } catch { return false; } };

const change = () => { bilanMemo = cibMemo = totMemo = null; memo.clear(); };
// Valeurs lues des centaines de fois par bilan, calculées une fois par changement de données.
const memo = new Map(), une = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
/* ---------- Écritures : une à la fois, sur l'appareil d'abord, en mémoire ensuite. Un refus ne laisse donc rien de faux à l'écran. ---------- */
export class PasEnregistre extends Error { constructor(x) { super(x?.message || 'écriture refusée'); this.name = 'PasEnregistre'; this.plein = x?.name === 'QuotaExceededError'; } }
let file = Promise.resolve(); const tour = (f) => { const p = file.then(f); file = p.catch(() => {}); return p; };
const MARQUE = 'ergol.maj'; let vue = memoire.lire(MARQUE); const marquer = () => { memoire.ecrire(MARQUE, (vue = uid())); if (memoire.lire(MARQUE) == null) vue = null; };
const graver = (f, apres) => tour(async () => { try { await f(); } catch (x) { throw new PasEnregistre(x); } marquer(); apres?.(); });
// Deux onglets : chaque écriture laisse une marque. L'autre onglet la voit et relit tout avant de continuer.
export const perime = () => memoire.lire(MARQUE) !== vue;
export const relire = () => tour(async () => { vue = memoire.lire(MARQUE); await lireTout(); });
// Deux touches rapides lisent la même mémoire. Chaque écriture n'apporte donc que ce qu'elle change, posé sur l'état du moment où vient son tour.
// Quand la nouvelle valeur dépend de l'ancienne (une liste où l'on ajoute), passer une fonction : elle est calculée à son tour, jamais avant.
const pareil = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
function poserSur(present, lu, voulu) { if (!present || !lu || !voulu) return voulu; const r = { ...present }; for (const k of new Set([...Object.keys(lu), ...Object.keys(voulu)])) if (!pareil(lu[k], voulu[k])) { if (voulu[k] === undefined) delete r[k]; else r[k] = voulu[k]; } return r; }
export const ecrireProfil = (p) => { const lu = S.profil && { ...S.profil }; let n; return graver(() => { n = typeof p === 'function' ? p(S.profil) : poserSur(S.profil, lu, p); return db.ecrire('profil', n); }, () => { S.profil = n; change(); }); };
export const ecrireReglages = (x) => { let r; return graver(() => { r = typeof x === 'function' ? x(S.reglages) : x; return db.ecrire('reglages', { ...S.reglages, ...r }); }, () => { Object.assign(S.reglages, r); if ('sansCalories' in r || 'vus' in r || 'poids' in r) change(); }); };
// Photo prise et pas encore classée. Elle survit à la fermeture de l'app pendant qu'on est dans une autre.
export const ecrireBrouillon = (b) => graver(() => db.ecrire('brouillon', b), () => { S.brouillon = b; });
export const ecrireActif = (a) => graver(() => db.ecrire('actif', a), () => { S.actif = a; });
export function mettre(lot, x) { let l; return graver(() => { l = [].concat(typeof x === 'function' ? x() : x); const j = lot === 'entrees' && regel(l); return j ? db.ensemble({ entrees: l, jours: [j] }) : db.mettre(lot, l); }, () => { const j = lot === 'entrees' && regel(l); if (j) { S.jours = [...S.jours.filter((q) => q.id !== j.id), j]; gel = null; } for (const o of l) { const i = S[lot].findIndex((q) => q.id === o.id); if (i < 0) S[lot].push(o); else S[lot][i] = o; } if (lot === 'entrees' || lot === 'mesures') S[lot].sort((a, b) => a.t - b.t); if (lot === 'seances') S[lot].sort((a, b) => a.t0 - b.t0); change(); }); }
// Dernier repas du jour retiré, puis « Annuler » : la journée reprend la cible qu'elle avait, au lieu d'en recevoir une nouvelle.
let gel = null; const regel = (l) => (gel && l.some((o) => gel.ids.has(o.id) && o.d === gel.j.id) && jourDe(gel.j.id)?.glu == null ? { ...(jourDe(gel.j.id) || {}), ...gel.j } : null);
let otes = new Set();
export function oter(lot, id) { const s = new Set([].concat(id)); return graver(() => db.oter(lot, [...s]), () => { S[lot] = S[lot].filter((o) => !s.has(o.id)); if (lot === 'entrees') otes = s; change(); }); }
// Écrit et retire dans plusieurs lots, tout ou rien.
export function ensemble(plus, moins = {}) { return graver(() => db.ensemble(plus, moins), () => { for (const l in moins) { const s = new Set(moins[l]); S[l] = S[l].filter((o) => !s.has(o.id)); } for (const l in plus) { for (const o of plus[l]) { const i = S[l].findIndex((q) => q.id === o.id); i < 0 ? S[l].push(o) : (S[l][i] = o); } } S.entrees.sort((a, b) => a.t - b.t); change(); }); }
// Une photo que plus aucun repas ne montre part après un jour, sauf si une copie d'avant restauration peut encore la réclamer.
async function menagePhotos() { if (!S.photos.length || S.copie || S.demo !== (memoire.lire('ergol.mode') === 'demo')) return; const vues = new Set(S.entrees.map((e) => e.ph)), l = S.photos.filter((p) => !vues.has(p.id) && p.id !== S.brouillon?.ph && Date.now() - p.t > 864e5).map((p) => p.id); if (l.length) await oter('photos', l).catch(() => {}); }
// Restaurer : essai à blanc, copie des données actuelles, puis remplacement. Copie et remplacement passent ensemble, ou pas du tout.
export async function remplacerTout(o, photos) { apresRestauration(); await graver(() => db.remplacer(Object.fromEntries(LOTS.map((l) => [l, o[l]])), { profil: o.profil, reglages: { ...S.reglages, ...o.reglages }, actif: null, avant: S.profil ? { le: cle(), ...exporter(S) } : null }, photos)); await ouvrirEtat(); }
export const copieAvant = () => db.lire('avant');
// Les données telles qu'elles étaient avant la mise à jour qui a changé la base, au format d'une sauvegarde de cette époque.
export const copieMaj = async () => { const v = await db.lire('avantMaj'); if (!v) return null; const { le, ...o } = v; for (const l of LOTS) o[l] ||= []; return { app: 'ergol', schema: o.profil?.v >= 2 ? 2 : 1, date: new Date(`${le}T12:00:00`).toISOString(), demo: false, ...o }; };
export async function brut() { const o = { app: 'ergol', date: new Date().toISOString() }; for (const l of LOTS) o[l] = await db.tout(l); return { ...o, schema: 2, profil: await db.lire('profil'), reglages: await db.lire('reglages') }; }
// Fait vivre l'app avec les données du fichier, en mémoire seulement. Rend faux si un écran ne pourrait pas s'afficher.
export function essayer(o) {
  const garde = {}; for (const k of [...LOTS, 'profil', 'reglages', 'actif']) garde[k] = S[k];
  try {
    const c = structuredClone(o); for (const l of LOTS) S[l] = c[l]; S.seances.sort((a, b) => a.t0 - b.t0); S.actif = null; S.reglages = { ...garde.reglages, ...c.reglages }; S.profil = migrerV3(migrerProfil(c.profil), S.seances).P; change();
    const l = lundi(cle()); if (!semaine()) S.semaines = [...S.semaines, E.planifier(S.profil, l, D)];
    if (inconnues(semaine()).length) return false; // une séance déjà faite garde le code de son ancien programme : c'est permis
    bilan(); avisCoach((k) => k); semaineVue(); corps(); corps(plus(l, -1), false); for (const s of semaine().seances) preparer(s.c); return true;
  } catch { return false; } finally { Object.assign(S, garde); change(); }
}
export async function semer(o) { const d = await ouvrir(BASE.demo); await d.remplacer(Object.fromEntries(LOTS.map((l) => [l, o[l]])), { profil: o.profil, reglages: { ...S.reglages, ...o.reglages }, actif: null }); d.fermer(); memoire.ecrire('ergol.mode', 'demo'); await ouvrirEtat(); }
export async function retirerDemo() { memoire.oter('ergol.mode'); await ouvrirEtat(); await effacer(BASE.demo); }

/* ---------- Le plan : une semaine prévue, des journées fixées ---------- */
export const semaine = (d = cle()) => S.semaines.find((w) => w.id === lundi(d)) || null;
export const jourDe = (d) => S.jours.find((j) => j.id === d) || null;
export const ecrireJour = (d, o) => mettre('jours', () => ({ ...(jourDe(d) || { id: d }), ...o }));
const RE = () => D.regles.entrainement, RN = () => D.regles.nutrition;
export const numero = (d = cle()) => E.numeroSemaine(S.profil, S.seances, d, RE());
export const contexte = (d = cle()) => ({ num: numero(d), auj: d, seances: S.seances, jours: S.jours, W: semaine(d), u: S.reglages.poids, pas: S.reglages.pas, forme: jourDe(d)?.forme });
export const preparer = (code, o = {}) => E.prescrire(S.profil, D, code, { ...contexte(), ...o });
// Séances encore à faire que le programme du profil ne connaît pas.
const inconnues = (W) => (W ? E.etatSemaine(W, S.seances, cle()).filter((s) => !s.fait && s.d >= cle() && !E.infoSeance(S.profil, D, s.c)) : []);
// Crée le plan de la semaine au premier passage, fixe les journées passées et garde le volume prévu.
export async function assurer() {
  const P = S.profil, auj = cle(), l = lundi(auj); if (!P) return; let W = semaine(auj); if (inconnues(W).length) { await replanifier(); W = semaine(auj); } // app fermée entre deux écritures
  if (P.pause && P.pause.a < auj) { const { pause, ...r } = P; await ecrireProfil({ ...r, pausesFaites: [...(P.pausesFaites || []), pause.a], depuisDeficit: auj }); }
  if (!W) { const av = S.semaines.find((w) => w.id === plus(l, -7)); W = E.planifier(P, l, D, P.depuis > l ? P.depuis : l); if (E.allegementDu(P, S.seances, S.semaines, l, RE())) Object.assign(W, { allege: true, auto: true }); if (av?.report && !av.allege) W.report = av.report; }
  await garderSemaine(W); for (const d of jours(l, plus(auj, -1))) { const j = jourDe(d); if (d >= (P.depuis || l) && j?.glu == null) await figer(d); }
}
const garderSemaine = (W) => mettre('semaines', () => calculerSemaine(structuredClone(typeof W === 'function' ? W() : W)));
function calculerSemaine(W) { const auj = cle(), ici = W.id === lundi(auj); if (ici) E.marquerArrets(W, S.profil, D, S.seances, auj); W.prevu = E.volumePrevu(S.profil, D, W, { ...contexte(ici ? auj : plus(W.id, 6)), W }); return W; }
// d : une journée de la semaine à changer. Une séance commencée dimanche soir compte pour la semaine où elle a commencé.
export const changerSemaine = async (f, d = cle()) => { if (perime()) await relire(); if (!semaine(d) && lundi(d) === lundi(cle())) await assurer(); if (!semaine(d)) return; await garderSemaine(() => { const W = structuredClone(semaine(d)); f(W); return W; }); };
// Le programme ou les jours ont changé : ce qui est fait reste, le reste se replace.
export async function replanifier() {
  const P = S.profil, auj = cle(), l = lundi(auj), A = semaine(), faits = A ? E.etatSemaine(A, S.seances, auj).filter((s) => s.fait).map(({ fait, etat, ...s }) => ({ ...s, d: fait.d })) : [], prises = new Set(faits.map((s) => s.d)), de = faits.length || P.depuis > l ? (prises.has(auj) ? plus(auj, 1) : auj) : l;
  const N1 = E.planifier(P, l, D, l), reste = N1.seances.filter((s) => !faits.some((f) => f.c === s.c) && s.d >= de && !prises.has(s.d)); const W = { ...N1, seances: [...faits, ...(faits.length ? reste : E.planifier(P, l, D, de).seances)].sort((a, b) => (a.d < b.d ? -1 : 1)), ...(A?.allege ? { allege: true, auto: A.auto } : {}) }; for (const s of W.seances) { const q = A?.seances.find((y) => y.c === s.c); if (q?.saut && !q.arret) s.saut = q.saut; if (q?.oui) s.oui = 1; } await garderSemaine(W);
}
export const typeDu = (d) => E.typeJour(d, semaine(d) || (d >= lundi(cle()) ? E.planifier(S.profil, lundi(d), D) : null), S.seances, jourDe(d)?.type);
// Glucides de la semaine : le type de chaque journée déplace l'énergie. Une journée est fixée au premier repas noté.
export function glucidesDe(d = cle()) { const l = lundi(d), c = mesCibles(); if (fixe()) return Object.fromEntries(jours(l, plus(l, 6)).map((k) => [k, c.glu])); return N.glucidesSemaine(c, jours(l, plus(l, 6)).map((k) => ({ d: k, type: typeDu(k), fige: jourDe(k)?.glu ?? null, moy: jourDe(k)?.moy })), RN()); }
// ci : les cinq cibles de la journée, pour que le pourcentage d'hier se lise avec la cible d'hier.
const cinq = (d) => { const c = mesCibles(); if (c.sans) return {}; const f = N.cibleJour(c, glucidesDe(d)[d], fixe()); return { ci: [f.kcal, f.prot, f.glu, f.lip, (S.profil.manuel?.fib ? c.fib : fibresDe(d)) ?? null] }; };
const cibles = (d) => { const c = mesCibles(), fb = c.sans ? null : fibresDe(d); return { pm: c.protMin || 0, pr: c.prise || 0, ...(fb == null ? {} : { fb }) }; };
export const figer = (d) => ecrireJour(d, { type: typeDu(d), glu: glucidesDe(d)[d], moy: mesCibles().glu, ...cibles(d), ...cinq(d) });
// À chaque ajout : fixe la journée la première fois, puis garde les cibles du moment tant que la journée est en cours.
export async function suivreCible(d) { const j = jourDe(d); if (j?.glu == null) return figer(d); const c = d === cle() && cinq(d); if (c?.ci && JSON.stringify(c.ci) !== JSON.stringify(j.ci)) await ecrireJour(d, c); }
// Journées notées avant que les cibles soient gardées avec elles : elles prennent celles d'aujourd'hui, une seule fois, et n'en changent plus.
async function daterCibles() { const J = new Map(S.jours.map((j) => [j.id, j])), l = [...new Set(S.entrees.map((e) => e.d))].filter((d) => J.get(d)?.pm == null); if (l.length && !mesCibles().sans) await mettre('jours', l.map((d) => ({ ...(J.get(d) || { id: d }), ...cibles(d) }))).catch(() => {}); }
export async function degeler(d) { if (d === cle() && jourDe(d)?.glu != null && !S.entrees.some((e) => e.d === d)) { const { type, glu, moy, pm, pr, fb, ci } = jourDe(d); gel = { ids: otes, j: { id: d, type, glu, moy, ...(pm == null ? {} : { pm }), ...(pr == null ? {} : { pr }), ...(fb == null ? {} : { fb }), ...(ci ? { ci } : {}) } }; await ecrireJour(d, { type: undefined, glu: undefined, moy: undefined, pm: undefined, pr: undefined, fb: undefined, ci: undefined }); } }
export const cibleDu = (d) => { const c = mesCibles(), f = N.cibleJour(c, glucidesDe(d)[d], fixe()), ci = d < cle() && !c.sans && jourDe(d)?.ci; if (ci) Object.assign(f, { kcal: ci[0], prot: ci[1], glu: ci[2], lip: ci[3], fib: ci[4] }); return { ...f, type: typeDu(d) }; };
const fixe = () => S.profil.manuel?.glu != null && !mesCibles().sans;
// Écart de la semaine avec le total prévu, en kcal. Nul tant qu'aucune journée fixée n'a changé la donne.
export const ecartDe = (d = cle()) => { const l = lundi(d); return fixe() ? 0 : N.ecartSemaine(mesCibles(), jours(l, plus(l, 6)).map((k) => ({ d: k, fige: jourDe(k)?.glu ?? null, moy: jourDe(k)?.moy })), glucidesDe(d)); };

// Aperçu d'un plan qui n'est pas encore enregistré : une semaine pleine, avec les types de journée et les glucides.
export function apercu(P) {
  const avant = S.profil; S.profil = P; change(); try { const l = lundi(cle()), c = mesCibles(), W = E.planifier(P, l, D), J = jours(l, plus(l, 6)).map((d) => ({ d, type: E.typeJour(d, W, []), seance: W.seances.find((s) => s.d === d) || null })), g = N.glucidesSemaine(c, J, RN()); return { c, W, J: J.map((j) => ({ ...j, glu: g[j.d] })) }; } finally { S.profil = avant; change(); }
}
export const semaineVue = (auj = cle()) => { const l = lundi(auj), W = semaine(auj), g = glucidesDe(auj), et = E.etatSemaine(W, S.seances, auj); return jours(l, plus(l, 6)).map((d) => ({ d, type: typeDu(d), glu: g[d], seance: et.find((s) => (s.fait ? s.fait.d : s.d) === d && s.etat !== 'saut') || null, fait: S.seances.some((s) => s.d === d), sport: !!W?.sport.includes(d) || S.seances.some((s) => s.d === d && s.type === 'sport') })); };

/* ---------- Valeurs dérivées, recalculées seulement quand les données changent ---------- */
export function poidsActuel() { const m = C.moyenneMobile(C.points(S.mesures, 'poids')); return m.length ? m[m.length - 1].v : S.profil?.kg; }
export const nbGym = (P) => E.choisir(P, D).n;
const profilCalc = () => { const P = S.profil, n = E.joursSport(P).length; return { sexe: P.sexe, ans: C.age(P.naissance, P.naissanceMois), cm: P.cm, quotidien: P.quotidien, objectif: P.objectif, gym: nbGym(P), sport: n, minutes: P.minutes || 60, articulation: E.aModule(P, 'epaule') || E.aModule(P, 'genou'), sante: P.sante, protKg: P.protKg }; };
// La cible ne tremble pas avec la balance : le poids de calcul bouge par pas de 2 kg.
const kgCalc = () => une('kg', () => { const P = S.profil, k = poidsActuel() || P.kg; return P.kg + 2 * Math.trunc((k - P.kg) / 2); });
let cibMemo = null;
export function mesCibles() {
  if (cibMemo) return cibMemo; const P = S.profil, m = P.manuel, cal = { ...(P.cal || {}), ...(m?.kcal ? { kcal: m.kcal, main: true } : {}), pause: !!P.pause }, calcule = N.cibles(profilCalc(), kgCalc(), RN(), { ...(P.cal || {}), pause: !!P.pause }), c = N.cibles(profilCalc(), kgCalc(), RN(), cal);
  const f = { ...N.manuelle(c, m, RN(), !!P.pause), calcule }; f.fibBut = c.fibBut;
  if (!c.sans && !m?.fib) f.fib = fibresDe(cle()); return (cibMemo = f);
}
const totaux = () => { const T = {}; for (const e of S.entrees) { const t = (T[e.d] ||= [0, 0, 0, 0, 0]); C.macros(e.p, e.g).forEach((v, i) => { t[i] += v; }); } return T; };
// Une photo sans chiffres rend la journée incomplète, même cochée : elle ne sert ni à la cible, ni aux points de journée.
export const aCompleter = (d) => S.entrees.filter((e) => e.ac && (!d || e.d === d));
export const complets = () => une('complets', () => { const x = new Set(aCompleter().map((e) => e.d)); return new Set(S.jours.filter((j) => j.complet && !x.has(j.id)).map((j) => j.id)); });
let totMemo = null; const tot = () => (totMemo ||= totaux());
const fibresDe = (d) => N.cibleFibres(une('fib', () => N.cibles(profilCalc(), kgCalc(), RN()).fibBut), tot(), complets(), d, RN());
export const sansCal = () => !!S.reglages.sansCalories || !!mesCibles().sans;
export function bilan() {
  const auj = cle(); if (bilanMemo?.auj === auj) return bilanMemo; const cib = cibleDu(auj), W = semaine(), credit = S.profil.credit || 0;
  const J = M.parJour(S, { cib, semaines: S.semaines, jours: S.jours, auj, depuis: S.profil.depuis, pauses: S.profil.pausesFaites, fibres: fibresDe, sans: !!cib.sans }), pts = M.totalPoints(J, credit), sem = M.semainesReussies(J, S.semaines, auj);
  const complets19 = S.semaines.filter((w) => corps(w.id, false).complet).length + (S.semaines.length ? 0 : corps(auj, false).complet ? 1 : 0);
  return (bilanMemo = { auj, cib, J, pts, niv: M.niveau(pts), serie: M.serie(J, auj), semaines: sem, defi: M.defi(J, W, auj, sansCal()), med: M.medailles(S, J, { auj, semaines: S.semaines, exo: D.exo, complets: complets19 }), recomp: tendance(), jour: J[auj]?.tot ? J[auj] : { e: [], s: [], m: 0, tot: [0, 0, 0, 0, 0], repas: 0, pts: 0 } });
}
const tendance = () => { const auj = cle(); return { taille: C.variation(C.points(S.mesures, 'taille'), auj), poids: C.variation(C.moyenneMobile(C.points(S.mesures, 'poids')), auj), force: E.tendanceForce(S.seances, D.exo, auj) }; };

// Total d'une journée, avec un repas en plus et un autre en moins : sert aux graphiques en direct.
export const totalJour = (d, sauf) => C.somme(S.entrees.filter((e) => e.d === d && e.id !== sauf));
export const tendancePoids = () => C.moyenneMobile(C.points(S.mesures, 'poids'));

/* ---------- L'entraîneur ---------- */
const suspendu = () => { const abs = E.absence(S.seances, cle(), RE()); return [S.profil.suspendu, abs && abs.niveau !== 'court' ? plus(abs.depuis, RN().eau_jours) : null].filter(Boolean).sort().at(-1); };
// Où en est l'ajustement automatique de la cible, pour le dire à l'écran. La santé passe avant tout : rien à relancer.
export function etatAjustement() {
  const P = S.profil, c = mesCibles(); if (c.sans) return { etat: 'sans' }; if (N.bloquants(c.drapeaux).length) return { etat: 'sante' }; if (N.energieFixee(P.manuel, c)) { const m = N.relancer(P.manuel, c.calcule, RN(), !!P.pause); return { etat: 'arrete', kcal: N.manuelle(c.calcule, m, RN(), !!P.pause).kcal, garde: m }; } if (P.pause) return { etat: 'pause', a: P.pause.a };
  const a = N.ajuster({ poids: C.points(S.mesures, 'poids'), tot: tot(), complets: complets(), auj: cle(), debut: P.depuis || cle(), c, entretien: P.cal?.entretien || c.calcule.entretien, deficit: (e) => e - N.cibles(profilCalc(), kgCalc(), RN(), { entretien: e }).kcal, dernier: P.cal?.d, suspendu: suspendu() }, RN());
  return { etat: 'actif', dans: a.dans || 0, manque: a.manque || [], quoi: a.etat };
}
// Relance en un toucher. Les protéines, lipides et fibres choisis à la main restent, sauf s'ils fixaient eux-mêmes l'énergie.
export const relancerAjustement = () => ecrireProfil((P) => { const m = N.relancer(P.manuel, mesCibles().calcule, RN(), !!P.pause), { manuel, ...r } = P; return m ? { ...r, manuel: m } : r; });
export function avisCoach(nomArt) {
  const P = S.profil, auj = cle(), c = mesCibles(), susp = suspendu(), ent = P.cal?.entretien || c.calcule.entretien;
  return conseils({ auj, P, D, W: semaine(), semaines: S.semaines, jours: S.jours, seances: S.seances, tot: tot(), complets: complets(), poids: C.points(S.mesures, 'poids'), taille: C.points(S.mesures, 'taille'), c, entretien: ent, defFn: (e) => e - N.cibles(profilCalc(), kgCalc(), RN(), { entretien: e }).kcal, cal: P.cal || {}, debut: P.depuis || auj, suspendu: susp, sansBaisse: (P.histo || []).some((h) => h.raison === 'rapide' && ecart(h.d, auj) < 28), energieFixee: N.energieFixee(P.manuel, c), sansCalories: sansCal(), nomArt, vu: (id) => (S.reglages.vus?.[id] || '') > auj });
}
export const plusTard = (id, n) => ecrireReglages((r) => ({ vus: { ...Object.fromEntries(Object.entries(r.vus || {}).filter(([, d]) => d > cle())), [id]: plus(cle(), +n) } }));
export async function changerCible(kcal, raison, entretien) { const P = S.profil, de = mesCibles().kcal; const m = P.manuel && { ...P.manuel, ...(P.manuel.kcal ? { kcal: +kcal } : {}) }; if (m?.glu != null && m.lip != null) delete m.glu; await ecrireProfil({ ...P, ...(m ? { manuel: m } : {}), cal: { ...(P.cal || {}), kcal: +kcal, ...(entretien ? { entretien: +entretien } : {}), d: cle(), raison }, histo: [...(P.histo || []), { d: cle(), de, a: +kcal, raison }].slice(-20) }); }
// Un nouvel objectif repart de l'entretien connu, sans garder l'ancienne cible.
export function nouvelObjectif(P, o) { const def = (k) => ['gras', 'leger'].includes(k); return { ...P, objectif: o, cal: P.cal?.entretien ? { entretien: P.cal.entretien } : {}, depuisDeficit: def(o) ? (def(P.objectif) && P.depuisDeficit) || cle() : null }; }

export const sauvegardeDue = () => { if (S.demo || !S.entrees.length && !S.seances.length) return false; const r = S.reglages.sauvegardeLe; const premier = [...S.entrees, ...S.seances].reduce((a, x) => (x.d < a ? x.d : a), cle()); return ecart(r || premier, cle()) >= 7; };

// Le corps de la semaine : séances terminées et exercices déjà confirmés de la séance en cours. La dose suit le plan de cette semaine-là.
export function corps(jour = cle(), actif = true) { const l = actif && S.actif ? [...S.seances, { ...S.actif, d: cle(new Date(S.actif.t0)), encours: true }] : S.seances, W = semaine(jour), v = W?.prevu, W2 = C.lumieres(l, D.exo, D.muscles, jour, v && Object.keys(v).length ? v : null); W2.A = C.affichees(W2.L); W2.part = C.partCorps(W2); return W2; }

/* Unités d'affichage : tout est stocké en kg et en cm. */
export const uP = () => S.reglages.poids, uL = () => S.reglages.longueur;
export const versL = (v) => (uL() === 'po' ? v * 2.54 : v), deL = (cm) => (uL() === 'po' ? cm / 2.54 : cm);
