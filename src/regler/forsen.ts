import { INST } from '../installningar';
import { kortast, type H2, type P3, type Simning } from './simning';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const F = INST.hav.fors, DT = INST.steg, PI = Math.PI;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const mot = (k: number) => 1 - Math.exp(-k * DT);

/** Strömmen genom revet. Allt är meter i banan, och hundarna åker mot mindre z. */
export interface Forsplan {
  z0: number;
  z1: number;
  /** Ringar av bubblor. Mitten mellan hundarna ska genom dem. */
  ringar: { x: number; z: number }[];
  stenar: { x: number; z: number; r: number }[];
  /** Här delar den sig i två vägar, `x` från mitten. Från `fran` går det att trycka, `spak` är spaken och `lucka` är luckan som vännens spak öppnar. */
  delat: { z0: number; z1: number; x: number; fran: number; spak: number; lucka: number };
  /** Tunneln av sjögräs. */
  tang: [number, number];
  /** Guldbenet i den sista ringen. */
  ben: number;
}

/**
 * Den forsande rännan: båda sugs med och styr i sidled ihop. Lutar de sig åt samma håll går det fort åt sidan, ensam går det bara lite.
 * Varje ring ger mer fart. Mitt i delar den sig, och då öppnar var och en luckan åt den andra. Fram kommer man alltid.
 */
export class Forsen {
  fas: 'lugn' | 'aker' | 'klar';
  tid = 0;
  /** Mitten mellan hundarna, och hur fort den far åt sidan. */
  readonly mitt = { x: 0, z: 0, vx: 0 };
  fart = 0;
  /** Ringarna de har åkt igenom, som tiden sedan dess. Under noll: inte än, eller missad. */
  readonly tagna: number[];
  /** Ringar i rad. */
  rad = 0;
  /** Hur långt åt sidan varje hund är i sin egen väg. */
  readonly sidled: [number, number] = [0, 0];
  /** Har hunden tryckt i tid, har den slagit till sin spak, och hur öppen är luckan i dess egen väg? */
  readonly tryckt: [boolean, boolean] = [false, false];
  readonly slagen: [boolean, boolean] = [false, false];
  readonly lucka: [number, number] = [0, 0];
  /** Sekunder sedan de stötte i något. */
  stot = 9;
  volt = 9;
  private vill: [[number, number], [number, number]] = [[0, 0], [0, 0]];
  private fran: [P3, P3] = [[0, 0, 0], [0, 0, 0]];

  constructor(readonly p: Forsplan, private v: Varld, private bygg: Byggare, private simning: Simning) {
    this.fas = bygg.lost('strommen') ? 'klar' : 'lugn';
    this.tagna = p.ringar.map(() => -1);
    // Den som är först väntar in vännen vid mynningen, och tillbaka in kommer ingen.
    simning.vatten.push((h, i) => {
      if (this.fas === 'lugn' && h.z < p.z0 + 0.5) return [0, 0, 4 + (p.z0 + 0.5 - h.z) * 4];
      return this.fas === 'klar' && h.z > p.z1 - 1.5 && h.z < p.z1 + 9 ? [0, 0, simning.sim[i].botten && v.typer[i].storlek === 'stor' ? -60 : -7] : null; // den stora står annars stadigt på botten
    });
  }
  /** Den lilla åker alltid till vänster, så att vägarna, spakarna och luckorna kan ha rätt färg från början. */
  sida(i: H2) {
    return this.v.typer[i].storlek === 'stor' ? 1 : -1;
  }
  /** Hur delad den är här, 0 till 1. */
  delad(z = this.mitt.z) {
    const { z0, z1 } = this.p.delat;
    return mjuk((z0 + 5 - z) / 6) * mjuk((z - z1 + 4) / 6);
  }
  /** Är det dags att trycka för den hunden? */
  kan(i: H2) {
    const { fran, spak } = this.p.delat;
    return this.fas === 'aker' && !this.tryckt[i] && this.mitt.z < fran && this.mitt.z > spak - 0.6;
  }
  tryck(i: H2) {
    if (!this.kan(i)) return;
    this.tryckt[i] = true;
    const h = this.v.hundar[i];
    this.bygg.hand('hav:redo', h.x, h.y, h.z, i);
  }

  styr(h: HundLage, i: H2, s: Styrning): boolean {
    this.vill[i] = [s.x, s.z];
    if (this.fas !== 'aker') return false;
    this.bygg.knapp(i, s);
    const { mitt, sidled } = this, d = this.delad(), a = this.sida(i), in_ = mjuk(this.tid / F.in), f = this.fran[i];
    const x = mitt.x * (1 - d) + a * (F.isar + (this.p.delat.x - F.isar) * d) + sidled[i] * d, y = F.hojd + 0.14 * Math.sin(this.tid * 2.6 + i * 1.7) + 0.25 * Math.exp(-this.stot * 4) * Math.sin(this.stot * 22), z = mitt.z + (i ? 0.25 : -0.25);
    // De dras in från där de var, och sedan ligger de i strömmen.
    const p: P3 = [f[0] + (x - f[0]) * in_, f[1] + (y - f[1]) * in_, z + (f[2] - this.p.z0) * (1 - in_)];
    h.vx = (p[0] - h.x) / DT;
    h.vy = (p[1] - h.y) / DT;
    h.vz = (p[2] - h.z) / DT;
    [h.x, h.y, h.z] = p;
    h.fast = '';
    h.hallerFormaga = false;
    h.paMarken = true;
    h.vinkel += kortast(Math.atan2(klam(h.vx, -6, 6) * 0.8, -this.fart) - h.vinkel) * mot(8);
    h.snurr = this.volt < F.volt ? mjuk(this.volt / F.volt) * 2 * PI : 0;
    Object.assign(this.simning.sim[i], { botten: false, vill: [s.x, s.z], mot: [0, 0], buffert: 0 });
    return true;
  }

  steg() {
    const { p, v, mitt } = this, [a, b] = v.hundar;
    if (this.fas === 'lugn') {
      if (Math.min(a.z, b.z) < p.z0 + 1.2 && Math.max(a.z, b.z) < p.z0 + 6 && !a.dricker && !b.dricker) this.borja();
      return;
    }
    if (this.fas === 'klar') return;
    this.tid += DT;
    this.stot += DT;
    this.volt += DT;
    this.tagna.forEach((t, n) => t >= 0 && (this.tagna[n] += DT));
    const fore = mitt.z, d = this.delad(), [ax, bx] = [this.vill[0][0], this.vill[1][0]], ihop = ax * bx > 0.06;
    // Åt samma håll: ordentligt. Ensam, eller åt var sitt håll: bara lite.
    mitt.vx += ((ihop ? (ax + bx) * 0.5 * F.sida : klam(ax + bx, -1, 1) * F.ensam) * (1 - d) - mitt.vx) * mot(F.svar);
    mitt.x = klam(mitt.x + mitt.vx * DT, -F.halv, F.halv) * (d > 0.98 ? 0 : 1);
    this.fart += (F.fart - this.fart) * mot(this.fart < F.fart ? 1.6 : F.broms);
    mitt.z -= this.fart * DT * mjuk(this.tid / F.in + 0.25);
    this.vill.forEach(([x], i) => (this.sidled[i] = klam(this.sidled[i] + x * d * F.smalt * DT, -0.75, 0.75)));
    // Stenarna leder dem åt sidan, och den som inte har styrt undan tappar fart.
    for (const q of p.stenar) {
      const dz = mitt.z - q.z, l = q.r + 3.4;
      if (Math.abs(dz) > l) continue;
      const maste = (q.r + F.isar + 0.75) * Math.cos((dz / l) * (PI / 2)) ** 2, ut = mitt.x - q.x, s = Math.sign(ut || 1);
      if (Math.abs(ut) >= maste) continue;
      mitt.x = klam(q.x + s * maste, -F.halv, F.halv);
      if (dz > 0 && dz < q.r + 1.4) this.slag(q.x, q.z);
    }
    p.ringar.forEach((q, n) => {
      if (!(fore > q.z && mitt.z <= q.z)) return;
      if (Math.abs(mitt.x - q.x) > F.ring) return void (this.rad = 0);
      this.tagna[n] = 0;
      this.rad++;
      this.fart = Math.min(F.mest, this.fart + F.puff);
      this.bygg.hand('hav:ring', q.x, F.hojd, q.z, undefined, this.rad - 1);
      this.bygg.framsteg();
      if (this.rad % 3 === 0) this.volt = 0;
    });
    const { spak, lucka } = p.delat;
    for (const i of [0, 1] as const) {
      const j = i ? 0 : 1, x = this.sida(j) * p.delat.x;
      if (this.tryckt[i] && !this.slagen[i] && mitt.z < spak + 0.4) (this.slagen[i] = true), this.bygg.hand('hav:spak2', this.sida(i) * 2, F.hojd, spak, i), this.bygg.framsteg();
      // Min spak öppnar vännens lucka. Är den stängd får vännen knuffa upp den själv, och då går det långsammare.
      if (this.slagen[i]) this.lucka[j] = Math.min(1, this.lucka[j] + DT / F.luckTid);
      else if (mitt.z < lucka + 0.9) {
        if (!this.lucka[j]) this.slag(x, lucka);
        this.lucka[j] = Math.min(1, this.lucka[j] + DT / F.knuffTid);
      }
    }
    if (mitt.z > p.z1) return;
    this.fas = 'klar';
    this.tid = 0;
    v.hundar.forEach((h, i) => ((h.snurr = 0), (h.vx = klam(h.vx, -2, 2)), (h.vz = -this.fart * 0.7), (h.vy = 0.6), (this.simning.sim[i].tag = 0)));
    this.bygg.hand('hav:ut', mitt.x, F.hojd, mitt.z);
    this.bygg.framsteg();
  }
  private borja() {
    const { hundar } = this.v;
    this.fas = 'aker';
    this.tid = 0;
    this.fart = F.fart * 0.6;
    Object.assign(this.mitt, { x: 0, z: this.p.z0, vx: 0 });
    hundar.forEach((h, i) => (this.fran[i] = [h.x, h.y, h.z]));
    this.bygg.hand('hav:fors', this.mitt.x, F.hojd, this.p.z0);
    this.bygg.framsteg();
  }
  private slag(x: number, z: number) {
    if (this.stot < 0.7) return;
    this.stot = this.rad = 0;
    this.fart = Math.max(F.minst, this.fart - F.tappar);
    this.bygg.hand('hav:stot', x, F.hojd, z);
  }

  /** Datorns hund: siktar på nästa ring och trycker när det är dags. Styr spelaren följer den med åt samma håll, för ihop svänger de. */
  kompis(i: H2, s: Styrning, ledare: boolean): Styrning | null {
    if (this.fas !== 'aker') return null;
    const { mitt, p } = this, van = this.vill[i ? 0 : 1][0], nasta = p.ringar.find((q) => q.z < mitt.z - 0.3), dx = (nasta && mitt.z - nasta.z < 15 ? nasta.x - mitt.x : 0) - mitt.vx * 0.22;
    if (this.delad() > 0.5) s.x = klam((this.sida(i) * 0.7 - this.sidled[i]) * 3, -1, 1);
    else s.x = !ledare && Math.abs(van) > 0.3 ? Math.sign(van) : klam(dx * 1.4, -1, 1);
    s.z = -1;
    if (this.kan(i) && mitt.z < p.delat.fran - F.vantar) s.formaga = 1;
    return s;
  }
}
