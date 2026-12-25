import { INST } from '../../installningar';
import { klam, vand, type P3, type Skuttare } from '../fjallvagar';
import { ga, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.skallra;

/** Den stora på långhalsens huvud, som sjunker under henne. Den lilla springer på stocken bredvid och skäller i frukterna, och varje rätt skall lockar huvudet vidare och får upp det. */
export interface Skallerplan {
  /** Där huvudet väntar: först vid klippan och sedan mitt för varje frukt. y är där det vilar. */
  platser: P3[];
  frukter: P3[];
  /** Stocken som den lilla springer på: x och höjd. */
  stock: [x: number, y: number];
  /** Där den stora landar, och hur högt huvudet måste vara för att hon ska nå. */
  av: P3;
  nar: number;
}

export class Skallran extends Del {
  /** Vilken plats huvudet är på väg till, och var det är. */
  nr = 0;
  x: number;
  y: number;
  z: number;
  /** Höjden huvudet är på väg till. Ett skall lyfter det mjukt, inte i ett ryck. */
  private dit: number;
  readonly takt = 1.5;
  /** Ringen runt nästa frukt krymper en gång i takten. 0 är precis när den sluter tätt. */
  fas = 0;
  pa: H | null = null;
  /** Hur länge sedan varje frukt skallrade, och hur bra det var. */
  readonly skallrade: number[];
  bra = 0;
  /** Rätta skall i frukten som är på tur. De sista två vill ha två var. */
  traffar = 0;
  readonly lugnet = new Lugnet();
  /** Skall i otakt på sistone. Varje sådant gör nästa lite lättare, så att den som alltid är sen också kommer fram. */
  private snett = 0;
  private doppad = 9;
  klar = false;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Skallerplan) {
    super(v, bygg, skutt);
    this.klar = bygg.lost('skallran');
    if (this.klar) this.nr = d.platser.length - 1;
    [this.x, this.y, this.z] = d.platser[this.nr];
    this.dit = this.y;
    this.skallrade = d.frukter.map(() => 9);
  }
  /** Frukten som ska skallra nu. Den sista går att skälla i flera gånger. */
  get frukt() {
    return Math.min(this.nr, this.d.frukter.length - 1);
  }
  /** Så nära rätt ögonblick är det, i sekunder. */
  get ifran() {
    return Math.min(this.fas, this.takt - this.fas);
  }
  get sist() {
    return this.nr >= this.d.platser.length - 1;
  }
  override handling(h: HundLage, i: H) {
    return this.fri(h) && !this.klar && this.nr === 0 && this.pa === null && h.paMarken && this.ar(i, 'stor') && Math.abs(h.y - this.y) < 1.4 && Math.hypot(h.x - this.x, h.z - this.z) < 3 ? 'skallran' : null;
  }
  override gor(h: HundLage, i: H) {
    this.pa = i;
    this.skutt.ivag(h, i, [this.x, this.y, this.z], 0.35, 0.7, 0, () => { h.ombord = 'hals'; this.bygg.hand('dino:pahuvudet', h.x, h.y, h.z, i); });
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (this.pa !== i) return false;
    if (h.ombord !== 'hals') return this.skutt.nu[i] ? false : ((this.pa = null), false);
    this.bygg.knapp(i, s);
    Object.assign(h, { vx: 0, vy: 0, vz: (this.z - h.z) / DT, x: this.x, y: this.y, z: this.z, paMarken: false, fast: '' });
    vand(h, Math.PI, 6);
    if (s.hopp <= 0) return true;
    h.antalHopp++;
    const start = this.nr === 0;
    if (!start && !(this.sist && this.y > this.d.nar && Math.abs(this.z - this.d.platser[this.nr][2]) < 1.2)) return this.bygg.hand('dino:skutt', h.x, h.y, h.z, i), true;
    this.pa = null;
    h.ombord = '';
    const [x, y, z] = this.d.platser[0];
    this.skutt.ivag(h, i, start ? [x, y + 0.1, z + 2.6] : this.d.av, 0.5, 1);
    if (!start) (this.klar = true), this.lugnet.traff(), this.bygg.hand('dino:over', h.x, h.y, h.z, i), this.bygg.framsteg();
    return true;
  }
  override skall(h: HundLage, i: H) {
    const n = this.frukt, [x, y, z] = this.d.frukter[n];
    if (h.ombord || this.klar || Math.hypot(h.x - x, h.z - z) > 3.6) return;
    this.skallrade[n] = 0;
    const ratt = this.ifran < 0.26 * this.lugnet.marginal + 0.1 * this.snett;
    this.bra = ratt ? 1 : 0;
    this.bygg.hand(ratt ? 'dino:skallra' : 'dino:skramlar', x, y, z, i, n);
    if (this.pa === null || this.v.hundar[this.pa].ombord !== 'hals') return;
    if (!ratt) this.lugnet.miss();
    this.dit = Math.min(N.hogst + 1.9, this.dit + (ratt ? N.lyft : N.lyft * 0.25));
    this.snett = klam(this.snett + (ratt ? -0.5 : 1), 0, 3);
    if (ratt && ++this.traffar >= (n < 2 ? 1 : 2) && !this.sist) (this.traffar = 0), this.nr++, this.bygg.framsteg();
  }
  steg() {
    this.fas = (this.fas + DT) % this.takt;
    this.doppad += DT;
    for (let k = 0; k < this.skallrade.length; k++) this.skallrade[k] += DT;
    const [x, y, z] = this.d.platser[this.nr], ombord = this.pa !== null && this.v.hundar[this.pa].ombord === 'hals';
    const k = Math.min(1, (DT * 3) / N.dit);
    this.x += (x - this.x) * k;
    this.z += klam((z - this.z) * k, -7 * DT, 7 * DT);
    const { stock: S, platser: P } = this.d, stor = this.v.hundar[this.stor];
    // Har den stora hamnat på klippan igen, till exempel i en bubbla till vännen, kommer huvudet tillbaka och hämtar henne. Annars vore det ingen väg över.
    if (this.klar && this.pa === null && stor.paMarken && stor.z > P[0][2] + 0.8 && stor.y > S[1] - 0.5 && stor.z < P[0][2] + 17) (this.klar = false), (this.nr = this.traffar = 0);
    if (this.klar || !ombord) {
      if (!this.klar && this.pa === null && this.nr) this.nr = 0;
      this.dit = this.y += (y - this.y) * (this.klar ? k : Math.min(1, 3 * DT));
      return;
    }
    this.y += klam(this.dit - this.y, -9 * DT, 9 * DT);
    if (!this.nr) return;
    this.dit -= (N.sjunker[Math.min(this.nr - 1, N.sjunker.length - 1)] * 1.7 * DT) / this.lugnet.tid;
    if (this.dit > N.lagst || this.doppad < 1) return;
    // Hon doppas. Huvudet far upp igen och backar till frukten innan.
    this.doppad = 0;
    this.lugnet.miss();
    this.bygg.hand('plums', this.x, -0.6, this.z, this.pa!);
    this.dit = N.hogst + 0.6;
    this.traffar = 0;
    this.nr = Math.max(1, this.nr - 1);
  }
  override losta() {
    return this.klar ? ['skallran'] : [];
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], stor = this.v.hundar[this.stor];
    if (this.klar) return null;
    if (this.ar(i, 'stor') && !h.ombord) {
      // Har spelaren redan sprungit ut på stocken går den stora upp på huvudet direkt, hur långt bort vännen än är.
      const [x, y, z] = this.d.platser[0], van = this.v.hundar[i ? 0 : 1];
      if (ledare || this.nr || h.y < y - 1 || h.z < z || van.z > z || van.y < this.d.av[1] - 0.5) return null;
      return Math.hypot(h.x - x, h.z - z - 2.2) > 0.5 ? ga(s, h, x, z + 2.2, 0.3) : { ...s, formaga: +(this.v.stegNr % 20 === 0) };
    }
    if (this.ar(i, 'stor')) return this.pa !== i ? null : { ...s, z: this.sist ? -1 : 0, hopp: +(this.sist && this.y > this.d.nar + 0.1 && Math.abs(this.z - this.d.platser[this.nr][2]) < 0.8) };
    if (stor.ombord !== 'hals' || this.pa === null) return null;
    const n = this.frukt, [sx, sy] = this.d.stock, z = this.d.frukter[n][2];
    if (h.y < sy - 1.2) return null;
    if (Math.abs(h.x - sx) > 0.25 && h.z > this.d.platser[0][2]) return ga(s, h, sx, this.d.platser[0][2] + 1.8, 0.2);
    if (Math.abs(h.x - sx) > 0.25 && h.z < this.d.av[2] + 1.8) return ga(s, h, sx, this.d.av[2], 0.2);
    if (Math.hypot(h.x - sx, h.z - z) > 0.5) return ga(s, h, sx, z, 0.3);
    // Precis när ringen sluter tätt. Datorn som medspelare är lite tidig, precis som en vän.
    return { ...s, formaga: +(this.ifran < (ledare ? 0.05 : 0.12) && (!this.nr || this.y < N.hogst + 1.2) && this.skallrade[n] > 0.7) };
  }
}
