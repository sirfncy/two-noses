import { brus } from '../karaktarer/pals';
import { iKorgen, KORG } from '../regler/skogen';
import { hud, ihop, kantad, slump } from './former';
import { boklov, fargaMed, LOV, MOSSA, rotform, tvasidig, type G, type P3 } from './skogsform';

/** Korgen som jätteugglan bär hundarna i: ett golv av grova kvistar med mjuk mossa på, en flätad kant och ett handtag i var ände. Där sitter lianerna som hon håller i. Origo är mitt på golvet, precis där tassarna är. */
const P = Math.PI;
/** Var lianerna är knutna i handtagen. */
export const HANDTAG = { x: KORG.b + 0.2, y: 0.52 } as const;
/** En punkt på kanten åt ett visst håll. k är hur långt ut: 1 är golvets kant. */
const kant = (v: number, k: number, y: number): P3 => { const dx = Math.cos(v), dz = Math.sin(v), l = k / iKorgen(dx, dz); return [dx * l, y, dz * l]; };

export function korgen(): G {
  const delar: G[] = [];
  // Mossan är platt där hundarna står och rundas av ner mot kanten.
  const N = 44, rader: [number, number][] = [[0.001, 0], [0.4, 0], [0.72, 0], [0.92, -0.012], [1, -0.07], [1.02, -0.2]];
  delar.push(kantad(fargaMed(hud(Array.from({ length: N }, (_, i) => rader.map(([k, y]): P3 => kant((i / N) * 2 * P, k, y)))), (x, _y, z) => (brus(x * 2.1 + 3, 1, z * 2.1) > 0.6 ? MOSSA[1] : brus(x * 3.4, 4, z * 3.4 + 7) > 0.66 ? '#8f8a63' : MOSSA[0])), 0.6));
  // Golvet: kvistar som ligger tätt på längden, och två på tvären under dem.
  for (let k = 0; k < 7; k++) {
    const z = (k - 3) * 0.36, l = KORG.b * (1 - Math.abs(z / KORG.d) ** 3.2) ** (1 / 3.2) + 0.12 + slump(k, 1) * 0.16;
    delar.push(kantad(rotform([[-l, -0.18, z], [-l * 0.3, -0.2, z + 0.03], [l * 0.4, -0.19, z - 0.03], [l, -0.17, z]], (t) => 0.135 - 0.05 * Math.abs(t - 0.45), { n: 7, sidor: 6, fro: k + 40, mossa: 0.15, ton: k % 2 ? '#a08e7c' : '#8d7b6b' })));
  }
  // Kanten är flätad i två lager, låg nog att kliva över.
  for (let k = 0; k < 16; k++) {
    const v = (k / 16) * 2 * P + slump(k, 2) * 0.2, b = 0.62 + slump(k, 3) * 0.2, y = k % 2 ? -0.03 : -0.15, r = 0.095 + slump(k, 4) * 0.03;
    delar.push(kantad(rotform([kant(v, 1.02, y - 0.05), kant(v + b * 0.35, 1.05, y + 0.02), kant(v + b * 0.7, 1.05, y), kant(v + b, 1.09, y - 0.06)], (t) => r * (1.05 - 0.5 * t), { n: 6, sidor: 5, fro: k + 60, mossa: 0.3, ton: ['#a08e7c', '#b3a08c', '#86756a'][k % 3] })));
  }
  // Ett handtag i var ände, böjt av två kvistar.
  for (const s of [-1, 1]) for (const [k, r] of [[0, 0.085], [1, 0.06]] as const) delar.push(kantad(rotform([[s * (KORG.b - 0.22), -0.16, -0.86 + k * 0.1], [s * (KORG.b + 0.06), 0.18, -0.62], [s * (HANDTAG.x + k * 0.05), HANDTAG.y, k * 0.06], [s * (KORG.b + 0.06), 0.18, 0.62], [s * (KORG.b - 0.22), -0.16, 0.86 - k * 0.08]], () => r, { n: 14, sidor: 6, fro: k + 80 + s, mossa: 0.4, ton: k ? '#b3a08c' : '#8d7b6b' })));
  // Löv som sticker ut runt om.
  for (let k = 0; k < 14; k++) { const v = (k / 14) * 2 * P + 0.2 + slump(k, 5) * 0.2, [x, , z] = kant(v, 1.1, 0); delar.push(kantad(tvasidig(boklov(0.5 + slump(k, 6) * 0.14, LOV[k % 3], 0.18)).rotateX(-0.25 - slump(k, 7) * 0.4).rotateY(Math.atan2(x, z) + (slump(k, 8) - 0.5) * 0.9).translate(x, -0.06, z), 0)); }
  return ihop(delar);
}
