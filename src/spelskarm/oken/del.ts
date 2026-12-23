import type { Oknen } from '../../regler/oknen';
import type { Handelse } from '../../regler/varld';
import type { Bilden } from '../kapitelvy';
import type { Pensel, Varldsvy } from '../varldsvy';
import type { Vy } from '../vy';

export { blanda, darr, fjader, klam, knappover, mjuk, mot, nara, Tassplats } from '../kontor/del';
/** Det som varje del av öknens bild får: vyn, penseln, reglernas läge och vem som är liten och stor. */
export interface Scen { vy: Varldsvy; pensel: Pensel; o: Oknen; liten: 0 | 1; stor: 0 | 1 }
/** Det en del kan göra varje bild, när hundarna står på plats, och när något händer. */
export interface Del {
  rita?(bild: Bilden, t: number, dt: number): void;
  handelse?(vy: Vy, h: Handelse): void;
}
