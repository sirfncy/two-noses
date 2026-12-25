import { INST } from '../../installningar';
import { klam, vand, type P3, type Skuttare } from '../fjallvagar';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.kamel;

/** Kapplöpningen på två kameler, runt sjön i oasen. Den är frivillig. */
export interface Kamelplan {
  /** Banan är en oval runt sjön: mitten, och hur långt ut den går åt sidan och på djupet. */
  mitt: [x: number, z: number];
  rx: number;
  rz: number;
  /** Så långt från banans mittlinje springer var och en: den lilla på insidan och den stora på utsidan. */
  spar: number;
  /** Där de vilar, som en vinkel runt sjön. 0 är närmast kameran, och de springer åt höger därifrån. */
  start: number;
  varv: number;
  /** Det man hoppar över: vinkeln, och om det står i det inre (-1) eller yttre (1) spåret. */
  hinder: { vinkel: number; spar: -1 | 1; typ: 'kaktus' | 'kruka' }[];
}
export interface Kamel {
  /** Meter från starten, farten och höjden i ett hopp. */
  s: number;
  fart: number;
  y: number;
  vy: number;
  /** Galoppen: heltal är när hovarna slår i marken och det är läge att trycka. */
  takt: number;
  /** Farten som ryttaren har tryckt fram, och medvinden för den som ligger efter. */
  extra: number;
  medvind: number;
  /** Sekunder kvar av snubblet. */
  snubblar: number;
  /** Sekunder sedan den gick i mål, eller 0. */
  mal: number;
  /** Det senaste slaget som ryttaren träffade. */
  slag: number;
  /** Så stod den i förra steget. */
  forr: { s: number; y: number };
}
const ny = (): Kamel => ({ s: 0, fart: 0, y: 0, vy: 0, takt: 0, extra: 0, medvind: 0, snubblar: 0, mal: 0, slag: -1, forr: { s: 0, y: 0 } });

export class Kamelerna {
  /** Vilar, reser sig, springer eller är framme och har fått sina kransar. */
  lage: 'vilar' | 'reser' | 'lopp' | 'mal' = 'vilar';
  tid = 0;
  k: [Kamel, Kamel] = [ny(), ny()];
  /** Vem som vann senast, och hur många gånger de har tävlat. */
  vinnare: 0 | 1 | null = null;
  antal = 0;
  /** Så långt runt sjön har de sprungit i tidigare lopp. Därifrån börjar nästa. */
  bas = 0;
  private langder: number[] = [];
  /** Ett varv runt sjön, i meter. */
  readonly varvet: number;
  readonly hinder: { s: number; spar: -1 | 1 }[];
  private kroppar: Kroppen[][];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Kamelplan, private skutt: Skuttare) {
    const n = 240;
    for (let k = 0, l = 0, [x, z] = this.punkt(0, 0); k <= n; k++) {
      const [a, b] = this.punkt((k / n) * 2 * Math.PI, 0);
      this.langder.push((l += Math.hypot(a - x, b - z)));
      [x, z] = [a, b];
    }
    this.varvet = this.langder[n];
    this.bas = this.meter(d.start);
    this.hinder = d.hinder.map((h) => ({ s: this.meter(h.vinkel), spar: h.spar }));
    d.hinder.forEach((h) => { const [x, z] = this.punkt(h.vinkel, h.spar * d.spar); bygg.rund(x, 0.95, z, 0.36, 1.2, true); });
    this.kroppar = [0, 1].map(() => [0, 1].map(() => bygg.rund(0, 1.3, 0, 0.62, 1.5, true)));
    this.stall();
  }
  /** En punkt på banan vid vinkeln, så här långt utanför mittlinjen. */
  punkt(a: number, ut: number): [number, number] {
    const { mitt: [x, z], rx, rz } = this.d, nx = rz * Math.sin(a), nz = rx * Math.cos(a), l = Math.hypot(nx, nz);
    return [x + rx * Math.sin(a) + (nx / l) * ut, z + rz * Math.cos(a) + (nz / l) * ut];
  }
  private meter(a: number) {
    const n = this.langder.length - 1, k = ((((a / (2 * Math.PI)) % 1) + 1) % 1) * n, i = Math.min(n - 1, Math.floor(k));
    return this.langder[i] + (this.langder[i + 1] - this.langder[i]) * (k - i);
  }
  private vinkelVid(s: number) {
    const l = ((s % this.varvet) + this.varvet) % this.varvet, n = this.langder.length - 1;
    let a = 0, b = n;
    while (b - a > 1) { const m = (a + b) >> 1; if (this.langder[m] <= l) a = m; else b = m; }
    return ((a + (l - this.langder[a]) / (this.langder[b] - this.langder[a])) / n) * 2 * Math.PI;
  }
  /** Loppets längd i meter. */
  get langd() {
    return this.varvet * this.d.varv;
  }
  sparet(i: 0 | 1) {
    return this.v.typer[i].formaga === 'skall' ? -1 : 1;
  }
  /** Var kamelen är och åt vilket håll den tittar, så här långt in i loppet. */
  plats(i: 0 | 1, s = this.k[i].s): { x: number; z: number; vinkel: number } {
    const a = this.vinkelVid(this.bas + s), [x, z] = this.punkt(a, this.sparet(i) * this.d.spar), [fx, fz] = this.punkt(a + 0.03, this.sparet(i) * this.d.spar);
    return { x, z, vinkel: Math.atan2(fx - x, fz - z) };
  }
  /** Ställ dig här för att hoppa upp: den lilla på insidan och den stora på utsidan. */
  uppstig(i: 0 | 1): [number, number] {
    return this.punkt(this.vinkelVid(this.bas), this.sparet(i) * (this.d.spar + 1.5));
  }
  /** Så högt sitter sadeln: lågt när kamelen ligger och högt när den springer. */
  sadel(i: 0 | 1) {
    const upp = this.lage === 'vilar' ? 0 : this.lage === 'reser' ? klam(this.tid / N.reser, 0, 1) : this.lage === 'mal' ? 1 - klam((this.tid - 1.1) / 0.6, 0, 1) : 1;
    return 1.2 + upp * 0.85 + this.k[i].y;
  }
  private stall() {
    const pa = this.lage === 'vilar';
    this.kroppar.forEach((par, i) => par.forEach(({ form }, n) => {
      const { x, z, vinkel } = this.plats(i as 0 | 1), l = n ? 0.7 : -0.7;
      form.setEnabled(pa);
      form.setTranslation({ x: x + Math.sin(vinkel) * l, y: 0.55, z: z + Math.cos(vinkel) * l });
    }));
  }
  vid(h: HundLage, i: 0 | 1) {
    if (this.lage !== 'vilar' || h.ombord || h.y > 1.6) return false;
    const { x, z } = this.plats(i);
    return Math.hypot(h.x - x, h.z - z) < 2.3;
  }
  stigPa(h: HundLage, i: 0 | 1) {
    const { x, z } = this.plats(i);
    this.skutt.ivag(h, i, [x, this.sadel(i), z], 0.45, 0.9, 0, () => {
      Object.assign(h, { ombord: 'kamel', paMarken: false });
      this.bygg.hand('oken:pakamel', h.x, h.y, h.z, i);
      if (this.v.hundar[i ? 0 : 1].ombord !== 'kamel' || this.lage !== 'vilar') return;
      this.lage = 'reser';
      this.tid = 0;
      this.k = [ny(), ny()];
      this.stall();
      this.bygg.hand('oken:reser', h.x, h.y, h.z);
      this.bygg.framsteg();
    });
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== 'kamel') return false;
    const k = this.k[i];
    if (this.lage === 'vilar' && s.hopp > 0) return this.av(h, i), true;
    if (this.lage === 'lopp') this.rid(k, i, s);
    const { x, z, vinkel } = this.plats(i), y = this.sadel(i);
    Object.assign(h, { vx: (x - h.x) / DT, vy: k.vy, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '' });
    vand(h, vinkel, 14);
    return true;
  }
  private av(h: HundLage, i: 0 | 1) {
    const [x, z] = this.uppstig(i);
    h.ombord = '';
    this.skutt.ivag(h, i, [x, 0, z] as P3, 0.42, 0.7);
  }
  private rid(k: Kamel, i: 0 | 1, s: Styrning) {
    const van = this.k[i ? 0 : 1], { x, z } = this.plats(i);
    k.forr = { s: k.s, y: k.y };
    if (k.mal) {
      k.mal += DT;
      k.fart = Math.max(0, k.fart - 9 * DT);
    } else {
      k.takt += DT / N.takt;
      if (s.formaga > 0) {
        const slag = Math.round(k.takt);
        if (Math.abs(k.takt - slag) * N.takt < N.marginal && slag !== k.slag) {
          k.slag = slag;
          k.extra = Math.min(N.extra, k.extra + N.knuff);
          this.bygg.hand('oken:takt', x, 1.6 + k.y, z, i);
        } else k.extra = Math.max(0, k.extra - N.knuff * 0.5);
      }
      k.extra = Math.max(0, k.extra - N.avtar * DT);
      k.medvind = klam((van.s - k.s) * N.medvind[1], 0, N.medvind[0]);
      k.snubblar = Math.max(0, k.snubblar - DT);
      const mal = (N.fart + k.extra) * (1 + k.medvind) * (k.snubblar > 0 ? 0.5 : 1);
      k.fart += (mal - k.fart) * Math.min(1, (k.snubblar > 0 ? 9 : 3) * DT);
    }
    k.s += k.fart * DT;
    // Hoppet över kaktusarna och krukorna.
    if (s.hopp > 0 && !k.y && !k.mal) (k.vy = N.hopp), (this.v.hundar[i].antalHopp++), this.bygg.hand('oken:kamelhopp', x, 1, z, i);
    if (k.y || k.vy) {
      k.y = Math.max(0, k.y + k.vy * DT);
      k.vy -= 22 * DT;
      if (!k.y) (k.vy = 0), this.bygg.hand('oken:hov', x, 0, z, i);
    }
    if (!k.mal && k.y < 0.35 && !k.snubblar && this.hinder.some((q) => q.spar === this.sparet(i) && this.till(q.s, k.forr.s) <= k.s - k.forr.s)) {
      k.snubblar = N.snubbel;
      k.extra = 0;
      this.bygg.hand('oken:snubblar', x, 0.8, z, i);
    }
    if (k.s < this.langd || k.mal) return;
    k.mal = DT;
    if (!van.mal) this.vinnare = i;
    this.bygg.hand('oken:mal', x, 2, z, i, van.mal ? 1 : 0);
  }
  /** Så långt fram är hindret, räknat från s i loppet. */
  till(hinder: number, s: number) {
    const d = (hinder - this.bas - s) % this.varvet;
    return d < 0 ? d + this.varvet : d;
  }
  steg() {
    this.tid += DT;
    if (this.lage === 'reser' && this.tid > N.reser) (this.lage = 'lopp'), (this.tid = 0), this.bygg.hand('oken:start', this.plats(0).x, 2, this.plats(0).z);
    if (this.lage === 'lopp' && this.k.every((k) => k.mal > 0.5)) {
      this.lage = 'mal';
      this.tid = 0;
      this.antal++;
      this.bygg.hand('oken:krans', this.plats(this.vinnare!).x, 3, this.plats(this.vinnare!).z, this.vinnare!);
    }
    if (this.lage === 'mal' && this.tid > 1.8) {
      // Loppet slutar en liten bit olika långt fram. Där de lägger sig börjar nästa.
      this.bas += this.langd;
      this.k = [ny(), ny()];
      this.lage = 'vilar';
      this.tid = 0;
      this.stall();
      this.v.hundar.forEach((h, i) => h.ombord === 'kamel' && this.av(h, i as 0 | 1));
    }
  }
  runt(): [number, number, number][] {
    const ut = this.d.hinder.map((h): [number, number, number] => [...this.punkt(h.vinkel, h.spar * this.d.spar), 0.36]);
    if (this.lage === 'vilar') for (const i of [0, 1] as const) { const { x, z, vinkel } = this.plats(i); for (const l of [-0.7, 0.7]) ut.push([x + Math.sin(vinkel) * l, z + Math.cos(vinkel) * l, 0.62]); }
    return ut;
  }
  /** Datorns hund rider i takt och hoppar i tid, men håller sig strax bakom spelaren. Vart tredje lopp vill den vinna. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1];
    if (h.ombord !== 'kamel') return null;
    if (this.lage === 'vilar') return { ...s, hopp: +(!ledare && van.ombord !== 'kamel' && Math.hypot(van.x - h.x, van.z - h.z) > 9) };
    if (this.lage !== 'lopp') return s;
    const k = this.k[i], fas = k.takt - Math.round(k.takt), vill = ledare ? 9 : this.antal % 3 === 2 ? 0.8 : -1.4, leder = k.s > this.k[i ? 0 : 1].s + vill, fram = Math.min(99, ...this.hinder.filter((q) => q.spar === this.sparet(i)).map((q) => this.till(q.s, k.s)));
    return { ...s, hopp: +(!k.y && fram < k.fart * 0.27), formaga: +(fas >= 0 && fas < DT / N.takt && !leder) };
  }
}
