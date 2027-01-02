import { S, D, bilan, corps, mettre, uid, ecrireActif, ecrireReglages, ecrireJour, uP, contexte, preparer, semaine, semaineVue, sansCal, jourDe } from '../store.js';
import { prevoir as prevoirCopie, seanceFinie } from './drive.js';
import { agir, app, gagner } from '../app.js';
import { e, ic, bouton, nb, pl, jauge, feuille, avis, relogerAvis, fondre, pasEcrit, demander, confirmer, unefois, $ } from '../ui.js';
import { couche } from '../pile.js';
import { cle, plus, chrono, relatif, dire, lundi } from '../dates.js';
import { deKg, versKg, rm, meilleur, derniere, typeRecord, nbRecords, repsRecord, volume, nbSeries, allure } from '../calc.js';
import { retour, son, calme, ressort, NET } from '../fx.js';
import { compte, record, corpsComplet, finScenes } from '../hud.js';
import { ecusson } from './niveau.js';
import { Corps, ZONES } from '../corps.js';
import * as E from '../entrainement.js';
import { morpher } from '../morphe.js';
import * as G from '../gestes.js';
import { bande } from './plan.js';
import { texteArret } from '../coach.js';
const EQ = { barre: 'Barre', barre_hexagonale: 'Barre hexagonale', halteres: 'Haltères', machine: 'Machine', poulie: 'Poulie', poids_du_corps: 'Poids du corps', elastique: 'Élastique' };
const P = (kg) => `${nb(deKg(kg, uP()), 1)} ${uP()}`, ART = () => D.regles.articulations;
export const nomArt = (k) => { const [a, c] = k.split('-'), n = ART().find((x) => x.id === a)?.nom || a, f = ['Épaule', 'Hanche', 'Cheville'].includes(n); return `${n}${c ? (c === 'g' ? ' gauche' : f ? ' droite' : ' droit') : ''}`; };
export const tonArt = (k) => { const n = nomArt(k).toLowerCase(); return `${/^(genou|coude|poignet|bas)/.test(n) || /^[aeiouéh]/.test(n) ? 'ton' : 'ta'} ${n}`; };
// Prochaine séance : celle d'aujourd'hui, sinon une séance manquée, sinon la suivante. Les charges sont déjà calculées.
export function prochaineCode() { const W = semaine(), auj = cle(), L = E.etatSemaine(W, S.seances, auj), ess = L.some((s) => !s.fac && ['prevu', 'manque'].includes(s.etat)), ok = (s) => s.etat === 'prevu' && (!s.fac || s.oui || !ess); return (L.find((s) => s.d === auj && ok(s)) || L.find((s) => s.etat === 'manque' && !s.fac) || L.find(ok))?.c || null; }
let memoP = null; export function prochaine() { const c = prochaineCode(), b = bilan(); if (!c) return null; if (memoP?.b !== b || memoP.c !== c) { const d = semaine().seances.find((s) => s.c === c)?.d, auj = cle(); memoP = { b, c, p: preparer(c, d > auj ? { auj: d, abs: E.absence(S.seances, auj, D.regles.entrainement), forme: null } : {}) }; } return memoP.p; }
const mesArt = () => S.profil?.articulations || [], zoneDe = (k) => ART().find((a) => a.id === k.split('-')[0])?.zone;
const sensible = (x) => mesArt().find((k) => x.zones_sollicitees?.includes(zoneDe(k)));
const plage = (q) => `${q.n} × ${q.a === q.b ? q.a : `${q.a} à ${q.b}`}${q.sec ? ' s' : ''}`;
const TON = { monte: 'en hausse', baisse: 'on allège un peu', reprise: 'reprise', allege: 'semaine légère', palier: 'amplitude courte', douleur: 'plus léger, après ta douleur', menage: 'plus léger' };
const charge = (q) => { const m = D.exo[q.x].increment?.mode; return q.kg && (m === 'charge' || m === 'assistance') ? `${P(q.kg)}${m === 'assistance' ? ' d’aide' : ''}` : m === 'charge' && q.kg == null ? 'charge à trouver' : ''; };

export function rendu() {
  const b = bilan(), auj = cle(), W = semaine(), et = E.etatSemaine(W, S.seances, auj), c = prochaineCode(), p = prochaine(), l = [...S.seances].reverse().slice(0, 8), prevue = c && et.find((s) => s.c === c), sportAuj = W.sport.includes(auj) && !S.seances.some((s) => s.d === auj && s.type === 'sport'), min = Math.round(E.minutesCardio(S.seances, lundi(auj))), faitAuj = S.seances.some((s) => s.d === auj && s.type === 'muscu');
  const quand = prevue && (prevue.d === auj ? 'Aujourd’hui' : prevue.etat === 'manque' ? `Prévue ${dire(prevue.d, 'semaine')}, encore possible` : `Prévue ${dire(prevue.d, 'semaine')}`), num = contexte().num, pa = E.prochainAllegement(S.profil, S.seances, S.semaines, auj, D.regles.entrainement);
  const { p: prog, sorte } = E.choisir(S.profil, D), autres = prog.semaines[sorte].filter((s) => s.code !== c);
  return `<header class="tete"><h1>Entraînement</h1></header>
  <div class="pad b-pad">${bande(semaineVue(), { chiffres: !sansCal() })}${sansCal() ? '' : '<p class="legende">Glucides du jour, en grammes. Touche une journée pour la changer.</p>'}</div>
  ${S.actif ? '' : pauses()}
  ${S.actif ? `<section class="hero feu"><p>Séance en cours</p><h2>${e(S.actif.nom)}</h2><p class="t" data-chrono="${S.actif.t0}">${chrono((Date.now() - S.actif.t0) / 1000)}</p>${bouton('Reprendre', 'reprendre')}</section>` : p ? `<section class="hero ${prevue.d === auj ? 'feu' : ''}"><p>${quand}, environ ${p.duree} min</p><h2>${e(p.nom)}</h2>${raisons(p)}<ol>${p.exos.filter((q) => !q.ech).map((q) => `<li><span>${e(D.exo[q.x].nom)}</span><b>${plage(q)}</b></li>`).join('')}</ol>${bouton('Préparer la séance', `briefing:${c}`, { v: faitAuj || sportAuj ? 'b2' : 'b1' })}</section>` : E.arrets(S.profil).length ? '' : `<section class="hero"><p>Semaine complète</p><h2>Le reste, c’est du repos</h2><p class="texte">Tes séances sont faites. La suite se place lundi.</p></section>`}
  <div class="duo pad">${bouton('Noter un sport', 'sport', { v: sportAuj ? 'b1' : 'b2' })}${bouton('Noter un cardio', 'cardio', { v: 'b2' })}</div>
  <section class="bloc"><h2>Cardio et sport<span>cette semaine</span></h2><p class="defi"><b>${nb(min)}<small> min</small></b>${min >= 150 ? 'Repère santé atteint' : 'Repère santé : 150 min. Un effort intense compte double.'}</p></section>
  <section class="bloc"><h2>Autres séances</h2>${autres.map((s) => { const x = et.find((q) => q.c === s.code), d = [...S.seances].reverse().find((q) => E.codeDe(q) === s.code); return `<button class="ligne" data-a="briefing:${s.code}"><span><b>${e(s.nom)}</b><small>${x?.fait ? `Faite ${relatif(x.fait.d).toLowerCase()}` : x?.arret ? 'En pause' : s.facultative ? 'Facultative' : x?.etat === 'prevu' ? `Prévue ${dire(x.d, 'semaine')}` : d ? `Dernière fois : ${relatif(d.d).toLowerCase()}` : 'Jamais faite'}</small></span>${ic('droite', 20)}</button>`; }).join('')}<button class="ligne" data-a="libre"><span><b>Séance libre</b><small>Choisis tes exercices au fur et à mesure</small></span>${ic('droite', 20)}</button></section>
  <section class="bloc"><h2>Ton programme<span>semaine ${num}</span></h2><p class="texte petit">${e(prog.nom)}. ${W.allege ? 'Semaine légère en cours : moitié moins de séries, même énergie.' : `Prochaine semaine légère vers le ${dire(pa, 'date')}.`}${S.profil.zones?.length && num < 5 ? ' Le travail en plus sur tes zones monte jusqu’à la semaine 5.' : ''}</p>${W.allege ? '<button class="lien" data-a="alleger:0">Revenir à une semaine normale</button>' : '<button class="lien" data-a="alleger:1">Alléger cette semaine</button>'}${blocages()}</section>
  <section class="bloc"><h2>Journal</h2>${l.length ? l.map((s) => `<button class="ligne" data-a="voir-seance:${e(s.id)}"><span><b>${e(s.nom)}</b><small>${relatif(s.d)} · ${Math.round((s.t1 - s.t0) / 6e4)} min</small></span><em>${s.type === 'muscu' ? `${nb(nbSeries(s))}<small>séries</small>` : s.cardio?.km ? `${nb(s.cardio.km, 1)}<small>km</small>` : `${nb(+s.rpe || 0)}<small>effort sur 10</small>`}</em></button>`).join('') : '<p class="rien">Tes séances terminées apparaîtront ici.</p>'}</section>`;
}
// Régions en pause : le message reste ici jusqu'à ce que la personne relance.
const pauses = () => Object.entries(S.profil.arrets || {}).map(([k, a]) => { const q = texteArret(k, a, D); return `<section class="hero"><p>Depuis ${relatif(a.d).toLowerCase().replace('aujourd\'hui', 'aujourd’hui')}</p><h2>${q.t}</h2><p class="texte">${e(q.s)}</p><div class="${q.act.length > 1 ? 'duo' : ''}">${q.act.map(([t, x], i) => bouton(t, x, { v: i || E.arretRecent(a, S.seances) ? 'b2' : 'b1' })).join('')}</div></section>`; }).join('');
const cause = (g) => (g.pire ? 'c’était pire le lendemain' : g.signal === 'urgence' ? 'tu as noté un signe d’urgence' : g.signal ? 'tu as noté un signe d’instabilité' : `tu as noté une douleur de ${g.n} sur 10`);
// Pourquoi la séance est allégée, articulation par articulation.
const motGarde = (g) => { const t = tonArt(mienne(g.a)); return g.etape ? `Ça va mieux pour ${t}. On remet des séries, pas encore de charge.` : `On ménage ${t} : moins de séries et plus léger, parce que ${cause(g)}.`; };
const mienne = (a) => (a.includes('-') ? a : mesArt().find((k) => k.split('-')[0] === a) || a);
const raisons = (p) => { const l = [...(p.gardes || []).map(motGarde), ...[...new Set(p.raisons)].map((r) => D.messages[r] || '')]; return l.length ? `<ul class="raisons">${l.map((t) => `<li>${e(t)}</li>`).join('')}</ul>` : ''; };
const gardeEpaule = () => E.gardes(S.seances, D).epaule, attente = (g) => (g.jusque > cle() ? `On attend jusqu’au ${dire(g.jusque, 'date')} avant d’aller plus loin.` : 'On attend deux séances sans douleur avant d’aller plus loin.');
function blocages() {
  const c = E.candidats(S.profil, D, cle()), deb = Object.entries(S.profil.debloques || {}).filter(([, q]) => q.palier > 0); if (!c.length && !deb.length) return ''; const g = gardeEpaule();
  return `<h3>Exercices d’épaule à débloquer</h3>${g ? `<p class="texte petit">Ton épaule a réagi récemment. ${attente(g)}</p>` : ''}${deb.map(([x, q]) => `<button class="ligne" data-a="fiche:${x}"><span><b>${e(D.exo[x].nom)}</b><small>${q.palier > 3 ? 'Débloqué' : `Palier ${q.palier} sur 3, ${D.regles.entrainement.deblocage.paliers[q.palier - 1].nom.toLowerCase()} · ${q.ok || 0} réussite sur 2`}</small></span>${ic('droite', 20)}</button>`).join('')}${(g ? [] : c).map((x) => `<button class="ligne" data-a="fiche:${x}"><span><b>${e(D.exo[x].nom)}</b><small>Remplacé pour l’instant</small></span>${ic('droite', 20)}</button>`).join('')}`;
}

/* ---------- Fiche d'un exercice ---------- */
function fiche(id) {
  const x = D.exo[id], ev = E.aEviter(x, S.profil), act = E.enDeblocage(S.profil), deb = S.profil.debloques?.[id], repos = deb?.pause > cle() || !!gardeEpaule(), pr = Object.entries(x.prudence || {}).filter(([k]) => E.aModule(S.profil, k)), m = x.increment?.mode, u = uP();
  const f = feuille(() => `<p class="officiel">${EQ[x.equipement] || ''} · ${x.muscles_principaux.map((q) => D.nomMuscle[q]).join(', ')}</p><ol class="consignes">${x.consignes.map((q) => `<li>${e(q)}</li>`).join('')}</ol><h3>Erreur fréquente</h3><p class="texte">${e(x.erreur_frequente)}</p>${pr.map(([k, q]) => `<h3>Pour ${tonArt(mesArt().find((z) => z.startsWith(k)))}</h3><p class="texte">${e(q.variante || '')}</p>`).join('')}${m === 'charge' ? `<button class="ligne-champ" data-pasx><span>Plus petit saut de charge</span><b>${nb(E.pasDe(x, u, S.reglages.pas), 1)} ${u}</b></button>` : ''}${ev ? `<p class="texte petit">${motDeblocage(id)}</p>${bouton('Débloquer cet exercice', `debloquer:${id}`, { x: act || repos ? 'disabled' : '' })}` : deb?.palier > 0 ? `<h3>Déblocage</h3><p class="texte petit">${deb.palier > 3 ? 'Débloqué. Une douleur le ferait reculer d’un palier.' : `Palier ${deb.palier} sur 3 : ${D.regles.entrainement.deblocage.paliers[deb.palier - 1].nom.toLowerCase()}.`}</p><div class="${deb.palier > 1 ? 'duo' : ''}">${deb.palier > 1 ? bouton('Reculer d’un palier', `palier:${id}|recul`, { v: 'b2' }) : ''}${bouton('Garder le remplaçant', `palier:${id}|stop`, { v: 'b2' })}</div>` : ''}`, { titre: e(x.nom) });
  f.el.addEventListener('click', async (v) => { const t = v.target.closest('button'); if (!t) return; if ('pasx' in t.dataset) { const n = await demander({ titre: 'Plus petit saut', unite: u, valeur: E.pasDe(x, u, S.reglages.pas), min: 0.5, max: 50 }); if (n) { await ecrireReglages({ pas: { ...(S.reglages.pas || {}), [id]: n } }); f.maj(); } } else if (t.dataset.a) f.fermer(); });
}

const motDeblocage = (x) => { const act = E.enDeblocage(S.profil), p = S.profil.debloques?.[x]?.pause, g = gardeEpaule(); return g ? `Ton épaule a réagi récemment. ${attente(g)}` : act && act !== x ? `Termine d’abord les paliers de ${e(D.exo[act].nom)} : un seul exercice à la fois.` : p > cle() ? `Au repos jusqu’au ${dire(p, 'date')}. Son remplaçant travaille les mêmes muscles.` : 'Trois paliers, de l’amplitude courte à la charge normale. Tu peux revenir en arrière.'; };
// Un exercice qui ouvre beaucoup l'épaule passe toujours par le palier 1, peu importe d'où on le choisit.
async function parPaliers(x) {
  const act = E.enDeblocage(S.profil), libre = !act && !gardeEpaule() && !(S.profil.debloques?.[x]?.pause > cle()), P1 = D.regles.entrainement.deblocage.paliers[0]; if (!libre) { await confirmer({ titre: e(D.exo[x].nom), texte: motDeblocage(x), oui: 'Compris', non: 'Retour' }); return false; }
  if (!(await confirmer({ titre: e(D.exo[x].nom), texte: `Cet exercice ouvre beaucoup l’épaule. On commence au palier 1 : amplitude courte, ${P1.series} séries légères. Deux séances sans douleur font avancer.`, oui: 'Commencer', non: 'Choisir autre chose' }))) return false; return (await G.debloquer(x)) !== false;
}

/* ---------- Préparation ---------- */
const FORME = ['À plat', 'Bof', 'Correct', 'Bien', 'En feu'];
function briefing(code) {
  const auj = cle(); let courte = false, p = preparer(code, { courte: 0 }), subst = {}; if (!p) return; const refaire = () => { p = preparer(code, { courte: courte ? 45 : 0 }); p.exos = p.exos.map((q) => (subst[q.base] && subst[q.base] !== q.x ? adapter(q, subst[q.base]) : q)); };
  const W = semaine(), sportAuj = W.sport.includes(auj);
  const li = (q, i) => { const x = D.exo[q.x]; return `<li class="rang"><button class="ligne" data-fiche="${q.x}"><span><b>${e(x.nom)}</b><small>${plage(q)}${charge(q) ? ` · ${charge(q)}` : ''}${TON[q.ton] ? `, ${TON[q.ton]}` : ''}</small>${q.palier ? `<small class="sens">Palier ${q.palier} : ${q.palierNom.toLowerCase()}</small>` : q.variante ? `<small>${e(q.variante)}</small>` : ''}${q.pour ? `<small class="sens">Remplace ${e(D.exo[q.pour.x].nom)}, ${q.pour.attente ? `le temps que ${tonArt(mienne(q.pour.a))} se calme` : q.pour.n >= 5 ? `douleur ${q.pour.n} sur 10` : 'articulation instable'}</small>` : ''}${q.cote ? `<small>Commence par le côté ${q.cote}</small>` : ''}</span></button><button class="ib" data-ech="${i}" aria-label="Remplacer ${e(x.nom)}">${ic('echange')}</button></li>`; };
  const f = feuille(() => { const fo = jourDe(auj)?.forme; if (!p.exos.some((q) => !q.ech)) return `<p class="texte">${p.pause.map((k) => e(texteArret(k, S.profil.arrets[k], D).s)).join(' ')} Il ne reste aucun exercice dans cette séance.</p>${bouton('Fermer', 'fermer-feuille')}`; return `<p class="texte">${p.exos.length} exercices, ${p.exos.reduce((a, q) => a + q.n, 0)} séries, environ ${E.duree(p.exos, D)} minutes.${p.fac ? ` ${e(D.messages.seance_facultative)}` : ''}</p>${sportAuj ? `<p class="mise">${ic('info', 20)}<span>${p.jambes ? 'Jour de sport : garde tes jambes. Choisis un autre jour si tu peux.' : 'Jour de sport : reste court, et laisse quelques heures entre les deux.'}</span></p>` : ''}${p.pause.length ? `<p class="mise">${ic('info', 20)}<span>${p.pause.map((k) => e(texteArret(k, S.profil.arrets[k], D).s)).join(' ')} Les exercices qui la sollicitent sont retirés.</span></p>` : ''}${raisons(p)}<h3>Ta forme aujourd’hui</h3><div class="forme" role="group" aria-label="Forme de 1 à 5, sommeil, énergie et courbatures ensemble">${FORME.map((n, i) => `<button data-f="${i + 1}" class="${fo === i + 1 ? 'actif' : ''}" aria-pressed="${fo === i + 1}"><i style="--h:${8 + i * 6}px"></i>${n}</button>`).join('')}</div>${['ech', ''].map((k) => { const l = p.exos.map((q, i) => [q, i]).filter(([q]) => !!q.ech === !!k); return l.length ? `<h3>${k ? 'Échauffement' : 'Séance'}</h3><ul>${l.map(([q, i]) => li(q, i)).join('')}</ul>` : ''; }).join('')}<button class="bascule" role="switch" aria-checked="${courte}" data-courte><span><b>Version courte</b><small>45 minutes, on garde l’essentiel</small></span><i></i></button><div class="collant-bas">${bouton('Lancer la séance', 'lancer', { x: S.actif ? 'disabled' : '' })}</div>`; }, { titre: e(p.nom), plein: true });
  f.el.addEventListener('click', async (v) => {
    const t = v.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.f) { retour('cran'); await ecrireJour(auj, { forme: +d.f }); refaire(); f.maj(); } else if ('courte' in d) { retour('touche'); courte = !courte; refaire(); f.maj(); } else if (d.fiche) { retour('touche'); fiche(d.fiche); }
    else if (d.ech) {
      const q = p.exos[+d.ech], n = await choisirExo(q.x, q.base); if (!n) return; const av = D.exo[q.x].muscles_principaux; if (n === q.base && S.profil.remplace?.[n]) { delete subst[n]; await G.remplacer(n, null); refaire(); f.maj(); avis('L’exercice prévu est de retour'); app.maj(); return; }
      subst[q.base] = n; refaire(); f.maj(); const perdu = av.filter((m) => D.muscle[m] && !D.exo[n].muscles_principaux.includes(m)).map((m) => D.nomMuscle[m].toLowerCase()); avis(`Remplacé pour cette séance${perdu.length ? `. Moins de travail pour : ${perdu.join(', ')}` : ''}`, { action: 'Toujours', faire: async () => { await G.remplacer(q.base, n); delete subst[q.base]; refaire(); f.maj(); app.maj(); } });
    }
    else if (d.a === 'lancer') { v.stopPropagation(); f.fermer(); if (!calme()) await pause(200); await compte(p.nom); demarrerSeance(p.nom, p.exos, { c: code, vol: E.volumeExos(preparer(code, { courte: courte ? 45 : 0 }).exos, D.exo), ...(p.allege ? { allege: true } : {}), ...(p.reprise ? { reprise: true } : {}), ...(p.legere ? { legere: true } : {}), ...(courte ? { courte: true } : {}) }); }
  });
}
const adapter = (q, x) => E.adapter(S.profil, D, q, x, { seances: S.seances, u: uP(), pas: S.reglages.pas });
const mieux = (l, sec) => { const s = [...l].sort((a, b) => b.kg - a.kg || b.r - a.r)[0]; return sec ? `${s.r} s` : s.kg ? `${P(s.kg)} × ${s.r}` : `${s.r} rép.`; };
const simple = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// de : l'exercice à l'écran. base : celui du programme, offert en premier si un autre a pris sa place. zone : l'articulation à épargner.
function choisirExo(de, base, zone) {
  return new Promise((res) => {
    const P = S.profil, prevu = base && base !== de && D.exo[base], gene = new Set(D.exercices.filter((x) => E.douleurExo(x.id, S.seances, D.exo)?.ecarte).map((x) => x.id)), note = (x) => (E.enPause(x, P) ? 9 : E.aEviter(x, P) ? 4 : 0) + (zone && x.zones_sollicitees?.includes(zone) ? 2 : 0) + (gene.has(x.id) ? 1 : 0) + (E.permis(x, P, D) ? 0 : 5), rang = (a, b) => note(a) - note(b);
    let q = ''; const sugg = de ? D.exo[de].substituts.map((i) => D.exo[i]).filter((x) => x && x !== prevu).sort(rang) : [];
    const li = (x) => { const pa = E.enPause(x, P); return `<li><button class="ligne" data-x="${x.id}" ${pa ? 'disabled' : ''}><span><b>${e(x.nom)}</b><small>${EQ[x.equipement] || ''} · ${x.muscles_principaux.map((m) => D.nomMuscle[m]).join(', ')}</small>${pa ? '<small class="sens">En pause pour l’instant</small>' : E.aEviter(x, P) ? '<small class="sens">Ouvre beaucoup l’épaule : commence au palier 1</small>' : gene.has(x.id) ? '<small class="sens">Douleur notée la dernière fois</small>' : sensible(x) ? `<small class="sens">Sollicite ${tonArt(sensible(x))}</small>` : ''}</span></button></li>`; };
    const liste = () => { if (q) { const l = D.exercices.filter((x) => simple(q).split(/\s+/).every((m) => simple(`${x.nom} ${x.nom_fr}`).includes(m))); return l.length ? `<ul>${l.map(li).join('')}</ul>` : '<p class="rien">Aucun exercice de ce nom.</p>'; } return `${prevu ? `<h3>Prévu au programme</h3><ul>${li(prevu)}</ul>` : ''}${sugg.length ? `<h3>Suggestions</h3><ul>${sugg.map(li).join('')}</ul>` : ''}<h3>Tous les exercices</h3><ul>${D.exercices.filter((x) => !sugg.includes(x) && x !== prevu && x.id !== de).sort(rang).map(li).join('')}</ul>`; };
    const f = feuille(() => `<div class="collant"><label class="champ">${ic('chercher', 22)}<input id="cherche-x" type="search" autocomplete="off" placeholder="Chercher un exercice" aria-label="Chercher un exercice"></label></div><div class="resultats">${liste()}</div>`, { titre: de ? 'Remplacer par' : 'Choisir un exercice', plein: true, surFermer: (v) => res(v ?? null) });
    f.el.addEventListener('input', (v) => { q = v.target.value.trim(); $('.resultats', f.el).innerHTML = liste(); }); f.el.addEventListener('click', async (v) => { const t = v.target.closest('[data-x]'); if (!t || t.disabled) return; retour('touche'); const x = t.dataset.x; if (E.aEviter(D.exo[x], S.profil) && !(await parPaliers(x))) return; f.fermer(x); });
  });
}

/* ---------- Séance en cours ---------- */
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
let quitterPile = null, M = null, C = null, gros = null, finNote = null, noteT = 0, cleBas = '', cleRep = '', bascule = 0, neuve = null, avantX = 0, verrou = null, tic = null, saisie = { kg: 0, r: 8 }, fini = false, dernierTic = -1;
const A = () => S.actif, Q = () => A().plan[A().i], EX = () => A().exos[A().i], jourS = () => cle(new Date(A().t0)), corpsS = () => corps(jourS()); // la séance compte pour la semaine où elle a commencé, même passé minuit
// En séance, un refus d'écriture n'arrête rien : la séance reste en mémoire et la prochaine série réessaie.
const sauver = async () => { try { await ecrireActif(A()); } catch (x) { pasEcrit(x); } };
const vide = (q) => ({ x: q.x, s: [], ok: false, n: q.n, a: q.a, b: q.b, cible: q.rir ?? 2, ...(q.ech ? { ech: true } : {}), ...(q.palier ? { palier: q.palier } : {}), ...(q.garde ? { garde: true } : {}) });
async function demarrerSeance(nom, pl, plus = {}) { await ecrireActif({ id: uid(), nom, ...plus, t0: Date.now(), plan: pl, exos: pl.map(vide), i: 0, reposFin: 0, repos: 0, douleur: [] }); app.maj(); ouvrirMission(); if (!pl.length) ajouterExo(); }
function defaut() {
  const q = Q(); if (!q) return; const x = D.exo[q.x], deja = EX().s, d = derniere(S.seances, q.x), u = uP(), s = deja.at(-1) || d?.s[0];
  saisie = deja.length ? { kg: s.kg, r: s.r } : q.kg != null ? { kg: q.kg, r: q.r || q.a } : s ? { kg: s.kg, r: s.r } : { kg: x.increment?.mode === 'charge' ? versKg(E.pasDe(x, u, S.reglages.pas) * 2, u) : 0, r: q.a + 2 };
}
const pas = (x) => E.pasDe(x, uP(), S.reglages.pas);
const verrouiller = async () => { try { verrou = await navigator.wakeLock?.request('screen'); } catch { verrou = null; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && M) verrouiller(); });
// Lumière de la semaine sur le corps, en or si elle est complète.
const eclairer = (anime = true) => { const W = corpsS(); C?.lumiere(W.A, anime); C?.dorer(W.complet ? 1 : 0, anime ? 700 : 0); };
export function ouvrirMission() {
  if (!A() || M) return; M = document.createElement('div'); M.className = 'mission'; M.setAttribute('role', 'dialog'); M.setAttribute('aria-label', 'Séance en cours'); document.body.append(M); document.body.classList.add('en-mission'); fini = false;
  M.innerHTML = `<header class="m-tete"><button class="ib" data-a="reduire" aria-label="Réduire la séance">${ic('bas')}</button><div class="m-t"><output>00:00:00</output><span>${e(A().nom)}</span></div><button class="m-fin" data-a="terminer">Terminer</button></header><div class="ligne-temps" aria-label="Séries de la séance"><div class="piste"></div><i class="repere"></i></div><div class="m-corps"><canvas></canvas><div class="m-rep"></div><div class="m-note" role="status"></div></div><div class="m-bas"><div class="m-etat"></div><div class="m-outils"></div></div>`;
  gros = null; cleBas = cleRep = ''; C = new Corps($('canvas', M), { h: 1.3, y: 0.28 }); eclairer(false); C.chargement.catch(() => {});
  M.addEventListener('click', clicMission); verrouiller(); defaut(); dessinerMission(true); relogerAvis(); tic = setInterval(battre, 250); battre(); quitterPile = couche(fermerMission);
  M.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: calme() ? 0 : 420, easing: 'cubic-bezier(.16,1,.3,1)' });
}
export function fermerMission() { if (!M) return; const m = M, c = C; finirNote(); M = null; gros = null; relogerAvis(); clearInterval(tic); verrou?.release?.(); verrou = null; document.body.classList.remove('en-mission'); m.animate([{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: calme() ? 0 : 280, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' }).onfinish = () => { c?.detruire(); m.remove(); }; quitterPile?.(); app.maj(); }
// Un autre onglet a changé ou terminé la séance.
export const suivreSeance = () => { if (M && !A()) fermerMission(); else if (M) { defaut(); eclairer(); dessinerMission(); } else if (A() && !document.hidden) ouvrirMission(); };
function battre() {
  if (!M || !A()) return; $('.m-t output', M).textContent = chrono((Date.now() - A().t0) / 1000); if (!A().reposFin) return;
  const r = (A().reposFin - Date.now()) / 1000; if (r <= 0) { A().reposFin = 0; sauver(); retour('reposFini'); gros = null; defaut(); dessinerMission(); return; }
  const n = Math.ceil(r), o = $('.m-rep output', M), p = $('.m-rep .aig', M); if (o) o.textContent = chrono(n, false); if (n !== dernierTic && n <= 3) retour('tic'); dernierTic = n; if (p) p.style.strokeDashoffset = 1 - r / A().repos;
}
const pisteX = ressort(0, (v) => { const p = M && $('.piste', M); if (p) p.style.transform = `translate3d(${v}px,0,0)`; }, NET);
// Nom du prochain exercice, sans son équipement s'il est long. Le nom complet est écrit en toutes lettres sous le corps et sur la fiche de la série.
const court = (n) => { if (n.length <= 24) return n; const c = n.replace(/\b(barbell|dumbbell|machine|cable)\s+/i, ''); return c[0].toUpperCase() + c.slice(1); };
// Chronologie : un point par série. Seuls l'exercice en cours et le suivant portent leur nom; les autres points restent touchables.
function dessinerPiste(premier) {
  const E = 30, large = M.clientWidth / 2; let x = 0, cour = 0, h = ''; const X0 = [], N = A().plan.map((q, i) => { const f = A().exos[i], n = Math.max(q.n, f.s.length); X0.push(x); for (let s = 0; s < n; s++) { if (i === A().i && s === Math.min(f.s.length, n - 1)) cour = x; h += `<i class="${s < f.s.length ? 'fait' : ''} ${f.s[s]?.pr ? 'pr' : ''} ${neuve?.[0] === i && neuve[1] === s ? 'neuf' : ''}" style="left:${x}px"></i>`; x += E; } x += 22; return n; });
  A().plan.forEach((q, i) => { const act = i === A().i, suiv = i === A().i + 1, l = !suiv ? 0 : Math.min(0, cour + large - 188 - X0[i]); h += `<button class="${act ? 'haut ici' : 'bas'} ${act || suiv ? '' : 'muet'}" data-aller="${i}" aria-label="${e(D.exo[q.x].nom)}" style="left:${X0[i]}px;width:${N[i] * E + 14}px"><span style="transform:translateX(${l}px)">${e(act ? D.exo[q.x].nom : court(D.exo[q.x].nom))}</span></button>`; });
  neuve = null; $('.piste', M).innerHTML = `<b style="width:${Math.max(0, x - 52)}px"></b><b class="passe" style="width:${cour}px"></b>${h}`;
  if (!premier && cour > avantX && !calme()) $('.passe', M).animate([{ transform: `scaleX(${avantX / cour})` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' }); avantX = cour; premier ? pisteX.saut(-cour) : pisteX.vers(-cour);
}
const BAS = ['fessiers', 'quadriceps', 'adducteurs', 'ischios', 'mollets'];
// Muscles montrés pour un exercice : les principaux visibles, sinon les secondaires.
const vises = (x) => { const v = (l) => (l || []).filter((m) => D.muscle[m]), p = v(x.muscles_principaux); return p.length ? p : v(x.muscles_secondaires); };
// Le canevas ne change jamais de taille : seule la caméra bouge. gros : exercice gardé en gros plan pendant que ses muscles s'allument.
const DEBORD = 100; // le corps descend de 100 px derrière le bas de l'écran quand rien ne l'occupe
function cadrerCorps(net) {
  if (!C || !M) return; const m = vises(D.exo[gros || Q().x]), plein = !!A().reposFin && !gros, bas = m.length > 0 && m.every((i) => BAS.includes(i)); C.tourner(m.length > 0 && m.every((i) => D.muscle[i]?.vue === 'arriere'));
  const el = $('.m-corps', M), W = el.clientWidth, H = el.clientHeight + DEBORD, vu = el.clientHeight + (M.classList.contains('couvre') ? 0 : DEBORD), [haut, h0, fx] = plein ? [0.93, 1.96, 0.7] : bas ? [0.26, 1.16, 0.72] : [0.95, 1.12, 0.74], h = (h0 * H) / vu; const v = { h, y: haut - h / 2, x: (W * (0.18 + 0.41 - fx) * h) / H }; if (net) for (const k in v) C.vue[k].saut(v[k]); else C.cadrer(v);
}
const aig = () => M && $('.m-rep .couche:last-child .aig', M);
// Le cercle de repos se trace, puis se vide.
const tracer = () => { if (!calme()) aig()?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0.004 }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' }); };
/* Mot à côté du corps, à la place du cercle de repos : muscle allumé, meilleure série. Jamais par-dessus le corps. */
function noter(html, ms, son1) {
  if (!M || !A()?.reposFin) { retour(son1); return Promise.resolve(); } finirNote(); const n = $('.m-note', M); n.innerHTML = html; retour(son1); M.classList.add('a-note'); n.animate(calme() ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0.25, transform: 'translate3d(0,10px,0) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.16,1,.3,1)' });
  return new Promise((ok) => { finNote = () => { clearTimeout(noteT); finNote = null; n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).onfinish = (v) => { if (!finNote) n.innerHTML = ''; v.target.cancel(); }; ok(); }; noteT = setTimeout(() => finNote?.(), ms); });
}
const finirNote = () => finNote?.();
// Plus rien à faire, ou semaine complète : aucun muscle ne reste en orange.
const toutFait = () => A().exos.every((f, i) => f.ok || f.s.length >= A().plan[i].n), aViser = () => (gros || EX().ok || toutFait() || corpsS().complet ? [] : vises(D.exo[Q().x]));
// Fin du gros plan : la caméra recule et le cercle de repos prend la place du mot.
const relacher = () => { gros = null; if (!M) return; if (A()?.reposFin) M.classList.remove('pres'); const cache = M.classList.contains('a-note'); M.classList.remove('a-note'); if (A() && Q()) { if (cache) { $('.m-rep', M).lastElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 130, fill: 'backwards' }); tracer(); } C.viser(aViser()); cadrerCorps(); } };
// Où en est la série affichée par rapport au record. Partagé par l'écran complet et par chaque cran de + et −.
const viserRecord = (a, q, x, rec, libre) => { const e1 = rm(saisie, q.rir ?? 2), rA = libre && saisie.kg > 0 && x.increment?.mode === 'charge' ? repsRecord([...S.seances, { exos: a.exos }], q.x, saisie.kg) : 0; return { e1, rA, pr: libre && typeRecord(saisie, rec, q.rir ?? 2, rA) }; };
// Jauge vers le record : --v place le curseur, --ch est la chaleur, de 0 (loin) à 1 (marque atteinte).
const jaugeRecord = (v, but) => { const p = Math.min(1, v / (but * 1.15)), ch = Math.max(0, Math.min(1, (v / but - 0.7) / 0.3)); return `<div class="regle" style="--v:${p.toFixed(4)};--ch:${ch.toFixed(3)}"><u></u><i></i><b></b></div>`; };
const motRecord = (q, x, ex, u, charge, { pr, e1, rec, rA }) => (pr === 'reps' ? `${jaugeRecord(saisie.r, rA)}<p>Meilleure série en vue à ${P(saisie.kg)} : ${rA} → ${saisie.r}</p>` : rec && e1 ? `${jaugeRecord(e1, rec.v)}<p>${pr ? `Record en vue : ${P(e1)} estimés` : `Force estimée ${P(e1)}, record ${P(rec.v)}`}</p>` : `<p>${q.regle && !ex.s.length && !q.ech ? e(dit(q, u)) : x.increment?.convention && charge ? e(x.increment.convention[0].toUpperCase() + x.increment.convention.slice(1)) : ''}</p>`);
function dessinerMission(premier) {
  if (!M) return; const a = A(), q = Q(), sec = premier === true; if (!q) { $('.m-outils', M).innerHTML = ''; fondre($('.m-etat', M), `<div class="rien"><p>Aucun exercice dans cette séance.</p>${bouton('Ajouter un exercice', 'exo-plus', { v: 'b2', i: 'plus' })}</div>`, { sec }); cleBas = ''; M.classList.add('couvre'); return; }
  const x = D.exo[q.x], ex = EX(), d = derniere(S.seances, q.x), u = uP(), libre = permisRecord(a, q), rec = x.un_rm_estime_utile && libre ? meilleur([...S.seances, { id: 'ici', exos: a.exos }], q.x) : null, repos = !!a.reposFin;
  if (!repos) { finirNote(); gros = null; M.classList.remove('a-note'); }
  const der = repos && a.exos[a.der], reserve = der && der.rir == null && !der.ech ? `<div class="reserve"><p><span>${e(D.exo[der.x].nom)}</span><em> : il t’en restait combien?</em></p><div>${[0, 1, 2, 3, 4].map((n) => `<button class="puce" data-rir="${n}">${n === 4 ? '4 +' : n}</button>`).join('')}</div></div>` : '';
  M.classList.toggle('au-repos', repos); M.classList.toggle('couvre', !repos); M.classList.toggle('pres', !repos || !!gros); dessinerPiste(sec); C.viser(aViser()); cadrerCorps();
  const n = ex.s.length + 1, tout = toutFait();
  const hr = repos ? `<div class="repos"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" pathLength="1"/><circle class="aig" cx="100" cy="100" r="92" pathLength="1" stroke-dasharray="1"/></svg><div><span>Repos</span><output role="timer">${chrono(Math.ceil((a.reposFin - Date.now()) / 1000), false)}</output></div></div>` : `<div class="m-nom"><p>Série ${n}${n <= q.n ? ` de ${q.n}` : ', en plus'}</p><h2>${e(x.nom)}</h2><dl>${!ex.s.length && q.app?.length ? `<dt>Approche</dt><dd>${q.app.map((o) => `${nb(deKg(o.kg, u), 1)} × ${o.r}`).join(', ')}</dd>` : ''}<dt>Dernière fois</dt><dd>${d ? mieux(d.s, q.sec) : 'première fois'}</dd><dt>Visé</dt><dd>${q.seuil > q.b ? `${q.a} à ${q.seuil}` : `${q.a} à ${q.b}`} ${q.sec ? 's' : 'rép.'}</dd>${q.ech ? '' : `<dt>En réserve</dt><dd>${q.rir ?? 2} ${q.sec ? 'bonnes secondes' : 'rép.'}</dd>`}</dl>${q.cote ? `<p>Côté ${q.cote} en premier</p>` : ''}${q.palier ? `<p class="sens">${e(q.palierNom)}</p>` : ''}</div>`;
  const mode = x.increment?.mode, charge = mode === 'charge' || mode === 'assistance', { e1, rA, pr } = viserRecord(a, q, x, rec, libre);
  const roue = (k, t, val, un) => `<div class="roue"><span>${t}</span><div><button class="gros" data-pas="${k}:-1" aria-label="${t}, moins">${ic('moins', 28)}</button><button class="val" data-val="${k}" aria-label="${t} : ${val}${un ? ` ${un}` : ''}. Touche pour taper, glisse pour régler"><i class="crans"></i><span class="rl">${val}</span><small>${un}</small></button><button class="gros" data-pas="${k}:1" aria-label="${t}, plus">${ic('plus', 28)}</button></div></div>`;
  const outils = `<div class="outils"><button data-a="echanger">${ic('echange', 22)}Remplacer</button><button data-a="douleur">${ic('douleur', 22)}Douleur</button><button data-a="malaise">${ic('alerte', 22)}Malaise</button><button data-a="exo-plus">${ic('plus', 22)}Exercice</button><button data-a="annuler-serie" ${a.exos.some((f) => f.s.length) ? '' : 'disabled'}>${ic('effacer', 22)}Annuler</button></div>`;
  const mot = motRecord(q, x, ex, u, charge, { pr, e1, rec, rA });
  const hb = repos ? `${reserve}<p class="suivant">${tout ? 'Toutes les séries prévues sont faites' : `Ensuite : ${e(x.nom)}, série ${Math.min(n, q.n)}`}</p><div class="trois">${bouton('−15 s', 'repos:-15', { v: 'b2' })}${bouton('+15 s', 'repos:15', { v: 'b2' })}${bouton(tout ? 'Terminer' : 'Passer', tout ? 'terminer' : 'repos-fin')}</div>` : `<p class="geste"><span class="${q.variante ? 'sens' : ''}">${e(E.technique(q, x, n))}</span></p><div class="roues">${charge ? roue('kg', mode === 'assistance' ? 'Assistance' : 'Charge', nb(deKg(saisie.kg, u), 1), u) : ''}${roue('r', q.sec ? 'Durée' : 'Répétitions', saisie.r, q.sec ? 's' : '')}</div><div class="viser ${pr ? 'pr' : ''}">${mot}</div><button class="b b1 geant" data-a="serie"><span>Série faite</span></button><div class="fin-exo">${ex.s.length && !ex.ok ? `<button class="lien centre" data-a="confirmer-exo">Terminer cet exercice maintenant</button>` : ''}</div>`;
  const oz = $('.m-outils', M); morpher(oz, outils); // les outils ne clignotent pas : ils sont hors du fondu
  // Fondu seulement quand l'état change. Une valeur qui change se remplace sur place.
  const cr = `${repos}|${a.i}|${repos ? '' : ex.s.length}`, cb = `${cr}|${repos ? `${!!reserve}|${a.der}` : ''}`;
  if (cr !== cleRep) { fondre($('.m-rep', M), hr, { sec, dy: repos ? 0 : 8, retard: 70 }); if (repos && !M.classList.contains('a-note') && !sec) tracer(); } else if (!repos) morpher($('.m-rep', M).lastElementChild, hr);
  if (cb !== cleBas) { bascule = performance.now(); fondre($('.m-etat', M), hb, { sec }); } else morpher($('.m-etat', M).lastElementChild, hb); if (cb !== cleBas) relogerAvis(); cleRep = cr; cleBas = cb;
}
// Un cran de charge ou de répétitions. Rend false à la butée. La jauge vers le record suit tout de suite; le reste de l'écran attend la fin du geste (poser).
export function cran(k, s) {
  if (!M || !Q() || A().reposFin) return false; const q = Q(), x = D.exo[q.x], u = uP(), v0 = saisie[k]; if (k === 'r') saisie.r = Math.max(1, saisie.r + s * (q.sec ? 5 : 1)); else { const p = pas(x); saisie.kg = versKg(Math.max(0, Math.round((deKg(saisie.kg, u) + s * p) / p) * p), u); }
  const bouge = Math.abs(saisie[k] - v0) > 1e-6, b = $(`[data-val=${k}]`, M), txt = k === 'r' ? String(saisie.r) : nb(deKg(saisie.kg, u), 1), v = $('.couche:not(.sort) .viser', M); dispatchEvent(new CustomEvent('ergol-cran', { detail: { el: b, txt, sens: s, bouge } })); retour('cran'); if (b) $('.rl', b).textContent = txt;
  if (bouge && v) { const a = A(), libre = permisRecord(a, q), rec = x.un_rm_estime_utile && libre ? meilleur([...S.seances, { id: 'ici', exos: a.exos }], q.x) : null, r = viserRecord(a, q, x, rec, libre); v.classList.toggle('pr', !!r.pr); morpher(v, motRecord(q, x, EX(), u, x.increment?.mode === 'charge' || x.increment?.mode === 'assistance', { ...r, rec })); }
  return bouge;
}
export const poser = () => dessinerMission(), vue3d = () => C;
// Appui long sur + ou − : la valeur défile de plus en plus vite.
let repete = null;
addEventListener('pointerdown', (v) => {
  const t = v.target.closest?.('.mission [data-pas]'); if (!t) return; const [k, s] = t.dataset.pas.split(':'); let d = 380;
  const f = () => cran(k, +s);
  const g = () => { f(); d = Math.max(60, d * 0.8); repete = setTimeout(g, d); }; f(); clearTimeout(repete); repete = setTimeout(g, d);
  const fin = () => { clearTimeout(repete); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); setTimeout(dessinerMission, 90); }; addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
});

const permisRecord = (a, q) => !(a.allege || a.reprise || q.ech || q.palier || q.garde?.etape < E.GARDE.calmes || malA(a, q.x));
// Le bouton le plus touché. Tout de suite : son, vibration, onde depuis le muscle, point qui se remplit. Le reste suit sans jamais bloquer.
async function serie() {
  const a = A(), q = Q(), ex = EX(), x = D.exo[q.x], rir = q.rir ?? 2, u = uP(), s = { kg: Math.round(saisie.kg * 1000) / 1000, r: saisie.r, t: Date.now() }, L = [...S.seances, { id: 'ici', exos: a.exos }], avant = x.un_rm_estime_utile ? meilleur(L, q.x) : null, rA = s.kg > 0 && x.increment?.mode === 'charge' ? repsRecord(L, q.x, s.kg) : 0, type = permisRecord(a, q) ? typeRecord(s, avant, rir, rA) : null;
  const grand = type === true && !ex.s.some((o) => o.pr === true), petit = type === 'reps' && !ex.s.some((o) => o.pr), z = vises(x); if (type) s.pr = type; neuve = [a.i, ex.s.length]; ex.s.push(s); retour('serie'); C?.choquer(z, 0.6, 460, 0.85); if (type && !grand && !petit) setTimeout(() => retour('progres'), 120);
  a.repos = q.repos; a.reposFin = Date.now() + q.repos * 1000; const finie = ex.s.length >= q.n && !ex.ok, av = corpsS(), j = a.i; if (finie || petit) { gros = q.x; M.classList.add('a-note'); } if (finie) passerAuSuivant(); defaut(); dessinerMission(); const ecrit = sauver();
  if (grand) { await pause(calme() ? 0 : 220); const c = C?.g?.centre, i = z.map((m) => ZONES.indexOf(m)).filter((k) => k > 0), y = c && i.length ? i.reduce((t, k) => t + c[k * 3 + 1], 0) / i.length : 0.3; await record({ nom: x.nom, de: deKg(avant.v, u), a: deKg(rm(s, rir), u), unite: u, detail: `${P(s.kg)} × ${s.r}`, vue: C, zones: z, cadre: { y: y + 0.02, h: 0.92 }, rendre: () => { if (!M || !C) return; C.viser(aViser()); cadrerCorps(true); C.cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 50, fill: 'backwards' }); } }); }
  if (petit) { if (!calme()) await pause(160); C?.dorerZones(z); C?.choquer(z, 0.7, 700, 1); await noter(`<p>Ta meilleure à ${P(s.kg)}</p><b class="or">${s.r}<small> rép.</small></b><p>Avant : ${rA}</p>`, 1700, 'palier'); C?.dorerZones([]); }
  if (finie) await allumer(j, av); else if (gros || petit) relacher(); await ecrit;
}
// L'exercice est confirmé : on passe au suivant, tout de suite dans les données.
function passerAuSuivant() { const a = A(); EX().ok = true; a.der = a.i; let s = a.exos.findIndex((f, i) => i > a.i && !f.ok); if (s < 0) s = a.exos.findIndex((f) => !f.ok); if (s >= 0) a.i = s; }
async function confirmerExo() { const a = A(), q = Q(), av = corpsS(), j = a.i; if (!a.reposFin) { a.repos = q.repos; a.reposFin = Date.now() + a.repos * 1000; } gros = q.x; M.classList.add('a-note'); passerAuSuivant(); defaut(); dessinerMission(); const ecrit = sauver(); await allumer(j, av); await ecrit; }
// Muscle acquis : rien ne couvre le corps. L'énergie parcourt le muscle; à l'image où elle atteint le bout, l'onde, l'accord, la vibration et le nom tombent ensemble.
async function allumer(j, av) {
  const f = A()?.exos[j]; if (!f || !M) return; const ap = corpsS(), x = D.exo[f.x], z = f.ech ? [] : [...x.muscles_principaux, ...(x.muscles_secondaires || [])].filter((m) => D.muscle[m]), neufs = D.muscles.filter((m) => ap.L[m.id] >= 1 && av.L[m.id] < 1), pr = vises(x).filter((m) => ap.L[m] < 1), liste = (l) => l.map((t) => `<b>${t}</b>`).join('');
  if (z.length && C) {
    const plein = neufs.length > 0, mot = plein ? `<p>Allumé${neufs.length > 1 ? 's' : ''} jusqu’à dimanche</p>${liste(neufs.slice(0, 4).map((m) => e(m.nom)))}${neufs.length > 4 ? `<p>et ${neufs.length - 4} de plus</p>` : ''}` : pr.length ? `<p>Cette semaine</p>${liste(pr.slice(0, 3).map((m) => `${e(D.nomMuscle[m])}<small> ${Math.floor(Math.min(0.99, ap.L[m]) * 100)} %</small>`))}` : '';
    let note = null; if (!calme()) son('charge', 0.55); await C.acquerir(ap.A, z, 900, () => { note = mot ? noter(`<div class="${plein ? 'acquis' : ''}">${mot}</div>`, plein ? 2300 : 1500, plein ? 'acquis' : 'progres') : null; }, plein ? 1 : 0.45); await note;
  }
  if (ap.complet && !av.complet) { // derrière la scène, la séance se met en place : rien ne bouge quand elle s'efface
    const vue = corpsComplet({ total: ap.total, semaine: `Semaine du ${dire(ap.lundi, 'date')}`, muscles: D.muscles.map((m) => m.id) }); await pause(300); C?.dorer(1, 0); relacher(); cadrerCorps(true); await vue; return;
  }
  relacher();
}
async function annulerSerie() { finirNote(); const a = A(); let bi = -1, bt = 0; a.exos.forEach((f, i) => f.s.forEach((s) => { if (s.t > bt) { bt = s.t; bi = i; } })); if (bi < 0) return; a.i = bi; a.exos[bi].s.pop(); a.exos[bi].ok = false; a.reposFin = 0; await sauver(); retour('retire'); eclairer(); defaut(); dessinerMission(); avis('Dernière série annulée'); }
async function ajouterExo() { const x = await choisirExo(); if (!x || !A()) return; const a = A(), sec = E.enSec(D.exo[x]); const q = { n: 3, rir: 2, repos: D.regles.entrainement.repos, sec, a: sec ? 20 : 8, b: sec ? 40 : 12 }; Object.assign(q, adapter(q, x)); a.plan.push(q); a.exos.push(vide(q)); a.i = a.plan.length - 1; a.reposFin = 0; await sauver(); defaut(); dessinerMission(); }
// Change l'exercice j. Les séries déjà faites restent au journal, le nouvel exercice prend celles qui restaient.
async function echanger(j = A().i, zone) {
  const a = A(), q = a.plan[j], f = a.exos[j], n = await choisirExo(q.x, q.base, zone); if (!n || !A()) return false; const faites = f.s.length;
  if (faites) { const r = { ...adapter({ ...q, n: Math.max(1, (f.n || 3) - faites) }, n) }; f.ok = true; q.n = faites; a.plan.splice(j + 1, 0, r); a.exos.splice(j + 1, 0, vide(r)); a.i = j + 1; } else { a.plan[j] = adapter(q, n); a.exos[j] = vide(a.plan[j]); a.i = j; }
  a.reposFin = 0; await sauver(); defaut(); eclairer(); dessinerMission(); return true;
}
// Laisse tomber ce qui reste de l'exercice j.
async function laisser(j) { const a = A(); a.exos[j].ok = true; a.plan[j].n = a.exos[j].s.length; let s = a.exos.findIndex((f, i) => i > j && !f.ok); if (s < 0) s = a.exos.findIndex((f) => !f.ok); if (s >= 0) a.i = s; await sauver(); defaut(); eclairer(); dessinerMission(); }

// Phrase courte sous la règle : pourquoi cette charge aujourd'hui.
const dit = (q, u) => ({ double_progression: `Charge en hausse : toutes tes séries y étaient`, ajout_repetition: 'Même charge. Cherche une répétition de plus.', charge_depart: 'Commence léger, trouve ta charge en 2 ou 3 essais', seance_ratee: q.ton === 'baisse' ? 'On baisse de 10 % pour repartir du bon pied' : 'Même charge, la dernière séance était plus dure', douleur: 'Plus léger après ta douleur. Amplitude sans gêne.', articulation: `Plus léger, on ménage ${q.garde ? tonArt(mienne(q.garde.a)) : 'l’articulation'}`, articulation_plafond: `Pas plus lourd qu’avant la douleur, jusqu’au ${q.garde ? dire(q.garde.jusque, 'date') : ''}`, absence_2_sem: 'Reprise à 90 % de ta charge', absence_4_sem: 'Reprise à 80 % de ta charge', absence_8_sem: 'Nouveau départ en douceur', allegement: 'Semaine légère', deblocage: 'Palier : léger, amplitude courte, sans gêne', progression_sans_charge: 'Tu maîtrises ce niveau. Une version plus difficile existe : Remplacer.' })[q.regle] || (u ? '' : '');
const malA = (a, x) => (a.douleur || []).some((d) => d.x === x && (d.n >= 3 || d.signal));

/* ---------- Note de douleur : 0 à 10, une touche. Pendant le repos, elle vise l'exercice qui vient de finir. ---------- */
const SIGNES = { epaule: [['instable', 'Elle a voulu sortir'], ['urgence', 'Sortie et pas replacée'], ['urgence', 'Bras engourdi ou faible']], genou: [['urgence', 'Bloqué ou il lâche'], ['urgence', 'Enflé'], ['urgence', 'Je ne peux pas m’appuyer']] };
function douleur() {
  const mes = mesArt(), tous = [...mes, ...ART().flatMap((a) => (a.sansCote ? [a.id] : [`${a.id}-g`, `${a.id}-d`])).filter((k) => !mes.includes(k))], a = A(); let j = E.exoTouche(a), k = tous[0], n = null, plusL = !mes.length, sg = null, sgI = -1, choixX = false;
  const fini = () => a.exos[j].ok || a.exos[j].s.length >= a.plan[j].n, cand = a.plan.map((q, i) => i).filter((i) => i === a.i || i === j || a.exos[i].s.length), zone = () => zoneDe(k);
  const mot = () => { const x = k.split('-')[0]; if (sg === 'urgence') return D.messages[`${x}_urgence`] || D.messages.douleur_vive; if (n == null && !sg) return 'Touche un chiffre. La note reste dans ton journal.'; if (sg === 'instable') return `Arrête cet exercice pour aujourd’hui, même sans douleur.${fini() ? ' La prochaine fois, un remplaçant prend sa place.' : ' On prend un remplaçant.'}`; if (n >= 5) return fini() ? 'C’est noté. La prochaine fois, un remplaçant prend sa place. Si ça dure une semaine, fais vérifier ça.' : D.messages.douleur_vive; if (n >= 3) return fini() ? 'C’est noté. La prochaine fois, on repart plus léger.' : `${D.messages.douleur_articulation} Réduis l’amplitude ou la charge.`; return 'Noté. Continue à ton rythme.'; };
  const stop = (v = 'b2') => bouton('Arrêter la séance', 'd-stop', { v }), duo = (x, y) => `<div class="duo">${x}${y}</div>`;
  const fin = () => (sg === 'urgence' ? stop('b1') : n >= 5 || sg === 'instable' ? duo(fini() ? bouton('Continuer', 'd-ok') : bouton('Remplacer', 'd-ech'), stop()) : n >= 3 && !fini() ? duo(bouton('Alléger', 'd-moins'), bouton('Remplacer', 'd-ech', { v: 'b2' })) : bouton('Enregistrer', 'd-ok', { x: n == null ? 'disabled' : '' }));
  const f = feuille(() => { const sig = SIGNES[k.split('-')[0]] || []; return `<div class="choisi"><p>Pendant</p><b>${e(D.exo[a.plan[j].x].nom)}</b>${cand.length > 1 ? `<button class="lien" data-autre>${choixX ? 'Fermer' : 'Changer'}</button>` : ''}</div>${choixX ? `<div class="puces enroule">${cand.map((i) => `<button class="puce ${i === j ? 'actif' : ''}" data-exo="${i}" aria-pressed="${i === j}">${e(D.exo[a.plan[i].x].nom)}</button>`).join('')}</div>` : ''}<div class="puces enroule">${(plusL ? tous : mes).map((q) => `<button class="puce ${q === k ? 'actif' : ''}" data-art="${q}" aria-pressed="${q === k}">${nomArt(q)}</button>`).join('')}${plusL ? '' : '<button class="puce" data-plus>Ailleurs</button>'}</div><div class="echelle-d" role="group" aria-label="Douleur de 0 à 10">${Array.from({ length: 11 }, (_, i) => `<button data-n="${i}" class="${n != null && i <= n ? 'plein' : ''} ${n === i ? 'actif' : ''}" aria-pressed="${n === i}" style="--h:${14 + i * 6}px"><i></i>${i}</button>`).join('')}</div><div class="bornes"><span>Aucune</span><span>La pire imaginable</span></div>${sig.length ? `<h3>Autre signe, au besoin</h3><div class="puces enroule">${sig.map(([v, t], i) => `<button class="puce ${sgI === i ? 'actif' : ''}" data-sg="${v}" data-i="${i}" aria-pressed="${sgI === i}">${t}</button>`).join('')}</div>` : ''}<p class="texte petit" role="status">${e(mot())}</p>${fin()}`; }, { titre: 'Douleur ressentie' });
  f.el.addEventListener('click', async (v) => {
    const t = v.target.closest('button'); if (!t) return; v.stopPropagation(); const d = t.dataset; if (d.art) { k = d.art; sg = null; sgI = -1; retour('touche'); f.maj(); } else if ('plus' in d) { plusL = true; retour('touche'); f.maj(); } else if ('autre' in d) { choixX = !choixX; retour('touche'); f.maj(); } else if (d.exo) { j = +d.exo; choixX = false; retour('touche'); f.maj(); } else if (d.n) { n = +d.n; retour('cran'); f.maj(); } else if (d.sg) { const m = +d.i === sgI; sg = m ? null : d.sg; sgI = m ? -1 : +d.i; retour('touche'); f.maj(); }
    else if (/^d-/.test(d.a)) {
      const q = a.plan[j], fort = n >= 5 || sg; a.douleur.push({ a: k, n: n || 0, x: q.x, t: Date.now(), ...(sg ? { signal: sg } : {}) }); if (d.a === 'd-moins' && q.kg) q.kg = E.poidsMoins(q.kg, D.exo[q.x], uP(), S.reglages.pas); await sauver(); retour('valide'); f.fermer();
      if (d.a === 'd-ech') setTimeout(async () => { if (!(await echanger(j, zone())) && fort && A()) { await laisser(j); avis(`${D.exo[q.x].nom} : arrêté pour aujourd’hui`); } }, 360);
      if (d.a === 'd-stop') setTimeout(() => terminer('douleur'), 360);
      if (d.a === 'd-moins') { if (j === a.i && saisie.kg) saisie.kg = E.poidsMoins(saisie.kg, D.exo[q.x], uP(), S.reglages.pas); dessinerMission(); avis(`${D.exo[q.x].nom} : plus léger pour cette séance`); }
    }
  });
}
/* ---------- Malaise : arrêter tout de suite, puis dire pourquoi si on le veut ---------- */
const MALAISE = [['arret', 'Poitrine, souffle ou évanouissement', 'arret_urgence'], ['etourdissement', 'Étourdissement ou nausée', 'arret_etourdissement'], ['commotion', 'Coup à la tête', 'commotion'], ['rhabdo', 'Urine foncée, muscles très faibles', 'rhabdo']];
function malaise() {
  let sg = null; const f = feuille(() => { const m = MALAISE.find((x) => x[0] === sg); return `<p class="texte" role="status">${m ? e(D.messages[m[2]]) : 'Arrête et assois-toi. Ta séance est gardée et compte comme une séance complète.'}</p>${sg === 'arret' ? '<a class="b b1 appel" href="tel:911"><span>Appeler le 911</span></a>' : sg ? '<a class="b b2 appel" href="tel:811"><span>Appeler le 811</span></a>' : ''}${bouton('Arrêter la séance', 'm-stop', { v: sg === 'arret' ? 'b2' : 'b1' })}<h3>Ce que tu ressens, si tu veux</h3><div class="puces enroule">${MALAISE.map(([k, t]) => `<button class="puce ${k === sg ? 'actif' : ''}" data-sg="${k}" aria-pressed="${k === sg}">${t}</button>`).join('')}</div>`; }, { titre: 'Je ne me sens pas bien' });
  f.el.addEventListener('click', (v) => { const t = v.target.closest('button'); if (!t) return; v.stopPropagation(); if (t.dataset.sg) { sg = t.dataset.sg === sg ? null : t.dataset.sg; retour('touche'); f.maj(); } else if (t.dataset.a === 'm-stop') { retour('valide'); f.fermer(); setTimeout(() => terminer('malaise', sg), 360); } });
}

/* ---------- Fin et rapport ---------- */
async function terminer(arret, signal) {
  if (fini) return; const a = A(), n = nbSeries(a), stop = arret === 'douleur' || arret === 'malaise', d0 = jourS();
  if (!n && !stop) { if (await confirmer({ titre: 'Quitter la séance', texte: 'Aucune série notée. Rien ne sera gardé au journal.', oui: 'Quitter', non: 'Rester' })) { await ecrireActif(null); fermerMission(); } return; }
  const reste = a.plan.reduce((t, q, i) => t + Math.max(0, q.n - a.exos[i].s.length), 0);
  if (!stop && reste && !(await confirmer({ titre: 'Terminer la séance', texte: `${n} séries faites, ${reste} non faites. Ce qui est fait compte pour ta semaine.`, oui: 'Terminer', non: 'Continuer' }))) return;
  if (fini) return; fini = true; const av = corpsS(), s = { id: a.id, d: d0, t0: a.t0, t1: Date.now(), type: 'muscu', nom: a.nom, exos: a.exos.filter((f) => f.s.length).map(({ ok, ...f }) => f), douleur: a.douleur, ...Object.fromEntries(['c', 'prog', 'vol', 'allege', 'reprise', 'legere', 'courte'].filter((k) => a[k]).map((k) => [k, a[k]])), ...(stop ? { arret } : {}), ...(signal ? { signal } : {}), ...(jourDe(d0)?.forme <= 2 || S.seances.some((q) => q.type === 'sport' && q.d === plus(d0, -1)) ? { excuse: true } : {}) };
  const p0 = bilan().pts; let info = null, med = []; try { med = (await gagner(async () => { info = await G.finirSeance(s); await ecrireActif(null); }, { muet: true, sobre: stop })).nouv; } catch (x) { fini = false; pasEcrit(x, 'Séance pas encore enregistrée. Libère de l’espace, puis touche Terminer.'); return; }
  seanceFinie(s.id, stop); // la séance est déjà enregistrée : la copie part à côté, dans le même geste
  const ap = corps(d0), pts = bilan().pts - p0; fermerMission(); await pause(320);
  if (stop) { consigne(s); return; } // la santé d'abord, et seule
  if (ap.complet && !av.complet) corpsComplet({ total: ap.total, semaine: `Semaine du ${dire(ap.lundi, 'date')}`, muscles: D.muscles.map((m) => m.id) });
  await finScenes(); rapport(s, true, pts, info, med);
}
const suiteArret = (s) => { const A = E.nouveauxArrets(s); return Object.entries(A).map(([k, a]) => texteArret(k, a, D).s).join(' '); };
// Après un arrêt : une consigne, un numéro, rien d'autre. Points et médaille sont gardés en silence, la séance se relit dans le Journal.
function consigne(s) {
  const sg = s.signal || (s.arret === 'malaise' ? 'etourdissement' : null), m = MALAISE.find((x) => x[0] === sg), urgent = Object.keys(E.nouveauxArrets(s)).length > 0, t = m ? D.messages[m[2]] : suiteArret(s) || 'Laisse cette articulation tranquille. Si ça dure une semaine, fais vérifier ça.', tel = sg === 'arret' ? '911' : m || urgent ? '811' : '';
  feuille(() => `<p class="sante" role="alert">${e(t)}</p>${tel ? `<a class="b b1 appel" href="tel:${tel}"><span>Appeler le ${tel}</span></a>` : ''}${bouton('Fermer', 'fermer-feuille', { v: tel ? 'b2' : 'b1' })}<p class="texte petit">${s.type === 'muscu' ? 'Ta séance est gardée.' : 'C’est noté.'}${m && urgent ? ' Ton entraînement reste en pause jusqu’à ce que tu relances.' : urgent ? ' Les exercices touchés restent en pause jusqu’à ce que tu relances.' : ''}</p>`, { titre: 'D’abord, ta santé', cl: 'f-sante' });
}
function rapport(s, neuf, pts = 0, info = null, med = []) {
  const min = (x) => (x.t1 - x.t0) / 6e4, t = (a, b, c = '') => `<div><span>${a}</span><b>${b}<small>${c}</small></b></div>`, m = s.type === 'muscu', nr = nbRecords(s), corpsVu = neuf && m && nbSeries(s) > 0, niv = bilan().niv, dit = (q) => `${q.kg ? `${P(q.kg)} × ` : ''}${q.r}${q.pr === 'reps' ? ' meilleure série' : q.pr ? ' record' : ''}`;
  const f = feuille(() => `${corpsVu ? '<div class="rap-corps"><canvas role="img" aria-label="Muscles travaillés pendant cette séance"></canvas></div>' : ''}<div class="trio">${t('Durée', Math.round(min(s)), ' min')}${m ? t('Séries', nbSeries(s)) + t('Volume', nb(deKg(volume(s), uP())), ` ${uP()}`) : s.cardio?.km ? t('Distance', nb(s.cardio.km, 2), ' km') + t('Allure', allure(min(s), s.cardio.km).replace(' /km', ''), ' /km') : t('Effort', nb(s.rpe), ' sur 10') + t('Charge', nb(s.rpe * min(s)), ' effort × min')}</div>${neuf && pts > 0 ? `<div class="gain"><b>+${pts} points</b><span>Niveau ${niv.n}, encore ${nb(niv.haut - niv.pts)}</span>${jauge('rap-niv', niv.part, 'or')}</div>` : ''}${med.map((q) => `<div class="med-neuve">${ecusson(q, true)}<span><b>${e(q.nom)}</b><small>${e(q.desc)}</small></span></div>`).join('')}${neuf ? `<p class="texte petit">${nr ? `${nr > 1 ? `${nr} exercices ont battu leur marque` : 'Un exercice a battu sa marque'} aujourd’hui.` : 'Ton prochain repas avec protéines et glucides fait le travail.'}${info ? ` ${e(D.exo[info.x].nom)} : ${info.sens > 0 ? (info.palier > 3 ? 'débloqué' : `palier ${info.palier}`) : 'un palier plus bas'}.` : ''}</p>` : m && s.exos.length ? '<p class="texte petit">Touche une série pour la corriger.</p>' : ''}${(s.exos || []).map((x, i) => `<section class="ex-rap"><h3>${e(D.exo[x.x]?.nom || x.x)}</h3>${neuf ? `<p>${x.s.map((q) => `<span class="${q.pr ? 'pr' : ''}">${dit(q)}</span>`).join('')}</p>` : `<div class="puces enroule">${x.s.map((q, y) => `<button class="puce" data-serie="${i}:${y}" aria-label="Corriger la série ${y + 1}, ${dit(q)}">${dit(q)}</button>`).join('')}</div>`}</section>`).join('')}${(s.douleur || []).length ? `<h3>Douleur notée</h3>${s.douleur.map((q, i) => { const tx = `<span><b>${nomArt(q.a)} : ${q.signal === 'urgence' ? 'signe d’urgence' : q.signal ? 'elle a voulu sortir' : `${nb(q.n)} sur 10`}${q.signal && q.n ? `, ${nb(q.n)} sur 10` : ''}</b>${D.exo[q.x] ? `<small>${e(D.exo[q.x].nom)}</small>` : ''}</span>`; return neuf ? `<div class="ligne fixe">${tx}</div>` : `<button class="ligne" data-dou="${i}">${tx}<small>Retirer</small></button>`; }).join('')}` : ''}${neuf ? bouton('Fermer', 'fermer-feuille') : `${m ? '' : bouton('Modifier', 's-modif', { v: 'b2' })}<button class="lien danger centre" data-a="sup-seance:${e(s.id)}">Supprimer cette séance</button>`}`, { titre: e(s.nom), plein: neuf ? s.exos?.length > 2 : !!s.exos?.length, cl: corpsVu ? 'f-rapport' : '', surFermer: () => { vueR?.detruire(); } });
  // Un tour lent, seuls les muscles de cette séance s'allument.
  let vueR = null; if (corpsVu) { const W = corps(s.d), L = W.complet ? { ...W.A } : {}; if (!W.complet) for (const f of s.exos) if (!f.ech) for (const k of [...(D.exo[f.x]?.muscles_principaux || []), ...(D.exo[f.x]?.muscles_secondaires || [])]) if (D.muscle[k]) L[k] = W.A[k]; vueR = new Corps($('.rap-corps canvas', f.el), { h: 1.94, y: -0.02 }); if (!calme()) vueR.yaw.saut(-Math.PI * 1.25); vueR.chargement.then(() => { if (vueR.fini) return; vueR.yaw.vers(0); vueR.dorer(W.complet ? 1 : 0, 0); vueR.lumiere(L, true, 500); }).catch(() => $('.rap-corps', f.el)?.remove()); }
  if (!neuf) f.el.addEventListener('click', async (v) => {
    const b = v.target.closest('button'); if (!b) return; const d = b.dataset, garder = async (n) => { s = await G.corrigerSeance(n); retour('valide'); f.maj(); app.maj(); };
    if (d.a === 's-modif') { v.stopPropagation(); f.fermer(); setTimeout(() => libre(s.type, s), 320); }
    else if (d.serie) { const [i, y] = d.serie.split(':').map(Number), r = await corrigerSerie(s.exos[i], y); if (r === undefined) return; const n = structuredClone(s); if (r) Object.assign(n.exos[i].s[y], r); else n.exos[i].s.splice(y, 1); if (!nbSeries(n)) { avis('C’est la dernière série. Supprime plutôt la séance.'); return; } await garder(n); avis(r ? 'Série corrigée' : 'Série retirée'); }
    else if (d.dou) { if (await confirmer({ titre: 'Retirer cette note', texte: 'La prochaine séance ne tiendra plus compte de cette douleur.', oui: 'Retirer' })) await garder({ ...s, douleur: s.douleur.filter((_, i) => i !== +d.dou) }); }
  });
}
// Une série : charge, répétitions, ou la retirer. Rend undefined si on ferme sans rien changer.
function corrigerSerie(x, y) {
  return new Promise((res) => {
    const X = D.exo[x.x], q = { kg: x.s[y].kg, r: x.s[y].r }, u = uP(), sec = E.enSec(X), poids = q.kg > 0 || ['charge', 'assistance'].includes(X.increment?.mode); let fait;
    const f = feuille(() => `${poids ? `<button class="ligne-champ" data-c="kg"><span>${X.increment?.mode === 'assistance' ? 'Assistance' : 'Charge'}</span><b>${P(q.kg)}</b></button>` : ''}<button class="ligne-champ" data-c="r"><span>${sec ? 'Durée' : 'Répétitions'}</span><b>${q.r}${sec ? ' s' : ''}</b></button>${bouton('Enregistrer', 'sr-ok')}<button class="lien danger centre" data-a="sr-sup">Retirer cette série</button>`, { titre: `${e(X.nom)}, série ${y + 1}`, surFermer: () => res(fait) });
    f.el.addEventListener('click', async (v) => { const b = v.target.closest('button'); if (!b) return; v.stopPropagation(); if (b.dataset.c) { const k = b.dataset.c === 'kg', n = await demander({ titre: k ? 'Charge' : sec ? 'Durée' : 'Répétitions', unite: k ? u : sec ? 's' : 'rép.', valeur: k ? deKg(q.kg, u) : q.r, dec: k ? 1 : 0, ok: 'OK', zero: k, max: k ? 1500 : 600 }); if (n != null) { if (k) q.kg = Math.round(versKg(n, u) * 1000) / 1000; else q.r = Math.round(n); f.maj(); } } else if (b.dataset.a === 'sr-ok') { fait = q; f.fermer(); } else if (b.dataset.a === 'sr-sup') { fait = null; f.fermer(); } });
  });
}
// !A() : l'écran se ferme encore, la séance est déjà rangée.
async function clicMission(v) {
  const t = v.target.closest('button'); if (!t || t.disabled || !A() || !M) return; prevoirCopie(); if (t.closest('.m-bas') && performance.now() - bascule < 180) { v.stopPropagation(); return; } const d = t.dataset; // deux touches rapides ne sautent pas le repos
  if (d.rir) { v.stopPropagation(); retour('cran'); A().exos[A().der].rir = +d.rir; await sauver(); t.classList.add('actif'); const z = t.closest('.reserve'); z.inert = true; z.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => { if (!z.isConnected || !M) return; z.style.visibility = 'hidden';  }; return; }
  if (d.val) { v.stopPropagation(); const kg = d.val === 'kg', u = uP(), n = await demander({ titre: kg ? 'Charge' : Q().sec ? 'Durée' : 'Répétitions', unite: kg ? u : Q().sec ? 's' : 'rép.', valeur: kg ? deKg(saisie.kg, u) : saisie.r, dec: kg ? 1 : 0, ok: 'OK', zero: kg, max: kg ? 1500 : 600 }); if (n != null) { if (kg) saisie.kg = versKg(n, u); else saisie.r = Math.round(n); dessinerMission(); } return; }
  if (d.aller) { retour('touche'); A().i = +d.aller; A().reposFin = 0; await sauver(); defaut(); dessinerMission(); return; }
  const [a, b] = (d.a || '').split(':'), F = { reduire: fermerMission, terminer: () => terminer(), echanger: () => echanger(), douleur, malaise, 'exo-plus': ajouterExo, repos: () => { A().reposFin += +b * 1000; A().repos = Math.max(A().repos, (A().reposFin - Date.now()) / 1000); sauver(); battre(); }, 'repos-fin': () => { A().reposFin = 0; sauver(); defaut(); dessinerMission(); } }, G = { serie, 'confirmer-exo': () => confirmerExo(), 'annuler-serie': annulerSerie };
  if (F[a]) { v.stopPropagation(); retour('touche'); F[a](); } else if (G[a]) { v.stopPropagation(); G[a](); }
}

/* ---------- Cardio et sport ---------- */
// vieux : une activité déjà au journal, qu'on corrige.
function libre(type, vieux) {
  const garde = unefois(); if (!vieux) prevoirCopie();
  const L = type === 'cardio' ? D.cardio : D.sports, der = vieux || [...S.seances].reverse().find((s) => s.type === type), auj = cle(), JR = Array.from({ length: 7 }, (_, i) => plus(auj, -i)), mien = type === 'sport' ? S.profil.sport?.id : der?.quoi || (E.aModule(S.profil, 'genou') ? 'velo_stationnaire' : 'marche_exterieur');
  let q = (L.find((x) => x.id === (vieux?.quoi || mien || der?.quoi)) || L[0]).id, tout = false, min = der ? Math.round((der.t1 - der.t0) / 6e4) : null, km = vieux?.cardio?.km || null, rpe = der?.rpe || null, jr = vieux?.d || auj, tete = vieux?.signal === 'commotion'; if (vieux && !JR.includes(vieux.d)) JR.push(vieux.d);
  const f = feuille(() => `<div class="puces defile jours" role="group" aria-label="Quel jour">${JR.map((d, i) => `<button class="puce ${d === jr ? 'actif' : ''}" data-jr="${d}" aria-pressed="${d === jr}">${i < 2 ? relatif(d) : i < 7 ? dire(d, 'semaine')[0].toUpperCase() + dire(d, 'semaine').slice(1) : dire(d)}</button>`).join('')}</div><div class="choisi"><p>${q === mien ? (type === 'sport' ? 'Ton sport' : der ? 'Ton choix habituel' : 'Facile pour commencer') : 'Choisi'}</p><b>${e(L.find((x) => x.id === q).nom)}</b><button class="lien" data-tout>${tout ? 'Fermer la liste' : 'Changer'}</button></div>${tout ? `<div class="puces enroule">${L.map((x) => `<button class="puce ${x.id === q ? 'actif' : ''}" data-q="${x.id}" aria-pressed="${x.id === q}">${e(x.nom)}</button>`).join('')}</div>` : ''}<button class="ligne-champ" data-c="min"><span>Durée</span><b>${min ? `${nb(min)} min` : '<em>À saisir</em>'}</b></button>${type === 'cardio' ? `<button class="ligne-champ" data-c="km"><span>Distance, facultative</span><b>${km ? `${nb(km, 2)} km` : '<em>À saisir</em>'}</b></button>${min && km ? `<p class="saisie-note">Allure : ${allure(min, km)}</p>` : ''}` : ''}<h3>Effort ressenti</h3><div class="echelle-d dix" role="group" aria-label="Effort de 1 à 10">${Array.from({ length: 10 }, (_, i) => `<button data-e="${i + 1}" class="${rpe >= i + 1 ? 'plein' : ''} ${rpe === i + 1 ? 'actif' : ''}" aria-pressed="${rpe === i + 1}" style="--h:${14 + i * 6}px"><i></i>${i + 1}</button>`).join('')}</div><div class="bornes"><span>Très facile</span><span>Maximal</span></div>${type === 'sport' ? `<button class="bascule" role="switch" aria-checked="${tete}" data-tete><span><b>J’ai reçu un coup à la tête</b>${tete ? `<small>${e(D.messages.commotion)}</small>` : ''}</span><i></i></button>` : ''}${bouton('Enregistrer', 'l-ok', { x: min && rpe ? '' : 'disabled' })}`, { titre: type === 'cardio' ? 'Cardio' : 'Sport' });
  f.el.addEventListener('click', async (v) => {
    const t = v.target.closest('button'); if (!t) return; const d = t.dataset; if ('tout' in d) { tout = !tout; retour('touche'); f.maj(); } else if ('tete' in d) { tete = !tete; retour('touche'); f.maj(); } else if (d.jr) { jr = d.jr; retour('touche'); f.maj(); } else if (d.q) { q = d.q; tout = false; retour('touche'); f.maj(); } else if (d.e) { rpe = +d.e; retour('cran'); f.maj(); }
    else if (d.c) { const m = d.c === 'min', n = await demander({ titre: m ? 'Durée' : 'Distance', unite: m ? 'min' : 'km', valeur: m ? min : km, dec: m ? 0 : 2, ok: 'OK', max: m ? 900 : 500 }); if (n) { m ? (min = n) : (km = n); f.maj(); } }
    else if (d.a === 'l-ok') { v.stopPropagation(); await garde(v, async () => {
      const n = L.find((x) => x.id === q), s = { ...(vieux || { id: uid() }), ...G.horaire(jr, min, vieux), type, quoi: q, nom: n.nom, rpe, ...(type === 'cardio' ? { cardio: { km: km || 0 } } : {}) }; if (tete) s.signal = 'commotion'; else delete s.signal;
      await gagner(() => mettre('seances', s), { sobre: tete }); if (!vieux) seanceFinie(s.id, tete); if (tete && vieux?.signal !== 'commotion') await G.arreter(E.nouveauxArrets(s)); retour(tete ? 'valide' : 'acquis'); f.fermer(); app.maj(); if (tete) { setTimeout(() => consigne(s), 340); return; } avis(vieux ? `${s.nom} : modifié` : `${s.nom}, ${relatif(s.d).toLowerCase()} : ajouté. C’est déjà compté dans ta cible.`);
    }); }
  });
}
agir({ briefing, fiche, 'seance-du-jour': () => { const c = prochaineCode(); if (c) briefing(c); }, reprendre: ouvrirMission, libre: () => demarrerSeance('Séance libre', []), cardio: () => libre('cardio'), sport: () => libre('sport'), 'voir-seance': (id) => rapport(S.seances.find((s) => s.id === id)), 'sup-seance': async (id) => { const s = S.seances.find((q) => q.id === id); if (await confirmer({ titre: 'Supprimer la séance', texte: 'Les muscles, points et records de cette séance seront retirés.', oui: 'Supprimer', danger: true })) { await G.supprimerSeance(s); document.querySelector('.feuille [data-ferme]')?.click(); app.maj(); avis('Séance supprimée', { action: 'Annuler', faire: async () => { await G.remettreSeance(s); app.maj(); } }); } } });
