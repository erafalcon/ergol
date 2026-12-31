// Copie des données dans le Google Drive de la personne. Aucun écran ici : jeton, envoi, vérification, liste et lecture.
// Trois règles : le jeton reste en mémoire, rien n'est jamais supprimé dans Drive, et une copie n'en remplace jamais une plus complète.
import { cle, ecart, semaineIso } from './dates.js';
const CLIENT = '239044947215-0j6qqtcfo30r1bfh7sk0bpfia3mllnq7.apps.googleusercontent.com'; // identifiant public, il n'y a aucun code secret
export const PORTEE = 'https://www.googleapis.com/auth/drive.file'; // seulement les fichiers créés par Ergol
const SCRIPT = 'https://accounts.google.com/gsi/client', API = 'https://www.googleapis.com/drive/v3/files', ENVOI = 'https://www.googleapis.com/upload/drive/v3/files', CHAMPS = 'id,name,size,sha256Checksum,trashed,modifiedTime,appProperties';
export const REGLE = { attentes: [1000, 2500, 6000], simple: 5e6, max: 1e8, delai: 3e4, fenetre: 6e5, script: 2e4 }; // simple : au-delà, Google demande un envoi en deux temps

/* ---------- Erreurs : un code, jamais le texte de Google ni le jeton ---------- */
export const MOTS = {
  horsligne: 'Pas de connexion. Rien n’a changé dans ton Drive. Réessaie quand tu seras en ligne.',
  reseau: 'La connexion a coupé avant la fin. Ta copie d’avant est intacte. Réessaie dans un moment.',
  script: 'Google ne répond pas. Vérifie ta connexion, ou un bloqueur de publicité, puis réessaie.',
  bloquee: 'Le navigateur a bloqué la fenêtre de Google. Permets les fenêtres surgissantes pour Ergol dans les réglages du navigateur, puis réessaie.',
  fermee: 'La fenêtre de Google s’est fermée avant la fin. Si elle disait « Accès bloqué », ajoute ton adresse aux utilisateurs de test du projet dans Google Cloud.',
  refuse: 'Google n’a pas donné l’accès. Réessaie et touche Continuer. Si Google dit « Accès bloqué », ajoute ton adresse aux utilisateurs de test du projet dans Google Cloud.',
  portee: 'L’accès à Drive n’a pas été accordé. Recommence et coche la case qui parle de Google Drive.',
  geste: 'Google veut confirmer que c’est toi. Touche encore le bouton.',
  api: 'Google Drive n’est pas activé pour Ergol. Dans Google Cloud, active « Google Drive API », attends 5 minutes, puis réessaie.',
  quota: 'Ton Google Drive est plein. Libère de l’espace dans Drive, puis réessaie. Ta copie d’avant est intacte.',
  introuvable: 'Ce fichier n’est plus dans ton Drive. Regarde dans la corbeille de Drive.',
  occupe: 'Google Drive est débordé. Réessaie dans quelques minutes.',
  gros: 'La copie est trop lourde pour un seul envoi. Désactive les photos dans la copie, puis réessaie.',
  verif: 'La copie arrivée dans Drive n’est pas identique à celle du téléphone. Réessaie.',
  abime: 'Cette copie est abîmée ou incomplète. Rien n’a été changé. Choisis-en une autre.',
  double: 'Une copie est déjà en cours dans une autre fenêtre d’Ergol.',
  vide: 'Il n’y a encore rien à copier. Note un repas ou une séance d’abord.',
  autre: 'Google Drive a refusé la demande. Réessaie; si ça continue, délie puis relie ton Drive.',
};
export class ErrDrive extends Error { constructor(code, reprise = false) { super(code); this.name = 'ErrDrive'; this.code = code; this.reprise = reprise; } }
export const mot = (x) => MOTS[x?.code] || MOTS[x] || MOTS.autre;
// L'accès lui-même a manqué : on ne le redemande pas tout seul avant le lendemain.
export const estRefus = (x) => ['bloquee', 'fermee', 'refuse', 'portee'].includes(x?.code);

/* ---------- État propre à ce téléphone : jamais dans la sauvegarde, jamais dans la restauration ---------- */
const CLE = 'ergol.drive', NEUF = { relie: false, auto: true, photos: false }; let secours = null;
export function etat() { let o = secours; if (!o) try { o = JSON.parse(localStorage.getItem(CLE)); } catch { o = null; } return { ...NEUF, ...(o && typeof o === 'object' ? o : {}) }; }
export function noter(x) { const o = { ...etat(), ...x }; for (const k in o) if (o[k] == null) delete o[k]; try { localStorage.setItem(CLE, JSON.stringify(o)); secours = null; } catch { secours = o; } return o; }
const appareil = () => etat().appareil || noter({ appareil: Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('') }).appareil;
// Jours depuis la dernière copie, ou depuis le jour où Drive a été relié. null : pas relié.
export function age(auj = cle()) { const o = etat(), t = o.copieLe || o.relieLe; return o.relie ? (t ? Math.max(0, ecart(cle(new Date(t)), auj)) : 99) : null; }
export const autoDue = () => { const o = etat(); return o.relie && o.auto && enLigne() && o.refusLe !== cle() && !(o.copieLe && Math.abs(Date.now() - o.copieLe) <= 72e6); }; // 20 heures
const enLigne = () => globalThis.navigator?.onLine !== false, geste = () => globalThis.navigator?.userActivation?.isActive !== false;

/* ---------- Script de Google : chargé après un geste seulement, et une seule fois ---------- */
let charge = null; export const google = () => globalThis.google?.accounts?.oauth2 || null;
export function charger() {
  if (google()) return Promise.resolve(); if (!enLigne()) return Promise.reject(new ErrDrive('horsligne'));
  return (charge ||= new Promise((ok, non) => {
    // Google vérifie d'où vient la demande. L'adresse du site part donc avec elle, à partir d'ici seulement.
    const m = document.querySelector('meta[name=referrer]'); if (m) m.content = 'strict-origin';
    const s = document.createElement('script'), rate = () => { clearTimeout(t); s.remove(); charge = null; non(new ErrDrive('script')); }, t = setTimeout(rate, REGLE.script);
    s.src = SCRIPT; s.async = true; s.onload = () => { if (!google()) { rate(); return; } clearTimeout(t); ok(); }; s.onerror = rate; document.head.append(s);
  }));
}

/* ---------- Jeton : une heure, en mémoire seulement ---------- */
let jet = null, attend = null;
export const jetonVif = () => !!jet && jet.fin > Date.now();
// À appeler dans le geste : la fenêtre s'ouvre avant toute attente si le script est déjà là.
export function jeton() {
  if (jetonVif()) return Promise.resolve(); if (attend) return attend; if (!enLigne()) return Promise.reject(new ErrDrive('horsligne'));
  const p = google() ? fenetre() : charger().then(fenetre); attend = p; const fini = () => { attend = null; }; p.then(fini, fini); return p;
}
const fenetre = () => new Promise((ok, non) => {
  if (!geste()) throw new ErrDrive('geste'); const t = setTimeout(() => non(new ErrDrive('fermee')), REGLE.fenetre), rate = (c) => { clearTimeout(t); non(new ErrDrive(c)); }, hint = etat().courriel;
  try {
    google().initTokenClient({ client_id: CLIENT, scope: PORTEE, include_granted_scopes: false, ...(hint ? { login_hint: hint } : {}),
      callback: (r) => { if (!r || r.error || !r.access_token) { rate(r?.error === 'access_denied' || !r?.error ? 'refuse' : 'autre'); return; } if (!String(r.scope || '').split(/\s+/).includes(PORTEE)) { rate('portee'); return; } clearTimeout(t); jet = { t: r.access_token, fin: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 6e4 }; ok(); },
      error_callback: (x) => rate({ popup_failed_to_open: 'bloquee', popup_closed: 'fermee' }[x?.type] || 'autre') }).requestAccessToken({ prompt: '' });
  } catch { rate('script'); }
});
// Un jeton refusé en route est redemandé une fois, si le geste compte encore. Sinon la personne touche de nouveau.
async function avecJeton(f) { await jeton(); for (let i = 0; ; i++) try { return await f(); } catch (x) { if (x?.code !== '401') throw x; jet = null; if (i || !geste()) throw new ErrDrive('geste'); await jeton(); } }

/* ---------- Appels ---------- */
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function essais(f) { for (let i = 0; ; i++) try { return await f(); } catch (x) { if (!x?.reprise || i >= REGLE.attentes.length) throw x; if (!enLigne()) throw new ErrDrive('horsligne'); await dormir(REGLE.attentes[i] * (0.8 + Math.random() * 0.4)); } }
async function erreurDe(r) {
  if (r.status === 401) return new ErrDrive('401'); if (r.status === 404 || r.status === 410) return new ErrDrive('introuvable', true); if (r.status === 413) return new ErrDrive('gros'); if (r.status === 429 || r.status >= 500) return new ErrDrive('occupe', true);
  let q = {}; try { q = (await r.json())?.error || {}; } catch { /* réponse sans détail */ } const l = [...(q.errors || []), ...(q.details || [])].map((x) => x?.reason).join(' ');
  if (/storageQuotaExceeded|teamDriveFileLimit/i.test(l)) return new ErrDrive('quota'); if (/accessNotConfigured|SERVICE_DISABLED/i.test(l)) return new ErrDrive('api'); if (/LimitExceeded|RATE_LIMIT|backendError/i.test(l)) return new ErrDrive('occupe', true);
  if (/insufficientPermissions|SCOPE_INSUFFICIENT/i.test(l)) { jet = null; return new ErrDrive('portee'); } if (/appNotAuthorizedToFile|insufficientFilePermissions/i.test(l)) return new ErrDrive('introuvable', true); return new ErrDrive('autre');
}
async function appel(url, { method = 'GET', headers = {}, body, delai = REGLE.delai, lire = 'json' } = {}) {
  if (!enLigne()) throw new ErrDrive('horsligne'); if (!jet) throw new ErrDrive('401'); const c = new AbortController(), t = setTimeout(() => c.abort(), delai);
  try { let r; try { r = await fetch(url, { method, body, headers: { ...headers, Authorization: `Bearer ${jet.t}` }, signal: c.signal, credentials: 'omit', cache: 'no-store' }); } catch { throw new ErrDrive(enLigne() ? 'reseau' : 'horsligne', enLigne()); }
    if (!r.ok) throw await erreurDe(r); if (lire === 'lieu') return r.headers.get('Location'); try { return await r[lire](); } catch { throw new ErrDrive('reseau', true); } } finally { clearTimeout(t); }
}
const url = (base, o) => `${base}?${new URLSearchParams(o)}`, a = (k, v) => `appProperties has { key='${k}' and value='${v}' }`;
async function chercher(q, fields = CHAMPS) { const l = []; let page; do { const r = await appel(url(API, { q: `${q} and trashed=false`, fields: `nextPageToken,files(${fields})`, pageSize: 100, orderBy: 'modifiedTime desc', spaces: 'drive', ...(page ? { pageToken: page } : {}) })); l.push(...(r.files || [])); page = r.nextPageToken; } while (page && l.length < 1000); return l; }
const N = (v) => (v == null || v === '' ? NaN : Number(v)), lireFiche = (f) => { const p = f.appProperties || {}; return { id: f.id, nom: f.name, o: N(f.size), sha: f.sha256Checksum, le: N(p.le) || Date.parse(f.modifiedTime) || 0, semaine: p.semaine, appareil: p.appareil, ici: p.appareil === etat().appareil, r: { e: N(p.e), s: N(p.s), m: N(p.m), a: N(p.a), p: N(p.p) } }; };
// Le dossier est reconnu par sa marque, même renommé ou déplacé. À la corbeille, il est recréé.
async function dossier() { const l = await chercher(a('ergol', 'dossier'), 'id'); return l.length ? l.at(-1).id : (await appel(url(API, { fields: 'id' }), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Ergol', mimeType: 'application/vnd.google-apps.folder', appProperties: { ergol: 'dossier' } }) })).id; }

/* ---------- Protection ---------- */
// Compte de données : e aliments notés, s séances, m mesures, a aliments et repas créés, p photos.
export const resumer = (o, p = 0) => ({ e: o.entrees.length, s: o.seances.length, m: o.mesures.length, a: o.aliments.length + o.repas.length, p });
export const estVide = (o) => !o.profil || (!o.entrees.length && !o.seances.length && o.mesures.length < 2);
// Vrai si la copie de Drive contient nettement plus que ce qu'on s'apprête à écrire. Un compte illisible compte comme « plus ».
export function plusComplete(d, t) { const n = (x) => x.e + x.s + x.m + x.a, nd = n(d), nt = n(t); if (!Number.isFinite(nd + d.p)) return true; return nd - nt > Math.max(5, nd * 0.05) || d.s - t.s > 1 || (d.p > 0 && !t.p) || d.p - t.p > 5; }

/* ---------- Envoi ---------- */
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
async function envoyer(id, meta, blob) {
  const base = id ? `${ENVOI}/${encodeURIComponent(id)}` : ENVOI, method = id ? 'PATCH' : 'POST', delai = 6e4 + blob.size / 50; // au moins 50 ko par seconde
  if (blob.size <= REGLE.simple) { const b = `ergol-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`; return appel(url(base, { uploadType: 'multipart', fields: CHAMPS }), { method, delai, headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n`, blob, `\r\n--${b}--`]) }); }
  const lieu = await appel(url(base, { uploadType: 'resumable', fields: CHAMPS }), { method, lire: 'lieu', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/json', 'X-Upload-Content-Length': String(blob.size) }, body: JSON.stringify(meta) });
  if (!String(lieu).startsWith('https://www.googleapis.com/')) throw new ErrDrive('autre'); return appel(lieu, { method: 'PUT', delai, headers: { 'Content-Type': 'application/json' }, body: blob });
}
// Chaque essai relit Drive : si la réponse précédente s'est perdue, le fichier est retrouvé au lieu d'être créé deux fois.
async function poser({ blob, resume, le }, sha) {
  const moi = appareil(), semaine = semaineIso(cle(new Date(le))), L = (await chercher(`${a('ergol', 'copie')} and ${a('semaine', semaine)}`)).map(lireFiche), miens = L.filter((f) => f.appareil === moi), f = miens.filter((q) => !plusComplete(q.r, resume)).sort((x, y) => y.le - x.le)[0];
  const meta = { appProperties: { ergol: 'copie', semaine, appareil: moi, le: String(le), ...Object.fromEntries(Object.entries(resume).map(([k, v]) => [k, String(v)])) } };
  if (!f) { const noms = new Set(L.map((q) => q.nom)); let i = 1, nom = `ergol-${semaine}.json`; while (noms.has(nom)) nom = `ergol-${semaine}-${++i}.json`; Object.assign(meta, { name: nom, mimeType: 'application/json', parents: [await dossier()] }); }
  let r = await envoyer(f?.id, meta, blob); if (r?.id && r.size == null) r = await appel(url(`${API}/${encodeURIComponent(r.id)}`, { fields: CHAMPS }));
  if (r?.trashed) throw new ErrDrive('introuvable', true); if (!r?.id || Number(r.size) !== blob.size || (r.sha256Checksum && r.sha256Checksum !== sha)) throw new ErrDrive('verif', true);
  return { id: r.id, nom: r.name, o: blob.size, le, aCote: !f && L.length ? (miens.length ? 'complete' : 'appareil') : null };
}
let enCours = null; export const occupe = () => !!enCours;
// faire() donne { blob, resume, le } : la photo des données est prise une seule fois, au départ de l'envoi. Ce qui change ensuite ira dans la prochaine copie.
export function copier(faire, suivi = () => {}) {
  if (enCours) return enCours;
  const travail = async () => avecJeton(async () => {
    suivi('envoi'); noter({ essaiLe: Date.now() }); const s = await faire(); if (s.blob.size > REGLE.max) throw new ErrDrive('gros'); const sha = hex(await crypto.subtle.digest('SHA-256', await s.blob.arrayBuffer()));
    const r = await essais(() => poser(s, sha)); noter({ copieLe: r.le, copieO: r.o, copieNom: r.nom, refusLe: null, echec: null }); return r;
  });
  const seul = () => { const v = globalThis.navigator?.locks; return v?.request ? v.request('ergol-drive', { ifAvailable: true }, (l) => { if (!l) throw new ErrDrive('double'); return travail(); }) : travail(); };
  // Le jeton d'abord, dans le geste même. Le verrou entre deux onglets vient ensuite.
  enCours = (async () => { try { suivi(jetonVif() ? 'envoi' : 'fenetre'); await jeton(); return await seul(); } catch (x) { throw x instanceof ErrDrive ? x : new ErrDrive('autre'); } finally { enCours = null; noter({ essaiLe: null }); } })(); return enCours;
}

/* ---------- Relier, lister, lire, délier ---------- */
export async function relier() {
  await jeton(); let c = null; try { c = (await appel(`https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)`))?.user?.emailAddress || null; } catch { /* l'adresse sert à l'affichage : la copie dira ce qui ne va pas */ }
  const v = etat(), autre = v.courriel && c && v.courriel !== c; appareil(); return noter({ relie: true, relieLe: Date.now(), courriel: c, refusLe: null, echec: null, ...(autre ? { copieLe: null, copieO: null, copieNom: null } : {}) });
}
export const lister = () => avecJeton(async () => (await essais(() => chercher(a('ergol', 'copie')))).map(lireFiche).sort((x, y) => y.le - x.le));
export const lire = (f) => avecJeton(async () => { if (f.o > REGLE.max * 1.5) throw new ErrDrive('gros'); const t = await essais(() => appel(url(`${API}/${encodeURIComponent(f.id)}`, { alt: 'media' }), { lire: 'text', delai: 6e4 + (f.o || 0) / 50 }).catch((x) => { throw x?.code === 'introuvable' ? new ErrDrive('introuvable') : x; })); try { const o = JSON.parse(t); if (!o || typeof o !== 'object') throw 0; return o; } catch { throw new ErrDrive('abime'); } });
// Rend vrai si Google a confirmé le retrait de l'accès. Les fichiers restent dans Drive dans tous les cas.
export async function delier() {
  await enCours?.catch(() => {}); const t = jet?.t; jet = null; noter({ relie: false, relieLe: null, courriel: null, copieLe: null, copieO: null, copieNom: null, refusLe: null, echec: null, auto: null, photos: null });
  if (!t || !google()?.revoke) return false; return Promise.race([new Promise((ok) => { try { google().revoke(t, (r) => ok(r?.successful !== false && !r?.error)); } catch { ok(false); } }), dormir(REGLE.revoquer ?? 8000).then(() => false)]);
}
