import { INST } from '../installningar';
import type { Manet } from './revet';
import { kortast, type H2, type P3, type Simning } from './simning';
import type { Styrning } from './styrning';
import type { Byggare, Kraft, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const U = INST.hav.blas, DT = INST.steg, PI = Math.PI;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const mot = (k: number) => 1 - Math.exp(-k * DT);

/** Svampen som blåser den stora bubblan, märket där den stora ställer sig, och flötet uppe på muren som håller nätet på plats. */
export interface Blasplan { svamp: { x: number; z: number; topp: number }; marke: { x: number; z: number }; flote: P3; ner: P3; /** Framsidan på muren och hur hög den är. När nätet är borta stiger bubblor längs den. */ kant: { z: number; topp: number } }

/**
 * Uppblåst: den lilla sväljer en stor luftbubbla och blir rund som en ballong. Den stora knuffar i väg honom, och han studsar mellan maneterna.
 * Varje landning vill ha ett tryck i takt, annars studsar han bara på stället. Till sist slår han loss flötet på muren.
 * Det vill uppåt och drar med sig nätet som ligger över den stora maneten. När luften tar slut pyser han hem i en rolig bana.
 */
export class Uppblast {
  fas: 'vantar' | 'rund' | 'flyger' | 'pyser' | 'klar';
  tid = 0;
  /** Bubblan på svampen, 0 till 1. */
  bubbla = 0;
  /** Sekunder luft kvar, och hur rund han är: den tar slut i tre steg. */
  luft = 0;
  rund = 0;
  /** Maneten som han är på väg till. Efter den sista är det flötet. */
  mal = 0;
  tryckt = false;
  missar = 0;
  /** Sekunder sedan flötet lossnade, och hur högt det har stigit. */
  los = -1;
  stiget = 0;
  private forsok = 0;
  /** Missar i rad på samma manet. */
  private irad = 0;
  private fran: P3 = [0, 0, 0];
  private till: P3 = [0, 0, 0];
  private lang = 1;
  private hog = 2;
  private kropp: Kroppen;

  constructor(readonly p: Blasplan, private maneter: Manet[], private v: Varld, private bygg: Byggare, private simning: Simning) {
    this.fas = bygg.lost('uppblast') ? 'klar' : 'vantar';
    // Det var länge sedan. Annars tittar kameran efter ballongen den första sekunden, långt från hundarna.
    if (this.fas === 'klar') this.los = this.stiget = this.tid = 99;
    const m = maneter.at(-1)!;
    bygg.rund(p.svamp.x, p.svamp.topp, p.svamp.z, 0.5, p.svamp.topp, true);
    // Så länge nätet ligger på är den stora maneten hoptryckt och kastar ingen.
    this.kropp = bygg.rund(m.p.x, m.p.y + 0.5, m.p.z, m.p.r * 0.92, m.p.y + 0.5, this.fas !== 'klar');
    m.fri = () => this.bubblar;
    simning.vatten.push((h) => this.langsMuren(h));
  }
  /** Är nätet borta? Då stiger det bubblor längs hela muren. */
  get bubblar() {
    return this.stiget > U.natFri;
  }
  /** Bubblorna bär den som har simmat upp en bit, och tar den över kanten. Ingen behöver träffa rätt eller hinna trycka i tid. */
  private langsMuren(h: HundLage): P3 | null {
    const { z, topp } = this.p.kant, ut = h.z - z;
    if (!this.bubblar || ut > U.ut || ut < -3.5) return null;
    const nara = mjuk((U.ut - ut) / 0.8), upp = mjuk((h.y - U.fran) / 0.8) * mjuk((topp + 1.5 - h.y) / 0.9), over = mjuk((h.y - topp + 0.35) / 0.5);
    return [0, nara * upp * U.bar, -nara * over * U.over];
  }
  /** Hur långt varvet hade hunnit när han tryckte, och hur han låg när luften började gå ur. Annars far han runt i en enda bild. */
  private vande = 0;
  private lag = 0;
  /** Dit den stora vänder sig när han knuffar. */
  private knuff: { i: H2; mot: number; kvar: number } | null = null;
  private get liten(): H2 {
    return this.v.med('skall') as H2;
  }
  /** Flyger han just nu, och drar slangen därför inte i någon? */
  get lyfter() {
    return this.fas === 'flyger' || this.fas === 'pyser';
  }
  kraft(i: H2): Kraft | null {
    return i === this.liten && this.rund > 0.02 ? { skala: 1 + 0.6 * this.rund } : null;
  }
  /** Är det dags att trycka för nästa studs? Efter två missar är det nästan alltid det. */
  get dags() {
    return this.fas === 'flyger' && !this.tryckt && this.mal < this.maneter.length - 1 && (this.nyss || this.lang - this.tid < (this.missar >= 2 ? 0.75 : U.fonster));
  }
  /** Har han nyss landat utan att ha tryckt? Då räknas ett sent tryck ändå, och han far vidare därifrån. */
  private get nyss() {
    return this.lang === U.stalle && this.tid < U.sent;
  }
  /** Står den stora där han kan knuffa? */
  redo(h: HundLage) {
    return this.fas === 'rund' && this.tid > U.sval && Math.hypot(h.x - this.p.marke.x, h.z - this.p.marke.z) < U.nara;
  }
  kan(h: HundLage, i: H2) {
    if (i !== this.liten) return this.redo(h);
    return this.fas === 'vantar' ? this.bubbla >= 1 && Math.hypot(h.x - this.p.svamp.x, h.z - this.p.svamp.z) < U.nara && h.y < this.p.svamp.topp + 2 : this.dags;
  }
  tryck(h: HundLage, i: H2) {
    if (!this.kan(h, i)) return;
    const { bygg } = this;
    if (i !== this.liten) {
      const l = this.v.hundar[this.liten];
      this.mal = this.irad = 0;
      this.luft = U.flyg;
      this.fas = 'flyger';
      this.ivag([l.x, l.y, l.z], this.toppen(0), U.arc, 1.6);
      this.knuff = { i, mot: Math.atan2(l.x - h.x, l.z - h.z), kvar: 0.25 };
      bygg.hand('hav:knuffar', l.x, l.y, l.z, i);
      bygg.framsteg();
    } else if (this.fas === 'vantar') {
      this.fas = 'rund';
      this.tid = this.bubbla = 0;
      this.luft = U.vantar;
      this.fran = [h.x, h.y, h.z];
      bygg.hand('hav:svaljer', h.x, h.y, h.z, i);
      bygg.framsteg();
    } else {
      bygg.hand('hav:takten', h.x, h.y, h.z, i, this.mal);
      if (this.nyss) this.vidare([h.x, h.y, h.z]);
      else (this.tryckt = true), (this.vande = this.mal ? 0 : mjuk(klam(this.tid / this.lang)));
    }
  }
  private toppen(n: number): P3 {
    const { p } = this.maneter[n];
    return [p.x, p.y + 0.15, p.z];
  }
  private ivag(fran: P3, till: P3, lang: number, hog: number) {
    Object.assign(this, { fran, till, lang, hog, tid: 0, tryckt: false, vande: 0 });
  }
  /** Från en manet till nästa, och från den sista rakt på flötet. */
  private vidare(fran: P3) {
    const n = ++this.mal;
    this.irad = 0;
    this.bygg.framsteg();
    if (n === this.maneter.length - 1) { const [a, b, c] = this.p.flote; this.ivag(fran, [a, b - 0.75, c + 0.75], U.arc * 1.25, 1.4); }
    else this.ivag(fran, this.toppen(n), U.arc, U.hog);
  }
  private landa() {
    const sist = this.maneter.length - 1, { bygg } = this;
    if (this.mal === sist) {
      // Rakt på flötet.
      this.los = 0;
      bygg.hand('hav:flote', ...this.p.flote);
      bygg.framsteg();
      return this.pys();
    }
    const [x, y, z] = this.till;
    bygg.hand('hav:boing', x, y, z, this.liten, this.mal);
    if (this.tryckt || this.irad >= 3 || this.forsok > 0) this.vidare([x, y, z]);
    else this.missar++, this.irad++, this.ivag([x, y, z], [x, y, z], U.stalle, 1.5);
  }
  private pys() {
    const h = this.v.hundar[this.liten];
    this.fas = 'pyser';
    this.lag = kortast(h.snurr);
    this.fran = [h.x, h.y, h.z];
    this.till = this.los >= 0 ? this.p.ner : [this.p.svamp.x + 2.2, 0.5, this.p.svamp.z + 1.4];
    this.tid = 0;
    this.bygg.hand('hav:pyser', h.x, h.y, h.z, this.liten);
  }

  styr(h: HundLage, i: H2, s: Styrning): boolean {
    if (i !== this.liten || this.fas === 'vantar' || this.fas === 'klar') return false;
    this.bygg.knapp(i, s);
    const { svamp } = this.p, f = klam(this.tid / this.lang), [a, b] = [this.fran, this.till];
    let p: P3, snurr = 0, vinkel = h.vinkel;
    if (this.fas === 'rund') {
      // Han svävar bredvid svampen, sprattlar och väntar på en knuff.
      const in_ = mjuk(this.tid / U.sval), t = this.tid;
      p = [a[0] + (svamp.x + 1.75 + s.x * 0.25 - a[0]) * in_, a[1] + (svamp.topp + 0.35 + 0.14 * Math.sin(t * 2.4) - a[1]) * in_, a[2] + (svamp.z + 0.5 + s.z * 0.25 - a[2]) * in_];
      vinkel = 0.4 + 0.4 * Math.sin(t * 1.3);
    } else if (this.fas === 'flyger') {
      p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 4 * f * (1 - f) * this.hog, a[2] + (b[2] - a[2]) * f];
      snurr = (this.tryckt || this.mal) && a[0] !== b[0] ? klam((mjuk(f) - this.vande) / Math.max(0.01, 1 - this.vande)) * 2 * PI : 0;
      // Nosen mot kameran, så att man ser hans min.
      if (a[0] !== b[0]) vinkel = Math.atan2(b[0] - a[0], 9);
    } else {
      // Luften går ur: hit och dit i öglor som blir mindre och mindre, och till sist ner på botten.
      const g = klam(this.tid / U.pys), q = g * g * (3 - 2 * g), vid = (1 - g) * mjuk(g * 6), v = g * 6 * PI;
      p = [a[0] + (this.till[0] - a[0]) * q + Math.sin(v) * 2.3 * vid, a[1] + (this.till[1] - a[1]) * q + (1 - Math.cos(v * 1.5)) * 0.9 * vid, a[2] + (this.till[2] - a[2]) * q + Math.sin(v * 0.7) * 1.1 * vid];
      snurr = q * 6 * PI + this.lag * (1 - q);
      vinkel = h.vinkel + 9 * DT * (1 - g);
    }
    h.vx = (p[0] - h.x) / DT;
    h.vy = (p[1] - h.y) / DT;
    h.vz = (p[2] - h.z) / DT;
    [h.x, h.y, h.z] = p;
    h.vinkel += kortast(vinkel - h.vinkel) * mot(9);
    h.snurr = snurr;
    h.fast = '';
    h.hallerFormaga = false;
    h.paMarken = true;
    Object.assign(this.simning.sim[i], { botten: false, vill: [0, 0], mot: [0, 0], buffert: 0 });
    return true;
  }

  steg() {
    this.tid += DT;
    this.simning.utanDrag = this.lyfter;
    if (this.knuff) {
      const h = this.v.hundar[this.knuff.i];
      h.vinkel += kortast(this.knuff.mot - h.vinkel) * mot(16);
      if ((this.knuff.kvar -= DT) <= 0) this.knuff = null;
    }
    // Tre tydliga storlekar på slutet, så att man ser att det snart är slut.
    const kvar = this.luft, mal = this.fas === 'rund' || this.fas === 'flyger' ? (kvar > 3 ? 1 : kvar > 2 ? 0.78 : kvar > 1 ? 0.56 : 0.36) : 0;
    this.rund += (mal - this.rund) * mot(this.fas === 'pyser' ? 1.9 : 9);
    if (this.los >= 0) {
      this.los += DT;
      if (this.stiget < 40) this.stiget += DT * Math.min(6.5, 1 + this.los * 5);
      if (this.stiget > U.natFri && this.kropp.form.isEnabled()) this.kropp.form.setEnabled(false), this.bygg.hand('hav:natet', this.maneter.at(-1)!.p.x, 3, this.maneter.at(-1)!.p.z), this.bygg.framsteg();
    }
    if (this.fas === 'klar') return;
    if (this.fas === 'vantar') return void (this.bubbla = Math.min(1, this.bubbla + DT / U.vaxer));
    this.luft -= DT;
    if (this.fas === 'pyser') {
      if (this.tid < U.pys) return;
      const h = this.v.hundar[this.liten];
      h.snurr = 0;
      Object.assign(h, { vx: 0, vy: 0, vz: 0 });
      this.fas = this.los >= 0 ? 'klar' : 'vantar';
      this.tid = 0;
    } else if (this.luft <= 0 && !this.tryckt && this.mal < this.maneter.length - 1) this.forsok++, this.pys();
    else if (this.fas === 'flyger' && this.tid >= this.lang) this.landa();
  }

  /** Datorns hund trycker i takt. */
  kompis(i: H2, s: Styrning): Styrning | null {
    if (i !== this.liten || this.fas === 'vantar' || this.fas === 'klar') return null;
    s.x = s.z = 0;
    if (this.dags && this.lang - this.tid < U.fonster * 0.5) s.formaga = 1;
    return s;
  }
}
