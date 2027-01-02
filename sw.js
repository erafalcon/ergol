// Hors ligne : tout est mis en cache à l'installation. Une nouvelle version attend l'accord de la personne.
const VERSION = 'ergol-12';
const FICHIERS = ['./', 'index.html', 'manifest.webmanifest', 'css/jetons.css', 'css/ergol.css', 'css/suivi.css', 'css/vivant.css', 'css/drive.css', 'css/recettes.css', 'fonts/ergol-din-400.woff2', 'fonts/ergol-din-700.woff2', 'icons/torse-192.png',
  ...['main', 'app', 'store', 'db', 'dates', 'calc', 'sauvegarde', 'entrainement', 'nutrition', 'motivation', 'coach', 'gestes', 'migration', 'fx', 'morphe', 'pile', 'vivant', 'ui', 'corps', 'hud', 'graphe', 'recherche', 'lecture', 'photos', 'poids', 'unites', 'vues', 'codebarre', 'demo', 'drive', 'ecrans/accueil', 'ecrans/manger', 'ecrans/recettes', 'ecrans/quantite', 'ecrans/macros', 'ecrans/photo', 'ecrans/pesee', 'ecrans/bouger', 'ecrans/progres', 'ecrans/niveau', 'ecrans/plan', 'ecrans/sources', 'ecrans/drive', 'ecrans/reglages'].map((f) => `js/${f}.js`),
  ...['exercices.json', 'programmes.json', 'regles.json', 'courants.json', 'repas-modeles.json', 'recettes.json', 'muscles.json', 'sources.json', 'foods.json', 'corps.bin'].map((f) => `data/${f}`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('ergol-') && n !== VERSION).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('message', (e) => { if (e.data === 'installer') self.skipWaiting(); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => (await c.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' && (await c.match('index.html'))) || fetch(e.request)));
});
