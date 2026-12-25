import { type Later, type Rad, spelaLater } from '../handelseljud';
import { runt } from '../inspelat';
import { klam, mjuk } from '../kameravag';
import { brus, ljud, tonen } from '../ljud';
import { MOTET } from './familjen';
import { HEM } from './hemlamning';
import { bilensX, HEMFARD } from './hemresan';
import { ackord, knack, sinus } from './kontorsljud';
import { IN } from './krympningen';
import { PLATS } from './platserna';
import { REM } from './remmen';

/**
 * Ljuden i slutet: rummet bakom den sista dörren, hemresan och den sista morgonen. Allt som händer har ett eget ljud, och tonerna går i F-dur som musiken.
 * Listorna säger när något låter, från vilket håll (-1 är vänster) och hur. Segerskärmen sköter sina egna ljud, för den går olika fort varje gång.
 */
export type Ljudet = readonly [nar: number, sida: number, later: Later];
/** F-dur utan ledton och kvart, så att allt låter bra ihop: F G A C D och vidare uppåt. */
const F = [349, 392, 440, 523, 587, 698, 784, 880, 1047, 1175, 1397];

/** Någon drar efter andan när dörren går upp. */
const hapnar = (hz: number, om = 0) => (brus(0.16, 2600, 0.07, om), tonen(hz, hz * 1.55, 0.26, { typ: 'triangle', styrka: 0.08, om: om + 0.05 }));
/** Ett skratt från någon stor: korta stötar som faller lite i ton. */
const skrattar = (hz: number, n: number, om = 0) => {
  for (let i = 0; i < n; i++) {
    const f = hz * (1.28 - 0.055 * i), q = om + i * 0.16;
    tonen(f * 1.12, f * 0.9, 0.1, { typ: 'triangle', styrka: 0.1, om: q });
    tonen(f * 2.24, f * 1.8, 0.07, { typ: 'square', styrka: 0.014, om: q });
  }
};
/** En sak far genom luften ur kassen, och landar där den hör hemma en ton högre än den förra. */
const kast = (hz: number): Later => ({ in: [['svep', 0.32, 0, { fart: 1.25 }], ['tass-lov', 0.16]], ton: () => sinus(hz * 0.5, hz * 1.1, 0.34, 0.08) });
const hemma = (n: number, rader: Rad[]): Later => ({ in: rader, ton: () => (knack(F[n], 0.02, 0.15), knack(F[n + 1], 0.13, 0.17)) });

/** Rummet: sekunder från det att den sista dörren släpper. */
export const RUMMET: Ljudet[] = [
  // Han puttar till med tassen och kurrar. Var och en tvärstannar innanför dörren, och den går vidare tills den slår i väggen.
  [0.12, 0.3, { in: [['tra-duns', 0.5, 0, { fart: 0.6 }], ['svep', 0.3]], ton: () => ljud.kattmrr() }],
  [IN.inne[1] - 0.25, 0.1, { in: [['tass-tra', 0.4], ['tass-tra', 0.34, 0.12]], annars: () => ljud.duns(0.2) }],
  [IN.inne[0] - 0.2, -0.1, { in: [['tass-tra', 0.24, 0, { fart: 1.3 }], ['tass-tra', 0.2, 0.1, { fart: 1.3 }]], annars: () => ljud.duns(0.12) }],
  [3.55, -0.5, { in: [['tra-duns', 0.5, 0, { fart: 0.7 }], ['tra-knak', 0.2, 0.06], ['lucka', 0.16, 0.05, { fart: 0.7 }]], annars: () => brus(0.3, 400, 0.6), ton: () => sinus(98, 60, 0.5, 0.15) }],
  // Ett skall till, och alla tre tittar upp: barnet först.
  [MOTET.skall, -0.1, { in: [['skall-liten', 0.14, 0.3, { dovt: 1100 }]], ton: () => ljud.skall(true) }],
  [MOTET.ser[2], 0, { in: [['papper', 0.2, 0, { fart: 1.3, langd: 0.25 }], ['snus', 0.12, 0, { fart: 1.3, langd: 0.2 }]], ton: () => hapnar(520) }],
  [MOTET.ser[1], -0.35, { in: [['snus', 0.12, 0, { langd: 0.24 }]], ton: () => hapnar(310) }],
  [MOTET.ser[0], 0.4, { in: [['snus', 0.13, 0, { fart: 0.75, langd: 0.3 }]], ton: () => hapnar(165) }],
  [MOTET.upp, 0, { in: [['skratt', 0.46, 0.05, { nr: 1 }], ['tass-tra', 0.3, 0.3]], annars: () => ljud.prat(420, 3), ton: () => sinus(392, 784, 0.2, 0.09) }],
  // Fem språng, och för varje språng blir världen lite mindre: ett plopp och en ton till i ackordet.
  ...IN.sprang.map((t, i): Ljudet => [t, 0, { in: [['plopp', 0.32, 0, { fart: 0.62 + i * 0.13, slump: 0.01 }], ['svep', 0.18, 0, { fart: 0.8 + i * 0.12 }]], ton: () => (sinus(150 + i * 14, 72, 0.42, 0.1), knack([349, 440, 523, 698, 880][i], 0.03, 0.15)) }]),
  [MOTET.kna + 0.42, 0.4, { in: [['tra-duns', 0.28, 0, { fart: 0.8 }]], annars: () => ljud.duns(0.24) }],
  [MOTET.kna + 0.5, -0.4, { in: [['tass-lov', 0.34, 0, { fart: 0.8 }]], annars: () => brus(0.2, 1400, 0.12) }],
  // Rakt in i famnen, och hela ackordet slår ut.
  [IN.famn[1], 0.35, { in: [['studs', 0.36, 0, { fart: 0.72 }], ['tass-lov', 0.4]], annars: () => ljud.duns(0.3), ton: () => sinus(262, 175, 0.3, 0.12) }],
  [IN.famn[0], -0.35, { in: [['studs', 0.28, 0, { fart: 1.1 }], ['glitter', 0.24, 0.05]], ton: () => [175, 262, 349, 440, 523, 698, 880].forEach((q, i) => tonen(q, q, 3 - i * 0.2, { typ: i < 2 ? 'sine' : 'triangle', styrka: i ? 0.07 : 0.13, om: i * 0.035 })) }],
  [MOTET.duns, 0.4, { in: [['tra-duns', 0.56, 0, { fart: 0.74 }], ['papper', 0.3, 0.05]], annars: () => brus(0.2, 500, 0.5), ton: () => sinus(130, 58, 0.3, 0.18) }],
  [MOTET.skratt, 0, { in: [['skratt', 0.52, 0, { nr: 0 }]], annars: () => ljud.prat(430, 6), ton: () => (skrattar(250, 6, 0.35), skrattar(125, 7, 0.75)) }],
  // De slickar alla i ansiktet, och svansarna dunkar i golvet.
  ...[7.85, 8.2, 8.55, 8.95, 9.35].map((t, i): Ljudet => [t, i % 2 ? 0.35 : -0.35, { in: [['klunk', 0.16, 0, { fart: 1.45, langd: 0.16 }], ['tra-duns', 0.1, 0.12, { fart: 1.5 }], ['tra-duns', 0.08, 0.3, { fart: 1.45 }]], annars: () => brus(0.07, 1700, 0.1) }]),
  [MOTET.lugn - 0.1, -0.2, { in: [['snus', 0.2, 0, { fart: 0.7, langd: 0.42 }]], ton: () => (sinus(349, 262, 0.7, 0.08), sinus(440, 330, 0.7, 0.06, 0.05)) }],
  // Mattes passerkort byter hals: av honom, över håret och på plats.
  [REM.tar + 0.14, -0.35, { in: [['svep', 0.16, 0, { fart: 1.7 }]], ton: () => sinus(440, 587, 0.24, 0.05) }],
  [REM.over - 0.2, -0.35, { in: [['svep', 0.22, 0, { fart: 1.4 }], ['papper', 0.16, 0.1, { langd: 0.2 }]], ton: () => sinus(440, 700, 0.3, 0.08) }],
  [REM.klar - 0.12, -0.35, { in: [['klick', 0.18]], annars: () => ljud.klick(), ton: () => ackord([F[2], F[3]], 0, 0.08, 0.09) }],

  // Kåda hämtar kassen. Den är tung och släpar över golvet.
  [HEM.ut + 0.05, 0.3, { ton: () => ljud.skall(false, 0, 0.8) }],
  [HEM.ut + 0.55, -0.3, { in: [['tass-tra', 0.4], ['studs', 0.14, 0, { fart: 1.4 }]], annars: () => ljud.duns(0.14), ton: () => sinus(520, 340, 0.16, 0.08) }],
  [HEM.in, 0.5, { in: [['svep', 0.36, 0, { fart: 0.42, langd: 0.8 }], ['svep', 0.32, 0.62, { fart: 0.38, langd: 0.8 }], ['tass-lov', 0.2, 0.3]], annars: () => brus(1.2, 600, 0.2), ton: () => (sinus(130, 150, 0.35, 0.09), sinus(125, 155, 0.4, 0.09, 0.55)) }],
  [HEM.framme, 0, { in: [['tra-duns', 0.36, 0, { fart: 0.85 }], ['tass-lov', 0.34, 0.04]], annars: () => ljud.duns(0.3), ton: () => knack(F[0], 0.03, 0.16) }],
  // Handsken först, i husses hand.
  [HEM.tar, 0, { in: [['tass-lov', 0.34, 0, { fart: 1.2 }]], annars: () => brus(0.1, 1500, 0.14), ton: () => sinus(330, 520, 0.18, 0.1) }],
  [HEM.pahand, 0.35, hemma(0, [['klafs', 0.18, 0, { fart: 0.9 }], ['svep', 0.18, 0, { fart: 1.5 }]])],
  // Echo dyker, och sakerna kommer farande.
  [HEM.dyk, -0.1, { in: [['svep', 0.3, 0, { fart: 1.2 }]], ton: () => sinus(780, 240, 0.4, 0.12) }],
  [HEM.i, 0, { in: [['tass-lov', 0.42, 0, { fart: 0.85 }], ['papper', 0.26, 0.06], ['studs', 0.18, 0, { fart: 0.8 }]], annars: () => brus(0.3, 1300, 0.25), ton: () => sinus(180, 120, 0.22, 0.12) }],
  [HEM.kast.stovel[0], 0.1, kast(440)],
  [HEM.kast.stovel[1], 0.4, hemma(1, [['klafs', 0.4, 0, { fart: 0.8 }], ['tra-duns', 0.2, 0.02]])],
  [HEM.stamp, 0.4, { in: [['tra-duns', 0.52, 0, { fart: 0.82 }]], annars: () => ljud.duns(0.5), ton: () => sinus(110, 62, 0.2, 0.15) }],
  [HEM.kast.mossa[0], 0.1, kast(523)],
  [HEM.kast.mossa[1], 0.4, hemma(2, [['tass-lov', 0.5, 0, { fart: 0.8 }], ['studs', 0.16, 0, { fart: 1.2 }]])],
  // Paraplyet slår upp över matte, och hon torkar håret.
  [HEM.kast.paraply[0], -0.1, kast(587)],
  [HEM.kast.paraply[1], -0.35, { in: [['tra-duns', 0.2, 0, { fart: 1.5 }]], annars: () => ljud.klick(), ton: () => knack(F[3], 0, 0.14) }],
  [HEM.fall, -0.35, hemma(3, [['svep', 0.46, 0, { fart: 1.7 }], ['lucka', 0.2, 0.03, { fart: 1.5, langd: 0.2 }]])],
  [HEM.torr - 0.18, -0.35, { in: [['skaka', 0.3, 0, { langd: 0.5, fart: 1.1 }], ['plask', 0.1, 0.05, { fart: 1.5 }]], annars: () => [0, 0.09, 0.18, 0.27].forEach((om) => brus(0.06, 2100, 0.14, om)), ton: () => sinus(620, 900, 0.3, 0.06, 0.1) }],
  [HEM.kast.halsduk[0], 0.1, kast(698)],
  [HEM.kast.halsduk[1], 0.4, hemma(4, [['svep', 0.4, 0, { fart: 0.9 }], ['tass-lov', 0.3, 0.14]])],
  [HEM.kast.mugg[0], 0.1, kast(784)],
  [HEM.kast.mugg[1], 0.4, hemma(6, [['klick', 0.42], ['lucka', 0.18, 0.02, { fart: 1.6, langd: 0.2 }], ['anga', 0.14, 0.25, { langd: 0.7 }]])],
  // Solglasögonen till matte och solhatten till barnet.
  [HEM.kast.brillor[0], 0.1, kast(880)],
  [HEM.kast.brillor[1], -0.35, hemma(7, [['klick', 0.4, 0, { fart: 1.3 }]])],
  [HEM.kast.hatt[0], 0.1, kast(988)],
  [HEM.kast.hatt[1], 0.05, hemma(8, [['tass-lov', 0.42, 0, { fart: 1.1 }], ['svep', 0.18, 0, { fart: 1.6 }]])],
  // Till sist tittar Echo upp ur kassen, och barnet klappar händerna.
  [HEM.tittar, 0, { in: [['plopp', 0.4, 0, { fart: 0.9 }], ['tass-lov', 0.22]], ton: () => (sinus(420, 900, 0.16, 0.1), ackord([F[5], F[7], F[8]], 0.12, 0.08, 0.12)) }],
  [HEM.tittar + 0.42, 0, { ton: () => ljud.skall(true, 0, 0.8) }],
  [HEM.klapp, 0, { in: [['skratt', 0.4, 0.1, { nr: 1 }], ...[0, 0.17, 0.34, 0.51, 0.68, 0.85].map((om): Rad => ['tra-duns', 0.09, om, { fart: 2.3 }])], ton: () => [0, 0.17, 0.34, 0.51, 0.68, 0.85].forEach((om) => brus(0.035, 1900, 0.13, om)) }],
];

/** Hemresan: sekunder från det att bilen syns. Varje plats de har varit på låter en gång när de åker förbi. */
const forbi = (x: number) => (HEMFARD.fran - x) / HEMFARD.fart;
export const SKALLEN = [1.15, 1.5] as const;
export const HEMAT: Ljudet[] = [
  [0.3, 0.1, { in: [['tuta', 0.3, 0, { fart: 1.3, langd: 0.16 }], ['tuta', 0.3, 0.2, { fart: 1.3, langd: 0.26 }]], annars: () => [0, 0.2].forEach((om) => tonen(440, 440, 0.12, { typ: 'square', styrka: 0.04, om })) }],
  [SKALLEN[0], 0.2, { ton: () => ljud.skall(true, 0, 0.7) }],
  [SKALLEN[1], 0.3, { ton: () => ljud.skall(false, 0, 0.7) }],
  [forbi(PLATS.fjall), -0.3, { in: [['bjallror', 0.4]], ton: () => ackord([F[7], F[5], F[7]], 0, 0.14, 0.09) }],
  [forbi(PLATS.fabrik), -0.3, { in: [['anga', 0.34, 0, { langd: 0.9 }], ['plopp', 0.3, 0.35, { fart: 0.8 }]], ton: () => ackord([F[3], F[5]], 0.35, 0.12, 0.1) }],
  [forbi(PLATS.hav), -0.3, { in: [['mas', 0.32], ['ekolod', 0.2, 0.5]], ton: () => sinus(698, 690, 0.6, 0.05, 0.5) }],
  [forbi(PLATS.skog), -0.3, { in: [['uggla', 0.42]], annars: () => (sinus(420, 380, 0.24, 0.12), sinus(400, 330, 0.5, 0.12, 0.34)) }],
  [forbi(PLATS.aker) - 0.35, -0.3, { in: [['far', 0.42], ['studs', 0.12, 0.12, { fart: 1.3 }], ['studs', 0.12, 0.3, { fart: 1.45 }], ['studs', 0.1, 0.46, { fart: 1.2 }]], annars: () => ljud.ba(0) }],
  // Framme: bilen bromsar in, och det blir natt.
  [HEMFARD.stannar - 0.5, 0, { in: [['gnissel', 0.08, 0, { fart: 1.2, langd: 0.4 }], ['grus', 0.3, 0.05]], annars: () => brus(0.4, 900, 0.12) }],
  [HEMFARD.stannar + 0.12, 0, { in: [['lucka', 0.2, 0, { fart: 0.9 }], ['klick', 0.2, 0.05]], annars: () => ljud.klick(), ton: () => sinus(90, 55, 0.3, 0.1) }],
  [HEMFARD.natt[0] + 0.55, -0.2, { in: [['glitter', 0.2]], ton: () => [F[8], F[7], F[5], F[3]].forEach((q, i) => tonen(q, q, 0.9, { typ: 'sine', styrka: 0.06, om: i * 0.16 })) }],
  [HEMFARD.morgon[0] + 0.1, 0.3, { in: [['fagel', 0.36], ['fagel', 0.24, 0.55]], ton: () => [F[3], F[5], F[7], F[8]].forEach((q, i) => tonen(q, q, 0.8, { typ: 'triangle', styrka: 0.055, om: 0.1 + i * 0.13 })) }],
  [HEMFARD.in - 0.75, 0, { in: [['svep', 0.3, 0, { fart: 0.6 }]], annars: () => brus(0.6, 700, 0.12) }],
];
/** Det som går runt medan bilen kör: motorn, vinden och platserna utanför. Anropas i varje bild. */
export function bilfarden(u: number) {
  const fart = (bilensX(u) - bilensX(u + 0.05)) / 0.05 / HEMFARD.fart, nara = (x: number, r: number) => klam(1 - Math.abs(bilensX(u) - x) / r), natt = mjuk(u, HEMFARD.natt[0], HEMFARD.natt[1]) * (1 - mjuk(u, HEMFARD.morgon[0], HEMFARD.morgon[1]));
  runt('motor-gang', 0.12 * mjuk(u, 0, 0.6) * (1 - mjuk(u, HEMFARD.stannar, HEMFARD.stannar + 0.25)), 1 + 0.45 * fart, 0.15);
  runt('miljo-vind', 0.06 * fart + 0.08 * nara(PLATS.fjall, 24), 1, 0.4);
  runt('miljo-stad', 0.14 * nara(PLATS.stad, 34), 1, 0.6);
  runt('vagor', 0.17 * nara(PLATS.hav, 26), 1, 0.6);
  runt('miljo-natt', 0.15 * Math.max(nara(PLATS.skog, 24), natt), 1, 0.5);
  runt('miljo-tradgard', 0.13 * mjuk(u, HEMFARD.morgon[0], HEMFARD.morgon[1]), 1, 0.7);
}
/** Inne i rummet hörs kontoret svagt, innan allt det andra tar över. */
export const rummetsLuft = (t: number) => {
  runt('miljo-kontor', 0.1 * mjuk(t, 0.6, 2.4) * (1 - mjuk(t, 4.2, 6)), 1, 0.8);
  // Katten spinner bakom dem tills de är inne.
  ljud.kattspinn(1 - mjuk(t, 1.6, 3.4));
};

/** Morgonen: sekunder från det att hallen syns. Rösterna, stegen och dörren är öppningens egna. Klappen kommer när var och en böjer sig ner. */
export const MORGONLJUD: Ljudet[] = [0.95, 1.25, 1.55, 2.85, 3.0, 3.15, 3.3, 3.45, 3.6].map((t, i): Ljudet => [t, i < 3 ? -0.35 : i % 2 ? 0.35 : -0.35, { in: [['tass-lov', 0.15, 0, { fart: 1.3, langd: 0.16 }]], annars: () => brus(0.05, 900, 0.06) }]);
/** När Echo och Kåda är ensamma: sekunder från det att dörren har stängts. */
export const ENSAMLJUD = (vila: { ser: number; han: readonly [number, number]; hon: readonly [number, number]; vind: number }): Ljudet[] => [
  [vila.ser, -0.3, { in: [['snus', 0.16, 0, { fart: 1.1, langd: 0.22 }]], ton: () => (sinus(523, 440, 0.22, 0.06), sinus(440, 523, 0.24, 0.06, 0.24)) }],
  [vila.hon[1] - 0.25, 0.1, { in: [['tass-lov', 0.3, 0, { fart: 0.75 }], ['tra-duns', 0.12, 0.04, { fart: 0.8 }]], annars: () => ljud.duns(0.12), ton: () => sinus(262, 175, 0.4, 0.07) }],
  [vila.han[1] - 0.25, 0, { in: [['tass-lov', 0.24, 0, { fart: 1 }], ['tra-duns', 0.08, 0.04, { fart: 1.2 }]], annars: () => ljud.duns(0.08), ton: () => ackord([F[0], F[2], F[3], F[5]], 0.1, 0.2, 0.1) }],
  // Luckan gungar lite i vinden, fram och tillbaka.
  [vila.vind + 0.1, 0, { in: [['gnissel', 0.07, 0, { fart: 0.8, langd: 0.6 }], ['svep', 0.1, 0, { fart: 0.5 }]], annars: () => tonen(300, 260, 0.4, { typ: 'sine', styrka: 0.03 }) }],
  [vila.vind + 1.7, 0, { in: [['gnissel', 0.06, 0, { fart: 0.72, langd: 0.6 }]], annars: () => tonen(270, 300, 0.4, { typ: 'sine', styrka: 0.03 }) }],
  [vila.vind + 3.1, 0, { in: [['gnissel', 0.05, 0, { fart: 0.8, langd: 0.6 }]], annars: () => tonen(300, 260, 0.4, { typ: 'sine', styrka: 0.03 }) }],
];

/** Spelar det i listan som hände sedan förra bilden. Det som hoppas över låter inte efteråt. */
export function spelaMellan(lista: readonly Ljudet[], fore: number, nu: number) {
  if (nu <= fore || nu - fore > 0.4) return;
  for (const [t, sida, later] of lista) if (t > fore && t <= nu) spelaLater(later, sida);
}
