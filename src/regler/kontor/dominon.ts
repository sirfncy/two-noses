import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { avst, DT, HUND, klam, PI, type Del, type I, type P2, type Rum } from './grund';

const D = INST.kontor.domino;
/** En bricka är en smal pärm, hög som en dörr. */
export const BRICKA = { b: 2.7, h: 4.2, d: 0.55, mellan: 1.75 } as const;
/** Raden svänger genom korridoren: varje bricka står på (x, z) och faller åt vinkeln, där π är rakt bortåt. */
export const BRICKOR: { x: number; z: number; vinkel: number }[] = (() => {
  const ut: { x: number; z: number; vinkel: number }[] = [];
  let x = 4.4, z = -250.6;
  for (let i = 0; i < 8; i++) {
    const vinkel = PI - 0.5 + i * 0.17;
    ut.push({ x, z, vinkel });
    x += Math.sin(vinkel) * BRICKA.mellan;
    z += Math.cos(vinkel) * BRICKA.mellan;
  }
  return ut;
})();
/** Muren av flyttlådor tvärs över korridoren, och den långa brädan som faller mot den och blir en backe upp. */
export const LADMUR = { z: -271, d: 2.4, topp: 2.7, x: 4.6, b: 3.8 } as const;
export const BRADA = { x: 4.6, z: -264.6, b: 2.8, langd: Math.hypot(LADMUR.z + LADMUR.d / 2 + 264.6, LADMUR.topp) } as const;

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
  losta() { return this.klar ? ['dominon'] : []; }
  runt(): [number, number, number][] {
    if (this.r.v.hundar.every((h) => h.z < LADMUR.z)) return [];
    return this.tid < 0 ? [...BRICKOR.map((q): [number, number, number] => [q.x, q.z, 1.3]), [BRADA.x, BRADA.z, 1.4]] : BRICKOR.map((q): [number, number, number] => [...this.ligger(q), 1.2]);
  }
  mal(i: I): Mal | null {
    const { v, stor } = this.r, h = v.hundar[i], q = BRICKOR[0], rx = Math.sin(q.vinkel), rz = Math.cos(q.vinkel);
    if (this.klar) return h.z < LADMUR.z - 1.6 ? { x: h.x, z: h.z } : h.z > BRADA.z - 0.2 && Math.abs(h.x - BRADA.x) > 0.5 ? { x: BRADA.x, z: BRADA.z + 1.6, nara: 0.4 } : { x: BRADA.x, z: LADMUR.z - 2.8, nara: 0.4 };
    if (this.tid >= 0) return { x: h.x, z: h.z };
    const plats = (k: 0 | 1, ut: number): P2 => { const s = k === stor ? 0.68 : -0.68, w = v.typer[k].kropp.radie; return [q.x - rx * (BRICKA.d / 2 + w + ut) - rz * s, q.z - rz * (BRICKA.d / 2 + w + ut) + rx * s]; };
    // Den som står framför den eller mellan två brickor går ut åt sidan och runt.
    const r = v.typer[i].kropp.radie, langs = (h.x - q.x) * rx + (h.z - q.z) * rz, tvars = (h.x - q.x) * -rz + (h.z - q.z) * rx, ut = BRICKA.b / 2 + r + 0.5, hit = (l: number, t: number): Mal => ({ x: q.x + rx * l - rz * t, z: q.z + rz * l + rx * t, nara: 0.15 });
    if (langs > -(BRICKA.d / 2 + r - 0.1)) return Math.abs(tvars) < ut - 0.3 ? hit(langs, tvars >= 0 ? ut : -ut) : hit(-1.4, tvars >= 0 ? ut : -ut);
    // Ställ er bredvid varandra bakom den, och knuffa sedan samtidigt.
    const redo = HUND.every((k) => avst(v.hundar[k], ...plats(k, 0.1)) < 0.75), [x, z] = plats(i, redo ? 0.04 : 0.1);
    return redo ? { x, z, nara: 1, gor: 'knuffa', mot: [rx, rz] } : { x, z, nara: 0.2 };
  }
}
