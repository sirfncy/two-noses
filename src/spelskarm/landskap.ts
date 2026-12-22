import type { Bana } from '../regler/bana';

/** Ett målat papperslager långt bort: färg, avstånd och höjd längs x. */
export interface Lager { farg: string; z: number; hojd: (x: number) => number }
/** Luften i en värld: himlen, diset, solen och det som skymtar längst bort. Kameran, himlen och konturerna läser samma beskrivning. */
export interface Landskap {
  /** Diset vid horisonten. Allt bleknar mot den färgen. */
  dis: string;
  /** Himlen rakt upp, och skenet runt solen. */
  topp: string;
  glod: string;
  /** Ljuset ovanifrån, nerifrån och hur starkt det är. */
  luft: [upp: string, ner: string, styrka: number];
  sol: [farg: string, styrka: number];
  kullar: Lager[];
  /** Molnen i solen och i skuggan under. */
  moln: [ljus: string, skugga: string];
}

const { sin, abs } = Math;

export const LANDSKAP: Record<Bana['miljo'], Landskap> = {
  tradgard: {
    dis: '#a6e3f2', topp: '#58b4ea', glod: '#fff0c4', luft: ['#eef6ff', '#b9bd8c', 1.35], sol: ['#ffe8bf', 2.45], moln: ['#ffffff', '#cfeaf6'],
    kullar: [
      { farg: '#86cbe4', z: -124, hojd: (x) => 15 + sin(x * 0.05) * 5 + sin(x * 0.13 + 1) * 2 },
      { farg: '#8fd8cd', z: -121, hojd: (x) => 9 + sin(x * 0.07 + 2) * 4 + sin(x * 0.19) * 1.2 },
      { farg: '#a2deae', z: -118, hojd: (x) => 4 + sin(x * 0.09 + 4) * 2.4 + abs(sin(x * 0.42)) * 1.4 },
    ],
  },
  // Samma sena eftermiddag som i scenen dit.
  aker: {
    dis: '#ffe2a4', topp: '#7cc4e6', glod: '#fff6d6', luft: ['#fff4de', '#c79a62', 1.5], sol: ['#ffe3b0', 2.5], moln: ['#fffaf0', '#f7dcb8'],
    kullar: [
      { farg: '#f1cf98', z: -124, hojd: (x) => 11 + sin(x * 0.045) * 4 + sin(x * 0.12 + 1) * 1.5 },
      { farg: '#dfc27c', z: -121, hojd: (x) => 6.4 + sin(x * 0.06 + 2) * 2.8 + abs(sin(x * 0.36)) * 0.9 },
      { farg: '#c9b25e', z: -118, hojd: (x) => 2.6 + sin(x * 0.08 + 4) * 1.4 },
    ],
  },
};
