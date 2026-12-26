import { INST } from '../installningar';
import type { Rymd, Skallring } from './rymd';
import { klam, latt, snallt, vrid, type P3 } from './rymdtal';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Skallet blir en bro. Kåda ställer sig vid kanten, och precis när Echos ring kommer förbi hakar han i den med svansen och följer med över kratern.
 * Trycker han för tidigt eller för sent far ringen ut utan honom, och då får de lite bättre tid på sig nästa gång. Till slut räcker det att hålla svansen beredd.
 * Efter dem dras ett band av ljus. På andra sidan tar han öglan i munnen och drar. Så länge är det spänt, och då kan Echo springa över. Sedan sitter det kvar.
 */
const { rymd: { bro: B }, steg: DT } = INST;
export interface Brodata { id: string; x: number; /** Kanterna: den nära och den bortre. */ z: [number, number]; b: number }
export type Brolage = 'tom' | 'flyger' | 'slak' | 'klar';

export class Skallbro {
  lage: Brolage;
  /** Hur långt bandet har dragits ut, från 0 till 1. */
  ut = 0;
  /** Hur spänt det är, från 0 till 1. Bilden låter det hänga. */
  spand = 0;
  /** Ringar som har farit förbi honom. */
  missar = 0;
  /** Sekunder sedan han tryckte, sedan han ställde sig vid kanten och sedan ringen for förbi. */
  private tryckt = 99;
  private statt = 0;
  private paus = 99;
  private holl = false;
  /** Ringen som är hos honom just nu, och hur länge den har varit det. */
  private ring: Skallring | null = null;
  private hos = 0;
  private kropp: Kroppen;
  private fran: P3 = [0, 0, 0];
  constructor(private r: Rymd, readonly d: Brodata) {
    this.lage = r.bygg.lost(d.id) ? 'klar' : 'tom';
    if (this.lage === 'klar') this.ut = this.spand = 1;
    this.kropp = r.bygg.block({ x: d.x, topp: 0, z: (d.z[0] + d.z[1]) / 2, b: d.b, h: 0.3, d: d.z[0] - d.z[1] + 0.6, typ: 'bro' });
    this.kropp.form.setEnabled(this.lage === 'klar');
  }
  /** Var Kåda står: vid den nära kanten, och vid den bortre när han är över. */
  plats(bort = this.lage !== 'tom'): [number, number] {
    return [this.d.x, bort ? this.d.z[1] - 1.5 : this.d.z[0] + 1.1];
  }
  get vidKanten() {
    const h = this.r.v.hundar[this.r.kada], [x, z] = this.plats(false);
    return this.lage === 'tom' && h.paMarken && !h.ombord && Math.hypot(h.x - x, h.z - z) < 1.5;
  }
  /** Tryckte han nyss, så att svansen är ute? */
  get beredd() {
    const f = latt(this.missar);
    return this.vidKanten && (this.tryckt < snallt(B.fore, f) || (f >= 1 && this.r.v.hundar[this.r.kada].hallerFormaga));
  }
  /** Ska datorns Echo skälla? Så fort Kåda trycker, och annars i lugn takt när han står på sin plats. */
  get dags() {
    return this.vidKanten && (this.beredd || (this.statt > B.vantar && this.paus > B.vantar));
  }
  /** Kommer ringen just nu, så att Kåda ska trycka? */
  get kommer() {
    const h = this.r.v.hundar[this.r.kada];
    return this.vidKanten && this.r.ringar.some((q) => !q.slut && (q === this.ring || (q.z > h.z && q.d[2] < -0.8 && Math.hypot(q.x - h.x, q.z - h.z) < B.syns)));
  }
  get haller() {
    return this.lage === 'klar' || this.r.v.hundar[this.r.kada].fast === this.d.id;
  }
  grepp() {
    return this.lage === 'slak' ? [{ id: this.d.id, x: this.d.x, z: this.d.z[1] - 1.3, r: -4.2, mun: [this.d.x, this.d.z[0]] as const }] : [];
  }
  /** Trycker han när ringen är hos honom hakar han i. En kort stund efteråt når han den också. */
  fanga(q: Skallring, pa: boolean) {
    if (!this.vidKanten) return false;
    const h = this.r.v.hundar[this.r.kada], nara = Math.hypot(q.x - h.x, q.z - h.z) < 1.1;
    if (!pa) return nara && (q.slut = true);
    if (nara && !this.ring) (this.ring = q), (this.hos = 0);
    if (this.ring !== q) return false;
    this.hos += DT;
    if (!this.beredd) {
      if (this.hos < snallt(B.efter, latt(this.missar))) return false;
      this.missar++;
      (this.ring = null), (this.paus = 0);
      this.r.bygg.hand('rymd:svansmiss', h.x, h.y + 0.6, h.z, this.r.kada);
      return (q.slut = true);
    }
    this.ring = null;
    q.slut = true;
    this.lage = 'flyger';
    this.ut = 0;
    this.fran = [h.x, h.y, h.z];
    Object.assign(h, { ombord: this.d.id, paMarken: false, vx: 0, vy: 0, vz: 0 });
    this.r.bygg.hand('rymd:hakar', h.x, h.y + 0.8, h.z, this.r.kada);
    this.r.bygg.framsteg();
    return true;
  }
  styr(h: HundLage) {
    if (h.ombord !== this.d.id) return false;
    this.ut = Math.min(1, this.ut + DT / B.tid);
    const [x, z] = this.plats(true), f = this.ut, forr = h.y;
    // Ett ryck, sedan en lång båge med rumpan före.
    const g = f * f * (1.6 - 0.6 * f);
    Object.assign(h, { x: this.fran[0] + (x - this.fran[0]) * g, z: this.fran[2] + (z - this.fran[2]) * g, y: Math.sin(f * Math.PI) * B.hojd + 0.02, vx: 0, vz: 0, paMarken: false });
    h.vy = ((h.y - forr) / DT) * 0.5;
    h.vinkel += vrid(h.vinkel, 0) * Math.min(1, DT * 9);
    if (f < 1) return true;
    this.lage = 'slak';
    Object.assign(h, { ombord: '', x, y: 0, z, vy: 0, paMarken: true });
    this.r.bygg.hand('rymd:over', x, 0, z, this.r.kada);
    return true;
  }
  steg() {
    const holl = this.vidKanten && this.r.v.hundar[this.r.kada].hallerFormaga;
    this.tryckt = holl && !this.holl ? 0 : this.tryckt + DT;
    this.holl = holl;
    this.statt = this.vidKanten ? this.statt + DT : 0;
    this.paus += DT;
    // Hoppar han eller går han undan medan ringen är hos honom är den förbi. Annars minns han den för alltid, och då når ingen ny ring fram.
    if (this.ring && (this.ring.slut || !this.vidKanten || !this.r.ringar.includes(this.ring))) this.ring = null;
    const mal = this.lage === 'klar' || (this.lage === 'slak' && this.haller) ? 1 : 0, liten = this.r.v.hundar[this.r.echo], kada = this.r.v.hundar[this.r.kada];
    // Har han hamnat på den nära sidan igen, till exempel i en bubbla, får de göra om det.
    if (this.lage === 'slak' && kada.paMarken && kada.z > (this.d.z[0] + this.d.z[1]) / 2 && liten.z > this.d.z[1]) (this.lage = 'tom'), (this.spand = 0), this.kropp.form.setEnabled(false);
    if (this.lage === 'slak' || this.lage === 'klar') this.spand += klam(mal - this.spand, -2.4 * DT, 4 * DT);
    const bar = this.spand > 0.6;
    if (this.kropp.form.isEnabled() !== bar) {
      this.kropp.form.setEnabled(bar);
      if (this.lage === 'slak') this.r.bygg.hand(bar ? 'rymd:spand' : 'rymd:slak', this.d.x, 0.3, (this.d.z[0] + this.d.z[1]) / 2);
    }
    if (this.lage === 'slak' && liten.paMarken && liten.y > -0.2 && liten.z < this.d.z[1] - 0.2) {
      this.lage = 'klar';
      this.r.bygg.framsteg();
      this.r.bygg.hand('rymd:bron', this.d.x, 0.6, this.d.z[1]);
    }
  }
}
