import * as THREE from 'three';
import { himmel } from './fjallhimmel';
import { dimma } from './former';

/**
 * Ljuset på fjället. Det börjar i blå timmen med kvällsljus vid horisonten, är blått och djupt mellan isväggarna, blir natt på norrskensvägen och stjärnljust i dalen.
 */
export interface Ljus {
  /** Diset långt borta, himlen högst upp, kvällsljuset och hur starkt det är. */
  dis: string;
  topp: string;
  glod: string;
  kvall: number;
  /** Ljuset från himlen och från snön, och hur starkt det är. */
  luft: [upp: string, ner: string, styrka: number];
  sol: [farg: string, styrka: number];
  norrsken: number;
  berg: [klippa: string, sno: string];
  hav: [farg: string, mangd: number];
  sjunk: number;
}
export const SKYMNING: Ljus = { dis: '#7f9dd8', topp: '#2f52a0', glod: '#ffc2a0', kvall: 1, luft: ['#d3e0ff', '#6c80c8', 1.3], sol: ['#ffe2cf', 1.45], norrsken: 0.42, berg: ['#4a68ae', '#dfe6fb'], hav: ['#a9bdec', 0], sjunk: 0 };
/** Vid isväggen syns bergen bara i gluggen mellan väggarna. Där är de nästan lika blåa som diset, annars ser de ut som vita bitar papper. */
const VAGGEN: Ljus = { ...SKYMNING, kvall: 0.75, berg: ['#6f8fd0', '#a3bbea'] };
const TUNNEL: Ljus = { ...SKYMNING, dis: '#3f6ab4', topp: '#1d3b80', berg: ['#3d64ae', '#7698d6'], kvall: 0.4, luft: ['#c4deff', '#4467b8', 1.25], sol: ['#dbe6ff', 1.25], norrsken: 0.4 };
export const NATT: Ljus = { dis: '#6b88d4', topp: '#0d1c4e', glod: '#ff9fb4', kvall: 0.16, luft: ['#b9cdff', '#4a5cb4', 1.2], sol: ['#d3e2ff', 1.35], norrsken: 1, berg: ['#2c4488', '#a9c1f2'], hav: ['#86a3e6', 1], sjunk: 0.11 };
/** Över öarna: molnen är djupare lila och kvällsljuset når ännu fram, så att snön på öarna syns tydligt. */
const OARNA: Ljus = { ...NATT, dis: '#6f82cf', kvall: 0.3, luft: ['#dfe6ff', '#6a70bf', 1.28], sol: ['#ffe3c8', 1.75], norrsken: 0.85, hav: ['#7a8edb', 1] };
/** Vid kanten ner mot dalen ligger molnen tätt, så att det som är långt borta bleknar i dem. */
const KANTEN: Ljus = { ...NATT, dis: '#7d9ae0', norrsken: 0.9 };
const DAL: Ljus = { ...NATT, dis: '#4868b4', topp: '#122560', kvall: 0, luft: ['#c6d8ff', '#5268bc', 1.3], sol: ['#eef0ff', 1.55], norrsken: 0.8, berg: ['#34509a', '#b4c9f4'], hav: ['#7f9ce0', 0], sjunk: 0 };
export const TOPPEN: Ljus = { ...NATT, dis: '#33509e', topp: '#0a1642', kvall: 0, luft: ['#bdd0ff', '#4a5fb6', 1.2], sol: ['#eef4ff', 1.55], norrsken: 0.95, hav: ['#7c98dc', 1], sjunk: 0.12 };
/** Vid varje z gäller ett ljus, och däremellan tonar det. */
const VAGEN: [number, Ljus][] = [[-50, SKYMNING], [-62, VAGGEN], [-74, VAGGEN], [-92, TUNNEL], [-176, TUNNEL], [-194, OARNA], [-366, OARNA], [-382, KANTEN], [-401, KANTEN], [-456, DAL], [-666, DAL], [-791, KANTEN], [-834, KANTEN], [-848, DAL], [-1066, DAL], [-1102, TOPPEN]];

const F = (s: string) => new THREE.Color(s);
/** Ljuset mellan a och b, som en rad av tal. */
export const mellanljus = (a: Ljus, b: Ljus, f: number): number[] => {
  const lista = (l: Ljus) => [...[l.dis, l.topp, l.glod, l.luft[0], l.luft[1], l.sol[0], l.berg[0], l.berg[1], l.hav[0]].flatMap((s) => F(s).toArray()), l.kvall, l.luft[2], l.sol[1], l.norrsken, l.hav[1], l.sjunk], la = lista(a), lb = lista(b);
  return la.map((q, k) => q + (lb[k] - q) * f);
};
const rakna = (z: number): number[] => {
  let i = VAGEN.findIndex(([p]) => z > p);
  if (i < 0) i = VAGEN.length;
  const [, a] = VAGEN[Math.max(0, i - 1)], [, b] = VAGEN[Math.min(VAGEN.length - 1, i)], t = i > 0 && i < VAGEN.length ? (VAGEN[i - 1][0] - z) / (VAGEN[i - 1][0] - VAGEN[i][0]) : 0;
  return mellanljus(a, b, t * t * (3 - 2 * t));
};

interface Bild { scen: THREE.Scene; sol: THREE.DirectionalLight; luft: THREE.HemisphereLight }
let nu: number[] | null = null, forra = 0;
/** Platsen för molnhavets mängd i raden av tal. */
const HAV = 31;
/** Så starkt norrskenet ska lysa här, innan det flammar till. */
export let skenet = 0.5;
/** Det som scenen dit lägger till så länge den visar kapitlets värld: extra norrsken, och molnhavet vid horisonten bakom starten. */
export const tillagg = { norrsken: 0, hav: 0 };
export function ljuset(bild: Bild, z: number, dt: number) {
  const mal = rakna(z);
  // Kommer man långt på en gång, som när kapitlet börjar, är ljuset rätt direkt.
  const f = !nu || Math.abs(z - forra) > 30 ? 1 : Math.min(1, dt * 1.6);
  // Molnhavet ska vara borta redan när släden tippar över kanten. Annars syns det bakom dalen, där marken slutar i diset, och då ser dalen ut som en mörk vägg.
  nu = nu && f < 1 ? nu.map((q, k) => q + (mal[k] - q) * (k === HAV && mal[k] < q ? Math.min(1, dt * 7) : f)) : mal;
  forra = z;
  dimma.farg.value.fromArray(nu);
  sattLjus(bild, nu);
  skenet = nu[30] + tillagg.norrsken;
  himmel.hav.value = Math.max(nu[31], tillagg.hav);
}
/** Ställer himlen och ljuset i en scen. */
export function sattLjus({ scen, sol, luft }: Bild, nu: number[]) {
  const farg = (c: THREE.Color, k: number) => c.fromArray(nu, k * 3);
  if (scen.fog) farg(scen.fog.color, 0);
  if (scen.background instanceof THREE.Color) farg(scen.background, 0);
  farg(himmel.topp.value, 1);
  farg(himmel.glod.value, 2);
  farg(luft.color, 3);
  farg(luft.groundColor, 4);
  farg(sol.color, 5);
  farg(himmel.berg.value, 6);
  farg(himmel.snon.value, 7);
  farg(himmel.havfarg.value, 8);
  [himmel.kvall.value, luft.intensity, sol.intensity, , himmel.hav.value, himmel.sjunk.value] = nu.slice(27);
}
