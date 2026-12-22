import type { Bana, Block } from '../regler/bana';
import { fabrik } from '../regler/fabriken';
import { degrumsvy } from './degrumsvy';
import { bandvy, framsidor, lopbandvy, reglagevy, skopvy } from './fabriksband';
import { hallen } from './fabrikshall';
import type { Kapitelvy } from './kapitelvy';
import { kontrollvy } from './kontrollvy';
import type { Pensel, Varldsvy } from './varldsvy';

/** Godisfabriken i bild: hallen, banden, kontrollrummen, degrummet och degmaskinen. */
export const fabrikvy: Kapitelvy = {
  inne: true,
  bygg(vy: Varldsvy, b: Bana, pensel: Pensel) {
    const f = fabrik(vy.v);
    hallen(vy, b, pensel);
    bandvy(vy, f, pensel);
    reglagevy(vy, f, pensel);
    lopbandvy(vy, f, pensel);
    skopvy(vy, f, pensel);
    framsidor(vy, pensel, f);
    kontrollvy(vy, f, pensel);
    degrumsvy(vy, f, pensel);
  },
  block: (_vy: Varldsvy, _q: Block) => true,
};
