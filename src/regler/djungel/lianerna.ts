import { INST } from '../../installningar';
import { klam, vand, type P3, type Skuttare } from '../fjallvagar';
import { ga, Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.lian, FALL = 20;

/**
 * Lianerna över den varma gyttjan. De två första har en var, den tjocka bär båda, och sist kommer trapetsen:
 * den lilla flyger från sin, den stora fångar den i farten och kastar den vidare, och den lilla skäller loss en ny lian som svänger tillbaka till vännen.
 */
export type Lianvem = 'liten' | 'stor' | 'bada';
export interface Lianplan {
  /** Där den hänger, hur lång den är och vinkeln när den väntar. Vinkeln är 0 rakt ner och positiv mot kameran. */
  lianer: { x: number; y: number; z: number; l: number; vantar: number; vem: Lianvem }[];
  /** Plattformarna: där de står före, mellan och efter, från z0 till z1. */
  plan: { z0: number; z1: number; topp: number }[];
  /** Knoppen som den lilla skäller i för att lossa den sista. */
  knopp: P3;
}
interface Lian { v: number; w: number; pa: H[] }

export class Lianerna extends Del {
  readonly l: Lian[];
  readonly ihop = new Ihop(INST.dino.samtidigt + 0.1);
  readonly lugnet = new Lugnet();
  /** Den lilla på väg genom luften mot vännen, och hängande i hennes tassar. */
  flyger = -1;
  fangad = false;
  /** Har den lilla skällt loss den sista lianen? */
  lossad = false;
  /** Har den lossade lianen släppt taget? Den väntar tills den stora gungar så att de möts, annars kan det dröja en kvart minut. */
  private svanger = false;
  /** Sträcker sig den stora efter vännen? */
  stracker = false;
  readonly over = [false, false];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Lianplan) {
    super(v, bygg, skutt);
    this.l = d.lianer.map((q) => ({ v: q.vantar, w: 0, pa: [] }));
    if (bygg.lost('lianerna')) this.klar = this.lossad = this.over[0] = this.over[1] = true;
  }
  /** Lianens ände, eller en bit upp på den. */
  ande(n: number, upp = 0, v = this.l[n].v): P3 {
    const { x, y, z, l } = this.d.lianer[n];
    return [x, y - Math.cos(v) * (l - upp), z + Math.sin(v) * (l - upp)];
  }
  /** Lianen hunden hänger i, eller -1. */
  nr(i: H) {
    return this.l.findIndex((q) => q.pa.includes(i));
  }
  /** Den stora hänger upp och ner i svansen, och den lilla i tassarna. Här är tassarna, eller svansroten. */
  private plats(n: number, i: H): P3 {
    const q = this.d.lianer[n], stor = this.ar(i, 'stor'), [x, y, z] = this.ande(n, q.vem === 'bada' && !stor ? 1.7 : 0.1);
    return [x, y - (stor ? 1.45 : 0.95), z];
  }
  private plan(h: { z: number }) {
    return this.d.plan.findIndex((p) => h.z < p.z0 + 0.6 && h.z > p.z1 - 0.6);
  }
  /** Lianen man når härifrån. */
  private vid(h: HundLage, i: H) {
    if (!this.fri(h) || !h.paMarken) return -1;
    // Den tjocka bär bara två. Är vännen redan över finns det ingen att gunga med.
    const p = this.plan(h), vans = this.langt(i ? 0 : 1), ensam = p === 1 && vans > 3;
    // Är den stora redan över finns det ingen som kan fånga den lilla från den fjärde. Då hämtar bubblan den i stället.
    return this.d.lianer.findIndex((q, n) => n < 5 && !(n === 3 && vans > 5) && [0, 0, 1, 2, 2][n] === p && (q.vem === 'bada' ? !ensam : this.ar(i, q.vem)) && !this.l[n].pa.includes(i) && (q.vem === 'bada' || !this.l[n].pa.length) && Math.abs(this.l[n].v - q.vantar) < 0.12 && Math.hypot(h.x - q.x, h.z - this.ande(n)[2]) < 3.4);
  }
  override handling(h: HundLage, i: H) {
    return this.vid(h, i) >= 0 ? 'lian' : null;
  }
  override gor(h: HundLage, i: H) {
    const n = this.vid(h, i);
    this.skutt.ivag(h, i, this.plats(n, i), 0.38, 0.5, 0, () => {
      this.l[n].pa.push(i);
      h.ombord = 'lian';
      this.bygg.hand('dino:hanger', h.x, h.y, h.z, i, n);
    });
  }
  /** Hur långt det kan gunga just nu: ensam i den tjocka når det bara halvvägs. */
  private mest(n: number) {
    return (this.d.lianer[n].vem === 'bada' && !this.takt ? N.tom : N.mest) + 0.04;
  }
  /** Den som har missat flera gånger kan trycka när som helst: hoppet sparas tills lianen är framme. */
  private sparat: [boolean, boolean] = [false, false];
  /** Har den stora sträckt sig efter den lilla sedan hon fångade den? */
  private hollNyss = false;
  private ihopSparat = false;
  /** Gick det trögt nyss håller hon kvar den lilla tills den når fram, även om hon släpper för tidigt eller för sent. */
  private snall = false;
  /** Lutar sig båda åt samma håll i den tjocka? */
  takt = false;
  private pendel(n: number, styr: readonly [Styrning, Styrning]) {
    const p = this.d.lianer[n], q = this.l[n], g = N.g / p.l, bada = p.vem === 'bada', sista = n === 5 && this.svanger;
    if (!q.pa.length && !sista) {
      q.w = 0;
      q.v += klam(p.vantar - q.v, -1.6 * DT, 1.6 * DT);
      return;
    }
    // Den tjocka sitter fast tills båda hänger i den.
    if (bada && q.pa.length < 2) return;
    let a = -g * Math.sin(q.v) - (n > 3 ? 0.02 : N.broms) * q.w;
    const ihop = q.pa.filter((i) => Math.sign(styr[i].z) === Math.sign(q.w) && Math.abs(styr[i].z) > 0.3).length;
    if (bada && Math.abs(q.w) > 0.3) this.takt = ihop === 2;
    // Så långt skulle den gunga med farten den har nu.
    const langst = Math.acos(klam(Math.cos(q.v) - (q.w * q.w) / (2 * g), -1, 1));
    if (ihop && langst < this.mest(n)) a += Math.sign(q.w) * N.takt * (bada ? ihop * ihop * 0.35 : 1) * this.lugnet.marginal;
    if (langst > this.mest(n) && !bada) q.w *= 1 - 0.4 * DT;
    const fore = q.w;
    q.w += a * DT;
    q.v += q.w * DT;
    if (Math.sign(fore) !== Math.sign(q.w) && q.pa.length) this.bygg.hand('dino:vander', ...this.ande(n), q.pa[0], n);
  }
  /** Var hunden landar om den släpper nu, och hur lång tid det tar. */
  landning(n: number, i: H, kast = 1): { z: number; t: number } {
    const q = this.l[n], p = this.d.lianer[n], [, y, z] = this.plats(n, i), fart = q.w * p.l, vz = fart * Math.cos(q.v) * kast, vy = fart * Math.sin(q.v), t = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * FALL * Math.max(0.2, y - this.fram(n).topp)))) / FALL;
    return { z: z + vz * t, t };
  }
  /** Plattformen som lianen leder till. */
  private fram(n: number) {
    return this.d.plan[[1, 1, 2, 3, 3, 3][n]];
  }
  private bak(n: number) {
    return this.d.plan[[0, 0, 1, 2, 2, 2][n]];
  }
  /** Räcker det fram? Den stora når aldrig över själv från sin sista: då skulle den lilla bli kvar, för den kommer bara över med hennes hjälp. */
  nar(n: number, i: H, kast = 1) {
    return n !== 4 && this.landning(n, i, kast).z < this.fram(n).z0 + N.landar * this.lugnet.marginal;
  }
  /** Släpper lianen och flyger så långt farten räcker. Från den tjocka når båda fram eller ingen. */
  private slapp(n: number, i: H, fram = this.nar(n, i)) {
    const h = this.v.hundar[i], { z, t } = this.landning(n, i), p = this.fram(n);
    this.l[n].pa = this.l[n].pa.filter((k) => k !== i);
    h.ombord = '';
    h.antalHopp++;
    this.bygg.hand('dino:slapper', h.x, h.y, h.z, i, n);
    if (fram) {
      this.lugnet.traff();
      this.skutt.ivag(h, i, [h.x, p.topp, klam(z, p.z1 + 0.8, p.z0 - 0.9)], Math.max(0.4, t), 2.5 * t * t, 1, () => { if (n > 2) this.over[i] = true; this.bygg.hand('dino:framlian', h.x, h.y, h.z, i, n); this.bygg.framsteg(); });
    } else this.iLeran(h, i, Math.max(z, p.z0 + 0.9), t, this.bak(n));
  }
  /** Ner på ett jätteblad i gyttjan, som studsar tillbaka hunden. */
  private iLeran(h: HundLage, i: H, z: number, t: number, p: { z0: number; z1: number; topp: number }) {
    this.lugnet.miss();
    this.skutt.ivag(h, i, [h.x, -0.5, z], Math.max(0.35, t), 2 * t * t, 0, () => {
      this.bygg.hand('dino:lera', h.x, -0.4, h.z, i);
      this.skutt.ivag(h, i, [h.x, p.topp, p.z1 + 1.4], N.tillbaka + 0.35, 4, 1, () => this.bygg.hand('dino:landar', h.x, h.y, h.z, i));
    });
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord === 'fangad') {
      // Den lilla hänger i den storas tassar.
      const [x, y, z] = this.plats(4, this.stor);
      this.bygg.knapp(i, s);
      Object.assign(h, { vx: 0, vy: 0, vz: 0, x, y: y - 0.75, z, paMarken: false, fast: '', lutar: 0 });
      vand(h, Math.PI, 8);
      return true;
    }
    if (h.ombord !== 'lian') return false;
    const n = this.nr(i);
    if (n < 0) return (h.ombord = ''), false;
    const hjalp = this.lugnet.hjalper;
    this.bygg.knapp(i, s);
    const [x, y, z] = this.plats(n, i), q = this.d.lianer[n];
    Object.assign(h, { vx: 0, vy: 0, vz: this.l[n].w * q.l, x, y, z, paMarken: false, fast: '' });
    vand(h, Math.PI, 8);
    if (this.ar(i, 'stor')) this.stracker = n === 4 && s.hallerFormaga;
    if (s.hopp <= 0 && !(this.sparat[i] && q.vem !== 'bada')) return true;
    if (q.vem === 'bada') {
      if (this.l[n].pa.length < 2) this.tillbaka(h, i, n);
      else this.ihop.tryck(i), h.antalHopp++, this.bygg.hand('dino:redo', x, y, z, i);
      return true;
    }
    // Fel ögonblick? Med hjälpen väntar hoppet in det rätta.
    this.sparat[i] = hjalp && !(n === 3 ? this.traffar : n === 4 ? this.fangad || this.lossad : this.nar(n, i));
    if (this.sparat[i]) return true;
    if (n === 3) return this.mot(h, i), true;
    if (n === 4) {
      const [, a, b] = this.ande(5), [, c, d] = this.ande(4);
      if (this.lossad && Math.hypot(a - c, b - d) < N.tag * 1.5 * this.lugnet.marginal) { this.byt(h, i); return true; }
      if (this.fangad) return true;
      if (hjalp && this.lossad) return (this.sparat[i] = true);
    }
    this.slapp(n, i);
    return true;
  }
  /** Tillbaka till marken den kom ifrån, medan lianen väntar. */
  private tillbaka(h: HundLage, i: H, n: number) {
    this.l[n].pa = [];
    h.ombord = '';
    this.skutt.ivag(h, i, [h.x, this.bak(n).topp, this.bak(n).z1 + 1.2], 0.4, 0.6);
  }
  /** Över till den lossade lianen i farten. */
  private byt(h: HundLage, i: H) {
    this.l[4].pa = [];
    h.ombord = '';
    this.bygg.hand('dino:byter', h.x, h.y, h.z, i);
    const mal: P3 = this.plats(5, i);
    this.skutt.ivag(h, i, mal, 0.3, 0.3, 0, () => { this.l[5].pa = [i]; h.ombord = 'lian'; this.bygg.framsteg(); });
    this.foljer = [mal, i];
  }
  private foljer: [P3, H] | null = null;
  /** Har den stora släppt knappen en gång med den lilla i tassarna? */
  private slappte = false;
  /** Dit den lilla flyger när den kastar sig till vännen. Hon gungar vidare under tiden, så platsen räknas om hela vägen. */
  private motHenne: P3 | null = null;
  /** Var den stora är om så här många sekunder. */
  private sedan(t: number): P3 {
    const p = this.d.lianer[4];
    let { v, w } = this.l[4];
    for (let k = 0; k < t / DT; k++) (w += (-N.g / p.l) * Math.sin(v) * DT), (v += w * DT);
    const [x, y, z] = this.ande(4, 0.1, v);
    return [x, y - 2.2, z];
  }
  /** Når den lilla fram till vännen om den släpper nu? */
  get traffar() {
    const L = this.liten, [, y0, z0] = this.plats(3, L), q = this.l[3], p = this.d.lianer[3], fart = q.w * p.l, t = N.flyger, [, y, z] = this.sedan(t);
    return this.l[4].pa.length > 0 && q.w < 0 && Math.hypot(z0 + fart * Math.cos(q.v) * t - z, (y0 + fart * Math.sin(q.v) * t - 0.5 * FALL * t * t - y) * 0.4) < N.fangar * this.lugnet.marginal * 0.8;
  }
  private mot(h: HundLage, i: H) {
    const ok = this.traffar;
    if (!ok) return this.slapp(3, i);
    this.l[3].pa = [];
    h.ombord = '';
    h.antalHopp++;
    this.bygg.hand('dino:kastarsig', h.x, h.y, h.z, i);
    const mal = this.sedan(N.flyger);
    this.motHenne = mal;
    this.skutt.ivag(h, i, mal, N.flyger, 0.7, 1, () => {
      // Hon måste sträcka sig efter den. Annars far den förbi.
      if ((this.stracker || this.lugnet.hjalper) && this.l[4].pa.length) {
        this.fangad = true;
        this.hollNyss = false;
        this.snall = this.lugnet.hjalper;
        h.ombord = 'fangad';
        this.lugnet.traff();
        this.bygg.hand('dino:fangar', h.x, h.y, h.z, this.stor);
        this.bygg.framsteg();
      } else this.iLeran(h, i, h.z - 1.5, 0.45, this.d.plan[2]);
    });
  }
  /** Skallet lossar den sista lianen, som svänger ut till den stora. */
  override skall(h: HundLage, i: H) {
    const [x, , z] = this.d.knopp;
    if (this.lossad || h.ombord || h.z > this.d.plan[3].z0 + 0.5 || Math.hypot(h.x - x, h.z - z) > INST.forma.radie) return;
    this.lossad = true;
    this.l[5].w = 0;
    this.bygg.hand('dino:lossad', x, this.d.knopp[1], z, i);
    this.bygg.framsteg();
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const fyra = this.l[4], bade = this.lossad && !!fyra.pa.length;
    if (!fyra.pa.length && !this.l[5].pa.length && !this.foljer) this.svanger = false;
    else if (bade && !this.svanger && ((fyra.w < 0 && (fyra.v > 0.55 || (fyra.v < -0.45 && fyra.v > -0.85))) || (fyra.w > 0 && fyra.v > 0.93))) (this.svanger = true), (this.l[5].w = 0);
    this.l.forEach((_, n) => this.pendel(n, styr));
    if (this.foljer) {
      const [mal, i] = this.foljer, q = this.skutt.nu[i];
      if (q?.till === mal) [mal[0], mal[1], mal[2]] = this.plats(5, i);
      else this.foljer = null;
    }
    const flyger = this.skutt.nu[this.liten];
    if (this.motHenne && flyger?.till === this.motHenne) flyger.till = this.motHenne = this.sedan((1 - flyger.f) * flyger.tid);
    else this.motHenne = null;
    const t = this.l[2] as Lian;
    const ok = t.pa.length === 2 && this.nar(2, 0) && this.nar(2, 1);
    if (t.pa.length < 2) this.ihopSparat = false;
    else if (this.ihop.bada && !ok && this.lugnet.hjalper) this.ihopSparat = true;
    if (t.pa.length === 2 && (this.ihopSparat ? ok : this.ihop.bada)) {
      if (ok) stjarnsmall(this.v, this.bygg, this.ihop.sedan, 0, 4.4, this.ande(2)[2]);
      this.ihop.glom();
      this.ihopSparat = false;
      for (const i of [...t.pa]) this.slapp(2, i, ok);
      if (ok) this.bygg.hand('dino:flyger', 0, 4, this.ande(2)[2]);
    }
    // Den som hänger ensam i den tjocka när vännen redan är över kommer ner igen, och sedan hämtar bubblan den.
    for (const i of [...t.pa]) if (t.pa.length === 1 && this.langt(i ? 0 : 1) > 3) this.tillbaka(this.v.hundar[i], i, 2);
    for (const i of [...this.l[3].pa]) if (this.langt(i ? 0 : 1) > 5) this.tillbaka(this.v.hundar[i], i, 3);
    this.ihop.steg();
    this.klar ||= this.v.hundar.every((h) => h.z < this.d.plan[3].z0 && !h.ombord && h.y > -0.3);
    const S = this.v.hundar[this.stor], L = this.v.hundar[this.liten];
    if (S.ombord !== 'lian') this.stracker = false;
    // Den lilla är fångad tills hon släpper knappen, eller tills den själv hoppar.
    this.hollNyss ||= this.stracker;
    const kvar = this.snall && (!this.hollNyss || this.landning(4, this.liten, 1.3).z >= this.d.plan[3].z0 + N.landar * 0.6 || this.l[4].w > 0);
    // Släppte hon för sent, eller hoppade den lilla för tidigt, räknas det ändå: den far iväg i nästa rätta ögonblick.
    this.slappte = this.fangad && this.snall && (this.slappte || (this.hollNyss && !this.stracker) || styr[this.liten].hopp > 0);
    if (this.fangad && (L.ombord !== 'fangad' || S.ombord !== 'lian' || ((!this.stracker || this.slappte) && !kvar) || (!this.snall && styr[this.liten].hopp > 0))) {
      this.fangad = false;
      if (L.ombord === 'fangad') {
        const i = this.liten, { z, t: tid } = this.landning(4, i, 1.3), p = this.d.plan[3];
        L.ombord = '';
        L.antalHopp++;
        this.bygg.hand('dino:slangs', L.x, L.y, L.z, this.stor);
        if (S.ombord === 'lian' && z < p.z0 + N.landar * this.lugnet.marginal) this.skutt.ivag(L, i, [L.x, p.topp, klam(z, p.z1 + 0.8, p.z0 - 0.9)], Math.max(0.45, tid), 2.5 * tid * tid, 1, () => { this.over[i] = true; this.bygg.hand('dino:framlian', L.x, L.y, L.z, i, 4); this.bygg.framsteg(); });
        else this.iLeran(L, i, z, tid, this.d.plan[2]);
      }
    }
  }
  /** Sista platån: där har båda kommit över. */
  klar = false;
  override losta() {
    return this.over[0] && this.over[1] ? ['lianerna'] : [];
  }
  /** Hur långt hunden har kommit: jämnt på plattformarna och udda i lianerna efter dem. */
  private langt(i: H) {
    const n = this.nr(i), h = this.v.hundar[i];
    return n >= 0 ? [1, 1, 3, 5, 5, 5][n] : 2 * Math.max(0, this.d.plan.findLastIndex((p) => h.z < p.z0 + 0.6));
  }
  /** Lianen mellan dem bär bara två, eller så är det den lilla som är kvar. Då kommer hunden aldrig efter på egen hand. */
  fel(i: H) {
    const jag = this.langt(i), van = this.langt(i ? 0 : 1);
    return !this.klar && ((jag === 2 && van > 3) || (jag === 4 && van > 5 && this.ar(i, 'liten')));
  }
  /** Hänger vännen redan i en liana på andra sidan kommer bubblan ändå, och släpper hunden där lianen börjar. */
  override utanfor(i: H, p: { x: number; y: number; z: number }): P3 | null {
    const a = this.d.plan[1], b = this.d.plan[2], van = i ? 0 : 1;
    return !this.klar && p.z < a.z0 + 0.6 && p.z > a.z1 - 0.6 && p.y > -0.3 && p.y < 1.5 && this.langt(van) > 3 && this.nr(van) > 2 ? [0, b.topp, b.z0 - 1.2] : null;
  }
  dit(i: H) {
    const h = this.v.hundar[i], p = this.plan(h), liten = this.ar(i, 'liten');
    if (h.z < this.d.plan[3].z0 + 0.3) return liten && !this.lossad ? { x: this.d.knopp[0], z: this.d.plan[3].z0 - 1.6, nara: 0.5, gor: 'skall' as const } : null;
    const n = p <= 0 ? (liten ? 0 : 1) : p === 1 ? 2 : liten ? 3 : 4, q = this.d.lianer[n], sida = q.vem === 'bada' ? (liten ? -0.8 : 0.8) : 0;
    return { x: q.x + sida, z: this.d.plan[Math.max(0, p)].z1 + 0.9, nara: 0.5, gor: 'skall' as const };
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], n = this.nr(i), van = this.v.hundar[i ? 0 : 1];
    if (h.ombord === 'fangad') return s;
    if (n < 0) {
      // Har spelaren svingat sig i väg, eller väntar den på sista lianen, visar den redan vad den vill. Då kommer kompisen efter med en gång, hur långt bort den än är.
      const mal = !ledare && !this.klar && h.paMarken && this.fri(h) && h.z < this.d.plan[0].z1 + 9 && (this.langt(i ? 0 : 1) > this.langt(i) || (this.langt(i) > 5 && !this.lossad)) ? this.dit(i) : null;
      // Den som är över står kvar så länge vännen gungar. Går den tillbaka mot vännen ber den till slut om en bubbla, som bär den åt fel håll.
      if (this.lossad && !this.klar && this.langt(i) > 5 && van.ombord === 'lian') return { ...s, x: 0, z: 0 };
      return mal && (Math.hypot(mal.x - h.x, mal.z - h.z) > mal.nara ? ga(s, h, mal.x, mal.z, 0.3) : { ...s, formaga: +(this.v.stegNr % 20 === 0) });
    }
    const q = this.l[n], lut: Styrning = { ...s, z: Math.abs(q.w) > 0.05 ? Math.sign(q.w) : 0 }, fram = q.w < 0;
    if (n < 2) return { ...lut, hopp: +(fram && this.nar(n, i)) };
    if (n === 2) return { ...lut, hopp: +(ledare ? fram && q.pa.length === 2 && this.nar(n, i) && this.nar(n, i ? 0 : 1) && this.ihop.sedan[i] > 0.5 : this.ihop.svara(i)) };
    if (n === 3) return { ...lut, hopp: +(fram && this.traffar && van.ombord === 'lian') };
    if (n === 4) {
      const [, a, b] = this.ande(5), [, c, d] = this.ande(4), hall = this.fangad ? !(fram && this.landning(4, this.liten, 1.3).z < this.d.plan[3].z0 + N.landar * 0.6) : !!this.skutt.nu[this.liten];
      return { ...lut, hallerFormaga: hall, hopp: +(this.lossad && Math.hypot(a - c, b - d) < N.tag * 1.3) };
    }
    return { ...lut, hopp: +(fram && this.nar(n, i)) };
  }
}
