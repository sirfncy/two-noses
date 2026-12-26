import { INST } from '../installningar';

const DT = INST.steg, A = INST.hav.ubat.armar;
/** Där armarnas spetsar sticker fram runt dörren, i vrakets mått: under taket, mitt för och nere vid golvet. */
export const ARMAR = [{ u: -4, v: 10.8 }, { u: -4.4, v: 8.7 }, { u: -4, v: 6.9 }] as const;
/** I vilken ordning de tittar fram. Aldrig samma två gånger i rad, så att lampan alltid måste flytta sig. */
const ORDNING = [1, 0, 2, 0, 1, 2, 1, 2, 0] as const;
/** Det som händer: en arm kommer fram, den släpper dörren, den puttar bort ubåten eller så drar den sig bara in igen. */
export type Armhandelse = 'fram' | 'slapper' | 'puttar' | null;

/**
 * Bläckfisken håller igen dörren till kaptenens hytt med tre armar, och blåser vatten mot ubåten. Den stora måste gasa mot strömmen för att komma nära.
 * Då sträcker den fram en arm för att putta bort dem. Hinner den lilla lysa på armen släpper den taget om dörren. Annars får ubåten en knuff bakåt, och för varje gång är armen framme lite längre.
 */
export class Tittut {
  /** Sekunder sedan varje arm släppte taget, eller -1 när den fortfarande håller i dörren. */
  readonly slappt: number[];
  /** Armen som är framme, eller -1. Och hur länge den har varit det. */
  ute = -1;
  tid = 0;
  /** Hur långt varje arm har sträckt sig, 0 till 1. */
  readonly fram: number[];
  /** Hur länge ljuset har legat på den. */
  lyst = 0;
  vila = A.vila;
  missar = 0;
  /** Sekunder sedan den senast puttade till ubåten, och sekunder som ubåten har varit för långt borta. */
  puttade = 9;
  borta = 0;
  private nr = 0;

  constructor(klar: boolean) {
    this.slappt = ARMAR.map(() => (klar ? 99 : -1));
    this.fram = ARMAR.map(() => 0);
  }
  get kvar() { return this.slappt.filter((q) => q < 0).length; }
  /** Så länge är armen framme innan den puttar. */
  get fonster() { return A.fonster[3 - this.kvar] + A.mer * this.missar; }

  /** nara: ubåten är framme vid dörren. lyser: ligger ljuset på den här platsen? */
  steg(nara: boolean, lyser: (u: number, v: number) => boolean): Armhandelse {
    this.puttade += DT;
    this.slappt.forEach((q, i) => { if (q >= 0) this.slappt[i] = q + DT; });
    this.fram.forEach((f, i) => { this.fram[i] = i === this.ute ? Math.min(1, f + DT / A.vaxer) : Math.max(0, f - DT / (A.vaxer * 0.6)); });
    if (!this.kvar) return null;
    this.borta = nara ? 0 : this.borta + DT;
    if (this.ute < 0) {
      this.vila = nara ? this.vila - DT : Math.max(this.vila, A.vila * 0.5);
      if (this.vila > 0) return null;
      const forra = this.nr ? ORDNING[(this.nr - 1) % ORDNING.length] : -1;
      const gar = (i: number) => this.slappt[i] < 0 && (i !== forra || this.kvar === 1);
      // Helst där lampan inte redan lyser, så att den alltid måste flyttas.
      const mork = ARMAR.some(({ u, v }, i) => gar(i) && !lyser(u, v));
      do this.ute = ORDNING[this.nr++ % ORDNING.length]; while (!gar(this.ute) || (mork && lyser(ARMAR[this.ute].u, ARMAR[this.ute].v)));
      this.tid = this.lyst = 0;
      return 'fram';
    }
    this.tid += DT;
    const { u, v } = ARMAR[this.ute];
    // En arm som bara nuddas av ljuset på väg förbi hinner inte bli rädd.
    this.lyst = this.tid > A.vaxer * 0.5 && lyser(u, v) ? this.lyst + DT : 0;
    if (this.lyst > A.traff) {
      this.slappt[this.ute] = 0;
      this.in_();
      return 'slapper';
    }
    // Åker ubåten i väg drar den in armen igen. Det är ingen miss.
    if (!nara && this.borta > 0.5) return this.in_(), null;
    if (this.tid <= A.vaxer + this.fonster) return null;
    this.missar = Math.min(A.mest, this.missar + 1);
    this.puttade = 0;
    this.in_();
    return 'puttar';
  }
  private in_() {
    this.ute = -1;
    this.vila = A.vila;
  }
}
