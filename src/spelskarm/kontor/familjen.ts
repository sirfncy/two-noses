import * as THREE from 'three';
import { boll, ihop, kantad, pa, piller, sak } from '../former';
import type { Person } from '../manniskor';
import { klotfalt, mala, nat, ruta } from '../mjuk';
import type { Klot } from '../../karaktarer/typ';
import { blanda, mjuk, type P3 } from '../kameravag';
import { Docka, iEtt, lattare, RAK, stallning, type Andring, type Handsteg, type Stallning } from './dockor';
import { P, type G } from './form';
import { HEM } from './hemlamning';
import { REM, remhand } from './remmen';
import { HUSSES, SAK } from './sakerna';
import { SEGER } from './segern';

/**
 * Familjen i rummet bakom den sista dörren: husse utan mössa och med bara en stövel, matte blöt om håret och barnet som sitter på golvet och ritar.
 * Allt de gör är listor av ställningar över tiden, så att scenen kan hoppa vart som helst och testet kan mäta den.
 */
const V = THREE.Vector3, { sin, cos, abs, max } = Math;
/** När saker händer i återföreningen, i sekunder från det att dörren släpper. */
export const MOTET = { skall: 3.72, ser: [4.15, 4.02, 3.86], upp: 4.4, kna: 4.95, famn: [7.05, 6.95], duns: 7.36, skratt: 7.62, lugn: 9.9 } as const;
const HAR = '#3b281d', HUD = '#f2c6a5', BYXA = '#d8c69e';
const lem = (klot: Klot[], farg: (x: number, y: number, z: number) => string): G => mala(nat(klotfalt(klot), ruta(klot, false), 0.032), farg) as G;

// ---------- Det som är annorlunda med dem den här dagen ----------
/** Husses eget hår, som man aldrig har sett förut: kort och rufsigt, platt på mitten efter kepsen. */
function lugg(): THREE.Object3D {
  const g: G[] = [pa(boll(0.415, HAR, 24), 0, 3.31, -0.075, [0, 0, 0], [1.01, 1.02, 1])];
  for (const [x, y, z, r, rx, rz] of [[0, 3.67, 0.17, 0.13, -0.5, 0.2], [0.16, 3.64, 0.13, 0.12, -0.4, -0.5], [-0.17, 3.63, 0.12, 0.12, -0.4, 0.6], [0.06, 3.74, 0, 0.12, -0.2, -0.2], [-0.1, 3.73, -0.05, 0.12, 0, 0.4], [0.2, 3.66, -0.1, 0.11, 0.2, -0.7], [-0.22, 3.62, -0.14, 0.11, 0.3, 0.8], [0.02, 3.7, -0.2, 0.12, 0.5, 0]] as const) g.push(pa(boll(r, HAR, 10), x, y, z, [rx, 0, rz], [0.72, 1.25, 0.8]));
  return sak(ihop(g).translate(0, -2.85, 0), 0.024);
}
/** Vaden utan sko, i byxans färg, och foten i en randig strumpa med ett hål för stortån. */
const vaden = () => sak(lem([[[0, 0, 0], [0, -0.45, 0], 0.193, 0.168, 0.05]], () => BYXA), 0.03);
function strumpan(): THREE.Object3D {
  const fot = lem([[[0, -0.42, 0], [0, -0.6, -0.01], 0.115, 0.1, 0.04], [[0, -0.665, -0.03], [0, -0.675, 0.17], 0.112, 0.1, 0.05]], (_x, y, z) => (Math.floor((z > 0.02 ? z * 1.4 - y : -y) * 13) % 2 ? HUSSES.vit : HUSSES.bla));
  return sak(ihop([fot, pa(boll(0.052, HUD, 12), 0.035, -0.655, 0.262), pa(boll(0.02, '#ffe3d2', 8), 0.037, -0.638, 0.302, [0, 0, 0], [1.2, 0.8, 0.5])].map((q) => kantad(q))), 0.024);
}
/** Stöveln på foten, med hälen under vaden. */
const pafoten = (): THREE.Object3D => { const g = new THREE.Group(), s = SAK.stovel(); s.scale.setScalar(0.8); s.position.set(0, -0.785, -0.09); g.add(s); return g; };
/** Mattes hår när det är blött: mörkare, plattare och ihop i stripor. */
function blott(torrt: THREE.Mesh): THREE.Object3D {
  const g = torrt.geometry.clone() as G, p = g.attributes.position, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], ner = max(0, 0.1 - y), strip = 1 - 0.13 * (0.5 + 0.5 * sin(Math.atan2(x, z) * 13)) * Math.min(1, ner * 3);
    p.setXYZ(i, x * 0.94 * strip, y * (y > 0 ? 0.97 : 1.05), z * 0.95 * strip);
    c.setXYZ(i, c.getX(i) * 0.5, c.getY(i) * 0.45, c.getZ(i) * 0.46);
  }
  g.deleteAttribute('kontur');
  g.computeVertexNormals();
  return sak(g, 0.028);
}

// ---------- Ställningarna ----------
type A = Andring<Stallning>[];
const HUSSE: Stallning = { ...RAK, x: 1.75, z: -10.1, vrid: 2.6, luta: 0.03, nick: -0.06, h0: -0.04, h1: 0.05 };
const HUSSE_GOR: A = [
  [4.15, 0.75, { vrid: -0.3, nick: 0.16, titt: -0.12, luta: 0 }], [4.3, 0.22, { mun: 0.95 }],
  [4.95, 0.75, { x: 1.62, z: -9.35, y: -0.6, h0: 0, k0: P / 2, h1: -1.8, k1: 1.8, fram: 0.14, vrid: -0.42 }],
  [6.55, 0.4, { fram: -0.24, nick: -0.3, titt: 0.2 }], [7.05, 0.46, { x: 1.86, z: -9.2, y: -0.91, vrid: -1.22, h0: -1.42, k0: 0.12, h1: -1.92, k1: 1.02, isar: 0.4, fram: -0.3, nick: 0.1, titt: 0 }, true],
  [7.55, 0.6, { fram: 0.02, nick: 0.04, sned: 0.1, blund: 0.85, mun: 0.75 }], [9.6, 0.8, { mun: 0, fram: -0.02, nick: 0.12, blund: 1 }],
  // Kåda springer iväg och kommer tillbaka med kassen.
  [10.95, 0.55, { blund: 0, nick: 0, vrid: -0.86, fram: -0.06, titt: 0.55, sned: 0, mun: 0.3 }], [HEM.in + 0.3, 0.5, { titt: 0.2, mun: 0.75, fram: 0.06 }], [HEM.framme - 0.3, 0.4, { titt: -0.16, nick: 0.12 }],
  [HEM.tar + 0.25, 0.45, { fram: 0.2, nick: 0.26, titt: -0.08, mun: 0.25 }], [HEM.pahand, 0.45, { fram: 0.02, nick: 0.34, blund: 0.85, mun: 0, titt: 0 }],
  [HEM.kast.stovel[0] - 0.05, 0.3, { blund: 0, nick: 0.02, mun: 0.7, h1: -1.4, k1: 0.1, titt: -0.1 }], [HEM.stamp - 0.2, 0.18, { h1: -2.05, k1: 0.95 }], [HEM.stamp, 0.1, { h1: -1.88, k1: 1.0 }],
  [HEM.kast.mossa[0] + 0.1, 0.3, { nick: -0.24, titt: -0.12 }], [HEM.kast.mossa[1], 0.12, { nick: 0.2, mun: 0.2 }], [HEM.knuff, 0.25, { nick: -0.04, mun: 0.8 }], [HEM.fall, 0.3, { titt: -0.5, mun: 0.6 }],
  [HEM.kast.halsduk[0] + 0.1, 0.3, { titt: -0.1, nick: -0.12 }], [HEM.kast.halsduk[1], 0.16, { sno: 0.14, mun: 0.9 }], [HEM.kast.halsduk[1] + 0.2, 0.4, { sno: 0, nick: 0.05 }, true], [HEM.kast.mugg[1], 0.3, { nick: 0.22, titt: -0.12, mun: 0.3 }], [HEM.tittar + 0.15, 0.4, { nick: 0, titt: -0.2, mun: 0.75, sned: 0.08 }],
];
const MATTE: Stallning = { ...RAK, x: -1.85, z: -9.9, vrid: 0.55, sned: 0.36, nick: 0.14, luta: 0.1, fram: 0.08 };
const MATTE_GOR: A = [
  [4.02, 0.4, { sned: 0, nick: 0.05, luta: 0, titt: -0.15, fram: 0 }], [4.12, 0.22, { mun: 0.9 }],
  [4.95, 0.7, { x: -1.6, z: -9.25, y: -0.75, h0: 1.45, h1: 1.45, kjol: 0.55, vidd: 1.25, fram: 0.12, vrid: 0.4, titt: 0 }],
  [6.45, 0.4, { fram: -0.16, nick: -0.28, titt: -0.2 }], [6.95, 0.4, { x: -1.72, vrid: 1.05, fram: -0.12, nick: 0.02, titt: 0 }, true], [7.5, 0.5, { sned: -0.16, blund: 0.9, fram: 0.02, mun: 0.6 }], [9.5, 0.8, { mun: 0, blund: 1, nick: 0.2 }],
  [11.05, 0.5, { blund: 0, nick: 0.1, sned: 0, fram: 0, x: -1.95, vrid: 0.6, titt: 0, mun: 0.2 }], [REM.haller - 0.1, 0.2, { nick: 0.26, mun: 0.5 }], [REM.over - 0.2, 0.2, { nick: 0.16 }], [REM.slapp - 0.1, 0.24, { nick: -0.04 }], [REM.klar - 0.04, 0.24, { nick: 0.26, mun: 0.7 }], [HEM.in + 0.62, 0.35, { mun: 0.8, nick: 0.02 }], [HEM.framme - 0.2, 0.4, { nick: 0.16 }], [HEM.tar + 0.4, 0.5, { titt: 0.85, sned: 0.16, mun: 0, nick: 0 }],
  [HEM.i - 0.1, 0.35, { titt: 0.05, sned: 0, nick: 0.16, mun: 0.75 }], [HEM.kast.stovel[0] + 0.2, 0.35, { titt: 0.75, nick: 0 }], [HEM.kast.paraply[0] + 0.05, 0.28, { titt: 0.05, nick: -0.2, mun: 0.6 }], [HEM.fall, 0.2, { mun: 1, nick: -0.1 }], [HEM.torr - 0.22, 0.16, { blund: 1, mun: 0.3, nick: 0.12 }],
  [HEM.torr + 0.32, 0.35, { blund: 0, mun: 0.9, titt: 0.5, nick: -0.05 }],
  [HEM.kast.brillor[0], 0.25, { titt: 0.05, nick: -0.06, mun: 0.6 }], [HEM.kast.brillor[1], 0.12, { nick: 0.12, mun: 1 }], [HEM.kast.brillor[1] + 0.2, 0.35, { nick: -0.04, sned: 0.12 }], [HEM.tittar + 0.15, 0.4, { titt: 0.02, nick: 0.12, sned: -0.1 }],
];
const BARNET: Stallning = { ...RAK, x: -0.12, z: -8.95, y: -0.4, h0: -1.5, h1: -1.5, isar: 0.3, kjol: 0.55, vidd: 1.22, fram: 0.42, nick: 0.42, titt: 0.12, mun: 0.3 };
const BARNET_GOR: A = [
  [3.86, 0.24, { nick: -0.42, titt: 0, fram: 0.12 }], [3.95, 0.2, { mun: 1 }],
  [4.4, 0.42, { y: 0, h0: 0, h1: 0, isar: 0, kjol: 1, vidd: 1, fram: 0, nick: -0.12 }, true], [6.5, 0.6, { x: 0.38, z: -9.85, vrid: 0.35 }],
  [7.3, 0.45, { fram: 0.42, nick: -0.26, sned: 0.24, blund: 0.95, z: -9.72 }], [9.7, 0.6, { mun: 0.45 }], [11, 0.5, { blund: 0, fram: 0.05, sned: 0, nick: 0, mun: 0.7, x: 0.06, z: -9.85, vrid: -0.1 }], [HEM.pahand - 0.2, 0.35, { x: -0.35, z: -10.5 }], [HEM.pahand + 1.15, 0.5, { x: 0.06, z: -9.85 }],
  [HEM.in + 0.35, 0.4, { mun: 1, titt: 0.25 }], [HEM.framme - 0.2, 0.4, { titt: -0.4, nick: 0.2 }], [HEM.tar + 0.4, 0.4, { titt: 0.8, nick: 0, mun: 0.5 }], [HEM.i - 0.1, 0.3, { titt: -0.45, nick: 0.15, mun: 1 }], [HEM.kast.stovel[0] + 0.3, 0.35, { titt: 0.75, nick: 0.1 }],
  [HEM.kast.paraply[0] + 0.15, 0.3, { titt: -0.75, nick: -0.1 }], [HEM.kast.halsduk[0] + 0.15, 0.3, { titt: 0.7, nick: 0 }],
  [HEM.kast.brillor[1], 0.25, { titt: -0.75, mun: 1 }], [HEM.kast.hatt[0], 0.25, { titt: -0.3, nick: -0.12 }], [HEM.kast.hatt[1], 0.12, { nick: 0.2 }], [HEM.kast.hatt[1] + 0.14, 0.2, { nick: 0.02 }], [HEM.tittar + 0.1, 0.25, { titt: -0.4, nick: 0.12, mun: 1 }],
];
/** Barnet klappar händerna: när mössan har knuffats upp, när paraplyet far upp och när Echo tittar upp ur kassen. */
const klappar = (t: number) => max(...[[HEM.knuff + 0.1, 0.9], [HEM.fall + 0.05, 1.1], [HEM.klapp, 2.4]].map(([a, l]) => mjuk(t, a, a + 0.2) * (1 - mjuk(t, a + l, a + l + 0.3))));
// ---------- Segerskärmen: alla tittar upp, studsar till när skålen dunsar ner och följer regnet ----------
const S0 = HEM.slut, SMALL = S0 + SEGER.duns, REGN = S0 + SEGER.regn;
HUSSE_GOR.push([S0 + 0.35, 0.3, { nick: -0.5, titt: 0.34, mun: 0.7, sned: 0, blund: 0 }], [SMALL, 0.1, { y: -0.74, mun: 1 }], [SMALL + 0.1, 0.3, { y: -0.91 }, true], [SMALL + 0.35, 0.35, { nick: 0.02, mun: 0.85 }]);
MATTE_GOR.push([S0 + 0.3, 0.3, { nick: -0.45, titt: -0.12, mun: 0.6, sned: 0 }], [SMALL, 0.1, { y: -0.56, mun: 1 }], [SMALL + 0.1, 0.3, { y: -0.75 }, true], [SMALL + 0.4, 0.35, { nick: 0, mun: 0.8 }]);
BARNET_GOR.push([S0 + 0.25, 0.25, { nick: -0.6, titt: 0.1, mun: 0.9 }], [SMALL, 0.12, { y: 0.34 }], [SMALL + 0.12, 0.2, { y: 0 }], [SMALL + 0.4, 0.3, { nick: -0.05, mun: 1 }]);
/** Medan det regnar följer de godiset med blicken och skrattar mot varandra. `fas` gör dem olika. */
const foljer = (s: Stallning, t: number, fas: number): Stallning => {
  const f = mjuk(t, REGN, REGN + 0.7);
  return f <= 0 ? s : { ...s, nick: s.nick + f * (-0.16 + 0.2 * sin(t * 1.7 + fas)), titt: s.titt + f * 0.3 * sin(t * 0.83 + fas * 2), sned: s.sned + f * 0.09 * sin(t * 1.3 + fas), mun: blanda(s.mun, 0.6 + 0.3 * sin(t * 4.3 + fas), f), luta: s.luta + f * 0.035 * sin(t * 2.6 + fas) };
};
/** När allt är räknat jublar de: `t` är sekunder sedan dess. */
const jublar = (t: number) => (t < 0 ? 0 : mjuk(t, 0, 0.25) * (1 - mjuk(t, 2.6, 3.2)));

export const stallningen = {
  husse: (t: number): Stallning => { const s = stallning(HUSSE, HUSSE_GOR, t), skratt = mjuk(t, 7.5, 7.8) * (1 - mjuk(t, 9.2, 9.8)); return foljer({ ...s, mun: max(0, s.mun + skratt * 0.22 * sin(t * 19)), fram: s.fram + skratt * 0.03 * sin(t * 19) }, t, 0); },
  matte: (t: number): Stallning => { const s = stallning(MATTE, MATTE_GOR, t), skratt = mjuk(t, 7.3, 7.7) * (1 - mjuk(t, 9, 9.6)); const torkar = mjuk(t, HEM.torr - 0.25, HEM.torr - 0.12) * (1 - mjuk(t, HEM.torr + 0.2, HEM.torr + 0.4)); return foljer({ ...s, mun: max(0, s.mun + skratt * 0.2 * sin(t * 16 + 1)), titt: s.titt + torkar * 0.75 * sin(t * 27), sned: s.sned + torkar * 0.2 * sin(t * 27 + 0.8) }, t, 2); },
  barnet: (t: number): Stallning => {
    const s = stallning(BARNET, BARNET_GOR, t), glad = mjuk(t, 4.75, 4.95) * (1 - mjuk(t, 6.4, 6.6));
    // Hoppar av glädje på stället, och springer sedan runt till Kåda.
    const hopp = glad * abs(sin((t - 4.8) * 7.4)) * 0.34 + mjuk(t, HEM.framme - 0.5, HEM.framme - 0.4) * (1 - mjuk(t, HEM.framme + 0.45, HEM.framme + 0.5)) * abs(sin((t - HEM.framme) * 7.4)) * 0.24 + klappar(t) * abs(sin(t * 7.5)) * 0.07 + mjuk(t, REGN, REGN + 0.3) * abs(sin(t * 5.3)) * 0.22, spring = mjuk(t, 6.5, 6.65) * (1 - mjuk(t, 7, 7.15));
    return foljer({ ...s, y: s.y + hopp + spring * abs(sin(t * 13)) * 0.08, h0: s.h0 + spring * sin(t * 13) * 0.7, h1: s.h1 - spring * sin(t * 13) * 0.7, mun: max(0.05, s.mun + 0.15 * sin(t * 15) * mjuk(t, 7.4, 7.8) * (1 - mjuk(t, 9.4, 9.8))) }, t, 4);
  },
};

/** Punkter i rummet som händerna söker sig till. Hundarna flyttar sig, så de läses i varje bild. */
export interface Fasten { echo: (p: P3) => THREE.Vector3; kada: (p: P3) => THREE.Vector3 }

export class Familjen {
  /** Kropparna, i rummets mått. De är osynliga leder, och allt ritas i `skinn`. */
  readonly rigg = new THREE.Group();
  readonly skinn: THREE.Group;
  readonly husse: Docka;
  readonly matte: Docka;
  readonly barnet: Docka;
  readonly h: { lugg: THREE.Object3D; strumpa: THREE.Object3D };
  readonly m: { blott: THREE.Object3D; torrt: THREE.Object3D };
  /** När allt godis var räknat, i samma tid som resten. */
  jubel = Infinity;
  private krita: THREE.Object3D;
  private droppar: THREE.Object3D[];

  /** `mer` är sådant som ska ritas ihop med familjen, som sakerna ur kassen. */
  constructor(mer: THREE.Object3D[], [h, m, b]: readonly [Person, Person, Person]) {
    // Husse: kepsen är borta, och sockan syns på den fot som saknar stövel.
    h.huvud.children.at(-1)!.removeFromParent();
    this.h = { lugg: lugg(), strumpa: strumpan() };
    h.huvud.add(this.h.lugg);
    h.vader.forEach((v, i) => { v.clear(); v.add(vaden(), i ? this.h.strumpa : pafoten()); });
    const torrt = m.huvud.children.at(-1)!;
    this.m = { torrt, blott: blott(torrt.children.find((q) => q instanceof THREE.Mesh && !(q.material instanceof THREE.ShaderMaterial)) as THREE.Mesh) };
    m.huvud.add(this.m.blott);
    this.husse = new Docka(h, [-0.02, -0.71, 0.075], [0.75, -0.5, -0.4], 1);
    this.matte = new Docka(m, [-0.02, -0.68, 0.065], [0.7, -0.6, -0.35], 2);
    this.barnet = new Docka(b, [-0.005, -0.255, 0.035], [0.7, -0.5, -0.4], 3);
    this.krita = sak(ihop([pa(piller(0.028, 0.15, '#e63f52'), 0, 0, 0)]), 0.016);
    this.droppar = [0, 1, 2].map(() => sak(pa(boll(0.035, '#8fd0f0', 8), 0, 0, 0, [0, 0, 0], [0.8, 1.35, 0.8]), 0.012));
    this.rigg.add(h.g, m.g, b.g, this.krita, ...this.droppar);
    // Benen och kjolen syns inte när de sitter i bilen.
    for (const o of [...h.ben, ...m.ben, m.kjol, ...b.ben, b.kjol, this.h.lugg, this.m.blott, this.krita, ...this.droppar]) if (o) o.userData.goms = true;
    this.rigg.updateMatrixWorld(true);
    // Det som är smått och har många trianglar blir enklare: blommorna på kjolen, håret och tyget. Husses skjorta och ansiktena syns stort och får behålla mer.
    const [skjorta] = h.over.children.flatMap((q) => [q, ...q.children]).filter((q) => q instanceof THREE.Mesh);
    skjorta.userData.fin = true;
    this.skinn = iEtt([this.rigg, ...mer], 0.03, (m, n) => (m.userData.hel ? 0 : m.userData.fin ? 0.022 : n > 30000 ? 0.047 : n > 9000 ? 0.038 : n > 4000 ? 0.024 : n > 1800 ? 0.024 : 0) / m.getWorldScale(new V()).x);
  }
  get personer(): Person[] { return [this.husse.p, this.matte.p, this.barnet.p]; }

  rita(t: number, f: Fasten) {
    const { husse, matte, barnet, rigg } = this, vagn = rigg.parent ?? rigg;
    husse.stall(stallningen.husse(t), t);
    matte.stall(stallningen.matte(t), t);
    barnet.stall(stallningen.barnet(t), t);
    // Armarna i vädret när allt är räknat. Barnet har dem uppe hela tiden medan det regnar.
    const jubel = jublar(t - this.jubel), viftar = 0.09 * sin(t * 12), vila = (x: number, y: number, z: number) => ({ kropp: [x, y, z] as [number, number, number] });
    if (jubel) (husse.p.g.position.y += jubel * 0.1 * abs(sin(t * 7))), (matte.p.g.position.y += jubel * 0.1 * abs(sin(t * 7 + 1)));
    const upp = (x: number, y: number, z: number): Handsteg[] => [[this.jubel, 0.28, vila(x, y + viftar, z)], [this.jubel + 2.6, 0.5, vila(x * 0.8, 0.1, 0.5)]];
    // ---------- Husses händer ----------
    // Ena handen ligger på Kådas rygg när hon sitter bredvid.
    const runt = { rum: () => f.kada([0.43, 0.72, -0.3]) };
    husse.nar(0, [[0, 0, vila(-0.56, 0.02, 0.12)], [4.3, 0.4, vila(-0.72, 0.5, 0.3)], [5, 0.6, vila(-0.95, 0.75, 0.62)], [7, 0.22, { rum: () => f.kada([0.38, 0.8, -0.3]) }], [10.95, 0.5, vila(-0.5, 0.12, 0.5)], [HEM.pahand - 0.2, 0.3, vila(-0.75, 1.3, 0.15)], [HEM.pahand + 1, 0.45, runt],
      [HEM.knuff - 0.22, 0.26, vila(-0.3, 1.98 + 0.16 * mjuk(t, HEM.knuff, HEM.knuff + 0.25), 0.42)], [HEM.knuff + 0.45, 0.4, runt], [S0 + 0.95, 0.35, vila(-0.5, 0.12, 0.5)], ...upp(-0.95, 1.95, 0.35)] as Handsteg[], t, vagn);
    husse.nar(1, [[0, 0, vila(0.1, 1.67, 0.5)], [4.25, 0.35, vila(0.74, 0.55, 0.3)], [5, 0.6, vila(0.95, 0.75, 0.62)], [7, 0.22, { rum: () => f.kada([-0.45, 0.8, -0.25]) }], [10.95, 0.5, vila(0.62, -0.02, 0.45)],
      [HEM.tar + 0.3, 0.45, { rum: () => f.kada([0.0, 0.8, 1.02]) }], [HEM.pahand - 0.05, 0.4, vila(0.1, 0.72, 0.52)], [HEM.kast.stovel[0] - 0.1, 0.35, vila(0.36, 0.4, 0.5)], [HEM.kast.mugg[0] - 0.05, 0.35, vila(0.3, 0.95, 0.72)], [HEM.kast.mugg[1] + 0.05, 0.35, vila(0.2, 0.78, 0.6)]] as Handsteg[], t, vagn);
    // ---------- Mattes: hon vrider ur håret ----------
    const vrid = sin(t * 5) * 0.05;
    matte.nar(0, [[0, 0, vila(-0.46, 0.66 + vrid, 0.2)], [4.1, 0.4, vila(-0.5, 0.25, 0.35)], [5, 0.6, vila(-0.72, 0.5, 0.5)], [6.88, 0.2, { rum: () => f.echo([0.2, 0.62, -0.05]) }], [REM.tar - 0.18, 0.2, { kropp: remhand(0, t) }], [REM.slapp, 0.4, vila(-0.3, 0, 0.42)], [HEM.kast.paraply[0] + 0.1, 0.35, vila(-0.35, 0.62, 0.62)], [HEM.fall + 0.1, 0.4, vila(-0.3, 0.05, 0.42)], [S0 + 0.35, 0.3, vila(-0.34, 0.5, 0.52)], ...upp(-0.8, 1.45, 0.3)] as Handsteg[], t, vagn);
    matte.nar(1, [[0, 0, vila(-0.34, 0.36 - vrid, 0.3)], [4.1, 0.4, vila(0.5, 0.25, 0.35)], [5, 0.6, vila(0.72, 0.5, 0.5)], [6.88, 0.2, { rum: () => f.echo([-0.12, 0.42, -0.3]) }], [REM.tar - 0.18, 0.2, { kropp: remhand(1, t) }], [REM.slapp, 0.4, vila(0.3, 0, 0.42)], [HEM.kast.paraply[0], 0.35, vila(0.42, 0.72, 0.6)], [HEM.fall - 0.15, 0.2, vila(0.5, 0.86, 0.5)]] as Handsteg[], t, vagn);
    // ---------- Barnets: ritar, jublar och kramar ----------
    const isar = 0.045 + 0.13 * abs(sin(t * 9.5)), klapp = (s: 1 | -1) => vila(s * isar, 0.24, 0.27);
    const rit = new V(0.16 + sin(t * 6.3) * 0.09, 0.2, -8.32 + cos(t * 4.1) * 0.05), ritar = 1 - mjuk(t, 3.9, 4.3);
    barnet.nar(1, [[0, 0, { rum: () => rit }], [4.3, 0.4, vila(0.3, 0.72, 0.1)], [6.6, 0.3, vila(0.3, 0.1, 0.25)], [7.25, 0.3, { rum: () => f.kada([-0.1, 1.06, -0.3]) }], [10.95, 0.4, vila(0.27, -0.08, 0.16)], [HEM.knuff, 0.15, klapp(1)], [HEM.kast.paraply[0] + 0.05, 0.3, vila(0.27, -0.05, 0.18)], [HEM.fall, 0.15, klapp(1)], [HEM.kast.mugg[0], 0.3, vila(0.27, -0.05, 0.18)], [HEM.klapp - 0.05, 0.15, klapp(1)], [S0 + 0.1, 0.25, vila(0.27, 0.1, 0.24)], [REGN - 0.1, 0.3, vila(0.36, 0.78 + 0.1 * sin(t * 10.6), 0.12)]] as Handsteg[], t, vagn);
    barnet.nar(0, [[0, 0, vila(-0.34, -0.12, 0.22)], [4.3, 0.4, vila(-0.3, 0.72, 0.1)], [6.6, 0.3, vila(-0.3, 0.1, 0.25)], [7.25, 0.3, { rum: () => f.kada([0.05, 1.1, 0.12]) }], [10.95, 0.4, vila(-0.27, -0.08, 0.16)], [HEM.knuff, 0.15, klapp(-1)], [HEM.kast.paraply[0] + 0.05, 0.3, vila(-0.27, -0.05, 0.18)], [HEM.fall, 0.15, klapp(-1)], [HEM.kast.mugg[0], 0.3, vila(-0.27, -0.05, 0.18)], [HEM.klapp - 0.05, 0.15, klapp(-1)], [S0 + 0.1, 0.25, vila(-0.27, 0.1, 0.24)], [REGN - 0.1, 0.3, vila(-0.36, 0.78 + 0.1 * sin(t * 10.6 + 1.5), 0.12)]] as Handsteg[], t, vagn);
    // Kritan följer med handen tills den blir släppt och faller.
    const hand = barnet.hand(1, vagn), slapp = mjuk(t, 4.05, 4.4);
    this.krita.position.copy(ritar > 0.5 ? hand.add(new V(-0.02, -0.02, 0.05)) : new V(0.34, 0.1, -8.3)).y -= 0.02 * slapp;
    this.krita.rotation.set(ritar > 0.5 ? 0.5 : P / 2, 0, ritar > 0.5 ? -0.3 : 0.9);
    // Det droppar ur håret.
    this.droppar.forEach((d, i) => {
      const f0 = (t * 0.9 + i / 3) % 1, rinner = t < 4.9;
      d.visible = rinner && f0 > 0.08;
      d.position.set(-2.12 + (i - 1) * 0.07, 1.78 - 1.75 * f0 * f0, -9.62 + (i % 2) * 0.05);
      d.scale.setScalar(Math.min(1, f0 * 6));
    });
    this.m.blott.visible = t < HEM.torr;
    this.m.torrt.visible = t >= HEM.torr;
  }
  /** På väg hem: husse kör, matte sitter bredvid och barnet sträcker upp armarna i baksätet. Benen göms av bilen. */
  iBilen(t: number) {
    lattare(this.skinn, true);
    const { husse, matte, barnet, rigg } = this, vagn = rigg.parent ?? rigg, sitter = { h0: -1.5, h1: -1.5, k0: 1.2, k1: 1.2 }, gung = sin(t * 5.2), vila = (x: number, y: number, z: number) => ({ kropp: [x, y, z] as [number, number, number] });
    husse.stall({ ...RAK, ...sitter, x: 0.24, y: -0.12, z: 0.98, vrid: -P / 2, fram: 0.05, sned: 0.07 * gung, titt: 0.35 * mjuk(sin(t * 0.7), 0.55, 0.95), nick: 0.03 * sin(t * 10.4), mun: 0.55 + 0.25 * sin(t * 5.2) }, t);
    matte.stall({ ...RAK, ...sitter, x: -0.3, y: 0.28, z: -0.75, vrid: -P / 2 + 0.55, kjol: 0.5, luta: 0.04 * gung, titt: 0.55, sned: -0.08 * gung, mun: 0.6 + 0.2 * sin(t * 3.7), blund: mjuk(sin(t * 0.9 + 1), 0.7, 1) }, t);
    barnet.stall({ ...RAK, ...sitter, x: 1.98, y: 1.95, z: 0.15, vrid: -P / 2 + 0.75, kjol: 0.6, luta: 0.09 * gung, sned: 0.1 * gung, titt: 0.3, mun: 0.95 }, t);
    const ratt = (s: 1 | -1) => ({ rum: () => new V(-1.27, 2.86 + 0.05 * s * sin(t * 1.7), 1.02 + s * 0.38) });
    husse.nar(0, [[0, 0, ratt(-1)]], t, vagn);
    husse.nar(1, [[0, 0, ratt(1)]], t, vagn);
    matte.nar(0, [[0, 0, vila(-0.3, 0.1, 0.4)]], t, vagn);
    matte.nar(1, [[0, 0, vila(0.42, 0.9 + 0.12 * sin(t * 7), 0.5)]], t, vagn);
    barnet.nar(0, [[0, 0, vila(-0.26, 0.78 + 0.05 * gung, 0.1)]], t, vagn);
    barnet.nar(1, [[0, 0, vila(0.26, 0.78 - 0.05 * gung, 0.1)]], t, vagn);
    this.krita.visible = this.m.blott.visible = this.h.lugg.visible = this.h.strumpa.visible = false;
    this.m.torrt.visible = true;
    for (const d of this.droppar) d.visible = false;
  }
}
