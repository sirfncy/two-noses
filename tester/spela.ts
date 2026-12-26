import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import type { Bana } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { Varld, type Sparat } from '../src/regler/varld';

/** Hjälp för testerna: spela en bana med datorstyrda hundar, som alltid gör exakt likadant. */
export const spelare = (bana: Bana) => {
  const skapa = async (sparat?: Sparat) => {
    const v = await Varld.skapa(HUNDAR, bana, sparat);
    v.auto[0] = v.auto[1] = true;
    return v;
  };
  const vidSkal = (skal: number, losta: string[] = []): Sparat => ({ v: 2, bana: bana.id, skal, losta, godis: [], ben: [], klar: false, skalar: bana.skalar.length });
  async function spela(o: { bara?: 0 | 1; sparat?: Sparat; sekunder?: number; extra?: boolean; till?: (v: Varld) => boolean; varje?: (v: Varld) => void } = {}) {
    const v = await skapa(o.sparat), k = [new Kompis(true, o.extra), new Kompis(true, o.extra)], slut = (o.sekunder ?? 480) / INST.steg;
    let n = 0;
    for (; n < slut && !v.klar && !o.till?.(v); n++) {
      const s = ([0, 1] as const).map((i): Styrning => (o.bara === undefined || o.bara === i ? k[i].las(v, i) : STILLA));
      v.steg([s[0], s[1]]);
      o.varje?.(v);
    }
    return { v, tid: n * INST.steg, moment: v.moment()?.id, lage: v.hundar.map((h) => [h.x, h.y, h.z].map((q) => +q.toFixed(1))) };
  }
  /** Skålen närmast före ett moment. */
  const skalFore = (id: string) => { const m = bana.moment.find((q) => q.id === id)!; return bana.skalar.filter((s) => s.z > m.z).length - 1; };
  return { skapa, vidSkal, spela, skalFore };
};
/** Går mot en punkt och hoppar hela tiden om det behövs. */
export const mot = (v: Varld, i: 0 | 1, x: number, z: number, hopp = false): Styrning => {
  const h = v.hundar[i], dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
  return d < 0.12 ? STILLA : { ...STILLA, x: (dx / d) * Math.min(1, d), z: (dz / d) * Math.min(1, d), hopp: hopp && h.paMarken ? 1 : 0 };
};
/** Ställer en hund på en plats, utan att den går dit. */
export const stall = (v: Varld, i: 0 | 1, x: number, z: number, y = 0) => {
  const w = v as unknown as { satt: (h: unknown, i: number, x: number, y: number, z: number) => void; inre: { mitt: number; trygg: number[]; kropp: { setTranslation: (p: object, a: boolean) => void } }[] }, h = v.hundar[i];
  Object.assign(h, { vx: 0, vy: 0, vz: 0, bubbla: 0, ombord: '', paMarken: true });
  w.satt(h, i, x, y, z);
  w.inre[i].kropp.setTranslation({ x, y: y + w.inre[i].mitt, z }, true);
  w.inre[i].trygg = [x, y, z];
};
/** Spelaren går framåt själv när momentet inte kräver något, som en människa skulle göra. Datorn är en vanlig kompis. */
export async function medKompis(bana: Bana, dator: 0 | 1, sekunder = 560) {
  const v = await spelare(bana).skapa(), jag = new Kompis(true), ai = new Kompis(), langst: Record<string, number> = {};
  let sist = -1, still = 0;
  for (let n = 0; n < sekunder / INST.steg && !v.klar; n++) {
    const s = ([0, 1] as const).map((i) => (i === dator ? ai : jag).las(v, i)), i = dator ? 0 : 1, m = v.moment();
    if (m && !s[i].x && !s[i].z && !s[i].formaga && !s[i].hallerFormaga && !v.hundar[i].ombord && v.hundar[i].z > m.z + 6) s[i] = { ...s[i], z: -1, x: Math.max(-1, Math.min(1, -v.hundar[i].x * 0.4)) };
    v.steg([s[0], s[1]]);
    const nr = m ? bana.moment.indexOf(m) : 99;
    still = nr === sist ? still + INST.steg : 0;
    sist = nr;
    if (m) langst[m.id] = Math.round(still);
  }
  return { v, langst };
}
