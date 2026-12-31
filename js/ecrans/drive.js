// Google Drive à l'écran : relier, copier, retrouver une copie, délier. Toute la logique d'envoi est dans js/drive.js.
import { S } from '../store.js';
import { agir, app } from '../app.js';
import { e, ic, bouton, nb, pl, feuille, confirmer, avis, attente } from '../ui.js';
import { cle, heure, relatif, dire, ecart } from '../dates.js';
import { exporter } from '../sauvegarde.js';
import { morceaux, poids } from '../photos.js';
import { retour } from '../fx.js';
import * as G from '../drive.js';
let phase = null, rafraichir = () => {}, liste = null; // phase : une copie est en route. liste : la feuille « Mes copies » ouverte
const passer = (p) => { phase = p; rafraichir(); };
export const suivre = (f) => { rafraichir = f; };
G.surAttente(() => { rafraichir(); liste?.(); });
// L'autre onglet a copié, relié ou délié : cet écran suit.
globalThis.addEventListener?.('storage', (v) => { if (v.key === 'ergol.drive') rafraichir(); });
const Mo = (o) => (o < 1e6 ? `${nb(Math.max(1, o / 1000))} ko` : `${nb(o / 1e6, 1)} Mo`);
const quand = (t) => { const d = cle(new Date(t)), n = ecart(d, cle()), an = d.slice(0, 4); return `${n >= 0 && n < 2 ? relatif(d).toLowerCase() : `le ${dire(d, 'date')}${an === cle().slice(0, 4) ? '' : ` ${an}`}`} à ${heure(t)}`; };
// Séances de ce téléphone que la dernière copie ne contient pas.
const dues = () => { const l = new Set(G.etat().dues || []); return S.seances.filter((x) => l.has(x.id)).length; };
const alerte = (t) => `<p class="mise" role="alert">${ic('alerte', 20)}<span>${t}</span></p>`;
// Google attend une réponse : rouvrir la fenêtre perdue derrière une autre, ou laisser tomber.
const patience = (a = 'drive-copier') => `<div class="duo">${bouton('Rouvrir la fenêtre', a)}${bouton('Annuler', 'drive-annuler', { v: 'b2' })}</div>`;
// Un autre compte a répondu. Rien ne part avant ce choix.
const choixCompte = (a = 'drive-copier') => { const o = G.etat(); return `${alerte(`Google a répondu avec ${e(o.compteRecu)}. ${o.courriel ? `Ton Drive relié est celui de ${e(o.courriel)}. ` : ''}Rien n’a été envoyé.`)}<div class="duo">${bouton('Réessayer', a)}${bouton('Utiliser ce compte', 'drive-compte', { v: 'b2' })}</div>`; };
const total = (r) => [pl(r.e, 'aliment noté', 'aliments notés'), pl(r.s, 'séance'), pl(r.m, 'mesure'), ...(r.p ? [pl(r.p, 'photo')] : [])].join(', ');
const lignes = (l) => `<ul class="dr-l">${l.map(([i, t, s]) => `<li>${ic(i, 22)}<span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul>`;

/* ---------- Dans Réglages, sous « Tes données » ---------- */
export function bloc() {
  const o = G.etat(); if (S.demo) return '<h3>Google Drive</h3><p class="texte petit">Offert avec tes vraies données. Une démo n’est jamais copiée.</p>';
  if (!o.relie) return `<h3 id="dr">Google Drive</h3><p class="texte petit">Garde une copie dans ton propre Drive. Si tu perds ou changes ton téléphone, tu retrouves tout.</p>${bouton('Relier Google Drive', 'drive-relier', { v: 'b2', i: 'nuage' })}`;
  const j = G.age(), t = G.derniere(), vieux = j > 7, n = S.photos.length, nd = dues(), fen = G.enAttente(), va = fen || phase, er = !va && (o.echec || (o.essaiLe && !G.occupe() ? 'coupe' : null)), compte = !va && o.echec === 'compte' && o.compteRecu, bon = t && !o.perdu && !vieux && !nd;
  const titre = fen ? 'Réponds dans la fenêtre de Google' : va ? 'Copie en cours' : o.perdu === 'absent' ? 'Ta dernière copie n’est plus dans ton Drive' : o.perdu ? 'Ta dernière copie a changé dans ton Drive' : t ? `Copié ${quand(t)}` : o.copieLe ? 'Relié, date de la dernière copie inconnue' : 'Relié, aucune copie encore';
  const sous = fen ? ['Tu ne la vois plus? Rouvre-la.'] : va ? ['Tu peux continuer à utiliser l’app.'] : [o.courriel && e(o.courriel), o.perdu ? 'Touche Copier maintenant pour en refaire une.' : t && o.copieO ? `Dossier Ergol, ${Mo(o.copieO)}` : '', nd ? `${pl(nd, 'séance')} pas encore ${nd > 1 ? 'copiées' : 'copiée'}` : '', vieux && t && !o.perdu ? `Ta dernière copie date de ${j} jours.` : ''].filter(Boolean);
  return `<h3 id="dr">Google Drive</h3><div class="dr ${va ? 'va' : bon ? 'bon' : ''}" role="status">${ic(va || !t ? 'nuage' : bon ? 'ok' : 'info', 22)}<span><b>${titre}</b>${sous.map((x) => `<small>${x}</small>`).join('')}</span></div>
  ${compte ? choixCompte() : `${er ? alerte(er === 'coupe' ? 'La dernière copie a été interrompue. Touche Copier maintenant.' : G.mot(er)) : ''}${fen ? patience() : `<div class="duo">${bouton('Copier maintenant', 'drive-copier', { x: va ? 'aria-busy="true"' : '' })}${bouton('Mes copies', 'drive-retrouver', { v: 'b2', x: va ? 'disabled' : '' })}</div>`}`}
  <button class="bascule" role="switch" aria-checked="${!!o.auto}" data-a="drive-auto"><span><b>Copie automatique</b><small>À la fin de chaque séance, sport et cardio compris. Une fenêtre de Google peut s’ouvrir un instant.</small></span><i></i></button>
  <button class="bascule" role="switch" aria-checked="${!!o.photos}" data-a="drive-photos"><span><b>Photos de repas dans la copie</b><small>${o.photos ? (n ? `Environ ${Mo(poids() * 1.35)} de plus dans Drive, chaque semaine` : 'Aucune photo pour l’instant') : 'Non copiées : elles restent seulement sur ce téléphone'}</small></span><i></i></button>
  ${va ? '' : '<button class="lien" data-a="drive-delier">Délier Google Drive</button>'}`;
}
// Une seule ligne discrète sur l'accueil. null : rien à dire ici, faux : Drive n'est pas relié.
export function rappel() { if (S.demo) return false; const j = G.age(), o = G.etat(), t = G.derniere(), m = o.perdu ? 'Ta dernière copie n’est plus dans ton Drive.' : j > 7 ? (t ? `Ta dernière copie dans Drive date de ${j} jours.` : 'Tes données ne sont pas encore copiées dans Drive.') : ''; return j == null ? false : m && !G.estVide(S) ? `<button data-a="drive-voir">${ic('nuage', 20)}<span>${m}</span><b>Voir</b></button>` : null; }
// Déjà relié : le script de Google se prépare quand un bouton de copie s'affiche, pour que la fenêtre s'ouvre dans le geste.
export const preparer = () => { if (!S.demo && G.etat().relie) G.charger().catch(() => {}); };

export const relie = () => !S.demo && G.etat().relie;

/* ---------- Copier ---------- */
// La fenêtre de Google a pu rester ouverte longtemps : démo et téléphone vide sont vérifiés encore ici.
const instantane = async () => { if (S.demo) throw new G.ErrDrive('delie'); if (G.estVide(S)) throw new G.ErrDrive('vide'); const ph = G.etat().photos ? [...S.photos] : [], le = Date.now(), resume = G.resumer(S, ph.length); if (poids(ph) * 1.35 > G.REGLE.max) throw new G.ErrDrive('gros'); const ids = G.identifiants({ ...S, photos: ph }); return { le, resume, ids, blob: new Blob(await morceaux(exporter(S, new Date(le)), ph), { type: 'application/json' }) }; };
const A_COTE = { complete: 'Copié dans un nouveau fichier. Celui de cette semaine contient des données qui ne sont plus sur ce téléphone; il est resté intact.', restauration: 'Copié dans un nouveau fichier. La copie faite avant ta restauration est restée intacte.', appareil: 'Copié dans un nouveau fichier, à côté de celui de ton autre appareil.' };
// Un refus de Google se tait jusqu'au lendemain : la copie automatique ne redemande rien d'ici là.
// Une copie refusée parce qu'un autre onglet copie, ou annulée par la personne, n'est pas une panne à afficher.
const rate = (x) => G.noter({ ...(x.code === 'double' ? {} : { echec: x.code === 'annule' ? null : x.code || 'autre' }), ...(G.estRefus(x) ? { refusLe: cle() } : {}) });
// Une séance terminée pendant l'envoi n'est pas dans la copie : une seconde part aussitôt, sans nouvelle fenêtre.
async function envoyer() { let r = await G.copier(instantane, passer); for (let i = 0; i < 3 && dues() && G.etat().auto && G.jetonVif(); i++) r = { ...(await G.copier(instantane, passer)), aCote: r.aCote }; return r; }
async function copier() {
  if (S.demo) return; if (G.occupe()) { if (G.enAttente()) G.jeton().catch(() => {}); return; } if (G.estVide(S)) { avis(G.mot('vide')); return; }
  try { const r = await envoyer(); retour('valide'); avis(r.aCote ? A_COTE[r.aCote] : 'Copié dans ton Drive', { long: !!r.aCote }); } catch (x) { if (x.code !== 'annule') retour('retire'); if (x.code === 'double') avis(G.mot(x)); rate(x); } finally { passer(null); app.maj(); }
}
// Fin de séance : tout se passe à côté. Aucune attente, aucun message, aucune erreur ne remonte à la séance.
const due = (n) => { try { return !S.demo && G.autoDue(n) && !G.occupe() && !G.estVide(S); } catch { return false; } };
export const prevoir = () => { if (due(true)) G.charger().catch(() => {}); };
// calme : malaise ou arrêt. La séance est retenue comme « pas encore copiée », sans ouvrir de fenêtre.
export function seanceFinie(id, calme) { try { if (S.demo) return; G.seanceDue(id); if (!calme && due(dues() > 0)) envoyer().catch(rate).finally(() => passer(null)); } catch { /* la séance passe avant la copie */ } }

/* ---------- Relier ---------- */
// Le script se charge à l'ouverture de cette feuille. Le bouton attend qu'il soit prêt : le toucher ouvre alors la fenêtre sans délai.
// Rend vrai si Drive est relié.
function ouvrirRelier() {
  return new Promise((res) => {
    let etat = 'charge', er = null; const f = feuille(() => `<p class="texte">Tes données vont dans un dossier « Ergol » de ton Drive, un fichier par semaine. Ergol n’efface jamais rien dans ton Drive.</p>${lignes([['ok', 'Ce qui est copié', 'Repas, séances, mesures, plan et réglages'], ['photo', 'Photos de repas', 'Non copiées, sauf si tu le choisis ensuite'], ['info', 'Ce qu’Ergol voit', 'Seulement les fichiers qu’il a créés, rien d’autre dans ton Drive']])}${er ? alerte(G.mot(er)) : ''}${etat === 'script' ? bouton('Réessayer', 'dr-re') : etat === 'fenetre' ? patience('dr-ok') : bouton('Continuer avec Google', 'dr-ok', { x: etat === 'pret' ? '' : 'aria-busy="true"' })}<p class="texte petit" role="status">${etat === 'fenetre' ? 'Réponds dans la fenêtre de Google.' : 'Si Google précise que l’app est en test, touche Continuer.'}</p>`, { titre: 'Relier Google Drive', surFermer: (v) => { ferme = true; if (!v) G.annuler(); res(!!v); } }); let ferme = false;
    const aller = (x) => { etat = x; if (!ferme) f.maj(); }, charger = async () => { er = null; aller('charge'); try { await G.charger(); aller('pret'); } catch (x) { er = x.code; aller('script'); } };
    f.el.addEventListener('click', async (v) => { const a = v.target.closest('[data-a]')?.dataset.a; if (a === 'dr-re') { v.stopPropagation(); retour('touche'); charger(); } else if (a === 'dr-ok' && etat === 'fenetre') { v.stopPropagation(); retour('touche'); G.jeton(true).catch(() => {}); } else if (a === 'dr-ok' && etat === 'pret') { v.stopPropagation(); retour('touche'); er = null; const p = G.relier(); aller('fenetre'); try { await p; retour('valide'); f.fermer(true); } catch (x) { er = x.code === 'annule' ? null : x.code || 'autre'; if (er) retour('retire'); aller('pret'); } } });
    charger();
  });
}
async function relier(poser) { if (!(await ouvrirRelier())) return; rafraichir(); if (G.estVide(S)) await retrouver(poser, true); else await copier(); }

/* ---------- Retrouver une copie ---------- */
// poser(o) valide, demande confirmation et restaure, comme pour un fichier. Il rend vrai si les données ont été remplacées.
export function retrouver(poser, siVide) {
  return new Promise((res) => {
    let L = null, er = null, lu = null, max = 12; const f = feuille(() => (G.enAttente() ? `<p class="texte">Réponds dans la fenêtre de Google. Tu ne la vois plus? Rouvre-la.</p>${patience('dr-rouvrir')}` : lu ? attente('Lecture de la copie') : er === 'compte' && G.etat().compteRecu ? choixCompte('dr-re') : er && !L ? `${alerte(G.mot(er))}${bouton('Réessayer', 'dr-re')}` : !L ? attente('Recherche dans ton Drive') : !L.length ? `<p class="rien">${siVide ? 'Drive est relié. Il ne contient encore aucune copie : la première se fera après ta première séance, ou avec « Copier maintenant ».' : 'Aucune copie dans ton Drive. Si tu l’as mise à la corbeille de Drive, remets-la à sa place, puis reviens ici.'}</p><p class="texte petit">Un fichier du dossier Ergol que l’app ne voit pas se retrouve quand même : télécharge-le depuis Drive, puis touche Restaurer, sous « Fichier de sauvegarde ».</p>${bouton('Fermer', 'fermer-feuille', { v: 'b2' })}` : `<p class="texte">Choisis une copie. Tu verras son contenu avant de confirmer.</p>${er ? alerte(G.mot(er)) : ''}<ul>${L.slice(0, max).map((c, i) => `<li><button class="ligne" data-copie="${i}"><span><b>${maj1(quand(c.le).replace(/^le /, 'Le '))}</b><small>${Number.isFinite(c.r.e + c.r.s + c.r.m) ? total(c.r) : e(c.nom)}</small><small>${c.ici ? 'De ce téléphone' : 'D’un autre appareil'}${Number.isFinite(c.o) ? `, ${Mo(c.o)}` : ''}</small></span>${ic('droite', 20)}</button></li>`).join('')}</ul>${L.length > max ? '<button class="lien centre" data-plus>Voir les plus anciennes</button>' : ''}`), { titre: 'Tes copies dans Drive', plein: true, surFermer: (v) => { fini = true; liste = null; if (!v) G.annuler(); rafraichir(); res(!!v); } }); let fini = false;
    const dire1 = () => { if (!fini) f.maj(); }, chercher = async () => { er = null; const p = G.lister(); dire1(); try { L = await p; } catch (x) { er = x.code || 'autre'; if (er === 'annule') { f.fermer(); return; } } dire1(); }; liste = dire1;
    f.el.addEventListener('click', async (v) => {
      const t = v.target.closest('button'); if (!t) return; const d = t.dataset; if (d.a === 'dr-rouvrir') { v.stopPropagation(); retour('touche'); G.jeton().catch(() => {}); return; } if (lu) return; if (d.a === 'dr-re' || d.a === 'drive-compte') { v.stopPropagation(); retour('touche'); if (d.a !== 'dr-re') { G.adopter(); L = null; } chercher(); return; } if ('plus' in d) { max += 24; retour('touche'); f.maj(); return; } if (!d.copie) return;
      retour('touche'); er = null; lu = true; const p = G.lire(L[+d.copie]); f.maj(); let o; try { o = await p; } catch (x) { er = x.code === 'annule' ? null : x.code || 'autre'; if (er) retour('retire'); } lu = null; if (fini) return; f.maj(); if (o && (await poser(o))) f.fermer(true);
    });
    chercher();
  });
}
const maj1 = (s) => s[0].toUpperCase() + s.slice(1);
// Tout premier démarrage : reprendre une copie au lieu de répondre aux questions.
export function dejaCopie(poser, fichier) {
  return new Promise((res) => {
    let ok = false; const f = feuille(() => `<p class="texte">Tes repas, tes séances et tes réglages reviennent comme ils étaient.</p><button class="ligne" data-d="drive">${ic('nuage', 24)}<span><b>Dans Google Drive</b><small>Avec le compte Google que tu avais relié</small></span>${ic('droite', 20)}</button><button class="ligne" data-d="fichier">${ic('fichier', 24)}<span><b>Dans un fichier</b><small>Une sauvegarde Ergol enregistrée sur ce téléphone</small></span>${ic('droite', 20)}</button>`, { titre: 'Retrouver tes données', surFermer: () => res(ok) });
    f.el.addEventListener('click', async (v) => { const d = v.target.closest('[data-d]')?.dataset.d; if (!d) return; v.stopPropagation(); retour('touche'); ok = d === 'fichier' ? await fichier() : (G.etat().relie && G.google() || (await ouvrirRelier())) && (await retrouver(poser)); if (ok) f.fermer(); });
  });
}
async function delier() {
  if (!(await confirmer({ titre: 'Délier Google Drive', texte: 'Ergol arrête de copier tes données. Les copies déjà faites restent dans ton Drive, dans le dossier Ergol. Tes données sur ce téléphone ne changent pas.</p><p class="texte petit">L’accès donné à Ergol reste inscrit dans ton compte Google. Tu peux le retirer toi-même : <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">myaccount.google.com/connections</a>. Ergol pourrait alors ne plus voir tes anciennes copies.', oui: 'Délier' }))) return;
  await G.delier(); phase = null; rafraichir(); app.maj(); avis('Délié. Tes copies restent dans ton Drive.');
}
const basculer = (k) => { G.noter({ [k]: !G.etat()[k] }); retour('valide'); rafraichir(); };
export const brancher = (poser) => agir({ 'drive-relier': () => relier(poser), 'drive-copier': () => { copier(); }, 'drive-annuler': () => G.annuler(), 'drive-compte': () => { G.adopter(); rafraichir(); copier(); }, 'drive-retrouver': () => retrouver(poser), 'drive-auto': () => basculer('auto'), 'drive-photos': () => basculer('photos'), 'drive-delier': delier });
