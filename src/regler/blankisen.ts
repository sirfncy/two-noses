import { INST } from '../installningar';
import type { Mal } from './bana';
import { klam, vand } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.blank, R = N.ruta;
type H = 0 | 1;

/**
 * Ett rum med blank is. Kartan är ritad uppifrån, med den bortre väggen överst och kanten där hundarna kommer in nederst. Varje tecken är en ruta.
 * `#` är en sten av is, `i` en istapp som ett skall får att falla, och `n` ett lågt valv som bara den lilla glider under. `ut` är öppningen i den bortre väggen, räknat från vänster.
 * `curling` är raden där en curlingsten glider fram och tillbaka, räknat från oss.
 */
export interface Isrum { id: string; z: number; karta: string[]; ut: number; curling?: number }
export interface Blankplan { y: number; rum: Isrum[] }

/** Åt vilket håll: fram, bakåt, höger och vänster. */
export const HALL = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
/** Var en hund är i rummet: en ruta, eller på snön framför eller bakom isen. */
export const FORE = -1, FRAMME = -2;
/** Något en hund kan göra härnäst. `kol` är var den ska ut på isen, `hall` åt vilket håll den ska glida. */
export interface Drag { hund: H; typ: 'in' | 'ater' | 'glid' | 'skall'; kol: number; hall: number }

/** Rummet som rutor. Här räknas det ut var en hund stannar, och vad som är kvar att göra. Reglerna, datorns hund, pilen i isen och testerna läser samma svar. */
export class Isbrada {
  readonly w: number;
  readonly h: number;
  readonly stenar: number[] = [];
  readonly tappar: number[] = [];
  readonly valv: number[] = [];
  private kvarar: Float32Array | null = null;
  constructor(readonly d: Isrum) {
    this.w = d.karta[0].length;
    this.h = d.karta.length;
    d.karta.forEach((rad, k) => [...rad].forEach((t, c) => { const n = (this.h - 1 - k) * this.w + c; if (t === '#') this.stenar.push(n); if (t === 'i') this.tappar.push(n); if (t === 'n') this.valv.push(n); }));
  }
  x(c: number) { return (c - (this.w - 1) / 2) * R; }
  z(r: number) { return this.d.z - (r + 0.5) * R; }
  get slut() { return this.d.z - this.h * R; }
  /** Tar det stopp här? `o` är rutorna som vännen är i, och `m` vilka istappar som har fallit. */
  stopp(i: H, r: number, c: number, o: readonly number[], m: number) {
    if (c < 0 || c >= this.w) return true;
    if (r < 0) return false;
    if (r >= this.h) return c !== this.d.ut;
    const n = r * this.w + c;
    return this.stenar.includes(n) || o.includes(n) || (i === 1 && this.valv.includes(n)) || this.tappar.some((t, k) => t === n && (m >> k) & 1);
  }
  /** Var hunden hamnar om den glider iväg härifrån. null om den inte kommer någonstans. */
  glid(i: H, r: number, c: number, hall: number, o: readonly number[], m: number): number | null {
    const [dr, dc] = HALL[hall];
    let a = r, b = c;
    while (!this.stopp(i, a + dr, b + dc, o, m)) {
      (a += dr), (b += dc);
      if (a < 0) return FORE;
      if (a >= this.h) return FRAMME;
    }
    return a === r && b === c ? null : a * this.w + b;
  }
  /** Når ett skall från platsen istappen? */
  nar(p: number, tapp: number) {
    const [r, c] = [Math.floor(tapp / this.w), tapp % this.w], [a, b] = p === FRAMME ? [this.h + 0.4, this.d.ut] : [Math.floor(p / this.w), p % this.w];
    return p !== FORE && Math.hypot(a - r, b - c) * R < INST.forma.radie - 0.3;
  }
  private nyckel(e: number, k: number, m: number) { return ((e + 2) * (this.w * this.h + 2) + k + 2) * (1 << this.tappar.length) + m; }
  /** Allt som går att göra, och hur det blir då. */
  *dragen(e: number, k: number, m: number): Generator<[Drag, number, number, number]> {
    const lage = [e, k];
    for (const hund of [0, 1] as const) {
      const p = lage[hund], o = [lage[1 - hund]];
      const till = (q: number | null, drag: Omit<Drag, 'hund'>): [Drag, number, number, number][] => (q === null ? [] : [[{ hund, ...drag }, hund ? e : q, hund ? q : k, m]]);
      if (p === FORE) for (let c = 0; c < this.w; c++) yield* till(this.glid(hund, -1, c, 0, o, m), { typ: 'in', kol: c, hall: 0 });
      else if (p === FRAMME) yield* till(this.glid(hund, this.h, this.d.ut, 1, o, m), { typ: 'ater', kol: this.d.ut, hall: 1 });
      else for (let hall = 0; hall < 4; hall++) yield* till(this.glid(hund, Math.floor(p / this.w), p % this.w, hall, o, m), { typ: 'glid', kol: 0, hall });
    }
    const ny = this.tappar.reduce((s, t, n) => (!((m >> n) & 1) && t !== e && t !== k && this.nar(e, t) ? s | (1 << n) : s), m);
    if (ny !== m) yield [{ hund: 0, typ: 'skall', kol: 0, hall: 0 }, e, k, ny];
  }
  /** Hur många drag som är kvar tills båda är över. Räknas ut baklänges för alla lägen en enda gång. */
  kvar(e: number, k: number, m: number) {
    if (!this.kvarar) {
      const n = this.w * this.h, antal = (n + 2) * (n + 2) * (1 << this.tappar.length), bak: number[][] = Array.from({ length: antal }, () => []), ko: number[] = [];
      this.kvarar = new Float32Array(antal).fill(Infinity);
      const fri = (p: number, s: number) => p < 0 || !(this.stenar.includes(p) || this.tappar.some((t, j) => t === p && (s >> j) & 1));
      for (let a = -2; a < n; a++) for (let b = -2; b < n; b++) for (let s = 0; s < 1 << this.tappar.length; s++) {
        if ((a === b && a >= 0) || !fri(a, s) || !fri(b, s) || this.valv.includes(b)) continue;
        const har = this.nyckel(a, b, s);
        if (a === FRAMME && b === FRAMME) (this.kvarar[har] = 0), ko.push(har);
        for (const [, x, y, t] of this.dragen(a, b, s)) bak[this.nyckel(x, y, t)].push(har);
      }
      for (let i = 0; i < ko.length; i++) for (const q of bak[ko[i]]) if (this.kvarar[q] === Infinity) (this.kvarar[q] = this.kvarar[ko[i]] + 1), ko.push(q);
    }
    return this.kvarar[this.nyckel(e, k, m)];
  }
  /** Det bästa som just den här hunden kan göra. null när det är vännens tur. */
  basta(e: number, k: number, m: number, hund?: H): Drag | null {
    const nu = this.kvar(e, k, m);
    for (const [drag, a, b, s] of this.dragen(e, k, m)) if ((hund === undefined || drag.hund === hund) && this.kvar(a, b, s) < nu) return drag;
    return null;
  }
}
const bradorna = new Map<Isrum, Isbrada>();
export const bradan = (d: Isrum) => bradorna.get(d) ?? bradorna.set(d, new Isbrada(d)).get(d)!;

/** En hund på isen: rutan den är i, åt vilket håll den glider (-1 är still), hur långt mot nästa ruta (0–1, mindre än 0 på väg in i den första), farten, och hur långt bredvid rutan den är. */
export interface Paisen { rum: number; r: number; c: number; hall: number; s: number; fart: number; vila: number; fran: [number, number] | null; hem: boolean; ox: number; oz: number; fri: number; lyft: number }
/** Istappen: 0 när den hänger och 1 när den står i isen. `skakar` klingar av efter ett skall. */
export interface Tapplage { x: number; z: number; ner: number; faller: boolean; skakar: number }
export interface Rumlage { d: Isrum; b: Isbrada; klar: boolean; tappar: Tapplage[]; curling: { x: number; z: number; mot: 1 | -1; vrid: number } | null; missar: number; vilse: number; basta: number; hjalpt: number }

/** Den blanka isen i tunneln. Den som ger sig ut glider tills det tar stopp mot något: en sten, en istapp eller vännen. */
export class Blankis {
  readonly rum: Rumlage[];
  readonly pa: [Paisen | null, Paisen | null] = [null, null];
  tid = 0;
  /** Så länge har datorns hund tänkt på samma drag. */
  private tankt = [0, 0];
  private kroppar: Kroppen[][];

  constructor(private v: Varld, private bygg: Byggare, readonly plan: Blankplan) {
    this.rum = plan.rum.map((d) => {
      const b = bradan(d), klar = bygg.lost(d.id);
      return { d, b, klar, tappar: b.tappar.map((t) => ({ x: b.x(t % b.w), z: b.z(Math.floor(t / b.w)), ner: klar ? 1 : 0, faller: klar, skakar: 0 })), curling: d.curling === undefined ? null : { x: b.x(b.w - 1), z: b.z(d.curling), mot: -1, vrid: 0 }, missar: 0, vilse: 0, basta: Infinity, hjalpt: 0 };
    });
    this.kroppar = this.rum.map(({ b, klar }) => {
      const sten = (n: number, r: number, pa: boolean) => bygg.rund(b.x(n % b.w), plan.y + 1.6, b.z(Math.floor(n / b.w)), r, 1.6, pa);
      b.stenar.forEach((n) => sten(n, 1, true));
      // Under valvet får bara den lilla plats: fyra ben i hörnen, och taket en meter upp.
      b.valv.forEach((n) => {
        const x = b.x(n % b.w), z = b.z(Math.floor(n / b.w)), ut = R / 2 - 0.24;
        for (const s of [-1, 1]) for (const q of [-1, 1]) bygg.rund(x + s * ut, plan.y + 1.1, z + q * ut, 0.24, 1.1, true);
        bygg.block({ typ: 'osynlig', x, z, topp: plan.y + 1.55, b: 1.5, d: 1.5, h: 0.5 });
      });
      return b.tappar.map((n) => sten(n, 0.6, klar));
    });
  }
  /** Är hunden ute på isen? */
  ute(i: number) { return !!this.pa[i]; }
  /** Rummet som hunden ska igenom härnäst, och var den är i det. */
  nasta() { return this.rum.findIndex((q) => !q.klar); }
  private lage(q: Rumlage, i: H): number {
    const p = this.pa[i], h = this.v.hundar[i];
    if (p && this.rum[p.rum] === q) return p.r * q.b.w + p.c;
    return h.z < q.b.slut + 0.3 ? FRAMME : FORE;
  }
  private mask(q: Rumlage) { return q.tappar.reduce((s, t, n) => (t.faller ? s | (1 << n) : s), 0); }
  /** Rutorna som en hund är i. Den som glider är också på väg in i nästa. */
  private rutor(i: H, rum: number): number[] {
    const p = this.pa[i];
    if (!p || p.rum !== rum) return [];
    const { w } = this.rum[rum].b, har = p.r * w + p.c;
    return p.hall < 0 || !p.s ? [har] : [har, (p.r + HALL[p.hall][0]) * w + p.c + HALL[p.hall][1]];
  }
  private stopp(i: H, p: Paisen, hall: number) {
    const q = this.rum[p.rum];
    return q.b.stopp(i, p.r + HALL[hall][0], p.c + HALL[hall][1], this.rutor(i ? 0 : 1, p.rum), this.mask(q));
  }

  // ---------- Hundarna ----------
  private kliver(h: HundLage, i: H): Paisen | null {
    const rum = this.rum.findIndex((q) => !q.klar && h.z < q.d.z - 0.1 && h.z > q.b.slut + 0.1 && Math.abs(h.x) < (q.b.w * R) / 2);
    if (rum < 0 || !h.paMarken || h.ombord || h.bubbla || Math.abs(h.y - this.plan.y) > 0.4) return null;
    const { b } = this.rum[rum], r = klam(Math.floor((this.rum[rum].d.z - h.z) / R), 0, b.h - 1), bak = h.z < b.slut + R * 0.6 && h.vz > -1, c = bak ? b.d.ut : klam(Math.round(h.x / R + (b.w - 1) / 2), 0, b.w - 1);
    const p: Paisen = { rum, r, c, hall: bak ? 1 : 0, s: ((h.z - b.z(r)) * (bak ? 1 : -1)) / R, fart: N.fart[0], vila: 0, fran: null, hem: false, ox: h.x - b.x(c), oz: 0, fri: 0, lyft: 0 };
    // Är rutan upptagen får den vänta på snön.
    if (b.stopp(i, r, c, this.rutor(i ? 0 : 1, rum), this.mask(this.rum[rum]))) return (h.z = bak ? b.slut - 0.1 : this.rum[rum].d.z + 0.1), (h.vz = 0), null;
    this.bygg.hand('fjall:halkar', h.x, h.y, h.z, i);
    return p;
  }
  styr(h: HundLage, i: H, s: Styrning): boolean {
    const p = (this.pa[i] ??= this.kliver(h, i));
    if (!p) return false;
    const q = this.rum[p.rum], { b } = q, slapp = () => { this.pa[i] = null; if (h.ombord === N.namn) h.ombord = ''; return false; };
    if (h.bubbla || q.klar) return slapp();
    h.ombord = N.namn;
    p.fri = Math.max(0, p.fri - DT);
    p.vila = Math.max(0, p.vila - DT);
    if (p.hall < 0 && !p.vila && !p.lyft) {
      const x = Math.abs(s.x), z = Math.abs(s.z), hall: number = Math.max(x, z) < 0.5 ? -1 : x > z ? (s.x > 0 ? 2 : 3) : s.z < 0 ? 0 : 1;
      if (hall >= 0) {
        if (this.stopp(i, p, hall)) vand(h, Math.atan2(HALL[hall][1], -HALL[hall][0]), 9);
        else {
          Object.assign(p, { hall, s: 0, fart: N.fart[0], fran: [p.r, p.c], hem: false });
          this.bygg.hand('fjall:halkar', h.x, h.y, h.z, i);
        }
      }
    }
    if (p.hall >= 0) {
      p.fart = Math.min(N.fart[1], p.fart + N.drag * DT);
      const fore = p.s, ny = p.s + (p.fart * DT) / R;
      if (fore <= 0 && ny > 0 && this.stopp(i, p, p.hall)) (p.s = 0), this.stannar(h, i, p);
      else for (p.s = ny; p.s >= 1;) {
        (p.r += HALL[p.hall][0]), (p.c += HALL[p.hall][1]), (p.s -= 1);
        const hemma = p.hem && p.fran && p.r === p.fran[0] && p.c === p.fran[1];
        if (hemma || (p.r >= 0 && p.r < b.h && this.stopp(i, p, p.hall))) { this.stannar(h, i, p); break; }
      }
    }
    const [dr, dc] = p.hall < 0 ? [0, 0] : HALL[p.hall], tona = 3 * DT;
    (p.ox -= klam(p.ox, -tona, tona)), (p.oz -= klam(p.oz, -tona, tona));
    const x = b.x(p.c) + dc * p.s * R + p.ox, z = b.z(p.r) - dr * p.s * R + p.oz, v = p.hall < 0 ? 0 : p.fart;
    // Är den i curlingstenens spår skuttar den över stenen.
    const c = q.curling, over = c && this.iSparet(q, p) ? Math.max(0, 1 - ((c.x - x) / N.sten.skutt[0]) ** 2) : 0, lyft = p.lyft + klam(N.sten.skutt[1] * over - p.lyft, -14 * DT, 14 * DT);
    if (lyft > 0 && !p.lyft) this.bygg.hand('fjall:stenskutt', x, this.plan.y, z, i);
    Object.assign(h, { x, y: this.plan.y + lyft, z, vx: dc * v, vy: (lyft - p.lyft) / DT, vz: -dr * v, paMarken: !lyft, fast: '', snurr: 0 });
    p.lyft = lyft;
    if (v && !p.hem) vand(h, Math.atan2(h.vx, h.vz), 10);
    this.bygg.knapp(i, s);
    // Av isen, ut på snön.
    if (z > q.d.z + 0.2 || z < b.slut - 0.2) {
      this.bygg.hand('fjall:avisen', h.x, h.y, h.z, i);
      return slapp(), true;
    }
    return true;
  }
  private stannar(h: HundLage, i: H, p: Paisen) {
    const [dr, dc] = HALL[p.hall], q = this.rum[p.rum], n = (p.r + dr) * q.b.w + p.c + dc, o = i ? 0 : 1, mot = !p.hem && this.rutor(o, p.rum).includes(n);
    this.bygg.hand(mot ? 'fjall:motvannen' : 'fjall:tarstopp', h.x, h.y, h.z, i);
    Object.assign(p, { hall: -1, s: 0, fart: 0, vila: N.vila, hem: false, ox: p.ox + dc * p.s * R, oz: p.oz - dr * p.s * R });
  }
  skall(h: HundLage, i: H = 0) {
    this.rum.forEach((q, k) => q.klar || q.tappar.forEach((t, n) => {
      if (t.faller || Math.hypot(t.x - h.x, t.z - h.z) > INST.forma.radie) return;
      t.skakar = 1;
      // Aldrig ner på en hund.
      if ([...this.rutor(0, k), ...this.rutor(1, k)].includes(q.b.tappar[n])) return this.bygg.hand('fjall:tappskakar', t.x, this.plan.y + 3, t.z, i, n);
      t.faller = true;
      this.bygg.hand('fjall:tappenfaller', t.x, this.plan.y + 3, t.z, i, n);
      this.bygg.framsteg();
    }));
  }

  // ---------- Isen ----------
  /** Står hunden i curlingstenens spår, eller glider längs med det? Då ligger stenen alltid i vägen, och därför skuttar den över i stället för att bli knuffad. */
  private iSparet(q: Rumlage, p: Paisen) { return p.r === q.d.curling && (p.hall < 0 || p.hall > 1); }
  /** Stenens fart. Den blir lugnare för varje miss, men aldrig så långsam att den spärrar vägen. */
  private stenfart(q: Rumlage) { return N.sten.fart / (1 + 0.22 * Math.min(5, q.missar)); }
  /** Curlingstenen glider fram och tillbaka. Den som korsar spåret i fel ögonblick får en knuff tillbaka dit den kom ifrån, och för varje gång blir stenen lugnare. Väntar någon i spåret skyndar den sig förbi under hunden. */
  private glider(q: Rumlage, k: number) {
    const c = q.curling;
    if (!c) return;
    const ut = q.b.x(q.b.w - 1), under = this.pa.some((p) => p && p.rum === k && p.hall < 0 && this.iSparet(q, p)), v = (q.klar ? 0 : under ? N.sten.fart * 1.3 : this.stenfart(q)) * DT;
    c.x += c.mot * v;
    c.vrid += c.mot * v * 0.5;
    if (Math.abs(c.x) > ut) (c.x = klam(c.x, -ut, ut)), (c.mot = c.x > 0 ? -1 : 1), this.v.hundar.some((h) => Math.abs(h.z - c.z) < 20) && this.bygg.hand('fjall:stensnur', c.x, this.plan.y, c.z);
    ([0, 1] as const).forEach((i) => {
      const p = this.pa[i], h = this.v.hundar[i], nara = N.sten.r + 0.45 - Math.min(0.5, q.missar * 0.08);
      if (!p || p.rum !== k || p.fri || this.iSparet(q, p) || Math.abs(h.z - c.z) > nara || Math.abs(h.x - c.x) > nara) return;
      if (Math.sign(h.x - c.x) === c.mot) c.mot = c.mot > 0 ? -1 : 1;
      p.fri = 0.7;
      if (p.hem) return this.bygg.hand('fjall:stenstuds', c.x, this.plan.y + 0.5, c.z, i);
      q.missar++;
      this.bygg.hand('fjall:stenknuff', h.x, h.y + 0.5, h.z, i);
      // Tillbaka samma väg.
      const [dr, dc] = HALL[p.hall];
      if (p.s > 0) (p.r += dr), (p.c += dc);
      Object.assign(p, { s: p.s > 0 ? 1 - p.s : -p.s, hall: p.hall ^ 1, fart: N.fart[0], hem: true });
    });
  }
  steg() {
    this.tid += DT;
    const k = this.nasta();
    this.rum.forEach((q, n) => {
      q.tappar.forEach((t, m) => {
        t.skakar = Math.max(0, t.skakar - DT * 1.6);
        if (!t.faller || t.ner >= 1) return;
        if ((t.ner = Math.min(1, t.ner + DT / N.faller)) < 1) return;
        this.kroppar[n][m].form.setEnabled(true);
        this.bygg.hand('fjall:tappenstar', t.x, this.plan.y, t.z, undefined, m);
      });
      this.glider(q, n);
    });
    if (k < 0) return;
    const q = this.rum[k], { hundar } = this.v, [e, s] = [this.lage(q, 0), this.lage(q, 1)];
    if (hundar.every((h) => h.z > q.d.z + 9)) return;
    if (e === FRAMME && s === FRAMME && hundar.every((h) => h.paMarken && !h.bubbla)) {
      q.klar = true;
      this.bygg.hand('fjall:blankklar', 0, this.plan.y + 1, q.b.slut, undefined, k);
      return this.bygg.framsteg();
    }
    // Så länge hundarna inte kommer närmare växer en pil fram i isen, fortare för varje gång den har behövts.
    if (this.pa.some((p) => p && p.hall >= 0)) return;
    const kvar = q.b.kvar(e, s, this.mask(q));
    if (kvar < q.basta) {
      if (q.vilse > this.vantar(q)) q.hjalpt++;
      (q.basta = kvar), (q.vilse = 0);
    } else q.vilse += DT;
  }
  private vantar(q: Rumlage) { return Math.max(N.ledtrad[1], N.ledtrad[0] - q.hjalpt * 4 - q.missar * 2); }
  /** Pilen i isen: vems tur det är och vad den ska göra. null så länge hundarna klarar sig själva. */
  ledtrad(): { rum: number; drag: Drag; styrka: number } | null {
    const k = this.nasta(), q = this.rum[k];
    if (!q || q.vilse < this.vantar(q) || this.pa.some((p) => p && p.hall >= 0)) return null;
    const drag = q.b.basta(this.lage(q, 0), this.lage(q, 1), this.mask(q));
    return drag && { rum: k, drag, styrka: Math.min(1, q.vilse - this.vantar(q)) };
  }
  losta() { return this.rum.filter((q) => q.klar).map((q) => q.d.id); }
  runt(): [number, number, number][] { return this.rum.flatMap(({ b, klar }) => (klar ? [...b.stenar, ...b.tappar, ...b.valv].map((n): [number, number, number] => [b.x(n % b.w), b.z(Math.floor(n / b.w)), 1.1]) : [])); }
  glid(): [object, string[], number][] {
    return this.rum.flatMap((q) => [...q.tappar.map((t): [object, string[], number] => [t, ['ner', 'skakar'], 0.2]), ...(q.curling ? [[q.curling, ['x', 'vrid'], 0.3] as [object, string[], number]] : [])]);
  }

  // ---------- Datorns hund ----------
  /** Kommer hunden förbi curlingstenen om den ger sig iväg nu? */
  private fritt(q: Rumlage, i: H, drag: Drag): boolean {
    const c = q.curling;
    if (!c || drag.hall > 1 || drag.typ === 'skall') return true;
    const p = this.pa[i], h = this.v.hundar[i], x = p ? q.b.x(p.c) : q.b.x(drag.kol), mot = drag.hall ? 1 : -1, ut = q.b.x(q.b.w - 1), v = this.stenfart(q);
    if ((c.z - h.z) * mot < 0) return true;
    // Så lång tid tar det dit, och där är stenen då.
    let t = p ? 0 : 0.12, z = h.z, f: number = N.fart[0], sx = c.x, m: number = c.mot;
    for (; (c.z - z) * mot > -1.7; t += DT) {
      if (t > 0.12 || p) (f = Math.min(N.fart[1], f + N.drag * DT)), (z += mot * f * DT);
      sx += m * v * DT;
      if (Math.abs(sx) > ut) m = -Math.sign(sx);
      if (Math.abs(z - c.z) < 1.75 && Math.abs(sx - x) < 1.95) return false;
    }
    return true;
  }
  /** Vad hunden ska göra nu. null när det är vännens tur, eller när någon glider. */
  private gor(i: H): Drag | null {
    const q = this.rum[this.nasta()];
    if (!q || this.pa.some((p) => p && p.hall >= 0) || q.tappar.some((t) => t.faller && t.ner < 1)) return null;
    return q.b.basta(this.lage(q, 0), this.lage(q, 1), this.mask(q), i);
  }
  kompis(i: H, s: Styrning): Styrning | null {
    const p = this.pa[i], drag = this.gor(i);
    this.tankt[i] = drag ? this.tankt[i] + DT : 0;
    if (!p) return null;
    const lugn = { ...s, x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    if (!drag || this.tankt[i] < N.tanker[i] || p.vila || p.hall >= 0 || !this.fritt(this.rum[p.rum], i, drag)) return lugn;
    if (drag.typ === 'skall') return { ...lugn, formaga: 1 };
    const [dr, dc] = HALL[drag.hall];
    return { ...lugn, x: dc, z: -dr };
  }
  mal(i: H): Mal | null {
    const q = this.rum[this.nasta()], h = this.v.hundar[i];
    if (!q || this.pa[i]) return null;
    const { b, d } = q, framme = this.lage(q, i) === FRAMME, drag = this.gor(i), ut = b.x(d.ut);
    if (framme) {
      if (drag?.typ === 'skall') return { x: ut, z: b.slut - 1.6, gor: 'skall', nara: 0.4 };
      if (drag?.typ === 'ater') return Math.abs(h.x - ut) > 0.6 ? { x: ut, z: b.slut - 2.2, nara: 0.5 } : { x: ut, z: b.slut + 1, nara: 0.2 };
      // Undan för vännen, som kommer ut genom samma öppning.
      return { x: ut + (i ? 2.4 : -2.4), z: b.slut - 2.9, nara: 0.6 };
    }
    const x = drag ? b.x(drag.kol) : i ? 1.6 : -1.6, plats = { x, z: d.z + 1.1, nara: 0.7 };
    if (!drag) return { ...plats, z: d.z + 1.8, nara: 0.6 };
    return Math.abs(h.x - x) > 0.9 || this.tankt[i] < N.tanker[i] || !this.fritt(q, i, drag) ? plats : { x, z: d.z - 2, nara: 0.2 };
  }
}
