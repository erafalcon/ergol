// Registre commun : actions déclenchées par data-a="nom:argument", navigation, redessin.
import { bilan, S, D, ecrireReglages } from './store.js';
import { niveauAtteint } from './hud.js';
import { avis } from './ui.js';
export const ACT = {};
export const agir = (o) => Object.assign(ACT, o);
export const app = { ecran: 'accueil', maj() {}, aller() {} };
// Exécute une écriture, puis annonce ce qu'elle a débloqué.
// sobre : rien à fêter, par exemple après un malaise. Points, médailles et niveau sont gardés, sans scène ni son.
// muet : les médailles sont rendues à l'appelant au lieu d'être annoncées, par exemple pour le rapport de séance.
export async function gagner(f, { muet, sobre } = {}) {
  const a = bilan(); await f(); const b = bilan();
  const nouv = b.med.filter((m) => m.fini && !a.med.find((x) => x.id === m.id).fini);
  if (nouv.length && !muet && !sobre) setTimeout(() => avis(nouv.length > 1 ? `${nouv.length} médailles débloquées` : `Médaille débloquée : ${nouv[0].nom}`, { action: 'Voir', faire: () => app.aller('niveau') }), 500);
  if (b.niv.n > a.niv.n && b.niv.n > (S.reglages.niveauVu || 1)) { await ecrireReglages({ niveauVu: b.niv.n }); if (!sobre) niveauAtteint({ n: b.niv.n, points: b.pts, reste: b.niv.haut - b.pts, avant: b.niv.n - a.niv.n > 1 ? 0 : a.niv.part, part: b.niv.part }); }
  return { ...b, nouv };
}
export const REPAS = { dej: 'Déjeuner', din: 'Dîner', sou: 'Souper', col: 'Collation' };
export const repasDuMoment = (h = new Date().getHours()) => (h < 11 ? 'dej' : h < 15 ? 'din' : h >= 17 && h < 21 ? 'sou' : 'col');
export const aliment = (id) => S.aliments.find((a) => a.id === id) || D.aliment?.get(id);
