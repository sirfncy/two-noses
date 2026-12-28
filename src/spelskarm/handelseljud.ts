import type { Handelse } from '../regler/varld';
import { INST } from '../installningar';
import { finns, fran, type Sa, spela } from './inspelat';
import { brus, ljud, tonen } from './ljud';

type Typ = Handelse['typ'];
/** En inspelning, hur stark den är, hur långt efter händelsen den börjar, och resten. */
export type Rad = [namn: string, styrka: number, om?: number, o?: Sa];
/** Inspelningarna, det som skapas i stället om de saknas, och tonerna som alltid hörs. */
export interface Later { in?: Rad[]; annars?: () => unknown; ton?: () => unknown }

const toner = (hz: number[], styrka: number, om = 0, mellan = 0.09, langd = 0.24, typ: OscillatorType = 'triangle') => hz.forEach((q, i) => tonen(q, q, langd, { typ, styrka, om: om + i * mellan }));
const kluck = (...om: number[]) => om.forEach((q) => tonen(310, 195, 0.15, { typ: 'sine', styrka: 0.12, om: q }));

/** Ben som tas i rad låter som en stigande melodi: varje lerkruka är en egen ton, C, D, E och G. */
const TRAPPA: [nr: number, fart: number][] = [[0, 1], [1, 1], [2, 1], [3, 1], [3, 9 / 8], [0, 2], [1, 2], [2, 2]];
let steg = 0, senastGodis = -9, senastKlunk = [-9, -9];
const nu = () => performance.now() / 1000;
function godis(): Later {
  steg = nu() - senastGodis < 1.6 ? Math.min(steg + 1, TRAPPA.length - 1) : 0;
  senastGodis = nu();
  const [nr, fart] = TRAPPA[steg];
  return { in: [['godis', 0.42, 0, { nr, fart, slump: 0 }]], annars: () => (tonen(880, 990, 0.09, { styrka: 0.14 }), tonen(1320, 1400, 0.16, { styrka: 0.14, om: 0.07 })) };
}
/** En inspelning räcker till alla klunkarna, och varje klunk får en liten bubbla. */
function klunk(liten: boolean): Later {
  const i = liten ? 0 : 1, forst = nu() - senastKlunk[i] > 0.3, bubbla = (styrka: number) => tonen(liten ? 640 : 420, liten ? 1080 : 760, 0.055, { styrka });
  senastKlunk[i] = nu();
  return { in: forst || !finns('klunk') ? [['klunk', 0.6, 0, { fart: liten ? 1.45 : 1.25, langd: 0.5 }]] : [], annars: () => (bubbla(0.09), brus(0.05, 1900, 0.06, 0.015)), ton: () => bubbla(0.05) };
}

/** Vad som låter när något händer i reglerna. nr är vilken i ordningen, när det finns flera likadana. */
export const LATER: Partial<Record<Typ, (liten: boolean, nr: number) => Later>> = {
  // ---------- Hundarna ----------
  skall: (liten) => ({ ton: () => ljud.skall(liten) }),
  // Den stora skäller lika starkt som den lilla. Tar den tag i något hörs bara greppet.
  klibb: (liten, nr) => (nr ? { in: [['svep', 0.3, 0, { fart: 0.9 }], ['klafs', 0.3, 0.1]], annars: () => ljud.duns(0.4) } : { ton: () => ljud.skall(liten) }),
  // Tänderna slår ihop, och så ett litet morr.
  bett: (liten) => ({ in: [['klick', 0.5, 0.1, { fart: 0.8 }], ['snoras', 0.3, 0.12, { fart: liten ? 1.7 : 1.1, langd: 0.35 }]], annars: () => brus(0.06, 1700, 0.35, 0.1), ton: () => tonen(liten ? 210 : 130, liten ? 170 : 105, 0.26, { typ: 'sawtooth', styrka: 0.05, om: 0.14 }) }),
  // Något blänker till, och tonen kommer när blänket är som störst.
  glimt: () => ({ ton: () => tonen(1567.98, 1567.98, 0.2, { typ: 'sine', styrka: 0.09, om: INST.dubbel.syns }) }),
  // Båda precis samtidigt: en smäll och en snabb treklang uppåt, som hos en medalj men kortare.
  dubbel: () => ({ in: [['glitter', 0.3, 0.06], ['studs', 0.45, 0, { fart: 0.8 }]], annars: () => ljud.duns(0.5), ton: () => toner([523.25, 659.25, 783.99, 1046.5], 0.2, 0.02, 0.055, 0.32) }),
  yl: () => ({ ton: () => (ljud.yl(620), ljud.yl(410, 0.12)) }),
  plums: (liten) => ({ in: [['plums-stor', 0.75, 0, { fart: liten ? 1.2 : 1 }], ['bubblor', 0.3, 0.4]], annars: () => (tonen(500, 120, 0.3, { typ: 'sine' }), brus(0.35, 1200, 0.4)) }),
  torrt: () => ({ ton: () => ljud.duns(0.5) }),
  bubbla: () => ({ in: [['plopp', 0.6, 0, { fart: 1.2 }]], annars: () => tonen(700, 1500, 0.09, { typ: 'sine' }) }),
  klunk,
  skal: () => ({ in: [['glitter', 0.2]], ton: () => toner([392, 523, 659], 0.18, 0, 0.1, 0.3) }),
  // Tassar som krafsar i jorden.
  grav: () => ({ in: [['grav', 0.5], ['grav', 0.4, 0.15, { fart: 1.12 }]], annars: () => [0, 0.09, 0.18, 0.27].forEach((om, i) => brus(0.07, i % 2 ? 1500 : 900, 0.4, om)) }),
  fynd: () => ({ in: [['plopp', 0.55]], ton: () => (tonen(240, 900, 0.16, { typ: 'sine', styrka: 0.22 }), toner([784, 988, 1319], 0.14, 0.12, 0.08, 0.18)) }),
  // Runt i leran, och till sist en ordentlig ruskning.
  rulla: () => ({ in: [['klafs', 0.5], ['klafs', 0.45, 0.3], ['klafs', 0.4, 0.58]], annars: () => brus(0.35, 600, 0.45), ton: () => (tonen(260, 90, 0.3, { typ: 'sine', styrka: 0.2 }), tonen(140, 320, 0.2, { typ: 'sine', styrka: 0.16, om: 0.3 }), brus(0.2, 2400, 0.22, 1.35)) }),
  pol: () => ({ in: [['klafs', 0.3]], annars: () => brus(0.12, 1000, 0.2) }),
  studs: () => ({ in: [['studs', 0.5]], ton: () => tonen(160, 640, 0.3, { typ: 'sine', styrka: finns('studs') ? 0.24 : 0.4 }) }),
  duns: () => ({ ton: () => ljud.duns(0.25) }),
  kullerbytta: () => ({ in: [['tass-gras', 0.45, 0.08], ['tass-gras', 0.35, 0.22]], annars: () => brus(0.3, 900, 0.3, 0.05), ton: () => ljud.duns(0.35) }),
  ombord: () => ({ in: [['tra-duns', 0.4]], ton: () => tonen(200, 300, 0.25, { typ: 'triangle', styrka: 0.12 }) }),

  // ---------- Det som samlas ----------
  godis,
  ben: () => ({ in: [['glitter', 0.26, 0.1]], ton: ljud.fanfar }),
  sak: () => ({ in: [['glitter', 0.26, 0.1]], ton: ljud.fanfar }),

  // ---------- Trädgården ----------
  blomma: () => ({ in: [['plopp', 0.24, 0.03, { fart: 0.8 }]], ton: () => tonen(330, 880, 0.3, { styrka: 0.12 }) }),
  knuffklar: () => ({ ton: () => ljud.duns(0.5) }),
  port: () => ({ in: [['gnissel', 0.26, 0, { langd: 0.8 }], ['tra-duns', 0.5, 0.62]], annars: () => brus(0.4, 900, 0.3) }),
  // Ett krasigt bett och tre toner uppåt. När kraften tar slut går de neråt igen.
  mumsar: () => ({ in: [['kex', 0.34, 0, { fart: 1.35 }]], annars: () => brus(0.08, 2600, 0.2), ton: () => toner([523.25, 659.25, 783.99, 1046.5], 0.17, 0.08, 0.075) }),
  kraftslut: () => ({ ton: () => toner([783.99, 587.33, 523.25], 0.1, 0, 0.1) }),
  morot: () => ({ in: [['jordras', 0.3, 0, { fart: 1.5, langd: 0.7 }], ['plopp', 0.35, 0.36, { fart: 0.8 }]], ton: () => (tonen(180, 720, 0.4, { styrka: 0.2 }), tonen(720, 900, 0.2, { styrka: 0.2, om: 0.35 })) }),
  // Moroten lossnar med ett plopp.
  skott: () => ({ in: [['plopp', 1, 0, { fart: 0.66 }], ['jordras', 0.34, 0.04, { fart: 1.5, langd: 0.8 }]], annars: () => brus(0.3, 1300, 0.5), ton: () => (tonen(150, 980, 0.17, { typ: 'sine', styrka: 0.3 }), toner([659, 880, 1175], 0.13, 0.16, 0.08, 0.2)) }),
  groda: () => ({ in: [['groda', 0.6]], annars: () => (tonen(170, 120, 0.12, { typ: 'square', styrka: 0.12 }), tonen(190, 120, 0.16, { typ: 'square', styrka: 0.12, om: 0.17 })) }),
  // Den stora ärtskidan knakar till och börjar luta. En stund senare landar den i vattnet och över stranden.
  valter: () => ({ in: [['tra-knak', 0.6], ['tra-knak', 0.5, 0.14], ['gnissel', 0.24, 0.28, { fart: 0.62, langd: 1 }], ['svep', 0.3, 0.95, { fart: 0.6 }]], annars: () => [0, 0.1, 0.45, 0.75, 1.02].forEach((om) => brus(0.05, 1900, 0.3, om)), ton: () => tonen(420, 110, 1.3, { typ: 'sine', styrka: 0.12, om: 0.5 }) }),
  bro: () => ({ in: [['plask', 0.42, 0.03]], annars: () => brus(0.5, 800, 0.55, 0.04), ton: () => (ljud.duns(0.75, 'tra-duns'), toner([392, 587], 0.14, 0.25, 0.1)) }),
  // Stenen mullrar fram, vickar på kanten så att jorden rasar, slår i vattnet och lägger sig på botten medan det bubblar.
  rullar: () => ({ in: [['sten-rullar', 0.4]], annars: () => (brus(0.3, 240, 0.7), tonen(62, 48, 0.26, { typ: 'sine', styrka: 0.3 })) }),
  undan: () => ({ ton: () => (ljud.duns(0.45), toner([330, 494], 0.15, 0.1, 0.1, 0.22)) }),
  kantar: () => ({ in: [['jordras', 0.45, 0, { fart: 1.25, langd: 1.1 }]], annars: () => [0, 0.09, 0.2, 0.34, 0.5].forEach((om, i) => brus(0.07, 2300 - i * 260, 0.2, om)), ton: () => tonen(96, 70, 0.5, { typ: 'triangle', styrka: 0.18 }) }),
  stenplask: () => ({ in: [['plums-stor', 1.05, 0, { fart: 0.8 }], ['plask', 0.6, 0.05], ['bubblor', 0.3, 0.7]], annars: () => (brus(0.5, 520, 1), brus(0.95, 1900, 0.5, 0.05)), ton: () => tonen(150, 38, 0.55, { typ: 'sine', styrka: 0.75 }) }),
  stenbotten: () => ({ in: [['sten-duns', 0.7, 0, { dovt: 480 }], ['bubblor', 0.3, 0.12], ['bubblor', 0.2, 0.6]], annars: () => [0.12, 0.3, 0.42, 0.66, 0.95].forEach((om, i) => tonen(190 + i * 24, 430 + i * 30, 0.09, { typ: 'sine', styrka: 0.13, om })), ton: () => tonen(74, 44, 0.3, { typ: 'sine', styrka: 0.45 }) }),
  // Snigeln: ett litet pip av förvåning och ett sug när den far in i skalet, som sedan slår i marken. Den kommer ut igen med ett plopp.
  snigelin: () => ({ in: [['klafs', 0.4, 0.13]], annars: () => brus(0.4, 700, 0.22, 0.18), ton: () => (tonen(620, 1180, 0.1, { typ: 'sine', styrka: 0.2 }), tonen(760, 130, 0.5, { typ: 'sine', styrka: 0.24, om: 0.13 })) }),
  skalduns: () => ({ in: [['skal-duns', 0.75]], annars: () => tonen(250, 170, 0.1, { typ: 'triangle', styrka: 0.16, om: 0.16 }), ton: () => (tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.5 }), tonen(330, 190, 0.12, { typ: 'triangle', styrka: 0.2 })) }),
  snigelut: () => ({ in: [['plopp', 0.45, 0.34]], annars: () => tonen(560, 900, 0.09, { typ: 'sine', styrka: 0.16, om: 0.36 }), ton: () => tonen(170, 540, 0.34, { typ: 'sine', styrka: 0.22 }) }),
  // Så länge den är ute sitter den fast, och det gnisslar mjukt när någon trycker på.
  snigelhaller: () => ({ in: [['klafs', 0.2, 0.04]], ton: () => (tonen(210, 330, 0.16, { typ: 'triangle', styrka: 0.13 }), tonen(330, 190, 0.22, { typ: 'triangle', styrka: 0.11, om: 0.16 })) }),
  skalnere: () => ({ in: [['skal-duns', 0.85, 0, { fart: 0.85 }], ['jordras', 0.5, 0.03, { langd: 1.2 }]], annars: () => (brus(0.5, 480, 0.8, 0.02), brus(0.3, 1300, 0.3, 0.12)), ton: () => (tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.7 }), toner([392, 523, 659], 0.15, 0.2, 0.09, 0.26)) }),
  // Svampen vaknar med ett glittrande ackord och studsar sedan mycket högre.
  vaknar: () => ({ in: [['glitter', 0.24]], ton: () => [523, 659, 784, 1047, 1319].forEach((q, i) => tonen(q, q * 1.01, 0.5, { typ: 'sine', styrka: 0.15, om: i * 0.06 })) }),
  storstuds: () => ({ in: [['studs', 0.8, 0, { fart: 0.7 }], ['svep', 0.35, 0.08]], annars: () => brus(0.22, 1500, 0.35), ton: () => tonen(95, 900, 0.46, { typ: 'sine', styrka: 0.34 }) }),
  // Krukan hamnar rätt i sin krans av stenar.
  paplats: () => ({ in: [['skal-duns', 0.75, 0, { fart: 1.1 }], ['grus', 0.3, 0.03, { langd: 0.5 }]], annars: () => brus(0.18, 1400, 0.35), ton: () => (tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.45 }), toner([523, 659, 784], 0.15, 0.12)) }),
  // Gungbrädan slår i marken, och den som kastas i väg visslar genom luften.
  vipp: () => ({ in: [['tra-duns', 0.95], ['tra-knak', 0.3, 0.05]], annars: () => (brus(0.09, 700, 0.5), brus(0.05, 2200, 0.25, 0.12)), ton: () => tonen(210, 95, 0.12, { typ: 'triangle', styrka: 0.34 }) }),
  vippkast: () => ({ in: [['svep', 0.55]], ton: () => tonen(260, 1150, 0.5, { typ: 'sine', styrka: 0.24 }) }),
  // Båten slår i med bogen, glider ut och landar på andra sidan, och hela tiden kluckar vattnet mot sidorna.
  plask: () => ({ in: [['plask', 0.85]], annars: () => (brus(0.55, 900, 0.7), brus(0.4, 2600, 0.3, 0.05)), ton: () => (tonen(150, 60, 0.3, { typ: 'sine', styrka: 0.42 }), kluck(0.95, 1.4, 1.8)) }),
  avfard: () => ({ in: [['plask', 0.36, 0, { fart: 0.85 }]], annars: () => brus(0.6, 700, 0.35), ton: () => kluck(0.7, 1.4, 2.1, 2.9) }),
  landat: () => ({ in: [['plask', 0.26, 0, { langd: 0.8 }]], ton: () => ljud.duns(0.5, 'tra-duns') }),
  // Äppelträdet: stöten i stammen med prassel ur kronan, äpplet som landar i korgen eller i gräset, och grisen som vaknar av lukten.
  'aker:korgen': () => ({ in: [['tra-knak', 0.2, 0, { fart: 1.5, langd: 0.4 }], ['tass-tra', 0.4, 0.28]], annars: () => brus(0.08, 1200, 0.25), ton: () => tonen(330, 660, 0.24, { typ: 'sine', styrka: 0.16 }) }),
  'aker:stot': () => ({ in: [['tra-duns', 0.9, 0, { fart: 0.85 }], ['tass-lov', 0.55, 0.04, { fart: 0.8 }], ['tass-lov', 0.45, 0.16]], annars: () => (brus(0.1, 500, 0.5), brus(0.5, 2600, 0.25, 0.05)), ton: () => tonen(110, 60, 0.2, { typ: 'sine', styrka: 0.32 }) }),
  'aker:fangat': (_liten, nr = 1) => ({ in: [['plopp', 0.5, 0, { fart: 0.85 }]], ton: () => { const q = [523, 587, 659, 784, 880][Math.max(0, Math.min(4, nr - 1))]; tonen(q, q * 1.01, 0.32, { styrka: 0.2 }); } }),
  'aker:full': () => ({ in: [['plopp', 0.5, 0, { fart: 0.85 }]], ton: () => toner([523, 659, 784, 1047], 0.18, 0.09, 0.04) }),
  'aker:miss': () => ({ in: [['tass-gras', 0.6, 0, { fart: 0.7 }]], annars: () => brus(0.08, 500, 0.3) }),
  'aker:traget': () => ({ in: [['tra-duns', 0.3, 0.05, { fart: 1.3 }], ['tra-duns', 0.26, 0.14, { fart: 1.5 }], ['tra-duns', 0.3, 0.22, { fart: 1.2 }], ['tra-duns', 0.24, 0.31, { fart: 1.45 }]], annars: () => [0.05, 0.14, 0.22, 0.31].forEach((om) => brus(0.06, 700, 0.3, om)) }),
  'aker:vaknar': () => ({ in: [['plopp', 0.4, 0, { fart: 1.5 }], ['snus', 0.6, 0.3], ['snus', 0.5, 0.75], ['gris', 0.5, 1.15, { fart: 0.72 }]], annars: () => ljud.noff(0.7) }),
  'aker:ater': () => ({ in: [['gris', 0.45, 0, { fart: 0.8 }]], annars: () => ljud.noff(0.8), ton: () => toner([392, 523, 659, 784], 0.16, 0.11, 0.1) }),
  'aker:mage': () => ({ in: [['studs', 0.6, 0, { fart: 0.75 }], ['gris', 0.34, 0.12, { fart: 0.85 }]], annars: () => ljud.noff(0.8), ton: () => tonen(120, 420, 0.3, { typ: 'sine', styrka: 0.24 }) }),
  // Vattenspridaren: plattan klämmer åt slangen så att vattnet sinar, och släpps den far en klump genom slangen. Den som blir blöt ruskar på sig. Ratten gnisslar runt tills det är torrt.
  // Myrorna: de piper till och benet far upp i luften, och så landar det i gräset.
  'tradgard:tappar': () => ({ in: [['plopp', 0.5, 0, { fart: 1.5 }]], annars: () => brus(0.05, 2400, 0.3), ton: () => [0, 0.05, 0.11, 0.16].forEach((om, i) => tonen(1250 + i * 170, 1750 + i * 170, 0.08, { typ: 'sine', styrka: 0.07, om })) }),
  'tradgard:landar': () => ({ in: [['tra-duns', 0.24, 0, { fart: 1.6 }]], annars: () => brus(0.06, 900, 0.25), ton: () => tonen(520, 390, 0.12, { typ: 'sine', styrka: 0.1 }) }),
  'tradgard:klams': () => ({ in: [['tra-duns', 0.42], ['klafs', 0.3, 0.04]], annars: () => brus(0.12, 700, 0.4), ton: () => tonen(560, 120, 0.45, { typ: 'sine', styrka: 0.18 }) }),
  'tradgard:slapps': () => ({ in: [['plopp', 0.5, 0, { fart: 0.8 }], ['fors', 0.5, 0.45, { langd: 1 }]], annars: () => brus(0.6, 1800, 0.4, 0.4), ton: () => tonen(140, 640, 0.5, { typ: 'sine', styrka: 0.18 }) }),
  'tradgard:blot': (liten) => ({ in: [['plask', 0.4, 0, { fart: liten ? 1.3 : 1.1, langd: 0.7 }], ['skaka', 0.42, 0.25, { fart: liten ? 1.3 : 1.1 }]], annars: () => (brus(0.25, 1700, 0.4), [0.3, 0.38, 0.46, 0.54, 0.62].forEach((om, i) => brus(0.05, i % 2 ? 1900 : 1200, 0.25, om))) }),
  'tradgard:upp': () => ({ in: [['tass-tra', 0.4, 0.34]], annars: () => brus(0.06, 900, 0.3, 0.34), ton: () => tonen(300, 620, 0.22, { typ: 'sine', styrka: 0.14 }) }),
  'tradgard:ratten': () => ({ in: [['gnissel', 0.17, 0, { fart: 1.35, langd: 0.2 }]], annars: () => tonen(520, 640, 0.09, { styrka: 0.05 }) }),
  'tradgard:avstangd': () => ({ in: [['spak', 0.6], ['bubblor', 0.3, 0.2]], annars: () => brus(0.08, 1500, 0.4), ton: () => (tonen(620, 110, 0.6, { typ: 'sine', styrka: 0.16 }), toner([523, 659, 784, 1047], 0.15, 0.35, 0.1, 0.3)) }),
  // Humlan drar igång vingarna, lyfter, skakar loss hundarna och slänger av dem. Surret går runt så länge den flyger.
  sats: () => ({ in: [['tass-gras', 0.2]], annars: () => (tonen(70, 205, 0.95, { typ: 'sawtooth', styrka: 0.16 }), tonen(141, 412, 0.95, { typ: 'triangle', styrka: 0.12 })) }),
  lyfter: () => ({ in: [['svep', 0.55, 0, { fart: 0.75 }]], annars: () => (brus(0.6, 1500, 0.5), tonen(205, 330, 0.5, { typ: 'sawtooth', styrka: 0.12 })) }),
  skakar: () => ({ in: [['svep', 0.3], ['svep', 0.3, 0.24], ['svep', 0.3, 0.48]], annars: () => [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].forEach((om, i) => tonen(i % 2 ? 260 : 190, i % 2 ? 190 : 260, 0.1, { typ: 'sawtooth', styrka: 0.11, om })) }),
  kastas: () => ({ in: [['svep', 0.6]], annars: () => brus(0.3, 1800, 0.3), ton: () => (tonen(240, 860, 0.34, { typ: 'sine', styrka: 0.24 }), tonen(860, 300, 0.4, { typ: 'sine', styrka: 0.13, om: 0.36 })) }),

  // ---------- Maskinerna ----------
  motor: () => ({ in: [['motor-start', 0.7, 0, { fran: 0.75, fart: 1.12 }]], annars: () => [0, 0.23, 0.42].forEach((om, i) => (tonen(46 + i * 13, 77 + i * 22, 0.24, { typ: 'sawtooth', styrka: 0.22, om }), brus(0.22, 520, 0.7, om))), ton: () => toner([392, 494, 659], 0.13, 0.7, 0.11, 0.2) }),
  tuta: () => ({ ton: ljud.tuta }),
  // Ankorna lägger sig i vägen och kvackar, och när någon tutar flaxar de undan över vattnet.
  kvackar: () => ({ ton: () => ljud.kvack(2) }),
  flaxar: () => ({ in: [['plask', 0.34, 0.1, { fart: 1.35, langd: 0.7 }], ['svep', 0.26, 0.05, { fart: 1.5 }], ['svep', 0.22, 0.25, { fart: 1.6 }], ['svep', 0.18, 0.45, { fart: 1.7 }]], annars: () => [0.05, 0.2, 0.35, 0.5].forEach((om) => brus(0.1, 1900, 0.3, om)), ton: () => ljud.kvack(3) }),
  byt: () => ({ in: [['tra-duns', 0.35], ['tra-duns', 0.3, 0.16]], ton: () => toner([440, 587, 740], 0.16, 0, 0.09, 0.14) }),
  nekad: () => ({ ton: () => (tonen(196, 174, 0.16, { styrka: 0.16 }), tonen(174, 156, 0.2, { styrka: 0.16, om: 0.18 })) }),
  skop: () => ({ in: [['skopa', 0.34], ['jordras', 0.6, 0.06, { fart: 1.3, langd: 0.9 }], ['hydraulik', 0.26, 0.05, { langd: 0.8 }]], annars: () => (brus(0.32, 480, 0.8), brus(0.2, 1300, 0.3, 0.2)), ton: () => tonen(90, 60, 0.3, { typ: 'sine', styrka: 0.3 }) }),
  lass: () => ({ in: [['grus', 0.7], ['hydraulik', 0.24, 0, { langd: 0.9 }]], annars: () => (brus(0.42, 1500, 0.6), brus(0.3, 700, 0.5, 0.1)), ton: () => tonen(85, 60, 0.3, { typ: 'sine', styrka: 0.26 }) }),
  tipp: () => ({ in: [['grus', 0.85, 0, { fart: 0.9 }], ['jordras', 0.6, 0.1], ['plask', 0.42, 0.25]], annars: () => (brus(0.8, 1100, 0.75), brus(0.5, 420, 0.8, 0.12)), ton: () => tonen(110, 48, 0.5, { typ: 'sine', styrka: 0.4, om: 0.1 }) }),
  rortag: () => ({ in: [['skopa', 0.5], ['hydraulik', 0.26, 0, { langd: 0.9 }]], annars: () => brus(0.3, 600, 0.5), ton: () => tonen(930, 900, 0.35, { typ: 'sine', styrka: 0.08, om: 0.1 }) }),
  rorlagt: () => ({ in: [['skopa', 0.65, 0, { fart: 0.8 }], ['jordras', 0.34, 0.04, { fart: 1.3, langd: 0.8 }]], annars: () => tonen(280, 262, 0.5, { styrka: 0.3 }), ton: () => (tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.5 }), toner([392, 587], 0.14, 0.22, 0.1, 0.22)) }),
  // Plogen slår i en sten så att den studsar upp.
  plogsten: () => ({ in: [['sten-duns', 0.6, 0, { fart: 1.2 }], ['skopa', 0.3, 0.02, { fart: 1.4, langd: 0.4 }]], annars: () => (brus(0.08, 900, 0.6), tonen(420, 300, 0.12, { styrka: 0.2 })) }),
  fara: () => ({ ton: () => toner([392, 494, 587], 0.14, 0, 0.08, 0.2) }),
  ryck: () => ({ in: [['jordras', 0.6, 0, { fart: 1.1, langd: 1.1 }], ['tra-knak', 0.4, 0.05, { fart: 0.7 }]], annars: () => brus(0.3, 320, 0.9), ton: () => (tonen(75, 45, 0.4, { typ: 'sawtooth', styrka: 0.16 }), tonen(240, 420, 0.25, { styrka: 0.16, om: 0.18 })) }),
  jordtipp: () => ({ in: [['jordras', 0.8]], annars: () => (brus(0.6, 620, 0.8), brus(0.4, 300, 0.7, 0.1)), ton: () => ljud.duns(0.4) }),
  maskinklar: () => ({ ton: () => (ljud.tuta(), toner([523, 659, 784, 1047], 0.18, 0.3, 0.12, 0.34)) }),
  // Den sista jordväggen ger vika: ett dovt ras, och sedan forsar vattnet igenom.
  brister: () => ({ in: [['jordras', 0.75], ['plask', 0.85, 0.1, { fart: 0.8 }], ['fors', 0.6, 0.15, { langd: 2.2 }]], annars: () => (brus(0.35, 420, 1), brus(1.3, 1500, 0.55, 0.08), brus(0.9, 3000, 0.22, 0.2)), ton: () => (ljud.duns(0.85), toner([523, 784], 0.14, 0.16, 0.1, 0.26)) }),
  // Vattnet är framme och flotten gungar loss.
  flotte: () => ({ in: [['plask', 0.5], ['bubblor', 0.26, 0.3]], annars: () => brus(0.9, 900, 0.55), ton: () => (tonen(150, 70, 0.4, { typ: 'sine', styrka: 0.3 }), kluck(0.6, 1, 1.5), toner([523, 659, 880], 0.15, 0.35, 0.1, 0.26)) }),

  // ---------- Jättepumpan ----------
  kross: () => ({ in: [['pumpa', 0.75, 0, { fart: 1.15 }]], annars: () => (brus(0.28, 2200, 0.65), brus(0.2, 900, 0.6, 0.03)), ton: () => tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.35 }) }),
  svep: () => ({ in: [['hydraulik', 0.4, 0, { langd: 0.8 }], ['svep', 0.9, 0.66, { fart: 0.62 }]], annars: () => (brus(0.32, 700, 0.5, 0.72), brus(0.2, 1500, 0.35, 0.84)), ton: () => tonen(70, 130, 0.75, { typ: 'sawtooth', styrka: 0.05 }) }),
  small: () => ({ in: [['pumpa', 0.9, 0, { fart: 0.8 }], ['skopa', 0.75]], annars: () => brus(0.26, 420, 1), ton: () => (ljud.duns(1.3), tonen(92, 44, 0.5, { typ: 'sine', styrka: 0.55 }), toner([392, 494, 659], 0.13, 0.38, 0.11, 0.2)) }),
  // Pumpan smäller in i trädet: en tung duns, skalet som knäcks och ett blött klafs.
  spricker: () => ({ in: [['pumpa', 1.05, 0, { fart: 0.82 }], ['tra-brak', 0.65, 0.04], ['pumpa', 0.6, 0.17], ['klafs', 0.6, 0.27], ['klafs', 0.4, 0.5]], annars: () => (brus(0.09, 2600, 1, 0.02), brus(0.07, 1700, 0.9, 0.12), brus(0.45, 520, 0.9, 0.16), brus(1.1, 3200, 0.16, 0.3)), ton: () => (ljud.duns(1.1), tonen(120, 42, 0.5, { typ: 'sine', styrka: 0.5 })) }),
  avstigning: () => ({ in: [['jordras', 0.4, 0.04, { langd: 1 }]], annars: () => brus(0.6, 300, 0.8, 0.05), ton: () => (ljud.duns(0.75), toner([392, 523, 659], 0.16, 0.4, 0.12, 0.3)) }),

  // ---------- Fåren: de bräker i mun på varandra, luckan smäller i, och för varje får som är inne stiger tonen ----------
  farskutt: (_, nr) => ({ ton: () => setTimeout(() => ljud.ba(1.1 + nr * 0.07), nr * 90 + Math.random() * 60) }),
  farvaken: () => ({ ton: () => (tonen(900, 1700, 0.08, { typ: 'sine', styrka: 0.2 }), setTimeout(() => ljud.ba(0.85), 160)) }),
  farstopp: (_, nr) => ({ ton: () => setTimeout(() => ljud.ba(1.2 + nr * 0.05), 200 + nr * 170) }),
  farhopp: () => ({ in: [['tass-gras', 0.5, 0.26]], ton: () => tonen(230, 620, 0.28, { typ: 'sine', styrka: 0.2 }) }),
  farinne: (_, nr) => ({ in: [['tass-gras', 0.5]], ton: () => (tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.26 }), [1, 1.5].forEach((k, i) => { const q = 392 * k * 2 ** ([0, 2, 4, 5, 7][nr] / 12); tonen(q, q, 0.3, { styrka: 0.16, om: i * 0.07 }); })) }),
  fargrind: (_, nr) => (nr ? { in: [['tra-duns', 0.75], ['spak', 0.24, 0, { langd: 0.4 }]], annars: () => (brus(0.05, 1900, 0.5), tonen(300, 210, 0.12, { styrka: 0.2 })), ton: () => tonen(120, 45, 0.25, { typ: 'sine', styrka: 0.3 }) } : { in: [['gnissel', 0.18, 0, { fart: 1.4, langd: 0.4 }]], annars: () => (brus(0.05, 1500, 0.4), tonen(210, 300, 0.1, { styrka: 0.16 })) }),
  vagoppen: () => ({ in: [['gnissel', 0.28, 0, { langd: 0.9 }], ['tra-duns', 0.7, 0.42]], annars: () => tonen(170, 260, 0.5, { typ: 'sawtooth', styrka: 0.05 }), ton: ljud.fanfar }),
};

/** Spelar upp det som hör till en händelse. sida är var i bild den händer: −1 till vänster och 1 till höger. */
export function spelaLater({ in: rader = [], annars, ton }: Later, sida = 0) {
  fran(sida, () => {
    const spelat = rader.map(([namn, styrka, om = 0, o]) => spela(namn, { styrka, om, ...o }));
    if (rader.length && !spelat.some(Boolean)) annars?.();
    ton?.();
  });
}
export function spelaHandelse(h: Handelse, liten: boolean, sida = 0) {
  const f = LATER[h.typ];
  if (f) spelaLater(f(liten, h.nr ?? 0), sida);
}
