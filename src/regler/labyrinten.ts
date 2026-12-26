import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import { bort, ga, hjalpen, klam, mjuk, uteMedLyktan, utanforMorkret, type H, type Ljuset, type LyktLage } from './skogsmorker';
import { till, Vagnat, type P2, type Sten } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Den levande labyrinten runt jätteträdet. Häckarna är trädets egna rötter, och det vill se om hundarna håller ihop.
 * Allt som ska röra sig darrar, knakar och glöder först. En häck stängs aldrig om en hund, den knuffar undan den och kittlas. Det finns alltid en väg framåt, och inget är slump.
 *
 * 1. Gångarna: häcken stängs bakom dem, och skallet lyser upp svamparna där vägen går just nu. Tre gånger stängs vägen de såg mitt framför nosen medan en annan öppnar sig, och den sista gången är det en väg som de redan har sett stängas.
 * 2. Rotporten, som den stora håller uppe medan den lilla springer igenom och väcker blomman. Sedan den runda skivan, som vrider sig när båda står rätt.
 * 3. En häck växer upp mellan dem. De öppnar vägen för varandra i tur och ordning, och till sist ihop.
 */
const { steg: DT, skog: { labyrint: L, lykta: { hojd: LYKTHOJD } } } = INST;

// ---------- Banan ----------
/** En häck från a till b. Den som har ett namn lever. undan är hur långt den är från sin plats när den är öppen, och utan det sjunker den ner i jorden. */
export interface Hack { a: P2; b: P2; id?: string; undan?: P2; /** Är den undan från början? */ oppen?: boolean; /** Åt det här hållet knuffar den den som står i vägen. */ knuff?: P2; /** Spärrar vägen redan när den darrar, så att ingen hinner smita igenom. */ snabb?: boolean }
export const TJOCK = 1;
/** Kroppen för en häck. Bilden är lägre: ingen kan hoppa över. */
export const hackblock = ({ a, b }: Hack, topp = 4): Block => ({ x: (a[0] + b[0]) / 2, topp, z: (a[1] + b[1]) / 2, b: Math.hypot(b[0] - a[0], b[1] - a[1]) + TJOCK * 0.6, h: topp + 0.4, d: TJOCK, typ: 'osynlig', vrid: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) });

export type Portnamn = 'port' | 'liten1' | 'stor1' | 'stor2' | 'liten2' | 'slutL' | 'slutS';
export interface Labyrint {
  /** Så här långt är det mörkt. */
  fran: number;
  till: number;
  /** Raderna: ingången, de två raderna häckar och raden med rotporten. */
  rader: [number, number, number, number];
  fasta: Hack[];
  levande: Hack[];
  /** Små svampar längs alla gångar. Bara de längs den rätta vägen svarar på skallet. */
  svampar: P2[];
  /** Lyktan, och numren på krokarna vid porten och i den storas gång. */
  lykta: number;
  krokar: [port: number, ett: number, tva: number];
  portar: Record<Portnamn, Block>;
  /** Det den stora drar i: vid porten, och två i den egna gången. sta är var datorns hund ställer sig. */
  grepp: { id: string; x: number; z: number; sta: P2 }[];
  /** Blommorna: den bakom porten, och tre i den lillas gång. */
  klockor: { p: P2; sta: P2 }[];
  /** Den runda skivan: radien, häcken som följer med och märkena, räknade från mitten. */
  skiva: { x: number; z: number; r: number; ring: number; bitar: number; marken: [P2, P2] };
  /** Gångarna sida vid sida: märkena där de börjar, häcken mellan dem och raderna med portar. */
  gangar: { fran: number; marken: [P2, P2]; a: number; b: number; slut: number; x: number };
}

// ---------- Det som rör sig ----------
export class HackLage {
  /** Hur stängd den är, från 0 till 1, och vart den är på väg. */
  uppe: number;
  mal: 0 | 1;
  /** Sekunder kvar av varningen, och sekunder sedan den stod stilla. */
  darrar = 0;
  tid = 99;
  readonly block: Block;
  private form: Kroppen;
  private kittlar = 0;
  constructor(readonly d: Hack, bygg: Byggare) {
    this.uppe = this.mal = d.oppen ? 0 : 1;
    this.block = hackblock(d);
    this.form = bygg.block(this.block);
    this.form.form.setEnabled(!d.oppen);
  }
  get stangd() {
    return !this.borta && (this.mal ? this.uppe > 0.3 || this.spand : this.uppe > 0.2);
  }
  /** En snabb häck spärrar vägen så snart ingen står mitt i den. */
  private spand = false;
  /** Har den sjunkit ner i jorden för gott? */
  borta = false;
  bort() {
    this.borta = true;
    this.form.form.setEnabled(false);
  }
  get rorSig() {
    return this.darrar > 0 || this.uppe !== this.mal;
  }
  ror(mal: 0 | 1, bygg: Byggare, varning: number = L.darrar) {
    if (this.mal === mal) return;
    Object.assign(this, { mal, darrar: varning, tid: 0, spand: false });
    bygg.framsteg();
    bygg.hand('skog:hack-darrar', this.block.x, 1, this.block.z, undefined, mal);
  }
  /** Utan varning och utan att någon ser det. */
  satt(mal: 0 | 1) {
    Object.assign(this, { mal, uppe: mal, darrar: 0, tid: 99, spand: false });
    this.form.form.setEnabled(!!mal);
  }
  steg(v: Varld, bygg: Byggare, lykta: LyktLage) {
    if (this.borta) return;
    this.tid += DT;
    this.kittlar -= DT;
    if (this.darrar > 0) {
      if ((this.darrar -= DT) <= 0) bygg.hand(this.mal ? 'skog:hack-stanger' : 'skog:hack-oppnar', this.block.x, 0.8, this.block.z);
      if (this.mal && this.d.snabb && !this.spand) (this.spand = !this.knuffar(v, bygg, lykta)), this.form.form.setEnabled(this.stangd);
      return;
    }
    if (this.uppe === this.mal) return;
    const tak = this.mal && !this.spand && this.knuffar(v, bygg, lykta) ? 0.28 : 1;
    this.uppe = this.mal ? Math.min(Math.max(tak, this.uppe), this.uppe + DT / L.ror) : Math.max(0, this.uppe - DT / L.ror);
    if (this.uppe === this.mal) bygg.hand('skog:hack-framme', this.block.x, 0.3, this.block.z, undefined, this.mal);
    this.form.form.setEnabled(this.stangd);
  }
  /** Den som står i vägen knuffas undan. Svarar om någon gör det. */
  private knuffar(v: Varld, bygg: Byggare, lykta: LyktLage) {
    const { block: b, d } = this, c = Math.cos(b.vrid!), s = Math.sin(b.vrid!);
    let nagon = false;
    // Åt sidan, bort från häckens mitt, om inget annat är sagt.
    const ut = (x: number, z: number): P2 => { if (d.knuff) return d.knuff; const sida = Math.sign((x - b.x) * s + (z - b.z) * c) || 1; return [s * sida, c * sida]; };
    v.hundar.forEach((h, i) => {
      if (h.bubbla || h.ombord || till(b, h.x, h.z) > v.typer[i].kropp.radie + 0.05) return;
      const [x, z] = ut(h.x, h.z);
      bygg.skjuts(i as H, x * L.knuff, z * L.knuff);
      nagon = true;
      if (this.kittlar <= 0) (this.kittlar = 1.2), bygg.hand('skog:kittlar', h.x, h.y + 0.6, h.z, i);
    });
    if (lykta.lage === 'star' && till(b, lykta.star[0], lykta.star[2]) < 0.45) {
      const [x, z] = ut(lykta.star[0], lykta.star[2]);
      lykta.star = [lykta.star[0] + x * 0.04, lykta.star[1], lykta.star[2] + z * 0.04];
      nagon = true;
    }
    return nagon;
  }
}

/** En port av rötter som håller om varandra. kvar är hur länge den står öppen när ingen håller i den, och Infinity är för alltid. */
export class RotportLage {
  oppen = 0;
  kvar = 0;
  /** Sekunder sedan den fick ett ryck av ett skall som inte räckte. */
  ryck = 9;
  private form: Kroppen;
  private nyss = false;
  /** hem är den som inte har något bakom porten att göra förrän den är öppen för gott, och som därför alltid knuffas ut igen. */
  constructor(readonly block: Block, readonly namn: string, bygg: Byggare, private hem?: H) {
    this.form = bygg.block(block);
  }
  get stangd() {
    return this.oppen < 0.5;
  }
  get vaken() {
    return this.kvar === Infinity;
  }
  /** Öppen för alltid, utan att någon ser det. */
  satt() {
    this.kvar = Infinity;
    this.oppen = 1;
    this.form.form.setEnabled(false);
  }
  steg(v: Varld, bygg: Byggare, halls: boolean) {
    this.ryck += DT;
    this.kvar = Math.max(0, this.kvar - DT);
    const vill = halls || this.kvar > 0;
    if (vill !== this.nyss) (this.nyss = vill), bygg.hand(vill ? 'skog:rotport-upp' : 'skog:rotport-ner', this.block.x, 1, this.block.z);
    if (vill) this.oppen = Math.min(1, this.oppen + DT / L.port);
    else if (this.oppen > 0) {
      // Står någon under den väntar den, och knuffar dit den hunden är på väg.
      const { block: b } = this;
      let tak = 0;
      v.hundar.forEach((h, i) => {
        if (h.bubbla || till(b, h.x, h.z) > v.typer[i].kropp.radie + 0.05) return;
        b.b < b.d ? bygg.skjuts(i as H, (h.x < b.x + 0.1 ? -1 : 1) * L.knuff, 0) : bygg.skjuts(i as H, 0, (h.z < b.z + 0.1 && i !== this.hem ? -1 : 1) * L.knuff);
        tak = 0.56;
      });
      this.oppen = Math.max(Math.min(tak, this.oppen), this.oppen - DT / L.stanger);
    }
    this.form.form.setEnabled(this.stangd);
  }
}

/** Den runda skivan med sin egen häck. Den vrider sig ett kvarts varv i taget, med hundarna på. */
export class SkivLage {
  /** Åt vilket håll öppningen pekar: 0 är mot kameran och en halv pi åt höger. */
  vinkel = 0;
  varv = 0;
  /** Så länge båda har stått rätt, varningen, och så långt den har vridit sig. */
  still = 0;
  darrar = 0;
  vrider = -1;
  private bitar: Kroppen[] = [];
  constructor(readonly d: Labyrint['skiva'], bygg: Byggare) {
    for (let k = 0; k < d.bitar; k++) this.bitar.push(bygg.block({ x: d.x, topp: 4, z: d.z, b: 2 * d.ring * Math.sin(Math.PI / 16) + 0.3, h: 4.4, d: 0.7, typ: 'osynlig' }));
    this.kroppar();
  }
  /** Mitten av varje bit av häcken: vinkeln runt skivan, räknad från öppningen. */
  bit(k: number) {
    return ((k + 1.5) / (this.d.bitar + 2)) * 2 * Math.PI;
  }
  /** En punkt på skivan, räknad från mitten när den inte har vridit sig. */
  plats([x, z]: P2): P2 {
    const c = Math.cos(this.vinkel), s = Math.sin(this.vinkel);
    return [this.d.x + x * c + z * s, this.d.z - x * s + z * c];
  }
  borta = false;
  /** Häcken runt den sjunker, men skivan ligger kvar. */
  bort() {
    this.borta = true;
    for (const q of this.bitar) q.form.setEnabled(false);
  }
  get stenar(): Sten[] {
    return this.borta ? [] : this.bitar.map((_, k) => { const a = this.vinkel + this.bit(k); return { x: this.d.x + Math.sin(a) * this.d.ring, z: this.d.z + Math.cos(a) * this.d.ring, b: 1.6, d: 0.7, vrid: a }; });
  }
  private kroppar() {
    this.bitar.forEach((q, k) => {
      const a = this.vinkel + this.bit(k), { x, z, ring } = this.d;
      q.form.setTranslation({ x: x + Math.sin(a) * ring, y: 1.8, z: z + Math.cos(a) * ring });
      q.form.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) });
    });
  }
  vrid(v: Varld, bygg: Byggare, lykta: LyktLage, mal: number, tid: number) {
    const fore = this.vinkel;
    this.vrider = Math.min(1, this.vrider + DT / tid);
    this.vinkel = this.fran + (mal - this.fran) * mjuk(this.vrider);
    const d = this.vinkel - fore, med = (x: number, z: number): P2 => { const c = Math.cos(d), s = Math.sin(d), px = x - this.d.x, pz = z - this.d.z; return [this.d.x + px * c + pz * s, this.d.z - px * s + pz * c]; };
    v.hundar.forEach((h, i) => {
      if (h.bubbla || bort(h, this.d.x, this.d.z) > this.d.ring) return;
      const [x, z] = med(h.x, h.z);
      bygg.skjuts(i as H, (x - h.x) / DT, (z - h.z) / DT);
      h.vinkel += d;
    });
    if (lykta.lage === 'star' && Math.hypot(lykta.star[0] - this.d.x, lykta.star[2] - this.d.z) < this.d.r) { const [x, z] = med(lykta.star[0], lykta.star[2]); lykta.star = [x, lykta.star[1], z]; }
    this.kroppar();
  }
  fran = 0;
  satt(vinkel: number, varv: number) {
    Object.assign(this, { vinkel, varv, fran: vinkel, vrider: -1 });
    this.kroppar();
  }
}

// ---------- Hela labyrinten ----------
export class LabyrintLage {
  readonly hack: Record<string, HackLage> = {};
  readonly port: Record<Portnamn, RotportLage>;
  readonly skiva: SkivLage;
  /** Svamparna som svarade på det senaste skallet. */
  readonly ratta: boolean[];
  /** Alla är framme i mitten, och labyrinten har stängts bakom dem. */
  klar = false;
  /** Den lilla och den stora är i var sin gång. */
  delat = false;
  /** Eldflugorna visar vägen, för den som har letat länge. */
  visar = false;
  /** Hur många gånger porten har hunnit stängas framför den stora. */
  miss = 0;
  readonly nat: Vagnat;
  /** Häckarna som alltid står kvar, tills trädet vaknar. */
  readonly fasta: Block[];
  private kroppar: Kroppen[];
  /** Har alla häckar sjunkit ner och slagit ut i blom? */
  sjunkna = false;
  private still = 0;
  private narmast = 999;
  private narLange: [number, number] = [0, 0];
  private hann = false;
  /** Hur många gånger vägen har bytts, av tre. */
  bytt = 0;

  constructor(readonly d: Labyrint, private v: Varld, private bygg: Byggare, readonly ljus: Ljuset, private sk: H, private kl: H, private fast: () => Sten[], private framme: () => boolean) {
    this.fasta = d.fasta.map((q) => hackblock(q));
    this.kroppar = this.fasta.map((b) => bygg.block(b));
    for (const q of d.levande) this.hack[q.id!] = new HackLage(q, bygg);
    this.port = Object.fromEntries(Object.entries(d.portar).map(([namn, b]) => [namn, new RotportLage(b, namn as Portnamn, bygg, namn === 'port' ? kl : undefined)])) as Record<Portnamn, RotportLage>;
    this.skiva = new SkivLage(d.skiva, bygg);
    this.ratta = d.svampar.map(() => false);
    this.nat = new Vagnat(-12.5, 12.5, d.fran + 4, d.till, () => this.hinder(), () => this.nyckel());
    if (bygg.lost('labyrinten')) this.oppna();
  }
  /** Allt är löst, och häckarna har sjunkit ner. */
  private oppna() {
    this.klar = true;
    this.skiva.satt(Math.PI, 2);
    this.skiva.bort();
    for (const q of Object.values(this.hack)) q.satt(0);
    for (const q of Object.values(this.port)) q.satt();
    const { slut } = this.d.gangar;
    Object.assign(this.lykta, { vack: true, tand: 1, lage: 'star', krok: -1, star: [1.4, LYKTHOJD, slut - 2.6], fran: [1.4, LYKTHOJD, slut - 2.6] });
  }
  /** Trädet har vaknat. Häckarna är blomrabatter nu, och det går att gå var som helst. */
  sjunk() {
    this.sjunkna = true;
    for (const q of this.kroppar) q.form.setEnabled(false);
    for (const q of Object.values(this.hack)) q.bort();
    for (const q of Object.values(this.port)) q.satt();
    this.skiva.bort();
  }

  // ---------- Vad andra frågar ----------
  get lykta() {
    return this.ljus.lyktor[this.d.lykta];
  }
  krok(n: 0 | 1 | 2) {
    return this.lykta.d.krokar[this.d.krokar[n]];
  }
  /** Har häcken stängts bakom dem? */
  get inne() {
    return !!this.hack.bakom.mal;
  }
  /** Allt som står i vägen just nu, sett uppifrån. */
  hinder(): Sten[] {
    return [...this.fast(), ...this.vaggar()];
  }
  /** Häckarna och portarna, utan stenarna och träden. */
  vaggar(): Sten[] {
    return this.sjunkna ? [] : [...this.fasta, ...Object.values(this.hack).filter((q) => q.stangd || q.mal).map((q) => q.block), ...Object.values(this.port).filter((q) => q.stangd).map((q) => q.block), ...this.skiva.stenar];
  }
  private nyckel() {
    let n = '';
    for (const k in this.hack) n += +(this.hack[k].stangd || !!this.hack[k].mal);
    for (const k in this.port) n += +this.port[k as Portnamn].stangd;
    return `${n}${+this.sjunkna}${Math.round(this.skiva.vinkel * 8)}`;
  }
  /** Ligger lyktan i eller bakom den här raden? */
  private forbi(z: number) {
    const { hundar } = this.v, q = this.lykta;
    return hundar.every((h) => h.z < z && !h.bubbla) && (q.lage === 'bars' || q.z < z + 0.4);
  }
  /** Greppen som gör någon nytta nu, och bara där den stora kan nå dem. */
  grepp() {
    const h = this.v.hundar[this.kl], { gangar: g, rader } = this.d;
    return this.d.grepp.filter((_, n) => (n === 0 ? !this.port.port.vaken && h.z < rader[2] - 0.4 && h.z > rader[3] - 0.3 && Math.abs(h.x) < 4 : n === 1 ? this.delat && !this.port.stor1.vaken && h.z > g.a && h.x > 0 : this.delat && !this.port.slutS.vaken && h.z < g.b + 0.2 && h.x > 0));
  }
  /** Gäller knappen det som den stora ska dra i, och inte lyktan bredvid? */
  vidGrepp(h: HundLage) {
    const [q] = this.grepp(), l = this.lykta;
    if (!q || l.lage === 'bars') return false;
    // Den som redan drar släpper inte för att lyktan svänger förbi, och hänger lyktan på sin krok ska den hänga kvar.
    if (h.fast === q.id || (l.lage === 'hanger' && l.krok === this.d.krokar[this.d.grepp.indexOf(q)])) return true;
    return bort(h, q.x, q.z) < bort(h, l.x, l.z);
  }
  /** Väntar lyktan på att någon ska bära den vidare? */
  get behover() {
    const { lykta: q, port: p, d } = this, n = d.krokar.indexOf(q.krok);
    return !this.klar && (q.lage === 'star' || n < 0 || [p.port.vaken, p.stor1.vaken, p.slutS.vaken][n]);
  }
  /** Krokarna lockar bara till sig lyktan så länge svansen behövs till annat där. */
  krokFri(n: number) {
    const { port: p, d: { krokar } } = this, h = this.v.hundar[this.kl], k = this.lykta.d.krokar[n];
    // Aldrig genom en häck: då hamnar ljuset på andra sidan, och de själva i mörkret.
    if (this.vaggar().some((q) => [0.2, 0.4, 0.6, 0.8].some((f) => till(q, h.x + (k.x - h.x) * f, h.z + (k.z - h.z) * f) <= 0))) return false;
    return n === krokar[0] ? !p.port.vaken : n === krokar[1] ? this.delat && !p.stor1.vaken : n === krokar[2] ? this.delat && !p.slutS.vaken : !this.inne;
  }
  drar(n: 0 | 1 | 2) {
    return this.v.hundar[this.kl].fast === this.d.grepp[n].id;
  }
  /** Märket som den här hunden ska stå på, på skivan. De byter sida efter första varvet. */
  marke(i: H): P2 {
    const { marken } = this.skiva.d, s = i === this.sk ? 0 : 1;
    return this.skiva.plats(marken[this.skiva.varv ? 1 - s : s]);
  }
  /** Väntar blomman på ett skall? */
  vantar(n: number) {
    const e = this.v.hundar[this.sk], k = this.v.hundar[this.kl], { port: p, d: { gangar: g } } = this;
    if (n === 0) return !p.port.vaken && e.z < this.d.rader[3] + 2;
    if (!this.delat) return false;
    return n === 1 ? !p.stor1.vaken && e.z < g.a + 2 : n === 2 ? p.stor1.vaken && k.z > g.b && k.z < g.a && !p.stor2.kvar : !p.slutL.vaken && e.z < g.b + 1;
  }
  /** Hur öppen blomman är. */
  blommar(n: number) {
    const p = [this.port.port, this.port.stor1, this.port.stor2, this.port.slutL][n];
    return +(p.kvar > 0 || p.ryck < 0.9 || this.sjunkna);
  }
  /** Den som är i fel gång, eller vars vän är på andra sidan häcken, bärs till sin egen. */
  utanfor(i: H, p: { x: number; z: number }): [number, number, number] | null {
    // Den stora kom över porten innan den lilla har öppnat den. Därinne kan den inte dra i roten, så den bärs tillbaka. Den lilla också, om lyktan fortfarande sover.
    if ((i === this.kl || !this.lykta.vack) && !this.klar && !this.port.port.vaken && this.port.port.stangd && p.z < this.d.rader[3] - 0.5 && p.z > this.d.gangar.fran) return [0.3, 0, this.d.rader[3] + 1.7];
    // Har skivan vridit sig medan någon var utanför är öppningen på andra sidan. Då bärs den in till sitt märke.
    const { skiva } = this;
    if (this.port.port.vaken && !this.delat && !this.klar && skiva.varv && skiva.vrider < 0 && p.z < this.d.fran && p.z > this.d.gangar.slut && this.nat.langd(p.x, p.z, [skiva.d.x, skiva.d.z]) === null) {
      const [x, z] = this.marke(i);
      return [x, 0, z];
    }
    if (!this.delat || this.port.slutS.oppen > 0.5) return null;
    const { gangar: g } = this.d, s = i === this.sk ? -1 : 1, h = this.v.hundar[i];
    if (p.z > g.fran || p.z < g.slut || Math.sign(p.x) === s) return null;
    // Aldrig förbi en port som är stängd för den.
    const z = klam(h.z, g.slut + 1.4, g.marken[0][1]);
    return [s * g.x, 0, z];
  }

  // ---------- Vad som händer ----------
  skall(h: HundLage, i: H) {
    if (!this.framme() || this.klar || h.z > this.d.fran + 6) return;
    const { lykta: q, d, port: p } = this;
    if (!q.vack && bort(h, q.x, q.z) < INST.forma.radie) (q.vack = true), this.bygg.framsteg(), this.bygg.hand('skog:tands', q.x, q.y, q.z);
    this.lyser(h);
    const nara = (n: number) => bort(h, ...d.klockor[n].p) < L.hor, hand = (typ: string, n: number) => this.bygg.hand(typ as 'skog:klocka', d.klockor[n].p[0], 1.2, d.klockor[n].p[1], i, n);
    if (this.vantar(0) && nara(0) && h.z < d.rader[3]) return this.oppnar('port', 0, i);
    if (this.vantar(1) && nara(1) && h.z < d.gangar.a) return this.oppnar('stor1', 1, i);
    if (this.vantar(2) && nara(2) && h.z < d.gangar.a) {
      p.stor2.kvar = L.oppen * (1 + (L.lugnare - 1) * hjalpen(this.miss));
      this.hann = false;
      this.bygg.framsteg();
      return hand('skog:klocka', 2);
    }
    if (!this.vantar(3) || !nara(3) || h.z > d.gangar.b) return;
    if (!this.drar(2)) {
      // Det räcker inte med den ena. Porten rycker till på hennes sida.
      p.slutL.ryck = 0;
      return hand('skog:klocka-somnar', 3);
    }
    // Porten bakom den stora står också öppen nu, om lyktan är kvar på andra sidan.
    p.slutS.kvar = p.stor2.kvar = Infinity;
    this.oppnar('slutL', 3, i);
    this.hack.mitt.ror(0, this.bygg, 0.35);
  }
  private oppnar(namn: Portnamn, n: number, i: H) {
    this.port[namn].kvar = Infinity;
    this.bygg.framsteg();
    const [x, z] = this.d.klockor[n].p;
    this.bygg.hand('skog:klocka', x, 1.2, z, i, n);
  }
  /** Skallet lyser upp svamparna längs den rätta vägen, från hunden och framåt. */
  private lyser(h: HundLage) {
    const mal = this.slut(), vag = [[h.x, h.z] as P2, ...this.nat.vagen(h.x, h.z, mal)];
    this.d.svampar.forEach(([x, z], n) => (this.ratta[n] = vag.some(([a, b]) => Math.hypot(a - x, b - z) < 1.75)));
  }
  /** Dit de är på väg i den här delen. */
  slut(): P2 {
    const { rader, skiva, gangar } = this.d;
    if (!this.port.port.vaken) return [0, rader[3] + 1.6];
    return this.skiva.varv < 2 ? [skiva.x, skiva.z] : [0, gangar.fran - 1.4];
  }

  steg() {
    const { v, bygg, d, hack, port: p, lykta: q } = this, k = v.hundar[this.kl], [r0] = d.rader, g = d.gangar;
    if (this.klar) return this.rorAllt();
    if (!this.inne && this.forbi(r0 - 1.3)) hack.bakom.ror(1, bygg, 0.7);
    // Smet någon ut igen medan den stängdes finns ingen annan väg in. Då ångrar den sig, och stängs när alla är inne.
    else if (this.inne && !hack.bakom.rorSig && (q.z > r0 + TJOCK / 2 || v.hundar.some((h) => !h.bubbla && h.z > r0 + TJOCK / 2))) hack.bakom.ror(0, bygg);
    if (!p.port.vaken) this.byter(), this.inne && this.iGangarna();
    if (p.port.vaken && !this.delat) this.paSkivan();
    if (this.skiva.varv === 2 && !this.delat && this.skiva.vrider < 0) this.delar();
    if (this.delat) {
      // Hann den stora inte igenom medan porten var öppen? Efter två gånger står den öppen längre, och sedan ännu lite längre för varje gång.
      if (p.stor2.kvar > 0 && k.z < g.b - 0.3) this.hann = true;
      // Kom den stora tillbaka hit efter att den lilla gått vidare finns det ingen kvar som når blomman. Då står porten öppen.
      if (!p.stor2.kvar && k.z > g.b && v.hundar[this.sk].z < g.b - 0.6) p.stor2.kvar = Infinity;
      const fore = p.stor2.kvar;
      // Den som har glömt lyktan på andra sidan ska kunna gå tillbaka.
      if (fore > 0 && fore <= DT && k.z < g.b && q.z > g.b && q.lage !== 'bars') p.stor2.kvar = Infinity;
      else if (fore > 0 && fore <= DT && !this.hann) this.miss++;
      if (p.slutS.vaken && this.forbi(g.slut - 2.2)) this.stangs();
    }
    this.rorAllt();
  }
  private rorAllt() {
    const { v, bygg, port: p, lykta } = this;
    for (const q of Object.values(this.hack)) q.steg(v, bygg, lykta);
    p.port.steg(v, bygg, this.drar(0));
    p.liten1.steg(v, bygg, this.drar(1) || (p.stor1.vaken && v.hundar[this.sk].z > this.d.gangar.a));
    p.liten2.steg(v, bygg, this.drar(2));
    for (const namn of ['stor1', 'stor2', 'slutL', 'slutS'] as const) p[namn].steg(v, bygg, false);
  }
  /** Vägen de såg stängs mitt framför nosen, och en annan öppnar sig. Tre gånger, och alltid så att båda är på samma sida. */
  private byter() {
    const { bygg, hack: { lur1, lur2, lur3, vag1, vag2 }, v: { hundar }, bytt: n, d: { rader: [, r1, r2] } } = this;
    if (n > 2) return;
    const stang = [lur1, lur2, lur3][n], oppna = [vag1, vag2, lur2][n], { x } = stang.block;
    if (stang.mal) {
      // Först när den har stängts öppnar sig nästa, så att man hinner se båda.
      if (stang.uppe > 0.6) oppna.ror(0, bygg), this.bytt++, (this.narmast = 999);
      return;
    }
    const forbi = hundar.some((h) => h.z < r1 - 0.6 && (!n || h.x > x));
    // Är någon redan förbi får den vägen vara öppen.
    if (forbi) return void this.bytt++;
    if (hundar.some((h) => !h.bubbla && (n === 0 ? h.z > r1 && h.z < this.d.rader[0] && h.x > x - 1.9 : n === 1 ? h.z < r1 - 0.2 && h.z > r2 && h.x < x : h.z < r2 && h.x > x - 3.2))) stang.ror(1, bygg, L.snabb);
  }
  /** Den som har letat länge får hjälp: först av eldflugor, och sedan av en genväg. */
  private iGangarna() {
    const { v, bygg, hack } = this, { hundar } = v;
    if (v.stegNr % 12 === 0) {
      const mal = this.slut(), nu = Math.min(...hundar.map((h) => (this.nat.inne(h.x, h.z) ? this.nat.langd(h.x, h.z, mal) ?? 999 : 999)));
      if (nu < this.narmast - 2.5) (this.narmast = nu), bygg.framsteg();
      if (nu < 4 && this.visar) this.visar = false;
    }
    const lange = v.utanFramsteg;
    if (!this.visar && lange > L.visar) (this.visar = true), bygg.hand('skog:visar', hundar[this.sk].x, 1.4, hundar[this.sk].z);
    if (lange < 1) this.visar = false;
    if (lange > L.genvag && hack.genvag.mal) hack.genvag.ror(0, bygg), (this.bytt = 3);
  }
  /** Skivan vrider sig när båda står på sina märken. Efter första varvet har märkena bytt sida. */
  private paSkivan() {
    const { v, bygg, skiva: s, lykta: q } = this, vid = ([0, 1] as const).every((i) => { const h = v.hundar[i]; return !h.bubbla && bort(h, ...this.marke(i)) < 0.75; });
    if (s.vrider >= 0) {
      s.vrid(v, bygg, q, ((s.varv + 1) * Math.PI) / 2, L.skiva.vrider);
      if (s.vrider < 1) return;
      s.satt(((s.varv + 1) * Math.PI) / 2, s.varv + 1);
      bygg.framsteg();
      return bygg.hand('skog:skiva-framme', s.d.x, 0.4, s.d.z, undefined, s.varv);
    }
    if (s.varv >= 2) return;
    if (s.darrar > 0) {
      if ((s.darrar -= DT) <= 0) Object.assign(s, { vrider: 0, fran: s.vinkel }), bygg.hand('skog:skiva', s.d.x, 0.4, s.d.z, undefined, s.varv);
      return;
    }
    const med = q.lage === 'bars' || Math.hypot(q.x - s.d.x, q.z - s.d.z) < s.d.ring - 0.4;
    s.still = vid && med ? s.still + DT : 0;
    if (s.still > L.skiva.still) (s.still = 0), (s.darrar = L.skiva.darrar), bygg.framsteg(), bygg.hand('skog:skiva-darrar', s.d.x, 0.4, s.d.z);
  }
  /** Är lyktan med dem förbi häcken som stängs? Annars måste den stora hämta den först. */
  private get rattLykta() {
    return this.lykta.lage === 'bars' || this.lykta.z < this.d.gangar.fran - 0.5;
  }
  /** När de står på var sitt märke stängs vägen tillbaka, och häcken växer upp mellan dem. */
  private delar() {
    const { v, bygg, d: { gangar: g }, lykta: q, hack: { mitt, dorr }, rattLykta } = this, sida = (i: H) => (i === this.sk ? -1 : 1);
    const ratt = rattLykta && ([0, 1] as const).every((i) => { const h = v.hundar[i]; return !h.bubbla && h.z < g.fran - 0.3 && h.x * sida(i) > 0.9; });
    if (!mitt.mal) {
      const pa = ratt && mitt.uppe <= 0 && ([0, 1] as const).every((i) => { const [x, z] = g.marken[i === this.sk ? 0 : 1], h = v.hundar[i]; return bort(h, x, z) < 0.8; });
      this.still = pa ? this.still + DT : 0;
      if (this.still > L.skiva.still) {
        this.still = 0;
        mitt.ror(1, bygg);
        dorr.ror(1, bygg);
        // Står lyktan i vägen, eller på den lillas sida, puffar häcken över den till den som kan bära den.
        if (q.lage !== 'bars' && q.x < 1.3) Object.assign(q, { tid: 0, fran: [q.x, q.y, q.z], star: [1.6, q.star[1], q.star[2]] });
      }
    } else if (mitt.darrar <= 0 && mitt.uppe < 0.28 && !ratt) {
      // De hann byta plats. Den lugnar sig och väntar tills de står rätt igen.
      mitt.ror(0, bygg, 0.05);
      dorr.ror(0, bygg, 0.05);
    } else if (mitt.uppe >= 0.28 && dorr.uppe >= 0.28) this.delat = true;
  }
  /** Hela labyrinten stängs bakom dem. */
  private stangs() {
    this.klar = true;
    this.delat = false;
    this.bygg.framsteg();
    this.hack.sist.ror(1, this.bygg, 0.4);
    this.bygg.hand('skog:mitten', 0, 1, this.d.gangar.slut);
  }

  // ---------- Datorns hund ----------
  /** Dit var och en ska. Datorns hund och tassarna på marken läser samma svar. */
  mal(i: H): Mal {
    const { v, lykta: q, d, port: p } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], g = d.gangar, liten = i === this.sk, stilla = { x: h.x, z: h.z, nara: 1 };
    if (this.klar) return { x: liten ? -1.4 : 1.4, z: g.slut - 3.4, nara: 0.5 };
    const hamta = (): Mal => (q.lage === 'hanger' ? { x: q.x + (q.x > 0 ? 0.3 : -0.3), z: q.z + 0.9, nara: 0.9, gor: 'hall' } : { x: q.x, z: q.z, nara: 1.5, gor: 'hall' });
    const dra = (n: 0 | 1 | 2): Mal => ({ x: d.grepp[n].sta[0], z: d.grepp[n].sta[1], nara: 0.45, gor: 'hall' }), upp = (n: 0 | 1 | 2): Mal => { const k = this.krok(n); return { x: k.x + 0.5, z: k.z + 0.7, nara: 0.5 }; };
    const hanger = (n: 0 | 1 | 2) => q.lage === 'hanger' && q.krok === d.krokar[n];
    if (!p.port.vaken) {
      if (!liten) return q.lage === 'bars' ? upp(0) : hanger(0) ? dra(0) : hamta();
      if (!q.vack) return { x: q.x - 1.7, z: q.z + 0.6, nara: 0.8, gor: 'skall' };
      if (hanger(0)) return p.port.oppen > 0.6 || h.z < d.rader[3] ? { x: d.klockor[0].sta[0], z: d.klockor[0].sta[1], nara: 0.7, gor: h.z < d.rader[3] - 0.3 ? 'skall' : undefined } : { x: -0.2, z: d.rader[3] + 1.7, nara: 0.4 };
      if (q.lage !== 'bars') return { x: q.x - 1.3, z: q.z + 0.5, nara: 0.7 };
      if (bort(h, q.x, q.z) > 4.6) return { x: q.x, z: q.z, nara: 1.6 };
      const mot: P2 = [-0.2, d.rader[3] + 1.7], k = v.hundar[this.kl], [x, z] = this.nat.vagen(k.x, k.z, mot)[8] ?? mot;
      return { x, z, nara: 0.5 };
    }
    if (this.skiva.varv < 2) {
      if (!liten && q.lage !== 'bars') return hamta();
      if (liten && bort(h, d.skiva.x, d.skiva.z) > d.skiva.ring && h.z < d.rader[3] && bort(van, d.skiva.x, d.skiva.z) > d.skiva.ring && q.lage !== 'bars') return stilla;
      const [x, z] = this.marke(i);
      return { x, z, nara: 0.3 };
    }
    if (!this.delat) {
      if (!liten && !this.rattLykta) return hamta();
      const [x, z] = g.marken[liten ? 0 : 1];
      return { x, z, nara: 0.3 };
    }
    const s = liten ? -1 : 1, fore = (rad: number): Mal => ({ x: s * g.x, z: rad + 1.5, nara: 0.35 });
    if (!liten) {
      if (p.slutS.vaken) return q.lage !== 'bars' ? hamta() : { x: 1.4, z: g.slut - 3.4, nara: 0.5 };
      if (h.z > g.a) return !p.stor1.vaken ? (q.lage === 'bars' ? upp(1) : hanger(1) || (q.lage === 'star' && q.z < g.a + 2.5) ? dra(1) : hamta()) : q.lage !== 'bars' ? hamta() : { x: g.x, z: g.a - 1.8, nara: 0.4 };
      // Hänger lyktan redan på andra sidan porten går den dit utan den.
      if (h.z > g.b) return q.lage !== 'bars' && q.z > g.b ? hamta() : p.stor2.oppen > 0.5 && p.stor2.kvar > 0.5 ? { x: g.x, z: g.b - 1.5, nara: 0.4 } : fore(g.b);
      return q.lage === 'bars' ? upp(2) : q.z > g.b ? p.stor2.oppen > 0.5 ? hamta() : { x: g.x, z: g.b - 1.5, nara: 0.5 } : dra(2);
    }
    const klocka = (n: number, gor = true): Mal => ({ x: d.klockor[n].sta[0], z: d.klockor[n].sta[1], nara: 0.5, gor: gor ? 'skall' : undefined });
    if (p.slutL.vaken) return { x: -1.4, z: g.slut - 3.4, nara: 0.5 };
    if (h.z > g.a) return p.liten1.oppen > 0.6 ? klocka(1, false) : fore(g.a);
    if (!p.stor1.vaken) return klocka(1);
    if (h.z > g.b) {
      const k = v.hundar[this.kl];
      if (p.liten2.oppen > 0.6) return klocka(3, false);
      if (this.vantar(2)) return klocka(2, (q.lage === 'bars' || q.z < g.b) && k.z < g.a - 0.6 && k.z > g.b && k.z < g.b + 2.6);
      if (k.z < g.b && q.z > g.b && q.lage !== 'bars') return klocka(2);
      return fore(g.b);
    }
    return klocka(3, this.drar(2));
  }
  /** Datorns hund härinne. Med en spelare väntar den in den, och bär lyktan dit spelaren går. */
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const { v, lykta: q, d } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1], bars = q.lage === 'bars' && i === this.kl;
    if (this.klar) return null;
    if (i === this.kl && this.framme() && (h.z > d.fran + 2.4 || uteMedLyktan(q, d.fran + 2.4)) && !h.ombord && !h.bubbla) { const ut = utanforMorkret(v, i, q, d.fran + 2.4, s, ledare); if (ut) return ut; }
    if (!this.framme() || h.ombord || h.bubbla || h.z > d.fran + 2.4) return bars ? { ...s, hallerFormaga: true } : null;
    // Spelaren ska hinna se lyktan först.
    this.narLange[i] = van.z < d.fran + 2.4 ? this.narLange[i] + 1 : 0;
    if (!ledare && this.narLange[i] < 80) return { ...s, hallerFormaga: bars };
    if (this.skiva.vrider >= 0) return { ...s, hallerFormaga: bars };
    const mal = this.mal(i), langt = bort(h, mal.x, mal.z), framme = langt < (mal.nara ?? 0.5), igen = v.stegNr % 66 === 0, [r3] = [d.rader[3]];
    if (!ledare) {
      const vandi = (r: number) => bort(van, d.skiva.x, d.skiva.z) < r;
      // Den går aldrig före till ett märke, utan väntar tills spelaren också är där.
      if (this.port.port.vaken && this.skiva.varv < 2 && !vandi(d.skiva.ring) && h.z < r3 - 0.6 && (bars || i === this.sk)) return vantar(h, van, s, bars, bort);
      if (this.skiva.varv === 2 && !this.delat && van.z > d.gangar.fran) return vantar(h, van, s, bars, bort);
      // I gångarna leder spelaren. Den som bär går tätt efter, och hittar själv de sista metrarna.
      if (bars && !this.port.port.vaken && bort(van, mal.x, mal.z) > 4.6) return ga(v, i, this.nat, { x: van.x, z: van.z, nara: 1.9 }, s, true);
    }
    if (i === this.kl) {
      if (mal.gor === 'hall') {
        if (h.fast) return { ...s, hallerFormaga: true };
        return framme ? { ...s, hallerFormaga: true, formaga: v.stegNr % 30 ? 0 : 1 } : ga(v, i, this.nat, mal, s);
      }
      // Framme vid kroken släpper den, och då hänger sig lyktan själv.
      const haller = bars && !(framme && this.vidKrok(mal));
      return framme ? { ...s, hallerFormaga: haller } : ga(v, i, this.nat, mal, s, haller);
    }
    const ut = framme ? s : ga(v, i, this.nat, mal, s);
    if (mal.gor === 'skall' && framme) return { ...ut, formaga: igen || v.stegNr % 66 === 33 ? 1 : 0 };
    // Där gångarna delar sig skäller den, så att svamparna svarar.
    if (!this.port.port.vaken && q.lage === 'bars' && !this.ljus.vagor.length && igen) ut.formaga = 1;
    return ut;
  }
  private vidKrok(m: Mal) {
    return ([0, 1, 2] as const).some((n) => { const k = this.krok(n); return bort(k, m.x, m.z) < 1.2; });
  }
}
/** Står kvar, men följer efter om spelaren går långt bort. */
const vantar = (h: HundLage, van: HundLage, s: Styrning, haller: boolean, langt: typeof bort): Styrning => {
  const d = langt(h, van.x, van.z);
  return d < 3 ? { ...s, hallerFormaga: haller } : { ...s, hallerFormaga: haller, x: ((van.x - h.x) / d) * 0.8, z: ((van.z - h.z) / d) * 0.8 };
};
