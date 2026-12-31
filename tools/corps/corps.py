"""Étape 4. Volume des muscles, pose finale (appui sur une jambe), occlusion, découpe le long des frontières.
Usage : corps.py PREFIXE -> PREFIXE.brutmesh.npz (triangles découpés, prêts à simplifier)"""
import sys, os, numpy as np, scipy.sparse as sp, trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from muscles import M; from squelette import *
P = sys.argv[1]; d = dict(np.load(P + '.sc.npz')); V, T, Fq, W, ref, D, UU, H = d['V'], d['T'], d['Fq'], d['W'].astype(float), d['ref'], d['D'].astype(float), d['UU'], d['H']
sys.argv = [sys.argv[0], P]
from subdiv import catmull, lineaire
D, UU, WWv = D[ref], UU[ref], d['WW'][ref]; O, F2 = catmull(len(V), Fq); V, W, D, UU, WWv = O @ V, O @ W, O @ D, O @ UU, O @ WWv; Ol, FTn = lineaire(len(d['UV']), d['FTq']); d['UV'] = Ol @ d['UV']; d['FTq'] = FTn; Fq = F2; T = np.concatenate([Fq[:, [0, 1, 2]], Fq[:, [0, 2, 3]]]); d['V'], d['T'] = V, T; ref = np.arange(len(V)); d['WW'] = WWv
ea = np.unique(np.sort(np.concatenate([Fq[:, [i, (i + 1) % 4]] for i in range(4)]), 1), axis=0); d['A'] = ea
noms, par = list(d['noms']), list(d['parents']); iB = {k: i for i, k in enumerate(noms)}; fo = list(d['formes']); NM = len(M); n = len(V)
ZONES = ['neutre', 'pectoraux_haut', 'pectoraux_bas', 'deltoide_avant', 'deltoide_cote', 'deltoide_arriere', 'biceps', 'triceps', 'avant_bras', 'trapezes', 'milieu_dos', 'dorsaux', 'lombaires', 'abdos', 'obliques', 'fessiers', 'quadriceps', 'adducteurs', 'ischios', 'mollets', 'tete']
def normales(V, T):
    c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); m = np.zeros_like(V)
    for i in range(3): np.add.at(m, T[:, i], c)
    return m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-12)
# --- étiquettes et découpe exacte des triangles le long des frontières entre muscles
Dv = D[ref]; labv = Dv.argmin(1)
FTq = d['FTq']; TF = np.concatenate([FTq[:, [0, 1, 2]], FTq[:, [0, 2, 3]]]); UV = d['UV']
same = (labv[T[:, 0]] == labv[T[:, 1]]) & (labv[T[:, 0]] == labv[T[:, 2]]); gauche = V[T].mean(1)[:, 0] >= 0
sortie = {}; VA = []  # sommet = (base a, base b, t) dédupliqué par (clé géométrique, label, uv, côté)
base = np.arange(n); extra = []; idx_e = {}
def pt(comb):  # combinaison barycentrique de sommets de base -> indice géométrique
    comb = tuple(sorted((int(i), round(float(w), 7)) for i, w in comb if w > 1e-7))
    if len(comb) == 1: return comb[0][0]
    if comb not in idx_e: idx_e[comb] = n + len(extra); extra.append(comb)
    return idx_e[comb]
tris = [np.c_[T[same], TF[same], labv[T[same][:, 0]], gauche[same]]]; uvx = []; idu = {}
def ptuv(tf, bc):
    c = tuple(sorted((int(i), round(float(w), 7)) for i, w in zip(tf, bc) if w > 1e-7))
    if len(c) == 1: return c[0][0]
    if c not in idu: idu[c] = len(UV) + len(uvx); uvx.append(sum(UV[i] * w for i, w in c))
    return idu[c]
bad = 0
for ti in np.where(~same)[0]:
    t = T[ti]; tf = TF[ti]; ls = np.unique(np.concatenate([labv[t], Dv[t].argsort(1)[:, :2].ravel()])); f = Dv[t][:, ls]
    for a, l in enumerate(ls):
        poly = [np.eye(3)[c] for c in range(3)]
        for b in range(len(ls)):
            if b == a or not poly: continue
            g = f[:, a] - f[:, b]; val = [q @ g for q in poly]; q2 = []
            for c in range(len(poly)):
                p0, p1, v0, v1 = poly[c], poly[(c + 1) % len(poly)], val[c], val[(c + 1) % len(poly)]
                if v0 <= 0: q2.append(p0)
                if (v0 <= 0) != (v1 <= 0): q2.append(p0 + (p1 - p0) * (v0 / (v0 - v1)))
            poly = q2
        if len(poly) < 3: continue
        ids = []; us = []
        for q in poly:
            q = np.where(q < 1e-4, 0, q); q = q / q.sum(); i_ = pt(zip(t, q))
            if ids and i_ == ids[-1]: continue
            ids.append(i_); us.append(ptuv(tf, q))
        if len(ids) > 1 and ids[0] == ids[-1]: ids.pop(); us.pop()
        for c in range(1, len(ids) - 1): tris.append(np.array([[ids[0], ids[c], ids[c + 1], us[0], us[c], us[c + 1], l, gauche[ti]]]))
tris = np.concatenate(tris).astype(int); UV = np.concatenate([UV, np.array(uvx).reshape(-1, 2)])
C = sp.csr_matrix(([w for c in extra for _, w in c], ([i for i, c in enumerate(extra) for _ in c], [j for c in extra for j, _ in c])), (len(extra), n)); X = sp.vstack([sp.eye(n), C]).tocsr()
nb = n; n = X.shape[0]; VX = X @ V; WX = X @ W; DX = X @ Dv; GT = np.unique(np.sort(tris[:, :3], 1), axis=0, return_index=True)[1]; TG = tris[:, :3]
# --- volume, évalué aussi sur les sommets de frontière (distance exactement nulle)
labx = DX.argmin(1); d1 = DX.min(1); KS = .0022; e = np.zeros(n)
for i in range(0, n, 200000):  # second muscle le plus proche, en minimum doux : pas d'arête là où trois muscles se touchent
    q = np.exp(-(DX[i:i + 200000] - d1[i:i + 200000, None]) / KS); q[np.arange(len(q)), labx[i:i + 200000]] = 0; e[i:i + 200000] = np.maximum(0, -KS * np.log(q.sum(1) + 1e-30) / 2)
smin = lambda a, b, k=.0035: np.maximum(0, .5 * (a + b - np.sqrt((a - b) ** 2 + k * k)) + .5 * k * np.exp(-np.minimum(a, b) / .001) * 0)
mid = np.array([m[4].get('mid', 0) for m in M] + [0] * (D.shape[1] - NM)); em = np.where(mid[labx] > 0, smin(e, np.abs(VX[:, 0]) * .9), e)
h = np.zeros(n); dh = np.zeros(n); GAIN = 1.15; Rm = np.ones(NM); doux = lambda e: np.sqrt(e * e + .0028 ** 2) - .0028
for m in range(NM):
    k = labx == m
    if not k.any(): continue
    R = max(np.percentile(em[k], 97), 2e-3); Rm[m] = R; f = lambda x: M[m][2] / 1000 * GAIN * (1 - (1 - np.clip(doux(x) / doux(R), 0, 1)) ** 2.4); h[k] = f(em[k]); dh[k] = (f(em[k] + 1e-5) - f(np.maximum(em[k] - 1e-5, 0))) / 2e-5
for k, H_, L_ in ((labx > NM, .0012, .0018), (labx == NM, -.0005, .002)): f = lambda x: H_ * (1 - np.exp(-doux(x) / L_)); h[k] = f(e[k]); dh[k] = (f(e[k] + 1e-5) - f(np.maximum(e[k] - 1e-5, 0))) / 2e-5
SB = sp.coo_matrix((np.ones(2 * len(d['A'])), (np.r_[d['A'][:, 0], d['A'][:, 1]], np.r_[d['A'][:, 1], d['A'][:, 0]])), (nb, nb)).tocsr(); SB = sp.diags(1 / np.asarray(SB.sum(1)).ravel()) @ SB
ed = np.unique(np.sort(np.concatenate([TG[:, [0, 1]], TG[:, [1, 2]], TG[:, [2, 0]]]), 1), axis=0); G = sp.coo_matrix((np.ones(len(ed)), (ed[:, 0], ed[:, 1])), (n, n)).tocsr(); G = G + G.T; S = sp.diags(1 / np.maximum(np.asarray(G.sum(1)).ravel(), 1)) @ G
NB = normales(VX, TG)
# normales analytiques : gradient du volume calculé sur les champs lisses, donc sans dents de scie
T0, N0 = d['T'], normales(d['V'], d['T']); P0, P1, P2 = (d['V'][T0[:, c]] for c in range(3)); nf = np.cross(P1 - P0, P2 - P0); a2 = np.linalg.norm(nf, axis=1); nu = nf / a2[:, None]
ga, gb, gc = np.cross(nu, P2 - P1), np.cross(nu, P0 - P2), np.cross(nu, P1 - P0); ai = np.zeros(nb); [np.add.at(ai, T0[:, c], a2) for c in range(3)]
r1 = o_ = np.argsort(DX, 1)[:, :2]; gE = np.zeros((n, 3))
for m in range(D.shape[1]):
    k0, k1 = r1[:, 0] == m, r1[:, 1] == m
    if not (k0 | k1).any(): continue
    v = Dv[:, m]; gf = ga * v[T0[:, 0], None] + gb * v[T0[:, 1], None] + gc * v[T0[:, 2], None]; gv = np.stack([sum(np.bincount(T0[:, c], gf[:, q], nb) for c in range(3)) for q in range(3)], 1) / ai[:, None]
    gv = .5 * gv + .5 * (SB @ gv); g = X @ gv; gE[k1] += g[k1] / 2; gE[k0] -= g[k0] / 2
xm = (mid[labx] > 0) & (np.abs(VX[:, 0]) * .9 < e); gE[xm] = np.c_[np.sign(VX[xm, 0]) * .9, np.zeros((xm.sum(), 2))]; gE -= NB * (gE * NB).sum(1, keepdims=True); l = np.linalg.norm(gE, axis=1, keepdims=True); gE /= np.maximum(l, 1)
# normale de sommet volontairement douce : le détail (jointures, fibres) vit dans la carte de normales
g = gE * dh[:, None]
for _ in range(14): g = .4 * g + .6 * (S @ g)
NM_ = NB.copy()
for _ in range(10): NM_ = .4 * NM_ + .6 * (S @ NM_)
NM_ /= np.linalg.norm(NM_, axis=1, keepdims=True); NS = NM_ - g; NS /= np.linalg.norm(NS, axis=1, keepdims=True)
def tangentes(V, N):  # par (sommet, uv), communes aux deux côtés d'une frontière : la cuisson et le rendu partagent le même repère
    c = np.stack([tris[:, :3].ravel(), tris[:, 3:6].ravel()], 1); q, iv = np.unique(c, axis=0, return_inverse=True); f = iv.reshape(-1, 3); p, t = V[q[:, 0]], UV[q[:, 1]]; e1, e2 = p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]; d1, d2 = t[f[:, 1]] - t[f[:, 0]], t[f[:, 2]] - t[f[:, 0]]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
    g = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) * np.sign(det)[:, None]; T = np.zeros_like(p); sd = np.zeros(len(p))
    for k in range(3): np.add.at(T, f[:, k], g); np.add.at(sd, f[:, k], det)
    m = N[q[:, 0]]; T -= m * (T * m).sum(1, keepdims=True); l = np.linalg.norm(T, axis=1, keepdims=True); alt = np.cross(m, [0, 0, 1.]); T = np.where(l > 1e-12, T / np.maximum(l, 1e-12), alt / np.maximum(np.linalg.norm(alt, axis=1, keepdims=True), 1e-9)); return T[iv], np.where(sd >= 0, 1, -1)[iv]
TR, SR = tangentes(VX, NS)
np.savez(P + '.repos.npz', TR=TR.reshape(-1, 3, 3).astype('f4'), SR=SR.reshape(-1, 3), V=VX, NB=NB, NL=NS, T=TG, h=h, D=DX.astype('f4'), W=(X @ WWv).astype('f4'), U=(X @ UU).astype('f4'), tris=tris, UV=UV, mid=mid, Rm=Rm)
V1 = VX + NB * h[:, None]; V0, V, T, W = V, VX, TG, WX
# --- pose finale
J = lambda k: H[iB[k]].copy(); MI = np.array([-1, 1, 1.]); T0 = H * 0
def deux_os(hanche, cible, l1, l2, genou):
    """Cinématique inverse d'une jambe : direction de la cuisse et du tibia pour poser le pied sur la cible."""
    v = cible - hanche; L = np.linalg.norm(v); L = min(L, (l1 + l2) * .9995); a = v / np.linalg.norm(v); c = (l1 ** 2 + L ** 2 - l2 ** 2) / (2 * l1 * L); g = np.array(genou, float); g -= a * (g @ a); g /= np.linalg.norm(g); k = hanche + a * l1 * c + g * l1 * np.sqrt(max(0, 1 - c * c)); return k - hanche, cible - k
R = lambda ax, g: rotv(np.array(ax, float), np.radians(g))
bassin = R([0, 1, 0], 5) @ R([0, 0, 1], -3.0); root = J('root')
def hanche(c): return bassin @ (J('upperleg01.' + c) - root) + root + DEC
DEC = np.array([-.022, 0, 0]); l1 = np.linalg.norm(J('lowerleg01.L') - J('upperleg01.L')); l2 = np.linalg.norm(J('foot.L') - J('lowerleg01.L')); yp = J('foot.L')[1]
ba = min(0, 0); cR, cL = np.array([-.098, yp, -.050]), np.array([.168, yp, .030])
DEC[1] = -(hanche('R')[1] - (cR[1] + (l1 + l2) * .9972))      # jambe d'appui presque tendue
gR, tR = deux_os(hanche('R'), cR, l1, l2, [-.05, 0, 1]); gL, tL = deux_os(hanche('L'), cL, l1, l2, [.20, 0, 1])
def seg(k, but, dv, tw=0): return lambda c, Rp: rotv(dv, np.radians(tw)) @ vers(Rp @ (H[iB[but]] - H[iB[k]]), dv)
abs_ = lambda Rg: (lambda c, Rp: Rg @ Rp.T)
ordres = {'root': lambda c, Rp: bassin,
 'upperleg01.R': seg('upperleg01.R', 'lowerleg01.R', gR), 'lowerleg01.R': seg('lowerleg01.R', 'foot.R', tR), 'foot.R': abs_(R([0, 1, 0], -9)),
 'upperleg01.L': seg('upperleg01.L', 'lowerleg01.L', gL, -8), 'lowerleg01.L': seg('lowerleg01.L', 'foot.L', tL), 'foot.L': abs_(R([0, 1, 0], 20)),
 'spine05': tour([0, 0, 1], 1.6), 'spine04': tour([0, 0, 1], 1.6), 'spine03': lambda c, Rp: R([0, 1, 0], -3) @ R([0, 0, 1], 1.4), 'spine02': lambda c, Rp: R([0, 1, 0], -3) @ R([1, 0, 0], -1.5), 'spine01': lambda c, Rp: R([0, 1, 0], -2) @ R([1, 0, 0], -1.5),
 'neck01': lambda c, Rp: R([0, 1, 0], 4) @ R([0, 0, 1], -.8), 'head': lambda c, Rp: R([0, 1, 0], 8) @ R([0, 0, 1], -1.2) @ R([1, 0, 0], 2.0),
 'shoulder01.L': tour([0, 0, 1], 0), 'upperarm01.L': tour([0, 0, 1], 3), 'upperarm01.R': lambda c, Rp: R([0, 0, 1], -5) @ R([1, 0, 0], 4),
 'lowerarm01.L': lambda c, Rp: R([1, 0, 0], -9) @ R([0, 0, 1], -5), 'lowerarm01.R': lambda c, Rp: R([1, 0, 0], -4) @ R([0, 0, 1], 5)}
for c in 'LR':
    kn = J('finger5-1.' + c) - J('finger2-1.' + c); kn /= np.linalg.norm(kn); sg = 1 if c == 'L' else -1
    for f in (2, 3, 4, 5):
        for q, g in enumerate((12, 14, 10)): ordres[f'finger{f}-{q + 1}.{c}'] = loc(kn, sg * g * (.8 + .12 * f))
Tt = H.copy(); W = W / W.sum(1, keepdims=True); (Vp, Np), Hp, _ = poser(V1, H, H + np.array([0, .05, 0]), W, noms, par, ordres, symetrie=False, N=NS)
tr = Hp[iB['root']] - root; Vp += DEC
h0, h1 = Vp[:, 1].min(), Vp[:, 1].max(); K = 1.72 / (h1 - h0); Vp = (Vp - [0, h0, 0]) * K; Vp[:, 1] -= .86; Vp[:, [0, 2]] -= [(Vp[:, 0].min() + Vp[:, 0].max()) / 2 * .5, np.median(Vp[:, 2])]
Np /= np.linalg.norm(Np, axis=1, keepdims=True); print('hauteur', h1 - h0, 'échelle', K, 'boîte', Vp.min(0).round(3), Vp.max(0).round(3), 'pieds', [Vp[(np.sign(V[:, 0]) == s) & (V[:, 1] < .05), 1].min().round(4) for s in (-1, 1)])
# --- occlusion ambiante par sommet
I = RayMeshIntersector(trimesh.Trimesh(Vp, T, process=False)); rg = np.random.default_rng(4); NR = 96; i = np.arange(NR) + .5; ph = np.arccos(1 - 2 * i / NR); th = np.pi * (1 + 5 ** .5) * i; DR = np.c_[np.cos(th) * np.sin(ph), np.cos(ph), np.sin(th) * np.sin(ph)]; oc = np.zeros(n); no = np.zeros(n)
for q in DR:
    s = Np @ q; ok = np.where(s > .02)[0]; poids = s[ok] * (.65 + .35 * max(0, q[1] + .3)); p, ir, it = I.intersects_location(Vp[ok] + Np[ok] * 4e-4, np.repeat(q[None], len(ok), 0), multiple_hits=False); dist = np.full(len(ok), 9.); dist[ir] = np.linalg.norm(p - Vp[ok][ir], axis=1); oc[ok] += poids * (1 - np.clip(1 - dist / .45, 0, 1) ** 1.5); no[ok] += poids
ao = oc / np.maximum(no, 1e-9); ao = .5 * ao + .5 * (S @ ao)
# --- attributs par sommet : u normalisé en surface cumulée, w le long de la largeur
Uv = np.zeros((n, D.shape[1])); Uv[:, :NM] = X @ UU; Wv = np.zeros((n, D.shape[1])); Wv[:, :NM] = X @ d['WW'][ref]
aire = np.zeros(n); at = np.linalg.norm(np.cross(Vp[T[:, 1]] - Vp[T[:, 0]], Vp[T[:, 2]] - Vp[T[:, 0]]), axis=1) / 6
for c in range(3): np.add.at(aire, T[:, c], at)
Z = [ZONES.index(m[1]) for m in M] + [0] + [20 if k in ('masque', 'crane', 'crete', 'main', 'pied') else 0 for k in fo]
for m in range(NM):
    k = labx == m
    if not k.any(): continue
    q = np.sort(Uv[k, m]); a = np.cumsum(aire[k][np.argsort(Uv[k, m])]); a = a / a[-1]; g = np.linspace(q[0], q[-1], 64); r = .35 * (g - g[0]) / (g[-1] - g[0]) + .65 * np.interp(g, q, a); u = np.interp(Uv[:, m], g, r); a0, a1 = M[m][4].get('u', (0, 1)); Uv[:, m] = a0 + (a1 - a0) * u
VG, NG, AG, UG, WG = Vp, Np, ao, Uv, Wv
cl = np.stack([tris[:, :3].ravel(), tris[:, 3:6].ravel(), np.repeat(tris[:, 6], 3), np.repeat(tris[:, 7], 3)], 1); uq, inv = np.unique(cl, axis=0, return_inverse=True); F = inv.reshape(-1, 3)
v = dict(pos=VG[uq[:, 0]], nor=NG[uq[:, 0]], ao=AG[uq[:, 0]], uv=UV[uq[:, 1]], lab=uq[:, 2], cote=uq[:, 3], u=UG[uq[:, 0], uq[:, 2]], w=WG[uq[:, 0], uq[:, 2]], zone=np.array(Z)[uq[:, 2]], rayon=np.r_[Rm * 1000, [9.] + [16.] * len(fo)][uq[:, 2]])
# tangentes selon les uv
p, t = v['pos'], v['uv']; e1, e2 = p[F[:, 1]] - p[F[:, 0]], p[F[:, 2]] - p[F[:, 0]]; d1, d2 = t[F[:, 1]] - t[F[:, 0]], t[F[:, 2]] - t[F[:, 0]]; det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]; ok = np.abs(det) > 1e-14
tg = np.where(ok[:, None], (e1 * d2[:, 1:] - e2 * d1[:, 1:]) * np.sign(det)[:, None], 0); ta = np.zeros_like(p)
for c in range(3): np.add.at(ta, F[:, c], tg)
sd = np.zeros(len(p)); [np.add.at(sd, F[:, c], det) for c in range(3)]
ta -= v['nor'] * (ta * v['nor']).sum(1, keepdims=True); l = np.linalg.norm(ta, axis=1, keepdims=True); alt = np.cross(v['nor'], [0, 0, 1.]); ta = np.where(l > 1e-12, ta / np.maximum(l, 1e-12), alt / np.maximum(np.linalg.norm(alt, axis=1, keepdims=True), 1e-9))
TP, SP = tangentes(Vp, Np); ta = np.zeros_like(p); ta[inv.ravel()] = TP; sd = np.zeros(len(p)); sd[inv.ravel()] = SP
np.savez(P + '.brutmesh.npz', F=F, geo=uq[:, 0], tan=ta, sens=np.where(sd >= 0, 1, -1), **v); np.savez(P + '.pose.npz', V=Vp, T=T, h=h)
print('découpé', len(F), 'triangles', len(p), 'sommets')
