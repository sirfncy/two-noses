import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import { kurva } from '../regler/fjallvagar';
import type { BageLage } from '../regler/norrsken';
import type { Handelse } from '../regler/varld';
import { varmtsken, type Kallpensel } from './fjall';
import { KONTUR, NORR, styrka } from './fjallfarg';
import { Narflock } from './fjallflock';
import { skenet } from './fjalljus';
import { driva, klump } from './fjallvaxt';
import { BRUS, dimma, farga, kontur, konturform, pa, tiden } from './former';
import type { P3 } from './mjuk';
import { Visare } from './pilar';
import { paSno } from './fjalltecken';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, V3 = THREE.Vector3, UPP = new V3(0, 1, 0);
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;

/** Så många rader längs ett band och punkter tvärs över. De första raderna går från knuten till kanten. */
const RADER = 84, TVARS = 9, FORE = 8;
const SVEP = 'uniform vec3 df,f1,f2;uniform float tid,dn,dl,syns,lang;varying vec2 vB;varying vec2 vL;varying float vZ;\n';
const HORN = 'attribute vec2 band,ljus;varying vec2 vB,vL;varying float vZ;void main(){vB=band;vL=ljus;vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}';
/** Bandet: genomskinligt och böljande tills det lyser fast, och då en väg av ljus med vita kanter. */
const VAGEN = `${BRUS}${SVEP}
void main(){
  // Längst bort är vägen rund.
  float e_=clamp((lang-vB.x)/1.2,0.,1.),v=abs(vB.y)/max(.02,sqrt(1.-(1.-e_)*(1.-e_))),stral=n3(vec3(vB.x*1.7,vB.y*1.2,tid*.32)),flod=n3(vec3(vB.x*.75-tid*.9,vB.y*2.2,3.));
  vec3 bas=mix(f1,f2,smoothstep(.1,.9,.5+.5*sin(vB.x*.42+tid*.25)+(stral-.5)*.5));
  // Luft: strålar tvärs över, mjuka i kanten.
  float a=(.2+.42*stral*stral)*(1.-smoothstep(.62,1.,v));
  vec3 c=bas;
  // Fast mark: tätt ljus med vita kanter och stråk som flyter framåt.
  float n=n3(vec3(vB.x*2.6,vB.y*3.,tid*.2)),fast=smoothstep(.38,.62,vL.x+(n-.5)*.35);
  float kant=smoothstep(.8,.86,v)*(1.-smoothstep(.95,1.,v)),hel=1.-smoothstep(.965,1.,v);
  vec3 ljus=mix(bas*.86,vec3(1.),.16+.3*smoothstep(.55,.85,flod)*(1.-v*.6));
  // Små korn av stjärnljus följer med.
  vec3 k=vec3(vB.x*2.2-tid*.5,vB.y*3.4,7.),ki=floor(k);float kh=h3(ki),kd=length((fract(k).xy-vec2(.3+.4*h3(ki+3.),.3+.4*h3(ki+5.)))*vec2(1.,1.2));
  ljus=mix(ljus,vec3(1.),step(.8,kh)*(1.-smoothstep(.07,.16,kd)));
  ljus=mix(ljus,vec3(1.),kant*.9);
  ljus=mix(ljus,vec3(1.,1.,.94),vL.y*.7);
  c=mix(c,ljus,fast);
  a=mix(a,.95*hel,fast);
  // Där ljuset just tar slut glöder kanten.
  float grans=fast*(1.-fast)*4.;c=mix(c,vec3(1.),grans*.8);a=max(a,grans*.8*hel);
  a*=syns;
  if(a<.008)discard;
  c=mix(c,df,smoothstep(dn,dl,vZ)*.85);
  gl_FragColor=vec4(c,a);
  #include <colorspace_fragment>
}`;
/** Ridån under vägen: strålar som rinner neråt och tonar bort i tomma luften. */
const RIDAN = `${BRUS}${SVEP}
void main(){
  float upp=step(vB.y,-.0001),d=abs(vB.y),stral=n3(vec3(vB.x*2.3,tid*.3,1.+upp))*.6+n3(vec3(vB.x*6.,tid*.5,4.))*.4;
  if(upp>.5){
    // Små strålar längs kanterna, som växer när vägen lyser.
    float a=pow(1.-d,1.5)*smoothstep(.3,.7,stral)*vL.x*.8*syns*smoothstep(0.,1.4,lang-vB.x);
    if(a<.006)discard;
    gl_FragColor=vec4(mix(mix(f1,vec3(1.),.35),f2,d),a*(1.-smoothstep(dn,dl,vZ)*.9));
    #include <colorspace_fragment>
    return;
  }
  vec3 c=mix(f1,f2,smoothstep(.05,.8,d+(stral-.5)*.4));
  float a=pow(1.-d,1.7)*smoothstep(.26,.75,stral+(.5-d)*.35)*(.3+.42*vL.x)*syns;
  a*=1.-smoothstep(dn,dl,vZ)*.9;
  if(a<.006)discard;
  gl_FragColor=vec4(c*1.05,a);
  #include <colorspace_fragment>
}`;

/** Ett band av norrsken: en ridå på himlen som lägger sig ner och blir en väg. */
class Band {
  private vag: THREE.Mesh;
  private rida: THREE.Mesh;
  private skugga: THREE.Mesh;
  private u;
  private ljus: Float32Array;
  private puls: Float32Array;
  private ner: number;
  readonly fram: THREE.Vector3[] = Array.from({ length: RADER }, () => new V3());
  constructor(private vy: Varldsvy, readonly q: BageLage, private nr: number) {
    const [f1, f2] = NORR[nr % NORR.length], geo = (rader: number, tvars: number) => {
      const g = new THREE.BufferGeometry(), I: number[] = [], n = rader * tvars;
      for (let i = 1; i < rader; i++) for (let j = 1; j < tvars; j++) { const a = i * tvars + j; I.push(a - tvars - 1, a - tvars, a - 1, a - 1, a - tvars, a); }
      for (const [namn, d] of [['position', 3], ['normal', 3], ['band', 2], ['ljus', 2]] as const) g.setAttribute(namn, new THREE.BufferAttribute(new Float32Array(n * d), d));
      for (let i = 0; i < n; i++) g.attributes.normal.setXYZ(i, 0, 1, 0);
      return g.setIndex(I);
    };
    this.u = { df: dimma.farg, dn: dimma.nara, dl: dimma.langt, tid: tiden, syns: { value: 1 }, lang: { value: 1 }, f1: { value: new THREE.Color(f1) }, f2: { value: new THREE.Color(f2) } };
    const mat = (fragmentShader: string) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: HORN, fragmentShader });
    this.vag = new THREE.Mesh(geo(RADER, TVARS), mat(VAGEN));
    this.rida = new THREE.Mesh(geo(RADER * 3, 3), mat(RIDAN));
    // Tre ridåer i samma form: en under vägen och en längs varje kant. Där de möts ritas ingenting.
    this.rida.geometry.setIndex([...this.rida.geometry.index!.array].filter((_, k, a) => { const rad = Math.floor(Math.min(...a.slice(k - (k % 3), k - (k % 3) + 3)) / 3); return rad % RADER !== RADER - 1; }));
    // Hundarnas skuggor faller på ljuset.
    this.skugga = new THREE.Mesh(this.vag.geometry, new THREE.ShadowMaterial({ opacity: 0.34, color: '#143a78', depthWrite: false }));
    this.skugga.receiveShadow = true;
    this.rida.renderOrder = 2;
    this.vag.renderOrder = 3;
    this.skugga.renderOrder = 4;
    for (const m of [this.rida, this.vag, this.skugga]) (m.frustumCulled = false), vy.rot.add(m);
    const n = Math.max(...q.bitar.map((b) => b.length));
    this.ljus = new Float32Array(n);
    this.puls = new Float32Array(n);
    this.ner = q.klar ? 1 : 0;
  }
  /** En ton: biten under tassen lyser till. */
  ton(k: number) {
    this.puls[k] = 1;
  }
  get nere() {
    return this.ner;
  }
  rita(t: number, dt: number, ska: boolean) {
    const { q, ljus, puls, vag, rida } = this, { d } = q, a0 = d.knut, slut = d.vagar[0].at(-1)!, nara = a0[2] < Narflock.fram + 6 && slut[2] - 6 < Narflock.fram && a0[2] > Narflock.bak - 6;
    this.vag.visible = this.rida.visible = nara;
    this.skugga.visible = nara && q.nere > 0.25;
    this.ner = klam(this.ner + (q.klar || q.haller || q.nere > 0.25 ? dt / 0.75 : -dt / 1.3));
    if (!nara) return;
    const n = q.bitar[0].length, liten = this.vy.v.hundar[this.vy.v.med('skall')], sikte = q.sikte, blekt = q.klar || q.haller ? 1 : q.nere > 0.72 ? 0.8 : q.nere > 0.48 ? 0.6 : 0.42;
    const bitar = q.bitar[Math.round(sikte)] ?? q.bitar[0];
    bitar.forEach((b, k) => {
      const l = Math.hypot(b.a[0] - liten.x, b.a[2] - liten.z);
      ljus[k] += ((b.fast > 0 ? blekt : 0) - ljus[k]) * Math.min(1, (dt * (b.fast > 0 ? 26 : 7)) / (1 + (q.klar ? 0.4 : 0.55) * l));
      puls[k] = Math.max(0, puls[k] - dt * 2.1);
    });
    const K = new V3(a0[0], a0[1] + 0.62, a0[2]), bort = new V3(slut[0] - a0[0], 0, slut[2] - a0[2]), L = bort.length(), h0 = bort.clone().normalize(), tvar0 = new V3(-h0.z, 0, h0.x);
    this.u.lang.value = L;
    const c = new V3(), w = new V3(), ny = new V3(), S = new V3(), W = new V3(), pv = vag.geometry.attributes.position as THREE.BufferAttribute, bv = vag.geometry.attributes.band as THREE.BufferAttribute, lv = vag.geometry.attributes.ljus as THREE.BufferAttribute, pr = rida.geometry.attributes.position as THREE.BufferAttribute, br = rida.geometry.attributes.band as THREE.BufferAttribute, lr = rida.geometry.attributes.ljus as THREE.BufferAttribute;
    const vagen = (f: number, ut: THREE.Vector3) => { const a = kurva(d.vagar[0], f); if (d.vagar[1] && sikte > 0) { const b = kurva(d.vagar[1], f); return ut.set(mot(a[0], b[0], sikte), mot(a[1], b[1], sikte), mot(a[2], b[2], sikte)); } return ut.set(...a); };
    const start = vagen(0, new V3()), nasta = vagen(0.02, new V3()).sub(start).setY(0).normalize();
    for (let i = 0; i < RADER; i++) {
      const g = (i - FORE) / (RADER - 1 - FORE), f = Math.max(0, g), e = mjukt(this.ner * 1.55 - Math.max(0, g) * 0.55);
      let halv = d.bredd / 2;
      if (g < 0) {
        // Från knuten ut till kanten, smalt först.
        const u = 1 + g / (FORE / (RADER - 1 - FORE));
        c.lerpVectors(K, start, mjukt(u));
        c.y = mot(K.y, start.y + 0.02, 1 - (1 - u) ** 2);
        w.set(-nasta.z, 0, nasta.x);
        halv = mot(0.07, halv, u ** 1.6);
      } else {
        vagen(f, c).y += 0.02 + Math.sin(t * 2.6 + f * 11) * 0.015;
        vagen(Math.min(1, f + 0.012), ny);
        vagen(Math.max(0, f - 0.012), w);
        ny.sub(w).setY(0).normalize();
        w.set(-ny.z, 0, ny.x);
      }
      const u = klam((i + 0.001) / (RADER - 1));
      // På himlen: en ridå som böljar upp från knuten, ut över djupet.
      if (e < 1) {
        const vag1 = Math.sin(u * 6.2 + t * 0.5 + this.nr * 2) * 2.1 * u, vag2 = Math.sin(u * 13 - t * 0.7 + this.nr) * 0.6 * u;
        S.copy(K).addScaledVector(h0, u * L * 0.92).addScaledVector(tvar0, vag1 + vag2);
        S.y += 1.5 * Math.sqrt(u) + 5.6 * u + Math.sin(u * 5 + t * 0.4) * 0.5 * u;
        W.copy(UPP).addScaledVector(tvar0, 0.25 * Math.sin(u * 8 + t * 0.6));
        c.lerpVectors(S, c, e);
        w.lerpVectors(W, w, e).normalize();
        halv = mot(0.08 + 1.75 * Math.sqrt(u) * (1 - 0.35 * u), halv, e);
      }
      const plats = klam(f * n - 0.5, 0, n - 1), k0 = Math.floor(plats), kd = plats - k0, varde = (x: Float32Array) => mot(x[k0], x[Math.min(n - 1, k0 + 1)], kd), lj = g < 0 ? varde(ljus) * mjukt(1 + g * 14) : varde(ljus), pu = g < 0 ? 0 : varde(puls);
      this.fram[i].copy(c);
      for (let j = 0; j < TVARS; j++) {
        const v = (j / (TVARS - 1)) * 2 - 1, m = i * TVARS + j;
        pv.setXYZ(m, c.x + w.x * v * halv, c.y + w.y * v * halv, c.z + w.z * v * halv);
        bv.setXY(m, u * L, v);
        lv.setXY(m, lj, pu);
      }
      const ned = mot(0.1, 2.4 + Math.sin(u * 9 + t * 0.8) * 0.7 + Math.sin(u * 23 - t) * 0.3, e * mjukt(u * 5) * mjukt((1 - u) * 6));
      for (let j = 0; j < 3; j++) {
        const m = i * 3 + j;
        pr.setXYZ(m, c.x, c.y - 0.05 - (ned * j) / 2, c.z);
        br.setXY(m, u * L, j / 2);
        lr.setXY(m, lj, pu);
        for (const sida of [-1, 1]) {
          const m = (i + RADER * (sida < 0 ? 1 : 2)) * 3 + j, upp = (0.75 + 0.25 * Math.sin(u * 40 + t * 1.7 + sida)) * e * mjukt(g * 12), ut = halv * 0.97 + j * 0.1;
          pr.setXYZ(m, c.x + w.x * ut * sida, c.y + w.y * ut * sida + (upp * j) / 2, c.z + w.z * ut * sida);
          br.setXY(m, u * L, -j / 2 - 0.0002);
          lr.setXY(m, lj, pu);
        }
      }
    }
    for (const a of [pv, bv, lv, pr, br, lr]) a.needsUpdate = true;
    this.u.syns.value += ((ska || q.klar ? 1 : 0.42) - this.u.syns.value) * Math.min(1, dt * 2);
  }
}

/** En stjärna av is. Den svävar, och lyser upp när bågen är framme. */
function stjarnform(): G {
  const g = new THREE.SphereGeometry(1, 40, 18).toNonIndexed().deleteAttribute('uv'), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], v = Math.atan2(x, y), k = 0.5 + 0.5 * Math.cos(v * 5), l = 0.56 + 0.44 * k ** 1.25;
    p.setXYZ(i, x * l, y * l, z * (0.4 + 0.1 * (1 - Math.hypot(x, y))));
  }
  g.computeVertexNormals();
  return farga(g, (x, y, z) => new THREE.Color('#ffffff').lerp(new THREE.Color('#9fc4ff'), klam(0.35 - y * 0.35 - z * 0.7 + x * 0.1)));
}
interface Stjarna { p: P3; bagar: BageLage[]; g: THREE.Group; m: THREE.Mesh; lyser: number; sedan: number }

/** Norrskensvägen: bågarna, knutarna, stjärnorna och glansen på himlen. */
export class Norrskensvy {
  private f: Fjallet;
  private band: Band[];
  private stjarnor: Stjarna[];
  private sken: THREE.InstancedMesh;
  private knutar: { g: THREE.Group; hall: ReturnType<Varldsvy['ring']>; pil: Visare | null }[];
  private skall;
  private guld: number;
  /** Så länge har bandet pekat mot klippan utan att någon har tagit guldbenet. */
  private kvar = 0;
  private flamma = 0;

  constructor(private vy: Varldsvy, kall: Kallpensel) {
    this.f = vy.v.egna as Fjallet;
    const { bagar } = this.f.sken;
    this.band = bagar.map((q, n) => new Band(vy, q, n));
    // Knuten är flätad av ljus och sitter på en frusen stubbe.
    this.knutar = bagar.map((q, n) => {
      const [x, y, z] = q.d.knut, [f1, f2] = NORR[n % NORR.length], a = new THREE.Color(f1), b = new THREE.Color(f2), form = farga(new THREE.TorusKnotGeometry(0.2, 0.082, 72, 9, 2, 3), (px, py) => a.clone().lerp(b, klam(0.5 + (px + py) * 1.6)).lerp(new THREE.Color('#ffffff'), 0.25)), g = new THREE.Group();
      g.add(new THREE.Mesh(form, new THREE.MeshBasicMaterial({ vertexColors: true })), new THREE.Mesh(konturform(form), kontur(0.03, KONTUR)));
      vy.rot.add(g);
      kall.lagg(z, pa(klump(0.4, 0.42, 0.38, n + 20, true), x, y + 0.12, z, [0, n, 0]), pa(driva(0.8, 0.16, 0.7, n + 14), x, y, z));
      vy.grepp.set(q.d.id, () => ({ p: [x, y + 0.6, z], r: 0.2, ut: 0.42 }));
      return { g, hall: paSno(vy.ring(0.95, 'klibb', 'hall', x, y + 0.05, z)), pil: q.d.vagar.length > 1 ? new Visare('klibb') : null };
    });
    for (const { pil } of this.knutar) if (pil) vy.rot.add(pil.g);
    const stform = stjarnform(), linje = konturform(stform);
    this.stjarnor = [];
    for (const q of bagar) {
      const p = q.d.stjarna, fanns = this.stjarnor.find((s) => Math.hypot(s.p[0] - p[0], s.p[2] - p[2]) < 0.5);
      if (fanns) { fanns.bagar.push(q); continue; }
      const g = new THREE.Group(), m = new THREE.Mesh(stform, new THREE.MeshBasicMaterial({ vertexColors: true }));
      g.add(m, new THREE.Mesh(linje, kontur(0.045, KONTUR)));
      g.scale.setScalar(0.78);
      vy.rot.add(g);
      this.stjarnor.push({ p, bagar: [q], g, m, lyser: q.klar ? 1 : 0, sedan: 9 });
    }
    // Guldbenet på ön vid sidan av får också en glans, annars är det grått på håll.
    this.guld = vy.v.bana.ben.findIndex((q) => bagar.some(({ d: { vagar } }) => vagar[1] && Math.hypot(q.x - vagar[1].at(-1)![0], q.z - vagar[1].at(-1)![2]) < 6));
    this.sken = varmtsken(this.stjarnor.length + 1);
    vy.rot.add(this.sken);
    this.skall = paSno(vy.ring(1.15, 'skall', 'klick', 0, 0, 0));
    vy.bitar.pop();
  }

  handelse(h: Handelse) {
    const { vy } = this;
    if (h.typ === 'fjall:ton') {
      const n = this.f.sken.pa[h.hund ?? 0]?.[0] ?? 0;
      this.band[n]?.ton(h.nr ?? 0);
      vy.puff(h.x, h.y + 0.12, h.z, NORR[n % NORR.length][(h.nr ?? 0) % 2], 3, 1.7);
    }
    if (h.typ === 'fjall:ljus') for (const [n, f] of ['#8dffcf', '#ffffff', '#9fe0ff'].entries()) vy.puff(h.x, h.y + 0.3, h.z - 1 - n, f, 8, 4);
    if (h.typ === 'fjall:flammar' || h.typ === 'yl') this.flamma = 1;
    if (h.typ === 'fjall:band') this.flamma = Math.max(this.flamma, 0.35);
    if (h.typ === 'fjall:stjarna') {
      this.flamma = 1;
      for (const [f, n, k] of [['#fff3b0', 26, 6], ['#8dffcf', 20, 5], ['#b48cff', 12, 5]] as const) vy.puff(h.x, h.y + 1.7, h.z, f, n, k);
    }
  }

  rita(t: number, dt: number) {
    const { vy, f } = this, { v, film } = vy, { bagar } = f.sken, i = v.med('skall'), j = v.med('klibb'), liten = v.hundar[i], stor = v.hundar[j], nasta = bagar.findIndex((q) => !q.klar);
    this.flamma = Math.max(0, this.flamma - dt / 3.4);
    // Himlen flammar till när en båge sitter, i hoppet och när de ylar: fort upp och långsamt ner.
    const vill = skenet * (1 + mjukt(this.flamma) * 0.9);
    styrka.value += (vill - styrka.value) * Math.min(1, dt * (vill > styrka.value + 0.3 ? 4 : 1.4));

    bagar.forEach((q, n) => {
      const b = this.band[n], { g, hall, pil } = this.knutar[n], [kx, ky, kz] = q.d.knut, syns = kz < Narflock.fram + 4 && kz > Narflock.bak;
      b.rita(t, dt, n === nasta);
      g.visible = syns;
      g.position.set(kx, ky + 0.62 + Math.sin(t * 1.7 + n) * 0.03, kz);
      g.rotation.set(0.5, t * 0.7, 0.2);
      g.scale.setScalar(n === nasta || q.klar ? 1 + 0.07 * Math.sin(t * 3) * +(n === nasta) : 0.8);
      const mig = Math.hypot(stor.x - kx, stor.z - kz);
      hall.rita(t, dt, { visa: !film && syns && n === nasta && mig < 14 && Math.abs(stor.y - ky) < 1.6, nara: mig < 2, haller: q.haller });
      if (!pil) return;
      // Bandet når två platser: vidare, och upp till klippan med guldbenet. Pilen säger dit bandet ska svängas nu: till klippan så länge benet finns där, och annars vidare. Pekar det redan rätt syns ingen pil.
      const vantar = v.bana.ben[this.guld] && !v.ben.has(this.guld), till = q.d.vagar.map((w) => w.at(-1)![0]), at = Math.round(q.sikte), andra = at ? 0 : 1, hoger = till[andra] > till[1 - andra];
      this.kvar = q.haller && at && vantar ? this.kvar + dt : 0;
      const svang = vantar ? !at || this.kvar > 8 : !!at;
      pil.g.position.set(kx + (hoger ? 1.3 : -1.3), ky + 2.1, kz);
      pil.rita(t, dt, !film && syns && svang && q.haller && !q.klar && !f.sken.pa.some((p) => p?.[0] === n), hoger ? -P / 2 : P / 2);
    });

    // Ringen för den som skäller ligger där ljuset tar slut, eller vid stjärnan när hela vägen lyser.
    const q = bagar[nasta];
    let ring: P3 | null = null;
    if (q && q.nere > 0.6 && q.vag >= 0) {
      const bitar = q.bitar[q.vag], pa_ = f.sken.pa[i]?.[2] ?? -1, mork = bitar.findIndex((b, k) => k > pa_ && b.fast <= 0), slut = bitar.at(-1)!.b, framme = Math.hypot(liten.x - slut[0], liten.z - slut[2]) < 7 && liten.z < slut[2] + 0.6;
      if (framme && !q.vag) ring = [q.d.stjarna[0], q.d.stjarna[1], q.d.stjarna[2]];
      else if (mork >= 0) ring = pa_ < 0 ? [bitar[0].a[0], bitar[0].a[1], bitar[0].a[2] + 1] : [bitar[Math.max(0, mork - 1)].a[0], bitar[Math.max(0, mork - 1)].a[1], bitar[Math.max(0, mork - 1)].a[2]];
    }
    if (ring) this.skall.g.position.set(ring[0], ring[1] + 0.07, ring[2]);
    this.skall.rita(t, dt, { visa: !film && !!ring && !liten.ombord, nara: !!ring && Math.hypot(liten.x - ring[0], liten.z - ring[2]) < INST.fjall.sken.radie });

    const o = new THREE.Matrix4();
    this.stjarnor.forEach((s, n) => {
      const klara = s.bagar.filter((b) => b.klar).length / s.bagar.length, mal = klara >= 1 ? 1 : klara * 0.4;
      if (mal > s.lyser + 0.3 && s.sedan > 1) s.sedan = 0;
      s.sedan += dt;
      s.lyser += (mal - s.lyser) * Math.min(1, dt * 7);
      const [x, y, z_] = s.p, syns = z_ < Narflock.fram + 4 && z_ > Narflock.bak, hopp = Math.exp(-s.sedan * 3) * Math.sin(s.sedan * 15) * 0.4;
      s.g.visible = syns;
      s.g.position.set(x, y + 1.95 + Math.sin(t * 1.3 + n) * 0.1, z_);
      s.g.rotation.set(0, Math.sin(t * 0.7 + n) * 0.35 + s.lyser * 2 * P * mjukt(s.sedan * 0.9), Math.sin(t * 0.9 + n) * 0.08);
      s.g.scale.setScalar(0.78 * (1 + hopp) * (1 + 0.12 * s.lyser));
      (s.m.material as THREE.MeshBasicMaterial).color.set('#6fa3e6').lerp(new THREE.Color('#ffe9a0'), s.lyser);
      const r = syns ? s.lyser * (4.6 + hopp * 3) + 1e-4 : 1e-4;
      this.sken.setMatrixAt(n, o.makeScale(r, r, r).setPosition(x, y + 1.95, z_ + 0.2));
    });
    const ben = v.bana.ben[this.guld], sr = ben && !v.ben.has(this.guld) && ben.z < Narflock.fram + 4 && ben.z > Narflock.bak ? 2.5 + Math.sin(t * 1.6) * 0.2 : 1e-4;
    if (ben) this.sken.setMatrixAt(this.stjarnor.length, o.makeScale(sr, sr, sr).setPosition(ben.x, ben.y + 0.3, ben.z + 0.4));
    this.sken.visible = this.stjarnor.some((s) => s.g.visible) || sr > 1;
    this.sken.instanceMatrix.needsUpdate = true;
  }
}
