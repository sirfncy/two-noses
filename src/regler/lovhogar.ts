import { INST } from '../installningar';
import { bort, klam, mjuk, type H } from './skogsmorker';
import type { Byggare } from './tillagg';
import type { Varld } from './varld';

/** Lövhögarna: den som hoppar rakt ner i en får löven att spruta upp i en krans, och landar båda samtidigt blir det en virvelvind. I de djupa försvinner den lilla. */
const L = INST.skog.lov, DT = INST.steg;

/** djup: från 0 till 1. I en djup hög försvinner den lilla helt, så att bara öronen syns. */
export interface Lovhog { x: number; z: number; r: number; djup: number }
/** Någon har landat i en hög: vilken, vem, hur hårt och i vilket steg. */
export interface Plask { hog: number; i: H; x: number; z: number; kraft: number; steg: number }

export class LovLage {
  /** Så mycket det har yrt i varje hög, i meter. Först då syns det som ligger gömt i den. */
  readonly rort: number[];
  /** Sekunder kvar av virvelvinden. */
  readonly virvel: number[];
  /** Vilken hög varje hund är i, eller -1, och hur mycket den är borta under löven, från 0 till 1. */
  readonly i: [number, number] = [-1, -1];
  readonly gomd: [number, number] = [0, 0];
  readonly plask: (Plask | null)[] = [null, null];
  /** Så högt varje hund har varit sedan den lämnade marken. */
  private topp: [number, number] = [0, 0];
  /** Det som ligger i högarna: godisets nummer och högens. */
  private readonly ben = new Map<number, number>();
  constructor(readonly d: readonly Lovhog[], godis: readonly { x: number; y: number; z: number }[], private bygg: Byggare) {
    this.rort = d.map(() => 0);
    this.virvel = d.map(() => 0);
    godis.forEach((g, nr) => { const n = d.findIndex((q) => bort(g, q.x, q.z) < q.r * 0.8); if (n >= 0 && g.y < 1) this.ben.set(nr, n); });
  }
  /** Godiset i en hög syns först när löven har flugit. */
  finns(nr: number) {
    const n = this.ben.get(nr);
    return n === undefined || this.rort[n] >= L.yr;
  }
  rora(v: Varld) {
    const { d } = this;
    v.hundar.forEach((h, k) => {
      const i = k as H, n = h.ombord || h.bubbla ? -1 : d.findIndex((q) => bort(h, q.x, q.z) < q.r), liten = v.typer[i].storlek === 'liten', fart = Math.hypot(h.vx, h.vz);
      if (!h.paMarken) return void ((this.topp[i] = Math.max(this.topp[i], h.y)), (this.gomd[i] = Math.max(0, this.gomd[i] - DT * 6)));
      const fall = this.topp[i] - h.y;
      this.topp[i] = h.y;
      const inne = n >= 0 && h.y < 0.3;
      this.i[i] = inne ? n : -1;
      const q = d[n], djupt = inne ? mjuk((q.r - bort(h, q.x, q.z)) / (q.r * 0.45)) * q.djup * (liten ? 1 : 0.35) : 0;
      this.gomd[i] += klam(djupt - this.gomd[i], -DT * 5, DT * 5);
      if (!inne) return;
      if (fall > L.fall) return this.landar(i, n, h.x, h.z, klam(fall / 1.5, 0.45, 1.7) * (liten ? 0.8 : 1.15), v.stegNr);
      if (fart < 2) return;
      this.rort[n] += fart * DT;
      if (v.stegNr % 7 === i) this.bygg.hand('skog:lov', h.x, 0.2, h.z, i, n);
    });
    this.virvel.forEach((t, n) => (this.virvel[n] = Math.max(0, t - DT)));
  }
  private landar(i: H, n: number, x: number, z: number, kraft: number, steg: number) {
    const van = this.plask[i ? 0 : 1];
    this.plask[i] = { hog: n, i, x, z, kraft, steg };
    this.rort[n] = Math.max(this.rort[n], L.yr);
    this.bygg.hand('skog:lovhog', x, 0.3, z, i, n);
    // Båda i samma hög, nästan samtidigt.
    if (!van || van.hog !== n || (steg - van.steg) * DT > L.ihop || this.virvel[n] > L.virvel * 0.6) return;
    this.virvel[n] = L.virvel;
    this.bygg.hand('skog:virvel', this.d[n].x, 1, this.d[n].z, undefined, n);
  }
}
