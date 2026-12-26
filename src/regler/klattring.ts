import { INST } from '../installningar';
import type { P2 } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage } from './varld';

/**
 * Att klättra med tassarna runt något (`StamLage`), och att gå på alla fyra ovanpå något smalt (`GangLage`): stammen som böjer sig, den långa roten, stocken och kanten på den ihåliga boken.
 * Överst häver sig den som klättrar alltid upp på något som går att stå på.
 */
export type P3 = readonly [x: number, y: number, z: number];
type H = 0 | 1;
const { steg: DT, rorelse: R, skog: { klattra: K, gang: G } } = INST;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Mjuk start och mjukt slut, från 0 till 1. */
export const mjukt = (t: number) => { const k = klam(t); return k * k * (3 - 2 * k); };
export const mellan = (a: P3, b: P3, f: number): [number, number, number] => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
export const langd = (a: P3, b: P3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const vridTill = (h: HundLage, vinkel: number, f = 0.2) => { const d = vinkel - h.vinkel; h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * f; };
/** En mjuk kurva genom punkterna, tätt med punkter. */
export function mjuklinje(n: readonly P3[], tat = 12): P3[] {
  const ut: P3[] = [], sista = n.length - 1;
  for (let k = 0; k < sista; k++) {
    const b = n[k], c = n[k + 1], a = n[k - 1] ?? (b.map((v, q) => 2 * v - c[q]) as unknown as P3), d = n[k + 2] ?? (c.map((v, q) => 2 * v - b[q]) as unknown as P3);
    for (let i = 0; i < tat; i++) { const f = i / tat, q = (j: 0 | 1 | 2) => 0.5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f ** 3); ut.push([q(0), q(1), q(2)]); }
  }
  return [...ut, n[sista]];
}

// ---------- Att klättra ----------
/** Något att klättra i. Den som är klibbig tar sig från grepp till grepp, men bara dit det lyser. */
export interface Stam {
  id: string;
  /** Där den som klättrar börjar, och där den kommer ner igen. */
  fot: P2;
  ned: P2;
  /** Hundens plats vid varje grepp, nerifrån och upp. Det första lyser alltid. */
  grepp: P3[];
  /** Åt vilket håll hunden är vänd när den klättrar, och radien på det den håller om. */
  vinkel: number;
  famn?: number;
  /** Där den andra står och skäller för att tända varje grepp. */
  under: P2[];
  /** En ihålig stam: greppen lyser bara en stund, när någon skäller inne i den. */
  inne?: [x: number, z: number, r: number];
  /** Här står den på alla fyra när den har hävt sig upp över kanten, vänd åt det här hållet. */
  upp?: { till: P3; vinkel: number };
  /** Alla grepp är vakna från början. */
  vaken?: boolean;
}
/** Var hunden är medan den håller om något: `h.x`, `h.y` och `h.z`, åt vilket håll den är vänd, radien på det den håller om och hur mycket det lutar från lodrätt. */
export interface Hall { x: number; y: number; z: number; vinkel: number; famn?: number; lut?: number }
export class StamLage {
  /** upp: hoppet till första greppet. haver: upp över kanten. glider: den tappade taget och far ner en bit. ner: på väg ner till marken. */
  fas: '' | 'upp' | 'sitter' | 'haver' | 'glider' | 'ner' = '';
  tid = 0;
  /** Greppet hunden sitter vid, och hur långt den har kommit mot nästa. */
  pa = 0;
  f = 0;
  /** Det högsta greppet den har suttit vid. Den som har glidit ner kan vägen och är snart där igen. */
  hogst = 0;
  /** Klättrar just nu, håller knappen nere, och sekunder kvar av ett tryck. */
  ror = false;
  vill = false;
  protected tryck = 0;
  /** Så många grepp lyser, räknat nerifrån. */
  tanda = 1;
  /** Sekunder kvar som greppen i den ihåliga stammen lyser. */
  lyser = 0;
  klar = false;
  fran: P3 = [0, 0, 0];
  till: P3 = [0, 0, 0];
  constructor(readonly s: Stam) {
    if (s.vaken) this.tanda = s.grepp.length;
  }
  get sist() {
    return this.s.grepp.length - 1;
  }
  /** Lyser grepp nummer n? */
  lyst(n: number) {
    return n === 0 || (this.s.inne ? this.lyser > 0 : n < this.tanda);
  }
  /** Går det att börja klättra här nu? */
  get ledig() {
    return !this.fas && !this.klar;
  }
  /** Så långt är det mellan två grepp. */
  avstand(n: number) {
    return langd(this.s.grepp[n], this.s.grepp[n + 1]);
  }
  /** Hundens plats så många grepp upp. */
  hall(u: number): Hall {
    const g = this.s.grepp, n = klam(Math.floor(u), 0, g.length - 2), [x, y, z] = mellan(g[n], g[n + 1], u - n);
    return { x, y, z, vinkel: this.s.vinkel, famn: this.s.famn };
  }
  get u() {
    return this.pa + mjukt(this.f) * 0.5 + this.f * 0.5;
  }
  hoppaUpp(h: HundLage, i: H, bygg: Byggare) {
    Object.assign(this, { fas: 'upp', tid: 0, pa: 0, f: 0, tryck: 0, fran: [h.x, h.y, h.z] });
    bygg.hand('skog:hoppar', h.x, h.y, h.z, i);
  }
  slapp([x, z]: P2, y = 0) {
    const { x: a, y: b, z: c } = this.hall(this.u);
    Object.assign(this, { fran: [a, b, c], till: [x, y, z], fas: 'ner', tid: 0, ror: false });
  }
  private get nertid() {
    return Math.max(0.5, langd(this.fran, this.till) / K.glid);
  }
  /** Ett steg för den som klättrar. Sant i steget när den står på egna tassar igen. */
  steg(h: HundLage, i: H, s: Styrning, bygg: Byggare): boolean {
    this.tid += DT;
    this.ror = false;
    // Med ett tryck i taget kommer den också upp, fast i små bitar.
    if (s.formaga > 0) this.tryck = K.tryck;
    this.tryck -= DT;
    this.vill = s.hallerFormaga || this.tryck > 0;
    const forst = this.hall(0);
    if (this.fas === 'upp' && this.tid >= K.hopp) (this.fas = 'sitter'), (this.tid = 0), this.fast(i, bygg);
    else if (this.fas === 'sitter') this.sitter(h, i, s, bygg);
    if (this.fas === 'upp') {
      const f = klam(this.tid / K.hopp), p = mellan(this.fran, [forst.x, forst.y, forst.z], mjukt(f));
      return this.lagg(h, { ...forst, x: p[0], y: p[1] + Math.sin(f * Math.PI) * 0.35, z: p[2] }, f);
    }
    if (this.fas === 'haver') {
      const { till, vinkel } = this.s.upp!, f = klam(this.tid / K.hav), q = this.hall(this.sist);
      // Först upp med framtassarna och bröstet, sedan över kanten med rumpan sist.
      const y = q.y + (till[1] - q.y) * mjukt(f / 0.62) + Math.sin(f * Math.PI) * 0.1, a = mjukt((f - 0.26) / 0.74);
      this.lagg(h, { ...q, x: q.x + (till[0] - q.x) * a, y, z: q.z + (till[2] - q.z) * a, vinkel: q.vinkel + Math.atan2(Math.sin(vinkel - q.vinkel), Math.cos(vinkel - q.vinkel)) * mjukt((f - 0.6) / 0.4) }, 1 - mjukt((f - 0.42) / 0.5));
      if (f < 1) return false;
      Object.assign(h, { x: till[0], y: till[1], z: till[2], klattrar: 0 });
      this.fas = '';
      return true;
    }
    if (this.fas === 'ner') {
      const f = klam(this.tid / this.nertid), [x, y, z] = mellan(this.fran, this.till, f * f * (2 - f)), q = this.hall(this.u);
      this.lagg(h, { ...q, x, y, z }, 1 - mjukt((this.tid * K.glid) / Math.max(2, langd(this.fran, this.till)) - 0.3));
      if (f < 1) return false;
      Object.assign(h, { x: this.till[0], y: this.till[1], z: this.till[2], klattrar: 0 });
      this.fas = '';
      bygg.hand('duns', h.x, h.y, h.z, i);
      return true;
    }
    return this.lagg(h, this.hall(this.u), 1);
  }
  protected fast(i: H, bygg: Byggare) {
    const { x, y, z } = this.hall(this.pa);
    bygg.hand('skog:fast', x, y, z, i, this.pa);
  }
  protected sitter(_h: HundLage, i: H, s: Styrning, bygg: Byggare) {
    if (this.vill && this.pa < this.sist && (this.f > 0 || this.lyst(this.pa + 1))) {
      this.ror = true;
      this.f += (DT * K.fart * (this.pa < this.hogst ? K.igen : 1)) / this.avstand(this.pa);
      if (this.f >= 1) {
        Object.assign(this, { f: 0, pa: this.pa + 1, hogst: Math.max(this.hogst, this.pa + 1), tid: 0 });
        bygg.framsteg();
        this.fast(i, bygg);
        if (this.pa === this.sist && this.s.upp) this.fas = 'haver';
      }
    }
    // Den som håller i sig hoppar inte av misstag. Vill den ner släpper den knappen först.
    if (s.hopp > 0 && !this.vill && this.fas === 'sitter') this.slapp(this.s.fot);
  }
  /** Magen mot barken och nosen uppåt. Benen sköter bilden, i `klatter.ts`. hur är 1 när den håller om stammen och 0 när den står på alla fyra. */
  private lagg(h: HundLage, q: Hall, hur: number) {
    Object.assign(h, { x: q.x, y: q.y, z: q.z, vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, fast: '', snurr: (q.lut ?? 0) * hur, klattrar: hur, famn: q.famn, lutar: undefined });
    vridTill(h, q.vinkel);
    return false;
  }
}

// ---------- Att gå ovanpå något smalt ----------
/** En väg ovanpå något runt och smalt. Den som går där följer med i böjarna, vinglar lite och kan inte halka av av misstag. */
export interface Gang {
  id: string;
  /** Ovansidan, från början till slutet. */
  linje: readonly P3[];
  /** Så långt åt sidan från mitten går det att vingla. */
  halv: number;
  /** Den som trycker spaken rakt åt sidan en stund kliver av. ner: där den landar i så fall, i stället för rakt ner. */
  ramlar?: boolean;
  ner?: (x: number, y: number, z: number, sida: number) => P3 | null;
  /** Går det inte att gå av i början, eller i slutet, är det stopp där. */
  stopp?: [borjan: boolean, slut: boolean];
  /** Där den som hoppar ner i slutet landar, mjukt. */
  av?: P3;
}
export interface Gaende { s: number; ut: number; v: number; luft: number; vy: number; vingel: number; /** Så långt under ovansidan den är när den just har klivit upp. */ kliver: number; /** Språnget ner: varifrån, vart och hur länge. */ sprang: { fran: P3; till: P3; tid: number } | null }
export class GangLage {
  readonly pa: [Gaende | null, Gaende | null] = [null, null];
  readonly langd: number;
  /** Finns vägen just nu? */
  oppen = true;
  /** Så långt fram går det att komma just nu, och går det att hoppa ner i slutet? */
  tak = Infinity;
  avOppen = true;
  /** Ytans höjd just nu, utöver linjen, för det som gungar. */
  hojd: (s: number) => number = () => 0;
  /** Någon landade efter ett hopp. */
  landade: ((i: H, s: number) => void) | null = null;
  private readonly p: P3[];
  private readonly mitt: number[] = [0];
  private readonly lada: [number, number, number, number];
  private t = 0;
  constructor(readonly g: Gang) {
    this.p = mjuklinje(g.linje);
    this.p.forEach((q, n) => n && this.mitt.push(this.mitt[n - 1] + langd(q, this.p[n - 1])));
    this.langd = this.mitt.at(-1)!;
    const xs = this.p.map((q) => q[0]), zs = this.p.map((q) => q[2]);
    this.lada = [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1];
  }
  /** Platsen s meter från början: ovansidan, åt vilket håll den går, sett uppifrån, och hur brant det är. */
  punkt(s: number): { x: number; y: number; z: number; hall: number; lut: number } {
    const { p, mitt } = this, q = klam(s, 0, this.langd);
    let a = 0, b = p.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (mitt[m] <= q) a = m; else b = m; }
    const f = (q - mitt[a]) / (mitt[b] - mitt[a] || 1), [x, y, z] = mellan(p[a], p[b], f), u = p[Math.max(0, a - 2)], w = p[Math.min(p.length - 1, b + 2)], l = Math.hypot(w[0] - u[0], w[2] - u[2]);
    return { x, y: y + this.hojd(q), z, hall: Math.atan2(w[0] - u[0], w[2] - u[2]), lut: Math.atan2(w[1] - u[1], l) };
  }
  /** Så långt fram ligger en punkt, och hur långt bredvid. */
  vid(x: number, z: number): [fram: number, bredvid: number] {
    let bast = 0, minst = Infinity;
    for (let n = 0; n < this.p.length - 1; n++) {
      const [ax, , az] = this.p[n], [bx, , bz] = this.p[n + 1], dx = bx - ax, dz = bz - az, f = klam(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(ax + dx * f - x, az + dz * f - z);
      if (d < minst) (minst = d), (bast = this.mitt[n] + (this.mitt[n + 1] - this.mitt[n]) * f);
    }
    return [bast, minst];
  }
  stall(i: H, s: number, ut = 0) {
    this.pa[i] = { s, ut, v: 0, luft: 0, vy: 0, vingel: 0, kliver: 0, sprang: null };
  }
  /** Kliver hunden upp här? Den som går dit från marken eller landar där uppifrån är med. */
  kliver(h: HundLage, i: H) {
    const [x0, x1, z0, z1] = this.lada;
    if (!this.oppen || this.pa[i] || h.bubbla > 0 || h.vy > 0.1 || h.x < x0 || h.x > x1 || h.z < z0 || h.z > z1) return false;
    const [s, d] = this.vid(h.x, h.z);
    if (s < 0.12 || s > this.langd - 0.12 || s > this.tak || d > this.g.halv + 0.25) return false;
    const q = this.punkt(s);
    if (h.y > q.y + 0.1 || h.y < q.y - 0.5) return false;
    this.stall(i, s, klam((h.x - q.x) * Math.cos(q.hall) - (h.z - q.z) * Math.sin(q.hall), -this.g.halv, this.g.halv));
    Object.assign(this.pa[i]!, { v: h.vx * Math.sin(q.hall) + h.vz * Math.cos(q.hall), kliver: h.y - q.y });
    return true;
  }
  /** Ner med ett skutt, till en plats på marken. */
  hoppaNer(h: HundLage, i: H, till: P3, bygg: Byggare) {
    this.pa[i]!.sprang = { fran: [h.x, h.y, h.z], till, tid: 0 };
    h.antalHopp++;
    bygg.hand('skog:hoppar', h.x, h.y, h.z, i);
  }
  /** Ett steg för den som går här. Falskt när den har klivit av och går som vanligt igen. */
  steg(h: HundLage, i: H, s: Styrning, bygg: Byggare, tyngd: number, hopp: number): boolean {
    const a = this.pa[i];
    if (!a) return false;
    this.t += DT;
    if (a.sprang) return this.sprang(h, i, a.sprang, bygg);
    if (!this.oppen) return this.av(h, i);
    a.kliver *= Math.max(0, 1 - DT * 12);
    const van = this.pa[i ? 0 : 1], q0 = this.punkt(a.s), fx = Math.sin(q0.hall), fz = Math.cos(q0.hall), langs = klam(s.x * fx + s.z * fz, -1, 1), tvars = klam(s.x * fz - s.z * fx, -1, 1);
    bygg.knapp(i, s);
    // ---------- Framåt och bakåt ----------
    a.v = klam(Math.abs(langs) < 0.12 ? 0 : langs * G.fart, a.v - G.acc * DT, a.v + G.acc * DT);
    a.s += a.v * DT;
    const slut = Math.min(this.langd, this.tak), { stopp, av } = this.g;
    if (a.s > this.tak) (a.s = this.tak), (a.v = 0);
    if (a.s >= slut && slut === this.langd) {
      if (av && this.avOppen && langs > 0.4 && a.luft <= 0) return this.hoppaNer(h, i, av, bygg), true;
      if (stopp?.[1] || (av && !this.avOppen)) (a.s = slut), (a.v = Math.min(0, a.v));
      else if (langs > 0.1) return this.av(h, i, a.v * fx, a.v * fz);
      else a.s = slut;
    } else if (a.s <= 0) {
      if (stopp?.[0]) (a.s = 0), (a.v = Math.max(0, a.v));
      else if (langs < -0.1) return this.av(h, i, a.v * fx, a.v * fz);
      else a.s = 0;
    }
    // ---------- Åt sidan: den vinglar till, och håller den i sig kliver den av ----------
    const nara = van && !van.sprang && Math.abs(van.s - a.s) < 1.1 ? (i ? 1 : -1) * this.g.halv * 0.9 : 0;
    a.ut += (klam(tvars * this.g.halv + nara, -this.g.halv, this.g.halv) - a.ut) * Math.min(1, DT * 6);
    a.vingel = a.luft <= 0 && Math.abs(tvars) > 0.72 && Math.abs(langs) < 0.6 ? a.vingel + DT : Math.max(0, a.vingel - DT * 2.5);
    const sida = Math.sign(tvars) || 1;
    // Längst ut, där den ligger nästan på marken, kliver man bara av åt sidan.
    if (a.vingel > (this.g.ramlar && q0.y < 0.45 && Math.min(a.s, this.langd - a.s) < 1 ? 0.15 : G.ramlar)) {
      const ner = this.g.ner?.(h.x, h.y, h.z, sida);
      if (ner) return this.hoppaNer(h, i, ner, bygg), true;
      if (this.g.ramlar) return this.av(h, i, fz * sida * 3.2, -fx * sida * 3.2, 3), h.antalHopp++, true;
      a.vingel = G.ramlar;
    }
    // ---------- Upp i luften ----------
    if (s.hopp > 0 && a.luft <= 0) (a.vy = Math.sqrt(2 * tyngd * hopp * G.hopp)), h.antalHopp++;
    if (a.vy || a.luft > 0) {
      a.luft += a.vy * DT - (tyngd * DT * DT) / 2;
      a.vy -= tyngd * DT;
      if (a.luft <= 0) (a.luft = a.vy = 0), this.landade?.(i, a.s);
    }
    this.lagg(h, a);
    return true;
  }
  /** Lägger hunden på vägen, även när vägen har flyttat sig. */
  lagg(h: HundLage, a: Gaende) {
    const q = this.punkt(a.s), fx = Math.sin(q.hall), fz = Math.cos(q.hall);
    // Den lutar sig med backen och kränger lite när den vinglar.
    const krang = (-a.ut / this.g.halv) * 0.07 + (Math.sin(this.t * 13) * 0.2 * a.vingel) / G.ramlar;
    Object.assign(h, { x: q.x + fz * a.ut, y: q.y + a.luft + a.kliver - Math.abs(a.ut) * 0.12, z: q.z - fx * a.ut, vx: fx * a.v, vz: fz * a.v, vy: a.vy, paMarken: a.luft <= 0, knuffar: false, fast: '', snurr: 0, bubbla: 0, lutar: q.lut * fx + krang, over: a.luft });
    if (Math.abs(a.v) > 0.3) vridTill(h, a.v > 0 ? q.hall : q.hall + Math.PI, 0.22);
  }
  /** Tillbaka till det vanliga. */
  av(h: HundLage, i: H, vx = h.vx, vz = h.vz, vy = 0): false {
    this.pa[i] = null;
    Object.assign(h, { vx, vz, vy, paMarken: vy <= 0, lutar: undefined, over: undefined });
    return false;
  }
  private sprang(h: HundLage, i: H, q: NonNullable<Gaende['sprang']>, bygg: Byggare) {
    q.tid += DT;
    const fall = Math.max(0, q.fran[1] - q.till[1]), T = Math.max(0.42, Math.sqrt((2 * (fall + 0.8)) / G.fall)), f = klam(q.tid / T), [x, , z] = mellan(q.fran, q.till, f), y = q.fran[1] + 1.3 * f * (1 - f) * 2 - fall * f * f;
    Object.assign(h, { x, y, z, vx: (q.till[0] - q.fran[0]) / T, vz: (q.till[2] - q.fran[2]) / T, vy: (1.3 * 2 * (1 - 2 * f) - 2 * fall * f) / T, paMarken: false, lutar: undefined, over: undefined, knuffar: false, fast: '' });
    vridTill(h, Math.atan2(q.till[0] - q.fran[0], q.till[2] - q.fran[2]), 0.12);
    if (f < 1) return true;
    this.av(h, i, 0, 0);
    Object.assign(h, { x: q.till[0], y: q.till[1], z: q.till[2] });
    bygg.hand('duns', h.x, h.y, h.z, i);
    return true;
  }
}
/** Så hårt drar tyngden i den som hoppar så här högt, i m/s². Samma som när den hoppar på marken. */
export const tyngden = (hopphojd: number) => (8 * hopphojd) / (R.hopplangd / R.fart) ** 2;
