// Lecture de macros venues d'ailleurs : texte copié, réponse d'un assistant, CSV ou JSON. Fonctions pures, testées dans tests/lecture.test.mjs.
// Règle : un nombre n'est pris que s'il est rattaché à un nutriment nommé. Le reste demeure vide (null). Rien n'est deviné.
// Résultat : { lignes: [{ n, g, v: [kcal, protéines, glucides, lipides, fibres], par100 }], avis: [phrases], quoi }
export const MAX = { octets: 2e6, lignes: 60, nom: 60, v: [10000, 1000, 1500, 1000, 300], g: 10000 };
const K = 0, P = 1, G = 2, L = 3, F = 4, VIDE = () => [null, null, null, null, null];
// Sans accents, en minuscules, même longueur : les positions restent celles du texte d'origine.
const plat = (s) => [...s].map((c) => { const x = c.normalize('NFD')[0].toLowerCase(); return x.length === c.length ? x : c; }).join('');
const propre = (s) => s.replace(/^\uFEFF/, '').replace(/[\u200B-\u200F\u2060\u202A-\u202E]/g, '').replace(/[\u00A0\u202F\u2007\u2009]/g, ' ').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/\r\n?/g, '\n');
const nomPropre = (s) => s.replace(/[*_`#>]+/g, ' ').replace(/^[^\p{L}\p{N}(\[-]+/u, '').replace(/^(?:voici|here(?:['’]s| is| are))(?=\s).{0,60}?\s(?:pour|for)\s+(?:(?:ta|ton|tes|votre|vos|la|les?|une?|your|the|an?)\s+)?/i, '').replace(/^\s*(?:[-•·–—+]\s+|\d{1,2}[.)]\s+)/, '').replace(/^[\s:;,.|•·–—-]+|[\s:;,|•·–—(=~≈-]+$/g, '').replace(/\(\s*\)/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX.nom);

/* ---------- Nombres : virgule ou point, milliers avec espace, virgule ou point ---------- */
export function nombre(s, energie = false) {
  let x = String(s).trim().replace(/(\d) (?=\d{3}(?!\d))/g, '$1'); if (!/\d/.test(x)) return null; const v = x.lastIndexOf(','), p = x.lastIndexOf('.');
  if (v >= 0 && p >= 0) x = v > p ? x.replace(/\./g, '').replace(',', '.') : x.replace(/,/g, '');
  else if (v >= 0 || p >= 0) { const c = v >= 0 ? ',' : '.', q = x.split(c); if (q.length > 2 || (energie && q[1].length === 3 && /^[1-9]\d{0,2}$/.test(q[0]))) x = q.join(''); else x = q.join('.'); }
  const n = Number(x); return Number.isFinite(n) && n >= 0 ? n : null;
}
const NUM = '\\d{1,3}(?: \\d{3})+(?:[.,]\\d+)?(?!\\d)|\\d+(?:[.,]\\d+)*';

/* ---------- Vocabulaire. L'ordre compte : les pièges d'abord ---------- */
const NON = 'calories (?:from|provenant|des?|du) (?:fat|lipides|gras)|(?:dont |of which |added |total )?(?:sucres?|sugars?)(?: ajoutes| totaux)?|(?:acides gras |matieres grasses |lipides |gras |graisses )?(?:mono|poly)?-?(?:insatures|satures|insaturees|saturees)|(?:poly|mono)?(?:un)?saturated(?: fat)?|(?:gras |acides gras )?trans(?: fat)?|sat\\.? ?fat|sodium|potassium|cholesterol|sel|salt|polyols|amidon|starch|omega-?\\d?|alcool|alcohol|calcium|fer|iron|vitamine? ?\\w*|glucides nets|net carbs?|net carbohydrates|(?:sans|faible en|pauvre en|riches? en|enrichie?s? en|sources? de|reduit en|moins de|low|reduced|no|zero|high|non|full|low-|high-|non-) ?-?(?:matieres grasses|gras|fat|carbs?|protein|fibres?|fiber|calories?|glucides|proteines)';
const MOTS = [
  [K, 'valeur energetique|energie|energy|calories?|kilocalories?|kcals?|cals?|kilojoules?|kj'], [F, 'fibres? alimentaires|dietary fib(?:er|re)|fib(?:er|re)s?|fib\\.?'],
  [P, 'proteines?|proteins?|prot\\.?|pro'], [G, 'glucides(?: totaux)?|total carbohydrates?|total carbs?|carbohydrates?|hydrates? de carbone|carbs?|gluc?\\.?'], [L, 'lipides(?: totaux)?|matieres? grasses?|graisses?|total fat|fats?|gras|lip\\.?'],
];
const RE_MOT = new RegExp(`(?<![a-z])(?:(${NON})|${MOTS.map(([, m]) => `(${m})`).join('|')})(?![a-z])`, 'g'), IDX = MOTS.map(([i]) => i);
const quel = (h) => { RE_MOT.lastIndex = 0; const m = RE_MOT.exec(plat(h).replace(/[_\s]+/g, ' ')); if (!m || m[1]) return null; const i = m.slice(2).findIndex(Boolean); return i < 0 ? null : IDX[i]; };

const borner = (v, avis) => v.map((x, i) => { if (x == null) return null; if (x > MAX.v[i]) { avis.add('Une valeur impossible a été laissée vide.'); return null; } return Math.round(x * 100) / 100; });
// Écart entre l'énergie écrite et 4/4/9. Rend l'énergie des macros si la différence mérite un coup d'œil, sinon null.
export const calculee = (v) => (v[P] != null && v[G] != null && v[L] != null ? Math.round(v[P] * 4 + v[G] * 4 + v[L] * 9) : null);
export function ecartEnergie(v) { const c = calculee(v); return v[K] == null || c == null || Math.abs(v[K] - c) <= Math.max(60, 0.25 * Math.max(c, v[K])) ? null : c; }

/* ---------- Une ligne ou un bloc de texte libre ---------- */
// « 2 portions », « 1 bol », « 3 pointes » : un compte, pas une valeur.
const COMPTE = new RegExp(`^[ \\t]+(?!(?:par|per|pour|for|environ|about|approx[a-z]*|total|et|and|avec|with|soit|sur|of|dont|or|ou)(?![a-z])|(?:${NON}|${MOTS.map(([, m]) => m).join('|')}|[pcglf])(?![a-z]))[a-z]{3,}`);
// Numéro de liste ou quantité en tête de ligne : « 1. Barre », « 2 barres ». Un poids ou une énergie n'en est pas un.
const RANG = /^\s*(?:[-•·*]\s*)?\d{1,2}(?:[.)]|\s?x(?=\s)|\s?[-–])?\s+(?!(?:g|gr|grammes?|grams?|mg|ml|oz|lbs?|kj|kcals?|cals?|calories|kilo\w*)(?![a-z]))/;
function lireBloc(txt, avis) {
  const t = plat(txt), v = VIDE(), pris = [], libre = (a, b) => !pris.some(([x, y]) => a < y && b > x), poser = (i, x, a, b) => { pris.push([a, b]); if (x == null) return; if (v[i] == null) v[i] = x; else if (v[i] !== x) avis.add('Plusieurs valeurs pour un même nutriment : la première est gardée.'); };
  let m, debut = txt.length; const vu = (a) => { debut = Math.min(debut, a); };
  // 1. Tous les nombres, avec leur unité. « 450 / 2000 » : mangé / cible, on garde le premier. « 450-500 » : fourchette, on garde le milieu.
  const N = []; const re = new RegExp(`(<|≤|moins de |less than )?\\s*(?<![\\d.,])(${NUM})(?:\\s*(-|–|a|to|/)\\s*(${NUM}))?[ \\t]*(kcals?|kilocalories|calories|cals?|kj|kilojoules|grammes?|grams?|gr|g|mg|mcg|µg|ug|ml|oz|lbs?|%)?(?![a-z])`, 'g');
  while ((m = re.exec(t))) {
    const u = m[5] || '', en = /^k?cal|^kilocal/.test(u), kj = /^k(j|ilojo)/.test(u), s = { a: m.index + (m[0].length - m[0].trimStart().length), b: m.index + m[0].length, u: en ? 'kcal' : kj ? 'kj' : /^g/.test(u) ? 'g' : u, bas: !!m[1] }; const x = nombre(m[2], true), y = m[4] ? nombre(m[4], true) : null;
    s.brut = m[2]; s.x = x; // un prix, un nombre négatif, une date, une durée ou un repère « par kg » n'est pas une valeur de repas
    const suite = t.slice(s.b, s.b + 24), devant = t.slice(Math.max(0, m.index + m[0].indexOf(m[2]) - 3), m.index + m[0].indexOf(m[2])); s.hors = (!u && !m[4] && COMPTE.test(suite)) || /^\s*(?:\$|€|cad|usd|°|(?:janvier|fevrier|mars|avril|mai|juin|juillet|aout|septembre|octobre|novembre|decembre)\b|(?:minutes?|min|heures?|secondes?|cuilleres?|jours?)\b)/.test(suite) || /^\s*(?:de |d'|d’|of )?[a-z]*\s*(?:par|per|\/)\s*(?:kg|kilo|lb|livre)/.test(suite) || /[$€]\s*$/.test(devant) || /(?:^|[\s:(])[-−]$/.test(devant); if (m[4] && m[3] !== '/' && y > x) { s.x = (x + y) / 2; s.brut = null; s.four = true; } else if (m[4] && m[3] !== '/') { re.lastIndex = m.index + m[0].indexOf(m[2]) + m[2].length; s.b = re.lastIndex; s.u = ''; } N.push(s);
  }
  const val = (s, i) => { if (s.bas) return null; if (s.four) avis.add('Une fourchette a été remplacée par son milieu.'); const x = s.brut == null ? s.x : nombre(s.brut, i === K); return x == null ? null : s.u === 'mg' ? x / 1000 : x; };
  // 2. Énergie écrite avec son unité : « 450 kcal ». Le kJ sert seulement si aucune kcal n'est donnée.
  const deGras = (s) => /^\s*(from|provenant|des?|du)\s+(fat|lipides|gras)/.test(t.slice(s.b));
  const kc = N.filter((s) => s.u === 'kcal' && !s.hors && !deGras(s)), kj = N.filter((s) => s.u === 'kj'); for (const s of kc) { poser(K, val(s, K), s.a, s.b); vu(s.a); } if (kj.length) { if (!kc.length) { const x = val(kj[0], K); if (x != null) { v[K] = Math.round(x / 4.184); avis.add('L’énergie en kJ a été convertie en kcal.'); } } for (const s of kj) { pris.push([s.a, s.b]); vu(s.a); } } for (const s of N) if (s.u === 'kcal' && deGras(s)) pris.push([s.a, s.b]);
  // 3. Mots : chaque nutriment prend le nombre voisin, du côté où cette ligne les écrit. « Yogourt 2 % de matières grasses » : ce nutriment est dans le nom.
  const M = []; RE_MOT.lastIndex = 0; while ((m = RE_MOT.exec(t))) { const w = m; if (N.some((s) => (s.u === 'kcal' || s.u === 'kj') && w.index >= s.a && w.index < s.b)) continue; const pc = t.slice(Math.max(0, w.index - 24), w.index); if (/\d[ \t]*%[ \t]*(?:de |d'|d’|of |milk )?$/.test(pc) && !/\d\s*g\s+[\d.,]+[ \t]*%[ \t]*$/.test(pc)) continue; if (m[1] && /^(?:sans|faible|pauvre|riches?|enrichie?s?|sources?|reduit|moins|low|reduced|no|zero|high|non|full)\b/.test(m[1])) continue; const i = m[1] ? -1 : IDX[m.slice(2).findIndex(Boolean)]; if (i === -1 && /nets?/.test(m[1]) && /gluc|carb/.test(m[1])) avis.add('Des glucides « nets » ont été ignorés : ils ne comptent pas les fibres.'); M.push({ i, a: m.index, b: m.index + m[0].length }); }
  // Un nutriment peut faire partie du nom : « Barre de protéines 60 g : 200 kcal, protéines 20 g ». Le nombre qui suit est alors le poids de l'aliment.
  // Il est au nom s'il vient après un mot, avant l'énergie, et que le même nutriment revient plus loin, ou que rien d'autre qu'un poids ne le sépare de l'énergie.
  const eK = kc[0]?.a ?? kj[0]?.a ?? Infinity, LET = { [P]: /(?<![a-z0-9])p\s*[:=]?\s*\d|\d\s*g?\s?p(?![a-z])/, [G]: /(?<![a-z0-9])[gc]\s*[:=]\s*\d/, [L]: /(?<![a-z0-9])[lf]\s*[:=]\s*\d/, [F]: /(?<![a-z0-9])f\s*[:=]\s*\d/ }, lettre = (i, p) => LET[i].test(t.slice(p)), auNom = (w) => {
    if (w.i <= K || w.a > eK) return false; const l0 = t.lastIndexOf('\n', w.a) + 1, av0 = t.slice(l0, w.a), av = av0.replace(RANG, ''); if (M.some((q) => q !== w && q.i >= 0 && q.a >= l0 && q.b <= w.a)) return false;
    // « 32 g de protéines » est une valeur. « 60 g protein bar » est un nom, si le nutriment revient plus loin.
    const poids = N.some((s) => s.u === 'g' && s.b <= w.a && /^\s*(?:de |d'|d’|of )?\s*$/.test(t.slice(s.b, w.a))), objet = /^\s+(?!(?:par|per|pour|and|avec|with|dont|total|soit|environ|about)\b)(?:de |d'|d’|en |aux? |a )?[a-z]{3,}/.test(t.slice(w.b)), precede = /[a-z]{3,}\s+(?:de |d'|d’|aux? |a la |en |with |of |a )?$/.test(av);
    if ((M.some((q) => q !== w && q.i === w.i && q.a > w.b) || lettre(w.i, w.b)) && (objet || (precede && !poids) || /\d[)\s]*$/.test(av0) && !poids)) return true;
    if (!precede || poids) return false; return eK < Infinity && !M.some((q) => q !== w && q.i >= 0 && q.a > w.b && q.b < eK) && N.filter((s) => s.a > w.b && s.b < eK + 1 && s.u !== 'kcal' && s.u !== 'kj').length === 1;
  };
  for (const w of M.filter(auNom)) M.splice(M.indexOf(w), 1);
  const bon = (s) => s && !s.hors && s.u !== '%' && !/^(kcal|kj|ml|oz|lbs?|mcg|µg|ug)$/.test(s.u) && libre(s.a, s.b), colle = (a, b) => b - a < 24 && /^[\s:=()\[\]~≈.,|*–—-]*(?:de |d'|d’|of |en |environ |about |approx\.? )?[\s~≈(]*$/.test(t.slice(a, b));
  // Un nombre seul sur sa ligne peut servir au mot de la ligne voisine. S'il partage déjà la sienne avec un nutriment, il est à lui.
  const aLui = (s, w) => { const a = t.lastIndexOf('\n', s.a - 1) + 1, z = t.indexOf('\n', s.a), b = z < 0 ? t.length : z; return w.a >= a && w.a < b ? true : !M.some((q) => q.a >= a && q.a < b); };
  const apres = (w) => N.find((s) => s.a >= w.b && bon(s) && aLui(s, w) && colle(w.b, s.a) && !/\n.*\n/.test(t.slice(w.b, s.a))), avant = (w) => { const l = N.filter((s) => s.b <= w.a && w.a - s.b < 12 && bon(s) && aLui(s, w) && /^\s*(?:de |d'|d’|of )?\s*$/.test(t.slice(s.b, w.a))); return l[l.length - 1]; };
  // « 32 g protéines, 45 g glucides » ou « protéines 32 g, glucides 45 g » : le sens où le plus de mots trouvent un nombre à eux.
  const dit = (w) => w.i === K && v[K] != null, R = M.filter((w) => !dit(w)); // l'énergie déjà lue avec son unité ne départage rien
  const essai = (f) => { const u = new Set(); let n = 0; for (const w of R) { const s = f(w); if (s && !u.has(s)) { u.add(s); n++; } } return n; }, nA = essai(apres), nB = essai(avant), der = R.at(-1), fin = N.filter(bon).at(-1), ecart = (f) => { const q = [v[K], null, null, null, null]; for (const w of R) { const z = f(w); if (z && w.i > K && q[w.i] == null) q[w.i] = val(z, w.i); } const c = (q[P] || 0) * 4 + (q[G] || 0) * 4 + (q[L] || 0) * 9; return v[K] == null || q[P] == null ? null : Math.abs(c - v[K]); }, egal = nA === nB && !t.trim().includes('\n'), sansG = (f) => R.filter((w) => { const z = f(w); return z && w.i > K && z.u !== 'g'; }).length, uA = egal ? sansG(apres) : 0, uB = egal ? sansG(avant) : 0, eA = egal ? (uA !== uB ? uA : ecart(apres)) : null, eB = egal ? (uA !== uB ? uB : ecart(avant)) : null, tete = egal ? R.filter((w) => w.i > K).sort((a, b) => a.a - b.a)[0] : null, apresDabord = nA > nB || (nA === nB && !(tete && avant(tete)) && (eA != null && eB != null && eA !== eB ? eA < eB : !!fin && !!der && fin.a > der.a));
  for (const w of M) { const s = apresDabord ? apres(w) || (nB && !M.some((q) => q !== w && apres(q) && apres(q) === avant(w)) ? avant(w) : null) : avant(w) || (!M.some((q) => q !== w && avant(q) && avant(q) === apres(w)) ? apres(w) : null); if (!s) { if (w.i >= 0 && (/^\s*[:=]/.test(t.slice(w.b, w.b + 9)) || (w.i === K && N.some((q) => /^k/.test(q.u) && q.a >= w.b && colle(w.b, q.a))))) vu(w.a); continue; } if (w.i < 0) pris.push([s.a, s.b]); else poser(w.i, val(s, w.i), s.a, s.b); vu(Math.min(w.a, s.a)); }
  // 4. Lettres seules, « P 32 G 45 L 12 » ou « 32P/45C/12F » : au moins deux, dont P. Avec un L dans la ligne, F veut dire fibres.
  if (v[P] == null) {
    const lire = (r, q, z) => { const o = []; let k; while ((k = r.exec(t))) { const c = k[q], a = k.index, b = a + k[0].length; if (!libre(a, b) || (c === 'g' && txt[a] !== 'G' && /\d\s*$/.test(t.slice(Math.max(0, a - 4), a)))) continue; o.push({ c, x: nombre(k[z]), a, b }); } const S = new Set(o.map((y) => y.c)); return S.has('p') && S.size > 1 ? o : null; };
    const o = lire(new RegExp(`(?<![a-z0-9])([pcglf])\\s*[:=]?\\s*(${NUM})(?:\\s*g(?!\\s*[:=]?\\s*\\d))?(?![a-z%\\d])`, 'g'), 1, 2) || lire(new RegExp(`(?<![\\d.,])(${NUM})\\s*g?\\s?([pcglf])(?![a-z])`, 'g'), 2, 1);
    if (o) { const aL = o.some((y) => y.c === 'l'); for (const y of o) { poser({ p: P, c: G, g: G, l: L, f: aL ? F : L }[y.c], y.x, y.a, y.b); vu(y.a); } }
  }
  // Quantité : le premier nombre en grammes que personne n'a pris.
  const q = N.find((s) => s.u === 'g' && !s.bas && libre(s.a, s.b)), g = q ? val(q, F) : null, par100 = /(?:pour|par|per|\/)\s*100\s*(?:g|gr|grammes|grams)(?![a-z])/.test(t);
  let nom = txt.slice(0, Math.min(debut, txt.length)); const pn = plat(nom).search(/(?:pour|par|per)\s*(?:100|une|1|portion|serving)/); if (pn >= 0) nom = nom.slice(0, pn);
  if (q && q.b <= nom.length) nom = nom.slice(0, q.a) + ' ' + nom.slice(q.b).replace(/^\s*(?:de |d'|d’|of )/i, ''); nom = nom.split('\n').filter((l) => /\p{L}/u.test(l)).pop() || ''; nom = nom.replace(/(?:^|[\s,(])(?:env\.?|environ|about|around|approximativement)\s*$/i, '');
  const w = borner(v, avis); return { n: nomPropre(nom.replace(/\(\s*(?:env\.?|environ|about)?\s*\)/i, '')), g: par100 ? 100 : g > 0 && g <= MAX.g ? g : null, v: w, par100, nb: w.filter((x) => x != null).length };
}
const TOTAL = /^[^a-z\d]*(?:grand |sous-)?(?:totaux|total|somme|au total|repas (?:complet|au complet)|ensemble du repas|summary|overall|subtotal)\b/, HORS = /^(?=.{0,48}$)(?=.*\b(?:il (?:(?:te|vous|me) )?reste|(?:encore )?a manger|remaining|you have left|left (?:today|for))\b)|^(?:objectif|cible|(?:but|goal|target|budget)(?=\s*(?:$|(?:du jour|quotidien|calories?|intake|for today|restant)\b))|restante?s?(?=\s*$)|reste(?=\s*$)|left(?=\s*$)|ta cible|ton objectif|(?:daily |your |my )(?:goal|target|budget)|brule|depense|burned|exercice|exercise|besoins)\b/;
// Lignes qui valent à peu près la somme des autres, ou de celles qui les suivent ou les précèdent : un total ou un sous-total, quel que soit son titre.
// Rien n'est retiré, car un vrai aliment peut tomber juste par hasard : l'écran décoche la ligne et le dit.
const ener = (x) => x.v[K] ?? calculee(x.v);
const vaut = (z, o, serre) => { const q = o.reduce((a, x) => a + (ener(x) || 0), 0), k = ener(z); if (k == null || q < 100 || Math.abs(k - q) > (serre ? 0.025 : 0.05) * q) return false; return [P, G, L].every((n) => { const w = o.reduce((a, x) => a + (x.v[n] || 0), 0); return z.v[n] == null || Math.abs(z.v[n] - w) <= Math.max(serre ? 2 : 3, (serre ? 0.05 : 0.1) * w); }); };
function totaux(l) {
  const T = new Set(); if (l.length < 3 || l.length > 120) return T; const k = (x) => ener(x) || 0;
  l.forEach((z, i) => { const o = l.filter((_, j) => j !== i), sans = o.filter((x) => Math.abs(k(x) - k(z)) > 0.05 * k(z)); if (vaut(z, o) || (sans.length > 1 && sans.length < o.length && vaut(z, sans))) T.add(i); });
  if (!T.size) for (let i = 0; i < l.length; i++) { for (let b = i + 3; b <= l.length && !T.has(i); b++) if (vaut(l[i], l.slice(i + 1, b), true)) T.add(i); for (let a = i - 2; a >= 0 && !T.has(i); a--) { const o = l.slice(a, i).filter((_, j) => !T.has(a + j)); if (o.length > 1 && vaut(l[i], o, true)) T.add(i); } }
  return T;
}
// Filet : une ligne sans nom parmi d'autres, ou une énergie d'un côté et des macros de l'autre, vient souvent d'un seul aliment coupé en deux.
export const DOUTE = 'Un même aliment est peut-être coupé en deux lignes. Regarde bien avant de cocher.';
// choisir : plusieurs lignes, sauf dans le format fixe demandé par l'app, ou un tableau ambigu. Une phrase de résumé ou un reste à manger y ressemble trop à un aliment : la personne coche elle-même.
const douteux = (l) => l.length > 1 && (l.some((x) => !x.n) || (l.length === 2 && l[0].v[K] >= 100 && l[0].n !== l[1].n && l[0].v.join() === l[1].v.join()) || l.some((x, i) => i && [[x, l[i - 1]], [l[i - 1], x]].some(([a, b]) => a.v[K] != null && b.v[K] == null && [P, G, L].every((q) => a.v[q] == null || b.v[q] == null))));
// Un total, un objectif ou un reste à manger est mis de côté, jamais retiré : « Poulet restant » et « Total 0 % » sont de vrais aliments.
function sansTotal(l, avis) {
  const cote = (x) => (HORS.test(plat(x.n)) ? 2 : TOTAL.test(plat(x.n)) ? 1 : 0); if (l.every(cote)) { const t = l.filter((x) => cote(x) === 1); return t.length === 1 ? [{ ...t[0], n: '' }, ...l.filter((x) => cote(x) === 2).map((x) => ({ ...x, total: 2 }))] : l.map((x) => ({ ...x, ...(cote(x) === 2 ? { total: 2 } : {}) })); }
  return l.map((x) => (cote(x) ? { ...x, total: cote(x) } : x));
}

// Une ligne remise dans la forme que lireBloc connaît. Chaque règle vise une écriture courante des assistants, des étiquettes ou des apps.
const W_ = '(?:valeur energetique|energie|energy|calories?|proteines?|proteins?|glucides|total carbohydrates?|carbohydrates?|carbs?|lipides|matieres grasses|total fat|fat|fibres?|fibers?)(?: totaux| totales?| alimentaires)?', MACRO = '(?:proteines?|proteins?|prot\\.?|glucides|carbohydrates?|carbs?|gluc\\.?|lipides|matieres grasses|fat|lip\\.?|fibres?|fibers?|[pgcl])(?: totaux| totales?)?';
const RE_KCAL = new RegExp(`((?:^|[,;|•·]|\\n)[^a-z\\d,;|]*(?:${MACRO}\\s*[:=–-]?\\s*[~≈]?\\s*(?:${NUM})\\s*g|(?:${NUM})\\s*g\\s*(?:de |d'|d’|of )?${MACRO})\\s*)[([]\\s*[~≈=]?\\s*(?:env\\.? |environ |soit |about )?(?:${NUM})\\s*(?:kcals?|cals?|calories)\\s*[)\\]]`, 'g');
const RE_UNITE = new RegExp(`(${W_}\\s*)\\((g|kcal|kj)\\)(\\s*[:=|]?\\s*[~≈]?\\s*)(${NUM})(?!\\s*(?:g|k?cal|kj|\\d))`, 'g'), RE_TRIO = new RegExp(`(?<![\\d.,a-z])(${NUM})\\s*g?\\s?p(?![a-z])([\\s/·•,|—–-]+)(${NUM})\\s*g?\\s?[gc](?![a-z])([\\s/·•,|—–-]+)(${NUM})\\s*g?\\s?[lf](?![a-z])`, 'g');
const PURE = new RegExp(`^[^a-z\\d]*(?:${W_}|prot\\.?|gluc\\.?|lip\\.?|kcal|[~≈]?\\s*(?:${NUM})\\s*(?:kcal|cal|calories|g))(?![a-z])`), OBJET = /^\s+(?!(?:par|per|pour|and|et|avec|with|dont|total|totaux|totales?|alimentaires|soit|environ|about)\b)(?:de |d'|d’|en |aux? |a )?[a-z]{3,}/;
function refaire(l0) {
  let l = l0; const t = plat(l); if (/^[^a-z\d]*(?:teneur\s+)?(?:amount per serving\s+)?%\s*(?:daily value|valeur quotidienne|vq|dv)/.test(t) || /^\W*\*?\s*the % daily value/.test(t)) return '';
  l = l.replace(/\s*%\s*valeur quotidienne\s*\*?/i, ' '); // « Calories 200 % valeur quotidienne » : l'énergie, puis le titre de la colonne voisine
  const rempl = (re, f) => { const p = plat(l); let o = '', k = 0, m; re.lastIndex = 0; while ((m = re.exec(p))) { o += l.slice(k, m.index) + f(m); k = m.index + m[0].length; if (!m[0]) break; } l = o + l.slice(k); };
  rempl(RE_KCAL, (m) => m[1]); rempl(RE_UNITE, (m) => `${m[1]}${m[3]}${m[4]} ${m[2]}`); rempl(RE_TRIO, (m) => `protéines ${m[1]} g, glucides ${m[3]} g, lipides ${m[5]} g`); return l;
}
// Titre d'un aliment dont le nom contient un nutriment : « Barre de protéines (60 g) », suivi de lignes « nutriment : valeur ».
function titreAliment(l, suite) {
  const t = plat(l); if (!suite || !PURE.test(plat(suite)) || /\d\s*(?:kcal|kj|calories|cal)(?![a-z])/.test(t)) return false; RE_MOT.lastIndex = 0; const M = [...t.matchAll(RE_MOT)].filter((m) => !m[1]); RE_MOT.lastIndex = 0; if (M.length !== 1) return false;
  const [m] = M, av = t.slice(0, m.index).replace(RANG, ''); return /[a-z]{3,}\s+(?:de |d'|d’|aux? |a la |en |with |of |a )?$/.test(av) || OBJET.test(t.slice(m.index + m[0].length));
}
const PROSE = /^[^a-z\d]*(?:astuce|conseil|note|remarque|tip|suggestion|pour (?:atteindre|augmenter|ajouter|reduire|completer)|si tu|si vous|if you|tu peux|vous pouvez|you can|ajoute|add|essaie|try|veux-tu|want)\b/;
// « Protéines : 32 g → 128 kcal », une ligne par macro : ces kcal sont celles de la macro. Il en faut au moins deux, sinon c'est peut-être un aliment.
const RE_LIGNE = new RegExp(`^([^a-z\\d]*(?:${MACRO}\\s*[:=–-]?\\s*[~≈]?\\s*(?:${NUM})\\s*g|(?:${NUM})\\s*g\\s*(?:de |d'|d’|of )?${MACRO}))(?![a-z])\\s*[→=×x*,|–—-][^a-z\\d]*(?:(?:soit|environ|env\\.?)\\s*)?(?:[49]\\s*(?:kcal/g\\s*)?=\\s*)?(?:${NUM})\\s*(?:kcals?|cals?|calories)[^a-z\\d]*$`);
function lireTexte(brut, avis) {
  let lignes = brut.split('\n', 3000).map((l) => refaire(l.slice(0, 600))); const parMacro = lignes.map((l) => plat(l).match(RE_LIGNE)); if (parMacro.filter(Boolean).length > 1) lignes = lignes.map((l, i) => (parMacro[i] ? l.slice(0, parMacro[i][1].length) : l));
  const out = []; let bloc = null, nom = '', vides = 0; const muet = new Set(), fermer = () => { if (bloc) { const b = lireBloc(bloc.join('\n'), avis); if (b.nb) out.push(b); } bloc = null; };
  for (let n = 0; n < lignes.length; n++) {
    const l = lignes[n], mots = /\p{L}{2}/u.test(l); if (!/[\p{L}\d]/u.test(l)) { vides++; continue; } if ((out.length || bloc) && PROSE.test(plat(l))) continue; if (titreAliment(l, lignes.slice(n + 1, n + 4).find((x) => /[\p{L}\d]/u.test(x)))) { fermer(); nom = l; vides = 0; continue; }
    const b = lireBloc(l, muet), titre = /valeurs? nutritives?|nutrition facts|informations? nutritionnelles?/i.test(l) || /^[^a-z]*(?:macro(?:nutriment|nutrient)?s?|details?|repartition|breakdown)\s*:?[^a-z]*$/.test(plat(l));
    if (b.nb >= 2) { fermer(); const c = lireBloc(l, avis); if (!c.n && nom) { c.n = nomPropre(nom); } nom = ''; out.push(c); }
    else if (b.nb === 1) { const i = b.v.findIndex((x) => x != null); const kj = i === K ? /\d\s*kj/.test(plat(l)) : null; if (bloc && (nom || (bloc.vus.has(i) && bloc.seul !== i && !(i === K && bloc.kj != null && bloc.kj !== kj)))) fermer(); if (!bloc) { bloc = nom ? [nom] : []; bloc.vus = new Set(); } bloc.vus.add(i); if (i === K) bloc.kj = kj; bloc.seul = null; bloc.haut = i === K && /^[\s\d.,~≈]*(?:k?cals?|kilocalories|calories)\s*$/.test(plat(l)); bloc.push(l); nom = ''; }
    else if (quel(l) != null && plat(l).replace(RE_MOT, '').replace(/[^a-z]/g, '').length < 3) { if (bloc && bloc.vus.has(quel(l)) && !(bloc.haut && quel(l) === K)) fermer(); if (!bloc) { bloc = nom ? [nom] : []; bloc.vus = new Set(); } bloc.vus.add(quel(l)); bloc.seul = quel(l); bloc.push(l); nom = ''; }
    else if (bloc && !(mots && vides) && (!mots || plat(l).search(RE_MOT) >= 0)) { bloc.push(l); }
    else if (mots && !titre && l.trim().length <= 90) { if (bloc) { const suite = /^\s*(?:pour|par|per|portion|serving|sugars?|sucres?)/i.test(l) && !vides; if (suite) bloc.push(l); else { fermer(); nom = l; } } else if (!/^\s*(?:portion|serving)/i.test(l)) nom = b.par100 && !b.n ? `${nom} ${l}` : l; }
    RE_MOT.lastIndex = 0; vides = 0; if (out.length > MAX.lignes * 2) break;
  }
  fermer(); return sansTotal(out, avis);
}

/* ---------- Tableaux : CSV, TSV, Markdown, et le format fixe demandé à l'assistant ---------- */
function cellules(l, d) { const r = []; let c = '', q = false; for (let i = 0; i < l.length; i++) { const x = l[i]; if (q) { if (x === '"') { if (l[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"' && !c.trim()) { q = true; c = ''; } else if (x === d) { r.push(c.trim()); c = ''; if (r.length > 200) break; } else c += x; } r.push(c.trim()); return d === '|' && l.trim().startsWith('|') ? r.slice(1, r.at(-1) === '' ? -1 : undefined) : r; }
const NOMS = /^(?:food(?: name)?|name|nom|aliments?|description|item|plat|recette|produit|product|repas|meal|mets)\b/, POIDS = /^(?:amount|grams?|grammes?|quantite|poids|weight|serving size|portion|qte|g)\b/, DATES = /^(?:date|day|jour)\b/;
const RE_CEL = new RegExp(`^[~≈\\s]*(${NUM})(?:\\s*(?:-|–|—|a|to)\\s*(${NUM}))?\\s*(kcal|cal|calories|kj|g|gr|mg)?\\s*$`);
const cel = (s, i) => { if (s == null || s.length > 40 || /^\s*(?:[?\-–—]+|n\/?[ad]|null|nd|)\s*$/i.test(s)) return null; const m = plat(s).match(RE_CEL); if (!m) return null; const x = m[2] ? (nombre(m[1], i === K) + nombre(m[2], i === K)) / 2 : nombre(m[1], i === K); return m[3] === 'mg' ? x / 1000 : m[3] === 'kj' ? Math.round(x / 4.184) : x; };
// Tableau tourné : un nutriment par rangée, un aliment par colonne. Remis dans l'autre sens; la personne coche, car une colonne peut être une portion.
function tourner(txt) {
  const R = txt.split('\n', 200).filter((l) => l.trim() && !/^[\s|:-]+$/.test(l)); for (const d of ['\t', ';', '|']) {
    const C = R.filter((l) => l.includes(d)).map((l) => cellules(l.replace(/\*/g, ''), d).slice(0, 20)); if (C.some((r) => r.filter((c) => quel(c) != null).length > 1)) continue; const h = C.findIndex((r) => r.length > 2 && r.slice(1).filter((c) => /\p{L}{2}/u.test(c) && quel(c) == null).length > 1 && quel(r[0]) == null); if (h < 0) continue;
    const N = C.slice(h + 1).filter((r) => quel(r[0]) != null && r.slice(1).some((c) => /\d/.test(c))); if (new Set(N.map((r) => quel(r[0]))).size < 2) continue;
    return [['Aliment', ...N.map((r) => r[0])], ...C[h].slice(1).map((n, j) => [n || `Colonne ${j + 1}`, ...N.map((r) => r[j + 1] ?? '')])].map((r) => r.map((c) => c.replace(/;/g, ',')).join(';')).join('\n');
  } return null;
}
function lireTableau(txt, avis, jour) {
  const L1 = txt.split('\n', 50000).map((l) => l.slice(0, 4000)).filter((l) => l.trim() && !/^[\s|:-]+$/.test(l) && !/^\s*```/.test(l));
  for (const d of ['\t', ';', '|', ',']) for (let h = 0; h < Math.min(L1.length - 1, 12); h++) {
    if (!L1[h].includes(d)) continue; const H = cellules(L1[h].replace(/\*/g, ''), d).slice(0, 80), Hl = H.map((c) => plat(c).replace(/\s*\(g\)$/, '')), nu = H.filter((c) => quel(c) != null), tous100 = nu.length > 1 && nu.every((c) => /(?<![\d.,])100 ?(?:g|ml)(?![a-z])/i.test(c)), re100 = tous100 ? /(?<![\d.,])100(?!\d)|\(.*\)/g : /(?<=[a-z_/([]\s*)100(?!\d)|\(.*\)/gi, col = H.map((c) => (c.length > 60 || /\d/.test(c.replace(re100, '')) ? null : quel(c))); if (Hl.includes('p') && (Hl.includes('l') || Hl.includes('f'))) Hl.forEach((c, j) => { const i = { p: P, g: G, c: G, l: L, f: Hl.includes('l') ? F : L }[c]; if (i != null && !col.includes(i)) col[j] = i; }); const vus = new Set(col.filter((c) => c != null)); if (vus.size < 2) continue;
    const joule = (j) => /kj|joule/i.test(H[j]) && !/kcal/i.test(H[j]), ix = (i) => { const l = col.map((c, j) => (c === i ? j : -1)).filter((j) => j >= 0 && !/%|\b(?:vq|dv)\b/i.test(H[j])), por = (j) => !/100 ?(?:g|ml)/i.test(H[j]); return (i === K ? l.find((j) => !joule(j) && por(j)) ?? l.find((j) => !joule(j)) : undefined) ?? l.find(por) ?? l[0] ?? -1; }, I = [K, P, G, L, F].map(ix), c100 = H.map((c) => /100 ?(?:g|ml)/i.test(c)), choix = I.filter((j) => j >= 0), nb100 = choix.filter((j) => c100[j]).length, mele = nb100 > 0 && nb100 < choix.length, deux = [K, P, G, L, F].some((i) => col.filter((c, j) => c === i && !joule(j)).length > 1), kj = I[K] >= 0 && joule(I[K]), Hp = H.map(plat);
    let iN = Hp.findIndex((c, j) => col[j] == null && /^(?:food|name|nom|aliment|description|item|plat|recette|produit|product|mets)/.test(c)); if (iN < 0) iN = Hp.findIndex((c, j) => col[j] == null && NOMS.test(c)); if (iN < 0 && !Hp[0]) iN = 0;
    const iG = Hp.findIndex((c, j) => col[j] == null && POIDS.test(c)), iD = Hp.findIndex((c, j) => col[j] == null && DATES.test(c)), cent = choix.length > 0 && nb100 === choix.length; let R = L1.slice(h + 1).map((l) => cellules(l, d)).filter((r) => r.length >= Math.min(H.length, 3));
    if (iD >= 0) { const J = [...new Set(R.map((r) => r[iD]).filter((x) => /\d/.test(x || '')))]; if (J.length > 1) { const iso = J.every((x) => /^\d{4}-/.test(x)), j = (jour && J.find((x) => x.startsWith(jour))) || (iso ? [...J].sort().at(-1) : J.at(-1)); R = R.filter((r) => r[iD] === j); avis.add(`Le fichier contient ${J.length} jours. Seul le ${j.slice(0, 20)} est lu.`); } }
    const out = R.slice(0, 500).map((r) => { const v = borner(I.map((j, i) => { if (j < 0) return null; const x = cel(r[j], i); return i === K && kj && x != null ? Math.round(x / 4.184) : x; }), avis), qs = iG >= 0 ? r[iG] : null, g = qs == null ? null : /^g(?:ram|r|$)|\(g\)|gramm/.test(Hp[iG]) ? cel(qs, F) : cel(qs.slice(0, 80).match(/(\d[\d.,]*\s*g)(?:r|rammes?|rams?)?\s*\)?$/i)?.[1], F); return { n: nomPropre(iN >= 0 ? r[iN] || '' : ''), g: cent && !(g > 0) ? 100 : g > 0 && g <= MAX.g ? g : null, v: nb100 ? v.map((x, i) => (x == null || !c100[I[i]] ? x : g > 0 ? Math.round(x * g) / 100 : cent ? x : null)) : v, par100: cent && !(g > 0), nb: v.filter((x) => x != null).length }; }).filter((x) => x.nb);
    if (kj && out.length) avis.add('L’énergie en kJ a été convertie en kcal.'); if (out.length) { const z = sansTotal(out, avis); z.flou = mele || deux; z.cent = nb100 > 0; z.unite = choix.some((j) => /\b(?:unite|each|per (?!100)|par (?!100)|chacun|piece)/.test(Hp[j])); if (z.flou) avis.add('Le tableau donne plusieurs valeurs par nutriment. Vérifie que ce sont celles de ta portion.'); return z; }
  }
  // Format fixe, sans en-tête : nom; grammes; kcal; protéines; glucides; lipides; fibres.
  for (const d of [';', '|', '\t', ',']) {
    const out = []; for (const l of L1.slice(0, 3000)) {
      if (!l.includes(d)) continue; const r = cellules(l.replace(/^\s*(?:[-•*]\s+|\d{1,2}[.)]\s+)/, ''), d); while (r.length > 6 && r.at(-1) === '') r.pop(); if (r.length < 6 || r.length > 7 || !/\p{L}{2}/u.test(r[0]) || !r.slice(1).every((c) => c.length < 30 && /^[~≈]?\s*(?:\d[\d .,]*(?:kcal|cal|g|gr|mg)?|\?+|[-–—]|n\/?[ad])?\.?$/i.test(c)) || r.slice(1).filter((c) => /\d/.test(c)).length < 2) continue;
      const z = r.slice(1).map((c) => c.replace(/\.$/, '')), A = (o) => [0, 1, 2, 3, 4].map((i) => cel(z[o + i], i)); let g = null, v;
      if (z.length === 6) { g = cel(z[0], F); v = A(1); } else { const a = A(1), b = A(0), ok = (x) => x[K] != null && calculee(x) != null && ecartEnergie(x) == null; if (/g/i.test(z[0]) || (ok(a) && !ok(b))) { g = cel(z[0], F); v = a; } else if (/cal/i.test(z[0]) || (ok(b) && !ok(a))) v = b; else { v = VIDE(); avis.add('Une ligne a une colonne de moins que prévu : ses chiffres sont à entrer.'); } }
      v = borner(v, avis); out.push({ n: nomPropre(r[0]), g: g > 0 && g <= MAX.g ? g : null, v, par100: false, nb: v.filter((x) => x != null).length || 1 });
    } if (out.length) { const z = sansTotal(out, avis); z.fixe = true; return z; }
  } return null;
}

/* ---------- JSON : clés anglaises ou françaises, à plat ou sous « nutrition » ---------- */
const BOITES = ['nutrition', 'nutriments', 'nutrients', 'macros', 'nutritional_info', 'nutritionalInfo', 'valeurs', 'nutrition_facts', 'values'];
function lireObjet(o, avis, prof = 0) {
  if (prof > 6 || o == null || typeof o !== 'object') return []; if (Array.isArray(o)) return o.slice(0, 500).flatMap((x) => lireObjet(x, avis, prof + 1));
  const v = VIDE(); let cent = false, kj = null; const nu = (x, i) => { if (x && typeof x === 'object' && !Array.isArray(x)) { const u = String(x.unit ?? x.unite ?? x.unitName ?? ''), y = x.value ?? x.valeur ?? x.amount ?? x.quantity, z = typeof y === 'object' ? null : nu(y, i); return z == null ? null : /mg/i.test(u) ? z / 1000 : /kj/i.test(u) ? z / 4.184 : z; } return typeof x === 'number' ? (x >= 0 && Number.isFinite(x) ? x : null) : typeof x === 'string' ? cel(x, i) : null; };
  const cles = (q) => { for (const [k, x] of Object.entries(q).slice(0, 300)) { const c = k.slice(0, 80).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' '); if (/ (?:unit|value|serving|label|goal|percent|dv)\b/i.test(c) || Array.isArray(x)) continue; const i = quel(c); if (i == null) continue; const y = nu(x, i); if (y == null) continue; const c100 = /100 ?g/.test(c); if (c100) cent = true; if (i === K && (/kj/i.test(c) || /^energy 100g$/i.test(c))) { kj ??= y; continue; } if (v[i] == null || c100) v[i] = y; } };
  cles(o); for (const k of BOITES) if (o[k] && typeof o[k] === 'object') { if (Array.isArray(o[k])) { for (const y of o[k].slice(0, 200)) if (y && typeof y === 'object') { const u = y.unit ?? y.unite ?? y.unitName, i = quel(String(y.name ?? y.nom ?? y.nutrientName ?? '').slice(0, 80)); if (i != null && v[i] == null && !(i === K && /kj/i.test(String(u ?? '')))) v[i] = nu({ value: y.value ?? y.amount ?? y.valeur, unit: u }, i); } } else cles(o[k]); }
  const enf = Object.entries(o).slice(0, 300).filter(([k, x]) => x && typeof x === 'object' && !BOITES.includes(k) && !/goal|objectif|cible|remaining|restant/i.test(k) && !(/100_? ?g/i.test(k) && v.filter((y) => y != null).length > 1)), dedans = enf.flatMap(([k, x]) => lireObjet(x, avis, prof + 1).map((y) => (/^(?:grand_?)?totaux?$|^total|^summary$/i.test(k) && !y.n ? { ...y, n: 'Total' } : y))).filter((x) => x.nb >= 2);
  if (v[K] == null && kj != null) { v[K] = Math.round(kj / 4.184); avis.add('L’énergie en kJ a été convertie en kcal.'); } const nb = v.filter((x) => x != null).length;
  if (dedans.length) { if (nb >= 2) avis.add('La ligne du total n’a pas été comptée en double.'); return dedans; }
  if (!nb) return []; const n = [o.name, o.nom, o.food, o.aliment, o.food_name, o.foodName, o.description, o.title, o.product_name_fr, o.product_name, o.item].find((x) => typeof x === 'string') || ''; let g = null; for (const k of ['grams', 'grammes', 'g', 'weight_g', 'grams_eaten', 'poids', 'poids_g', 'weight', 'amount', 'quantity', 'quantite', 'serving_quantity']) if (g == null && o[k] != null) { const x = nu(o[k], F); if (x > 0 && (/^(?:g|poids|weight|serving_q)/.test(k) || /\d\s*g/i.test(String(o[k]))) && !(k === 'g' && v[G] == null)) g = x; }
  return [{ n: nomPropre(propre(n)), g: cent && !g ? 100 : g > 0 && g <= MAX.g ? g : null, v: borner(cent && g ? v.map((x) => (x == null ? null : (x * g) / 100)) : v, avis), par100: cent && !g, nb }];
}

export function lire(brut, { jour = '' } = {}) {
  let t = ''; const avis = new Set(), fin = (l, quoi) => { const r = (l || []).filter((x) => x.nb); if (r.length > MAX.lignes) avis.add(`Seules les ${MAX.lignes} premières lignes sont lues.`); const nus = r.map((x, i) => (x.total ? -1 : i)).filter((i) => i >= 0), T = new Set([...totaux(nus.map((i) => r[i]))].map((i) => nus[i])), dire = (i) => (r[i].n ? `« ${r[i].n} »` : 'Une ligne'); r.forEach((x, i) => { if (x.total === 1) T.add(i); }); const R2 = r.map((x, i) => (x.total === 2 ? i : -1)).filter((i) => i >= 0);
    // Valeurs pour 100 g ou pour une seule unité, annoncées ailleurs que dans la ligne : la quantité est à vérifier.
    const p = quoi === 'json' ? '' : plat(t), cent = !l?.cent && r.length > 0 && r.every((x) => !x.par100) && /(?:valeurs?|nutrition\w*|pour|par|per|\/)[^\n]{0,24}\b100 ?(?:g|gr|ml)(?![a-z])/.test(p), unite = /\b(?:chacune?s?|chaque|each|a l'unite|a l’unite|par unite|per unit|par piece|per piece|l'unite|l’unite)\b/.test(p.replace(/^[^a-z]*chacune?(?= (?:son|sa|ses)\b)/, '')) || !!l?.unite || (quoi === 'texte' && r.length === 1 && /(?:^|[\s(,])(?:[2-9]|[1-9]\d|deux|trois|quatre|cinq|six)(?:\s*[x×]\s*|\s+)(?!(?:gr?|mg|kg|ml|kcal|cal|calories|kj|grammes?|oz|min|minutes|heures)(?![a-z]))[a-zœ]{3,}/.test(p) && /(?:^|[^a-z])(?:par|per|pour une?|pour 1|for one|for 1)\s+(?!100|jour|day|rapport|exemple)[a-zœ]{3,}/.test(p));
    if (cent) avis.add('Le texte parle de valeurs pour 100 g. Vérifie que la quantité est la tienne.'); if (unite) avis.add('Ces valeurs sont peut-être pour une seule unité. Touche la ligne pour changer la quantité.');
    const choisir = r.length > 1 ? !l.fixe || R2.length > 0 || cent || unite : r.length > 0 && (!!l.flou || cent || unite || (quoi === 'texte' && [...avis].some((q) => q.startsWith('Plusieurs valeurs')))); if (choisir && douteux(r.filter((_, i) => !T.has(i) && !R2.includes(i)))) avis.add(DOUTE);
    if (T.size) avis.add(T.size > 1 ? 'Des lignes ressemblent à des totaux. Avec le détail, elles compteraient deux fois.' : `${dire([...T][0])} ressemble au total des autres lignes. Avec elles, tout compterait deux fois.`); if (R2.length) avis.add(`${dire(R2[0])} ressemble à un objectif ou à ce qu’il te reste, pas à un aliment mangé.`); for (const i of R2) T.add(i);
    return { lignes: r.slice(0, MAX.lignes).map(({ nb, total, ...x }, i) => ({ ...x, par100: !!x.par100, ...(T.has(i) ? { total: true } : {}) })), avis: [...avis], quoi, choisir, doute: choisir || T.size > 0 }; };
  t = propre(String(brut ?? '').slice(0, MAX.octets)); if (!t.trim()) return { lignes: [], avis: [], quoi: 'vide' };
  if (/Réponds seulement avec une ligne par aliment/.test(t)) return { lignes: [], avis: ['C’est le texte à envoyer, pas la réponse. Copie la réponse de l’assistant, puis reviens.'], quoi: 'demande' };
  const bout = (() => { const a = t.search(/[{[]/), b = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); return a >= 0 && b > a ? t.slice(a, b + 1) : null; })();
  for (const s of [t, bout]) if (s && /^\s*[{[]/.test(s)) { let o; try { o = JSON.parse(s); } catch { continue; } if (o?.app === 'ergol') return { lignes: [], avis: ['C’est une sauvegarde Ergol. Restaure-la dans Réglages, Tes données.'], quoi: 'ergol' }; const l = lireObjet(o, avis); if (l.length) return fin(sansTotal(l, avis), 'json'); }
  t = t.replace(/\*\*|__/g, ''); const inv = tourner(t), li = inv && lireTableau(inv, avis, jour); if (li?.length) return fin(li, 'texte'); const tab = lireTableau(t, avis, jour); if (tab?.length) return fin(tab, 'tableau'); if (t.length > 60000) { t = t.slice(0, 60000); avis.add('Le texte est long : seul le début est lu.'); } return fin(lireTexte(t, avis), 'texte');
}
// Le texte envoyé avec la photo. Le format fixe se lit sans ambiguïté au retour.
export const DEMANDE = `Voici la photo de mon repas. Estime chaque aliment visible.
Réponds seulement avec une ligne par aliment, sans autre texte, dans cet ordre et séparé par des points-virgules :
nom; grammes; kcal; protéines; glucides; lipides; fibres
Des nombres seulement, sans unité. Écris ? si tu ne sais pas.
Si c’est une capture d’écran d’une application, recopie ses valeurs au lieu d’estimer.`;
