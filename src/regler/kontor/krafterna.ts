import { INST } from '../../installningar';
import type { Kraft } from '../tillagg';
import { DT, HUND, klam, type Del, type I, type Rum } from './grund';

const K = INST.kontor.kraft;
/**
 * Krafterna på kontoret. Kaffet gör den lilla blixtsnabb och spänstig, och kopiatorn gör en hund så stor eller liten som den andra.
 * Mot slutet tonar kraften ut i tre steg (`steget`), så att man ser hur länge den räcker. Båda kan verka på samma gång, och ingen av dem ändrar vad hundarna kan.
 */
export class Krafterna implements Del {
  /** Sekunder kvar av kaffet och av storleken, för var och en. */
  readonly kaffe: [number, number] = [0, 0];
  readonly kopia: [number, number] = [0, 0];
  /** Hur stor kopiatorn gjorde den: över 1 är större än vanligt. */
  readonly gang: [number, number] = [1, 1];
  constructor(private r: Rum) {}
  drick(i: I, tid: number) {
    this.kaffe[i] = tid;
    const h = this.r.v.hundar[i];
    this.r.bygg.hand('kontor:kaffe', h.x, h.y + 0.6, h.z, i);
  }
  kopiera(i: I, gang: number, tid: number) {
    (this.gang[i] = gang), (this.kopia[i] = tid);
  }
  vanlig(i: I) { this.kopia[i] = Math.min(this.kopia[i], 0.01); }
  /** Hur starkt en kraft syns: 1, sedan två tredjedelar och en tredjedel, och till sist 0. */
  steget(kvar: number) { return kvar <= 0 ? 0 : Math.min(3, Math.ceil(kvar / K.steg)) / 3; }
  kraft(i: I): Kraft | null {
    const s = this.steget(this.kopia[i]), g = this.gang[i];
    if (!s && this.kaffe[i] <= 0) return null;
    return {
      ...(this.kaffe[i] > 0 ? { fart: K.fart, hopp: K.hopp } : {}),
      // Den krymper eller växer tillbaka i tre steg, men är lika stark och kommer in på samma ställen ända till slut.
      ...(s ? { skala: 1 + (g - 1) * (0.7 + 0.3 * s), storlek: g > 1 ? ('stor' as const) : ('liten' as const) } : {}),
    };
  }
  steg() {
    const { v, bygg } = this.r;
    for (const i of HUND) for (const q of [this.kaffe, this.kopia]) {
      if (q[i] <= 0) continue;
      const forr = this.steget(q[i]);
      q[i] = klam(q[i] - DT, 0, 99);
      const nu = this.steget(q[i]), h = v.hundar[i];
      if (nu !== forr) bygg.hand('kontor:kraftslut', h.x, h.y + 0.8, h.z, i, Math.round(nu * 3));
    }
  }
}
