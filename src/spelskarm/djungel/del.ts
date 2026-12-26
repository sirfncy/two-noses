import type { Djungeln } from '../../regler/djungeln';
import type { Handelse } from '../../regler/varld';
import type { Bilden } from '../kapitelvy';
import type { Stilla } from '../oken/stilla';
import type { Pensel, Varldsvy } from '../varldsvy';
import type { Vy } from '../vy';

export { blanda, darr, fjader, klam, knappover, mjuk, mot, nara, raknar, Tassplats, vaxer } from '../kontor/del';
/** Allt som står stilla i hela kapitlet: det som kastar skugga, och det som bara är till för ögat. */
export interface Fast { stort: Stilla; pynt: Stilla; bort: Stilla }
/** Det som varje del av djungelns bild får: vyn, penseln, reglernas läge, vem som är liten och stor, och det som står stilla. */
export interface Scen { vy: Varldsvy; pensel: Pensel; d: Djungeln; liten: 0 | 1; stor: 0 | 1; fast: Fast }
/** Det en del kan göra varje bild, när hundarna står på plats, och när något händer. */
export interface Del {
  rita?(bild: Bilden, t: number, dt: number): void;
  handelse?(vy: Vy, h: Handelse): void;
}
