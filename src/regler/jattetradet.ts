import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import { StamLage, vridTill, type P3, type Stam } from './klattring';
import { bort, ga, hjalpen, klam, mjuk, uteMedLyktan, utanforMorkret, type H, type Ljuset } from './skogsmorker';
import type { P2, Vagnat } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Det sovande jätteträdet: det största i skogen har slocknat, och därför är det mörkt. Hundarna bär upp ljuset i det, våning för våning.
 * Den stora klättrar utanpå med lyktan i svansen, och den lilla springer upp inne i den ihåliga stammen. Hennes ljus fäller ut hyllorna av svamp åt honom, och hans skall tänder greppen åt henne. Ingen kommer upp utan den andra.
 * Trädet snarkar. Halvvägs upp täpper hon till ett hål i barken, och då bär andetaget upp honom. Sist drar hon upp lyktan i hjärtknoppen och han skäller, och då vaknar hela skogen.
 */
const { steg: DT, skog: S } = INST, T = S.trad;
/** En hylla av svamp på insidan: ovansidans mitt och bredd. */
export interface Hylla { x: number; y: number; b: number }
export interface Jattetrad {
  /** Stammens mitt och radie vid marken. */
  x: number;
  z: number;
  r: number;
  /** Så långt räcker mörkret bakom trädet, och här börjar gläntan. */
  till: number;
  glanta: number;
  /** Ihåligheten: mitten, halva bredden, djupet och halva bredden på hålet där bara den lilla kommer in. */
  inne: { x: number; z: number; b: number; d: number; hal: number };
  vaggar: Block[];
  /** Kanten på klykan, mot kameran. Den finns först när den stora har klättrat över den. */
  framkant: Block;
  stam: Stam;
  hyllor: Hylla[];
  /** Så många grepp lyser upp när den lilla skäller från marken, och sedan från varje hylla. */
  tander: number[];
  /** Så många hyllor är vakna när den stora har nått varje grepp. */
  vacker: number[];
  /** Greppet där den stora täpper till hålet i barken, hyllorna som andetaget bär mellan, och från vilken hylla de viks ihop bakom honom. */
  lufthal: number;
  flykt: [fran: number, till: number];
  viks: number;
  topp: { x: number; y: number; z: number; r: number };
  /** Lyktans krok under hjärtknoppen, öglan som drar upp den och hur långt den åker. */
  krok: number;
  ogla: { id: string; x: number; z: number; sta: P2 };
  lyfter: number;
  /** Där de landar när de har seglat ner på var sitt löv. */
  landar: [P2, P2];
}

/** Den stora på kanten av bark. Greppen lyser bara en stund, men dit hon redan har varit hittar hon ändå. */
class TradKlatt extends StamLage {
  lyst(n: number) {
    return n <= this.hogst || (n < this.tanda && this.lyser > 0);
  }
  protected sitter(h: HundLage, i: H, s: Styrning, bygg: Byggare) {
    // Högt upp tappar hon aldrig taget.
    super.sitter(h, i, this.pa > 2 ? { ...s, hopp: 0 } : s, bygg);
  }
}

export class TradLage {
  fas: 'sover' | 'vaknar' | 'klar' = 'sover';
  /** Sekunder i fasen. */
  t = 0;
  readonly klatt: TradKlatt;
  /** Hur utfälld varje hylla är, från 0 till 1, och hur många av dem som har fått ljus. */
  readonly ute: number[];
  vakna = 0;
  /** Andetaget: sekunder in i det, hur starkt det blåser uppåt just nu, och hur täppt hålet i barken är, från 0 till 1. */
  andas = 0;
  vind = 0;
  tackt = 0;
  /** Den lilla flyger på andetaget, eller har ramlat och bärs tillbaka av eldflugorna. */
  flyger: { t: number; fran: number } | null = null;
  fangad: { t: number; fran: P3; till: P3 } | null = null;
  /** Den stora har ramlat från klykan ner i den ihåliga stammen och bärs upp igen. */
  buren: { t: number; fran: P3; till: P3 } | null = null;
  /** Var den lilla stod senast: -1 är på marken, sedan hyllorna, och efter dem klykan. */
  senast = -1;
  /** Den högsta hyllan den har stått på. */
  hogst = -1;
  /** Står den stora i klykan? */
  uppe = false;
  /** Så många gånger den lilla har missat hyllan i vinden. Efter två gånger svävar den längre, och luften drar den mer mot hyllan. */
  missar = 0;
  /** Hur högt upp i hjärtknoppen lyktan är, och sekunder sedan knoppen gäspade. */
  lyft = 0;
  gasp = 9;
  private former: Kroppen[];
  private framkant: Kroppen;
  /** Hur länge den lilla har hängt på kanten av en hylla, och hur högt. */
  private kant = { t: 0, y: 0 };
  /** Hur länge den lilla har stått under vinden utan att någon kan täppa till hålet. */
  private nere = 0;
  /** Hur länge den stora har hängt i mörkret medan den lilla väntar i klykan. */
  private hangt = 0;
  private vantar: [number, number] = [0, 0];
  private narLange: [number, number] = [0, 0];

  constructor(readonly d: Jattetrad, private v: Varld, private bygg: Byggare, readonly ljus: Ljuset, private lyktnr: number, private nat: Vagnat, private sk: H, private kl: H, private framme: () => boolean) {
    this.klatt = new TradKlatt(d.stam);
    this.ute = d.hyllor.map(() => 0);
    this.former = d.hyllor.map((q) => { const f = bygg.block({ x: q.x, topp: q.y, z: d.inne.z, b: q.b, h: 0.3, d: d.inne.d, typ: 'osynlig' }); f.form.setEnabled(false); return f; });
    for (const b of d.vaggar) bygg.block(b);
    bygg.rund(d.topp.x, d.topp.y, d.topp.z, d.topp.r, 0.5, true);
    this.framkant = bygg.block(d.framkant);
    this.framkant.form.setEnabled(false);
    if (bygg.lost('tradet')) Object.assign(this, { fas: 'klar', t: 99, lyft: 1 });
  }
  get lykta() {
    return this.ljus.lyktor[this.lyktnr];
  }
  /** Sekunder sedan trädet vaknade. */
  get vaket() {
    return this.fas === 'sover' ? 0 : this.fas === 'vaknar' ? this.t : 99;
  }
  /** Lyktan hänger under hjärtknoppen. */
  get hanger() {
    return this.lykta.lage === 'hanger' && this.lykta.krok === this.d.krok;
  }
  /** Drar den stora i hjärtroten? */
  get drar() {
    return this.hanger && this.v.hundar[this.kl].fast === this.d.ogla.id;
  }
  /** Är den lilla inne i stammen eller uppe i klykan? */
  inne(h: { x: number; y: number; z: number }) {
    const { inne: q, topp } = this.d;
    return (Math.abs(h.x - q.x) < q.b + 0.2 && Math.abs(h.z - q.z) < q.d / 2 + 0.3) || (h.y > topp.y - 0.6 && bort(h, topp.x, topp.z) < topp.r + 1.5);
  }
  hojden(n: number) {
    return n < 0 ? 0 : n < this.d.hyllor.length ? this.d.hyllor[n].y : this.d.topp.y;
  }
  /** Så långt upp ett skall tänder greppen, från där den lilla står. Från klykan tänds alla: den lilla kan vara där först, och då är det bara den som kan lysa för vännen. */
  private get tander() {
    const { d } = this;
    return this.senast >= d.hyllor.length ? d.stam.grepp.length - 1 : d.tander[this.senast + 1];
  }
  /** Nästa mörka grepp som ett skall skulle tända just nu, eller -1. */
  get morkt() {
    const { klatt: q } = this, mal = this.tander;
    return this.fas === 'sover' && !this.uppe && q.pa < mal && (q.lyser <= 0 || q.tanda <= mal) ? Math.max(1, q.pa + 1) : -1;
  }
  grepp() {
    const { ogla: q } = this.d;
    return this.uppe && this.hanger && this.fas === 'sover' ? [q] : [];
  }
  /** Väntar lyktan på att någon ska bära den vidare? */
  get behover() {
    return this.fas === 'sover' && !this.hanger;
  }
  krokFri() {
    return this.uppe && this.fas === 'sover';
  }
  /** En bubbla lämnar aldrig någon inne i trädet, utan där den som ska dit börjar. */
  utanfor(i: H, p: { x: number; y: number; z: number }): [number, number, number] | null {
    const { d } = this, h = this.v.hundar[i];
    // Bakom trädet finns ingenting förrän det har vaknat. Den som ändå har hamnat där bärs runt det igen.
    if (p === h && this.fas === 'sover' && h.y < d.topp.y - 3 && h.z < d.inne.z - d.inne.d / 2 - 0.5 && h.z > d.till) return [i === this.kl ? d.stam.fot[0] : -1.6, 0, d.stam.fot[1] + 1.2];
    // I övrigt sitter ingen fast själv, så det gäller bara den som hämtas till sin vän.
    if (p === h || this.fas !== 'sover' || p.z > d.glanta - 8 || p.z < d.till) return null;
    if (i === this.kl) return this.uppe ? [d.stam.upp!.till[0], d.topp.y, d.stam.upp!.till[2]] : [d.stam.fot[0], 0, d.stam.fot[1] + 0.4];
    return this.senast >= 0 && this.inne(h) ? this.plats(this.senast) : [d.inne.x, 0, d.inne.z + d.inne.d / 2 + 1.6];
  }
  /** Mitt på hyllan, eller strax innanför kanten på klykan. */
  private plats(n: number): [number, number, number] {
    const { hyllor, inne, topp } = this.d, q = hyllor[n];
    return n < 0 ? [inne.x, 0, inne.z] : q ? [q.x, q.y, inne.z] : [topp.x - topp.r + 1, topp.y, topp.z];
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: H, s: Styrning): boolean {
    if (this.fas === 'vaknar') return this.seglar(h, i);
    if (this.fas === 'klar') return false;
    if (i === this.kl) return this.buren ? this.bars(h, i, this.buren) : this.nerIStammen(h, i) || this.klattrar(h, i, s);
    if (this.fangad) return this.bars(h, i, this.fangad);
    if (this.flyger) return this.iVinden(h, i, s, this.flyger);
    const { d } = this, [fran] = d.flykt, y = this.hojden(fran);
    // Ett hopp eller ett steg ut från hyllan mitt i andetaget, när hålet är täppt: då bär det hela vägen upp.
    if (this.vind > 0.25 && this.tackt > 0.8 && !h.paMarken && this.inne(h) && h.y > y - (h.vy > 0 ? 0.1 : 0.7) && h.y < y + 1.7) {
      this.flyger = { t: 0, fran: h.y };
      this.bygg.framsteg();
      this.bygg.hand('skog:lyfts', h.x, h.y + 0.5, h.z, i);
      return this.iVinden(h, i, s, this.flyger);
    }
    return false;
  }
  /** Uppe i klykan håller sig den stora borta från hålet ner i stammen, för där får hon inte plats att ta sig ut. Ramlar hon ändå i bär eldflugorna upp henne. */
  private nerIStammen(h: HundLage, i: H) {
    const { d: { topp, stam }, bygg } = this;
    if (!this.uppe) return false;
    if (h.y > topp.y - 0.5) {
      const kant = topp.x - topp.r + 0.75;
      if (h.x < kant) bygg.skjuts(i, (kant - h.x) * 9 + 1, 0);
      return false;
    }
    if (h.bubbla) return false;
    this.buren = { t: 0, fran: [h.x, h.y, h.z], till: [stam.upp!.till[0], topp.y, stam.upp!.till[2]] };
    bygg.hand('skog:fangad', h.x, h.y + 0.6, h.z, i);
    return true;
  }
  private klattrar(h: HundLage, i: H, s: Styrning) {
    const { klatt: q, d, bygg, lykta } = this;
    if (!q.fas) {
      if (this.uppe || h.bubbla || !h.paMarken || lykta.lage !== 'bars' || !s.hallerFormaga || s.z > -0.35 || bort(h, ...d.stam.fot) > 0.75) return false;
      q.hoppaUpp(h, i, bygg);
    }
    const fore = q.fas, van = this.v.hundar[this.sk], [ux, , uz] = d.stam.upp!.till;
    // Den lilla som redan är där uppe får flytta på sig, så att den stora får plats att häva sig upp.
    if (fore === 'haver' && van.y > d.topp.y - 0.6) {
      const dx = van.x - ux, dz = van.z - uz, l = Math.hypot(dx, dz) || 1;
      if (l < 1.5) bygg.skjuts(this.sk, (dx < 0 || l < 0.4 ? -1 : 0.3) * 3.4, (dz < 0.2 ? -1 : -0.4) * 2.4);
    }
    if (q.steg(h, i, s, bygg) && fore === 'haver') {
      this.uppe = true;
      this.framkant.form.setEnabled(true);
      bygg.framsteg();
      bygg.hand('skog:klykan', h.x, h.y, h.z, i);
    }
    return true;
  }
  /** Uppåt i en mjuk båge. Överst svävar den en stund, så att det går att styra in över hyllan. */
  private iVinden(h: HundLage, i: H, s: Styrning, q: { t: number; fran: number }) {
    const { d } = this, hylla = d.hyllor[d.flykt[1]], topp = hylla.y + T.over, upp = klam(q.t / T.flyger), lugn = hjalpen(this.missar), ner = Math.max(0, q.t - T.flyger - T.svavar * (1 + 0.6 * lugn)), y = q.fran + (topp - q.fran) * mjuk(0.5 + upp / 2) * 2 - (topp - q.fran) - ner * T.sjunker, in_ = klam((hylla.x - h.x) * 3, -1, 1) * T.drar, x = klam(h.x + (Math.abs(s.x) > 0.2 ? s.x * T.sidled + in_ * lugn : in_ * (1 + lugn)) * DT, -d.inne.b + 0.4, d.inne.b - 0.4);
    q.t += DT;
    const pa = ner > 0 && y <= hylla.y && Math.abs(x - hylla.x) < hylla.b / 2 + 0.2;
    Object.assign(h, { vx: (x - h.x) / DT, x, y: pa ? hylla.y : y, z: h.z + (d.inne.z - h.z) * 0.08, vz: 0, vy: 0, paMarken: pa, knuffar: false, fast: '', snurr: pa ? 0 : Math.sin(Math.min(1, upp) * Math.PI) * 0.5 * Math.sin(q.t * 7) });
    if (Math.abs(s.x) > 0.2) vridTill(h, s.x > 0 ? Math.PI / 2 : -Math.PI / 2, 0.12);
    // Miss: då ramlar den som vanligt, ner till hyllan där vinden tog den.
    if (!pa && (ner <= 0 || y > hylla.y - 0.25)) return true;
    this.flyger = null;
    this.bygg.lyft(i);
    if (pa) this.bygg.framsteg(), this.bygg.hand('skog:mjukt', h.x, h.y, h.z, i);
    else this.missar++;
    return true;
  }
  /** Eldflugorna fångar den som ramlar och sätter tillbaka den på sin hylla. */
  private bars(h: HundLage, i: H, q: { t: number; fran: P3; till: P3 }) {
    q.t += DT;
    // Är det långt upp bärs den först rakt upp genom stammen och sedan in över hyllan.
    const langt = q.till[1] - q.fran[1] > 3, a = klam(q.t / (langt ? T.bars * 2 : T.bars)), f = mjuk(langt ? klam(a * 1.6) : a), inat = langt ? mjuk(klam(a * 2.2 - 1.2)) : f, y = q.fran[1] + (q.till[1] + 0.25 - q.fran[1]) * f - (a >= 1 ? 0.25 : 0);
    Object.assign(h, { x: q.fran[0] + (q.till[0] - q.fran[0]) * inat, y, z: q.fran[2] + (q.till[2] - q.fran[2]) * f, vx: 0, vy: 0, vz: 0, paMarken: a >= 1, knuffar: false, fast: '', snurr: Math.sin(q.t * 9) * 0.16 * (1 - f) });
    if (a < 1) return true;
    i === this.kl ? (this.buren = null) : (this.fangad = null);
    this.bygg.lyft(i);
    return true;
  }
  /** När trädet har vaknat står de kvar och tittar, och sedan seglar de ner på var sitt löv på andra sidan. */
  private seglar(h: HundLage, i: H) {
    const { d } = this, [x, z] = d.landar[i === this.sk ? 0 : 1], f = klam((this.t - T.seglar - (i === this.sk ? 0 : 0.35)) / (T.vaknar - T.seglar - 0.5));
    if (f <= 0) return Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, fast: '', knuffar: false }), true;
    if (!this.lopet[i]) this.lopet[i] = [h.x, h.y, h.z];
    const [x0, y0, z0] = this.lopet[i]!, a = mjuk(f), gung = Math.sin(f * Math.PI * 3) * (1 - f) * f * 4;
    Object.assign(h, { x: x0 + (x - x0) * a + gung * (i === this.sk ? -1 : 1), y: y0 * (1 - f) + Math.sin(f * Math.PI) * 1.4, z: z0 + (z - z0) * a, vx: 0, vz: 0, vy: 0, paMarken: true, fast: '', knuffar: false, ombord: f < 1 ? 'lovet' : '', snurr: 0, bubbla: 0, klattrar: 0 });
    vridTill(h, Math.PI, 0.06);
    return true;
  }
  /** Där var och en stod när lövet lyfte. */
  readonly lopet: [P3 | null, P3 | null] = [null, null];

  skall(h: HundLage, i: H) {
    if (this.fas !== 'sover' || !this.framme() || h.z > this.d.glanta) return;
    const { d, klatt: q, bygg } = this;
    if (this.uppe && this.senast >= d.hyllor.length) {
      if (this.lyft > 0.92) return this.vaknar(i);
      this.gasp = 0;
      return bygg.hand('skog:gaspar', this.lykta.x, d.topp.y + 2.4, this.lykta.z, i);
    }
    if (this.uppe || bort(h, d.x, d.inne.z) > 6 || q.pa >= this.tander) return;
    this.tand(i);
  }
  /** Greppen lyser upp så långt som den lilla når. */
  private tand(i: H) {
    const { d, klatt: q, bygg } = this, n = this.tander;
    if (q.tanda <= n) bygg.framsteg();
    q.tanda = Math.max(q.tanda, n + 1);
    q.lyser = T.lyser;
    const p = d.stam.grepp[Math.min(n, q.pa + 1)];
    bygg.hand('skog:grepp', p[0], p[1] + 0.8, p[2], i, this.senast + 1);
  }
  private vaknar(i: H) {
    Object.assign(this, { fas: 'vaknar', t: 0 });
    this.bygg.framsteg();
    this.bygg.hand('skog:vaknat', this.lykta.x, this.d.topp.y + 3, this.lykta.z, i);
  }

  // ---------- Varje steg ----------
  steg() {
    if (this.fas === 'klar') return;
    const { v, bygg, d, klatt: q, lykta } = this, e = v.hundar[this.sk], nara = v.hundar.some((h) => h.z < d.glanta + 2);
    this.t += DT;
    this.gasp += DT;
    if (this.fas === 'vaknar') {
      if (this.t < T.vaknar) return;
      Object.assign(this, { fas: 'klar', t: 99 });
      v.hundar.forEach((h) => Object.assign(h, { ombord: '', y: 0, paMarken: true }));
      bygg.framsteg();
      return bygg.hand('skog:nere', d.landar[0][0], 0.2, d.landar[0][1]);
    }
    // Är den lilla redan i klykan räcker ett enda skall hela vägen upp. Kommer inget lyser eldflugorna till slut upp de sista greppen själva, så att ingen blir hängande.
    const sist = !this.uppe && this.senast >= d.hyllor.length;
    this.hangt = sist && q.fas === 'sitter' && this.morkt >= 0 ? this.hangt + DT : 0;
    if (this.hangt > T.sjalv) this.tand(this.kl);
    if (!sist) q.lyser = Math.max(0, q.lyser - DT);
    this.vaderet(nara);
    // ---------- Hyllorna fälls ut i ljuset, en i taget ----------
    if (q.fas === 'sitter' || q.fas === 'haver' || this.uppe) this.vakna = Math.max(this.vakna, d.vacker[q.pa]);
    d.hyllor.forEach((k, n) => {
      const fore = this.ute[n], vill = n < this.vakna && (n === 0 || this.ute[n - 1] > 0.5 || n > d.viks) && !(n >= d.viks && this.senast > n + 1);
      this.ute[n] = klam(fore + (vill ? DT : -DT) / T.falls);
      if (vill && fore <= 0) bygg.hand('skog:hylla', k.x, k.y, d.inne.z, this.kl, n);
      this.former[n].form.setEnabled(this.ute[n] > 0.6);
    });
    this.star(e);
    // ---------- Hjärtknoppen ----------
    const fore = this.lyft;
    this.lyft = klam(fore + (this.drar ? DT / T.lyft : -DT / 0.5));
    if (this.hanger) { const k = lykta.d.krokar[d.krok]; lykta.star = [k.x, k.y + mjuk(this.lyft) * d.lyfter, k.z]; }
    // Strax innan den är ända uppe, så att klangen hörs även om skallet kommer på en gång.
    if (fore < 0.86 && this.lyft >= 0.86) bygg.framsteg(), bygg.hand('skog:hjartat', lykta.x, lykta.y + 1, lykta.z, this.kl);
  }
  /** Var den lilla står, och om den ramlar. */
  private star(e: HundLage) {
    const { d, bygg } = this;
    if (this.flyger || this.fangad || e.bubbla) return;
    if (e.paMarken) {
      const n = this.inne(e) ? d.hyllor.findIndex((k, m) => this.ute[m] > 0.6 && Math.abs(e.y - k.y) < 0.15 && Math.abs(e.x - k.x) < k.b / 2 + 0.35) : -1, uppe = this.inne(e) && e.y > d.topp.y - 0.3;
      if (uppe && this.senast < d.hyllor.length) bygg.framsteg();
      if (n >= 0 && n > this.senast) bygg.framsteg(), bygg.hand('skog:steg', e.x, e.y, e.z, this.sk, n);
      this.senast = uppe ? d.hyllor.length : n;
      this.hogst = Math.max(this.hogst, this.senast);
      // Ramlade den ner förbi vinden när vännen redan har klättrat förbi hålet finns det ingen som kan täppa till det. Då bär eldflugorna upp den.
      const [fran, till] = d.flykt, forbi = n === fran && this.hogst >= till && this.ute[till] > 0.6 && (this.uppe || (this.klatt.fas !== '' && this.klatt.pa > d.lufthal));
      this.nere = forbi ? this.nere + DT : 0;
      if (this.nere < T.nere) return;
      this.nere = 0;
      this.fangad = { t: 0, fran: [e.x, e.y, e.z], till: this.plats(till) };
      return bygg.hand('skog:fangad', e.x, e.y + 0.4, e.z, this.sk);
    }
    // Nådde hoppet nästan ända upp hänger hon på kanten, och då lyfter eldflugorna upp henne.
    this.kant = this.inne(e) && Math.abs(e.y - this.kant.y) < 0.01 ? { t: this.kant.t + DT, y: e.y } : { t: 0, y: e.y };
    if (this.kant.t > T.kant) {
      const n = d.hyllor.findIndex((k, m) => this.ute[m] > 0.6 && k.y > e.y && k.y - e.y < 0.5);
      this.kant.t = 0;
      this.fangad = { t: 0, fran: [e.x, e.y, e.z], till: this.plats(n < 0 ? this.senast : n) };
      return bygg.hand('skog:fangad', e.x, e.y + 0.4, e.z, this.sk);
    }
    if (this.senast < 2 || !this.inne(e) || e.vy >= 0 || e.y > this.hojden(this.senast) - T.fangar) return;
    this.fangad = { t: 0, fran: [e.x, e.y, e.z], till: this.plats(this.senast) };
    bygg.hand('skog:fangad', e.x, e.y + 0.4, e.z, this.sk);
  }
  /** Trädet snarkar: in, håller andan, ut och vilar. Ut är vinden som bär, om hålet är täppt. */
  private vaderet(nara: boolean) {
    const { d, klatt: q, bygg } = this, [inn, haller, ut, vilar] = T.andas, fore = this.andas, start = inn + haller;
    this.andas = (fore + DT) % (start + ut + vilar);
    const f = klam((this.andas - start) / ut);
    this.vind = f > 0 && f < 1 ? Math.min(1, f / 0.12, (1 - f) / 0.25) : 0;
    const vid = q.fas === 'sitter' && Math.abs(q.u - d.lufthal) < 0.3;
    if (vid && this.tackt <= 0) bygg.framsteg(), bygg.hand('skog:tapper', ...d.stam.grepp[d.lufthal], this.kl);
    this.tackt = klam(this.tackt + (vid ? DT : -DT) / 0.25);
    if (!nara) return;
    const p: [number, number, number] = [d.x, 4, d.inne.z + 1];
    if (this.andas < fore) bygg.hand('skog:andas-in', ...p);
    if (fore < start && this.andas >= start) bygg.hand('skog:andas-ut', ...p, undefined, +(this.tackt > 0.5));
  }

  // ---------- Datorns hund ----------
  /** Dit var och en ska. Datorns hund och tassarna på marken läser samma svar. */
  mal(i: H): Mal | null {
    const { d, lykta: q, v } = this, h = v.hundar[i], [fx, fz] = d.stam.fot;
    if (this.fas !== 'sover') return null;
    if (i === this.kl) {
      if (this.uppe) return q.lage === 'bars' ? { x: q.d.krokar[d.krok].x + 0.5, z: q.d.krokar[d.krok].z + 0.6, nara: 0.35 } : this.hanger ? { x: d.ogla.sta[0], z: d.ogla.sta[1], nara: 0.45, gor: 'hall' } : { x: q.x, z: q.z, nara: 1.4, gor: 'hall' };
      return q.lage === 'bars' ? { x: fx, z: fz - 0.2, nara: 0.45, gor: 'hall' } : { x: q.x, z: q.z, nara: 1.4, gor: 'hall' };
    }
    if (this.senast >= d.hyllor.length) return { x: d.topp.x - 1.4, z: d.topp.z + 0.5, nara: 0.6, gor: 'skall' };
    if (this.inne(h)) return { x: d.inne.x, z: d.inne.z, nara: 0.5, gor: 'skall' };
    // På väg dit håller den sig i skenet från lyktan.
    if (q.lage === 'star') return { x: q.x - 1.4, z: q.z + 0.2, nara: 0.7 };
    if (bort(q, ...d.stam.fot) > 2.6) return { x: Math.min(q.x - 1.6, 0.6), z: q.z - 2, nara: 0.4 };
    return { x: d.inne.x, z: h.z > d.inne.z + d.inne.d / 2 + 1.8 ? d.inne.z + d.inne.d / 2 + 1.5 : d.inne.z, nara: 0.3 };
  }
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const { v, d, lykta: q, klatt } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1];
    if (this.fas === 'vaknar') return s;
    if (this.fas === 'klar' || !this.framme()) return null;
    // Har någon burit ut lyktan ur gläntan hämtar den stora den.
    if (i === this.kl && (h.z > d.glanta + 1.4 || uteMedLyktan(q, d.glanta + 1.4)) && !h.ombord && !h.bubbla) { const ut = utanforMorkret(v, i, q, d.glanta + 1.4, s, ledare); if (ut) return ut; }
    if (h.z > d.glanta + 1.4 || h.bubbla) return null;
    this.vantar[i] += DT;
    // Spelaren ska hinna se trädet först.
    this.narLange[i] = van.z < d.glanta + 1.4 ? this.narLange[i] + 1 : 0;
    const bars = q.lage === 'bars' && i === this.kl;
    if (!ledare && this.narLange[i] < 60) return { ...s, hallerFormaga: bars };
    return i === this.kl ? this.denStora(h, i, s, van, bars, ledare) : this.denLilla(h, i, s, klatt);
  }
  private denStora(h: HundLage, i: H, s: Styrning, van: HundLage, bars: boolean, ledare: boolean): Styrning {
    const { v, d, klatt: q } = this, haller = { ...s, hallerFormaga: true };
    if (q.fas) return haller;
    const mal = this.mal(i)!, framme = bort(h, mal.x, mal.z) < (mal.nara ?? 0.5);
    if (this.uppe) {
      if (h.fast) return haller;
      if (framme) return bars ? s : { ...haller, formaga: v.stegNr % 30 ? 0 : 1 };
      return { ...rakt(h, mal, s), hallerFormaga: bars };
    }
    if (!bars) return framme ? { ...haller, formaga: v.stegNr % 30 ? 0 : 1 } : ga(v, i, this.nat, mal, s);
    // Den klättrar när spelaren är framme vid trädet.
    if (framme) return !ledare && van.z > d.inne.z + 7 ? haller : { ...haller, z: -1 };
    return ga(v, i, this.nat, mal, s, true);
  }
  private denLilla(h: HundLage, i: H, s: Styrning, k: StamLage): Styrning {
    const { v, d } = this, n = this.senast, skall = () => { if (this.vantar[i] < T.lugnt) return s; this.vantar[i] = 0; return { ...s, formaga: 1 }; };
    if (this.fangad) return s;
    if (this.flyger) return { ...s, x: klam((d.hyllor[d.flykt[1]].x - h.x) * 2, -1, 1) };
    if (!this.inne(h)) { const m = this.mal(i)!; return ga(v, i, this.nat, m, s); }
    if (n >= d.hyllor.length) {
      const m = this.mal(i)!;
      return bort(h, m.x, m.z) > 0.5 ? rakt(h, m, s) : this.lyft > 0.95 || this.morkt >= 0 ? skall() : s;
    }
    const mot = this.plats(n + 1), dx = mot[0] - h.x, kvar = { ...s, z: klam((d.inne.z - h.z) * 1.5, -1, 1) };
    if (!h.paMarken) return { ...kvar, x: klam(dx * 3, -1, 1) };
    // Halvvägs upp väntar den in andetaget.
    if (n === d.flykt[0] && this.ute[n + 1] > 0.6) {
      if (this.vind > 0.4 && this.tackt > 0.8) return { ...kvar, x: Math.sign(dx), hopp: 1 };
      const x = d.hyllor[n].x - 0.5;
      return Math.abs(x - h.x) > 0.2 ? { ...kvar, x: klam((x - h.x) * 2.5, -1, 1) } : kvar;
    }
    if (n + 1 < d.hyllor.length ? this.ute[n + 1] > 0.9 : this.uppe) {
      // Stegen är jämna: fram till kanten, och över till nästa sida.
      return Math.abs(dx) > 1.8 ? { ...kvar, x: Math.sign(dx) } : { ...kvar, x: Math.sign(dx), hopp: 1 };
    }
    const hem = d.hyllor[n]?.x ?? 0, ut = Math.abs(hem - h.x) > 0.3 ? { ...kvar, x: klam((hem - h.x) * 2.5, -1, 1) } : kvar;
    return this.morkt >= 0 && (k.fas === 'sitter' || bort(v.hundar[this.kl], ...d.stam.fot) < 2.5) ? { ...skall(), z: ut.z } : ut;
  }
}
/** Rakt mot en plats, för korta bitar där inget står i vägen. */
const rakt = (h: HundLage, m: { x: number; z: number }, s: Styrning): Styrning => { const d = bort(h, m.x, m.z) || 1, f = Math.min(1, 0.3 + d / 1.4); return { ...s, x: ((m.x - h.x) / d) * f, z: ((m.z - h.z) / d) * f }; };
