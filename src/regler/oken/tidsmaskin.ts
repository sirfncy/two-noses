import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import type { Byggare } from '../tillagg';
import type { Varld } from '../varld';

const DT = INST.steg, T = INST.oken.maskin;

/** Den gamla tidsmaskinen som sover under statyn på pyramidens topp. */
export interface Tidsplan {
  /** Mitten av ringen med timmar, och takets höjd. */
  x: number;
  y: number;
  z: number;
  /** Dit hundarna skuttar när taket börjar skaka: den lilla till vänster och den stora till höger. */
  fram: [P3, P3];
}
/** Kabinen: väggens radie, golvet, väggens överkant och plattan på taket där statyn sitter. Så högt reser den sig också. */
export const KABIN = { r: 2.3, golv: 0.28, vagg: 2.95, topp: 3.9, timmar: 12, /** Hålet i taket som den kommer upp ur. */ hal: 2.72 };

/**
 * När hundarna ylar träffar kvällens sista solstråle statyns solskiva. Timmarna i ringen tänds en efter en, stenarna glider isär och kabinen kommer upp med statyn på taket.
 * Den som står i vägen skuttar undan, och sedan går kabinen inte att gå igenom.
 */
export class Tidsmaskin {
  /** Sekunder sedan de ylade. */
  tid = 0;
  private kropp;
  private fri: [boolean, boolean] = [false, false];
  constructor(private v: Varld, private bygg: Byggare, readonly d: Tidsplan, private skutt: Skuttare) {
    this.kropp = bygg.rund(d.x, d.y + KABIN.topp, d.z, KABIN.r + 0.25, KABIN.topp, false);
  }
  /** Hur många timmar som lyser, från 0 till 12. */
  get timmar() {
    return klam(Math.floor((this.tid - T.timmar) / T.timme) + 1, 0, KABIN.timmar);
  }
  /** Så långt upp har kabinen kommit, från 0 till 1. */
  get upp() {
    return mjuk(klam((this.tid - T.stiger) / (T.uppe - T.stiger), 0, 1));
  }
  steg() {
    if (!this.v.klar) return;
    const { x, y, z, fram } = this.d, fore = this.tid, vid = (t: number) => fore < t && this.tid >= t;
    this.tid += DT;
    if (vid(T.strale)) this.bygg.hand('oken:strale', x, y + 2.8, z);
    for (let k = 0; k < KABIN.timmar; k++) if (vid(T.timmar + k * T.timme)) this.bygg.hand('oken:timtand', x + Math.sin((k / 6) * Math.PI) * 2, y, z + Math.cos((k / 6) * Math.PI) * 2, undefined, k);
    if (vid(T.skalv)) this.bygg.hand('oken:skalv', x, y, z);
    if (vid(T.stiger)) this.bygg.hand('oken:kabinen', x, y + 0.5, z);
    if (vid(T.uppe)) this.bygg.hand('oken:kabinuppe', x, y + KABIN.topp, z);
    if (vid(T.dorr)) this.bygg.hand('oken:kabindorr', x, y + 1.2, z + KABIN.r);
    if (this.tid < T.skalv) return;
    this.v.hundar.forEach((h, k) => {
      const i = k as 0 | 1, till = fram[this.v.typer[i].formaga === 'skall' ? 0 : 1];
      if (this.fri[i] || this.skutt.nu[i] || h.bubbla) return;
      this.fri[i] = true;
      if (Math.hypot(h.x - x, h.z - z) < 6.4) this.skutt.ivag(h, i, till, 0.62, 0.8, 0, () => { h.vinkel = Math.atan2(x - h.x, z - h.z); });
    });
    // Kabinen är tät så fort ingen står på stenarna.
    if (!this.kropp.form.isEnabled() && this.v.hundar.every((h) => Math.hypot(h.x - x, h.z - z) > KABIN.r + 0.85)) this.kropp.form.setEnabled(true);
    // De tittar på den medan den stiger.
    if (this.tid < T.dorr) this.v.hundar.forEach((h, k) => !this.skutt.nu[k] && Math.hypot(h.vx, h.vz) < 0.5 && vand(h, Math.atan2(x - h.x, z - h.z), 6));
  }
}
