import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { klam, type P3 } from '../fjallvagar';
import { ga, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kraft, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';

/** Kroppens radie jämfört med bollens. Är den mindre hamnar den som knuffar med huvudet inne i sanden. */
const KANT = 1;
const DT = INST.steg, N = INST.oken.boll;

/** Bollen av sand vid dynens fot, muren tvärs över öknen som den ska igenom, och blomman där skarabén vilar. */
export interface Bollplan {
  x: number;
  r: number;
  /** Där den ligger från början, där backen börjar och krönet. */
  z: number;
  fot: number;
  kron: number;
  topp: number;
  /** Mittens läge när den står mot muren, och den spruckna biten av muren: mitten, bredden, djupet och överkanten. */
  vid: number;
  /** `rasar` är det av muren som faller åt vänster när bollen slår igenom: från x, till x och hur högt. Så mycket som `kvar` står kvar. */
  mur: { z: number; b: number; d: number; topp: number; kvar: number; rasar: [x0: number, x1: number, topp: number][] };
  /** Där den landar på andra sidan, och där den sjunker i den lösa sanden. */
  slut: number;
  blubb: number;
  blomma: P3;
}

/**
 * Skarabén gör den lilla jättestark en kort stund. Hon skäller på den, och då flyger den upp på hennes rygg och lyfter med.
 * Så stark att hon rullar en boll som är stor som ett hus uppför dynen helt själv. Men kraften räcker inte ända fram, och då rullar bollen tillbaka om inte den stora tar emot och håller den.
 * Medan hon håller hämtar den lilla skarabén igen. Framme vid muren trycker de samtidigt tills den spricker.
 */
export class Bollen {
  z: number;
  y: number;
  /** Hur långt den har rullat, i meter, för bilden. */
  rullat = 0;
  /** Vilka som trycker just nu. */
  readonly trycker: [boolean, boolean] = [false, false];
  lage: 'ligger' | 'rasar' | 'borta' = 'ligger';
  /** Sekunder i läget. */
  tid = 0;
  /** Sekunder kvar som jättestark, och hur länge det räckte från början. */
  stark = 0;
  hel = 1;
  /** Skarabén: på bollen, på väg till den lilla, på hennes rygg, på väg till blomman eller i den. `t` går från 0 till 1 när den flyger. */
  bagge: 'boll' | 'till' | 'rygg' | 'hem' | 'blomma' = 'boll';
  t = 0;
  /** Hur sprucken muren är: 0 är hel, och vid 3 går den sönder. */
  sprickor = 0;
  /** Håller den stora emot just nu? */
  haller = false;
  readonly lugnet = new Lugnet();
  private fart = 0;
  private hogst = 0;
  private kropp: Kroppen;
  private toppen: Kroppen;
  private mur: Kroppen[];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Bollplan) {
    this.z = this.hogst = d.z;
    this.y = 0;
    this.kropp = bygg.rund(d.x, d.r * 1.62, d.z, d.r * KANT, d.r * 1.62, true);
    this.toppen = bygg.rund(d.x, d.r * 2, d.z, d.r * 0.56, d.r * 1.2, true);
    this.mur = [
      bygg.block({ x: d.x, topp: d.mur.topp, z: d.mur.z, b: d.mur.b, h: d.mur.topp - d.topp + 0.3, d: d.mur.d, typ: 'osynlig' }),
      ...d.mur.rasar.map(([a, b, topp]) => bygg.block({ x: (a + b) / 2, topp, z: d.mur.z, b: b - a, h: topp - d.mur.kvar + 0.1, d: d.mur.d, typ: 'osynlig' })),
    ];
    if (bygg.lost('ormen')) this.oppna(), (this.lage = 'borta'), (this.bagge = 'blomma');
  }
  private get liten() {
    return this.v.med('skall') as 0 | 1;
  }
  private get stor() {
    return this.v.med('klibb') as 0 | 1;
  }
  private oppna() {
    for (const k of [this.kropp, this.toppen, ...this.mur]) k.form.setEnabled(false);
  }
  /** Markens höjd under bollen. */
  mark(z: number) {
    const { fot, kron, topp } = this.d;
    return z < kron - 0.8 || z > fot ? 0 : (topp * (fot - Math.max(z, kron))) / (fot - kron);
  }
  /** Hon växer en bit medan hon är stark. */
  kraft(i: 0 | 1): Kraft | null {
    return this.stark > 0 && i === this.liten ? { skala: N.skala } : null;
  }
  /** 3, 2, 1 och 0: glansen tonar ut i tre steg. */
  styrka() {
    return this.stark <= 0 ? 0 : Math.min(3, Math.ceil(this.stark / N.tonar));
  }
  /** Var skarabén sitter just nu. */
  sits(): P3 {
    const L = this.v.hundar[this.liten], rygg: P3 = [L.x, L.y + 0.9 * (L.skala ?? 1), L.z], pa: P3 = [this.d.x, this.y + this.d.r * 2, this.z], f = this.t, mellan = (a: P3, b: P3): P3 => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + Math.sin(f * Math.PI) * 1.4, a[2] + (b[2] - a[2]) * f];
    return this.bagge === 'boll' ? pa : this.bagge === 'rygg' ? rygg : this.bagge === 'blomma' ? this.d.blomma : this.bagge === 'till' ? mellan(this.fran, rygg) : mellan(this.fran, this.d.blomma);
  }
  private fran: P3 = [0, 0, 0];
  /** Hör skarabén ett skall härifrån? */
  hor(h: { x: number; z: number }) {
    const [x, , z] = this.sits();
    return this.lage === 'ligger' && (this.bagge === 'boll' || this.bagge === 'blomma') && Math.hypot(h.x - x, h.z - z) < N.hor;
  }
  skall(h: HundLage, i: 0 | 1) {
    if (!this.hor(h)) return;
    this.fran = this.sits();
    this.bagge = 'till';
    this.t = 0;
    this.bygg.hand('oken:baggen', ...this.fran, i);
  }
  /** Står hunden bakom bollen, så nära att den rör vid den? */
  bakom(i: 0 | 1) {
    const h = this.v.hundar[i], { x, r } = this.d, dz = h.z - this.z;
    return !h.ombord && !h.bubbla && dz > r * 0.45 && Math.hypot(h.x - x, dz) < r * KANT + this.v.typer[i].kropp.radie + 0.35 && h.y < this.mark(h.z) + 1;
  }
  private stall() {
    const { x, r } = this.d;
    this.kropp.form.setTranslation({ x, y: this.y + r * 0.81, z: this.z });
    this.toppen.form.setTranslation({ x, y: this.y + r * 1.4, z: this.z });
  }
  /** Skarabén flyger dit den ska, och kraften tar slut efter en stund. */
  private flyger() {
    if (this.bagge === 'till' && (this.t += DT / N.flyger) >= 1) {
      const h = this.v.hundar[this.liten];
      this.bagge = 'rygg';
      this.stark = this.hel = N.stark * (1 + 0.45 * ((this.lugnet.tid - 1) / 0.16));
      this.bygg.hand('oken:stark', h.x, h.y + 0.6, h.z, this.liten);
      this.bygg.framsteg();
    }
    if (this.bagge === 'hem' && (this.t += DT / N.hem) >= 1) this.bagge = 'blomma';
    if (this.bagge !== 'rygg') return;
    this.stark -= DT;
    if (this.stark > 0 && this.lage === 'ligger') return;
    const h = this.v.hundar[this.liten];
    this.stark = 0;
    this.fran = this.sits();
    this.bagge = 'hem';
    this.t = 0;
    this.bygg.hand('oken:starkslut', h.x, h.y + 0.6, h.z, this.liten);
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { d, v, liten, stor } = this;
    this.tid += DT;
    this.flyger();
    if (this.lage === 'rasar') return this.rasar();
    if (this.lage !== 'ligger') return;
    for (const i of [0, 1] as const) {
      this.trycker[i] = this.bakom(i) && (styr[i].z < -0.35 || (i === stor && styr[i].hallerFormaga));
      if (!this.trycker[i]) continue;
      v.hundar[i].knuffar = true;
      // Den som trycker rakt hålls kvar bakom bollen, i stället för att glida av den runda sidan.
      if (Math.abs(styr[i].x) < 0.6) this.bygg.skjuts(i, klam((d.x + (i === liten ? -0.72 : 0.72) - v.hundar[i].x) * 9, -6, 6), 0);
    }
    const lyfter = this.trycker[liten] && this.stark > 0, uppe = this.z < d.fot - 0.2, vid = this.z < d.vid + 0.02;
    this.haller = this.trycker[stor] && uppe && !lyfter;
    // Utan kraft rullar den tillbaka, om inte den stora håller emot. Då glider hon bara sakta neråt.
    const mal = lyfter ? (vid ? 0 : -N.fart) : !uppe ? +(this.z < d.z - 0.02) : this.trycker[stor] ? (vid ? 0 : N.glider) : N.tillbaka;
    this.fart += klam(mal - this.fart, -9 * DT, (mal > this.fart && !lyfter && !this.trycker[stor] ? 2.4 : 9) * DT);
    const fore = this.z;
    this.z = klam(this.z + this.fart * DT, d.vid, d.z);
    this.rullat += fore - this.z;
    this.y = this.mark(this.z);
    this.stall();
    this.hogst = Math.min(this.hogst, this.z);
    v.hundar.forEach((h, i) => {
      // Ingen kläms: den som står framför glider undan åt sidan, och den som står bakom följer med ner.
      const dx = h.x - d.x, nara = Math.hypot(dx, h.z - this.z) < d.r * KANT + v.typer[i].kropp.radie + 0.15;
      if (nara && h.z < this.z && this.fart < -0.1) this.bygg.skjuts(i as 0 | 1, (dx < 0 ? -1 : 1) * 4, 0);
      if (nara && h.z > this.z && this.fart > 0.1) this.bygg.skjuts(i as 0 | 1, 0, this.fart + 0.4);
    });
    if (Math.abs(this.fart) > 0.3 && v.stegNr % 24 === 0) this.bygg.hand('oken:bollrullar', d.x, 0.4 + this.y, this.z, undefined, this.fart < 0 ? 0 : 1);
    if (!lyfter && !this.haller && this.trycker.some(Boolean) && v.stegNr % 50 === 0) this.bygg.hand('oken:bollstretar', d.x, 1 + this.y, this.z + d.r);
    // Den kom ända ner igen.
    if (fore < d.fot && this.z >= d.fot && this.fart > 0) this.lugnet.miss(), this.bygg.hand('oken:bollner', d.x, 0.4, this.z);
    if (!vid || !lyfter || !this.trycker[stor]) return;
    const forut = Math.floor(this.sprickor);
    this.sprickor += DT / N.spricker;
    const nu = Math.floor(this.sprickor);
    if (nu === forut) return;
    if (nu < 3) return this.bygg.hand('oken:murspricka', d.x, d.topp + 1.2, d.mur.z + 0.5, undefined, nu);
    this.lage = 'rasar';
    this.tid = 0;
    this.oppna();
    this.lugnet.traff();
    this.bygg.framsteg();
    this.bygg.hand('oken:murkrasch', d.x, d.topp + 1, d.mur.z);
  }
  /** Rakt genom muren, ner på andra sidan och ut i den lösa sanden, där den sjunker. */
  private rasar() {
    const { d } = this, fore = this.z, [a, b, c, e] = N.ras, t = this.tid;
    if (t < a) (this.z = d.vid + (d.kron - 0.8 - d.vid) * (t / a)), (this.y = d.topp * klam((d.fot - this.z) / (d.fot - d.kron), 0, 1));
    else if (t < a + b) { const f = (t - a) / b; (this.z = d.kron - 0.8 + (d.slut - d.kron + 0.8) * f), (this.y = d.topp * (1 - f * f)); }
    else if (t < a + b + c) { const f = (t - a - b) / c; if (t - DT < a + b) this.bygg.hand('oken:bollduns', d.x, 0.3, this.z); (this.y = 0), (this.z = d.slut + (d.blubb - d.slut) * (1 - (1 - f) ** 2)); }
    else { const f = (t - a - b - c) / e; if (t - DT < a + b + c) this.bygg.hand('oken:bollblubb', d.x, 0.2, d.blubb); (this.z = d.blubb), (this.y = -d.r * 2.3 * f * f * (3 - 2 * f)); if (f >= 1) (this.lage = 'borta'), (this.tid = 0); }
    this.rullat += fore - this.z;
  }
  /** Var var och en ska vara. */
  dit(i: 0 | 1): Mal | null {
    const { d } = this, h = this.v.hundar[i], liten = i === this.liten, x = d.x + (liten ? -0.72 : 0.72);
    if (this.lage !== 'ligger') return h.z < d.mur.z ? null : { x, z: d.slut - 0.6, nara: 0.3 };
    const [bx, , bz] = d.blomma;
    if (liten && this.stark <= 0 && this.bagge !== 'till' && this.z < d.fot) return { x: bx + 1.4, z: bz + 1.2, nara: 0.5, gor: 'skall' };
    return { x, z: this.z + d.r * KANT + 0.35, nara: 0.4, gor: liten && this.stark <= 0 ? 'skall' : undefined };
  }
  /** Datorns hund: den stora lutar sig mot bollen hela tiden, och den lilla hämtar skarabén så snart vännen står rätt. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const { d, v } = this, h = v.hundar[i], van = i ? 0 : 1, V = v.hundar[van], liten = i === this.liten, langt = Math.hypot(V.x - d.x, V.z - this.z);
    // Genom hålet i muren och rakt ner på andra sidan.
    if (this.lage !== 'ligger' && h.z < d.z + 3 && h.z > d.mur.z - 1.4 && (ledare || V.z < d.kron)) {
      const x = d.x + (liten ? -0.8 : 0.8);
      return h.z > d.kron + 0.8 ? ga(s, h, x, d.kron + 0.4, 0.2) : { ...s, x: klam((x - h.x) * 0.8, -1, 1), z: -1 };
    }
    if (this.lage !== 'ligger' || h.z > d.z + 9 || h.z < d.mur.z || (ledare ? v.moment()?.id !== 'skaraben' : langt > 13)) return null;
    const x = d.x + (liten ? -0.72 : 0.72), bak = this.z + d.r * KANT + v.typer[i].kropp.radie;
    if (liten && this.stark <= 0 && this.bagge !== 'till') {
      const redo = this.z > d.fot ? langt < d.r + 2.6 : this.haller || this.fart > 1;
      const [bx, , bz] = this.bagge === 'hem' ? d.blomma : this.sits(), mal: [number, number] = this.bagge === 'boll' ? [x, bak + 0.5] : [bx + 1.4, bz + 1.2];
      return { ...ga(s, h, ...mal, 0.4), formaga: +(redo && this.hor(h) && v.stegNr % 50 === 0) };
    }
    // Den som är framför bollen går runt den först.
    if (h.z < bak - 0.5) return ga(s, h, d.x + (Math.sign(h.x - d.x) || (liten ? -1 : 1)) * (d.r + 1.1), bak + 0.9);
    if (Math.abs(h.x - x) > 0.45 || h.z > bak + 0.9) return ga(s, h, x, bak + 0.15, 0.1);
    return { ...s, x: klam((x - h.x) * 0.8, -1, 1), z: -1 };
  }
  runt(): [number, number, number][] {
    return this.lage === 'ligger' ? [[this.d.x, this.z, this.d.r * KANT]] : [];
  }
}
