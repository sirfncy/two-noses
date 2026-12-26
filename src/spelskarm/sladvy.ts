import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { ANSATS, banhojd, rampen, ramphojd, type Spricka } from '../regler/slade';
import type { Handelse } from '../regler/varld';
import { blankis, varmtsken } from './fjall';
import { KONTUR, SNO, snofarg } from './fjallfarg';
import { Klumpar, Narflock } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { lyktglas } from './fjallvaxt';
import { dimma, glsl, kontur, sak, slump } from './former';
import { Isport } from './isport';
import { Lavinen } from './lavinen';
import type { P3 } from './mjuk';
import { Uppstig, Visare } from './pilar';
import { gubbform, SLADLYKTA, sladform, sladlykta } from './sladform';
import { Rasgranar, studs } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, V3 = THREE.Vector3;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;

/** Ett rutnät som går att räkna om. `punkt` ger platsen för varje hörn. */
class Rutnat {
  readonly g = new THREE.BufferGeometry();
  constructor(private nx: number, private nz: number, farg: (u: number, w: number) => THREE.Color) {
    const n = nx * nz, I: number[] = [], C = new Float32Array(n * 3);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      farg(i / (nx - 1), j / (nz - 1)).toArray(C, (j * nx + i) * 3);
      if (i && j) { const a = j * nx + i; I.push(a - nx - 1, a - nx, a - 1, a - 1, a - nx, a); }
    }
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)).setAttribute('color', new THREE.BufferAttribute(C, 3)).setIndex(I);
    this.g.setAttribute('kontur', this.g.attributes.normal);
  }
  satt(punkt: (u: number, w: number) => P3) {
    const p = this.g.attributes.position;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) p.setXYZ(j * this.nx + i, ...punkt(i / (this.nx - 1), j / (this.nz - 1)));
    p.needsUpdate = true;
    this.g.computeVertexNormals();
    this.g.attributes.normal.needsUpdate = true;
  }
}
const snoton = (u: number, w: number) => {
  // Två spår av packad snö i mitten, och blåare ut mot sidorna.
  const s = Math.abs(u - 0.5) * 2, spar = Math.exp(-(((Math.abs(u - 0.5) - 0.13) / 0.035) ** 2));
  return new THREE.Color(SNO.ljus).lerp(new THREE.Color(SNO.skugga), mjukt((s - 0.5) * 1.8) * 0.75).lerp(new THREE.Color('#8fb0e6'), spar * 0.5 * mjukt(w * 5));
};
/** Snö som syns från båda hållen. */
const tvasidig = (() => { const m = snofarg.clone(); m.onBeforeCompile = snofarg.onBeforeCompile; m.customProgramCacheKey = () => 'fjallsno2'; m.side = THREE.DoubleSide; return m; })();

/** Spåren efter medarna: två band som bleknar bakåt. */
class Medspar {
  private readonly n = 150;
  private p: Float32Array;
  private a: Float32Array;
  private i = 0;
  private sist = new V3(0, -99, 0);
  private g = new THREE.BufferGeometry();
  private m: THREE.Mesh;
  constructor(rot: THREE.Object3D) {
    const { n } = this, I: number[] = [];
    this.p = new Float32Array(n * 4 * 3);
    this.a = new Float32Array(n * 4).fill(0);
    const sida = new Float32Array(n * 4).map((_, k) => (k % 2 ? 1 : -1));
    for (let k = 0; k < n; k++) for (const o of [0, 2]) { const a = k * 4 + o, b = ((k + 1) % n) * 4 + o; I.push(a, a + 1, b, b, a + 1, b + 1); }
    this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)).setAttribute('liv', new THREE.BufferAttribute(this.a, 1)).setAttribute('sida', new THREE.BufferAttribute(sida, 1)).setIndex(I);
    const m = (this.m = new THREE.Mesh(this.g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
      vertexShader: 'attribute float liv,sida;varying float vA,vS,vZ;void main(){vA=liv;vS=sida;vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: `uniform vec3 df;uniform float dn,dl;varying float vA,vS,vZ;void main(){float s=abs(vS),inne=1.-smoothstep(.45,.62,s);vec3 f=mix(vec3(1.),${glsl('#7fa2de')},inne);f=mix(f,df,smoothstep(dn,dl,vZ));float a=vA*(inne*.75+(1.-inne)*(1.-smoothstep(.7,1.,s))*.5);if(a<.01)discard;gl_FragColor=vec4(f,a);\n#include <colorspace_fragment>\n}`,
    })));
    m.frustumCulled = false;
    m.renderOrder = 1;
    rot.add(m);
  }
  /** `sidor` är vart släden pekar tvärs över, och `ner` om medarna rör snön. */
  rita(mitt: THREE.Vector3, tvars: THREE.Vector3, ner: boolean, dt: number) {
    let liv = 0;
    for (let k = 0; k < this.a.length; k++) liv = Math.max(liv, (this.a[k] = Math.max(0, this.a[k] - dt * 0.13)));
    this.m.visible = ner || liv > 0;
    if (mitt.distanceTo(this.sist) > 0.32) {
      this.sist.copy(mitt);
      const k = this.i++ % this.n, nasta = (k + 1) % this.n;
      for (const [o, s] of [[0, -0.53], [2, 0.53]]) for (const [u, v] of [[0, -0.11], [1, 0.11]]) {
        const q = mitt.clone().addScaledVector(tvars, s + v);
        q.toArray(this.p, (k * 4 + o + u) * 3);
        q.toArray(this.p, (nasta * 4 + o + u) * 3);
        this.a[k * 4 + o + u] = ner ? 1 : 0;
        this.a[nasta * 4 + o + u] = 0;
      }
      this.g.attributes.position.needsUpdate = true;
    }
    this.g.attributes.liv.needsUpdate = true;
  }
}

/** Den stora scenen: släden, granarna som rasar till ramper, isen, snögubbarna, lavinen och hoppbacken. */
export class Sladvy {
  private f: Fjallet;
  readonly g = new THREE.Group();
  private marken = new THREE.Group();
  private upp: Uppstig[];
  private sken: THREE.InstancedMesh;
  private granar: Rasgranar;
  private ramper: { m: THREE.Group; n: number; k: number; pil: Visare; q: Spricka; x: number; sedan: number }[];
  private knappar: { k: Handlingsknapp; p: P3; f: () => number; nar: () => boolean }[];
  private gubbar: Narflock;
  private backe: { nat: Rutnat; m: THREE.Group; klar: boolean };
  private spar: Medspar;
  private lavin: Lavinen;
  private port: Isport;
  private ivag: Handlingsknapp;
  private sprut = 0;
  private nere = 0;
  private guppar = 0;
  /** Där släden är i den här bilden. Kameran läser den. */
  readonly plats = new V3();

  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const f = (this.f = vy.v.egna as Fjallet), S = f.slade, { d } = S;
    this.g.add(sak(sladform(), 0.04), sak(sladlykta().translate(...SLADLYKTA), 0.03), new THREE.Mesh(lyktglas().scale(0.72, 0.72, 0.72).translate(...SLADLYKTA), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#fff0c8' })));
    this.g.rotation.order = 'YXZ';
    vy.rot.add(this.g);
    this.sken = varmtsken(2);
    vy.rot.add(this.sken);
    this.marken.position.y = d.y;
    vy.rot.add(this.marken);
    this.upp = (['skall', 'klibb'] as const).map((vem) => new Uppstig(this.marken, vem));

    // ---------- Granarna och ramperna ----------
    const traden = d.sprickor.flatMap((q, n) => q.granar.map((g, k) => ({ q, n, k, x: g.gran[0], z: g.gran[1], ramp: g.ramp })));
    this.granar = new Rasgranar(vy, [
      ...traden.map(({ q, n, k, x, z, ramp }, i) => ({ p: [x, yta(x, z) - 0.1, z] as P3, h: 6.2 + slump(i, 3), f: () => S.ras[n][k], mot: [ramp, banhojd(d, z), q.z + q.d / 2 + 1.4] as P3 })),
      ...d.hopp.alle.map(([x, z], k) => ({ p: [x, yta(x, z) - 0.1, z] as P3, h: 6 + slump(k, 8), f: () => S.alle(k), mot: [x * 0.12, banhojd(d, Math.max(-1069, z - 5)), Math.max(-1070, z - 6)] as P3 })),
    ], klumpar, hundarna.rok);
    this.ramper = traden.map(({ q, n, k, ramp }) => {
      const fran = rampen(q).fran, kant = q.z + q.d / 2, golv = (z: number) => banhojd(d, z), nat = new Rutnat(17, 14, snoton);
      nat.satt((u, w) => {
        // Snön ligger i en hög: en rundad tunga längst fram, högst vid sprickan och med mjuka axlar.
        const s = (u - 0.5) * 2, l = klam(w / 0.84), z = w < 0.84 ? mot(fran + 1.1, kant + 0.1, l) : kant + 0.1 - (w - 0.84) * 2.2, h = w < 0.84 ? ramphojd(q, z) : mot(ramphojd(q, kant), -0.9, mjukt((w - 0.84) / 0.16) ** 0.8), kull = 1 - mjukt((Math.abs(s) - 0.42) / 0.58);
        const bred = (q.b / 2 + 1.15) * Math.min(1, Math.sqrt(l * 2.6 + 0.02)) * (1 + 0.1 * (brus(z * 0.9, 3 + Math.sign(s), 1) - 0.5) * 2), bula = (brus(ramp + s * 2.6, 1, z * 1.1) - 0.5) * 0.34 * Math.min(1, l * 3) * mjukt((Math.abs(s) - 0.2) / 0.4);
        return [ramp + s * bred, golv(z) + h * kull + bula * kull + 0.04 * kull - 0.16 * (1 - kull), z + (w >= 0.84 ? 0.25 * s * s : 0)];
      });
      const m = new THREE.Group(), yta_ = new THREE.Mesh(nat.g, tvasidig);
      yta_.receiveShadow = yta_.castShadow = true;
      m.add(yta_, new THREE.Mesh(nat.g, kontur(0.045, KONTUR)));
      m.visible = false;
      vy.rot.add(m);
      const pil = new Visare('klibb');
      vy.rot.add(pil.g);
      return { m, n, k, pil, q, x: ramp, sedan: 0 };
    });
    // Den runda knappen ovanför granen säger skäll nu.
    this.knappar = [
      ...traden.map(({ n, k, x, z }) => ({ p: [x * 0.86, yta(x, z) + 5.2, z] as P3, f: () => S.ras[n][k], nar: () => S.nar([x, z], 0.4) })),
      { p: [d.hopp.alle[0][0] * 0.8, yta(...d.hopp.alle[0]) + 5, d.hopp.alle[0][1]] as P3, f: () => S.allen, nar: () => S.nar(d.hopp.alle[0], 0.4) },
      { p: [0, banhojd(d, d.ridan) + 3.4, d.ridan + 1.4] as P3, f: () => S.ridan, nar: () => S.nar([0, d.ridan], 0.4) },
    ].map((q) => { const k = new Handlingsknapp('skall', 1.15, 64); vy.rot.add(k.g); return { ...q, k }; });
    this.port = new Isport(vy, yta, klumpar, hundarna);
    // På kanten får den lilla prova sitt skall i lugn och ro.
    this.ivag = new Handlingsknapp('skall', 0.95);
    vy.rot.add(this.ivag.g);

    // ---------- Snögubbarna och isen ----------
    this.gubbar = new Narflock(vy, [{ g: gubbform(), kant: 0.035 }], d.gubbar.length);
    // Isen i rännan börjar och slutar som en rund tunga.
    this.is([d.ranna[0] + 2.6, d.ranna[1] - 2.6], (z) => 7.4 * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - Math.min(d.ranna[0] + 2.6 - z, z - d.ranna[1] + 2.6) / 6.5) ** 2)) + 0.3);
    this.is([d.sjo[0] + 1.6, d.sjo[1] - 1.6], (z) => { const t = (z - (d.sjo[0] + d.sjo[1]) / 2) / ((d.sjo[0] - d.sjo[1]) / 2 + 1.6); return 11.4 * Math.sqrt(Math.max(0, 1 - t ** 4)) + 0.4; });

    // ---------- Hoppbacken ----------
    const nat = new Rutnat(25, 48, snoton), m = new THREE.Group(), b1 = new THREE.Mesh(nat.g, tvasidig);
    b1.receiveShadow = b1.castShadow = true;
    m.add(b1, new THREE.Mesh(nat.g, kontur(0.06, KONTUR)));
    b1.frustumCulled = m.children[1].frustumCulled = false;
    vy.rot.add(m);
    this.backe = { nat, m, klar: false };
    this.spar = new Medspar(vy.rot);
    this.lavin = new Lavinen(vy, yta, hundarna.rok);
  }

  /** Blank is längs banan, med snö i kanterna. */
  private is([z0, z1]: [number, number], halv: (z: number) => number) {
    const nx = 23, nz = Math.round((z0 - z1) / 0.7) + 1, Q: number[] = [], K: number[] = [], I: number[] = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const z = z0 + ((z1 - z0) * j) / (nz - 1), h = halv(z), x = ((i / (nx - 1)) * 2 - 1) * (h + 0.8);
      Q.push(x, this.yta(x, z) + 0.035, z);
      K.push(Math.min(h - Math.abs(x) + (brus(x * 0.8, 3, z * 0.45) - 0.5) * 2.2 - 0.2, (z0 - z) * 0.8 - 0.4 + Math.sin(x * 1.3) * 0.5, (z - z1) * 0.8 - 0.4 + Math.sin(x * 1.1 + 2) * 0.5));
      if (i && j) { const a = j * nx + i; I.push(a - nx - 1, a - nx, a - 1, a - 1, a - nx, a); }
    }
    const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)).setAttribute('kant', new THREE.Float32BufferAttribute(K, 1)).setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(Q.length).fill(1), 3)).setIndex(I);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, blankis);
    m.receiveShadow = true;
    m.renderOrder = 1;
    this.vy.rot.add(m);
    this.vy.bitar.push({ g: m, z: (z0 + z1) / 2, d: z0 - z1 });
  }

  handelse(h: Handelse) {
    const { rok } = this.hundarna, stank = (n: number, kraft: number, upp: number) => { for (let i = 0; i < n; i++) { const a = slump(i, n) * 6.3, r = kraft * (0.5 + slump(i, n + 1)); rok.puff([h.x + Math.cos(a) * 0.9, h.y + 0.2 + slump(i, 7) * 0.5, h.z + Math.sin(a) * 1.3], [Math.cos(a) * r, upp * (0.4 + slump(i, 5)), Math.sin(a) * r - 2], 0.6 + slump(i, 3) * 0.6, 0.8 + slump(i, 4) * 0.7, 0.8, 1.8, 1.6); } };
    this.port.handelse(h);
    if (h.typ === 'fjall:duns') stank(12, 3, 2), (this.guppar = 1);
    if (h.typ === 'fjall:avfard') this.guppar = 1;
    // Snön yr upp bakom medarna när den tippar över kanten.
    if (h.typ === 'fjall:ivag') for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; rok.puff([h.x + s * (0.5 + slump(i, 41) * 0.5), h.y + 0.15, h.z + 0.6 + slump(i, 42)], [s * (0.8 + slump(i, 43)), 0.8 + slump(i, 44), 2 + slump(i, 45) * 2], 0.2 + slump(i, 46) * 0.2, 0.6, 0.7, 2, 1); }
    if (h.typ === 'fjall:dopp') stank(14, 2.6, 3.4), (this.guppar = 1);
    if (h.typ === 'fjall:poff') {
      const { klumpar } = this;
      stank(16, 4, 4);
      for (let i = 0; i < 22; i++) { const a = slump(i, 11) * 6.3, r = 1.5 + slump(i, 12) * 3.4; klumpar.kasta([h.x, h.y + 0.4 + slump(i, 13) * 1.2, h.z], [h.x + Math.cos(a) * r, h.y, h.z - 3 + Math.sin(a) * r - slump(i, 14) * 5], 1 + slump(i, 15) * 1.6, 0.6 + slump(i, 16) * 0.3, 0.12 + slump(i, 17) * 0.2); }
      for (const f of ['#f07f2e', '#e23b4e', '#6b4a34']) this.vy.kasta(h.x, h.y + 1.5, h.z, (Math.random() - 0.5) * 5, 5.5, -9, f, 0.9);
      this.hundarna.snoa(0);
      this.hundarna.snoa(1);
    }
    if (h.typ === 'fjall:toppen') {
      stank(40, 6, 4);
      for (let i = 0; i < 40; i++) { const a = slump(i, 21) * 6.3, r = 2 + slump(i, 22) * 4.5; this.klumpar.kasta([h.x, h.y + 0.2, h.z], [h.x + Math.cos(a) * r, h.y, h.z + Math.sin(a) * r - 1.5], 1 + slump(i, 23) * 2.4, 0.6 + slump(i, 24) * 0.5, 0.14 + slump(i, 25) * 0.26); }
    }
  }

  rita(t: number, dt: number) {
    const { vy, f } = this, { v, andel, film } = vy, S = f.slade, { d, forr } = S, aker = S.lage === 'aker', fart = klam(S.fart / 9);
    const x = mot(forr.x, S.x, andel), y = mot(forr.y, S.y, andel), z = mot(forr.z, S.z, andel), nara = z < Narflock.fram + 6 && z > Narflock.bak - 6;
    this.plats.set(x, y, z);
    this.g.visible = this.sken.visible = nara;
    this.guppar = Math.max(0, this.guppar - dt * 3);
    const skak = aker ? (Math.sin(t * 41) * 0.012 + Math.sin(t * 27) * 0.014) * fart : 0;
    this.g.position.set(x, y + 0.02 + skak - Math.sin(this.guppar * P) * 0.12, z);
    this.g.rotation.set(mot(forr.stig, S.stig, andel) + skak, mot(forr.vinkel, S.vinkel, andel) + mot(forr.snurr, S.snurr > forr.snurr || S.snurr > 0.1 ? S.snurr : forr.snurr, andel), -mot(forr.lut, S.lut, andel));
    if (S.lage === 'framme') this.g.rotation.x = -0.12;
    this.g.updateMatrixWorld();
    const o = new THREE.Matrix4(), l = new V3(...SLADLYKTA).applyMatrix4(this.g.matrixWorld), stort = nara ? 3.2 + Math.sin(t * 9) * 0.1 : 1e-4;
    this.sken.setMatrixAt(0, o.makeScale(stort, stort, stort).setPosition(l));
    // Ljuset faller på snön framför. I det stora hoppet finns ingen snö att lysa på.
    const snon = stort * 1.7 * (S.lage === 'hoppar' ? klam(1 - S.tid / 0.35, 1e-4) : S.lage === 'landar' ? klam(S.tid / 0.3, 1e-4) : 1);
    this.sken.setMatrixAt(1, o.makeScale(snon, snon, snon).setPosition(l.x - Math.sin(this.g.rotation.y) * 1.4, y + 0.3, l.z - 1.2));
    this.sken.instanceMatrix.needsUpdate = true;

    // Tass och knapp där man ställer sig.
    this.marken.visible = nara && S.lage === 'vantar' && !S.bakom && !film;
    (['skall', 'klibb'] as const).forEach((vem, k) => {
      const i = v.med(vem), h = v.hundar[i], p = S.uppstig(i), vantar = S.lage === 'vantar' && !S.bakom && !h.ombord && !f.skutt.nu[i];
      this.upp[k].rita(t, dt, vantar && Math.hypot(h.x - d.x, h.z - d.z) < 13 ? p : null, S.vid(h));
    });

    // Snön sprutar från medarna, mest i svängarna.
    this.nere = S.over < 0.12 ? 1 : 0;
    const hal = z < d.sjo[0] && z > d.sjo[1], iranna = z < d.ranna[0] && z > d.ranna[1], tvars = new V3(Math.cos(this.g.rotation.y), 0, -Math.sin(this.g.rotation.y));
    if (aker || (S.lage === 'landar' && S.tid < 0.8)) {
      this.sprut += dt * (14 + Math.abs(S.sida) * 9) * fart * this.nere * (hal || iranna ? 0.4 : 1);
      while (this.sprut > 1) {
        this.sprut--;
        const s = Math.random() < 0.5 ? -1 : 1, ut = Math.abs(S.sida) > 1.5 && Math.sign(S.sida) === s ? 1.5 : 0.8, p = new V3(0.55 * s, 0.1, 1.1 + Math.random() * 0.5).applyMatrix4(this.g.matrixWorld);
        this.hundarna.rok.puff([p.x, p.y, p.z], [s * (0.6 + Math.random() * 1.6) * ut + S.sida * 0.2, 0.9 + Math.random() * 1.5 * ut, -S.fart * 0.35], 0.2 + Math.random() * 0.28 * ut, 0.5 + Math.random() * 0.35, 0.75, 2.1, 1);
      }
    }
    this.spar.rita(new V3(x, y + 0.045, z).addScaledVector(new V3(Math.sin(this.g.rotation.y), 0, Math.cos(this.g.rotation.y)), 1.2), tvars, this.nere > 0 && (aker || S.lage === 'landar') && !(hal && S.snurr > 0.3), dt);

    // ---------- Granarna, ramperna och knapparna ----------
    this.granar.rita(t, dt);
    for (const r of this.ramper) {
      const { fran } = rampen(r.q), n = S.ras[r.n][r.k], syns = n > 0 && r.q.z > Narflock.bak && r.q.z < Narflock.fram + 6;
      r.sedan = n > 0 ? r.sedan + dt : 0;
      r.m.visible = syns;
      // Snön lägger sig i en hög som studsar till en gång.
      const h = studs(r.sedan - 0.28, 11), golv = banhojd(d, fran);
      r.m.scale.set(1, Math.max(0.01, h), 1);
      r.m.position.y = golv * (1 - Math.max(0.01, h));
      r.pil.g.position.set(r.x, golv + ramphojd(r.q, r.q.z + r.q.d / 2 + ANSATS * 0.3) + 1.9, fran - 1);
      r.pil.rita(t, dt, !film && aker && n > 0.5 && z > fran - 0.5 && z - fran < 26, P);
    }
    for (const q of this.knappar) {
      const kvar = q.f() <= 0 && z > q.p[2] - 3 && z - q.p[2] < 34, nar = q.nar();
      q.k.g.position.set(q.p[0], q.p[1] + Math.sin(t * 2.4) * 0.14, q.p[2]);
      q.k.rita(t, dt, !film && aker && kvar, nar);
    }
    this.port.rita(t);
    this.ivag.g.position.set(x + 0.15, y + 2.75 + Math.sin(t * 2.4) * 0.1, z - 0.6);
    this.ivag.rita(t, dt, !film && S.lage === 'vickar' && S.tid > 0.9, true);
    // ---------- Snögubbarna ----------
    this.gubbar.borja();
    const e = new THREE.Euler(), Q = new THREE.Quaternion();
    d.gubbar.forEach(([gx, gz], n) => {
      if (S.poff[n]) return;
      // De ser släden komma och vinkar.
      const ser = klam(1 - (z - gz) / 16), v_ = Math.sin(t * 9 + n) * 0.1 * ser;
      o.compose(new V3(gx, this.yta(gx, gz) - 0.05 + Math.abs(Math.sin(t * 6 + n)) * 0.1 * ser, gz), Q.setFromEuler(e.set(0, (slump(n, 2) - 0.5) * 0.7, v_)), new V3(1, 1, 1));
      this.gubbar.lagg(gz, o);
    });
    this.gubbar.klar();
    this.backen();
    this.lavin.rita(t, dt, z);
  }

  /** Hoppbacken växer fram bit för bit när snön rasar från allén. */
  private backen() {
    const { f, backe } = this, S = f.slade, { d } = S, borjar = -1055.5, slut = d.hopp.fran[2] - 0.35, golv = 0.18;
    backe.m.visible = S.allen > 0 && borjar - 10 < Narflock.fram + 20 && slut > Narflock.bak - 20;
    if (!backe.m.visible || backe.klar) return;
    if (S.allen > 3.2) backe.klar = true;
    backe.nat.satt((u, w) => {
      const s = (u - 0.5) * 2, l = klam(w / 0.92), z = w < 0.92 ? mot(borjar, slut, l) : slut + (w - 0.92) * 9, k = klam((borjar - 2 - z) / 15) * 5, v_ = S.allen - k * 0.13 - 0.3, vaxt = studs(v_, 9);
      // Längst ut kröker sig kanten, och under den är snön urholkad.
      const hojd = Math.max(0, banhojd(d, Math.max(slut, z)) - golv) * vaxt, under = mjukt((w - 0.92) / 0.08), h = hojd * (1 - under * 0.42);
      // Översidan är plan i mitten. Sedan sluttar den ut åt sidorna, bredare ju högre den är, med bulor som en riktig snövall.
      const a = Math.abs(s), t = Math.min(1, a / 0.46), ut = mjukt((a - 0.46) / 0.54), sida = 3 + Math.sign(s) * 2;
      // Ovansidan är aldrig lika bred. Den vidgar sig som en tunga ut mot kanten, och har en låg vall på varje sida.
      const halva = 1.95 + (brus(z * 0.42, sida, 6) - 0.5) * 1.1 + mjukt((l - 0.72) / 0.28) * 0.5, bred = halva * t + ut * (0.9 + h * 0.62) * (1 + (brus(z * 0.5, sida, 2) - 0.5) * 0.9);
      const bula = (brus(s * 3 + 7, 2, z * 0.7) - 0.5) * 1.1 * mjukt((a - 0.36) / 0.3) * Math.min(1, h), vall = 0.24 * Math.exp(-(((a - 0.42) / 0.09) ** 2)) * Math.min(1, h) * (0.6 + brus(z * 0.8, sida, 4) * 0.8) * (1 - under), nos = t * t * 0.95 + ut * 0.8;
      return [Math.sign(s) * bred, golv + h * (1 - ut) ** 1.15 + bula * (1 - ut) + vall + 0.05 * (1 - ut) - 0.35 * ut * ut, z + (w < 0.92 ? (l > 0.8 ? nos * mjukt((l - 0.8) / 0.2) : 0) : nos)];
    });
  }
}
