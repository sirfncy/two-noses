import { INST } from '../installningar';
import { klam, vand, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.snorulle;
/**
 * En vall av hårdpackad snö tvärs över platån, för tjock för att putta och för hög för att hoppa över.
 * Den stora rullar ihop sig på krönet, den lilla puttar henne över kanten, och på väg ner växer hon till en jättesnöboll som går rakt igenom.
 */
export interface Snorullplats {
  id: string;
  /** Krönet där den stora rullar ihop sig. */
  topp: [x: number, y: number, z: number];
  /** Hur långt åt sidorna den kan styra. */
  sidor: [number, number];
  /** Lösa snöhögar i backen. Varje hög hon rullar igenom gör bollen större. */
  hogar: [x: number, z: number][];
  /** Vallen: framsidan och baksidan, från vänster till höger, och hur hög den är. */
  vall: { fram: number; bak: number; x: [number, number]; y: number; h: number };
  /** Där hon stannar på andra sidan. */
  stannar: number;
}
/** En bit av vallen: mitten och hur hög den är. */
export interface Vallbit { x: number; h: number; borta: number }

export class Snorullen {
  lage: 'vantar' | 'vickar' | 'rullar' | 'dalar' | 'klar' = 'vantar';
  tid = 0;
  /** Bollens radie, var den är och hur långt den har rullat (radianer). */
  r = N.r;
  x: number;
  z: number;
  y: number;
  rullat = 0;
  fart = 0;
  private sida = 0;
  /** Högarna som bollen har tagit med sig i den här rullningen. */
  readonly tagna: boolean[];
  readonly bitar: Vallbit[];
  /** Hur många gånger bollen har varit för liten. Efter två är vallen så sprucken att den ger med sig ändå. */
  missar = 0;
  /** När de har gått igenom sjunker resten av vallen ihop, från 0 till 1. Då skymmer den ingen. */
  sjunkit = 0;
  forr = { x: 0, y: 0, z: 0, rullat: 0, r: 0 };
  private kroppar: Kroppen[];
  constructor(private v: Varld, private bygg: Byggare, readonly d: Snorullplats, private skutt: Skuttare) {
    const { vall } = d, n = Math.round((vall.x[1] - vall.x[0]) / N.bit), klar = bygg.lost(d.id);
    [this.x, this.y, this.z] = d.topp;
    this.tagna = d.hogar.map(() => false);
    // Åt vänster, där gondolen ligger, har snön lagt sig ännu högre.
    this.bitar = Array.from({ length: n }, (_, k) => { const x = vall.x[0] + (k + 0.5) * N.bit; return { x, h: vall.h * (x < -2 ? 1.22 : 1) + Math.sin(k * 1.9) * 0.08, borta: 0 }; });
    this.kroppar = this.bitar.map((b) => bygg.block({ x: b.x, z: (vall.fram + vall.bak) / 2, topp: vall.y + b.h, b: N.bit + 0.02, d: vall.fram - vall.bak, h: b.h, typ: 'osynlig' }));
    if (klar) (this.lage = 'klar'), (this.sjunkit = 1), this.oppna(d.topp[0], 9), this.sank();
    this.minns();
  }
  private get stor() { return this.v.med('klibb'); }
  /** Så många högar behövs för att bollen ska bli stor nog. */
  get behovs() { return Math.max(0, N.nog - Math.max(0, this.missar - 1)); }
  private minns() { this.forr = { x: this.x, y: this.y, z: this.z, rullat: this.rullat, r: this.r }; }
  private oppna(x: number, borta: number) {
    this.bitar.forEach((b, k) => Math.abs(b.x - x) < N.hal && ((b.borta = borta), this.kroppar[k].form.setEnabled(false)));
  }
  /** Så hög är en bit av vallen just nu. */
  hojd(b: Vallbit) { return b.h * (1 - this.sjunkit * 0.62); }
  private sank() {
    const { vall } = this.d;
    this.kroppar.forEach((k, n) => k.form.setTranslation({ x: this.bitar[n].x, y: vall.y + this.hojd(this.bitar[n]) - this.bitar[n].h / 2, z: (vall.fram + vall.bak) / 2 }));
  }
  private mark(x: number, z: number) { return this.bygg.golv(x, this.d.topp[1] + 0.5, z) ?? this.d.vall.y; }

  /** Kan den här hunden göra något här? Den stora rullar ihop sig, och den lilla puttar. */
  vid(h: HundLage, i: 0 | 1) {
    const [x, y, z] = this.d.topp;
    if (h.ombord || Math.abs(h.y - y) > 0.8) return false;
    return i === this.stor ? this.lage === 'vantar' && h.paMarken && Math.hypot(h.x - x, h.z - z) < N.nara : this.lage === 'vickar' && this.tid > 0.35 && Math.hypot(h.x - x, h.z - z - 1.3) < N.nara;
  }
  gor(h: HundLage, i: 0 | 1) {
    if (i === this.stor) {
      const [x, , z] = this.d.topp;
      this.skutt.ivag(h, i, [x, this.d.topp[1], z], 0.25, 0.35, 0, () => {
        Object.assign(h, { ombord: this.d.id, paMarken: false });
        (this.lage = 'vickar'), (this.tid = 0), (this.r = N.r), this.tagna.fill(false);
        [this.x, this.y, this.z] = this.d.topp;
        this.rullat = this.fart = this.sida = 0;
        this.minns();
        this.bygg.hand('fjall:ihop', x, h.y, z, i);
      });
      return;
    }
    (this.lage = 'rullar'), (this.tid = 0), (this.fart = 2.4);
    this.bygg.hand('fjall:puttar', this.x, this.y, this.z, i);
    this.bygg.framsteg();
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== this.d.id) return false;
    this.bygg.knapp(i, s);
    if (this.lage === 'vickar') {
      // Den som inte vill vänta reser sig igen.
      if (this.tid > 0.5 && (s.hopp > 0 || s.z > 0.6)) {
        (this.lage = 'vantar'), (h.ombord = ''), (h.snurr = 0);
        this.skutt.ivag(h, i, [this.x, this.d.topp[1], this.z + 1.1], 0.35, 0.5);
        this.bygg.hand('fjall:reser', this.x, this.y, this.z, i);
        return true;
      }
      this.z = this.d.topp[2] + Math.sin(this.tid * 4.4) * 0.12;
      this.rullat = -Math.sin(this.tid * 4.4) * 0.16;
    } else if (this.lage === 'rullar') this.rulla(s);
    const y = this.y + this.r - this.v.typer[i].kropp.hojd / 2;
    Object.assign(h, { vx: (this.x - h.x) / DT, vy: 0, vz: (this.z - h.z) / DT, x: this.x, y, z: this.z, paMarken: false, fast: '', snurr: h.ombord ? this.rullat : 0 });
    vand(h, Math.PI, 14);
    return true;
  }
  private rulla(s: Styrning) {
    const { d } = this, fore = this.z;
    this.fart = Math.min(N.fart, this.fart + N.drar * DT);
    this.sida += (s.x * N.sidled - this.sida) * Math.min(1, 7 * DT);
    this.x = klam(this.x + this.sida * DT, ...d.sidor);
    this.z -= this.fart * DT;
    this.y = this.mark(this.x, this.z);
    this.rullat += (this.fart * DT) / this.r;
    this.r += 0.012 * this.fart * DT;
    d.hogar.forEach(([hx, hz], k) => {
      if (this.tagna[k] || Math.abs(this.z - hz) > 0.7 || Math.abs(this.x - hx) > this.r + N.tar) return;
      this.tagna[k] = true;
      this.r += N.vaxer;
      this.bygg.hand('fjall:vaxer', hx, this.y, hz, this.stor, this.tagna.filter(Boolean).length);
    });
    // Rakt in i vallen. Är bollen stor nog går den igenom, annars går den i kras och hon får ta sig upp igen.
    const { fram } = d.vall;
    if (fore - this.r * 0.8 >= fram && this.z - this.r * 0.8 < fram) {
      if (this.tagna.filter(Boolean).length < this.behovs) return this.pluff();
      this.oppna(this.x, DT);
      this.bygg.hand('fjall:genom', this.x, this.y + this.r, fram);
      this.bygg.framsteg();
    }
    if (this.z > d.stannar) return;
    const i = this.stor, h = this.v.hundar[i];
    (this.lage = 'klar'), (this.tid = 0), (h.ombord = ''), (h.snurr = 0);
    this.bygg.hand('fjall:urbollen', this.x, this.y + 0.6, this.z, i, 1);
    this.skutt.ivag(h, i, [this.x, this.y, this.z - 0.2], 0.4, 0.8, 1, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
  }
  private pluff() {
    const i = this.stor, h = this.v.hundar[i];
    this.missar++;
    (this.lage = 'dalar'), (this.tid = 0), (h.ombord = ''), (h.snurr = 0);
    this.bygg.hand('fjall:forliten', this.x, this.y + this.r, this.d.vall.fram, i, this.missar);
    this.skutt.ivag(h, i, [this.x, this.y, this.z + 1.5], 0.55, 1, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
  }
  steg() {
    this.minns();
    this.tid += DT;
    for (const b of this.bitar) if (b.borta) b.borta += DT;
    if (this.lage === 'klar' && this.sjunkit < 1 && this.tid > 0.5) (this.sjunkit = Math.min(1, this.sjunkit + DT / 1.1)), this.sank();
    if (this.lage === 'dalar' && this.tid > 0.8) (this.lage = 'vantar'), this.tagna.fill(false);
    // Bollen finns bara så länge hon är i den.
    if (this.lage === 'vickar' && this.v.hundar[this.stor].ombord !== this.d.id) this.lage = 'vantar';
  }
  /** Datorns hund styr mot nästa hög. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    if (this.v.hundar[i].ombord !== this.d.id) return null;
    const k = this.d.hogar.findIndex(([, z], n) => !this.tagna[n] && z < this.z), till = k < 0 ? this.d.topp[0] : this.d.hogar[k][0];
    return { ...s, z: 0, hopp: 0, formaga: 0, x: this.lage === 'rullar' ? klam((till - this.x) * 2 - this.sida * 0.1, -1, 1) : 0 };
  }
  get klar() { return this.lage === 'klar'; }
  /** Mitt i hålet. */
  get hal() { const b = this.bitar.filter((q) => q.borta); return b.length ? (b[0].x + b.at(-1)!.x) / 2 : this.d.topp[0]; }
  losta() { return this.klar ? [this.d.id] : []; }
}
