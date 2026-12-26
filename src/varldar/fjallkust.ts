import type { Block } from '../regler/bana';

/**
 * Snön som buktar ut från fjällets avsatser, så att ingen av dem är en rak bricka. Varje udde är en rund bit mark i samma höjd som avsatsen den sitter på:
 * hundarna kan stå på den, och `fjallmark.ts` smälter ihop de två till en enda mjuk kant. Ingen ligger där ett rep, en bro, en båge eller ett isblock ska fram.
 */
type Udde = [x: number, z: number, r: number];
const uddar = (topp: number, ...lista: Udde[]): Block[] => lista.map(([x, z, r]) => ({ x, z, topp, b: r * 2, d: r * 2, h: topp + 3, typ: 'osynlig', rund: true }));

export const fjalluddar = ({ A, AS, T, R3, I2, SJO }: Record<'A' | 'AS' | 'T' | 'R3' | 'I2' | 'SJO', number>): Block[] => [
  // Runt den första klyftan: en på varje sida, och en längst bort.
  ...uddar(A, [-3.2, -19.8, 2.2], [5.7, -31.2, 2.2], [0.6, -35.1, 2.5]),
  // Åsen och isväggen, där de möter snön nedanför.
  ...uddar(AS, [-10.4, -53.5, 2.7], [8.5, -53.4, 2.1]),
  ...uddar(T, [-10, -74.9, 3.3]),
  // Ravinen med den varma källan ringlar vid sidorna. Mitt på, där trappan av snö står, är kanterna raka.
  ...uddar(R3, [-10.8, -171.9, 2.9], [10.2, -172, 2.3], [-10.4, -188, 2.6], [9.6, -188.2, 3.3]),
  // Kanten ut mot norrskenet, och snögropen under den.
  ...uddar(R3, [-8, -195.8, 3.3], [5.4, -196.4, 2.4], [-5.3, -217, 3.5]),
  ...uddar(12.4, [-10.2, -206.3, 3.2], [11.2, -206.9, 2.6]),
  // Björnens platå är en sky av snö med rundade sidor. Bakom de låga kanterna är den rak, så att ingen går runt dem.
  ...uddar(I2, [-8.7, -236.7, 4.1], [-3.2, -235.3, 3.3], [9.1, -238.6, 4], [-9.3, -245.2, 3.1], [9.8, -246.8, 3]),
  // Snön längs sjön, stranden bakom den och platsen där gondolen väntar. Bredvid valven, vallarna och muren är kanten rak. Björnens väg till höger buktar ut där bara hon går.
  ...uddar(SJO, [-9.9, -270.2, 3.1], [-9.7, -279.2, 2.4]),
  ...uddar(I2, [-10, -288.5, 1.9], [-9.9, -309, 2.1], [-9.3, -318.5, 3.2], [8.9, -318.9, 3.1], [-5.2, -320.9, 2.7]),
  ...uddar(I2, [14, -270.6, 3], [13.8, -290.4, 2.6], [14.2, -303.6, 3.2]),
];
