import { INST } from '../../installningar';
import { klam, vand, type Skuttare } from '../fjallvagar';
import { ga, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.flock;

/** En stig tvärs över banan där små dinosaurier rusar förbi: var mitten är, halva bredden och åt vilket håll de springer. */
export interface Flockstig { z: number; halv: number; hall: 1 | -1 }
export interface Flockplan {
  y: number;
  stigar: Flockstig[];
}

/** Så långt utanför mitten springer de fram ur grönskan och försvinner igen. */
export const UTE = 21;
/** Så många får plats på en stig. De som väntar utanför bilden står på `BORTA`. */
export const ANTAL = 21, BORTA = -9;
/** Hur långt från stigens mitt var och en springer. */
export const spar = (i: number, halv: number) => (((i * 0.618) % 1) * 2 - 1) * (halv - 0.42);

class Stig {
  /** Hur långt var och en har sprungit, från kanten där de kommer in, och hur fort. */
  readonly u: number[];
  readonly v: number[];
  /** Sekunder som de står stilla och lyssnar. */
  fryst = 0;
  constructor(readonly d: Flockstig, readonly nr: number, tom: boolean) {
    this.u = Array.from({ length: ANTAL }, (_, i) => { const u = UTE * 2 - i * N.glest; return u >= 0 && !tom ? u : BORTA; });
    this.v = this.u.map(() => N.fart[nr]);
  }
  x(i: number) {
    return this.d.hall * (this.u[i] - UTE);
  }
  /** `stopp` är var den stora står i vägen, eller null. Är vägen `slut` kommer det inga fler. */
  steg(stopp: number | null, slut: boolean) {
    this.fryst = Math.max(0, this.fryst - DT);
    const fart = N.fart[this.nr], ordning = [...this.u.keys()].filter((i) => this.u[i] > BORTA).sort((a, b) => this.u[b] - this.u[a]);
    let fore = Infinity;
    for (const i of ordning) {
      const u = this.u[i], grans = Math.min(stopp !== null && u <= stopp - N.nos + 0.4 ? stopp - N.nos : Infinity, fore - N.trangs), mal = this.fryst > 0 ? 0 : fart;
      this.v[i] += klam(mal - this.v[i], -40 * DT, 22 * DT);
      const ny = Math.max(u, Math.min(u + this.v[i] * DT, grans));
      if (ny - u < this.v[i] * DT - 1e-6) this.v[i] = (ny - u) / DT;
      this.u[i] = fore = ny;
      if (ny > UTE * 2) this.u[i] = BORTA;
    }
    // Nästa springer in så fort det är plats, så att strömmen aldrig får någon lucka.
    const sist = Math.min(...ordning.map((i) => this.u[i]).filter((u) => u > BORTA)), ledig = this.u.findIndex((u) => u <= BORTA);
    if (!slut && this.fryst <= 0 && ledig >= 0 && !(sist < N.glest)) (this.u[ledig] = 0), (this.v[ledig] = fart);
  }
  /** Rusar någon förbi just här? */
  traffar(x: number) {
    return this.fryst <= 0 && this.u.some((u, i) => u > BORTA && this.v[i] > 1.5 && Math.abs(this.x(i) - x) < N.bred);
  }
}

/**
 * En flock rusar tvärs över vägen i fyra strömmar. Den stora ställer sig i vägen och håller emot, så att de trängs framför honom.
 * Först när de står still hör de den lilla. Då stannar alla och lyssnar, och hundarna springer över tillsammans.
 * De två sista strömmarna ligger tätt ihop och går åt var sitt håll. Där måste de ta den andra medan den första fortfarande lyssnar.
 */
export class Flocken extends Del {
  readonly stigar: Stig[];
  /** Den stora står i vägen: på vilken stig, var och hur länge. */
  damm: { n: number; x: number; t: number } | null = null;
  readonly lugnet = new Lugnet();
  klar = false;
  /** Så många stigar har var och en kommit förbi. */
  readonly forbi: [number, number] = [0, 0];
  private vila = 0;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Flockplan) {
    super(v, bygg, skutt);
    this.klar = bygg.lost('skallran');
    this.stigar = d.stigar.map((q, n) => new Stig(q, n, this.klar));
  }
  /** Sekunder som den stora orkar hålla emot. */
  get haller() {
    return N.haller[this.damm?.n ?? 0] * this.lugnet.tid * this.lugnet.marginal;
  }
  /** Stigen som ska över nu: den första som någon har kvar. */
  get nu() {
    return Math.min(...this.forbi);
  }
  /** Strömmen som de ska få stopp på just nu. Ligger nästa alldeles intill är det den, så fort den första har stannat. */
  get tur() {
    const n = this.nu, q = this.d.stigar[n], nasta = this.d.stigar[n + 1];
    return nasta && this.stigar[n].fryst > 0 && this.stigar[n + 1].fryst <= 0 && q.z - q.halv - nasta.z - nasta.halv < 1 ? n + 1 : n;
  }
  private pa(h: HundLage, extra = 0) {
    return this.d.stigar.findIndex((q) => Math.abs(h.z - q.z) < q.halv + extra);
  }
  /** Platsen bredvid en ström, åt hållet `sida`. Ligger nästa ström där är det på andra sidan den. */
  private bredvid(n: number, sida: number, ut: number): number {
    const q = this.d.stigar[n], z = q.z + sida * (q.halv + ut), i = this.d.stigar.findIndex((p, k) => k !== n && Math.abs(z - p.z) < p.halv + 0.2 && this.stigar[k].fryst <= 0);
    return i < 0 ? z : this.bredvid(i, sida, ut);
  }
  /** Stigen som den stora kan kliva ut i härifrån: helst den som ska över nu, annars den närmaste. */
  private vid(h: HundLage) {
    const bort = this.d.stigar.map((q, n) => (this.stigar[n].fryst > 0 ? 9 : Math.abs(h.z - q.z) - q.halv)), nara = bort.map((b, n) => (n === this.tur ? b - 9 : b));
    return nara.reduce((m, b, n) => (bort[n] < N.kliver && (m < 0 || b < nara[m]) ? n : m), -1);
  }
  /** Håller den stora knappen nere vid en stig kliver han ut mitt i den och stannar där. Släpper han hoppar han tillbaka. */
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (!this.ar(i, 'stor') || !this.fri(h) || this.klar) return false;
    const { damm } = this;
    if (!damm) {
      const n = this.vid(h);
      if (n < 0 || !s.hallerFormaga || !h.paMarken || this.vila > 0 || this.stigar[n].fryst > 0 || Math.abs(h.y - this.d.y) > 0.4) return false;
      this.damm = { n, x: h.x, t: 0 };
      this.bygg.hand('dino:haller', h.x, h.y, this.d.stigar[n].z, i, n);
      return false;
    }
    const q = this.d.stigar[damm.n], st = this.stigar[damm.n];
    if (st.fryst > 0) return (this.damm = null), false;
    // Har han väl tagit spjärn står han kvar en liten stund, även om det bara var ett kort tryck.
    if (!s.hallerFormaga && damm.t > N.minst) {
      this.damm = null;
      this.vila = 0.45;
      this.skutt.ivag(h, i, [h.x, this.d.y, this.bredvid(damm.n, this.forbi[i] > damm.n ? -1 : 1, 0.8)], 0.38, 0.7);
      return true;
    }
    const dz = klam(q.z - h.z, -N.stiger * DT, N.stiger * DT);
    // De puttar på, så att han sakta hasar med.
    const dx = damm.t > 0.4 ? q.hall * N.hasar[damm.n] * DT : 0;
    damm.x = klam(damm.x + dx, -11.5, 11.5);
    Object.assign(h, { vx: dx / DT, vy: 0, vz: dz / DT, x: damm.x, y: this.d.y, z: h.z + dz, paMarken: true, fast: '' });
    vand(h, (-q.hall * Math.PI) / 2, 12);
    return true;
  }
  /** Bara de som har stannat hör något. De som springer hör bara sina egna fötter. */
  override skall(h: HundLage, i: H) {
    const { damm } = this;
    if (!damm || damm.t < 0.35 || Math.hypot(h.x - damm.x, h.z - this.d.stigar[damm.n].z) > N.hor) return;
    this.stigar[damm.n].fryst = N.fryser[damm.n] * this.lugnet.tid * this.lugnet.marginal;
    this.bygg.hand('dino:flockhor', damm.x - this.d.stigar[damm.n].hall * 1.6, this.d.y + 0.6, this.d.stigar[damm.n].z, i, damm.n);
    this.damm = null;
    this.vila = 0.2;
    this.bygg.framsteg();
  }
  private slungas(h: HundLage, i: H, n: number, varv: number) {
    const q = this.d.stigar[n], sida = this.forbi[i] > n ? -1 : 1;
    this.skutt.ivag(h, i, [klam(h.x + q.hall * 1.6, -11, 11), this.d.y, this.bredvid(n, sida, 1)], 0.6, 1.3, varv);
    this.bygg.hand('dino:valts', h.x, h.y + 0.4, h.z, i, n);
    this.lugnet.miss();
  }
  steg() {
    const { d, v } = this;
    this.vila = Math.max(0, this.vila - DT);
    if (!v.hundar.some((h) => h.z < d.stigar[0].z + 34 && h.z > d.stigar.at(-1)!.z - 26)) return;
    // Är alla över, eller har en bubbla tagit honom, håller han inte emot längre. Annars kastas han undan långt senare, var han än är då.
    if (this.damm && (this.klar || !this.fri(v.hundar[this.stor]))) this.damm = null;
    if (this.damm) {
      this.damm.t += DT;
      // Till sist orkar han inte emot.
      if (this.damm.t > this.haller) { const { n } = this.damm, i = this.stor; (this.damm = null), (this.vila = 0.5); this.slungas(v.hundar[i], i, n, 0); }
    }
    // Hann de inte över medan flocken lyssnade räknas det också som en miss, så att nästa gång blir längre.
    const lyssnade = this.stigar.map((q) => q.fryst > 0);
    this.stigar.forEach((q, n) => q.steg(this.damm?.n === n ? UTE + q.d.hall * this.damm.x : null, this.klar));
    if (!this.klar && this.stigar.some((q, n) => lyssnade[n] && q.fryst <= 0 && this.nu <= n)) this.lugnet.miss();
    v.hundar.forEach((h, k) => {
      const i = k as H;
      if (this.skutt.nu[i]) return;
      const n = this.pa(h, -0.2);
      if (n < 0) { if (this.pa(h) < 0) { const f = d.stigar.filter((q) => h.z < q.z).length; if (f > this.forbi[i] && !this.klar) this.lugnet.traff(), this.bygg.framsteg(); this.forbi[i] = f; } return; }
      if (!this.fri(h) || h.y > d.y + 2.6 || (this.damm?.n === n && i === this.stor) || !this.stigar[n].traffar(h.x)) return;
      this.slungas(h, i, n, 1);
    });
    if (!this.klar && this.forbi.every((f) => f >= d.stigar.length) && v.hundar.every((h) => h.paMarken)) (this.klar = true), this.bygg.hand('dino:over', 0, d.y, d.stigar.at(-1)!.z - 3);
  }
  /** Dit ska den här hunden nu: den stora till kanten av stigen, och den lilla snett bakom honom, där det är fritt. */
  dit(i: H) {
    const n = Math.min(this.tur, this.d.stigar.length - 1), q = this.d.stigar[n], sida = this.forbi[i] <= n ? 1 : -1;
    return { x: this.ar(i, 'stor') ? 0 : (this.damm?.x ?? 0) + q.hall * 1.7, z: this.bredvid(n, sida, 0.9), nara: 0.5 };
  }
  /** Den stora har kommit förbi de två sista strömmarna utan sin vän. Därifrån når han bara den ena, så en bubbla hämtar honom. */
  fel(i: H) {
    return !this.klar && this.ar(i, 'stor') && this.forbi[i] >= this.d.stigar.length && this.nu < this.d.stigar.length - 1;
  }
  override losta() {
    return this.klar ? ['skallran'] : [];
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], m = this.tur, q = this.d.stigar[m];
    if (this.klar || !q || h.bubbla || Math.abs(h.y - this.d.y) > 2.2 || h.z > this.d.stigar[0].z + 6) return null;
    const st = this.stigar[m], fore = this.forbi[i] <= m, damm = this.damm?.n === m ? this.damm : null, sida = fore ? 1 : -1;
    if (st.fryst > 0 && fore) {
      const kvar = (h.z - (q.z - q.halv - 0.5)) / 5.6;
      if (kvar < st.fryst || Math.abs(h.z - q.z) < q.halv) return { ...s, z: -1, x: 0 };
    }
    if (st.fryst > 0) return s;
    if (this.ar(i, 'stor')) {
      // Kommer det inget skall hoppar han undan i tid, vilar lite och försöker igen.
      if (damm) return { ...s, hallerFormaga: damm.t < this.haller - 0.35 };
      const redo = ledare || Math.abs(van.z - q.z) < 6;
      const dit = this.bredvid(m, sida, 0.8);
      // Står han nära nog tar han spjärn direkt, även om han inte är mitt på.
      if (Math.abs(h.x) > 3 || (h.y > this.d.y + 0.3 && !this.skutt.nu[i]) || Math.abs(h.z - q.z) > q.halv + N.kliver - 0.2) return ga(s, h, 0, dit, 0.3);
      return { ...s, hallerFormaga: redo };
    }
    const x = (damm?.x ?? 0) + q.hall * 1.7, z = this.bredvid(m, sida, 0.9);
    if (Math.hypot(h.x - x, h.z - z) > 0.5) return ga(s, h, x, z, 0.35);
    return { ...s, formaga: +(!!damm && damm.t > (ledare ? 0.5 : 0.7) && this.v.stegNr % 15 === 0) };
  }
}
