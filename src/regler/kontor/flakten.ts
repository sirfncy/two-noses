import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, mjuk, vrid, type Del, type I, type Lada, type P2, type Rum, type Glid } from './grund';

const F = INST.kontor.flakt;
/** Så långt bakom den stora är det lä mellan byarna, i meter. När en by kommer blir läet kortare, så då får de hålla ihop. */
const LA = 3.6;
/** Väggen med öppningen som fläkten blåser ut ur, var stormen börjar, och knappen i lä bakom hörnet. */
export const FLAKT = { x: 0, z: -214, halv: 2.6, storm: -201 } as const, AVKNAPP = { x: 8.3, z: -212.6 } as const;
/** Fläktens fot, mitt i vägen en bit bakom öppningen. Den står på hjul: när den stängs av rullar den åt sidan och somnar i lä bakom väggen. */
export const FOT = { x: 0, z: -217.4, r: 0.95, till: { x: -5.4, z: -216.9 } } as const;
/** Laddsladden som ligger genom stormen, från urtaget till knappen. */
export const SLADD: P2[] = [[2.6, -198.6], [2.9, -201.4], [4.3, -204.2], [4.7, -207], [5.9, -209.6], [7.2, -211.6]];
const LANGD = SLADD.slice(1).map((p, n) => Math.hypot(p[0] - SLADD[n][0], p[1] - SLADD[n][1])), HELA = LANGD.reduce((a, b) => a + b);
/** En punkt på sladden, och åt vilket håll den går där. */
export function langsSladden(s: number): { x: number; z: number; rx: number; rz: number } {
  let kvar = klam(s, 0, HELA - 0.001), n = 0;
  while (kvar > LANGD[n]) kvar -= LANGD[n++];
  const [ax, az] = SLADD[n], [bx, bz] = SLADD[n + 1], t = kvar / LANGD[n];
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, rx: (bx - ax) / LANGD[n], rz: (bz - az) / LANGD[n] };
}
/** Närmaste platsen på sladden, i meter från början, och hur långt dit. */
function narmast(h: { x: number; z: number }): [number, number] {
  let bast: [number, number] = [0, 99], fore = 0;
  SLADD.slice(1).forEach(([bx, bz], n) => {
    const [ax, az] = SLADD[n], l = LANGD[n], t = klam(((h.x - ax) * (bx - ax) + (h.z - az) * (bz - az)) / (l * l), 0, 1), d = Math.hypot(ax + (bx - ax) * t - h.x, az + (bz - az) * t - h.z);
    if (d < bast[1]) bast = [fore + t * l, d];
    fore += l;
  });
  return bast;
}

/** Fjällets minne: fläkten blåser snöstorm av pappersbitar. Den stora tar sig fram längs laddsladden, den lilla går i lä bakom, och i hörnet når han knappen som stänger av. */
export class Flakten implements Del {
  /** Hur fort den går, från 1 till 0. */
  fart: number;
  klar: boolean;
  /** Så långt längs sladden den stora har kommit, eller −1 när den inte håller i den. */
  langs = -1;
  /** I lä bakom vännen just nu. */
  la = false;
  /** Hur hård byn är just nu, från 0 till 1. Då är det bara att hålla sig kvar. */
  by = 0;
  /** Den drar in luft innan den blåser, från 0 till 1, så att man ser byn komma. */
  andas = 0;
  private byTid = 0;
  readonly blaser: [number, number] = [0, 0];
  /** Var foten är just nu, och sekunder sedan den stängdes av. */
  readonly fot: { x: number; z: number } = { x: FOT.x, z: FOT.z };
  av = 0;
  /** Sekunder sedan den lilla väckte den igen, så att den rullar fram bakom pappersflygplanet och vänder sig om. −1 är aldrig. */
  vackt = -1;
  private kropp;
  private gnallt = 0;
  /** Så många gånger någon har blåst bort, högst fem, och sekunder tills nästa får räknas. För varje gång blir läet större, byarna mildare och vinden svagare. */
  private missar = 0;
  private raknar = 0;
  constructor(private r: Rum) {
    this.klar = r.bygg.lost('flakten');
    this.fart = +!this.klar;
    if (this.klar) (this.av = 99), Object.assign(this.fot, FOT.till);
    this.kropp = r.bygg.rund(this.fot.x, 3, this.fot.z, FOT.r, 3, true);
  }
  /** Hur hårt det blåser på en plats. Vinden kommer ut genom öppningen och breder ut sig, så intill väggen är det lugnt. */
  vind(x: number, z: number) {
    const ut = z - FLAKT.z;
    if (z > FLAKT.storm || ut < -2.5) return 0;
    return this.fart * (1 + 0.25 * this.by) * klam((FLAKT.halv + Math.max(0, ut) * 1.2 - Math.abs(x)) / 1.1 + 0.4, 0, 1) * klam((FLAKT.storm - z) / 0.7, 0, 1);
  }
  /** Så långt räcker läet just nu. */
  private get laet() { return (LA + this.missar * F.varje[0]) * (1 - F.by.la * this.by); }
  private vidKnappen = (h: HundLage, i: I) => !this.klar && i === this.r.liten && avst(h, AVKNAPP.x, AVKNAPP.z) < 1.5;
  handling(h: HundLage, i: I) { return this.vidKnappen(h, i) ? { typ: 'egen' as const, id: 'avknappen' } : null; }
  gor(_: HundLage, __: I, id: string) {
    if (id !== 'avknappen' || this.klar) return;
    this.klar = true;
    this.r.bygg.hand('kontor:flaktav', AVKNAPP.x, 1, AVKNAPP.z, this.r.liten);
    this.r.bygg.framsteg();
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (i !== this.r.stor) return false;
    const [plats, d] = narmast(h), vid = !this.klar && h.paMarken && h.y < 0.4 && d < 1.3 && h.z < FLAKT.storm + 1.6 && h.z > SLADD[SLADD.length - 1][1] - 0.6;
    if (!vid || !s.hallerFormaga) return (this.langs = -1), false;
    if (this.langs < 0) (this.langs = plats), this.r.bygg.hand('kontor:tar', h.x, 0.4, h.z, i);
    // Med svansen runt sladden drar hon sig fram, en bit i taget, åt det håll spaken pekar.
    const { rx, rz } = langsSladden(this.langs), vill = klam(s.x * rx + s.z * rz, -1, 1), gx = h.x, gz = h.z;
    this.langs = klam(this.langs + vill * F.drar * (1 - (1 - F.by.kvar - this.missar * F.varje[3]) * this.by) * DT, 0, HELA - 0.02);
    const q = langsSladden(this.langs), k = Math.min(1, DT * 9), mx = q.x - q.rz * -0.35, mz = q.z + q.rx * -0.35, m = this.r.bygg.glid(i, (mx - h.x) * k, 0, (mz - h.z) * k);
    h.x += m.x;
    h.z += m.z;
    Object.assign(h, { y: 0, vx: (h.x - gx) / DT, vz: (h.z - gz) / DT, vy: 0, paMarken: true, knuffar: Math.abs(vill) > 0.2, fast: 'laddsladden', ombord: '' });
    h.vinkel += vrid(h.vinkel, Math.atan2(q.rx, q.rz)) * k;
    return true;
  }
  steg() {
    const { v, bygg, liten, stor } = this.r, S = v.hundar[stor], L = v.hundar[liten];
    if (this.klar) this.fart = Math.max(0, this.fart - DT / F.stannar);
    if (this.klar && this.av < F.rullar[1] + 1) {
      // Den sista pusten knuffar den bakåt, och sedan rullar den i en båge in bakom väggen.
      this.av += DT;
      const f = mjuk((this.av - F.rullar[0]) / (F.rullar[1] - F.rullar[0]));
      this.fot.x = blanda(FOT.x, FOT.till.x, f);
      this.fot.z = blanda(FOT.z, FOT.till.z, f) - Math.sin(Math.PI * f) * 1.1;
      this.kropp.form.setTranslation({ x: this.fot.x, y: 1.5, z: this.fot.z });
    }
    if (this.vackt >= 0 && this.vackt < 9) {
      this.vackt += DT;
      const f = mjuk(this.vackt / INST.kontor.plan.rullar);
      this.fot.x = blanda(FOT.till.x, FOT.x, f);
      this.fot.z = blanda(FOT.till.z, FOT.z, f) - Math.sin(Math.PI * f) * 0.9;
      this.kropp.form.setTranslation({ x: this.fot.x, y: 1.5, z: this.fot.z });
    }
    // Det blåser i byar så fort den stora håller i sladden. Den första kommer när hon har hunnit en bit.
    this.byTid = this.langs < 0 || this.klar ? 0 : this.byTid + DT;
    const kvar = F.by.var - F.by.langd - (this.byTid % F.by.var), forr = this.andas;
    this.andas = this.byTid && kvar > 0 ? klam(1 - kvar / F.by.andas, 0, 1) : 0;
    this.by += ((this.byTid && kvar <= 0 ? 1 : 0) - this.by) * Math.min(1, DT * 7);
    if (forr > 0 && !this.andas && kvar <= 0) bygg.hand('kontor:by', this.fot.x, 3, this.fot.z);
    this.gnallt -= DT;
    // Lä finns bakom och intill den stora när hon står fast.
    const dx = L.x - S.x, dz = L.z - S.z;
    this.la = this.langs >= 0 && Math.abs(dx) < 1.35 + this.missar * F.varje[1] && dz > -0.8 && dz < this.laet;
    this.raknar -= DT;
    for (const i of HUND) {
      const h = v.hundar[i];
      let k = h.ombord || h.bubbla ? 0 : this.vind(h.x, h.z);
      if (i === stor && this.langs >= 0) k = 0;
      k *= i === liten && this.la ? 0.05 : 1 - this.missar * F.varje[2];
      this.blaser[i] += (k - this.blaser[i]) * Math.min(1, DT * 12);
      if (this.blaser[i] < 0.02) continue;
      bygg.skjuts(i, 0, this.blaser[i] * F.vind);
      if (this.blaser[i] > 0.7 && h.vz < -3 && this.gnallt < 0) (this.gnallt = 1.6), bygg.hand('kontor:blasibort', h.x, 0.6, h.z, i), this.raknar < 0 && ((this.missar = Math.min(5, this.missar + 1)), (this.raknar = 4));
    }
  }
  glider(): Glid[] { return [[this.fot, ['x', 'z']]]; }
  losta() { return this.klar ? ['flakten'] : []; }
  runt(): [number, number, number][] { return [[this.fot.x, this.fot.z, FOT.r]]; }
  /** Stormen går det inte att gena igenom, den blåser tillbaka den som försöker. */
  hinder(): Lada[] { return this.klar ? [] : [{ x: 0, z: (FLAKT.storm - 0.3 + FLAKT.z) / 2, b: 28, d: FLAKT.storm - 0.3 - FLAKT.z }]; }

  mal(i: I): Mal | null {
    const { stor, v } = this.r, h = v.hundar[i];
    if (this.klar) return null;
    const S = v.hundar[stor], L = v.hundar[this.r.liten];
    // Är hon framme i hörnet men inte han går hon tillbaka och hämtar honom.
    if (i === stor) return this.langs < 0 && h.z < SLADD[SLADD.length - 1][1] + 0.9 && L.z < h.z + 3 ? { x: h.x, z: h.z } : { x: SLADD[1][0] - 0.2, z: FLAKT.storm + 0.9, nara: 0.4 };
    if (h.z < -210.4 && h.x > 6 && !this.vind(h.x, h.z)) return { x: AVKNAPP.x - 0.2, z: AVKNAPP.z + 0.9, nara: 0.5, gor: 'skall' };
    // I lä: tätt bakom, och de sista stegen förbi henne in i hörnet.
    if (this.langs > HELA - 0.6) return { x: AVKNAPP.x - 0.4, z: AVKNAPP.z + 1.1, nara: 0.3 };
    // Håller hon inte i sladden än väntar han vid början av den, där det är lugnt.
    return this.langs < 0 ? { x: SLADD[1][0] - 0.2, z: FLAKT.storm + 2.6, nara: 0.3 } : { x: S.x, z: S.z + 1.15, nara: 0.3 };
  }
  /** Den stora håller i sladden och drar sig fram när den lilla är med. Är han på väg ut ur hennes lä, eller blåser bort, går hon tillbaka längs sladden och hämtar honom. */
  kompis(i: I, s: Styrning): Styrning | null {
    if (i !== this.r.stor || this.klar) return null;
    const { v, liten } = this.r, h = v.hundar[i], L = v.hundar[liten], [plats, d] = narmast(h);
    if (this.langs < 0 && !(d < 1 && h.z < FLAKT.storm + 1.4 && h.z > SLADD[SLADD.length - 1][1] && avst(L, h.x, h.z) < 3.2 && L.z > h.z)) return null;
    s.hallerFormaga = true;
    const kvar = avst(L, h.x, h.z), hall = this.langs < 0 ? 0 : kvar < (this.andas > 0 || this.by > 0.1 ? 1.6 : 2.6) ? 1 : kvar > LA - 0.3 && L.z > h.z ? -1 : 0;
    if (hall < 0 && this.langs < 0.4) return null;
    if (hall) {
      const { rx, rz } = langsSladden(plats + hall * 0.3);
      (s.x = rx * hall), (s.z = rz * hall);
    }
    return s;
  }
}
