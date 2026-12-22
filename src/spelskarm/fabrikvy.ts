import type { Bana, Block } from '../regler/bana';
import { fabrik } from '../regler/fabriken';
import type { Varld } from '../regler/varld';
import { degmaskinsvy, maskinkamera } from './degmaskinsvy';
import { degrumsvy } from './degrumsvy';
import { bandvy, framsidor, lopbandvy, reglagevy, skopvy } from './fabriksband';
import { hallen } from './fabrikshall';
import type { Kapitelvy } from './kapitelvy';
import { kontrollvy } from './kontrollvy';
import { kladdvy } from './kladdvy';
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
    degmaskinsvy(vy, f, pensel);
    kladdvy(vy, f);
  },
  block: (_vy: Varldsvy, _q: Block) => true,
  kamera: (v: Varld) => maskinkamera(fabrik(v), (v.hundar[0].z + v.hundar[1].z) / 2),
};
