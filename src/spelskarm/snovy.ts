import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { kurva } from '../regler/fjallvagar';
import type { Handelse } from '../regler/varld';
import { FJALL, GRANAR } from '../varldar/norrskensfjallet';
import { KONTUR, SNO, snofarg } from './fjallfarg';
import type { Kallpensel } from './fjall';
import { Narflock, type Klumpar } from './fjallflock';
import type { Snorok } from './fjallhund';
import { driva, granbarr, gransno, slata, svarva } from './fjallvaxt';
import { boll, cyl, farga, ihop, kantad, kontur, konturform, pa, piller, prick, ring, ror, sak, slump } from './former';
import { klotfalt, nat, type P3 } from './mjuk';
import { Visare } from './pilar';
import { VEMFARG } from './ringar';
import { paSno } from './fjalltecken';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, V3 = THREE.Vector3;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
/** Studsar till när något har kommit på plats: 0 till 1 med en liten överslängning. */
export const studs = (t: number, takt = 13) => (t <= 0 ? 0 : 1 - Math.exp(-t * 6) * Math.cos(t * takt));
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));

/** Något av snö, med mjuka linjer. */
export function avsno(g: G, kant = 0.045, material: THREE.Material = snofarg) {
  const grupp = new THREE.Group(), m = new THREE.Mesh(g, material);
  m.castShadow = m.receiveShadow = true;
  grupp.add(m, new THREE.Mesh(g.attributes.kontur ? g : konturform(g), kontur(kant, KONTUR)));
  return grupp;
}
/** Ett slätt nät i snöfärg, ljusare upptill. */
export const snonat = (klot: Parameters<typeof klotfalt>[0], box: [P3, P3], s = 0.12) => {
  const g = nat(klotfalt(klot), box, s), n = g.attributes.normal, p = g.attributes.position, a = new Float32Array(n.count * 3), c = new THREE.Color();
  for (let i = 0; i < n.count; i++) c.set(SNO.mellan).lerp(new THREE.Color('#ffffff'), klam(n.getY(i) * 0.9 + 0.35 + (brus(p.getX(i), p.getY(i) * 2, p.getZ(i)) - 0.5) * 0.5)).toArray(a, i * 3);
  return g.setAttribute('color', new THREE.BufferAttribute(a, 3)).setAttribute('kontur', g.attributes.normal);
};

/** Granarna som tappar snön när någon skäller. Barren står kvar, och snön glider av och far iväg i klumpar. */
export class Rasgranar {
  private flock: Narflock;
  private sedan: number[];
  constructor(private vy: Varldsvy, private granar: { p: P3; h: number; f: () => number; mot: P3 }[], private klumpar: Klumpar, private rok: Snorok) {
    this.flock = new Narflock(vy, [{ g: granbarr(1, 5, 5), kant: 0.045 / 6 }, { g: ihop([gransno(1, 5, 5), pa(boll(0.1, '#ffffff', 9), 0.16, 0.36, 0.14, [0, 0, -0.5], [1.4, 0.7, 1]), pa(boll(0.09, '#ffffff', 9), -0.19, 0.3, 0.1, [0, 0, 0.5], [1.3, 0.7, 1]), pa(boll(0.07, '#f3f8ff', 8), 0.03, 0.62, 0.13, [0.3, 0, 0], [1.3, 0.7, 1])]), kant: 0.045 / 6 }], 14);
    this.sedan = granar.map((q) => (q.f() > 0 ? 9 : 0));
  }
  rita(t: number, dt: number) {
    const bar = new THREE.Matrix4(), sno = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    this.flock.borja();
    this.granar.forEach(({ p, h, f, mot }, i) => {
      const n = f(), rasar = n > 0;
      if (rasar && !this.sedan[i]) this.rasa(p, h, mot, i);
      if (rasar) this.sedan[i] += dt;
      const s = this.sedan[i], skak = rasar ? Math.exp(-s * 3.2) * Math.sin(s * 24) * 0.09 : 0, vaj = Math.sin(t * 0.9 + i * 2) * 0.008;
      // Utan snön rätar den på sig och blir lite högre.
      const lyft = rasar ? 1 + 0.06 * studs(s - 0.15, 9) : 1, lutar = rasar ? 0.05 * (1 - studs(s - 0.1, 8)) : 0.05, bort = Math.atan2(mot[0] - p[0], mot[2] - p[2]);
      q.setFromEuler(e.set(Math.cos(bort) * lutar + skak + vaj, i * 1.3, -Math.sin(bort) * lutar + skak * 0.6));
      bar.compose(new V3(...p), q, new V3(h, h * lyft, h));
      const ner = klam(s / 0.42), smalt = Math.max(1e-3, 1 - mjukt((s - 0.16) / 0.3));
      sno.compose(new V3(p[0], p[1] - ner * ner * h * 0.34, p[2]), q, new V3(h * (1 + ner * 0.3) * smalt ** 0.3, h * smalt, h * (1 + ner * 0.3) * smalt ** 0.3));
      if (rasar && smalt < 0.01) sno.makeScale(1e-4, 1e-4, 1e-4);
      this.flock.lagg(p[2], bar, sno);
    });
    this.flock.klar();
  }
  /** Snön far från grenarna ner dit den ska, i klumpar och moln. */
  private rasa([x, y, z]: P3, h: number, mot: P3, nr: number) {
    if (z > Narflock.fram + 6 || z < Narflock.bak - 6) return;
    for (let k = 0; k < 26; k++) {
      const a = slump(nr, k) * 6.3, hog = 0.2 + slump(nr, k + 40) * 0.65, r = (1 - hog) * h * 0.32, vanta = (1 - hog) * 0.16 + slump(k, nr) * 0.2;
      const dx = (slump(k, 3) - 0.5) * 3.6, dz = (slump(k, 4) - 0.5) * 4.4;
      this.klumpar.kasta([x + Math.sin(a) * r, y + hog * h, z + Math.cos(a) * r], [mot[0] + dx, mot[1] + 0.1, mot[2] + dz], 0.6 + slump(k, 7) * 1.2, 0.55 + slump(k, 9) * 0.25, 0.17 + slump(k, 5) * 0.24, vanta);
      if (k % 2) this.rok.puff([x + Math.sin(a) * r, y + hog * h, z + Math.cos(a) * r], [(mot[0] - x) * 0.5, -1.6, (mot[2] - z) * 0.5], 0.5 + slump(k, 6) * 0.5, 0.9 + slump(k, 8) * 0.6, 0.7, 2.1);
    }
    this.vy.puff(x, y + h * 0.5, z, '#ffffff', 16, 4);
  }
}

/** Snöhunden: en sittande hund av snö, med kvistar till svans, stenar till ögon och rönnbär runt halsen. Kroppen och huvudet för sig. */
export function snohund() {
  const kropp = snonat([[[0, 0.42, -0.1], [0, 1.0, 0.02], 0.8, 0.56, 0.3], [[0, 1.1, 0.1], [0, 1.25, 0.14], 0.42, 0.38, 0.3], [[-0.3, 0.2, 0.62], [-0.27, 0.8, 0.42], 0.19, 0.2, 0.12], [[0.3, 0.2, 0.62], [0.27, 0.8, 0.42], 0.19, 0.2, 0.12], [[-0.66, 0.2, 0.1], [-0.62, 0.22, 0.42], 0.3, 0.2, 0.2], [[0.66, 0.2, 0.1], [0.62, 0.22, 0.42], 0.3, 0.2, 0.2]], [[-1.2, -0.12, -1.1], [1.2, 1.95, 1.1]], 0.1);
  const huvud = snonat([[[0, 0, 0], [0, 0.06, -0.04], 0.5, 0.5, 0.2], [[0, -0.1, 0.36], [0, -0.13, 0.56], 0.26, 0.2, 0.16], [[-0.44, 0.3, -0.02], [-0.62, -0.2, 0.06], 0.17, 0.2, 0.08], [[0.44, 0.3, -0.02], [0.7, 0.42, 0.02], 0.17, 0.14, 0.08]], [[-1.05, -0.65, -0.75], [1.05, 0.85, 0.95]], 0.075);
  const oga = (s: number) => prick(new V3(s * 0.19, 0.12, 0.45), new V3(s * 0.25, 0.1, 1), 0.07, '#2b2f45', 10), sten = '#2b2f45';
  const ansikte = ihop([oga(-1), oga(1), pa(boll(0.115, sten, 12), 0, -0.02, 0.74, [0, 0, 0], [1.2, 0.85, 0.8]), ror([[-0.12, -0.24, 0.66], [-0.05, -0.29, 0.7], [0, -0.25, 0.72], [0.05, -0.29, 0.7], [0.12, -0.24, 0.66]], 0.02, '#5b6b95', 10, 6)]);
  const bar = ihop(Array.from({ length: 15 }, (_, i) => { const a = (i / 15) * 2 * P; return pa(boll(0.07, i % 3 ? '#e0364a' : '#f25a5a', 9), Math.sin(a) * 0.45, 1.42 + Math.cos(a) * -0.07, 0.12 + Math.cos(a) * 0.42); }));
  const svans = ihop([ror([[0, 0, 0], [0.03, 0.3, -0.2], [0, 0.62, -0.24], [-0.05, 0.86, -0.16]], 0.04, '#6b4a3c', 10, 6), ror([[0.02, 0.44, -0.22], [0.16, 0.62, -0.26]], 0.026, '#6b4a3c', 6, 5), pa(boll(0.13, '#2f7a6c', 10), -0.05, 0.86, -0.16, [0, 0, 0.3], [0.7, 1.4, 0.7]), pa(boll(0.09, '#3f9683', 9), 0.17, 0.66, -0.27, [0, 0, -0.5], [0.7, 1.4, 0.7])]);
  return { kropp, huvud, ansikte, bar, svans };
}

/** Fjällripan: rund och vit, med svart stjärt och röda ögonbryn. */
function ripa() {
  const g = new THREE.Group(), kropp = new THREE.Group(), huvud = new THREE.Group(), vit = '#ffffff', blek = '#dce8f8';
  const k = snonat([[[0, 0.36, -0.12], [0, 0.42, 0.16], 0.3, 0.27, 0.2], [[0, 0.5, 0.2], [0, 0.66, 0.26], 0.2, 0.14, 0.14], [[0, 0.34, -0.3], [0, 0.4, -0.5], 0.17, 0.08, 0.12]], [[-0.5, -0.1, -0.75], [0.5, 0.95, 0.6]], 0.055);
  kropp.add(avsno(k, 0.03), sak(ihop([-1, 0, 1].map((s) => pa(boll(0.09, s ? '#2b2f45' : vit, 9), s * 0.07, 0.42, -0.58, [0.35, s * 0.28, 0], [0.75, 0.35, 1.9]))), 0.022));
  huvud.add(avsno(farga(boll(0.17, vit, 16), (_x, y) => (y < -0.03 ? blek : vit)), 0.028), sak(ihop([
    pa(boll(0.05, '#33384f', 9), 0, -0.02, 0.185, [0.5, 0, 0], [0.75, 0.75, 1.35]), ...[-1, 1].flatMap((s) => [pa(boll(0.034, '#1c1b22', 9), s * 0.1, 0.03, 0.125), pa(boll(0.012, '#ffffff', 6), s * 0.108, 0.045, 0.153), pa(boll(0.045, '#e23b4e', 9), s * 0.09, 0.105, 0.085, [0, 0, s * -0.5], [1, 0.42, 0.85])]),
  ]), 0.012));
  huvud.position.set(0, 0.76, 0.28);
  const vingar = [-1, 1].map((s) => {
    const v = new THREE.Group(), form = pa(boll(0.25, vit, 14), s * 0.2, 0, -0.04, [0, s * 0.35, 0], [1.15, 0.2, 0.72]);
    v.add(avsno(form, 0.024));
    v.position.set(s * 0.2, 0.5, -0.02);
    kropp.add(v);
    return { v, s };
  });
  const ben = sak(ihop([-1, 1].flatMap((s) => [pa(piller(0.045, 0.1, vit), s * 0.1, 0.09, 0), pa(boll(0.075, vit, 9), s * 0.1, 0.03, 0.05, [0, 0, 0], [0.9, 0.5, 1.4])])), 0.02);
  kropp.add(huvud);
  g.add(kropp, ben);
  g.scale.setScalar(1.05);
  return { g, kropp, huvud, vingar, ben };
}

/** Allt av snö som går att göra något med: granen som blir en bro, snöbollen som blir ett trappsteg, snöhunden och ripan. */
export class Snovy {
  private f: Fjallet;
  private granar: Rasgranar;
  private bro: THREE.Object3D;
  private boll: THREE.Group;
  private hog: THREE.Object3D;
  private hogtid;
  private gubbe: { g: THREE.Group; kropp: THREE.Object3D; huvud: THREE.Group; bar: THREE.Object3D; svans: THREE.Object3D; hog: THREE.Object3D };
  private ripor: (ReturnType<typeof ripa> & { hopp: number })[];
  private ringar;
  private pil = new Visare('skall');

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    const f = (this.f = vy.v.egna as Fjallet), { slunga, snogubbe: s } = FJALL, r = FJALL.ras[0], b = r.bro, golv = b.topp - b.h;
    this.granar = new Rasgranar(vy, [{ p: r.gran, h: 6.4, f: () => f.ras[0].f, mot: [b.x, b.topp - 1.5, b.z] }], klumpar, rok);
    // Bron: en bred, mjuk rygg av snö som fyller klyftan från kant till kant.
    const z0 = b.z + b.d / 2 + 0.8, z1 = b.z - b.d / 2 - 0.8, h = b.h, x = b.b / 2;
    const ryggen = snonat([[[-x + 1.05, h - 1.06, z0 - b.z], [-x + 1.05, h - 1.06, z1 - b.z], 1.12, 1.12, 0.5], [[x - 1.05, h - 1.06, z0 - b.z], [x - 1.05, h - 1.06, z1 - b.z], 1.12, 1.12, 0.5], [[-0.5, h - 2.6, z0 - b.z - 0.4], [0.5, h - 2.6, z1 - b.z + 0.4], 2.2, 2.2, 1], [[-0.4, 0, z0 - b.z - 0.6], [0.4, 0, z1 - b.z + 0.6], 2.9, 2.9, 1]], [[-4, -0.5, z1 - b.z - 1.4], [4, h + 0.5, z0 - b.z + 1.4]], 0.2);
    // Ovansidan ligger precis i höjd med marken på båda sidor.
    ryggen.computeBoundingBox();
    this.bro = avsno(ryggen.scale(1, (h + 0.03) / ryggen.boundingBox!.max.y, 1));
    vy.lagg(this.bro, b.x, golv, b.z);
    kall.lagg(r.gran[2], pa(driva(1.7, 0.45, 1.5, 31), ...r.gran));

    // Pålen mitt på isen: en frusen stam med snö på toppen och repet några varv runt.
    const [mx, my, mz] = slunga.mitt;
    kall.lagg(mz, farga(pa(cyl(0.25, 0.34, 1.5, '#8a5a3c', 16), mx, my + 0.72, mz), (px, y, pz) => bland('#6e4531', '#a8714c', 0.35 + 0.5 * Math.sin(Math.atan2(px - mx, pz - mz) * 11 + y * 2.4) + (y - my) * 0.2)), pa(svarva([[0.001, 0.26], [0.2, 0.22], [0.36, 0.06], [0.33, -0.06], [0.001, -0.05]], '#ffffff', 18), mx, my + 1.47, mz), pa(driva(0.95, 0.2, 0.9, 12), mx, my, mz), ...[0.42, 0.53].map((y) => pa(ring(0.33, 0.05, '#e63f52'), mx, my + y, mz, [P / 2, 0.05, 0])));
    vy.grepp.set(slunga.id, () => ({ p: [mx, my + 0.62, mz], r: 0.34, ut: 0.72 }));

    // Snöbollen, med ett band av prickar i färgen på den som svingas upp till den.
    const klot = new THREE.SphereGeometry(1, 26, 18).toNonIndexed(), p = klot.attributes.position;
    for (let i = 0; i < p.count; i++) { const [a, c, d] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.95 + brus(a * 2.1, c * 2.1, d * 2.1) * 0.11; p.setXYZ(i, a * k, c * k, d * k); }
    klot.computeVertexNormals();
    const sno = farga(slata(klot), (a, c, d) => { const n = brus(a * 3.1 + 5, c * 3.1, d * 3.1); return n > 0.63 ? SNO.skugga : n > 0.52 ? SNO.mellan : '#ffffff'; });
    const prickar = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * 2 * P, n = new V3(0, Math.sin(a), Math.cos(a)); return prick(n.clone().multiplyScalar(0.985), n, 0.115, VEMFARG.skall, 9); });
    this.boll = new THREE.Group();
    this.boll.add(avsno(sno, 0.05), sak(ihop(prickar.map((q) => kantad(q, 1))), 0.02));
    vy.lagg(this.boll, 0, 0, slunga.as[2]);
    vy.bitar.at(-1)!.d = 14;
    const steg = slunga.steg;
    this.hog = avsno(farga(svarva([[0.001, steg], [0.9, steg - 0.01], [1.26, steg - 0.06], [1.5, steg - 0.3], [1.66, steg * 0.5], [1.86, steg * 0.2], [2.15, -0.06]], '#ffffff', 28), (a, y, c) => bland(SNO.mellan, '#ffffff', y / steg + (brus(a * 2, y * 2, c * 2) - 0.5) * 0.4)));
    vy.lagg(this.hog, 0, my, slunga.as[3] + 1.35);
    this.hogtid = f.slunga.boll.klar ? 9 : 0;

    // Snöhunden.
    const { kropp, huvud, ansikte, bar, svans } = snohund(), g = new THREE.Group(), hu = new THREE.Group(), kr = avsno(kropp), ba = sak(bar, 0.02), sv = sak(svans, 0.026), hogen = avsno(driva(1.25, 0.74, 1.15, 44));
    hu.add(avsno(huvud), sak(ansikte, 0));
    hu.position.set(0, 1.86, 0.2);
    sv.position.set(0, 0.42, -0.82);
    g.add(kr, hu, ba, sv, hogen);
    g.rotation.y = -0.35;
    vy.lagg(g, s.x, s.y, s.z);
    this.gubbe = { g, kropp: kr, huvud: hu, bar: ba, svans: sv, hog: hogen };

    this.ripor = f.ripor.map(() => { const q = { ...ripa(), hopp: 0 }; vy.rot.add(q.g); return q; });
    this.ringar = { gran: paSno(vy.ring(1.9, 'skall', 'klick', r.gran[0], r.gran[1] + 0.05, r.gran[2])), pale: paSno(vy.ring(1.15, 'klibb', 'hall', mx, my + 0.06, mz)), gubbe: paSno(vy.ring(1.7, 'alla', 'flera', s.x, s.y + 0.05, s.z, s.tag * 2)) };
    vy.lagg(this.pil.g, 0, 0, slunga.as[2]);
    vy.bitar.at(-1)!.d = 14;
  }

  handelse(h: Handelse) {
    const { rok, vy } = this;
    // Skallet får granarna runt omkring att tappa lite snö, när vågen har hunnit fram.
    if (h.typ === 'skall') GRANAR.forEach(([x, y, z, hojd], n) => { const d = Math.hypot(x - h.x, z - h.z); if (d < 7.5 && Math.abs(y - h.y) < 4) this.drossar.push({ t: d / 16, x, y, z, hojd, n }); });
    if (h.typ === 'fjall:snobro') {
      const b = FJALL.ras[0].bro;
      for (let k = 0; k < 12; k++) rok.puff([b.x + (slump(k, 1) - 0.5) * 4.4, b.topp - 0.2, b.z + (slump(k, 2) - 0.5) * 6], [(slump(k, 3) - 0.5) * 3, 0.9 + slump(k, 4), 1.2], 0.6 + slump(k, 5) * 0.5, 1 + slump(k, 6) * 0.5, 0.75, 2.2);
    }
    if (h.typ === 'fjall:snoduns') {
      for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * P; rok.puff([h.x + Math.sin(a) * 1.2, h.y - 0.7, h.z + Math.cos(a) * 1.2], [Math.sin(a) * 3.4, 0.7 + slump(k, 1), Math.cos(a) * 3.4], 0.55, 1 + slump(k, 2) * 0.4, 0.8, 2.3); }
      vy.puff(h.x, h.y, h.z, '#ffffff', 22, 5);
    }
    if (h.typ === 'fjall:mjukt') {
      for (let k = 0; k < 15; k++) { const a = (k / 15) * 2 * P + slump(k, 1); rok.puff([h.x + Math.sin(a) * 0.5, h.y + 0.25, h.z + Math.cos(a) * 0.5], [Math.sin(a) * 2.6, 0.9 + slump(k, 2) * 1.2, Math.cos(a) * 2.6], 0.34, 0.9 + slump(k, 3) * 0.5, 0.75, 2.4); }
      for (let k = 0; k < 9; k++) { const a = k * 2.4, l = 1.1 + slump(k, 4) * 1.3; this.klumpar.kasta([h.x, h.y + 0.3, h.z], [h.x + Math.sin(a) * l, h.y + 0.05, h.z + Math.cos(a) * l], 0.7 + slump(k, 5) * 0.8, 0.45 + slump(k, 6) * 0.25, 0.08 + slump(k, 7) * 0.09); }
    }
    if (h.typ === 'fjall:snoboll') {
      const g = FJALL.snogubbe;
      for (let k = 0; k < 7; k++) this.klumpar.kasta([h.x + (slump(k, 1) - 0.5) * 0.8, h.y, h.z + (slump(k, 2) - 0.5) * 0.8], [g.x + (slump(k, 3) - 0.5) * 0.7, g.y + 0.8 + slump(k, 4) * 0.6, g.z + 0.2], 0.8 + slump(k, 5) * 0.6, 0.4 + k * 0.03, 0.12 + slump(k, 6) * 0.12, k * 0.02);
      rok.puff([h.x, h.y, h.z], [0, 0.8, 0], 0.4, 0.7, 0.6);
    }
    if (h.typ === 'fjall:snogubbe') {
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * P; rok.puff([h.x + Math.sin(a) * 0.9, h.y + 0.4, h.z + Math.cos(a) * 0.9], [Math.sin(a) * 2.6, 1.4, Math.cos(a) * 2.6], 0.45, 1, 0.75, 2); }
      vy.puff(h.x, h.y + 1.2, h.z, '#ffffff', 18, 5);
      vy.puff(h.x, h.y + 1.2, h.z, '#e0364a', 6, 4);
    }
    if (h.typ === 'fjall:ripa') for (let k = 0; k < 9; k++) rok.puff([h.x + (slump(k, 1) - 0.5), h.y + 0.2, h.z + (slump(k, 2) - 0.5)], [(slump(k, 3) - 0.5) * 3, 1.2 + slump(k, 4), (slump(k, 5) - 0.5) * 3], 0.3, 0.8, 0.7, 2.2);
    if (h.typ === 'fjall:bollen') vy.puff(h.x, h.y, h.z, '#ffffff', 10, 3);
  }

  rita(t: number, dt: number) {
    const { f, vy } = this, { v, film } = vy, L = v.med('skall'), S = v.med('klibb'), liten = v.hundar[L], stor = v.hundar[S], slunga = f.slunga, q = slunga.boll;
    this.granar.rita(t, dt);
    // Bron växer upp ur klyftan medan klumparna faller.
    const vaxt = klam((f.ras[0].f - 0.3) / 0.55), upp = vaxt >= 1 ? 1 : mjukt(vaxt) * (1 + 0.06 * Math.sin(vaxt * P));
    this.bro.visible = vaxt > 0;
    this.bro.scale.set(0.7 + 0.3 * upp, Math.max(0.02, upp), 0.86 + 0.14 * upp);
    const r = FJALL.ras[0], dg = Math.hypot(liten.x - r.gran[0], liten.z - r.gran[2]);
    this.ringar.gran.rita(t, dt, { visa: !film && !f.ras[0].f && !f.ras[0].faller && liten.z < -31 && dg < 16, nara: dg < INST.fjall.sken.radie });

    // Pålen: håll här, tills vännen är uppe på åsen.
    const nere = !slunga.uppe(liten) && Math.abs(liten.z - slunga.d.mitt[2]) < 13;
    this.ringar.pale.rita(t, dt, { visa: !film && nere && Math.abs(stor.y - slunga.d.mitt[1]) < 1, nara: Math.hypot(stor.x - slunga.d.mitt[0], stor.z - slunga.d.mitt[2]) < 2, haller: slunga.haller });

    // Snöbollen rullar, ramlar ner och plattas till ett trappsteg.
    this.boll.children.forEach((g) => g.quaternion.setFromEuler(new THREE.Euler(q.vrid[1], 0, -q.vrid[0], 'XYZ')));
    this.hogtid = q.klar ? this.hogtid + dt : 0;
    // När bollen slår i plattas den till, och högen växer ut ur den.
    const platt = 1 - (1 - klam(this.hogtid / 0.18)) ** 2, tryck = 1 - 0.74 * platt;
    this.boll.visible = platt < 1;
    this.boll.position.set(q.x, q.y + q.r * 0.95 * tryck, q.z);
    this.boll.scale.set(q.r * (1 + 0.42 * platt), q.r * tryck, q.r * (1 + 0.42 * platt));
    this.hog.visible = q.klar;
    this.hog.position.x = q.x;
    const till = studs(this.hogtid, 15);
    const vid = (0.4 + 0.6 * platt) * (1.12 - 0.12 * till);
    this.hog.scale.set(vid, (0.35 + 0.65 * till) * (0.45 + 0.55 * platt), vid);
    const uppe = v.hundar.some((h) => slunga.uppe(h) && Math.abs(h.y - slunga.d.topp) < 0.5), stilla = Math.hypot(q.vx, q.vz) < 0.4;
    this.pil.g.position.set(q.x, q.y + q.r * 2 + 0.75, q.z + 0.2);
    this.pil.rita(t, dt, !film && uppe && !q.klar && !q.fall && stilla, P);

    this.snohunden(t, dt);
    this.riporna(t, dt);
    this.drossar = this.drossar.filter((d) => {
      if ((d.t -= dt) > 0) return true;
      for (let k = 0; k < 9; k++) {
        const a = slump(d.n, k) * 2 * P, f = slump(k, d.n + 3), r = d.hojd * (0.31 - f * 0.2);
        this.rok.puff([d.x + Math.sin(a) * r, d.y + d.hojd * (0.26 + f * 0.55), d.z + Math.cos(a) * r], [Math.sin(a) * 0.5, -0.3, Math.cos(a) * 0.5], 0.3 + slump(k, 7) * 0.2, 1 + slump(k, 8) * 0.5, 0.6, 1.4, 1.5);
        if (k < 6) vy.kasta(d.x + Math.sin(a) * r, d.y + d.hojd * (0.3 + f * 0.4), d.z + Math.cos(a) * r, Math.sin(a) * 0.8, 0.4, Math.cos(a) * 0.8, '#ffffff', 0.7 + slump(k, 9) * 0.6);
      }
      return false;
    });
  }
  private drossar: { t: number; x: number; y: number; z: number; hojd: number; n: number }[] = [];
  private snohunden(t: number, dt: number) {
    const { g, kropp, huvud, bar, svans, hog } = this.gubbe, { tag, klar } = this.f.gubbe, plan = FJALL.snogubbe, n = tag[0] + tag[1], d = n / (plan.tag * 2), v = this.vy.v, nara = v.hundar.map((h) => Math.hypot(h.x - plan.x, h.z - plan.z) < plan.r + 1.6 && Math.abs(h.y - plan.y) < 0.8);
    this.ringar.gubbe.rita(t, dt, { visa: !this.vy.film && !klar && v.hundar.some((h) => Math.hypot(h.x - plan.x, h.z - plan.z) < 8.5 && Math.abs(h.y - plan.y) < 1), nara: nara.some(Boolean), fyllt: [tag[v.med('skall')], tag[v.med('klibb')]] });
    hog.visible = !klar;
    kropp.visible = d > 0;
    huvud.visible = bar.visible = svans.visible = klar > 0;
    const vax = klar ? studs(klar + 0.1, 14) : 0.3 + d * 0.55;
    kropp.scale.set(klar ? 1 + (1 - vax) * 0.25 : 0.75 + d * 0.25, vax, klar ? 1 + (1 - vax) * 0.25 : 0.75 + d * 0.25);
    if (!klar) return void (hog.scale.set(1 + d * 0.12, 1 + d * 0.5, 1 + d * 0.12));
    const s = studs(klar - 0.12, 12), nick = klar < 6 ? Math.sin(klar * 5) * Math.exp(-klar * 0.5) : 0, titt = v.hundar[nara[0] ? 0 : 1];
    huvud.scale.setScalar(Math.max(0.01, s));
    // Den vickar på huvudet mot den som är nära, och viftar på kvisten.
    const mal = Math.atan2(titt.x - plan.x, titt.z - plan.z) - g.rotation.y;
    huvud.rotation.set(nick * 0.12, klam(Math.atan2(Math.sin(mal), Math.cos(mal)), -0.7, 0.7) * (nara.some(Boolean) ? 1 : 0), 0.16 * Math.sin(t * 0.8) + nick * 0.2);
    huvud.position.y = 1.86 + Math.abs(nick) * 0.12;
    bar.scale.setScalar(Math.max(0.01, studs(klar - 0.25, 12)));
    svans.scale.setScalar(Math.max(0.01, studs(klar - 0.3, 12)));
    svans.rotation.z = Math.sin(t * (nara.some(Boolean) ? 13 : 4)) * 0.4;
  }
  private riporna(t: number, dt: number) {
    this.f.ripor.forEach((r, i) => {
      const q = this.ripor[i], till = r.p[r.plats], fran = r.p[Math.max(0, r.plats - 1)], flyger = r.flyger < 1, nu = this.vy.v.hundar, f = mjukt(r.flyger);
      q.g.visible = till[2] < Narflock.fram + 2 && (flyger || till[2] > Narflock.bak);
      if (!q.g.visible) return;
      const mitt: P3 = [(fran[0] + till[0]) / 2, Math.max(fran[1], till[1]) + 5, (fran[2] + till[2]) / 2], p = flyger ? kurva([fran, [fran[0], fran[1] + 2.4, fran[2] - 1.5], mitt, till], f) : till, n = flyger ? kurva([fran, [fran[0], fran[1] + 2.4, fran[2] - 1.5], mitt, till], Math.min(1, f + 0.03)) : p;
      const nara = Math.min(...nu.map((h) => Math.hypot(h.x - till[0], h.z - till[2]))), hund = nu.reduce((a, b) => (Math.hypot(a.x - till[0], a.z - till[2]) < Math.hypot(b.x - till[0], b.z - till[2]) ? a : b));
      const marken = flyger ? 0 : this.mark(p);
      q.hopp = !flyger && nara < 4.5 ? Math.abs(Math.sin(t * 6)) * 0.09 : 0;
      q.g.position.set(p[0], p[1] + marken + q.hopp, p[2]);
      const mal = flyger ? Math.atan2(n[0] - p[0], n[2] - p[2]) : nara < 9 ? Math.atan2(hund.x - p[0], hund.z - p[2]) : 0.5, skill = Math.atan2(Math.sin(mal - q.g.rotation.y), Math.cos(mal - q.g.rotation.y));
      q.g.rotation.y += skill * Math.min(1, dt * 6);
      q.kropp.rotation.x = flyger ? -0.25 : Math.sin(t * 1.3) * 0.03;
      q.huvud.rotation.set(Math.sin(t * 0.9) * 0.12, Math.sin(Math.floor(t * 1.1) * 7.7) * 0.5 * +!flyger, Math.sin(Math.floor(t * 0.8) * 3.1) * 0.22 * +!flyger);
      q.vingar.forEach(({ v, s }) => (v.rotation.z = flyger ? s * (0.35 + Math.sin(t * 38) * 1.05) : s * -1.15 - s * q.hopp * 2));
      q.ben.visible = !flyger;
    });
  }
  /** Den visade snön kan ligga lite högre än marken i reglerna. */
  mark: (p: P3) => number = () => 0;
}
