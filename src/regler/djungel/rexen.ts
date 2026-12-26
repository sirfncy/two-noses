import { INST } from '../../installningar';
import { klam, vand, type Skuttare } from '../fjallvagar';
import { ga, Ihop, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.rex;

export interface Rexplan {
  /** Där den står, och hur stor den är nertill. */
  plats: [x: number, z: number];
  r: number;
  /** Foten med taggen, och foten den stampar med. */
  tagg: [x: number, z: number];
  stamp: [x: number, z: number];
  port: number;
  /** Skatthögen med det stora benet, som den har en fot på. */
  hog: { x: number; z: number; r: number; ben: number };
}
/** En ring i marken efter ett stamp. */
export interface Stampring { x: number; z: number; r: number; traff: [boolean, boolean] }

/** Tyrannosaurien har en tagg i foten och är arg för det. Skallet får den att lyfta på foten, och den stora drar. Tre drag, och sist håller skallen i takt foten uppe. */
export class Rexen extends Del {
  lage: 'arg' | 'fri' | 'glad' = 'arg';
  tid = 0;
  /** Så högt är foten lyft, 0–1, och sekunder till innan den kommer ner. */
  fot = 0;
  lyft = 0;
  /** Sekunder sedan foten kom upp. Takten räknas därifrån. */
  uppe = 0;
  /** Hur många drag som är klara, och hur långt det här har kommit. */
  drag = 0;
  drar = 0;
  /** Sekunder av hoppande på ett ben efter ett drag. */
  yr = 0;
  vila = 1;
  private iRad = 0;
  /** Har den stampat sedan sist? Först då går det att skälla på tån igen. */
  stampat = false;
  readonly ringar: Stampring[] = [];
  port = 0;
  /** Tassen på skatthögen: 1 är nere. */
  tass = 1;
  private uppTid = 0;
  readonly ihop = new Ihop(INST.dino.samtidigt + 0.15);
  readonly lugnet = new Lugnet();
  private porten: Kroppen;
  private hogen: Kroppen;

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Rexplan, bredd: number) {
    super(v, bygg, skutt);
    if (bygg.lost('rexen')) (this.lage = 'glad'), (this.port = 1), (this.drag = 3);
    this.porten = bygg.block({ x: 0, topp: 6, z: d.port, b: bredd, h: 6.2, d: 1.2, typ: 'mur' });
    this.porten.form.setEnabled(this.port < 1);
    this.hogen = bygg.rund(d.hog.x, 2.4, d.hog.z, d.hog.r, 2.5, true);
    bygg.rund(d.plats[0], 4, d.plats[1], d.r, 4.1, true);
  }
  /** I det sista dragen ska skallen komma i takt: 0 är mitt i slaget, och 1 är så långt ifrån det går. */
  get ifran() {
    const f = (this.uppe / (N.takt * 2)) % 1;
    return Math.min(f, 1 - f) * 2;
  }
  get sista() {
    return this.drag === 2;
  }
  /** Så mycket av det sista draget är kvar när foten kommer ner: inget de första gångerna, hälften när det har gått fel några gånger och till sist allt. Annars kommer den som bara hinner ett skall per lyft aldrig loss. */
  private get kvar() {
    return this.lugnet.hjalper ? klam(0.5 + (this.lugnet.marginal - 1.66) * 0.65, 0.5, 1) : 0;
  }
  /** Ett skall i otakt som väntar på nästa slag, i sekunder. Så blir det efter några missar. */
  private sparat = 0;
  override grepp() {
    return this.lage === 'arg' && this.fot > 0.6 ? [{ id: 'tagg', x: this.d.tagg[0], z: this.d.tagg[1], r: -3 }] : [];
  }
  override skall(h: HundLage, i: H) {
    if (this.lage === 'glad') return this.ber(h, i);
    const [x, z] = this.d.tagg;
    if (this.lage !== 'arg' || this.yr > 0 || Math.hypot(h.x - x, h.z - z) > 4.4) return;
    if (this.lyft <= 0) {
      if (!this.stampat) return this.bygg.hand('dino:otakt', x, 1, z, i);
      this.lyft = N.lyft * (this.sista ? 0.75 : 1) * Math.max(this.lugnet.tid, this.lugnet.marginal * 0.85);
      this.uppe = 0;
      return this.bygg.hand('dino:foten', x, 1, z, i, this.drag);
    }
    // Ett skall på något som hålls fast blir dubbelt så starkt.
    if (!this.sista || this.v.hundar[this.stor].fast !== 'tagg') return;
    if (this.ifran * N.takt > N.marginal * this.lugnet.marginal) {
      if (this.lugnet.hjalper) this.sparat = N.takt * 2;
      this.lugnet.miss();
      return this.bygg.hand('dino:otakt', x, 1, z, i);
    }
    this.sparat = 0;
    this.drar += 0.26;
    this.lyft = Math.max(this.lyft, N.takt * 2 + 0.7);
    this.bygg.hand('dino:takt', x, 1, z, i, Math.round(this.drar * 4));
    this.bygg.framsteg();
  }
  override klibb(h: HundLage, i: H) {
    if (this.lage === 'glad') this.ber(h, i);
  }
  private ber(h: HundLage, i: H) {
    const { hog } = this.d;
    if (Math.hypot(h.x - hog.x, h.z - hog.z) < 6.5) this.ihop.tryck(i);
  }
  steg() {
    const { d, v } = this, stor = v.hundar[this.stor];
    this.tid += DT;
    this.ihop.steg();
    this.ringarna();
    if (this.lage === 'fri') return this.tackar();
    if (this.lage === 'glad') {
      if (this.ihop.bada) this.ihop.glom(), (this.uppTid = 4), this.hogen.form.setEnabled(false), this.bygg.hand('dino:tassen', d.hog.x, 1, d.hog.z), this.bygg.framsteg();
      this.uppTid -= DT;
      const nara = v.hundar.some((h) => Math.hypot(h.x - d.hog.x, h.z - d.hog.z) < d.hog.r + 0.7), upp = this.uppTid > 0 || (this.tass < 0.5 && nara);
      if (!upp && this.tass < 0.5) this.hogen.form.setEnabled(true);
      this.tass = klam(this.tass + (upp ? -DT / 0.4 : DT / 0.6), 0, 1);
      return;
    }
    if (!v.hundar.some((h) => h.z < d.tagg[1] + 11)) return;
    this.yr = Math.max(0, this.yr - DT);
    const fore = this.fot;
    this.fot = klam(this.fot + (this.lyft > 0 || this.yr > 0 ? DT / 0.25 : -DT / 0.16), 0, 1);
    if (this.lyft > 0) {
      this.uppe += DT;
      this.lyft -= DT;
      if (this.sparat > 0 && (this.sparat -= DT) > 0 && this.ifran * N.takt < 0.05) this.skall(v.hundar[this.liten], this.liten);
      if (stor.fast === 'tagg') {
        if (!this.sista) this.drar += DT / N.drar;
        if (this.drar >= 1) return this.draget();
      } else if (!this.sista) this.drar = 0;
      if (this.lyft <= 0) {
        // Foten kommer ner igen, och den som höll i får släppa.
        if (stor.fast === 'tagg') stor.fast = '';
        this.drar *= this.sista ? this.kvar : 0;
        this.lugnet.miss();
        this.vila = 0.5;
        this.bygg.hand('dino:fotner', d.tagg[0], 0.3, d.tagg[1]);
      }
      return;
    }
    if (this.yr > 0) return;
    if (fore > 0 && !this.fot) this.vila = Math.max(this.vila, 0.6);
    this.vila -= DT;
    if (this.vila > 0) return;
    this.ringar.push({ x: d.stamp[0], z: d.stamp[1], r: 1, traff: [false, false] });
    this.bygg.hand('dino:stamp', d.stamp[0], 0.2, d.stamp[1], undefined, this.drag);
    this.iRad++;
    const flera = this.drag > 0 && this.iRad < 2;
    if (!flera) (this.iRad = 0), (this.stampat = true);
    this.vila = flera ? N.stamp : (N.vilar + 0.9) * this.lugnet.tid;
  }
  private draget() {
    const [x, z] = this.d.tagg;
    this.drag++;
    this.drar = this.lyft = 0;
    this.iRad = 0;
    this.stampat = false;
    this.lugnet.traff();
    this.v.hundar[this.stor].fast = '';
    this.bygg.hand(this.drag > 2 ? 'dino:tagglos' : 'dino:drag', x, 1, z, this.stor, this.drag);
    this.bygg.framsteg();
    if (this.drag > 2) return void ((this.lage = 'fri'), (this.tid = 0), (this.ringar.length = 0));
    this.yr = N.yr;
    this.vila = 0.3;
  }
  private ringarna() {
    for (let k = this.ringar.length - 1; k >= 0; k--) {
      const q = this.ringar[k];
      q.r += N.ring * DT * (0.6 + 0.4 / this.lugnet.tid);
      if (q.r > 10.5) { this.ringar.splice(k, 1); continue; }
      this.v.hundar.forEach((h, i) => {
        const dx = h.x - q.x, dz = h.z - q.z, l = Math.hypot(dx, dz) || 1;
        if (q.traff[i as H] || h.bubbla || h.fast === 'tagg' || h.ombord || Math.abs(l - q.r) > N.bred || h.z < this.d.port) return;
        if (!h.paMarken && h.y > 0.25) return;
        // Ringen lyfter hunden och sätter ner den två meter längre bort, på rumpan.
        q.traff[i as H] = true;
        const x = klam(h.x + (dx / l) * 2, -12.5, 12.5), z = Math.min(h.z + Math.max(1, (dz / l) * 2.4), this.d.tagg[1] + 12);
        this.bygg.hand('dino:ringen', h.x, h.y, h.z, i);
        this.skutt.ivag(h, i as H, [x, 0, z], 0.45, 0.7);
      });
    }
  }
  /** Taggen är ute: den häpnar, slickar dem båda och ryter upp porten. */
  private tackar() {
    const t = this.tid, var_ = (nar: number) => t >= nar && t - DT < nar;
    this.fot = klam(this.fot - DT / 0.5, 0, 1);
    if (var_(1)) this.bygg.hand('dino:hapnar', this.d.plats[0], 5, this.d.plats[1]);
    if (var_(2)) this.bygg.hand('dino:slickar', this.v.hundar[0].x, 0.6, this.v.hundar[0].z);
    if (var_(3.3)) this.bygg.hand('dino:vral', this.d.plats[0], 5, this.d.plats[1]);
    for (const h of this.v.hundar) if (t > 2 && t < 2.8) h.skakar = 1;
    if (t < 3.7) return;
    if (!this.port) this.porten.form.setEnabled(false), this.bygg.hand('dino:porten', 0, 3, this.d.port);
    this.port = klam(this.port + DT / 0.9, 0, 1);
    if (this.port >= 1) (this.lage = 'glad'), (this.tid = 0), this.bygg.framsteg();
  }
  override losta() {
    return this.port >= 1 ? ['rexen'] : [];
  }
  override runt(): [number, number, number][] {
    return [[...this.d.plats, this.d.r], [this.d.hog.x, this.d.hog.z, this.d.hog.r]];
  }
  dit(i: H) {
    const [x, z] = this.d.tagg;
    return this.lage !== 'arg' ? null : this.ar(i, 'liten') ? { x: x - 1.6, z: z + 2.4, nara: 0.4 } : { x: x + 0.7, z: z + 2.2, nara: 0.4 };
  }
  /** Fram till skatthögen, och hit när tassen är uppe. */
  mal(i: H) {
    const { x, z, r } = this.d.hog, liten = this.ar(i, 'liten');
    if (this.lage !== 'glad') return null;
    return this.tass < 0.3 ? (liten ? { x, z, nara: 0.2 } : null) : { x: x + (liten ? -1.6 : 1.2), z: z + r + 1.2, nara: 0.6, gor: 'skall' as const };
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const h = this.v.hundar[i], [x, z] = this.d.tagg, liten = this.ar(i, 'liten');
    if (this.lage !== 'arg' || h.z > z + 13 || !this.fri(h) || this.v.hundar[i ? 0 : 1].z > z + 23) return null;
    const ring = this.ringar.some((q) => { const l = Math.hypot(h.x - q.x, h.z - q.z) - q.r; return l > 0 && l < 1.9; }), mal = this.dit(i)!, g = ga(s, h, mal.x, mal.z, 0.25), framme = Math.hypot(h.x - mal.x, h.z - mal.z) < 0.7, van = this.v.hundar[i ? 0 : 1];
    if (ring && h.paMarken) return { ...g, hopp: 1, hallerHopp: true };
    if (!liten) return { ...g, hallerFormaga: framme && this.fot > 0.3 };
    if (!framme || this.yr > 0) return { ...g, hallerHopp: true };
    const redo = Math.hypot(van.x - x, van.z - z) < 2.9 && van.paMarken;
    if (this.lyft <= 0) return { ...g, formaga: +(redo && this.stampat && this.fot === 0 && this.v.stegNr % 20 === 0) };
    vand(h, Math.atan2(x - h.x, z - h.z), 8);
    return { ...g, formaga: +(this.sista && van.fast === 'tagg' && this.ifran * N.takt < DT * 2) };
  }
}
