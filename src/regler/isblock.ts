import { INST } from '../installningar';
import type { P3 } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.is;
/** En ränna i isen som blocket glider i: åt vilket håll, var den ligger i den andra ledden och hur långt den går. */
export interface Ranna { axel: 'x' | 'z'; vid: number; fran: number; till: number }
/**
 * Ett isblock på blank is. Den som knuffar sätter fart på det, och sedan glider det tills något stoppar det.
 * Stoppar vännen det på sin plats sitter det fast. Annars studsar det mot snövallen och glider hem igen, så att man alltid kan försöka på nytt.
 */
export interface Isbit {
  id: string;
  x: number;
  z: number;
  /** Golvet det står på, bredden och höjden. */
  y: number;
  b: number;
  h: number;
  /** Vem som orkar knuffa det. Bandet runt blocket har den hundens färg. */
  vem: 'skall' | 'klibb' | 'alla';
  rannor: Ranna[];
  /** Där det ska stanna, och hur långt ifrån det räcker att det blir. */
  mal: { x: number; z: number; nog: number };
  /** Vad som händer när det är framme: det blir ett trappsteg, faller ner och kilar fast sig i sprickan, kilar fast sig mot ett annat block eller smälter vid elden. */
  blir: 'steg' | 'kil' | 'krock' | 'smalter';
  /** Blocket som det ska krocka med. */
  med?: string;
}
/** Hörnet där ett block ska stanna innan det knuffas vidare åt ett nytt håll. */
const RIKT: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class IsbitLage {
  x: number;
  z: number;
  /** Farten längs rännan, i m/s. */
  vx = 0;
  vz = 0;
  klar = false;
  /** På väg hem efter en studs. */
  hem = false;
  /** Så länge det har stått still på fel plats. */
  vilat = 0;
  /** Hur långt det har sjunkit ner i sprickan eller smält, från 0 till 1. */
  f = 0;
  /** Skakar till när det stannar mot något: räknar ner från 1. */
  skak = 0;
  /** Så mycket det buktar åt sidan när någon knuffar mot vallen. */
  bukt: [number, number] = [0, 0];
  /** Hur länge någon har knuffat, och åt vilket håll. */
  tryck: { hall: number; tid: number; hund: number } = { hall: -1, tid: 0, hund: -1 };
  /** Var det var i förra steget. Bilden ritar det mellan stegen. */
  forr = { x: 0, z: 0, f: 0 };
  constructor(readonly d: Isbit, klar: boolean) {
    this.x = klar ? d.mal.x : d.x;
    this.z = klar ? d.mal.z : d.z;
    this.klar = klar;
    this.f = klar ? 1 : 0;
    this.forr = { x: this.x, z: this.z, f: this.f };
  }
  get ror() {
    return Math.hypot(this.vx, this.vz) > 0.01;
  }
  /** Så mycket lägre det står när det har fallit ner i sprickan. */
  get sjunkit() {
    return this.d.blir === 'kil' ? this.f * (this.d.h - 0.06) : 0;
  }
}

/** Alla isblock i tunnlarna. */
export class Isen {
  readonly block: IsbitLage[];
  private kroppar: Kroppen[];

  constructor(private v: Varld, private bygg: Byggare, delar: Isbit[]) {
    this.block = delar.map((d) => new IsbitLage(d, bygg.lost(d.id)));
    this.kroppar = this.block.map((q) => bygg.block({ x: q.x, topp: q.d.y + q.d.h, z: q.z, b: q.d.b, h: q.d.h, d: q.d.b, typ: 'osynlig' }));
    this.block.forEach((_, n) => this.flytta(n));
  }
  hitta(id: string) {
    return this.block.find((q) => q.d.id === id)!;
  }
  /** De som inte är framme går man runt. De andra har blivit trappsteg och broar. */
  runt(): [number, number, number][] {
    return this.block.filter((q) => !q.klar).map((q) => [q.x, q.z, q.d.b * 0.62]);
  }
  private flytta(n: number) {
    const q = this.block[n], { form } = this.kroppar[n];
    form.setTranslation({ x: q.x, y: q.d.y + q.d.h / 2 - q.sjunkit, z: q.z });
    if (q.d.blir === 'smalter' && q.f > 0.5) form.setEnabled(false);
  }
  /** Rännan som går åt ett håll från där blocket står, om det finns en. */
  private ranna(q: IsbitLage, hall: number) {
    const [dx] = RIKT[hall], axel = dx ? 'x' : 'z', tvars = axel === 'x' ? q.z : q.x, langs = axel === 'x' ? q.x : q.z;
    return q.d.rannor.find((r) => r.axel === axel && Math.abs(r.vid - tvars) < 0.55 && langs > Math.min(r.fran, r.till) - 0.6 && langs < Math.max(r.fran, r.till) + 0.6) ?? null;
  }

  steg(styr: readonly [Styrning, Styrning]) {
    this.block.forEach((q, n) => {
      q.forr = { x: q.x, z: q.z, f: q.f };
      q.skak = Math.max(0, q.skak - 2.4 * DT);
      q.bukt = [q.bukt[0] * (1 - 9 * DT), q.bukt[1] * (1 - 9 * DT)];
      if (q.klar) this.fardig(q);
      else if (q.ror) this.glid(q);
      else {
        this.knuffas(q, styr);
        this.hemat(q);
      }
      this.flytta(n);
    });
  }
  /** Det faller ner och kilar fast sig, eller smälter sakta vid elden. */
  private fardig(q: IsbitLage) {
    const fore = q.f, dx = q.d.mal.x - q.x, dz = q.d.mal.z - q.z, d = Math.hypot(dx, dz);
    if (q.d.blir === 'krock') return;
    if (d > 0.01) {
      // Det sista lilla glider det av sig själv, och den som står tätt intill får flytta på sig.
      const f = Math.min(1, (3 * DT) / d), halv = q.d.b / 2;
      q.x += dx * f;
      q.z += dz * f;
      this.v.hundar.forEach((h, i) => Math.abs(h.x - q.x) < halv + this.v.typer[i].kropp.radie && Math.abs(h.z - q.z) < halv + this.v.typer[i].kropp.radie && (h.x - q.x) * dx + (h.z - q.z) * dz > 0 && h.y < q.d.y + q.d.h - 0.2 && this.bygg.skjuts(i as 0 | 1, (dx * f) / DT, (dz * f) / DT));
      return;
    }
    if (q.d.blir === 'steg' || fore >= 1) return;
    q.f = Math.min(1, q.f + DT / (q.d.blir === 'kil' ? 0.45 : N.smalt));
    if (q.f < 1) return;
    this.bygg.hand(q.d.blir === 'kil' ? 'fjall:kil' : 'fjall:smalt', q.x, q.d.y, q.z);
    q.skak = 1;
  }

  /** Åt vilket håll hunden trycker mot ett block, eller -1. */
  private hall(q: IsbitLage, h: HundLage, i: number, s: Styrning, nara = 0.16) {
    if (h.ombord || h.bubbla || !h.paMarken || Math.abs(h.y - q.d.y) > 0.4) return -1;
    const r = this.v.typer[i].kropp.radie, l = Math.hypot(s.x, s.z), dx = q.x - h.x, dz = q.z - h.z, halv = q.d.b / 2;
    if (l < 0.4) return -1;
    return RIKT.findIndex(([x, z]) => {
      const fram = dx * x + dz * z, sida = Math.abs(dx * z - dz * x);
      return fram > halv && fram < halv + r + nara && sida < halv * 0.85 && (s.x * x + s.z * z) / l > 0.72;
    });
  }
  /** Den som trycker mot ett löst block knuffar det, och hoppar inte upp på det av sig själv. */
  trycker(h: HundLage, i: 0 | 1, s: Styrning) {
    if (this.block.some((q) => !q.klar && this.hall(q, h, i, s, 0.55) >= 0)) h.knuffar = true;
  }
  /** Den som trycker mot en sida en liten stund sätter fart på blocket. */
  private knuffas(q: IsbitLage, styr: readonly [Styrning, Styrning]) {
    const van = this.v.med('skall');
    let nu = -1, vem = -1;
    this.v.hundar.forEach((h, i) => {
      const hall = this.hall(q, h, i, styr[i]);
      if (hall < 0) return;
      // Bara den som har rätt färg orkar. Den andra trycker förgäves, så att det syns att det är vännens tur.
      h.knuffar = true;
      if (q.d.vem === 'alla' || (q.d.vem === 'skall') === (i === van)) (nu = hall), (vem = i);
    });
    if (nu < 0 || nu !== q.tryck.hall) q.tryck = { hall: nu, tid: 0, hund: vem };
    if (nu < 0) return;
    q.tryck.tid += DT;
    if (q.tryck.tid < N.knuff) return;
    q.tryck.tid = 0;
    const [x, z] = RIKT[nu], r = this.ranna(q, nu), h = this.v.hundar[vem];
    this.bygg.hand('fjall:knuff', h.x, q.d.y + 0.4, h.z, vem);
    if (!r || Math.abs((r.axel === 'x' ? q.x : q.z) - (x + z > 0 ? Math.max(r.fran, r.till) : Math.min(r.fran, r.till))) < 0.2) {
      // Åt det hållet ligger snövallen tätt intill. Den fjädrar, och blocket med.
      q.bukt = [x * 0.28, z * 0.28];
      q.skak = 0.5;
      return;
    }
    q.vx = x * N.fart;
    q.vz = z * N.fart;
    q.hem = false;
    if (r.axel === 'x') q.z = r.vid;
    else q.x = r.vid;
    this.bygg.hand('fjall:glider', q.x, q.d.y, q.z, vem);
  }

  /** Ett block som blev stående mitt i rännan glider hem av sig själv efter en stund, så att det alltid går att börja om. I kröken får det stå kvar. */
  private hemat(q: IsbitLage) {
    const dx = q.d.x - q.x, dz = q.d.z - q.z, r = this.ranna(q, dx > 0 ? 0 : 1);
    if (q.ror || q.tryck.hall >= 0 || Math.abs(dx) < 0.25 || Math.abs(dz) > 0.5 || !r || q.d.rannor.some((w) => w.axel === 'z' && Math.abs(q.x - w.vid) < 0.3)) return void (q.vilat = 0);
    const x = Math.sign(dx), halv = q.d.b / 2;
    q.vilat += DT;
    if (q.vilat < (q.hem ? N.hem : N.hem * 3)) return;
    if (this.v.hundar.some((h, i) => (h.x - q.x) * x > 0 && (h.x - q.x) * x < halv + this.v.typer[i].kropp.radie + 0.3 && Math.abs(h.z - q.z) < halv + this.v.typer[i].kropp.radie && Math.abs(h.y - q.d.y) < 1)) return;
    q.vilat = 0;
    q.hem = true;
    q.skak = 0.5;
    q.vx = x * N.fart * 0.55;
    this.bygg.hand('fjall:glider', q.x, q.d.y, q.z);
  }
  private glid(q: IsbitLage) {
    const hall = RIKT.findIndex(([x, z]) => x * q.vx + z * q.vz > 0), [x, z] = RIKT[hall], r = this.ranna(q, hall), halv = q.d.b / 2;
    let kvar = Math.hypot(q.vx, q.vz) * DT, mot = '' as '' | 'hund' | 'vall' | 'block', vem = -1, van: IsbitLage | null = null;
    const langs = q.x * x + q.z * z, slut = r ? (r.axel === 'x' ? (x > 0 ? Math.max(r.fran, r.till) : -Math.min(r.fran, r.till)) : z > 0 ? Math.max(r.fran, r.till) : -Math.min(r.fran, r.till)) : langs;
    // Hemma igen: där stannar det mjukt av sig själv.
    const hemma = q.d.x * x + q.d.z * z, stopp = q.hem && hemma > langs - 0.01 ? Math.min(slut, hemma) : slut;
    if (stopp - langs <= kvar) (kvar = Math.max(0, stopp - langs)), (mot = 'vall');
    this.v.hundar.forEach((h, i) => {
      const rad = this.v.typer[i].kropp.radie, dx = h.x - q.x, dz = h.z - q.z, fram = dx * x + dz * z, sida = Math.abs(dx * z - dz * x);
      if (h.ombord || h.bubbla || h.y > q.d.y + q.d.h - 0.15 || h.y < q.d.y - 1 || fram < 0 || sida > halv + rad - 0.12) return;
      const plats = fram - halv - rad;
      if (plats < kvar) (kvar = Math.max(0, plats)), (mot = 'hund'), (vem = i);
    });
    for (const p of this.block) {
      if (p === q || Math.abs(p.d.y - q.d.y) > 0.5 || (p.d.blir === 'smalter' && p.klar)) continue;
      const dx = p.x - q.x, dz = p.z - q.z, fram = dx * x + dz * z, sida = Math.abs(dx * z - dz * x), ihop = halv + p.d.b / 2;
      if (fram <= 0 || sida > ihop - 0.1) continue;
      const plats = fram - ihop;
      if (plats < kvar) (kvar = Math.max(0, plats)), (mot = 'block'), (van = p);
    }
    // Den som står ovanpå åker med.
    this.v.hundar.forEach((h, i) => h.paMarken && Math.abs(h.y - q.d.y - q.d.h) < 0.15 && Math.hypot(h.x - q.x, h.z - q.z) < halv + 0.2 && this.bygg.skjuts(i as 0 | 1, q.vx, q.vz));
    q.x += x * kvar;
    q.z += z * kvar;
    if (!mot) return;
    const fart = Math.hypot(q.vx, q.vz), framme = Math.hypot(q.x - q.d.mal.x, q.z - q.d.mal.z) < q.d.mal.nog;
    q.vx = q.vz = 0;
    q.skak = 1;
    if (van) return this.krock(q, van, x, z);
    if (mot === 'hund') {
      this.bygg.hand('fjall:stopp', q.x + x * halv, q.d.y + 0.4, q.z + z * halv, vem);
      this.bygg.skjuts(vem as 0 | 1, x * 22, z * 22);
      // I hörnet hugger det tag i rännan som går vidare, och på sin plats sitter det fast.
      if (framme && q.d.blir !== 'kil' && q.d.blir !== 'krock') return this.fast(q);
      const ny = q.d.rannor.find((w) => (w.axel === 'z') === !!x && Math.abs((x ? q.x : q.z) - w.vid) < 0.9);
      if (ny && x) q.x = ny.vid;
      else if (ny) q.z = ny.vid;
      return;
    }
    if (framme) return this.fast(q);
    if (q.hem) return void (q.skak = 0.3);
    // Studsen mot snövallen skickar hem det igen.
    this.bygg.hand('fjall:studs', q.x + x * halv, q.d.y + 0.4, q.z + z * halv);
    q.hem = true;
    q.vx = -x * fart * 0.8;
    q.vz = -z * fart * 0.8;
  }
  private fast(q: IsbitLage) {
    Object.assign(q, { klar: true, skak: 1 });
    this.bygg.hand('fjall:fast', q.x, q.d.y + 0.5, q.z);
    this.bygg.framsteg();
  }
  /** Två block som möts i mitten kilar fast sig i varandra och blir en trappa. Annars studsar båda hem. */
  private krock(q: IsbitLage, p: IsbitLage, x: number, z: number) {
    const mitt = (q.x + p.x) / 2, ska = q.d.med === p.d.id && !p.klar, framme = ska && Math.abs(mitt - (q.d.mal.x + p.d.mal.x) / 2) < q.d.mal.nog;
    this.bygg.hand('fjall:krock', q.x + (x * q.d.b) / 2, q.d.y + 0.6, q.z + (z * q.d.b) / 2);
    p.skak = 1;
    if (framme) {
      p.vx = p.vz = 0;
      this.fast(p);
      return this.fast(q);
    }
    q.hem = true;
    [q.vx, q.vz] = [-x * N.fart * 0.7, -z * N.fart * 0.7];
    if (!p.ror) return;
    p.hem = true;
    [p.vx, p.vz] = [x * N.fart * 0.7, z * N.fart * 0.7];
  }
  losta() {
    return this.block.filter((q) => q.klar).map((q) => q.d.id);
  }
}
/** Där hunden ska stå för att knuffa ett block åt ett håll. */
export const bakom = (q: IsbitLage, dx: number, dz: number, h: HundLage, radie: number): P3 => [q.x - dx * (q.d.b / 2 + radie + 0.05), h.y, q.z - dz * (q.d.b / 2 + radie + 0.05)];
