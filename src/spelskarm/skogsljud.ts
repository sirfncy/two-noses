import { iSkogen } from '../regler/skogen';
import type { Handelse } from '../regler/varld';
import { SKOGEN } from '../varldar/bokskogen';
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
/** Ugglan hoar: rösten går upp i tonen och sjunker mjukt, med ett andetag runt om. */
export const ho = (hz: number, om = 0, langd = 0.5, styrka = 0.3) => (tonen(hz * 0.8, hz, 0.14, { typ: 'sine', styrka, om }), tonen(hz, hz * 0.9, langd, { typ: 'sine', styrka, om: om + 0.1 }), tonen(hz * 2, hz * 1.8, langd * 0.8, { styrka: styrka * 0.2, om: om + 0.1 }), brus(langd, 520, styrka * 0.45, om + 0.08));

let varv = 0;
const LJUD: Partial<Record<Handelse['typ'], (h: Handelse) => void>> = {
  // Svamparna tänds en efter en, aldrig med exakt samma melodi två gånger i rad.
  'skog:vaknar': () => rad([[5, 7, 8, 10], [7, 8, 9, 12], [3, 5, 7, 9]][varv++ % 3], 0.055, 0.04, 0.1),
  'skog:rullar': () => (brus(0.4, 1500, 0.3), brus(0.35, 900, 0.3, 0.3), [0.1, 0.24, 0.4, 0.52].forEach((om, i) => tonen(300 + i * 90, 620 + i * 120, 0.07, { typ: 'sine', styrka: 0.12, om }))),
  'skog:ljus': () => (tonen(196, 262, 0.8, { styrka: 0.12 }), rad([3, 5, 7, 8, 10], 0.07)),
  'skog:lianen': () => (brus(0.22, 1300, 0.35), tonen(230, 170, 0.32, { typ: 'sawtooth', styrka: 0.045, om: 0.05 })),
  // Lianen drar i knuten, och alla grenarna rullar undan på en gång.
  'skog:knut': () => (brus(1.1, 2300, 0.4), brus(0.6, 900, 0.4, 0.25), tonen(170, 330, 0.8, { styrka: 0.12 }), rad([3, 5, 7, 8, 10], 0.1, 0.2)),
  'skog:hoppar': () => (tonen(180, 430, 0.2, { typ: 'sine', styrka: 0.26 }), brus(0.1, 1900, 0.3, 0.3)),
  'skog:fast': () => (tonen(190, 430, 0.12, { typ: 'sine', styrka: 0.22 }), tonen(390, 170, 0.1, { typ: 'sine', styrka: 0.16, om: 0.1 }), brus(0.08, 900, 0.22)),
  // Varje nytt grepp är en ton högre än det förra.
  'skog:grepp': (h) => glas(4 + Math.min(8, h.nr ?? 0), 0.12, 0.16),
  // Proppen flyger ur, och kådan börjar klucka fram.
  'skog:propp': () => (tonen(140, 920, 0.14, { typ: 'sine', styrka: 0.42 }), brus(0.12, 1400, 0.45), [0.35, 0.6, 0.86, 1.15, 1.46, 1.8, 2.2].forEach((om, i) => tonen(165 + (i % 3) * 22, 255 + (i % 3) * 26, 0.13, { typ: 'sine', styrka: 0.14, om }))),
  'skog:stelnat': () => (brus(0.05, 3200, 0.35), brus(0.04, 2600, 0.25, 0.08), rad([5, 7, 8, 10, 12], 0.05, 0.05)),
  // Skallet studsar runt inne i den ihåliga boken.
  'skog:ihalig': () => (ljud.skall(true, 0.2, 0.42), ljud.skall(true, 0.42, 0.22), ljud.skall(true, 0.66, 0.1)),
  'skog:fall': () => (brus(1.2, 2600, 0.4), rad([12, 10, 8, 7, 5], 0.08, 0, 0.1)),
  'skog:delas': () => (brus(1, 1300, 0.55), tonen(280, 620, 0.6, { typ: 'sine', styrka: 0.16 }), rad([5, 8, 10], 0.1, 0.3)),
  'skog:igelkott': () => (tonen(1300, 1780, 0.09, { typ: 'sine', styrka: 0.1 }), tonen(1700, 1200, 0.08, { typ: 'sine', styrka: 0.08, om: 0.1 }), [0.24, 0.36, 0.48, 0.6, 0.72].forEach((om) => brus(0.05, 1700, 0.2, om))),
  'skog:foljer': () => [0, 1, 2, 3, 4].forEach((i) => glas(10 + ((i * 3 + varv++) % 5), i * 0.055, 0.035, 0.3)),
  'skog:lykta': () => (tonen(196, 196, 0.7, { styrka: 0.1, ren: true }), glas(8, 0, 0.14), glas(10, 0.11, 0.14)),
  'skog:slocknar': () => (tonen(523, 330, 0.5, { typ: 'sine', styrka: 0.09 }), tonen(392, 262, 0.5, { typ: 'sine', styrka: 0.07, om: 0.13 })),
  // Sipporna slår ut med ett ackord som växer. Fjärilarna lyfter med ett sus av vingar.
  'skog:port': (h) => (h.nr === 2 ? Array.from({ length: 16 }, (_, i) => brus(0.05, 2900 - i * 70, 0.26 * (1 - i / 20), i * 0.055)) : [0, 0.25, 0.5].forEach((om) => brus(0.6, 1500, 0.24, om)), rad([3, 5, 7, 8, 10, 12], 0.11, 0.1, 0.13)),
  'skog:ormbunke': () => (brus(1.3, 1100, 0.28), [2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((n, i) => tra(n, i * 0.1, 0.12))),
  // Ett litet steg i en melodi som blir färdig framme vid ugglan.
  'skog:tass': (h) => tra([5, 7, 8, 7, 9, 8, 10, 9, 10, 12][h.nr ?? 0], 0, 0.13),
  'skog:tittar': () => (ho(210, 0.64, 0.2, 0.24), ho(262, 1.02, 0.34, 0.24)),
  // Hon blinkar, hoar två gånger, ruskar på sig och ler.
  'skog:vacker': () => (ho(196, 1.94, 0.24, 0.36), ho(196, 2.42, 0.6, 0.38), brus(0.5, 1900, 0.35, 2.65), rad([3, 5, 7, 8, 10], 0.12, 2.9)),
  'skog:lyfter': () => (tonen(110, 230, 1, { styrka: 0.16 }), brus(0.9, 520, 0.6), rad([5, 7, 8, 10, 12], 0.14, 0.2)),
  'skog:landat': () => (ljud.duns(0.45), brus(0.6, 520, 0.45), rad([5, 8, 10, 12], 0.12, 0.15, 0.14)),
  'skog:studsar': () => tonen(120, 390, 0.24, { typ: 'sine', styrka: 0.36 }),
  'skog:slarupp': () => (brus(0.3, 700, 0.65), tonen(90, 720, 0.42, { typ: 'sine', styrka: 0.42 }), rad([5, 7, 8, 10, 12], 0.08, 0.2, 0.14)),
  'skog:lov': () => (brus(0.09, 3600, 0.26), brus(0.07, 2000, 0.18, 0.05)),
  'skog:puff': () => (tonen(270, 140, 0.16, { typ: 'sine', styrka: 0.22 }), brus(0.4, 900, 0.42), glas(10 + (varv++ % 4), 0.12, 0.05, 0.4)),
  'skog:ton': (h) => (tra(5 + (h.nr ?? 0), 0, 0.34), glas(5 + (h.nr ?? 0), 0, 0.1)),
  'skog:ackord': () => ([0, 5, 7, 8, 10].forEach((n) => tra(n, 0.02 * n, 0.2)), rad([10, 11, 12, 13], 0.09, 0.3, 0.09)),
};
/** Små moln där något händer: färgen, hur många och hur hårt. */
const MOLN: Partial<Record<Handelse['typ'], [string, number, number]>> = {
  'skog:vaknar': ['#8ffbe9', 6, 2.6], 'skog:ljus': ['#8ffbe9', 16, 4], 'skog:knut': ['#7cc48a', 18, 4.5], 'skog:fast': ['#ffb93b', 5, 2.2], 'skog:propp': ['#ffb93b', 14, 4.5], 'skog:stelnat': ['#ffe08a', 12, 3], 'skog:delas': ['#d6fff8', 18, 5],
  'skog:lykta': ['#ffe58a', 14, 3], 'skog:port': ['#ffffff', 18, 5], 'skog:ormbunke': ['#a6e3a8', 14, 4], 'skog:igelkott': ['#d6b98a', 6, 2.4], 'skog:slarupp': ['#ffd0b4', 20, 5], 'skog:lov': ['#ff9a45', 2, 3], 'skog:lyfter': ['#d8c8a4', 28, 7], 'skog:landat': ['#e8d2b0', 22, 5],
};
export function skogshandelse(vy: Vy, h: Handelse) {
  LJUD[h.typ]?.(h);
  const m = MOLN[h.typ];
  if (m) vy.varld?.puff(h.x, h.y + 0.3, h.z, ...m);
  if (h.typ === 'skog:ton') vy.varld?.puff(h.x, h.y + 0.5, h.z, TONFARG[(h.nr ?? 0) % 6], 6, 3);
  if (h.typ === 'skog:ackord') TONFARG.forEach((f) => vy.varld?.puff(h.x, h.y + 0.6, h.z, f, 5, 5));
  if (h.typ === 'skog:lyfter' || h.typ === 'skog:landat') vy.stot(0.5);
}

/** Natten runt omkring: syrsor, en uggla långt borta som kommer närmare, vattenfallet, snarkningarna, vingslagen och till sist havet. */
export function nattljud(vy: Varldsvy, ugglan: Ugglan) {
  const s = iSkogen(vy.v), nasta: Record<string, number> = {}, { fall, uggla: plats } = SKOGEN;
  let fas = 0, andetag = 0;
  return (t: number) => {
    const { hundar } = vy.v, x = (hundar[0].x + hundar[1].x) / 2, z = (hundar[0].z + hundar[1].z) / 2, u = s.uggla;
    const dags = (namn: string, vila: number) => { const nu = t >= (nasta[namn] ??= t + vila * 0.5); if (nu) nasta[namn] = t + vila; return nu; };
    const flyger = u.lage === 'flyger' || (u.lage === 'vaknar' && u.t > 3.6) || (u.lage === 'hemma' && u.t < 5);
    if (z > -330 && dags('syrsa', 3 + Math.random() * 3)) [0, 0.07, 0.14].forEach((om) => tonen(3900, 3860, 0.045, { typ: 'sine', styrka: 0.014, om }));
    if (z < -40 && z > -255 && dags('ho', 15 + Math.random() * 8)) { const n = 0.03 + 0.05 * Math.min(1, -z / 250); ho(262, 0, 0.22, n), ho(262, 0.46, 0.5, n); }
    // Vattenfallet hörs redan innan det syns.
    const df = Math.hypot(x - fall.x, z - fall.z);
    if (df < 17 && dags('fall', 0.4)) brus(1.3, 1100, 0.16 * (1 - df / 17) * (s.fall.syns > 0 ? 1.5 : 1));
    // Hon andas in och blåser ut. Håller hon andan har hon hört något.
    const n = 1 - Math.abs(z - plats.z) / 44, a = Math.floor((t * 1.5 + Math.PI / 2) / Math.PI);
    if (u.lage === 'sover' && n > 0 && a !== andetag && u.oro < 0.35) (a % 2 ? (tonen(215, 158, 1.4, { typ: 'sine', styrka: 0.1 * n }), brus(1.5, 760, 0.2 * n)) : (tonen(60, 72, 1.5, { styrka: 0.16 * n }), brus(1.5, 260, 0.6 * n)));
    andetag = a;
    if (flyger) {
      const slag = Math.floor((ugglan.nu.fas - Math.PI / 2) / (2 * Math.PI));
      if (slag !== fas && ugglan.nu.slag > 0.12) (brus(0.42, 480, 0.75 * ugglan.nu.slag), brus(0.3, 1500, 0.2 * ugglan.nu.slag, 0.05));
      fas = slag;
      if (u.lage === 'flyger' && dags('vind', 0.5)) brus(1.4, 640, 0.14);
    }
    if ((z < -385 || u.lage === 'hemma') && dags('hav', 3.1 + Math.random())) (brus(2.8, 640, 0.34), brus(1.6, 1700, 0.09, 0.9));
  };
}
