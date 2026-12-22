import { fabrik } from '../regler/fabriken';
import type { Handelse } from '../regler/varld';
import { brus, ljud, tonen } from './ljud';
import type { Superring } from './degrumsvy';
import type { Vy } from './vy';

/** Ljuden i Godisfabriken, och det som pudrar, stänker och skakar i bilden när något händer. */
const slumpa = (a: number, b: number) => a + Math.random() * (b - a);
const sinus = (fran: number, till: number, langd: number, styrka = 0.2, om = 0) => tonen(fran, till, langd, { typ: 'sine', styrka, om });
/** Klockspel: en liten ljus ton med en övertion, som en slicka mot ett glas. */
const kling = (hz: number, om = 0, styrka = 0.14) => (sinus(hz, hz, 0.42, styrka, om), sinus(hz * 2.76, hz * 2.7, 0.14, styrka * 0.35, om));
const ackord = (toner: number[], om = 0, steg = 0.08, styrka = 0.14) => toner.forEach((q, i) => kling(q, om + i * steg, styrka));
/** Något blött och mjukt som landar, till exempel deg. */
const klafs = (styrka = 1, om = 0) => (brus(0.16, 760, 0.6 * styrka, om), brus(0.1, 1900, 0.28 * styrka, om + 0.03), sinus(210, 74, 0.2, 0.34 * styrka, om), sinus(330, 520, 0.07, 0.12 * styrka, om + 0.13));
/** Ett mjukt plopp, som en marshmallow. */
const plopp = (hojd = 1, om = 0, styrka = 0.2) => sinus(260 * hojd, 520 * hojd, 0.08, styrka, om);
/** Ett kex som krasar. */
const kras = (n: number, om = 0) => { for (let i = 0; i < n; i++) brus(0.035, slumpa(2300, 5200), 0.5, om + i * 0.028 + Math.random() * 0.02); };
/** Ett steg i en skala där allt låter bra ihop. */
const skala = (n: number, bas = 392) => bas * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][Math.max(0, n) % 9] / 12);
/** Rapen: en djup röst som fladdrar, stiger, tar i och sjunker undan. */
function rap() {
  for (let i = 0, om = 0; om < 2.3; i++) {
    const u = om / 2.3, hz = 58 + 34 * Math.sin(Math.min(1, u * 1.5) * Math.PI) + Math.sin(i * 0.9) * 5, s = 0.34 * Math.min(1, u * 9) * (1 - u ** 3);
    tonen(hz * 1.35, hz * 0.8, 0.075, { typ: 'sawtooth', styrka: Math.max(0.002, s), om });
    tonen(hz * 4.4, hz * 3, 0.05, { typ: 'square', styrka: Math.max(0.002, s * 0.16), om });
    if (i % 2) brus(0.07, 420 + 420 * Math.sin(u * Math.PI), 0.5 * (1 - u), om);
    om += 0.043 + 0.012 * Math.sin(i * 0.7);
  }
  brus(2.4, 620, 0.5, 0.05);
}

const LJUD: Partial<Record<string, (h: Handelse, liten: boolean, fasta: number) => void>> = {
  // Skumgodiset ger efter, håller emot och skjuter upp en igen.
  skum: () => (brus(0.3, 760, 0.55), sinus(230, 88, 0.24, 0.42), sinus(92, 640, 0.34, 0.4, 0.2), brus(0.16, 1700, 0.2, 0.22)),
  plums: () => (klafs(1.2), sinus(380, 90, 0.34, 0.3), [0.18, 0.27, 0.4].forEach((om, i) => sinus(420 + i * 90, 700, 0.06, 0.1, om)), sinus(100, 560, 0.34, 0.32, 0.24)),
  landar: (h) => (ljud.duns(h.nr ? 0.32 : 0.25), h.nr && brus(0.18, 1500, 0.22)),
  skakar: () => { for (let i = 0; i < 7; i++) brus(0.05, i % 2 ? 1900 : 1100, 0.34, i * 0.065); },
  // Banden: ett klick i spaken, och så saktar bandet in och drar iväg åt andra hållet.
  spak: (h) => (brus(0.04, 2800, 0.5), tonen(h.nr ? 230 : 330, h.nr ? 340 : 230, 0.09, { typ: 'square', styrka: 0.07 }), brus(0.05, 1300, 0.4, 0.08)),
  tratt: () => ([0, 0.11].forEach((om) => tonen(392, om ? 523 : 392, 0.12, { typ: 'square', styrka: 0.06, om })), sinus(784, 1046, 0.2, 0.09, 0.1)),
  vand: (h) => (tonen(150, 62, 0.22, { typ: 'sawtooth', styrka: 0.09 }), tonen(62, h.nr ? 175 : 118, 0.42, { typ: 'sawtooth', styrka: 0.09, om: 0.22 }), [0.28, 0.36, 0.43, 0.49, 0.54, 0.58].forEach((om) => brus(0.02, 2400, 0.22, om)), h.nr && kling(988, 0.5, 0.07)),
  over: () => ackord([523, 659, 784], 0, 0.09, 0.12),
  skopa: () => (ljud.duns(0.35), tonen(170, 250, 0.16, { styrka: 0.18, om: 0.04 })),
  avskopa: () => (sinus(250, 680, 0.22, 0.24), brus(0.1, 1500, 0.2)),
  // Löpbandet: tassarna trummar allt fortare tills hjulet är igång.
  lopband: () => { for (let i = 0, om = 0; i < 9; i++) (brus(0.03, 1200 + i * 130, 0.3, om), (om += 0.13 - i * 0.009)); tonen(90, 230, 0.9, { typ: 'sawtooth', styrka: 0.05 }); },
  korg: () => (brus(0.12, 1500, 0.35), tonen(300, 220, 0.12, { styrka: 0.16 }), tonen(240, 330, 0.12, { styrka: 0.1, om: 0.1 })),
  korgupp: () => (ljud.duns(0.3), ackord([659, 880, 1047], 0.05, 0.08, 0.13)),
  korgner: () => (ljud.duns(0.25), brus(0.1, 900, 0.25)),
  // Kontrollrummen.
  pod: () => (brus(0.35, 3200, 0.22), sinus(520, 260, 0.12, 0.2), ljud.duns(0.3)),
  podframme: () => (brus(0.4, 2600, 0.24), kling(784, 0.1), kling(1175, 0.2)),
  spratt: () => (sinus(300, 520, 0.1, 0.16), sinus(520, 360, 0.09, 0.12, 0.1)),
  tick: () => (brus(0.025, 3400, 0.35), tonen(620, 560, 0.05, { typ: 'square', styrka: 0.04 })),
  pressner: () => (brus(0.32, 2900, 0.3), tonen(300, 120, 0.2, { typ: 'sawtooth', styrka: 0.08 })),
  press: () => (ljud.duns(1), brus(0.09, 2100, 0.6), sinus(130, 420, 0.24, 0.3, 0.1), brus(0.5, 3300, 0.18, 0.14)),
  iporten: () => (tonen(480, 460, 0.1, { styrka: 0.26 }), ackord([659, 988], 0.06, 0.1, 0.16)),
  boing: () => (sinus(420, 150, 0.12, 0.3), sinus(150, 360, 0.16, 0.24, 0.12), sinus(360, 220, 0.16, 0.12, 0.28)),
  portner: () => (brus(1, 340, 0.6), tonen(120, 60, 0.9, { typ: 'sawtooth', styrka: 0.08 }), ljud.duns(0.5), ackord([523, 659, 784, 1047], 0.25, 0.1)),
  kloner: () => (tonen(540, 300, 0.5, { typ: 'triangle', styrka: 0.1 }), brus(0.4, 1500, 0.1)),
  klotag: () => (brus(0.04, 3000, 0.55), brus(0.04, 2100, 0.45, 0.07), sinus(300, 760, 0.5, 0.16, 0.1)),
  kloslapp: () => (brus(0.04, 2600, 0.4), sinus(640, 210, 0.3, 0.2)),
  kloklick: () => (brus(0.035, 2900, 0.4), brus(0.035, 2300, 0.35, 0.09)),
  kranaker: () => (tonen(95, 150, 0.7, { typ: 'sawtooth', styrka: 0.06 }), tonen(150, 100, 0.8, { typ: 'sawtooth', styrka: 0.05, om: 0.7 }), [0, 0.16, 0.32, 0.48, 0.66, 0.86].forEach((om) => brus(0.03, 1500, 0.2, om))),
  kranframme: () => (ljud.duns(0.35), ackord([784, 1047], 0.06, 0.1, 0.12)),
  // Sprutan: grädden pruttar fram, och varje klick är en ton högre än den förra.
  spruta: (h) => (h.nr ? ([0, 0.07, 0.13, 0.2, 0.28, 0.35].forEach((om, i) => tonen(132 + i * 9, 84 + i * 8, 0.07, { typ: 'sawtooth', styrka: 0.1, om })), brus(0.5, 1500, 0.3)) : plopp(1.3, 0, 0.16)),
  gradde: (h) => (klafs(0.7), kling(skala(h.nr ?? 0, 523), 0.08, 0.16)),
  hiss: () => (tonen(130, 320, 1.7, { typ: 'triangle', styrka: 0.1 }), [0, 0.3, 0.6, 0.9, 1.2, 1.5].forEach((om, i) => kling(skala(i, 523), om, 0.07))),
  // Degrummet.
  kexskutt: () => (kras(2), tonen(260, 330, 0.08, { styrka: 0.18 }), ljud.duns(0.2)),
  kexstannar: () => (kras(4), ljud.duns(0.35)),
  kexframme: () => (kras(6), ljud.duns(0.6), ackord([523, 659, 784], 0.12)),
  kexisar: () => (kras(7), tonen(420, 200, 0.14, { styrka: 0.2 })),
  strike: () => (ljud.duns(0.4), [0, 0.05, 0.09, 0.15, 0.2, 0.27, 0.36].forEach((om, i) => plopp(slumpa(0.8, 1.7), om, 0.22 - i * 0.015)), brus(0.3, 1200, 0.3)),
  plopp: () => plopp(slumpa(0.8, 1.5), 0, 0.14),
  mjukduns: () => (brus(0.14, 500, 0.4), sinus(150, 80, 0.14, 0.3)),
  flottplask: () => (klafs(1), sinus(140, 50, 0.4, 0.4), brus(0.7, 900, 0.35, 0.06)),
  krasch: () => (ljud.duns(1), kras(9), ackord([523, 659, 784, 1047], 0.3, 0.09)),
  sked: () => (tonen(180, 130, 0.16, { styrka: 0.3 }), tonen(130, 190, 0.2, { styrka: 0.16, om: 0.16 })),
  spand: () => ([0, 0.08, 0.15, 0.21].forEach((om, i) => tonen(190 + i * 40, 215 + i * 45, 0.07, { typ: 'square', styrka: 0.04, om }))),
  snodd: (h) => (tonen(82, 60, 0.6, { typ: 'sawtooth', styrka: 0.16 }), tonen(164, 118, 0.45, { styrka: 0.22 }), sinus(240, h.nr ? 1250 : 640, 0.55, 0.3, 0.02), brus(0.3, 1900, 0.3)),
  matta: () => (brus(1.3, 520, 0.6), [0, 0.2, 0.38, 0.54, 0.68, 0.8, 0.91, 1].forEach((om, i) => tonen(120 + i * 16, 95 + i * 14, 0.12, { styrka: 0.18, om }))),
  mattan: () => (ljud.duns(0.55), ackord([523, 659, 784], 0.08)),
  degpuff: () => (klafs(0.6), sinus(170, 96, 0.4, 0.26, 0.05), brus(0.4, 420, 0.4, 0.1)),
  jast: () => (tonen(92, 240, 1.6, { typ: 'triangle', styrka: 0.18 }), [0.1, 0.35, 0.55, 0.8, 1, 1.25, 1.45].forEach((om, i) => plopp(0.7 + i * 0.12, om, 0.16))),
  // Supertricket: ett dovt tryck, ett sus och en treklang som far uppåt.
  super: () => (sinus(74, 38, 0.6, 0.75), brus(0.5, 1300, 0.55), brus(0.7, 4200, 0.2, 0.06), [392, 523, 659, 1047].forEach((q, i) => tonen(q, q * 1.02, 0.42, { styrka: 0.17, om: 0.03 + i * 0.045 }))),
  // Degmaskinen. Hickan är ett klunk och ett litet gnyende uppåt genom hela magen.
  hick: () => (sinus(120, 54, 0.3, 0.6), tonen(170, 640, 0.09, { typ: 'square', styrka: 0.13 }), tonen(560, 250, 0.09, { typ: 'square', styrka: 0.08, om: 0.1 }), brus(0.12, 1100, 0.4, 0.02), [0.34, 0.46].forEach((om) => plopp(0.6, om, 0.14))),
  degplask: () => klafs(slumpa(0.7, 1)),
  traff: () => (klafs(1.1), tonen(500, 260, 0.22, { styrka: 0.14, om: 0.1 })),
  lockar: (h) => sinus(skala(h.nr ?? 0, 330), skala(h.nr ?? 0, 330) * 1.9, 0.24, 0.24),
  miss: () => (ljud.duns(0.8), klafs(1, 0.02), sinus(300, 560, 0.24, 0.16, 0.2)),
  splat: () => (klafs(1.3), ljud.duns(0.5), sinus(180, 420, 0.12, 0.18, 0.16)),
  snord: () => (klafs(1), [0, 0.09, 0.17, 0.24].forEach((om, i) => sinus(300 + i * 70, 460 + i * 90, 0.12, 0.2, om))),
  lossnar: () => (sinus(200, 700, 0.1, 0.26), brus(0.06, 1500, 0.3)),
  lyfter: () => (sinus(220, 900, 0.62, 0.22), tonen(110, 190, 0.6, { styrka: 0.16 })),
  rycker: () => (tonen(150, 210, 0.16, { typ: 'sawtooth', styrka: 0.1 }), sinus(420, 300, 0.16, 0.14, 0.1)),
  // För varje arm som sitter blir ackordet en ton längre.
  fast: (_h, _l, fasta) => (tonen(210, 200, 0.1, { styrka: 0.32 }), brus(0.05, 1900, 0.5), ackord([523, 659, 784, 1047, 1319].slice(0, fasta + 1), 0.1, 0.09, 0.17)),
  redo: () => ackord([523, 659, 784, 1047, 1319, 1568], 0.35, 0.1, 0.15),
  skramlar: () => [0, 0.06, 0.13, 0.19, 0.27].forEach((om) => (brus(0.03, slumpa(2200, 4200), 0.34, om), tonen(slumpa(500, 800), 420, 0.05, { typ: 'square', styrka: 0.04, om }))),
  mullrar: () => (ljud.duns(0.5), ljud.mullra(2.1, 1.1), tonen(70, 190, 2, { typ: 'sawtooth', styrka: 0.1 }), [0.2, 0.5, 0.75, 0.98, 1.18, 1.36, 1.52, 1.66, 1.78, 1.88].forEach((om, i) => plopp(0.55 + i * 0.09, om, 0.18))),
  rap,
  regn: () => { for (let i = 0; i < 26; i++) kling(skala(Math.floor(Math.random() * 9), 784), i * 0.09 + Math.random() * 0.07, 0.05 + Math.random() * 0.05); },
  lugn: () => (tonen(290, 200, 0.9, { styrka: 0.16 }), brus(0.9, 900, 0.18), ackord([392, 523, 659, 784], 0.5, 0.16, 0.12)),
  // Benens gömställen, hyssen och lastporten.
  klonk: () => (tonen(270, 250, 0.16, { styrka: 0.3 }), brus(0.04, 1700, 0.4), tonen(540, 520, 0.1, { styrka: 0.1, om: 0.02 })),
  kran: () => (tonen(620, 840, 0.14, { styrka: 0.08 }), tonen(720, 940, 0.12, { styrka: 0.07, om: 0.16 }), brus(0.5, 2600, 0.2, 0.1)),
  benut: () => (sinus(180, 900, 0.14, 0.4), brus(0.2, 1500, 0.4), ackord([784, 988, 1319], 0.12)),
  krok: () => (brus(0.05, 1900, 0.35), tonen(230, 160, 0.5, { styrka: 0.14 }), tonen(180, 235, 0.3, { styrka: 0.08, om: 0.4 })),
  lock: () => (brus(0.05, 3100, 0.5), kling(410, 0, 0.2), kling(610, 0.04, 0.12)),
  ton: (h) => { const q = [262, 294, 330, 392, 440, 523, 587][(h.nr ?? 0) % 7]; for (const [k, s] of [[1, 0.12], [2, 0.07], [3, 0.035]]) tonen(q * k, q * k, 0.75, { typ: k === 1 ? 'triangle' : 'sine', styrka: s * 1.6 }); brus(0.08, 2600, 0.12); },
  bubbla: () => (brus(0.05, 3600, 0.9), sinus(520, 90, 0.18, 0.5), klafs(0.8, 0.05)),
  snoluft: () => (brus(2.6, 620, 0.5), brus(1.8, 1500, 0.22, 0.5), tonen(420, 640, 1.2, { typ: 'sine', styrka: 0.03, om: 0.2 }), ackord([1047, 1319, 1568, 2093], 0.6, 0.2, 0.08)),
};

/** Moln av smått som far ut: färg, antal och kraft. */
const MOLN: Partial<Record<string, readonly [farg: string, antal: number, kraft: number]>> = {
  skum: ['#ffd9e2', 14, 4.5], plums: ['#fff0cf', 16, 4.5], landar: ['#fff6ea', 5, 2], over: ['#ffd257', 10, 4], korgupp: ['#ffd257', 10, 4], pod: ['#eafcff', 10, 3], podframme: ['#eafcff', 12, 3.5],
  press: ['#ffe3ea', 22, 5], iporten: ['#ffd257', 16, 5], boing: ['#ffffff', 6, 3], portner: ['#ffd257', 26, 6], kloslapp: ['#ffffff', 6, 2.5], gradde: ['#fffaf0', 14, 4], kranframme: ['#ffd257', 10, 4],
  kexskutt: ['#e2aa66', 7, 2.6], kexstannar: ['#e2aa66', 16, 4], kexframme: ['#e2aa66', 24, 5], kexisar: ['#e2aa66', 18, 4.5], strike: ['#ffffff', 20, 6], mjukduns: ['#ffffff', 5, 2], flottplask: ['#8a5537', 22, 6], krasch: ['#e2aa66', 30, 7],
  sked: ['#ffffff', 6, 2.5], snodd: ['#ffd9e2', 14, 6], mattan: ['#ffd257', 14, 4], degpuff: ['#fff0cf', 10, 3], degplask: ['#fff0cf', 9, 3.4], traff: ['#fff6dd', 18, 5], skakar: ['#fff6dd', 20, 6], miss: ['#fff0cf', 16, 5], splat: ['#fff0cf', 18, 5], snord: ['#fff0cf', 14, 4],
  lossnar: ['#fff0cf', 8, 3], fast: ['#ffd257', 22, 6], redo: ['#ffd257', 26, 7], super: ['#fff2b8', 20, 6], benut: ['#ffd257', 14, 5], bubbla: ['#ff8fb4', 26, 7], snoluft: ['#ffffff', 26, 6], lock: ['#ffd257', 8, 3],
};
/** Så mycket skakar kameran. */
const STOT: Partial<Record<string, number>> = { press: 0.8, krasch: 1.2, super: 0.45, miss: 0.7, splat: 0.4, hick: 0.3, rap: 1.6, redo: 0.4, kexframme: 0.5, strike: 0.35 };

/** Körs för varje händelse i fabriken. ring är supertrickets ring, den som byggs med banan. */
export function fabrikshandelse(vy: Vy, h: Handelse, liten: boolean, ring: Superring | null) {
  if (!h.typ.startsWith('fabrik:') || !vy.varld) return;
  const typ = h.typ.slice(7), m = MOLN[typ], s = STOT[typ];
  LJUD[typ]?.(h, liten, fabrik(vy.varld.v).maskin.armar.filter((q) => q.lage === 'fast').length);
  if (m) {
    const kladd = typ === 'skakar' && h.hund !== undefined ? KLADD[fabrik(vy.varld.v).kladd[h.hund].vad] : m[0];
    vy.varld.puff(h.x, h.y + (typ === 'skakar' ? 0.4 : 0.25), h.z, kladd, m[1], m[2]);
  }
  if (s) vy.stot(s);
  if (typ === 'super') ring?.borja(h.x, Math.max(0, h.y - 0.5) + 0.07, h.z);
}
const KLADD: Record<string, string> = { deg: '#fff0cf', choklad: '#8a5537', gradde: '#fffaf0', tuggummi: '#ff8fb4' };
