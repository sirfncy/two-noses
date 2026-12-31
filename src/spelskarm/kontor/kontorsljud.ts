import { FLAKT } from '../../regler/kontor/flakten';
import { klam, mjuk } from '../../regler/kontor/grund';
import { BRICKOR } from '../../regler/kontor/dominon';
import { UPP } from '../../regler/kontor/hissen';
import { CHEFEN } from '../../regler/kontor/kattkropp';
import { FAS } from '../../regler/kontor/laset';
import { kontoret } from '../../regler/kontoret';
import { INST } from '../../installningar';
import type { Handelse, Varld } from '../../regler/varld';
import { type Later, type Rad, spelaLater } from '../handelseljud';
import { runt, spela } from '../inspelat';
import { brus, ljud, tonen } from '../ljud';
import type { Varldsvy } from '../varldsvy';
import type { Vy } from '../vy';

/** Ljuden på kontoret: det som låter när något händer, och det som går runt så länge något rör sig. */
export const sinus = (fran: number, till: number, langd: number, styrka = 0.2, om = 0) => tonen(fran, till, langd, { typ: 'sine', styrka, om });
/** Kontorets egen ton, som när man knackar på en penna mot en kopp: rund och kort. */
export const knack = (hz: number, om = 0, styrka = 0.18) => (sinus(hz, hz * 0.997, 0.36, styrka, om), sinus(hz * 3.93, hz * 3.9, 0.06, styrka * 0.32, om));
export const ackord = (toner: number[], om = 0, mellan = 0.085, styrka = 0.15) => toner.forEach((q, i) => knack(q, om + i * mellan, styrka));
/** Ett steg i en skala där allt låter bra ihop. */
const skala = (n: number, bas = 523) => bas * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][Math.max(0, n) % 9] / 12);
/** Städrobotens röst: korta fyrkantiga pip. */
const pipet = (toner: number[], mellan = 0.08, om = 0) => toner.forEach((q, i) => tonen(q, q, 0.07, { typ: 'square', styrka: 0.036, om: om + i * mellan }));
const nekad = () => (tonen(247, 233, 0.12, { typ: 'square', styrka: 0.04 }), tonen(208, 196, 0.18, { typ: 'square', styrka: 0.04, om: 0.13 }));
/** När lamporna i den sista korridoren tänds, i sekunder efter ylet. Bilden räknar ut samma sak i `dorrvy.ts`. */
const TANDS = [1.87, 2.02, 2.21, 2.37, 2.49, 2.63, 2.74, 2.86, 2.98];
/** Varje plats som man ser från hissen låter svagt på håll: fågeln, fåret, ugglan, valen, ångan, bjällrorna och stjärnorna. */
const PLATSER: Rad[] = [['fagel', 0.22], ['far', 0.13], ['uggla', 0.24], ['val', 0.24], ['anga', 0.12, 0, { langd: 0.9 }], ['bjallror', 0.16], ['glitter', 0.24], ['svep', 0.16, 0, { fart: 0.5 }], ['sten-duns', 0.22, 0, { fart: 0.6 }]];

const VANING = [392, 440, 523, 587, 659, 784, 880, 988, 1047];
/** Tonen för var och en av låsets tre kolvar. */
const KOLVTON = [523, 659, 784];

/** Inspelningarna ger ytan: papperet, boken som dunsar och låset. Tonerna ovanpå hörs alltid. */
export const LJUD: Record<string, (h: Pick<Handelse, 'nr' | 'z'>, liten: boolean) => Later> = {
  // ---------- Entrén ----------
  fack: (_, liten) => ({ in: [['lucka', 0.2, 0, { langd: 0.3, fart: 1.2 }]], ton: () => knack(liten ? 523 : 392, 0, 0.16) }),
  dorr: () => ({ in: [['svep', 0.34, 0, { fart: 0.55 }], ['lucka', 0.26, 0, { fart: 0.8 }]], annars: () => brus(0.5, 700, 0.3), ton: () => ackord([392, 523], 0, 0.1) }),
  // En ensam får dörren att ge efter och gnissla, sedan står den emot.
  knarr: () => ({ in: [['gnissel', 0.2, 0, { fart: 0.75, langd: 0.6 }]], annars: () => tonen(170, 140, 0.4, { typ: 'sawtooth', styrka: 0.06 }), ton: () => sinus(160, 128, 0.3, 0.14) }),
  dorrklar: () => ({ in: [['glitter', 0.16]], ton: () => ackord([523, 659, 784]) }),
  kort: () => ({ in: [['papper', 0.34, 0, { fart: 1.25, langd: 0.3 }]], annars: () => brus(0.1, 3000, 0.16), ton: () => ackord([784, 1047], 0, 0.07) }),
  pip: () => ({ ton: () => [0, 0.11].forEach((om) => tonen(1319, 1319, 0.075, { typ: 'square', styrka: 0.045, om })) }),
  knapp: (h) => ({ in: [['klick', 0.5], ['lucka', 0.16, 0, { fart: 1.4, langd: 0.25 }]], ton: () => (h.nr ? knack(659) : nekad()) }),
  sparr: () => ({ in: [['ding', 0.36, 0, { nr: 0 }], ['lucka', 0.5, 0.05], ['svep', 0.4, 0.1, { fart: 0.75 }]], annars: () => brus(0.35, 1200, 0.3), ton: () => ackord([523, 659, 784, 1047], 0.05) }),
  // Upp på kontorsstolen, hålslagaren eller kopiatorn.
  upp: (h, liten) => ({ in: h.z > -90 ? [['studs', 0.26, 0, { fart: 1.25 }], ['gnissel', 0.08, 0.05, { fart: 1.6, langd: 0.25 }]] : [['tra-duns', 0.36, 0, { fart: liten ? 1.2 : 0.95 }]], ton: () => sinus(liten ? 330 : 240, liten ? 520 : 380, 0.2, 0.15) }),
  // Stolarna slår i varandra, hårdare ju fortare de far.
  stolduns: (h) => { const s = klam((h.nr ?? 4) / 10, 0, 1); return { in: [['tra-duns', 0.14 + 0.42 * s, 0, { fart: 1.18, slump: 0.12 }], ['studs', 0.06 + 0.22 * s, 0, { fart: 1.45, slump: 0.12 }]], annars: () => ljud.duns(0.12 + 0.3 * s) }; },
  // ---------- Musen ----------
  // Den pratar i små snabba toner: uppåt när den är kaxig och neråt när det går illa.
  snor: () => ({ in: [['svep', 0.34, 0, { fart: 1.7, langd: 0.3 }], ['papper', 0.2, 0.03, { fart: 1.5, langd: 0.2 }]], annars: () => brus(0.12, 2600, 0.2), ton: () => (sinus(1319, 1976, 0.07, 0.12), sinus(1568, 2349, 0.08, 0.12, 0.09)) }),
  inihal: () => ({ in: [['lucka', 0.16, 0, { fart: 1.7, langd: 0.2 }]], ton: () => sinus(660, 330, 0.12, 0.13) }),
  tittar: () => ({ ton: () => (sinus(1568, 1760, 0.05, 0.08), sinus(1760, 2093, 0.06, 0.08, 0.08)) }),
  satter: () => ({ in: [['studs', 0.24, 0, { fart: 0.8 }]], annars: () => ljud.duns(0.2), ton: () => sinus(220, 165, 0.14, 0.16) }),
  retas: () => ({ in: [['skratt', 0.2, 0, { fart: 1.9, langd: 0.7 }]], ton: () => [0, 1, 2, 3].forEach((i) => sinus(1760 - i * 110, 2093 - i * 120, 0.07, 0.1, i * 0.1)) }),
  blad: () => ({ in: [['tass-lov', 0.6, 0, { fart: 1.2 }], ['plopp', 0.4]], annars: () => brus(0.25, 1800, 0.3), ton: () => sinus(392, 1175, 0.22, 0.16) }),
  undertyget: () => ({ in: [['svep', 0.3, 0, { fart: 1.3, langd: 0.3 }]], ton: () => sinus(988, 494, 0.14, 0.1) }),
  undermattan: () => ({ in: [['svep', 0.3, 0, { fart: 0.8, langd: 0.4 }], ['papper', 0.1, 0, { fart: 0.6, langd: 0.3 }]], annars: () => brus(0.25, 700, 0.2) }),
  // Stopp vid vecket: en boing, högre upp andra gången.
  stopp: (h) => ({ in: [['studs', 0.44, 0, { fart: 1.15 }]], annars: () => ljud.duns(0.25), ton: () => (sinus((h.nr ?? 1) > 1 ? 392 : 330, 196, 0.24, 0.18), knack((h.nr ?? 1) > 1 ? 988 : 784, 0.05)) }),
  fangad: () => ({ in: [['glitter', 0.14, 0.1]], ton: () => (sinus(1760, 1175, 0.16, 0.12), ackord([523, 659, 784, 1047], 0.18)) }),
  // Kupan lyfts med ett klirr, och kommer ner med en duns.
  kupan: (h) => (h.nr ? { in: [['ding', 0.2, 0, { nr: 0 }]], ton: () => ackord([784, 1047], 0, 0.1, 0.11) } : { in: [['tra-duns', 0.34, 0, { fart: 1.2 }]], annars: () => ljud.duns(0.25), ton: () => knack(523, 0, 0.1) }),
  ostbyte: () => ({ in: [['papper', 0.22, 0, { fart: 1.3, langd: 0.25 }], ['plopp', 0.24, 0.1, { fart: 1.4 }]], ton: () => (ackord([659, 988], 0, 0.08), sinus(1319, 1976, 0.09, 0.1, 0.24)) }),
  // ---------- Papegojan ----------
  // Skallet far ner i luren och genom rören.
  luren: () => ({ in: [['svep', 0.2, 0, { fart: 1.9, langd: 0.25 }]], ton: () => (knack(392, 0.02, 0.12), knack(587, 0.12, 0.12)) }),
  // Den låter precis som den lilla, bara lite gällare och med ett krax på slutet.
  papegoja: () => ({ in: [['skall-liten', 0.85, 0, { fart: 1.26 }], ['svep', 0.16, 0.04, { fart: 1.9, langd: 0.25 }]], ton: () => (tonen(1180, 760, 0.11, { typ: 'sawtooth', styrka: 0.03, om: 0.16 }), knack(587, 0.04, 0.1), knack(392, 0.14, 0.1)) }),
  duk: () => ({ in: [['svep', 0.4, 0, { fart: 0.8 }], ['papper', 0.12, 0.05, { fart: 0.7, langd: 0.4 }]], annars: () => brus(0.3, 900, 0.25), ton: () => sinus(520, 260, 0.4, 0.12) }),
  dukav: () => ({ in: [['svep', 0.44, 0, { fart: 1.35 }]], annars: () => brus(0.2, 1500, 0.25), ton: () => sinus(260, 620, 0.26, 0.12) }),
  blundar: () => ({ ton: () => [0, 0.3].forEach((om, i) => (sinus(196 - i * 22, 233 - i * 22, 0.2, 0.09, om), sinus(233 - i * 22, 165, 0.26, 0.08, om + 0.2))) }),
  skjuts: (h) => ({ in: [['svep', 0.4, 0, { fart: 0.75 }], ['ding', 0.24, 0, { nr: 0 }]], annars: () => brus(0.4, 1100, 0.25), ton: () => ackord([[523, 784], [440, 659], [523, 659, 784]][h.nr ?? 0], 0.04, 0.09, 0.12) }),
  stangs: () => ({ in: [['svep', 0.36, 0, { fart: 0.95 }], ['lucka', 0.36, 0.26]], annars: () => brus(0.3, 900, 0.3), ton: () => (sinus(440, 330, 0.16, 0.12), sinus(330, 247, 0.22, 0.12, 0.16)) }),
  glasdorr: () => ({ in: [['ding', 0.32, 0, { nr: 0 }], ['svep', 0.46, 0.08, { fart: 0.5 }]], annars: () => brus(0.7, 1100, 0.3), ton: () => ackord([523, 659, 784, 1047], 0.08) }),

  // ---------- Hålslagaren ----------
  halvslag: () => ({ in: [['studs', 0.24, 0, { fart: 1.3 }]], ton: () => (tonen(190, 150, 0.12, { styrka: 0.16 }), tonen(150, 210, 0.16, { styrka: 0.1, om: 0.12 })) }),
  // Båda på en gång: stansen smäller genom papperet.
  hal: (h) => ({ in: [['haft', 0.95, 0, { fart: 0.62 }], ['sten-duns', 0.55], ['papper', 0.3, 0.06, { langd: 0.3 }]], annars: () => (brus(0.05, 2600, 0.8), brus(0.16, 700, 0.8, 0.02)), ton: () => (ljud.duns(0.5, 'tra-duns'), ackord([skala(h.nr ?? 0, 392), skala((h.nr ?? 0) + 2, 392)], 0.1, 0.07, 0.17)) }),
  // Hamstern: fröet i snöret, hjulet som tar fart, kinden som fylls och snodden som går av.
  froet: () => ({ in: [['svep', 0.18, 0, { fart: 1.4 }]], ton: () => sinus(392, 587, 0.14, 0.1) }),
  hamster: () => ({ in: [['kugg', 0.3, 0, { langd: 0.6, fart: 1.2 }]], ton: () => (tonen(880, 1175, 0.07, { styrka: 0.12 }), tonen(988, 1319, 0.08, { styrka: 0.12, om: 0.1 })) }),
  nafsar: () => ({ in: [['klick', 0.4], ['klick', 0.3, 0.16], ['klick', 0.3, 0.32]], ton: () => (tonen(1175, 880, 0.12, { styrka: 0.14 }), tonen(1319, 988, 0.1, { styrka: 0.1, om: 0.16 })) }),
  runt: () => ({ in: [['svep', 0.35, 0, { fart: 0.8 }], ['studs', 0.3, 0.7]], ton: () => (tonen(880, 1480, 0.3, { styrka: 0.16 }), sinus(784, 330, 0.8, 0.12, 0.3)) }),
  spand: () => ({ in: [['klick', 0.6, 0, { fart: 0.8 }]], ton: () => ackord([659, 988], 0) }),
  snodden: () => ({ in: [['studs', 0.8, 0, { fart: 0.7 }], ['svep', 0.4, 0.04]], ton: () => (sinus(140, 820, 0.4, 0.24), tonen(988, 1480, 0.16, { styrka: 0.12, om: 0.1 })) }),
  rullar: () => ({ in: [['tra-duns', 0.24]], annars: () => ljud.duns(0.2) }),
  framme: () => ({ in: [['klick', 0.4], ['tra-duns', 0.26]], annars: () => ljud.klick() }),
  kast: () => ({ in: [['svep', 0.4, 0, { fart: 1.15 }]], annars: () => brus(0.22, 1800, 0.3), ton: () => (sinus(300, 940, 0.3, 0.2), sinus(940, 620, 0.3, 0.1, 0.3)) }),
  lutar: () => ({ in: [['tra-knak', 0.7], ['gnissel', 0.2, 0.2, { fart: 0.6, langd: 1 }]], annars: () => [0, 0.12, 0.4].forEach((om) => brus(0.05, 1900, 0.3, om)), ton: () => sinus(330, 140, 0.9, 0.12) }),
  tavla: () => ({ in: [['tra-duns', 0.8], ['papper', 0.6, 0.03], ['svep', 0.4, 0, { fart: 0.5 }]], annars: () => brus(0.35, 800, 0.8), ton: () => (ljud.duns(0.75, 'bok'), ackord([392, 523, 659], 0.22)) }),

  // ---------- Lamporna ----------
  // De två sista har var sin ton, och den första klättrar ett steg för varje rop.
  lampa: (h) => ({ ton: () => ljud.lampa([1, 1.189, 1.334, 0.794, 0.891, 1, 1.189][h.nr ?? 0] ?? 1) }),
  somnar: () => ({ in: [['klick', 0.2, 0, { fart: 0.8 }]], ton: () => sinus(392, 247, 0.45, 0.12) }),
  lampvaken: () => ({ in: [['gnissel', 0.12, 0, { fart: 1.3, langd: 0.5 }], ['glitter', 0.14, 0.1]], ton: () => ackord([392, 494, 587], 0.1) }),
  lampkar: () => ({ in: [['gnissel', 0.12, 0, { fart: 1.4, langd: 0.5 }], ['glitter', 0.18, 0.1]], ton: () => ackord([440, 554, 659, 880], 0.1) }),
  // ---------- Bubblorna ----------
  // Rörposten: luckan, suget upp till ratten, den stora som korkar igen röret, sprattlen och ventilen som pyser.
  luckan: () => ({ in: [['klick', 0.5, 0, { fart: 0.8 }], ['svep', 0.2, 0.05]], ton: () => sinus(262, 392, 0.2, 0.1) }),
  sugs: () => ({ in: [['svep', 0.5, 0, { fart: 0.9 }], ['plopp', 0.4]], ton: () => sinus(260, 1040, 0.8, 0.18) }),
  korkar: () => ({ in: [['plopp', 0.8, 0, { fart: 0.55 }], ['studs', 0.3, 0.05]], annars: () => brus(0.12, 1200, 0.3), ton: () => sinus(440, 196, 0.24, 0.2) }),
  sprattlar: () => ({ in: [['klafs', 0.25, 0, { fart: 1.3 }]], ton: () => sinus(247, 196, 0.12, 0.1) }),
  enbit: (h) => ({ in: [['plopp', 0.6, 0, { fart: 0.7 + (h.nr ?? 1) * 0.15 }], ['gnissel', 0.18, 0, { langd: 0.25 }]], ton: () => ackord([[392, 523], [523, 659]][(h.nr ?? 1) - 1], 0, 0.07) }),
  ploppupp: () => ({ in: [['plopp', 1, 0, { fart: 0.6 }], ['svep', 0.5, 0.05]], annars: () => brus(0.12, 2200, 0.4), ton: () => (sinus(180, 900, 0.2, 0.26), ackord([523, 659, 784, 1047], 0.16, 0.07)) }),
  ventilen: () => ({ in: [['svep', 0.5, 0, { fart: 1.6 }]], annars: () => brus(0.7, 4200, 0.25), ton: () => sinus(1175, 392, 0.7, 0.13) }),
  luckoppen: (_, liten) => ({ in: [['plopp', 0.5, 0, { fart: liten ? 1.2 : 0.9 }], ['gnissel', 0.14, 0, { langd: 0.2 }]], ton: () => ackord(liten ? [523, 784] : [440, 659], 0, 0.07) }),
  luckduns: () => ({ in: [['tra-duns', 0.6, 0, { fart: 0.8 }], ['studs', 0.4, 0.06]], annars: () => brus(0.12, 500, 0.4), ton: () => sinus(262, 131, 0.3, 0.16) }),
  luckforbi: () => ({ in: [['svep', 0.4, 0, { fart: 1.5 }]], ton: () => ackord([659, 988], 0, 0.06) }),
  kapselsnurr: () => ({ in: [['svep', 0.25, 0, { fart: 1.5 }]], ton: () => sinus(659, 988, 0.16, 0.1) }),
  plopp: () => ({ in: [['plopp', 0.8, 0, { fart: 0.9 }], ['plums-liten', 0.3, 0.03]], annars: () => brus(0.12, 2600, 0.3), ton: () => (sinus(880, 1500, 0.07, 0.18), ackord([659, 880], 0.08, 0.07)) }),

  // ---------- Skrivaren ----------
  // I karamellhavet och i trädkronorna: mjukt och mycket på en gång.
  // Kopiatorn: ljuset sveper och ut kommer den i en ny storlek. Bommen, och kassaskåpet på sin räls.
  vaxer: () => ({ in: [['glitter', 0.5]], ton: () => (sinus(262, 1047, 0.5, 0.13), ackord([523, 784, 1047], 0.35)) }),
  krymper: () => ({ in: [['glitter', 0.5, 0, { fart: 1.4 }]], ton: () => (sinus(1047, 330, 0.5, 0.13), ackord([1047, 1319], 0.35)) }),
  bomupp: () => ({ in: [['kugg', 0.4, 0, { langd: 0.5 }], ['klick', 0.4, 0.3]], ton: () => ackord([392, 523]) }),
  bomner: () => ({ in: [['tra-duns', 0.45]], ton: () => knack(262) }),
  // Finalen: plattorna, bläcket med stämplarna, och jalusin i slutet av godsbandet.
  svep: () => ({ in: [['skrivare', 0.4, 0, { langd: 0.8 }]], annars: () => brus(0.6, 3000, 0.2), ton: () => ackord([392, 587], 0.1) }),
  uppryggen: () => ({ in: [['svep', 0.3], ['studs', 0.3, 0.3]], ton: () => ackord([523, 659, 784], 0, 0.07) }),
  dunk: (h) => ({ in: [['tra-duns', 0.5, 0, { fart: 0.62 + 0.09 * (h.nr ?? 0) }], ['klafs', 0.3, 0.02]], annars: () => brus(0.15, 300, 0.4) }),
  hakskall: () => ({ in: [['klick', 0.5]], ton: () => knack(784) }),
  hakdrag: () => ({ in: [['kugg', 0.4, 0, { langd: 0.3 }]], ton: () => knack(523) }),
  stampelfast: (h) => ({ in: [['las', 0.6], ['svep', 0.4, 0.05, { fart: 0.8 }]], ton: () => ackord([[392, 523, 659], [440, 587, 740], [523, 659, 784, 1047]][h.nr ?? 0], 0.08) }),
  // Haken slinter ur, en penna landar på bandet och någon snubblar på den.
  hakslinter: () => ({ in: [['kugg', 0.5, 0, { langd: 0.3, fart: 0.8 }], ['lucka', 0.35, 0.08]], ton: nekad }),
  // Vågen i bläcket: hon tappar taget eller han sköljs bakåt, eller så är de över den.
  vagtraff: () => ({ in: [['plums-liten', 0.7, 0, { fart: 0.8 }], ['klafs', 0.4, 0.05]], ton: nekad }),
  overvagen: () => ({ in: [['klafs', 0.2]], ton: () => knack(659) }),
  penna: () => ({ in: [['klick', 0.4, 0, { fart: 0.7 }], ['tra-duns', 0.2, 0, { fart: 1.5 }]] }),
  snubblar: () => ({ in: [['studs', 0.5], ['tra-duns', 0.3, 0, { fart: 1.4 }]], ton: nekad }),
  blackplums: () => ({ in: [['plums-liten', 0.7, 0, { fart: 0.85 }], ['bubblor', 0.3, 0.25]] }),
  jalusiupp: () => ({ in: [['kugg', 0.5, 0, { langd: 0.5 }], ['svep', 0.3]], ton: () => sinus(330, 660, 0.25, 0.1) }),
  jalusiner: () => ({ in: [['lucka', 0.5, 0.05, { fart: 0.8 }], ['tra-duns', 0.4, 0.2]] }),
  jalusiduns: () => ({ in: [['lucka', 0.6], ['studs', 0.5]], ton: nekad }),
  sparren: () => ({ in: [['las', 0.6], ['kugg', 0.4, 0.05]], ton: () => ackord([392, 523, 659, 784, 1047], 0.09) }),
  kassarullar: () => ({ in: [['gnissel', 0.45, 0, { fart: 0.6, langd: 1.6 }], ['kugg', 0.3, 0.2, { fart: 0.6 }]] }),
  kassatrog: () => ({ in: [['sten-duns', 0.4, 0, { fart: 0.8 }], ['gnissel', 0.18, 0.05, { fart: 0.7, langd: 0.3 }]], ton: nekad }),
  kassaframme: () => ({ in: [['sten-duns', 0.7, 0, { fart: 0.7 }], ['las', 0.5, 0.1]], ton: () => ackord([392, 523, 659, 784], 0.1) }),
  // Kaffet: en klunk som sätter fart, ventilen som pyser, sockret som smälter och korken som till slut far till väders.
  kaffe: () => ({ in: [['klunk', 0.6], ['klunk', 0.5, 0.18, { fart: 1.2 }]], ton: () => ackord([523, 659, 784, 1047], 0.3, 0.05) }),
  kraftslut: (h) => ({ in: [], ton: () => (h.nr ? knack([0, 659, 784][h.nr], 0, 0.12) : (knack(523, 0, 0.12), knack(392, 0.12, 0.12))) }),
  kranstangd: () => ({ in: [['gnissel', 0.3, 0, { fart: 1.3, langd: 0.5 }], ['klick', 0.4, 0.2]], ton: () => knack(392) }),
  kranopen: () => ({ in: [['gnissel', 0.22, 0, { fart: 0.9, langd: 0.4 }], ['plopp', 0.3, 0.15, { fart: 0.7 }]] }),
  ventil: () => ({ in: [['anga', 0.6]], ton: () => sinus(1100, 1500, 0.7, 0.07) }),
  kaffeplums: () => ({ in: [['plums-liten', 0.7], ['bubblor', 0.3, 0.25]] }),
  sockerbit: () => ({ in: [['plopp', 0.4, 0, { fart: 0.8 }], ['bubblor', 0.2, 0.1]] }),
  nybit: () => ({ in: [['plopp', 0.35, 0, { fart: 1.2 }]] }),
  kexet: () => ({ in: [['tra-duns', 0.3, 0, { fart: 1.4 }]], ton: () => ackord([659, 784]) }),
  korkrycker: (h) => ({ in: [['tra-knak', 0.45, 0, { langd: 0.5 }]], ton: () => knack(skala(h.nr ?? 0), 0.05) }),
  korkflyger: () => ({ in: [['plopp', 0.8, 0, { fart: 0.6 }], ['svep', 0.4, 0.05], ['klafs', 0.4, 0.2]], ton: () => ackord([523, 659, 784, 1047], 0.25) }),
  bollhav: (h) => ({
    in: h.z < -219 ? [['tass-lov', 0.7], ['tass-lov', 0.6, 0.1], ['svep', 0.3]] : [0, 0.05, 0.12, 0.21].map((om, i): Rad => ['plopp', 0.42, om, { fart: [0.7, 1, 0.85, 1.2][i] }]),
    annars: () => brus(0.3, 1500, 0.35), ton: () => (sinus(420, 130, 0.26, 0.2), sinus(150, 520, 0.32, 0.2, 0.3)),
  }),
  matar: () => ({ ton: () => ackord([659, 784], 0, 0.06, 0.1) }),
  halls: () => ({ in: [['papper', 0.4, 0, { fart: 0.9 }]], annars: () => brus(0.2, 3000, 0.2), ton: () => knack(440) }),
  gem: () => ({ in: [['haft', 0.8, 0, { fart: 0.8 }], ['papper', 0.3, 0.05]], annars: () => ljud.klick(), ton: () => ackord([523, 659, 784], 0.08) }),
  // ---------- Fläkten ----------
  tar: () => ({ in: [['klafs', 0.2]], ton: () => tonen(196, 294, 0.18, { styrka: 0.15 }) }),
  blasibort: (_, liten) => ({ in: [['svep', 0.5, 0, { fart: 0.8 }]], annars: () => brus(0.4, 1500, 0.35), ton: () => sinus(liten ? 900 : 560, liten ? 520 : 320, 0.34, 0.12) }),
  by: () => ({ in: [['svep', 0.5, 0, { fart: 0.55 }]], annars: () => brus(0.9, 900, 0.3), ton: () => sinus(262, 175, 0.8, 0.07) }),
  flaktav: () => ({ in: [['klick', 0.7]], annars: () => ljud.klick(), ton: () => (tonen(294, 74, 1.7, { styrka: 0.1 }), ackord([523, 659, 784], 0.7)) }),
  // ---------- Pappersflygplanet: pappret prasslar, varje veck är några toner högre än det förra, och fläkten nyser ----------
  arket: () => ({ in: [['papper', 0.6, 0, { fart: 0.7 }], ['svep', 0.34, 0.1, { fart: 0.5 }], ['papper', 0.4, 0.95, { fart: 0.8 }]], annars: () => brus(0.9, 1500, 0.25), ton: () => sinus(784, 392, 1.5, 0.08) }),
  dunsar: () => ({ in: [['tra-duns', 0.4, 0, { fart: 0.8 }], ['papper', 0.34, 0.03]], annars: () => ljud.duns(0.3), ton: () => knack(262, 0, 0.16) }),
  tassen: () => ({ in: [['papper', 0.3, 0, { fart: 1.3, langd: 0.25 }]], annars: () => brus(0.08, 3000, 0.16), ton: () => knack(523, 0, 0.14) }),
  nu: () => ({ in: [['glitter', 0.14]], ton: () => ackord([523, 784], 0, 0.05) }),
  fladdrar: () => ({ in: [['papper', 0.4, 0, { fart: 1.1 }]], annars: () => brus(0.2, 2400, 0.2), ton: () => sinus(392, 294, 0.24, 0.1) }),
  reserupp: () => ({ in: [['papper', 0.5, 0, { fart: 0.95 }], ['studs', 0.3, 0.02, { fart: 1.3 }]], annars: () => brus(0.2, 2000, 0.25), ton: () => sinus(210, 520, 0.24, 0.16) }),
  vecket: (h) => ({ in: [['haft', 0.5, 0, { fart: 0.8 }], ['papper', 0.55, 0.02, { fart: 0.9 }]], annars: () => brus(0.12, 2600, 0.4), ton: () => ackord((h.nr ? [3, 5, 6] : [0, 2, 3]).map((n) => skala(n, 392)), 0.04) }),
  planet: () => ({ in: [['papper', 0.7, 0, { fart: 0.8 }], ['svep', 0.4, 0.05, { fart: 0.8 }], ['glitter', 0.26, 0.2]], annars: () => brus(0.4, 1800, 0.35), ton: () => ackord([392, 523, 659, 784, 1047], 0.05, 0.09) }),
  prassel: (_, liten) => ({ in: [['papper', 0.4, 0, { fart: liten ? 1.2 : 0.9 }]], annars: () => brus(0.12, 2600, 0.2), ton: () => knack(liten ? 659 : 440, 0, 0.14) }),
  flaktvaken: () => ({ in: [['klick', 0.6], ['gnissel', 0.16, 0.1, { fart: 0.8, langd: 0.7 }]], annars: () => ljud.klick(), ton: () => (tonen(74, 262, 2, { styrka: 0.09 }), ackord([392, 494], 0.15)) }),
  nyser: () => ({ in: [['svep', 0.95, 0, { fart: 0.6 }], ['svep', 0.6, 0.06, { fart: 0.9 }], ['papper', 0.4, 0.02]], annars: () => brus(0.7, 900, 0.7), ton: () => (sinus(196, 784, 0.4, 0.22), sinus(784, 523, 0.5, 0.1, 0.4), ackord([523, 659, 784, 1047], 0.3, 0.12, 0.1)) }),
  // Mjukt: pappret knycklas och planet studsar tillbaka.
  krock: () => ({ in: [['papper', 0.6, 0, { fart: 0.85 }], ['studs', 0.36, 0, { fart: 0.8 }]], annars: () => brus(0.25, 1600, 0.35), ton: () => (sinus(330, 175, 0.22, 0.18), sinus(175, 294, 0.24, 0.12, 0.22)) }),
  hallemot: (h) => ({ in: [['svep', 0.6, 0, { fart: 1.05 }], ['glitter', 0.2, 0.05]], annars: () => brus(0.3, 1800, 0.35), ton: () => ackord((h.nr === 2 ? [3, 5, 7] : [0, 2, 5]).map((n) => skala(n, 392)), 0.02, 0.06) }),
  bortblast: () => ({ in: [['svep', 0.7, 0, { fart: 0.7 }], ['papper', 0.4, 0.05]], annars: () => brus(0.5, 1300, 0.4), ton: () => sinus(700, 262, 0.6, 0.16) }),
  dyker: () => ({ in: [['svep', 0.5, 0.1, { fart: 0.7 }]], annars: () => brus(0.8, 1400, 0.25, 0.2), ton: () => sinus(1047, 196, 1.45, 0.13) }),
  nosdyk: () => ({ in: [['papper', 0.95, 0, { fart: 0.8 }], ['tass-lov', 0.7, 0.03], ['papper', 0.6, 0.14, { fart: 1.1 }], ['tra-duns', 0.36]], annars: () => brus(0.5, 1200, 0.6), ton: () => (ljud.duns(0.4), sinus(150, 60, 0.3, 0.24)) }),
  plopploss: () => ({ in: [['plopp', 0.8, 0, { fart: 0.8 }], ['plopp', 0.6, 0.12, { fart: 1.1 }], ['papper', 0.36, 0.05]], annars: () => brus(0.12, 2600, 0.3), ton: () => ackord([392, 523, 659], 0.04, 0.08) }),

  // ---------- Tangentbordet: varje tangent är en ton högre än den förra, och den stora hundens ligger en oktav under ----------
  tangent: (h, liten) => ({ in: [['tangenter', 0.5, 0, { fart: liten ? 1.15 : 0.85, langd: 0.22 }], ['klick', 0.22]], annars: () => ljud.duns(0.15), ton: () => knack(skala((h.nr ?? 1) - 1, liten ? 523 : 262), 0, 0.2) }),
  tangentupp: (h) => ({ in: [['klick', 0.12, 0, { fart: 1.5 }]], ton: () => sinus(h.nr ? 330 : 494, h.nr ? 494 : 740, 0.12, 0.05) }),
  tangentner: () => ({ in: [['papper', 0.26, 0.05, { fart: 0.9, langd: 0.4 }]], ton: () => sinus(330, 165, 0.35, 0.12) }),
  remsor: (_, liten) => ({ in: [['tass-lov', 0.6, 0, { fart: liten ? 1.15 : 0.85 }], ['papper', 0.5, 0.04, { langd: 0.6 }]], annars: () => brus(0.35, 1700, 0.3), ton: () => sinus(liten ? 392 : 262, liten ? 196 : 131, 0.25, 0.14) }),
  mellanslag: (_, liten) => ({ in: [['tangenter', 0.5, 0, { fart: 0.6, langd: 0.3 }], ['tra-duns', 0.24, 0, { fart: liten ? 1.2 : 0.95 }]], ton: () => knack(liten ? 392 : 196, 0, 0.2) }),
  enterupp: () => ({ in: [['papper', 0.4, 0, { fart: 0.8, langd: 0.5 }], ['klunk', 0.4, 0.2]], ton: () => ackord([262, 392, 523], 0, 0.07) }),
  enter: (_, liten) => ({ in: [['klunk', 0.4, 0, { fart: liten ? 1.25 : 0.95 }], ['gnissel', 0.08, 0.05, { fart: 1.5, langd: 0.2 }]], annars: () => ljud.duns(0.3), ton: () => sinus(liten ? 330 : 220, liten ? 294 : 196, 0.22, 0.16) }),
  enterklick: () => ({ in: [['klunk', 0.8, 0, { fart: 0.8 }], ['tangenter', 0.7, 0, { fart: 0.7, langd: 0.3 }], ['glitter', 0.3, 0.12]], annars: () => ljud.duns(0.6), ton: () => ackord([523, 659, 784, 1047, 1319], 0.04) }),
  skarmen: () => ({ in: [['gnissel', 0.3, 0, { fart: 0.6, langd: 0.9 }], ['svep', 0.36, 0.45, { fart: 0.6 }]], ton: () => sinus(392, 131, 1, 0.12) }),
  skarmbro: () => ({ in: [['sten-duns', 0.6], ['tra-brak', 0.24, 0, { fart: 0.8, langd: 0.5 }], ['papper', 0.4, 0.05]], annars: () => ljud.duns(0.9), ton: () => ackord([392, 523, 784], 0.1) }),
  // ---------- Kontorsstolsracet ----------
  racstart: () => ({ in: [['lucka', 0.5, 0, { fart: 0.8 }], ['persienn', 0.5, 0.05, { fart: 1.1 }]], annars: () => brus(0.6, 1100, 0.3), ton: () => [0, 0.32, 0.64].forEach((om) => tonen(om > 0.6 ? 1047 : 523, om > 0.6 ? 1047 : 523, om > 0.6 ? 0.3 : 0.12, { typ: 'square', styrka: 0.05, om })) }),
  racdorr: (h) => ({ in: [['klick', 0.4], ['persienn', 0.5, 0.02, { fart: 1.5, langd: 0.5 }], ['kugg', 0.25, 0, { langd: 0.3 }]], annars: () => brus(0.2, 2400, 0.25), ton: () => sinus(skala(h.nr ?? 0, 392), skala(h.nr ?? 0, 392) * 1.5, 0.16, 0.13) }),
  racigenom: (h) => ({ in: [['svep', 0.4, 0, { fart: 1.3 }], ['lucka', 0.4, 0.28]], ton: () => ackord([skala(h.nr ?? 0), skala((h.nr ?? 0) + 2)], 0, 0.07) }),
  racpa: () => ({ in: [['tra-duns', 0.45], ['tra-knak', 0.2, 0.03]], ton: () => sinus(262, 392, 0.16, 0.14) }),
  racav: () => ({ in: [['tra-duns', 0.24, 0, { fart: 1.3 }]], ton: () => sinus(392, 294, 0.12, 0.1) }),
  racbroms: () => ({ in: [['gnissel', 0.3, 0, { fart: 1.3, langd: 0.5 }], ['skaka', 0.2, 0, { langd: 0.4 }]], annars: () => brus(0.4, 3200, 0.2) }),
  racskrap: () => ({ in: [['studs', 0.3], ['tra-knak', 0.22, 0, { fart: 1.2 }]], annars: () => brus(0.12, 900, 0.25) }),
  rachopp: (h) => ({ in: [['svep', 0.5, 0, { fart: 0.8 }], ['tra-duns', 0.4]], ton: () => (sinus(330, 988, 0.5, 0.14), h.nr && ackord([523, 659, 784, 1047, 1319], 0.1, 0.06)) }),
  racland: () => ({ in: [['tra-duns', 0.8], ['studs', 0.5, 0.05], ['hjul', 0.3, 0.05, { langd: 0.5 }]], ton: () => sinus(130, 70, 0.22, 0.24) }),
  raclador: () => ({ in: [['tra-brak', 0.7], ['papper', 0.6, 0.05], ['papper', 0.4, 0.3], ['tra-duns', 0.4, 0.5], ['tra-duns', 0.3, 0.72]], annars: () => brus(0.6, 900, 0.5) }),
  racrymde: () => ({ in: [['hjul', 0.4, 0, { fart: 1.4, langd: 0.8 }], ['studs', 0.4, 0.15], ['skratt', 0.26, 0.4, { langd: 0.8 }]], ton: () => sinus(659, 247, 0.5, 0.13) }),
  rackrock: () => ({ in: [['tra-duns', 0.7], ['studs', 0.6, 0.02], ['skratt', 0.26, 0.4, { langd: 0.8 }]], annars: () => brus(0.2, 500, 0.5), ton: () => [0, 0.16, 0.32, 0.5].forEach((om, i) => sinus(784 - i * 90, 587 - i * 80, 0.15, 0.1, om)) }),
  ractillbaka: () => ({ in: [['hjul', 0.26, 0, { fart: 0.8, langd: 0.6 }]], ton: () => sinus(330, 440, 0.2, 0.07) }),
  racmal: () => ({ in: [['glitter', 0.34], ['ding', 0.4]], ton: () => ackord([523, 659, 784, 1047, 1319, 1568], 0, 0.08) }),
  // ---------- Papperskorgen, persiennen och pärmtraven ----------
  korgstuds: () => ({ in: [['skal-duns', 0.4, 0, { fart: 1.15 }]], annars: () => ljud.duns(0.3), ton: () => tonen(210, 260, 0.14, { styrka: 0.12 }) }),
  korgvalter: () => ({ in: [['gnissel', 0.16, 0, { fart: 0.8, langd: 0.6 }], ['svep', 0.3, 0.2, { fart: 0.8 }]], annars: () => brus(0.4, 900, 0.3) }),
  korgduns: () => ({ in: [['skal-duns', 0.9, 0, { fart: 0.85 }], ['papper', 0.55, 0.05], ['papper', 0.45, 0.28]], annars: () => brus(0.3, 1600, 0.4), ton: () => (ljud.duns(0.5, 'tra-duns'), ackord([523, 659], 0.15)) }),
  persienn: (h) => ({ in: [['persienn', 0.5, 0, { fart: h.nr ? 1.08 : 0.92 }]], annars: () => [0, 0.05, 0.1, 0.15, 0.2, 0.25].forEach((om) => brus(0.03, 2800, 0.25, om)), ton: () => (h.nr ? sinus(330, 494, 0.3, 0.12) : sinus(440, 294, 0.3, 0.1)) }),
  parmut: (h) => ({ in: [['svep', 0.3, 0, { fart: 0.6 }], ['bok', 0.55, 0.12, { fart: h.nr ? 0.8 : 0.9 }]], annars: () => ljud.duns(0.35), ton: () => (h.nr ? sinus(262, 392, 0.24, 0.13) : sinus(330, 247, 0.24, 0.1)) }),
  // ---------- Hyssen ----------
  // Ringklockan: ett litet pling var, i var sin ton, och när båda har tryckt klingar den ut.
  plinga: (_, liten) => ({ in: [['ding', 0.34, 0, { nr: 1, fart: liten ? 1.56 : 1.17, slump: 0.01, langd: 0.5 }]], annars: () => sinus(liten ? 1640 : 1230, liten ? 1636 : 1226, 0.3, 0.1), ton: () => knack(liten ? 1047 : 784, 0, 0.1) }),
  pling: () => ({ in: [['ding', 0.85, 0, { nr: 1, fart: 0.78, slump: 0.01 }]], annars: () => sinus(820, 818, 1.2, 0.2), ton: () => (sinus(1640, 1636, 0.9, 0.05), sinus(410, 409, 1.1, 0.08)) }),
  nix: () => ({ in: [['klick', 0.3]], ton: nekad }),
  // Ljuset sveper fram och tillbaka under glaset, och så kommer kopian ut.
  kopierar: () => ({ in: [['klick', 0.4], ['skrivare', 0.46, 0.12, { nr: 1 }], ['papper', 0.34, 1.7]], annars: () => brus(1.2, 900, 0.2, 0.1), ton: () => (tonen(180, 420, 0.8, { typ: 'sawtooth', styrka: 0.025, om: 0.1 }), tonen(420, 180, 0.7, { typ: 'sawtooth', styrka: 0.025, om: 0.9 }), ackord([784, 1047], 1.75)) }),
  dammduns: () => ({ in: [['lucka', 0.2, 0, { fart: 1.3, langd: 0.25 }]], ton: () => (tonen(988, 988, 0.06, { typ: 'square', styrka: 0.03 }), tonen(740, 740, 0.09, { typ: 'square', styrka: 0.03, om: 0.09 })) }),
  dammpa: () => ({ ton: () => [784, 988, 1175].forEach((q, i) => tonen(q, q, 0.07, { typ: 'square', styrka: 0.035, om: i * 0.07 })) }),

  // ---------- Glashissen: ett pling för varje plats, i en melodi som stiger. Trycket som tänder den är samma ton en oktav ner ----------
  tand: (h) => ({ in: [['glitter', 0.12]], ton: () => knack((VANING[h.nr ?? 0] ?? 523) / 2, 0.04, 0.15) }),
  platta: (_, liten) => ({ in: [['klick', 0.45], ['lucka', 0.14, 0, { fart: 0.8, langd: 0.3 }]], annars: () => ljud.klick(), ton: () => knack(liten ? 659 : 440) }),
  hiss: () => ({ in: [['svep', 0.36, 0.25, { fart: 0.5 }], ['lucka', 0.4, 0.85, { fart: 0.8 }]], annars: () => brus(0.8, 900, 0.25, 0.2), ton: () => sinus(110, 165, 1.6, 0.12, 0.9) }),
  vaning: (h) => { const n = h.nr ?? 0, hz = VANING[n] ?? 523, [namn, styrka, , o] = PLATSER[n] ?? PLATSER[0]; return { in: [['hissping', 0.2, 0, { fart: hz / 1047, langd: 1.6, slump: 0 }], [namn, styrka, 0.5, { ...o, dovt: 3400 }]], ton: () => (knack(hz, 0, 0.2), knack(hz * 1.5, 0.16, 0.09), sinus(hz / 2, hz / 2, 1.5, 0.07)) }; },
  hissframme: () => ({ in: [['hissping', 0.42, 0, { slump: 0, langd: 1.9 }], ['svep', 0.36, 0.3, { fart: 0.55 }]], annars: () => brus(0.6, 900, 0.25, 0.25), ton: () => ackord([523, 659, 784], 0.1, 0.12) }),

  // ---------- Dominon: varje pärm är en ton högre än den förra ----------
  domino: (h) => {
    const n = h.nr ?? 0;
    if (n < 0) return { in: [['tra-knak', 0.34, 0, { fart: 0.8 }], ['svep', 0.3, 0.05, { fart: 0.5 }]], annars: () => ljud.duns(0.3), ton: () => sinus(196, 147, 0.4, 0.14) };
    if (n >= BRICKOR.length) return { in: [['tra-duns', 0.8, 0, { fart: 0.85 }], ['tra-knak', 0.3, 0.05]], annars: () => brus(0.2, 700, 0.8), ton: () => (ljud.duns(0.6), ackord([523, 659, 784, 1047], 0.12, 0.1)) };
    return { in: [['bok', 0.66, 0, { fart: 1 - n * 0.03, slump: 0.02 }], ['sten-duns', 0.1 + n * 0.03]], annars: () => brus(0.14, 700, 0.5), ton: () => (sinus(120, 48, 0.2, 0.2 + n * 0.015), knack(skala(n, 262), 0.01, 0.17)) };
  },

  // ---------- Den sista dörren ----------
  ensamyl: (_, liten) => ({ in: [[liten ? 'yl-liten' : 'yl-stor', 0.14, 1.1, { dovt: 900 }]], ton: () => ljud.yl(liten ? 620 : 410) }),
  // Tillsammans når ylet hela vägen. Efter ett andetag kommer visslingen genom dörren, ett litet skratt, och lamporna tänds en efter en fram till den.
  yl: () => ({
    in: [['yl-liten', 0.14, 0.95, { dovt: 900 }], ['yl-stor', 0.14, 1.1, { dovt: 700 }], ['skratt', 0.2, 2.15, { nr: 0, dovt: 620, langd: 1.1 }], ...TANDS.map((om): Rad => ['klick', 0.3, om]), ['glitter', 0.24, 3.1]],
    ton: () => (ljud.yl(620), ljud.yl(410, 0.12), ljud.vissling(1.15, 1.7), TANDS.forEach((om, i) => knack(skala(i, 392), om, 0.15)), [523, 659, 784, 1047].forEach((q, i) => tonen(q, q, 1.6, { styrka: 0.08, om: 3.1 + i * 0.07 }))),
  }),
  // ---------- Städroboten: den pratar i korta pip som stiger när den är glad och faller när den är förbryllad ----------
  robotvaken: () => ({ in: [['klick', 0.5], ['svep', 0.2, 0.1, { fart: 0.6 }]], annars: () => ljud.klick(), ton: () => pipet([523, 659, 784, 1047], 0.09) }),
  jorden: (_, liten) => ({ in: [['tass-lov', 0.7, 0, { fart: liten ? 1.2 : 0.95 }], ['tass-lov', 0.6, 0.16], ['klafs', 0.2, 0.3, { fart: 1.2 }]], annars: () => [0, 0.15, 0.3].forEach((om) => brus(0.09, 1300, 0.3, om)) }),
  smutsig: (_, liten) => ({ in: [['klafs', 0.4, 0, { fart: liten ? 1.3 : 1 }]], annars: () => brus(0.12, 700, 0.3), ton: () => sinus(liten ? 392 : 262, liten ? 523 : 349, 0.2, 0.16) }),
  // Genom glaset hör den ingenting.
  glaset: () => ({ in: [['klick', 0.3, 0, { fart: 0.7 }]], ton: nekad }),
  lyssnar: () => ({ in: [['klick', 0.3]], ton: () => (tonen(784, 1175, 0.16, { typ: 'square', styrka: 0.04 }), tonen(1175, 1175, 0.12, { typ: 'square', styrka: 0.03, om: 0.2 })) }),
  // Jorden är slut, eller så är hunden nytvättad och burrig.
  ren: (h) => (h.nr ? { in: [['plopp', 0.6, 0, { fart: 0.9 }], ['glitter', 0.3, 0.06]], annars: () => brus(0.12, 2600, 0.3), ton: () => ackord([659, 784, 988, 1319], 0.05, 0.07) } : { ton: () => sinus(523, 392, 0.24, 0.08) }),
  slurp: (h) => ({ in: [['plopp', 0.24, 0, { fart: 0.75 + (h.nr ?? 0) * 0.07 }]], ton: () => sinus(330 + (h.nr ?? 0) * 40, 700 + (h.nr ?? 0) * 60, 0.09, 0.07) }),
  stoppad: () => ({ in: [['lucka', 0.4, 0, { fart: 0.9, langd: 0.3 }]], annars: () => ljud.duns(0.3), ton: () => pipet([392, 330], 0.11) }),
  tungt: () => ({ in: [['sten-duns', 0.5], ['tra-knak', 0.3, 0.05, { fart: 0.7 }], ['gnissel', 0.18, 0.2, { fart: 0.5, langd: 1.6 }]], annars: () => ljud.duns(0.5), ton: () => sinus(98, 147, 0.7, 0.2) }),
  tvattar: () => ({ in: [['bubblor', 0.5, 0, { fart: 1.1 }], ['bubblor', 0.4, 0.4, { fart: 1.4 }], ['svep', 0.3, 0, { fart: 0.9 }]], annars: () => brus(0.9, 1800, 0.25), ton: () => [0, 1, 2, 3, 4, 5].forEach((i) => sinus(523 + (i % 2) * 262, 659 + (i % 2) * 262, 0.12, 0.09, i * 0.17)) }),
  // Vågen: en ton till för varje lampa.
  vikten: (h) => ({ in: [['klick', 0.36]], annars: () => ljud.klick(), ton: () => (h.nr ? knack(skala(h.nr - 1, 392), 0, 0.17) : sinus(392, 294, 0.16, 0.08)) }),
  jalusin: () => ({ in: [['lucka', 0.5, 0, { fart: 0.8 }], ['persienn', 0.4, 0.1, { fart: 0.8 }], ['glitter', 0.2, 0.3]], annars: () => brus(0.8, 1100, 0.3), ton: () => ackord([523, 659, 784, 1047], 0.1) }),
  trampan: (h) => ({ in: [['klick', 0.5, 0, { fart: h.nr ? 1 : 0.8 }], ['gnissel', h.nr ? 0.12 : 0.06, 0.03, { fart: 1.2, langd: 0.4 }]], annars: () => ljud.klick(), ton: () => (h.nr ? sinus(294, 587, 0.26, 0.13) : sinus(587, 294, 0.22, 0.09)) }),
  // Grinden landar mitt på ryggen.
  bonk: () => ({ in: [['skal-duns', 0.8, 0, { fart: 1.1 }], ['studs', 0.3, 0.08, { fart: 0.8 }]], annars: () => ljud.duns(0.5), ton: () => (sinus(196, 131, 0.3, 0.2), pipet([330, 262], 0.12, 0.12)) }),
  stjarnfall: (h) => ({ ton: () => sinus(skala(h.nr ?? 0, 784), skala(h.nr ?? 0, 523), 0.3, 0.1) }),
  // Den byter hund: tonerna klättrar för varje stjärna.
  byter: (h) => ({ in: [['gnissel', 0.2, 0, { fart: 1.5, langd: 0.3 }], ['svep', 0.3, 0, { fart: 1.3 }]], annars: () => brus(0.2, 1800, 0.25), ton: () => ackord([skala((h.nr ?? 1) - 1, 523), skala(h.nr ?? 1, 523)], 0, 0.08, 0.17) }),
  bliryr: () => ({ in: [['glitter', 0.34], ['gnissel', 0.2, 0, { fart: 0.8, langd: 0.9 }]], ton: () => [0, 1, 2, 3, 4, 5, 6].forEach((i) => sinus(1047 - i * 90, 880 - i * 90, 0.2, 0.12, i * 0.14)) }),
  pahopp: (_, liten) => ({ in: [['studs', 0.4, 0, { fart: liten ? 1.3 : 0.95 }]], annars: () => ljud.duns(0.2), ton: () => knack(liten ? 659 : 440) }),
  skakar: () => ({ in: [['gnissel', 0.24, 0, { fart: 1.3, langd: 0.6 }], ['studs', 0.36, 0.2]], annars: () => brus(0.3, 900, 0.3), ton: () => pipet([784, 587, 784, 587], 0.07) }),
  brummar: () => ({ in: [['svep', 0.5, 0, { fart: 0.6 }], ['glitter', 0.2, 0.2]], annars: () => brus(0.5, 700, 0.3), ton: () => (tonen(98, 262, 1.1, { typ: 'sawtooth', styrka: 0.035 }), pipet([523, 659, 784], 0.09, 0.1)) }),
  smack: () => ({ in: [['tra-duns', 0.95, 0, { fart: 0.9 }], ['tra-duns', 0.6, 0.06, { fart: 1.1 }], ['svep', 0.5, 0.03, { fart: 0.8 }]], annars: () => brus(0.25, 700, 0.8), ton: () => (ljud.duns(0.55, 'tra-duns'), ackord([392, 523, 659, 784], 0.08)) }),
  bromsar: () => ({ in: [['gnissel', 0.34, 0, { fart: 1.1, langd: 0.6 }], ['studs', 0.4, 0.4]], annars: () => brus(0.4, 2200, 0.3), ton: () => (sinus(880, 392, 0.45, 0.1), pipet([784, 1047], 0.1, 0.5)) }),

  vickar: () => ({ in: [['tra-knak', 0.34, 0, { fart: 1.2 }], ['bok', 0.2, 0.14, { fart: 1.2 }]], annars: () => brus(0.06, 1700, 0.3), ton: () => (sinus(294, 262, 0.14, 0.12), sinus(262, 294, 0.16, 0.1, 0.16)) }),
  parmar: () => ({ in: [['tra-knak', 0.42], ['svep', 0.4, 0.1, { fart: 0.7 }], ['papper', 0.36, 0.2]], annars: () => brus(0.5, 1000, 0.3, 0.05), ton: () => sinus(660, 220, 0.6, 0.12, 0.05) }),
  bocker: () => ({ in: [['papper', 0.5, 0.05], ['svep', 0.46, 0.12, { fart: 0.6 }], ['papper', 0.4, 0.4]], annars: () => brus(0.6, 1300, 0.3, 0.05), ton: () => sinus(780, 240, 0.7, 0.12, 0.1) }),
  // Trappan växer, och varje steg som landar är en ton högre.
  steget: (h) => ({ in: [['bok', 1, 0, { fart: 0.7 + (h.nr ?? 0) * 0.03 }], ['sten-duns', 0.34]], annars: () => brus(0.2, 600, 0.8), ton: () => (sinus(110, 44, 0.26, 0.5), knack(skala(h.nr ?? 0, 392), 0.02, 0.24)) }),
  vagninne: () => ({ in: [['tra-duns', 0.8], ['lucka', 0.3, 0.05]], annars: () => ljud.duns(0.5), ton: () => ackord([392, 494], 0.03, 0.08, 0.2) }),
  vagnrullar: () => ({ in: [['tra-knak', 0.22]], ton: () => sinus(294, 220, 0.24, 0.1) }),
  // ---------- Låset: ett urverk av mässing. Varje kolv har sin ton, C, E och G, och hela vägen genom låset klättrar tonerna uppåt ----------
  // Handtaget sitter fast. Det skramlar, men regeln håller.
  lastdorr: () => ({ in: [['las', 0.5, 0, { fart: 1.3, langd: 0.3 }], ['lucka', 0.3, 0.05, { fart: 1.3, langd: 0.3 }]], annars: () => ljud.klick(), ton: nekad }),
  nyckelhal: () => ({ in: [['svep', 0.4, 0, { fart: 1.3 }], ['klick', 0.4, 0.4], ['lucka', 0.3, 0.44, { fart: 1.3 }]], annars: () => brus(0.2, 1800, 0.3), ton: () => (sinus(392, 1047, 0.3, 0.16), ackord([523, 659, 784], 0.44, 0.07)) }),
  kolvupp: (h) => ({ in: [['lucka', 0.36, 0, { fart: 1.25, langd: 0.3 }], ['gnissel', 0.12, 0, { fart: 1.5, langd: 0.25 }]], annars: () => brus(0.06, 1700, 0.3), ton: () => (sinus(KOLVTON[h.nr ?? 0] / 2, KOLVTON[h.nr ?? 0], 0.16, 0.14), knack(KOLVTON[h.nr ?? 0], 0.14, 0.2)) }),
  // Fjädern vinner, och kolven slår i golvet.
  kolvner: (h) => ({ in: [['tra-duns', 0.4, 0, { fart: 1.3 }], ['lucka', 0.4, 0, { fart: 1.5, langd: 0.2 }]], annars: () => ljud.duns(0.35), ton: () => knack(KOLVTON[h.nr ?? 0] / 2, 0, 0.22) }),
  kolvlast: () => ({ in: [['las', 0.4, 0, { fart: 1.5, langd: 0.2 }]], annars: () => ljud.klick(), ton: () => (sinus(196, 175, 0.12, 0.16), sinus(196, 175, 0.12, 0.12, 0.13)) }),
  haken: (h) => ({ in: [['las', 0.6, 0, { fart: 1.2, langd: 0.35 }], ['ding', 0.24, 0.04, { nr: 0, fart: 1.2 }]], annars: () => ljud.klick(), ton: () => ackord([KOLVTON[h.nr ?? 0], KOLVTON[h.nr ?? 0] * 1.5], 0.04, 0.06) }),
  hakar: () => ({ in: [['klick', 0.5, 0, { fart: 0.8 }]], annars: () => ljud.klick(), ton: () => sinus(523, 392, 0.16, 0.12) }),
  forbi: (h) => ({ in: [['svep', 0.2, 0, { fart: 1.4 }]], ton: () => ackord([skala(h.nr ?? 0), skala((h.nr ?? 0) + 2)], 0, 0.07, 0.2) }),
  // Under en kolv: ett plask av toner åt fel håll, och sedan far han ut med ett plopp.
  klamd: () => ({ in: [['studs', 0.6, 0, { fart: 1.5 }], ['tra-duns', 0.36, 0, { fart: 1.4 }]], annars: () => ljud.duns(0.3), ton: () => (sinus(620, 180, 0.24, 0.24), [0.3, 0.46, 0.62].forEach((om, i) => sinus(330 + i * 40, 300 + i * 40, 0.1, 0.1, om))) }),
  klamut: () => ({ in: [['plopp', 0.8, 0, { fart: 0.8 }]], annars: () => brus(0.1, 2400, 0.3), ton: () => sinus(240, 720, 0.18, 0.22) }),
  fjadern: () => ({ in: [['studs', 0.4, 0, { fart: 0.8 }], ['svep', 0.2, 0, { fart: 1.2 }]], annars: () => brus(0.16, 1400, 0.3), ton: () => (tonen(330, 147, 0.34, { styrka: 0.1 }), tonen(147, 196, 0.2, { styrka: 0.07, om: 0.3 })) }),
  kugg: (h) => ({ in: [['klick', 0.4, 0, { fart: 0.9 }], ['tra-duns', 0.22, 0, { fart: 1.5 }]], annars: () => ljud.klick(), ton: () => ackord([skala(3 + (h.nr ?? 0)), skala(5 + (h.nr ?? 0))], 0, 0.07, 0.2) }),
  linan: (h) => ({ in: [['studs', 0.24, 0, { fart: 1.3 }], ['klick', 0.36]], annars: () => ljud.klick(), ton: () => knack(KOLVTON[h.nr ?? 0] * 2, 0, 0.2) }),
  klonk: () => ({ in: [['ding', 0.4, 0, { nr: 0, fart: 0.62 }], ['studs', 0.36, 0, { fart: 1.4 }]], annars: () => ljud.duns(0.3), ton: () => (knack(294, 0, 0.26), sinus(420, 330, 0.3, 0.08, 0.1)) }),
  // Var för sig spänner de bara regeln. Ihop går den ett hack.
  spanner: (_, liten) => ({ in: [['gnissel', 0.16, 0, { fart: liten ? 1.4 : 0.8, langd: 0.3 }]], ton: () => sinus(liten ? 523 : 262, liten ? 587 : 294, 0.24, 0.16) }),
  regeln: (h) => { const n = klam((h.nr ?? 1) - 1, 0, 2); return { in: [['las', 1, 0, { fart: 0.7 + n * 0.08 }], ['sten-duns', 0.8, 0.02], ['lucka', 0.7, 0.04, { fart: 0.7 }], ['glitter', 0.16 + n * 0.06, 0.2]], annars: () => brus(0.3, 500, 0.8), ton: () => (ljud.duns(0.6, 'tra-duns'), ackord([[262, 392, 523, 659], [294, 440, 587, 740], [392, 494, 587, 784, 988]][n], 0.05, 0.06, 0.2)) }; },
  regelsitter: () => ({ in: [['lucka', 0.3, 0, { fart: 0.9, langd: 0.3 }]], annars: () => ljud.klick(), ton: () => sinus(294, 220, 0.24, 0.12) }),
  rekyl: () => ({ in: [['studs', 0.6], ['svep', 0.4, 0, { fart: 1.2 }]], annars: () => brus(0.25, 1500, 0.3), ton: () => (sinus(880, 294, 0.4, 0.2), sinus(294, 440, 0.12, 0.14, 0.42)) }),
  tick: (h) => ({ in: [['klick', 0.24, 0, { fart: h.nr ? 0.9 : 1.15 }]], ton: () => knack(h.nr ? 523 : 784, 0, 0.1) }),
  // Regeln är ute: hela urverket skallrar och ringer.
  lasupp: () => ({ in: [['las', 1, 0, { fart: 0.55 }], ['ding', 0.4, 0.1, { nr: 0 }], ['ding', 0.36, 0.3, { nr: 0, fart: 1.2 }], ['ding', 0.36, 0.5, { nr: 0, fart: 1.5 }], ['glitter', 0.4, 0.2]], annars: () => brus(0.5, 900, 0.8), ton: () => ackord([523, 659, 784, 1047, 1319, 1568], 0.1, 0.09, 0.2) }),
  plopput: () => ({ in: [['plopp', 1, 0, { fart: 0.62 }], ['svep', 0.4, 0, { fart: 1.1 }]], annars: () => brus(0.12, 2200, 0.4), ton: () => (sinus(200, 900, 0.16, 0.26), sinus(900, 440, 0.4, 0.12, 0.18)) }),
  // Handtaget: mässing som ger efter lite till för varje gång.
  handtag: (_, liten) => ({ in: [['lucka', 0.4, 0, { fart: 0.75, langd: 0.4 }], ['gnissel', 0.12, 0.04, { fart: 0.8, langd: 0.4 }]], annars: () => brus(0.06, 1500, 0.4), ton: () => knack(liten ? 587 : 440, 0, 0.16) }),
  tag: (h) => { const n = klam((h.nr ?? 1) - 1, 0, 2); return { in: [['lucka', 0.75, 0, { fart: 0.62 }], ['tra-knak', 0.45, 0.02, { fart: 0.7 }], ['gnissel', 0.26, 0.06, { fart: 0.62 + n * 0.06, langd: 0.9 }]], annars: () => brus(0.3, 600, 0.8), ton: () => (ljud.duns(0.6, 'tra-duns'), ackord([[392, 494, 587], [440, 554, 659], [523, 659, 784, 1047]][n], 0.12, 0.08, 0.18)) }; },
  fjadrar: (_, liten) => ({ in: [['studs', 0.46, 0, { fart: liten ? 1.2 : 0.9 }]], ton: () => sinus(190, liten ? 640 : 480, 0.26, 0.2) }),
  // ---------- Kung Katt: han jamar före det han tänker göra, fräser när han blir snuvad och spinner när kronan är av ----------
  chefsdorren: () => ({ in: [['las', 1, 0, { fart: 0.55 }], ['dorr', 0.9, 0.1, { fart: 0.6 }], ['gnissel', 0.3, 0.3, { fart: 0.42, langd: 3 }]], annars: () => brus(0.4, 500, 0.9), ton: () => [98, 147, 196, 233, 294].forEach((q, i) => tonen(q, q, 2.8, { typ: i < 2 ? 'sine' : 'triangle', styrka: 0.1, om: 0.4 + i * 0.22 })) }),
  kattvaknar: () => ({ in: [['snark', 0.5, 0, { langd: 0.9 }], ['gnissel', 0.2, 0.9, { fart: 0.6, langd: 0.7 }]], annars: () => brus(0.5, 700, 0.3), ton: () => (ljud.kattjam(), [147, 175, 220].forEach((q, i) => tonen(q, q, 1, { styrka: 0.12, om: 1.3 + i * 0.28 }))) }),
  // Han blir rasande: ett morr ur bröstet, ett vrål, lamporna som knäpper till, golvet som skakar och hyllan som brakar ihop.
  kattmorrar: (h) => ({ in: [['bjorn', 0.4, 0, { fart: 0.8 + (h.nr ?? 0) * 0.06 }]], annars: () => tonen(70, 60, 0.6, { typ: 'sawtooth', styrka: 0.1 }), ton: () => sinus(65, 110, 0.6, 0.2) }),
  kattvral: (h) => ({ in: [['bjorn', 0.95, 0, { fart: 0.92 - (h.nr ?? 0) * 0.08 }], ['katt-fras', 0.5, 0.05, { fart: 0.6 }], ['skaka', 0.4, 0.1, { langd: 1.1 }]], annars: () => (brus(1.1, 900, 0.4), tonen(150, 82, 1.1, { typ: 'sawtooth', styrka: 0.16 })), ton: () => sinus(147, 73, 1.2, 0.24) }),
  kattfnyser: (h) => ({ in: [['snoras', 0.2 + 0.05 * (h.nr ?? 0), 0, { fart: 0.7 }]], annars: () => brus(0.3, 900, 0.14) }),
  kattstamp: () => ({ in: [['tra-duns', 1, 0, { fart: 0.42 }], ['sten-duns', 0.8, 0, { fart: 0.55 }], ['skaka', 0.4, 0.05, { langd: 0.9 }]], annars: () => ljud.duns(1), ton: () => sinus(98, 36, 0.6, 0.4) }),
  lampan: (h) => ({ in: [['klick', 0.5, 0, { fart: h.nr ? 1.2 : 0.75 }]], annars: () => ljud.klick(), ton: () => (h.nr ? knack(784, 0, 0.1) : sinus(392, 131, 0.3, 0.12)) }),
  hyllanfaller: () => ({ in: [['tra-knak', 0.7, 0, { fart: 0.75 }], ['gnissel', 0.3, 0.1, { fart: 0.6, langd: 0.6 }]], annars: () => brus(0.6, 500, 0.25), ton: () => sinus(220, 98, 0.8, 0.12) }),
  hyllan: () => ({ in: [['tra-brak', 1, 0, { fart: 0.8 }], ['tra-duns', 1, 0, { fart: 0.5 }], ['bok', 0.6, 0.1], ['bok', 0.5, 0.24, { fart: 0.85 }], ['papper', 0.35, 0.3]], annars: () => ljud.duns(1), ton: () => sinus(82, 34, 0.7, 0.36) }),
  garnduns: (h) => ({ in: [['studs', h.nr ? 0.5 : 0.3, 0, { fart: h.nr ? 0.8 : 1.2 }]], annars: () => ljud.duns(0.15), ton: () => sinus(h.nr ? 220 : 392, h.nr ? 131 : 262, 0.18, 0.12) }),
  kattknuff: (_, liten) => ({ in: [['studs', 0.5, 0, { fart: liten ? 1.25 : 0.9 }], ['svep', 0.3]], annars: () => brus(0.18, 1500, 0.25), ton: () => sinus(liten ? 700 : 480, liten ? 300 : 210, 0.3, 0.14) }),
  kattlyfter: (h) => ({ in: [['svep', 0.3, 0, { fart: 0.6 }]], annars: () => brus(0.3, 700, 0.15), ton: () => (ljud.kattjam(), tonen(110, 165 + (h.nr ?? 0) * 25, 0.9, { styrka: 0.09 })) }),
  kattfint: () => ({ in: [['svep', 0.6, 0, { fart: 1.1 }]], annars: () => brus(0.2, 1800, 0.3), ton: () => ljud.kattfras() }),
  kattsikte: () => ({ in: [['gnissel', 0.12, 0, { fart: 1.5, langd: 0.3 }]], ton: () => [0, 1, 2].forEach((i) => knack(330 + i * 65, i * 0.16, 0.16)) }),
  kattfast: () => ({ in: [['klafs', 0.75, 0, { fart: 0.8 }], ['tra-duns', 0.7, 0, { fart: 0.6 }], ['haft', 0.4, 0.05]], annars: () => ljud.duns(0.6), ton: () => (sinus(120, 70, 0.3, 0.3), ackord([392, 523, 659], 0.16)) }),
  kattsmack: () => ({ in: [['tra-duns', 0.95, 0, { fart: 0.55 }], ['svep', 0.5, 0, { fart: 0.8 }]], annars: () => ljud.duns(0.7), ton: () => sinus(130, 52, 0.36, 0.34) }),
  katthallen: () => ({ in: [['haft', 0.6]], annars: () => ljud.klick(), ton: () => ackord([262, 392], 0, 0.14, 0.05) }),
  kattloss: () => ({ in: [['klafs', 0.5, 0, { fart: 1.2 }], ['studs', 0.4, 0.05]], annars: () => brus(0.2, 1400, 0.3), ton: () => (ljud.kattfras(), sinus(523, 220, 0.4, 0.14)) }),
  kattryser: () => ({ in: [['skaka', 0.3, 0, { langd: 0.7 }], ['tass-gras', 0.5]], annars: () => brus(0.6, 2600, 0.2), ton: () => tonen(330, 196, 0.7, { styrka: 0.08 }) }),
  kattav: () => ({ in: [['svep', 0.4, 0, { fart: 1.3 }], ['studs', 0.3, 0.5]], annars: () => brus(0.3, 1600, 0.2), ton: () => sinus(880, 262, 0.55, 0.16) }),
  kattupp: () => ({ in: [['tass-gras', 0.4], ['svep', 0.2]], ton: () => sinus(330, 660, 0.3, 0.12) }),
  kattbett: (h) => ({ in: [['haft', 0.9, 0, { fart: 0.8 }], ['ding', 0.34, 0.04, { nr: 0, fart: 1 + (h.nr ?? 0) * 0.16 }]], annars: () => ljud.klick(), ton: () => (ljud.kattjam(), ackord([3, 5, 7].map((n) => skala(n + (h.nr ?? 0), 392)), 0.05)) }),
  spannet: (h) => ({ in: [['las', 0.8, 0, { fart: 0.9 }], ['ding', 0.5, 0.06, { nr: 0 }], ['ding', 0.4, 0.24, { nr: 0, fart: 1.26 }], ['glitter', 0.35, 0.2]], annars: () => ljud.klick(), ton: () => ackord([262, 330, 392, 523, 659].map((q) => q * (1 + (h.nr ?? 1) * 0.125 - 0.125)), 0.08, 0.1) }),
  kattduns: () => ({ in: [['tra-duns', 1, 0, { fart: 0.42 }], ['sten-duns', 0.7, 0, { fart: 0.6 }], ['skaka', 0.3, 0.05, { langd: 0.6 }]], annars: () => ljud.duns(1), ton: () => sinus(98, 38, 0.6, 0.4) }),
  garn: (h) => ({ in: [['svep', 0.3, 0, { fart: h.nr ? 0.7 : 1.2 }], ['studs', h.nr ? 0.5 : 0.25, 0, { fart: h.nr ? 0.7 : 1.4 }]], annars: () => brus(0.2, 900, 0.15), ton: () => sinus(h.nr ? 220 : 440, h.nr ? 165 : 330, 0.24, 0.14) }),
  garntrad: () => ({ in: [['studs', 0.4], ['glitter', 0.24, 0.2]], ton: () => ackord([392, 494, 587], 0.1, 0.12) }),
  garntar: () => ({ in: [['tass-gras', 0.4], ['haft', 0.3]], annars: () => ljud.klick(), ton: () => sinus(392, 659, 0.18, 0.16) }),
  garnvarv: (h) => ({ in: [['rep-knak', 0.34, 0, { langd: 0.5 }], ['svep', 0.24]], annars: () => brus(0.2, 1200, 0.2), ton: () => ackord([0, 2, 4].map((n) => skala(n + (h.nr ?? 1), 392)), 0.05) }),
  garnsnubbel: () => ({ in: [['rep-knak', 0.4, 0, { fart: 1.3, langd: 0.3 }], ['studs', 0.4, 0.3]], annars: () => brus(0.2, 1400, 0.25), ton: () => sinus(660, 262, 0.4, 0.16) }),
  kattsvans: () => ({ in: [['svep', 0.6, 0, { fart: 0.9 }], ['studs', 0.3, 0.1]], annars: () => brus(0.25, 1300, 0.3), ton: () => sinus(523, 294, 0.35, 0.14) }),
  kattvalter: () => ({ in: [['svep', 0.7, 0, { fart: 0.45 }], ['tra-duns', 1, 0.95, { fart: 0.42 }], ['skaka', 0.4, 1, { langd: 0.8 }]], annars: () => ljud.duns(0.8), ton: () => (ljud.kattjam(), sinus(440, 82, 1, 0.24)) }),
  kattrygg: () => ({ in: [['studs', 0.6, 0, { fart: 0.6 }]], ton: () => ackord([262, 330, 392], 0.05) }),
  kattmage: (_, liten) => ({ in: [['studs', 0.5, 0, { fart: liten ? 1.1 : 0.8 }]], annars: () => ljud.duns(0.2), ton: () => sinus(liten ? 330 : 220, liten ? 523 : 349, 0.2, 0.18) }),
  kattandas: () => ({ in: [['snark', 0.12, 0, { fart: 1.4, langd: 0.5 }]], ton: () => knack(294, 0, 0.12) }),
  kattstuds: (h) => ({ in: [['studs', 0.95, 0, { fart: 0.62 }], ['plopp', 0.4, 0, { fart: 0.7 }], ['skratt', 0.2, 0.1, { fart: 0.6, langd: 0.8 }]], annars: () => ljud.duns(0.5), ton: () => sinus(165, 520 + (h.nr ?? 0) * 170, 0.42, 0.26) }),
  kattplopp: () => ({ in: [['studs', 0.4, 0, { fart: 0.8 }]], ton: () => sinus(294, 392, 0.16, 0.14) }),
  laserpa: () => ({ in: [['klick', 0.8]], annars: () => ljud.klick(), ton: () => sinus(988, 1319, 0.2, 0.1) }),
  stolspand: () => ({ in: [['kugg', 0.4, 0, { fart: 1.2, langd: 0.9 }], ['gnissel', 0.16, 0, { fart: 0.8, langd: 0.8 }]], annars: () => brus(0.6, 1200, 0.15), ton: () => tonen(165, 330, 1, { styrka: 0.1 }) }),
  stolknirr: () => ({ in: [['gnissel', 0.24, 0, { fart: 0.9, langd: 0.35 }]], annars: () => brus(0.1, 900, 0.3), ton: () => sinus(294, 220, 0.24, 0.14) }),
  karusell: () => ({ in: [['svep', 0.9, 0, { fart: 0.8 }], ['svep', 0.7, 0.4], ['svep', 0.5, 0.8, { fart: 1.2 }], ['hjul', 0.5, 0, { langd: 1.8 }]], annars: () => brus(1.6, 1300, 0.35), ton: () => (ljud.kattjam(), [523, 659, 784, 1047, 784, 659, 523, 659, 784].forEach((q, i) => knack(q, i * 0.17, 0.14))) }),
  stoltom: () => ({ in: [['svep', 0.6, 0, { fart: 0.9 }], ['hjul', 0.3, 0, { langd: 1 }]], annars: () => brus(0.7, 1200, 0.25), ton: () => (ljud.kattfras(), sinus(523, 196, 0.6, 0.14)) }),
  kattsiktar: () => ({ in: [['tass-tra', 0.3], ['tass-tra', 0.3, 0.16], ['tass-tra', 0.3, 0.32]], ton: () => (ljud.kattjam(), [0, 1, 2, 3].forEach((i) => knack(294 + i * 37, i * 0.16, 0.13))) }),
  katthopp: () => ({ in: [['svep', 0.7, 0, { fart: 0.6 }]], annars: () => brus(0.4, 900, 0.3), ton: () => sinus(196, 523, 0.45, 0.2) }),
  kattistolen: () => ({ in: [['gnissel', 0.4, 0, { fart: 0.7, langd: 0.5 }], ['studs', 0.7, 0, { fart: 0.6 }]], annars: () => ljud.duns(0.5), ton: () => ackord([392, 784], 0.03, 0.14) }),
  kattned: () => ({ in: [['tra-duns', 0.6, 0.35, { fart: 0.6 }], ['svep', 0.3]], annars: () => ljud.duns(0.4), ton: () => ljud.kattfras() }),
  kattyr: () => ({ in: [['svep', 0.7, 0, { fart: 0.7 }], ['tra-duns', 0.9, 0.45, { fart: 0.5 }]], annars: () => ljud.duns(0.6), ton: () => sinus(784, 165, 0.9, 0.18) }),
  katthaka: () => ({ in: [['tra-duns', 0.9, 0, { fart: 0.5 }], ['ding', 0.24, 0.1, { nr: 0, fart: 1.4 }], ['ding', 0.2, 0.4, { nr: 0, fart: 1.7 }]], annars: () => ljud.duns(0.5), ton: () => [1047, 1319, 1175, 1568].forEach((q, i) => knack(q, 0.1 + i * 0.13, 0.08)) }),
  krondrag: (_, liten) => ({ in: [['rep-knak', 0.4, 0, { fart: liten ? 1.3 : 0.9, langd: 0.3 }]], annars: () => brus(0.12, 900, 0.25), ton: () => sinus(liten ? 392 : 262, liten ? 440 : 294, 0.2, 0.16) }),
  kronsitter: () => ({ in: [['gnissel', 0.2, 0, { fart: 1.1, langd: 0.3 }]], annars: () => ljud.klick(), ton: () => sinus(330, 262, 0.26, 0.13) }),
  kronryck: (h) => ({ in: [['rep-knak', 0.6, 0, { langd: 0.5 }], ['plopp', 0.5 + (h.nr ?? 1) * 0.1, 0.03, { fart: 0.8 }], ['ding', 0.4, 0.05, { nr: 0, fart: 0.9 + (h.nr ?? 1) * 0.12 }]], annars: () => ljud.duns(0.4), ton: () => ackord([0, 2, 4, 5].map((n) => skala(n + (h.nr ?? 1), 392)), 0.05, 0.1) }),
  kattruskar: () => ({ in: [['skaka', 0.4, 0, { langd: 0.8 }], ['svep', 0.5, 0.1]], annars: () => brus(0.5, 1200, 0.3), ton: () => ljud.kattfras() }),
  // Kronan flyger av: korken ur flaskan, och hela ackordet.
  kronan: () => ({ in: [['plopp', 1, 0, { fart: 0.55 }], ['svep', 0.7, 0, { fart: 1.2 }], ['glitter', 0.5, 0.15], ['ding', 0.4, 0.2, { nr: 0 }], ['ding', 0.36, 0.5, { nr: 0, fart: 1.26 }]], annars: () => brus(0.14, 2200, 0.4), ton: () => (sinus(262, 1400, 1.5, 0.12), [131, 262, 330, 392, 523, 659, 784].forEach((q, i) => tonen(q, q, 2.4, { typ: i < 2 ? 'sine' : 'triangle', styrka: 0.08, om: 0.05 + i * 0.06 }))) }),
  kronanpa: () => ({ in: [['ding', 0.6, 0, { nr: 0, fart: 1.5 }], ['ding', 0.4, 0.16, { nr: 0, fart: 1.9 }], ['studs', 0.3]], annars: () => ljud.klick(), ton: () => (ljud.kattmrr(), ackord([523, 659, 784, 1047, 1319], 0.06, 0.09)) }),
  kattspinner: () => ({ in: [['tra-duns', 0.4, 0.1, { fart: 0.6 }]], annars: () => ljud.duns(0.2), ton: () => (ljud.kattmrr(), [262, 330, 392, 523].forEach((q, i) => tonen(q, q, 1.6, { styrka: 0.07, om: i * 0.16 }))) }),
  // Låset, det tunga gångjärnet och ett ackord som breder ut sig med ljuset.
  dorroppen: () => ({
    in: [['las', 1, 0, { fart: 0.55 }], ['dorr', 0.9, 0.1, { fart: 0.62 }], ['gnissel', 0.3, 0.3, { fart: 0.42, langd: 3 }], ['glitter', 0.3, 0.8], ['glitter', 0.24, 1.9]],
    annars: () => (brus(0.4, 500, 0.9), tonen(150, 95, 1.6, { typ: 'sawtooth', styrka: 0.05, om: 0.3 })),
    ton: () => [131, 262, 330, 392, 523, 659, 784, 1047].forEach((q, i) => tonen(q, q, 3.2 - i * 0.12, { typ: i < 2 ? 'sine' : 'triangle', styrka: i ? 0.075 : 0.16, om: 0.35 + i * 0.1 })),
  }),
};
export function spelaKontoret(v: Varld, h: Handelse, liten: boolean): boolean {
  const f = h.typ.startsWith('kontor:') && LJUD[h.typ.slice(7)], [a, b] = v.hundar, bort = Math.abs(h.z - (a.z + b.z) / 2);
  // Dammsugaren kör runt hela tiden. Den hörs bara när man är där.
  if (f && !(h.typ === 'kontor:dammduns' && (bort > 13 || kontoret(v).hiss.aker))) spelaLater(f(h, liten), (h.x - (a.x + b.x) / 2) / 12);
  return !!f;
}

/** 1 så länge något är närmare än `full`, och 0 bortom `tyst`. */
const nar = (z: number, mal: number, full: number, tyst: number) => klam((tyst - Math.abs(z - mal)) / (tyst - full), 0, 1);
const slagen = [0, 0, 0];
let snarkar = 0;
let steg = -1, stilla = 0, skriver = 0, suger = 0, ringer = 9, knappar = 4, forrLyft = 0;
/** Det som går runt: staden utanför, sorlet inne, hjulen, fläkten, vattnet och hissen. Anropas i varje bild. */
export function slingorna(vy: Varldsvy, dt: number) {
  const v = vy.v, k = kontoret(v), z = (v.hundar[0].z + v.hundar[1].z) / 2;
  // Står reglerna stilla är det paus. Då ska inget nytt börja låta.
  stilla = v.stegNr === steg ? stilla + dt : 0;
  steg = v.stegNr;
  const lever = stilla < 0.2, H = k.hiss, hojd = H.lyft / (UPP.utsikt + UPP.vaning), ute = klam((z + 16) / 13, 0, 1), skymning = klam((-372 - z) / 24, 0, 1), i_hissen = H.aker ? mjuk(Math.min(H.tid, INST.kontor.hiss.tid - H.tid) / 1.2) : 0;
  runt('miljo-stad', 0.2 * ute + 0.05 * nar(z, -337, 14, 24) * (1 - i_hissen) + 0.1 * i_hissen * (1 - hojd), 1, 0.8);
  runt('miljo-kontor', 0.12 * (1 - ute) * (1 - 0.75 * nar(z, -337, 10, 24)) * (1 - i_hissen) * (1 - skymning), 1, 0.9);
  // I luften viner det mer ju fortare det går, och mest i vindpustarna.
  const P = k.flyg, vin = P.fas === 'flyger' || P.fas === 'dyker' ? klam(P.tid, 0, 1) * (P.i_pusten ? 0.34 : 0.13 + 0.012 * klam(P.fart, 0, 10)) : 0;
  runt('miljo-vind', Math.max(0.13 * i_hissen * hojd, vin, k.race.fas === 'flyger' ? 0.3 : k.race.fas === 'aker' ? 0.05 * klam(k.race.fart - 5.5, 0, 4) : 0), P.i_pusten ? 1.25 : 0.9, vin ? 0.25 : 0.9);
  // Hjulen under stolarna, hålslagaren, vagnen och dörren som går runt.
  const stol = Math.max(...k.stolar.stolar.map((q) => Math.hypot(q.vx, q.vz))) * nar(z, -62, 24, 32), vagn = Math.abs(k.final.vagn.vx) * nar(z, -981, 20, 30), slag = k.halslag.gang > 0 && k.halslag.gang < 1 ? 0.55 : 0, dorr = Math.abs(k.dorr.fart) * 0.2 * nar(z, -13, 10, 18), rull = Math.max(klam(stol / 8, 0, 1), klam(vagn / 3.6, 0, 1), slag, 0.75 * k.halslag.hamster.fart * nar(z, -110, 14, 26), dorr, k.las.del === 2 ? 0.2 + 0.4 * k.las.drift : k.las.inne ? 0.08 : 0);
  // Stolen i racet rullar högre och ljusare ju fortare det går. I luften är hjulen tysta, men då viner det.
  const R = k.race, racfart = R.fas === 'star' || R.fas === 'klar' || R.fas === 'krock' ? 0 : klam(Math.abs(R.fart) / 9, 0, 1);
  if (racfart > 0 || R.fas === 'mal') runt('hjul', R.fas === 'flyger' ? 0 : R.fas === 'mal' ? 0.34 * (1 - klam(R.tid / 2.2, 0, 1)) : 0.08 + 0.32 * racfart, 0.75 + racfart * 0.75, 0.08);
  else runt('hjul', rull > 0.03 ? 0.08 + 0.3 * rull : 0, 0.72 + rull * 0.5, 0.08);
  const vaken = k.flakt.vackt >= 0 && (P.fas === 'andas' || (P.fas === 'flyger' && P.tid < 1.5)) ? 0.75 : 0, snurr = Math.max(k.flakt.fart, vaken);
  runt('flakt', 0.25 * snurr * (1 + 0.45 * k.flakt.by) * nar(z, FLAKT.z, 14, 34), 0.55 + 0.5 * snurr + 0.22 * k.flakt.by - 0.16 * k.flakt.andas, 0.12);
  // Motorn i dammsugaren och i hissen är samma sorts surr.
  const far = lever && dt > 0 ? klam(Math.abs(H.lyft - forrLyft) / dt / 3.2, 0, 1) : 0;
  forrLyft = H.lyft;
  const S = k.robot, stor = S.lage === 'sover' || S.lage === 'klar' ? 0 : nar(z, S.z, 8, 22);
  if (H.aker) runt('surr', 0.03 + 0.1 * far, 0.5 + 0.25 * far, 0.2);
  // Den stora städroboten har en djupare motor, som varvar upp när den får bråttom och stånkar när den knuffar.
  else if (stor > 0) runt('surr', (0.09 + 0.05 * klam(S.fart / 4, 0, 1)) * stor, S.lage === 'knuffar' ? 0.62 : S.lage === 'tvattar' ? 1.15 : 0.72 + 0.09 * S.fart, 0.12);
  else runt('surr', 0.12 * nar(z, k.hyss.damm.z, 5, 17), k.hyss.damm.pa.some(Boolean) ? 1.5 : 1.25, 0.2);
  runt('porla', Math.max(0.13 * nar(z, -99.5, 7, 19), (0.03 + 0.15 * k.kaffe.rinner) * (1 - k.kaffe.tomd) * nar(z, -152, 12, 24)), 1, 0.5);
  // Kung Katt snarkar tills de har väckt honom, och spinner när kronan är av.
  const Q = k.katt, hos = klam((CHEFEN.z0 + 6 - z) / 8, 0, 1);
  ljud.kattspinn(lever && Q.del >= 4 ? 0.75 * klam((Q.sedan - 1.6) / 1.2, 0, 1) + (Q.del > 4 ? 0.4 : 0) : 0);
  if (!lever) return;
  if (Q.del === 0 && Q.kropp.lage === 'sover' && hos > 0.1 && (snarkar -= dt) < 0) (snarkar = 4.8), spela('snark', { styrka: 0.34 * hos, fart: 0.62 });
  // Kolvarna i det sista låset spelar när kugghjulen går, var och en på sin ton och i sin takt, som en speldosa.
  if (k.las.del === 2 && k.las.drift > 0.4) FAS.forEach((f, n) => { const s = Math.floor(k.las.varv + f + 0.75); if (s !== slagen[n]) (slagen[n] = s), knack(KOLVTON[n] * 2, 0, 0.09 * k.las.drift); });
  // Skrivaren matar så länge knappen är nere.
  skriver = k.papper.matar ? skriver - dt : 0;
  if (k.papper.matar && skriver <= 0) (skriver = 1.45), spela('skrivare', { styrka: 0.5 });
  // Suget i rörposten låter högre upp ju starkare det är, och i röret visslar det förbi.
  const iroret = k.rorpost.farden.some((f) => f >= 0);
  suger = iroret || k.rorpost.fart > 0.3 || (k.rorpost.lucka > 0.5 && k.rorpost.plats[0] === '' && k.rorpost.plats[1] === '') ? suger - dt : 0;
  if (suger < 0) (suger = iroret ? 0.55 : 0.42), spela('svep', { styrka: iroret ? 0.2 : 0.1 + k.rorpost.sug * 0.14, fart: iroret ? 1.15 : 0.7 + k.rorpost.sug * 0.7 });
  // Någon annan jobbar en bit bort: tangenter, och en telefon som ringer ibland.
  const folk = klam((-18 - z) / 10, 0, 1) * klam((z - FLAKT.z + 6) / 12, 0, 1);
  if ((knappar -= dt) < 0) (knappar = 7 + Math.random() * 9), folk > 0.1 && spela('tangenter', { styrka: 0.13 * folk, dovt: 2600, pan: Math.random() * 1.2 - 0.6 });
  if ((ringer -= dt) < 0) (ringer = 26 + Math.random() * 20), folk > 0.1 && spela('telefon', { styrka: 0.1 * folk, dovt: 1500, pan: Math.random() < 0.5 ? -0.6 : 0.6 });
}

/** Inne i låset hörs musiken dovt, som genom en dörr. Den öppnar sig för varje del av låset, och när regeln är ute slår den ut i full styrka. Nollan är som vanligt. */
export function musikton(vy: Vy): number {
  const L = vy.varld && kontoret(vy.varld.v).las;
  return L?.inne ? [700, 1300, 2200 + 900 * L.hack, 9000][L.del - 1] : 0;
}
/** Musiken: svagare i hissen, tyst som en väntan i mörkret, och tillbaka i full styrka när svaret har kommit. */
export function musiken(v: Varld): number {
  const k = kontoret(v), q = k.final, z = (v.hundar[0].z + v.hundar[1].z) / 2;
  if (k.hiss.aker) return 0.5;
  if (q.ylat) return q.sedanYl < 1.9 ? 0.08 : q.sedanYl < 3 ? 0.55 : k.las.inne ? [0.5, 0.6, 0.75, 0.9][k.las.del - 1] : 1;
  return 1 - 0.85 * klam((-397 - z) / 13, 0, 1);
}
