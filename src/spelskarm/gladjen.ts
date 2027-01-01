import { INST } from '../installningar';
import type { Varld } from '../regler/varld';

const G = INST.gladje;

/**
 * När hundarna har klarat något ihop blir de glada: de tittar på varandra, viftar med hela bakdelen, tar två små skutt och skäller till, en i taget.
 * Det är bara bild och ljud, reglerna märker ingenting. Den som springer vidare hejdas aldrig: då blir det bara en blick och en viftande svans.
 */
export class Gladjen {
  /** Hur glad var och en är, från 0 till 1, och hur högt den skuttar just nu, i meter. */
  readonly hur: [number, number] = [0, 0];
  readonly skutt: [number, number] = [0, 0];
  /** Sant i den enda bild då hunden skäller. */
  readonly skall: [boolean, boolean] = [false, false];
  /** Så många gånger har de varit glada. */
  antal = 0;
  private tid = Infinity;
  private moment = '';
  private varld: Varld | null = null;
  private tyst = false;
  /** Så länge sedan är det de skällde av glädje. */
  private sedan = Infinity;
  /** Hur stilla hunden står, 0–1. Skutten tonar bort när den börjar gå. */
  private still: [number, number] = [0, 0];

  steg(v: Varld, dt: number, ledig: (i: 0 | 1) => boolean) {
    const m = v.moment(), id = m?.id ?? '';
    if (v !== this.varld) (this.varld = v), (this.moment = id), (this.tid = Infinity);
    if (id !== this.moment) {
      const forra = v.bana.moment.find((q) => q.id === this.moment);
      // Kommer två moment tätt efter varandra räcker det med en gång.
      if (forra?.klar(v) && !v.klar && this.tid > G.igen) (this.tid = 0), (this.tyst = !!forra.tyst || !!m?.tyst || this.sedan < G.skallIgen), this.antal++;
      this.moment = id;
    }
    const fore = this.tid;
    this.tid += dt;
    this.sedan = this.skall[0] || this.skall[1] ? 0 : this.sedan + dt;
    for (const i of [0, 1] as const) {
      const h = v.hundar[i], fri = h.paMarken && !h.ombord && !h.bubbla && !h.fast && !h.snurr && !h.lutar && !h.dricker && !h.klattrar && ledig(i), t = this.tid - G.efter * i, star = fri && Math.hypot(h.vx, h.vz) < 0.4 && !h.knuffar;
      this.still[i] = Math.max(0, Math.min(1, this.still[i] + (star ? dt / 0.12 : -dt / (fri ? 0.08 : 0.04))));
      const mal = fri && t > 0 && t < G.tid ? 1 : 0;
      this.hur[i] += (mal - this.hur[i]) * Math.min(1, dt * (mal ? 12 : 5));
      const k = G.skutt.findIndex((_, n) => t >= G.forst + n * G.langd && t < G.forst + (n + 1) * G.langd), f = k < 0 ? 0 : (t - G.forst) / G.langd - k;
      this.skutt[i] = k < 0 ? 0 : 4 * G.skutt[k] * f * (1 - f) * this.still[i];
      const nar = G.skall + G.mellan * i;
      this.skall[i] = mal > 0 && !this.tyst && fore < nar && this.tid >= nar;
    }
  }
}
