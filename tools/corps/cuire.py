"""Étape 5. Cuisson des cartes (moitié du corps, partagée en miroir) : normales fines, distance au bord du muscle, fibres et lignes gravées.
Usage : cuire.py PREFIXE DOSSIER [taille]  -> 4 images grises WebP"""
import sys, os, numpy as np, trimesh, scipy.ndimage as nd
from trimesh.ray.ray_pyembree import RayMeshIntersector
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from muscles import M
P, OUT = sys.argv[1], sys.argv[2]; S = int(sys.argv[3]) if len(sys.argv) > 3 else 2048
d = np.load(P + '.repos.npz'); V, NB, NL, D, W, U, tr, UV, mid, Rm = (d[k] for k in ('V', 'NB', 'NL', 'D', 'W', 'U', 'tris', 'UV', 'mid', 'Rm')); NM = len(M); q = tr[tr[:, 7] == 1]
TU = trimesh.Trimesh(np.c_[UV, np.zeros(len(UV))], q[:, 3:6], process=False); I = RayMeshIntersector(TU)
g = (np.arange(S) + .5) / S; X, Y = np.meshgrid(g, g); o = np.c_[X.ravel(), Y.ravel(), np.ones(S * S)]; tid = I.intersects_first(o, np.tile([0, 0, -1.], (S * S, 1))); ok = tid >= 0; idx = np.where(ok)[0]; t = q[tid[idx]]
a, b, c = UV[t[:, 3]], UV[t[:, 4]], UV[t[:, 5]]; p = o[idx, :2]; det = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0]); w1 = ((p[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (p[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])) / det; w2 = ((b[:, 0] - a[:, 0]) * (p[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (p[:, 0] - a[:, 0])) / det; bc = np.clip(np.c_[1 - w1 - w2, w1, w2], 0, 1)
I3 = lambda A: sum(A[t[:, k]] * (bc[:, k, None] if A.ndim > 1 else bc[:, k]) for k in range(3))
n = len(idx); lab = np.zeros(n, int); e = np.zeros(n); wm = np.zeros(n); um = np.zeros(n); L2 = np.zeros(n, int)
for s in range(0, n, 200000):
    k = slice(s, s + 200000); f = sum(D[t[k, j]] * bc[k, j, None] for j in range(3)); r = np.argpartition(f, 1, 1)[:, :2]; v = np.take_along_axis(f, r, 1); z = v.argsort(1); r = np.take_along_axis(r, z, 1); v = np.take_along_axis(v, z, 1); lab[k] = r[:, 0]; qq = np.exp(-(f - v[:, :1]) / .0022); qq[np.arange(len(qq)), r[:, 0]] = 0; e[k] = np.maximum(0, -.0022 * np.log(qq.sum(1) + 1e-30) / 2)
    m = np.minimum(r[:, 0], NM - 1); wm[k] = sum(W[t[k, j], m] * bc[k, j] for j in range(3)); um[k] = sum(U[t[k, j], m] * bc[k, j] for j in range(3))
Pm = I3(V); smin = lambda a, b, k=.0035: np.maximum(0, .5 * (a + b - np.sqrt((a - b) ** 2 + k * k)))
em = np.where(mid[lab] > 0, smin(e, np.abs(Pm[:, 0]) * .9), e); print('texels', n, n / S / S)
plein = lambda v, fond=0.: (lambda A: (A.__setitem__(idx, v), A.reshape(S, S, *v.shape[1:]))[1])(np.full((S * S,) + v.shape[1:], fond))
ei = plein(em); masque = plein(np.ones(n)); fl = nd.gaussian_filter(ei, .7) / np.maximum(nd.gaussian_filter(masque, .7), 1e-3); em = fl.reshape(-1)[idx]
# --- hauteur
doux = lambda x: np.sqrt(x * x + .0028 ** 2) - .0028; h = np.zeros(n); mus = lab < NM; vol = np.array([m[2] for m in M]) / 1000 * 1.15; neutre = np.array([m[1] == 'neutre' for m in M] + [True] * (D.shape[1] - NM))[lab]
k = mus; m = lab[k]; h[k] = vol[m] * (1 - (1 - np.clip(doux(em[k]) / doux(Rm[m]), 0, 1)) ** 2.4)
for k, H, L in ((lab > NM, .0012, .0018), (lab == NM, -.0005, .002)): h[k] = H * (1 - np.exp(-doux(em[k]) / L))
def bruit(s):  # bruit continu dans l'espace, donc sans saut aux coutures
    rg = np.random.default_rng(int(s * 10)); v = sum(np.sin(Pm @ (r / np.linalg.norm(r) * (2 * np.pi / (s * .0045)) * f) + a) for r, a, f in zip(rg.normal(size=(6, 3)), rg.uniform(0, 6.28, 6), (.6, .8, 1, 1.2, 1.4, 1.7))); return v / v.std()
sil = np.exp(-(em / .00125) ** 2); h -= .0013 * sil
pas = .0046; ph = wm / pas + .035 * bruit(18); lb = ph + .03 * bruit(7); fib = .5 + .5 * np.cos(2 * np.pi * lb); fin = .5 + .5 * np.cos(2 * np.pi * lb * 2.0 + 1.3 * bruit(9)); fibre = .72 * fib + .28 * fin; bord = np.clip((em - .0022) / .0035, 0, 1); bord = bord * bord * (3 - 2 * bord); bout = np.clip(np.minimum(um, 1 - um) / .10, 0, 1) if False else 1
h += np.where(mus & ~neutre, .00017 * (fibre - .5) * bord, 0)
grav = lambda x0, l: np.exp(-((em - x0) / l) ** 2); trait = np.where(neutre, grav(.0052, .00055), 0) * (lab != NM); h -= .00045 * trait
# --- gradient dans l'espace de la carte
def der(A, ax):
    a1, a0 = np.roll(A, -1, ax), np.roll(A, 1, ax); m1, m0 = np.roll(masque, -1, ax) > 0, np.roll(masque, 1, ax) > 0; d1 = np.linalg.norm(np.roll(Pi, -1, ax) - Pi, axis=2) < .0035; d0 = np.linalg.norm(np.roll(Pi, 1, ax) - Pi, axis=2) < .0035; m1 &= d1; m0 &= d0
    if A.ndim > 2: m1, m0 = m1[..., None], m0[..., None]
    return np.where(m1 & m0, (a1 - a0) / 2, np.where(m1, a1 - A, np.where(m0, A - a0, 0)))
Pi = plein(Pm); hi = nd.gaussian_filter(plein(h), 1.0) / np.maximum(nd.gaussian_filter(masque, 1.0), 1e-3); Pu, Pv, hu, hv = der(Pi, 1), der(Pi, 0), der(hi, 1), der(hi, 0); E, F, G = (Pu * Pu).sum(2), (Pu * Pv).sum(2), (Pv * Pv).sum(2); dt = np.maximum(E * G - F * F, 1e-20)
gr = ((G * hu - F * hv) / dt)[..., None] * Pu + ((E * hv - F * hu) / dt)[..., None] * Pv; gr = np.where((E * G - F * F > 1e-16)[..., None], gr, 0).reshape(-1, 3)[idx]; l = np.linalg.norm(gr, axis=1, keepdims=True); gr *= np.minimum(1, 1.6 / np.maximum(l, 1e-9))
NBt = I3(NB); NBt /= np.linalg.norm(NBt, axis=1, keepdims=True); gr -= NBt * (gr * NBt).sum(1, keepdims=True); NH = NBt - gr; NH /= np.linalg.norm(NH, axis=1, keepdims=True); NLt = I3(NL); NLt /= np.linalg.norm(NLt, axis=1, keepdims=True)
tq = d['TR'][tr[:, 7] == 1][tid[idx]]; T = (tq * bc[..., None]).sum(1); T /= np.maximum(np.linalg.norm(T, axis=1, keepdims=True), 1e-9); B = np.cross(NLt, T) * d['SR'][tr[:, 7] == 1][tid[idx]][:, :1]
nx, ny = (NH * T).sum(1), (NH * B).sum(1)
cavite = np.where(mus & ~neutre, fibre * bord, trait)
# regard : deux fentes de lumière closes, discrètes, qui s'éveillent avec le corps
xa = np.abs(Pm[:, 0]); oy = 1.6255 + .10 * (xa - .027) ; oeil = np.exp(-((Pm[:, 1] - oy) / .0013) ** 4) * np.clip(1 - ((xa - .0275) / .0125) ** 2, 0, 1) ** .5 * (Pm[:, 2] > .08); cavite = np.maximum(cavite, oeil)
near = nd.distance_transform_edt(masque < .5, return_distances=False, return_indices=True)
def ecrire(nom, v, ql):
    A = plein(v); A = A[near[0], near[1]]; im = Image.fromarray(np.clip(np.round(A * 255), 0, 255).astype('u1')); im.convert('RGB').save(f'{OUT}/{nom}.webp', quality=ql, method=6); im.resize((900, 900), 3).save(f'{P}.{nom}.png'); print(nom, os.path.getsize(f'{OUT}/{nom}.webp') // 1024, 'ko')
os.makedirs(OUT, exist_ok=True)
ecrire('nx', nx * .5 + .5, 78); ecrire('ny', ny * .5 + .5, 78); ecrire('bord', np.sqrt(np.clip(em / .02, 0, 1)), 82); ecrire('fibre', cavite, 72)
