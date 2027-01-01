import * as THREE from 'three';
import { INST } from '../../installningar';
import { iDjungeln } from '../../regler/djungeln';
import type { Varld } from '../../regler/varld';
import { HYLLOR, BORTOM, STRANDEN, SVAMPARNA, TOPPEN } from '../../varldar/djungeln';
import { dimma } from '../former';
import type { Bilden } from '../kapitelvy';
import type { Varldsvy } from '../varldsvy';
import { klam, mjuk } from './del';
import { lavan } from './mark';
import { Djungelhimmel, krater } from './himmel';

/**
 * Ljuset genom kapitlet: dimmig morgon hos långhalsarna, klar dag vid floden, varm ånga i lianerna, guld hos tyrannosaurien och ett rött mörker när vulkanen vaknar.
 * Allt glider med hundarna.
 */
interface Stund { z: number; topp: string; dis: string; sken: string; nara: string; upp: string; ner: string; luft: number; solf: string; sol: number; glod: number; natt: number }
const GRYNING = { topp: '#7d8fd6', dis: '#f4c9b4', sken: '#ffe3a8', nara: '#3a6a78', upp: '#c9c6f2', ner: '#8fa07a', luft: 1.35, solf: '#ffd2a0', sol: 2.1, glod: 0, natt: 0.4 };
const MORGON = { topp: '#7cc9e4', dis: '#d9efc6', sken: '#fff2c4', nara: '#2c7a5a', upp: '#d8f2e6', ner: '#a3b272', luft: 1.42, solf: '#ffeab8', sol: 2.45, glod: 0, natt: 0 };
const DAG = { topp: '#58bfe6', dis: '#cdeed6', sken: '#fffbe0', nara: '#23805a', upp: '#e2f6ee', ner: '#aabf76', luft: 1.45, solf: '#fff0c6', sol: 2.6, glod: 0.05, natt: 0 };
const ANGA = { topp: '#79c3d0', dis: '#f0dcb8', sken: '#fff0c0', nara: '#3b7a55', upp: '#eef0d8', ner: '#c79a72', luft: 1.42, solf: '#ffe2a6', sol: 2.45, glod: 0.15, natt: 0 };
const GULD = { topp: '#7aa5d4', dis: '#ffd39a', sken: '#fff0a8', nara: '#5a6d52', upp: '#f3e6d6', ner: '#c98f68', luft: 1.3, solf: '#ffd28a', sol: 2.6, glod: 0.35, natt: 0 };
const ELD = { topp: '#6a6cb0', dis: '#ff9f68', sken: '#ffdc88', nara: '#5c4a50', upp: '#e8c0c8', ner: '#e0805a', luft: 1.32, solf: '#ffc47e', sol: 2.3, glod: 0.65, natt: 0.05 };
const LAVA = { topp: '#4a3f86', dis: '#d9745c', sken: '#ffb35c', nara: '#5a3350', upp: '#c9a8dc', ner: '#ff7a48', luft: 1.35, solf: '#ffbf8a', sol: 1.75, glod: 0.85, natt: 0.25 };
const KVALL = { topp: '#33307c', dis: '#c4607a', sken: '#ffb267', nara: '#4a2f58', upp: '#b9a5ee', ner: '#ff7a50', luft: 1.35, solf: '#ffc79a', sol: 1.75, glod: 1, natt: 0.7 };
const STUNDER: Stund[] = [
  { z: 80, ...GRYNING }, { z: 24, ...GRYNING }, { z: 6, ...MORGON }, { z: -174, ...MORGON }, { z: -214, ...DAG }, { z: -429, ...DAG }, { z: -622, ...DAG }, { z: -683, ...ANGA }, { z: -751, ...ANGA }, { z: -813, ...GULD }, { z: -841, ...GULD }, { z: -935, ...ELD }, { z: -851 - BORTOM, ...LAVA }, { z: -914 - BORTOM, ...LAVA }, { z: -941 - BORTOM, ...KVALL }, { z: -1029 - BORTOM, ...KVALL },
];
const [c0, c1] = [new THREE.Color(), new THREE.Color()];
let nu = 1e9;
export let himmel: Djungelhimmel;
/** Hur långt morgonen har kommit: 0 är gryningen i scenen dit. I spelet är den alltid 1. */
export const gryning = { nu: 1 };
/** Virveln på himlen: hur stor den är utöver det vanliga. Scenen efter kapitlet låter den växa. */
export const virvel = { mer: 0, prick: true };
/** Nästa bild får det nya ljuset direkt, i stället för att glida dit. */
export const bytljus = () => { nu = 1e9; };
/** Där vulkanens topp står på riktigt, så att den växer rätt när man kommer närmare. */
const BERGET = { z: -1234 - BORTOM, h: 128, b: 300 };

export function himlen(vy: Varldsvy) {
  himmel = new Djungelhimmel();
  vy.fjarran.add(himmel.g);
  krater.nu = 0;
  nu = 1e9;
}
function platsen(v: Varld) {
  if (gryning.nu < 1) return 80 - 74 * gryning.nu;
  return (v.hundar[0].z + v.hundar[1].z) / 2;
}
const riktning = new THREE.Vector3(), SIDA = new THREE.Vector3(-0.5, 1, 0.42).normalize(), LAGT = new THREE.Vector3(0.5, 0.8, 0.34).normalize();
export function ljuset(vy: Varldsvy, bild: Bilden, dt: number) {
  const mal = platsen(vy.v);
  for (const q of vy.fjarran.children) q.visible = q === himmel.g;
  nu = Math.abs(nu - mal) > 22 ? mal : nu + (mal - nu) * Math.min(1, dt * 2.6);
  let i = 0;
  while (i < STUNDER.length - 2 && nu < STUNDER[i + 1].z) i++;
  const [a, b] = [STUNDER[i], STUNDER[i + 1]], f = klam((a.z - nu) / (a.z - b.z));
  const m = (q: 'luft' | 'sol' | 'glod' | 'natt') => a[q] + (b[q] - a[q]) * f, farg = (q: 'topp' | 'dis' | 'sken' | 'nara' | 'upp' | 'ner' | 'solf') => c0.set(a[q]).lerp(c1.set(b[q]), f);
  bild.luft.color.copy(farg('upp'));
  bild.luft.groundColor.copy(farg('ner'));
  bild.luft.intensity = m('luft');
  bild.sol.color.copy(farg('solf'));
  bild.sol.intensity = m('sol');
  riktning.copy(SIDA).lerp(LAGT, mjuk(nu, -799, -889)).normalize();
  bild.sol.position.copy(bild.sol.target.position).addScaledVector(riktning, 42);
  const u = himmel.u, kam = bild.kam.position, bort = Math.max(120, kam.z - BERGET.z), upp = kam.y;
  for (const k of ['topp', 'dis', 'sken', 'nara'] as const) u[k].value.copy(farg(k));
  u.glod.value = m('glod');
  u.natt.value = m('natt');
  // Så långt marken syns, i radianer under horisonten: det beror på hur högt kameran står över den och hur tätt diset är.
  const ravin = mjuk(kam.z, -458, -474) * (1 - mjuk(kam.z, -606, -622));
  const golv = kam.z < HYLLOR[0].z0 + 40 && lavan ? lavan.position.y : -7.8 * ravin;
  u.botten.value = Math.atan(Math.max(3, upp - golv) / Math.min(120, dimma.langt.value));
  u.utbrott.value = Math.max(0.3 * mjuk(u.glod.value, 0.6, 0.95), krater.nu);
  // Vulkanen står kvar på sin plats, så den växer och glider åt sidan som ett riktigt berg.
  const bredd = Math.atan(BERGET.b / bort);
  u.vulkan.value.set(Math.atan2(-kam.x * 0.6, bort), Math.atan((BERGET.h - upp) / bort), bredd, virvel.prick ? 4.6 / bort : 0);
  const liten = 0.012 + 0.012 * mjuk(nu, 0, -809) + 0.05 * mjuk(nu, -809, -959 - BORTOM) + virvel.mer;
  u.hal.value.set(0.055, Math.atan((BERGET.h - upp) / bort) + 0.17 - 0.06 * mjuk(nu, -683, -959 - BORTOM), liten);
  const dis = farg('dis'), fog = bild.scen.fog as THREE.Fog;
  dimma.farg.value.copy(dis);
  fog.color.copy(dis);
  (bild.scen.background as THREE.Color).copy(dis);
}

/** Kameran i de olika delarna: [z, hojd, titt, bort, mer]. */
type Lage = [z: number, hojd: number, titt: number, bort: number, mer: number];
const LAGEN: Lage[] = [
  [14, 0.27, 3.9, 1.5, 54], [5, 0.33, 3.6, 2.5, 44], [-6, 0.5, 2.6, 4.5, 32], [-24, 0.56, 1.6, 4, 30], [-40, 0.52, 1.9, 3.5, 34], [-60, 0.5, 2, 3.5, 34], [-68, 0.46, 1.9, 5, 34], [-84, 0.46, 1.4, 4.2, 38], [-94, 0.7, 0.8, 4, 34], [-148, 0.6, 1.2, 4, 40], [-182, 0.34, 3.2, 4, 50],
  [-194, 0.5, 1.9, 6, 34], [-253, 0.5, 1.9, 6, 34], [-261, 0.4, 2.2, 6.5, 46], [-360, 0.4, 2.2, 6.5, 46], [-370, 0.5, 1.6, 2, 36], [-384, 0.7, 0.4, 2.5, 26], [-402, 0.66, 0.6, 2.5, 26], [-429, 0.6, 1, 2, 28], [-448, 0.5, 1.4, 1.2, 30], [-459, 0.52, 1.6, 1.5, 30],
  [-469, 0.42, 2.2, 5, 40], [-480, 0.34, 1.2, 7, 44], [-606, 0.34, 1.2, 7, 44], [-620, 0.4, 2, 4, 34], [-629, 0.5, 1.6, 2, 30],
  [-671, 0.62, 0.8, 2, 26], [-691, 0.56, 1.4, 2, 34], [-699, 0.42, 2.5, 3.6, 36], [-753, 0.42, 2.5, 3.6, 36], [-762, 0.92, 0.5, 3, 34], [-798, 0.92, 0.5, 3, 34], [-807, 0.4, 3, 3, 40], [-819, 0.36, 3.6, 5.5, 34], [-833, 0.42, 2.6, 4, 34],
  // Jakten: bakom dem och lågt, så att träden framför syns hela och tyrannosaurien är med i bilden till höger.
  [-842, 0.4, 1.9, 6, 36], [-1110, 0.38, 1.9, 6, 38],
  // Svamparna: ganska högt, så att man ser var hattarna ligger och var hunden landar.
  [SVAMPARNA[0][0] - 6, 0.7, 1, 4, 34], [SVAMPARNA[0][1], 0.82, 0.7, 1.8, 36], [SVAMPARNA[2][0] + 14, 0.82, 0.7, 1.8, 36], [SVAMPARNA[2][0] + 2, 0.5, 1.8, 5, 34], [STRANDEN[0] - 3, 0.5, 1.6, 5, 32],
  ...([[-841, 0.6, 1, 3, 28], [-895, 0.6, 1, 3, 30], [-911, 0.5, 2, 3.5, 30], [-935, 0.5, 2, 3.5, 30], [-941, 0.4, 2.2, 3, 40], [-969, 0.36, 1.6, 4, 50]] as Lage[]).map(([z, ...q]): Lage => [z - BORTOM, ...q]),
];
function laget(z: number) {
  let i = 0;
  while (i < LAGEN.length - 2 && z < LAGEN[i + 1][0]) i++;
  const [a, b] = [LAGEN[i], LAGEN[i + 1]], f = klam((a[0] - z) / (a[0] - b[0]));
  return (n: 1 | 2 | 3 | 4) => a[n] + (b[n] - a[n]) * f;
}
export function kameran(v: Varld) {
  const [p, q] = v.hundar, m = laget((p.z + q.z) / 2), d = iDjungeln(v), i = v.hundar[v.med('skall')], j = v.hundar[v.med('klibb')];
  const ut = { hojd: m(1), titt: m(2), bort: m(3), mer: m(4) };
  // Den lilla på långhalsens huvud och den stora vid grenen ska båda synas hela vägen.
  if (i.ombord === 'hals' && j.z > -14 && i.z > -26) return { ...ut, z: (i.z + j.z) / 2 + 1.5, bort: ut.bort + 1.5 };
  // I lianerna står kameran still och låter hundarna gunga. Den räknar med var lianen sitter, aldrig med var hunden är just nu, annars åker den upp och ner i samma takt.
  const gungar = v.hundar.map((h, k) => (h.ombord === 'fangad' ? 4 : h.ombord === 'lian' ? d.lian.nr(k as 0 | 1) : -1));
  if (gungar.some((n) => n >= 0)) {
    const [a, b] = v.hundar.map((h, k) => (gungar[k] < 0 ? h : { ...d.lian.d.lianer[gungar[k]], y: 1.4 })), langt = (s: typeof a, t: typeof a) => Math.max(0, Math.hypot(s.x - t.x, (s.z - t.z) * 1.5) - 6) * 0.75;
    return { ...ut, x: (a.x + b.x) * 0.4, y: Math.max(0, Math.min(a.y, b.y)), z: (a.z + b.z) / 2, bort: ut.bort + 3.5 + langt(a, b) - langt(p, q) };
  }
  // I luften i helikoptern följer kameran med lite närmare.
  if (d.heli.lage === 'flyger' || d.heli.lage === 'hatten' || d.heli.lage === 'framme') return { ...ut, hojd: 0.22, titt: 1.2, bort: 2.5 };
  // Ruinen ses uppifrån och kameran står still, så att båda ser hela banan och kan tänka.
  const rum = d.sten.nu?.r;
  if (rum) {
    const kol = rum.spar.flat().map((r) => r[0]), sist = Math.max(p.z, q.z);
    return { hojd: 1.3, titt: -0.9, bort: 7.5, mer: 34, x: rum.x0 + ((Math.min(...kol) + Math.max(...kol)) / 2) * INST.dino.sten.ruta * 0.8, z: Math.max(rum.kant + 2.6 + rum.stenar.length * 0.5, sist - 8.5) };
  }
  // Hos pansarödlan ska nosen till vänster och stenen till höger synas samtidigt, och porten bakom.
  if (d.klubba.nu) return { ...ut, hojd: 0.62, titt: 0.6, bort: 6, x: 1.6, z: Math.max(p.z, q.z, d.klubba.d.plats[1]) - 1 };
  // Hos rovödlorna är hundarna på var sin sida. Kameran ser ner över gläntan och går fram till nästa bur först när den sista hunden är med.
  if (d.rov.nu && Math.min(p.z, q.z) < -635) { const n = Math.min(3, d.rov.fangna), z = d.rov.d.stammar[Math.min(2, n)].fran[1]; return { hojd: 0.95, titt: 0.2, bort: 1, mer: 34, x: 0, z: Math.max((n > 2 ? -656.5 : z) - 0.4, Math.max(p.z, q.z) - 4.5) }; }
  // Vid tuggbenet: tyrannosaurien och den stora i samma bild. I jakten är den bakom tyrannosaurien, se `jaktkamera.ts`. Det här är platsen den går dit ifrån och tillbaka till.
  const J = d.jakt;
  if (d.rex.lage !== 'vaktar' && J.lage === 'vantar') return { ...ut, hojd: 0.5, titt: 1.6, bort: 4 };
  // Vid jättens stam: högt och nära, så att varken stammen eller tyrannosaurien bakom den skymmer dem.
  if (J.lage === 'stannar' || (J.lage === 'framme' && Math.max(p.z, q.z) > J.d.trad.at(-1)!.z - 8)) return { ...ut, hojd: 1.25, titt: 0, bort: -2, x: -1.4, z: (p.z + q.z) / 2 - 1 };
  // På flotten i lavaforsen: högt och långt fram, så att man hinner se vad som kommer.
  const F = d.fors;
  if (F.far) return { hojd: 0.56, titt: 1.9, bort: 5, mer: 44, x: F.x * 0.62, z: F.z - 1.3 };
  if (J.pagar) return { ...ut, hojd: 0.6, x: J.mitt, z: J.lage === 'reser' ? Math.max(J.z, (p.z + q.z) / 2) : J.z };
  return ut;
}
export { HYLLOR, TOPPEN, INST };
