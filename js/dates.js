// Dates locales. Une journée est une clé AAAA-MM-JJ dans le fuseau du téléphone, jamais en UTC.
const p2 = (n) => String(n).padStart(2, '0');
export const cle = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const deCle = (k) => { const [y, m, j] = k.split('-').map(Number); return new Date(y, m - 1, j, 12); }; // midi : à l'abri des changements d'heure
export const plus = (k, n) => { const d = deCle(k); d.setDate(d.getDate() + n); return cle(d); };
export const ecart = (a, b) => Math.round((deCle(b) - deCle(a)) / 864e5);
export const lundi = (k) => { const d = deCle(k); return plus(k, -((d.getDay() + 6) % 7)); };
export const jours = (de, a) => { const r = []; for (let k = de; k <= a; k = plus(k, 1)) r.push(k); return r; };
// Semaine ISO, du lundi au dimanche : « 2026-S02 ». Elle appartient à l'année de son jeudi.
export const semaineIso = (k) => { const j = plus(lundi(k), 3), an = j.slice(0, 4); return `${an}-S${p2(Math.floor(ecart(`${an}-01-01`, j) / 7) + 1)}`; };
// Une clé est une date, pas un instant : on la nomme en UTC, pour que le jour reste juste si le téléphone change de fuseau en voyage.
const f = (o) => new Intl.DateTimeFormat('fr-CA', { ...o, timeZone: 'UTC' }), enUTC = (k) => { const [y, m, j] = k.split('-').map(Number), d = new Date(0); d.setUTCFullYear(y, m - 1, j); d.setUTCHours(12); return d; };
const F = { long: f({ weekday: 'long', day: 'numeric', month: 'long' }), court: f({ day: 'numeric', month: 'short' }), date: f({ day: 'numeric', month: 'long' }), mois: f({ month: 'short' }), jour: f({ weekday: 'short' }), semaine: f({ weekday: 'long' }) };
export const dire = (k, style = 'court') => F[style].format(enUTC(k)).replace(/(^|\s)1(?=\s\p{L})/u, '$11er');
export const relatif = (k, auj = cle()) => { const n = ecart(k, auj); return n === 0 ? "Aujourd’hui" : n === 1 ? 'Hier' : n === -1 ? 'Demain' : dire(k, 'long'); };
export const heure = (t) => { const d = new Date(t); return `${d.getHours()} h ${p2(d.getMinutes())}`; };
export const chrono = (s, h = true) => { const x = Math.max(0, Math.floor(s)); const m = p2(Math.floor(x / 60) % 60), sec = p2(x % 60); return h ? `${p2(Math.floor(x / 3600))}:${m}:${sec}` : `${Math.floor(x / 60)}:${sec}`; };
