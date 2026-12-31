// Bouton Retour d'Android : une entrée d'historique par couche ouverte (feuille ou séance), jamais une de plus ni une de moins.
// history.back() est différé. Avant, une feuille ouverte juste après une fermeture perdait son entrée, et le recul suivant quittait l'app.
// Ici, un seul endroit touche à l'historique : il compare les couches ouvertes au niveau réel, et ne fait rien tant qu'un recul est en route.
const couches = []; let niveau = 0, but = null, tard = 0;
const lu = () => { const s = globalThis.history?.state; return Number.isInteger(s?.n) ? s.n : s?.f || s?.m ? 1 : 0; }; // f et m : entrées laissées par une version d'avant
function ajuster() {
  if (but != null) return;
  while (niveau < couches.length) history.pushState({ n: ++niveau }, '');
  if (niveau > couches.length && !tard) tard = setTimeout(() => { tard = 0; if (but != null || niveau <= couches.length) return; but = couches.length; history.go(but - niveau); });
}
// Ouvre une couche. fermer : ce que fait le bouton Retour. Rend la fonction à appeler quand la couche se ferme autrement.
export function couche(fermer) { const o = { fermer }; couches.push(o); ajuster(); return () => { const i = couches.indexOf(o); if (i >= 0) { couches.splice(i, 1); ajuster(); } }; }
// Un recul demandé par l'app est-il en route?
export const enRecul = () => but != null || !!tard;
export function surRetour() { const avant = but ?? niveau; niveau = lu(); but = null; for (let n = avant - niveau; n > 0 && couches.length; n--) couches.pop().fermer(); ajuster(); }
export const demarrer = () => { niveau = lu(); ajuster(); };
globalThis.addEventListener?.('popstate', surRetour);
