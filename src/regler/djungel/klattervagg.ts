import { INST } from '../../installningar';
import { vand } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, UPPFOR = 1.9;
/** Rötter och lianer uppför en brant. Väggen vetter mot kameran vid z, och `b` är hur bred den är åt var sida. */
export interface Vagg { x: number; z: number; b: number; y0: number; y1: number; /** Är något i vägen än? */ oppen?: () => boolean }

/** Uppför det branta klättrar hundarna, med magen mot väggen. Överst kliver de upp på det som finns där. */
export class Klattervaggar extends Del {
  readonly vaggar: Vagg[] = [];
  readonly pa: [Vagg | null, Vagg | null] = [null, null];
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    const halv = this.v.typer[i].kropp.hojd / 2;
    let q = this.pa[i];
    if (!q) {
      if (!this.fri(h) || s.z > -0.3) return false;
      // Från hela det runda bladet nedanför når den väggen, även längst ut åt sidorna där kanten ligger längre bort.
      const ny = this.vaggar.find((w) => Math.abs(h.x - w.x) < w.b && h.z > w.z && h.z < w.z + halv + 1 && h.y > w.y0 - 0.6 && h.y < w.y1 - 0.35 && (w.oppen?.() ?? true));
      if (!ny) return false;
      this.pa[i] = q = ny;
      this.bygg.hand('dino:klattrar', h.x, h.y, h.z, i);
    }
    // Hoppar den, eller klättrar ner ända till marken, släpper den.
    if (s.hopp > 0 || (s.z > 0.3 && h.y <= q.y0 + 0.05)) return (this.pa[i] = null), false;
    const upp = s.z < -0.2 ? 1 : s.z > 0.3 ? -1 : 0;
    h.y = Math.max(q.y0, h.y + upp * UPPFOR * DT);
    h.x += (Math.max(q.x - q.b + 0.3, Math.min(q.x + q.b - 0.3, h.x + s.x * 1.2 * DT)) - h.x);
    h.z += (q.z + halv - h.z) * Math.min(1, 12 * DT);
    Object.assign(h, { vx: 0, vy: 0, vz: 0, snurr: 0, paMarken: false, klattrar: 1, famn: undefined, fast: '' });
    vand(h, Math.PI, 12);
    if (h.y < q.y1 - 0.25) return true;
    this.pa[i] = null;
    this.skutt.ivag(h, i, [h.x, q.y1, q.z - 0.9], 0.3, 0.25);
    return true;
  }
  steg() {}
}
