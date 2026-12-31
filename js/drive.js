// Copie des données dans le Google Drive de la personne. Aucun écran ici : jeton, envoi, vérification, liste et lecture.
// Quatre règles : le jeton reste en mémoire, rien n'est jamais supprimé dans Drive, une copie n'en remplace jamais une qui contient autre chose, et rien ne part vers un autre compte que celui affiché.
import { cle, ecart, semaineIso } from './dates.js';
import { LOTS } from './sauvegarde.js';
const CLIENT = '239044947215-0j6qqtcfo30r1bfh7sk0bpfia3mllnq7.apps.googleusercontent.com'; // identifiant public, il n'y a aucun code secret
export const PORTEE = 'https://www.googleapis.com/auth/drive.file'; // seulement les fichiers créés par Ergol
const SCRIPT = 'https://accounts.google.com/gsi/client', API = 'https://www.googleapis.com/drive/v3/files', ENVOI = 'https://www.googleapis.com/upload/drive/v3/files', ABOUT = 'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', CHAMPS = 'id,name,size,sha256Checksum,trashed,modifiedTime,appProperties';
export const REGLE = { attentes: [1000, 2500, 6000], simple: 5e6, max: 1e8, delai: 3e4, fenetre: 6e5, rouvrir: 700, script: 2e4, ecartMax: 5 }; // simple : au-delà, Google demande un envoi en deux temps

/* ---------- Erreurs : un code, jamais le texte de Google ni le jeton ---------- */
export const MOTS = {
  horsligne: 'Pas de connexion. Rien n’a changé dans ton Drive. Réessaie quand tu seras en ligne.',
  reseau: 'La connexion a coupé avant la fin. Ta copie d’avant est intacte. Réessaie dans un moment.',
  script: 'Google ne répond pas. Vérifie ta connexion, ou un bloqueur de publicité, puis réessaie.',
  bloquee: 'Le navigateur a bloqué la fenêtre de Google. Permets les fenêtres surgissantes pour Ergol dans les réglages du navigateur, puis réessaie.',
  silence: 'La fenêtre de Google est restée sans réponse. Touche encore le bouton pour la rouvrir.',
  adresse: 'Google n’a pas dit avec quel compte tu réponds. Rien n’a été envoyé. Touche encore le bouton.',
  compte: 'Ce n’est pas le compte Google relié à Ergol. Rien n’a été envoyé.',
  delie: 'Drive n’est plus relié. Relie-le de nouveau pour copier.',
  annule: 'Demande annulée.',
  fermee: 'La fenêtre de Google s’est fermée avant la fin. Si elle disait « Accès bloqué », ajoute ton adresse aux utilisateurs de test du projet dans Google Cloud.',
  refuse: 'Google n’a pas donné l’accès. Réessaie et touche Continuer. Si Google dit « Accès bloqué », ajoute ton adresse aux utilisateurs de test du projet dans Google Cloud.',
  portee: 'L’accès à Drive n’a pas été accordé. Recommence et coche la case qui parle de Google Drive.',
  geste: 'Google veut confirmer que c’est toi. Touche encore le bouton.',
  api: 'Google Drive n’est pas activé pour Ergol. Dans Google Cloud, active « Google Drive API », attends 5 minutes, puis réessaie.',
  quota: 'Ton Google Drive est plein. Libère de l’espace dans Drive, puis réessaie. Ta copie d’avant est intacte.',
  introuvable: 'Ce fichier n’est plus dans ton Drive. Regarde dans la corbeille de Drive.',
  occupe: 'Google Drive est débordé. Réessaie dans quelques minutes.',
  gros: 'La copie est trop lourde pour un seul envoi. Désactive les photos dans la copie, puis réessaie.',
  verif: 'La copie arrivée dans Drive n’est pas identique à celle du téléphone. Le fichier de cette semaine est peut-être abîmé; ceux des autres semaines sont intacts. Réessaie.',
  abime: 'Cette copie est abîmée ou incomplète. Rien n’a été changé. Choisis-en une autre.',
  double: 'Une copie est déjà en cours dans une autre fenêtre d’Ergol.',
  vide: 'Il n’y a encore rien à copier. Note un repas ou une séance d’abord.',
  autre: 'Google Drive a refusé la demande. Réessaie; si ça continue, enregistre un fichier de sauvegarde en attendant.',
};
export class ErrDrive extends Error { constructor(code, reprise = false) { super(code); this.name = 'ErrDrive'; this.code = code; this.reprise = reprise; } }
export const mot = (x) => MOTS[x?.code] || MOTS[x] || MOTS.autre;
// L'accès lui-même a manqué : on ne le redemande pas tout seul avant le lendemain.
export const estRefus = (x) => ['bloquee', 'fermee', 'silence', 'annule', 'refuse', 'portee', 'compte', 'adresse'].includes(x?.code);

/* ---------- État propre à ce téléphone : jamais dans la sauvegarde, jamais dans la restauration ---------- */
const CLE = 'ergol.drive', NEUF = { relie: false, auto: true, photos: false }; let secours = null;
export function etat() { let o = secours; if (!o) try { o = JSON.parse(localStorage.getItem(CLE)); } catch { o = null; } return { ...NEUF, ...(o && typeof o === 'object' ? o : {}) }; }
export function noter(x) { const o = { ...etat(), ...x }; for (const k in o) if (o[k] == null) delete o[k]; try { localStorage.setItem(CLE, JSON.stringify(o)); secours = null; } catch { secours = o; } return o; }
const appareil = () => etat().appareil || noter({ appareil: Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => b.toString(16).padStart(2, '0')).join('') }).appareil;
// Une date future vient d'une horloge fausse : elle compte comme inconnue.
export const derniere = () => { const t = etat().copieLe; return Number.isFinite(t) && t <= Date.now() + 36e5 ? t : null; };
// Jours depuis la dernière copie, ou depuis le jour où Drive a été relié. null : pas relié.
export function age(auj = cle()) { const o = etat(), t = derniere() ?? (o.relieLe <= Date.now() ? o.relieLe : null); return o.relie ? (t ? Math.max(0, ecart(cle(new Date(t)), auj)) : 99) : null; }
// Une fois par jour civil, ou dès qu'une séance manque à la dernière copie (due).
export const autoDue = (due = false) => { const o = etat(), t = derniere(); return o.relie && o.auto && enLigne() && o.refusLe !== cle() && (due || !t || cle(new Date(t)) !== cle()); };
// Séances terminées que la dernière copie ne contient pas. Seule une copie qui les contient les retire.
export const seanceDue = (id) => { if (etat().relie) noter({ dues: [...new Set([...(etat().dues || []), id])].slice(-60) }); };
// Les données viennent d'être remplacées : la prochaine copie ira dans un nouveau fichier.
export const apresRestauration = () => noter({ neuf: Math.random() });
const SANS_COPIE = { copieLe: null, copieO: null, copieNom: null, fichier: null, dossier: null, perdu: null, compteRecu: null, echec: null, refusLe: null };
const enLigne = () => globalThis.navigator?.onLine !== false, geste = () => globalThis.navigator?.userActivation?.isActive !== false;

/* ---------- Script de Google : chargé après un geste seulement, et une seule fois ---------- */
let charge = null; export const google = () => globalThis.google?.accounts?.oauth2 || null;
// Google vérifie d'où vient la demande. L'adresse du site part avec elle, le temps du script et de la fenêtre seulement.
const origine = (oui) => { const m = globalThis.document?.querySelector?.('meta[name=referrer]'); if (m) m.content = oui ? 'strict-origin' : 'no-referrer'; };
export function charger() {
  if (google()) return Promise.resolve(); if (!enLigne()) return Promise.reject(new ErrDrive('horsligne'));
  return (charge ||= new Promise((ok, non) => {
    origine(true); const s = document.createElement('script'), rate = () => { clearTimeout(t); origine(false); s.remove(); charge = null; non(new ErrDrive('script')); }, t = setTimeout(rate, REGLE.script);
    s.src = SCRIPT; s.async = true; s.onload = () => { if (!google()) { rate(); return; } clearTimeout(t); origine(false); ok(); }; s.onerror = rate; document.head.append(s);
  }));
}

/* ---------- Jeton : une heure, en mémoire seulement ---------- */
// jet : { t, fin, compte }. doute : un jeton valable, mais d'un autre compte que celui relié. Il ne sert que si la personne choisit ce compte.
let jet = null, doute = null, attente = null, prevenir = () => {};
const vif = (j) => !!j && j.fin > Date.now(), bonCompte = () => { const o = etat(); return !!jet && (!o.relie || jet.compte === o.courriel); };
export const jetonVif = () => vif(jet) && bonCompte(), enAttente = () => !!attente, surAttente = (f) => { prevenir = f; };
// À appeler dans le geste : la fenêtre s'ouvre avant toute attente si le script est déjà là. Un toucher de plus pendant l'attente la rouvre.
// libre : la personne est en train de relier, tout compte convient.
export function jeton(libre = false) {
  if (attente && attente.libre !== libre) annuler(); if (attente) { if (google() && !attente.controle && performance.now() - attente.ouverte > REGLE.rouvrir) ouvrir(attente); return attente.p; }
  if (jetonVif()) return Promise.resolve(); if (!enLigne()) return Promise.reject(new ErrDrive('horsligne'));
  const q = { libre, tour: 0, ouverte: performance.now() }; q.p = new Promise((ok, non) => { q.ok = ok; q.non = (c) => non(c instanceof ErrDrive ? c : new ErrDrive(c)); }); attente = q; const fini = () => { clearTimeout(q.t); if (attente === q) attente = null; if (!attente) origine(false); prevenir(); }; q.p.then(fini, fini);
  if (google()) ouvrir(q); else charger().then(() => { if (attente === q && !q.tour) ouvrir(q); }, q.non); prevenir(); return q.p;
}
// Une réponse qui arrive après une annulation, ou d'une fenêtre remplacée, ne fait rien.
export function annuler() { const q = attente; if (!q) return; attente = null; q.tour = -1; q.non('annule'); }
function ouvrir(q) {
  if (!geste()) { q.non('geste'); return; } const n = ++q.tour, vieux = () => attente !== q || q.tour !== n, rate = (c) => { if (!vieux()) q.non(c); }, o = etat(); q.ouverte = performance.now(); clearTimeout(q.t); q.t = setTimeout(() => rate('silence'), REGLE.fenetre);
  try {
    origine(true); google().initTokenClient({ client_id: CLIENT, scope: PORTEE, include_granted_scopes: false, ...(o.courriel ? { login_hint: o.courriel } : {}),
      callback: (r) => { if (vieux()) return; if (!r || r.error || !r.access_token) { rate(r?.error === 'access_denied' || !r?.error ? 'refuse' : 'autre'); return; } if (!String(r.scope || '').split(/\s+/).includes(PORTEE)) { rate('portee'); return; } clearTimeout(q.t); q.controle = true; controler(q, { t: r.access_token, fin: Date.now() + (Number(r.expires_in) || 3600) * 1000 - 6e4 }, vieux); },
      error_callback: (x) => rate({ popup_failed_to_open: 'bloquee', popup_closed: 'fermee' }[x?.type] || 'autre') }).requestAccessToken({ prompt: o.compteRecu ? 'select_account' : '' });
  } catch { rate('script'); }
}
// Un nouveau jeton peut venir d'un autre compte. Son adresse est lue avant toute autre demande à Drive.
async function controler(q, j, vieux) {
  let c; try { c = (await essais(() => appel(ABOUT, { jeton: j.t })))?.user?.emailAddress; } catch (x) { if (!vieux()) q.non(x?.code === '401' ? 'geste' : x instanceof ErrDrive ? x : 'autre'); return; }
  if (vieux()) return; if (!c || typeof c !== 'string') { q.non('adresse'); return; } j.compte = c; const o = etat();
  if (!q.libre && o.relie && o.courriel !== c) { doute = j; noter({ compteRecu: c }); q.non('compte'); return; } jet = j; doute = null; if (o.compteRecu) noter({ compteRecu: null }); q.ok();
}
// « Utiliser ce compte » : la personne a vu l'adresse et l'a choisie. Les fichiers de l'autre compte restent où ils sont.
export function adopter() { const c = etat().compteRecu; if (!c) return; noter({ ...SANS_COPIE, courriel: c, relieLe: Date.now() }); garderIds(null); jet = doute; doute = null; }
// Un jeton refusé en route est redemandé une fois. Si le geste ne compte plus, jeton() le dit et la personne touche de nouveau.
async function avecJeton(f) { await jeton(); for (let i = 0; ; i++) try { return await f(); } catch (x) { if (x?.code !== '401') throw x; jet = null; if (i) throw new ErrDrive('geste'); await jeton(); } }

/* ---------- Appels ---------- */
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function essais(f) { for (let i = 0; ; i++) try { return await f(); } catch (x) { if (!x?.reprise || i >= REGLE.attentes.length) throw x; if (!enLigne()) throw new ErrDrive('horsligne'); await dormir(REGLE.attentes[i] * (0.8 + Math.random() * 0.4)); } }
async function erreurDe(r) {
  if (r.status === 401) return new ErrDrive('401'); if (r.status === 404 || r.status === 410) return new ErrDrive('introuvable', true); if (r.status === 413) return new ErrDrive('gros'); if (r.status === 429 || r.status >= 500) return new ErrDrive('occupe', true);
  let q = {}; try { q = (await r.json())?.error || {}; } catch { /* réponse sans détail */ } const l = [...(q.errors || []), ...(q.details || [])].map((x) => x?.reason).join(' ');
  if (/storageQuotaExceeded|teamDriveFileLimit/i.test(l)) return new ErrDrive('quota'); if (/accessNotConfigured|SERVICE_DISABLED/i.test(l)) return new ErrDrive('api'); if (/LimitExceeded|RATE_LIMIT|backendError/i.test(l)) return new ErrDrive('occupe', true);
  if (/insufficientPermissions|SCOPE_INSUFFICIENT/i.test(l)) { jet = null; return new ErrDrive('portee'); } if (/appNotAuthorizedToFile|insufficientFilePermissions/i.test(l)) return new ErrDrive('introuvable', true); return new ErrDrive('autre');
}
async function appel(url, { method = 'GET', headers = {}, body, delai = REGLE.delai, lire = 'json', jeton: t0 } = {}) {
  if (!enLigne()) throw new ErrDrive('horsligne'); const cle1 = t0 || (bonCompte() ? jet.t : null); if (!cle1) throw new ErrDrive('401'); const c = new AbortController(), t = setTimeout(() => c.abort(), delai);
  try { let r; try { r = await fetch(url, { method, body, headers: { ...headers, Authorization: `Bearer ${cle1}` }, signal: c.signal, credentials: 'omit', cache: 'no-store' }); } catch { throw new ErrDrive(enLigne() ? 'reseau' : 'horsligne', enLigne()); }
    if (!r.ok) throw await erreurDe(r); if (lire === 'lieu') return r.headers.get('Location'); try { return await r[lire](); } catch { throw new ErrDrive('reseau', true); } } finally { clearTimeout(t); }
}
const url = (base, o) => `${base}?${new URLSearchParams(o)}`, a = (k, v) => `appProperties has { key='${k}' and value='${v}' }`;
async function chercher(q, fields = CHAMPS) { const l = []; let page; do { const r = await appel(url(API, { q: `${q} and trashed=false`, fields: `nextPageToken,files(${fields})`, pageSize: 100, orderBy: 'modifiedTime desc', spaces: 'drive', ...(page ? { pageToken: page } : {}) })); l.push(...(r.files || [])); page = r.nextPageToken; } while (page && l.length < 1000); return l; }
const chemin = (id) => `${API}/${encodeURIComponent(id)}`;
const N = (v) => (v == null || v === '' ? NaN : Number(v)), lireFiche = (f) => { const p = f.appProperties || {}, mod = Date.parse(f.modifiedTime) || 0, le = N(p.le); return { id: f.id, nom: f.name, o: N(f.size), sha: f.sha256Checksum, mod, brut: p.le, le: Number.isFinite(le) && Math.abs(le - mod) < 864e5 ? le : mod, semaine: p.semaine, appareil: p.appareil, ici: p.appareil === etat().appareil, ote: N(p.ote) || 0, r: { e: N(p.e), s: N(p.s), m: N(p.m), a: N(p.a), p: N(p.p) } }; };
const recent = (x, y) => y.mod - x.mod; // l'horloge de Drive, pas celle du téléphone
// Un fichier par son id. null : supprimé ou à la corbeille.
const fiche = async (id) => { try { const f = await appel(url(chemin(id), { fields: CHAMPS })); return f.trashed ? null : f; } catch (x) { if (x?.code === 'introuvable') return null; throw x; } };
// Le dossier est reconnu par sa marque, même renommé ou déplacé. À la corbeille, il est recréé.
// Son id est gardé ici : la liste de Drive peut avoir quelques secondes de retard, et un second dossier serait créé.
async function dossier() { const g = etat().dossier; if (g && (await fiche(g))) return g; const l = await chercher(a('ergol', 'dossier'), 'id'), id = l.length ? l.at(-1).id : (await appel(url(API, { fields: 'id' }), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Ergol', mimeType: 'application/vnd.google-apps.folder', appProperties: { ergol: 'dossier' } }) })).id; noter({ dossier: id }); return id; }

/* ---------- Protection ---------- */
// Compte de données : e aliments notés, s séances, m mesures, a aliments et repas créés, p photos.
export const resumer = (o, p = 0) => ({ e: o.entrees.length, s: o.seances.length, m: o.mesures.length, a: o.aliments.length + o.repas.length, p });
export const estVide = (o) => !o.profil || (!o.entrees.length && !o.seances.length && o.mesures.length < 2);
// Les identifiants de tout ce que contient une copie. null : ce n'est pas une copie lisible.
export function identifiants(o) { const r = {}; for (const l of [...LOTS, 'photos']) { const v = o?.[l] ?? (l === 'photos' ? [] : null); if (!Array.isArray(v)) return null; r[l] = v.map((x) => String(x?.id)); } return r; }
// Ceux de la dernière copie envoyée, valables tant que l'empreinte dans Drive est la même. Sinon le fichier est relu.
const CLE_IDS = 'ergol.drive.ids', garderIds = (o) => { try { if (o) localStorage.setItem(CLE_IDS, JSON.stringify(o)); else localStorage.removeItem(CLE_IDS); } catch { /* trop gros : le fichier sera relu */ } };
async function idsDe(f) { let g; try { g = JSON.parse(localStorage.getItem(CLE_IDS)); } catch { g = null; } if (g?.ids && f.sha && g.id === f.id && g.sha === f.sha) return g.ids; if (f.o > REGLE.max * 1.5) return null; const t = await appel(url(chemin(f.id), { alt: 'media' }), { lire: 'text', delai: 6e4 + (f.o || 0) / 50 }); try { return identifiants(JSON.parse(t)); } catch { return null; } }
// Combien d'éléments de Drive (d) manquent à ce qu'on s'apprête à écrire (t). Infinity : ne jamais remplacer.
export function manquants(d, t) { if (!d || !t) return Infinity; let n = 0; for (const l in d) { const s = new Set(t[l]), k = d[l].filter((x) => !s.has(x)).length; if (k && (l === 'seances' || (l === 'photos' && !t.photos.length))) return Infinity; n += k; } return n; }

// Pertes permises pour toute la vie du fichier : 5, mais jamais plus d'un cinquième de ce qu'il contient. Une seule reste toujours permise.
export const plafond = (d) => Math.min(REGLE.ecartMax, Math.max(1, Math.floor(Object.values(d || {}).reduce((n, l) => n + l.length, 0) / 5)));

/* ---------- Envoi ---------- */
const hex = (b) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
const empreinte = async (b) => hex(await crypto.subtle.digest('SHA-256', b));
async function envoyer(id, meta, blob) {
  const base = id ? `${ENVOI}/${encodeURIComponent(id)}` : ENVOI, method = id ? 'PATCH' : 'POST', delai = 6e4 + blob.size / 50; // au moins 50 ko par seconde
  if (blob.size <= REGLE.simple) { const b = `ergol-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`; return appel(url(base, { uploadType: 'multipart', fields: CHAMPS }), { method, delai, headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n`, blob, `\r\n--${b}--`]) }); }
  const lieu = await appel(url(base, { uploadType: 'resumable', fields: CHAMPS }), { method, lire: 'lieu', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'application/json', 'X-Upload-Content-Length': String(blob.size) }, body: JSON.stringify(meta) });
  if (!String(lieu).startsWith(`${ENVOI}?`) && !String(lieu).startsWith(`${ENVOI}/`)) throw new ErrDrive('autre'); return appel(lieu, { method: 'PUT', delai, headers: { 'Content-Type': 'application/json' }, body: blob });
}
// Chaque essai relit Drive : si la réponse précédente s'est perdue, le fichier est retrouvé au lieu d'être créé deux fois.
// La dernière copie n'est plus là, ou n'est plus la même : l'écran cesse de dire « Copié ».
const constater = (f) => { const v = etat().fichier, p = !f ? 'absent' : f.sha && v?.sha && f.sha !== v.sha ? 'change' : null; if (v && (etat().perdu || null) !== p) noter({ perdu: p }); };
// Même hors de la liste, le dernier fichier de ce téléphone est vérifié par son id : la liste peut être en retard.
async function completer(L) { const v = etat().fichier; if (!v) return; let f = L.find((x) => x.id === v.id); if (!f) { const q = await fiche(v.id); if (q) L.push((f = lireFiche(q))); } constater(f); }
async function poser({ blob, resume, le, ids }, sha, neuf, reprise) {
  const moi = appareil(), semaine = semaineIso(cle(new Date(le))), L = (await chercher(`${a('ergol', 'copie')} and ${a('semaine', semaine)}`)).map(lireFiche); if (etat().fichier?.semaine === semaine) await completer(L);
  const mien = L.filter((x) => x.appareil === moi).sort(recent)[0]; let f = null, ote = 0, aCote = null;
  if (reprise && mien?.brut === String(le)) { f = mien; ote = mien.ote; } // écrit par un essai précédent dont la réponse s'est perdue
  else if (mien && neuf) aCote = 'restauration'; else if (mien) { const d = await idsDe(mien); ote = mien.ote + manquants(d, ids); if (ote <= plafond(d)) f = mien; else { ote = 0; aCote = 'complete'; } } else if (L.length) aCote = 'appareil';
  const meta = { appProperties: { ergol: 'copie', semaine, appareil: moi, le: String(le), ote: String(ote), ...Object.fromEntries(Object.entries(resume).map(([k, v]) => [k, String(v)])) } };
  if (!f) { const noms = new Set(L.map((q) => q.nom)); let i = 1, nom = `ergol-${semaine}.json`; while (noms.has(nom)) nom = `ergol-${semaine}-${++i}.json`; Object.assign(meta, { name: nom, mimeType: 'application/json', parents: [await dossier()] }); }
  let r = await envoyer(f?.id, meta, blob); if (r?.id && r.size == null) r = await appel(url(chemin(r.id), { fields: CHAMPS }));
  if (!r?.id) throw new ErrDrive('verif', true); if (r.trashed) throw new ErrDrive('introuvable', true);
  // Sans empreinte de Google, le fichier est relu au complet : la taille seule ne prouve rien.
  const recu = Number(r.size) !== blob.size ? null : r.sha256Checksum || (await empreinte(await appel(url(chemin(r.id), { alt: 'media' }), { lire: 'arrayBuffer', delai: 6e4 + blob.size / 50 })));
  if (recu !== sha) { if (f && f.id === etat().fichier?.id) noter({ perdu: 'change' }); throw new ErrDrive('verif', true); }
  return { id: r.id, nom: r.name, o: blob.size, le, semaine, sha, aCote };
}
let enCours = null; export const occupe = () => !!enCours;
// faire() donne { blob, resume, ids, le } : la photo des données est prise une seule fois, au départ de l'envoi. Ce qui change ensuite ira dans la prochaine copie.
// Un toucher de plus pendant que Google attend une réponse rouvre sa fenêtre; pendant l'envoi, il ne fait rien.
export function copier(faire, suivi = () => {}) {
  if (enCours) { if (attente) jeton().catch(() => {}); return enCours; } if (!etat().relie) return Promise.reject(new ErrDrive('delie'));
  const travail = async () => { try { return await avecJeton(async () => {
    suivi('envoi'); let essai = 0; const { neuf, courriel } = noter({ essaiLe: Date.now() }), s = await faire(); if (s.blob.size > REGLE.max) throw new ErrDrive('gros'); const sha = await empreinte(await s.blob.arrayBuffer());
    const r = await essais(() => poser(s, sha, neuf, essai++)), v = etat(); if (!v.relie || v.courriel !== courriel) throw new ErrDrive('delie'); garderIds({ id: r.id, sha, ids: s.ids }); const la = new Set(s.ids.seances);
    noter({ copieLe: r.le, copieO: r.o, copieNom: r.nom, fichier: { id: r.id, sha, semaine: r.semaine }, perdu: null, refusLe: null, echec: null, dues: (v.dues || []).filter((x) => !la.has(x)), ...(v.neuf === neuf ? { neuf: null } : {}) }); return r;
  }); } finally { noter({ essaiLe: null }); } };
  const seul = () => { const v = globalThis.navigator?.locks; return v?.request ? v.request('ergol-drive', { ifAvailable: true }, (l) => { if (!l) throw new ErrDrive('double'); return travail(); }) : travail(); };
  // Le jeton d'abord, dans le geste même. Le verrou entre deux onglets vient ensuite.
  enCours = (async () => { try { suivi(jetonVif() ? 'envoi' : 'fenetre'); await jeton(); return await seul(); } catch (x) { throw x instanceof ErrDrive ? x : new ErrDrive('autre'); } finally { enCours = null; } })(); return enCours;
}

/* ---------- Relier, lister, lire, délier ---------- */
// Tout compte convient : c'est la personne qui le choisit ici. Son adresse est déjà vérifiée quand le jeton arrive.
export async function relier() { await jeton(true); const c = jet.compte, change = etat().courriel !== c; appareil(); return noter({ ...(change ? SANS_COPIE : { echec: null, refusLe: null, compteRecu: null }), relie: true, relieLe: Date.now(), courriel: c }); }
export const lister = () => avecJeton(async () => { const L = (await essais(() => chercher(a('ergol', 'copie')))).map(lireFiche); await essais(() => completer(L)); return L.sort(recent); });
export const lire = (f) => avecJeton(async () => { if (f.o > REGLE.max * 1.5) throw new ErrDrive('gros'); const t = await essais(() => appel(url(`${API}/${encodeURIComponent(f.id)}`, { alt: 'media' }), { lire: 'text', delai: 6e4 + (f.o || 0) / 50 }).catch((x) => { throw x?.code === 'introuvable' ? new ErrDrive('introuvable') : x; })); try { const o = JSON.parse(t); if (!o || typeof o !== 'object') throw 0; return o; } catch { throw new ErrDrive('abime'); } });
// Ergol oublie le jeton et le compte. L'accès n'est pas retiré chez Google : avec cette portée, l'app risquerait de ne plus voir ses anciennes copies au prochain lien.
export async function delier() { annuler(); await enCours?.catch(() => {}); jet = doute = null; garderIds(null); noter({ ...SANS_COPIE, relie: false, relieLe: null, courriel: null, dues: null, auto: null, photos: null }); }
