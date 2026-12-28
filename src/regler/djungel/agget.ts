import { INST } from '../../installningar';
import { klam, vand, type P3, type Skuttare } from '../fjallvagar';
import { Ihop, Lugnet, stjarnsmall } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.agg, FART = INST.rorelse.fart * N.fart;

/** Ägget på bladet, som de bär mellan sig hela vägen till boet. */
export interface Aggplan {
  start: [x: number, z: number];
  /** Mitten av vägen, som datorns hund följer. */
  vag: [x: number, z: number][];
  /** De två hala stockarna över floden: hur långt ut från mitten de ligger, och var de börjar och slutar. */
  stockar: { ut: number; z0: number; z1: number };
  /** Stenarna, två och två. Därefter är det land igen vid `land`. */
  stenar: number[];
  land: number;
  /** Där tjuvarna kommer: z och från vilket håll. */
  tjuvar: { z: number; sidor: (-1 | 1)[] }[];
  bo: [x: number, z: number];
}
export interface Tjuv { sida: -1 | 1; t: number; lage: 'kommer' | 'drar' | 'flyr'; z: number }

export class Agget extends Del {
  /** ligger: på marken i sitt blad. bars. trillat: rullar runt och kommer tillbaka av sig själv. boet: det skakar och spricker. klackt: ungen är ute. */
  lage: 'ligger' | 'bars' | 'trillat' | 'boet' | 'klackt' = 'ligger';
  tid = 0;
  readonly haller = [false, false];
  /** Var på bladet ägget är: -1 är hos den lilla och 1 hos den stora. */
  u = 0;
  w = 0;
  /** Så högt över bladet det studsar. */
  y = 0;
  private vy = 0;
  /** Stenparet de står på: -1 är före floden och lika många som paren är efter. */
  sten = -1;
  readonly ihop = new Ihop(INST.dino.samtidigt + 0.1);
  readonly lugnet = new Lugnet();
  readonly tjuvar: Tjuv[] = [];
  private kom: boolean[];
  private haller2 = false;
  private readonly v2 = [[0, 0], [0, 0]];
  trillade = 0;
  /** Sköldpaddorna i floden, som kommer upp när de ser ägget: 0 är under vattnet och 1 uppe. Utan ägget går det inte att komma över. */
  uppe = 0;
  private skoldpaddor: Kroppen[];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Aggplan) {
    super(v, bygg, skutt);
    const klar = bygg.lost('agget');
    if (klar) (this.lage = 'klackt'), (this.tid = 99);
    this.kom = d.tjuvar.map(() => klar);
    this.uppe = +klar;
    this.skoldpaddor = d.stenar.flatMap((z) => [-1, 1].map((s) => bygg.rund(s * d.stockar.ut, 0.25, z, 1, 1, klar)));
  }
  nr(i: H): 0 | 1 {
    return this.ar(i, 'liten') ? 0 : 1;
  }
  get bars() {
    return this.haller[0] && this.haller[1];
  }
  /** Går den lilla till höger om den stora? På de smala ställena håller var och en den sida den kom på, annars skulle de knuffa varandra. */
  private vand = false;
  /** Så långt ut från mitten hunden går på stockarna och paddorna. */
  private sida(n: 0 | 1) {
    return (!!n === this.vand ? -1 : 1) * this.d.stockar.ut;
  }
  /** Är hunden på stockarna, på paddorna eller precis framför dem? */
  private smalt(h: { z: number }) {
    return h.z < this.d.stockar.z0 + 0.6 && this.sten < this.d.stenar.length;
  }
  /** Bladets ändar: den lillas och den storas. */
  ande(n: 0 | 1): P3 {
    const [x, z] = this.lage === 'boet' || this.lage === 'klackt' ? this.d.bo : this.d.start;
    if (!this.bars) return [x + (n ? 1.35 : -1.35), 0, z];
    const h = this.v.hundar[n ? this.stor : this.liten];
    return [h.x, h.y, h.z];
  }
  /** Mitt på bladet där ägget är. */
  get plats(): P3 {
    const a = this.ande(0), b = this.ande(1), f = 0.5 + this.u * 0.42;
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + 0.55 + this.y, a[2] + (b[2] - a[2]) * f];
  }
  override handling(h: HundLage, i: H) {
    const n = this.nr(i), [x, , z] = this.ande(n);
    return this.lage === 'ligger' && !this.haller[n] && this.fri(h) && h.paMarken && Math.hypot(h.x - x, h.z - z) < 1.9 ? 'agget' : null;
  }
  override gor(h: HundLage, i: H) {
    const n = this.nr(i), [x, y, z] = this.ande(n);
    this.skutt.ivag(h, i, [x, y, z], 0.22, 0.15, 0, () => {
      this.haller[n] = true;
      this.bygg.hand('dino:bladet', h.x, 0.6, h.z, i);
      if (this.bars) (this.lage = 'bars'), (this.tid = 0), this.bygg.hand('dino:lyfteragget', x, 0.8, z), this.bygg.framsteg();
    });
  }
  /** Är hunden på de hala stockarna? */
  hal(h: { z: number }) {
    return this.sten < 0 && h.z < this.d.stockar.z0 && h.z > this.d.stockar.z1 - 0.5;
  }
  override styr(h: HundLage, i: H, s: Styrning): boolean {
    const n = this.nr(i), v = this.v2[n];
    if (!this.haller[n]) return false;
    if (!this.bars) {
      // Den som väntar på vännen kan släppa igen med ett hopp.
      if (s.hopp > 0) return (this.haller[n] = false);
      Object.assign(h, { vx: 0, vz: 0 });
      vand(h, Math.PI, 8);
      return true;
    }
    this.bygg.knapp(i, s);
    if (n) this.haller2 = s.hallerFormaga;
    const { stockar: S } = this.d, stilla = this.lage === 'trillat', hal = this.hal(h), drar = this.tjuvar.some((t) => t.lage === 'drar'), f = stilla ? 0 : FART * (drar ? 0.45 : 1), k = hal ? 1.7 : 9;
    // På smala ställen går var och en på sin sida.
    const smalt = this.smalt(h);
    v[0] += (s.x * f * (smalt ? 0 : 1) - v[0]) * Math.min(1, k * DT);
    v[1] += (s.z * f - v[1]) * Math.min(1, k * DT);
    let dx = v[0] * DT, dz = v[1] * DT;
    if (smalt) dx = klam(this.sida(n) - h.x, -2.4 * DT, 2.4 * DT);
    const g = this.bygg.glid(i, dx, -0.06, dz);
    const x = h.x + g.x, y = h.y + g.y, gz = h.z + g.z;
    let z = gz;
    if (this.sten >= 0 && this.sten < this.d.stenar.length) z = klam(z, this.d.stenar[this.sten] - 0.45, this.d.stenar[this.sten] + 0.45);
    // Ut på stocken först när hunden står mitt för den, annars går den ner bredvid.
    else if (this.sten < 0) z = Math.max(z, h.z > S.z0 && Math.abs(x - this.sida(n)) > 0.3 ? S.z0 + 0.4 : S.z1 + 0.45);
    // Förbi boet bär de det aldrig.
    z = Math.max(z, this.d.bo[1] - 0.6);
    if (z !== gz) v[1] = 0;
    Object.assign(h, { vx: (x - h.x) / DT, vz: (z - h.z) / DT, vy: 0, x, y: y < 0 && y > -0.08 ? 0 : y, z, paMarken: true, fast: '' });
    // Nosen framåt, lite in mot ägget.
    vand(h, Math.PI - Math.sign(this.sida(n)) * 0.35, 6);
    if (s.hopp > 0 && !stilla) {
      h.antalHopp++;
      this.studsa(2.6);
      if (this.vidHopp) this.ihop.tryck(i);
      else this.w += (n ? 1 : -1) * N.hopp * 0.5;
    }
    return true;
  }
  /** Står båda vid ett hopp över vattnet? */
  get vidHopp() {
    const kant = this.sten < 0 ? this.d.stockar.z1 + 0.45 : this.sten < this.d.stenar.length ? this.d.stenar[this.sten] : null;
    return this.bars && this.lage === 'bars' && kant !== null && this.v.hundar.every((h) => h.z < kant + 1.1);
  }
  private studsa(fart: number) {
    if (!this.y) this.vy = fart;
  }
  override skall(h: HundLage) {
    const [x, , z] = this.lage === 'bars' ? this.plats : [0, 0, 99];
    if (Math.hypot(h.x - x, h.z - z) > INST.forma.radie) return;
    // Skallet får bladet att gunga: ägget rullar bort från den lilla. Håller den stora emot rör det sig knappt.
    this.w += N.skall * (this.haller2 ? 0.3 : 1) * 2;
    this.studsa(1.8);
    for (const t of this.tjuvar) if (t.lage !== 'flyr') (t.lage = 'flyr'), (t.t = 0), this.bygg.hand('dino:tjuvflyr', x + t.sida * 1.6, 0.6, z), this.lugnet.traff();
  }
  steg() {
    this.tid += DT;
    const [L, S] = [this.v.hundar[this.liten], this.v.hundar[this.stor]], fore = this.uppe;
    this.uppe = klam(this.uppe + (this.lage === 'klackt' || this.lage === 'boet' || (this.bars && Math.min(L.z, S.z) < this.d.stockar.z0 - 3) ? DT / 0.8 : -DT / 0.8), 0, 1);
    if ((this.uppe > 0.6) !== (fore > 0.6)) this.skoldpaddor.forEach(({ form }) => form.setEnabled(this.uppe > 0.6)), this.uppe > fore && this.bygg.hand('dino:paddor', 0, 0, this.d.stenar[0]);
    if (this.lage === 'boet') {
      if (this.tid > N.klacks) (this.lage = 'klackt'), (this.tid = 0), this.bygg.hand('dino:klackt', this.d.bo[0], 0.8, this.d.bo[1]), this.bygg.framsteg();
      return;
    }
    if (!this.bars || this.skutt.nu[0] || this.skutt.nu[1]) {
      if (this.bars) this.flyt();
      return;
    }
    this.hallIhop(L, S);
    if (!this.smalt(L) && !this.smalt(S)) this.vand = L.x > S.x;
    if (this.lage === 'trillat') {
      if (this.tid > N.yrt) (this.lage = 'bars'), (this.u = this.w = 0), this.studsa(2.4), this.bygg.hand('dino:aggtillbaka', ...this.plats);
      return;
    }
    // Ägget rullar mot den som ligger efter eller står lägre, och annars sakta hem till mitten.
    let a = -N.rullar * klam((L.z - S.z) / 1.3, -1.3, 1.3) - N.rullar * 1.6 * klam(S.y - L.y, -0.6, 0.6) * -1;
    if (this.hal(L) || this.hal(S)) a *= 1.25;
    for (const t of this.tjuvar) if (t.lage === 'drar') a += t.sida * (this.vand ? -1 : 1) * N.tjuv * (this.haller2 ? 0.45 : 1);
    this.w += (a / this.lugnet.marginal - this.u * N.hem) * DT;
    this.w -= this.w * Math.min(1, N.broms * (this.haller2 ? 2.6 : 1) * DT);
    this.flyt();
    if (Math.abs(this.u) > 1) return this.trillar();
    this.tjuvarna(L, S);
    if (this.ihop.bada) stjarnsmall(this.v, this.bygg, this.ihop.sedan, (L.x + S.x) / 2, 2.4, (L.z + S.z) / 2), this.hoppa();
    else {
      // Hoppade bara den ena studsar ägget till och rullar mot den.
      for (const i of [0, 1] as const) if (this.ihop.sedan[i] >= this.ihop.tid && this.ihop.sedan[i] < this.ihop.tid + DT) this.w += (this.nr(i) ? 1 : -1) * N.hopp, this.bygg.hand('dino:otakt', ...this.plats, i);
      this.ihop.steg();
    }
    const [bx, bz] = this.d.bo;
    if (Math.hypot((L.x + S.x) / 2 - bx, (L.z + S.z) / 2 - bz) < 1.5) {
      this.haller[0] = this.haller[1] = false;
      this.lage = 'boet';
      this.tid = this.u = this.w = 0;
      this.tjuvar.length = 0;
      this.bygg.hand('dino:iboet', bx, 0.8, bz);
      this.bygg.framsteg();
    }
  }
  private flyt() {
    this.u += this.w * DT;
    if (this.y || this.vy) (this.y = Math.max(0, this.y + this.vy * DT)), (this.vy = this.y ? this.vy - 16 * DT : 0);
  }
  /** Bladet är lagom långt: för långt isär dras de ihop, och för nära knuffas de isär. */
  private hallIhop(L: HundLage, S: HundLage) {
    const dx = S.x - L.x, dz = S.z - L.z, d = Math.hypot(dx, dz) || 1, [nara, langt] = N.isar, fel = d > langt ? d - langt : d < nara ? d - nara : 0;
    if (!fel) return;
    const k = klam(fel, -6 * DT, 6 * DT) / 2 / d;
    for (const [h, i, r] of [[L, this.liten, 1], [S, this.stor, -1]] as const) {
      const g = this.bygg.glid(i, dx * k * r, -0.02, dz * k * r);
      Object.assign(h, { x: h.x + g.x, z: h.z + g.z });
    }
  }
  private trillar() {
    this.lage = 'trillat';
    this.tid = 0;
    this.trillade++;
    this.lugnet.miss();
    this.bygg.hand('dino:aggtrillar', ...this.plats, this.u < 0 ? this.liten : this.stor);
    for (const t of this.tjuvar) (t.lage = 'flyr'), (t.t = 0);
  }
  private hoppa() {
    this.ihop.glom();
    this.sten++;
    const z = this.d.stenar[this.sten] ?? this.d.land - 1, topp = this.sten < this.d.stenar.length ? 0.25 : 0;
    this.studsa(3.4);
    this.bygg.hand('dino:hopparihop', ...this.plats, undefined, this.sten);
    this.bygg.framsteg();
    this.lugnet.traff();
    for (const n of [0, 1] as const) { const i = n ? this.stor : this.liten; this.v2[n][0] = this.v2[n][1] = 0; this.skutt.ivag(this.v.hundar[i], i, [this.sida(n), topp, z], 0.48, 0.8); }
  }
  private tjuvarna(L: HundLage, S: HundLage) {
    const z = (L.z + S.z) / 2;
    this.d.tjuvar.forEach((q, k) => {
      if (this.kom[k] || z > q.z) return;
      this.kom[k] = true;
      for (const sida of q.sidor) this.tjuvar.push({ sida, t: 0, lage: 'kommer', z: q.z });
      this.bygg.hand('dino:tjuv', 0, 0.5, z - 4, undefined, k);
    });
    for (let m = this.tjuvar.length - 1; m >= 0; m--) {
      const t = this.tjuvar[m];
      t.t += DT;
      if (t.lage === 'kommer' && t.t > N.tjuvtid * this.lugnet.tid) (t.lage = 'drar'), (t.t = 0), this.bygg.hand('dino:tjuvdrar', ...this.plats);
      if (t.lage === 'flyr' && t.t > 1.2) this.tjuvar.splice(m, 1);
    }
  }
  override losta() {
    return this.lage === 'klackt' ? ['agget'] : [];
  }
  override runt(): [number, number, number][] {
    return this.lage === 'ligger' ? [[...this.d.start, 0.9]] : this.lage === 'boet' || this.lage === 'klackt' ? [[...this.d.bo, 1.5]] : [];
  }
  /** Vägen över floden för den som går utan ägget: rakt ut på stocken på sin sida, och sedan padda för padda. */
  vag(h: HundLage, mal: { x: number; z: number }) {
    const { stockar: S, stenar, land } = this.d, hall = Math.sign(mal.z - h.z), y = [S.z0 + 1, S.z1 + 0.5, ...stenar, land - 1.2];
    if (this.uppe < 0.6 || Math.abs(mal.z - h.z) < 1 || h.z > S.z0 + 2.5 || h.z < land - 2.5 || (hall < 0 ? h.z <= y.at(-1)! : h.z >= y[0])) return null;
    const x = (Math.sign(h.x) || 1) * S.ut, z = hall < 0 ? y.find((q) => q < h.z - 0.5) : y.findLast((q) => q > h.z + 0.5), land0 = h.z > S.z0 || h.z < land;
    if (z === undefined) return null;
    return land0 && Math.abs(h.x - x) > 0.25 ? { x, z: h.z > S.z0 ? S.z0 + 1 : land - 1.2, nara: 0.1 } : { x, z: hall < 0 ? Math.max(z, mal.z) : Math.min(z, mal.z), nara: 0.2 };
  }
  dit(i: H) {
    const n = this.nr(i), [x, , z] = this.ande(n);
    return this.haller[n] || this.lage !== 'ligger' ? null : { x: x + (n ? 0.5 : -0.5), z: z + 0.2, nara: 0.5, gor: 'skall' as const };
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const n = this.nr(i), h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1];
    if (!this.haller[n]) return null;
    if (!this.bars || this.lage !== 'bars') return s;
    const S = this.d.stockar, tjuv = this.tjuvar.some((t) => t.lage === 'drar' || (t.lage === 'kommer' && t.t > 0.6)), knapp = n ? { hallerFormaga: tjuv } : { formaga: +(tjuv && this.v.stegNr % 60 === 0) };
    if (this.vidHopp) return { ...s, ...knapp, z: ledare ? -1 : 0, hopp: +(ledare ? this.v.stegNr % 60 === 0 : this.ihop.svara(i)) };
    // Mitten av vägen, med vännen bredvid sig. Den som ligger före väntar in den andra.
    // Båda går mot öppningen som den som är sist har framför sig, annars drar den första rakt in i häcken.
    const mz = (h.z + van.z) / 2, sist = Math.max(h.z, van.z), mal = this.d.vag.find(([, z]) => z < sist - 0.6) ?? this.d.bo, mx = mal[0] + Math.sign(this.sida(n)) * 1.4, fore = van.z - h.z, dz = mz < this.d.bo[1] + 1.2 ? klam((this.d.bo[1] - mz) * 2, -1, 1) * 0.6 : ledare ? -1 : klam((van.vz / FART) * 1.05, -1, 1), dx = klam((mx - h.x) * 0.9, -1, 1);
    const l = Math.max(1, Math.abs(mx - h.x) / Math.max(1, h.z - mal[1]));
    return { ...s, ...knapp, x: h.z < S.z0 + 1 && this.sten < this.d.stenar.length ? 0 : dx, z: klam(dz / l + klam(fore, -1, 1) * 1.2, -1, 1) };
  }
}
