import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, lugnet, mjuk, PI, vrid, type Del, type I, type Rum, type Glid } from './grund';
import { DRAPLATS, Hamstern, HJULPLATS, SNORET } from './hamstern';

const H = INST.kontor.halslag, T = INST.kontor.hamster;
/** Hålslagaren: dess kropp och var den stannar framför varje papper. */
/** Rekylen av det sista slaget rullar den en bit bakåt. Då skymmer den inte hundarna som landar, och den som vill tillbaka kommer förbi. */
export const HALSLAG = { b: 6.4, d: 4.2, h: 1.7, stopp: [-110.8, -113, -115.2], rekyl: 5.7 } as const;
/** Två stora papper hänger i vägen, och bakom dem står en tavla av kartong med en traktor på. Hålen hamnar mitt i hjulen: framhjulet är litet och bakhjulet är stort. */
export const ARK = { z: [-113.5, -115.7], b: 7.6 } as const;
export const PAPPER = { z: -117.9, b: 7.6, h: 4, hal: [{ x: -2.1, y: 1.4, r: 0.85 }, { x: 2.1, y: 1.75, r: 1.2 }] } as const;
/** Pärmarna på båda sidor om maskinen, så att ingen kan klämma sig förbi den: mitten och längden. */
export const PARMARNA = { x: 3.65, b: 0.7, z: [-114.6, -116.8], d: 1.7 } as const;
/** Så här långt efter det sista slaget slår skänkeln upp igen och kastar iväg dem. Den lilla hinner precis landa på den först. */
const KASTAR = 0.78;

/**
 * Åkerns minne: en hålslagare som en maskin för två, och en hamster som motor.
 * De två första gångerna lockar den stora hamstern med ett frö. Då drar hjulet upp skänkeln, och den lilla som sitter på den slår till när den är högst upp, innan hamstern hinner få tag i fröet.
 * Den sista kartongen är för tjock för en liten hund. Då byter de: den tunga sätter sig på skänkeln, och den lilla springer i hjulet tillsammans med hamstern.
 * Slaget är så hårt att gummisnodden går av och skjuter iväg den lilla till sin plats på skänkeln. Den slår upp och skickar var och en genom sitt eget hål. Till sist faller tavlan över dem, och de står precis där hålen är.
 */
export class Halslagaren implements Del {
  readonly hamster: Hamstern;
  z: number = HALSLAG.stopp[0];
  /** Antalet slag hittills. */
  slagna = 0;
  /** Hur långt den har rullat mot nästa stopp, från 0 till 1. */
  gang = 1;
  /** Var hundarna sitter. */
  readonly plats: ['' | 'skanken' | 'hjulet', '' | 'skanken' | 'hjulet'] = ['', ''];
  /** Hur högt skänkeln är uppdragen, från 0 till 1. */
  dragen = 0;
  /** Sekunder kvar som ett tryck syns på skänkeln. */
  readonly tryck: [number, number] = [0, 0];
  /** Hur långt ner hela skänkeln är tryckt, från 0 till 1. */
  slag = 0;
  klar: boolean;
  /** Sekunder sedan det senaste slaget. */
  sedan = 99;
  /** Hur långt tavlan har fallit, från 0 (den står) till 1 (den ligger platt på golvet). */
  tavla = 0;
  /** Hur många gånger i rad det har gått fel. */
  missar = 0;
  private fallfart = -1;
  private vantat = 0;
  private kor = false;
  private form;
  private lapparna;
  private tavlan;

  constructor(private r: Rum) {
    this.hamster = new Hamstern(r);
    this.klar = r.bygg.lost('halslagaren');
    if (this.klar) (this.slagna = this.hamster.fron = 3), (this.tavla = 1), (this.hamster.av = true), (this.z = HALSLAG.stopp[2] + HALSLAG.rekyl);
    const lucka = (x: number, z: number, b: number) => r.bygg.block({ x, topp: 5, z, b, h: 5.5, d: 0.4, typ: 'osynlig' });
    this.form = r.bygg.block({ x: 0, topp: 3, z: this.z, b: HALSLAG.b, h: 3, d: HALSLAG.d, typ: 'osynlig' });
    this.lapparna = ARK.z.map((z) => lucka(0, z, ARK.b));
    this.tavlan = lucka(0, PAPPER.z, PAPPER.b);
    for (const q of [...this.lapparna, this.tavlan]) q.form.setEnabled(!this.klar);
  }
  private get lugn() { return lugnet(this.missar, T.lugnare); }
  /** Vem som ska slå till: den lilla de två första gångerna, och den tunga till sist. */
  get slar(): I { return this.slagna < 2 ? this.r.liten : this.r.stor; }
  /** Maskinen står still framför nästa papper och går att använda. */
  get redo() { return !this.klar && this.gang >= 1 && this.sedan > 0.6; }
  /** −1 för den lilla och 1 för den stora: vilken sida som är vems. */
  private sida = (i: I) => (i === this.r.liten ? -1 : 1);
  sits = (i: I): [number, number, number] => [this.sida(i) * 1.75, HALSLAG.h - 0.12 * mjuk(this.tryck[i] / 0.3) - this.slag * 0.5 + this.dragen * 0.64, this.z + 0.75 - this.dragen * 0.12];
  uppstig = (i: I): [number, number] => [this.sida(i) * 1.9, this.z + HALSLAG.d / 2 + 0.85];

  // ---------- Hundarna ----------
  grepp() { return !this.klar && this.slagna < 2 ? [{ id: 'froet', x: DRAPLATS[0], z: DRAPLATS[1], r: -4, mun: [SNORET.x, SNORET.z - 0.6] as const }] : []; }
  handling(h: HundLage, i: I) {
    if (this.klar || h.y > 0.6 || this.plats[i]) return null;
    if (i === this.slar && this.redo && Math.abs(h.x) < HALSLAG.b / 2 + 0.6 && h.z > this.z && h.z < this.z + HALSLAG.d / 2 + 1.5) return { typ: 'egen' as const, id: 'halslagaren' };
    return i === this.r.liten && this.slagna === 2 && avst(h, ...HJULPLATS) < 1.6 ? { typ: 'egen' as const, id: 'hamsterhjulet' } : null;
  }
  gor(_: HundLage, i: I, id: string) {
    const { bygg, bagar } = this.r;
    if (id === 'halslagaren') {
      bygg.hand('kontor:upp', ...this.sits(i), i);
      bagar.starta(i, this.sits(i), 0.34, 0.6, { vinkel: PI, klart: () => { this.plats[i] = 'skanken'; } });
    } else if (id === 'hamsterhjulet') {
      bygg.hand('kontor:upp', ...this.hamster.platsen(), i);
      bagar.starta(i, this.hamster.platsen(), 0.36, 0.35, { vinkel: PI / 2, klart: () => { this.plats[i] = 'hjulet'; } });
    }
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const p = this.plats[i], hjul = p === 'hjulet';
    if (this.klar && this.tavla < 1 && !p) {
      // De hinner precis landa och vända sig om, och då kommer tavlan.
      Object.assign(h, { vx: 0, vz: 0, knuffar: false, fast: '' });
      h.vinkel += vrid(h.vinkel, i === this.r.liten ? 0.35 : -0.35) * Math.min(1, DT * 9);
      return true;
    }
    if (!p) return false;
    const [x, y, z] = hjul ? this.hamster.platsen() : this.sits(i);
    Object.assign(h, { x, y, z, vx: hjul && this.hamster.runt < 0 ? this.hamster.fart * 6.5 : 0, vy: 0, vz: 0, paMarken: true, ombord: hjul ? 'hamsterhjulet' : 'halslagaren', knuffar: false, fast: '' });
    h.vinkel += vrid(h.vinkel, hjul ? PI / 2 : PI) * Math.min(1, DT * 9);
    if (hjul) this.kor = Math.hypot(s.x, s.z) > 0.35;
    if (this.klar) return true;
    if (!hjul && s.formaga > 0) this.tryckNer(i);
    // Den som springer i hjulet hoppar inte av, den får släppa spaken först.
    else if (s.hopp > 0 && !(hjul && this.kor) && this.gang >= 1 && this.dragen < 0.2 && this.hamster.fart < 0.4) {
      // Den som ångrar sig hoppar av igen.
      this.plats[i] = '';
      const [ux, uz] = hjul ? HJULPLATS : this.uppstig(i);
      this.r.bagar.starta(i, [ux, 0, uz + (hjul ? 0 : 0.5)], 0.3, 0.3);
    }
    return true;
  }
  private tryckNer(i: I) {
    if (this.tryck[i] > 0) return;
    this.tryck[i] = 0.3;
    if (this.redo && this.dragen >= T.topp) return this.sla();
    // För tidigt. Den ger efter lite, men inte mer än att den som trycker hela tiden också kommer fram.
    this.dragen = Math.max(0, this.dragen - 0.04);
    const [x, y, z] = this.sits(i);
    this.r.bygg.hand('kontor:halvslag', x, y, z, i);
  }

  steg() {
    const { v, bygg, bagar, liten, stor } = this.r, G = this.hamster;
    this.sedan += DT;
    if (this.gang < 1 && !this.klar && (this.vantat += DT) > 0.5) {
      if (!this.gang) bygg.hand('kontor:rullar', 0, 1, this.z, undefined, this.slagna);
      this.gang = Math.min(1, this.gang + DT / H.rulla);
      if (this.gang >= 1) bygg.hand('kontor:framme', 0, 1, this.z, undefined, this.slagna);
    }
    const n = Math.min(2, this.slagna);
    this.z = this.klar ? HALSLAG.stopp[2] + HALSLAG.rekyl * (1 - (1 - klam((this.sedan - KASTAR) / 0.9, 0, 1)) ** 2.4) : blanda(HALSLAG.stopp[Math.max(0, n - 1)], HALSLAG.stopp[n], mjuk(this.gang));
    this.form.form.setTranslation({ x: 0, y: 1.5, z: this.z });
    for (const i of HUND) this.tryck[i] = Math.max(0, this.tryck[i] - DT);
    this.slag = klam(this.slag + (this.slagna && this.sedan < (this.klar ? KASTAR : 0.24) ? DT / 0.07 : -DT / 0.35), 0, 1);
    // Skänkeln faller lika fort som den slår, aldrig i ett enda steg.
    if (this.slagna && this.sedan < 0.3) this.dragen = Math.max(0, this.dragen - DT / 0.07);
    if (this.klar) return this.slutet();

    // Hjulet drar upp skänkeln, om någon sitter på den. Står hjulet still sjunker den igen.
    const sitter = this.plats[this.slar] === 'skanken' && this.redo, forr = this.dragen;
    const miss = this.slagna < 2 ? G.lockas(this.slagna, v.hundar[stor].fast === 'froet', this.lugn) : G.ihop(this.plats[liten] === 'hjulet' && this.kor, this.lugn);
    if (miss && sitter) this.missar++;
    this.dragen = klam(this.dragen + (sitter ? G.fart / T.dra[this.slagna] - (1 - G.fart) / T.sjunker : -1.6) * DT, 0, 1);
    if (forr < T.topp && this.dragen >= T.topp) bygg.hand('kontor:spand', 0, 2.6, this.z);
    // Det andra slaget studsar av den lilla, ner på golvet bredvid hjulet. Nu är det den tungas tur.
    if (this.slagna === 2 && this.plats[liten] === 'skanken' && this.sedan > 0.3) {
      this.plats[liten] = '';
      bygg.hand('kontor:kast', ...this.sits(liten), liten);
      bagar.starta(liten, [-4.7, 0, -108.9], 0.6, 1.3, { snurr: -1 });
    }
  }
  private slutet() {
    const { v, bygg, bagar, liten } = this.r;
    this.hamster.snurrarUt();
    if (this.plats[liten] === 'hjulet' && this.sedan > 0.06) {
      // Snodden går av med en smäll, och den lilla flyger iväg till sin plats på skänkeln.
      this.plats[liten] = '';
      this.hamster.av = true;
      this.hamster.runt = 0;
      bygg.hand('kontor:snodden', v.hundar[liten].x, 2, v.hundar[liten].z, liten);
      bagar.starta(liten, this.sits(liten), 0.62, 1.7, { snurr: 1, vinkel: PI, klart: () => { this.plats[liten] = 'skanken'; } });
    }
    // Skänkeln slår upp igen och skickar var och en genom sitt eget hål.
    if (this.sedan > KASTAR) for (const i of HUND) {
      if (this.plats[i] !== 'skanken') continue;
      this.plats[i] = '';
      const hal = PAPPER.hal[i === liten ? 0 : 1];
      v.hundar[i].ombord = '';
      bagar.starta(i, [hal.x, 0, PAPPER.z - hal.y], 0.62, 0.2, { vinkel: PI });
      bygg.hand('kontor:kast', hal.x, 1.5, this.z, i);
    }
    if (this.tavla >= 1 || this.sedan < KASTAR + 0.12) return;
    // Den lutar sig sakta först, och sedan går det fort.
    if (this.fallfart < 0) (this.fallfart = 0.12), bygg.hand('kontor:lutar', 0, PAPPER.h, PAPPER.z);
    this.fallfart += DT * 14 * (0.12 + this.tavla);
    this.tavla = Math.min(1, this.tavla + this.fallfart * DT);
    if (this.tavla >= 1) this.tavlan.form.setEnabled(false), bygg.hand('kontor:tavla', 0, 0.2, PAPPER.z - PAPPER.h / 2);
  }
  private sla() {
    const n = this.slagna++;
    this.sedan = this.missar = 0;
    if (n < 2) {
      this.lapparna[n].form.setEnabled(false);
      this.gang = 0;
      this.vantat = 0;
    } else this.klar = true;
    this.r.bygg.hand('kontor:hal', 0, 1.2, n < 2 ? ARK.z[n] : PAPPER.z, undefined, n);
    this.r.bygg.framsteg();
  }
  glider(): Glid[] { return [[this, ['z', 'slag', 'dragen']], [this.hamster, ['varv', 'fro']]]; }
  losta() { return this.klar ? ['halslagaren'] : []; }
  runt(): [number, number, number][] { return [[-1.7, this.z, 2.1], [1.7, this.z, 2.1]]; }

  // ---------- Datorns hund ----------
  private vantar = 0;
  /** Den släpper strax innan det går för långt, och tar i igen. */
  private slapper = false;
  private lagom(nara: number, mest: number, minst: number) { return !(this.slapper = nara > mest || (this.slapper && nara > minst)); }
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten, stor } = this.r, p = this.plats[i], G = this.hamster;
    if (this.klar) return p ? s : null;
    // Är vännen kvar på andra sidan dammen hoppar den av och hjälper till.
    if (v.moment()?.id !== 'halslagaren') return p ? { ...s, hopp: 1 } : null;
    // Har den hamnat uppe på maskinen går den ner bakåt. Framför hänger nästa papper.
    if (!p && v.hundar[i].y > 2.4 && v.hundar[i].z < this.z + HALSLAG.d / 2 + 0.5 && Math.abs(v.hundar[i].x) < 5) { const { x } = v.hundar[i]; return { ...s, x: Math.abs(x) > 2.4 ? -Math.sign(x) : 0, z: Math.abs(x) > 3 ? 0 : 1 }; }
    if (p === 'skanken') {
      this.vantar = this.dragen >= T.topp ? this.vantar + DT : 0;
      if (this.vantar > 0.2) s.formaga = 1;
      return s;
    }
    if (p === 'hjulet') {
      if (this.plats[stor] === 'skanken' && this.lagom(G.slirar, 0.7, 0.3) && G.runt < 0) s.x = 1;
      return s;
    }
    if (i !== stor || this.slagna > 1 || avst(v.hundar[stor], ...DRAPLATS) > 0.7 || this.plats[liten] !== 'skanken') return null;
    s.hallerFormaga = this.lagom(G.nara, 0.76, 0.15) && this.redo && G.tuggar <= 0;
    return s;
  }
  mal(i: I): Mal | null {
    if (this.plats[i]) return null;
    const { v, stor } = this.r, [x, z] = this.uppstig(i);
    if (this.klar) return v.hundar[i].z < PAPPER.z - 0.5 ? null : { x: PAPPER.hal[i === stor ? 1 : 0].x, z: PAPPER.z - 2.6, nara: 0.4 };
    if (i === this.slar) return { x, z, nara: 0.35, gor: this.redo ? 'skall' : undefined };
    return i === stor ? { x: DRAPLATS[0], z: DRAPLATS[1], nara: 0.4 } : { x: HJULPLATS[0], z: HJULPLATS[1], nara: 0.4, gor: 'skall' };
  }
}
