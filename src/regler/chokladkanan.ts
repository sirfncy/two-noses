import { INST } from '../installningar';
import { dubbelt, medDatorn } from './samspel';
import type { P3, Rum } from './fabriken';
import { STILLA, type Styrning } from './styrning';
import { medKlocka, type Glid, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Chokladkanan, kapitlets final. Degmaskinen är glad igen och lyfter upp hundarna, och så åker de i var sin ränna med rinnande choklad.
 * De öppnar vägen för varandra: den stora griper repet i farten och hänger i det, så att den lillas kexlucka fälls upp. Den lilla skäller sönder proppen av hårt godis i den storas ränna.
 * Sist virvlar båda runt i en chokladsjö. Proppen där lossnar bara om de skäller och drar på samma gång, och då flyger de ut.
 */
const F = INST.fabrik.kanan, DT = INST.steg, PI = Math.PI;
/** Den lillas ränna är nummer 0 och den storas nummer 1. */
export type Ranna = 0 | 1;
/** En lucka som vännen öppnar. `vem` är förmågan som öppnar den: skall spräcker en propp hos den stora, och klibb fäller upp en kexlucka hos den lilla. */
export interface Luckdata { u: number; vem: 'skall' | 'klibb'; /** Hur många skall som spräcker proppen, och var tratten står räknat från den. */ skall?: number; tratt?: number }
export interface Kandata {
  /** Maskinens händer, en för varje ränna: på golvet och uppe vid kanan. */
  hander: { ner: P3; upp: P3 }[];
  /** Var rännorna börjar, och hur långa de är. Allt i dem räknas i u, meter från början. */
  z: number;
  langd: number;
  /** Mitt emellan rännorna: u, x och höjden. */
  vag: [u: number, x: number, y: number][];
  /** Hur långt åt höger om mitten den lillas ränna går. Den storas går lika långt åt andra hållet. */
  isar: [u: number, x: number][];
  /** Hur mycket högre den lillas ränna ligger. Den storas ligger lika mycket lägre. */
  over: [u: number, y: number][];
  luckor: Luckdata[];
  /** Benen i rännorna: ränna, u, från mitten och höjden över chokladen. */
  godis: [r: Ranna, u: number, w: number, upp: number][];
  sjo: { x: number; y: number; z: number; r: number };
  /** Vispgrädden de landar i, och var de hoppar ut. */
  gradde: { x: number; z: number; r: number };
  ut: [P3, P3];
}
export type Kanfas = 'stilla' | 'redo' | 'lyfter' | 'aker' | 'virvlar' | 'flyger' | 'landat' | 'klar';

const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mjuk = (f: number) => { const q = klam(f); return q * q * (3 - 2 * q); };
/** Vinkeln mellan -PI och PI. */
const kort = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** En mjuk kurva genom punkterna som aldrig skjuter över dem. Ger värdet och lutningen. */
export function mjukkurva(p: readonly (readonly [number, number])[]): (u: number) => [number, number] {
  const n = p.length, lut = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0]));
  const m = p.map((_, i) => (i === 0 ? lut[0] : i === n - 1 ? lut[n - 2] : lut[i - 1] * lut[i] <= 0 ? 0 : (2 * lut[i - 1] * lut[i]) / (lut[i - 1] + lut[i])));
  return (u) => {
    if (u <= p[0][0]) return [p[0][1] + m[0] * (u - p[0][0]), m[0]];
    if (u >= p[n - 1][0]) return [p[n - 1][1] + m[n - 1] * (u - p[n - 1][0]), m[n - 1]];
    let i = 0;
    while (u > p[i + 1][0]) i++;
    const l = p[i + 1][0] - p[i][0], f = (u - p[i][0]) / l, g = f * f, k = g * f;
    return [
      p[i][1] * (2 * k - 3 * g + 1) + m[i] * l * (k - 2 * g + f) + p[i + 1][1] * (3 * g - 2 * k) + m[i + 1] * l * (k - g),
      ((p[i + 1][1] - p[i][1]) * (6 * f - 6 * g)) / l + m[i] * (3 * g - 4 * f + 1) + m[i + 1] * (3 * g - 2 * f),
    ];
  };
}
/** Rännans form: halva bredden, och hur högt chokladen når w meter från mitten. */
export const RANNA = 1.5;
export const skalen = (w: number) => 0.15 * w * w;
/** Var något är i rännorna. Reglerna, banan och bilden räknar på samma sätt. */
export function rannorna(d: Kandata) {
  const x = mjukkurva(d.vag.map(([u, q]) => [u, q])), y = mjukkurva(d.vag.map(([u, , q]) => [u, q])), isar = mjukkurva(d.isar), over = mjukkurva(d.over), s = (r: Ranna) => (r ? -1 : 1);
  /** Hur mycket rännan går åt höger och uppåt för varje meter framåt. */
  const lut = (r: Ranna, u: number): [dx: number, dy: number] => [x(u)[1] + s(r) * isar(u)[1], y(u)[1] + s(r) * over(u)[1]];
  return {
    lut,
    punkt: (r: Ranna, u: number, w = 0, upp = 0): P3 => {
      const [dx] = lut(r, u), n = Math.hypot(1, dx);
      return [x(u)[0] + s(r) * isar(u)[0] + w / n, y(u)[0] + s(r) * over(u)[0] + skalen(w) + upp, d.z - u + (w * dx) / n];
    },
    /** Åt vilket håll vännens ränna ligger: 1 är höger. */
    inat: (r: Ranna, u: number) => (isar(u)[0] * s(r) < 0 ? 1 : -1),
  };
}
/** Repet som den stora griper går längs kanten mot vännen, och tratten som den lilla skäller i står vid hans kant. */
export const REPSIDA = 1.62, REPHOJD = 0.78, TRATTSIDA = 2.05;
/** Så länge är skallet på väg genom röret från tratten till proppen, i sekunder. */
export const IRORET = 0.22;
/** Så långt åt var sitt håll landar de i sjön, i radianer från kanten närmast kameran. */
export const INAT = 0.75;
/** Så nära en stängd lucka kommer hunden. */
const NOS = 1.05;

export interface Akare {
  lage: 'av' | 'hand' | 'hoppar' | 'ranna' | 'plums' | 'sjo' | 'ut' | 'gradde';
  /** Sekunder i det här läget, och var det började. */
  t: number;
  fran: P3;
  /** I rännan: hur långt ner, hur långt från mitten, farten framåt och åt sidan, och ett skutt uppåt. */
  u: number;
  w: number;
  fart: number;
  vw: number;
  upp: number;
  vupp: number;
  /** Studsen mot en stängd lucka, från 1 ner till 0. */
  studs: number;
  /** Numret på luckan vars rep den hänger i, eller -1. */
  rep: number;
  /** I sjön: vinkeln, där 0 är närmast kameran och den går åt vänster, och hur långt från mitten. */
  teta: number;
  rho: number;
}
export interface LuckLage {
  d: Luckdata;
  /** Kexluckan: 0 är stängd och 1 uppfälld. Proppen: 1 när den har spruckit. */
  oppen: number;
  /** Skallen som proppen har fått, och sekunder sedan det sista. */
  skall: number;
  sedan: number;
  /** Hur långt repet har dragits, i meter. */
  drag: number;
  /** Hur länge vännen har stått och väntat, och om luckan gav upp av sig själv. */
  vantat: number;
  sjalv: boolean;
}

export class Chokladkanan implements Tillagg {
  fas: Kanfas = 'stilla';
  /** Sekunder i den här fasen. */
  t = 0;
  /** Hur långt ner till golvet maskinens händer har sträckt sig, 0–1, och hur långt chokladen har runnit. */
  ner = 0;
  front = -1;
  readonly akare: [Akare, Akare];
  readonly luckor: LuckLage[];
  readonly rannor;
  /** Virveln: hur snabbt den går runt, hur många gånger de har lyckats ihop, och sekunder sedan skallet och draget. */
  readonly virvel = { fart: F.virvel, traff: 0, missar: 0, skall: 99, drag: 99, ryck: 99, takt: -1 };
  /** Hur många gånger någon har studsat mot en stängd lucka. För varje gång går allt lite lugnare. */
  missar = 0;
  private tva = 0;
  /** Sekunder sedan var och en stod i sin hand. Den som skuttar på stället räknas ändå. */
  private sedan = [9, 9];
  private gjort = true;
  private former;
  constructor(private rum: Rum, readonly d: Kandata, private lugn: () => boolean) {
    this.rannor = rannorna(d);
    const klar = rum.bygg.lost('kanan');
    this.akare = [0, 1].map((): Akare => ({ lage: 'av', t: 0, fran: [0, 0, 0], u: 0, w: 0, fart: 0, vw: 0, upp: 0, vupp: 0, studs: 0, rep: -1, teta: 0, rho: 0 })) as [Akare, Akare];
    this.luckor = d.luckor.map((q) => ({ d: q, oppen: +klar, skall: 0, sedan: 99, drag: 0, vantat: 0, sjalv: false }));
    this.former = d.hander.map(({ ner: [x, y, z] }) => rum.bygg.rund(x, y + 0.24, z, F.hand, 0.3, false));
    if (klar) (this.fas = 'klar'), (this.front = d.langd + 10);
  }
  /** Vilken ränna hunden har, och vilken hund som åker i en ränna. */
  ranna(i: 0 | 1): Ranna {
    return i === this.rum.v.med('skall') ? 0 : 1;
  }
  hund(r: Ranna) {
    return this.rum.v.med(r ? 'klibb' : 'skall') as 0 | 1;
  }
  /** Hjälpen växer lite för varje miss, i rännan och i virveln. */
  private get hjalp() {
    return Math.min(INST.fabrik.mest, this.missar + this.virvel.missar);
  }
  /** Så nära sin sak räcker det att vara i virveln, och så nära varandra ska de göra sitt. */
  private get fonster() {
    return Math.min(F.latt.brettast, F.fonster + this.hjalp * F.latt.fonster);
  }
  private get samtidigt() {
    return F.samtidigt + this.hjalp * F.latt.samtidigt;
  }
  /** Var maskinens hand är medan den lyfter: rakt upp först och sedan framåt. */
  hand(r: Ranna, f = this.fas === 'lyfter' ? this.t / F.lyft : this.fas === 'stilla' || this.fas === 'redo' ? 0 : 1): P3 {
    const { ner, upp } = this.d.hander[r], h = mjuk(f), fram = mjuk((f - 0.25) / 0.75);
    return [ner[0] + (upp[0] - ner[0]) * fram, ner[1] + (upp[1] - ner[1]) * h, ner[2] + (upp[2] - ner[2]) * fram];
  }
  /** Tratten som hör till en propp: hur långt ner i den lillas ränna den står, och var. */
  trattU(n: number) {
    const { u, tratt } = this.d.luckor[n];
    return u + (tratt ?? F.tratt);
  }
  tratten(n: number): P3 {
    const u = this.trattU(n);
    return this.rannor.punkt(0, u, this.rannor.inat(0, u) * TRATTSIDA, 0.9 - skalen(TRATTSIDA));
  }
  /** Repets båda ändar, i u. */
  repet(n: number): [number, number] {
    const { u } = this.d.luckor[n];
    return [u + F.rep[0], u + F.rep[1]];
  }
  /** Var svansen håller i repet. */
  knopp(n: number, u: number): P3 {
    const [a, b] = this.repet(n), q = klam(u - 0.55, a, b);
    return this.rannor.punkt(1, q, this.rannor.inat(1, q) * REPSIDA, REPHOJD - skalen(REPSIDA));
  }
  /** Är luckan öppen nog att komma förbi? */
  oppen(q: LuckLage) {
    return q.oppen > 0.7;
  }
  /** Har den som luckan är till för kommit förbi? */
  private forbi(q: LuckLage) {
    const a = this.akare[this.hund(q.d.vem === 'skall' ? 1 : 0)];
    return a.lage === 'ranna' ? a.u > q.d.u + 1.2 : a.lage !== 'av' && a.lage !== 'hand' && a.lage !== 'hoppar';
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const a = this.akare[i], r = this.ranna(i);
    if (a.lage === 'av') return false;
    this.rum.bygg.knapp(i, s);
    a.t += DT;
    h.knuffar = false;
    h.snurr = 0;
    if (a.lage === 'hand') this.iHanden(h, a, r);
    else if (a.lage === 'hoppar') this.hoppar(h, i, a, r);
    else if (a.lage === 'ranna') this.aker(h, i, a, r, s);
    else if (a.lage === 'plums') this.plumsar(h, i, a, r);
    else if (a.lage === 'sjo') this.virvlar(h, a, r);
    else if (a.lage === 'ut') this.flyger(h, i, a, r);
    else this.iGradden(h, a, r);
    return true;
  }
  private byt(h: HundLage, a: Akare, lage: Akare['lage']) {
    a.lage = lage;
    a.t = 0;
    a.fran = [h.x, h.y, h.z];
  }
  private vand(h: HundLage, mal: number, fart = 10) {
    h.vinkel += kort(mal - h.vinkel) * Math.min(1, DT * fart);
  }
  private till(h: HundLage, [x, y, z]: P3) {
    Object.assign(h, { vx: (x - h.x) / DT, vy: klam((y - h.y) / DT, -14, 14), vz: (z - h.z) / DT, x, y, z });
  }
  private iHanden(h: HundLage, a: Akare, r: Ranna) {
    // Den som var mitt i ett skutt landar i handen på vägen upp.
    const [x, y, z] = this.hand(r), kvar = 1 - mjuk(a.t / 0.8), luft = Math.max(0, a.fran[1] - 14 * a.t * a.t);
    this.till(h, [x + a.fran[0] * kvar, y + 0.24 + luft, z + a.fran[2] * kvar]);
    this.vand(h, PI, 4);
    h.paMarken = luft === 0;
  }
  /** Ett skutt från handen ner i rännan. */
  private hoppar(h: HundLage, i: 0 | 1, a: Akare, r: Ranna) {
    const f = Math.min(1, a.t / F.skutt), [x, y, z] = this.rannor.punkt(r, F.start);
    this.till(h, [a.fran[0] + (x - a.fran[0]) * f, a.fran[1] + (y - a.fran[1]) * f + 4 * 1.25 * f * (1 - f), a.fran[2] + (z - a.fran[2]) * f]);
    h.paMarken = false;
    if (f < 1) return;
    this.byt(h, a, 'ranna');
    Object.assign(a, { u: F.start, w: 0, fart: 2.4, vw: 0, upp: 0, vupp: 0, rep: -1 });
    this.rum.bygg.hand('fabrik:kanplask', h.x, h.y, h.z, i, r);
    this.rum.smeta(i, 'choklad', 99);
  }
  /** Hur långt vännen har kommit. */
  private langt(a: Akare) {
    return a.lage === 'ranna' ? a.u : a.lage === 'av' || a.lage === 'hand' || a.lage === 'hoppar' ? 0 : this.d.langd + 4;
  }
  /** Så långt kommer den som ska öppna en lucka, tills vännen är förbi. */
  private gransen(a: Akare, r: Ranna) {
    let ut = 1e4;
    this.luckor.forEach((q, n) => {
      if ((q.d.vem === 'skall') !== !r || (r ? this.forbi(q) : this.oppen(q))) return;
      ut = Math.min(ut, r ? (a.rep === n || a.u > q.d.u + F.sista ? this.repet(n)[1] : q.d.u + F.sista) : this.trattU(n) + F.skallsist);
    });
    return ut;
  }
  /** Går vännens ränna precis ovanför? Där är det för lågt för ett skutt. */
  under(r: Ranna, u: number) {
    const [x, y] = this.rannor.punkt(r, u), [ax, ay] = this.rannor.punkt(r ? 0 : 1, u);
    return ay > y && Math.abs(ax - x) < 2.6;
  }
  private aker(h: HundLage, i: 0 | 1, a: Akare, r: Ranna, s: Styrning) {
    const { bygg } = this.rum, [dx, dy] = this.rannor.lut(r, a.u), n = Math.hypot(1, dx, dy), fore = a.u - this.langt(this.akare[i ? 0 : 1]), forr = a.rep;
    // Den som håller knappen nere vid repet får tag i det. Den tunga hunden bromsas, och luckan går upp.
    a.rep = r && s.hallerFormaga ? this.luckor.findIndex((q, k) => q.d.vem === 'klibb' && a.u > this.repet(k)[0] && a.u < this.repet(k)[1] + 0.3 && !this.forbi(q)) : -1;
    if (a.rep >= 0 && forr < 0) {
      bygg.hand('fabrik:taget', h.x, h.y + 0.6, h.z, i, a.rep);
      bygg.framsteg();
    }
    let mal = klam(F.fart[0] - dy * F.lut, F.fart[0] * 0.8, F.fart[1]) * (1 - this.hjalp * F.latt.fart);
    // Den som leder väntar in vännen, och den som är efter får mer fart.
    if (fore > F.lika) mal *= klam(1 - (fore - F.lika) / (F.fore - F.lika));
    else if (fore < -F.lika) mal *= 1 + Math.min(0.4, (-fore - F.lika) * 0.16);
    if (a.rep >= 0) mal = Math.min(mal, F.dra);
    const grans = Math.max(a.u, this.gransen(a, r));
    mal = Math.min(mal, (grans - a.u) * 3);
    a.fart += (mal - a.fart) * Math.min(1, DT * (mal < a.fart ? 5 : F.trog));
    a.u = Math.min(grans, a.u + (a.fart / n) * DT);
    a.studs = Math.max(0, a.studs - DT * 2.4);
    // En stängd lucka är mjuk nertill: hunden studsar tillbaka och får vänta en liten stund.
    const stangd = this.luckor.find((q) => (q.d.vem === 'skall') === !!r && !this.oppen(q) && a.u > q.d.u - NOS && a.u < q.d.u + 0.6);
    if (stangd) {
      a.u = stangd.d.u - NOS;
      if (a.fart > 1.5) {
        a.studs = 1;
        this.missar++;
        bygg.hand('fabrik:kanstuds', h.x, h.y + 0.4, h.z, i, this.luckor.indexOf(stangd));
      }
      a.fart = a.fart > 1.5 ? -a.fart * 0.4 : 0;
    }
    // Åt sidan: kurvorna trycker utåt, rännan är lägst i mitten och spaken styr emot.
    const sving = (this.rannor.lut(r, a.u + 1.5)[0] - this.rannor.lut(r, a.u - 1.5)[0]) / 3, dit = a.rep >= 0 ? this.rannor.inat(1, a.u) * 0.5 : null;
    a.vw += ((dit === null ? klam(s.x, -1, 1) * F.styr - sving * a.fart * a.fart * F.utat - a.w * 4 : (dit - a.w) * 30) - a.vw * (dit === null ? 4 : 9)) * DT;
    a.w += a.vw * DT;
    if (Math.abs(a.w) > F.brett) (a.w = Math.sign(a.w) * F.brett), (a.vw = 0);
    if (s.hopp > 0 && a.upp <= 0 && a.rep < 0 && ![0, 3, 6].some((v) => this.under(r, a.u + v))) {
      a.vupp = F.hopp;
      h.antalHopp++;
    }
    a.upp = Math.max(0, a.upp + a.vupp * DT);
    a.vupp = a.upp > 0 ? a.vupp - 12 * DT : 0;
    this.till(h, this.rannor.punkt(r, a.u, a.w, a.upp));
    this.vand(h, Math.atan2(dx + a.vw / Math.max(5, a.fart), -1));
    h.paMarken = a.upp <= 0;
    h.fast = a.rep >= 0 ? `rep${a.rep}` : '';
    if (a.u < this.d.langd) return;
    h.fast = '';
    this.byt(h, a, 'plums');
  }
  /** Över kanten och ner i sjön. */
  private plumsar(h: HundLage, i: 0 | 1, a: Akare, r: Ranna) {
    const { sjo } = this.d, f = Math.min(1, a.t / F.plums), t0 = (r ? -1 : 1) * INAT, [x, z] = [sjo.x - Math.sin(t0) * F.rho, sjo.z + Math.cos(t0) * F.rho];
    this.till(h, [a.fran[0] + (x - a.fran[0]) * f, a.fran[1] + (sjo.y - a.fran[1]) * f + 4 * 0.45 * f * (1 - f), a.fran[2] + (z - a.fran[2]) * f]);
    h.paMarken = false;
    if (f < 1) return;
    this.byt(h, a, 'sjo');
    Object.assign(a, { teta: t0, rho: F.rho });
    this.rum.bygg.hand('fabrik:sjoplums', h.x, sjo.y, h.z, i);
  }
  /** Runt i virveln. De dras åt var sitt håll, tills de är mitt emot varandra. */
  private virvlar(h: HundLage, a: Akare, r: Ranna) {
    const { sjo } = this.d, b = this.akare[this.hund(r ? 0 : 1)], fel = b.lage === 'sjo' ? kort((r ? a.teta - b.teta : b.teta - a.teta) - PI) : -1.4;
    const drar = r && this.virvel.drag < F.samtidigt, f = this.virvel.fart * (drar ? 0.3 : r ? 1 - klam(fel * 0.5, -0.4, 0.45) : 1 + klam(fel * 0.5, -0.45, 0.4));
    a.teta += f * DT;
    const gung = Math.sin(a.t * 2.6 + r * 2) * 0.05, halls = drar ? 0.45 : 0;
    a.rho += (F.rho + halls - a.rho) * Math.min(1, DT * 4);
    this.till(h, [sjo.x - Math.sin(a.teta) * a.rho, sjo.y + gung, sjo.z + Math.cos(a.teta) * a.rho]);
    this.vand(h, -a.teta - PI / 2, 8);
    h.paMarken = true;
    h.fast = drar ? 'virvelrep' : '';
  }
  /** Hålet i sjöns bortre kant. */
  get halet(): P3 {
    const { x, y, z, r } = this.d.sjo;
    return [x, y + 0.5, z - r];
  }
  /** Allt rusar ut genom hålet när proppen är borta. Den lilla följer med strömmen, och den stora släpper repet och sugs dit med svansen först. Sedan en gemensam båge ner i grädden. */
  private flyger(h: HundLage, i: 0 | 1, a: Akare, r: Ranna) {
    const { gradde } = this.d, [hx, hy, hz] = this.halet, sida = r ? 0.75 : -0.75, f = Math.min(1, a.t / F.sug), g = klam((a.t - F.sug) / F.flyger);
    if (f < 1) {
      // Först dit strömmen går, och sedan rakt ut mitt i hålet.
      const e = f ** 1.6, g_ = 1 - e, [x0, y0, z0] = a.fran, led = (p0: number, p1: number, p2: number, p3: number) => g_ ** 3 * p0 + 3 * g_ * g_ * e * p1 + 3 * g_ * e * e * p2 + e ** 3 * p3;
      this.till(h, [led(x0, x0 - Math.cos(a.teta) * 2.4, hx + sida, hx + sida), y0 + (hy - y0) * e, led(z0, z0 - Math.sin(a.teta) * 2.4, hz + 1.7, hz)]);
      this.vand(h, r ? 0 : Math.atan2(h.vx, h.vz), 9);
    } else {
      this.till(h, [hx + sida + (gradde.x - hx + sida * 0.35) * g, hy + (F.igradden - hy) * g + 4 * F.hogt * g * (1 - g), hz + (gradde.z - hz) * g]);
      h.snurr = mjuk(g * 1.08) * 2 * PI * (r ? 1 : 2);
      this.vand(h, PI, 5);
    }
    h.fast = '';
    h.paMarken = false;
    if (g < 1) return;
    h.snurr = 0;
    this.byt(h, a, 'gradde');
    this.rum.bygg.hand('fabrik:gradde', h.x, h.y, h.z, i);
    this.rum.smeta(i, 'gradde', 99);
  }
  /** Ner i grädden, en liten stund helt borta, och så upp med nosen. */
  private iGradden(h: HundLage, a: Akare, r: Ranna) {
    const ner = mjuk(a.t / 0.22), upp = mjuk((a.t - 0.75 - r * 0.12) / 0.3);
    this.till(h, [a.fran[0], a.fran[1] - ner * 0.95 + upp * 0.62, a.fran[2]]);
    this.vand(h, r ? 0.5 : -0.5, 9);
    h.paMarken = true;
  }

  // ---------- Knappen ----------
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    const a = this.akare[i], { bygg } = this.rum;
    if (a.lage === 'ranna' && vad === 'skall') {
      const n = this.luckor.findIndex((q, k) => { const t = this.tratten(k); return q.d.vem === 'skall' && !q.oppen && Math.hypot(t[0] - h.x, t[1] - h.y - 0.6, t[2] - h.z) < INST.forma.radie; }), q = this.luckor[n];
      if (!q) return;
      q.skall++;
      q.sedan = 0;
      bygg.hand('fabrik:kantratt', ...this.tratten(n), i, n);
      bygg.framsteg();
    }
    if (a.lage !== 'sjo' || this.fas !== 'virvlar') return;
    const v = this.virvel;
    if (vad === 'skall' && this.inom(0)) this.slar('skall', h);
    else if (vad === 'klibb' && this.inom(1) && v.drag > 1) this.slar('drag', h);
  }
  /** Var hunden är runt sjön, räknat från sin egen sak: den lillas tratt till vänster och den storas rep till höger. Minus är före och plus är efter. */
  vidSaken(r: Ranna) {
    return kort(this.akare[this.hund(r)].teta - (r ? 1.5 : 0.5) * PI);
  }
  /** Är hunden vid sin sak just nu? */
  inom(r: Ranna) {
    return Math.abs(this.vidSaken(r)) < this.fonster && !this.gjort;
  }
  /** Är den nästan framme vid sin sak, och vännen vid sin? Först då syns knappen, för den betyder tryck nu. När den har tryckt, eller när de har åkt förbi, är den borta till nästa varv. */
  snart(r: Ranna) {
    const f = this.vidSaken(r);
    return Math.abs(kort(f - this.vidSaken(r ? 0 : 1))) < F.takt && f > -this.fonster - F.snart && f < this.fonster && !(this.gjort && f > -this.fonster) && (r ? this.virvel.drag : this.virvel.skall) > 1;
  }
  private slar(vad: 'skall' | 'drag', h: HundLage) {
    const v = this.virvel, { bygg } = this.rum, annan = vad === 'skall' ? v.drag : v.skall;
    v[vad] = 0;
    bygg.hand(vad === 'skall' ? 'fabrik:kantratt' : 'fabrik:taget', h.x, h.y + 0.6, h.z, this.hund(vad === 'skall' ? 0 : 1), 9);
    // Drar de och skäller de precis samtidigt far proppen iväg med en gång.
    const r: Ranna = vad === 'skall' ? 0 : 1, dubbel = dubbelt(this.rum.v, this.hund(r), annan, this.vidSaken(r) / Math.max(0.6, v.fart)) && this.inom(r ? 0 : 1);
    if (annan > this.samtidigt && !(dubbel && medDatorn(this.rum.v))) return;
    if (dubbel) (v.skall = v.drag = 0), (v.traff = 1), bygg.hand('dubbel', ...this.halet);
    this.lossnar();
  }
  /** Båda på samma gång: proppen hoppar ut en bit, och andra gången far den iväg. */
  private lossnar() {
    const v = this.virvel, { bygg } = this.rum;
    v.traff++;
    v.ryck = 0;
    this.gjort = true;
    bygg.framsteg();
    bygg.hand(v.traff > 1 ? 'fabrik:poff' : 'fabrik:proppen', ...this.halet, undefined, v.traff);
    if (v.traff > 1) this.ivag();
  }
  private ivag() {
    this.nyfas('flyger');
    this.rum.v.hundar.forEach((h, i) => this.byt(h, this.akare[i], 'ut'));
  }

  // ---------- Allt som händer runt dem ----------
  private nyfas(fas: Kanfas) {
    this.fas = fas;
    this.t = 0;
    this.rum.bygg.framsteg();
  }
  steg() {
    const { v, bygg } = this.rum;
    if (this.fas === 'klar') return;
    this.t += DT;
    if (this.fas === 'stilla') {
      // Händerna sträcker sig över muren först när grinden i den är öppen.
      if (!this.lugn() || !this.rum.klart('kastet')) return;
      this.nyfas('redo');
      bygg.hand('fabrik:handerna', this.d.hander[0].ner[0], 1, this.d.hander[0].ner[2]);
    }
    this.front = Math.min(this.d.langd + 10, this.front + F.rinner * DT);
    if (this.fas === 'redo') this.vantar();
    else if (this.fas === 'lyfter' && this.t >= F.lyft) {
      this.nyfas('aker');
      v.hundar.forEach((h, i) => { this.byt(h, this.akare[i], 'hoppar'); h.antalHopp++; });
    } else if (this.fas === 'aker') {
      if (this.akare.every((a) => a.lage === 'sjo')) this.nyfas('virvlar');
    } else if (this.fas === 'virvlar') this.runtrunt();
    else if (this.fas === 'flyger' && this.akare.every((a) => a.lage === 'gradde')) this.nyfas('landat');
    else if (this.fas === 'landat' && this.t > F.graddtid) {
      this.nyfas('klar');
      v.hundar.forEach((_, i) => {
        this.akare[i].lage = 'av';
        this.rum.smeta(i as 0 | 1, 'gradde', 2.6);
        this.rum.kasta(i as 0 | 1, this.d.ut[this.ranna(i as 0 | 1)], { hojd: 1.1, tid: 0.6 });
      });
    }
    this.luckor.forEach((q, n) => this.lucka(q, n));
  }
  /** Händerna ligger på golvet. De lyfter när båda står i var sin, och den som väntar får gå av. */
  private vantar() {
    const { v, bygg } = this.rum, klara = this.ner >= 1;
    this.ner = Math.min(1, this.ner + DT / 1.5);
    if (!klara && this.ner >= 1) for (const q of this.former) q.form.setEnabled(true);
    v.hundar.forEach((h, i) => { const r = this.ranna(i as 0 | 1); this.sedan[i] = this.pa(h, r) ? 0 : this.over(h, r) ? this.sedan[i] + DT : 9; });
    this.tva = klara && this.sedan.every((q) => q < 0.9) ? this.tva + DT : 0;
    if (this.tva < 0.35) return;
    for (const q of this.former) q.form.setEnabled(false);
    this.nyfas('lyfter');
    bygg.hand('fabrik:lyftet', 0, 1, this.d.hander[0].ner[2]);
    v.hundar.forEach((h, i) => {
      const { ner } = this.d.hander[this.ranna(i as 0 | 1)];
      Object.assign(h, { ombord: `kanan${i}`, vx: 0, vy: 0, vz: 0, fast: '', knuffar: false });
      Object.assign(this.akare[i], { lage: 'hand', t: 0, fran: [h.x - ner[0], Math.max(0, h.y - 0.24), h.z - ner[2]] });
    });
  }
  /** Står hunden i sin egen hand? */
  pa(h: HundLage, r: Ranna) {
    return h.paMarken && h.y < 0.6 && this.over(h, r);
  }
  private over(h: HundLage, r: Ranna) {
    const { ner } = this.d.hander[r];
    return !h.ombord && !h.bubbla && h.y < 2.6 && Math.hypot(h.x - ner[0], h.z - ner[2]) < F.hand;
  }
  private lucka(q: LuckLage, n: number) {
    const { bygg } = this.rum, k = this.akare[this.hund(1)], e = this.akare[this.hund(0)], till = q.d.vem === 'skall' ? k : e, forr = this.oppen(q);
    q.sedan += DT;
    // Den som står och väntar framför luckan får hjälp av chokladen, som stiger tills den trycker upp den.
    q.vantat = !this.oppen(q) && till.lage === 'ranna' && till.u > q.d.u - NOS - 0.6 && till.u < q.d.u ? q.vantat + DT : 0;
    if (q.vantat > F.sjalv * (1 - this.hjalp * F.latt.sjalv)) q.sjalv = true;
    if (q.d.vem === 'skall') {
      if (q.oppen || !(q.sjalv || (q.skall >= (q.d.skall ?? 1) && q.sedan > IRORET))) return;
      q.oppen = 1;
      q.sedan = 0;
      return bygg.hand('fabrik:sprack', ...this.rannor.punkt(1, q.d.u, 0, 0.9), undefined, n);
    }
    const halls = k.lage === 'ranna' && k.rep === n, under = this.forbi(q) ? q.sedan < 0 : till.lage === 'ranna' && forr && Math.abs(till.u - q.d.u) < 1.6;
    q.oppen = klam(q.oppen + DT * (halls || q.sjalv || under ? 1 / F.upp : -1 / F.faller));
    q.drag = halls ? q.drag + Math.max(0, k.fart) * DT : Math.max(0, q.drag - DT * 6);
    if (this.oppen(q) !== forr) bygg.hand(forr ? 'fabrik:luckfall' : 'fabrik:lucka', ...this.rannor.punkt(0, q.d.u, 0, 1), undefined, n);
  }
  /** Varv efter varv, tills båda har gjort sin sak på samma gång två gånger. */
  private runtrunt() {
    const v = this.virvel, { bygg } = this.rum, f = this.vidSaken(0), bred = this.fonster;
    v.skall += DT;
    v.drag += DT;
    v.ryck += DT;
    v.fart += (F.virvel * (v.traff && !v.missar ? 1.12 : 1) * (1 - this.hjalp * F.latt.virvel) - v.fart) * Math.min(1, DT * 2);
    // Trumman räknar in: tre slag, och så nu.
    const takt = f > -2.2 && f < 0.05 && Math.abs(kort(f - this.vidSaken(1))) < F.takt ? Math.min(3, Math.floor((f + 2.1) / 0.7)) : -1;
    if (takt !== v.takt && takt >= 0) bygg.hand('fabrik:trumma', this.d.sjo.x, 3, this.d.sjo.z, undefined, takt);
    v.takt = takt;
    const kvar = -f - INST.dubbel.syns * v.fart;
    if (kvar <= 0 && kvar + v.fart * DT > 0 && takt >= 0) bygg.hand('glimt', ...this.halet);
    if (f > bred + 0.15 && f < 1.6) {
      if (!this.gjort && ++v.missar > 4) (v.traff = 1), this.lossnar();
      this.gjort = true;
    } else if (f < -bred && f > -1.6) this.gjort = false;
  }
  grepp() {
    const k = this.akare[this.hund(1)], h = this.rum.v.hundar[this.hund(1)];
    if (k.rep >= 0) { const [x, , z] = this.knopp(k.rep, k.u); return [{ id: `rep${k.rep}`, x, z }]; }
    return h.fast === 'virvelrep' ? [{ id: 'virvelrep', x: this.d.sjo.x + this.d.sjo.r, z: this.d.sjo.z }] : [];
  }
  glider(): Glid[] {
    return [...medKlocka(this, ['t'], ['ner', 'front']), ...medKlocka(this.virvel, ['skall', 'drag', 'ryck']), ...this.luckor.map((q): Glid => [q, ['oppen', 'drag']]), ...this.akare.flatMap((a): Glid[] => (a.lage === 'ranna' ? [[a, ['u', 'w', 'upp', 'studs']]] : a.lage === 'sjo' ? [[a, ['teta', 'rho']]] : []))];
  }
  losta() {
    return this.fas === 'klar' ? ['kanan'] : [];
  }

  // ---------- Datorns hund ----------
  kompis(i: 0 | 1): Styrning | null {
    const a = this.akare[i], r = this.ranna(i), { v } = this.rum;
    if (a.lage === 'av') return null;
    const ut: Styrning = { ...STILLA }, tryck: Styrning = { ...ut, formaga: 1, hallerFormaga: !!r };
    if (a.lage === 'ranna') {
      // Mot nästa ben, annars mitt i rännan.
      const ben = this.d.godis.find(([q, u]) => q === r && u > a.u - 0.3 && u < a.u + 7);
      ut.x = klam(((ben ? klam(ben[2], -F.brett, F.brett) : 0) - a.w) * 2.2, -1, 1);
      if (ben && ben[3] > 1.2 && ben[1] - a.u < a.fart * 0.36 && a.upp <= 0) ut.hopp = 1;
      if (r) {
        const n = this.luckor.findIndex((q, k) => q.d.vem === 'klibb' && !this.forbi(q) && a.u > this.repet(k)[0] + 1.2 && a.u < this.repet(k)[1] + 0.2 && this.langt(this.akare[i ? 0 : 1]) > q.d.u - 11);
        return n < 0 ? ut : { ...ut, formaga: +(a.rep < 0), hallerFormaga: true };
      }
      return this.luckor.some((q, k) => { const t = this.tratten(k), h = v.hundar[i]; return q.d.vem === 'skall' && !q.oppen && q.skall < (q.d.skall ?? 1) && q.sedan > INST.skallPaus && Math.hypot(t[0] - h.x, t[2] - h.z) < INST.forma.radie - 0.8; }) ? { ...tryck, x: ut.x } : ut;
    }
    if (a.lage !== 'sjo' || this.fas !== 'virvlar') return ut;
    // I virveln gör den sin sak lite efter mitten, eller strax efter att vännen har gjort sin. Är vännen inte framme väntar den till nästa varv.
    const [annan, egen] = r ? [this.virvel.skall, this.virvel.drag] : [this.virvel.drag, this.virvel.skall];
    if (egen > 1.5 && this.inom(r) && (annan < F.samtidigt ? annan > 0.2 : this.inom(r ? 0 : 1) && this.vidSaken(r) > F.fonster * 0.2)) return tryck;
    return { ...ut, hallerFormaga: !!r && egen < 0.35 };
  }
}
