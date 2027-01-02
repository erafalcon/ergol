// Saisie d'une quantité : un nombre, une unité, des fractions. Une seule brique, utilisée partout où l'on entre le poids d'un aliment.
import { S, ecrireReglages } from '../store.js';
import { aliment, origine } from '../app.js';
import { e, bouton, nb, feuille, demander, clavier, taper, lireNb, $, $$ } from '../ui.js';
import { retour } from '../fx.js';
import { UNITES, FRAC, DENSITE, densite, parUnite, arrondir, ecrireQte } from '../unites.js';
const MAX = 5000, court = (v, d) => nb(v, d).replace(/\s/g, '');
const densiteDe = (id, por) => { const d = S.reglages.densites?.[origine(id)]; return d ? { d, moi: true } : densite(por); };
// Unité retenue pour cet aliment, et la quantité dans cette unité. Sans unité retenue, ou sans densité sûre, rien : ce sont des grammes.
export function enUnite(a, g) { if (!a?.id || a.tot) return {}; const u = S.reglages.unites?.[origine(a.id)]; if (!u || u === 'g') return {}; const k = parUnite(u, densiteDe(a.id, (a.por ? a : aliment(a.id))?.por)?.d); return k ? { u, q: arrondir(g / k) } : {}; }
export const texteQte = (x) => (x.u && x.q > 0 ? ecrireQte(x.q, x.u) : `${nb(x.g, 1)} g`);
export const garderUnite = async (id, u) => { const k = origine(id); if (id && (S.reglages.unites?.[k] || 'g') !== u) await ecrireReglages((r) => { const t = { ...(r.unites || {}) }; if (u === 'g') delete t[k]; else t[k] = u; return { unites: t }; }); };

/* const Q = new Quantite({ id, n, por, g, u, q }); Q.html(fin) dans la feuille, puis Q.brancher(f, surMaj). Q.g : grammes exacts. Q.choix : { u, q } à garder avec l'entrée.
   Changer d'unité ne touche pas à Q.g : seul l'affichage change, donc un aller-retour ne dérive jamais. */
export class Quantite {
  constructor({ id = '', n = '', por, g = 0, u, q }) {
    this.id = id; this.n = n; this.D = densiteDe(id, por); if (UNITES[u]?.ml && q > 0) this.D = { ...(this.D || {}), d: g / q / UNITES[u].ml }; // l'entrée garde la cuillère de ce jour-là
    this.u = u || S.reglages.unites?.[origine(id)] || 'g'; if (!parUnite(this.u, this.D?.d)) this.u = 'g'; this.poser(g);
  }
  get k() { return parUnite(this.u, this.D?.d); }
  get g() { return this.txt === this.txt0 ? this.G : (lireNb(this.txt) || 0) * this.k; }
  get bon() { return this.g > 0 && this.g <= MAX; }
  get choix() { return this.u === 'g' ? {} : { u: this.u, q: arrondir(this.g / this.k) }; }
  poser(g) { this.G = g; this.txt = this.txt0 = g > 0 ? court(g / this.k, this.u === 'g' || this.u === 'ml' ? 1 : 2) : ''; this.neuf = true; }
  frac(f) { const v = this.neuf ? 0 : lireNb(this.txt) || 0, en = Math.floor(v), meme = Math.abs(v - en - f) < 0.001; this.txt = court(meme ? en : en + f, 2); this.neuf = false; }
  egal() { const g = `= ${nb(this.g, 1)} g`; return this.u === 'g' ? `= ${nb(this.g / UNITES.oz.g, 1)} oz` : this.u === 'oz' ? `${g}, once de poids` : `${g}${this.D?.note ? `, ${this.D.note}` : ''}`; }
  // fin : au bout du nombre. cote : au bout de la ligne « = 20,5 g ».
  html(fin = '', cote = '') {
    return `<div class="saisie qte ${this.neuf ? 'neuf' : ''}"><output>${this.txt || '0'}</output><small data-u-nom></small><span class="fracs">${FRAC.map(([v, n]) => `<button class="puce" data-frac="${v}">${n}</button>`).join('')}</span>${fin}</div><div class="unites-al" role="group" aria-label="Unité">${Object.entries(UNITES).map(([k, x]) => `<button class="puce" data-u="${k}" aria-label="${k}, ${x.nom}">${k}</button>`).join('')}</div><div class="egal"><span data-egal role="status"></span><button class="lien" data-peser hidden>Changer</button>${cote}</div>`;
  }
  maj() {
    const r = this.el; $('.qte output', r).textContent = this.txt || '0'; const s = $('.qte', r); s.classList.toggle('neuf', this.neuf); s.classList.toggle('mesure', this.u !== 'g' && this.u !== 'ml'); $('[data-u-nom]', r).textContent = this.u; $('[data-egal]', r).textContent = this.egal() + (this.D?.moi && UNITES[this.u].ml ? `, à ${nb(this.k, 1)} g par ${this.u}` : ''); $('[data-peser]', r).hidden = !(this.D?.moi && UNITES[this.u].ml);
    for (const b of $$('[data-u]', r)) { const a = b.dataset.u === this.u; b.classList.toggle('actif', a); b.setAttribute('aria-pressed', a); } const v = lireNb(this.txt) || 0; for (const b of $$('[data-frac]', r)) { const a = Math.abs(v - Math.floor(v) - +b.dataset.frac) < 0.001; b.classList.toggle('actif', a); b.setAttribute('aria-pressed', a); } this.sur?.();
  }
  brancher(el, sur) { this.el = el; this.sur = sur; this.maj(); }
  // Aucune densité connue : la personne pèse une mesure, une seule fois. Annuler garde l'unité d'avant.
  async peser(u) {
    const x = u === 'ml' ? 'tbsp' : u, ml = UNITES[x].ml, v = await demander({ titre: `1 ${x}, combien de grammes?`, unite: 'g', valeur: this.D?.d ? ml * this.D.d : '', note: `${this.n ? `${e(this.n)}. ` : ''}Pèse-la une fois, l’app s’en souvient.`, min: ml * DENSITE[0], max: ml * DENSITE[1], ok: 'Garder' }); if (!v) return false;
    const g = this.g, k = origine(this.id); this.D = { d: v / ml, moi: true }; if (k) await ecrireReglages((r) => ({ densites: { ...(r.densites || {}), [k]: v / ml } })); this.G = g; return true;
  }
  // Rend vrai si le toucher était pour la quantité.
  async toucher(t) {
    const d = t.dataset;
    if (d.k) { retour('cran'); this.txt = taper(this.txt, d.k, this.neuf, this.u === 'g' ? 1 : 2); this.neuf = false; this.maj(); }
    else if (d.frac) { retour('cran'); this.frac(+d.frac); this.maj(); }
    else if (d.por) { retour('touche'); this.poser(+d.por); this.maj(); }
    else if (d.u) { retour('touche'); const g = this.g; if (!parUnite(d.u, this.D?.d) && !(await this.peser(d.u))) return true; this.u = d.u; this.poser(g); this.maj(); }
    else if ('peser' in d) { retour('touche'); const g = this.g; if (await this.peser(this.u)) { this.poser(g); this.maj(); } }
    else return false; return true;
  }
}
// Petite feuille pour une quantité seule : macros à la main, lignes importées, poids d'une portion. Rend { g, u, q } ou null.
export function demanderQuantite({ titre = 'Quantité', id, n, por, g, u, q, ok = 'OK' }) {
  return new Promise((res) => {
    const Q = new Quantite({ id, n, por: por || aliment(id)?.por, g, u, q }), f = feuille(() => `${Q.html()}${clavier()}${bouton(ok, 'qte-ok')}`, { titre, cl: 'f-qte', surFermer: (v) => res(v ?? null) });
    Q.brancher(f.el, () => { $('[data-a=qte-ok]', f.el).disabled = !Q.bon; });
    f.el.addEventListener('click', async (ev) => { const t = ev.target.closest('button'); if (!t || t.disabled) return; ev.stopPropagation(); if (t.dataset.a === 'qte-ok') { if (!Q.bon) return; retour('valide'); await garderUnite(id, Q.u); f.fermer({ g: Q.g, ...Q.choix }); } else await Q.toucher(t); });
  });
}
