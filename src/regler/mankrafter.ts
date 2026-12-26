import { INST } from '../installningar';
import type { Mal } from './bana';
import type { Lyktdata, Rymd } from './rymd';
import { klam, latt, mjuk, skutt, snallt, vrid, type H, type P2, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kraft, Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Krafterna på månen. Tyngdstenen gör Kåda så tung att hans stamp på vippan skickar Echo högt upp, och stjärnstoftet gör en hund till en komet som far fram i luften.
 * Vid det första stjärnbarnet behövs den ena, vid det andra den andra, och vid fyren båda på en gång.
 */
const { rymd: { kraft: K }, steg: DT } = INST;
/** En vippa: mitten, hur hög marken är och var tyngdstenen ligger. Echos ände är till vänster och nere, Kådas till höger och uppe. */
export interface Vippdata { x: number; z: number; topp: number; sten: P2 }
export interface Kraftdata {
  /** Den vid det första stjärnbarnet och den vid fyren. */
  vippor: [Vippdata, Vippdata];
  /** Stjärnbarnet som sover högt uppe på en sten, och det som sover i ett skal av kristall som glider i sidled. */
  barn: { lykta: string; plats: P3 };
  skal: { lykta: string; plats: P3; sida: number };
  /** Högarna av stjärnstoft: Kådas vid kratern och Echos vid fyren. */
  stoft: [P2, P2];
  /** Härifrån far Kåda ut mot skalet, och där står Echo. */
  kant: { kada: number; echo: P2 };
  fyr: { id: string; stjarnor: P3[] };
}
type Flykt = { t: number; fran: P3 } & (
  | { typ: 'kast'; tid: number; hojd: number }
  | { typ: 'komet'; dit: P2; sida: number }
  | { typ: 'studs'; till: P3 }
  | { typ: 'stamp'; n: 0 | 1; slog: boolean }
  | { typ: 'fyr' }
  | { typ: 'rull' }
);

export class Mankrafter {
  /** Sekunder kvar som Kåda är tung, och vilken av stenarna han bär, eller -1. */
  tung = 0;
  buren = -1;
  /** Har han stampat med stenen? Då är det redan avgjort om det var en miss. */
  private stampat = false;
  /** Sekunder kvar som var och en är full av stjärnstoft. */
  readonly laddad: [number, number] = [0, 0];
  readonly flyg: [Flykt | null, Flykt | null] = [null, null];
  /** Tyngdstenarna: hur långt hem de har flugit. 1 är hemma. */
  readonly stenar: { hem: number }[];
  /** Vipporna: 0 är Echos ände nere, 1 är Kådas. */
  readonly lut: [number, number] = [0, 0];
  private nere: [number, number] = [0, 0];
  /** Skalet av kristall: sekunder kvar som det är öppet, och var det glider. */
  oppen = 0;
  private glid = 0;
  readonly tand: boolean[];
  /** Missar vid det första barnet, vid fyren och vid skalet. För varje blir det lite lättare. */
  readonly miss: [number, number, number] = [0, 0, 0];
  fyrklar: boolean;
  private kroppar: { sten: Kroppen; hoga: Kroppen[] }[];
  constructor(private r: Rymd, readonly d: Kraftdata) {
    this.fyrklar = r.bygg.lost(d.fyr.id);
    this.tand = d.fyr.stjarnor.map(() => this.fyrklar);
    this.stenar = d.vippor.map(() => ({ hem: 1 }));
    this.kroppar = d.vippor.map((q) => {
      const rund = (ut: number, h: number, br: number) => r.bygg.rund(q.x + ut, q.topp + h, q.z, br, h, true);
      rund(-K.lang / 2, 0.2, 0.42);
      rund(0, 0.36, 0.42);
      return { sten: r.bygg.rund(q.sten[0], q.topp + K.sten * 1.8, q.sten[1], K.sten, K.sten * 1.8, true), hoga: [rund(K.lang / 2, 0.5, 0.42), rund(K.lang, K.hog, 0.45)] };
    });
  }
  /** Skalet som glider, vipporna och tyngdstenarna på väg hem. */
  glider(): [object, string[]][] {
    return [[this, ['glid']], [this.lut, ['0', '1']], ...this.stenar.filter((q) => q.hem > 0).map((q): [object, string[]] => [q, ['hem']])];
  }
  losta() {
    return this.fyrklar ? [this.d.fyr.id] : [];
  }
  /** Har vippan gjort sitt? */
  klar(n: number) {
    return n ? this.fyrklar : this.r.vakna.has(this.d.barn.lykta);
  }
  snall(n: 0 | 1 | 2) {
    return latt(this.miss[n]);
  }
  /** Var stjärnbarnet i en lykta är: där det sover, eller på sin pall när det har vaknat. */
  plats(l: Lyktdata): P3 {
    const { barn, skal } = this.d;
    return this.r.vakna.has(l.id) ? [l.x, l.y, l.z] : l.id === barn.lykta ? barn.plats : l.id === skal.lykta ? this.skalet() : [l.x, l.y, l.z];
  }
  /** Var skalet är, nu eller om en stund. Öppet står det still. */
  skalet(om = 0): P3 {
    const { plats: [x, y, z], sida } = this.d.skal;
    return [x + Math.sin((this.glid + (this.oppen > 0 ? 0 : om)) * K.skal.takt) * sida, y, z];
  }
  /** Hör barnet skallet? Inte genom ett helt skal. */
  hor(l: Lyktdata) {
    return l.id !== this.d.skal.lykta || this.oppen > 0;
  }
  /** Når skallet dit från hunden? Till det som sover högt uppe bara från toppen av flykten. */
  sikt(l: Lyktdata, h: HundLage) {
    const [x, y, z] = this.plats(l), hogt = l.id === this.d.barn.lykta, q = this.flyg[this.r.echo], uppe = q?.typ === 'kast' && q.hojd > 2;
    return Math.abs(y - h.y) < (hogt ? (uppe ? snallt(K.sikte, this.snall(0)) : K.sikte[0]) : 3) && Math.hypot(x - h.x, z - h.z) < 14;
  }

  // ---------- Platserna ----------
  /** Echos ände av vippan, och platsen där Kåda tar sats. */
  echoande(n: number): P2 {
    const q = this.d.vippor[n];
    return [q.x - K.lang, q.z];
  }
  sats(n: number): P2 {
    const q = this.d.vippor[n];
    return [q.x + K.lang + 1.25, q.z];
  }
  /** Hur högt över marken en ände är: -1 är Echos, 1 är Kådas. */
  hojd(n: number, ande: number) {
    const mitt = (K.hog + K.lag) / 2;
    return mitt + (ande * (1 - 2 * this.lut[n]) * (K.hog - K.lag)) / 2;
  }
  /** Står Echo på sin ände? */
  pa(n: number) {
    const h = this.r.v.hundar[this.r.echo], [x, z] = this.echoande(n);
    return h.paMarken && !h.ombord && !h.bubbla && !this.flyg[this.r.echo] && Math.hypot(h.x - x, h.z - z) < K.pa && Math.abs(h.y - this.d.vippor[n].topp) < 0.6;
  }
  /** Tillräckligt mycket stjärnstoft kvar för att hinna? */
  full(i: H, kvar = 0) {
    return this.laddad[i] > kvar;
  }
  kraft(i: H): Kraft | null {
    return i === this.r.kada && this.tung > 0 ? K.tung.kraft : this.laddad[i] > 0 ? K.stoft.kraft : null;
  }
  /** Stoftet som hunden kan rulla sig i här, eller -1. */
  private hog(h: HundLage, i: H) {
    const k = i === this.r.kada ? 0 : 1, [x, z] = this.d.stoft[k], behovs = k ? !this.fyrklar : !this.r.vakna.has(this.d.skal.lykta);
    return behovs && this.laddad[i] < K.stoft.tid[0] * 0.6 && h.y < 0.6 && Math.hypot(h.x - x, h.z - z) < K.stoft.nar ? k : -1;
  }
  handling(h: HundLage, i: H): string | null {
    if (this.flyg[i] || !h.paMarken) return null;
    if (i === this.r.kada)
      for (const [n, q] of this.d.vippor.entries()) {
        const upp = h.y - q.topp;
        // Stenen går att ta även för den som har hoppat upp på den, annars står han där och trycker förgäves.
        if (this.klar(n) || upp < -0.8 || upp > K.sten * 1.8 + 0.4) continue;
        if (this.tung <= 0 && this.stenar[n].hem >= 1 && Math.hypot(h.x - q.sten[0], h.z - q.sten[1]) < K.sten + 1.3) return `tyngd${n}`;
        const [x, z] = this.sats(n);
        if (upp < 0.8 && this.lut[n] < 0.05 && Math.hypot(h.x - x, h.z - z) < 1) return `stampa${n}`;
      }
    if (this.hog(h, i) >= 0) return 'stoft';
    // Har Echo farit i väg med sitt stoft två gånger räcker det till vippan i stället, hur hon än trycker.
    return this.laddad[i] > 0 && !this.pa(1) && (i === this.r.kada || this.miss[1] < 2) ? 'komet' : null;
  }
  gor(h: HundLage, i: H, id: string) {
    const { bygg } = this.r, fran: P3 = [h.x, h.y, h.z], n = id.endsWith('1') ? 1 : 0;
    if (id.startsWith('tyngd')) {
      (this.tung = snallt(K.tung.tid, this.snall(n))), (this.buren = n), (this.stampat = false);
      this.stenar[n].hem = 0;
      h.antalGrav++;
      bygg.hand('rymd:tyngd', h.x, h.y + 1, h.z, i);
    } else if (id.startsWith('stampa')) {
      this.flyg[i] = { typ: 'stamp', t: 0, fran, n, slog: false };
      bygg.hand('rymd:skuttar', h.x, h.y, h.z, i);
    } else if (id === 'stoft') {
      this.laddad[i] = snallt(K.stoft.tid, this.snall(i === this.r.kada ? 2 : 1));
      this.flyg[i] = { typ: 'rull', t: 0, fran };
      h.antalRull++;
      bygg.hand('rymd:laddas', h.x, h.y + 0.6, h.z, i);
    } else if (id === 'komet') {
      // Mot skalet bär det alltid rakt ut över kratern. Annars dit nosen pekar.
      const ut = i === this.r.kada && h.z < this.d.kant.kada + 6 && h.z > this.d.skal.plats[2];
      this.flyg[i] = { typ: 'komet', t: 0, fran, dit: ut ? [0, -1] : [Math.sin(h.vinkel), Math.cos(h.vinkel)], sida: 0 };
      this.laddad[i] = Math.max(this.laddad[i], K.komet.tid);
      bygg.lyft(i);
      bygg.hand('rymd:komet', h.x, h.y + 0.6, h.z, i);
    } else return false;
    return true;
  }

  // ---------- I luften ----------
  styr(h: HundLage, i: H, s: Styrning): boolean {
    const q = this.flyg[i], { bygg } = this.r;
    if (!q) return false;
    q.t += DT;
    if (q.typ === 'rull') {
      // Rullar runt på stället tills hela pälsen glittrar.
      Object.assign(h, { vx: 0, vz: 0, vy: 0 });
      if (q.t >= K.stoft.rullar) this.flyg[i] = null;
      return true;
    }
    const forr: P3 = [h.x, h.y, h.z];
    let mot = Math.PI;
    if (q.typ === 'kast') {
      // Rakt upp med nosen mot barnet, och på toppen hänger den kvar en stund.
      const f = q.t / q.tid, [, y, z] = q.fran, [bx, , bz] = this.d.barn.plats;
      if (z > bz && y > 2) mot = Math.atan2(bx - h.x, bz - z);
      Object.assign(h, { x: q.fran[0], z, y: y + q.hojd * (1 - Math.abs(2 * f - 1) ** 2.4) });
      bygg.knapp(i, s);
      if (f >= 1) this.landa(h, i, y);
    } else if (q.typ === 'stamp') mot = this.stampar(h, i, q);
    else if (q.typ === 'studs') {
      const f = Math.min(1, q.t / K.studs.tid);
      [h.x, h.y, h.z] = skutt(q.fran, q.till, f, K.studs.hojd);
      h.snurr = -mjuk(f) * Math.PI * 2;
      if (f >= 1) this.landa(h, i, q.till[1]);
    } else if (q.typ === 'komet') {
      const f = q.t / K.komet.tid, [dx, dz] = q.dit, sida = klam(-s.x * dz + s.z * dx, -1, 1) * K.komet.sida;
      q.sida += (sida - q.sida) * Math.min(1, DT * 8);
      const y = q.fran[1] + Math.sin(Math.min(1, f) * Math.PI * 0.8) * K.komet.hojd, m = bygg.glid(i, (dx * K.komet.fart - dz * q.sida) * DT, y - h.y, (dz * K.komet.fart + dx * q.sida) * DT);
      // Började han längre ut än så glider han in mjukt.
      const kant = Math.max(13, Math.abs(h.x) - 3 * DT);
      (h.x = klam(h.x + m.x, -kant, kant)), (h.y += m.y), (h.z += m.z);
      mot = Math.atan2(dx - (dz * q.sida) / K.komet.fart, dz + (dx * q.sida) / K.komet.fart);
      if (i === this.r.kada && this.spracker(h, i)) return true;
      if (f >= 1) {
        (this.flyg[i] = null), (this.laddad[i] = 0);
        if (i === this.r.kada && h.z < this.d.kant.kada - 3 && !this.r.vakna.has(this.d.skal.lykta)) this.miss[2]++;
        // Echos stoft är till för vippan. Far hon i väg med det någon annanstans får de hämta nytt.
        if (i === this.r.echo && !this.fyrklar) this.miss[1]++;
        // Slutar färden över en krater tar virveln vid.
        if (this.r.djupt(h.x, h.z)) return this.r.fanga(h, i), true;
        return Object.assign(h, { vx: dx * 3, vz: dz * 3, vy: -1, paMarken: false }), true;
      }
    } else {
      const { stjarnor } = this.d.fyr, z = h.z - K.fyr.fart * DT, noder: P2[] = [[q.fran[2], q.fran[1]], ...stjarnor.map(([, y, d]): P2 => [d, y - 0.5]), [stjarnor[stjarnor.length - 1][2] - K.fyr.efter, 3]];
      const fram = noder.findIndex(([d]) => d <= z), k = fram < 0 ? noder.length - 1 : Math.max(1, fram), [a, b] = [noder[k - 1], noder[k]], f = klam((a[0] - z) / (a[0] - b[0]), 0, 1);
      q.t > 0 && (h.vx += (s.x * K.fyr.sida - h.vx) * Math.min(1, DT * 9));
      Object.assign(h, { x: klam(h.x + h.vx * DT, -7, 7), z, y: a[1] + (b[1] - a[1]) * (k === 1 ? Math.sin((f * Math.PI) / 2) : mjuk(f)) });
      mot = Math.PI - h.vx * 0.06;
      stjarnor.forEach(([x, , d], n) => {
        if (this.tand[n] || Math.abs(h.z - d) > 0.5 || Math.abs(h.x - x) > snallt(K.fyr.traff, this.snall(1) ** 2)) return;
        this.tand[n] = true;
        bygg.framsteg();
        bygg.hand('rymd:fyrstjarna', x, h.y + 0.5, d, i, this.tand.filter(Boolean).length);
      });
      if (z < noder[noder.length - 1][0]) {
        this.flyg[i] = null;
        this.laddad[i] = 0;
        if (this.tand.every(Boolean)) (this.fyrklar = true), bygg.framsteg(), bygg.hand('rymd:fyren', h.x, h.y, h.z);
        else this.miss[1]++;
        return this.r.fanga(h, i), true;
      }
    }
    if (this.flyg[i]) Object.assign(h, { vx: q.typ === 'fyr' ? h.vx : 0, vz: 0, vy: ((h.y - forr[1]) / DT) * 0.6, paMarken: false });
    h.vinkel += vrid(h.vinkel, mot) * Math.min(1, DT * 9);
    return true;
  }
  private landa(h: HundLage, i: H, y: number) {
    const q = this.flyg[i]!;
    this.flyg[i] = null;
    Object.assign(h, { y, vx: 0, vy: 0, vz: 0, snurr: 0, paMarken: true });
    if (q.typ === 'kast' && q.hojd > 2 && this.pa(0) && !this.klar(0)) this.miss[0]++;
    this.r.bygg.hand('rymd:landar', h.x, h.y, h.z, i);
  }
  /** Kåda tar sats, landar med hela sin tyngd på änden som är uppe och hoppar av åt samma håll som han kom. */
  private stampar(h: HundLage, i: H, q: Extract<Flykt, { typ: 'stamp' }>) {
    const S = K.stamp, v = this.d.vippor[q.n], x = v.x + K.lang, upp: P3 = [x, v.topp + K.hog, v.z], ner: P3 = [x, v.topp + K.lag, v.z], [sx, sz] = this.sats(q.n);
    if (q.t < S.upp) [h.x, h.y, h.z] = skutt(q.fran, upp, q.t / S.upp, S.hojd);
    else if (q.t < S.upp + S.sitter) {
      if (!q.slog) (q.slog = true), this.slar(q.n);
      Object.assign(h, { x, z: v.z, y: v.topp + this.hojd(q.n, 1) });
    } else {
      const f = Math.min(1, (q.t - S.upp - S.sitter) / S.av);
      [h.x, h.y, h.z] = skutt(ner, [sx, v.topp, sz], f, 0.5);
      if (f >= 1) this.landa(h, i, v.topp);
    }
    return -Math.PI / 2;
  }
  private slar(n: 0 | 1) {
    const { bygg, echo, v } = this.r, q = this.d.vippor[n], tung = this.tung > 0, h = v.hundar[echo], fran: P3 = [h.x, q.topp, h.z];
    this.nere[n] = K.stamp.nere;
    this.kroppar[n].hoga.forEach((k) => k.form.setEnabled(false));
    bygg.hand(tung ? 'rymd:stampar' : 'rymd:lattstamp', q.x + K.lang, q.topp, q.z, this.r.kada);
    // Stampar han förgäves är det också en miss: Echo är inte på plats, stenen har hunnit flyga hem eller stoftet har runnit av.
    if (!this.klar(n) && (this.pa(n) ? !tung || (n && this.laddad[echo] <= 0) : tung)) this.miss[n]++;
    this.stampat = tung;
    if (!this.pa(n)) return;
    bygg.lyft(echo);
    Object.assign(h, { fast: '', knuffar: false, paMarken: false, vx: 0, vz: 0 });
    this.flyg[echo] = tung && n && this.laddad[echo] > 0 ? { typ: 'fyr', t: 0, fran } : { typ: 'kast', t: 0, fran, ...(tung ? { tid: snallt(K.kast.tid, this.snall(n)), hojd: K.kast.hojd } : K.litet) };
    bygg.hand(tung ? 'rymd:uppskjuten' : 'rymd:lyfts', h.x, h.y, h.z, echo);
  }
  /** Rakt in i skalet: det spricker upp, och Kåda studsar tillbaka till kanten. */
  private spracker(h: HundLage, i: H) {
    const { skal, kant } = this.d, [x, y, z] = this.skalet();
    if (this.r.vakna.has(skal.lykta) || Math.hypot(h.x - x, h.y + 0.6 - y, h.z - z) > snallt(K.skal.traff, this.snall(2) ** 2)) return false;
    this.oppen = snallt(K.skal.oppen, this.snall(2));
    this.laddad[i] = 0;
    this.flyg[i] = { typ: 'studs', t: 0, fran: [h.x, h.y, h.z], till: [klam(h.x, -6, 6), 0, kant.kada] };
    this.r.bygg.hand('rymd:skalspricker', x, y, z);
    return true;
  }
  steg() {
    const { r } = this, { bygg, v } = r, kada = v.hundar[r.kada];
    for (const i of [0, 1] as const) {
      if (v.hundar[i].bubbla > 0) (this.flyg[i] = null), (this.laddad[i] = 0);
      else if (this.laddad[i] > 0 && !this.flyg[i] && (this.laddad[i] -= DT) <= 0) this.miss[i === r.kada ? 2 : 1]++, bygg.hand('rymd:slocknar', v.hundar[i].x, v.hundar[i].y + 0.6, v.hundar[i].z, i);
      // När barnet har vaknat eller fyren lyser behövs stoftet inte mer.
      if (this.laddad[i] > 0 && !this.flyg[i] && (i === r.kada ? r.vakna.has(this.d.skal.lykta) : this.fyrklar)) this.laddad[i] = 0;
    }
    if (this.buren >= 0) {
      const n = this.buren, q = this.d.vippor[n];
      if (!this.flyg[r.kada] && (this.tung -= DT) <= 0 && !this.klar(n) && !this.stampat) this.miss[n as 0 | 1]++;
      if (this.tung <= 0 || this.klar(n) || kada.bubbla > 0 || r.virvel[r.kada] || Math.hypot(kada.x - q.x, kada.z - q.z) > K.langst) {
        (this.tung = 0), (this.buren = -1);
        bygg.hand('rymd:slocknar', kada.x, kada.y + 1, kada.z, r.kada);
      }
    }
    this.stenar.forEach((q, n) => {
      if (this.buren !== n && q.hem < 1 && (q.hem = Math.min(1, q.hem + DT / K.hem)) >= 1) bygg.hand('rymd:paplats', this.d.vippor[n].sten[0], this.d.vippor[n].topp, this.d.vippor[n].sten[1]);
      this.kroppar[n].sten.form.setEnabled(q.hem >= 1 && (v.hundar.every((h) => Math.hypot(h.x - this.d.vippor[n].sten[0], h.z - this.d.vippor[n].sten[1]) > K.sten + 0.55) || this.kroppar[n].sten.form.isEnabled()));
      this.nere[n] -= DT;
      this.lut[n] = klam(this.lut[n] + (this.nere[n] > 0 ? DT / 0.09 : -DT / 0.5), 0, 1);
      if (this.lut[n] <= 0 && !this.flyg[r.kada]) this.kroppar[n].hoga.forEach((k) => k.form.setEnabled(true));
    });
    if (this.oppen <= 0) return void (this.glid += DT);
    this.oppen -= DT;
    if (this.oppen > 0 || r.vakna.has(this.d.skal.lykta)) return;
    this.miss[2]++;
    bygg.hand('rymd:skallaker', ...this.skalet());
  }
  runt(): [number, number, number][] {
    return this.d.vippor.flatMap((q, n): [number, number, number][] => [[q.x + 0.6, q.z, K.lang - 0.2], ...(this.stenar[n].hem >= 1 ? [[q.sten[0], q.sten[1], K.sten] as [number, number, number]] : [])]);
  }

  // ---------- Datorns hund ----------
  /** Dit de går och vad de trycker på vid en vippa. Vid fyren hämtar Echo stjärnstoft först. */
  echosMal(n: 0 | 1): Mal {
    const { v, kada, echo } = this.r, k = v.hundar[kada], q = this.d.vippor[n], nara = ([x, z]: P2) => Math.hypot(k.x - x, k.z - z) < 2.8, [x, z] = this.echoande(n);
    if (!n || this.full(echo, 2.4)) return { x, z, nara: 0.35 };
    const [a, b] = this.d.stoft[1], redo = this.tung > 0 || nara(q.sten) || nara(this.sats(n));
    return { x: a, z: b, nara: 0.7, gor: redo ? 'skall' : undefined };
  }
  kadasMal(n: 0 | 1): Mal {
    const { sten: [x, z] } = this.d.vippor[n], [a, b] = this.sats(n), { echo } = this.r, redo = this.pa(n) && (!n || this.full(echo, this.tung > 0 ? 0.6 : 3));
    if (this.tung > 0.9) return { x: a, z: b, nara: 0.45, gor: redo ? 'skall' : undefined };
    // Vid fyren tar han stenen så fort Echo är full av stoft. Väntar han tills hon står på plankan hinner stoftet slockna.
    return { x, z, nara: K.sten + 1, gor: (redo || (n && this.full(echo, 3))) && this.tung <= 0 ? 'skall' : undefined };
  }
  /** Ut mot skalet: först i stoftet, sedan fram till kanten, och i väg när det glider in framför honom. */
  kadaUt(): Mal {
    const { v, kada, echo } = this.r, h = v.hundar[kada], e = v.hundar[echo], [x, z] = this.d.stoft[0], vid = e.z < this.d.kant.kada + 5;
    if (this.oppen > 0) return { x: h.x, z: h.z };
    if (!this.full(kada, 0.3)) return { x, z, nara: 0.8, gor: vid ? 'skall' : undefined };
    const om = (this.d.kant.kada - this.d.skal.plats[2] - 1.2) / K.komet.fart, [sx] = this.skalet(om);
    return { x: klam(sx, -4.8, 0.2), z: this.d.kant.kada, nara: 0.7, gor: vid && Math.abs(sx - h.x) < 2.6 ? 'skall' : undefined };
  }
  /** I luften: Echo skäller när hon ser barnet, och kometen styr mot det den ska träffa. */
  kompis(i: H, s: Styrning): Styrning | null {
    const q = this.flyg[i], { v, d, vakna } = this.r, h = v.hundar[i];
    if (!q) return null;
    const lykta = d.lyktor.find((l) => l.id === this.d.barn.lykta)!, ut = { ...s, x: 0, z: 0, formaga: 0 as const };
    if (q.typ === 'kast' && !vakna.has(lykta.id) && this.sikt(lykta, h)) return this.r.skallMot(h, ut, this.plats(lykta));
    if (q.typ === 'komet' && i === this.r.kada) return { ...ut, x: klam((this.skalet(Math.max(0, (h.z - this.d.skal.plats[2]) / K.komet.fart))[0] - h.x) * 1.4, -1, 1) };
    const nasta = q.typ === 'fyr' ? this.d.fyr.stjarnor.find(([, , z], n) => !this.tand[n] && z < h.z - 0.2) : undefined;
    return nasta ? { ...ut, x: klam((nasta[0] - h.x) * 1.4, -1, 1) } : ut;
  }
}
