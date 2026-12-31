import { INST } from '../../installningar';
import { klam, mjuk, vand } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.rygg, { sin, cos } = Math;

/**
 * Kameler som man kan stå på, även när de reser sig eller går. Alla mått är kamelens egna, och `k` är hur stor den är.
 * STAR och LIGGER är hur högt kroppen sitter när benen är raka och när de är vikta, och BENEN är hur långt det är mellan frambenen och bakbenen.
 */
export const STAR = 1.47, LIGGER = 0.62, BENEN = 1.36;
export interface Kamelkropp {
  x: number;
  z: number;
  vinkel: number;
  k: number;
  /** Frambenen och bakbenen: 0 är vikta under magen och 1 är raka. */
  fram: number;
  bak: number;
  /** Hur långt halsen lutar framåt, i radianer. Vid `INST.oken.rygg.hals` är den en brygga ända ut till huvudet. */
  hals: number;
  /** Hur tungt det är på ryggen, från 0 till 1. */
  tung: number;
  /** Fjädringen när någon landar: hur långt ner ryggen är, och farten. */
  fjader: number;
  fart: number;
  /** Farten över marken i m/s, som följer med den som hoppar av. */
  vx: number;
  vz: number;
  /** Hur hårt en hund sitter i kläm just nu, i meter, och hur den stod i förra steget. */
  klamd: number;
  forr: number;
}
export const nyKamel = (x: number, z: number, vinkel: number, k: number, star = 0): Kamelkropp => ({ x, z, vinkel, k, fram: star, bak: star, hals: 0, tung: 0, fjader: 0, fart: 0, vx: 0, vz: 0, klamd: 0, forr: vinkel });

/** Ryggen från svansen, över puckeln och sadeln, ner för bogen och ut på den sträckta halsen till mulen: framåt och uppåt från mitten av kroppen. */
const RYGG: [number, number][] = [[-1.02, 0.36], [-0.7, 0.84], [-0.4, 0.64], [0.05, 0.64], [0.42, 0.6], [0.86, 0.4], [1.1, 0.17], [1.45, 0.14], [1.82, 0.43], [1.98, 0.6], [2.22, 0.56]];
/** Så långt fram går ryggen för alla, och så långt når den som är liten när halsen är en brygga. */
export const BOG = 0.86, MULE = 2.14;
/** Ryggens höjd över mitten av kroppen, så här långt fram. */
export const ryggen = (u: number) => over(u);
const over = (u: number) => {
  const i = Math.max(1, RYGG.findIndex(([z]) => z >= u)), [a, b] = [RYGG[i - 1], RYGG[u > RYGG.at(-1)![0] ? RYGG.length - 1 : i]];
  return a[1] + (b[1] - a[1]) * klam((u - a[0]) / (b[0] - a[0] || 1), 0, 1);
};
/** Hur kroppen tippar: framåt när bakbenen är högst. */
export const tippar = (q: Kamelkropp) => Math.atan(((q.bak - q.fram) * (STAR - LIGGER)) / BENEN);
/** Mitten av kroppen över marken, i kamelens egna mått. Under den som är tung sjunker den ihop, och mest på en liten kamel. */
export const mitten = (q: Kamelkropp) => LIGGER + (STAR - LIGGER) * ((q.fram + q.bak) / 2) * (1 - klam(0.13 / q.k, 0, 0.3) * q.tung) - 0.05 * q.tung - q.fjader;
/** En plats på ryggen: så här långt fram, och så här långt åt sidan. */
export function paRyggen(q: Kamelkropp, u: number, b = 0): [number, number, number] {
  const l = tippar(q), c = cos(l), s = sin(l), y = over(u), f = q.k * (u * c + y * s), e = b * q.k;
  return [q.x + sin(q.vinkel) * f + cos(q.vinkel) * e, q.k * (mitten(q) + y * c - u * s), q.z + cos(q.vinkel) * f - sin(q.vinkel) * e];
}
/** Var en punkt i världen är på kamelen: framåt och åt sidan. */
function lokalt(q: Kamelkropp, x: number, z: number): [number, number] {
  const dx = x - q.x, dz = z - q.z, f = (dx * sin(q.vinkel) + dz * cos(q.vinkel)) / q.k, l = tippar(q);
  let u = f;
  for (let n = 0; n < 2; n++) u = (f - over(klam(u, -1.02, 2.2)) * sin(l)) / cos(l);
  return [u, (dx * cos(q.vinkel) - dz * sin(q.vinkel)) / q.k];
}
/** Kroppen sedd uppifrån: tre ringar under ryggen. Där går ingen in. */
export const ringarna = (q: Kamelkropp): [number, number, number][] => [-0.62, 0.02, 0.66].map((u) => [q.x + sin(q.vinkel) * u * q.k, q.z + cos(q.vinkel) * u * q.k, 0.5 * q.k]);

/** En hund på en rygg: vilken kamel, var på den, hur länge, och hur länge den har tryckt utåt. */
export interface Ritt { kamel: number; u: number; b: number; tid: number; ut: number }

export class Ryggarna {
  readonly djur: Kamelkropp[] = [];
  readonly pa: [Ritt | null, Ritt | null] = [null, null];
  /** Kamelens fart, som följer med ut i hoppet. */
  private med: [[number, number] | null, [number, number] | null] = [null, null];
  private vila = [0, 0];

  /** `landat` är händelsen när någon landar, och `far` säger vem som får landa på vilken kamel. */
  constructor(private v: Varld, private bygg: Byggare, private landat: 'oken:rygg' | 'oken:kamelrygg' = 'oken:rygg', private far?: (i: 0 | 1, kamel: number) => boolean) {}

  liten(i: 0 | 1) {
    return this.v.typer[i].storlek === 'liten';
  }
  /** Hunden på ryggen, eller den som just landar på en. Sant när ryggen bär den. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    this.vila[i] -= DT;
    if (h.ombord || h.bubbla > 0) return (this.pa[i] = null), (this.med[i] = null), false;
    const r = this.pa[i] ?? this.landa(h, i);
    if (!r) {
      const m = this.med[i];
      if (m && h.paMarken) this.med[i] = null;
      else if (m) this.bygg.skjuts(i, m[0], m[1]);
      return false;
    }
    const q = this.djur[r.kamel], fx = sin(q.vinkel), fz = cos(q.vinkel);
    r.tid += DT;
    // Datorns hund som har kört fast på ryggen släpper den, så att bubblan kan hämta den.
    if (s.hamtas) return this.av(i, q), false;
    if (s.hopp > 0 && r.tid > 0.06) {
      // Hoppet är ett vanligt hopp, med kamelens fart.
      this.av(i, q);
      h.paMarken = true;
      return false;
    }
    const l = Math.hypot(s.x, s.z), f = l > 1 ? 1 / l : 1, fram = (s.x * fx + s.z * fz) * f, sida = (s.x * fz - s.z * fx) * f, V = N.fart / q.k, fore: [number, number] = [r.u, r.b];
    // När den reser sig lutar ryggen, och då glider man lite. Den som håller emot står kvar.
    r.u += (fram * V + sin(tippar(q)) * N.glider) * DT;
    r.b += sida * V * DT;
    const brygga = this.liten(i) && q.hals > N.hals * 0.86 && q.hals < N.hals * 1.2, langst = brygga ? MULE : BOG, bredd = r.u > BOG + 0.1 ? 0.13 : 0.4;
    const utat = (Math.abs(r.b) > bredd && sida * r.b > 0 && Math.abs(sida) > 0.5) || (r.u < -1 && fram < -0.5);
    r.ut = utat ? r.ut + DT : 0;
    if (r.ut > N.av) {
      this.av(i, q);
      this.vila[i] = 0.45;
      return false;
    }
    r.u = klam(r.u, -1, langst);
    r.b = r.u > BOG ? r.b + (klam(r.b, -bredd, bredd) - r.b) * Math.min(1, 14 * DT) : klam(r.b, -bredd, bredd);
    const [x, y, z] = paRyggen(q, r.u, r.b);
    Object.assign(h, { x, y, z, vx: ((r.u - fore[0]) * fx + (r.b - fore[1]) * fz) * q.k / DT, vz: ((r.u - fore[0]) * fz - (r.b - fore[1]) * fx) * q.k / DT, vy: 0, snurr: 0, paMarken: true, fast: '', knuffar: false });
    if (l > 0.1) vand(h, Math.atan2(s.x, s.z), 14);
    this.bygg.knapp(i, s);
    return true;
  }
  private av(i: 0 | 1, q: Kamelkropp) {
    this.pa[i] = null;
    this.med[i] = [q.vx, q.vz];
    this.vila[i] = 0.12;
    q.fart += 0.5 / q.k;
    this.bygg.lyft(i);
  }
  /** Är hunden på väg ner på en rygg? Den får tag även om den kom lite för lågt. */
  private landa(h: HundLage, i: 0 | 1): Ritt | null {
    if (this.vila[i] > 0 || h.vy > 0.6 || h.y < 0.2) return null;
    for (const [kamel, q] of this.djur.entries()) {
      if (this.far && !this.far(i, kamel)) continue;
      if (Math.abs(h.x - q.x) > 2.4 * q.k || Math.abs(h.z - q.z) > 2.4 * q.k) continue;
      const [u, b] = lokalt(q, h.x, h.z), ute = this.v.typer[i].kropp.radie * 0.5 / q.k;
      if (u < -1.05 - ute || u > BOG + 0.12 + ute || Math.abs(b) > 0.45 + ute) continue;
      const y = paRyggen(q, klam(u, -1, BOG))[1];
      if (h.y < y - N.under || h.y > y + 0.16) continue;
      return this.satt(h, i, kamel);
    }
    return null;
  }
  /** Hunden landar på ryggen där den är just nu. */
  satt(h: HundLage, i: 0 | 1, kamel: number): Ritt {
    const q = this.djur[kamel], [u, b] = lokalt(q, h.x, h.z), tung = this.liten(i) ? 1 : 1.7;
    q.fart += klam(-h.vy * 0.12, 0.5, 1.3) * tung / Math.sqrt(q.k);
    this.med[i] = null;
    this.bygg.hand(this.landat, h.x, paRyggen(q, klam(u, -1, BOG))[1], h.z, i, kamel);
    return (this.pa[i] = { kamel, u: klam(u, -1, BOG), b: klam(b, -0.4, 0.4), tid: 0, ut: 0 });
  }
  /** Den som går på marken går aldrig in under en kamel. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    let ut: Styrning | null = null;
    this.varje(h, i, (nx, nz, d) => {
      if (d > 0.03) return;
      const { x, z } = ut ?? s, inat = x * nx + z * nz;
      if (inat < 0) ut = { ...(ut ?? s), x: x - inat * nx, z: z - inat * nz };
    });
    return ut;
  }
  /** Alla ringar som hunden är nära: hållet ut från dem och hur långt det är till kanten. */
  private varje(h: HundLage, i: 0 | 1, gor: (nx: number, nz: number, d: number, q: Kamelkropp) => void) {
    if (this.pa[i] || h.ombord || h.bubbla > 0) return;
    for (const q of this.djur) {
      if (Math.abs(h.x - q.x) > 2 * q.k + 0.6 || Math.abs(h.z - q.z) > 2 * q.k + 0.6 || h.y > q.k * (mitten(q) + 0.5) - N.under) continue;
      for (const [x, z, r] of ringarna(q)) { const dx = h.x - x, dz = h.z - z, d = Math.hypot(dx, dz) || 0.01; gor(dx / d, dz / d, d - r - this.v.typer[i].kropp.radie, q); }
    }
  }
  /** Efter att kamelerna har rört sig: ryggen fjädrar, och den som står i vägen knuffas undan mjukt. */
  steg() {
    for (const [n, q] of this.djur.entries()) {
      q.fart += (-N.fjader[0] * q.fjader - N.fjader[1] * q.fart) * DT;
      q.fjader = klam(q.fjader + q.fart * DT, -0.12, 0.24);
      q.tung += (+this.pa.some((r, i) => r?.kamel === n && !this.liten(i as 0 | 1)) - q.tung) * Math.min(1, 7 * DT);
      q.klamd = 0;
    }
    // Den som är uppe följer med varje steg, även runt en sväng.
    this.pa.forEach((r, i) => {
      if (!r) return;
      const q = this.djur[r.kamel], h = this.v.hundar[i];
      [h.x, h.y, h.z] = paRyggen(q, r.u, r.b);
      h.vinkel += Math.atan2(sin(q.vinkel - q.forr), cos(q.vinkel - q.forr));
    });
    for (const q of this.djur) q.forr = q.vinkel;
    this.v.hundar.forEach((h, i) => {
      let varst = 0, mx = 0, mz = 0;
      this.varje(h, i as 0 | 1, (nx, nz, d, q) => { if (d < varst) (varst = d), (mx = nx), (mz = nz); q.klamd = Math.max(q.klamd, -d); });
      if (varst < 0) { const f = Math.min(7, -varst / DT); this.bygg.skjuts(i as 0 | 1, mx * f, mz * f); }
    });
  }
  runt(): [number, number, number][] {
    return this.djur.flatMap(ringarna);
  }
}
/** Benen när en kamel reser sig: först bakbenen, så att allt tippar framåt, och sedan frambenen. `f` går från 0 till 1. */
export const resning = (f: number): [fram: number, bak: number] => [mjuk(klam((f - 0.42) / 0.58, 0, 1)), mjuk(klam(f / 0.56, 0, 1))];
