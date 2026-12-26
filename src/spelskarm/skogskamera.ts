import * as THREE from 'three';
import { INST } from '../installningar';
import { iSkogen, langsVagen, mjukt, type UgglaLage } from '../regler/skogen';
import type { Varld } from '../regler/varld';
import { SLUT } from '../varldar/bokskogen';
import { dimma } from './former';
import type { Bilden } from './kapitelvy';
import { LANDSKAP } from './landskap';
import { gryning } from './skogsmark';
import { sjunken, stammar } from './skogshimmel';
import type { Varldsvy } from './varldsvy';

/** Vart bilden tittar i bokskogen: upp längs stammarna när Kåda klättrar, upp mot ugglan, och runt henne under flygturen. */
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), LANDAR = 19.6, VAKNAR = INST.skog.uggla.vaknar;

/** Hur mycket dimman har lättat, från 0 till 1. Hennes första vingslag blåser undan den, och när de har landat lägger den sig igen. */
export const dimlatt = (u: UgglaLage) => (u.lage === 'hemma' ? 1 - mjukt(klam(u.t / 3)) : u.lage === 'flyger' ? mjukt(klam((u.t + 1.4) / 3)) : u.lage === 'vaknar' ? mjukt(klam((u.t - VAKNAR + 1.4) / 3)) : 0);

/** Så långt bakom hundarna det behöver ritas under flygturen. Bakåt tittar kameran bara mitt i turen, när månen står bakom henne. */
export const bakom = (u: UgglaLage) => (u.lage === 'flyger' && u.t > 7 && u.t < 14.5 ? 90 : 34);

/** Där bilden togs senast. Under filmerna är det långt från spelets vanliga kamera, som är den som `vy.kamera` visar medan världen läggs ut. */
export const bildplats = new THREE.Vector3();
/** Avvikelsen från spelets vanliga kamera. */
export function skogskameran(v: Varld) {
  const s = iSkogen(v), u = s.uggla, [a, b] = v.hundar, z = (a.z + b.z) / 2, y = Math.max(0, Math.min(a.y, b.y)), kl = v.hundar[v.med('klibb')];
  // Vid vattenfallet ska stocken på krönet synas när den stora drar i repet.
  const { rep, ben } = s.fall.d, kronet = kl.y < 0.5 && !v.ben.has(ben) ? mjukt(klam((6 - Math.hypot(kl.x - rep.x, kl.z - rep.z)) / 3.5)) : 0;
  if (kronet > 0) return { y: 0.7 * kronet, bort: 2.6 * kronet, titt: 1.1 * kronet };
  // Mellan rötterna i rotlabyrinten ser den ner i gångarna.
  const irr = mjukt(klam((s.irr.d.r[0] + 1.6 - z) / 3)) * (1 - mjukt(klam((s.irr.d.r[4] + 0.8 - z) / 3))) * (1 - mjukt(klam((Math.max(a.x, b.x) - s.irr.d.x[5]) / 2))) * +(Math.max(a.y, b.y) < 2);
  if (irr > 0) return { bort: -0.6 * irr, hojd: 0.68 + 0.5 * irr, mer: -4 * irr };
  // Den som är högt uppe och den som lyser nerifrån ska båda synas.
  if (kl.y > 0.05 && (s.stammar.some((q) => q.fas) || s.gangar.some((g) => g.pa[v.med('klibb')]))) return { y: Math.min(1.6, kl.y * 0.24), bort: kl.y * 0.42, titt: kl.y * 0.2 };
  // Den som har ätit lysbäret svävar högt. Då backar bilden och lyfter blicken, så att både den och vännen på marken syns.
  const svavar = s.bar.svavar, hogt = svavar === null ? 0 : mjukt(klam((v.hundar[svavar].y - 1.8) / 3.6));
  if (hogt > 0) return { y: y + 1.5 * hogt, bort: 2.2 * hogt, titt: 1.5 * hogt };
  // I labyrinten ser den ner i gångarna.
  const lab = mjukt(klam((-416 - z) / 6)) * (1 - mjukt(klam((-470 - z) / 6)));
  // I jätteträdet ser den rakt in i stammen, och följer den som är längst ner uppåt. Den stannar där tills filmen har tagit över, annars börjar filmen med ett ryck.
  if ((s.trad.fas === 'sover' || (s.trad.fas === 'vaknar' && s.trad.t < 1)) && u.lage === 'hemma' && z < -470) {
    const inne = mjukt(klam((-470 - z) / 8)), hog = Math.max(a.y, b.y), isar = Math.abs(a.y - b.y);
    return { y: y + (hog - y) * 0.45 + 0.3 * inne, bort: 3.2 * inne - 1.8 * lab + Math.max(0, isar - 2.5) * 0.9, titt: 1.5 * inne, hojd: 0.68 - 0.44 * inne + 0.62 * lab, mer: 2 * inne - 5 * lab };
  }
  // Vid havet ligger kameran lågt, så att gryningen syns vid horisonten.
  if (u.lage === 'hemma' || u.lage === 'flyger') {
    const havet = mjukt(klam((-492 - z) / 9));
    return { y: y - 4.2 * havet, bort: 1.5 * havet - 1.8 * lab, titt: 5.4 * havet, hojd: 0.68 + 0.62 * lab, mer: -5 * lab };
  }
  // I mörkret ser den lite mer rakt ner, så att vallarna aldrig skymmer stigen.
  const natt = mjukt(klam((-241.5 - z) / 3.5)) * (1 - mjukt(klam((-259 - z) / 5)));
  if (natt > 0) return { bort: -1.2 * natt, hojd: 0.68 + 0.24 * natt, mer: -6 * natt };
  const nara = mjukt(klam((-268 - z) / 15));
  return nara > 0 ? { y: y - 3.4 * nara, bort: 3 * nara, titt: 5.5 * nara } : null;
}

/** Flygturens kamera. Platserna räknas från grenen: tid, var kameran är och vad den tittar på. Före noll vaknar hon. */
const FILMEN: [t: number, kam: [number, number, number], mot: [number, number, number]][] = [
  // Hon vaknar, sträcker ut vingarna och lyfter.
  [-5, [0.4, 3.6, 14], [0, 3.6, -6.8]], [-3.7, [1.4, 2.4, 11], [0, 4.7, -6.8]], [-2.1, [0.9, 2, 11.5], [0, 5.3, -6]], [0, [-1, 1.8, 17], [0, 5.6, -1.5]], [2, [0.6, 2.4, 21], [0, 5.4, 0]],
  // Ut över kanten: rakt ner i djupet, och sedan ut åt sidan med månen bakom.
  [4, [3, 6, 21], [0, 4.4, -1]], [6, [10.5, 13, 15], [-0.5, 1.6, -6]], [7.2, [17, 10.5, 9], [-1, 3.2, -3]], [9, [22.5, 5.4, 1], [-1, 5.6, 0]], [11, [20.5, 5.4, -8], [-1, 5.2, 0]],
  // In mot gryningen och havet. Långt nog från henne att vingen aldrig fyller bilden.
  [12.1, [21, 8, 4], [-0.5, 4.6, -2]], [13.3, [16.5, 10.6, 15], [0, 3.6, -5]], [15.3, [5, 10.6, 22.5], [0, 2.8, -9]], [17.4, [0.2, 7, 17.5], [0, 2.4, -8]], [LANDAR, [0, 5.4, 14.5], [0, 2.4, -4]],
];
/** När jätteträdet vaknar: nära hjärtat, bakåt medan kronan tänds, högt över labyrinten där de gick, och ner genom kronan till havet på andra sidan. */
const VAKNAR_TRADET: [t: number, kam: [number, number, number], mot: [number, number, number]][] = [
  [0, [0.4, 14.6, -473.5], [1.9, 15.2, -487]], [1.1, [0.2, 14.8, -472.4], [2, 15.6, -487]], [2.6, [-2, 17, -459], [0.6, 15.6, -488]], [4.2, [-5, 36, -424], [0, 4, -474]], [5.4, [-3, 47, -409], [0, 0, -462]], [6.8, [1, 47, -414], [0, 0, -468]],
  [8.2, [2.5, 41, -455], [0, 6, -496]], [9.1, [1.6, 28, -476], [0, 2.4, -501]], [10.4, [0, 5.4, -486], [0, 5.4, -503]],
];
const TVAR = VAKNAR_TRADET.map(([t, p]) => [t, ...p] as const), TMOT = VAKNAR_TRADET.map(([t, , m]) => [t, ...m] as const);
const VAR = FILMEN.map(([t, p]) => [t, ...p] as const), MOT = FILMEN.map(([t, , m]) => [t, ...m] as const);

const egen = new THREE.Vector3(), egenQ = new THREE.Quaternion(), hjalp = new THREE.PerspectiveCamera(), NATT = new THREE.Color(LANDSKAP.skog.dis), DAG = new THREE.Color('#7f8fb0'), SOL = [new THREE.Color(LANDSKAP.skog.sol[0]), new THREE.Color('#ffd2ac')], LUFT = [new THREE.Color(LANDSKAP.skog.luft[0]), new THREE.Color('#ffd9cf')], MARK = [new THREE.Color(LANDSKAP.skog.luft[1]), new THREE.Color('#5f7a6a')];
/** När hon har sett dem: ner bakom hundarna så att hon tornar upp sig framför dem, och sedan med dem baklänges i vindstöten. */
function seddfilmen(u: UgglaLage, { scen, kam, hundar }: Bilden) {
  const U = INST.skog.uggla, hon = u.lage === 'hoar', f = hon ? mjukt(klam(u.t / 0.3)) : mjukt(klam(u.yr / U.yr)), med = hundar.filter((_, i) => u.med[i]).map((q) => q.f.g.position);
  if (f <= 0 || !med.length) return;
  const m = med.reduce((s, p) => s.addScaledVector(p, 1 / med.length), new THREE.Vector3()), isar = Math.max(...med.map((p) => Math.hypot(p.x - m.x, p.z - m.z))), blas = hon ? mjukt(klam((u.t - U.stot + 0.15) / 0.5)) : 1, bak = Math.max(8.4 - 0.4 * blas, isar * 1.7 + 4.5);
  egen.copy(kam.position);
  egenQ.copy(kam.quaternion);
  // Inne vid korgen är hon så nära att huvudet hamnar utanför bilden. Då backar den och tittar högre upp.
  const inpa = mjukt(klam((21 - m.z + u.u.z) / 11));
  hjalp.position.set(m.x * 0.6, 1.9 + 0.5 * blas + 0.3 * m.y, m.z + bak + 5.2 * inpa);
  hjalp.lookAt(m.x * 0.4, 3.1 - 0.5 * blas + 0.4 * m.y + 2.1 * inpa, m.z - 12);
  kam.position.lerpVectors(egen, hjalp.position, f);
  kam.quaternion.slerpQuaternions(egenQ, hjalp.quaternion, f);
  kam.fov += (4 * blas - 5 * (1 - blas)) * f;
  kam.updateProjectionMatrix();
  lattare(scen, 0.4 * f);
}
/** Skogen vaknar. Filmen slutar mjukt i den vanliga kameran, som då är på andra sidan trädet. */
function tradfilmen(vy: Varldsvy, { scen, kam }: Bilden, t: number) {
  const slut = INST.skog.trad.vaknar, f = mjukt(klam(t / 0.9)) * (1 - mjukt(klam((t - slut + 1.3) / 1.3))), p = langsVagen(TVAR, Math.min(t, slut)), m = langsVagen(TMOT, Math.min(t, slut)), z = (vy.hundpa[0].z + vy.hundpa[1].z) / 2;
  egen.copy(kam.position);
  egenQ.copy(kam.quaternion);
  hjalp.position.set(...p);
  hjalp.lookAt(...m);
  kam.position.lerpVectors(egen, hjalp.position, f);
  kam.quaternion.slerpQuaternions(egenQ, hjalp.quaternion, f);
  kam.fov += 5 * f;
  kam.updateProjectionMatrix();
  // Så här högt upp syns inga skuggor mellan stammarna, och de kostar mest av allt.
  const uppe = mjukt(klam((t - 1.4) / 1.6)) * (1 - mjukt(klam((t - slut + 1.8) / 1.8)));
  lattare(scen, uppe);
  if (uppe > 0) for (const q of vy.bitar) if (q.z < -400 && q.z > z - 90 && !q.g.userData.dolt) (q.g.visible = true), q.klipp?.(-396, z - 40, z - 14, -396, -396);
}
/** Dimman lättar: bildens avstånd flyttas utåt. */
function lattare(scen: THREE.Scene, f: number) {
  const dis = scen.fog as THREE.Fog;
  dimma.nara.value = dis.near = dis.near + (48 - dis.near) * f;
  dimma.langt.value = dis.far = dis.far + (150 - dis.far) * f;
}
/** Det som är långt bort under flygturen ritas utan kanter och skuggor. De går ändå inte att se där. */
const enkla = new Map<THREE.Object3D, THREE.Mesh[]>();
function forenkla(g: THREE.Object3D, enkel: boolean) {
  if (enkel === enkla.has(g)) return;
  if (enkel) {
    const alla: THREE.Mesh[] = [];
    g.traverse((o) => { const q = o as THREE.Mesh; if (q.isMesh && q.visible && (q.castShadow || (q.material as THREE.Material).side === THREE.BackSide)) alla.push(q); });
    for (const q of alla) q.castShadow ? (q.castShadow = false) : (q.visible = false);
    return void enkla.set(g, alla);
  }
  for (const q of enkla.get(g)!) (q.material as THREE.Material).side === THREE.BackSide ? (q.visible = true) : (q.castShadow = true);
  enkla.delete(g);
}
/** En ny värld börjar om från början. */
export const nyFilm = () => enkla.clear();
/**
 * Uppe i luften ser man långt. Allt som står nära ravinen ritas, även det som ligger bakom.
 * Det här måste komma före allt annat i bilden, så att ringar, knappar och pilar som inte behövs ännu får gömma sig igen.
 */
export function langtBort(vy: Varldsvy) {
  const u = iSkogen(vy.v).uggla;
  if (dimlatt(u) <= 0) return;
  const z = (vy.hundpa[0].z + vy.hundpa[1].z) / 2;
  for (const q of vy.bitar) if (q.z > SLUT - 8 && q.z - z < bakom(u) && z - q.z < 132) (q.g.visible = true), q.klipp?.(z + 46, z - 134, z - 64, z - 27, z + 46);
}
/** Flyttar kameran under flygturen, och låter natten bli morgon. */
export function skogsfilmen(vy: Varldsvy, bild: Bilden) {
  const { scen, kam, sol, luft } = bild;
  const u = iSkogen(vy.v).uggla, nar = u.nar(vy.andel), z = (vy.hundpa[0].z + vy.hundpa[1].z) / 2, T = u.lage === 'vaknar' ? nar.t - VAKNAR : u.lage === 'flyger' ? nar.t : LANDAR + nar.t;
  const styr = u.lage === 'vaknar' ? mjukt(klam(nar.t / 1.5)) : u.lage === 'flyger' ? 1 : u.lage === 'hemma' ? 1 - mjukt(klam(nar.t / 3)) : 0;
  // Gryningen kommer när jätteträdet har vaknat, och är kvar sedan.
  const g = mjukt(klam((iSkogen(vy.v).vaketi - 0.6) / 5));
  gryning.value = g;
  stammar.value = z < -331 ? 0 : 1 - dimlatt(u);
  sjunken.value = u.lage === 'flyger' ? mjukt(klam((u.t - 1.5) / 5)) * (1 - mjukt(klam((u.t - 15) / 4))) : u.lage === 'hemma' ? 0.4 * g : 0;
  sol.color.lerpColors(SOL[0], SOL[1], g);
  luft.color.lerpColors(LUFT[0], LUFT[1], g);
  luft.groundColor.lerpColors(MARK[0], MARK[1], g);
  const dis = scen.fog as THREE.Fog;
  dis.color.lerpColors(NATT, DAG, g);
  dimma.farg.value.copy(dis.color);
  // I gläntan anas hon genom dimman redan från början.
  if (u.vilar || u.lage === 'hoar') lattare(scen, 0.13 * mjukt(klam((-272 - z) / 8)));
  if (u.lage === 'hoar' || u.yr > 0) seddfilmen(u, bild);
  const { trad } = iSkogen(vy.v);
  if (trad.fas === 'vaknar') {
    for (const q of vy.bitar) forenkla(q.g, Math.abs(q.z - z) > 24);
    return tradfilmen(vy, bild, trad.t);
  }
  if (enkla.size && styr <= 0) for (const g of [...enkla.keys()]) forenkla(g, false);
  if (styr <= 0) return;
  const t = Math.min(T, LANDAR), mitt: [number, number, number] = u.lage === 'hemma' ? [u.u.flyg.at(-1)![1], 0, u.u.flyg.at(-1)![3]] : [nar.x, nar.y, nar.z], p = langsVagen(VAR, t), m = langsVagen(MOT, t);
  egen.copy(kam.position);
  egenQ.copy(kam.quaternion);
  hjalp.position.set(mitt[0] + p[0], mitt[1] + p[1], mitt[2] + p[2]);
  hjalp.lookAt(mitt[0] + m[0], mitt[1] + m[1], mitt[2] + m[2]);
  kam.position.lerpVectors(egen, hjalp.position, styr);
  kam.quaternion.slerpQuaternions(egenQ, hjalp.quaternion, styr);
  kam.fov += 4 * styr;
  kam.updateProjectionMatrix();
  const uppe = dimlatt(u);
  lattare(scen, uppe);
  for (const q of vy.bitar) forenkla(q.g, uppe > 0 && z - q.z - (q.d ?? 0) / 2 > 28);
}
