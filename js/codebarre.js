// Code-barres : caméra si BarcodeDetector existe, sinon saisie du numéro. Fiche lue sur Open Food Facts, puis gardée sur l'appareil.
import { S, mettre } from './store.js';
import { feuille, bouton, clavier, attente, e, ic, $ } from './ui.js';
import { retour } from './fx.js';
const URL_OFF = 'https://world.openfoodfacts.org/api/v2/product/';
export function cleValide(c) { if (!/^(\d{8}|\d{12,14})$/.test(c)) return false; const d = [...c].map(Number), k = d.pop(); const s = d.reverse().reduce((a, x, i) => a + x * (i % 2 ? 1 : 3), 0); return (10 - (s % 10)) % 10 === k; }
// Rend l'aliment au format interne. Si l'énergie ou une macro manque, on le dit : rien n'est deviné.
export function convertir(code, j) {
  if (!j || j.status !== 1 || !j.product) return { absent: true };
  const p = j.product, n = p.nutriments || {}, v = (k) => { const x = parseFloat(n[k]); return Number.isFinite(x) && x >= 0 ? x : null; };
  let kcal = v('energy-kcal_100g'); if (kcal == null) { const kj = v('energy-kj_100g') ?? v('energy_100g'); if (kj != null) kcal = Math.round(kj / 4.184); }
  const m = [kcal, v('proteins_100g'), v('carbohydrates_100g'), v('fat_100g'), v('fiber_100g')];
  const nom = [p.product_name_fr || p.product_name, (p.brands || '').split(',')[0]].filter((x) => x && typeof x === 'string').join(', ').slice(0, 120).trim() || `Produit ${code}`;
  // Une fiche remplie par le public peut contenir une faute de frappe : rien au-delà de ce que 100 g peuvent contenir.
  if (m.slice(0, 4).some((x) => x == null) || m[0] > 900 || m.slice(1).some((x) => x > 100) || m[1] + m[2] + m[3] > 105) return { incomplet: true, n: nom };
  const q = parseFloat(p.serving_quantity), g = q > 0 && q <= 5000 ? q : 0; return { a: { id: `off:${code}`, n: nom, p: m, por: g > 0 ? [['1 portion', g]] : [], g0: g > 0 ? g : 100 } };
}
export async function trouverCode(code) {
  const c = S.aliments.find((a) => a.id === `off:${code}`); if (c) return { a: c, cache: true };
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try { const r = await fetch(`${URL_OFF}${code}.json?fields=code,product_name,product_name_fr,brands,serving_quantity,nutriments`, { signal: ctl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); if (r.status === 404) return { absent: true }; if (r.status === 429) return { erreur: 'Open Food Facts limite les demandes. Réessaie dans une minute.' }; if (!r.ok) return { erreur: 'Open Food Facts ne répond pas en ce moment.' }; const q = convertir(code, await r.json()); if (q.a) await mettre('aliments', q.a); return q; } catch { return { erreur: navigator.onLine ? 'Impossible de joindre Open Food Facts.' : 'Tu es hors ligne. Les produits déjà lus restent disponibles.' }; } finally { clearTimeout(t); }
}
export function scanner(ok, creer) {
  const cam = 'BarcodeDetector' in window && navigator.mediaDevices?.getUserMedia; let mode = cam ? 'cam' : 'num', txt = '', flux = null, vif = true, msg = '', etat = 'pret', dernier = '';
  const f = feuille(() => (mode === 'cam' ? `<div class="viseur"><video playsinline muted></video><i></i><p>Place le code entre les repères</p></div>${bouton('Entrer le numéro', 'c-num', { v: 'b2' })}` : etat === 'cherche' ? attente('Recherche du produit') : etat === 'rien' ? `<div class="rien erreur">${ic('info', 28)}<p>${e(msg)}</p></div>${bouton("Créer l’aliment avec l'étiquette", 'c-creer')}${bouton('Essayer un autre code', 'c-num', { v: 'b2' })}` : `<div class="saisie code"><output>${txt || '<b>Numéro sous le code</b>'}</output></div><p class="saisie-note ${msg ? 'err' : ''}">${e(msg) || (cam ? '' : 'Ce navigateur ne lit pas les codes avec la caméra.')}</p>${clavier(false)}${bouton('Chercher', 'c-ok', { x: txt.length < 8 ? 'disabled' : '' })}`), { titre: 'Code-barres', surFermer: () => { vif = false; flux?.getTracks().forEach((x) => x.stop()); } });
  const lancer = async (c) => { dernier = c; flux?.getTracks().forEach((x) => x.stop()); mode = 'num'; etat = 'cherche'; f.maj(); const r = await trouverCode(c); if (!vif) return; if (r.a) { retour('valide'); f.fermer(); ok(r.a); return; } retour('retire'); if (r.erreur) { etat = 'pret'; txt = c; msg = r.erreur; } else { etat = 'rien'; msg = r.incomplet ? `${r.n} : la fiche a des valeurs absentes ou impossibles.` : "Ce produit n’est pas dans Open Food Facts."; } f.maj(); };
  const camera = async () => { try { flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); if (!vif) { flux.getTracks().forEach((x) => x.stop()); return; } const v = $('video', f.el); v.srcObject = flux; await v.play(); const det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); const lire = async () => { if (!vif || mode !== 'cam') return; try { const [c] = await det.detect(v); if (c?.rawValue) { retour('verrou'); return lancer(c.rawValue); } } catch { /* image pas prête */ } setTimeout(lire, 180); }; lire(); } catch { mode = 'num'; msg = "La caméra n’est pas accessible. Entre le numéro."; if (vif) f.maj(); } };
  if (mode === 'cam') camera();
  f.el.addEventListener('click', (ev) => { const t = ev.target.closest('button'); if (!t) return; ev.stopPropagation(); if (t.dataset.k) { retour('cran'); txt = t.dataset.k === 'eff' ? txt.slice(0, -1) : (txt + t.dataset.k).slice(0, 14); msg = ''; f.maj(); } else if (t.dataset.a === 'c-num') { retour('touche'); mode = 'num'; etat = 'pret'; msg = ''; txt = ''; f.maj(); } else if (t.dataset.a === 'c-creer') { retour('touche'); f.fermer(); creer(dernier); } else if (t.dataset.a === 'c-ok') { if (!cleValide(txt)) { msg = 'Ce numéro ne correspond pas à un code valide. Vérifie les chiffres.'; retour('retire'); f.maj(); } else lancer(txt); } });
}
