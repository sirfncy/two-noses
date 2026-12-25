import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { kallt } from './fjallfarg';
import { Narflock } from './fjallflock';
import { boll, farga, hud, ihop, pa, ror, svarv } from './former';
import { kropp, rena } from './gardsdjur';
import type { P3 } from './mjuk';
import type { Varldsvy } from './varldsvy';

/**
 * Renen och älgen. Kroppen och huvudet är mjuka nät, och varje ben är två delar som böjs så att klöven alltid når marken, även i en backe.
 * Alla mått är i meter för en fullvuxen, med nosen åt +z. Kalven är samma former i mindre storlek, med större huvud och små horn.
 */
type G = THREE.BufferGeometry;
const V3 = THREE.Vector3, M4 = THREE.Matrix4, P = Math.PI;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
const bland = (a: string, b: string, t: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), klam(t)).getHexString()}`;
/** Pälsen har korta drag på längden och lyser lite av sig själv, så att djuren syns på kvällen. */
const palsen = kallt('hovpals', 'float hovt=n3(vQ*vec3(9.,9.,2.6))*.6+n3(vQ*vec3(3.,3.,1.4)+4.)*.4;diffuseColor.rgb*=.84+.3*hovt;glod=diffuseColor.rgb*vec3(.27,.23,.2);');
const MORK = '#33262f';

interface Led { ut: number; y: number; z: number }
export interface Hovart {
  kropp: G; huvud: G; horn: G; lar: G; smal: G;
  /** Underkäken, för den som tuggar så att det syns, och leden där den sitter. */
  kake?: G;
  kakled?: P3;
  /** Kroppens mitt över marken, och hur mycket den sjunker när djuret betar. */
  hojd: number;
  sjunk: number;
  /** Benens fästen räknat från kroppens mitt, och hur långa de två delarna är. */
  bak: Led;
  fram: Led;
  lar_: number;
  smal_: number;
  /** Halsens fäste i kroppen, och hornens i huvudet. */
  nacke: P3;
  krona: P3;
  /** Så långt böjs halsen när den betar, i radianer. */
  betar: number;
  /** Ett stegs längd när den går och när den galopperar. */
  steg: number;
  galopp: number;
}

/** En tapp som smalnar av, som en gren i ett horn. */
function tagg(p: P3[], r0: number, r1: number, farg: string, n = 4, sidor = 5): G {
  const k = new THREE.CatmullRomCurve3(p.map((q) => new V3(...q))), { normals: N, binormals: B } = k.computeFrenetFrames(n, false);
  return rena(farga(hud(Array.from({ length: n + 1 }, (_, i) => {
    const c = k.getPointAt(i / n), r = i === n ? r1 * 0.35 : r0 + (r1 - r0) * (i / n);
    return Array.from({ length: sidor }, (_, j): P3 => { const a = (j / sidor) * 2 * P; return c.clone().addScaledVector(N[i], Math.cos(a) * r).addScaledVector(B[i], -Math.sin(a) * r).toArray() as P3; });
  }), true, false), farg));
}
const speglad = (p: P3[], s: number, hur = 1): P3[] => p.map(([x, y, z]) => [x * s * hur, y * hur, z * hur]);
const ogat = (x: number, y: number, z: number, r: number) => [-1, 1].flatMap((s) => [rena(pa(boll(r, MORK, 8), s * x, y, z, [0, s * 0.9, 0], [0.9, 1.1, 0.7]), false), rena(pa(boll(r * 0.34, '#ffffff', 5), s * (x + r * 0.42), y + r * 0.42, z + r * 0.52), false)]);

export function renen(): Hovart {
  const RYGG = '#8a6c59', SIDA = '#a98a71', LJUS = '#eadcc6', VIT = '#f7f0e4', BEN = '#7d6353', HORN = '#d8bd94';
  // Ryggen svankar mellan manken och korset, bringan är djup och magen dras upp mot flanken.
  const bal: Klot[] = [
    [[0, 0.02, -0.46], [0, -0.03, 0.02], 0.275, 0.268, 0.2], [[0, -0.03, 0.02], [0, 0.03, 0.36], 0.268, 0.285, 0.2], [[0, 0.13, 0.36], [0, 0.13, 0.36], 0.2, 0.2, 0.2], [[0, -0.13, 0], [0, -0.14, 0.3], 0.24, 0.27, 0.2],
    [[0.09, 0.05, -0.52], [0.09, 0.05, -0.52], 0.25, 0.25, 0.16], [[0, 0, -0.66], [0, 0, -0.66], 0.19, 0.19, 0.16], [[0.09, -0.02, 0.42], [0.09, -0.02, 0.42], 0.255, 0.255, 0.15],
    [[0, 0.09, 0.48], [0, 0.14, 0.62], 0.22, 0.2, 0.15], [[0, -0.1, 0.58], [0, -0.33, 0.66], 0.18, 0.09, 0.14], [[0, 0.15, -0.8], [0, 0.02, -0.9], 0.075, 0.05, 0.06],
    [[0.16, -0.06, -0.5], [0.18, -0.32, -0.5], 0.21, 0.12, 0.13], [[0.15, -0.08, 0.4], [0.16, -0.32, 0.42], 0.17, 0.105, 0.13],
  ];
  const k = kropp(bal, 0.085, (x, y, z) => {
    // Mörk rygg, en ljus strimma längs sidan, ljus mage, vit spegel bak och en gräddvit bringa. Allt tonar in i varandra.
    const sida = bland(bland(SIDA, RYGG, mjukt((y - 0.04 + Math.abs(x) * 0.12) / 0.2)), bland(LJUS, SIDA, 0.45), mjukt(1 - Math.abs(y + 0.13) / 0.09) * 0.6), mage = bland(sida, LJUS, mjukt((-0.24 - y) / 0.1));
    return bland(bland(mage, bland(LJUS, VIT, 0.4 - y * 2), mjukt((z - 0.44 - y * 0.3) / 0.16)), VIT, mjukt((-0.68 - z) / 0.09));
  });
  const hals: Klot[] = [
    [[0, -0.04, -0.06], [0, 0.34, 0.24], 0.19, 0.125, 0.12], [[0, -0.07, 0.1], [0, 0.14, 0.26], 0.14, 0.085, 0.1], [[0, 0.44, 0.27], [0, 0.43, 0.35], 0.128, 0.116, 0.07], [[0, 0.39, 0.45], [0, 0.31, 0.65], 0.092, 0.08, 0.06], [[0, 0.33, 0.38], [0, 0.275, 0.57], 0.07, 0.055, 0.05],
  ];
  const h = kropp(hals, 0.072, (_x, y, z) => (z > 0.6 ? LJUS : z + (0.4 - y) * 0.9 > 0.4 && z < 0.5 ? LJUS : y < 0.36 ? (z > y * 0.75 + 0.02 ? VIT : SIDA) : z > 0.42 ? '#9a7c67' : SIDA));
  const oron = [-1, 1].flatMap((s) => [rena(pa(boll(0.1, SIDA, 8), s * 0.17, 0.5, 0.2, [0.25, s * 0.3, -s * 1.05], [0.46, 1.18, 0.34])), rena(pa(boll(0.07, '#e6c3ac', 7), s * 0.176, 0.502, 0.222, [0.25, s * 0.3, -s * 1.05], [0.4, 1.15, 0.3]), false)]);
  const nos = [rena(pa(boll(0.055, MORK, 9), 0, 0.325, 0.722, [0.3, 0, 0], [1.25, 0.95, 0.8])), rena(pa(boll(0.014, '#a99aa8', 5), -0.018, 0.36, 0.755, [0, 0, 0], [1.5, 0.8, 0.6]), false), ...[-1, 1].map((s) => rena(pa(boll(0.058, LJUS, 7), s * 0.082, 0.455, 0.395, [0, s * 0.9, 0], [0.9, 1, 0.5]), false))];
  const horn = [-1, 1].flatMap((s) => {
    const hur = s > 0 ? 1 : 0.93, t = (p: P3[], a: number, b: number, n = 2) => tagg(speglad(p, s, hur), a, b, HORN, n);
    return [t([[0.045, -0.02, 0], [0.13, 0.2, -0.14], [0.27, 0.44, -0.2], [0.36, 0.66, -0.1], [0.33, 0.85, 0.08]], 0.03, 0.013, 6), t([[0.05, 0.03, 0.02], [0.06, 0.1, 0.16], [0.04, 0.18, 0.27]], 0.022, 0.012), t([[0.17, 0.28, -0.16], [0.2, 0.36, -0.02], [0.17, 0.47, 0.08]], 0.02, 0.01), t([[0.3, 0.52, -0.18], [0.35, 0.58, -0.27], [0.37, 0.66, -0.33]], 0.018, 0.009), t([[0.36, 0.7, -0.07], [0.41, 0.8, -0.1], [0.45, 0.9, -0.09]], 0.018, 0.009), t([[0.35, 0.77, 0], [0.4, 0.87, 0.04], [0.42, 0.97, 0.1]], 0.016, 0.008)];
  });
  const lar = rena(svarv([[0, -0.47], [0.045, -0.455], [0.06, -0.39], [0.068, -0.28], [0.088, -0.14], [0.07, -0.02], [0.04, 0.02], [0, 0.03]], (_x, y) => bland(BEN, SIDA, mjukt((y + 0.34) / 0.24)), 9));
  const smal = ihop([rena(svarv([[0, -0.4], [0.036, -0.395], [0.037, -0.28], [0.04, -0.18], [0.05, -0.06], [0.058, 0], [0.045, 0.045], [0, 0.06]], (_x, y) => (y < -0.33 ? LJUS : BEN), 7)), ...[-1, 1].map((s) => rena(pa(boll(0.052, MORK, 7), s * 0.026, -0.43, 0.022, [0.15, s * 0.12, 0], [0.62, 0.78, 1.2])))]);
  return { kropp: k, huvud: ihop([h, ...oron, ...nos, ...ogat(0.103, 0.458, 0.4, 0.034)]), horn: ihop(horn), lar, smal, hojd: 0.98, sjunk: 0.1, bak: { ut: 0.155, y: -0.1, z: -0.5 }, fram: { ut: 0.135, y: -0.12, z: 0.41 }, lar_: 0.42, smal_: 0.465, nacke: [0, 0.1, 0.55], krona: [0, 0.53, 0.26], betar: 1.78, steg: 1.25, galopp: 3.3 };
}

export function algen(): Hovart {
  const RYGG = '#4b3732', SIDA = '#634a40', LJUS = '#8a6f60', BEN = '#b5a294', HORN = '#d6b98c';
  const bal: Klot[] = [
    [[0, -0.02, -0.55], [0, 0.04, 0.5], 0.43, 0.47, 0.25], [[0, 0.34, 0.46], [0, 0.26, 0.16], 0.31, 0.3, 0.26], [[0.13, 0.02, -0.66], [0.13, 0.02, -0.66], 0.34, 0.34, 0.2], [[0.12, -0.04, 0.6], [0.12, -0.04, 0.6], 0.36, 0.36, 0.2],
    [[0, 0.18, 0.72], [0, 0.26, 0.92], 0.31, 0.27, 0.2], [[0, 0.1, -0.98], [0, -0.06, -1.05], 0.07, 0.045, 0.05], [[0.24, -0.12, -0.62], [0.27, -0.5, -0.6], 0.27, 0.15, 0.16], [[0.22, -0.12, 0.56], [0.24, -0.5, 0.58], 0.23, 0.14, 0.16],
  ];
  const k = kropp(bal, 0.12, (_x, y, z) => bland(bland(SIDA, RYGG, mjukt((y - 0.2 + z * 0.08) / 0.2)), LJUS, mjukt((-0.34 - y) / 0.16)));
  const hals: Klot[] = [
    [[0, 0, -0.06], [0, 0.16, 0.42], 0.31, 0.21, 0.15], [[0, 0.24, 0.5], [0, 0.22, 0.64], 0.19, 0.17, 0.1], [[0, 0.16, 0.76], [0, 0.02, 1.14], 0.135, 0.14, 0.09], [[0.035, -0.05, 1.2], [0.035, -0.08, 1.25], 0.12, 0.11, 0.06], [[0, -0.12, 0.36], [0, -0.42, 0.42], 0.08, 0.06, 0.07],
  ];
  const h = kropp(hals, 0.1, (_x, y, z) => (z > 1.08 ? LJUS : z > 0.7 && y < 0.1 ? '#7a6054' : y > 0.3 ? RYGG : SIDA));
  const smatt = [
    ...[-1, 1].flatMap((s) => [rena(pa(boll(0.17, SIDA, 9), s * 0.25, 0.42, 0.4, [-0.2, s * 0.35, -s * 0.75], [0.46, 1.25, 0.36])), rena(pa(boll(0.12, '#c79f8b', 7), s * 0.256, 0.425, 0.432, [-0.2, s * 0.35, -s * 0.75], [0.42, 1.25, 0.3]), false), rena(pa(boll(0.034, MORK, 6), s * 0.075, -0.02, 1.335, [0.2, s * 0.5, 0], [1, 1.35, 0.6]), false)]),
    ...ogat(0.16, 0.27, 0.72, 0.042), rena(ror([[-0.1, -0.15, 1.26], [0, -0.185, 1.3], [0.1, -0.15, 1.26]], 0.013, MORK, 5, 5), false),
  ];
  // Hornen är breda skovlar med taggar ytterst.
  const horn = [-1, 1].flatMap((s) => {
    const skovel = rena(pa(boll(1, HORN, 12), s * 0.56, 0.22, -0.06, [0.28, 0, s * 0.42], [0.36, 0.045, 0.27]));
    return [tagg(speglad([[0.06, 0, 0], [0.18, 0.04, 0], [0.34, 0.12, -0.03]], s), 0.055, 0.075, HORN, 3, 7), skovel, ...[[0.62, 0.22, 0.17, 0.66, 0.36, 0.34], [0.78, 0.31, 0.13, 0.92, 0.48, 0.24], [0.87, 0.36, 0, 1.06, 0.54, 0.02], [0.84, 0.37, -0.15, 1, 0.56, -0.22], [0.7, 0.32, -0.27, 0.8, 0.5, -0.42], [0.4, 0.16, 0.16, 0.36, 0.26, 0.36]].map(([a, b, c, d, e, f]) => tagg(speglad([[a, b, c], [(a + d) / 2 + 0.03, (b + e) / 2 - 0.03, (c + f) / 2], [d, e, f]], s), 0.05, 0.016, HORN, 3))];
  });
  const lar = rena(svarv([[0, -0.76], [0.06, -0.74], [0.082, -0.64], [0.09, -0.45], [0.122, -0.24], [0.1, -0.04], [0.055, 0.03], [0, 0.045]], (_x, y) => bland(LJUS, SIDA, mjukt((y + 0.58) / 0.34)), 9));
  const smal = ihop([rena(svarv([[0, -0.68], [0.052, -0.67], [0.053, -0.48], [0.058, -0.28], [0.072, -0.08], [0.082, 0], [0.062, 0.07], [0, 0.09]], BEN, 8)), ...[-1, 1].map((s) => rena(pa(boll(0.078, MORK, 7), s * 0.038, -0.7, 0.03, [0.15, s * 0.12, 0], [0.62, 0.85, 1.25])))]);
  const kake = ihop([kropp([[[0, -0.02, 0.03], [0, -0.1, 0.42], 0.1, 0.075, 0.07]], 0.085, () => LJUS)]);
  return { kropp: k, huvud: ihop([h, ...smatt]), horn: ihop(horn), lar, smal, kake, kakled: [0, 0.03, 0.74], hojd: 1.62, sjunk: 0.06, bak: { ut: 0.24, y: -0.2, z: -0.62 }, fram: { ut: 0.22, y: -0.22, z: 0.56 }, lar_: 0.7, smal_: 0.76, nacke: [0, 0.2, 0.84], krona: [0, 0.38, 0.5], betar: 0.9, steg: 1.9, galopp: 4 };
}

/** Allt som går att röra. `nick` är 1 när den betar, `vrid` vänder huvudet åt sidan och `hopp` är hur högt den är i luften. */
export interface Hovstallning {
  x: number; y: number; z: number; vinkel: number; skala: number; huvud: number; horn: number;
  /** Stegens fas i varv, hur mycket den går (0–1) och hur mycket av det som är galopp (0–1). */
  fas: number; gar: number; galopp: number;
  nick: number; vrid: number; gap: number; hopp: number;
}
export const vila = (): Hovstallning => ({ x: 0, y: 0, z: 0, vinkel: 0, skala: 1, huvud: 1, horn: 1, fas: 0, gar: 0, galopp: 0, nick: 0, vrid: 0, gap: 0, hopp: 0 });

/** Var en klöv är i steget, räknat från sin plats: framåt och uppåt. `mark` är hur stor del av steget den står. */
function steget(fas: number, langd: number, mark: number, lyft: number): [fram: number, upp: number] {
  const f = ((fas % 1) + 1) % 1;
  if (f < mark) return [langd * (0.5 - f / mark), 0];
  const u = (f - mark) / (1 - mark);
  return [langd * (mjukt(u) - 0.5), Math.sin(u * P) * lyft];
}

export class Hovflock {
  private kroppar: Narflock;
  private ben: Narflock;
  private m = Array.from({ length: 7 }, () => new M4());
  /** `yta` säger hur hög marken är. */
  constructor(vy: Varldsvy, readonly art: Hovart, antal: number, private yta: (x: number, z: number) => number) {
    const del = (g: G, kant = 0.03, skugga = true) => ({ g, kant, material: palsen, linje: '#3b2a3c', skugga });
    this.kroppar = new Narflock(vy, [del(art.kropp), del(art.huvud, 0.024, false), del(art.horn, 0.02, false), ...(art.kake ? [del(art.kake, 0.02, false)] : [])], antal);
    this.ben = new Narflock(vy, [del(art.lar, 0.024, false), del(art.smal, 0.02, false)], antal * 4);
  }
  private narmast = 99;
  borja() {
    this.narmast = 99;
    this.kroppar.borja();
    this.ben.borja();
  }
  klar() {
    const langt = this.narmast > 24;
    this.kroppar.klar(langt ? 1 : 99);
    this.ben.klar(langt ? 0 : 99);
  }
  /** Ritar ett djur. Svaret är var nosen är, för andedräkten. */
  lagg(s: Hovstallning): THREE.Vector3 {
    const { art } = this, [rot, kr, hu, ho, a, b, ka] = this.m, e = new THREE.Euler(), q = new THREE.Quaternion(), ett = new V3(1, 1, 1), sk = s.skala, si = Math.sin(s.vinkel), co = Math.cos(s.vinkel);
    const ga = s.gar * (1 - s.galopp), gal = s.gar * s.galopp, v = s.fas * 2 * P;
    // Marken under en punkt i djurets egna mått, räknat från där det står.
    const under = (ut: number, fram: number) => klam((this.yta(s.x + (ut * co + fram * si) * sk, s.z + (fram * co - ut * si) * sk) - s.y) / sk, -0.7, 0.7);
    const bakat = under(0, art.bak.z), framat = under(0, art.fram.z), lut = Math.atan2(framat - bakat, art.fram.z - art.bak.z);
    rot.compose(new V3(s.x, s.y, s.z), q.setFromEuler(e.set(0, s.vinkel, 0)), new V3(sk, sk, sk));
    const hy = art.hojd - art.sjunk * s.nick + (framat + bakat) / 2 + ga * 0.018 * Math.cos(v * 2) + gal * 0.1 * Math.sin(v - 0.6) + s.hopp;
    const upp = lut - 0.1 * s.nick + gal * 0.15 * Math.sin(v + 0.7);
    kr.compose(new V3(0, hy, 0), q.setFromEuler(e.set(-upp, 0, ga * 0.025 * Math.sin(v), 'YXZ')), ett).premultiply(rot);
    // Huvudet hålls vågrätt hur kroppen än lutar, och sträcks fram i galoppen.
    hu.compose(new V3(...art.nacke), q.setFromEuler(e.set(s.nick * art.betar + upp * 0.85 + gal * (0.24 - 0.1 * Math.sin(v + 0.4)) + ga * 0.05 * Math.sin(v * 2), s.vrid, -s.vrid * 0.2, 'YXZ')), new V3(s.huvud, s.huvud, s.huvud)).premultiply(kr);
    ho.compose(new V3(...art.krona), q.identity(), new V3(s.horn, s.horn, s.horn)).premultiply(hu);
    if (art.kakled) ka.compose(new V3(...art.kakled), q.setFromEuler(e.set(s.gap * 0.3, 0, 0)), ett).premultiply(hu);
    this.narmast = Math.min(this.narmast, Narflock.fram - 3 - s.z);
    this.kroppar.lagg(s.z, kr, hu, ho, ...(art.kake ? [ka] : []));

    const c = Math.cos(upp), n = Math.sin(upp), { lar_: L, smal_: S } = art, ner = new V3(0, -1, 0);
    for (const [fram, sida, forskjuten, forskjutenG] of [[0, -1, 0, 0], [1, -1, 0.25, 0.5], [0, 1, 0.5, 0.1], [1, 1, 0.75, 0.6]] as const) {
      const f = fram ? art.fram : art.bak, ut = f.ut * sida, led = new V3(ut, hy + f.y * c + f.z * n, f.z * c - f.y * n);
      const [f1, u1] = steget(s.fas + forskjuten, art.steg * 0.62 * ga, 0.62, 0.17 * art.hojd * ga), [f2, u2] = steget(s.fas + forskjutenG, art.galopp * 0.46 * gal, 0.34, 0.3 * art.hojd * gal);
      // När den betar ställer den frambenen brett, det ena lite före det andra.
      const tut = ut * (1 + (fram ? 0.45 * s.nick * (1 - s.gar) : 0)), tz = f.z + (fram ? 0.02 + 0.13 * sida * s.nick * (1 - s.gar) : -0.05) + f1 + f2;
      const klov = new V3(tut, under(tut, tz) + u1 + u2 + s.hopp * 1.12, tz);
      // Frambenens knä böjs framåt och bakbenens has bakåt.
      const d = klov.clone().sub(led), l = klam(d.length(), 0.3 * (L + S), L + S - 0.006), dir = d.normalize(), x = (l * l + L * L - S * S) / (2 * l), h = Math.sqrt(Math.max(0, L * L - x * x)), at = fram ? 1 : -1;
      const boj = new V3(0, 0, at).addScaledVector(dir, -at * dir.z).normalize(), kna = led.clone().addScaledVector(dir, x).addScaledVector(boj, h), fot = led.clone().addScaledVector(dir, l);
      a.compose(led, q.setFromUnitVectors(ner, kna.clone().sub(led).normalize()), ett).premultiply(rot);
      b.compose(kna, q.setFromUnitVectors(ner, fot.sub(kna).normalize()), ett).premultiply(rot);
      this.ben.lagg(s.z, a, b);
    }
    return new V3(0, 0.33, 0.8).multiplyScalar(art.hojd > 1.3 ? 1.5 : 1).applyMatrix4(hu);
  }
}
