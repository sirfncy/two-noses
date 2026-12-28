import { INST } from '../../installningar';
import { klam, kurva, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import { ga, Ihop, Lugnet, stjarnsmall } from '../samspel';
import { STILLA, type Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { Handling, HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.matta;

/** Något på vägen: benet det ligger på, meter in på det, och hur långt åt höger. */
export interface Matthinder { ben: number; m: number; sida: number; /** kruka och lucka skäller den lilla upp. En pelare lutar man sig förbi. */ typ: 'kruka' | 'lucka' | 'pelare' }
/** Den flygande mattan, och vägen den tar runt inne i pyramiden och ut genom toppen. */
export interface Mattplan {
  /** Där den ligger hoprullad och sover, och tofsarna som man drar i: den lilla till vänster och den stora till höger. */
  plats: P3;
  tofsar: [[x: number, z: number], [x: number, z: number]];
  /** Hörnen på vägen, från den första raka biten. Varje hörn är rakt åt höger eller vänster och rundas av. */
  horn: P3[];
  runt: number;
  /** Hörnen där det sitter en krok för den stora. */
  krokar: number[];
  hinder: Matthinder[];
  /** Trånga gångar där mattan viks på mitten: benet, och från meter till meter. */
  trangt: [ben: number, fran: number, till: number][];
  /** Rakt upp ur toppen, ett varv i luften och ner på taket. */
  upp: P3[];
  /** Där den lägger sig och vilar på taket, och åt vilket håll. */
  vila: [x: number, z: number, vinkel: number];
  av: [P3, P3];
  tak: number;
}
/** Sätena: den lilla sitter längst fram till vänster och den stora längst bak till höger. Då når svansen krokarna, och ingen skymmer den andra. */
export const MATTSITS: Record<'skall' | 'klibb', [sida: number, fram: number]> = { skall: [-0.52, 0.72], klibb: [0.46, -0.72] };

/** Där det är trångt viks mattan ihop och framkanten reser sig, `fram` meter från mitten. Då sitter den lilla högre än den stora, som duckar, och syns över den. */
export const STAVEN = (fram: number, vikt: number) => { const f = Math.min(1, Math.max(0, (fram + 0.5) / 1.1)); return 0.75 * vikt * f * f * (3 - 2 * f); };

/** Så mycket av mattan är utrullad när den vilar på taket. */
export const VILAR = 0.56;
/** Mattan när den ligger på golvet, i meter: hur lång, bred och tjock den är, och kärnan i rullen. */
export const MATTMATT = { l: 3.6, b: 2.3, tjock: 0.1, karna: 0.14 };
/** Rullen när mattan är utrullad så mycket, från 0 till 1: hur tjock den är, och var den ligger räknat från mattans mitt. Den bakre kanten ligger still och rullen rullar bort från hundarna. */
export const rullen = (ut: number) => ({ r: Math.sqrt(MATTMATT.karna ** 2 + ((1 - ut) * MATTMATT.l * MATTMATT.tjock) / Math.PI), z: MATTMATT.l * (0.5 - ut) });

/** Vägen som punkter med jämna mellanrum. Allt som ligger på den har en plats i meter från början. */
export class Mattvag {
  readonly p: P3[] = [];
  readonly l: number[] = [];
  /** Från meter till meter i varje hörn, och åt vilket håll det svänger: 1 är åt höger. */
  readonly hornen: { fran: number; till: number; hall: -1 | 1; mitt: P3 }[] = [];
  /** Där varje rak bit börjar. */
  readonly ben: number[] = [0];
  readonly langd: number;
  /** Där den raka vägen slutar och det bär rakt upp. */
  readonly upp: number;
  constructor(d: Mattplan) {
    const { horn, runt: R } = d, till = (p: P3) => {
      const f = this.p.at(-1);
      this.l.push(f ? this.l.at(-1)! + Math.hypot(p[0] - f[0], p[1] - f[1], p[2] - f[2]) : 0);
      this.p.push(p);
    };
    till(horn[0]);
    for (let k = 1; k < horn.length; k++) {
      const [a, b, c] = [horn[k - 1], horn[k], horn[k + 1]], l1 = Math.hypot(b[0] - a[0], b[2] - a[2]), ux = (b[0] - a[0]) / l1, uz = (b[2] - a[2]) / l1, slut = c ? l1 - R : l1, start = k > 1 ? R : 0, n = Math.max(2, Math.ceil((slut - start) / 1.5));
      for (let i = 1; i <= n; i++) { const m = start + ((slut - start) * i) / n; till([a[0] + ux * m, a[1] + (b[1] - a[1]) * (m / l1), a[2] + uz * m]); }
      if (!c) break;
      const l2 = Math.hypot(c[0] - b[0], c[2] - b[2]), wx = (c[0] - b[0]) / l2, wz = (c[2] - b[2]) / l2, mx = b[0] - ux * R + wx * R, mz = b[2] - uz * R + wz * R, fran = this.l.at(-1)!, y0 = b[1] - ((b[1] - a[1]) * R) / l1, y1 = b[1] + ((c[1] - b[1]) * R) / l2;
      for (let i = 1; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); till([mx - wx * R * Math.cos(t) + ux * R * Math.sin(t), y0 + ((y1 - y0) * i) / 8, mz - wz * R * Math.cos(t) + uz * R * Math.sin(t)]); }
      this.hornen.push({ fran, till: this.l.at(-1)!, hall: ux * wz - uz * wx > 0 ? 1 : -1, mitt: [mx, b[1], mz] });
      this.ben.push(this.l.at(-1)!);
    }
    this.upp = this.l.at(-1)!;
    const vag = [horn.at(-1)!, ...d.upp];
    for (let i = 1, n = 90; i <= n; i++) till(kurva(vag, i / n));
    this.langd = this.l.at(-1)!;
  }
  /** Punkten s meter in på vägen, åt vilket håll den går där och hur brant uppåt. */
  vid(s: number): { p: P3; vinkel: number; stig: number } {
    const m = klam(s, 0, this.langd - 0.01);
    let a = 0, b = this.l.length - 1;
    while (b - a > 1) { const q = (a + b) >> 1; if (this.l[q] <= m) a = q; else b = q; }
    const f = (m - this.l[a]) / (this.l[b] - this.l[a]), rikt = (k: number) => { const u = this.p[klam(k, 0, this.p.length - 1)], w = this.p[klam(k + 1, 0, this.p.length - 1)], l = Math.hypot(w[0] - u[0], w[1] - u[1], w[2] - u[2]) || 1; return [(w[0] - u[0]) / l, (w[1] - u[1]) / l, (w[2] - u[2]) / l]; };
    // Riktningen är mjuk: mitt på en bit pekar den som biten, och vid en punkt mitt emellan två.
    const g = f - 0.5, h = rikt(a), n = rikt(Math.min(a + 1, this.p.length - 2)), i = rikt(Math.max(a - 1, 0)), d = h.map((q, k) => q + ((g > 0 ? n[k] : i[k]) - q) * Math.abs(g)), v = Math.hypot(d[0], d[2]);
    return { p: this.p[a].map((q, k) => q + (this.p[b][k] - q) * f) as P3, vinkel: Math.atan2(d[0], d[2]), stig: Math.atan2(d[1], v) };
  }
}

/** Hur långt mattan har kommit när bladen i pyramidens topp öppnas, och när de stängs igen. */
export const BLADEN = (vag: Mattvag): [number, number] => [vag.upp - 13, vag.langd - 27];
export class Mattan {
  /** rullad: sover. skakar: rullar upp sig och skakar av sig dammet. flyger, upp genom schaktet och ut, och framme på taket. */
  lage: 'rullad' | 'skakar' | 'flyger' | 'framme' = 'rullad';
  tid = 0;
  /** Hur många gånger de har dragit ihop, och hur utrullad den är, från 0 till 1. */
  drag = 0;
  rull = 0;
  s = 0;
  fart = 0;
  /** Så långt åt höger om vägens mitt, hur mycket den lutar och hur ihopvikt den är. */
  sida = 0;
  lut = 0;
  vikt = 0;
  readonly vag: Mattvag;
  readonly hinder: (Matthinder & { s: number })[];
  readonly trangt: [number, number][];
  /** Sekunder sedan varje sak gick sönder, öppnades eller fick en smäll, eller 0. */
  readonly sonder: number[];
  /** Kroken i varje hörn: sekunder sedan den stora högg tag, eller 0. */
  readonly krokad: number[];
  /** Hur långt bakom sanden är. */
  sand = 16;
  readonly ihop = new Ihop(INST.oken.samtidigt);
  readonly lugnet = new Lugnet();
  private spak: [Styrning, Styrning] = [STILLA, STILLA];
  private knuff = 0;
  private extra = 0;
  private trog = 0;
  private i = -1;
  private ratat = true;
  /** Höjden i ett skutt på mattan, för var och en. */
  readonly hopp: [[y: number, vy: number], [y: number, vy: number]] = [[0, 0], [0, 0]];
  forr = { s: 0, sida: 0, lut: 0, vikt: 0 };
  /** Rullen går att stå bakom och hoppa upp på, så länge den sover. */
  private kropp;
  /** Den halva rullen när den vilar på taket. */
  private vilkropp;
  private ligger = false;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Mattplan, private skutt: Skuttare) {
    this.vag = new Mattvag(d);
    this.hinder = d.hinder.map((h) => ({ ...h, s: this.vag.ben[h.ben] + h.m }));
    this.trangt = d.trangt.map(([b, f, t]) => [this.vag.ben[b] + f, this.vag.ben[b] + t]);
    this.sonder = d.hinder.map(() => 0);
    this.krokad = this.vag.hornen.map(() => 0);
    const { r, z } = rullen(0);
    this.kropp = bygg.block({ x: d.plats[0], topp: d.plats[1] + 2 * r, z: d.plats[2] + z, b: MATTMATT.b, h: 2 * r, d: 2 * r, typ: 'osynlig' });
    const [vx, vz, vv] = d.vila, halv = rullen(VILAR);
    this.vilkropp = bygg.block({ x: vx - Math.sin(vv) * halv.z, topp: d.tak + 2 * halv.r, z: vz - Math.cos(vv) * halv.z, b: MATTMATT.b, h: 2 * halv.r, d: 2 * halv.r, typ: 'osynlig', vrid: vv });
    this.ligger = bygg.lost('mattan');
    (this.ligger ? this.kropp : this.vilkropp).form.setEnabled(false);
    if (bygg.lost('mattan')) (this.lage = 'framme'), (this.rull = 1), (this.s = this.vag.langd), (this.tid = 9);
  }
  get framme() {
    return this.lage === 'framme';
  }
  get flyger() {
    return this.lage === 'flyger';
  }
  private sidan(i: 0 | 1): 0 | 1 {
    return this.v.typer[i].formaga === 'skall' ? 0 : 1;
  }
  /** Mattan just nu: mitten, riktningen och hur brant den stiger. */
  nu(s = this.s, sida = this.sida) {
    const q = this.vag.vid(s);
    return { ...q, p: [q.p[0] - Math.cos(q.vinkel) * sida, q.p[1], q.p[2] + Math.sin(q.vinkel) * sida] as P3 };
  }
  /** Var ett säte är. */
  sits(i: 0 | 1): P3 {
    const [ut, fram] = MATTSITS[this.v.typer[i].formaga], q = this.nu(), a = this.nu(this.s + fram), u = ut * (1 - this.vikt * 0.6);
    return [a.p[0] - Math.cos(q.vinkel) * u, a.p[1] + 0.12 + STAVEN(fram, this.vikt) + this.hopp[i][0] - Math.sin(this.lut) * ut, a.p[2] + Math.sin(q.vinkel) * u];
  }

  // ---------- Väcka den ----------
  vidTofs(h: HundLage, i: 0 | 1) {
    const [x, z] = this.d.tofsar[this.sidan(i)];
    return this.lage === 'rullad' && Math.abs(h.y - this.d.plats[1]) < 1.4 && Math.hypot(h.x - x, h.z - z) < 1.7;
  }
  dra(h: HundLage, i: 0 | 1) {
    this.ihop.tryck(i);
    h.antalGrav++;
    this.bygg.hand('oken:tofs', h.x, h.y + 0.3, h.z, i);
    if (!this.ihop.bada || !this.v.hundar.every((q, k) => this.vidTofs(q, k as 0 | 1))) return;
    stjarnsmall(this.v, this.bygg, this.ihop.sedan, this.d.plats[0], this.d.plats[1] + 1.4, this.d.plats[2]);
    this.ihop.glom();
    this.drag++;
    this.bygg.framsteg();
    this.bygg.hand('oken:rullar', this.d.plats[0], this.d.plats[1] + 0.5, this.d.plats[2], undefined, this.drag);
    if (this.drag < N.drag) return;
    this.lage = 'skakar';
    this.tid = 0;
    this.kropp.form.setEnabled(false);
    this.bygg.hand('oken:vaknar', this.d.plats[0], this.d.plats[1] + 0.6, this.d.plats[2]);
  }

  // ---------- Ombord ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (h.ombord !== 'matta') return false;
    this.spak[i] = s;
    this.bygg.knapp(i, s);
    const q = this.hopp[i], sidan = this.sidan(i);
    if (s.hopp > 0 && !q[0] && this.lage === 'flyger') {
      q[1] = 6;
      h.antalHopp++;
      if (!this.ratat) this.ihop.tryck(i);
      this.bygg.hand('oken:mattskutt', h.x, h.y, h.z, i);
    }
    if (q[0] || q[1]) (q[0] = Math.max(0, q[0] + q[1] * DT)), (q[1] = q[0] ? q[1] - 22 * DT : 0);
    const [x, y, z] = this.sits(i), { vinkel, stig } = this.nu();
    h.fast = sidan && this.i >= 0 ? 'krok' + this.i : '';
    Object.assign(h, { vx: (x - h.x) / DT, vy: q[1], vz: (z - h.z) / DT, x, y, z, paMarken: false });
    // Rakt uppåt finns det inget håll att vända sig åt.
    if (stig < 1.3) vand(h, vinkel, 14);
    return true;
  }
  /** Skallet når långt fram i gången och tar det närmaste blå. */
  skall() {
    if (!this.flyger) return;
    const k = this.hinder.findIndex((h, n) => h.typ !== 'pelare' && !this.sonder[n] && h.s > this.s + N.nos && h.s < this.s + N.skall);
    if (k < 0) return;
    this.sonder[k] = DT;
    const { p } = this.nu(this.hinder[k].s, this.hinder[k].sida);
    this.bygg.hand(this.hinder[k].typ === 'kruka' ? 'oken:kruka' : 'oken:luckaupp', p[0], p[1] + 0.5, p[2], this.v.med('skall'), k);
  }
  /** Kroken i hörnet: är det nära nog hugger svansen tag, och mattan slungas runt. */
  hugg() {
    const n = this.hornet(N.krok * this.lugnet.marginal);
    if (!this.flyger || n < 0 || this.krokad[n] || !this.d.krokar.includes(n)) return;
    this.krokad[n] = DT;
    this.i = n;
    this.lugnet.traff();
    const { p } = this.nu();
    this.bygg.hand('oken:krok', p[0], p[1], p[2], this.v.med('klibb'), n);
  }
  /** Hörnet som mattan är i, eller strax före. */
  hornet(fore = 0) {
    return this.vag.hornen.findIndex((q) => this.s > q.fran - fore && this.s < q.till);
  }
  private small(kraft: number, x: number, y: number, z: number) {
    this.trog = Math.max(this.trog, kraft);
    this.extra = 0;
    this.sand = Math.max(4.5, this.sand - 3.5);
    this.lugnet.miss();
    this.bygg.hand('oken:studs', x, y, z, undefined, Math.round(kraft * 10));
  }

  steg() {
    this.tid += DT;
    this.ihop.steg();
    this.forr = { s: this.s, sida: this.sida, lut: this.lut, vikt: this.vikt };
    this.sonder.forEach((t, n) => t && (this.sonder[n] += DT));
    this.krokad.forEach((t, n) => t && (this.krokad[n] += DT));
    this.rull += klam((this.lage === 'rullad' ? (this.drag / N.drag) * 0.85 : 1) - this.rull, 0, 1.6 * DT);
    if (this.lage === 'rullad') {
      const { r, z } = rullen(this.rull), [x, y, mitt] = this.d.plats;
      this.kropp.form.setTranslation({ x, y: y + 2 * r - rullen(0).r, z: mitt + z });
    }
    if (this.lage === 'skakar' && this.tid > N.skakar && !this.skutt.nu[0] && !this.skutt.nu[1] && this.v.hundar[0].ombord !== 'matta') {
      // Den glider in under dem och tar dem med sig.
      this.v.hundar.forEach((h, i) => this.skutt.ivag(h, i as 0 | 1, this.sits(i as 0 | 1), 0.6, 1.1, 0, () => {
        Object.assign(h, { ombord: 'matta', paMarken: false });
        if (this.v.hundar[i ? 0 : 1].ombord !== 'matta') return;
        this.lage = 'flyger';
        this.tid = 0;
        this.bygg.hand('oken:lyfter', h.x, h.y, h.z);
        this.bygg.framsteg();
      }));
    }
    if (this.lage === 'flyger') this.flyg();
    // På taket rullar den ihop sig till hälften. Den blir fast först när ingen står där.
    const [vx, vz] = this.d.vila;
    if (this.framme && !this.ligger && this.tid > 4.6 && this.v.hundar.every((h) => Math.hypot(h.x - vx, h.z - vz) > 2.3)) (this.ligger = true), this.vilkropp.form.setEnabled(true);
  }
  private flyg() {
    const [a, b] = this.spak.map((s) => klam(s.x, -1, 1)), ihop = a * b > 0 || (!a && !b), horn = this.hornet(), uppe = this.s > this.vag.upp;
    // Den svänger bara ordentligt när båda lutar åt samma håll.
    const vill = uppe ? 0 : ((a + b) / 2) * (ihop ? 1 : N.ensam);
    this.knuff *= 1 - 3.2 * DT;
    // Den dras in mot mitten en bit före det trånga, så att nosen aldrig går in i väggen, och ut genom kammarens runda hål.
    const trangt = this.trangt.findIndex(([f, t]) => this.s > f - 3 && this.s < t), halv = trangt >= 0 ? 0.5 : this.s < N.hal[0] ? N.hal[1] : N.halv;
    this.sida += (vill * N.sidled + this.knuff - (uppe ? this.sida * 3 : 0)) * DT;
    if (Math.abs(this.sida) > halv) this.sida += (klam(this.sida, -halv, halv) - this.sida) * Math.min(1, 9 * DT);
    const sving = horn >= 0 ? this.vag.hornen[horn].hall * (this.krokad[horn] ? 0.85 : 0.35) : 0;
    this.lut += (vill * 0.42 + sving - this.lut) * Math.min(1, 5 * DT);
    this.vik(trangt);
    // Farten: vanlig, och lite till efter en krok eller en utslätad matta.
    this.extra = Math.max(0, this.extra - 1.1 * DT);
    this.trog = Math.max(0, this.trog - DT);
    const iHorn = horn >= 0 && !this.krokad[horn], mal = ((uppe ? N.uppat : N.fart) / this.lugnet.tid + this.extra) * (this.trog ? 0.62 : 1) * (this.vikt > 0.5 ? 0.62 : 1) * (iHorn ? 0.66 : 1);
    this.fart += (mal - this.fart) * Math.min(1, (this.trog ? 7 : 2.4) * DT);
    const fore = this.s;
    this.s = Math.min(this.vag.langd, this.s + this.fart * DT);
    this.sand = Math.min(16, this.sand + 0.5 * DT);
    // Det man inte skällde sönder brakar mattan rakt igenom. Pelarna studsar den mjukt på, och den viker undan innan den som sitter längst fram är framme.
    this.hinder.forEach((h, n) => {
      const nos = h.typ === 'pelare' ? N.viker : N.nos;
      if (this.sonder[n] || h.s < fore + nos || h.s >= this.s + nos || (h.typ !== 'lucka' && Math.abs(h.sida - this.sida) > N.traff)) return;
      this.sonder[n] = DT;
      const { p } = this.nu(h.s, h.sida);
      this.small(h.typ === 'pelare' ? 0.7 : 0.5, p[0], p[1] + 0.4, p[2]);
      if (h.typ === 'pelare') this.knuff = (this.sida >= h.sida ? 1 : -1) * N.knuff;
    });
    for (const [n, q] of this.vag.hornen.entries()) {
      // Utan krok bär det ut i draperierna i ytterkanten.
      if (fore < q.fran + 1.5 && this.s >= q.fran + 1.5 && this.d.krokar.includes(n) && !this.krokad[n]) { const { p } = this.nu(); this.knuff = -q.hall * 5; this.small(0.9, p[0], p[1], p[2]); }
      if (this.i === n && this.s > q.till - 0.5) (this.i = -1), (this.extra = N.slung), this.bygg.hand('oken:slungas', ...this.nu().p, undefined, n);
    }
    if (fore < this.vag.upp && this.s >= this.vag.upp) this.bygg.hand('oken:upp', ...this.nu().p), this.bygg.framsteg();
    // Stenbladen över schaktet slår upp när den kommer, och stängs när den är på väg ner mot taket.
    BLADEN(this.vag).forEach((q, nr) => fore < q && this.s >= q && this.bygg.hand('oken:bladen', 0, this.d.tak, this.vag.vid(this.vag.upp + 12).p[2], undefined, nr));
    if (fore < this.vag.langd && this.s >= this.vag.langd) this.landa();
  }
  /** I de trånga gångarna viks mattan på mitten, tills båda hoppar på en gång. */
  private vik(trangt: number) {
    const inne = trangt >= 0 && this.s > this.trangt[trangt][0] + 1.5;
    if (!inne) {
      if (!this.ratat) { const { p } = this.nu(); this.small(0.4, p[0], p[1], p[2]); }
      this.ratat = true;
    } else if (this.ratat && this.vikt < 0.05 && this.nasta !== trangt) {
      this.nasta = trangt;
      this.ratat = false;
      this.ihop.glom();
      this.bygg.hand('oken:viks', ...this.nu().p);
    }
    if (!this.ratat && this.vikt > 0.7 && this.ihop.bada) {
      stjarnsmall(this.v, this.bygg, this.ihop.sedan, ...this.nu().p);
      this.ratat = true;
      this.extra = N.slung * 0.8;
      this.lugnet.traff();
      this.bygg.framsteg();
      this.bygg.hand('oken:ratar', ...this.nu().p);
    }
    this.vikt += klam((this.ratat ? 0 : 1) - this.vikt, -6 * DT, 3 * DT);
  }
  private nasta = -1;
  private landa() {
    this.lage = 'framme';
    this.tid = 0;
    this.lut = this.sida = 0;
    const { p } = this.nu();
    this.bygg.hand('oken:mattlandar', p[0], p[1], p[2]);
    this.v.hundar.forEach((h, i) => { h.ombord = ''; h.fast = ''; this.skutt.ivag(h, i as 0 | 1, this.d.av[this.sidan(i as 0 | 1)], 0.45, 0.7); });
    this.bygg.framsteg();
  }
  losta() {
    return this.framme ? ['mattan'] : [];
  }
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    return this.vidTofs(h, i) ? { typ: 'egen', id: 'tofs' } : null;
  }

  // ---------- Datorns hund ----------
  /** Så långt åt höger mattan borde vara just nu, för att gå fri från nästa pelare. */
  vill() {
    const p = this.hinder.find((h) => h.typ === 'pelare' && h.s > this.s - 1 && h.s < this.s + 13);
    return p ? -Math.sign(p.sida || 1) * 1.5 : 0;
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], van = i ? 0 : 1, sidan = this.sidan(i);
    if (this.lage === 'skakar') return s;
    if (this.vidTofs(h, i)) {
      const [x, z] = this.d.tofsar[sidan];
      return { ...ga(s, h, x, z, 0.5), formaga: +(ledare ? this.v.stegNr % 60 === 0 && this.v.hundar.every((q, k) => this.vidTofs(q, k as 0 | 1)) : this.ihop.svara(i)) };
    }
    if (h.ombord !== 'matta' || !this.flyger) return null;
    const vill = klam((this.vill() - this.sida) * 1.3, -1, 1), x = ledare || Math.abs(this.spak[van].x) < 0.15 ? vill * (ledare ? 1 : 0.6) : this.spak[van].x;
    const ut = { ...s, x: Math.abs(x) < 0.08 ? 0 : x };
    if (this.vikt > 0.75 && !this.ratat) return { ...ut, hopp: +(ledare ? this.v.stegNr % 50 === 0 : this.ihop.svara(i)) };
    if (!sidan) return { ...ut, formaga: +(this.v.stegNr % 52 === 0 && this.hinder.some((q, n) => q.typ !== 'pelare' && !this.sonder[n] && q.s > this.s + 2 && q.s < this.s + N.skall - 2)) };
    const n = this.hornet(N.krok * 0.5);
    return { ...ut, formaga: +(n >= 0 && this.d.krokar.includes(n) && !this.krokad[n]), hallerFormaga: this.i >= 0 };
  }
  /** Så mycket syns det av att den lyfter från golvet: 0 när den sover och 1 när den flyger. */
  get svavar() {
    return this.lage === 'rullad' ? 0 : this.lage === 'skakar' ? mjuk(klam(this.tid / N.skakar, 0, 1)) : this.lage === 'flyger' ? 1 : 1 - mjuk(klam(this.tid / 0.8, 0, 1));
  }
}
