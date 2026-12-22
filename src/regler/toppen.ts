import { INST } from '../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from './fjallvagar';
import { STILLA, type Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.halsduk;
/** Halsduken ligger under snön på toppen, och bara de två ändarna sticker upp. Var och en biter i sin ände, och sedan backar de isär tills hela flyger upp. */
export class Halsduken {
  /** Vem som håller i sin ände: den lilla och den stora. */
  readonly bitit: [boolean, boolean] = [false, false];
  /** Hur långt den är utdragen, från 0 till 1, och sekunder sedan den kom loss. */
  dragen = 0;
  loss = 0;
  constructor(private v: Varld, private bygg: Byggare, readonly plats: P3, private skutt: Skuttare) {}
  /** Den lilla har den vänstra änden och den stora den högra. */
  sida(i: 0 | 1) {
    return i === this.v.med('skall') ? -1 : 1;
  }
  /** Där hunden står när den biter, och var den hamnar när den har backat klart. */
  anden(i: 0 | 1, f = mjuk(this.dragen)): P3 {
    const [x, y, z] = this.plats;
    return [x + this.sida(i) * (N.kort + (N.lang - N.kort) * f), y, z];
  }
  vid(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.anden(i, 0);
    return !this.loss && !this.bitit[i] && !h.ombord && Math.abs(h.y - y) < 0.6 && Math.hypot(h.x - x, h.z - z) < 1.5;
  }
  bit(h: HundLage, i: 0 | 1) {
    this.bitit[i] = true;
    this.bygg.hand('fjall:biter', h.x, h.y, h.z, i);
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (!this.bitit[i] || this.loss) return false;
    // Den som inte vill vänta släpper genom att hoppa.
    if (s.hopp > 0 && !this.dragen) return (this.bitit[i] = false), (h.ombord = ''), false;
    const [x, y, z] = this.anden(i), ryck = this.dragen ? Math.sin(this.dragen * 26) * 0.05 * (1 - this.dragen) : 0, mal = x + ryck * this.sida(i), f = Math.min(1, 10 * DT);
    this.bygg.knapp(i, STILLA);
    Object.assign(h, { ombord: 'halsduken', vx: ((mal - h.x) * f) / DT, vy: 0, vz: ((z - h.z) * f) / DT, x: h.x + (mal - h.x) * f, y, z: h.z + (z - h.z) * f, paMarken: true, fast: '' });
    vand(h, (this.sida(i) * -Math.PI) / 2, 12);
    return true;
  }
  steg() {
    if (this.loss) return void (this.loss += DT);
    if (!this.bitit[0] || !this.bitit[1]) return;
    if (!this.dragen) this.bygg.hand('fjall:drar', ...this.plats);
    this.dragen = klam(this.dragen + DT / N.tid, 0, 1);
    if (this.dragen < 1) return;
    this.loss = DT;
    this.bygg.hand('fjall:halsduk', this.plats[0], this.plats[1] + 1, this.plats[2]);
    this.bygg.framsteg();
    // Den far tillbaka som ett gummiband, och båda med den.
    this.v.hundar.forEach((h, i) => {
      h.ombord = '';
      this.skutt.ivag(h, i as 0 | 1, [this.plats[0] + this.sida(i as 0 | 1) * 1.15, this.plats[1], this.plats[2] + 0.9], 0.55, 0.9);
    });
  }
}
