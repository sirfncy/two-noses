import type { Varld } from '../regler/varld';

type Tal = Record<string, number>;
/** Det i reglerna som flyttar sig och som bilden ritar rakt av: saken och vilka av dess tal som glider. */
function rorligt(v: Varld): [sak: object, tal: readonly string[]][] {
  return [
    [v.humla, ['x', 'y', 'z', 'skak']],
    ...v.tunga.flatMap((q): [object, readonly string[]][] => [[q, ['x', 'z', 'over']], [q.bat, ['sida', 'lut']], ...(q.fallet ? [[q.fallet, ['y']] as [object, string[]]] : []), ...(q.snigel ? [[q.snigel, ['inne', 'sjunk']] as [object, string[]]] : [])]),
    ...v.blommor.map((q): [object, readonly string[]] => [q, ['dx']]),
    ...v.vippor.map((q): [object, readonly string[]] => [q, ['lut']]),
    ...v.maskiner.flatMap((q) => (q.ankor?.djur ?? []).map((d): [object, readonly string[]] => [d, ['x', 'z', 'vinkel']])),
    ...v.morotter.map((q): [object, readonly string[]] => [q, ['vuxen']]),
    ...(v.egna.glider?.() ?? []),
  ];
}

/** Längre än så här flyttar sig ingenting på ett steg, i meter, radianer eller sekunder. Det som plötsligt far mycket längre än i steget före hoppar också, om det är mer än `KLOCKA`. */
const HOPP = 0.6, KLOCKA = 0.1;
/**
 * Ett tal som hoppar, som en vinkel som slår runt eller en klocka som börjar om från noll, ska hoppa i bild också. Annars syns saken en enda bild mitt emellan slutet och början.
 * `forrut` är talet ett steg före `a`, om det är känt.
 */
export const hoppar = (forrut: number | undefined, a: number, b: number): boolean => {
  const d = Math.abs(b - a);
  return d > HOPP || (forrut !== undefined && d > KLOCKA && d > 4 * Math.abs(a - forrut) + 0.05);
};
/**
 * Reglerna tar sextio steg i sekunden, men en snabb skärm visar hundratjugo bilder. Hundarna och kameran glider redan mellan stegen.
 * Utan det här står båten, stenarna och humlan stilla i varannan bild och ser ut att skaka mot allt annat. Medan bilden ritas får de därför ett läge mitt emellan, och efteråt sitt riktiga igen.
 */
export class Mellanlagen {
  private forr = new Map<object, { tal: readonly string[]; var: number[]; fore?: number[] }>();

  /** Före varje steg i reglerna. */
  minns(v: Varld) {
    const nya: typeof this.forr = new Map();
    for (const [sak, tal] of rorligt(v)) {
      const f = this.forr.get(sak);
      nya.set(sak, { tal, var: tal.map((n) => (sak as Tal)[n]), fore: f?.tal.length === tal.length ? f.var : undefined });
    }
    this.forr = nya;
  }
  /** Ritar med allt på plats mellan förra steget och det här. `andel` är hur långt på väg bilden är, från 0 till 1. */
  rita(v: Varld, andel: number, bilden: () => void) {
    const nu: [Tal, string, number][] = [];
    if (andel < 1)
      for (const [sak] of rorligt(v)) {
        const f = this.forr.get(sak);
        f?.tal.forEach((n, i) => {
          const s = sak as Tal, a = f.var[i], b = s[n];
          if (a === b || hoppar(f.fore?.[i], a, b)) return;
          nu.push([s, n, b]);
          s[n] = a + (b - a) * andel;
        });
      }
    try {
      bilden();
    } finally {
      for (const [s, n, b] of nu) s[n] = b;
    }
  }
}
