// IndexedDB minimal. Deux bases séparées : les vraies données et la démo ne se touchent jamais.
export const BASE = { reel: 'ergol', demo: 'ergol-demo' };
const MAGASINS = ['entrees', 'seances', 'mesures', 'aliments', 'repas', 'semaines', 'jours', 'photos', 'kv'];
const p = (r) => new Promise((ok, non) => { r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); });
// Avant la première ouverture par la version 3, une copie des données telles quelles est posée dans la même transaction : ou tout y est, ou rien n'a changé.
const AVANT_MAJ = 'avantMaj';
function copier(r, le) {
  const t = r.transaction, noms = MAGASINS.filter((m) => m !== 'kv' && m !== 'photos' && r.result.objectStoreNames.contains(m)), o = { le }; if (!t?.objectStore) return; let reste = noms.length + 2;
  const fini = () => { if (--reste || !o.profil) return; for (const [k, v] of [[AVANT_MAJ, o], [`${AVANT_MAJ}Le`, { le }]]) { const q = t.objectStore('kv').put({ k, v }); if (q) q.onerror = (e) => { e.preventDefault(); e.stopPropagation(); }; } }; // téléphone plein : la mise à jour continue sans copie, rien n'est réécrit
  for (const m of noms) { const q = t.objectStore(m).getAll(); q.onsuccess = () => { o[m] = q.result; fini(); }; } for (const k of ['profil', 'reglages']) { const q = t.objectStore('kv').get(k); q.onsuccess = () => { o[k] = q.result?.v; fini(); }; }
}
export async function ouvrir(nom, le = '') {
  const r = indexedDB.open(nom, 3); // 2 : plans de semaine et journées. 3 : photos de repas. Seuls les magasins absents sont créés, rien n'est réécrit
  r.onupgradeneeded = (e) => { const vieux = e?.oldVersion > 0; for (const m of MAGASINS) if (!r.result.objectStoreNames.contains(m)) r.result.createObjectStore(m, { keyPath: m === 'kv' ? 'k' : 'id' }); if (vieux) copier(r, le); };
  // Certains navigateurs ne répondent jamais : au bout de 10 secondes, on le dit au lieu de laisser un écran noir.
  let muet; const b = await Promise.race([p(r), new Promise((_, non) => { muet = setTimeout(() => non(new DOMException('stockage muet', 'TimeoutError')), 1e4); })]).finally(() => clearTimeout(muet));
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
    // Plusieurs magasins d'un coup : un repas et la photo ou l'ancienne ligne qu'il remplace.
    ensemble: async (plus, moins = {}) => ecrire([...new Set([...Object.keys(plus), ...Object.keys(moins)])], (t) => { for (const m in moins) for (const i of moins[m]) t.objectStore(m).delete(i); for (const m in plus) for (const o of plus[m]) t.objectStore(m).put(o); }),
    // Remplacement complet dans une seule transaction : si une écriture échoue, rien ne change.
    // ajouts : les photos d'une sauvegarde s'ajoutent, celles du téléphone restent.
    remplacer: async (lots, kv, photos = []) => ecrire(MAGASINS, (t) => { for (const o of photos) t.objectStore('photos').put(o); for (const m in lots) { const s = t.objectStore(m); s.clear(); for (const o of lots[m]) s.put(o); } for (const k in kv) t.objectStore('kv').put({ k, v: kv[k] }); }),
    fermer: () => b.close(),
  };
}
export const effacer = (nom) => new Promise((ok, non) => { const r = indexedDB.deleteDatabase(nom); r.onsuccess = () => ok(); r.onerror = () => non(r.error); r.onblocked = () => {}; });
