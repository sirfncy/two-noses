import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { drivhojd, drivut, type Snodrivan } from '../regler/snodrivan';
import type { Handelse } from '../regler/varld';
import { isfargen, snofarg } from './fjallfarg';
import type { Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { Golvtass, paSno } from './fjalltecken';
import { istapp } from './fjallvaxt';
import { boll, farga, ihop, pa, ror, sak, slump } from './former';
import type { P3 } from './mjuk';
import { avsno, snonat } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const V3 = THREE.Vector3, P = Math.PI;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
/** Hur mycket läppen lutar ner när grenen är borta, i radianer, och hur långt efter resten av snön kommer när den rasar, i sekunder. */
const LUTAR = 0.19, EFTER = 0.3;
/** Så stor del av grenen följer med svansen när den går av. */
const AV = 0.46;

/**
 * Drivan över klyftan. Det är samma snö hela tiden: varje punkt i nätet har en plats i drivan och en i bron, och när den rasar faller den dit.
 * Drivan är som en våg som är på väg att slå över kanten, med grenen under läppen.
 */
export class Snodrivvy {
  private r: Snodrivan;
  private g: THREE.BufferGeometry;
  /** Varje punkts plats i drivan och i bron, hur långt efter läppen den släpper och hur den tumlar. */
  private a: Float32Array;
  private b: Float32Array;
  private efter: Float32Array;
  private tuml: Float32Array;
  private hel = 0;
  private sprack = 1;
  private sprickor: { g: THREE.BufferGeometry; m: THREE.Mesh; mitt: P3[]; tjock: number }[];
  private tappar: THREE.Group;
  private nere: THREE.Group;
  private uppe: THREE.Group;
  /** Grenens fot just nu. Där tar svansen. */
  private fot = new V3();
  private darr = 0;
  private fjadrar = 9;
  private sedan = 9;
  private brott = 0;
  private nasta = 0;
  private forra = -1;
  /** Sekunder tills snömolnet når den som drog i grenen. */
  private sno = -1;
  private ringGren;
  private ringSkall;
  private tass: Golvtass;
  private knapp = new Handlingsknapp('skall', 0.7, 60);

  constructor(private vy: Varldsvy, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const r = (this.r = (vy.v.egna as Fjallet).driva), { d } = r, B = d.bro, golv = B.topp - B.h, h = B.h, x = B.b / 2, L = B.d / 2 + 0.8;
    // Bron: en bred, mjuk rygg av snö som fyller klyftan från kant till kant, med ovansidan precis i höjd med marken.
    const tvars = [-L, -L * 0.4, L * 0.3, L].map((z): [P3, P3, number, number, number] => [[-x + 1.05, h - 1.06, z], [x - 1.05, h - 1.1, z + 0.3], 1.1, 1.1, 0.4]);
    const g = (this.g = snonat([...tvars, [[-x + 1.05, h - 1.06, L], [-x + 1.05, h - 1.06, -L], 1.12, 1.12, 0.5], [[x - 1.05, h - 1.06, L], [x - 1.05, h - 1.06, -L], 1.12, 1.12, 0.5], [[-0.5, h - 2.6, L - 0.4], [0.5, h - 2.6, -L + 0.4], 2.2, 2.2, 1], [[-0.4, 0, L - 0.6], [0.4, 0, -L + 0.6], 2.9, 2.9, 1]], [[-4, -0.5, -L - 1.4], [4, h + 0.5, L + 1.4]], 0.2));
    g.computeBoundingBox();
    g.scale(1, (h + 0.03) / g.boundingBox!.max.y, 1).translate(0, golv, 0);
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!, p = g.attributes.position as THREE.BufferAttribute, n = p.count, [x0, x1] = d.x;
    p.setUsage(THREE.DynamicDrawUsage);
    (g.attributes.normal as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    // Ändarna ligger under snön på båda sidor, så att ingen kant sticker upp.
    for (let i = 0; i < n; i++) p.setY(i, p.getY(i) - 0.14 * mjukt((Math.abs(p.getZ(i)) - (B.d / 2 - 0.65)) / 0.6));
    this.b = Float32Array.from(p.array);
    this.a = new Float32Array(n * 3);
    this.efter = new Float32Array(n);
    this.tuml = new Float32Array(n * 3);
    // Drivans ovansida och undersida, från läppen och bakåt: z och höjden över marken.
    const under = d.under - d.y, linje = (q: [number, number][]) => new THREE.SplineCurve(q.map(([z, y]) => new THREE.Vector2(z, y)));
    const topp = linje([[d.lapp + 0.02, under + 0.5], [d.lapp - 0.5, d.h - 0.14], [d.lapp - 1.6, d.h + 0.14], [d.kron + 0.2, d.h + 0.05], [d.kron - 1.1, d.h * 0.68], [d.kron - 2.4, d.h * 0.26], [d.bak, -0.14]]);
    const botten = linje([[d.lapp - 0.02, under + 0.03], [d.lapp - 0.6, under + 0.03], [d.lapp - 1.5, under * 0.9], [d.kant + 0.45, under * 0.45], [d.kant - 0.2, -0.14], [d.kron - 1.4, -0.24], [d.bak + 0.1, -0.24]]);
    const [o, u_] = [new THREE.Vector2(), new THREE.Vector2()];
    for (let i = 0; i < n; i++) {
      const [bx, by, bz] = [p.getX(i), p.getY(i), p.getZ(i)], s = klam((bx - min.x) / (max.x - min.x)), w = klam((by - golv) / h), u = klam((max.z - bz) / (max.z - min.z)), ax = mot(x0, x1, s);
      topp.getPoint(u, o), botten.getPoint(u, u_);
      let z = mot(u_.x, o.x, w), y = mot(u_.y, o.y, w) * (drivhojd(d, ax) / d.h);
      // Läppen buktar som en våg och drar sig in mot kanten åt höger.
      if (z > d.kant) z = d.kant + (z - d.kant) * drivut(d, ax) + mjukt((z - d.kant) / 1.4) * (0.13 * Math.sin(ax * 2.1 + 1) + 0.07 * Math.sin(ax * 4.7));
      y += (brus(ax * 0.8 + 9, z * 0.75, 5) - 0.5) * 0.5 * w * Math.min(1, u * 3) * Math.min(1, (1 - u) * 3);
      // Längst till höger rinner den ut på marken, en bit in från kanten.
      const ut = mjukt((s - 0.66) / 0.34);
      z -= ut * mjukt((z - d.bak) / 3) * 0.75;
      y = y * (1 - 0.45 * ut) * (1 - mjukt((s - 0.82) / 0.18)) - 0.12 * mjukt((s - 0.8) / 0.2);
      // Till vänster ligger den uppe på det höga isblocket.
      if (ax < d.bro.x - d.bro.b / 2 - 0.05 && z > d.bro.z - d.bro.d / 2 - 0.3) y = Math.max(y, 2.34);
      this.a.set([ax - B.x, d.y + y, z - B.z], i * 3);
      this.efter[i] = EFTER * klam(u * 0.75 + (brus(ax * 1.1, y * 1.4, z * 1.1) - 0.25) * 0.55);
      this.tuml.set([3, 17, 31].map((k) => (brus(ax * 1.5 + k, y * 1.5, z * 1.5 + k) - 0.5) * 0.9), i * 3);
    }
    const snon = avsno(g, 0.05);
    vy.lagg(snon, B.x, 0, B.z);
    Object.assign(vy.bitar.at(-1)!, { z: (d.lapp + d.kron) / 2, d: 14 });

    // Sprickorna tvärs över drivan öppnar sig när den sjunker.
    const ytan = (x_: number, z_: number) => { let y = -9; for (let i = 0; i < n; i++) if (Math.hypot(this.a[i * 3] + B.x - x_, this.a[i * 3 + 2] + B.z - z_) < 0.22) y = Math.max(y, this.a[i * 3 + 1]); return y; };
    this.sprickor = [[d.kant + 0.45, -9.4, -5.7, 0.27], [d.kant + 1.6, -8.9, -6.6, 0.16]].map(([z_, v, h_, tjock], k) => {
      const mitt = Array.from({ length: 13 }, (_, i): P3 => { const a = mot(v, h_, i / 12), z = z_ + (i % 2 ? 0.16 : -0.12) + (slump(i, 3 + k) - 0.5) * 0.24 - 0.5 * mjukt((a + 6.6) / 1.4); return [a - B.x, ytan(a, z) - d.y + 0.015, z - d.kant]; });
      const gg = new THREE.BufferGeometry(), I: number[] = [];
      for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) { const q = i * 3 + j; I.push(q, q + 1, q + 3, q + 3, q + 1, q + 4); }
      gg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(39 * 3), 3).setUsage(THREE.DynamicDrawUsage)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(39 * 3).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)).setIndex(I);
      gg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 13 }, () => ['#7ea8e6', '#1f4590', '#5d8ddb'].map((c) => new THREE.Color(c).toArray())).flat(2)), 3));
      const m = new THREE.Mesh(gg, snofarg);
      m.receiveShadow = true;
      m.frustumCulled = false;
      vy.lagg(m, B.x, d.y, d.kant);
      return { g: gg, m, mitt, tjock };
    });
    // Istapparna under läppen.
    this.tappar = new THREE.Group();
    this.tappar.add(sak(ihop([-9, -8.55, -8, -7.6, -6.6, -6.1, -5.75].map((a, i) => { const ut = drivut(d, a), l = (0.3 + slump(i, 2) * 0.5) * (0.5 + 0.5 * ut); return pa(istapp(l, 0.07 + l * 0.09, i), a - B.x, under * (drivhojd(d, a) / d.h) + 0.06, (d.lapp - d.kant) * ut - 0.3 - slump(i, 5) * 0.3); })), 0.028, isfargen));
    vy.lagg(this.tappar, B.x, d.y, d.kant);
    vy.bitar.at(-1)!.d = 6;

    // Grenen: knotig och grå, med en klyka som tar emot under läppen. Den går av på mitten.
    const [fx, fy, fz] = d.fot, S = new V3(...d.stod).sub(new V3(fx, fy, fz)), bark = (a: number, y: number, z: number) => { const k = Math.sin(y * 9 + Math.atan2(a, z) * 4 + brus(a * 5, y * 3, z * 5) * 5); return k > 0.55 ? '#5a3f36' : k > -0.3 ? '#7d5a48' : '#97725a'; };
    const stam = (q: P3[], tjock: (f: number) => number, m: number) => {
      const c = new THREE.CatmullRomCurve3(q.map((k) => new V3(...k))), rt = new THREE.TubeGeometry(c, m, 1, 9), pp = rt.attributes.position, nn = rt.attributes.normal;
      for (let i = 0; i < pp.count; i++) { const f = Math.floor(i / 10) / m, c0 = c.getPointAt(Math.min(1, f)), rad = tjock(f); pp.setXYZ(i, c0.x + nn.getX(i) * rad, c0.y + nn.getY(i) * rad, c0.z + nn.getZ(i) * rad); }
      return farga(rt.toNonIndexed().deleteAttribute('uv'), bark);
    };
    const vid = (f: number, dx = 0, dy = 0): P3 => [S.x * f + dx, S.y * f + dy, S.z * f], snoklick = (r_: number, q: P3, rot: P3, sk: P3) => pa(boll(r_, '#ffffff', 9), ...q, rot, sk);
    this.nere = sak(ihop([
      stam([[0.02, -0.25, 0.03], [-0.06, 0.45, 0.02], [0.02, 1.05, -0.28], vid(0.3, 0.08, 0.72), vid(AV, 0.02, 0.56)], (f) => 0.2 - f * 0.04, 22),
      ror([[-0.02, 0.66, -0.05], [-0.36, 0.92, 0.1], [-0.48, 1.22, 0.04]], 0.06, '#7d5a48', 8, 6), ror([vid(0.24, 0.09, 0.8), vid(0.26, 0.44, 1.04), vid(0.3, 0.54, 1.34)], 0.05, '#7d5a48', 8, 6),
      snoklick(0.13, [-0.48, 1.25, 0.04], [0, 0, 0.4], [1.3, 0.8, 1]), snoklick(0.17, [0.05, 1.22, -0.5], [0.4, 0, 0], [1, 0.6, 1.8]), pa(boll(0.12, '#c89a72', 9), ...vid(AV, 0.02, 0.56), [0.6, 0, 0], [1.2, 1.2, 0.6]),
    ]), 0.035);
    this.uppe = sak(ihop([
      stam([vid(AV, 0.02, 0.56), vid(0.62, -0.1, 0.42), vid(0.82, 0.08, 0.18), vid(0.95, 0, -0.06)], (f) => 0.16 - f * 0.05, 18),
      ror([vid(0.84, 0.06, 0.12), vid(0.94, 0.36, 0.02), vid(1, 0.54, 0.12)], 0.085, '#7d5a48', 8, 7), ror([vid(0.84, 0.04, 0.14), vid(0.94, -0.32, 0), vid(1, -0.52, 0.1)], 0.075, '#7d5a48', 8, 7), ror([vid(0.6, -0.1, 0.44), vid(0.6, -0.5, 0.72), vid(0.62, -0.58, 1.02)], 0.05, '#7d5a48', 8, 6),
      snoklick(0.12, vid(0.62, -0.58, 1.05), [0, 0, 0.4], [1.2, 0.8, 1]), snoklick(0.16, vid(0.68, -0.08, 0.5), [0.4, 0, 0], [0.9, 0.55, 1.9]),
    ]), 0.035);
    for (const q of [this.nere, this.uppe]) vy.lagg(q, fx, fy, fz), Object.assign(vy.bitar.at(-1)!, { d: 9 });
    // Så ligger den nedre halvan när den har landat: längs marken, med kvisten uppåt.
    const { p: [px, py, pz], vrid } = d.biten, axel = new V3(...vid(AV, 0.02, 0.56)), langd = axel.length(), langs = new V3(-Math.cos(vrid), 0.035, Math.sin(vrid)).normalize();
    this.vila.setFromAxisAngle(langs, 1.9).multiply(new THREE.Quaternion().setFromUnitVectors(axel.normalize(), langs));
    this.vilar.set(px, py + 0.13, pz).addScaledVector(langs, -langd / 2);
    vy.grepp.set(d.id, () => ({ p: [this.fot.x, this.fot.y + 0.42, this.fot.z], r: 0.19, ut: 0.66 }));

    this.ringGren = paSno(vy.ring(1, 'klibb', 'hall', fx, fy + 0.05, fz));
    this.ringSkall = paSno(vy.ring(1.05, 'skall', 'klick', d.skall[0], d.skall[1] + 0.05, d.skall[2]));
    this.tass = new Golvtass(vy, 'skall', ...d.skall, 1.05);
    this.knapp.g.position.set(d.skall[0] + 0.1, d.skall[1] + 2.15, d.skall[2]);
    vy.rot.add(this.knapp.g);
    this.hel = r.f;
    this.lagg(r.f, 0, 0);
  }
  private vila = new THREE.Quaternion();
  private vilar = new V3();

  /** Hur mycket snön på avståndet dz från kanten har lutat sig ut. */
  private lutning = (dz: number, sjunk: number) => LUTAR * sjunk * mjukt((dz + 0.9) / 1.5);
  /** Lägger snön: från hel driva, via sjunken, till bron. */
  private lagg(fall: number, sjunk: number, skak: number) {
    const { a, b, efter, tuml, g } = this, p = g.attributes.position as THREE.BufferAttribute, { d } = this.r, zz = d.bro.z, T = INST.fjall.driva.ras, t = fall * T, landat = Math.max(0, this.sedan);
    for (let i = 0; i < efter.length; i++) {
      const [ax, ay, az] = [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]], dz = az + zz - d.kant, dy = ay - d.y, k = this.lutning(dz, sjunk) + skak * Math.sin(ax * 3 + az * 2), c = Math.cos(k), s = Math.sin(k);
      let [x, y, z] = [ax, d.y + dy * c - dz * s, d.kant - zz + dz * c + dy * s];
      if (fall > 0) {
        // Läppen släpper först, och resten kommer efter i stora sjok som tumlar.
        const q = klam((t - efter[i]) / (T - EFTER - 0.12)), v = mjukt(q), n = q * q, m = Math.sin(q * P);
        x += (b[i * 3] - x) * v + m * tuml[i * 3];
        z += (b[i * 3 + 2] - z) * v + m * tuml[i * 3 + 2];
        y += (b[i * 3 + 1] - y) * n + m * (tuml[i * 3 + 1] * 0.8 + 0.25);
        // Den dunsar ner och sjunker ihop en aning.
        if (landat < 1) y += Math.max(0, b[i * 3 + 1] - d.bro.topp + 2) * 0.09 * Math.exp(-landat * 7) * Math.cos(landat * 19) * q;
      }
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    // Konturen följer samma normaler.
    g.setAttribute('kontur', g.attributes.normal);
    for (const { g: s, mitt, tjock } of this.sprickor) {
      const q = s.attributes.position as THREE.BufferAttribute, oppen = tjock * mjukt((sjunk - 0.08) * 1.4) * this.sprack;
      mitt.forEach(([x, y, z], i) => {
        const smal = Math.sin(((i + 0.35) / 12.7) * P) ** 0.6 * oppen, k = this.lutning(z, sjunk), c = Math.cos(k), n = Math.sin(k);
        [-1, 0, 1].forEach((j) => { const zz_ = z + j * smal; q.setXYZ(i * 3 + j + 1, x, y * c - zz_ * n + (j ? 0 : -0.01), zz_ * c + y * n); });
      });
      q.needsUpdate = true;
    }
  }

  handelse(h: Handelse) {
    const { d } = this.r, { rok } = this.hundarna, x0 = d.bro.x - d.bro.b / 2, x1 = d.bro.x + d.bro.b / 2, xs = (k: number) => x0 + 0.2 + slump(k, 1) * (x1 - x0 - 0.4), golv = d.bro.topp - d.bro.h, hojd = (x: number) => drivhojd(d, x), lapp = (x: number) => d.kant + (d.lapp - d.kant) * drivut(d, x);
    if (h.typ === 'fjall:smasno') {
      this.darr = 1;
      for (let k = 0; k < 12; k++) { const x = klam(h.x + (slump(k, 1) - 0.5) * 3, x0 + 0.2, x1 - 0.9); this.klumpar.kasta([x, d.y + hojd(x) * 0.8, lapp(x) - 0.1], [x + (slump(k, 2) - 0.5) * 0.5, golv + 0.1, lapp(x) + (slump(k, 3) - 0.3) * 1.2], 0.1, 0.75 + slump(k, 4) * 0.25, 0.08 + slump(k, 5) * 0.12, slump(k, 6) * 0.25); }
      for (let k = 0; k < 4; k++) { const x = klam(h.x + (slump(k, 7) - 0.5) * 2.6, x0, x1 - 0.8); rok.puff([x, d.y + hojd(x) * 0.7, lapp(x)], [0, -0.9, 0.3], 0.3, 0.9, 0.6, 2); }
    }
    if (h.typ === 'fjall:knakar') {
      this.darr = 1;
      for (let k = 0; k < 7; k++) { const x = xs(k); rok.puff([x, d.y + hojd(x), d.kant + 0.3], [0, 0.5, 0.2], 0.24, 0.8, 0.6, 1.8); }
      this.vy.puff((x0 + x1) / 2 - 0.5, d.y + d.h, d.kant + 0.4, '#ffffff', 8, 2);
    }
    if (h.typ === 'fjall:fjadrar') (this.fjadrar = 0), (this.darr = 0.8);
    if (h.typ === 'fjall:rasar') {
      this.sedan = -INST.fjall.driva.ras;
      for (let k = 0; k < 44; k++) {
        const u = slump(k, 8), x = xs(k);
        this.klumpar.kasta([x, d.y + hojd(x) * mot(0.8, 1.05, slump(k, 2)), mot(lapp(x), d.kron, u)], [d.bro.x + (slump(k, 3) - 0.5) * 4.4, d.bro.topp + 0.1, mot(-26.4, -34, slump(k, 4))], 0.5 + slump(k, 5) * 1.1, 0.75 + slump(k, 6) * 0.45, 0.16 + slump(k, 7) * 0.26, u < 0.6 ? u * 0.3 : 0.2 + u * 0.2);
      }
      for (let k = 0; k < 9; k++) { const x = xs(k); this.klumpar.kasta([x, d.under - 0.2, lapp(x) - 0.4], [xs(k + 20), golv, lapp(x) + 0.6], 0.1, 0.6 + slump(k, 5) * 0.2, 0.14, slump(k, 9) * 0.08, true, undefined, true); }
      for (let k = 0; k < 20; k++) { const x = xs(k); rok.puff([x, d.y + hojd(x) * slump(k, 2), mot(lapp(x), d.kron, slump(k, 4))], [(slump(k, 3) - 0.5) * 2, -1.8, 2.6 + slump(k, 5) * 1.6], 0.5 + slump(k, 6) * 0.5, 1.1 + slump(k, 7) * 0.6, 0.75, 2.4); }
      // Den som drog i grenen får snö över sig.
      const s = this.vy.v.hundar[this.vy.v.med('klibb')];
      if (s.z > d.fot[2] - 1 && s.z < d.fot[2] + 5 && Math.abs(s.x - d.fot[0]) < 4) this.sno = 0.62;
    }
    if (h.typ === 'fjall:snobro') {
      const b = d.bro;
      for (let k = 0; k < 18; k++) { const a = slump(k, 9) * 2 * P; rok.puff([b.x + (slump(k, 1) - 0.5) * 4.6, b.topp - 0.1, b.z + (slump(k, 2) - 0.5) * 6.6], [Math.sin(a) * 2.4, 0.9 + slump(k, 4) * 0.9, Math.cos(a) * 1.6 + 1], 0.6 + slump(k, 5) * 0.5, 1 + slump(k, 6) * 0.6, 0.75, 2.3); }
    }
  }

  rita(t: number, dt: number) {
    const { r, vy } = this, { d } = r, v = vy.v, film = vy.film, L = v.med('skall'), S = v.med('klibb'), liten = v.hundar[L], stor = v.hundar[S], klart = r.f >= 1;
    this.darr = Math.max(0, this.darr - dt * 1.8);
    this.fjadrar += dt;
    // Sprickorna går ihop när snön börjar rasa.
    this.sprack = r.f ? Math.max(0, this.sprack - dt / 0.14) : 1;
    if (this.sno >= 0 && (this.sno -= dt) < 0) this.hundarna.snoa(S, 1.6);
    if (r.f > 0) this.sedan += dt;
    // Snön ritas om bara när den rör sig.
    const redo = r.redo(), sj = mjukt(r.sjunk), skak = r.f ? 0 : this.darr * Math.sin(t * 52) * 0.012 + (redo ? Math.sin(t * 38) * 0.004 : 0), lage = r.f * 10 + r.sjunk + skak;
    if (r.f !== this.hel || (r.f < 1 && lage !== this.forra) || (r.f > 0 && this.sedan < 1.1)) this.lagg(r.f, sj, skak);
    this.hel = r.f;
    this.forra = lage;
    for (const { m } of this.sprickor) m.visible = this.sprack > 0 && r.sjunk > 0.08;
    this.tappar.visible = !r.f;
    // Läppen sänker sig, och istapparna med den.
    this.tappar.rotation.x = LUTAR * sj + skak;
    // Lite snö rinner från läppen så länge den hänger på en tråd.
    if (r.sjunk > 0.3 && !r.f && !film) for (this.nasta += dt * 15; this.nasta > 1; this.nasta--) {
      const k = Math.floor(t * 60) % 977, x = d.bro.x - d.bro.b / 2 + 0.2 + slump(k, 1) * (d.bro.b - 1.2), z = d.kant + (d.lapp - d.kant) * drivut(d, x), y = d.under - 0.35;
      this.klumpar.kasta([x, y, z], [x + (slump(k, 2) - 0.5) * 0.4, d.bro.topp - d.bro.h + 0.1, z + 0.2 + slump(k, 3) * 0.5], 0.05, 0.75, 0.05 + slump(k, 4) * 0.08);
      if (k % 4 === 0) this.hundarna.rok.puff([x, y, z], [0, -1.1, 0.2], 0.2, 0.8, 0.5, 2);
    }
    this.grenen(t, dt);
    // Medan den faller yr snön runt om, som i en liten lavin.
    if (r.f > 0.12 && r.f < 1) for (let j = 0; j < 3; j++) {
      const k = Math.floor(t * 180 + j * 331) % 4999, x = d.bro.x + (slump(k, 1) - 0.5) * d.bro.b, f = r.f;
      this.hundarna.rok.puff([x, mot(d.y + drivhojd(d, x), d.bro.topp - 1.4, f * f) + slump(k, 2) * 0.8, mot(d.kant + 1.6, mot(-27.6, -32.5, slump(k, 3)), f)], [(slump(k, 4) - 0.5) * 2.4, 0.5, 1.6 + slump(k, 5) * 1.6], 0.55 + slump(k, 6) * 0.45, 0.8 + slump(k, 7) * 0.5, 0.85, 2.2);
    }

    this.ringGren.rita(t, dt, { visa: !film && r.grepp().length > 0 && Math.abs(stor.z - d.fot[2]) < 14 && Math.abs(stor.y - d.y) < 1, nara: Math.hypot(stor.x - d.fot[0], stor.z - d.fot[2]) < 2.6, haller: r.drar() });
    const vid = Math.hypot(liten.x - d.skall[0], liten.z - d.skall[2]) < 1.6, visa = !film && !klart && !r.faller && r.over() && liten.z > -46;
    this.ringSkall.rita(t, dt, { visa: visa && redo, nara: vid });
    this.tass.rita(t, dt, visa);
    this.knapp.rita(t, dt, visa && redo, vid);
  }

  /** Grenen följer svansen. När allt rasar går den av: den övre halvan begravs, och den nedre far iväg och blir liggande bredvid. */
  private grenen(t: number, dt: number) {
    const { r } = this, { d } = r, [fx, fy, fz] = d.fot, g = mjukt(r.drag), darr = this.fjadrar < 0.8 ? Math.sin(this.fjadrar * 46) * Math.exp(-this.fjadrar * 6) * 0.07 : 0, spand = r.drar() && !r.f ? Math.sin(t * 27) * 0.006 : 0;
    this.fot.set(fx + (d.drar[0] - d.tar[0]) * g, fy + 0.02 * g, fz + (d.drar[2] - d.tar[2]) * g);
    const fran = new V3(...d.stod).sub(new V3(...d.fot)), topp = new V3(d.stod[0] - 0.35 * g, d.stod[1] - 0.95 * g, d.stod[2] + 0.75 * g), nu = topp.sub(this.fot), q = new THREE.Quaternion().setFromUnitVectors(fran.normalize(), nu.normalize()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(darr + spand, darr * 0.6, 0)));
    // Så länge ingen drar är den kilad under läppen.
    if (!r.f) {
      for (const k of [this.nere, this.uppe]) k.position.copy(this.fot), k.quaternion.copy(q), (k.visible = true);
      this.brott = 0;
      return;
    }
    if (r.f >= 1 && !this.brott) this.brott = 9;
    this.brott += dt;
    const s = this.brott, f = klam(s / 0.62), { p } = d.biten;
    this.uppe.visible = s < 0.75;
    this.uppe.position.copy(this.fot).add(new V3(0.3 * s, -5.5 * s * s, 0.6 * s));
    this.uppe.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-s * 1.4, 0, s * 0.8)));
    // Den nedre halvan snurrar i luften, slår i och studsar till en gång.
    this.nere.position.lerpVectors(this.fot, this.vilar, f).y += Math.sin(f * P) * 1.1 + (f >= 1 ? Math.abs(Math.sin((s - 0.62) * 13)) * 0.12 * Math.exp(-(s - 0.62) * 7) : 0);
    this.nere.quaternion.copy(q).slerp(this.vila, mjukt(f));
    if (s - dt < 0.62 && s >= 0.62 && s < 1) for (let k = 0; k < 4; k++) this.hundarna.rok.puff([p[0] + (k - 1.5) * 0.4, p[1] + 0.1, p[2]], [(k - 1.5) * 0.6, 0.7, 0.4], 0.26, 0.8, 0.6, 2);
  }
}
