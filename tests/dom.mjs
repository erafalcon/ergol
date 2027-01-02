// Juste assez de page pour tester morphe.js et les colonnes de macros hors navigateur : arbre, attributs, texte, sélecteurs simples.
const VIDES = new Set(['input', 'br', 'img']), dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), enc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
class Noeud {
  constructor(type, nom, val = '') { this.nodeType = type; this.nodeName = nom; this.nodeValue = val; this.childNodes = []; this.parentNode = null; }
  get firstChild() { return this.childNodes[0] || null; } get nextSibling() { const l = this.parentNode?.childNodes; return l ? l[l.indexOf(this) + 1] || null : null; }
  remove() { const l = this.parentNode?.childNodes; if (l) l.splice(l.indexOf(this), 1); this.parentNode = null; }
  insertBefore(n, r) { n.remove(); const l = this.childNodes; l.splice(r ? l.indexOf(r) : l.length, 0, n); n.parentNode = this; return n; }
  get textContent() { return this.nodeType === 3 ? this.nodeValue : this.childNodes.map((c) => c.textContent).join(''); } set textContent(v) { for (const c of [...this.childNodes]) c.remove(); if (v !== '') this.insertBefore(new Noeud(3, '#text', String(v)), null); }
}
export class Element extends Noeud {
  constructor(nom) { super(1, nom.toUpperCase()); this.a = new Map(); this.style = {}; this.offsetWidth = 1; this.recus = []; const e = this; this.classList = { get l() { return new Set((e.a.get('class') || '').split(/\s+/).filter(Boolean)); }, contains(c) { return this.l.has(c); }, toggle(c, v) { const s = this.l, on = v ?? !s.has(c); on ? s.add(c) : s.delete(c); e.a.set('class', [...s].join(' ')); return on; }, add(...l) { l.forEach((c) => this.toggle(c, true)); }, remove(...l) { l.forEach((c) => this.toggle(c, false)); } }; }
  get id() { return this.a.get('id') || ''; } get attributes() { return [...this.a].map(([name, value]) => ({ name, value })); } hasAttribute(n) { return this.a.has(n); } getAttribute(n) { return this.a.get(n) ?? null; } setAttribute(n, v) { this.a.set(n, String(v)); if (n === 'value' && this.valeur === undefined) this.valeur = String(v); } removeAttribute(n) { this.a.delete(n); }
  get value() { return this.valeur ?? this.a.get('value') ?? ''; } set value(v) { this.valeur = String(v); } get type() { return this.a.get('type') || 'text'; }
  get children() { return this.childNodes.filter((c) => c.nodeType === 1); } get firstElementChild() { return this.children[0] || null; }
  addEventListener() {} animate() { return {}; } prepend() {}
  querySelectorAll(q) { const r = [], ok = (e) => (q[0] === '.' ? e.classList.contains(q.slice(1)) : e.nodeName === q.toUpperCase()), voir = (e) => { for (const c of e.children) { if (ok(c)) r.push(c); voir(c); } }; voir(this); return r; } querySelector(q) { return this.querySelectorAll(q)[0] || null; }
  dispatchEvent(e) { this.recus.push(e); }
  get innerHTML() { return this.childNodes.map((c) => (c.nodeType === 3 ? enc(c.nodeValue) : `<${c.nodeName.toLowerCase()}${c.attributes.map(({ name, value }) => ` ${name}="${value}"`).join('')}>${VIDES.has(c.nodeName.toLowerCase()) ? '' : `${c.innerHTML}</${c.nodeName.toLowerCase()}>`}`)).join(''); }
  set innerHTML(h) { for (const c of [...this.childNodes]) c.remove(); let ici = this; for (const m of h.matchAll(/<\/([\w-]+)>|<([\w-]+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>|([^<]+)/g)) { if (m[1]) ici = ici.parentNode; else if (m[2]) { const e = new Element(m[2]); for (const t of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) e.setAttribute(t[1], dec(t[2] ?? '')); ici.insertBefore(e, null); if (!VIDES.has(m[2])) ici = e; } else ici.insertBefore(new Noeud(3, '#text', dec(m[4])), null); } }
}
export const element = (nom) => { const e = new Element(nom); if (nom === 'template') Object.defineProperty(e, 'content', { get: () => e }); return e; };
export const texte = (v) => new Noeud(3, '#text', v);
