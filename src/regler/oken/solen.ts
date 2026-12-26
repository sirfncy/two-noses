import { INST } from '../../installningar';
import type { Yta } from '../bana';
import { klam, type P3, type Skuttare } from '../fjallvagar';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { paSanden } from './sandkant';

const DT = INST.steg, H = INST.oken.het;

/** Något högt med en skugga som går att gå i: foten, höjden, halva bredden på skuggan och radien på den runda skuggan längst ut. */
export interface Stolpe { id: string; x: number; z: number; h: number; r: number; topp: number }
/** Sanden som blir het i solen, och stenarna som alltid är svala. */
export interface Hetta { falt: Yta[]; stenar: [x: number, z: number, r: number][]; stolpar: Stolpe[]; /** Foten på det höga: runda socklar som står i vägen, och hur höga de är. */ socklar: [x: number, z: number, r: number, h: number][] }
/** Ett svalt ställe där en hund har stått. I en skugga är f hur långt ut från foten, från 0 till 1. */
interface Plats { id: string; x: number; z: number; f: number }

/** Åt vilket håll solen står när skuggorna pekar åt `skugga` och solen är `hojd` radianer över marken. 0 är mot kameran och pi rakt fram. */
export const solvektor = (skugga: number, hojd: number): P3 => [-Math.sin(skugga) * Math.cos(hojd), Math.sin(hojd), -Math.cos(skugga) * Math.cos(hojd)];
/** En bit på väg från a till b, som solen går över himlen. */
function pavag(a: P3, b: P3, steg: number): P3 {
  const v = Math.acos(klam(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
  if (v <= steg || v < 1e-4) return [...b];
  const s = Math.sin(v), p = Math.sin(v - steg) / s, q = Math.sin(steg) / s;
  return [0, 1, 2].map((k) => a[k] * p + b[k] * q) as P3;
}

/**
 * Solen, skuggorna och den heta sanden. Skuggorna räknas ut härifrån, och bilden har solljuset från samma håll. Skuggan man ser är därför alltid den som gäller.
 * Den som springer ut i solen hoppar på tå, och efter en dryg sekund skuttar den tillbaka till det senaste svala stället.
 */
export class Solen {
  /** Riktningen till solen, och dit den är på väg med så här många radianer i sekunden. */
  dir: P3 = solvektor(0, INST.oken.sol.hojd);
  private mal: P3 = [...this.dir];
  /** Far skuggorna hemåt för att ingen håller i visaren? Då går det inte att skutta tillbaka in i dem. */
  hemat = false;
  private fart = 1;
  /** Hur mörk solförmörkelsen är, från 0 till 1. Sanden är lika het ändå. */
  mork = 0;
  /** Den som har kaktussaft på tassarna bränner sig inte. */
  readonly skydd: [boolean, boolean] = [false, false];
  /** Hur länge var och en har sprungit på het sand, i sekunder. */
  readonly het: [number, number] = [0, 0];
  private platser: [Plats[], Plats[]] = [[], []];
  /** Står hunden i solen på het sand just nu? */
  readonly gassar: [boolean, boolean] = [false, false];
  /** Sanden är sval en stund till där en skugga just låg, så här många sekunder för var och en. Annars hinner ingen börja springa när skuggan flyttar sig. */
  readonly kvar: [number, number] = [0, 0];
  private puff = [0, 0];
  private stilla = [0, 0];
  /** Skuggan som just far sin väg. */
  private lamnar: [string, string] = ['', ''];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Hetta, private skutt: Skuttare) {
    for (const [x, z, r, h] of d.socklar) bygg.rund(x, h, z, r, h + 3, true);
  }

  /** Flytta solen dit. Utan fart är den där på en gång. */
  flytta(till: P3, fart = 0) {
    this.mal = till;
    this.fart = fart;
    if (!fart) this.dir = [...till];
  }
  get framme() {
    return this.dir.every((q, k) => Math.abs(q - this.mal[k]) < 1e-3);
  }
  /** Skuggan av en stolpe: från foten till spetsen. */
  skuggan(q: Stolpe): [number, number, number, number] {
    const k = q.h / Math.max(0.12, this.dir[1]);
    return [q.x, q.z, q.x - this.dir[0] * k, q.z - this.dir[2] * k];
  }
  /** Skuggan som täcker punkten, och hur långt ut längs den. */
  private iSkugga(x: number, z: number): [string, number] | null {
    if (this.mork > 0.5) return null;
    for (const q of this.d.stolpar) {
      const [ax, az, bx, bz] = this.skuggan(q), dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      if (l2 > 1 && Math.hypot(x - bx, z - bz) < q.topp) return [q.id, 1];
      const f = l2 ? klam(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
      if (Math.hypot(x - ax - dx * f, z - az - dz * f) < q.r) return [q.id, f];
    }
    // Den runda sockeln har en egen, bredare skugga närmast foten. Den räknas till det höga som står på den.
    for (const [sx, sz, r, h] of this.d.socklar) {
      const k = h / Math.max(0.12, this.dir[1]), dx = -this.dir[0] * k, dz = -this.dir[2] * k, l2 = dx * dx + dz * dz || 1, f = klam(((x - sx) * dx + (z - sz) * dz) / l2, 0, 1), q = this.d.stolpar.find((p) => p.x === sx && p.z === sz);
      if (q && Math.hypot(x - sx - dx * f, z - sz - dz * f) < r - 0.1) return [q.id, Math.max(0.35, (f * h) / q.h)];
    }
    return null;
  }
  /** Vad som gör det svalt här: 'mark', en sten eller en skugga. null: sanden är het. */
  svalt(x: number, z: number): string | null {
    if (!this.d.falt.some((y) => paSanden(y, { x, z }))) return 'mark';
    const n = this.d.stenar.findIndex(([a, b, r]) => Math.hypot(x - a, z - b) < r);
    return n >= 0 ? `sten${n}` : this.iSkugga(x, z)?.[0] ?? null;
  }
  /** Närmaste ställe som alltid är svalt, om platsen ligger på sand som blir het: en sten, eller marken utanför. */
  narmast(x: number, z: number): P3 | null {
    const p = { x, z }, falt = this.d.falt.find((y) => paSanden(y, p));
    if (!falt || this.d.stenar.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) return null;
    const vid = [...this.d.stenar.map(([a, b]) => [a, b]), [x, falt[3] + 1.2], [x, falt[2] - 1.2]].filter(([a, b]) => !this.d.falt.some((y) => paSanden(y, { x: a, z: b })) || this.d.stenar.some(([c, d]) => c === a && d === b));
    const [a, b] = vid.reduce((m, q) => (Math.hypot(q[0] - x, q[1] - z) < Math.hypot(m[0] - x, m[1] - z) ? q : m));
    return [klam(a, -11, 11), 0, b];
  }
  /** Är det svalt en bit runt om också? Då räknas stället som en plats att komma tillbaka till. */
  private djupt(x: number, z: number, m: number) {
    return [[m, 0], [-m, 0], [0, m], [0, -m]].every(([a, b]) => { const s = this.svalt(x + a, z + b); return !!s; });
  }
  private minns(i: 0 | 1, h: HundLage, id: string) {
    const l = this.platser[i], sist = l.at(-1), stolpe = this.d.stolpar.some((q) => q.id === id);
    if (sist?.id !== id) l.push({ id, x: h.x, z: h.z, f: 1 });
    const nu = l.at(-1)!;
    if (stolpe) nu.f = this.iSkugga(h.x, h.z)?.[1] ?? nu.f;
    if (!stolpe && (sist?.id !== id || this.djupt(h.x, h.z, 0.5))) (nu.x = h.x), (nu.z = h.z);
    if (l.length > 12) l.shift();
  }
  /** Var ett ställe är nu, om det fortfarande är svalt där. Skuggorna har kanske flyttat sig. */
  private nu(q: Plats): P3 | null {
    const s = this.d.stolpar.find((p) => p.id === q.id);
    let { x, z } = q;
    if (s) {
      if (this.hemat) return null;
      const [ax, az, bx, bz] = this.skuggan(s), l = Math.hypot(bx - ax, bz - az), f = klam(q.f, Math.min(1, (s.r + 0.9) / (l || 1)), 1);
      (x = ax + (bx - ax) * f), (z = az + (bz - az) * f);
      // Skuggan kan ligga utanför det man når, som i vattnet eller bakom en mur.
      const golv = this.bygg.golv(x, 2.5, z);
      if (l < 2 || golv === null || golv < -0.3 || golv > 0.6 || !this.d.falt.some((y) => paSanden(y, { x, z }, -0.4))) return null;
    }
    const vad = this.svalt(x, z);
    return vad ? [x, this.bygg.golv(x, 2.5, z) ?? 0, z] : null;
  }
  /** Var det var svalt innan en bubbla bar den. */
  private forr: [Plats[], Plats[]] = [[], []];
  /** Tillbaka till det senaste svala stället som fortfarande är det. */
  private hem(i: 0 | 1): P3 {
    const l = this.platser[i];
    for (; l.length; l.pop()) { const p = this.nu(l.at(-1)!); if (p) return p; }
    // Har en bubbla nyss burit den gäller de svala ställena från före det, om de ligger i närheten.
    const h = this.v.hundar[i], forr = this.forr[i];
    for (; forr.length; forr.pop()) { const p = this.nu(forr.at(-1)!); if (p && Math.hypot(p[0] - h.x, p[2] - h.z) < 14) return p; }
    const s = this.v.bana.skalar[this.v.skal];
    return [s.x + (i ? 1.6 : -1.6), s.y, s.z];
  }
  /** Var hunden vet att det är svalt just nu, för datorns hund. */
  senast(i: 0 | 1) {
    return this.platser[i].at(-1)?.id ?? 'mark';
  }

  /** Skuggorna far till andra sidan. Den som står i en av dem hinner i väg. */
  byter() {
    this.v.hundar.forEach((h, i) => {
      const vad = this.svalt(h.x, h.z);
      if (vad && this.d.stolpar.some((q) => q.id === vad)) (this.lamnar[i] = vad), (this.kvar[i] = H.kvar);
    });
  }

  steg() {
    // Samma lista hela tiden, så att ljuset kan glida mellan stegen i bild.
    Object.assign(this.dir, pavag(this.dir, this.mal, this.fart * DT));
    this.v.hundar.forEach((h, i) => this.kann(h, i as 0 | 1));
  }
  private kann(h: HundLage, i: 0 | 1) {
    this.stilla[i] -= DT;
    if (this.skutt.nu[i]) this.gassar[i] = false;
    // Den som har åkt bubbla börjar om där den landar.
    if (h.bubbla && this.platser[i].length) this.forr[i] = this.platser[i].splice(0);
    if (h.ombord || h.bubbla || this.skutt.nu[i] || h.y > 2.2) return;
    const vad = this.svalt(h.x, h.z);
    if (vad) {
      if (this.gassar[i] && this.het[i] > 0.45) this.bygg.hand('oken:sval', h.x, h.y, h.z, i);
      this.gassar[i] = false;
      this.het[i] = Math.max(0, this.het[i] - DT * H.svalnar);
      if (vad !== this.lamnar[i]) this.kvar[i] = 0;
      this.minns(i, h, vad);
      return;
    }
    if (this.kvar[i] > 0) {
      this.kvar[i] -= DT;
      this.gassar[i] = false;
      return;
    }
    if (this.skydd[i]) {
      this.gassar[i] = false;
      this.het[i] = 0;
      return;
    }
    if (!this.gassar[i]) this.bygg.hand('oken:het', h.x, h.y, h.z, i);
    this.gassar[i] = true;
    this.het[i] += DT;
    // Den hoppar på tå, för det bränns.
    if (h.paMarken && !h.fast) (h.vy = H.studs), (h.paMarken = false);
    if ((this.puff[i] -= DT) <= 0) (this.puff[i] = 0.17), this.bygg.hand('oken:puff', h.x, h.y, h.z, i);
    if (this.het[i] < H.tid) return;
    const till = this.hem(i), d = Math.hypot(till[0] - h.x, till[2] - h.z);
    this.het[i] = 0;
    this.stilla[i] = H.vila;
    this.bygg.hand('oken:tillbaka', h.x, h.y, h.z, i);
    this.skutt.ivag(h, i, till, H.skutt[0] + d * H.skutt[1], H.hojd + d * 0.06, d > 3 ? 1 : 0, () => this.bygg.hand('oken:landar', h.x, h.y, h.z, i));
  }
  /** Den som just har skuttat tillbaka hämtar andan en kort stund. */
  vilar(i: 0 | 1) {
    return this.stilla[i] > 0 && !this.skutt.nu[i];
  }
}
