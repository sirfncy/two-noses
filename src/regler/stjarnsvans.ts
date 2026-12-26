import { INST } from '../installningar';
import { klam, latt, mjuk, snallt, vrid, type H, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

const { rymd: { svans: S }, steg: DT } = INST;
export interface Svansdata {
  id: string;
  /** Lyktan som måste vakna först. */
  lykta?: string;
  stopp: P3[];
  /** Hur högt över den högsta punkten de flyger på varje bit. */
  hojd: number[];
  /** Hör till ett sidospår. */
  extra?: boolean;
  /** Stoppet som svävar, och som sjunker lite när de landar på det. */
  svavar?: number;
}

/** Svansen av stjärnstoff. Var och en tar i en ände, och hoppar de nästan samtidigt bär den båda. */
export class Stjarnsvans {
  /** Numret på stoppet där de står, och åt vilket håll de är på väg. */
  nu = 0;
  hall: 1 | -1 = 1;
  /** Sekunder som var och en har hållit i, eller 0. */
  tag: [number, number] = [0, 0];
  /** Sekunder sedan var och en hoppade. */
  hoppade: [number, number] = [9, 9];
  /** Sekunder som var och en har styrt åt ett annat håll än dit svansen bär. */
  private ifran: [number, number] = [0, 0];
  /** Hur långt de har flugit ihop, från 0 till 1, eller -1 när de står. */
  f = -1;
  klar = false;
  /** Hur långt det svävande stoppet har sjunkit. */
  dopp = 0;
  private doppfart = 0;
  private ensamma = 0;
  /** Hopp där vännen inte hann med. För varje får det gå lite längre mellan deras hopp. */
  missar = 0;
  /** Den som har hoppat och väntar på vännens hopp, eller -1. */
  private forst: H | -1 = -1;
  private fran: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  /** Hur högt över sin plats var och en var när svansen lyfte. Den som är mitt i hoppet fortsätter därifrån. */
  private hoppet: [number, number] = [0, 0];
  constructor(readonly s: Svansdata) {}
  plats(i: H, nr = this.nu): P3 {
    const [x, y, z] = this.s.stopp[nr];
    return [x + (i ? 1 : -1) * S.isar, y - (nr === this.s.svavar ? this.dopp : 0), z];
  }
  get mal(): P3 | undefined {
    return this.s.stopp[this.nu + this.hall];
  }
  /** Är de framme vid det sista stoppet? Åker de tillbaka är de inte det längre. */
  get over() {
    return !this.s.stopp[this.nu + 1];
  }
  /** Så långt får det gå mellan hoppen. */
  get fonster() {
    return snallt([S.ihop, S.vantar], latt(this.missar) ** 2);
  }
  get tid() {
    const a = this.s.stopp[this.nu], b = this.mal!;
    return Math.max(S.minst, Math.hypot(a[0] - b[0], a[2] - b[2]) / S.fart);
  }
  ta(h: HundLage, i: H) {
    this.fran[i] = [h.x, h.y, h.z];
    this.tag[i] = DT;
    this.hoppade[i] = 9;
    this.ifran[i] = 0;
    Object.assign(h, { ombord: this.s.id, vx: 0, vy: 0, vz: 0, fast: '', knuffar: false });
  }
  slapp(h: HundLage, i: H) {
    this.tag[i] = 0;
    Object.assign(h, { ombord: '', vx: 0, vz: 0, vy: 0, paMarken: true });
  }
  styr(v: Varld, h: HundLage, i: H, s: Styrning, hand: Byggare['hand']) {
    const a = this.plats(i), nasta = this.mal, van = i ? 0 : 1;
    if (this.f >= 0) {
      const b = this.plats(i, this.nu + this.hall), topp = this.s.hojd[Math.min(this.nu, this.nu + this.hall)];
      // En lång, låg båge. Den ena ligger en aning efter den andra, så att svansen svänger.
      const q = klam(this.f * 1.05 - (i ? 0.05 : 0), 0, 1), upp = Math.max(a[1], b[1]) + topp, p = Math.sqrt(upp - a[1]), r = Math.sqrt(upp - b[1]), k = q * (p + r) - p, y = upp - k * k + this.hoppet[i] * (1 - mjuk((this.f * this.tid) / 0.4));
      Object.assign(h, { vx: 0, vz: 0, vy: ((y - h.y) / DT) * 0.45, paMarken: false, x: a[0] + (b[0] - a[0]) * q, z: a[2] + (b[2] - a[2]) * q, y });
      h.vinkel += vrid(h.vinkel, Math.atan2(b[0] - a[0], b[2] - a[2])) * Math.min(1, DT * 10);
      return;
    }
    this.tag[i] += DT;
    this.hoppade[i] += DT;
    const kom = mjuk(this.tag[i] / 0.35), [x0, y0, z0] = this.fran[i], q = this.hoppade[i] / S.ensam, upp = q < 1 ? 4 * q * (1 - q) * S.ensamHojd : 0;
    Object.assign(h, { x: x0 + (a[0] - x0) * kom, z: z0 + (a[2] - z0) * kom, y: y0 + (a[1] - y0) * kom + upp + Math.sin(kom * Math.PI) * 0.3, vy: q < 1 ? (1 - 2 * q) * 4 : 0, paMarken: kom >= 1 && q >= 1, vx: 0, vz: 0 });
    if (nasta) h.vinkel += vrid(h.vinkel, Math.atan2(nasta[0] - this.s.stopp[this.nu][0], nasta[2] - this.s.stopp[this.nu][2])) * Math.min(1, DT * 8);
    if (kom < 1) return;
    const at = (p?: P3) => { const dx = p ? p[0] - a[0] : 0, dz = p ? p[2] - a[2] : 0; return (s.x * dx + s.z * dz) / (Math.hypot(dx, dz) || 1); };
    // Går det att åka åt två håll väljer spaken vilket. Den som hoppar först bestämmer.
    const bak = this.s.stopp[this.nu - this.hall], framat = at(nasta), andra = !!bak && at(bak) > Math.max(0.5, framat + 0.3) && this.hoppade[van] > INST.samtidigt;
    // Den som i stället går åt sidan eller tillbaka släpper, som när man går ifrån vad som helst.
    this.ifran[i] = Math.hypot(s.x, s.z) > 0.5 && (framat < 0.2 || andra) ? this.ifran[i] + DT : 0;
    if (andra && q >= 1 && (s.hopp > 0 || this.ifran[i] > S.slapper)) (this.hall = this.hall === 1 ? -1 : 1), (this.ifran[i] = 0);
    // Hoppet: knappen, eller för datorns hund spaken åt det hållet.
    const vill = s.hopp > 0 || (v.auto[i] && !andra && framat > 0.4);
    if (vill && q >= 1) {
      this.hoppade[i] = 0;
      h.antalHopp++;
      if (this.tag[van] > 0.35 && this.hoppade[van] < this.fonster) {
        this.f = this.missar = 0;
        this.forst = -1;
        for (const n of [0, 1] as const) this.hoppet[n] = v.hundar[n].y - this.plats(n)[1];
        hand('rymd:svansen', h.x, h.y + 1, h.z);
      } else {
        // Den som kommer strax för sent hör till samma försök, så att det inte räknas två gånger.
        if (this.tag[van] > 0.35 && this.hoppade[van] > 1) this.forst = i;
        hand('rymd:rycker', h.x, h.y + 0.6, h.z, i);
      }
    } else if (q >= 1 && ((s.formaga > 0 && this.tag[i] > 0.6) || this.ifran[i] > S.slapper)) this.slapp(h, i);
  }
  steg(v: Varld, hand: Byggare['hand'], framme: () => void) {
    this.doppfart += (-this.dopp * 14 - this.doppfart * 2.2) * DT;
    this.dopp += this.doppfart * DT;
    // Hann vännen inte med är det en miss. Släppte någon taget räknas det inte.
    if (this.forst >= 0 && !this.tag.every(Boolean)) this.forst = -1;
    if (this.forst >= 0 && this.hoppade[this.forst as H] >= this.fonster) this.missar++, (this.forst = -1);
    if (this.f < 0) return this.folj(v);
    this.f += DT / this.tid;
    if (this.f < 1) return;
    this.f = -1;
    this.nu += this.hall;
    if (this.nu === this.s.svavar) this.doppfart = 1.7;
    const [x, y, z] = this.s.stopp[this.nu], sist = !this.mal;
    v.hundar.forEach((h, n) => {
      const i = n as H;
      this.fran[i] = this.plats(i);
      this.tag[i] = 0.36;
      this.hoppade[i] = 9;
      [h.x, h.y, h.z] = this.fran[i];
      h.vy = 0;
      if (sist) this.slapp(h, i);
    });
    hand('rymd:landar', x, y, z);
    if (!sist) return framme();
    if (this.hall === 1) this.klar = true;
    this.hall = this.hall === 1 ? -1 : 1;
    framme();
  }
  /** Har de släppt den och gått härifrån flyger den efter dem, så att den alltid finns där de är. */
  private folj(v: Varld) {
    if (this.tag.some(Boolean)) return void (this.ensamma = 0);
    const langt = ([x, y, z]: P3) => Math.max(...v.hundar.map((h) => (h.ombord ? 99 : Math.hypot(h.x - x, h.z - z) + Math.abs(h.y - y) * 3))), har = this.s.stopp.map(langt), n = har.indexOf(Math.min(...har));
    this.ensamma = n !== this.nu && har[n] < 11 && har[this.nu] > 13 ? this.ensamma + DT : 0;
    if (this.ensamma < 0.8) return;
    this.nu = n;
    this.hall = this.s.stopp[n + 1] ? 1 : -1;
    this.ensamma = 0;
  }
}
