// Règles de nutrition : fonctions pures, sans écran ni base de données. Paramètres dans data/regles.json.
import { plus, ecart, lundi, jours } from './dates.js';
const ar = (v, p) => Math.round(v / p + 1e-9) * p, borne = (v, a, b) => Math.min(b, Math.max(a, v)), moy = (l) => l.reduce((a, b) => a + b, 0) / l.length;
export const OBJECTIFS = [['gras', 'Perdre du gras', 'Déficit d’environ 15 %'], ['leger', 'Léger déficit', 'Environ 10 % sous ton entretien, pour garder l’énergie de bâtir du muscle'], ['maintien', 'Garder mon poids', 'Bâtir du muscle à poids stable'], ['muscle', 'Prendre du muscle', 'Petit surplus de 5 %']];

/* ---------- Drapeaux de santé : ils l'emportent sur tout ---------- */
// Cœur, tension ou autre suivi : un rappel, jamais un verrou. La personne choisit son objectif et ses calories, au-dessus du minimum.
// Ce rappel passe toujours en dernier : le message d'un drapeau plus fort est lu d'abord.
const SANTE = { coeur: 'autre_condition', grossesse: 'grossesse_allaitement', diabete: 'diabete_traite', rein: 'maladie_renale', alimentaire: 'trouble_alimentaire', autre: 'autre_condition' };
export const RAPPEL = 'autre_condition', bloquants = (l) => l.filter((d) => d !== RAPPEL);
export function drapeaux(P, kg, R) {
  const l = []; if (P.ans < 18) l.push('moins_18'); for (const s of P.sante || []) if (SANTE[s] && !l.includes(SANTE[s])) l.push(SANTE[s]); if (P.cm && kg && kg / (P.cm / 100) ** 2 < 18.5) l.push('poids_insuffisant'); l.sort((a, b) => (a === RAPPEL) - (b === RAPPEL));
  const effets = new Set(l.flatMap((d) => R.drapeaux[d].effet)); return { l, a: (e) => effets.has(e) };
}
export const metabolisme = ({ sexe, kg, cm, ans }, R) => 10 * kg + 6.25 * cm - 5 * ans + R.sexe[{ h: 'homme', f: 'femme' }[sexe] || 'non_precise'];
const S3 = (s) => ({ h: 'homme', f: 'femme' }[s] || 'non_precise');

/* ---------- Cible moyenne de la semaine et macros ----------
   P : { sexe, ans, cm, quotidien, objectif, gym (nombre), sport (nombre), minutes, articulation, sante, protKg }
   cal : { entretien, kcal } si les vraies données ont déjà corrigé la formule. main : kcal vient de la personne, pas de l'app. */
export function cibles(P, kg, R, cal = {}) {
  const F = drapeaux(P, kg, R), bmr = metabolisme({ ...P, kg }, R), h = ((P.gym || 0) + (P.sport || 0)) * (P.minutes || 60) / 60, nap = Math.min(R.nap_max, R.quotidien[P.quotidien || 'assis'] + R.nap_heure * h);
  const formule = bmr * nap, ent = cal.entretien || formule, imc = kg / (P.cm / 100) ** 2, plancher = Math.ceil(Math.max(R.plancher[S3(P.sexe)], bmr) / 10) * 10, base = { bmr: Math.round(bmr), nap, entretien: ar(ent, 10), marge: [ar(formule * (1 - R.marge), 10), ar(formule * (1 + R.marge), 10)], plancher, drapeaux: F.l };
  const p27 = R.ref.imc_seuil * (P.cm / 100) ** 2, ref = kg > p27 ? p27 + R.ref.facteur * (kg - p27) : kg, sans = F.a('aucune_cible');
  const fib = R.fibres.objectif_g[S3(P.sexe)]; if (sans) return { ...base, sans: true, kcal: null, prot: null, glu: null, lip: null, fib: null, fibBut: fib, ref, mode: 'sans', modeSans: F.a('mode_sans_calories') };
  let def = 0, mode = 'maintien'; const o = P.objectif || 'leger', prudent = Math.min(ent * R.prudent.pct, R.prudent.max_kcal);
  if (!F.a('aucun_deficit')) {
    if (o === 'gras' && imc >= R.imc_deficit) { def = P.articulation ? prudent : Math.min(ent * R.deficit, R.deficit_max); mode = P.articulation ? 'deficit_prudent' : 'deficit'; }
    else if (o === 'leger' && imc >= R.imc_deficit) { def = prudent; mode = 'deficit_prudent'; }
    else if (o === 'stabiliser') { def = ent * (1 - R.stabilisation); mode = 'stabilisation'; } else if (o === 'muscle') { def = -ent * R.surplus; mode = 'surplus'; }
  } else if (o === 'muscle') { def = -ent * R.surplus; mode = 'surplus'; }
  let brut = cal.kcal || ent - def; if (cal.kcal && !cal.main && F.a('aucun_deficit')) brut = Math.max(cal.kcal, ent); // une baisse décidée avant la réponse santé ne survit pas
  if (cal.pause) { brut = ent; mode = 'pause'; } let kcal = ar(Math.max(brut, plancher), 10);
  if (plancher > ent * R.seuil_maintien) { kcal = ar(Math.max(ent, plancher), 10); mode = 'plancher'; } else if (brut < plancher) mode = 'plancher';
  const g = P.protKg || R.prot.g_kg_cible, prot = ar(Math.min(g * ref, (R.prot.plafond_pct_energie * kcal) / 4), 5), zone = [ar(R.prot.g_kg_min * ref, 5), ar(R.prot.g_kg_max * ref, 5)], lipMin = Math.max((R.lipides.pct_min * kcal) / 9, R.lipides.g_kg_min * ref);
  let lip = Math.max(ar((R.lipides.pct_cible * kcal) / 9, 5), Math.ceil(lipMin)), glu = ar((kcal - 4 * prot - 9 * lip) / 4, 5); if (glu < R.glucides_min) { lip = Math.max(Math.ceil(lipMin), Math.floor((kcal - 4 * prot - 4 * R.glucides_min) / 45) * 5); glu = ar((kcal - 4 * prot - 9 * lip) / 4, 5); }
  return { ...base, kcal, deficit: Math.round(ent - kcal), mode, ref, prot, zone, protMin: R.prot.g_kg_min * ref, lip, lipMin: Math.ceil(lipMin - 0.05), glu, fib, fibBut: fib, prise: Math.round(R.prises.g_kg_prise_min * ref), sansCycle: F.a('aucun_cyclage_glucides') };
}

/* ---------- Cibles modifiées à la main ----------
   L’énergie ne passe jamais sous le minimum, ni sous l’entretien si le poids est déjà insuffisant. Le total des macros vaut toujours l’énergie :
   les glucides cèdent la place, ou les lipides quand ce sont les glucides qu’on a fixés. */
export function manuelle(c, m, R, pause) {
  if (!m || c.sans || !Object.values(m).some(Boolean)) return c; const min = c.drapeaux.includes('poids_insuffisant') ? Math.max(c.plancher, c.entretien) : c.plancher, prot = Math.min(m.prot ?? c.prot, 600), moins = 4 * prot, lipDe = (k, g) => Math.max(c.lipMin, Math.round((k - moins - 4 * g) / 9)), gluDe = (k, l) => Math.max(0, ar((k - moins - 9 * l) / 4, 5));
  // Un zéro de trop au pavé ne donne pas une cible absurde.
  const mG = m.glu == null ? null : Math.min(m.glu, 1000), mL = m.lip == null ? null : Math.min(m.lip, 350);
  let kcal = m.kcal && !pause ? Math.max(Math.min(m.kcal, 8000), min) : c.kcal, glu, lip; if (mG != null && mL != null && !m.kcal && !pause) kcal = Math.max(min, moins + 4 * mG + 9 * mL);
  if (mG != null) { glu = mG; lip = lipDe(kcal, glu); } else { lip = mL ?? c.lip; glu = gluDe(kcal, lip); }
  const som = moins + 4 * glu + 9 * lip, force = som > kcal + 25; if (force) kcal = ar(som, 10);
  return { ...c, kcal, prot, glu, lip, ...(m.fib ? { fib: m.fib } : {}), ...(m.prot ? { protMin: prot * 0.95 } : {}), deficit: Math.round(c.entretien - kcal), manuel: true, min, ...(force ? { force } : {}), basse: m.kcal && m.kcal < min ? m.kcal : null };
}
// L'ajustement automatique déplace l'énergie, puis les glucides. Il s'arrête donc seulement si l'un des deux est fixé à la main,
// ou si les protéines et les lipides fixés dépassent à eux seuls l'énergie (force). Protéines, lipides et fibres seuls le laissent travailler.
export const energieFixee = (m, c) => !!(m && (m.kcal || m.glu || c?.force));
// Ce qui reste des choix à la main une fois l'ajustement relancé : le plus possible. c : les cibles calculées.
export function relancer(m, c, R, pause) { const r = { ...m }; for (const k of ['kcal', 'glu', 'lip', 'prot']) { if (k === 'kcal' || k === 'glu' || energieFixee(r, manuelle(c, r, R, pause))) delete r[k]; } return Object.values(r).some(Boolean) ? r : null; }
// Glucides d'une journée, remontés au besoin pour que l'énergie tienne le minimum.
const auMoins = (c, glu) => { const min = c.glu - (c.kcal - c.plancher) / 4; return glu >= min - 1e-9 ? glu : Math.ceil(min / 5 - 1e-9) * 5; };
// Ce que la semaine aura de plus ou de moins que prévu, en kcal. Des journées déjà fixées ne se remboursent pas.
export const ecartSemaine = (c, J, g) => (c.sans || c.glu == null ? 0 : Math.round(J.reduce((a, j) => a + 4 * (g[j.d] - (j.fige != null ? j.moy ?? c.glu : c.glu)), 0)));

/* ---------- Glucides du jour ----------
   Le type de journée déplace l’énergie sans en ajouter. J : 7 jours [{ d, type, fige }], fige = glucides déjà fixés ce jour-là, moy = la moyenne visée à ce moment (une cible remontée en cours de semaine ne se rembourse pas).
   Les jours de repos absorbent le bonus. S’il n’en reste plus, le sport garde le sien et la gym cède. */
export function glucidesSemaine(c, J, R) {
  const r = {}; if (c.sans || c.glu == null) { for (const j of J) r[j.d] = null; return r; }
  // Une journée fixée sous une ancienne cible ne descend pas sous le minimum d'aujourd'hui.
  J = J.map((j) => (j.fige == null ? j : { ...j, fige: auMoins(c, j.fige) }));
  const actifs = J.filter((j) => j.type !== 'repos').length; if (c.sansCycle || actifs === 0 || (actifs === J.length && !J.some((j) => j.fige != null))) { for (const j of J) r[j.d] = j.fige ?? c.glu; return r; }
  const B = { gym: R.jour.bonus_gym_g_kg * c.ref, sport: R.jour.bonus_sport_g_kg * c.ref, repos: 0 }, reste = J.filter((j) => j.fige == null), carry = J.filter((j) => j.fige != null).reduce((a, j) => a + j.fige - (j.moy ?? c.glu), 0);
  const cap = Math.max(0, Math.min((R.jour.baisse_repos_max_pct * c.kcal) / 4, c.glu - R.glucides_min, (c.kcal - c.plancher) / 4)), rep = reste.filter((j) => j.type === 'repos').length, ng = reste.filter((j) => j.type === 'gym').length, ns = reste.filter((j) => j.type === 'sport').length, tot = ng * B.gym + ns * B.sport;
  let kg = 1, ks = 1, dr = 0, dg = B.gym;
  if (rep) { let b = (tot + carry) / rep; if (b > cap) { b = cap; const k = tot ? borne((cap * rep - carry) / tot, 0, 1) : 0; kg = ks = k; } dr = -Math.max(-cap, b); dg = B.gym * kg; }
  else { const libre = -carry - ns * B.sport; dg = ng ? borne(libre / ng, -cap, B.gym) : 0; if (libre < ng * dg - 1e-6) ks = ns ? borne((-carry - ng * dg) / (ns * B.sport), 0, 1) : 1; }
  for (const j of J) r[j.d] = j.fige ?? ar(c.glu + (j.type === 'sport' ? B.sport * ks : j.type === 'gym' ? dg : dr), 5);
  return r;
}
// Cible d'une journée : protéines et lipides ne bougent pas.
export const cibleJour = (c, glu, fixe) => { if (c.sans) return { ...c }; const g = fixe ? glu : auMoins(c, glu); return { ...c, glu: g, kcal: fixe ? c.kcal : c.kcal + 4 * (g - c.glu), moyenne: c.kcal }; };

/* ---------- Fibres : on monte de 5 g par semaine à partir de l'apport réel ---------- */
export function cibleFibres(but, tot, complets, auj, R) { const l = lundi(auj), v = jours(plus(l, -14), plus(l, -1)).filter((d) => complets.has(d)).map((d) => tot[d]?.[4] || 0), r = jours(plus(l, -7), plus(l, -1)).filter((d) => complets.has(d)).length; return but == null || r < R.fibres.journees_min ? null : Math.min(but, Math.round(moy(v) + R.fibres.palier_g)); }

/* ---------- Tendance du poids ---------- */
export function pente(P) { if (P.length < 2) return null; const x = P.map((p) => ecart(P[0].d, p.d)), y = P.map((p) => p.v), mx = moy(x), my = moy(y), d = x.reduce((a, v) => a + (v - mx) ** 2, 0); return d ? x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / d : null; }
const entre = (P, a, b) => P.filter((p) => p.d >= a && p.d <= b);
export function rythme(P, auj, n = 21) { const l = entre(P, plus(auj, -n + 1), auj); if (l.length < Math.ceil(n / 7) * 3) return null; const k = pente(l); return k == null ? null : (k * 7 * 100) / moy(l.map((p) => p.v)); } // % par semaine
export function semainesPoids(P, auj, n = 3) { return Array.from({ length: n }, (_, i) => { const l = entre(P, plus(auj, -7 * i - 6), plus(auj, -7 * i)); return l.length >= 3 ? moy(l.map((p) => p.v)) : null; }); }

/* ---------- Ajustement avec les vraies données ---------- */
// x : { poids: [{d, v}], tot: {d: [kcal, ...]}, complets: Set, auj, debut, c, entretien, defPct, dernier, suspendu, allege }
export function ajuster(x, R) {
  const A = R.adaptatif, fin = plus(x.auj, -1), de = plus(fin, -A.fenetre_jours + 1), J = jours(de, fin), ok = J.filter((d) => x.complets.has(d)), manque = [];
  if (x.c.sans || bloquants(x.c.drapeaux).length) return { etat: 'drapeau', manque }; if (ecart(x.debut, de) < A.jours_exclus_debut) return { etat: 'tot', dans: A.jours_exclus_debut - ecart(x.debut, de), manque };
  if (x.dernier && ecart(x.dernier, x.auj) < A.delai_jours) return { etat: 'attente', dans: A.delai_jours - ecart(x.dernier, x.auj), manque }; if (x.suspendu && x.suspendu > x.auj) return { etat: 'suspendu', dans: ecart(x.auj, x.suspendu), manque };
  const nJ = Math.ceil(A.completude_min * A.fenetre_jours); if (ok.length < nJ) manque.push({ quoi: 'jours', a: ok.length, sur: nJ }); const sem = [0, 1, 2].map((i) => entre(x.poids, plus(de, i * 7), plus(de, i * 7 + 6)).length), min = Math.min(...sem); if (min < A.pesees_semaine_min) manque.push({ quoi: 'pesees', a: min, sur: A.pesees_semaine_min }); if (manque.length) return { etat: 'incomplet', manque };
  const P = entre(x.poids, de, fin), k = pente(P), kg = moy(P.map((p) => p.v)), pct = (k * 7 * 100) / kg, app = moy(ok.map((d) => x.tot[d]?.[0] || 0)), obs = app - k * A.kcal_par_kg, fait = { apport: Math.round(app), rythme: pct, obs: ar(obs, 10), jours: ok.length };
  if (Math.abs(obs / x.entretien - 1) > A.ecart_max_pct) return { etat: 'douteux', manque, ...fait };
  const ent = A.poids_nouveau * obs + (1 - A.poids_nouveau) * x.entretien, voulu = ent - x.deficit(ent); let ch = borne(voulu - x.c.kcal, -A.changement_max_kcal, A.changement_max_kcal); if (ch < 0 && (pct < -R.rythme.perte_pct_max || x.allege)) ch = 0;
  // L'écart réel est déjà celui qu'on vise, ou plus : bouger la cible irait à l'envers.
  const reel = obs - x.c.kcal, vise = x.deficit(obs); if ((ch < 0 && reel >= vise) || (ch > 0 && reel <= vise)) ch = 0; if (ch < 0 && x.neBaissePas) ch = 0;
  const kcal = ar(Math.max(x.c.plancher, x.c.kcal + ch), 10); return { etat: Math.abs(kcal - x.c.kcal) >= 40 ? 'propose' : 'stable', kcal, de: x.c.kcal, entretien: ar(ent, 10), manque, ...fait };
}
// Perte trop rapide : plus de 1 % par semaine, deux semaines de suite, première semaine exclue.
// Avec de la fatigue ou une baisse de force, le haut de la zone (0,7 %) suffit : c'est le lien avec l'entraînement.
export function perteRapide({ poids, auj, debut, fatigue, forceBaisse }, R) {
  if (ecart(debut, auj) < 21) return null; const [a, b, c] = semainesPoids(poids, auj); if (a == null || b == null || c == null) return null; const p1 = ((b - a) / b) * 100, p2 = ((c - b) / c) * 100, m = (p1 + p2) / 2;
  if (p1 > R.rythme.alerte_pct && p2 > R.rythme.alerte_pct) return { pct: m, ajout: R.rapide[fatigue || forceBaisse ? 1 : 0], avec: fatigue ? 'fatigue' : forceBaisse ? 'force' : null };
  if ((fatigue || forceBaisse) && m > R.rythme.perte_pct_max) return { pct: m, ajout: R.rapide[0], avec: fatigue ? 'fatigue' : 'force' }; return null;
}
/* ---------- Recomposition : poids, tour de taille et force ensemble ---------- */
export function recomposition({ poids, taille, force, forceAvant, auj, peau }, R) {
  const Q = R.recomposition, r = rythme(poids, auj, Q.jours), stable = r != null && Math.abs(r) <= Q.stabilite_pct, T = entre(taille, plus(auj, -Q.jours - 7), auj); let dt = null, taOk = false;
  if (T.length >= 2 && ecart(T[0].d, T.at(-1).d) >= 14) { dt = T.at(-1).v - T[0].v; taOk = peau ? dt <= -R.peau.taille_cm || (T.length >= 3 && T.at(-1).v < T.at(-2).v && T.at(-2).v < T.at(-3).v) : dt <= -Q.taille_cm; }
  // Le seuil de 2,5 % est proche du bruit : il faut l'atteindre aujourd'hui ET il y a une semaine.
  const foOk = !!force && !!forceAvant && force.hausse >= Q.exercices_min && forceAvant.hausse >= Q.exercices_min;
  return { rythme: r, stable, taille: dt, tailleOk: taOk, force: force?.v ?? null, forceOk: foOk, verdict: !stable ? null : taOk && foOk ? 'oui' : taOk || foOk ? 'probable' : 'indetermine' };
}
/* ---------- Repas suggérés ---------- */
// x : { reste: [kcal, prot, glu, lip], r: 'dej'|'din'|'sou'|'col', moment: 'avant'|'apres'|null, evites, vege, repasRestants,
//       jour (change le tirage), recents: { id: jours écoulés }, minutes (temps pour cuisiner), vus: idées déjà montrées }
// « Avant l'effort » ne vaut que pour une collation : au déjeuner, au dîner et au souper, on propose un vrai repas.
const hasard = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
export const modeIdees = (moment, r) => (moment === 'avant' && r !== 'col' ? null : moment);
export function suggerer(L, x, max = 3) {
  const part = x.r === 'col' ? 0.18 : 1 / Math.max(1, x.repasRestants || 2), k = Math.max(150, x.reste[0] * part), p = Math.max(0, x.reste[1] * part), type = x.r === 'sou' ? 'din' : x.r, mo = modeIdees(x.moment, x.r), vus = new Set(x.vus || []);
  // Passé une grosse assiette, le reste ne départage plus : sinon le même plat sort toujours en premier les jours d'effort.
  const [kv, pv] = x.r === 'col' ? [k, p] : [Math.min(k, 760), Math.min(p, 50)];
  const permis = (m) => (m.r === type || (mo === 'avant' && m.tags.includes('avant_sport'))) && ![...m.allergenes, ...(m.peut || [])].some((a) => (x.evites || []).includes(a)) && (!x.vege || m.tags.includes('vege')) && !(x.minutes && m.min > x.minutes) && !vus.has(m.id);
  const note = (m) => {
    let s = -Math.abs(m.t[0] - kv) / 90 - Math.max(0, pv - m.t[1]) / 6; if (m.t[0] > Math.max(200, x.reste[0] + 80)) s -= 6; if (mo === 'avant') s += m.tags.includes('avant_sport') ? 8 : -6; if (mo === 'apres') s += m.tags.includes('apres_sport') ? 5 : -2; if (x.fibres && m.tags.includes('riche_en_fibres')) s += 1.5; if (m.min <= 10) s += 0.6;
    const d = x.recents?.[m.id]; if (d != null) s -= d <= 2 ? 3 : d <= 5 ? 1.5 : 0; return s + (x.jour ? 2.6 * hasard(m.id + x.jour) : 0);
  };
  const T = L.filter(permis).map((m) => ({ m, s: note(m) })).sort((a, b) => b.s - a.s).map((q) => q.m), choix = [], groupes = new Set();
  // D'abord des protéines différentes, puis les meilleures qui restent.
  for (const m of T) if (choix.length < max && !(m.pr && groupes.has(m.pr))) { choix.push(m); groupes.add(m.pr); }
  for (const m of T) if (choix.length < max && !choix.includes(m)) choix.push(m);
  return choix;
}
// Mode sans chiffres : trois habitudes, aucune valeur.
export function habitudes(entrees) { const R = {}; for (const e of entrees) { const o = (R[e.r] ||= [0, 0]); o[0] += ((e.p[1] || 0) * e.g) / 100; o[1] += ((e.p[4] || 0) * e.g) / 100; } const l = Object.values(R); return { repas: l.length, proteines: l.filter((o) => o[0] >= 15).length, vegetaux: l.filter((o) => o[1] >= 2).length }; }
