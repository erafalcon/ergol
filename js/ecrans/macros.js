// Macros trouvées ailleurs : entrées au pavé, collées ou lues dans un fichier. Toujours une vérification avant d'enregistrer. Un champ absent reste vide.
import { S, uid, ensemble, ecrireReglages, ecrireBrouillon, mettre, suivreCible, degeler, cibleDu, totalJour, sansCal } from '../store.js';
import { app, gagner, REPAS } from '../app.js';
import { e, ic, bouton, nb, feuille, feuilleOuverte, avis, demander, clavier, taper, lireNb, unefois, $, $$ } from '../ui.js';
import { cle } from '../dates.js';
import { retour } from '../fx.js';
import { lire, calculee, ecartEnergie, MAX } from '../lecture.js';
import { Macros, MAC } from '../vues.js';
import { url } from '../photos.js';
import { demanderQuantite, texteQte } from './quantite.js';
import { morpher } from '../morphe.js';

export const fermerTout = () => { while (feuilleOuverte()) feuilleOuverte().fermer(); };
/* ---------- Le graphique du jour, en direct ---------- */
const cibles = (d) => { const c = cibleDu(d); return [c.kcal, c.prot, c.glu, c.lip, c.fib]; };
export function suiviJour(hote, d) { if (!hote || sansCal()) return null; const v = new Macros(hote, { id: 'jour', jour: d }); v.maj({ tot: totalJour(d), cible: cibles(d) }); return v; }
// sauf : l'entrée qu'on est en train de modifier, retirée du total pour ne pas compter deux fois.
export function suiviDirect(hote, d, sauf) { if (!hote || sansCal()) return { plus() {}, fondre() {} }; const v = new Macros(hote, { petit: true }); v.maj({ tot: totalJour(d, sauf), cible: cibles(d) }); return { vue: v, plus: (p) => v.maj({ plus: p.map((x) => x || 0) }), fondre: () => v.fondre() }; }

/* ---------- Écriture ---------- */
const empreinte = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
export const instant = (d, r) => { if (d === cle()) return Date.now(); const [y, m, j] = d.split('-').map(Number); return new Date(y, m - 1, j, { dej: 8, din: 12, sou: 18, col: 15 }[r]).getTime(); };
const arr = (x) => Math.round(x * 1e4) / 1e4, fin = (x) => Math.round(x * 1e8) / 1e8; // « pour 100 g » garde plus de décimales, pour redonner exactement la valeur entrée
// l : { n, g, v }. Sans quantité connue, les valeurs sont celles de la portion entière (tot). L'énergie calculée est marquée (kc), une estimation aussi (est).
export function entree(l, { r, d, ph, est }) {
  const kc = l.v[0] == null, v = [kc ? calculee(l.v) : l.v[0], ...l.v.slice(1)], g = l.g > 0 ? l.g : 100, n = (l.n || '').trim().slice(0, 60) || `${REPAS[r]}, macros`;
  return { id: uid(), d, t: instant(d, r), r, f: l.f || `main:${empreinte(n + v.join())}`, n, g, ...(l.g > 0 && l.u && l.q > 0 ? { u: l.u, q: l.q } : {}), p: l.g > 0 ? v.map((x) => (x == null ? null : fin((x * 100) / g))) : v, ...(l.g > 0 ? {} : { tot: 1 }), ...(kc ? { kc: 1 } : {}), ...(est ? { est: 1 } : {}), ...(ph ? { ph } : {}) };
}
export const valeurs = (x) => x.p.map((p) => (p == null ? null : arr((p * x.g) / 100)));
// L'écriture d'abord : tant qu'elle n'est pas faite, rien ne se ferme et rien n'est perdu.
export async function noter(L, { remplace, mot } = {}) {
  const d = L[0].d; await suivreCible(d); await gagner(() => ensemble({ entrees: L }, { entrees: remplace ? [remplace.id] : [] })); if (S.brouillon) await ecrireBrouillon(null); retour('valide');
  avis(mot || (L.length > 1 ? `${L.length} aliments ajoutés` : `${L[0].n} : ajouté`), { action: 'Annuler', faire: async () => { await ensemble({ entrees: remplace ? [remplace] : [] }, { entrees: L.map((x) => x.id) }); await degeler(d); app.maj(); } }); app.maj();
}

/* ---------- Saisie : cinq champs sous cinq colonnes, un seul pavé ---------- */
const val = (t) => { const v = lireNb(t); return Number.isFinite(v) ? v : null; }, txtDe = (v) => (v == null ? '' : nb(v, 1).replace(/\s/g, ''));
// Valeurs de départ pour 60 g, ou pour 100 g : la personne choisit ce qu'elle connaît (o.base = poids de sa portion). Le reste ne change pas.
// Une valeur est impossible si les macros pèsent plus que l'aliment, ou si l'énergie dépasse celle du gras pur.
export const impossible = (v, g) => g > 0 && ((v[1] || 0) + (v[2] || 0) + (v[3] || 0) > g * 1.05 || (v[4] || 0) > g * 1.05 || (v[0] || 0) > g * 9.5);
// o : { titre, v, n, g, jour, sauf, photo, importer, fav, sup, ok, garder }. garder(x) écrit avant que la feuille se ferme; si l'écriture est refusée, les chiffres restent à l'écran. Rend { n, g, v, fav }, 'sup', ou null.
export function saisie(o) {
  return new Promise((res) => {
    const T0 = MAC.map((_, i) => txtDe(o.v?.[i])), V0 = [...(o.v || [])], T = [...T0], garde = unefois(), max = [5, 4, 4, 4, 3]; let i = 0, neuf = true, g = o.g || null, qt = { u: o.u, q: o.q }, fav = false, nom = o.n || '', pour = o.base ? 'p' : null, gp = o.base || 0; const gBase = () => (pour === '100' ? 100 : gp);
    // Un champ qu'on n'a pas touché garde sa valeur exacte, même si l'écran l'arrondit.
    const v = () => T.map((t, j) => (t && t === T0[j] && V0[j] != null ? V0[j] : val(t))), k = () => calculee(v()), trop = () => v().some((x, j) => x > MAX.v[j]), non = () => !!pour && impossible([v()[0] ?? k(), ...v().slice(1)], gBase()), bon = () => !trop() && !non() && (pour ? (v()[0] ?? k()) != null : (v()[0] ?? k()) > 0);
    const note = () => { const w = v(), c = ecartEnergie(w); if (trop()) return 'Une de ces valeurs est trop grande pour un repas.'; if (non()) return `Impossible : ${nb(gBase(), 1)} g ne peuvent pas contenir autant. Vérifie le poids ou les chiffres.`; if (c != null) return `Ces macros donnent plutôt ${nb(c)} kcal. Vérifie, ou garde tel quel.`; if (w[0] == null && k() != null) return 'Énergie calculée : 4, 4 et 9 kcal par gramme.'; if (w[0] == null && w.some((x) => x != null)) return 'Ajoute l’énergie, ou protéines, glucides et lipides.'; return ''; };
    const f = feuille(() => `${o.photo ? `<img class="ph-bande" src="${url(o.photo, false)}" alt="Ta photo">` : ''}${o.importer ? `<div class="mac-imp"><button class="lien" data-imp="coller">${ic('copier', 20)}Coller</button><button class="lien" data-imp="fichier">${ic('fichier', 20)}Choisir un fichier</button></div>` : ''}${pour ? `<div class="base"><p>Valeurs pour</p><div class="puces"><button class="puce" data-pour="p"></button><button class="puce" data-pour="100">100 g</button></div><button class="ib" data-gp aria-label="Changer le poids de ma portion">${ic('crayon', 22)}</button></div>` : ''}${g || o.quantite ? `<button class="ligne-champ" data-g><span>Quantité</span><b>${g ? texteQte({ g, ...qt }) : '<em>Portion entière</em>'}</b></button>` : ''}<label class="champ mac-nom"><input id="mac-nom" value="${e(nom)}" maxlength="60" autocomplete="off" placeholder="Nom, facultatif" aria-label="Nom, facultatif"></label><div class="mv-hote"></div><div class="mac-champs" role="group" aria-label="Valeurs du repas">${MAC.map(([c, n], j) => `<button class="mac-c mv-${c}" data-i="${j}" aria-label="${n}"><b></b></button>`).join('')}</div><p class="saisie-note" role="status"></p>${clavier()}${o.fav ? `<button class="bascule" role="switch" aria-checked="false" data-fav><span><b>${o.fav === true ? 'Garder dans mes favoris' : o.fav}</b></span><i></i></button>` : ''}<div class="collant-bas ${o.sup ? 'duo-ic' : 'duo'}">${o.sup ? `<button class="b b2 carre" data-sup aria-label="Supprimer">${ic('poubelle')}</button>` : ''}${bouton('Suivant', 'mac-suiv', { v: 'b2' })}${bouton(o.ok || 'Enregistrer', 'mac-ok')}</div>`, { titre: o.titre || 'Macros du repas', plein: true, cl: 'f-macros', surFermer: (x) => res(x ?? null) });
    const S1 = suiviDirect($('.mv-hote', f.el), o.jour || cle(), o.sauf);
    const maj = () => { const w = v(), c = w[0] == null ? k() : null; $$('.mac-c', f.el).forEach((b, j) => { const t = T[j] || (j === 0 && c != null ? nb(c).replace(/\s/g, '') : ''), x = $('b', b); x.textContent = t || '0'; b.classList.toggle('actif', i === j); b.classList.toggle('neuf', i === j && neuf && !!T[j]); b.classList.toggle('vide', !T[j]); b.classList.toggle('calc', j === 0 && c != null); b.setAttribute('aria-pressed', i === j); }); $('.saisie-note', f.el).textContent = note(); $('[data-a=mac-ok]', f.el).disabled = !bon(); S1.plus([w[0] ?? c, ...w.slice(1)].map((x) => (pour ? ((x || 0) * gp) / gBase() : x))); for (const b of $$('[data-pour]', f.el)) { const a = b.dataset.pour === pour; if (b.dataset.pour === 'p') b.textContent = `Ma portion, ${nb(gp, 1)} g`; b.classList.toggle('actif', a); b.setAttribute('aria-pressed', a); } };
    maj(); f.el.addEventListener('input', (ev) => { if (ev.target.id === 'mac-nom') nom = ev.target.value; });
    f.el.addEventListener('keydown', (ev) => { if (ev.target.id === 'mac-nom') { if (ev.key === 'Enter') ev.target.blur(); return; } const q = ev.key === '.' ? ',' : ev.key === 'Backspace' ? 'eff' : /^[\d,]$/.test(ev.key) ? ev.key : null; if (q) { ev.preventDefault(); $(`[data-k="${q}"]`, f.el)?.click(); } });
    f.el.addEventListener('click', async (ev) => {
      const t = ev.target.closest('button'); if (!t || t.disabled) return; ev.stopPropagation(); const d = t.dataset;
      if (d.k) { retour('cran'); T[i] = taper(T[i], d.k, neuf, 1, max[i]); neuf = false; maj(); } else if (d.i) { retour('touche'); i = +d.i; neuf = true; maj(); } else if (d.a === 'mac-suiv') { retour('touche'); i = (i + 1) % 5; neuf = true; maj(); }
      else if ('fav' in d) { retour('touche'); fav = !fav; t.setAttribute('aria-checked', fav); } else if (d.imp) { retour('touche'); o.importer(d.imp); } else if ('sup' in d) f.fermer('sup');
      // Changer de base convertit ce qui est à l'écran. Changer le poids de la portion garde les chiffres : ce sont eux que la personne connaît.
      else if (d.pour) { retour('touche'); if (d.pour !== pour) { const a = gBase(), w = v(); pour = d.pour; const r = gBase() / a; for (let j = 0; j < 5; j++) if (w[j] != null) { V0[j] = w[j] * r; T0[j] = T[j] = txtDe(V0[j]); } neuf = true; } maj(); }
      else if ('gp' in d) { const x = await demanderQuantite({ titre: 'Poids de ma portion', id: o.id, n: o.n, g: gp }); if (x) { gp = x.g; qt = { u: x.u, q: x.q }; maj(); } }
      else if ('g' in d) { const y = await demanderQuantite({ id: o.id, n: nom, g: g || 0, ...qt }), x = y?.g; if (x) { qt = { u: y.u, q: y.q }; if (g) { const w = v(); for (let j = 0; j < 5; j++) if (w[j] != null) { V0[j] = (w[j] * x) / g; T0[j] = T[j] = txtDe(V0[j]); } } g = x; $('b', t).textContent = texteQte({ g, ...qt }); neuf = true; maj(); } }
      else if (d.a === 'mac-ok' && bon()) await garde(ev, async () => { const w = v(), x = { n: nom.trim(), g: pour ? gp : g, ...qt, v: pour ? w.map((q) => (q == null ? null : (q * gp) / gBase())) : w, fav }; S1.fondre(); if (o.garder) await o.garder(x); f.fermer(x); });
    });
  });
}
/* ---------- Les trois entrées ---------- */
// ctx : { r, d, photo, remplace, est }
export async function entrerMacros(ctx) {
  const garder = async (x) => { let f = null; if (x.fav) { const p = [x.v[0] ?? calculee(x.v), ...x.v.slice(1)], a = { id: `moi:${uid()}`, n: x.n || `${REPAS[ctx.r]}, macros`, p, por: [], g0: 100, tot: 1 }; await mettre('aliments', a); await ecrireReglages((r) => ({ favoris: [...(r.favoris || []), a.id] })); f = a.id; } await enregistrer([{ ...x, f }], ctx); };
  const x = await saisie({ jour: ctx.d, sauf: ctx.remplace?.id, photo: ctx.photo, fav: true, garder, importer: ctx.photo ? null : (q) => { (q === 'coller' ? coller : fichier)(ctx); } }); if (!x || x === 'sup') return false; fermerTout(); return true;
}
async function enregistrer(L, ctx) { const l = L.map((x) => entree(x, { r: ctx.r, d: ctx.d, ph: ctx.photo && !ctx.photo.libre ? ctx.photo.id : ctx.remplace?.ph, est: ctx.est })); if (ctx.remplace) l.forEach((x) => { x.t = ctx.remplace.t; }); await noter(l, { remplace: ctx.remplace }); ctx.fini?.(); }
export async function modifierMacros(x) {
  const y = await saisie({ titre: e(x.n), v: valeurs(x).map((q, i) => (i === 0 && x.kc ? null : q)), n: x.n, g: x.tot ? null : x.g, u: x.u, q: x.q, id: x.f, jour: x.d, sauf: x.id, sup: true, photo: null, garder: async (q) => { const n = entree({ ...q, n: q.n || x.n, f: x.f }, { r: x.r, d: x.d, ph: x.ph, est: x.est }); if (x.tot && x.g !== 100) { n.g = x.g; n.p = n.p.map((z) => (z == null ? null : fin((z * 100) / x.g))); } await gagner(() => mettre('entrees', { ...n, ...(x.m ? { m: x.m } : {}), id: x.id, t: x.t })); } }); if (!y) return null; if (y === 'sup') return 'sup';
  retour('valide'); app.maj(); return true;
}
export async function coller(ctx) {
  let t = ''; try { t = await navigator.clipboard.readText(); } catch { /* refusé ou absent : zone de texte */ } const x = lire(t, { jour: ctx.d }); if (x.lignes.length) verifier(x, ctx); else zone(ctx, x.quoi === 'texte' || x.quoi === 'tableau' ? t : '', x.avis[0] || (t.trim() ? 'Aucun chiffre lisible dans ce texte. Corrige-le, ou entre les macros à la main.' : ''));
}
function zone(ctx, t, mot) {
  const f = feuille(() => `<p class="texte petit">Texte d’une autre app, d’un site ou d’un assistant. En français ou en anglais.</p><textarea class="zone" id="zone-macros" rows="9" maxlength="200000" spellcheck="false" placeholder="Poulet et riz : 650 kcal, 42 g de protéines, 78 g de glucides, 18 g de lipides" aria-label="Texte à lire">${e(t.slice(0, 5000))}</textarea><p class="aide" role="alert">${e(mot)}</p>${bouton('Lire ce texte', 'zone-ok')}`, { titre: 'Coller un texte', plein: true, cl: 'f-zone' });
  f.el.addEventListener('click', (ev) => { if (!ev.target.closest('[data-a=zone-ok]')) return; ev.stopPropagation(); const x = lire($('textarea', f.el).value, { jour: ctx.d }); if (x.lignes.length) { retour('touche'); verifier(x, ctx); } else { retour('retire'); $('.aide', f.el).textContent = x.avis[0] || 'Aucun chiffre lisible. Écris par exemple : 650 kcal, protéines 42 g.'; } }); setTimeout(() => $('textarea', f.el)?.focus(), 380);
}
const texteDe = async (f) => { const b = new Uint8Array(await f.arrayBuffer()); if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); } };
export function fichier(ctx) {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.csv,.tsv,.json,.txt,.md,text/plain,text/csv,application/json'; i.id = 'fichier-macros'; i.hidden = true; document.body.append(i); i.oncancel = () => i.remove();
  i.onchange = async () => { const q = i.files[0]; i.remove(); if (!q) return; if (q.size > MAX.octets) { avis('Ce fichier dépasse 2 Mo. Exporte une période plus courte.', { erreur: true }); return; } let x; try { x = lire(await texteDe(q), { jour: ctx.d }); } catch { x = { lignes: [], avis: [] }; } if (x.lignes.length) verifier(x, ctx); else { retour('retire'); avis(x.avis[0] || 'Aucune valeur lisible dans ce fichier. Il faut un CSV, un JSON ou du texte.', { erreur: true, long: true }); } }; i.click();
}
/* ---------- Vérification : rien n'est enregistré avant ce bouton ---------- */
function verifier(x, ctx) {
  const L = x.lignes.map((l) => ({ ...l, oui: !x.choisir && !l.total })), c = (v, u) => (v == null ? '—' : `${nb(v, v < 10 ? 1 : 0)}${u}`), k = (l) => l.v[0] ?? calculee(l.v), pris = () => L.filter((l) => l.oui), manque = () => pris().find((l) => k(l) == null);
  const lib = () => (!pris().length ? (x.choisir ? 'Coche au moins une ligne' : 'Rien à ajouter') : `Ajouter ${pris().length > 1 ? `${pris().length} aliments` : 'ce repas'}`), tout = () => L.every((l) => l.oui || l.total), garde = unefois(), mot = () => { const m = manque(); return m ? `Il manque l’énergie de ${m.n ? `« ${m.n} »` : 'cette ligne'}. Touche-la pour la compléter, ou décoche-la.` : ''; };
  const rang = (l, i) => { const ec = ecartEnergie(l.v); return `<li class="ver ${l.oui ? '' : 'non'}"><button class="ib ver-c" data-oui="${i}" role="checkbox" aria-checked="${l.oui}" aria-label="Garder ${e(l.n || 'cette ligne')}">${l.oui ? ic('ok', 20) : ''}</button><button class="ver-l" data-l="${i}"><span><b>${e(l.n || 'Sans nom')}</b><small>${l.par100 ? 'Pour 100 g · ' : l.g ? `${texteQte(l)} · ` : ''}P ${c(l.v[1], '')} · G ${c(l.v[2], '')} · L ${c(l.v[3], '')} · F ${c(l.v[4], '')}</small>${ec != null ? `<small class="sens">Les macros donnent plutôt ${nb(ec)} kcal</small>` : ''}${l.par100 ? '<small class="sens">Touche pour changer la quantité</small>' : ''}</span><em>${k(l) == null ? '?' : nb(k(l))}<small>${l.v[0] == null && k(l) != null ? 'calculée' : 'kcal'}</small></em></button></li>`; };
  const f = feuille(() => `<div class="puces quatre">${Object.entries(REPAS).map(([q, n]) => `<button class="puce ${q === ctx.r ? 'actif' : ''}" data-r="${q}" aria-pressed="${q === ctx.r}">${n}</button>`).join('')}</div><div class="mv-hote"></div>${ctx.est ? '<p class="mise">Estimation faite à partir d’une photo. Corrige ce qui te semble faux.</p>' : ''}${x.avis.map((a) => `<p class="mise">${ic('info', 20)}<span>${e(a)}</span></p>`).join('')}${x.choisir ? '<div class="ver-t"><h3>Coche ce que tu as mangé</h3><button class="puce" data-a="ver-tout"></button></div>' : ''}<ul class="ver-u ${x.choisir ? 'choix' : ''}"></ul><p class="saisie-note" role="status"></p><div class="collant-bas">${bouton('', 'ver-ok')}</div>`, { titre: 'Vérifie avant d’ajouter', plein: true, cl: 'f-ver' }), S1 = suiviDirect($('.mv-hote', f.el), ctx.d, ctx.remplace?.id);
  const maj = () => { morpher($('.ver-u', f.el), L.map(rang).join('')); const b = $('[data-a=ver-ok]', f.el); $('span', b).textContent = lib(); b.disabled = !pris().length || !!manque(); $('.saisie-note', f.el).textContent = mot(); const v = $('[data-a=ver-tout]', f.el); if (v) v.textContent = tout() ? 'Tout décocher' : 'Tout cocher'; S1.plus([0, 1, 2, 3, 4].map((i) => pris().reduce((a, l) => a + ((i ? l.v[i] : k(l)) || 0), 0))); }; maj();
  f.el.addEventListener('click', async (ev) => {
    const t = ev.target.closest('button'); if (!t || t.disabled) return; ev.stopPropagation(); const d = t.dataset;
    if (d.r) { retour('touche'); ctx.r = d.r; for (const b of $$('[data-r]', f.el)) { b.classList.toggle('actif', b === t); b.setAttribute('aria-pressed', b === t); } } else if (d.oui) { retour('cran'); L[+d.oui].oui = !L[+d.oui].oui; maj(); }
    else if (d.a === 'ver-tout') { retour('cran'); const v = !tout(); for (const l of L) l.oui = v && !l.total; maj(); }
    else if (d.l) { retour('touche'); const l = L[+d.l], y = await saisie({ titre: 'Corriger', v: l.v, n: l.n, g: l.g, u: l.u, q: l.q, quantite: true, jour: ctx.d, sauf: ctx.remplace?.id, ok: 'OK' }); if (y && y !== 'sup') { Object.assign(l, { n: y.n, g: y.g, u: y.u, q: y.q, v: y.v, par100: l.par100 && y.g === l.g }); maj(); } }
    else if (d.a === 'ver-ok') await garde(ev, async () => { S1.fondre(); await enregistrer(pris(), ctx); fermerTout(); });
  });
}
