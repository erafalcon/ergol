// Séquences plein écran, un langage chacune : le record est un ruban d'altimètre qui dépasse la marque; le niveau est un
// cadran qui se remplit, éclate vers toi et repart; le corps complet passe du bleu à l'or.
// Règle commune : le son, la vibration, la couleur, l'onde et le mot tombent à la même image, celle de l'impact.
import { duree, calme, borne, sortie, inout, retour, son } from './fx.js';
import { e, nb, nbf } from './ui.js';
import { Corps } from './corps.js';
const blanc = (a) => `rgba(245,247,248,${a})`, OR = '247,181,56', T = Math.PI * 2, HAUT = -Math.PI / 2;
const file = []; let encours = false;
const suite = () => { if (encours || !file.length) return; encours = true; file.shift()().then(() => { encours = false; suite(); }); };
// Range une scène dans la file. La promesse se règle quand elle est refermée.
const jouer = (f) => new Promise((ok) => { file.push(() => f().then(ok)); suite(); });
// Se règle quand toutes les scènes demandées avant sont refermées.
export const finScenes = () => jouer(() => Promise.resolve());
// impact : [part de la durée, son]. L'impact arrive une seule fois, même si la personne saute à la fin.
function scene(cl, html, ms, dessin, { debut, impact, fin }) {
  return new Promise((ok) => {
    const h = document.createElement('div'); h.className = `hud ${cl}`; h.setAttribute('role', 'alertdialog'); h.setAttribute('aria-live', 'assertive'); h.tabIndex = -1; h.innerHTML = `<canvas></canvas>${html}<p class="hud-suite">Touche pour continuer</p>`; document.body.append(h); h.focus({ preventScroll: true });
    const cv = h.firstElementChild, k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k);
    let fini = false, pret = false, frappe = false;
    const maj = (p) => { if (!frappe && p >= impact[0]) { frappe = true; h.classList.add('impact'); retour(impact[1]); } g.clearRect(0, 0, W, H); dessin(g, p, W, H, h); };
    const poser = () => { if (pret) return; pret = true; maj(1); h.classList.add('pose'); };
    const clore = () => { if (fini) return; fini = true; h.classList.add('part'); setTimeout(() => { fin?.(); h.remove(); ok(); }, 260); };
    let stop = () => {}; const auto = () => setTimeout(clore, 9000);
    if (calme()) { poser(); auto(); } else { debut?.(); stop = duree(ms, maj, () => { poser(); auto(); }); }
    const t0 = performance.now();
    h.addEventListener('click', () => { if (performance.now() - t0 < 250) return; if (pret) { retour('touche'); clore(); } else { stop(); poser(); } });
    h.addEventListener('keydown', (v) => { if (['Enter', ' ', 'Escape'].includes(v.key)) { v.preventDefault(); h.click(); } });
  });
}
const invInout = (y) => (y < 0.5 ? Math.cbrt(y / 4) : 1 - Math.cbrt(2 * (1 - y)) / 2);
// Onde d'impact : un seul anneau, qui part vite et s'amincit.
function onde(g, cx, cy, q, R, r0 = 0) { if (q <= 0 || q >= 1) return; const u = sortie(q), r = r0 + (R - r0) * u; g.strokeStyle = `rgba(${OR},${(1 - q) * 0.9})`; g.lineWidth = 1 + 24 * (1 - u); g.beginPath(); g.arc(cx, cy, r, 0, T); g.stroke(); }
// Record : de = ancienne marque, a = nouvelle marque, dans l'unité de la personne. Une graduation = une unité (cinq si l'écart est grand).
// vue : le corps de la séance, prêté à la scène le temps du record. Ses muscles visés passent à l'or à l'instant du dépassement.
export function record({ nom, de, a, unite, detail, vue, zones = [], cadre, rendre }) {
  const B = !!vue && !vue.panne && vue.cv.isConnected, lent = de - Math.max(3, (a - de) * 0.6), pD = 0.16 + 0.5 * invInout((de - lent) / (a - lent)); let retourA = null, dore = false;
  return jouer(() => scene(`record ${B ? 'avec' : ''}`, `<div class="r-corps"></div><div class="r-haut"><h2>${e(nom)}</h2><p>Force maximale estimée, avant : ${nbf(de)} ${unite}</p></div><div class="r-val"><output>${nbf(de)}</output><span>${unite}</span></div><div class="r-bas"><strong>Record battu</strong><p>+${nbf(a - de)} ${unite} · ${e(detail)}</p></div>`, 2400, (g, p, W, H, h) => {
    if (B && !retourA) { const c = vue.cv; retourA = { p: c.parentNode, n: c.nextSibling }; h.querySelector('.r-corps').append(c); vue.viser([]); vue.cadrer({ x: 0, ...cadre }); }
    const petit = H < 800, cy = H * (B ? (petit ? 0.6 : 0.64) : 0.5), demi = H * (B ? (petit ? 0.17 : 0.2) : 0.3), px = Math.min(34, 260 / Math.max(6, (a - de) * 2)), xL = W * 0.5 - 118, v = lent + (a - lent) * inout(borne((p - 0.16) / 0.5)), passe = p >= pD, choc = borne((p - pD) / 0.34);
    h.querySelector('.r-val output').textContent = nbf(p >= 1 ? a : v); if (p >= 1) h.classList.add('fini'); h.classList.toggle('passe', passe);
    if (passe && B && !dore) { dore = true; vue.dorerZones(zones); vue.choquer(zones, 1.1, 1000, 1.75); }
    // ruban : fixe à gauche, il défile derrière le repère de lecture
    const ent = sortie(borne(p / 0.16)), dx = (1 - ent) * -80; g.save(); g.globalAlpha = ent; g.beginPath(); g.rect(0, cy - demi, W, demi * 2); g.clip();
    const v0 = Math.floor(v - demi / px), v1 = Math.ceil(v + demi / px); g.font = '400 14px "Ergol DIN"'; g.textAlign = 'right'; g.textBaseline = 'middle';
    const maj1 = px >= 12 ? 5 : px >= 5 ? 10 : 20, min1 = px >= 7 ? 1 : 5; for (let u = v0; u <= v1; u++) { if (u % min1) continue; const y = cy - (u - v) * px, bord = borne(1 - Math.pow(Math.abs(y - cy) / demi, 2)), gr = u % maj1 === 0; g.strokeStyle = blanc((gr ? 0.85 : 0.4) * bord); g.lineWidth = gr ? 2 : 1; g.beginPath(); g.moveTo(xL + dx, y); g.lineTo(xL + dx - (gr ? 20 : 10), y); g.stroke(); if (gr && u > 0) { g.fillStyle = blanc(0.8 * bord); g.fillText(String(u), xL + dx - 28, y); } }
    // ancienne marque avec sa valeur, puis segment gagné en or
    const yM = cy + (v - de) * px, loin = borne((Math.abs(yM - cy) - 62) / 16) * borne((demi - Math.abs(yM - cy)) / 20); g.strokeStyle = blanc(0.9); g.lineWidth = 2; g.beginPath(); g.moveTo(xL + dx - 24, yM); g.lineTo(xL + dx + 14, yM); g.stroke(); if (loin > 0) { g.textAlign = 'left'; g.font = '400 15px "Ergol DIN"'; g.fillStyle = blanc(0.8 * loin); g.fillText(nbf(de), xL + dx + 22, yM); }
    if (passe) { g.fillStyle = `rgb(${OR})`; g.fillRect(xL + dx + 3, cy, 5, yM - cy); } g.restore();
    // crochets de visée qui se ferment sur la valeur
    const f = 1 - sortie(borne((p - 0.04) / 0.3)), bw = 104 + f * 150, bh = 46 + f * 170, cx = W * 0.5 + 34, L = 16; g.strokeStyle = passe ? `rgb(${OR})` : blanc(0.9 * (1 - f)); g.lineWidth = 2; g.beginPath(); for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const x = cx + sx * bw, y = cy + sy * bh; g.moveTo(x - sx * L, y); g.lineTo(x, y); g.lineTo(x, y - sy * L); } g.stroke();
    // une seule onde, à l'instant du dépassement. Avec le corps, elle part du muscle et le corps la porte aussi.
    onde(g, B ? W / 2 : cx, B ? H * 0.32 : cy, choc, Math.hypot(W, H) * 0.62);
  }, { debut: () => son('verrou'), impact: [pD, 'record'], fin: () => { if (!retourA) return; retourA.p.insertBefore(vue.cv, retourA.n); vue.dorerZones([]); rendre?.(); } }));
}
// Niveau : le cadran de l'écran Niveau. Un trait = un quarantième du niveau. avant et part : ce qui était, puis ce qui est rempli.
export function niveauAtteint({ n, points, reste, avant = 0.7, part = 0 }) {
  const pI = 0.4;
  return jouer(() => scene('niveau', `<div class="n-val"><p>Niveau</p><output class="vieux">${n - 1}</output><output class="neuf">${n}</output></div><div class="r-bas"><strong>${nb(points)} points au total</strong><p>Encore ${nb(reste)} pour le niveau ${n + 1}</p></div>`, 2800, (g, p, W, H, h) => {
    const cx = W / 2, cy = H * 0.44, R = Math.min(W * 0.39, 168), ent = sortie(borne(p / 0.1)), plein = avant + (1 - avant) * inout(borne((p - 0.09) / (pI - 0.1))), ap = p >= pI, q = borne((p - pI) / 0.3), [vx, nf] = h.querySelectorAll('.n-val output'), trait = (a, r1, r2, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke(); };
    const angle = (i) => ((i / 40) * 300 + 120) * (Math.PI / 180) + 0.0654, L = (i) => (i % 10 ? 0.84 : 0.79);
    if (!ap) { const e0 = 0.94 + 0.06 * ent; for (let i = 0; i < 40; i++) { const o = borne(plein * 40 - i), vif = o > 0 && o < 1 ? 1 : 0; trait(angle(i), R * L(i) * e0, R * (1 + vif * 0.06) * e0, 3.5, blanc(0.26 * ent)); if (o > 0) trait(angle(i), R * L(i) * e0, R * (1 + vif * 0.06) * e0, 3.5, `rgba(${OR},${o * ent})`); } }
    else {
      // les 40 traits se détachent et passent de chaque côté de toi
      if (q < 1) for (let i = 0; i < 40; i++) { const u = borne((q - ((i * 7) % 11) * 0.012) / 0.86), z = 1 - 0.93 * Math.pow(u, 0.75), r = R / z; if (u >= 1 || r > H) continue; trait(angle(i) + u * 0.14, r * L(i), r * (1 + u * 0.2), Math.min(16, 3.5 / z), `rgba(${OR},${Math.pow(1 - u, 1.3)})`); }
      onde(g, cx, cy, q, Math.hypot(W, H) * 0.6, R * 0.8);
      for (let i = 0; i < 40; i++) { const o = borne((p - 0.56 - i * 0.005) / 0.05), f = borne((inout(borne((p - 0.74) / 0.22)) * part) * 40 - i); if (o > 0) trait(angle(i), R * L(i), R, 3.5, blanc(0.26 * o)); if (f > 0) trait(angle(i), R * L(i), R, 3.5, `rgba(${OR},${f})`); }
    }
    // l'ancien chiffre part avec les traits, le nouveau arrive de loin et se pose
    const w = sortie(borne((p - pI) / 0.2)); vx.style.transform = `scale(${(1 + w * 2.4).toFixed(3)})`; vx.style.opacity = ap ? borne(0.8 - w * 1.1) : ent; nf.style.opacity = ap ? borne((p - pI) / 0.03 + 0.35) : 0; nf.style.transform = `scale(${(ap ? 1 - 0.4 * Math.pow(1 - borne((p - pI) / 0.16), 3) : 0.6).toFixed(3)})`;
  }, { debut: () => son('charge', 1), impact: [pI, 'niveau'] }));
}
// Lancement de séance : 3, 2, 1. Une graduation = un dixième de seconde.
export function compte(nom) {
  return new Promise((ok) => {
    if (calme()) { retour('depart'); return ok(true); }
    const h = document.createElement('div'); h.className = 'hud compte'; h.innerHTML = `<canvas></canvas><div class="n-val"><output>3</output></div><p class="c-nom">${e(nom)}</p><p class="hud-suite">Touche pour partir tout de suite</p>`; document.body.append(h);
    const cv = h.firstElementChild, k = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k); let der = 3, clos = false; retour('tic');
    const fin = () => { if (clos) return; clos = true; stop(); retour('depart'); h.classList.add('feu'); ok(true); const cx = W / 2, cy = H * 0.46, R = Math.hypot(W, H) * 0.62; duree(440, (p) => { const u = sortie(p); g.clearRect(0, 0, W, H); g.strokeStyle = `rgba(255,106,43,${borne(1.15 - p)})`; g.lineWidth = 1 + 17 * (1 - u); g.beginPath(); g.arc(cx, cy, 128 + (R - 128) * u, 0, T); g.stroke(); }, () => h.remove()); };
    const stop = duree(3000, (p) => { const s = 3 - p * 3, n = Math.max(1, Math.ceil(s)), cx = W / 2, cy = H * 0.46, r = 128; if (n !== der) { der = n; h.querySelector('output').textContent = n; retour('tic'); } const fr = s - Math.floor(s) || 1; h.querySelector('output').style.transform = `scale(${1 + 0.12 * Math.pow(fr, 6)})`; g.clearRect(0, 0, W, H); for (let i = 0; i < 30; i++) { const a = -1.5708 + (i / 30) * 6.2832, on = i / 30 >= p, L = i % 10 ? 10 : 20; g.strokeStyle = on ? blanc(0.95) : blanc(0.18); g.lineWidth = i % 10 ? 2 : 3; g.beginPath(); g.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.lineTo(cx + Math.cos(a) * (r + L), cy + Math.sin(a) * (r + L)); g.stroke(); } }, fin);
    h.addEventListener('click', fin);
  });
}
// Corps complet : la plus grande séquence. Un arc se ferme par muscle; au dernier, l'or remplace le bleu d'un coup et le corps se présente.
export function corpsComplet({ total, semaine, muscles }) {
  let c; const pI = 0.5;
  return jouer(() => scene('complet', `<canvas class="gl"></canvas><div class="c-haut"><h2>Corps complet</h2></div><div class="r-bas"><strong>${total} muscles sur ${total}</strong><p>${e(semaine)}. Il reste en or jusqu’à dimanche soir.</p></div>`, 5000, (g, p, W, H, h) => {
    const poser = (q) => { const s = borne((q - pI) / 0.24); c.t = q * 5; c.or = q < pI ? 0 : borne((q - pI) / 0.09); c.eveil = borne((q - 0.3) / 0.16); c.tours = (q < 1 ? inout(borne(q / 0.94)) : 0) * T; c.vue.h.v = 1.98 - 0.1 * Math.sin(Math.PI * borne(q / 0.94)); if (s > 0 && s < 1) { c.choc.set([0, 0.32, 0.05]); c.choc[3] = 1.75 * sortie(s); c.kchoc = 1.2 * (1 - s); } else c.kchoc = 0; c.rendre(); };
    if (!c) { c = new Corps(h.querySelector('.gl'), { auto: false, tournable: false, h: 1.98 }); c.eveilAuto = false; c.main = true; c.chargement.then(() => { c.lumiere(Object.fromEntries(muscles.map((m) => [m, 1])), false); poser(p >= 1 || h.classList.contains('pose') ? 1 : 0); }).catch(() => {}); }
    if (c.pret) poser(p);
    const cx = W / 2, cy = H * 0.46, R = Math.min(W * 0.46, H * 0.3), clos = borne((p - pI) / 0.06);
    // un arc par muscle : bleu en se fermant, or à l'impact
    for (let i = 0; i < total; i++) { const q = borne((p - 0.06 - i * 0.022) / 0.05), a = HAUT + (i / total) * T; g.strokeStyle = q > 0 ? (clos ? `rgb(${OR})` : `rgba(124,199,255,${0.95 * q})`) : blanc(0.2); g.lineWidth = 3 + 7 * (q > 0 && q < 1 ? 1 - q : 0) + 5 * (clos ? 1 - clos : 0); g.beginPath(); g.arc(cx, cy, R, a + 0.03, a + T / total - 0.03); g.stroke(); }
    onde(g, cx, cy, borne((p - pI) / 0.26), H * 0.85, R);
  }, { debut: () => son('montee', 2.5), impact: [pI, 'complet'] })).then(() => c?.detruire());
}
