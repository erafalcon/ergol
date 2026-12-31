import { S, D, chargerDonnees, chargerAliments, ouvrirEtat, ecrireReglages, assurer, semaine, perime, relire, brut, copieAvant, remplacerTout, PasEnregistre } from './store.js';
import { ACT, agir, app } from './app.js';
import { $, $$, ic, animer, feuilleOuverte, avis, pasEcrit, relogerAvis } from './ui.js';
import { retour, calme, ressort, RAIDE, suivreCalme, preparerSon } from './fx.js';
import { cle, chrono, lundi } from './dates.js';
import { indexer } from './recherche.js';
import * as accueil from './ecrans/accueil.js';
import * as manger from './ecrans/manger.js';
import * as bouger from './ecrans/bouger.js';
import * as progres from './ecrans/progres.js';
import * as niveau from './ecrans/niveau.js';
import { accueillir } from './ecrans/reglages.js';
import { reprendre } from './ecrans/photo.js';
import './ecrans/pesee.js';
import { morpher } from './morphe.js';
import { proposerMouvement } from './vivant.js';
import { demarrer as demarrerPile } from './pile.js';
const E = { accueil, manger, bouger, progres, niveau }, ORDRE = Object.keys(E), NOMS = { accueil: 'Accueil', manger: 'Repas', bouger: 'Séances', progres: 'Progrès', niveau: 'Niveau' }, racine = $('#app'); let vue = null, trait = null;
const COURBE = 'cubic-bezier(.16,1,.3,1)';
let ancienId = null;
function poser(sens) {
  const ancien = vue, id = app.ecran, liberer = ancien && E[ancienId]?.quitter?.(); ancienId = id; vue = document.createElement('main'); vue.className = `ecran e-${id}`; vue.innerHTML = E[id].rendu(); $('.pile-ecrans').append(vue); scrollTo(0, 0); animer(vue); E[id].apres?.(vue);
  // Les écrans sont côte à côte, dans l'ordre de la barre : on glisse vers celui qu'on a choisi.
  // Changer d'avis en plein glissement repart de la position à l'écran, sans saut.
  if (ancien) {
    ancien.setAttribute('aria-hidden', 'true'); ancien.inert = true; const oter = () => { ancien.remove(); liberer?.(); }; for (const x of $$('.ecran.sort')) x.finir?.();
    if (!sens) { oter(); vue.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160 }); } else if (calme()) { oter(); vue.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 }); }
    else { const st = getComputedStyle(ancien), de = st.transform, op = st.opacity; for (const x of ancien.getAnimations()) x.cancel(); ancien.classList.add('sort'); ancien.finir = oter; ancien.animate([{ transform: de, opacity: op }, { transform: `translate3d(${-sens * 28}%,0,0)`, opacity: 0 }], { duration: 240, easing: 'cubic-bezier(.3,0,.8,.6)', fill: 'forwards' }).onfinish = () => { ancien.finir = null; oter(); }; vue.animate([{ transform: `translate3d(${sens * 100}%,0,0)` }, { transform: 'none' }], { duration: 380, easing: COURBE }); }
  }
  relogerAvis();
}
app.aller = (id) => { if (!E[id]) return; if (S.profil && !semaine()) { assurer().then(() => app.aller(id)).catch(pasEcrit); return; } while (feuilleOuverte()) feuilleOuverte().fermer(); const a = ORDRE.indexOf(app.ecran), b = ORDRE.indexOf(id); if (a === b) { scrollTo({ top: 0, behavior: calme() ? 'auto' : 'smooth' }); return; } if (id === 'manger') manger.remettreAujourdhui(); app.ecran = id; poser(b > a ? 1 : -1); nav(); };
app.maj = (sens) => { redessiner(sens); dispatchEvent(new Event('ergol-maj')); };
const redessiner = (sens) => { suivreCalme(); if (!vue) return; if (S.profil && !semaine()) { assurer().then(() => app.maj(sens)).catch(pasEcrit); return; } const m = E[app.ecran]; if (m.maj) { m.maj(vue); return; } const y = scrollY; if (sens && !calme()) { vue.innerHTML = m.rendu(); vue.animate([{ transform: `translate3d(${sens * 24}px,0,0)`, opacity: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: COURBE }); } else morpher(vue, m.rendu()); animer(vue); m.apres?.(vue); scrollTo(0, y); };
function nav() { for (const b of $$('nav [data-a]')) { const on = b.dataset.a === `aller:${app.ecran}`; on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); } trait?.vers(ORDRE.indexOf(app.ecran)); }
function monter() {
  racine.innerHTML = `${S.demo ? '<div class="demo" role="note"><span>Démo : données fictives</span><button data-a="demo-fin">Retirer</button></div>' : ''}<div class="pile-ecrans"></div><nav aria-label="Navigation"><i class="trait"></i>${ORDRE.map((k) => `<button data-a="aller:${k}">${ic(k)}<span>${NOMS[k]}</span></button>`).join('')}</nav>`; document.body.classList.toggle('mode-demo', S.demo);
  const t = $('nav .trait'); trait = ressort(0, (v) => { t.style.transform = `translate3d(${v * 100}%,0,0)`; }, RAIDE); vue = null; app.ecran = 'accueil'; poser(0); nav(); if (S.actif) bouger.ouvrirMission(); else reprendre().catch(pasEcrit); proposerMouvement();
}
agir({ aller: (id) => app.aller(id), 'fermer-feuille': () => feuilleOuverte()?.fermer(), 'relancer': () => location.reload() });
document.addEventListener('ergol', (v) => ACT[v.detail]?.());
// Deux touches avant la fin de l'écriture ne notent pas deux fois la même chose : le bouton survit maintenant à la mise à jour.
// Les gestes qui ajoutent quelque chose ignorent aussi un second toucher dans le tiers de seconde.
const AJOUTS = new Set(['copier-hier', 'rapide', 'complete', 'bonus']), enCours = new Map(), libre = (cle, t, ms) => { const q = enCours.get(cle); return !q || (!q.court && t >= q.fin && t - q.debut >= ms); };
document.addEventListener('click', (v) => { const t = v.target.closest('[data-a]'); if (!t || t.disabled) return; const [a, ...r] = t.dataset.a.split(':'); if (!ACT[a]) return; const k = t.dataset.a, h = v.timeStamp; if (!libre(k, h, AJOUTS.has(a) ? 350 : 0)) return; if (t.closest('nav')) retour('cran'); else if (!['rapide', 'copier-hier'].includes(a)) retour('touche'); const q = ACT[a](r.join(':'), t); if (q?.then) { const o = { court: true, debut: h, fin: 0 }, fin = () => { o.court = false; o.fin = performance.now(); }; enCours.set(k, o); q.then(fin, fin); } });
setInterval(() => { for (const n of $$('[data-chrono]')) n.textContent = chrono((Date.now() - n.dataset.chrono) / 1000); }, 1000);
// Minuit passé, même si l'app est restée ouverte : la nouvelle journée est prête et l'écran suit.
let jour = cle(); const nouveauJour = () => { if (!vue || jour === cle()) return; jour = cle(); assurer().then(() => app.maj()).catch(pasEcrit); }; setInterval(nouveauJour, 1000);
// Un autre onglet a écrit : on relit tout, la séance en cours comprise.
const suivre = async () => { if (!vue || !perime()) return; await relire(); if (!S.profil) { location.reload(); return; } app.maj(); bouger.suivreSeance(); };
addEventListener('storage', (v) => { if (v.key === 'ergol.mode') location.reload(); else if (v.key === 'ergol.maj') suivre(); });
// Un geste ne part jamais de données dépassées : on relit d'abord, puis le même geste est rejoué.
document.addEventListener('click', (v) => { if (!vue || !perime()) return; v.preventDefault(); v.stopImmediatePropagation(); const t = v.target.closest('button,a'), meme = t && JSON.stringify(t.dataset), txt = t?.textContent; suivre().then(() => { const n = !t ? null : t.isConnected && !t.closest('.sort') ? t : $$('button,a').find((b) => !b.closest('.sort,.part') && JSON.stringify(b.dataset) === meme && b.textContent === txt); if (n && !n.disabled) n.click(); }).catch(pasEcrit); }, true);
document.addEventListener('visibilitychange', () => { if (!document.hidden) suivre().then(nouveauJour); });
// Toute écriture refusée finit ici si l'écran ne l'a pas déjà annoncée.
addEventListener('unhandledrejection', (v) => { if (v.reason instanceof PasEnregistre) { v.preventDefault(); pasEcrit(v.reason); } });
// L'app ne démarre pas : les données restent accessibles, en fichier ou par la copie d'avant la dernière restauration.
agir({ 'panne-copie': async () => { const u = URL.createObjectURL(new Blob([JSON.stringify(await brut())], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = `ergol-${cle()}.json`; a.click(); }, 'panne-avant': async () => { try { await remplacerTout(await copieAvant()); } catch { /* le redémarrage dira si ça tient */ } location.reload(); } });

demarrerPile(); addEventListener('pointerdown', preparerSon, { once: true });
(async () => {
  try {
    await chargerDonnees(); await ouvrirEtat(); suivreCalme();
    if (!S.profil) { document.documentElement.classList.add('pret'); accueillir(racine, () => { ecrireReglages({ semaineVue: S.reglages.semaineVue || lundi(cle()) }); monter(); }); }
    else { if (!S.reglages.semaineVue) await ecrireReglages({ semaineVue: lundi(cle()) }); monter(); document.documentElement.classList.add('pret'); }
    setTimeout(() => chargerAliments().then(() => indexer(D.aliments)).catch(() => {}), 1500);
  } catch (x) { console.error(x); const lu = !!S.pret, av = lu && (await copieAvant().catch(() => null)); racine.innerHTML = `<main class="panne">${ic('alerte', 40)}<h1>Ergol n’a pas pu démarrer</h1><p>${x?.name === 'VersionError' ? 'Tes données viennent d’une version plus récente d’Ergol. Elles sont intactes. Recharge la page, avec une connexion, pour retrouver cette version.' : x?.name === 'TimeoutError' ? 'Le stockage du téléphone ne répond pas. Ferme Ergol au complet, puis rouvre-le. Tes données ne sont pas touchées.' : x?.name === 'InvalidStateError' || x?.name === 'SecurityError' ? 'Le navigateur bloque le stockage. Quitte la navigation privée, puis réessaie.' : lu ? 'Une donnée enregistrée bloque l’affichage. Garde une copie de tes données avant d’aller plus loin.' : /Quota|Unknown|Abort/.test(x?.name) ? 'Le stockage du téléphone est peut-être plein. Libère un peu de place, puis réessaie. Tes données ne sont pas touchées.' : 'Un fichier manque. Vérifie ta connexion, puis réessaie. Tes données ne sont pas touchées.'}</p><button class="b b1" data-a="relancer"><span>Réessayer</span></button>${lu ? '<button class="b b2" data-a="panne-copie"><span>Garder une copie de mes données</span></button>' : ''}${av ? '<button class="b b2" data-a="panne-avant"><span>Revenir aux données d’avant la restauration</span></button>' : ''}</main>`; }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') { const neuf = !navigator.serviceWorker.controller; let parti = false, premier = neuf; navigator.serviceWorker.addEventListener('controllerchange', () => { if (premier) { premier = false; return; } if (!parti) { parti = true; location.reload(); } }); // la toute première prise en main n'est pas une mise à jour
    const r = await navigator.serviceWorker.register('sw.js').catch(() => null); if (!r) return; const dire = (w) => avis('Nouvelle version prête', { action: 'Installer', faire: () => w.postMessage('installer') }); if (r.waiting && !neuf) dire(r.waiting); r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) dire(w); }); }); }
})();
