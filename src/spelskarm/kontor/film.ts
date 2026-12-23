import type { Bilden } from '../kapitelvy';
import type { Varldsvy } from '../varldsvy';

/** En scen som spelas i kapitlets egen värld. Den får sista ordet i varje bild, när allt annat har ställt sig: landningen före kapitlet och återföreningen efter. */
export interface Filmen { efter(vy: Varldsvy, bild: Bilden, t: number, dt: number): void }
export const film: { nu: Filmen | null } = { nu: null };
