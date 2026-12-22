import { INST } from '../installningar';
import type { Krok, P3, Simning } from './simning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, Y = INST.hav.hyss;

/** Det som bara är till för att skratta åt. Inget av det behövs för att komma vidare. */
export interface Hyssplan {
  /** Blåsfiskar som blåser upp sig när någon skäller, och sedan far runt som en ballong. */
  blasfiskar: P3[];
  /** Krabbor som följer med på slangen om båda hundarna simmar förbi på var sin sida. */
  krabbor: { x: number; z: number }[];
  /** Tångruskor. Den som simmar rakt igenom en får den på hjälmen som en peruk. */
  tang: { x: number; z: number }[];
}
/** En krabba: sitter på sin sten, åker med slangen eller är på väg hem. */
export class Krabba {
  lage: 'sitter' | 'aker' | 'hem' = 'sitter';
  tid = 0;
  readonly krok: Krok;
  constructor(readonly p: { x: number; z: number }, nr: number) {
    this.krok = { id: `krabba${nr}`, x: p.x, z: p.z, y: [0.1, 2], r: 0.3, kan: () => this.lage === 'sitter' && this.tid > 1 };
  }
}
export class Havshyss {
  /** Sekunder sedan varje blåsfisk blev överraskad. */
  readonly blas: number[];
  readonly krabbor: Krabba[];
  /** Så många sekunder till sitter peruken på hunden, och vilken ruska den kom ifrån. */
  readonly peruk: [number, number] = [0, 0];
  constructor(readonly plan: Hyssplan, private v: Varld, private bygg: Byggare, private simning: Simning) {
    this.blas = plan.blasfiskar.map(() => 99);
    this.krabbor = plan.krabbor.map((p, i) => new Krabba(p, i));
    simning.krokar.push(...this.krabbor.map((q) => q.krok));
  }
  skall(h: HundLage) {
    this.plan.blasfiskar.forEach(([x, y, z], i) => {
      if (this.blas[i] < Y.blasPaus || Math.hypot(h.x - x, h.z - z) > INST.forma.radie || Math.abs(h.y - y) > 5) return;
      this.blas[i] = 0;
      this.bygg.hand('hav:blas', x, y, z, undefined, i);
    });
  }
  steg() {
    for (let i = 0; i < this.blas.length; i++) this.blas[i] += DT;
    this.krabbor.forEach((q, i) => {
      q.tid += DT;
      if (q.lage === 'sitter' && this.simning.krok === q.krok) {
        q.lage = 'aker';
        q.tid = 0;
        this.bygg.hand('hav:krabba', q.p.x, 0.6, q.p.z, undefined, i);
      } else if (q.lage === 'aker' && (q.tid > Y.krabbTid || this.v.hundar.some((h) => h.ombord))) (q.lage = 'hem'), (q.tid = 0);
      else if (q.lage === 'hem' && q.tid > Y.krabbHem) (q.lage = 'sitter'), (q.tid = 0);
    });
    this.v.hundar.forEach((h, i) => {
      this.peruk[i] = h.ombord ? 0 : Math.max(0, this.peruk[i] - DT);
      if (this.peruk[i] > Y.perukTid - 1 || h.y > 2.2 || Math.hypot(h.vx, h.vz) < 1.5) return;
      const q = this.plan.tang.find((p) => Math.hypot(h.x - p.x, h.z - p.z) < 0.75);
      if (!q) return;
      if (this.peruk[i] <= 0) this.bygg.hand('hav:peruk', h.x, h.y + 1, h.z, i);
      this.peruk[i] = Y.perukTid;
    });
  }
}
