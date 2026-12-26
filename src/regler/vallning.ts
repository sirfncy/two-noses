import { INST } from '../installningar';
import type { Block, Rot, Yta } from './bana';

/** Fåren står i vägen. Skallet får dem att springa, och den som kan hålla fast lyfter grinden så att de kan skutta in i sin hage. */
export interface Vall {
  id: string;
  /** Där fåren står och äter: x, z, åt vilket håll de tittar och hur stora de är. Den sista ligger och sover och behöver ett skall till. */
  hem: [x: number, z: number, vinkel: number, storlek: number][];
  /** Så långt springer de som mest. */
  yta: Yta;
  /** Fårens grind i staketet, och hur bred den är. */
  grind: { x: number; z: number; b: number };
  /** Spaken med repet som lyfter grinden. */
  rep: Rot;
  /** Hagen på andra sidan. Dit kommer bara fåren. */
  hage: Yta;
  /** Grinden över vägen. Den går upp när alla får är inne. */
  vag: Block;
}
export type VallHandelse = 'farskutt' | 'farvaken' | 'farstopp' | 'farhopp' | 'farinne' | 'fargrind' | 'vagoppen';
type Hand = (typ: VallHandelse, x: number, y: number, z: number, nr?: number) => void;

export interface Far {
  x: number;
  y: number;
  z: number;
  vinkel: number;
  storlek: number;
  /** Förra steget, så att bilden kan glida emellan. */
  forr: { x: number; y: number; z: number; vinkel: number };
  /** Så fort det rör sig, i meter per sekund. */
  fart: number;
  /** Sekunder kvar som det springer undan. */
  radd: number;
  /** Från 0 till 1 medan det skuttar in genom grinden, annars −1. */
  hopp: number;
  inne: boolean;
  sover: boolean;
}

const V = INST.vall, DT = INST.steg;
/** Så långt framför grinden samlas de. */
const FRAMFOR = 1.95;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), narmast = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

/** En flock får som ska vallas. Inget här beror på slumpen, så samma tryck ger samma flock. */
export class Vallning {
  readonly far: Far[];
  /** Hur långt ner spaken är dragen, 0–1. Då är grinden lika långt upp. */
  ner = 0;
  nerForr = 0;
  klar: boolean;
  /** Sekunder sedan någon skrämde fåren. */
  lugna = 99;
  /** Staketet runt hagen som en rad runda saker, för datorns hund. */
  readonly runt: [number, number, number][];
  private inre: { fran: [number, number]; start: [number, number]; takt: number; klagat: boolean }[];
  /** Sekunder sedan ett får hoppade. De tar ett i taget. */
  private sedan = 9;
  private vantar = 0;
  /** Så mycket längre än vanligt som de står kvar innan de går hem till höet, i sekunder. */
  private talamod = 0;

  constructor(readonly v: Vall, klar: boolean) {
    this.klar = klar;
    this.far = v.hem.map(([hx, hz, hv, storlek], i) => {
      const [x, z] = klar ? this.bete(i) : [hx, hz], vinkel = klar ? i * 1.9 : hv;
      return { x, y: 0, z, vinkel, storlek, forr: { x, y: 0, z, vinkel }, fart: 0, radd: 0, hopp: -1, inne: klar, sover: !klar && i === v.hem.length - 1 };
    });
    this.inre = v.hem.map(() => ({ fran: [0, 0], start: [0, 0], takt: 0, klagat: false }));
    const { hage: [x0, , z0, z1] } = v, bort = Math.max(...v.hem.map((h) => h[0])) + 14, stolpe = 0.75;
    this.runt = [
      [v.rep.x, v.rep.z, 0.35],
      ...Array.from({ length: Math.ceil((z1 - z0) / stolpe) }, (_, k): [number, number, number] => [x0, z0 + k * stolpe, 0.25]),
      ...Array.from({ length: Math.ceil((bort - x0) / stolpe) }, (_, k): [number, number, number] => [x0 + k * stolpe, z0, 0.25]),
    ];
  }

  get oppen() {
    return this.ner > 0.7;
  }
  /** Fåren som inte har hoppat in än. */
  get ute() {
    return this.far.filter((q) => !q.inne);
  }
  /** Det får som är längst från grinden. Det är det man ska hämta. */
  get sist(): Far | null {
    const { x, z } = this.v.grind, bort = (q: Far) => Math.hypot(q.x - x, q.z - z);
    return this.ute.filter((q) => q.hopp < 0).sort((a, b) => bort(b) - bort(a))[0] ?? null;
  }
  /** Var i hagen de betar sedan, långt åt sidan. */
  private bete(i: number): [number, number] {
    const [, x1, z0, z1] = this.v.hage;
    return [x1 - 2 - ((i * 2) % 5) * 1.7, z0 + 1.7 + (((i * 3) % 5) / 4) * (z1 - z0 - 3.4)];
  }

  /** Någon skäller. De som hör det springer undan, men den som sover vaknar bara. */
  skall(x: number, z: number, hand: Hand) {
    if (this.klar) return;
    this.far.forEach((q, i) => {
      if (q.inne || q.hopp >= 0 || Math.hypot(q.x - x, q.z - z) > INST.forma.radie + 0.6) return;
      this.lugna = 0;
      hand(q.sover ? 'farvaken' : 'farskutt', q.x, 1, q.z, i);
      if (q.sover) return void (q.sover = false);
      q.radd = V.radd + i * 0.06;
      this.inre[i].fran = [x, z];
      this.inre[i].klagat = false;
    });
  }

  steg(hundar: { x: number; z: number; r: number }[], haller: boolean, hand: Hand) {
    const { grind: g, vag } = this.v, oppen = this.oppen;
    this.nerForr = this.ner;
    this.ner = klam(this.ner + ((haller && !this.klar ? 1 : -1) * DT) / V.grind, 0, 1);
    if (this.oppen !== oppen) hand('fargrind', g.x, 1.3, g.z, +this.oppen);
    this.sedan += DT;
    // Har de varit på väg och går hem igen väntar de längre nästa gång.
    if (this.lugna <= V.lugn + this.talamod && this.lugna + DT > V.lugn + this.talamod && this.far.some((q, i) => !q.inne && Math.hypot(q.x - this.v.hem[i][0], q.z - this.v.hem[i][1]) > 1.5)) (this.lugna = Infinity), (this.talamod = Math.min(V.mest, this.talamod + V.talamod));
    this.lugna += DT;
    this.far.forEach((q, i) => {
      Object.assign(q.forr, { x: q.x, y: q.y, z: q.z, vinkel: q.vinkel });
      if (q.hopp >= 0) this.hoppar(q, i, hand);
      else if (q.inne) this.betar(q, i);
      else this.gar(q, i, hundar, hand);
      q.fart = Math.hypot(q.x - q.forr.x, q.z - q.forr.z) / DT;
    });
    if (this.klar || this.far.some((q) => !q.inne) || (this.vantar += DT) < V.vantar) return;
    this.klar = true;
    hand('vagoppen', vag.x, 2, vag.z);
  }

  /** Vänder sig mjukt och går dit nosen pekar. */
  private mot(q: Far, i: number, dx: number, dz: number, fart: number) {
    const n = this.inre[i], snett = narmast(Math.atan2(dx, dz) - q.vinkel);
    q.vinkel = narmast(q.vinkel + klam(snett, -V.vrid * DT, V.vrid * DT));
    n.takt += klam(fart - n.takt, -14 * DT, 16 * DT);
    const f = n.takt * Math.max(0.1, Math.cos(snett)) * DT;
    q.x += Math.sin(q.vinkel) * f;
    q.z += Math.cos(q.vinkel) * f;
  }
  /** De andra fåren får plats bredvid. */
  private isar(q: Far, inne: boolean) {
    for (const o of this.far) {
      if (o === q || o.inne !== inne || o.hopp >= 0) continue;
      const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz) || 0.01, minst = V.r * (q.storlek + o.storlek);
      // Den som ligger och sover flyttar sig inte för de andra.
      if (d < minst && !q.sover) (q.x += (dx / d) * Math.min(minst - d, 3 * DT)), (q.z += (dz / d) * Math.min(minst - d, 3 * DT));
    }
  }

  private gar(q: Far, i: number, hundar: { x: number; z: number; r: number }[], hand: Hand) {
    const { grind: g, yta: [x0, x1, z0, z1], hem } = this.v, n = this.inre[i];
    q.radd = Math.max(0, q.radd - DT);
    // Platsen framför grinden, där de samlas.
    const dx = g.x - q.x, dz = g.z + FRAMFOR - q.z, l = Math.hypot(dx, dz) || 1, sjalv = this.oppen && l < V.sjalv && !q.sover;
    if (q.radd > 0 || sjalv) {
      // Bort från den som skällde, men helst mot grinden. De som är framme hoppar i utan att någon skäller igen.
      const bx = q.x - n.fran[0], bz = q.z - n.fran[1], b = Math.hypot(bx, bz) || 1, w = q.radd > 0 && l > 2.5 ? 0.75 * Math.max(0, 1 - b / 6) : 0;
      const fart = this.oppen ? V.fart : V.fart * klam((l - 0.4) / 1.4, 0, 1);
      this.mot(q, i, dx / l + (bx / b) * w, dz / l + (bz / b) * w, fart);
      if (!this.oppen && l < 1.9) {
        // Stängt! De ställer sig och tittar på grinden.
        q.vinkel = narmast(q.vinkel + klam(narmast(Math.PI - q.vinkel), -7 * DT, 7 * DT));
        if (!n.klagat) hand('farstopp', q.x, 1, q.z, i);
        n.klagat = true;
      }
    } else if (this.lugna > V.lugn + this.talamod && !q.sover) {
      // Det var visst inget farligt. De går tillbaka till höet.
      const [hx, hz, hv] = hem[i], tx = hx - q.x, tz = hz - q.z, t = Math.hypot(tx, tz);
      if (t > 0.12) this.mot(q, i, tx, tz, Math.min(V.ga, 0.3 + t));
      else (n.takt = 0), (q.vinkel = narmast(q.vinkel + klam(narmast(hv - q.vinkel), -3 * DT, 3 * DT)));
    } else n.takt = Math.max(0, n.takt - 14 * DT);
    this.isar(q, false);
    for (const h of hundar) {
      // De kliver åt sidan för en hund som kommer nära, så att ingen fastnar.
      const ax = q.x - h.x, az = q.z - h.z, a = Math.hypot(ax, az) || 0.01, minst = h.r + 0.6 * q.storlek;
      const ut = a < minst ? Math.min(minst - a, 7 * DT) : q.sover ? 0 : Math.max(0, 1 - (a - minst) / V.skygg) * 1.5 * DT;
      q.x += (ax / a) * ut;
      q.z += (az / a) * ut;
    }
    q.x = klam(q.x, x0, x1);
    q.z = klam(q.z, z0, z1);
    if (!this.oppen || this.sedan < V.mellan || q.sover || !(q.radd > 0 || sjalv) || Math.abs(q.x - g.x) > g.b / 2 - 0.5 * q.storlek || q.z > g.z + FRAMFOR + 0.5) return;
    q.hopp = 0;
    n.start = [q.x, q.z];
    this.sedan = 0;
    hand('farhopp', q.x, 0.6, q.z, i);
  }

  private hoppar(q: Far, i: number, hand: Hand) {
    const { grind: g } = this.v, n = this.inre[i], [sx, sz] = n.start;
    q.hopp += DT / V.hopp;
    const f = Math.min(1, q.hopp);
    q.x = sx + (klam(sx, g.x - 0.7, g.x + 0.7) + 0.5 - sx) * f;
    q.z = sz + (g.z - 2.3 - sz) * f;
    q.y = 4 * V.hojd * f * (1 - f);
    q.vinkel = narmast(q.vinkel + klam(narmast(Math.PI - q.vinkel), -12 * DT, 12 * DT));
    if (q.hopp < 1) return;
    Object.assign(q, { hopp: -1, inne: true, y: 0, radd: 0 });
    n.takt = 4;
    hand('farinne', q.x, 0, q.z, this.far.length - this.ute.length - 1);
  }

  /** Inne i hagen springer de bort åt sidan och börjar beta. */
  private betar(q: Far, i: number) {
    const [bx, bz] = this.bete(i), dx = bx - q.x, dz = bz - q.z, d = Math.hypot(dx, dz);
    if (d > 0.25) {
      this.mot(q, i, dx, dz, Math.min(V.fart * 0.86, 0.5 + d));
      this.isar(q, true);
    } else this.inre[i].takt = 0;
  }
}
