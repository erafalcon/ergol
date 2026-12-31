// Faux Google Drive, en mémoire : assez fidèle pour l'app, jamais une preuve que le vrai Google répond pareil. Sert aux tests node et au parcours dans le navigateur.
// Il suit aussi ce qui a déjà trompé l'app : plusieurs comptes, liste en retard, empreinte absente, pages, corbeille, réponse perdue.
import { createHash } from 'node:crypto';
export const PORTEE = 'https://www.googleapis.com/auth/drive.file', JETON = 'jeton-secret-fictif', MOI = 'personne@exemple.test', AUTRE = 'conjoint@exemple.test';
export const jetonDe = (compte = MOI) => `${JETON}-${Buffer.from(compte).toString('hex')}`;
const sha = (b) => createHash('sha256').update(b).digest('hex'), raison = (r) => ({ error: { code: 403, message: 'texte interne de Google', errors: [{ reason: r }] } }), dossierDe = (x) => x.mimeType?.includes('folder');
export class FauxDrive {
  constructor() { this.comptes = {}; this.n = 0; this.journal = []; this.pannes = []; this.sessions = new Map(); this.empreinte = true; this.retard = false; this.page = 100; this.muet = false; this.horloge = () => Date.now(); }
  de(c = MOI) { return (this.comptes[c] ??= new Map()); }
  get f() { return this.de(MOI); }
  // pannes : une par appel, dans l'ordre. { si: expression, code, raison, coupe, apres } — apres : Drive a bien écrit, mais la réponse se perd. abime : trois octets perdus. altere : un octet changé, même taille.
  panne(...l) { this.pannes.push(...l); return this; }
  fichiers(t = 'copie', c = MOI) { return [...this.de(c).values()].filter((x) => x.appProperties?.ergol === t); }
  date() { return new Date(this.horloge() + (++this.n % 900)).toISOString(); }
  poser(o, F = this.f) { const id = o.id || `id${++this.n}`, c = Buffer.from(o.contenu ?? ''); F.set(id, { trashed: false, modifiedTime: this.date(), cache: this.retard, ...o, id, contenu: c }); return F.get(id); }
  jeter(id) { const f = this.f.get(id); f.trashed = true; for (const x of this.f.values()) if (x.parents?.includes(id)) x.trashed = true; }
  indexer() { this.retard = false; for (const F of Object.values(this.comptes)) for (const f of F.values()) f.cache = false; }
  fiche(x) { return { id: x.id, name: x.name, ...(dossierDe(x) ? {} : { size: String(x.contenu.length), ...(this.empreinte ? { sha256Checksum: sha(x.contenu) } : {}) }), trashed: x.trashed, modifiedTime: x.modifiedTime, appProperties: x.appProperties }; }
  // Rend { code, corps, entetes } ou lève « coupe » comme une connexion perdue.
  repondre(methode, adresse, entetes, corps) {
    const u = new URL(adresse), nom = `${methode} ${u.pathname}${u.searchParams.get('uploadType') ? ` ${u.searchParams.get('uploadType')}` : ''}${u.searchParams.get('alt') ? ' media' : ''}`; this.journal.push(nom); if (methode === 'DELETE' || /"trashed"/.test(String(corps).slice(0, 400))) this.supprime = true;
    const i = this.pannes.findIndex((p) => !p.si || p.si.test(nom)), p = i >= 0 ? this.pannes.splice(i, 1)[0] : null; if (p?.faire) p.faire(this); if (p?.coupe && !p.apres) throw new Error('coupe');
    if (p?.code) return { code: p.code, corps: JSON.stringify(p.raison ? raison(p.raison) : { error: { code: p.code, message: 'texte interne de Google' } }) };
    const [, h] = String(entetes.authorization || entetes.Authorization || '').match(new RegExp(`^Bearer ${JETON}-([0-9a-f]+)$`)) || []; if (!h) return { code: 401, corps: '{"error":{"code":401}}' };
    const r = this.traiter(methode, u, corps, p, Buffer.from(h, 'hex').toString()); if (p?.coupe) throw new Error('coupe'); return r?.code ? r : { code: 200, corps: JSON.stringify(r) };
  }
  traiter(m, u, corps, p, compte) {
    const F = this.de(compte), q = u.searchParams, id = u.pathname.split('/files/')[1]; if (u.pathname.endsWith('/about')) return this.muet ? { user: {} } : { user: { emailAddress: compte } };
    if (u.pathname.startsWith('/upload/')) {
      if (id && m !== 'PUT' && !F.has(id)) return { code: 404, corps: '{}' };
      if (m !== 'PUT' && q.get('uploadType') === 'resumable') { const k = `s${++this.n}`; this.sessions.set(k, { id, meta: JSON.parse(corps) }); return { code: 200, corps: '', entetes: { Location: this.lieu || `https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&upload_id=${k}` } }; }
      let meta, c, cible = id; if (m === 'PUT') { const s = this.sessions.get(q.get('upload_id')); ({ meta, id: cible } = s); c = Buffer.from(corps); } else { const t = Buffer.from(corps); if (t.length > 5.25e6) return { code: 413, corps: '{}' }; const l = t.subarray(0, t.indexOf('\r\n')).toString(), P = []; let a = t.indexOf(l); while (a >= 0) { const b = t.indexOf(l, a + l.length); if (b < 0) break; const x = t.subarray(a + l.length + 2, b - 2); P.push(x.subarray(x.indexOf('\r\n\r\n') + 4)); a = b; } meta = JSON.parse(P[0].toString()); c = P[1]; }
      c = Buffer.from(c); if (p?.abime) c = c.subarray(0, c.length - 3); if (p?.altere) c[c.length >> 1] ^= 1; const rendre = (f) => { const r = this.fiche(f); if (this.sansTaille) delete r.size; return r; };
      if (cible) { const f = F.get(cible); Object.assign(f, meta, { contenu: c, modifiedTime: this.date() }); return rendre(f); }
      if (meta.parents?.some((d) => !F.has(d))) return { code: 404, corps: '{}' }; return rendre(this.poser({ ...meta, contenu: c, trashed: !!meta.parents?.some((d) => F.get(d).trashed) }, F));
    }
    if (m === 'POST') return this.fiche(this.poser(JSON.parse(corps), F));
    if (id) { const f = F.get(id); if (!f) return { code: 404, corps: '{}' }; return q.get('alt') === 'media' ? { code: 200, corps: f.contenu } : this.fiche(f); }
    const props = [...q.get('q').matchAll(/key='(\w+)' and value='([\w-]+)'/g)], L = [...F.values()].filter((f) => !f.cache && (!/trashed=false/.test(q.get('q')) || !f.trashed) && props.every(([, k, v]) => f.appProperties?.[k] === v)).sort((a, b) => (a.modifiedTime < b.modifiedTime ? 1 : -1)), o = +(q.get('pageToken') || 0), z = Math.min(this.page, +q.get('pageSize') || 100);
    return { files: L.slice(o, o + z).map((f) => this.fiche(f)), ...(L.length > o + z ? { nextPageToken: String(o + z) } : {}) };
  }
}
