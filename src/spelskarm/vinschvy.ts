import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import type { TungLage, Vinschen } from '../regler/vinschen';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import type { Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { Golvtass, paSno } from './fjalltecken';
import { driva, istapp } from './fjallvaxt';
import { boll, cyl, farga, ihop, kantad, pa, piller, sak, slump, utanSkugga } from './former';
import type { P3 } from './mjuk';
import { Visare } from './pilar';
import { isen, isnat, repfarg, R_REP } from './repvy';
import { VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, P = Math.PI, VARV = P * 2;
const TRA = '#a8714c', MORK = '#6e4531', LJUS = '#c08a5e', JARN = '#4a4f6d';
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
/** Kugghjulen: det lilla sitter på veven och det stora på trumman. Fyra varv på veven blir ett på trumman. */
const STORA = { r: 1.04, kuggar: 32 }, LILLA = { r: 0.26, kuggar: 8 }, UTVAXLING = STORA.kuggar / LILLA.kuggar;
/** Repet ligger i en rulle framför det stora hjulet och växer varv för varv: navets radie, repets mitt på första varvet, hur mycket det växer per radian och hur mycket som ligger där från början. */
const NAV = 0.26, BOTTEN = NAV + R_REP, STIGNING = 0.15 / VARV, START = 0.35 * VARV;
/** Så långt ut från axeln handtaget sitter. */
const VEV = 0.19;
/** Var allt är på djupet, räknat från vinschens mitt. */
const Z = { hjul: -0.42, rep: -0.26, fram: 0, bak: -0.68, handtag: 0.33 };
/** Så många varv rep, i radianer, ligger det på trumman när `s` meter är uppvindat. */
const rullen = (s: number) => (Math.sqrt(BOTTEN ** 2 + 2 * STIGNING * (Math.max(0, s) + BOTTEN * START + (STIGNING * START ** 2) / 2)) - BOTTEN) / STIGNING;

/** Ett kugghjul av trä med ekrar, i planet x och y. `fas` är vinkeln där en kugg pekar. */
function kugghjul(R: number, n: number, tjock: number, fas: number, ekrar: number, nav: number, farg: (r: number, a: number) => string): G {
  const kugg = Math.min(0.055, R * 0.22), form = new THREE.Shape(), N = n * 8;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * VARV, r = R + kugg * klam(Math.cos((a - fas) * n) * 1.9, -1, 1);
    if (i) form.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else form.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  // Mellan ekrarna är det tomt, så att man ser att det snurrar.
  for (let k = 0; k < ekrar; k++) {
    const hal = new THREE.Path(), a0 = ((k + 0.5) / ekrar) * VARV, halv = P / ekrar - 0.2, ut = R - kugg - 0.115, inn = nav + 0.05, p: [number, number][] = [];
    for (let i = 0; i <= 8; i++) p.push([ut, a0 - halv + (i / 8) * 2 * halv]);
    for (let i = 0; i <= 4; i++) p.push([inn, a0 + (halv - (i / 4) * 2 * halv) * 0.55]);
    p.forEach(([r, a], i) => (i ? hal.lineTo(Math.cos(a) * r, Math.sin(a) * r) : hal.moveTo(Math.cos(a) * r, Math.sin(a) * r)));
    form.holes.push(hal);
  }
  const g = new THREE.ExtrudeGeometry(form, { depth: tjock - 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.014, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -tjock / 2 + 0.015);
  return farga(g, (x, y) => farg(Math.hypot(x, y), Math.atan2(y, x)));
}
/** En stock mellan två punkter, med runda ändar. */
export function stock(a: P3, b: P3, r: number, farg = TRA): G {
  const A = new V3(...a), B = new V3(...b), l = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
  return farga(piller(r, l, farg), (x, y, z) => (Math.sin(Math.atan2(x, z) * 5 + y * 3 + l * 9) > 0.72 ? MORK : Math.abs(y) > l / 2 ? LJUS : farg)).applyMatrix4(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new V3(1, 1, 1)));
}
/** En tunga av is, med spetsen vid x = `spets` och resten inne i väggen. Den är tjock, rund i kanten och full av istappar under. */
function tunga({ t }: TungLage, vagg: number): G {
  const s = t.at, mitt = (t.under + t.over) / 2, halv = (t.over - t.under) / 2, zt = t.fram - 0.8;
  // Uppifrån: tre rundlar som smälter ihop, från spetsen och snett in mot väggen.
  const rundlar: [number, number, number][] = [[t.spets - s * 0.8, zt, 0.8], [t.spets - s * 1.75, zt - 0.55, 1.05], [t.spets - s * 3.1, vagg - 0.3, 1.5]];
  const plan = (x: number, z: number) => {
    let d = 9;
    rundlar.forEach(([a, b, r], i) => {
      const [c, e, q] = rundlar[Math.min(2, i + 1)], u = c - a, w = e - b, f = u || w ? klam(((x - a) * u + (z - b) * w) / (u * u + w * w)) : 0;
      d = Math.min(d, Math.hypot(x - a - u * f, z - b - w * f) - r - (q - r) * f);
    });
    return d;
  };
  const falt = (x: number, y: number, z: number) => {
    const n = brus(x * 1.5 + 7, y * 1.5, z * 1.5) - 0.5, p = plan(x, z) + n * 0.1, tjock = halv * (0.62 + 0.38 * mjukt(-p / 0.9)), h = Math.abs(y - mitt - (halv - tjock) * 0.5) - tjock + n * 0.12;
    const k = Math.max(0.34 - Math.abs(p - h), 0) / 0.34;
    return Math.max(p, h) + k * k * 0.34 * 0.25;
  };
  const xs = [t.spets, t.spets - s * 4.7].sort((a, b) => a - b), is = isnat(falt, [[xs[0] - 0.35, t.under - 0.35, vagg - 0.7], [xs[1] + 0.35, t.over + 0.35, t.fram + 0.35]], 0.15);
  const tappar = Array.from({ length: 13 }, (_, i) => {
    const x = t.spets - s * (0.35 + i * 0.23 + slump(i, 3) * 0.15), z = zt + 0.62 - slump(i, 5) * 1.3 - Math.max(0, i - 5) * 0.12, l = 0.22 + slump(i, 7) * 0.42;
    return { x, z, l, i };
  }).filter(({ x, z }) => plan(x, z) < -0.12 && z > vagg + 0.2).map(({ x, z, l, i }) => kantad(pa(istapp(l, 0.05 + l * 0.13, i), x, t.under + 0.1, z), 0.7));
  return ihop([kantad(is), ...tappar]);
}

/** Vinschen på hyllan i bild: hjulen, trumman, repet som lindas upp och spärrhaken, och istungorna som sticker ut i vägen för den som vevas upp. */
export class Vinschvy {
  readonly w: Vinschen;
  private trumma = new THREE.Group();
  private vev = new THREE.Group();
  private hake: THREE.Object3D;
  private lindat: G;
  /** Så många ringar repet på trumman har, och hur lång varje är i radianer. */
  private bit = { ringar: 0, sidor: 7, vinkel: 0 };
  private tungor: { g: THREE.Object3D; langd: number; skak: number }[];
  private krok;
  private hall;
  private tag;
  private tass: Golvtass;
  private knapp = new Handlingsknapp('skall', 0.62, 60);
  private pil = new Visare('klibb');
  private hallknapp = new Handlingsknapp('klibb', 0.58, 60);
  private upp: Visare;
  private fore = 0;
  /** Vinkeln där repet lämnar den tomma trumman. */
  private ur0: number;

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    this.w = (vy.v.egna as Fjallet).vinsch;
    const { d } = this.w, [x, y, z] = d.trumma, [vx, gy, vz] = d.vev, [cx, cy] = this.axel, at = Math.sign(cx - x);
    this.ur0 = this.slapper(BOTTEN);
    // ---------- Det som står still: en ställning av runda stockar, med snö på ----------
    const zf = z + Z.fram, zb = z + Z.bak, golv = gy + 0.07, [hx, hy] = this.fastet;
    kall.lagg(z,
      // Baktill två sneda ben upp till axeln, och en hög stolpe som håller spärrhaken.
      stock([x - 1.05, golv, zb], [x + 1.05, golv, zb], 0.08), stock([x - 0.92, golv, zb], [x - 0.03, y + 0.02, zb], 0.08), stock([x + 0.92, golv, zb], [x + 0.03, y + 0.02, zb], 0.08), stock([hx, golv, zb - 0.04], [hx, hy + 0.12, zb - 0.04], 0.085),
      // Framtill två smalare, så att man ser rullen med rep bakom.
      stock([x - 0.86, golv, zf], [x + 0.86, golv, zf], 0.07, LJUS), stock([x - 0.72, golv, zf], [x - 0.02, y + 0.01, zf], 0.055, LJUS), stock([x + 0.72, golv, zf], [x + 0.02, y + 0.01, zf], 0.055, LJUS),
      stock([x - 0.8, golv + 0.03, zf + 0.14], [x - 0.8, golv + 0.03, zb - 0.16], 0.065), stock([x + 0.8, golv + 0.03, zf + 0.14], [x + 0.8, golv + 0.03, zb - 0.16], 0.065),
      // Och två stolpar för veven.
      stock([cx, golv, zf], [cx, cy + 0.1, zf], 0.06), stock([cx, golv, zb], [cx, cy + 0.1, zb], 0.06), stock([cx, golv + 0.02, zf + 0.1], [cx, golv + 0.02, zb - 0.1], 0.06, LJUS),
      pa(cyl(0.035, 0.035, 0.42, JARN, 8), hx, hy, zb + 0.16, [P / 2, 0, 0]),
      ...[[hx, hy + 0.22, zb - 0.04, 0.14], [x, y + 0.12, zb, 0.12], [cx, cy + 0.17, zb, 0.09]].map(([a, b, c, r]) => pa(boll(r, '#ffffff', 10), a, b, c, [0, 0, 0], [1.15, 0.62, 1.1])),
      pa(driva(0.8, 0.26, 0.5, 31), x - 0.75, gy, zb - 0.12), pa(driva(0.55, 0.17, 0.32, 32), x + 0.5, gy, zf + 0.1), pa(driva(0.42, 0.16, 0.34, 33), cx + at * 0.1, gy, zb - 0.1));
    // ---------- Det stora hjulet, med navet som repet rullas upp på ----------
    const nerat = Math.atan2(cy - y, cx - x), tra = (r: number, a: number) => (r > STORA.r - 0.04 ? MORK : Math.sin(a * 6 + r * 30) > 0.8 ? '#96633f' : r > STORA.r - 0.18 ? TRA : LJUS), a0 = this.ur0 - START;
    this.trumma.add(sak(ihop([
      kantad(kugghjul(STORA.r, STORA.kuggar, 0.13, nerat, 6, 0.3, tra).translate(0, 0, Z.hjul), 1),
      kantad(pa(cyl(NAV, NAV, 0.24, '#8a5a3c', 18), 0, 0, Z.rep, [P / 2, 0, 0]), 0.8),
      kantad(pa(cyl(0.07, 0.07, Z.fram - Z.bak + 0.26, JARN, 10), 0, 0, (Z.fram + Z.bak) / 2 + 0.02, [P / 2, 0, 0]), 0.6), kantad(pa(boll(0.1, JARN, 12), 0, 0, Z.fram + 0.13, [0, 0, 0], [1, 1, 0.7]), 0.6),
      // Kroken där repets ögla ska sitta, i repets röda färg.
      kantad(pa(cyl(0.045, 0.045, 0.32, JARN, 8), Math.cos(a0) * BOTTEN, Math.sin(a0) * BOTTEN, Z.rep + 0.04, [P / 2, 0, 0]), 0.7), kantad(pa(boll(0.075, '#e63f52', 10), Math.cos(a0) * BOTTEN, Math.sin(a0) * BOTTEN, Z.rep + 0.21), 0.7),
    ]), 0.034));
    vy.lagg(this.trumma, x, y, z);
    // Repet på trumman är en lång spiral. Bara den del som är uppvindad syns.
    const slut = rullen(12.5), ringar = Math.ceil((slut / VARV) * 22), { sidor } = this.bit, { ur0 } = this;
    const spiral = new (class extends THREE.Curve<THREE.Vector3> { getPoint(f: number) { const s = f * slut, a = ur0 - START + s, r = BOTTEN + STIGNING * s; return new V3(Math.cos(a) * r, Math.sin(a) * r, Z.rep + Math.sin(s * 2.7) * 0.012); } })();
    // Jämna steg i vinkel, både för platsen och för riktningen.
    spiral.getPointAt = spiral.getPoint;
    spiral.getTangentAt = spiral.getTangent;
    this.lindat = new THREE.TubeGeometry(spiral, ringar, R_REP, sidor).toNonIndexed().deleteAttribute('uv');
    const f = new Float32Array(this.lindat.attributes.position.count * 3);
    for (let i = 0; i < f.length / 3; i++) repfarg(Math.floor(i / (sidor * 6)), Math.floor((i % (sidor * 6)) / 6)).toArray(f, i * 3);
    this.lindat.setAttribute('color', new THREE.BufferAttribute(f, 3));
    Object.assign(this.bit, { ringar, vinkel: slut / ringar });
    this.trumma.add(sak(this.lindat, 0.024));
    // ---------- Veven och det lilla hjulet ----------
    this.vev.add(sak(ihop([
      kantad(kugghjul(LILLA.r, LILLA.kuggar, 0.15, nerat + P + P / LILLA.kuggar, 0, 0, (r) => (r > 0.21 ? '#8c5b3d' : '#c98f5c')), 1),
      kantad(pa(cyl(0.05, 0.05, 0.86, JARN, 10), 0, 0, 0.2, [P / 2, 0, 0]), 0.7),
      // Armen och handtaget, i den lilla hundens färg.
      kantad(pa(piller(0.038, VEV, JARN), 0, VEV / 2, Z.handtag - Z.hjul - 0.17), 0.8), kantad(pa(piller(0.055, 0.25, VEMFARG.skall), 0, VEV, Z.handtag - Z.hjul, [P / 2, 0, 0]), 1),
    ]), 0.03));
    utanSkugga(this.vev);
    vy.lagg(this.vev, cx, cy, z + Z.hjul);
    this.hake = sak(ihop([kantad(pa(boll(0.06, JARN, 10), 0, 0, 0), 1), kantad(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new V3(-0.12, 0.04, 0), new V3(0, 0, 0), new V3(0.2, 0.05, 0), new V3(0.34, 0, 0), new V3(0.38, -0.08, 0)]), 12, 0.038, 7), JARN), 1)]), 0.026);
    utanSkugga(this.hake);
    vy.lagg(this.hake, hx, hy, z + Z.hjul);
    // ---------- Istungorna ----------
    const vagg = d.hylla[2];
    this.tungor = this.w.tungor.map((q) => {
      // Den räknas från roten, så att den blir kortare när en bit går av.
      const rot = q.t.spets - q.t.at * 3.4, g = isen(tunga(q, vagg).translate(-rot, 0, 0), 0.05);
      vy.lagg(utanSkugga(g), rot, 0, 0);
      Object.assign(vy.bitar.at(-1)!, { z: vagg + 1.5, d: 3 });
      return { g, langd: Math.abs(rot - q.t.spets), skak: 0 };
    });
    // ---------- Så här gör man ----------
    this.krok = paSno(vy.ring(0.66, 'skall', 'klick', vx, gy + 0.05, vz));
    this.hall = paSno(vy.ring(0.66, 'skall', 'hall', vx, gy + 0.05, vz));
    this.tag = paSno(vy.ring(0.9, 'klibb', 'hall', this.w.krok[0], 0.34, this.w.krok[2]));
    this.tass = new Golvtass(vy, 'skall', vx, gy, vz, 0.95);
    this.upp = new Visare('klibb');
    vy.rot.add(this.knapp.g, this.hallknapp.g, this.pil.g, this.upp.g);
  }
  /** Vevens axel, i x och y. Den sitter på den sida där den lilla står, så lågt att den når. */
  private get axel(): [number, number] {
    const { trumma: [x, y], vev: [vx, gy] } = this.w.d, l = STORA.r + LILLA.r, ner = y - gy - 0.54;
    return [x + Math.sign(vx - x) * Math.sqrt(l * l - ner * ner), y - ner];
  }
  /** Där spärrhaken sitter, i x och y. */
  private get fastet(): [number, number] {
    const [x, y] = this.w.d.trumma;
    return [x - 0.68, y + 1.1];
  }
  /** Så mycket har trumman vridit sig. */
  private get varv() { return rullen(this.w.inne) - START; }
  /** Vinkeln där repet lämnar trumman, över toppen och iväg mot trissan, när rullen har radien `r`. */
  private slapper(r: number) {
    const { d: { trumma: [x, y] }, krok: [kx, ky] } = this.w, dx = kx + 0.15 - x, dy = ky - 0.1 - y;
    return Math.atan2(dy, dx) - Math.acos(r / Math.hypot(dx, dy));
  }
  /** Mitt på vevens handtag, i världen. */
  handtag(): THREE.Vector3 {
    const [cx, cy] = this.axel, a = this.varv * UTVAXLING + P / 2;
    return new V3(cx + Math.cos(a) * VEV, cy + Math.sin(a) * VEV, this.w.d.trumma[2] + Z.handtag);
  }
  /** Där repet lämnar trumman. */
  ur(): THREE.Vector3 {
    const [x, y, z] = this.w.d.trumma, r = BOTTEN + STIGNING * rullen(this.w.inne), a = this.slapper(r);
    return new V3(x + Math.cos(a) * r, y + Math.sin(a) * r, z + Z.rep);
  }
  /** Punkterna där repet viker sig runt en istunga på väg från trissan ner till `a`. */
  runtom(k: THREE.Vector3, a: THREE.Vector3): THREE.Vector3[] {
    const ut: THREE.Vector3[] = [];
    [...this.w.tungor].reverse().forEach((q, i) => {
      const { t } = q, y = (t.under + t.over) / 2, fran = ut.at(-1) ?? k;
      if (this.w.innanfor <= i || a.y > t.under) return;
      const f = (fran.y - y) / (fran.y - a.y), x = fran.x + (a.x - fran.x) * f, kant = this.w.spets(q) + t.at * (R_REP + 0.05);
      if ((x - kant) * t.at < 0) ut.push(new V3(kant, y, fran.z + (a.z - fran.z) * f));
    });
    return ut;
  }

  handelse(h: Handelse) {
    const { hundarna: { rok }, w } = this, q = h.nr === undefined ? null : w.tungor[h.nr];
    if (h.typ === 'fjall:slag' && q) {
      // Snön uppe på tungan rasar ner över den som slog i.
      this.tungor[h.nr!].skak = 1;
      this.hundarna.snoa(h.hund!, 1.7);
      for (let i = 0; i < 12; i++) {
        const a = slump(i, q.missar) - 0.5, z = h.z + 0.1 + slump(i, 31) * 0.8;
        this.klumpar.kasta([h.x + a * 1.5, q.t.over - 0.1, z], [h.x + a * 2.6 + (slump(i, 5) - 0.5), h.y - 3.4 - slump(i, 9) * 1.6, z + 0.5], 0.5 + slump(i, 11) * 0.4, 0.75 + slump(i, 13) * 0.3, 0.09 + slump(i, 17) * 0.13, i * 0.012);
      }
      for (let i = 0; i < 8; i++) rok.puff([h.x + (i / 7 - 0.5) * 1.4, h.y + 0.1, h.z + 0.5], [(i / 7 - 0.5) * 2.4, 0.5 - (i % 3) * 0.5, 0.7], 0.26, 0.8 + (i % 3) * 0.15, 0.7, 2.4, 1.2);
    }
    // Det knakar i spetsen medan den som hänger väntar under den, så att man ser att den snart går av.
    if (h.typ === 'fjall:sprakar' && q) {
      this.tungor[h.nr!].skak = Math.max(this.tungor[h.nr!].skak, 0.7);
      for (let i = 0; i < 3; i++) { const a = slump(i, Math.round(w.vantat * 10)) - 0.5; this.klumpar.kasta([h.x + a * 0.7, h.y + 0.1, h.z + a * 0.6], [h.x + a * 1.1, h.y - 3.6 - i * 0.7, h.z + a], 0.45 + i * 0.1, 0.05, 0.07 + slump(i, 23) * 0.06, i * 0.05); }
      rok.puff([h.x, h.y + 0.1, h.z + 0.3], [0, -0.5, 0.3], 0.14, 0.5, 0.5, 1.8);
    }
    if (h.typ === 'fjall:spets') {
      for (let i = 0; i < 7; i++) this.klumpar.kasta([h.x + (slump(i, 2) - 0.5) * 0.3, h.y + 0.1 + slump(i, 4) * 0.5, h.z + (slump(i, 6) - 0.5) * 1.3], [h.x + (slump(i, 8) - 0.5) * 2, h.y - 4.5 - slump(i, 10) * 2, h.z + 0.6 + (slump(i, 12) - 0.3) * 1.4], 0.4, 0.8 + slump(i, 14) * 0.25, 0.13 + slump(i, 16) * 0.12, 0, true, undefined, true);
      for (let i = 0; i < 4; i++) rok.puff([h.x, h.y + 0.2, h.z + 0.4], [(i - 1.5) * 0.9, 0.3, 0.6], 0.2, 0.6, 0.55, 2);
    }
    if (h.typ === 'fjall:forbi' && q) for (let i = 0; i < 5; i++) rok.puff([h.x + q.t.at * -0.5, q.t.over + 0.1, h.z + 0.5], [q.t.at * -(0.4 + i * 0.25), 0.5 + (i % 2) * 0.3, 0.4], 0.16, 0.6, 0.5, 2);
  }

  /** Körs efter hundarna, när veven står där den ska. */
  rita(t: number, dt: number) {
    const { w, vy } = this, { v, film } = vy, L = v.med('skall'), S = v.med('klibb'), liten = v.hundar[L], stor = v.hundar[S], kugg = VARV / STORA.kuggar;
    this.trumma.rotation.z = -this.varv;
    this.vev.rotation.z = this.varv * UTVAXLING;
    const { vev } = this.hundarna, [cx, cy] = this.axel;
    vev.tag.copy(this.handtag());
    vev.axel.set(cx, cy, vev.tag.z);
    vev.vinkel = this.vev.rotation.z + P / 2;
    // Haken lyfts av varje kugg som går förbi och faller ner bakom den.
    const fas = ((this.varv / kugg + 0.42) % 1 + 1) % 1, ner = w.inne < this.fore - 1e-4;
    this.fore = w.inne;
    this.hake.rotation.z = ner ? 0.42 + Math.sin(t * 60) * 0.06 : -0.02 + 0.17 * (fas < 0.86 ? fas / 0.86 : (1 - fas) / 0.14);
    this.trumma.children[1].visible = w.hakad;
    this.lindat.setDrawRange(0, w.hakad ? Math.min(this.bit.ringar, Math.ceil((START + this.varv) / this.bit.vinkel)) * this.bit.sidor * 6 : 0);
    w.tungor.forEach((q, i) => {
      const m = this.tungor[i];
      m.skak = Math.max(0, m.skak - dt * 2.6);
      m.g.scale.x = 1 - q.av / m.langd;
      m.g.position.y = Math.sin(t * 70) * 0.03 * m.skak;
    });
    // Tecknen. Ringen är borta så länge det är läge att vänta, och knappen tänds precis när det är dags.
    const klar = w.klar(), paHyllan = !film && !klar && w.paHyllan(liten), vid = liten.ombord === 'vinschen' || w.vid(liten, L), nasta = w.nasta(), haller = w.haller();
    const vanta = w.lage === 'hanger' && !!nasta && !nasta.vid && nasta.t.under - stor.y - INST.fjall.vinsch.kropp < 0.55 && !w.fritt();
    this.krok.rita(t, dt, { visa: paHyllan && !w.hakad, nara: vid });
    this.hall.rita(t, dt, { visa: paHyllan && w.hakad && haller && !vanta, nara: vid, haller: liten.ombord === 'vinschen' && w.fart > 0.05 });
    this.tass.rita(t, dt, paHyllan && liten.ombord !== 'vinschen');
    const dags = w.dags(), [vx, gy, vz] = w.d.vev;
    this.knapp.g.position.set(vx + 0.15, gy + 2.05, vz);
    this.knapp.rita(t, dt, paHyllan && (!w.hakad || dags), vid);
    const hanger = !film && w.lage === 'hanger', at = nasta?.t.at ?? 1;
    if (nasta) this.pil.g.position.set(stor.x + at * 1.75, stor.y + 0.35, stor.z + 0.6);
    // Den som glider ner för att den har släppt knappen ser den i stället för pilen.
    this.pil.rita(t, dt, hanger && stor.hallerFormaga && !!nasta && !nasta.vid, at < 0 ? P / 2 : -P / 2);
    if (hanger) this.upp.g.position.set(stor.x + 1.25, stor.y + 0.5, stor.z + 0.6), this.hallknapp.g.position.set(stor.x - 0.1, stor.y + 2.3, stor.z + 0.6);
    this.upp.rita(t, dt, hanger && stor.hallerFormaga && !nasta, 0);
    this.hallknapp.rita(t, dt, hanger && !stor.hallerFormaga, true);
    // Den som har tappat taget ser var repet hänger.
    const rep = w.grepp()[0], y = stor.y > 5 ? stor.y : 0.34;
    this.tag.g.parent!.position.set(stor.y > 5 ? stor.x : w.krok[0], y + 0.05, w.krok[2]);
    this.tag.rita(t, dt, { visa: !film && !klar && !!rep && w.lage === 'mark', nara: !!rep && Math.hypot(stor.x - rep.x, stor.z - rep.z) < 2.4, haller: !!stor.fast });
  }
}
