import type { Oknen } from '../../regler/oknen';
import type { Handelse } from '../../regler/varld';
import type { Bilden } from '../kapitelvy';
import type { Pensel, Varldsvy } from '../varldsvy';
import type { Vy } from '../vy';
import type { Stilla } from './stilla';

export { blanda, darr, fjader, klam, knappover, mjuk, mot, nara, Tassplats } from '../kontor/del';
/** Allt som står stilla i hela kapitlet, samlat efter material: huggen sten, guld, sval sten och det som bara är till för ögat och därför inte kastar någon skugga. */
export interface Fast { sten: Stilla; guld: Stilla; sval: Stilla; pynt: Stilla }
/** Det som varje del av öknens bild får: vyn, penseln, reglernas läge, vem som är liten och stor, och det som står stilla. */
export interface Scen { vy: Varldsvy; pensel: Pensel; o: Oknen; liten: 0 | 1; stor: 0 | 1; fast: Fast }
/** Det en del kan göra varje bild, när hundarna står på plats, och när något händer. */
export interface Del {
  rita?(bild: Bilden, t: number, dt: number): void;
  handelse?(vy: Vy, h: Handelse): void;
}
