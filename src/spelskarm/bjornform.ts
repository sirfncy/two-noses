import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { kallt } from './fjallfarg';
import { Narflock } from './fjallflock';
import { boll, ihop, pa, piller, ror } from './former';
import { kropp, rena } from './gardsdjur';
import type { P3 } from './mjuk';
import type { Varldsvy } from './varldsvy';

/**
 * Isbjörnen och hennes unge. Kroppen, huvudet och käken är mjuka nät, och varje ben är tre delar som böjs i knät så att tassen alltid når marken.
 * Alla mått är hennes, i meter. Ungen är samma former i mindre storlek, med större huvud.
 */
const V3 = THREE.Vector3, M4 = THREE.Matrix4, P = Math.PI;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
/** Höften och bogen, räknat från höftens mitt, och benens två delar. */
const HOFT = { y: 1.0, z: -0.74, ut: 0.36 }, BOG = { y: -0.06, z: 1.46, ut: 0.35 }, LAR = 0.5, SMAL = 0.44, TASS = 0.1;
/** Halsens fäste i kroppen. */
const NACKE: P3 = [0, 0.5, 2.12];
/** Pälsen är varm mot den blå snön, och lyser lite av sig själv så att hon syns på natten. */
const palsen = kallt('bjornpals', 'float tofs=n3(vQ*vec3(5.,2.2,5.));diffuseColor.rgb*=.93+.12*tofs;glod=diffuseColor.rgb*vec3(.36,.29,.19);');
const LJUS = '#fffaec', MITT = '#fbecca', MORK = '#e8cf9f', NOS = '#2d2632';

/** Kroppen från höften: den vita pälsen är ljusast på ryggen och varm under magen. */
const kroppen = () => {
  const k: Klot[] = [
    [[0, 0.1, 0.02], [0, 0.14, 1.32], 0.57, 0.54, 0.25], [[0.17, 0.12, -0.12], [0.17, 0.12, -0.12], 0.5, 0.5, 0.2], [[0.14, 0.3, 1.24], [0.14, 0.3, 1.24], 0.42, 0.42, 0.22], [[0, -0.06, 1.46], [0, 0.04, 1.7], 0.45, 0.42, 0.2],
    [[0, 0.24, 1.56], [0, 0.48, 2.12], 0.42, 0.3, 0.2], [[0, -0.16, 0.6], [0, -0.14, 1], 0.42, 0.42, 0.25], [[0, 0.2, -0.56], [0, 0.12, -0.74], 0.13, 0.1, 0.08],
    [[0.33, -0.06, -0.16], [0.36, -0.28, -0.12], 0.36, 0.27, 0.16], [[0.31, -0.02, 1.42], [0.34, -0.28, 1.46], 0.33, 0.25, 0.16],
  ];
  return kropp(k, 0.125, (_x, y, z) => (y < -0.36 ? MORK : y < -0.12 + 0.1 * Math.sin(z * 7) ? MITT : LJUS));
};
/** Huvudet från nacken, med nosen åt +z. Under nosen är gommen mörk, och den syns bara när hon gapar. */
const huvudet = () => {
  const k: Klot[] = [
    [[0, 0.05, 0.04], [0, 0.05, 0.2], 0.33, 0.3, 0.12], [[0, -0.02, 0.34], [0, -0.08, 0.64], 0.2, 0.15, 0.1], [[0.15, -0.05, 0.12], [0.13, -0.07, 0.26], 0.17, 0.13, 0.1], [[0.11, 0.2, 0.28], [0.11, 0.2, 0.28], 0.1, 0.1, 0.07],
  ];
  const g = kropp(k, 0.076, (_x, y, z) => (z > 0.6 && y > -0.06 ? MITT : y < -0.16 ? MITT : LJUS));
  const oron = [-1, 1].flatMap((s) => [rena(pa(boll(0.115, LJUS, 10), s * 0.25, 0.31, 0, [0, s * 0.35, -s * 0.4], [1, 1, 0.6])), rena(pa(boll(0.07, '#d9a78f', 8), s * 0.262, 0.31, 0.052, [0, s * 0.35, -s * 0.4], [1, 1, 0.45]), false)]);
  const ogon = [-1, 1].flatMap((s) => [rena(pa(boll(0.05, NOS, 9), s * 0.135, 0.1, 0.445, [0, s * 0.45, 0], [0.9, 1.15, 0.7]), false), rena(pa(boll(0.017, '#ffffff', 6), s * 0.128, 0.122, 0.482), false)]);
  const mun = [rena(pa(boll(0.13, '#7b2b3a', 9), 0, -0.195, 0.42, [0.12, 0, 0], [0.62, 0.2, 1.5]), false), ...[-1, 1].map((s) => rena(pa(boll(0.028, '#fffdf4', 7), s * 0.066, -0.195, 0.6, [0, 0, 0], [0.8, 1.5, 0.8]), false))];
  const nosen = [rena(pa(boll(0.088, NOS, 11), 0, -0.02, 0.78, [0.2, 0, 0], [1.25, 0.86, 0.8])), rena(pa(boll(0.02, '#8d8798', 6), -0.025, 0.028, 0.835, [0, 0, 0], [1.6, 0.8, 0.6]), false), rena(ror([[0, -0.07, 0.8], [0, -0.13, 0.785], [0, -0.17, 0.76]], 0.012, NOS, 5, 5), false)];
  return ihop([g, ...oron, ...ogon, ...mun, ...nosen]);
};
/** Underkäken från käkleden, med tungan i. */
const kaken = () => ihop([
  kropp([[[0, -0.03, 0.06], [0, -0.05, 0.38], 0.12, 0.085, 0.08]], 0.06, (_x, y) => (y > 0.03 ? '#7b2b3a' : MITT)),
  rena(pa(boll(0.075, '#ef8d92', 9), 0, 0.045, 0.26, [0.12, 0, 0], [0.85, 0.3, 2]), false),
]);
const laret = () => kropp([[[0, 0.02, 0], [0, -LAR, 0], 0.26, 0.185, 0.1]], 0.1, (_x, y) => (y < -0.4 ? MITT : LJUS));
const smalbenet = () => kropp([[[0, 0, 0], [0, -SMAL, 0], 0.19, 0.17, 0.08]], 0.095, (_x, y) => (y < -0.3 ? MITT : LJUS));
const tassen = () => ihop([kropp([[[0, 0.02, -0.02], [0, 0, 0.1], 0.165, 0.16, 0.1], [[0.08, -0.02, 0.17], [0.08, -0.02, 0.2], 0.09, 0.085, 0.05]], 0.076, (_x, y) => (y < -0.04 ? MORK : MITT)), ...[-0.11, -0.04, 0.04, 0.11].map((x) => rena(pa(piller(0.016, 0.035, '#4b4350'), x, -0.05, 0.3 - Math.abs(x) * 0.35, [1.25, 0, 0]), false))]);

/** Allt som går att röra. Vinklar i radianer: `upp` reser kroppen, `nick` sänker huvudet och `vrid` vänder det åt sidan. */
export interface Bjornstallning {
  x: number; y: number; z: number; vinkel: number; skala: number; huvud: number;
  /** Stegens fas i varv, hur mycket hon går (0–1) och hur mycket av det som är galopp (0–1). */
  fas: number; gar: number; galopp: number;
  upp: number; reser: number; sitter: number; sjunk: number;
  nick: number; vrid: number; gap: number; andas: number;
}
export const vila = (): Bjornstallning => ({ x: 0, y: 0, z: 0, vinkel: 0, skala: 1, huvud: 1, fas: 0, gar: 0, galopp: 0, upp: 0, reser: 0, sitter: 0, sjunk: 0, nick: 0, vrid: 0, gap: 0, andas: 0 });

/** Var en tass är i steget, räknat från sin plats: framåt och uppåt. `mark` är hur stor del av steget den står. */
function steget(fas: number, langd: number, mark: number, lyft: number): [fram: number, upp: number] {
  const f = ((fas % 1) + 1) % 1;
  if (f < mark) return [langd * (0.5 - f / mark), 0];
  const u = (f - mark) / (1 - mark);
  return [langd * (mjukt(u) - 0.5), Math.sin(u * P) * lyft];
}

/** Var nackskinnet är, räknat från platsen där hon står: hur långt fram och hur högt. Där håller den som bär ungen. */
export function nackskinnet(s: Bjornstallning): [fram: number, upp: number] {
  const u = s.upp + 1.12 * s.reser + 0.44 * s.sitter, c = Math.cos(u), n = Math.sin(u), y = 0.76, z = 1.9;
  return [(HOFT.z + 0.1 * s.reser + z * c - y * n) * s.skala, (HOFT.y - 0.5 * s.sitter - 0.04 * s.reser - s.sjunk + y * c + z * n) * s.skala];
}

export class Bjornflock {
  private kroppar: Narflock;
  private ben: Narflock;
  private m = Array.from({ length: 6 }, () => new M4());
  constructor(vy: Varldsvy, antal: number) {
    const del = (g: THREE.BufferGeometry, kant = 0.034) => ({ g, kant, material: palsen, linje: '#4a3550' });
    this.kroppar = new Narflock(vy, [del(kroppen()), del(huvudet(), 0.026), del(kaken(), 0.022)], antal);
    this.ben = new Narflock(vy, [del(laret()), del(smalbenet()), del(tassen(), 0.026)], antal * 4);
  }
  borja() {
    this.kroppar.borja();
    this.ben.borja();
  }
  klar() {
    this.kroppar.klar();
    this.ben.klar();
  }
  /** Ritar en björn. Svaret är var nosen är, för andedräkten. */
  lagg(s: Bjornstallning): THREE.Vector3 {
    const [rot, kr, hu, ka, a, b] = this.m, e = new THREE.Euler(), q = new THREE.Quaternion(), ett = new V3(1, 1, 1);
    rot.compose(new V3(s.x, s.y, s.z), q.setFromEuler(e.set(0, s.vinkel, 0)), new V3(s.skala, s.skala, s.skala));
    const gal = s.gar * s.galopp, ga = s.gar * (1 - s.galopp), v = s.fas * 2 * P;
    // Höften går upp när hon reser sig och ner när hon sätter sig. I steget gungar hon.
    const hy = HOFT.y - 0.5 * s.sitter - 0.04 * s.reser - s.sjunk + ga * 0.03 * Math.cos(v * 2) + gal * 0.13 * Math.sin(v - 0.6) + 0.012 * Math.sin(s.andas), hz = HOFT.z + 0.1 * s.reser;
    const upp = s.upp + 1.12 * s.reser + 0.44 * s.sitter + gal * 0.2 * Math.sin(v + 0.7), rull = ga * 0.05 * Math.sin(v) + s.reser * 0.05 * Math.sin(s.andas * 1.4);
    kr.compose(new V3(0, hy, hz), q.setFromEuler(e.set(-upp, 0, rull, 'YXZ')), ett).premultiply(rot);
    // Huvudet hålls vågrätt hur kroppen än lutar.
    hu.compose(new V3(...NACKE), q.setFromEuler(e.set(s.nick + upp * 0.86 - gal * 0.1, s.vrid, -s.vrid * 0.25, 'YXZ')), new V3(s.huvud, s.huvud, s.huvud)).premultiply(kr);
    ka.compose(new V3(0, -0.15, 0.2), q.setFromEuler(e.set(s.gap * 0.62, 0, 0)), ett).premultiply(hu);
    this.kroppar.lagg(s.z, kr, hu, ka);

    const c = Math.cos(upp), n = Math.sin(upp);
    for (const [fram, sida, forskjuten, forskjutenG] of [[0, -1, 0, 0], [1, -1, 0.25, 0.5], [0, 1, 0.5, 0.1], [1, 1, 0.75, 0.6]] as const) {
      const ut = (fram ? BOG.ut : HOFT.ut) * sida, led = fram ? new V3(ut, hy + BOG.y * c + BOG.z * n, hz + BOG.z * c - BOG.y * n) : new V3(ut, hy - 0.05, hz - 0.1);
      const [f1, u1] = steget(s.fas + forskjuten, 0.86 * ga, 0.64, 0.2 * ga), [f2, u2] = steget(s.fas + forskjutenG, 1.7 * gal, 0.36, 0.34 * gal);
      const tass = new V3(ut * (1 + 0.08 * (1 - s.gar)), TASS + 0.045 + u1 + u2, (fram ? HOFT.z + BOG.z + 0.02 : HOFT.z - 0.08) + f1 + f2);
      if (fram) {
        // På bakbenen hänger framtassarna framför bröstet och slår i luften.
        tass.lerp(new V3(ut * 1.05, led.y - 0.42 + 0.18 * Math.sin(s.andas * 5 + sida * 1.2), led.z + 0.62), mjukt(s.reser * 1.6));
        tass.lerp(new V3(ut * 0.82, TASS + 0.045, led.z + 0.1), s.sitter);
      } else tass.lerp(new V3(ut * 1.62, TASS + 0.045, hz + 0.72), s.sitter);
      // Knät: bakbenen böjs framåt och frambenen bakåt.
      const d = tass.clone().sub(led), l = klam(d.length(), 0.25, LAR + SMAL - 0.012), dir = d.normalize(), x = (l * l + LAR * LAR - SMAL * SMAL) / (2 * l), h = Math.sqrt(Math.max(0, LAR * LAR - x * x));
      const boj = new V3(fram ? 0 : 0.35 * sida * s.sitter, 0, fram ? -1 : 1).addScaledVector(dir, -(fram ? -dir.z : dir.z) - (fram ? 0 : 0.35 * sida * s.sitter * dir.x)).normalize();
      const kna = led.clone().addScaledVector(dir, x).addScaledVector(boj, h), fot = led.clone().addScaledVector(dir, l), ner = new V3(0, -1, 0);
      a.compose(led, q.setFromUnitVectors(ner, kna.clone().sub(led).normalize()), ett).premultiply(rot);
      b.compose(kna, q.setFromUnitVectors(ner, fot.clone().sub(kna).normalize()), ett).premultiply(rot);
      const lyft = klam((fot.y - TASS - 0.045) * 3), slapp = fram ? mjukt(s.reser * 1.6) * 0.9 : 0, t = new M4().compose(fot, q.setFromEuler(e.set(lyft * 0.6 * (1 - slapp) + slapp, sida * 0.08 + (fram ? 0 : sida * 0.35 * s.sitter), 0)), ett).premultiply(rot);
      this.ben.lagg(s.z, a, b, t);
    }
    return new V3(0, -0.12, 0.85).applyMatrix4(hu);
  }
}
