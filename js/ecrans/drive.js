// Google Drive à l'écran : relier, copier, retrouver une copie, délier. Toute la logique d'envoi est dans js/drive.js.
import { S } from '../store.js';
import { agir, app } from '../app.js';
import { e, ic, bouton, nb, pl, feuille, confirmer, avis, attente } from '../ui.js';
import { cle, heure, relatif, dire, ecart } from '../dates.js';
import { exporter } from '../sauvegarde.js';
import { morceaux, poids } from '../photos.js';
import { retour } from '../fx.js';
import * as G from '../drive.js';
let phase = null, rafraichir = () => {}; // phase : ce que la personne voit pendant l'attente, 'fenetre' ou 'envoi'
const passer = (p) => { phase = p; rafraichir(); };
export const suivre = (f) => { rafraichir = f; };
const Mo = (o) => (o < 1e6 ? `${nb(Math.max(1, o / 1000))} ko` : `${nb(o / 1e6, 1)} Mo`);
const quand = (t) => { const d = cle(new Date(t)), n = ecart(d, cle()); return `${n >= 0 && n < 2 ? relatif(d).toLowerCase() : `le ${dire(d, 'date')}`} à ${heure(t)}`; };
const total = (r) => [pl(r.e, 'aliment noté', 'aliments notés'), pl(r.s, 'séance'), pl(r.m, 'mesure'), ...(r.p ? [pl(r.p, 'photo')] : [])].join(', ');
const lignes = (l) => `<ul class="dr-l">${l.map(([i, t, s]) => `<li>${ic(i, 22)}<span><b>${t}</b><small>${s}</small></span></li>`).join('')}</ul>`;

/* ---------- Dans Réglages, sous « Tes données » ---------- */
export function bloc() {
  const o = G.etat(); if (S.demo) return '<h3>Google Drive</h3><p class="texte petit">Offert avec tes vraies données. Une démo n’est jamais copiée.</p>';
  if (!o.relie) return `<h3 id="dr">Google Drive</h3><p class="texte petit">Garde une copie dans ton propre Drive. Si tu perds ou changes ton téléphone, tu retrouves tout.</p>${bouton('Relier Google Drive', 'drive-relier', { v: 'b2', i: 'nuage' })}`;
  const j = G.age(), vieux = j > 7, n = S.photos.length, er = !phase && (o.echec || (o.essaiLe ? 'coupe' : null));
  const titre = phase === 'fenetre' ? 'Réponds dans la fenêtre de Google' : phase ? 'Copie en cours' : o.copieLe ? `Copié ${quand(o.copieLe)}` : 'Relié, aucune copie encore', sous = phase === 'envoi' ? 'Tu peux continuer à utiliser l’app.' : [o.courriel && e(o.courriel), o.copieLe && !phase ? `Dossier Ergol, ${Mo(o.copieO)}` : ''].filter(Boolean).join('<br>');
  return `<h3 id="dr">Google Drive</h3><div class="dr ${phase ? 'va' : o.copieLe && !vieux ? 'bon' : ''}" role="status">${ic(phase || !o.copieLe ? 'nuage' : vieux ? 'info' : 'ok', 22)}<span><b>${titre}</b>${sous ? `<small>${sous}</small>` : ''}${vieux && o.copieLe && !phase ? `<small>Ta dernière copie date de ${j} jours.</small>` : ''}</span></div>
  ${er ? `<p class="mise" role="alert">${ic('alerte', 20)}<span>${er === 'coupe' ? 'La dernière copie a été interrompue. Celle d’avant est intacte. Touche Copier maintenant.' : G.mot(er)}</span></p>` : ''}
  <div class="duo">${bouton('Copier maintenant', 'drive-copier', { x: phase ? 'aria-busy="true"' : '' })}${bouton('Mes copies', 'drive-retrouver', { v: 'b2', x: phase ? 'disabled' : '' })}</div>
  <button class="bascule" role="switch" aria-checked="${!!o.auto}" data-a="drive-auto"><span><b>Copie automatique</b><small>À la fin d’une séance, une fois par jour au plus. Une fenêtre de Google peut s’ouvrir un instant.</small></span><i></i></button>
  <button class="bascule" role="switch" aria-checked="${!!o.photos}" data-a="drive-photos"><span><b>Photos de repas dans la copie</b><small>${o.photos ? (n ? `Environ ${Mo(poids() * 1.35)} de plus dans Drive, chaque semaine` : 'Aucune photo pour l’instant') : 'Non copiées : elles restent seulement sur ce téléphone'}</small></span><i></i></button>
  ${phase ? '' : '<button class="lien" data-a="drive-delier">Délier Google Drive</button>'}`;
}
// Une seule ligne discrète sur l'accueil. null : rien à dire ici, faux : Drive n'est pas relié.
export function rappel() { if (S.demo) return false; const j = G.age(); return j == null ? false : j > 7 && !G.estVide(S) ? `<button data-a="drive-voir">${ic('nuage', 20)}<span>Ta dernière copie dans Drive date de ${j} jours.</span><b>Voir</b></button>` : null; }
// Déjà relié : le script de Google se prépare quand un bouton de copie s'affiche, pour que la fenêtre s'ouvre dans le geste.
export const preparer = () => { if (!S.demo && G.etat().relie) G.charger().catch(() => {}); };

export const relie = () => !S.demo && G.etat().relie;

/* ---------- Copier ---------- */
const instantane = async () => { const ph = G.etat().photos ? [...S.photos] : [], le = Date.now(), resume = G.resumer(S, ph.length); if (poids(ph) * 1.35 > G.REGLE.max) throw new G.ErrDrive('gros'); return { le, resume, blob: new Blob(await morceaux(exporter(S, new Date(le)), ph), { type: 'application/json' }) }; };
const A_COTE = { complete: 'Copié dans un nouveau fichier. Celui de cette semaine contenait plus de données : il est resté intact.', appareil: 'Copié dans un nouveau fichier, à côté de celui de ton autre appareil.' };
// Un refus de Google se tait jusqu'au lendemain : la copie automatique ne redemande rien d'ici là.
const rate = (x) => G.noter({ echec: x.code || 'autre', ...(G.estRefus(x) ? { refusLe: cle() } : {}) });
async function copier() {
  if (S.demo || G.occupe()) return; if (G.estVide(S)) { avis(G.mot('vide')); return; }
  try { const r = await G.copier(instantane, passer); retour('valide'); avis(r.aCote ? A_COTE[r.aCote] : 'Copié dans ton Drive', { long: !!r.aCote }); } catch (x) { retour('retire'); rate(x); } finally { passer(null); app.maj(); }
}
// Fin de séance : tout se passe à côté. Aucune attente, aucun message, aucune erreur ne remonte à la séance.
const due = () => { try { return !S.demo && G.autoDue() && !G.occupe() && !G.estVide(S); } catch { return false; } };
export const prevoir = () => { if (due()) G.charger().catch(() => {}); };
export function copieAuto() { if (due()) G.copier(instantane, passer).catch(rate).finally(() => passer(null)); }

/* ---------- Relier ---------- */
// Le script se charge à l'ouverture de cette feuille. Le bouton attend qu'il soit prêt : le toucher ouvre alors la fenêtre sans délai.
// Rend vrai si Drive est relié.
function ouvrirRelier() {
  return new Promise((res) => {
    let etat = 'charge', er = null; const f = feuille(() => `<p class="texte">Tes données vont dans un dossier « Ergol » de ton Drive, un fichier par semaine. Ergol n’efface jamais rien dans ton Drive.</p>${lignes([['ok', 'Ce qui est copié', 'Repas, séances, mesures, plan et réglages'], ['photo', 'Photos de repas', 'Non copiées, sauf si tu le choisis ensuite'], ['info', 'Ce qu’Ergol voit', 'Seulement les fichiers qu’il a créés, rien d’autre dans ton Drive']])}${er ? `<p class="mise" role="alert">${ic('alerte', 20)}<span>${G.mot(er)}</span></p>` : ''}${etat === 'script' ? bouton('Réessayer', 'dr-re') : bouton('Continuer avec Google', 'dr-ok', { x: etat === 'pret' ? '' : 'aria-busy="true"' })}<p class="texte petit" role="status">${etat === 'fenetre' ? 'Réponds dans la fenêtre de Google.' : 'Si Google précise que l’app est en test, touche Continuer.'}</p>`, { titre: 'Relier Google Drive', surFermer: (v) => res(!!v) });
    const aller = (x) => { etat = x; f.maj(); }, charger = async () => { er = null; aller('charge'); try { await G.charger(); aller('pret'); } catch (x) { er = x.code; aller('script'); } };
    f.el.addEventListener('click', async (v) => { const a = v.target.closest('[data-a]')?.dataset.a; if (a === 'dr-re') { v.stopPropagation(); retour('touche'); charger(); } else if (a === 'dr-ok' && etat === 'pret') { v.stopPropagation(); retour('touche'); er = null; const p = G.relier(); aller('fenetre'); try { await p; retour('valide'); f.fermer(true); } catch (x) { er = x.code || 'autre'; retour('retire'); aller('pret'); } } });
    charger();
  });
}
async function relier(poser) { if (!(await ouvrirRelier())) return; rafraichir(); if (G.estVide(S)) await retrouver(poser, true); else await copier(); }

/* ---------- Retrouver une copie ---------- */
// poser(o) valide, demande confirmation et restaure, comme pour un fichier. Il rend vrai si les données ont été remplacées.
export function retrouver(poser, siVide) {
  return new Promise((res) => {
    let L = null, er = null, lu = null, max = 12; const f = feuille(() => (lu ? attente('Lecture de la copie') : er && !L ? `<p class="mise" role="alert">${ic('alerte', 20)}<span>${G.mot(er)}</span></p>${bouton('Réessayer', 'dr-re')}` : !L ? attente('Recherche dans ton Drive') : !L.length ? `<p class="rien">${siVide ? 'Drive est relié. Il ne contient encore aucune copie : la première se fera après ta première séance, ou avec « Copier maintenant ».' : 'Aucune copie dans ton Drive. Si tu l’as mise à la corbeille de Drive, remets-la à sa place, puis reviens ici.'}</p>${bouton('Fermer', 'fermer-feuille', { v: 'b2' })}` : `<p class="texte">Choisis une copie. Tu verras son contenu avant de confirmer.</p>${er ? `<p class="mise" role="alert">${ic('alerte', 20)}<span>${G.mot(er)}</span></p>` : ''}<ul>${L.slice(0, max).map((c, i) => `<li><button class="ligne" data-copie="${i}"><span><b>${maj1(quand(c.le).replace(/^le /, 'Le '))}</b><small>${Number.isFinite(c.r.e + c.r.s + c.r.m) ? total(c.r) : e(c.nom)}</small><small>${c.ici ? 'De ce téléphone' : 'D’un autre appareil'}${Number.isFinite(c.o) ? `, ${Mo(c.o)}` : ''}</small></span>${ic('droite', 20)}</button></li>`).join('')}</ul>${L.length > max ? '<button class="lien centre" data-plus>Voir les plus anciennes</button>' : ''}`), { titre: 'Tes copies dans Drive', plein: true, surFermer: (v) => { fini = true; res(!!v); } }); let fini = false;
    const dire1 = () => { if (!fini) f.maj(); }, chercher = async () => { er = null; dire1(); try { L = await G.lister(); } catch (x) { er = x.code || 'autre'; } dire1(); };
    f.el.addEventListener('click', async (v) => {
      const t = v.target.closest('button'); if (!t || lu) return; const d = t.dataset; if (d.a === 'dr-re') { v.stopPropagation(); retour('touche'); chercher(); return; } if ('plus' in d) { max += 24; retour('touche'); f.maj(); return; } if (!d.copie) return;
      retour('touche'); er = null; lu = true; const p = G.lire(L[+d.copie]); f.maj(); let o; try { o = await p; } catch (x) { er = x.code || 'autre'; retour('retire'); } lu = null; if (fini) return; f.maj(); if (o && (await poser(o))) f.fermer(true);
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
  if (!(await confirmer({ titre: 'Délier Google Drive', texte: 'Ergol arrête de copier tes données. Les copies déjà faites restent dans ton Drive, dans le dossier Ergol. Tes données sur ce téléphone ne changent pas.', oui: 'Délier' }))) return;
  const net = await G.delier(); phase = null; rafraichir(); app.maj(); avis(net ? 'Délié. Tes copies restent dans ton Drive.' : 'Délié. Tes copies restent dans ton Drive. Pour retirer aussi Ergol de ton compte Google : myaccount.google.com/connections', { ms: net ? 0 : 9000 });
}
const basculer = (k) => { G.noter({ [k]: !G.etat()[k] }); retour('valide'); rafraichir(); };
export const brancher = (poser) => agir({ 'drive-relier': () => relier(poser), 'drive-copier': copier, 'drive-retrouver': () => retrouver(poser), 'drive-auto': () => basculer('auto'), 'drive-photos': () => basculer('photos'), 'drive-delier': delier });
