import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { avst, DT, HUND, klam, type Del, type I, type Lada, type P2, type Rum, type Glid } from './grund';

const G = INST.kontor.gomt;
/** Papperskorgen står i ett hörn: väggen, krukan och lådorna tar emot den på tre sidor. Bara åt vänster är det fritt. */
export const KORG = { x: 11.4, z: -31.5, r: 0.95, h: 1.9, fri: [-1, 0] as P2, ben: [8.4, -31.5] as P2, runt: [[11.4, -34.1, 1.15], [11.3, -28.9, 1.05]] as [number, number, number][] } as const;
/** Persiennen framför fönsternischen, stolpen med snöret som drar upp den, och snörets ände som den stora tar i munnen. */
export const NISCH = { x: -11.6, z: -341.5, b: 3.2, d: 3.4, topp: 0.95 } as const, SNORE = { x: -9.3, z: -337.4 } as const, SNORANDEN = [-10.7, 0, -336.9] as const;
/** Pärmarna som ligger på hög. Den understa är en kassett som går att dra ut i ringen och blir då ett trappsteg. Böckerna i den ligger kvar och håller uppe de andra (`stod`), så att ingen kan kila in sig under dem. */
export const TRAVE = { x: -9.8, z: -396, b: 4.2, d: 3.2, steg: [1.1, 2.2, 3.3], ut: 2.3, ring: [-7.2, -392.6] as P2, stod: { x: -11.04, b: 2.82 } } as const;

/** De tre guldbenen: i papperskorgen, bakom persiennen och på toppen av pärmarna. */
export class Gomstallena implements Del {
  /** Hur korgen lutar just nu, åt x och z. 1 är på väg över. */
  readonly lut: P2 = [0, 0];
  valt: boolean;
  /** Hur långt den har fallit, från 0 till 1. */
  fall: number;
  /** Hur högt persiennen är uppdragen, och hur långt pärmen är utdragen, från 0 till 1. */
  persienn = 0;
  utdragen = 0;
  readonly trycker: [boolean, boolean] = [false, false];
  private korg;
  private lada;
  private slo;
  private studs = 0;
  constructor(private r: Rum) {
    this.valt = r.bygg.lost('korgen');
    this.fall = +this.valt;
    this.korg = r.bygg.rund(KORG.x, KORG.h, KORG.z, KORG.r, KORG.h, !this.valt);
    for (const [x, z, q] of KORG.runt) r.bygg.rund(x, 3, z, q, 3, true);
    this.slo = r.bygg.block({ x: NISCH.x + NISCH.b / 2 - 0.1, topp: 5, z: NISCH.z, b: 0.3, h: 5, d: NISCH.d, typ: 'osynlig' });
    TRAVE.steg.forEach((topp, n) => n && r.bygg.block({ x: TRAVE.x - n * 0.55, topp, z: TRAVE.z - (n - 1) * 0.35, b: TRAVE.b - (n - 1) * 0.5, h: 1.1, d: TRAVE.d - (n - 1) * 0.7, typ: 'hylla' }));
    r.bygg.block({ x: TRAVE.stod.x, topp: TRAVE.steg[0], z: TRAVE.z, b: TRAVE.stod.b, h: 1.1, d: TRAVE.d, typ: 'hylla' });
    this.lada = r.bygg.block({ x: TRAVE.x, topp: TRAVE.steg[0], z: TRAVE.z, b: TRAVE.b, h: 1.1, d: TRAVE.d, typ: 'hylla' });
  }
  glider(): Glid[] { return [[this, ['fall', 'persienn', 'utdragen']], [this.lut as object, ['0', '1']]]; }
  grepp() { return [{ id: 'persiennsnoret', x: SNORANDEN[0], z: SNORANDEN[2], r: -4.1, mun: [SNORE.x, SNORE.z] as const }, { id: 'parmringen', x: TRAVE.ring[0] - 1.6 + this.utdragen * 0.6, z: TRAVE.ring[1] - 1.6, r: -2 }]; }
  finns(vad: 'godis' | 'ben', nr: number) { return vad === 'godis' || (nr === 0 ? this.fall >= 1 : nr === 1 ? this.persienn > 0.35 : true); }

  steg() {
    this.korgen();
    const { v, bygg, stor } = this.r, S = v.hundar[stor], fore = [this.persienn, this.utdragen];
    this.persienn = klam(this.persienn + (S.fast === 'persiennsnoret' ? DT / 0.8 : -DT / 1.4), 0, 1);
    this.utdragen = klam(this.utdragen + (S.fast === 'parmringen' ? DT / 0.6 : -DT / 1.1), 0, 1);
    if (!fore[0] && this.persienn) bygg.hand('kontor:persienn', NISCH.x, 2, NISCH.z, stor, 1);
    if (fore[0] && !this.persienn) bygg.hand('kontor:persienn', NISCH.x, 2, NISCH.z, stor, 0);
    if (!fore[1] && this.utdragen) bygg.hand('kontor:parmut', TRAVE.x, 0.6, TRAVE.z, stor, 1);
    if (fore[1] && !this.utdragen) bygg.hand('kontor:parmut', TRAVE.x, 0.6, TRAVE.z, stor, 0);
    // Den som är inne i nischen kommer alltid ut: persiennen är mjuk inifrån.
    const inne = v.hundar.some((h) => Math.abs(h.x - NISCH.x) < NISCH.b / 2 && Math.abs(h.z - NISCH.z) < NISCH.d / 2 + 0.3);
    this.slo.form.setEnabled(this.persienn < 0.35 && !inne);
    const dx = this.utdragen * TRAVE.ut;
    this.lada.form.setTranslation({ x: TRAVE.x + dx, y: TRAVE.steg[0] - 0.55, z: TRAVE.z });
    // Den som står på pärmen följer med när den glider in igen.
    const fart = ((this.utdragen - fore[1]) * TRAVE.ut) / DT;
    if (fart) for (const i of HUND) { const h = v.hundar[i]; if (h.paMarken && Math.abs(h.y - TRAVE.steg[0]) < 0.15 && Math.abs(h.x - TRAVE.x - dx) < TRAVE.b / 2 + 0.2 && Math.abs(h.z - TRAVE.z) < TRAVE.d / 2 + 0.2) bygg.skjuts(i, fart, 0); }
  }
  /** Båda måste knuffa åt samma håll. Åt fel håll slår den i något och kommer tillbaka. */
  private korgen() {
    const { v, bygg } = this.r, vill: P2 = [0, 0];
    let antal = 0;
    if (this.valt) {
      if (this.fall < 1 && (this.fall = Math.min(1, this.fall + DT / 0.75)) >= 1) bygg.hand('kontor:korgduns', KORG.ben[0], 0.4, KORG.ben[1]);
      return;
    }
    for (const i of HUND) {
      const h = v.hundar[i], dx = KORG.x - h.x, dz = KORG.z - h.z, d = Math.hypot(dx, dz) || 1, f = Math.hypot(h.vx, h.vz);
      this.trycker[i] = d < KORG.r + v.typer[i].kropp.radie + 0.16 && h.y < 0.5 && f > 2 && (h.vx * dx + h.vz * dz) / (d * f) > 0.5;
      if (!this.trycker[i]) continue;
      antal++;
      h.knuffar = true;
      // Den som knuffar glider inte av den runda formen. Knuffar båda står de bredvid varandra.
      const van = v.hundar[i ? 0 : 1], rx = h.vx / f, rz = h.vz / f, sida = -(dx * -rz + dz * rx), vans = (van.x - KORG.x) * -rz + (van.z - KORG.z) * rx, plats = avst(van, KORG.x, KORG.z) < 2 ? (sida >= vans ? 0.5 : -0.5) : 0, ratt = klam((plats - sida) * 26, -8, 8);
      bygg.skjuts(i, -rz * ratt, rx * ratt);
      (vill[0] += h.vx / f), (vill[1] += h.vz / f);
    }
    const l = Math.hypot(...vill) || 1, mal = antal === 2 && l > 1.2 ? 1.05 : antal ? G.ensam : 0;
    this.studs -= DT;
    for (const k of [0, 1]) this.lut[k] += ((this.studs > 0 ? 0 : (vill[k] / l) * mal) - this.lut[k]) * Math.min(1, DT * (this.studs > 0 ? 9 : 4.2));
    if (Math.hypot(...this.lut) < 0.8 || this.studs > 0) return;
    const ll = Math.hypot(...this.lut);
    if ((this.lut[0] * KORG.fri[0] + this.lut[1] * KORG.fri[1]) / ll > 0.72) {
      this.valt = true;
      this.korg.form.setEnabled(false);
      bygg.hand('kontor:korgvalter', KORG.x, 1, KORG.z);
      bygg.framsteg();
    } else (this.studs = 0.7), bygg.hand('kontor:korgstuds', KORG.x + this.lut[0], 1.2, KORG.z + this.lut[1]);
  }
  losta() { return this.valt ? ['korgen'] : []; }
  runt(): [number, number, number][] { return [...(this.valt ? [] : [[KORG.x, KORG.z, KORG.r] as [number, number, number]]), ...KORG.runt.map((q): [number, number, number] => [...q])]; }

  hinder(): Lada[] { return [{ ...TRAVE, ...TRAVE.stod }, TRAVE, { ...TRAVE, x: TRAVE.x + this.utdragen * TRAVE.ut }]; }

  mal(n: 0 | 1 | 2, i: I): Mal | null {
    const { v, stor } = this.r, h = v.hundar[i], stark = i === stor;
    if (n === 0) {
      if (this.valt) return this.fall < 1 ? { x: h.x, z: h.z } : { x: KORG.ben[0], z: KORG.ben[1], nara: 0.3 };
      const ut = KORG.r + v.typer[i].kropp.radie + 0.06, a = (stark ? 1 : -1) * 0.5, vid = { x: KORG.x + Math.cos(a) * ut, z: KORG.z + Math.sin(a) * ut };
      // Båda ställer sig mot väggen först, och knuffar sedan samtidigt.
      const redo = HUND.every((k) => v.hundar[k].x > KORG.x + 0.6 && avst(v.hundar[k], KORG.x, KORG.z) < KORG.r + v.typer[k].kropp.radie + 0.6);
      if (h.x < KORG.x + 0.4 && avst(h, vid.x, vid.z) > 0.8) return { x: KORG.x + 1.9, z: KORG.z + (stark ? 1.2 : -1.2), nara: 0.5 };
      return redo ? { ...vid, nara: 0.75, gor: 'knuffa', mot: [-1, 0] } : { ...vid, nara: 0.12 };
    }
    if (n === 1) {
      if (stark) return { x: SNORANDEN[0] - 0.4, z: SNORANDEN[2] + 0.15, nara: 0.4, gor: 'hall' };
      return this.persienn > 0.4 ? { x: NISCH.x + 0.4, z: NISCH.z, nara: 0.3 } : { x: NISCH.x + NISCH.b / 2 + 1.2, z: NISCH.z, nara: 0.4 };
    }
    if (stark) return { x: TRAVE.ring[0] + 0.6, z: TRAVE.ring[1] - 0.2, nara: 0.4, gor: 'hall' };
    if (h.y > 2) return { x: v.bana.ben[2].x, z: v.bana.ben[2].z, nara: 0.2 };
    if (h.y > 0.9) return { x: TRAVE.x - 0.6, z: TRAVE.z - 0.1, nara: 0.2 };
    return this.utdragen > 0.95 ? { x: TRAVE.x + TRAVE.ut + 1.3, z: TRAVE.z, nara: 0.2 } : { x: TRAVE.x + TRAVE.ut + TRAVE.b / 2 + 0.9, z: TRAVE.z, nara: 0.4 };
  }
}
