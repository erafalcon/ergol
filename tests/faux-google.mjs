// Faux Google Drive, en mémoire : assez fidèle pour l'app, jamais une preuve que le vrai Google répond pareil. Sert aux tests node et au parcours dans le navigateur.
import { createHash } from 'node:crypto';
export const PORTEE = 'https://www.googleapis.com/auth/drive.file', JETON = 'jeton-secret-fictif';
const sha = (b) => createHash('sha256').update(b).digest('hex'), raison = (r) => ({ error: { code: 403, message: 'texte interne de Google', errors: [{ reason: r }] } });
export class FauxDrive {
  constructor() { this.f = new Map(); this.n = 0; this.journal = []; this.pannes = []; this.jetons = new Set([JETON]); this.courriel = 'personne@exemple.test'; this.sessions = new Map(); }
  // pannes : une par appel, dans l'ordre. { si: expression, code, raison, coupe, apres } — apres : Drive a bien écrit, mais la réponse se perd. abime : contenu changé en route.
  panne(...l) { this.pannes.push(...l); return this; }
  fichiers(t = 'copie') { return [...this.f.values()].filter((x) => x.appProperties?.ergol === t); }
  poser(o) { const id = o.id || `id${++this.n}`, c = Buffer.from(o.contenu ?? ''); this.f.set(id, { trashed: false, modifiedTime: new Date(Date.UTC(2026, 0, 5, 12, 0, this.n)).toISOString(), ...o, id, contenu: c }); return this.f.get(id); }
  jeter(id) { const f = this.f.get(id); f.trashed = true; for (const x of this.f.values()) if (x.parents?.includes(id)) x.trashed = true; }
  fiche(x) { return { id: x.id, name: x.name, size: x.mimeType?.includes('folder') ? undefined : String(x.contenu.length), sha256Checksum: sha(x.contenu), trashed: x.trashed, modifiedTime: x.modifiedTime, appProperties: x.appProperties }; }
  // Rend { code, corps, entetes } ou lève « coupe » comme une connexion perdue.
  repondre(methode, adresse, entetes, corps) {
    const u = new URL(adresse), nom = `${methode} ${u.pathname}${u.searchParams.get('uploadType') ? ` ${u.searchParams.get('uploadType')}` : ''}`; this.journal.push(nom); if (methode === 'DELETE') this.supprime = true;
    const i = this.pannes.findIndex((p) => !p.si || p.si.test(nom)), p = i >= 0 ? this.pannes.splice(i, 1)[0] : null; if (p?.faire) p.faire(this); if (p?.coupe && !p.apres) throw new Error('coupe');
    if (p?.code) return { code: p.code, corps: JSON.stringify(p.raison ? raison(p.raison) : { error: { code: p.code, message: 'texte interne de Google' } }) };
    if (!this.jetons.has(String(entetes.authorization || entetes.Authorization || '').replace('Bearer ', ''))) return { code: 401, corps: '{"error":{"code":401}}' };
    const r = this.traiter(methode, u, corps, p); if (p?.coupe) throw new Error('coupe'); return typeof r === 'string' || r?.code ? r : { code: 200, corps: JSON.stringify(r) };
  }
  traiter(m, u, corps, p) {
    const q = u.searchParams, id = u.pathname.split('/files/')[1]; if (u.pathname.endsWith('/about')) return { user: { emailAddress: this.courriel } };
    if (u.pathname.startsWith('/upload/')) {
      if (id && m !== 'PUT' && !this.f.has(id)) return { code: 404, corps: '{}' };
      if (q.get('uploadType') === 'resumable') { const k = `s${++this.n}`; this.sessions.set(k, { id, meta: JSON.parse(corps) }); return { code: 200, corps: '', entetes: { Location: `https://www.googleapis.com/upload/drive/v3/files?upload_id=${k}` } }; }
      let meta, c, cible = id; if (m === 'PUT') { const s = this.sessions.get(q.get('upload_id')); ({ meta, id: cible } = s); c = Buffer.from(corps); } else { const t = Buffer.from(corps), l = t.subarray(0, t.indexOf('\r\n')).toString(), P = []; let a = t.indexOf(l); while (a >= 0) { const b = t.indexOf(l, a + l.length); if (b < 0) break; const x = t.subarray(a + l.length + 2, b - 2); P.push(x.subarray(x.indexOf('\r\n\r\n') + 4)); a = b; } meta = JSON.parse(P[0].toString()); c = P[1]; }
      if (p?.abime) c = c.subarray(0, c.length - 3); if (cible) { const f = this.f.get(cible); Object.assign(f, meta, { contenu: Buffer.from(c), modifiedTime: new Date(Date.UTC(2026, 0, 6, 12, 0, ++this.n)).toISOString() }); return this.fiche(f); }
      if (meta.parents?.some((d) => !this.f.has(d) || this.f.get(d).trashed)) return { code: 404, corps: '{}' }; return this.fiche(this.poser({ ...meta, contenu: c }));
    }
    if (m === 'POST') return this.fiche(this.poser(JSON.parse(corps)));
    if (id) { const f = this.f.get(id); if (!f) return { code: 404, corps: '{}' }; return q.get('alt') === 'media' ? { code: 200, corps: f.contenu.toString() } : this.fiche(f); }
    const props = [...q.get('q').matchAll(/key='(\w+)' and value='([\w-]+)'/g)]; return { files: [...this.f.values()].filter((f) => !f.trashed && props.every(([, k, v]) => f.appProperties?.[k] === v)).sort((a, b) => (a.modifiedTime < b.modifiedTime ? 1 : -1)).map((f) => this.fiche(f)) };
  }
}
