import { INST } from '../installningar';
import { JORD, kant, kanter, kanterna, SKAL, skalX, type Bana } from './bana';

const DT = INST.steg;
/** Så mycket luft behöver en hund för att komma in bakom en sten och knuffa den därifrån. */
const LUFT = 1.15;
/** Så nära vattnet lutar stranden så att stenen rullar i av sig själv. */
const STRAND = 1.2;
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
      ...bana.godis.filter((g) => g.jord).map((g): Rundel => [g.x, g.z, JORD.r]),
      ...(k ? [...k.plattor, ...k.morotter].map((q): Rundel => [q.x, q.z, q.r + 0.3]) : []),
      ...(bana.sak ? [[bana.sak.x, bana.sak.z, 2.2] as Rundel] : []),
    ];
  }

  /** Häcken som stenen låg och täppte till. När den är undan kan den inte rulla tillbaka in i hålet. */
  hacken(x: number, z: number): Lada[] {
    const rad = this.bana.block.filter((b) => b.typ === 'mur' && b.topp >= 4 && Math.abs(b.z - z) < 1);
    return rad.length > 1 && !rad.some((b) => Math.abs(b.x - x) < b.b / 2) ? [[-this.bana.bredd / 2, this.bana.bredd / 2, rad[0].z - rad[0].d / 2, rad[0].z + rad[0].d / 2]] : [];
  }

  /** Hur långt det är till närmaste strand, och åt vilket håll. Under noll ligger platsen i vattnet. */
  private land(x: number, z: number) {
    let langd = -1, mot = 0;
    for (const { fram, bak, fri } of this.mark) {
      const a = fram + (fri.fram ? kant(fram, x) : 0) - z, b = z - bak + (fri.bak ? kant(bak, x) : 0);
      if (a < 0 || b < 0) continue;
      const da = fri.fram ? a : 99, db = fri.bak ? b : 99;
      if (Math.min(da, db) > langd) (langd = Math.min(da, db)), (mot = da < db ? 1 : -1);
    }
    return { langd, mot };
  }

  /** Ett steg. driv är farten den puttas med, eller null när ingen rör den. Ger false när den har rullat i vattnet. Det som behövs senare stannar vid stranden. */
  rulla(q: Rullande, r: number, driv: readonly [number, number] | null, sparr: Lada[], hoga: Rundel[], behovs = false) {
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
      else if (langd < STRAND) mz += mot * 1.6;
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
