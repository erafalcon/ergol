// Convertit le savoir des deux experts vers data/. Rejouable : relancer après chaque mise à jour des fichiers sources.
// Usage : node tools/build-savoir.mjs DOSSIER_ENTRAINEMENT DOSSIER_NUTRITION [DOSSIER_SORTIE]
// Les guides ne sont pas copiés. Les sources vont dans un fichier à part, lu seulement par la page « Sources ».
import fs from 'node:fs';
import path from 'node:path';
import * as K from './corrections.mjs';
import { RECETTES, SECURITE } from './recettes.mjs';
const [, , E, N, sortie = 'data'] = process.argv;
if (!E || !N) { console.error('Deux dossiers sont requis : entraînement, puis nutrition.'); process.exit(1); }
const lire = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const ecrire = (f, o) => { const t = JSON.stringify(o); fs.writeFileSync(path.join(sortie, f), t); console.log(f.padEnd(22), `${Math.round(t.length / 1024)} ko`); };
const stop = (m) => { throw new Error(m); };
const ex = lire(E, 'exercices.json'), pr = lire(E, 'programmes.json'), mu = lire(E, 'muscles.json'), ar = lire(E, 'articulations.json'), re = lire(E, 'regles.json');
const rn = lire(N, 'regles.json'), rp = lire(N, 'repas.json'), al = lire(N, 'aliments-prioritaires.json');
const regle = (id) => re.regles.find((r) => r.id === id) || stop(`Règle d'entraînement absente : ${id}`), nut = (id) => rn.regles.find((r) => r.id === id) || stop(`Règle de nutrition absente : ${id}`);

/* ---------- Exercices : mêmes champs que l'expert, sans les notes internes ---------- */
const exo = Object.fromEntries(ex.exercices.map((x) => [x.id, x]));
const garde = ['id', 'nom', 'nom_en', 'equipement', 'muscles_principaux', 'muscles_secondaires', 'mouvement', 'region', 'unilateral', 'consignes', 'erreur_frequente', 'substituts', 'increment', 'un_rm_estime_utile', 'zones_sollicitees'];
for (const x of ex.exercices) for (const s of x.substituts) if (!exo[s]) stop(`Substitut inconnu : ${s}`);
const libre = (l) => l.map((x) => ({ id: x.id, nom: x.nom, region: x.region_sollicitee, intensite: x.intensite_par_defaut, effort: x.effort_percu_par_defaut }));
ecrire('exercices.json', {
  ensembles: ex.ensembles_equipement,
  exercices: ex.exercices.map((x) => ({ ...Object.fromEntries(garde.map((k) => [k, x[k]])), prudence: Object.fromEntries(Object.entries(x.prudence).map(([k, p]) => [k, { niveau: p.niveau, variante: p.amplitude_ou_variante, substituts: p.substituts }])) })),
  cardios: libre(ex.cardios), sports: libre(ex.sports),
});

/* ---------- Programmes : quatre variantes complètes, et les ajouts des zones prioritaires à part ----------
   Les variantes « priorité » de l'expert ajoutent des séries aux mêmes séances. On garde la différence, étiquetée par zone,
   parce que l'app monte ces ajouts en cinq semaines et accepte une seule zone. */
const BASES = ['standard', 'epaule', 'genou', 'epaule_genou'];
// Décision de l'app : 120 s suffisent entre les grosses séries, au lieu des 150 s de l'expert. Une séance du haut du corps tient ainsi près d'une heure.
const repos = (s) => (s === 150 ? 120 : s);
const COL = ['exercice_id', 'series', 'min', 'max', 'secondes', 'rir', 'repos_s', 'priorite', 'echauffement', 'debloque'];
const rang = (q, orig) => [q.exercice_id, q.series, q.reps_min ?? q.secondes_min, q.reps_max ?? q.secondes_max, q.secondes_min != null ? 1 : 0, q.rir_cible, repos(q.repos_s), q.priorite, q.place === 'echauffement' ? 1 : 0, ...(orig ? [orig] : [])];
const toutes = (v, s) => [...v[s].seances, ...(s === 'semaine_normale' && v.seance_facultative ? [v.seance_facultative] : [])];
const zone = (id) => (exo[id].muscles_principaux.some((m) => /^pectoraux/.test(m)) ? 'pectoraux' : exo[id].muscles_principaux.some((m) => /abdos|obliques/.test(m)) ? 'abdos' : null);
const programmes = pr.programmes.map((p) => {
  const semaines = {};
  for (const [cle, src] of [['normale', 'semaine_normale'], ['sport', 'semaine_de_sport']]) {
    const V = p.variantes, ref = toutes(V.standard, src);
    semaines[cle] = ref.map((s0) => {
      const de = (v) => toutes(V[v], src).find((s) => s.code === s0.code) || stop(`${p.id} ${v} ${s0.code}`);
      const std = de('standard').exercices, exs = {};
      for (const v of BASES) {
        const l = de(v).exercices, ids = new Set(l.map((q) => q.exercice_id)), partis = std.filter((q) => !ids.has(q.exercice_id));
        // Exercice remplacé pour ménager l'épaule : on garde l'original, pour pouvoir le débloquer.
        exs[v] = l.map((q) => { const i = /epaule/.test(v) && !std.some((o) => o.exercice_id === q.exercice_id) ? partis.findIndex((o) => exo[o.exercice_id].prudence.epaule?.niveau === 'remplacer_par_defaut' && exo[o.exercice_id].prudence.epaule.substituts.includes(q.exercice_id)) : -1; return rang(q, i >= 0 ? partis.splice(i, 1)[0].exercice_id : null); });
      }
      const ecarts = (a, b) => { const A = de(a).exercices, B = de(b).exercices, r = { plus: [], moins: [] }; for (const q of B) { const o = A.find((x) => x.exercice_id === q.exercice_id), d = q.series - (o?.series || 0); if (d > 0) r.plus.push({ zone: zone(q.exercice_id) || stop(`Ajout sans zone : ${q.exercice_id}`), plus: d, rang: rang(q), apres: A[Math.max(0, B.indexOf(q) - 1)]?.exercice_id }); } for (const q of A) if (!B.some((x) => x.exercice_id === q.exercice_id)) r.moins.push(q.exercice_id); return r; };
      const e1 = ecarts('standard', 'priorite'), e2 = ecarts('epaule_genou', 'epaule_genou_priorite');
      return { code: s0.code, nom: s0.nom, jambes: s0.jambes_lourdes, ...(s0.facultative ? { facultative: true } : {}), exercices: exs, ajouts: { sans_epaule: e1, avec_epaule: e2 } };
    });
  }
  return { id: p.id, nom: p.nom, jours: p.jours, calendrier: p.calendrier_sans_sport, calendrier_sport: p.calendrier_1_sport.jours_apres_sport, semaines };
});
// Beaucoup de variantes sont identiques : chaque liste n'est écrite qu'une fois.
const listes = [], index = new Map();
for (const p of programmes) for (const w of Object.values(p.semaines)) for (const s of w) for (const v of BASES) { const k = JSON.stringify(s.exercices[v]); if (!index.has(k)) { index.set(k, listes.length); listes.push(s.exercices[v]); } s.exercices[v] = index.get(k); }
const ech = pr.echauffements[0];
ecrire('programmes.json', { colonnes: COL, duree: { ...pr.modele_duree, note: 'mouvement principal = exercice chargé, repos de 120 s. Arrondi à 5 min. Cardio et vestiaire en plus.' }, listes, programmes, echauffement_sport: { nom: ech.nom, duree_min: ech.duree_min, quand: ech.quand, blocs: ech.blocs.map((b) => ({ nom: b.nom, duree_min: b.duree_min, exercices: (b.exercices || []).map((q) => ({ id: q.exercice_id, nom: q.nom, dose: q.dose })) })) } });

/* ---------- Muscles ---------- */
ecrire('muscles.json', { comptage: { serie_directe: mu.comptage.serie_directe, serie_indirecte: mu.comptage.serie_indirecte }, sport: ['quadriceps', 'ischios', 'fessiers', 'adducteurs', 'mollets'], muscles: mu.muscles.map(({ id, nom, vue, dose_semaine }) => ({ id, nom, vue, dose_semaine })), compteurs_non_visibles: mu.compteurs_non_visibles.map(({ id, nom, dose_semaine }) => ({ id, nom, dose_semaine })) });

/* ---------- Décisions de l'app qui l'emportent sur le savoir d'origine ----------
   Les fichiers des experts peuvent dater d'avant une décision. Ces lignes la gardent, peu importe ce qu'ils disent, et l'écriture s'arrête si un verrou revenait. */
const DECISIONS = { autre_condition: { effet: ['aucune_cible_liquides'], message: 'Si un professionnel te suit, montre-lui ton plan à l’occasion.' } }; // cœur, tension, autre suivi : un rappel, jamais un verrou
const VERROUS = ['aucun_deficit', 'aucune_cible', 'mode_sans_calories', 'aucun_cyclage_glucides'], drapeaux = rn.drapeaux.map((d) => ({ ...d, ...DECISIONS[d.id] }));
for (const id of Object.keys(DECISIONS)) { const d = drapeaux.find((x) => x.id === id) || stop(`Drapeau absent : ${id}`); if (d.effet.some((x) => VERROUS.includes(x))) stop(`Verrou interdit sur ${id}`); }
for (const [id, x] of [['trouble_alimentaire', 'aucune_cible'], ['maladie_renale', 'aucune_cible'], ['grossesse_allaitement', 'aucune_cible'], ['moins_18', 'aucune_cible'], ['diabete_traite', 'aucun_deficit'], ['poids_insuffisant', 'aucun_deficit']]) if (!drapeaux.find((d) => d.id === id)?.effet.includes(x)) stop(`Protection perdue : ${id}, ${x}`);

/* ---------- Règles : paramètres lus par le code, messages et renvois vers les sources ---------- */
const P = (id) => nut(id).parametres, C = (id) => regle(id).calcul;
const msg = Object.fromEntries([...re.regles, ...rn.regles, ...rn.drapeaux].filter((r) => r.message).map((r) => [r.id === 'plateau' ? (rn.regles.includes(r) ? 'plateau_poids' : 'plateau_force') : r.id, r.message]));
// Seuls les messages lus par l'app sont gardés. Les autres restent dans sources.json, pour la page « Sources ».
const LUS = ['arret_urgence', 'arret_etourdissement', 'commotion', 'rhabdo', 'douleur_vive', 'douleur_articulation', 'epaule_urgence', 'genou_urgence', 'depistage_oui', 'maladie', 'peau_et_muscle', 'seance_facultative', 'articulation_depart', 'depart_debutant', 'absence_1_sem', 'absence_2_sem', 'absence_4_sem', 'allegement', 'etat_du_jour', 'sport_lendemain', 'sport_veille'], messages = Object.fromEntries(LUS.map((k) => [k, msg[k] || stop(`Message absent : ${k}`)]));
ecrire('regles.json', {
  entrainement: {
    plafond_semaine: C('volume_cible').plafond_semaine, jours_max: 6, montee: { moitie: 3, total: 5 },
    debut: { semaines: 2, rir: C('depart_debutant').rir_ajout, rir_min: C('rir_cible').debut },
    progression: { reps_plus_max: 6, baisse: 0.9 }, approches: C('echauffement').approches,
    absence: { court: { rir: C('absence_1_sem').rir_ajout }, moyen: { charge: C('absence_2_sem').facteur_charge, series: C('absence_2_sem').facteur_series, jours: 7 }, long: { charge: C('absence_4_sem').facteur_charge, series: C('absence_4_sem').facteur_series, jours: 14 }, recalibrer: 56 },
    allegement: { semaines: 6, series: C('allegement').facteur_series, charge: C('allegement').facteur_charge[0], rir: C('allegement').rir_ajout, report: C('allegement').reportable_semaines },
    forme: { seuil: 2, series: C('etat_du_jour').facteur_series, rir: C('etat_du_jour').rir_ajout }, maladie: { series: C('maladie').premiere_seance.facteur_series, rir: C('maladie').premiere_seance.rir_ajout },
    lendemain_sport: { series: C('sport_lendemain').si_jambes.facteur_series, rir: C('sport_lendemain').si_jambes.rir_ajout },
    force: { reps_max: 10, rir_max: 3 }, ajout_volume: { semaines: 4, series: C('ajout_volume').ajout_series, delai: C('ajout_volume').delai_min_semaines },
    cardio: { cible: C('cardio_dose').cible }, repos: 120,
    deblocage: { paliers: ar.deblocage.paliers.map((q) => ({ nom: q.nom, charge: q.facteur_charge, rir: q.rir, series: typeof q.series === 'number' ? q.series : null })), reussites: ar.deblocage.avancer.seances_reussies, douleur_max: ar.deblocage.avancer.douleur_max, pause_jours: 14 },
  },
  nutrition: {
    sexe: P('depense_repos').constante_sexe, quotidien: P('depense_totale').nap_base, nap_heure: P('depense_totale').nap_par_heure, nap_max: P('depense_totale').nap_max, marge: P('depense_totale').marge_pct / 100,
    deficit: P('deficit').deficit_pct, deficit_max: P('deficit').deficit_max_kcal, prudent: P('deficit').deficit_prudent, imc_deficit: P('deficit').imc_min_deficit, stabilisation: P('grande_perte_recente').facteur_depart, surplus: P('grande_perte_recente').surplus_max_pct,
    plancher: P('plancher_calorique').plancher_sexe, seuil_maintien: P('plancher_calorique').seuil_maintien, ref: P('poids_reference'), prot: P('proteines'), prises: P('repartition_proteines'), lipides: P('lipides'), glucides_min: P('glucides').minimum_g, jour: P('glucides_par_jour'), fibres: P('fibres'),
    rythme: P('rythme_perte'), adaptatif: P('ajustement_adaptatif'), rapide: P('perte_trop_rapide').ajout_kcal, plateau: P('plateau'), recomposition: P('recomposition'), peau: P('peau_relachee'), pause: P('pause_maintien'), eau_jours: P('nouveau_depart_eau').suspension_jours,
    drapeaux: Object.fromEntries(drapeaux.map((d) => [d.id, { effet: d.effet, message: d.message }])),
  },
  messages,
  douleur: ar.douleur.pendant,
  articulations: [
    { id: 'epaule', nom: 'Épaule', module: true, zone: 'epaule' }, { id: 'genou', nom: 'Genou', module: true, zone: 'genou' }, { id: 'coude', nom: 'Coude', zone: 'coude_poignet' }, { id: 'poignet', nom: 'Poignet', zone: 'coude_poignet' },
    { id: 'dos', nom: 'Bas du dos', sansCote: true, zone: 'bas_dos' }, { id: 'hanche', nom: 'Hanche', zone: 'hanche' }, { id: 'cheville', nom: 'Cheville', zone: 'cheville' },
  ],
});

/* ---------- Repas et aliments mis en avant : les valeurs restent celles de foods.json. corrections.mjs passe après les fichiers de l'expert ---------- */
const foods = JSON.parse(fs.readFileSync(path.join(sortie, 'foods.json'), 'utf8')), codes = new Map(foods.foods.map((f) => [f[0], f])), fiche = (c) => codes.get(c) || stop(`Code absent de foods.json : ${c}`);
const parId = Object.fromEntries(al.aliments.map((a) => [a.id, a])), code = (id) => { const c = parId[id].fcen.code; return K.REMPLACE[c]?.par || c; };
for (const a of al.aliments) { const f = fiche(a.fcen.code); if (Math.abs(f[4] - a.pour_100g.kcal) > 1.5) console.warn('Énergie différente :', a.id, f[4], a.pour_100g.kcal); }
const R = { dejeuner: 'dej', repas: 'din', collation: 'col' }, total = (items) => [4, 5, 6, 7, 8].map((c) => items.reduce((s, [k, g]) => s + ((fiche(k)[c] || 0) * g) / 100, 0));
// Groupe de l'aliment qui apporte le plus de protéines : deux idées de suite n'ont pas la même.
const principal = (items) => fiche([...items].sort((a, b) => fiche(b[0])[5] * b[1] - fiche(a[0])[5] * a[1])[0][0])[3];
ecrire('repas-modeles.json', { repas: rp.repas.map((r) => { const items = r.ingredients.map((i) => [code(i.aliment_id), i.g]), t = total(items); if (Math.abs(t[0] - r.totaux.kcal) > 8) console.warn('Total différent :', r.id, Math.round(t[0]), r.totaux.kcal); return { id: r.id, nom: r.nom, r: R[r.type] || stop(r.type), items, t: t.map((v) => Math.round(v)), pr: principal(items), min: r.temps_min, tags: r.etiquettes, allergenes: r.allergenes, note: r.preparation }; }) });
// t : une portion, à une décimale. Une fibre non mesurée compte pour zéro et le dit.
ecrire('recettes.json', { recettes: RECETTES.map(({ gras, ...r }) => { const items = r.ingredients.map(([c, g]) => [c, g]), t = total(items).map((v) => Math.round((v / r.portions) * 10) / 10), x = gras && r.ingredients.find(([c]) => c === items[0][0]), plus = gras && Math.round(((fiche(gras.code)[4] - fiche(x[0])[4]) * x[1]) / 100 / r.portions / 10) * 10; return { ...r, t, pr: principal(items), ...(gras ? { noteKcal: gras.texte.replace('{n}', plus) } : {}) }; }) });
const vieux = fs.existsSync(path.join(sortie, 'courants.json')) ? JSON.parse(fs.readFileSync(path.join(sortie, 'courants.json'), 'utf8')).aliments : [], liste0 = [...al.aliments.map((a) => { const q = K.REMPLACE[a.fcen.code]; return [q?.par || a.fcen.code, q?.nom || a.nom, Math.round(a.portions.find((p) => p.defaut).g), q?.syn || a.synonymes.join(', ')]; }), ...K.AJOUTS], pris = new Set([...liste0.map((c) => c[0]), ...Object.keys(K.REMPLACE).map(Number)]);
for (const c of liste0) fiche(c[0]);
// Les anciens raccourcis que l'expert ne couvre pas servent encore à la recherche. Ils restent, après les siens.
ecrire('courants.json', { note: 'Raccourcis vers des codes du FCÉN : code, nom court, portion de départ en grammes, synonymes. Les valeurs viennent toutes de foods.json. Écrit par tools/build-savoir.mjs.', notes: K.NOTES, aliments: [...liste0, ...vieux.filter((c) => !pris.has(c[0]) && !K.RETIRES[c[0]])].filter((c) => !K.RETIRES[c[0]]).map(([c, n, g, s]) => { const y = [K.SYNONYMES[c] && !(s || '').includes(K.SYNONYMES[c]) ? K.SYNONYMES[c] : '', s].filter(Boolean).join(', '); return y ? [c, n, g, y] : [c, n, g]; }) });

/* ---------- Sources ---------- */
const src = (o) => Object.fromEntries(Object.entries(o).map(([k, s]) => [k, [s.titre, s.url, s.extrait_retenu || s.appui]])), LIB = { securite: 'Sécurité', programme: 'Choix du programme', volume: 'Volume', intensite: 'Effort et repos', progression: 'Progression', recuperation: 'Récupération', cardio: 'Cardio', sport: 'Sport', articulations: 'Articulations', depense: 'Dépense', calories: 'Calories', proteines: 'Protéines', lipides: 'Lipides', glucides: 'Glucides', fibres: 'Fibres', hydratation: 'Hydratation', moment: 'Moment des repas', adaptatif: 'Ajustement', supplements: 'Suppléments', affichage: 'Affichage' };
const liste = (l, k) => l.map((r) => ({ id: r.id, th: LIB[r.theme] || r.theme, m: r.message || r.note || '', c: r.confiance, s: r[k] || [] }));
ecrire('sources.json', { niveaux: rn.niveaux_confiance, entrainement: { regles: liste(re.regles, 'source'), sources: src(re.sources) }, nutrition: { regles: liste(rn.regles, 'sources'), sources: src(rn.sources) }, aliments: { ...K.journal((c) => fiche(c)[1]), cuisson: SECURITE } });
