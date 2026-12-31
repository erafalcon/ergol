// Mouvement, son et vibration. Une seule boucle d'animation pour toute l'app.
import { S } from './store.js';
const media = matchMedia('(prefers-reduced-motion: reduce)');
export const calme = () => S.reglages?.mouvement === 'reduit' || (S.reglages?.mouvement !== 'complet' && media.matches);

// La même règle pour le CSS : la classe suit le réglage de l'app, sinon celui du téléphone.
export const suivreCalme = () => document.documentElement.classList.toggle('calme', calme()); media.addEventListener?.('change', () => suivreCalme());
const actifs = new Set(); let raf = 0, avant = 0;
function boucle(t) { const dt = Math.min(0.25, (t - avant) / 1000 || 0.016); avant = t; for (const f of [...actifs]) if (f(dt, t) === false) actifs.delete(f); raf = actifs.size ? requestAnimationFrame(boucle) : 0; }
export function chaque(f) { actifs.add(f); if (!raf) { avant = performance.now(); raf = requestAnimationFrame(boucle); } return () => actifs.delete(f); }

// Ressort interruptible : on peut changer la cible en plein vol, la vitesse est conservée.
export const RAIDE = { k: 420, c: 36 }, NET = { k: 210, c: 27 }, AMPLE = { k: 90, c: 17 };
export function ressort(v, maj, r = NET) {
  let cible = v, vit = 0, stop = null;
  const pas = (dt0) => { const dt = Math.min(dt0, 0.032); for (let i = 0; i < 2; i++) { const h = dt / 2; vit += (r.k * (cible - o.v) - r.c * vit) * h; o.v += vit * h; } const e = o.eps; if (Math.abs(cible - o.v) < e && Math.abs(vit) < e * 10) { o.v = cible; vit = 0; stop = null; maj(o.v); return false; } maj(o.v); };
  const o = { v, eps: 0.001, vers(c) { cible = c; o.eps = Math.max(1e-4, Math.abs(c - o.v) * 0.001); if (calme()) { o.v = c; vit = 0; maj(c); return o; } if (!stop) stop = chaque(pas); return o; }, saut(c) { stop?.(); stop = null; cible = o.v = c; vit = 0; maj(c); return o; }, pousse(x) { vit += x; if (!stop) stop = chaque(pas); }, get cible() { return cible; }, fin() { stop?.(); stop = null; } };
  return o;
}
export const sortie = (x) => 1 - Math.pow(1 - x, 4), inout = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function duree(ms, maj, fin) { let t = 0; const stop = chaque((dt) => { t += dt * 1000; const x = borne(t / ms); maj(x); if (x >= 1) { fin?.(); return false; } }); return stop; }

/* ---------- Son : tout est synthétisé, rien n'est enregistré ---------- */
let ctx, sortieAudio;
function audio() { if (!S.reglages?.son) return null; try { if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); const c = ctx.createDynamicsCompressor(); sortieAudio = ctx.createGain(); sortieAudio.gain.value = 0.5; sortieAudio.connect(c); c.connect(ctx.destination); } if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; } }
function note(f, { t = 0, d = 0.12, v = 0.12, type = 'sine', a = 0.004, vers } = {}) { const c = audio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, t0); if (vers) o.frequency.exponentialRampToValueAtTime(vers, t0 + d); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(g); g.connect(sortieAudio); o.start(t0); o.stop(t0 + d + 0.02); }
// Un seul bruit de 4 secondes, préparé d'avance : aucune grande scène n'attend sa fabrication.
let bruit; function preparerBruit(c) { if (bruit) return bruit; bruit = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const x = bruit.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; return bruit; }
export const preparerSon = () => { const c = audio(); if (c) (globalThis.requestIdleCallback || setTimeout)(() => preparerBruit(c)); };
// pic : part de la durée où le souffle est le plus fort. À 0,92, il monte vers un impact.
function souffle({ t = 0, d = 0.6, v = 0.12, de = 200, a = 2400, q = 0.8, pic = 0.35 } = {}) { const c = audio(); if (!c) return; const s = c.createBufferSource(); s.buffer = preparerBruit(c); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; const t0 = c.currentTime + t; f.frequency.setValueAtTime(de, t0); f.frequency.exponentialRampToValueAtTime(a, t0 + d * Math.max(0.7, pic)); const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + d * pic); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); s.connect(f); f.connect(g); g.connect(sortieAudio); s.start(t0, 0, d + 0.02); }
// Famille de sons sur une quinte (ré, la) : le timbre monte avec l'importance du geste.
const SONS = {
  touche: () => note(1175, { d: 0.035, v: 0.045, type: 'triangle' }),
  cran: () => note(1760, { d: 0.018, v: 0.03, type: 'triangle' }),
  valide: () => { note(587, { d: 0.12, v: 0.1 }); note(880, { t: 0.055, d: 0.2, v: 0.1 }); },
  retire: () => note(440, { d: 0.14, v: 0.08, vers: 294 }),
  serie: () => { note(147, { d: 0.2, v: 0.28, vers: 73 }); note(294, { d: 0.09, v: 0.12 }); note(880, { t: 0.03, d: 0.16, v: 0.07 }); },
  // Meilleure série à cette charge : deux notes, jamais l'accord du grand record.
  palier: () => { note(880, { d: 0.16, v: 0.1 }); note(1175, { t: 0.09, d: 0.34, v: 0.1 }); },
  tic: () => note(587, { d: 0.07, v: 0.12 }),
  depart: () => { note(1175, { d: 0.5, v: 0.12 }); souffle({ d: 1.1, v: 0.2, de: 90, a: 900 }); },
  reposFini: () => { note(880, { d: 0.14, v: 0.16 }); note(880, { t: 0.2, d: 0.14, v: 0.16 }); note(1175, { t: 0.4, d: 0.35, v: 0.18 }); },
  bobine: (i = 0) => note(294 * Math.pow(2, i / 10), { d: 0.09, v: 0.05, type: 'triangle' }),
  allumage: () => { souffle({ d: 1, v: 0.12, de: 120, a: 1800 }); note(73, { d: 1, v: 0.18, vers: 147 }); note(587, { t: 0.45, d: 0.8, v: 0.05 }); },
  verrou: () => { note(220, { d: 0.06, v: 0.12, type: 'square' }); note(1760, { t: 0.03, d: 0.05, v: 0.05 }); },
  record: () => { note(98, { d: 0.7, v: 0.35, vers: 49 }); [587, 880, 1175, 1760].forEach((f, i) => note(f, { t: i * 0.055, d: 0.9, v: 0.09 })); },
  // Montée puis impact : deux sons séparés, pour que l'accord tombe à l'image de l'impact.
  charge: (d = 0.62) => { souffle({ d: d * 1.12, v: 0.13, de: 160, a: 3200, q: 1.8, pic: 0.9 }); note(147, { d, v: 0.13, vers: 294, a: d * 0.8 }); },
  acquis: () => { note(98, { d: 0.5, v: 0.32, vers: 49 }); [587, 880, 1175].forEach((f, i) => note(f, { t: i * 0.012, d: 1.1, v: 0.085 })); },
  progres: () => { note(294, { d: 0.18, v: 0.1 }); note(587, { t: 0.02, d: 0.3, v: 0.07 }); },
  montee: (d = 2.6) => { souffle({ d: d * 1.05, v: 0.2, de: 80, a: 4200, q: 1.2, pic: 0.94 }); note(73, { d, v: 0.2, vers: 147, a: d * 0.7 }); },
  complet: () => { note(73, { d: 2.2, v: 0.4, vers: 49 }); [294, 440, 587, 880, 1175, 1760].forEach((f, i) => note(f, { t: i * 0.02, d: 3, v: 0.07 })); },
  niveau: () => { note(110, { d: 0.6, v: 0.34, vers: 55 }); souffle({ d: 0.5, v: 0.16, de: 3800, a: 300, pic: 0.05 }); [440, 587, 880, 1320].forEach((f, i) => note(f, { t: i * 0.016, d: 1.4, v: 0.075 })); },
};
export const son = (n, x) => SONS[n]?.(x);
const VIB = { touche: 6, cran: 3, valide: 14, retire: 10, serie: [18, 30, 28], tic: 10, depart: [40, 40, 120], reposFini: [80, 80, 80, 80, 160], record: [60, 40, 160], palier: [16, 50, 24], progres: 14, niveau: [50, 30, 30, 30, 140], verrou: 12, acquis: [70, 40, 40], complet: [90, 50, 60, 50, 260] };
export const vibre = (n) => { if (S.reglages?.vibration && navigator.vibrate && VIB[n] != null) { try { navigator.vibrate(VIB[n]); } catch { /* bloqué */ } } };
// vivant.js complète la banque de sons et prend la main sur les touches ordinaires : le contact a déjà répondu.
export const atelier = { SONS, VIB, note, souffle, garde: null };
export const retour = (n, x) => { if (atelier.garde?.(n)) return; son(n, x); vibre(n); };
