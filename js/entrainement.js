// Règles d'entraînement : fonctions pures, sans écran ni base de données. Paramètres dans data/regles.json.
// Une séance prévue vit dans le relevé de la semaine : { id: lundi, seances: [{ c, d, fac?, saut?, vol? }], sport: [dates], allege?, report? }
import { cle, plus, ecart, lundi, jours, deCle } from './dates.js';

export const LB = 0.45359237;
const versU = (kg, u) => (u === 'lb' ? kg / LB : kg), deU = (v, u) => (u === 'lb' ? v * LB : v);
export const jourSem = (d) => (deCle(d).getDay() + 6) % 7; // 0 = lundi
const bas = (v, p) => Math.floor(v / p + 1e-6) * p, moy = (l) => l.reduce((a, b) => a + b, 0) / l.length, med = (l) => { const s = [...l].sort((a, b) => a - b), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const cote = (P, a) => (P.articulations || []).find((k) => k.split('-')[0] === a);
export const aModule = (P, a) => !!cote(P, a);

/* ---------- Choix du programme ---------- */
export const joursSport = (P) => (P.sport?.jours || []).filter((j) => j >= 0 && j < 7);
export function choisir(P, D) {
  const ns = joursSport(P).length, bonus = P.gym === '4+1', veut = bonus ? 4 : Math.max(2, Math.min(5, +P.gym || 3)), sorte = ns >= 2 ? 'sport' : 'normale', place = D.regles.entrainement.jours_max - ns, ess = (q) => q.semaines[sorte].filter((s) => !s.facultative).length;
  // Au moins un jour de repos complet : on prend le plus gros programme dont les séances essentielles tiennent dans la semaine.
  const L = [...(bonus ? ['programme_4j_flex_sport'] : []), ...[5, 4, 3, 2].filter((n) => n <= veut).map((n) => `programme_${n}j`)].map((id) => D.programmes.find((q) => q.id === id)), p = L.find((q) => ess(q) <= place) || L.at(-1);
  const variante = [aModule(P, 'epaule') && 'epaule', aModule(P, 'genou') && 'genou'].filter(Boolean).join('_') || 'standard'; return { p, variante, sorte, zones: P.zones || [], n: ess(p) };
}
// Plusieurs sports : on cherche la meilleure place de chaque séance. Jamais de jambes la veille si un autre jour existe.
export function placer(seances, sports) {
  const libres = [0, 1, 2, 3, 4, 5, 6].filter((j) => !sports.includes(j)); let mieux = null;
  const cout = (m) => { let c = 0; const J = {}; m.forEach((j, i) => { J[j] = seances[i]; }); m.forEach((j, i) => { const s = seances[i], v = (j + 1) % 7, h = (j + 6) % 7; if (s.jambes) { if (sports.includes(v)) c += 100; if (sports.includes(h)) c += 20; if (J[v]?.jambes) c += 12; } if (i && j < m[i - 1]) c += 3; if (J[v] && J[v].jambes === s.jambes) c += 4; }); return c; };
  const poser = (m) => { if (m.length === seances.length) { const c = cout(m); if (!mieux || c < mieux.c) mieux = { c, m: [...m] }; return; } for (const j of libres) if (!m.includes(j)) { m.push(j); poser(m); m.pop(); } }; poser([]);
  return mieux?.m || [];
}
// Semaine type : jour (0 à 6) de chaque séance. La personne peut fixer un jour (P.calage).
export function semaineType(P, D) {
  const { p, sorte } = choisir(P, D), sp = joursSport(P), S = p.semaines[sorte], cal = P.calage || {}; let place = {};
  if (sp.length >= 2) placer(S, sp).forEach((j, i) => { place[S[i].code] = j; });
  else { const c = sp.length ? p.calendrier_sport : p.calendrier; c.forEach((code, i) => { if (S.some((s) => s.code === code)) place[code] = (i + (sp[0] || 0)) % 7; }); }
  for (const c in cal) if (place[c] != null && !sp.includes(cal[c])) { const autre = Object.keys(place).find((k) => k !== c && place[k] === cal[c]); if (autre) place[autre] = place[c]; place[c] = cal[c]; }
  return S.map((s) => ({ c: s.code, j: place[s.code], fac: !!s.facultative })).filter((s) => s.j != null).sort((a, b) => a.j - b.j);
}
export function planifier(P, l, D, de = l) {
  const sp = joursSport(P).map((j) => plus(l, j)); let S = semaineType(P, D).map((s) => ({ c: s.c, d: plus(l, s.j), ...(s.fac ? { fac: 1 } : {}) }));
  if (de > l) { // Départ en cours de semaine : les premières séances vont sur les places qui restent.
    const ess = S.filter((s) => !s.fac), ordre = [...ess].sort((a, b) => rangCode(D, P, a.c) - rangCode(D, P, b.c)), places = ess.filter((s) => s.d >= de).map((s) => s.d); S = [...places.map((d, i) => ({ c: ordre[i].c, d })), ...S.filter((s) => s.fac && s.d >= de)];
  }
  return { id: l, seances: S, sport: sp.filter((d) => d >= de) };
}
const rangCode = (D, P, c) => { const { p, sorte } = choisir(P, D); return p.semaines[sorte].findIndex((s) => s.code === c); };
export const infoSeance = (P, D, c) => { const { p, sorte } = choisir(P, D); return p.semaines[sorte].find((s) => s.code === c); };
export const codeDe = (s) => s.c || (s.prog ? s.prog.split('_').pop().toUpperCase() : null);

/* ---------- État de la semaine ---------- */
export function etatSemaine(W, seances, auj) {
  if (!W) return []; const fin = plus(W.id, 6), S = seances.filter((s) => s.type === 'muscu' && s.d >= W.id && s.d <= fin), prises = new Set();
  return W.seances.map((s) => { const f = S.find((x) => !prises.has(x.id) && codeDe(x) === s.c); if (f) prises.add(f.id); return { ...s, fait: f || null, etat: f ? 'fait' : s.saut ? 'saut' : s.d < auj ? 'manque' : 'prevu' }; });
}
// Le type du jour pilote la séance ET les glucides. Gym et sport le même jour : sport.
export function typeJour(d, W, seances, fige) {
  if (fige) return fige; const S = seances.filter((s) => s.d === d);
  if (S.some((s) => s.type === 'sport' || (s.type === 'cardio' && s.t1 - s.t0 >= 36e5)) || W?.sport?.includes(d)) return 'sport';
  if (S.some((s) => s.type === 'muscu') || W?.seances.some((s) => s.d === d && !s.saut && (!s.fac || s.oui))) return 'gym'; return 'repos';
}
// Séance manquée : premier jour libre jusqu'à samedi. Dimanche, on ne rattrape rien.
export function rattrapage(W, seances, P, D, auj) {
  if (jourSem(auj) === 6) return null; const E = etatSemaine(W, seances, auj), m = E.find((s) => s.etat === 'manque' && !s.fac); if (!m) return null;
  const pris = new Set([...E.filter((s) => s.etat !== 'manque' && s.etat !== 'saut' && !s.fac).map((s) => s.fait?.d || s.d), ...seances.filter((s) => s.type === 'muscu').map((s) => s.d)]), jambes = infoSeance(P, D, m.c)?.jambes;
  const libres = jours(auj, plus(W.id, 5)).filter((d) => !pris.has(d) && !W.sport.includes(d)); if (!libres.length) return { c: m.c, d: null };
  const mal = (d) => jambes && W.sport.includes(plus(d, 1)), d = libres.find((x) => !mal(x)) || libres[0], hier = plus(d, -1);
  // Jambes hier, jambes aujourd'hui, sport demain : trois jours de suite. Mieux vaut laisser faire.
  const suite = mal(d) && (seances.some((s) => s.type === 'muscu' && s.d === hier && infoSeance(P, D, codeDe(s))?.jambes) || E.some((s) => s.d === hier && s.etat === 'prevu' && infoSeance(P, D, s.c)?.jambes)); return { c: m.c, d, prudent: mal(d), ...(suite ? { suite: true } : {}) };
}
export const conseilDeplacement = (W, P, D, c, d, seances = []) => { const j = infoSeance(P, D, c)?.jambes; if (W.sport.includes(d)) return 'sport'; if (j && W.sport.includes(plus(d, 1))) return 'veille'; if (W.seances.some((s) => s.c !== c && s.d === d && !s.saut && !s.fac) || seances.some((s) => s.type === 'muscu' && s.d === d)) return 'pris'; return null; };

/* ---------- Absence, reprise, allègement ---------- */
const datesGym = (seances, auj) => [...new Set(seances.filter((s) => s.type === 'muscu' && s.d <= auj).map((s) => s.d))].sort();
export function absence(seances, auj, R) {
  const L = datesGym(seances.filter((s) => s.d < auj), auj); if (!L.length) return null; const A = R.absence, g = ecart(L.at(-1), auj);
  const niv = (n) => (n >= A.recalibrer ? 'recalibrer' : n >= 28 ? 'long' : n >= 14 ? 'moyen' : n >= 7 ? 'court' : null), n0 = niv(g); if (n0) return { niveau: n0, jours: g, avant: L.at(-1), depuis: auj, semaine: 0 };
  for (let i = L.length - 1; i > 0; i--) { const n = niv(ecart(L[i - 1], L[i])), k = ecart(L[i], auj); if (k >= 14) break; if ((n === 'moyen' && k < A.moyen.jours) || (n === 'long' && k < A.long.jours) || n === 'recalibrer') return { niveau: n, jours: ecart(L[i - 1], L[i]), avant: L[i - 1], depuis: L[i], semaine: Math.floor(k / 7) }; }
  return null;
}
// Numéro de semaine du programme : repart à 1 après une très longue absence.
export function numeroSemaine(P, seances, auj, R) {
  let de = P.depuis || auj; const L = datesGym(seances, auj); for (let i = 1; i < L.length; i++) if (L[i - 1] >= de && ecart(L[i - 1], L[i]) >= R.absence.recalibrer) de = L[i]; if (L.length && ecart(L.at(-1), auj) >= R.absence.recalibrer) de = auj; return Math.max(1, Math.floor(ecart(lundi(de), lundi(auj)) / 7) + 1);
}
// Semaines d'affilée avec au moins une séance, depuis le dernier allègement. Une semaine vide remet le compte à zéro.
export function semainesDeSuite(seances, semaines, l) {
  let n = 0; for (let k = plus(l, -7); n < 60; k = plus(k, -7)) { if (semaines.find((w) => w.id === k)?.allege || !seances.some((s) => s.type === 'muscu' && s.d >= k && s.d <= plus(k, 6))) break; n++; } return n;
}
export const debutant = (P, n) => ['debutant', 'retour'].includes(P.experience || 'debutant') && n <= 12;
export function allegementDu(P, seances, semaines, l, R) { const n = semainesDeSuite(seances, semaines, l), num = numeroSemaine(P, seances, l, R); return !debutant(P, num) && n >= R.allegement.semaines; }
export function prochainAllegement(P, seances, semaines, auj, R) { const l = lundi(auj), n = semainesDeSuite(seances, semaines, l), k = numeroSemaine(P, seances, l, R); return plus(l, 7 * Math.max(debutant(P, k) ? 13 - k : 1, R.allegement.semaines - n)); }

/* ---------- Force ---------- */
// Epley, 10 répétitions au plus, réserve comprise. Réserve non notée : on suppose la cible de l'exercice.
export const rirDe = (f) => f?.rir ?? f?.cible ?? 2;
export const force = (s, rir = 2) => { const n = s.r + rir; return s.kg <= 0 || s.r < 1 || n > 10 || rir > 3 ? 0 : n === 1 ? s.kg : s.kg * (1 + n / 30); };
// Pour une TENDANCE, jamais affichée comme un maximum, on accepte 15 répétitions : l'erreur est la même des deux côtés de la comparaison.
export const indice = (s, rir = 2) => (s.kg > 0 && s.r > 0 && s.r + Math.min(rir, 3) <= 15 ? s.kg * (1 + (s.r + Math.min(rir, 3)) / 30) : 0);
export const forceExo = (f) => Math.max(0, ...f.s.map((s) => indice(s, rirDe(f))));
const legere = (s) => s.allege || s.reprise || s.legere;
const suiteExo = (seances, x) => seances.filter((s) => s.type === 'muscu').flatMap((s) => (s.exos || []).filter((f) => f.x === x && f.s.length).map((f) => ({ s, f, d: s.d, t: s.t0 }))).sort((a, b) => a.t - b.t);
// Médiane des 3 dernières estimations, comparée à celle d'il y a 28 jours. Il faut deux exercices au moins.
export function tendanceForce(seances, exo, auj, fen = 28) {
  const r = {}, ids = new Set(seances.flatMap((s) => (s.exos || []).map((f) => f.x)));
  for (const x of ids) { if (!exo[x]?.un_rm_estime_utile) continue; const v = suiteExo(seances, x).filter((q) => q.d <= auj && !legere(q.s)).map((q) => ({ d: q.d, v: forceExo(q.f) })).filter((q) => q.v > 0), A = v.filter((q) => ecart(q.d, auj) < fen).slice(-3), B = v.filter((q) => ecart(q.d, auj) >= fen && ecart(q.d, auj) < 2 * fen).slice(-3); if (A.length && B.length) r[x] = med(A.map((q) => q.v)) / med(B.map((q) => q.v)) - 1; }
  const l = Object.values(r); return l.length ? { v: moy(l), n: l.length, hausse: l.filter((q) => q >= 0.025).length, exos: r } : null;
}
// Exercice en baisse : deux séances de suite moins bonnes que la précédente, à charge égale ou plus basse.
export function exosEnBaisse(seances, auj, exo) {
  const l = [], ids = new Set(seances.filter((s) => ecart(s.d, auj) < 28).flatMap((s) => (s.exos || []).map((f) => f.x))), perf = (f) => { const q = poidsTravail(f.s); return { kg: q.kg, r: moy(q.l.map((s) => s.r)) }; }, pire = (a, b) => a.kg <= b.kg + 0.01 && a.r < b.r - 0.6;
  for (const x of ids) { if (exo && exo[x]?.increment?.mode === 'assistance') continue; const v = suiteExo(seances, x).filter((q) => q.d <= auj && !legere(q.s) && ecart(q.d, auj) < 28).slice(-3); if (v.length < 3 || ecart(v[2].d, auj) > 10) continue; const [a, b, c] = v.map((q) => perf(q.f)); if (pire(b, a) && (pire(c, b) || pire(c, a))) l.push(x); }
  return l;
}
export const etatMoyen = (jrs, auj, n = 7) => { const v = jrs.filter((j) => j.forme && ecart(j.id, auj) >= 0 && ecart(j.id, auj) < n).map((j) => j.forme); return v.length >= 3 ? moy(v) : null; };
// Trois exercices en baisse ne comptent pas si la force monte dans l'ensemble : ce serait du bruit.
export function fatigue(seances, jrs, auj, exo) { const b = exosEnBaisse(seances, auj, exo), f = etatMoyen(jrs, auj), t = b.length && exo ? tendanceForce(seances, exo, auj) : null; return { baisse: b, forme: f, oui: (b.length >= 3 && !(t && t.v >= 0.025)) || (f != null && f <= 2) }; }

/* ---------- Progression ---------- */
export const poidsTravail = (s) => { const n = {}; for (const q of s) n[q.kg] = (n[q.kg] || 0) + 1; const kg = +Object.keys(n).sort((a, b) => n[b] - n[a] || b - a)[0]; return { kg, l: s.filter((q) => Math.abs(q.kg - kg) < 1e-6) }; };
export function seuilReps({ charge, pas, min, max, rir }, plusMax = 6) { return Math.min(max + plusMax, Math.max(max, Math.ceil((30 + rir + min) * (1 + pas / charge) - 30 - rir - 1e-9))); }
export function pasDe(x, u, perso) { return perso?.[x.id] || Math.abs(x.increment?.[u] || 0) || (u === 'lb' ? 5 : 2.5); }
// Un cran plus facile : au moins un pas et environ 15 % de moins. Avec une machine d'assistance, plus facile veut dire plus d'aide.
export const poidsMoins = (kg, x, u, perso) => { const p = pasDe(x, u, perso), v = versU(kg, u); if (x.increment?.mode === 'assistance') return deU(v + p, u); return v <= 0 ? kg : deU(Math.max(p, Math.min(v - p, bas(v * 0.85, p))), u); };

/* ---------- Douleur : l'exercice touché, puis la fois suivante ---------- */
export const forte = (d) => d.n >= 3 || !!d.signal;
export const JAMBES = ['quadriceps', 'ischios', 'fessiers', 'adducteurs', 'mollets'];
// Exercice en cause : pendant le repos, celui de la dernière série. Sinon, celui qui est à l'écran.
export function exoTouche(a) { if (!a.reposFin) return a.i; let i = a.i, t = -1; a.exos.forEach((f, k) => f.s.forEach((s) => { if (s.t > t) { t = s.t; i = k; } })); return i; }
// Dernière séance où l'exercice a fait mal, si rien ne s'est bien passé depuis. ecarte : 5 ou plus, ou articulation instable, sans séance indolore de la même région depuis.
export function douleurExo(x, seances, exo) {
  const L = seances.filter((s) => s.type === 'muscu' && ((s.exos || []).some((f) => f.x === x && f.s.length) || (s.douleur || []).some((d) => d.x === x && forte(d)))).sort((a, b) => a.t0 - b.t0), der = L.at(-1); if (!der) return null;
  const E = (der.douleur || []).filter((d) => d.x === x && forte(d)).sort((a, b) => !!b.signal - !!a.signal || b.n - a.n); if (!E.length) return null; const d = E[0], n = Math.max(...E.map((q) => q.n)), grave = n >= 5 || !!d.signal, r = exo[x]?.region;
  const bien = seances.some((s) => s.type === 'muscu' && s.t0 > der.t0 && s.lendemain !== 'pire' && (s.exos || []).some((f) => f.s.length && !f.ech && exo[f.x]?.region === r) && !(s.douleur || []).some((q) => q.a === d.a && forte(q)));
  return { s: der, a: d.a, n, signal: d.signal || null, t: d.t, pire: der.lendemain === 'pire', ecarte: grave && !bien };
}
// Charge après une douleur : un cran plus facile, sauf si la personne l'avait déjà baissée pendant la séance. « Pire » le lendemain : encore un cran.
function chargeApres(mal, der, x, u, perso) {
  const f = (mal.s.exos || []).find((q) => q.x === x.id && q.s.length) || der.f, kg = poidsTravail(f.s).kg, moins = (k) => poidsMoins(k, x, u, perso), avant = f.s.filter((q) => q.t <= mal.t).at(-1), fin = f.s.at(-1).kg, dejaMoins = mal.t && avant && (x.increment?.mode === 'assistance' ? fin > avant.kg + 0.01 : fin < avant.kg - 0.01);
  const k = dejaMoins ? fin : moins(kg); return mal.pire ? moins(k) : k;
}

/* ---------- Arrêts : un signe d'urgence met une région en pause, et seule la personne la relance ---------- */
export const touche = (X, k) => k === 'general' || !!X.zones_sollicitees?.includes(k) || (k === 'genou' && (X.region === 'bas' || X.muscles_principaux.some((m) => JAMBES.includes(m)))) || (k === 'epaule' && X.region === 'haut');
export const arrets = (P) => Object.keys(P.arrets || {});
export const enPause = (X, P) => arrets(P).find((k) => touche(X, k)) || null;
export const GENERAL = ['arret', 'commotion', 'rhabdo'];
// Ce qu'une séance ou un sport met en pause : { genou: { d, a, signal, id } }
// Moins de 24 heures : reprendre ne doit pas être l'action mise de l'avant.
export const arretRecent = (a, seances) => { const s = seances.find((q) => q.id === a.id); return s ? Date.now() - s.t1 < 864e5 : a.d >= cle(); };
export function nouveauxArrets(s) { const r = {}; for (const q of s.douleur || []) if (q.signal === 'urgence') r[q.a.split('-')[0]] = { d: s.d, a: q.a, signal: 'urgence', id: s.id }; for (const g of [s.signal, ...(s.douleur || []).map((q) => q.signal)]) if (GENERAL.includes(g)) r.general = { d: s.d, signal: g, id: s.id }; return r; }
// Une séance à qui il reste moins de trois exercices est retirée de la semaine, sans pénalité. Elle revient quand la pause est levée.
export function marquerArrets(W, P, D, seances, auj) {
  for (const s of etatSemaine(W, seances, auj)) { const q = W.seances.find((y) => y.c === s.c); if (s.fait || s.d < auj || (q.saut && !q.arret)) continue; const vide = arrets(P).length && (prescrire(P, D, s.c, { num: 99 })?.exos.filter((o) => !o.ech).length ?? 0) < 3; if (vide) { q.saut = 'douleur'; q.arret = 1; } else if (q.arret) { delete q.saut; delete q.arret; } } return W;
}

// q : { a, b, rir, n, sec }. Retourne la charge (en kg), la cible de répétitions et la raison.
export function progression(x, q, seances, { u = 'lb', pasPerso, R, abs, bloque, mal } = {}) {
  const mode = x.increment?.mode, H = suiteExo(seances, x.id).filter((h) => !legere(h.s)), T = suiteExo(seances, x.id), der = H.at(-1) || T.at(-1); if (!der) return { kg: null, r: q.a, ton: 'depart', regle: 'charge_depart' };
  const pas = pasDe(x, u, pasPerso), f = der.f, w = poidsTravail(f.s), rir = rirDe(f), a0 = f.a ?? q.a, rec = abs && der.d <= abs.avant ? abs : null;
  const ch = versU(w.kg, u), arr = (v) => { const k = bas(v, pas); return deU(k < ch * 0.75 ? ch : k, u); }; // petit haltère : si le pas du gym retire plus du quart, on garde la charge
  if (rec?.niveau === 'recalibrer') return { kg: null, r: q.a, ton: 'depart', regle: 'absence_8_sem' };
  if (mal) { const k = mode === 'charge' || mode === 'assistance' ? chargeApres(mal, der, x, u, pasPerso) : w.kg, c = rec && mode === 'charge' && R?.absence[rec.niveau]?.charge; return { kg: c ? Math.min(k, arr(ch * c)) : k, r: q.a, ton: 'douleur', regle: 'douleur' }; }
  const base = (o) => { if (rec && (mode === 'charge') && R?.absence[rec.niveau]?.charge) return { kg: arr(ch * R.absence[rec.niveau].charge), r: q.a, ton: 'reprise', regle: rec.niveau === 'moyen' ? 'absence_2_sem' : 'absence_4_sem' }; return o; };
  const assez = w.l.length >= Math.min(f.n || 2, 2) && f.s.length >= (f.n || 2), rs = w.l.map((s) => s.r), mn = Math.min(...rs);
  if (mode === 'secondes' || mode === 'repetitions') { if (assez && mn >= q.b && !bloque) return { kg: w.kg, r: q.b, ton: 'maitrise', regle: 'progression_sans_charge' }; return { kg: w.kg, r: Math.min(q.b, Math.max(q.a, mn + (bloque ? 0 : mode === 'secondes' ? 5 : 1))), ton: 'garde', regle: 'ajout_repetition' }; }
  const rate = (h) => { const k = poidsTravail(h.f.s); return h.f.s.filter((s) => s.r < (h.f.a ?? q.a)).length >= h.f.s.length / 2 && !h.s.excuse ? k.kg : null; }, k1 = rate(der);
  if (k1 != null) { const av = H.at(-2), k2 = av && rate(av); if (k2 != null && Math.abs(k2 - k1) < 0.01 && mode === 'charge') return base({ kg: deU(Math.max(0, Math.min(ch - pas, bas(ch * R.progression.baisse, pas))), u), r: q.a, ton: 'baisse', regle: 'seance_ratee' }); return base({ kg: w.kg, r: q.a, ton: 'garde', regle: 'seance_ratee' }); }
  const s = mode === 'charge' && ch > 0 ? seuilReps({ charge: ch, pas, min: q.a, max: q.b, rir: q.rir }, R?.progression.reps_plus_max) : q.b;
  if (assez && mn >= s && rir >= (f.cible ?? q.rir) - 1 && !bloque) return base(mode === 'assistance' ? { kg: deU(Math.max(0, ch - pas), u), r: q.a, ton: 'monte', regle: 'double_progression' } : { kg: deU(Math.round((ch + pas) / pas) * pas, u), r: q.a, ton: 'monte', regle: 'double_progression' });
  return base({ kg: w.kg, r: Math.min(s, Math.max(q.a, mn < a0 ? q.a : mn + (bloque ? 0 : 1))), seuil: s, ton: 'garde', regle: 'ajout_repetition' });
}
// Séries d'approche : 40, 60 et 80 % de la charge, arrondies au pas inférieur. Elles ne comptent pas dans le volume.
export function approches(kg, x, rang, { u = 'lb', pasPerso, R }) { if (!(kg > 0) || x.increment?.mode !== 'charge') return []; const p = pasDe(x, u, pasPerso), l = rang === 0 ? R.approches : rang < 3 ? R.approches.slice(1) : []; return l.map((q) => ({ kg: deU(Math.max(p, bas(versU(kg, u) * q.pct, p)), u), r: q.reps })).filter((q, i, t) => q.kg < kg && (!i || q.kg > t[i - 1].kg)); }

/* ---------- Équipement et substitutions ---------- */
export const permis = (x, P, D) => D.ensembles[P.equipement || 'gym_de_base'].includes(x.equipement);
const niveau = (x, a) => x.prudence?.[a]?.niveau;
// Palier en cours, de 1 à 3. Rien si l'exercice est débloqué ou au repos.
export const palierDe = (P, x) => { const q = P.debloques?.[x]; return aModule(P, 'epaule') && q?.palier >= 1 && q.palier <= 3 ? q.palier : null; };
export const aEviter = (x, P) => aModule(P, 'epaule') && niveau(x, 'epaule') === 'remplacer_par_defaut' && !P.debloques?.[x.id]?.palier;
export function substituer(id, P, D, pris = new Set(), { sauf, refus } = {}) {
  const ok = (y) => y && !pris.has(y.id) && permis(y, P, D) && !aEviter(y, P) && !enPause(y, P) && !(sauf && (y.id === id || y.zones_sollicitees?.includes(sauf))) && !refus?.(y), x = D.exo[id]; if (!sauf && !refus && permis(x, P, D) && !enPause(x, P)) return id; const vus = new Set([id]), file = [...x.substituts];
  while (file.length) { const i = file.shift(); if (vus.has(i)) continue; vus.add(i); const y = D.exo[i]; if (ok(y) && y.muscles_principaux.some((m) => x.muscles_principaux.includes(m))) return i; if (vus.size < 30 && y) file.push(...y.substituts.filter((s) => D.exo[s].muscles_principaux.some((m) => x.muscles_principaux.includes(m)))); }
  const proche = (y) => y.muscles_principaux.filter((k) => x.muscles_secondaires.includes(k)).length;
  // Rien parmi les substituts : même muscle principal, puis même muscle travaillé en appui dans la même région.
  const m = x.muscles_principaux; return (D.exercices.find((y) => ok(y) && y.muscles_principaux.some((k) => m.includes(k))) || D.exercices.filter((y) => ok(y) && y.region === x.region && /^(poussee|tirage|squat|fente|charniere)/.test(y.mouvement) && y.muscles_secondaires.some((k) => m.includes(k))).sort((a, b) => proche(b) - proche(a))[0])?.id || null;
}

/* ---------- Une séance prête à lancer ---------- */
export const RAISON = { debut: 'depart_debutant', court: 'absence_1_sem', moyen: 'absence_2_sem', long: 'absence_4_sem', allege: 'allegement', forme: 'etat_du_jour', maladie: 'maladie', lendemain: 'sport_lendemain', veille: 'sport_veille', depistage: 'depistage_oui', retour_arret: 'retour_arret' };
// Textes propres à l'app, ajoutés à ceux des experts au chargement.
export const MESSAGES = { retour_arret: 'Première séance depuis l’arrêt : moitié moins de séries, et facile.' };
export const partMontee = (n, R) => (n >= R.montee.total ? 1 : n >= R.montee.moitie ? 0.5 : 0);
function lignes(P, D, code, num) {
  const { p, variante, sorte, zones } = choisir(P, D), s = p.semaines[sorte].find((q) => q.code === code); if (!s) return null;
  const col = (r) => ({ x: r[0], n: r[1], a: r[2], b: r[3], sec: !!r[4], rir: r[5], repos: r[6], prio: r[7], ech: !!r[8], orig: r[9] || null }); let L = D.listes[s.exercices[variante]].map(col);
  const aj = s.ajouts[/epaule/.test(variante) ? 'avec_epaule' : 'sans_epaule'], part = P.zonesPause ? 0 : partMontee(num, D.regles.entrainement), plusZ = aj.plus.filter((q) => zones.includes(q.zone));
  if (part && plusZ.length) { L = L.filter((q) => !aj.moins.includes(q.x)); for (const q of plusZ) { const n = Math.ceil(q.plus * part), e = L.find((y) => y.x === q.rang[0]); if (e) { e.n += n; e.zone = q.zone; } else { const i = L.findIndex((y) => y.x === q.apres), o = { ...col(q.rang), n, zone: q.zone }; L.splice(i < 0 ? L.length : i + 1, 0, o); } } }
  for (const m in P.extra || {}) { const e = L.filter((q) => !q.ech && D.exo[q.x].muscles_principaux.includes(m)); if (e.length) e[0].n += 1; }
  return { s, L };
}
// ctx : { num, auj, seances, jours, W, u, pas, forme, courte, prudent }
export function prescrire(P, D, code, ctx) {
  const R = D.regles.entrainement, num = ctx.num ?? 99, r0 = lignes(P, D, code, num); if (!r0) return null; const { s, L } = r0, H = ctx.seances || [], auj = ctx.auj, u = ctx.u || 'lb';
  const M = [], abs = ctx.abs !== undefined ? ctx.abs : auj ? absence(H, auj, R) : null, W = ctx.W;
  if (['debutant', 'retour'].includes(P.experience || 'debutant') && num <= R.debut.semaines) M.push({ id: 'debut', moins: 1, rir: R.debut.rir });
  if (abs && abs.niveau !== 'recalibrer') { const A = R.absence[abs.niveau]; M.push({ id: abs.niveau, f: Array.isArray(A.series) ? A.series[Math.min(1, abs.semaine)] : A.series || 1, rir: A.rir || 0 }); }
  if (W?.allege) M.push({ id: 'allege', f: R.allegement.series, rir: R.allegement.rir, charge: R.allegement.charge });
  if (ctx.forme && ctx.forme <= R.forme.seuil) M.push({ id: 'forme', f: R.forme.series, rir: R.forme.rir });
  if (auj) { const mal = (ctx.jours || []).filter((j) => j.malade && ecart(j.id, auj) <= 14 && j.id < auj).map((j) => j.id).sort().at(-1); if (mal && !H.some((q) => q.type === 'muscu' && q.d > mal && q.d < auj)) M.push({ id: 'maladie', f: R.maladie.series, rir: R.maladie.rir }); }
  const sportLe = (d) => W?.sport?.includes(d) || H.some((q) => q.type === 'sport' && q.d === d && (q.rpe ?? 7) >= 7), veilleSport = auj && (sportLe(plus(auj, -1)) || (jourSem(auj) === 0 && joursSport(P).includes(6) && (P.depuis || '') < auj));
  if (veilleSport && s.jambes) M.push({ id: 'lendemain', f: R.lendemain_sport.series, rir: R.lendemain_sport.rir, bas: 1 });
  if ((ctx.prudent || (auj && sportLe(plus(auj, 1)))) && s.jambes) M.push({ id: 'veille', f: R.lendemain_sport.series, rir: R.lendemain_sport.rir, bas: 1 });
  const facile = (P.sante || []).includes('coeur') && !P.chargesNormales; if (facile) M.push({ id: 'depistage', rir: 2 });
  // Une région qui revient d'un arrêt : une première séance facile.
  const revient = auj ? Object.entries(P.levees || {}).filter(([k, d]) => ecart(d, auj) < 60 && !H.some((q) => q.type === 'muscu' && q.d >= d && (q.exos || []).some((f) => f.s.length && !f.ech && D.exo[f.x] && touche(D.exo[f.x], k)))).map(([k]) => k) : [], sur = (X) => revient.some((k) => touche(X, k)); if (revient.length) M.push({ id: 'retour_arret', f: R.maladie.series, rir: R.maladie.rir, sur });
  // Une seule réduction de séries : la plus forte. Les réserves ne s'additionnent pas : la plus grande.
  const pris = new Set(L.map((q) => q.x)), exos = [], retires = [], sportIntense2 = auj && sportLe(plus(auj, 2)); let gros = 0;
  for (const q of L) {
    // Choix de la personne, sinon l'exercice débloqué, sinon celui du programme. Un exercice encore à débloquer ne passe jamais par ici.
    const voulu = [P.remplace?.[q.x], q.orig && P.debloques?.[q.orig]?.palier && (P.remplace?.[q.orig] || q.orig)].find((i) => i && D.exo[i] && !aEviter(D.exo[i], P)); let x = voulu || q.x, mal = null;
    const autres = new Set([...pris].filter((i) => i !== q.x && permis(D.exo[i], P, D))); if (enPause(D.exo[x], P)) { x = substituer(x, P, D, autres); if (x) retires.push(q.x); else { retires.push(q.x); continue; } } else { x = substituer(x, P, D, autres); if (!x) continue; }
    // Douleur de 5 ou plus la dernière fois : un remplaçant qui épargne l'articulation, sinon un autre exercice du même muscle, plus facile.
    const m0 = H.length && !palierDe(P, x) ? douleurExo(x, H, D.exo) : null; if (m0?.ecarte) { const zone = D.regles.articulations.find((k) => k.id === m0.a.split('-')[0])?.zone, plein = new Set([...autres, ...exos.map((o) => o.x)]), refus = (y) => y.id === x || !!douleurExo(y.id, H, D.exo)?.ecarte, y = substituer(x, P, D, plein, { sauf: zone || '-', refus }) || substituer(x, P, D, plein, { refus }); if (y) mal = { pour: x, n: m0.n, a: m0.a, dur: !!D.exo[y].zones_sollicitees?.includes(zone) }; x = y || x; }
    if (x === 'ischios_nordique' && sportIntense2) x = substituer('flexion_jambes_assis', P, D) || x; const X = D.exo[x], deja = exos.find((o) => o.x === x);
    let n = q.n, rir = q.rir, fk = 1; const l = M.filter((m) => (!m.bas || X.region === 'bas') && (!m.sur || m.sur(X))), n0 = n, douleur = palierDe(P, x) ? null : douleurExo(x, H, D.exo);
    if (!q.ech) { const nb = [n, ...l.filter((m) => m.f).map((m) => Math.max(1, Math.round(q.n * m.f))), ...l.filter((m) => m.moins).map((m) => Math.max(1, q.n - m.moins))]; n = Math.min(...nb); rir = q.rir + Math.max(0, ...l.map((m) => m.rir || 0)); fk = Math.min(1, ...l.map((m) => m.charge || 1)); }
    if (mal?.dur) rir += 2;
    if (deja && !q.ech) { deja.n = Math.min(5, deja.n + n); continue; }
    const pl = plageDe(q, X), pg = progression(X, { ...q, ...pl }, H, { u, pasPerso: ctx.pas, R, abs, mal: douleur, bloque: facile || W?.allege || mal?.dur || (revient.length && sur(X)) }), o = { x, n, ...pl, rir, repos: q.repos, prio: q.prio, ech: q.ech, zone: q.zone || null, base: q.x, n0, rir0: q.rir, kg: pg.kg, r: pg.r, ton: pg.ton, regle: pg.regle, seuil: pg.seuil || null };
    if (mal) o.pour = { x: mal.pour, n: mal.n, a: mal.a }; habiller(o, P, D, H, { u, pas: ctx.pas });
    if (fk < 1 && o.kg) { const k = bas(versU(o.kg, u) * fk, pasDe(X, u, ctx.pas)); if (k >= versU(o.kg, u) * 0.75) o.kg = deU(k, u); o.ton = 'allege'; o.regle = 'allegement'; }
    if (!q.ech && q.repos >= 150) o.app = approches(o.kg, X, gros++, { u, pasPerso: ctx.pas, R }); exos.push(o);
  }
  const limite = ctx.courte || P.dureeMax; if (limite) { for (const pr of [3, 2]) while (duree(exos, D) > limite) { const i = exos.findLastIndex((q) => q.prio === pr && !q.ech); if (i < 0) break; exos.splice(i, 1); } if (duree(exos, D) > limite) for (const q of exos) if (!q.ech) q.n = Math.max(1, q.n - 1); }
  const raisons = M.filter((m) => (m.f && m.f < 1) || m.moins || m.rir || m.charge); return { code, nom: s.nom, jambes: s.jambes, fac: !!s.facultative, exos, raisons: raisons.map((m) => RAISON[m.id]), reduite: M.some((m) => (m.f && m.f < 1) || m.moins) || !!ctx.courte, duree: duree(exos, D), legere: M.some((m) => ['forme', 'maladie', 'veille', 'lendemain'].includes(m.id)), reprise: M.some((m) => ['moyen', 'long'].includes(m.id)), allege: !!W?.allege, retires, pause: arrets(P).filter((k) => retires.some((x) => touche(D.exo[x], k))) };
}
export const enSec = (x) => x.increment?.mode === 'secondes';
// Répétitions ou secondes : la plage suit l'exercice choisi, pas celui qu'il remplace.
const plageDe = (q, X) => { const sec = enSec(X), m = sec === !!q.sec; return { sec, a: m ? q.a : sec ? 20 : 8, b: m ? q.b : sec ? 40 : 12 }; };
// Palier de déblocage, consigne d'articulation et côté à commencer : les mêmes pour un exercice prévu, remplacé ou ajouté.
function habiller(o, P, D, H, { u, pas }) {
  const X = D.exo[o.x], R = D.regles.entrainement, p = palierDe(P, o.x), pal = p && R.deblocage.paliers[p - 1];
  if (pal) { const h = suiteExo(H, o.x).at(-1), ref = P.debloques[o.x].ref || (h ? poidsTravail(h.f.s).kg : null); if (pal.series) o.n = Math.min(o.n, pal.series); Object.assign(o, { rir: Math.max(o.rir, pal.rir), palier: p, palierNom: pal.nom, ton: 'palier', regle: 'deblocage', r: o.a, seuil: null }); if (ref) o.kg = deU(bas(versU(ref, u) * pal.charge, pasDe(X, u, pas)), u); }
  for (const a of ['epaule', 'genou']) if (aModule(P, a) && X.prudence?.[a]) o.variante = X.prudence[a].variante;
  const c = X.unilateral && (cote(P, 'genou') && X.region === 'bas' ? cote(P, 'genou') : cote(P, 'epaule') && X.region === 'haut' ? cote(P, 'epaule') : null); if (c) o.cote = c.endsWith('-d') ? 'droit' : 'gauche'; return o;
}
// Un autre exercice dans la même place : charge, palier, consigne et côté sont recalculés.
export function adapter(P, D, q, x, { seances = [], u = 'lb', pas }) {
  const X = D.exo[x], R = D.regles.entrainement, pl = plageDe(q, X), rir = q.palier ? q.rir0 ?? 2 : q.rir ?? 2, g = progression(X, { ...q, ...pl, rir }, seances, { u, pasPerso: pas, R, abs: null, mal: douleurExo(x, seances, D.exo) });
  const { palier, palierNom, variante, cote: c, pour, app, ...r } = q; return habiller({ ...r, x, ...pl, n: q.palier ? q.n0 ?? q.n : q.n, rir, kg: g.kg, r: g.r, ton: g.ton, regle: g.regle, seuil: g.seuil || null, app: [] }, P, D, seances, { u, pas });
}
export function duree(exos, D) { const m = D.duree; let s = m.echauffement_general_s, g = 0; for (const q of exos) { s += q.n * (D.exo[q.x].unilateral ? m.serie_unilaterale_s : m.serie_s) + Math.max(0, q.n - 1) * q.repos + m.transition_s; if (!q.ech && q.repos >= 150 && g < m.max_mouvements_avec_approche) { s += m.approche_par_mouvement_principal_s; g++; } } return Math.round(s / 300) * 5; }

/* ---------- Volume par muscle et doses ---------- */
export function volumeExos(exos, exo, V = {}) { for (const q of exos) { if (q.ech) continue; const x = exo[q.x]; for (const m of x.muscles_principaux) V[m] = (V[m] || 0) + q.n; for (const m of x.muscles_secondaires || []) V[m] = (V[m] || 0) + q.n * 0.5; } return V; }
// Volume prévu : les séances essentielles seulement. La séance facultative et les séances retirées pour douleur ou maladie n'y sont pas.
export function volumePrevu(P, D, W, ctx) { const V = {}, abs = ctx.auj ? absence(ctx.seances || [], ctx.auj, D.regles.entrainement) : null; for (const s of W?.seances || []) { if (s.fac || s.saut === 'douleur' || s.saut === 'maladie') continue; const v = s.vol || volumeExos(prescrire(P, D, s.c, { ...ctx, W, auj: s.d, abs, forme: null })?.exos || [], D.exo); for (const m in v) V[m] = (V[m] || 0) + v[m]; } return V; }
export const plafonner = (V, R) => Object.entries(V).filter(([, v]) => v > R.plafond_semaine).map(([m]) => m);

/* ---------- Déblocage : un exercice à la fois, trois paliers ---------- */
export const enDeblocage = (P) => Object.entries(P.debloques || {}).find(([, q]) => q.palier >= 1 && q.palier <= 3)?.[0] || null;
export function candidats(P, D, auj = '') { const { p, sorte, variante } = choisir(P, D), r = new Set(); if (!/epaule/.test(variante)) return []; for (const s of p.semaines[sorte]) for (const q of D.listes[s.exercices[variante]]) if (q[9] && permis(D.exo[q[9]], P, D) && !P.debloques?.[q[9]]?.palier && !(P.debloques?.[q[9]]?.pause > auj)) r.add(q[9]); return [...r]; }
// Un seul recul par événement. Sous le palier 1, l'exercice se repose deux semaines et son remplaçant revient.
const recul = (q, d, R) => { const p = q.palier - 1; return { ...q, palier: p, ok: 0, ...(p < 1 ? { pause: plus(d, R.deblocage.pause_jours) } : {}) }; };
export const reculer = (deb, x, auj, R) => ({ ...deb, [x]: recul(deb[x], auj, R) });
// Après une séance : deux réussites de suite font avancer; une douleur ou une épaule instable fait reculer, même si l'exercice était débloqué.
export function suivreDeblocage(deb, seance, R) {
  const N = { ...(deb || {}) }; let info = null;
  for (const f of seance.exos || []) {
    let q = N[f.x]; if (!q?.palier || !f.s.length) continue; const mal = (seance.douleur || []).some((d) => d.x === f.x && forte(d)); if (q.palier > 3) { if (mal) { N[f.x] = { ...recul(q, seance.d, R), ref: poidsTravail(f.s).kg || q.ref }; info = { x: f.x, sens: -1, palier: 3 }; } continue; }
    if (!q.ref && f.s[0]?.kg) { q = { ...q, ref: f.s[0].kg / R.deblocage.paliers[2].charge }; N[f.x] = q; } // première fois : la charge trouvée sert de charge normale
    if (mal) { N[f.x] = recul(q, seance.d, R); info = { x: f.x, sens: -1, palier: q.palier - 1 }; }
    else if (f.s.every((s) => s.r >= (f.a ?? 1))) { const ok = (q.ok || 0) + 1; if (ok >= R.deblocage.reussites) { N[f.x] = { ...q, palier: q.palier + 1, ok: 0 }; info = { x: f.x, sens: 1, palier: q.palier + 1 }; } else N[f.x] = { ...q, ok }; }
    else N[f.x] = { ...q, ok: 0, ...(q.ref ? { ref: q.ref * R.progression.baisse } : {}) };
  }
  return { debloques: N, info };
}

/* ---------- Cardio ---------- */
export const minutesCardio = (seances, l) => seances.filter((s) => s.type !== 'muscu' && s.d >= l && s.d <= plus(l, 6)).reduce((a, s) => a + ((s.t1 - s.t0) / 6e4) * ((s.rpe ?? 5) >= 7 ? 2 : 1), 0);
