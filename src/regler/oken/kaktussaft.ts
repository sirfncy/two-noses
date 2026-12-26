import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { klam, type P3 } from '../fjallvagar';
import { ga, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kraft } from '../tillagg';
import type { HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.saft;

/** Fältet med kaktusar. Vid `borjan` och `slut` går gränserna för den heta sanden, och `port` är muren man kom igenom. */
export interface Saftplan {
  port: number;
  borjan: number;
  slut: number;
  /** Hur långt ut åt sidan var och en springer. Den lilla håller till vänster och den stora till höger. */
  spar: number;
  /** I varje par står den blå flaskan på den lillas sida, och den gula kudden ligger där den stora går. */
  par: { flaska: [x: number, z: number]; kudde: [x: number, z: number] }[];
}
/** En klick saft i luften, på väg till en hund eller till marken. */
export interface Klick { fran: P3; till: P3; hund: 0 | 1 | null; t: number; tid: number }

/**
 * Kaktussaften. Den som får den på sig springer dubbelt så fort och bränner sig inte om tassarna, men bara en liten stund.
 * Ingen kan ge sig själv saft: den stora trampar på sin gula kudde så att det sprutar på den lilla, och när den lilla skäller nyser den blå flaskan på den stora.
 * Inne på fältet räcker saften bara halvvägs. Där står ett par till, och då måste de ge varandra mer i full fart.
 */
export class Kaktussaft {
  /** Sekunder kvar av saften, och hur länge den räckte från början. Framme vid porten går den inte åt. */
  readonly kvar: [number, number] = [0, 0];
  readonly hel: [number, number] = [1, 1];
  readonly klickar: Klick[] = [];
  /** Hur hoptryckt varje kudde är (0–1), och sekunder tills den och flaskan har mer saft. */
  readonly tryckt: number[];
  readonly kudde: number[];
  readonly flaska: number[];
  readonly lugnet = new Lugnet();
  private missade = 9;
  private inne = 0;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Saftplan) {
    this.tryckt = d.par.map(() => 0);
    this.kudde = d.par.map(() => 0);
    this.flaska = d.par.map(() => 0);
    for (const { flaska: [x, z] } of d.par) bygg.rund(x, 2.7, z, 0.6, 2.8, true);
  }
  /** Är båda över? */
  get over() {
    return this.v.hundar.every((h) => h.z < this.d.slut);
  }
  /** På den svala platsen mellan porten och den heta sanden. */
  vidPorten(h: { z: number }) {
    return h.z < this.d.port && h.z > this.d.borjan;
  }
  kraft(i: 0 | 1): Kraft | null {
    // Farten mjuknar alldeles på slutet, så att det inte tar tvärstopp.
    return this.kvar[i] > 0 ? { fart: 1 + (N.fart - 1) * klam(this.kvar[i] / 0.18, 0.3, 1) } : null;
  }
  /** 3, 2, 1 och 0: glansen på tassarna tonar ut i tre steg. */
  styrka(i: 0 | 1) {
    return this.kvar[i] <= 0 ? 0 : Math.min(3, Math.ceil(this.kvar[i] / N.tonar));
  }
  /** Bränns inte tassarna? */
  skyddad(i: 0 | 1) {
    return this.kvar[i] > 0;
  }
  private skjut(x: number, y: number, z: number, hund: 0 | 1, n: number) {
    const h = this.v.hundar[hund], nara = !h.bubbla && Math.hypot(h.x - x, h.z - z) < N.racker, par = this.d.par[n], [tx, tz] = hund === this.v.med('skall') ? [-this.d.spar, par.kudde[1]] : par.kudde;
    this.klickar.push({ fran: [x, y, z], till: [tx, 0.1, tz], hund: nara ? hund : null, t: 0, tid: n ? N.flyger[1] : N.flyger[0] });
  }
  skall(h: HundLage, i: 0 | 1) {
    const n = this.d.par.findIndex(({ flaska: [x, z] }, k) => this.flaska[k] <= 0 && Math.hypot(h.x - x, h.z - z) < INST.forma.radie);
    if (n < 0 || h.z > this.d.port) return;
    const [x, z] = this.d.par[n].flaska;
    this.flaska[n] = N.fyller;
    this.bygg.hand('oken:nyser', x, 2.6, z, i, n);
    this.skjut(x + 0.7, 2.5, z, i ? 0 : 1, n);
  }
  steg() {
    const { v, d } = this, stor = v.med('klibb') as 0 | 1, liten = v.med('skall') as 0 | 1, S = v.hundar[stor];
    d.par.forEach(({ kudde: [x, z] }, n) => {
      const pa = S.paMarken && !S.bubbla && Math.hypot(S.x - x, S.z - z) < N.kudde;
      this.tryckt[n] = klam(this.tryckt[n] + (pa ? DT / 0.1 : -DT / 0.7), 0, 1);
      this.kudde[n] = Math.max(0, this.kudde[n] - DT);
      this.flaska[n] = Math.max(0, this.flaska[n] - DT);
      if (!pa || this.kudde[n] > 0) return;
      this.kudde[n] = N.fyller;
      this.bygg.hand('oken:kudde', x, 0.2, z, stor, n);
      this.skjut(x - 1, 0.5, z, liten, n);
    });
    for (let k = this.klickar.length - 1; k >= 0; k--) {
      const q = this.klickar[k], h = q.hund === null ? null : v.hundar[q.hund];
      if (h) q.till = [h.x, h.y + 0.7, h.z];
      if ((q.t += DT / q.tid) < 1) continue;
      this.klickar.splice(k, 1);
      if (!h || h.bubbla) { this.bygg.hand('oken:saftplask', ...q.till); continue; }
      const i = q.hund!, lugn = (this.lugnet.tid - 1) / 0.16;
      this.kvar[i] = this.hel[i] = N.tid * (1 + 0.5 * lugn);
      this.bygg.hand('oken:saft', h.x, h.y + 0.6, h.z, i);
      this.bygg.framsteg();
    }
    this.missade += DT;
    v.hundar.forEach((h, i) => {
      if (this.kvar[i] <= 0 || this.vidPorten(h)) return;
      this.kvar[i] -= DT;
      if (h.z < d.slut - 0.5) this.kvar[i] = Math.min(this.kvar[i], 0.5);
      if (h.bubbla) this.kvar[i] = 0;
      if (this.kvar[i] > 0) return;
      this.kvar[i] = 0;
      this.bygg.hand('oken:saftslut', h.x, h.y + 0.5, h.z, i);
      if (h.z < d.borjan && h.z > d.slut && this.missade > 2) (this.missade = 0), this.lugnet.miss();
    });
    this.inne = v.hundar.every((h) => this.vidPorten(h)) ? this.inne + DT : 0;
  }
  /** Den som är över medan vännen är kvar kommer inte tillbaka på egen hand. Då hämtar en bubbla den. */
  fel(i: 0 | 1) {
    const van = this.v.hundar[i ? 0 : 1];
    return this.v.hundar[i].z < this.d.slut && van.z > this.d.borjan - 0.5;
  }
  /** Vart var och en ska: först till sin plats vid porten, och sedan raka vägen över i sitt eget spår. */
  dit(i: 0 | 1): Mal | null {
    const { v, d } = this, h = v.hundar[i], liten = i === v.med('skall'), [kx, kz] = d.par[0].kudde, x = liten ? -d.spar : d.spar;
    if (h.z < d.slut) return null;
    if (h.z > d.port - 0.8) return { x: liten ? -1.2 : 1.2, z: d.port - 1.6, nara: 0.5 };
    if (h.z < d.borjan) return { x: h.z < d.par[1].kudde[1] + 0.4 ? x * 0.6 : x, z: h.z < d.par[1].kudde[1] + 0.4 ? d.slut - 2 : d.par[1].kudde[1], nara: 0.3 };
    if (this.kvar[0] > 0 && this.kvar[1] > 0) return { x, z: d.borjan + 0.9, nara: 0.5 };
    return { x: liten ? -kx : kx, z: kz, nara: 0.5 };
  }
  /** Datorns hund ger vännen saft, väntar vid kanten och springer när vännen springer. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const { v, d } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], liten = i === v.med('skall'), nyser = (k: number) => +(liten && this.flaska[k] <= 0 && Math.hypot(h.x - d.par[k].flaska[0], h.z - d.par[k].flaska[1]) < INST.forma.radie - 0.3);
    if (h.z > d.port - 0.8 || h.z < d.slut) return null;
    // Är vännen kvar långt före porten går den tillbaka och hjälper till där.
    if (!ledare && this.inne < 0.6 && van.z > d.port + 13) return null;
    const mal = this.dit(i)!, fort = this.kvar[i] > 0;
    // I full fart: rakt mot målet utan att sakta in, och ett skall mitt för flaskan.
    if (h.z < d.borjan && !fort) return { ...s, z: h.z > d.par[1].kudde[1] ? 1 : -1 };
    if (h.z < d.borjan || (fort && this.kvar[i ? 0 : 1] > 0 && van.z < d.borjan - 0.1)) {
      const p = h.z < d.borjan ? mal : { x: mal.x, z: d.par[1].kudde[1] }, dx = p.x - h.x, dz = p.z - h.z, l = Math.hypot(dx, dz) || 1;
      return { ...s, x: dx / l, z: dz / l, formaga: Math.abs(h.z - d.par[1].flaska[1]) < 4.6 ? nyser(1) : 0 };
    }
    if (this.inne < 0.6) return ga(s, h, mal.x, mal.z, 0.4);
    if (fort && this.kvar[i ? 0 : 1] > 0) return ledare && v.hundar.every((q) => q.z < d.borjan + 1.5) ? { ...s, z: -1 } : ga(s, h, mal.x, mal.z, 0.4);
    return { ...ga(s, h, mal.x, mal.z, 0.4), formaga: this.kvar[i ? 0 : 1] > 0 ? 0 : nyser(0) };
  }
  runt(): [number, number, number][] {
    return this.d.par.map(({ flaska: [x, z] }) => [x, z, 0.6]);
  }
}
