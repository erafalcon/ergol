"""Étape 2. Orifices refermés (surface biharmonique), visage épuré, pose de référence symétrique (bras le long du corps).
Usage : pose.py PREFIXE   lit PREFIXE.brut.npz et PREFIXE.rig.npz, écrit PREFIXE.ref.npz"""
import sys, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from squelette import rotv, vers, poser, aim, tour, loc
P = sys.argv[1]
d = dict(np.load(P + '.brut.npz')); r = dict(np.load(P + '.rig.npz'))
V, F, mir = d['V'], d['F'], d['mir']; n = len(V); S = np.array([-1, 1, 1.])
noms = list(r['noms']); par = list(r['parents']); H, T, W = r['h'].astype(float), r['t'].astype(float), r['w'].astype(float)
iB = {k: i for i, k in enumerate(noms)}
# --- voisinage et laplacien uniforme
e = np.concatenate([F[:, [i, (i + 1) % 4]] for i in range(4)]); A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A = ((A + A.T) > 0).astype(float)
deg = np.asarray(A.sum(1)).ravel(); L = sp.diags(1 / np.maximum(deg, 1)) @ A - sp.eye(n); L = L.tocsr()
def dilate(m, k):
    for _ in range(k): m = m | (A @ m > 0)
    return m
def remplir(m, ordre=2):
    """Remplace la zone m par la surface la plus lisse raccordée à son bord."""
    m = m | m[mir]; B = L @ L if ordre == 2 else L
    B = (L.T @ L).tocsr() if ordre == 2 else L; f = np.where(m)[0]; b = np.where(~m)[0]
    V[f] = sl.spsolve(B[f][:, f].tocsc(), -(B[f][:, b] @ V[b])); V[:] = (V + V[mir] * S) / 2
def adoucir(m, it, k=.5):
    m = np.asarray(m, float); m = (np.maximum(m, m[mir]))[:, None]
    for _ in range(it): V[:] = V + (L @ V) * m * k
from trimesh.ray.ray_pyembree import RayMeshIntersector; import trimesh
def expo():
    t = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); I = RayMeshIntersector(trimesh.Trimesh(V, t, process=False)); N = trimesh.Trimesh(V, t, process=False).vertex_normals
    rng = np.random.default_rng(1); D = rng.normal(size=(96, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); o = np.zeros(n)
    for q in D: s = N @ q; ok = s > .05; h = np.zeros(n, bool); h[ok] = ~I.intersects_any(V[ok] + N[ok] * 2e-4, np.repeat(q[None], ok.sum(), 0)); o += h * np.maximum(s, 0)
    return o / np.maximum(sum(np.maximum(N @ q, 0) for q in D), 1e-9)
tete = V[:, 1] > .70; ex = expo(); eye = H[iB['eye.L']].copy(); print('oeil', eye, T[iB['eye.L']])
X = np.abs(V[:, 0]); dE = np.linalg.norm(np.c_[X, V[:, 1:]] - eye, axis=1)
yeux = tete & (dE < .0165) ; bouche = tete & (((X < .036) & (ex < .16) & (V[:, 2] > .05) & (V[:, 1] < .752)) | (ex < .004)); nez = tete & (X < .03) & (ex < .22) & (V[:, 1] > .742) & (V[:, 1] < .785) & (V[:, 2] > .08)
print('yeux', yeux.sum(), 'bouche', bouche.sum(), 'nez', nez.sum())
remplir(dilate(yeux, 1));  remplir(dilate(nez, 2))
conque = tete & (X > .066) & (V[:, 1] > .75) & (V[:, 1] < .84) & (V[:, 2] < .055) & (ex < .33); remplir(dilate(conque, 1))
# bouche : la zone est dépliée (carte harmonique, sans repli) puis des lèvres closes sont sculptées
cache = tete & (ex < .03); cav = cache & (V[:, 1] < .738) & (X < .03) & (V[:, 2] > .03)
for _ in range(60): cav = cav | (dilate(cav, 1) & cache & (dE > .024))
m0 = cav | (bouche & (dE > .032) & (V[:, 1] < .752)); zb = m0.copy()
for _ in range(6): zb = zb | (dilate(zb, 1) & ((V[:, 1] < .749) | cache))
zb = zb | zb[mir]; print('bouche dépliée', zb.sum(), V[zb].min(0), V[zb].max(0)); remplir(zb, 1); an = dilate(zb, 4) & ~zb & (V[:, 2] > .06) & (ex > .1); print('ancrage', an.sum())
from scipy.interpolate import RBFInterpolator
V[zb, 2] = RBFInterpolator(V[an][:, :2], V[an][:, 2], kernel='thin_plate_spline', smoothing=1e-7)(V[zb][:, :2]); V[:] = (V + V[mir] * S) / 2; X = np.abs(V[:, 0]); adoucir(dilate(zb, 3) & (V[:, 1] < .752), 6, .5)
y0 = .7275 - .0012 * (X / .024) ** 2; lx = np.clip(1 - (X / .0245) ** 2, 0, 1) ** 1.15; arc = 1 - .18 * np.exp(-(X / .0035) ** 2)
V[:, 2] += zb * lx * (.0021 * arc * np.exp(-((V[:, 1] - y0 - .0052) / .0042) ** 2) + .0027 * np.exp(-((V[:, 1] - y0 + .0060) / .0048) ** 2) - .0022 * np.exp(-((V[:, 1] - y0) / .0018) ** 2))
narine = np.exp(-(((X - .008) / .016) ** 2 + ((V[:, 1] - .757) / .010) ** 2)) * tete * (V[:, 2] > .09); adoucir(narine, 14, .5)
orb = np.exp(-(dE / .026) ** 2) * tete; adoucir(orb, 10, .5)
or_ = tete & (X > .062) & (V[:, 1] > .75) & (V[:, 1] < .84) & (V[:, 2] < .055); adoucir(or_ * (ex < .55), 10, .5); adoucir(or_, 3, .4)
nomb = np.exp(-((X / .022) ** 2 + ((V[:, 1] - .2) / .03) ** 2)) * (V[:, 2] > 0); adoucir(nomb, 25, .5)
bas = np.exp(-((X / .04) ** 2 + ((V[:, 1] - .03) / .04) ** 2)); adoucir(bas, 12, .5)
# tête un peu plus petite : proportions héroïques
k = np.clip((V[:, 1] - .655) / .09, 0, 1)[:, None]; k = k * k * (3 - 2 * k); c = np.array([0, .69, .035]); V[:] = V + (c + (V - c) * .945 - V) * k
# --- pose
def aimJ(k, but, d, tw=0):
    d = np.array(d, float); return lambda c, Rp: rotv(d, np.radians(tw)) @ vers(Rp @ (H[iB[but]] - H[iB[k]]), d)
if __name__ == '__main__':
    ref = {'clavicle.L': tour([0, 0, 1], -3), 'shoulder01.L': tour([0, 0, 1], -5), 'upperarm01.L': aimJ('upperarm01.L', 'lowerarm01.L', [.25, -1, -.05]), 'lowerarm01.L': aimJ('lowerarm01.L', 'wrist.L', [.13, -1, .20]), 'lowerarm02.L': (lambda c, Rp: rotv(c, np.radians(6))),
           'wrist.L': (lambda c, Rp: rotv(c, np.radians(6)) @ vers(c, np.array([.05, -1, .16]))),
           'upperleg01.L': aimJ('upperleg01.L', 'lowerleg01.L', [.03, -1, .015]), 'lowerleg01.L': aimJ('lowerleg01.L', 'foot.L', [.03, -1, -.085]), 'foot.L': tour([0, 1, 0], 3)}
    # doigts : flexion au repos autour de l'axe des jointures
    kn = H[iB['finger5-1.L']] - H[iB['finger2-1.L']]; kn /= np.linalg.norm(kn)
    for f, g in ((2, (10, 16, 12)), (3, (14, 20, 14)), (4, (17, 22, 16)), (5, (20, 24, 16))):
        for q in range(3): ref[f'finger{f}-{q + 1}.L'] = loc(kn, g[q])
    ref['finger1-2.L'] = loc(kn, 8); ref['finger1-3.L'] = loc(kn, 10)
    V0 = V.copy(); V, H, T = poser(V, H, T, W, noms, par, ref)
    # delta mush : corrige les plis de la peau linéaire aux épaules et aux hanches
    pli = np.exp(-((np.linalg.norm(np.c_[np.abs(V[:, 0]), V[:, 1:]] - (H[iB['upperarm01.L']] + [-.02, -.05, 0]), axis=1)) / .085) ** 2) + np.exp(-((np.linalg.norm(np.c_[np.abs(V[:, 0]), V[:, 1:]] - (H[iB['upperleg01.L']] + [0, -.02, 0]), axis=1)) / .10) ** 2); pli = np.minimum(pli, 1)
    adoucir(pli, 6, .5)
    V = (V + V[mir] * S) / 2; sol = V[:, 1].min(); V[:, 1] -= sol; H[:, 1] -= sol; T[:, 1] -= sol
    np.savez(P + '.ref.npz', V=V, F=F, UV=d['UV'], FT=d['FT'], mir=mir, H=H, T=T, W=W.astype('f4'), noms=noms, parents=par)
    print('hauteur', V[:, 1].max(), {k: np.round(H[iB[k]], 3).tolist() for k in ('upperarm01.L', 'lowerarm01.L', 'wrist.L', 'upperleg01.L', 'lowerleg01.L', 'foot.L', 'neck01', 'head', 'finger2-1.L', 'finger5-1.L', 'eye.L')})
