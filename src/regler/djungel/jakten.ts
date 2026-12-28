import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import { dubbelt } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.jakt, S = N.sluk;

/**
 * Det som händer på vägen. Träden faller över stigen. Över en stock hoppar var och en själv. Den i en lian lyfter den stora genom att ta knoppen i svansen och springa vidare med den.
 * Trädet med fåglarna i böjer sig ner av tyngden, och ett skall får dem att lyfta. Jättens stam faller bakom dem, om båda hoppar.
 *
 * `gap`: den hugger efter en av dem (`pa`), och då kan bara vännen rädda den, genom att locka på sig huvudet. Den lilla skäller och den stora viftar med tuggbenet.
 * `kast`: den biter av trädet innan, slänger det över dem, och det rullar emot dem. Båda hoppar.
 * `glod`: glöden ligger öppen i båda spåren, `langd` meter. `fritt` är sidan där det går att springa, för den lilla och den stora: 1 är utåt och -1 in mot tyrannosaurien.
 */
export type Jakttrad = { typ: 'stock' | 'lian' | 'faglar' | 'jatten' | 'kast'; z: number } | { typ: 'gap'; z: number; pa: 'liten' | 'stor' } | { typ: 'glod'; z: number; langd: number; fritt: [1 | -1, 1 | -1] };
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
const blandat = (a: number, b: number, f: number) => a + (b - a) * f;
const langden = (vag: P3[]) => vag.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - vag[i][0], b[2] - vag[i][2]), 0);

/**
 * Hundarna har tagit tyrannosauriens tuggben, och den är rasande. Den springer rakt bakom dem med gapet öppet, och där den går fram faller träden.
 * Det som hundarna gör rätt saktar in den, så att det syns: stammen som den stora släpper slår ner framför den, fåglarna flyger i ansiktet på den, och ett hugg i tomma luften får den att vackla. Sedan ryter den och tar in på dem igen.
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
  /** Så långt har varje träd fallit, och så högt har det lyfts, 0–1. För ett hugg är det hur nära käkarna är, och hur långt huvudet har vänt sig mot vännen. `klart` är de som är förbi. */
  readonly fall: number[];
  readonly upp: number[];
  readonly klart: boolean[];
  readonly missar: number[];
  /** Så många gånger har de blivit uppätna. */
  tagna = 0;
  /** Den som åts upp först: den som missade, 0 är den lilla och 1 den stora. */
  forst: 0 | 1 = 0;
  /** Har den stora lianen i svansen? */
  haller = false;
  /** Så långt åt sidan, sekunder i luften (under noll är på marken) och sekunder sedan knappen, för var och en. */
  readonly sida = [0, 0];
  readonly luft = [-1, -1];
  readonly tryckt = [9, 9];
  /** Tyrannosaurien: hur långt bakom dem den är. */
  avst: number = N.avst;
  /** Sekunder kvar som den vacklar, vad den snubblade på sist, och vad den redan har snubblat på. */
  snubbel = 0;
  snubblade = 0;
  private snubblat: boolean[];
  /** Hugget som vännen redan har tryckt för. Trycket räknas så fort knappen syns, och huvudet vänder sig när gapet är öppet. */
  sparat = -1;
  /** Hunden som duckar själv, 0 är den lilla och 1 den stora. Bara den som datorn spelar kan det. */
  duckar: -1 | 0 | 1 = -1;
  /** Hugget där vännen lockade och bytet hoppade undan i samma ögonblick. Då ramlar den raklång när den har huggit. */
  dubbel = -1;
  /** Ligger den raklång just nu? */
  ramlar = false;
  /** Sekunder sedan vännen lockade, och sedan bytet hoppade eller tryckte. */
  private lockade = 9;
  private undan = 9;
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
    this.upp = d.trad.map((q) => +(klar && (q.typ === 'lian' || q.typ === 'faglar')));
    this.klart = d.trad.map(() => klar);
    this.snubblat = d.trad.map(() => klar);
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
  /** Den som den hugger efter just nu, 0 är den lilla och 1 den stora. -1 är ingen. */
  get bytet(): -1 | 0 | 1 {
    const q = this.d.trad[this.nu];
    return this.lage === 'springer' && q?.typ === 'gap' && this.fall[this.nu] > 0 ? (q.pa === 'stor' ? 1 : 0) : -1;
  }
  /** Går det att locka på den nu? Käkarna är öppna, och de har inte slagit ihop än. */
  get lockas() {
    return this.bytet >= 0 && this.upp[this.nu] === 0 && this.z - this.d.trad[this.nu].z < N.gap.lockas * this.latt();
  }
  /** Glöden: åt vilket håll i bilden den här hunden ska, hur långt den når dit, och om den går fri på den platsen. */
  vidGloden(n: number, q: Extract<Jakttrad, { typ: 'glod' }>): { hall: 1 | -1; vill: number; fri: boolean } {
    const f = q.fritt[n], hall = (n ? f : -f) as 1 | -1, [minst, mest] = f > 0 ? [N.glod.ut, N.sida] : [N.glod.inat, N.inat];
    return { hall, vill: hall * mest, fri: this.sida[n] * hall > minst / this.latt() };
  }
  /** Rullstockens plats när den har slagit i: den rullar emot dem, och möter dem vid sin plats. */
  rullar(k: number) {
    return this.d.trad[k].z - Math.max(0, this.z - this.d.trad[k].z) * N.kast.rullar;
  }
  /** Här hänger lianens knopp innan den stora tar den. */
  knopp(k: number) {
    return this.d.trad[k].z + N.knopp;
  }
  get pagar() {
    return this.lage !== 'vantar' && this.lage !== 'framme';
  }
  /** Är båda hundarna i magen just nu? */
  get svalda() {
    return this.svald(0) && this.svald(1);
  }
  /** Är den här i magen? Då syns den inte. Den som missade äts först, och den andra strax efter. */
  svald(n: number) {
    return this.lage === 'slukar' && this.tid >= this.tas(n) + S.kast[1] && this.tid < S.spott;
  }
  /** Sekunderna efter missen när käkarna slår ihop om den här hunden. */
  tas(n: number) {
    return n !== this.forst ? S.tar[1] : this.d.trad[this.nu]?.typ === 'gap' ? S.hugg : S.tar[0];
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
  /** Så högt är det över stocken där de är. Den som hoppar lite tidigt eller sent tar sig över med tassarna på barken, aldrig rakt igenom. */
  private stocken(n: number) {
    let y = 0;
    for (const k of [this.nu - 1, this.nu]) {
      const q = this.d.trad[k];
      if (q?.typ !== 'stock' && q?.typ !== 'kast') continue;
      const z = this.z + (n ? 0.5 : -0.5), bort = Math.abs(z - (q.typ === 'kast' ? this.rullar(k) : q.z));
      if (this.klart[k]) y = Math.max(y, N.over.topp * (1 - mjuk(klam((bort - N.over.bred) / (N.over.nara - N.over.bred), 0, 1))));
    }
    return y;
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== 'jakt') return false;
    const n = this.nr(i), [x0, y0, z0] = [h.x, h.y, h.z], hem = this.d.spar[n], fram = n ? 0.5 : -0.5, [fx, fy, fz] = this.fran[i];
    let x = hem, y = 0, z = this.z + fram, vinkel = Math.PI;
    this.tryckt[n] = s.formaga > 0 ? 0 : this.tryckt[n] + DT;
    h.snurr = 0;
    if (this.lage === 'reser') {
      // De rycker till, och sedan springer de runt foten, ut genom porten och bort till var sitt spår.
      const f = klam((this.tid - N.rycker) / (N.reser - 0.15 - N.rycker), 0, 1), v = this.vag[n];
      [x, y, z] = langs(v, langden(v) * (f * (0.55 + 0.45 * f)));
      vinkel = f > 0 && f < 1 && Math.hypot(x - x0, z - z0) > 0.01 ? Math.atan2(x - x0, z - z0) : h.vinkel;
    } else if (this.lage === 'slukar') {
      const [mx, my, mz] = this.munnen, t = this.tid, tas = this.tas(n);
      if (t < S.svart) {
        // De kommer inte längre: de studsar mot stocken eller bränner tassarna. Sedan nyper käkarna tag, och den kastar upp dem och fångar dem i gapet.
        const back = this.d.trad[this.nu]?.typ === 'gap' ? -1.2 : 0.7, f = klam((t - tas) / (S.kast[1] * 0.6), 0, 1), u = klam(t / 0.3, 0, 1);
        (x = fx + (mx - fx) * f), (y = blandat(fy * (1 - u) ** 2 + Math.sin(u * Math.PI) * 0.3, my, f)), (z = blandat(fz + back * (1 - (1 - u) ** 2), mz, f));
        vinkel = f > 0 ? h.vinkel : Math.PI;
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
      if (this.duckar === n) this.sida[n] += klam((n ? N.sida : -N.sida) - this.sida[n], -9 * DT, 9 * DT);
      else this.sida[n] = klam(this.sida[n] + s.x * 5.2 * DT * +(this.lage === 'springer'), n ? -N.inat : -N.sida, n ? N.sida : N.inat);
      if (this.luft[n] >= 0) this.luft[n] += DT;
      if (this.luft[n] > N.hopp[1]) this.luft[n] = -1;
      if (s.hopp > 0 && this.luft[n] < 0 && this.lage === 'springer') this.hoppa(n, h, i);
      if (this.lage === 'springer' && s.formaga > 0) this.tryck(n, h, i);
      if (n) this.hall(s.hallerFormaga);
      x = hem + this.sida[n];
      y = Math.max(this.hojd(n), this.stocken(n));
      if (this.lage === 'dyker') {
        // Det sista språnget: en lång båge under stammen, med en kullerbytta på slutet.
        const f = klam(this.tid / N.dyker, 0, 1);
        y = fy * (1 - f) ** 2 + Math.sin(f * Math.PI) * 0.9;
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
    if (this.bytet === n) (this.undan = 0), this.ihopMed(n, i);
  }
  private tryck(n: number, h: HundLage, i: H) {
    h.antalFormaga++;
    if (this.bytet >= 0 && this.bytet !== n && !this.upp[this.nu]) return void (this.sparat = this.nu);
    if (this.bytet === n) (this.undan = 0), this.ihopMed(n, i);
    const k = this.nasta('faglar'), q = this.d.trad[k], latt = this.latt(k);
    // Fåglarna hör henne på långt håll, men först när de har satt sig.
    if (n || !q || this.upp[k] > 0) return;
    const bort = this.z - q.z;
    if (bort > N.horn[0] / latt && bort < N.horn[1] * latt && this.fall[k] >= 0.6 / latt) this.skram(k, i);
  }
  /** Lockade den ena och hoppade den andra undan på en gång? Med datorn räknas det när spelaren gör sin del just när gapet är som störst, och då gör datorns hund sin i samma ögonblick. */
  private ihopMed(n: number, i: H) {
    const k = this.nu, q = this.d.trad[k], van = (1 - i) as H;
    if (this.dubbel === k || this.duckar >= 0 || !dubbelt(this.v, i, this.lockade - this.undan, (this.z - q.z - N.gap.slag) / Math.max(4, this.fart))) return;
    this.dubbel = k;
    if (this.bytet !== n) this.luft[1 - n] < 0 && this.hoppa(1 - n, this.v.hundar[van], van);
    else if (!this.upp[k]) this.locka(k, van);
    this.bygg.hand('dubbel', this.mitt, 3.2, this.z + this.avst - 3.4);
  }
  /** Något får den att vackla. Den tappar fart och hamnar längre bak, och sedan ryter den och tar in på dem igen. */
  private vacklar(k: number) {
    const { typ } = this.d.trad[k], ner = this.dubbel === k, tid = typ === 'glod' || typ === 'jatten' ? 0 : ner ? N.snubbel.ramlar : N.snubbel[typ];
    if (this.snubblat[k] || !tid) return;
    this.snubblat[k] = true;
    // I ett hugg har den redan ny fart, och stocken före ett kast vill den ha i munnen.
    if (this.bytet >= 0 || this.d.trad[k + 1]?.typ === 'kast') return;
    this.snubbel = Math.max(this.snubbel, tid);
    this.snubblade = k;
    this.ramlar = ner;
    this.bygg.hand(ner ? 'dino:ramlar' : 'dino:vacklar', this.mitt, 1, this.z + this.avst, undefined, k);
  }
  /** Vännen har fått den att titta åt sitt håll, och käkarna slår ihop i luften. */
  private locka(k: number, i: H) {
    const h = this.v.hundar[i];
    this.upp[k] = 0.01;
    this.lockade = 0;
    this.bygg.hand('dino:lockar', h.x, 1.2, h.z, i, this.nr(i));
    this.ihopMed(this.nr(i), i);
    this.bygg.framsteg();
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
    if (!this.haller && nere && this.tryckt[1] < 2 * this.latt() && bort < N.tag[0] * this.latt() && bort > -N.tag[1] * this.latt()) {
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
      if (nar(N.ryter[0])) this.bygg.hand('dino:vral', this.mitt, 5, d.start + 12);
      if (nar(N.vander[0] + 0.35)) this.bygg.hand('dino:kliver', this.mitt, 0.4, d.start + 10);
      this.avst = 9 + (N.avst - 9) * mjuk(klam(this.tid / N.reser, 0, 1));
      if (this.tid >= N.reser) this.ivag(N.fart[0]);
      return;
    }
    if (this.lage === 'slukar') return this.sluka(nar);
    if (this.lage === 'dyker') {
      const f = klam(this.tid / N.dyker, 0, 1), k = trad.length - 1;
      this.z = this.zMiss + (d.ut - this.zMiss) * (1 - (1 - f) ** 1.5);
      this.avst += (trad[k].z + 5 - this.z - this.avst) * Math.min(1, 5 * DT);
      // Den slår i precis bakom svansarna, aldrig förrän de är under.
      this.fall[k] = N.vantar + (1 - N.vantar) * klam((f - 0.4) / 0.13, 0, 1) ** 2;
      if (nar(N.dyker * 0.53)) this.bygg.hand('dino:jatten', 0, 1, trad[k].z), this.jatten.form.setEnabled(true);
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
    const [f0, f1] = N.fart, hugger = this.bytet >= 0 ? this.fall[this.nu] * (1 - this.upp[this.nu]) : 0, k = this.nu, q = trad[k], vill = (f0 + ((f1 - f0) * k) / (trad.length - 1)) / (0.55 + 0.45 * this.latt());
    this.fart += (vill - this.fart) * Math.min(1, 2.6 * DT);
    this.z -= this.fart * DT;
    this.lockade += DT;
    this.undan += DT;
    // Den tar in på dem hela vägen, och i ett hugg är den alldeles bakom. När den vacklar tappar den det mesta av farten.
    const B = N.snubbel;
    if (hugger) this.snubbel = 0;
    if (this.snubbel > 0 && (this.snubbel = Math.max(0, this.snubbel - DT)) === 0) this.bygg.hand('dino:ikapp', this.mitt, 4, this.z + this.avst);
    const dit = Math.max(N.gap.minst, N.avst - N.tarIn * (k / (trad.length - 1)) - N.gap.fram * hugger) + (this.snubbel > 0 ? (this.ramlar ? B.ramlarBort : B.bort) : 0);
    this.avst += Math.min(B.bromsar * this.fart * DT, (dit - this.avst) * Math.min(1, (hugger ? 3.4 : this.snubbel > 0 ? 3 : B.ikapp) * DT));
    trad.forEach((t, m) => { if (this.klart[m] && (t.typ === 'stock' || t.typ === 'lian' || t.typ === 'kast') && this.z + this.avst < t.z + (t.typ === 'kast' ? 2.6 : 3.4)) this.vacklar(m); });
    trad.forEach((t, m) => {
      const bort = this.z - t.z, fore2 = this.fall[m];
      if (t.typ === 'glod') return;
      if (t.typ === 'gap') {
        // Ett hugg i taget. Den siktar, öppnar gapet och slår till.
        if (m !== k || bort > N.gap.siktar * this.latt()) return;
        if (!fore2) this.bygg.hand('dino:siktar', d.spar[t.pa === 'stor' ? 1 : 0], 3, this.z + this.avst, undefined, t.pa === 'stor' ? 1 : 0);
        this.fall[m] = Math.max(fore2, klam(1 - bort / (N.gap.siktar * this.latt()), 0.01, 1));
        // Gapet är som störst och det blänker i tänderna. Det är ögonblicket för en dubbelträff.
        const kvar = bort - N.gap.slag - INST.dubbel.syns * this.fart;
        if (kvar <= 0 && kvar + this.fart * DT > 0) this.bygg.hand('glimt', this.mitt + (this.bytet ? 1.3 : -1.3), 2.6, this.z + this.avst - 4.4);
        if (this.sparat === m && this.lockas) this.locka(m, t.pa === 'stor' ? this.liten : this.stor);
        if (this.upp[m]) this.upp[m] = Math.min(1, this.upp[m] + DT / N.gap.vander);
        return;
      }
      if (t.typ === 'kast') {
        if (!fore2 && bort > N.kast.fran) return;
        if (!fore2) this.bygg.hand('dino:slanger', this.mitt, 4, this.z + this.avst - 3, undefined, m);
        this.fall[m] = Math.max(fore2, klam((N.kast.fran - bort) / (N.kast.fran - N.kast.slar), 0.01, 1));
        if (fore2 < 1 && this.fall[m] >= 1) this.bygg.hand('dino:dunsar', this.mitt, 0.4, this.rullar(m), undefined, m);
        return;
      }
      if (fore2 || bort < N.faller[0]) {
        if (!fore2) this.bygg.hand(t.typ === 'faglar' ? 'dino:satter' : 'dino:knaket', t.typ === 'faglar' ? 3 : -8, 5, t.z, undefined, m);
        // De knakar till långt fram och slår i precis framför hundarna. Jätten väntar in dem, så att det alltid är i sista sekunden.
        this.fall[m] = Math.max(fore2, t.typ === 'jatten' ? klam((1 - (bort - 1) / N.faller[0]) * N.vantar, 0.01, N.vantar) : klam((N.faller[0] - bort) / (N.faller[0] - N.faller[1]), 0.01, 1));
        if (fore2 < 1 && this.fall[m] >= 1) this.bygg.hand('dino:dunsar', this.d.spar[1], 0.4, t.z, undefined, m);
      }
      // Så snart svansarna är förbi släpper den stora, och då slår stammen ner framför tyrannosaurien.
      if (t.typ === 'lian') this.upp[m] = klam(this.upp[m] + ((this.klart[m] ? bort > -B.slapp : m === k && (this.haller || (this.sjalv(m) && bort < 5))) ? DT / N.lyfter : -DT / (this.klart[m] ? B.slar : 0.7)), 0, 1);
      if (t.typ === 'faglar' && this.upp[m] && (this.upp[m] = klam(this.upp[m] + DT / N.lyfter, 0, 1)) >= 1) this.vacklar(m);
    });
    if (!q) return;
    const bort = this.z - q.z, hopp = q.typ === 'stock' || q.typ === 'jatten' || q.typ === 'kast';
    // Den som har blivit uppäten gång på gång får hjälp av sig själv, utan att det syns.
    if (this.sjalv()) {
      if (hopp && bort < 3.4) this.luft.forEach((t, n) => { const i = (n ? this.stor : this.liten); if (t < 0) this.hoppa(n, v.hundar[i], i); });
      if (q.typ === 'faglar' && bort < 4.4 && !this.upp[k]) this.skram(k);
      if (q.typ === 'gap' && bort < 4 && !this.upp[k]) this.locka(k, q.pa === 'stor' ? this.liten : this.stor);
      if (q.typ === 'glod' && bort < 5) this.sida.forEach((s, n) => { this.sida[n] += klam(this.vidGloden(n, q).vill - s, -5 * DT, 5 * DT); });
    }
    if (q.typ === 'gap') {
      // Den hund som datorn spelar kastar sig undan själv om ingen lockar. Annars blir den uppäten fast spelaren inte hann förstå. Då vacklar tyrannosaurien inte.
      const n = q.pa === 'stor' ? 1 : 0, i = n ? this.stor : this.liten;
      if (!this.upp[k] && bort < N.gap.duckar && v.auto[i] && v.auto.filter(Boolean).length === 1) {
        this.duckar = n;
        this.snubblat[k] = true;
        this.upp[k] = 0.01;
        this.bygg.hand('dino:duckar', v.hundar[i].x, 0.8, v.hundar[i].z, i, n);
        if (this.luft[n] < 0) this.hoppa(n, v.hundar[i], i);
      }
      if (this.upp[k] >= 1 || (bort <= 0 && this.upp[k])) return this.forbi(k);
      return bort <= 0 ? this.miss(k, q.pa === 'stor' ? 1 : 0) : undefined;
    }
    if (q.typ === 'glod') {
      // Den som är precis för sen får en tiondel till.
      if (bort < -q.langd) return this.forbi(k);
      return bort < -0.9 && this.sida.some((_s, n) => !this.vidGloden(n, q).fri) ? this.miss(k, this.vidGloden(0, q).fri ? 1 : 0) : undefined;
    }
    if (bort > (q.typ === 'jatten' ? 1.6 : hopp ? N.over.sist[0] : N.over.under)) return;
    // Tassarna måste vara i luften när de är framme. Den som är precis för sen får en tiondel till, men aldrig så att nosen går in i stocken.
    if (hopp ? this.luft.every((t, n) => t >= 0 && (q.typ === 'jatten' || this.hojd(n) > 0.2)) : this.upp[k] > 0.45) return this.forbi(k);
    if (bort > (q.typ === 'jatten' ? 0.7 : N.over.sist[1]) && hopp) return;
    this.miss(k, hopp ? (this.luft[0] >= 0 ? 1 : 0) : q.typ === 'lian' ? 1 : 0);
  }
  private miss(k: number, forst: 0 | 1) {
    this.forst = forst;
    this.missar[k]++;
    this.tagna++;
    this.zMiss = this.z;
    this.fart = 0;
    this.v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; });
    this.haller = false;
    this.snubbel = 0;
    this.duckar = -1;
    this.byt('slukar');
    this.bygg.hand('dino:krock', this.d.spar[1], 1, this.z, undefined, k);
  }
  /** Hugget, sväljningen, gapet mot kameran, och så allt från början. */
  private sluka(nar: (t: number) => boolean) {
    const t = this.tid;
    if (t < S.svart) this.avst += (S.nara - this.avst) * Math.min(1, 7 * DT);
    for (const n of [0, 1]) {
      if (nar(this.tas(n))) this.bygg.hand('dino:nyper', ...this.munnen, n ? this.stor : this.liten, n);
      if (nar(this.tas(n) + S.kast[1])) this.bygg.hand('dino:slukade', ...this.munnen, undefined, this.tagna);
    }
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
    this.snubblat.fill(false);
    this.sparat = this.dubbel = -1;
    this.ramlar = false;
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
    if (q.typ === 'lian' || q.typ === 'faglar') this.upp[k] = Math.max(this.upp[k], 0.6);
    this.bygg.framsteg();
    if (q.typ === 'jatten') {
      this.zMiss = this.z;
      this.v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; });
      this.byt('dyker');
      return this.bygg.hand('dino:dyker', 0, 1, this.z);
    }
    this.bygg.hand('dino:forbi', 0, 1, q.z, undefined, k);
    this.duckar = -1;
    this.nu++;
    // Två hugg i rad: då hinner den inte vackla förrän efter det andra.
    if (q.typ === 'gap' && this.d.trad[k + 1]?.typ !== 'gap') this.vacklar(k);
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
    if (q.typ === 'stock' || q.typ === 'jatten' || q.typ === 'kast') return { ...ut, hopp: +(this.luft[n] < 0 && tid < (q.typ === 'jatten' ? 0.62 : 0.55)), hallerHopp: true };
    // Den väntar tills käkarna är på väg, så att det syns vad den räddar vännen från.
    if (q.typ === 'gap') return { ...ut, formaga: +(this.lockas && this.bytet !== n && bort < N.gap.lockas * 0.48 && this.v.stegNr % 12 === 0) };
    if (q.typ === 'glod') return { ...ut, x: bort < 9 ? this.vidGloden(n, q).hall : ut.x };
    const f = this.nasta('faglar');
    if (!n) return { ...ut, formaga: +(f >= 0 && !this.upp[f] && this.fall[f] >= 0.62 && this.v.stegNr % 12 === 0) };
    if (q.typ !== 'lian') return ut;
    const grip = this.z - this.knopp(k) < N.tag[0] * 0.8;
    return { ...ut, formaga: +(grip && !this.haller && this.v.stegNr % 12 === 0), hallerFormaga: grip };
  }
}

