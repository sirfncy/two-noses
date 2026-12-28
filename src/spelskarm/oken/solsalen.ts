import * as THREE from 'three';
import { INST } from '../../installningar';
import { OKEN, PYRAMID } from '../../varldar/oknen';
import { boll, brada, cyl, farga, ihop, kantad, kontur, pa, ring, ror, slump, svarv } from '../former';
import { glans } from '../kontor/guldbandet';
import { Samling } from '../kontor/samling';
import { Ring } from '../ringar';
import { darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, STEN, varmt } from './farg';
import { P, tecken, tona, type G, type V3 } from './form';
import { Korn, strale } from './korn';
import { farger, malbagge, malbat, malfagel, malfarg, malfisk, malhund, malkamel, malpalm, type Figur } from './malning';
import { dorrvagg, VAGGX } from './pyramiden';
import { GULDSNITT, skarm, skugglos } from './stilla';
import { Solboll } from './solboll';
import { block, lys, sken } from './tempel';
import { Taktring } from './taktring';

/**
 * Salen där solen studsar. Den sover i en stråle från ett hål i taket, och var och en står vid sin spegel av guld.
 * För varje retur växer bollen, och en målning till på väggen vaknar. Till sist far den upp i dörrens soltecken, och dörren smälter som vax.
 */
const { sin, cos } = Math, D = OKEN.sal, G0 = PYRAMID.golv, N = INST.oken.ping, DZ = D.dorr.z + 0.62;

/** Dörrens guld: strålar från soltecknet, knappar och list. Mönstret sitter fast i vaxet och följer med när det rinner. `mj` är hur mjukt det har blivit. */
const DORRFARG = varmt('okendorr', `
vec2 b=vB;float e1=n3(vec3(b*2.4,1.)),sv=atan(b.x,6.6-b.y),st=smoothstep(.46,.5,abs(fract(sv*4.6+.5)-.5)*2.*.62+.2),kt=min(2.5-abs(b.x),min(b.y,5.4-b.y));
vec3 g=mix(${'vec3(.86,.5,.1)'},vec3(1.,.68,.16),st*.7+e1*.3);
float ri=abs(fract(length(b-vec2(0.,6.6))*.62)-.5);g=mix(g,vec3(1.,.86,.42),smoothstep(.09,.05,ri));
g=mix(g,vec3(.05,.11,.5),smoothstep(.34,.3,abs(kt-.42)*2.6));g=mix(g,vec3(1.,.86,.42),smoothstep(.05,.03,abs(kt-.2)));
g=mix(g,mix(vec3(1.,.6,.12),vec3(1.,.86,.4),e1),mj);
diffuseColor.rgb=g*(.86+.3*e1);glod=diffuseColor.rgb*(vec3(.34,.27,.12)+mj*vec3(.9,.62,.2));`, {
  huvud: 'varying vec2 vB;uniform float mj;', uniformer: { mj: { value: 0 } }, horn: ['attribute vec2 bas;varying vec2 vB;\n', 'vB=bas;'],
}, `vec3 hv=normalize(normalize(vViewPosition)+normalize(vec3(-.35,.8,.5)));outgoingLight+=vec3(1.,.9,.6)*pow(max(dot(normal,hv),0.),34.)*(.4+mj*.9);`);
/** Spegelns blanka yta. Den speglar golvet nere och taket uppe, och solbollen syns i den som ett sken som flyttar sig. */
const SPEGELFARG = varmt('okenspegel', 'diffuseColor.rgb=vec3(.5,.36,.16);', { huvud: 'uniform vec4 sken[5];varying vec3 vV;', uniformer: { sken: sken.ljus }, horn: ['varying vec3 vV;\n', 'vV=(modelMatrix*vec4(position,1.)).xyz;'] }, `
{vec3 nW=inverseTransformDirection(normal,viewMatrix),r=reflect(normalize(vV-cameraPosition),nW);
vec3 k=mix(vec3(.55,.29,.1),vec3(1.,.8,.4),smoothstep(-.5,.7,vQ.y*.55+(n3(vQ*vec3(1.6,2.2,1.))-.5)*.35));
float sn=vQ.x*.62+vQ.y*.78+(n3(vQ*3.)-.5)*.05;k=mix(k,vec3(1.,.95,.76),(smoothstep(.17,.2,sn)*smoothstep(.43,.4,sn)+smoothstep(.5,.52,sn)*smoothstep(.6,.58,sn))*.72);
for(int i=0;i<5;i++){float s=max(0.,dot(r,normalize(sken[i].xyz-vV)));k+=vec3(1.,.88,.55)*sken[i].w*(s*s*s*s*.32+pow(s,26.)*1.1);}
k*=1.-.35*smoothstep(.86,1.2,length(vQ.xy));outgoingLight=k;}`);
const MJUK = { value: 0 };
{ const fore = DORRFARG.onBeforeCompile; DORRFARG.onBeforeCompile = (s, r) => { fore.call(DORRFARG, s, r); s.uniforms.mj = MJUK; }; }

/** Dörren av vax. Hörnen räknas om medan den smälter: överkanten rinner ner i tjocka droppar, och det sista blir en pöl. */
class Vaxdorr {
  readonly g = new THREE.Group();
  private geo: THREE.BufferGeometry;
  private bas: Float32Array;
  private m = -1;
  constructor() {
    this.geo = new THREE.BoxGeometry(D.dorr.b + 0.1, D.dorr.h + 0.06, 0.6, 26, 26, 2).translate(0, (D.dorr.h + 0.06) / 2, 0);
    farga(this.geo, '#ffffff');
    this.geo = kantad(farga(this.geo, '#ffffff'));
    const p = this.geo.attributes.position;
    this.bas = (p.array as Float32Array).slice();
    this.geo.setAttribute('bas', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i)]).flat(), 2));
    for (const n of ['position', 'normal']) (this.geo.attributes[n] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    const k = new THREE.Mesh(this.geo, DORRFARG), l = new THREE.Mesh(this.geo, kontur(0.05));
    k.castShadow = k.receiveShadow = true;
    k.frustumCulled = l.frustumCulled = false;
    l.userData.kontur = true;
    this.g.add(k, l);
  }
  /** `m` går från 0 (hel) till 1 (bara en pöl kvar). */
  smalt(m: number) {
    MJUK.value = klam(m * 3);
    this.g.visible = m < 0.995;
    if (m === this.m || !this.g.visible) return;
    this.m = m;
    const p = this.geo.attributes.position as THREE.BufferAttribute, b = this.bas, h = D.dorr.h + 0.06;
    for (let i = 0; i < p.count; i++) {
      const x = b[i * 3], y = b[i * 3 + 1], z = b[i * 3 + 2], tag = 0.5 + 0.5 * sin(x * 2.9 + 0.7) * cos(x * 1.3), k = klam(m * 1.5 - tag * 0.42), topp = h * (1 - k * k * (3 - 2 * k)) + 0.05, f = y / h;
      // Det som är ovanför kanten rinner ner och blir en tjock läpp.
      const ny = Math.min(y, topp - Math.max(0, y - topp) * 0.05), lapp = Math.exp(-(topp - ny) * 2.6) * klam(k * 5) * (1 - f * 0.1);
      p.setXYZ(i, x * (1 + 0.05 * k * (1 - ny / h)), Math.max(0, ny), z * (1 + lapp * 0.9) + (z > 0 ? 1 : 0) * k * 0.55 * Math.exp(-ny * 1.4));
    }
    p.needsUpdate = true;
    if (m > 0) this.geo.computeVertexNormals();
  }
}
/** Ramen runt spegeln: en ring av guld med en bård i hundens färg, och strålar som en soluppgång över den övre halvan. Den är vänd mot +z och har mitten i origo. */
const ram = (f: string): G[] => [
  kantad(pa(farga(new THREE.CylinderGeometry(1.24, 1.24, 0.14, 40).rotateX(P / 2), F.guldmork), 0, 0, -0.06)), kantad(ring(1.24, 0.13, F.guld, P * 2, [8, 44])), kantad(pa(ring(1.24, 0.06, f, P * 2, [6, 44]), 0, 0, 0.11), 0.5),
  ...Array.from({ length: 11 }, (_, i) => { const a = ((i - 5) / 5) * 1.72, l = i % 2 ? 0.3 : 0.5; return kantad(pa(farga(new THREE.ConeGeometry(i % 2 ? 0.09 : 0.115, l, 6), i % 2 ? F.guldljus : F.guld), sin(a) * (1.33 + l / 2), cos(a) * (1.33 + l / 2), 0, [0, 0, -a], [1, 1, 0.7]), 0.6); }),
  // Två tappar som den vrider sig på.
  ...[-1, 1].map((k) => kantad(pa(cyl(0.11, 0.11, 0.34, F.guldmork, 12), k * 1.42, -0.24, 0, [0, 0, P / 2]), 0.6)),
];
/** Foten, och bygeln som håller spegeln i båda sidor. */
const stativ = (f: string): G[] => [kantad(svarv([[0.01, 0], [0.62, 0], [0.6, 0.1], [0.5, 0.15], [0.01, 0.16]], tona(STEN.mellan, STEN.ljus, 0, 0.15), 24)), kantad(pa(ring(0.5, 0.05, f, P * 2, [6, 30]), 0, 0.13, 0, [P / 2, 0, 0]), 0.5)];
const bygel = (): G[] => [kantad(ror(Array.from({ length: 19 }, (_, i): V3 => { const a = P * (1.05 + 0.9 * (i / 18)); return [cos(a) * 1.52, sin(a) * 1.52, 0]; }), 0.085, F.guld, 30, 8)), ...[-1, 1].map((k) => kantad(pa(boll(0.15, F.guldljus, 12), k * 1.51, -0.24, 0), 0.7))];
/** Lampan i taket: en lotusblomma av guld i en kedja. `tand` har en ljus kärna. */
const lampan = (tand: boolean): G[] => {
  const f = tand ? F.guld : '#8f7a64', u = tand ? '#fffbe0' : '#6f5f52', ut: G[] = [kantad(svarv([[0.01, -0.5], [0.16, -0.46], [0.42, -0.2], [0.5, 0.04], [0.4, 0.05], [0.01, -0.08]], tona(tand ? F.guldmork : '#75624f', f, -0.5, 0), 20)), kantad(pa(boll(0.26, u, 12), 0, 0.04, 0), 0.6), kantad(pa(ring(0.44, 0.045, tand ? F.guldljus : '#a08a70', P * 2, [6, 24]), 0, 0.05, 0, [P / 2, 0, 0]), 0.5)];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * P * 2; ut.push(kantad(pa(farga(new THREE.SphereGeometry(0.2, 8, 8), tand ? (i % 2 ? F.korall : F.guldljus) : i % 2 ? '#7d6a5a' : '#93806b'), sin(a) * 0.52, 0.06, cos(a) * 0.52, [cos(a) * 0.6, 0, -sin(a) * 0.6], [0.62, 1.35, 0.62]), 0.6)); }
  ut.push(kantad(pa(boll(0.09, tand ? F.turkos : '#77705f', 8), 0, -0.58, 0), 0.6), ...[0, 1, 2].map((i) => { const a = (i / 3) * P * 2; return kantad(ror([[sin(a) * 0.44, 0.06, cos(a) * 0.44], [sin(a) * 0.2, 0.6, cos(a) * 0.2], [0, 0.95, 0]], 0.022, f, 6, 5), 0.6); }));
  return ut;
};

export function solsalen(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.ping, H = vy.v.hundar, vagg: G[] = [];
  const nr = [liten, stor] as const;
  // ---------- Väggen med dörren ----------
  const B = D.dorr.b, DH = D.dorr.h, VH = 13;
  for (const k of [-1, 1]) vagg.push(pa(block(VAGGX - B / 2, VH, 1.2), k * (B / 2 + (VAGGX - B / 2) / 2), G0, D.dorr.z));
  vagg.push(pa(block(B, VH - DH, 1.2), 0, G0 + DH, D.dorr.z));
  // Ramen runt dörren, banden som målningarna står på, och krönet.
  for (const k of [-1, 1]) vagg.push(kantad(pa(farga(brada(0.62, DH + 0.2, 1.5, '#fff'), F.lapis), k * (B / 2 + 0.28), G0 + DH / 2, D.dorr.z)), kantad(pa(farga(brada(0.13, DH, 1.62, '#fff'), F.guld), k * (B / 2 + 0.04), G0 + DH / 2, D.dorr.z), 0.5), kantad(pa(farga(brada(0.13, DH, 1.62, '#fff'), F.guld), k * (B / 2 + 0.55), G0 + DH / 2, D.dorr.z), 0.5));
  for (const [y, h, f] of [[1.42, 0.13, F.guld], [4.55, 0.13, F.guld], [4.42, 0.12, F.lapis], [7.95, 0.13, F.guld], [7.82, 0.12, F.korall]] as const) for (const k of [-1, 1]) vagg.push(kantad(pa(farga(brada(VAGGX - B / 2 - 0.95, h, 0.14, '#fff'), f), k * (B / 2 + 0.75 + (VAGGX - B / 2 - 0.95) / 2), G0 + y, DZ), 0.4));
  skarm(vy, D.dorr.z, 4, vagg, 0.05, dorrvagg, false);

  // ---------- Målningarna ----------
  const mal = malfarg(), bilder = new Samling(0.032), figurer: { f: Figur; vakna: number; sida: number; x: number; y: number; ga: number; fart: number; k: number; vand: number }[] = [];
  mal.iris.value = dorrvagg.iris.value;
  const lagg = (f: Figur, vakna: number, x: number, y: number, k: number, ga = 0, fart = 5) => { f.g.position.set(x, G0 + y, DZ + 0.1); f.g.scale.setScalar(k); f.g.rotation.y = x > 0 ? P : 0; vy.rot.add(f.g); figurer.push({ f, vakna, sida: x < 0 ? 1 : -1, x, y, ga, fart, k, vand: 1 }); };
  // Nederst går hundarna mot dörren. I mitten är det en flod, och överst flyger fåglarna.
  [[-5, 1], [-8.2, 5], [-11.4, 9]].forEach(([x, n]) => lagg(malhund(bilder, false), n, x, 1.5, 1.2, 0.5));
  [[5.1, 2], [8.5, 6], [11.9, 10]].forEach(([x, n]) => lagg(malhund(bilder, true), n, x, 1.5, 1.2, 0.5, 4.4));
  lagg(malbat(bilder), 4, -9.2, 4.9, 1.05, 0.35); lagg(malfisk(bilder, farger.turkos), 3, -5.2, 5.6, 1.15, 0.7); lagg(malfisk(bilder, farger.gul), 7, -5.8, 6.9, 0.9, 0.6);
  lagg(malkamel(bilder), 5, 7.6, 4.75, 1.2, 0.4, 4); lagg(malpalm(bilder), 3, 11.6, 4.72, 1.2); lagg(malpalm(bilder), 8, 4.7, 4.72, 1.05);
  [[-4.6, 8.9, 8], [-7.4, 9.7, 11], [-10.8, 9.1, 12]].forEach(([x, y, n]) => lagg(malfagel(bilder, farger.korall), n, x, y, 1.3, 0.6, 6)); [[5.2, 9.5, 9], [8.6, 8.8, 11], [11.6, 9.7, 12]].forEach(([x, y, n]) => lagg(malfagel(bilder, farger.bla), n, x, y, 1.3, 0.6, 6));
  lagg(malbagge(bilder), 7, -12.6, 5.0, 1.0, 0.3);

  // ---------- Soltecknet och dörren ----------
  const guld = new Samling(0.05), [TX, TY, TZ] = D.dorr.tecken, tecknet = bilder.lagg(vy, [
    kantad(pa(farga(new THREE.CylinderGeometry(0.8, 0.8, 0.22, 34).rotateX(P / 2), F.guld), 0, 0, 0)), kantad(pa(ring(0.62, 0.06, F.guldljus, P * 2, [6, 34]), 0, 0, 0.12), 0.4), kantad(pa(tecken.tass(F.lapis), 0, 0.02, 0.09, [0, 0, 0], [1.25, 1.25, 1]), 0.4),
    ...Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * P * 2; return kantad(pa(farga(new THREE.ConeGeometry(0.15, i % 2 ? 0.42 : 0.62, 5), i % 2 ? F.guldljus : F.guld), sin(a) * (i % 2 ? 1.06 : 1.15), cos(a) * (i % 2 ? 1.06 : 1.15), 0, [0, 0, -a], [1, 1, 0.6]), 0.6); }),
  ], TX, TY, TZ - 0.05, 0.05);
  bilder.bygg(vy, D.dorr.z, 4, mal);
  skugglos(vy);
  const vaken = figurer.map(() => 0);
  const dorr = new Vaxdorr(), pol = new THREE.Mesh(farga(new THREE.CircleGeometry(1, 40).rotateX(-P / 2), '#ffffff'), DORRFARG);
  { const p = pol.geometry.attributes.position as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z); if (r > 0.5) { const k = 1 + 0.12 * sin(a * 5 + 1) + 0.07 * sin(a * 9); p.setX(i, x * k); p.setZ(i, z * k); } } pol.geometry.setAttribute('bas', new THREE.Float32BufferAttribute(Array.from({ length: p.count }, (_, i) => [p.getX(i) * 1.6, 30 + p.getZ(i) * 0.8]).flat(), 2)); }
  pol.receiveShadow = true;
  vy.lagg(dorr.g, 0, G0, D.dorr.z + 0.05);
  vy.lagg(pol, 0, G0 + 0.03, D.dorr.z + 0.9);
  vy.bitar.push({ g: dorr.g, z: D.dorr.z, d: 2 }, { g: pol, z: D.dorr.z, d: 4 });

  // ---------- Speglarna ----------
  const handtag = new THREE.Group(), speglar = D.speglar.map(([x, y, z], n) => {
    const vem = n ? 'klibb' : 'skall', f = n ? '#f2a91e' : '#2f8fe0', svang = new THREE.Group(), lut = new THREE.Group(), blank = new THREE.Mesh(farga(new THREE.CircleGeometry(1.17, 40), '#ffffff'), SPEGELFARG);
    fast.sten.lagg(ihop(stativ(f)), x, G0, z);
    blank.position.z = 0.03;
    blank.receiveShadow = false;
    lut.add(guld.sak(ram(f)), blank);
    svang.add(lut, guld.sak(bygel()));
    svang.position.set(x, y, z);
    vy.rot.add(svang);
    vy.bitar.push({ g: svang, z, d: 4 });
    // Den storas spegel har en ring att dra i.
    if (n) { handtag.position.set(0, -1.36, 0.2); handtag.add(guld.sak([kantad(pa(ring(0.17, 0.05, F.guldljus, P * 2, [8, 18]), 0, -0.08, 0)), kantad(pa(boll(0.09, F.guld, 8), 0, 0.09, -0.04), 0.6)])); lut.add(handtag); }
    const takt = new Taktring(1.12, vem), hall = new THREE.Group(), hallring = new Ring(1.12, vem, 'hall');
    takt.g.rotation.x = hallring.g.rotation.x = P / 2;
    hall.add(takt.g, hallring.g);
    vy.lagg(hall, x - (n ? 1 : -1) * 0.75, y, z + 0.62).rotation.set(-0.42, 0, 0);
    return { svang, lut, takt, hallring, knapp: knappover(vy, vem, x - (n ? 1 : -1) * 0.75, y + 2.5, z + 0.4, 0.5), plats: new Tassplats(vy, vem, D.platser[n][0], G0 + 0.03, D.platser[n][1], null, 0.9), slag: 9, x, y, z };
  });
  const hv = new THREE.Vector3();
  vy.grepp.set('spegeln', () => { handtag.getWorldPosition(hv); return { p: [hv.x, hv.y - 0.1, hv.z], r: 0.1, ut: 0.5 }; });

  // ---------- Lamporna, strålen och solen ----------
  const lampor = D.lampor.map(([x, y, z], i) => {
    const g = new THREE.Group(), av = new THREE.Group(), pa_ = new THREE.Group(), l = 26 - y;
    av.add(guld.sak(lampan(false), 0.045)); pa_.add(guld.sak(lampan(true), 0.045));
    g.add(av, pa_, guld.sak(kantad(pa(farga(new THREE.CylinderGeometry(0.035, 0.035, l, 6), '#8a6a45'), 0, 0.95 + l / 2, 0), 0.6)));
    g.position.set(x, y, z);
    vy.rot.add(g);
    const sken = glans('#ffd06a', 2.7, 0.62), r = new Ring(0.86, 'klibb', 'klick'), rg = new THREE.Group();
    r.g.rotation.x = P / 2;
    rg.add(r.g);
    vy.lagg(rg, x, y - 0.05, z + 0.7).rotation.x = -0.3;
    vy.lagg(sken, x, y, z + 0.1);
    return { g, av, pa_, sken, r, tand: 0, i };
  });
  guld.bygg(vy, -362, 34, GULDSNITT);
  const ray = strale(17, 1.5, 3.4), damm = new Korn(34), svans = new Korn(26), sikt = new Korn(16, false);
  vy.lagg(ray.g, D.oga[0], G0, D.oga[2] - 0.6);
  // Ljusfläcken där strålen når golvet.
  const flack = glans('#ffcf7a', 3.4, 0.34, true);
  vy.lagg(flack, D.oga[0], G0 + 0.03, D.oga[2] - 0.4);
  vy.rot.add(damm.g, svans.g, sikt.g);
  const sol = new Solboll(), solen = sol.g, storring = new Ring(1.75, 'alla', 'klick'), sg = new THREE.Group();
  storring.g.rotation.x = P / 2;
  sg.add(storring.g);
  sg.rotation.x = -0.3;
  vy.rot.add(solen, sg);
  const forr: V3[] = Array.from({ length: 13 }, () => [...D.oga]), p = new THREE.Vector3();
  let storlek = 0, traff = 9, skak = 0, fylls = 0;

  // Är dörren redan borta när kapitlet börjar är det bara pölen kvar.
  let smalt = !q.klar;
  return {
    rita(_b, t, dt) {
      const syns = nara(vy, D.speglar[0][2] + 14, D.dorr.z - 3, 22, 10);
      for (const g of [solen, damm.g, svans.g, sikt.g, ray.g, flack]) g.visible = syns;
      if (q.klar && !smalt) (smalt = true), dorr.smalt(1);
      if (!syns) { lampor.forEach((l) => (l.sken.visible = false)); return; }
      const klar = q.klar, sover = q.lage === 'sover', [x, y, z] = q.plats(), mz = (H[0].z + H[1].z) / 2;
      traff += dt;
      skak = mot(skak, 0, 5, dt);
      // ---------- Solen ----------
      storlek = mot(storlek, q.storlek, 6, dt);
      const smalter = klar ? q.tid : 0, borta = mjuk(smalter, 0.05, 0.5), r = (0.34 + storlek * 0.86) * (1 + 0.05 * sin(t * 7)) * (1 + Math.exp(-traff * 7) * 0.4) * (1 - borta);
      p.set(x, y, z);
      solen.position.copy(p);
      sol.satt(r, 0.25 + 0.75 * storlek, Math.exp(-traff * 5));
      // Svansen efter bollen när den flyger.
      forr.unshift([x, y, z]);
      forr.length = 13;
      const flyger = q.lage === 'flyger' || q.lage === 'studsar' || q.lage === 'sol';
      fylls = mot(fylls, flyger ? 1 : 0, 10, dt);
      for (let i = 0; i < 26; i++) { const k = i / 26, a = forr[Math.min(12, Math.floor(k * 12.9))]; svans.satt(i, a[0] + (slump(i, 3) - 0.5) * r * 0.7 * k * 2, a[1] + (slump(i, 5) - 0.5) * r * 0.7 * k * 2, a[2] - 0.1, r * (1.15 - k) * 0.95, i % 3 ? '#ffb63c' : '#ffe58a', fylls * (1 - k) * 0.42); }
      svans.klart();
      // Strålen från taket, med damm som dansar.
      const lyser = klar ? 0.5 : sover ? 1 : 0.42;
      ray.u.styrka.value = mot(ray.u.styrka.value, lyser * 0.5, 3, dt);
      ray.u.tid.value = t;
      flack.scale.setScalar(0.5 + 0.6 * ray.u.styrka.value);
      for (let i = 0; i < 34; i++) { const h = (slump(i, 1) * 9 + t * (0.12 + slump(i, 2) * 0.22)) % 9, a = slump(i, 4) * P * 2 + t * 0.2, w = (0.3 + slump(i, 6) * 1.0) * (1.25 - h / 14); damm.satt(i, D.oga[0] + sin(a) * w, G0 + 0.3 + h, D.oga[2] + cos(a) * w * 0.5, 0.035 + 0.03 * slump(i, 8), '#ffe9b0', ray.u.styrka.value * 1.3 * sin((h / 9) * P)); }
      damm.klart();
      // Ljuset i salen följer bollen. När dörren har smält lyser lamporna upp hela salen.
      const antal = q.tanda.filter(Boolean).length, i_ = klar ? borta : 0;
      if (mz > D.dorr.z + 1) lys(0, x * (1 - i_), y * (1 - i_) + 16.5 * i_, z * (1 - i_) - 359 * i_, (0.5 + storlek * 0.95) * (1 - i_) + i_ * 1.25 + Math.exp(-traff * 6) * 0.5, 5.5 + storlek * 8 + i_ * 9);
      // Runt var och en av hundarna är det alltid lite ljusare, så att de syns tydligt.
      if (!klar) for (const n of [0, 1]) { const h = H[nr[n]]; lys(n + 1, h.x, h.y + 1.7, h.z + 0.5, (0.36 + 0.08 * antal) * mjuk(-h.z, 333, 340), 5.4); }

      // ---------- Speglarna ----------
      const vid = [q.vid(0, 3.2), q.vid(1, 3.2)], halls = q.lage === 'halls';
      speglar.forEach((sp, n) => {
        sp.slag += dt;
        const sid = n ? -1 : 1, till = q.lage === 'flyger' && q.sida === n, kvar = q.kvar(), haller = n === 1 && halls;
        sp.svang.rotation.y = sid * (0.78 - (haller ? 0.12 : 0)) + darr(sp.slag, 13, 3.6) * 0.34 * -sid;
        sp.lut.rotation.x = haller ? -q.sikte * 0.62 : mot(sp.lut.rotation.x, sover ? sin(t * 0.8 + n) * 0.05 : 0, 5, dt);
        sp.lut.scale.setScalar(1 + Math.exp(-sp.slag * 8) * 0.12);
        sp.takt.rita(dt, till && kvar < 1.05 && vid[n], 1 - klam(kvar / 1.05), sp.slag);
        sp.hallring.rita(t, dt, { visa: haller || (n === 1 && q.del === 1 && q.lage === 'flyger' && q.sida === 0), nara: true, haller: haller && H[stor].fast === 'spegeln' });
        sp.knapp.rita(t, dt, !klar && vid[n] && ((till && kvar < 0.75) || haller || (q.lage === 'stiger' && q.tid > N.stiger)), true);
        const d = Math.hypot(H[nr[n]].x - D.platser[n][0], H[nr[n]].z - D.platser[n][1]);
        sp.plats.rita(t, dt, !klar && d > 1.1 && mz < -336, false);
      });
      // Den storas sikte: en rad prickar från spegeln mot lampan som hon pekar på.
      const [sx, sy, sz] = D.speglar[1];
      for (let i = 0; i < 16; i++) { const l = 1.7 + i * 0.62 + ((t * 1.6) % 0.62); sikt.satt(i, sx - cos(q.sikte) * l, sy + sin(q.sikte) * l, sz + 0.25, halls ? 0.12 * (1 - i / 24) : 0, '#ffb52e', halls ? 0.95 * (1 - i / 19) : 0); }
      sikt.klart();
      // ---------- Lamporna ----------
      // De hissas upp i taket innan kameran åker förbi, annars flyger den rakt in i dem.
      const upp = 11 * mjuk((vy.kamera?.position.z ?? 0) - D.lampor[0][2], 15, 6);
      lampor.forEach((l, i) => {
        l.g.position.y = D.lampor[i][1] + upp;
        l.sken.position.y = D.lampor[i][1] + upp;
        const tand = q.tanda[i], traffar = halls && Math.abs(q.vinklar[i] - q.sikte) < N.traff * q.lugnet.marginal;
        l.tand = mot(l.tand, tand ? 1 : 0, 6, dt);
        // Blomman slår ut ur knoppen när strålen träffar.
        l.av.visible = l.tand < 0.5;
        l.av.scale.setScalar(1 - 0.8 * mjuk(l.tand, 0, 0.5));
        l.pa_.visible = l.tand > 0.1;
        l.pa_.scale.setScalar(0.4 + 0.6 * mjuk(l.tand, 0.1, 0.6));
        l.g.rotation.z = sin(t * 1.1 + i * 2) * 0.03 + (l.tand > 0 && l.tand < 1 ? sin(l.tand * P * 2) * 0.16 : 0);
        l.sken.visible = l.tand > 0.02;
        l.sken.scale.setScalar(l.tand * (0.95 + 0.06 * sin(t * 6 + i)));
        l.r.rita(t, dt, { visa: q.del === 1 && !tand && (halls || q.lage === 'flyger'), nara: traffar, haller: false, fyllt: traffar ? 1 : 0 });
      });
      // Den stora ringen runt solen, när båda ska träffa den på en gång.
      sg.position.set(x, y, z + 0.4);
      const s0 = q.lage === 'stiger' && q.tid > N.stiger * 0.7;
      storring.rita(t, dt, { visa: s0, nara: true, haller: false, fyllt: [q.ihop.vantar === liten ? 1 : 0, q.ihop.vantar === stor ? 1 : 0] });

      // ---------- Målningarna och dörren ----------
      const fram = klar || q.lage === 'sol' ? 99 : q.lage === 'stiger' ? 13 : q.returer;
      figurer.forEach((f, i) => {
        const v = fram >= f.vakna;
        vaken[i] = v ? vaken[i] + dt : 0;
        f.f.sover.visible = !v || vaken[i] < 0.24;
        f.f.vaken.visible = v;
        if (!v) return;
        const w = klam(vaken[i] * 1.4), hopp = Math.exp(-vaken[i] * 5) * sin(vaken[i] * 16) * 0.12, a = t * 0.55 + i * 1.7;
        f.f.g.position.set(f.x + sin(a) * f.ga * w, G0 + f.y, DZ + 0.12);
        // De vänder sig som ett papper man viker om: smalare och smalare, och sedan åt andra hållet.
        f.vand += klam((f.ga && Math.cos(a) * f.sida < 0 && vaken[i] > 2 ? -1 : 1) - f.vand, -dt * 9, dt * 9);
        const at = f.vand >= 0 === f.sida > 0, vaxt = mjuk(vaken[i], 0, 0.24), stor = (f.k + ((f.vakna % 3 ? 1.2 : 1.15) - f.k) * w) * (1 + hopp);
        f.f.g.rotation.y = at ? 0 : P;
        f.f.ror(t + i * 0.9, f.fart * w);
        f.f.g.scale.set(stor * Math.max(0.05, Math.abs(f.vand)), stor, stor);
        // Färgen växer fram utanpå den sovande bilden.
        f.f.vaken.scale.setScalar(0.35 + 0.65 * vaxt);
        f.f.vaken.position.z = (at ? 0.07 : -0.07) * (1 - vaxt);
      });
      const lyfter = q.lage === 'sol' ? q.tid / 0.75 : klar ? 1 : 0;
      tecknet.scale.setScalar(1 + (klar ? darr(q.tid, 12, 3) * 0.25 : 0) + (lyfter > 0.8 && !klar ? 0.06 : 0));
      tecknet.rotation.z = klar ? t * 0.35 : 0;
      dorr.smalt(klar ? klam((q.tid - 0.12) / 1.5) : 0);
      const pl = klar ? mjuk(q.tid, 0.35, 2.1) : 0;
      pol.visible = pl > 0.01;
      pol.scale.set(3.1 * pl, 1, 1.5 * pl);
    },
    handelse(_v, h) {
      const { x, y, z } = h;
      if (h.typ === 'oken:retur' || h.typ === 'oken:fangad') { traff = 0; speglar[h.hund === stor ? 1 : 0].slag = 0; vy.puff(x, y, z, '#ffe58a', 9 + (h.nr ?? 0) / 2, 3.4); }
      if (h.typ === 'oken:bollvaknar') { traff = 0; vy.puff(x, y, z, '#fff3b8', 14, 3); }
      if (h.typ === 'oken:lampa') vy.puff(x, y, z, '#ffd46a', 20, 4.4);
      if (h.typ === 'oken:missboll') { vy.puff(x, y, z, '#ffd9a0', 8, 3); skak = 1; }
      if (h.typ === 'oken:stiger') { traff = 0; vy.puff(x, y, z, '#fff3b8', 22, 5); }
      if (h.typ === 'oken:traffad') { traff = 0; speglar.forEach((q) => (q.slag = 0)); vy.puff(x, y, z, '#fff3b8', 34, 7); vy.strale(x, y, z); }
      if (h.typ === 'oken:smalter') { for (const k of [-1, 0, 1]) vy.puff(k * 1.4, G0 + 3.4, D.dorr.z + 1, '#ffc53d', 16, 4.5); vy.strale(x, y, z + 0.6); }
    },
  };
}
