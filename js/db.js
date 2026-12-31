// IndexedDB minimal. Deux bases séparées : les vraies données et la démo ne se touchent jamais.
export const BASE = { reel: 'ergol', demo: 'ergol-demo' };
const MAGASINS = ['entrees', 'seances', 'mesures', 'aliments', 'repas', 'semaines', 'jours', 'kv'];
const p = (r) => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
export async function ouvrir(nom) {
  const r = indexedDB.open(nom, 2); // 2 : plans de semaine et journées
  r.onupgradeneeded = () => { for (const m of MAGASINS) if (!r.result.objectStoreNames.contains(m)) r.result.createObjectStore(m, { keyPath: m === 'kv' ? 'k' : 'id' }); };
  const b = await p(r);
  b.onversionchange = () => b.close();
  const fini = (t) => new Promise((ok, non) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => non(t.error); });
  // Tout ou rien : si une écriture est refusée en chemin, les précédentes sont annulées.
  const ecrire = (m, f) => { const t = b.transaction(m, 'readwrite'), p = fini(t); try { f(t); } catch (x) { p.catch(() => {}); try { t.abort(); } catch { /* déjà annulée */ } throw x; } return p; };
  return {
    tout: (m) => p(b.transaction(m).objectStore(m).getAll()),
    lire: async (k) => (await p(b.transaction('kv').objectStore('kv').get(k)))?.v,
    ecrire: async (k, v) => ecrire('kv', (t) => t.objectStore('kv').put({ k, v })),
    mettre: async (m, x) => ecrire(m, (t) => { for (const o of [].concat(x)) t.objectStore(m).put(o); }),
    oter: async (m, id) => ecrire(m, (t) => { for (const i of [].concat(id)) t.objectStore(m).delete(i); }),
    // Remplacement complet dans une seule transaction : si une écriture échoue, rien ne change.
    remplacer: async (lots, kv) => ecrire(MAGASINS, (t) => { for (const m in lots) { const s = t.objectStore(m); s.clear(); for (const o of lots[m]) s.put(o); } for (const k in kv) t.objectStore('kv').put({ k, v: kv[k] }); }),
    fermer: () => b.close(),
  };
}
export const effacer = (nom) => new Promise((ok, non) => { const r = indexedDB.deleteDatabase(nom); r.onsuccess = () => ok(); r.onerror = () => non(r.error); r.onblocked = () => {}; });
