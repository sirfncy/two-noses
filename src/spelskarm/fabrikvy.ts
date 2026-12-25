import type { Bana, Block } from '../regler/bana';
import { fabrik } from '../regler/fabriken';
import type { Varld } from '../regler/varld';
import { Chokladhundar } from './chokladhund';
import { Chokladkamera } from './chokladkamera';
import { chokladvy } from './chokladvy';
import { degmaskinsvy, maskinkamera } from './degmaskinsvy';
import { degrumsvy, Superring } from './degrumsvy';
import { bandvy, framsidor, lopbandvy, reglagevy, skopvy } from './fabriksband';
import { hallen } from './fabrikshall';
import { kajvy, kassen } from './fabrikskaj';
import { intagsvy } from './fabriksintag';
import { fabrikshandelse, slingor } from './fabriksljud';
import type { Kapitelvy } from './kapitelvy';
import { prylvy, trampolin } from './fabriksprylar';
import { godiskraftvy } from './godiskraftvy';
import { kontrollvy } from './kontrollvy';
import { ballongvy } from './ballongvy';
import { lakritsvy } from './lakritsvy';
import { popcornvy } from './popcornvy';
import { kladdvy } from './kladdvy';
import { klibbvy } from './klibbvy';
import { sockervy } from './sockervy';
import type { Pensel, Varldsvy } from './varldsvy';

/** Ringen som slår ut när ett skall träffar något som vännen håller fast. */
let ring: Superring | null = null;
/** Kameran och hundarnas ställningar i chokladkanan. */
let kanan: { kamera: Chokladkamera; hundar: Chokladhundar } | null = null;
/** Det som har fastnat i pälsen. */
let kladd: ReturnType<typeof kladdvy> | null = null;
/** Tassarna och trådarna när någon sitter i sockerklibbet. */
let klibb: ReturnType<typeof klibbvy> | null = null;
/** Strösslet runt den som har rus i benen. */
let socker: ReturnType<typeof sockervy> | null = null;
/** Grindarna, kuddarna och brädan, och godiset med krafterna i. */
let krafter: ReturnType<typeof godiskraftvy> | null = null;
/** Godisfabriken i bild: hallen, banden, kontrollrummen, degrummet, degmaskinen och chokladkanan. */
export const fabrikvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy: Varldsvy, b: Bana, pensel: Pensel) {
    const f = fabrik(vy.v);
    hallen(vy, b, pensel);
    bandvy(vy, f, pensel);
    reglagevy(vy, f, pensel);
    lopbandvy(vy, f, pensel);
    skopvy(vy, f, pensel);
    framsidor(pensel, f, vy.v.bana.block);
    popcornvy(vy, f, pensel);
    lakritsvy(vy, f, pensel);
    ballongvy(vy, f, pensel);
    kontrollvy(vy, f, pensel);
    degrumsvy(vy, f, pensel);
    degmaskinsvy(vy, f, pensel);
    chokladvy(vy, f, pensel);
    prylvy(vy, b, f, pensel);
    kajvy(vy, f, pensel);
    klibb = klibbvy(vy, f, pensel);
    socker = sockervy(vy, f, pensel);
    krafter = godiskraftvy(vy, f, pensel);
    kladd = kladdvy(vy, f);
    intagsvy(vy);
    slingor(vy, f);
    ring = new Superring(vy);
    kanan = { kamera: new Chokladkamera(f), hundar: new Chokladhundar(f) };
  },
  block: (_vy: Varldsvy, _q: Block) => true,
  hyss: trampolin,
  sak: kassen,
  handelse: (vy, h) => fabrikshandelse(vy, h, ring),
  // Utanför lastporten knarrar snön under tassarna.
  underlag: (v, i) => (v.hundar[i].z < fabrik(v).data.port.z - 0.4 ? 'sno' : null),
  kamera: (v: Varld) => maskinkamera(fabrik(v), (v.hundar[0].z + v.hundar[1].z) / 2),
  rita(vy, { kam, hundar }, t, dt) {
    kanan?.hundar.rita(vy, hundar, t, dt);
    klibb?.(hundar, t, dt);
    kladd?.(hundar, t);
    socker?.(hundar, t, dt, kam);
    krafter?.(hundar, t, dt);
    kanan?.kamera.rita(vy, kam, dt);
  },
};
