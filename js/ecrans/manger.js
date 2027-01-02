import { S, D, mettre, oter, ensemble, uid, chargerAliments, ecrireReglages, ecrireJour, jourDe, suivreCible, degeler, cibleDu, ecartDe, sansCal, mesCibles, semaine } from '../store.js';
import { suggerer, modeIdees, habitudes } from '../nutrition.js';
import { TYPE } from './plan.js';
import { agir, app, gagner, REPAS, repasDuMoment, aliment, prefere, version, origine, completerAliment } from '../app.js';
import { e, ic, bouton, rond, num, nb, jauge, feuille, avis, demander, clavier, attente, unefois, $ } from '../ui.js';
import { cle, plus, ecart, relatif } from '../dates.js';
import { macros, somme } from '../calc.js';
import { retour } from '../fx.js';
import { indexer, chercher, ETATS } from '../recherche.js';
import { scanner } from '../codebarre.js';
import { entrerMacros, modifierMacros, saisie, suiviJour, suiviDirect, instant, valeurs } from './macros.js';
import { prendrePhoto, completer } from './photo.js';
import { photo, url } from '../photos.js';
import { calculee } from '../lecture.js';
import { Quantite, demanderQuantite, enUnite, texteQte, garderUnite } from './quantite.js';
import { ouvrirRecette, toucher, allergenes, duree, enPortions, estRecette, commeAliment, recettesDe, rangRecette } from './recettes.js';
let jour = cle(), auj0 = cle(), fA = null, etat = { r: 'dej', q: '', onglet: 'souvent' }, ajoutes = new Set();
const jourVu = () => { if (auj0 !== cle()) { if (jour === auj0) jour = cle(); auj0 = cle(); } return jour; };
export const remettreAujourdhui = () => { jour = cle(); };

/* Aliments fréquents : les 60 derniers jours, avec un bonus pour le même repas. */
export function frequents(r, max = 20) {
  const lim = plus(cle(), -60), m = new Map();
  for (const x of S.entrees) if (x.d >= lim && x.f && !x.ac && !/, macros$/.test(x.n)) {
    // La fiche d'aujourd'hui, pas les chiffres corrigés d'un seul repas. Sa version passe avant l'original.
    const a = prefere(x.f) || commeAliment(x.f) || { id: x.f, n: x.n, p: x.p, tot: x.tot }, o = m.get(a.id) || { nb: 0 }; Object.assign(o, { id: a.id, n: a.n, p: a.p, tot: a.tot, etat: a.etat, de: a.de, g: x.g }); o.nb += r && x.r === r ? 3 : 1; m.set(a.id, o);
  }
  return [...m.values()].sort((a, b) => b.nb - a.nb).slice(0, max);
}
const dernierG = (id) => { for (let i = S.entrees.length - 1; i >= 0; i--) if (S.entrees[i].f === id && !S.entrees[i].ac) return S.entrees[i].g; return null; };
// qt : { u, q } si la personne vient de choisir une unité; sinon celle qu'elle utilise d'habitude pour cet aliment.
const faire = (a, g, r, d, qt = enUnite(a, g)) => ({ id: uid(), d, t: instant(d, r), r, f: a.id, n: a.n, g: Math.round(g * 1000) / 1000, ...(qt.u && qt.q > 0 ? { u: qt.u, q: qt.q } : {}), p: a.p, ...(a.tot ? { tot: 1 } : {}) }), copie = (x) => ({ id: x.f, n: x.n, p: x.p, tot: x.tot }), qteDe = (x) => ({ u: x.u, q: x.q });
export async function ajouter(l) { if (!l?.length) return; for (const d of new Set(l.map((x) => x.d))) await suivreCible(d); await gagner(() => mettre('entrees', l)); retour('valide'); const n = l.length; avis(n > 1 ? `${n} aliments ajoutés` : `${l[0].n} : ajouté`, { action: 'Annuler', faire: async () => { await oter('entrees', l.map((x) => x.id)); await degeler(l[0].d); app.maj(); } }); app.maj(); }
export async function ajouterRapide(id, g) { const a = prefere(id) || frequents(null, 99).find((x) => x.id === id); if (a) await ajouter([faire(a, g, repasDuMoment(), cle())]); }

const LIB = ['Énergie', 'Protéines', 'Glucides', 'Lipides', 'Fibres'];
const TYPE_NOTE = { gym: 'un peu plus de glucides pour ta séance', sport: 'plus de glucides pour jouer', repos: 'un peu moins de glucides, le total de la semaine ne change pas' }, typeNote = (d, t) => (t === 'repos' && Math.abs(ecartDe(d)) >= 100 ? 'un peu moins de glucides' : TYPE_NOTE[t]);
export function rendu() {
  jourVu(); const c = cibleDu(jour), sc = sansCal(), L = S.entrees.filter((x) => x.d === jour), t = somme(L), hier = S.entrees.filter((x) => x.d === plus(jour, -1) && !x.ac), jr = jourDe(jour), H = habitudes(L), vide = L.filter((x) => x.ac), phs = new Set();
  const reste = c.kcal - t[0], q = t[0] / c.kcal;
  const sec = Object.entries(REPAS).map(([r, nom]) => {
    const l = L.filter((x) => x.r === r), h = hier.filter((x) => x.r === r);
    if (!l.length) return h.length ? `<section class="repas vide"><h2>${nom}</h2><button class="ligne" data-a="copier-hier:${r}">${ic('copier', 20)}<span><b>Reprendre celui d’hier</b><small>${e(h.map((x) => x.n.split(',')[0]).join(', '))}</small></span>${sc ? '' : `<em>${nb(somme(h)[0])}</em>`}</button></section>` : '';
    const s = somme(l);
    return `<section class="repas"><h2>${nom}${sc ? '' : `<span>${nb(s[1])} g prot. · ${nb(s[0])} kcal</span>`}</h2>${l.map((x) => { const m = macros(x.p, x.g), P = x.ph && !phs.has(x.ph) && photo(x.ph); if (P) phs.add(x.ph); const li = `<button class="ligne" data-a="${x.ac ? 'completer' : 'editer'}:${e(x.id)}"><span><b>${e(x.n)}</b>${sc ? '' : x.ac ? '<small class="sens">À compléter</small>' : `<small>${x.tot ? enPortions(x.g) : texteQte(x)} · ${x.p[1] == null ? 'protéines non notées' : `${nb(m[1])} g de protéines`}${x.est ? ' · estimation' : ''}</small>`}</span>${sc ? '' : `<em>${x.ac ? '?' : nb(m[0])}</em>`}</button>`; return P ? `<div class="rang"><button class="vig" data-a="photo-voir:${e(x.ph)}" aria-label="Voir la photo"><img src="${url(P)}" width="52" height="52" alt=""></button>${li}</div>` : li; }).join('')}${l.some((x) => !x.ac) ? `<button class="lien" data-a="garder-repas:${r}">${ic('etoile', 18)}Garder ce repas en favori</button>` : ''}</section>`;
  }).join('');
  const tete = `<header class="tete jour">${rond('gauche', 'jour:-1', 'Jour précédent')}<h1>${relatif(jour)}</h1>${rond('droite', 'jour:1', 'Jour suivant', jour >= cle() ? 'disabled' : '')}</header><button class="type-l" data-a="journee:${jour}"><b>${TYPE[c.type]}</b>${sc ? '' : `<span>${typeNote(jour, c.type)}</span>`}</button>`;
  const corps = sc ? `<section class="bilan"><div class="trio hab"><div><span>Repas</span><b>${num('m-rep', H.repas)}<small> / 3</small></b></div><div><span>Protéines</span><b>${num('m-hp', H.proteines)}<small> / 3</small></b></div><div><span>Végétaux</span><b>${num('m-hv', H.vegetaux)}<small> / 3</small></b></div></div><p class="etat">Combien de repas contiennent une source de protéines, et un légume, un fruit ou un grain entier.</p></section>`
    : `<section class="bilan"><div class="gros-chiffre"><b>${num('m-kcal', t[0])}</b><span>sur ${nb(c.kcal)} kcal</span></div><p class="etat">${!L.length ? 'Rien de noté pour cette journée.' : q < 0.95 ? `Il reste ${nb(reste)} kcal avant ta cible.` : q <= 1.05 ? 'Dans ta cible.' : `${nb(-reste)} kcal de plus que ta cible. Une journée ne change pas ta tendance.`}${vide.length ? ` ${vide.length > 1 ? `${vide.length} photos attendent leurs` : 'Une photo attend ses'} chiffres.` : ''}</p><div class="mv-hote"></div>${c.fib == null ? '<p class="texte petit">Cible de fibres après 4 journées complètes.</p>' : ''}</section>`;
  const complet = L.length ? `<section class="pad fin-j"><button class="bascule" role="switch" aria-checked="${!!jr?.complet && (sc || !vide.length)}" data-a="complete" ${vide.length && !sc ? 'disabled' : ''}><span><b>Journée complète</b><small>${vide.length && !sc ? 'Complète d’abord la photo : sans ses chiffres, la journée fausserait ta cible.' : jr?.complet ? (sc ? 'Merci, c’est noté.' : 'Merci, ça aide à ajuster ta cible.') : 'Tout est noté? Une journée incomplète n’est jamais comptée.'}</small></span><i></i></button>${jr?.complet && (sc || !vide.length) ? `<h3>Ta faim aujourd’hui</h3><div class="puces trois-p">${[['1', 'Faible'], ['2', 'Normale'], ['3', 'Forte']].map(([v, n]) => `<button class="puce ${jr.faim === +v ? 'actif' : ''}" data-a="faim:${v}" aria-pressed="${jr.faim === +v}">${n}</button>`).join('')}</div>` : ''}</section>` : '';
  return `${tete}${corps}${jour === cle() ? `<div class="pad"><button class="ligne idees" data-a="idees">${ic('manger', 22)}<span><b>Idées de repas</b><small>${{ avant: 'Facile à digérer, avant de bouger', apres: 'Pour refaire le plein après l’effort' }[modeIdees(moment(), repasDuMoment())] || (sc ? 'Selon l’heure et ta journée' : 'Selon ce qu’il te reste')}</small></span>${ic('droite', 20)}</button><button class="ligne" data-a="recettes">${ic('fichier', 22)}<span><b>Recettes</b><small>${D.recettes.length} plats, avec les quantités et les étapes</small></span>${ic('droite', 20)}</button></div>` : ''}
  <div class="listes">${sec || `<p class="rien">Tes repas apparaîtront ici. Après quelques jours, la plupart s’ajoutent d’une seule touche.</p>`}${complet}</div>
  <div class="barre-action">${bouton('Ajouter un aliment', 'ajouter', { i: 'plus' })}<button class="b b2 carre" data-a="code" aria-label="Lire un code-barres">${ic('code', 26)}</button></div>`;
}

export const apres = (el) => { suiviJour($('.mv-hote', el), jour); };

/* ---------- Idées de repas : ce qui reste, l'heure, et le sport ou la séance du jour ---------- */
function moment() {
  const auj = cle(), S0 = S.seances.filter((s) => s.d === auj), dern = S0.filter((s) => s.type !== 'cardio' || s.t1 - s.t0 >= 36e5).at(-1); if (dern && Date.now() - dern.t1 < 4 * 36e5) return 'apres';
  const W = semaine(), prevu = W?.sport.includes(auj) && !S0.some((s) => s.type === 'sport'), gym = W?.seances.some((s) => s.d === auj && !s.saut && (!s.fac || s.oui)) && !S0.some((s) => s.type === 'muscu'), h = new Date().getHours(); return (prevu && h < 20) || (gym && h >= 14 && h < 19) ? 'avant' : null;
}
// Recettes et favoris mangés depuis 5 jours : ils passent après les autres.
const recents = () => { const auj = cle(), de = plus(auj, -5), R = {}; for (const x of S.entrees) { const id = estRecette(x.f) ? x.f.slice(4) : x.m; if (id && x.d >= de && x.d <= auj) R[id] = Math.min(R[id] ?? 9, ecart(x.d, auj)); } return R; };
// Recettes, repas modèles et repas favoris. Un favori n'a pas d'allergènes connus : il ne sort pas si la personne a des aliments à éviter.
const reserve = () => [...D.recettes, ...D.modeles, ...(S.reglages.vege || S.reglages.evites?.length ? [] : S.repas.filter((m) => m.items.length).map((m) => ({ id: m.id, nom: m.nom, r: m.r === 'sou' ? 'din' : m.r, t: somme(m.items), tags: [], allergenes: [], min: 0, fav: true, items: m.items })))];
export function choisirIdees(r, mo, vus = []) {
  const v = somme(S.entrees.filter((x) => x.d === cle())), c = cibleDu(cle()), k = c.sans ? { ...mesCibles(), kcal: 2000, prot: 100, glu: 240, lip: 65 } : c, n = new Date(), h = n.getHours() + n.getMinutes() / 60, rest = h < 11 ? 3 : h < 15 ? 2 : 1;
  return suggerer(reserve(), { reste: [Math.max(0, k.kcal - v[0]), Math.max(0, k.prot - v[1]), k.glu - v[2], k.lip - v[3]], r, moment: mo, evites: S.reglages.evites || [], vege: S.reglages.vege, repasRestants: rest, fibres: true, jour: cle(), recents: recents(), minutes: r === 'sou' ? Math.max(60, (18.5 - h) * 60) : 60, vus }, 4);
}
export async function idees() {
  const garde = unefois(), mo = moment(), vus = new Set(); let r = repasDuMoment(), pret = !!D.aliments, L = null; const sc = sansCal();
  const mot = () => (mo === 'avant' ? (r === 'col' ? 'Tu bouges bientôt : des glucides faciles à digérer, peu de gras.' : 'Tu bouges aujourd’hui : un vrai repas maintenant, une collation légère avant l’effort.') : mo === 'apres' ? 'Après l’effort : des glucides et des protéines, sans urgence.' : '');
  const choix = () => { L = choisirIdees(r, mo, [...vus]); if (!L.length && vus.size) { vus.clear(); L = choisirIdees(r, mo); } };
  const rang = (m) => { const tx = `<b>${e(m.nom)}</b>${sc ? '' : `<small>${nb(m.t[0])} kcal · ${nb(m.t[1])} g prot. · ${nb(m.t[2])} g gluc.</small>`}<small>${m.etapes ? `<u>Voir la recette</u> · ${duree(m.min)}` : m.fav ? 'Ton repas favori' : `${m.min} min. ${e(m.note)}`}</small>${allergenes(m) ? `<small class="all">${e(allergenes(m))}</small>` : ''}`; return `<li class="idee">${m.etapes ? `<button class="idee-t" data-rec="${m.id}">${tx}</button>` : `<div>${tx}</div>`}<button class="ib plus" ${m.etapes ? 'data-rec-vite' : 'data-idee'}="${e(m.id)}" aria-label="Ajouter ${e(m.nom)}">${ic('plus')}</button></li>`; };
  const f = feuille(() => { if (!pret) return attente('Chargement de la table des aliments'); if (!L) choix(); const v = somme(S.entrees.filter((x) => x.d === cle())), c = cibleDu(cle()); return `<div class="collant"><div class="puces">${Object.entries(REPAS).map(([k, n]) => `<button class="puce ${k === r ? 'actif' : ''}" data-r="${k}" aria-pressed="${k === r}">${n}</button>`).join('')}</div></div><p class="texte petit">${mot()}${sc || c.kcal == null ? '' : ` Il te reste ${nb(Math.max(0, c.kcal - v[0]))} kcal et ${nb(Math.max(0, c.prot - v[1]))} g de protéines.`}</p>${L.length ? `<ul>${L.map(rang).join('')}</ul><div class="pied duo">${bouton('D’autres idées', 'idees-autres', { v: 'b2' })}${bouton('Recettes', 'recettes', { v: 'b2' })}</div>` : '<p class="rien">Aucun repas ne passe tes filtres. Change-les dans Réglages, Affichage et repas.</p>'}`; }, { titre: 'Idées de repas', plein: true, cl: 'f-idees' });
  f.el.addEventListener('click', async (v) => {
    const b = v.target.closest('button'); if (!b) return; if (await toucher(v, garde, () => [r, cle()])) return;
    if (b.dataset.r) { r = b.dataset.r; L = null; vus.clear(); retour('touche'); f.maj(); } else if (b.dataset.a === 'idees-autres') { v.stopPropagation(); retour('touche'); for (const m of L) vus.add(m.id); L = null; f.maj(); f.el.scrollTop = 0; }
    else if (b.dataset.idee) { await garde(v, async () => { const m = L.find((x) => x.id === b.dataset.idee); await ajouter((m.fav ? m.items : items(m)).map((x) => ({ ...faire(copie(x), x.g, r, cle(), m.fav ? qteDe(x) : undefined), m: m.id }))); f.fermer(); }); }
  });
  if (!pret) try { await chargerAliments(); indexer(D.aliments); pret = true; f.maj(); } catch { f.el.innerHTML = '<p class="rien erreur">La table des aliments n’a pas pu être chargée. Réessaie.</p>'; }
}
const items = (m) => m.items.map(([c, gr]) => { const a = D.aliment.get(`fcen:${c}`); return { f: a.id, n: a.n, g: gr, p: a.p }; });

/* ---------- Ajout ---------- */
function rangee(a, g, sous = '') { const m = macros(a.p, g), fait = ajoutes.has(a.id); return `<li class="rang"><button class="ligne" data-al="${e(a.id)}" data-g="${g}"><span><b>${e(a.n)}</b><small>${a.etat ? `<i class="etat-al ${a.etat}">${ETATS[a.etat][0]}</i> ` : ''}${a.de ? '<i class="etat-al toi">Ma version</i> ' : ''}${sansCal() ? a.tot ? enPortions(g) : `1 portion, ${texteQte({ g, ...enUnite(a, g) })}` : `${a.tot ? enPortions(g) : texteQte({ g, ...enUnite(a, g) })} · ${nb(m[0])} kcal · ${nb(m[1])} g prot.`}${sous}</small></span></button><button class="ib plus ${fait ? 'fait' : ''}" data-vite="${e(a.id)}" data-g="${g}" aria-label="Ajouter ${e(a.n)}, ${nb(g, 1)} grammes">${ic(fait ? 'ok' : 'plus')}</button></li>`; }
let lots = new Map();
const trouver = (id) => aliment(id) || commeAliment(id) || frequents(null, 500).find((x) => x.id === id);
function listeAjout() {
  const { q, onglet, r } = etat, g = (a) => dernierG(a.id) || a.g0 || 100;
  if (q.trim()) {
    if (!D.aliments) return attente('Chargement de la table des aliments');
    const res = chercher(q, S.aliments.map(completerAliment)); if (!res.length) return `<div class="rien"><p>Aucun aliment pour « ${e(q)} ».</p>${bouton('Créer cet aliment', 'creer', { v: 'b2', i: 'plus' })}</div>`;
    return `<ul>${res.map((a) => rangee(a, g(a))).join('')}</ul>`;
  }
  if (onglet === 'repas') {
    const h = S.entrees.filter((x) => x.d === plus(jour, -1) && x.r === r && !x.ac), mod = D.aliments ? D.modeles.filter((m) => (m.r === (r === 'sou' ? 'din' : r)) && !m.allergenes.some((a) => (S.reglages.evites || []).includes(a)) && (!S.reglages.vege || m.tags.includes('vege'))).map((m) => ({ ...m, items: items(m) })) : [];
    const rg = (m, id, nom) => { const s = somme(m); return `<li class="rang"><button class="ligne" data-repas="${e(id)}"><span><b>${e(nom)}</b><small>${e(m.map((x) => x.n.split(',')[0]).join(', '))}</small></span>${sansCal() ? '' : `<em>${nb(s[0])}<small>${nb(s[1])} g prot.</small></em>`}</button><button class="ib plus" data-repas="${e(id)}" aria-label="Ajouter ${e(nom)}">${ic('plus')}</button></li>`; };
    lots = new Map([['hier', h], ...S.repas.map((m) => [m.id, m.items]), ...mod.map((m) => [m.id, m.items])]); const rec = recettesDe(r);
    return `<ul>${h.length ? rg(h, 'hier', `${REPAS[r]} d’hier`) : ''}${[...S.repas].sort((a, b) => (b.r === r) - (a.r === r)).map((m) => rg(m.items, m.id, m.nom)).join('')}</ul>${rec.length ? `<h3>Recettes</h3><ul>${rec.map(rangRecette).join('')}</ul>` : ''}${mod.length ? `<h3>Repas vite faits</h3><ul>${mod.map((m) => rg(m.items, m.id, m.nom)).join('')}</ul>` : ''}`;
  }
  if (onglet === 'miens') { const fav = (S.reglages.favoris || []).map((id) => prefere(id) || trouver(id)).filter(Boolean), l = [...fav, ...S.aliments.filter((a) => !fav.some((x) => x.id === a.id) && !(version(a.id) && !a.de)).map(completerAliment)]; return `${l.length ? `<ul>${l.map((a) => rangee(a, g(a), a.id.startsWith('off:') ? ' · Open Food Facts' : '')).join('')}</ul>` : "<p class=\"rien\">Touche l’étoile d’un aliment pour le retrouver ici.</p>"}<div class="pied">${bouton('Créer un aliment', 'creer', { v: 'b2', i: 'plus' })}</div>`; }
  const f = frequents(r, 25); if (f.length >= 6) return `<ul>${f.map((a) => rangee(a, a.g)).join('')}</ul>`;
  if (!D.aliments) return attente('Chargement de la table des aliments');
  return `<ul>${[...f.map((a) => ({ ...a, g0: a.g })), ...D.courants.map(([c]) => prefere(`fcen:${c}`)).filter((a) => !f.some((x) => x.id === a.id))].slice(0, 40).map((a) => rangee(a, g(a))).join('')}</ul>`;
}
const maj = () => { const l = fA?.el.querySelector('.resultats'); if (l) l.innerHTML = listeAjout(); };
const charger = () => { if (!D.aliments) chargerAliments().then(() => { indexer(D.aliments); maj(); }).catch(() => { const l = fA?.el.querySelector('.resultats'); if (l) l.innerHTML = `<div class="rien erreur"><p>La table des aliments n’a pas pu être chargée. Vérifie la connexion, puis réessaie.</p>${bouton('Réessayer', 'ajouter-reessai', { v: 'b2' })}</div>`; }); };
export function ouvrirAjout(o = {}) {
  etat = { r: o.r || repasDuMoment(), q: '', onglet: 'souvent' }; ajoutes = new Set(); jourVu(); if (app.ecran !== 'manger') jour = cle();
  fA = feuille(() => `<div class="collant"><div class="puces">${Object.entries(REPAS).map(([k, n]) => `<button class="puce ${k === etat.r ? 'actif' : ''}" data-r="${k}" aria-pressed="${k === etat.r}">${n}</button>`).join('')}</div><label class="champ">${ic('chercher', 22)}<input id="cherche" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Chercher un aliment" aria-label="Chercher un aliment"><button type="button" class="ib" data-a="code" aria-label="Lire un code-barres">${ic('code')}</button></label><div class="acces">${sansCal() ? '' : `<button class="b b2" data-acces="macros">${ic('macros', 22)}<span>Macros</span></button>`}<button class="b b2" data-acces="photo">${ic('photo', 22)}<span>Photo</span></button></div><div class="onglets" role="tablist">${[['souvent', 'Souvent'], ['repas', 'Repas complets'], ['miens', 'Mes aliments']].map(([k, n]) => `<button role="tab" aria-selected="${k === etat.onglet}" data-onglet="${k}">${n}</button>`).join('')}</div></div><div class="resultats">${listeAjout()}</div>`, { titre: 'Ajouter', plein: true, surFermer: () => { fA = null; app.maj(); } });
  charger(); const garde = unefois();
  const sync = () => { for (const b of fA.el.querySelectorAll('[data-r]')) { const a = b.dataset.r === etat.r; b.classList.toggle('actif', a); b.setAttribute('aria-pressed', a); } for (const b of fA.el.querySelectorAll('[data-onglet]')) b.setAttribute('aria-selected', b.dataset.onglet === etat.onglet && !etat.q); maj(); };
  fA.el.addEventListener('input', (v) => { if (v.target.id === 'cherche') { etat.q = v.target.value; sync(); fA.el.scrollTop = 0; } });
  fA.el.addEventListener('click', async (v) => {
    const t = v.target.closest('button'); if (!t) return; if (await toucher(v, garde, () => [etat.r, jour])) return; const d = t.dataset;
    if (d.acces) { retour('touche'); const ctx = { r: etat.r, d: jour }; d.acces === 'macros' ? entrerMacros(ctx) : prendrePhoto(ctx); } else if (d.r) { retour('touche'); etat.r = d.r; sync(); } else if (d.onglet) { retour('touche'); etat.onglet = d.onglet; etat.q = ''; fA.el.querySelector('#cherche').value = ''; sync(); }
    else if (d.vite) await garde(v, async () => { const a = trouver(d.vite); await ajouter([faire(a, +d.g, etat.r, jour)]); ajoutes.add(a.id); t.classList.add('fait'); t.innerHTML = ic('ok'); });
    else if (d.al) { retour('touche'); const a = trouver(d.al); if (estRecette(a.id) && ouvrirRecette(a.id, { r: etat.r, d: jour, part: +d.g / 100 })) return; if (a.tot && !sansCal()) { const perso = S.aliments.some((x) => x.id === a.id), y = await saisie({ titre: e(a.n), v: valeurs({ p: a.p, g: 100 }), n: a.n, jour, ok: 'Ajouter', fav: perso ? 'Garder ces valeurs pour la suite' : false, garder: async (q) => { const b = { ...a, n: q.n || a.n, p: [q.v[0] ?? calculee(q.v) ?? a.p[0], ...q.v.slice(1)] }; if (q.fav) await mettre('aliments', b); await ajouter([faire(b, 100, etat.r, jour)]); } }); if (y && y !== 'sup') fA?.fermer(); } else portion(a, +d.g); }
    else if (d.repas) await garde(v, async () => { const its = lots.get(d.repas); await ajouter(its.map((x) => ({ ...faire(copie(x), x.g, etat.r, jour, qteDe(x)), ...(d.repas === 'hier' ? {} : { m: d.repas }) }))); fA?.fermer(); });
  });
}

/* ---------- Portion : un nombre, une unité, macros en direct ---------- */
export function portion(a, g, entree) {
  const garde = unefois(), id0 = origine(a.id), sc = sansCal(), Q = new Quantite({ id: a.id, n: a.n, por: a.por, g, u: entree ? entree.u || 'g' : undefined, q: entree?.q }), v = () => Q.g;
  const m = (i) => macros(a.p, v())[i], fav = () => (S.reglages.favoris || []).includes(id0);
  const nul = [1, 2, 3, 4].filter((i) => a.p[i] == null).map((i) => LIB[i].toLowerCase());
  const pors = [...(a.por || []).map(([n, gr]) => [gr, n.replace(/ du guide alimentaire = \d+ ?g$/, ' du guide alimentaire')]), [100, '100 g']].filter((x, i, t) => t.findIndex((y) => y[0] === x[0]) === i).slice(0, 14);
  const lib = () => (entree ? 'Enregistrer' : sc ? 'Ajouter' : `Ajouter ${nb(m(0))} kcal`);
  const note = !sc && D.notes[a.id.slice(5)], src = (i) => (i.startsWith('fcen:') ? 'Fichier canadien sur les éléments nutritifs, 2026' : i.startsWith('off:') ? 'Open Food Facts (ODbL), fiche remplie par le public' : 'Aliment personnel'), V = !entree && !a.de && version(a.id);
  const f = feuille(() => `${a.de ? `<div class="peser"><i class="etat-al toi">Ma version</i>${entree ? '' : '<button class="lien" data-origine>Revenir aux valeurs d’origine</button>'}</div>` : `<p class="officiel">${a.off && a.off !== a.n ? `${e(a.off)}. ` : ''}${src(a.id)}</p>`}${V ? `<button class="lien retour-o" data-version>Tu as ta version de cet aliment. L’ouvrir</button>` : ''}${a.etat ? `<p class="peser"><i class="etat-al ${a.etat}">${ETATS[a.etat][0]}</i> ${ETATS[a.etat][1]}</p>` : ''}${note ? `<p class="mise">${ic('info', 20)}<span>${e(note)}</span></p>` : ''}${Q.html(`<button class="ib fav ${fav() ? 'oui' : ''}" data-fav aria-label="Favori" aria-pressed="${fav()}">${ic('etoile')}</button>`, sc ? '' : `<button class="lien modif" data-modif>${ic('crayon', 20)}Modifier les valeurs</button>`)}<div class="puces defile">${pors.map(([gr, n]) => `<button class="puce" data-por="${gr}">${e(n)}${/^\d+ g$/.test(n) ? '' : `<small>${nb(gr, gr < 10 ? 1 : 0)} g</small>`}</button>`).join('')}</div><div class="mv-hote"></div>${nul.length && !sc ? `<p class="texte petit">Non mesuré : ${nul.join(', ')}.</p>` : ''}${clavier()}<div class="collant-bas ${entree ? 'duo-ic' : ''}">${entree ? `<button class="b b2 carre" data-sup aria-label="Supprimer">${ic('poubelle')}</button>` : ''}${bouton(lib(), 'portion-ok')}</div>`, { titre: e(a.n), plein: true, cl: 'f-portion' }), S1 = suiviDirect($('.mv-hote', f.el), entree?.d || jour, entree?.id);
  Q.brancher(f.el, () => { S1.plus(v() <= 5000 ? macros(a.p, v()) : []); const b = $('[data-a=portion-ok]', f.el); $('span', b).textContent = lib(); b.disabled = !Q.bon; });
  f.el.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button'); if (!t) return; const d = t.dataset;
    if ('fav' in d) { const on = !fav(); await ecrireReglages((r) => ({ favoris: [...(r.favoris || []).filter((x) => x !== id0), ...(on ? [id0] : [])] })); retour(on ? 'valide' : 'retire'); t.classList.toggle('oui', on); t.setAttribute('aria-pressed', on); }
    else if ('sup' in d) { await oter('entrees', entree.id); f.fermer(); await degeler(entree.d); retour('retire'); app.maj(); avis(`${a.n} : retiré`, { action: 'Annuler', faire: async () => { await mettre('entrees', entree); app.maj(); } }); }
    else if ('modif' in d) { retour('touche'); modifierValeurs(a, Q, entree, f); }
    else if ('version' in d) { retour('touche'); f.fermer(); portion(completerAliment(V), V.g0 || 100); }
    else if ('origine' in d) await garde(ev, async () => { const x = S.aliments.find((y) => y.id === a.id); await oter('aliments', a.id); retour('retire'); f.fermer(); maj(); app.maj(); const o = aliment(id0); if (o) portion(o, v() || 100); avis('Valeurs d’origine remises', { action: 'Annuler', faire: async () => { await mettre('aliments', x); maj(); app.maj(); const p = $('.f-portion:not(.part)'); if (p) $('[data-ferme].ib', p)?.click(); } }); }); // l'avis après la feuille : sinon elle l'efface, et « Annuler » avec
    else if (d.a === 'portion-ok') { ev.stopPropagation(); await garde(ev, async () => { S1.fondre(); if (!entree || Q.u !== (entree.u || 'g')) await garderUnite(a.id, Q.u); if (entree) { const { u, q, ...r } = entree; await gagner(() => mettre('entrees', { ...r, g: v(), ...Q.choix })); retour('valide'); app.maj(); } else { await ajouter([faire(a, v(), etat.r, jour, Q.choix)]); ajoutes.add(a.id); maj(); } f.fermer(); }); }
    else await Q.toucher(t);
  });
}
/* ---------- Modifier les valeurs ----------
   Sans repas en cours : ça crée ou change SA version. Depuis un repas noté : ce repas seulement, et les prochaines fois si elle le demande.
   L'original et les autres repas notés ne bougent jamais. */
async function modifierValeurs(a, Q, entree, f) {
  const g = Q.bon ? Q.g : 100, id0 = origine(a.id), connu = !!aliment(id0); let fait = null;
  const y = await saisie({ titre: entree ? 'Corriger ce repas' : 'Modifier les valeurs', v: macros(a.p, g).map((x, i) => (a.p[i] == null ? null : x)), n: a.n, base: g, id: a.id, jour: entree?.d || jour, sauf: entree?.id, ok: entree ? 'Corriger' : 'Enregistrer', fav: entree && connu ? 'Garder aussi pour les prochaines fois' : false, garder: async (x) => {
    const gp = Math.round(x.g * 1000) / 1000, n = x.n || a.n, k = (z) => (z == null ? null : Math.round((z * 1e10) / x.g) / 1e8), p = [k(x.v[0] ?? calculee(x.v)), ...x.v.slice(1).map(k)];
    if (!entree || x.fav) { const moi = S.aliments.find((z) => z.id === id0 && id0.startsWith('moi:')), av = moi || version(id0); fait = { av, ap: moi ? { ...moi, n, p, g0: gp } : { id: `ver:${id0}`, de: id0, n, p, por: gp === 100 ? [] : [['Ma portion', gp]], g0: gp } }; }
    const e2 = entree && { ...entree, n, p, g: gp, ...(Math.abs(gp - g) < 1e-3 ? Q.choix : {}), ...(x.fav ? { f: fait.ap.id } : {}) }; if (e2) { delete e2.kc; if (x.v[0] == null) e2.kc = 1; if (Math.abs(gp - g) >= 1e-3) { delete e2.u; delete e2.q; if (x.u && x.q > 0) Object.assign(e2, { u: x.u, q: x.q }); } }
    await gagner(() => ensemble({ ...(fait ? { aliments: [fait.ap] } : {}), ...(e2 ? { entrees: [e2] } : {}) })); if (!entree) await garderUnite(a.id, Q.u);
  } });
  if (!y) return; retour('valide'); f.fermer(); maj(); app.maj(); const annuler = async () => { await ensemble({ ...(fait?.av ? { aliments: [fait.av] } : {}), ...(entree ? { entrees: [entree] } : {}) }, fait && !fait.av ? { aliments: [fait.ap.id] } : {}); maj(); app.maj(); };
  if (!entree) portion(completerAliment(fait.ap), y.g); avis(entree ? (fait ? 'Ce repas et les prochains sont corrigés' : 'Ce repas est corrigé. L’aliment ne change pas') : 'Ta version est gardée', { action: 'Annuler', faire: async () => { await annuler(); if (!entree) { const o = $('.f-portion:not(.part)'); if (o) $('[data-ferme].ib', o)?.click(); } } });
}

/* ---------- Aliment personnel ---------- */
export function creer(pre = {}) {
  const val = { n: pre.n || etat.q || '', p: [null, null, null, null, null] }; let base = 100;
  const f = feuille(() => `<label class="champ texte"><span>Nom</span><input id="nom-al" value="${e(val.n)}" maxlength="60" autocomplete="off"></label><h3>Valeurs de l’étiquette</h3><button class="ligne-champ" data-base><span>Portion</span><b>${nb(base, 1)} g</b></button>${LIB.map((l, i) => `<button class="ligne-champ" data-i="${i}"><span>${l}</span><b>${val.p[i] == null ? '<em>À saisir</em>' : `${nb(val.p[i], 1)} ${i ? 'g' : 'kcal'}`}</b></button>`).join('')}<p class="aide" role="alert"></p>${bouton('Enregistrer cet aliment', 'al-ok')}`, { titre: 'Nouvel aliment', plein: true });
  f.el.addEventListener('input', (v) => { if (v.target.id === 'nom-al') val.n = v.target.value; });
  f.el.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button'); if (!t || f.pris) return;
    if ('base' in t.dataset) { const v = await demanderQuantite({ titre: 'Portion', n: val.n, g: base }); if (v) { base = Math.round(v.g * 100) / 100; f.maj(); } }
    else if (t.dataset.i) { const i = +t.dataset.i, v = await demander({ titre: LIB[i], unite: i ? 'g' : 'kcal', valeur: val.p[i], zero: true }); if (v != null) { val.p[i] = v; f.maj(); } }
    else if (t.dataset.a === 'al-ok') { ev.stopPropagation(); const er = $('.aide', f.el); if (!val.n.trim()) { er.textContent = 'Donne un nom à cet aliment.'; retour('retire'); return; } if (val.p.slice(0, 4).some((x) => x == null)) { er.textContent = 'Énergie, protéines, glucides et lipides sont requis.'; retour('retire'); return; } const a = { id: pre.id || `moi:${uid()}`, n: val.n.trim(), p: val.p.map((x) => (x == null ? null : Math.round((x / base) * 1e4) / 100)), por: base !== 100 ? [['1 portion', base]] : [], g0: base }; f.pris = true; try { await mettre('aliments', a); } finally { f.pris = false; } retour('valide'); f.fermer(); if (!fA) ouvrirAjout(); setTimeout(() => portion(a, base), 350); }
  });
}

agir({
  idees, complete: async () => { const on = !jourDe(jour)?.complet; await gagner(() => ecrireJour(jour, { complet: on || undefined })); retour(on ? 'valide' : 'retire'); app.maj(); }, faim: async (v) => { await ecrireJour(jour, { faim: +v }); app.maj(); },
  ajouter: () => ouvrirAjout(), 'ajouter-reessai': () => { maj(); charger(); }, creer: () => creer(),
  rapide: (a) => { const [id, g] = a.split('|'); return ajouterRapide(id, +g); },
  jour: (n) => { const k = plus(jour, +n); if (k <= cle()) { jour = k; app.maj(+n); } },
  editer: (id) => { const x = S.entrees.find((q) => q.id === id); if (x && estRecette(x.f) && ouvrirRecette(x.f, { entree: x })) return; if (x && !sansCal() && (x.tot || /^main:/.test(x.f))) { modifierMacros(x).then(async (q) => { if (q !== 'sup') return; await oter('entrees', x.id); await degeler(x.d); retour('retire'); app.maj(); avis(`${x.n} : retiré`, { action: 'Annuler', faire: async () => { await mettre('entrees', x); app.maj(); } }); }); return; } if (x) { etat.r = x.r; portion({ ...(aliment(x.f) || {}), id: x.f, n: x.n, p: x.p }, x.g, x); } },
  'copier-hier': async (r) => { const h = S.entrees.filter((x) => x.d === plus(jour, -1) && x.r === r && !x.ac); await ajouter(h.map((x) => faire(copie(x), x.g, r, jour, qteDe(x)))); },
  'garder-repas': (r) => { const l = S.entrees.filter((x) => x.d === jour && x.r === r && !x.ac); let nom = l.map((x) => x.n.split(',')[0]).slice(0, 3).join(', '); const f = feuille(() => `<label class="champ texte"><span>Nom du repas</span><input id="nom-repas" value="${e(nom)}" maxlength="60" autocomplete="off"></label><p class="texte petit">Tu le retrouveras dans « Repas complets », à ajouter d’une seule touche.</p>${bouton('Garder ce repas', 'gr-ok')}`, { titre: 'Repas favori' }); f.el.addEventListener('click', async (ev) => { if (!ev.target.closest('[data-a=gr-ok]')) return; ev.stopPropagation(); if (f.pris) return; f.pris = true; nom = $('#nom-repas', f.el).value.trim() || nom; await mettre('repas', { id: uid(), nom, r, items: l.map((x) => ({ f: x.f, n: x.n, g: x.g, p: x.p, ...(x.tot ? { tot: 1 } : {}), ...(x.u ? qteDe(x) : {}) })) }).finally(() => { f.pris = false; }); retour('valide'); f.fermer(); avis(`Repas gardé : ${nom}`); }); },
  code: () => scanner((a) => { if (!fA) ouvrirAjout(); const b = prefere(a.id) || a; setTimeout(() => portion(b, b.g0 || 100), 380); }, (code) => creer({ id: `off:${code}` })),
});
