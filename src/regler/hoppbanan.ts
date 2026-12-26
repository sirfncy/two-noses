import { INST } from '../installningar';
import type { Rymd } from './rymd';
import { klam, mjuk, skutt, vrid, type H, type P2, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Hoppbanan över den djupa sprickan. Echo hoppar på små stenar som svävar, och Kåda åker i en vagn längs kanten.
 * Varje sten som Echo landar på tänds. Ljuset går i kabeln till rälsen, vagnen rullar ett steg, och då vaknar nästa sten nere i mörkret och stiger upp.
 * En del stenar snurrar och en del driver bort. Dem håller Kåda fast med svansen från vagnen, så därför behövs båda hela vägen.
 */
const { rymd: { hopp: I, tyngd }, rorelse: R, steg: DT } = INST, LUFT = (R.hopplangd / R.fart) * tyngd.tid;
const { sin, cos, min, max, hypot, abs, acos, atan2, sqrt, PI } = Math;
/** Andra sidan av sprickan, när den är nästa ställe att hoppa till. */
const STRANDEN = 99;
const narmar = (nu: number, mal: number, fart: number) => nu + (mal - nu) * min(1, DT * fart);

/** En sten: platsen, radien och hur den rör sig. */
export interface Hoppsten {
  x: number; y: number; z: number; r: number;
  /** Glider fram och tillbaka: så långt i sidled och längs vägen, och sekunder per varv. */
  glid?: [x: number, z: number, varv: number];
  /** Sjunker när någon står på den, så många meter i sekunden. */
  sjunker?: number;
  /** Snurrar så att ingen kan stå på den, när Kåda inte håller i den. */
  snurrar?: boolean;
  /** Driver bort ner i mörkret och tillbaka, sekunder per varv. När den är nära kan Kåda fånga den. */
  driver?: number;
}
export interface Hoppdata {
  id: string;
  /** Sprickans kanter: den nära och den bortre. */
  kant: [number, number];
  /** Echos stenar i ordning. */
  stenar: Hoppsten[];
  /** Små stenar vid sidan om, med ben på. De kommer upp samtidigt som stenen med numret `vid`. */
  sidor: (Hoppsten & { vid: number })[];
  /** Rälsen: ungefär var i sidled den går, och var den börjar och slutar. */
  rals: { x: number; fran: number; till: number };
  /** Hit hoppar Kåda när de är framme. */
  av: P3;
}

/** En sten just nu. (x, y, z) är mitten på ovansidan. */
export class Stenen {
  x: number; y: number; z: number;
  /** Hur långt upp ur mörkret den har kommit, 0 till 1. */
  upp = 0;
  /** Glidets klocka i varv, hur fort klockan går och hur mycket den rör sig alls. */
  klocka = 0; takt = 1; liv = 1;
  /** Hur långt den har sjunkit, och hur den fjädrar när någon landar. */
  ner = 0; dopp = 0; doppfart = 0;
  snurr = 0; vinkel = 0;
  /** Hur långt bort den har drivit, 0 till 1, och drivets klocka i varv. */
  ut = 0; drev = 0.55;
  /** Sekunder kvar som den står still: sedan Kåda släppte, och sedan den som missade bars upp hit. */
  nad = 0; lugn = 0;
  missar = 0;
  /** När Kåda står på den: hur långt den sjunker och glider tillbaka mot land. */
  tungt: P2 = [0, 0];
  readonly kropp: Kroppen;
  constructor(readonly s: Hoppsten, bygg: Rymd['bygg'], readonly vid = -1) {
    [this.x, this.y, this.z] = [s.x, s.y, s.z];
    this.kropp = bygg.rund(s.x, s.y, s.z, s.r, I.tjock, false);
  }
  /** Var ovansidan är nu, eller om så många sekunder om ingen rör den. */
  plats(om = 0): P3 {
    const { s } = this, v = (this.klocka + (s.glid ? (om * this.takt) / s.glid[2] : 0)) * 2 * PI, [gx, gz] = s.glid ?? [0, 0];
    return [
      s.x + gx * sin(v) * this.liv - I.driv[0] * this.ut,
      s.y + (mjuk(this.upp) - 1) * I.djupt - this.ner + this.dopp - I.driv[1] * this.ut - this.tungt[0],
      s.z + gz * sin(2 * v) * this.liv + I.driv[2] * this.ut + this.tungt[1],
    ];
  }
}

export class Hoppbanan {
  /** Först stenarna i ordning, sedan de vid sidan om. */
  readonly stenar: Stenen[];
  readonly antal: number;
  /** Den senaste som har tänts, -1 innan den första. Lika med `antal` när Echo är över. */
  natt = -1;
  /** Sekunder sedan var och en tändes, eller -1. Sist ljuset på andra stranden. */
  readonly tand: number[];
  klar: boolean;
  /** Vilken sten var och en står på, eller -1. */
  readonly pa: [number, number] = [-1, -1];
  /** Vagnen: hur många steg den har rullat, hur långt den har kommit på nästa (-1: står still), och hur den fjädrar. */
  readonly vagn = { x: 0, z: 0, station: 0, rull: -1, dopp: 0, doppfart: 0 };
  /** Kåda: på väg in i vagnen, i den eller på väg ut. `hojd` är hur högt han hoppar i den. */
  readonly kada: { del: 'ute' | 'in' | 'sitter' | 'ut'; t: number; fran: P3; till: P3; hojd: number; fart: number; spak: number } = { del: 'ute', t: 0, fran: [0, 0, 0], till: [0, 0, 0], hojd: 0, fart: 0, spak: 0 };
  /** Stenen som Kåda håller i, eller -1, och sekunder sedan han tog tag eller missade. */
  haller = -1;
  tagit = 9;
  /** Sekunder sedan han släppte den. */
  private slappt = 9;
  missat = 9;
  /** Den som har kastats av eller studsat mot rälsen: hur länge den flyger, och om den slår en volt. */
  readonly flyger: [{ t: number; tid: number; volt: boolean } | null, { t: number; tid: number; volt: boolean } | null] = [null, null];
  /** Där vagnen stannar: på stranden, efter varje sten och på andra sidan. */
  readonly stopp: number[];
  /** Missar i rad på nästa ställe, och dit virveln bär honom i stället när de har blivit för många: en sten, `antal` för andra sidan eller -1. */
  forsok = 0;
  private vidare = -1;
  private rel: [P2, P2] = [[0, 0], [0, 0]];
  private kropp: Kroppen;
  /** Stenen som bär tillbaka Kåda. */
  private bar: { k: number; t: number; fran: P3 } | null = null;

  constructor(private r: Rymd, readonly d: Hoppdata) {
    const { bygg } = r;
    this.antal = d.stenar.length;
    this.stenar = [...d.stenar.map((s) => new Stenen(s, bygg)), ...d.sidor.map((s) => new Stenen(s, bygg, s.vid))];
    this.stopp = [d.rals.fran, ...d.stenar.map((s) => s.z - I.fore), d.rals.till];
    this.klar = bygg.lost(d.id);
    this.tand = Array.from({ length: this.antal + 1 }, () => (this.klar ? 60 : -1));
    if (this.klar) (this.natt = this.antal), (this.vagn.station = this.antal + 1);
    this.stenar.forEach((q, k) => { if (this.klar || !k) q.upp = 1; if (this.klar) q.liv = q.ut = 0; this.satt(q); });
    this.kropp = bygg.rund(0, I.vagn.topp, 0, I.vagn.r, I.vagn.topp, true);
    this.stallVagnen();
    // På land ligger rälsen halvt nere i marken. Bufferten i var ände och den sista lyktan står i vägen.
    const { tjock } = I.rals, bitar = ([a, b]: P2) => [0.25, 0.75].forEach((f) => { const z = a + (b - a) * f; bygg.block({ typ: 'osynlig', x: this.ralsen(z), z, topp: tjock, h: 0.5, b: tjock * 2, d: abs(b - a) / 2 }); });
    bitar([this.andar[0], d.kant[0]]);
    bitar([d.kant[1], this.andar[1]]);
    for (const [x, z, r] of this.pinnar()) bygg.rund(x, r > 0.2 ? 0.75 : 2, z, r, r > 0.2 ? 0.75 : 2, true);
  }
  /** Var rälsen går i sidled. */
  ralsen(z: number) {
    const { x, fran } = this.d.rals;
    return x + 0.35 * sin((z - fran) * 0.17);
  }
  /** Där rälsen börjar och slutar. */
  get andar(): P2 {
    return [this.d.rals.fran + I.rals.buffert, this.d.rals.till - I.rals.buffert];
  }
  /** Buffertarna och lyktan på andra stranden. */
  private pinnar(): [number, number, number][] {
    return [...this.andar.map((z): [number, number, number] => [this.ralsen(z), z, 0.26]), [this.ralsen(this.d.rals.till) + I.rals.lykta, this.d.rals.till, 0.12]];
  }
  /** Namnet på stenen som Kåda håller i, så som svansen känner till den. */
  namn(k: number) {
    return `hopp${k}`;
  }
  /** Behöver Kåda hålla i den för att den ska gå att stå på? */
  behover(k: number) {
    return k >= 0 && k < this.antal && (!!this.stenar[k].s.snurrar || !!this.stenar[k].s.driver);
  }
  /** Har Kåda någon nytta av att hålla i den? En som sjunker måste han inte hålla, men gör han det ligger den still och stiger igen medan Echo står på den. */
  gripbar(k: number) {
    return this.behover(k) || (k >= 0 && k < this.antal && !!this.stenar[k].s.sjunker);
  }
  /** Går den att ta tag i från vagnen just nu? */
  gar(k: number) {
    if (this.klar || !(this.behover(k) || (this.gripbar(k) && k === this.natt && this.pa[this.r.echo] === k)) || (k !== this.natt && k !== this.natt + 1)) return false;
    const q = this.stenar[k];
    return q.upp > 0.9 && q.ut < I.nara * (1 + 0.35 * q.missar) && hypot(q.x - this.vagn.x, q.z - this.vagn.z) < I.nar;
  }
  /** Bär den just nu, eller kastar den av sig den som landar? */
  stadig(k: number) {
    const q = this.stenar[k], { s } = q;
    return q.upp > 0.9 && (k !== this.natt + 1 || ((!s.snurrar || q.snurr < I.kastar) && (!s.driver || this.haller === k)));
  }
  /** Är hunden ute över sprickan? Där fångar virveln den längre ner än i en vanlig krater. */
  over(h: { z: number }) {
    return h.z < this.d.kant[0] + 1 && h.z > this.d.kant[1] - 1;
  }
  losta() {
    return this.klar ? [this.d.id] : [];
  }
  /** När banan är klar står vagnen på andra sidan. Är båda ändå kvar på den nära hämtas Kåda hit över. Är Echo längre fram hämtas han till honom i stället. */
  utanfor(i: H, { z }: { z: number }): P3 | null {
    const [nara, bort] = this.d.kant;
    return this.klar && i === this.r.kada && z > nara - 0.5 && z < nara + 14 && this.r.v.hundar[this.r.echo].z > bort - 0.5 ? [2.2, 0, bort - 3.5] : null;
  }
  runt(): [number, number, number][] {
    return [...this.pinnar(), ...(this.vidLand() ? [[this.vagn.x, this.vagn.z, I.vagn.r] as [number, number, number]] : [])];
  }
  grepp() {
    const q = this.haller < 0 ? null : this.stenar[this.haller];
    return q ? [{ id: this.namn(this.haller), x: q.x, z: q.z, r: q.s.r * 0.6 }] : [];
  }
  private vidLand() {
    return this.vagn.z > this.d.kant[0] + 0.5 || this.vagn.z < this.d.kant[1] - 0.5;
  }
  private g(i: H) {
    return (8 * this.r.v.typer[i].hopphojd) / LUFT ** 2;
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: H, s: Styrning): boolean {
    if (h.ombord === this.d.id) return this.iVagnen(h, s), true;
    if (h.ombord) return (this.pa[i] = -1), false;
    if (this.flyger[i]) return this.flyg(h, i), true;
    if (this.bar && i === this.r.kada) return this.barsHem(h, i), true;
    const k = this.under(h);
    if (k < 0) {
      this.pa[i] = -1;
      if (h.paMarken || !this.over(h)) return false;
      if (h.vy < 0 && this.studsar(h, i)) return true;
      if (h.vy <= 0 && h.y < I.grans) return this.faller(h, i), true;
      this.hjalp(h, i);
      return false;
    }
    if (this.pa[i] !== k) {
      this.landar(h, i, k);
      if (i === this.r.kada) return (this.bar = { k, t: 0, fran: [h.x, h.y, h.z] }), true;
      // Ett tryck strax före landningen gäller, så det första steget tar det vanliga hoppet hand om.
      if (!this.r.v.auto[i]) return false;
    }
    if (s.hopp > 0) return (this.pa[i] = -1), false;
    this.star(h, i, s, k);
    return true;
  }
  /** En bubbla hämtar hunden. Då bär ingen sten den längre. */
  hamtas(i: H) {
    this.flyger[i] = null;
    this.pa[i] = -1;
    if (i === this.r.kada) this.bar = null;
  }
  /** Stenen som hunden står på, eller -1. */
  private under(h: HundLage) {
    return h.paMarken && h.z < this.d.kant[0] + 0.6 && h.z > this.d.kant[1] - 0.6 ? this.stenar.findIndex((q) => q.upp > 0.8 && hypot(h.x - q.x, h.z - q.z) < q.s.r + 0.32 && abs(h.y - q.y) < 0.4) : -1;
  }
  /** Står hunden på andra sidan? Stranden där har uddar, så det räcker inte att fråga efter den raka kanten. */
  private framme(h: HundLage) {
    const [nara, bort] = this.d.kant;
    return h.paMarken && !h.ombord && h.z < (nara + bort) / 2 && this.under(h) < 0;
  }
  private landar(h: HundLage, i: H, k: number) {
    const q = this.stenar[k];
    this.pa[i] = k;
    this.rel[i] = [h.x - q.x, h.z - q.z];
    q.doppfart -= i === this.r.kada ? I.dopp * 1.6 : I.dopp;
    this.r.bygg.hand('rymd:hopplandar', h.x, q.y, h.z, i, k);
  }
  /** Går omkring på stenen, som bär hunden med sig. Ut över kanten kommer man bara genom att hoppa. */
  private star(h: HundLage, i: H, s: Styrning, k: number) {
    const q = this.stenar[k], l = max(1, hypot(s.x, s.z)), rel = this.rel[i], varv = q.snurr * DT;
    this.r.bygg.knapp(i, s);
    h.vx = narmar(h.vx, (s.x / l) * I.ga, 16);
    h.vz = narmar(h.vz, (s.z / l) * I.ga, 16);
    const c = cos(varv), n = sin(varv), x = rel[0] * c + rel[1] * n + h.vx * DT, z = rel[1] * c - rel[0] * n + h.vz * DT, d = hypot(x, z), f = min(1, (q.s.r - 0.05) / (d || 1));
    this.rel[i] = [x * f, z * f];
    Object.assign(h, { x: q.x + x * f, y: q.y, z: q.z + z * f, vy: 0, paMarken: true });
    h.vinkel += varv;
    if (hypot(s.x, s.z) > 0.12) h.vinkel += vrid(h.vinkel, atan2(s.x, s.z)) * min(1, DT * R.vridfart);
  }
  /** Så mycket mer hjälp fram till nästa sten när man har missat den gång på gång. Den som missar bärs tillbaka till samma läge, så utan den kan någon missa likadant hur länge som helst. */
  mer(k: number) {
    return k === this.natt + 1 ? I.mer * max(0, this.forsok - 2) : 0;
  }
  /** Den som nästan når fram får lite hjälp det sista. */
  private hjalp(h: HundLage, i: H) {
    if (h.vy >= 0 || i !== this.r.echo) return;
    // Nästa sten går före den som han hoppade ifrån, annars drar den honom tillbaka.
    const nasta = this.natt + 1, mer = this.mer(nasta), q = (mer && nasta < this.antal ? [this.stenar[nasta], ...this.stenar] : this.stenar).find((n, k) => n.upp > 0.9 && h.y > n.y - 0.15 && h.y < n.y + 1.5 && hypot(h.x - n.x, h.z - n.z) < n.s.r + I.hjalp + (k ? 0 : mer) && hypot(h.x - n.x, h.z - n.z) > n.s.r * 0.7);
    if (!q) return;
    const dx = q.x - h.x, dz = q.z - h.z, d = hypot(dx, dz) || 1;
    const sug = I.sug * (1 + (q === this.stenar[nasta] ? mer : 0));
    this.r.bygg.skjuts(i, (dx / d) * sug, (dz / d) * sug);
  }
  /** Rälsen är rund och hal, och i vagnen är det fullt. Den som kommer dit studsar tillbaka mot stenarna. */
  private studsar(h: HundLage, i: H) {
    const { vagn } = this, r = this.r.v.typer[i].kropp.radie, dx = h.x - this.ralsen(h.z), over = h.z < this.d.kant[0] - 0.4 && h.z > this.d.kant[1] + 0.4;
    const pa = over && ((abs(dx) < 0.3 + r && h.y < 0.4 && h.y > -0.5) || (!this.vidLand() && hypot(h.x - vagn.x, h.z - vagn.z) < I.vagn.r + r && h.y < I.vagn.topp + 0.3 && h.y > -0.5));
    if (!pa) return false;
    this.flyger[i] = { t: 0, tid: 0.34, volt: false };
    Object.assign(h, { vx: -5.6, vz: klam(h.vz, -2, 2), vy: 6.6 });
    this.r.bygg.lyft(i);
    this.r.bygg.hand('rymd:ralsstuds', h.x, h.y, h.z, i);
    return true;
  }
  private flyg(h: HundLage, i: H) {
    const q = this.flyger[i]!;
    q.t += DT;
    h.vy -= this.g(i) * DT;
    Object.assign(h, { x: h.x + h.vx * DT, y: h.y + h.vy * DT, z: h.z + h.vz * DT, paMarken: false, snurr: q.volt ? 2 * PI * mjuk(q.t / 0.85) : 0 });
    if (h.y < I.grans && h.vy < 0) this.faller(h, i);
    else if (q.t > q.tid) (this.flyger[i] = null), (h.snurr = 0);
  }
  /** Virveln av stjärnstoft fångar den långt där nere och bär upp den: Echo till den senaste stenen som lyser, var den än är just då, och Kåda till land. */
  private faller(h: HundLage, i: H) {
    const hem = i === this.r.echo && !this.klar && this.natt >= 0 ? this.stenar[min(this.natt, this.antal - 1)] : null, fart = h.vy;
    if (i === this.r.echo && !this.klar) {
      // Efter några missar på samma sten går allt lugnare.
      const till = this.stenar[min(this.natt + 1, this.antal - 1)];
      till.missar++;
      if (hem && hem !== till) hem.missar++;
      // Efter för många försök bär virveln honom vidare, så att ingen blir kvar. Stenar som Kåda ska hålla måste hon hålla då också.
      const k = this.natt + 1;
      this.vidare = ++this.forsok >= I.vidare && k <= this.antal && (k === this.antal || (this.stenar[k].upp > 0.9 && (!this.behover(k) || this.haller === k))) ? k : -1;
    }
    const mal = i === this.r.echo ? this.vidare : -1;
    this.flyger[i] = null;
    this.pa[i] = -1;
    h.snurr = 0;
    this.r.fanga(h, i, { fart, ...I.fall }, mal === this.antal ? () => [0, 0, this.d.kant[1] - 1.4] : mal >= 0 || hem ? () => { const q = mal >= 0 ? this.stenar[mal] : hem!; return [q.x, q.y, q.z]; } : undefined);
  }
  /** Stenen orkar inte bära Kåda. Den sjunker mjukt, glider in till land med honom och sätter av honom där. */
  private barsHem(h: HundLage, i: H) {
    const w = this.bar!, q = this.stenar[w.k], T = I.tungt, [kant] = this.d.kant, rel = this.rel[i];
    w.t += DT;
    const till: P3 = [klam(q.s.x, -3, 2), 0, kant + 1.5], ner = mjuk(w.t / T.ner), hem = mjuk((w.t - T.ner) / T.hem), f = (w.t - T.ner - T.hem) / T.skutt;
    if (w.t < DT * 1.5) this.r.bygg.hand('rymd:stentung', q.x, q.y, q.z, i, w.k);
    q.tungt = [T.djup * ner, w.k ? 0 : (kant - 1.1 - q.s.r - q.s.z) * hem];
    // Bara den första stenen når land. Från de andra faller han.
    if (w.k && ner >= 1) return (this.bar = null), this.faller(h, i);
    if (f < 0) {
      const [x, y, z] = q.plats();
      Object.assign(h, { x: x + rel[0], y, z: z + rel[1], paMarken: true, vx: 0, vy: 0, vz: 0 });
      w.fran = [h.x, h.y, h.z];
    } else {
      if (f < DT / T.skutt) h.antalHopp++;
      const forr = h.y, [x, y, z] = skutt(w.fran, till, min(1, f), 1);
      Object.assign(h, { x, y, z, paMarken: f >= 1, vx: 0, vz: 0, vy: f >= 1 ? 0 : (y - forr) / DT });
      if (f >= 1) this.bar = null;
    }
    h.vinkel += vrid(h.vinkel, f < 0 ? 0.35 * sin(w.t * 5) : 0) * min(1, DT * 9);
  }

  // ---------- Vagnen ----------
  handling(h: HundLage, i: H): string | null {
    const { vagn } = this;
    return i === this.r.kada && this.kada.del === 'ute' && !vagn.station && !this.bar && h.y < 0.6 && hypot(h.x - vagn.x, h.z - vagn.z) < I.vagn.nar ? this.d.id : null;
  }
  gor(h: HundLage, i: H, id: string) {
    if (id !== this.d.id || i !== this.r.kada) return false;
    Object.assign(this.kada, { del: 'in', t: 0, fran: [h.x, h.y, h.z], hojd: 0, fart: 0, spak: 0 });
    Object.assign(h, { ombord: id, paMarken: false, vx: 0, vz: 0, fast: '' });
    h.antalHopp++;
    this.r.bygg.hand('rymd:vagnhopp', h.x, h.y, h.z, i);
    return true;
  }
  private iVagnen(h: HundLage, s: Styrning) {
    const { vagn, kada: q, r: { bygg, kada: i } } = this, V = I.vagn, sate: P3 = [vagn.x, V.golv + vagn.dopp, vagn.z], l = hypot(s.x, s.z), forr = h.y;
    q.t += DT;
    if (q.del === 'in' || q.del === 'ut') {
      const f = min(1, q.t / V.skutt), [x, y, z] = q.del === 'in' ? skutt(q.fran, sate, f, 1) : skutt(q.fran, q.till, f, 0.9);
      Object.assign(h, { x, y, z, vy: (y - forr) / DT, paMarken: false });
      h.vinkel += vrid(h.vinkel, PI) * min(1, DT * 9);
      if (f < 1) return;
      Object.assign(h, { vy: 0, paMarken: true });
      if (q.del === 'ut') return (h.ombord = ''), (q.del = 'ute'), bygg.hand('rymd:hopplandar', x, y, z, i);
      (q.del = 'sitter'), (vagn.doppfart = -V.dopp);
      return bygg.hand('rymd:ivagnen', x, y, z, i);
    }
    bygg.knapp(i, s);
    if (this.haller >= 0 && !s.hallerFormaga) this.slapp();
    if (s.formaga > 0 && !q.hojd) {
      const k = [this.natt + 1, this.natt].find((n) => this.gar(n)) ?? -1;
      if (this.haller >= 0 && k !== this.haller) this.slapp();
      // Släppte han den som Echo står på för att ta nästa, men hann inte, är det också en miss.
      if (k === this.natt && this.behover(k + 1) && this.stenar[k + 1].upp > 0.9 && this.slappt < I.miss && this.missat > I.miss / 4) (this.missat = 0), (this.stenar[k + 1].missar += 0.5);
      if (k >= 0 && k !== this.haller) {
        (this.haller = k), (this.tagit = 0);
        bygg.hand('rymd:stenfangad', this.stenar[k].x, this.stenar[k].y, this.stenar[k].z, i, k);
      } else if (k < 0 && this.behover(this.natt + 1) && this.stenar[this.natt + 1].upp > 0.4) (this.missat = 0), (this.stenar[this.natt + 1].missar += 0.5), bygg.hand('rymd:svansmiss', h.x, h.y + 0.6, h.z, i);
    }
    const sten = this.haller < 0 ? null : this.stenar[this.haller];
    h.fast = sten ? this.namn(this.haller) : '';
    // Rakt upp i vagnen hoppar han som vanligt, när svansen är ledig.
    if (!q.hojd && s.hopp > 0 && !sten) (q.fart = (4 * V.hopp) / LUFT), h.antalHopp++;
    if (q.hojd || q.fart > 0) {
      (q.fart -= ((8 * V.hopp) / LUFT ** 2) * DT), (q.hojd += q.fart * DT);
      if (q.hojd <= 0) (q.hojd = q.fart = 0), (vagn.doppfart = -V.dopp), bygg.hand('rymd:vagnduns', h.x, V.golv, h.z, i);
    }
    Object.assign(h, { x: sate[0], y: sate[1] + q.hojd, z: sate[2], vx: 0, vz: 0, vy: q.fart, paMarken: !q.hojd });
    // Håller han i något vänder han rumpan till. Annars tittar han dit han styr, eller snett fram mot Echo.
    const echo = this.r.v.hundar[this.r.echo], dit = sten ? atan2(h.x - sten.x, h.z - sten.z) : l > 0.2 ? atan2(s.x, s.z) : atan2(min(-0.4, (echo.x - h.x) * 0.5), min(-0.8, echo.z - h.z - 2));
    h.vinkel += vrid(h.vinkel, dit) * min(1, DT * 8);
    // Innan det har börjat går det att hoppa av igen.
    q.spak = !vagn.station && vagn.rull < 0 && this.natt < 0 && l > 0.5 && !q.hojd ? q.spak + DT : 0;
    if (q.spak > V.spak) this.av(h, [vagn.x + klam(s.x / l, -1, 0.4) * 1.9, 0, max(this.d.kant[0] + 1.4, vagn.z + (s.z / l) * 1.9)]);
  }
  private slapp() {
    const q = this.stenar[this.haller];
    // Den driver vidare därifrån den är.
    (q.nad = I.nad), (q.drev = acos(1 - 2 * klam(q.ut, 0, 1)) / (2 * PI));
    this.r.bygg.hand('rymd:stenslapps', q.x, q.y, q.z, this.r.kada, this.haller);
    (this.haller = -1), (this.slappt = 0);
  }
  private av(h: HundLage, till: P3) {
    Object.assign(this.kada, { del: 'ut', t: 0, fran: [h.x, h.y, h.z], till, hojd: 0, fart: 0, spak: 0 });
    Object.assign(h, { fast: '', hallerFormaga: false });
    h.antalHopp++;
    this.r.bygg.hand('rymd:vagnhopp', h.x, h.y, h.z, this.r.kada);
  }

  // ---------- Varje steg ----------
  steg() {
    const { r, vagn, kada, antal } = this, { v, bygg } = r, echo = v.hundar[r.echo];
    this.tagit += DT;
    this.missat += DT;
    this.slappt += DT;
    this.tand.forEach((t, n) => t >= 0 && (this.tand[n] = t + DT));
    // Den som bärs upp igen landar på en sten som väntar lugnt.
    const w = r.virvel[r.echo];
    if (w && !this.klar && this.natt >= 0) this.stenar[min(this.natt, antal - 1)].lugn = I.lugn;
    if (w && !this.klar && this.vidare >= 0 && this.vidare < antal) this.stenar[this.vidare].lugn = I.lugn;
    this.stenar.forEach((q, k) => this.flytta(q, k));
    const k = this.pa[r.echo];
    if (k === this.natt + 1 && k < antal && this.stadig(k)) this.tander(k);
    // Framme på andra sidan. Hoppade Echo över den sista stenen tänds den ändå.
    if (this.natt >= antal - 2 && this.natt < antal && this.framme(echo)) while (this.natt < antal) this.tander(this.natt + 1);
    if (this.haller >= 0 && (this.haller < this.natt || this.natt >= antal)) this.slapp();
    if (vagn.rull < 0 && vagn.station <= this.natt && this.tand[vagn.station] > I.puls && kada.del === 'sitter') (vagn.rull = 0), bygg.hand('rymd:vagnrull', vagn.x, 0.4, vagn.z, undefined, vagn.station);
    if (vagn.rull >= 0) {
      vagn.rull += DT / I.rull;
      if (vagn.rull >= 1) {
        (vagn.rull = -1), vagn.station++;
        bygg.hand('rymd:vagnstopp', vagn.x, 0.4, vagn.z, undefined, vagn.station);
        if (vagn.station > antal && !this.klar) (this.klar = true), bygg.framsteg(), bygg.hand('rymd:hoppklar', vagn.x, 1, vagn.z);
      }
    }
    if (this.klar && kada.del === 'sitter' && !kada.hojd) this.av(v.hundar[r.kada], this.d.av);
    vagn.doppfart += (-vagn.dopp * 120 - vagn.doppfart * 11) * DT;
    vagn.dopp += vagn.doppfart * DT;
    this.stallVagnen();
  }
  private stallVagnen() {
    const { vagn, stopp } = this, f = mjuk(max(0, vagn.rull)), z = stopp[vagn.station] + ((stopp[vagn.station + 1] ?? 0) - stopp[vagn.station]) * f;
    Object.assign(vagn, { x: this.ralsen(z), z });
    // Ute över sprickan studsar man mot den i stället.
    this.kropp.form.setTranslation({ x: vagn.x, y: I.vagn.topp / 2, z });
    this.kropp.form.setEnabled(this.vidLand());
  }
  private tander(k: number) {
    this.natt = k;
    this.forsok = 0;
    this.vidare = -1;
    this.tand[k] = 0;
    const { bygg, v, echo } = this.r, q = k < this.antal ? this.stenar[k] : v.hundar[echo];
    bygg.framsteg();
    bygg.hand('rymd:hoppton', q.x, q.y, q.z, echo, k);
  }
  private flytta(q: Stenen, k: number) {
    const { s } = q, { r, natt, klar, vagn } = this, sida = q.vid >= 0, nr = sida ? q.vid : k, halls = this.haller === k, uppe = this.pa[r.echo] === k;
    // Nästa sten vaknar när vagnen är på väg fram till den förra.
    const vaken = klar || !nr || vagn.station >= nr || (vagn.station === nr - 1 && vagn.rull > I.borjar);
    if (vaken && !q.upp) r.bygg.hand('rymd:stenupp', s.x, -1, s.z, undefined, k);
    if (vaken) q.upp = min(1, q.upp + DT / I.stiger);
    // De som är passerade ligger stilla och lyser.
    const nu = !klar && (sida || k === natt || k === natt + 1), stilla = halls || q.lugn > 0, snall = 1 - (1 - I.snall) * min(1.7, q.missar / 3);
    q.lugn = max(0, q.lugn - DT);
    q.liv = narmar(q.liv, nu ? 1 : 0, 3);
    q.takt = narmar(q.takt, stilla ? 0 : snall, 7);
    if (s.glid && q.upp > 0) q.klocka += (DT * q.takt) / s.glid[2];
    q.ner = s.sjunker && uppe && nu && !stilla ? min(I.lagst, q.ner + s.sjunker * snall * DT) : max(0, q.ner - I.ater * DT);
    q.doppfart += (-q.dopp * 95 - q.doppfart * 9) * DT;
    q.dopp += q.doppfart * DT;
    if (this.bar?.k !== k) q.tungt = [max(0, q.tungt[0] - DT * 1.4), narmar(q.tungt[1], 0, 3)];
    if (stilla) q.nad = I.nad;
    const fri = nu && !stilla && q.nad <= 0;
    if (nu && !stilla) {
      const forr = q.nad;
      q.nad -= DT;
      if (forr > I.nad * 0.6 && q.nad <= I.nad * 0.6 && uppe) r.bygg.hand('rymd:stenvinglar', q.x, q.y, q.z, undefined, k);
    }
    if (s.snurrar) {
      q.snurr = narmar(q.snurr, fri ? I.snurr * snall : 0, fri ? 3.4 : 12);
      q.vinkel += q.snurr * DT;
    }
    if (s.driver) {
      if (fri) (q.drev += (DT * snall * (uppe ? 1.7 : 1)) / s.driver), (q.ut = 0.5 - 0.5 * cos(2 * PI * q.drev));
      else if (stilla || !nu) q.ut = narmar(q.ut, 0, 9);
    }
    this.satt(q);
    if (!uppe || !nu) return;
    const h = r.v.hundar[r.echo];
    if (s.snurrar && q.snurr >= I.kastar) {
      // Den kastar av sig honom, bort från rälsen.
      this.flyger[r.echo] = { t: 0, tid: 9, volt: true };
      this.pa[r.echo] = -1;
      Object.assign(h, { vx: -4.4, vz: 1.4, vy: 6.4, paMarken: false });
      r.bygg.lyft(r.echo);
      r.bygg.hand('rymd:stenkastar', h.x, h.y, h.z, r.echo, k);
    } else if (q.ner >= I.lagst || q.y < I.grans) this.faller(h, r.echo);
  }
  private satt(q: Stenen) {
    [q.x, q.y, q.z] = q.plats();
    q.kropp.form.setTranslation({ x: q.x, y: q.y - I.tjock / 2, z: q.z });
    q.kropp.form.setEnabled(q.upp > 0.8);
  }

  // ---------- Datorns hund ----------
  /** Stenen som datorns Echo hoppar mot, och hur länge nästa har legat rätt. */
  private sikte = -1;
  private vantat = 0;
  kompis(i: H, s: Styrning, ledare: boolean, tarExtra: boolean): Styrning | null {
    return i === this.r.kada ? this.datornsKada(s, ledare || tarExtra) : this.datornsEcho(s, ledare);
  }
  private datornsKada(s: Styrning, tarBen: boolean): Styrning | null {
    if (this.kada.del !== 'sitter') return this.kada.del !== 'ute' || this.bar ? s : null;
    const vill = this.borHalla(), { vagn, r: { v } } = this;
    if (vill >= 0) return this.haller === vill ? { ...s, hallerFormaga: true } : this.haller >= 0 ? s : { ...s, formaga: 1, hallerFormaga: true };
    // Har han inget att hålla i hoppar han efter benen ovanför rälsen.
    const ben = tarBen && !this.kada.hojd && v.bana.godis.some((g, n) => !v.godis.has(n) && g.y > 2.2 && abs(g.x - vagn.x) < 1 && abs(g.z - vagn.z + (vagn.rull >= 0 ? 1.2 : 0)) < 0.7);
    return ben ? { ...s, hopp: 1 } : s;
  }
  /**
   * Stenen som datorns Kåda ska hålla i nu, eller -1. Står Echo på en som behöver honom byter han först när nästa ligger som närmast.
   * Hoppar Echo inte då tar han tillbaka den förra innan den hinner snurra igång, och bjuder på nytt nästa gång.
   */
  private borHalla() {
    const nu = this.natt, nasta = nu + 1, { echo, v } = this.r, q = this.stenar[nasta], den = this.stenar[nu];
    // Är Echo ute på den lilla stenen vid sidan om håller han kvar den som Echo ska tillbaka till.
    const star = this.behover(nu) && (this.pa[echo] === nu || (v.hundar[echo].x < den.s.x - den.s.r - 0.2 && !this.r.virvel[echo]));
    if (this.haller === nasta) return star && this.stenar[nu].nad < 0.2 && this.gar(nu) ? nu : nasta;
    if (this.gar(nasta) && (!star || (this.tand[nu] > I.puls + I.rull && this.tagit > I.dator.igen && q.ut < I.nara * 0.6))) return nasta;
    return star && (this.haller === nu || this.gar(nu)) ? nu : -1;
  }
  private datornsEcho(s: Styrning, ledare: boolean): Styrning | null {
    const { r, antal, natt, d: { kant }, stenar } = this, { v } = r, h = v.hundar[r.echo], van = v.hundar[r.kada], pa = this.pa[r.echo];
    if (h.ombord) return null;
    if (this.flyger[r.echo]) return s;
    if (!h.paMarken) return this.sikte >= 0 ? this.styrMot(h, s, this.sikte) : null;
    // Framme på andra sidan går han en bit in och väntar på vagnen.
    if (!this.klar && this.framme(h)) {
      this.sikte = -1;
      const dx = klam(h.x, -2.6, 0.2) - h.x, dz = kant[1] - 2.6 - h.z, l = hypot(dx, dz);
      return l > 0.3 ? { ...s, x: (dx / l) * min(1, l), z: (dz / l) * min(1, l) } : s;
    }
    if (pa < 0) {
      this.sikte = -1;
      // På den nära stranden går han fram till kanten rakt framför den första stenen, när vännen är på väg till vagnen.
      if ((this.klar && van.z < kant[1]) || h.z < kant[1] || h.z > kant[0] + 3.4 || h.y > 1 || !(ledare || this.klar || this.kada.del !== 'ute' || hypot(van.x - this.vagn.x, van.z - this.vagn.z) < 8)) return (this.vantat = 0), null;
      const x = klam(h.x, stenar[0].s.x - 0.8, stenar[0].s.x + 0.8), dx = x - h.x, dz = kant[0] + 1.1 - h.z;
      if (abs(dx) > 0.15 || dz < -0.35) { const l = hypot(dx, dz), f = min(1, 0.3 + l * 0.5); return { ...s, x: (dx / l) * f, z: (dz / l) * f }; }
      return this.redo(h, 0) ? this.hoppa(s, 0) : s;
    }
    const nasta = pa >= antal ? stenar[pa].vid : pa + 1 < antal ? pa + 1 : STRANDEN, q = stenar[pa];
    if ((nasta === STRANDEN || nasta <= natt + 1) && this.redo(h, nasta)) return this.hoppa(s, nasta);
    // Sjunker den för djupt innan nästa har kommit hoppar han upp en gång på stället, så att den hinner stiga.
    if (q.ner > I.lagst * 0.55) return this.hoppa(s, pa);
    const [x, z] = this.rel[r.echo], [mx, , mz] = this.plats(h, nasta, 0), v0 = atan2(mx - h.x, mz - h.z);
    if (hypot(x, z) > 0.3) return { ...s, x: -x * 0.8, z: -z * 0.8 };
    return abs(vrid(h.vinkel, v0)) > 0.4 ? { ...s, x: sin(v0) * 0.16, z: cos(v0) * 0.16 } : s;
  }
  /** Var stenen är om en stund, eller platsen han landar på när han är över. */
  private plats(h: HundLage, k: number, om: number): P3 {
    return k === STRANDEN ? [klam(h.x, -2, 2), 0, this.d.kant[1] - 1.2] : this.stenar[k].plats(om);
  }
  /** Når han dit, och bär den när han landar? Han väntar ett ögonblick, som en spelare som ser sig för. */
  private redo(h: HundLage, k: number) {
    const q = k === STRANDEN ? null : this.stenar[k], [x, , z] = this.plats(h, k, LUFT), bar = !q || (q.upp > 0.98 && (k !== this.natt + 1 || !this.behover(k) || (this.haller === k && q.ut < 0.1 && q.snurr < 1)));
    this.vantat = bar && hypot(x - h.x, z - h.z) < I.dator.langst ? this.vantat + DT : 0;
    return this.vantat > I.dator.vantar;
  }
  private hoppa(s: Styrning, k: number): Styrning {
    (this.sikte = k), (this.vantat = 0);
    return { ...s, hopp: 1 };
  }
  /** I luften styr han dit där stenen är när han landar. */
  private styrMot(h: HundLage, s: Styrning, k: number): Styrning {
    const g = this.g(this.r.echo), kvar = max(0.05, (h.vy + sqrt(max(0, h.vy * h.vy + 2 * g * (h.y - this.plats(h, k, 0)[1])))) / g);
    const [x, , z] = this.plats(h, k, kvar), mx = (x - h.x) / kvar / R.fart, mz = (z - h.z) / kvar / R.fart, l = max(1, hypot(mx, mz));
    return { ...s, x: mx / l, z: mz / l };
  }
}
