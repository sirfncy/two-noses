import { INST } from '../installningar';
import { Benbararna } from './myror';
import type { Byggare, Egna, Kroppen, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';

/**
 * Vattenspridaren i Trädgården. Den sprutar en solfjäder av vatten tvärs över vägen, och den som går in i den blåses tillbaka och blir blöt.
 * Den stora är tung nog att klämma åt slangen, och då sinar vattnet. Den lilla springer förbi och vrider av kranen på andra sidan, genom att springa på ratten.
 */
const { spridare: S, steg: DT } = INST;
const mot = (a: number, b: number, steg: number) => a + Math.max(-steg, Math.min(steg, b - a));

/** Platserna, som banan, bilden och testerna läser. `tass` är där den stora ställer sig på slangen. */
export const SPRIDAREN = { x: 0, z: -148.6, kran: { x: 2.7, z: -152.9, r: 0.8, hojd: 0.52 }, tass: { x: 3.1, z: -144.3 } };
const { kran: K, tass: T } = SPRIDAREN;
/** Slangen från kranen, under vattnet, runt till tassen och fram till spridaren. */
const PUNKTER: [x: number, z: number][] = [[K.x + 0.5, K.z - 0.1], [4.35, -151.7], [4.75, -148.9], [4.35, -146], [T.x, T.z], [1.5, -144.6], [0.35, -146], [0, -147.9]];
/** Slangens tjocklek, och hur högt över marken mitten av den ligger. */
export const SLANG = { r: 0.1, y: 0.05 };
/** Plattan som ligger på slangen: radien, och hur högt ovansidan är när den är uppe och nere. */
export const KLAMMAN = { r: 0.92, uppe: 0.28, nere: 0.19 };
/** Var slangen går: s är 0 vid kranen och 1 vid spridaren. En mjuk kurva genom punkterna. */
export function slangen(s: number): [x: number, z: number] {
  const n = PUNKTER.length - 1, q = Math.min(n - 1e-6, Math.max(0, s * n)), i = Math.floor(q), f = q - i, p = (k: number) => PUNKTER[Math.max(0, Math.min(n, k))];
  const kurva = (k: 0 | 1) => { const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]]; return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
  return [kurva(0), kurva(1)];
}
/** Så långt längs slangen står den stora. */
export const VID_TASSEN = 4 / (PUNKTER.length - 1);

export class Spridaren implements Tillagg {
  klar: boolean;
  /** Hur mycket det sprutar, från 0 till 1. */
  sprut: number;
  /** Hur hårt slangen kläms åt. */
  klam = 0;
  /** Hur stor bulan på slangen är, där vattnet samlas bakom tassen. */
  bula = 0;
  /** Hur långt ratten har snurrat, i varv. */
  varv = 0;
  /** Så många gånger har någon blivit blöt. Varje gång rätar slangen ut sig lite långsammare när den stora släpper den. */
  private blota = 0;
  /** Sekunder kvar som var och en skakar av sig vattnet. */
  readonly blot: [number, number] = [0, 0];
  /** Vem som springer på ratten, och hur länge. */
  pa: 0 | 1 | null = null;
  private tid = 0;
  private fran: [number, number, number] = [0, 0, 0];
  private sida: [number, number] = [1, 1];
  private platta: Kroppen;
  /** Myrorna som bär på ett ben, när banan har ett sådant. */
  readonly myror: Benbararna | null;

  constructor(private v: Varld, private bygg: Byggare) {
    const nr = v.bana.godis.findIndex((g) => g.egen);
    this.myror = nr < 0 ? null : new Benbararna(v, bygg, nr);
    this.klar = bygg.lost('spridaren');
    this.sprut = this.klar ? 0 : 1;
    bygg.rund(K.x, K.hojd, K.z, K.r, K.hojd + 0.05, true);
    bygg.block({ x: SPRIDAREN.x, topp: 0.44, z: SPRIDAREN.z, b: 1.8, h: 0.5, d: 0.6, typ: 'osynlig' });
    this.platta = bygg.rund(T.x, KLAMMAN.uppe, T.z, KLAMMAN.r, 0.5, true);
    // Slangen är låg, men den som går över den ska kliva på den och inte igenom den.
    const N = 20;
    for (let i = 0; i < N; i++) {
      const a = slangen(i / N), b = slangen((i + 1) / N), dx = b[0] - a[0], dz = b[1] - a[1];
      bygg.block({ x: (a[0] + b[0]) / 2, topp: SLANG.y + SLANG.r, z: (a[1] + b[1]) / 2, b: SLANG.r * 1.5, h: 0.3, d: Math.hypot(dx, dz), typ: 'osynlig', vrid: Math.atan2(dx, dz) });
    }
  }
  /** Hur högt plattans ovansida är just nu. */
  get plattan() {
    return KLAMMAN.uppe + (KLAMMAN.nere - KLAMMAN.uppe) * this.klam;
  }
  /** Är det torrt nog att springa förbi? */
  get torrt() {
    return this.sprut < S.torrt;
  }

  formaga(h: HundLage, _i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad === 'skall') this.myror?.skall(h);
  }
  steg() {
    this.myror?.steg();
    const { hundar, typer } = this.v;
    const forr = this.klam, tryck = Math.max(0, ...hundar.map((h, i) => (h.paMarken && !h.ombord && !h.bubbla && Math.hypot(h.x - T.x, h.z - T.z) < S.nara ? (typer[i].storlek === 'stor' ? 1 : S.latt) : 0)));
    this.klam = mot(this.klam, tryck, DT / (tryck < this.klam ? S.klam + S.vanare.langre * this.blota : S.klam));
    this.platta.form.setTranslation({ x: T.x, y: this.plattan - 0.25, z: T.z });
    if (!this.klar && forr < 1 && this.klam >= 1) this.bygg.hand('tradgard:klams', T.x, 0.2, T.z);
    if (!this.klar && forr >= 1 && this.klam < 1) this.bygg.hand('tradgard:slapps', T.x, 0.2, T.z);
    this.bula = !this.klar && this.klam > 0.9 ? mot(this.bula, 1, DT / S.bula) : mot(this.bula, 0, DT / 0.35);
    this.sprut = mot(this.sprut, this.klar ? 0 : 1 - this.klam, DT / (this.klar || this.klam > 0 ? S.sinar : S.kommer));
    hundar.forEach((h, i) => {
      this.blot[i] = Math.max(0, this.blot[i] - DT);
      h.skakar = Math.min(1, this.blot[i] * 5);
      const d = h.z - SPRIDAREN.z;
      if (Math.abs(d) > 0.25) this.sida[i] = Math.sign(d);
      // Vattnet skjuter tillbaka den som går in i det, åt det håll den kom ifrån.
      if (this.torrt || h.ombord || h.bubbla || Math.abs(d) > S.bredd || h.y > 4) return;
      // I kanten skjuter det svagare. Då står hunden stadigt och spjärnar emot i stället för att kastas ut och in.
      this.bygg.skjuts(i as 0 | 1, 0, this.sida[i] * S.kraft * this.sprut * Math.min(1, (S.bredd - Math.abs(d)) / S.kant));
      if (!this.blot[i]) this.blota = Math.min(S.vanare.mest, this.blota + 1);
      if (this.blot[i] < S.skakar * 0.4) this.bygg.hand('tradgard:blot', h.x, h.y + 0.5, h.z, i);
      this.blot[i] = S.skakar;
    });
  }

  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    return !this.klar && this.pa === null && this.v.typer[i].storlek === 'liten' && h.y < 1 && h.z < SPRIDAREN.z - S.bredd && Math.hypot(h.x - K.x, h.z - K.z) < K.r + 1.6 ? { typ: 'egen', id: 'kranen' } : null;
  }
  gor(h: HundLage, i: 0 | 1) {
    Object.assign(this, { pa: i, tid: 0, fran: [h.x, h.y, h.z] });
    this.bygg.hand('tradgard:upp', h.x, h.y, h.z, i);
    this.bygg.framsteg();
  }
  /** Upp på ratten, springa så att den snurrar under tassarna, och ner igen. */
  styr(h: HundLage, i: 0 | 1): boolean {
    if (this.pa !== i) return false;
    this.tid += DT;
    const upp = Math.min(1, this.tid / S.hopp), t = this.tid - S.hopp, ner = Math.max(0, Math.min(1, (t - S.springer) / S.hopp)), [fx, fy, fz] = this.fran, X = K.x, Z = K.z + 0.28, UT = [K.x - 1.9, K.z + 0.7];
    const vrid = Math.PI / 2 - h.vinkel, bage = (f: number) => Math.sin(f * Math.PI) * 0.75;
    h.vinkel += Math.atan2(Math.sin(vrid), Math.cos(vrid)) * Math.min(1, DT * 12);
    if (ner > 0) Object.assign(h, { x: X + (UT[0] - X) * ner, y: K.hojd * (1 - ner) + bage(ner) * 0.7, z: Z + (UT[1] - Z) * ner, vx: 0, vz: 0, vy: 0, paMarken: false });
    else Object.assign(h, { x: fx + (X - fx) * upp, y: fy + (K.hojd - fy) * upp + bage(upp), z: fz + (Z - fz) * upp, vx: t > 0 ? 5.5 : 0, vz: 0, vy: 0, paMarken: t > 0 });
    if (t > 0 && ner <= 0) {
      // Ratten tar fart, snurrar och bromsar in.
      const fart = Math.sin(Math.min(1, t / S.springer) * Math.PI) ** 0.6;
      if (Math.floor((this.varv + fart * DT * S.varv) * 5) > Math.floor(this.varv * 5)) this.bygg.hand('tradgard:ratten', K.x, K.hojd, K.z, i);
      this.varv += fart * DT * S.varv;
    }
    if (!this.klar && t >= S.springer) {
      this.klar = true;
      this.bygg.hand('tradgard:avstangd', SPRIDAREN.x, 0.6, SPRIDAREN.z);
      this.bygg.framsteg();
    }
    if (ner >= 1) (this.pa = null), Object.assign(h, { y: 0, paMarken: true });
    return true;
  }
  runt(): [number, number, number][] {
    return [[K.x, K.z, K.r], [SPRIDAREN.x, SPRIDAREN.z, 0.95]];
  }
  losta() {
    return this.klar ? ['spridaren'] : [];
  }
}

export const tradgardens: Egna = { skapa: (v, bygg) => new Spridaren(v, bygg), pussel: [{ id: 'spridaren', z: SPRIDAREN.z }], fritt: [[T.x, T.z, KLAMMAN.r + 0.2]] };
export const spridare = (v: Varld) => v.egna as Spridaren;
