import { INST } from '../installningar';
import type { Mal } from '../regler/bana';
import type { Styrning } from '../regler/styrning';
import type { Varld } from '../regler/varld';

const V = INST.hjalp.vink;

/** Vart datorns hund tittar för att visa något, och om hela kroppen vänder sig dit. */
export interface Vink { hund: 0 | 1; dit: [x: number, y: number, z: number]; vander: boolean }

/**
 * Datorns hund visar vad han vill. När han är klar med sitt och väntar på spelaren tittar han på spelaren, vänder sig mot det som spelaren ska göra, skäller till lite och tittar tillbaka.
 * Det är bara bild och ljud: reglerna märker ingenting. Den som redan är på väg dit, eller håller på, får vara i fred.
 */
export class Vinken {
  /** Sant i den enda bild då han skäller. */
  skall = false;
  /** Så många gånger har han visat samma sak. */
  antal = 0;
  private still = 0;
  /** Sekunder som spelaren inte har kommit närmare, och hur länge det dröjer till nästa gång. */
  private utan = 0;
  private tid = -1;
  private bast = Infinity;
  private moment = '';
  private tryck = 0;
  private nasta = 0;
  private sak: Mal | null = null;
  private dit: Vink['dit'] = [0, 0, 0];

  /** `s` är vad datorns hund tryckte senast. `dator` är null när båda har en spelare. */
  steg(v: Varld, dator: 0 | 1 | null, s: Styrning, dt: number): Vink | null {
    this.skall = false;
    const m = dator === null || v.klar ? null : v.moment();
    if (dator === null || !m) return this.glom(), null;
    const jag = v.hundar[dator], i = dator ? 0 : 1, van = v.hundar[i], ledig = (h: typeof jag) => !h.bubbla && !h.dricker && !h.klattrar;
    if (m.id !== this.moment) this.glom(), (this.moment = m.id);
    this.still = Math.hypot(s.x, s.z) < 0.1 && !s.formaga && !s.hopp && Math.hypot(jag.vx, jag.vz) < 0.3 && !jag.knuffar && ledig(jag) && ledig(van) ? this.still + dt : 0;
    // Vad spelaren ska göra räknas bara ut några gånger i sekunden.
    if ((this.nasta -= dt) <= 0) {
      this.nasta = 0.25;
      this.sak = (v.typer[i].formaga === 'skall' ? m.skall : m.klibb)(v, i);
    }
    const q = this.sak, avst = q ? Math.hypot(q.x - van.x, q.z - van.z) : 0, nara = (q?.nara ?? 0.8) + V.nara, tryckt = van.antalHopp + van.antalFormaga + van.antalGrav + (van.antalBett ?? 0);
    // Kommer spelaren närmare, eller trycker på rätt ställe, har den redan förstått.
    const framat = avst < this.bast - 1 || (tryckt !== this.tryck && avst < nara) || (avst < nara && (!!van.fast || van.hallerFormaga)) || van.knuffar;
    this.tryck = tryckt;
    if (framat || v.utanFramsteg < dt * 1.5) (this.bast = avst), (this.utan = 0);
    this.utan += dt;
    if (this.tid < 0) {
      if (!q || (avst < nara && !q.gor) || this.still < V.still || this.utan < V.efter + Math.min(this.antal, V.mest) * V.paus) return null;
      this.tid = 0;
      this.antal++;
      this.dit = [q.x, (v.golvet(dator, q.x, q.z, jag.y) ?? jag.y) + 0.5, q.z];
    }
    // Har han fått något att göra själv slutar han på en gång.
    if (!this.still || !q || this.tid >= V.slut) return (this.tid = -1), (this.utan = Math.min(this.utan, 0)), null;
    const fore = this.tid;
    this.tid += dt;
    this.skall = fore < V.skall && this.tid >= V.skall && !m.tyst;
    const visar = this.tid >= V.sak[0] && this.tid < V.sak[1];
    return { hund: dator, dit: visar ? this.dit : [van.x, van.y + v.typer[i].kropp.hojd, van.z], vander: jag.paMarken && !jag.ombord && !jag.fast && !jag.snurr && !jag.lutar && !v.egna.trampar?.(dator) };
  }
  private glom() {
    this.still = this.utan = this.antal = 0;
    this.tid = -1;
    this.bast = Infinity;
    this.moment = '';
    this.sak = null;
    this.nasta = 0;
  }
}
