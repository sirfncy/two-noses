import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { dubbelt, glimtar, iTakt, medDatorn } from '../samspel';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, Ihop, klam, mjuk, PI, vrid, type I, type P2 } from './grund';
import { CHEFEN, GOLVET, PEKAREN, STOLEN, type Kattkropp, type Omgang } from './kattkropp';

const T = INST.kontor.katten.laser;
/** Så långt ut får pricken gå på golvet. */
const YTA = { x: 12, z0: CHEFEN.z0 - 9.5, z1: CHEFEN.z0 - 38 } as const;
/** Här slocknar han med hakan mot golvet, och här hänger kronans band: den lillas till vänster och den storas till höger. */
export const YR = { x: 0, z: GOLVET[1] + 1.5, band: [[-2.7, GOLVET[1] + 7.4], [2.7, GOLVET[1] + 7.4]] as [P2, P2] } as const;
/** Spaken under stolen, räknat från dess mitt. Den pekar alltid in mot mitten av rummet. */
export const spaken = (sx: number, sz: number): P2 => [sx - Math.sign(sx || 1) * 2.3, sz + 3.1];
/** Ryck i kronan: ett efter den första karusellturen, och två till efter den andra. */
export const RYCK = [1, 3] as const;

/**
 * Tredje omgången. Den lilla styr laserpekarens röda prick, och katten kan inte låta bli att jaga den. Den stora håller spaken under chefsstolen, så att fjädern spänns.
 * Sitter pricken på stolen hoppar han dit. Släpper hon spaken just då far stolen iväg som en karusell. När han är yr drar de i var sitt band, exakt samtidigt, tills kronan lossnar.
 */
export class Laserpekaren implements Omgang {
  klar = false;
  lage: 'reser' | 'lek' | 'siktar' | 'hoppar' | 'istolen' | 'av' | 'snurrar' | 'glider' | 'yr' | 'ruskar' = 'reser';
  t = 0;
  /** Styr den lilla pekaren? */
  uppe = false;
  /** Pricken: var den är, hur fort den går, och om den lyser. */
  readonly prick = { x: -3, z: GOLVET[1] + 5, vx: 0, vz: 0, pa: false, still: 0 };
  /** Vilken tur i karusellen det är, och hur många ryck de har gjort. */
  tur = 0;
  ryck = 0;
  /** Sekunder sedan det senaste rycket, och hur länge han är yr. */
  sedanRyck = 99;
  yr = 0;
  readonly ihop = new Ihop();
  private hallit = 0;
  private glomt = 0;
  /** Sekunder sedan fjädern knirrade, för att spaken släpptes för tidigt. */
  private knirrat = 0;
  private redo = 0;
  /** Hur länge han har varit nära pricken, och sekunder kvar av smällen med tassen på den. */
  private nos = 0;
  slar = 0;
  private hoppFran: P2 = [0, 0];
  constructor(private k: Kattkropp) {}
  private byt(lage: Laserpekaren['lage']) { (this.lage = lage), (this.t = 0); }
  get spaken() { return spaken(this.k.stol.x, this.k.stol.z); }
  /** Är pricken uppe på stolen? */
  get paStolen() { return this.prick.pa && avst(this.prick, this.k.stol.x, this.k.stol.z) < STOLEN.r - 0.2; }

  steg(styr: readonly [Styrning, Styrning]) {
    const { k } = this, { liten } = k.r;
    this.t += DT;
    this.sedanRyck += DT;
    this.knirrat += DT;
    if (this.klar) return;
    this.lyser(styr[liten]);
    this.fjadern();
    k.blick = this.prick.pa ? [this.prick.x, this.paStolen ? STOLEN.sits : 0, this.prick.z] : [k.r.v.hundar[liten].x, 0.5, k.r.v.hundar[liten].z];
    this[({ reser: 'reser', lek: 'jagar', siktar: 'siktar', hoppar: 'hoppar', istolen: 'sitter', av: 'gliderAv', snurrar: 'snurrar', glider: 'glider', yr: 'arYr', ruskar: 'ruskar' } as const)[this.lage]]();
  }
  /** Den lilla lutar pekaren och pricken far över golvet. */
  private lyser(s: Styrning) {
    const q = this.prick, on = this.uppe && this.k.fri(this.k.r.liten), l = Math.hypot(s.x, s.z), m = l > 1 ? 1 / l : 1;
    if (on && !q.pa) this.k.r.bygg.hand('kontor:laserpa', PEKAREN.x, 1, PEKAREN.z - 2.6);
    q.pa = on;
    const vx = on ? s.x * m * T.prick : 0, vz = on ? s.z * m * T.prick : 0;
    q.vx += (vx - q.vx) * Math.min(1, DT * 11);
    q.vz += (vz - q.vz) * Math.min(1, DT * 11);
    // Efter ett par missar dras pricken till stolen när den är nära.
    const st = this.k.stol, dx = st.x - q.x, dz = st.z - q.z, d = Math.hypot(dx, dz);
    if (on && this.k.missar > 1 && d > 1 && d < Math.min(7, STOLEN.r + 0.6 * this.k.missar)) (q.x += (dx / d) * DT * 5), (q.z += (dz / d) * DT * 5);
    q.x = klam(q.x + q.vx * DT, -YTA.x, YTA.x);
    q.z = klam(q.z + q.vz * DT, YTA.z1, YTA.z0);
    // Den går runt bokhyllorna som har vält, precis som katten.
    const p = this.k.ut(q.x, q.z, 1.1);
    if (p) [q.x, q.z] = p;
  }
  /** Spaken under stolen. Den stora håller den, och fjädern spänns ett varv i taget. Släpper hon far stolen runt. */
  private fjadern() {
    const { k } = this, { v, bygg, stor } = k.r, s = k.stol, haller = v.hundar[stor].fast === 'stolspaken', forr = this.hallit;
    if (haller) {
      this.hallit += DT;
      if (forr === 0) bygg.hand('kontor:stolspand', ...this.spak3, stor);
      s.spand = Math.min(1, s.spand + DT / T.spanner);
      s.vinkel -= s.spand < 1 ? DT * 3.4 : 0;
      this.glomt = 0;
      // Hon orkar inte hur länge som helst.
      if (this.hallit > T.orkar * k.lugn && this.lage !== 'hoppar' && this.lage !== 'istolen') return this.slapp(true);
      // Den som har missat många gånger får hjälp: då slinter spaken i precis rätt ögonblick.
      if (this.hjalp && this.t > 0.35) this.slapp(false);
      return;
    }
    if (forr > 0) return this.slapp(false);
    this.glomt += DT;
    if (this.lage !== 'snurrar') s.spand = Math.max(0, s.spand - (DT * 1.5) / k.lugn ** 3);
  }
  private get spak3(): [number, number, number] { const [x, z] = this.spaken; return [x, 1.4, z]; }
  /** Den som har missat många gånger behöver bara nudda spaken medan han sitter i stolen. */
  private get hjalp() { return this.k.missar > T.sjalv && this.lage === 'istolen'; }
  private slapp(trott: boolean) {
    const { k } = this, { bygg, stor } = k.r, s = k.stol, kraft = s.spand;
    this.hallit = 0;
    if (kraft < 0.5 && !this.hjalp) {
      // Den som trycker om och om igen får hjälp: då rinner fjädern av långsammare, tills den blir spänd ändå.
      if (this.knirrat > 1.2) k.miss(), (this.knirrat = 0), bygg.hand('kontor:stolknirr', ...this.spak3, stor);
      return;
    }
    s.spand = 0;
    const ratt = this.lage === 'istolen' || (this.lage === 'hoppar' && this.t > T.hopp - T.fore);
    bygg.hand(ratt ? 'kontor:karusell' : 'kontor:stoltom', ...this.spak3, stor);
    this.tomt = ratt ? 0 : 1;
    if (ratt) {
      bygg.framsteg();
      k.byt('snurrar');
      return this.byt('snurrar');
    }
    k.miss();
    if (trott) k.knuff(stor, s.x, s.z, 2);
    // Han blir förvånad när stolen far runt mitt framför nosen på honom.
    if (this.lage === 'siktar' || this.lage === 'hoppar') this.nerfran();
  }
  /** Så länge stolen snurrar tom, från 1 till 0. */
  tomt = 0;
  private nerfran() {
    this.hoppFran = [this.k.x, this.k.z];
    this.k.byt('sprang');
    this.byt('av');
  }

  private reser() {
    const { k } = this;
    if (this.t < DT * 1.5) k.byt('reser');
    k.x = blanda(k.x, GOLVET[0], DT * 2);
    if (this.t < T.reser) return;
    k.byt('jagar');
    this.byt('lek');
  }
  /** Han smyger efter pricken, och smäller tassen på den när den står still. */
  private jagar() {
    const { k } = this, { v, bygg, stor } = k.r, q = this.prick, dx = q.x - k.x, dz = q.z - k.z, d = Math.hypot(dx, dz) || 1, s = k.stol;
    this.tomt = Math.max(0, this.tomt - DT / 1.2);
    if (this.tomt > 0) s.vinkel += this.tomt * 14 * DT;
    this.slar = Math.max(0, this.slar - DT);
    if (!q.pa) return void (k.vinkel += vrid(k.vinkel, 0) * Math.min(1, DT * 2));
    k.vinkel += vrid(k.vinkel, Math.atan2(dx, dz)) * Math.min(1, DT * 5);
    if (this.paStolen && avst(k, s.x, s.z) < T.ser) {
      k.byt('siktar');
      bygg.hand('kontor:kattsiktar', k.x, 1.5, k.z);
      return this.byt('siktar');
    }
    if (this.slar > 0) return;
    // Aldrig rakt in i stolen.
    const fart = T.fart[Math.min(1, this.tur)] / Math.min(1.5, k.lugn), nara = 3.4;
    if (d > nara && !(this.paStolen && avst(k, s.x, s.z) < T.ser - 1)) {
      const f = Math.min(fart * DT, d - nara);
      (k.x += (dx / d) * f), (k.z += (dz / d) * f);
      const e = avst(k, s.x, s.z), minst = STOLEN.r + 3.2;
      if (e < minst) (k.x += ((k.x - s.x) / e) * (minst - e)), (k.z += ((k.z - s.z) / e) * (minst - e));
      k.x = klam(k.x, -10, 10);
      k.z = klam(k.z, CHEFEN.z0 - 38, CHEFEN.z0 - 13);
      const p = k.ut(k.x, k.z, 3.4);
      if (p) (k.x += klam(p[0] - k.x, -9 * DT, 9 * DT)), (k.z += klam(p[1] - k.z, -9 * DT, 9 * DT));
      this.nos = Math.max(0, this.nos - DT);
    } else if ((this.nos += DT) > 0.55 && !this.paStolen) {
      this.nos = 0;
      this.slar = 0.55;
      const p = k.tassar[q.x < k.x ? 0 : 1];
      (p.x = q.x), (p.z = q.z);
      bygg.hand('kontor:kattsmack', q.x, 0.2, q.z, undefined, 2);
      if (avst(v.hundar[stor], q.x, q.z) < 2.2) k.knuff(stor, q.x, q.z, 2.6);
    }
  }
  /** Rumpan vickar. Nu hoppar han snart, om pricken är kvar på stolen. */
  private siktar() {
    const { k } = this, s = k.stol;
    k.vinkel += vrid(k.vinkel, Math.atan2(s.x - k.x, s.z - k.z)) * Math.min(1, DT * 8);
    this.nos = this.paStolen ? 0 : this.nos + DT;
    if (this.nos > 0.35) return (this.nos = 0), k.byt('jagar'), this.byt('lek');
    if (this.t < T.siktar) return;
    this.hoppFran = [k.x, k.z];
    k.byt('sprang');
    k.r.bygg.hand('kontor:katthopp', k.x, 2, k.z);
    this.byt('hoppar');
  }
  private hoppar() {
    const { k } = this, s = k.stol, f = klam(this.t / T.hopp, 0, 1);
    k.x = blanda(this.hoppFran[0], s.x, f);
    k.z = blanda(this.hoppFran[1], s.z, f);
    k.y = STOLEN.sits * f + Math.sin(f * PI) * 2.6;
    if (f < 1) return;
    k.byt('istolen');
    k.r.bygg.hand('kontor:kattistolen', s.x, 2, s.z);
    this.byt('istolen');
  }
  /** Han sitter i stolen och letar efter pricken. Snart hoppar han ner igen. */
  private sitter() {
    if (this.t < T.istolen[Math.min(1, this.tur)] * this.k.lugn) return;
    // Till slut knäpper fjädern till av hans egen tyngd, så att det går för vem som helst.
    if (this.hjalp && (this.k.missar > T.sjalv * 2 || avst(this.k.r.v.hundar[this.k.r.stor], ...this.spaken) < 5)) return this.slapp(false);
    this.k.miss();
    this.k.r.bygg.hand('kontor:kattned', this.k.x, 2, this.k.z);
    this.nerfran();
  }
  private gliderAv() {
    const { k } = this, s = k.stol, f = mjuk(this.t / 0.7), till: P2 = [s.x * 0.12, s.z + 7.6];
    this.tomt = Math.max(0, this.tomt - DT / 1.2);
    s.vinkel += this.tomt * 14 * DT;
    k.x = blanda(this.hoppFran[0], till[0], f);
    k.z = blanda(this.hoppFran[1], till[1], f);
    k.y = blanda(k.y, 0, Math.min(1, DT * 9));
    if (this.t < 0.7) return;
    k.y = 0;
    k.byt('jagar');
    this.byt('lek');
  }
  private snurrar() {
    const { k } = this, s = k.stol, f = klam(this.t / T.snurrar, 0, 1), till = STOLEN.horn[this.tur ? 0 : 1], fran = STOLEN.horn[this.tur ? 1 : 0];
    // Han följer med stolen runt från det håll han redan satt åt.
    const varv = DT * 17 * (1 - f * 0.55);
    s.vinkel += varv;
    k.vinkel += varv;
    // Karusellen rullar tvärs över rummet, och mitt i trillar han av.
    const g = mjuk(f) * 0.5;
    (s.x = blanda(fran[0], till[0], g)), (s.z = blanda(fran[1], till[1], g) - Math.sin(f * PI * 0.5) * 1.2);
    (k.x = s.x), (k.z = s.z), (k.y = STOLEN.sits);
    if (f < 1) return;
    this.hoppFran = [k.x, k.z];
    k.byt('glider');
    this.k.r.bygg.hand('kontor:kattyr', k.x, 3, k.z);
    // Den lilla är redan på väg ner från pekaren.
    this.avPekaren();
    this.byt('glider');
  }
  private glider() {
    const { k } = this, s = k.stol, f = klam(this.t / T.glider, 0, 1), till = STOLEN.horn[this.tur ? 0 : 1];
    k.x = blanda(this.hoppFran[0], YR.x, mjuk(f));
    k.z = blanda(this.hoppFran[1], YR.z, mjuk(f));
    k.y = STOLEN.sits * (1 - f) + Math.sin(f * PI) * 1.4;
    k.vinkel += vrid(k.vinkel, 0) * Math.min(1, DT * 9);
    (s.x = blanda(s.x, till[0], DT * 4)), (s.z = blanda(s.z, till[1], DT * 4)), (s.vinkel += DT * 6 * (1 - f));
    if (f < 1) return;
    (s.x = till[0]), (s.z = till[1]);
    k.y = 0;
    this.yr = T.yr[this.tur] * k.lugn;
    this.redo = 0;
    k.byt('yr');
    k.r.bygg.hand('kontor:katthaka', YR.x, 0.5, YR.z + 4);
    this.byt('yr');
  }
  /** Hakan ligger på golvet. De har en stund på sig att rycka i kronan ihop. */
  private arYr() {
    const { k } = this, { v, bygg } = k.r;
    this.yr -= DT;
    if (glimtar(this.t, T.glans)) bygg.hand('glimt', YR.x, 3.6, YR.z + 3);
    this.redo = HUND.every((i) => this.vidBandet(v.hundar[i], i)) ? this.redo + DT : 0;
    const ensam = this.ihop.steg();
    if (ensam !== null) k.miss(), bygg.hand('kontor:kronsitter', v.hundar[ensam].x, 1.4, v.hundar[ensam].z, ensam);
    if (this.yr > 0) return;
    k.miss();
    this.vaknar();
  }
  private vaknar() {
    const { k } = this;
    k.byt('ruskar');
    k.r.bygg.hand('kontor:kattruskar', k.x, 2, k.z);
    this.byt('ruskar');
  }
  /** Han ruskar på huvudet, och båda glider iväg på magen. */
  private ruskar() {
    const { k } = this;
    if (this.t < 0.45) return;
    if (this.t < 0.45 + DT * 1.5) for (const i of HUND) k.knuff(i, YR.x, YR.z + 3, 3);
    if (this.t < 1.1) return;
    k.byt('jagar');
    this.byt('lek');
  }
  private ryckte() {
    const { k } = this, { bygg } = k.r;
    this.ryck++;
    this.sedanRyck = 0;
    this.redo = 0;
    bygg.hand('kontor:kronryck', YR.x, 3, YR.z + 5, undefined, this.ryck);
    k.bra();
    if (this.ryck >= RYCK[1]) return void (this.klar = true);
    if (this.ryck >= RYCK[this.tur]) return this.tur++, this.vaknar();
    // Han börjar kvickna till. Nästa ryck måste komma snart.
    this.yr = Math.min(this.yr, T.nasta * k.lugn);
  }

  // ---------- Hundarna ----------
  private vidPekaren(h: HundLage) { return h.y < 1.4 && Math.abs(h.x - PEKAREN.x) < PEKAREN.b / 2 + 1.7 && Math.abs(h.z - PEKAREN.z) < PEKAREN.d / 2 + 0.9; }
  vidBandet(h: HundLage, i: I) { const [x, z] = YR.band[i === this.k.r.stor ? 1 : 0]; return h.paMarken && avst(h, x, z) < 1.7; }
  grepp() { const [x, z] = this.spaken; return ['lek', 'siktar', 'hoppar', 'istolen'].includes(this.lage) && this.glomt > 0.35 || this.hallit > 0 ? [{ id: 'stolspaken', x, z, r: -3.2, mun: [x, z] as const }] : []; }
  handling(h: HundLage, i: I) {
    const { liten } = this.k.r;
    if (this.lage === 'yr' && this.vidBandet(h, i)) return { typ: 'egen' as const, id: 'kronan', bett: { x: YR.band[+(i !== liten)][0] * 0.55, z: YR.band[0][1] - 1, y: 1.3 } };
    return i === liten && !this.uppe && !['yr', 'glider', 'ruskar', 'reser'].includes(this.lage) && this.vidPekaren(h) ? { typ: 'egen' as const, id: 'pekaren' } : null;
  }
  gor(h: HundLage, i: I, id: string) {
    const { bygg, bagar, liten } = this.k.r;
    if (id === 'kronan') {
      if (this.lage !== 'yr') return;
      this.k.r.bygg.hand('kontor:krondrag', h.x, 1.2, h.z, i);
      // Kronan glänser till i takt. Rycker de precis då, på en gång, lossnar den dubbelt så mycket.
      const van = (1 - i) as I, { v } = this.k.r, dubbel = dubbelt(v, i, this.ihop.sedan[van], iTakt(this.t, T.glans)) && this.vidBandet(v.hundar[van], van);
      if (dubbel) (this.ryck = Math.min(this.ryck + 1, RYCK[1] - 1)), this.k.r.bygg.hand('dubbel', YR.x, 3.4, YR.z + 3);
      if (this.ihop.tryck(i) || (dubbel && medDatorn(v))) this.ihop.klart(), this.ryckte();
      return;
    }
    if (id !== 'pekaren' || i !== liten || this.uppe) return;
    this.uppe = true;
    bygg.framsteg();
    bagar.starta(liten, [PEKAREN.x, PEKAREN.topp, PEKAREN.z + 1.2], 0.4, 0.5, { vinkel: PI });
  }
  private avPekaren() {
    const { bagar, liten, v } = this.k.r;
    if (!this.uppe) return;
    this.uppe = false;
    v.hundar[liten].ombord = '';
    bagar.starta(liten, [PEKAREN.x + 3, 0, PEKAREN.z + 0.4], 0.45, 0.5, { vinkel: PI / 2 });
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    const { k } = this, { liten, bygg } = k.r;
    if (i !== liten || !this.uppe) return false;
    const luta = Math.atan2(this.prick.x - PEKAREN.x, this.prick.z - PEKAREN.z);
    Object.assign(h, { x: h.x + (PEKAREN.x - h.x) * Math.min(1, DT * 10), z: h.z + (PEKAREN.z + 1.2 - h.z) * Math.min(1, DT * 10), y: PEKAREN.topp, vx: 0, vy: 0, vz: 0, paMarken: true, fast: '', knuffar: false, snurr: 0, ombord: 'pekaren', hallerFormaga: false });
    h.vinkel += vrid(h.vinkel, luta) * Math.min(1, DT * 9);
    bygg.knapp(i, s);
    return true;
  }

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    const { k } = this, { stor, v } = k.r, h = v.hundar[i];
    if (this.lage === 'yr' || this.lage === 'glider') { const [x, z] = YR.band[i === stor ? 1 : 0]; return { x, z: z + 0.2, nara: 0.5 }; }
    if (this.lage === 'ruskar' || this.lage === 'snurrar' || this.lage === 'reser') return { x: h.x, z: h.z };
    if (i !== stor) return this.uppe ? { x: h.x, z: h.z } : { x: PEKAREN.x + PEKAREN.b / 2 + 0.8, z: PEKAREN.z, nara: 0.5, gor: 'skall' };
    const [x, z] = this.spaken, nara = avst(k, k.stol.x, k.stol.z) < 18 && this.uppe, sluta = this.lage === 'istolen' && this.t > 0.16;
    return { x: x - Math.sign(k.stol.x) * 0.5, z: z + 0.8, nara: 1, gor: nara && !sluta && this.lage !== 'av' ? 'hall' : undefined };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    const { k } = this, { liten, v } = k.r;
    if (this.lage === 'yr' && this.vidBandet(v.hundar[i], i) && avst(v.hundar[i], ...YR.band[i === k.r.stor ? 1 : 0]) < 0.8) {
      if (this.ihop.dator(i, ledare, this.redo)) s.formaga = 1;
      return s;
    }
    if (i !== liten || !this.uppe) return null;
    if (this.lage === 'snurrar' || this.lage === 'glider') return s;
    // Är vännen redo vid spaken lockar han katten mot stolen, precis framför nosen. Annars leker de lite i mitten.
    const q = this.prick, S = v.hundar[k.r.stor], [px, pz] = this.spaken, redo = this.hallit > 0 || avst(S, px, pz) < 3 || (this.lage !== 'lek' && this.lage !== 'av'), stol = k.stol;
    let x = Math.sin(this.t * 0.9) * 3.4, z = CHEFEN.z0 - 18 + Math.cos(this.t * 0.9) * 2;
    if (redo) {
      const dx = stol.x - k.x, dz = stol.z - k.z, d = Math.hypot(dx, dz) || 1, fram = d < T.ser + 2.4 ? d : 5.5;
      (x = k.x + (dx / d) * fram), (z = k.z + (dz / d) * fram);
    }
    const ax = x - q.x, az = z - q.z, l = Math.hypot(ax, az), f = l < 0.3 ? 0 : Math.min(1, l / 1.6);
    (s.x = (ax / (l || 1)) * f), (s.z = (az / (l || 1)) * f);
    return s;
  }
}
