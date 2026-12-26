import { INST } from '../installningar';
import { JORD, kanter, kanterna, SKAL, skalX, type Bana, type Tung } from './bana';
import { kant } from './kusten';

const DT = INST.steg;
/** Så mycket luft behöver en hund för att komma in bakom en sten och knuffa den därifrån. */
const LUFT = 1.15;
/** Så nära vattnet lutar stranden så att stenen rullar i av sig själv. */
const STRAND = 1.2;
/** Vattenytan. Stenen på botten sticker upp så här högt över den, och så långt ut från kanten hamnar den. Närmare skyms den av stranden. */
const YTA = -1.15, UPPE = 0.7, UT = 3;
/** Hur stor en sten är i bild, och hur hög saken är från marken till toppen. */
export const stenradie = (t: Tung) => Math.min(t.r, t.h / 2) * 1.02;
export type Lada = readonly [x0: number, x1: number, z0: number, z1: number];
export type Rundel = [x: number, z: number, r: number];
export interface Rullande { x: number; z: number; vx: number; vz: number }

/** Marken som stenarna rullar på: vad som stoppar dem, och var de rullar i vattnet. */
export class Rullmark {
  private lador: Lada[];
  /** Låga saker som stenen inte får lägga sig på, men som ingen behöver plats bakom. */
  private laga: Rundel[];
  private mark;

  constructor(private bana: Bana) {
    const halv = bana.bredd / 2;
    this.mark = bana.block.filter((b) => b.typ === 'mark' && b.topp <= 0.3).map((b) => ({ fram: b.z + b.d / 2, bak: b.z - b.d / 2, fri: kanter(bana, b) }));
    this.lador = [
      ...bana.block.filter((b) => ['mur', 'hal', 'port', 'hylla'].includes(b.typ) || (b.typ === 'mark' && b.topp > 0.3)).map(kanterna),
      [-halv - 9, -halv, bana.zMin - 9, bana.zMax + 9], [halv, halv + 9, bana.zMin - 9, bana.zMax + 9],
    ];
    const k = bana.kanna;
    this.laga = [
      ...bana.hyss.filter((h) => h.typ !== 'pol').map((h): Rundel => [h.x, h.z, h.r + 0.2]),
      ...bana.rotter.map((r): Rundel => [r.x, r.z, 1]),
      ...bana.blommor.filter((b) => b.tulpan).map((b): Rundel => [b.x, b.z, 1]),
      ...bana.portar.map(({ knapp: q }): Rundel => [q.x, q.z, q.r + 0.2]),
      ...bana.skalar.map((s): Rundel => [skalX(s), s.z, SKAL.nere + 0.2]),
      ...bana.godis.filter((g) => g.jord).map((g): Rundel => [g.x, g.z, JORD.r]), ...(bana.egna?.fritt ?? []),
      ...(k ? [...k.plattor, ...k.morotter].map((q): Rundel => [q.x, q.z, q.r + 0.3]) : []),
      ...(bana.sak ? [[bana.sak.x, bana.sak.z, 2.2] as Rundel] : []),
    ];
  }

  /** Häcken som stenen låg och täppte till. När den är undan kan den inte rulla tillbaka in i hålet. */
  hacken(x: number, z: number): Lada[] {
    const rad = this.bana.block.filter((b) => b.typ === 'mur' && b.topp >= 4 && Math.abs(b.z - z) < 1);
    return rad.length > 1 && !rad.some((b) => Math.abs(b.x - x) < b.b / 2) ? [[-this.bana.bredd / 2, this.bana.bredd / 2, rad[0].z - rad[0].d / 2, rad[0].z + rad[0].d / 2]] : [];
  }

  /** Stenen har kommit till kanten. Den ska hamna bredvid blommorna och broarna, aldrig under dem. */
  over(q: Rullande, t: Tung): Fallet {
    const r = stenradie(t), halv = this.bana.bredd / 2 - r;
    const [mot, z0] = this.mark.flatMap((m): [number, number][] => [[1, m.fram], [-1, m.bak]]).reduce((a, b) => (Math.abs(b[1] - q.z) < Math.abs(a[1] - q.z) ? b : a));
    const strand = (x: number) => z0 + mot * kant(this.bana, z0, x);
    const broar = [...this.bana.tunga, ...this.bana.maskiner].flatMap((b) => (b.bro ? [b.bro] : []));
    const ledig = (x: number) => {
      const z = strand(x) + mot * UT;
      return Math.abs(x) < halv && this.bana.blommor.every((b) => Math.hypot(b.x - x, b.z - z) > b.r + 1.1) && broar.every((b) => Math.abs(z - b.z) > b.d / 2 + 1 || Math.abs(x - b.x) > b.b / 2 + 1);
    };
    let dit = q.x;
    for (let n = 0; n < 90 && !ledig(dit); n++) dit = q.x + (n % 2 ? -1 : 1) * Math.ceil(n / 2) * 0.1;
    return new Fallet(q.x, dit, mot, strand, r, t.utseende === 'kruka' ? t.h : r * 2);
  }

  /** Hur långt det är till närmaste strand, och åt vilket håll. Under noll ligger platsen i vattnet. */
  private land(x: number, z: number) {
    let langd = -1, mot = 0;
    for (const { fram, bak, fri } of this.mark) {
      const a = fram + (fri.fram ? kant(this.bana, fram, x) : 0) - z, b = z - bak + (fri.bak ? kant(this.bana, bak, x) : 0);
      if (a < 0 || b < 0) continue;
      const da = fri.fram ? a : 99, db = fri.bak ? b : 99;
      if (Math.min(da, db) > langd) (langd = Math.min(da, db)), (mot = da < db ? 1 : -1);
    }
    return { langd, mot };
  }

  /** Ett steg. driv är farten den puttas med, eller null när ingen rör den. Ger false när den har rullat i vattnet. Det som behövs senare stannar vid stranden. strand är hur nära vattnet marken lutar. */
  rulla(q: Rullande, r: number, driv: readonly [number, number] | null, sparr: Lada[], hoga: Rundel[], behovs = false, strand = STRAND) {
    const lador = [...this.lador, ...sparr].filter((l) => q.x > l[0] - r - 3 && q.x < l[1] + r + 3 && q.z > l[2] - r - 3 && q.z < l[3] + r + 3);
    /** Riktningen ut från en låda och avståndet till den. */
    const ut = ([x0, x1, z0, z1]: Lada): [number, number, number] => {
      const dx = q.x - Math.max(x0, Math.min(x1, q.x)), dz = q.z - Math.max(z0, Math.min(z1, q.z)), d = Math.hypot(dx, dz);
      return d > 1e-6 ? [dx / d, dz / d, d] : [0, 1, 0];
    };
    let [mx, mz] = driv ?? [0, 0];
    if (!driv) {
      // Den lägger sig aldrig så nära en vägg att ingen kommer åt den, och nära vattnet rullar den i.
      const bort = (x: number, z: number, glipa: number) => { if (glipa < LUFT) (mx += (x * (LUFT - glipa)) / LUFT * 1.8), (mz += (z * (LUFT - glipa)) / LUFT * 1.8); };
      for (const l of lador) { const [x, z, d] = ut(l); bort(x, z, d - r); }
      for (const [x, z, R] of hoga) { const d = Math.hypot(q.x - x, q.z - z) || 1; bort((q.x - x) / d, (q.z - z) / d, d - R - r); }
      const { langd, mot } = this.land(q.x, q.z);
      if (behovs) mz -= mot * Math.max(0, 1 - (langd - r) / LUFT) * 1.8;
      else if (langd < strand) mz += mot * 1.6;
      if (Math.hypot(mx, mz) < 0.05) mx = mz = 0;
    }
    const f = Math.min(1, (driv ? 9 : 3) * DT);
    q.vx += (mx - q.vx) * f;
    q.vz += (mz - q.vz) * f;
    if (!driv && Math.hypot(q.vx, q.vz) < 0.02) q.vx = q.vz = 0;
    q.x += q.vx * DT;
    q.z += q.vz * DT;
    const stopp = (x: number, z: number, in_: number) => {
      if (in_ <= 0) return;
      q.x += x * in_;
      q.z += z * in_;
      const v = q.vx * x + q.vz * z;
      if (v < 0) (q.vx -= v * x), (q.vz -= v * z);
    };
    for (let n = 0; n < 2; n++) {
      for (const l of lador) { const [x, z, d] = ut(l); stopp(x, z, r - d); }
      for (const [x, z, R] of [...hoga, ...this.laga]) { const d = Math.hypot(q.x - x, q.z - z) || 1; stopp((q.x - x) / d, (q.z - z) / d, R + r - d); }
    }
    const { langd, mot } = this.land(q.x, q.z);
    if (behovs) stopp(0, -mot, r + 0.3 - langd);
    return behovs || langd >= 0;
  }
}

/** Vaggandet på kanten slutar här, i sekunder. Sedan tippar stenen. */
const VAGG = [0.17, 0.38] as const;
/** Stenen på väg i vattnet: den vaggar till på kanten, tippar runt den, faller i och rullar ut på botten. */
export class Fallet {
  /** Så långt under sin vanliga plats på marken är den. */
  y = 0;
  /** Den ligger still på botten. */
  nere = false;
  private tid = 0;
  private lut = 0;
  private fart = 0.5;
  private ut = 0;
  private vut = 0;
  private vy = 0;
  private var: 'kanten' | 'luften' | 'vattnet' | 'botten' = 'kanten';

  constructor(private fran: number, private till: number, private mot: number, private strand: (x: number) => number, private r: number, private hojd: number) {}

  /** Ett steg. Säger till när den slår i vattnet och när den når botten. */
  steg(q: Rullande): 'stenplask' | 'stenbotten' | null {
    const { r } = this, t = (this.tid += DT), mjukt = (a: number) => { const f = Math.max(0, Math.min(1, a)); return f * f * (3 - 2 * f); };
    let hande: 'stenplask' | 'stenbotten' | null = null;
    if (this.var === 'kanten') {
      if (t < VAGG[1]) this.lut = t < VAGG[0] ? 0.15 * mjukt(t / VAGG[0]) : 0.03 + 0.12 * (1 - mjukt((t - VAGG[0]) / (VAGG[1] - VAGG[0])));
      else {
        this.fart += 14 * Math.sin(this.lut) * DT;
        this.lut += this.fart * DT;
      }
      this.ut = r * Math.sin(this.lut);
      this.y = r * Math.cos(this.lut) - r;
      if (this.lut > 0.9) {
        this.var = 'luften';
        this.vut = this.fart * r * Math.cos(this.lut);
        this.vy = -this.fart * r * Math.sin(this.lut);
      }
    } else if (this.var === 'luften') {
      this.vy -= 14 * DT;
      this.y += this.vy * DT;
      this.ut += this.vut * DT;
      if (this.y < YTA) (this.var = 'vattnet'), (hande = 'stenplask');
    } else {
      // Vattnet bromsar. På botten studsar den till en aning och rullar klart.
      const botten = YTA + UPPE - this.hojd;
      this.vy += (-2.2 - this.vy) * 5 * DT;
      this.y += this.vy * DT;
      if (this.y < botten) {
        this.y = botten;
        this.vy *= -0.35;
        if (this.var === 'vattnet') (this.var = 'botten'), (hande = 'stenbotten');
      }
      this.ut += (UT - this.ut) * 2.6 * DT;
      this.nere = this.var === 'botten' && UT - this.ut < 0.01;
    }
    q.x = this.fran + (this.till - this.fran) * mjukt((t - VAGG[0]) / 1.9);
    q.z = this.strand(q.x) + this.mot * this.ut;
    return hande;
  }
  /** Så högt över vattnet når den, för tassarna. */
  static topp = YTA + UPPE;
}
