import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, vrid, type Del, type I, type P2, type Rum } from './grund';

const S = INST.kontor.stol;
/** Salen där stolarna rullar: väggarna, dörren längst bort, knappen högt upp på sin stolpe och platsen framför den. */
export const SAL = { x0: -12.4, x1: 12.4, z0: -47, z1: -80.6 } as const;
export const DOCKA = { x: 5.6, z: -76.4, r: 1.7 } as const, STOLPE = { x: 5.6, z: -78.3, y: 2.15 } as const, GLASDORR = { z: -82, bredd: 6 } as const;
/** Stolarnas kroppar är så höga att ingen kan hoppa upp på ryggstödet, inte ens från bänkarna. */
const KROPP = 3.4;
/** Krukorna längst bort i salen, med radien. Stolarna studsar mot dem också. */
const KRUKOR: [number, number, number][] = [[12.7, -78.3, 0.8], [-12.7, -79, 0.85]];
/** Pallen som behövs står först. Resten är för skojs skull. */
export const STOLAR: P2[] = [[-4.5, -53.5], [3.5, -52.5], [-9, -61], [9.2, -60.5], [1.2, -64.5], [-5.6, -71.5]];
export interface Stol { x: number; z: number; vx: number; vz: number; vinkel: number; snurr: number; r: number; nr: number; rullat: number }

/**
 * Kontorsstolar på hjul. De far iväg när man stöter till dem och studsar mot väggarna, varandra och hundarna.
 * Den som trycker vid en stol hoppar upp på den, och då kan den andra knuffa. Knappen till glasdörrarna sitter så högt att den lilla måste åka dit.
 */
export class Stolar implements Del {
  readonly stolar: Stol[] = STOLAR.map(([x, z], nr) => ({ x, z, vx: 0, vz: 0, vinkel: nr * 1.7, snurr: 0, r: nr ? 1 : 0.95, nr, rullat: 0 }));
  /** Stolen som varje hund sitter på, eller −1. */
  readonly pa: [number, number] = [-1, -1];
  /** Stolen som var och en hoppade mot senast. */
  private dit: [number, number] = [-1, -1];
  /** Pallen står på sin plats under knappen. */
  dockad = false;
  oppen: boolean;
  glipa: number;
  private former;
  private dorr;
  private tyst = 0;

  constructor(private r: Rum) {
    this.oppen = r.bygg.lost('glasdorrarna');
    this.glipa = +this.oppen;
    if (this.oppen) Object.assign(this.stolar[0], { x: DOCKA.x, z: DOCKA.z }), (this.dockad = true);
    this.former = this.stolar.map((q) => r.bygg.rund(q.x, KROPP, q.z, q.r, KROPP, true));
    this.dorr = r.bygg.block({ x: 0, topp: 5, z: GLASDORR.z, b: GLASDORR.bredd, h: 5.5, d: 0.5, typ: 'osynlig' });
    this.dorr.form.setEnabled(!this.oppen);
  }
  private inom = (i: I) => this.r.v.typer[i].kropp.radie;
  /** Stolen hunden står vid. Pallen går före. */
  private vid(h: HundLage, i: I) {
    if (h.y > 0.6) return -1;
    // En stol är upptagen redan när vännen är i luften på väg upp på den.
    const van = i ? 0 : 1, dit = this.r.bagar.pa[van] ? this.dit[van] : -1;
    return this.stolar.findIndex((q) => avst(h, q.x, q.z) < q.r + this.inom(i) + 0.4 && !this.pa.includes(q.nr) && q.nr !== dit);
  }
  /** Når den lilla upp till knappen? */
  vidKnappen(i: I) { return i === this.r.liten && this.pa[i] === 0 && this.dockad && !this.oppen; }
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
    if (s.formaga > 0 && this.vidKnappen(i)) this.tryck(i);
    else if (s.hopp > 0 || s.formaga > 0) return this.av(i, s), true;
    // Med spaken snurrar man runt på sitsen, och när stolen rullar går det att styra lite.
    q.snurr += s.x * S.snurr * DT;
    const fart = Math.hypot(q.vx, q.vz);
    if (fart > 0.8) {
      const sida = (s.x * -q.vz + s.z * q.vx) / fart, a = Math.atan2(q.vx, q.vz) - klam(sida, -1, 1) * -S.styr * DT;
      (q.vx = Math.sin(a) * fart), (q.vz = Math.cos(a) * fart);
    }
    Object.assign(h, { x: q.x, y: S.sits, z: q.z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, fast: '', ombord: 'stolen' });
    h.vinkel += this.dockad && n === 0 ? vrid(h.vinkel, Math.PI) * Math.min(1, DT * 8) : q.snurr * DT;
    return true;
  }
  private tryck(i: I) {
    this.oppen = true;
    this.dorr.form.setEnabled(false);
    this.r.bygg.hand('kontor:glasdorr', 0, 2, GLASDORR.z, i);
    this.r.bygg.framsteg();
  }
  /** Hoppar av åt det håll spaken pekar, eller dit det är ledigt. */
  private av(i: I, s: Styrning) {
    const q = this.stolar[this.pa[i]], ut = q.r + this.inom(i) + 0.35, h = this.r.v.hundar[i], l = Math.hypot(s.x, s.z);
    const forst = l > 0.3 ? Math.atan2(s.x, s.z) : this.oppen ? Math.atan2(-q.x, GLASDORR.z - q.z) : Math.atan2(-q.x, 0.4);
    const van = this.r.v.hundar[i ? 0 : 1];
    const fri = (a: number) => {
      const x = q.x + Math.sin(a) * ut, z = q.z + Math.cos(a) * ut;
      return x > SAL.x0 - 0.6 && x < SAL.x1 + 0.6 && z < SAL.z0 && z > SAL.z1 + 0.6 && avst(van, x, z) > 0.9 && avst(STOLPE, x, z) > 1 && this.stolar.every((o) => o === q || avst(o, x, z) > o.r + 0.5);
    };
    const a = forst + ([0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, Math.PI].find((d) => fri(forst + d)) ?? 0);
    this.pa[i] = -1;
    h.ombord = '';
    this.r.bagar.starta(i, [q.x + Math.sin(a) * ut, 0, q.z + Math.cos(a) * ut], 0.32, 0.4);
  }

  steg() {
    const { v, bygg } = this.r;
    this.tyst -= DT;
    if (this.oppen) this.glipa = Math.min(1, this.glipa + DT / 1.1);
    // Bara när någon är i salen, och aldrig utanför den.
    if (!v.hundar.some((h) => h.z < SAL.z0 + 5 && h.z > SAL.z1 - 6)) return;
    for (const q of this.stolar) {
      const fart = Math.hypot(q.vx, q.vz), broms = Math.max(0, fart - S.broms * DT) / (fart || 1);
      q.vx *= broms;
      q.vz *= broms;
      q.snurr *= Math.exp(-DT * 1.1);
      if (q.nr === 0 && !this.oppen) this.docka(q);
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
    void bygg;
  }
  /** Nära sin plats dras pallen dit av sig själv och stannar där. */
  private docka(q: Stol) {
    const dx = DOCKA.x - q.x, dz = DOCKA.z - q.z, d = Math.hypot(dx, dz);
    if (d > DOCKA.r && !this.dockad) return;
    const k = Math.min(1, DT * 9);
    q.vx += (dx * 4.5 - q.vx) * k;
    q.vz += (dz * 4.5 - q.vz) * k;
    if (d > 0.07 || this.dockad) return;
    this.dockad = true;
    this.r.bygg.hand('kontor:docka', DOCKA.x, 0.6, DOCKA.z);
    this.r.bygg.framsteg();
  }
  private vaggar(q: Stol) {
    const slag = (v: number) => this.duns(q, Math.abs(v));
    if (q.x < SAL.x0 + q.r && q.vx < 0) (slag(q.vx), (q.vx *= -S.studs));
    if (q.x > SAL.x1 - q.r && q.vx > 0) (slag(q.vx), (q.vx *= -S.studs));
    if (q.z > SAL.z0 - q.r && q.vz > 0) (slag(q.vz), (q.vz *= -S.studs));
    if (q.z < SAL.z1 + q.r && q.vz < 0) (slag(q.vz), (q.vz *= -S.studs));
    q.x = klam(q.x, SAL.x0 + q.r, SAL.x1 - q.r);
    q.z = klam(q.z, SAL.z1 + q.r, SAL.z0 - q.r);
    // Golvet är lite högre längs väggarna och runt krukorna. Ingen stol blir stående så nära att den stora inte får plats bakom den.
    const luta = (v: number, a: number, b: number) => (v < a + q.r + 1.15 ? 1 : v > b - q.r - 1.15 ? -1 : 0) * S.kant * DT, fast = q.nr === 0 && this.dockad;
    if (!fast) (q.vx += luta(q.x, SAL.x0, SAL.x1)), (q.vz += luta(q.z, SAL.z1, SAL.z0));
    this.rund(q, STOLPE.x, STOLPE.z, 0.55, 0);
    for (const [x, z, r] of KRUKOR) this.rund(q, x, z, r, fast ? 0 : 1.15);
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
    const hund = Math.max(0, h.vx * nx + h.vz * nz), stol = q.vx * nx + q.vz * nz, last = this.pa.includes(q.nr), fast = q.nr === 0 && this.dockad && !this.oppen;
    if (fast) return;
    if (hund > 1) {
      // En tom stol far iväg. Sitter någon på den är den tung och går att köra framför sig.
      const ny = last ? Math.min(hund, S.last) : hund * S.stot;
      if (stol < ny) {
        if (!last && ny - stol > 2.5) this.duns(q, ny - stol);
        (q.vx += nx * (ny - stol)), (q.vz += nz * (ny - stol));
      }
      if (last) {
        // Den som knuffar hålls mitt bakom, åt det håll spaken pekar. Pekar den ungefär mot knappen siktar pallen in sig själv.
        const f = Math.hypot(h.vx, h.vz) || 1, bort = Math.hypot(DOCKA.x - q.x, DOCKA.z - q.z) || 1, dit = [(DOCKA.x - q.x) / bort, (DOCKA.z - q.z) / bort], spak = [h.vx / f, h.vz / f];
        const [rx, rz] = q.nr === 0 && !this.dockad && spak[0] * dit[0] + spak[1] * dit[1] > S.siktar ? dit : spak, sida = dx * -rz + dz * rx, ratt = klam(sida * 5, -2.6, 2.6);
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
    // En stol med någon på väger mer än en tom, och pallen på sin plats står fast.
    const vikt = (q: Stol) => (q.nr === 0 && this.dockad && !this.oppen ? 1e6 : this.pa.includes(q.nr) ? 3 : 1), ma = vikt(a), mb = vikt(b), isar = r - d;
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
  losta() { return this.oppen ? ['glasdorrarna'] : []; }
  /** Tomma stolar är inte i vägen, de far undan. */
  runt(): [number, number, number][] { return [[STOLPE.x, STOLPE.z, 0.6], ...this.stolar.filter((q) => this.pa.includes(q.nr)).map((q): [number, number, number] => [q.x, q.z, q.r])]; }

  private vantar = 0;
  kompis(i: I, s: Styrning): Styrning | null {
    if (this.pa[i] < 0) return null;
    if (this.vidKnappen(i) && this.vantar++ > 25) (s.formaga = 1), (this.vantar = 0);
    if (this.oppen) s.z = -1, (s.hopp = 1);
    // En stol som inte hjälper någon hoppar den av igen.
    if (this.pa[i] > 0 || i === this.r.stor) s.hopp = 1;
    return s;
  }
  mal(i: I): Mal | null {
    const h = this.r.v.hundar[i], q = this.stolar[0], ut = q.r + this.inom(i);
    if (this.oppen) return null;
    // Tätt intill pallen, på den sida där det finns plats. Vännen väntar bredvid, in mot mitten.
    if (i === this.r.liten) return { x: q.x + (Math.abs(q.x) > 9 ? -Math.sign(q.x) : h.x > q.x ? 1 : -1) * (ut + 0.1), z: q.z + 0.3, nara: 0.22, gor: 'skall' };
    if (this.pa[this.r.liten] !== 0) return { x: q.x + (q.x < -7 ? 1.6 : -1.6), z: q.z + ut + 1, nara: 0.6 };
    return this.dockad ? { x: 1.5, z: DOCKA.z + 1, nara: 1 } : bakom(h, q, ut, [DOCKA.x, DOCKA.z]);
  }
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
