import type { Havet } from '../regler/havet';
import type { Parlband } from './parlband';
import type { Slangvy } from './slangvy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

/**
 * Tecknen när hundarna väcker porten med pärlljuset: en gul ring runt slangens kula, som den stora drar ner och håller, och den blå knappen vid den översta pärlan, som är nere just när den flammar.
 * Själva ljuset sitter i pärlorna (`parlband.ts`), och reglerna är `portljuset.ts`.
 */
export class Portljusvy {
  private ring;
  private gul = new Handlingsknapp('klibb', 0.62);
  private bla = new Handlingsknapp('skall', 0.7);
  private slang: Slangvy | null = null;
  constructor(vy: Varldsvy, private hav: Havet) {
    const z = hav.revet.plan.port?.z ?? 0;
    this.ring = vy.ring(0.85, 'klibb', 'hall', 0, 0.06, z);
    vy.rot.add(this.gul.g, this.bla.g);
    // Svansen läggs runt slangen strax under mässingskulan.
    vy.grepp.set('parlband', () => { const { x, y, z: dz } = this.slang?.delning ?? hav.revet.portljus!.plats; return { p: [x, y - 0.12, dz], r: 0.2, ut: 0.35 }; });
  }
  /** Före slangen: kulan dras ner till den som håller i den. */
  fore(slang: Slangvy) {
    const q = this.hav.revet.portljus;
    this.slang = slang;
    slang.greppad = q?.haller ? q.plats : null;
  }
  /** Efter pärlorna, för knappen sitter vid den översta. */
  rita(parlor: Parlband, golv: (x: number, z: number) => number, t: number, dt: number) {
    const q = this.hav.revet.portljus;
    if (!q || !this.slang) return;
    const visa = q.redo && q.kvar > 0, { x, y, z } = this.slang.delning, topp = parlor.plats[Math.max(0, q.kvar - 1)];
    this.ring.g.position.set(q.haller ? q.plats.x : x, Math.max(0, golv(x, z)) + 0.07, q.haller ? q.plats.z : z);
    this.ring.rita(t, dt, { visa, nara: true, haller: q.haller });
    this.gul.g.position.set(x, y + 0.5, z + 0.3);
    this.gul.rita(t, dt, visa && !q.haller, true);
    this.bla.g.position.set(topp.x, topp.y + 0.75, topp.z + 0.2);
    this.bla.rita(t, dt, visa && q.haller && q.vila <= 0, q.flammar);
  }
}
