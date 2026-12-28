import { INST } from '../installningar';
import { klam, mjuk, vand, type P3 } from './fjallvagar';
import { dubbelt, ga, Ihop, medDatorn } from './samspel';
import { hojdlinje } from './slade';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.lavin;

/**
 * Det som ligger i vägen. Väggen av is springer den stora rakt igenom. Bommen tyngs ner av snö, och istapparna sitter löst: dem skäller den lilla på.
 * Över sprickan hoppar var och en, och stenen springer man runt. Porten är frusen så hårt att skallet och stöten måste komma på en gång.
 */
export interface Lavinhinder { typ: 'vagg' | 'bom' | 'tappar' | 'spricka' | 'sten' | 'port'; z: number; /** Var stenen ligger i sidled. */ x?: number }
export interface Lavinplan {
  id: string;
  /** Bommen som stänger backen, uppe på platån. */
  bom: P3;
  /** Så långt fram ska båda vara innan snön släpper, och höjden på backen: en lista med z och y. */
  start: number;
  hojd: [z: number, y: number][];
  /** Så långt åt sidorna går det att springa. */
  bredd: number;
  hinder: Lavinhinder[];
  /** Blank is över hela backen, från z till z. Där går det inte att styra. */
  is: [number, number][];
  /** Härifrån börjar de om när snön har hunnit i kapp dem. */
  platser: number[];
  /** Muren av sten som stoppar snön, med den sista porten i, och där de stannar bakom den. */
  mur: number;
  slut: number;
}
type H = 0 | 1;

/** Snön släpper högt uppe, och hundarna springer utför med lavinen efter sig, mot kameran. `z` är mitten mellan dem, och den som är först är `fram` meter längre ner i backen. */
export class Lavinen {
  lage: 'vantar' | 'oppen' | 'rasar' | 'springer' | 'vitt' | 'skakar' | 'stannar' | 'framme' = 'vantar';
  tid = 0;
  z: number;
  forrZ: number;
  fart = 0;
  /** Så långt bakom dem snön är. */
  avst: number = N.avst;
  forrAvst: number = N.avst;
  /** Så många meter till ska snön rulla fram efter en miss. Den tar in dem på en liten stund, aldrig med ett hopp. */
  private skuld = 0;
  /** Meter som snön ska slås tillbaka efter en dubbelträff. */
  tryckt = 0;
  /** Hur mycket snön täcker hundarna när den har hunnit ikapp, från 0 till 1. */
  get tackt() { return this.lage === 'vitt' ? klam((2.5 - this.avst) / 3, 0, 1) : this.lage === 'skakar' ? 1 : 0; }
  /** Bommen på platån, 0 är nere och 1 är uppe. */
  bom = 0;
  /** Så öppet är varje hinder, 0–1: hur mycket väggen har rasat, hur högt bommen har svängt upp och hur långt istapparna har fallit. */
  readonly upp: number[];
  readonly tagna: boolean[];
  readonly missar: number[];
  /** Så många gånger snön har hunnit i kapp dem. */
  begravda = 0;
  /** För varje hund: åt sidan, framåt, farten i sidled, sekunder i luften, i stöten, sedan den snubblade och sedan den tryckte. */
  readonly sida = [0, 0];
  readonly fram = [0, 0];
  private sidfart = [0, 0];
  readonly luft = [-1, -1];
  readonly stot = [9, 9];
  readonly snubbel = [9, 9];
  readonly ihop = new Ihop(N.port.ihop);
  private forbi: [boolean, boolean][];
  private fran: P3[] = [[0, 0, 0], [0, 0, 0]];
  private grind: Kroppen;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Lavinplan, bredd: number) {
    const klar = bygg.lost(d.id), [x, y, z] = d.bom, h = bredd / 2, ut = N.bom / 2;
    this.z = this.forrZ = klar ? d.slut : d.start;
    this.upp = d.hinder.map(() => +klar);
    this.tagna = d.hinder.map(() => klar);
    this.missar = d.hinder.map(() => 0);
    this.forbi = d.hinder.map(() => [klar, klar]);
    if (klar) (this.lage = 'framme'), (this.tid = 99), (this.bom = 1);
    // Repet med vimplar på båda sidor om bommen, och kanten där backen börjar.
    for (const s of [-1, 1]) bygg.block({ x: x + s * (ut + (h - ut) / 2), topp: y + 1.6, z, b: h - ut, h: 1.6, d: 0.3, typ: 'osynlig' });
    this.grind = bygg.block({ x, topp: y + 1.6, z, b: N.bom, h: 1.6, d: 0.3, typ: 'osynlig' });
    this.grind.form.setEnabled(!klar);
    bygg.block({ x: 0, topp: y + 3, z: d.start - 1.9, b: bredd, h: 4, d: 0.4, typ: 'osynlig' });
    bygg.block({ x: 0, topp: this.hojd(d.mur) + 5, z: d.mur, b: bredd, h: 6, d: 1.4, typ: 'osynlig' });
  }
  hojd(z: number) { return hojdlinje(this.d.hojd, z); }
  get pagar() { return this.lage !== 'vantar' && this.lage !== 'oppen' && this.lage !== 'framme'; }
  private get liten() { return this.v.med('skall'); }
  /** Hindret de är på väg mot. */
  get nu() { const k = this.d.hinder.findIndex((_, n) => !this.forbi[n].every(Boolean)); return k < 0 ? this.d.hinder.length - 1 : k; }
  /** Så mycket lättare är det, efter varje miss där. */
  latt(k = this.nu) { return 1 + N.latt * Math.min(8, this.svart(k)); }
  /** Missarna vid ett hinder. Har snön hunnit i kapp dem flera gånger på vägen räknas det också, så att den som alltid är sen inte behöver lära sig varje hinder för sig. */
  private svart(k: number) { return this.missar[k] + N.vidare * this.begravda; }
  /** Så hårt har det gått: det sköts av sig självt. */
  sjalv(k: number) { return this.svart(k) >= N.sjalv; }
  hundZ(i: H) { return this.z - this.fram[i]; }
  hopphojd(i: H) { const f = this.luft[i] / N.hopp[1]; return f < 0 || f > 1 ? 0 : 4 * N.hopp[0] * f * (1 - f); }
  paIs(z: number) { return this.d.is.some(([a, b]) => z < a && z > b); }
  /** Så långt har den här hunden kvar till hindret. */
  kvar(i: H, k: number) { return this.hundZ(i) - this.d.hinder[k].z; }
  /** Nästa hinder av någon av de sorterna som ännu är i vägen. */
  nasta(...typ: Lavinhinder['typ'][]) { return this.d.hinder.findIndex((q, k) => typ.includes(q.typ) && !this.tagna[k] && !this.forbi[k].every(Boolean)); }
  /** Går det att göra något åt hindret just nu? Då syns knappen där. */
  dags(k: number) {
    const q = this.d.hinder[k], L = this.liten, S = (1 - L) as H;
    if (this.lage !== 'springer' || this.tagna[k]) return false;
    if (q.typ === 'vagg') return this.kvar(S, k) < N.stot.nar * this.latt(k) && this.kvar(S, k) > 0;
    if (q.typ === 'port') return Math.min(this.kvar(L, k), this.kvar(S, k)) < N.port.nar * this.latt(k);
    return (q.typ === 'bom' || q.typ === 'tappar') && this.kvar(L, k) < N.skall * this.latt(k) && this.kvar(L, k) > 0;
  }

  // ---------- Knappen ----------
  /** Uppe på platån: skallet skakar av snön som tynger ner bommen. */
  skall(h: HundLage, i: H) {
    if (this.lage !== 'vantar' || Math.hypot(h.x - this.d.bom[0], h.z - this.d.bom[2]) > INST.forma.radie || Math.abs(h.y - this.d.bom[1]) > 1.5) return;
    this.byt('oppen');
    this.grind.form.setEnabled(false);
    this.bygg.hand('fjall:bommen', ...this.d.bom, i);
    this.bygg.framsteg();
  }
  private tryck(h: HundLage, i: H) {
    const { hinder } = this.d;
    h.antalFormaga++;
    this.bygg.hand(i === this.liten ? 'skall' : 'fjall:stot', h.x, h.y + 0.5, h.z, i);
    if (i !== this.liten && this.stot[i] > N.stot.tid + N.stot.vila) this.stot[i] = 0;
    // Porten: den som är först väntar en kort stund på vännen.
    const p = this.nasta('port');
    if (p >= 0 && this.kvar(i, p) < N.port.nar * this.latt(p)) {
      // Trycker de precis samtidigt slår smällen också tillbaka snön.
      const o = (1 - i) as H, dubbel = dubbelt(this.v, i, this.ihop.sedan[o], (this.kvar(i, p) - N.port.slag) / Math.max(3, this.fart));
      this.ihop.bas = N.port.ihop * this.latt(p);
      this.ihop.tryck(i);
      if (dubbel && medDatorn(this.v)) this.ihop.tryck(o);
      if (dubbel) (this.tryckt = N.port.trycks), this.bygg.hand('dubbel', 0, h.y + 3.4, hinder[p].z + 1);
      this.bygg.hand('fjall:knakar', 0, h.y + 1, hinder[p].z, i, p);
      if (this.ihop.bada) this.ihop.glom(), this.oppna(p, i);
    }
    if (i !== this.liten) return;
    hinder.forEach((q, k) => {
      const kvar = this.kvar(i, k);
      if ((q.typ === 'bom' || q.typ === 'tappar') && !this.tagna[k] && kvar > -0.6 && kvar < N.skall * this.latt(k)) this.oppna(k, i);
    });
  }
  private oppna(k: number, i?: H) {
    if (this.tagna[k]) return;
    const q = this.d.hinder[k];
    this.tagna[k] = true;
    this.bygg.hand(q.typ === 'bom' ? 'fjall:bommen' : q.typ === 'tappar' ? 'fjall:tappregn' : q.typ === 'port' ? 'fjall:porten' : 'fjall:vaggen', 0, this.hojd(q.z) + 1, q.z, i, k);
    if (i === undefined) return;
    this.bygg.framsteg();
    // Det som hundarna slår upp smäller emot snön: den vräks tillbaka en bit, och sedan tar den in på dem igen.
    if (this.lage !== 'springer') return;
    this.tryckt = Math.max(this.tryckt, N.hejdas);
    this.bygg.hand('fjall:hejdas', 0, this.hojd(this.z + this.avst), this.z + this.avst, undefined, k);
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord !== this.d.id) return false;
    const [x0, y0, z0] = [h.x, h.y, h.z], [fx, fy, fz] = this.fran[i], springer = this.lage === 'springer';
    let x = this.sida[i], z = this.hundZ(i), y = this.hojd(z), vinkel = Math.PI, skakar = 0;
    h.snurr = 0;
    if (this.lage === 'rasar') {
      // Först vänder de sig om och ser vad som kommer. Sedan springer de.
      const f = mjuk(klam((this.tid - N.rasar + 1.1) / 1.1, 0, 1));
      (x = fx + (x - fx) * f), (z = fz + (z - fz) * f), (y = Math.max(this.hojd(z), fy * (1 - f)));
      vinkel = this.tid < 0.5 || this.tid > N.rasar - 1.3 ? Math.PI : i ? 0.3 : -0.3;
    } else if (this.lage === 'vitt' || this.lage === 'skakar') {
      // Bara huvudena och en svans sticker upp ur snön. Sedan skakar de av sig och hoppar upp.
      const f = this.lage === 'vitt' ? 0 : klam((this.skakat - 0.6) / 0.4, 0, 1);
      y += -N.djup * this.v.typer[i].kropp.hojd * (1 - mjuk(f)) * this.tackt + Math.sin(f * Math.PI) * 0.5;
      skakar = this.lage === 'skakar' && f < 1 ? 1 : 0;
    } else {
      if (springer) this.spring(h, i, s);
      (x = this.sida[i]), (z = this.hundZ(i)), (y = this.hojd(z) + this.hopphojd(i));
      const f = this.snubbel[i] / N.snubblar;
      if (f < 1) (h.snurr = mjuk(f) * Math.PI * 2), (y += Math.sin(f * Math.PI) * 0.45);
    }
    const mark = y < this.hojd(z) + 0.03;
    Object.assign(h, { x, y, z, vx: (x - x0) / DT, vy: mark ? 0 : (y - y0) / DT, vz: (z - z0) / DT, paMarken: mark, fast: '', hallerFormaga: s.hallerFormaga, skakar });
    vand(h, vinkel, 9);
    return true;
  }
  /** Spaken: mot kameran är framåt, och åt sidan är åt samma håll som i bilden. */
  private spring(h: HundLage, i: H, s: Styrning) {
    const z = this.hundZ(i), is = this.paIs(z) && this.luft[i] < 0, faller = this.snubbel[i] < N.snubblar, o = (1 - i) as H;
    if (s.formaga > 0 && !faller) this.tryck(h, i);
    if (!is) this.sidfart[i] += (-s.x * N.sidled * +!faller - this.sidfart[i]) * Math.min(1, 11 * DT);
    const isar = this.sida[i] - this.sida[o], langs = this.fram[i] - this.fram[o];
    // De springer bredvid varandra, aldrig i varandra.
    const trang = Math.abs(langs) < 1.2 ? Math.max(0, 0.95 - Math.abs(isar)) * 5 * (Math.sign(isar) || (i ? 1 : -1)) : 0;
    this.sida[i] = klam(this.sida[i] + (this.sidfart[i] + trang) * DT, -this.d.bredd, this.d.bredd);
    this.fram[i] = klam(this.fram[i] + (is ? 0 : s.z * N.langs * DT) - (faller ? 2.4 * DT : 0) + (this.stot[i] < N.stot.tid ? N.stot.fart * DT : 0), -N.spann, N.spann);
    const kant = this.nasta('spricka'), hoppa = s.hopp > 0 || (kant >= 0 && this.sjalv(kant) && this.kvar(i, kant) < 2.2);
    if (hoppa && this.luft[i] < 0 && !faller) (this.luft[i] = 0), h.antalHopp++, this.bygg.hand('fjall:skuttar', h.x, h.y, h.z, i);
  }

  /** Från den tredje gången går det fortare att komma upp ur snön och iväg igen. */
  private get igen() { return this.begravda > 2 ? 0.65 : 1; }
  /** Så långt de har kommit med att skaka av sig snön, från 0 till 1. */
  get skakat() { return this.lage === 'skakar' ? klam(this.tid / (N.skakar * this.igen), 0, 1) : 0; }

  // ---------- Snön och hindren ----------
  steg() {
    const { d, v } = this;
    this.forrZ = this.z;
    this.forrAvst = this.avst;
    if (this.lage !== 'vantar') this.bom = Math.min(1, this.bom + DT / 0.45);
    this.tid += DT;
    d.hinder.forEach((_, k) => { if (this.tagna[k]) this.upp[k] = Math.min(1, this.upp[k] + DT / N.oppnas); });
    if (this.lage === 'framme' || this.lage === 'vantar') return;
    if (this.lage === 'oppen') {
      if (this.tid < 0.5 || !v.hundar.every((h) => !h.ombord && !h.bubbla && h.paMarken && h.z < d.start)) return;
      v.hundar.forEach((h, i) => { this.fran[i] = [h.x, h.y, h.z]; Object.assign(h, { ombord: d.id, fast: '' }); });
      // Den som står till vänster springer till vänster.
      const v0 = v.hundar[0].x < v.hundar[1].x;
      (this.sida[0] = v0 ? -1.2 : 1.2), (this.sida[1] = v0 ? 1.2 : -1.2);
      (this.z = this.forrZ = d.start - 3), (this.avst = this.forrAvst = N.langt);
      this.byt('rasar');
      this.bygg.framsteg();
      return this.bygg.hand('fjall:slapper', 0, d.bom[1] + 6, d.bom[2] + 22);
    }
    for (const i of [0, 1] as const) {
      this.stot[i] += DT;
      this.snubbel[i] += DT;
      if (this.luft[i] >= 0) this.luft[i] = this.luft[i] + DT > N.hopp[1] ? -1 : this.luft[i] + DT;
    }
    this.ihop.steg();
    if (this.lage === 'rasar') {
      this.avst = N.langt + (N.avst - N.langt) * mjuk(klam((this.tid - 0.8) / (N.rasar - 0.8), 0, 1));
      if (this.tid >= N.rasar) this.byt('springer'), (this.fart = 3), this.bygg.framsteg();
      return;
    }
    if (this.lage === 'vitt') {
      // De tvärnitar, och snön rullar över dem.
      this.fart *= 1 - 14 * DT;
      this.z -= this.fart * DT;
      this.avst = Math.max(-6, this.avst - N.over * DT);
      if (this.tid < N.vitt * this.igen) return;
      this.borjaOm();
      return;
    }
    if (this.lage === 'skakar') {
      if (this.tid >= N.skakar * this.igen) this.byt('springer'), (this.fart = 3.4), this.bygg.framsteg();
      return;
    }
    if (this.lage === 'stannar') {
      // Snön slår i muren och kommer inte längre.
      const f = klam(this.tid / N.stannar, 0, 1), front = Math.max(d.mur + 0.9, this.z + this.avst - 11 * DT);
      this.z = this.zFran + (d.slut - this.zFran) * (1 - (1 - f) ** 2);
      this.avst = front - this.z;
      if (f < 1) return;
      v.hundar.forEach((h, i) => Object.assign(h, { ombord: '', snurr: 0, paMarken: true, vx: 0, vy: 0, vz: 0, y: this.hojd(this.hundZ(i as H)) }));
      this.byt('framme');
      this.bygg.hand('fjall:undan', 0, this.hojd(d.slut), d.slut);
      return this.bygg.framsteg();
    }
    this.springer();
  }
  private springer() {
    const { d } = this, k = this.nu, [f0, f1] = N.fart, vag = klam((d.start - this.z) / (d.start - d.mur), 0, 1), snubblar = this.snubbel.some((t) => t < N.snubblar);
    // Från den andra missen på samma ställe går det långsammare, och lite långsammare till för varje miss.
    const vill = ((f0 + (f1 - f0) * vag) / (1 + N.lugnt * Math.max(0, this.missar[k] - 1))) * (snubblar ? 0.62 : 1);
    this.fart += (vill - this.fart) * Math.min(1, 3 * DT);
    this.z -= this.fart * DT;
    const bakat = Math.min(this.tryckt, N.rullar * 0.8 * DT), port = this.nasta('port');
    this.tryckt -= bakat;
    this.avst += bakat;
    if (port >= 0) { const nar = Math.min(this.kvar(0, port), this.kvar(1, port)) - N.port.slag - INST.dubbel.syns * this.fart; if (nar <= 0 && nar + this.fart * DT > 0) this.bygg.hand('glimt', 0, this.hojd(d.hinder[port].z) + 1.5, d.hinder[port].z + 0.5); }
    const narmare = Math.min(this.skuld, N.rullar * DT);
    this.skuld -= narmare;
    this.avst += narmare ? -narmare : Math.max(-N.tarin * DT, Math.min(N.hamtar * DT, N.avst - this.avst));
    for (const i of [0, 1] as const) d.hinder.forEach((q, n) => { if (!this.forbi[n][i] && this.kvar(i, n) < N.kropp[q.typ]) this.moter(i, n); });
    if (this.lage !== 'springer') return;
    if (this.hundZ(0) < d.mur - 1.4 && this.hundZ(1) < d.mur - 1.4) {
      this.byt('stannar');
      this.zFran = this.z;
      this.bygg.hand('fjall:muren', 0, this.hojd(d.mur) + 2, d.mur);
    }
  }
  /** Hunden är framme vid hindret. */
  private moter(i: H, k: number) {
    const q = this.d.hinder[k], L = this.liten;
    if (q.typ === 'spricka') {
      const kvar = this.kvar(i, k);
      // Den som är precis för sen får en tiondel till.
      if (this.hopphojd(i) > 0.12 || (this.luft[i] >= 0 && this.luft[i] < 0.1)) return kvar < -N.kropp.spricka ? this.klarar(i, k) : undefined;
      if (kvar > -0.25) return;
      return this.traff(i, k);
    }
    if (q.typ === 'sten') return Math.abs(this.sida[i] - (q.x ?? 0)) < N.sten && this.hopphojd(i) < 0.55 && !this.sjalv(k) ? this.traff(i, k) : this.klarar(i, k);
    if (q.typ === 'vagg' && !this.tagna[k] && i !== L && (this.stot[i] < N.stot.tid || this.sjalv(k))) this.oppna(k, i);
    if (this.tagna[k] || this.sjalv(k)) return this.oppna(k), this.klarar(i, k);
    // Porten håller. Då är snön framme.
    if (q.typ === 'port') return this.missar[k]++, this.fast(k);
    this.traff(i, k);
    this.oppna(k);
  }
  private klarar(i: H, k: number) {
    this.forbi[k][i] = true;
    if (this.forbi[k].every(Boolean)) this.bygg.hand('fjall:forbi', this.sida[i], this.hojd(this.z), this.d.hinder[k].z, undefined, k);
  }
  private traff(i: H, k: number) {
    const h = this.v.hundar[i];
    this.forbi[k][i] = true;
    this.missar[k]++;
    this.snubbel[i] = 0;
    this.luft[i] = -1;
    this.skuld += N.traff / this.latt(k);
    this.bygg.hand('fjall:snubblar', h.x, h.y + 0.4, h.z, i, k);
    if (this.avst - this.skuld < N.narmast) this.fast(k);
  }
  private fast(k: number) {
    this.missar[k] = Math.max(1, this.missar[k]);
    this.begravda++;
    this.senast = k;
    this.skuld = 0;
    this.byt('vitt');
    this.bygg.hand('fjall:begravd', 0, this.hojd(this.z), this.z, undefined, k);
  }
  private senast = 0;
  private zFran = 0;
  /** Från den senaste platsen de sprang förbi. Allt framför den är som från början. */
  private borjaOm() {
    const { platser, hinder } = this.d, z = platser.filter((p) => p >= Math.max(this.z, hinder[this.senast].z + 9)).at(-1) ?? platser[0];
    this.z = this.forrZ = z;
    this.avst = this.forrAvst = N.avst;
    for (const i of [0, 1] as const) (this.fram[i] = 0), (this.sidfart[i] = 0), (this.luft[i] = -1), (this.stot[i] = this.snubbel[i] = 9), (this.sida[i] = Math.sign(this.sida[i] || i - 0.5) * 1.2);
    if (this.sida[0] === this.sida[1]) this.sida[1] *= -1;
    this.ihop.glom();
    hinder.forEach((q, k) => { if (q.z < z) (this.tagna[k] = false), (this.upp[k] = 0), (this.forbi[k] = [false, false]); });
    this.byt('skakar');
    this.bygg.hand('fjall:gravfram', 0, this.hojd(z), z);
  }
  private byt(l: Lavinen['lage']) {
    this.lage = l;
    this.tid = 0;
  }
  losta() { return this.lage === 'framme' ? [this.d.id] : []; }

  // ---------- Datorns hund ----------
  kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], L = this.liten;
    if (h.ombord !== this.d.id) return this.lage === 'oppen' && !h.ombord && !h.bubbla && Math.abs(h.y - this.d.bom[1]) < 1 && h.z < this.d.bom[2] + 9 ? this.genomBommen(h, i, s) : null;
    if (this.lage !== 'springer') return s;
    const { hinder } = this.d, takt = this.v.stegNr % 9 === 0, sten = hinder.findIndex((q, k) => q.typ === 'sten' && !this.forbi[k][i] && this.kvar(i, k) < 13 && this.kvar(i, k) > -1), o = (1 - i) as H;
    // Den vars tur det är springer först.
    const nasta = this.nasta('vagg', 'bom', 'tappar', 'port'), min = nasta >= 0 && (hinder[nasta].typ === 'port' || (hinder[nasta].typ === 'vagg') === (i !== L)), vill = min && this.kvar(i, nasta) < 16 ? 0.9 : -0.7;
    let x = this.sida[i] < 0 || (this.sida[i] === 0 && !i) ? -1.3 : 1.3;
    if (sten >= 0) { const sx = hinder[sten].x!, a = sx + 1.6, b = sx - 1.6; x = Math.abs(a - this.sida[i]) < Math.abs(b - this.sida[i]) && a < this.d.bredd ? a : b < -this.d.bredd ? a : b; }
    if (Math.abs(x - this.sida[o]) < 0.9 && sten < 0) x = -x;
    const ut: Styrning = { ...s, x: klam((this.sida[i] - x) * 1.6, -1, 1), z: klam((vill - this.fram[i]) * 1.4, -1, 1), hopp: 0, formaga: 0, hallerFormaga: false };
    const kant = hinder.findIndex((q, k) => q.typ === 'spricka' && !this.forbi[k][i]);
    if (kant >= 0 && this.luft[i] < 0 && this.kvar(i, kant) < this.fart * 0.4) return { ...ut, hopp: 1 };
    const p = this.nasta('port');
    if (p >= 0 && p === nasta && this.kvar(i, p) < N.port.nar) {
      // Den svarar på vännens tryck, och börjar själv först i sista stund.
      if (this.ihop.svara(i) || (this.kvar(i, p) < 5.6 && this.ihop.vantar === null && takt)) return { ...ut, formaga: 1 };
      return ut;
    }
    if (nasta < 0 || !min) return ut;
    const kvar = this.kvar(i, nasta);
    return i === L ? { ...ut, formaga: +(takt && kvar < N.skall * 0.72) } : { ...ut, formaga: +(takt && kvar < this.fart * 0.42 + 1.2) };
  }
  private genomBommen(h: HundLage, i: H, s: Styrning) {
    const [x, , z] = this.d.bom, dx = i === this.liten ? -0.9 : 0.9;
    return h.z > z + 0.8 && Math.abs(h.x - x - dx) > 0.7 ? ga(s, h, x + dx, z + 1.4, 0.2) : ga(s, h, x + dx, this.d.start - 0.8, 0.3);
  }
}
