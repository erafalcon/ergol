"""Étape 7. Simplifie, quantifie, compresse et range tout dans un seul fichier corps.bin.
Usage : emballer.py PREFIXE DOSSIER_TEX sortie.bin [plein] [léger]   (variable NODE_DIR : dossier où meshoptimizer est installé)"""
import sys, os, json, gzip, subprocess, shutil, numpy as np
P, TEX, OUT = sys.argv[1:4]; n0, n1 = (sys.argv[4:6] + ['58000', '14000'])[:2] if len(sys.argv) > 5 else ('58000', '14000')
d = np.load(P + '.brutmesh.npz'); F = d['F']; g = d['geo']; nv = len(d['pos']); tete = (d['pos'][:, 1] > .66) & (np.abs(d['pos'][:, 0]) < .13); att = np.c_[d['nor'] * np.where(tete, 3., 1.)[:, None], d['ao']].astype('f4')
pw = d['pos'].copy(); w = np.clip((pw[:, 1] - .60) / .10, 0, 1)[:, None] * (np.abs(pw[:, :1]) < .14); pw += w * w * (3 - 2 * w) * 1.3 * (pw - [0, .62, 0])  # la tête garde plus de triangles
w = np.clip((np.abs(pw[:, 0]) - .20) / .05, 0, 1) * np.clip((.10 - pw[:, 1]) / .08, 0, 1) * (pw[:, 1] > -.25); pw += (w * .7)[:, None] * (pw - [0, .05, 0]) * [0, 1, 1] + (w * .7 * (np.abs(pw[:, 0]) - .25) * np.sign(pw[:, 0]))[:, None] * [1, 0, 0]
open(P + '.ent.bin', 'wb').write(np.array([nv, F.size], 'u4').tobytes() + pw.astype('f4').tobytes() + att.tobytes() + F.astype('u4').tobytes())
nd = os.environ.get('NODE_DIR', '.'); shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'simplifier.mjs'), nd + '/_s.mjs'); print(subprocess.run(['node', nd + '/_s.mjs', P + '.ent.bin', P + '.sor.bin', n0, n1], check=True, capture_output=True, text=True).stdout)
r = np.fromfile(P + '.sor.bin', 'u4'); n, a, c = r[:3]; inv = r[3:3 + n]; A = r[3 + n:3 + n + a]; C = r[3 + n + a:]; assert n < 65536, n
q = lambda x, m: np.clip(np.round(x * m), -m, m).astype('i2'); p = np.round(d['pos'][inv] * 30000).astype('i2'); no = q(d['nor'][inv], 127).astype('i1'); ta = q(d['tan'][inv], 127).astype('i1')
uv = np.round(np.clip(d['uv'][inv], 0, 1) * 65535).astype('u2'); u8 = lambda x: np.clip(np.round(x * 255), 0, 255).astype('u1')
plaque = np.clip(np.round(d['rayon'][inv] * 8), 1, 255).astype('u1')  # demi-largeur du muscle, en huitièmes de mm
def dl(x):  # delta par composante, octets séparés : se compresse bien
    x = np.asarray(x); t = x.dtype; e = np.diff(x.astype('i8'), prepend=0).astype(t if t.kind == 'u' else 'u' + str(t.itemsize)); b = e.view('u1').reshape(len(e), -1); 
    if t.itemsize == 2: v = e.astype('i2' if False else 'u2').view('i2'); e = ((v.astype('i4') << 1) ^ (v.astype('i4') >> 15)).astype('u2'); b = e.view('u1').reshape(-1, 2)
    else: v = e.view('i1'); b = ((v.astype('i4') << 1) ^ (v.astype('i4') >> 7)).astype('u1').reshape(-1, 1)
    return b.T.tobytes()
flux = b''.join([dl(p[:, k]) for k in range(3)] + [dl(no[:, k]) for k in range(3)] + [dl(ta[:, k]) for k in range(3)] + [dl(uv[:, k]) for k in range(2)] + [dl(d['zone'][inv].astype('u1')), dl(u8(d['ao'][inv])), dl(u8(d['u'][inv])), dl((d['sens'][inv] > 0).astype('u1')), dl(plaque), dl(A.astype('u2')), dl(C.astype('u2'))])
m = gzip.compress(flux, 9, mtime=0); blocs = [('maillage', m)] + [(k, open(f'{TEX}/{k}.webp', 'rb').read()) for k in ('nx', 'ny', 'bord', 'fibre')]
o = 0; t = []
for k, b in blocs: t.append([k, o, len(b)]); o += len(b)
h = json.dumps({'v': 3, 'nv': int(n), 'ni': int(a), 'nl': int(c), 'blocs': t}, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(OUT, 'wb').write(b'C3D1' + np.uint32(len(h)).tobytes() + h + b''.join(b for _, b in blocs)); print('maillage', len(m) // 1024, 'ko; total', os.path.getsize(OUT) / 1e6, 'Mo')
