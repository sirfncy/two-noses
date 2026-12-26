import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, type Del, type I, type P2, type Rum, type Glid } from './grund';
import { GLAS, LURAR, RABATTER, SLUSS } from './papegojan';

const S = INST.kontor.stol;
/** Golvet där stolarna rullar, hos papegojan: mellan glasväggen och slussen. */
export const SAL = { x0: -12.4, x1: 12.4, z0: GLAS.z - 0.5, z1: SLUSS.z0 + 0.6 } as const;
/** Stolarnas kroppar är så höga att ingen kan hoppa upp på ryggstödet, inte ens från bänkarna. */
const KROPP = 3.4;
/** Det som står fast och är runt, med radien: luren. Stolarna studsar mot den. */
const RUNDA: [number, number, number][] = [[LURAR[1].x, LURAR[1].z, 0.85]];
/** Den stora rabatten är också i vägen: hörnet där den börjar. */
const HORN = { x: RABATTER[1].x0, z: RABATTER[1].z0 };
/** De flesta står till höger, ur vägen för den som springer från luren till slussen. */
export const STOLAR: P2[] = [[11.1, -65.9], [9.7, -67.9], [-7.9, -69.4], [-10.9, -66.8], [-10.5, -71.2], [-7.4, -73.4]];
export interface Stol { x: number; z: number; vx: number; vz: number; vinkel: number; snurr: number; r: number; nr: number; rullat: number }

/**
 * Kontorsstolar på hjul, bara för skojs skull. De far iväg när man stöter till dem och studsar mot väggarna, varandra och hundarna.
 * Den som trycker vid en stol hoppar upp på den, och då kan den andra knuffa.
 */
export class Stolar implements Del {
  readonly stolar: Stol[] = STOLAR.map(([x, z], nr) => ({ x, z, vx: 0, vz: 0, vinkel: nr * 1.7, snurr: 0, r: nr ? 1 : 0.95, nr, rullat: 0 }));
  /** Stolen som varje hund sitter på, eller −1. */
  readonly pa: [number, number] = [-1, -1];
  /** Stolen som var och en hoppade mot senast. */
  private dit: [number, number] = [-1, -1];
  private former;
  private tyst = 0;

  constructor(private r: Rum) {
    this.former = this.stolar.map((q) => r.bygg.rund(q.x, KROPP, q.z, q.r, KROPP, true));
  }
  private inom = (i: I) => this.r.v.typer[i].kropp.radie;
  /** Stolen hunden står vid. */
  private vid(h: HundLage, i: I) {
    if (h.y > 0.6) return -1;
    // En stol är upptagen redan när vännen är i luften på väg upp på den.
    const van = i ? 0 : 1, dit = this.r.bagar.pa[van] ? this.dit[van] : -1;
    return this.stolar.findIndex((q) => avst(h, q.x, q.z) < q.r + this.inom(i) + 0.4 && !this.pa.includes(q.nr) && q.nr !== dit);
  }
  handling(h: HundLage, i: I) { return this.vid(h, i) >= 0 ? { typ: 'egen' as const, id: 'stolen' } : null; }
  gor(h: HundLage, i: I, id: string) {
    const n = id === 'stolen' ? this.vid(h, i) : -1;
    if (n < 0) return;
    const q = this.stolar[n];
    this.r.bygg.hand('kontor:upp', q.x, 1, q.z, i, n);
    this.dit[i] = n;
    this.r.bagar.starta(i, [q.x, S.sits, q.z], 0.3, 0.55, { klart: () => { this.pa[i] = n; h.ombord = 'stolen'; } });
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const n = this.pa[i];
    if (n < 0) return false;
    const q = this.stolar[n];
    if (s.hopp > 0 || s.formaga > 0) return this.av(i, s), true;
    // Med spaken snurrar man runt på sitsen, och när stolen rullar går det att styra lite.
    q.snurr += s.x * S.snurr * DT;
    const fart = Math.hypot(q.vx, q.vz);
    if (fart > 0.8) {
      const sida = (s.x * -q.vz + s.z * q.vx) / fart, a = Math.atan2(q.vx, q.vz) - klam(sida, -1, 1) * -S.styr * DT;
      (q.vx = Math.sin(a) * fart), (q.vz = Math.cos(a) * fart);
    }
    Object.assign(h, { x: q.x, y: S.sits, z: q.z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, fast: '', ombord: 'stolen' });
    h.vinkel += q.snurr * DT;
    return true;
  }
  /** Hoppar av åt det håll spaken pekar, eller dit det är ledigt. */
  private av(i: I, s: Styrning) {
    const q = this.stolar[this.pa[i]], ut = q.r + this.inom(i) + 0.35, h = this.r.v.hundar[i], l = Math.hypot(s.x, s.z);
    const forst = l > 0.3 ? Math.atan2(s.x, s.z) : Math.atan2(-q.x, 0.4);
    const van = this.r.v.hundar[i ? 0 : 1];
    const fri = (a: number) => {
      const x = q.x + Math.sin(a) * ut, z = q.z + Math.cos(a) * ut;
      return x > SAL.x0 - 0.6 && x < SAL.x1 + 0.6 && z < SAL.z0 && z > SAL.z1 + 0.6 && avst(van, x, z) > 0.9 && RUNDA.every(([rx, rz, r]) => Math.hypot(rx - x, rz - z) > r + 0.5) && this.stolar.every((o) => o === q || avst(o, x, z) > o.r + 0.5);
    };
    const a = forst + ([0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI].find((d) => fri(forst + d)) ?? 0);
    this.pa[i] = -1;
    h.ombord = '';
    this.r.bagar.starta(i, [q.x + Math.sin(a) * ut, 0, q.z + Math.cos(a) * ut], 0.32, 0.4);
  }

  glider(): Glid[] { return this.stolar.map((q): Glid => [q, ['x', 'z', 'vinkel', 'rullat']]); }
  steg() {
    const { v } = this.r;
    this.tyst -= DT;
    // Bara när någon är i salen, och aldrig utanför den.
    if (!v.hundar.some((h) => h.z < SAL.z0 + 5 && h.z > SAL.z1 - 6)) return;
    for (const q of this.stolar) {
      const fart = Math.hypot(q.vx, q.vz), broms = Math.max(0, fart - S.broms * DT) / (fart || 1);
      q.vx *= broms;
      q.vz *= broms;
      q.snurr *= Math.exp(-DT * 1.1);
      q.x += q.vx * DT;
      q.z += q.vz * DT;
      q.vinkel += q.snurr * DT;
      q.rullat += fart * DT;
      for (const i of HUND) this.motHund(q, i);
      this.vaggar(q);
    }
    for (let a = 0; a < this.stolar.length; a++) for (let b = a + 1; b < this.stolar.length; b++) this.krock(this.stolar[a], this.stolar[b]);
    this.stolar.forEach((q, n) => this.former[n].form.setTranslation({ x: q.x, y: KROPP / 2, z: q.z }));
    for (const i of HUND) if (this.pa[i] >= 0) (v.hundar[i].x = this.stolar[this.pa[i]].x), (v.hundar[i].z = this.stolar[this.pa[i]].z);
  }
  private vaggar(q: Stol) {
    const slag = (v: number) => this.duns(q, Math.abs(v));
    if (q.x < SAL.x0 + q.r && q.vx < 0) (slag(q.vx), (q.vx *= -S.studs));
    if (q.x > SAL.x1 - q.r && q.vx > 0) (slag(q.vx), (q.vx *= -S.studs));
    if (q.z > SAL.z0 - q.r && q.vz > 0) (slag(q.vz), (q.vz *= -S.studs));
    if (q.z < SAL.z1 + q.r && q.vz < 0) (slag(q.vz), (q.vz *= -S.studs));
    q.x = klam(q.x, SAL.x0 + q.r, SAL.x1 - q.r);
    q.z = klam(q.z, SAL.z1 + q.r, SAL.z0 - q.r);
    if (q.x > HORN.x - q.r && q.z < HORN.z + q.r) {
      // Kortaste vägen ut ur rabatten: åt vänster eller tillbaka.
      const vanster = q.x + q.r - HORN.x < HORN.z + q.r - q.z;
      if (vanster) (slag(q.vx), (q.x = HORN.x - q.r), (q.vx = -Math.abs(q.vx) * S.studs));
      else (slag(q.vz), (q.z = HORN.z + q.r), (q.vz = Math.abs(q.vz) * S.studs));
    }
    // Golvet är lite högre längs väggarna och runt krukorna. Ingen stol blir stående så nära att den stora inte får plats bakom den.
    const luta = (v: number, a: number, b: number) => (v < a + q.r + 1.15 ? 1 : v > b - q.r - 1.15 ? -1 : 0) * S.kant * DT;
    (q.vx += luta(q.x, SAL.x0, SAL.x1)), (q.vz += luta(q.z, SAL.z1, SAL.z0));
    for (const [x, z, r] of RUNDA) this.rund(q, x, z, r, 1.15);
  }
  /** Studsar mot något runt som står fast. Inom `ut` meter från det lutar golvet bort från det. */
  private rund(q: Stol, x: number, z: number, r: number, ut: number) {
    const dx = q.x - x, dz = q.z - z, d = Math.hypot(dx, dz) || 1, minst = q.r + r;
    if (d < minst + ut) (q.vx += (dx / d) * S.kant * DT), (q.vz += (dz / d) * S.kant * DT);
    if (d >= minst) return;
    const in_ = (q.vx * dx + q.vz * dz) / d;
    if (in_ < 0) this.duns(q, -in_), (q.vx -= (1 + S.studs) * in_ * (dx / d)), (q.vz -= (1 + S.studs) * in_ * (dz / d));
    (q.x = x + (dx / d) * minst), (q.z = z + (dz / d) * minst);
  }
  private motHund(q: Stol, i: I) {
    const h = this.r.v.hundar[i], r = q.r + this.inom(i);
    if (this.pa[i] >= 0 || h.y > 1.2) return;
    const dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    if (d > r + 0.1) return;
    const hund = Math.max(0, h.vx * nx + h.vz * nz), stol = q.vx * nx + q.vz * nz, last = this.pa.includes(q.nr);
    if (hund > 1) {
      // En tom stol far iväg. Sitter någon på den är den tung och går att köra framför sig.
      const ny = last ? Math.min(hund, S.last) : hund * S.stot;
      if (stol < ny) {
        if (!last && ny - stol > 2.5) this.duns(q, ny - stol);
        (q.vx += nx * (ny - stol)), (q.vz += nz * (ny - stol));
      }
      if (last) {
        // Den som knuffar hålls mitt bakom, åt det håll spaken pekar.
        const f = Math.hypot(h.vx, h.vz) || 1, rx = h.vx / f, rz = h.vz / f, sida = dx * -rz + dz * rx, ratt = klam(sida * 5, -2.6, 2.6);
        this.r.bygg.skjuts(i, -rz * ratt, rx * ratt);
        const tx = q.vx * -rz + q.vz * rx;
        (q.vx -= -rz * tx * Math.min(1, DT * 5)), (q.vz -= rx * tx * Math.min(1, DT * 5));
      }
      h.knuffar = true;
      q.snurr += (last ? 0 : (h.vx * nz - h.vz * nx) * 0.12);
    } else if (stol < -0.1) {
      // Den rullar in i en hund som står still, och studsar tillbaka.
      this.duns(q, -stol);
      (q.vx -= (1 + S.studs) * stol * nx), (q.vz -= (1 + S.studs) * stol * nz);
    }
    if (d < r) (q.x = h.x + nx * r), (q.z = h.z + nz * r);
  }
  private krock(a: Stol, b: Stol) {
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, r = a.r + b.r;
    if (d > r) return;
    const nx = dx / d, nz = dz / d, mot = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    // En stol med någon på väger mer än en tom.
    const vikt = (q: Stol) => (this.pa.includes(q.nr) ? 3 : 1), ma = vikt(a), mb = vikt(b), isar = r - d;
    (a.x -= (nx * isar * mb) / (ma + mb)), (a.z -= (nz * isar * mb) / (ma + mb));
    (b.x += (nx * isar * ma) / (ma + mb)), (b.z += (nz * isar * ma) / (ma + mb));
    if (mot <= 0) return;
    const p = ((1 + S.studs) * mot) / (1 / ma + 1 / mb);
    (a.vx -= (p / ma) * nx), (a.vz -= (p / ma) * nz);
    (b.vx += (p / mb) * nx), (b.vz += (p / mb) * nz);
    (a.snurr += mot * 0.35), (b.snurr -= mot * 0.35);
    this.duns(a, mot);
  }
  private duns(q: Stol, kraft: number) {
    if (kraft < 1 || this.tyst > 0) return;
    this.tyst = 0.09;
    this.r.bygg.hand('kontor:stolduns', q.x, 0.7, q.z, undefined, Math.min(10, Math.round(kraft)));
  }
  /** Tomma stolar är inte i vägen, de far undan. */
  runt(): [number, number, number][] { return this.stolar.filter((q) => this.pa.includes(q.nr)).map((q): [number, number, number] => [q.x, q.z, q.r]); }
  /** Datorns hund hoppar av igen. Den har annat för sig. */
  kompis(i: I, s: Styrning): Styrning | null { return this.pa[i] < 0 ? null : ((s.hopp = 1), s); }
}

/** Ställ dig bakom något runt och knuffa det dit det ska. Driver det åt sidan knuffar man lite från det hållet. */
export function bakom(h: HundLage, q: { x: number; z: number; vx: number; vz: number }, ut: number, till: P2): Mal {
  const l = Math.hypot(till[0] - q.x, till[1] - q.z) || 1, rx = (till[0] - q.x) / l, rz = (till[1] - q.z) / l;
  const efter = (q.x - h.x) * rx + (q.z - h.z) * rz, sida = (h.x - q.x) * -rz + (h.z - q.z) * rx;
  if (efter > ut * 0.72 && Math.abs(sida) < ut * 0.8) {
    const fel = (sida - klam((q.vx * -rz + q.vz * rx) * 0.2, -0.5, 0.5)) * 2.2;
    return { x: q.x - rx * (ut + 0.05), z: q.z - rz * (ut + 0.05), gor: 'knuffa', mot: [rx + rz * fel, rz - rx * fel], nara: 1.1 };
  }
  // På fel sida: gå runt först, och ställ dig sedan rakt bakom.
  if (efter > ut * 0.72) return { x: q.x - rx * (ut + 0.5), z: q.z - rz * (ut + 0.5), nara: 0.2 };
  const runt = [sida >= 0 ? 1 : -1, sida >= 0 ? -1 : 1].map((s) => ({ x: q.x - rz * s * (ut + 0.7) - rx * ut, z: q.z + rx * s * (ut + 0.7) - rz * ut, nara: 0.3 }));
  return runt.find((p) => Math.abs(p.x) < 13.4 && p.z > SAL.z1 - 0.5) ?? runt[0];
}
