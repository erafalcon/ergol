// Mise à jour sur place : le nouveau HTML est comparé à l'écran et seul ce qui diffère change.
// Avant, chaque touche reconstruisait tout avec innerHTML : le bouton touché mourait au milieu de sa réaction et la sélection sautait.
// Les éléments <v-…> appartiennent à vivant.js : ils sont ignorés ici.
const mien = (n) => n.nodeType === 1 && n.nodeName.startsWith('V-');
const nom = (n) => { if (n.nodeType !== 1) return ''; if (n.id) return `#${n.id}`; for (const a of n.attributes) if (a.name.startsWith('data-')) return `${a.name}=${a.value}`; return ''; };
const pareils = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && nom(a) === nom(b);
const suivant = (n) => { while (n && mien(n)) n = n.nextSibling; return n; };
function attributs(a, b) {
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  if (a.nodeName === 'INPUT' && b.hasAttribute('value') && a.type !== 'file' && a.value !== b.getAttribute('value')) a.value = b.getAttribute('value');
}
function enfants(a, b) {
  let o = suivant(a.firstChild);
  for (const n of [...b.childNodes]) {
    let c = o;
    if (!c || !pareils(c, n)) { c = null; if (nom(n)) for (let q = o; q; q = suivant(q.nextSibling)) if (pareils(q, n)) { c = q; break; } }
    if (!c) { a.insertBefore(n, o); continue; }
    if (c === o) o = suivant(o.nextSibling); else a.insertBefore(c, o);
    if (c.nodeType === 1) { attributs(c, n); enfants(c, n); } else if (c.nodeValue !== n.nodeValue) c.nodeValue = n.nodeValue;
  }
  while (o) { const s = suivant(o.nextSibling); o.remove(); o = s; }
}
export function morpher(el, html) { const t = document.createElement('template'); t.innerHTML = html; enfants(el, t.content); return el; }
