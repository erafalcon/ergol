import { S, D, bilan, corps, uP, uL, deL, sauvegardeDue, aCompleter, tendancePoids, ecrireReglages, semaine, semaineVue, sansCal } from '../store.js';
import { rappel as rappelDrive } from './drive.js';
import { agir, app, repasDuMoment } from '../app.js';
import { Corps, ZONES } from '../corps.js';
import { e, ic, bouton, num, nb, signe, animer, compter, feuille, jauge, $ } from '../ui.js';
import { cle, dire, lundi, plus, chrono, ecart } from '../dates.js';
import { deKg, macros, volume, dose, nbRecords } from '../calc.js';
import { habitudes } from '../nutrition.js';
import { etatSemaine } from '../entrainement.js';
import { conseilDuJour, retenir, TYPE, nomCourt } from './plan.js';
import { ressort, borne, chaque, son, retour, calme, AMPLE } from '../fx.js';
import { frequents } from './manger.js';
import { peseeDue } from './pesee.js';
import { prochaine, tonArt } from './bouger.js';
let C = null, demarre = false, A = null, bilanDe = null;
const FROID = '#7cc7ff', OR = '#f7b538', blanc = (a) => `rgba(245,247,248,${a})`, R = Math.PI / 180;

/* Arcs du jour : énergie à gauche (pleine échelle = 125 % de la cible, crochets de 95 à 105 %),
   protéines à droite (10 bobines d’un dixième de la cible), socle : 19 segments, un par muscle, remplis selon la part du corps allumée. */
class Arcs {
  constructor(cv) { this.cv = cv; this.k = Math.min(2.5, devicePixelRatio || 1); this.rev = 1; this.tot = 19; this.or = 0; const d = () => this.dessiner(); this.en = ressort(0, d, AMPLE); this.pr = ressort(0, d, AMPLE); this.so = ressort(0, d, AMPLE); this.ro = new ResizeObserver(d); this.ro.observe(cv); }
  dessiner() {
    const W = this.cv.clientWidth, H = this.cv.clientHeight, k = this.k; if (!W) return; const w = Math.round(W * k), h = Math.round(H * k); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    // Petit écran : arcs plus courts, pour ne toucher ni le pourcentage, ni le bouton, ni les chiffres.
    const bas = H < 350, S0 = bas ? 62 : 80, g = this.cv.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const cx = W / 2, cy = H * 0.455, r = Math.min(W * 0.462, H * 0.43), v = this.rev;
    const arc = (rr, a, b, w, c) => { if (Math.abs(b - a) < 1e-4) return; g.beginPath(); g.arc(cx, cy, rr, a, b, b < a); g.lineWidth = w; g.strokeStyle = c; g.stroke(); }, rad = (a, r1, r2, w, c) => { g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.lineWidth = w; g.strokeStyle = c; g.stroke(); };
    const e0 = (bas ? 151 : 142) * R, eb = S0 * R, p0 = (bas ? 29 : 38) * R, pb = -S0 * R, q = borne(v * 1.6);
    arc(r, e0, e0 + eb * q, 5, blanc(0.2)); const E = (x) => e0 + eb * borne(x / 1.25);
    if (q >= 1 && !this.sans) { arc(r, E(0.95), E(1.05), 5, blanc(0.42)); for (const x of [0.95, 1.05]) rad(E(x), r - 7, r + 7, 1.5, blanc(0.95)); }
    const ev = this.en.v; arc(r, e0, E(ev), 5, '#f5f7f8'); if (ev > 0.01) rad(E(ev), r - 9, r + 5, 2.5, '#f5f7f8'); // tête de lecture
    for (let i = 0; i < 10; i++) { const o = borne((v - 0.3 - i * 0.05) / 0.15); if (!o) continue; const pas = pb / 10, a = p0 + pas * i + pas * 0.06, b = p0 + pas * (i + 1) - pas * 0.06, l = borne(this.pr.v * 10 - i); g.globalAlpha = o; arc(r - 2, a, b, 8, 'rgba(124,199,255,.25)'); if (l > 0) arc(r - 2, a, a + (b - a) * l, 8, FROID); g.globalAlpha = 1; }
    const f = borne((this.pr.v - 0.995) * 200); if (f > 0) { g.globalAlpha = f; rad(p0 + pb, r - 11, r + 7, 2, '#f5f7f8'); g.globalAlpha = 1; } // cible atteinte
    const rx = Math.min(bas ? 74 : 86, W * 0.21), ry = rx * 0.16, sy = H * 0.945 - 13, N = this.tot;
    for (let i = 0; i < N; i++) { const a = 90 * R + (i / N) * 2 * Math.PI, b = a + (2 * Math.PI) / N - 0.05, l = borne(this.so.v - i), av = Math.sin((a + b) / 2) > 0, el = (c) => { g.beginPath(); g.ellipse(cx, sy, rx, ry, 0, a, b); g.lineWidth = av ? 3 : 2; g.strokeStyle = c; g.stroke(); }; el(blanc(0.22 * q)); if (l > 0) { g.globalAlpha = l * (av ? 1 : 0.5); el(FROID); if (this.or > 0) { g.globalAlpha *= this.or; el(OR); } g.globalAlpha = 1; } }
  }
}

const tuile = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
function tendance(b) {
  const r = b.recomp, un = (v, x) => `${signe(v)}<small>${x}</small>`, mu = r.force ? un(r.force.v * 100, '%') : null, ta = r.taille != null ? un(deL(r.taille), uL()) : null, tp = sansCal() ? null : tendancePoids().at(-1), po = sansCal() ? '' : `<button class="t-poids" data-a="peser"><span>Poids</span><b>${tp ? `${nb(deKg(tp.v, uP()), 1)}<small>${uP()}</small>` : '<em>Me peser</em>'}</b></button>`;
  if (!mu && !ta && !tp) return `${po}`.replace('t-poids', 't-poids seul') + `<p>Ta tendance apparaît après quelques semaines de séances${sansCal() ? '' : ' et de pesées'}.</p>`;
  return tuile('Force, 28 jours', mu || '—') + (ta ? tuile('Tour de taille', ta) : '') + po;
}
/* Le panneau du bas : un conseil de l'entraîneur s'il y en a un, sinon la prochaine chose à faire. Toujours un seul, avec son « pourquoi ». */
const NOTER = { dej: 'le déjeuner', din: 'le dîner', sou: 'le souper', col: 'une collation' };
function suite(b) {
  if (bilanDe) { const w = corps(bilanDe, false), ss = S.seances.filter((s) => s.d >= bilanDe && s.d <= plus(bilanDe, 6)), rec = ss.reduce((a, s) => a + nbRecords(s), 0); return { t: `Semaine du ${dire(bilanDe, 'date')}`, s: `${w.complet ? 'Corps complet. ' : ''}${w.n} ${w.n > 1 ? 'muscles' : 'muscle'} sur ${w.total}, ${ss.length} ${ss.length > 1 ? 'séances' : 'séance'}${rec ? `, ${rec} ${rec > 1 ? 'records' : 'record'}` : ''}. Le corps s’éteint et repart à neuf; l’image de cette semaine reste dans Progrès.`, b: bouton('Commencer la semaine', 'semaine-neuve') }; }
  const j = b.jour, c = b.cib, h = new Date().getHours(), auj = b.auj, sc = sansCal(), W = semaine();
  if (S.actif) return { t: 'Séance en cours', s: `${e(S.actif.nom)}, <span data-chrono="${S.actif.t0}">${chrono((Date.now() - S.actif.t0) / 1000)}</span>`, b: bouton('Reprendre la séance', 'reprendre') };
  if (S.profil.aCompleter) return { t: 'Ton plan devient complet', s: 'Quelques réponses et la semaine se place toute seule.', b: bouton('Compléter mon plan', 'refaire-plan'), pq: { pourquoi: 'La nouvelle version relie tes séances et tes repas. Tes données et ton niveau sont gardés. Il manque ton sport, ton équipement et tes jours.', regles: ['choix_programme'] } };
  const k = conseilDuJour(tonArt); if (k) return { t: e(k.t), s: e(k.s), b: k.act.map(([t, a], i) => bouton(e(t), a, { v: i || k.doux ? 'b2' : 'b1' })).join(''), pq: k };
  const manger = (v = 'b1', court) => bouton(court ? 'Noter un repas' : `Noter ${NOTER[repasDuMoment()]}`, 'ajouter', { v }), et = etatSemaine(W, S.seances, auj), s = et.find((x) => x.d === auj && x.etat === 'prevu' && (!x.fac || x.oui || !et.some((y) => !y.fac && y.etat !== 'fait'))), p = s && prochaine();
  const glu = sc ? '' : `${nb(c.glu)} g de glucides`, seance = (v) => bouton('Voir la séance', `briefing:${s.c}`, { v });
  if (s && !j.s.some((x) => x.type === 'muscu') && (h >= 9 || j.e.length)) return { t: s.fac ? `Bonus : ${nomBonus(p)}` : e(p?.nom || nomCourt(s.c)), s: s.fac ? 'Facultatif. La sauter ne change rien à ta semaine.' : `Environ ${p?.duree || 60} minutes.${sc ? '' : ` Cible du jour : ${glu}.`}`, b: seance('b1') + manger('b2', 1), pq: { pourquoi: s.fac ? 'Tes quatre séances essentielles suffisent à tout allumer. Celle-ci ajoute du travail aux points à développer.' : 'C’est la séance prévue dans ta semaine. Comme c’est un jour de gym, tes glucides montent un peu et ceux des jours de repos baissent.', regles: s.fac ? ['seance_facultative'] : ['choix_programme', 'glucides_par_jour'] } };
  if (c.type === 'sport' && !Object.keys(S.profil.arrets || {}).length && !j.s.some((x) => x.type !== 'muscu')) { const n = D.sports.find((x) => x.id === S.profil.sport?.id)?.nom || 'Sport', pres = !j.e.length || h < 20; return { t: `${e(n)} aujourd’hui`, s: sc ? 'Mange des glucides faciles à digérer avant de jouer.' : `Ta plus grosse journée : ${glu}.`, b: (pres ? bouton('Idées de repas', 'idees') : manger()) + bouton('Noter le sport', 'sport', { v: 'b2' }), pq: { pourquoi: 'Les glucides sont ton carburant pour jouer. Avant : facile à digérer, peu de gras. Après : un repas normal avec des protéines. Les calories dépensées sont déjà dans ta cible.', regles: ['glucides_par_jour', 'avant_effort', 'exercice_sans_double_compte'] } }; }
  if (sc) { const q = habitudes(j.e); if (q.repas < 3) return { t: q.proteines < q.repas ? 'Ajoute une source de protéines' : 'Prochain repas', s: 'Une source de protéines, et un légume, un fruit ou un grain entier.', b: manger() + bouton('Idées de repas', 'idees', { v: 'b2' }), pq: { pourquoi: 'Trois repas réguliers avec des protéines donnent à ton corps de quoi se réparer. Aucun chiffre à surveiller.', regles: ['repartition_proteines', 'mode_sans_calories'] } }; }
  else {
    if (!j.e.length) return { t: h < 11 ? 'Commence par ton déjeuner' : 'Aucun repas noté aujourd’hui', s: `Cible du jour : ${nb(c.kcal)} kcal et ${nb(c.prot)} g de protéines.`, b: manger() + bouton('Idées de repas', 'idees', { v: 'b2' }), pq: { pourquoi: 'Noter le premier repas fixe la cible de ta journée. Elle ne bougera plus, même si ta séance change.', regles: ['proteines'] } };
    const reste = Math.round(c.prot - j.tot[1]); if (reste > 5) { const f = frequents(null, 40).filter((x) => !x.tot).map((x) => ({ ...x, pr: macros(x.p, x.g)[1] })).filter((x) => x.pr >= 12 && x.pr <= reste + 15).sort((x, y) => y.pr - x.pr)[0]; return { t: `Il te reste ${nb(reste)} g de protéines`, s: f ? `${e(f.n)}, ${nb(f.g)} g : ${nb(f.pr)} g de protéines.` : 'Viande, poisson, œufs ou yogourt grec : une portion aide déjà.', b: (f ? bouton(`Ajouter ${nb(f.g)} g`, `rapide:${f.id}|${f.g}`) : manger()) + bouton('Idées de repas', 'idees', { v: 'b2' }), pq: { pourquoi: 'Les protéines sont la même quantité chaque jour, gym ou repos : le muscle se bâtit aussi entre les séances.', faits: [`Zone utile : ${nb(c.zone?.[0])} à ${nb(c.zone?.[1])} g par jour`], regles: ['proteines', 'repartition_proteines'] } }; }
    if (!S.mesures.some((m) => m.poids && ecart(m.d, auj) < 2)) return { t: 'Une pesée garde ton plan précis', s: 'Le matin, avant de manger, quatre fois par semaine.', b: bouton('Me peser', 'peser') + manger('b2', 1), pq: { pourquoi: 'Avec 4 pesées par semaine et tes repas notés, l’app trouve ta vraie dépense et corrige ta cible. Une seule pesée ne veut rien dire.', regles: ['tendance_poids', 'ajustement_adaptatif'] } };
  }
  return { t: c.type === 'repos' ? 'Repos : c’est prévu' : 'Tout est fait pour aujourd’hui', s: c.type === 'repos' ? 'Ton muscle se bâtit maintenant. Ta série continue.' : 'Le repos compte aussi. À demain.', b: manger('b2'), pq: { pourquoi: 'Le repos fait partie du plan : il compte dans ta série et rapporte des points. En faire plus n’allume pas le corps plus vite.', regles: ['plafond_jours', 'volume_cible'] } };
}
const nomBonus = (p) => e((p?.nom || 'haut du corps').split(',')[0].toLowerCase());

export function rendu() {
  return `<header class="tete"><button class="jour-t" data-a="journee:${cle()}"><h1>${dire(cle(), 'long')}</h1><span></span></button><button class="niv" data-a="aller:niveau" aria-label="Voir mes niveaux"></button><button type="button" class="ib" data-a="reglages" aria-label="Réglages">${ic('reglages')}</button></header>
  <div class="rappel"></div>
  <div class="scene"><canvas class="arcs" aria-hidden="true"></canvas><canvas class="gl" role="img" aria-label="Corps vu de face et de dos, muscles allumés cette semaine"></canvas>
  <button class="allumes" data-a="liste-muscles"></button><button class="vue" data-a="tourner"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4.500 9.500C6 7 8.700 6 12 6c4.700 0 8.500 2.200 8.500 5.200 0 2.600-3 4.600-7 5M4.500 5v4.500H9M3.700 12.500c.500 2 2.800 3.400 6 3.800"/></svg><span>Dos</span></button>
  <button class="lect g" data-a="aller:manger"></button><button class="lect d" data-a="aller:manger"></button></div>
  <ol class="sem" aria-label="Entraînements de la semaine"></ol><div class="tendance"></div><section class="ensuite" aria-label="À faire ensuite"></section>`;
}
const libVue = () => { const b = $('.vue'); if (!b || !C) return; $('span', b).textContent = C.dos ? 'Face' : 'Dos'; b.classList.toggle('dos', C.dos); };
export function apres(el) {
  C = new Corps($('.gl', el), { h: 2.02, y: -0.035, balayage: !demarre && !calme(), surTouche: (z) => { if (C.finir) { C.finir(); return; } if (z) muscle(z); } }); C.surTour = libVue; A = new Arcs($('.arcs', el));
  if (C.panne) el.classList.add('sans-gl'); C.chargement.catch(() => el.classList.add('sans-gl'));
  // Semaine finie, pas encore refermée : le corps reste comme dimanche soir jusqu'à « Commencer la semaine ».
  const l = lundi(cle()), sv = S.reglages.semaineVue; bilanDe = sv && sv < l && !S.actif && S.seances.some((s) => s.d >= sv && s.d < l) && !S.seances.some((s) => s.d >= l) ? sv : null; if (!bilanDe && sv && sv < l) ecrireReglages({ semaineVue: l });
  const W = bilanDe ? corps(bilanDe, false) : corps(), C0 = C; C.lumiere(W.A, false); C.dorer(W.complet ? 1 : 0, 0); A.or = W.complet ? 1 : 0; maj(el, true);
  if (!demarre) {
    demarre = true; const long = S.reglages.demarrageLe !== cle(), ms = long ? 1300 : 450; if (long) { ecrireReglages({ demarrageLe: cle() }); son('allumage'); }
    if (calme()) { donner(); return; }
    // Le corps arrive éteint. À 55 % du balayage, les textes entrent, les chiffres montent et les muscles s'allument des pieds à la tête.
    el.classList.add('demarre'); el.style.setProperty('--dem', long ? 1 : 0.5); C.lumiere({}, false); C.dorer(0, 0); A.or = 0; A.rev = 0; for (const x of [A.en, A.pr, A.so]) x.saut(0); let ouvert = false;
    const ouvrir = () => { if (ouvert) return; ouvert = true; el.classList.remove('demarre'); compter('h-mus', 'h-kcal', 'h-prot', 'h-rep', 'h-hpr'); donner(); const V = bilanDe ? W : corps(); C0.lumiere(V.A, true, long ? 420 : 160); if (V.complet) setTimeout(() => dorerTout(true), long ? 900 : 500); };
    el.querySelector('.scene').addEventListener('pointerdown', () => C0.finir?.(), { once: true });
    let t = 0; const arcs = () => chaque((dt) => { t += (dt * 1000) / ms; A.rev = borne(t * 1.5); A.dessiner(); return A.rev >= 1 ? false : undefined; });
    C.chargement.then(() => { arcs(); return C0.demarrer(ms, (p) => { if (p > 0.55) ouvrir(); }); }).catch(() => {}).then(() => { A.rev = 1; A.dessiner(); ouvrir(); });
  } else donner();
}
// La semaine complète passe du bleu à l'or, corps et socle ensemble, et y reste jusqu'à dimanche soir.
let finOr = null; function dorerTout(on) { const v = on ? 1 : 0, c = A; finOr?.(); if (!C || !c) return; C.dorer(v); if (c.or === v) return; if (calme()) { c.or = v; c.dessiner(); return; } const a = c.or; let t = 0; finOr = chaque((dt) => { t += dt / 0.9; c.or = a + (v - a) * borne(t); c.dessiner(); return t < 1 ? undefined : false; }); }
let vals = null; const donner = () => { if (!vals) return; A.en.vers(vals.en); A.pr.vers(vals.pr); A.so.vers(vals.n); };
export function maj(el, premier) {
  if (S.actif) bilanDe = null; const b = bilan(), j = b.jour, c = b.cib, W = bilanDe ? corps(bilanDe, false) : corps(), J7 = semaineVue(), et = etatSemaine(semaine(), S.seances, b.auj).filter((x) => !x.fac && x.saut !== 'douleur' && x.saut !== 'maladie'), faits = et.filter((x) => x.fait).length, codes = new Set(et.filter((x) => x.fait).map((x) => x.c)), sc = sansCal(), H = sc ? habitudes(j.e) : null;
  vals = { en: sc ? (H.repas / 3) * 1 : c.kcal ? j.tot[0] / c.kcal : 0, pr: sc ? H.proteines / 3 : c.prot ? j.tot[1] / c.prot : 0, n: D.muscles.reduce((a, m) => a + (W.neutres.includes(m.id) ? 0 : W.L[m.id]), 0) }; A.tot = W.total; A.sans = sc; if (!premier) { donner(); C.lumiere(W.A); dorerTout(W.complet); }
  C.viser(S.actif ? visesDe(S.actif) : []);
  $('.jour-t span', el).textContent = `${TYPE[c.type]}${sc || c.glu == null ? '' : `, ${nb(c.glu)} g de glucides`}`; $('.jour-t', el).dataset.t = c.type;
  $('.niv', el).innerHTML = `<span>Niv.</span><b>${b.niv.n}</b><span class="jauge or" data-jauge="niv" data-v="${b.niv.part}"><i></i></span>`;
  $('.allumes', el).innerHTML = `<b>${num('h-mus', W.part)}<small> %</small></b><span>${bilanDe ? 'la semaine passée' : 'du corps allumé'}</span>`;
  $('.lect.g', el).innerHTML = sc ? `<b>${num('h-rep', H.repas)}</b><span>repas noté${H.repas > 1 ? 's' : ''}</span>` : `<b>${num('h-kcal', j.tot[0])}</b><span>/ ${nb(c.kcal)} kcal</span>`; $('.lect.d', el).innerHTML = sc ? `<b>${num('h-hpr', H.proteines)}</b><span>avec protéines</span>` : `<b>${num('h-prot', j.tot[1])}<small> g</small></b><span>/ ${nb(c.prot)} g prot.</span>`;
  $('.sem', el).innerHTML = J7.map((k) => { const prevue = k.seance?.fait && codes.has(k.seance.c), joue = k.type === 'sport' && S.seances.some((s) => s.d === k.d && s.type === 'sport'), plus1 = k.fait && !prevue && !joue; return `<li class="${prevue || joue ? 'fait' : plus1 ? 'extra' : ''} t-${k.type} ${k.d === b.auj ? 'auj' : ''}"><button data-a="journee:${k.d}" aria-label="${dire(k.d, 'long')} : ${k.fait ? 'fait' : TYPE[k.type].toLowerCase()}"><i></i>${dire(k.d, 'jour')[0].toUpperCase()}</button></li>`; }).join('') + `<li class="tot" aria-label="${faits} séances sur ${et.length}"><b>${faits}<small> / ${et.length}</small></b><span>séances</span></li>`;
  $('.tendance', el).innerHTML = tendance(b);
  const s = suite(b); retenir(s.pq || null); const P = $('.ensuite', el), t0 = $('h2', P)?.innerHTML; if (t0) P.style.minHeight = `${P.offsetHeight}px`; P.removeAttribute('aria-busy'); P.innerHTML = `<div class="e-t"><h2>${s.t}</h2>${s.pq ? '<button class="pq" data-a="pourquoi">Pourquoi</button>' : ''}</div><p>${s.s}</p><div class="${(s.b.match(/<button/g) || []).length > 1 ? 'duo' : ''}">${s.b}</div>`; if (t0 && t0 !== $('h2', P).innerHTML) for (const x of P.children) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
  const rapDr = rappelDrive(), tard = (S.reglages.vus?.pesee || '') > b.auj, ph = sc ? 0 : aCompleter().filter((x) => x.d >= plus(b.auj, -7)); $('.rappel', el).innerHTML = S.reglages.rappelPesee !== false && !tard && new Date().getHours() < 12 && peseeDue() ? `<div class="rap-p"><button data-a="peser">${ic('progres', 20)}<span>Ta pesée du matin</span><b>Me peser</b></button><button class="ib" data-a="pesee-tard" aria-label="Pas aujourd’hui">${ic('x', 18)}</button></div>` : ph.length ? `<button data-a="completer:${e(ph.at(-1).id)}">${ic('photo', 20)}<span>${ph.length > 1 ? `${ph.length} repas en photo attendent` : 'Un repas en photo attend'} ses chiffres.</span><b>Compléter</b></button>`.replace(ph.length > 1 ? ' ses ' : '\0', ' leurs ') : rapDr ? rapDr : rapDr === false && sauvegardeDue() ? `<button data-a="exporter">${ic('info', 20)}<span>Ta dernière sauvegarde date d’une semaine ou plus.</span><b>Sauvegarder</b></button>` : '';
  animer(el); libVue(); el.classList.remove('serre'); if (el.offsetHeight > innerHeight - el.parentNode.getBoundingClientRect().top - scrollY + (document.querySelector('.avis.en-haut')?.offsetHeight || 0) + 8) el.classList.add('serre'); // grande police ou petit écran : l'action du jour reste visible
}
const visesDe = (a) => { const x = D.exo[a.plan[a.i]?.x]; return x ? x.muscles_principaux.filter((m) => D.muscle[m]) : []; };

/* Fiche d'un muscle : séries faites, dose de la semaine, exercices qui le travaillent. */
export function muscle(id) {
  const m = D.muscle[id]; if (!m) return; retour('verrou'); const W = corps(), s = W.series[id] || 0, neutre = W.neutres.includes(id), ds = dose(m, W.prevu), r = Math.max(0, ds - s); C?.choisir(id); const ec = $('.e-accueil'); ec?.classList.add('fiche'); C?.cadrer(cadre(id)); scrollTo(0, 0);
  const pr = D.exercices.filter((x) => x.muscles_principaux.includes(id)), proch = prochaine(), ex = [...pr.filter((x) => proch?.exos.some((q) => q.x === x.id)), ...pr].filter((x, i, t) => t.indexOf(x) === i).slice(0, 5);
  feuille(() => `<div class="gros-chiffre"><b>${nb(s, 1)}</b><span>sur ${nb(ds, 1)} séries cette semaine</span></div>${jauge('mus-' + id, s / ds, 'froid')}<p class="etat">${neutre ? 'Pas au programme cette semaine.' : r <= 0 ? 'Allumé jusqu’à dimanche soir.' : s ? `Encore ${nb(r, 1)} ${r > 1 ? 'séries' : 'série'} pour l’allumer au complet.` : `${nb(ds, 1)} séries cette semaine l’allument au complet.`}</p>${D.sportMuscles.includes(id) && S.seances.some((x) => x.type === 'sport' && x.d >= W.lundi) ? '<p class="etat">Sollicité par ton sport. Seule la musculation l’allume.</p>' : ''}<h3>Exercices pour ce muscle</h3><ul>${ex.map((x) => `<li class="ligne fixe"><span><b>${e(x.nom)}</b><small>${proch?.exos.some((q) => q.x === x.id) ? `Prévu dans ${e(proch.nom)}` : 'Au catalogue'}</small></span></li>`).join('') || '<li class="rien">Ce muscle travaille surtout comme muscle secondaire.</li>'}</ul><p class="texte petit">Une série compte 1 pour un muscle principal et 0,5 pour un muscle secondaire. La dose suit ton plan de la semaine${ds < m.dose_semaine ? `, plus léger que la dose habituelle de ${nb(m.dose_semaine)} séries` : ''}.</p>`, { titre: e(m.nom), cl: 'f-muscle', surFermer: () => { $('.e-accueil')?.classList.remove('fiche'); C?.choisir(null); C?.cadrer({ x: 0, y: -0.035, h: 2.02 }); } });
}
// Le muscle choisi se place au milieu de la partie libre, au-dessus de la fiche.
export const cadre = (id) => { const c = C?.g?.centre, i = ZONES.indexOf(id), y = c && i > 0 ? c[i * 3 + 1] : 0.2, sc = $('.scene')?.getBoundingClientRect(), h = 1.35, libre = sc ? borne((innerHeight * 0.5 - sc.top) / sc.height, 0.3, 1) : 0.7; return { x: 0, h, y: y - h * (0.5 - libre / 2) }; };
agir({
  // Le corps s'éteint de la tête aux pieds, les chiffres descendent avec lui, puis la semaine commence.
  'semaine-neuve': async (_, t) => { $('.ensuite')?.setAttribute('aria-busy', 'true'); bilanDe = null; await ecrireReglages({ semaineVue: lundi(cle()) }); if (!C) return; son('retire'); dorerTout(false); C.lumiere(corps().A, true, -500); const el = $('.e-accueil'), W = corps(); A.so.vers(D.muscles.reduce((a, m) => a + (W.neutres.includes(m.id) ? 0 : W.L[m.id]), 0)); setTimeout(() => { if (el?.isConnected) maj(el); }, calme() ? 0 : 420); },
  tourner: () => { retour('touche'); C?.tourner(!C.dos); libVue(); },
  'liste-muscles': () => { retour('touche'); const W = corps(); const f = feuille(() => `<p class="officiel">${W.n} sur ${W.total} complets</p><ul>${[...D.muscles].sort((a, b) => W.L[b.id] - W.L[a.id]).map((m) => `<li><button class="ligne" data-m="${m.id}"><span><b>${e(m.nom)}</b>${jauge('lm-' + m.id, W.L[m.id], W.complet ? 'or' : 'froid')}</span><em>${nb(W.series[m.id] || 0, 1)}<small>sur ${nb(dose(m, W.prevu), 1)} séries</small></em></button></li>`).join('')}</ul>`, { titre: 'Muscles de la semaine', plein: true }); f.el.addEventListener('click', (v) => { const t = v.target.closest('[data-m]'); if (t) { f.fermer(); setTimeout(() => { C?.tourner(/arriere$/.test(D.muscle[t.dataset.m].vue) && D.muscle[t.dataset.m].vue !== 'avant_et_arriere'); muscle(t.dataset.m); }, 320); } }); },
});
// Prises pour vivant.js : la vue 3D, et un arc qui réagit au doigt ('en' énergie, 'pr' protéines, 'so' socle).
export const vue3d = () => C, pulser = (k, v) => { if (A && !calme()) A[k].pousse(v); };
// L'écran part : on libère sa vue 3D. La fermeture vise cette vue-là, pas celle du prochain passage.
export const quitter = () => { const c = C, a = A; finOr?.(); a?.ro.disconnect(); return () => c?.detruire(); };
