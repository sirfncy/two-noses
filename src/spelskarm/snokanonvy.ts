import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import type { Snokanonen } from '../regler/snokanonen';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { kallt, klumpfarg } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { Golvtass, paSno } from './fjalltecken';
import { driva, klump, svarva } from './fjallvaxt';
import { farga, glsl, ihop, lada, pa, piller, ring, ror } from './former';
import type { Hund } from './hund';
import { skylt } from './liftvy';
import type { P3 } from './mjuk';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, K = INST.fjall.kanon;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const bland = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), klam(t));
const ROD = '#cf5642', GRADDE = '#f3e5cd', JARN = '#4f587a', LJUSJARN = '#8f9ac0', TRA = '#b97f52', MORK = '#6e4531', BLA = '#2b7df2', GUL = '#ffa800';
const kall = (g: G): G => (g.index ? g.toNonIndexed() : g).deleteAttribute('uv');
/** Hur stor varje kanon är, hur högt den sitter och hur långt fram mynningen är. */
const STORLEK = [1.12, 0.74], AXEL = [1.05, 0.72], MYNNING = 1.28, LUTAR = 0.36;

/** Kanonens rörliga del. Vridpunkten är noll och mynningen pekar åt -z. Handtaget är bandat i färgen på den som siktar. */
function kanonform(k: number, farg: string): G {
  const s = STORLEK[k], h = AXEL[k], bak = K.arm[k] - (k ? 0.62 : 0.95), tag = k ? 0.4 : 0.74;
  const ror_ = svarva([[0.001, -0.78], [0.3, -0.7], [0.46, -0.42], [0.5, 0], [0.44, 0.6], [0.46, 0.86], [0.64, 1.16], [0.66, 1.28], [0.54, 1.29], [0.4, 0.98], [0.001, 0.92]], (x, y, z) => (Math.hypot(x, z) < 0.55 && y > 0.9 && y < 1.285 ? '#2d3658' : y > 1.1 ? GRADDE : (y > 0.28 && y < 0.5) || (y > -0.42 && y < -0.24) ? GRADDE : ROD), 26);
  return ihop([
    pa(ror_, 0, h, 0, [-P / 2 + LUTAR, 0, 0], [s, s, s]), ...[-1, 1].map((q) => pa(lada(0.12, h * 1.05, 0.42, JARN), q * 0.55 * s, h * 0.55, 0)), pa(farga(new THREE.CylinderGeometry(0.12, 0.12, 1.3 * s, 14), LJUSJARN), 0, h, 0, [0, 0, P / 2]),
    pa(farga(new THREE.CylinderGeometry(0.78 * s, 0.84 * s, 0.14, 26), (x, _y, z) => bland(MORK, TRA, 0.6 + Math.sin(x * 9 + z) * 0.2)), 0, 0.15, 0),
    // Handtaget: två stänger bakåt och en tvärslå att bita i.
    ...[-1, 1].map((q) => ror([[q * 0.42 * s, 0.3, 0.3 * s], [q * 0.4 * s, tag * 0.8, bak * 0.7], [q * 0.32 * s, tag, bak]], 0.05, LJUSJARN, 10, 8)), pa(farga(new THREE.CylinderGeometry(0.075, 0.075, 0.86 * s, 12, 10), (_x, y) => (Math.abs(y) < 0.28 * s ? farg : TRA)), 0, tag, bak, [0, 0, P / 2]),
    pa(driva(0.3 * s, 0.16 * s, 0.4 * s, 5 + k), 0, h + 0.42 * s, 0.12 * s),
  ].map(kall));
}
/** Pumpens platta, som går ner när någon landar på den. */
const plattform = (farg: string): G => ihop([pa(farga(new THREE.CylinderGeometry(K.pump, K.pump, 0.1, 30, 1), (x, _y, z) => (Math.hypot(x, z) > K.pump * 0.72 ? farg : GRADDE)), 0, 0, 0), pa(ring(K.pump - 0.04, 0.06, farg), 0, 0.03, 0, [P / 2, 0, 0])].map(kall));
/** En hylla av snö som växer upp ur stenen, smal nertill och platt upptill. */
const hyllform = (hojd: number): G => kall(svarva(([[0.9, 0], [1.02, 0.16], [0.94, 0.4], [1.2, 0.62], [1.66, 0.8], [1.84, 0.9], [1.8, 0.965], [1.5, 0.995], [0.001, 1]] as [number, number][]).map(([r, y]) => [r, y * hojd]), (_x, y) => bland('#b5d0f2', '#fcfeff', (y / hojd) * 1.1 + 0.1), 30));

/** Det varma vattnet i källan: turkost, med ljusa ringar som rör sig. */
const kallvatten = kallt('fjallkalla', `
float a_=n3(vec3(vQ.x*.55+tid*.12,tid*.22,vQ.z*.55)),b_=n3(vec3(vQ.x*1.5,9.-tid*.35,vQ.z*1.5+tid*.2));
vec3 v_=mix(${glsl('#1f9fb0')},${glsl('#59d6cf')},smoothstep(.3,.7,a_));
v_=mix(v_,vec3(.92,1.,.98),smoothstep(.055,.02,abs(b_-.5))*.55);
diffuseColor.rgb=v_;glod=v_*.34;`);

/** Snökanonen vid den varma källan: kanonerna, pumparna, slangarna, strålen och hyllorna av snö. */
export class Snokanonvy {
  private kanoner: Narflock[];
  private plattor: Narflock[];
  private hyllor: Narflock;
  private pulser: Narflock;
  private bollar: Narflock;
  private prickar: Narflock;
  private pekar = 0;
  private pa: { k: number; f: number }[] = [];
  private slangar: THREE.CatmullRomCurve3[];
  private tag;
  /** Den bortre kanonen är nästan 40 meter från kameran, och även där måste knappen synas. */
  private knappar = { skall: new Handlingsknapp('skall', 0.8, 46), klibb: new Handlingsknapp('klibb', 0.8, 34) };
  private tassar: { liten: Golvtass; stor: Golvtass }[];
  private pumptass: Golvtass[];
  private skjuter = [0, 0];
  private anga = 0;
  private mal: P3 = [0, 0, 0];

  constructor(private vy: Varldsvy, pensel: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    const { d } = this.q, y = d.y, [z0, z1] = d.kant;
    this.kanoner = [0, 1].map((k) => new Narflock(vy, [{ g: kanonform(k, k ? BLA : GUL), kant: 0.04 }], 1));
    this.plattor = [BLA, GUL].map((f) => new Narflock(vy, [{ g: plattform(f), kant: 0.035 }], 1));
    const HOJD = y - this.sten;
    this.hyllor = new Narflock(vy, [{ g: hyllform(HOJD), kant: 0.045, material: klumpfarg }], d.hyllor.length);
    this.pulser = new Narflock(vy, [{ g: kall(farga(new THREE.SphereGeometry(0.2, 14, 10), LJUSJARN)), kant: 0.03 }], 8);
    // Snöbollarna ur den bortre kanonen, och prickarna som visar var nästa landar. De har färgen på den som siktar.
    this.bollar = new Narflock(vy, [{ g: kall(klump(0.62, 0.62, 0.62, 21)), kant: 0.04, material: klumpfarg }], 2);
    this.prickar = new Narflock(vy, [{ g: kall(farga(new THREE.SphereGeometry(0.23, 12, 8), BLA)), kant: 0.05 }], 12);
    this.tag = d.kanoner.map((q, k) => { const [x, z] = this.q.handtag(k); return paSno(vy.ring(k ? 0.62 : 0.85, q.siktar, 'hall', x, y + 0.05, z)); });
    this.tassar = d.hyllor.map(([x, z]) => ({ liten: new Golvtass(vy, 'skall', x, y + 0.02, z, 1.1), stor: new Golvtass(vy, 'klibb', x, y + 0.02, z, 1.35) }));
    this.pumptass = d.kanoner.map((q) => new Golvtass(vy, q.siktar === 'klibb' ? 'skall' : 'klibb', q.pump[0], y + 0.3, q.pump[1], q.siktar === 'klibb' ? 0.9 : 1.1));
    for (const b of [this.knappar.skall, this.knappar.klibb]) vy.rot.add(b.g);
    // ---------- Källan ----------
    const vatten = new THREE.Mesh(farga(new THREE.PlaneGeometry(36, z0 - z1 + 3, 1, 1).rotateX(-P / 2), '#ffffff'), kallvatten);
    vatten.position.set(0, d.vatten, (z0 + z1) / 2);
    vatten.receiveShadow = true;
    vy.rot.add(vatten);
    vy.bitar.push({ g: vatten, z: (z0 + z1) / 2, d: z0 - z1 + 3 });
    d.hyllor.forEach(([x, z], n) => pensel.lagg(z, ...[klump(1.35, 1.35, 1.25, n + 4), pa(klump(0.7, 0.5, 0.6, n + 9), 1.1, -0.5, 0.5), pa(klump(0.5, 0.4, 0.5, n + 14), -1.1, -0.55, -0.4)].map((g) => pa(kall(g), x, this.sten - 1, z))));
    for (const [x, z, r] of [[-7.4, -213, 1.3], [6.6, -213.4, 1], [8.8, -219, 1.5], [-6.6, -219.6, 0.9], [-11, -217, 1.6], [12, -214, 1.3]]) pensel.lagg(z, pa(kall(klump(r, r * 0.8, r, Math.round(x * 3))), x, d.vatten, z));
    // ---------- Det som står still: underreden, pumpar, skyltar och slangar ----------
    d.kanoner.forEach((q, k) => {
      const s = STORLEK[k], [px, pz] = q.pump, farg = k ? GUL : BLA;
      pensel.lagg(q.z, ...[-1, 1].map((n) => pa(lada(0.24 * s, 0.16, 2 * s, (_x, _y, z) => bland(MORK, TRA, 0.5 + Math.sin(z * 7) * 0.2)), q.x + n * 0.52 * s, y + 0.06, q.z)), pa(driva(0.6 * s, 0.2, 0.5, k + 3), q.x + 0.9 * s, y, q.z + 0.3), pa(driva(0.5 * s, 0.16, 0.6, k + 6), q.x - 0.9 * s, y, q.z - 0.2));
      pensel.lagg(pz, ...[pa(farga(new THREE.CylinderGeometry(K.pump * 0.8, K.pump * 0.86, 0.14, 26), JARN), px, y + 0.05, pz), pa(ring(K.pump * 0.84, 0.09, LJUSJARN), px, y + 0.06, pz, [P / 2, 0, 0]), ...skylt(farg, 0, 1.15).map((g) => pa(g, px + Math.sign(px) * 1.35, y, pz - 0.5))].map(kall));
    });
    const [a, b] = d.kanoner, [ax, az] = a.pump, [bx, bz] = b.pump, sx = -7.2;
    const vagar: P3[][] = [
      [[ax - 0.7, y + 0.1, az], [ax - 1.7, y + 0.09, az + 0.35], [ax - 2.8, y + 0.1, az - 0.7], [a.x + 0.6, y + 0.42, a.z + 0.1]],
      [[bx - 0.7, y + 0.1, bz], [bx - 1.8, y + 0.12, bz - 0.9], [sx, y + 1.1, z0 + 1], [sx, y + 2.15, z0 + 0.8], [sx, y + 1.5, z0 - 3.5], [sx, y + 1.25, (z0 + z1) / 2], [sx, y + 1.5, z1 + 3.5], [sx, y + 2.15, z1 - 0.8], [sx + 0.2, y + 1, z1 - 1.1], [sx + 2, y + 0.12, b.z + 0.4], [b.x - 1.8, y + 0.1, b.z + 0.3], [b.x - 0.35, y + 0.34, b.z]],
    ];
    this.slangar = vagar.map((p) => new THREE.CatmullRomCurve3(p.map((q) => new V3(...q)), false, 'catmullrom', 0.4));
    this.slangar.forEach((kurva, k) => {
      // Slangen har en rand i färgen på den som pumpar, och läggs i bitar så att bara det som syns ritas.
      const n = k ? 4 : 1, farg = k ? GUL : BLA;
      for (let j = 0; j < n; j++) { const p = Array.from({ length: 9 }, (_, i): P3 => kurva.getPoint((j + i / 8) / n).toArray() as P3); pensel.lagg(p[4][2], kall(ror(p, 0.085, (x, _y, z) => (Math.sin((x + z) * 6) > 0.55 ? farg : JARN), 40, 9))); }
    });
    for (const z of [z0 + 0.8, z1 - 0.8]) pensel.lagg(z, ...[pa(piller(0.1, 2.3, (_x, h) => bland(MORK, TRA, 0.5 + h * 0.2)), sx, y + 1.1, z), pa(lada(0.7, 0.12, 0.14, TRA), sx, y + 2.1, z), pa(driva(0.45, 0.3, 0.45, 9), sx, y - 0.02, z), pa(driva(0.36, 0.12, 0.14, 10), sx, y + 2.2, z)].map(kall));
  }
  private get q(): Snokanonen { return (this.vy.v.egna as Fjallet).kanon; }
  /** Så högt når stenarna i källan. */
  private get sten() { return this.q.d.vatten + 1.5; }

  handelse(h: Handelse) {
    const runt = (n: number, r: number, upp: number, s = 0.24) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * P; this.rok.puff([h.x + Math.sin(a) * 0.3, h.y, h.z + Math.cos(a) * 0.3], [Math.sin(a) * r, upp, Math.cos(a) * r], s, 0.9, 0.55, 2.2, 1.2); } };
    const stank = (n: number, r: number, tyngd: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * P + i, u = 0.7 + (i % 3) * 0.5; this.klumpar.kasta([h.x, h.y, h.z], [h.x + Math.sin(a) * u * r, this.q.d.vatten - 0.2, h.z + Math.cos(a) * u * r], tyngd, 0.8, 0.09 + (i % 4) * 0.035); } };
    if (h.typ === 'fjall:pumpar') this.pa.push({ k: h.nr ?? 0, f: 0 });
    if (h.typ === 'fjall:kallan') runt(12, 1.9, 2.6, 0.4), stank(16, 1.3, 1.9);
    if (h.typ === 'fjall:hyllan') runt(10, 1.7, 0.7), stank(10, 1.5, 0.8);
    // Skottet: en ring av snörök ur mynningen.
    if (h.typ === 'fjall:skott') runt(9, 1.5, 0.6, 0.3), this.rok.puff([h.x, h.y, h.z], [0, 0.6, 3], 0.4, 0.8, 0.6, 2.4, 1);
    if (h.typ === 'fjall:kulplums') runt(10, 1.4, 2.2, 0.34), stank(12, 1.1, 1.5);
    if (h.typ === 'fjall:sjunker' || h.typ === 'fjall:smalter') runt(12, 1.5, 0.3, 0.34), stank(14, 1.6, 0.5);
  }

  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { q, vy } = this, { d } = q, { film, v } = vy, [z0, z1] = d.kant, o = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion();
    const flockar = [...this.kanoner, ...this.plattor, this.hyllor, this.pulser, this.bollar, this.prickar], nara = !film && v.hundar.some((h) => h.z < z0 + 22 && h.z > z1 - 16), L = v.hundar[v.med('skall')], over = q.over(L);
    flockar.forEach((f) => f.borja());
    d.kanoner.forEach((p, k) => {
      const a = q.sikte[k], skak = q.stral[k] * Math.sin(t * 41 + k) * 0.012, [px, pz] = p.pump, bak = k ? 0.42 * q.rekyl ** 2 : q.stral[k] * 0.05 + q.tag[k] * 0.04;
      const th = p.mot < 0 ? -a : P + a;
      this.kanoner[k].lagg(p.z, o.compose(new V3(p.x + Math.sin(th) * bak, d.y, p.z + Math.cos(th) * bak), Q.setFromEuler(e.set(skak, th + skak, 0)), new V3(1, 1 + skak * 2, 1)));
      this.plattor[k].lagg(pz, o.makeTranslation(px, d.y + 0.23 - q.tag[k] * 0.11, pz));
      // Snön far ut ur mynningen i en båge, och landar där reglerna säger.
      if (q.stral[k] > 0.4 && nara) {
        const s = STORLEK[k], ut = MYNNING * s, m = new V3(p.x - Math.sin(th) * Math.cos(LUTAR) * ut, d.y + AXEL[k] + Math.sin(LUTAR) * ut, p.z - Math.cos(th) * Math.cos(LUTAR) * ut), [lx, lz] = q.landar[k], l = Math.hypot(lx - m.x, lz - m.z), n = d.hyllor.findIndex(([x, z]) => Math.hypot(x - lx, z - lz) < K.r), ny = n < 0 ? d.vatten : this.sten + (d.y - this.sten) * q.hyllor[n].f;
        for (this.skjuter[k] += dt * 54; this.skjuter[k] > 1; this.skjuter[k]--) {
          const r = Math.random, sp = 0.95;
          this.klumpar.kasta([m.x, m.y, m.z], [lx + (r() - 0.5) * 2 * sp, ny, lz + (r() - 0.5) * 2 * sp], 1 + l * 0.13 + r() * 0.3, 0.42 + l * 0.026, 0.11 + r() * 0.13);
          if (r() < 0.35) this.rok.puff([m.x, m.y, m.z], [-Math.sin(th) * 6 + (r() - 0.5), 2.4, -Math.cos(th) * 6 + (r() - 0.5)], 0.2, 0.7, 0.5, 3, 2);
          if (r() < 0.35) this.rok.puff([lx + (r() - 0.5), ny + 0.2, lz + (r() - 0.5)], [(r() - 0.5) * 2, 0.9, (r() - 0.5) * 2], 0.3, 0.7, 0.5, 2.2, 1.5);
        }
      }
      const i = q.siktar(k), h = v.hundar[i], [hx, hz] = q.handtag(k), visa = !film && !q.klar && nara && !q.haller[k] && (k ? over : !over), l = Math.hypot(h.x - hx, h.z - hz), vem = p.siktar;
      this.tag[k].g.position.set(hx, d.y + 0.05, hz);
      this.tag[k].rita(t, dt, { visa, nara: l < 1.25 });
      // Den närmre knappen hänger över kanonen och den bortre bredvid den, så att de aldrig täcker den som står vid handtaget. Där borta är bildens överkant nära.
      this.knappar[vem].g.position.set(hx + k * 1.4, d.y + (k ? 1 : 3.6), hz);
      this.knappar[vem].rita(t, dt, visa && l < 6, l < 1.25);
      this.pumptass[k].rita(t, dt, !film && !q.klar && nara && (k ? over : !over) && !q.redo(q.pumpar(k)));
      if (q.haller[k]) hundar[i].hallning = { ...hundar[i].hallning, mun: 1 };
    });
    // Trycket syns som en bula som springer genom slangen, från pumpen till kanonen.
    this.pa = this.pa.filter((p) => (p.f += dt / (p.k ? 0.75 : 0.4)) < 1);
    for (const p of this.pa.slice(-8)) { const m = this.slangar[p.k].getPoint(p.f), s = Math.sin(p.f * P) ** 0.4; this.pulser.lagg(m.z, o.compose(m, Q.identity(), new V3(s, s, s))); }
    d.hyllor.forEach(([x, z], n) => {
      const y = q.hyllor[n], f = y.f, oro = y.bar && y.kvar < 4 && !q.klar ? Math.sin(t * 5 + n) * 0.012 : 0;
      if (f > 0.03) this.hyllor.lagg(z, o.compose(new V3(x, this.sten, z), Q.identity(), new V3(0.4 + 0.6 * f + oro, f, 0.4 + 0.6 * f - oro)));
      this.tassar[n].liten.rita(t, dt, !film && !q.klar && y.bar && !over);
      this.tassar[n].stor.rita(t, dt, !film && !q.klar && y.bar && y.hard && over);
      // Den som håller på att smälta droppar.
      if (nara && y.bar && !q.klar && y.kvar < 5 && Math.random() < dt * 14) { const a = Math.random() * 2 * P; this.klumpar.kasta([x + Math.sin(a) * 1.6, d.y - 0.25, z + Math.cos(a) * 1.6], [x + Math.sin(a) * 1.7, d.vatten, z + Math.cos(a) * 1.7], 0.02, 0.55, 0.075, 0, true); }
    });
    for (const b of q.kulor) if (b.pa) {
      this.bollar.lagg(b.z, o.compose(new V3(b.x, b.y, b.z), Q.setFromEuler(e.set(t * 9, t * 4, 0)), new V3(1, 1, 1)));
      if (Math.random() < dt * 40) this.rok.puff([b.x, b.y, b.z], [0, 0.2, 0], 0.26, 0.6, 0.5, 1.6, 1);
    }
    // Prickar i en båge från mynningen dit nästa snöboll landar. De blir stora när den kommer att träffa en hylla som behöver det.
    const siktar = q.haller[1] && !q.klar && !film, traffar = siktar && q.last >= 0 && !q.hyllor[q.last].hard;
    this.pekar += ((traffar ? 1 : siktar ? 0.45 : 0) - this.pekar) * Math.min(1, dt * 12);
    if (siktar) q.nedslag.forEach((m, n) => (this.mal[n] += (m - this.mal[n]) * Math.min(1, dt * 16)));
    if (this.pekar > 0.03) {
      const [a, b] = [q.mynning, this.mal], l = Math.hypot(b[0] - a[0], b[2] - a[2]), antal = Math.min(11, Math.max(4, Math.round(l / 1.15))), hog = 4 * (0.66 + l / K.kula.fart);
      for (let n = 1; n <= antal; n++) { const f = (n - 0.5 + ((t * 1.4) % 1) * 0.999) / antal; if (f > 0.96) continue; const s = this.pekar * Math.min(1, f * 7, (0.98 - f) * 7) * (0.75 + 0.35 * f); this.prickar.lagg(a[2] + (b[2] - a[2]) * f, o.compose(new V3(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + hog * f * (1 - f), a[2] + (b[2] - a[2]) * f), Q.identity(), new V3(s, s, s))); }
    }
    // Ångan stiger ur källan hela tiden.
    if (nara) for (this.anga += dt * 14; this.anga > 1; this.anga--) { const r = Math.random; this.rok.puff([(r() - 0.5) * 21, d.vatten + 0.2, z0 - 1.4 - r() * (z0 - z1 - 2.8)], [(r() - 0.5) * 0.5, 1.5 + r() * 0.7, 0.1], 0.7 + r() * 0.5, 3.2, 0.34, 2.8, -0.15); }
    flockar.forEach((f) => f.klar());
  }
}
