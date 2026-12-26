import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, DT, HUND, lugnet, type Del, type I, type Lada, type Rum, type Glid } from './grund';
import { KOPIATOR, type Hyssen } from './hyss';
import type { Krafterna } from './krafterna';

const K = INST.kontor.kopian;
/** Väggen av arkivskåp tvärs över ljusgården. Den är för hög att hoppa över. */
export const ARKIV = { z: -353, d: 1.1, h: 2.4 } as const;
/** Luckan som bara den som är liten kommer in genom, och den låga glasgången bakom den. Längst in sitter ringen. */
export const LUCKAN = { x: -5, b: 1.5, tak: 0.98, slut: -357.6 } as const, KOPIERING = { x: LUCKAN.x, y: 0.5, z: LUCKAN.slut + 0.12 } as const;
/** Kassaskåpet på sin räls i öppningen, från `z0` till `z1`, och bommen bakom det. Bara den som är stor får det att rulla. */
export const KASSAN = { x: 5, b: 2.9, d: 2.2, h: 2.2, z0: -353, z1: -357.2, bom: -354.4 } as const;

/**
 * Kopiatorn gör den lilla stor och den stora liten, en stund. Här måste de byta storlek med varandra.
 * Den stora är för stor för luckan, men bara hon har en svans som orkar hålla i ringen därinne. Den lyfter bommen bakom kassaskåpet, och så länge den är uppe kan den lilla, som nu är stor, rulla undan skåpet.
 */
export class Kopian implements Del {
  klar: boolean;
  /** Hur högt bommen är lyft, från 0 till 1, och hur långt skåpet har rullat, i meter. */
  bom = 0;
  rullat = 0;
  /** Hur fort det rullar just nu, i m/s, och sekunder sedan någon tog i förgäves. */
  fart = 0;
  tog = 99;
  missar = 0;
  private skap;
  private trott = 0;
  private har: [boolean, boolean] = [false, false];
  constructor(private r: Rum, private krafter: Krafterna, private hyss: Hyssen) {
    this.klar = r.bygg.lost('kopian');
    this.rullat = this.klar ? KASSAN.z0 - KASSAN.z1 : 0;
    this.skap = r.bygg.block({ x: KASSAN.x, topp: KASSAN.h, z: this.z, b: KASSAN.b, h: KASSAN.h, d: KASSAN.d, typ: 'osynlig' });
  }
  get z() { return KASSAN.z0 - this.rullat; }
  /** Bommen vilar på skåpets tak när det har rullat in under den. Då behöver ingen hålla längre. */
  get vilar() { return this.rullat > K.vilar; }
  private get lugn() { return lugnet(this.missar, K.lugnare); }
  iGangen = (h: { x: number; z: number }): boolean => Math.abs(h.x - LUCKAN.x) < LUCKAN.b / 2 && h.z < ARKIV.z + ARKIV.d / 2 + 0.3 && h.z > LUCKAN.slut;
  /** Har hunden klättrat över väggen från ryggen på en stor vän? Därifrån kommer den inte tillbaka själv, och skåpet går inte att rulla utan den. */
  fel = (i: I): boolean => {
    const h = this.r.v.hundar[i];
    return !this.klar && h.z < ARKIV.z - ARKIV.d / 2 - 0.2 && !this.iGangen(h) && !(Math.abs(h.x - KASSAN.x) < KASSAN.b / 2 + 0.1 && h.z > this.z);
  };
  glider(): Glid[] { return [[this, ['rullat', 'bom']]]; }
  grepp() { return !this.klar && !this.vilar && this.iGangen(this.r.v.hundar[this.r.stor]) ? [{ id: 'kopieringen', x: KOPIERING.x, z: KOPIERING.z, r: -4.6 }] : []; }
  hinder(): Lada[] { return [{ x: KASSAN.x, z: this.z, b: KASSAN.b, d: KASSAN.d }]; }
  steg(s: readonly [Styrning, Styrning]) {
    const { v, bygg, liten, stor } = this.r, { hyss, krafter } = this, pa = hyss.pagglas;
    this.tog += DT;
    // Ljuset har svept under den som ligger på glaset: ut kommer den i en annan storlek.
    if (pa >= 0 && hyss.kopierar > K.efter && hyss.kopierar <= K.efter + DT) {
      krafter.kopiera(pa as I, pa === liten ? K.stor : K.liten, K.tid * this.lugn);
      const h = v.hundar[pa as I];
      bygg.hand(pa === liten ? 'kontor:vaxer' : 'kontor:krymper', h.x, h.y + 0.8, h.z, pa);
    }
    // Under det låga glaset finns det inte plats att växa.
    if (this.iGangen(v.hundar[stor]) && v.typer[stor].storlek === 'liten') krafter.kopia[stor] = Math.max(krafter.kopia[stor], 0.6);
    if (this.klar) return;
    for (const i of HUND) {
      const nu = krafter.kopia[i] > 0;
      if (this.har[i] && !nu && v.moment()?.id === 'kopian') this.missar++;
      this.har[i] = nu;
    }
    const haller = v.hundar[stor].fast === 'kopieringen', forr = this.bom;
    this.bom = this.vilar ? 1 : Math.max(0, Math.min(1, this.bom + (haller ? DT : -DT * 1.4) / K.bom));
    if (this.bom >= 1 && forr < 1 && !this.vilar) bygg.hand('kontor:bomupp', KASSAN.x, 2, KASSAN.bom, stor);
    if (this.bom <= 0 && forr > 0) bygg.hand('kontor:bomner', KASSAN.x, 0.5, KASSAN.bom, stor);
    const fram = this.z + KASSAN.d / 2, trycker = HUND.filter((i) => { const h = v.hundar[i]; return s[i].z < -0.5 && h.paMarken && Math.abs(h.x - KASSAN.x) < KASSAN.b / 2 && h.z > fram && h.z < fram + v.typer[i].kropp.radie + 0.3; });
    for (const i of trycker) v.hundar[i].knuffar = true;
    const orkar = trycker.some((i) => v.typer[i].storlek === 'stor'), ivag = v.hundar.some((h) => Math.abs(h.x - KASSAN.x) < KASSAN.b / 2 + 0.5 && h.z < this.z && h.z > this.z - KASSAN.d / 2 - 1), sjalv = this.rullat > K.lossnar;
    const mal = ivag || this.bom < 0.9 ? 0 : sjalv ? K.sjalv : orkar ? K.fart : 0;
    this.fart += (mal - this.fart) * Math.min(1, DT * 6);
    if (mal && this.fart < 0.2 && this.rullat < 0.05) bygg.hand('kontor:kassarullar', KASSAN.x, 1, this.z, liten);
    if (trycker.length && !mal && !ivag && this.tog > 0.9) (this.tog = 0), bygg.hand('kontor:kassatrog', KASSAN.x, 1, this.z, trycker[0]);
    if (!mal && this.fart < 0.05) return;
    this.rullat = Math.min(KASSAN.z0 - KASSAN.z1, this.rullat + this.fart * DT);
    this.skap.form.setTranslation({ x: KASSAN.x, y: KASSAN.h / 2, z: this.z });
    if (this.rullat < KASSAN.z0 - KASSAN.z1) return;
    this.klar = true;
    this.fart = 0;
    bygg.hand('kontor:kassaframme', KASSAN.x, 1, this.z);
    bygg.framsteg();
  }
  losta() { return this.klar ? ['kopian'] : []; }

  // ---------- Datorns hund ----------
  /** Vem som ska upp på glaset nu, eller −1 när båda har bytt storlek. Den lilla först, för han väntar vid kopiatorn ändå. */
  get tur(): -1 | I {
    const { liten, stor } = this.r, { kopia } = this.krafter, inne = this.iGangen(this.r.v.hundar[stor] as HundLage);
    const uppe = this.hyss.pagglas as I;
    if (this.hyss.pagglas >= 0 && kopia[uppe] < K.tid * 0.7) return uppe;
    if (kopia[liten] < (inne ? 0.3 : K.racker)) return liten;
    return !inne && kopia[stor] < 2 ? stor : -1;
  }
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], { hyss } = this;
    if (this.klar) return i === stor && this.iGangen(h) ? this.ut(h, s) : null;
    if (h.bubbla || v.moment()?.id !== 'kopian') return null;
    const { tur } = this, ga = (x: number, z: number) => { const d = avst(h, x, z) || 1; return { ...s, x: ((x - h.x) / d) * Math.min(1, d * 1.5), z: ((z - h.z) / d) * Math.min(1, d * 1.5) }; };
    // Är vännen kvar på andra sidan väggen går den ner och väntar, för då kommer en bubbla med den.
    if (this.fel(i ? 0 : 1)) return hyss.pagglas === i ? { ...s, hopp: 1 } : s;
    if (hyss.pagglas === i) this.trott += DT;
    else if (hyss.pagglas < 0) this.trott = 0;
    // På glaset: vänta på ljuset, och ner så fort storleken är ny.
    if (hyss.pagglas === i) return this.krafter.kopia[i] > K.tid * 0.7 || this.trott > 9 ? { ...s, hopp: 1 } : s;
    if (i === stor && this.iGangen(h)) {
      if (tur === liten) return this.ut(h, s);
      if (this.vilar) return this.ut(h, s);
      return h.z < KOPIERING.z + 1.15 ? { ...s, hallerFormaga: true } : ga(LUCKAN.x, KOPIERING.z + 0.9);
    }
    if (tur === i && avst(h, ...KOPIATOR.upp) < 1.1) return hyss.pagglas < 0 ? { ...s, formaga: 1 } : s;
    if (tur >= 0 && tur !== i && avst(h, ...KOPIATOR.knapp) < 1 && h.y < 0.5) return hyss.pagglas === tur && hyss.kopierar > 1.9 && van.ombord ? { ...s, formaga: 1 } : null;
    if (tur < 0 && i === stor && v.typer[i].storlek === 'liten' && Math.abs(h.x - LUCKAN.x) < 0.22 && h.z < ARKIV.z + 2.4) return ga(LUCKAN.x, KOPIERING.z + 0.9);
    if (tur < 0 && i === liten && Math.abs(h.x - KASSAN.x) < 0.8 && Math.abs(h.z - this.z - KASSAN.d / 2) < 1.4) return this.bom > 0.8 ? { ...s, x: (KASSAN.x - h.x) * 0.5, z: -1 } : s;
    return null;
  }
  private ut = (h: HundLage, s: Styrning): Styrning => ({ ...s, x: (LUCKAN.x - h.x) * 2, z: 1 });
  mal(i: I): Mal {
    const { stor } = this.r, { tur } = this, h = this.r.v.hundar[i];
    if (this.klar) return { x: i === stor ? 1.4 : -1.4, z: -361, nara: 0.6 };
    if (tur >= 0) { const [x, z] = tur === i ? KOPIATOR.upp : KOPIATOR.knapp; return { x, z, nara: 0.6 }; }
    if (i !== stor) return { x: KASSAN.x, z: this.z + KASSAN.d / 2 + 0.7, nara: 0.2 };
    return this.iGangen(h) ? { x: KOPIERING.x, z: KOPIERING.z + 0.9, nara: 0.2, gor: 'hall' } : { x: LUCKAN.x, z: ARKIV.z + 1.5, nara: 0.12 };
  }
}
