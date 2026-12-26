import { fabrik, type Fabriken } from '../regler/fabriken';
import type { Handelse } from '../regler/varld';
import type { Superring } from './degrumsvy';
import { type Later, type Rad, spelaLater } from './handelseljud';
import { runt } from './inspelat';
import { brus, ljud, tonen } from './ljud';
import type { Varldsvy } from './varldsvy';
import type { Vy } from './vy';

/** Ljuden i Godisfabriken, och det som pudrar, stänker och skakar i bilden när något händer. */
const slumpa = (a: number, b: number) => a + Math.random() * (b - a);
const sinus = (fran: number, till: number, langd: number, styrka = 0.2, om = 0) => tonen(fran, till, langd, { typ: 'sine', styrka, om });
/** Klockspel: en liten ljus ton med en övertion, som en slicka mot ett glas. */
const kling = (hz: number, om = 0, styrka = 0.14) => (sinus(hz, hz, 0.42, styrka, om), sinus(hz * 2.76, hz * 2.7, 0.14, styrka * 0.35, om));
const ackord = (toner: number[], om = 0, steg = 0.08, styrka = 0.14) => toner.forEach((q, i) => kling(q, om + i * steg, styrka));
/** Något blött och mjukt som landar, till exempel deg. */
const klafs = (styrka = 1, om = 0) => (brus(0.16, 760, 0.6 * styrka, om), brus(0.1, 1900, 0.28 * styrka, om + 0.03));
/** Ett mjukt plopp, som en marshmallow. */
const plopp = (hojd = 1, om = 0, styrka = 0.2) => sinus(260 * hojd, 520 * hojd, 0.08, styrka, om);
/** Ett kex som krasar. */
const kras = (n: number, om = 0) => { for (let i = 0; i < n; i++) brus(0.035, slumpa(2300, 5200), 0.5, om + i * 0.028 + Math.random() * 0.02); };
/** Flera likadana efter varandra: hur lång tid efter händelsen var och en kommer. */
const rad = (namn: string, styrka: number, tider: number[], fart = (_i: number) => 1): Rad[] => tider.map((om, i): Rad => [namn, styrka, om, { fart: fart(i) }]);
/** Ett steg i en skala där allt låter bra ihop. */
const skala = (n: number, bas = 392) => bas * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][Math.max(0, n) % 9] / 12);
/** Rapens mage: en djup röst som fladdrar, stiger, tar i och sjunker undan. */
function rapmage() {
  for (let i = 0, om = 0; om < 2.3; i++) {
    const u = om / 2.3, hz = 58 + 34 * Math.sin(Math.min(1, u * 1.5) * Math.PI) + Math.sin(i * 0.9) * 5, s = 0.44 * Math.min(1, u * 9) * (1 - u ** 3);
    tonen(hz * 1.35, hz * 0.8, 0.075, { typ: 'sawtooth', styrka: Math.max(0.002, s), om });
    tonen(hz * 4.4, hz * 3, 0.05, { typ: 'square', styrka: Math.max(0.002, s * 0.16), om });
    if (i % 2) brus(0.07, 420 + 420 * Math.sin(u * Math.PI), 0.6 * (1 - u), om);
    om += 0.043 + 0.012 * Math.sin(i * 0.7);
  }
  brus(2.4, 620, 0.6, 0.05);
}
const TASSAR = Array.from({ length: 9 }, (_, i) => i * 0.13 - (i * (i - 1) * 0.009) / 2), RULLAR = [0, 0.2, 0.38, 0.54, 0.68, 0.8, 0.91, 1];

/** Inspelningarna ger ytan: klafset, kraset och dunsen. Tonerna är det lustiga ovanpå, och de hörs alltid. `fasta` är hur många av maskinens armar som sitter. */
export const LJUD: Partial<Record<string, (h: Pick<Handelse, 'nr'>, fasta: number) => Later>> = {
  // Skumgodiset ger efter, håller emot och skjuter upp en igen.
  skum: () => ({ in: [['klafs', 0.26, 0, { fart: 0.8 }], ['studs', 0.5, 0.16, { fart: 0.85 }]], annars: () => (brus(0.3, 760, 0.55), brus(0.16, 1700, 0.2, 0.22)), ton: () => (sinus(230, 88, 0.24, 0.3), sinus(92, 640, 0.34, 0.3, 0.2)) }),
  plums: () => ({ in: [['klafs', 0.6], ['bubblor', 0.26, 0.2], ['studs', 0.34, 0.24, { fart: 0.8 }]], annars: () => klafs(1.2), ton: () => (sinus(380, 90, 0.34, 0.26), sinus(100, 560, 0.34, 0.28, 0.24)) }),
  landar: (h) => ({ in: h.nr ? [['svep', 0.16]] : [], annars: () => brus(0.18, 1500, 0.22), ton: () => ljud.duns(h.nr ? 0.32 : 0.25) }),
  skakar: () => ({ in: [['skaka', 0.5], ['klafs', 0.22, 0.2]], annars: () => { for (let i = 0; i < 7; i++) brus(0.05, i % 2 ? 1900 : 1100, 0.34, i * 0.065); } }),
  // Banden: spaken slår om, och så saktar bandet in och drar iväg åt andra hållet.
  spak: (h) => ({ in: [['spak', 0.5, 0, { langd: 0.5, fart: h.nr ? 1.05 : 0.95 }]], annars: () => (brus(0.04, 2800, 0.5), brus(0.05, 1300, 0.4, 0.08)), ton: () => tonen(h.nr ? 230 : 330, h.nr ? 340 : 230, 0.09, { typ: 'square', styrka: 0.05 }) }),
  // Skallet studsar vidare genom röret.
  tratt: () => ({ in: [['skall-liten', 0.3, 0.16, { fart: 0.94, dovt: 1100 }], ['skall-liten', 0.17, 0.34, { fart: 0.9, dovt: 700 }]], ton: () => ([0, 0.11].forEach((om) => tonen(392, om ? 523 : 392, 0.12, { typ: 'square', styrka: 0.09, om })), sinus(784, 1046, 0.2, 0.13, 0.1)) }),
  vand: (h) => ({ in: [['hydraulik', 0.22, 0.12, { langd: 0.65, fart: h.nr ? 1.15 : 1 }]], annars: () => [0.28, 0.36, 0.43, 0.49, 0.54, 0.58].forEach((om) => brus(0.02, 2400, 0.22, om)), ton: () => (tonen(150, 62, 0.22, { typ: 'sawtooth', styrka: 0.07 }), tonen(62, h.nr ? 175 : 118, 0.42, { typ: 'sawtooth', styrka: 0.07, om: 0.22 }), h.nr && kling(988, 0.5, 0.07)) }),
  over: () => ({ in: [['glitter', 0.26]], ton: () => ackord([523, 659, 784], 0, 0.09, 0.16) }),
  skopa: () => ({ in: [['skal-duns', 0.4, 0, { fart: 1.15 }]], annars: () => ljud.duns(0.35), ton: () => tonen(170, 250, 0.16, { styrka: 0.16, om: 0.04 }) }),
  avskopa: () => ({ in: [['svep', 0.3]], annars: () => brus(0.1, 1500, 0.2), ton: () => sinus(250, 680, 0.22, 0.22) }),
  // Popcornkitteln: bälgen flåsar en ton högre för varje tramp, kornen smattrar, och så far allt ut på en gång.
  balgen: (h) => ({ in: [['svep', 0.34, 0, { fart: 0.7 + (h.nr ?? 0) * 0.05 }], ['tra-duns', 0.22]], annars: () => brus(0.18, 900, 0.4), ton: () => sinus(skala(h.nr ?? 0, 196), skala(h.nr ?? 0, 196) * 1.3, 0.14, 0.18) }),
  kornen: () => ({ in: rad('plopp', 0.3, [0, 0.11, 0.19, 0.3, 0.37, 0.5, 0.58, 0.71, 0.8, 0.95, 1.1], (i) => 1.15 + (i % 3) * 0.2), annars: () => [0, 0.11, 0.19, 0.3, 0.37, 0.5, 0.58, 0.71].forEach((om) => plopp(slumpa(1.2, 2), om, 0.14)), ton: () => (kling(988, 0, 0.18), kling(1319, 0.1, 0.18)) }),
  popcorn: (h) => ({ in: [['plopp', 0.9, 0, { fart: 0.6, slump: 0 }], ['svep', 0.45, 0.03, { fart: 0.8 }], ...rad('plopp', 0.3, [0.08, 0.14, 0.2, 0.27, 0.35, 0.44, 0.55, 0.68], (i) => 1.1 + ((i * 2) % 5) * 0.14)], annars: () => (brus(0.4, 1300, 0.5), [0.05, 0.1, 0.16, 0.24, 0.33].forEach((om) => plopp(slumpa(1, 2), om))), ton: () => ackord([523, 659, 784].map((q) => q * [1, 1.125, 1.333][Math.min(2, h.nr ?? 0)]), 0.04, 0.07, 0.15) }),
  puffar: () => ({ in: [['plopp', 0.4, 0, { fart: 1.3 }], ['svep', 0.14, 0, { fart: 0.7 }]], annars: () => plopp(1.3, 0, 0.2), ton: () => sinus(420, 230, 0.2, 0.12) }),
  tutar: () => ({ in: [['anga', 0.5, 0, { fart: 1.25 }], ['tuta', 0.3, 0.02, { fart: 1.3 }], ...rad('skal-duns', 0.18, [0.1, 0.24, 0.38, 0.52], (i) => 1.3 + i * 0.05)], annars: () => brus(0.9, 3200, 0.3), ton: () => (tonen(620, 700, 0.8, { typ: 'square', styrka: 0.06 }), sinus(700, 300, 0.4, 0.12, 0.8)) }),
  rannan: () => ({ in: [['rep-knak', 0.34, 0, { langd: 0.5 }], ['tra-knak', 0.3, 0.12]], annars: () => brus(0.2, 1200, 0.3), ton: () => tonen(392, 196, 0.5, { styrka: 0.12 }) }),
  rannanere: () => ({ in: [['tra-duns', 0.55], ['skal-duns', 0.3, 0.02]], annars: () => ljud.duns(0.4), ton: () => kling(784, 0.05) }),
  kullen: () => ({ in: [['glitter', 0.3], ['grus', 0.2, 0, { fart: 1.6, langd: 0.6 }]], annars: () => brus(0.4, 2400, 0.2), ton: () => ackord([523, 659, 784, 1047], 0.05, 0.09, 0.16) }),
  // Lakritssnöret: det knarrar när det spänns. Luckorna låter kort, högre när de öppnas än när de stängs, så att det går att höra takten.
  oglan: () => ({ in: [['klafs', 0.26, 0, { fart: 0.8 }], ['rep-knak', 0.2, 0.05, { langd: 0.3 }]], annars: () => brus(0.15, 500, 0.3), ton: () => sinus(330, 440, 0.16, 0.16) }),
  lakspand: () => ({ in: [['rep-knak', 0.36, 0, { langd: 0.6, fart: 0.9 }]], annars: () => brus(0.3, 700, 0.3), ton: () => tonen(196, 392, 0.4, { styrka: 0.12 }) }),
  lakslapp: (h) => ({ in: [['svep', 0.5, 0, { fart: 1.3 }], ['klafs', 0.3, 0, { fart: 1.4 }]], annars: () => brus(0.25, 1600, 0.4), ton: () => (h.nr ? sinus(260, 1040, 0.45, 0.18) : sinus(260, 150, 0.3, 0.16)) }),
  luckoppnas: () => ({ in: [['lucka', 0.26, 0, { fart: 1.25 }]], annars: () => brus(0.12, 2200, 0.16), ton: () => kling(1047, 0, 0.14) }),
  luckstangs: () => ({ in: [['lucka', 0.2, 0, { fart: 0.85 }]], annars: () => brus(0.12, 900, 0.16), ton: () => sinus(392, 330, 0.12, 0.08) }),
  igenom: () => ({ in: [['glitter', 0.26]], annars: () => kling(1319, 0), ton: () => ackord([659, 784, 1047], 0.02, 0.06, 0.16) }),
  luckduns: () => ({ in: [['tra-duns', 0.5], ['studs', 0.4, 0.04, { fart: 0.8 }]], annars: () => ljud.duns(0.4), ton: () => sinus(330, 165, 0.35, 0.16) }),
  lakgrind: () => ({ in: [['hydraulik', 0.3, 0, { langd: 0.8 }], ['tra-knak', 0.2, 0.1]], annars: () => brus(0.5, 700, 0.3), ton: () => ackord([523, 659, 784], 0.1, 0.09, 0.15) }),
  // Den lilla biter av ett snöre: en smäll, och så far änden iväg.
  snoretav: () => ({ in: [['rep-knak', 0.3, 0, { langd: 0.25, fart: 1.5 }], ['svep', 0.4, 0.06, { fart: 1.6 }]], annars: () => brus(0.2, 2100, 0.35), ton: () => sinus(523, 1175, 0.2, 0.16) }),
  // Tuggummiballongen: varje andetag är en ton, högre ju högre upp bubblan är.
  pabubblan: () => ({ in: [['studs', 0.3, 0, { fart: 1.3 }], ['bubblor', 0.2]], annars: () => plopp(1.4, 0, 0.2), ton: () => sinus(392, 587, 0.18, 0.16) }),
  blaser: (h) => ({ in: [['svep', 0.26, 0, { fart: 0.6 + (h.nr ?? 0) * 0.05 }]], annars: () => brus(0.25, 700 + (h.nr ?? 0) * 120, 0.2), ton: () => sinus(skala(h.nr ?? 0, 262), skala(h.nr ?? 0, 262) * 1.12, 0.3, 0.12) }),
  kuggisar: () => ({ in: [['hydraulik', 0.32, 0, { langd: 0.6, fart: 1.2 }], ['klick', 0.3, 0.3]], annars: () => brus(0.3, 900, 0.3), ton: () => (kling(784, 0, 0.18), kling(1175, 0.1, 0.18)) }),
  kuggihop: () => ({ in: [['klunk', 0.35], ['klick', 0.25, 0.05]], annars: () => ljud.duns(0.25), ton: () => sinus(330, 220, 0.2, 0.12) }),
  ballongpoff: () => ({ in: [['plopp', 0.8, 0, { fart: 0.8, slump: 0 }], ['klafs', 0.3, 0.05, { fart: 1.2 }]], annars: () => plopp(0.8, 0, 0.4), ton: () => sinus(520, 150, 0.7, 0.16, 0.05) }),
  ballongstuds: () => ({ in: [['studs', 0.35, 0, { fart: 0.9 }]], annars: () => plopp(1.1, 0, 0.2), ton: () => sinus(300, 480, 0.2, 0.14) }),
  plattan: () => ({ in: [['spak', 0.4], ['hydraulik', 0.26, 0.05, { langd: 0.7 }]], annars: () => ljud.duns(0.3), ton: () => kling(1047, 0, 0.2) }),
  ballongklar: () => ({ in: [['glitter', 0.3]], annars: () => kling(1319, 0), ton: () => ackord([523, 659, 784, 1047], 0.03, 0.09, 0.16) }),
  // Löpbandet: tassarna trummar allt fortare tills hjulet är igång.
  lopband: () => ({ in: rad('tass-tra', 0.3, TASSAR, (i) => 0.95 + i * 0.03), annars: () => TASSAR.forEach((om, i) => brus(0.03, 1200 + i * 130, 0.3, om)), ton: () => tonen(90, 230, 0.9, { typ: 'sawtooth', styrka: 0.05 }) }),
  korg: () => ({ in: [['tra-knak', 0.3]], annars: () => brus(0.12, 1500, 0.35), ton: () => (tonen(300, 220, 0.12, { styrka: 0.14 }), tonen(240, 330, 0.12, { styrka: 0.1, om: 0.1 })) }),
  korgupp: () => ({ in: [['tra-duns', 0.45]], annars: () => ljud.duns(0.3), ton: () => ackord([659, 880, 1047], 0.05, 0.08, 0.13) }),
  korgner: () => ({ in: [['tra-duns', 0.35]], annars: () => (ljud.duns(0.25), brus(0.1, 900, 0.25)) }),
  // Kontrollrummen: glaskulan stängs, och visslar till när den öppnas igen.
  pod: () => ({ in: [['lucka', 0.4, 0, { langd: 0.5 }], ['anga', 0.26, 0.08, { fart: 1.3 }]], annars: () => brus(0.35, 3200, 0.22), ton: () => sinus(520, 260, 0.12, 0.2) }),
  podframme: () => ({ in: [['anga', 0.34, 0, { fart: 1.1 }], ['lucka', 0.26, 0.3, { langd: 0.4 }], ['ding', 0.3, 0.1, { nr: 0 }]], annars: () => brus(0.4, 2600, 0.24), ton: () => (kling(784, 0.1), kling(1175, 0.2)) }),
  spratt: () => ({ in: [['studs', 0.2, 0, { fart: 1.45 }]], ton: () => (sinus(300, 520, 0.1, 0.16), sinus(520, 360, 0.09, 0.12, 0.1)) }),
  tick: () => ({ in: [['klick', 0.3]], annars: () => brus(0.025, 3400, 0.35), ton: () => tonen(620, 560, 0.05, { typ: 'square', styrka: 0.03 }) }),
  pressner: () => ({ in: [['press', 0.34, 0, { nr: 0, langd: 0.5, fart: 1.25 }]], annars: () => brus(0.32, 2900, 0.3), ton: () => tonen(300, 120, 0.2, { typ: 'sawtooth', styrka: 0.07 }) }),
  press: () => ({ in: [['sten-duns', 0.75], ['press', 0.5, 0, { nr: 1, fart: 0.85 }], ['klafs', 0.5, 0.03]], annars: () => (brus(0.2, 500, 1), brus(0.09, 2100, 0.6), brus(0.5, 3300, 0.18, 0.14)), ton: () => (sinus(120, 45, 0.25, 0.7), sinus(130, 420, 0.24, 0.28, 0.1)) }),
  iporten: () => ({ in: [['lucka', 0.4, 0, { langd: 0.4, fart: 1.1 }], ['ding', 0.42, 0.05, { nr: 0 }]], annars: () => brus(0.04, 1800, 0.4), ton: () => (tonen(480, 460, 0.1, { styrka: 0.24 }), ackord([659, 988], 0.06, 0.1, 0.16)) }),
  boing: () => ({ in: [['studs', 0.34, 0, { fart: 1.1 }]], ton: () => (sinus(420, 150, 0.12, 0.26), sinus(150, 360, 0.16, 0.2, 0.12), sinus(360, 220, 0.16, 0.1, 0.28)) }),
  portner: () => ({ in: [['sten-rullar', 0.4, 0, { fart: 0.85 }], ['sten-duns', 0.6, 0.8]], annars: () => (brus(1, 340, 0.6), ljud.duns(0.5)), ton: () => (tonen(120, 60, 0.9, { typ: 'sawtooth', styrka: 0.07 }), ackord([523, 659, 784, 1047], 0.25, 0.1)) }),
  kloner: () => ({ in: [['hydraulik', 0.24, 0, { langd: 0.55, fart: 1.2 }]], annars: () => brus(0.4, 1500, 0.1), ton: () => tonen(540, 300, 0.5, { styrka: 0.1 }) }),
  klotag: () => ({ in: [['spak', 0.36, 0, { langd: 0.35, fart: 1.2 }]], annars: () => (brus(0.04, 3000, 0.55), brus(0.04, 2100, 0.45, 0.07)), ton: () => sinus(300, 760, 0.5, 0.16, 0.1) }),
  kloslapp: () => ({ in: [['klick', 0.34], ['plopp', 0.4, 0.03]], annars: () => brus(0.04, 2600, 0.4), ton: () => sinus(640, 210, 0.3, 0.2) }),
  kloklick: () => ({ in: rad('klick', 0.34, [0, 0.09]), annars: () => (brus(0.035, 2900, 0.4), brus(0.035, 2300, 0.35, 0.09)) }),
  kranaker: () => ({ in: [['hydraulik', 0.24, 0, { langd: 0.7 }]], annars: () => [0, 0.16, 0.32, 0.48, 0.66, 0.86].forEach((om) => brus(0.03, 1500, 0.2, om)), ton: () => (tonen(95, 150, 0.7, { typ: 'sawtooth', styrka: 0.05 }), tonen(150, 100, 0.8, { typ: 'sawtooth', styrka: 0.04, om: 0.7 })) }),
  kranframme: () => ({ in: [['ding', 0.4, 0.05, { nr: 1 }]], ton: () => (ljud.duns(0.35), ackord([784, 1047], 0.06, 0.1, 0.12)) }),
  // Sprutan: grädden pruttar fram, och varje klick är en ton högre än den förra.
  spruta: (h) => (h.nr
    ? { in: [['klafs', 0.26, 0.04, { fart: 0.75 }], ['klafs', 0.26, 0.24, { fart: 0.85 }]], annars: () => brus(0.5, 1500, 0.3), ton: () => [0, 0.07, 0.13, 0.2, 0.28, 0.35].forEach((om, i) => tonen(132 + i * 9, 84 + i * 8, 0.07, { typ: 'sawtooth', styrka: 0.1, om })) }
    : { in: [['plopp', 0.34, 0, { fart: 1.25 }]], annars: () => plopp(1.3, 0, 0.16) }),
  sjunker: () => ({ in: [['klafs', 0.2]], annars: () => klafs(0.35), ton: () => sinus(230, 120, 0.26, 0.12) }),
  gradde: (h) => ({ in: [['klafs', 0.42]], annars: () => klafs(0.7), ton: () => (sinus(210, 74, 0.2, 0.2), kling(skala(h.nr ?? 0, 523), 0.08, 0.16)) }),
  hiss: () => ({ in: [['hydraulik', 0.2, 0, { fart: 0.85 }]], annars: () => brus(1.2, 700, 0.14), ton: () => (tonen(130, 320, 1.7, { styrka: 0.1 }), [0, 0.3, 0.6, 0.9, 1.2, 1.5].forEach((om, i) => kling(skala(i, 523), om, 0.07))) }),
  // Degrummet.
  kexskutt: () => ({ in: [['kex', 0.24, 0, { fart: 1.25, langd: 0.25 }], ['tra-duns', 0.3, 0.05]], annars: () => (kras(2), ljud.duns(0.2)), ton: () => tonen(260, 330, 0.08, { styrka: 0.16 }) }),
  kexstannar: () => ({ in: [['tra-duns', 0.5], ['kex', 0.36, 0, { langd: 0.45 }]], annars: () => (kras(4), ljud.duns(0.35)) }),
  kexframme: () => ({ in: [['plums-stor', 0.4, 0, { fart: 1.2, langd: 0.8 }], ['tra-duns', 0.6], ['kex', 0.42, 0.02]], annars: () => (kras(6), ljud.duns(0.6)), ton: () => ackord([523, 659, 784], 0.12) }),
  kexisar: () => ({ in: [['kex', 0.62, 0, { nr: 0 }], ['tra-knak', 0.36]], annars: () => kras(7), ton: () => tonen(420, 200, 0.14, { styrka: 0.2 }) }),
  strike: () => ({ in: [...rad('plopp', 0.46, [0, 0.05, 0.12, 0.2, 0.3], (i) => [0.8, 1.15, 0.95, 1.3, 1.05][i]), ['studs', 0.3, 0.03]], annars: () => ([0, 0.05, 0.09, 0.15, 0.2, 0.27, 0.36].forEach((om, i) => plopp(slumpa(0.8, 1.7), om, 0.22 - i * 0.015)), brus(0.3, 1200, 0.3)), ton: () => ljud.duns(0.4) }),
  plopp: () => ({ in: [['plopp', 0.28, 0, { slump: 0.25 }]], annars: () => plopp(slumpa(0.8, 1.5), 0, 0.14) }),
  mjukduns: () => ({ in: [['klafs', 0.18, 0, { fart: 0.7, slump: 0.15 }]], annars: () => brus(0.14, 500, 0.4), ton: () => sinus(150, 80, 0.14, 0.26) }),
  flottplask: () => ({ in: [['plums-stor', 0.55, 0, { fart: 1.1 }], ['plask', 0.34, 0.04, { fart: 0.9 }]], annars: () => (klafs(1), brus(0.7, 900, 0.35, 0.06)), ton: () => sinus(140, 50, 0.4, 0.36) }),
  krasch: () => ({ in: [['tra-brak', 0.75], ['tra-duns', 0.8], ['kex', 0.6, 0.04, { fart: 0.8 }], ['kex', 0.4, 0.4, { fart: 0.95 }]], annars: () => (brus(0.2, 500, 1), kras(9)), ton: () => (sinus(120, 45, 0.25, 0.7), ackord([523, 659, 784, 1047], 0.3, 0.09)) }),
  sked: () => ({ in: [['tra-knak', 0.36, 0, { fart: 0.8 }], ['tra-duns', 0.36, 0.16]], annars: () => tonen(180, 130, 0.16, { styrka: 0.3 }), ton: () => tonen(130, 190, 0.2, { styrka: 0.16, om: 0.16 }) }),
  spand: () => ({ in: [['gnissel', 0.14, 0, { fart: 0.8, langd: 0.5 }]], ton: () => [0, 0.08, 0.15, 0.21].forEach((om, i) => tonen(190 + i * 40, 215 + i * 45, 0.07, { typ: 'square', styrka: 0.04, om })) }),
  snodd: (h) => ({ in: [['studs', 0.8, 0, { fart: 0.65 }], ['svep', 0.5, 0.05, { fart: 0.8 }]], annars: () => brus(0.3, 1900, 0.3), ton: () => (tonen(82, 60, 0.6, { typ: 'sawtooth', styrka: 0.14 }), tonen(164, 118, 0.45, { styrka: 0.2 }), sinus(240, h.nr ? 1250 : 640, 0.55, 0.28, 0.02)) }),
  matta: () => ({ in: [['svep', 0.34, 0, { fart: 0.55 }], ...rad('tra-duns', 0.28, RULLAR, (i) => 0.85 + i * 0.05)], annars: () => brus(1.3, 520, 0.6), ton: () => RULLAR.forEach((om, i) => tonen(120 + i * 16, 95 + i * 14, 0.12, { styrka: 0.14, om })) }),
  mattan: () => ({ in: [['glitter', 0.24, 0.1]], ton: () => (ljud.duns(0.55, 'tra-duns'), ackord([523, 659, 784], 0.08)) }),
  degpuff: () => ({ in: [['klafs', 0.4, 0, { fart: 0.75 }], ['bubblor', 0.2, 0.15]], annars: () => (klafs(0.6), brus(0.4, 420, 0.4, 0.1)), ton: () => sinus(170, 96, 0.4, 0.26, 0.05) }),
  jast: () => ({ in: [['bubblor', 0.36, 0.1, { fart: 0.8 }], ['bubblor', 0.36, 0.55], ['bubblor', 0.36, 1, { fart: 1.2 }]], annars: () => [0.1, 0.35, 0.55, 0.8, 1, 1.25, 1.45].forEach((om, i) => plopp(0.7 + i * 0.12, om, 0.16)), ton: () => tonen(92, 240, 1.6, { styrka: 0.18 }) }),
  // Supertricket: ett dovt tryck, ett sus och en treklang som far uppåt.
  super: () => ({ in: [['svep', 0.6, 0, { fart: 0.7 }], ['glitter', 0.16, 0.12]], annars: () => (brus(0.5, 1300, 0.55), brus(0.7, 4200, 0.2, 0.06)), ton: () => (sinus(74, 38, 0.6, 0.56), [392, 523, 659, 1047].forEach((q, i) => tonen(q, q * 1.02, 0.42, { styrka: 0.17, om: 0.03 + i * 0.045 }))) }),
  // Degmaskinen. Hickan är ett klunk och ett litet gnyende uppåt genom hela magen.
  hick: () => ({ in: [['hicka', 0.7, 0, { fart: 0.62 }], ['klunk', 0.4, 0.05, { fart: 0.62, langd: 0.6 }], ['bubblor', 0.2, 0.36, { fart: 0.8 }]], annars: () => (brus(0.12, 1100, 0.4, 0.02), tonen(170, 640, 0.09, { typ: 'square', styrka: 0.11 }), tonen(560, 250, 0.09, { typ: 'square', styrka: 0.07, om: 0.1 }), [0.34, 0.46].forEach((om) => plopp(0.6, om, 0.14))), ton: () => sinus(120, 54, 0.3, 0.42) }),
  degplask: () => ({ in: [['klafs', 0.4, 0, { fart: 0.85, slump: 0.15 }]], annars: () => klafs(slumpa(0.7, 1)), ton: () => sinus(210, 74, 0.2, 0.22) }),
  traff: () => ({ in: [['klafs', 0.65]], annars: () => klafs(1.1), ton: () => tonen(500, 260, 0.22, { styrka: 0.14, om: 0.1 }) }),
  lockar: (h) => ({ in: [['plopp', 0.34, 0, { fart: 0.8 + (h.nr ?? 0) * 0.07 }]], ton: () => sinus(skala(h.nr ?? 0, 330), skala(h.nr ?? 0, 330) * 1.9, 0.24, 0.24) }),
  miss: () => ({ in: [['sten-duns', 0.75], ['klafs', 0.6, 0.02]], annars: () => (brus(0.2, 500, 0.8), klafs(1, 0.02)), ton: () => (sinus(120, 45, 0.25, 0.6), sinus(300, 560, 0.24, 0.16, 0.2)) }),
  splat: () => ({ in: [['klafs', 0.75, 0, { fart: 0.8 }], ['studs', 0.26, 0.12]], annars: () => klafs(1.3), ton: () => (ljud.duns(0.4, 'klafs'), sinus(180, 420, 0.12, 0.18, 0.16)) }),
  snord: () => ({ in: [['klafs', 0.55], ['klafs', 0.34, 0.14, { fart: 1.2 }]], annars: () => klafs(1), ton: () => [0, 0.09, 0.17, 0.24].forEach((om, i) => sinus(300 + i * 70, 460 + i * 90, 0.12, 0.2, om)) }),
  lossnar: () => ({ in: [['plopp', 0.7, 0, { fart: 0.8 }]], annars: () => brus(0.06, 1500, 0.3), ton: () => sinus(200, 700, 0.1, 0.24) }),
  lyfter: () => ({ in: [['svep', 0.4, 0.05, { fart: 0.65 }]], ton: () => (sinus(220, 900, 0.62, 0.22), tonen(110, 190, 0.6, { styrka: 0.16 })) }),
  rycker: () => ({ in: [['gnissel', 0.13, 0, { fart: 1.2, langd: 0.3 }]], ton: () => (tonen(150, 210, 0.16, { typ: 'sawtooth', styrka: 0.09 }), sinus(420, 300, 0.16, 0.14, 0.1)) }),
  // För varje arm som sitter blir ackordet en ton längre.
  fast: (_h, fasta) => ({ in: [['klafs', 0.4], ['lucka', 0.5, 0.02, { langd: 0.4 }], ['ding', 0.4, 0.1, { nr: 0, fart: 0.86 + fasta * 0.1, slump: 0 }], ['anga', 0.24, 0.35]], annars: () => brus(0.05, 1900, 0.5), ton: () => (tonen(210, 200, 0.1, { styrka: 0.3 }), ackord([523, 659, 784, 1047, 1319].slice(0, fasta + 1), 0.1, 0.09, 0.17)) }),
  redo: () => ({ in: [['anga', 0.4, 0, { fart: 0.85 }], ['glitter', 0.24, 0.35], ['ding', 0.34, 0.9, { nr: 1 }]], ton: () => ackord([523, 659, 784, 1047, 1319, 1568], 0.35, 0.1, 0.15) }),
  skramlar: () => ({ in: [...rad('skal-duns', 0.2, [0, 0.13, 0.27], (i) => 1.5 + i * 0.12), ['klick', 0.26, 0.07], ['klick', 0.22, 0.2]], annars: () => [0, 0.06, 0.13, 0.19, 0.27].forEach((om) => (brus(0.03, slumpa(2200, 4200), 0.34, om), tonen(slumpa(500, 800), 420, 0.05, { typ: 'square', styrka: 0.04, om }))) }),
  mullrar: () => ({ in: [...rad('sten-rullar', 0.36, [0, 0.65, 1.3], (i) => 0.75 + i * 0.12), ...rad('bubblor', 0.36, [0.3, 0.75, 1.15, 1.5], (i) => 0.7 + i * 0.15), ...rad('anga', 0.34, [0.9, 1.4], (i) => 0.85 + i * 0.2)], annars: () => [0.2, 0.5, 0.75, 0.98, 1.18, 1.36, 1.52, 1.66, 1.78, 1.88].forEach((om, i) => plopp(0.55 + i * 0.09, om, 0.18)), ton: () => (ljud.duns(0.5), ljud.mullra(2.1, 1.1), tonen(70, 190, 2, { typ: 'sawtooth', styrka: 0.1 })) }),
  // En liten rap i halv fart blir en jättes. Tre efter varandra, där den mittersta är djupast.
  rap: () => ({ in: [['rap', 0.85, 0, { fart: 0.52, slump: 0 }], ['rap', 1, 0.62, { fart: 0.4, slump: 0 }], ['rap', 0.6, 1.62, { fart: 0.6, slump: 0 }], ['bubblor', 0.34, 1.9, { fart: 0.75 }], ['klafs', 0.3, 2.2]], ton: rapmage }),
  regn: () => ({ in: [['glitter', 0.3], ['glitter', 0.26, 1.2], ['grus', 0.26, 0.15, { fart: 1.6 }], ['grus', 0.22, 0.9, { fart: 1.7 }]], ton: () => { for (let i = 0; i < 26; i++) kling(skala(Math.floor(Math.random() * 9), 784), i * 0.09 + Math.random() * 0.07, 0.08 + Math.random() * 0.07); } }),
  lugn: () => ({ in: [['svep', 0.2, 0, { fart: 0.5 }]], annars: () => brus(0.9, 900, 0.18), ton: () => (tonen(290, 200, 0.9, { styrka: 0.16 }), ackord([392, 523, 659, 784], 0.5, 0.16, 0.12)) }),
  // Chokladkanan: händerna sträcker sig ner och lyfter, och för varje ton är de lite högre upp.
  handerna: () => ({ in: [['hydraulik', 0.22, 0, { fart: 0.9 }], ['glitter', 0.24, 0.5], ['klafs', 0.2, 1.4, { fart: 0.75 }]], annars: () => (brus(0.9, 700, 0.14), ljud.duns(0.2)), ton: () => ackord([392, 523, 659], 0.5, 0.12, 0.13) }),
  lyftet: () => ({ in: [['hydraulik', 0.24, 0, { fart: 0.75 }], ['svep', 0.2, 0.3, { fart: 0.5 }]], annars: () => brus(2.4, 640, 0.14), ton: () => (tonen(110, 330, 2.8, { styrka: 0.1 }), Array.from({ length: 9 }, (_, i) => kling(skala(i, 392), 0.2 + i * 0.3, 0.09))) }),
  kanplask: (h) => ({ in: [[h.nr ? 'plums-stor' : 'plums-liten', 0.44, 0, { fart: 0.9, langd: 0.8 }], ['bubblor', 0.24, 0.1]], annars: () => klafs(1), ton: () => sinus(300, 90, 0.26, 0.24) }),
  // Repet spänns, hjulen knarrar och kexet fälls upp. Öppet är en ton uppåt, stängt en duns.
  taget: () => ({ in: [['rep-knak', 0.4, 0, { langd: 0.6 }], ['spak', 0.24, 0.03, { langd: 0.3, fart: 1.15 }]], annars: () => (brus(0.05, 2300, 0.4), tonen(170, 230, 0.2, { typ: 'sawtooth', styrka: 0.05 })), ton: () => sinus(260, 390, 0.16, 0.16) }),
  lucka: (h) => ({ in: [['tra-knak', 0.34, 0, { fart: 1.2 }], ['kex', 0.24, 0.05, { langd: 0.3 }]], annars: () => (kras(3), brus(0.12, 1200, 0.3)), ton: () => ackord([skala(h.nr ?? 0, 523), skala((h.nr ?? 0) + 2, 523)], 0.08, 0.1, 0.14) }),
  luckfall: () => ({ in: [['tra-duns', 0.36], ['klafs', 0.24, 0.02, { fart: 0.8 }]], annars: () => (ljud.duns(0.25), kras(2, 0.02)) }),
  // Marshmallowen ger efter och skjuter tillbaka.
  kanstuds: () => ({ in: [['studs', 0.5, 0, { fart: 0.9 }], ['klafs', 0.24, 0, { fart: 0.8 }]], annars: () => brus(0.2, 800, 0.4), ton: () => (sinus(330, 110, 0.14, 0.26), sinus(110, 420, 0.22, 0.24, 0.13)) }),
  sjoplums: () => ({ in: [['plums-stor', 0.6, 0, { fart: 0.85 }], ['bubblor', 0.34, 0.2, { fart: 0.8 }]], annars: () => (klafs(1.2), brus(0.6, 700, 0.35, 0.08)), ton: () => sinus(260, 60, 0.4, 0.32) }),
  // Skallet far genom röret, och det hårda godiset spricker i tusen bitar.
  kantratt: () => ({ in: [['skall-liten', 0.3, 0.08, { fart: 0.94, dovt: 1100 }], ['skall-liten', 0.16, 0.2, { fart: 0.88, dovt: 700 }]], ton: () => ([0, 0.08, 0.15].forEach((om, i) => tonen(392 + i * 65, 420 + i * 70, 0.09, { typ: 'square', styrka: 0.07, om })), sinus(784, 1174, 0.16, 0.12, 0.08)) }),
  sprack: () => ({ in: [['is-knak', 0.6, 0, { fart: 1.25, langd: 0.6 }], ['is-klirr', 0.46, 0.04], ['glitter', 0.3, 0.12]], annars: () => { for (let i = 0; i < 9; i++) brus(0.03, slumpa(3600, 7000), 0.45, i * 0.03); }, ton: () => ackord([1047, 1319, 1568, 2093], 0.05, 0.06, 0.13) }),
  // Tre lampor räknar in, och på den fjärde är det nu.
  trumma: (h) => ({ in: [['plopp', h.nr === 3 ? 0.5 : 0.36, 0, { fart: 0.75 + (h.nr ?? 0) * 0.12, slump: 0 }]], annars: () => plopp(0.7 + (h.nr ?? 0) * 0.15, 0, 0.18), ton: () => (h.nr === 3 ? ackord([784, 1047, 1319], 0, 0.02, 0.17) : kling([523, 587, 659][h.nr ?? 0] ?? 523, 0, 0.18)) }),
  // Första gången hoppar proppen ut en bit, andra gången far den all världens väg.
  proppen: () => ({ in: [['plopp', 0.8, 0, { fart: 0.62, slump: 0 }], ['anga', 0.3, 0.06, { fart: 0.9 }], ['bubblor', 0.4, 0.15]], annars: () => (brus(0.1, 900, 0.7), brus(0.6, 2400, 0.2, 0.08)), ton: () => (sinus(140, 420, 0.16, 0.4), ackord([523, 659, 784], 0.14, 0.09, 0.16)) }),
  poff: () => ({ in: [['plopp', 1, 0, { fart: 0.45, slump: 0 }], ['plums-stor', 0.7, 0.05, { fart: 0.8 }], ['svep', 0.55, 0.1, { fart: 0.6 }], ['glitter', 0.34, 0.35]], annars: () => (brus(0.16, 600, 1), brus(1, 1300, 0.45, 0.08)), ton: () => (sinus(90, 620, 0.22, 0.5), ackord([523, 659, 784, 1047, 1319, 1568], 0.18, 0.08, 0.16)) }),
  // Sockerklibbet: tassarna sjunker i med ett klafs, trådarna knarrar när någon drar, och loss går det med ett plopp.
  fastnar: (h) => ({ in: [['klafs', h.nr ? 0.6 : 0.42, 0, { fart: 0.62 }], ['bubblor', 0.2, 0.1, { fart: 0.8, langd: 0.5 }]], annars: () => (klafs(h.nr ? 1.2 : 0.8), brus(0.3, 420, 0.3, 0.08)), ton: () => (sinus(330, 130, 0.3, 0.26), sinus(150, 120, 0.3, 0.16, 0.26)) }),
  stracks: () => ({ in: [['rep-knak', 0.24, 0, { fart: 1.3, langd: 0.4 }], ['klafs', 0.16, 0.05, { fart: 1.3 }]], annars: () => brus(0.12, 1100, 0.2), ton: () => (sinus(170, 330, 0.2, 0.18), sinus(330, 190, 0.18, 0.12, 0.2)) }),
  // Skallet gör sockret hårt, och så spricker det runt tassarna.
  karamell: () => ({ in: [['is-knak', 0.42, 0, { fart: 1.5, langd: 0.4 }], ['is-klirr', 0.3, 0.08]], annars: () => { for (let i = 0; i < 6; i++) brus(0.03, slumpa(3600, 7000), 0.4, i * 0.03); }, ton: () => ackord([784, 1047, 1319], 0.04, 0.05, 0.13) }),
  slapper: () => ({ in: [['plopp', 1, 0, { fart: 0.62, slump: 0 }], ['svep', 0.3, 0.05], ['klafs', 0.24, 0.02, { fart: 1.2 }]], annars: () => (brus(0.08, 1200, 0.6), brus(0.2, 1500, 0.2, 0.05)), ton: () => (sinus(150, 880, 0.2, 0.36), kling(1047, 0.16, 0.12)) }),
  smalter: () => ({ in: [['bubblor', 0.36, 0, { fart: 0.75 }], ['klafs', 0.3, 0.12, { fart: 0.8 }]], annars: () => (klafs(0.7), brus(0.5, 500, 0.3, 0.05)), ton: () => sinus(260, 120, 0.4, 0.22) }),
  // Hela floden stelnar, från den ena sidan till den andra.
  stelnar: () => ({ in: [['is-knak', 0.6, 0, { fart: 0.85 }], ['is-knak', 0.36, 0.4, { fart: 1.2, langd: 0.5 }], ['is-klirr', 0.42, 0.3], ['glitter', 0.3, 0.55]], annars: () => { for (let i = 0; i < 14; i++) brus(0.03, slumpa(2600, 7000), 0.4, i * 0.05); }, ton: () => ackord([523, 659, 784, 1047, 1319], 0.15, 0.1, 0.15) }),
  // Sockerruset: repet knarrar när karamellen hissas, och sedan slår den ner så att sockret stänker.
  hissas: () => ({ in: [['rep-knak', 0.36, 0, { fart: 0.9, langd: 0.8 }], ['spak', 0.2, 0, { langd: 0.3, fart: 0.9 }]], annars: () => [0, 0.16, 0.31, 0.45, 0.58, 0.7].forEach((om) => brus(0.03, 1500, 0.24, om)), ton: () => tonen(120, 290, 0.85, { typ: 'sawtooth', styrka: 0.05 }) }),
  // Krafterna i godiset: vågen sjunker, luckan glider upp, kuddarna pyser och brädan smäller.
  vag: (h) => ({ in: [['sten-duns', h.nr ? 0.5 : 0.2, 0, { fart: h.nr ? 1.1 : 1.4 }]], annars: () => ljud.duns(h.nr ? 0.35 : 0.18), ton: () => sinus(h.nr ? 196 : 262, h.nr ? 131 : 330, 0.2, 0.2) }),
  halet: (h) => ({ in: [['svep', 0.26, 0, { fart: h.nr ? 1.1 : 0.9 }]], annars: () => brus(0.12, 1600, 0.25), ton: () => sinus(h.nr ? 330 : 494, h.nr ? 523 : 330, 0.16, 0.14) }),
  grindupp: () => ({ in: [['tra-knak', 0.3], ['hydraulik', 0.2, 0.05, { langd: 0.8, fart: 1.2 }]], annars: () => brus(0.3, 900, 0.3), ton: () => tonen(130, 262, 0.7, { styrka: 0.1 }) }),
  grinduppe: () => ({ in: [['tra-duns', 0.4], ['glitter', 0.24, 0.05]], annars: () => ljud.duns(0.3), ton: () => ackord([523, 659, 784, 1047], 0.04, 0.09, 0.15) }),
  // Varje tryck är en ton högre än det förra.
  pumpar: (h) => ({ in: [['studs', 0.42, 0, { fart: 0.8 + (h.nr ?? 0) * 0.05 }], ['svep', 0.2, 0.06]], annars: () => brus(0.18, 1100, 0.4), ton: () => { const q = [262, 294, 330, 392, 440, 523, 587, 659][Math.min(7, h.nr ?? 0)]; sinus(q * 0.75, q * 1.5, 0.2, 0.24); } }),
  pyser: () => ({ in: [['svep', 0.18, 0, { fart: 0.6 }]], annars: () => brus(0.25, 2400, 0.18), ton: () => sinus(300, 150, 0.26, 0.12) }),
  bubblalyfter: () => ({ in: [['studs', 0.3, 0, { fart: 0.6 }], ['svep', 0.26, 0.1, { fart: 0.6 }]], annars: () => brus(0.4, 700, 0.3), ton: () => (sinus(196, 784, 1, 0.16), ackord([392, 523, 659], 0.5, 0.12, 0.1)) }),
  brada: (h) => ({ in: [['tra-duns', 0.6, 0, { fart: h.nr ? 1.05 : 0.8 }], ...(h.nr ? [['svep', 0.34, 0.06]] as Rad[] : [])], annars: () => ljud.duns(0.45), ton: () => (h.nr ? sinus(220, 1047, 0.5, 0.22, 0.04) : sinus(180, 98, 0.2, 0.22)) }),
  hink: () => ({ in: [['skal-duns', 0.5, 0, { fart: 1.1 }]], annars: () => ljud.duns(0.35), ton: () => ackord([659, 784], 0.02, 0.08, 0.14) }),
  hammaren: (h) => ({ in: [['sten-duns', h.nr ? 0.8 : 0.66, 0, { fart: h.nr ? 0.85 : 1 }], ['tra-duns', 0.5, 0.01]], annars: () => (brus(0.18, 480, 0.9), ljud.duns(0.4)), ton: () => sinus(h.nr ? 105 : 130, 44, 0.26, 0.6) }),
  // Sprickorna är en fråga, två toner uppåt, och skallet är svaret.
  krack: () => ({ in: [['is-knak', 0.6, 0.03, { fart: 1.15, langd: 0.6 }]], annars: () => { for (let i = 0; i < 6; i++) brus(0.03, slumpa(2600, 5200), 0.45, 0.03 + i * 0.03); }, ton: () => (kling(659, 0.1, 0.2), kling(988, 0.28, 0.24)) }),
  krossas: (h) => ({ in: [['is-klirr', 0.46, 0.02], ['grus', h.nr ? 0.46 : 0.34, 0.03, { fart: 1.5, langd: 0.7 }], ['glitter', 0.24, 0.12]], annars: () => { for (let i = 0; i < 10; i++) brus(0.03, slumpa(3000, 7000), 0.4, i * 0.03); }, ton: () => ackord(h.nr ? [784, 988, 1175, 1568] : [784, 1175], 0.06, 0.06, 0.14) }),
  fatet: () => ({ in: [['skal-duns', 0.26, 0, { fart: 1.5 }]], annars: () => brus(0.03, 3400, 0.4), ton: () => (kling(1319, 0, 0.13), kling(1319, 0.11, 0.06)) }),
  mums: () => ({ in: [['mums', 0.7, 0, { fart: 1.1 }], ['kex', 0.2, 0, { fart: 1.4, langd: 0.3 }]], annars: () => (kras(3), kras(2, 0.2)) }),
  // Nu bär det av: en skala i full fart uppåt. När ruset är slut går luften ur.
  rus: () => ({ in: [['svep', 0.5, 0, { fart: 1.2 }], ['glitter', 0.34, 0.04]], annars: () => brus(0.4, 2600, 0.3), ton: () => [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568].forEach((q, i) => tonen(q, q * 1.04, 0.09, { typ: 'square', styrka: 0.045, om: i * 0.045 })) }),
  pust: () => ({ in: [['svep', 0.2, 0, { fart: 0.6 }]], annars: () => brus(0.4, 900, 0.2), ton: () => tonen(720, 250, 0.45, { styrka: 0.13 }) }),
  dropp: () => ({ in: [['klafs', 0.2, 0, { fart: 1.25, slump: 0.1 }]], annars: () => klafs(0.4), ton: () => sinus(420, 170, 0.12, 0.13) }),
  // Bron knakar till när den första tassen kommer, och sedan far rånen ner ett efter ett.
  knakar: () => ({ in: [['tra-knak', 0.5, 0, { fart: 1.1 }], ['kex', 0.3, 0.1, { fart: 0.85 }]], annars: () => kras(4), ton: () => tonen(240, 330, 0.3, { styrka: 0.12 }) }),
  ran: (h) => ({ in: [['kex', 0.4, 0, { fart: 0.95 + ((h.nr ?? 0) % 3) * 0.12, langd: 0.35 }], ['plopp', 0.26, 0.3, { fart: 0.7 }]], annars: () => (kras(3), plopp(0.6, 0.3, 0.12)), ton: () => sinus(skala(8 - ((h.nr ?? 0) % 9), 262), skala(8 - ((h.nr ?? 0) % 9), 131), 0.2, 0.14) }),
  ranlagg: (h) => ({ in: [['tra-duns', 0.14, 0, { fart: 1.5 }]], annars: () => brus(0.03, 1800, 0.2), ton: () => kling(skala(h.nr ?? 0, 392), 0, 0.07) }),
  ranklar: () => ({ in: [['glitter', 0.32]], ton: () => ackord([523, 659, 784, 1047, 1319], 0, 0.08, 0.17) }),
  // Benens gömställen, hyssen och lastporten.
  klonk: () => ({ in: [['skopa', 0.3, 0, { fart: 1.35, langd: 0.4 }]], annars: () => brus(0.04, 1700, 0.4), ton: () => (tonen(270, 250, 0.16, { styrka: 0.24 }), tonen(540, 520, 0.1, { styrka: 0.1, om: 0.02 })) }),
  kran: () => ({ in: [['gnissel', 0.16, 0, { fart: 1.3, langd: 0.35 }], ['anga', 0.3, 0.2, { fart: 1.15 }]], annars: () => brus(0.5, 2600, 0.2, 0.1), ton: () => (tonen(620, 840, 0.14, { styrka: 0.06 }), tonen(720, 940, 0.12, { styrka: 0.05, om: 0.16 })) }),
  benut: () => ({ in: [['plopp', 0.9, 0, { fart: 0.7 }], ['glitter', 0.22, 0.14]], annars: () => brus(0.2, 1500, 0.4), ton: () => (sinus(180, 900, 0.14, 0.34), ackord([784, 988, 1319], 0.12)) }),
  krok: () => ({ in: [['spak', 0.3, 0, { langd: 0.5 }]], annars: () => brus(0.05, 1900, 0.35), ton: () => (tonen(230, 160, 0.5, { styrka: 0.14 }), tonen(180, 235, 0.3, { styrka: 0.08, om: 0.4 })) }),
  lock: () => ({ in: [['skal-duns', 0.34, 0, { fart: 1.3 }]], annars: () => brus(0.05, 3100, 0.5), ton: () => (kling(410, 0, 0.18), kling(610, 0.04, 0.1)) }),
  // Grytan med godis: ett skutt över kanten, tassar som gräver bland karamellerna, och ett skutt ut igen.
  grytan: () => ({ in: [['svep', 0.3, 0, { fart: 1.1 }]], annars: () => brus(0.12, 1700, 0.2), ton: () => sinus(300, 620, 0.2, 0.18) }),
  rotar: () => ({ in: [['grus', 0.4, 0, { fart: 1.35 }], ...rad('klick', 0.2, [0.08, 0.2, 0.31, 0.45, 0.6], (i) => 1.2 + (i % 3) * 0.2), ['skaka', 0.3, 0.1]], annars: () => [0, 0.08, 0.17, 0.27, 0.36, 0.47, 0.58].forEach((om, i) => brus(0.05, 2600 + (i % 3) * 900, 0.3, om)), ton: () => [0, 0.14, 0.29, 0.45].forEach((om, i) => kling(skala(i + 2, 784), om, 0.05)) }),
  urgrytan: () => ({ in: [['studs', 0.36, 0, { fart: 1.15 }], ['svep', 0.26, 0.05]], annars: () => plopp(0.8, 0, 0.2), ton: () => sinus(260, 880, 0.3, 0.2) }),
  ton: (h) => ({ in: [['klick', 0.2]], ton: () => { const q = [262, 294, 330, 392, 440, 523, 587][(h.nr ?? 0) % 7]; for (const [k, s] of [[1, 0.12], [2, 0.07], [3, 0.035]]) tonen(q * k, q * k, 0.75, { typ: k === 1 ? 'triangle' : 'sine', styrka: s * 1.6 }); } }),
  bubbla: () => ({ in: [['plopp', 1, 0, { fart: 0.75 }], ['klafs', 0.5, 0.05]], annars: () => (brus(0.05, 3600, 0.9), klafs(0.8, 0.05)), ton: () => sinus(520, 90, 0.18, 0.42) }),
  snoluft: () => ({ in: [['svep', 0.26, 0, { fart: 0.45 }], ['svep', 0.22, 0.6, { fart: 0.4 }], ['is-klirr', 0.26, 0.8]], ton: () => (brus(2.6, 620, 0.5), brus(1.8, 1500, 0.22, 0.5), sinus(420, 640, 1.2, 0.03, 0.2), ackord([1047, 1319, 1568, 2093], 0.6, 0.2, 0.08)) }),
};

/** Det som går runt hörs så länge det rör sig, starkast nära: banden, kugghjulen i lyften och kranen, och vinden i lastporten. */
export function slingor(vy: Varldsvy, f: Fabriken) {
  const { lopband, skopor, klo, press, kanan } = f, port = f.data.port, { sjo } = kanan.d;
  vy.uppdatera.push(() => {
    // I filmen är det bandet genom luckan som hörs, se `fabriksankomst.ts`.
    if (vy.film) return;
    const [a, b] = vy.v.hundar, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, nara = (dx: number, dz: number, r: number) => Math.max(0, 1 - Math.hypot(dx - x, dz - z) / r);
    let band = 0, fart = 1, kugg = 0, varv = 1;
    const till = (s: number, v: number) => s > band && ((band = s), (fart = 0.75 + 0.3 * Math.min(1.6, v))), hjul = (s: number, v: number) => s > kugg && ((kugg = s), (varv = v));
    for (const { b: q, fart: v } of f.band.lage) { const k = Math.min(1, Math.abs(v) / 2.2); till(nara(q.x, Math.max(q.till[0], Math.min(q.fran[0], z)), 15) * k, k); }
    till(nara(lopband.d.x, lopband.d.z, 15) * Math.min(1, lopband.fart / 3), lopband.fart / 5);
    hjul(nara(skopor.d.x, skopor.d.z, 15) * Math.min(1, Math.abs(skopor.fart) / 1.2), 0.7 + 0.35 * Math.min(1.4, Math.abs(skopor.fart)));
    hjul(nara(klo.plats[0], klo.plats[2], 18) * Math.min(1, klo.kula.fart / 2), 0.9);
    hjul(press.snurrar ? nara(press.d.bord.x, press.d.bord.z, 14) * 0.7 : 0, 1.25);
    runt('band', band * 0.24, fart, 0.25);
    runt('kugg', kugg * 0.24, varv, 0.2);
    // Chokladen rinner tjockt och långsamt, starkast i rännorna och i virveln.
    const rinner = kanan.fas === 'stilla' ? 0 : kanan.fas === 'klar' ? nara(sjo.x, sjo.z, 24) * 0.5 : kanan.fas === 'aker' || kanan.fas === 'virvlar' ? 1 : 0.6;
    runt('fors', rinner * 0.17, kanan.fas === 'aker' ? 0.55 : 0.42, 0.4);
    runt('miljo-vind', nara(port.x, port.z - 4, 26) * (0.05 + 0.13 * f.porten.oppen), 1, 0.8);
  });
}

/** Moln av smått som far ut: färg, antal och kraft. */
const MOLN: Partial<Record<string, readonly [farg: string, antal: number, kraft: number]>> = {
  landar: ['#fff6ea', 5, 2], over: ['#ffd257', 10, 4], korgupp: ['#ffd257', 10, 4], pod: ['#eafcff', 10, 3], podframme: ['#eafcff', 12, 3.5],
  press: ['#ffe3ea', 22, 5], iporten: ['#ffd257', 16, 5], boing: ['#ffffff', 6, 3], portner: ['#ffd257', 26, 6], kloslapp: ['#ffffff', 6, 2.5], gradde: ['#fffaf0', 14, 4], kranframme: ['#ffd257', 10, 4],
  kexskutt: ['#e2aa66', 7, 2.6], kexstannar: ['#e2aa66', 16, 4], kexframme: ['#e2aa66', 24, 5], kexisar: ['#e2aa66', 18, 4.5], strike: ['#ffffff', 20, 6], mjukduns: ['#ffffff', 5, 2], flottplask: ['#8a5537', 22, 6], krasch: ['#e2aa66', 30, 7],
  sked: ['#ffffff', 6, 2.5], snodd: ['#ffd9e2', 14, 6], mattan: ['#ffd257', 14, 4], degpuff: ['#fff0cf', 10, 3], degplask: ['#fff0cf', 9, 3.4], traff: ['#fff6dd', 18, 5], skakar: ['#fff6dd', 20, 6], miss: ['#fff0cf', 16, 5], splat: ['#fff0cf', 18, 5], snord: ['#fff0cf', 14, 4],
  balgen: ['#fff6ea', 4, 2], ballongpoff: ['#ff8fb4', 24, 6], ballongklar: ['#ffd257', 20, 5], plattan: ['#fff6ea', 8, 3], igenom: ['#ffd257', 14, 4], luckduns: ['#e2aa66', 12, 3.5], lakgrind: ['#ffd257', 14, 4], snoretav: ['#fff3dc', 8, 3.5], popcorn: ['#fffaf0', 22, 7], puffar: ['#fffaf0', 7, 3], tutar: ['#ffffff', 16, 4.5], rannanere: ['#fff6ea', 8, 3], kullen: ['#ffd257', 20, 5],
  vag: ['#fff6ea', 5, 2], grinduppe: ['#ffd257', 18, 5], pumpar: ['#ffb7d6', 8, 3.5], pyser: ['#ffffff', 5, 2], bubblalyfter: ['#ffb7d6', 14, 4], brada: ['#fff6ea', 10, 4], hink: ['#ffd257', 10, 4],
  hammaren: ['#fff6ea', 8, 4], krack: ['#ffd257', 8, 4], krossas: ['#ffffff', 20, 6], fatet: ['#ffffff', 4, 2], mums: ['#ffffff', 5, 1.8], pust: ['#ffffff', 6, 2], dropp: ['#ff86b6', 4, 2], ran: ['#e2aa66', 7, 3], ranlagg: ['#e2aa66', 3, 2], ranklar: ['#ffd257', 22, 6],
  fastnar: ['#ff86b6', 6, 2.6], karamell: ['#ffd9e8', 9, 4], slapper: ['#ff86b6', 14, 5], smalter: ['#ff86b6', 12, 3], stelnar: ['#ffe9f2', 26, 6],
  kanplask: ['#6b3a20', 18, 5], taget: ['#fff3d6', 6, 2.5], lucka: ['#e2aa66', 8, 3], luckfall: ['#6b3a20', 8, 3], kanstuds: ['#ffd9e2', 10, 3.5], sjoplums: ['#6b3a20', 24, 5.5], proppen: ['#6b3a20', 18, 5], poff: ['#8a5537', 30, 8],
  lossnar: ['#fff0cf', 8, 3], fast: ['#ffd257', 22, 6], redo: ['#ffd257', 26, 7], super: ['#fff2b8', 20, 6], benut: ['#ffd257', 14, 5], bubbla: ['#ff8fb4', 26, 7], rotar: ['#ffd257', 12, 4], urgrytan: ['#ff8fab', 12, 4], snoluft: ['#ffffff', 26, 6], lock: ['#ffd257', 8, 3],
};
/** Så mycket skakar kameran. */
const STOT: Partial<Record<string, number>> = { ballongpoff: 0.35, popcorn: 0.35, tutar: 0.2, luckduns: 0.3, press: 0.8, krasch: 1.2, super: 0.45, miss: 0.7, splat: 0.4, hick: 0.3, rap: 1.6, redo: 0.4, kexframme: 0.5, strike: 0.35, sprack: 0.25, sjoplums: 0.25, proppen: 0.5, poff: 1.3, stelnar: 0.3, slapper: 0.15, hammaren: 0.4, krossas: 0.25 };

/** Körs för varje händelse i fabriken. ring är supertrickets ring, den som byggs med banan. */
export function fabrikshandelse(vy: Vy, h: Handelse, ring: Superring | null) {
  if (!h.typ.startsWith('fabrik:') || !vy.varld) return;
  const typ = h.typ.slice(7), m = MOLN[typ], s = STOT[typ];
  const later = LJUD[typ]?.(h, fabrik(vy.varld.v).maskin.armar.filter((q) => q.lage === 'fast').length), [a, b] = vy.varld.v.hundar;
  // Ljudet kommer från det håll där det händer.
  if (later) spelaLater(later, (h.x - (a.x + b.x) / 2) / 12);
  if (typ === 'plums' || typ === 'skum') plumset(vy, h);
  else if (m) {
    const kladd = typ === 'skakar' && h.hund !== undefined ? KLADD[fabrik(vy.varld.v).kladd[h.hund].vad] : m[0];
    vy.varld.puff(h.x, h.y + (typ === 'skakar' ? 0.4 : 0.25), h.z, kladd, m[1], m[2]);
  }
  if (s) vy.stot(s);
  if (typ === 'super') ring?.borja(h.x, Math.max(0, h.y - 0.5) + 0.07, h.z);
}
/** Någon ramlar i: en krona åt sidorna och en stråle rakt upp, i samma färg som det hunden landar i. Det rosa skummet stänker vitt, annars syns det inte. */
function plumset(vy: Vy, h: Handelse) {
  const i = fabrik(vy.varld!.v).data.bad.find((b) => h.z < b.fran && h.z > b.till)?.vad ?? 'skum', [mork, ljus] = STANK[i];
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 2 * Math.PI, ut = 2.3 + (k % 3) * 0.5;
    vy.varld!.kasta(h.x + Math.sin(a) * 0.4, h.y + 0.2, h.z + Math.cos(a) * 0.4, Math.sin(a) * ut, 3.6 + (k % 2) * 1.3, Math.cos(a) * ut, k % 3 ? mork : ljus, 1 + (k % 4) * 0.18);
  }
  for (let k = 0; k < 6; k++) vy.varld!.kasta(h.x, h.y + 0.2, h.z, Math.sin(k * 2.4) * 0.7, 4.6 + k * 0.5, Math.cos(k * 2.4) * 0.7, k % 2 ? ljus : mork, 1.35 - k * 0.1);
}
const STANK: Record<string, readonly [string, string]> = { choklad: ['#8f5a38', '#d6a47a'], deg: ['#f3dcae', '#fff6e0'], skum: ['#ffffff', '#ff9dbb'] };
const KLADD: Record<string, string> = { deg: '#fff0cf', choklad: '#8a5537', gradde: '#fffaf0', tuggummi: '#ff8fb4', socker: '#ff5c9e' };
