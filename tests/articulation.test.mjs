// Articulation à ménager, version courte, repos et consigne de la série. Personnes fictives. Un test par règle.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { S, D, st, G, E, T, regler, nouveau, faire } from './moteur.mjs';
const LB = E.LB, F = { sexe: 'n', naissance: 1991, cm: 176, kg: 84, objectif: 'leger', gym: '4+1', sport: { id: 'soccer', jours: [6] }, articulations: ['epaule-d', 'genou-g'], experience: 'plus_1', equipement: 'gym_complet' };
const X = 'developpe_machine', L = 'developpe_landmine', BAR = 'developpe_couche_barre', lb = (kg) => Math.round(kg / LB), h = () => ({ rm: {}, rep: {}, f: 1, r: () => 0.5 });
const conseils = () => st.avisCoach((k) => k), un = (id) => conseils().find((c) => c.id.startsWith(id)), charge = (x) => ['charge', 'assistance'].includes(D.exo[x].increment.mode);
const debut = async (P = {}, d = '2026-01-05') => nouveau({ ...F, ...P, depuis: '2025-11-03' }, d);
// Une séance faite telle que prévue. Toutes les répétitions y sont : sans douleur, chaque charge monterait.
const seance = async (d, code, douleur = [], o = {}) => {
  regler(`${d}T07:00:00`); await st.assurer(); regler(`${d}T17:00:00`); const p = st.preparer(code), s = faire(p, h());
  s.exos = s.exos.map((f, i) => ({ ...f, ...(p.exos[i].garde ? { garde: true } : {}), s: f.s.map((q) => ({ ...q, kg: charge(f.x) ? p.exos[i].kg ?? 100 * LB : 0, r: p.exos[i].seuil || f.b })) }));
  await G.finirSeance({ ...s, douleur: douleur.map((q) => ({ t: Date.now() + 9e5, ...q })), ...o }); return S.seances.at(-1);
};
const le = async (d) => { regler(`${d}T07:00:00`); await st.assurer(); }, plan = (c) => st.preparer(c), ligne = (c, x) => plan(c).exos.find((q) => q.x === x), sol = (k) => (q) => !q.ech && E.sollicite(D.exo[q.x], k, D);
const grave = [{ a: 'epaule-d', n: 8, x: L, signal: 'instable' }];

test('Douleur de 5 ou plus, instabilité ou « Pire » : l’articulation est à ménager 28 jours. À 4 : non', async () => {
  for (const [d, pire, oui] of [[{ n: 5 }, 0, 1], [{ n: 0, signal: 'instable' }, 0, 1], [{ n: 3 }, 1, 1], [{ n: 4 }, 0, 0], [{ n: 2 }, 0, 0]]) { await debut(); const s = await seance('2026-01-05', 'HA', [{ a: 'epaule-d', x: X, ...d }]); await le('2026-01-06'); if (pire) await G.executer(`lendemain:${s.id}|pire`); assert.equal(!!E.gardes(S.seances, D).epaule, !!oui, JSON.stringify([d, pire])); }
});
test('« Pire » compte à partir de la réponse, et une vieille réponse sans date compte aussi', async () => {
  await debut(); const s = await seance('2026-01-05', 'HA', [{ a: 'epaule-d', n: 3, x: X }]); await le('2026-01-07'); await G.executer(`lendemain:${s.id}|pire`); assert.equal(E.gardes(S.seances, D).epaule.jusque, '2026-02-04');
  const { lendemainLe, ...vieux } = S.seances[0]; await st.mettre('seances', vieux); assert.equal(E.gardes(S.seances, D).epaule.jusque, '2026-02-03');
});
// Cinq séances calmes, puis la douleur : sans la règle, l'offre sort le lendemain.
const avantOffre = async () => { await debut({}, '2025-11-17'); for (let d = '2025-11-17'; d < '2026-01-05'; d = T.plus(d, 7)) { await seance(d, 'HA'); await seance(T.plus(d, 3), 'HB'); } };
test('Aucune offre « Essayer … » pendant 28 jours après une douleur à l’épaule, même tout de suite après « Pire »', async () => {
  await avantOffre(); await le('2026-01-05'); assert.ok(un('deblocage'), 'l’offre sortirait sans douleur'); const s = await seance('2026-01-05', 'HA', [{ a: 'epaule-d', n: 8, x: L }]); await le('2026-01-06'); await G.executer(`lendemain:${s.id}|pire`);
  for (let i = 1; i <= 28; i++) { const d = T.plus('2026-01-05', i); await le(d); assert.ok(!un('deblocage'), d); const js = E.jourSem(d); if (js === 0) await seance(d, 'HA'); if (js === 3) await seance(d, 'HB'); }
  await le('2026-02-03'); assert.ok(un('deblocage'), 'l’offre revient après 28 jours calmes');
});
test('Débloquer soi-même est refusé tant que l’épaule est à ménager', async () => { await debut(); await seance('2026-01-05', 'HA', grave); await le('2026-02-01'); assert.equal(await G.debloquer(BAR), false); assert.ok(!S.profil.debloques?.[BAR]); await debut(); await seance('2026-01-05', 'HA'); assert.equal(await G.debloquer(BAR), true); });
test('Un palier en cours n’avance pas pendant ce temps', async () => {
  for (const [dou, palier] of [[[], 2], [[{ a: 'epaule-d', n: 8, x: 'tirage_visage' }], 1]]) { await debut(); await st.ecrireProfil({ ...S.profil, remplace: { [X]: BAR }, debloques: { [BAR]: { palier: 1, ok: 1, ref: 60 } } }); await seance('2026-01-05', 'HA', dou); assert.equal(S.profil.debloques[BAR].palier, palier); }
});
test('Un exercice déjà débloqué laisse sa place tant que l’épaule n’est pas calme, puis revient', async () => {
  await debut(); await st.ecrireProfil({ ...S.profil, remplace: { [X]: BAR }, debloques: { [BAR]: { palier: 4, ok: 0, ref: 60 } } }); await seance('2026-01-05', 'HA', [{ a: 'epaule-d', n: 6, x: L }]); await le('2026-01-08'); assert.ok(!ligne('HA', BAR)); assert.ok(plan('HA').exos.some((q) => q.pour?.x === BAR && q.pour.attente));
  await seance('2026-01-08', 'HB'); await seance('2026-01-12', 'HA'); await le('2026-01-15'); assert.ok(ligne('HA', BAR));
});
for (const [k, a, c, c2, x] of [['epaule', 'epaule-d', 'HA', 'HB', L], ['genou', 'genou-g', 'BA', 'BB', 'presse_cuisses'], ['dos', 'dos', 'BA', 'BB', 'souleve_roumain_halteres']]) test(`Séance suivante allégée, ${k} : moitié des séries, plus de réserve, et la raison est donnée`, async () => {
  await debut(); await le('2026-01-08'); const avant = plan(c2).exos.filter(sol(k)); assert.ok(avant.length); await seance('2026-01-05', c, [{ a, n: 7, x }]); await le('2026-01-08'); const p = plan(c2);
  for (const q of p.exos.filter(sol(k))) { const r = avant.find((o) => o.x === q.x); if (r) { assert.equal(q.n, Math.max(1, Math.round(r.n * 0.5)), q.x); assert.equal(q.rir, r.rir + 2, q.x); } }
  const libres = p.exos.filter((q) => !q.ech && !sol(k)(q)); await debut(); await le('2026-01-08'); for (const q of libres) { const r = plan(c2).exos.find((o) => o.x === q.x); if (r) assert.equal(q.n, r.n, `${q.x} ne change pas`); }
  assert.deepEqual(p.gardes.map((g) => [g.k, g.etape]), [[k, 0]]);
});
test('Les charges baissent partout où l’articulation travaille, et ne remontent pas avant deux séances calmes', async () => {
  await debut(); await seance('2026-01-01', 'HB'); await le('2026-01-08'); assert.ok(lb(ligne('HB', 'presse_poulie_bas_haut').kg) > 100, 'sans douleur, la charge monte'); await seance('2026-01-05', 'HA', grave); await le('2026-01-08'); assert.equal(lb(ligne('HB', 'presse_poulie_bas_haut').kg), 85); assert.equal(lb(ligne('HB', 'presse_poulie_convergente').kg), 85);
  await seance('2026-01-08', 'HB'); await le('2026-01-12'); const q = ligne('HA', X); assert.equal(lb(q.kg), 85); assert.equal(q.n, 3, 'une séance calme : deux tiers des séries'); assert.equal(plan('HA').gardes[0].etape, 1); assert.equal(lb(ligne('HB', 'presse_poulie_bas_haut').kg), 85, 'toujours aucune hausse');
});
test('Une fois calme, la charge remonte par pas, sans dépasser celle d’avant pendant 28 jours', async () => {
  await debut(); await seance('2026-01-01', 'HB'); await seance('2026-01-05', 'HA', [{ a: 'epaule-d', n: 7, x: L }]); const v = [], x = 'presse_poulie_bas_haut'; for (let i = 0; i < 10; i++) { const d = T.plus('2026-01-08', 3 * i); await le(d); v.push([d, lb(ligne('HB', x).kg), ligne('HB', x).regle]); await seance(d, 'HB'); }
  const m = JSON.stringify(v), av = v.filter((q) => q[0] < '2026-02-02'); assert.equal(v[0][1], 85); assert.ok(v.every((q, i) => !i || q[1] - v[i - 1][1] <= 5), m); assert.ok(av.every((q) => q[1] <= 100), m); assert.ok(av.some((q) => q[2] === 'articulation_plafond'), m); assert.ok(v.at(-1)[1] > 100, m);
});
test('Une douleur de 3 pendant ce temps remet le compte à zéro', async () => { await debut(); await seance('2026-01-05', 'HA', grave); await seance('2026-01-08', 'HB'); await seance('2026-01-12', 'HA', [{ a: 'epaule-d', n: 3, x: X }]); await le('2026-01-15'); assert.equal(E.gardes(S.seances, D).epaule.etape, 0); });
test('Après 28 jours sans séance calme, on ménage encore', async () => { await debut(); await seance('2026-01-05', 'HA', grave); await le('2026-02-10'); assert.ok(E.gardes(S.seances, D).epaule); assert.equal(plan('HA').gardes[0].etape, 0); });
test('Journal d’avant la mise à jour : la note compte; retirée, elle ne compte plus', async () => { await debut(); const s = await seance('2026-01-05', 'HA', grave); await st.ouvrirEtat(); await le('2026-01-08'); assert.equal(plan('HB').gardes.length, 1); await G.corrigerSeance({ ...s, douleur: [] }); assert.equal(plan('HB').gardes.length, 0); });
test('Remplacer un exercice : allégé s’il sollicite l’articulation, séries rendues s’il l’épargne', async () => {
  await debut(); await seance('2026-01-05', 'HA', grave); await le('2026-01-08'); const q = ligne('HB', 'presse_poulie_bas_haut'), o = { seances: S.seances }; assert.equal(q.n, 2); const a = E.adapter(S.profil, D, q, 'rowing_haltere', o); assert.equal(a.n, 4); assert.equal(a.rir, 2); const b = E.adapter(S.profil, D, a, 'developpe_incline_machine', o); assert.equal(b.n, 2); assert.equal(b.rir, 4); assert.ok(b.garde);
});
test('Une charge réduite exprès n’est pas prise pour de la fatigue ni une perte de force', () => {
  const s = (d, kg, r, g) => ({ type: 'muscu', d, t0: +new Date(d), exos: [{ x: X, cible: 2, ...(g ? { garde: true } : {}), s: [{ kg, r }, { kg, r }] }] }), t = (g) => [s('2026-01-01', 50, 12), s('2026-01-05', 42, 8, g), s('2026-01-08', 42, 8, g)]; assert.deepEqual(E.exosEnBaisse(t(false), '2026-01-09', D.exo), [X]); assert.deepEqual(E.exosEnBaisse(t(true), '2026-01-09', D.exo), []);
  const f = (g) => [s('2025-12-01', 50, 10), s('2026-01-05', 42, 8, g)]; assert.ok(E.tendanceForce(f(false), D.exo, '2026-01-09').v < 0); assert.equal(E.tendanceForce(f(true), D.exo, '2026-01-09'), null);
});

/* ---------- Version courte, repos, consigne ---------- */
const P = (o) => ({ ...F, zones: ['pectoraux', 'abdos'], ...o }), vol = (p, courte) => { const V = {}, { p: q, sorte } = E.choisir(p, D); for (const s of q.semaines[sorte]) if (!s.facultative) { const r = E.prescrire(p, D, s.code, { num: 9, courte }); if (courte) assert.ok(r.duree <= courte, `${s.code} ${r.duree} min`); E.volumeExos(r.exos, D.exo, V); } return V; };
test('Version courte : les zones prioritaires gardent au moins 70 % de leurs séries, et la limite est tenue', () => {
  for (const o of [{}, { gym: 4, sport: null, zones: ['abdos'] }, { gym: 4, sport: null, articulations: [], zones: ['pectoraux'] }, { gym: 3, sport: null, articulations: [] }, { gym: 2, sport: null, articulations: ['genou-d'] }, { gym: 5, sport: null }]) { const p = P(o), a = vol(p), b = vol(p, 45); for (const m of [...(p.zones.includes('pectoraux') ? ['pectoraux_bas', 'pectoraux_haut'] : []), ...(p.zones.includes('abdos') ? ['abdos'] : [])]) assert.ok(b[m] >= 0.7 * a[m], `${JSON.stringify(o)} ${m} ${a[m]} à ${b[m]}`); }
});
test('Version courte : Landmine press et 45-degree hip extension cèdent leur place aux zones, et seulement alors', () => { const a = (p, c) => E.prescrire(p, D, c, { num: 9, courte: 45 }).exos.map((q) => q.base); assert.ok(!a(P(), 'HA').includes(L)); assert.ok(!a(P(), 'BB').includes('extension_hanches_banc')); assert.ok(a(P({ zones: [] }), 'HA').includes(L)); });
test('Repos de 120 s partout où c’était 150, avec des séries d’approche pour les exercices chargés seulement', () => {
  for (const l of D.listes) for (const r of l) assert.ok(r[6] <= 120, r[0]); const p = E.prescrire({ ...F }, D, 'BA', { num: 9, seances: [{ id: 'a', type: 'muscu', d: '2026-01-05', t0: 1, t1: 2, exos: ['presse_cuisses', 'ischios_nordique'].map((x) => ({ x, n: 1, a: 8, b: 12, s: [{ kg: 60, r: 8 }] })) }] }); assert.ok(p.exos.find((q) => q.x === 'presse_cuisses').app.length); assert.ok(!p.exos.find((q) => q.x === 'ischios_nordique')?.app);
});
test('Durée annoncée : 120 s de repos et le temps d’approche comptés une seule fois', () => { const q = (x, repos) => [{ x, n: 3, repos }]; const m = D.duree, s = m.echauffement_general_s + 3 * m.serie_s + 240 + m.transition_s; assert.equal(E.duree(q('developpe_machine', 120), D), Math.round((s + m.approche_par_mouvement_principal_s) / 300) * 5); assert.equal(E.duree([...q('pompes', 120), ...q('pompes', 120), ...q('pompes', 120)], D), Math.round((3 * (s - m.echauffement_general_s) + m.echauffement_general_s) / 300) * 5); });
test('Consigne de la série : celle de l’articulation sensible d’abord, sinon une consigne de l’exercice par série', () => {
  for (const x of D.exercices) for (let n = 1; n < 6; n++) assert.ok(E.technique({}, x, n)); const t = D.exo.tirage_horizontal_poulie; assert.deepEqual([1, 2, 3, 4].map((n) => E.technique({}, t, n)), [...t.consignes, t.consignes[0]]);
  assert.equal(E.technique(E.prescrire(F, D, 'HA', { num: 9 }).exos.find((q) => q.x === X), D.exo[X], 2), D.exo[X].prudence.epaule.variante);
});
test('Sans articulation cochée, une douleur notée suffit pour afficher la consigne prudente', async () => { await debut({ articulations: [] }); await seance('2026-01-05', 'HA', [{ a: 'epaule-g', n: 6, x: 'developpe_couche_halteres' }]); await le('2026-01-08'); const q = plan('HB').exos.find((o) => D.exo[o.x].prudence?.epaule); assert.equal(q.variante, D.exo[q.x].prudence.epaule.variante); });
test('Ajouter du volume n’est jamais proposé pour une articulation à ménager', async () => {
  for (const mal of [false, true]) { await debut({ objectif: 'maintien' }); for (let i = 0; i < 9; i++) { const d = T.plus('2025-11-10', 7 * i), t0 = +new Date(`${d}T17:00:00`); await st.mettre('seances', { id: d, d, t0, t1: t0 + 36e5, type: 'muscu', nom: 'HA', c: 'HA', douleur: mal && i === 8 ? [{ a: 'epaule-d', n: 7, x: L }] : [], exos: [{ x: X, n: 3, a: 8, b: 12, cible: 2, s: [1, 2, 3].map((k) => ({ kg: 45, r: 9, t: t0 + k })) }] }); } await le('2026-01-07'); assert.equal(!!un('volume'), !mal); }
});
test('Une planche un jour de jambes ne compte pas comme séance calme pour l’épaule; le haut du corps, oui', async () => {
  await debut(); await seance('2026-01-05', 'HA', grave); await seance('2026-01-09', 'BB'); const b = S.seances.at(-1); assert.ok(b.exos.some((q) => q.s.length && E.sollicite(D.exo[q.x], 'epaule', D)), 'le jour de jambes touche l’épaule dans les données'); assert.equal(E.gardes(S.seances, D).epaule.etape, 0);
  await seance('2026-01-12', 'HA'); assert.equal(E.gardes(S.seances, D).epaule.etape, 1); for (const id of ['haussement_epaules', 'marche_fermier']) assert.ok(E.sollicite(D.exo[id], 'epaule', D), id);
});
test('Une horloge reculée n’efface pas la protection', async () => { await debut(); await seance('2026-01-05', 'HA', grave); assert.ok(E.gardes(S.seances, D, '2026-01-04').epaule); });
