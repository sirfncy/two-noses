import * as THREE from 'three';
import { iOknen } from '../regler/oknen';
import type { Kapitelvy } from './kapitelvy';
import { film } from './kontor/film';
import { titta } from './kontor/snitt';
import { malat } from './former';
import { bollen } from './oken/bollen';
import type { Del, Fast, Scen } from './oken/del';
import { guldfarg, svalfarg } from './oken/farg';
import { grottan } from './oken/grottan';
import { hettan } from './oken/hetta';
import { kaktussaft } from './oken/kaktussaft';
import { kamelloppet } from './oken/kameler';
import { karavanen } from './oken/karavan';
import { lossand } from './oken/lossand';
import { marken } from './oken/mark';
import { mattan } from './oken/mattan';
import { mumien } from './oken/mumien';
import { ekar, musiken, slingorna, spelaOknen, underlaget } from './oken/okenljud';
import { oasen } from './oken/oasen';
import { oasrittvyn } from './oken/oasrittvy';
import { ormen } from './oken/ormen';
import { pynt } from './oken/pynt';
import { pyramiden } from './oken/pyramiden';
import { ryggvyn } from './oken/ryggvy';
import { solporten } from './oken/solporten';
import { solsalen } from './oken/solsalen';
import { soluret } from './oken/soluret';
import { himlen, kameran, ljuset } from './oken/stamning';
import { Stilla } from './oken/stilla';
import { timglaset } from './oken/timglaset';
import { toppen } from './oken/toppen';
import { vakterna } from './oken/vakterna';
import { vilkamelerna } from './oken/vilkameler';
import { tryggt } from './tryggt';

/** Kapitel 8 i bild och ljud: soluret, oasen, pyramiden och den flygande mattan. Delarna ligger i `src/spelskarm/oken/`. */
let delar: Del[] = [];
const mitt = [new THREE.Vector3(), new THREE.Vector3()];

export const oknvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, _bana, pensel) {
    const fast: Fast = { sten: new Stilla(), guld: new Stilla(guldfarg, 0.04), sval: new Stilla(svalfarg), pynt: new Stilla(malat, 0.05, false) };
    const s: Scen = { vy, pensel, o: iOknen(vy.v), liten: vy.v.med('skall') as 0 | 1, stor: vy.v.med('klibb') as 0 | 1, fast };
    himlen(vy);
    marken(vy);
    delar = [hettan(s), soluret(s), solporten(s), kaktussaft(s), grottan(s), kamelloppet(s), oasen(s), vilkamelerna(s), oasrittvyn(s), karavanen(s), ryggvyn(s), bollen(s), lossand(s), ormen(s), pyramiden(s), vakterna(s), solsalen(s), mumien(s), timglaset(s), mattan(s), toppen(s), pynt(s)];
    Object.values(fast).forEach((q) => q.bygg(vy));
  },
  // Allt ritas av kapitlets egna filer. Blocken är bara kroppar.
  block: () => true,
  handelse(vy, h, liten) {
    delar.forEach((d) => tryggt(d, () => d.handelse?.(vy, h)));
    if (!vy.varld) return false;
    ekar(h, liten);
    return spelaOknen(vy.varld.v, h, liten);
  },
  underlag: (v, i) => underlaget(v, i) ?? null,
  musik: musiken,
  // Solglasögonen sitter på statyns nos, så `oken/toppen.ts` ritar dem och ringarna där man ylar.
  sak: () => ({ form: new THREE.Object3D(), vrid: 0 }),
  ylring: () => false,
  // Tidsmaskinen kommer upp först.
  slutEfter: 7.4,
  kamera: kameran,
  rita(vy, bild, t, dt) {
    const H = vy.v.hundar;
    for (const h of bild.hundar) h.hallning = {};
    titta(mitt[0].set(H[0].x, H[0].y + 0.5, H[0].z), mitt[1].set(H[1].x, H[1].y + 0.7, H[1].z));
    ljuset(vy, bild, dt);
    delar.forEach((d) => tryggt(d, () => d.rita?.(bild, t, dt)));
    slingorna(vy, dt);
    film.nu?.efter(vy, bild, t, dt);
  },
};
