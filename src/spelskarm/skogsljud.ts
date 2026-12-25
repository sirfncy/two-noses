import { iSkogen } from '../regler/skogen';
import type { Handelse } from '../regler/varld';
import { SKOGEN } from '../varldar/bokskogen';
import { type Later, type Rad, spelaLater } from './handelseljud';
import { finns, runt, spela } from './inspelat';
import { brus, ljud, tonen } from './ljud';
import { TONFARG } from './svampar';
import type { Ugglan } from './uggla';
import type { Varldsvy } from './varldsvy';
import type { Vy } from './vy';

/** Bokskogens ljud. Alla toner är rena och hämtas ur samma fem, så att det låter fint hur de än blandas. */
export const TON = [261.6, 523.3, 1046.5].flatMap((h) => [1, 1.1225, 1.26, 1.4983, 1.6818].map((k) => h * k));
/** Som när man knackar på ett glas: en ren ton och en ljus överton som dör först. */
export const glas = (n: number, om = 0, styrka = 0.12, langd = 0.8) => (tonen(TON[n], TON[n], langd, { typ: 'sine', styrka, om, ren: true }), tonen(TON[n] * 2.76, TON[n] * 2.76, langd * 0.3, { typ: 'sine', styrka: styrka * 0.28, om, ren: true }));
/** Samma ton på en träskiva. */
const tra = (n: number, om = 0, styrka = 0.2) => (tonen(TON[n], TON[n], 0.5, { styrka, om, ren: true }), tonen(TON[n] * 4, TON[n] * 4, 0.09, { typ: 'sine', styrka: styrka * 0.35, om, ren: true }), brus(0.02, 2400, styrka * 0.8, om));
const rad = (toner: number[], steg: number, om = 0, styrka = 0.12) => toner.forEach((n, i) => glas(n, om + i * steg, styrka));
/** Ugglans röst om inspelningen saknas: den går upp i tonen och sjunker mjukt, med ett andetag runt om. */
const ho = (hz: number, om = 0, langd = 0.5, styrka = 0.3) => (tonen(hz * 0.8, hz, 0.14, { typ: 'sine', styrka, om }), tonen(hz, hz * 0.9, langd, { typ: 'sine', styrka, om: om + 0.1 }), tonen(hz * 2, hz * 1.8, langd * 0.8, { styrka: styrka * 0.2, om: om + 0.1 }), brus(langd, 520, styrka * 0.45, om + 0.08));
/** Hon hoar: riktiga ugglor, sänkta så att hon låter stor. Tonen börjar vid om. Nummer 0 har ett litet förslag före den långa tonen. dovt är långt borta. */
export const hoar = (nr: number, om: number, fart: number, styrka: number, dovt?: number) => void (spela('uggla', { nr, om: Math.max(0, om - [0.34, 0.06, 0.05][nr] / fart), fart, styrka, slump: 0.01, dovt }) || ho(355 * fart, om, [0.42, 0.36, 0.24][nr] * 1.4, styrka * 0.45));

let varv = 0;
/** Inspelningarna, det som låter om de saknas, och tonerna som alltid hörs. Samma ordning som i `handelseljud.ts`. */
const LJUD: Partial<Record<Handelse['typ'], (h: Handelse) => Later>> = {
  // Svamparna ploppar upp en efter en, aldrig med exakt samma melodi två gånger i rad.
  'skog:vaknar': () => ({ in: [['plopp', 0.2, 0.05, { fart: 1.5 }], ['plopp', 0.16, 0.13, { fart: 1.9 }], ['plopp', 0.12, 0.2, { fart: 2.3 }]], ton: () => rad([[5, 7, 8, 10], [7, 8, 9, 12], [3, 5, 7, 9]][varv++ % 3], 0.055, 0.04, 0.1) }),
  // Runt i svamparna: löven rasslar och de små hattarna ploppar fast i pälsen.
  'skog:rullar': () => ({ in: [['tass-lov', 0.5], ['klafs', 0.2, 0.12], ['tass-lov', 0.45, 0.3], ['tass-lov', 0.35, 0.5]], annars: () => (brus(0.4, 1500, 0.3), brus(0.35, 900, 0.3, 0.3)), ton: () => [0.1, 0.24, 0.4, 0.52].forEach((om, i) => tonen(300 + i * 90, 620 + i * 120, 0.07, { typ: 'sine', styrka: 0.12, om })) }),
  'skog:ljus': () => ({ in: [['glitter', 0.14, 0.1]], ton: () => (tonen(196, 262, 0.8, { styrka: 0.12 }), rad([3, 5, 7, 8, 10], 0.07)) }),
  'skog:lianen': () => ({ in: [['tra-knak', 0.34, 0, { fart: 0.8 }], ['gnissel', 0.12, 0.05, { fart: 0.7, langd: 0.6 }]], annars: () => (brus(0.22, 1300, 0.35), tonen(230, 170, 0.32, { typ: 'sawtooth', styrka: 0.045, om: 0.05 })) }),
  // Lianen drar i knuten, och alla grenarna rullar undan på en gång.
  'skog:knut': () => ({ in: [['tra-knak', 0.5], ['svep', 0.4, 0.05, { fart: 0.7 }], ['tass-lov', 0.5, 0.12], ['tass-lov', 0.5, 0.34], ['tass-lov', 0.4, 0.6], ['tass-lov', 0.3, 0.9]], annars: () => (brus(1.1, 2300, 0.4), brus(0.6, 900, 0.4, 0.25)), ton: () => (tonen(170, 330, 0.8, { styrka: 0.12 }), rad([3, 5, 7, 8, 10], 0.1, 0.2)) }),
  'skog:hoppar': () => ({ in: [['svep', 0.24, 0, { fart: 1.2 }]], annars: () => brus(0.1, 1900, 0.3, 0.3), ton: () => tonen(180, 430, 0.2, { typ: 'sine', styrka: 0.2 }) }),
  'skog:fast': () => ({ in: [['klafs', 0.36, 0.04]], annars: () => brus(0.08, 900, 0.22), ton: () => (tonen(190, 430, 0.12, { typ: 'sine', styrka: 0.18 }), tonen(390, 170, 0.1, { typ: 'sine', styrka: 0.12, om: 0.1 })) }),
  // En droppe tänds, och varje nytt grepp är en ton högre än det förra.
  'skog:grepp': (h) => ({ in: [['plopp', 0.16, 0.06, { fart: 1.8 }]], ton: () => glas(4 + Math.min(8, h.nr ?? 0), 0.12, 0.16) }),
  // Trädet böjer sig: ett knak för varje bit, lägre och lägre. Allra längst ut kommer ett långt gnissel.
  'skog:knakar': (h) => ({ in: h.nr === 9 ? [['gnissel', 0.16, 0, { fart: 0.55, langd: 0.9 }], ['tra-knak', 0.4, 0.05, { fart: 0.6 }]] : [['tra-knak', 0.24 + 0.05 * (h.nr ?? 0), 0, { fart: 1.15 - 0.1 * (h.nr ?? 0) }]], annars: () => brus(0.16, 900 - 90 * Math.min(4, h.nr ?? 0), 0.3), ton: () => h.nr === 9 || tonen(392 - 44 * (h.nr ?? 0), 330 - 44 * (h.nr ?? 0), 0.4, { styrka: 0.09 }) }),
  // Kronan landar i mossan med ett stort prassel.
  'skog:kronan': () => ({ in: [['svep', 0.5, 0, { fart: 0.6 }], ['tass-lov', 0.6], ['tass-lov', 0.5, 0.12], ['tass-lov', 0.4, 0.26], ['tra-knak', 0.34, 0.08, { fart: 0.7 }]], annars: () => (brus(0.6, 1900, 0.42), brus(0.3, 500, 0.4)), ton: () => (ljud.duns(0.4), rad([0, 3, 5], 0.1, 0.1, 0.13)) }),
  // Den tappar taget, och trädet fjädrar upp igen: ett glidande wooop.
  'skog:reser': () => ({ in: [['svep', 0.46, 0, { fart: 0.8 }], ['gnissel', 0.08, 0, { fart: 1.2, langd: 0.5 }]], annars: () => brus(0.5, 1500, 0.35), ton: () => tonen(165, 587, 0.55, { typ: 'sine', styrka: 0.2 }) }),
  'skog:kastas': () => ({ in: [['svep', 0.4, 0.05, { fart: 1.2 }]], annars: () => brus(0.3, 2000, 0.3), ton: () => tonen(330, 784, 0.5, { typ: 'sine', styrka: 0.16 }) }),
  // Rötterna vaknar och sträcker på sig, och griper sedan om kronan.
  'skog:rotter': (h) => ({ in: [['tra-knak', 0.28, 0.04, { fart: 1.1 }], ['tass-lov', 0.34, 0.12], ...(h.nr ? [['tra-knak', 0.3, 0.5, { fart: 0.85 }], ['tass-lov', 0.3, 0.8]] as Rad[] : [])], annars: () => brus(0.4, 900, 0.3), ton: () => rad(h.nr ? [0, 2, 3, 5, 7] : [3, 2], h.nr ? 0.2 : 0.14, 0.05, 0.12) }),
  'skog:haller': () => ({ in: [['tra-knak', 0.46, 0, { fart: 0.75 }], ['klick', 0.3, 0.04]], annars: () => brus(0.2, 700, 0.4), ton: () => rad([5, 7, 8, 10, 12], 0.08, 0.05, 0.14) }),
  // Bladen över roten gäspar och fäller undan sig.
  'skog:blad': (h) => ({ in: [['svep', 0.3, 0, { fart: 0.7 }], ['tass-lov', 0.3, 0.12]], annars: () => brus(0.4, 1400, 0.26), ton: () => (tra(5 + 2 * (h.nr ?? 0), 0, 0.2), tra(7 + 2 * (h.nr ?? 0), 0.1, 0.2), glas(8 + 2 * (h.nr ?? 0), 0.2, 0.1)) }),
  'skog:bladigen': () => ({ in: [['tass-lov', 0.3]], annars: () => brus(0.2, 900, 0.22), ton: () => tonen(330, 247, 0.3, { typ: 'sine', styrka: 0.1 }) }),
  // Roten gungar när den stora landar. Landar den mitt för lianen svarar det med en ton till.
  'skog:gungar': (h) => ({ in: [['studs', 0.4, 0, { fart: 0.7 }], ['rep-knak', 0.3, 0.04, { fart: 0.9 }], ['tass-lov', 0.26, 0.05]], annars: () => brus(0.14, 600, 0.4), ton: () => (tonen(131, 98, 0.3, { typ: 'sine', styrka: 0.24 }), h.nr && tonen(262, 330, 0.24, { typ: 'sine', styrka: 0.14, om: 0.05 })) }),
  // Knuten sover hårt så länge lianen är spänd.
  'skog:sovknut': () => ({ in: [], ton: () => tonen(294, 262, 0.22, { typ: 'sine', styrka: 0.1 }) }),
  'skog:knutloss': (h) => ({ in: [['svep', 0.4, 0, { fart: 1.3 }], ['klick', 0.3], ['tass-lov', 0.24, 0.1]], annars: () => brus(0.24, 2400, 0.32), ton: () => rad([3, 5, 7].map((n) => n + 2 * (h.nr ?? 0)), 0.07, 0, 0.16) }),
  // Stocken slår i marken: först den ena änden, sedan den andra.
  'skog:stocken': (h) => ({ in: [['tra-duns', 0.8, 0, { fart: 0.8 }], ['tra-knak', 0.46, 0.02, { fart: 0.65 }], ['tass-lov', 0.4, 0.08]], annars: () => brus(0.3, 400, 0.55), ton: () => (ljud.duns(0.7), h.nr && rad([0, 3, 5, 7, 8, 10], 0.09, 0.12, 0.14)) }),
  // Lysbäret: den som svävar lyfter med en ton som glider uppåt, och varje svamp som vaknar har sin egen.
  'skog:svavar': () => ({ in: [['svep', 0.22, 0, { fart: 1.4 }]], annars: () => brus(0.3, 2200, 0.2), ton: () => tonen(392, 784, 0.7, { typ: 'sine', styrka: 0.12 }) }),
  'skog:lysstig': (h) => ({ in: [['plopp', 0.16, 0.03, { fart: 1.7 }]], ton: () => rad([5 + 2 * (h.nr ?? 0), 7 + 2 * (h.nr ?? 0)], 0.09, 0.03) }),
  // Knoppen på boken slår ut.
  'skog:knopp': () => ({ in: [['svep', 0.22, 0.05, { fart: 0.6 }], ['glitter', 0.14, 0.2]], annars: () => brus(0.4, 1300, 0.2), ton: () => rad([5, 7, 9, 10, 12], 0.09, 0.05, 0.13) }),
  // Skallet studsar runt inne i den ihåliga boken.
  'skog:ihalig': () => ({ in: [['eko', 0.7, 0.16, { fran: 0.3 }]], annars: () => (ljud.skall(true, 0.2, 0.42), ljud.skall(true, 0.42, 0.22), ljud.skall(true, 0.66, 0.1)) }),
  // Luckan slår i bäcken, vattnet tar slut uppifrån och ner, och när den går upp igen kommer det farande.
  'skog:luckan': () => ({ in: [['sten-duns', 0.62, 0, { fart: 0.8 }], ['tra-knak', 0.34, 0, { fart: 0.7 }], ['plask', 0.3, 0.03]], annars: () => brus(0.4, 420, 0.5), ton: () => ljud.duns(0.6) }),
  'skog:torrt': () => ({ in: [['svep', 0.2, 0, { fart: 0.5 }]], annars: () => brus(0.6, 900, 0.16), ton: () => rad([10, 8, 7, 5, 3], 0.08, 0.05, 0.12) }),
  'skog:forsar': () => ({ in: [['tra-knak', 0.3, 0, { fart: 0.9 }], ['plask', 0.42, 0.3, { fart: 0.75 }]], annars: () => brus(1, 1100, 0.45), ton: () => tonen(520, 260, 0.6, { typ: 'sine', styrka: 0.1 }) }),
  'skog:blot': (h) => ({ in: [['plask', 0.5, 0, { fart: 1.15 }], ['skaka', 0.3, 0.5, { fart: h.hund ? 0.95 : 1.25 }]], annars: () => brus(0.4, 1700, 0.4), ton: () => tonen(480, 200, 0.22, { typ: 'sine', styrka: 0.12 }) }),
  // Den nyser, och så prasslar den i väg genom löven.
  'skog:igelkott': () => ({ in: [['snus', 0.3, 0.02, { fart: 1.5 }], ...[0.24, 0.36, 0.48, 0.6, 0.72].map((om): Rad => ['tass-lov', 0.2, om, { fart: 1.5 }])], annars: () => [0.24, 0.36, 0.48, 0.6, 0.72].forEach((om) => brus(0.05, 1700, 0.2, om)), ton: () => (tonen(1300, 1780, 0.09, { typ: 'sine', styrka: 0.09 }), tonen(1700, 1200, 0.08, { typ: 'sine', styrka: 0.07, om: 0.1 })) }),
  'skog:foljer': () => ({ in: [['glitter', 0.08, 0, { fart: 1.5 }]], ton: () => [0, 1, 2, 3, 4].forEach((i) => glas(10 + ((i * 3 + varv++) % 5), i * 0.055, 0.035, 0.3)) }),
  'skog:lykta': () => ({ in: [['klick', 0.16]], ton: () => (tonen(196, 196, 0.7, { styrka: 0.1, ren: true }), glas(8, 0, 0.14), glas(10, 0.11, 0.14)) }),
  'skog:slocknar': () => ({ in: [['svep', 0.14, 0, { fart: 0.6 }]], ton: () => (tonen(523, 330, 0.5, { typ: 'sine', styrka: 0.09 }), tonen(392, 262, 0.5, { typ: 'sine', styrka: 0.07, om: 0.13 })) }),
  // Sipporna slår ut med ett ackord som växer. Fjärilarna lyfter med ett sus av vingar.
  'skog:port': (h) => ({
    in: h.nr === 2 ? [0, 1, 2, 3, 4, 5, 6].map((i): Rad => ['vingar', 0.2 - i * 0.02, i * 0.11, { fart: 2.1 + (i % 3) * 0.25 }]) : [0, 0.28, 0.6].map((om): Rad => ['svep', 0.14, om, { fart: 0.45 }]),
    annars: () => (h.nr === 2 ? Array.from({ length: 16 }, (_, i) => brus(0.05, 2900 - i * 70, 0.26 * (1 - i / 20), i * 0.055)) : [0, 0.25, 0.5].forEach((om) => brus(0.6, 1500, 0.2, om))), ton: () => rad([3, 5, 7, 8, 10, 12], 0.11, 0.1, 0.13),
  }),
  'skog:ormbunke': () => ({ in: [['svep', 0.36, 0, { fart: 0.5 }], ['tass-lov', 0.4, 0.5], ['tass-lov', 0.5, 1]], annars: () => brus(1.3, 1100, 0.28), ton: () => [2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => tra(n, i * 0.1, 0.12)) }),
  // Lyktan: den tänds, lyfts av, hängs upp och ställs ner. Alltid i samma varma ackord.
  'skog:somnar': (h) => ({ in: [], ton: () => glas(1 + Math.min(8, h.nr ?? 0), 0, 0.09, 0.6) }),
  'skog:tands': () => ({ in: [['glitter', 0.12, 0.05, { fart: 0.8 }]], ton: () => (tonen(131, 196, 0.9, { styrka: 0.13, ren: true }), rad([0, 3, 5, 8], 0.13, 0.1, 0.13)) }),
  'skog:lyktan': () => ({ in: [['tra-knak', 0.26, 0, { fart: 1.2 }], ['klick', 0.2, 0.1]], annars: () => brus(0.12, 1300, 0.25), ton: () => (tonen(131, 175, 0.4, { styrka: 0.12, ren: true }), rad([3, 5, 7], 0.08, 0.04, 0.12)) }),
  'skog:hanger': () => ({ in: [['klick', 0.34], ['tra-knak', 0.24, 0.05, { fart: 0.8 }]], annars: () => brus(0.06, 2600, 0.3), ton: () => rad([5, 8, 10, 12], 0.09, 0.08, 0.13) }),
  'skog:staller': () => ({ in: [['tass-lov', 0.34], ['klick', 0.12, 0.03, { fart: 0.7 }]], annars: () => brus(0.1, 700, 0.3), ton: () => (tonen(150, 98, 0.18, { typ: 'sine', styrka: 0.2 }), glas(3, 0.05, 0.08)) }),
  // Den som har gått för långt gnyr till, två små toner nedåt. Inget larm.
  'skog:radd': (h) => { const hog = h.hund === 0 ? 1.3 : 0.85; return { in: [['snus', 0.16, 0, { fart: 1.2 * hog }]], ton: () => (tonen(620 * hog, 520 * hog, 0.16, { typ: 'sine', styrka: 0.1, om: 0.06 }), tonen(560 * hog, 430 * hog, 0.24, { typ: 'sine', styrka: 0.09, om: 0.27 })) }; },
  // Rotporten knakar, sträcker på sig och rullar ihop sig.
  'skog:rotport': () => ({ in: [['tra-knak', 0.42, 0.1, { fart: 0.72 }], ['gnissel', 0.1, 0.2, { fart: 0.6, langd: 0.7 }], ['tass-lov', 0.36, 0.45], ['tra-knak', 0.3, 0.75, { fart: 0.95 }]], annars: () => brus(0.9, 700, 0.35, 0.1), ton: () => rad([0, 2, 3, 5, 7, 8], 0.13, 0.1, 0.12) }),
  // Labyrinten. En häck som ska röra sig skakar i alla löv först, och tonen säger om den tänker stänga sig (nedåt) eller öppna sig (uppåt).
  'skog:hack-darrar': (h) => ({ in: [...[0, 0.13, 0.28, 0.44, 0.62].map((om, i): Rad => ['tass-lov', 0.3 - i * 0.03, om, { fart: 1.5 }]), ['tra-knak', 0.2, 0.08, { fart: 1.2 }]], annars: () => brus(0.8, 2400, 0.24), ton: () => (h.nr ? tonen(165, 131, 0.8, { styrka: 0.11 }) : rad([3, 5], 0.24, 0.05, 0.1)) }),
  'skog:hack-stanger': () => ({ in: [['svep', 0.4, 0, { fart: 0.6 }], ['tass-lov', 0.5], ['tass-lov', 0.44, 0.2], ['tass-lov', 0.36, 0.42], ['tra-knak', 0.3, 0.5, { fart: 0.8 }]], annars: () => brus(0.8, 1700, 0.36) }),
  'skog:hack-oppnar': () => ({ in: [['svep', 0.34, 0, { fart: 0.8 }], ['jordras', 0.18, 0.05, { fart: 1.3, langd: 0.7 }], ['tass-lov', 0.4, 0.1], ['tass-lov', 0.3, 0.36]], annars: () => brus(0.8, 1900, 0.3), ton: () => rad([5, 7, 8, 10], 0.12, 0.05, 0.11) }),
  'skog:hack-framme': (h) => ({ in: h.nr ? [['tra-knak', 0.34, 0, { fart: 0.7 }], ['tass-lov', 0.4]] : [['tass-lov', 0.22]], annars: () => brus(0.12, 800, 0.3), ton: () => h.nr && ljud.duns(0.22) }),
  // Löven kittlas: ett litet skratt ur den som blir knuffad.
  'skog:kittlar': (h) => { const hog = h.hund ? 0.72 : 1.15; return { in: [['tass-lov', 0.42, 0, { fart: 1.4 }], ['tass-lov', 0.34, 0.11, { fart: 1.6 }], ['tass-lov', 0.28, 0.22, { fart: 1.5 }]], annars: () => brus(0.3, 2600, 0.26), ton: () => [0, 0.11, 0.21, 0.32].forEach((om, i) => tonen((760 + i * 70) * hog, (1020 + i * 70) * hog, 0.08, { typ: 'sine', styrka: 0.11, om })) }; },
  'skog:rotport-upp': () => ({ in: [['gnissel', 0.12, 0, { fart: 0.7, langd: 0.5 }], ['tra-knak', 0.36, 0.05, { fart: 0.8 }], ['tass-lov', 0.24, 0.3]], annars: () => brus(0.5, 800, 0.3), ton: () => tonen(131, 196, 0.6, { styrka: 0.12 }) }),
  'skog:rotport-ner': () => ({ in: [['tra-knak', 0.36, 0, { fart: 0.65 }], ['tass-lov', 0.3, 0.12]], annars: () => brus(0.4, 600, 0.32), ton: () => tonen(196, 131, 0.5, { styrka: 0.12 }) }),
  // Blommorna vaknar en ton högre för varje gång.
  'skog:klocka': (h) => ({ in: [['svep', 0.16, 0, { fart: 1.2 }], ['glitter', 0.12, 0.08]], ton: () => rad([[5, 8], [7, 10], [8, 11], [5, 8, 10, 12]][h.nr ?? 0], 0.12, 0.04, 0.15) }),
  'skog:klocka-somnar': () => ({ in: [['svep', 0.12, 0, { fart: 0.7 }]], ton: () => (tonen(523, 392, 0.4, { typ: 'sine', styrka: 0.1 }), tonen(392, 294, 0.4, { typ: 'sine', styrka: 0.07, om: 0.14 })) }),
  'skog:visar': () => ({ in: [['glitter', 0.12, 0, { fart: 1.4 }]], ton: () => rad([10, 12, 11, 13], 0.1, 0, 0.07) }),
  // Den runda skivan: den knakar till, vrider sig tungt som en stor speldosa och slår i.
  'skog:skiva-darrar': () => ({ in: [['tra-knak', 0.34, 0, { fart: 0.7 }], ['jordras', 0.2, 0.06, { langd: 0.6 }]], annars: () => brus(0.5, 500, 0.3), ton: () => tonen(98, 110, 0.6, { styrka: 0.13 }) }),
  'skog:skiva': (h) => ({ in: [['gnissel', 0.14, 0, { fart: 0.45, langd: 1.7 }], ['tra-knak', 0.4, 0.1, { fart: 0.55 }], ['jordras', 0.32, 0, { fart: 0.8, langd: 1.7 }], ['tra-knak', 0.32, 0.95, { fart: 0.6 }]], annars: () => brus(1.9, 420, 0.4), ton: () => [0, 2, 3, 5, 6, 7, 8].forEach((n, i) => tra(n + 2 * (h.nr ?? 0), i * 0.27, 0.13)) }),
  'skog:skiva-framme': (h) => ({ in: [['tra-duns', 0.7, 0, { fart: 0.7 }], ['tass-lov', 0.3, 0.04]], annars: () => brus(0.2, 400, 0.45), ton: () => (ljud.duns(0.4), rad(h.nr === 2 ? [5, 8, 10, 12] : [3, 5, 8], 0.1, 0.05, 0.13)) }),
  // Framme i mitten: allt stängs mjukt bakom dem.
  'skog:mitten': () => ({ in: [['svep', 0.46, 0, { fart: 0.5 }], ['tass-lov', 0.5, 0.1], ['tra-knak', 0.4, 0.5, { fart: 0.6 }], ['tra-duns', 0.46, 0.85, { fart: 0.6 }]], annars: () => brus(1, 700, 0.4), ton: () => rad([0, 3, 5, 7, 8, 10, 12], 0.16, 0.3, 0.13) }),
  // Jätteträdet. Hyllorna viker ut sig, och varje våning är en ton högre än den förra.
  'skog:hylla': (h) => ({ in: [['svep', 0.2, 0, { fart: 1.1 }], ['tra-knak', 0.2, 0.06, { fart: 1.2 }]], annars: () => brus(0.14, 1200, 0.24), ton: () => (tra(5 + (h.nr ?? 0), 0.12, 0.2), glas(5 + (h.nr ?? 0), 0.14, 0.09)) }),
  'skog:steg': (h) => ({ in: [['studs', 0.14, 0, { fart: 1.4 }]], ton: () => glas(5 + (h.nr ?? 0), 0, 0.12) }),
  'skog:tapper': () => ({ in: [['klafs', 0.4, 0, { fart: 0.7 }], ['tass-lov', 0.24, 0.05]], annars: () => brus(0.16, 500, 0.35), ton: () => tonen(131, 110, 0.4, { styrka: 0.14 }) }),
  'skog:andas-in': () => ({ in: [['snark', 0.34, 0, { fart: 0.5, langd: 1.2 }]], annars: () => brus(1.1, 240, 0.4) }),
  // Ut genom hålet visslar det. Är hålet täppt blir det en djup ton rakt upp genom stammen.
  'skog:andas-ut': (h) => ({ in: [['svep', h.nr ? 0.44 : 0.3, 0, { fart: h.nr ? 0.5 : 0.75 }]], annars: () => brus(1.2, h.nr ? 420 : 1300, 0.36), ton: () => (h.nr ? tonen(98, 147, 1.1, { styrka: 0.16 }) : tonen(392, 330, 1, { typ: 'sine', styrka: 0.08 })) }),
  'skog:lyfts': () => ({ in: [['svep', 0.46, 0, { fart: 0.7 }], ['glitter', 0.12, 0.1]], annars: () => brus(0.8, 1500, 0.35), ton: () => (tonen(196, 587, 0.9, { typ: 'sine', styrka: 0.18 }), rad([5, 7, 8, 10, 12], 0.12, 0.05, 0.1)) }),
  'skog:mjukt': () => ({ in: [['studs', 0.36, 0, { fart: 0.9 }]], annars: () => brus(0.1, 700, 0.3), ton: () => rad([10, 12], 0.09, 0, 0.13) }),
  'skog:fangad': () => ({ in: [['glitter', 0.2, 0, { fart: 1.3 }]], ton: () => rad([12, 11, 10, 11, 12, 13], 0.09, 0, 0.09) }),
  'skog:klykan': () => ({ in: [['tass-gras', 0.4], ['tra-knak', 0.3, 0.04, { fart: 0.7 }]], annars: () => brus(0.2, 600, 0.35), ton: () => rad([3, 5, 7, 8], 0.1, 0.05, 0.13) }),
  // Lyktan är uppe i knoppen. Allt väntar på ett skall.
  'skog:hjartat': () => ({ in: [['klick', 0.3], ['glitter', 0.16, 0.05]], annars: () => brus(0.06, 2600, 0.3), ton: () => rad([5, 7, 8, 10, 12, 13], 0.1, 0.03, 0.14) }),
  // Hela skogen vaknar: hjärtat slår, ljuset rullar ut genom kronan och tonerna klättrar tre oktaver.
  'skog:vaknat': () => ({ in: [['svep', 0.6, 0, { fart: 0.42 }], ['glitter', 0.3, 0.1, { fart: 0.8 }], ['tass-lov', 0.5, 0.4], ['tass-lov', 0.5, 0.8], ['svep', 0.5, 1, { fart: 0.5 }], ['glitter', 0.24, 1.6], ['tass-lov', 0.4, 1.5], ['vingar', 0.4, 2.1, { fart: 0.5 }], ['fagel', 0.3, 3], ['glitter', 0.2, 3.2, { fart: 1.2 }], ['fagel', 0.26, 5]], annars: () => brus(2.4, 900, 0.4), ton: () => (ljud.duns(0.6), tonen(65, 131, 2.4, { styrka: 0.2 }), rad([0, 2, 3, 5, 7, 8, 10, 11, 12, 13], 0.19, 0.15, 0.15), [0, 3, 5, 8, 10].forEach((n) => glas(n, 2.4, 0.12, 2.6)), rad([10, 12, 13, 12, 10, 8, 10], 0.3, 4.4, 0.08)) }),
  'skog:nere': () => ({ in: [['tass-lov', 0.5], ['tass-gras', 0.4, 0.03]], annars: () => brus(0.2, 900, 0.3), ton: () => rad([5, 8, 10], 0.1, 0.05, 0.12) }),
  // Ormbunken gäspar, men det är för mörkt för att gå upp.
  'skog:gaspar': () => ({ in: [['svep', 0.2, 0.05, { fart: 0.55 }]], annars: () => brus(0.6, 800, 0.16), ton: () => (tonen(196, 294, 0.42, { styrka: 0.12 }), tonen(294, 165, 0.7, { styrka: 0.11, om: 0.4 })) }),
  // Ett litet steg i en melodi som blir färdig framme vid ugglan.
  'skog:tass': (h) => ({ in: [['tass-lov', 0.12]], ton: () => tra([5, 7, 8, 9, 8, 10, 10, 12][h.nr ?? 0], 0, 0.13) }),
  // Snarkningen tystnar mitt i ett andetag, och en låg ton håller andan med dem.
  'skog:varnar': () => ({ in: [['snus', 0.34, 0, { fart: 0.5 }], ['tass-lov', 0.12, 0.3, { fart: 0.8 }]], annars: () => brus(0.3, 420, 0.3), ton: () => (tonen(98, 98, 1.1, { styrka: 0.13, ren: true }), tonen(147, 147, 0.8, { styrka: 0.07, ren: true, om: 0.35 })) }),
  // Hon mumlar bara och somnar om.
  'skog:fint': () => ({ in: [['snus', 0.3, 0, { fart: 0.55 }], ['snus', 0.2, 0.9, { fart: 0.5 }]], annars: () => brus(0.3, 420, 0.24), ton: () => (tonen(98, 98, 0.5, { styrka: 0.11, ren: true }), hoar(2, 0.5, 0.62, 0.22, 900), rad([5, 3], 0.2, 1, 0.08)) }),
  // Ögat slås upp. Tonen säger vilket: lågt för vänster, högt för höger, båda när båda tittar och en glidning när hon sveper.
  'skog:blick': (h) => { const n = h.nr ?? 2; return { in: [['plopp', 0.32, 0, { fart: 0.6 }]], annars: () => tonen(240, 120, 0.12, { typ: 'sine', styrka: 0.2 }), ton: () => (n === 3 ? tonen(196, 330, 2.2, { styrka: 0.1, ren: true }) : n === 4 ? (tra(5, 0, 0.16), tra(3, 0.22, 0.12)) : [[3], [7], [3, 7]][n]?.forEach((q) => tra(q, 0, 0.22))) }; },
  // Någon blev sedd: ett litet pip av skräck.
  'skog:sedd': (h) => ({ in: [['snus', 0.4, 0, { fart: h.hund ? 1 : 1.5 }]], ton: () => (tonen(h.hund ? 520 : 880, h.hund ? 900 : 1500, 0.12, { typ: 'sine', styrka: 0.17 }), rad([12, 9, 7, 4, 2], 0.05, 0.05, 0.13)) }),
  // Två rungande hoanden, så starka att bilden gungar.
  'skog:hoar': () => ({ in: [['svep', 0.4, 0.05, { fart: 0.6 }]], annars: () => brus(0.4, 700, 0.4), ton: () => (hoar(2, 0.16, 0.46, 1), hoar(1, 0.78, 0.4, 1), ljud.duns(0.5), tonen(73, 65, 0.5, { styrka: 0.2, om: 0.16 }), tonen(65, 55, 0.7, { styrka: 0.22, om: 0.78 })) }),
  // Vindstöten med alla löven.
  'skog:vindstot': () => ({ in: [['vingar', 0.9, 0, { fart: 0.38 }], ['svep', 0.7, 0.04, { fart: 0.42 }], ['svep', 0.55, 0.3, { fart: 0.5 }], ['svep', 0.4, 0.62, { fart: 0.62 }], ['vingar', 0.6, 0.5, { fart: 0.42 }], ['tass-lov', 0.6, 0.1], ['tass-lov', 0.5, 0.34, { fart: 0.8 }], ['tass-lov', 0.4, 0.66], ['tass-lov', 0.3, 1, { fart: 1.2 }]], annars: () => (brus(1.5, 620, 0.9), brus(1.2, 1600, 0.4, 0.15)), ton: () => tonen(330, 98, 1.3, { typ: 'sine', styrka: 0.14, om: 0.05 }) }),
  // En torr kvist knäcks. Bara den stora är så tung.
  'skog:knak': () => ({ in: [['tra-knak', 0.42, 0, { fart: 1.35 }], ['tass-lov', 0.4, 0.02]], annars: () => (brus(0.05, 2600, 0.5), brus(0.06, 1500, 0.35, 0.05)) }),
  // Mossan tänds, en ton högre för varje tuva.
  'skog:tuva': (h) => ({ in: [['glitter', 0.1, 0.02, { fart: 1.2 }]], ton: () => glas(4 + (h.nr ?? 0), 0, 0.13) }),
  // Hon blinkar, hoar två gånger, ruskar på sig och ler.
  'skog:vacker': () => ({ in: [['svep', 0.3, 2.62, { fart: 0.8 }], ['svep', 0.3, 2.8, { fart: 0.9 }]], annars: () => brus(0.5, 1900, 0.35, 2.65), ton: () => (hoar(2, 1.92, 0.62, 0.8), hoar(1, 2.42, 0.56, 0.85), rad([3, 5, 7, 8, 10], 0.12, 2.9)) }),
  'skog:lyfter': () => ({ in: [['vingar', 0.8, 0, { fart: 0.42 }], ['svep', 0.4, 0, { fart: 0.5 }], ['tass-lov', 0.5, 0.05], ['tass-lov', 0.4, 0.25]], annars: () => brus(0.9, 520, 0.6), ton: () => (tonen(110, 230, 1, { styrka: 0.16 }), rad([5, 7, 8, 10, 12], 0.14, 0.2)) }),
  // Ett ben i luften: en ton högre för varje de fångar.
  'skog:luftben': (h) => ({ in: [['svep', 0.34, 0, { fart: 0.9 }]], annars: () => brus(0.25, 1800, 0.2), ton: () => (glas([3, 5, 7, 8, 10][(h.nr ?? 0) % 5], 0, 0.16), glas([7, 8, 10, 12, 14][(h.nr ?? 0) % 5], 0.09, 0.12)) }),
  'skog:landat': () => ({ in: [['tass-gras', 0.6], ['jordras', 0.26, 0.02, { fart: 1.2, langd: 0.8 }], ['svep', 0.4, 0.04, { fart: 0.55 }]], annars: () => brus(0.6, 520, 0.45), ton: () => (ljud.duns(0.45), rad([5, 8, 10, 12], 0.12, 0.15, 0.14)) }),
  'skog:studsar': () => ({ in: [['studs', 0.5]], ton: () => tonen(120, 390, 0.24, { typ: 'sine', styrka: finns('studs') ? 0.2 : 0.36 }) }),
  'skog:slarupp': () => ({ in: [['studs', 0.75, 0, { fart: 0.7 }], ['svep', 0.4, 0.06, { fart: 0.8 }]], annars: () => brus(0.3, 700, 0.65), ton: () => (tonen(90, 720, 0.42, { typ: 'sine', styrka: 0.34 }), rad([5, 7, 8, 10, 12], 0.08, 0.2, 0.14)) }),
  'skog:lov': () => ({ in: [['tass-lov', 0.42]], annars: () => (brus(0.09, 3600, 0.26), brus(0.07, 2000, 0.18, 0.05)) }),
  // Någon landar i en lövhög: ett mjukt plask av löv som singlar ner efteråt.
  'skog:lovhog': (h) => ({ in: [['tass-lov', 0.8, 0, { fart: 0.8 }], ['svep', 0.3, 0, { fart: 0.8 }], ['tass-lov', 0.6, 0.09], ['tass-lov', 0.4, 0.24], ['tass-lov', 0.24, 0.5, { fart: 1.2 }], ['tass-lov', 0.16, 0.85, { fart: 1.3 }]], annars: () => (brus(0.5, 2600, 0.45), brus(0.7, 1500, 0.2, 0.25)), ton: () => (tonen(h.hund ? 120 : 190, h.hund ? 70 : 110, 0.16, { typ: 'sine', styrka: 0.2 }), glas(8 + (varv++ % 3), 0.05, 0.06, 0.5)) }),
  // Båda samtidigt: löven virvlar runt, högre och högre.
  'skog:virvel': () => ({ in: [0, 0.32, 0.64, 0.98, 1.34, 1.72].flatMap((om, i): Rad[] => [['svep', 0.34 - i * 0.02, om, { fart: 0.8 + i * 0.09 }], ['tass-lov', 0.34, om + 0.1, { fart: 1.1 }]]), annars: () => [0, 0.4, 0.8, 1.2, 1.6].forEach((om, i) => brus(0.45, 1500 + i * 260, 0.3, om)), ton: () => rad([0, 3, 5, 7, 8, 10, 12, 13], 0.14, 0.05, 0.13) }),
  // Den stora röksvampen: en djup, rund puff, och löven ovanför den far upp. Den storas låter dovare.
  'skog:poff': (h) => ({ in: [['plopp', 0.6, 0, { fart: h.nr ? 0.42 : 0.56 }], ['svep', 0.5, 0.02, { fart: 0.7 }], ['tass-lov', 0.7, 0.05, { fart: 0.8 }], ['tass-lov', 0.5, 0.18]], annars: () => (tonen(h.nr ? 200 : 270, 90, 0.24, { typ: 'sine', styrka: 0.3 }), brus(0.6, 1700, 0.4)), ton: () => (tonen(h.nr ? 98 : 131, h.nr ? 65 : 87, 0.3, { typ: 'sine', styrka: 0.24 }), glas(h.nr ? 5 : 8, 0.06, 0.12)) }),
  'skog:lovfaller': () => ({ in: [['tass-lov', 0.34, 0, { fart: 0.9 }], ['tass-lov', 0.26, 0.2]], annars: () => brus(0.4, 1200, 0.2) }),
  'skog:lovvall': () => ({ in: [['svep', 0.7, 0, { fart: 0.5 }], ...[0, 0.08, 0.18, 0.32, 0.5, 0.75, 1.05].map((om, i): Rad => ['tass-lov', 0.8 - i * 0.09, om, { fart: 0.8 + i * 0.08 }])], annars: () => (brus(1.3, 2200, 0.5), brus(0.5, 600, 0.4)), ton: () => rad([0, 3, 5, 7, 8, 10, 12, 13], 0.09, 0.06, 0.15) }),
  'skog:puff': () => ({ in: [['plopp', 0.4, 0, { fart: 0.62 }]], annars: () => tonen(270, 140, 0.16, { typ: 'sine', styrka: 0.22 }), ton: () => (brus(0.4, 900, 0.36), glas(10 + (varv++ % 4), 0.12, 0.05, 0.4)) }),
  'skog:ton': (h) => ({ in: [['studs', 0.2, 0, { fart: 1.3 }]], ton: () => (tra(5 + (h.nr ?? 0), 0, 0.34), glas(5 + (h.nr ?? 0), 0, 0.1)) }),
  'skog:ackord': () => ({ in: [['glitter', 0.2, 0.3]], ton: () => ([0, 5, 7, 8, 10].forEach((n) => tra(n, 0.02 * n, 0.2)), rad([10, 11, 12, 13], 0.09, 0.3, 0.09)) }),
};
/** Små moln där något händer: färgen, hur många och hur hårt. */
const MOLN: Partial<Record<Handelse['typ'], [string, number, number]>> = {
  'skog:vaknar': ['#8ffbe9', 6, 2.6], 'skog:ljus': ['#8ffbe9', 16, 4], 'skog:knut': ['#7cc48a', 18, 4.5], 'skog:fast': ['#ffb93b', 5, 2.2], 'skog:kronan': ['#7cc48a', 20, 4],  'skog:haller': ['#8fb9a0', 14, 3.4], 'skog:blad': ['#8fe0b8', 8, 2.6], 'skog:gungar': ['#9fd8b8', 6, 2.4], 'skog:knutloss': ['#8cc4ff', 12, 3.4], 'skog:stocken': ['#b9d8b0', 18, 4], 'skog:knopp': ['#ffd9a0', 12, 3], 'skog:forsar': ['#d6fff8', 14, 4], 'skog:blot': ['#d6fff8', 20, 4.5], 'skog:luckan': ['#d6fff8', 8, 3],
  'skog:hack-darrar': ['#7cc48a', 5, 2.2], 'skog:hack-oppnar': ['#9fe3b4', 10, 3], 'skog:hack-framme': ['#7cc48a', 12, 3.4], 'skog:kittlar': ['#a6e3a8', 10, 3.6], 'skog:klocka': ['#9fd0ff', 12, 3], 'skog:rotport-upp': ['#8fb9a0', 8, 2.6], 'skog:skiva-darrar': ['#d6b98a', 8, 2.4], 'skog:skiva-framme': ['#d6b98a', 16, 3.6], 'skog:mitten': ['#8ffbe9', 16, 4],
  'skog:hylla': ['#8ffbe9', 6, 2.2], 'skog:lyfts': ['#d4fff8', 10, 4], 'skog:mjukt': ['#8ffbe9', 8, 2.4], 'skog:fangad': ['#ffe58a', 14, 3], 'skog:klykan': ['#7cc48a', 14, 3], 'skog:hjartat': ['#ffd98a', 18, 4], 'skog:vaknat': ['#ffe9a8', 40, 8], 'skog:nere': ['#f0b13e', 16, 4],
  'skog:lykta': ['#ffe58a', 14, 3], 'skog:tands': ['#ffd680', 16, 3.4], 'skog:hanger': ['#ffd680', 12, 3], 'skog:staller': ['#d6b98a', 6, 1.8], 'skog:rotport': ['#8fb9a0', 16, 4], 'skog:port': ['#ffffff', 18, 5], 'skog:ormbunke': ['#a6e3a8', 14, 4], 'skog:igelkott': ['#d6b98a', 6, 2.4], 'skog:slarupp': ['#ffd0b4', 20, 5], 'skog:lyfter': ['#d8c8a4', 28, 7], 'skog:landat': ['#e8d2b0', 22, 5],
};
export function skogshandelse(vy: Vy, h: Handelse) {
  const later = LJUD[h.typ], { hundar } = vy.varld?.v ?? {};
  if (later) spelaLater(later(h), hundar ? (h.x - (hundar[0].x + hundar[1].x) / 2) / 12 : 0);
  const m = MOLN[h.typ];
  if (m) vy.varld?.puff(h.x, h.y + 0.3, h.z, ...m);
  if (h.typ === 'skog:ton') vy.varld?.puff(h.x, h.y + 0.5, h.z, TONFARG[(h.nr ?? 0) % 6], 6, 3);
  if (h.typ === 'skog:ackord') TONFARG.forEach((f) => vy.varld?.puff(h.x, h.y + 0.6, h.z, f, 5, 5));
  if (h.typ === 'skog:lyfter' || h.typ === 'skog:landat' || h.typ === 'skog:vindstot') vy.stot(0.5);
  if (h.typ === 'skog:hoar') setTimeout(() => vy.stot(0.9), 160), setTimeout(() => vy.stot(1), 780);
}

/** Natten runt omkring: en uggla långt borta som kommer närmare, vattenfallet, snarkningarna, vingslagen och till sist havet. Syrsorna går runt i `BAKGRUND`. */
export function nattljud(vy: Varldsvy, ugglan: Ugglan) {
  const s = iSkogen(vy.v), nasta: Record<string, number> = {}, { fall, uggla: plats } = SKOGEN;
  let fas = 0, andetag = 0, sag = 0, steg = -1, sist = 0, stod = 0, tid = 0;
  return (t: number) => {
    // Så länge hon andas i bild räknas andetagen, men i paus och i menyerna står reglerna stilla, och då är natten tyst.
    const dt = Math.min(0.1, t - sist), a = Math.floor((t * 1.5 + Math.PI / 2) / Math.PI), nyttAndetag = a !== andetag;
    (andetag = a), (sist = t), (stod = vy.v.stegNr === steg ? stod + dt : 0), (steg = vy.v.stegNr);
    if (stod > 0.1) return;
    tid += dt;
    const { hundar } = vy.v, x = (hundar[0].x + hundar[1].x) / 2, z = (hundar[0].z + hundar[1].z) / 2, u = s.uggla;
    const dags = (namn: string, vila: number) => { const nu = tid >= (nasta[namn] ??= tid + vila * 0.5); if (nu) nasta[namn] = tid + vila; return nu; };
    const flyger = u.lage === 'flyger' || (u.lage === 'vaknar' && u.t > 3.6) || (u.lage === 'hemma' && u.t < 5);
    if (z > -330 && !finns('miljo-natt') && dags('syrsa', 3 + Math.random() * 3)) [0, 0.07, 0.14].forEach((om) => tonen(3900, 3860, 0.045, { typ: 'sine', styrka: 0.014, om }));
    if (z < -40 && z > -255 && dags('ho', 15 + Math.random() * 8)) { const nara = Math.min(1, -z / 250); hoar(0, 0, 0.6, 0.12 + 0.2 * nara, 600 + 1600 * nara); }
    // Vattenfallet hörs redan innan det syns.
    const df = Math.hypot(x - fall.x, z - fall.z);
    const forsar = Math.max(0, 1 - df / 17) * s.fall.flod;
    if (df < 14 && s.fall.sinat > 0.9 && dags('dropp', 0.34)) tonen(1250, 720, 0.07, { typ: 'sine', styrka: 0.05 * (1 - df / 14) });
    if (!runt('fors', forsar * 0.13) && forsar > 0 && dags('fall', 0.4)) brus(1.3, 1100, 0.16 * forsar);
    // Hon andas in och blåser ut. Håller hon andan har hon hört något.
    const n = 1 - Math.abs(z - plats.z) / 44;
    if (u.lage === 'sover' && n > 0 && nyttAndetag && u.oro < 0.35) {
      // Skrovligt in och en vissling ut. Halvorna spelas var för sig, så att hon kan tystna mitt i.
      const ut = a % 2;
      if (!ut) sag = 1 - sag;
      if (!spela('snark', { nr: sag, styrka: (ut ? 0.42 : 0.55) * n, fart: 0.62, slump: 0.02, fran: ut ? [1.36, 1.58][sag] : 0, langd: ut ? 1.7 : 2 }))
        ut ? (tonen(215, 158, 1.4, { typ: 'sine', styrka: 0.1 * n }), brus(1.5, 760, 0.2 * n)) : (tonen(60, 72, 1.5, { styrka: 0.16 * n }), brus(1.5, 260, 0.6 * n));
    }
    if (flyger) {
      const slag = Math.floor((ugglan.nu.fas - Math.PI / 2) / (2 * Math.PI));
      if (slag !== fas && ugglan.nu.slag > 0.12) (brus(0.42, 480, 0.34 * ugglan.nu.slag), spela('vingar', { styrka: 0.44 * ugglan.nu.slag, fart: 0.5 }) || brus(0.3, 1500, 0.16 * ugglan.nu.slag, 0.05));
      fas = slag;
      if (u.lage === 'flyger' && !runt('miljo-vind', 0.16) && dags('vind', 0.5)) brus(1.4, 640, 0.14);
    }
    // På andra sidan bryter vågorna mot stranden, måsarna är vakna och fåglarna i träden börjar.
    const hav = Math.min(1, (-380 - z) / 30);
    if (hav > 0 && !runt('vagor', 0.34 * hav) && dags('hav', 3.1 + Math.random())) (brus(2.8, 640, 0.34), brus(1.6, 1700, 0.09, 0.9));
    if (hav > 0.4 && dags('mas', 8 + Math.random() * 7)) spela('mas', { styrka: 0.11, dovt: 3200, pan: Math.random() - 0.5 });
    if (hav > 0.8 && dags('fagel', 4 + Math.random() * 5)) spela('fagel', { styrka: 0.1, pan: Math.random() * 1.4 - 0.7, slump: 0.12 });
  };
}
