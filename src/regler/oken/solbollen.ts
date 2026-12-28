import { INST } from '../../installningar';
import { klam, kurva, type P3 } from '../fjallvagar';
import { ga, Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.ping;

/** Salen där en strålboll studsar mellan två speglar. Den lillas spegel är först i listorna och den storas sist. */
export interface Solsal {
  speglar: [P3, P3];
  platser: [[x: number, z: number], [x: number, z: number]];
  /** Lamporna i taket, som bara går att nå med den storas spegel. */
  lampor: P3[];
  /** Hålet i taket där bollen sover i sin stråle, och platsen där den till sist blir en hel sol. */
  oga: P3;
  mitt: P3;
  dorr: { z: number; b: number; h: number; tecken: P3 };
}

/**
 * Solpingisen. Steg 1: fyra returer rakt över. Steg 2: den stora fångar bollen, siktar med spegeln och skickar den via en lampa i taket, tre gånger.
 * Steg 3: en snabb duell, och till sist träffar båda den samtidigt. En miss får den att studsa runt i salen och komma tillbaka lite mindre.
 */
export class Solbollen {
  lage: 'sover' | 'flyger' | 'halls' | 'studsar' | 'stiger' | 'sol' | 'klar' = 'sover';
  /** Sekunder i läget. */
  tid = 0;
  /** Vilken spegel bollen är på väg till: 0 den lillas, 1 den storas. */
  sida: 0 | 1 = 0;
  /** Delen av duellen, returerna i den och alla returer tillsammans. */
  del = 0;
  antal = 0;
  returer = 0;
  /** Hur många sekunder flykten tar, och vägen dit. */
  flyg = 1;
  vag: P3[] = [];
  /** Åt vilket håll den stora siktar: 0 är rakt över till vännen och uppåt är plus, i radianer. */
  sikte = 0;
  readonly tanda: boolean[];
  /** Vilken lampa bollen är på väg via just nu, eller -1. */
  via = -1;
  readonly lugnet = new Lugnet();
  readonly ihop = new Ihop(INST.oken.samtidigt);
  private redo = 0;
  private holl = false;
  private dorr: Kroppen;
  /** Vinklarna till lamporna från den storas spegel. */
  readonly vinklar: number[];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Solsal) {
    const [, stor] = d.speglar;
    this.vinklar = d.lampor.map(([x, y]) => Math.atan2(y - stor[1], stor[0] - x));
    this.tanda = d.lampor.map(() => false);
    d.speglar.forEach(([x, y, z]) => bygg.rund(x, y + 0.9, z, 0.5, 2.6, true));
    this.dorr = bygg.block({ x: 0, topp: d.speglar[0][1] - 1.6 + d.dorr.h, z: d.dorr.z, b: d.dorr.b, h: d.dorr.h + 0.2, d: 1, typ: 'osynlig' });
    if (!bygg.lost('solsalen')) return;
    this.lage = 'klar';
    this.tid = 9;
    this.tanda.fill(true);
    this.returer = N.duell + 10;
    this.dorr.form.setEnabled(false);
  }
  get klar() {
    return this.lage === 'klar';
  }
  /** Hundens nummer för en spegel. */
  private hund(sida: 0 | 1) {
    return this.v.med(sida ? 'klibb' : 'skall') as 0 | 1;
  }
  vid(sida: 0 | 1, r = 2.3) {
    const h = this.v.hundar[this.hund(sida)], [x, z] = this.d.platser[sida];
    return !h.ombord && !h.bubbla && Math.abs(h.y - this.d.speglar[0][1]) < 2.4 && Math.hypot(h.x - x, h.z - z) < r;
  }
  /** Hur stor och ljus bollen har blivit, från 0 till 1. */
  get storlek() {
    return this.lage === 'stiger' || this.lage === 'sol' || this.klar ? 1 : klam(0.12 + this.returer * 0.055, 0, 0.85);
  }
  /** Var bollen är just nu. */
  plats(): P3 {
    const { d } = this, s = d.speglar[1];
    if (this.lage === 'sover') return [d.oga[0], d.oga[1] + Math.sin(this.v.stegNr * DT * 1.7) * 0.15, d.oga[2]];
    if (this.lage === 'halls') return [s[0] - 0.75 * Math.cos(this.sikte), s[1] + 0.75 * Math.sin(this.sikte), s[2]];
    if (this.lage === 'klar') return d.dorr.tecken;
    if (this.lage === 'stiger') { const f = Math.min(1, this.tid / N.stiger), fran = d.speglar[1]; return fran.map((q, k) => q + (d.mitt[k] - q) * (1 - (1 - f) ** 3)) as P3; }
    return kurva(this.vag, klam(this.tid / this.flyg, 0, 1));
  }
  /** Tiden kvar tills det är läge att trycka, i sekunder. Mindre än noll är för sent. */
  kvar() {
    return this.lage === 'flyger' ? this.flyg - this.tid : 9;
  }

  private skicka(sida: 0 | 1, tid: number, fran: P3, mellan: P3[] = []) {
    const till = this.d.speglar[sida], kant = (p: P3, in_: number): P3 => [p[0] + in_, p[1], p[2]];
    this.sida = sida;
    this.lage = 'flyger';
    this.tid = 0;
    this.flyg = tid * this.lugnet.tid;
    this.svavar = 0;
    const slut = kant(till, sida ? -0.75 : 0.75);
    // En låg båge rakt över, så att bollen går att följa med ögonen.
    this.vag = mellan.length ? [fran, ...mellan, slut] : [fran, [(fran[0] * 2 + slut[0]) / 3, Math.max(fran[1], slut[1]) + 0.75, (fran[2] * 2 + slut[2]) / 3], [(fran[0] + slut[0] * 2) / 3, Math.max(fran[1], slut[1]) + 0.75, (fran[2] + slut[2] * 2) / 3], slut];
  }
  private takt() {
    return this.del < 2 ? N.flyg[this.del] : N.flyg[2] + (N.flyg[3] - N.flyg[2]) * klam(this.antal / (N.duell - 1), 0, 1);
  }
  private retur(sida: 0 | 1) {
    const fran = this.plats();
    this.returer++;
    this.antal++;
    // Här träffar de många gånger i rad, så varje träff tar bort mindre av hjälpen.
    this.lugnet.traff(0.12);
    this.bygg.hand('oken:retur', fran[0], fran[1], fran[2], this.hund(sida), this.returer);
    if (this.del === 0 && this.antal >= N.rakt) (this.del = 1), (this.antal = 0), this.bygg.framsteg();
    if (this.del === 2 && this.antal >= N.duell) {
      this.lage = 'stiger';
      this.tid = 0;
      this.ihop.glom();
      this.bygg.framsteg();
      return this.bygg.hand('oken:stiger', fran[0], fran[1], fran[2]);
    }
    this.via = -1;
    this.skicka(sida ? 0 : 1, this.takt(), fran);
  }
  /** Så länge har bollen svävat framför spegeln och väntat på den som är sen. */
  private svavar = 0;
  /** Så många gånger i rad har den stora släppt bollen rakt över, utan att sikta. */
  private osiktat = 0;
  /** Den stora släpper bollen: via lampan hon siktar på, rakt över till vännen, eller rakt in i väggen. */
  private slapp() {
    // Med hjälpen räcker det att ha siktat förbi lampan: bollen söker sig till den närmaste som är släckt.
    const w = N.traff * this.lugnet.marginal, slackt = this.vinklar.map((a, k) => (this.tanda[k] ? 9 : Math.abs(a - this.sikte))), sokt = slackt.indexOf(Math.min(...slackt));
    let n = this.lugnet.hjalper && this.sikte > N.traff + 0.06 ? sokt : this.vinklar.findIndex((a) => Math.abs(a - this.sikte) < w);
    const fran = this.plats();
    if (n < 0 && this.sikte > N.traff + 0.06) return this.missa(1);
    // Den som bara fångar och släpper kommer aldrig åt att sikta. Efter några sådana kast hittar bollen till en släckt lampa själv.
    if (n < 0 && ++this.osiktat > N.osiktat) n = sokt;
    else if (n >= 0) this.osiktat = 0;
    this.via = n;
    this.returer++;
    this.lugnet.traff(0.12);
    this.bygg.hand('oken:retur', fran[0], fran[1], fran[2], this.hund(1), this.returer);
    this.skicka(0, n < 0 ? N.flyg[1] : N.viaLampa, fran, n < 0 ? [] : [this.d.lampor[n]]);
  }
  private missa(sida: 0 | 1) {
    const p = this.plats(), s = sida ? -1 : 1, golv = this.d.speglar[0][1], z = this.d.speglar[0][2];
    this.lage = 'studsar';
    this.tid = 0;
    this.sida = sida;
    this.via = -1;
    this.flyg = N.studs;
    this.vag = [p, [-s * 9, golv + 4.4, z + 3], [s * 3, golv + 7, z - 6], [s * 6, golv - 0.9, z - 2], [-s * 2, golv + 4, z + 2]];
    // Den första missen kostar en retur. Den som missar gång på gång får behålla det den har klarat.
    if (this.lugnet.marginal === 1) (this.antal = Math.max(0, this.antal - 1)), (this.returer = Math.max(0, this.returer - 1));
    this.lugnet.miss();
    this.bygg.hand('oken:missboll', p[0], p[1], p[2], this.hund(sida));
  }
  formaga(i: 0 | 1, vad: 'skall' | 'klibb') {
    const sida = vad === 'skall' ? 0 : 1;
    if (this.lage === 'stiger' && this.tid > N.stiger && this.vid(sida, 3.2)) return this.ihop.tryck(i);
    if (this.lage !== 'flyger' || this.sida !== sida || !this.vid(sida)) return;
    const kvar = this.kvar();
    if (kvar > N.fore * this.lugnet.marginal) return;
    if (this.del === 1 && sida) {
      this.lage = 'halls';
      this.tid = 0;
      this.sikte = 0.04;
      this.holl = false;
      const [x, y, z] = this.plats();
      return this.bygg.hand('oken:fangad', x, y, z, i);
    }
    this.retur(sida);
  }
  /** Den stora vrider spegeln med spaken medan hon håller i: uppåt siktar högre. */
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    if (this.lage !== 'halls' || i !== this.hund(1) || h.fast !== 'spegeln') return;
    const nara = this.vinklar.some((a, n) => !this.tanda[n] && Math.abs(a - this.sikte) < N.traff * 0.7);
    this.sikte = klam(this.sikte + klam(-s.z + s.x * 0.7, -1, 1) * N.sikte * (nara ? 0.55 : 1) * DT, 0, 1.2);
  }
  steg() {
    const { d } = this;
    this.tid += DT;
    this.ihop.steg();
    if (this.lage === 'sover') {
      this.redo = this.vid(0) && this.vid(1) ? this.redo + DT : 0;
      if (this.redo < 0.5) return;
      this.bygg.hand('oken:bollvaknar', d.oga[0], d.oga[1], d.oga[2]);
      return this.skicka(0, N.faller, d.oga, [[-3.4, d.oga[1] - 2, d.oga[2]]]);
    }
    if (this.klar) {
      if (this.tid > N.smalter && this.dorr.form.isEnabled()) this.dorr.form.setEnabled(false), this.bygg.framsteg();
      return;
    }
    // Går någon därifrån flyger bollen hem till sin stråle, och den här delen börjar om.
    if (this.lage !== 'stiger' && this.lage !== 'sol' && (!this.vid(0, 4) || !this.vid(1, 4))) {
      this.lage = 'sover';
      this.tid = this.redo = this.antal = 0;
      if (this.del === 1) this.antal = this.tanda.filter(Boolean).length;
      return;
    }
    if (this.lage === 'flyger') {
      if (this.via >= 0 && this.tid > this.flyg * 0.45 && !this.tanda[this.via]) {
        const [x, y, z] = d.lampor[this.via];
        this.tanda[this.via] = true;
        this.bygg.hand('oken:lampa', x, y, z, undefined, this.tanda.filter(Boolean).length);
        this.bygg.framsteg();
        if (this.tanda.every(Boolean)) (this.del = 2), (this.antal = 0);
      }
      if (this.kvar() < -N.efter * this.lugnet.marginal) {
        // Efter några missar svävar den kvar framför spegeln en stund.
        if (this.lugnet.hjalper && (this.svavar += DT) < N.svavar) this.tid -= DT;
        else this.missa(this.sida);
      }
    } else if (this.lage === 'halls') {
      const haller = this.v.hundar[this.hund(1)].fast === 'spegeln';
      if (haller) this.holl = true;
      if (this.tid > N.halls) this.missa(1);
      else if (this.holl ? !haller : this.tid > 0.12) this.slapp();
    } else if (this.lage === 'studsar' && this.tid > this.flyg) this.skicka(this.sida, N.flyg[0], this.vag.at(-1)!);
    else if (this.lage === 'stiger' && this.ihop.bada) {
      stjarnsmall(this.v, this.bygg, this.ihop.sedan, ...d.mitt);
      this.lage = 'sol';
      this.tid = 0;
      this.flyg = 0.75;
      this.vag = [d.mitt, [0, d.mitt[1] + 1.2, (d.mitt[2] + d.dorr.z) / 2], d.dorr.tecken];
      this.bygg.hand('oken:traffad', d.mitt[0], d.mitt[1], d.mitt[2]);
    } else if (this.lage === 'sol' && this.tid > this.flyg) {
      this.lage = 'klar';
      this.tid = 0;
      this.bygg.hand('oken:smalter', 0, d.dorr.tecken[1], d.dorr.z);
      this.bygg.framsteg();
    }
  }
  grepp() {
    return this.klar ? [] : [{ id: 'spegeln', x: this.d.speglar[1][0], z: this.d.speglar[1][2], r: -3.7 }];
  }
  losta() {
    return this.klar ? ['solsalen'] : [];
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const sida = i === this.hund(1) ? 1 : 0;
    if (this.klar || !this.vid(sida, 1.2) || this.lage === 'sover') return null;
    const [x, z] = this.d.platser[sida], ut = ga(s, this.v.hundar[i], x, z, 0.45);
    if (this.lage === 'halls' && sida) {
      const n = this.vinklar.findIndex((_, k) => !this.tanda[k]), a = this.vinklar[n];
      return { ...s, x: 0, z: this.sikte < a - 0.02 ? -1 : 0, hallerFormaga: this.sikte < a - 0.02 };
    }
    if (this.lage === 'stiger') return { ...ut, formaga: +(this.tid > N.stiger + 0.2 && (ledare ? this.v.stegNr % 80 === 0 : this.ihop.svara(i))) };
    const kvar = this.kvar();
    if (this.lage !== 'flyger' || this.sida !== sida || kvar > 0.02) return ut;
    return { ...ut, formaga: +(kvar > 0.02 - 1.5 * DT), hallerFormaga: !!sida && this.del === 1 };
  }
}
