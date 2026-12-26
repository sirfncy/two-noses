import { INST } from '../installningar';
import type { Rymd, Skallring } from './rymd';
import { klam, mjuk, mot, runtom, vrid, type H, type P2, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Den fallna stjärnan i den djupa kratern. Den är trumpen och vänder sig bort från Echo, så skallet når bara fram om det kommer från andra hållet.
 * Tre väckningar: ett studs mot stenen som Kåda håller, ett varv längs kraterns vägg när han täpper till gluggen, och uppifrån via stenen som han drar ner.
 * Sedan stiger den och tar med sig hundarna i svansen av stjärnstoff. De hänger under den som en pendel, och lutar de sig åt samma håll svingar de igenom ringarna. Varje ring ger stjärnan mer fart.
 */
const { rymd: I, steg: DT } = INST, S = I.stjarna, R = I.ring;
export interface Stjarndata {
  id: string;
  /** Kratern: mitten, radien ut till väggen och hur bred öppningen är åt var sida, i radianer. */
  krater: { x: number; z: number; r: number; oppning: number };
  /** Där stjärnan ligger. */
  plats: P3;
  /** Där Echo står vid varje väckning. */
  echo: [[number, number], [number, number], [number, number]];
  /** Andra väckningen: gluggen i väggen, hur bred den är och var ringen släpper väggen. Vinklar runt kratern, 0 är mot kameran och plus är åt höger. */
  vagg: { glugg: number; bred: number; slapp: number };
  /** Tredje väckningen: stenen som hänger högt. */
  hogt: P3;
  /** Tassarna där var och en tar tag i svansen. */
  tar: [[number, number], [number, number]];
  /** Vägen genom rymden, och var hundarna sätts ner. */
  vag: P3[];
  /** Ringarna av små stjärnor som de svingar sig igenom: mitten och radien. */
  ringar: [x: number, y: number, z: number, r: number][];
  ner: [P3, P3];
  /** Dit stjärnan flyger sedan. */
  himmel: P3;
}
/** Var på vägen den är vid ett visst z, i mjuka bågar mellan punkterna. Banan läser samma väg när den lägger ut godiset. */
export function pavagen(vag: P3[], z: number): [x: number, y: number] {
  const n = vag.findIndex((p) => p[2] <= z), sist = vag[vag.length - 1];
  if (n < 0) return [sist[0], sist[1]];
  if (!n) return [vag[0][0], vag[0][1]];
  const a = vag[n - 1], b = vag[n], f = mjuk((a[2] - z) / (a[2] - b[2]));
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}
export type Stjarnlage = 'ligger' | 'lyser' | 'stiger' | 'vantar' | 'flyger' | 'satter' | 'klar';

export class Stjarnan {
  /** Hur många gånger den har väckts, och hur länge sedan det var. */
  vaken = 0;
  vackt = 9;
  /** Sekunder sedan ett skall träffade ryggen. Då grymtar den och drar upp axlarna. */
  trumpen = 9;
  lage: Stjarnlage = 'ligger';
  /** Sekunder i det läget. */
  t = 0;
  x: number;
  y: number;
  z: number;
  /** Åt vilket håll ansiktet är vänt. 0 är mot kameran. */
  vand = -1.1;
  /** Hur mycket den tittar upp mot himlen, 0 till 1. */
  upp = 0;
  /** Pendeln: vinkeln och hur fort den ändras. */
  phi = 0;
  om = 0;
  fart = 0;
  /** Sekunder sedan de for igenom varje ring, eller -1. */
  readonly tand: number[];
  /** Hur många ringar i rad de har missat. */
  missat = 0;
  /** Sekunder som var och en har hållit i svansen. */
  readonly tag: [number, number] = [0, 0];
  /** Hur mycket var och en lutar sig just nu. */
  readonly lutar: [number, number] = [0, 0];
  private fran: [P3, P3] = [[0, 0, 0], [0, 0, 0]];
  /** Datorns Echo står på sin plats och vänder sig mot det den ska skälla på. */
  private siktar = false;
  private kropp: Kroppen;

  constructor(private r: Rymd, readonly d: Stjarndata) {
    [this.x, this.y, this.z] = d.plats;
    const klar = r.bygg.lost(d.id);
    this.kropp = r.bygg.rund(d.plats[0], 4.2, d.plats[2], S.r * 0.86, 4.4, !klar);
    this.tand = d.ringar.map(() => (klar ? 60 : -1));
    if (klar) (this.lage = 'klar'), (this.vaken = 3), (this.t = 60), ([this.x, this.y, this.z] = d.himmel);
  }
  losta() {
    return this.lage === 'klar' ? [this.d.id] : [];
  }
  /** Väntar den på nästa väckning? */
  get redo() {
    return this.lage === 'ligger' && this.vaken < 3 && this.vackt > S.vaknar;
  }
  get svavar() {
    return this.lage === 'vantar' || this.lage === 'flyger' || this.lage === 'satter';
  }
  /** Stenen som behövs nu. */
  get stenen() {
    return this.r.stenar.find((q) => q.s.nar === this.vaken);
  }
  /** Mitten av ansiktet, dit ljuset ska. */
  ansikte(): P3 {
    const f = S.r * 0.5 * (1 - this.upp);
    return [this.x + Math.sin(this.vand) * f, this.y + 0.2 + this.upp * 1.2, this.z + Math.cos(this.vand) * f];
  }
  private lokalt(x: number, z: number): [avst: number, vinkel: number] {
    const { krater: k } = this.d;
    return [Math.hypot(x - k.x, z - k.z), Math.atan2(x - k.x, z - k.z)];
  }
  /** Stenarna håller sig inne i kratern och går aldrig in i stjärnan. */
  readonly inne = (x: number, z: number, r: number): [number, number] => {
    const { krater: k } = this.d, [a, v] = this.lokalt(x, z), langst = k.r - r * 0.9;
    if (a > langst) (x = k.x + Math.sin(v) * langst), (z = k.z + Math.cos(v) * langst);
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz) || 1, minst = S.r + r + 0.15;
    return this.lage === 'ligger' && d < minst ? [this.x + (dx / d) * minst, this.z + (dz / d) * minst] : [x, z];
  };
  /** Kådas väg när han drar en sten: in genom öppningen, och runt stjärnan och stenarna. Ger nästa punkt att gå mot. */
  vagen(h: { x: number; z: number }, mal: P2, runda: [x: number, z: number, r: number][]): P2 {
    const { krater: k } = this.d, dorr = k.z + Math.cos(k.oppning) * k.r, halv = Math.sin(k.oppning) * k.r - 0.9;
    return runtom(
      [h.x, h.z], mal, runda.filter(([x, z]) => Math.hypot(x - k.x, z - k.z) < k.r + 3).map(([x, z, r]) => [x, z, r + 0.42]),
      [-1, -0.5, 0, 0.5, 1].map((n) => [k.x + n * halv, dorr]),
      ([x, z]) => (z < dorr ? Math.hypot(x - k.x, z - k.z) < k.r - 0.5 : Math.abs(x - k.x) <= halv),
      ([x0, z0], [x1, z1]) => (z0 - dorr) * (z1 - dorr) >= 0 || Math.abs(x0 + ((x1 - x0) * (dorr - z0)) / (z1 - z0) - k.x) <= halv,
    );
  }
  /** Där Kåda ställer sig för att ta stenen: helst åt det hållet, men aldrig i stjärnan eller i väggen. */
  bredvid(q: { x: number; z: number; s: { r: number } }, helst: number): [number, number] {
    const platser = Array.from({ length: 12 }, (_, n): [number, number] => { const v = helst + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 0.55; return [q.x + Math.sin(v) * (q.s.r + 1.05), q.z + Math.cos(v) * (q.s.r + 1.05)]; });
    return platser.find(([x, z]) => { const [a, b] = this.inne(x, z, 0.5); return Math.hypot(a - x, b - z) < 0.01; }) ?? platser[0];
  }
  runt(): [number, number, number][] {
    return this.lage === 'ligger' || this.lage === 'lyser' ? [[this.d.plats[0], this.d.plats[2], S.r]] : [];
  }

  // ---------- Skallet ----------
  /** Det Echo gärna siktar på just nu. */
  siktmal(h: { x: number; z: number }): P3[] {
    if (!this.redo) return [];
    const { krater: k, vagg } = this.d, [a, v] = this.lokalt(h.x, h.z), q = this.stenen!;
    if (a > k.r + 2) return [];
    if (this.vaken !== 1) return q.halls ? [[q.x, q.y, q.z]] : [];
    if (a < k.r - 4.5) return [];
    const fram = v + Math.sign(vagg.glugg) * 0.42;
    return [[k.x + Math.sin(fram) * (k.r - 0.4), R.hojd, k.z + Math.cos(fram) * (k.r - 0.4)]];
  }
  /** Mot den runda väggen: snett glider ringen längs den, rakt på studsar den ut igen. Sant när den gjorde något av det. */
  langsVaggen(q: Skallring, pa: boolean): boolean {
    const { krater: k, vagg } = this.d, [a, v] = this.lokalt(q.x, q.z), rad = k.r - 0.7;
    if (this.lage !== 'ligger' && this.lage !== 'lyser') return false;
    if (!q.langs) {
      const nx = Math.sin(v), nz = Math.cos(v), ut = q.d[0] * nx + q.d[2] * nz;
      if (a < rad || a > k.r + 0.6 || ut <= 0 || Math.abs(v) < k.oppning || q.slut || q.y > 3.4) return false;
      const langs = q.d[0] * nz - q.d[2] * nx;
      if (Math.abs(langs) < 0.55) {
        q.d = [q.d[0] - 2 * ut * nx, 0, q.d[2] - 2 * ut * nz];
        (q.studs++), (q.sist = 'kanten');
        if (pa) this.r.bygg.hand('rymd:studs', q.x, q.y, q.z, undefined, q.studs);
        return false;
      }
      q.langs = Math.sign(langs);
      if (pa) this.r.bygg.hand('rymd:glider', q.x, q.y, q.z);
    }
    const ny = v + (q.langs * R.fart * 1.5 * DT) / rad, korsar = (m: number) => vrid(v, m) * q.langs >= 0 && vrid(ny, m) * q.langs < 0 && Math.abs(vrid(v, m)) < 1;
    q.x = k.x + Math.sin(ny) * rad;
    q.z = k.z + Math.cos(ny) * rad;
    q.d = [Math.cos(ny) * q.langs, 0, -Math.sin(ny) * q.langs];
    const slapp = (d: P3, sist: string) => ((q.d = d), (q.langs = 0), (q.sist = sist));
    if (korsar(k.oppning * -q.langs)) return slapp(q.d, 'ute'), true;
    if (korsar(vagg.glugg)) {
      const sten = this.r.stenar.find((n) => n.s.nar === 1);
      if (sten?.stilla) {
        if (pa) (sten.stot = 0.5), this.r.bygg.hand('rymd:studs', q.x, q.y, q.z, undefined, 1);
      } else {
        slapp([Math.sin(ny), 0, Math.cos(ny)], 'ute');
        q.t = Math.max(q.t, R.tid - 0.35);
        if (pa) this.r.bygg.hand('rymd:forsvann', q.x, q.y, q.z);
        return true;
      }
    }
    if (this.vaken === 1) {
      q.t = Math.min(q.t, R.tid * 0.3);
      if (korsar(vagg.slapp)) slapp(mot([q.x, q.y, q.z], this.ansikte()), 'vaggen');
    }
    return true;
  }
  /** Träffade ringen stjärnan, eller stenen som hänger högt? */
  traffar(q: Skallring, pa: boolean) {
    if (this.lage !== 'ligger') return;
    const { hogt } = this.d;
    if (q.sist !== 'hogt' && Math.hypot(q.x - hogt[0], q.y - hogt[1], q.z - hogt[2]) < 1.25) {
      (q.sist = 'hogt'), q.studs++, (q.d = mot([q.x, q.y, q.z], this.ansikte())), (q.t = Math.min(q.t, R.tid * 0.4));
      if (pa) this.r.bygg.hand('rymd:studs', q.x, q.y, q.z, undefined, 2);
      return;
    }
    if (Math.hypot(q.x - this.x, (q.y - this.y) * 0.8, q.z - this.z) > S.r * 0.86 + R.r || q.sist === 'stjarnan') return;
    // Rätt väg, och mot ansiktet. Då räknas det.
    const ratt = this.vaken === 1 ? 'vaggen' : this.vaken === 2 ? 'hogt' : this.stenen?.s.id, fran = Math.atan2(q.x - this.x, q.z - this.z);
    q.slut = true;
    if (this.redo && q.sist === ratt && (this.vaken === 2 || Math.abs(vrid(this.vand, fran)) < 1.35)) {
      if (pa) this.vakna();
      return;
    }
    q.sist = 'stjarnan';
    if (pa) (this.trumpen = 0), this.r.bygg.hand('rymd:hmpf', this.x, this.y, this.z);
  }
  private vakna() {
    // Stenen som behövdes stannar på sin plats. Annars kan den dras i vägen för nästa skall.
    this.r.undan(this.stenen!);
    this.vaken++;
    this.vackt = 0;
    this.r.bygg.framsteg();
    this.r.bygg.hand('rymd:vaknar', this.x, this.y, this.z, undefined, this.vaken);
    if (this.vaken === 3) (this.lage = 'lyser'), (this.t = 0);
  }

  // ---------- Hundarna i svansen ----------
  handling(h: HundLage, i: H) {
    const [x, z] = this.d.tar[i];
    return this.lage === 'vantar' && !this.tag[i] && Math.hypot(h.x - x, h.z - z) < 1.5 && h.y < 1.5 ? 'stjarna' : null;
  }
  gor(h: HundLage, i: H, id: string) {
    if (id !== 'stjarna') return false;
    this.tag[i] = DT;
    this.fran[i] = [h.x, h.y, h.z];
    Object.assign(h, { ombord: 'stjarna', vx: 0, vy: 0, vz: 0, fast: '', knuffar: false });
    this.r.bygg.hand('rymd:tar', h.x, h.y + 1, h.z, i);
    return true;
  }
  /** Var tassarna är när hunden hänger i sin ände av svansen. Den stora hänger lite längre ner. */
  hanger(i: H): P3 {
    const sida = (i ? 1 : -1) * 0.8, ner = S.rep + (this.r.v.typer[i].kropp.hojd > 1 ? 0.35 : 0), s = Math.sin(this.phi), c = Math.cos(this.phi);
    return [this.x + s * ner + c * sida, this.y - c * ner + s * sida, this.z + 0.1 * (i ? -1 : 1)];
  }
  styr(h: HundLage, i: H, s: Styrning) {
    if (h.ombord !== 'stjarna') return false;
    this.tag[i] += DT;
    this.lutar[i] += (klam(s.x, -1, 1) - this.lutar[i]) * Math.min(1, DT * 9);
    const [x, y, z] = this.hanger(i), [x0, y0, z0] = this.fran[i], forr = h.y;
    if (this.lage === 'satter') {
      const f = mjuk(this.t / S.satter), m = this.d.ner[i];
      Object.assign(h, { x: x0 + (m[0] - x0) * f, y: y0 + (m[1] - y0) * f, z: z0 + (m[2] - z0) * f, lutar: this.phi * (1 - f) });
      if (this.t >= S.satter) {
        this.tag[i] = 0;
        Object.assign(h, { x: m[0], y: m[1], z: m[2], ombord: '', paMarken: true, lutar: undefined, over: undefined, vx: 0, vy: 0, vz: 0 });
        return true;
      }
    } else {
      const f = mjuk(this.tag[i] / 0.7);
      Object.assign(h, { x: x0 + (x - x0) * f, y: y0 + (y - y0) * f + Math.sin(f * Math.PI) * 0.35, z: z0 + (z - z0) * f, lutar: this.phi * f });
    }
    Object.assign(h, { paMarken: false, vx: 0, vz: 0, vy: klam((h.y - forr) / DT, -3, 3), over: 0 });
    h.vinkel += vrid(h.vinkel, Math.PI - this.phi * 0.9) * Math.min(1, DT * 5);
    return true;
  }

  // ---------- Stjärnans egna rörelser ----------
  private byt(lage: Stjarnlage) {
    this.lage = lage;
    this.t = 0;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    void styr;
    const { bygg, v, echo } = this.r, { plats, vag, himmel } = this.d;
    this.t += DT;
    this.vackt += DT;
    this.trumpen += DT;
    const e = v.hundar[echo], dx = e.x - this.x, nara = this.lokalt(e.x, e.z)[0] < this.d.krater.r + 3;
    if (this.lage === 'ligger') {
      // Nyss träffad tittar den nyfiket fram mot hundarna, men sedan vänder den sig bort igen.
      const bort = Math.abs(dx) > 1.2 && nara ? -Math.sign(dx) : Math.sign(this.vand) || -1;
      const mal = this.vaken && this.vackt < S.vaknar ? klam(Math.atan2(dx, e.z - this.z), -0.7, 0.7) : this.vaken === 2 ? 0 : bort * (this.vaken ? 1.35 : 1.15);
      this.vand += klam(vrid(this.vand, mal), -S.vander * DT, S.vander * DT);
      this.upp += klam((this.vaken === 2 && this.vackt > S.vaknar ? 1 : 0) - this.upp, -1.6 * DT, 1.6 * DT);
      return;
    }
    this.vand += klam(vrid(this.vand, 0), -S.vander * DT, S.vander * DT);
    this.upp = Math.max(0, this.upp - 1.6 * DT);
    if (this.lage === 'lyser' && this.t > S.vaknar) {
      this.byt('stiger');
      this.kropp.form.setEnabled(false);
      bygg.hand('rymd:stiger', this.x, this.y, this.z);
    } else if (this.lage === 'stiger') {
      const f = mjuk(this.t / S.stiger), [x, y, z] = vag[0];
      Object.assign(this, { x: plats[0] + (x - plats[0]) * f, y: plats[1] + (y - plats[1]) * f, z: plats[2] + (z - plats[2]) * f });
      if (this.t >= S.stiger) this.byt('vantar'), bygg.framsteg();
    } else if (this.lage === 'vantar') {
      if (this.tag.every((q) => q > 0.8)) this.byt('flyger'), bygg.framsteg(), bygg.hand('rymd:lyfter', this.x, this.y, this.z);
    } else if (this.lage === 'flyger') {
      const slut = vag[vag.length - 1][2], kvar = this.z - slut, forr = this.z, full = S.fart + S.ringfart * this.tagna;
      this.fart = Math.min(this.fart + Math.max(0, full - this.fart) * DT * 2.2 + DT * 0.4, full * mjuk(this.t / S.tar + 0.08), Math.sqrt(2 * 2.6 * Math.max(0, kvar)) + 0.3);
      this.z = Math.max(slut, this.z - this.fart * DT);
      [this.x, this.y] = pavagen(vag, this.z);
      this.genomRingen(forr);
      if (kvar < 0.15) {
        this.byt('satter');
        v.hundar.forEach((h, i) => (this.fran[i] = [h.x, h.y, h.z]));
      }
    } else if (this.lage === 'satter' && this.tag.every((q) => !q)) {
      this.byt('klar');
      this.fran[0] = [this.x, this.y, this.z];
      bygg.framsteg();
      bygg.hand('rymd:landar', this.x, 0, this.z);
    } else if (this.lage === 'klar') {
      const f = mjuk(this.t / 5), [x0, y0, z0] = this.fran[0];
      if (this.t < 6) Object.assign(this, { x: x0 + (himmel[0] - x0) * f, y: y0 + (himmel[1] - y0) * f * f, z: z0 + (himmel[2] - z0) * f });
    }
    this.pendeln();
  }
  /** Så många ringar de har svingat sig igenom. */
  get tagna() {
    return this.tand.filter((q) => q >= 0).length;
  }
  private genomRingen(forr: number) {
    this.tand.forEach((q, n) => q >= 0 && (this.tand[n] = q + DT));
    this.d.ringar.forEach(([x, y, z, r], n) => {
      if (this.tand[n] >= 0 || forr < z || this.z >= z) return;
      const [a, b] = [this.hanger(0), this.hanger(1)], stor = r * (1 + S.vidare * Math.max(0, this.missat - 1));
      if (Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - y) > stor) return void this.missat++;
      (this.tand[n] = 0), (this.missat = 0);
      this.r.bygg.framsteg();
      this.r.bygg.hand('rymd:fardring', x, y, z, undefined, this.tagna - 1);
    });
  }
  /** Lutar sig båda åt samma håll gungar de långt ut. Ensam kommer man bara en liten bit. */
  private pendeln() {
    // Efter färden stannar gungningen mjukt.
    if (this.lage !== 'flyger' && this.lage !== 'satter') return void ((this.phi *= 0.95), (this.om = 0));
    const [a, b] = this.lutar, ihop = a * b > 0.04 ? (a + b) / 2 : (a + b) * S.ensam, kraft = this.lage === 'flyger' && this.fart > 1 ? ihop * S.driv : 0;
    this.om += (-S.sving * S.sving * Math.sin(this.phi) + kraft * Math.cos(this.phi) - (this.lage === 'satter' ? 3 : S.trog) * this.om) * DT;
    this.phi += this.om * DT;
    if (Math.abs(this.phi) > S.max) (this.phi = Math.sign(this.phi) * S.max), (this.om *= -0.2);
  }

  // ---------- Datorns hund ----------
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const { v, echo } = this.r, h = v.hundar[i], van = (i ? 0 : 1) as H;
    if (h.ombord === 'stjarna') {
      if (this.lage !== 'flyger') return s;
      // Den som följer med lutar sig åt samma håll som vännen. Den som leder svingar sig mot nästa ring i god tid.
      if (!ledare) return { ...s, x: klam(this.lutar[van] * 1.1, -1, 1) };
      const n = this.d.ringar.find(([, , z]) => z < this.z - 0.2 && z > this.z - Math.max(8, this.fart * 2.6));
      if (!n) return s;
      const sida = n[0] - pavagen(this.d.vag, n[2])[0];
      // Ut åt sidan och håll kvar där. Mot en ring mitt i vägen lugnar den gungningen.
      return { ...s, x: Math.abs(sida) > 1 ? Math.sign(sida) : klam(-this.phi * 1.2 - this.om * 0.7, -1, 1) };
    }
    if (i !== echo || !this.redo || this.lokalt(h.x, h.z)[0] > this.d.krater.r) return null;
    const q = this.stenen!, [x, z] = this.d.echo[this.vaken];
    // Den tar ett par steg när den vänder sig. Då får den inte börja om med att gå till sin plats.
    this.siktar = (q.stilla || !!q.s.sliter) && Math.hypot(h.x - x, h.z - z) < (this.siktar ? 1.2 : 0.5);
    if (!this.siktar) return null;
    if (!q.stilla) {
      // Ballongen går bara att hålla nere en kort stund. Därför vänder den sig åt rätt håll redan innan.
      const v = Math.atan2(q.x - h.x, q.z - h.z);
      return Math.abs(vrid(h.vinkel, v)) > 0.3 ? { ...s, x: Math.sin(v) * 0.22, z: Math.cos(v) * 0.22 } : s;
    }
    const [mal] = this.siktmal(h);
    return mal ? this.r.skallMot(h, s, mal) : s;
  }
}
