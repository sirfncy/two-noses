import * as THREE from 'three';
import { INST } from '../installningar';
import { SKAL, skalX } from '../regler/bana';
import { FLACK, STOLPE } from '../regler/degmaskinen';
import type { Fabriken } from '../regler/fabriken';
import { benform, boll, cyl, farga, hud, ihop, kontur, malat, pa, ring, ror, sak, slump, svarv, utanSkugga } from './former';
import { kexmur } from './fabrikshall';
import { fjader, gele, glasklot, grupp, karamell, klam, kragror, mjuk, P, polkapinne, Skara, skumform, synsVid, TON, virvel, vitt, type G, type P3 } from './fabriksform';
import { klotfalt, mala, nat } from './mjuk';
import { tassmarke, VEMFARG } from './ringar';
import { Rok } from './rok';
import { Slang } from './slang';
import { Handlingsknapp } from './symbol';
import type { Pensel, Varldsvy } from './varldsvy';

/**
 * Degmaskinen i bild: en rund, uppblåst maskin med ansikte och bagarmössa av deg. Den hickar, armarna sprattlar och degen flyger.
 * När alla fyra armarna sitter fast rapar den ut allt godis och blir liten, mätt och glad.
 */
const F = INST.fabrik.maskin;
const blanda = (a: number, b: number, f: number) => a + (b - a) * f;

// ---------- Magen ----------
/** Magens kant nerifrån och upp, uppblåst och efter rapen: radie och höjd. */
const STOR = [[5.4, 0], [6.1, 0.45], [6.4, 1.5], [6.36, 2.7], [6, 3.8], [5.2, 4.8], [4.1, 5.5], [3, 5.95]], LITEN = [[2.4, 0], [2.74, 0.24], [2.9, 0.8], [2.9, 1.35], [2.72, 1.85], [2.36, 2.24], [1.98, 2.5], [1.7, 2.66]];
const kurvan = (p: number[][]) => new THREE.CatmullRomCurve3(p.map(([r, y]) => new THREE.Vector3(r, y, 0)));
/** Benen som sitter i magen tills den rapar: hur högt upp och åt vilket håll, runt startknappen och under kinderna. */
const I_MAGEN = [[0.3, -0.45], [0.3, 0.45], [0.17, -0.62], [0.17, 0.62], [0.36, -0.78], [0.36, 0.78], [0.22, -0.98], [0.22, 0.98]] as const;
/** En yta som ändrar form i varje bild: den sväller, dallrar och krymper. */
class Mage {
  readonly g = new THREE.Group();
  private geo = new THREE.BufferGeometry();
  private lage;
  private normal;
  private static readonly N = 64;
  private static readonly R = 28;
  private stor = kurvan(STOR);
  private liten = kurvan(LITEN);
  private rader = Array.from({ length: Mage.R + 1 }, (_, i) => ({ a: this.stor.getPoint(i / Mage.R), b: this.liten.getPoint(i / Mage.R), r: 0, y: 0 }));
  krympt = 0;
  /** Vågen som går genom magen: hur stor den är och var. */
  vag: (k: number, a: number) => number = () => 0;
  constructor() {
    const { N, R } = Mage, n = (N + 1) * (R + 1), f = new Float32Array(n * 3), index: number[] = [], c = new THREE.Color(), ned = new THREE.Color('#3f9dbd'), mitt = new THREE.Color('#6fc7dd'), upp = new THREE.Color('#a9e6f1'), mag = new THREE.Color('#e4f6f3'), band = new THREE.Color(TON.gradde);
    this.lage = new Float32Array(n * 3);
    this.normal = new Float32Array(n * 3);
    for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
      const k = i / R, a = (j / N) * 2 * P - P, fram = Math.exp(-((a / 0.62) ** 4)) * mjuk(k, 0.08, 0.2) * (1 - mjuk(k, 0.72, 0.86));
      c.copy(ned).lerp(mitt, mjuk(k, 0, 0.35)).lerp(upp, mjuk(k, 0.55, 1)).lerp(mag, fram * 0.85);
      // Sömmar mellan plåtarna.
      if (j % 8 === 0 && fram < 0.2) c.multiplyScalar(0.72);
      if ((i > 0 && i < 4) || i > R - 2) c.copy(band);
      c.toArray(f, (i * (N + 1) + j) * 3);
      if (i < R && j < N) { const q = i * (N + 1) + j; index.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); }
    }
    const nr = new THREE.BufferAttribute(this.normal, 3);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.lage, 3)).setAttribute('normal', nr).setAttribute('kontur', nr).setAttribute('color', new THREE.BufferAttribute(f, 3)).setIndex(index);
    const kropp = new THREE.Mesh(this.geo, malat), linje = new THREE.Mesh(this.geo, kontur(0.07));
    kropp.castShadow = kropp.receiveShadow = true;
    kropp.frustumCulled = linje.frustumCulled = false;
    this.g.add(kropp, linje);
  }
  /** En punkt på ytan: k är hur långt upp, 0–1, och a vinkeln, där 0 är rakt fram. ut är hur långt utanför. */
  punkt(k: number, a: number, ut = 0): THREE.Vector3 {
    const i = klam(k) * Mage.R, n = Math.min(Mage.R - 1, Math.floor(i)), f = i - n, p = this.rader[n], q = this.rader[n + 1], r = blanda(p.r, q.r, f), y = blanda(p.y, q.y, f), dr = q.r - p.r, dy = q.y - p.y, l = Math.hypot(dr, dy) || 1;
    const R = r * (1 + this.vag(k, a)) + (dy / l) * ut;
    return new THREE.Vector3(Math.sin(a) * R, y - (dr / l) * ut, Math.cos(a) * R);
  }
  /** Hur mycket ytan lutar uppåt där: 0 är lodrätt. */
  lutning(k: number) {
    const n = Math.min(Mage.R - 2, Math.max(1, Math.round(klam(k) * Mage.R))), p = this.rader[n - 1], q = this.rader[n + 1];
    return Math.atan2(p.r - q.r, q.y - p.y);
  }
  get topp() {
    return this.rader[Mage.R];
  }
  satt() {
    const { N, R } = Mage;
    this.rader.forEach((q, i) => {
      // Den går ihop nerifrån, så att luften trycks upp och ut genom munnen.
      const f = mjuk(this.krympt * 1.35 - (i / R) * 0.35);
      q.r = blanda(q.a.x, q.b.x, f);
      q.y = blanda(q.a.y, q.b.y, f);
    });
    this.rader.forEach((q, i) => {
      const u = this.rader[Math.max(0, i - 1)], o = this.rader[Math.min(R, i + 1)], l = Math.hypot(o.r - u.r, o.y - u.y) || 1, nx = (o.y - u.y) / l, ny = -(o.r - u.r) / l;
      for (let j = 0; j <= N; j++) {
        const a = (j / N) * 2 * P - P, r = q.r * (1 + this.vag(i / R, a)), n = (i * (N + 1) + j) * 3, s = Math.sin(a), c = Math.cos(a);
        this.lage[n] = s * r;
        this.lage[n + 1] = q.y;
        this.lage[n + 2] = c * r;
        this.normal[n] = s * nx;
        this.normal[n + 1] = ny;
        this.normal[n + 2] = c * nx;
      }
    });
    this.geo.attributes.position.needsUpdate = this.geo.attributes.normal.needsUpdate = true;
  }
}

// ---------- Ansiktet ----------
class Ansikte {
  readonly g = new THREE.Group();
  private ogon = [-1, 1].map((s) => {
    const g = new THREE.Group(), vita = sak(farga(new THREE.SphereGeometry(0.92, 26, 18).scale(1, 1.12, 0.5), '#fffdf4'), 0.05), pupill = utanSkugga(sak(ihop([pa(boll(0.42, '#2b1c29', 18), 0, 0, 0, [0, 0, 0], [1, 1.12, 0.4]), pa(boll(0.14, '#ffffff', 10), -0.13, 0.17, 0.13, [0, 0, 0], [1, 1, 0.5]), pa(boll(0.07, '#ffffff', 8), 0.13, -0.12, 0.14, [0, 0, 0], [1, 1, 0.5])]), 0));
    pupill.position.z = 0.4;
    g.add(vita, pupill);
    g.position.set(s * 1.32, 0.35, 0);
    return { g, vita, pupill, s };
  });
  private bryn = [-1, 1].map((s) => { const g = utanSkugga(sak(ror([[-0.62, 0, 0], [-0.2, 0.13, 0.05], [0.25, 0.13, 0.05], [0.62, 0, 0]], 0.13, '#3a86a3', 10, 8), 0.035)); g.position.set(s * 1.36, 1.72, 0.05); return { g, s }; });
  /** Ögonen när de blundar: två nöjda bågar. */
  private blund = utanSkugga(sak(ihop([-1, 1].map((s) => ror([[s * 1.32 - 0.72, 0.22, 0.34], [s * 1.32 - 0.38, 0.52, 0.46], [s * 1.32, 0.62, 0.5], [s * 1.32 + 0.38, 0.52, 0.46], [s * 1.32 + 0.72, 0.22, 0.34]], 0.095, '#2b1c29', 14, 8))), 0));
  private mun = new THREE.Group();
  private tunga;
  private leende;
  private kind = utanSkugga(sak(ihop([-1, 1].map((s) => pa(boll(0.62, '#ff9bb0', 18), s * 2.35, -0.72, -0.12, [0, s * 0.35, 0], [1, 0.72, 0.3]))), 0));
  private lock = 0;
  constructor() {
    const grop = utanSkugga(sak(ihop([pa(boll(1, '#6b2438', 26), 0, 0, 0, [0, 0, 0], [1, 1, 0.2])]), 0)), lapp = sak(farga(new THREE.TorusGeometry(1.02, 0.15, 10, 40), '#3a86a3'), 0.045);
    this.tunga = utanSkugga(sak(pa(boll(0.62, '#ff7f95', 18), 0, -0.42, 0.14, [0, 0, 0], [1, 0.62, 0.3]), 0));
    this.mun.add(grop, lapp, this.tunga);
    // Det stora leendet efteråt: en halvmåne med tunga och två tänder.
    const s = new THREE.Shape();
    s.moveTo(-1.35, 0.32).quadraticCurveTo(0, 0.02, 1.35, 0.32).quadraticCurveTo(1.12, -1.12, 0, -1.16).quadraticCurveTo(-1.12, -1.12, -1.35, 0.32);
    this.leende = utanSkugga(sak(ihop([farga(new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 16 }), '#6b2438'), pa(boll(0.66, '#ff7f95', 18), 0, -0.86, 0.14, [0, 0, 0], [1.05, 0.5, 0.2]), ror([[-1.38, 0.34, 0.12], [-0.7, 0.16, 0.2], [0, 0.1, 0.22], [0.7, 0.16, 0.2], [1.38, 0.34, 0.12]], 0.1, '#3a86a3', 18, 8), ror([[-1.35, 0.32, 0.12], [-1.06, -0.62, 0.18], [0, -1.18, 0.2], [1.06, -0.62, 0.18], [1.35, 0.32, 0.12]], 0.1, '#3a86a3', 22, 8), pa(boll(0.17, '#fffdf4', 10), -0.22, 0.02, 0.18, [0, 0, 0], [1, 1.1, 0.5]), pa(boll(0.17, '#fffdf4', 10), 0.22, 0.02, 0.18, [0, 0, 0], [1, 1.1, 0.5])]), 0.03));
    this.leende.position.set(0, -1.15, 0.12);
    this.mun.position.set(0, -1.36, 0.12);
    this.g.add(...this.ogon.map((q) => q.g), ...this.bryn.map((q) => q.g), this.blund, this.mun, this.leende, this.kind);
  }
  /** blick är åt vilket håll den tittar, -1 till 1. stang är hur mycket den blundar. mun är munnens bredd och höjd. */
  satt(dt: number, t: number, { blick, stang, mun: [mb, mh], glad, kind, oro }: { blick: [number, number]; stang: number; mun: [number, number]; glad: boolean; kind: number; oro: number }) {
    this.lock += (stang - this.lock) * Math.min(1, dt * 16);
    const blundar = this.lock > 0.86;
    this.blund.visible = blundar;
    for (const q of this.ogon) {
      q.g.visible = !blundar;
      q.g.scale.y = Math.max(0.08, 1 - this.lock);
      const p = q.pupill.position;
      p.x += (blick[0] * 0.34 - p.x) * Math.min(1, dt * 7);
      p.y += (blick[1] * 0.34 - p.y) * Math.min(1, dt * 7);
    }
    for (const q of this.bryn) (q.g.rotation.z = q.s * -0.34 * oro + Math.sin(t * 2 + q.s) * 0.02), (q.g.position.y = 1.72 + oro * 0.12 - this.lock * 0.3 - +glad * 0.12);
    this.leende.visible = glad;
    this.mun.visible = !glad;
    const s = this.mun.scale, k = Math.min(1, dt * 22);
    s.x += (mb - s.x) * k;
    s.y += (mh - s.y) * k;
    s.z = 1;
    this.tunga.visible = s.y > 0.3;
    const u = this.kind.scale;
    u.z += (1 + kind * 2.4 - u.z) * Math.min(1, dt * 9);
    u.y = 1;
  }
}

// ---------- Armarna ----------
/** Handen: en klump deg med tre fingrar och en tumme. Den pekar nedåt från handleden i origo. */
const hand = (): G => {
  const f = klotfalt([[[0, -0.42, 0], [0, -0.62, 0.02], 0.5, 0.56, 0.2], ...[-0.34, 0, 0.34].map((x) => [[x, -0.86, 0.12], [x * 1.25, -1.14, 0.3], 0.21, 0.19, 0.14] as [P3, P3, number, number, number]), [[-0.46, -0.55, 0.12], [-0.78, -0.62, 0.34], 0.2, 0.18, 0.14]]);
  return ihop([mala(nat(f, [[-1.2, -1.55, -0.8], [1.2, 0.2, 0.8]], 0.105), (_x, y, z) => (y < -1 ? '#ecd3a0' : z > 0.25 ? '#fff7e2' : '#fbe6bd')).toNonIndexed().deleteAttribute('kontur'), pa(ring(0.33, 0.13, TON.gradde), 0, 0.02, 0, [P / 2, 0, 0])]);
};
/** Den öppna handflatan som lyfter en hund upp till kanan: plan ovanpå, med en tass i hundens färg. Fingrarna pekar framåt, bort från handleden. */
const handflata = (r: 0 | 1): G => {
  const s = r ? -1 : 1, f = klotfalt([...Array.from({ length: 9 }, (_, i): [P3, P3, number, number, number] => { const a = (i / 9) * 2 * P; return [[0, -0.07, 0], [Math.sin(a) * 0.94, -0.07, Math.cos(a) * 0.94], 0.31, 0.31, 0.12]; }), ...[-0.78, -0.27, 0.27, 0.78].map((x): [P3, P3, number, number, number] => [[x, -0.05, -0.95], [x * 1.3, 0.13, -1.86 + Math.abs(x) * 0.2], 0.27, 0.23, 0.12]), [[s * 0.9, -0.05, 0.1], [s * 1.62, 0.16, -0.36], 0.27, 0.23, 0.14], [[0, -0.07, 0.9], [0, 0, 1.45], 0.34, 0.3, 0.2]]);
  return ihop([mala(nat(f, [[-2.1, -0.6, -2.4], [2.1, 0.6, 2]], 0.13), (_x, y, z) => (y < -0.12 ? '#ecd3a0' : z < -1.5 ? '#fff7e2' : '#fbe6bd')).toNonIndexed().deleteAttribute('kontur'), pa(ring(0.36, 0.13, TON.gradde), 0, 0, 1.62), tassmarke(r ? 'klibb' : 'skall', 2.1).translate(0, 0.245, 0.02)]);
};
/** Degen runt stolpen: en tjock, klibbig rulle med droppar. Mitten i origo. */
const klibbklump = (): G => {
  const f = klotfalt([...Array.from({ length: 7 }, (_, i): [P3, P3, number, number, number] => { const a = (i / 7) * 2 * P, b = ((i + 1) / 7) * 2 * P; return [[Math.sin(a) * 0.42, Math.sin(i * 2.4) * 0.1, Math.cos(a) * 0.42], [Math.sin(b) * 0.42, Math.sin((i + 1) * 2.4) * 0.1, Math.cos(b) * 0.42], 0.3, 0.33, 0.16]; }), ...[0.5, 2.7, 4.4].map((a, i): [P3, P3, number, number, number] => [[Math.sin(a) * 0.52, -0.2, Math.cos(a) * 0.52], [Math.sin(a) * 0.56, -0.62 - i * 0.12, Math.cos(a) * 0.56], 0.17, 0.12, 0.16])]);
  return mala(nat(f, [[-1, -1.15, -1], [1, 0.6, 1]], 0.1), () => '#ffffff');
};

export function degmaskinsvy(vy: Varldsvy, f: Fabriken, pensel: Pensel) {
  const { maskin: D, kanan } = f, { x: MX, z: MZ, armar: data, regn } = D.d, skall = vy.v.med('skall'), klibb = vy.v.med('klibb'), LANGD = 76;
  // Muren på var sin sida, och de fyra stolparna med ett klibbigt band av kola där armen ska sitta.
  pensel.stort(MZ, ...kexmur(-13.6, -6.95, MZ, 2.1, 11), ...kexmur(6.95, 13.6, MZ, 2.1, 17));
  for (const a of data) pensel.stort(a.z, polkapinne(3.5, 0.33, { sidor: 14 }).translate(a.x, 0, a.z), pa(gele(0.54, 0.28, '#ff8fab', 20), a.x, 0, a.z), pa(virvel(0.52, 0.42, { rander: 4 }), a.x, 3.75, a.z), pa(ring(0.36, 0.13, '#f2a91e'), a.x, STOLPE + 0.1, a.z, [P / 2, 0, 0], [1, 1, 1.7]), ...[0.4, 2.4, 4.3].map((v, i) => pa(boll(0.12, '#f2a91e', 9), a.x + Math.sin(v) * 0.37, STOLPE - 0.2 - i * 0.08, a.z + Math.cos(v) * 0.37, [0, 0, 0], [1, 2, 1])));

  const allt = vitt(vy, MZ, LANGD), kropp = new THREE.Group(), mage = new Mage(), ansikte = new Ansikte();
  kropp.position.set(MX, 0, MZ);
  allt.add(kropp);
  mage.krympt = D.krympt;
  mage.satt();
  kropp.add(mage.g, utanSkugga(ansikte.g));
  // Bagarmössan av deg, med en vit krans under.
  const krans = sak(ihop([pa(ring(1, 0.17, TON.gradde), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(0.98, 0.98, 0.3, TON.gradde, 30), 0, 0.02, 0)]), 0.045), mossa = sak(mala(nat(klotfalt([[[0, 0.1, 0], [0, 0.75, 0], 0.86, 0.72, 0.2], ...Array.from({ length: 6 }, (_, i): [P3, P3, number, number, number] => { const a = (i / 6) * 2 * P + 0.3; return [[Math.sin(a) * 0.62, 0.72, Math.cos(a) * 0.62], [Math.sin(a) * 0.7, 0.98, Math.cos(a) * 0.7], 0.42, 0.45, 0.16]; }), [[0, 1.1, 0], [0.05, 1.32, 0], 0.55, 0.42, 0.2]]), [[-1.4, 0, -1.4], [1.4, 1.95, 1.4]], 0.1), (_x, y, z) => (y < 0.45 ? '#ecd3a0' : z > 0.2 && y > 0.8 ? '#fffaf0' : '#fdeccb')), 0.05), hatt = new THREE.Group();
  hatt.add(krans, mossa);
  kropp.add(hatt);
  // Nitar längs två rader, och fyra lampor som tänds när en arm sitter fast.
  const nitar = new Skara(vy, boll(0.19, TON.gradde, 9), 20, { kant: 0.035, skugga: false }), lampor = new Skara(vy, pa(boll(0.34, '#ffffff', 14), 0, 0, 0, [0, 0, 0], [1, 1, 0.62]), 4, { kant: 0.045, skugga: false, farger: true });
  // Två visselpipor på axlarna, som pyser när den hickar.
  const pipor = new Skara(vy, ihop([svarv([[0, -0.3], [0.3, -0.3], [0.27, 0.1], [0.24, 0.75], [0.3, 0.9], [0.44, 1.12], [0.4, 1.18], [0.22, 1], [0, 0.95]], '#ffb52e', 18), pa(ring(0.28, 0.08, '#e08a10'), 0, 0.12, 0, [P / 2, 0, 0]), pa(ring(0.26, 0.07, TON.gradde), 0, 0.68, 0, [P / 2, 0, 0])]), 2, { kant: 0.045 });
  // Det som satt fast i magen: fem jättebitar godis, som blir synliga bakom maskinen när den krymper.
  const JATTAR: ((r: number) => G)[] = [
    (r) => karamell(r * 0.8, [TON.rod, TON.gradde], true).rotateZ(0.2).rotateY(0.62).translate(0, r * 0.78, 0), (r) => karamell(r * 0.8, [TON.mintmork, TON.gradde], true).rotateZ(-0.16).rotateY(-0.7).translate(0, r * 0.78, 0),
    (r) => gele(r, r * 1.05, '#b48cf2', 26), (r) => skumform(r * 0.96, r * 1.05, TON.rosa, 26).rotateZ(-0.05), (r) => virvel(r, r * 2, { farger: ['#ffc93f', TON.gradde], rander: 6, vrid: 1.5, n: 10, sidor: 36 }).rotateX(-1.2).translate(0, r * 0.95, 0),
  ];
  const fastnat = sak(ihop(D.d.fastnat.map(([x, z, r], i) => JATTAR[i](r).translate(x - MX, 0, z - MZ))), 0.05);
  fastnat.position.set(MX, 0, MZ);
  allt.add(fastnat);
  // Startknappen sitter som en navel på magen, under en tårtkupa.
  const navel = new THREE.Group(), knopp = sak(svarv([[0, 0], [0.62, 0], [0.64, 0.12], [0.56, 0.3], [0.34, 0.42], [0, 0.45]], TON.rod, 28), 0.045), sarg = sak(ihop([svarv([[0, 0], [0.92, 0], [0.98, 0.08], [0.94, 0.2], [0.72, 0.24], [0.66, 0.14], [0, 0.12]], TON.gradde, 32)]), 0.045), huv = new THREE.Group(), kupa = glasklot(0.98, '#eafcff', 26), grepp = utanSkugga(sak(ihop([pa(ring(0.98, 0.07, VEMFARG.klibb), 0, 0, 0, [P / 2, 0, 0]), pa(cyl(0.09, 0.13, 0.24, VEMFARG.klibb, 10), 0, 0.92, 0), pa(boll(0.19, VEMFARG.klibb, 12), 0, 1.12, 0)]), 0.035));
  kupa.scale.y = 0.86;
  kupa.position.z = grepp.position.z = 0.98;
  huv.position.set(0, 0.2, -0.98);
  huv.add(kupa, grepp);
  navel.add(sarg, knopp, huv);
  kropp.add(utanSkugga(navel));
  const greppet = new THREE.Vector3();
  // Svansen snor sig runt degen på stolpen, eller runt handen som lyfter.
  D.armar.forEach((L) => vy.grepp.set(L.id, () => (L.a.sort === 'lyfter' ? { p: [L.tip.x, L.tip.y - 0.1, L.tip.z], r: 0.4, ut: 0.75 } : { p: [L.a.x, STOLPE + 0.02, L.a.z], r: 0.55, ut: 0.95 })));
  vy.grepp.set('huven', () => { grepp.localToWorld(greppet.set(0, 1.12, 0)); return { p: greppet.toArray() as P3, r: 0.17, ut: 0.4 }; });

  // Armarna, händerna och degen runt stolparna.
  const RINGAR = 34, rod = new THREE.Color(TON.rod), ljus = new THREE.Color('#ff7a86'), vit = new THREE.Color(TON.gradde), armar = data.map((a, n) => ({ a, slang: new Slang(RINGAR, 10, (i, j) => (i % 7 < 1 ? vit : j < 3 ? ljus : rod), 0.045), vinkel: Math.atan2(a.axel[0] - MX, a.axel[2] - MZ), k: n < 2 ? 0.74 : 0.42, punkter: Array.from({ length: RINGAR }, () => new THREE.Vector3()), tip: new THREE.Vector3(...a.axel) }));
  armar.forEach((q) => allt.add(q.slang.g));
  const flator = [0, 1].map((r) => new Skara(vy, handflata(r as 0 | 1), 1, { kant: 0.05 })), utstrackt = [0, 0], hander = new Skara(vy, hand(), 4, { kant: 0.05 }), klumpar = new Skara(vy, klibbklump(), 4, { kant: 0.045, farger: true }), axlar = new Skara(vy, ihop([boll(0.52, TON.rodmork, 16), pa(ring(0.5, 0.13, TON.gradde), 0, 0, 0.12)]), 4, { kant: 0.045 });
  const blick = armar.map(({ a }) => ({ klick: vy.ring(1.75, 'skall', 'klick', a.x, 0.05, a.z), hall: vy.ring(1.3, 'klibb', 'hall', a.x, 0.06, a.z) }));
  // Runt den andra stolpen går ett spår av tassar: spring runt här.
  const TASS = 11, tassar = new Skara(vy, tassmarke('skall', 1.15), TASS, { kant: 0, skugga: false }), knapp = new Handlingsknapp('skall', 0.85), kladdknapp = new Handlingsknapp('klibb', 0.85), overarm = grupp(vy, data[3].x - 2.3, 3.6, data[3].z + 0.6, 6), overkladd = vitt(vy, data[0].z - 5, 26);
  overarm.add(knapp.g);
  overkladd.add(kladdknapp.g);
  const startring = vy.ring(2.05, 'skall', 'klick', MX, 0.05, MZ + 8.6), hallring = vy.ring(1.5, 'klibb', 'hall', MX, 0.06, MZ + 8.6), startknapp = new Handlingsknapp('skall', 0.85), overstart = grupp(vy, MX, 3.4, MZ + 7.2, 6);
  overstart.add(startknapp.g);

  // Degen som flyger, skuggan som växer där den landar och fläckarna som sjunker undan i tre steg.
  const deg = new Skara(vy, mala(nat(klotfalt([[[0, 0, 0], [0.12, 0.1, 0], 0.62, 0.55, 0.2], [[-0.5, 0.18, 0.15], [-0.62, 0.3, 0.2], 0.28, 0.2, 0.2], [[0.45, -0.3, -0.2], [0.62, -0.42, -0.25], 0.3, 0.18, 0.2], [[0.1, 0.52, -0.3], [0.1, 0.7, -0.4], 0.26, 0.16, 0.2]]), [[-1, -0.85, -0.8], [1, 1, 0.9]], 0.12), (_x, y) => (y > 0.15 ? '#fff6dd' : '#f0d5a4')), 8, { kant: 0.05 });
  const FL = 40, flackform = farga(hud([[1, 0.005], [0.97, 0.09], [0.8, 0.15], [0.45, 0.13], [0.02, 0.17]].map(([r, y]) => Array.from({ length: FL }, (_, i): P3 => { const a = (i / FL) * 2 * P, v = r * (0.78 + 0.16 * Math.sin(a * 5 + 1) + 0.12 * Math.sin(a * 3) + 0.06 * Math.sin(a * 9)); return [Math.cos(a) * v, y, Math.sin(a) * v]; })), true, false), (_a, y) => (y > 0.12 ? '#fff6dd' : '#f3dcae')), flackar = new Skara(vy, flackform, 8, { kant: 0.035, skugga: false });
  const skuggor = new Skara(vy, farga(new THREE.CircleGeometry(1, 26).rotateX(-P / 2), '#8a4a5e'), 8, { kant: 0, skugga: false, material: new THREE.MeshBasicMaterial({ color: '#8a4a5e', transparent: true, opacity: 0.34, depthWrite: false }) });

  // Godisregnet: benen som ska samlas, och kulor i alla färger som studsar och rullar undan.
  const ben = new Skara(vy, benform('#ffc21f'), Math.max(1, regn.length), { kant: 0.022 }), KULOR = 96, FARG = ['#ff5f8d', '#7fd257', '#ffd257', '#b48cf2', '#6fc7dd', '#ff9a4d'], kulform = new Skara(vy, boll(0.2, '#ffffff', 12), KULOR, { kant: 0.03, farger: true }), rok = new Rok();
  // De flesta är små, men var sjunde är en stor tuggummikula.
  const kulor = Array.from({ length: KULOR }, (_, i) => ({ s: i % 7 === 3 ? 1.9 + slump(i, 5) * 0.9 : 0.8 + slump(i, 5) * 0.5, p: new THREE.Vector3((slump(i, 1) * 2 - 1) * 12, 0.2, MZ + 7 + slump(i, 2) * 23), v: new THREE.Vector3(), start: 0.1 + (i / KULOR) * (F.rapar - 0.5), ute: D.lugn }));
  // De rullar runt allt som står på golvet: stolparna, skålen, grytan, sakerna längs kanterna och benen.
  const { lock } = f.data.fynd, runtom = [
    ...data.map((a) => [a.x, a.z, 0.6]), ...vy.v.bana.skalar.map((q) => [skalX(q), q.z, SKAL.nere]), [lock.x, lock.z, lock.r + 0.1],
    ...f.data.prylar.map((q) => [q.x, q.z, q.sort === 'lykta' ? 0.32 : q.r]), ...vy.v.bana.godis.map((g) => [g.x, g.z, 0.36]),
  ].filter(([, z]) => z > MZ && z < MZ + 32), undan = (p: THREE.Vector3, kr: number) => runtom.forEach(([x, z, r]) => {
    const ax = p.x - x, az = p.z - z, d = Math.hypot(ax, az) || 1;
    if (d < r + kr) (p.x = x + (ax / d) * (r + kr)), (p.z = z + (az / d) * (r + kr));
  });
  kulor.forEach((q) => undan(q.p, 0.2 * q.s));
  allt.add(rok.m);

  // Slangarna från muren in i sidorna.
  const slangar = [[-1, '#ffb52e', '#e08a10'], [1, '#7fd257', '#5aa83c']].map(([s, bas, krage]) => ({ s: s as number, slang: new Slang(22, 10, (i) => new THREE.Color(i % 5 < 1 ? (krage as string) : (bas as string)), 0.045), p: Array.from({ length: 22 }, () => new THREE.Vector3()) }));
  slangar.forEach((q) => allt.add(q.slang.g));
  // Rören vilar på var sin polkagris med en ring om.
  for (const [x, z] of D.d.stod) pensel.stort(MZ, svarv([[0, 0], [0.46, 0], [0.48, 0.1], [0.3, 0.24], [0, 0.26]], TON.gradde, 18).translate(x, 0, z), polkapinne(1.6, 0.17, { sidor: 10 }).translate(x, 0.05, z), ring(0.42, 0.11, '#f2a91e').rotateY(P / 2).rotateZ(Math.sign(x) * 0.27).translate(x, 1.95, z));
  pensel.stort(MZ, ...[-1, 1].map((s) => kragror([[s * 10.2, -1.4, MZ - 1.2], [s * 10.2, 1.8, MZ - 1.2], [s * 9.9, 2.7, MZ - 0.8], [s * 9.1, 2.95, MZ - 0.2]], 0.42, s < 0 ? '#ffb52e' : '#7fd257', s < 0 ? '#e08a10' : '#5aa83c', { var_: 1.5 })));

  const kurva = new THREE.CubicBezierCurve3(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), NED = new THREE.Vector3(0, -1, 0), V = new THREE.Vector3(), O = new THREE.Vector3(), munplats = new THREE.Vector3(), degfarg = new THREE.Color(), blot = new THREE.Color('#fff0cf'), bakad = new THREE.Color('#e2a853');
  /** Händerna: hur mycket de syns, 0–1, och hur länge var och en har kletat fast. */
  const syns = armar.map(() => -1), kletat = armar.map(() => -1);
  let hopp = 0, hoppV = 0, puff = 0, blink = 2, tryckt = 0, lucka = 0;
  vy.uppdatera.push((t, dt) => {
    const skaror = [nitar, pipor, lampor, hander, ...flator, klumpar, axlar, tassar, deg, flackar, skuggor, ben, kulform];
    skaror.forEach((q) => q.borja());
    if (synsVid(vy, MZ + 6, 52, 50)) {
      const { fas, hick, krympt, huv: upp } = D, rapT = D.rapT, film = vy.film, mullrar = fas === 'mullrar', rapar = fas === 'rapar', lugn = D.lugn, e = vy.v.hundar[skall];
      // Magen: hickan är ett hopp i hela maskinen, mullret en våg som går runt och rapen trycker ihop den nerifrån.
      mage.krympt += (krympt - mage.krympt) * Math.min(1, dt * 14);
      // Godiset trycks ut bakåt när magen drar ihop sig, och lägger sig till rätta.
      fastnat.visible = mage.krympt > 0.03;
      const uttryckt = fjader(klam(mage.krympt * 1.02));
      fastnat.scale.set(blanda(0.6, 1, uttryckt), 1 + (rapar ? Math.abs(Math.sin(t * 17)) * 0.05 : 0), blanda(0.55, 1, uttryckt));
      hoppV += ((hick > 0.72 ? 1 : 0) * 95 - hopp * 130 - hoppV * 7.5) * dt;
      hopp += hoppV * dt;
      const m = mullrar ? klam(D.t * 1.6) : rapar ? 1 - krympt * 0.7 : 0, andas = Math.sin(t * (lugn ? 1.7 : 2.6)) * (lugn ? 0.018 : 0.012);
      mage.vag = (k, a) => andas * Math.sin(k * P) + hopp * 0.16 * Math.sin(k * 5 - hopp * 2) + m * (0.045 * Math.sin(k * 8 - t * 17) + 0.03 * Math.sin(a * 4 + t * 21) * Math.sin(k * P));
      mage.satt();
      kropp.position.y = Math.max(0, hopp) * 0.5;
      kropp.rotation.z = Math.sin(t * 1.3) * 0.012 + m * Math.sin(t * 27) * 0.012;
      kropp.scale.y = 1 + hopp * 0.09 + (rapar ? Math.sin(t * 24) * 0.012 : 0);
      // Mössan sitter löst och studsar efter.
      const rr = mage.topp.r;
      hatt.position.set(0, mage.topp.y + Math.max(0, hopp) * 0.55, 0);
      hatt.scale.set(rr * 1.06, rr * blanda(0.66, 0.78, mage.krympt) * (1 - hopp * 0.12 + m * 0.03 * Math.sin(t * 19)), rr * 1.06);
      hatt.rotation.z = Math.sin(t * 1.1) * 0.035 + hopp * 0.12;
      const as = blanda(1, 0.5, mage.krympt), KA = blanda(0.555, 0.565, mage.krympt), pt = mage.punkt(KA, 0, 0.02);
      ansikte.g.position.copy(pt);
      ansikte.g.rotation.x = -mage.lutning(KA) * 0.72;
      ansikte.g.scale.setScalar(as * (1 + hopp * 0.05));
      // Den tittar på den som skäller, blinkar ibland, sover tills någon kommer och blundar av välbehag efteråt.
      blink -= dt;
      if (blink < -0.13) blink = 2 + slump(Math.floor(t), 4) * 3;
      const nojd = fas === 'lugn' && D.t > 1.4, dx = e.x - MX, dz = MZ - e.z;
      ansikte.satt(dt, t, {
        blick: [klam(dx / 9, -1, 1), klam(-0.55 + (dz + 24) / 30, -0.9, 0.2)], stang: fas === 'sover' || nojd ? 1 : mullrar ? 0.35 : rapar ? 0.62 : blink < 0 || hick > 0.75 ? 0.9 : 0,
        mun: rapar ? [1.5 + Math.sin(t * 31) * 0.05, 1.32 + Math.sin(t * 37) * 0.09] : mullrar ? [0.42, 0.2] : hick > 0.45 ? [0.92, 1.12] : fas === 'sover' ? [0.5, 0.12] : [0.74 + Math.sin(t * 3.3) * 0.07, 0.26 + Math.sin(t * 4.1) * 0.06],
        glad: lugn, kind: mullrar ? 1 : hick > 0.45 ? 0.3 : lugn ? 0.25 : 0.1, oro: lugn ? 0 : mullrar ? 1 : 0.6,
      });
      munplats.set(0, -1.36, 0.3).multiplyScalar(as).applyEuler(ansikte.g.rotation).add(ansikte.g.position).add(kropp.position);
      const sk = blanda(1, 0.62, mage.krympt);
      for (let i = 0; i < 20; i++) { const a = (i / 20) * 2 * P + P / 20; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.75) continue; const p = mage.punkt(0.8, a, 0.02).add(kropp.position); nitar.satt(p.x, p.y, p.z, [0, 0, 0], sk); }
      for (const q of [-1, 1]) {
        const k = 0.83, a = q * 1.12, p = mage.punkt(k, a, -0.05).add(kropp.position), s = blanda(1.1, 0.62, mage.krympt);
        pipor.satt(p.x, p.y, p.z, [0.18, a, 0], [s * (1 - hopp * 0.1), s * (1 + hopp * 0.35), s * (1 - hopp * 0.1)]);
        // Ånga ur piporna i hickan och medan det mullrar.
        if ((hick > 0.86 || (mullrar && slump(Math.floor(t * 30), q) > 0.55)) && !film) rok.puff(V.copy(p).add(O.set(0, 1.1 * s, 0.1)), [q * 1.4 + (slump(t * 60, q) - 0.5), 3 + slump(t * 60, q + 2) * 1.6, 0.4], 0.24 + slump(t * 60, 7) * 0.2, 0.7, '#fffaf0');
      }
      const fasta = D.armar.filter((q) => q.lage === 'fast').length;
      for (let i = 0; i < 4; i++) {
        const a = (i - 1.5) * 0.3, tand = i < fasta, slar = fas === 'redo' ? 1 + Math.sin(t * 7 - i) * 0.1 : 1, R = hatt.scale.x * 1.13;
        lampor.satt(MX + Math.sin(a) * R, kropp.position.y + hatt.position.y + 0.02, MZ + Math.cos(a) * R, [0, a, 0], blanda(1.15, 0.7, mage.krympt) * slar * (tand ? 1.12 : 0.9), tand ? '#ffcf3f' : '#8d8596');
      }
      // Startknappen. Huven fälls upp bakåt, och knappen lyser upp när det är dags.
      const nk = 0.225, np = mage.punkt(nk, 0, 0.02);
      navel.position.copy(np);
      navel.rotation.x = P / 2 - 0.42 - mage.lutning(nk);
      navel.scale.setScalar(sk);
      tryckt += ((mullrar || rapar ? 1 : 0) - tryckt) * Math.min(1, dt * 20);
      knopp.position.y = 0.12 - tryckt * 0.2;
      knopp.scale.setScalar(D.redo ? 1 + Math.sin(t * 6) * 0.05 : 1);
      lucka += ((mullrar || rapar ? 1 : lugn ? 0 : upp) - lucka) * Math.min(1, dt * 14);
      huv.rotation.x = -lucka * 1.95;
      startring.rita(t, dt, { visa: D.redo && !film, nara: upp > 0.6 });
      hallring.rita(t, dt, { visa: D.redo && !film, nara: vy.lockar(MX, MZ + 8, 5, (k) => k.formaga === 'klibb'), haller: vy.v.hundar[klibb].fast === 'huven' });
      startknapp.rita(t, dt, D.redo && !film && upp > 0.6, true);

      // Armarna.
      armar.forEach((q, n) => {
        const L = D.armar[n], { a } = q, fast = L.lage === 'fast', sitter = fast || L.lage === 'kladdar', rot = mage.punkt(q.k, q.vinkel, 0.1).add(kropp.position);
        axlar.satt(rot.x, rot.y, rot.z, [0, q.vinkel, 0], blanda(1, 0.7, mage.krympt));
        // Efter rapen släpper degen, en arm i taget, och händerna lägger sig på magen.
        const slapper = rapT > 0 ? mjuk(rapT, F.rapar + 0.15 + n * 0.3, F.rapar + 1.1 + n * 0.3) : 0;
        const vila = mage.punkt(n < 2 ? 0.42 : 0.2, (n % 2 ? 1 : -1) * (n < 2 ? 0.62 : 0.95), 0.2).add(kropp.position);
        O.set(L.tip.x, L.tip.y, L.tip.z);
        if (slapper > 0) { O.lerp(vila, slapper); O.y += Math.sin(slapper * P) * 2.6; }
        // Sedan sträcker de två långa sig bakåt förbi muren och lyfter upp hundarna till kanan. När de har hoppat av dras armarna hem igen.
        const lyfter = kanan.fas === 'redo' || kanan.fas === 'lyfter', [px, py, pz] = kanan.hand(n < 2 ? (n as 0 | 1) : 0);
        if (n < 2) utstrackt[n] = lyfter ? kanan.ner : Math.max(0, utstrackt[n] - dt * 0.7);
        const kan = n < 2 ? mjuk(utstrackt[n]) : 0, sida = Math.sign(a.x);
        if (kan > 0) { O.lerp(V.set(px, py + 0.02, pz + 1.7), kan); O.y += Math.sin(kan * P) * 3.4; O.x += sida * Math.sin(kan * P) * 4; }
        q.tip.copy(O);
        const p3 = q.tip, l = rot.distanceTo(p3), ut = V.set(Math.sin(q.vinkel), n < 2 ? 0.75 : 0.35, Math.cos(q.vinkel)).normalize();
        kurva.v0.copy(rot);
        kurva.v1.copy(rot).addScaledVector(ut, Math.min(4.5, l * 0.36));
        kurva.v3.copy(p3);
        const blyg = a.sort === 'lockas' && !sitter && slapper === 0, hojd = blyg ? 0.5 : sitter ? 1.1 : 2.1;
        kurva.v2.set(p3.x + (rot.x - p3.x) * (blyg ? 0.3 : 0.22), p3.y + hojd * (1 - slapper), p3.z + (rot.z - p3.z) * (blyg ? 0.3 : 0.26));
        // De två långa går i en vid båge utanför golvet, så att de ramar in bilden och inte skymmer den.
        if (n < 2) {
          const s = Math.sign(a.x) * (1 - slapper);
          kurva.v1.x += s * 5.2;
          kurva.v1.z += 1.5 * (1 - slapper);
          kurva.v2.x += s * 5.6;
          kurva.v2.y += 0.9 * (1 - slapper);
        }
        // På väg till kanan går armen ut åt sidan, i en hög båge över muren och hinken, och in under handen bakifrån.
        if (kan > 0) {
          kurva.v1.lerp(V.set(rot.x + sida * 8.4, 6.4 + py * 0.2, rot.z - 1), kan);
          // Medan handen ligger på golvet är bågen högre, så att armen går fritt över staketet.
          kurva.v2.lerp(V.set(p3.x + sida * 9, p3.y * 0.86 + 9.5 + 4.5 * klam(1 - p3.y / 6), p3.z + 10), kan);
        }
        // Den som lindar in sig går runt stolpen på vägen till handen.
        const varv = a.sort === 'snor' && (L.lage === 'foljer' || sitter) ? L.varv * (1 - slapper) : 0, lindad = Math.min(0.55, Math.abs(varv) / 14), w1 = Math.atan2(p3.x - a.x, p3.z - a.z);
        if (Math.abs(varv) > 0.3) {
          const w0 = w1 - varv;
          kurva.v3.set(a.x + Math.sin(w0) * 0.5, 2.15, a.z + Math.cos(w0) * 0.5);
          kurva.v2.set(kurva.v3.x + Math.sign(a.x) * 4.6 * (1 - slapper), 3.1, kurva.v3.z + (rot.z - a.z) * 0.25);
        }
        const sista = Math.round((RINGAR - 1) * (1 - lindad)), spand = fast && slapper === 0 ? 1 : 0;
        q.punkter.forEach((p, i) => {
          if (Math.abs(varv) > 0.3 && i > sista) {
            const u = (i - sista) / (RINGAR - 1 - sista), w = w1 - varv * (1 - u), r = 0.5 + (sitter ? 0 : Math.max(0, u - 0.8) * 5 * (Math.hypot(p3.x - a.x, p3.z - a.z) - 0.5));
            return p.set(a.x + Math.sin(w) * r, blanda(2.15, sitter ? STOLPE - 0.25 : p3.y, u), a.z + Math.cos(w) * r);
          }
          const u = i / (Math.abs(varv) > 0.3 ? sista : RINGAR - 1);
          kurva.getPoint(u, p);
          // Den slingrar sig när den är fri och darrar som en sträng när den sitter fast.
          const s = Math.sin(u * P), fri = 1 - spand;
          p.x += Math.sin(u * 7 - t * 3.2 + n * 2) * 0.32 * s * fri + Math.sin(u * 22 + t * 34) * 0.05 * s * spand * (hopp + m * 0.7);
          p.y += Math.cos(u * 6 - t * 2.7 + n) * 0.28 * s * fri + hopp * 0.6 * s;
          if (p.y < 0.34) p.y = 0.34;
        });
        const ryck = L.ryck > 0 ? 1 + Math.sin(L.ryck * 14) * L.ryck * 0.14 : 1;
        q.slang.satt(q.punkter, (i) => blanda(0.36, 0.25, i / (RINGAR - 1)) * ryck * blanda(1, 0.62, mage.krympt * (slapper || 0) * (1 - kan)));
        // Handen sitter ytterst och pekar bort från armen.
        const sist = q.punkter[RINGAR - 1], innan = q.punkter[RINGAR - 4];
        V.subVectors(sist, innan).normalize();
        Q.setFromUnitVectors(NED, V);
        const hs = blanda(1.05, 0.68, mage.krympt * (slapper || 0)) * (L.lage === 'dyker' ? 1.18 : 1);
        const oppen = kan > 0.5 ? fjader(klam((kan - 0.5) * 2.4)) : 0;
        if (oppen > 0) flator[n].satt(p3.x, p3.y, p3.z - 1.7, [0, 0, 0], oppen);
        // Handen kletar fast och blir en klump, och när degen släpper kommer den fram igen. Då är armen aldrig utan hand.
        const fri_ = oppen <= 0 && (!sitter || slapper > 0) ? 1 : 0;
        syns[n] = syns[n] < 0 ? fri_ : klam(syns[n] + (fri_ ? dt : -dt) / 0.14);
        kletat[n] = !sitter ? 0 : kletat[n] < 0 ? 9 : kletat[n] + dt;
        if (oppen <= 0 && syns[n] > 0) hander.matris(M4.compose(sist, Q, O.set(hs, hs, hs).multiplyScalar(0.25 + 0.75 * mjuk(syns[n]))));
        // Degen runt stolpen: blek och kladdig först, gyllene när den har stelnat.
        if (sitter && synsVid(vy, a.z)) {
          const s = fjader(klam(kletat[n] * 2.6)), darr = L.lage === 'kladdar' ? 1 + Math.sin(t * 15) * 0.03 : 1;
          klumpar.satt(a.x, STOLPE + 0.02, a.z, [0, n * 1.3 + (L.lage === 'kladdar' ? Math.sin(t * 9) * 0.08 : 0), 0], [s * darr, s * (2 - darr), s * darr], degfarg.copy(blot).lerp(bakad, L.stelnar));
        }
        // Ringarna: blått när den ska lockas, gult när den ska hållas fast.
        const klar = fas !== 'hickar' || film, lyft = L.lage === 'lyfter';
        blick[n].klick.rita(t, dt, { visa: !klar && !fast && !lyft && L.lage !== 'kladdar' && L.lage !== 'foljer' && a.sort !== 'lyfter', nara: vy.lockar(a.x, a.z, INST.forma.radie, (k) => k.formaga === 'skall') });
        blick[n].hall.rita(t, dt, { visa: !klar && (L.lage === 'kladdar' || (a.sort === 'lyfter' && !fast && L.kvar <= 0)), nara: vy.lockar(a.x, a.z, 4, (k) => k.formaga === 'klibb'), haller: vy.v.hundar[klibb].fast === L.id });
        if (n === 1 && L.lage === 'foljer') {
          const bak = Math.atan2(e.x - a.x, e.z - a.z), at = L.varv < -0.2 ? -1 : 1;
          for (let i = 0; i < TASS; i++) { const w = bak + at * (0.5 + i * 0.5), s = klam(1.05 - i * 0.09) * (0.85 + 0.15 * Math.sin(t * 7 - i * 0.9)); if (i * 0.5 + 0.5 < P * 3 - Math.abs(L.varv) + 0.3) tassar.satt(a.x + Math.sin(w) * 2.3, 0.05, a.z + Math.cos(w) * 2.3, [0, w + (at > 0 ? -P / 2 : P / 2), 0], s * 0.8); }
        }
      });
      knapp.rita(t, dt, D.armar[3].lage === 'lyfter' && D.armar[3].kvar <= 0 && !film, true);
      const k3 = D.armar.find((q) => q.lage === 'kladdar' && vy.v.hundar[klibb].fast !== q.id);
      if (k3) overkladd.position.set(k3.a.x, 3.1, k3.a.z + 0.9);
      kladdknapp.rita(t, dt, !!k3 && fas === 'hickar' && !film, true);

      // Degklumparna.
      for (const q of D.klumpar) {
        const u = q.t / q.tid, [ax, ay, az] = q.fran, [bx, bz] = q.till;
        if (u < 1) {
          const hj = 5.2, y = ay + (0.3 - ay) * u + 4 * hj * u * (1 - u), s = q.r * (1.05 + 0.1 * Math.sin(q.t * 17));
          deg.satt(ax + (bx - ax) * u, y, az + (bz - az) * u, [q.t * 5, bx, q.t * 3.4], [s, q.r * 2.1 - s, s]);
          skuggor.satt(bx, 0.045, bz, [0, 0, 0], q.r * (0.35 + 0.95 * u));
        } else {
          const s = q.t - q.tid, platt = s / 0.13;
          // Klumpen plattas till mot golvet medan fläcken flyter ut under den.
          if (platt < 1) deg.satt(bx, 0.3 * (1 - platt), bz, [0, bx, 0], [q.r * (1.05 + 0.6 * platt), q.r * 1.05 * (1 - 0.94 * platt), q.r * (1.05 + 0.6 * platt)]), skuggor.satt(bx, 0.045, bz, [0, 0, 0], q.r * 1.3);
          const ned = Math.floor(klam((s - (FLACK - 1.8)) / 1.8) * 3.001) / 3, in_ = fjader(klam(s * 4.5));
          flackar.satt(bx, 0.02 - ned * 0.14, bz, [0, bx * 3, 0], [q.r * 1.75 * in_ * (1 - ned * 0.25), 1 - ned * 0.6, q.r * 1.75 * in_ * (1 - ned * 0.25)]);
        }
      }
      // Rapen: moln ur munnen, ben och kulor i en båge över golvet.
      puff -= dt;
      if (rapar && puff < 0) {
        puff = 0.07;
        const i = Math.floor(t * 60);
        rok.puff(V.copy(munplats), [(slump(i) - 0.5) * 6, 1.6 + slump(i, 2) * 2.4, 6.5 + slump(i, 3) * 4], 0.55 + slump(i, 5) * 0.7, 1.1, ['#d9f6e4', '#ffd9e2', '#fffaf0'][i % 3]);
      }
      rok.steg(dt);
      regn.forEach((nr, j) => {
        const [t0, t1] = D.fall(j), u = (rapT - t0) / (t1 - t0), g = vy.v.bana.godis[nr];
        if (u >= 1) return;
        // Innan den rapar sitter de halvvägs ute ur magen, så att de syns från början. Sedan lossnar de ett efter ett.
        const [k, a] = I_MAGEN[j % I_MAGEN.length], p = mage.punkt(k, a, 0.12).add(kropp.position);
        if (rapT < t0) return ben.satt(p.x, p.y, p.z, [0, a - P / 2, 0.45 + Math.sin(t * 2.2 + j * 1.7) * 0.06 + m * Math.sin(t * 29 + j) * 0.2], 2.1);
        ben.satt(blanda(p.x, g.x, u), blanda(p.y, g.y, u) + 4 * 5.4 * u * (1 - u), blanda(p.z, g.z, u), [u * 14, u * 11 + j, u * 9], blanda(2.1, 1.75, klam(u * 3)));
      });
      kulor.forEach((q, i) => {
        if (!q.ute) {
          if (rapT < q.start) return;
          q.ute = true;
          if (rapT < 90) {
            // Ut ur munnen i en båge, så att den landar någonstans på golvet.
            const mal = V.copy(q.p), tid = 1.2 + slump(i, 6) * 0.7;
            q.p.copy(munplats);
            q.v.set((mal.x - q.p.x) / tid, (0.2 - q.p.y) / tid + 8 * tid, (mal.z - q.p.z) / tid);
          }
        }
        q.v.y -= 16 * dt;
        q.p.addScaledVector(q.v, dt);
        const kr = 0.2 * q.s;
        if (q.p.y < kr) { q.p.y = kr; q.v.y = q.v.y < -2 ? -q.v.y * 0.42 : 0; q.v.x *= 0.8; q.v.z *= 0.8; }
        if (q.p.y < kr + 0.3) {
          const br = Math.exp(-dt * 1.7);
          q.v.x *= br;
          q.v.z *= br;
          vy.v.hundar.forEach((h, k) => { const ax = q.p.x - h.x, az = q.p.z - h.z, d = Math.hypot(ax, az) || 1, r = vy.v.typer[k].kropp.radie + kr + 0.04; if (d < r && h.y < 0.5) { q.p.x += (ax / d) * (r - d); q.p.z += (az / d) * (r - d); q.v.x = (ax / d) * 3.4 + h.vx * 0.55; q.v.z = (az / d) * 3.4 + h.vz * 0.55; q.v.y = 1.6; } });
          undan(q.p, kr);
          // Och de knuffar undan varandra.
          for (let j = 0; j < i; j++) {
            const o = kulor[j], bx = q.p.x - o.p.x, bz = q.p.z - o.p.z, l = Math.hypot(bx, bz) || 1, over = kr + 0.2 * o.s - l;
            if (!o.ute || over <= 0 || o.p.y > kr + 0.2 * o.s) continue;
            q.p.x += (bx / l) * over * 0.5; q.p.z += (bz / l) * over * 0.5; o.p.x -= (bx / l) * over * 0.5; o.p.z -= (bz / l) * over * 0.5;
          }
          const ax = q.p.x - MX, az = q.p.z - MZ, d = Math.hypot(ax, az), R = mage.punkt(0.1, 0).z + 0.1 + kr;
          if (d < R) (q.p.x = MX + (ax / d) * R), (q.p.z = MZ + (az / d) * R);
          q.p.x = klam(q.p.x, -13.2, 13.2);
          q.p.z = klam(q.p.z, MZ + 0.9, MZ + 31);
        }
        if (synsVid(vy, q.p.z)) kulform.satt(q.p.x, q.p.y, q.p.z, [q.p.z * 4, 0, -q.p.x * 4], q.s, FARG[i % 6]);
      });
      // Slangarna hänger mellan muren och sidorna, och dras med när magen krymper.
      for (const q of slangar) {
        const b = mage.punkt(0.5, q.s * 1.72, 0).add(kropp.position), l = Math.hypot(q.s * 9.1 - b.x, 2.95 - b.y);
        kurva.v0.set(q.s * 9.1, 2.95, MZ - 0.2);
        kurva.v1.set(q.s * 8, 3.3 + hopp * 0.6, MZ);
        kurva.v2.copy(b).add(V.set(q.s * Math.min(2.4, l * 0.5), 0.5, 0));
        kurva.v3.copy(b);
        q.p.forEach((p, i) => { kurva.getPoint(i / 21, p); p.y += Math.sin(i * 0.8 - t * 9) * 0.06 * m; });
        q.slang.satt(q.p, (i) => 0.36 + (m > 0 ? 0.08 * Math.max(0, Math.sin(i * 0.9 - t * 12)) * m : 0));
      }
    }
    skaror.forEach((q) => q.klar());
  });
}

/**
 * Bilden backar och lyfter blicken när hundarna kommer fram till maskinen, så att hela den syns. När de går förbi den efteråt står kameran högre, så att mössan inte är i vägen.
 * I fabriken ser man lite längre än annars. Den är en enda lång hall, och det som väntar längre fram ska synas.
 */
export function maskinkamera(f: Fabriken, z: number) {
  const { maskin: D } = f, M = D.d.z, inne = mjuk(M - z, -34, -26) * (D.rapT > F.rapar + F.regn || z < M + 3 ? 0 : 1), forbi = D.lugn && z > M - 30 ? mjuk(M - z, -7, 1) : 0;
  // Mellan murarna vid lakritssnöret tittar man ner bakom dem.
  const [ett, tva] = f.lakritsen.d.steg, bakom = mjuk(ett.z - z, 0.6, 2.6) * (1 - mjuk(tva.till - z, 0, 3));
  // Medan den lilla åker på tuggummiballongen syns hela vägen, från den första plattan till hyllan.
  const { ballongen: T } = f, flyger = T.vem !== null || (T.knapp && !T.klar) || (T.small.t < 2.2 && !T.klar);
  if (flyger) return { x: 0.6, y: 0.4, z: T.d.z + 3.6, bort: 3.6, titt: 1.5, hojd: 0.5, mer: 6 };
  return { bort: 3.4 * inne, titt: 2.5 * inne, hojd: 0.68 + 0.24 * forbi + 0.3 * bakom, mer: 4 + 3 * inne };
}
