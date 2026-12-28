import * as THREE from 'three';
import type { Klot } from '../../karaktarer/typ';
import { boll, cyl, farga, pa, piller, ring, ror } from '../former';
import { klotfalt, mala, nat, ruta } from '../mjuk';
import { Slang } from '../slang';
import { blanda, klam, mot } from './del';
import type { G, V3 } from './form';
import type { Samling } from './samling';
import type { Snitt } from './snitt';

/**
 * Kung Katt: rund som ett bowlingklot, med små öron, stora ögonbryn och en mage som dallrar. Nosen är åt +z, och origo är på golvet mitt under honom.
 * Kroppen, huvudet, tassarna och ansiktet är stela delar i en `Samling`. Armarna och svansen är slangar som läggs om i varje bild.
 */
const { sin, cos, PI, exp, hypot, max, min } = Math;
export const PALS = '#8b98c2', RAND = '#5f6b9a', LJUS = '#fff3e3', ROSA = '#f49aa8', MORK = '#2c2440', IRIS = '#f7e88a';

/** Hur han sitter, står eller ligger. Allt räknas från hans egen mitt på golvet, eller på stolens sits. */
export interface Stallning {
  /** Kroppens mitt, hur den lutar framåt och åt sidan, och hur utsträckt den är. */
  kropp: V3; lut: number; roll: number; skala: V3;
  /** Huvudets mitt. */
  huvud: V3;
  /** Bakfötterna: var de är, och hur mycket trampdynorna vänds mot kameran. */
  fot: V3; fotlut: number;
  /** Framtassarna när de vilar. Den vänstra är spegelvänd. */
  tass: V3;
}
const VILA: Stallning = { kropp: [0, 2.75, 0.9], lut: 0, roll: 0, skala: [1, 1, 1], huvud: [0, 5.9, 4.4], fot: [2.5, 0.75, 4.7], fotlut: -1.2, tass: [3.5, 1.9, 6] };
export const STALLNING = {
  sitter: VILA,
  sover: { ...VILA, huvud: [0.25, 5.1, 4.6], tass: [3.1, 1.5, 5.8] },
  star: { kropp: [0, 3.45, -0.5], lut: 0, roll: 0, skala: [1, 1, 1], huvud: [0, 6.6, 2.7], fot: [2.9, 0.8, 2.6], fotlut: -0.35, tass: [1.9, 0.85, 4.2] },
  smyger: { kropp: [0, 3.2, -1.7], lut: 0.55, roll: 0, skala: [1, 0.94, 1], huvud: [0, 3.9, 3.2], fot: [2.8, 0.8, -3], fotlut: 0, tass: [2, 0.85, 3.8] },
  // Han hukar sig med hakan lågt och följer garnet med blicken.
  hukar: { kropp: [0, 2.8, -0.9], lut: 0.4, roll: 0, skala: [1.06, 0.86, 1.06], huvud: [0, 3.7, 2.9], fot: [3.1, 0.8, -2.3], fotlut: 0, tass: [2.1, 0.85, 4.3] },
  // Han vrålar: bröstet fram och tassarna högt. På golvet står han på bakbenen, och i stolen sitter han.
  vralar: { kropp: [0, 3.75, -0.7], lut: -0.12, roll: 0, skala: [1.03, 1.08, 1.03], huvud: [0, 7.1, 2.5], fot: [2.9, 0.8, 2.4], fotlut: -0.35, tass: [5.4, 7.6, 2.6] },
  vralsitter: { ...VILA, kropp: [0, 2.95, 0.8], skala: [1.02, 1.06, 1.02], huvud: [0, 6.4, 4.2], tass: [5.3, 6.9, 4.4] },
  siktar: { kropp: [0, 3.5, -1.9], lut: 0.75, roll: 0, skala: [1, 0.95, 1], huvud: [0, 2.95, 3.5], fot: [2.7, 0.8, -3.2], fotlut: 0, tass: [2.2, 0.85, 4.5] },
  sprang: { kropp: [0, 3, -0.6], lut: 0.9, roll: 0, skala: [0.92, 1.12, 0.92], huvud: [0, 4.6, 3.6], fot: [2.2, 1.6, -5.2], fotlut: 0.9, tass: [1.9, 3.4, 6.6] },
  snurrar: { ...VILA, tass: [6.2, 4.6, 2.4], fot: [3.4, 1.4, 5], roll: 0 },
  yr: { kropp: [0, 2.9, -1.6], lut: 0.35, roll: 0, skala: [1.08, 0.9, 1.08], huvud: [0, 2.6, 3.1], fot: [3.6, 0.8, -3.2], fotlut: 0, tass: [4.9, 0.75, 2.4] },
  // Medan han välter är han lika rund som annars. Först när han har landat blir magen platt som en studsmatta.
  valter: { kropp: [0, 3.05, 0.5], lut: -PI / 2, roll: 0, skala: [1.08, 1, 0.98], huvud: [0, 6.9, -5.9], fot: [2.9, 3.6, 5.2], fotlut: -1.45, tass: [5.4, 5.6, -2.6] },
  rygg: { kropp: [0, 2.4, 0.5], lut: -PI / 2, roll: 0, skala: [1.16, 1.02, 0.75], huvud: [0, 6.9, -5.9], fot: [2.9, 3.2, 5.2], fotlut: -1.45, tass: [5.4, 5.6, -2.6] },
} satisfies Record<string, Stallning>;
/** Vad ansiktet visar. Allt är 0–1, utom `arg` som går från −1, ledsen, till 1, arg. */
export interface Min { blund: number; arg: number; gap: number; glad: number; yr: number; pupill: number }

const kopia = (s: Stallning): Stallning => ({ ...s, kropp: [...s.kropp], skala: [...s.skala], huvud: [...s.huvud], fot: [...s.fot], tass: [...s.tass] });
const strimma = (v: number, takt: number, hur: number) => sin(v * takt) > hur;

/** Som djuren på gården, men med luft runt om. Så här stora klot buktar ut där de smälter ihop, och utan luften blir det ett hål i formen där. */
const kropp = (lista: Klot[], steg: number, farg: (x: number, y: number, z: number) => string): G => {
  const f = klotfalt(lista), [a, b] = ruta(lista, true), luft = steg * 2 + 0.5;
  return mala(nat((x, y, z) => f(Math.abs(x), y, z), [[a[0] - luft, a[1] - luft, a[2] - luft], [b[0] + luft, b[1] + luft, b[2] + luft]], steg), farg);
};
/** Kroppen: magen, bröstet och låren smälter ihop. Origo är mitt i den. */
const KROPPEN: Klot[] = [[[0.9, -0.75, 0.3], [0.9, -0.75, 0.3], 3.15, 3.15, 2], [[0, 1.5, 0], [0, 2.1, 0.5], 2.9, 2.35, 2], [[2.6, -1.9, 0.2], [2.7, -2.1, 1], 1.55, 1.4, 1.2]], PALSEN = klotfalt(KROPPEN);
/** Punkten på magens päls rakt framför (x, y), en aning utanför. */
function magpunkt(x: number, y: number): V3 {
  let z = 7;
  while (z > 0 && PALSEN(Math.abs(x), y, z) > 0) z -= 0.02;
  return [x, y, z + 0.02];
}
/** Magen är ljusast i mitten och varmare utåt, så att man ser hur rund den är. */
const MAGEN_ = Array.from({ length: 9 }, (_, i) => '#' + new THREE.Color(LJUS).lerp(new THREE.Color('#ecc4a2'), (i / 8) ** 1.6 * 0.7).getHexString());
function kroppen(): G {
  return kropp(KROPPEN, 0.27, (x, y, z) => {
    const bib = hypot(x * 0.8, (y + 0.3) * 0.62), kant = 2.05 + sin(Math.atan2(y, x) * 9) * 0.16;
    if (z > 1.2 && bib < kant) return MAGEN_[Math.round(8 * max(0, min(1, (bib - 0.9) / (kant - 0.95))))];
    return z < 1.9 && strimma(y + Math.abs(x) * 0.18 + z * 0.12, 2.9, 0.5) ? RAND : PALS;
  });
}
/** Tofsar av päls på magen, och en navel. */
function tofsarna(): G[] {
  const tofs = (x: number, y: number, s: number) => [-1, 1].map((q) => ror([magpunkt(x + q * 0.24 * s, y + 0.26 * s), magpunkt(x + q * 0.1 * s, y + 0.08 * s), magpunkt(x, y - 0.12 * s)], 0.035, '#cf9f86', 5, 4));
  return [...tofs(0.05, 1.75, 1), ...tofs(-0.42, 1.38, 0.9), ...tofs(0.5, 1.3, 0.95), ...tofs(-1.05, -1.75, 0.9), ...tofs(-0.62, -2.15, 1), ror([magpunkt(-0.17, -0.42), magpunkt(0, -0.52), magpunkt(0.17, -0.42)], 0.05, '#b57f72', 6, 4)];
}
function skallen(): G {
  const lista: Klot[] = [[[0.75, 0.25, 0], [0.75, 0.25, 0.1], 2.35, 2.35, 1.4], [[1.65, -0.85, 0.55], [1.65, -0.85, 0.7], 1.5, 1.45, 1], [[0.48, -0.8, 2.15], [0.5, -0.8, 2.3], 0.78, 0.74, 0.5], [[0, -1.6, 1.7], [0, -1.6, 1.8], 0.72, 0.7, 0.6]];
  return kropp(lista, 0.19, (x, y, z) => {
    const nos = hypot(x * 0.78, y + 0.95);
    if (z > 1.35 && nos < 1.28 + 0.25 * max(0, 1 - Math.abs(x) * 2.4)) return LJUS;
    // Ränderna i pannan, som ett M, och på kinderna.
    if (y > 1.35 && z > -1 && Math.abs((Math.abs(x) % 0.95) - 0.12) < 0.17 && Math.abs(x) < 1.6) return RAND;
    if (Math.abs(x) > 2.25 && strimma(y, 5.2, 0.35)) return RAND;
    return z < 0.4 && strimma(y - z * 0.4, 3.4, 0.55) ? RAND : PALS;
  });
}
const orat = (): G[] => [pa(farga(new THREE.ConeGeometry(0.86, 1.5, 16, 4), PALS), 0, 0.42, 0, [0, 0, 0], [1, 1, 0.5]), pa(boll(0.2, PALS, 10), 0, 1.02, 0), pa(farga(new THREE.ConeGeometry(0.56, 1.05, 14, 3), ROSA), 0, 0.32, 0.2, [0.08, 0, 0], [1, 1, 0.42])];
/** En tass: stor, vit och mjuk, med fyra tår och rosa trampdynor på undersidan. */
const tassen = (): G[] => [
  pa(boll(1.5, LJUS, 24), 0, 0, 0, [0, 0, 0], [1.02, 0.6, 1.1]),
  ...[-0.98, -0.34, 0.34, 0.98].map((x) => pa(boll(0.6, LJUS, 16), x, -0.08, 1.24 - Math.abs(x) * 0.36, [0, 0, 0], [0.86, 0.86, 1.1])),
  pa(boll(0.7, ROSA, 16), 0, -0.6, 0, [0, 0, 0], [1.15, 0.5, 0.95]), ...[-0.98, -0.34, 0.34, 0.98].map((x) => pa(boll(0.26, ROSA, 10), x, -0.52, 1.36 - Math.abs(x) * 0.36, [0, 0, 0], [1, 0.6, 1.1])),
  ...[-0.66, 0, 0.66].map((x) => pa(piller(0.045, 0.34, '#c9b6b8'), x, 0.34, 1.32 - Math.abs(x) * 0.36, [1.0, 0, 0])),
];
const spiral = (): G => ror(Array.from({ length: 40 }, (_, i): V3 => { const a = i * 0.42, r = 0.05 + i * 0.0135; return [cos(a) * r, sin(a) * r, 0]; }), 0.055, MORK, 80, 5);

const V = THREE.Vector3;
const ARM = 13, SVANS = 24;
export class Kattfigur {
  readonly g = new THREE.Group();
  readonly kropp = new THREE.Group();
  readonly huvud = new THREE.Group();
  /** Här sitter kronan. */
  readonly hjassa = new THREE.Group();
  /** Framtassarna är fria i världen. */
  readonly tassar: [THREE.Group, THREE.Group];
  private nu = kopia(VILA);
  private fotter;
  private oron;
  private ogon;
  private bryn;
  private gapet;
  private tungan;
  private min: Min = { blund: 1, arg: 0, gap: 0, glad: 0, yr: 0, pupill: 0.5 };
  private armar;
  private svans;
  private punkter = [0, 1].map(() => Array.from({ length: ARM }, () => new V()));
  private svansp = Array.from({ length: SVANS }, () => new V());
  private hn = 0;
  private hg = 0;
  /** Magens dallring: utslag och fart. */
  private dall = 0;
  private dallfart = 0;
  private forst = true;
  constructor(S: Samling, rot: THREE.Object3D) {
    const { g, kropp: K, huvud: H, hjassa } = this, led = (del: G | G[], p: V3, i: THREE.Object3D, kant?: number) => { const q = S.sak(del, kant); q.position.set(...p); i.add(q); return q; };
    K.rotation.order = H.rotation.order = 'YXZ';
    K.add(S.sak(kroppen()), S.sak(tofsarna(), 0.001));
    g.add(K, H);
    H.add(S.sak(skallen()));
    this.oron = [-1, 1].map((s) => { const q = led(orat(), [s * 1.75, 2.05, -0.25], H); q.rotation.z = -s * 0.42; return q; });
    // Nosen, munnen, morrhåren och de rosa kinderna.
    led([pa(boll(0.3, '#ee7f93', 16), 0, -0.4, 3.06, [0.3, 0, 0], [1.3, 0.85, 0.7]), pa(ror([[-0.78, -1.02, 2.88], [-0.4, -1.22, 3.05], [0, -0.9, 3.08], [0.4, -1.22, 3.05], [0.78, -1.02, 2.88]], 0.06, MORK, 18, 6), 0, 0, 0), pa(piller(0.055, 0.22, MORK), 0, -0.72, 3.1)], [0, 0, 0], H, 0);
    led([-1, 1].flatMap((s) => [-0.3, 0, 0.3].map((v) => pa(piller(0.028, 2.1, '#fffaf0'), s * 2.05, -0.95 + v * 0.9, 2.2, [0, s * -0.55, PI / 2 + s * v * 0.55]))), [0, 0, 0], H, 0.018);
    led([-1, 1].map((s) => pa(boll(0.5, '#f7b3b0', 14), s * 1.95, -0.75, 1.95, [0, s * 0.7, 0], [1, 0.7, 0.28])), [0, 0, 0], H, 0);
    this.gapet = led([pa(boll(0.62, '#7c2540', 18), 0, 0, 0, [0, 0, 0], [1.05, 1, 0.55]), ...[-1, 1].map((s) => pa(farga(new THREE.ConeGeometry(0.1, 0.26, 7), '#ffffff'), s * 0.32, 0.42, 0.3, [PI, 0, 0]))], [0, -1.42, 2.62], H, 0.04);
    this.tungan = led(boll(0.36, '#f58ba0', 14), [0, -1.66, 2.82], H, 0);
    this.ogon = [-1, 1].map((s) => {
      const o = new THREE.Group();
      o.position.set(s * 1.13, 0.42, 2.12);
      o.rotation.set(-0.06, s * 0.36, 0);
      o.scale.set(1, 1.08, 0.62);
      H.add(o);
      return {
        s, o, vit: led(boll(0.72, IRIS, 20), [0, 0, 0], o, 0.05), pupill: led([boll(0.42, MORK, 16), pa(boll(0.13, '#ffffff', 10), 0.15, 0.2, 0.36)], [0, 0, 0.42], o, 0),
        lock: led(farga(new THREE.SphereGeometry(0.8, 20, 9, 0, PI * 2, 0, PI / 2), RAND), [0, 0, 0], o, 0.035),
        glad: led(ror([[-0.55, -0.14, 0.62], [-0.3, 0.26, 0.72], [0, 0.38, 0.76], [0.3, 0.26, 0.72], [0.55, -0.14, 0.62]], 0.1, MORK, 18, 6), [0, 0, 0.12], o, 0), spiral: led(spiral(), [0, 0, 0.74], o, 0),
      };
    });
    this.bryn = [-1, 1].map((s) => led(pa(piller(0.2, 0.95, '#48507c'), 0, 0, 0, [0, 0, PI / 2]), [s * 1.16, 1.5, 2.22], H, 0.04));
    hjassa.position.set(0, 2.08, 0.5);
    H.add(hjassa);
    this.fotter = [-1, 1].map((s) => { const f = new THREE.Group(); f.add(S.sak([...tassen(), pa(boll(1.1, PALS, 16), 0, 0.2, -0.95, [0, 0, 0], [1, 0.85, 1.1])])); g.add(f); return { s, f }; });
    this.tassar = [0, 1].map(() => { const t = new THREE.Group(); t.rotation.order = 'YXZ'; t.add(S.sak(tassen())); rot.add(t); return t; }) as [THREE.Group, THREE.Group];
    const p = new THREE.Color(PALS), r = new THREE.Color(RAND), l = new THREE.Color(LJUS);
    this.armar = [0, 1].map(() => new Slang(ARM, 14, (i) => (i > ARM - 4 ? l : i % 3 === 1 ? r : p), 0.06));
    this.svans = new Slang(SVANS, 10, (i) => (i > SVANS - 5 ? l : i % 4 > 1 ? r : p), 0.055);
    rot.add(g, ...this.armar.map((a) => a.g), this.svans.g);
  }
  /** Hundarna syns genom honom i ett titthål när de är bakom honom. */
  genom(q: Snitt) { for (const s of [...this.armar, this.svans]) s.g.children.forEach((m, i) => ((m as THREE.Mesh).material = i ? q.kontur(0.06) : q.material)); }
  /** Är han mellan kameran och punkten? Han räknas som några klot: magen, huvudet, kronan, tassarna och armarna. */
  skymmer(p: THREE.Vector3, kam: THREE.Vector3): boolean {
    const langd = g0.subVectors(p, kam).length();
    g0.divideScalar(langd);
    const i_vagen = (m: THREE.Vector3, r: number) => { const t = a0.subVectors(m, kam).dot(g0), d2 = a0.lengthSq() - t * t; return d2 < r * r && t - Math.sqrt(r * r - d2) < langd - 0.5; };
    if (i_vagen(this.kropp.getWorldPosition(b0), 3.9) || i_vagen(this.huvud.getWorldPosition(b0), 3.3) || i_vagen(this.hjassa.getWorldPosition(b0).setY(b0.y + 1), 2.7)) return true;
    return this.tassar.some((t, i) => i_vagen(t.position, 1.9) || [4, 6, 8].some((n) => i_vagen(this.punkter[i][n], 1.4)));
  }
  get slangar() { return [...this.armar, this.svans].map((s) => s.g); }
  set synlig(v: boolean) { this.g.visible = this.svans.g.visible = v; this.tassar.forEach((t) => (t.visible = v)); this.armar.forEach((a) => (a.g.visible = v)); }
  private hgf = 0;
  private hnf = 0;
  private mal: Stallning | null = null;
  private bytt = 0;
  /** Varje ny ställning börjar mjukt, annars far fötterna flera meter i den första bilden. */
  private tagit(s: Stallning, dt: number) {
    if (s !== this.mal) (this.mal = s), (this.bytt = 0);
    this.bytt += dt;
    const f = min(1, this.bytt / 0.16);
    return 0.12 + 0.88 * f * f;
  }
  /** En knuff i magen, så att den dallrar. */
  dallra(hur: number) { this.dallfart += hur; }

  /** Kroppen och huvudet. `fart` är hur snabbt han byter ställning, och `andas` hur mycket magen höjs när han ligger på rygg. */
  stall(s: Stallning, dt: number, fart: number, o: { titta: V3 | null; nick?: number; skak?: number; luta?: number; gunga?: number; vicka?: number; hojd?: number }) {
    const { nu, kropp: K, huvud: H } = this, m = this.forst ? 1 : min(1, dt * fart) * this.tagit(s, dt), ny = <T extends number[]>(a: T, b: T) => { for (let i = 0; i < a.length; i++) a[i] += (b[i] - a[i]) * m; };
    ny(nu.kropp, s.kropp), ny(nu.skala, s.skala), ny(nu.huvud, s.huvud), ny(nu.fot, s.fot), ny(nu.tass, s.tass);
    nu.lut += (s.lut - nu.lut) * m;
    nu.roll += (s.roll - nu.roll) * m;
    nu.fotlut += (s.fotlut - nu.fotlut) * m;
    // Magen fjädrar tillbaka av sig själv.
    this.dallfart += (-this.dall * 190 - this.dallfart * 5.5) * min(dt, 0.03);
    this.dall += this.dallfart * min(dt, 0.03);
    const d = klam(this.dall, -0.16, 0.16), pa_ = nu.lut < -1, [x, y, z] = nu.kropp;
    K.position.set(x + (o.vicka ?? 0), y, z);
    K.rotation.set(nu.lut, (o.vicka ?? 0) * 0.16, nu.roll + (o.gunga ?? 0));
    // På rygg är det framsidan som är uppåt, och ryggen ligger kvar mot golvet.
    const h = o.hojd ?? 0, tjock = nu.skala[2] * (1 + (pa_ ? h : 0));
    K.scale.set(nu.skala[0] * (1 + d * 0.5), nu.skala[1] * (1 - d * (pa_ ? 0.3 : 0.8)), tjock * (1 + d * (pa_ ? -0.8 : 0.5)));
    if (pa_) K.position.y = y * (K.scale.z / nu.skala[2]);
    const [hx, hy, hz] = nu.huvud;
    let gir = 0, nick = 0;
    if (o.titta) {
      g0.set(...o.titta);
      this.g.worldToLocal(g0);
      const dx = g0.x - hx, dy = g0.y - hy, dz = g0.z - hz;
      gir = klam(Math.atan2(dx, max(0.5, dz)), -1, 1);
      nick = klam(Math.atan2(-dy, hypot(dx, dz)), -0.7, 0.85) * 0.75;
    }
    // Huvudet tar fart och bromsar som en fjäder, i stället för att rycka till när han får syn på något nytt.
    const f = min(dt, 0.03);
    this.hgf += ((gir - this.hg) * 144 - this.hgf * 24) * f;
    this.hnf += ((nick + (o.nick ?? 0) - this.hn) * 144 - this.hnf * 24) * f;
    this.hg += this.hgf * f;
    this.hn += this.hnf * f;
    H.position.set(hx + (o.gunga ?? 0) * -2.2, hy - d * 1.6 + (pa_ ? h * 1.2 : 0), hz);
    H.rotation.set(this.hn, this.hg + (o.skak ?? 0), (o.luta ?? 0) + (o.gunga ?? 0) * 0.6);
    for (const { s: sida, f } of this.fotter) { f.position.set(sida * nu.fot[0], nu.fot[1] + (pa_ ? h * 0.8 : 0), nu.fot[2]); f.rotation.set(nu.fotlut, sida * 0.22, 0); }
    this.forst = false;
  }
  /** Var en framtass vilar just nu, i världen. */
  vilar(i: 0 | 1, ut: THREE.Vector3) { return this.g.localToWorld(ut.set((i ? 1 : -1) * this.nu.tass[0], this.nu.tass[1], this.nu.tass[2])); }
  /** En punkt strax utanför pälsen, i världen: `y` längs ryggraden och vinkeln `v` runt om, där noll är mitt på magen. Kalla `ordna()` först. */
  paPalsen(y: number, v: number, utanfor: number, ut: THREE.Vector3) {
    const x = sin(v), z = cos(v);
    let r = 0, till = 7;
    for (let i = 0; i < 11; i++) { const m = (r + till) / 2; if (PALSEN(Math.abs(x * m), y, z * m) < 0) r = m; else till = m; }
    return this.kropp.localToWorld(ut.set(x * (r + utanfor), y, z * (r + utanfor)));
  }
  ordna() { this.g.updateWorldMatrix(true, true); }
  /** Ansiktet glider mellan minerna. */
  visa(m: Min, t: number, dt: number, blick: { x: number; y: number }) {
    const q = this.min;
    for (const k of Object.keys(m) as (keyof Min)[]) q[k] = mot(q[k], m[k], k === 'gap' ? 16 : 11, dt);
    const blink = sin(t * 0.83 + 1) > 0.992 && q.glad < 0.3 && q.yr < 0.3 ? 1 : 0, stangd = max(blink, q.blund, min(0.6, q.arg) * 0.34 + 0.1), gladt = q.glad > 0.5, yr = q.yr > 0.5;
    for (const { s, vit, pupill, lock, glad, spiral: sp } of this.ogon) {
      vit.visible = !gladt;
      lock.visible = !gladt && !yr;
      pupill.visible = !gladt && !yr;
      glad.visible = gladt;
      sp.visible = yr && !gladt;
      lock.rotation.x = blanda(-0.72, 1.5, klam(stangd));
      lock.rotation.z = s * 0.26 * q.arg;
      const p = 0.42 + 0.62 * q.pupill;
      pupill.scale.set(p, 1.12, 0.7);
      pupill.position.set(klam(blick.x, -1, 1) * 0.24, klam(blick.y, -1, 1) * 0.22, 0.44);
      sp.rotation.z = -t * 5 * s;
    }
    this.bryn.forEach((b, i) => { const s = i ? 1 : -1; b.rotation.z = s * (0.42 * q.arg - 0.3 * q.glad); b.position.set(s * (1.16 - 0.1 * q.arg), 1.5 - 0.2 * q.arg + 0.3 * q.glad - 0.15 * q.blund, 2.24); });
    this.oron.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.z = -s * (0.42 + 0.5 * max(0, q.arg) + 0.35 * q.yr + (sin(t * 1.7 + i * 2) > 0.97 ? 0.2 : 0)); });
    this.gapet.scale.set(0.75 + 0.3 * q.gap, max(0.02, q.gap), max(0.1, 0.5 + 0.5 * q.gap));
    // Vrålar han är gapet större än ett, och då växer det neråt.
    this.gapet.position.y = -1.42 - 0.34 * max(0, q.gap - 1);
    this.gapet.visible = q.gap > 0.04;
    this.tungan.visible = q.gap > 0.25;
    this.tungan.scale.set(0.95, 0.45 * q.gap, 0.8);
    this.tungan.position.y = -1.42 - 0.36 * q.gap;
  }
  /** Armarna går från bröstet till tassarna. Kallas sist, när tassarna står rätt. */
  lederna(svans: V3[], tjock = 0.42) {
    this.g.updateWorldMatrix(true, true);
    for (const i of [0, 1] as const) {
      const s = i ? 1 : -1, tass = this.tassar[i], p = this.punkter[i];
      this.kropp.localToWorld(a0.set(s * 2.35, 1.5, 1.15));
      b0.set(0, 0.12, -0.75).applyEuler(tass.rotation).add(tass.position);
      const l = a0.distanceTo(b0), hang = min(0.9, 0.35 + l * 0.02);
      // Sträcker han sig långt är armen nästan rak. Är tassen nära böjs armbågen utåt.
      const ut = max(0, 5.5 - l) * 0.34;
      m0.addVectors(a0, b0).multiplyScalar(0.5);
      m0.x += s * ut * cos(this.g.rotation.y);
      m0.z -= s * ut * sin(this.g.rotation.y);
      m0.y -= hang;
      p.forEach((q, n) => { const f = n / (ARM - 1), g = 1 - f; q.set(0, 0, 0).addScaledVector(a0, g * g).addScaledVector(m0, 2 * g * f).addScaledVector(b0, f * f); });
      // Den sista ringen är smal och ligger inne i tassen. Annars sticker ärmens kant upp ovanför den när armen ligger längs golvet.
      this.armar[i].satt(p, (n) => (n ? (n === ARM - 1 ? 0.5 : 1.42 - 0.5 * (n / (ARM - 1)) ** 0.8) : 0.03));
    }
    const kurva = new THREE.CatmullRomCurve3(svans.map((q) => new V(...q)));
    this.svansp.forEach((q, n) => kurva.getPoint(n / (SVANS - 1), q));
    this.svans.satt(this.svansp, (n) => tjock * (n === SVANS - 1 ? 0.03 : n === SVANS - 2 ? 0.8 : 1 + 0.25 * sin((n / SVANS) * PI)));
  }
}
const g0 = new V(), a0 = new V(), b0 = new V(), m0 = new V();
/** En liten stjärna som snurrar runt huvudet på den som är yr. */
export const stjarna = (r: number, f: string): G => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * PI * 2 + PI / 2, q = i % 2 ? r * 0.46 : r; s[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); }
  return farga(new THREE.ExtrudeGeometry(s, { depth: r * 0.28, bevelEnabled: false }).translate(0, 0, -r * 0.14), f);
};
/** Kronan, med radien 1 och origo mitt i ringen: guld, röd sammet, fem uddar och en sten i varje. */
export function kronan(): G[] {
  const GULD = '#ffc933', delar: G[] = [pa(cyl(1.02, 0.98, 0.42, GULD, 30), 0, 0.2, 0), pa(ring(1.03, 0.075, '#ffe28a', PI * 2, [8, 36]), 0, 0.02, 0, [PI / 2, 0, 0]), pa(ring(1.05, 0.06, '#ffe28a', PI * 2, [8, 36]), 0, 0.42, 0, [PI / 2, 0, 0]), pa(boll(0.93, '#c8324c', 24), 0, 0.42, 0, [0, 0, 0], [1, 0.72, 1])];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2, x = sin(a), z = cos(a);
    delar.push(pa(farga(new THREE.ConeGeometry(0.4, 0.92, 4, 1), GULD), x * 1.0, 0.82, z * 1.0, [0, a + PI / 4, 0]), pa(boll(0.13, '#ffe28a', 12), x * 1.02, 1.34, z * 1.02), pa(boll(0.13, ['#3aa76d', '#e2574f'][i % 2], 12), x * 1.04, 0.2, z * 1.04, [0, a, 0], [1, 1, 0.5]));
  }
  return delar;
}
/** Ett spänne på kronans kant: en ram av guld i hundens färg med en tunga över. */
export const spannet = (f: string): G[] => [pa(ring(0.26, 0.085, f, PI * 2, [8, 20]), 0, 0, 0.02), pa(piller(0.06, 0.4, '#fff6e2'), 0.03, 0, 0.1, [0, 0, 0.2]), pa(boll(0.1, '#fff6e2', 10), 0, -0.2, 0.08)];
/** Dämpad gungning, för sådant som just har stannat. */
export const gung = (sedan: number, takt: number, ut: number) => (sedan < 0 ? 0 : exp(-sedan * ut) * sin(sedan * takt));
