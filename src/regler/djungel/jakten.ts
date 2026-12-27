import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';

import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.jakt, S = N.sluk;

/**
 * Ett träd som faller över stigen. Över en stock hoppar var och en själv. Den i en lian lyfter den stora genom att ta knoppen i svansen och springa vidare med den.
 * Trädet med fåglarna i böjer sig ner av tyngden, och ett skall får dem att lyfta. Jättens stam faller bakom dem, om båda hoppar.
 */
export interface Jakttrad { typ: 'stock' | 'lian' | 'faglar' | 'jatten'; z: number }
export interface Jaktplan {
  /** Här är båda i sina spår, och hit spottar tyrannosaurien ut dem när den har ätit upp dem. */
  start: number;
  /** Så går de runt tyrannosaurien och ut genom porten: förbi foten och bort till spåret. */
  forbi: { x: [number, number]; z: [number, number] };
  /** Den lillas och den storas spår. Tyrannosaurien springer rakt bakom dem. */
  spar: [number, number];
  trad: Jakttrad[];
  ut: number;
}
/** Platsen `m` meter in på en väg med raka bitar. */
function langs(vag: P3[], m: number): P3 {
  for (let i = 1; i < vag.length; i++) {
    const [a, b] = [vag[i - 1], vag[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (m <= l || i === vag.length - 1) { const f = l ? klam(m / l, 0, 1) : 1; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    m -= l;
  }
  return vag[0];
}
const langden = (vag: P3[]) => vag.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - vag[i][0], b[2] - vag[i][2]), 0);

/**
 * Hundarna har tagit tyrannosauriens tuggben, och den är rasande. Den springer rakt bakom dem med gapet öppet, och där den går fram faller träden.
 * Den som missar blir uppäten: de sväljs, spottas ut igen där jakten började, och får göra om hela vägen. Varje gång blir allt lite lättare.
 */
export class Jakten extends Del {
  lage: 'vantar' | 'reser' | 'springer' | 'slukar' | 'dyker' | 'stannar' | 'framme' = 'vantar';
  tid = 0;
  /** Hur långt de som springer har kommit, och hur fort det går. */
  z: number;
  fart = 0;
  /** Trädet de är på väg mot. */
  nu = 0;
  /** Så långt har varje träd fallit, och så högt har det lyfts, 0–1. `klart` är de som är förbi. */
  readonly fall: number[];
  readonly upp: number[];
  readonly klart: boolean[];
  readonly missar: number[];
  /** Så många gånger har de blivit uppätna. */
  tagna = 0;
  /** Har den stora lianen i svansen? */
  haller = false;
  /** Så långt åt sidan, sekunder i luften (under noll är på marken) och sekunder sedan knappen, för var och en. */
  readonly sida = [0, 0];
  readonly luft = [-1, -1];
  readonly tryckt = [9, 9];
  /** Tyrannosaurien: hur långt bakom dem den är. */
  avst: number = N.avst;
  /** Har den sett att benet är borta? Då börjar jakten så snart båda står på marken. */
  rasande = false;
  private fran: P3[] = [[0, 0, 0], [0, 0, 0]];
  private vag: P3[][] = [[], []];
  private zMiss = 0;
  private jatten: Kroppen;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Jaktplan, bredd: number, private porten: () => boolean) {
    super(v, bygg, skutt);
    const klar = bygg.lost('jakten');
    if (klar) this.lage = 'framme', this.tid = 99;
    this.z = klar ? d.ut : d.start;
    this.fall = d.trad.map(() => +klar);
    this.upp = d.trad.map((q) => +(klar && q.typ !== 'stock' && q.typ !== 'jatten'));
    this.klart = d.trad.map(() => klar);
    this.missar = d.trad.map(() => 0);
    this.jatten = bygg.block({ x: 0, topp: 3.4, z: d.trad.at(-1)!.z, b: bredd, h: 3.6, d: 2.2, typ: 'mur' });
    this.jatten.form.setEnabled(klar);
  }
  /** Missarna vid ett träd. De gånger de har blivit uppätna någon annanstans räknas också lite, för då har de fått göra om allt. */
  private svart(k: number) {
    const m = this.missar[k] ?? 0;
    return m + N.vidare * (this.tagna - m);
  }
  /** Så mycket lättare är trädet. */
  latt(k = this.nu) {
    return 1 + N.latt * Math.min(6, this.svart(k));
  }
  /** Så hårt har det gått: hunden hoppar själv, och trädet fastnar på väg ner. */
  sjalv(k = this.nu) {
    return this.svart(k) >= N.sjalv;
  }
  /** Nästa träd av den sorten. Två träd tätt ihop går att sköta på en gång. */
  nasta(typ: Jakttrad['typ']) {
    return this.d.trad.findIndex((q, k) => k >= this.nu && q.typ === typ && !this.klart[k]);
  }
  /** Här hänger lianens knopp innan den stora tar den. */
  knopp(k: number) {
    return this.d.trad[k].z + N.knopp;
  }
  get pagar() {
    return this.lage !== 'vantar' && this.lage !== 'framme';
  }
  /** Är hundarna i magen just nu? Då syns de inte. */
  get svalda() {
    return this.lage === 'slukar' && this.tid > S.svalj && this.tid < S.spott;
  }
  /** Mitt emellan spåren. Där springer tyrannosaurien. */
  get mitt() {
    return (this.d.spar[0] + this.d.spar[1]) / 2;
  }
  get rexen(): [x: number, z: number] {
    return [this.mitt, this.z + this.avst];
  }
  /** Dess mun, där hundarna försvinner in och kommer ut. */
  private get munnen(): P3 {
    return [this.mitt, 2.7, this.z + this.avst - 3.6];
  }
  private nr(i: H) {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  hojd(n: number) {
    const f = this.luft[n] / N.hopp[1];
    return f < 0 || f > 1 ? 0 : 4 * N.hopp[0] * f * (1 - f);
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'jakt') return false;
    const n = this.nr(i), [x0, y0, z0] = [h.x, h.y, h.z], hem = this.d.spar[n], fram = n ? 0.5 : -0.5, [fx, fy, fz] = this.fran[i];
    let x = hem, y = 0, z = this.z + fram, vinkel = Math.PI;
    this.tryckt[n] = s.formaga > 0 ? 0 : this.tryckt[n] + DT;
    h.snurr = 0;
    if (this.lage === 'reser') {
      // De rycker till, och sedan springer de runt foten, ut genom porten och bort till var sitt spår.
      const f = klam((this.tid - N.rycker) / (N.reser - N.rycker), 0, 1), v = this.vag[n];
      [x, y, z] = langs(v, langden(v) * (f * (0.55 + 0.45 * f)));
      vinkel = f > 0 && f < 1 && Math.hypot(x - x0, z - z0) > 0.01 ? Math.atan2(x - x0, z - z0) : h.vinkel;
    } else if (this.lage === 'slukar') {
      const [mx, my, mz] = this.munnen, t = this.tid;
      if (t < S.svart) {
        // De far upp i en båge, rakt in i gapet.
        const f = klam(t / S.svalj, 0, 1);
        (x = fx + (mx - fx) * f), (y = fy + (my - fy) * f + Math.sin(f * Math.PI) * 0.7), (z = fz + (mz - fz) * f);
        h.snurr = -mjuk(f) * Math.PI * 2;
      } else {
        // Den spottar ut dem igen, i var sin båge ner till spåren.
        const f = klam((t - S.spott - n * 0.08) / (S.klar - S.spott - 0.2), 0, 1);
        (x = mx + (hem - mx) * f), (y = my * (1 - f) + Math.sin(f * Math.PI) * 1.3), (z = mz + (this.z + fram - mz) * f);
        h.snurr = f > 0 && f < 1 ? mjuk(f) * Math.PI * 2 : 0;
      }
      this.sida[n] = 0;
      this.luft[n] = -1;
    } else if (this.lage === 'stannar') {
      // De landar, vänder sig om och ser den komma över stammen. Den stora kastar tillbaka benet.
      x = fx, z = fz;
      vinkel = this.tid < N.stannar - 0.7 ? 0 : Math.PI;
    } else {
      this.sida[n] = klam(this.sida[n] + s.x * 5.2 * DT * +(this.lage === 'springer'), n ? -N.inat : -N.sida, n ? N.sida : N.inat);
      if (this.luft[n] >= 0) this.luft[n] += DT;
      if (this.luft[n] > N.hopp[1]) this.luft[n] = -1;
      if (s.hopp > 0 && this.luft[n] < 0 && this.lage === 'springer') this.hoppa(n, h, i);
      if (this.lage === 'springer' && s.formaga > 0) this.tryck(n, h, i);
      if (n) this.hall(s.hallerFormaga);
      x = hem + this.sida[n];
      y = this.hojd(n);
      if (this.lage === 'dyker') {
        // Det sista språnget: en lång båge under stammen, med en kullerbytta på slutet.
        const f = klam(this.tid / N.dyker, 0, 1);
        y = fy * (1 - f) + Math.sin(f * Math.PI) * 1.3;
        h.snurr = mjuk(klam((f - 0.35) / 0.6, 0, 1)) * Math.PI * 2;
      }
    }
    Object.assign(h, { x, y, z, vx: (x - x0) / DT, vy: (y - y0) / DT, vz: (z - z0) / DT, paMarken: y < 0.02, fast: '', hallerFormaga: s.hallerFormaga });
    // När de flyttas i magen är farten inte på riktigt.
    if (Math.abs(z - z0) > 2) h.vx = h.vy = h.vz = 0;
    vand(h, vinkel, 9);
    return true;
  }
  private hoppa(n: number, h: HundLage, i: H) {
    this.luft[n] = 0;
    h.antalHopp++;
    this.bygg.hand('dino:skutt', h.x, h.y, h.z, i);
  }
  private tryck(n: number, h: HundLage, i: H) {
    h.antalFormaga++;
    const k = this.nasta('faglar'), q = this.d.trad[k], latt = this.latt(k);
    // Fåglarna hör henne på långt håll, men först när de har satt sig.
    if (n || !q || this.upp[k] > 0) return;
    const bort = this.z - q.z;
    if (bort > N.horn[0] / latt && bort < N.horn[1] * latt && this.fall[k] >= 0.6 / latt) this.skram(k, i);
  }
  private skram(k: number, i?: H) {
    this.upp[k] = 0.01;
    this.bygg.hand('dino:faglar', this.mitt, 2, this.d.trad[k].z, i);
    this.bygg.framsteg();
  }
  /** Den stora tar knoppen i farten och håller den tills de är förbi. Släpper hon sjunker stammen ner igen. */
  private hall(nere: boolean) {
    const k = this.nu, q = this.d.trad[k];
    if (!q || q.typ !== 'lian') return void (this.haller = false);
    const bort = this.z - this.knopp(k);
    if (!this.haller && nere && this.tryckt[1] < 0.6 * this.latt() && bort < N.tag[0] * this.latt() && bort > -N.tag[1] * this.latt()) {
      this.haller = true;
      this.bygg.hand('dino:grabbar', this.d.spar[1], 1, this.z, this.stor);
      this.bygg.framsteg();
    }
    if (this.haller && !nere) this.haller = false;
  }
  private borja() {
    const { d, v } = this;
    v.hundar.forEach((h, i) => {
      const n = this.nr(i as H), x = d.forbi.x[n], [za, zb] = d.forbi.z;
      this.fran[i] = [h.x, h.y, h.z];
      this.vag[n] = [[h.x, h.y, h.z], ...(h.z > za ? [[x, 0, za] as P3] : []), ...(h.z > zb ? [[x, 0, zb] as P3] : []), [d.spar[n], 0, d.start + (n ? 0.5 : -0.5)]];
      h.ombord = 'jakt';
      h.fast = '';
    });
    this.byt('reser');
    this.bygg.framsteg();
    this.bygg.hand('dino:jagar', this.mitt, 4, d.start + 8);
  }
  steg() {
    const { d, v } = this, trad = d.trad;
    if (this.lage === 'framme') return void (this.tid += DT);
    if (this.lage === 'vantar') {
      if (this.porten() && v.hundar.every((h) => this.fri(h) && h.paMarken && !h.fast && (this.rasande || h.z < d.start + 22))) this.borja();
      return;
    }
    const fore = this.tid;
    this.tid += DT;
    const nar = (t: number) => fore < t && this.tid >= t;
    if (this.lage === 'reser') {
      if (nar(0.9)) this.bygg.hand('dino:kliver', this.mitt, 0.4, d.start + 6);
      this.avst = 9 + (N.avst - 9) * mjuk(klam(this.tid / N.reser, 0, 1));
      if (this.tid >= N.reser) this.ivag(N.fart[0]);
      return;
    }
    if (this.lage === 'slukar') return this.sluka(nar);
    if (this.lage === 'dyker') {
      const f = klam(this.tid / N.dyker, 0, 1), k = trad.length - 1;
      this.z = this.zMiss + (d.ut - this.zMiss) * (1 - (1 - f) ** 1.5);
      this.avst += (trad[k].z + 5 - this.z - this.avst) * Math.min(1, 5 * DT);
      this.fall[k] = klam(0.72 + f * 0.6, 0, 1);
      if (nar(N.dyker * 0.47)) this.bygg.hand('dino:jatten', 0, 1, trad[k].z), this.jatten.form.setEnabled(true);
      if (this.tid < N.dyker) return;
      v.hundar.forEach((h, i) => { this.fran[i] = [h.x, 0, h.z]; });
      this.byt('stannar');
      return this.bygg.framsteg();
    }
    if (this.lage === 'stannar') {
      this.avst = trad.at(-1)!.z + 5 - this.z;
      if (nar(0.25)) this.bygg.hand('dino:nafsar', this.mitt, 3, trad.at(-1)!.z);
      if (nar(N.kastar[0])) this.bygg.hand('dino:benkast', d.spar[1], 1, this.z, this.stor);
      if (nar(N.kastar[1])) this.bygg.hand('dino:benfangat', this.mitt, 3.4, trad.at(-1)!.z);
      if (this.tid < N.stannar) return;
      v.hundar.forEach((h) => Object.assign(h, { ombord: '', snurr: 0, paMarken: true, y: 0, vx: 0, vy: 0, vz: 0 }));
      this.byt('framme');
      return this.bygg.framsteg();
    }
    const [f0, f1] = N.fart, k = this.nu, q = trad[k], vill = (f0 + ((f1 - f0) * k) / (trad.length - 1)) / (0.55 + 0.45 * this.latt());
    this.fart += (vill - this.fart) * Math.min(1, 2.6 * DT);
    this.z -= this.fart * DT;
    this.avst += (N.avst - this.avst) * Math.min(1, 1.3 * DT);
    trad.forEach((t, m) => {
      const bort = this.z - t.z, fore2 = this.fall[m];
      if (fore2 || bort < N.faller[0]) {
        if (!fore2) this.bygg.hand(t.typ === 'faglar' ? 'dino:satter' : 'dino:knaket', t.typ === 'faglar' ? 3 : -8, 5, t.z, undefined, m);
        // De knakar till långt fram och slår i precis framför hundarna. Jätten väntar in dem, så att det alltid är i sista sekunden.
        this.fall[m] = Math.max(fore2, t.typ === 'jatten' ? klam((1 - (bort - 1) / N.faller[0]) * 0.72, 0.01, 0.72) : klam((N.faller[0] - bort) / (N.faller[0] - N.faller[1]), 0.01, 1));
        if (fore2 < 1 && this.fall[m] >= 1) this.bygg.hand('dino:dunsar', this.d.spar[1], 0.4, t.z, undefined, m);
      }
      if (t.typ === 'lian' && !this.klart[m]) this.upp[m] = klam(this.upp[m] + (m === k && (this.haller || (this.sjalv(m) && bort < 5)) ? DT / N.lyfter : -DT / 0.7), 0, 1);
      if (t.typ === 'faglar' && this.upp[m]) this.upp[m] = klam(this.upp[m] + DT / N.lyfter, 0, 1);
    });
    if (!q) return;
    const bort = this.z - q.z, hopp = q.typ === 'stock' || q.typ === 'jatten';
    // Den som har blivit uppäten gång på gång får hjälp av sig själv, utan att det syns.
    if (this.sjalv()) {
      if (hopp && bort < 2.6) this.luft.forEach((t, n) => { const i = (n ? this.stor : this.liten); if (t < 0) this.hoppa(n, v.hundar[i], i); });
      if (q.typ === 'faglar' && bort < 4.4 && !this.upp[k]) this.skram(k);
    }
    if (bort > (q.typ === 'jatten' ? 1.6 : 0.7)) return;
    if (hopp ? this.luft.every((t) => t >= 0) : this.upp[k] > 0.45) return this.forbi(k);
    // Den som är precis för sen får en tiondel till.
    if (bort > (q.typ === 'jatten' ? 0.7 : -0.2) && hopp) return;
    this.missar[k]++;
    this.tagna++;
    this.zMiss = this.z;
    this.fart = 0;
    v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; });
    this.haller = false;
    this.byt('slukar');
    this.bygg.hand('dino:krock', this.d.spar[1], 1, q.z, undefined, k);
  }
  /** Hugget, sväljningen, gapet mot kameran, och så allt från början. */
  private sluka(nar: (t: number) => boolean) {
    const t = this.tid;
    if (t < S.svart) this.avst += (3.4 - this.avst) * Math.min(1, 9 * DT);
    if (nar(S.svalj)) this.bygg.hand('dino:slukade', ...this.munnen, undefined, this.tagna);
    if (nar(S.tugg)) this.bygg.hand('dino:svaljer', ...this.munnen);
    if (nar(S.gap)) this.bygg.hand('dino:gapet', ...this.munnen);
    if (nar(S.svart)) this.omstart();
    if (nar(S.spott)) this.bygg.hand('dino:spottar', ...this.munnen);
    if (t < S.klar) return;
    this.tryckt[0] = this.tryckt[1] = 9;
    this.ivag(N.fart[0] * 0.75);
  }
  /** Allt på vägen blir som det var från början. */
  private omstart() {
    this.nu = 0;
    this.z = this.d.start;
    this.avst = N.avst;
    this.fall.fill(0);
    this.upp.fill(0);
    this.klart.fill(false);
  }
  private ivag(fart: number) {
    this.byt('springer');
    this.fart = fart;
    this.bygg.hand('dino:springer', this.mitt, 2, this.z + this.avst);
    this.bygg.framsteg();
  }
  private forbi(k: number) {
    const q = this.d.trad[k];
    this.klart[k] = true;
    if (q.typ !== 'stock' && q.typ !== 'jatten') this.upp[k] = Math.max(this.upp[k], 0.6);
    this.bygg.framsteg();
    if (q.typ === 'jatten') {
      this.zMiss = this.z;
      this.v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; });
      this.byt('dyker');
      return this.bygg.hand('dino:dyker', 0, 1, this.z);
    }
    this.bygg.hand('dino:forbi', 0, 1, q.z, undefined, k);
    this.avst += 1.1;
    this.nu++;
  }
  private byt(l: Jakten['lage']) {
    this.lage = l;
    this.tid = 0;
  }
  override losta() {
    return this.lage === 'framme' ? ['jakten'] : [];
  }
  dit(i: H) {
    return this.lage === 'vantar' ? { x: this.d.forbi.x[this.nr(i)], z: this.d.start + 18, nara: 0.5 } : null;
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], n = this.nr(i);
    if (h.ombord !== 'jakt') return null;
    const k = this.nu, q = this.d.trad[k], ut: Styrning = { ...s, x: klam(-this.sida[n], -1, 1) * 0.5, z: -1 };
    if (this.lage !== 'springer' || !q) return ut;
    const bort = this.z - q.z, tid = bort / Math.max(4, this.fart);
    if (q.typ === 'stock' || q.typ === 'jatten') return { ...ut, hopp: +(this.luft[n] < 0 && tid < (q.typ === 'stock' ? 0.5 : 0.62)), hallerHopp: true };
    const f = this.nasta('faglar');
    if (!n) return { ...ut, formaga: +(f >= 0 && !this.upp[f] && this.fall[f] >= 0.62 && this.v.stegNr % 12 === 0) };
    if (q.typ !== 'lian') return ut;
    const grip = this.z - this.knopp(k) < N.tag[0] * 0.8;
    return { ...ut, formaga: +(grip && !this.haller && this.v.stegNr % 12 === 0), hallerFormaga: grip };
  }
}

