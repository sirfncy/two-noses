import { INST } from '../../installningar';
import { klam, type Skuttare } from '../fjallvagar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kraft } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.bonor;

export interface Bonplan {
  /** Hyllorna uppför branten, nerifrån och upp: var de börjar och slutar och hur högt de ligger. */
  hyllor: { z0: number; z1: number; topp: number }[];
  /** Buskarna: vilken hylla de står på, och kapseln var hund öppnar åt den andra. */
  buskar: { hylla: number; liten: [x: number, z: number]; stor: [x: number, z: number] }[];
}

/** Hoppbönorna uppför branten, med lavan efter. Den lilla öppnar kapseln med den storas bönor, och den stora den med den lillas. */
export class Bonorna extends Del {
  /** Sekunder kvar av kraften för den lilla och den stora. */
  readonly kvar = [0, 0];
  /** Vilka kapslar som är öppnade, buske för buske: den lilla öppnar [n][0] och den stora [n][1]. Bönorna går att nå först när båda är det, så att ingen kommer i väg ensam. */
  readonly oppen: [boolean, boolean][];
  /** Sekunder tills det har vuxit ut nya bönor i kapseln. */
  readonly vaxer: [number, number][];
  /** Är båda uppe på toppen? */
  uppe = false;
  /** Lavan stiger efter dem. */
  lava = -1;
  private utan = [0, 0];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Bonplan, private brinner: (h: HundLage, i: H, till: [number, number, number]) => void) {
    super(v, bygg, skutt);
    this.uppe = bygg.lost('bonorna');
    this.oppen = d.buskar.map(() => [this.uppe, this.uppe]);
    this.vaxer = d.buskar.map(() => [0, 0]);
    if (this.uppe) this.lava = this.hogst;
  }
  private get hogst() {
    return this.d.hyllor.at(-1)!.topp - 1.6;
  }
  private n(i: H): 0 | 1 {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  override kraft(i: H): Kraft | null {
    const n = this.n(i);
    return this.kvar[n] > 0 ? { hopp: N.hopp[n] } : null;
  }
  styrka(i: H) {
    const k = this.kvar[this.n(i)];
    return k <= 0 ? 0 : Math.min(3, Math.ceil(k / N.tonar));
  }
  /** Hyllan hunden är på eller över. */
  hylla(h: { z: number; y: number }) {
    return this.d.hyllor.findIndex((q) => h.z < q.z0 + 0.35 && h.z > q.z1 - 0.35 && h.y > q.topp - 0.4 && h.y < q.topp + 3.4);
  }
  private nara(h: HundLage, n: 0 | 1, r: number) {
    return this.d.buskar.findIndex((b) => { const [x, z] = n ? b.stor : b.liten; return Math.abs(h.y - this.d.hyllor[b.hylla].topp) < 1.4 && Math.hypot(h.x - x, h.z - z) < r; });
  }
  private oppna(h: HundLage, i: H) {
    const n = this.n(i), b = this.nara(h, n, 3.6);
    if (b < 0 || this.oppen[b][n]) return;
    this.oppen[b][n] = true;
    const [x, z] = n ? this.d.buskar[b].stor : this.d.buskar[b].liten;
    this.bygg.hand('dino:kapsel', x, h.y + 1, z, i, b);
    this.bygg.framsteg();
  }
  /** Är båda kapslarna på busken öppna? */
  klar(b: number) {
    return this.oppen[b][0] && this.oppen[b][1];
  }
  /** Är vännen redan högre upp utan att ha öppnat kapseln åt hunden? Då kommer den aldrig upp på egen hand. */
  fel(i: H) {
    const q = Math.max(0, this.hylla(this.v.hundar[i])), p = this.hylla(this.v.hundar[i ? 0 : 1]), b = this.d.buskar.findIndex((a) => a.hylla === q);
    return !this.uppe && p > q && b >= 0 && !this.klar(b) && this.kvar[this.n(i)] <= 0;
  }
  override skall(h: HundLage, i: H) {
    this.oppna(h, i);
  }
  override klibb(h: HundLage, i: H) {
    this.oppna(h, i);
  }
  steg() {
    const { v, d } = this, topp = d.hyllor.at(-1)!;
    this.vaxer.forEach((q) => { q[0] = Math.max(0, q[0] - DT); q[1] = Math.max(0, q[1] - DT); });
    v.hundar.forEach((h, k) => {
      const i = k as H, n = this.n(i), b = this.nara(h, n ? 0 : 1, 1.7), forut = this.kvar[n];
      this.kvar[n] = Math.max(0, forut - DT);
      if (forut > 0 && !this.kvar[n]) this.bygg.hand('dino:bonorslut', h.x, h.y, h.z, i);
      // Bönorna ligger i kapseln som vännen har öppnat.
      if (b >= 0 && this.klar(b) && this.vaxer[b][n ? 0 : 1] <= 0 && this.kvar[n] < N.tid - 1 && this.fri(h) && h.paMarken) {
        this.vaxer[b][n ? 0 : 1] = 0.8;
        this.kvar[n] = N.tid;
        this.bygg.hand('dino:bonor', h.x, h.y + 0.5, h.z, i);
        this.bygg.framsteg();
      }
      // Tog hoppen slut på vägen sprutar lavan upp hunden till närmaste buske.
      const q = this.hylla(h), buske = d.buskar.some((a) => a.hylla === q), fast = q > 0 && q < d.hyllor.length - 1 && !buske && h.paMarken && this.kvar[n] <= 0;
      this.utan[i] = fast ? this.utan[i] + DT : 0;
      const skold = h.z < d.hyllor[0].z0 + 1 && h.y < this.lava && this.fri(h) && !this.skutt.nu[i];
      if (this.utan[i] > 0.9 || skold) {
        this.utan[i] = 0;
        // Till den närmaste busken som inte ligger under lavan, eller ända upp.
        const till = this.uppe ? undefined : [...d.buskar].reverse().find((a) => d.hyllor[a.hylla].topp > this.lava && (skold || a.hylla <= Math.max(q, 0) || d.hyllor[0].topp < this.lava)), y = till ? d.hyllor[till.hylla] : topp;
        this.brinner(h, i, [klam(h.x, -4, 4), y.topp, till ? (y.z0 + y.z1) / 2 : y.z0 - 1.6]);
      }
    });
    this.uppe ||= v.hundar.every((h) => h.z < topp.z0 && h.y > topp.topp - 0.3);
    // Den kommer snabbt fram till en bit under den som är längst ner.
    const uppe = v.hundar.map((h) => (h.z < d.hyllor[0].z0 + 0.3 && !h.bubbla ? h.y : -9)), mal = klam(Math.min(...uppe) - N.lava, -1, this.hogst);
    if (mal > this.lava) this.lava = Math.min(mal, this.lava + N.stiger * DT);
    // Så fort någon har kommit en bit upp stiger den hela tiden, ända tills den bubblar precis under tassarna på den som är längst ner. Upp till den når den aldrig, för då skulle den som bara väntar komma upp på köpet.
    const pa = v.hundar.map((h) => this.hylla(h)), tak = d.hyllor[Math.max(0, Math.min(...pa))].topp - 0.25;
    if (!this.uppe && Math.max(...pa) > 0 && this.lava < tak) this.lava = Math.min(tak, this.lava + N.jamnt * DT);
  }
  override losta() {
    return this.uppe ? ['bonorna'] : [];
  }
  override runt(): [number, number, number][] {
    return this.d.buskar.flatMap((b): [number, number, number][] => [[...b.liten, 0.4], [...b.stor, 0.4]]);
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], n = this.n(i), { hyllor, buskar } = this.d, q = this.hylla(h);
    if (h.z > hyllor[0].z0 + 0.2 || h.bubbla || this.uppe) return null;
    if (q === hyllor.length - 1) return null;
    const b = buskar.findIndex((a) => a.hylla === q);
    if (this.kvar[n] > (b >= 0 ? 3 : 0.3) || !h.paMarken) {
      // Uppåt: ett hopp intill varje kant.
      const nasta = hyllor[Math.max(q, 0) + 1], kant = nasta.z0;
      return { ...s, x: klam((n ? 1.6 : -1.6) - h.x, -1, 1) * 0.6, z: -1, hopp: +(h.paMarken && h.z < kant + 1.9), hallerHopp: true };
    }
    if (b < 0) return s;
    const [ox, oz] = n ? buskar[b].stor : buskar[b].liten, [bx, bz] = n ? buskar[b].liten : buskar[b].stor;
    // Först öppnar den åt vännen, sedan äter den sina egna.
    if (this.oppen[b][n]) return ga(s, h, bx, bz + 0.9, 0.3);
    const d = Math.hypot(h.x - ox, h.z - oz);
    return d > 2 ? ga(s, h, ox, oz + 1.2, 0.4) : { ...s, formaga: +(this.v.stegNr % 40 === 0) };
  }
}
