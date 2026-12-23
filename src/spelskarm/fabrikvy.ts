import type { Bana, Block } from '../regler/bana';
import { fabrik } from '../regler/fabriken';
import type { Varld } from '../regler/varld';
import { degmaskinsvy, maskinkamera } from './degmaskinsvy';
import { degrumsvy, Superring } from './degrumsvy';
import { bandvy, framsidor, lopbandvy, reglagevy, skopvy } from './fabriksband';
import { hallen } from './fabrikshall';
import { kajvy, kassen } from './fabrikskaj';
import { intagsvy } from './fabriksintag';
import { fabrikshandelse, slingor } from './fabriksljud';
import type { Kapitelvy } from './kapitelvy';
import { prylvy, trampolin } from './fabriksprylar';
import { kontrollvy } from './kontrollvy';
import { kladdvy } from './kladdvy';
import type { Pensel, Varldsvy } from './varldsvy';

/** Ringen som slår ut när ett skall träffar något som vännen håller fast. */
let ring: Superring | null = null;
/** Godisfabriken i bild: hallen, banden, kontrollrummen, degrummet och degmaskinen. */
export const fabrikvy: Kapitelvy = {
  egenLuft: true,
  forbered: true,
  bygg(vy: Varldsvy, b: Bana, pensel: Pensel) {
    const f = fabrik(vy.v);
    hallen(vy, b, pensel);
    bandvy(vy, f, pensel);
    reglagevy(vy, f, pensel);
    lopbandvy(vy, f, pensel);
    skopvy(vy, f, pensel);
    framsidor(pensel, f);
    kontrollvy(vy, f, pensel);
    degrumsvy(vy, f, pensel);
    degmaskinsvy(vy, f, pensel);
    prylvy(vy, b, f, pensel);
    kajvy(vy, f, pensel);
    kladdvy(vy, f);
    intagsvy(vy);
    slingor(vy, f);
    ring = new Superring(vy);
  },
  block: (_vy: Varldsvy, _q: Block) => true,
  hyss: trampolin,
  sak: kassen,
  handelse: (vy, h) => fabrikshandelse(vy, h, ring),
  // Utanför lastporten knarrar snön under tassarna.
  underlag: (v, i) => (v.hundar[i].z < fabrik(v).data.port.z - 0.4 ? 'sno' : null),
  kamera: (v: Varld) => maskinkamera(fabrik(v), (v.hundar[0].z + v.hundar[1].z) / 2),
};
