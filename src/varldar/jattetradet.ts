import type { Block, Godis } from '../regler/bana';
import type { Jattetrad } from '../regler/jattetradet';
import type { P3 } from '../regler/klattring';
import { vid } from './delar';

/**
 * Det sovande jätteträdet mitt i labyrinten, sist i Lysande bokskogen. Måtten står här, reglerna i `src/regler/jattetradet.ts` och bilden i `src/spelskarm/jattetradvy.ts`.
 * Stammen är öppen mot kameran, som ett dockhus. Den lilla springer upp inne i den, och den stora klättrar på den tjocka kanten av bark till höger om öppningen.
 */
export const TRAD = { x: 0, z: -489, r: 5 } as const;
/** Kanten av bark runt öppningen: mitten så här högt upp, på vänster (-1) eller höger (1) sida, och hur tjock den är. */
export const KANT = 0.72;
export const kanten = (y: number, sida: -1 | 1 = 1): P3 => [sida * (3.5 - 0.05 * y), y, -484.9 - 0.07 * y];
/** Ihåligheten: mitten, halva bredden och djupet, och hålet i rötterna där bara den lilla kommer in. */
export const INNE = { x: 0, z: -486.2, b: 2.6, d: 2.3, hal: 0.62, troskel: 1.3 } as const;
/** Klykan där stammen delar sig, hjärtknoppen som hänger över den och kroken under knoppen. */
export const KLYKAN = { x: 3.1, y: 13, z: -486.5, r: 2.1 } as const, HJARTAT = { x: 2.5, y: 16, z: -487.3 } as const;
export const HJARTKROK = { id: 'hjartat', x: HJARTAT.x, y: 14.75, z: HJARTAT.z } as const;

const HUND = 1.2, BAK = INNE.z - INNE.d / 2 - 0.4, FRAM = INNE.z + INNE.d / 2 + 0.35;
const grepp = [0.8, 1.9, 3, 4.2, 5.5, 6.7, 7.9, 9, 10.1, 11.1, 11.9].map((y): P3 => { const [x, , z] = kanten(y + HUND / 2); return [x, y, z + KANT + HUND / 2]; });
const vagg = (x: number, z: number, b: number, d: number, topp = 15, under = 0): Block => ({ x, topp, z, b, h: topp - under + (under ? 0 : 0.4), d, typ: 'osynlig' });

export const JATTETRAD: Jattetrad = {
  ...TRAD, till: -503, glanta: -469.6, inne: INNE,
  vaggar: [
    // Runt ihåligheten: bakom, på sidorna och framför. Till höger slutar väggarna under golvet i klykan. Nederst är det en tröskel av rötter med ett litet hål i.
    vagg(-1.1, BAK, 4.2, 0.8, 16), vagg(2.1, BAK, 2.2, 0.8, KLYKAN.y), vagg(-INNE.b - 0.4, INNE.z, 0.8, INNE.d, 16), vagg(INNE.b + 0.4, INNE.z, 0.8, INNE.d, 12.4),
    vagg(-1, FRAM, 3.8, 0.7, 16, INNE.troskel), vagg(1.85, FRAM, 1.9, 0.7, KLYKAN.y, INNE.troskel), vagg(0, FRAM, INNE.hal * 2, 0.7, INNE.troskel, 0.94),
    ...[-1, 1].map((s) => vagg(s * (INNE.hal + 1.3), FRAM, 2.6, 0.7, INNE.troskel)),
    // Klykan: golvet når ända ut till barken, och den som är där uppe ramlar inte ner.
    vagg(3.45, KLYKAN.z, 3.6, 4.4, KLYKAN.y, 12.45),
    vagg(KLYKAN.x + KLYKAN.r + 0.1, KLYKAN.z, 0.4, 5, 16, 12.6), vagg(3.2, KLYKAN.z - KLYKAN.r - 0.1, 4.6, 0.4, 16, 12.6),
  ],
  framkant: vagg(3.2, KLYKAN.z + KLYKAN.r + 0.1, 4.6, 0.4, 16, 13.05),
  stam: { id: 'tradet', fot: [3.5, -482.5], ned: [3.5, -482.3], grepp, vinkel: Math.PI, famn: KANT, under: [], upp: { till: [3.1, KLYKAN.y, -485.9], vinkel: -2.6 } },
  hyllor: [
    { x: -1.25, y: 1, b: 1.9 }, { x: 1.25, y: 2.05, b: 1.9 }, { x: -1.25, y: 3.1, b: 1.9 }, { x: 1.25, y: 4.15, b: 2 },
    { x: -1.15, y: 8, b: 2.1 }, { x: 1.2, y: 9.05, b: 1.9 }, { x: -1.2, y: 10.1, b: 1.9 }, { x: 1.15, y: 11.15, b: 1.9 }, { x: -1.2, y: 12.1, b: 1.8 },
  ],
  tander: [2, 2, 2, 2, 4, 6, 7, 8, 9, 10], vacker: [2, 3, 4, 4, 5, 5, 6, 7, 8, 9, 9],
  lufthal: 4, flykt: [3, 4], viks: 4,
  topp: KLYKAN, krok: 4, ogla: { id: 'hjartroten', x: 4.3, z: -487.5, sta: [3.9, -486.5] }, lyfter: 1.15,
  landar: [[-2.6, -499.6], [2.2, -500.4]],
};
/** Rötterna runt stammen, som strålar ut åt alla håll: vinkel i grader (0 är mot kameran), hur långt ut de når och hur tjocka de är. */
export const ROTBEN: [grader: number, langd: number, r: number][] = [[66, 4.4, 0.85], [96, 5.4, 1], [128, 4.2, 0.8], [160, 4.6, 0.9], [196, 4.2, 0.8], [230, 4.8, 0.95], [262, 5.2, 1], [292, 4.4, 0.85]];
/** Stammen sedd uppifrån, som runda kroppar. Framför är det öppet. */
export const TRADKROPPAR: [x: number, z: number, r: number, h: number][] = [
  ...[-1, 1].map((s): [number, number, number, number] => [s * 3.5, -484.9, KANT, 12.4]),
  ...Array.from({ length: 9 }, (_, i): [number, number, number, number] => { const a = ((58 + i * 30.5) / 180) * Math.PI; return [TRAD.x + Math.sin(a) * 3.7, TRAD.z + Math.cos(a) * 3.7, 1.35, 12.4]; }),
  ...ROTBEN.flatMap(([g, l, r]) => [0.42, 0.72].map((f): [number, number, number, number] => { const a = (g / 180) * Math.PI, ut = TRAD.r - 0.4 + l * f; return [TRAD.x + Math.sin(a) * ut, TRAD.z + Math.cos(a) * ut, r * (1 - f * 0.62), r * (2.3 - 2 * f)]; })),
];
export const TRADGODIS: Godis[] = ([[1.25, 2.65], [-1.15, 8.6], [-1.2, 10.7]] as const).map(([x, y]) => vid(3, x, y, INNE.z));
