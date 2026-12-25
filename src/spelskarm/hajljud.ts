import { NOS, type Hajen } from '../regler/hajen';
import type { Handelse, Varld } from '../regler/varld';
import type { Later } from './handelseljud';
import { bubblor, dovt, klocka, knarr, porl, ren, SKALA, toner } from './havstoner';
import { brus, tonen } from './ljud';

/**
 * Hajens ljud: nosen som luktar, gapet som smäller, magen som kurrar och en jättelik rap. Den låter farlig men aldrig otäck.
 * Tonerna går i C-dur som allt annat i havet. När den har sett hundarna är det ett H, ett D och ett F, som vill vidare till ett C.
 */
const OROLIGT = [246.94, 293.66, 349.23];
/** Något stort slår i något mjukt: tonen svajar tills det står stilla igen. */
const boing = (hz: number, styrka: number, om = 0) => { for (let i = 0; i < 6; i++) tonen(hz * (1 - i * 0.05), hz * (i % 2 ? 0.72 : 1.3), 0.11, { typ: 'sine', styrka: styrka * 0.72 ** i, om: om + i * 0.1 }); };
/** Yr i huvudet: små klockor som går runt. */
const yr = (om: number) => [1318.5, 1568, 1318.5, 1046.5, 1318.5, 1568].forEach((q, i) => ren(q, 0.28, 0.045 * (1 - i * 0.11), om + i * 0.13));

export const HAJLATER: Record<string, (h: Handelse, liten: boolean) => Later> = {
  // ---------- Göm er ----------
  // Tången dras för, som en tung gardin.
  gardin: (h) => ({ in: [dovt('svep', 0.34, 0, { fart: 0.5, dovt: 1100 }), dovt('klafs', 0.2, 0.12, { fart: 0.7 }), ['bubblor', 0.16, 0.2]], annars: () => brus(0.5, 700, 0.3), ton: () => toner([[261.63, 329.63], [293.66, 392], [329.63, 440]][h.nr ?? 0] ?? [261.63], 0.5, 0.09, 0.05, 0.16) }),
  // Den nosar efter pärlorna: tre korta och en lång.
  nosar: () => ({ in: [dovt('snus', 0.5, 0, { nr: 0, fart: 0.62, dovt: 1700 }), dovt('snus', 0.46, 0.55, { nr: 1, fart: 0.58, dovt: 1700 }), dovt('snus', 0.5, 1.1, { nr: 0, fart: 0.5, dovt: 1700 })], annars: () => [0, 0.16, 0.32, 0.8].forEach((om) => brus(0.13, 900, 0.32, om)), ton: () => (tonen(65.4, 73.4, 0.9, { typ: 'triangle', styrka: 0.13 }), tonen(73.4, 65.4, 1.1, { typ: 'triangle', styrka: 0.12, om: 1 })) }),
  // Skallet far genom röret och kommer ut som en tuta.
  lur: () => ({ in: [['plopp', 0.32, 0, { fart: 0.8 }], dovt('svep', 0.2, 0.02, { fart: 1.5 }), ...porl(4, 0.3, 0.34, 0.6)], annars: () => bubblor(5, 420, 0.34, 0.1), ton: () => { for (const [hz, s] of [[130.81, 0.2], [196, 0.13], [261.63, 0.09]]) tonen(hz * 0.92, hz, 0.12, { typ: 'sawtooth', styrka: s * 0.6, om: 0.33, ren: true }), tonen(hz, hz, 0.95, { typ: 'triangle', styrka: s, om: 0.42, ren: true }), tonen(hz * 1.004, hz * 0.99, 0.85, { typ: 'sawtooth', styrka: s * 0.22, om: 0.44, ren: true }); } }),
  // Den hör tutan, men tror inte på den: ett hm som går uppåt och sedan nedåt.
  hmm: () => ({ in: [dovt('snark', 0.46, 0, { nr: 1, fart: 0.75, langd: 0.45, dovt: 900 }), ['bubblor', 0.2, 0.3]], annars: () => brus(0.3, 260, 0.4), ton: () => (tonen(98, 146.8, 0.26, { typ: 'triangle', styrka: 0.24 }), tonen(146.8, 87.3, 0.4, { typ: 'triangle', styrka: 0.22, om: 0.3 })) }),
  // Den fick syn på dem.
  sag: () => ({ in: [dovt('svep', 0.3, 0, { fart: 0.7 })], annars: () => brus(0.2, 900, 0.3), ton: () => (toner(OROLIGT, 0.7, 0.1, 0, 0, 'sawtooth'), toner(OROLIGT.map((q) => q / 2), 0.8, 0.12, 0, 0), tonen(61.7, 55, 0.8, { typ: 'triangle', styrka: 0.2 })) }),
  // Tänderna slår ihop i tomma vattnet.
  hugger: () => ({ in: [dovt('lucka', 0.75, 0, { fart: 0.72, dovt: 1900 }), ['klick', 0.5, 0.01, { fart: 0.5, dovt: 3000 }], dovt('svep', 0.6, 0, { fart: 0.42, dovt: 1000 }), ...porl(5, 0.4, 0.1, 0.8)], annars: () => (brus(0.12, 2200, 0.6), brus(0.7, 500, 0.5, 0.05)), ton: () => tonen(120, 52, 0.35, { typ: 'triangle', styrka: 0.26 }) }),

  // ---------- Jakten ----------
  jakt: () => ({ in: [dovt('snark', 0.6, 0, { nr: 0, fart: 0.55, langd: 1, dovt: 900 }), dovt('jordras', 0.4, 0, { fart: 0.8, langd: 0.9, dovt: 700 })], annars: () => brus(0.9, 260, 0.7), ton: () => (tonen(98, 49, 0.9, { typ: 'sawtooth', styrka: 0.12 }), toner([196, 246.94, 293.66, 349.23], 0.22, 0.15, 0.25, 0.13, 'triangle'), ren(392, 0.6, 0.17, 0.78, 'triangle')) }),
  // Den rusar rakt fram, och hugger i tomma vattnet.
  rusar: () => ({ in: [dovt('svep', 0.7, 0, { fart: 0.55, dovt: 1500 }), dovt('snark', 0.4, 0, { nr: 1, fart: 0.8, langd: 0.6, dovt: 1100 }), ...porl(5, 0.34, 0.05, 0.6)], annars: () => brus(0.5, 700, 0.5), ton: () => (tonen(98, 392, 0.45, { typ: 'sawtooth', styrka: 0.1 }), tonen(49, 98, 0.45, { typ: 'triangle', styrka: 0.2 })) }),
  utfall: () => ({ in: [dovt('lucka', 0.8, 0, { fart: 0.8, dovt: 2200 }), ['klick', 0.5, 0.01, { fart: 0.5, dovt: 3000 }], dovt('svep', 0.5, 0.02, { fart: 0.5, dovt: 1100 }), ...porl(6, 0.4, 0.08, 0.7)], annars: () => (brus(0.1, 2300, 0.6), brus(0.5, 500, 0.4, 0.04)), ton: () => (tonen(130.8, 65.4, 0.3, { typ: 'triangle', styrka: 0.24 }), toner([523.25, 659.26, 783.99], 0.24, 0.13, 0.12, 0.07, 'triangle')) }),
  // Simtag i takt: en ton högre för varje gång de gör det tillsammans.
  takt: (h) => { const hz = SKALA[Math.min(7, h.nr ?? 1)]; return { in: [['bubblor', 0.12, 0.02, { fart: 1.3 }]], ton: () => (ren(hz, 0.34, 0.2), ren(hz * 2, 0.22, 0.1, 0.01), ren(hz * 4, 0.08, 0.05)) }; },
  knakar: () => ({ in: [dovt('tra-knak', 0.62, 0, { fart: 0.8, dovt: 2000 })], annars: () => knarr(96, 0, 0.12) }),
  gren: () => ({ in: [dovt('tra-brak', 0.7, 0, { fart: 0.95, langd: 0.7, dovt: 2400 }), dovt('svep', 0.5, 0.05, { fart: 0.8 }), ['bubblor', 0.26, 0.1]], annars: () => (brus(0.08, 2600, 0.6), brus(0.4, 900, 0.4, 0.05)), ton: () => toner([392, 523.25, 659.26], 0.24, 0.13, 0.04, 0.06, 'triangle') }),
  // Grenen svänger tillbaka och träffar nosen.
  smack: () => ({ in: [dovt('tra-duns', 0.75, 0, { fart: 0.9, dovt: 2200 }), ['studs', 0.3, 0.02, { fart: 0.8, dovt: 1600 }]], annars: () => brus(0.1, 1500, 0.7), ton: () => (boing(196, 0.2, 0.02), yr(0.16)) }),
  // Blåsfisken blir så förvånad att den täpper till hela gången.
  blaser: () => ({ in: [['rep-knak', 0.42, 0, { nr: 0, fart: 0.95, langd: 0.42, dovt: 3000 }], ['plopp', 0.75, 0.24, { fart: 0.55 }], ...porl(3, 0.3, 0.2, 0.4)], annars: () => brus(0.26, 1500, 0.3), ton: () => (tonen(174.61, 698.46, 0.27, { typ: 'triangle', styrka: 0.24 }), ren(783.99, 0.3, 0.12, 0.27, 'triangle')) }),
  bonk: () => ({ in: [['studs', 0.75, 0, { fart: 0.55, dovt: 1800 }], dovt('sten-duns', 0.4, 0.01, { fart: 0.6 }), ['rep-knak', 0.26, 0.06, { nr: 0, fart: 0.7, langd: 0.4, dovt: 2200 }]], annars: () => brus(0.14, 700, 0.7), ton: () => (boing(261.63, 0.28), yr(0.3)) }),

  // ---------- Den tar någon ----------
  sluk: () => ({ in: [dovt('svep', 0.7, 0, { fart: 0.5 }), dovt('plums-stor', 0.6, 0.1, { fart: 0.8 })], annars: () => brus(0.4, 700, 0.6), ton: () => tonen(880, 98, 0.36, { typ: 'sine', styrka: 0.3 }) }),
  gulp: () => ({ in: [['klunk', 0.8, 0, { fart: 0.5, dovt: 1800 }], ['plopp', 0.6, 0.12, { fart: 0.45 }]], ton: () => (tonen(196, 65.4, 0.22, { typ: 'sine', styrka: 0.4 }), tonen(65.4, 130.8, 0.12, { typ: 'sine', styrka: 0.26, om: 0.2 })) }),
  // Det bökar runt i magen.
  kurrar: () => ({ in: [dovt('snark', 0.5, 0, { nr: 1, fart: 0.62, langd: 0.7, dovt: 700 }), ...porl(3, 0.34, 0.05, 0.5, 0.6)], annars: () => brus(0.6, 200, 0.7), ton: () => { for (let i = 0; i < 7; i++) tonen(73.4 + (i % 3) * 9, 58 + (i % 2) * 14, 0.09, { typ: 'triangle', styrka: 0.2, om: i * 0.085 }); } }),
  // Den största rapen i hela havet.
  rapar: () => ({ in: [['rap', 1, 0, { fart: 0.46, dovt: 2200 }], ...porl(10, 0.5, 0.05, 1.1), dovt('fors', 0.3, 0.05, { fart: 0.7, langd: 0.9 })], annars: () => { for (let i = 0; i < 12; i++) tonen(88 + (i % 3) * 8, 62, 0.09, { typ: 'sawtooth', styrka: 0.2, om: i * 0.06 }); bubblor(16, 260, 0.1, 0.13); }, ton: () => (tonen(98, 65.4, 0.8, { typ: 'triangle', styrka: 0.22 }), toner([392, 523.25, 659.26], 0.3, 0.12, 0.75, 0.09, 'triangle')) }),

  // ---------- Springan ----------
  klams: () => ({ in: [['rep-knak', 0.46, 0, { nr: 0, fart: 0.75, langd: 0.45, dovt: 2600 }], ['klafs', 0.42, 0.03, { fart: 0.8 }]], annars: () => brus(0.2, 900, 0.5), ton: () => (tonen(392, 220, 0.18, { typ: 'triangle', styrka: 0.2 }), tonen(220, 330, 0.16, { typ: 'triangle', styrka: 0.13, om: 0.16 })) }),
  // Den ena sparkar ensam, och ingenting händer.
  sprattel: (_, liten) => ({ in: [dovt('svep', 0.18, 0, { fart: liten ? 1.3 : 0.95 }), ['bubblor', 0.16, 0.04]], annars: () => brus(0.12, 900, 0.2), ton: () => tonen(liten ? 330 : 220, liten ? 294 : 196, 0.09, { typ: 'triangle', styrka: 0.09 }) }),
  // Båda på samma gång: de rör sig, och tonen går uppåt.
  spark: (h) => { const n = Math.max(0, (h.nr ?? 1) - 1), hz = [523.25, 659.26, 783.99][Math.min(2, n)]; return { in: [['studs', 0.5, 0, { fart: 0.9 + n * 0.12, dovt: 2000 }], ['rep-knak', 0.24, 0.02, { nr: 0, fart: 1.1 + n * 0.12, langd: 0.3, dovt: 2600 }], ['bubblor', 0.28, 0.05]], annars: () => brus(0.12, 1300, 0.4), ton: () => (ren(hz, 0.5, 0.2, 0, 'triangle'), ren(hz * 1.5, 0.4, 0.1, 0.05), ren(hz / 2, 0.4, 0.16)) }; },
  // Ut som en kork.
  plopp: () => ({ in: [['plopp', 1, 0, { fart: 0.42 }], dovt('plums-stor', 0.4, 0.02, { fart: 1.1 }), ...porl(6, 0.36, 0.06, 0.7)], annars: () => bubblor(12, 320, 0.06, 0.12), ton: () => tonen(110, 880, 0.17, { typ: 'sine', styrka: 0.42 }) }),
  // Hajen slår i klippan, och sitter där den sitter.
  hugg: () => ({ in: [dovt('sten-duns', 0.95, 0, { fart: 0.5, dovt: 1300 }), dovt('jordras', 0.6, 0.03, { fart: 0.72, langd: 1.3, dovt: 900 }), dovt('lucka', 0.6, 0.02, { fart: 0.6 })], annars: () => (brus(0.12, 1800, 0.8), brus(1, 240, 0.9)), ton: () => (tonen(87.3, 43.6, 0.5, { typ: 'triangle', styrka: 0.36 }), yr(0.35)) }),
  klapp: (h) => { const s = [0.5, 0.42, 0.32, 0.22][h.nr ?? 0] ?? 0.2; return { in: [dovt('lucka', s, 0, { fart: 0.95, dovt: 2400 }), ['klick', s, 0, { fart: 0.55, dovt: 3200 }]], annars: () => brus(0.05, 2400, s), ton: () => tonen(196, 130.8, 0.08, { typ: 'triangle', styrka: s * 0.3 }) }; },
  stjarna: () => ({ in: [['klafs', 0.24, 0, { fart: 1.5 }], ['glitter', 0.14, 0.03, { langd: 0.7 }]], annars: () => bubblor(2, 700, 0, 0.08), ton: () => (tonen(700, 1046.5, 0.07, { typ: 'sine', styrka: 0.16 }), ren(1318.5, 0.5, 0.1, 0.08)) }),
  // Ett nys som fyller hela havet med bubblor.
  nyser: () => ({ in: [dovt('snoras', 0.85, 0, { nr: 0, fart: 0.62, dovt: 2600 }), ['anga', 0.5, 0.02, { fart: 0.8, langd: 0.6, dovt: 2600 }], ...porl(11, 0.5, 0.02, 1)], annars: () => (brus(0.35, 2600, 0.7), bubblor(18, 420, 0.05, 0.13, 0.05)), ton: () => (tonen(523.25, 130.8, 0.24, { typ: 'triangle', styrka: 0.26 }), klocka(1046.5, 0.5, 0.05, 0.8)) }),
};

/** Musiken blir lite svagare nere i ravinen, så att man hör var hajen är, men den tystnar aldrig. */
export function hajmusik(v: Varld, haj: Hajen) {
  const z = (v.hundar[0].z + v.hundar[1].z) / 2;
  if (z > haj.p.mynning + 4 || z < haj.p.springa.z - 9) return 1;
  return haj.fas === 'jagar' ? 1 : 0.75;
}
/** Hjärtat: ett C och ett G, tätare ju närmare hajen är. Är den långt borta slår det inte alls. */
export class Hjartslag {
  private om = 0;
  private steg = -1;
  rita(v: Varld, haj: Hajen, dt: number) {
    // Står spelet stilla är det tyst.
    if (v.stegNr === this.steg) return;
    this.steg = v.stegNr;
    this.om -= dt;
    const [x, , z] = haj.nos, nara = Math.min(...v.hundar.map((h) => Math.hypot(h.x - x, h.z - z))), nere = v.hundar.some((h) => h.z < haj.p.mynning);
    if (this.om > 0 || !nere || haj.fas === 'slukar' || haj.fas === 'fast' || haj.iTratten || nara > 11 + NOS) return;
    const oro = Math.max(haj.syn, haj.fas === 'smyger' ? 0 : 0.7), f = Math.max(0, Math.min(1, 1 - (nara - 1.5) / 10));
    this.om = 1.15 - 0.78 * Math.max(f * 0.85, oro * f + oro * 0.2);
    const styrka = 0.12 + 0.13 * f;
    tonen(150, 65.41, 0.13, { typ: 'triangle', styrka, ren: true });
    tonen(112, 49, 0.12, { typ: 'triangle', styrka: styrka * 0.66, om: Math.min(0.16, this.om * 0.36), ren: true });
  }
}
