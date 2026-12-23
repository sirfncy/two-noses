import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, Hall, HUND, klam, mjuk, PI, vrid, type Del, type I, type P2, type Rum } from './grund';

const B = INST.kontor.ballong;
/** Ljusgården som de svävar över, var ballongerna är knutna, och rosettens två ändar. Den blå är den lillas. */
export const LJUSGARD = { z0: -201, z1: -211 } as const, KNUT = { x: 0, z: -198.6 } as const, ANDAR: { liten: P2; stor: P2 } = { liten: [-2.1, -197.7], stor: [2.1, -197.7] };

/** Månens minne: ballonger knutna med en rosett. Drar båda i var sin ände går knuten upp, och då svävar de över i långa månhopp och styr tillsammans. */
export class Ballongerna implements Del {
  /** Hur uppdragen rosetten är, från 0 till 1. */
  knut = 0;
  readonly drar: [boolean, boolean] = [false, false];
  flyger = false;
  klar: boolean;
  x: number = KNUT.x;
  y = 0;
  z: number = KNUT.z;
  /** Hur mycket de lutar åt sidan, och sekunder sedan de lyfte och släppte. */
  sida = 0;
  tid = 0;
  sluppna = 0;
  private hall;
  constructor(private r: Rum) {
    this.hall = new Hall(r.v);
    this.klar = r.bygg.lost('ballongerna');
    if (this.klar) this.sluppna = 99;
  }
  private anden = (i: I): P2 => (i === this.r.liten ? ANDAR.liten : ANDAR.stor);
  private vid = (h: HundLage, i: I) => !this.klar && !this.flyger && avst(h, ...this.anden(i)) < 1.4;
  /** Där hunden hänger under ballongerna, räknat från mitten. */
  hanger = (i: I) => (i === this.r.liten ? -0.95 : 0.95);
  handling(h: HundLage, i: I) { return i === this.r.liten && this.vid(h, i) ? { typ: 'egen' as const, id: 'rosetten' } : null; }
  grepp() { return this.klar || this.flyger ? [] : [{ id: 'rosetten', x: ANDAR.stor[0] - 0.7, z: ANDAR.stor[1] - 0.4, r: -4 }]; }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (!this.flyger) return this.iGropen(h, i);
    if (i === 0) this.flyg(s);
    else this.vill = s.x;
    // Den landade just.
    if (!this.flyger) return true;
    const upp = mjuk(this.tid / 0.5), hx = this.x + this.hanger(i) + Math.sin(this.tid * 2.1 + i * 2) * 0.12 + this.sida * 0.25, hz = this.z + (i ? 0.15 : -0.15);
    Object.assign(h, { x: h.x + (hx - h.x) * Math.max(0.15, upp), y: h.y + (this.y - h.y) * 0.3, z: h.z + (hz - h.z) * Math.max(0.15, upp), vx: 0, vz: 0, vy: 0, paMarken: false, ombord: 'ballongerna', knuffar: false, fast: '' });
    h.vinkel += vrid(h.vinkel, PI - this.sida * 0.5) * Math.min(1, DT * 4);
    return true;
  }
  private vill = 0;
  /** Den som går ner i ljusgården studsar upp igen från det mjuka på botten. */
  private iGropen(h: HundLage, i: I) {
    if (h.y > -1.1 || h.z > LJUSGARD.z0 + 0.3 || h.z < LJUSGARD.z1 - 0.3) return false;
    this.r.bygg.hand('kontor:bollhav', h.x, -0.8, h.z, i);
    this.r.bagar.starta(i, [klam(h.x, -5, 5), 0, this.klar && h.z < (LJUSGARD.z0 + LJUSGARD.z1) / 2 ? LJUSGARD.z1 - 1.6 : LJUSGARD.z0 + 1.2], 0.8, 2, { snurr: 1 });
    return true;
  }
  private flyg(s: Styrning) {
    // Styr båda åt samma håll går det fort, åt var sitt håll nästan inte alls.
    const styr = klam((s.x + this.vill) / 2, -1, 1);
    this.tid += DT;
    this.sida += (styr - this.sida) * Math.min(1, DT * 3);
    this.x = klam(this.x + this.sida * B.sida * DT, -7, 7);
    const hela = KNUT.z - LJUSGARD.z1 + 2.6, vag = klam((KNUT.z - this.z) / hela, 0, 1), fart = B.fart * klam(this.tid / 0.9, 0, 1) * (vag > 0.86 ? 0.6 : 1);
    this.z -= fart * DT;
    // Tre långa månhopp: upp fort, sedan sakta ner, och upp igen strax ovanför kanten.
    this.y = Math.max(0, Math.sin(PI * mjuk(vag)) * 1.5 + Math.abs(Math.sin(vag * PI * 3)) * 1.35 * (1 - vag * 0.35));
    if (vag < 1) return;
    this.flyger = false;
    this.klar = true;
    this.y = 0;
    this.sluppna = 0;
    for (const i of HUND) this.r.v.hundar[i].ombord = '';
    this.r.bygg.hand('kontor:landar', this.x, 0.5, this.z);
    this.r.bygg.framsteg();
    for (const i of HUND) this.r.bagar.starta(i, [this.x + this.hanger(i) * 1.2, 0, this.z - 0.5], 0.2, 0.05);
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, liten, stor } = this.r;
    if (this.klar) return void (this.sluppna += DT);
    if (this.flyger) return;
    const forr = this.drar[0] || this.drar[1];
    this.drar[liten] = this.hall.las(liten, this.vid(v.hundar[liten], liten) ? 'rosetten' : '', styr[liten]);
    this.drar[stor] = v.hundar[stor].fast === 'rosetten';
    if ((this.drar[0] || this.drar[1]) && !forr) bygg.hand('kontor:drar', KNUT.x, 0.8, KNUT.z);
    const bada = this.drar[0] && this.drar[1];
    this.knut = klam(this.knut + (bada ? DT / B.knyter : -DT / 0.3), 0, 1);
    if (this.knut < 1) return;
    this.flyger = true;
    this.tid = 0;
    for (const h of v.hundar) h.ombord = 'ballongerna';
    bygg.hand('kontor:svavar', KNUT.x, 1.5, KNUT.z);
    bygg.framsteg();
  }
  losta() { return this.klar ? ['ballongerna'] : []; }
  runt(): [number, number, number][] { return this.klar || this.flyger ? [] : [[KNUT.x, KNUT.z, 0.55]]; }

  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.flyger) return null;
    // Den hänger med åt samma håll som den andra. Två datorer siktar på godiset.
    const v = this.r.v, mal = v.bana.godis.map((g, n) => ({ g, n })).filter(({ g, n }) => !v.godis.has(n) && g.y > 1.6 && g.z < this.z - 0.4 && g.z > this.z - 7 && g.z < KNUT.z).sort((a, b) => b.g.z - a.g.z)[0];
    s.x = ledare ? klam(((mal?.g.x ?? 0) - this.x) * 0.9, -1, 1) : i === 1 ? klam(this.sida * 2, -1, 1) : klam(this.vill * 1.2, -1, 1);
    return s;
  }
  mal(i: I): Mal | null {
    if (this.klar || this.flyger) return null;
    const [x, z] = this.anden(i);
    return { x: x + (i === this.r.liten ? -0.4 : 0.5), z: z + 0.7, nara: 0.4, gor: 'hall' };
  }
}
