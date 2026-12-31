// Défauts trouvés par une révision indépendante. Chaque test échouait avant la correction.
import test from 'node:test'; import assert from 'node:assert/strict';
import { S, D, st, G, E, T, regler, nouveau, faire, vider } from './moteur.mjs'; import { base, refuser } from './faux.mjs';
import * as N from '../js/nutrition.js'; import { POINTS } from '../js/motivation.js';
const LB = E.LB, F = { sexe: 'n', naissance: 1991, cm: 176, kg: 84, objectif: 'leger', gym: '4+1', sport: { id: 'soccer', jours: [6] }, articulations: ['epaule-d', 'genou-g'], experience: 'plus_1', equipement: 'gym_complet' }, h = () => ({ rm: {}, rep: {}, f: 1, r: () => 0.5 }), conseils = () => st.avisCoach((k) => k), un = (id) => conseils().find((c) => c.id.startsWith(id));
const X = 'developpe_machine', lb = (kg) => Math.round(kg / LB);
// Une séance où l'exercice X est fait à 100 lb, toutes les répétitions atteintes : sans douleur, la charge monte.
const seance = (d, code, douleur = [], o = {}) => { regler(`${d}T17:00:00`); const s = faire(st.preparer(code), h()); for (const f of s.exos) if (f.x === X) f.s = f.s.map((q, i) => ({ ...q, kg: 100 * LB, r: 12 })); return { ...s, douleur: douleur.map((q) => ({ t: Date.now() + 9e5, ...q })), ...o }; };
const ligne = (code, x) => st.preparer(code).exos.find((q) => q.x === x);
const debut = async (P = {}, d = '2026-01-05') => nouveau({ ...F, ...P, depuis: '2025-11-03' }, d);

/* ---------- Critiques ---------- */
test('C1 sans douleur la charge monte; à 3 ou 4 elle baisse d’un cran; « Pire » la baisse encore', async () => {
  await debut(); await G.finirSeance(seance('2026-01-05', 'HA')); regler('2026-01-12T07:00:00'); await st.assurer(); assert.equal(lb(ligne('HA', X).kg), 105);
  await debut(); let s = seance('2026-01-05', 'HA', [{ a: 'epaule-d', n: 4, x: X }]); await G.finirSeance(s); regler('2026-01-12T07:00:00'); await st.assurer(); assert.equal(lb(ligne('HA', X).kg), 85);
  await G.executer(`lendemain:${s.id}|pire`); assert.equal(lb(ligne('HA', X).kg), 70);
});
test('C1 douleur de 5 ou plus, ou épaule instable : un remplaçant, jusqu’à une séance sans douleur, puis une charge réduite', async () => {
  for (const q of [{ n: 8 }, { n: 1, signal: 'instable' }]) {
    await debut(); await G.finirSeance(seance('2026-01-05', 'HA', [{ a: 'epaule-d', x: X, ...q }])); regler('2026-01-08T07:00:00'); assert.ok(!st.preparer('HA').exos.some((o) => o.x === X), 'encore proposé');
    assert.ok(st.preparer('HA').exos.some((o) => o.pour?.x === X && !D.exo[o.x].zones_sollicitees.includes('epaule')), 'remplaçant qui épargne l’épaule');
    await G.finirSeance(seance('2026-01-08', 'HB')); regler('2026-01-12T07:00:00'); await st.assurer(); assert.equal(lb(ligne('HA', X).kg), 85);
  }
});
test('C1 charge déjà allégée pendant la séance : on repart de là; plus d’aide sur une machine d’assistance', async () => {
  await debut(); const s = seance('2026-01-05', 'HA'), f = s.exos.find((q) => q.x === X); f.s.at(-1).kg = 85 * LB; s.douleur = [{ a: 'epaule-d', n: 3, x: X, t: f.s.at(-1).t - 10 }]; await G.finirSeance(s); regler('2026-01-12T07:00:00'); await st.assurer(); assert.equal(lb(ligne('HA', X).kg), 85);
  assert.ok(E.poidsMoins(40 * LB, D.exo.dips_assistes, 'lb') > 40 * LB); assert.equal(E.poidsMoins(0, D.exo[X], 'lb'), 0);
});
test('C2 pendant le repos, la douleur vise l’exercice de la dernière série', () => {
  const a = { i: 1, reposFin: 99, exos: [{ x: X, s: [{ t: 1 }, { t: 5 }], ok: true }, { x: 'tirage_horizontal_poulie', s: [] }] }; assert.equal(E.exoTouche(a), 0); assert.equal(E.exoTouche({ ...a, reposFin: 0 }), 1);
});
test('C2 anciennes données : une douleur posée sur l’exercice suivant revient à celui qui a fait mal', async () => {
  await debut(); const s = seance('2026-01-05', 'HA'); s.exos = s.exos.filter((f) => f.x === X); s.douleur = [{ a: 'epaule-d', n: 8, x: 'tirage_horizontal_poulie', t: s.exos[0].s.at(-1).t + 5 }]; await st.mettre('seances', s); await st.ecrireProfil({ ...S.profil, v: 2, remplace: { a: 'b', b: 'a', c: 'd', d: 'e' } });
  await st.ouvrirEtat(); assert.equal(S.seances[0].douleur[0].x, X); assert.equal(S.profil.v, 3); assert.deepEqual(S.profil.remplace, { c: 'e' });
});
for (const [zone, a, code, reste] of [['genou', 'genou-g', 'BB', 'HB'], ['epaule', 'epaule-d', 'HB', 'BB']]) test(`C3 signe d’urgence, ${zone} : la région est en pause, le message reste, et seule la personne la relance`, async () => {
  await debut(); await G.finirSeance(seance('2026-01-05', zone === 'genou' ? 'BA' : 'HA', [{ a, n: 9, x: zone === 'genou' ? 'presse_cuisses' : X, signal: 'urgence' }], { arret: 'douleur' })); regler('2026-01-08T07:00:00');
  assert.ok(st.preparer(code).exos.every((q) => !E.touche(D.exo[q.x], zone)), 'exercice de la région encore prescrit'); assert.equal(conseils()[0].id, `arret-${zone}`); assert.ok(st.semaine().seances.find((s) => s.c === code).saut); assert.ok(!st.semaine().seances.find((s) => s.c === reste).saut); assert.ok(!conseils().some((c) => c.id.startsWith('manquee')));
  regler('2026-01-19T07:00:00'); await st.assurer(); assert.ok(st.semaine().seances.find((s) => s.c === code).saut, 'semaine suivante aussi'); await G.executer(`lever:${zone}`); assert.ok(!st.semaine().seances.find((s) => s.c === code).saut); const p = st.preparer(code); assert.ok(p.exos.some((q) => E.touche(D.exo[q.x], zone))); assert.ok(p.raisons.includes('retour_arret')); assert.ok(!un('arret'));
});
test('C3 corps complet : avec un genou en pause, le haut du corps reste au programme', async () => { await debut({ gym: 3, sport: { id: null, jours: [] } }); await G.arreter({ genou: { d: '2026-01-05', a: 'genou-g', signal: 'urgence' } }); const p = st.preparer('A'); assert.ok(p.exos.filter((q) => !q.ech).length >= 3); assert.ok(p.exos.every((q) => D.exo[q.x].region !== 'bas')); assert.ok(!st.semaine().seances[0].saut); });
test('C4 une séance commencée dimanche et finie lundi compte pour la semaine du dimanche', async () => {
  await debut({}, '2026-01-11'); const s = seance('2026-01-11', 'HB', [], { arret: 'douleur' }); s.t0 = +new Date('2026-01-11T23:20:00'); s.exos = s.exos.filter((f) => !f.ech).slice(0, 1); regler('2026-01-12T00:15:00'); await G.finirSeance(s); assert.ok(S.semaines.find((w) => w.id === '2026-01-05').seances.find((q) => q.c === 'HB').vol);
  await st.assurer(); assert.equal(st.semaine().id, '2026-01-12'); assert.ok(!st.semaine().seances.some((q) => q.vol), 'la nouvelle semaine est intacte'); assert.ok(Object.keys(st.corps('2026-01-11').series).length > 0); assert.equal(Object.keys(st.corps().series).length, 0);
});

/* ---------- Importants ---------- */
const BAR = 'developpe_couche_barre';
test('I1 un exercice à débloquer passe par le palier 1, même avec « Toujours », un ajout ou une vieille donnée', async () => {
  await debut(); await st.ecrireProfil({ ...S.profil, remplace: { [X]: BAR } }); assert.ok(!st.preparer('HA').exos.some((q) => q.x === BAR), 'vieux « Toujours » ignoré'); await G.debloquer(BAR); const q = ligne('HA', BAR); assert.equal(q.palier, 1); assert.ok(q.n <= 2); assert.ok(q.rir >= 4); assert.ok(q.variante);
  const a = E.adapter(S.profil, D, ligne('HB', X) || st.preparer('HB').exos.find((o) => !o.ech), BAR, { seances: [] }); assert.equal(a.palier, 1); assert.ok(a.variante); assert.equal(await G.debloquer('ecarte_machine'), false, 'un seul à la fois');
});
test('I2 « Toujours » se change et s’annule', async () => {
  await debut(); const b = st.preparer('HA').exos.find((q) => q.x === X).base; await G.remplacer(b, 'pompes'); assert.ok(ligne('HA', 'pompes')); assert.equal(ligne('HA', 'pompes').base, b); await G.remplacer(b, 'developpe_sol_halteres'); assert.ok(ligne('HA', 'developpe_sol_halteres')); await G.remplacer(b, b); assert.ok(ligne('HA', X)); assert.deepEqual(S.profil.remplace, {});
});
test('I3 un exercice débloqué recule après une douleur, et d’un seul palier par séance', async () => {
  const essai = async (palier, douleur) => { await debut(); await st.ecrireProfil({ ...S.profil, remplace: { [X]: BAR }, debloques: { [BAR]: { palier, ok: 0, ref: 60 } } }); const s = seance('2026-01-05', 'HA', douleur); await G.finirSeance(s); await G.executer(`lendemain:${s.id}|pire`); return S.profil.debloques[BAR].palier; };
  assert.equal(await essai(4, [{ a: 'epaule-d', n: 8, x: BAR }]), 3); assert.equal(await essai(3, [{ a: 'epaule-d', n: 4, x: BAR }]), 2); assert.equal(await essai(3, []), 2); assert.equal(await essai(3, [{ a: 'epaule-d', n: 4, x: 'tirage_visage' }]), 2, 'douleur ailleurs : seul « pire » compte');
});
test('I4 cible manuelle : jamais sous le minimum, et les macros font toujours le total', async () => {
  await debut(); const P = S.profil, k = st.mesCibles().plancher, tot = (c) => 4 * c.prot + 4 * c.glu + 9 * c.lip; await st.ecrireProfil({ ...P, manuel: { kcal: 900 } }); assert.equal(st.mesCibles().kcal, k); assert.equal(st.mesCibles().basse, 900); assert.ok(st.cibleDu('2026-01-07').kcal >= k - 1);
  for (const manuel of [{ kcal: 900 }, { glu: 20 }, { prot: 300 }, { lip: 150 }, { kcal: 2600, prot: 120 }, { prot: 100, glu: 100, lip: 40 }, { glu: 700 }]) { await st.ecrireProfil({ ...P, manuel }); const c = st.mesCibles(); assert.ok(Math.abs(tot(c) - c.kcal) <= 30, JSON.stringify([manuel, c.kcal, tot(c)])); assert.ok(c.kcal >= k); if (manuel.glu != null && !manuel.lip) assert.equal(c.glu, manuel.glu); }
});
test('I5 « Remonter ma cible » agit aussi sur une cible manuelle; la pause aussi', async () => { await debut(); await st.ecrireProfil({ ...S.profil, manuel: { kcal: 2000 } }); await G.executer('cible:2150|rapide'); assert.equal(st.mesCibles().kcal, 2150); await G.pause(); assert.equal(st.mesCibles().kcal, st.mesCibles().entretien); });
async function perte(P, pct, jours = 35) { await nouveau({ ...F, kg: 90, ...P }, '2026-01-05'); for (let i = 0; i < jours; i++) { const d = T.plus('2026-01-05', i); regler(`${d}T07:00:00`); await st.mettre('mesures', { id: d, d, t: Date.now(), poids: 90 * (1 - (pct / 700) * i) }); } await st.assurer(); }
test('I6 perte rapide au maintien ou pendant une pause : un conseil, et un professionnel si elle n’est pas voulue', async () => {
  await perte({ objectif: 'maintien' }, 1.75); const c = conseils()[0]; assert.equal(c.id, 'rapide'); assert.match(c.s, /professionnel/); const k = st.mesCibles().kcal; await G.executer(c.act[0][1]); assert.ok(st.mesCibles().kcal >= k + 150); assert.ok(!un('rapide'));
  for (let i = 35; i < 52; i++) { const d = T.plus('2026-01-05', i); regler(`${d}T07:00:00`); await st.mettre('mesures', { id: d, d, t: Date.now(), poids: 90 * (1 - (1.75 / 700) * i) }); } await st.assurer(); assert.match(un('rapide').s, /Ça continue/);
  await perte({ objectif: 'gras' }, 1.75); await G.pause(); assert.ok(un('rapide')); await perte({ objectif: 'maintien' }, 0.3); assert.ok(!un('rapide'));
});
test('I7 malaise : la séance s’arrête et compte; les signes graves mettent tout en pause', async () => {
  await debut(); await G.finirSeance(seance('2026-01-05', 'HA', [], { arret: 'malaise', signal: 'etourdissement' })); assert.deepEqual(E.arrets(S.profil), []); assert.equal(st.bilan().J['2026-01-05'].ess, true);
  for (const signal of ['arret', 'commotion', 'rhabdo']) { await debut(); await G.finirSeance(seance('2026-01-05', 'HA', [], { arret: 'malaise', signal })); assert.equal(conseils()[0].id, 'arret-general'); assert.ok(st.semaine().seances.filter((s) => s.d > '2026-01-05').every((s) => s.saut)); assert.equal(st.preparer('HB').exos.length, 0); }
});
test('I8 cœur, tension ou autre suivi : aucun verrou sur l’objectif ni sur la cible manuelle, le minimum reste', async () => { for (const k of ['coeur', 'autre']) { await debut({ sante: [k] }); let c = st.mesCibles(); assert.ok(c.deficit > 100, k); await st.ecrireProfil({ ...S.profil, manuel: { kcal: 2100 } }); c = st.mesCibles(); assert.equal(c.kcal, 2100); await st.ecrireProfil({ ...S.profil, manuel: { kcal: 900 } }); c = st.mesCibles(); assert.equal(c.kcal, c.plancher); } });
test('I10 écriture refusée : rien ne change en mémoire, et l’erreur se rend à l’écran', async () => {
  await debut(); const n = S.entrees.length; refuser(true); try { await assert.rejects(st.mettre('entrees', { id: 'x', d: '2026-01-05', t: 1, r: 'dej', n: 'x', g: 1, p: [1, 1, 1, 1, 1] }), (x) => x.name === 'PasEnregistre' && x.plein); await assert.rejects(st.ecrireProfil({ ...S.profil, objectif: 'muscle' })); } finally { refuser(false); } assert.equal(S.entrees.length, n); assert.equal(S.profil.objectif, 'leger');
});
test('I10 séance dont l’écriture échoue en chemin : on peut toucher Terminer encore, sans avancer deux fois', async () => {
  await debut(); await st.ecrireProfil({ ...S.profil, remplace: { [X]: BAR }, debloques: { [BAR]: { palier: 1, ok: 0, ref: 60 } } }); const s = seance('2026-01-05', 'HA'), f = s.exos.find((q) => q.x === BAR); f.s = f.s.map((q) => ({ ...q, r: 12 })); refuser(3); await assert.rejects(G.finirSeance(s)); refuser(false); await G.finirSeance(s); assert.equal(S.profil.debloques[BAR].ok, 1); assert.equal(S.seances.length, 1);
});
test('I11 deux onglets : une écriture ailleurs se voit, puis se relit', async () => { await debut(); assert.equal(st.perime(), false); const p = base('ergol').m.get('kv').d.get('profil'); base('ergol').m.get('kv').d.set('profil', { k: 'profil', v: { ...p.v, objectif: 'maintien' } }); localStorage.setItem('ergol.maj', 'autre'); assert.equal(st.perime(), true); await st.relire(); assert.equal(S.profil.objectif, 'maintien'); assert.equal(st.perime(), false); });
test('I12 un sport noté le lendemain garde son vrai jour', async () => { await debut(); regler('2026-01-12T08:00:00'); await st.assurer(); const h1 = G.horaire('2026-01-11', 90); assert.equal(h1.d, '2026-01-11'); assert.equal(T.cle(new Date(h1.t0)), '2026-01-11'); const g = JSON.stringify(st.glucidesDe()); await st.mettre('seances', { id: 'sp', ...h1, type: 'sport', nom: 'Soccer', quoi: 'soccer', rpe: 8 }); assert.equal(JSON.stringify(st.glucidesDe()), g); assert.ok(st.semaineVue('2026-01-11')[6].fait); assert.equal(G.horaire('2026-01-12', 60).d, '2026-01-12'); });
test('I13 supprimer une séance arrêtée remet la dose et le palier; l’annulation les ramène', async () => {
  await debut(); await st.ecrireProfil({ ...S.profil, remplace: { [X]: BAR }, debloques: { [BAR]: { palier: 2, ok: 1, ref: 60 } } }); await st.changerSemaine(() => {}); const v = structuredClone(st.semaine().prevu), s = seance('2026-01-05', 'HA', [], { arret: 'douleur' }); s.exos = s.exos.filter((f) => f.x === BAR || f.ech).map((f) => ({ ...f, s: f.s.map((q) => ({ ...q, r: 12 })) })); await G.finirSeance(s); assert.equal(S.profil.debloques[BAR].palier, 3); assert.ok(st.semaine().prevu.milieu_dos < v.milieu_dos);
  const j = S.seances[0]; await G.supprimerSeance(j); assert.deepEqual(st.semaine().prevu, v); assert.equal(S.profil.debloques[BAR].palier, 2); await G.remettreSeance(j); assert.equal(S.profil.debloques[BAR].palier, 3);
});
test('I13 corriger une série change la suite, retire le faux record et recalcule la dose', async () => {
  await debut(); await G.finirSeance(seance('2025-12-29', 'HA')); const s = seance('2026-01-05', 'HA'), f = s.exos.find((q) => q.x === X); f.s[0] = { ...f.s[0], kg: 300 * LB, r: 8, pr: true }; await G.finirSeance(s); const c = structuredClone(S.seances.find((q) => q.id === s.id)), g = c.exos.find((q) => q.x === X); g.s[0].kg = 100 * LB; g.s[0].r = 8; const n = await G.corrigerSeance(c); assert.ok(!n.exos.find((q) => q.x === X).s[0].pr); assert.equal(lb(S.seances.at(-1).exos.find((q) => q.x === X).s[0].kg), 100);
});
test('I14 le verdict parle de force et de taille, jamais de gras ou de muscle', async () => {
  await debut(); const poids = Array.from({ length: 28 }, (_, i) => ({ d: T.plus('2026-03-02', i - 27), v: 80 })), R = D.regles.nutrition; assert.equal(N.recomposition({ poids, taille: [{ d: '2026-02-02', v: 95 }, { d: '2026-03-01', v: 93 }], force: { v: 0.04, hausse: 2 }, forceAvant: { v: 0.04, hausse: 2 }, auj: '2026-03-02' }, R).verdict, 'oui');
  const fs = await import('node:fs'); for (const f of ['coach.js', 'ecrans/accueil.js']) assert.ok(!/Moins de gras|tuile\('(Gras|Muscle)'/.test(fs.readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8')), f);
});
test('Sport ajouté tard : l’écart de la semaine est connu et annoncé, nul quand rien n’est fixé', async () => {
  await debut({ gym: 5, sport: { id: null, jours: [] } }); assert.ok(Math.abs(st.ecartDe()) < 100); for (let i = 0; i < 6; i++) { const d = T.plus('2026-01-05', i); regler(`${d}T12:00:00`); await st.figer(d); await st.mettre('entrees', { id: d, d, t: 1, r: 'din', n: 'x', g: 100, p: [600, 40, 70, 18, 8] }); } regler('2026-01-11T08:00:00'); await st.assurer(); const c = st.mesCibles(), reel = () => 4 * Object.values(st.glucidesDe()).reduce((a, g) => a + g - c.glu, 0); await G.sportLe('2026-01-11', true); assert.ok(Math.abs(st.ecartDe() - reel()) <= 1); assert.ok(st.cibleDu('2026-01-11').kcal >= c.plancher);
});

/* ---------- Mineurs ---------- */
test('M2 aucune pause proposée pendant une semaine légère', async () => { await nouveau({ ...F, depuisDeficit: '2025-09-01' }, '2026-01-05'); assert.ok(un('pause')); await G.alleger(true); assert.ok(!un('pause')); });
test('M3 trois jours de suite pour les jambes : on propose de laisser faire', async () => { await debut(); await G.deplacer('BA', '2026-01-08'); await G.deplacer('HB', '2026-01-06'); for (const [d, c] of [['2026-01-05', 'HA'], ['2026-01-06', 'HB'], ['2026-01-09', 'BB']]) await G.finirSeance(seance(d, c)); regler('2026-01-10T08:00:00'); const c = un('manquee'); assert.match(c.t, /laisse faire/); assert.match(c.act[0][1], /^sauter:BA/); });
test('M4 au-delà de 20 séries pour un muscle, un seul rappel', async () => { await debut(); for (let i = 0; i < 4; i++) await G.finirSeance({ ...seance(`2026-01-0${5 + i}`, 'HA'), c: undefined }); assert.ok(un('plein')); await G.executer(un('plein').act[0][1]); assert.ok(!un('plein')); });
test('M6 s’arrêter avant la première série donne les points promis', async () => { await debut(); const s = seance('2026-01-05', 'HA', [{ a: 'genou-g', n: 6, x: X }], { arret: 'douleur' }); s.exos = []; await G.finirSeance(s); assert.ok(st.bilan().J['2026-01-05'].pE >= POINTS.seance); assert.equal(E.etatSemaine(st.semaine(), S.seances, '2026-01-05')[0].etat, 'fait'); });
test('M11 temps maximal par séance respecté, une fois choisi', async () => { await debut({ zones: ['pectoraux', 'abdos'] }); const d = st.preparer('HA').duree; assert.ok(d > 60); await st.ecrireProfil({ ...S.profil, dureeMax: 60 }); assert.ok(st.preparer('HA').duree <= 60); });
test('Changer un réglage garde les séances déjà laissées de côté et le bonus confirmé', async () => { await debut(); await G.sauter('HA'); await G.confirmerBonus(true); await st.ecrireProfil({ ...S.profil, zones: ['abdos'] }); await st.replanifier(); const f = (c) => st.semaine().seances.find((s) => s.c === c); assert.equal(f('HA').saut, 'choix'); assert.equal(f('F').oui, 1); });
