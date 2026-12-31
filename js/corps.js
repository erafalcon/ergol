// Le corps : un être de métal sombre dont l'énergie s'allume sous la peau, muscle par muscle.
//   éteint   plaques sombres, jointures gravées
//   actif    bandes qui courent le long des fibres et pulsation
//   partiel  l'énergie remplit le muscle d'une attache à l'autre, front lumineux à la hauteur exacte de la dose
//   acquis   muscle plein : coeur chaud, fibres, bord net
//   complet  les 19 muscles sont pleins : tout le corps s'illumine. Tibias et cou à pleine force; tête, mains et pieds plus discrets (EC)
// Une seule passe pour le corps, une lueur au quart de la taille, aucune allocation par image. Voir NOTES.md.
import { ressort, chaque, calme, borne, inout } from './fx.js';
export const ZONES = ['neutre', 'pectoraux_haut', 'pectoraux_bas', 'deltoide_avant', 'deltoide_cote', 'deltoide_arriere', 'biceps', 'triceps', 'avant_bras', 'trapezes', 'milieu_dos', 'dorsaux', 'lombaires', 'abdos', 'obliques', 'fessiers', 'quadriceps', 'adducteurs', 'ischios', 'mollets', 'tete'];
const N = ZONES.length, FICHIER = 'data/corps.bin', SOL = -0.86;
export const COULEURS = { acquis: '#6cc4ff', actif: '#ff8a24', or: '#ffcf5a' };
const TETE = '#version 300 es\n';

/* ---------- Programmes ---------- */
const VS = `precision highp float;
layout(location=0) in vec3 p;layout(location=1) in vec4 n;layout(location=2) in vec3 g;layout(location=3) in vec2 uv;layout(location=4) in vec4 x;
uniform vec4 rot;uniform vec2 cadre;uniform vec3 vue;uniform vec4 choc;uniform float eveil,miroir;uniform float lum[${N}],act[${N}],onde[${N}],sel[${N}];
flat out vec4 et;flat out vec2 id;flat out float dis;out vec3 vn,vt,vb,vp;out vec4 vk;out vec2 vu;
vec3 tour(vec3 v){v=vec3(v.x*rot.x+v.z*rot.y,v.y,v.z*rot.x-v.x*rot.y);return vec3(v.x,v.y*rot.z-v.z*rot.w,v.y*rot.w+v.z*rot.z);}
void main(){int z=int(x.x+.5);dis=z==20?1.:0.;vec3 q=p/30000.,m=n.xyz,k=g;float y=q.y;if(miroir>.5){q.y=${(2 * SOL).toFixed(2)}-q.y;m.y=-m.y;k.y=-k.y;}
vec3 a=tour(q);vn=tour(normalize(m));vt=tour(normalize(k));vb=cross(vn,vt)*(n.w>0.?1.:-1.);if(miroir>.5)vb=-vb;
et=vec4(lum[z],act[z],onde[z],sel[z]);id=vec2(z==0||z==20?1.:0.,x.w/8.);
vec3 c=vec3(abs(q.x),y,q.z)-choc.xyz;float r=length(c)-choc.w;
float dc=length(vec3(q.x,y-.36,q.z*.6));vk=vec4(x.y/255.,x.z/255.,clamp((eveil*1.75-dc)*3.,0.,1.),r);
vu=uv;vp=vec3(a.xy,y);float w=1.-a.z*.17;gl_Position=vec4((a.xy-vue.xy)*vue.z*cadre,-a.z*.5*w,w);}`;
// Énergie : m = carte (bord, fibre) lue sous la surface, r = distance au bord en mm, face = regard de face.
const ENERGIE = `uniform vec3 cA,cF,cO;uniform float t,moy,dore;vec3 A;float DS,EC;
float allume(vec4 et,vec4 vk,vec2 id){return id.x>.5?moy+vk.z:max(et.x,abs(et.y))+step(0.,et.z)+vk.z*(1.-vk.z);}
float bande(float u,float t){float b=fract(u*4.5-t*.55);return smoothstep(0.,.22,b)*smoothstep(1.,.5,b);}
vec3 energie(float r,float f,float face,vec4 et,vec4 vk,vec2 id,out float plein){
float L=et.x,W=et.z,u=vk.y,q=r/id.y,coeur=smoothstep(.04,.62,q),vif=smoothstep(.34,1.04,q),lis=exp(-(r-1.35)*(r-1.35)*2.6);
float bord=u+(f-.5)*.045*(1.-abs(2.*L-1.));plein=L>.992?1.:L<.004?0.:smoothstep(L+.012,L-.012,bord);
float men=L>.004&&L<.992?exp(-abs(bord-L)*55.):0.;
vec3 bas=A*A*vec3(.8,.62,.58),chaud=mix(A,vec3(1.),.78);float flux=.5+.5*sin(u*15.-t*1.5+id.y*2.4+f*1.6);
float v=face*face,c3=vif*(.40+.75*f)*(.70+.30*flux);
vec3 e=plein*(bas*(.03+.30*coeur)*(.12+.88*v)+A*(coeur*.05*(.2+f)+c3*v*.52+lis*.55)+chaud*(c3*c3*v*v*(.22+1.15*c3)+lis*.16));
e+=men*(A*1.1+chaud*.9)*(.25+.75*coeur+lis);
e+=A*lis*.17*step(.004,L)*(1.-plein);
// actif : bandes qui avancent, contour qui respire
float pu=.5+.5*sin(t*2.6),b=bande(u+(f-.5)*.03,t);vec3 fh=mix(cF,vec3(1.,.93,.78),.62);
float ac=max(et.y,0.);e=mix(e,cF*dot(e,vec3(.12,.16,.10)),ac)+ac*(cF*vec3(.16,.13,.10)*coeur+cF*(b*coeur*(.45+.85*f)*(.65+.75*pu)*(.35+.65*v)+lis*(.55+.85*pu))+fh*b*b*c3*v*(.35+.65*pu));
// onde : filaments blancs qui devancent le front, traîne chaude
if(W>=0.){float d=u-W+(f-.5)*.13,fr=exp(-d*d*900.),tr=d<0.?exp(d*7.):exp(-d*60.);float fin=1.-smoothstep(1.05,1.45,W);e+=fin*(chaud*(fr*(.7+1.3*f)+tr*tr*.34*vif*(.3+.9*f))+A*(fr*.5+tr*.38*coeur*(.4+.7*f)+lis*(tr+.35)));}
// structure (tibias, cou, mains, tête) : jointures d'abord, puis tout le volume quand le corps est complet
if(id.x>.5){float ev=vk.z,lg=f*step(1.8,r);e=A*(moy*.05*(lis+lg*2.5))+ev*((1.-DS)*EC*(bas*(.06+.50*coeur)*(.14+.86*v)+A*(.07*v+vif*v*v*.40)+chaud*vif*c3*v*v*.5)+A*(lis*.42+lg*1.0)+chaud*lg*.55)+chaud*ev*(1.-ev)*1.6*(lis+lg+.25*coeur);}
else e+=chaud*vk.z*(1.-vk.z)*1.8*(lis+coeur*.35);
return e;}
// onde de choc : un anneau de lumière court sur les jointures de tout le corps
vec3 anneau(float r,float d,float f,float k){float a=exp(-d*d*480.)+.5*exp(-abs(d)*9.)*step(d,0.);return k*a*(A*(exp(-(r-1.35)*(r-1.35)*1.2)*2.3+.12+.30*f)+mix(A,vec3(1.),.7)*exp(-d*d*1900.)*(.25+.6*f));}`;
const FS = `precision highp float;precision highp int;
flat in vec4 et;flat in vec2 id;flat in float dis;in vec3 vn,vt,vb,vp;in vec4 vk;in vec2 vu;out vec4 o;
uniform sampler2D carte;uniform float balai,kchoc,relief,ech;
${ENERGIE}
// studio analytique : grande boîte à lumière en haut à gauche, deux bandeaux en contre-jour, horizon bleuté, sol noir
vec3 studio(vec3 r){float k=smoothstep(.60,.96,dot(r,vec3(-.46,.68,.57))),g=exp(-pow((r.x+.86+.10*r.z)*7.,2.))*smoothstep(-.8,.3,r.y),d=exp(-pow((r.x-.90)*7.5,2.))*smoothstep(-.8,.4,r.y),h=exp(-abs(r.y+.10)*6.);
return vec3(1.05,1.10,1.18)*k*k*2.1+vec3(.50,.78,1.12)*g*2.3+vec3(.62,.84,1.12)*d*3.0+vec3(.05,.085,.13)*h+vec3(.030,.044,.062)*smoothstep(-.4,1.,r.y);}
// or massif : plaques réfléchissantes sur un châssis qui reste sombre. Peu de lumière propre, beaucoup de reflets.
vec3 metal(vec3 env,float dif,float nv,float fr2,float occ,float f,float r){float l=dot(env,vec3(.30,.40,.30));vec3 F=mix(vec3(1.,.655,.205),vec3(1.,.90,.62),clamp(fr2+l*.42,0.,1.));return F*(l*1.12+dif*dif*.24+.028)*occ*(.86+.28*f)+vec3(1.,.93,.74)*l*l*.34*occ;}
void main(){float sc=vp.z-balai;
#ifdef BALAI
if(sc>.17)discard;
#endif
float zo=max(-et.y,0.),fy=mix(-1.,1.,dore),ds=dore>.999?1.:dore<.001?0.:smoothstep(-.02,.02,fy-vp.z),au=max(ds,zo);A=mix(cA,cO,au);DS=ds;EC=mix(1.,.42,max(dis,smoothstep(-.34,-.26,vp.z)*smoothstep(.54,.46,vp.z)));
vec4 m=texture(carte,vu);vec2 d=(m.xy*2.-1.)*relief;float ao=vk.x;vec3 n0=normalize(vn),V=normalize(vec3(-vp.xy*.16,1.));
vec3 n=normalize(vt*d.x+vb*d.y+n0*sqrt(max(.04,1.-dot(d,d))));
float nv=max(dot(n,V),0.),f0=max(dot(n0,V),0.),r=m.z*m.z*20.,cr=smoothstep(.0,1.5,r);
// métal satiné : réflexion large, réflexion nette plus faible, voile de Fresnel
vec3 R=reflect(-V,n);float fr=1.-nv,fr2=fr*fr;fr2*=fr2*fr;vec3 env=studio(R);
float occ=ao*(.30+.70*cr),dif=max(dot(n,vec3(-.42,.66,.62)),0.);
vec3 teinte=mix(vec3(.040,.052,.068),vec3(.050,.062,.078),id.x);
vec3 c=teinte*(.08+.60*dif)*occ+env*mix(vec3(.155,.180,.210),vec3(.9),fr2*.70)*occ*(.88+.24*(m.w-.5)*(1.-id.x));
c+=vec3(.16,.26,.38)*pow(fr,3.5)*ao*(.3+.7*smoothstep(-.5,.6,n.y));
// profondeur : l'énergie est lue sous la surface, décalée selon le regard
vec3 e=vec3(0.);float plein=0.;
if(allume(et,vk,id)>.003){vec2 pr=vec2(dot(V,vt),dot(V,vb))/max(f0,.35);vec4 b=texture(carte,vu-pr*.0021);float rb=mix(r,b.z*b.z*20.,.75);
e=energie(rb,b.w,f0,et,vk,id,plein)*cr;
if(au>0.){float pl=max(max(plein,zo)*(1.-id.x),vk.z*id.x)*au;c=mix(c,metal(env,dif,nv,fr2,occ,m.w,r)*mix(1.,EC,id.x),pl);e*=(1.-au*mix(plein*.86,.30,id.x))*(1.-.8*zo);plein*=1.-au;}}
if(dore>.001&&dore<.999)e+=vec3(1.,.93,.74)*exp(-abs(fy-vp.z)*90.)*(.5+cr);
if(kchoc>0.)e+=anneau(r,vk.w,m.w,kchoc)*ao;
c=c*(1.-.62*max(plein*(1.-id.x),vk.z*id.x*(1.-au)*.35))*(1.7-.7*ech)+e*(.45+.55*ao)*(.62+.38*nv)*ech;
c+=et.w*(vec3(.55,.66,.75)*(exp(-(r-1.3)*(r-1.3)*1.8)+pow(fr,2.5)*.8));
// scan : au-dessus du plan, seules les jointures existent; juste dessous, la matière se solidifie
float al=1.;
#ifdef BALAI
if(sc>-.30){float fil=exp(-(r-1.3)*(r-1.3)*1.6)+.35*m.w*id.x+pow(1.-f0,2.)*.5;if(sc>0.){al=1.-sc/.17;al*=al;c=cA*fil*1.5*al;al*=min(1.,fil);}else c+=(cA*(fil*1.3+.22)+.12)*exp(sc*16.);float l=exp(-abs(sc)*320.);c+=vec3(.75,.92,1.)*l*1.4;al=max(al,l);}
#endif
c*=.92;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=sqrt(clamp(c,0.,1.));c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;
o=vec4(c*step(.001,al),al);}`;
// Lueur et reflet : maillage léger, une seule lecture de texture.
const FL = `precision mediump float;precision highp int;
flat in highp vec4 et;flat in vec2 id;flat in highp float dis;in highp vec3 vn,vt,vb,vp;in highp vec4 vk;in highp vec2 vu;out vec4 o;
uniform sampler2D carte;uniform highp float balai,kchoc,miroir;
${ENERGIE.replace('uniform vec3 cA,cF,cO;uniform float t,moy,dore;', 'uniform highp vec3 cA,cF,cO;uniform highp float t,moy,dore;')}
void main(){highp float sc=vp.z-balai;if(sc>0.)discard;highp float zo=max(-et.y,0.),fy=mix(-1.,1.,dore),ds=dore>.999?1.:dore<.001?0.:smoothstep(-.02,.02,fy-vp.z),au=max(ds,zo);A=mix(cA,cO,au);DS=ds;EC=mix(1.,.42,max(dis,smoothstep(-.34,-.26,vp.z)*smoothstep(.54,.46,vp.z)));vec4 m=texture(carte,vu,1.);vec3 n=normalize(vn);float f0=max(n.z,0.),r=m.z*m.z*20.,p=0.;
vec3 e=vec3(0.);if(allume(et,vk,id)>.003){e=energie(r,m.w,f0,et,vk,id,p);e*=1.-au*.55;}if(kchoc>0.)e+=anneau(r,vk.w,m.w,kchoc);
if(miroir>.5){float a=vp.y-(${SOL.toFixed(2)});float k=.42*smoothstep(.0,.25,moy)*exp(-(vp.z-(${SOL.toFixed(2)}))*17.);if(k<.012)discard;vec3 c=e*.8+mix(vec3(.10,.13,.16),A*.5,min(1.,moy*1.6))*(pow(1.-f0,2.)+.4*max(n.x*-.5+.3,0.));o=vec4(sqrt(c/(1.+c*.6))*k,k);return;}
e+=cA*exp(sc*60.)*.8*step(balai,8.);o=vec4(e*.5,1.);}`;
const VQ = `out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const FQ = `precision mediump float;in highp vec2 u;out vec4 o;uniform sampler2D s;uniform highp vec2 pas;uniform float gain;
void main(){vec3 c=texture(s,u).rgb*.227;c+=(texture(s,u+pas*1.385).rgb+texture(s,u-pas*1.385).rgb)*.316;c+=(texture(s,u+pas*3.231).rgb+texture(s,u-pas*3.231).rgb)*.0703;o=vec4(c*gain,gain>1.001||gain<.999?0.:1.);}`;
const FC = `precision mediump float;in highp vec2 u;out vec4 o;uniform sampler2D s;void main(){o=vec4(texture(s,vec2(u.x,u.y)).r);}`;
// Socle : anneaux fins et graduations tracés au sol, teintés par l'énergie du corps.
const VG = `precision highp float;uniform vec4 rot;uniform vec2 cadre;uniform vec3 vue;out vec2 s;void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;s=c*.46;vec3 a=vec3(s.x,${SOL.toFixed(2)},s.y);a=vec3(a.x,a.y*rot.z-a.z*rot.w,a.y*rot.w+a.z*rot.z);float w=1.-a.z*.17;gl_Position=vec4((a.xy-vue.xy)*vue.z*cadre,-a.z*.5*w,w);}`;
const FG = `precision highp float;in vec2 s;out vec4 o;uniform vec3 cA;uniform float moy,ang,force;
void main(){float r=length(s),w=fwidth(r)+.0006,a=atan(s.x,s.y)+ang;float l=smoothstep(w*1.6,0.,abs(r-.40))*.75+smoothstep(w*1.3,0.,abs(r-.345))*.28;float g=abs(fract(a*36./6.28318)-.5);l+=smoothstep(.10,.04,g)*smoothstep(w*2.,0.,abs(r-.372)-.013)*.32;
float n=.45+.55*smoothstep(-.4,.4,s.y);vec3 c=mix(vec3(.42,.56,.68),cA*1.25,.25+.75*moy)*l*n*.62+cA*(.03+.16*moy)*exp(-r*r*17.);float k=force*smoothstep(.46,.41,r);o=vec4(sqrt(c)*k*c*1.6,0.);}`;
const VZ = `precision highp float;layout(location=0) in vec3 p;layout(location=4) in vec4 x;uniform vec4 rot;uniform vec2 cadre;uniform vec3 vue;flat out float z;
void main(){z=x.x;vec3 q=p/30000.;vec3 a=vec3(q.x*rot.x+q.z*rot.y,q.y,q.z*rot.x-q.x*rot.y);a=vec3(a.x,a.y*rot.z-a.z*rot.w,a.y*rot.w+a.z*rot.z);float w=1.-a.z*.17;gl_Position=vec4((a.xy-vue.xy)*vue.z*cadre,-a.z*.5*w,w);}`;
const FZ = `precision mediump float;flat in highp float z;out vec4 o;void main(){o=vec4(z/255.,0.,0.,1.);}`;

/* ---------- Données : un seul fichier, décodé une seule fois pour toute l'app ---------- */
let geo;
export const charger = () => (geo ||= lire().catch((e) => { geo = null; throw e; }));
async function lire() {
  const r = await fetch(FICHIER); if (!r.ok) throw new Error('corps'); const b = await r.arrayBuffer(), v = new DataView(b); if (v.getUint32(0) !== 0x43334431) throw new Error('corps');
  const hl = v.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, hl))), bloc = {}; for (const [k, o, l] of h.blocs) bloc[k] = new Uint8Array(b, 8 + hl + o, l);
  const d = new Uint8Array(await new Response(new Blob([bloc.maillage]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); let o = 0; const { nv, ni, nl } = h;
  const zz16 = (n, dst, pas, dec) => { let a = 0; for (let i = 0, j = dec; i < n; i++, j += pas) { const x = d[o + i] | (d[o + n + i] << 8); a = (a + ((x >>> 1) ^ -(x & 1))) & 65535; dst[j] = a; } o += n * 2; }, zz8 = (n, dst, pas, dec) => { let a = 0; for (let i = 0, j = dec; i < n; i++, j += pas) { const x = d[o + i]; a = (a + ((x >>> 1) ^ -(x & 1))) & 255; dst[j] = a; } o += n; };
  // un tampon entrelacé de 24 octets : position 8, normale 4, tangente 4, uv 4, zone/occlusion/u/plaque 4
  const buf = new ArrayBuffer(nv * 24), u16 = new Uint16Array(buf), u8 = new Uint8Array(buf); for (let k = 0; k < 3; k++) zz16(nv, u16, 12, k); for (let k = 0; k < 3; k++) zz8(nv, u8, 24, 8 + k); for (let k = 0; k < 3; k++) zz8(nv, u8, 24, 12 + k); for (let k = 0; k < 2; k++) zz16(nv, u16, 12, 8 + k);
  zz8(nv, u8, 24, 20); zz8(nv, u8, 24, 21); zz8(nv, u8, 24, 22); zz8(nv, u8, 24, 11); zz8(nv, u8, 24, 23); for (let i = 11; i < u8.length; i += 24) u8[i] = u8[i] ? 1 : 255; const idx = new Uint16Array(ni), leger = new Uint16Array(nl); zz16(ni, idx, 1, 0); zz16(nl, leger, 1, 0);
  // centre de chaque zone (côté x > 0) : origine de l'onde de choc
  const p = new Int16Array(buf), centre = new Float32Array(N * 3), c = new Uint32Array(N); for (let i = 0; i < nv; i++) { const z = u8[i * 24 + 20]; centre[z * 3] += Math.abs(p[i * 12]) / 3e4; centre[z * 3 + 1] += p[i * 12 + 1] / 3e4; centre[z * 3 + 2] += p[i * 12 + 2] / 3e4; c[z]++; } for (let i = 0; i < N * 3; i++) centre[i] /= c[(i / 3) | 0] || 1;
  // Dose fidèle : part de la surface de chaque muscle derrière le front u (0 à 1). Le front se place là où l'aire éclairée vaut la dose.
  const A = 128, aire = Array.from({ length: N }, () => new Float32Array(A + 1)); for (let i = 0; i < ni; i += 3) {
    const [a, b2, c2] = [idx[i], idx[i + 1], idx[i + 2]], z = u8[a * 24 + 20]; if (!z || z >= N) continue; const q = (j, k) => p[j * 12 + k] / 3e4, e = [0, 1, 2].map((k) => q(b2, k) - q(a, k)), f = [0, 1, 2].map((k) => q(c2, k) - q(a, k)), s = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]);
    for (const [x, y, w] of [[a, b2, c2], [b2, c2, a], [c2, a, b2]]) aire[z][1 + Math.min(A - 1, Math.floor(((u8[x * 24 + 22] * 4 + u8[y * 24 + 22] + u8[w * 24 + 22]) / 6 / 256) * A))] += s; }
  for (const t of aire) { for (let i = 1; i <= A; i++) t[i] += t[i - 1]; const m = t[A] || 1; for (let i = 0; i <= A; i++) t[i] /= m; }
  const im = (k) => new Blob([bloc[k]], { type: 'image/webp' });
  return { nv, ni, nl, buf, idx, leger, centre, aire, octets: b.byteLength, cartes: ['nx', 'ny', 'bord', 'fibre'].map(im) };
}
const lin = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));

/* ---------- Qualité partagée : si un téléphone peine, toutes les vues s'allègent ---------- */
const PALIERS = [1, 0.85, 0.7, 0.58]; let palier = 0, attente = 600, essai = false;

export class Corps {
  #sale = true; #or = 0; #balai = 9;
  // h : hauteur visible en mètres; x, y : centre du cadre (le corps mesure 1,72 m et son milieu est à 0)
  // ajouts : detail 'auto' | 'plein' | 'leger', socle 'reflet' | true (reflet et anneaux) | false, couleurs {acquis, actif, or}, veille (secondes avant l'arrêt complet au repos), balayage (prépare le programme de demarrer())
  constructor(cv, { h = 1.86, y = 0, x = 0, tournable = true, surTouche, dpr = 2, auto = true, detail = 'auto', socle = 'reflet', couleurs, veille = 20, balayage = false } = {}) {
    this.cv = cv; this.balayer = balayage; this.t = 0; this.lum = new Float32Array(N); this.pos = new Float32Array(N); this.act = new Float32Array(N); this.sel = new Float32Array(N); this.onde = new Float32Array(N).fill(-1); this.tours = 0; this.pret = false; this.main = false; this.cibleAct = new Set(); this.dores = new Set(); this.gl2 = {}; this.auto = auto; this.detail = detail; this.socle = socle; this.veille = veille; this.visible = true; this.fini = false;
    this.eveil = 0; this.eveilAuto = true; this.vie = 1; this.repos = 0; this.acc = 0; this.vif = 0; this.lent = 0; this.nb = 0; this.choc = new Float32Array(4); this.kchoc = 0; this.stats = { images: 0, dessins: 0, triangles: 0 };
    this.cols = { acquis: lin(COULEURS.acquis), actif: lin(COULEURS.actif), or: lin(COULEURS.or) }; this.cA = new Float32Array(3); this.rotv = new Float32Array(4); this.dpr = dpr; this.k = Math.min(dpr, devicePixelRatio || 1);
    this.gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); this.panne = !this.gl; this.pas = this.pas.bind(this);
    const s = () => { this.vif = 3; this.sale = true; }; this.yaw = ressort(0, s, { k: 60, c: 13 }); this.pit = ressort(0, s, { k: 120, c: 18 });
    this.vue = { x: ressort(x, s, { k: 80, c: 17 }), y: ressort(y, s, { k: 80, c: 17 }), h: ressort(h, s, { k: 80, c: 17 }) }; if (couleurs) this.couleurs(couleurs);
    if (this.panne) { this.ctx2 = cv.getContext('2d'); this.chargement = this.ctx2 ? charger().then((g) => { this.g = g; this.sale = true; }) : Promise.resolve(); if (tournable) this.gestes(surTouche); return; }
    if (tournable) this.gestes(surTouche);
    this.perdu = (e) => { e.preventDefault(); this.pret = false; this.flou = null; }; this.rendu_ = () => { if (this.g && !this.fini) this.init(this.g).catch(() => { this.panne = true; }); };
    cv.addEventListener('webglcontextlost', this.perdu); cv.addEventListener('webglcontextrestored', this.rendu_);
    this.chargement = charger().then((g) => { this.g = g; return this.init(g); });
    if (auto) {
      this.obs = typeof IntersectionObserver === 'function' ? new IntersectionObserver((l) => { this.visible = l[l.length - 1].isIntersecting; if (this.visible) this.sale = true; }) : null; this.obs?.observe(cv);
      this.retour = () => { if (!document.hidden) { this.repos = 0; this.sale = true; } }; document.addEventListener('visibilitychange', this.retour); this.taille = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { this.sale = true; }) : null; this.taille?.observe(cv);
    }
  }
  get sale() { return this.#sale; } set sale(v) { this.#sale = v; if (v) this.reveiller(); }
  get or() { return this.#or; } set or(v) { if (v !== this.#or) { this.#or = v; this.sale = true; } }
  get balai() { return this.#balai; } set balai(v) { this.#balai = v; this.vif = 3; this.sale = true; }
  couleurs(c) { for (const k in c) if (this.cols[k] && /^#[0-9a-f]{6}$/i.test(c[k])) this.cols[k] = lin(c[k]); this.sale = true; }
  reveiller() { if (!this.auto || this.stop || this.fini) return; this.stop = chaque(this.pas); this.avant = 0; }
  dormir() { this.stop?.(); this.stop = null; }
  // Rythme : 60 i/s quand quelque chose bouge, 30 au repos, puis 0. Rien ne tourne hors écran ni app cachée.
  pas(dt, t) {
    if (!this.cv.isConnected) { if (this.vu) { this.detruire(); } else if ((this.attente = (this.attente || 0) + dt) > 3) { this.stop = null; return false; } return; } this.vu = true;
    if (document.hidden || !this.visible) { this.stop = null; return false; } if (this.panne) { this.stop = null; this.#sale = false; this.dessin2D(); return false; } if (!this.pret) { this.stop = null; return false; }
    const reel = this.avant ? t - this.avant : 0; this.avant = t; const c = calme(), viv = this.vif > 0 || this.main || this.kchoc > 0; if (this.vif > 0) this.vif--;
    this.acc += dt; if (viv) { this.repos = 0; this.regler(reel); } else { this.repos += dt; if (this.acc < 0.03 && !(c && this.#sale)) return; }
    const act = this.cibleAct.size > 0, cible = c ? 0 : this.repos < this.veille || act ? 1 : 0; this.vie += borne(cible - this.vie, -0.6 * this.acc, 1.2 * this.acc); if (!c) this.t += this.acc * (0.15 + 0.85 * this.vie); const a = this.acc; this.acc = 0;
    if (viv || this.#sale || this.vie > 0.002) { this.#sale = false; this.temps = a; this.rendre(); } if (!viv && !this.#sale && (c || this.vie <= 0.002)) { this.stop = null; return false; }
  }
  // Densité qui s'adapte au temps d'image mesuré : un palier de moins après une demi-seconde trop lente, un de plus après une
  // longue période fluide. Une remontée qui échoue double l'attente avant la prochaine : la netteté ne clignote pas.
  regler(ms) {
    if (ms < 4 || ms > 120) return; this.lent = this.lent ? this.lent * 0.93 + ms * 0.07 : ms; this.nb++;
    if (this.nb > 34 && this.lent > 21.5 && palier < PALIERS.length - 1) { palier++; if (essai && this.nb < 200) attente = Math.min(attente * 2, 14400); essai = false; } else if (this.nb > attente && this.lent < 17.6 && palier) { palier--; essai = true; } else return;
    this.nb = 0; this.lent = 0; this.sale = true;
  }
  async init(g) {
    const gl = this.gl; if (!this.leger_) { const H = (this.cv.clientHeight || 340) * this.k; this.leger_ = this.detail === 'leger' || (this.detail === 'auto' && H < 760) ? 1 : 2; } const leger = this.leger_ === 1;
    const cote = leger ? 1024 : 2048, op = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; const sh = (p, ty, s) => { const o = gl.createShader(ty); gl.shaderSource(o, TETE + s); gl.compileShader(o); gl.attachShader(p, o); return o; };
    const prog = (v, f, us) => { const p = gl.createProgram(), a = sh(p, gl.VERTEX_SHADER, v), b = sh(p, gl.FRAGMENT_SHADER, f); gl.linkProgram(p); return { p, a, b, us }; }, U = ['rot', 'cadre', 'vue', 'choc', 'eveil', 'miroir', 'lum', 'act', 'onde', 'sel', 'cA', 'cF', 't', 'moy', 'carte', 'balai', 'kchoc', 'relief', 'ech', 'cO', 'dore'];
    const P = { corps: prog(VS, FS, U), ...(this.balayer ? { scan: prog(VS, '#define BALAI\n' + FS, U) } : {}), lueur: prog(VS, FL, U), flou: prog(VQ, FQ, ['s', 'pas', 'gain']), copie: prog(VQ, FC, ['s']), sol: prog(VG, FG, ['rot', 'cadre', 'vue', 'cA', 'moy', 'ang', 'force']), zone: prog(VZ, FZ, ['rot', 'cadre', 'vue']) };
    const images = await Promise.all(g.cartes.map((b) => createImageBitmap(b, cote === 2048 ? op : { ...op, resizeWidth: cote, resizeHeight: cote, resizeQuality: 'high' }))); if (this.fini || gl.isContextLost()) { images.forEach((i) => i.close()); return; }
    for (const k in P) { const q = P[k]; if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(k + ' ' + (gl.getShaderInfoLog(q.a) || '') + (gl.getShaderInfoLog(q.b) || '') + gl.getProgramInfoLog(q.p)); for (const n of q.us) q[n] = gl.getUniformLocation(q.p, n); gl.deleteShader(q.a); gl.deleteShader(q.b); } this.P = P;
    this.vq = gl.createVertexArray(); gl.bindVertexArray(null); const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, g.buf, gl.STATIC_DRAW);
    const vao = (ix) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, vb); [[0, 3, gl.SHORT, false, 0], [1, 4, gl.BYTE, true, 8], [2, 3, gl.BYTE, true, 12], [3, 2, gl.UNSIGNED_SHORT, true, 16], [4, 4, gl.UNSIGNED_BYTE, false, 20]].forEach(([i, n, ty, no, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, ty, no, 24, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); return v; };
    this.vL = vao(g.leger); this.nL = g.nl; if (leger) { this.vP = this.vL; this.nP = g.nl; } else { this.vP = vao(g.idx); this.nP = g.ni; } gl.bindVertexArray(null);
    // quatre images grises réunies dans une seule texture RGBA avec mipmaps
    const tex = (w, h, mip) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, mip ? Math.log2(w) + 1 : 1, gl.RGBA8, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }; this.tex = tex;
    const T = tex(cote, cote, true), tmp = tex(cote, cote, false), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T, 0); gl.viewport(0, 0, cote, cote); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.useProgram(P.copie.p); gl.uniform1i(P.copie.s, 0); gl.bindVertexArray(this.vq); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tmp);
    images.forEach((im, i) => { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, im); im.close(); gl.colorMask(i === 0, i === 1, i === 2, i === 3); gl.drawArrays(gl.TRIANGLES, 0, 3); }); gl.colorMask(true, true, true, true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tmp); gl.bindTexture(gl.TEXTURE_2D, T); gl.generateMipmap(gl.TEXTURE_2D);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an && !leger) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 2); this.carte = T; this.flou = null; this.memoire = Math.round((g.buf.byteLength + g.leger.byteLength + (leger ? 0 : g.idx.byteLength) + cote * cote * 4 * 1.333) / 1e4) / 100;
    gl.clearColor(0, 0, 0, 0); gl.enable(gl.CULL_FACE); this.eveil = this.complet ? 1 : 0; this.pret = true; this.sale = true;
  }
  tailler() {
    const cw = this.cv.clientWidth, ch = this.cv.clientHeight; if (!cw || !ch) return; let k = this.k * PALIERS[palier]; const px = cw * ch * k * k; if (px > 1.5e6) k *= Math.sqrt(1.5e6 / px); const w = Math.round(cw * k), h = Math.round(ch * k); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } }
  // Dose vers position du front, et l'inverse pour l'onde de confirmation.
  front(i, L) { const t = this.g?.aire[i]; if (!t || L <= 0.004 || L >= 0.992) return L; let k = 1; while (k < t.length - 1 && t[k] < L) k++; const d = t[k] - t[k - 1]; return borne((k - 1 + (d > 0 ? (L - t[k - 1]) / d : 0)) / (t.length - 1), 0.012, 0.985); }
  part(i, u) { const t = this.g?.aire[i]; if (!t || u <= 0 || u >= 1) return borne(u); const x = u * (t.length - 1), k = Math.floor(x); return t[k] + (t[k + 1] - t[k]) * (x - k); }
  get complet() { for (let i = 1; i < N - 1; i++) if (this.lum[i] < 0.992) return false; return true; }
  #prog(q, miroir) {
    const gl = this.gl; gl.useProgram(q.p); gl.uniform4fv(q.rot, this.rotv); gl.uniform2f(q.cadre, this.cv.height / this.cv.width, 1); gl.uniform3f(q.vue, this.vue.x.v, this.vue.y.v, 2 / this.vue.h.v); if (!q.lum) return;
    gl.uniform1f(q.miroir, miroir); for (let i = 0; i < N; i++) this.pos[i] = this.front(i, this.lum[i]); gl.uniform1fv(q.lum, this.pos); gl.uniform1fv(q.act, this.act); gl.uniform1fv(q.onde, this.onde); gl.uniform1fv(q.sel, this.sel); gl.uniform3fv(q.cA, this.cA); gl.uniform3fv(q.cF, this.cols.actif); gl.uniform3fv(q.cO, this.cols.or); gl.uniform1f(q.dore, this.#or); gl.uniform1f(q.t, calme() ? 0.65 : this.t); gl.uniform1f(q.moy, this.moy); gl.uniform1f(q.eveil, this.eveil); gl.uniform1i(q.carte, 0); gl.uniform1f(q.balai, this.#balai); gl.uniform4fv(q.choc, this.choc); gl.uniform1f(q.kchoc, this.kchoc); if (q.ech) gl.uniform1f(q.ech, borne(1.9 - this.cv.height / this.vue.h.v / 520, 1, 1.55)); if (q.relief) gl.uniform1f(q.relief, borne(0.62 + 0.5 * (this.cv.height / this.vue.h.v) / 700, 0.7, 1));
  }
  #tri(v, n) { const gl = this.gl; gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); this.stats.dessins++; this.stats.triangles += n / 3; }
  rendre() {
    if (!this.pret) return; const gl = this.gl, a = this.temps || 0.016; this.temps = 0; let s = 0, front = false, on = this.kchoc > 0 || this.#balai < 8;
    for (let i = 0; i < N; i++) { const c = this.dores.has(i) ? -1 : this.cibleAct.has(i) ? 1 : 0; if (this.act[i] !== c) { const d = calme() ? 1 : a * 5; this.act[i] += borne(c - this.act[i], -d, d); this.vif = 3; this.sale = true; } if (i && i < N - 1) s += this.lum[i]; if (this.onde[i] >= 0) front = true; if (this.lum[i] > 0.004 || Math.abs(this.act[i]) > 0.004 || this.onde[i] >= 0) on = true; } this.moy = s / (N - 2);
    if (this.eveilAuto) { const c = this.complet && !front ? 1 : 0; if (this.eveil !== c) { const d = calme() || !this.auto ? 1 : a / (c ? 1.5 : 0.5); this.eveil += borne(c - this.eveil, -d, d); this.vif = 3; this.sale = true; } }
    if (this.auto || !this.fige) this.tailler(); for (let i = 0; i < 3; i++) this.cA[i] = this.cols.acquis[i];
    const y = this.yaw.v + this.tours + (calme() || this.main || !this.auto ? 0 : Math.sin(this.t * 0.42) * 0.12 * this.vie), p = this.pit.v + 0.055; this.rotv[0] = Math.cos(y); this.rotv[1] = Math.sin(y); this.rotv[2] = Math.cos(p); this.rotv[3] = Math.sin(p);
    const W = this.cv.width, H = this.cv.height; this.stats.dessins = 0; this.stats.triangles = 0; this.stats.images++; gl.activeTexture(gl.TEXTURE0); if (on) this.lueur(W, H);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.carte); gl.frontFace(gl.CCW); this.#prog((this.#balai < 8 && this.P.scan) || this.P.corps, 0); this.#tri(this.vP, this.nP);
    gl.enable(gl.BLEND);
    if (this.socle && this.moy > 0.01 && this.vue.y.v - this.vue.h.v / 2 < SOL - 0.01 && H > 420) { // reflet puis anneaux, seulement si les pieds sont dans le cadre
      const f = borne((this.#balai + 0.9) * 4); if (f > 0) { gl.disable(gl.BLEND); gl.frontFace(gl.CW); this.#prog(this.P.lueur, 1); this.#tri(this.vL, this.nL); gl.frontFace(gl.CCW); gl.enable(gl.BLEND); if (this.socle === true) { const q = this.P.sol; gl.blendFunc(gl.ONE, gl.ONE); this.#prog(q); gl.uniform3fv(q.cA, this.cA); gl.uniform1f(q.moy, this.moy); gl.uniform1f(q.ang, y); gl.uniform1f(q.force, f); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.bindVertexArray(this.vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.enable(gl.CULL_FACE); this.stats.dessins++; } } }
    if (on) { const q = this.P.flou; this.#cadre(W, H); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(q.p); gl.bindVertexArray(this.vq); gl.bindTexture(gl.TEXTURE_2D, this.flou.c[0].tx); gl.uniform1i(q.s, 0); gl.uniform2f(q.pas, 0.5 / this.flou.W, 0.5 / this.flou.H); gl.uniform1f(q.gain, 0.95); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST); this.stats.dessins++; }
  }
  // Tout ce qui passe en plein écran se limite à la colonne du corps, halo compris : le reste du canevas est noir.
  #cadre(W, H) { const e = H / this.vue.h.v, c = W / 2 - this.vue.x.v * e, d = 0.62 * e + H * 0.03, a = Math.max(0, Math.floor(c - d)), b = Math.min(W, Math.ceil(c + d)), gl = this.gl; gl.enable(gl.SCISSOR_TEST); gl.scissor(a, 0, Math.max(1, b - a), H); }
  // Lueur : maillage léger au quart de la taille, deux flous séparables, ajoutée à l'image finale.
  lueur(W0, H0) {
    const gl = this.gl, W = Math.max(16, W0 >> 2), H = Math.max(16, H0 >> 2);
    if (!this.flou || this.flou.W !== W || this.flou.H !== H) { this.#oter(); const c = [0, 1].map((i) => { const tx = this.tex(W, H, false), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); let rb = null; if (!i) { rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb); } return { tx, fb, rb }; }); for (const x of c) { gl.bindFramebuffer(gl.FRAMEBUFFER, x.fb); gl.clear(gl.COLOR_BUFFER_BIT); } this.flou = { W, H, c }; }
    const [a, b] = this.flou.c; gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, this.carte); gl.frontFace(gl.CCW); this.#prog(this.P.lueur, 0); this.#tri(this.vL, this.nL);
    const q = this.P.flou; this.#cadre(W, H); gl.useProgram(q.p); gl.bindVertexArray(this.vq); gl.disable(gl.DEPTH_TEST); gl.uniform1i(q.s, 0); gl.uniform1f(q.gain, 1);
    for (let k = 0; k < 2; k++) { const e = k ? 2.3 : 1; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fb); gl.bindTexture(gl.TEXTURE_2D, a.tx); gl.uniform2f(q.pas, e / W, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb); gl.bindTexture(gl.TEXTURE_2D, b.tx); gl.uniform2f(q.pas, 0, e / H); gl.drawArrays(gl.TRIANGLES, 0, 3); this.stats.dessins += 2; } gl.disable(gl.SCISSOR_TEST); gl.enable(gl.DEPTH_TEST);
  }
  #oter() { const gl = this.gl; if (this.flou) for (const c of this.flou.c) { gl.deleteFramebuffer(c.fb); gl.deleteTexture(c.tx); if (c.rb) gl.deleteRenderbuffer(c.rb); } this.flou = null; }
  // Muscle sous le doigt : seule une fenêtre de 14 px autour du doigt est rendue, puis le muscle le plus proche est retenu.
  zoneA(cx, cy) {
    if (!this.pret) return null; const gl = this.gl, r = this.cv.getBoundingClientRect(), W = this.cv.width, H = this.cv.height, e = W / r.width, R = Math.max(4, Math.round(14 * e)), n = 2 * R + 1, x = Math.round((cx - r.left) * e) - R, y = Math.round(H - ((cy - r.top) / r.height) * H) - R;
    const fb = gl.createFramebuffer(), tx = this.tex(n, n, false), rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, n, n); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.viewport(-x, -y, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); this.#prog(this.P.zone); this.#tri(this.vL, this.nL); const px = new Uint8Array(n * n * 4); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tx); gl.deleteRenderbuffer(rb); this.sale = true;
    let m = 0, dm = 1e9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4; if (!px[o + 3] || !px[o] || px[o] === 20) continue; const d = (i - R) ** 2 + (j - R) ** 2; if (d < dm) { dm = d; m = px[o]; } } return m ? ZONES[m] : null;
  }
  gestes(touche) {
    const c = this.cv; let x0, y0, a0, vx = 0, der, bouge; c.style.touchAction = 'pan-y';
    c.addEventListener('pointerdown', (e) => { this.main = true; this.sale = true; x0 = der = e.clientX; y0 = e.clientY; a0 = this.yaw.v; vx = 0; bouge = false; try { c.setPointerCapture(e.pointerId); } catch { /* pointeur déjà relâché */ } });
    c.addEventListener('pointermove', (e) => { if (!this.main) return; const d = e.clientX - x0; if (Math.abs(d) > 7) bouge = true; if (!bouge) return; vx = vx * 0.6 + (e.clientX - der) * 0.4; der = e.clientX; this.yaw.saut(a0 + d * 0.0125); this.pit.vers(borne((e.clientY - y0) * 0.002, -0.2, 0.2)); });
    const fin = (e, annule) => { if (!this.main) return; this.main = false; this.pit.vers(0); if (bouge) this.yaw.vers(this.yaw.v + borne(vx * 0.09, -2.4, 2.4)); else if (!annule) touche?.(this.zoneA(e.clientX, e.clientY)); this.surTour?.(); };
    c.addEventListener('pointerup', (e) => fin(e)); c.addEventListener('pointercancel', (e) => fin(e, true));
  }
  get dos() { return Math.cos(this.yaw.cible) < 0; }
  tourner(dos) { const T = Math.PI * 2, b = dos ? Math.PI : 0; this.yaw.vers(b + Math.round((this.yaw.v - b) / T) * T); this.surTour?.(); }
  cadrer(v) { for (const q in v) this.vue[q]?.vers(v[q]); }
  // monte : les muscles s'allument des pieds à la tête, en ms d'écart total. Négatif : de la tête aux pieds.
  lumiere(L, anime = true, monte = 0) { for (let i = 1; i < N - 1; i++) { const v = borne(L[ZONES[i]] || 0); if (!anime) { this.gl2[i]?.(); this.gl2[i] = null; this.lum[i] = v; } else if (Math.abs(v - this.lum[i]) > 0.001) { const h = borne(((this.g?.centre[i * 3 + 1] ?? 0) - SOL) / 1.72); this.glisser(i, v, calme() ? 320 : 700, monte && !calme() ? (monte > 0 ? h : 1 - h) * Math.abs(monte) : 0); } } if (!anime) this.eveil = this.complet ? 1 : 0; this.sale = true; }
  glisser(i, v, ms = 700, retard = 0) { const a = this.lum[i]; let t = -retard / ms; this.gl2[i]?.(); this.gl2[i] = chaque((dt) => { t += (dt * 1000) / ms; if (t < 0) return; this.lum[i] = a + (v - a) * inout(borne(t)); this.vif = 3; this.sale = true; return t < 1 ? undefined : false; }); }
  // Or : un front monte des pieds à la tête (semaine complète) et redescend le lundi, ou quelques muscles seulement (record).
  dorer(v, ms = 900) { this.finOr?.(); this.finOr = null; if (calme()) ms = Math.min(ms, 320); if (!ms || Math.abs(v - this.or) < 0.001) { this.or = v; return; } const a = this.or; let t = 0; this.finOr = chaque((dt) => { t += (dt * 1000) / ms; this.or = a + (v - a) * (0.4 * borne(t) + 0.6 * inout(borne(t))); this.vif = 3; return t < 1 ? undefined : false; }); }
  dorerZones(z = []) { this.dores = new Set(z.map((x) => ZONES.indexOf(x)).filter((i) => i > 0)); this.sale = true; }
  #centre(z) { const c = [0, 0, 0]; if (this.g) for (const i of z) for (let k = 0; k < 3; k++) c[k] += this.g.centre[i * 3 + k] / z.length; return c; }
  // Onde seule, courte et discrète : la réponse du corps à une série notée.
  choquer(zones, force = 0.4, ms = 420, portee = 0.9) { const z = zones.map((x) => ZONES.indexOf(x)).filter((i) => i > 0); if (calme() || this.panne || !z.length) return; const c = this.#centre(z), n = (this.nChoc = (this.nChoc || 0) + 1); let t = 0; chaque((dt) => { if (this.fini || n !== this.nChoc) return false; t += (dt * 1000) / ms; const s = borne(t); this.choc.set(c); this.choc[3] = portee * (1 - (1 - s) * (1 - s)); this.kchoc = s < 1 ? force * Math.pow(1 - s, 1.3) : 0; this.vif = 3; this.sale = true; return s < 1 ? undefined : false; }); }
  viser(z = []) { this.cibleAct = new Set(z.map((x) => ZONES.indexOf(x)).filter((i) => i > 0)); this.repos = 0; this.sale = true; }
  choisir(z) { this.sel.fill(0); if (z) this.sel[ZONES.indexOf(z)] = 1; this.sale = true; }
  // Confirmation : un front blanc parcourt le muscle d'une attache à l'autre, l'énergie reste derrière lui. À l'image où il
  // atteint le bout, `impact` est appelé et l'onde de choc part : son, vibration et mot tombent là, jamais avant ni après.
  acquerir(L, zones, ms = 1000, impact, force = 1) {
    const z = zones.map((x) => ZONES.indexOf(x)).filter((i) => i > 0), de = z.map((i) => this.lum[i]), v = z.map((i) => borne(L[ZONES[i]] || 0)); this.cibleAct = new Set([...this.cibleAct].filter((i) => !z.includes(i)));
    for (const i of z) { this.gl2[i]?.(); this.gl2[i] = null; } if (this.panne || !z.length || !this.pret) { z.forEach((i, k) => { this.lum[i] = v[k]; }); this.sale = true; impact?.(); return Promise.resolve(); }
    if (calme()) { z.forEach((i, k) => this.glisser(i, v[k], 320)); impact?.(); return Promise.resolve(); }
    const c = this.#centre(z), n = (this.nChoc = (this.nChoc || 0) + 1), I = 0.62;
    return new Promise((ok) => { let t = 0, tenu = false, dit = false; chaque((dt) => {
      if (this.fini) { ok(); return false; } t += (dt * 1000) / ms; const f = borne(t), e = f * f * (3 - 2 * f), w = -0.12 + 1.62 * (0.35 * f + 0.65 * e); if (!tenu) z.forEach((i, k) => { this.lum[i] = Math.max(de[k], Math.min(v[k], this.part(i, w))); this.onde[i] = Math.max(0, w); if (v[k] < de[k]) this.lum[i] = de[k] + (v[k] - de[k]) * e; });
      if (t >= I && !dit) { dit = true; impact?.(); } const s = (t - I) / 1.1, mien = n === this.nChoc; if (dit && mien) { if (s < 1) { this.choc.set(c); this.choc[3] = 0.04 + 1.75 * (1 - (1 - s) * (1 - s)); this.kchoc = force * Math.pow(1 - s, 1.4); } else this.kchoc = 0; }
      this.vif = 3; this.sale = true; if (t >= 1 && !tenu) { tenu = true; z.forEach((i, k) => { this.onde[i] = -1; this.lum[i] = v[k]; }); ok(); } if (tenu && (s >= 1 || !mien)) return false; }); });
  }
  // mi : appelé à chaque image avec la part du balayage déjà faite.
  demarrer(ms, mi) { return new Promise((ok) => { if (calme() || this.panne) { this.balai = 9; mi?.(1); return ok(); } let t = 0; this.balai = -1.05; this.finir = () => { t = 9; }; chaque((dt) => { if (this.fini || !this.cv.isConnected) { ok(); return false; } if (!this.pret) return; t += (dt * 1000) / ms; this.balai = -0.95 + 1.88 * (0.45 * borne(t) + 0.55 * inout(borne(t))); mi?.(borne(t)); if (t >= 1) { this.balai = 9; this.finir = null; ok(); return false; } }); }); }
  image(L, dos, w, h) { this.lum.fill(0); for (const z in L) { const i = ZONES.indexOf(z); if (i > 0) this.lum[i] = borne(L[z]); } this.act.fill(0); this.dores.clear(); this.cibleAct.clear(); this.#or = this.complet ? 1 : 0; this.onde.fill(-1); this.kchoc = 0; this.eveil = this.complet ? 1 : 0; this.yaw.saut(dos ? Math.PI : 0); this.t = 0; this.cv.width = w; this.cv.height = h; this.fige = true; this.rendre(); const s = this.cv.toDataURL('image/png'); this.fige = false; return s; }
  // Repli sans WebGL2 : maillage léger peint en Canvas 2D, seulement quand l'état change.
  dessin2D() {
    const g = this.g, x = this.ctx2; if (!g || !x) return; this.tailler(); const W = this.cv.width, H = this.cv.height, k = H / this.vue.h.v, y = this.yaw.v, c = Math.cos(y), s = Math.sin(y), p = new Int16Array(g.buf), n8 = new Int8Array(g.buf), u8 = new Uint8Array(g.buf), X = new Float32Array(g.nv), Y = new Float32Array(g.nv), Z = new Float32Array(g.nv); for (let i = 0; i < g.nv; i++) { const a = p[i * 12] / 3e4, b = p[i * 12 + 2] / 3e4; X[i] = W / 2 + (a * c + b * s - this.vue.x.v) * k; Y[i] = H / 2 - (p[i * 12 + 1] / 3e4 - this.vue.y.v) * k; Z[i] = b * c - a * s; }
    const T = []; for (let i = 0; i < g.nl; i += 3) { const a = g.leger[i], b = g.leger[i + 1], d = g.leger[i + 2]; if ((X[b] - X[a]) * (Y[d] - Y[a]) - (Y[b] - Y[a]) * (X[d] - X[a]) < 0) T.push(i); } T.sort((i, j) => Z[g.leger[i]] - Z[g.leger[j]]); x.clearRect(0, 0, W, H); const plein = this.complet;
    for (const i of T) { const a = g.leger[i], b = g.leger[i + 1], d = g.leger[i + 2], z = u8[a * 24 + 20], nx = n8[a * 24 + 8] / 127, ny = n8[a * 24 + 9] / 127, nz = n8[a * 24 + 10] / 127, l = 0.12 + 0.6 * Math.max(0, -0.42 * (nx * c + nz * s) + 0.66 * ny + 0.62 * (nz * c - nx * s)), on = this.cibleAct.has(z) ? this.cols.actif : z % 20 === 0 ? plein && this.cols.acquis : u8[a * 24 + 22] / 255 < this.front(z, this.lum[z]) && this.cols.acquis, q = on ? on.map((v) => Math.round(255 * Math.sqrt(v * (0.35 + l)))) : [70 * l + 12, 84 * l + 16, 98 * l + 20].map(Math.round); x.fillStyle = x.strokeStyle = `rgb(${q})`; x.beginPath(); x.moveTo(X[a], Y[a]); x.lineTo(X[b], Y[b]); x.lineTo(X[d], Y[d]); x.closePath(); x.fill(); x.stroke(); }
  }
  // Mesure sur l'appareil réel : fait tourner le corps pendant s secondes, à pleine cadence, et rend les temps d'image.
  mesurer(s = 6) {
    const gl = this.gl, ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2'), d = [], g = [], cpu = []; let q = null, att = [], t0 = 0, av = 0; const y0 = this.yaw.v, p0 = palier;
    return new Promise((ok) => { const a = this.auto; this.auto = false; this.dormir(); const img = (t) => { if (!t0) t0 = av = t; else d.push(t - av); av = t; this.tours = ((t - t0) / 1000) * 1.05; this.t += 0.016; if (ext && att.length < 4) { q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); } const c = performance.now(); this.rendre(); cpu.push(performance.now() - c); if (q) { gl.endQuery(ext.TIME_ELAPSED_EXT); att.push(q); q = null; } att = att.filter((x) => { if (!gl.getQueryParameter(x, gl.QUERY_RESULT_AVAILABLE)) return true; if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) g.push(gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(x); return false; });
      if (t - t0 < s * 1000) return requestAnimationFrame(img); this.tours = 0; this.yaw.saut(y0); this.auto = a; this.sale = true; const c2 = (l, k) => { const x = [...l].sort((m, n) => m - n); return x.length ? +x[Math.min(x.length - 1, Math.floor(k * x.length))].toFixed(2) : null; }; const inf = gl.getExtension('WEBGL_debug_renderer_info');
      ok({ ips: +(1000 / (d.reduce((m, n) => m + n, 0) / d.length)).toFixed(1), image_p50: c2(d, 0.5), image_p95: c2(d, 0.95), cpu_p50: c2(cpu, 0.5), gpu_p50: c2(g, 0.5), gpu_p95: c2(g, 0.95), pixels: `${this.cv.width} x ${this.cv.height}`, palier: p0, dessins: this.stats.dessins, triangles: this.stats.triangles, memoire_mo: this.memoire, puce: inf ? gl.getParameter(inf.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) }); }; requestAnimationFrame(img); });
  }
  detruire() { if (this.fini) return; this.fini = true; this.dormir(); this.obs?.disconnect(); this.taille?.disconnect(); if (this.retour) document.removeEventListener('visibilitychange', this.retour); this.finOr?.(); for (const k in this.gl2) this.gl2[k]?.(); this.pret = false; const gl = this.gl; if (gl && !gl.isContextLost()) { this.#oter(); if (this.carte) gl.deleteTexture(this.carte); gl.getExtension('WEBGL_lose_context')?.loseContext(); } this.carte = null; }
}
