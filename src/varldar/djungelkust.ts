import type { Djungelplan } from '../regler/djungeln';
import type { Block } from '../regler/bana';
import { bortom, type Stenrum } from '../regler/djungel/stenarna';
import { formad, type Bukt, type Strand } from '../regler/strand';

/**
 * Formen på klipporna, stränderna och öarna i kapitel 9, uppifrån. Där man hoppar, landar och går över på något är kanten rak.
 * Uddarna når ut över vattnet, gyttjan och lavan, och vikarna går bara in där inget står. Kropparna och bilden läser formen ur blocken (`strand.ts`).
 */
type Vag = readonly [mitt: number, halv: number, ut: number];
interface Klippa { a: number; b0: number; b1: number; c0: number; c1: number; d: number }

type Ravin = readonly [fram: number, bort: number];
/** Kanterna som går tvärs över banan. Plus är ut över vattnet. */
const kanterna = (K: Klippa, D: Djungelplan, lavan: number, flyg: Ravin, [s0, s1, s2, s3] = D.krok.strander): Record<'fram' | 'bak', [z: number, ...Vag[]][]> => ({
  bak: [
    [K.a, [-11.8, 3.8, 2.3], [2, 4, 1.7], [8.4, 4.2, -1.5], [14, 3.4, 2]],
    [K.b1, [-11.2, 4.1, 2.5], [-0.2, 2.6, 1.3], [9.8, 4.2, -1.6], [14, 2.6, 1.6]],
    [K.c1, [-8.2, 5.4, 1.9], [-14, 2.6, -0.7], [6.6, 4, -1.1], [12, 4, 1.7]],
    ...D.sten.rum.map((r: Stenrum, n): [number, ...Vag[]] => [r.kant, ...ruinens[n].har]),
    [D.agg.stockar.z0, [-9.2, 5.6, 2.6], [7, 3.8, -1.3], [13, 3.6, 2.2]],
    [D.lian.plan[0].z1, [-10.6, 4, 2.4], [0, 1.5, 0.7], [9.7, 3.1, -1.4], [14, 3, 2]],
    // Ravinen som flygödlorna bär dem genom. Där de sitter och landar är kanten rak.
    [flyg[0], [-10.2, 4.6, 2.1], [10, 4.2, -1.3]],
    // Krokodilfloden: rakt där krokodilerna ligger och simmar, och i den smala delen går båda stränderna åt samma håll.
    [s0[1], [-9, 5, -1.3], [8.4, 5.4, 1.7]],
    [s1[1], [-8.2, 5.6, 1.5]],
    [s2[1], [-12, 3.5, 1.9], [11.8, 3.3, -1.2]],
    [lavan, [-10.8, 4.6, 2.4], [10, 3.8, -1.5], [14, 2.8, 1.8]],
  ],
  fram: [
    [K.b0, [-12.6, 4.4, -1.6], [2, 4, 1.5], [9.6, 4.6, 2.3], [14, 2.4, -0.9]],
    [K.c0, [-12, 4.6, -0.6], [-5.4, 2.4, 0.7], [-0.2, 2.6, 1], [9.8, 4.2, 1.8]],
    [K.d, [-7, 4.4, -1.5], [-13, 3.6, 2.2], [7, 4.4, 2.4], [13.4, 3, -1.2]],
    ...D.sten.rum.map((r: Stenrum, n): [number, ...Vag[]] => [bortom(r), ...ruinens[n].bortom]),
    [D.agg.land, [-8, 4.8, 2.1], [-14, 3, -1.2], [8.4, 5, -1.5], [14, 3, 1.7]],
    [D.lian.plan[3].z0, [-8.6, 6.6, 2.2], [9.6, 4.4, -1.3], [14, 2.6, 1.6]],
    [flyg[1], [-11.4, 3.6, 1.7], [11, 3.6, -1.3]],
    [s1[0], [-8.4, 5, 1.8], [8.2, 5.2, -1.2]],
    [s2[0], [-8.4, 5.6, -1.2]],
    [s3[0], [-12.2, 3.6, 2.1], [11.6, 3.2, 1.5]],
  ],
});

/** Vattnen i ruinen ringlar: går den ena stranden ut går den andra in, så att det aldrig blir smalare. Rakt där stenarna rullar ut. Golvet i spåren ligger ända ut till kanten, så där är det inga vikar. */
const ruinens: { har: Vag[]; bortom: Vag[] }[] = [
  { har: [[-9.8, 3.6, -0.9], [8.8, 4.8, 1.2]], bortom: [[-9.8, 3.6, 0.8], [8.8, 4.8, -1.3]] },
  { har: [[-9.8, 4.8, 1.9], [8.9, 3.2, -1.3]], bortom: [[-9.8, 5, -1.7], [9, 4.4, 1.4]] },
  { har: [[-7.6, 5.4, 2.1], [11.4, 4, 1.4]], bortom: [[-12.4, 3.6, 1.5], [-5.6, 3.4, -0.9], [8.6, 5.4, 2]] },
];

type Form = [horn: Strand['horn'], ...bukter: Bukt[]];
/** Öarna i gyttjan: två mossiga kullar som är runda på varsitt sätt. */
const kullarna = ([, a, b]: Djungelplan['lian']['plan']): Form[] => {
  const [m, n] = [a, b].map((p) => (p.z0 + p.z1) / 2);
  return [[[[2.4, 2.1], [2.2, 1.7], [1.9, 2], [2.4, 1.6]], ['v', m - 0.2, 1.9, 0.9], ['h', m + 0.3, 1.8, 0.5], ['fram', 0, 3, 0.35]], [[[1.6, 1.4], [2.5, 2.2], [2.1, 1.4], [2.7, 1.9]], ['h', n - 0.3, 1.7, 1.1], ['v', n, 1.8, 0.3]]];
};
/** Öarna i lavan. Stenen mellan dem ligger i mitten, och vattnet står 3,6 m ut åt sidan. */
const lavaoarna = (oar: Djungelplan['lava']['oar']): Form[] => oar.slice(1).map(([z0, z1], n): Form => {
  const m = (z0 + z1) / 2;
  return ([
    [[[1.7, 1.6], [1.5, 2.1], [1.9, 1.5], [1.4, 1.2]], ['v', m + 0.2, 2, 1.5], ['h', m - 0.3, 1.9, 0.5]],
    [[[1.3, 1.2], [1.9, 1.8], [1.4, 1.6], [1.9, 2.1]], ['h', m + 0.3, 2, 1.7], ['v', m - 0.4, 1.6, 0.4]],
    [[[1.9, 2.1], [1.4, 1.2], [1.7, 1.9], [1.5, 1.4]], ['v', m - 0.5, 1.8, 0.8], ['h', m - 0.2, 2.1, 1.3]],
    [[[1.5, 1.3], [1.7, 1.5], [1.8, 2.1], [1.9, 1.7]], ['v', m, 2.2, 1.8], ['h', m + 0.5, 1.7, 0.7]],
    [[[1.8, 2.6], [2.3, 2.2], [1.6, 2], [2, 1.7]], ['h', m - 0.8, 2.9, 1.7], ['v', m + 0.9, 2.7, 1.2], ['bak', 0, 2.8, 0.5]],
  ] as Form[])[n % 5];
});
/** Hyllorna uppför vulkanen. Baktill sitter de ihop med nästa, så där är hörnen kvar. */
const hyllorna = (h: Djungelplan['bonor']['hyllor']): Form[] => h.map(({ z0, z1 }, n): Form => {
  const m = (z0 + z1) / 2, halv = (z0 - z1) / 2, sist = n === h.length - 1;
  if (!n) return [[[3.4, 2.6], [2.8, 3.2], [3.6, 2.4], [2.6, 3]], ['fram', 7.2, 3.2, 1.1], ['fram', -6.4, 2.6, -0.5], ['v', m, 3, 1.1], ['h', m - 0.4, 2.8, 0.5]];
  if (sist) return [[[3, 3], [2.6, 3.4], [0.9, 0.7], [1.2, 0.8]], ['v', z0 - 5, 4.2, 1.9], ['h', z0 - 9.6, 4.8, 1.7], ['v', z0 - 14, 4, 1.1], ['bak', 0.4, 3.4, 1.4]];
  const [v, o] = [[1.6, 0.4], [0.3, 1.5], [1.3, 0.9], [0.2, 1.7], [1.5, 0.3]][(n - 1) % 5], [vh, hh] = [[1.5, 0.8], [0.8, 1.7], [1.8, 1.1], [1, 1.5], [1.6, 0.9]][(n - 1) % 5];
  return [[0, 0, [hh, hh * 0.7], [vh, vh * 0.7]], ['v', m - 0.1, halv * 0.98, v], ['h', m - 0.1, halv * 0.98, o], ['fram', n % 2 ? 2.6 : -2.8, 2.4, 0.35]];
});

/** Ger blocken i kapitlet deras form. */
export function djungelkust(block: Block[], K: Klippa, D: Djungelplan, flyg: Ravin): Block[] {
  const { oar } = D.lava, breda = kanterna(K, D, oar[0][1], flyg), nara = (a: number, b: number) => Math.abs(a - b) < 0.01;
  const sma = new Map<string, Form>(), nyckel = (z0: number, z1: number, topp: number) => [z0, z1, topp].map((q) => q.toFixed(2)).join();
  kullarna(D.lian.plan).forEach((f, n) => sma.set(nyckel(D.lian.plan[n + 1].z0, D.lian.plan[n + 1].z1, 0), f));
  lavaoarna(oar).forEach((f, n) => sma.set(nyckel(...oar[n + 1], 0), f));
  hyllorna(D.bonor.hyllor).forEach((f, n) => { const h = D.bonor.hyllor[n]; sma.set(nyckel(h.z0, h.z1, h.topp), f); });
  return block.map((b) => {
    const [z0, z1] = [b.z + b.d / 2, b.z - b.d / 2], form = b.x === 0 && b.typ !== 'mur' ? sma.get(nyckel(z0, z1, b.topp)) : undefined;
    if (form) return formad(b, ...form);
    if (b.b < 26 || b.typ === 'mur') return b;
    const bukter = (['fram', 'bak'] as const).flatMap((sida) => (breda[sida].find(([z]) => nara(z, sida === 'fram' ? z0 : z1)) ?? [0]).slice(1).map((q): Bukt => [sida, ...(q as Vag)]));
    return bukter.length ? formad(b, [0, 0, 0, 0], ...bukter) : b;
  });
}
