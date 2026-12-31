"""Étape 1. Corps de base : maillage et cibles MakeHuman (CC0), bras abaissés, orifices refermés, visage simplifié.
Sortie : base.npz  (V sommets, F quads, UV, FUV, axes des membres)   Usage : base.py DOSSIER_MPFB_DATA SORTIE"""
import sys, gzip, json, numpy as np, scipy.sparse as sp, scipy.sparse.linalg as sl
D, OUT = sys.argv[1], sys.argv[2]
v, vt, F, FT, g = [], [], [], [], None
for l in open(D + '/3dobjs/base.obj'):
    a = l.split()
    if not a: continue
    if a[0] == 'v': v.append([float(x) for x in a[1:4]])
    elif a[0] == 'vt': vt.append([float(x) for x in a[1:3]])
    elif a[0] == 'g': g = a[1]
    elif a[0] == 'f' and g == 'body': q = [x.split('/') for x in a[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q])
V = np.array(v); UV = np.array(vt); F = np.array(F); FT = np.array(FT); NB = 13380
def cible(nom, k):
    if not k: return
    for l in gzip.open(f'{D}/targets/{nom}.target.gz', 'rt'):
        if l[0] in '#\n': continue
        a = l.split(); V[int(a[0])] += k * np.array([float(a[1]), float(a[2]), float(a[3])])
M = 'macrodetails/'
for r in ('african', 'asian', 'caucasian'): cible(f'{M}{r}-male-young', 1 / 3)
MU = .80  # 0 moyen, 1 musculature maximale
for n, k in (('averagemuscle', 1 - MU), ('maxmuscle', MU)):
    cible(f'{M}universal-male-young-{n}-averageweight', k)
    cible(f'{M}proportions/male-young-{n}-averageweight-idealproportions', k * .9)
REG = [('head/head-scale-horiz-decr', .25), ('neck/neck-scale-horiz-incr', .25), ('chin/chin-jaw-drop-decr', .15),
       ('hip/hip-scale-horiz-decr', .15), ('buttocks/buttocks-volume-decr', .1), ('stomach/stomach-tone-incr', .6)]
for c, k in REG:
    try: cible(c, k)
    except FileNotFoundError as e: print('absente', c)
V /= 10
mir = np.zeros(len(V), int)
for l in open(D + '/mesh_metadata/hm08.mirror'):
    a = l.split()
    if len(a) >= 2 and int(a[0]) < len(V): mir[int(a[0])] = int(a[1])
S = np.array([-1, 1, 1.]); V = (V + V[mir] * S) / 2
# --- squelette
rig = json.load(open(D + '/rigs/standard/rig.default.json')); W = json.load(open(D + '/rigs/standard/weights.default.json'))['weights']
grp = json.load(open(D + '/mesh_metadata/basemesh_vertex_groups.json'))
rig = rig.get('bones', rig)
def pt(e):
    s = e['strategy']
    if s == 'CUBE': a, b = grp[e['cube_name']][0]; return V[a:b + 1].mean(0)
    if s == 'MEAN': return V[e['vertex_indices']].mean(0)
    if s == 'VERTEX': return V[e['vertex_index']]
    raise ValueError(s)
bones = {k: dict(p=b['parent'], h=pt(b['head']), t=pt(b['tail'])) for k, b in rig.items()}
noms = list(bones); wm = np.zeros((NB, len(noms)))
for i, k in enumerate(noms):
    for a, w in W.get(k, []):
        if a < NB: wm[a, i] = w
wm /= np.maximum(wm.sum(1, keepdims=True), 1e-9)
np.savez(OUT + '.rig.npz', noms=noms, parents=[bones[k]['p'] or '' for k in noms], h=[bones[k]['h'] for k in noms], t=[bones[k]['t'] for k in noms], w=wm.astype('f4'))
V = V[:NB]; mir = mir[:NB]
np.savez(OUT + '.brut.npz', V=V, F=F, UV=UV, FT=FT, mir=mir)
print('hauteur', np.ptp(V[:, 1]), 'sol', V[:, 1].min(), len(F), {k: np.round(bones[k]['h'], 3).tolist() for k in ('upperarm01.L', 'lowerarm01.L', 'wrist.L', 'upperleg01.L', 'lowerleg01.L', 'foot.L', 'head', 'neck01')})
