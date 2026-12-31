// Photo d'un repas. Ergol ne reconnaît aucun plat : la photo sert de mémoire, et une autre app peut en tirer une estimation si la personne la lui envoie.
import { S, uid, ensemble, ecrireBrouillon, mettre, sansCal } from '../store.js';
import { app, agir, REPAS, repasDuMoment } from '../app.js';
import { e, bouton, nb, feuille, avis, confirmer, attente, pasEcrit, $, $$ } from '../ui.js';
import { cle, relatif } from '../dates.js';
import { retour } from '../fx.js';
import { DEMANDE } from '../lecture.js';
import { reduire, photo, url, supprimer } from '../photos.js';
import { entrerMacros, coller, noter, instant, fermerTout } from './macros.js';
const TARD = 6 * 36e5;

const choisir = (cam) => new Promise((ok) => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (cam) i.capture = 'environment'; i.id = 'fichier-photo'; i.hidden = true; document.body.append(i); const fin = (f) => { i.remove(); ok(f || null); }; i.onchange = () => fin(i.files[0]); i.oncancel = () => fin(null); i.click(); });
// ctx : { r, d, remplace }
export function prendrePhoto(ctx) {
  const f = feuille(() => `<p class="texte">La photo reste sur ton téléphone. Une capture d’écran d’une autre app convient aussi.</p><div class="duo">${bouton('Appareil photo', 'ph-cam', { i: 'photo' })}${bouton('Galerie', 'ph-gal', { v: 'b2' })}</div>`, { titre: 'Photo du repas' });
  f.el.addEventListener('click', async (ev) => { const t = ev.target.closest('[data-a]'); if (!t) return; ev.stopPropagation(); retour('touche'); const q = await choisir(t.dataset.a === 'ph-cam'); if (!q) return; f.el.innerHTML = attente('Préparation de la photo'); try { const P = await garder(await reduire(q), ctx); f.fermer(); feuillePhoto(P, ctx); } catch { f.maj(); retour('retire'); avis('Cette image ne s’ouvre pas. Essaie une photo JPEG ou une capture d’écran.', { erreur: true, long: true }); } });
}
async function garder(r, ctx) {
  const P = { id: uid(), d: ctx.d, t: Date.now(), ...r }; try { await ensemble({ photos: [P] }); await ecrireBrouillon({ ph: P.id, r: ctx.r, d: ctx.d, t: P.t, e: ctx.remplace?.id || null, etape: 'choix' }); } catch { P.libre = true; } return P; // téléphone plein : elle sert maintenant, sans être gardée
}
const fiche = (ctx, P) => ({ id: uid(), d: ctx.d, t: instant(ctx.d, ctx.r), r: ctx.r, f: `photo:${P.id}`, n: 'Repas en photo', g: 100, p: [null, null, null, null, null], tot: 1, ac: 1, ph: P.id });
const plusTard = async (ctx, P) => { ctx.fini?.(); fermerTout(); await noter([fiche(ctx, P)], { mot: sansCal() ? 'Photo ajoutée' : 'Photo gardée, à compléter quand tu veux' }); };

export function feuillePhoto(P, ctx, etape = 'choix') {
  let fini = false, repli = false, copie = false, mot = ''; ctx.photo = P; ctx.fini = () => { fini = true; }; const sc = sansCal(), vieux = !!ctx.remplace;
  const corps = () => (sc ? `${P.libre ? '' : bouton('Garder la photo', 'ph-tard')}` : etape === 'claude' ? `${bouton('Coller la réponse', 'ph-coller')}<p class="texte petit" role="status">${e(mot || 'Copie la réponse dans l’autre app, puis reviens ici.')}</p>${repli ? `<div class="duo"><a class="b b2" href="${url(P, false)}" download="repas.jpg"><span>Enregistrer la photo</span></a><a class="b b2" href="https://claude.ai/new" target="_blank" rel="noopener noreferrer"><span>Ouvrir Claude</span></a></div>` : ''}${copie ? '' : `<textarea class="zone" rows="5" readonly aria-label="Texte à envoyer">${e(DEMANDE)}</textarea>`}<div class="duo">${bouton('Renvoyer', 'ph-envoi', { v: 'b2' })}${bouton('À la main', 'ph-main', { v: 'b2' })}</div>` : `${bouton('Demander à Claude', 'ph-envoi')}<p class="texte petit">Ergol ne reconnaît pas les plats. Ce bouton envoie la photo <b>hors de ton téléphone</b>, vers l’app que tu choisis. Tu reviens ensuite coller sa réponse : c’est une estimation.</p><div class="duo">${bouton('À la main', 'ph-main', { v: 'b2' })}${vieux ? bouton('Coller', 'ph-coller', { v: 'b2' }) : P.libre ? '' : bouton('Plus tard', 'ph-tard', { v: 'b2' })}</div>`) + (P.libre ? '<p class="mise">Ton téléphone manque de place : cette photo sert maintenant, mais ne sera pas gardée.</p>' : '') + (vieux ? '<button class="lien danger centre" data-a="ph-sup">Supprimer ce repas</button>' : '');
  const f = feuille(() => `<img class="ph-grande" src="${url(P, false)}" alt="Photo du repas"><div class="puces quatre" ${vieux ? 'hidden' : ''}>${Object.entries(REPAS).map(([k, n]) => `<button class="puce ${k === ctx.r ? 'actif' : ''}" data-r="${k}" aria-pressed="${k === ctx.r}">${n}</button>`).join('')}</div><div class="ph-actions">${corps()}</div>`, { titre: vieux ? 'Compléter ce repas' : 'Ton repas', plein: true, cl: 'f-photo', surFermer: () => { if (fini) return; ecrireBrouillon(null).catch(() => {}); if (vieux || P.libre) return; avis('Photo non ajoutée', { action: 'Garder', faire: () => noter([fiche(ctx, P)], { mot: 'Photo gardée, à compléter quand tu veux' }) }); } });
  const maj = () => { $('.ph-actions', f.el).innerHTML = corps(); };
  // Le texte part avec la photo si l'autre app l'accepte. Il est aussi copié, parce que beaucoup d'apps ne gardent que la photo.
  const envoyer = async () => {
    copie = false; try { await navigator.clipboard.writeText(DEMANDE); copie = true; } catch { /* le texte reste affiché */ } const q = new File([P.b], 'repas.jpg', { type: 'image/jpeg' }), O = [{ files: [q], text: DEMANDE }, { files: [q] }].find((x) => { try { return navigator.canShare?.(x); } catch { return false; } });
    if (!P.libre) ecrireBrouillon({ ph: P.id, r: ctx.r, d: ctx.d, t: P.t, e: ctx.remplace?.id || null, etape: 'claude' }).catch(() => {}); repli = !O; if (O) { try { await navigator.share(O); } catch (x) { if (x?.name === 'AbortError') { avis('Rien n’a été envoyé'); return; } repli = true; } }
    etape = 'claude'; ctx.est = true; mot = repli ? `Ce navigateur ne partage pas les photos. Enregistre-la, puis joins-la toi-même.${copie ? ' Le texte à coller est déjà copié.' : ''}` : copie ? 'Si l’autre app ne montre que la photo, colle : le texte est déjà copié. Puis copie sa réponse et reviens ici.' : 'Copie ce texte si l’autre app ne montre que la photo.'; maj();
  };
  f.el.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button'); if (!t) return; ev.stopPropagation(); const d = t.dataset; retour('touche');
    if (d.r) { ctx.r = d.r; for (const b of $$('[data-r]', f.el)) { b.classList.toggle('actif', b === t); b.setAttribute('aria-pressed', b === t); } } else if (d.a === 'ph-envoi') { t.setAttribute('aria-busy', 'true'); await envoyer(); t.removeAttribute('aria-busy'); }
    else if (d.a === 'ph-coller') { ctx.est = etape === 'claude' || undefined; coller(ctx); } else if (d.a === 'ph-main') { ctx.est = undefined; entrerMacros(ctx); } else if (d.a === 'ph-tard') plusTard(ctx, P).catch(pasEcrit);
    else if (d.a === 'ph-sup' && (await confirmer({ titre: 'Supprimer ce repas', texte: 'La photo part avec lui.', oui: 'Supprimer', danger: true }))) { fini = true; fermerTout(); await ensemble({ entrees: [] }, { entrees: [ctx.remplace.id] }); await supprimer([P.id]); retour('retire'); app.maj(); }
  });
}
// Repas à compléter : on repart de sa photo, ou du pavé si elle n'est plus là.
export function completer(x) { const P = photo(x.ph), ctx = { r: x.r, d: x.d, remplace: x }; P ? feuillePhoto(P, ctx) : entrerMacros(ctx); }
export function voir(id) {
  const P = photo(id); if (!P) return; const f = feuille(() => `<img class="ph-pleine" src="${url(P, false)}" alt="Photo du repas"><p class="texte petit">${relatif(P.d)}. ${nb(P.o / 1000)} ko, sur ce téléphone seulement.</p><button class="lien danger centre" data-a="ph-oter">Supprimer la photo</button>`, { titre: 'Photo du repas', plein: true, cl: 'f-photo' });
  f.el.addEventListener('click', async (ev) => { if (!ev.target.closest('[data-a=ph-oter]')) return; ev.stopPropagation(); if (!(await confirmer({ titre: 'Supprimer la photo', texte: 'Les chiffres du repas restent dans ton journal.', oui: 'Supprimer', danger: true }))) return; f.fermer(); await supprimer([id]); const l = S.entrees.filter((q) => q.ph === id).map(({ ph, ...q }) => q); if (l.length) await mettre('entrees', l); retour('retire'); app.maj(); });
}
// L'app a été fermée pendant qu'une autre était à l'écran : on reprend au même point. Après 6 heures, la photo devient un repas à compléter, rien n'est perdu.
export async function reprendre() {
  const b = S.brouillon; if (!b) return; const P = photo(b.ph), x = b.e ? S.entrees.find((q) => q.id === b.e) : null; if (!P || (b.e && !x)) { await ecrireBrouillon(null); return; } const ctx = { r: b.r, d: b.d, remplace: x || undefined };
  if (Date.now() - b.t < TARD) { if (b.etape === 'claude') ctx.est = true; feuillePhoto(P, ctx, b.etape); } else if (!x) await noter([fiche(ctx, P)], { mot: 'Ta photo est gardée, à compléter quand tu veux' }); else await ecrireBrouillon(null);
}
agir({ 'photo-voir': voir, 'photo-repas': () => prendrePhoto({ r: repasDuMoment(), d: cle() }), completer: (id) => { const x = S.entrees.find((q) => q.id === id); if (x) completer(x); } });
