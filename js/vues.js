// Deux graphiques qui se mettent à jour sans se reconstruire : les macros du jour et la courbe de poids.
import { nb } from './ui.js';
import { calme, chaque, ressort, borne, sortie, inout, retour, NET } from './fx.js';
import { plus, ecart, dire } from './dates.js';
import { ligne, buts, arrivee, maintien } from './poids.js';
import { net } from './calc.js';

/* ---------- Part de la cible, en pour cent ----------
   Jamais 100 tant que la cible n'est pas atteinte, jamais moins de 100 une fois qu'elle l'est, jamais plafonnée. Sans cible : rien. */
export const pourcent = (s, c) => { if (!(c > 0) || !(s >= 0)) return null; const p = Math.round((s / c) * 100); return net(s - c) < 0 ? Math.min(99, p) : Math.max(100, p); };

/* ---------- Macros : cinq colonnes graduées, une même ligne de cible ----------
   Une graduation vaut un dixième de la cible, la colonne pleine en vaut 125 %. Plein : ce qui est noté. Hachuré : ce qu'on est en train d'entrer.
   const v = new Macros(hote, { petit, id, jour }); v.maj({ tot, plus, cible }); v.fondre(). maj() ne touche qu'à des textes et des transformations.
   Chaque mise à jour envoie l'événement « macros » depuis v.el, avec { tot, plus, cible, av } : av est l'état précédent de la même journée, ou null. js/vivant.js y greffe ses effets. */
export const MAC = [['kcal', 'Énergie', 'Én.'], ['prot', 'Protéines', 'Prot.'], ['glu', 'Glucides', 'Gluc.'], ['lip', 'Lipides', 'Lip.'], ['fib', 'Fibres', 'Fib.']], PLEIN = 1.25, vus = new Map();
export class Macros {
  constructor(hote, { petit = false, id = null, jour = '' } = {}) {
    this.id = id; this.jour = jour; this.petit = petit; this.tot = [0, 0, 0, 0, 0]; this.plus = [0, 0, 0, 0, 0]; this.cible = [];
    hote.innerHTML = `<div class="mv ${petit ? 'petit' : ''}" role="group" aria-label="Macros de la journée"><i class="mv-cible" aria-hidden="true"></i>${MAC.map(([k, n, c]) => `<div class="mv-c mv-${k}"><span class="mv-t" aria-hidden="true"><i class="mv-p"></i><i class="mv-n"></i></span><span class="mv-nom">${petit ? c : n}</span><b></b><span class="mv-pc"><i class="mv-av"></i><strong class="mv-ap"></strong></span><small></small>${petit ? '' : '<em></em>'}</div>`).join('')}</div>`;
    this.el = hote.firstElementChild; this.col = [...this.el.querySelectorAll('.mv-c')].map((c) => ({ c, n: c.querySelector('.mv-n'), p: c.querySelector('.mv-p'), b: c.querySelector('b'), s: c.querySelector('small'), r: c.querySelector('em'), av: c.querySelector('.mv-av'), pc: c.querySelector('.mv-ap') }));
  }
  maj({ tot = this.tot, plus: aj = this.plus, cible = this.cible } = {}) {
    // Redessiné avec l'écran : la colonne repart de sa dernière hauteur au lieu de zéro.
    const avant = this.pose ? { tot: this.tot, plus: this.plus } : this.id ? vus.get(this.id) : null, av = this.pose ? null : avant; if (av) { this.#poser(av.tot, av.plus, av.cible); this.el.offsetWidth; } else if (!this.pose && !calme()) { this.#poser([0, 0, 0, 0, 0], [0, 0, 0, 0, 0], cible); this.el.offsetWidth; }
    this.pose = true; this.tot = tot; this.plus = aj; this.cible = cible; this.#poser(tot, aj, cible); if (this.id) vus.set(this.id, { tot, plus: aj, cible, jour: this.jour }); this.el.dispatchEvent(new CustomEvent('macros', { bubbles: true, detail: { tot, plus: aj, cible, av: avant && (avant.jour ?? this.jour) === this.jour ? avant : null } }));
  }
  // À l'enregistrement : la part hachurée devient pleine.
  fondre() { this.maj({ tot: this.tot.map((x, i) => net(x + (this.plus[i] || 0))), plus: [0, 0, 0, 0, 0] }); }
  #poser(tot, aj, cible) {
    this.col.forEach((q, i) => {
      const c = cible[i], t = tot[i] || 0, a = aj[i] || 0, s = net(t + a), h = (x) => (c > 0 ? borne(x / c / PLEIN) : 0), T = (el, x) => { const v = `translate3d(0,${((1 - x) * 100).toFixed(2)}%,0)`; if (el.style.transform !== v) el.style.transform = v; }, txt = (el, x) => { if (el && el.textContent !== x) el.textContent = x; }, u = i ? ' g' : '';
      T(q.n, h(t)); T(q.p, h(s)); q.c.classList.toggle('sans', !(c > 0)); q.c.classList.toggle('ajout', a > 0); const reste = c > 0 ? Math.round(c) - Math.round(s) : null, pa = pourcent(t, c), pb = pourcent(s, c), presque = reste === 0 && pb < 100;
      txt(q.pc, pb == null ? '' : `${nb(pb)}\u00a0%`); txt(q.av, pb != null && a > 0 ? `${nb(pa)}\u00a0→` : '');
      if (this.petit) { txt(q.b, a > 0 ? `+${nb(a, a < 10 && i ? 1 : 0)}` : nb(s)); txt(q.s, c > 0 ? (a > 0 ? `${nb(s)}/${nb(c)}` : `/${nb(c)}`) : ''); } else { txt(q.b, nb(s)); txt(q.s, c > 0 ? `/ ${nb(c)}${u}` : u.trim()); txt(q.r, reste == null ? '' : reste > 0 ? `reste ${nb(reste)}` : presque ? 'reste < 1' : reste === 0 ? 'atteint' : `+${nb(-reste)}`); }
      q.c.setAttribute('aria-label', `${MAC[i][1]} : ${nb(s)}${i ? ' g' : ' kcal'}${c > 0 ? ` sur ${nb(c)}, ${a > 0 ? `de ${nb(pa)} à ` : ''}${nb(pb)} % de la cible, ${presque ? 'reste moins de 1' : reste > 0 ? `reste ${nb(reste)}` : `${nb(-reste)} de plus que la cible`}` : ''}`);
    });
  }
}

/* ---------- Poids : la tendance, les pesées et la ligne objectif ----------
   o : { T: tendance [{ d, v }], P: pesées [{ d, v }], profil (en kg), conv: kg vers l'unité affichée, u: unité, plage: jours ou 'tout', auj, neuf: date de la pesée qui vient d'être notée, ou vrai pour la dernière. Quand son point touche la courbe, l'événement « posee » part avec sa place à l'écran } */
const blanc = (a) => `rgba(245,247,248,${a})`;
export class CourbePoids {
  constructor(hote, lire) {
    this.h = hote; this.lire = lire; hote.innerHTML = '<canvas role="img" tabindex="0"></canvas>'; this.cv = hote.firstElementChild; this.k = Math.min(3, devicePixelRatio || 1); const d = () => this.dessiner(); this.x0 = ressort(0, d, NET); this.x1 = ressort(1, d, NET); this.y0 = ressort(0, d, NET); this.y1 = ressort(1, d, NET); this.p = 1; this.i = null;
    const c = this.cv; c.style.touchAction = 'pan-y'; let act = false; const pos = (v) => { const x = v.clientX - c.getBoundingClientRect().left, l = this.vis || []; let bi = null, bd = 1e9; for (const i of l) { const q = Math.abs(this.X(this.o.T[i].d) - x); if (q < bd) { bd = q; bi = i; } } if (bi !== this.i) { this.i = bi; retour('cran'); this.lire?.(bi); } this.dessiner(); }, fin = () => { act = false; this.i = null; this.lire?.(null); this.dessiner(); };
    c.addEventListener('pointerdown', (v) => { act = true; c.setPointerCapture(v.pointerId); pos(v); }); c.addEventListener('pointermove', (v) => act && pos(v)); c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    c.addEventListener('keydown', (v) => { if (!['ArrowLeft', 'ArrowRight'].includes(v.key) || !this.vis?.length) return; v.preventDefault(); const l = this.vis, j = this.i == null ? l.length - 1 : borne(l.indexOf(this.i) + (v.key === 'ArrowLeft' ? -1 : 1), 0, l.length - 1); this.i = l[j]; this.lire?.(this.i); this.dessiner(); });
    this.ro = new ResizeObserver(d); this.ro.observe(hote);
  }
  donner(o) {
    const prem = !this.o; this.o = o; this.i = null; const B = buts(o.profil), b = o.profil.butPoids, fin = b && arrivee(b), tout = o.plage === 'tout'; let de = tout && B.length ? B[0].d : plus(o.auj, -(o.plage === 'tout' ? 84 : o.plage) + 1), a = o.auj;
    const prem1 = o.T[0]?.d; if (!tout && prem1 && prem1 > de) de = plus(prem1, -1); if (tout && fin && fin > a) a = fin; else if (b) a = plus(a, Math.max(2, Math.round(ecart(de, a) * 0.14))); if (ecart(de, a) < 9) a = plus(de, 9); this.de = de; this.a = a;
    this.vis = o.T.map((q, i) => (q.d >= de && q.d <= a ? i : -1)).filter((i) => i >= 0); const V = [...this.vis.map((i) => o.T[i].v), ...o.P.filter((q) => q.d >= de && q.d <= a).map((q) => q.v)]; for (const q of B) { const x = q.d > de ? q.d : de, y = q.a && q.a < a ? q.a : a; if (x <= y) V.push(o.conv(ligne(q, x)), o.conv(ligne(q, y))); } const m = V.length ? Math.min(...V) : 0, M = V.length ? Math.max(...V) : 1, e0 = Math.max((M - m) * 0.16, o.conv(0.5));
    const f = prem ? 'saut' : 'vers'; this.x0[f](0); this.x1[f](1); this.D0 ??= de; const J = (d) => ecart('2000-01-01', d); this.x0[f](J(de)); this.x1[f](J(a)); this.y0[f](m - e0); this.y1[f](M + e0); this.cv.setAttribute('aria-label', o.titre || 'Courbe de poids');
    if (o.neuf && !calme() && this.vis.length) { this.p = 0; let t = 0, dit = false; this.stop?.(); this.stop = chaque((dt) => { t += dt / 1.15; this.p = Math.min(1, t); this.dessiner(); if (!dit && t >= 0.4) { dit = true; this.posee(); } return t < 1 ? undefined : false; }); } else { this.stop?.(); this.stop = null; this.p = 1; this.dessiner(); if (o.neuf) this.posee(); } this.dessiner();
  }
  get neuve() { const o = this.o; return !o.neuf ? null : typeof o.neuf === 'string' ? o.P.find((q) => q.d === o.neuf) : o.P.at(-1); }
  posee() { const q = this.neuve; if (!q || q.d < this.de || !this.cv.isConnected || !this.W) return; const r = this.cv.getBoundingClientRect(); this.cv.dispatchEvent(new CustomEvent('posee', { bubbles: true, detail: { x: r.left + this.X(q.d), y: r.top + this.Y(q.v) } })); }
  X(d) { return this.g + ((ecart('2000-01-01', d) - this.x0.v) / (this.x1.v - this.x0.v || 1)) * (this.W - this.g - this.dr); }
  Y(v) { return this.H - 26 - ((v - this.y0.v) / (this.y1.v - this.y0.v || 1)) * (this.H - 44); }
  dessiner() {
    const o = this.o; if (!o) return; const W = (this.W = this.h.clientWidth), H = (this.H = this.h.clientHeight), k = this.k; if (!W) return; if (this.cv.width !== Math.round(W * k) || this.cv.height !== Math.round(H * k)) { this.cv.width = Math.round(W * k); this.cv.height = Math.round(H * k); }
    const g = this.cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); this.g = 6; this.dr = 46; g.font = '400 13px "Ergol DIN"'; g.textBaseline = 'middle'; const X = (d) => this.X(d), Y = (v) => this.Y(v), bout = W - this.dr;
    // graduations : trois ou quatre poids, puis des dates espacées
    const et = this.y1.v - this.y0.v, pas = [0.5, 1, 2, 5, 10, 20, 50].find((x) => et / x <= 4.6) || 100; g.textAlign = 'left'; for (let v = Math.ceil(this.y0.v / pas) * pas; v < this.y1.v; v += pas) { const y = Y(v); if (y > H - 30 || y < 10) continue; g.strokeStyle = blanc(0.1); g.lineWidth = 1; g.beginPath(); g.moveTo(this.g, Math.round(y) + 0.5); g.lineTo(bout, Math.round(y) + 0.5); g.stroke(); g.fillStyle = blanc(0.62); g.fillText(nb(v, pas < 1 ? 1 : 0), bout + 8, y); }
    const n = ecart(this.de, this.a), saut = Math.max(1, Math.ceil(n / 4)); g.textAlign = 'center'; for (let i = 0; i <= 4; i++) { const d = plus(this.de, Math.round(saut * (i + 0.5))); if (d > this.a) break; const x = X(d); if (x < 26 || x > bout - 18) continue; g.fillStyle = blanc(0.62); g.fillText(n > 200 ? dire(d, 'mois').replace('.', '') : dire(d).replace('.', ''), x, H - 8); }
    g.save(); g.beginPath(); g.rect(0, 0, bout + 20, H - 20); g.clip();
    // objectif : tireté discret. L'ancien reste pour le passé, plus pâle.
    const B = buts(o.profil), vif = o.profil.butPoids; for (const b of B) { const act = b === vif, x = b.d > this.de ? b.d : this.de, y = b.a && b.a < this.a ? b.a : this.a; if (x > y) continue; const f = arrivee(b); g.setLineDash([2, 6]); g.lineCap = 'round'; g.lineWidth = 2; g.strokeStyle = blanc(act ? 0.72 : 0.36); g.beginPath(); g.moveTo(X(x), Y(o.conv(ligne(b, x)))); if (f && f > x && f < y) g.lineTo(X(f), Y(o.conv(b.v))); g.lineTo(X(y), Y(o.conv(ligne(b, y)))); g.stroke(); g.setLineDash([]); if (act && f && f <= this.a && f >= this.de) { g.beginPath(); g.arc(X(f), Y(o.conv(b.v)), 4, 0, 7); g.strokeStyle = blanc(0.9); g.lineWidth = 1.5; g.stroke(); } }
    // pesées : petits points gris. La nouvelle tombe à sa place.
    const p = this.p, chute = sortie(borne(p / 0.4)), long = inout(borne((p - 0.32) / 0.5)), der = this.neuve; g.fillStyle = blanc(0.46); for (const q of o.P) { if (q.d < this.de || q.d > this.a || (q === der && p < 1)) continue; g.beginPath(); g.arc(X(q.d), Y(q.v), o.P.length > 120 ? 1.5 : 2.2, 0, 7); g.fill(); } if (der && p < 1 && der.d >= this.de) { g.globalAlpha = borne(p * 8); g.beginPath(); g.arc(X(der.d), Y(der.v) - (1 - chute) * 70, 2.2 + 2.6 * (1 - borne((p - 0.4) / 0.4)), 0, 7); g.fillStyle = blanc(0.95 - 0.45 * borne((p - 0.4) / 0.5)); g.fill(); g.globalAlpha = 1; }
    // tendance : nette et lumineuse. Après une pesée, elle se prolonge jusqu'au point d'aujourd'hui.
    const L = this.vis.map((i) => o.T[i]); let fin = null; if (L.length) { const pts = L.map((q) => [X(q.d), Y(q.v)]); if (p < 1 && pts.length > 1) { const [a, b] = pts.slice(-2); pts[pts.length - 1] = [a[0] + (b[0] - a[0]) * long, a[1] + (b[1] - a[1]) * long]; } fin = pts.at(-1); g.lineJoin = 'round'; g.lineCap = 'round'; if (pts.length > 1) for (const [w, c] of [[9, 'rgba(124,199,255,.16)'], [3, '#f5f7f8']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } if (pts.length > 1 || p >= 1) { g.fillStyle = 'rgba(124,199,255,.22)'; g.beginPath(); g.arc(fin[0], fin[1], 9 + 9 * Math.max(0, 1 - Math.abs(p - 0.86) / 0.14) * (p < 1), 0, 7); g.fill(); g.fillStyle = '#f5f7f8'; g.beginPath(); g.arc(fin[0], fin[1], 4.5, 0, 7); g.fill(); } }
    g.restore();
    // étiquettes posées sur les lignes, écartées l'une de l'autre
    if (this.i == null) { g.font = '700 13px "Ergol DIN"'; const boite = (t, x, y, c) => { const w = g.measureText(t).width, X0 = borne(x - w / 2, 4, bout - w - 2); g.fillStyle = 'rgba(0,0,0,.72)'; g.fillRect(X0 - 3, y - 9, w + 6, 18); g.fillStyle = c; g.textAlign = 'left'; g.fillText(t, X0, y); return y; }; let yb = null; // l'étiquette de l'objectif se pose là où sa ligne est le plus loin de la tendance
      const loin = (d) => { if (!vif || d < vif.d) return -1; const q = L.reduce((a, r) => (Math.abs(ecart(r.d, d)) < Math.abs(ecart(a.d, d)) ? r : a), L[0]); return q ? Math.hypot(X(q.d) - X(d), Y(q.v) - Y(o.conv(ligne(vif, d)))) : 0; }, bb = [0.3, 0.45, 0.6, 0.75, 0.9].map((f) => plus(this.de, Math.round(n * f))).reduce((a, d) => (loin(d) > loin(a) ? d : a), vif && vif.d > this.de ? vif.d : plus(this.de, Math.round(n * 0.3))); if (vif) { const y = Y(o.conv(ligne(vif, bb))), pres = L.reduce((a, q) => (Math.abs(ecart(q.d, bb)) < Math.abs(ecart(a.d, bb)) ? q : a), L[0] || { d: bb, v: this.y0.v }), dessus = Y(pres.v) > y; g.globalAlpha = 0.86; yb = boite(maintien(vif) ? 'Objectif : maintenir' : `Objectif ${nb(o.conv(vif.v), 1)}`, X(bb), borne(y + (dessus ? -16 : 16), 12, H - 38), blanc(0.9)); g.globalAlpha = 1; } if (fin && L.length > 1 && p >= 0.8) { const w = 34, m2 = L[Math.floor(L.length * 0.62)], y0 = Y(m2.v), y1 = vif ? Y(o.conv(ligne(vif, m2.d < vif.d ? vif.d : m2.d))) : y0 + 30; let y = borne(y0 + (y1 > y0 ? -17 : 17), 12, H - 38), x = X(m2.d); if (yb != null && Math.abs(y - yb) < 20 && Math.abs(x - X(bb)) < 100) y = borne(y0 + (y1 > y0 ? -36 : 36), 12, H - 38); if (this.vis.length > 2) boite('Ta tendance', x + w / 9, y, '#7cc7ff'); } }
    else { const q = o.T[this.i], x = X(q.d); g.strokeStyle = blanc(0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x) + 0.5, 6); g.lineTo(Math.round(x) + 0.5, H - 26); g.stroke(); g.fillStyle = '#000'; g.beginPath(); g.arc(x, Y(q.v), 6, 0, 7); g.fill(); g.strokeStyle = '#f5f7f8'; g.lineWidth = 2.5; g.stroke(); }
  }
  detruire() { this.stop?.(); this.ro.disconnect(); }
}
