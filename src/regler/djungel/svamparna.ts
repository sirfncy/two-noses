import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Skuttare } from '../fjallvagar';
import { ga, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.svamp;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Hur djupt en svamp har dragit ner sig när den är tom. Då sticker bara knoppen upp ur gyttjan. */
export const NERE = -1.5;
/** Tjockleken på hattens kropp. */
const TJOCK = 0.5;
export interface Svampplan {
  /** Fast mark: där de börjar, ön i mitten och andra sidan. */
  strander: readonly (readonly [z0: number, z1: number])[];
  /** Raderna före och efter ön. Den lillas svampar är till vänster och den storas till höger, lika många. `ut` är hur långt den vajar åt sidorna. */
  rader: readonly { liten: readonly Svampplats[]; stor: readonly Svampplats[] }[];
  /** Den riktigt stora svampen på slutet, som skjuter iväg båda. */
  jatten: { x: number; z: number; r: number; topp: number };
  landar: readonly [x: number, y: number, z: number][];
}
export interface Svampplats { x: number; z: number; topp: number; ut?: number }
export interface Svamp extends Svampplats {
  /** Vems den är. */
  i: H;
  /** Vilket steg på vägen det är. 0 är stranden, sedan svamparna, ön, svamparna efter den och sist jättesvampen. */
  steg: number;
  r: number;
  /** Var den är just nu. y är hattens ovansida. */
  nx: number; y: number;
  /** 0 är en tom knopp i gyttjan och 1 är uppblåst. */
  upp: number;
  /** Hur mycket luft den har tappat under tassarna: vid 1 är den tom. */
  pys: number;
  /** Sekunder sedan någon landade på den, för bilden. */
  landad: number;
}

/**
 * Över gyttjan på svampar. Den lilla har de blå och den stora de gula. När en hund landar trycks luften ut genom roten och blåser upp vännens nästa svamp.
 * Därför kan ingen springa före: de hoppar i samma takt, bredvid varandra. Den som blir stående när nästa svamp är framme sjunker sakta ner.
 * Efter ön är det fler, längre åt sidorna, och de vajar. Sist kommer en jättesvamp. När båda är på den pressas den ihop och skjuter iväg dem till andra sidan.
 * Fel hund på en svamp är för tung eller för lätt, och då går luften ur på en gång. Den som ramlar i börjar om från stranden eller ön, men det vännen har blåst upp är kvar.
 */
export class Svamparna extends Del {
  readonly svampar: Svamp[] = [];
  /** Hur många gånger var och en har ramlat i. Den som ramlar ofta får hjälp, och det märks inte för vännen. */
  readonly missar: [number, number] = [0, 0];
  lage: 'hoppar' | 'laddar' | 'flyger' | 'klar' = 'hoppar';
  tid = 0;
  fas = 0;
  /** Så långt har var och en kommit som längst sedan de senast stod på samma strand. */
  readonly natt: [number, number] = [0, 0];
  /** Jättesvampen: 0 till 1 uppblåst, hur ihoptryckt den är och sekunder sedan någon landade på den. */
  readonly jatten = { upp: 0, tryck: 0, landad: 9 };
  /** Stegets nummer för ön och för jättesvampen. */
  readonly on: number;
  readonly sist: number;
  private kroppar: Kroppen[] = [];
  private jattekropp: Kroppen;
  /** Steget de stod på senast, och när var och en landade på jättesvampen. */
  private stod: [number, number] = [-1, -1];
  private kom: [number, number] = [9, 9];
  private blot = [false, false];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Svampplan) {
    super(v, bygg, skutt);
    if (bygg.lost('svamparna')) this.lage = 'klar';
    let steg = 1;
    for (const [n, rad] of d.rader.entries()) {
      rad.liten.forEach((_, k) => { for (const vem of ['liten', 'stor'] as const) { const q = rad[vem][k]; this.svampar.push({ ...q, i: this[vem], steg: steg + k, r: N.r[n][vem === 'liten' ? 0 : 1], nx: q.x, y: NERE, upp: 0, pys: 0, landad: 9 }); } });
      steg += rad.liten.length + 1;
    }
    this.on = d.rader[0].liten.length + 1;
    this.sist = steg - 1;
    this.kroppar = this.svampar.map((q) => bygg.rund(q.x, q.topp, q.z, q.r, TJOCK, false));
    this.jattekropp = bygg.rund(d.jatten.x, d.jatten.topp, d.jatten.z, d.jatten.r, TJOCK, false);
    if (this.lage === 'klar') this.natt = [this.sist, this.sist];
    for (const q of this.svampar) if (this.vaken(q)) (q.upp = 1), (q.y = q.topp);
    if (this.lage === 'klar') this.jatten.upp = 1;
    this.stall();
  }
  /** Är de vid svamparna? */
  get nu() {
    const { strander: s } = this.d;
    return this.lage !== 'klar' && this.v.hundar.some((h) => h.z < s[0][1] + 7 && h.z > s[2][0] - 2);
  }
  /** Så länge bär en svamp sin hund när nästa är framme. Efter ön är det kortare. */
  haller(q: Svamp) {
    return N.haller[q.steg > this.on ? 1 : 0] * (1 + 1.4 * this.latt(q.i));
  }
  /** Hjälpen för den som ramlar i, från 0 till 1. Den första gången är gratis. */
  latt(i: H) {
    return klam((this.missar[i] - 1) / N.missar);
  }
  /** Vännen har landat på den före, eller längre fram. Då är den här uppblåst. */
  private vaken(q: Svamp) {
    return q.steg <= this.natt[q.i ? 0 : 1] + 1;
  }
  /** Svampen med det numret som är hundens egen. */
  egen(i: H, steg: number) {
    return this.svampar.find((q) => q.i === i && q.steg === steg);
  }
  /** Vilken svamp står hunden på? Den som hänger ute på kanten sjunker ner en bit men står fortfarande där. */
  pa(h: HundLage) {
    const kant = this.v.typer[this.v.hundar.indexOf(h)]?.kropp.radie ?? 0.3;
    return h.ombord || h.bubbla ? undefined : this.svampar.find((q) => q.upp > 0.5 && Math.hypot(h.x - q.nx, h.z - q.z) < q.r + kant && h.y - q.y < 0.3 && h.y - q.y > -0.42);
  }
  paJatten(h: HundLage) {
    const { x, z, r, topp } = this.d.jatten;
    return !h.ombord && !h.bubbla && this.jatten.upp > 0.5 && Math.hypot(h.x - x, h.z - z) < r + 0.3 && Math.abs(h.y - topp) < 0.5;
  }
  /** Steget hunden står på just nu, eller -1 i luften och på vännens svampar. */
  steget(i: H) {
    const h = this.v.hundar[i];
    if (!h.paMarken || h.bubbla || h.ombord) return -1;
    if (this.paJatten(h)) return this.sist;
    const q = this.pa(h);
    if (q) return q.i === i ? q.steg : -1;
    if (h.y < -0.2 || h.y > 0.35) return -1;
    // Stränderna buktar, så den som står ute på en udde är fortfarande på stranden: det är den mark som är närmast.
    const [a, b, c] = this.d.strander;
    return h.z > (a[1] + b[0]) / 2 ? 0 : h.z > (b[1] + c[0]) / 2 ? this.on : this.sist + 1;
  }
  /** Går det att hoppa vidare från det här steget? */
  private vidare(i: H, steg: number) {
    const n = steg + 1;
    return n === this.on || (n === this.sist ? this.jatten.upp > 0.9 : (this.egen(i, n)?.upp ?? 0) > 0.9);
  }
  steg() {
    const { d, v } = this, S = [this.steget(0), this.steget(1)] as [number, number];
    // Den som plumsar i har missat. Då bär svamparna lite längre.
    v.hundar.forEach((h, i) => { const ner = this.lage !== 'klar' && h.y < -0.6 && h.z < d.strander[0][1] && h.z > d.strander[2][0]; if (ner && !this.blot[i]) this.missar[i]++; this.blot[i] = ner; });
    if (!this.nu && this.lage === 'hoppar') return void this.vila();
    if (this.lage === 'klar' && !v.hundar.some((h) => h.z < d.strander[0][1] + 9 && h.z > d.strander[2][0] - 14)) return;
    this.tid += DT;
    this.fas = (this.fas + DT / N.varv) % 1;
    S.forEach((n, i) => this.landar(i as H, n));
    // Står båda på samma strand börjar de om därifrån, med tomma svampar framför sig.
    if (S[0] === S[1] && (S[0] === 0 || S[0] === this.on) && this.natt.some((n) => n !== S[0])) this.natt[0] = this.natt[1] = S[0];
    for (const q of this.svampar) this.svampen(q);
    this.jattesvampen(S);
    if (this.lage === 'hoppar') this.sikta();
    this.stall();
    this.stod = S;
  }
  /** Ingen är här. Allt ska ligga som i början, så att den som kommer tillbaka känner igen sig. */
  private vila() {
    this.natt[0] = this.natt[1] = 0;
    let ror = false;
    for (const q of this.svampar) { const mal = +this.vaken(q); if (q.upp !== mal || q.pys) (ror = true), (q.upp = mal), (q.pys = 0), (q.y = mal ? q.topp : NERE); }
    if (ror) this.stall();
  }
  private landar(i: H, steg: number) {
    const h = this.v.hundar[i];
    if (steg < 0 || steg === this.stod[i]) return;
    const q = this.pa(h);
    if (q && q.i === i) {
      q.landad = 0;
      if (steg > this.natt[i]) {
        this.bygg.hand('dino:svamp', q.nx, q.y, q.z, i, steg);
        this.bygg.framsteg();
        this.missar[i] = Math.max(0, this.missar[i] - 0.15);
      } else this.bygg.hand('dino:svampstuds', q.nx, q.y, q.z, i, steg);
    }
    if (steg === this.sist && this.lage !== 'klar') {
      this.jatten.landad = 0;
      this.kom[i] = 0;
      this.bygg.hand('dino:jattesvamp', h.x, h.y, h.z, i, +(this.stod[i ? 0 : 1] === this.sist));
    }
    this.natt[i] = Math.max(this.natt[i], steg);
  }
  private svampen(q: Svamp) {
    const h = this.v.hundar[q.i], van = this.v.hundar[q.i ? 0 : 1], fore = q.upp, x = q.nx, jag = this.pa(h) === q, fel = this.pa(van) === q;
    q.landad += DT;
    // De vajar åt sidorna, var och en lite efter den före. Hjälpen får dem att vaja mindre.
    q.nx += klam(q.x + Math.sin(Math.PI * 2 * this.fas + q.steg * 1.3 + q.i * 2.2) * ((q.ut ?? 0) / (1 + this.latt(q.i))) - x, -2 * DT, 2 * DT);
    for (const [i, pa] of [[q.i, jag], [q.i ? 0 : 1, fel]] as [H, boolean][]) if (pa) this.bygg.skjuts(i, (q.nx - x) / DT, 0);
    q.upp = klam(q.upp + (this.vaken(q) ? DT / N.blaser : -DT / 0.5));
    if (fore === 0 && q.upp > 0 && q.steg > 1) this.bygg.hand('dino:svampupp', q.nx, q.topp, q.z, undefined, q.i);
    const forr = q.pys;
    if (q.pys >= 1) q.pys += DT / N.tom;
    else if (fel && this.lage !== 'klar') q.pys = Math.min(1, q.pys + DT / N.fel);
    else if (jag && this.lage !== 'klar' && this.vidare(q.i, q.steg)) q.pys = Math.min(1, q.pys + DT / this.haller(q));
    else q.pys = Math.max(0, q.pys - DT / (jag ? 1.4 : 0.7));
    if (forr < 1 && q.pys >= 1) this.bygg.hand('dino:svamptom', q.nx, q.y, q.z, undefined, q.i);
    // Efter en stund har den dragit in luft igen, om ingen är i vägen.
    if (q.pys >= 2) (q.pys = 0), (q.upp = 0);
    const mal = q.pys >= 1 ? NERE : NERE + (q.topp - N.sjunk * q.pys * q.pys - NERE) * Math.min(1, q.upp * 1.05);
    q.y += klam(mal - q.y, -5 * DT, 9 * DT);
  }
  private jattesvampen(S: readonly [number, number]) {
    const { jatten: J, d, v } = this, fore = J.upp;
    J.landad += DT;
    this.kom = this.kom.map((t) => t + DT) as [number, number];
    if (this.natt[0] >= this.sist - 1 && this.natt[1] >= this.sist - 1) J.upp = Math.min(1, J.upp + DT / 0.4);
    else if (this.lage === 'hoppar') J.upp = Math.max(0, J.upp - DT / 0.5);
    if (!fore && J.upp) this.bygg.hand('dino:jatteupp', d.jatten.x, d.jatten.topp, d.jatten.z);
    if (this.lage === 'hoppar' && S.every((n) => n === this.sist)) {
      this.lage = 'laddar';
      this.tid = DT;
      stjarnsmall(v, this.bygg, this.kom, d.jatten.x, d.jatten.topp + 1, d.jatten.z);
      this.bygg.hand('dino:svampladdar', d.jatten.x, d.jatten.topp, d.jatten.z);
    }
    J.tryck = this.lage === 'laddar' ? klam(this.tid / N.laddar) : J.tryck * Math.max(0, 1 - DT * 9);
    if (this.lage === 'laddar' && this.tid >= N.laddar) {
      this.lage = 'flyger';
      this.bygg.hand('dino:svampskjuter', d.jatten.x, d.jatten.topp, d.jatten.z);
      v.hundar.forEach((h, i) => {
        const liten = this.ar(i as H, 'liten');
        this.skutt.ivag(h, i as H, [...d.landar[liten ? 0 : 1]], N.flyger + (liten ? 0 : 0.12), N.hojd - (liten ? 0 : 0.6), liten ? 2 : 1, () => this.framme());
      });
    }
  }
  private framme() {
    if (this.lage === 'klar' || !this.v.hundar.every((h) => h.z < this.d.strander[2][0])) return;
    this.lage = 'klar';
    this.natt[0] = this.natt[1] = this.sist;
    this.bygg.hand('dino:svampklar', 0, 1, this.d.landar[0][2]);
    this.bygg.framsteg();
  }
  override styr(h: HundLage, i: H) {
    // Medan jättesvampen pressas ihop sitter de kvar och följer med ner.
    if (this.lage !== 'laddar' || this.skutt.nu[i]) return false;
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, y: this.d.jatten.topp - N.pressas * Math.sin((klam(this.tid / N.laddar) * Math.PI) / 2) });
    return true;
  }
  /** Tummen är svår att sikta med. Den som är på väg ner mot sin egen svamp dras lite mot mitten, och hatten är mjuk att landa på, så att farten tar slut där. För varje miss blir det mer av båda. */
  private sikta() {
    this.v.hundar.forEach((h, k) => {
      const i = k as H, latt = this.latt(i), pa = h.paMarken ? this.pa(h) : undefined;
      if (pa?.i === i) {
        // Tassarna sjunker ner i hatten. Den som har kvar spaken framåt efter landningen springer inte av på andra sidan.
        const mjukt = pa.landad < N.mjuk[0] + N.mjuk[1] * latt, broms = mjukt ? 0.32 : 0.3 * latt, dx = pa.nx - h.x, dz = pa.z - h.z, l = Math.hypot(dx, dz) || 1;
        (h.vx *= 1 - broms), (h.vz *= 1 - broms);
        if (mjukt && l > pa.r * 0.45) this.bygg.skjuts(i, (dx / l) * 2.6, (dz / l) * 2.6);
      }
      const q = h.paMarken || h.bubbla || h.ombord || this.skutt.nu[i] || h.y < -0.3 ? undefined : this.svampar.find((s) => s.i === i && s.upp > 0.8 && s.pys < 0.9 && s.steg > this.natt[i] - 2 && Math.hypot(h.x - s.nx, h.z - s.z) < s.r + 1.1);
      if (!q) return;
      const dx = q.nx - h.x, dz = q.z - h.z, l = Math.hypot(dx, dz) || 1, fart = Math.min(l * 3, N.drar[0] + N.drar[1] * latt);
      this.bygg.skjuts(i, (dx / l) * fart, (dz / l) * fart * 0.6);
    });
  }
  private stall() {
    this.svampar.forEach((q, k) => {
      const { form } = this.kroppar[k];
      form.setTranslation({ x: q.nx, y: q.y - TJOCK / 2, z: q.z });
      form.setEnabled(q.upp > 0.6 && q.pys < 1);
    });
    const { x, z, topp } = this.d.jatten;
    this.jattekropp.form.setTranslation({ x, y: topp - TJOCK / 2, z });
    this.jattekropp.form.setEnabled(this.jatten.upp > 0.6);
  }
  override losta() {
    return this.lage === 'klar' ? ['svamparna'] : [];
  }
  dit(i: H): Mal | null {
    const forsta = this.egen(i, 1)!, [, kant] = this.d.strander[0], h = this.v.hundar[i];
    if (this.lage === 'klar' || (h.z < kant - 0.3 && this.steget(i) !== 0)) return null;
    // Från en udde går den först rakt in på land och sedan längs stranden, annars går den ner i viken bredvid.
    return h.z < kant + 2 && Math.abs(h.x - forsta.x) > 2 ? { x: h.x, z: kant + 2.7, nara: 0.4 } : { x: forsta.x, z: Math.abs(h.x - forsta.x) > 2 ? kant + 2.7 : kant + 1, nara: 0.5 };
  }
  override kompis(i: H, s: Styrning): Styrning | null {
    const { v, d } = this, h = v.hundar[i], van = v.hundar[i ? 0 : 1];
    if (!this.nu || !this.fri(h) || h.z > d.strander[0][1] + 3 || h.z < d.strander[2][0] || v.moment()?.id !== 'svamparna') return null;
    const still: Styrning = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    if (this.lage !== 'hoppar') return still;
    // I luften siktar den på svampen den hoppade mot, och på marken på nästa som är framme.
    const har = this.steget(i), nu = har >= 0 ? har : this.stodSist[i], n = nu + 1;
    if (har >= 0) this.stodSist[i] = har;
    const mot = (x: number, z: number, nara = 0.12): Styrning => { const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz), f = Math.min(1, l * 2.2); return l < nara ? still : { ...still, x: (dx / l) * f, z: (dz / l) * f }; };
    if (!h.paMarken) { const q = n === this.sist ? { nx: d.jatten.x + (i === this.liten ? -0.9 : 0.9), z: d.jatten.z } : this.egen(i, n); return q ? mot(q.nx, q.z) : n === this.on ? mot(h.x, d.strander[1][0] - 1.4) : still; }
    if (har === this.sist) return mot(d.jatten.x + (i === this.liten ? -0.9 : 0.9), d.jatten.z, 0.25);
    const strand = har === 0 ? d.strander[0] : har === this.on ? d.strander[1] : null, nasta = this.egen(i, n);
    if (strand && nasta) {
      // Först till kanten mitt för sin egen svamp. Den väntar där tills vännen är med, och tar inte ledningen.
      const redo = van.z < strand[1] + 3.5 || this.steget(i ? 0 : 1) > har, kant = strand[1] + 0.75;
      if (Math.abs(h.x - nasta.x) > 2) return h.z < strand[1] + 1.7 && har === 0 ? ga(still, h, h.x, strand[1] + 2.7, 0.25) : ga(still, h, nasta.x, har === 0 ? strand[1] + 2.4 : kant + 0.3, 0.25);
      if (Math.abs(h.x - nasta.nx) > 0.35 + (nasta.ut ?? 0) || !redo || !this.vidare(i, har)) return ga(still, h, nasta.x, kant + 0.3, 0.25);
      return mot(nasta.nx, nasta.z);
    }
    const pa = this.pa(h);
    if (!pa) return har < 0 ? still : null;
    if (!this.vidare(i, har)) return mot(pa.nx, pa.z, 0.25);
    // Den landar mitt på, tar ett andetag och hoppar vidare.
    if (pa.landad < N.andas) return mot(pa.nx, pa.z, 0.2);
    if (n === this.on) return { ...still, x: klam((klam(h.x, -3, 3) - h.x) * 2, -1, 1), z: -1 };
    if (n === this.sist) return mot(d.jatten.x + (i === this.liten ? -0.9 : 0.9), d.jatten.z);
    return nasta ? mot(nasta.nx, nasta.z) : still;
  }
  private stodSist: [number, number] = [0, 0];
}
