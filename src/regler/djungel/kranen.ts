import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.kran;

/** Grenen med löv ligger över en klyka som en lång hävstång. Den stora går med den korta änden, och långhalsen följer löven. Alla vinklar räknas från klykan. */
export interface Kranplan {
  klyka: [x: number, z: number];
  /** Så långt från klykan den stora går, löven hänger och huvudet är. */
  arm: number;
  lov: number;
  hals: number;
  /** Vinkeln till löven när huvudet är över sidohyllan, nere vid stranden och uppe vid klippan. */
  vinklar: [sida: number, strand: number, klippa: number];
  /** Så högt är det man kliver av på. */
  topp: number;
  strand: number;
  /** Platsen uppe på klippan där man landar, och den på sidohyllan. */
  av: P3;
  sida: P3;
  /** Melonen hänger i en gren över vattnet. När den faller blir halvorna och bladet en väg. */
  melon: P3;
  halvor: [x: number, z: number, r: number][];
}

/** Den levande lyftkranen: den lilla står på huvudet, och den stora drar runt grenen med löv. */
export class Kranen extends Del {
  /** Grenens vinkel, och huvudets, som följer efter. */
  vinkel: number;
  huvud: number;
  /** Håller den stora i den? */
  haller = false;
  private slappt = 9;
  private fart = 0;
  /** Skall som melonen har fått, och hur långt den har fallit: 0 hänger, 1 ligger i vattnet. */
  skallen = 0;
  fall = 0;
  gungar = 9;
  readonly halvor: Kroppen[];
  /** Den som står på huvudet. */
  pa: H | null = null;
  vantar = 0;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Kranplan) {
    super(v, bygg, skutt);
    this.vinkel = this.huvud = d.vinklar[1];
    if (bygg.lost('melonen')) (this.skallen = N.skall), (this.fall = 1);
    this.halvor = d.halvor.map(([x, z, r]) => bygg.rund(x, 0.3, z, r, 0.9, this.fall >= 1));
    bygg.rund(d.klyka[0], 1.1, d.klyka[1], 0.45, 1.2, true);
  }
  get framme() {
    return this.fall >= 1;
  }
  /** Så långt upp är huvudet: 0 vid stranden, 1 uppe vid klippan eller sidohyllan. */
  get upp() {
    const [a, b, c] = this.d.vinklar, u = this.huvud;
    return klam(u > b ? (u - b) / (c - b) : (b - u) / (b - a), 0, 1);
  }
  punkt(vinkel: number, r: number): [number, number] {
    return [this.d.klyka[0] + Math.sin(vinkel) * r, this.d.klyka[1] + Math.cos(vinkel) * r];
  }
  /** Hjässan, där den lilla står. */
  get hjassa(): P3 {
    const [x, z] = this.punkt(this.huvud, this.d.hals);
    return [x, this.d.strand + (this.d.topp - 0.1 - this.d.strand) * mjuk(this.upp), z];
  }
  /** Den korta änden, som den stora håller i. */
  get ande(): [number, number] {
    return this.punkt(this.vinkel + Math.PI, this.d.arm);
  }
  override grepp() {
    const [x, z] = this.ande;
    return this.framme ? [] : [{ id: 'grenen', x, z, r: -4 }];
  }
  override handling(h: HundLage, i: H) {
    const [x, , z] = this.hjassa;
    return this.fri(h) && this.ar(i, 'liten') && this.pa === null && h.paMarken && Math.abs(h.y - this.hjassa[1]) < 1.2 && Math.hypot(h.x - x, h.z - z) < 2.2 && (this.upp < 0.1 || this.upp > 0.9) ? 'kranen' : null;
  }
  override gor(h: HundLage, i: H) {
    this.pa = i;
    this.skutt.ivag(h, i, this.hjassa, 0.35, 0.7, 0, () => { h.ombord = 'hals'; this.bygg.hand('dino:pahuvudet', h.x, h.y, h.z, i); });
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (this.pa === i && h.ombord === 'hals') return this.uppe(h, i, s);
    if (this.pa === i && !this.skutt.nu[i]) this.pa = null;
    if (this.ar(i, 'liten')) return false;
    const [x, z] = this.ande;
    if (!s.hallerFormaga || this.framme || !this.fri(h) || h.y > 0.5 || Math.hypot(h.x - x, h.z - z) > (this.haller ? 1.6 : 1.4) || (!this.haller && !h.paMarken)) return (this.haller = false);
    this.bygg.knapp(i, s);
    if (!this.haller) this.bygg.hand('dino:tar', x, 0.8, z, i);
    this.haller = true;
    this.slappt = 0;
    // Tangentens riktning när vinkeln växer: löven far framåt och den stora går bakåt runt klykan.
    const a = this.vinkel + Math.PI, ex = Math.cos(a), ez = -Math.sin(a), drag = Math.hypot(s.x, s.z) > 0.2 ? klam((s.x * ex + s.z * ez) * 1.7, -1, 1) : 0;
    this.fart += ((drag * N.fart) / this.d.arm * 0.5 - this.fart) * Math.min(1, 6 * DT);
    const fore = this.vinkel;
    this.vinkel = klam(this.vinkel + this.fart * DT, this.d.vinklar[0], this.d.vinklar[2]);
    if (this.vinkel === fore) this.fart = 0;
    const [nx, nz] = this.ande, k = Math.min(1, 12 * DT), hx = h.x + (nx - h.x) * k, hz = h.z + (nz - h.z) * k;
    Object.assign(h, { vx: (hx - h.x) / DT, vy: 0, vz: (hz - h.z) / DT, x: hx, z: hz, paMarken: true, fast: 'grenen' });
    const at = Math.abs(this.fart) > 0.03 ? Math.sign(this.fart) : 1;
    vand(h, Math.atan2(ex * at + Math.sin(a) * 0.4, ez * at + Math.cos(a) * 0.4), 8);
    return true;
  }
  private uppe(h: HundLage, i: H, s: Styrning) {
    this.bygg.knapp(i, s);
    const [x, y, z] = this.hjassa;
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '' });
    vand(h, this.huvud < this.d.vinklar[1] - 0.1 ? Math.PI / 2 : Math.PI, 5);
    // Den som står där uppe pekar dit den vill, och då drar datorns hund åt det hållet.
    if (s.x > 0.6 && !this.v.ben.has(0)) this.vill = 'sida';
    else if (s.z < -0.6) this.vill = 'klippa';
    if (s.hopp <= 0) return true;
    // Av bara där det finns något att landa på. Annars skuttar den på stället.
    const [a, b, c] = this.d.vinklar, till: P3 | null = Math.abs(this.huvud - c) < 0.12 ? this.d.av : Math.abs(this.huvud - a) < 0.12 ? this.d.sida : Math.abs(this.huvud - b) < 0.2 ? [x - 2.2, 0, z + 1.4] : null;
    h.antalHopp++;
    if (!till) return this.bygg.hand('dino:skutt', x, y, z, i), true;
    this.pa = null;
    h.ombord = '';
    this.skutt.ivag(h, i, till, 0.42, 0.8);
    return true;
  }
  /** Den som står uppe på klippan skäller loss melonen. */
  override skall(h: HundLage, i: H) {
    const [x, , z] = this.d.melon;
    if (this.skallen >= N.skall || h.y < this.d.topp - 1 || h.ombord || Math.hypot(h.x - x, h.z - z) > INST.forma.radie) return;
    this.skallen++;
    this.gungar = 0;
    this.bygg.hand('dino:melon', x, this.d.melon[1], z, i, this.skallen);
    this.bygg.framsteg();
  }
  steg() {
    this.slappt += DT;
    this.gungar += DT;
    // Släpper den stora glider grenen hem igen, men först när den lilla har hunnit kliva av.
    if (!this.haller && this.slappt > N.vantar && !this.framme) this.vinkel += klam(this.d.vinklar[1] - this.vinkel, -0.5 * DT, 0.5 * DT);
    if (this.framme) this.vinkel += klam(this.d.vinklar[2] - this.vinkel, -0.4 * DT, 0.4 * DT);
    // Den som är på väg upp landar där huvudet är då, inte där det var när den hoppade.
    const upp = this.pa !== null && this.skutt.nu[this.pa];
    if (upp) upp.till = this.hjassa;
    const mal = (this.vinkel - this.huvud) * N.foljer, mest = N.fart / this.d.hals;
    this.huvud += klam(mal, -mest, mest) * DT;
    if (this.skallen >= N.skall && this.fall < 1) {
      this.fall = Math.min(1, this.fall + DT / N.faller);
      if (this.fall >= 1) {
        this.halvor.forEach(({ form }) => form.setEnabled(true));
        this.bygg.hand('dino:klyvs', this.d.melon[0], 0.4, this.d.halvor[1][1]);
        this.bygg.framsteg();
      }
    }
  }
  override losta() {
    return this.framme ? ['melonen'] : [];
  }
  override runt(): [number, number, number][] {
    return [[...this.d.klyka, 0.45]];
  }
  /** Vill de till sidohyllan först, där det stora benet ligger? */
  vill: 'klippa' | 'sida' = 'klippa';
  override kompis(i: H, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    const { d } = this, h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], [vs, , vk] = d.vinklar;
    if (this.framme || h.z < d.klyka[1] - 12 && h.y < d.topp - 1 && !h.ombord) return null;
    if (ledare) this.vill = tarExtra && !this.v.ben.has(0) ? 'sida' : 'klippa';
    if (this.ar(i, 'liten')) {
      if (h.ombord === 'hals') {
        if (!ledare) return { ...s, hopp: +(Math.abs(this.huvud - this.vinkel) < 0.03 && (Math.abs(this.huvud - vk) < 0.06 || (Math.abs(this.huvud - vs) < 0.06 && !this.v.ben.has(0)))) };
        // Den som leder håller spaken dit den vill, precis som en spelare gör.
        const sida = this.vill === 'sida';
        return { ...s, x: +sida, z: sida ? 0 : -1, hopp: +(Math.abs(this.huvud - (sida ? vs : vk)) < 0.06) };
      }
      // På sidohyllan: ta benet och hoppa ner igen.
      if (h.y > 2 && h.x > d.sida[0] - 2.5 && h.z > d.klyka[1]) return this.v.ben.has(0) ? { ...s, x: -1 } : ga(s, h, d.sida[0] + 0.2, d.sida[2] + 1.2, 0.2);
      return null;
    }
    // Den stora: till grenen när vännen är på väg upp, och sedan åt det håll som vännen ska.
    if (van.z < d.klyka[1] - 12 && van.y > d.topp - 0.6 && !van.ombord) return null;
    // Väntar kvar så länge vännen är på sidohyllan, och släpper hem huvudet när den har hoppat ner.
    if (this.pa === null && (this.upp < 0.1 || van.y < 2)) return null;
    const [x, z] = this.ande, a = this.vinkel + Math.PI;
    if (!this.haller && Math.hypot(h.x - x, h.z - z) > 1.1) return ga(s, h, x, z, 0.3);
    // Hämtar vännen på sidohyllan genom att vara kvar där, och far sedan vidare.
    const till = van.ombord === 'hals' || this.pa !== null ? (this.vill === 'sida' && !this.v.ben.has(0) ? vs : vk) : this.vinkel, dv = till - this.vinkel, k = klam(dv * 8, -1, 1);
    return { ...s, hallerFormaga: true, x: Math.cos(a) * k, z: -Math.sin(a) * k };
  }
}
