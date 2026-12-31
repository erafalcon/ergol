// Pesée du jour, poids visé, et la courbe qui se présente juste après. On compare la tendance à la ligne, jamais la pesée d'un seul jour.
import { S, D, bilan, mettre, uid, uP, mesCibles, ecrireProfil, plusTard, tendancePoids, sansCal, deL, uL } from '../store.js';
import { agir, app, gagner } from '../app.js';
import { e, bouton, nb, nbf, signe, demander, feuille, unefois, $ } from '../ui.js';
import { cle, plus, dire, deCle, ecart } from '../dates.js';
import { deKg, versKg, points } from '../calc.js';
import { BORNES } from '../sauvegarde.js';
import { retour } from '../fx.js';
import { CourbePoids } from '../vues.js';
import * as W from '../poids.js';
const u = () => uP(), aff = (kg) => deKg(kg, u()), RN = () => D.regles.nutrition, poids = (kg) => `${nbf(aff(kg), 1)} ${u()}`;
export const pesees = () => points(S.mesures, 'poids');
export const lecture = () => W.lecture(S.profil, tendancePoids(), cle());
export const peseeDue = () => !sansCal() && !S.mesures.some((m) => m.d === cle() && m.poids);
export const donneesCourbe = (plage, neuf) => ({ T: tendancePoids().map((q) => ({ d: q.d, v: aff(q.v) })), P: pesees().map((q) => ({ d: q.d, v: aff(q.v) })), profil: S.profil, conv: aff, u: u(), plage, auj: cle(), neuf, titre: phrase().join(' ') });
// Deux phrases : où tu en es, puis ce que ça veut dire. Au-dessus de la ligne, le ton reste neutre et on rappelle ce qui avance.
export function phrase() {
  const l = lecture(); if (l.etat === 'vide') return ['Ta courbe commence à la première pesée.', '']; if (l.etat === 'forme') return [`Ta tendance se forme : encore ${l.reste} ${l.reste > 1 ? 'pesées' : 'pesée'}.`, 'D’un jour à l’autre, l’eau et le sel font bouger la balance.'];
  const t = `Tendance : ${poids(l.v)}.`; if (l.etat === 'libre') return [t, 'Fixe un poids visé pour voir ta ligne.']; if (l.etat === 'atteint') return [`${t} Poids visé atteint.`, 'Tu peux le garder comme ligne à maintenir, ou en choisir un autre.'];
  const d = Math.abs(aff(l.v) - aff(l.ligne)), pres = d < 0.15, a = pres ? `${t} Sur ta ligne.` : `${t} ${nbf(d, 1)} ${u()} ${l.diff < 0 ? 'sous' : 'au-dessus de'} ta ligne.`; if (l.devant || pres) return [a, l.maintien ? 'Une variation d’une semaine à l’autre est normale.' : 'Rien à changer : garde ton plan.'];
  const r = bilan().recomp, x = [r.force?.v > 0.005 && `ta force monte de ${nb(r.force.v * 100, 1)} %`, r.taille < -0.4 && `ton tour de taille baisse de ${nb(Math.abs(deL(r.taille)), 1)} ${uL()}`].filter(Boolean); return [a, x.length ? `En 28 jours, ${x.join(' et ')} : la balance ne dit pas tout.` : 'L’écart se lit sur plusieurs semaines, pas sur une journée.'];
}
const dateBut = (b) => { const a = W.arrivee(b); return a ? `vers le ${dire(a, 'date')}${a.slice(0, 4) !== cle().slice(0, 4) ? ` ${a.slice(0, 4)}` : ''}` : ''; };
export const resumeBut = () => { const b = S.profil.butPoids; return b ? (W.maintien(b) ? `Maintenir ${poids(b.v)}` : `${poids(b.v)}, ${dateBut(b)}`) : ''; };

/* ---------- Poids visé ---------- */
export async function fixerBut() {
  const T = tendancePoids().at(-1), de = T ? T.v : S.profil.kg, min = W.poidsMin(S.profil.cm), av = S.profil.butPoids, dep = aff(min), v = await demander({ titre: 'Poids visé', unite: u(), valeur: av ? aff(av.v) : aff(de), min: Math.ceil(dep * 10) / 10, max: u() === 'lb' ? 900 : 400, ok: 'Suivant', surMaj: (x) => (x > 0 && x < dep ? `Le plus bas possible ici est ${nb(Math.ceil(dep), 0)} ${u()} : un IMC de 18,5 pour ta taille.` : `Aujourd’hui, ta tendance est à ${poids(de)}.`) }); if (v == null) return false;
  const vise = Math.max(min, Math.round(versKg(v, u()) * 1000) / 1000), z = W.vitesses(de, vise, RN()), q = W.vitesseProposee(de, vise, mesCibles().deficit || 0, RN()); let b = { v: vise, de: Math.round(de * 1000) / 1000, d: cle(), r: q.r }, mot = '';
  return new Promise((ok) => {
    const garde = unefois(), M = W.maintien(b), f = feuille(() => `<div class="gros-chiffre"><b>${nbf(aff(b.v), 1)}</b><span>${u()}${M ? ', à maintenir' : `, soit ${signe(aff(b.v) - aff(b.de), 1)} ${u()}`}</span></div>${M ? '<p class="texte">Ta ligne sera droite. Rester à 1 % près, c’est maintenir.</p>' : `<button class="ligne-champ" data-c="r"><span>Rythme</span><b>${nbf(aff(b.r), u() === 'lb' ? 1 : 2)} ${u()} par semaine</b></button><button class="ligne-champ" data-c="s"><span>Arrivée estimée</span><b>${dateBut(b).replace(/^vers le /, '')}</b></button><p class="texte petit" role="status">${mot || (q.duPlan ? `Rythme tiré de ta cible de calories${q.plafonnee ? ', ramené au maximum conseillé' : ''}.` : 'Ta cible de calories ne vise pas ce sens : ce rythme est le plus doux de la zone conseillée. Ta cible ne change pas.')} Le poids réel zigzague; la ligne, non.</p>`}${bouton(av ? 'Changer ma ligne' : 'Tracer ma ligne', 'but-ok')}`, { titre: 'Ta ligne objectif', surFermer: (x) => ok(!!x) });
    f.el.addEventListener('click', async (ev) => { const t = ev.target.closest('button'); if (!t) return; ev.stopPropagation(); const lim = (r) => { const y = Math.min(z.max, Math.max(z.min, r)); mot = r > z.max + 1e-6 ? `Le maximum conseillé est ${nbf(aff(z.max), u() === 'lb' ? 1 : 2)} ${u()} par semaine : au-delà, tu risques de perdre du muscle.` : 'Rythme choisi par toi.'; b = { ...b, r: y }; f.maj(); };
      if (t.dataset.c === 'r') { const x = await demander({ titre: 'Rythme', unite: `${u()} par semaine`, valeur: Math.round(aff(b.r) * 100) / 100, dec: 2, min: 0.05, max: 9, ok: 'OK' }); if (x) lim(versKg(x, u())); } else if (t.dataset.c === 's') { const x = await demander({ titre: 'Dans combien de semaines', unite: 'semaines', valeur: Math.round(ecart(b.d, W.arrivee(b)) / 7), dec: 0, min: 1, max: 260, ok: 'OK' }); if (x) lim(Math.abs(b.v - b.de) / x); }
      else if (t.dataset.a === 'but-ok') await garde(ev, async () => { b.r = Math.round(b.r * 1e4) / 1e4; await ecrireProfil((p) => W.changerBut(p, b)); retour('valide'); f.fermer(true); app.maj(); }); });
  });
}

/* ---------- Pesée, puis la courbe tout de suite ---------- */
export async function peser() {
  const der = pesees().at(-1), r = await demander({ titre: 'Ton poids', unite: u(), valeur: der ? aff(der.v) : '', note: der ? `Dernière pesée : ${poids(der.v)}, ${dire(der.d)}` : 'Le matin, avant de manger, donne la lecture la plus stable.', min: Math.ceil(aff(BORNES.poidsMin)), max: Math.floor(aff(BORNES.poids)), choix: [[cle(), 'Aujourd’hui'], [plus(cle(), -1), 'Hier']] }); if (!r?.v) return false; const d = r.choix, m = S.mesures.find((x) => x.d === d);
  await gagner(() => mettre('mesures', { ...(m || { id: uid(), d, t: d === cle() ? Date.now() : deCle(d).getTime() }), poids: Math.round(versKg(r.v, u()) * 1000) / 1000 })); app.maj(); if (!sansCal()) presenter(d); return true;
}
export function presenter(neuf) {
  let G = null, clos = false; const offre = () => !S.profil.butPoids && !(S.reglages.vus?.butPoids > cle());
  const f = feuille(() => { const [a, b] = phrase(); return `<div class="cp-hote"></div><p class="cp-mot">${e(a)}</p><p class="texte petit">${e(b)}</p>${offre() ? `<div class="duo">${bouton('Plus tard', 'cp-tard', { v: 'b2' })}${bouton('Poids visé', 'cp-but')}</div>` : `${bouton('Fermer', 'cp-fin')}<button class="lien centre" data-a="cp-but">${S.profil.butPoids ? 'Changer mon poids visé' : 'Fixer un poids visé'}</button>`}`; }, { titre: 'Ton poids', cl: 'f-poids', surFermer: () => { clos = true; G?.detruire(); } });
  const tracer = (n) => { G?.detruire(); G = new CourbePoids($('.cp-hote', f.el)); G.donner(donneesCourbe(pesees().length > 40 ? 84 : 28, n)); }; setTimeout(() => clos || tracer(neuf), 60);
  f.el.addEventListener('click', async (ev) => { const t = ev.target.closest('[data-a]'); if (!t) return; ev.stopPropagation(); retour('touche'); if (t.dataset.a === 'cp-fin') f.fermer(); else if (t.dataset.a === 'cp-tard') { f.fermer(); await plusTard('butPoids', 30); } else if ((await fixerBut()) && !clos) { f.maj(); tracer(false); } });
}
agir({ peser, 'but-poids': fixerBut, 'courbe-poids': () => presenter(false), 'pesee-tard': async () => { await plusTard('pesee', 1); app.maj(); } });
