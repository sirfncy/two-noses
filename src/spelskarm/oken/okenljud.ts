import { iOknen } from '../../regler/oknen';
import type { Handelse, Varld } from '../../regler/varld';
import { OKEN, PYRAMID } from '../../varldar/oknen';
import { type Later, spelaLater } from '../handelseljud';
import { runt, spela } from '../inspelat';
import { brus, ljud, tonen } from '../ljud';
import type { Underlag } from '../underlag';
import type { Varldsvy } from '../varldsvy';
import { klam, mjuk } from './del';

/**
 * Ljuden i öknen. Instrumentet är en luta: korta runda strängar i samma tonart som musiken, men med e som grundton, så att det låter långt bort ifrån.
 * Allt av sten är tungt och dovt, allt av guld klingar.
 */
const glid = (fran: number, till: number, langd: number, styrka = 0.16, om = 0, typ: OscillatorType = 'sine') => tonen(fran, till, langd, { typ, styrka, om });
/** En sträng: tonen, en övertone som dör fort och ett knäpp i början. */
export const strang = (hz: number, om = 0, styrka = 0.17, langd = 0.6) => {
  tonen(hz, hz * 0.997, langd, { typ: 'triangle', styrka, om });
  tonen(hz * 2.01, hz * 2, langd * 0.4, { typ: 'triangle', styrka: styrka * 0.34, om });
  brus(0.016, 2600, styrka * 0.9, om);
};
const luta = (toner: number[], om = 0, mellan = 0.09, styrka = 0.15) => toner.forEach((q, i) => strang(q, om + i * mellan, styrka));
/** Guld: en klar klocka. */
const guld = (hz: number, om = 0, styrka = 0.13, langd = 0.9) => (glid(hz, hz, langd, styrka, om), glid(hz * 2.76, hz * 2.75, langd * 0.4, styrka * 0.25, om));
const klang = (toner: number[], om = 0, mellan = 0.09, styrka = 0.12) => toner.forEach((q, i) => guld(q, om + i * mellan, styrka));
/** Tung sten som slår i. */
const sten = (styrka: number, hz = 90, om = 0) => glid(hz, hz * 0.45, 0.34, styrka, om);
/** e, f, g, a, h, c och d: skalan som allt i öknen går i. */
const SKALA = [329.6, 349.2, 392, 440, 493.9, 523.3, 587.3, 659.3, 698.5, 784, 880, 987.8, 1046.5, 1174.7, 1318.5], s = (n: number) => SKALA[Math.max(0, Math.min(SKALA.length - 1, n))];
/** Kobrans visa. De två verserna är en melodi, och när hon vaknar har man hört hela. */
export const VISAN = [0, 2, 3, 4, 3, 1, 4, 5, 7, 5, 4, 3, 2, 0].map((n) => s(n));
const FORSTA = OKEN.orm.verser.reduce<number[]>((a, q) => [...a, (a.at(-1) ?? 0) + q.length], [0]);
/** En kamel: ett långt brum som öppnar sig. */
const brol = (hojd: number, styrka = 0.09, om = 0) => (tonen(118 * hojd, 164 * hojd, 0.34, { typ: 'sawtooth', styrka, om }), tonen(164 * hojd, 96 * hojd, 0.62, { typ: 'sawtooth', styrka, om: om + 0.3 }), brus(0.5, 420 * hojd, styrka * 1.6, om + 0.15));
const fladder = (n: number, styrka: number) => Array.from({ length: n }, (_, i) => ['vingar', styrka * (1 - i * 0.18), i * 0.07, { fart: 1.7 + i * 0.12, langd: 0.3 }] as const).map((q) => [...q] as NonNullable<Later['in']>[number]);

type Rad = (h: Pick<Handelse, 'nr' | 'z'>, liten: boolean) => Later;
export const LJUD: Record<string, Rad> = {
  // ---------- Soluret och den heta sanden ----------
  het: (_, liten) => ({ in: [['anga', 0.3, 0, { fart: 1.6, langd: 0.35 }]], annars: () => brus(0.25, 3200, 0.2), ton: () => glid(liten ? 700 : 520, liten ? 1250 : 920, 0.13, 0.12) }),
  sval: () => ({ in: [['anga', 0.14, 0, { fart: 0.8, langd: 0.5 }]], ton: () => glid(392, 262, 0.24, 0.07) }),
  puff: () => ({ in: [['anga', 0.24, 0, { fart: 1.3, langd: 0.3 }], ['tass-sand', 0.4]], annars: () => brus(0.16, 2200, 0.2) }),
  tillbaka: (_, liten) => ({ in: [['svep', 0.26, 0, { fart: 1.2 }]], ton: () => glid(liten ? 523 : 392, liten ? 988 : 740, 0.22, 0.12) }),
  landar: () => ({ in: [['tass-sand', 0.6], ['grus', 0.16, 0, { langd: 0.3 }]], annars: () => ljud.duns(0.18) }),
  tar: () => ({ in: [['klunk', 0.34, 0, { fart: 0.9 }], ['gnissel', 0.1, 0.06, { fart: 0.6, langd: 0.4 }]], ton: () => strang(s(0), 0, 0.12) }),
  klick: () => ({ in: [['las', 0.4, 0, { fart: 0.8 }], ['sten-duns', 0.4]], ton: () => luta([s(0), s(4), s(7)]) }),
  timme: (h) => ({ in: [['ding', 0.32, 0, { nr: 0, fart: h.nr ? 0.8 : 0.72 }], ['svep', 0.2, 0.05, { fart: 0.5 }]], ton: () => (guld(h.nr ? s(4) : s(0), 0, 0.2, 1.4), glid(h.nr ? 196 : 262, h.nr ? 262 : 196, 0.6, 0.07, 0.05)) }),
  hemma: () => ({ in: [['sten-duns', 0.3, 0, { fart: 0.9 }]], ton: () => sten(0.14) }),
  pekar: () => ({ in: [['glitter', 0.24]], ton: () => klang([s(7), s(11), s(14)], 0, 0.12) }),
  graver: () => ({ in: [['grav', 0.5], ['tass-sand', 0.3, 0.05]], annars: () => brus(0.16, 1200, 0.3) }),
  // ---------- Solporten ----------
  hack: (h) => ({ in: [['sten-duns', 0.44, 0, { fart: 0.8 + (h.nr ?? 1) * 0.08 }], ['klunk', 0.24, 0.03]], ton: () => strang(s((h.nr ?? 1) * 2 - 2), 0, 0.2) }),
  glider: (h) => ({ in: [['sten-rullar', 0.34, 0, { langd: 0.8, fart: h.nr ? 1 : 0.8 }]], annars: () => brus(0.5, 320, 0.3) }),
  slinter: () => ({ in: [['sten-rullar', 0.3, 0, { langd: 0.5, fart: 1.3 }], ['sten-duns', 0.4, 0.3]], ton: () => glid(330, 175, 0.4, 0.12) }),
  formorkelse: () => ({ in: [['sten-duns', 0.6, 0, { fart: 0.6 }], ['glitter', 0.24, 0.3], ['uggla', 0.12, 1.3, { dovt: 1800 }]], ton: () => (glid(262, 98, 1.6, 0.16), klang([s(12), s(9), s(7), s(4)], 0.2, 0.22, 0.09)) }),
  solport: () => ({ in: [['sten-rullar', 0.6, 0, { fart: 0.7 }], ['jordras', 0.24, 0.1]], annars: () => brus(0.9, 260, 0.5), ton: () => sten(0.26, 80, 0.7) }),
  ljusnar: () => ({ in: [['fagel', 0.16, 0.7]], ton: () => (glid(98, 262, 1.4, 0.09), klang([s(4), s(7), s(9), s(12)], 0.2, 0.18, 0.08)) }),
  // ---------- Kaktussaften ----------
  kudde: () => ({ in: [['klafs', 0.5, 0, { fart: 0.8 }], ['studs', 0.34, 0, { fart: 0.7 }]], annars: () => brus(0.2, 700, 0.4), ton: () => glid(130, 390, 0.2, 0.2) }),
  nyser: () => ({ in: [['snoras', 0.4, 0, { fart: 1.5, langd: 0.5 }], ['plask', 0.24, 0.16, { fart: 1.4 }]], annars: () => brus(0.3, 2400, 0.4), ton: () => (glid(520, 880, 0.16, 0.12), glid(980, 240, 0.2, 0.16, 0.17)) }),
  saft: (_, liten) => ({ in: [['klafs', 0.4, 0, { fart: 1.3 }], ['glitter', 0.24]], ton: () => (glid(262, 1046, 0.32, 0.12, 0, 'triangle'), luta([s(4), s(7), s(11), s(14)].map((q) => (liten ? q : q / 2)), 0.05, 0.06, 0.13)) }),
  saftslut: () => ({ in: [['svep', 0.2, 0, { fart: 0.7 }]], ton: () => glid(740, 294, 0.5, 0.1, 0, 'triangle') }),
  saftplask: () => ({ in: [['klafs', 0.3], ['plums-liten', 0.14, 0, { fart: 1.4 }]], annars: () => brus(0.16, 1500, 0.24) }),
  // ---------- Grottan ----------
  fackla: () => ({ in: [['anga', 0.4, 0, { fart: 0.8, langd: 0.7 }], ['svep', 0.3, 0, { fart: 0.7 }]], annars: () => brus(0.5, 900, 0.4), ton: () => glid(110, 294, 0.6, 0.12) }),
  nosar: () => ({ in: [['snus', 0.26], ['snoras', 0.2, 0.35, { fart: 1.6, langd: 0.4 }]] }),
  tillfatet: () => ({ in: [['svep', 0.3, 0, { fart: 0.6 }]], ton: () => glid(147, 220, 0.5, 0.09) }),
  eldfat: (h) => ({ in: [['anga', 0.5, 0, { fart: 0.65, langd: 0.9 }], ['svep', 0.34, 0, { fart: 0.55 }]], annars: () => brus(0.7, 700, 0.5), ton: () => (glid(98, 262, 0.8, 0.15), luta([s(0), s(2), s(4), s(7)].map((q) => q * (1 + 0.5 * ((h.nr ?? 0) % 2))), 0.12, 0.12, 0.13)) }),
  tands: () => ({ in: [['anga', 0.34, 0, { fart: 0.9, langd: 0.5 }]], annars: () => brus(0.3, 900, 0.3), ton: () => glid(131, 262, 0.35, 0.1) }),
  sprakar: () => ({ in: [['tra-knak', 0.2, 0, { fart: 1.7, langd: 0.2 }]], annars: () => ljud.knak(3) }),
  slocknar: () => ({ in: [['anga', 0.44, 0, { fart: 0.55, langd: 1.2 }]], annars: () => brus(0.8, 1600, 0.3), ton: () => glid(262, 82, 0.9, 0.16) }),
  blasut: () => ({ in: [['svep', 0.4, 0, { fart: 0.5 }], ['anga', 0.24, 0.1, { fart: 0.7 }]], annars: () => brus(0.6, 800, 0.4) }),
  morkradd: (_, liten) => ({ in: [[liten ? 'yl-liten' : 'yl-stor', 0.16, 0, { fart: 1.4, langd: 0.45, dovt: 1800 }]], ton: () => glid(liten ? 700 : 420, liten ? 520 : 300, 0.4, 0.06) }),
  sandgrav: () => ({ in: [['grav', 0.5, 0, { fart: 0.9 }], ['grus', 0.24, 0.05]], annars: () => brus(0.2, 900, 0.34) }),
  sandborta: () => ({ in: [['jordras', 0.44, 0, { fart: 1.1 }]], annars: () => brus(0.7, 500, 0.5), ton: () => luta([s(2), s(4), s(7)], 0.2) }),
  gnager: (h) => ({ in: [['rep-knak', 0.3, 0, { fart: 1.4 + (h.nr ?? 0) * 0.05, langd: 0.25 }], ['mums', 0.14, 0, { fart: 1.4 }]], annars: () => ljud.knak(2) }),
  repetav: () => ({ in: [['rep-knak', 0.6], ['svep', 0.4, 0.05, { fart: 0.8 }]], ton: () => strang(147, 0, 0.26, 0.9) }),
  bronere: () => ({ in: [['tra-brak', 0.4, 0, { fart: 0.8 }], ['tra-duns', 0.6, 0.04, { fart: 0.7 }], ['plask', 0.24, 0.1]], annars: () => ljud.duns(0.5), ton: () => luta([s(0), s(4), s(7), s(9)], 0.3) }),
  mossvaknar: () => ({ in: [['is-klirr', 0.1, 0, { fart: 1.7, langd: 0.3 }], ...fladder(2, 0.14)], ton: () => [0, 0.09, 0.16].forEach((om, i) => glid(2350 + i * 260, 2900 + i * 200, 0.05, 0.045, om)) }),
  fladdrar: () => ({ in: fladder(4, 0.34), annars: () => brus(0.6, 1400, 0.4), ton: () => [0, 0.08, 0.15, 0.24].forEach((om, i) => glid(2600 - i * 130, 3100, 0.05, 0.05, om)) }),
  skingras: () => ({ in: [...fladder(4, 0.4), ['svep', 0.24, 0.05]], ton: () => (glid(880, 2100, 0.4, 0.06), luta([s(4), s(7), s(11)], 0.12)) }),
  fladder: () => ({ in: fladder(1, 0.16) }),
  buffas: () => ({ in: [['studs', 0.3, 0, { fart: 1.3 }], ...fladder(1, 0.2)], ton: () => glid(440, 262, 0.18, 0.11) }),
  // ---------- Kamelerna ----------
  pakamel: (_, liten) => ({ in: [['studs', 0.34, 0, { fart: liten ? 1.2 : 0.95 }]], ton: () => (glid(liten ? 392 : 262, liten ? 660 : 440, 0.16, 0.12), brol(liten ? 1.2 : 1, 0.04, 0.12)) }),
  reser: () => ({ in: [['snoras', 0.16, 0, { fart: 0.8, langd: 0.6 }]], ton: () => brol(1, 0.08) }),
  start: () => ({ in: [['bjallror', 0.24]], ton: () => (brol(1.25, 0.07), luta([s(4), s(4), s(7)], 0, 0.16, 0.18)) }),
  takt: () => ({ ton: () => strang(s(7), 0, 0.12, 0.3) }),
  kamelhopp: (_, liten) => ({ in: [['svep', 0.24, 0, { fart: 0.8 }]], ton: () => glid(liten ? 294 : 220, liten ? 587 : 440, 0.24, 0.12) }),
  hojtar: () => ({ in: [['skall-liten', 0.5]] }),
  rycker: () => ({ in: [['rep-knak', 0.34, 0, { fart: 1.3 }], ['bjallror', 0.12]] }),
  vagrar: () => ({ in: [['grus', 0.4], ['snoras', 0.16, 0.1, { fart: 0.7, langd: 0.6 }]], annars: () => ljud.duns(0.2), ton: () => brol(1.1, 0.1) }),
  sjohov: () => ({ in: [['plask', 0.2, 0, { fart: 1.2 }]], annars: () => brus(0.14, 900, 0.3) }),
  hov: () => ({ in: [['tass-sand', 0.6, 0, { fart: 0.75 }], ['grus', 0.08, 0, { langd: 0.2 }]], annars: () => brus(0.09, 420, 0.24) }),
  snubblar: () => ({ in: [['tra-duns', 0.4, 0, { fart: 0.9 }], ['grus', 0.3]], annars: () => ljud.duns(0.3), ton: () => brol(1.5, 0.08) }),
  mal: (h, liten) => ({ in: [['bjallror', 0.34], ['glitter', 0.2]], ton: () => luta(h.nr === 1 ? [s(4), s(7), s(9)] : [s(4), s(7), s(9), s(11), s(14)], liten ? 0.05 : 0, 0.1, 0.17) }),
  krans: () => ({ in: [['tass-lov', 0.5], ['glitter', 0.24, 0.1]], ton: () => klang([s(7), s(9), s(11), s(14)], 0.1) }),
  rygg: (_, liten) => ({ in: [['studs', 0.3, 0, { fart: liten ? 1.25 : 0.9 }]], ton: () => glid(liten ? 330 : 220, liten ? 494 : 330, 0.15, 0.1) }),
  spottar: () => ({ in: [['snark', 0.2, 0, { fart: 1.5, langd: 0.5 }], ['klafs', 0.34, 0.5, { fart: 1.2 }]], annars: () => brus(0.2, 900, 0.3, 0.4), ton: () => glid(190, 720, 0.13, 0.16, 0.5) }),
  blot: () => ({ in: [['klafs', 0.6, 0, { fart: 0.8 }], ['plums-liten', 0.3]], annars: () => brus(0.3, 800, 0.4), ton: () => glid(330, 150, 0.2, 0.13) }),
  vilreser: () => ({ in: [['grus', 0.18]], ton: () => brol(0.85, 0.09) }),
  vilstar: () => ({ in: [['tass-sand', 0.5, 0, { fart: 0.7 }]], ton: () => luta([s(2), s(4)], 0, 0.12, 0.1) }),
  villagger: () => ({ in: [['snark', 0.14, 0.1, { fart: 1.2, langd: 0.8 }]], ton: () => brol(0.7, 0.06) }),
  villigger: () => ({ in: [['tass-sand', 0.5, 0, { fart: 0.6 }], ['grus', 0.24]], annars: () => ljud.duns(0.2) }),
  dadlar: () => ({ in: [['tass-lov', 0.34]], ton: () => strang(s(4), 0, 0.12) }),
  dadelslapp: () => ({ in: [['plopp', 0.24]], ton: () => glid(523, 349, 0.14, 0.09) }),
  klasen: () => ({ in: [['tra-knak', 0.34, 0, { fart: 1.3 }], ['tass-lov', 0.5, 0.05], ['plopp', 0.34, 0.24]], annars: () => ljud.knak(3), ton: () => luta([s(7), s(9)], 0.1) }),
  mumlar: () => ({ in: [['snoras', 0.14, 0, { fart: 0.7, langd: 0.5 }]], ton: () => brol(1.1, 0.05) }),
  mumsar: () => ({ in: [['mums', 0.4, 0, { fart: 0.75 }]], annars: () => ljud.knak(2) }),
  karavansteg: (h) => ({ in: [['tass-sand', 0.24, 0, { fart: 0.7 }], ['bjallror', 0.05, 0, { fart: 1 + (h.nr ?? 0) * 0.12, langd: 0.4 }]] }),
  // ---------- Kamelryggarna i den heta sanden ----------
  // Varje kamel har sin ton, så att det blir en visa ju längre de kommer.
  kamelrygg: (h, liten) => { const n = (h.nr ?? 0) % 5; return { in: [['studs', 0.32, 0, { fart: liten ? 1.25 : 0.9 }], ['bjallror', 0.12, 0.04, { fart: 1 + n * 0.08, langd: 0.5 }]], ton: () => (glid(liten ? 330 : 220, liten ? 494 : 330, 0.15, 0.09), strang(s(2 + n * 2), liten ? 0.02 : 0, 0.13)) }; },
  kallad: (_, liten) => ({ in: liten ? [['grus', 0.22, 0.05]] : [['rep-knak', 0.34, 0, { fart: 1.3 }], ['bjallror', 0.12], ['grus', 0.2, 0.1]], ton: () => brol(liten ? 0.95 : 1.2, 0.06, 0.12) }),
  vitan: () => ({ in: [['bjallror', 0.16, 0, { fart: 0.85 }], ['snoras', 0.12, 0.05, { fart: 0.8, langd: 0.4 }]] }),
  gick: () => ({ in: [['snoras', 0.12, 0, { fart: 0.75, langd: 0.5 }]], ton: () => glid(330, 247, 0.22, 0.06) }),
  brann: (_, liten) => ({ in: [['anga', 0.3, 0, { fart: 1.5, langd: 0.5 }], ['studs', 0.24, 0.02]], annars: () => brus(0.2, 3200, 0.3), ton: () => glid(liten ? 620 : 420, liten ? 1240 : 880, 0.16, 0.13) }),
  karavanreser: () => ({ in: [['snoras', 0.16, 0, { fart: 0.8, langd: 0.6 }], ['bjallror', 0.2, 0.2]], ton: () => (brol(1, 0.08), brol(1.2, 0.06, 0.25)) }),
  karavangar: () => ({ in: [['bjallror', 0.26], ['tass-sand', 0.5, 0, { fart: 0.7 }]], ton: () => luta([s(4), s(4), s(7)], 0, 0.16, 0.16) }),
  skenar: () => ({ in: [['bjallror', 0.36], ['grus', 0.4], ['svep', 0.3, 0.1, { fart: 0.7 }]], ton: () => (brol(1.3, 0.11), luta([s(4), s(7), s(9), s(11)], 0.05, 0.09, 0.18)) }),
  framme: () => ({ in: [['tass-sand', 0.5, 0, { fart: 0.6 }], ['glitter', 0.24], ['bjallror', 0.2, 0.1]], ton: () => luta([s(4), s(7), s(9), s(11), s(14)], 0.05, 0.1, 0.17) }),
  // ---------- Oasen, skarabén och den lösa sanden ----------
  hatt: () => ({ in: [['plopp', 0.4, 0, { fart: 0.9 }]], ton: () => glid(330, 784, 0.18, 0.12) }),
  kliar: () => ({ in: [['grus', 0.2, 0, { fart: 1.4, langd: 0.3 }]], ton: () => brol(1.4, 0.05) }),
  rapar: () => ({ in: [['rap', 0.5, 0, { fart: 0.8 }]], annars: () => tonen(110, 70, 0.6, { typ: 'sawtooth', styrka: 0.12 }) }),
  hagring: () => ({ in: [['glitter', 0.2]], ton: () => klang([s(14), s(11), s(8), s(5)], 0, 0.12, 0.08) }),
  baggen: () => ({ in: [...fladder(2, 0.3)], ton: () => (glid(180, 420, 0.4, 0.1, 0, 'sawtooth'), strang(s(4), 0, 0.12)) }),
  stark: () => ({ in: [['studs', 0.4, 0, { fart: 0.6 }], ['glitter', 0.24]], ton: () => (glid(98, 392, 0.4, 0.2, 0, 'triangle'), luta([s(0) / 2, s(4) / 2, s(0), s(4), s(7)], 0.04, 0.07, 0.19)) }),
  starkslut: () => ({ in: [['svep', 0.24, 0, { fart: 0.8 }]], ton: () => glid(392, 131, 0.5, 0.13, 0, 'triangle') }),
  bollrullar: (h) => ({ in: [['sten-rullar', 0.34, 0, { fart: h.nr ? 0.95 : 0.7, langd: 0.6 }]], annars: () => brus(0.3, 240, 0.3) }),
  bollstretar: (_, liten) => ({ in: [['snoras', 0.16, 0, { fart: liten ? 1.6 : 1, langd: 0.3 }]], ton: () => glid(liten ? 420 : 250, liten ? 460 : 280, 0.3, 0.05) }),
  bollner: () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.7 }], ['grus', 0.34]], annars: () => ljud.duns(0.4), ton: () => sten(0.24, 70) }),
  murspricka: (h) => ({ in: [['is-knak', 0.44, 0, { fart: 0.7, dovt: 1800 }], ['sten-duns', 0.5, 0, { fart: 0.8 }], ['grus', 0.24, 0.1]], annars: () => ljud.knak(6), ton: () => sten(0.2 + 0.05 * (h.nr ?? 1), 84) }),
  murkrasch: () => ({ in: [['tra-brak', 0.34, 0, { fart: 0.6 }], ['jordras', 0.7], ['sten-duns', 0.8, 0.02, { fart: 0.7 }], ['sten-duns', 0.5, 0.24], ['sten-duns', 0.4, 0.42, { fart: 1.1 }]], annars: () => brus(1, 420, 0.8), ton: () => (sten(0.4, 80), luta([s(0), s(4), s(7), s(9), s(11)], 0.35, 0.1, 0.18)) }),
  bollduns: () => ({ in: [['sten-duns', 0.8, 0, { fart: 0.6 }], ['jordras', 0.3]], annars: () => ljud.duns(0.6), ton: () => sten(0.4, 70) }),
  bollblubb: () => ({ in: [['bubblor', 0.6, 0, { fart: 0.6 }], ['plums-stor', 0.24, 0.2, { fart: 0.6, dovt: 800 }], ['rap', 0.24, 1.2, { fart: 0.8 }]], annars: () => brus(0.8, 300, 0.4), ton: () => glid(160, 55, 1.2, 0.18) }),
  sjunker: () => ({ in: [['klafs', 0.34, 0, { fart: 0.6 }]], annars: () => brus(0.3, 400, 0.3), ton: () => glid(262, 165, 0.35, 0.1) }),
  sandplums: () => ({ in: [['klafs', 0.5, 0, { fart: 0.7 }], ['grus', 0.3]], annars: () => brus(0.3, 600, 0.4), ton: () => glid(196, 82, 0.3, 0.17) }),
  sprattlar: (_, liten) => ({ in: [['tass-sand', 0.4, 0, { fart: 1.5 }]], ton: () => glid(liten ? 660 : 420, liten ? 880 : 560, 0.08, 0.06) }),
  fastnar: () => ({ in: [['klafs', 0.4, 0, { fart: 0.6 }]], annars: () => brus(0.25, 420, 0.3), ton: () => glid(220, 131, 0.4, 0.13) }),
  blubb: () => ({ in: [['bubblor', 0.44, 0, { fart: 0.7, langd: 0.7 }]], annars: () => brus(0.4, 320, 0.3), ton: () => glid(131, 262, 0.14, 0.12) }),
  drasupp: () => ({ in: [['klafs', 0.3, 0, { fart: 0.9 }], ['rep-knak', 0.16, 0.05]], ton: () => glid(175, 330, 0.5, 0.12) }),
  sandrap: () => ({ in: [['rap', 0.5, 0, { fart: 0.65 }]], annars: () => tonen(90, 55, 0.7, { typ: 'sawtooth', styrka: 0.13 }) }),
  guppar: () => ({ in: [['plopp', 0.24, 0, { fart: 0.7 }]], ton: () => glid(196, 294, 0.12, 0.08) }),
  kork: () => ({ in: [['plopp', 0.7, 0, { fart: 0.75 }], ['svep', 0.3, 0.03, { fart: 1.2 }]], annars: () => brus(0.08, 1200, 0.5), ton: () => glid(165, 880, 0.24, 0.22) }),
  sandlandar: () => ({ in: [['tass-sand', 0.6], ['sten-duns', 0.24]], annars: () => ljud.duns(0.24) }),
  sandskutt: (h) => ({ in: [['tass-sand', 0.6, 0, { fart: 1.1 }]], annars: () => brus(0.1, 900, 0.3), ton: () => strang(s(h.nr ?? 0), 0, 0.12, 0.35) }),
  // ---------- Ormen och hennes visa ----------
  raknar: () => ({ in: [['tra-knak', 0.2, 0, { fart: 1.6, langd: 0.12 }]], ton: () => strang(s(0) / 2, 0, 0.1, 0.2) }),
  ton: (h, liten) => ({ in: liten ? [['skall-liten', 0.26, 0, { fart: 1.1 }]] : [], ton: () => { const hz = VISAN[(h.nr ?? 0) % VISAN.length]; strang(liten ? hz * 2 : hz, 0, liten ? 0.17 : 0.24, liten ? 0.55 : 0.95); if (!liten) glid(hz / 2, hz / 2, 0.7, 0.09); } }),
  falsk: (_, liten) => ({ in: [['gnissel', 0.12, 0, { fart: 1.2, langd: 0.25 }]], ton: () => (strang(liten ? 622 : 311, 0, 0.12, 0.25), strang(liten ? 659 : 330, 0.02, 0.1, 0.25)) }),
  strang: () => ({ in: [['rep-knak', 0.12, 0, { fart: 1.3, langd: 0.2 }]] }),
  // Hon spelar upp versen de ska härma, i bas.
  svar: (h) => ({ ton: () => VISAN.slice(FORSTA[h.nr ?? 0], FORSTA[(h.nr ?? 0) + 1]).forEach((hz, i) => (glid(hz / 2, hz / 2, 0.2, 0.17, i * 0.14, 'triangle'), glid(hz, hz, 0.12, 0.04, i * 0.14))) }),
  gasp: () => ({ in: [['anga', 0.34, 0, { fart: 0.45, langd: 1.6, dovt: 1400 }]], annars: () => brus(1.2, 500, 0.24), ton: () => glid(196, 110, 1.4, 0.13) }),
  trappa: () => ({ in: [['svep', 0.34, 0, { fart: 0.5 }], ['sten-duns', 0.5, 0.7, { fart: 0.7 }], ['glitter', 0.24, 0.7]], ton: () => luta([s(0), s(2), s(4), s(7), s(9), s(11), s(14)], 0.1, 0.11, 0.17) }),
  paorm: (_, liten) => ({ in: [['studs', 0.24, 0, { fart: liten ? 1.2 : 0.9 }]], ton: () => strang(liten ? s(4) : s(0), 0, 0.12) }),
  avorm: (_, liten) => ({ in: [['tass-sten', 0.6]], ton: () => strang(liten ? s(9) : s(4), 0, 0.14) }),
  // ---------- Solsalen, bilden och timglaset ----------
  bollvaknar: () => ({ in: [['glitter', 0.34], ['anga', 0.24, 0, { fart: 0.8, langd: 0.6 }]], ton: () => (glid(131, 523, 0.7, 0.13), klang([s(4), s(7), s(11)], 0.2)) }),
  retur: (h, liten) => ({ in: [['svep', 0.3, 0, { fart: 1.2 }]], ton: () => (guld(s((liten ? 7 : 4) + ((h.nr ?? 0) % 6)), 0, 0.19, 0.6), glid(liten ? 880 : 440, liten ? 440 : 880, 0.2, 0.06)) }),
  fangad: () => ({ in: [['studs', 0.24]], ton: () => guld(s(4), 0, 0.12, 0.4) }),
  missboll: () => ({ in: [['studs', 0.3, 0, { fart: 0.7 }], ['svep', 0.2]], ton: () => glid(523, 220, 0.34, 0.13) }),
  lampa: (h) => ({ in: [['glitter', 0.3], ['ding', 0.14, 0, { nr: 0 }]], ton: () => klang([s(4), s(7), s(9 + (h.nr ?? 0) * 2)], 0, 0.1, 0.16) }),
  stiger: () => ({ in: [['svep', 0.34, 0, { fart: 0.5 }]], ton: () => glid(262, 1046, 1.1, 0.11) }),
  traffad: () => ({ in: [['ding', 0.4, 0, { nr: 0, fart: 0.7 }], ['glitter', 0.4]], ton: () => (guld(s(0), 0, 0.24, 1.8), klang([s(4), s(7), s(11), s(14)], 0.1)) }),
  // ---------- Stenhundarna vid pyramiden ----------
  vakt: (h) => ({ in: [['sten-duns', 0.4, 0, { fart: h.nr ? 0.72 : 1 }]], annars: () => ljud.duns(0.2), ton: () => strang(s(h.nr ? 0 : 4), 0, 0.12) }),
  vakthopp: (h) => ({ in: [['sten-duns', 0.62, 0, { fart: 0.55 }], ['sten-rullar', 0.4, 0.05, { langd: 0.7, fart: 0.8 }]], annars: () => brus(0.5, 260, 0.4), ton: () => klang([s(0), s(4), s(7), s(9 + (h.nr ?? 1))], 0.05, 0.12) }),
  stenport: () => ({ in: [['sten-rullar', 0.6, 0, { fart: 0.6 }], ['jordras', 0.24, 0.1], ['glitter', 0.2, 0.5]], annars: () => brus(0.9, 240, 0.5), ton: () => sten(0.26, 80, 0.7) }),
  smalter: () => ({ in: [['anga', 0.4, 0, { fart: 0.5, langd: 1.6 }], ['glitter', 0.2, 0.3]], annars: () => brus(1.2, 700, 0.3), ton: () => glid(392, 131, 1.6, 0.11) }),
  mumietittar: () => ({ in: [['gnissel', 0.12, 0, { fart: 0.5, langd: 0.7 }]], ton: () => glid(147, 175, 0.5, 0.1) }),
  mumienickar: () => ({ in: [['papper', 0.2, 0, { fart: 0.8 }]], ton: () => luta([s(4), s(7)], 0, 0.18, 0.16) }),
  kistan: () => ({ in: [['gnissel', 0.24, 0, { fart: 0.6 }], ['lucka', 0.34, 0.1, { fart: 0.7 }], ['glitter', 0.4, 0.5]], ton: () => klang([s(4), s(7), s(9), s(11), s(14)], 0.45, 0.1, 0.15) }),
  iglaset: (_, liten) => ({ in: [['tass-sand', 0.6], ['is-klirr', 0.12, 0, { fart: 0.8, langd: 0.5 }]], ton: () => guld(liten ? s(7) : s(4), 0, 0.12, 0.6) }),
  glasstangs: () => ({ in: [['lucka', 0.4, 0, { fart: 0.8 }], ['ding', 0.2, 0.05, { nr: 0, fart: 1.2 }]], ton: () => guld(s(0), 0.05, 0.16, 1.2) }),
  lucka: () => ({ in: [['lucka', 0.34], ['grus', 0.3, 0.1, { langd: 0.8 }]], annars: () => brus(0.5, 1600, 0.3), ton: () => strang(s(0) / 2, 0, 0.14) }),
  plopp: (_, liten) => ({ in: [['plopp', 0.6, 0, { fart: liten ? 1.1 : 0.8 }], ['tass-sand', 0.4]], ton: () => glid(liten ? 330 : 220, liten ? 880 : 600, 0.16, 0.16) }),
  begravd: () => ({ in: [['jordras', 0.24, 0, { langd: 0.6 }]], annars: () => brus(0.4, 700, 0.4), ton: () => glid(330, 131, 0.4, 0.12) }),
  gong: (h) => ({ in: [['ding', 0.6, 0, { nr: 0, fart: 0.62 + 0.07 * (h.nr ?? 0) }]], ton: () => guld(s(h.nr ?? 0), 0, 0.26, 2.2) }),
  vaning: (h) => ({ in: [['glitter', 0.24], ['klunk', 0.34]], ton: () => luta([s(h.nr ?? 0), s((h.nr ?? 0) + 2), s((h.nr ?? 0) + 4)], 0, 0.09, 0.18) }),
  drar: (_, liten) => ({ in: [['klunk', 0.4, 0, { fart: liten ? 1.2 : 0.9 }]], ton: () => strang(liten ? s(7) : s(4), 0, 0.18) }),
  vander: () => ({ in: [['sten-rullar', 0.5, 0, { fart: 0.6, langd: 2.4 }], ['svep', 0.5, 0, { fart: 0.4 }], ['jordras', 0.24, 0.3]], annars: () => brus(1.6, 400, 0.5), ton: () => [0, 1, 2, 3, 4, 5].forEach((i) => glid(147 + i * 40, 220 + i * 60, 0.4, 0.09, i * 0.34)) }),
  halls: () => ({ in: [['lucka', 0.5], ['grus', 0.5, 0.05]], annars: () => brus(0.6, 1500, 0.4), ton: () => glid(262, 523, 0.3, 0.12) }),
  uthalld: (_, liten) => ({ in: [['tass-sten', 0.6], ['grus', 0.24]], annars: () => ljud.duns(0.24), ton: () => strang(liten ? s(9) : s(4), 0, 0.16) }),
  // ---------- Mattan ----------
  tofs: () => ({ in: [['rep-knak', 0.2, 0, { fart: 1.2 }], ['papper', 0.2, 0, { fart: 0.7 }]], ton: () => strang(s(2), 0, 0.16) }),
  rullar: (h) => ({ in: [['svep', 0.44, 0, { fart: 0.6 }], ['tass-lov', 0.24]], annars: () => brus(0.4, 700, 0.34), ton: () => luta([s((h.nr ?? 1) * 2 - 2), s((h.nr ?? 1) * 2)], 0, 0.1, 0.18) }),
  vaknar: () => ({ in: [['svep', 0.34, 0, { fart: 0.8 }], ['snoras', 0.2, 0.2, { fart: 1.4, langd: 0.5 }], ['glitter', 0.3, 0.3]], ton: () => (glid(220, 880, 0.6, 0.12), luta([s(4), s(7), s(9), s(11)], 0.3)) }),
  lyfter: () => ({ in: [['svep', 0.6, 0, { fart: 0.45 }]], annars: () => brus(0.9, 700, 0.4), ton: () => luta([s(0), s(4), s(7), s(9), s(11), s(14)], 0.05, 0.08, 0.18) }),
  mattskutt: (_, liten) => ({ in: [['svep', 0.24, 0, { fart: 1.3 }]], ton: () => glid(liten ? 494 : 330, liten ? 880 : 587, 0.18, 0.11) }),
  kruka: () => ({ in: [['is-klirr', 0.4, 0, { fart: 0.7, dovt: 3200 }], ['sten-duns', 0.4]], annars: () => ljud.knak(6), ton: () => glid(392, 196, 0.2, 0.11) }),
  luckaupp: () => ({ in: [['lucka', 0.5], ['tra-duns', 0.4]], ton: () => strang(s(7), 0, 0.17) }),
  krok: () => ({ in: [['ding', 0.24, 0, { nr: 0, fart: 0.9 }], ['rep-knak', 0.34, 0.03]], ton: () => strang(s(0) / 2, 0, 0.26, 0.9) }),
  studs: (h) => { const k = klam((h.nr ?? 5) / 10, 0.3, 1); return { in: [['studs', 0.5 * k, 0, { fart: 0.8 }], ['tra-duns', 0.4 * k]], annars: () => ljud.duns(0.4 * k), ton: () => glid(330, 175, 0.24, 0.16 * k) }; },
  slungas: () => ({ in: [['svep', 0.7, 0, { fart: 0.55 }]], annars: () => brus(0.7, 900, 0.5), ton: () => (glid(262, 1046, 0.7, 0.14), luta([s(4), s(7), s(11), s(14)], 0.1, 0.07)) }),
  viks: () => ({ in: [['papper', 0.34, 0, { fart: 0.6 }], ['svep', 0.3, 0, { fart: 0.9 }]], ton: () => glid(523, 330, 0.24, 0.1) }),
  ratar: () => ({ in: [['papper', 0.24, 0, { fart: 1 }], ['svep', 0.2]], ton: () => glid(330, 587, 0.2, 0.1) }),
  upp: () => ({ in: [['svep', 0.7, 0, { fart: 0.4 }], ['anga', 0.24, 0, { fart: 0.5 }]], annars: () => brus(1.1, 800, 0.5), ton: () => (glid(131, 784, 1.6, 0.14), luta([s(0), s(2), s(4), s(7), s(9), s(11), s(12), s(14)], 0.2, 0.15, 0.16)) }),
  bladen: (h) => ({ in: [['sten-rullar', 0.5, 0, { fart: h.nr ? 0.9 : 0.7, langd: 1.2 }], ['sten-duns', 0.5, 1]], annars: () => brus(0.9, 260, 0.5), ton: () => sten(0.24, 74, 1) }),
  mattlandar: () => ({ in: [['tass-lov', 0.5], ['svep', 0.34, 0, { fart: 0.6 }]], annars: () => ljud.duns(0.3), ton: () => luta([s(11), s(7), s(4)], 0.05, 0.12) }),
  // ---------- Tidsmaskinen ----------
  strale: () => ({ in: [['glitter', 0.5], ['ding', 0.24, 0, { nr: 0, fart: 0.7 }]], ton: () => (glid(262, 1318, 0.8, 0.12), klang([s(7), s(11), s(14)], 0.3)) }),
  timtand: (h) => ({ in: [['klick', 0.3, 0, { fart: 0.9 }]], ton: () => guld(s(h.nr ?? 0), 0, 0.13, 0.5) }),
  skalv: () => ({ in: [['jordras', 0.7, 0, { fart: 0.8 }], ['sten-rullar', 0.6, 0.1, { fart: 0.6 }]], annars: () => brus(1.8, 200, 0.8), ton: () => ljud.mullra(1.8) }),
  kabinen: () => ({ in: [['hydraulik', 0.44, 0, { fart: 0.8 }], ['sten-rullar', 0.34, 0, { fart: 0.8 }]], ton: () => glid(98, 294, 1.7, 0.14) }),
  kabinuppe: () => ({ in: [['klunk', 0.6, 0, { fart: 0.7 }], ['sten-duns', 0.5], ['anga', 0.34, 0.1]], ton: () => (sten(0.24), klang([s(0), s(4), s(7), s(11)], 0.1, 0.12)) }),
  kabindorr: () => ({ in: [['anga', 0.3, 0, { langd: 0.6 }], ['dorr', 0.34, 0, { fart: 0.8 }]], ton: () => luta([s(4), s(7), s(9), s(14)], 0.2, 0.12, 0.16) }),
};
export function spelaOknen(v: Varld, h: Handelse, liten: boolean): boolean {
  const f = h.typ.startsWith('oken:') && LJUD[h.typ.slice(5)], [a, b] = v.hundar;
  if (f && Math.abs(h.z - (a.z + b.z) / 2) < 34) spelaLater(f(h, liten), klam((h.x - (a.x + b.x) / 2) / 12, -1, 1));
  return !!f;
}

let droppe = 1, eko = 0, tass = 0, tasslar = 0, steg = -1, stilla = 0, drone = 0;
/** Det som går runt: vinden över sanden, mörkret i grottan, sanden som rinner och elden. Anropas i varje bild. */
export function slingorna(vy: Varldsvy, dt: number) {
  const v = vy.v, o = iOknen(v), [A, B] = v.hundar, z = (A.z + B.z) / 2, y = (A.y + B.y) / 2;
  stilla = v.stegNr === steg ? stilla + dt : 0;
  steg = v.stegNr;
  const inne = mjuk(-z, 97, 106) * (1 - mjuk(-z, 170, 178)), pyr = mjuk(-z, -PYRAMID.port, -PYRAMID.port + 8) * (y > 30 && o.matta.s > o.matta.vag.upp ? 0 : y > 40 ? 0 : 1), uppe = y > 38 ? 1 : 0, M = o.matta, flyger = M.lage === 'flyger' ? klam(M.fart / 13, 0, 1) : 0;
  runt('miljo-vind', Math.max(0.11 * (1 - inne) * (1 - pyr) * (1 + 0.6 * uppe), 0.05 * pyr, 0.34 * flyger), flyger ? 0.8 + 0.5 * flyger : pyr > 0.5 ? 0.55 : 0.85, 0.6);
  // Vattnet i oasen, sanden som rinner i timglaset och bollen eller mattan som far.
  runt('porla', 0.13 * klam(1 - (Math.abs(z + 273) - 14) / 12, 0, 1) + 0.04 * inne, 1, 0.5);
  const rinner = o.glas.lage === 'klattrar' && o.glas.rinner.some(Boolean) ? 1 : 0;
  runt('slade', 0.2 * rinner + 0.24 * mjuk(o.glas.lage === 'vander' ? 1 : 0, 0, 1), 1.3, 0.15);
  if (stilla > 0.2) return;
  if (inne > 0.3) {
    // Droppar som ekar, och en låg ton när lågan är liten.
    if ((droppe -= dt) < 0) (droppe = 1.1 + Math.random() * 3.4), glid(1500 + Math.random() * 900, 700, 0.07, 0.05 * inne), glid(1300, 640, 0.07, 0.018 * inne, 0.28), glid(1300, 640, 0.07, 0.008 * inne, 0.56);
    if ((drone -= dt) < 0) (drone = 2.2), o.grotta.laga < 0.45 && glid(73, 69, 2.6, 0.12 * (1 - o.grotta.laga));
    // Någon annan springer i mörkret. Den stannar när de stannar.
    const gar = Math.hypot(A.vx, A.vz) + Math.hypot(B.vx, B.vz) > 5 && z < -118;
    tasslar = gar ? tasslar + dt : tasslar > 0 ? -0.5 : Math.min(0, tasslar + dt);
    if ((tasslar > 3 || (tasslar < 0 && tasslar > -0.34)) && (tass -= dt) < 0) (tass = 0.13 + Math.random() * 0.05), tasslar % 7 < 2.6 && spela('tass-sten', { styrka: 0.13, fart: 1.5, dovt: 1500, pan: Math.sin(z) > 0 ? 0.8 : -0.8 });
  }
  eko = Math.max(0, eko - dt);
}
/** I grottan svarar berget: varje skall kommer tillbaka, dovare och senare. */
export function ekar(h: Handelse, liten: boolean) {
  if ((h.typ !== 'skall' && h.typ !== 'klibb') || h.z > -100 || h.z < -172 || eko > 0) return;
  eko = 0.5;
  [0.34, 0.74, 1.2].forEach((om, i) => spela(liten ? 'skall-liten' : 'skall-stor', { styrka: 0.2 / (i + 1) ** 1.3, om, dovt: 1300 - i * 330, pan: i % 2 ? 0.7 : -0.7 }));
}
/** Musiken: nästan tyst i mörkret, svag medan kobran sjunger, och full fart på mattan. */
export function musiken(v: Varld): number {
  const o = iOknen(v), z = (v.hundar[0].z + v.hundar[1].z) / 2, inne = mjuk(-z, 97, 108) * (1 - mjuk(-z, 170, 180)), visa = o.orm.vers < OKEN.orm.verser.length ? mjuk(-z, 359, 364) * (1 - mjuk(-z, 372, 378)) : 0;
  return 1 - 0.86 * inne * (1 - 0.35 * klam(o.grotta.laga, 0, 1)) - 0.72 * visa - 0.35 * o.sol.mork * (1 - inne);
}
/** Vad de går på när det inte är sand. */
export function underlaget(v: Varld, i: number): Underlag | undefined {
  const h = v.hundar[i];
  if (h.ombord === 'matta' || iOknen(v).ryggar.ritt.pa[i] || (h.y < 9.3 && h.y > 0.6 && h.z > -320 && h.ombord)) return 'lov';
  if (h.z < -98 && h.z > -174) return 'sten';
  if (h.y > 8.6 && h.z < -382) return h.ombord === 'glas' ? 'sand' : 'sten';
  return h.z > -53 && h.z < -40 && Math.abs(h.x) < 5 ? 'sten' : undefined;
}
