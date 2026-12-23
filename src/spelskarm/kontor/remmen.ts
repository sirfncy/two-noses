import * as THREE from 'three';
import type { Karaktar } from '../../karaktarer';
import { akning, blanda, mjuk, type Nyckel, type P3 } from '../kameravag';
import { klotfalt } from '../mjuk';
import { Slang } from '../slang';
import type { passerkort } from './entre';
import { IN } from './krympningen';

/**
 * Mattes passerkort byter hals. I kramen hänger det runt Echos hals, mellan honom och henne. När han hoppar ner håller hon kvar remmen, så att han backar ut ur öglan.
 * Hon tittar på kortet, lyfter öglan så vid att den går utanför håret och framför nosen hela vägen, och låter den falla ner runt halsen. Den går aldrig genom något ansikte.
 */
const V = THREE.Vector3, P = Math.PI, { sin, cos, abs, max, asin } = Math;
/** När hon har hittat remmen, håller upp den framför sig, när den är högst över håret, när händerna släpper och när kortet hänger stilla. */
export const REM = { tar: 10.86, haller: 11.62, over: 12.03, slapp: 12.3, klar: 12.6 } as const;
/**
 * Öglan har två halvor som hänger i händerna: den främre med kortet och den bakre som svänger över. Allt räknas från hennes höft, i rummets mått.
 * Tiden, mitten i sidled, handen (hur långt ut, upp och fram), sedan upp och fram för kortets halva och för den bakre.
 * Först ligger den runt Echos hals. Den går ut bakom hans huvud, över öronen och följer honom i sidled tills han är ute.
 */
const OGLAN: readonly (readonly [t: number, sid: number, ut: number, upp: number, fram: number, kortUpp: number, kortFram: number, bakUpp: number, bakFram: number])[] = [
  [REM.tar, 0, 0.24, 0.51, 0.58, 0.54, 0.32, 0.4, 0.84],
  [10.98, 0, 0.5, 0.66, 0.74, 0.52, 0.31, 0.62, 1.22],
  [11.1, 0, 0.54, 0.92, 0.74, 0.5, 0.31, 1.36, 1.08],
  [11.2, 0.1, 0.54, 0.96, 0.74, 0.5, 0.32, 1.38, 1.08],
  [11.3, 0.32, 0.54, 0.98, 0.74, 0.5, 0.37, 1.42, 1.1],
  [11.38, 0.26, 0.52, 0.96, 0.7, 0.48, 0.46, 1.42, 1.06],
  [11.46, 0.15, 0.47, 0.88, 0.64, 0.47, 0.54, 1.3, 0.98],
  [11.54, 0.05, 0.42, 0.8, 0.62, 0.46, 0.57, 1, 0.92],
  [REM.haller, 0, 0.42, 0.78, 0.62, 0.45, 0.57, 0.8, 0.92],
  [11.76, 0, 0.44, 0.82, 0.62, 0.48, 0.58, 0.92, 0.92],
  [11.9, 0, 0.55, 1.2, 0.42, 0.68, 0.62, 1.7, 0.66],
  [REM.over, 0, 0.6, 1.34, 0.12, 0.79, 0.6, 1.86, -0.1],
  [12.16, 0, 0.6, 1.2, 0.04, 0.73, 0.58, 1.5, -0.6],
  [REM.slapp, 0, 0.55, 0.98, 0.06, 0.6, 0.54, 1.08, -0.62],
  [12.46, 0, 0.34, 0.79, 0.11, 0.47, 0.42, 0.89, -0.26],
  [REM.klar, 0, 0.23, 0.73, 0.13, 0.47, 0.39, 0.85, -0.15],
];
const HAND = OGLAN.map(([t, , a, y, z]): Nyckel => [t, [a, y, z], [0, 0, 0]]), HALVOR = OGLAN.map(([t, x, , , , y0, z0, y1, z1]): Nyckel => [t, [x, y0, z0], [x, y1, z1]]);
/** Var hennes hand håller i remmen, räknat från höften. */
export const remhand = (i: 0 | 1, t: number): [number, number, number] => { const [a, y, z] = akning(HAND, t)[0]; return [akning(HALVOR, t)[0][0] + (i ? a : -a), y, z]; };

/** Punkterna längs öglan: från nacken, via hennes vänstra hand, till kortet och tillbaka via den högra. En fjärdedel av varvet mellan var och en. */
const N = 45, varvet = Array.from({ length: N }, (_, i) => { const v = (i / (N - 1)) * 2 * P; return [sin(v), cos(v)] as const; });
/** Så mycket kortets tyngd drar ut den främre halvan till en spets. */
const SPETS = 0.65;
/** Öglan runt matte, eller på väg dit. */
const runtMatte = (t: number, ut: THREE.Vector3[]) => {
  const [[a, y, z]] = akning(HAND, t), [kort, bak] = akning(HALVOR, t);
  varvet.forEach(([s, c], i) => {
    const h: P3 = c < 0 ? kort : bak, f = abs(c), rak = c < 0 ? (asin(f) * 2) / P : f, spets = c < 0 ? SPETS : 0, sida = blanda(abs(s), 1 - rak, spets) * (s < 0 ? -1 : 1);
    ut[i].set(h[0] + a * sida, y + (h[1] - y) * blanda(f, rak, spets), z + (h[2] - z) * f);
  });
  return ut;
};
/** Öglan runt hundens hals: mot pälsen, strax under halsbandet och lite längre ner på bringan. Räknat i hundens `kropp`. */
function runtHunden(k: Karaktar) {
  const { y, z, lutning } = k.figur.halsband, falt = klotfalt(k.figur.kropp), axel = new V(0, cos(lutning), sin(lutning)), fram = new V(0, -axel.z, axel.y);
  return varvet.map(([s, c]) => {
    const ut = new V(-s, 0, 0).addScaledVector(fram, -c), mitt = new V(0, y, z).addScaledVector(axel, -0.12 - 0.16 * max(0, -c) ** 2), p = new V();
    for (let r = 0.1; r < 0.8; r += 0.006) if (falt(abs(p.copy(mitt).addScaledVector(ut, r).x), p.y, p.z) > 0.03) break;
    return p.setY(p.y - k.figur.framben[0][0][1]);
  });
}

export class Remmen {
  private slang: Slang;
  private hunden: THREE.Vector3[];
  /** Öglans mitt i varje punkt, i världens mått. */
  readonly punkter = varvet.map(() => new V());
  private henne = varvet.map(() => new V());
  constructor(k: Karaktar) {
    const bla = new THREE.Color('#2f6fb0');
    this.slang = new Slang(N, 7, () => bla, 0.02);
    this.hunden = runtHunden(k);
    this.g.visible = false;
  }
  get g() { return this.slang.g; }

  /** `kropp` är hundens och `over` mattes överkropp. Fram till kramen sitter kortet på hunden som i resten av kapitlet. */
  rita(t: number, { kort, rem }: NonNullable<typeof passerkort.nu>, kropp: THREE.Object3D, over: THREE.Object3D) {
    const i = mjuk(t, IN.famn[0] - 0.24, IN.famn[0] + 0.04), f = mjuk(t, REM.tar - 0.1, REM.tar + 0.02), p = new V(), v = new THREE.Quaternion(), s = new V();
    this.g.visible = i > 0;
    rem.visible = !this.g.visible;
    if (i <= 0) return;
    for (const o of [kropp, over, rem]) o.updateWorldMatrix(true, false);
    runtMatte(t, this.henne);
    this.punkter.forEach((q, n) => {
      const [x, y] = varvet[n];
      q.set(-0.3 * x, -0.3 * y, 0).applyMatrix4(rem.matrixWorld).lerp(p.copy(this.hunden[n]).applyMatrix4(kropp.matrixWorld), i).lerp(p.copy(this.henne[n]).applyMatrix4(over.matrixWorld), f);
    });
    this.slang.satt(this.punkter, () => blanda(0.032, 0.022, f));
    // Kortet hänger i den främre halvan och gungar lite när hon lyfter det.
    const [[x, y, z]] = akning(HALVOR, t), gung = mjuk(t, REM.tar + 0.1, REM.haller) * (1 - mjuk(t, REM.klar, REM.klar + 0.7)), ta = t - REM.over;
    new THREE.Matrix4().compose(new V(x + 0.01, y - 0.11, z + 0.03), v.setFromEuler(new THREE.Euler(-0.16 + 0.16 * gung * sin(ta * 9), 0, 0.03 + 0.14 * gung * sin(ta * 10 + 1))), s.setScalar(0.36)).premultiply(over.matrixWorld).decompose(p, v, s);
    kort.position.lerp(p, i);
    kort.quaternion.slerp(v, i);
    kort.scale.lerp(s, i);
  }
}
