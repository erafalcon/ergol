"""Étape 2b. Dépliage : moitié droite du corps seulement (l'autre moitié est en miroir), îlots MakeHuman remis à l'échelle et rangés par Blender.
Usage : uv.py PREFIXE -> PREFIXE.uv.npz (UV, FT pour tout le corps)"""
import sys, numpy as np, bpy
P = sys.argv[1]; d = np.load(P + '.ref.npz'); V, F, UV, FT, mir = d['V'], d['F'], d['UV'], d['FT'], d['mir']
c = V[F].mean(1)[:, 0]; g = np.where(c > 0)[0]
bpy.ops.wm.read_factory_settings(use_empty=True)
me = bpy.data.meshes.new('m'); me.from_pydata(V.tolist(), [], F[g].tolist()); me.update(); l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', UV[FT[g]].reshape(-1).astype('f4'))
ob = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
# coutures = bords d'îlots actuels, puis dépliage à étirement minimal
bpy.ops.uv.seams_from_islands(); bpy.ops.object.mode_set(mode='OBJECT')
ctr = V[F[g]].mean(1); lot = np.where(ctr[:, 1] < .84 + .55 * ctr[:, 0], 1, 0); lot[(ctr[:, 0] > .175 + .25 * np.maximum(0, 1.30 - ctr[:, 1])) & (ctr[:, 1] > .70)] = 2; lot[(lot == 1) & (ctr[:, 1] < .50)] = 3; lot[(lot == 0) & (ctr[:, 1] > 1.37) & (ctr[:, 2] < .0)] = 4
ar = {}
for i, f in enumerate(F[g].tolist()):
    for k in range(4): ar.setdefault(tuple(sorted((f[k], f[(k + 1) % 4]))), []).append(i)
co = np.zeros(len(me.edges), bool); me.edges.foreach_get('use_seam', co)
for i, e in enumerate(me.edges):
    q = ar.get(tuple(sorted(e.vertices)), []); co[i] |= len(q) == 2 and lot[q[0]] != lot[q[1]]
me.edges.foreach_set('use_seam', co); me.update(); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='MINIMUM_STRETCH', iterations=40, margin=0.004)
bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT'); a = np.zeros(len(g) * 8, 'f4'); me.uv_layers[0].data.foreach_get('uv', a); a = a.reshape(-1, 4, 2)
pa = list(range(len(g)))  # îlots : faces reliées par une arête de mêmes uv
def rac(x):
    while pa[x] != x: pa[x] = pa[pa[x]]; x = pa[x]
    return x
vu = {}
for i, f in enumerate(F[g].tolist()):
    for k in range(4):
        z = sorted((f[j], round(float(a[i, j, 0]), 5), round(float(a[i, j, 1]), 5)) for j in (k, (k + 1) % 4)); z = tuple(z)
        if z in vu: pa[rac(i)] = rac(vu[z])
        else: vu[z] = i
il = np.array([rac(i) for i in range(len(g))]); print('îlots', len(set(il)))
for r in set(il):
    k = il == r
    if ctr[k, 1].mean() > 1.58 and k.sum() > 300: a[k] *= 1.35  # le visage reçoit plus de texels
me.uv_layers[0].data.foreach_set('uv', a.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=0.006, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
a = np.zeros(len(g) * 8, 'f4'); me.uv_layers[0].data.foreach_get('uv', a); a = a.reshape(-1, 4, 2)
# partage de la moitié gauche : chaque face reçoit l'uv de sa face miroir
clef = {tuple(sorted(f)): i for i, f in enumerate(F[g].tolist())}; full = np.zeros((len(F), 4, 2)); 
for i, f in enumerate(F):
    if c[i] > 0: j = clef[tuple(sorted(f.tolist()))]; full[i] = a[j]
    else:
        m = mir[f]; j = clef[tuple(sorted(m.tolist()))]; o = F[g][j].tolist(); full[i] = [a[j][o.index(q)] for q in m]
u, inv = np.unique(np.round(full.reshape(-1, 2), 6), axis=0, return_inverse=True); np.savez(P + '.uv.npz', UV=u, FT=inv.reshape(-1, 4))
p = V[F[g]]; A3 = np.linalg.norm(np.cross(p[:, 2] - p[:, 0], p[:, 3] - p[:, 1]), axis=1) / 2; q = a; A2 = np.abs((q[:, 2, 0] - q[:, 0, 0]) * (q[:, 3, 1] - q[:, 1, 1]) - (q[:, 2, 1] - q[:, 0, 1]) * (q[:, 3, 0] - q[:, 1, 0])) / 2
s = np.sqrt(A2 / A3); HX = np.zeros((1024, 1024), int)
import trimesh
from trimesh.ray.ray_pyembree import RayMeshIntersector
qq = np.arange(len(q) * 4).reshape(-1, 4); I = RayMeshIntersector(trimesh.Trimesh(np.c_[q.reshape(-1, 2), np.zeros(len(q) * 4)], np.concatenate([qq[:, :3], qq[:, [0, 2, 3]]]), process=False)); gx = (np.arange(1024) + .4967) / 1024; XX, YY = np.meshgrid(gx, gx); _, ir = I.intersects_id(np.c_[XX.ravel(), YY.ravel(), np.ones(1 << 20)], np.tile([0, 0, -1.], (1 << 20, 1)), multiple_hits=True); print('texels superposés', (np.bincount(ir, minlength=1 << 20) > 1).sum(), 'sur', len(set(ir)))
print('occupation', A2.sum(), 'texels/mm en 2048', np.percentile(s, [2, 25, 50, 75, 98]) * 2.048)
from PIL import Image, ImageDraw
im = Image.new('RGB', (1000, 1000)); dr = ImageDraw.Draw(im)
for k, t in enumerate(q): dr.polygon([(x * 1000, 1000 - y * 1000) for x, y in t], fill=tuple(int(80 + 170 * abs(n)) for n in (np.cross(p[k, 2] - p[k, 0], p[k, 3] - p[k, 1]) / max(1e-9, 2 * A3[k]))), outline=(0, 0, 0))
im.save(P + '.uv.png')
