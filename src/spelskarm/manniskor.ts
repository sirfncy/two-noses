import * as THREE from 'three';
import type { Klot } from '../karaktarer/typ';
import { boll, cyl, farga, ihop, lada, pa, piller, ring, sak, slump, svarv } from './former';
import { klotfalt, mala, nat, ruta, yttersta, type Falt } from './mjuk';

/** Husse, matte och barnet. Samma mjuka former som hundarna, med huvud, överkropp, armar och ben som egna delar. */
export interface Person {
  g: THREE.Group;
  /** Böjer sig från höften. Armar och huvud följer med. */
  over: THREE.Group;
  huvud: THREE.Group;
  /** Höger och vänster arm. */
  armar: THREE.Group[];
  /** Underarmarna böjs i armbågen och sitter fast i armarna. */
  underarmar: THREE.Group[];
  ben: THREE.Group[];
  /** Vaderna, för den som har synliga knän. */
  vader: THREE.Group[];
  kjol: THREE.Group | null;
  ogon: THREE.Group;
  /** Den öppna munnen, som syns när personen pratar. */
  mun: THREE.Group;
}
type G = THREE.BufferGeometry;
type Farg = (x: number, y: number, z: number) => string;
const P = Math.PI, HUD = '#f2c6a5', KIND = '#eda58c', MUN = '#8a3f35', GULD = '#e8b93c';

/** En form som är lite plattare framifrån och bakåt, som en människa. */
const platt = (klot: Klot[]): Falt => {
  const f = klotfalt(klot);
  return (x, y, z) => f(Math.abs(x), y, z * 1.2) / 1.1;
};
const form = (klot: Klot[], farg: Farg, flat = true, s = 0.036) => {
  const f = klotfalt(klot);
  return mala(nat(flat ? platt(klot) : (x, y, z) => f(Math.abs(x), y, z), ruta(klot, true), s), farg);
};
/** En arm eller ett ben som hänger rakt ner från sitt fäste. */
const lem = (klot: Klot[], farg: Farg) => mala(nat(klotfalt(klot), ruta(klot, false), 0.032), farg);
const grupp = (x: number, y: number, z: number, ...delar: THREE.Object3D[]) => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(...delar);
  return g;
};
/** Skuggor från hår, näsa och hus blir lätt skägg och smuts i ett ansikte. Människorna får bara den egna formens ljus. */
const utanSkugga = (g: THREE.Group) => {
  g.traverse((o) => (o.receiveShadow = false));
  return g;
};
/** En arm i två delar. Skarven ligger vid ärmens slut, i armbågen. */
function arm([over, ...under]: Klot[], farg: Farg, underfarg: Farg, kant: number, x: number, y: number) {
  const [ex, ey, ez] = under[0][0], underarm = grupp(ex, ey, ez, sak(lem(under, underfarg).translate(-ex, -ey, -ez), kant));
  return { arm: grupp(x, y, 0, sak(lem([over], farg), kant), underarm), underarm, e: [ex, ey, ez] as const };
}
/** Ögon, näsa, kinder och ett leende, på plats i ansiktet. Ögonen är en egen del, så att de kan blinka. */
function ansikte(y: number, z: number, isar: number, fransar: boolean, bryn: string, nacke: number, skratt = false) {
  const g: G[] = [], o: G[] = [];
  for (const s of [-1, 1]) {
    o.push(pa(boll(0.055, '#17151a', 14), s * isar, y, z, [0, 0, 0], [1, 1.3, 0.6]), pa(boll(0.018, '#ffffff', 8), s * isar + 0.018, y + 0.03, z + 0.034));
    g.push(pa(piller(0.018, 0.1, bryn), s * isar, y + 0.13, z - 0.01, [0, 0, P / 2 - s * 0.05]));
    g.push(pa(boll(0.07, KIND, 12), s * (isar + 0.09), y - 0.13, z - 0.045, [0, s * 0.5, 0], [1, 0.7, 0.35]));
    if (fransar) for (const k of [0, 1]) o.push(pa(piller(0.009, 0.045, '#17151a'), s * (isar + 0.045 + k * 0.012), y + 0.055 - k * 0.03, z + 0.005, [0, 0, -s * (0.7 + k * 0.4)]));
  }
  // Barnet skrattar hela tiden och har därför inget stängt leende.
  if (!skratt) g.push(pa(ring(0.11, 0.019, MUN, 2.2), 0, y - 0.15, z + 0.015, [-0.25, 0, P + 0.47]));
  // En öppen, glad mun: platt upptill och rund nertill. Den täcker leendet när den är öppen.
  const oppen = (r: number, f: string, dy: number, dz: number) => {
    const b = boll(r, f, 20), a = b.attributes.position;
    for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) a.setY(i, a.getY(i) * 0.12);
    b.computeVertexNormals();
    return pa(b, 0, dy, dz, [0, 0, 0], [1, 1, 0.42]);
  };
  const mun = grupp(0, y - (skratt ? 0.175 : 0.195) - nacke, z - (skratt ? 0.012 : 0.02), sak(ihop([
    oppen(skratt ? 0.103 : 0.112, skratt ? '#d8706a' : MUN, 0.006, 0), oppen(0.094, '#6b2226', -0.006, 0.011), pa(boll(0.05, '#ee8f8f', 12), 0, -0.068, 0.022, [0, 0, 0], [1.05, 0.5, 0.5]),
    ...(skratt ? [pa(piller(0.013, 0.085, '#fffaf2'), 0, -0.017, 0.046, [0, 0, P / 2], [1, 1, 0.7])] : []),
  ]), 0));
  mun.visible = false;
  return { ansiktet: sak(ihop(g).translate(0, -nacke, 0), 0), ogon: grupp(0, y - nacke, 0, sak(ihop(o).translate(0, -y, 0), 0)), mun };
}

export function husse(): Person {
  const TYG = '#f3ead6', BYXA = '#d8c69e', HAR = '#3b281d', STUBB = '#c99a78', KEPS = '#efe3ca', H = 1.28;
  const bal: Klot[] = [
    [[0, 1.55, 0], [0, 2.25, 0], 0.45, 0.45, 0.2],
    [[0, 2.42, 0], [0.4, 2.4, 0], 0.24, 0.2, 0.2],
    [[0, 2.5, 0], [0, 2.95, 0.03], 0.18, 0.17, 0.1],
    [[0.16, 1.28, 0], [0.18, 1.15, 0], 0.27, 0.24, 0.12],
  ];
  const f = platt(bal), fram = (x: number, y: number) => yttersta(f, 0, y, x).p.z;
  const kropp = form(bal, (x, y, z) => (y > 2.6 || (z > 0 && y > 2.36 && Math.abs(x) < (y - 2.34) * 0.75) ? HUD : y < 1.24 ? BYXA : TYG));
  const detaljer: G[] = [
    ...[1.5, 1.75, 2, 2.24].map((y) => pa(boll(0.035, '#3a322c', 10), 0.03, y, fram(0.03, y), [0, 0, 0], [1, 1, 0.5])),
    pa(lada(0.27, 0.3, 0.03, '#e9dec4'), 0.23, 2.08, fram(0.23, 2.08) + 0.005, [-0.05, 0.3, 0]), pa(lada(0.29, 0.045, 0.045, '#ded1b3'), 0.23, 2.22, fram(0.23, 2.22) + 0.01, [-0.05, 0.3, 0]),
    ...[-1, 1].map((s) => pa(lada(0.12, 0.27, 0.05, '#e9dec4'), s * 0.15, 2.54, 0.2, [-0.55, 0, s * 0.6])),
  ];
  // Huvudet: kort skäggstubb, mörkt hår och en keps som sitter bak och fram.
  const h: Klot[] = [
    [[0, 3.2, 0], [0, 3.24, 0], 0.4, 0.4, 0.1], [[0, 3.03, 0.09], [0, 3.03, 0.09], 0.3, 0.3, 0.14],
    [[0, 3.14, 0.38], [0, 3.1, 0.42], 0.05, 0.065, 0.06], [[0.38, 3.18, 0], [0.41, 3.2, -0.02], 0.07, 0.085, 0.05],
  ];
  const huvud = form(h, (x, y, z) => {
    const ax = Math.abs(x);
    if (ax > 0.4) return HUD;
    if (y > 3.06 && z < 0.1 && ax > 0.2) return HAR;
    if (z < -0.12 && y > 2.98) return HAR;
    if (z > -0.02 && (y < 2.98 || (y < 3.13 && ax > 0.25))) return STUBB;
    if (z > 0.3 && y < 3.075 && y > 3.02 && ax < 0.17) return STUBB;
    return HUD;
  }, false, 0.03);
  const luta = (g: G) => pa(g, 0, 3.3, -0.02, [-0.16, 0, 0]);
  const keps = [
    luta(farga(new THREE.SphereGeometry(0.455, 30, 14, 0, P * 2, 0, P * 0.5), KEPS)), luta(pa(ring(0.45, 0.032, '#ddcfb0'), 0, 0, 0, [P / 2, 0, 0])), luta(pa(boll(0.045, '#ddcfb0', 10), 0, 0.455, 0)),
    // Skärmen bak och öppningen med spännet fram
    luta(pa(boll(1, KEPS, 22), 0, -0.06, -0.55, [-0.32, 0, 0], [0.33, 0.035, 0.27])),
    luta(pa(boll(1, HAR, 18), 0, 0.09, 0.35, [-0.25, 0, 0], [0.2, 0.13, 0.1])), luta(pa(ring(0.19, 0.022, '#ddcfb0', P), 0, 0.06, 0.42, [-0.35, 0, 0])),
  ];
  const tatuerad: Farg = (x, y, z) => (Math.sin(x * 30 + Math.sin(y * 22) * 2.4 + z * 18) > 0.35 && y < -0.52 && y > -0.86 ? '#6b625f' : HUD);
  const armklot = (s: number): Klot[] => [[[0, 0, 0], [s * 0.05, -0.42, 0], 0.18, 0.2, 0.05], [[s * 0.05, -0.4, 0], [s * 0.04, -0.98, 0.05], 0.12, 0.1, 0.03], [[s * 0.03, -1.08, 0.07], [s * 0.03, -1.14, 0.08], 0.125, 0.11, 0.06]];
  const lemmar = [-1, 1].map((s) => {
    const q = arm(armklot(s), () => TYG, s > 0 ? (x, y, z) => tatuerad(x, Math.min(y, -0.501), z) : () => HUD, 0.03, s * 0.5, 2.4 - H), [ex, ey, ez] = q.e;
    // Klockan sitter på den tatuerade armen.
    if (s > 0) q.underarm.add(sak(ihop([pa(ring(0.105, 0.028, '#4d5648'), 0.04, -0.93, 0.045, [P / 2, 0, 0]), pa(lada(0.05, 0.13, 0.13, '#1c1b20'), 0.155, -0.93, 0.05)]).translate(-ex, -ey, -ez), 0.012));
    return q;
  });
  const KNA = -0.46, larklot: Klot[] = [[[0, 0, 0], [0, KNA, 0], 0.22, 0.193, 0.05]];
  const vadklot: Klot[] = [[[0, 0, 0], [0, -0.92 - KNA, 0], 0.193, 0.165, 0.05], [[0, -1.1 - KNA, -0.02], [0, -1.13 - KNA, 0.17], 0.13, 0.12, 0.05]];
  const vader = [-1, 1].map(() => grupp(0, KNA, 0, sak(lem(vadklot, (_, y) => (y < -0.98 - KNA ? '#fffaf2' : BYXA)), 0.03)));
  const ben = [-1, 1].map((s, n) => grupp(s * 0.21, 1.25, 0, sak(lem(larklot, () => BYXA), 0.03), vader[n]));
  const { ansiktet, ogon, mun } = ansikte(3.2, 0.385, 0.14, false, HAR, 2.85), armar = lemmar.map((q) => q.arm), underarmar = lemmar.map((q) => q.underarm);
  const hg = grupp(0, 2.85 - H, 0, sak(huvud.translate(0, -2.85, 0), 0.03), ansiktet, ogon, mun, sak(ihop(keps).translate(0, -2.85, 0), 0.024));
  const over = grupp(0, H, 0, sak(kropp.translate(0, -H, 0), 0.03), sak(ihop(detaljer).translate(0, -H, 0), 0.01), hg, ...armar);
  return { g: utanSkugga(grupp(0, 0, 0, over, ...ben)), over, huvud: hg, armar, underarmar, ben, vader, kjol: null, ogon, mun };
}

export function matte(): Person {
  const ROSA = '#f0a3bd', H = 1.4;
  // Tyget skiftar i flera rosa nyanser under blommorna.
  const tyg: Farg = (x, y, z) => { const n = Math.sin(x * 9 + y * 5) + Math.sin(y * 11 - z * 8) + Math.sin(z * 10 + x * 4); return n > 1.1 ? '#e0759c' : n < -1 ? '#f8c9d6' : ROSA; };
  // Kjolen är svarvad: smal i midjan och vid nertill, med en lätt våg i fållen.
  const vidd = (y: number) => 0.27 + 0.26 * Math.min(1, Math.max(0, (1.42 - y) / 1.1)) ** 0.8;
  const kjolG = svarv(Array.from({ length: 26 }, (_, i): [number, number] => { const y = 0.3 + (1.13 * i) / 25; return [vidd(y), y]; }), tyg, 40).scale(1, 1, 0.88);
  const kjolF: Falt = (x, y, z) => Math.hypot(x, z / 0.88) - vidd(y);
  const liv: Klot[] = [[[0, 1.42, 0], [0, 1.85, 0], 0.27, 0.3, 0.1], [[0, 2, 0], [0.27, 1.98, 0], 0.18, 0.15, 0.16], [[0, 2.05, 0], [0, 2.4, 0.02], 0.12, 0.12, 0.08]];
  const livF = platt(liv);
  const livG = form(liv, (x, y, z) => (y > 2.14 || (z > 0 && Math.abs(x) < (y - 1.76) * 0.5) ? HUD : tyg(x, y, z)));
  const NYANS = ['#fff1ea', '#d44f83', '#f9c79c', '#ffd9e4', '#b93a6c'];
  /** En liten blomma som ligger mot tyget. */
  const blommor = (f: Falt, n: number, y0: number, y1: number, h: number, urringat: boolean) =>
    Array.from({ length: n }, (_, i) => {
      const y = y0 + (y1 - y0) * ((i + 0.5) / n), a = i * 2.4 + slump(i, h) * 0.5, q = yttersta(f, a, y), s = 0.045 + slump(i, 2) * 0.03, farg = NYANS[i % 5];
      if (urringat && q.p.z > 0 && y > 1.72 && Math.abs(q.p.x) < 0.24) return [];
      const g = ihop([
        ...[0, 1, 2, 3, 4].map((k) => pa(boll(s, farg, 8), Math.cos(k * 1.257) * s, Math.sin(k * 1.257) * s, 0, [0, 0, 0], [1, 1, 0.3])), pa(boll(s * 0.6, GULD, 8), 0, 0, 0.012, [0, 0, 0], [1, 1, 0.45]),
        ...[0.5, 3.4].map((v) => pa(boll(s * 0.8, '#7f9a63', 6), Math.cos(v) * s * 2.3, Math.sin(v) * s * 2.3, -0.004, [0, 0, v], [1.2, 0.5, 0.2])),
      ]);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), q.n)).translate(q.p.x, q.p.y - h, q.p.z);
      return [g];
    }).flat();
  // Långt, ljust hår med mittbena. Slingorna faller över axlarna och ner på ryggen.
  const har: Klot[] = [
    [[0, 2.72, -0.1], [0, 2.68, -0.1], 0.4, 0.4, 0.1], [[0.33, 2.68, -0.02], [0.38, 2.2, 0], 0.13, 0.12, 0.14], [[0.38, 2.2, 0], [0.33, 1.62, 0.17], 0.12, 0.06, 0.1],
    [[0.12, 2.5, -0.26], [0.17, 1.95, -0.3], 0.26, 0.2, 0.16], [[0.17, 1.95, -0.3], [0.12, 1.5, -0.31], 0.2, 0.1, 0.12],
  ];
  const harG = form(har, (x, y, z) => {
    if (Math.abs(x) < 0.02 && y > 2.9) return '#b98f4e';
    const n = Math.sin(Math.atan2(x, z + 0.1) * 17 + y * 1.6) + Math.sin(x * 38 + z * 24) * 0.6;
    return n > 0.75 ? '#f6e2ae' : n < -0.8 ? '#c99c58' : '#e6c582';
  }, false, 0.03);
  const huvudG = form([[[0, 2.64, 0], [0, 2.66, 0], 0.36, 0.36, 0.1], [[0, 2.45, 0.09], [0, 2.45, 0.09], 0.24, 0.24, 0.16], [[0, 2.56, 0.34], [0, 2.53, 0.37], 0.035, 0.045, 0.05]], () => HUD, false, 0.03);
  const { ansiktet, ogon, mun } = ansikte(2.64, 0.345, 0.13, true, '#a67c45', 2.35);
  const armklot = (s: number): Klot[] => [[[0, 0, 0], [s * 0.05, -0.25, 0], 0.16, 0.2, 0.06], [[s * 0.05, -0.25, 0], [s * 0.04, -0.82, 0.04], 0.09, 0.075, 0.03], [[s * 0.03, -0.9, 0.06], [s * 0.03, -0.96, 0.07], 0.095, 0.085, 0.05]];
  const lemmar = [-1, 1].map((s) => {
    const q = arm(armklot(s), (x, y, z) => (y < -0.31 ? '#d44f83' : tyg(x + s, y + 2, z)), () => HUD, 0.026, s * 0.38, 1.98 - H), [ex, ey, ez] = q.e;
    if (s < 0) q.underarm.add(sak(pa(ring(0.08, 0.012, GULD), -0.04, -0.77, 0.04, [P / 2, 0, 0]).translate(-ex, -ey, -ez), 0));
    return q;
  });
  const armar = lemmar.map((q) => q.arm), underarmar = lemmar.map((q) => q.underarm);
  const vad: Klot[] = [[[0, 0, 0], [0, -0.55, 0], 0.13, 0.085, 0.05], [[0, -0.66, 0], [0, -0.69, 0.15], 0.095, 0.085, 0.05]];
  const ben = [-1, 1].map((s) => grupp(s * 0.15, 0.78, 0, sak(lem(vad, (_, y) => (y < -0.59 ? '#fff6ec' : HUD)), 0.026)));
  const hg = grupp(0, 2.35 - H, 0, sak(huvudG.translate(0, -2.35, 0), 0.026), ansiktet, ogon, mun, sak(harG.translate(0, -2.35, 0), 0.03));
  const smycke = pa(ring(0.19, 0.013, GULD), 0, 2.07, 0.05, [P / 2 + 0.55, 0, 0], [1, 0.95, 1]);
  const over = grupp(0, H, 0, sak(livG.translate(0, -H, 0), 0.028), sak(ihop([...blommor(livF, 26, 1.42, 1.98, H, true), smycke.translate(0, -H, 0)]), 0.006), hg, ...armar);
  // Kjolen hänger från midjan och gungar i steget.
  const kjol = grupp(0, H, 0, sak(kjolG.translate(0, -H, 0), 0.028), sak(ihop([...blommor(kjolF, 78, 0.36, 1.36, 0, false), pa(ring(vidd(0.32), 0.022, '#d44f83'), 0, 0.31, 0, [P / 2, 0, 0], [1, 0.88, 1]), pa(cyl(0.255, 0.255, 0.05, '#d44f83', 26), 0, 1.4, 0, [0, 0, 0], [1.08, 1, 0.92])]).translate(0, -H, 0), 0.006));
  return { g: utanSkugga(grupp(0, 0, 0, kjol, over, ...ben)), over, huvud: hg, armar, underarmar, ben, vader: [], kjol, ogon, mun };
}

/** Barnet: ljust hår med rosa rosett, vit topp med volanger, lila kjol i två lager och en rosa ryggsäck. */
export function barn(): Person {
  const VIT = '#fffaf2', LILA = '#c3b4d6', LJUSLILA = '#e2d8ec', ROSA = '#f7b3c6', SACK = '#ee7f88', REM = '#8a2c38', SKO = '#dcc59c', H = 0.74, NACKE = 1.12;
  const liv: Klot[] = [[[0, 0.74, 0], [0, 0.92, 0], 0.2, 0.19, 0.08], [[0, 1, 0], [0.13, 0.99, 0], 0.12, 0.1, 0.1], [[0, 1.02, 0], [0, 1.18, 0.01], 0.085, 0.085, 0.06]];
  const livG = form(liv, (x, y, z) => (y > 1.09 || (z > 0 && Math.abs(x) < (y - 0.98) * 1.1) ? HUD : VIT), true, 0.026);
  // Kjolen: två rynkade lager med ljus spetskant.
  const lager = (y0: number, r0: number, y1: number, r1: number) => {
    const g = svarv(Array.from({ length: 12 }, (_, i): [number, number] => { const f = i / 11; return [r1 + (r0 - r1) * f ** 1.4, y1 + (y0 - y1) * f]; }), (x, y, z) => (y < y1 + 0.035 ? LJUSLILA : Math.sin(Math.atan2(x, z) * 16) > 0.35 ? '#b3a2c9' : LILA), 64), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const v = 1 + Math.sin(Math.atan2(a.getX(i), a.getZ(i)) * 16) * 0.035 * ((y0 - a.getY(i)) / (y0 - y1));
      a.setX(i, a.getX(i) * v);
      a.setZ(i, a.getZ(i) * v);
    }
    return g;
  };
  const kjol = grupp(0, H, 0, sak(ihop([lager(0.56, 0.31, 0.34, 0.4), lager(0.78, 0.2, 0.5, 0.36)]).translate(0, -H, 0), 0.022));
  const volanger = [-1, 1].flatMap((s) => [-0.11, -0.055, 0, 0.055, 0.11].map((z, i) => pa(boll(0.062, i % 2 ? '#f3ece0' : VIT, 12), s * (0.235 - Math.abs(z) * 0.45), 1.045 - Math.abs(z) * 0.75, z, [0, 0, s * -0.5], [1.15, 0.6, 0.8])));
  const sack = [
    pa(piller(0.13, 0.12, SACK), 0, 0.93, -0.27, [0, 0, 0], [1.25, 1.1, 0.72]), pa(lada(0.24, 0.16, 0.05, '#e26d78'), 0, 0.84, -0.37), pa(ring(0.05, 0.014, REM, P), 0, 1.12, -0.27),
    ...[-1, 1].map((s) => pa(ring(0.115, 0.018, REM), s * 0.125, 0.92, -0.03, [0, P / 2, 0], [1.72, 1.45, 1])),
  ];
  const huvudG = form([[[0, 1.44, 0], [0, 1.46, 0], 0.3, 0.3, 0.1], [[0.09, 1.33, 0.07], [0.09, 1.33, 0.07], 0.19, 0.19, 0.12], [[0, 1.37, 0.29], [0, 1.36, 0.3], 0.028, 0.034, 0.04], [[0.29, 1.4, 0], [0.31, 1.41, -0.01], 0.05, 0.06, 0.04]], () => '#f6cfb2', false, 0.026);
  const harG = form([
    [[0, 1.53, -0.075], [0, 1.5, -0.075], 0.325, 0.32, 0.1], [[0.27, 1.45, -0.07], [0.27, 1.17, -0.09], 0.085, 0.05, 0.1], [[0.1, 1.36, -0.2], [0.11, 1.12, -0.2], 0.18, 0.09, 0.12],
  ], (x, y, z) => { const n = Math.sin(Math.atan2(x, z + 0.1) * 15 + y * 2) + Math.sin(x * 40 + z * 26) * 0.6; return n > 0.75 ? '#f4dfae' : n < -0.8 ? '#cfa565' : '#e8c98a'; }, false, 0.026);
  const rosett = [
    ...[-1, 1].flatMap((s) => [pa(boll(0.1, ROSA, 16), s * 0.13, 1.9, -0.13, [0, 0, s * 0.5], [1.25, 0.85, 0.5]), pa(boll(0.055, '#e58fa8', 12), s * 0.15, 1.905, -0.095, [0, 0, s * 0.5], [1.2, 0.7, 0.4]), pa(piller(0.028, 0.2, ROSA), s * 0.05, 1.73, -0.36, [0.25, 0, s * 0.16], [1.3, 1, 0.5])]),
    pa(boll(0.05, '#f29db4', 12), 0, 1.86, -0.13),
  ];
  const armklot = (s: number): Klot[] => [[[0, 0, 0], [s * 0.04, -0.17, 0], 0.07, 0.066, 0.03], [[s * 0.04, -0.17, 0], [s * 0.04, -0.35, 0.02], 0.066, 0.052, 0.03], [[s * 0.035, -0.41, 0.03], [s * 0.035, -0.44, 0.04], 0.064, 0.058, 0.04]];
  const lemmar = [-1, 1].map((s) => {
    const q = arm(armklot(s), () => HUD, () => HUD, 0.02, s * 0.21, 1 - H);
    if (s > 0) q.underarm.add(sak(pa(ring(0.06, 0.018, '#b7a3e0'), 0, -0.17, 0.015, [P / 2, 0, 0]), 0.008));
    return q;
  });
  const vad: Klot[] = [[[0, 0, 0], [0, -0.31, 0], 0.08, 0.06, 0.04], [[0, -0.37, -0.01], [0, -0.385, 0.1], 0.062, 0.062, 0.04]];
  const ben = [-1, 1].map((s) => grupp(s * 0.1, 0.45, 0, sak(lem(vad, (_, y) => (y < -0.34 ? SKO : HUD)), 0.02), sak(ihop([-1, 1].map((k) => pa(boll(0.035, '#f6d9cc', 10), k * 0.035, -0.32, 0.1, [0, 0, k * 0.5], [1.3, 0.8, 0.6]))), 0.008)));
  const { ansiktet, ogon, mun } = ansikte(1.44, 0.275, 0.115, false, '#c9a56b', NACKE, true);
  mun.visible = true;
  const hg = grupp(0, NACKE - H, 0, sak(huvudG.translate(0, -NACKE, 0), 0.022), ansiktet, ogon, mun, sak(harG.translate(0, -NACKE, 0), 0.024), sak(ihop(rosett).translate(0, -NACKE, 0), 0.018));
  const armar = lemmar.map((q) => q.arm), underarmar = lemmar.map((q) => q.underarm);
  const over = grupp(0, H, 0, sak(livG.translate(0, -H, 0), 0.022), sak(ihop(volanger).translate(0, -H, 0), 0.012), sak(ihop(sack).translate(0, -H, 0), 0.016), hg, ...armar);
  return { g: utanSkugga(grupp(0, 0, 0, kjol, over, ...ben)), over, huvud: hg, armar, underarmar, ben, vader: [], kjol, ogon, mun };
}
