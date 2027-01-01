import type { Block } from '../regler/bana';

/**
 * Snön som buktar ut från fjällets avsatser, så att ingen av dem är en rak bricka. Varje udde är en rund bit mark i samma höjd som avsatsen den sitter på:
 * hundarna kan stå på den, och `fjallmark.ts` smälter ihop de två till en enda mjuk kant. Ingen ligger där ett rep, en bro, en båge eller ett isblock ska fram.
 */
type Udde = [x: number, z: number, r: number];
const uddar = (topp: number, ...lista: Udde[]): Block[] => lista.map(([x, z, r]) => ({ x, z, topp, b: r * 2, d: r * 2, h: topp + 3, typ: 'osynlig', rund: true }));

/** Så djupt ligger gropen under den första bågen av norrsken. Den börjar vid kanten. */
const GROPEN = 12.4;
type Hojder = Record<'A' | 'AS' | 'T' | 'R3' | 'I2' | 'SJO', number>;
/** Allt från ravinen och framåt räknas från `n`, kanten där norrskensvägen börjar. Läggs något nytt in före den följer uddarna med. */
export const fjalluddar = ({ A, AS, T, R3, I2, SJO }: Hojder, n: number): Block[] => [
  // Runt den första klyftan: en på varje sida, och en längst bort.
  ...uddar(A, [-3.2, -19.8, 2.2], [5.7, -31.2, 2.2], [0.6, -35.1, 2.5]),
  // Åsen och isväggen, där de möter snön nedanför.
  ...uddar(AS, [-10.4, -53.5, 2.7], [8.5, -53.4, 2.1]),
  ...uddar(T, [-10, -74.9, 3.3]),
  // Ravinen med den varma källan ringlar vid sidorna. Mitt på, där trappan av snö står, är kanterna raka.
  ...uddar(R3, [-10.8, n + 26.1, 2.9], [10.2, n + 26, 2.3], [-10.4, n + 10, 2.6], [9.6, n + 9.8, 3.3]),
  // Kanten ut mot norrskenet, och snögropen under den.
  ...uddar(R3, [-8, n + 2.2, 3.3], [5.4, n + 1.6, 2.4], [-5.3, n - 19, 3.5]),
  ...uddar(GROPEN, [-10.2, n - 8.3, 3.2], [11.2, n - 8.9, 2.6]),
  // Björnens platå är en sky av snö med rundade sidor. Bakom de låga kanterna är den rak, så att ingen går runt dem.
  ...uddar(I2, [-8.7, n - 38.7, 4.1], [-3.2, n - 37.3, 3.3], [9.1, n - 40.6, 4], [-9.3, n - 47.2, 3.1], [9.8, n - 48.8, 3]),
  // Snön längs sjön, stranden bakom den och platsen där gondolen väntar. Bredvid valven, vallarna och muren är kanten rak. Björnens väg till höger buktar ut där bara hon går.
  ...uddar(SJO, [-9.9, n - 72.2, 3.1], [-9.7, n - 81.2, 2.4]),
  ...uddar(I2, [-10, n - 90.5, 1.9], [-9.9, n - 111, 2.1], [-9.3, n - 120.5, 3.2], [8.9, n - 120.9, 3.1], [-5.2, n - 122.9, 2.7]),
  ...uddar(I2, [14, n - 72.6, 3], [13.8, n - 92.4, 2.6], [14.2, n - 105.6, 3.2]),
];
/** Kanten där norrskensvägen börjar. */
export const norrskenskanten = (block: readonly Block[]) => { const g = block.find((b) => b.topp === GROPEN && b.slutt === undefined && !b.rund)!; return g.z + g.d / 2; };
/** Fjällets mark med uddarna på. */
export function fjallkust(h: Hojder, block: Block[]): Block[] {
  return [...block, ...fjalluddar(h, norrskenskanten(block))];
}

/** Runt den runda toppen sluttar snön ner mot molnen: så långt under krönet ligger den `ut` meter utanför kanten. Både bilden och kropparna läser den, annars sjunker man ner i snön. */
export const skuldran = (ut: number) => 0.02 + Math.max(0, ut + 0.4) ** 2 * 0.075;
