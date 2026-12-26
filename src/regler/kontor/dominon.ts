import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, PI, type Del, type I, type Lada, type P2, type Rum, type Glid } from './grund';

const D = INST.kontor.domino;
/** En bricka är en smal pärm, hög som en dörr. */
export const BRICKA = { b: 2.7, h: 4.2, d: 0.55, mellan: 1.36 } as const;
/** Raden svänger genom korridoren: varje bricka står på (x, z) och faller åt vinkeln, där π är rakt bortåt. */
export const BRICKOR: { x: number; z: number; vinkel: number }[] = (() => {
  const ut: { x: number; z: number; vinkel: number }[] = [];
  let x = 4.4, z = -384.6;
  for (let i = 0; i < 10; i++) {
    const vinkel = PI - 0.5 + i * 0.132;
    ut.push({ x, z, vinkel });
    x += Math.sin(vinkel) * BRICKA.mellan;
    z += Math.cos(vinkel) * BRICKA.mellan;
  }
  return ut;
})();
/** Muren av flyttlådor tvärs över korridoren, och den långa brädan som faller mot den och blir en backe upp. */
export const LADMUR = { z: -405, d: 2.4, topp: 2.7, x: 4.6, b: 3.8 } as const;
const BRADA_Z = -398.6;
export const BRADA = { x: 4.6, z: BRADA_Z, b: 2.8, langd: Math.hypot(LADMUR.z + LADMUR.d / 2 - BRADA_Z, LADMUR.topp) } as const;

/** Dominon: när båda knuffar den första pärmen samtidigt faller hela raden, och sist en lång bräda som blir vägen upp på muren. */
export class Dominon implements Del {
  /** Hur mycket den första lutar innan den faller, från −1 till 1. */
  lut = 0;
  readonly trycker: [boolean, boolean] = [false, false];
  /** Sekunder sedan den första föll, eller −1. */
  tid = -1;
  private staende;
  private liggande;
  private backen;
  constructor(private r: Rum) {
    const { bygg } = r;
    if (bygg.lost('dominon')) this.tid = 99;
    this.staende = [...BRICKOR.map((q) => bygg.block({ x: q.x, topp: BRICKA.h, z: q.z, b: BRICKA.b, h: BRICKA.h, d: BRICKA.d, typ: 'osynlig', vrid: q.vinkel })), bygg.block({ x: BRADA.x, topp: 6, z: BRADA.z, b: BRADA.b, h: 6, d: 0.4, typ: 'osynlig' })];
    this.liggande = BRICKOR.map((q) => { const [x, z] = this.ligger(q); return bygg.rund(x, 1, z, 1.15, 1, false); });
    const z0 = BRADA.z, z1 = LADMUR.z + LADMUR.d / 2 - 0.1;
    this.backen = bygg.block({ x: BRADA.x, topp: 0.08, slutt: LADMUR.topp + 0.02, z: (z0 + z1) / 2, b: BRADA.b, h: 0.5, d: z0 - z1, typ: 'hylla' });
    this.kroppar();
  }
  private ligger = (q: { x: number; z: number; vinkel: number }): P2 => [q.x + Math.sin(q.vinkel) * 1.5, q.z + Math.cos(q.vinkel) * 1.5];
  /** Hur långt bricka n har fallit, från 0 till 1. Den sista är brädan. */
  fallit(n: number) {
    if (this.tid < 0) return 0;
    const t = (this.tid - n * D.mellan) / (n < BRICKOR.length ? D.faller : D.bradan);
    return klam(t, 0, 1) ** 2;
  }
  get klar() { return this.fallit(BRICKOR.length) >= 1; }
  private kroppar() {
    this.staende.forEach((q, n) => q.form.setEnabled(this.fallit(n) <= 0));
    this.liggande.forEach((q, n) => q.form.setEnabled(this.fallit(n) >= 1));
    this.backen.form.setEnabled(this.klar);
  }
  steg() {
    const { v, bygg } = this.r, q = BRICKOR[0], rx = Math.sin(q.vinkel), rz = Math.cos(q.vinkel);
    if (this.tid > 90) return;
    if (this.tid < 0) {
      let bak = 0, fram = 0;
      for (const i of HUND) {
        const h = v.hundar[i], r = v.typer[i].kropp.radie, langs = (h.x - q.x) * rx + (h.z - q.z) * rz, tvars = (h.x - q.x) * -rz + (h.z - q.z) * rx, fart = h.vx * rx + h.vz * rz, inne = h.y < 1 && Math.abs(tvars) < BRICKA.b / 2 + r * 0.6 && Math.abs(langs) < BRICKA.d / 2 + r + 0.2;
        this.trycker[i] = inne && langs < 0 && fart > 3;
        if (this.trycker[i]) bak++, (h.knuffar = true);
        if (inne && langs > 0 && fart < -3) fram++, (h.knuffar = true);
      }
      const mal = bak === 2 ? 1.1 : bak ? D.ensam : fram ? -D.ensam : 0, forr = this.lut;
      this.lut += (mal - this.lut) * Math.min(1, DT * 3.4);
      if (Math.abs(forr) > 0.2 && Math.abs(this.lut) <= 0.2 && !mal) bygg.hand('kontor:korgstuds', q.x, 0.4, q.z);
      if (this.lut < 0.85) return;
      this.tid = 0;
      bygg.hand('kontor:domino', q.x, 2, q.z, undefined, -1);
      bygg.framsteg();
    }
    const fore = this.staende.map((_, n) => this.fallit(n));
    this.tid += DT;
    this.staende.forEach((_, n) => {
      if (fore[n] >= 1 || this.fallit(n) < 1) return;
      const sist = n === BRICKOR.length, [x, z] = sist ? [BRADA.x, (BRADA.z + LADMUR.z + 1.2) / 2] : this.ligger(BRICKOR[n]);
      bygg.hand('kontor:domino', x, sist ? 1.4 : 0.5, z, undefined, n);
      this.undan(x, z, sist ? 2.5 : 1.15, sist);
      if (sist) bygg.framsteg();
    });
    this.kroppar();
  }
  /** Ingen blir under. Den som står där hoppar åt sidan. */
  private undan(x: number, z: number, r: number, sist: boolean) {
    for (const i of HUND) {
      const h = this.r.v.hundar[i], kropp = this.r.v.typer[i].kropp.radie;
      if (h.y > (sist ? 2 : 0.9) || (sist ? Math.abs(h.x - x) > BRADA.b / 2 + kropp || Math.abs(h.z - z) > r + kropp : avst(h, x, z) > r + kropp)) continue;
      const hall = h.x >= x ? 1 : -1;
      this.r.bagar.starta(i, [klam(x + hall * ((sist ? BRADA.b / 2 : r) + kropp + 0.7), -13, 13), 0, h.z], 0.42, 0.9);
    }
  }
  glider(): Glid[] { return [[this, ['lut', 'tid']]]; }
  losta() { return this.klar ? ['dominon'] : []; }
  runt(): [number, number, number][] {
    return this.tid < 0 || this.r.v.hundar.every((h) => h.z < LADMUR.z) ? [] : BRICKOR.map((q): [number, number, number] => [...this.ligger(q), 1.2]);
  }
  /** Medan de står är de smala väggar. Sedan är brädan en backe, som man går upp på i den låga änden. */
  hinder(): Lada[] {
    if (this.tid < 0) return [...BRICKOR.map((q) => ({ x: q.x, z: q.z, b: BRICKA.b, d: BRICKA.d, vrid: q.vinkel })), { x: BRADA.x, z: BRADA.z, b: BRADA.b, d: 0.4 }];
    return this.klar ? [{ x: BRADA.x, z: (BRADA.z + LADMUR.z + LADMUR.d / 2) / 2, b: BRADA.b, d: BRADA.z - LADMUR.z - LADMUR.d / 2 }] : [];
  }
  mal(i: I): Mal | null {
    const { v } = this.r, h = v.hundar[i], q = BRICKOR[0], rx = Math.sin(q.vinkel), rz = Math.cos(q.vinkel);
    if (this.klar) return this.upp(h);
    if (this.tid >= 0) return { x: h.x, z: h.z };
    // Ställ er bredvid varandra bakom den, var och en på sin egen sida, och knuffa sedan samtidigt.
    const tvars = (k: I) => (v.hundar[k].x - q.x) * -rz + (v.hundar[k].z - q.z) * rx, hoger: I = tvars(1) >= tvars(0) ? 1 : 0;
    const plats = (k: I, ut: number): P2 => { const s = k === hoger ? 0.68 : -0.68, w = v.typer[k].kropp.radie; return [q.x - rx * (BRICKA.d / 2 + w + ut) - rz * s, q.z - rz * (BRICKA.d / 2 + w + ut) + rx * s]; };
    const redo = HUND.every((k) => avst(v.hundar[k], ...plats(k, 0.1)) < 0.75), [x, z] = plats(i, redo ? 0.04 : 0.1);
    return redo ? { x, z, nara: 1, gor: 'knuffa', mot: [rx, rz] } : { x, z, nara: 0.2 };
  }
  /** Uppför brädan och över muren. Den som står bredvid brädan går upp på den från sidan, där den fortfarande är låg. */
  private upp(h: HundLage): Mal {
    if (h.z < LADMUR.z - 1.6) return { x: h.x, z: h.z };
    // Först upp mot krönet, och därifrån över och ner på andra sidan.
    const over: Mal = { x: BRADA.x, z: h.y > 1.3 ? LADMUR.z - 2.8 : LADMUR.z + LADMUR.d / 2 + 0.6, nara: 0.4 }, dx = h.x - BRADA.x, halv = BRADA.b / 2;
    if (h.y > 1.3 || (Math.abs(dx) < halv + 0.1 && h.z < BRADA.z)) return over;
    // Rakt framifrån när det är fritt till höger om den sista pärmen.
    const fot: P2 = [BRADA.x + 0.7, BRADA.z + 0.8];
    if (dx > -1.2 && h.z > BRADA.z - 0.3) return avst(h, ...fot) < 0.6 || (Math.abs(dx) < halv - 0.2 && h.z < BRADA.z + 0.8) ? over : { x: fot[0], z: fot[1], nara: 0.3 };
    const x = BRADA.x + Math.sign(dx) * (halv + 0.95), z = BRADA.z - 1;
    return avst(h, x, z) < 0.45 || (Math.abs(h.z - z) < 0.5 && Math.abs(dx) < halv + 0.95) ? { x: BRADA.x, z, nara: 0.2 } : { x, z, nara: 0.3 };
  }
}
