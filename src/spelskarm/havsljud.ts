import type { Havet } from '../regler/havet';
import type { Handelse } from '../regler/varld';
import { brus, ljud, tonen } from './ljud';

/**
 * Ljuden som bara finns i havet: bubblor, klockor och dova dunsar.
 * Spelets musik går i C-dur, så allt som klingar här gör det också. De tre pärlorna är var sin ton i samma ackord.
 */
const PARLOR = [523.25, 659.26, 783.99], SKALA = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.26];
const slump = (a: number, b: number) => a + Math.random() * (b - a);
/** En ton som stämmer exakt. */
export const ren = (hz: number, langd: number, styrka: number, om = 0, typ: OscillatorType = 'sine') => tonen(hz, hz, langd, { typ, styrka, om, ren: true });
/** En bubbla far uppåt i ton och spricker. */
const bubbla = (hz: number, om = 0, styrka = 0.13) => tonen(hz, hz * 2.1, 0.05 + 22 / hz, { typ: 'sine', styrka, om });
export function bubblor(n: number, hz = 420, om = 0, styrka = 0.1, takt = 0.055) {
  for (let i = 0; i < n; i++) bubbla(hz * slump(0.7, 1.7), om + i * takt + slump(0, takt), styrka * (1 - (i / n) * 0.55));
}
/** En klocka under vatten: grundtonen och två övertoner som dör ut fort. */
const klocka = (hz: number, om = 0, styrka = 0.2, langd = 1.3) => [1, 2.76, 5.4].forEach((k, i) => ren(hz * k, langd / (1 + i * 1.3), styrka / (1 + i * 2.4), om));
/** Gammalt trä som knarrar. */
export const knarr = (hz: number, om = 0, styrka = 0.07) => {
  for (let i = 0; i < 9; i++) tonen(hz * slump(0.92, 1.1) * (1 + i * 0.045), hz * 0.8, 0.05, { typ: 'sawtooth', styrka: styrka * slump(0.5, 1), om: om + i * slump(0.05, 0.075) });
};
/** Ekolodet: ett pling, och ekot som kommer tillbaka. */
const ekolod = () => (ren(1046.5, 0.5, 0.1), ren(2093, 0.22, 0.03), ren(1046.5, 0.6, 0.045, 0.34), ren(1046.5, 0.6, 0.018, 0.68));
/** Snäckor och musslor rapar: ett mörkt bubblande som tar slut med en liten bubbla. */
const rap = (hz: number, om = 0) => {
  for (let i = 0; i < 6; i++) tonen(hz * slump(0.9, 1.15), hz * 0.62, 0.08, { typ: 'sawtooth', styrka: 0.2, om: om + i * 0.055 });
  bubbla(hz * 3, om + 0.4, 0.16);
};

const LJUD: Record<string, (h: Handelse, liten: boolean) => void> = {
  simtag: (_, liten) => (brus(0.17, liten ? 900 : 560, 0.13), bubbla(liten ? 640 : 400, 0.05, 0.05)),
  // Slangen lägger sig runt något, och släpper det igen.
  hakar: () => (tonen(170, 250, 0.13, { typ: 'triangle', styrka: 0.13 }), tonen(250, 210, 0.16, { typ: 'triangle', styrka: 0.08, om: 0.1 })),
  slapper: () => tonen(230, 150, 0.14, { typ: 'triangle', styrka: 0.1 }),
  klocka: (h) => (klocka([523.25, 587.33, 659.26][h.nr ?? 0], 0, 0.22), klocka([783.99, 880, 1046.5][h.nr ?? 0], 0.13, 0.1), bubblor(6, 520, 0.1, 0.07)),
  // Korken: ett rejält plopp, och sedan forsar bubblorna upp ur hålet.
  propp: () => (tonen(95, 760, 0.16, { typ: 'sine', styrka: 0.6 }), brus(0.1, 1400, 0.6, 0.05), brus(1.5, 760, 0.5, 0.1), bubblor(20, 300, 0.12, 0.13, 0.06), [523.25, 659.26, 783.99].forEach((q, i) => ren(q, 0.3, 0.12, 0.32 + i * 0.09, 'triangle'))),
  // Ankaret ger med sig: järn mot sten och en kedja som rasslar. Paddan under det gäspar så att det hörs.
  ankare: () => {
    klocka(174.6, 0, 0.26, 1.1);
    for (let i = 0; i < 9; i++) klocka(slump(700, 1100), 0.1 + i * 0.075, 0.035, 0.18);
    brus(0.7, 420, 0.7, 0.05);
    setTimeout(() => (tonen(150, 230, 0.4, { typ: 'sawtooth', styrka: 0.06 }), tonen(230, 92, 0.85, { typ: 'sawtooth', styrka: 0.07, om: 0.38 }), bubblor(5, 240, 0.9, 0.1)), 900);
  },
  svar: (h) => (ren(PARLOR[h.nr ?? 0], 0.9, 0.17), ren(PARLOR[h.nr ?? 0] * 2, 0.6, 0.06, 0.07), bubblor(3, 700, 0.1, 0.05)),
  knarr: (h) => (knarr(118 + (h.nr ?? 0) * 9, 0, 0.11), bubblor(4, 340, 0.25, 0.09)),
  // Pärlan: hennes egen ton, och sedan alla som redan är tagna i samma ackord.
  parla: (h) => (tonen(300, 980, 0.13, { typ: 'sine', styrka: 0.25 }), PARLOR.slice(0, (h.nr ?? 0) + 1).forEach((q, i) => (ren(q, 1.5, 0.15, 0.12 + i * 0.1), ren(q * 2, 0.9, 0.05, 0.16 + i * 0.1)))),
  spott: () => (brus(0.16, 1300, 0.5), tonen(210, 760, 0.2, { typ: 'sine', styrka: 0.32 }), bubblor(9, 460, 0.03, 0.12, 0.035)),
  // Porten av korall går upp ett steg i taget, och ackordet blir ett steg större.
  port: (h) => (brus(0.9, 260, 0.9), tonen(58, 46, 0.8, { typ: 'triangle', styrka: 0.3 }), PARLOR.slice(0, h.nr || 1).forEach((q, i) => ren(q / 2, 1.6, 0.13, 0.1 + i * 0.07)), (h.nr ?? 0) >= 3 && [523.25, 659.26, 783.99, 1046.5].forEach((q, i) => ren(q, 0.7, 0.13, 0.5 + i * 0.13, 'triangle'))),
  rap: (h) => rap(118 - (h.nr ?? 0) * 11),
  // Varje manet har sin ton i skalan, så att den som studsar över dem spelar en melodi.
  studs: (h, liten) => {
    const hz = SKALA[(h.nr ?? 0) % SKALA.length] * (liten ? 2 : 1);
    ren(hz, 0.7, 0.26), ren(hz * 4, 0.12, 0.06), tonen(hz * 0.5, hz, 0.2, { typ: 'sine', styrka: 0.22 }), bubblor(3, 600, 0.06, 0.05);
  },
  tyst: () => (tonen(260, 92, 0.8, { typ: 'sine', styrka: 0.2 }), brus(0.9, 520, 0.4), bubblor(6, 260, 0.3, 0.1)),
  // Spärren i gångspelet klickar, lite högre för varje kugge.
  spak: (h) => (brus(0.03, 2600, 0.4), tonen(300 + (h.nr ?? 0) * 11, 240, 0.05, { typ: 'square', styrka: 0.06 }), (h.nr ?? 0) % 4 === 0 && knarr(84, 0, 0.035)),
  spel: () => (klocka(196, 0, 0.26, 1.2), brus(0.8, 320, 0.8), [392, 523.25, 659.26, 783.99].forEach((q, i) => ren(q, 0.5, 0.15, 0.2 + i * 0.11, 'triangle'))),
  // Ballongfisken blir större för varje skall, och till sist far all luft ut på en gång.
  ballong: (h) => (tonen(230 + h.y * 12, 420 + h.y * 34, 0.32, { typ: 'triangle', styrka: 0.2 }), brus(0.24, 1800, 0.12), tonen(700 + h.y * 30, 900 + h.y * 30, 0.07, { typ: 'square', styrka: 0.03, om: 0.3 })),
  pys: () => {
    for (let i = 0; i < 26; i++) tonen(560 - i * 15 + (i % 2) * 90, 480 - i * 14, 0.1, { typ: 'sawtooth', styrka: 0.17 * (1 - i / 34), om: i * 0.085 });
    bubblor(18, 420, 0, 0.09, 0.12);
    bubbla(260, 2.4, 0.2);
  },
  pust: (_, liten) => (brus(0.2, 900, 0.22), bubblor(6, liten ? 420 : 280, 0.04, 0.13, 0.04)),
  // Roddbåten sliter sig ur nätet: trä som knakar, rep som går av, och en lång väg upp.
  bat: () => (knarr(76, 0, 0.13), [0.12, 0.3, 0.42].forEach((om) => (brus(0.05, 2400, 0.55, om), tonen(520, 170, 0.09, { typ: 'triangle', styrka: 0.2, om }))), ljud.duns(0.5), bubblor(16, 260, 0.2, 0.12, 0.07), tonen(82, 240, 1.7, { typ: 'sine', styrka: 0.24, om: 0.35 })),
  fri: () => (brus(1.2, 620, 0.4), [392, 523.25, 659.26].forEach((q, i) => ren(q, 0.5, 0.14, i * 0.1, 'triangle'))),
  ombord: (_, liten) => (tonen(liten ? 300 : 190, liten ? 760 : 520, 0.24, { typ: 'sine', styrka: 0.24 }), bubblor(4, 420, 0.05, 0.07)),
  // Glaskupolen slår igen.
  inne: (_, liten) => (ljud.duns(0.35), klocka(liten ? 1046.5 : 783.99, 0.05, 0.13, 0.8), brus(0.3, 2600, 0.16, 0.08)),
  lossa: () => (brus(0.5, 2800, 0.4), klocka(329.63, 0.04, 0.16, 0.5), ljud.host(0.7), setTimeout(() => ljud.host(0.95), 320), setTimeout(ljud.pigg, 760)),
  lucka: () => (ekolod(), klocka(146.8, 0.16, 0.2, 0.9), knarr(92, 0.2, 0.08), setTimeout(() => ljud.duns(0.45), 620)),
  // Vraket börjar glida mot kanten.
  glider: () => (ljud.mullra(3.2, 1.2), knarr(58, 0.2, 0.13), knarr(70, 1.1, 0.11), knarr(52, 2, 0.13)),
  tat: () => (tonen(480, 170, 0.13, { typ: 'sine', styrka: 0.34 }), brus(0.12, 760, 0.45), [659.26, 783.99].forEach((q, i) => ren(q, 0.25, 0.12, 0.12 + i * 0.09, 'triangle'))),
  lacka: () => (brus(0.9, 3600, 0.26), brus(0.05, 2200, 0.5), bubblor(5, 640, 0.1, 0.07)),
  dunk: () => (ljud.duns(0.55), klocka(130.8, 0, 0.18, 0.7)),
  stim: () => {
    for (let i = 0; i < 16; i++) brus(0.035, slump(1400, 3200), 0.2, i * 0.03 + slump(0, 0.02));
    [783.99, 880, 1046.5, 1174.7, 1318.5].forEach((q, i) => ren(q, 0.22, 0.07, 0.05 + i * 0.05));
  },
  // Muränan drar in huvudet och muttrar.
  murana: () => (tonen(330, 105, 0.3, { typ: 'sawtooth', styrka: 0.1 }), brus(0.34, 520, 0.5, 0.05), [0.5, 0.64, 0.76].forEach((om) => tonen(112, 88, 0.1, { typ: 'sawtooth', styrka: 0.08, om }))),
  kista: () => {
    brus(0.8, 300, 0.8), knarr(70, 0, 0.08);
    for (let i = 0; i < 12; i++) ren(slump(1800, 3400), 0.16, 0.045, 0.15 + i * 0.05 + slump(0, 0.04));
  },
  // Bläckfisken blir lika förvånad som alla andra, och sedan försvinner den i ett moln.
  blackfisk: () => (tonen(170, 430, 0.22, { typ: 'triangle', styrka: 0.28 }), tonen(430, 150, 0.42, { typ: 'triangle', styrka: 0.24, om: 0.2 }), brus(0.9, 480, 0.8, 0.4), bubblor(12, 240, 0.42, 0.13)),
  rullar: () => (tonen(44, 36, 1.3, { typ: 'triangle', styrka: 0.26 }), knarr(slump(56, 78), 0.1, 0.09), knarr(slump(64, 90), 0.8, 0.06)),
  // Ut i det öppna vattnet: allt blir ljusare på en gång.
  ute: () => [130.81, 196, 261.63, 329.63, 392, 523.25].forEach((q, i) => ren(q, 2.8 - i * 0.2, 0.13, i * 0.16)),
  // Tonerna stiger för varje lykta som är tänd.
  lykta: (h) => [[392, 523.25], [440, 523.25], [523.25, 659.26], [587.33, 783.99], [659.26, 880], [783.99, 1046.5], [880, 1046.5], [1046.5, 1318.51]][Math.min(8, h.nr || 1) - 1].forEach((q, i) => (ren(q, 1.6, 0.17, i * 0.16), ren(q * 2, 0.9, 0.05, i * 0.16 + 0.04))),
  // Ubåten bryter ytan.
  yta: () => (brus(1.3, 1900, 0.95), brus(0.6, 520, 1), tonen(150, 46, 0.6, { typ: 'sine', styrka: 0.8 }), [0.5, 0.75, 1.1, 1.5].forEach((om) => brus(0.35, 2600, 0.2, om)), [523.25, 659.26, 783.99, 1046.5, 1318.5].forEach((q, i) => ren(q, 1.2, 0.13, 0.25 + i * 0.11, 'triangle'))),
  strand: () => (tonen(240, 700, 0.3, { typ: 'sine', styrka: 0.26 }), brus(0.35, 1500, 0.35)),
  blas: () => (tonen(240, 1050, 0.24, { typ: 'triangle', styrka: 0.26 }), brus(0.2, 1600, 0.2), tonen(1050, 980, 0.08, { typ: 'square', styrka: 0.04, om: 0.23 })),
  krabba: () => [0, 0.09, 0.3, 0.39, 0.6, 0.69].forEach((om, i) => (brus(0.03, 3400, 0.5, om), tonen(i % 2 ? 1500 : 1250, 700, 0.035, { typ: 'square', styrka: 0.07, om }))),
  peruk: () => (tonen(620, 150, 0.26, { typ: 'sine', styrka: 0.26 }), brus(0.24, 900, 0.4), bubbla(300, 0.3)),
};

/** Allt som har ett eget ljud, utan `hav:`. */
export const HAVSLJUD = Object.keys(LJUD);
/** Havets egna ljud, och det som är annorlunda med de vanliga under vattnet. */
export function havsljud(h: Handelse, liten: boolean, under: boolean) {
  if (h.typ === 'skall' && liten && under) ekolod();
  if (h.typ.startsWith('hav:')) LJUD[h.typ.slice(4)]?.(h, liten);
}

/** Ljuden som pågår: ubåtens propeller, vraket som knarrar, valens sång, bubblor ur hjälmarna, och måsar och vågor när man har kommit upp. */
export class Havsbrus {
  private nasta = { bubblor: 1.5, putt: 0, knarr: 2.4, strom: 0, vag: 0, mas: 1.6, spand: 0 };
  private sjong = false;
  private plats = [0, 0, 0];
  private steg = -1;
  rita(hav: Havet, ovan: boolean, dt: number) {
    const { ubat: u, simning, revet, v } = hav, { nasta: n } = this;
    // Står spelet stilla är det tyst.
    if (v.stegNr === this.steg) return;
    this.steg = v.stegNr;
    for (const k of Object.keys(n) as (keyof typeof n)[]) n[k] -= dt;
    const p = u ? [u.pos.x, u.pos.y, u.pos.z] : this.plats, fart = Math.min(1, Math.hypot(...p.map((q, i) => q - this.plats[i])) / Math.max(0.005, dt) / 2.6);
    this.plats = p;
    const igen = (k: keyof typeof n, a: number, b: number) => n[k] <= 0 && ((n[k] = slump(a, b)), true);
    if (ovan) {
      if (igen('vag', 3.2, 4.4)) brus(2.2, 620, 0.16), brus(1.4, 1700, 0.07, 0.8);
      if (igen('mas', 3, 7)) for (let i = 0; i < 3; i++) tonen(slump(980, 1250), 720, 0.22, { typ: 'triangle', styrka: 0.035, om: i * 0.27 });
      return;
    }
    const ombord = v.hundar.every((h) => h.ombord);
    if (igen('bubblor', 1.6, 4) && !ombord) bubblor(3, slump(300, 520), 0, 0.03, 0.09);
    // Slangen är sträckt och drar i något: ett gummigt gnissel.
    if (simning.krok && simning.spand > 0.8 && igen('spand', 0.5, 0.9)) tonen(slump(300, 360), slump(420, 480), 0.16, { typ: 'triangle', styrka: 0.045 });
    const s = revet.plan.strom, z = (v.hundar[0].z + v.hundar[1].z) / 2;
    if (s && revet.strom && z < s.z0 + 9 && z > s.z1 - 7 && igen('strom', 0.5, 0.6)) brus(0.9, 460, 0.24 * (1 - revet.strom.dampad * 0.85));
    if (!u || u.framme) return;
    if (u.fas === 'vraket' || u.fas === 'upp' || u.fas === 'ytan') {
      if (igen('putt', 0.3 - fart * 0.17, 0.32 - fart * 0.17)) tonen(74 + fart * 46, 52, 0.09, { typ: 'sine', styrka: 0.1 + fart * 0.07 }), Math.random() < 0.35 && bubbla(slump(260, 420), 0.02, 0.03);
    }
    if (u.fas !== 'upp' && z < -236 && igen('knarr', 3.4, 6.5)) knarr(slump(54, 88), 0, ombord ? 0.05 : 0.025);
    // Valen sjunger en gång, långt bortifrån, när den glider förbi.
    if (u.fas === 'upp' && u.tid > 2.4 && !this.sjong) {
      this.sjong = true;
      [[196, 262, 1.5, 0], [262, 175, 1.8, 1.4], [175, 330, 2.1, 3.6], [330, 196, 2.4, 5.6]].forEach(([a, b, l, om]) => (tonen(a, b, l, { typ: 'sine', styrka: 0.16, om, ren: true }), tonen(a * 2, b * 2, l * 0.9, { typ: 'sine', styrka: 0.035, om: om + 0.05, ren: true }), tonen(a, b, l, { typ: 'sine', styrka: 0.05, om: om + 0.5, ren: true })));
    }
  }
}
