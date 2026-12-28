import { INST } from '../../installningar';
import { Ihop, stjarnsmall } from '../samspel';
import { STILLA, type Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { Varld } from '../varld';

const DT = INST.steg, N = INST.oken.vakt;

export interface Vaktplan {
  /** Porten in i pyramiden: var den står, golvet, bredden och höjden. */
  z: number;
  golv: number;
  b: number;
  h: number;
  /** Plattan framför var och en av stenhundarna: den lillas och den storas. */
  plattor: [x: number, z: number][];
}

/**
 * Vakterna. Två hundar av sten vaktar porten till pyramiden, och de härmar hundarna framför dem. Hoppar båda på en gång på var sin platta landar stenhundarna också på en gång.
 * Då skakar marken, och stenporten sjunker ett hack. Efter tre dunsar är den nere.
 */
export class Vakterna {
  /** Så många gånger har de dunsat ihop, och sekunder sedan porten började gå hela vägen ner, eller 0. */
  slag = 0;
  oppen = 0;
  readonly ihop = new Ihop(N.ihop);
  /** Sekunder i luften ovanför den egna plattan, för var och en. */
  readonly luft: [number, number] = [0, 0];
  private port: Kroppen;
  constructor(private v: Varld, private bygg: Byggare, readonly d: Vaktplan) {
    this.port = bygg.block({ x: 0, topp: d.golv + d.h, z: d.z, b: d.b, h: d.h + 0.4, d: 0.9, typ: 'osynlig' });
    if (bygg.lost('vakterna')) (this.oppen = 9), (this.slag = N.slag), this.port.form.setEnabled(false);
  }
  /** Numret på plattan: den lilla har den vänstra och den stora den högra. */
  nr(i: 0 | 1) {
    return this.v.typer[i].storlek === 'liten' ? 0 : 1;
  }
  pa(i: 0 | 1) {
    const h = this.v.hundar[i], [x, z] = this.d.plattor[this.nr(i)];
    return !h.ombord && !h.bubbla && Math.abs(h.y - this.d.golv) < 3 && Math.hypot(h.x - x, h.z - z) < N.r;
  }
  steg() {
    if (this.oppen) return void (this.oppen += DT);
    this.ihop.steg();
    for (const i of [0, 1] as const) {
      const h = this.v.hundar[i];
      if (!h.paMarken) { this.luft[i] = this.pa(i) ? this.luft[i] + DT : 0; continue; }
      if (this.luft[i] > N.luft && this.pa(i)) this.landar(i);
      this.luft[i] = 0;
    }
  }
  private landar(i: 0 | 1) {
    const [x, z] = this.d.plattor[this.nr(i)];
    this.ihop.tryck(i);
    this.bygg.hand('oken:vakt', x, this.d.golv, z, i, this.nr(i));
    if (!this.ihop.bada) return;
    stjarnsmall(this.v, this.bygg, this.ihop.sedan, 0, this.d.golv + 2, this.d.z + 0.6);
    this.ihop.glom();
    this.slag++;
    this.bygg.hand('oken:vakthopp', 0, this.d.golv, this.d.z + 0.6, i, this.slag);
    this.bygg.framsteg();
    if (this.slag < N.slag) return;
    this.oppen = DT;
    this.port.form.setEnabled(false);
    this.bygg.hand('oken:stenport', 0, this.d.golv, this.d.z, i);
  }
  losta() {
    return this.oppen ? ['vakterna'] : [];
  }
  /** Datorns hund hoppar när vännen gör det. Leder den själv hoppar den i takt, och då hinner vännen med. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const van = i ? 0 : 1, h = this.v.hundar[i], [x, z] = this.d.plattor[this.nr(i)];
    if (this.oppen || !this.pa(i) || Math.hypot(h.x - x, h.z - z) > 0.6) return null;
    if (!this.pa(van)) return h.paMarken ? s : STILLA;
    const hopp = h.paMarken && (ledare ? this.v.stegNr % N.takt === 0 : this.luft[van] > 0.03 && this.luft[van] < 0.3);
    return { ...STILLA, hopp: +hopp };
  }
}
