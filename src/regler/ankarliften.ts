import { INST } from '../installningar';
import { klam, vand, type P3, type Skuttare } from './fjallvagar';
import { hojdlinje } from './slade';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.lift;

/** En ankarlift upp för fjället. Hundarna åker på var sin sida om samma bygel, med tassarna i spåren. */
export interface Liftplan {
  id: string;
  x: number;
  /** Där bygeln väntar och där de hoppar av, i z. */
  bas: number;
  topp: number;
  hojd: [z: number, y: number][];
  /** Dit de hoppar när de är uppe. */
  av: [P3, P3];
}
type H = 0 | 1;

/** Liftens mått. Reglerna och bilden läser samma: linans höjd, var masterna står, hjulen i båda ändarna och maskinhuset. Allt i z räknas från där bygeln väntar och där den släpper. */
export const LIFTMATT = { lina: 4.9, station: 3.5, stolpe: 3.1, retur: 2.2, hjul: 1.1, bygel: 4.1, mellan: 21, hang: 0.4, nere: 3.2, uppe: -4.4, hus: [7.4, 1.4] } as const;
/** Masterna nerifrån och upp. De yttersta håller i hjulen. */
export function stolparna(d: Liftplan): { z: number; sida: number; fast: boolean }[] {
  const [a, b] = [d.bas + LIFTMATT.nere, d.topp + LIFTMATT.uppe], n = Math.round((a - b) / LIFTMATT.mellan);
  return Array.from({ length: n + 1 }, (_, i) => ({ z: a + ((b - a) * i) / n, sida: i === 0 || i === n || i % 2 === 0 ? 1 : -1, fast: i === 0 || i === n }));
}
/** Det som man kan gå in i: masterna i båda ändarna och maskinhuset. */
export const liftkroppar = (d: Liftplan) => {
  const [hx, hz] = LIFTMATT.hus, y = (z: number) => hojdlinje(d.hojd, z);
  return [...stolparna(d).filter((q) => q.fast).map((q) => ({ x: d.x + q.sida * LIFTMATT.stolpe, y: y(q.z), z: q.z, r: 0.28, h: 3.5 })), { x: d.x + hx, y: y(d.bas + hz), z: d.bas + hz, r: 1.35, h: 2.2 }];
};
/** Hur högt linan går vid z. Den hänger lite mellan masterna. */
export function linan(d: Liftplan, z: number) {
  const s = stolparna(d), i = Math.max(1, Math.min(s.length - 1, s.findIndex((q) => q.z <= z))), [a, b] = [s[i - 1], s[i]], f = klam((a.z - z) / (a.z - b.z), 0, 1), y = (q: typeof a) => hojdlinje(d.hojd, q.z) + (q.fast ? LIFTMATT.station : LIFTMATT.lina) - 0.28;
  return y(a) + (y(b) - y(a)) * f - Math.sin(f * Math.PI) * LIFTMATT.hang;
}

export class Ankarliften {
  lage: 'vantar' | 'aker' | 'framme' = 'vantar';
  tid = 0;
  z: number;
  forrZ: number;
  fart = 0;
  /** Så långt ut på bygeln är varje hund. Den lilla är till vänster och den stora till höger. */
  readonly ut = [1.2, 0.75];
  /** Hur mycket bygeln lutar, och var dess mitt är i sidled. Den tunga sänker sin sida, om inte den lilla hänger längre ut. */
  lut = 0;
  forrLut = 0;
  x: number;
  forrX: number;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Liftplan, private skutt: Skuttare, bredd: number) {
    const klar = bygg.lost(d.id);
    // Backen är för brant och lös att gå i, både nerifrån och uppifrån. Bara liften tar sig fram där.
    for (const [z, y] of [[d.bas - 2.8, this.hojd(d.bas)], [d.topp + 1.5, this.hojd(d.topp)]]) bygg.block({ x: d.x, topp: y + 3, z, b: bredd, h: 4, d: 0.4, typ: 'osynlig' });
    this.x = this.forrX = d.x;
    this.z = this.forrZ = klar ? d.topp : d.bas;
    if (klar) (this.lage = 'framme'), (this.tid = 99);
  }
  hojd(z: number) { return hojdlinje(this.d.hojd, z); }
  private nr(i: H) { return i === this.v.med('skall') ? 0 : 1; }
  private sida(i: H) { return this.nr(i) ? 1 : -1; }
  /** Platsen vid bygeln där den här hunden ställer sig. */
  plats(i: H): [number, number] { return [this.d.x + this.sida(i) * 0.95, this.d.bas]; }
  vid(h: HundLage, i: H) {
    const [x, z] = this.plats(i);
    return this.lage === 'vantar' && !h.ombord && h.paMarken && Math.hypot(h.x - x, h.z - z) < 1.3 && Math.abs(h.y - this.hojd(z)) < 0.6;
  }
  gor(h: HundLage, i: H) {
    const n = this.nr(i), z = this.d.bas;
    this.ut[n] = n ? 0.75 : 1.2;
    this.skutt.ivag(h, i, [this.d.x + this.sida(i) * this.ut[n], this.hojd(z), z], 0.28, 0.35, 0, () => {
      Object.assign(h, { ombord: this.d.id, paMarken: true });
      this.bygg.hand('fjall:bygeln', h.x, h.y + 0.5, h.z, i);
      if (!this.v.hundar.every((q) => q.ombord === this.d.id)) return;
      (this.lage = 'aker'), (this.tid = 0), (this.fart = 0);
      this.bygg.hand('fjall:liften', this.d.x, h.y + 2, h.z);
      this.bygg.framsteg();
    });
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== this.d.id) return false;
    const n = this.nr(i), sida = this.sida(i), [x0, y0, z0] = [h.x, h.y, h.z];
    this.bygg.knapp(i, s);
    if (this.lage === 'vantar') {
      // Den som inte vill vänta kliver av igen.
      if (s.hopp > 0 || s.z > 0.7) return (h.ombord = ''), this.skutt.ivag(h, i, [h.x, this.hojd(this.d.bas + 1.4), this.d.bas + 1.4], 0.3, 0.4), true;
    } else this.ut[n] = klam(this.ut[n] + s.x * sida * N.sidled * DT, ...(N.ut as [number, number]));
    const x = this.d.x + sida * this.ut[n], z = this.z, y = this.hojd(z);
    Object.assign(h, { x, y, z, vx: (x - x0) / DT, vy: (y - y0) / DT, vz: (z - z0) / DT, paMarken: true, fast: '', snurr: 0 });
    vand(h, Math.PI, 10);
    return true;
  }
  steg() {
    this.forrZ = this.z;
    this.forrLut = this.lut;
    this.forrX = this.x;
    this.tid += DT;
    this.lut += ((this.lage === 'aker' ? klam((1.7 * this.ut[1] - this.ut[0]) * 0.16, -0.3, 0.3) : 0) - this.lut) * Math.min(1, 5 * DT);
    if (this.lage !== 'aker') return;
    this.fart += (N.fart - this.fart) * Math.min(1, N.drar * DT);
    this.z -= this.fart * DT;
    if (this.z > this.d.topp) return;
    (this.lage = 'framme'), (this.tid = 0);
    this.v.hundar.forEach((h, i) => {
      h.ombord = '';
      this.skutt.ivag(h, i as H, this.d.av[this.nr(i as H)], 0.5, 0.7, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
    });
    this.bygg.hand('fjall:avliften', this.d.x, this.hojd(this.z) + 1, this.z);
    this.bygg.framsteg();
  }
  losta() { return this.lage === 'framme' ? [this.d.id] : []; }
  kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i];
    if (h.ombord !== this.d.id) return null;
    const vill = this.nr(i) ? 0.75 : 1.4;
    return { ...s, x: klam((vill - this.ut[this.nr(i)]) * this.sida(i) * 2, -1, 1), z: 0 };
  }
  /** Fram till bygeln, när vännen är på väg dit eller redan står där. */
  mal(i: H) { const [x, z] = this.plats(i); return { x, z, gor: 'skall' as const, nara: 0.5 }; }
}
