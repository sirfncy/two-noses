import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, lugnet, type Del, type I, type Lada, type P2, type Rum, type Glid } from './grund';
import type { Krafterna } from './krafterna';

const K = INST.kontor.kaffet;
/** Kaffesjön på fikarummets golv, från hitre till bortre stranden. Golvet där sjön ligger är nersänkt, och när kaffet har runnit ut går man på det. */
export const SJON = { z0: -147, z1: -166.4, golv: -0.28 } as const;
/** Maskinen som inte kan sluta rinna, och pipen där strålen kommer ut. */
export const MASKINEN = { x: -9.6, z: -145.4, b: 5, d: 3.2, h: 5.2 } as const;
/** Kranens handtag, och var den stora står när hon håller emot det. */
export const KRANEN = { x: -5.4, z: -145.4 } as const;
/** Sockerbitarna: den första får strålen över sig, och den andra driver fram och tillbaka. Kexet är så stort att det bär. */
export const BITAR = [{ x: -2, z: -151.8 }, { x: 0, z: -162.2 }] as const, BIT = { r: 0.85, topp: 0.3 } as const, KEXET = { x: 0, z: -156.7, r: 1.7, topp: 0.22 } as const;
/** Kopparna med en skvätt kvar: en på stranden och en på kexet. */
export const KOPPAR: { x: number; z: number; y: number }[] = [{ x: 3.6, z: -145.2, y: 0 }, { x: 0.95, z: -156.2, y: KEXET.topp }];
/** Korken i golvbrunnen. Den sticker upp ur kaffet intill bortre stranden. */
export const KORKEN = { x: 4, z: -165.3 } as const;

/**
 * Kaffemaskinen har svämmat över. Kranen är så tung att bara den stora orkar hålla emot, och trycket därinne växer hela tiden.
 * Så länge hon håller är sjön lugn och sockerbitarna ligger still. De ligger längre isär än någon hund kan hoppa, men en skvätt kaffe gör den lilla snabb och spänstig nog. Under tassarna löses de upp.
 * På andra sidan skäller han loss korken, och då rinner allt ner i brunnen.
 */
export class Kaffet implements Del {
  klar: boolean;
  /** Hur öppen kranen är: 1 rinner för fullt och 0 är helt stängd. */
  rinner = 1;
  /** Trycket i maskinen medan hon håller emot, från 0 till 1. Vid 1 släpper ventilen. */
  tryck = 0;
  /** Sekunder kvar som ventilen pyser. Då går det inte att hålla. */
  pyser = 0;
  /** Hur långt upp varje sockerbit ligger, från 0 (upplöst) till 1, och var den är i sidled. */
  readonly bitar = BITAR.map((q) => ({ x: q.x as number, upp: 1, borta: 0, pa: false }));
  /** Den lilla har varit på kexet. Ramlar han i sedan kommer han tillbaka dit. */
  natt = false;
  /** Hur lös korken är, från 0 till 1, och hur mycket av sjön som har runnit ut. */
  kork = 0;
  tomd: number;
  /** Sekunder sedan korken flög. */
  sedan = 99;
  missar = 0;
  /** Hur bruna de är av kaffet, från 1 till 0. */
  readonly brun: [number, number] = [0, 0];
  private driv = 0;
  /** Tog hon tag i kranen medan han stod på kexet? */
  private forsok = false;
  private haller = false;
  private former;
  private kex;
  private golv;
  constructor(private r: Rum, private krafter: Krafterna) {
    this.klar = r.bygg.lost('kaffet');
    this.tomd = +this.klar;
    this.rinner = +!this.klar;
    this.former = BITAR.map((q) => r.bygg.rund(q.x, BIT.topp, q.z, BIT.r, 0.6, !this.klar));
    this.kex = r.bygg.rund(KEXET.x, KEXET.topp, KEXET.z, KEXET.r, 0.3, true);
    this.golv = r.bygg.block({ x: 0, topp: SJON.golv, z: (SJON.z0 + SJON.z1) / 2, b: 28, h: 0.4, d: SJON.z0 - SJON.z1 + 0.4, typ: 'osynlig' });
    this.lagg();
  }
  private get lugn() { return lugnet(this.missar, K.lugnare); }
  /** Sjöns yta, för bilden: den sjunker när kaffet rinner ut. */
  get yta() { return -0.06 - this.tomd * 0.4; }
  /** Kranen är stängd, så att sockerbitarna ligger still och bär. */
  get lugnt() { return this.rinner < 0.25; }
  private lagg() {
    this.golv.form.setEnabled(this.tomd > 0.6);
    this.kex.form.setTranslation({ x: KEXET.x, y: KEXET.topp - 0.15 - this.tomd * 0.4, z: KEXET.z });
  }
  private over = (h: { z: number }) => h.z < SJON.z1 + 0.2;
  private iSjon = (h: { z: number }) => h.z < SJON.z0 && h.z > SJON.z1;
  /** Koppen den lilla står vid, eller −1. */
  private koppen(h: HundLage) { return this.klar ? -1 : KOPPAR.findIndex((q) => avst(h, q.x, q.z) < 1.35 && Math.abs(h.y - q.y - 0.25) < 0.75); }
  grepp() { return this.klar || this.pyser > 0 ? [] : [{ id: 'kaffekranen', ...KRANEN, r: -3.3 }]; }
  handling(h: HundLage, i: I) { return i === this.r.liten && this.koppen(h) >= 0 && this.krafter.kaffe[i] < K.tid - 1 ? { typ: 'egen' as const, id: 'koppen' } : null; }
  gor(_: HundLage, i: I, id: string) { if (id === 'koppen') this.krafter.drick(i, K.tid * this.lugn); }
  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    if (this.klar || i !== this.r.liten || vad !== 'skall' || !this.over(h) || avst(h, KORKEN.x, KORKEN.z) > 5) return;
    this.kork = Math.min(1, this.kork + 1 / K.skall);
    this.r.bygg.hand(this.kork < 0.99 ? 'kontor:korkrycker' : 'kontor:korkflyger', KORKEN.x, 0.3, KORKEN.z, i);
    if (this.kork < 0.99) return;
    this.klar = true;
    this.kork = 1;
    this.sedan = 0;
    this.r.bygg.framsteg();
  }
  /** Den som ramlar i är brun och blöt, och kaffet skvätter upp den på torra land igen. */
  styr(h: HundLage, i: I): boolean {
    if (h.y > -0.38 || !this.iSjon(h) || this.tomd > 0.5 || h.bubbla > 0) return false;
    const { bygg, bagar, liten } = this.r, till: [number, number, number] = i === liten && this.natt ? [KEXET.x - 0.4, KEXET.topp, KEXET.z + 0.5] : [klam(h.x, -3, 6), 0, SJON.z0 + 1.6];
    if (i === liten) this.missar++;
    this.brun[i] = 1;
    bygg.hand('kontor:kaffeplums', h.x, 0, h.z, i);
    bagar.starta(i, till, 0.75, 1.9, { snurr: 1 });
    return true;
  }
  steg() {
    const { v, bygg, liten, stor } = this.r, L = v.hundar[liten], haller = v.hundar[stor].fast === 'kaffekranen';
    for (const i of HUND) if (this.brun[i] > 0 && v.hundar[i].paMarken) this.brun[i] = Math.max(0, this.brun[i] - DT / K.brun);
    this.sedan += DT;
    if (this.klar) {
      this.rinner = Math.max(0, this.rinner - DT / 0.5);
      if (this.tomd < 1) (this.tomd = Math.min(1, this.tomd + DT / K.toms)), this.lagg();
      for (const [n, q] of this.bitar.entries()) (q.upp = Math.max(0, q.upp - DT)), this.former[n].form.setEnabled(false);
      return;
    }
    if (!v.hundar.some((h) => h.z < -136)) return;
    const forr = this.lugnt;
    this.pyser = Math.max(0, this.pyser - DT);
    this.rinner = klam(this.rinner + (haller ? -DT / K.stanger : DT / 0.35), 0, 1);
    if (this.lugnt !== forr) bygg.hand(this.lugnt ? 'kontor:kranstangd' : 'kontor:kranopen', MASKINEN.x + 2, 2, MASKINEN.z, stor);
    this.tryck = klam(this.tryck + (haller ? DT / (K.tryck * this.lugn) : -DT / 0.9), 0, 1);
    if (this.tryck >= 1) {
      this.pyser = K.pyser;
      this.tryck = 0;
      bygg.hand('kontor:ventil', MASKINEN.x, MASKINEN.h, MASKINEN.z);
    }
    // Strålen rör om i sjön, så att den andra biten driver. När kranen är stängd stannar den där den är.
    this.driv += (this.rinner * DT * K.driver) / this.lugn;
    for (const [n, q] of this.bitar.entries()) {
      if (n) {
        // Driver biten förbi ett helt varv utan att någon håller i kranen är det en miss, för då har hon inte hunnit med.
        const forrx = q.x;
        q.x = Math.sin(this.driv) * K.ut;
        if (forrx < 0 && q.x >= 0 && !haller && this.natt && this.krafter.kaffe[liten] > 0 && L.paMarken && avst(L, KEXET.x, KEXET.z) < KEXET.r + 0.3) this.missar++;
      }
      const pa = L.paMarken && L.y > 0.05 && L.y < 0.5 && avst(L, q.x, BITAR[n].z) < BIT.r + 0.3;
      if (pa && !q.pa) bygg.hand('kontor:sockerbit', q.x, 0.3, BITAR[n].z, liten, n);
      q.pa = pa;
      // Under tassarna löses den upp, och i strålen eller vågorna går den runt på en gång.
      if (pa) q.upp -= DT / (this.lugnt ? K.loses * this.lugn : 0.18);
      else if (q.upp < 1 && q.upp > 0 && avst(L, q.x, BITAR[n].z) > 1.4) q.upp = Math.max(0, q.upp - DT / 0.3);
      if (q.upp <= 0) (q.upp = 0), (q.borta += DT);
      if (q.borta > K.ny) (q.borta = 0), (q.upp = 1), bygg.hand('kontor:nybit', q.x, 0.2, BITAR[n].z);
      // Den första ligger mitt under strålen och trycks ner i kaffet så länge det rinner.
      const bar = q.upp > 0 && (n > 0 || this.rinner < 0.6);
      this.former[n].form.setEnabled(bar);
      this.former[n].form.setTranslation({ x: q.x, y: BIT.topp - 0.3, z: BITAR[n].z });
    }
    if (!this.natt && L.paMarken && L.y > 0.1 && L.y < 0.5 && avst(L, KEXET.x, KEXET.z) < KEXET.r + 0.2) (this.natt = true), (this.missar = 0), bygg.hand('kontor:kexet', L.x, 0.3, L.z, liten);
    // Stänger hon när biten är för långt bort kommer han inte vidare. Det är också en miss, och då driver den lugnare nästa gång.
    const kexet = this.natt && L.paMarken && avst(L, KEXET.x, KEXET.z) < KEXET.r + 0.3;
    if (haller && kexet && !this.haller) this.forsok = true;
    if (!haller && this.haller && this.forsok && kexet) this.missar++;
    if (!haller || !this.natt) this.forsok = false;
    this.haller = haller;
    if (this.over(L) && L.paMarken && this.missar) this.missar = 0;
    if (L.z > SJON.z0) this.natt = false;
  }
  glider(): Glid[] { return [[this, ['rinner', 'tomd', 'kork']], ...this.bitar.map((q): Glid => [q, ['x', 'upp']])]; }
  losta() { return this.klar ? ['kaffet'] : []; }
  bro(): Lada[] { return this.tomd > 0.6 ? [{ x: 0, z: (SJON.z0 + SJON.z1) / 2, b: 26, d: SJON.z0 - SJON.z1 + 1 }] : []; }

  // ---------- Datorns hund ----------
  private slapper = false;
  private vantat = 0;
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i];
    if (this.klar || v.moment()?.id !== 'kaffet' || h.bubbla) return null;
    const L = v.hundar[liten], laddad = this.krafter.kaffe[liten], ute = this.iSjon(L);
    if (i === stor) {
      if (avst(h, KRANEN.x + 1.3, KRANEN.z - 0.4) > 1.2) return null;
      // Hon håller emot när den lilla har druckit och står redo, och tar en paus när trycket blir för högt och han står säkert.
      const paKexet = ute && avst(L, KEXET.x, KEXET.z) < KEXET.r + 0.3 && L.paMarken, redo = this.over(L) ? false : ute ? !paKexet || (laddad > 1.4 && Math.abs(this.bitar[1].x) < (this.lugnt ? 2.4 : 1.4)) : laddad > 1 && L.z < SJON.z0 + 2.6;
      this.slapper = this.tryck > 0.9 || (this.slapper && this.tryck > 0.05);
      s.hallerFormaga = redo && !(this.slapper && (paKexet || !ute));
      return s;
    }
    if (this.over(h)) return null;
    // Den lilla: dricker, väntar in att kranen är stängd och hoppar från bit till bit.
    const pa = ute && h.paMarken, kexet = avst(h, KEXET.x, KEXET.z) < KEXET.r + 0.3;
    if (!h.paMarken && ute && this.sikte) return this.flyg(h, s, this.sikte);
    if (!ute || kexet) {
      const n = kexet && ute ? 1 : 0, kopp = KOPPAR[n];
      if (h.z > SJON.z0 + 5) return null;
      if (laddad < (ledare ? 2.2 : 1.6)) {
        const d = avst(h, kopp.x, kopp.z);
        if (d < 1.1) return { ...s, formaga: 1 };
        return n ? { ...s, x: (kopp.x - h.x) / d * 0.5, z: (kopp.z - h.z) / d * 0.5 } : null;
      }
      const q = this.bitar[n], mal: P2 = [q.x, BITAR[n].z], fri = this.lugnt && q.upp > 0.9 && this.tryck < 0.72 && (!n || Math.abs(q.x) < 2.6);
      const sats: P2 = n ? [klam(q.x * 0.4, -0.7, 0.7), KEXET.z - KEXET.r + 0.35] : [BITAR[0].x, SJON.z0 + 0.35];
      return this.satsa(h, s, sats, mal, fri);
    }
    if (pa) return this.satsa(h, s, [h.x, h.z], avst(h, this.bitar[0].x, BITAR[0].z) < 1.4 ? [KEXET.x, KEXET.z] : [this.bitar[1].x * 0.7, SJON.z1 - 0.9], true);
    return null;
  }
  private sikte: P2 | null = null;
  /** Ställer sig vid kanten och hoppar mot målet när det är fritt. */
  private satsa(h: HundLage, s: Styrning, [x, z]: P2, mal: P2, fri: boolean): Styrning {
    const d = avst(h, x, z);
    this.vantat = fri ? this.vantat + DT : 0;
    if (d > 0.45) return { ...s, x: ((x - h.x) / d) * Math.min(1, d), z: ((z - h.z) / d) * Math.min(1, d) };
    if (!fri || this.vantat < 0.12) return s;
    this.sikte = mal;
    return { ...this.flyg(h, s, mal), hopp: 1 };
  }
  private flyg(h: HundLage, s: Styrning, [x, z]: P2): Styrning {
    const d = avst(h, x, z);
    return d < 0.25 ? s : { ...s, x: ((x - h.x) / d) * Math.min(1, d * 1.4), z: ((z - h.z) / d) * Math.min(1, d * 1.4) };
  }
  mal(i: I): Mal | null {
    const { v, liten, stor } = this.r, h = v.hundar[i];
    if (this.klar) return this.tomd < 0.9 ? { x: h.x, z: h.z } : { x: i === stor ? 1.8 : -1.6, z: SJON.z1 - 3, nara: 0.6 };
    if (i === stor) return { x: KRANEN.x + 1.3, z: KRANEN.z - 0.4, nara: 0.5, gor: 'hall' };
    if (this.over(h)) return { x: KORKEN.x - 2.4, z: SJON.z1 - 0.7, nara: 1, gor: 'skall' };
    const kopp = KOPPAR[+(this.iSjon(h) && this.natt)];
    return this.krafter.kaffe[liten] > 1.6 ? { x: BITAR[0].x, z: SJON.z0 + 0.5, nara: 0.3 } : { x: kopp.x, z: kopp.z + 0.9, nara: 0.4, gor: 'skall' };
  }
}
