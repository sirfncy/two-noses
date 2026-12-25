import type { Rad } from './handelseljud';
import type { Sa } from './inspelat';
import { tonen } from './ljud';

/** Det som havets ljud är gjorda av. Allt som klingar går i C-dur, som musiken, och de tre pärlorna är var sin ton i samma ackord. */
export const PARLOR = [523.25, 659.26, 783.99], SKALA = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.26];
/** Ett slumptal mellan a och b. */
export const slump = (a: number, b: number) => a + Math.random() * (b - a);
/** En ton som stämmer exakt. */
export const ren = (hz: number, langd: number, styrka: number, om = 0, typ: OscillatorType = 'sine') => tonen(hz, hz, langd, { typ, styrka, om, ren: true });
/** Toner efter varandra. */
export const toner = (hz: number[], langd: number, styrka: number, om = 0, mellan = 0.09, typ: OscillatorType = 'sine') => hz.forEach((q, i) => ren(q, langd, styrka, om + i * mellan, typ));
/** En bubbla far uppåt i ton och spricker. */
export const bubbla = (hz: number, om = 0, styrka = 0.13) => tonen(hz, hz * 2.1, 0.05 + 22 / hz, { typ: 'sine', styrka, om });
export function bubblor(n: number, hz = 420, om = 0, styrka = 0.1, takt = 0.055) {
  for (let i = 0; i < n; i++) bubbla(hz * slump(0.7, 1.7), om + i * takt + slump(0, takt), styrka * (1 - (i / n) * 0.55));
}
/** En klocka under vatten: grundtonen och två övertoner som dör ut fort. */
export const klocka = (hz: number, om = 0, styrka = 0.2, langd = 1.3) => [1, 2.76, 5.4].forEach((k, i) => ren(hz * k, langd / (1 + i * 1.3), styrka / (1 + i * 2.4), om));
/** Gammalt trä som knarrar. */
export const knarr = (hz: number, om = 0, styrka = 0.07) => {
  for (let i = 0; i < 9; i++) tonen(hz * slump(0.92, 1.1) * (1 + i * 0.045), hz * 0.8, 0.05, { typ: 'sawtooth', styrka: styrka * slump(0.5, 1), om: om + i * slump(0.05, 0.075) });
};
/** Trä, sten och järn låter dovt genom vatten. */
export const dovt = (namn: string, styrka: number, om = 0, o: Sa = {}): Rad => [namn, styrka, om, { dovt: 1500, ...o }];
/** Riktiga bubblor, n stycken utspridda över så många sekunder. */
export const porl = (n: number, styrka: number, om = 0, over = 0.5, fart = 1): Rad[] => Array.from({ length: n }, (_, i) => ['bubblor', styrka * (1 - (i / n) * 0.45), om + ((i + Math.random() * 0.6) / n) * over, { fart: fart * slump(0.8, 1.3) }]);
