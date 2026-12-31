// Graphiques maison sur canevas : lignes, barres et points, plage animée, lecture au doigt.
import { ressort, NET, borne, retour } from './fx.js';
import { plus, ecart, dire, lundi } from './dates.js';
const blanc = (a) => `rgba(245,247,248,${a})`, BASE = '2000-01-01';
const joli = (a, b, n = 4) => { const s = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(s)), f = s / p, k = (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p, r = []; for (let v = Math.ceil(a / k) * k; v <= b + 1e-9; v += k) r.push(v); return r; };
export class Graphe {
  constructor(hote, surLecture) {
    this.h = hote; this.lire = surLecture; hote.innerHTML = '<canvas tabindex="0" role="img"></canvas>'; this.cv = hote.firstElementChild; this.k = Math.min(3, devicePixelRatio || 1); const d = () => this.dessiner();
    this.a = ressort(0, d, NET); this.b = ressort(1, d, NET); this.y0 = ressort(0, d, NET); this.y1 = ressort(1, d, NET); this.ap = ressort(0, d, { k: 90, c: 18 });
    const c = this.cv; c.style.touchAction = 'pan-y'; let act = false;
    const pos = (e) => this.pointer(e.clientX - c.getBoundingClientRect().left), fin = () => { act = false; this.i = null; this.lire?.(null); this.dessiner(); };
    c.addEventListener('pointerdown', (e) => { act = true; c.setPointerCapture(e.pointerId); pos(e); }); c.addEventListener('pointermove', (e) => { if (act) pos(e); }); c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin);
    c.addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || !this.o) return; e.preventDefault(); const n = this.o.lignes[0].pts.length; this.i = borne((this.i ?? n - 1) + (e.key === 'ArrowLeft' ? -1 : 1), 0, n - 1); this.lire?.(this.i); this.dessiner(); });
    this.ro = new ResizeObserver(d); this.ro.observe(hote);
  }
  // L'hôte survit maintenant aux mises à jour : sans ça, chaque ancien graphique continuait de se redessiner.
  detruire() { this.ro.disconnect(); for (const r of [this.a, this.b, this.y0, this.y1, this.ap]) r.fin(); this.o = null; }
  // o : { de, a, lignes: [{ pts:[{d,v}], c, type, tirets }], cible, zero, pas, fmt, titre }
  donner(o) {
    const premier = !this.o; this.o = o; this.i = null; const V = o.lignes.flatMap((l) => l.pts.filter((p) => p.d >= o.de && p.d <= o.a).map((p) => p.v)); if (o.cible) V.push(o.cible * 1.05); let m = V.length ? Math.min(...V) : 0, M = V.length ? Math.max(...V) : 1; if (o.zero) m = 0; const e = (M - m) * 0.12 || Math.max(1, M * 0.05); if (!o.zero) m -= e; M += e;
    const f = premier ? 'saut' : 'vers', marge = o.lignes.some((l) => l.type === 'barres') ? (o.pas || 1) * 0.6 : 0.3; this.a[f](ecart(BASE, o.de) - marge); this.b[f](ecart(BASE, o.a) + marge); this.y0[f](m); this.y1[f](M); if (premier) { this.ap.saut(0); this.ap.vers(1); } this.cv.setAttribute('aria-label', o.titre || 'Graphique'); this.dessiner();
  }
  X(d) { return this.g0 + ((ecart(BASE, d) - this.a.v) / (this.b.v - this.a.v)) * (this.W - this.g0 - this.dr); }
  Y(v) { return this.H - this.bs - ((v - this.y0.v) / (this.y1.v - this.y0.v || 1)) * (this.H - this.bs - this.ht); }
  pointer(x) { const p = this.o?.lignes[0].pts; if (!p?.length) return; let bi = 0, bd = 1e9; p.forEach((q, i) => { if (q.d < this.o.de || q.d > this.o.a) return; const d = Math.abs(this.X(q.d) - x); if (d < bd) { bd = d; bi = i; } }); if (bi !== this.i) { this.i = bi; retour('cran'); this.lire?.(bi); } this.dessiner(); }
  dessiner() {
    const o = this.o; if (!o) return; const W = (this.W = this.h.clientWidth), H = (this.H = this.h.clientHeight), k = this.k; if (!W) return; if (this.cv.width !== Math.round(W * k) || this.cv.height !== Math.round(H * k)) { this.cv.width = Math.round(W * k); this.cv.height = Math.round(H * k); }
    const g = this.cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); this.g0 = 6; this.dr = 48; this.bs = 26; this.ht = 14; g.font = '400 13px "Ergol DIN"'; g.textBaseline = 'middle'; const fmt = o.fmt || String;
    for (const v of joli(this.y0.v, this.y1.v)) { const y = this.Y(v); if (y < this.ht - 2 || y > H - this.bs + 1) continue; g.strokeStyle = blanc(0.1); g.lineWidth = 1; g.beginPath(); g.moveTo(this.g0, Math.round(y) + 0.5); g.lineTo(W - this.dr, Math.round(y) + 0.5); g.stroke(); if (o.cible && Math.abs(y - this.Y(o.cible)) < 15) continue; g.fillStyle = blanc(0.62); g.textAlign = 'left'; g.fillText(fmt(v), W - this.dr + 8, y); }
    if (o.cible) { const y1 = this.Y(o.cible * 1.05), y2 = this.Y(o.cible * 0.95); g.fillStyle = blanc(0.13); g.fillRect(this.g0, y1, W - this.g0 - this.dr, y2 - y1); g.fillStyle = blanc(0.95); g.textAlign = 'left'; g.fillText('Cible', W - this.dr + 8, this.Y(o.cible)); }
    // repères de dates : lundis, ou premiers du mois si la plage est longue
    const mois = this.b.v - this.a.v > 70, dd = plus(BASE, Math.ceil(this.a.v)), df = plus(BASE, Math.floor(this.b.v)); g.textAlign = 'center'; let dern = -99;
    for (let d = mois ? `${dd.slice(0, 7)}-01` : lundi(dd); d <= df; d = mois ? `${plus(d, 32).slice(0, 7)}-01` : plus(d, 7)) { const x = this.X(d); if (x < this.g0 + 2 || x > W - this.dr) continue; g.strokeStyle = blanc(0.3); g.beginPath(); g.moveTo(x, H - this.bs); g.lineTo(x, H - this.bs + 5); g.stroke(); if (x - dern > 54 && x < W - this.dr - 8 && x > 20) { g.fillStyle = blanc(0.62); g.fillText(dire(d, mois ? 'mois' : 'court').replace('.', ''), x, H - 8); dern = x; } }
    g.save(); g.beginPath(); g.rect(this.g0 - 6, 0, (W - this.g0 - this.dr + 12) * this.ap.v, H); g.clip();
    for (const l of [...o.lignes].reverse()) {
      const L = l.pts.filter((p) => { const x = this.X(p.d); return x > -60 && x < W + 60; });
      if (l.type === 'barres') { const w = Math.max(2, Math.min(26, (this.X(plus(o.de, o.pas || 1)) - this.X(o.de)) * 0.68)), y0 = this.Y(0); for (const p of L) { if (!p.v || p.d < o.de) continue; const x = this.X(p.d), y = this.Y(p.v); if (p.inc) { g.globalAlpha = this.i == null || o.lignes[0].pts[this.i]?.d === p.d ? 0.8 : 0.35; g.strokeStyle = l.c; g.lineWidth = 1.5; const r = Math.min(w, 26) - 1.5; g.setLineDash([3, 3]); g.strokeRect(x - r / 2, y, r, Math.max(1, y0 - y)); g.setLineDash([]); g.globalAlpha = 1; continue; } g.fillStyle = l.c; g.globalAlpha = this.i == null ? (p === l.pts[l.pts.length - 1] ? 1 : 0.58) : o.lignes[0].pts[this.i]?.d === p.d ? 1 : 0.35; g.fillRect(x - w / 2, y, w, y0 - y); g.globalAlpha = 1; } }
      else if (l.type === 'points') { g.fillStyle = l.c; for (const p of L) { g.beginPath(); g.arc(this.X(p.d), this.Y(p.v), 1.8, 0, 7); g.fill(); } }
      else if (L.length) { g.strokeStyle = l.c; g.lineWidth = 2.5; g.lineJoin = 'round'; g.lineCap = 'round'; if (l.tirets) g.setLineDash([1, 6]); g.beginPath(); L.forEach((p, i) => { const x = this.X(p.d), y = this.Y(p.v); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); g.setLineDash([]); if (l === o.lignes[0]) { const p = L[L.length - 1]; g.beginPath(); g.arc(this.X(p.d), this.Y(p.v), 4.5, 0, 7); g.fillStyle = '#000'; g.fill(); g.stroke(); } }
    }
    g.restore();
    if (this.i != null) { const p = o.lignes[0].pts[this.i], x = this.X(p.d), y = this.Y(p.v); g.strokeStyle = blanc(0.8); g.lineWidth = 1; g.beginPath(); g.moveTo(Math.round(x) + 0.5, 4); g.lineTo(Math.round(x) + 0.5, H - this.bs); g.stroke(); if (o.lignes[0].type !== 'barres') { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#000'; g.fill(); g.strokeStyle = '#f5f7f8'; g.lineWidth = 2.5; g.stroke(); } }
  }
}
