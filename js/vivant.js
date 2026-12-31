// Ergol vivant : tout ce qui répond au doigt. Rien ici ne décide d'une action, sauf le pavé, qui agit au contact.
// Principe : la réponse part au pointerdown, dans la même image, et vit à côté du bouton. Aucune action n'attend une animation.
import { S, D, sansCal, cibleDu, totalJour, ecrireReglages } from './store.js';
import { atelier, calme, borne } from './fx.js';
import { app } from './app.js';
import { $, $$, nb, avis } from './ui.js';
import { cle } from './dates.js';
import { ZONES } from './corps.js';
import { Macros } from './vues.js';
import * as accueil from './ecrans/accueil.js';
import * as bouger from './ecrans/bouger.js';
const { SONS, VIB, note, souffle } = atelier;

/* ---------- 1. Son et vibration, conçus ensemble ----------
   Contact : un coup court et mat. Relâchement : un souffle léger. Une valeur a une hauteur, une action a un poids.
   Vibrations de 15 ms et plus : en dessous, beaucoup de moteurs Android ne démarrent même pas. */
const GAMME = [294, 330, 370, 440, 494, 587, 659, 740, 880, 988]; // ré pentatonique : aucune suite de chiffres ne sonne faux
const coup = (f, v) => { note(f, { d: 0.05, v, vers: f * 0.55, a: 0.002 }); souffle({ d: 0.022, v: v * 0.55, de: 2600, a: 1500, q: 0.7, pic: 0.1 }); };
Object.assign(SONS, {
  appui: () => { coup(230, 0.3); note(460, { d: 0.05, v: 0.07, type: 'triangle' }); },
  appui2: () => coup(330, 0.2),
  doux: () => coup(420, 0.14),
  relache: () => note(880, { d: 0.045, v: 0.035, type: 'triangle', vers: 1175 }),
  decharge: () => { souffle({ d: 0.2, v: 0.09, de: 500, a: 3400, q: 0.9, pic: 0.12 }); note(587, { d: 0.12, v: 0.05, vers: 880 }); },
  chiffre: (k) => { const f = GAMME[k] || 294; coup(f * 0.62, 0.14); note(f * 2, { d: 0.11, v: 0.075, type: 'triangle' }); },
  virgule: () => coup(294, 0.16), gomme: () => { coup(260, 0.15); note(587, { d: 0.09, v: 0.05, vers: 330, type: 'triangle' }); },
  onglet: (i) => { coup(300, 0.17); note([587, 659, 740, 880, 988][i] || 587, { d: 0.09, v: 0.06, type: 'triangle' }); },
  rouleau: (n) => { note(520 * 2 ** (n / 24), { d: 0.03, v: 0.1, type: 'triangle', a: 0.001 }); souffle({ d: 0.016, v: 0.1, de: 3400, a: 2200, pic: 0.1 }); },
  butee: () => coup(130, 0.3), arrive: () => { note(196, { d: 0.14, v: 0.2, vers: 98 }); note(880, { d: 0.2, v: 0.06 }); }, chaud: () => { note(880, { d: 0.12, v: 0.07 }); note(1175, { t: 0.06, d: 0.22, v: 0.07 }); },
});
Object.assign(VIB, { appui: 24, appui2: 20, doux: 16, chiffre: 18, virgule: 16, gomme: [14, 24, 14], onglet: 20, rouleau: 15, butee: 45, arrive: [22, 30, 30], chaud: [16, 40, 30],
  touche: 18, cran: 15, valide: [20, 40, 26], retire: 26, serie: [30, 34, 48], tic: 20, palier: [24, 50, 36], progres: 24, verrou: 24 });
const sentir = (n, x) => { if (!n) return; SONS[n]?.(x); if (S.reglages?.vibration && navigator.vibrate && VIB[n]) try { navigator.vibrate(VIB[n]); } catch { /* bloqué */ } };

/* ---------- 2. Matières : comment chaque sorte de contrôle répond ----------
   e : échelle à fond de course; p : bascule vers le doigt, en degrés; y : enfoncement en px; c : coupe du coin; l : lumière; n : éclats; s : son au contact; t : la sensation attend le toucher confirmé (listes qui défilent); g : lueur élargie, pour dépasser du pouce quand il n'y a pas de contour */
const M = (o) => ({ e: 0.95, p: 6, y: 3, c: 0, l: 'blanc', n: 0, s: 'appui2', t: false, trait: true, ...o });
const MAT = [
  ['.f-sante *, .avis.err *, [data-a^="m-stop"], [data-a^="d-stop"], .danger, [data-a=malaise], .appel', M({ e: 0.97, p: 3, c: 13, s: 'appui2' })], // santé et suppression : une réponse nette, jamais une fête
  ['.touche', M({ e: 0.9, p: 9, y: 4, c: 10, n: 5, s: 'chiffre' })],
  ['.mac-c', M({ e: 0.95, p: 6, y: 2, s: 'appui2', n: 0 })],
  ['.ver-c', M({ e: 0.82, p: 10, y: 1, c: 0, trait: false, s: 'appui2', t: true, l: 'froid' })],
  ['.vig', M({ e: 0.9, p: 9, c: 9, s: 'doux', t: true })],
  ['.t-poids', M({ e: 0.94, p: 7, c: 9, n: 5, s: 'appui2' })],
  ['.mac-imp .lien', M({ e: 0.94, p: 6, c: 9, n: 4, s: 'appui2' })],
  ['.gros', M({ e: 0.88, p: 9, y: 4, c: 10, s: null })],
  ['.val', M({ e: 0.98, p: 4, y: 0, c: 10, s: 'doux', t: true })],
  ['.b.geant', M({ e: 0.955, p: 7, y: 5, c: 13, l: 'feu', n: 22, s: 'appui' })],
  ['.b.b1', M({ e: 0.945, p: 7, y: 4, c: 13, l: 'feu', n: 14, s: 'appui' })],
  ['.b', M({ e: 0.945, p: 7, y: 4, c: 13, n: 8 })],
  ['nav button', M({ e: 1, p: 0, y: 0, trait: false, s: 'onglet', g: 1.9 })],
  ['.ib.plus, [data-vite]', M({ e: 0.84, p: 10, c: 9, l: 'froid', n: 9, s: 'appui2' })],
  ['.ib, .champ .ib', M({ e: 0.84, p: 10, c: 9 })],
  ['.bascule', M({ e: 0.975, p: 3, y: 2, c: 10, s: 'appui2', t: true })],
  ['.puce', M({ e: 0.92, p: 8, c: 9, n: 4, s: 'doux', t: true })],
  ['.carte', M({ e: 0.96, p: 5, c: 12, n: 4, s: 'doux', t: true })],
  ['.onglets button', M({ e: 0.93, p: 0, trait: false, s: 'doux', t: true, g: 1.6 })],
  ['.ligne, .ver-l, .ligne-champ, .rappel button', M({ e: 0.97, p: 3, y: 2, c: 10, s: 'doux', t: true })],
  ['.jr, .forme button, .echelle-d button', M({ e: 0.92, p: 5, y: 0, trait: false, s: 'doux', t: true })],
  ['.lect, .allumes', M({ e: 0.94, p: 8, y: 0, trait: false, s: 'doux' })],
  ['summary, .lien, .pq, .type-l, .jour-t, .m-fin, .sem button, .niv, .vue, .outils button, .avis button, .piste button, .demo button', M({ e: 0.93, p: 6, y: 1, trait: false, s: 'doux' })],
], AUTRE = M({ e: 0.95, p: 4, trait: false, s: 'doux' });
const matiere = (b) => { for (const [s, m] of MAT) if (b.matches(s)) return m; return AUTRE; };
const TEINTE = { blanc: 'rgb(214,238,255)', feu: 'rgb(255,120,52)', froid: 'rgb(124,199,255)', or: 'rgb(255,196,80)' }, COEUR = { blanc: 'rgb(255,255,255)', feu: 'rgb(255,214,178)', froid: 'rgb(222,242,255)', or: 'rgb(255,236,190)' };

/* ---------- 3. Canevas partagé : contour qui s'allume, onde et éclats ----------
   Une bande de 340 px qui se place sur le bouton touché. Cachée au repos. Tout est prévu d'avance : aucune image ne crée d'objet. */
const BH = 340, cv = document.createElement('canvas'); cv.className = 'v-cv'; cv.setAttribute('aria-hidden', 'true'); let g = null, bandeY = 0, bandeW = 0, bandeK = 1, haut = 1e9, basD = 0;
const TR = Array.from({ length: 10 }, () => ({ vif: false, tenu: false, t0: 0, tr: 0, ch: null, per: 0, x: 0, y: 0, w: 0, h: 0, l: 'blanc', fort: 1, calme: false }));
const NE = 72, EX = new Float32Array(NE), EY = new Float32Array(NE), VX = new Float32Array(NE), VY = new Float32Array(NE), VIE = new Float32Array(NE), DUR = new Float32Array(NE), COU = new Array(NE).fill('blanc'); let ie = 0;
const TIRET = [0, 0], PLEIN = [], TL = [1, 0.45, 0.7, 0.3], TW = [6, 9, 2.6, 4], TA = [0.22, 0.24, 0.8, 0.9];
function bande(y, h) {
  if (!cv.isConnected) document.body.append(cv); const w = Math.min(innerWidth, 1200), k = Math.min(2, devicePixelRatio || 1);
  if (bandeW !== w || bandeK !== k) { bandeW = w; bandeK = k; cv.width = Math.round(w * k); cv.height = BH * k; cv.style.width = `${w}px`; g = cv.getContext('2d'); g.lineCap = 'butt'; }
  const occupe = !cv.hidden && TR.some((t) => t.vif); if (occupe && y - 30 >= bandeY && y + h + 30 <= bandeY + BH) return;
  bandeY = Math.round(borne(y + h / 2 - BH * 0.55, -20, Math.max(0, innerHeight - BH + 20))); cv.style.transform = `translate3d(0,${bandeY}px,0)`; cv.hidden = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); haut = 1e9; basD = 0;
}
// Le contour commence au point du bord le plus proche du doigt et suit la coupe du coin.
function contour(t, r, c, px, py) {
  const w = r.width, h = r.height, P = [0, 0, w, 0, w, h - c, w - c, h, 0, h], N = c ? 5 : 4; if (!c) { P[5] = h; P[6] = 0; P[7] = h; } let bi = 0, bd = 1e9, bx = 0, by = 0; t.per = 0;
  for (let i = 0; i < N; i++) { const a = i * 2, b = ((i + 1) % N) * 2, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], L = Math.hypot(dx, dy) || 1, u = borne(((px - P[a]) * dx + (py - P[a + 1]) * dy) / (L * L)), x = P[a] + dx * u, y = P[a + 1] + dy * u, d = Math.hypot(px - x, py - y); t.per += L; if (d < bd) { bd = d; bi = i; bx = x; by = y; } }
  const p = new Path2D(); p.moveTo(bx, by); for (let i = 1; i <= N; i++) { const j = ((bi + i) % N) * 2; p.lineTo(P[j], P[j + 1]); } p.lineTo(bx, by); t.ch = p;
}
function allumer(r, m, px, py, fort = 1) { let t = TR.find((q) => !q.vif) || TR.reduce((a, b) => (a.t0 < b.t0 ? a : b)); bande(r.top, r.height); contour(t, r, m.c, px, py); t.vif = t.tenu = true; t.t0 = performance.now(); t.tr = 0; t.x = r.left; t.y = r.top; t.w = r.width; t.h = r.height; t.l = m.l; t.fort = fort; t.calme = calme(); return t; }
function eclat(x, y, vx, vy, d, l) { const i = ie; ie = (ie + 1) % NE; EX[i] = x; EY[i] = y; VX[i] = vx; VY[i] = vy; VIE[i] = 0; DUR[i] = d; COU[i] = l; }
// Les éclats sortent du bord du haut, de part et d'autre du doigt : le pouce ne les cache jamais.
function eclater(r, x, n, l) { if (calme()) return; for (let i = 0; i < n; i++) { const c = i % 2 ? 1 : -1, d = 14 + Math.random() * Math.min(110, r.width * 0.5), sx = borne(x + c * d, r.left + 2, r.right - 2); eclat(sx, r.top + (Math.random() < 0.8 ? 0 : r.height * Math.random()), c * (30 + Math.random() * 150), -(150 + Math.random() * 270), 0.3 + Math.random() * 0.3, l); } }
const trace = (t, a, b, w, c, al) => { TIRET[0] = Math.max(0.01, b - a); TIRET[1] = t.per * 2; g.setLineDash(TIRET); g.lineDashOffset = -a; g.lineWidth = w; g.strokeStyle = c; g.globalAlpha = al; g.stroke(t.ch); };
function peindre(now, dt) {
  const k = bandeK; if (basD > haut) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, Math.max(0, haut * k), cv.width, (basD - haut) * k); } haut = 1e9; basD = 0; let vif = false; g.globalCompositeOperation = 'lighter'; g.lineJoin = 'miter';
  for (const t of TR) {
    if (!t.vif) continue; const a = now - t.t0, q = t.tenu ? 0 : borne((now - t.tr) / 460); if (q >= 1) { t.vif = false; continue; } vif = true; const y = t.y - bandeY; haut = Math.min(haut, y - 34); basD = Math.max(basD, y + t.h + 34);
    const T = TEINTE[t.l], C = COEUR[t.l], f = t.fort; g.setTransform(k, 0, 0, k, t.x * k, y * k);
    if (t.calme) { const al = (1 - q) * Math.min(1, 0.5 + a / 160) * f; trace(t, 0, t.per, 7, T, 0.3 * al); trace(t, 0, t.per, 2, C, al); continue; }
    // deux têtes partent du doigt, chacune de son côté, et se rejoignent à l'opposé
    const u = borne((a + 34) / 300), d = (t.per / 2) * (1 - (1 - u) ** 3), base = (1 - q) ** 2 * f, tete = (u < 1 ? 1 : Math.max(0, 1 - (a - 266) / 200)) * (1 - q) * f, qu = Math.min(d, 84);
    trace(t, 0, d, 7, T, 0.2 * base); trace(t, t.per - d, t.per, 7, T, 0.2 * base); trace(t, 0, d, 2, T, 0.9 * base); trace(t, t.per - d, t.per, 2, T, 0.9 * base);
    if (tete > 0.01) { for (let j = 0; j < 4; j++) { const L = qu * TL[j]; trace(t, d - L, d, TW[j], j > 1 ? C : T, TA[j] * tete); trace(t, t.per - d, t.per - d + L, TW[j], j > 1 ? C : T, TA[j] * tete); } } // tête effilée : longue et pâle derrière, courte et blanche devant
    if (q > 0) { const e = 26 * (1 - (1 - q) ** 3), sx = (t.w + e * 2) / t.w, sy = (t.h + e * 2) / t.h; g.setTransform(k * sx, 0, 0, k * sy, (t.x - e) * k, (y - e) * k); trace(t, 0, t.per, 3.2 * (1 - q) + 0.6, T, 0.9 * (1 - q) ** 1.6 * f); }
  }
  g.setLineDash(PLEIN); g.setTransform(k, 0, 0, k, 0, -bandeY * k); g.lineCap = 'round';
  for (let i = 0; i < NE; i++) { if (!DUR[i]) continue; VIE[i] += dt; const u = VIE[i] / DUR[i]; if (u >= 1) { DUR[i] = 0; continue; } vif = true; VY[i] += 760 * dt; VX[i] *= 1 - 1.6 * dt; EX[i] += VX[i] * dt; EY[i] += VY[i] * dt; const L = 0.034; haut = Math.min(haut, EY[i] - bandeY - 16); basD = Math.max(basD, EY[i] - bandeY + 16);
    g.globalAlpha = (1 - u) ** 0.7; g.strokeStyle = u < 0.35 ? COEUR[COU[i]] : TEINTE[COU[i]]; g.lineWidth = 2.6 * (1 - u * 0.6); g.beginPath(); g.moveTo(EX[i], EY[i]); g.lineTo(EX[i] - VX[i] * L, EY[i] - VY[i] * L); g.stroke(); }
  g.lineCap = 'butt'; g.globalAlpha = 1; haut = Math.max(0, haut); basD = Math.min(BH, basD); return vif;
}

/* ---------- 4. Lueur : la lumière entre dans la matière, sous le texte ---------- */
const LU = Array.from({ length: 8 }, () => { const e = document.createElement('v-l'), i = document.createElement('v-h'); e.setAttribute('aria-hidden', 'true'); e.append(i); return { e, i, an: null, t: 0 }; });
function lueur(b, r, m, x, y) { const l = LU.reduce((a, q) => (a.t < q.t ? a : q)); l.t = performance.now(); l.an?.cancel(); l.e.parentNode?.classList.remove('v-on'); l.e.className = `v-${m.l}`; l.i.style.left = `${x}px`; l.i.style.top = `${y}px`; const s = Math.max(1, Math.min(2.6, Math.max(r.width, 90) / 130)) * (m.g || 1); l.s = s; b.prepend(l.e); b.classList.add('v-on'); l.an = l.i.animate(calme() ? [{ opacity: 1, transform: `scale(${s})` }, { opacity: 1, transform: `scale(${s})` }] : [{ opacity: 1, transform: `scale(${s * (m.g ? 0.8 : 0.42)})` }, { opacity: 1, transform: `scale(${s})` }], { duration: 210, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'both' }); return l; }
const eteindre = (l, ms = 460) => { const v = l.t; l.an = l.i.animate([{ opacity: 1, transform: `scale(${l.s})` }, { opacity: 0, transform: `scale(${calme() ? l.s : l.s * 1.5})` }], { duration: ms, easing: 'ease-out', fill: 'both' }); l.an.onfinish = () => { if (l.t === v) { l.e.parentNode?.classList.remove('v-on'); l.e.remove(); } }; };

/* ---------- 5. Pression : contact, tenue, relâchement ---------- */
const HOTE = 'button, a.b, summary', AP = new Map(); let dernier = null; // AP : un appui par doigt
const signe = (b) => { for (const k of ['data-a', 'data-k', 'data-val', 'data-pas']) if (b.hasAttribute(k)) return `[${k}="${CSS.escape(b.getAttribute(k))}"]`; for (const a of b.attributes) if (a.name.startsWith('data-')) return `[${a.name}="${CSS.escape(a.value)}"]`; return null; };
const racine = () => $$('.feuille:not(.part)').at(-1) || $('.mission') || document;
const jumeau = (a) => (a.b.isConnected ? a.b : a.q && racine().querySelector(a.q));
const cible = (b) => (b.closest('nav') ? b.querySelector('svg') : b);
const pose = (a) => { const m = a.m, w = a.r.width, h = a.r.height, u = borne((a.x - a.r.left) / w) * 2 - 1, v = borne((a.y - a.r.top) / h) * 2 - 1, p = m.p * Math.min(1, 150 / w + 0.35); return `perspective(520px) translate3d(0,${m.y}px,0) rotateX(${(-v * p * 0.9).toFixed(2)}deg) rotateY(${(u * p).toFixed(2)}deg) scale(${m.e})`; };
function appuyer(b, ev) {
  const r = b.getBoundingClientRect(), m = matiere(b), a = { b, q: signe(b), r, m, x: ev.clientX, y: ev.clientY, t0: performance.now(), an: null, tr: null, l: null, dit: false, senti: false, mort: false, id: ev.pointerId };
  if (r.width < 4) return null; a.l = lueur(b, r, m, a.x - r.left, a.y - r.top); if (m.trait) a.tr = allumer(r, m, a.x - r.left, a.y - r.top, b.matches('.ligne,.bascule,.ligne-champ') ? 0.75 : 1);
  if (!calme() && m.e !== 1) { a.pose = pose(a); const p1 = a.pose.replace(/[\d.]+(?=\)$)/, String((1 + m.e) / 2)); a.an = b.animate([{ transform: p1 }, { transform: a.pose }], { duration: 80, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'both' }); }
  if (b.closest('nav')) animerIcone(b);
  if (!m.t) { a.senti = true; const k = b.dataset.k; if (m.s === 'chiffre') k === 'eff' ? sentir('gomme') : k === ',' ? sentir('virgule') : sentir('chiffre', +k); else sentir(m.s, b.closest('nav') ? $$('nav button').indexOf(b) : undefined); }
  reveiller(); return a;
}
function relacher(a, annule) {
  if (a.mort) return; a.mort = true; const now = performance.now(), min = Math.max(0, 75 - (now - a.t0)); // un toucher très court reste visible 75 ms; l'action, elle, est déjà partie
  if (a.an) { const b = a.b, o = 1 + (1 - a.m.e) * 0.45, an = a.an; b.animate(annule ? [{ transform: a.pose }, { transform: 'none' }] : [{ transform: a.pose, easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: `perspective(520px) translate3d(0,${-a.m.y * 0.5}px,0) scale(${o.toFixed(3)})`, offset: 0.34, easing: 'ease-in-out' }, { transform: `perspective(520px) translate3d(0,${a.m.y * 0.15}px,0) scale(${(1 - (o - 1) * 0.3).toFixed(3)})`, offset: 0.66, easing: 'ease-in-out' }, { transform: 'none' }], { duration: annule ? 160 : 430, delay: min }).onfinish = () => an.cancel(); }
  if (a.l) eteindre(a.l, annule ? 160 : 460); if (a.tr) { a.tr.tenu = false; a.tr.tr = now + (annule ? -230 : min); }
  if (!annule) { if (a.m.n) eclater(a.r, a.x, a.m.n, a.m.l); if (a.m.l === 'feu' && !calme()) sentirSon('decharge'); } reveiller();
}
const sentirSon = (n) => SONS[n]?.();
// L'écran a remplacé le bouton pendant sa réaction : elle continue sur son jumeau, sans trou.
function suivre(a) { if (a.b.isConnected) { if (a.tr?.vif) { const r = a.b.getBoundingClientRect(), dx = r.left + r.width / 2 - a.tr.x - a.tr.w / 2, dy = r.top + r.height / 2 - a.tr.y - a.tr.h / 2; if (r.width && Math.hypot(dx, dy) > 9) { a.tr.x += dx; a.tr.y += dy; bande(a.tr.y, a.tr.h); } } return; } const j = jumeau(a); if (!j || j === a.b) return; const t = a.b.getAnimations?.()[0]?.currentTime; a.b = j; if (a.l) j.prepend(a.l.e); if (a.pose && !a.mort) a.an = j.animate([{ transform: a.pose }, { transform: a.pose }], { duration: 1, fill: 'both' }); if (a.pose && a.mort && t != null) j.animate([{ transform: a.pose }, { transform: `scale(${1 + (1 - a.m.e) * 0.45})`, offset: 0.4 }, { transform: 'none' }], { duration: 380 }); }

const ICONE = { // chaque icône fait son propre geste
  accueil: (s) => bouger3(s, [['circle:nth-of-type(2)', 'scale(.3)', 'scale(1.5)'], ['path', 'rotate(-80deg) scale(.8)', 'rotate(12deg) scale(1.08)']]),
  manger: (s) => bouger3(s, [['path', 'rotate(-20deg) translateY(4px)', 'rotate(9deg) translateY(-3px)']]),
  bouger: (s) => bouger3(s, [['path', 'translateY(5px) scaleX(1.1)', 'translateY(-5px) rotate(-7deg)']]),
  progres: (s) => bouger3(s, [['path', 'translate(-4px,4px) scale(.8)', 'translate(3px,-3px) scale(1.12)']]),
  niveau: (s) => bouger3(s, [['path', 'rotate(-60deg) scale(.7)', 'rotate(8deg) scale(1.15)']]),
};
const bouger3 = (s, l) => { for (const [q, a, b] of l) for (const n of s.querySelectorAll(q)) n.animate([{ transform: a }, { transform: b, offset: 0.42 }, { transform: 'none' }], { duration: 440, easing: 'cubic-bezier(.3,.7,.3,1)' }); };
function animerIcone(b) { const s = b.querySelector('svg'); if (!s || calme()) return; ICONE[b.dataset.a?.split(':')[1]]?.(s); s.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1.32) translateY(-2px)', offset: 0.3 }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,.7,.3,1)' }); const t = $('nav .trait'); t?.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.9)', offset: 0.45 }, { transform: 'scaleX(1)' }], { duration: 380, delay: 60, pseudoElement: '::after' }); }

// Le doigt touche : capture, pour répondre avant tout le reste.
let avale = null, retourSelection = null;
addEventListener('pointerdown', (ev) => {
  if (ev.button > 0) return; const cib = ev.target; if (!cib.closest) return; avale = dernier = null;
  if (cib.matches('canvas.gl, .m-corps canvas, .rap-corps canvas')) { toucherCorps(ev, cib); return; }
  const b = cib.closest(HOTE); if (!b || b.disabled || b.closest('[inert]')) return; const vieux = AP.get(ev.pointerId); if (vieux) relacher(vieux, true);
  const a = appuyer(b, ev); if (!a) return; AP.set(ev.pointerId, a); dernier = a; if (b.matches('.lect')) accueil.pulser(b.matches('.g') ? 'en' : 'pr', 2.4); if (b.matches('.allumes')) accueil.pulser('so', 26);
  if (b.matches('.val')) prendre(a, ev); if (b.matches('.val,.gros')) chaud = !!$('.mission .viser.pr');
}, { capture: true, passive: true });
// Le pavé agit au contact, comme un vrai clavier : deux pouces qui se chevauchent ne perdent plus de chiffre. Le « click » qui suit est ignoré.
addEventListener('pointerdown', (ev) => { const t = ev.target.closest?.('.touche'); if (!t || t.disabled || ev.button > 0) return; t.click(); avale = t; });
const finir = (ev, annule) => { const a = AP.get(ev.pointerId); if (!a) return; AP.delete(ev.pointerId); lacher(a); relacher(a, annule); };
addEventListener('pointerup', (ev) => finir(ev, false), { capture: true }); addEventListener('pointercancel', (ev) => finir(ev, true), { capture: true });
// Lire une courbe au doigt : une onde au contact, puis un cran par point, dont la hauteur suit la date.
let surCourbe = null; const CO = '.g-zone canvas, .cp-hote canvas'; addEventListener('pointerdown', (ev) => { if (!ev.target.matches?.(CO)) return; surCourbe = { x: ev.clientX }; onde(ev.clientX, ev.clientY, 'froid'); }, true); addEventListener('pointermove', (ev) => { if (surCourbe) surCourbe.x = ev.clientX; }, { capture: true, passive: true }); for (const q of ['pointerup', 'pointercancel']) addEventListener(q, () => { surCourbe = null; }, true);
// Une pesée se pose sur sa courbe.
document.addEventListener('posee', (ev) => { const { x, y } = ev.detail; onde(x, y, 'froid'); sentir('arrive'); if (calme()) return; bande(y - 20, 40); for (let i = 0; i < 12; i++) eclat(x, y, (Math.random() - 0.5) * 260, -90 - Math.random() * 190, 0.45, 'froid'); reveiller(); });
addEventListener('contextmenu', (ev) => { if (ev.target.closest?.('.gros,.val,.touche')) ev.preventDefault(); });

// Toucher confirmé. Capture : on note l'état d'avant, les écrans feront leur travail ensuite.
addEventListener('click', (ev) => {
  if (ev.isTrusted && ev.detail && avale && ev.target.closest?.('.touche') === avale) { avale = null; ev.stopImmediatePropagation(); ev.preventDefault(); return; }
  const b = ev.target.closest?.(HOTE); if (!b || b.disabled) return; if (glisse && b.matches('.val')) { glisse = false; ev.stopImmediatePropagation(); ev.preventDefault(); return; }
  const a = dernier?.b === b ? dernier : null; if (a && !a.senti) { a.senti = true; sentir(a.m.s); } noterSelection(b); noterValeur(b); if (b.matches('[data-k],[data-por]')) { avantTouche(); const suite = () => apresTouche(b); ev.isTrusted ? setTimeout(suite) : queueMicrotask(suite); } reveiller();
}, true);
// Les écrans demandent « touche » ou « cran » pour un bouton : le contact a déjà sonné, on ne le dit pas deux fois.
atelier.garde = (n) => { if (n !== 'touche' && n !== 'cran') return false; if (rouleau) { rouleau = false; return true; } if (n === 'cran' && surCourbe) { sentir('rouleau', (surCourbe.x / innerWidth) * 24 - 12); return true; } const a = dernier; if (!a || !a.senti || performance.now() - a.t0 > 1500) return false; if (!a.dit) { a.dit = true; if (a.m.l !== 'feu' && !AP.has(a.id)) sentirSon('relache'); } return true; };

/* ---------- 6. Sélection : la lumière glisse de l'ancien choix au nouveau ---------- */
const GROUPE = '.puces, .cartes, .onglets, .forme, .mac-champs, .reserve > div', ACTIF = '.actif, [aria-selected="true"]', gl = document.createElement('v-g'); gl.setAttribute('aria-hidden', 'true'); let sel = null;
const seul = (G) => { const l = G.querySelectorAll(ACTIF); return l.length === 1 ? l[0] : null; };
function noterSelection(b) { const G = b.dataset.a === 'mac-suiv' ? $('.mac-champs', racine()) : b.closest(GROUPE); sel = null; if (!G) return; const v = seul(G); if (!v || v === b) return; sel = { G, v, r: v.getBoundingClientRect(), b, q: signe(b), t: performance.now(), l: b.matches('.onglets *') || G.matches('.mac-champs') }; }
function suivreSelection(now) {
  if (!sel) return false; if (now - sel.t > 700) { sel = null; return false; } const G = sel.G.isConnected ? sel.G : jumeau(sel)?.closest(GROUPE), b = G && seul(G); if (!b || b === sel.v) return true; const r = sel.r, n = b.getBoundingClientRect(), l = sel.l; sel = null; if (calme() || !n.width || (Math.abs(n.left - r.left) < 2 && Math.abs(n.top - r.top) < 2)) return false;
  if (!gl.isConnected) document.body.append(gl); gl.className = l ? 'plat' : ''; gl.style.cssText = `left:${n.left}px;top:${n.top}px;width:${n.width}px;height:${n.height}px`; for (const x of gl.getAnimations()) x.cancel();
  const dx = r.left - n.left, dy = r.top - n.top, sx = r.width / n.width, sy = r.height / n.height; gl.animate([{ transform: `translate3d(${dx}px,${dy}px,0) scale(${sx},${sy})`, opacity: 1 }, { transform: `translate3d(${-dx * 0.05}px,${-dy * 0.05}px,0) scale(${Math.min(1.2, 1 + Math.abs(dx) / 900)},1)`, opacity: 1, offset: 0.62 }, { transform: 'none', opacity: 1, offset: 0.8 }, { transform: 'none', opacity: 0 }], { duration: 400, easing: 'cubic-bezier(.3,.6,.25,1)', fill: 'both' }); return false;
}

/* ---------- 7. Rouleaux : charge et répétitions ---------- */
let rouleau = false, glisse = false, prise = null, crans = 0, cranT = 0; const RO = Array.from({ length: 6 }, () => { const e = document.createElement('v-r'); e.setAttribute('aria-hidden', 'true'); return e; }); let iro = 0;
addEventListener('ergol-cran', (ev) => {
  const { el, sens, bouge, txt } = ev.detail, now = performance.now(); rouleau = true; crans = now - cranT > 700 ? 0 : borne(crans + sens, -24, 24); cranT = now; sentir(bouge ? 'rouleau' : 'butee', crans); if (!el) return; const rl = $('.rl', el); if (!rl) return;
  if (!bouge) { if (!calme()) rl.animate([{ transform: 'translateX(-7px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 170 }); return; }
  if (calme()) { rl.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 160 }); return; }
  const v = RO[iro++ % RO.length], h = el.offsetHeight * 0.62; for (const a of v.getAnimations()) a.cancel(); v.textContent = rl.textContent; el.append(v); v.style.left = `${rl.offsetLeft}px`; v.style.top = `${rl.offsetTop}px`; const o = { duration: 190, easing: 'cubic-bezier(.2,.75,.3,1)' };
  v.animate([{ transform: `perspective(180px) translateY(${sens * h * 0.3}px) rotateX(${-sens * 22}deg)`, opacity: 0.8 }, { transform: `perspective(180px) translateY(${sens * h}px) rotateX(${-sens * 75}deg)`, opacity: 0 }], o).onfinish = () => v.remove();
  rl.animate([{ transform: `perspective(180px) translateY(${-sens * h * 0.62}px) rotateX(${sens * 50}deg) scale(1.05)`, opacity: 0.45 }, { transform: `perspective(180px) translateY(${sens * 3}px) scale(1.09)`, opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], o);
  $('.crans', el)?.animate([{ transform: `translate3d(0,${-sens * 10}px,0)`, opacity: 1 }, { transform: 'none', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.75,.3,1)' });
  queueMicrotask(chauffer); reveiller();
}); let chaud = false;
// À l'instant où la marque est atteinte : deux notes, des éclats dorés. Une seule fois par passage.
function chauffer() {
  const pr = !!$('.mission .viser.pr'); if (pr && !chaud) { sentir('chaud'); const R = $('.mission .regle b')?.getBoundingClientRect(); if (R && !calme()) { bande(R.top - 20, 40); for (let i = 0; i < 14; i++) eclat(R.right, R.top, (Math.random() - 0.5) * 260, -120 - Math.random() * 220, 0.5, 'or'); } } chaud = pr; reveiller();
}
// Glisser sur le chiffre : vers le haut ou la droite, ça monte. Un cran tous les 14 px, sous le doigt.
function prendre(a, ev) { prise = { a, k: a.b.dataset.val, x: ev.clientX, y: ev.clientY, n: 0, id: ev.pointerId, vif: false }; glisse = false; }
addEventListener('pointermove', (ev) => { const p = prise; if (!p || ev.pointerId !== p.id) return; const dy = p.y - ev.clientY, dx = ev.clientX - p.x, d = Math.abs(dy) > Math.abs(dx) ? dy : dx; if (!p.vif && Math.abs(d) < 9) return; if (!p.vif) { p.vif = glisse = true; p.a.b.classList.add('tenu'); } const n = Math.trunc(d / 14); while (p.n !== n) { const s = n > p.n ? 1 : -1; p.n += s; if (!bouger.cran(p.k, s) && s < 0) { p.n = n; break; } } }, { passive: true });
function lacher(a) { if (!prise || prise.a !== a) return; const v = prise.vif; prise = null; a.b.classList.remove('tenu'); if (v) { bouger.poser(); setTimeout(() => { glisse = false; }, 60); } }

/* ---------- 8. Pavé : le chiffre tombe avec son poids ---------- */
let avantTxt = ''; const FE = Array.from({ length: 4 }, () => { const e = document.createElement('v-e'); e.setAttribute('aria-hidden', 'true'); return e; }); let ife = 0;
// Le chiffre posé est un <n-c> : du contenu, que morphe.js remplace comme le reste.
const sortie = () => $('.saisie output', racine()) || $('.mac-c.actif b', racine());
function avantTouche() { avantTxt = sortie()?.textContent || ''; }
function apresTouche(b) {
  const o = sortie(); if (!o) return; const t = o.textContent, eff = b.dataset.k === 'eff', S0 = o.closest('.saisie,.mac-c');
  if (o.firstElementChild || S0.matches('.vide')) { /* zéro grisé : rien à faire tomber */ } else if (b.dataset.por || (!eff && t.length && t !== avantTxt)) { const n = b.dataset.por ? 0 : t.length - 1, c = document.createElement('n-c'); c.textContent = t.slice(n); o.textContent = t.slice(0, n); o.append(c);
    c.animate(calme() ? [{ opacity: 0.4 }, { opacity: 1 }] : [{ transform: 'translateY(-34%) scale(1.75)', opacity: 0.75 }, { transform: 'translateY(4%) scale(.93)', opacity: 1, offset: 0.45 }, { transform: 'translateY(-2%) scale(1.03)', offset: 0.72 }, { transform: 'none' }], { duration: 270, easing: 'cubic-bezier(.4,.1,.5,1)' }); }
  if (eff && avantTxt.length && (avantTxt.length > t.length || S0.matches('.vide')) && !calme()) { const f = FE[ife++ % FE.length], r = o.getBoundingClientRect(), p = S0.getBoundingClientRect(); for (const a of f.getAnimations()) a.cancel(); f.textContent = avantTxt.slice(-1); f.style.fontSize = getComputedStyle(o).fontSize; f.style.left = `${r.right - p.left - 4}px`; S0.append(f); f.animate([{ transform: 'translateY(4px) rotate(4deg)', opacity: 0.9 }, { transform: 'translateY(70px) rotate(38deg) scale(.7)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,.9,.6)' }).onfinish = () => f.remove(); }
  else if (!eff && t === avantTxt && !b.dataset.por && !calme()) { sentir('butee'); o.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 160 }); }
  if (!calme()) { S0.animate([{ transform: 'translateY(3px)' }, { transform: 'none' }], { duration: 220, delay: 110, easing: 'cubic-bezier(.2,.8,.3,1)' }); } reveiller();
}

/* ---------- 9. Repas : les effets se posent sur le graphique à cinq colonnes (vues.js), seul affichage en direct ----------
   Chaque chiffre fait sauter la valeur et passer une lumière dans sa colonne. Une cible franchie sonne et lance des éclats, une fois. */
const jourRepas = () => (app.ecran === 'manger' && $('.e-manger .type-l')?.dataset.a?.slice(8)) || cle(), LUM = ['blanc', 'froid', 'blanc', 'blanc', 'blanc']; let franchi = 0;
function lueurColonne(q) { const t = $('.mv-t', q); t?.animate(calme() ? [{ opacity: 0.9 }, { opacity: 0 }] : [{ opacity: 1, transform: 'translateY(55%)' }, { opacity: 0, transform: 'translateY(-70%)' }], { duration: 460, easing: 'cubic-bezier(.2,.7,.3,1)', pseudoElement: '::before' }); }
document.addEventListener('macros', (ev) => {
  const el = ev.target, { tot, plus, cible, av } = ev.detail; if (!av || !el.isConnected || (el.closest('.ecran') && (el.closest('.sort') || $('.feuille:not(.part)')))) return; const Q = el.querySelectorAll('.mv-c'), hauts = [];
  for (let i = 0; i < 5; i++) { const s0 = (av.tot[i] || 0) + (av.plus[i] || 0), s1 = (tot[i] || 0) + (plus[i] || 0), pose = (av.plus[i] || 0) > 0 && !(plus[i] > 0) && s1 >= s0 - 0.001; if (Math.abs(s1 - s0) < 0.001 && !pose) continue; lueurColonne(Q[i]);
    if (!calme()) $('b', Q[i]).animate([{ transform: 'translateY(-9px) scale(1.24)' }, { transform: 'translateY(1px) scale(.97)', offset: 0.55 }, { transform: 'none' }], { duration: 250, easing: 'cubic-bezier(.4,.1,.5,1)' }); if (cible[i] > 0 && s0 < cible[i] && s1 >= cible[i]) hauts.push(i); }
  const now = performance.now(); if (!hauts.length || now - franchi < 1200) return; franchi = now; sentir('chaud'); if (calme()) return; for (const i of hauts) { const r = $('.mv-t', Q[i]).getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; bande(r.top, r.height); for (let k = 0; k < 7; k++) eclat(r.left + r.width / 2, r.top + r.height * 0.2, (Math.random() - 0.5) * 220, -110 - Math.random() * 170, 0.42, LUM[i]); } reveiller();
});
// Liste d'ajout : le même graphique, réduit, dans l'en-tête. Chaque aliment ajouté s'y verse.
let TOT = null, volTot = 0;
function garnirAjout(f) { const t = $('.ftete', f); if (!t || !$('#cherche', f) || $('.v-total', t) || sansCal()) return; const e = document.createElement('div'); e.className = 'v-total'; t.lastElementChild.before(e); TOT = { e, d: jourRepas(), v: new Macros(e, { petit: true }) }; majAjout(); }
function majAjout() { if (!TOT) return; if (!TOT.e.isConnected) { TOT = null; return; } const c = cibleDu(TOT.d); TOT.v.maj({ tot: totalJour(TOT.d), cible: [c.kcal, c.prot, c.glu, c.lip, c.fib] }); }
// Après une écriture, un retrait ou une annulation. Si une valeur est en vol vers l'en-tête, c'est elle qui le met à jour en arrivant.
addEventListener('ergol-maj', () => { if (TOT) setTimeout(() => { if (performance.now() > volTot) majAjout(); }, 70); });
new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('feuille')) { for (const t of TR) if (t.vif) { t.tenu = false; t.tr = Math.min(t.tr || 1e15, performance.now() - 210); } garnirAjout(n); } }).observe(document.body, { childList: true });

/* ---------- 10. L'énergie voyage : de la valeur vers le corps, l'arc ou le total ---------- */
const VO = Array.from({ length: 5 }, () => { const x = document.createElement('v-f'), y = document.createElement('v-i'); x.setAttribute('aria-hidden', 'true'); x.append(y); return { x, y }; }), ON = Array.from({ length: 3 }, () => { const e = document.createElement('v-o'); e.setAttribute('aria-hidden', 'true'); return e; }); let ivo = 0, ion = 0;
function onde(x, y, l) { if (calme()) return; const o = ON[ion++ % ON.length]; if (!o.isConnected) document.body.append(o); o.className = `v-${l}`; o.style.left = `${x}px`; o.style.top = `${y}px`; for (const a of o.getAnimations()) a.cancel(); o.animate([{ transform: 'scale(.25)', opacity: 1 }, { transform: 'scale(1.25)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'both' }); }
function voler(txt, de, vers, l, arrive, retard = 0, enfin = null) {
  if (!vers || !de) { arrive?.(); return; } if (calme()) { arrive?.(); return; } const v = VO[ivo++ % VO.length], x0 = de.left + de.width / 2, y0 = de.top + de.height / 2, x1 = vers.left + vers.width / 2, y1 = vers.top + vers.height / 2, ms = 300 + Math.min(120, Math.hypot(x1 - x0, y1 - y0) / 6);
  if (!v.x.isConnected) document.body.append(v.x); v.y.textContent = txt; v.y.className = `v-${l}`; for (const a of [...v.x.getAnimations(), ...v.y.getAnimations()]) a.cancel(); const o = { duration: ms, delay: retard, fill: 'both' };
  v.x.animate([{ transform: `translate3d(${x0}px,0,0)` }, { transform: `translate3d(${x1}px,0,0)` }], { ...o, easing: 'cubic-bezier(.5,0,.9,.7)' });
  v.y.animate([{ transform: `translate3d(-50%,${y0}px,0) scale(1.15)`, opacity: 1 }, { transform: `translate3d(-50%,${y0 + (y1 - y0) * 0.72}px,0) scale(.95)`, opacity: 1, offset: 0.6 }, { transform: `translate3d(-50%,${y1}px,0) scale(.35)`, opacity: 0.9 }], { ...o, easing: 'cubic-bezier(.2,.6,.5,1)' }).onfinish = () => { v.x.remove(); const q = enfin?.(); onde(q ? q.x + 5 : x1, q ? q.y + 5 : y1, l); sentir('arrive'); arrive?.(); };
}
// Où est ce muscle à l'écran? futur : la caméra bouge encore, on vise la place qu'elle aura à l'arrivée. cote : 1 ou -1, pour les muscles doubles.
const lu = (x, futur) => (futur ? x.v * 0.15 + x.cible * 0.85 : x.v);
function placeMuscle(C, zones, cote = 1, futur = false) { const c = C?.g?.centre, z = zones.map((m) => ZONES.indexOf(m)).filter((i) => i > 0); if (!c || !z.length || C.panne) return null; const r = C.cv.getBoundingClientRect(), k = r.height / lu(C.vue.h, futur), a = Math.cos(lu(C.yaw, futur)), s = Math.sin(lu(C.yaw, futur)); let X = 0, Y = 0, Z = 0; for (const i of z) { X += (c[i * 3] * cote) / z.length; Y += c[i * 3 + 1] / z.length; Z += c[i * 3 + 2] / z.length; }
  return new DOMRect(borne(r.left + r.width / 2 + (X * a + Z * s - lu(C.vue.x, futur)) * k, 24, innerWidth - 24) - 5, borne(r.top + r.height / 2 - (Y - lu(C.vue.y, futur)) * k, 60, innerHeight - 90) - 5, 10, 10); }
const visesDe = (x) => { const v = (l) => (l || []).filter((m) => ZONES.includes(m)), p = v(D.exo?.[x]?.muscles_principaux); return p.length ? p : v(D.exo?.[x]?.muscles_secondaires); };
const nbSer = () => S.actif?.exos.reduce((a, f) => a + f.s.length, 0) ?? -1;
let guet = null, origine = null; const joursEntrees = (d) => totalJour(d)[0];
function noterValeur(b) {
  const f = b.closest('.feuille'); if (b.matches('.val,.ligne-champ,[data-a=peser]')) origine = { b, q: signe(b), f };
  const vals = b.dataset.a === 'serie' ? $$('.mission .couche:not(.sort) .val').map((v) => ({ t: v.querySelector('.rl')?.textContent + (v.dataset.val === 'kg' ? ` ${v.querySelector('small').textContent}` : ' rép.'), r: v.getBoundingClientRect() })) : null, ok = b.dataset.a === 'pave-ok';
  const dj = f && TOT?.e.isConnected ? TOT.d : jourRepas(); guet = { t: performance.now(), n: nbSer(), e: S.entrees.length, l: S.entrees, d: dj, k: S.entrees.length ? joursEntrees(dj) : 0, zones: vals ? visesDe(S.actif?.plan[S.actif.i]?.x) : null, r: b.getBoundingClientRect(), vals, saisie: ok ? { t: sortie()?.textContent, r: sortie()?.getBoundingClientRect(), f } : null };
}
const rectDe = (q) => { const e = typeof q === 'string' ? $(q) : q, r = e?.getBoundingClientRect(); return r?.width && r.bottom > 0 && r.top < innerHeight ? r : null; };
function guetter(now) {
  const w = guet; if (!w) return false; if (now - w.t > 1500) { guet = null; return false; }
  if (w.vals && nbSer() > w.n) { guet = null; const r = rectDe('.m-corps canvas'), der = S.actif?.exos.flatMap((f) => f.s).reduce((x, y) => (x && x.t > y.t ? x : y), null), l = der?.pr ? 'or' : 'feu'; if (r) { const C = bouger.vue3d(), seul = new DOMRect(r.left + r.width * 0.5, r.top + Math.min(r.height * 0.36, 190), 10, 10); w.vals.forEach((v, i) => { const cote = i % 2 ? 1 : -1; voler(v.t, v.r, placeMuscle(C, w.zones, cote, true) || seul, l, null, i * 45, () => placeMuscle(C, w.zones, cote)); }); } return false; }
  if (S.entrees.length > w.e || S.entrees !== w.l) {
    guet = null; const k = joursEntrees(w.d) - w.k; if (sansCal() ? S.entrees.length <= w.e : k <= 0) return false; const t = sansCal() ? '+1' : `+${nb(k)}`, F = TOT?.e.isConnected && !TOT.e.closest('.part') ? TOT : null; if (F) { if (F.d === w.d && !calme()) volTot = now + 520; setTimeout(majAjout, 640); // filet : même si le vol est interrompu, le graphique dit vrai
     
      voler(t, w.r, rectDe($('.mv-kcal .mv-t', F.e)), 'froid', () => { volTot = 0; majAjout(); }); return false; }
    requestAnimationFrame(() => { const col = $('.ecran:not(.sort) .mv-kcal'), dest = rectDe($('.mv-t', col || document.createElement('i'))) || rectDe('.ecran:not(.sort) .lect.g'); voler(t, w.r, dest, 'froid', () => { if (col?.isConnected) lueurColonne(col); accueil.pulser('en', 1.6); accueil.pulser('pr', 1.6); }); }); return false;
  }
  if (w.saisie?.f && (w.saisie.f.classList.contains('part') || !w.saisie.f.isConnected)) { guet = null; const s = w.saisie, o = origine; requestAnimationFrame(() => { const e = o && (jumeau(o) || null), c = e?.dataset.a === 'peser' ? null : rectDe(e?.querySelector('b,.rl')); // pesée : la courbe s'ouvre et son point tombe, voir « posee »
      if (c && s.t) voler(s.t, s.r, c, 'blanc', () => { if (e?.isConnected && !calme()) (e.querySelector('b,.rl') || e).animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); }); return false; }
  return true;
}

/* ---------- 11. Le corps : il se tourne vers le doigt et une onde part du muscle touché ---------- */
function zoneProche(C, x, y) { const c = C.g?.centre; if (!c) return null; const r = C.cv.getBoundingClientRect(), k = r.height / C.vue.h.v, a = Math.cos(C.yaw.v), s = Math.sin(C.yaw.v); let m = 0, d0 = 1e9; for (let i = 1; i * 3 + 2 < c.length; i++) { const X = c[i * 3], Z = c[i * 3 + 2]; for (let q = -1; q < 2; q += 2) { if (Z * a - q * X * s < -0.03) continue; const px = r.left + r.width / 2 + (q * X * a + Z * s - C.vue.x.v) * k, py = r.top + r.height / 2 - (c[i * 3 + 1] - C.vue.y.v) * k, d = Math.hypot(px - x, py - y); if (d < d0) { d0 = d; m = i; } } } return m && d0 < 90 ? m : null; }
let corpsPris = null;
function toucherCorps(ev, cvs) {
  const C = [bouger.vue3d(), accueil.vue3d()].find((c) => c?.cv === cvs); if (!C || C.panne) return; const r = cvs.getBoundingClientRect(), u = (ev.clientX - r.left) / r.width, i = zoneProche(C, ev.clientX, ev.clientY);
  if (!i && cvs.matches('.gl')) { if (u < 0.24) { onde(ev.clientX, ev.clientY, 'blanc'); accueil.pulser('en', 2.4); vibrerArc('.lect.g'); return; } if (u > 0.76) { onde(ev.clientX, ev.clientY, 'froid'); accueil.pulser('pr', 2.4); vibrerArc('.lect.d'); return; } }
  sentir('doux'); if (!i) return; onde(ev.clientX, ev.clientY, C.act?.[i] > 0.4 ? 'feu' : 'froid'); if (calme()) return; C.choquer([ZONES[i]], 0.75, 620, 0.62);
  const y0 = C.yaw.cible, p = borne(u * 2 - 1, -1, 1); C.yaw.vers(y0 + p * 0.3); C.pit.vers(borne((ev.clientY - r.top) / r.height - 0.5, -0.5, 0.5) * 0.16); corpsPris = { C, y0, c: C.yaw.cible };
}
const vibrerArc = (q) => { sentir('doux'); if (!calme()) $(`${q} b`)?.animate([{ transform: 'scale(1.16)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1.2)' }); };
const rendre = () => { const c = corpsPris; if (!c) return; corpsPris = null; if (Math.abs(c.C.yaw.cible - c.c) < 1e-6) c.C.yaw.vers(c.y0); c.C.pit.vers(0); }; addEventListener('pointerup', rendre); addEventListener('pointercancel', rendre);

/* ---------- 12. Une seule boucle, arrêtée dès que plus rien ne bouge ---------- */
let raf = 0, av = 0; function reveiller() { if (raf) return; av = performance.now(); if (TR.some((t) => t.vif)) peindre(av, 0); raf = requestAnimationFrame(tour); }
function tour(now) { const dt = Math.min(0.04, Math.max(0, (now - av) / 1000)); av = now; const p = g && !cv.hidden && peindre(performance.now(), dt); if (g && !p && !cv.hidden) cv.hidden = true; for (const a of AP.values()) suivre(a); if (dernier && now - dernier.t0 < 900) suivre(dernier); const s = suivreSelection(performance.now()), w = guetter(performance.now()); raf = p || s || w || AP.size ? requestAnimationFrame(tour) : 0; }

/* ---------- 13. Le téléphone demande moins de mouvement : on le dit une fois, et la sortie est à une touche ---------- */
export function proposerMouvement() {
  if (S.reglages.mvtDit || S.reglages.mouvement !== 'auto' || !calme()) return; const dire = () => { if (S.reglages.mvtDit || !calme()) return; if ($('.feuille,.hud,.mission,.avis') || document.hidden) { setTimeout(dire, 4000); return; } ecrireReglages({ mvtDit: true }).catch(() => {}); avis('Ton téléphone réduit les animations, alors Ergol aussi.', { action: 'Mouvement complet', ms: 12000, faire: async () => { await ecrireReglages({ mouvement: 'complet' }); app.maj(); sentir('valide'); } }); }; setTimeout(dire, 2500);
}
