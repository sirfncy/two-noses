import * as THREE from 'three';
import { INST } from '../installningar';
import { iDjungeln } from '../regler/djungeln';
import { agget } from './djungel/aggvy';
import { aningar } from './djungel/aningar';
import { avskedet } from './djungel/avskedet';
import { chilin } from './djungel/chilivy';
import type { Del, Fast, Scen } from './djungel/del';
import { musiken, slingorna, spelaDjungeln, underlaget } from './djungel/djungelljud';
import { jaktkameran } from './djungel/jaktkamera';
import { forsen } from './djungel/forsvy';
import { jakt, skalv } from './djungel/jaktvy';
import { helikoptern } from './djungel/helivy';
import { langhalsarna } from './djungel/langhalsvy';
import { lava } from './djungel/lavavy';
import { lianerna } from './djungel/lianvy';
import { lunden } from './djungel/lunden';
import { marken } from './djungel/mark';
import { rex } from './djungel/rexvy';
import { ritten } from './djungel/rittvy';
import { himlen, kameran, ljuset } from './djungel/stamning';
import { skrap } from './djungel/skrapvy';
import { klubban } from './djungel/klubbvy';
import { flocken } from './djungel/flockvy';
import { flygodlorna } from './djungel/flygvy';
import { krokodilfloden } from './djungel/krokvy';
import { rovodlorna } from './djungel/rovvy';
import { ruinen } from './djungel/stenvy';
import { spillror } from './djungel/spillror';
import { svamparna } from './djungel/svampvy';
import { unge } from './djungel/ungvy';
import { malat } from './former';
import type { Kapitelvy } from './kapitelvy';
import { film } from './kontor/film';
import { titta } from './kontor/snitt';
import { Stilla } from './oken/stilla';
import { tryggt } from './tryggt';

/** Kapitel 9 i bild och ljud: långhalsarna, ritten, ägget, lianerna, tyrannosaurien och vulkanen. Delarna ligger i `src/spelskarm/djungel/`. */
let delar: Del[] = [];
const mitt = [new THREE.Vector3(), new THREE.Vector3()];

export const djungelvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, _bana, pensel) {
    const fast: Fast = { stort: new Stilla(), pynt: new Stilla(malat, 0.05, false), bort: new Stilla(malat, 0, false) };
    const s: Scen = { vy, pensel, d: iDjungeln(vy.v), liten: vy.v.med('skall') as 0 | 1, stor: vy.v.med('klibb') as 0 | 1, fast };
    vy.tillDimman = vy.naraSkuggor = true;
    himlen(vy);
    marken(vy);
    delar = [langhalsarna(s), flocken(s), ruinen(s), klubban(s), ritten(s), agget(s), flygodlorna(s), rovodlorna(s), chilin(s), lianerna(s), krokodilfloden(s), rex(s), jakt(s), aningar(s), svamparna(s), forsen(s), lava(s), unge(s), helikoptern(s), avskedet(s), skrap(s), spillror(s)];
    lunden(s);
    Object.values(fast).forEach((q: Stilla) => q.bygg(vy));
  },
  // Allt ritas av kapitlets egna filer. Blocken är bara kroppar.
  block: () => true,
  underlag: underlaget,
  musik: musiken,
  handelse(vy, h, liten) {
    delar.forEach((d) => tryggt(d, () => d.handelse?.(vy, h)));
    return !!vy.varld && spelaDjungeln(vy.varld.v, h, liten);
  },
  sak: () => ({ form: new THREE.Object3D(), vrid: 0 }),
  // Den stora har redan fångat hatten, och de ylar i luften.
  ylring: () => false,
  slutEfter: 5,
  kamera: kameran,
  // Gapet täcker bilden medan jakten börjar om.
  genast: (v) => { const { jakt: J } = iDjungeln(v), S = INST.dino.jakt.sluk; return J.lage === 'slukar' && J.tid > S.svart && J.tid < S.spott; },
  rita(vy, bild, t, dt) {
    const H = vy.v.hundar;
    for (const h of bild.hundar) h.hallning = {};
    titta(mitt[0].set(H[0].x, H[0].y + 0.5, H[0].z), mitt[1].set(H[1].x, H[1].y + 0.7, H[1].z));
    jaktkameran(bild, iDjungeln(vy.v).jakt, !!vy.film, dt);
    ljuset(vy, bild, dt);
    delar.forEach((d) => tryggt(d, () => d.rita?.(bild, t, dt)));
    film.nu?.efter(vy, bild, t, dt);
    // Marken skakar mjukt av stora steg, aldrig med ryck.
    if (skalv.nu > 0.01) bild.kam.position.y += Math.sin(t * 24) * 0.075 * skalv.nu;
    slingorna(vy, dt);
  },
};
