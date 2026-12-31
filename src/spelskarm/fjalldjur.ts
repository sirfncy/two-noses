import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import { ALGEN } from '../varldar/norrskensfjallet';
import { SPRICKOR } from './backmark';
import type { Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { slump } from './former';
import { algen, Hovflock, renen, vila, type Hovstallning } from './hovdjur';
import { spela } from './inspelat';
import type { Varldsvy } from './varldsvy';

/**
 * Renarna och älgen på fjället. De är bara för ögat: bilden styr dem, aldrig reglerna. De väjer för hundarna, tittar upp när någon kommer och springer när det skäller.
 * Flocken är tre vuxna och en kalv, och det är samma flock hela vägen. Den flyttar till nästa plats när ingen ser.
 */
type P2 = readonly [x: number, z: number];
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), narmare = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const KALV = 3;
/** Vid starten betar de i snön på båda sidor. Blir de skrämda springer de över snövallen och ställer sig bortom isen, och kommer hundarna även dit fortsätter de uppför fjället. */
const STARTEN: { hem: P2; vinkel: number; bort: P2[]; upp: P2[] }[] = [
  { hem: [7.2, -3.5], vinkel: -0.5, bort: [[11.8, -4.4], [12.5, -9], [10.4, -13.7]], upp: [[13.4, -13], [17.6, -11.5], [22, -8]] },
  { hem: [-8.7, -2.4], vinkel: 0.7, bort: [[-12.2, -4.4], [-12.9, -9.6], [-11.6, -15]], upp: [[-14.2, -14.4], [-18.2, -14], [-23, -12]] },
  { hem: [11.2, -2.6], vinkel: 0.8, bort: [[12.9, -4.6], [13.2, -8.6], [12.7, -12.7]], upp: [[14.6, -11], [18.4, -8.6], [23, -5]] },
];
/** Runt isplätten, till höger om vallen där huvudet vänder. */
const RUNT: P2[] = [[12.3, -5], [12.8, -9], [12, -13]];
/** Så långt in på krönet ovanför isväggen springer de förbi. */
const KRONET = -76.7;
/** Hur stora de är, och hornen och huvudet i förhållande till det. */
const STORLEK = [[1, 1, 1], [0.92, 0.7, 1], [1.06, 1.14, 1], [0.6, 0.34, 1.26]] as const;

/** På flykt undan lavinen: vilken sida av backen, hur långt ut på vallen, och hur långt bakom hundarna de är när de har sprungit så här många meter. Den sista är älgen. */
const FLYKT: { sida: number; ut: number; vag: P2[] }[] = [
  { sida: -1, ut: 7.4, vag: [[4, 11], [26, 1.5], [62, -1.5], [96, -24]] },
  { sida: 1, ut: 7.9, vag: [[8, 11], [34, 3], [74, 0.5], [106, -24]] },
  { sida: -1, ut: 8.7, vag: [[10, 11], [40, 4.4], [84, 2], [120, -24]] },
  { sida: 1, ut: 7.1, vag: [[16, 10.5], [44, 5.2], [98, 4.4], [140, -24]] },
  { sida: 1, ut: 8.3, vag: [[100, 19], [128, 3.4], [164, 1.6], [202, -24]] },
];
interface Ren { s: Hovstallning; fart: number; takt: number; vag: P2[]; vanta: number; vaken: number; bort: number; skutt: number; damm: number }
type Plats = 'starten' | 'kronet' | 'lavinen' | 'dalen' | 'sjon' | 'toppen' | '';

export class Fjalldjur {
  private f: Fjallet;
  private flock: Hovflock;
  private alg: Hovflock;
  private renar: Ren[];
  private bjassen = vila();
  private bjassen2 = vila();
  private plats: Plats = '';
  private tid = 0;
  private skall = 9;
  private skallplats: P2 = [0, 0];
  private stirrar = 0;
  private kastar = 9;
  private hemma = false;

  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, private stammar: P2[], private klumpar: Klumpar, private hundarna: Fjallhundar) {
    this.f = vy.v.egna as Fjallet;
    this.flock = new Hovflock(vy, renen(), 4, yta);
    this.alg = new Hovflock(vy, algen(), 1, yta);
    this.renar = STORLEK.map(([skala, horn, huvud]) => ({ s: Object.assign(vila(), { skala, horn, huvud }), fart: 0, takt: 1, vag: [], vanta: 0, vaken: 0, bort: 0, skutt: 0, damm: 0 }));
    Object.assign(this.bjassen, { x: ALGEN.x, y: ALGEN.y, z: ALGEN.z, vinkel: ALGEN.vinkel, nick: 0.3 });
  }
  handelse(h: Handelse) {
    if (h.typ !== 'skall') return;
    this.skall = 0;
    this.skallplats = [h.x, h.z];
  }
  /** Den närmaste hunden, och hur långt det är dit. */
  private narmast(s: { x: number; z: number }) {
    const h = this.vy.v.hundar.reduce((a, b) => (Math.hypot(a.x - s.x, a.z - s.z) <= Math.hypot(b.x - s.x, b.z - s.z) ? a : b));
    return { h, l: Math.hypot(h.x - s.x, h.z - s.z) };
  }
  private stall(i: number, [x, z]: P2, vinkel: number, takt = 1.1) {
    const r = this.renar[i];
    Object.assign(r.s, { x, z, y: this.yta(x, z), vinkel, nick: 0, vrid: 0, gar: 0, galopp: 0, hopp: 0, fas: slump(i, 4) });
    Object.assign(r, { fart: 0, takt, vag: [], vanta: 1 + slump(i, 7) * 4, vaken: 0, bort: 0, skutt: 0 });
  }
  /** Var flocken ska vara, efter hur långt hundarna har kommit. */
  private var_(): Plats {
    const { slade, lavin } = this.f, z = this.vy.v.hundar.map((h) => h.z), fram = Math.min(...z), bak = Math.max(...z);
    if (fram > -34) return 'starten';
    if (bak < -59 && fram > -77) return 'kronet';
    if (lavin.pagar) return 'lavinen';
    if (slade.lage === 'aker') return slade.z < -846 && slade.z > -906 ? 'dalen' : slade.z < -970 && slade.z > -1028 ? 'sjon' : '';
    return bak < -1106 ? 'toppen' : '';
  }
  private flytta(plats: Plats) {
    this.plats = plats;
    this.tid = 0;
    if (plats === 'starten') {
      STARTEN.forEach((q, i) => this.stall(i, q.hem, q.vinkel));
      this.stall(KALV, [8.5, -2.2], -1.1, 5.6);
      this.hemma = false;
    }
    // De kommer från vänster och springer förbi högst uppe på krönet, kalven sist.
    if (plats === 'kronet') this.renar.forEach((r, i) => {
      const z = KRONET - (i % 2) * 0.8, x = -17 - [0, 2.6, 5.4, 9.2][i];
      this.stall(i, [x, z], Math.PI / 2, i === KALV ? 9.6 : 8.6);
      r.vag = [[-6, z], [7, z + 0.4], [15, z - 0.6], [30, z - 3]];
    });
    // Före släden, längs foten av vallen, och sedan upp mellan granarna undan lavinen.
    if (plats === 'dalen') this.renar.forEach((r, i) => {
      const x = 7.2 + (i % 2) * 0.9, z = -857 + [-5.2, -2.6, 0, 1.8][i] * 0.9;
      this.stall(i, [x, z], Math.PI, 7.6);
      r.fart = 7;
      r.vag = [[x - 0.2, -880], [x + 0.6, -885.5], [12.5, -888 - i * 0.7], [20, -887], [30, -884]];
    });
    // Tvärs över den frusna sjön, långt framför släden.
    if (plats === 'sjon') this.renar.forEach((r, i) => {
      this.stall(i, [-11.6 - [0, 1.8, 3.4, 5.4][i], -994 + [0, 1.7, -1.2, 0.6][i]], Math.PI * 0.62, 9.6);
      r.vag = [[2, -1005 - (i % 2) * 1.4], [11.5, -1012.5 - i * 0.5], [17.5, -1015], [28, -1016]];
    });
    // På toppen står kalven och mamman och tittar på norrskenet. De andra betar lite längre bort.
    if (plats === 'toppen') {
      this.stall(0, [-8.7, -1142.4], 2.75);
      this.stall(KALV, [-7.3, -1143.2], 2.9);
      this.stall(1, [9.6, -1141.4], -2.4);
      this.stall(2, [-11.2, -1138.6], 2.2);
    }
  }

  // ---------- Så rör de sig ----------
  /** Ett steg längs vägen. Den vänder sig först och springer dit nosen pekar, mellan stammarna och utan att gå in i varandra. */
  private spring(r: Ren, dt: number) {
    const { s } = r, m = r.vag[0], { art } = this.flock;
    let fart = 0;
    if (m) {
      const dx = m[0] - s.x, dz = m[1] - s.z, l = Math.hypot(dx, dz), sista = r.vag.length === 1, snett = narmare(Math.atan2(dx, dz) - s.vinkel);
      if (l < (sista ? 0.35 : 1.5)) r.vag.shift();
      s.vinkel += klam(snett, -1.2, 1.2) * Math.min(1, dt * (r.takt > 4 ? 6.5 : 3.2));
      fart = (sista ? Math.min(r.takt, 0.4 + l * 2.2) : r.takt) * Math.max(0.12, Math.cos(snett));
    }
    r.fart += klam(fart - r.fart, -11 * dt, 9 * dt);
    if (r.fart < 0.03) r.fart = 0;
    s.x += Math.sin(s.vinkel) * r.fart * dt;
    s.z += Math.cos(s.vinkel) * r.fart * dt;
    for (const [x, z] of this.stammar) {
      if (Math.abs(z - s.z) > 1.1 || Math.abs(x - s.x) > 1.1) continue;
      const l = Math.hypot(s.x - x, s.z - z) || 1;
      if (l < 1.1) (s.x = x + ((s.x - x) / l) * 1.1), (s.z = z + ((s.z - z) / l) * 1.1);
    }
    for (const q of this.renar) {
      const dx = s.x - q.s.x, dz = s.z - q.s.z, l = Math.hypot(dx, dz), mellan = 0.85 * (s.skala + q.s.skala);
      if (q !== r && l < mellan && l > 0) (s.x += (dx / l) * (mellan - l) * Math.min(1, dt * 5)), (s.z += (dz / l) * (mellan - l) * Math.min(1, dt * 5));
    }
    // Över en spricka i dalen hoppar den. Marken under den är då kanten, inte botten.
    const mark = this.yta(s.x, s.z);
    s.y += (mark - s.y) * (Math.abs(mark - s.y) > 3 ? 1 : Math.min(1, dt * 16));
    const snabb = r.fart > 2.8, glad = Math.max(0, r.skutt);
    r.skutt = Math.max(0, r.skutt - dt / 0.52);
    s.hopp = Math.sin(glad * Math.PI) * 0.5 * (snabb ? 1 : 0.6);
    s.fas += (r.fart * dt) / ((snabb ? art.galopp : art.steg) * s.skala);
    s.gar += (klam(r.fart / 0.8) - s.gar) * Math.min(1, dt * 9);
    s.galopp += ((snabb ? 1 : 0) - s.galopp) * Math.min(1, dt * 8);
    // Snön yr runt klövarna.
    r.damm -= dt;
    if (snabb && r.damm < 0) {
      r.damm = 0.09;
      this.hundarna.rok.puff([s.x - Math.sin(s.vinkel) * 0.7, s.y + 0.12, s.z - Math.cos(s.vinkel) * 0.7], [(slump(s.fas * 97, 1) - 0.5) * 1.4, 0.9, (slump(s.fas * 97, 2) - 0.5) * 1.4], 0.3 * s.skala + 0.08, 0.65, 0.5, 2.3);
    }
  }
  /** Huvudet: ner i snön en stund, upp och titta en stund. Den som ser en hund håller blicken på den. */
  private huvudet(r: Ren, i: number, t: number, dt: number, ser: { x: number; z: number } | null) {
    const { s } = r, lugn = r.fart < 0.25 && r.vaken <= 0, betar = lugn && Math.sin(t * 0.62 + i * 2.3) > -0.45;
    const nick = betar ? 1 + 0.035 * Math.sin(t * 7 + i) : r.fart > 2.8 ? 0 : r.fart > 0.25 ? 0.22 : -0.05;
    s.nick += (nick - s.nick) * Math.min(1, dt * (nick > s.nick ? 2.6 : 5));
    const vrid = ser && !betar && r.fart < 2.8 ? klam(narmare(Math.atan2(ser.x - s.x, ser.z - s.z) - s.vinkel), -1.15, 1.15) : betar ? 0.2 * Math.sin(t * 0.9 + i) : 0;
    s.vrid += (vrid - s.vrid) * Math.min(1, dt * 5);
    r.vaken -= dt;
  }
  private lat(namn: string, s: { x: number; z: number }, styrka: number, fart: number) {
    const [a, o] = this.vy.v.hundar, x = (a.x + o.x) / 2, l = Math.hypot(s.x - x, s.z - (a.z + o.z) / 2);
    if (!this.vy.film && l < 32) spela(namn, { styrka: styrka * (1 - l / 38), fart, pan: klam((s.x - x) / 14, -1, 1), slump: 0.06 });
  }
  /** Iväg! Den som ser den andra springa springer strax efter. */
  private skram(i: number, vag: P2[], takt: number, om: number) {
    const r = this.renar[i];
    r.bort = om + 0.01;
    r.vaken = 4;
    r.takt = takt;
    r.vag = [];
    this.flykt[i] = vag;
  }
  private flykt: (P2[] | null)[] = [null, null, null, null];

  // ---------- Vid starten ----------
  private vidStarten(t: number, dt: number) {
    const { v } = this.vy, bark = this.skall === 0;
    STARTEN.forEach((q, i) => {
      const r = this.renar[i], { s } = r, { h, l } = this.narmast(s), horde = bark && Math.hypot(this.skallplats[0] - s.x, this.skallplats[1] - s.z) < 13;
      if (l < 8) r.vaken = Math.max(r.vaken, 0.6);
      if (r.bort <= 0 && !r.vag.length && (l < 4.3 || horde)) {
        // Är hundarna redan över isen är det bara vallen kvar.
        const over = s.z < -11.5, alla = over ? q.upp : h.z < -8 ? [] : q.bort;
        if (!this.vy.film && alla.length && Math.abs(s.x) < 16) {
          this.lat('ren', s, 0.3, 1);
          STARTEN.forEach((k, j) => { const o = this.renar[j]; if (o.bort <= 0 && !o.vag.length && Math.abs(o.s.x) < 16) this.skram(j, o.s.z < -11.5 ? k.upp : k.bort, 8.2, j === i ? 0.05 : 0.2 + slump(j, t) * 0.35); });
        }
      }
      // Den som betar flyttar sig ett par steg ibland.
      if (!r.vag.length && r.bort <= 0 && r.vaken <= 0 && (r.vanta -= dt) < 0) {
        r.vanta = 5 + slump(i, t) * 7;
        r.takt = 0.75;
        r.vag = [[s.x + (slump(i, t + 1) - 0.5) * 1.6, s.z + (slump(i, t + 2) - 0.5) * 1.2]];
      }
      this.huvudet(r, i, t, dt, r.vaken > 0 ? h : null);
    });
    // Kalven är nyfiken. Den skuttar bredvid hundarna, en bit framför, längs kanten och ända fram till klyftan.
    const k = this.renar[KALV], { s } = k, { h, l } = this.narmast(s), [a, o] = v.hundar, fram = Math.min(a.z, o.z), x = (a.x + o.x) / 2, mamma = this.renar[0].s;
    if (fram < -25) this.hemma = true;
    const nyfiken = this.vy.film || this.hemma || fram > 1.5 ? 0 : fram > -4.2 ? 1 : 2;
    const [mx, mz]: P2 = nyfiken === 0 ? [mamma.x + 1.3, mamma.z + 1.1] : nyfiken === 1 ? [klam(x + 5.4, 4.4, 11), klam(fram - 2.6, -4.7, 3)] : [klam(x + 6.6, 7.6, 11), fram < -14 ? -15.9 : -13.9];
    const har = s.z > -5.6, dit = mz > -5.6, langt = Math.hypot(mx - s.x, mz - s.z);
    k.takt = nyfiken ? 7.4 : langt > 4 ? 6.6 : 1.4;
    if (l < 2.7 && k.fart < 6.5) {
      // För nära: ett skutt undan.
      const u = Math.atan2(s.x - h.x, s.z - h.z), till: P2 = [klam(s.x + Math.sin(u) * 3, 4, 15), har ? klam(s.z + Math.cos(u) * 3, -4.8, 6) : klam(s.z + Math.cos(u) * 3, -16, -12.8)];
      k.vag = [till];
      k.takt = 7.8;
      if (!k.skutt) (k.skutt = 1), this.lat('ren', s, 0.16, 1.7);
    } else if (har !== dit) {
      if (k.vag.length < 2 || k.vag.at(-1)![1] !== mz) k.vag = [...(dit ? [...RUNT].reverse() : RUNT).filter(([, z]) => (dit ? z > s.z - 0.5 : z < s.z + 0.5)), [mx, mz]];
    } else if (langt > (nyfiken ? 1.5 : 0.8)) k.vag = [[mx, mz]];
    // Av ren glädje, och när någon skäller.
    if (!k.skutt && ((k.fart > 4 && Math.sin(t * 2.1) > 0.97) || (bark && l < 12))) k.skutt = 1;
    k.vaken = nyfiken || this.hemma ? 1 : k.vaken;
    this.huvudet(k, KALV, t, dt, nyfiken || l < 9 || this.hemma ? h : null);
  }

  // ---------- Älgen ----------
  private algen(t: number, dt: number) {
    const s = this.bjassen, { h, l } = this.narmast(s), { hundarna } = this;
    // Den står och tuggar på grankvistar, tittar upp när någon kommer och slänger med hornen när det skäller.
    const ser = l < 12.5;
    this.stirrar = ser ? this.stirrar + dt : 0;
    if (ser && this.stirrar === dt) this.lat('alg', s, 0.26, 0.74);
    if (this.skall === 0 && Math.hypot(this.skallplats[0] - s.x, this.skallplats[1] - s.z) < 15 && this.kastar > 1.6) {
      this.kastar = 0;
      this.lat('alg', s, 0.3, 0.92);
    }
    const fore = this.kastar;
    this.kastar += dt;
    const slang = this.kastar < 0.9 ? Math.sin(this.kastar * 14) * (1 - this.kastar / 0.9) : 0;
    s.nick += ((ser ? -0.08 : 0.24 + 0.1 * Math.sin(t * 0.7)) - s.nick) * Math.min(1, dt * 3);
    const vrid = ser ? klam(narmare(Math.atan2(h.x - s.x, h.z - s.z) - s.vinkel), -1, 1) : -0.45 + 0.12 * Math.sin(t * 0.5);
    s.vrid += (vrid + slang * 0.5 - s.vrid) * Math.min(1, dt * (this.kastar < 0.9 ? 16 : 3));
    // Den slutar tugga en stund när den får syn på dem.
    s.gap = this.stirrar > 0 && this.stirrar < 1.3 ? 0 : Math.max(0, Math.sin(t * 5.6)) * 0.8;
    s.gar += ((this.kastar < 1 ? 0.35 : 0) - s.gar) * Math.min(1, dt * 5);
    s.fas += dt * s.gar * 1.4;
    const nos = this.alg.lagg(s), a = s.vinkel + s.vrid, k = Math.floor(t * 60);
    // Andedräkten i kylan, och snön som ramlar av hornen.
    if (this.kastar < 0.35 && k % 2 === 0) hundarna.rok.puff([nos.x, nos.y, nos.z], [Math.sin(a) * 2.6, -0.2, Math.cos(a) * 2.6], 0.2, 0.7, 0.55, 2.8);
    else if (Math.sin(t * 1.5) > 0.93 && k % 4 === 0) hundarna.rok.puff([nos.x, nos.y, nos.z], [Math.sin(a) * 0.8, 0.25, Math.cos(a) * 0.8], 0.14, 1.1, 0.4, 2.5);
    if (fore < 0.12 && this.kastar >= 0.12) for (let j = 0; j < 7; j++) {
      const u = (slump(j, t) - 0.5) * 2, x = nos.x - Math.sin(a) * 1.3 + Math.cos(a) * u, z = nos.z - Math.cos(a) * 1.3 - Math.sin(a) * u;
      this.klumpar.kasta([x, nos.y + 0.8, z], [x + u * 0.9, s.y, z + (slump(j, t + 3) - 0.5) * 1.6], 0.35, 0.75, 0.09 + slump(j, 5) * 0.09);
    }
  }

  // ---------- På flykt undan lavinen ----------
  /** De springer åt samma håll som hundarna, uppe på vallarna. Först kommer renarna ikapp och skenar förbi, kalven sist, och sedan älgen. */
  private medLavinen(dt: number) {
    const { lavin: q } = this.f, z0 = q.forrZ + (q.z - q.forrZ) * this.vy.andel, sprungit = q.d.start - z0;
    FLYKT.forEach(({ sida, ut, vag }, i) => {
      const alg = i > KALV, s = alg ? this.bjassen2 : this.renar[i].s, art = alg ? this.alg.art : this.flock.art, n = Math.max(1, vag.findIndex(([m]) => m > sprungit)), [a, b] = [vag[n - 1], vag[n]], f = klam((sprungit - a[0]) / (b[0] - a[0]));
      s.skala = alg ? 1.05 : s.skala;
      if (sprungit < vag[0][0] || sprungit > vag.at(-1)![0]) return;
      // Älgen kommer ut ur snön, så den börjar alltid bakom den.
      const bak = alg && n === 1 ? Math.max(a[1], q.avst + 6) : a[1], z = z0 + bak + (b[1] - bak) * f * f * (3 - 2 * f), fart = klam((s.z - z) / Math.max(dt, 0.004), 0, 14), x = sida * (ut + 0.35 * Math.sin(z * 0.21 + i * 2));
      s.vinkel = Math.PI + klam((x - s.x) / Math.max(0.02, s.z - z), -0.35, 0.35) * -1;
      Object.assign(s, { x, z });
      // Över sprickorna hoppar de, från kant till kant.
      s.y = Math.max(this.yta(x, z), (this.yta(x, z + 1.6) + this.yta(x, z - 1.6)) / 2);
      const skutt = 1 - klam(Math.min(...SPRICKOR.map((k) => Math.abs(z - k))) / 2.8);
      s.fas += (fart * dt) / (art.galopp * s.skala);
      s.gar += (klam(fart / 2) - s.gar) * Math.min(1, dt * 8);
      s.galopp += (klam(fart / 4) - s.galopp) * Math.min(1, dt * 8);
      // Ett skutt då och då, kalven oftast.
      s.hopp = Math.max(0, Math.sin(z * (i === KALV ? 0.62 : 0.4) + i * 2.1) - 0.72, 0.4 * skutt * (2 - skutt)) * 1.7 * s.galopp;
      s.nick += (0.05 - s.nick) * Math.min(1, dt * 5);
      s.vrid += (0 - s.vrid) * Math.min(1, dt * 5);
      const r = this.renar[Math.min(i, KALV)];
      if (fart > 3 && (r.damm -= dt) < 0) (r.damm = 0.08), this.hundarna.rok.puff([x, s.y + 0.12, z + 0.8], [(slump(z, 1) - 0.5) * 1.4, 0.9, 1.2], 0.34 * s.skala, 0.65, 0.5, 2.3);
      (alg ? this.alg : this.flock).lagg(s);
    });
  }

  rita(t: number, dt: number) {
    if (dt > 0.1) dt = 0.1;
    const plats = this.var_();
    if (plats && plats !== this.plats) this.flytta(plats);
    this.tid += dt;
    // Den som är skrämd kommer iväg en kort stund senare.
    this.renar.forEach((r, i) => {
      if (r.bort <= 0 || (r.bort -= dt) > 0) return;
      r.vag = [...(this.flykt[i] ?? [])];
      r.skutt = 1;
      this.lat('tass-sno', r.s, 0.5, 0.8);
    });
    if (this.plats === 'starten') this.vidStarten(t, dt);
    else if (this.plats === 'dalen' || this.plats === 'sjon') {
      // De håller samma takt som släden, så att de alltid hinner undan.
      const takt = klam(this.f.slade.fart / 9, 0.9, 1.6);
      this.renar.forEach((r, i) => ((r.takt = (this.plats === 'sjon' ? 9.6 : 7.6) * takt), this.huvudet(r, i, t, dt, null)));
    } else this.renar.forEach((r, i) => {
      const { h, l } = this.narmast(r.s), topp = this.plats === 'toppen';
      if (topp && l < 11) r.vaken = Math.max(r.vaken, 0.3);
      // Kommer en hund för nära går den några steg åt sidan.
      if (topp && l < 2.8 && !r.vag.length) {
        const u = Math.atan2(r.s.x - h.x, r.s.z - h.z), x = r.s.x + Math.sin(u) * 2.6, z = r.s.z + Math.cos(u) * 2.6, ut = Math.hypot(x, z + 1133) / 12.4;
        r.takt = 3.4;
        r.vag = [[x / Math.max(1, ut), -1133 + (z + 1133) / Math.max(1, ut)]];
      }
      this.huvudet(r, i, t, dt, topp ? h : null);
    });
    this.flock.borja();
    this.alg.borja();
    if (this.plats === 'lavinen') this.medLavinen(dt);
    else for (const r of this.renar) {
      this.spring(r, dt);
      if (this.plats && Math.abs(r.s.x) < 27) this.flock.lagg(r.s);
    }
    this.flock.klar();
    const nara = Math.min(...this.vy.v.hundar.map((h) => Math.abs(h.z - this.bjassen.z)));
    if (nara < 34) this.algen(t, dt);
    this.alg.klar();
    this.skall += dt;
  }
}
