// Briques d'interface : texte sûr, nombres animés, feuilles, pavé numérique, avis.
import { ressort, NET, RAIDE, calme, retour, chaque } from './fx.js';
import { morpher } from './morphe.js';
import { couche, enRecul } from './pile.js';
export const $ = (q, r = document) => r.querySelector(q);
export const $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const e = (s) => String(s ?? '').replace(/(\p{L})'(?=\p{L})/gu, '$1’').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const F = [0, 1, 2].map((d) => new Intl.NumberFormat('fr-CA', { minimumFractionDigits: 0, maximumFractionDigits: d })), Ff = [0, 1, 2].map((d) => new Intl.NumberFormat('fr-CA', { minimumFractionDigits: d, maximumFractionDigits: d }));
const prop = (s) => s.replace(/\u202f/g, '\u00a0').replace(/-/g, '\u2212');
export const nb = (v, d = 0) => prop(F[d].format(Math.abs(v) < 0.5 / 10 ** d ? 0 : v));
export const nbf = (v, d = 1) => prop(Ff[d].format(v));
export const pl = (n, un, des) => `${nb(n)} ${n > 1 ? des || `${un}s` : un}`;
export const signe = (v, d = 1) => (v > 0 ? '+' : '') + nbf(v, d);
export const lireNb = (s) => { const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(v) ? v : NaN; };

/* ---------- Icônes : grille de 24, trait de 1,5, bouts droits, une même main ---------- */
const I = {
  accueil: '<circle cx="12" cy="12" r="8.25"/><circle cx="12" cy="12" r="3"/><path d="M12 3.75V7M12 17v3.25M3.75 12H7M17 12h3.25"/>',
  manger: '<path d="M7 3.5v6a2.5 2.5 0 0 0 5 0v-6M9.5 3.5v17M16.5 20.5v-7M16.5 13.5c-1.7-1-2.2-2.8-2.2-5 0-2.7.9-5 2.2-5z"/>',
  bouger: '<path d="M7.500 12h9M7.500 6.500v11M4.750 8.750v6.500M16.500 6.500v11M19.250 8.750v6.500M2.500 12h2.250M19.250 12h2.250"/>',
  progres: '<path d="M3.750 20.250h16.500M4 15.500l5-5 3.500 3 7-8M15.250 5.500h4.250v4.250"/>',
  niveau: '<path d="M12 3.500l7.400 4.250v8.500L12 20.500l-7.400-4.250v-8.500zM8.500 14l3.500-3.500 3.500 3.500"/>',
  reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', moins: '<path d="M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  droite: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>', gauche: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', bas: '<path d="M5.500 9.500L12 16l6.500-6.500"/>',
  code: '<path d="M4 8V4.500h3.500M16.500 4.500H20V8M20 16v3.500h-3.500M7.500 19.500H4V16M8 8.500v7M11 8.500v7M13.500 8.500v7M16 8.500v7"/>',
  chercher: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>', etoile: '<path d="M12 4l2.400 5.200 5.600.700-4.100 3.900 1.100 5.600L12 16.600l-5 2.800 1.100-5.600L4 9.900l5.600-.700z"/>',
  effacer: '<path d="M8.500 5.500h11.750v13H8.500L3.250 12zM11.500 9.500l5 5M16.500 9.500l-5 5"/>', ok: '<path d="M4.500 12.500l5 5 10-11"/>', poubelle: '<path d="M4.500 6.500h15M9 6.500v-2.500h6v2.500M6.500 6.500l1 13.500h9l1-13.500"/>',
  echange: '<path d="M4 8.500h14.500M15 5l3.500 3.500L15 12M20 15.500H5.500M9 12l-3.500 3.500L9 19"/>', copier: '<path d="M8.500 8.500h11.500v11.500H8.500zM15.500 8.500V4H4v11.500h4.500"/>', chrono: '<circle cx="12" cy="13" r="7.250"/><path d="M12 9v4l2.500 2M9.500 2.750h5"/>',
  crayon: '<path d="M4.500 19.500l.8-4L16 4.800 19.200 8 8.500 18.700zM13.800 7l3.200 3.200"/>',
  photo: '<path d="M4 7.500h3.500L9 5h6l1.500 2.500H20V19H4z"/><circle cx="12" cy="13" r="3.500"/>', fichier: '<path d="M6 3.500h8.500L18 7v13.500H6zM14 3.500V7.500h4M9 12h6M9 15.500h6"/>', macros: '<path d="M4 20.500h16M6.500 17V9M12 17V4.500M17.500 17v-5"/>',
  nuage: '<path d="M7 18.500h10a3.750 3.750 0 0 0 .600-7.450A5.750 5.750 0 0 0 6.500 10 4.280 4.280 0 0 0 7 18.500z"/>',
  douleur: '<path d="M3 12.500h4l2.500-6 4 12 2.500-6h5"/>', info: '<circle cx="12" cy="12" r="8.250"/><path d="M12 11v5M12 7.750v.5"/>', alerte: '<path d="M12 4l9 15.500H3zM12 10v4.500M12 16.750v.5"/>',
};
export const ic = (n, t = 24) => `<svg class="ic" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="miter" aria-hidden="true">${I[n]}</svg>`;

/* ---------- Boutons ---------- */
export const bouton = (txt, a, { v = 'b1', i = '', x = '', type = 'button' } = {}) => `<button type="${type}" class="b ${v}" data-a="${e(a)}" ${x}>${i ? ic(i, 22) : ''}<span>${txt}</span></button>`;
export const rond = (i, a, titre, x = '') => `<button type="button" class="ib" data-a="${e(a)}" aria-label="${e(titre)}" ${x}>${ic(i)}</button>`;

/* ---------- Valeurs animées : l'écran peut être redessiné, le nombre continue d'où il était ---------- */
const memo = new Map();
export const num = (id, v, d = 0, fixe = false) => `<span class="num" data-num="${id}" data-v="${v}" data-d="${d}" data-f="${fixe ? 1 : ''}">${fixe ? nbf(memo.get(id)?.v ?? v, d) : nb(memo.get(id)?.v ?? v, d)}</span>`;
export const jauge = (id, part, cl = '') => `<span class="jauge ${cl}" data-jauge="${id}" data-v="${part}"><i></i></span>`;
// Repart de zéro, au moment où les chiffres deviennent visibles.
export const compter = (...ids) => { for (const id of ids) { const m = memo.get(id); if (m) { const v = m.r.cible; m.r.saut(0); m.r.vers(v); } } };
export function animer(racine) {
  for (const n of $$('[data-num]', racine)) {
    const id = n.dataset.num, v = +n.dataset.v, d = +n.dataset.d, f = n.dataset.f;
    let m = memo.get(id);
    const maj = (x) => { const s = f ? nbf(x, d) : nb(x, d); if (m.el.textContent !== s) m.el.textContent = s; };
    if (!m) { m = { el: n }; memo.set(id, m); m.r = ressort(v, (x) => { m.v = x; maj(x); }); m.v = v; m.r.saut(v); } else { m.el = n; maj(m.v); m.r.vers(v); }
  }
  for (const n of $$('[data-jauge]', racine)) {
    const id = 'j:' + n.dataset.jauge, v = +n.dataset.v; let m = memo.get(id);
    const maj = (x) => { m.el.firstElementChild.style.transform = `scaleX(${Math.max(0, Math.min(1, x))})`; };
    if (!m) { m = { el: n, v: 0 }; memo.set(id, m); m.r = ressort(0, (x) => { m.v = x; maj(x); }); maj(0); } else { m.el = n; maj(m.v); }
    m.r.vers(v);
  }
}

/* ---------- Pression : le contact part du doigt ---------- */
addEventListener('pointerdown', (ev) => { const b = ev.target.closest?.('.b,.ib,.ligne,.puce,.touche,.gros'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(); b.style.setProperty('--px', `${ev.clientX - r.left}px`); b.style.setProperty('--py', `${ev.clientY - r.top}px`); b.style.setProperty('--pe', (Math.max(r.width, r.height) * 0.22).toFixed(1)); b.classList.remove('lache'); b.classList.add('presse'); const fin = () => { b.classList.remove('presse'); b.classList.add('lache'); setTimeout(() => b.classList.remove('lache'), 320); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin); }, { passive: true });

/* ---------- Feuilles : montent du bas, se ferment en tirant vers le bas ---------- */
const pile = [], toucher = { x: -1e4, y: -1e4, t: -1e9 }; // dernier toucher confirmé, celui qui a pu ouvrir une feuille
globalThis.addEventListener?.('click', (ev) => { if (ev.isTrusted) Object.assign(toucher, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }); }, true);
export const ignoreRetour = enRecul;
export const feuilleOuverte = () => pile[pile.length - 1];
export function feuille(rendu, { titre = '', plein = false, surFermer, cl = '' } = {}) {
  const h = document.createElement('div'); h.className = `feuille ${plein ? 'plein' : ''} ${cl}`;
  h.innerHTML = `<div class="voile" data-ferme></div><section class="tole" role="dialog" aria-modal="true" aria-label="${e(titre)}"><div class="poignee"><i></i></div>${titre ? `<header class="ftete"><h2>${titre}</h2><button class="ib" data-ferme aria-label="Fermer">${ic('x')}</button></header>` : ''}<div class="fcorps"></div></section>`;
  const t = $('.tole', h), v = $('.voile', h), c = $('.fcorps', h);
  let ferme = false;
  const o = { el: c, h, maj() { const y = c.scrollTop, act = document.activeElement?.id; morpher(c, rendu(o)); c.scrollTop = y; if (act) document.getElementById(act)?.focus({ preventScroll: true }); animer(c); return o; }, fermer(val) { if (ferme) return; ferme = true; pile.splice(pile.indexOf(o), 1); relogerAvis(); y.vers(H() + 40); const fini = () => { h.remove(); }; h.classList.add('part'); setTimeout(fini, calme() ? 0 : 340); if (retourFocus?.isConnected) retourFocus.focus?.({ preventScroll: true }); quitter(); surFermer?.(val); } };
  const H = () => t.offsetHeight || 600;
  // Le contenu d'abord : s'il échoue, aucune feuille vide ne reste par-dessus l'écran.
  c.innerHTML = rendu(o); oterAvis(); const retourFocus = document.activeElement; document.body.append(h);
  const y = ressort(H() + 40, (x) => { t.style.transform = `translate3d(0,${Math.max(-0, x).toFixed(1)}px,0)`; v.style.opacity = Math.max(0, 1 - x / H()); }, { k: 260, c: 30 });
  t.style.transform = `translate3d(0,${H() + 40}px,0)`; y.vers(0); animer(c);
  // glisser pour fermer
  let d0 = null, dy = 0, vy = 0, t0 = 0;
  const prise = (ev) => { if (ev.target.closest('button,input')) return; if (!ev.target.closest('.poignee,.ftete')) return; d0 = ev.clientY; dy = 0; t0 = ev.timeStamp; t.setPointerCapture?.(ev.pointerId); };
  t.addEventListener('pointerdown', prise);
  t.addEventListener('pointermove', (ev) => { if (d0 == null) return; const n = ev.clientY - d0; vy = (n - dy) / Math.max(1, ev.timeStamp - t0); t0 = ev.timeStamp; dy = n; y.saut(n > 0 ? n : n * 0.15); });
  const lache = () => { if (d0 == null) return; d0 = null; if (dy > H() * 0.28 || vy > 0.7) { retour('touche'); o.fermer(); } else y.vers(0); };
  t.addEventListener('pointerup', lache); t.addEventListener('pointercancel', lache);
  h.addEventListener('click', (ev) => { if (ev.target.closest('[data-ferme]')) { retour('touche'); o.fermer(); } });
  // Le second toucher d'un double toucher tombe sur la feuille qui monte : il ne la referme pas et n'y choisit rien.
  const o0 = { ...toucher }, sourd = (ev) => { if (ev.isTrusted && ev.timeStamp - o0.t < 350 && Math.hypot(ev.clientX - o0.x, ev.clientY - o0.y) < 32) { ev.stopPropagation(); ev.preventDefault(); } }; for (const n of ['pointerdown', 'click']) h.addEventListener(n, sourd, true);
  pile.push(o); const quitter = couche(() => o.fermer());
  setTimeout(() => { if (!ferme && !c.contains(document.activeElement)) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }, 60);
  return o;
}
addEventListener('keydown', (ev) => { const o = pile[pile.length - 1]; if (!o) return; if (ev.key === 'Escape') o.fermer(); if (ev.key === 'Tab') { const f = $$('button:not([disabled]),input,select,[tabindex="0"]', o.h).filter((x) => x.offsetParent); if (!f.length) return; const i = f.indexOf(document.activeElement); if (ev.shiftKey && i <= 0) { ev.preventDefault(); f[f.length - 1].focus(); } else if (!ev.shiftKey && i === f.length - 1) { ev.preventDefault(); f[0].focus(); } } });

// Une action qui écrit ne part qu'une fois : le toucher donné pendant l'écriture, ou dans le tiers de seconde qui suit le premier, est ignoré.
export function unefois(ms = 350) { let court = false, debut = -1e9, fin = -1e9; return async (ev, f) => { const t = ev?.timeStamp ?? performance.now(); if (court || t < fin || t - debut < ms) return false; court = true; debut = t; try { await f(); return true; } finally { court = false; fin = performance.now(); } }; }

/* ---------- Pavé numérique ---------- */
export const clavier = (dec = true) => `<div class="pave" role="group" aria-label="Pavé numérique">${['1', '2', '3', '4', '5', '6', '7', '8', '9', dec ? ',' : '', '0', 'eff'].map((k) => (k === '' ? '<span></span>' : `<button type="button" class="touche" data-k="${k}" aria-label="${k === 'eff' ? 'Effacer' : k === ',' ? 'virgule' : k}">${k === 'eff' ? ic('effacer', 26) : k}</button>`)).join('')}</div>`;
export function taper(txt, k, neuf, dec = 1, max = 5) { if (k === 'eff') return neuf ? '' : txt.slice(0, -1); let s = neuf ? '' : txt; if (k === ',') return s.includes(',') ? s : (s || '0') + ','; if (s.includes(',') && s.split(',')[1].length >= dec) return s; if (s.replace(',', '').length >= max) return s; return s === '0' ? k : s + k; }
// choix : [[valeur, nom]…] au-dessus du pavé, par exemple « Aujourd'hui, Hier ». La réponse devient alors { v, choix }.
export function demander({ titre, unite, valeur = '', dec = 1, note = '', ok = 'Enregistrer', min = 0, max = 9999, surMaj, zero, choix }) {
  return new Promise((res) => {
    let txt = valeur === '' || valeur == null ? '' : nb(valeur, dec).replace(/\s/g, ''), neuf = true, pris = choix?.[0][0];
    const bon = () => { const v = lireNb(txt || (zero ? "0" : "")); return v >= min && v <= max && (v > 0 || zero) ? v : null; };
    const f = feuille(() => `${choix ? `<div class="puces jours">${choix.map(([k, n]) => `<button class="puce ${k === pris ? 'actif' : ''}" data-choix="${k}" aria-pressed="${k === pris}">${n}</button>`).join('')}</div>` : ''}<div class="saisie ${neuf && txt ? 'neuf' : ''}"><output>${txt || '<b>0</b>'}</output><small>${e(unite)}</small></div><p class="saisie-note">${surMaj ? surMaj(lireNb(txt)) : note}</p>${clavier(dec > 0)}${bouton(ok, 'pave-ok', { x: bon() == null ? 'disabled' : '' })}`, { titre, surFermer: (v) => res(v ?? null) });
    f.el.addEventListener('click', (ev) => { const c = ev.target.closest('[data-choix]'); if (c) { retour('touche'); pris = c.dataset.choix; f.maj(); return; } const k = ev.target.closest('[data-k]'); if (k) { retour('cran'); txt = taper(txt, k.dataset.k, neuf, dec); neuf = false; f.el.querySelector('output').innerHTML = txt || '<b>0</b>'; f.el.querySelector('.saisie').classList.remove('neuf'); if (surMaj) f.el.querySelector('.saisie-note').innerHTML = surMaj(lireNb(txt)); f.el.querySelector('[data-a=pave-ok]').disabled = bon() == null; } else if (ev.target.closest('[data-a=pave-ok]') && bon() != null) { ev.stopPropagation(); retour('valide'); f.fermer(choix ? { v: bon(), choix: pris } : bon()); } });
  });
}
export function confirmer({ titre, texte, oui = 'Confirmer', non = 'Annuler', danger = false }) {
  return new Promise((res) => { const f = feuille(() => `<p class="texte">${texte}</p><div class="${non ? 'duo' : ''}">${non ? bouton(non, 'non', { v: 'b2' }) : ''}${bouton(oui, 'oui', { v: danger ? 'b1 danger' : 'b1' })}</div>`, { titre, surFermer: (v) => res(!!v) }); f.el.addEventListener('click', (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (a) { ev.stopPropagation(); retour('touche'); f.fermer(a === 'oui'); } }); });
}
/* ---------- Avis : il se fait une place, il ne couvre jamais un titre ni une action ----------
   feuille : sous son titre, le contenu descend. Séance : à la place de la ligne de force estimée, ou sous le corps au repos. Accueil : à la place des tendances.
   Autres écrans : en haut, la page descend. Pendant une séquence plein écran, il attend. */
let av = null, avisT, avisF = 0;
const COURBE = 'cubic-bezier(.16,1,.3,1)', bouge = (el, dy) => { if (el && Math.abs(dy) > 0.5 && !calme()) el.animate([{ transform: `translate3d(0,${dy}px,0)` }, { transform: 'none' }], { duration: 260, easing: COURBE }); };
function loger(a) {
  const f = pile[pile.length - 1], m = $('.mission'), ec = $('.ecran:not(.sort)'), ac = ec?.matches('.e-accueil') && [$('.tendance', ec)].find((x) => x?.offsetHeight); a.classList.remove('sur-tendance', 'en-seance', 'en-haut', 'en-feuille'); a.style.top = a.style.right = '';
  if (f) { const t = $('.tole', f.h), poi = $('.poignee', f.h), tet = $('.ftete', f.h) || poi, y0 = t.offsetHeight; a.classList.add('en-feuille'); tet.after(a); const h = a.offsetHeight, g = t.offsetHeight - y0; bouge(f.el, g - h); if (g > 0) { bouge(tet, g); if (tet !== poi) bouge(poi, g); if (!calme()) t.animate([{ clipPath: `inset(${g}px 0 0 0)` }, { clipPath: 'inset(0)' }], { duration: 260, easing: COURBE }); } }
  else if (m) { const v = $('.couche:not(.sort) .viser', m); a.classList.add('en-seance'); m.append(a); m.classList.toggle('avec-avis', !!v); m.style.setProperty('--avis', `${a.offsetHeight + 8}px`); let y = 0; for (let n = v || $('.m-bas', m); n && n !== m; n = n.offsetParent) y += n.offsetTop; a.style.top = `${v ? y + (v.offsetHeight - a.offsetHeight) / 2 : y + 8}px`; }
  else if (ac) { a.classList.add('sur-tendance'); ec.classList.add('avec-avis'); const pe = $('.t-poids', ac); a.style.right = pe ? `${ec.clientWidth - pe.offsetLeft + 6}px` : ''; ec.append(a); const h = a.offsetHeight; ec.style.setProperty('--avis', `${h}px`); a.style.top = `${ac.offsetTop + (ac.offsetHeight - h) / 2}px`; }
  else { a.classList.add('en-haut'); const p = $('.pile-ecrans') || $('#app').firstElementChild; p ? p.before(a) : document.body.prepend(a); bouge(p, -a.offsetHeight); }
}
const quitterLogis = (a) => { for (const x of $$('.avec-avis')) x.classList.remove('avec-avis'); const h = a.offsetHeight, s = a.nextElementSibling, haut = a.classList.contains('en-haut'), f = a.classList.contains('en-feuille') && a.closest('.tole'), y0 = f?.offsetHeight; a.remove(); if (haut) bouge(s, h); else if (f) bouge(s, h - (y0 - f.offsetHeight)); };
export function oterAvis() { clearTimeout(avisT); clearTimeout(avisF); if (av) quitterLogis(av); av = null; }
// L'écran ou la feuille qui portait l'avis s'en va : l'avis passe au suivant et finit son temps là.
export const relogerAvis = () => { if (!av) return; const a = av; for (const x of $$('.avec-avis')) x.classList.remove('avec-avis'); a.remove(); loger(a); a.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); };
export function avis(txt, { action, faire, erreur, long, ms } = {}) {
  oterAvis(); if ($('.hud:not(.part)')) { avisF = setTimeout(() => avis(txt, { action, faire, erreur, long, ms }), 300); return; }
  const a = document.createElement('div'); a.className = `avis ${erreur ? 'err' : ''}`; a.setAttribute('role', erreur ? 'alert' : 'status');
  a.innerHTML = `${erreur ? ic('alerte', 22) : ''}<span>${e(txt)}</span>${action ? `<button type="button">${e(action)}</button>` : ''}`; av = a; loger(a);
  a.animate(calme() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translate3d(0,-10px,0)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: COURBE });
  const part = () => { if (av !== a) return; clearTimeout(avisT); a.style.pointerEvents = 'none'; a.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = () => { if (av === a) oterAvis(); }; };
  $('button', a)?.addEventListener('click', (v) => { v.stopPropagation(); retour('touche'); part(); faire(); }); avisT = setTimeout(part, ms || (action || long ? 6000 : 3200));
}
/* ---------- Fondu entre deux contenus d'un même endroit : rien n'apparaît ni ne disparaît en une image ---------- */
export function fondre(hote, html, { cl = '', dy = 10, retard = 85, sec } = {}) {
  const vieux = [...hote.children], n = document.createElement('div'); n.className = `couche ${cl}`; n.innerHTML = html; if (sec || !vieux.length) { hote.replaceChildren(n); return n; }
  hote.append(n); for (const v of vieux) { if (v.classList.contains('sort')) { v.remove(); continue; } v.classList.add('sort'); v.inert = true; v.animate([{ opacity: getComputedStyle(v).opacity }, { opacity: 0 }], { duration: 70, fill: 'forwards' }).onfinish = () => v.remove(); }
  n.animate(calme() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translate3d(0,${dy}px,0)` }, { opacity: 1, transform: 'none' }], { duration: 240, delay: retard, easing: COURBE, fill: 'backwards' }); return n;
}
// Écriture refusée par l'appareil : on le dit, avec ce qu'il faut faire.
export const pasEcrit = (x, txt) => { retour('retire'); avis(txt || (x?.plein ? 'Pas enregistré : ton téléphone manque de place. Libère de l’espace, puis réessaie.' : 'Pas enregistré. Réessaie; si ça continue, relance l’app.'), { erreur: true, long: true }); };
// Compteur d'attente : une barre de balayage, pas une roue.
export const attente = (txt) => `<div class="attente" role="status"><i></i><p>${txt}</p></div>`;
export { chaque, NET };
