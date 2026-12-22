import type { Fjallet } from '../regler/fjallet';
import { bygg } from './fjall';
import { isfargen, skallsken } from './fjallfarg';
import { Klumpar, Narflock } from './fjallflock';
import { Fjallhundar } from './fjallhund';
import type { Kapitelvy } from './kapitelvy';
import type { Marken } from './fjallmark';
import { Repvy } from './repvy';
import { Snovy } from './snovy';
import type { Varldsvy } from './varldsvy';

/** Norrskensfjället i bild. */
export const reglerna = (vy: Varldsvy) => vy.v.egna as Fjallet;
export let marken: Marken;
let rep: Repvy, hundarna: Fjallhundar, klumpar: Klumpar, sno: Snovy;
export const fjallvy: Kapitelvy = {
  egenLuft: true,
  bygg(vy, b) {
    const { m, kall } = bygg(vy, b);
    marken = m;
    hundarna = new Fjallhundar(vy, (x, z) => m.yta(x, z));
    klumpar = new Klumpar(vy, isfargen);
    rep = new Repvy(vy, kall);
    sno = new Snovy(vy, kall, klumpar, hundarna.rok);
    kall.klar(vy);
  },
  handelse(vy, h) {
    if (h.typ === 'skall') skallsken.value.set(h.x, h.z, 0, h.y);
    if (h.typ === 'fjall:snohund' && h.hund !== undefined) hundarna.snoa(h.hund);
    if (vy.varld) sno.handelse(h);
  },
  rita(vy, { kam, hundar }, t, dt) {
    // Himlen följer med upp för fjället. Topparna långt borta sjunker lite för varje avsats.
    vy.fjarran.position.y = (kam.position.y - 13) * 0.82;
    Narflock.fram = kam.position.z + 3;
    Narflock.bak = kam.position.z - 64;
    skallsken.value.z += dt;
    hundarna.rita(hundar, t, dt);
    rep.rita(hundar, t, dt);
    sno.rita(t, dt);
    klumpar.rita(dt);
  },
};
