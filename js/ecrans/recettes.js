// Recettes : la liste, et une fiche faite pour rester ouverte à côté de la cuisinière. Une portion s'ajoute au journal d'un seul toucher.
import { S, D, uid, mettre, oter, degeler, sansCal } from '../store.js';
import { agir, app, gagner, repasDuMoment } from '../app.js';
import { e, ic, bouton, nb, feuille, avis, unefois, $, $$ } from '../ui.js';
import { cle } from '../dates.js';
import { retour, calme } from '../fx.js';
import { ajouter } from './manger.js';
import { suiviDirect, instant, fermerTout, modifierMacros } from './macros.js';

const ALL = { ble: 'blé', lait: 'lait', oeufs: 'œufs', poisson: 'poisson', sesame: 'sésame', soya: 'soya', noix: 'noix', arachides: 'arachides', crustaces: 'crustacés', moutarde: 'moutarde', sulfites: 'sulfites' }, mots = (l) => l.map((a) => ALL[a] || a).join(', ');
export const allergenes = (m) => [m.allergenes.length && `Contient : ${mots(m.allergenes)}`, m.peut?.length && `Peut contenir : ${mots(m.peut)}`].filter(Boolean).join('. ');
export const PARTS = [[0.5, '½'], [1, '1'], [1.25, '1 ¼'], [1.5, '1 ½'], [2, '2']];
// Quantité d'une entrée notée en portions : g vaut 100 pour une portion.
export const enPortions = (g) => { const p = g / 100; return `${PARTS.find(([v]) => v === p)?.[1] || nb(p, 2)} portion${p >= 2 ? 's' : ''}`; };
export const duree = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`);
export const estRecette = (id) => /^rec:/.test(id || ''), recette = (id) => D.recettes.find((r) => r.id === String(id).replace(/^rec:/, ''));
export const commeAliment = (id) => { const rc = estRecette(id) && recette(id); return rc ? { id: `rec:${rc.id}`, n: rc.nom, p: rc.t, tot: 1 } : undefined; };
export const entreeRecette = (rc, part, r, d) => ({ id: uid(), d, t: instant(d, r), r, f: `rec:${rc.id}`, n: rc.nom, g: Math.round(part * 100), p: rc.t, tot: 1 });
// Un nombre ne quitte jamais son unité au bout d'une ligne.
const tx = (s) => e(s).replace(/([\d½¼¾]) (?=\S)/g, '$1\u00a0');
const permise = (rc) => ![...rc.allergenes, ...(rc.peut || [])].some((a) => (S.reglages.evites || []).includes(a)) && (!S.reglages.vege || rc.tags.includes('vege'));
export const recettesDe = (r) => D.recettes.filter((rc) => rc.r === (r === 'sou' ? 'din' : r) && permise(rc));
export const rangRecette = (rc) => `<li class="rang"><button class="ligne" data-rec="${rc.id}"><span><b>${e(rc.nom)}</b><small>${duree(rc.min)} · ${rc.portions > 1 ? `${rc.portions} portions` : '1 portion'}</small></span>${sansCal() ? '' : `<em>${nb(rc.t[0])}<small>${nb(rc.t[1])} g prot.</small></em>`}</button><button class="ib plus" data-rec-vite="${rc.id}" aria-label="Ajouter une portion : ${e(rc.nom)}">${ic('plus')}</button></li>`;

/* ---------- La liste ---------- */
function liste() {
  const garde = unefois(), G = [['dej', 'Déjeuners'], ['din', 'Dîners et soupers'], ['col', 'Collations']];
  const f = feuille(() => { const cache = D.recettes.filter((rc) => !permise(rc)).length; return `${G.map(([r, n]) => { const l = recettesDe(r); return l.length ? `<h3>${n}</h3><ul>${l.map(rangRecette).join('')}</ul>` : ''; }).join('')}${cache ? `<p class="texte petit">${cache > 1 ? `${cache} recettes cachées` : 'Une recette cachée'} par tes choix dans Réglages, Affichage et repas.</p>` : ''}`; }, { titre: 'Recettes', plein: true, cl: 'f-recettes' });
  f.el.addEventListener('click', (ev) => toucher(ev, garde, () => [repasDuMoment(), cle()]));
}
// Un toucher sur une recette dans une liste, d'où qu'elle vienne. Rend vrai si c'en était un.
export async function toucher(ev, garde, ou) {
  const t = ev.target.closest('[data-rec],[data-rec-vite]'); if (!t) return false; const [r, d] = ou();
  if (t.dataset.rec) { retour('touche'); ouvrirRecette(t.dataset.rec, { r, d }); } else await garde(ev, async () => { await ajouter([entreeRecette(recette(t.dataset.recVite), 1, r, d)]); fermerTout(); });
  return true;
}

/* ---------- La fiche ---------- */
const faites = new Map(); // étapes cochées, tant que l'app reste ouverte
// L'écran reste allumé pendant que la fiche est ouverte. Le téléphone peut refuser : rien ne s'affiche alors.
function veille(dire) {
  let v = null, fini = false; const prendre = async () => { if (fini || document.hidden || !navigator.wakeLock) return; try { const w = await navigator.wakeLock.request('screen'); if (fini) { w.release(); return; } v = w; dire(); } catch { /* batterie faible ou refus */ } };
  document.addEventListener('visibilitychange', prendre); prendre(); return () => { fini = true; document.removeEventListener('visibilitychange', prendre); v?.release().catch(() => {}); };
}
// o : { r, d } pour ajouter, { entree } pour changer la quantité d'une recette déjà notée, part : portion de départ
export function ouvrirRecette(id, o = {}) {
  const rc = recette(id); if (!rc) return null; const x = o.entree, r = x?.r || o.r || repasDuMoment(), d = x?.d || o.d || cle(), sc = sansCal(), garde = unefois(); if (!faites.has(rc.id)) faites.set(rc.id, new Set()); const ok = faites.get(rc.id);
  const p0 = x ? x.g / 100 : o.part || 1; let part = p0, libre = () => {};
  // Une recette déjà notée garde les chiffres de ce jour-là, même si la fiche a changé depuis.
  const t = x?.p || rc.t, kc = () => (t[0] || 0) * part, lib = () => (x ? 'Enregistrer' : sc ? `Ajouter ${enPortions(part * 100)}` : `Ajouter ${nb(kc())} kcal`), choix = PARTS.some(([v]) => v === p0) ? PARTS : [...PARTS, [p0, nb(p0, 2)]].sort((a, b) => a[0] - b[0]);
  const f = feuille(() => `<p class="rc-quand">${e(rc.quand)}</p><div class="trio rc-meta"><div><span>Temps</span><b>${duree(rc.min)}</b></div><div><span>Travail</span><b>${duree(rc.actif)}</b></div><div><span>Donne</span><b>${rc.portions}<small> portion${rc.portions > 1 ? 's' : ''}</small></b></div></div>
  <div class="rc-nav" role="group" aria-label="Aller à">${[['part', 'Ta portion'], ['ing', 'Ingrédients'], ['et', 'Étapes']].map(([k, n]) => `<button data-vers="${k}">${n}</button>`).join('')}</div>
  <section class="rc-part" data-ici="part"><h3>Ta portion${rc.part ? `<span>1 portion : ${e(rc.part)}</span>` : rc.portions > 1 ? `<span>1 portion : 1/${rc.portions} du plat</span>` : ''}</h3><div class="puces">${choix.map(([v, n]) => `<button class="puce ${v === part ? 'actif' : ''}" data-part="${v}" aria-pressed="${v === part}" aria-label="${n} portion${v >= 2 ? 's' : ''}">${n}</button>`).join('')}</div><div class="mv-hote"></div>${!sc && x ? `<button class="lien modif" data-corriger>${ic('crayon', 20)}Corriger les valeurs de ce repas</button>` : ''}${!sc && rc.noteKcal ? `<p class="texte petit">${e(rc.noteKcal)}</p>` : ''}</section>
  <section data-ici="ing"><h3>Ingrédients<span>${rc.portions > 1 ? `pour ${rc.portions} portions` : 'pour 1 portion'}</span></h3><ul class="rc-ing">${rc.ingredients.map(([, g, q, n]) => `<li><b>${nb(g)} g</b><span>${e(n[0].toUpperCase() + n.slice(1))}<small>${tx(q)}</small></span></li>`).join('')}</ul></section>
  <section data-ici="et"><h3>Étapes<span class="rc-veille"></span></h3><ol class="rc-et">${rc.etapes.map((q, i) => `<li><button data-etape="${i}" role="checkbox" aria-checked="${ok.has(i)}"><i>${ok.has(i) ? ic('ok', 26) : i + 1}</i><span>${tx(q)}</span></button></li>`).join('')}</ol></section>
  <section class="rc-truc"><h3>Le truc</h3><p>${tx(rc.truc)}</p></section>
  <section class="rc-fin"><h3>Conservation</h3><p>${tx(rc.conservation)}</p><h3>Allergènes</h3><p>${e(allergenes(rc) || 'Aucun des allergènes suivis.')}${allergenes(rc) ? '.' : ''}${rc.attention ? ` ${e(rc.attention)}` : ''} L’étiquette des produits fait toujours foi.</p></section>
  <div class="collant-bas ${x ? 'duo-ic' : ''}">${x ? `<button class="b b2 carre" data-sup aria-label="Supprimer">${ic('poubelle')}</button>` : ''}${bouton(lib(), 'rc-ok', x ? {} : { i: 'plus' })}</div>`, { titre: e(rc.nom), plein: true, cl: 'f-recette', surFermer: () => libre() });
  const S1 = suiviDirect($('.mv-hote', f.el), d, x?.id), vif = () => S1.plus(t.map((v) => (v || 0) * part)); vif();
  libre = veille(() => { const v = $('.rc-veille', f.el); if (v) v.textContent = 'l’écran reste allumé'; });
  f.el.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const q = b.dataset;
    if (q.part) { retour('touche'); part = +q.part; for (const c of $$('[data-part]', f.el)) { const a = +c.dataset.part === part; c.classList.toggle('actif', a); c.setAttribute('aria-pressed', a); } $('[data-a=rc-ok] span', f.el).textContent = lib(); vif(); }
    else if (q.vers) { retour('touche'); $(`[data-ici=${q.vers}]`, f.el).scrollIntoView({ block: 'start', behavior: calme() ? 'auto' : 'smooth' }); }
    else if (q.etape) { const i = +q.etape, on = !ok.has(i); on ? ok.add(i) : ok.delete(i); retour(on ? 'cran' : 'touche'); b.setAttribute('aria-checked', on); $('i', b).innerHTML = on ? ic('ok', 26) : i + 1; }
    else if ('sup' in q) { await garde(ev, async () => { await oter('entrees', x.id); f.fermer(); await degeler(x.d); retour('retire'); app.maj(); avis(`${x.n} : retiré`, { action: 'Annuler', faire: async () => { await mettre('entrees', x); app.maj(); } }); }); }
    else if ('corriger' in q) { retour('touche'); const y = await modifierMacros({ ...x, g: Math.round(part * 100) }); if (y === true) f.fermer(); else if (y === 'sup') $('[data-sup]', f.el).click(); }
    else if (q.a === 'rc-ok') { ev.stopPropagation(); await garde(ev, async () => { S1.fondre(); if (x) { await gagner(() => mettre('entrees', { ...x, g: Math.round(part * 100) })); retour('valide'); app.maj(); f.fermer(); } else { await ajouter([entreeRecette(rc, part, r, d)]); ok.clear(); fermerTout(); } }); }
  });
  return f;
}
agir({ recettes: liste, recette: (id) => ouvrirRecette(id) });
