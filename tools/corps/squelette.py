"""Squelette MakeHuman : rotations par os et peau linéaire."""
import numpy as np
def rotv(a, t): a = np.asarray(a, float); a = a / np.linalg.norm(a); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def vers(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return np.eye(3) if s < 1e-9 else rotv(c, np.arctan2(s, a @ b))
MM = np.diag([-1., 1, 1])
def poser(V, H, T, W, noms, par, ordres, symetrie=True, N=None):
    """ordres : liste (os, fonction(direction actuelle, R parent) -> rotation globale à ajouter). Peau linéaire."""
    enf = {i: [j for j in range(len(noms)) if par[j] == noms[i]] for i in range(len(noms))}
    R = [np.eye(3)] * len(noms); t = [np.zeros(3)] * len(noms); O = {}
    for k, f in ordres.items():
        O[k] = f
        if symetrie and k.endswith('.L'): O[k[:-2] + '.R'] = ('miroir', k)
    def aller(i, Rp, tp):
        R0, t0 = Rp, tp; h = R0 @ H[i] + t0; k = noms[i]
        if k in O:
            f = O[k]
            Q = MM @ DR[f[1]] @ MM if isinstance(f, tuple) else f(R0 @ (T[i] - H[i]), R0)
            DR[k] = Q; R0 = Q @ R0; t0 = h - R0 @ H[i]
        R[i], t[i] = R0, t0
        for j in sorted(enf[i], key=lambda j: noms[j].endswith('.R')): aller(j, R0, t0)
    DR = {}
    for i in range(len(noms)):
        if par[i] == '': aller(i, np.eye(3), np.zeros(3))
    RR, tt = np.array(R), np.array(t); out = np.einsum('vb,bij,vj->vi', W, RR, V) + W @ tt
    if N is not None: out = (out, np.einsum('vb,bij,vj->vi', W, RR, N))
    return out, np.einsum('bij,bj->bi', RR, H) + tt, np.einsum('bij,bj->bi', RR, T) + tt
aim = lambda d, tw=0, ax=None: (lambda c, Rp: rotv(np.array(d, float), np.radians(tw)) @ vers(c, np.array(d, float)))
tour = lambda ax, g: (lambda c, Rp: rotv(np.array(ax, float), np.radians(g)))
loc = lambda ax, g: (lambda c, Rp: rotv(Rp @ np.array(ax, float), np.radians(g)))
