// Fichier de sauvegarde : l'écrire, et vérifier chaque champ avant de l'accepter. Un fichier peut être abîmé, ou avoir été modifié par quelqu'un.
import { cle, deCle } from './dates.js';
export const SCHEMA = 3; // 3 : photos de repas, repas en macros, poids visé
export const LOTS = ['entrees', 'seances', 'mesures', 'aliments', 'repas', 'semaines', 'jours'];
const NEUFS = ['semaines', 'jours']; // absents des sauvegardes de la version 1
export function exporter(S, quand = new Date()) { const o = { app: 'ergol', schema: SCHEMA, date: quand.toISOString(), demo: !!S.demo, profil: S.profil, reglages: S.reglages }; for (const l of LOTS) o[l] = S[l]; return o; }

/* ---------- Petites briques de contrôle : chacune dit vrai ou faux ---------- */
const nb = (a = 0, b = 1e7) => (v) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, temps = nb(-1e13, 1e14), txt = (n = 300) => (v) => typeof v === 'string' && v.length <= n, vrai = () => true, un = (...l) => (v) => l.includes(v);
const id = (v) => typeof v === 'string' && /^[\w:.-]{1,80}$/.test(v); // un identifiant finit dans un bouton : aucun signe HTML
const jour = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && cle(deCle(v)) === v;
const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v), liste = (f) => (v) => Array.isArray(v) && v.every(f), dico = (f) => (v) => obj(v) && Object.entries(v).every(([k, x]) => id(k) && f(x));
const vide = (f) => (v) => v == null || f(v);
const forme = (req, opt = {}) => (v) => obj(v) && Object.entries(req).every(([k, f]) => f(v[k])) && Object.entries(opt).every(([k, f]) => v[k] == null || f(v[k]));
// Ce que l'app a déjà laissé entrer doit pouvoir ressortir : les bornes d'ici sont au moins aussi larges que celles de la saisie (voir BORNES).
export const BORNES = { mesure: 300, poidsMin: 20, poids: 500, nom: 120, portion: 5000 };
const macros = (v) => Array.isArray(v) && v.length === 5 && v.every(vide(nb(0, 1e10))), aliment = { n: txt(5000), p: macros };
const art = (v) => typeof v === 'string' && /^(epaule|genou|coude|poignet|dos|hanche|cheville)(-[gd])?$/.test(v), signal = un('instable', 'urgence', 'arret', 'commotion', 'rhabdo', 'etourdissement');
const serie = forme({ kg: nb(0, 2000), r: nb(0, 5000) }, { t: temps }), douleur = forme({ a: art, n: nb(0, 10) }, { x: id, t: temps, signal });
const palier = forme({ palier: nb(0, 9) }, { ok: nb(), ref: nb(0, 2000), pause: jour }), code = (v) => typeof v === 'string' && /^\w{1,6}$/.test(v);
const unite = un('g', 'oz', 'tsp', 'tbsp', 'ml', 'tasse'), marque = un(1), PHOTO = /^data:image\/jpeg;base64,\/9j[A-Za-z0-9+/]+={0,2}$/, image = (max) => (v) => txt(max)(v) && (v.length - 23) % 4 === 0 && PHOTO.test(v), but = forme({ v: nb(1, 1000), de: nb(1, 1000), d: jour, r: nb(0, 5) }, { a: jour });
const LIGNES = {
  entrees: [forme({ id, d: jour, t: temps, r: un('dej', 'din', 'sou', 'col'), g: nb(0, 1e5), ...aliment }, { f: id, m: id, ph: id, tot: marque, ac: marque, est: marque, kc: marque, u: unite, q: nb(0, 1e5) }), 'Un repas'],
  seances: [(s) => forme({ id, d: jour, t0: temps, t1: temps, type: un('muscu', 'cardio', 'sport'), nom: txt() }, { rpe: nb(0, 10), quoi: id, c: code, prog: id, signal, lendemain: un('bien', 'pire'), lendemainLe: jour, arret: un('douleur', 'malaise'), douleur: liste(douleur), vol: dico(nb()), cardio: forme({}, { km: nb(0, 5000) }), exos: liste(forme({ x: id, s: liste(serie) }, { n: nb(0, 99), a: nb(0, 999), b: nb(0, 999), cible: nb(0, 20), rir: nb(0, 20), palier: nb(0, 9) })), pal: liste(forme({ x: id }, { av: palier, ap: palier })) })(s) && (s.type !== 'muscu' || Array.isArray(s.exos)), 'Une séance'],
  mesures: [forme({ id, d: jour, t: temps }, Object.fromEntries(['poids', 'taille', 'poitrine', 'bras', 'cuisse', 'hanches', 'cou'].map((k) => [k, nb(0, 3000)]))), 'Une mesure'],
  aliments: [forme({ id, ...aliment }, { g0: nb(), tot: marque, de: id, por: liste((p) => Array.isArray(p) && txt(5000)(p[0]) && nb()(p[1])) }), 'Un aliment'],
  repas: [forme({ id, nom: txt(5000), items: liste(forme({ g: nb(0, 1e5), ...aliment }, { f: id, tot: marque, u: unite, q: nb(0, 1e5) })) }, { r: un('dej', 'din', 'sou', 'col') }), 'Un repas favori'],
  semaines: [forme({ id: jour, seances: liste(forme({ c: code, d: jour }, { vol: dico(nb()), saut: id })), sport: liste(jour) }, { prevu: dico(nb()), report: nb(0, 99) }), 'Le plan d’une semaine'],
  jours: [forme({ id: jour }, { glu: nb(), moy: nb(), pm: nb(), pr: nb(), fb: nb(), ci: (v) => Array.isArray(v) && v.length === 5 && v.every(vide(nb(0, 1e5))), type: un('gym', 'sport', 'repos'), forme: nb(1, 5), faim: nb(1, 3) }), 'Une journée'],
};
const PROFIL1 = { cm: nb(90, 260), kg: nb(20, 500), naissance: nb(1900, 2100), sexe: un('h', 'f', 'n') };
const PROFIL2 = { ...PROFIL1, quotidien: un('assis', 'mixte', 'debout', 'physique'), objectif: un('gras', 'leger', 'maintien', 'muscle', 'stabiliser'), gym: un(2, 3, 4, 5, '4+1'), sport: forme({ jours: liste(nb(0, 6)) }, { id }), articulations: liste(art), zones: liste(un('pectoraux', 'abdos')), experience: un('debutant', 'moins_1', 'plus_1', 'retour'), equipement: un('gym_complet', 'gym_de_base', 'halteres_et_banc'), sante: liste(id) };
const PLUS = { naissanceMois: nb(1, 12), chargesNormales: un(true, false), butPoids: but, butsPoids: liste(but), depuis: jour, depuisDeficit: jour, extraLe: jour, suspendu: jour, credit: nb(), protKg: nb(0.5, 4), minutes: nb(0, 600), dureeMax: nb(0, 300), remplace: dico(id), debloques: dico(palier), calage: dico(nb(0, 6)), extra: dico(nb(0, 9)), levees: dico(jour), arrets: dico(forme({ d: jour, signal }, { a: art, id })), pausesFaites: liste(jour), pause: forme({ a: jour }, { de: jour }), manuel: forme({}, { kcal: nb(), prot: nb(), glu: nb(), lip: nb(), fib: nb() }), cal: forme({}, { kcal: nb(), entretien: nb(), d: jour, raison: id }), histo: liste(forme({ d: jour }, { de: nb(), a: nb(), raison: id })) };
const REGLAGES = { poids: un('lb', 'kg'), longueur: un('po', 'cm'), son: un(true, false), vibration: un(true, false), sansCalories: un(true, false), vege: un(true, false), rappelPesee: un(true, false), photosSauve: un(true, false), tuto: un(true, false), mouvement: un('auto', 'complet', 'reduit'), evites: liste(id), favoris: liste(id), unites: dico(un('g', 'oz', 'tsp', 'tbsp', 'ml', 'tasse')), densites: dico(nb(0.01, 2.5)), vus: dico(jour), pas: dico(nb(0.1, 100)), sauvegardeLe: jour, demarrageLe: jour, semaineVue: jour, niveauVu: nb(0, 1e5) };

// Rend un message si le fichier est refusé, sinon null. exo : la table des exercices de l'app, pour refuser un nom inconnu.
export function valider(o, exo) {
  if (!obj(o) || o.app !== 'ergol') return "Ce fichier n’est pas une sauvegarde Ergol.";
  if (!(o.schema >= 1)) return 'La version de cette sauvegarde est illisible.';
  if (o.schema > SCHEMA) return "Cette sauvegarde vient d’une version plus récente. Mets l’application à jour.";
  for (const l of NEUFS) if (o.schema < 2 && o[l] === undefined) o[l] = [];
  const vieux = !(o.profil?.v >= 2); if (!forme(vieux ? PROFIL1 : PROFIL2, PLUS)(o.profil)) return 'Le profil de cette sauvegarde est absent ou abîmé.';
  for (const l of LOTS) { const [f, nom] = LIGNES[l]; if (!Array.isArray(o[l])) return `La section « ${l} » manque dans cette sauvegarde.`; if (!o[l].every(f)) return `${nom} de cette sauvegarde est abîmé${/^Une/.test(nom) ? 'e' : ''}.`; }
  if (exo) for (const s of o.seances) for (const f of s.exos || []) if (!Object.hasOwn(exo, f.x)) return 'Cette sauvegarde contient un exercice inconnu.';
  if (exo && !vieux) for (const k of [...Object.keys(o.profil.debloques || {}), ...Object.entries(o.profil.remplace || {}).flat()]) if (!Object.hasOwn(exo, k)) return 'Cette sauvegarde contient un exercice inconnu.';
  if (o.photos != null && !(Array.isArray(o.photos) && o.photos.length <= 5000 && o.photos.every(forme({ id, d: jour, t: temps, b: image(6e6), m: image(1e5) })))) return 'Une photo de cette sauvegarde est abîmée.';
  // Un réglage d'affichage abîmé ne vaut pas un refus : il reprend sa valeur de départ.
  o.reglages = Object.fromEntries(Object.entries(REGLAGES).filter(([k, f]) => o.reglages?.[k] != null && f(o.reglages[k])).map(([k]) => [k, o.reglages[k]]));
  return null;
}
export const dateDe = (o) => { const d = new Date(o.date); return Number.isFinite(+d) ? cle(d) : null; };
