import * as THREE from 'three';
import { INST } from '../../installningar';
import { KLIPPA } from '../../varldar/djungeln';
import { boll, cyl, farga, ihop, kantad, pa, ring, ror, slump } from '../former';
import { Samling } from '../kontor/samling';
import { skarm } from '../kontor/snitt';
import { mjukdjur } from '../oken/form';
import { Taktring } from '../oken/taktring';
import { VEMFARG } from '../ringar';
import { Slang } from '../slang';
import { Repen } from '../slang';
import type { Varldsvy } from '../varldsvy';
import { blanda, darr, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { bage, blink, blunda, langhuvud, slangfarg, SKINN, type Skinn } from './dinos';
import { F, GRON } from './farg';
import { P, jatteblomma, lian, lov, storblad_, type G, type V3 } from './vaxter';
import { brus } from '../../karaktarer/pals';

const N = INST.dino;
/** Vrider en platt ring så att den syns från kameran. */
export const motkameran = (g: THREE.Object3D, lut = 1.12) => void g.rotation.set(lut, 0, 0);

/** En jättelik långhals som står i vattnet vid sidan av vägen. Kroppen står stilla, och halsen når dit huvudet ska. */
export class Jatte {
  readonly huvud: THREE.Object3D;
  private delar;
  private hals: Slang;
  /** Huvudets plats och riktning, det som halsen ritas efter. */
  readonly p = new THREE.Vector3();
  vinkel = 0;
  /** Hur mycket den tuggar, blundar och nickar. */
  tugg = 0;
  blund = 0.12;
  nick = 0;
  luta = 0;
  /** Så mycket den gapar efter något gott, 0–1. */
  gap = 0;
  constructor(vy: Varldsvy, s: Samling, p0: Skinn, private bas: V3, vrid: number, readonly r: number, k: number, private upp: number, private ut: number, private n: number) {
    // Kroppen: en rund kulle med ben som pelare och en lång svans. Halsens fot är i `bas`.
    const f = (x: number, y: number, z: number) => { const q = brus(x * 0.8 + n * 3, y * 0.8, z * 0.8); return y < -1 + (q - 0.5) ? p0.mage : q > 0.6 ? p0.mork : y > 1.1 + (q - 0.5) * 1.2 ? p0.mellan : p0.ljus; };
    const kropp = s.sak([mjukdjur([[[0, 0, -1.6], [0, 0.1, 1.2], 2.3, 2.05, 0.8], [[0, 0.5, 2.2], [0, 1.3, 3.3], 1.4, 1.05, 0.7], [[0, 0, -3], [0, -0.5, -4.4], 1.3, 0.85, 0.7]], 0.55, f), ...[[-1.25, 1.5], [1.25, 1.5], [-1.35, -1.9], [1.35, -1.9]].map(([x, z]) => kantad(pa(cyl(0.95, 0.82, 4.4, (_x, y) => (y < -1.3 ? p0.mork : p0.ljus), 14), x, -2.5, z))), kantad(ror([[0, -0.4, -4], [0.6, -1.1, -6], [2.2, -1.5, -7.6], [4, -1.2, -8.4]], 0.5, p0.mellan, 12, 9))]);
    // Kroppens hals börjar 3,3 m framför mitten.
    kropp.scale.setScalar(k);
    kropp.rotation.y = vrid;
    kropp.position.set(bas[0] - Math.sin(vrid) * 3.1 * k, bas[1] - 1.2 * k, bas[2] - Math.cos(vrid) * 3.1 * k);
    vy.rot.add(kropp);
    this.vrid = vrid;
    this.k = k;
    this.delar = langhuvud(s, p0, r);
    this.huvud = this.delar.huvud;
    vy.rot.add(this.huvud);
    this.hals = new Slang(22, 14, slangfarg(p0, 14, n), 0.055);
    vy.rot.add(this.hals.g);
  }
  private vrid: number;
  private k: number;
  /** Hjässan ska vara i `p`, och huvudet tittar åt `vinkel`. */
  rita(x: number, y: number, z: number, vinkel: number, t: number, visa = true) {
    this.hals.g.visible = this.huvud.visible = visa;
    if (!visa) return;
    const { r, k } = this;
    this.vinkel = vinkel;
    this.p.set(x, y, z);
    const h = this.huvud;
    h.rotation.order = 'YXZ';
    h.rotation.set(this.nick + this.luta, vinkel, 0);
    h.position.set(x - Math.sin(vinkel) * 0.25 * r, y - 0.64 * r, z - Math.cos(vinkel) * 0.25 * r);
    this.delar.kake.rotation.x = 0.04 + Math.max(0, Math.sin(t * 6)) * 0.3 * this.tugg + 0.34 * this.gap;
    this.delar.kake.position.x = Math.sin(t * 6 + 1) * 0.06 * this.tugg * r;
    blunda({ lock: this.delar.lock }, blink(t, this.n * 0.37, this.blund));
    const a: V3 = [this.bas[0], this.bas[1], this.bas[2]], nx = -Math.sin(vinkel), nz = -Math.cos(vinkel), b: V3 = [h.position.x + nx * 0.2 * r, h.position.y - 0.05 * r, h.position.z + nz * 0.2 * r];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), hojd = this.upp * (1 + klam((9 - L) / 9) * 0.8);
    bage(this.hals, a, [Math.sin(this.vrid) * L * 0.16, hojd, Math.cos(this.vrid) * L * 0.16], b, [nx * L * this.ut, hojd * 0.55 - this.luta * 2, nz * L * this.ut], (q) => blanda(1.12 * k, 0.6 * r, mjuk(q)) + 0.12 * k * Math.exp(-q * 9));
  }
}
/** Vattenringar där något står eller guppar. */
export const vattenring = (r: number): G => ihop([0, 1].map((n) => kantad(pa(farga(new THREE.RingGeometry(r * (1 + n * 0.22), r * (1 + n * 0.22) + 0.07, 28).rotateX(-P / 2), '#e9fbff'), 0, 0, 0), 0)));

/** Melonen: grön med ränder utanpå, rosa inuti. */
const meloncolor = (x: number, _y: number, z: number) => (Math.sin(Math.atan2(z, x) * 9 + Math.sin(_y * 5) * 0.5) > 0.25 ? '#2f7f45' : '#7cc653');
function halvmelon(r: number): G {
  const skal = farga(new THREE.SphereGeometry(r, 24, 9, 0, P * 2, P / 2, P / 2), meloncolor), kott = farga(new THREE.CircleGeometry(r * 0.99, 30).rotateX(-P / 2), (x, _y, z) => { const q = Math.hypot(x, z) / r; return q > 0.93 ? '#dff2b4' : q > 0.86 ? '#ffd9c9' : '#ff6f7d'; });
  return ihop([kantad(skal), kantad(kott, 0), ...Array.from({ length: 11 }, (_, i) => { const a = i * 2.4, q = r * (0.25 + 0.5 * Math.sqrt(i / 11)); return kantad(pa(boll(0.075, '#3b2233', 6), Math.sin(a) * q, 0.015, Math.cos(a) * q, [0, a, 0], [0.7, 0.35, 1.2]), 0); })]);
}
/** Frukterna i klasen längst ut på pinnen: plats och storlek. */
const KLASEN: [number, number, number, number][] = [[-0.66, -0.78, 0.16, 0.66], [0.64, -0.74, 0.26, 0.62], [0, -1.18, -0.34, 0.7], [0.02, -0.52, 0.62, 0.5]];
/** En mogen frukt: röd som en solmogen persika, gul vid skaftet, med en glansig fläck. */
function mogen(r: number, n: number): G[] {
  const skal = farga(new THREE.SphereGeometry(r, 18, 13).scale(1, 1.06, 1), (x, y, z) => { const q = y / r + (brus(x * 3 + n * 4, y * 3, z * 3) - 0.5) * 0.5; return q > 0.62 ? '#ffd75e' : q > 0.2 ? '#ff9a4a' : '#f4513f'; });
  return [kantad(skal), kantad(pa(boll(r * 0.2, '#fff4d6', 8), -r * 0.42, r * 0.44, r * 0.74, [0, 0, 0.6], [1, 0.62, 0.4]), 0), kantad(pa(boll(r * 0.09, '#fff4d6', 6), -r * 0.1, r * 0.66, r * 0.75, [0, 0, 0], [1, 0.8, 0.5]), 0), ...[-1, 1].map((k) => kantad(pa(boll(r * 0.36, GRON.gras, 7), k * r * 0.26, r * 1.02, 0, [0, 0, k * 0.5], [1.1, 0.22, 0.55]), 0.6))];
}
export function langhalsarna(s: Scen): Del {
  const { vy, d, liten, stor, fast } = s, H = vy.v.hundar, { kran, skallra, gunga } = d;
  const ett = new Samling(0.06), tva = new Samling(0.06);
  const mamma = new Jatte(vy, ett, SKINN.mamma, [14.6, 3, -18.6], -P / 2 - 0.12, 0.92, 1, 6.2, 0.3, 1), morfar = new Jatte(vy, tva, SKINN.morfar, [14.8, 3.2, -49.6], -P / 2, 0.92, 1.05, 6, 0.34, 2), jatten = new Jatte(vy, tva, SKINN.jatte, [-15.2, 4.4, -75], P / 2, 1.36, 1.3, 9.6, 0.2, 3);
  // Grenen med löv ligger över en stubbe med klyka.
  const K = kran.d, gren = ett.sak([
    kantad(ror([[0, 0, -K.arm - 0.35], [0, 0.04, 0], [0.12, 0.05, K.lov * 0.5], [0, 0, K.lov]], 0.15, (x, y, z) => (brus(x * 4, y * 4, z * 1.1) > 0.55 ? F.barkmork : F.bark), 16, 8)),
    ...[0.3, 0.55, 0.78].map((f, i) => kantad(ror([[0, 0, K.lov * f], [(i % 2 ? 1 : -1) * 0.5, 0.35, K.lov * f + 0.7]], 0.06, F.bark, 4, 5), 0.7)), ...[0.34, 0.6].map((f, i) => pa(lov(0.5, i + 3, 0.7, undefined, 1), (i % 2 ? 1 : -1) * 0.5, 0.45, K.lov * f + 0.2)),
    // Där den stora håller sitter ett band i hennes färg.
    kantad(pa(cyl(0.21, 0.21, 0.42, VEMFARG.klibb, 12), 0, 0, -K.arm + 0.05, [P / 2, 0, 0]), 0.8), ...[-1, 1].map((k) => kantad(pa(ring(0.21, 0.035, '#fff3d6', P * 2, [6, 14]), 0, 0, -K.arm + 0.05 + k * 0.22), 0.5)),
  ]);
  // Längst ut hänger något gott: en klase stora mogna frukter. Därför följer långhalsen med vart pinnen än går.
  const lovruska = ett.sak([
    pa(storblad_(0.95, 4, 5, ['#9bdc4f', '#c7ee6a', '#7fcf4f']), 0, 0.14, 0, [P, 0, 0]),
    ...KLASEN.flatMap(([x, y, z, r], n) => mogen(r, n).map((f) => pa(f, x, y, z, [Math.cos(n * 2.1) * 0.22, 0, -Math.sin(n * 2.1) * 0.22]))),
    ...KLASEN.map(([x, y, z, r]) => kantad(ror([[0, 0.05, 0], [x * 0.4, y * 0.3, z * 0.4], [x, y + r * 0.86, z]], 0.055, '#6a9a3f', 6, 6), 0.7)),
  ]);
  gren.add(lovruska);
  // En bit in på pinnen, så att nosen når fram till frukterna men inte in i dem.
  lovruska.position.z = K.lov - 0.95;
  gren.rotation.order = 'YXZ';
  gren.position.set(K.klyka[0], 1.3, K.klyka[1]);
  vy.rot.add(gren);
  fast.stort.lagg(ihop([kantad(cyl(0.38, 0.62, 1.02, (x, y, z) => (y > 0.44 ? '#e7c08a' : brus(x * 3, y * 1.4, z * 3) > 0.55 ? F.barkmork : F.bark), 14)).translate(0, 0.5, 0), ...[-1, 1].map((k) => kantad(ror([[k * 0.12, 0.9, 0], [k * 0.36, 1.2, 0], [k * 0.34, 1.62, 0]], 0.13, F.bark, 5, 7)))]), K.klyka[0], 0, K.klyka[1]);
  // En upptrampad ring visar var den stora ska gå.
  const varv = new Tassplats(vy, 'klibb', 0, 0, 0, 'hall', 0.8, 1.05), uppknapp = knappover(vy, 'skall', 0, 0, 0, 0.72), melonknapp = knappover(vy, 'skall', K.melon[0], K.melon[1] - 2, K.melon[2] - 1, 0.8);
  // Melonen hänger i en gren över vattnet, och blir en väg.
  const melon = ett.lagg(vy, [kantad(farga(new THREE.SphereGeometry(1.35, 26, 16).scale(1, 0.9, 1), meloncolor)), kantad(pa(cyl(0.07, 0.12, 0.4, '#6a9a3f', 7), 0, 1.35, 0), 0.7)], ...K.melon);
  const halvor = K.halvor.map(([x, z, r], n) => ett.lagg(vy, n === 1 ? [halvmelon(r), pa(vattenring(r * 1.05), 0, -1.38, 0)] : [halvmelon(r), pa(vattenring(r * 1.05), 0, -1.38, 0)], x, -4, z));
  fast.stort.lagg(ihop([kantad(ror([[-22, 9, -23], [-15, 10.6, -22.4], [-9, 10.9, -21.8], [-3.6, 10.6, -21.4]], 0.34, (x, y, z) => (brus(x, y * 3, z * 3) > 0.55 ? F.barkmork : F.bark), 14, 8)), ...([[-14.5, 1.4], [-11.4, 1.1], [-8.6, 1.2], [-3.3, 0.45]] as const).map(([x, r], i) => pa(lov(r, i, 0.6, undefined, 5), x, r < 1 ? 10.75 : 11.3, -21.8))]), 0, 0, 0);
  ett.bygg(vy, -14, 34);
  const snoren = new Repen(90, 0.06);
  vy.rot.add(snoren.g);

  // Skallerfrukterna: blå, som den lilla. Grenen de hänger i sitter fast i trädet till vänster.
  const S = skallra.d, frukter = S.frukter.map((q, n) => tva.lagg(vy, [
    kantad(pa(farga(new THREE.SphereGeometry(0.62, 18, 12), (_x, y) => (y > 0.3 ? '#8fd0ff' : Math.abs(y) < 0.1 ? '#fff6df' : n > 1 ? '#2f74d6' : '#3f97ee')), 0, 0, 0)), kantad(pa(cyl(0.05, 0.16, 0.34, GRON.mellan, 7), 0, 0.68, 0), 0.7), ...[0, 1, 2, 3].map((i) => kantad(pa(boll(0.2, GRON.gras, 7), Math.sin(i * 1.57) * 0.24, 0.55, Math.cos(i * 1.57) * 0.24, [0.5, i * 1.57, 0], [0.6, 0.3, 1.2]), 0.5)),
  ], ...q));
  // Går den ena i förväg hamnar grenarna mellan kameran och hundarna. Då öppnas ett titthål i dem.
  skarm(vy, (S.frukter[0][2] + S.frukter[S.frukter.length - 1][2]) / 2, Math.abs(S.frukter[0][2] - S.frukter[S.frukter.length - 1][2]) + 2, S.frukter.flatMap(([x, y, z], n) => [kantad(ror([[-23, y + 4, z + 1], [-16, y + 5, z + 0.4], [x - 2, y + 4.6, z], [x + 1.6, y + 4.1, z]], 0.26, (a, b, e) => (brus(a, b * 3, e * 3 + n) > 0.55 ? F.barkmork : F.bark), 12, 7)), ...([[-3.6, 0.9], [1.4, 0.42]] as const).map(([u, r], i) => pa(lov(r, i + n * 2, 0.6, undefined, 5), x + u, y + (i ? 4.25 : 5.1), z + 0.2))]));
  const takt = new Taktring(0.86, 'skall');
  vy.rot.add(takt.g);
  const skallknapp = knappover(vy, 'skall', 0, 0, 0, 0.66), pahuvudet = knappover(vy, 'klibb', 0, 0, 0, 0.78);
  // Stocken över sjön, med en krans av kvistar som bara den lilla kommer igenom.
  const [sx, sy] = S.stock, bark = (x: number, y: number, z: number) => (y > sy - 0.12 + (brus(x * 2, 3, z * 0.8) - 0.5) * 0.4 ? (brus(x * 3, 1, z) > 0.5 ? '#8fc153' : '#a9d566') : brus(x * 2, y * 2, z * 0.5) > 0.55 ? F.barkmork : F.bark);
  fast.stort.lagg(ihop([
    kantad(farga(pa(new THREE.CylinderGeometry(0.6, 0.66, KLIPPA.b1 - KLIPPA.c0 + 1.6, 14, 6), sx, sy - 0.52, (KLIPPA.b1 + KLIPPA.c0) / 2, [P / 2, 0, 0]), bark)), ...[0, 1, 2, 3].map((i) => kantad(ror([[sx, sy - 0.7, -44 - i * 4], [sx + (i % 2 ? 0.9 : -0.9), sy - 1.1, -44.3 - i * 4], [sx + (i % 2 ? 1.4 : -1.4), sy - 0.7, -44.8 - i * 4]], 0.12, F.bark, 6, 6), 0.8)),
    ...Array.from({ length: 5 }, (_, i) => pa(lian([0, 0, 0], [0.2, -2.2 - slump(i, 3) * 1.4, 0.2], 0, 0.06, 5, i), sx + (i % 2 ? 0.55 : -0.55), sy - 0.5, -42.6 - i * 3.6)),
  ]), 0, 0, 0);
  const krans: G[] = [];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const a = (i / 9) * P * 2 + k * 0.35, R = 0.72 + k * 0.32, e = a + 1; krans.push(kantad(ror([[Math.cos(a) * R, Math.sin(a) * R, k * 0.1], [Math.cos((a + e) / 2) * (R + 0.16), Math.sin((a + e) / 2) * (R + 0.16), 0.16], [Math.cos(e) * R, Math.sin(e) * R, -0.05]], 0.13, i % 2 ? F.bark : k % 2 ? F.barkmork : '#a9764f', 5, 6), 0.7)); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * P * 2; krans.push(pa(lov(0.34, i, 0.8, undefined, 1), Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0)); }
  fast.stort.lagg(ihop(krans), sx, sy + 0.62, KLIPPA.b1 - 1.2);
  // Jättenäckrosen under gungan, och små runt om.
  let gungat: V3 | null = null;
  const G2 = gunga.d, ros = tva.lagg(vy, nackrosblad(2.5, 1, true), G2.nackros[0], -1.12, G2.nackros[2]);
  for (let i = 0; i < 16; i++) { const z = i < 6 ? -43 - i * 2.7 : i < 12 ? -68 - (i - 6) * 2.4 : -15.5 - (i - 12) * 2.2, x = (i % 2 ? 1 : -1) * (7.6 + slump(i, 5) * 7); fast.pynt.lagg(nackrosblad(0.8 + slump(i, 6) * 0.6, i, i % 3 === 0), x, -1.12, z, slump(i, 7) * 6); }
  const ihopring = new Taktring(1.5, 'alla'), gungknapp = [knappover(vy, 'skall', 0, 0, 0, 0.72), knappover(vy, 'klibb', 0, 0, 0, 0.72)];
  vy.rot.add(ihopring.g);
  tva.bygg(vy, -62, 48);
  vy.grepp.set('grenen', () => { const [x, z] = kran.ande; return { p: [x, gren.position.y + Math.sin(gren.rotation.x) * K.arm * 1, z] as const, r: 0.17, ut: 0.4 }; });
  let studs = 9, hall = 0;
  return {
    rita(_bild, t, dt) {
      const nara1 = nara(vy, 12, -26, 40, 20), nara2 = nara(vy, -36, -84, 44, 12);
      mamma.rita(0, 0, 0, 0, t, nara1);
      snoren.g.visible = nara1 || nara2;
      snoren.borja();
      if (nara1) {
        const [hx, hy, hz] = kran.hjassa, iv = kran.huvud + P, van = kran.pa !== null;
        // Den tittar på klasen med stora ögon och gapar efter den så länge pinnen far iväg, och mumsar när den har hunnit fram.
        const efter = klam(Math.abs(kran.vinkel - kran.huvud) / 0.12);
        mamma.tugg = mot(mamma.tugg, efter < 0.4 ? 1 : 0, 3, dt);
        mamma.gap = mot(mamma.gap, efter, 5, dt);
        mamma.blund = mot(mamma.blund, efter > 0.3 ? -0.1 : 0.12, 5, dt);
        mamma.nick = Math.sin(t * 0.9) * 0.03;
        mamma.rita(hx, hy + Math.sin(t * 1.3) * (van ? 0 : 0.05), hz, iv, t);
        // Klasen hänger under pinnen och får aldrig släpa i marken.
        gren.rotation.set(-Math.atan2(Math.max(2.1, hy + 0.9) - 1.3, K.lov), kran.vinkel, 0);
        lovruska.rotation.x = -gren.rotation.x;
        lovruska.rotation.z = Math.sin(t * 1.4) * 0.06 + (kran.vinkel - kran.huvud) * 2;
        const [ax, az] = kran.ande;
        varv.g.position.set(ax, 0.03, az);
        varv.rita(t, dt, !kran.framme && !kran.haller, Math.hypot(H[stor].x - ax, H[stor].z - az) < 1.4, kran.haller);
        uppknapp.g.position.set(hx, hy + 1.5, hz);
        uppknapp.rita(t, dt, !van && !kran.framme && (kran.upp < 0.1 || kran.upp > 0.9) && H[liten].y < 6, Math.hypot(H[liten].x - hx, H[liten].z - hz) < 2.2);
        const f = kran.fall, g = darr(kran.gungar, 7, 1.2) * 0.3, [mx, my, mz] = K.melon;
        melon.visible = f < 1;
        melon.position.set(mx + g * 1.4, my - f * f * (my + 0.6), mz + g * 0.5);
        melon.rotation.set(0, t * 0.2, g);
        if (f === 0) snoren.lagg(rA.set(mx, my + 2.2, mz), rB.set(melon.position.x, my + 1.5, melon.position.z), 0);
        melonknapp.rita(t, dt, f === 0 && kran.skallen < N.kran.skall && H[liten].y > 3 && H[liten].z < -22 && !H[liten].ombord, Math.hypot(H[liten].x - mx, H[liten].z - mz) < 6);
        halvor.forEach((q, n) => { q.visible = f >= 1; const upp = klam((kran.framme ? 1 : 0) + 0); q.position.y = mot(q.position.y, 0.3 * upp - 4 * (1 - upp) + Math.sin(t * 1.4 + n * 2) * 0.04, 5, dt); q.rotation.set(Math.sin(t * 1.1 + n) * 0.03, n * 2, Math.sin(t * 0.9 + n * 3) * 0.03); });
      }
      morfar.rita(0, 0, 0, 0, t, nara2);
      jatten.rita(0, 0, 0, 0, t, nara2);
      if (nara2) {
        studs += dt;
        const rider = skallra.pa !== null && H[skallra.pa].ombord === 'hals', n = skallra.frukt, blot = klam((1.2 - skallra.y) / 1.2);
        // Huvudet pekar mot frukterna. Ju tyngre det blir desto mer blundar det.
        morfar.blund = mot(morfar.blund, rider && skallra.nr ? 0.12 + blot * 0.6 : 0.16, 6, dt);
        morfar.nick = mot(morfar.nick, rider ? -0.1 + blot * 0.35 : 0, 5, dt);
        morfar.rita(skallra.x, skallra.y, skallra.z, -P / 2 + 0.35, t);
        const [vx, vy2, vz] = S.platser[0];
        pahuvudet.g.position.set(vx, vy2 + 1.7, vz);
        pahuvudet.rita(t, dt, !skallra.klar && !rider && skallra.nr === 0, Math.hypot(H[stor].x - vx, H[stor].z - vz) < 3);
        frukter.forEach((q, i) => {
          const [x, y, z] = S.frukter[i], g = darr(skallra.skallrade[i], 16, 2.4) * 0.5;
          q.position.set(x + g * 0.8, y + Math.abs(g) * 0.2, z);
          q.rotation.set(0, t * 0.3 + i, g * 1.4);
          q.scale.setScalar(1 + (i === n && rider && !skallra.klar ? 0.08 * Math.sin(t * 5) + 0.08 : 0));
          snoren.lagg(rA.set(x, y + 4.25, z), rB.set(q.position.x, q.position.y + 0.8, z), 0);
        });
        const pag = rider && !skallra.klar, [fx, fy, fz] = S.frukter[n];
        takt.g.position.set(fx, fy, fz + 0.75);
        motkameran(takt.g);
        takt.rita(dt, pag, 1 - skallra.fas / skallra.takt, skallra.bra ? skallra.skallrade[n] : 9);
        skallknapp.g.position.set(fx, fy - 1.35, fz + 0.4);
        skallknapp.rita(t, dt, pag, skallra.ifran < 0.26 && Math.hypot(H[liten].x - fx, H[liten].z - fz) < 3.6);
        // Gungan.
        // När hundarna har hoppat av gungar huvudet hem igen i sin egen takt.
        const bada = gunga.lage === 'gungar', exakt = !gungat || bada || gunga.lage === 'lyfter' || gunga.pa[0] || gunga.pa[1], mal = gunga.hjassa;
        gungat = gungat && !exakt ? (gungat.map((q, k) => mot(q, mal[k], 2.4, dt)) as V3) : mal;
        const [gx, gy, gz] = gungat;
        jatten.luta = mot(jatten.luta, bada ? -gunga.fram * 0.42 : 0, 9, dt);
        jatten.nick = gunga.lage === 'vilar' ? Math.sin(t * 0.8) * 0.03 : 0;
        jatten.blund = mot(jatten.blund, bada && gunga.ut > 0.7 ? 0 : 0.2, 4, dt);
        jatten.rita(gx, gy, gz, 0.16, t);
        hall = mot(hall, +gunga.nu, 14, dt);
        ihopring.g.position.set(gx, gy + 2, gz);
        motkameran(ihopring.g, 1);
        ihopring.rita(dt, bada && gunga.ut > 0.55, klam((gunga.fram / N.gunga.ut) * 0.5 + 0.5));
        gungknapp.forEach((k, i) => { const h = H[i ? stor : liten]; k.g.position.set(gx + (i ? 0.9 : -0.9), gy + 1.9, gz); k.rita(t, dt, gunga.lage === 'vilar' && !gunga.pa[i ? stor : liten] && h.z < -58, Math.hypot(h.x - gx, h.z - gz) < 2.8); });
        ros.position.y = -1.12 - Math.max(0, darr(studs, 9, 3)) * 0.5 + Math.sin(t) * 0.03;
        ros.scale.setScalar(1 + darr(studs, 9, 3) * 0.12);
      }
      snoren.klar();
    },
    handelse(_q, h) {
      if (h.typ === 'dino:klyvs') { for (const [x, z] of K.halvor) vy.plask(x, z, 1.4); vy.puff(h.x, 0.4, h.z, '#ff8f9a', 16, 5); }
      else if (h.typ === 'dino:melon') vy.puff(h.x, h.y - 0.4, h.z, '#bfe87a', 8, 3);
      else if (h.typ === 'dino:skallra') vy.puff(h.x, h.y, h.z, '#8fd0ff', 9, 4);
      else if (h.typ === 'dino:nackros') (studs = 0), vy.plask(h.x, h.z, 0.9);
      else if (h.typ === 'dino:flyger') vy.puff(h.x, h.y, h.z, '#fff3d6', 14, 6);
    },
  };
}
const rA = new THREE.Vector3(), rB = new THREE.Vector3();
/** Ett näckrosblad med ett jack och kanske en blomma. */
export function nackrosblad(r: number, fro = 0, blomma = false): G {
  const d = [kantad(farga(new THREE.CylinderGeometry(r, r * 0.97, 0.12, 26, 1, false, 0.28, P * 2 - 0.5), (x, y, z) => (y < 0 ? '#2f7d4a' : Math.hypot(x, z) > r * 0.9 ? '#b9dc6a' : Math.sin(Math.atan2(z, x) * 11) > 0.9 ? '#8fcb5a' : '#59ae52')))];
  if (blomma) d.push(pa(jatteblomma(0.12, r * 0.42, fro % 2 ? F.rosa : F.vit, F.gul, 8, 0.75), -r * 0.45, 0.06, -r * 0.3));
  return ihop(d);
}
