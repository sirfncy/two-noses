import * as THREE from 'three';
import { INST } from '../../installningar';
import { HALLEN, HINDER, REMSOR, type Flygturen } from '../../regler/kontor/flygning';
import { klam } from '../../regler/kontor/grund';
import { MAGEN } from '../../regler/kontor/garnet';
import type { KungKatt } from '../../regler/kontor/katten';
import { CHEFEN, UTGANG, type Kattkropp, STOLEN } from '../../regler/kontor/kattkropp';
import { HYLLOR } from '../../regler/kontor/raseriet';
import { FLAKT } from '../../regler/kontor/flakten';
import { HISS } from '../../regler/kontor/hissen';
import { SJON } from '../../regler/kontor/kaffet';
import { PORTAR } from '../../regler/kontor/stolsracet';
import { BORDET } from '../../regler/kontor/lampor';
import { TEJPEN } from '../../regler/kontor/tassarna';
import { kontoret } from '../../regler/kontoret';
import type { Varld } from '../../regler/varld';
import { dimma, ladan, lyktor } from '../former';
import type { Bilden } from '../kapitelvy';
import type { Varldsvy } from '../varldsvy';
import { dagen } from './rum';

/** Ljuset genom kapitlet: morgon på trottoaren, mitt på dagen i landskapet, eftermiddagsguld i ljusgården och skymning i den sista korridoren. Allt glider med hundarna, så att inget byts tvärt. */
interface Stund { z: number; dis: string; upp: string; ner: string; luft: number; solf: string; sol: number; kvall: number; /** Solfläckarna på golvet. */ flack: number }
const STUNDER: Stund[] = [
  { z: -78, dis: '#cfdfec', upp: '#f4f8ff', ner: '#b3b9c6', luft: 1.45, solf: '#fff0d2', sol: 2.15, kvall: 0, flack: 1 },
  { z: -114, dis: '#cfdfec', upp: '#f4f8ff', ner: '#b3b9c6', luft: 1.45, solf: '#fff0d2', sol: 2.15, kvall: 0, flack: 1 },
  { z: -125, dis: '#8f9dc4', upp: '#dfe4ff', ner: '#8f8fb4', luft: 1.3, solf: '#ffeccc', sol: 1.7, kvall: 0.05, flack: 1 },
  { z: -134, dis: '#a9b8d8', upp: '#e4e8ff', ner: '#9a9abc', luft: 1.35, solf: '#ffeccc', sol: 1.8, kvall: 0.05, flack: 1 },
  { z: -169, dis: '#d3e3ef', upp: '#f4f8ff', ner: '#b3b9c6', luft: 1.45, solf: '#fff0d2', sol: 2.15, kvall: 0.1, flack: 1 },
  { z: -210, dis: '#dbe6ee', upp: '#f6f6fa', ner: '#b9b7c2', luft: 1.42, solf: '#ffe9c2', sol: 2.15, kvall: 0.2, flack: 1 },
  { z: -224, dis: '#f1dcc4', upp: '#fff0dc', ner: '#c4a9a4', luft: 1.35, solf: '#ffd193', sol: 2.3, kvall: 0.45, flack: 1.35 },
  { z: -349, dis: '#eec7a8', upp: '#ffe6cf', ner: '#b797a4', luft: 1.3, solf: '#ffc27c', sol: 2.3, kvall: 0.62, flack: 1.5 },
  { z: -374, dis: '#c79aa8', upp: '#e6cfe0', ner: '#8a7396', luft: 1.2, solf: '#ffb380', sol: 1.5, kvall: 0.9, flack: 0.6 },
  { z: -386, dis: '#8a7fae', upp: '#cdc6f0', ner: '#6d5f8a', luft: 1.12, solf: '#ffcf9a', sol: 1.05, kvall: 1, flack: 0 },
  { z: -400, dis: '#5f5688', upp: '#c2b9ea', ner: '#5d5080', luft: 1.05, solf: '#ffcf9a', sol: 0.95, kvall: 1, flack: 0 },
  { z: -412, dis: '#1d1834', upp: '#aaa3da', ner: '#433a68', luft: 0.98, solf: '#ffcf9a', sol: 0.85, kvall: 1, flack: 0 },
];
const [c0, c1] = [new THREE.Color(), new THREE.Color()], DISET = new THREE.Color(STUNDER[0].dis);
let nu = -1e9;
/** Var i kapitlet ljuset är. Andra delar kan läsa det, till exempel hissen som har sin egen kväll. */
export const stund = { z: 0 };

let snoar = 0;
export function ljuset(vy: Varldsvy, bild: Bilden, dt: number) {
  const H = vy.v.hundar, mitt = (H[0].z + H[1].z) / 2;
  // Efter en teleport, som när man börjar vid en vattenskål, gäller det nya ljuset direkt.
  nu = Math.abs(nu - mitt) > 16 ? mitt : nu + (mitt - nu) * Math.min(1, dt * 3);
  stund.z = nu;
  let i = 0;
  while (i < STUNDER.length - 2 && nu < STUNDER[i + 1].z) i++;
  const [a, b] = [STUNDER[i], STUNDER[i + 1]], f = Math.max(0, Math.min(1, (a.z - nu) / (a.z - b.z))), m = (q: 'luft' | 'sol' | 'kvall' | 'flack') => a[q] + (b[q] - a[q]) * f, farg = (q: 'dis' | 'upp' | 'ner' | 'solf') => c0.set(a[q]).lerp(c1.set(b[q]), f);
  bild.luft.color.copy(farg('upp'));
  bild.luft.groundColor.copy(farg('ner'));
  bild.luft.intensity = m('luft');
  bild.sol.color.copy(farg('solf'));
  bild.sol.intensity = m('sol');
  const dis = farg('dis'), fog = bild.scen.fog as THREE.Fog;
  // Snöstormen: diset blir vitt och kommer nära. När fläkten stängs av lättar det, och ljusgården syns.
  const F = kontoret(vy.v).flakt, snar = F.fart * Math.max(0, Math.min(1, (FLAKT.z + 24 - nu) / 7)) * Math.max(0, Math.min(1, (nu - FLAKT.z + 7) / 4));
  snoar += (snar - snoar) * Math.min(1, dt * 1.6);
  if (snoar > 0.01) {
    dis.lerp(c1.set('#f1f5fb'), snoar * 0.85);
    fog.near = dimma.nara.value -= snoar * 7;
    fog.far = dimma.langt.value -= snoar * 15;
  }
  dimma.farg.value.copy(dis);
  fog.color.copy(dis);
  // Kullarna längst bort är målade i morgonens dis. De byter färg med det, annars lyser de som en ljus ruta bakom allt under skrivbordet.
  ((vy.fjarran.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setRGB(dis.r / DISET.r, dis.g / DISET.g, dis.b / DISET.b);
  (bild.scen.background as THREE.Color).copy(dis);
  dagen.kvall.value = m('kvall');
  dagen.sol.value = m('flack');
  // Mörkret under skrivbordet.
  if (nu > -214) (ladan.value.set(0, BORDET.z0 + 0.6, 99, 0.7)), (lyktor.slut.value = BORDET.z1 - 0.2);
  else ladan.value.w = 0;
  lyktor.mjuk.value = 1;
}

/** Kameran: lägre hos papegojan, så att den syns från båda sidor om glaset, och nära golvet när de går in under skrivbordet, som annars skulle skymma dem. */
type Lage = [z: number, hojd: number, titt: number, bort: number, mer?: number];
const BORD: Lage[] = [[-43, 0.68, 0, 0], [-49, 0.55, 1.1, -0.6], [-57, 0.55, 1.1, -0.6], [-63, 0.58, 0.9, -1.2], [-69, 0.6, 0.7, -1.2], [-75, 0.56, 0.8, 0.6], [-82, 0.58, 0.6, 1], [-86.5, 0.9, 0.5, -0.5], [-90.5, 0.88, 0.4, -0.5], [-96, 0.68, 0, 0], [-101, 0.68, 0, 0], [-109, 0.62, 0.7, 0], [-118, 0.5, 1.9, 0], [-124, 0.44, 1.6, 0], [-137, 0.44, 0.9, 0], [-144, 0.62, 0.3, 0], [-158, 0.68, 0.1, -0.4], [-169, 0.66, 0.2, 0], [-174, 0.68, 0, 0], [-322, 0.68, 0, 0], [-328, 0.5, 0.5, -1], [-335, 0.5, 0.5, -1], [-341, 0.68, 0, 0], [-344, 0.68, 0, 0], [-349, 0.92, -0.1, -1.4], [-357, 0.92, -0.1, -1.4], [-362, 0.68, 0, 0]];
/** Den sista korridoren: tätt bakom dem när de tittar in i mörkret, och sedan längre bort och högre upp för varje trappsteg. */
const KORRIDOR: Lage[] = [[-396, 0.68, 0, 0, 0], [-407.5, 0.66, 0.2, 0, 8], [-412, 0.5, 1, -2.2, 26], [-416, 0.37, 1.25, -3.2, 38], [-418, 0.38, 1.3, -2.8, 38], [-422, 0.6, 0.5, 0.4, 24], [-427, 0.72, 0, 1.6, 14], [-435, 0.76, -0.1, 2.2, 12], [-445, 0.74, -0.1, 2, 12], [-452, 0.76, 0, 3, 12], [-459, 0.7, 0.2, 1.6, 16], [-467, 0.6, 0.8, 0.4, 24], [-474, 0.66, 0.5, 0.6, 20], [-480, 0.5, 1.3, -1.2, 20], [-492, 0.5, 1.3, -1.2, 20], [-498, 0.62, 0.5, 0.4, 20], [-504, 0.62, 0.6, 2, 20], [-512, 0.62, 0.6, 1, 20], [-518, 0.62, 0.9, 0.5, 18], [-572, 0.72, 0.4, -3.2, 18], [-582, 0.6, 0.9, -1, 18], [-967, 0.6, 1.3, 2.4, 16], [-975, 0.62, 1.5, 3.4, 12], [-983, 0.58, 2, 4.4, 10], [-991, 0.5, 2.7, 4.8, 8], [-996, 0.48, 2.8, 4.8, 8]];
/** Läget där hundarna är nu, mellan två rader. Null: som vanligt. */
function laget(v: Varld) {
  const z = (v.hundar[0].z + v.hundar[1].z) / 2, K = z < KORRIDOR[0][0] ? KORRIDOR : BORD;
  if (K === BORD && (z > K[0][0] || z < K[K.length - 1][0])) return null;
  let i = 0;
  while (i < K.length - 2 && z < K[i + 1][0]) i++;
  const [a, b] = [K[i], K[i + 1]], f = Math.max(0, Math.min(1, (a[0] - z) / (a[0] - b[0])));
  return (n: 1 | 2 | 3 | 4) => (a[n] ?? 0) + ((b[n] ?? 0) - (a[n] ?? 0)) * f;
}
/** Flygturen: hur lågt och hur högt kameran får vara där den är, så att den följer med under bjälkarna, in under skrivbordet, genom tejprullen och över häcken. */
const HOJDEN: [z: number, lagst: number, hogst: number][] = [[-230, 3, 11], [-252, 3, 9.5], [-260, 2, 3.5], [-275, 2, 3.5], [-279.5, 3.2, 6], [-288, 3.2, 6], [-295, 5.6, 9.6], [-299, 6.3, 11], [-305, 6.3, 11], [-330, 3.4, 11]];
const RULLE = HINDER.find((h) => h.typ === 'rulle')!;
function flygkameran(f: Flygturen) {
  // Den ligger lite efter i sina rörelser, så den siktar en bit framåt. I dykningen går den högre, så att hundarna syns ovanpå planet. När de har landat står den still.
  const nere = f.fas === 'fast', fz = nere ? REMSOR.z + 1.4 : f.z, fy = nere ? 0.4 : f.y, bort = f.fas === 'flyger' ? 0.4 : 1.2, a = 12.5 + bort, brant = f.fas === 'dyker' ? 0.5 + 0.35 * klam(f.tid / 0.45, 0, 1) : 0.5, kz = fz + a - 2.4, n = Math.max(0, HOJDEN.findIndex((_, i) => i === HOJDEN.length - 2 || kz > HOJDEN[i + 1][0])), [p, q] = [HOJDEN[n], HOJDEN[n + 1]], t = klam((p[0] - kz) / (p[0] - q[0]), 0, 1);
  const y = klam(fy + a * brant, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t), inne = klam(4 - Math.abs(kz - RULLE.z), 0, 1);
  // Där den måste ligga lågt går den lite åt sidan, så att den lilla på nosen syns bredvid den stora.
  const lag = klam((fy + a * brant - y) / 3, 0, 1), x = klam(f.x - 1.7 * lag, -4.6, 4.6), rx = RULLE.typ === 'rulle' ? RULLE.x / 0.85 : 0;
  return { x: x + (klam(x, rx - 1.7, rx + 1.7) - x) * inne, y: fy, z: fz, hojd: (y - fy) / a, titt: 0.35, bort };
}
type Punkt = readonly [x: number, y: number, z: number];
/** Var kameran står, och hur brant den tittar ner (radianer). */
interface Pose { x: number; y: number; z: number; lut: number }
const HALV = Math.tan(Math.PI / 10), I_SIDLED = 6.5;
/** Kameran så nära det går, med alla punkterna i bild. `narmast` är hur nära den närmaste punkten får komma, och `kant` hur stor del av bilden som är fri runt om. Den går aldrig längre åt sidan än `I_SIDLED`, så att den är kvar mellan väggarna, utan backar i stället. */
function rama(punkter: readonly Punkt[], lut: number, narmast: number, kant: number): Pose {
  const s = Math.sin(lut), c = Math.cos(lut);
  const spann = (p: readonly { hur: number; djup: number }[], k: number, kam: number) => {
    let djup = kam;
    for (const q of p) for (const r of p) djup = Math.min(djup, (q.djup + r.djup - (q.hur - r.hur) / k) / 2);
    return djup;
  };
  const upp = punkter.map(([, y, z]) => ({ hur: y * c - z * s, djup: -y * s - z * c })), sida = punkter.map(([x], i) => ({ hur: x, djup: upp[i].djup })), ku = HALV * (1 - 2 * kant), ks = (HALV * (1 - 2 * kant) * innerWidth) / innerHeight;
  // Hur långt fram längs blicken kameran får stå, och sedan mitt emellan det som ska synas.
  let djup = spann(sida, ks, spann(upp, ku, Math.min(...upp.map((q) => q.djup)) - narmast));
  const mitt = (p: readonly { hur: number; djup: number }[], k: number) => (Math.max(...p.map((q) => q.hur - k * (q.djup - djup))) + Math.min(...p.map((q) => q.hur + k * (q.djup - djup)))) / 2;
  const x = klam(mitt(sida, ks), -I_SIDLED, I_SIDLED);
  djup = Math.min(djup, ...sida.map((q) => q.djup - Math.abs(q.hur - x) / ks));
  const hojd = mitt(upp, ku);
  return { x, y: hojd * c - djup * s, z: -hojd * s - djup * c, lut };
}
/** Som `rama`, men aldrig högre upp än `HOGST`. Går någon långt bort tittar den mindre brant i stället, annars blir hundarna pyttesmå. */
const HOGST = 16.5;
function inunder(punkter: readonly Punkt[], lut: number, narmast: number, kant: number): Pose {
  let bast = rama(punkter, lut, narmast, kant);
  if (bast.y <= HOGST) return bast;
  for (let a = 0, b = lut, n = 0; n < 9; n++) { const m = (a + b) / 2, r = rama(punkter, m, narmast, kant); if (r.y > HOGST) b = m; else (a = m), (bast = r); }
  return bast;
}
/** Hundarnas fart, lite utjämnad. Kameran glider efter, så bilden ger plats även där hundarna är om ett ögonblick. */
const farten = [0, 1].map(() => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }));
function mat(v: Varld, dt: number) {
  farten.forEach((f, i) => {
    const h = v.hundar[i], hopp = Math.hypot(h.x - f.x, h.y - f.y, h.z - f.z) > 25 * Math.max(dt, 0.02), m = Math.min(1, dt * 9);
    for (const [n, w] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']] as const) (f[w] = hopp ? 0 : dt > 0 ? f[w] + ((h[n] - f[n]) / dt - f[w]) * m : f[w]), (f[n] = h[n]);
  });
}
/** En hund, med plats för öronen och svansen. */
const hela = (v: Varld, i: 0 | 1): Punkt[] => { const { x, y, z } = v.hundar[i], q = v.typer[i].kropp, r = q.radie * 1.6, f = farten[i], s = 0.24; return [[x - r, y, z], [x + r, y, z], [x, y + q.hojd * 1.15, z], [x + f.vx * s, Math.max(0, y + f.vy * s * 0.5), z + f.vz * s]]; };
/** Bilderna i kampen mot katten: vad som ska synas utom hundarna, hur brant, hur nära och hur mycket luft runt om. */
const SKOTT = {
  // Han sover längst in. Kameran står i dörröppningen strax över hundarna, så att han tornar upp sig bakom dem.
  in: () => [[[-3, 12.2, CHEFEN.z0 - 31], [3, 12.2, CHEFEN.z0 - 31]], 0.08, 8, 0.09],
  // Tassarna smäller: lågt framifrån, med båda tejpbitarna.
  tassar: () => [[[-3, 12.4, CHEFEN.z0 - 31], [3, 12.4, CHEFEN.z0 - 31], [TEJPEN.x[0] - 2.4, 0, TEJPEN.z + 1.4], [TEJPEN.x[1] + 2.4, 0, TEJPEN.z + 1.4]], 0.17, 12, 0.11],
  // Han står på golvet.
  star: (k) => [[[k.x - 2.4, 9.6, k.z + 3], [k.x + 2.4, 9.6, k.z + 3]], 0.44, 14, 0.12],
  // Han vrålar och en bokhylla välter: hela han, lamporna och platsen där den slår i golvet.
  ras: (k, { ras: R }) => { const n = Math.min(R.nr, HYLLOR.length - 1), { s, z } = HYLLOR[n]; return [[[k.x - 3, k.y + 10.4, k.z + 2], [k.x + 3, k.y + 10.4, k.z + 2], [s * 12.2, 7.4, z], [s * 11.4, 0, z + 2.6], [s * 4.6, 0, z + 3.4]], 0.27, 12, 0.07]; },
  // Den lilla springer runt honom med garnet: snett uppifrån, så att man ser att det är en hund som springer. Bakom honom syns den i hålet.
  traden: (k, { garn: G }) => { const v = Math.atan2(G.nystan.x - k.x, G.nystan.z - k.z) + (G.bar ? Math.sign(G.summa || 1) * 0.55 : 0); return [[[G.nystan.x, 0.4, G.nystan.z], [G.ande.x, 0.4, G.ande.z], [k.x, 7.4, k.z + 2], [k.x + Math.sin(v) * 7.6, 2.4, k.z + Math.cos(v) * 7.6]], 0.64, 14, 0.1]; },
  // På magen. Bilden vidgas redan innan de når så högt.
  magen: (k, { garn: G }) => { const topp = G.studs.flyger > 0 ? MAGEN.y + INST.kontor.katten.mage.kast[Math.max(0, G.niva - 1)] + 2 : 9.4; return [[[k.x - 2.6, topp, k.z - (G.niva === 3 ? 5.9 : 2)], [k.x + 2.6, 9.4, k.z - 5.9], [k.x, 3, k.z + 3]], 0.42, 12, 0.1]; },
  // De rutschar ner på golvet framför honom.
  ner: (k) => [[[k.x - 4.4, 0, k.z + 9.6], [k.x + 4.4, 0, k.z + 9.6], [k.x, 9.4, k.z - 3]], 0.44, 14, 0.12],
  // Han jagar pricken: hundarna, pricken och hela honom, ända upp till kronan. Hoppar han upp i stolen följer bilden med uppåt.
  jakten: (k, { laser: L }) => { const topp = k.y + 8.4 + 1.9 * Math.min(1, k.y / STOLEN.sits); return [[[L.prick.x, 0.2, L.prick.z], [k.x - 2.8, topp, k.z + 1], [k.x + 2.8, topp, k.z + 1]], 0.56, 15, 0.09]; },
  // Kronan flyger, och han går och öppnar dörren.
  slutet: (k) => [[[k.x - 2.4, 11, k.z + 2], [k.x + 2.4, 11, k.z + 2], [UTGANG.x - 2.5, 5, UTGANG.z], [UTGANG.x + 2.5, 5, UTGANG.z]], 0.3, 12, 0.12],
} satisfies Record<string, (k: Kattkropp, q: KungKatt) => [Punkt[], number, number, number]>;
type Skott = keyof typeof SKOTT;
function skottet(q: KungKatt): Skott {
  const G = q.garn, L = q.laser;
  if (q.del < 1) return 'in';
  if (q.ras.pa) return 'ras';
  if (q.del === 1) return 'tassar';
  if (q.del === 2) return G.lage === 'trad' ? 'traden' : G.lage === 'biten' ? 'ner' : G.lage === 'valter' || G.lage === 'mage' ? 'magen' : 'star';
  if (q.del === 3) return L.lage === 'reser' ? 'ner' : L.lage === 'yr' || L.lage === 'glider' || L.lage === 'ruskar' ? 'star' : 'jakten';
  return 'slutet';
}
/** Bilderna som visas just nu, den nyaste sist, och hur långt bytet till den har kommit. Båda följer hundarna hela tiden, så att de är i bild även mitt i ett byte. */
const byten: { skott: Skott; f: number }[] = [];
let stegNr = 0;
const BAKAT = 16, BYTET = 0.95;
/** Hos chefen: hundarna och det de har att göra med är alltid med. */
function kattkameran(v: Varld) {
  const { katt: q, final } = kontoret(v), [a, b] = v.hundar;
  // Den börjar följa med redan när dörren går upp, för hundarna faller fort från handtaget ner på golvet där inne.
  if (Math.max(a.z, b.z) > (final.oppen && Math.min(a.y, b.y) > 3 ? CHEFEN.z0 + 4 : CHEFEN.z0 - 1.5) && !q.del) return void (byten.length = 0);
  const nu = skottet(q), dt = (v.stegNr - stegNr) / 60;
  stegNr = v.stegNr;
  if (dt < 0 || dt > 0.5) byten.length = 0;
  mat(v, Math.max(0, Math.min(0.1, dt)));
  if (byten.at(-1)?.skott !== nu) byten.push({ skott: nu, f: byten.length ? 0 : 1 });
  // På väg ner från handtaget är golvet där de landar med hela tiden. Så länge de är kvar i dörren står boktrappan framför det.
  const bada = [...hela(v, 0), ...hela(v, 1)], ner = !q.del && final.sedan < 2 && Math.max(a.z, b.z) < CHEFEN.z0 + 0.4 ? 1.4 : 0, p: Pose = { x: 0, y: 0, z: 0, lut: 0 };
  if (ner) bada.push([-ner, 0, CHEFEN.z0 - 4], [ner, 0, CHEFEN.z0 - 4]);
  byten.forEach((s, i) => {
    s.f = Math.min(1, s.f + Math.max(0, dt) / BYTET);
    const [punkter, ...hur] = SKOTT[s.skott](q.kropp, q), r = inunder([...bada, ...punkter], ...hur), f = i ? s.f * s.f * (3 - 2 * s.f) : 1;
    for (const n of ['x', 'y', 'z', 'lut'] as const) p[n] += (r[n] - p[n]) * f;
  });
  while (byten.length > 1 && byten[1].f >= 1) byten.shift();
  // Avståndet bakåt är alltid detsamma, så att den glider jämnt.
  const smal = Math.max(1, (1.35 * innerHeight) / innerWidth), isar = Math.max(0, Math.hypot(a.x - b.x, (a.z - b.z) * 1.5) - 6) * 0.75;
  return { x: p.x / 0.93, y: 0, z: p.z - BAKAT, bort: BAKAT / smal - 12.5 - isar, hojd: p.y / BAKAT, titt: p.y - 0.9 - (BAKAT + 3.2) * Math.tan(p.lut), mer: 10 };
}
export function kameran(v: Varld) {
  const hos = kattkameran(v);
  if (hos) return hos;
  const { race, hiss: H, final: F, flyg, vikning, las, fagel, halslag, rorpost } = kontoret(v);
  // I rörposten följer den med genom hela varvet.
  if (rorpost.plats.every((p) => p === 'roret')) return { x: (v.hundar[0].x + v.hundar[1].x) * 0.38, y: (v.hundar[0].y + v.hundar[1].y) / 2, z: Math.max(-172, Math.min(-159, (v.hundar[0].z + v.hundar[1].z) / 2)), hojd: 0.26, titt: 0, bort: 1.6 };
  if (flyg.fas === 'flyger' || flyg.fas === 'dyker' || flyg.fas === 'fast') return flygkameran(flyg);
  // Lite högre upp när de viker, så att hela strecket syns, och när fläkten rullar fram bakom planet.
  if (flyg.fas === 'andas') return { x: 0, z: -224.2, hojd: 0.92, titt: -0.3, bort: 1.6 };
  if (vikning.ligger || (vikning.klar && !flyg.klar && v.hundar.every((h) => h.z < -216))) return { hojd: 0.86, titt: 0, bort: 0.4 };
  // I hissen: lågt bakom hundarna, med blicken ut genom glaset. När våningen kommer ner går den tillbaka.
  if (H.aker) return H.tid < INST.kontor.hiss.tid - 2.4 ? { x: Math.sin(H.tid * 0.24) * 0.9, y: 0, z: HISS.z, hojd: 0.27, titt: 1.2, bort: -1.5 } : { x: 0, y: 0, z: HISS.z };
  // Vid låset: lågt och rakt framifrån, så att hela urverket syns ovanför den stora. Har någon ramlat ner följer den med dit. I helikoptern på väg hit är de också högt upp, men långt därifrån.
  if ((las.inne || las.del === 0) && v.hundar.every((h) => h.y > 5.5 && h.z < -975)) return { x: 0.1, y: 6.3, z: -993.4, hojd: 0.26, titt: 2.25, bort: -0.7 };
  // I racet ligger den lågt bakom stolen och tittar framåt, lägre under skrivborden och högre i backarna.
  if (race.fas !== 'star' && race.fas !== 'klar') {
    const under = PORTAR.reduce((b, q) => (q.typ === 'bord' ? Math.max(b, klam((q.z + 7 - race.z) / 5, 0, 1) * klam((race.z - q.z + q.d + 5) / 5, 0, 1)) : b), 0), mal = race.fas === 'mal';
    return { x: race.x * (mal ? 0.5 : 0.55), y: Math.max(0, race.y * 0.9), z: race.z - (mal ? 0 : 0.2 + race.fart * 0.22), hojd: 0.56 - under * 0.2, titt: 0.9 - under * 0.1, bort: 1.4 - under * 1.4 };
  }
  const m = laget(v);
  // Medan böckerna ska ner från den höga hyllan tittar den uppåt och lite åt höger.
  const upp = F.vagn.inne && F.bocker < 0, [a, b] = v.hundar;
  // Hos papegojan flyttar den sig lite åt höger, så att buren är med även på en gammal tv.
  const hoger = fagel.del === 1 ? klam(((a.z + b.z) / -2 - 60) / 10, 0, 1) * 1.3 : 0;
  // Efter landningen, om de är långt ifrån varandra, stannar den under flyghallens tak i stället för att titta ner på det.
  const isar = Math.max(0, Math.hypot(a.x - b.x, (a.z - b.z) * 1.5) - 6) * 0.75, langt = 12.5 + (m?.(3) ?? 0) + isar, inne = klam(((a.z + b.z) / 2 + langt - HALLEN.z1) / 3, 0, 1), hojd = m ? m(1) - (upp ? 0.05 : 0) : 0;
  const under = flyg.klar && a.z < HALLEN.z1 && b.z < HALLEN.z1 ? (Math.min(hojd, 10.6 / langt) - hojd) * inne : 0;
  // Hos hamstern flyttar den sig åt andra hållet, så att hela hjulet är med.
  const hjulet = !halslag.klar ? klam(((a.z + b.z) / -2 - 98) / 6, 0, 1) * -1.6 : 0;
  // Vid kaffesjön håller den ena i kranen medan den andra hoppar långt ut. Backade kameran för att få plats med båda skulle den hamna ovanför skrivbordet, som då täckte halva bilden. Den stannar i stället kvar under skivan och tittar ut över sjön.
  const ut = klam((Math.max(a.z, b.z) - SJON.z0 + 6) / 4, 0, 1) * klam((SJON.z0 - 1 - Math.min(a.z, b.z)) / 4, 0, 1), sjo = ut * ut * (3 - 2 * ut);
  if (m && sjo > 0) {
    const mot = (p: number, q: number) => p + (q - p) * sjo, bak = mot(langt, UNDER_BORDET.bak);
    return { x: mot((a.x + b.x) * 0.4, (a.x + b.x) * 0.36), z: mot((a.z + b.z) / 2, UNDER_BORDET.z), hojd: mot(hojd * langt, UNDER_BORDET.y) / bak, titt: mot(m(2), UNDER_BORDET.titt), bort: bak - 12.5 - isar };
  }
  return m && { hojd: hojd + under, titt: m(2) + (upp ? 1.5 : 0), bort: m(3), ...(upp ? { x: 1.6 } : hoger ? { x: (a.x + b.x) * 0.4 + hoger } : hjulet ? { x: (a.x + b.x) * 0.4 + hjulet } : {}) };
}
const UNDER_BORDET = { z: -147.6, bak: 12.4, y: 6.9, titt: 0.5 } as const;
/** I den sista korridoren syns det längre bort, så att dörren finns där redan från början. */
export const sikten = (v: Varld) => { const { race, hiss, flyg } = kontoret(v); return race.fas !== 'star' && race.fas !== 'klar' ? 22 : hiss.aker ? 0 : flyg.fas === 'flyger' ? 14 : laget(v)?.(4) ?? 0; };
