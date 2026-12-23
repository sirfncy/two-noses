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
  /** Ljuset i bildens hörn, om det inte ska vara sol (`#stamning` i `stil.css`). */
  horn?: string;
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
  skog: {
    dis: '#1f4a63', topp: '#0f2338', glod: '#3f7f96', luft: ['#8db8f0', '#2a5550', 1.05], sol: ['#c4dcff', 1.75], moln: ['#2a5670', '#1c3f56'],
    horn: 'radial-gradient(85% 75% at 8% -14%, rgb(150 205 255 / 0.13), transparent 70%), radial-gradient(75% 85% at 50% 48%, transparent 62%, rgb(12 22 58 / 0.24))',
    kullar: [
      { farg: '#1f4760', z: -124, hojd: (x) => 15 + sin(x * 0.05) * 5 + sin(x * 0.13 + 1) * 2 },
      { farg: '#1a3c50', z: -121, hojd: (x) => 9 + sin(x * 0.07 + 2) * 4 + sin(x * 0.19) * 1.2 },
      { farg: '#17343f', z: -118, hojd: (x) => 4 + sin(x * 0.09 + 4) * 2.4 },
    ],
  },
  hav: {
    dis: '#2f8fbe', topp: '#1b6f9e', glod: '#bfeef8', luft: ['#bfeaff', '#1d5a72', 1.3], sol: ['#eafaff', 1.6], moln: ['#4fa9cf', '#2f86b0'],
    kullar: [
      { farg: '#2a83b0', z: -124, hojd: (x) => 11 + sin(x * 0.045) * 4 },
      { farg: '#24759f', z: -121, hojd: (x) => 6.4 + sin(x * 0.06 + 2) * 2.8 },
      { farg: '#1f688f', z: -118, hojd: (x) => 2.6 + sin(x * 0.08 + 4) * 1.4 },
    ],
  },
  // Gryning, middag och solnedgång: färgerna byts längs vägen i `oken/stamning.ts`.
  oken: {
    dis: '#ffd9b0', topp: '#8fc3e8', glod: '#fff1cf', luft: ['#ffeedd', '#d59a78', 1.35], sol: ['#ffe0b0', 2.5], moln: ['#fff6ea', '#f6cfc0'],
    kullar: [
      { farg: '#f0b79a', z: -124, hojd: (x) => 12 + sin(x * 0.04) * 5 + sin(x * 0.11 + 1) * 1.6 },
      { farg: '#eaa283', z: -121, hojd: (x) => 7 + sin(x * 0.055 + 2) * 3.4 },
      { farg: '#e39a6c', z: -118, hojd: (x) => 3 + sin(x * 0.08 + 4) * 1.8 },
    ],
  },
  fabrik: {
    dis: '#cdf5e3', topp: '#8fdcc0', glod: '#fffaf0', luft: ['#fff6f0', '#c98f86', 1.45], sol: ['#fff0dc', 2.2], moln: ['#ffffff', '#ffd9de'],
    kullar: [
      { farg: '#b4ead2', z: -124, hojd: (x) => 11 + sin(x * 0.045) * 4 },
      { farg: '#f7b9bf', z: -121, hojd: (x) => 6.4 + sin(x * 0.06 + 2) * 2.8 },
      { farg: '#f29aa4', z: -118, hojd: (x) => 2.6 + sin(x * 0.08 + 4) * 1.4 },
    ],
  },
  fjall: {
    dis: '#5f86c4', topp: '#1f3f73', glod: '#8fd8e8', luft: ['#cfe6ff', '#5a74b8', 1.35], sol: ['#dfeaff', 1.5], moln: ['#7ea3d6', '#5b7fbd'],
    kullar: [
      { farg: '#31588f', z: -124, hojd: (x) => 17 + abs(sin(x * 0.06)) * 9 + sin(x * 0.17 + 1) * 2 },
      { farg: '#4a78ad', z: -121, hojd: (x) => 10 + abs(sin(x * 0.075 + 2)) * 7 + sin(x * 0.23) * 1.2 },
      { farg: '#7fa9cf', z: -118, hojd: (x) => 4 + sin(x * 0.09 + 4) * 2.6 },
    ],
  },
  rymd: {
    dis: '#1b1a38', topp: '#0d0c20', glod: '#2f2d5c', luft: ['#c6cbff', '#5d5a88', 1.15], sol: ['#fff4d8', 2.1], moln: ['#252347', '#1d1b3c'],
    horn: 'radial-gradient(90% 80% at 8% -12%, rgb(178 170 255 / 0.2), transparent 70%), radial-gradient(75% 85% at 50% 48%, transparent 62%, rgb(16 12 48 / 0.26))',
    kullar: [
      { farg: '#23213f', z: -124, hojd: (x) => 9 + sin(x * 0.045) * 4 + sin(x * 0.12 + 1) * 1.6 - 4 * Math.exp(-(((x + 45) / 15) ** 2)) },
      { farg: '#2c2a4e', z: -121, hojd: (x) => 5.5 + sin(x * 0.06 + 2) * 2.6 + sin(x * 0.17) * 0.8 },
      { farg: '#36345e', z: -118, hojd: (x) => 2.2 + sin(x * 0.08 + 4) * 1.4 },
    ],
  },
  // Mjukt dagsljus. Kvällen kommer i glashissen, se `kontorvy.ts`.
  kontor: {
    dis: '#cfdfec', topp: '#8fc4ea', glod: '#fff3d6', luft: ['#f4f8ff', '#b3b9c6', 1.45], sol: ['#fff0d2', 2.15], moln: ['#ffffff', '#dfe8f1'],
    kullar: [
      { farg: '#b7cfe2', z: -124, hojd: (x) => 15 + sin(x * 0.05) * 5 + sin(x * 0.13 + 1) * 2 },
      { farg: '#c0d6e4', z: -121, hojd: (x) => 9 + sin(x * 0.07 + 2) * 4 },
      { farg: '#c9dde6', z: -118, hojd: (x) => 4 + sin(x * 0.09 + 4) * 2.4 },
    ],
  },
};
