import { iDjungeln } from '../../regler/djungeln';
import type { Handelse, Varld } from '../../regler/varld';
import { type Later, spelaLater } from '../handelseljud';
import { runt, spela } from '../inspelat';
import { brus, ljud, tonen } from '../ljud';
import { BORTOM, DJUNGEL, KLIPPA, RAVIN, SVAMPARNA } from '../../varldar/djungeln';
import type { Underlag } from '../underlag';
import type { Varldsvy } from '../varldsvy';
import { klam, mjuk } from './del';

/**
 * Ljuden i djungeln. Instrumentet är ett trästavsspel: runda, korta slag i C-dur, samma tonart som musiken.
 * De stora djuren brummar mjukt, de små piper, och lavan och marken är dova.
 */
const glid = (fran: number, till: number, langd: number, styrka = 0.16, om = 0, typ: OscillatorType = 'sine') => tonen(fran, till, langd, { typ, styrka, om });
/** Ett slag på en trästav: grundtonen, en hög overton som dör direkt och ett litet knäpp. */
export const stav = (hz: number, om = 0, styrka = 0.2, langd = 0.34) => {
  tonen(hz, hz, langd, { typ: 'sine', styrka, om });
  tonen(hz * 3.98, hz * 3.96, langd * 0.22, { typ: 'sine', styrka: styrka * 0.3, om });
  brus(0.012, 1500, styrka * 0.7, om);
};
const spel = (toner: number[], om = 0, mellan = 0.09, styrka = 0.17) => toner.forEach((q, i) => stav(q, om + i * mellan, styrka));
const klang = (toner: number[], om = 0, mellan = 0.1, styrka = 0.09) => toner.forEach((q, i) => (glid(q, q, 0.8, styrka, om + i * mellan), glid(q * 2.76, q * 2.75, 0.3, styrka * 0.22, om + i * mellan)));
/** c, d, e, g och a: skalan som allt i djungeln går i. */
const SKALA = [262, 294, 330, 392, 440, 523, 587, 659, 784, 880, 1046, 1175, 1318, 1568, 1760], s = (n: number) => SKALA[Math.max(0, Math.min(SKALA.length - 1, Math.round(n)))];
/** Ett stort snällt djur: ett runt brum som böjer sig uppåt och ner. `hojd` 1 är en långhals, 0,6 tyrannosaurien. */
const brum = (hojd: number, styrka = 0.09, om = 0, langd = 0.9) => (tonen(150 * hojd, 205 * hojd, langd * 0.4, { typ: 'triangle', styrka: styrka * 1.6, om }), tonen(205 * hojd, 118 * hojd, langd * 0.6, { typ: 'triangle', styrka: styrka * 1.6, om: om + langd * 0.37 }), tonen(75 * hojd, 88 * hojd, langd, { typ: 'sawtooth', styrka: styrka * 0.4, om }));
/** Ett litet djur: ett pip som böjer sig. */
const pip = (hojd: number, om = 0, styrka = 0.09) => glid(740 * hojd, 1180 * hojd, 0.11, styrka, om);
/** Ett rejält rytande, men från någon som är snäll: det spricker uppåt på slutet. */
const vral = (styrka: number, om = 0) => (tonen(92, 150, 0.35, { typ: 'sawtooth', styrka, om }), tonen(150, 128, 0.7, { typ: 'sawtooth', styrka, om: om + 0.33 }), tonen(128, 62, 0.6, { typ: 'sawtooth', styrka: styrka * 0.8, om: om + 1 }), brus(1.5, 420, styrka * 2.6, om), glid(420, 640, 0.22, styrka * 0.7, om + 1.55));
const duns = (styrka: number, hz = 82, om = 0) => glid(hz, hz * 0.45, 0.3, styrka, om);

/** Ett steg av något riktigt stort. Långt borta är det bara en dov duns man känner mer än hör. */
export const rexsteg = (styrka: number, pan = 0) => (duns(0.1 + 0.26 * styrka, 50 + 12 * styrka), spela('sten-duns', { styrka: 0.1 + 0.44 * styrka, fart: 0.42 + 0.1 * styrka, pan }));
/** Käkarna som slår ihop i luften, precis bakom hundarna. */
export const kaksmall = (styrka: number) => (duns(0.2 * styrka, 130), spela('tra-duns', { styrka: 0.5 * styrka, fart: 1.7 }), spela('tra-knak', { styrka: 0.2 * styrka, fart: 1.9, langd: 0.12 }));
/** Träd som knakar långt borta. */
export const knaket = (styrka: number, pan = 0) => void spela('tra-knak', { styrka: 0.4 * styrka, fart: 0.5, pan });
/** En flock som lyfter. */
export const vingarna = (styrka: number, pan = 0) => (spela('vingar', { styrka: 0.5 * styrka, pan }), [0, 0.1, 0.17, 0.29].forEach((om, i) => pip(1.2 + (i % 3) * 0.12, om, 0.05 * styrka)));

type Rad = (h: Pick<Handelse, 'nr' | 'z'>, liten: boolean) => Later;
export const LJUD: Record<string, Rad> = {
  // ---------- Långhalsen som lyftkran, fruktträdet och gungan ----------
  tar: () => ({ in: [['tass-lov', 0.5, 0, { fart: 0.8 }]], ton: () => stav(s(0), 0, 0.14) }),
  pahuvudet: () => ({ in: [['studs', 0.34, 0, { fart: 1.1 }]], ton: () => (brum(1, 0.06, 0.1), stav(s(5), 0, 0.17)) }),
  skutt: (_, liten) => ({ in: [['svep', 0.16, 0, { fart: 1.3 }]], ton: () => glid(liten ? 440 : 294, liten ? 784 : 523, 0.16, 0.1) }),
  melon: (h) => ({ in: [['tra-knak', 0.3, 0, { fart: 1.1 }], ['tass-lov', 0.3]], annars: () => ljud.knak(3), ton: () => stav(s((h.nr ?? 1) * 2), 0, 0.2) }),
  klyvs: () => ({ in: [['tra-duns', 0.6, 0, { fart: 0.7 }], ['klafs', 0.6, 0.02, { fart: 0.8 }], ['plask', 0.24, 0.05]], annars: () => ljud.duns(0.6), ton: () => (duns(0.34), spel([s(0), s(3), s(5), s(8)], 0.15)) }),
  // Flocken: den stora tar spjärn, och den lilla får alla att spetsa öronen.
  haller: () => ({ in: [['grus', 0.4, 0, { fart: 0.8 }]], annars: () => ljud.duns(0.4), ton: () => (duns(0.24, 110), [0.06, 0.16, 0.24, 0.36].forEach((om, i) => pip(0.7 + (i % 3) * 0.16, om, 0.07))) }),
  flockhor: () => ({ ton: () => ([0, 0.05, 0.11].forEach((om, i) => glid(660 + i * 110, 990 + i * 150, 0.13, 0.08, om, 'triangle')), spel([s(5), s(8), s(10)], 0.04, 0.07, 0.2)) }),
  valts: (_, liten) => ({ in: [['tass-jord', 0.6, 0, { fart: 0.8 }], ['svep', 0.4, 0, { fart: 0.9 }]], annars: () => ljud.duns(0.4), ton: () => (glid(liten ? 659 : 392, liten ? 262 : 165, 0.45, 0.12), duns(0.16, 120)) }),
  over: (_, liten) => ({ in: [['svep', 0.4, 0, { fart: 0.9 }]], ton: () => spel(liten ? [s(5), s(8), s(10)] : [s(3), s(5), s(8)], 0, 0.08) }),
  klattrar: () => ({ in: [['grav', 0.24, 0, { fart: 1.4 }], ['tass-lov', 0.24]], ton: () => stav(s(2), 0, 0.09) }),
  hoppar: (_, liten) => ({ in: [['studs', 0.34, 0, { fart: liten ? 1.1 : 0.8 }]], ton: () => stav(liten ? s(8) : s(3), 0, 0.2) }),
  flyger: () => ({ in: [['svep', 0.6, 0, { fart: 0.6 }]], annars: () => brus(0.6, 900, 0.4), ton: () => (glid(262, 1046, 0.7, 0.12), spel([s(0), s(2), s(3), s(5), s(7), s(8)], 0.05, 0.07)) }),
  nackros: () => ({ in: [['plask', 0.3], ['plopp', 0.4, 0, { fart: 0.7 }]], ton: () => glid(196, 392, 0.2, 0.14) }),
  // ---------- Ruinen med stenarna ----------
  stenrull: () => ({ in: [['sten-rullar', 0.5, 0, { fart: 0.9, langd: 1.1 }], ['grus', 0.24]], annars: () => brus(0.8, 300, 0.4), ton: () => glid(98, 147, 0.4, 0.13) }),
  stenvagg: () => ({ in: [['sten-rullar', 0.24, 0, { fart: 0.8, langd: 0.4 }], ['sten-duns', 0.2, 0.1, { fart: 1.2 }]], ton: () => (stav(s(1), 0, 0.12, 0.2), stav(s(3), 0.16, 0.12, 0.2)) }),
  stenloss: () => ({ in: [['sten-duns', 0.4, 0, { fart: 1.3 }]], ton: () => spel([s(3), s(6)], 0, 0.08) }),
  stenstopp: () => ({ in: [['sten-duns', 0.6, 0, { fart: 0.85 }]], annars: () => ljud.duns(0.5), ton: () => (duns(0.24, 90), stav(s(0), 0, 0.14)) }),
  stenratt: () => ({ in: [['sten-duns', 0.7, 0, { fart: 1 }], ['glitter', 0.24, 0.1]], annars: () => ljud.duns(0.5), ton: () => (duns(0.24, 98), spel([s(3), s(5), s(8)], 0.05, 0.08, 0.2)) }),
  stenfast: () => ({ in: [['sten-duns', 0.24, 0, { fart: 1.4 }]], ton: () => (stav(233, 0, 0.12, 0.2), stav(220, 0.08, 0.1, 0.2)) }),
  stenplatta: () => ({ in: [['sten-duns', 0.3, 0, { fart: 1.5 }], ['klick', 0.24]], ton: () => glid(330, 440, 0.18, 0.12) }),
  pelaren: () => ({ in: [['sten-rullar', 0.4, 0, { fart: 1.3, langd: 0.3 }], ['sten-duns', 0.34, 0.12, { fart: 1.2 }]], annars: () => ljud.duns(0.3), ton: () => stav(s(5), 0.08, 0.2) }),
  skivan: (h) => ({ in: [['kugg', 0.4, 0, { fart: 0.9, langd: 0.4 }], ['sten-rullar', 0.3, 0, { fart: 1.2, langd: 0.4 }]], ton: () => spel(h.nr ? [s(3), s(5)] : [s(5), s(3)], 0, 0.1) }),
  stensvang: () => ({ in: [['grus', 0.3, 0, { fart: 1.2 }]], ton: () => glid(262, 392, 0.2, 0.1) }),
  stenknuff: (_, liten) => ({ in: [['svep', 0.3, 0, { fart: 1.2 }]], ton: () => glid(liten ? 523 : 330, liten ? 784 : 494, 0.16, 0.11) }),
  stenpek: () => ({ ton: () => stav(s(8), 0.12, 0.16) }),
  snoret: () => ({ in: [['rep-knak', 0.5, 0, { langd: 0.4 }], ['sten-rullar', 0.4, 0.15, { fart: 0.8, langd: 0.9 }]], annars: () => ljud.knak(3), ton: () => spel([s(8), s(5), s(3), s(0)], 0.1, 0.09) }),
  stenhem: () => ({ in: [['sten-duns', 0.4, 0, { fart: 1.1 }]], annars: () => ljud.duns(0.3), ton: () => stav(s(0), 0, 0.12) }),
  stenut: () => ({ in: [['svep', 0.5, 0, { fart: 0.6 }]], annars: () => brus(0.3, 800, 0.3), ton: () => glid(196, 523, 0.4, 0.13) }),
  stenstuds: (h) => ({ in: [['plask', 0.4, 0, { fart: 1.2 }], ['sten-duns', 0.3, 0, { fart: 1.2 }]], annars: () => brus(0.2, 1200, 0.4), ton: () => stav(s(5 + (h.nr ?? 0) * 2), 0, 0.2) }),
  stenplask: (h) => ({ in: [['plums-stor', 0.6, 0, { fart: 0.8 }], ['plask', 0.5, 0.05]], annars: () => brus(0.5, 600, 0.5), ton: () => (glid(262, 110, 0.4, 0.14), spel([s(3 + (h.nr ?? 0) * 2), s(5 + (h.nr ?? 0) * 2)], 0.2, 0.08, 0.2)) }),
  stenbro: () => ({ in: [['glitter', 0.4, 0.3]], ton: () => spel([s(0), s(3), s(5), s(8), s(10), s(13)], 0.35, 0.09, 0.2) }),
  // ---------- Rovödlorna ----------
  ropar: (_, liten) => ({ ton: () => stav(s(liten ? 9 : 4), 0, 0.12) }),
  stamrop: (h) => ({ in: [['svep', 0.34, 0, { fart: 1.3 }]], ton: () => (glid(330, 660, 0.5, 0.1, 0, 'triangle'), spel([s(3), s(5), s(7), s(9)], 0.12, 0.09, 0.1 + (h.nr ?? 0) * 0.02)) }),
  ekot: () => ({ in: [['plopp', 0.4, 0, { fart: 0.8 }]], ton: () => (glid(523, 784, 0.16, 0.12), glid(523, 784, 0.16, 0.06, 0.18)) }),
  lyssnar: () => ({ ton: () => (glid(587, 740, 0.12, 0.09, 0, 'triangle'), glid(587, 880, 0.14, 0.09, 0.2, 'triangle')) }),
  nosar: () => ({ in: [['snus', 0.44, 0, { fart: 1.5 }]], annars: () => brus(0.3, 1600, 0.3), ton: () => stav(s(8), 0, 0.12) }),
  hittad: () => ({ in: [['tass-lov', 0.5, 0, { fart: 1.4 }]], ton: () => (glid(660, 1175, 0.16, 0.12, 0, 'triangle'), glid(660, 1320, 0.16, 0.1, 0.15, 'triangle')) }),
  slick: () => ({ in: [['klafs', 0.5, 0, { fart: 1.4 }]], annars: () => glid(300, 900, 0.25, 0.14), ton: () => glid(392, 784, 0.22, 0.1) }),
  rovmiss: () => ({ ton: () => (glid(784, 659, 0.12, 0.08, 0, 'triangle'), glid(784, 587, 0.14, 0.08, 0.14, 'triangle'), glid(784, 523, 0.18, 0.08, 0.28, 'triangle')) }),
  burenfaller: () => ({ in: [['tra-duns', 0.7, 0, { fart: 0.9 }], ['rep-knak', 0.3, 0, { fart: 1.3, langd: 0.3 }]], annars: () => ljud.duns(0.6), ton: () => duns(0.3, 140) }),
  iburen: (h) => ({ in: [['glitter', 0.3, 0.1]], ton: () => spel([s((h.nr ?? 0) * 2 + 3), s((h.nr ?? 0) * 2 + 5), s((h.nr ?? 0) * 2 + 7)], 0.1, 0.09, 0.22) }),
  burrep: (_, liten) => ({ in: [['rep-knak', 0.4, 0, { fart: liten ? 1.3 : 1, langd: 0.4 }]], ton: () => stav(s(liten ? 8 : 4), 0, 0.14) }),
  utslappta: () => ({ in: [['rep-knak', 0.4, 0, { langd: 0.8 }], ['tra-duns', 0.4, 0.5]], ton: () => (spel([s(5), s(7), s(9), s(12)], 0.1, 0.1, 0.24), [0.5, 0.64, 0.8].forEach((q, i) => glid(700 + i * 90, 1150 + i * 120, 0.13, 0.08, q, 'triangle'))) }),
  bradan: (h) => ({ in: [['tra-duns', 0.5, 0, { fart: 1.2 - (h.nr ?? 0) * 0.1 }], ['rep-knak', 0.3, 0.05, { langd: 0.5 }]], annars: () => ljud.duns(0.4), ton: () => stav(s(5 + (h.nr ?? 0) * 2), 0, 0.2) }),
  portenuppe: () => ({ in: [['tra-duns', 0.7, 0, { fart: 0.7 }], ['glitter', 0.4, 0.2]], annars: () => ljud.duns(0.6), ton: () => spel([s(5), s(8), s(10), s(12), s(15)], 0.1, 0.09, 0.24) }),
  // ---------- Flygödlorna ----------
  lyfterfran: () => ({ in: [['svep', 0.5, 0, { fart: 0.7 }], ['svep', 0.5, 0.35, { fart: 0.75 }], ['svep', 0.5, 0.7, { fart: 0.8 }]], annars: () => brus(0.5, 500, 0.4), ton: () => spel([s(2), s(4), s(6), s(9)], 0.14, 0.09, 0.26) }),
  vingslag: () => ({ in: [['svep', 0.35, 0, { fart: 0.85 }]], annars: () => brus(0.25, 600, 0.25) }),
  frukt: (h) => ({ in: [['klunk', 0.4, 0, { fart: 1.3 }]], annars: () => ljud.duns(0.2), ton: () => spel([s(6 + ((h.nr ?? 0) % 3)), s(9 + ((h.nr ?? 0) % 3))], 0.09, 0.12, 0.22) }),
  fruktkvar: () => ({ in: [['svep', 0.25, 0, { fart: 1.2 }]], ton: () => glid(330, 294, 0.25, 0.05) }),
  rycker: () => ({ in: [['rep-knak', 0.3, 0, { langd: 0.4 }]], annars: () => ljud.duns(0.2), ton: () => stav(s(2), 0, 0.1) }),
  stenryck: (h) => ({ in: [['rep-knak', 0.5, 0, { langd: 0.7 }], ['tra-duns', 0.5, 0.1, { fart: 0.7 }]], annars: () => ljud.duns(0.6), ton: () => spel([s(1 + (h.nr ?? 1)), s(3 + (h.nr ?? 1))], 0.08, 0.14, 0.24) }),
  portensten: () => ({ in: [['tra-duns', 0.8, 0, { fart: 0.55 }], ['plums-stor', 0.6, 1.25]], annars: () => ljud.duns(1), ton: () => spel([s(4), s(6), s(8), s(11)], 0.1, 0.12, 0.3) }),
  lianslapp: () => ({ in: [['svep', 0.4, 0, { fart: 1.1 }]], annars: () => brus(0.2, 900, 0.2), ton: () => stav(s(7), 0, 0.14) }),
  liankast: () => ({ in: [['svep', 0.55, 0, { fart: 1 }]], annars: () => brus(0.3, 900, 0.3), ton: () => glid(294, 587, 0.5, 0.09) }),
  lianfangad: () => ({ in: [['klunk', 0.4, 0, { fart: 1.4 }], ['glitter', 0.25, 0.05]], annars: () => ljud.duns(0.25), ton: () => spel([s(7), s(9), s(11)], 0.07, 0.13, 0.24) }),
  lianmiss: () => ({ in: [['svep', 0.3, 0, { fart: 0.8 }]], ton: () => glid(392, 262, 0.35, 0.07) }),
  lianpelare: () => ({ in: [['rep-knak', 0.5, 0, { langd: 0.8 }], ['svep', 0.4, 0.2, { fart: 0.7 }]], annars: () => ljud.duns(0.4), ton: () => glid(262, 165, 0.5, 0.1) }),
  fruktibo: () => ({ in: [['mums', 0.4, 0.8], ['glitter', 0.35, 0.2]], ton: () => spel([s(5), s(7), s(9), s(12)], 0.1, 0.12, 0.28) }),
  // ---------- Krokodilfloden ----------
  smack: (h) => ({ in: [['tra-duns', 0.4, 0, { fart: 1.5 }], ['klunk', 0.4, 0, { fart: 1.2 }]], annars: () => ljud.duns(0.3), ton: () => stav(s(4 + ((h.nr ?? 0) % 3) * 2), 0, 0.18) }),
  gapar: () => ({ ton: () => glid(147, 220, 0.5, 0.05) }),
  krokvaknar: () => ({ in: [['bubblor', 0.3, 0, { langd: 0.8 }]], ton: () => glid(131, 110, 0.4, 0.09) }),
  krokdyker: () => ({ in: [['plums-stor', 0.6], ['bubblor', 0.4, 0.2, { langd: 1 }]], annars: () => brus(0.5, 700, 0.5), ton: () => glid(262, 98, 0.45, 0.14) }),
  krokkast: () => ({ in: [['svep', 0.5, 0, { fart: 0.9 }], ['plask', 0.4, 0.05]], annars: () => brus(0.3, 900, 0.3), ton: () => glid(294, 660, 0.35, 0.12) }),
  floden: () => ({ in: [['glitter', 0.4, 0.1]], ton: () => spel([s(5), s(7), s(9), s(10), s(12)], 0.09, 0.09, 0.24) }),
  // ---------- Pansarödlan ----------
  skalen: () => ({ in: [['sten-duns', 0.4, 0, { fart: 1.2 }]], annars: () => ljud.duns(0.3), ton: () => stav(s(3), 0, 0.2) }),
  retad: (h) => ({ in: [['snus', 0.5, 0, { fart: 0.6 }], ['rep-knak', 0.24, 0.1, { fart: 0.6, langd: 0.5 }]], ton: () => (brum(0.9 + (h.nr ?? 0) * 0.06, 0.08, 0, 0.5), glid(147, 294, 0.7, 0.1, 0.1, 'triangle')) }),
  svansen: () => ({ in: [['svep', 0.7, 0, { fart: 0.55 }]], annars: () => brus(0.4, 700, 0.5), ton: () => glid(330, 131, 0.35, 0.12) }),
  svept: (_, liten) => ({ in: [['studs', 0.5, 0, { fart: 0.8 }], ['svep', 0.3]], annars: () => ljud.duns(0.3), ton: () => glid(liten ? 784 : 494, liten ? 330 : 208, 0.4, 0.14) }),
  slaget: (h) => ({ in: [['tra-duns', 0.8, 0, { fart: 0.7 }], ['sten-duns', 0.8, 0, { fart: 1.1 }], ['svep', 0.5, 0.05, { fart: 1.1 }]], annars: () => ljud.duns(0.8), ton: () => (duns(0.4, 110), glid(262, 1046 + (h.nr ?? 0) * 130, 0.5, 0.15)) }),
  svansluft: () => ({ in: [['svep', 0.4, 0, { fart: 0.8 }]], ton: () => glid(294, 220, 0.2, 0.08) }),
  svansmiss: () => ({ in: [['grus', 0.34]], ton: () => (glid(392, 294, 0.18, 0.11), glid(294, 220, 0.24, 0.1, 0.16)) }),
  sprickor: (h) => ({ in: [['sten-duns', 0.9, 0, { fart: 0.6 }], ['is-knak', 0.5, 0.03, { fart: 0.7 }], ['grus', 0.44, 0.1]], annars: () => ljud.duns(0.8), ton: () => (duns(0.4, 78), spel([s((h.nr ?? 1) * 2 + 1), s((h.nr ?? 1) * 2 + 3)], 0.1, 0.1, 0.2)) }),
  portenbrister: () => ({ in: [['sten-duns', 0.9, 0, { fart: 0.5 }], ['jordras', 0.7, 0.03], ['sten-rullar', 0.6, 0.15, { fart: 0.8 }], ['glitter', 0.4, 0.5]], annars: () => brus(1.2, 260, 0.9), ton: () => (duns(0.5, 66), spel([s(3), s(5), s(8), s(10), s(13), s(15)], 0.35, 0.09, 0.2)) }),
  // ---------- Ritten ----------
  rider: (_, liten) => ({ in: [['studs', 0.34, 0, { fart: liten ? 1.2 : 0.9 }]], ton: () => (brum(liten ? 1 : 0.8, 0.07, 0.08, 0.6), stav(liten ? s(5) : s(2), 0, 0.2)) }),
  stangar: () => ({ in: [['svep', 0.3, 0, { fart: 0.7 }], ['tass-jord', 0.6, 0, { fart: 0.7 }]], ton: () => brum(0.85, 0.06, 0, 0.35) }),
  duns: () => ({ in: [['sten-duns', 0.4, 0, { fart: 0.8 }]], annars: () => ljud.duns(0.4), ton: () => duns(0.22) }),
  krossar: () => ({ in: [['sten-duns', 0.8, 0, { fart: 0.8 }], ['jordras', 0.4, 0.03, { fart: 1.2 }], ['grus', 0.34, 0.08]], annars: () => brus(0.6, 420, 0.7), ton: () => (duns(0.34, 90), spel([s(3), s(5)], 0.1)) }),
  igropen: () => ({ in: [['sten-rullar', 0.4, 0, { langd: 0.7 }], ['sten-duns', 0.6, 0.35, { fart: 0.7 }]], annars: () => ljud.duns(0.5), ton: () => duns(0.24, 72, 0.35) }),
  lyfter: () => ({ in: [['tra-knak', 0.34, 0, { fart: 0.8 }], ['svep', 0.24, 0, { fart: 0.6 }], ['sten-duns', 0.5, 2.85, { fart: 0.6 }]], ton: () => (brum(1, 0.06), glid(196, 392, 0.6, 0.09)) }),
  kastar: () => ({ in: [['svep', 0.5, 0, { fart: 0.7 }], ['tra-knak', 0.24]], annars: () => brus(0.3, 900, 0.3), ton: () => glid(294, 660, 0.3, 0.12) }),
  ligger: () => ({ in: [['tra-duns', 0.7, 0, { fart: 0.7 }], ['tra-duns', 0.4, 0.12, { fart: 0.9 }]], annars: () => ljud.duns(0.5), ton: () => spel([s(3), s(5), s(8)], 0.1) }),
  stockflyger: () => ({ in: [['svep', 0.5, 0, { fart: 0.6 }], ['tra-duns', 0.5, 0, { fart: 1.1 }]], annars: () => brus(0.4, 800, 0.4), ton: () => glid(220, 660, 0.55, 0.13) }),
  fangad: () => ({ in: [['tra-duns', 0.4, 0, { fart: 1.2 }]], annars: () => ljud.duns(0.24), ton: () => spel([s(5), s(8), s(10)], 0, 0.07, 0.2) }),
  snapp: () => ({ in: [['tra-duns', 0.3, 0, { fart: 1.6 }]], ton: () => glid(440, 262, 0.16, 0.1) }),
  stockplums: () => ({ in: [['plums-stor', 0.4], ['plask', 0.4, 0.05]], annars: () => brus(0.5, 700, 0.5), ton: () => glid(262, 98, 0.4, 0.14) }),
  flocken: () => ({ ton: () => ([0, 0.1, 0.17, 0.3, 0.38].forEach((om, i) => pip(0.8 + (i % 3) * 0.2, om, 0.08)), spel([s(5), s(5), s(8), s(10)], 0.1, 0.14, 0.2)) }),
  snubblar: () => ({ in: [['sten-duns', 0.4], ['grus', 0.3]], annars: () => ljud.duns(0.3), ton: () => (brum(1.3, 0.07, 0, 0.4), glid(392, 220, 0.2, 0.1)) }),
  plaskar: () => ({ in: [['plask', 0.6, 0, { fart: 0.8 }], ['plums-liten', 0.3]], annars: () => brus(0.4, 900, 0.5), ton: () => glid(330, 131, 0.3, 0.12) }),
  framme: () => ({ in: [['glitter', 0.24]], ton: () => (brum(1, 0.07), spel([s(0), s(3), s(5), s(8), s(10)], 0.1, 0.1)) }),
  // ---------- Ägget ----------
  bladet: (_, liten) => ({ in: [['tass-lov', 0.5]], ton: () => stav(liten ? s(5) : s(2), 0, 0.16) }),
  lyfteragget: () => ({ in: [['svep', 0.24, 0, { fart: 0.7 }], ['tass-lov', 0.34]], ton: () => spel([s(0), s(3), s(5)], 0, 0.1) }),
  otakt: () => ({ in: [['gnissel', 0.12, 0, { fart: 0.8, langd: 0.3 }]], ton: () => (glid(392, 330, 0.16, 0.1), glid(370, 311, 0.2, 0.09, 0.08)) }),
  tjuv: () => ({ in: [['tass-lov', 0.4, 0, { fart: 1.4 }]], ton: () => (pip(0.8), pip(1.05, 0.14)) }),
  tjuvdrar: () => ({ in: [['tass-lov', 0.3, 0, { fart: 1.6 }]], ton: () => (pip(1.2, 0, 0.07), pip(1.2, 0.08, 0.07), pip(1.35, 0.16, 0.07)) }),
  tjuvflyr: () => ({ in: [['tass-lov', 0.5, 0, { fart: 1.5 }]], ton: () => (glid(1500, 700, 0.24, 0.12), [0.2, 0.28, 0.36].forEach((om) => pip(1.1, om, 0.06))) }),
  paddor: () => ({ in: [['bubblor', 0.3, 0, { langd: 0.6 }], ['plask', 0.16]], ton: () => (glid(131, 165, 0.4, 0.13, 0, 'triangle'), glid(147, 175, 0.4, 0.1, 0.24, 'triangle')) }),
  hopparihop: () => ({ in: [['studs', 0.4, 0, { fart: 0.9 }]], ton: () => spel([s(3), s(5), s(8)], 0, 0.06) }),
  aggtrillar: () => ({ in: [['klafs', 0.4, 0, { fart: 0.8 }], ['tass-lov', 0.4]], annars: () => ljud.duns(0.24), ton: () => [523, 440, 349, 262].forEach((q, i) => glid(q, q * 0.9, 0.1, 0.11, i * 0.09)) }),
  aggtillbaka: () => ({ in: [['svep', 0.24, 0, { fart: 0.8 }], ['plopp', 0.3, 0.3]], ton: () => glid(262, 523, 0.4, 0.1) }),
  iboet: () => ({ in: [['tass-lov', 0.6, 0, { fart: 0.7 }]], ton: () => spel([s(5), s(3), s(5), s(8)], 0, 0.12) }),
  klackt: () => ({ in: [['is-knak', 0.5, 0, { fart: 1.4 }], ['is-knak', 0.34, 0.7, { fart: 1.7 }], ['glitter', 0.4, 1]], annars: () => ljud.knak(6), ton: () => (pip(1.1, 1.15, 0.15), pip(1.35, 1.4, 0.15), spel([s(5), s(7), s(8), s(10), s(12)], 1.6, 0.11, 0.19)) }),
  // ---------- Vattenfallet, chilin och gejsrarna ----------
  bladbojs: () => ({ in: [['tass-lov', 0.5, 0, { fart: 0.7 }], ['rep-knak', 0.12, 0, { fart: 0.8, langd: 0.3 }]], ton: () => glid(262, 175, 0.3, 0.1) }),
  chili: (_, liten) => ({ in: [['mums', 0.5, 0, { fart: 1.2 }], ['anga', 0.5, 0.2, { fart: 1.4, langd: 0.7 }]], annars: () => brus(0.5, 2600, 0.4), ton: () => (glid(330, 1318, 0.5, 0.16, 0.12, 'triangle'), spel([s(5), s(8), s(10), s(12)].map((q) => (liten ? q : q / 2)), 0.24, 0.06)) }),
  chilislut: () => ({ in: [['anga', 0.24, 0, { fart: 0.7, langd: 0.6 }], ['rap', 0.24, 0.2, { fart: 1.4 }]], ton: () => glid(784, 262, 0.5, 0.1) }),
  eld: () => ({ in: [['anga', 0.6, 0, { fart: 0.7, langd: 0.7 }], ['svep', 0.5, 0, { fart: 0.6 }]], annars: () => brus(0.5, 700, 0.6), ton: () => glid(131, 392, 0.4, 0.15) }),
  tander: () => ({ in: [['anga', 0.44, 0, { fart: 0.55, langd: 1 }], ['tra-knak', 0.34, 0.1, { fart: 1.5 }], ['tra-knak', 0.24, 0.36, { fart: 1.7 }]], annars: () => brus(0.8, 600, 0.5), ton: () => glid(98, 220, 0.7, 0.12) }),
  aska: () => ({ in: [['jordras', 0.24, 0, { fart: 1.3, langd: 0.8 }], ['anga', 0.24, 0.1]], annars: () => brus(0.6, 900, 0.34), ton: () => spel([s(3), s(5), s(8)], 0.1) }),
  sitter: () => ({ in: [['klafs', 0.34, 0, { fart: 0.7 }], ['bubblor', 0.24, 0.05, { langd: 0.6 }]], ton: () => glid(262, 147, 0.24, 0.13) }),
  slackt: () => ({ in: [['anga', 0.6, 0, { fart: 1.1, langd: 0.9 }], ['plask', 0.4]], annars: () => brus(0.6, 2400, 0.4), ton: () => glid(880, 262, 0.4, 0.12) }),
  raket: () => ({ in: [['plask', 0.6, 0, { fart: 0.8 }], ['svep', 0.5, 0, { fart: 0.7 }]], annars: () => brus(0.6, 1200, 0.5), ton: () => glid(196, 1175, 0.6, 0.16) }),
  kittlar: () => ({ in: [['snus', 0.24, 0, { fart: 0.7 }]], ton: () => (glid(330, 440, 0.2, 0.1), glid(392, 587, 0.24, 0.12, 0.24)) }),
  nyser: () => ({ in: [['snoras', 0.5, 0, { fart: 1.3, langd: 0.5 }], ['svep', 0.4, 0.05]], annars: () => brus(0.35, 1800, 0.5), ton: () => (glid(880, 220, 0.24, 0.18), klang([s(10), s(12), s(13)], 0.14, 0.07, 0.07)) }),
  // ---------- Lianerna ----------
  hanger: (_, liten) => ({ in: [['rep-knak', 0.34, 0, { fart: liten ? 1.2 : 0.8, langd: 0.4 }], ['tass-lov', 0.4]], ton: () => stav(liten ? s(8) : s(3), 0, 0.22) }),
  vander: (_, liten) => ({ in: [['svep', 0.2, 0, { fart: 0.6 }], ['rep-knak', 0.12, 0, { fart: 0.9, langd: 0.4 }]], ton: () => stav(liten ? s(5) : s(0), 0, 0.12) }),
  slapper: (_, liten) => ({ in: [['svep', 0.4, 0, { fart: 1 }]], ton: () => glid(liten ? 523 : 330, liten ? 1046 : 660, 0.3, 0.13) }),
  framlian: (_, liten) => ({ in: [['tass-lov', 0.5]], ton: () => spel(liten ? [s(8), s(10)] : [s(3), s(5)], 0, 0.08) }),
  lera: () => ({ in: [['klafs', 0.7, 0, { fart: 0.65 }], ['bubblor', 0.3, 0.2, { fart: 0.7, langd: 0.6 }]], annars: () => brus(0.4, 420, 0.6), ton: () => glid(196, 73, 0.4, 0.17) }),
  landar: () => ({ in: [['tass-jord', 0.6]], annars: () => ljud.duns(0.2), ton: () => stav(s(0), 0, 0.1) }),
  redo: (_, liten) => ({ ton: () => stav(liten ? s(8) : s(3), 0, 0.22, 0.2) }),
  byter: (_, liten) => ({ in: [['rep-knak', 0.24, 0, { fart: 1.2, langd: 0.3 }], ['svep', 0.3]], ton: () => stav(liten ? s(10) : s(5), 0, 0.18) }),
  kastarsig: () => ({ in: [['svep', 0.6, 0, { fart: 0.8 }]], annars: () => brus(0.4, 1200, 0.3), ton: () => glid(523, 1318, 0.5, 0.13) }),
  fangar: () => ({ in: [['studs', 0.5, 0, { fart: 0.9 }], ['glitter', 0.34]], ton: () => spel([s(3), s(5), s(8), s(10), s(13)], 0, 0.06, 0.2) }),
  lossad: () => ({ in: [['rep-knak', 0.5], ['plopp', 0.4]], ton: () => spel([s(8), s(5)], 0, 0.1) }),
  slangs: () => ({ in: [['svep', 0.7, 0, { fart: 0.65 }]], annars: () => brus(0.5, 900, 0.4), ton: () => glid(262, 1175, 0.6, 0.15) }),
  // ---------- Tyrannosaurien ----------
  foten: () => ({ in: [['tass-jord', 0.5, 0, { fart: 0.6 }]], ton: () => (glid(196, 330, 0.3, 0.12, 0, 'triangle'), stav(s(5), 0, 0.2)) }),
  takt: (h) => ({ in: [['studs', 0.3]], ton: () => stav(s(3 + (h.nr ?? 0) * 2), 0, 0.26) }),
  fotner: () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.7 }]], annars: () => ljud.duns(0.4), ton: () => duns(0.24, 70) }),
  stamp: () => ({ in: [['sten-duns', 0.8, 0, { fart: 0.55 }], ['jordras', 0.34]], annars: () => ljud.duns(0.7), ton: () => (duns(0.44, 66), brum(0.55, 0.07, 0.1, 0.5)) }),
  ringen: (_, liten) => ({ in: [['studs', 0.4, 0, { fart: 1.2 }], ['grus', 0.24]], ton: () => glid(liten ? 523 : 330, liten ? 880 : 587, 0.18, 0.12) }),
  drag: (h) => ({ in: [['rep-knak', 0.5, 0, { fart: 0.9 }], ['plopp', 0.24]], ton: () => (stav(s((h.nr ?? 1) * 2 + 1), 0, 0.24), glid(330, 520, 0.24, 0.12, 0.12, 'triangle'), glid(520, 392, 0.4, 0.12, 0.36, 'triangle')) }),
  tuggloss: () => ({ in: [['plopp', 0.8, 0, { fart: 0.65 }], ['rep-knak', 0.6, 0.02, { langd: 0.5 }], ['svep', 0.5, 0.06], ['glitter', 0.4, 0.2]], annars: () => brus(0.1, 1200, 0.6), ton: () => (glid(165, 988, 0.28, 0.24), spel([s(3), s(5), s(8), s(10), s(13)], 0.3, 0.09, 0.2)) }),
  hapnar: () => ({ ton: () => glid(165, 392, 0.6, 0.14, 0, 'triangle') }),
  vral: () => ({ in: [['jordras', 0.6, 0.1], ['vingar', 0.24, 0.5]], ton: () => (vral(0.24), brum(0.4, 0.1, 0.1, 1)) }),
  porten: () => ({ in: [['sten-rullar', 0.7, 0, { fart: 0.6 }], ['jordras', 0.7, 0.1], ['sten-duns', 0.8, 0.3, { fart: 0.6 }], ['sten-duns', 0.6, 0.6, { fart: 0.7 }], ['sten-duns', 0.5, 0.95, { fart: 0.8 }]], annars: () => brus(1.6, 240, 0.9), ton: () => (duns(0.34, 70, 0.3), spel([s(0), s(3), s(5), s(8), s(10)], 1.2, 0.12, 0.2)) }),
  tassen: () => ({ in: [['svep', 0.4, 0, { fart: 0.5 }], ['glitter', 0.4, 0.3]], ton: () => (brum(0.6, 0.08), klang([s(5), s(8), s(10)], 0.3)) }),
  // ---------- Jakten ----------
  jagar: () => ({ in: [['jordras', 0.4, 0, { langd: 0.8 }], ['svep', 0.4, 0.3]], ton: () => (vral(0.2), spel([s(0), s(1), s(0), s(1), s(3)], 0.35, 0.12, 0.2)) }),
  slukade: () => ({ in: [['tra-duns', 0.6, 0, { fart: 1.3 }], ['klafs', 0.5, 0.05, { fart: 0.6 }], ['mums', 0.5, 0.22, { fart: 0.7 }]], annars: () => ljud.duns(0.5), ton: () => (duns(0.34, 90), glid(440, 110, 0.3, 0.14)) }),
  svaljer: () => ({ in: [['klunk', 0.6, 0, { fart: 0.55 }], ['plopp', 0.4, 0.12, { fart: 0.5 }]], annars: () => ljud.duns(0.3), ton: () => glid(262, 73, 0.3, 0.2) }),
  gapet: () => ({ in: [['svep', 0.6, 0, { fart: 0.5 }], ['tra-duns', 0.7, 0.36, { fart: 1 }]], annars: () => ljud.duns(0.5), ton: () => (vral(0.13), duns(0.4, 70, 0.36)) }),
  spottar: () => ({ in: [['rap', 0.5, 0, { fart: 0.6 }], ['klafs', 0.5, 0.05], ['svep', 0.4, 0.05]], annars: () => brus(0.3, 900, 0.4), ton: () => glid(131, 523, 0.3, 0.14) }),
  nafsar: () => ({ in: [['tra-duns', 0.7, 0, { fart: 0.6 }], ['tra-duns', 0.4, 0.42, { fart: 1.5 }], ['tra-duns', 0.4, 0.84, { fart: 1.5 }]], annars: () => ljud.duns(0.6), ton: () => (duns(0.34, 78), brum(0.42, 0.1, 0.2, 0.9)) }),
  benkast: () => ({ in: [['svep', 0.5, 0, { fart: 0.9 }]], annars: () => brus(0.3, 900, 0.3), ton: () => glid(262, 784, 0.5, 0.13) }),
  benfangat: () => ({ in: [['tra-duns', 0.5, 0, { fart: 1.3 }], ['glitter', 0.3, 0.1], ['mums', 0.4, 0.3, { fart: 0.7 }]], annars: () => ljud.duns(0.3), ton: () => (brum(0.8, 0.09, 0.15), spel([s(3), s(5), s(8), s(10), s(13)], 0.15, 0.1, 0.2)) }),
  kliver: () => ({ in: [['sten-duns', 0.7, 0, { fart: 0.55 }], ['grus', 0.34, 0.05]], annars: () => ljud.duns(0.6), ton: () => duns(0.36, 62) }),
  springer: () => ({ in: [['svep', 0.4, 0, { fart: 0.8 }]], ton: () => spel([s(0), s(3), s(5), s(8), s(10)], 0, 0.06, 0.2) }),
  knaket: () => ({ in: [['tra-knak', 0.6, 0, { fart: 0.55 }], ['rep-knak', 0.4, 0.2, { fart: 0.6 }], ['svep', 0.4, 0.55, { fart: 0.5 }]], annars: () => ljud.knak(6), ton: () => glid(196, 98, 0.9, 0.08) }),
  dunsar: () => ({ in: [['tra-duns', 0.9, 0, { fart: 0.5 }], ['tass-lov', 0.6, 0.03, { fart: 0.6 }]], annars: () => ljud.duns(0.8), ton: () => duns(0.34, 74) }),
  satter: () => ({ in: [['vingar', 0.44]], annars: () => brus(0.3, 1600, 0.2), ton: () => [0, 0.12, 0.2, 0.34].forEach((om, i) => pip(1.2 + (i % 3) * 0.12, om, 0.05)) }),
  faglar: () => ({ in: [['vingar', 0.7], ['tass-lov', 0.4, 0, { fart: 1.3 }], ['rep-knak', 0.24, 0.05, { fart: 1.2, langd: 0.3 }]], annars: () => brus(0.4, 1800, 0.4), ton: () => ([0, 0.05, 0.11, 0.18, 0.24].forEach((om, i) => pip(1.3 + (i % 3) * 0.15, om, 0.08)), spel([s(5), s(8), s(10)], 0.08, 0.07)) }),
  grabbar: () => ({ in: [['rep-knak', 0.6, 0, { fart: 0.8, langd: 0.5 }]], ton: () => (stav(s(3), 0, 0.24), glid(196, 440, 0.4, 0.12, 0.04)) }),
  forbi: (h) => ({ in: [['svep', 0.34, 0, { fart: 1.2 }]], ton: () => spel([s((h.nr ?? 0) + 3), s((h.nr ?? 0) + 5)], 0, 0.07, 0.2) }),
  // Huggen: den morrar och drar efter andan, vännen lockar på den, och käkarna slår ihop i luften (`kaksmall`).
  siktar: () => ({ in: [['jordras', 0.34, 0, { fart: 0.6, langd: 0.8 }], ['svep', 0.4, 0.1, { fart: 0.45 }]], annars: () => brus(0.6, 420, 0.3), ton: () => (brum(0.42, 0.15, 0, 0.8), glid(98, 175, 0.6, 0.14, 0.1, 'triangle')) }),
  // Den tappar farten, vacklar, och sedan ryter den och tar in på dem igen. Den som duckar själv klarar sig med ett tjut.
  vacklar: () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.7 }], ['jordras', 0.34, 0.12, { langd: 0.8 }]], annars: () => ljud.duns(0.5), ton: () => (glid(233, 98, 0.75, 0.15, 0.05, 'triangle'), spel([s(13), s(10), s(12), s(8)], 0.2, 0.05, 0.16)) }),
  // Raklång på magen: en tung duns, och sedan glider den en bit i gruset.
  ramlar: () => ({ in: [['sten-duns', 0.7, 0.12, { fart: 0.55 }], ['jordras', 0.5, 0.18, { langd: 1.4 }], ['tra-knak', 0.3, 0.1, { fart: 0.7 }]], annars: () => ljud.duns(0.8), ton: () => (glid(294, 73, 0.6, 0.16, 0, 'triangle'), spel([s(13), s(10), s(12), s(8), s(10), s(5)], 0.2, 0.05, 0.4)) }),
  ikapp: () => ({ in: [['vingar', 0.16, 0.1]], ton: () => vral(0.13) }),
  duckar: () => ({ in: [['svep', 0.5, 0, { fart: 1.3 }]], ton: () => glid(392, 784, 0.18, 0.1) }),
  lockar: (h) => ({ in: h.nr ? [['tra-duns', 0.4, 0, { fart: 1.7 }], ['tra-duns', 0.4, 0.13, { fart: 1.9 }], ['tra-duns', 0.4, 0.26, { fart: 1.7 }]] : [['svep', 0.3, 0, { fart: 1.4 }]], ton: () => spel(h.nr ? [s(3), s(5), s(3), s(5)] : [s(8), s(10), s(12)], 0, 0.07, 0.2) }),
  nyper: () => ({ in: [['klafs', 0.5, 0, { fart: 0.9 }], ['svep', 0.5, 0.1, { fart: 0.8 }]], annars: () => ljud.duns(0.4), ton: () => glid(330, 988, 0.4, 0.13, 0.08) }),
  slanger: () => ({ in: [['tra-knak', 0.6, 0, { fart: 0.8, langd: 0.5 }], ['svep', 0.7, 0.05, { fart: 0.6 }]], annars: () => brus(0.5, 700, 0.4), ton: () => (vral(0.1), glid(196, 587, 0.5, 0.12, 0.05)) }),
  krock: () => ({ in: [['tra-duns', 0.6, 0, { fart: 0.8 }], ['studs', 0.5, 0.05, { fart: 0.7 }]], annars: () => ljud.duns(0.5), ton: () => glid(440, 165, 0.34, 0.14) }),
  dyker: () => ({ in: [['svep', 0.7, 0, { fart: 0.45 }]], annars: () => brus(0.9, 600, 0.4), ton: () => glid(784, 262, 0.9, 0.12) }),
  jatten: () => ({ in: [['tra-duns', 1, 0, { fart: 0.4 }], ['sten-duns', 0.8, 0.02, { fart: 0.5 }], ['jordras', 0.5, 0.1]], annars: () => ljud.duns(1), ton: () => duns(0.5, 60) }),
  // ---------- Svamparna ----------
  // En ton uppåt för varje steg: den lilla ljust och den stora två oktaver under. Hoppar de i takt blir det en slinga.
  svamp: (h, liten) => ({ in: [['studs', 0.44, 0, { fart: liten ? 1.35 : 0.95 }], ['plopp', 0.24, 0.03, { fart: liten ? 0.8 : 0.6 }]], annars: () => ljud.duns(0.3), ton: () => stav(s((liten ? 5 : 0) + ((h.nr ?? 1) - 1) * 0.8), 0, 0.22) }),
  svampstuds: (_, liten) => ({ in: [['studs', 0.32, 0, { fart: liten ? 1.35 : 0.95 }]], ton: () => stav(liten ? s(5) : s(0), 0, 0.12) }),
  svampupp: (h) => ({ in: [['plopp', 0.4, 0.05, { fart: 0.7 + (h.nr ?? 0) * 0.1 }]], ton: () => glid(196, 392, 0.22, 0.1) }),
  svamptom: () => ({ in: [['svep', 0.3, 0, { fart: 0.7 }], ['klafs', 0.34, 0.08]], annars: () => brus(0.4, 700, 0.3), ton: () => glid(330, 131, 0.5, 0.12) }),
  jatteupp: () => ({ in: [['plopp', 0.7, 0, { fart: 0.45 }], ['klafs', 0.5, 0.05]], annars: () => brus(0.5, 500, 0.5), ton: () => (glid(98, 262, 0.4, 0.16), spel([s(3), s(5), s(8)], 0.2, 0.08)) }),
  jattesvamp: (h, liten) => ({ in: [['studs', 0.6, 0, { fart: liten ? 1 : 0.7 }]], annars: () => ljud.duns(0.4), ton: () => spel(h.nr ? [s(8), s(10), s(13)] : [s(5), s(8)], 0, 0.06, 0.2) }),
  svampladdar: () => ({ in: [['klafs', 0.4, 0, { fart: 0.6 }], ['svep', 0.3, 0.05, { fart: 0.5 }]], annars: () => brus(0.4, 400, 0.3), ton: () => glid(392, 131, 0.5, 0.14) }),
  svampskjuter: () => ({ in: [['studs', 0.7, 0, { fart: 0.6 }], ['svep', 0.6, 0.02, { fart: 0.8 }]], annars: () => (ljud.duns(0.6), brus(0.5, 900, 0.5)), ton: () => (glid(131, 1046, 0.5, 0.18), spel([s(5), s(7), s(8), s(10), s(12)], 0.1, 0.07, 0.2)) }),
  svampklar: () => ({ in: [['glitter', 0.5, 0.05]], ton: () => spel([s(8), s(10), s(12), s(13), s(15)], 0.05, 0.08, 0.24) }),
  // ---------- Lavan ----------
  bullrar: (h) => ({ in: [['jordras', 0.24 + 0.07 * (h.nr ?? 1), 0, { fart: 0.6 }], ['bubblor', 0.4, 0.1, { fart: 0.5 }]], annars: () => brus(0.9, 260, 0.5), ton: () => glid(58 + 9 * (h.nr ?? 1), 46, 0.9, 0.2) }),
  svallar: () => ({ in: [['bubblor', 0.8, 0, { fart: 0.45 }], ['sten-duns', 0.8, 0, { fart: 0.5 }], ['anga', 0.6, 0.1, { fart: 0.8, langd: 1.2 }]], annars: () => ljud.duns(1), ton: () => (duns(0.46, 58), glid(196, 587, 0.5, 0.13, 0.05)) }),
  flotten: () => ({ in: [['sten-duns', 0.8, 0, { fart: 0.6 }], ['sten-rullar', 0.6, 0.05, { fart: 0.6, langd: 1.1 }], ['bubblor', 0.4, 0.1, { fart: 0.5 }]], annars: () => ljud.duns(0.8), ton: () => (duns(0.4, 66), spel([s(0), s(3), s(5)], 0.3, 0.12)) }),
  forsar: () => ({ in: [['svep', 0.6, 0, { fart: 0.5 }]], annars: () => brus(0.8, 500, 0.4), ton: () => spel([s(3), s(5), s(8), s(10)], 0, 0.07) }),
  kannan: () => ({ in: [['tra-knak', 0.4, 0, { fart: 0.8, langd: 0.4 }], ['plask', 0.6, 0.12, { fart: 0.7 }], ['plask', 0.4, 0.4, { fart: 0.9 }]], annars: () => brus(0.9, 1300, 0.5), ton: () => spel([s(8), s(10), s(12)], 0, 0.06) }),
  puttar: () => ({ in: [['studs', 0.5, 0, { fart: 0.7 }], ['sten-rullar', 0.4, 0.02, { fart: 1.3, langd: 0.5 }]], annars: () => ljud.duns(0.4), ton: () => glid(165, 330, 0.2, 0.18) }),
  stoter: () => ({ in: [['sten-duns', 0.9, 0, { fart: 0.8 }], ['grus', 0.5, 0.05]], annars: () => ljud.duns(0.8), ton: () => (duns(0.4, 96), glid(330, 165, 0.3, 0.12)) }),
  vagen: () => ({ in: [['svep', 0.3, 0, { fart: 0.8 }]], ton: () => spel([s(5), s(8)], 0, 0.07) }),
  klumpen: () => ({ in: [['svep', 0.4, 0.4, { fart: 0.6 }]], ton: () => glid(1318, 294, 1.05, 0.09) }),
  klumpduns: () => ({ in: [['sten-duns', 0.6, 0, { fart: 1.1 }], ['anga', 0.5, 0.03, { fart: 1.3, langd: 0.7 }]], annars: () => ljud.duns(0.6), ton: () => duns(0.3, 120) }),
  klumpplask: () => ({ in: [['bubblor', 0.5, 0, { fart: 0.6, langd: 0.7 }], ['klafs', 0.5, 0, { fart: 0.6 }]], annars: () => brus(0.5, 320, 0.5), ton: () => stav(s(7), 0, 0.2) }),
  fraser: () => ({ in: [['anga', 0.8, 0, { fart: 0.9, langd: 1.8 }], ['plask', 0.6, 0, { fart: 0.8 }]], annars: () => brus(1.2, 3000, 0.5), ton: () => spel([s(5), s(8), s(10), s(13)], 0.1, 0.09) }),
  spricker: () => ({ in: [['sten-duns', 1, 0, { fart: 0.6 }], ['jordras', 0.5, 0.05], ['bubblor', 0.6, 0.05, { fart: 0.5 }]], annars: () => ljud.duns(1), ton: () => (duns(0.5, 62), glid(523, 98, 0.8, 0.13)) }),
  iland: () => ({ in: [['sten-duns', 0.7, 0, { fart: 0.8 }], ['svep', 0.5, 0.05, { fart: 0.8 }]], annars: () => ljud.duns(0.7), ton: () => spel([s(3), s(5), s(8), s(10), s(12)], 0.05, 0.08, 0.2) }),
  svedd: (_, liten) => ({ in: [['anga', 0.6, 0, { fart: 1.5, langd: 0.6 }], [liten ? 'yl-liten' : 'yl-stor', 0.24, 0.05, { fart: 1.5, langd: 0.4 }]], annars: () => brus(0.4, 3000, 0.4), ton: () => glid(294, 1175, 0.4, 0.15) }),
  // ---------- Hoppbönorna ----------
  kapsel: (_, liten) => ({ in: [['plopp', 0.6, 0, { fart: liten ? 1.2 : 0.8 }], ['tass-lov', 0.3]], annars: () => brus(0.08, 1200, 0.4), ton: () => spel(liten ? [s(8), s(10)] : [s(3), s(5)], 0, 0.07) }),
  bonor: (_, liten) => ({ in: [['mums', 0.44, 0, { fart: 1.2 }], ['studs', 0.3, 0.15, { fart: 1.4 }], ['studs', 0.24, 0.3, { fart: 1.7 }]], ton: () => [0, 0.12, 0.22, 0.3, 0.36].forEach((om, i) => glid((liten ? 523 : 294) * (1 + i * 0.25), (liten ? 784 : 440) * (1 + i * 0.25), 0.1, 0.14, om)) }),
  bonorslut: () => ({ in: [['svep', 0.16, 0, { fart: 0.8 }]], ton: () => [784, 659, 523].forEach((q, i) => glid(q, q * 0.7, 0.12, 0.09, i * 0.12)) }),
  // ---------- Helikoptern ----------
  knakar: () => ({ in: [['rep-knak', 0.5, 0, { fart: 0.7 }]], annars: () => ljud.knak(4), ton: () => stav(s(5), 0, 0.2) }),
  svajar: () => ({ in: [['rep-knak', 0.24, 0, { fart: 1.3, langd: 0.3 }]], ton: () => glid(262, 220, 0.24, 0.1) }),
  lianbrast: (h) => ({ in: [['rep-knak', 0.7], ['svep', 0.5, 0.04], ['tass-lov', 0.5, 0.3]], annars: () => ljud.knak(6), ton: () => spel([s((h.nr ?? 1) * 2), s((h.nr ?? 1) * 2 + 2)], 0.03, 0.08, 0.2) }),
  klickar: () => ({ in: [['klick', 0.5, 0, { fart: 0.8 }]], ton: () => stav(196, 0, 0.14, 0.14) }),
  slinter: () => ({ in: [['rep-knak', 0.34], ['klunk', 0.4, 0.12]], ton: () => glid(440, 196, 0.3, 0.12) }),
  hostar: (h) => ({ in: [['motor-start', 0.5, 0, { langd: 0.7 + (h.nr ?? 1) * 0.3 }], ['rap', 0.2, 0.7, { fart: 0.7 }]], annars: () => brus(0.6, 260, 0.6), ton: () => [0, 0.16, 0.34, 0.55].slice(0, 2 + (h.nr ?? 1)).forEach((om) => glid(98, 62, 0.12, 0.24, om, 'square')) }),
  startar: () => ({ in: [['motor-start', 0.8], ['svep', 0.4, 0.4, { fart: 0.5 }]], annars: () => brus(1.2, 240, 0.7), ton: () => (glid(55, 131, 1.2, 0.17, 0, 'triangle'), spel([s(0), s(3), s(5), s(8), s(10)], 0.5, 0.1, 0.2)) }),
  hopparpa: () => ({ in: [['studs', 0.6], ['svep', 0.4]], ton: () => spel([s(3), s(5), s(8), s(10)], 0, 0.06, 0.22) }),
  rinnerover: () => ({ in: [['bubblor', 0.7, 0, { fart: 0.5 }], ['anga', 0.5, 0, { fart: 0.6 }], ['jordras', 0.6]], annars: () => brus(1.6, 260, 0.8), ton: () => (glid(110, 55, 1.4, 0.24), glid(131, 784, 1.5, 0.1)) }),
  vinkar: () => ({ ton: () => (brum(1, 0.08), pip(1.1, 0.3, 0.12), pip(1.3, 0.5, 0.12), pip(1.1, 0.75, 0.12)) }),
  // Tyrannosaurien svarar på ylet från klippan, inte argt utan som en vän.
  hatten: () => ({ in: [['plopp', 0.4], ['glitter', 0.5], ['jordras', 0.25, 1.3]], ton: () => (spel([s(5), s(8), s(10), s(12), s(13)], 0, 0.1, 0.22), vral(0.12, 1.2)) }),
};
export function spelaDjungeln(v: Varld, h: Handelse, liten: boolean): boolean {
  const f = h.typ.startsWith('dino:') && LJUD[h.typ.slice(5)], [a, b] = v.hundar;
  if (f && Math.abs(h.z - (a.z + b.z) / 2) < 36) spelaLater(f(h, liten), klam((h.x - (a.x + b.x) / 2) / 12, -1, 1));
  return !!f;
}

let skri = 3, blubb = 1, steg = -1, stilla = 0, dunkar = 0;
/** Det som går runt: vattnet, lavan, elden, helikoptern och djuren i dungen. Anropas i varje bild. */
export function slingorna(vy: Varldsvy, dt: number) {
  const v = vy.v, d = iDjungeln(v), [A, B] = v.hundar, z = (A.z + B.z) / 2, i = (a: number, b: number, k = 8) => mjuk(-z, a - k, a) * (1 - mjuk(-z, b, b + k)), vid = (fran: number, till: number, k = 8) => i(-fran, -till, k);
  stilla = v.stegNr === steg ? stilla + dt : 0;
  steg = v.stegNr;
  const lava = mjuk(-z, 498 + BORTOM, 516 + BORTOM), heli = d.heli.rotor * mjuk(-z, 590 + BORTOM, 606 + BORTOM);
  const S = DJUNGEL.krok.strander, faller = vid(DJUNGEL.fall.z + 8, DJUNGEL.fall.z - 6, 12), djupt = vid(RAVIN[0], RAVIN[1]);
  runt('porla', 0.13 * Math.max(vid(KLIPPA.c1, KLIPPA.d), vid(DJUNGEL.agg.stockar.z0, DJUNGEL.agg.land), vid(S[0][1], S[2][0])), 1, 0.6);
  runt('fors', Math.max(0.26 * faller, 0.13 * djupt, d.fors.far ? 0.2 : 0.24 * d.heli.stiger * +(d.heli.lava < 1)), faller ? 0.95 : djupt ? 0.75 : 0.62, 0.6);
  runt('miljo-vind', 0.09 * Math.max(lava, 0.7 * mjuk(-z, 500, 530)), 0.6, 0.8);
  runt('motor-gang', 0.24 * heli, 0.9 + 0.35 * d.heli.rotor, 0.2);
  runt('flakt', 0.3 * heli, 0.7 + 0.5 * d.heli.rotor, 0.2);
  if (stilla > 0.2) return;
  // Djungelns egna röster långt borta: något som kluckar, något som piper och ett stort djur som svarar.
  if ((skri -= dt) < 0 && lava < 0.4) {
    skri = 3.5 + Math.random() * 5;
    const q = Math.random();
    if (q < 0.4) [0, 0.09, 0.18, 0.3].forEach((om, k) => glid(880 - k * 60, 1320 - k * 80, 0.07, 0.028, om));
    else if (q < 0.7) [0, 0.13, 0.26].forEach((om) => glid(392, 330, 0.08, 0.035, om, 'triangle'));
    else brum(0.9 + Math.random() * 0.4, 0.022, 0, 1.4);
  }
  if ((blubb -= dt) < 0) {
    const lera = Math.max(vid(DJUNGEL.lian.plan[0].z1, DJUNGEL.lian.plan[3].z0, 4), vid(SVAMPARNA[0][1], SVAMPARNA[2][0], 4));
    blubb = 0.5 + Math.random() * 1.4;
    if (lera > 0.2) glid(110 + Math.random() * 60, 240 + Math.random() * 120, 0.12, 0.06 * lera);
    if (lava > 0.2) glid(62 + Math.random() * 30, 130 + Math.random() * 40, 0.2, 0.1 * lava), brus(0.3, 300, 0.09 * lava);
  }
  // Tassarna trummar i jakten, och hovarna i ritten.
  if (d.jakt.lage === 'springer' && (dunkar -= dt) < 0) (dunkar = 0.15), spela('tass-jord', { styrka: 0.3, fart: 1 + Math.random() * 0.2, pan: Math.random() * 0.4 - 0.3 });
  // Forsen brusar hela vägen, och stenen fräser mer ju varmare den blir.
  if (d.fors.lage === 'far' && (dunkar -= dt) < 0) (dunkar = 0.5), spela('anga', { styrka: 0.05 + 0.4 * mjuk(d.fors.varme, 0.35, 1), fart: 1.3 + Math.random() * 0.3, langd: 0.6 });
  // Alla små fötter i flocken, starkare ju närmare hundarna är. Står en av strömmarna still hörs det.
  const trumma = d.flock.klar ? 0 : i(36, 64, 14) * (d.flock.stigar.filter((q) => q.fryst <= 0 && d.flock.damm?.n !== q.nr).length / d.flock.stigar.length);
  if (trumma > 0.05 && (dunkar -= dt) < 0) (dunkar = 0.075 + Math.random() * 0.03), spela('tass-jord', { styrka: 0.26 * trumma, fart: 1.15 + Math.random() * 0.35, pan: Math.random() * 1.4 - 0.7 });
  if (d.ritt.lage === 'galopp' && (dunkar -= dt) < 0) (dunkar = 0.17), spela('tass-jord', { styrka: 0.34, fart: 0.7 + Math.random() * 0.16, pan: Math.random() - 0.5 });
}
/** Musiken: svagare när tyrannosaurien ryter och när helikoptern startar. */
export function musiken(v: Varld): number {
  const d = iDjungeln(v), vral = d.jakt.lage === 'reser' ? mjuk(d.jakt.tid, 0.1, 0.35) * (1 - mjuk(d.jakt.tid, 1.4, 2.2)) : 0;
  return 1 - 0.7 * vral - 0.25 * mjuk(d.heli.rotor, 0.5, 1);
}
/** Vad de går på när det inte är gräs. */
export function underlaget(v: Varld, i: number): Underlag | null {
  const h = v.hundar[i];
  if (h.z < -813) return 'sten';
  if (h.ombord || h.y > 2.4) return 'lov';
  return Math.abs(h.x) < 2.4 ? 'jord' : null;
}
