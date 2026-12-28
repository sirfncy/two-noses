import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Bjornen } from '../regler/bjornen';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import { Bjornflock, nackskinnet, vila, type Bjornstallning } from './bjornform';
import type { Kallpensel } from './fjall';
import { SNO, snofarg } from './fjallfarg';
import { Narflock, type Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { Golvtass, paSno } from './fjalltecken';
import { driva, gran } from './fjallvaxt';
import { boll, BRUS, dimma, farga, ihop, pa, ror, sak, slump } from './former';
import { klotfalt, nat, type P3 } from './mjuk';
import { isen, isform } from './repvy';
import { avsno, snonat, studs } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
const narmare = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));

/** Så långt framför käkarna ungens nacke är, så att huvudet går fritt från den stora hundens kind. */
const UT = 0.16;

/** Ett rutnät av snö: varje rad är en linje av punkter, och färgen följer lutningen. */
function snoduk(rader: P3[][]): G {
  const n = rader[0].length, g = new THREE.BufferGeometry(), I: number[] = [];
  for (let i = 0; i < rader.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; I.push(a, a + 1, a + n, a + n, a + 1, a + n + 1); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(rader.flat(2), 3)).setIndex(I);
  g.computeVertexNormals();
  const nn = g.attributes.normal, p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) bland(SNO.skugga, '#ffffff', nn.getY(i) * 1.15 - 0.08 + (brus(p.getX(i) * 1.3, 2, p.getZ(i) * 1.3) - 0.5) * 0.3).toArray(c, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g.toNonIndexed();
}

/** Isbjörnen på platån och allt som hör till henne: ljuset där hon tittar, gömställena, snöhögarna, granen med den tunga grenen och idet. */
export class Bjornvy {
  private b: Bjornen;
  private flock: Bjornflock;
  private hon: Bjornstallning = vila();
  private ungen: Bjornstallning = vila();
  /** När ungen byter mellan munnen och marken: hur långt den har kvar, och hur länge sedan den började. */
  private byte = { mun: false, x: 0, z: 0, t: 1 };
  private ljus: THREE.Mesh;
  private u;
  private hogar: { g: THREE.Group; nu: number; sedan: number }[];
  private ringar;
  private knappar;
  private tassar: Golvtass[][];
  private framme: Golvtass[];
  private ringSkall;
  private knappSkall = new Handlingsknapp('skall', 0.7, 60);
  private ringGren;
  private gren = new THREE.Group();
  private last = new THREE.Group();
  private heap: THREE.Group;
  private svikt = 0;
  private sviktfart = 0;
  private tip = new V3();
  private bollar: Narflock;
  private bollstor = [0, 0];
  private rytt = 9;
  private rytmot = 0;
  private andning = 0;
  private bromsat = 9;
  private yr = 9;
  private droppe = 0;

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const b = (this.b = (vy.v.egna as Fjallet).bjornen), { d } = b, y = d.y;
    this.flock = new Bjornflock(vy, 2);

    // ---------- Snön på platån ----------
    // Kanterna: branta framtill, med en mjuk läpp, och en lång backe ner på baksidan.
    for (const [k, z] of d.kanter.entries()) {
      const rader = [[0.5, -0.4], [0.16, -0.06], [0.05, 0.17], [0.04, 0.33], [-0.05, 0.43], [-0.22, 0.455], [-0.7, 0.33], [-1.4, 0.19], [-2, 0.075], [-2.5, -0.04]].map(([dz, h], r) => Array.from({ length: 58 }, (_, i): P3 => {
        const x = -10.7 + (i / 57) * 21.4, slut = mjukt((10.6 - Math.abs(x)) / 1.6), vag = r < 6 ? 0.11 * Math.sin(x * 0.9 + k * 2) + 0.07 * Math.sin(x * 2.3 + k) + (brus(x * 1.7, k * 3, r * 0.3) - 0.5) * 0.12 : 0;
        return [x, y + h * slut - 0.12 * (1 - slut), z + dz + vag * slut];
      }));
      kall.lagg(z, snoduk(rader));
    }
    // Rampen mot gondolens tak.
    const { x: [rx0, rx1], z: [ra, rb, rc], h } = d.ramp;
    kall.lagg(ra, snoduk(Array.from({ length: 17 }, (_, i) => {
      const f = i / 16, z = mot(ra + 0.5, rc - 0.1, f), hojd = klam((ra - z) / (ra - rb)) * h, ner = i === 16 ? 1.3 : 0;
      return Array.from({ length: 19 }, (_, j): P3 => { const x = mot(rx0 - 0.75, rx1 + 0.75, j / 18), kant = mjukt(Math.min(x - rx0 + 0.75, rx1 + 0.75 - x) / 0.72); return [x + (brus(x, z, 4) - 0.5) * 0.1 * (1 - kant), y + 0.012 + hojd * kant - 0.1 * (1 - kant) - ner * (0.2 + kant), z]; });
    })));
    // Vallarna som leder in mot linbanan: vinden har slipat dem till långa, ojämna ryggar.
    d.vallar.forEach(([[x0, z0], [x1, z1]], n) => {
      const langd = Math.hypot(x1 - x0, z1 - z0), [ux, uz] = [(x1 - x0) / langd, (z1 - z0) / langd];
      kall.lagg((z0 + z1) / 2, snoduk(Array.from({ length: 13 }, (_, r) => {
        const v = 1 - (r / 12) * 2;
        return Array.from({ length: 40 }, (_, i): P3 => {
          const f = -0.05 + (i / 39) * 1.1, slut = mjukt(Math.min(f + 0.05, 1.05 - f) * langd * 0.9), hojd = (1.32 + 0.3 * Math.sin(f * langd * 0.8 + n * 2) + 0.2 * Math.sin(f * langd * 1.9 + n)) * slut, topp = 0.22 * Math.sin(f * langd * 0.7 + n), ut = Math.sign(v) * Math.abs(v) ** 0.8 * (0.82 + 0.16 * Math.sin(f * langd * 1.3 + n * 4)) * (0.35 + 0.65 * slut) + topp * (1 - v * v);
          return [x0 + ux * f * langd - uz * ut, y - 0.1 + hojd * (1 - Math.abs(v) ** 2.6) + 0.1 * (1 - v * v), z0 + uz * f * langd + ux * ut];
        });
      })));
    });
    // Idet: en rund driva med en mörk öppning.
    const { ide } = d, ut = [Math.sin(ide.vinkel), Math.cos(ide.vinkel)], kulle = klotfalt([[[0, 0.35, 0], [0, 0.62, 0], ide.r * 1.02, ide.r * 0.86, 0.3], [[-0.9, 0.1, -0.5], [-0.9, 0.1, -0.5], 0.8, 0.8, 0.4], [[0.7, 0.05, -0.9], [0.7, 0.05, -0.9], 0.85, 0.85, 0.4]]), gang = klotfalt([[[0, 0.32, 0], [ut[0] * 2.2, 0.36, ut[1] * 2.2], 0.6, 0.7, 0.1]]);
    const idet = nat((x, y_, z) => Math.max(kulle(x, y_, z), -gang(x, y_, z)), [[-2.2, -0.1, -2.2], [2.2, 1.9, 2.2]], 0.12).toNonIndexed();
    kall.lagg(ide.z, pa(farga(idet, (x, y_, z) => { const djup = -gang(x, y_, z), langs = x * ut[0] + z * ut[1]; return djup > -0.07 && langs < 1.35 ? bland('#1d2a5c', '#5d7fc4', langs * 0.75) : bland(SNO.mellan, '#ffffff', y_ * 0.8 + 0.1); }), ide.x, y, ide.z));
    // Smått runt om: drivor vid blocken. Granarna längs kanten står i `GRANAR` i banfilen.
    for (const [x, z, r] of d.block.slice(0, 3)) kall.lagg(z, pa(driva(r * 1.7, 0.3, r * 1.4, Math.round(z)), x, y, z + 0.1));

    // ---------- Isblocken, granen och högarna ----------
    const block = isen(ihop(d.block.slice(0, 3).map(([x, z, r], i) => {
      const s = i === 1 ? -1 : 1, form = isform([[[-0.3 * s, 0.3, 0], [-0.22 * s, 1, -0.05], r * 0.72, r * 0.5, 0.3], [[0.36 * s, 0.2, 0.06], [0.42 * s, 0.72, 0.02], r * 0.62, r * 0.42, 0.25], [[0, 0.1, 0.2], [0, 0.3, 0.2], r * 0.72, r * 0.6, 0.3], [[-0.1 * s, 1.1, -0.05], [-0.16 * s, 1.2, -0.04], r * 0.42, r * 0.36, 0.2]], [[-1.3, -0.15, -1.2], [1.3, 1.9, 1.2]], 0.13);
      return pa(form.index ? form.toNonIndexed() : form, x, y, z);
    })));
    vy.lagg(block, 0, 0, 0);
    Object.assign(vy.bitar.at(-1)!, { z: d.block[0][1] - 3, d: 12 });
    for (const [i, [x, z]] of d.block.slice(0, 3).entries()) kall.lagg(z, pa(driva(0.62, 0.3, 0.55, i + 90), x - (i === 1 ? -0.2 : 0.2), y + 1.48, z));
    const [gx, gz] = d.gran.stam;
    kall.lagg(gz, ...gran(5, 57, 5).map((g) => pa(g, gx, y - 0.08, gz, [0, 1, 0])), pa(driva(1.3, 0.3, 1.2, 57), gx, y, gz));
    this.byggGren();
    // Högen där snön från grenen dunsar ner. Den växer lite varje gång.
    const [hx, hz, hr] = d.block[3];
    this.heap = avsno(snonat([[[0, 0.1, 0], [0, 0.42, 0], hr * 1.02, hr * 0.62, 0.3], [[0.5, 0.05, 0.3], [0.5, 0.2, 0.3], 0.5, 0.4, 0.3], [[-0.45, 0.05, 0.35], [-0.4, 0.25, 0.3], 0.5, 0.42, 0.3], [[-0.2, 0.2, -0.5], [-0.1, 0.5, -0.3], 0.5, 0.4, 0.3]], [[-1.5, -0.1, -1.5], [1.5, 1.4, 1.5]], 0.12));
    vy.lagg(this.heap, hx, y, hz);
    // Den lösa snön att rulla sig i.
    this.hogar = d.hogar.map(([x, z], n) => {
      const g = avsno(snonat([[[0, 0, 0], [0, 0.16, 0], 0.86, 0.6, 0.3], [[0.6, -0.05, 0.3], [0.5, 0.1, 0.25], 0.5, 0.36, 0.3], [[-0.62, -0.05, -0.1], [-0.5, 0.12, -0.1], 0.52, 0.4, 0.3], [[-0.1, -0.05, -0.62], [-0.1, 0.1, -0.5], 0.5, 0.36, 0.3], [[-0.2, -0.05, 0.6], [-0.15, 0.06, 0.5], 0.42, 0.32, 0.3]], [[-1.5, -0.08, -1.4], [1.5, 1, 1.4]], 0.11), 0.04);
      g.rotation.y = n * 2;
      vy.lagg(g, x, y, z);
      return { g, nu: 1, sedan: 9 };
    });

    // ---------- Ljuset där hon tittar ----------
    this.u = { hon: { value: new THREE.Vector4() }, farg: { value: new THREE.Color() }, syns: { value: 0 }, block: { value: d.block.map(([x, z, r]) => new V3(x, z, r)) }, skydd: { value: d.skydd.flat().map(([x, z]) => new THREE.Vector2(x, z)) }, df: dimma.farg, dn: dimma.nara, dl: dimma.langt };
    this.ljus = new THREE.Mesh(new THREE.PlaneGeometry(20.6, 21).rotateX(-P / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: this.u,
      vertexShader: 'varying vec2 vP;varying float vZ;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xz;vec4 m=viewMatrix*w;vZ=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: `${BRUS}uniform vec4 hon;uniform vec3 farg,df,block[4];uniform vec2 skydd[4];uniform float syns,dn,dl;varying vec2 vP;varying float vZ;
void main(){
  vec2 p=vP-hon.xy;float r=length(p),R=${INST.fjall.bjorn.ljus.toFixed(2)};
  if(r>R+.1||syns<.01)discard;
  float a=atan(p.x,p.y)-hon.z;a=abs(atan(sin(a),cos(a)));
  float mjuk=.05+.35/max(r,.6),inne=1.-smoothstep(hon.w-mjuk,hon.w,a);
  // Bakom blocken är det skugga, och där syns ingen.
  vec2 n=p/max(r,.001);float s=1.;
  for(int i=0;i<4;i++){vec2 q=block[i].xy-hon.xy;float t=dot(q,n);s*=1.-step(0.,t)*smoothstep(-.5,.5,r-t)*(1.-smoothstep(block[i].z*.86,block[i].z*1.12,length(q-n*t)));}
  for(int i=0;i<4;i++)s*=smoothstep(1.05,1.5,length(vP-skydd[i]));
  float b=n3(vec3(vP*1.3,2.))*.6+n3(vec3(vP*4.,7.))*.4;
  float styrka=mix(.62,.34,smoothstep(1.,R,r))*(1.-smoothstep(R-.5,R,r+(b-.5)*.5))+.26*smoothstep(R-1.1,R-.45,r+(b-.5)*.4)*(1.-smoothstep(R-.35,R,r));
  float al=styrka*inne*s*(.86+.28*b)*syns*smoothstep(.5,1.6,r);
  if(al<.004)discard;
  gl_FragColor=vec4(mix(farg,df,smoothstep(dn,dl,vZ)),al);
  #include <colorspace_fragment>
}`,
    }));
    // Räknat från platsen där hon vaktar, så att ljuset följer med när banan byggs om.
    this.ljus.position.set(0, y + 0.03, d.hem[1] + 3.3);
    this.ljus.renderOrder = 0;
    vy.rot.add(this.ljus);

    // ---------- Så här gör man ----------
    this.ringar = d.hogar.map(([x, z], n) => paSno(vy.ring(1.3, n ? 'klibb' : 'skall', 'klick', x, y + 0.05, z)));
    this.knappar = d.hogar.map(([x, z], n) => { const q = new Handlingsknapp(n ? 'klibb' : 'skall', 0.72, 60); q.g.position.set(x, y + (n ? 2.5 : 2.1), z - 0.3); vy.rot.add(q.g); return q; });
    this.tassar = d.skydd.map((rad) => rad.map(([x, z], n) => new Golvtass(vy, n ? 'klibb' : 'skall', x, y, z, n ? 1.35 : 1.1)));
    const [sx, sz] = d.skydd[0][0];
    this.ringSkall = paSno(vy.ring(1.1, 'skall', 'klick', sx, y + 0.05, sz));
    this.knappSkall.g.position.set(sx, y + 2.1, sz);
    vy.rot.add(this.knappSkall.g);
    this.ringGren = paSno(vy.ring(1, 'klibb', 'hall', d.gran.spets[0] + 0.72, y + 0.05, d.gran.spets[2] + 0.34));
    this.framme = [new Golvtass(vy, 'skall', d.stopp[0] + 2.2, y, d.stopp[1] - 1.1, 1.15), new Golvtass(vy, 'klibb', d.stopp[0] - 0.4, y, d.stopp[1] - 1.1, 1.35)];

    // Den som blåses i väg blir en snöboll, med nosen och tassarna utanför.
    const klumpig = nat((x, y_, z) => Math.hypot(x, y_, z) - 0.92 - 0.12 * brus(x * 2.2 + 3, y_ * 2.2, z * 2.2), [[-1.15, -1.15, -1.15], [1.15, 1.15, 1.15]], 0.15).toNonIndexed();
    this.bollar = new Narflock(vy, [{ g: farga(klumpig, (x, y_, z) => bland(SNO.mellan, '#ffffff', 0.3 + brus(x * 3, y_ * 3, z * 3) * 0.9)), kant: 0.05, material: snofarg }], 2);
    if (b.lost) this.satt();
  }

  /** Grenen: barr i lager på en kraftig kvist, och ett tungt lass snö ovanpå. Origo är vid stammen och den pekar åt +z. */
  private byggGren() {
    const { d } = this.b, [sx, sz] = d.gran.stam, [tx, ty, tz] = d.gran.spets, L = Math.hypot(tx - sx, tz - sz), barr: G[] = [ror([[0, 0.12, 0], [0, 0.16, L * 0.4], [0.03, 0.06, L * 0.75], [0, -0.1, L]], 0.075, '#6b4a3c', 12, 7)];
    for (let i = 0; i < 13; i++) {
      const f = 0.24 + (i / 12) * 0.74, s = i % 2 ? 1 : -1, bred = (1 - Math.abs(f - 0.45)) * 0.62, z = f * L, y = 0.13 - 0.22 * f * f;
      barr.push(pa(boll(1, (_x, y_) => bland('#1d5058', '#3f9683', 0.45 + y_ * 2), 9), s * bred * 0.42, y - 0.07, z + 0.05, [0.24, s * 0.75, s * 0.32], [0.15, 0.075, bred * 0.72]));
    }
    barr.push(pa(boll(1, '#2f7a6c', 9), 0, -0.12, L * 1.02, [0.4, 0, 0], [0.13, 0.08, 0.26]));
    this.gren.add(sak(ihop(barr), 0.03));
    this.last.add(avsno(snonat([[[0, 0.1, L * 0.3], [0, 0.08, L * 0.62], 0.2, 0.27, 0.16], [[0, 0.06, L * 0.62], [0.02, -0.04, L * 0.95], 0.27, 0.17, 0.16], [[0.2, 0.05, L * 0.5], [0.24, 0, L * 0.7], 0.17, 0.15, 0.14], [[-0.2, 0.05, L * 0.42], [-0.24, 0, L * 0.66], 0.17, 0.15, 0.14]], [[-0.65, -0.35, 0.1], [0.65, 0.5, L + 0.35]], 0.09), 0.035));
    this.gren.add(this.last);
    this.gren.rotation.order = 'YXZ';
    this.gren.rotation.y = Math.atan2(tx - sx, tz - sz);
    this.vy.lagg(this.gren, sx, ty + 0.12, sz);
    this.vy.bitar.at(-1)!.d = 5;
    this.vy.grepp.set('bjorngren', () => ({ p: [this.tip.x, this.tip.y, this.tip.z], r: 0.13, ut: 0.4 }));
  }
  private satt() {
    const { b } = this;
    Object.assign(this.hon, { x: b.x, y: b.d.y, z: b.z, vinkel: b.vinkel, sitter: 1 });
  }

  handelse(h: Handelse) {
    const { d } = this.b, { rok } = this.hundarna, y = d.y;
    if (h.typ === 'fjall:rullasno') {
      const q = this.hogar.reduce((a, c) => (Math.hypot(c.g.position.x - h.x, c.g.position.z - h.z) < Math.hypot(a.g.position.x - h.x, a.g.position.z - h.z) ? c : a));
      q.sedan = 0;
    }
    if (h.typ === 'fjall:vit') for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * P; rok.puff([h.x, h.y, h.z], [Math.sin(a) * 1.5, 0.7, Math.cos(a) * 1.5], 0.26, 0.7, 0.6, 2); }
    if (h.typ === 'fjall:skakar') for (let k = 0; k < 16; k++) { const a = slump(k, 1) * 2 * P, u = 0.7 + slump(k, 2) * 0.8; this.klumpar.kasta([h.x, h.y + 0.1, h.z], [h.x + Math.sin(a) * u, y + 0.05, h.z + Math.cos(a) * u], 0.25 + slump(k, 3) * 0.35, 0.42 + slump(k, 4) * 0.2, 0.05 + slump(k, 5) * 0.06); if (k % 3 === 0) rok.puff([h.x, h.y + 0.2, h.z], [Math.sin(a) * 1.2, 0.5, Math.cos(a) * 1.2], 0.2, 0.6, 0.55, 2); }
    if (h.typ === 'fjall:gren') {
      // Snön rasar från grenen. En del hamnar på den som drog, och resten kastas i väg när grenen fjädrar tillbaka.
      const [dx, dz] = d.gran.duns;
      for (let k = 0; k < 22; k++) { const u = slump(k, 1) * 0.8 + 0.2; this.klumpar.kasta([mot(d.gran.stam[0], this.tip.x, u), this.tip.y + 0.35, mot(d.gran.stam[1], this.tip.z, u)], [dx + (slump(k, 2) - 0.5) * 1.7, y + 0.15, dz + (slump(k, 3) - 0.5) * 1.5], 0.7 + slump(k, 4) * 0.7, 0.42 + slump(k, 5) * 0.22, 0.13 + slump(k, 6) * 0.17); }
      for (let k = 0; k < 14; k++) { const a = slump(k, 7) * 2 * P; rok.puff([this.tip.x + Math.sin(a) * 0.4, this.tip.y + 0.3, this.tip.z + Math.cos(a) * 0.4], [Math.sin(a) * 1.3, 0.2, Math.cos(a) * 1.3], 0.35, 0.9, 0.7, 2.2); rok.puff([dx, y + 0.2, dz], [Math.sin(a) * 2, 0.6 + slump(k, 8), Math.cos(a) * 2], 0.4, 1, 0.65, 2.2); }
      this.yr = 0;
    }
    if (h.typ === 'fjall:ryter') {
      this.rytt = 0;
      this.rytmot = h.nr ?? 0;
      // Snön yr ut från henne åt alla håll.
      for (let k = 0; k < 26; k++) { const a = (k / 26) * 2 * P, u = 3.5 + slump(k, 1) * 2.5; rok.puff([h.x + Math.sin(a) * 0.9, y + 0.15 + slump(k, 2) * 0.5, h.z + Math.cos(a) * 0.9], [Math.sin(a) * u, 0.35, Math.cos(a) * u], 0.45, 0.9 + slump(k, 3) * 0.5, 0.6, 2.6); }
    }
    if (h.typ === 'fjall:blases') for (let k = 0; k < 12; k++) { const a = slump(k, 1) * 2 * P; rok.puff([h.x, h.y, h.z], [Math.sin(a) * 2.4, 0.9, Math.cos(a) * 2.4], 0.4, 0.8, 0.7, 2.4); }
    if (h.typ === 'fjall:snohund' && h.z < -200 && h.z > -290) for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * P, u = 0.8 + slump(k, 1) * 0.7; this.klumpar.kasta([h.x, h.y + 0.5, h.z], [h.x + Math.sin(a) * u, y + 0.05, h.z + Math.cos(a) * u], 0.5, 0.45 + slump(k, 2) * 0.15, 0.12 + slump(k, 3) * 0.12); }
    if (h.typ === 'fjall:galopp') for (let k = 0; k < 5; k++) rok.puff([h.x + (slump(k, 1) - 0.5) * 1.2, y + 0.1, h.z + 0.6], [(slump(k, 2) - 0.5) * 2, 0.9, 1.8], 0.4, 0.7, 0.6, 2.2);
    if (h.typ === 'fjall:bjornsteg') rok.puff([h.x, y + 0.06, h.z], [0, 0.25, 0.1], 0.3, 0.5, 0.35, 1.8);
    if (h.typ === 'fjall:bromsar') this.bromsat = 0;
  }

  rita(t: number, dt: number) {
    const { b, vy } = this, { d } = b, v = vy.v, film = vy.film, L = v.med('skall'), S = v.med('klibb'), liten = v.hundar[L], stor = v.hundar[S];
    const nara = b.z < Narflock.fram + 26 && b.z > Narflock.bak - 8 || (d.hem[1] < Narflock.fram + 26 && d.hem[1] > Narflock.bak - 8);
    this.rytt += dt;
    this.bromsat += dt;
    this.yr += dt;
    this.andning += dt * (b.lage === 'jagar' ? 9 : b.lage === 'lugn' && b.tid < 5 ? 5 : 2);
    this.flock.borja();
    this.bollar.borja();
    if (nara) this.bjornen(t, dt), this.barnet(t, dt);
    this.ljuset(dt, nara);

    // Den tunga grenen.
    const drar = stor.fast === 'bjorngren', mal = b.drag * 0.42 + 0.1 * b.sno;
    this.sviktfart += ((mal - this.svikt) * (drar ? 160 : 210) - this.sviktfart * (drar ? 18 : 5)) * Math.min(dt, 0.033);
    this.svikt += this.sviktfart * Math.min(dt, 0.033);
    this.gren.rotation.x = this.svikt + Math.sin(t * 0.8) * 0.01;
    const l = b.sno, vid = Math.hypot(d.gran.spets[0] - d.gran.stam[0], d.gran.spets[2] - d.gran.stam[1]);
    this.last.scale.set(Math.max(0.02, 0.35 + 0.65 * l), Math.max(0.02, l), Math.max(0.02, 0.5 + 0.5 * l));
    this.last.visible = l > 0.04;
    this.tip.set(0, -0.1, vid).applyEuler(this.gren.rotation).add(this.gren.position);
    // Mer snö dråsar ner från de övre grenarna tills lasset är fullt igen.
    if (nara && l < 0.95 && !b.lost) for (this.droppe += dt * 7; this.droppe > 1; this.droppe--) {
      const k = Math.floor(t * 97) % 977, u = 0.35 + slump(k, 1) * 0.55, x = mot(d.gran.stam[0], this.tip.x, u), z = mot(d.gran.stam[1], this.tip.z, u);
      this.klumpar.kasta([mot(d.gran.stam[0], x, 0.7), d.y + 2.6 + slump(k, 2) * 0.5, mot(d.gran.stam[1], z, 0.7)], [x, this.gren.position.y + 0.1, z], 0.08, 0.38, 0.09 + slump(k, 3) * 0.07);
    }
    this.heap.scale.set(1, 1 + 0.16 * (this.yr < 6 ? studs(this.yr - 0.45, 12) * (1 - mjukt((this.yr - 4) / 2)) : 0), 1);
    this.hogar.forEach((q) => {
      q.sedan += dt;
      // Den som rullar sig plattar till högen, och så blåser den ihop sig igen.
      const h = q.sedan < 9 ? 1 - 0.55 * mjukt(q.sedan / 0.35) * (1 - mjukt((q.sedan - 2.2) / 3)) : 1;
      q.g.scale.set(1 + (1 - h) * 0.3, h, 1 + (1 - h) * 0.3);
    });
    ([L, S] as const).forEach((i) => {
      const h = v.hundar[i];
      if (b.rullar[i] > 0 && b.rullar[i] < INST.fjall.bjorn.rullar - 0.1) { const k = Math.floor(t * 60) % 991, a = slump(k, 1) * 2 * P; if (k % 2 === 0) this.hundarna.rok.puff([h.x, h.y + 0.1, h.z], [Math.sin(a) * 1.6, 1 + slump(k, 2), Math.cos(a) * 1.6], 0.22 + slump(k, 3) * 0.2, 0.6, 0.6, 2); if (k % 3 === 0) this.klumpar.kasta([h.x, h.y + 0.1, h.z], [h.x + Math.sin(a) * 1.3, d.y, h.z + Math.cos(a) * 1.3], 0.6, 0.5, 0.07 + slump(k, 4) * 0.08); }
      // När hunden landar faller snön av den på ett ögonblick, i stället för i en enda bild.
      const s = (this.bollstor[i] = b.boll[i] ? (i === S ? 0.74 : 0.5) * mjukt(0.25 + b.boll[i] / 0.35) : Math.max(0, this.bollstor[i] - dt * 5));
      if (s < 0.03) return;
      const m = new THREE.Matrix4().compose(new V3(h.x, h.y + (i === S ? 0.55 : 0.36), h.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(h.snurr ?? 0, 0.4, 0)), new V3(s, s, s));
      this.bollar.lagg(h.z, m);
      if (Math.floor(t * 60) % 2 === 0) this.hundarna.rok.puff([h.x, h.y + 0.2, h.z], [0, 0.4, 0], 0.32, 0.7, 0.5, 2);
    });
    this.flock.klar();
    this.bollar.klar();

    // ---------- Så här gör man ----------
    const pa_ = (h: { y: number }) => Math.abs(h.y - d.y) < 2, borjat = !film && !b.lost && nara;
    ([[L, 0], [S, 1]] as const).forEach(([i, n]) => {
      const h = v.hundar[i], [x, z] = d.hogar[n], visa = borjat && pa_(h) && !b.natt[i] && b.vit[i] < 0.4 && !b.rullar[i] && !b.boll[i] && h.z > d.hogar[0][1] - 6, vidhog = Math.hypot(h.x - x, h.z - z) < d.hogR + 0.7;
      this.ringar[n].rita(t, dt, { visa, nara: vidhog });
      this.knappar[n].rita(t, dt, visa && Math.hypot(h.x - x, h.z - z) < 5, vidhog);
      const o = v.hundar[n ? L : S], jagad = b.lage === 'reser' || b.lage === 'jagar' || b.forbi(), fri = b.lage === 'lockad' && b.lock && b.lock.i !== i;
      this.tassar[0][n].rita(t, dt, borjat && pa_(h) && (b.natt[i] ? b.natt[i] === 1 && !b.iSkydd(h, 0, i) && h.z > d.skydd[0][0][1] : b.vit[i] > 0.4) && !b.rullar[i]);
      this.tassar[1][n].rita(t, dt, borjat && !jagad && b.natt[i] === 1 && !!fri && pa_(o));
      this.framme[n].rita(t, dt, borjat && jagad && !b.undan(i) && !v.hundar[i].bubbla);
    });
    const locka = borjat && b.natt[L] === 1 && b.natt[S] === 1 && b.lage !== 'reser' && b.lage !== 'ryter' && !(b.lage === 'lockad' && b.lock && b.lock.kvar > 1.6), hos = b.iSkydd(liten, 0, L);
    this.ringSkall.rita(t, dt, { visa: locka, nara: hos });
    this.knappSkall.rita(t, dt, locka && hos, hos);
    this.ringGren.rita(t, dt, { visa: borjat && b.natt[S] === 2 && b.natt[L] === 1 && !b.forbi() && b.sno > 0.6, nara: Math.hypot(stor.x - d.gran.spets[0], stor.z - d.gran.spets[2]) < 2.2, haller: drar });
  }

  /** Ljuset följer hennes blick. När hon anar något blir det rödare, och när hon ryter eller springer är det borta. */
  private ljuset(dt: number, nara: boolean) {
    const { b, u } = this, visa = nara && !b.lost && (b.lage === 'vaktar' || b.lage === 'lockad'), m = Math.max(...b.marker);
    u.syns.value += ((visa ? 1 : 0) - u.syns.value) * Math.min(1, dt * 7);
    u.hon.value.set(b.x, b.z, b.blick, b.halva);
    u.farg.value.set('#fff0cf').lerp(new THREE.Color('#ff5a4d'), mjukt(m * 1.15));
    this.ljus.visible = u.syns.value > 0.01;
  }

  private bjornen(t: number, dt: number) {
    const { b, hon: s } = this, { d } = b, mjuk = (nu: number, till: number, fart: number) => nu + (till - nu) * Math.min(1, dt * fart), jagar = b.lage === 'jagar', slar = b.pose === 'reser' && b.egen, reser = b.lage === 'reser' || slar, sitter = b.lost && b.tid > 1.1 && b.fart < 0.05 && b.pose === 'sitter', framme = b.lage === 'lockad' && b.fart < 0.5;
    s.x = b.x;
    s.z = b.z;
    s.y = d.y;
    s.vinkel += narmare(b.vinkel - s.vinkel) * Math.min(1, dt * 14);
    const farten = b.fart, spring = jagar || (b.lost && farten > 2.5);
    s.fas += (farten * dt) / (spring ? 3.4 : 1.5);
    s.gar = mjuk(s.gar, klam(farten / (spring ? 4 : 1)), 8);
    s.galopp = mjuk(s.galopp, spring ? 1 : 0, 6);
    // Inför varje slag på muren reser hon sig, och sedan faller hon framåt med hela sin tyngd.
    const { hemtid } = (this.vy.v.egna as Fjallet).ungen, slag = slar ? INST.fjall.unge.hem.slag.some((q) => hemtid > q - 0.55 && hemtid < q - 0.07) : false;
    s.reser = mjuk(s.reser, slar ? (slag ? 1 : 0) : reser && b.tid > 0.12 ? 1 : 0, slar ? (slag ? 9 : 16) : reser ? 7 : 6);
    s.sitter = mjuk(s.sitter, sitter ? 1 : 0, 3);
    s.andas = this.andning;
    // Vart huvudet pekar: dit hon tittar, eller mot den hon ryter åt.
    const ryter = this.rytt < (this.rytmot === 1 ? 1.15 : 0.95) ? Math.sin(klam(this.rytt / (this.rytmot === 1 ? 1.15 : 0.95)) * P) ** 0.55 : 0, blick = b.lage === 'vaktar' || b.lage === 'lockad' ? b.blick : b.lost ? Math.atan2(this.ungen.x - b.x, this.ungen.z - b.z) * +(b.tid > 5 && Math.sin(t * 0.5) > 0) + b.vinkel * +!(b.tid > 5 && Math.sin(t * 0.5) > 0) : Math.atan2(b.mot[0] - b.x, b.mot[2] - b.z);
    // Går hon och nosar har hon huvudet nere vid snön, och tittar upp när hon vänder.
    const nosar = b.lage === 'vaktar' ? mjukt(0.5 + Math.sin(t * 1.1) * 1.1) * (1 - mjukt(Math.max(...b.marker) * 3)) : framme ? 0.75 + 0.25 * Math.sin(t * 5) : 0;
    s.vrid = mjuk(s.vrid, klam(narmare(blick - b.vinkel), -1.15, 1.15) * (1 - nosar * 0.45), 5);
    s.nick = mjuk(s.nick, ryter ? -0.42 * ryter : b.pose === 'nosar' ? 0.7 + 0.08 * Math.sin(t * 7) : nosar * 0.75 + (b.lost && b.tid > 1.5 ? 0.1 : 0), 9);
    s.gap = mjuk(s.gap, Math.max(ryter, jagar ? 0.35 + 0.2 * Math.sin(t * 9) : b.lost && b.tid < 7 && b.tid > 1 ? 0.28 + 0.12 * Math.sin(t * 6) : 0), 16);
    s.upp = mjuk(s.upp, ryter && this.rytmot !== 1 ? 0.12 * ryter : 0, 9);
    s.sjunk = mjuk(s.sjunk, framme ? 0.1 : b.lost && b.fart > 0.3 && this.bromsat < 1 ? 0.2 : 0, 6);
    const nos = this.flock.lagg(s);
    // Andedräkten syns i kylan, och när hon ryter kommer det ett helt moln.
    const k = Math.floor(t * 60);
    if (ryter > 0.4 && k % 2 === 0) { const a = b.vinkel + s.vrid; this.hundarna.rok.puff([nos.x, nos.y, nos.z], [Math.sin(a) * 4.5 + (slump(k % 91, 1) - 0.5) * 1.6, 0.3 + slump(k % 91, 2) * 0.7, Math.cos(a) * 4.5], 0.22, 0.7, 0.55, 3.2); }
    else if (Math.sin(this.andning) > 0.96 && k % 3 === 0) { const a = b.vinkel + s.vrid; this.hundarna.rok.puff([nos.x, nos.y, nos.z], [Math.sin(a) * 0.9, 0.35, Math.cos(a) * 0.9], 0.13, 1, 0.42, 2.4); }
    // Hon bromsar så att snön sprutar.
    if (this.bromsat < 0.5) for (let j = 0; j < 2; j++) { const q = slump(k % 97, j); this.hundarna.rok.puff([b.x + (q - 0.5) * 1.6, d.y + 0.12, b.z - 0.7], [(q - 0.5) * 3, 1.4, -2.6], 0.42, 0.8, 0.65, 2.4); }
  }

  /** Ungen: på flaket, i den storas mun, på rymmen eller hemma hos mamma. Var den är säger `bjornungen.ts`. */
  private barnet(t: number, dt: number) {
    const { ungen: s } = this, q = (this.vy.v.egna as Fjallet).ungen, { unge: u } = q, mjuk = (nu: number, till: number, fart: number) => nu + (till - nu) * Math.min(1, dt * fart);
    const dx = u.x - s.x, dz = u.z - s.z, fart = s.x ? klam(Math.hypot(dx, dz) / Math.max(dt, 0.004), 0, 6) : 0, bars = u.lage === 'mun' || (u.lage === 'lyfts' && u.tid > 0.3), radd = u.lage === 'flaket' && u.radd > 0, ledsen = u.lage === 'mun' && u.humor < INST.fjall.unge.ledsen, skrattar = u.skratt < 1.3;
    s.skala = 0.42;
    s.huvud = 1.42;
    const mun = this.vy.munnar[this.vy.v.med('klibb')], i_mun = bars && mun.lengthSq() > 1, B = this.byte;
    const [a, o] = this.vy.v.hundar, van = Math.hypot(a.x - s.x, a.z - s.z) < Math.hypot(o.x - s.x, o.z - s.z) ? a : o;
    // På flaket tittar den mot hundarna när de kommer, annars mot sin mamma. I munnen hänger den tvärs över, annars hamnar bakdelen inne i bröstet på den som bär.
    const mot_ = u.lage === 'flaket' ? (Math.hypot(van.x - s.x, van.z - s.z) < 7 ? van : this.b) : null, mal = mot_ ? Math.atan2(mot_.x - s.x, mot_.z - s.z) : u.lage === 'hemma' && fart < 0.2 ? Math.atan2(this.b.x - s.x, this.b.z - s.z) + 0.7 : u.vinkel + (bars ? P / 2 : 0);
    s.vinkel += narmare(mal - s.vinkel) * Math.min(1, dt * (bars ? 18 : 6));
    s.reser = mjuk(s.reser, bars ? 0.62 + (ledsen ? 0.16 * Math.sin(t * 13) : 0.04 * Math.sin(t * 2.4)) : 0, bars ? 14 : 8);
    // Den hänger i den storas mun, precis där tänderna håller i nackskinnet, med magen ner och tassarna dinglande. Är den ledsen sprattlar den.
    const [fram, hogt] = i_mun ? nackskinnet(s) : [0, 0], mx = i_mun ? mun.x - Math.sin(s.vinkel) * fram + Math.sin(u.vinkel) * UT : u.x, mz = i_mun ? mun.z - Math.cos(s.vinkel) * fram + Math.cos(u.vinkel) * UT : u.z;
    // När den tas i munnen eller ställs ner byter den plats. Då glider den dit från där den var, den hoppar aldrig.
    if (s.x && i_mun !== B.mun) (B.x = s.x - mx), (B.z = s.z - mz), (B.t = 0);
    B.mun = i_mun;
    B.t = Math.min(1, B.t + dt / 0.24);
    const kvar = 1 - mjukt(B.t);
    s.x = mx + B.x * kvar;
    s.z = mz + B.z * kvar;
    s.y = mjuk(s.y || u.y, (i_mun ? mun.y - hogt - 0.04 : u.y) + (!bars && skrattar ? 0.1 * Math.abs(Math.sin(u.skratt * 11)) : 0), bars ? 30 : 14);
    const gar = u.lage === 'rymmer' || u.lage === 'hemma' ? klam(fart / 1.5) : ledsen ? 1 : 0;
    s.fas += u.lage === 'rymmer' || u.lage === 'hemma' ? (fart * dt) / 0.62 : ledsen ? dt * 4.2 : 0;
    s.gar = mjuk(s.gar, gar, 8);
    s.galopp = mjuk(s.galopp, u.lage === 'rymmer' && fart > 1.5 ? 0.8 : 0, 8);
    s.sitter = mjuk(s.sitter, u.lage === 'marken' || u.lage === 'flaket' || (u.lage === 'hemma' && fart < 0.2) ? 1 : 0, 6);
    s.andas = t * 3;
    const gnyr = radd ? 0.55 + 0.45 * Math.sin(t * 7) : u.lage === 'flaket' || u.lage === 'marken' || ledsen ? Math.max(0, Math.sin(t * 2.6)) ** 3 : 0;
    s.vrid = mjuk(s.vrid, radd ? Math.sin(t * 9) * 0.3 : bars ? Math.sin(t * (ledsen ? 9 : 1.7)) * (ledsen ? 0.35 : 0.2) : Math.sin(t * 0.9) * 0.35, 10);
    s.nick = mjuk(s.nick, skrattar ? -0.35 + 0.12 * Math.sin(u.skratt * 22) : gnyr * -0.35 + 0.05 * Math.sin(t * 1.7), 12);
    s.gap = mjuk(s.gap, skrattar ? 0.75 : gnyr * 0.6, 14);
    this.flock.lagg(s);
  }
}
