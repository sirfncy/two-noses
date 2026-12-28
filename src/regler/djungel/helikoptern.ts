import { INST } from '../../installningar';
import { klam, kurva, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import { ga, Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.heli;

export interface Heliplan {
  plats: P3;
  /** Lianerna: var de sitter i marken. Den stora drar i en i taget, i ordning. */
  lianer: [x: number, z: number][];
  /** Där den stora drar startsnöret, och där den lilla skäller på gnistan. */
  snore: [x: number, z: number];
  gnista: [x: number, z: number];
  /** Sätena, räknat från helikopterns mitt. */
  saten: [P3, P3];
  /** Vägen upp i luften till långhalsen, från platsen. */
  vag: P3[];
}

/** Så stor är den fria marken runt helikoptern, åt sidan och längs banan, när lavan har kommit så långt. Kropparna, bilden och datorns hund läser samma svar. */
export const fritt = (stiger: number): [halvb: number, halvd: number] => {
  const f = klam((stiger - N.over) / (1 - N.over), 0, 1), m = klam((stiger - 1) / 0.5, 0, 1), [a, b, c] = N.fritt;
  return [a[0] + (b[0] - a[0]) * f + (c[0] - b[0]) * m, a[1] + (b[1] - a[1]) * f + (c[1] - b[1]) * m];
};
/** Hur långt ut mot lavan platsen är: 1 är precis vid kanten. */
export const utat = (x: number, z: number, [b, d]: [number, number]) => (Math.abs(x / b) ** 3 + Math.abs(z / d) ** 3) ** (1 / 3);

/**
 * Helikoptern sitter fast i lianer. De sliter loss den, startar den ihop och hoppar på i sista sekunden.
 * Hela tiden stiger lavan. Den väller in över kanten, och den fria marken blir mindre och mindre. Når den ända fram kastar den upp dem i luften och sjunker undan en bit, och nästa gång tar den längre tid på sig.
 */
export class Helikoptern extends Del {
  /** fast: lianerna. startar: snöret. redo: den svävar vid kanten och lavan kommer. flyger, hatten och framme. */
  lage: 'fast' | 'startar' | 'redo' | 'flyger' | 'hatten' | 'framme' = 'fast';
  tid = 0;
  /** Så många lianer har brustit. */
  loss = 0;
  /** Hur spänd lianen är som hon drar i, 0–1, och hur länge. */
  spand = 0;
  drog = 0;
  /** Startsnöret: hur långt ut det är, 0–1 och lite till. */
  ut = 0;
  private slappt = true;
  forsok = 0;
  hostar = 0;
  /** Rotorns fart, 0–1. */
  rotor = 0;
  /** Så långt har lavan kommit: vid `over` når den kanten och vid 1 är den framme. När de väntar på att hoppa på går den ännu lite längre. */
  stiger = 0;
  /** Så många gånger har den kommit ända fram, och sekunder sedan sist. */
  svall = 0;
  sedan = 9;
  /** Hela toppen är under lavan när det här är 2. Det blir den när de har lyft. */
  lava = 0;
  readonly ihop = new Ihop(INST.dino.samtidigt + 0.15);
  readonly lugnet = new Lugnet();
  /** Efter varje skall i otakt håller den stora lianen spänd lite längre. Så många gånger har det hänt. */
  private snett = 0;
  readonly ombord = [false, false];
  readonly p: P3;
  private kropp: Kroppen;
  private bullrat = 0;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Heliplan, private brinner: (h: HundLage, i: H, till: P3) => void) {
    super(v, bygg, skutt);
    this.p = [...d.plats];
    this.kropp = bygg.rund(d.plats[0], d.plats[1] + 2.4, d.plats[2], 1.7, 2.5, true);
  }
  override grepp() {
    if (this.lage === 'fast') { const [x, z] = this.d.lianer[this.loss]; return [{ id: `helilian${this.loss}`, x, z, r: -2.6 }]; }
    return this.lage === 'startar' && this.hostar <= 0 ? [{ id: 'startsnoret', x: this.d.snore[0], z: this.d.snore[1], r: -2.6 }] : [];
  }
  private get drar() {
    const f = this.v.hundar[this.stor].fast;
    return f === 'startsnoret' || f.startsWith('helilian');
  }
  /** Ett skall i fel ögonblick som väntar på det rätta, i sekunder. Så blir det efter några missar. */
  private sparat = 0;
  override skall(h: HundLage, i: H) {
    if (Math.hypot(h.x - this.p[0], h.z - this.p[2]) > INST.forma.radie + 1) return;
    this.sparat = this.lugnet.hjalper ? 2.5 : 0;
    if (this.lage === 'fast' && this.drar) {
      const [x, z] = this.d.lianer[this.loss];
      if (this.spand < 1 - (1 - N.spand) * this.lugnet.marginal) return (this.snett = Math.min(3, this.snett + 1)), this.lugnet.miss(), this.bygg.hand('dino:svajar', x, this.p[1] + 1, z, i);
      this.v.hundar[this.stor].fast = '';
      this.sparat = 0;
      this.lugnet.traff();
      this.loss++;
      this.drog = this.spand = 0;
      this.bygg.hand('dino:lianbrast', x, this.p[1] + 1, z, i, this.loss);
      this.bygg.framsteg();
      if (this.loss >= this.d.lianer.length) (this.lage = 'startar'), (this.tid = 0);
    } else if (this.lage === 'startar' && this.hostar <= 0 && this.drar) {
      const [a, b] = N.gnista, mitt = (a + b) / 2, halv = ((b - a) / 2) * this.lugnet.marginal;
      if (Math.abs(this.ut - mitt) > halv) return this.lugnet.miss(), this.bygg.hand('dino:klickar', ...this.p, i);
      this.v.hundar[this.stor].fast = '';
      this.sparat = 0;
      this.lugnet.traff();
      this.forsok++;
      this.slappt = false;
      this.bygg.framsteg();
      if (this.forsok < 3) (this.hostar = N.hostar), this.bygg.hand('dino:hostar', ...this.p, i, this.forsok);
      else (this.lage = 'redo'), (this.tid = 0), this.kropp.form.setEnabled(false), this.bygg.hand('dino:startar', ...this.p, i);
    }
  }
  /** Ett hopp intill den svävande helikoptern är ett försök att komma ombord. */
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (this.ombord[i] && h.ombord === 'heli') {
      const [x, y, z] = this.sate(i);
      Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y, z, paMarken: false, fast: '' });
      this.bygg.knapp(i, s);
      vand(h, this.lage === 'flyger' ? Math.PI : i === this.liten ? Math.PI * 0.6 : Math.PI * 0.4, 4);
      return true;
    }
    if (this.lage === 'redo' && this.tid > 0.6 && s.hopp > 0 && this.fri(h) && this.vidKanten(h)) this.ihop.tryck(i), this.bygg.hand('dino:redo', h.x, h.y, h.z, i);
    return false;
  }
  vidKanten(h: HundLage) {
    return Math.hypot(h.x - this.p[0], h.z - this.p[2]) < 4.6 && h.y > this.d.plats[1] - 0.5;
  }
  private sate(i: H): P3 {
    const q = this.d.saten[this.ar(i, 'liten') ? 0 : 1];
    return [this.p[0] + q[0], this.p[1] + q[1], this.p[2] + q[2]];
  }
  /** Lavan stiger så länge någon är här uppe och de inte är på väg. */
  private lavan() {
    const { d, v } = this, uppe = v.hundar.filter((h) => h.y > d.plats[1] - 0.6 && h.z < d.plats[2] + N.borjar);
    this.sedan += DT;
    if (uppe.length === 2 || this.stiger > 0) this.stiger = Math.min(1.5, this.stiger + DT / (N.stiger * (1 + N.langre * this.svall)));
    if (Math.floor(this.stiger * 6) > this.bullrat) (this.bullrat = Math.floor(this.stiger * 6)), this.bygg.hand('dino:bullrar', ...d.plats, undefined, this.bullrat);
    if (this.sedan < 0.8) this.stiger = Math.max(N.sjunker, this.stiger - DT * 1.1);
    const fri = fritt(this.stiger);
    v.hundar.forEach((h, k) => {
      const i = k as H;
      if (!this.fri(h) || this.skutt.nu[i] || !h.paMarken || Math.abs(h.y - d.plats[1]) > 0.3 || utat(h.x - d.plats[0], h.z - d.plats[2], fri) < 1.04) return;
      h.fast = '';
      this.brinner(h, i, this.inat(h, i));
    });
    if (this.stiger < (this.lage === 'redo' ? 1.5 : 1)) return;
    // Framme: ett stort svall kastar upp båda, och sedan sjunker den undan.
    this.svall++;
    this.sedan = this.bullrat = 0;
    this.bygg.hand('dino:svallar', ...d.plats, undefined, this.svall);
    v.hundar.forEach((h, i) => { h.fast = ''; if (this.fri(h) && h.y > d.plats[1] - 0.5) this.brinner(h, i as H, this.inat(h, i as H)); });
  }
  /** Fri mark på samma sida om helikoptern. */
  private inat(h: HundLage, i: H): P3 {
    return [this.d.plats[0] + (Math.sign(h.x - this.d.plats[0]) || (this.ar(i, 'liten') ? -1 : 1)) * (this.ar(i, 'liten') ? 2.7 : 3.1), this.d.plats[1], this.d.plats[2] + (this.ar(i, 'liten') ? 2.4 : 1.2)];
  }
  steg() {
    this.tid += DT;
    const { d, v } = this;
    if (this.lage === 'fast' || this.lage === 'startar' || this.lage === 'redo') this.lavan();
    if (this.sparat > 0 && (this.sparat -= DT) > 0 && this.drar && (this.lage === 'fast' ? this.spand > 0.93 : this.lage === 'startar' && this.hostar <= 0 && this.ut > (N.gnista[0] + N.gnista[1]) / 2)) this.skall(v.hundar[this.liten], this.liten);
    if (this.lage === 'fast') {
      if (this.drar) {
        const fore = this.spand, hel = N.spanns[this.loss] * this.lugnet.tid, haller = N.haller * this.snett;
        this.drog = (this.drog + DT) % (hel + haller);
        // Upp, kvar en stund om det har blivit fel, och ner igen.
        const t = this.drog < hel / 2 ? this.drog : Math.max(hel / 2, this.drog - haller);
        this.spand = 0.5 - 0.5 * Math.cos((t / hel) * 2 * Math.PI);
        if (fore <= 0.9 && this.spand > 0.9) this.bygg.hand('dino:knakar', d.lianer[this.loss][0], this.p[1] + 1, d.lianer[this.loss][1], this.stor);
      } else (this.drog = 0), (this.spand = Math.max(0, this.spand - 3 * DT));
      return;
    }
    if (this.lage === 'startar') {
      this.hostar = Math.max(0, this.hostar - DT);
      if (!this.drar && this.ut <= 0) this.slappt = true;
      this.ut = this.drar && this.slappt ? this.ut + DT / (N.snore * this.lugnet.tid) : Math.max(0, this.ut - 4 * DT);
      // För långt: snöret slinter och åker in igen.
      if (this.ut > N.gnista[1] + 0.25) (v.hundar[this.stor].fast = ''), (this.slappt = false), this.lugnet.miss(), this.bygg.hand('dino:slinter', ...d.plats, this.stor);
      this.rotor = this.hostar > 0 ? 0.35 * Math.sin((this.hostar / N.hostar) * Math.PI) : Math.max(0, this.rotor - DT);
      return;
    }
    this.rotor = Math.min(1, this.rotor + DT / 1.4);
    if (this.lage === 'redo') {
      const f = mjuk(klam(this.tid / 1.4, 0, 1));
      this.p[1] = d.plats[1] + 0.9 * f + Math.sin(this.tid * 3) * 0.06;
      this.ihop.steg();
      if (!this.ihop.bada || !v.hundar.every((h) => this.vidKanten(h))) return;
      stjarnsmall(v, this.bygg, this.ihop.sedan, ...this.p);
      this.ihop.glom();
      this.bygg.hand('dino:hopparpa', ...this.p);
      this.bygg.framsteg();
      for (const i of [0, 1] as const) this.skutt.ivag(v.hundar[i], i, this.sate(i), 0.5, 1.2, 0, () => { v.hundar[i].ombord = 'heli'; this.ombord[i] = true; if (this.ombord[0] && this.ombord[1]) (this.lage = 'flyger'), (this.tid = 0), this.bygg.hand('dino:lyfter', ...this.p); });
      return;
    }
    const fore = this.lava;
    this.lava = Math.min(2, Math.max(1, this.lava) + DT / 0.9);
    if (fore <= 1.2 && this.lava > 1.2) this.bygg.hand('dino:rinnerover', ...d.plats);
    if (this.lage === 'flyger') {
      const q = kurva([[d.plats[0], d.plats[1] + 0.9, d.plats[2]], ...d.vag], mjuk(klam(this.tid / N.lyfter, 0, 1)));
      [this.p[0], this.p[1], this.p[2]] = q;
      if (this.tid >= N.lyfter) (this.lage = 'hatten'), (this.tid = 0), this.bygg.hand('dino:vinkar', ...this.p);
      return;
    }
    const mal = d.vag.at(-1)!;
    this.p[1] = mal[1] + Math.sin(this.v.stegNr * DT * 2.2) * 0.12;
    if (this.lage === 'hatten' && this.tid > N.hatt * 1.6) (this.lage = 'framme'), (this.tid = 0), this.bygg.hand('dino:hatten', ...this.p, this.stor), this.bygg.framsteg();
  }
  override losta() {
    return [];
  }
  override runt(): [number, number, number][] {
    return this.lage === 'fast' || this.lage === 'startar' ? [[this.p[0], this.p[2], 1.8]] : [];
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], liten = this.ar(i, 'liten'), { d } = this;
    if (h.y < d.plats[1] - 0.6 || h.bubbla || h.ombord) return null;
    // Vid skålen gör den som vanligt.
    if (h.z > d.plats[2] + 6.4 || (!ledare && this.v.hundar[i ? 0 : 1].z > d.plats[2] + 7)) return null;
    if (this.lage === 'fast') {
      const [x, z] = d.lianer[this.loss], mx = x + Math.sign(x) * 0.6;
      if (liten) return { ...ga(s, h, -Math.sign(x) * 2.8, d.plats[2] + 2.6, 0.5), formaga: +(this.spand > 0.93 && this.drar) };
      return Math.hypot(h.x - mx, h.z - z - 1.2) > 0.5 ? ga(s, h, mx, z + 1.2, 0.35) : { ...s, hallerFormaga: true };
    }
    if (this.lage === 'startar') {
      const [x, z] = liten ? d.gnista : d.snore, dz = liten ? z : z + 1.2;
      if (Math.hypot(h.x - x, h.z - dz) > 0.5) return ga(s, h, x, dz, 0.35);
      return liten ? { ...s, formaga: +(this.drar && Math.abs(this.ut - (N.gnista[0] + N.gnista[1]) / 2) < 0.05) } : { ...s, hallerFormaga: this.hostar <= 0 && this.slappt };
    }
    if (this.lage !== 'redo') return s;
    const x = d.plats[0] + (liten ? -1.6 : 1.6), z = d.plats[2] + 2.8;
    if (Math.hypot(h.x - x, h.z - z) > 0.6) return ga(s, h, x, z, 0.4);
    return { ...s, z: ledare && h.z > z - 0.3 ? -0.15 : 0, hopp: +(ledare ? this.tid > 1.5 && this.v.stegNr % 60 === 0 : this.ihop.svara(i)) };
  }
}
