// Photos de repas : réduites sur l'appareil, sans métadonnées, gardées dans leur propre magasin. Rien ne part sans un geste de la personne.
import { S, oter } from './store.js';
const COTE = 1024, COURT = 768, urls = new Map();
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, jpeg = (c, q) => new Promise((ok, non) => c.toBlob((b) => (b ? ok(b) : non(new Error('image'))), 'image/jpeg', q));
// Redessiner l'image retire lieu, date et modèle d'appareil. Une capture d'écran, très haute, garde 768 px de large pour rester lisible.
export async function reduire(f) {
  if (!f || f.size > 6e7) throw new Error('image'); const im = await createImageBitmap(f, { imageOrientation: 'from-image' }); try {
    const W = im.width, H = im.height, k = Math.min(1, Math.max(COTE / Math.max(W, H), COURT / Math.min(W, H)), 2600 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), c = toile(w, h), g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
    const m = toile(168, 168), s = Math.min(w, h); m.getContext('2d').drawImage(c, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 168, 168); const b = await jpeg(c, 0.82), mi = await jpeg(m, 0.78); return { b, m: mi, o: b.size + mi.size };
  } finally { im.close(); }
}
export const photo = (id) => S.photos.find((p) => p.id === id) || null;
export function url(p, mini = true) { if (!p) return ''; const k = `${p.id}${mini ? 'm' : ''}`; if (!urls.has(k)) urls.set(k, URL.createObjectURL(mini ? p.m : p.b)); return urls.get(k); }
export const oublier = (id) => { for (const k of [id, `${id}m`]) if (urls.has(k)) { URL.revokeObjectURL(urls.get(k)); urls.delete(k); } };
export async function supprimer(ids) { await oter('photos', ids); ids.forEach(oublier); }
export const poids = (l = S.photos) => l.reduce((a, p) => a + (p.o || 0), 0);
/* ---------- Sauvegarde : texte base64 dans le fichier, image sur l'appareil ---------- */
export const enTexte = (b) => new Promise((ok, non) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => non(r.error); r.readAsDataURL(b); });
// Le fichier de sauvegarde, en morceaux pour un Blob. Les données sont figées tout de suite, avant la première attente.
export async function morceaux(o, photos = []) { const l = [...photos], b = [JSON.stringify(o)]; if (!l.length) return b; b[0] = `${b[0].slice(0, -1)},"photos":[`; for (const [i, p] of l.entries()) b.push(`${i ? ',' : ''}${JSON.stringify({ id: p.id, d: p.d, t: p.t, b: await enTexte(p.b), m: await enTexte(p.m) })}`); b.push(']}'); return b; }
const enImage = (t) => { const s = atob(t.slice(t.indexOf(',') + 1)), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Blob([u], { type: 'image/jpeg' }); };
export const relirePhotos = (l) => (l || []).map((p) => { const b = enImage(p.b), m = enImage(p.m); return { id: p.id, d: p.d, t: p.t, b, m, o: b.size + m.size }; });
