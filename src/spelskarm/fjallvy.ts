import type { Fjallet } from '../regler/fjallet';
import { bygg } from './fjall';
import type { Kapitelvy } from './kapitelvy';
import type { Marken } from './fjallmark';
import type { Varldsvy } from './varldsvy';

/** Norrskensfjället i bild. */
export const reglerna = (vy: Varldsvy) => vy.v.egna as Fjallet;
export let marken: Marken;
export const fjallvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, b) {
    marken = bygg(vy, b);
  },
  rita(vy, { kam }) {
    // Himlen följer med upp för fjället. Topparna långt borta sjunker lite för varje avsats.
    vy.fjarran.position.y = (kam.position.y - 13) * 0.82;
  },
};
