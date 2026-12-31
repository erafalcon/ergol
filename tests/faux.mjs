// Navigateur minimal pour tester la vraie logique de l'app hors écran : IndexedDB en mémoire, fetch sur le disque, horloge réglable.
import fs from 'node:fs';
const Vrai = Date; let ecart = 0;
export const regler = (iso) => { ecart = +new Vrai(iso) - Vrai.now(); };
globalThis.Date = class extends Vrai { constructor(...a) { a.length ? super(...a) : super(Vrai.now() + ecart); } static now() { return Vrai.now() + ecart; } };
const M = new Map(); globalThis.localStorage = { getItem: (k) => M.get(k) ?? null, setItem: (k, v) => M.set(k, String(v)), removeItem: (k) => M.delete(k) };
globalThis.fetch = async (u) => { const b = fs.readFileSync(new URL(`../${u}`, import.meta.url)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b }; };
// refuser(true) : toute écriture échoue comme sur un téléphone plein. refuser(n) : la n-ième échoue.
let refus = false; export const refuser = (v) => { refus = v; }; const bloque = () => refus === true || (refus > 0 && --refus === 0 && !(refus = false));
// annuler(true) : le navigateur accepte l'écriture, puis annule la transaction à la fin.
let annule = false; export const annuler = (v) => { annule = v; };
const bases = new Map(); export const vider = () => { bases.clear(); M.clear(); };
const req = (v) => { const r = {}; queueMicrotask(() => { r.result = v; r.onsuccess?.(); }); return r; };
globalThis.indexedDB = {
  open(nom, version) {
    const r = {}; queueMicrotask(() => { let b = bases.get(nom); const av = b?.version || 0, neuf = av < version; if (av > version) { r.error = new DOMException('version plus récente', 'VersionError'); r.onerror?.({}); return; } if (!b) bases.set(nom, (b = { version: 0, m: new Map() })); b.version = version;
      r.result = { objectStoreNames: { contains: (x) => b.m.has(x) }, createObjectStore: (x, o) => b.m.set(x, { k: o.keyPath, d: new Map() }), close() {}, transaction: (_, mode) => { const t = {}, W = mode === 'readwrite', copie = W && new Map([...b.m].map(([k, s]) => [k, new Map(s.d)])); let mort = false; t.abort = () => { mort = true; for (const [k, d] of copie) b.m.get(k).d = d; }; if (W && bloque()) t.plein = true; if (W && annule) setTimeout(() => { t.error = new DOMException('annulée', 'AbortError'); t.abort(); t.onabort?.(); }); else setTimeout(() => (mort ? t.onabort?.() : t.oncomplete?.())); t.objectStore = (x) => { const s = b.m.get(x); return { getAll: () => req([...s.d.values()].map((v) => structuredClone(v))), get: (k) => req(structuredClone(s.d.get(k))), put: (v) => { if (t.plein) throw new DOMException('plein', 'QuotaExceededError'); s.d.set(v[s.k], structuredClone(v)); }, delete: (k) => { s.d.delete(k); }, clear: () => s.d.clear() }; }; return t; } };
      r.transaction = { objectStore: (x) => ({ getAll: () => req([...b.m.get(x).d.values()].map((v) => structuredClone(v))), get: (k) => req(structuredClone(b.m.get(x).d.get(k))), put: (v) => { b.m.get(x).d.set(v[b.m.get(x).k], structuredClone(v)); return {}; } }) }; if (neuf) { r.onupgradeneeded?.({ oldVersion: av }); setTimeout(() => r.onsuccess?.(), 5); return; } r.onsuccess?.(); }); return r;
  },
  deleteDatabase(nom) { bases.delete(nom); return req(null); },
};
export const base = (nom) => bases.get(nom);
