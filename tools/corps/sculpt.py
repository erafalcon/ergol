"""Étape 3. Subdivision, champs musculaires, volume. Usage : sculpt.py PREFIXE  -> PREFIXE.sc.npz"""
import sys, os, numpy as np, scipy.sparse as sp, trimesh
from scipy.spatial import cKDTree
from trimesh.ray.ray_pyembree import RayMeshIntersector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from muscles import M, formes; from subdiv import catmull, lineaire
P = sys.argv[1]; NIV = 2
def tri(F): return np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]) if F.shape[1] == 4 else F
def normales(V, T):
    c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); n = np.zeros_like(V)
    for i in range(3): np.add.at(n, T[:, i], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
d = dict(np.load(P + '.ref.npz')); V, Fq, UV, FT, H, W = d['V'], d['F'], d['UV'], d['FT'], d['H'], d['W'].astype(float); noms = list(d['noms']); iB = {k: i for i, k in enumerate(noms)}; J = lambda k: H[iB[k]]
if os.path.exists(P + '.uv.npz'): q = np.load(P + '.uv.npz'); UV, FT = q['UV'], q['FT']
part = np.zeros(len(noms), int)  # 0 tronc 1 bras 2 jambe 3 tête 4 main 5 pied
for k, i in iB.items():
    if k.startswith(('upperarm', 'lowerarm')): part[i] = 1
    elif k.startswith(('finger', 'metacarpal', 'wrist')): part[i] = 4
    elif k.startswith(('upperleg', 'lowerleg')): part[i] = 2
    elif k.startswith(('toe', 'foot')): part[i] = 5
    elif k in ('head', 'jaw') or k.startswith(('levator', 'oculi', 'orbic', 'oris', 'risor', 'special', 'tempor', 'tongue', 'eye')): part[i] = 3
for _ in range(NIV):
    O, F2 = catmull(len(V), Fq); V = O @ V; W = O @ W; Ol, FT = lineaire(len(UV), FT); UV = Ol @ UV; Fq = F2
V[np.abs(V[:, 0]) < 1e-6, 0] = 0
T = tri(Fq); N = normales(V, T); n = len(V); PW = np.stack([W[:, part == p].sum(1) for p in range(6)], 1); dom = PW.argmax(1); print('sommets', n, 'triangles', len(T))
# --- projection des tracés sur la surface
fd = dom[T[:, 0]]; mesh = {k: RayMeshIntersector(trimesh.Trimesh(V, T[np.isin(fd, p)], process=False)) for k, p in {'tronc': (0, 3, 2), 'corps': (0, 1, 2, 3), 'bras': (1, 0), 'jambe': (2, 0, 5)}.items()}
def tire(m, o, r, premier=True):
    p, i, _ = mesh[m].intersects_location(np.array([o]), np.array([r]), multiple_hits=True)
    if not len(p): q = V - o; q = q - np.outer(q @ r, r); print('hors surface', o, r); return V[(q ** 2).sum(1).argmin()]
    s = (p - o) @ r; return p[s.argmin() if premier else s.argmax()]
OS = {'A': (J('upperarm01.L'), J('lowerarm01.L')), 'E': (J('lowerarm01.L'), J('wrist.L')), 'T': (J('upperleg01.L'), J('lowerleg01.L')), 'L': (J('lowerleg01.L'), J('foot.L'))}
def poser(p):
    k, a, b = p
    if k == 'F': return tire('corps', np.array([a, b, 1.]), np.array([0, 0, -1.]))
    if k == 'B': return tire('corps', np.array([a, b, -1.]), np.array([0, 0, 1.]))
    if k == 'S': return tire('corps', np.array([1., b, a]), np.array([-1., 0, 0]))
    if k == 'G': g = np.radians(b); return tire('tronc', np.array([0, a, .0]), np.array([np.sin(g), 0, np.cos(g)]))
    if k == 'C': g = np.radians(b); return tire('tronc', np.array([0, a, -.01]), np.array([np.sin(g), 0, np.cos(g)]), False)
    o, f = OS[k]; ax = (f - o) / np.linalg.norm(f - o); ef = np.array([0, 0, 1.]) - ax * ax[2]; ef /= np.linalg.norm(ef); el = np.array([1., 0, 0]) - ax * ax[0]; el -= ef * (el @ ef); el /= np.linalg.norm(el); g = np.radians(b)
    return tire('bras' if k in 'AE' else 'jambe', o + (f - o) * a, ef * np.cos(g) + el * np.sin(g))
def crom(P, m):
    P = np.asarray(P); k = len(P); s = np.linspace(0, k - 1, m); i = np.minimum(s.astype(int), k - 2); f = (s - i)[:, None]; G = lambda j: np.where((j < 0)[:, None], 2 * P[0] - P[1], np.where((j >= k)[:, None], 2 * P[-1] - P[-2], P[np.clip(j, 0, k - 1)]))
    a, b, c, e = G(i - 1), G(i), G(i + 1), G(i + 2); return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - e + f * (3 * (b - c) + e - a)))
half = V[:, 0] >= 0; ih = np.where(half)[0]; Q = V[ih]; NQ = N[ih]; tree = cKDTree(V); LAM = .030; NM = len(M); NEU = .0135
D = np.full((len(ih), NM + 1), 9., 'f4'); UU = np.zeros((len(ih), NM), 'f4'); WW = np.zeros((len(ih), NM), 'f4'); long = np.zeros(NM)
NU = 111
for m, (nom, zone, vol, ray, opt, nappe) in enumerate(M):
    G = [crom([poser(p) for p in g], NU) for g in nappe]; g = np.stack(G, 1)          # NU x k x 3
    if g.shape[1] > 1: k = (g.shape[1] - 1) * 12 + 1; g = np.stack([crom(r, k) for r in g])
    L = np.linalg.norm(np.diff(g, axis=0), axis=2).sum(0).mean(); long[m] = L; larg = np.linalg.norm(np.diff(g, axis=1), axis=2).sum(1)
    u = np.repeat(np.linspace(0, 1, NU)[:, None], g.shape[1], 1); lw = np.cumsum(np.c_[np.zeros(NU), np.linalg.norm(np.diff(g, axis=1), axis=2)], 1); lw = (lw - lw[:, -1:] / 2) * (.45 + .55 * larg.max() / np.maximum(larg, 1e-3))[:, None] if g.shape[1] > 1 else np.zeros((NU, 1))
    s = g.reshape(-1, 3); j = tree.query(s)[1]; ns = N[j]; s = s + ns * ((V[j] - s) * ns).sum(1, keepdims=True)
    kd = cKDTree(np.c_[s, ns * LAM]); dist, idx = kd.query(np.c_[Q, NQ * LAM], k=min(40, len(s)), distance_upper_bound=.09); ok = np.isfinite(dist[:, 0]); dist = np.where(np.isfinite(dist), dist, 9); idx = np.minimum(idx, len(s) - 1)
    w = np.exp(-((dist ** 2 - dist[:, :1] ** 2) / (2 * .006 ** 2))); w /= w.sum(1, keepdims=True); pm = (s[idx] * w[..., None]).sum(1); nm = (ns[idx] * w[..., None]).sum(1); dd = Q - pm; tn = dd - NQ * (dd * NQ).sum(1, keepdims=True)
    dm = np.sqrt((tn ** 2).sum(1) + (LAM * (NQ - nm)) ** 2 @ np.ones(3) + .3 * ((dd * NQ).sum(1)) ** 2); D[:, m] = np.where(ok, dm - ray / 1000, 9); UU[:, m] = (u.ravel()[idx] * w).sum(1)
    # coordonnée latérale : au-delà de la nappe, on prolonge
    ww = (lw.ravel()[idx] * w).sum(1); ta = g[np.minimum(1 + np.arange(NU), NU - 1)] - g[np.maximum(np.arange(NU) - 1, 0)]; ta = ta / np.linalg.norm(ta, axis=2, keepdims=True); lat = np.cross(ns, ta.reshape(-1, 3)); la = (lat[idx] * w[..., None]).sum(1); sg = 1.
    if g.shape[1] > 1: gg = (g[:, -1] - g[:, 0]).reshape(-1, 3); sg = np.sign((lat.reshape(NU, -1, 3).mean(1) * gg).sum())
    WW[:, m] = ww + sg * (tn * la).sum(1)
ETR = {'triceps': 1, 'biceps': 1, 'avant_bras': 1}
for m, q in enumerate(M):
    if q[1] in ETR: D[:, m] += .03 * np.clip(PW[ih, 0] - .25, 0, 1)
D[:, NM] = NEU  # niveau du neutre : au-delà de cette distance, on n'est plus dans un muscle
# lissage léger des champs sur la surface : frontières sans dentelure
e = np.unique(np.sort(np.concatenate([Fq[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)).tocsr(); A = A + A.T
mir = tree.query(V * [-1, 1, 1])[1]; pos = -np.ones(n, int); pos[ih] = np.arange(len(ih)); ref = np.where(half, pos, pos[mir]); assert (ref >= 0).all()
S = sp.diags(1 / np.asarray(A.sum(1)).ravel()) @ A; Sh = (S[ih] @ sp.csr_matrix((np.ones(n), (np.arange(n), ref)), (n, len(ih)))).tocsr()
D = np.minimum(D, .06)
for _ in range(6): D = .5 * D + .5 * (Sh @ D)
for _ in range(8): UU, WW = .4 * UU + .6 * (Sh @ UU), .4 * WW + .6 * (Sh @ WW)
D[:, NM] = NEU
fo = formes(Q, J); D = np.c_[D, np.stack([NEU - 2 * np.clip(f, -.03, .03) for f in fo.values()], 1)]
for f in range(len(fo)):  # les panneaux restent hors des muscles
    pass
np.savez(P + '.sc.npz', V=V, T=T, Fq=Fq, UV=UV, FTq=FT, W=W.astype('f4'), PW=PW.astype('f4'), ih=ih, ref=ref, mir=mir, D=D.astype('f4'), UU=UU, WW=WW, long=long, H=H, noms=noms, parents=d['parents'], A=np.asarray(e), formes=list(fo))
o = np.sort(D, 1); print('muscles', NM, 'e max', ((o[:, 1] - o[:, 0]) / 2).max()); lab = D.argmin(1)
print({M[m][0]: int((lab == m).sum()) for m in range(NM)}, 'neutre', (lab == NM).sum(), {k: int((lab == NM + 1 + i).sum()) for i, k in enumerate(fo)})
