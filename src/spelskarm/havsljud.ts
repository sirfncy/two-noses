import { INST } from '../installningar';
import type { Havet } from '../regler/havet';
import type { Handelse } from '../regler/varld';
import { VRAK } from '../regler/vraket';
import { HAJLATER } from './hajljud';
import { type Later, type Rad, spelaLater } from './handelseljud';
import { bubbla, bubblor, dovt, klocka, knarr, PARLOR, porl, ren, SKALA, slump, toner } from './havstoner';
import { runt, spela } from './inspelat';
import { brus, ljud, tonen } from './ljud';

export { bubblor, knarr, ren } from './havstoner';

/**
 * Ljuden som bara finns i havet: riktiga bubblor, dova dunsar, gummit i slangen och ekolodet, och ovanpå dem toner.
 * Tonerna och bubblorna de är gjorda av ligger i `havstoner.ts`, och hajens ljud i `hajljud.ts`.
 */

/** Ekolodet: ett pling, och ekot som kommer tillbaka. Tonen är ett C, som i musiken. */
const EKOLOD = 1046.5 / 926, ekolod = (styrka: number, om = 0): Rad => ['ekolod', styrka, om, { fart: EKOLOD, slump: 0 }];
const pling = () => (ren(1046.5, 0.5, 0.1), ren(2093, 0.22, 0.03), ren(1046.5, 0.6, 0.045, 0.34), ren(1046.5, 0.6, 0.018, 0.68));

/** Ett simtag: vattnet sveper förbi och ett par bubblor blir kvar. */
export const simtag = (liten: boolean): Later => ({ in: [dovt('svep', 0.2, 0, { fart: liten ? 0.85 : 0.62, dovt: 800 }), ['bubblor', 0.1, 0.05, { fart: liten ? 1.4 : 1.05, slump: 0.2 }]], annars: () => (brus(0.17, liten ? 900 : 560, 0.13), bubbla(liten ? 640 : 400, 0.05, 0.05)) });

/** Inspelningarna, det som låter om de saknas, och tonerna som alltid hörs. */
export const HAVSLATER: Record<string, (h: Handelse, liten: boolean) => Later> = {
  simtag: (_, liten) => simtag(liten),
  // Slangen lägger sig runt något, och släpper det igen. Gummi mot trä.
  hakar: () => ({ in: [['rep-knak', 0.26, 0, { nr: 0, dovt: 2200 }]], ton: () => (tonen(170, 250, 0.13, { styrka: 0.11 }), tonen(250, 210, 0.16, { styrka: 0.07, om: 0.1 })) }),
  slapper: () => ({ in: [['rep-knak', 0.15, 0, { nr: 0, fart: 1.4, langd: 0.3, dovt: 2200 }]], ton: () => tonen(230, 150, 0.14, { styrka: 0.09 }) }),
  klocka: (h) => {
    const hz = [523.25, 587.33, 659.26][h.nr ?? 0];
    return { in: [['ding', 0.42, 0, { nr: 1, fart: hz / 1078.4, slump: 0, dovt: 2400 }], ['bubblor', 0.24, 0.12]], annars: () => bubblor(6, 520, 0.1, 0.07), ton: () => (klocka(hz, 0, 0.2), klocka([783.99, 880, 1046.5][h.nr ?? 0], 0.13, 0.09)) };
  },
  // Korken: ett rejält plopp, och sedan forsar bubblorna upp ur hålet.
  propp: () => ({ in: [['plopp', 0.95, 0, { fart: 0.42 }], dovt('plums-stor', 0.7, 0.02), ['fors', 0.42, 0.08, { fart: 0.8, langd: 1.9, dovt: 1700 }], ...porl(7, 0.42, 0.12, 1.5)], annars: () => (brus(0.1, 1400, 0.6, 0.05), brus(1.5, 760, 0.5, 0.1), bubblor(20, 300, 0.12, 0.13, 0.06)), ton: () => (tonen(95, 760, 0.16, { typ: 'sine', styrka: 0.5 }), toner([523.25, 659.26, 783.99], 0.3, 0.12, 0.32, 0.09, 'triangle')) }),
  // Ankaret ger med sig: järn mot sten och en kedja som rasslar. Paddan under det gäspar så att det hörs.
  ankare: () => ({
    in: [dovt('skopa', 0.6, 0, { dovt: 1900 }), dovt('jordras', 0.55, 0.04, { langd: 1.1, dovt: 1100 }), ['bjallror', 0.2, 0.1, { fart: 0.42, dovt: 2600 }], ['snark', 0.42, 0.95, { fart: 1.25, langd: 1.3, dovt: 1500 }], ['bubblor', 0.36, 1.2], ['bubblor', 0.3, 1.9]],
    annars: () => { for (let i = 0; i < 9; i++) klocka(slump(700, 1100), 0.1 + i * 0.075, 0.035, 0.18); brus(0.7, 420, 0.7, 0.05); tonen(150, 230, 0.4, { typ: 'sawtooth', styrka: 0.06, om: 0.9 }); tonen(230, 92, 0.85, { typ: 'sawtooth', styrka: 0.07, om: 1.28 }); },
    ton: () => klocka(174.6, 0, 0.22, 1.1),
  }),
  svar: (h) => ({ in: [['glitter', 0.12, 0.03, { langd: 0.9, dovt: 4200 }], ['bubblor', 0.16, 0.1]], ton: () => (ren(PARLOR[h.nr ?? 0], 0.9, 0.17), ren(PARLOR[h.nr ?? 0] * 2, 0.6, 0.06, 0.07)) }),
  knarr: (h) => ({ in: [dovt('gnissel', 0.26, 0, { fart: 0.5 + (h.nr ?? 0) * 0.05, langd: 0.9, dovt: 1400 }), ['bubblor', 0.32, 0.24]], annars: () => (knarr(118 + (h.nr ?? 0) * 9, 0, 0.11), bubblor(4, 340, 0.25, 0.09)) }),
  // Pärlan: hennes egen ton, och sedan alla som redan är tagna i samma ackord.
  parla: (h) => ({ in: [['plopp', 0.55], ['glitter', 0.24, 0.12]], ton: () => (tonen(300, 980, 0.13, { typ: 'sine', styrka: 0.18 }), PARLOR.slice(0, (h.nr ?? 0) + 1).forEach((q, i) => (ren(q, 1.5, 0.15, 0.12 + i * 0.1), ren(q * 2, 0.9, 0.05, 0.16 + i * 0.1)))) }),
  spott: () => ({ in: [['plopp', 0.65, 0, { fart: 0.6 }], dovt('svep', 0.34, 0, { fart: 0.8 }), ...porl(3, 0.42, 0.05, 0.35)], annars: () => (brus(0.16, 1300, 0.5), bubblor(9, 460, 0.03, 0.12, 0.035)), ton: () => tonen(210, 760, 0.2, { typ: 'sine', styrka: 0.24 }) }),
  // Den kittliga fnissar, lite ljusare för varje drag. Slangen gnids mot skalet.
  kittlar: (h) => {
    const n = h.nr ?? 1, hz = SKALA[Math.min(7, n)] * 1.5;
    return { in: [['rep-knak', 0.17, 0, { nr: 0, fart: 1.05 + n * 0.07, langd: 0.26, dovt: 2600 }], ['skratt', 0.13 + n * 0.02, 0.06, { nr: 1, fart: 1.5 + n * 0.06, langd: 0.42, dovt: 3000 }], ['bubblor', 0.16, 0.08]], annars: () => bubblor(3, 620, 0.05, 0.08), ton: () => [0, 0.09, 0.18].forEach((om, i) => tonen(hz * (1 + i * 0.05), hz * 1.22, 0.07, { typ: 'triangle', styrka: 0.09, om: 0.05 + om })) };
  },
  // Till sist gapskrattar den.
  skrattar: () => ({ in: [['skratt', 0.5, 0, { nr: 0, fart: 1.45, langd: 1.5, dovt: 3400 }], ...porl(7, 0.34, 0, 0.9)], annars: () => bubblor(14, 520, 0, 0.12, 0.05), ton: () => { for (let i = 0; i < 8; i++) tonen(SKALA[7 - (i % 4)] * 1.5, SKALA[5] * 1.5, 0.08, { typ: 'triangle', styrka: 0.11, om: i * 0.105 }); } }),
  // Rymlingen klappar med skalen som kastanjetter och far i väg.
  skuttar: (h) => ({ in: [['klick', 0.34, 0, { fart: 0.8, dovt: 3200 }], ['klick', 0.3, 0.1, { fart: 0.92, dovt: 3200 }], dovt('svep', 0.26, 0.02, { fart: 1.15, dovt: 1400 }), ['bubblor', 0.26, 0.05, { fart: 1.2 }]], annars: () => (brus(0.03, 3000, 0.4), brus(0.03, 3000, 0.36, 0.1), bubblor(5, 560, 0.04, 0.09, 0.03)), ton: () => tonen(480 + ((h.nr ?? 0) % 3) * 60, 900, 0.16, { typ: 'sine', styrka: 0.13 }) }),
  // Den ger upp: ett pip, och en lång suck.
  fangad: () => ({ in: [['klick', 0.3, 0, { fart: 0.7, dovt: 3000 }], ['anga', 0.16, 0.3, { fart: 1.3, langd: 0.6, dovt: 1800 }], ...porl(3, 0.3, 0.3, 0.4)], annars: () => brus(0.5, 900, 0.2, 0.3), ton: () => (tonen(880, 1318.5, 0.14, { typ: 'sine', styrka: 0.16 }), tonen(1046.5, 392, 0.55, { typ: 'sine', styrka: 0.13, om: 0.22 })) }),
  // Ett öga i porten får syn på sin pärla.
  oga: (h) => ({ in: [dovt('klafs', 0.34, 0, { fart: 0.8 }), ['glitter', 0.16, 0.08, { langd: 0.8, dovt: 4600 }], ['bubblor', 0.2, 0.1]], annars: () => bubblor(4, 420, 0.05, 0.09), ton: () => (ren(PARLOR[h.nr ?? 0], 1.4, 0.16, 0.05), ren(PARLOR[h.nr ?? 0] * 2, 0.8, 0.05, 0.1), tonen(58, 50, 0.5, { styrka: 0.12 })) }),
  // Pärlljuset: en ton för varje pärla som tänds, och den högsta är den som flammar.
  parlljus: (h) => ({ in: [['glitter', 0.08 + 0.05 * (h.nr ?? 0), 0, { langd: 0.35, dovt: 4600 }]], ton: () => (ren(PARLOR[Math.max(0, h.nr ?? 0)] * 2, h.nr === 2 ? 0.9 : 0.4, h.nr === 2 ? 0.2 : 0.13)) }),
  // … skallet kom fel: ljuset rinner ner igen.
  parlslocknar: () => ({ in: [['anga', 0.12, 0, { fart: 1.5, langd: 0.35, dovt: 1800 }]], annars: () => brus(0.25, 900, 0.14), ton: () => tonen(523.25, 261.6, 0.32, { typ: 'sine', styrka: 0.11 }) }),
  // … och den kom rätt: pärlan far in i porten, som knakar till.
  parlskott: (h) => ({ in: [['plopp', 0.6, 0, { fart: 1.1 }], dovt('svep', 0.3, 0.02, { fart: 1.3 }), dovt('gnissel', 0.34, INST.hav.portljus.flyger - 0.05, { fart: 0.42, langd: 0.7, dovt: 1000 }), dovt('sten-duns', 0.34, INST.hav.portljus.flyger, { fart: 0.8, dovt: 1100 })], annars: () => (bubblor(6, 420, 0.03, 0.1), brus(0.3, 300, 0.4, 0.8)), ton: () => (ren(PARLOR[h.nr ?? 0] * 2, 1.3, 0.18, 0.03), ren(PARLOR[h.nr ?? 0], 1.5, 0.14, INST.hav.portljus.flyger)) }),
  // Rymlingen kniper ihop runt svansen igen …
  knep: () => ({ in: [['klick', 0.42, 0, { fart: 0.62, dovt: 3000 }], ['skal-duns', 0.26, 0.01], ['bubblor', 0.2, 0.05]], annars: () => (brus(0.05, 2400, 0.45), bubblor(3, 460, 0.05, 0.09)), ton: () => tonen(392, 261.6, 0.14, { typ: 'triangle', styrka: 0.12 }) }),
  // … och hoppar till när någon skäller rakt in i glipan.
  hoppsan: () => ({ in: [['klick', 0.3, 0, { fart: 1.1, dovt: 3400 }], ['bubblor', 0.3, 0.04, { fart: 1.3 }]], annars: () => bubblor(5, 620, 0.02, 0.08), ton: () => (tonen(784, 1568, 0.16, { typ: 'sine', styrka: 0.16 }), tonen(1046.5, 392, 0.55, { typ: 'sine', styrka: 0.12, om: 0.28 })) }),
  // Porten: en jättemussla vaknar och slår upp sig, långsamt och stort.
  port: () => ({
    in: [dovt('gnissel', 0.36, 0, { fart: 0.36, langd: 1.6, dovt: 900 }), dovt('sten-rullar', 0.5, 0.1, { fart: 0.62, dovt: 1000 }), dovt('jordras', 0.6, 0.3, { fart: 0.8, langd: 1.9, dovt: 900 }), dovt('sten-duns', 0.55, 2.35, { fart: 0.62, dovt: 1100 }), ['glitter', 0.28, 1.3], ...porl(9, 0.36, 0.2, 2.2)], annars: () => (brus(2.2, 260, 0.9), bubblor(16, 300, 0.3, 0.1, 0.12)),
    ton: () => (tonen(55, 41, 2.4, { styrka: 0.26 }), PARLOR.forEach((q, i) => (ren(q / 2, 2.6, 0.14, 0.1 + i * 0.35), ren(q, 1.9, 0.09, 1.15 + i * 0.12))), toner([523.25, 659.26, 783.99, 1046.5, 1318.5], 0.9, 0.13, 1.7, 0.13, 'triangle')),
  }),
  // Jättemusslan rapar: ett mörkt bubblande som tar slut med en liten bubbla.
  rap: (h) => ({ in: [['rap', 0.62, 0, { fart: 0.62 - (h.nr ?? 0) * 0.06, dovt: 1800 }], ...porl(2, 0.42, 0.5, 0.3)], annars: () => { for (let i = 0; i < 6; i++) tonen(118 * slump(0.9, 1.15), 73, 0.08, { typ: 'sawtooth', styrka: 0.2, om: i * 0.055 }); bubbla(354, 0.4, 0.16); } }),
  // Varje manet har sin ton i skalan, så att den som studsar över dem spelar en melodi.
  studs: (h, liten) => {
    const hz = SKALA[(h.nr ?? 0) % SKALA.length] * (liten ? 2 : 1);
    return { in: [dovt('studs', 0.26, 0, { dovt: 620 }), ['bubblor', 0.14, 0.06]], ton: () => (ren(hz, 0.7, 0.26), ren(hz * 4, 0.12, 0.06), tonen(hz * 0.5, hz, 0.2, { typ: 'sine', styrka: 0.2 })) };
  },
  // Strömmen suger tag i dem, och spottar ut dem igen.
  fors: () => ({ in: [dovt('svep', 0.5, 0, { fart: 0.5, dovt: 1800 }), ...porl(3, 0.34, 0.1, 0.5, 0.8)], annars: () => (brus(1.1, 620, 0.4), bubblor(8, 260, 0, 0.1)), ton: () => (tonen(131, 523, 0.9, { typ: 'sine', styrka: 0.16 }), toner([261.63, 329.63, 392, 523.25], 0.5, 0.12, 0.1, 0.1, 'triangle')) }),
  ut: () => ({ in: [dovt('plums-stor', 0.42, 0, { fart: 0.8 }), ...porl(3, 0.32, 0.1, 0.5, 1.1)], annars: () => (brus(0.8, 900, 0.3), bubblor(9, 420, 0.1, 0.1)), ton: () => toner([392, 523.25, 659.26, 783.99, 1046.5], 0.7, 0.13, 0.05, 0.08, 'triangle') }),
  // Ringarna spelar skalan uppåt så länge man inte missar någon.
  ring: (h) => { const hz = SKALA[(h.nr ?? 0) % SKALA.length] * 2; return { in: [['bubblor', 0.22, 0, { fart: 1.3 }], dovt('svep', 0.2, 0, { fart: 0.9, dovt: 2400 })], annars: () => bubblor(5, 520, 0, 0.08), ton: () => (ren(hz, 0.7, 0.24), ren(hz * 1.5, 0.5, 0.1, 0.06), ren(hz * 2, 0.6, 0.12, 0.1)) }; },
  redo: (_, liten) => ({ in: [['plopp', 0.3, 0, { fart: liten ? 1.4 : 0.95 }]], annars: () => bubbla(liten ? 520 : 340, 0, 0.12), ton: () => ren(liten ? 783.99 : 523.25, 0.25, 0.12) }),
  spak2: () => ({ in: [['tra-knak', 0.36, 0, { fart: 1.1, dovt: 2600 }], dovt('gnissel', 0.24, 0.1, { fart: 0.9, langd: 0.5 }), dovt('klafs', 0.3, 0.3)], annars: () => (knarr(150, 0, 0.09), tonen(180, 90, 0.2, { styrka: 0.2, om: 0.25 })), ton: () => toner([659.26, 1046.5], 0.4, 0.13, 0.12, 0.1, 'triangle') }),
  stot: () => ({ in: [dovt('sten-duns', 0.42, 0, { fart: 0.9 }), ['bubblor', 0.24, 0.05]], annars: () => (tonen(140, 60, 0.2, { styrka: 0.26 }), bubblor(4, 340, 0.05, 0.08)) }),
  // Uppblåst: ett stort klunk, gummi som töjs, en studs högre för varje manet, och till sist all luft ut på en gång.
  svaljer: () => ({ in: [['klunk', 0.5, 0, { fart: 0.8 }], ['rep-knak', 0.32, 0.12, { nr: 0, fart: 1.2, langd: 0.42 }], ['bubblor', 0.22, 0.05]], annars: () => brus(0.24, 1800, 0.12), ton: () => tonen(196, 784, 0.45, { typ: 'sine', styrka: 0.22 }) }),
  knuffar: () => ({ in: [dovt('studs', 0.42, 0, { dovt: 900 }), dovt('svep', 0.36, 0.02, { fart: 0.8 })], annars: () => brus(0.2, 700, 0.3), ton: () => toner([392, 523.25, 783.99], 0.35, 0.16, 0, 0.07, 'triangle') }),
  takten: (h) => ({ in: [['plopp', 0.2, 0, { fart: 1.5 }]], annars: () => bubbla(620, 0, 0.1), ton: () => ren(SKALA[(h.nr ?? 0) + 2] * 2, 0.25, 0.12) }),
  boing: (h) => { const hz = SKALA[(h.nr ?? 0) * 2 % SKALA.length] * 2; return { in: [dovt('studs', 0.36, 0, { fart: 1 + (h.nr ?? 0) * 0.12, dovt: 1400 }), ['bubblor', 0.16, 0.05]], annars: () => bubblor(4, 420, 0, 0.09), ton: () => (tonen(hz * 0.5, hz, 0.22, { typ: 'sine', styrka: 0.24 }), ren(hz, 0.6, 0.2, 0.06)) }; },
  flote: () => ({ in: [dovt('tra-duns', 0.6), dovt('tra-knak', 0.4, 0.04), ...porl(4, 0.34, 0.1, 0.7)], annars: () => (knarr(120, 0, 0.1), bubblor(8, 380, 0.05, 0.1)), ton: () => toner([523.25, 659.26, 783.99, 1046.5], 0.6, 0.16, 0.05, 0.08, 'triangle') }),
  pyser: () => ({
    in: [['anga', 0.42, 0, { fart: 0.9 }], ['anga', 0.32, 0.6, { fart: 0.75 }], ['anga', 0.2, 1.2, { fart: 0.62 }], ...porl(7, 0.32, 0, 1.8)], annars: () => bubblor(16, 460, 0, 0.09, 0.11),
    ton: () => { for (let i = 0; i < 22; i++) tonen(620 - i * 17 + (i % 2) * 90, 530 - i * 16, 0.1, { typ: 'sawtooth', styrka: 0.11 * (1 - i / 30), om: i * 0.085 }); },
  }),
  natet: () => ({ in: [dovt('rep-knak', 0.42, 0, { fart: 0.8 }), dovt('svep', 0.42, 0.1, { fart: 0.5, dovt: 1400 })], annars: () => brus(0.6, 900, 0.3), ton: () => toner([392, 523.25, 659.26, 783.99, 1046.5], 0.8, 0.13, 0.1, 0.1, 'triangle') }),
  // Upp på rockan: mjukt och runt, och den svarar med en djup, vänlig ton.
  pa: (_, liten) => ({ in: [['plopp', 0.4, 0, { fart: liten ? 1.1 : 0.78 }], ['bubblor', 0.22, 0.05]], annars: () => bubblor(4, 380, 0.04, 0.08), ton: () => ren(liten ? 523.25 : 392, 0.5, 0.16) }),
  rocka: () => ({ in: [dovt('svep', 0.5, 0, { fart: 0.4, dovt: 900 }), ...porl(5, 0.32, 0.2, 0.9)], annars: () => brus(1, 420, 0.5), ton: () => (tonen(98, 131, 0.9, { typ: 'sine', styrka: 0.26 }), toner([261.63, 392, 523.25, 659.26], 0.8, 0.13, 0.35, 0.12, 'triangle')) }),
  sats: (_, liten) => ({ in: [dovt('svep', 0.26, 0, { fart: 1 })], annars: () => bubbla(liten ? 520 : 340, 0, 0.12), ton: () => ren(liten ? 783.99 : 523.25, 0.4, 0.17) }),
  bada: () => ({ in: [['glitter', 0.26, 0.03]], annars: () => bubblor(8, 520, 0, 0.09), ton: () => toner([523.25, 659.26, 783.99, 1046.5], 0.5, 0.15, 0, 0.06, 'triangle') }),
  // Ut i solen, och ner igen med ett ordentligt plask.
  upphopp: () => ({ in: [['plums-stor', 0.8, 0, { fart: 0.8 }], ['plask', 0.75, 0.02], ['plask', 0.35, 0.5, { fart: 1.15 }]], annars: () => brus(0.9, 1700, 0.8), ton: () => toner([392, 523.25, 659.26, 783.99, 1046.5, 1318.51], 1, 0.15, 0.05, 0.09, 'triangle') }),
  plask: () => ({ in: [['plums-stor', 1, 0, { fart: 0.66 }], ['plask', 0.9, 0.03, { fart: 0.8 }], ...porl(8, 0.4, 0.2, 1.4)], annars: () => (brus(1.2, 900, 0.95), bubblor(14, 300, 0.1, 0.12)), ton: () => tonen(196, 65, 0.6, { typ: 'sine', styrka: 0.24 }) }),
  hejda: () => ({ in: [dovt('svep', 0.42, 0, { fart: 0.42, dovt: 900 }), ...porl(3, 0.3, 0.1, 0.6)], annars: () => brus(0.8, 420, 0.4), ton: () => (tonen(131, 98, 0.8, { typ: 'sine', styrka: 0.2 }), toner([783.99, 659.26, 523.25], 0.7, 0.12, 0.2, 0.14, 'triangle')) }),
  pust: (_, liten) => ({ in: porl(2, 0.44, 0, 0.16, liten ? 1.2 : 0.85), annars: () => (brus(0.2, 900, 0.22), bubblor(6, liten ? 420 : 280, 0.04, 0.13, 0.04)) }),
  // Roddbåten sliter sig ur nätet: trä som knakar, rep som går av, och en lång väg upp.
  bat: () => ({ in: [dovt('tra-knak', 0.7), dovt('rep-knak', 0.42, 0.08, { fart: 0.8 }), dovt('tra-brak', 0.55, 0.14, { langd: 0.6 }), dovt('tra-duns', 0.6, 0.42), dovt('svep', 0.5, 0.4, { fart: 0.35, dovt: 800 }), ...porl(7, 0.42, 0.2, 1.5)], annars: () => (knarr(76, 0, 0.13), [0.12, 0.3, 0.42].forEach((om) => brus(0.05, 2400, 0.55, om)), bubblor(16, 260, 0.2, 0.12, 0.07)), ton: () => tonen(82, 240, 1.7, { typ: 'sine', styrka: 0.22, om: 0.35 }) }),
  fri: () => ({ in: [dovt('svep', 0.36, 0, { fart: 0.42 }), ...porl(4, 0.3, 0, 1)], annars: () => brus(1.2, 620, 0.4), ton: () => toner([392, 523.25, 659.26], 0.5, 0.14, 0, 0.1, 'triangle') }),
  ombord: (_, liten) => ({ in: [['plopp', 0.42, 0, { fart: liten ? 1 : 0.74 }], ['bubblor', 0.3, 0.06]], annars: () => bubblor(4, 420, 0.05, 0.07), ton: () => tonen(liten ? 300 : 190, liten ? 760 : 520, 0.24, { typ: 'sine', styrka: 0.18 }) }),
  // Glaskupolen slår igen.
  inne: (_, liten) => ({ in: [['lucka', 0.52, 0, { fart: liten ? 1.2 : 1 }], ['is-klirr', 0.09, 0.02, { nr: 1, dovt: 3600 }]], annars: () => (ljud.duns(0.35), brus(0.3, 2600, 0.16, 0.08)), ton: () => klocka(liten ? 1046.5 : 783.99, 0.05, 0.12, 0.8) }),
  // Slangen lossnar med ett fräs, och motorn hostar i gång.
  lossa: () => ({ in: [['anga', 0.5], dovt('skopa', 0.3, 0.02)], annars: () => brus(0.5, 2800, 0.4), ton: () => (klocka(329.63, 0.04, 0.14, 0.5), ljud.host(0.7), setTimeout(() => ljud.host(0.95), 320), setTimeout(ljud.pigg, 760)) }),
  // Pärlorna rullar ner i lyktan, en i taget, och när alla ligger där tänds den.
  lyktan: (h) => ({ in: [['klunk', 0.34, 0, { fart: 1.25 + (h.nr ?? 0) * 0.12, dovt: 3200 }], ['bubblor', 0.16, 0.05]], annars: () => brus(0.05, 2200, 0.3), ton: () => (ren(PARLOR[h.nr ?? 0], 0.9, 0.18), ren(PARLOR[h.nr ?? 0] * 2, 0.5, 0.06, 0.03)) }),
  lampan: () => ({ in: [dovt('klick', 0.4, 0, { fart: 0.6 }), ['glitter', 0.34, 0.03], ['surr', 0.16, 0, { langd: 0.7, dovt: 1600 }]], annars: () => brus(0.3, 3200, 0.16), ton: () => (tonen(131, 523.25, 0.3, { typ: 'sine', styrka: 0.16 }), [261.63, 523.25, 659.26, 783.99, 1046.5].forEach((q, i) => ren(q, 2 - i * 0.2, 0.13, 0.14 + i * 0.05))) }),
  // Ekolodet svarar, låset slår om, luckan gnisslar upp och slår i väggen.
  lucka: () => ({ in: [ekolod(0.45), dovt('skopa', 0.5, 0.16, { fart: 0.85 }), dovt('gnissel', 0.32, 0.26, { fart: 0.45, langd: 0.9, dovt: 1200 }), dovt('skopa', 0.6, 0.72, { fart: 0.62 })], annars: () => (pling(), knarr(92, 0.2, 0.08), setTimeout(() => ljud.duns(0.45), 620)), ton: () => klocka(146.8, 0.16, 0.14, 0.9) }),
  // Vraket börjar glida mot kanten: sten som rasar, plankor som bryts och ett skrov som stönar.
  glider: () => ({
    in: [dovt('jordras', 0.95, 0, { fart: 0.7, dovt: 800 }), dovt('tra-brak', 0.75, 0.15, { fart: 0.7 }), dovt('gnissel', 0.44, 0.3, { fart: 0.34, dovt: 900 }), dovt('sten-rullar', 0.6, 0.6, { fart: 0.7, dovt: 900 }), dovt('tra-knak', 0.65, 0.95, { fart: 0.7 }), dovt('jordras', 0.75, 1.2, { fart: 0.62, dovt: 700 }), dovt('tra-brak', 0.6, 1.8, { fart: 0.62 }), dovt('tra-knak', 0.5, 2.5, { fart: 0.6 })],
    annars: () => (knarr(58, 0.2, 0.13), knarr(70, 1.1, 0.11), knarr(52, 2, 0.13)), ton: () => ljud.mullra(3.2, 1),
  }),
  tat: () => ({ in: [['klafs', 0.52], ['plopp', 0.46, 0.06, { fart: 0.85 }]], annars: () => (tonen(480, 170, 0.13, { typ: 'sine', styrka: 0.34 }), brus(0.12, 760, 0.45)), ton: () => toner([659.26, 783.99], 0.25, 0.12, 0.12, 0.09, 'triangle') }),
  lacka: () => ({ in: [['plopp', 0.5, 0, { fart: 0.8 }], ['anga', 0.42, 0, { fart: 1.3, langd: 0.7 }], ['bubblor', 0.3, 0.12]], annars: () => (brus(0.9, 3600, 0.26), brus(0.05, 2200, 0.5), bubblor(5, 640, 0.1, 0.07)) }),
  dunk: () => ({ in: [dovt('skopa', 0.42, 0, { fart: 0.72, dovt: 1100 })], ton: () => (ljud.duns(0.5), klocka(130.8, 0, 0.14, 0.7)) }),
  // Stimmet skingras: hundra små fenor på en gång.
  stim: () => ({ in: [['vingar', 0.42, 0, { fart: 1.5, dovt: 2600 }], ['vingar', 0.32, 0.13, { fart: 1.85, dovt: 2600 }], ['bubblor', 0.3, 0.05]], annars: () => { for (let i = 0; i < 16; i++) brus(0.035, slump(1400, 3200), 0.2, i * 0.03); }, ton: () => toner([783.99, 880, 1046.5, 1174.7, 1318.5], 0.22, 0.07, 0.05, 0.05) }),
  // Muränan drar in huvudet och muttrar.
  murana: () => ({ in: [dovt('svep', 0.46, 0, { fart: 0.9 }), ['klafs', 0.3, 0.26, { fart: 0.7 }]], annars: () => brus(0.34, 520, 0.5, 0.05), ton: () => (tonen(330, 105, 0.3, { typ: 'sawtooth', styrka: 0.08 }), [0.5, 0.64, 0.76].forEach((om) => tonen(112, 88, 0.1, { typ: 'sawtooth', styrka: 0.08, om }))) }),
  kista: () => ({ in: [dovt('gnissel', 0.3, 0, { fart: 0.7, langd: 0.6 }), dovt('tra-duns', 0.55, 0.36), ['is-klirr', 0.17, 0.4, { nr: 1, dovt: 4200 }], ['glitter', 0.3, 0.42]], annars: () => (brus(0.8, 300, 0.8), knarr(70, 0, 0.08)), ton: () => { for (let i = 0; i < 12; i++) ren(slump(1800, 3400), 0.16, 0.03, 0.4 + i * 0.05 + slump(0, 0.04)); } }),
  // Bläckfisken blir lika förvånad som alla andra, och sedan försvinner den i ett moln.
  blackfisk: () => ({ in: [['plopp', 0.42, 0, { fart: 0.6 }], ['klafs', 0.55, 0.36, { fart: 0.75 }], dovt('svep', 0.4, 0.42, { fart: 0.5 }), ...porl(5, 0.4, 0.42, 0.8, 0.8)], annars: () => (brus(0.9, 480, 0.8, 0.4), bubblor(12, 240, 0.42, 0.13)), ton: () => (tonen(170, 430, 0.22, { styrka: 0.24 }), tonen(430, 150, 0.42, { styrka: 0.2, om: 0.2 })) }),
  rullar: () => ({ in: [dovt('gnissel', 0.3, 0, { fart: 0.36, langd: 2, dovt: 800 }), dovt('tra-knak', 0.36, 0.5, { fart: 0.6, dovt: 1100 })], annars: () => (knarr(slump(56, 78), 0.1, 0.09), knarr(slump(64, 90), 0.8, 0.06)), ton: () => tonen(44, 36, 1.3, { styrka: 0.24 }) }),
  // Ut i det öppna vattnet: allt blir ljusare på en gång.
  ute: () => ({ in: [dovt('svep', 0.5, 0, { fart: 0.32, dovt: 900 }), ...porl(6, 0.3, 0.1, 1.6)], ton: () => [130.81, 196, 261.63, 329.63, 392, 523.25].forEach((q, i) => ren(q, 2.8 - i * 0.2, 0.13, i * 0.16)) }),
  // Tonerna stiger för varje lykta som är tänd.
  lykta: (h) => ({ in: [['glitter', 0.17, 0.04, { dovt: 5200 }]], ton: () => [[392, 523.25], [440, 523.25], [523.25, 659.26], [587.33, 783.99], [659.26, 880], [783.99, 1046.5], [880, 1046.5], [1046.5, 1318.51]][Math.min(8, h.nr || 1) - 1].forEach((q, i) => (ren(q, 1.6, 0.17, i * 0.16), ren(q * 2, 0.9, 0.05, i * 0.16 + 0.04))) }),
  // Ubåten bryter ytan.
  yta: () => ({ in: [['plums-stor', 1.05, 0, { fart: 0.72 }], ['plask', 1, 0.04, { fart: 0.85 }], ['plask', 0.6, 0.55], ['plask', 0.36, 1.2, { fart: 1.1 }]], annars: () => (brus(1.3, 1900, 0.95), brus(0.6, 520, 1), [0.5, 0.75, 1.1, 1.5].forEach((om) => brus(0.35, 2600, 0.2, om))), ton: () => (tonen(150, 46, 0.6, { typ: 'sine', styrka: 0.65 }), toner([523.25, 659.26, 783.99, 1046.5, 1318.5], 1.2, 0.13, 0.25, 0.11, 'triangle')) }),
  // Hoppet i land.
  strand: () => ({ in: [['plask', 0.44, 0, { langd: 0.9 }], ['tass-sand', 0.5, 0.42, { fart: 0.8 }], ['tass-sand', 0.4, 0.5]], annars: () => brus(0.35, 1500, 0.35), ton: () => tonen(240, 700, 0.3, { typ: 'sine', styrka: 0.2 }) }),
  // En blåsfisk blir förvånad och blåser upp sig till en boll.
  blas: () => ({ in: [['rep-knak', 0.3, 0, { nr: 0, fart: 1.5, langd: 0.3 }], ['plopp', 0.42, 0.21, { fart: 1.15 }]], annars: () => brus(0.2, 1600, 0.2), ton: () => tonen(240, 1050, 0.24, { styrka: 0.2 }) }),
  // Klorna klapprar.
  krabba: () => ({ in: [0, 0.09, 0.3, 0.39, 0.6, 0.69].map((om, i): Rad => ['klick', 0.36, om, { fart: i % 2 ? 0.9 : 0.74, dovt: 3400 }]), annars: () => [0, 0.09, 0.3, 0.39, 0.6, 0.69].forEach((om) => brus(0.03, 3400, 0.5, om)), ton: () => [0, 0.09, 0.3, 0.39, 0.6, 0.69].forEach((om, i) => tonen(i % 2 ? 1500 : 1250, 700, 0.035, { typ: 'square', styrka: 0.035, om })) }),
  peruk: () => ({ in: [['klafs', 0.44], ['bubblor', 0.22, 0.24]], annars: () => (brus(0.24, 900, 0.4), bubbla(300, 0.3)), ton: () => tonen(620, 150, 0.26, { typ: 'sine', styrka: 0.2 }) }),
  // Slangen snörs åt runt korken: gummi mot kork, och en ton högre för varje halvt varv.
  snor: (h) => { const n = h.nr ?? 0; return { in: [['rep-knak', 0.4, 0, { nr: 0, fart: 0.85 + 0.14 * n, langd: 0.45, dovt: 2600 }], ['bubblor', 0.14 + 0.05 * n, 0.08]], annars: () => knarr(150 + 40 * n, 0, 0.09), ton: () => (ren(SKALA[Math.min(7, 1 + n)], 0.3, 0.13), ren(SKALA[Math.min(7, 1 + n)] / 2, 0.36, 0.1)) }; },
  slinter: () => ({ in: [dovt('svep', 0.3, 0, { fart: 1.4 }), ['rep-knak', 0.22, 0.02, { nr: 0, fart: 1.5, langd: 0.3 }]], annars: () => brus(0.3, 1200, 0.25), ton: () => tonen(392, 196, 0.32, { typ: 'triangle', styrka: 0.12 }) }),
  // Bubblan tar med sig den lilla, och till sist spricker den.
  lyfter: () => ({ in: [['plopp', 0.55, 0, { fart: 0.7 }], ...porl(3, 0.26, 0.1, 0.5)], annars: () => bubbla(260, 0, 0.2), ton: () => (tonen(261.63, 392, 0.4, { typ: 'sine', styrka: 0.16 }), ren(523.25, 0.4, 0.07, 0.3)) }),
  spricker: () => ({ in: [['plopp', 0.6, 0, { fart: 1.25 }], ...porl(5, 0.34, 0.03, 0.5)], annars: () => bubblor(8, 500, 0.02, 0.1), ton: () => tonen(784, 1318, 0.07, { typ: 'sine', styrka: 0.14 }) }),
  // Draken: den lilla lyfter i slangen, och ett gnissel när den sträcks.
  drake: () => ({ in: [dovt('svep', 0.36, 0, { fart: 0.8, dovt: 1800 }), ['rep-knak', 0.2, 0.05, { nr: 0, fart: 1.2, langd: 0.35, dovt: 2400 }]], annars: () => brus(0.4, 900, 0.25), ton: () => toner([392, 523.25, 659.26], 0.35, 0.12, 0, 0.08, 'triangle') }),
  // Den stora släpper efter: slangen löper ut.
  lopte: () => ({ in: [['rep-knak', 0.3, 0, { nr: 0, fart: 1.6, langd: 0.3, dovt: 2800 }], dovt('svep', 0.28, 0.02, { fart: 1.3, dovt: 2000 })], annars: () => brus(0.2, 1500, 0.2), ton: () => tonen(262, 523, 0.22, { typ: 'triangle', styrka: 0.12 }) }),
  nadde: () => ({ in: [['klafs', 0.36, 0.22, { fart: 1.2 }], ['bubblor', 0.2, 0.2]], annars: () => bubblor(4, 520, 0.2, 0.08), ton: () => toner([523.25, 659.26, 783.99], 0.3, 0.14, 0.08, 0.07, 'triangle') }),
  // Skallet kom, men slangen höll emot. Och: den for förbi ruskan.
  spanns: () => ({ in: [['rep-knak', 0.3, 0, { nr: 0, fart: 0.9, langd: 0.4, dovt: 2200 }]], annars: () => knarr(160, 0, 0.08), ton: () => tonen(330, 294, 0.2, { typ: 'triangle', styrka: 0.1 }) }),
  forbi: () => ({ in: [dovt('svep', 0.34, 0, { fart: 1.1, dovt: 1600 }), ...porl(3, 0.24, 0.1, 0.4)], annars: () => brus(0.3, 1000, 0.25), ton: () => tonen(392, 262, 0.34, { typ: 'triangle', styrka: 0.1 }) }),
  // Pinnen rycks ut, och strax efter slår luckan i.
  pinnen: (h) => ({ in: [['plopp', 0.5, 0, { fart: 0.9 }], dovt('tra-knak', 0.4, 0.02), dovt('gnissel', 0.2, 0.1, { fart: 0.8, langd: 0.3 }), dovt('tra-duns', 0.62, 0.42), dovt('sten-duns', 0.34, 0.43, { fart: 0.8 })], annars: () => (knarr(140, 0, 0.1), tonen(120, 55, 0.25, { styrka: 0.28, om: 0.42 })), ton: () => ren([523.25, 659.26, 783.99][(h.nr ?? 0) % 3], 0.6, 0.18, 0.05) }),
  // Strömmen dör ut, och det blir stilla.
  // Vattnet trycker upp luckorna i den sista strömmen igen, och till sist slår de i taket.
  trycks: () => ({ in: [dovt('gnissel', 0.3, 0, { fart: 0.7, langd: 0.6 }), dovt('tra-knak', 0.3, 0.25, { fart: 0.8 })], annars: () => knarr(110, 0, 0.12), ton: () => tonen(196, 294, 0.7, { typ: 'triangle', styrka: 0.08 }) }),
  uppigen: () => ({ in: [dovt('tra-duns', 0.6), dovt('tra-knak', 0.36, 0.05), dovt('svep', 0.36, 0.1, { fart: 0.8, dovt: 1300 })], annars: () => brus(0.4, 700, 0.3), ton: () => tonen(330, 196, 0.4, { typ: 'triangle', styrka: 0.1, om: 0.08 }) }),
  lugnt: (h) => ({ in: [dovt('svep', 0.4, 0, { fart: 0.42, dovt: 900 }), ...porl(4, 0.28, 0.2, 0.9)], annars: () => brus(0.9, 480, 0.35), ton: () => toner([[392, 523.25, 659.26], [440, 587.33, 783.99], [523.25, 659.26, 783.99, 1046.5]][(h.nr ?? 0) % 3], 0.7, 0.15, 0.1, 0.1, 'triangle') }),
  // Jättekrabban vaknar i öppningen: skalet knakar, och klorna klapprar två gånger.
  krabban: () => ({ in: [dovt('sten-rullar', 0.36, 0, { fart: 0.8, langd: 0.8 }), dovt('tra-knak', 0.4, 0.1, { fart: 0.6 }), ...[0.75, 0.87, 1.1, 1.22].map((om): Rad => ['klick', 0.6, om, { fart: 0.5, dovt: 2600 }])], annars: () => (knarr(80, 0, 0.12), [0.75, 0.87, 1.1, 1.22].forEach((om) => brus(0.05, 1800, 0.6, om))), ton: () => [130.81, 196, 185].forEach((q, i) => tonen(q, q * 0.94, 0.4, { typ: 'triangle', styrka: 0.15, om: i * 0.2 })) }),
  // Klon åker upp: en ton som stiger, så att man hinner titta efter skuggan.
  klolyft: () => ({ in: [dovt('svep', 0.34, 0, { fart: 0.7, dovt: 1300 }), dovt('tra-knak', 0.22, 0.05, { fart: 0.8 })], annars: () => brus(0.35, 800, 0.25), ton: () => tonen(196, 392, 0.5, { typ: 'triangle', styrka: 0.11 }) }),
  kloslag: () => ({ in: [dovt('sten-duns', 0.72, 0, { fart: 0.75 }), ['klafs', 0.36, 0.03, { fart: 0.8 }], ['bubblor', 0.26, 0.08]], annars: () => brus(0.25, 420, 0.9), ton: () => tonen(110, 48, 0.24, { typ: 'sine', styrka: 0.4 }) }),
  kloloss: () => ({ in: [['klafs', 0.4, 0, { fart: 1.1 }], dovt('svep', 0.32, 0.04, { fart: 1.1, dovt: 1700 })], annars: () => brus(0.25, 1100, 0.35), ton: () => tonen(294, 196, 0.28, { typ: 'triangle', styrka: 0.11 }) }),
  // Bläckfiskens armar: en smyger fram, en får ljus på sig och slinker in, och en puttar till ubåten.
  armen: (h) => ({ in: [dovt('klafs', 0.3, 0, { fart: 1.15 }), ['bubblor', 0.22, 0.05, { fart: 1.2 }]], annars: () => bubblor(3, 420, 0.02, 0.09), ton: () => tonen(SKALA[(h.nr ?? 0) + 1], SKALA[(h.nr ?? 0) + 3], 0.22, { typ: 'triangle', styrka: 0.12 }) }),
  armslapp: (h) => ({ in: [['plopp', 0.5, 0, { fart: 1.2 }], dovt('svep', 0.26, 0.02, { fart: 1.3 })], annars: () => bubblor(5, 520, 0.02, 0.08), ton: () => (tonen(988, 494, 0.2, { typ: 'sine', styrka: 0.13 }), ren(PARLOR[h.nr ?? 0] * 2, 0.8, 0.16, 0.08)) }),
  armputt: () => ({ in: [dovt('klafs', 0.5, 0, { fart: 0.75 }), dovt('skopa', 0.32, 0.03, { fart: 0.72, dovt: 1100 })], annars: () => brus(0.12, 500, 0.5), ton: () => (ljud.duns(0.5), tonen(196, 130.8, 0.24, { styrka: 0.14 })) }),
  kloklapp: () => ({ in: [['klick', 0.34, 0, { fart: 0.62, dovt: 3000 }], ['klick', 0.26, 0.09, { fart: 0.74, dovt: 3000 }]], annars: () => (brus(0.03, 2600, 0.4), brus(0.03, 2600, 0.3, 0.09)) }),
  klonk: () => ({ in: [['plopp', 0.45, 0, { fart: 0.85 }], dovt('skal-duns', 0.4, 0), ['bubblor', 0.28, 0.06]], annars: () => (brus(0.1, 700, 0.6), bubblor(4, 480, 0.05, 0.1)), ton: () => tonen(330, 165, 0.2, { styrka: 0.16 }) }),
  // Skallet under magen: den hoppar högt, och tonerna stiger för varje gång.
  krabbhopp: (h) => ({ in: [['studs', 0.5, 0, { fart: 0.75 }], ['klick', 0.5, 0.12, { fart: 0.6 }], ['klick', 0.42, 0.22, { fart: 0.75 }], ...porl(5, 0.32, 0.05, 0.6)], annars: () => bubblor(8, 420, 0.02, 0.1), ton: () => (tonen(262, 1046, 0.3, { typ: 'sine', styrka: 0.2 }), toner([[392, 523.25, 659.26], [440, 587.33, 783.99], [523.25, 659.26, 783.99, 1046.5]][(h.nr ?? 0) % 3], 0.5, 0.17, 0.12, 0.08, 'triangle')) }),
  // Benen släpper, och strömmen tar den.
  krabbsug: () => ({ in: [dovt('svep', 0.6, 0.35, { fart: 0.45, dovt: 1400 }), ['klick', 0.4, 0, { fart: 0.7 }], ['klick', 0.4, 0.12, { fart: 0.8 }], ['klick', 0.4, 0.24, { fart: 0.9 }], ['plopp', 0.6, 0.5, { fart: 0.55 }], ...porl(8, 0.36, 0.5, 1.2)], annars: () => (brus(1.1, 700, 0.6, 0.3), bubblor(12, 300, 0.5, 0.12)), ton: () => (tonen(784, 131, 0.9, { typ: 'sine', styrka: 0.2, om: 0.4 }), toner([523.25, 659.26, 783.99, 1046.5], 0.9, 0.16, 1.2, 0.1, 'triangle')) }),
  ...HAJLATER,
};

/** Allt som har ett eget ljud, utan `hav:`. */
export const HAVSLJUD = Object.keys(HAVSLATER);
/** Havets egna ljud, och det som är annorlunda med de vanliga under vattnet. sida är var i bild det händer, −1 till vänster och 1 till höger. */
export function havsljud(h: Handelse, liten: boolean, under: boolean, sida = 0) {
  if (h.typ === 'skall' && liten && under) spelaLater({ in: [ekolod(0.36, 0.05)], annars: pling }, sida);
  const f = h.typ.startsWith('hav:') && HAVSLATER[h.typ.slice(4)];
  if (f) spelaLater(f(h, liten), sida);
}

/**
 * Ljuden som pågår: havet, bubblor ur hjälmarna, slangen som gnisslar, strömmen, ubåtens motor, vraket som knarrar och valens sång, och måsar och vågor när man har kommit upp.
 * Bakgrunden ligger här och inte i `BAKGRUND` i `ljud.ts`, för den byts när ubåten bryter ytan.
 */
export class Havsbrus {
  private nasta = { bubblor: 1.5, putt: 0, knarr: 2.4, mas: 1.6, spand: 0, val: 24 };
  private sjong = false;
  private plats = [0, 0, 0];
  private steg = -1;
  private botten = [true, true];
  rita(hav: Havet, ovan: boolean, dt: number) {
    const { ubat: u, simning, revet, v } = hav, { nasta: n } = this;
    // Står spelet stilla är det tyst.
    if (v.stegNr === this.steg) return;
    this.steg = v.stegNr;
    for (const k of Object.keys(n) as (keyof typeof n)[]) n[k] -= dt;
    const p = u ? [u.pos.x, u.pos.y, u.pos.z] : this.plats, fart = Math.min(1, Math.hypot(...p.map((q, i) => q - this.plats[i])) / Math.max(0.005, dt) / 2.6);
    this.plats = p;
    const igen = (k: keyof typeof n, a: number, b: number) => n[k] <= 0 && ((n[k] = slump(a, b)), true);
    if (ovan) return strandljud(() => igen('mas', 3.5, 8));
    runt('miljo-hav', 0.13, 1, 1.4);
    const ombord = v.hundar.every((h) => h.ombord), mitt = (v.hundar[0].z + v.hundar[1].z) / 2, x = (v.hundar[0].x + v.hundar[1].x) / 2;
    if (igen('bubblor', 1.6, 4) && !ombord && !spela('bubblor', { styrka: slump(0.07, 0.12), fart: slump(1, 1.7) })) bubblor(3, slump(300, 520), 0, 0.03, 0.09);
    // Tassarna tar i botten: sanden pyser till.
    simning.sim.forEach((q, i) => {
      if (q.botten && !this.botten[i] && !v.hundar[i].ombord) spela('tass-sand', { styrka: v.typer[i].storlek === 'liten' ? 0.16 : 0.24, fart: 0.62, dovt: 1100 });
      this.botten[i] = q.botten;
    });
    // Slangen är sträckt och drar i något: ett gummigt gnissel.
    if (simning.krok && simning.spand > 0.8 && igen('spand', 0.5, 0.9) && !spela('rep-knak', { styrka: slump(0.14, 0.22), fart: slump(0.85, 1.25), langd: 0.45, dovt: 2400 })) tonen(slump(300, 360), slump(420, 480), 0.16, { typ: 'triangle', styrka: 0.045 });
    // Allt som forsar: bubblorna ur hålet där korken satt, strömmen och läckorna. De är långt ifrån varandra.
    const { propp, fors } = revet, hal = propp?.borta ? klam(1.2 - Math.hypot(x - propp.p.x, mitt - propp.p.z) / 13) : 0, inne = fors ? (fors.fas === 'aker' ? 0.7 + 0.6 * klam(fors.fart / 13) : klam(1 - Math.max(mitt - fors.p.z0 - 3, fors.p.z1 - 3 - mitt) / 14) * +(mitt > fors.p.z0 - 1 || mitt < fors.p.z1 + 1)) : 0, lacker = u?.lackor.length ?? 0;
    // Strömmarna i början hörs starkast bredvid den som är på tur.
    const ur = revet.draken?.nu, drag = ur ? klam(1.25 - Math.abs(mitt - ur.p.sten.z) / 13) * ur.styrka : 0;
    if (drag > 0) runt('fors', 0.2 * drag, 0.86, 0.2);
    else if (hal > 0) runt('fors', 0.15 * hal, 1.45, 0.3);
    else if (inne > 0) runt('fors', 0.24 * inne, 0.72, 0.2);
    else if (lacker) runt('fors', 0.11 + 0.05 * lacker, 1.8, 0.1);
    if (!u || u.framme) return;
    // Motorn surrar på ett G när den står stilla och glider upp mot ett C när den kör. Skruven puttrar i takt.
    if (u.fas === 'vraket' || u.fas === 'upp' || u.fas === 'ytan') {
      runt('surr', 0.05 + fart * 0.07, 0.668 + fart * 0.223, 0.3);
      if (igen('putt', 0.3 - fart * 0.17, 0.32 - fart * 0.17)) tonen(74 + fart * 46, 52, 0.09, { typ: 'sine', styrka: 0.09 + fart * 0.06 }), Math.random() < 0.3 && spela('bubblor', { styrka: 0.07, fart: slump(1.2, 1.8) });
    }
    // Skrovet stönar.
    if (u.fas !== 'upp' && mitt < VRAK.z + 26 && igen('knarr', 3.4, 6.5) && !(Math.random() < 0.6 ? spela('gnissel', { styrka: ombord ? 0.17 : 0.08, fart: slump(0.3, 0.42), langd: 2.2, dovt: 900 }) : spela('tra-knak', { styrka: ombord ? 0.2 : 0.1, fart: slump(0.5, 0.65), dovt: 1000 }))) knarr(slump(54, 88), 0, ombord ? 0.05 : 0.025);
    // Valen hörs långt bortifrån då och då, och sjunger på riktigt när den glider förbi.
    if (u.fas === 'upp' && u.tid > 2.4 && !this.sjong) {
      this.sjong = true;
      if (spela('val', { nr: 0, styrka: 0.5, fart: 0.986, slump: 0, pan: -0.5 })) spela('val', { nr: 1, styrka: 0.46, fart: 0.83, slump: 0, om: 2.9, pan: -0.1 }), spela('val', { nr: 0, styrka: 0.4, fart: 0.79, slump: 0, om: 6.1, pan: 0.5 });
      else [[196, 262, 1.5, 0], [262, 175, 1.8, 1.4], [175, 330, 2.1, 3.6], [330, 196, 2.4, 5.6]].forEach(([a, b, l, om]) => tonen(a, b, l, { typ: 'sine', styrka: 0.16, om, ren: true }));
    } else if (!ombord && igen('val', 38, 70)) spela('val', { styrka: 0.11, fart: 0.83, slump: 0, nr: 1, dovt: 500, pan: slump(-0.7, 0.7) });
  }
}
const klam = (q: number) => Math.max(0, Math.min(1, q));
/** Uppe vid ytan: vågor mot stranden, och en mås då och då. */
export function strandljud(dags: () => boolean, styrka = 0.2) {
  if (!runt('vagor', styrka, 1, 0.8) && Math.random() < 0.004) brus(2.2, 620, 0.16);
  if (dags() && !spela('mas', { styrka: slump(0.12, 0.22), pan: slump(-0.7, 0.7), slump: 0.08 })) for (let i = 0; i < 3; i++) tonen(slump(980, 1250), 720, 0.22, { typ: 'triangle', styrka: 0.035, om: i * 0.27 });
}
/** Glaset i hjälmen lyfter i luftbubblan runt skålen, och sätter sig på plats när hunden simmar ut igen. */
export const glaslyft = (upp: boolean) => spelaLater(upp ? { in: [['plums-liten', 0.26, 0, { dovt: 2600 }], ['plopp', 0.32, 0.05]], annars: () => bubbla(420, 0, 0.12) } : { in: [['plopp', 0.34, 0.1, { fart: 0.72 }], ['bubblor', 0.2, 0.14]], annars: () => bubbla(300, 0, 0.12) });
