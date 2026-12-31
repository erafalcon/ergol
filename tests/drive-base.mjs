// Mise en place commune aux tests de Drive : fausse fenêtre de Google, faux Drive, téléphone fictif.
import assert from 'node:assert/strict'; import { S, D, st, regler, nouveau } from './moteur.mjs'; import { FauxDrive, PORTEE, JETON, MOI, AUTRE, jetonDe } from './faux-google.mjs';
import { exporter } from '../js/sauvegarde.js'; import * as G from '../js/drive.js';
export { S, D, st, regler, G, PORTEE, JETON, MOI, AUTRE, jetonDe, exporter };
const reseau = globalThis.fetch; export const N = { onLine: true, userActivation: { isActive: true } }; Object.defineProperty(globalThis, 'navigator', { value: N, configurable: true });
G.REGLE.attentes = [1, 1, 1]; G.REGLE.rouvrir = 0;
export const X = { d: null, fen: null, demandes: [], options: [], lent: null };
globalThis.fetch = async (u, o = {}) => { if (!String(u).startsWith('https:')) return reseau(u); X.options.push([String(u), o]); const b = o.body == null ? '' : typeof o.body === 'string' ? o.body : Buffer.from(await o.body.arrayBuffer()); if (X.lent) await X.lent(String(u), o); let r; try { r = X.d.repondre(o.method || 'GET', String(u), o.headers, b); } catch { throw new TypeError(`fetch ${JETON}`); } return new Response(r.corps, { status: r.code, headers: r.entetes }); };
// X.fen : ce que fait la fenêtre de Google. Une fonction reçoit les réglages et répond à sa façon.
export const accorde = (compte = MOI) => (c) => c.callback({ access_token: jetonDe(compte), expires_in: 3599, scope: PORTEE });
export const poserGoogle = () => { globalThis.google = { accounts: { oauth2: { initTokenClient: (c) => ({ requestAccessToken: (o) => { X.demandes.push({ ...c, ...o }); queueMicrotask(() => X.fen(c)); } }), revoke: () => { throw new Error('jamais'); } } } }; };
export const M = (n, k = 'm') => Array.from({ length: n }, (_, i) => ({ id: `${k}${i}`, d: '2026-01-05', t: i, r: 'dej', f: 'x', n: 'Repas fictif', g: 100, p: [100, 10, 10, 1, 0] }));
export const Se = (n, k = 's') => Array.from({ length: n }, (_, i) => ({ id: `${k}${i}`, d: '2026-01-05', t0: i, t1: i + 1, type: 'sport', nom: 'S', rpe: 5 }));
export const instantane = async () => { const o = JSON.parse(JSON.stringify(exporter(S))); return { le: Date.now(), resume: G.resumer(o), ids: G.identifiants(o), blob: new Blob([JSON.stringify(o)]) }; };
export async function debut(n = 20, relie = true) { X.lent = null; await G.delier(); await nouveau({ sexe: 'n', naissance: 1991, cm: 176, kg: 84, gym: 4, experience: 'plus_1', equipement: 'gym_complet' }, '2026-01-05'); regler('2026-01-05T18:00:00'); localStorage.removeItem('ergol.drive'); localStorage.removeItem('ergol.drive.ids'); X.d = new FauxDrive(); X.fen = accorde(); X.demandes = []; X.options = []; N.onLine = true; N.userActivation.isActive = true; delete N.locks; poserGoogle(); if (n) await st.mettre('entrees', M(n)); if (relie) await G.relier(); }
export const copier = () => G.copier(instantane), J = (f) => JSON.parse(f.contenu), repas = (c) => X.d.fichiers('copie', c).map((f) => J(f).entrees.length), dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
export const code = (c) => (x) => { assert.equal(x.code, c); assert.ok(x instanceof G.ErrDrive); assert.ok(!`${x.message}${x.stack}${G.mot(x)}`.includes(JETON), 'jeton dans une erreur'); assert.ok(G.MOTS[c].length > 10 && !/texte interne/.test(G.mot(x))); return true; };
