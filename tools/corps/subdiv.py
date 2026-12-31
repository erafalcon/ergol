"""Subdivision Catmull-Clark (positions, champs) et linéaire (uv), en opérateurs creux."""
import numpy as np, scipy.sparse as sp
def catmull(n, F):
    """Opérateur creux de subdivision Catmull-Clark et nouvelles faces."""
    m = len(F); e = np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2); es = np.sort(e, 1); U, inv, cnt = np.unique(es, axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); k = len(U); fi = np.repeat(np.arange(m), 4)
    FP = sp.csr_matrix((np.full(4 * m, .25), (fi, F.ravel())), (m, n)); EM = sp.csr_matrix((np.full(2 * k, .5), (np.repeat(np.arange(k), 2), U.ravel())), (k, n))
    EF = sp.csr_matrix((np.ones(4 * m), (inv, fi)), (k, m)); bord = cnt == 1; d = sp.diags(np.where(bord, 0, .25)); EP = sp.diags(np.where(bord, 1, .5)) @ EM + d @ EF @ FP * 1.0
    val = np.bincount(F.ravel(), minlength=n).astype(float); VF = sp.csr_matrix((np.ones(4 * m), (F.ravel(), fi)), (n, m)); VE = sp.csr_matrix((np.ones(2 * k), (U.ravel(), np.repeat(np.arange(k), 2))), (n, k)); ve = np.asarray(VE.sum(1)).ravel()
    vb = np.zeros(n, bool); vb[U[bord].ravel()] = True; iv = 1 / np.maximum(val, 1)
    VP = sp.diags(iv * iv) @ VF @ FP + sp.diags(2 * iv / np.maximum(ve, 1)) @ VE @ EM + sp.diags(np.where(val > 0, (val - 3) * iv, 1))
    eb = sp.diags(bord.astype(float)); VB = sp.diags(np.full(n, .75)) + .125 * (VE @ eb @ sp.csr_matrix((np.ones(2 * k), (np.repeat(np.arange(k), 2), U.ravel())), (k, n)) - 2 * sp.eye(n)) + .0 * sp.eye(n)
    VP = sp.diags((~vb).astype(float)) @ VP + sp.diags(vb.astype(float)) @ VB
    O = sp.vstack([VP, EP, FP]).tocsr(); E = inv.reshape(m, 4) + n; c = np.arange(m) + n + k
    return O, np.concatenate([np.stack([F[:, i], E[:, i], c, E[:, i - 1]], 1) for i in range(4)])
def lineaire(n, F):
    m = len(F); e = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1); U, inv = np.unique(e, axis=0, return_inverse=True); inv = inv.ravel(); k = len(U)
    O = sp.vstack([sp.eye(n), sp.csr_matrix((np.full(2 * k, .5), (np.repeat(np.arange(k), 2), U.ravel())), (k, n)), sp.csr_matrix((np.full(4 * m, .25), (np.repeat(np.arange(m), 4), F.ravel())), (m, n))]).tocsr()
    E = inv.reshape(m, 4) + n; c = np.arange(m) + n + k; return O, np.concatenate([np.stack([F[:, i], E[:, i], c, E[:, i - 1]], 1) for i in range(4)])
