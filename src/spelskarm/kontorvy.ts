import * as THREE from 'three';
import { kontoret } from '../regler/kontoret';
import type { Kapitelvy } from './kapitelvy';
import { blacket } from './kontor/blacketvy';
import { akvariet } from './kontor/bubbelvy';
import type { Del, Scen } from './kontor/del';
import { Mjukhopp } from './mjukhopp';
import { dammen } from './kontor/dammen';
import { dominon } from './kontor/dominovy';
import { sistaDorren } from './kontor/dorrvy';
import { kungkatten } from './kontor/kattvy';
import { laset } from './kontor/lasvy';
import { entren } from './kontor/entre';
import { film } from './kontor/film';
import { flakten } from './kontor/flaktvy';
import { garden } from './kontor/gardvy';
import { hallen } from './kontor/hallvy';
import { halslagaren } from './kontor/halslagsvy';
import { rorposten } from './kontor/rorvy';
import { hamstern } from './kontor/hamstervy';
import { hissen } from './kontor/hissvy';
import { jalusin } from './kontor/jalusivy';
import { musiken, musikton, slingorna, spelaKontoret } from './kontor/kontorsljud';
import { kaffet } from './kontor/kaffevy';
import { kopian } from './kontor/kopiavy';
import { krafterna } from './kontor/kraftvy';
import { lamporna } from './kontor/lampvy';
import { musen } from './kontor/musvy';
import { papegojan } from './kontor/papegojvy';
import { pappret } from './kontor/pappersvy';
import { planet } from './kontor/planvy';
import { robotrummen } from './kontor/robotrum';
import { stolsracet } from './kontor/racvy';
import { rummet } from './kontor/rum';
import { Slutet } from './kontor/slutet';
import { stadroboten } from './kontor/stadrobot';
import { stadslinjen } from './kontor/stadslinje';
import { kameran, ljuset, sikten } from './kontor/stamning';
import { titta } from './kontor/snitt';
import { tangenterna } from './kontor/tangentvy';
import { trappan } from './kontor/trappvy';
import { tryggt } from './tryggt';

/** Kapitel 10 i bild och ljud: entrén, kontorslandskapet, glashissen och den sista dörren. Delarna ligger i `src/spelskarm/kontor/`. */
let delar: Del[] = [], slutet: Slutet | null = null, mjukhopp = new Mjukhopp();
const [a, b] = [new THREE.Vector3(), new THREE.Vector3()];

export const kontorvy: Kapitelvy = {
  egenLuft: true,
  forbered: () => slutet!.scener(),
  bygg(vy, bana, pensel) {
    const s: Scen = { vy, pensel, k: kontoret(vy.v), liten: vy.v.med('skall') as 0 | 1, stor: vy.v.med('klibb') as 0 | 1 };
    rummet(vy, bana, pensel);
    delar = [musen(s), ...entren(s), papegojan(s), dammen(s), halslagaren(s), hamstern(s), lamporna(s), kaffet(s), kopian(s), krafterna(s), akvariet(s), rorposten(s), pappret(s), flakten(s), planet(s), hallen(s), garden(s), hissen(s), dominon(s), robotrummen(s), stadroboten(s), blacket(s), jalusin(s), tangenterna(s), stolsracet(s), trappan(s), sistaDorren(s), laset(s), kungkatten(s)];
    slutet = new Slutet(vy);
    mjukhopp = new Mjukhopp();
  },
  // Allt ritas av kapitlets egna filer. Blocken är bara kroppar.
  block: () => true,
  handelse(vy, h, liten) {
    delar.forEach((d) => tryggt(d, () => d.handelse?.(vy, h)));
    return !!vy.varld && spelaKontoret(vy.varld.v, h, liten);
  },
  // I rummet bakom den sista dörren är golvet av trä.
  underlag: () => (film.nu instanceof Slutet ? 'tra' : null),
  musik: musiken,
  musikton,
  kamera: kameran,
  sikt: sikten,
  slut: (vy) => slutet!.borja(vy),
  rita(vy, bild, t, dt) {
    stadslinjen(vy);
    ljuset(vy, bild, dt);
    slingorna(vy, dt);
    const [x, y] = bild.hundar.map((h) => h.f.g.position);
    titta(a.copy(x).setY(x.y + 0.45), b.copy(y).setY(y.y + 0.65));
    for (const h of bild.hundar) h.hallning = {};
    delar.forEach((d) => tryggt(d, () => d.rita?.(bild, t, dt)));
    if (!film.nu) mjukhopp.rita(bild.hundar, dt);
    delar.forEach((d) => tryggt(d, () => d.efter?.(bild, t, dt)));
    film.nu?.efter(vy, bild, t, dt);
  },
};
