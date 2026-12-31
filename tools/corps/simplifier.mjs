// Étape 6. Simplification guidée par l'erreur et l'écart de normale; les frontières des muscles sont conservées des deux côtés.
// Usage : node simplifier.mjs brut.bin sortie.bin trianglesPleins trianglesLegers      (npm i meshoptimizer)
import { MeshoptSimplifier as S, MeshoptEncoder as E } from 'meshoptimizer'; import fs from 'node:fs';
await S.ready; await E.ready; const [, , ent, sor, n0, n1] = process.argv, b = fs.readFileSync(ent), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [nv, ni] = new Uint32Array(ab, 0, 2);
const pos = new Float32Array(ab, 8, nv * 3), att = new Float32Array(ab, 8 + nv * 12, nv * 4), idx = new Uint32Array(ab, 8 + nv * 28, ni);
const go = (ix, n, w) => { let r = ix, e = 0; for (const err of [0.002, 0.004, 0.008, 0.02, 0.05]) { [r, e] = S.simplifyWithAttributes(ix, pos, 3, att, 4, w, null, n * 3, err, []); if (r.length <= n * 3 * 1.02) break; } console.log('triangles', r.length / 3, 'erreur relative', e.toFixed(5)); return r; };
const a = go(idx, +n0, [0.35, 0.35, 0.35, 0.15]), c = go(a, +n1, [0.12, 0.12, 0.12, 0.05]);
const [remap, u] = E.reorderMesh(a.slice(), true, false); // ordre de cache du GPU
const A = a.map((i) => remap[i]), C = c.map((i) => remap[i]), inv = new Uint32Array(u); remap.forEach((x, i) => { if (x !== 0xffffffff) inv[x] = i; });
const ordre = (t) => { const [q] = E.reorderMesh(t.slice(), true, false); return t; };
fs.writeFileSync(sor, Buffer.concat([new Uint32Array([u, A.length, C.length]), inv, new Uint32Array(A), new Uint32Array(C)].map((x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength)))); console.log('sommets', u);
