import { INST } from '../installningar';
import type { Handelse } from '../regler/varld';
import type { Fjallet } from '../regler/fjallet';
import { ELDEN, HOJD } from '../varldar/norrskensfjallet';
import { storm } from './blastvy';
import { TUNNEL } from './fjallmark';
import { type Later, type Rad, spelaLater } from './handelseljud';
import { runt, spela } from './inspelat';
import { brus, klang, ljud, tonen } from './ljud';
import type { Varldsvy } from './varldsvy';

/** Ljuden på Norrskensfjället. Allt som klingar går i femtonsskalan F, G, A, C, D, och det gör musiken också. */
const skala = (n: number, bas = 698.46) => bas * 2 ** (Math.floor(n / 5) + [0, 2, 4, 7, 9][((n % 5) + 5) % 5] / 12);
/** En istapp eller en isbit som klingar. */
export const isklang = (n: number, styrka = 0.09, om = 0, langd = 0.9) => klang(skala(n, 1396.9), langd, { styrka, om, over: 2.76 });
/** Norrsken: en mjuk klang som tonar in. */
export const skenklang = (n: number, styrka = 0.06, om = 0, langd = 1.8, in_ = 0.2) => klang(skala(n), langd, { styrka, om, in: in_ });
const sinus = (fran: number, till: number, langd: number, styrka = 0.2, om = 0) => tonen(fran, till, langd, { typ: 'sine', styrka, om });
/** Det gick bra: tre isklangar uppåt. */
export const klart = (om = 0, n = 0, styrka = 0.1) => [0, 2, 4].forEach((k, i) => (isklang(n + k - 2, styrka, om + i * 0.09), klang(skala(n + k - 5), 0.5, { styrka: styrka * 0.8, om: om + i * 0.09 })));
/** Snö som ger efter: dovt och mjukt, utan smäll. */
export const pomf = (styrka = 1, om = 0) => (sinus(135, 58, 0.2, 0.3 * styrka, om), brus(0.16, 620, 0.4 * styrka, om));
const slumpa = (a: number, b: number) => a + Math.random() * (b - a);

/** Inspelningarna ger ytan: knarret, kraset och raset. Klangerna ovanpå hörs alltid. */
export const LJUD: Partial<Record<string, (h: Pick<Handelse, 'nr' | 'hund'>, liten: boolean) => Later>> = {
  // Snögubbens huvud: ett dovt "pomf" i vallen varje gång det vänder, en rejäl duns när det träffar, och ett ackord när det sitter på halsen igen.
  kulvander: (h) => ({ in: [['tass-sno', 0.42, 0, { fart: 0.5 }], ['snoras', 0.16, 0.02, { fart: 1.2, langd: 0.5 }]], annars: () => brus(0.2, 560, 0.3), ton: () => sinus(h.nr ? 131 : 110, h.nr ? 92 : 78, 0.26, 0.2) }),
  // Huvudet rullar på repet eller på en hund, och båda fastnar på det.
  fastnar: () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.75, dovt: 800 }], ['snoras', 0.5, 0.03, { fart: 1.15, langd: 0.8 }], ['rep-knak', 0.46, 0.1, { fart: 0.9 }]], annars: () => brus(0.3, 700, 0.6), ton: () => (pomf(1.4), sinus(262, 784, 0.5, 0.18, 0.06), sinus(392, 1175, 0.5, 0.14, 0.2)) }),
  // Repet som de bär med sig: upp ur snön, och fast mellan kroken och stolpen.
  tarrepet: (_, liten) => ({ in: [['rep-knak', 0.26, 0, { fart: 1.2 }], ['tass-sno', 0.3, 0.02]], annars: () => brus(0.1, 1300, 0.2), ton: () => sinus(liten ? 440 : 349, liten ? 587 : 440, 0.16, 0.12) }),
  repetklart: () => ({ in: [['rep-knak', 0.5, 0.1, { fart: 0.85 }], ['svep', 0.22, 0.1, { fart: 0.7 }]], annars: () => brus(0.2, 1300, 0.2), ton: () => klart(0.12) }),
  rycks: () => ({ in: [['rep-knak', 0.5, 0, { fart: 1.05 }], ['svep', 0.3, 0.05]], annars: () => brus(0.2, 1500, 0.3), ton: () => (sinus(196, 330, 0.12, 0.16), sinus(440, 175, 0.4, 0.14, 0.14)) }),
  badaover: () => ({ in: [['svep', 0.24, 0.1, { fart: 0.6 }]], annars: () => brus(0.3, 1300, 0.2), ton: () => (klart(), sinus(196, 698, 0.9, 0.14, 0.15)) }),
  hemma: () => ({ in: [['sten-duns', 0.55, 0, { fart: 0.7, dovt: 700 }], ['snoras', 0.4, 0.04, { fart: 1.1, langd: 0.8 }], ['tra-duns', 0.24, 0.02, { fart: 0.8 }]], annars: () => brus(0.25, 600, 0.6), ton: () => (pomf(1.6), [0, 2, 3, 5].forEach((k, i) => klang(skala(k - 5), 0.8, { styrka: 0.14, om: 0.24 + i * 0.1 }))) }),
  // Repet.
  spant: (_, liten) => ({ in: [['rep-knak', 0.4]], annars: () => tonen(150, 185, 0.2, { typ: 'sawtooth', styrka: 0.05 }), ton: () => tonen(liten ? 262 : 196, liten ? 254 : 190, 0.22, { styrka: 0.13 }) }),
  sving: () => ({ in: [['svep', 0.3, 0.05, { fart: 0.8 }], ['rep-knak', 0.3]], annars: () => brus(0.24, 1300, 0.2), ton: () => sinus(262, 440, 0.24, 0.16) }),
  vander: () => ({ in: [['rep-knak', 0.24, 0, { fart: 1.15 }], ['svep', 0.14, 0.12, { fart: 0.7 }]], annars: () => tonen(170, 150, 0.12, { typ: 'sawtooth', styrka: 0.04 }) }),
  slapp: () => ({ in: [['svep', 0.36]], annars: () => brus(0.18, 1700, 0.2), ton: () => sinus(330, 760, 0.3, 0.18) }),
  mjukt: (_, liten) => ({ in: [['snoras', 0.42, 0, { fart: liten ? 1.4 : 1.15, langd: 0.8 }], ['tass-sno', 0.6, 0, { fart: liten ? 0.72 : 0.6 }], ['skaka', 0.4, 1.4, { fart: liten ? 1.2 : 0.95 }]], annars: () => brus(0.22, 700, 0.45), ton: () => pomf(liten ? 1 : 1.3) }),
  landar: (_, liten) => ({ in: [['tass-sno', 0.55, 0, { fart: liten ? 0.95 : 0.78 }], ['snoras', 0.14, 0, { fart: 1.4, langd: 0.45 }]], annars: () => brus(0.12, 900, 0.3), ton: () => pomf(liten ? 0.6 : 1) }),
  ryck: () => ({ in: [['rep-knak', 0.55, 0, { fart: 0.9 }], ['svep', 0.4, 0.06]], annars: () => brus(0.25, 1500, 0.3), ton: () => (sinus(220, 900, 0.36, 0.24), sinus(110, 180, 0.2, 0.2)) }),
  // Vinschen: öglan träs på kroken, repet spänns, och varje istunga som är passerad klingar högre än den förra. Klicken i spärren hörs i `Fjallslingor`.
  hakar: () => ({ in: [['tra-duns', 0.42, 0, { fart: 1.25 }], ['rep-knak', 0.36, 0.05]], annars: () => (brus(0.05, 1500, 0.3), tonen(160, 190, 0.18, { typ: 'sawtooth', styrka: 0.05, om: 0.05 })), ton: () => (klang(skala(-5), 0.4, { styrka: 0.13 }), klang(skala(-3), 0.5, { styrka: 0.13, om: 0.12 })) }),
  hissar: () => ({ in: [['rep-knak', 0.46, 0, { fart: 0.8 }], ['tra-knak', 0.26, 0.12, { fart: 0.85, langd: 0.5 }]], annars: () => tonen(120, 175, 0.4, { typ: 'sawtooth', styrka: 0.06 }), ton: () => sinus(131, 196, 0.45, 0.14) }),
  slag: () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.9, dovt: 900 }], ['snoras', 0.5, 0.05, { fart: 1.25, langd: 0.8 }], ['tra-knak', 0.34, 0.02, { fart: 1.3, langd: 0.4 }]], annars: () => (brus(0.1, 700, 0.5), brus(0.4, 900, 0.35, 0.08)), ton: () => (pomf(1.2), sinus(440, 262, 0.2, 0.14, 0.06)) }),

  sprakar: () => ({ in: [['is-knak', 0.2, 0, { fart: 1.45 }]], annars: () => brus(0.05, 3400, 0.25), ton: () => isklang(1, 0.03) }),
  spets: () => ({ in: [['is-knak', 0.55, 0, { fart: 1.05 }], ['is-klirr', 0.3, 0.05, { fart: 1.15, langd: 0.7 }]], annars: () => (brus(0.05, 3600, 0.5), brus(0.25, 3000, 0.25, 0.05)), ton: () => [2, 0, -2].forEach((k, i) => isklang(k, 0.07, 0.05 + i * 0.08)) }),
  hejdas: () => ({ in: [['snoras', 0.5, 0.05, { fart: 0.8, langd: 0.9 }], ['tass-sno', 0.6, 0.02, { fart: 0.45 }]], annars: () => brus(0.4, 520, 0.5, 0.05), ton: () => sinus(165, 82, 0.4, 0.14) }),
  forbi: (h) => ({ in: [['svep', 0.2, 0, { fart: 0.9 }]], annars: () => brus(0.16, 1500, 0.14), ton: () => klart(0, ((h.nr ?? 0) % 4) * 2 - 1, 0.09) }),
  uppe: () => ({ in: [['tass-sno', 0.7, 0, { fart: 0.8 }]], annars: () => brus(0.12, 900, 0.3), ton: () => (pomf(), klart(0.06)) }),
  // Den runda isen och snöbollen.
  snurrar: () => ({ in: [['svep', 0.3, 0, { fart: 0.75 }], ['rep-knak', 0.26, 0.1]], annars: () => brus(0.3, 1500, 0.2), ton: () => sinus(294, 392, 0.3, 0.12) }),
  kastas: () => ({ in: [['svep', 0.6, 0, { fart: 0.7 }]], annars: () => brus(0.4, 1500, 0.35), ton: () => (sinus(262, 1175, 0.55, 0.24), [0, 1, 2, 3].forEach((k) => isklang(k, 0.05, 0.1 + k * 0.08))) }),
  bollen: () => ({ in: [['snoras', 0.4, 0, { fart: 1.15, langd: 0.7 }], ['svep', 0.3, 0.1, { fart: 0.6 }]], annars: () => brus(0.4, 700, 0.3), ton: () => sinus(392, 130, 0.45, 0.18) }),
  snoduns: () => ({ in: [['snoras', 0.75, 0, { fart: 0.85 }], ['sten-duns', 0.35, 0, { fart: 0.7, dovt: 600 }]], annars: () => brus(0.5, 600, 0.6), ton: () => (pomf(1.5), klart(0.22)) }),
  snohund: () => ({ in: [['tass-sno', 0.6, 0, { fart: 0.7 }], ['skaka', 0.42, 0.75, { fart: 1.1 }]], annars: () => brus(0.2, 800, 0.4), ton: () => (pomf(1.2), sinus(520, 780, 0.09, 0.1, 0.28), sinus(620, 930, 0.1, 0.1, 0.42)) }),
  // Drivan över klyftan: grenen knakar när den dras undan, drivan svarar, och sedan är det dags att skälla.
  grenen: () => ({ in: [['tra-knak', 0.46, 0.25, { fart: 0.8 }], ['tass-sno', 0.3, 0.1, { fart: 0.7 }]], annars: () => tonen(120, 170, 0.4, { typ: 'sawtooth', styrka: 0.05, om: 0.2 }), ton: () => sinus(147, 196, 0.6, 0.12, 0.2) }),
  knakar: () => ({ in: [['is-knak', 0.4, 0, { fart: 0.7 }], ['snoras', 0.34, 0.06, { fart: 1.3, langd: 0.9 }]], annars: () => (brus(0.08, 1300, 0.4), brus(0.4, 800, 0.25, 0.1)), ton: () => (ljud.mullra(0.7, 0.32), klang(skala(-2), 0.4, { styrka: 0.12, om: 0.04 }), klang(skala(0), 0.5, { styrka: 0.12, om: 0.17 })) }),
  smasno: () => ({ in: [['snoras', 0.36, 0, { fart: 1.45, langd: 0.7 }]], annars: () => brus(0.35, 900, 0.3), ton: () => sinus(349, 262, 0.22, 0.12, 0.05) }),
  fjadrar: () => ({ in: [['tra-duns', 0.42, 0, { fart: 1.1 }], ['tra-knak', 0.3, 0.02, { fart: 1.4, langd: 0.4 }], ['snoras', 0.26, 0.05, { fart: 1.4, langd: 0.5 }]], annars: () => brus(0.12, 900, 0.4), ton: () => sinus(392, 147, 0.26, 0.16) }),
  rasar: () => ({ in: [['tra-brak', 0.42, 0, { fart: 1.1 }], ['snoras', 0.8, 0, { fart: 0.78 }], ['snoras', 0.6, 0.32, { fart: 0.66 }]], annars: () => (brus(0.08, 1400, 0.6), brus(1.1, 480, 0.6, 0.05)), ton: () => (ljud.mullra(1.3, 0.6), sinus(262, 98, 1, 0.16, 0.05)) }),
  // Granarna och bron.
  ras: (h) => ({ in: [['snoras', 0.62, 0.05, { fart: slumpa(0.92, 1.12) }], ['tass-lov', 0.2, 0, { fart: 0.7 }]], annars: () => brus(0.7, 720, 0.5), ton: () => (sinus(190, 80, 0.5, 0.16, 0.1), isklang(h.nr ?? 0, 0.05, 0.05)) }),
  snobro: () => ({ in: [['snoras', 0.8, 0, { fart: 0.8 }], ['sten-duns', 0.3, 0.05, { fart: 0.65, dovt: 500 }]], annars: () => brus(0.6, 520, 0.7), ton: () => (pomf(1.6), klart(0.3)) }),
  // Isproppen: tre sprickor, var och en ljusare än den förra. Sedan far den ut som korken ur en flaska.
  darrar: () => ({ in: [['is-knak', 0.24, 0, { fart: 1.3 }]], annars: () => brus(0.05, 3200, 0.3), ton: () => isklang(-4, 0.04) }),
  spricker: (h) => ({ in: [['is-knak', 0.62, 0, { fart: 0.88 + (h.nr ?? 1) * 0.1 }], ['is-klirr', 0.1, 0.05, { fart: 1.3, langd: 0.3 }]], annars: () => (brus(0.05, 3600, 0.6), brus(0.12, 1500, 0.3, 0.04)), ton: () => isklang((h.nr ?? 1) * 2 - 4, 0.12, 0.03) }),
  kryper: () => ({ in: [['tass-sno', 0.5, 0, { fart: 1.2 }], ['svep', 0.2, 0.02, { fart: 1.2 }]], annars: () => brus(0.12, 1300, 0.25), ton: () => sinus(294, 440, 0.16, 0.1) }),
  klams: () => ({ in: [['is-knak', 0.36, 0, { fart: 1.05 }], ['svep', 0.3, 0.05, { fart: 1.1 }]], annars: () => brus(0.12, 1400, 0.3), ton: () => sinus(330, 196, 0.24, 0.12) }),
  propp: () => ({ in: [['is-klirr', 0.62, 0, { fart: 0.8 }], ['plopp', 0.85, 0, { fart: 0.55 }], ['snoras', 0.5, 0.1]], annars: () => (brus(0.3, 3400, 0.5), brus(0.5, 700, 0.5, 0.05)), ton: () => (sinus(110, 620, 0.14, 0.42), pomf(1.4, 0.12), klart(0.25, 1)) }),
  // Istappen som skälls ner: den släpper, hugger fast i isen och står emot blocket. Eller så välter den, går i bitar och växer ut igen.
  tappen: () => ({ in: [['is-knak', 0.42, 0, { fart: 1.25 }], ['svep', 0.26, 0.02, { fart: 1.1 }]], annars: () => brus(0.06, 3200, 0.4), ton: () => (isklang(5, 0.08), sinus(520, 190, 0.28, 0.1)) }),
  tappstar: () => ({ in: [['is-knak', 0.6, 0, { fart: 0.8 }], ['sten-duns', 0.55, 0, { fart: 0.95 }]], annars: () => (brus(0.12, 900, 0.6), brus(0.05, 3400, 0.4)), ton: () => (sinus(150, 56, 0.24, 0.26), isklang(0, 0.1, 0.02), isklang(4, 0.07, 0.1)) }),
  tappslag: () => ({ in: [['sten-duns', 0.55, 0, { fart: 0.82 }], ['is-klirr', 0.2, 0.02, { langd: 0.5 }]], annars: () => brus(0.12, 900, 0.5), ton: () => (sinus(128, 52, 0.24, 0.26), isklang(2, 0.1, 0.03)) }),
  tappvalter: () => ({ in: [['is-knak', 0.34, 0, { fart: 1.1 }], ['svep', 0.24, 0.1, { fart: 0.7 }]], annars: () => brus(0.08, 2600, 0.3), ton: () => sinus(330, 150, 0.45, 0.12) }),
  tappkross: () => ({ in: [['is-klirr', 0.42, 0, { fart: 0.95 }], ['is-knak', 0.4, 0, { fart: 1 }]], annars: () => (brus(0.18, 3400, 0.4), brus(0.1, 1200, 0.3)), ton: () => (isklang(1, 0.06), isklang(-2, 0.06, 0.07), isklang(-4, 0.05, 0.15)) }),
  tappklar: () => ({ in: [['is-klirr', 0.07, 0, { fart: 1.5, langd: 0.3 }]], ton: () => isklang(6, 0.05) }),
  // Snön i rännan: den lilla sprätter undan den, den stora trampar ihop den och blocket kör fast i den.
  hogen: (h) => ({ in: [['snoras', 0.3, 0, { fart: 1.5, langd: 0.5 }], ['tass-sno', 0.5, 0, { fart: 0.85 }]], annars: () => brus(0.16, 1100, 0.4), ton: () => (pomf(0.5), klang(skala(h.nr ?? 0), 0.5, { styrka: 0.12, om: 0.03 })) }),
  trampar: () => ({ in: [['tass-sno', 0.55, 0, { fart: 0.55 }]], annars: () => brus(0.14, 500, 0.35), ton: () => pomf(0.7) }),
  plums: () => ({ in: [['snoras', 0.36, 0, { fart: 1.05, langd: 0.7 }], ['tass-sno', 0.6, 0, { fart: 0.5 }]], annars: () => brus(0.2, 600, 0.5), ton: () => (pomf(1.2), sinus(220, 131, 0.28, 0.14)) }),
  horn: () => ({ in: [['sten-duns', 0.55, 0, { fart: 0.88 }], ['is-klirr', 0.12, 0.02, { langd: 0.4 }]], annars: () => brus(0.12, 900, 0.5), ton: () => (sinus(130, 56, 0.22, 0.26), isklang(2, 0.08, 0.04), isklang(4, 0.08, 0.14)) }),
  hoppsan: () => ({ in: [['svep', 0.3, 0, { fart: 1.35 }]], annars: () => brus(0.1, 1800, 0.2), ton: () => sinus(349, 784, 0.24, 0.14) }),
  // Snöbollskriget: kastet susar, bollen smäller i snön, och varje träff klingar en ton högre.
  krig: () => ({ in: [['tass-sno', 0.5, 0, { fart: 0.8 }]], ton: () => (klang(skala(0), 0.4, { styrka: 0.12 }), klang(skala(2), 0.5, { styrka: 0.12, om: 0.14 })) }),
  kastar: (h) => ({ in: [['svep', 0.3, 0, { fart: h.hund ? 1.1 : 1.4 }]], annars: () => brus(0.12, 1800, 0.25), ton: () => sinus(h.hund ? 262 : 349, h.hund ? 440 : 587, 0.16, 0.07) }),
  bom: () => ({ in: [['tass-sno', 0.42, 0, { fart: 0.8 }]], annars: () => brus(0.1, 800, 0.3), ton: () => pomf(0.35) }),
  ivallen: () => ({ in: [['tass-sno', 0.6, 0, { fart: 0.65 }], ['snoras', 0.14, 0, { fart: 1.6, langd: 0.35 }]], annars: () => brus(0.14, 700, 0.4), ton: () => pomf(0.6) }),
  prickad: (h) => ({ in: [['snoras', 0.36, 0, { fart: 1.4, langd: 0.5 }], ['tass-sno', 0.6, 0, { fart: 0.55 }]], annars: () => brus(0.2, 700, 0.5), ton: () => (pomf(1), klang(skala((h.nr ?? 1) - 1), 0.6, { styrka: 0.14, om: 0.05 })) }),
  urgubben: () => ({ in: [['snoras', 0.3, 0, { fart: 1.7, langd: 0.45 }], ['svep', 0.16, 0, { fart: 1.6 }]], annars: () => brus(0.2, 1300, 0.35), ton: () => sinus(262, 392, 0.14, 0.08) }),
  vinner: () => ({ in: [['snoras', 0.3, 0, { fart: 1.2, langd: 0.6 }]], ton: () => (klart(0.1, 1), klart(0.55, 3)) }),
  // Snörullen: den stora rullar ihop sig, får en putt och växer med en ton för varje hög, och så smäller det i vallen.
  ihop: () => ({ in: [['snoras', 0.34, 0, { fart: 1.3, langd: 0.6 }], ['tass-sno', 0.5, 0, { fart: 0.6 }]], annars: () => brus(0.2, 700, 0.4), ton: () => (pomf(0.8), sinus(220, 294, 0.2, 0.14, 0.1)) }),
  puttar: () => ({ in: [['tass-sno', 0.5, 0, { fart: 0.9 }], ['svep', 0.3, 0.04, { fart: 0.8 }]], annars: () => brus(0.14, 1100, 0.3), ton: () => sinus(392, 262, 0.3, 0.16) }),
  reser: () => ({ in: [['snoras', 0.3, 0, { fart: 1.4, langd: 0.5 }]], annars: () => brus(0.16, 900, 0.3), ton: () => pomf(0.5) }),
  vaxer: (h) => ({ in: [['snoras', 0.5, 0, { fart: 1.25 - (h.nr ?? 1) * 0.12, langd: 0.7 }]], annars: () => brus(0.25, 800, 0.4), ton: () => (pomf(0.7 + (h.nr ?? 1) * 0.2), klang(skala((h.nr ?? 1) * 2 - 4), 0.6, { styrka: 0.14, om: 0.03 })) }),
  genom: () => ({ in: [['snoras', 0.85, 0, { fart: 0.75 }], ['sten-duns', 0.6, 0, { fart: 0.7, dovt: 800 }], ['snoras', 0.5, 0.2, { fart: 0.95 }]], annars: () => (brus(0.6, 600, 0.8), brus(0.1, 1400, 0.5)), ton: () => (ljud.mullra(0.9, 0.5), pomf(1.8), klart(0.3)) }),
  forliten: () => ({ in: [['snoras', 0.5, 0, { fart: 1.1, langd: 0.8 }], ['studs', 0.3, 0, { fart: 0.8 }]], annars: () => brus(0.3, 700, 0.5), ton: () => (pomf(1.2), sinus(294, 175, 0.3, 0.14, 0.08)) }),
  urbollen: () => ({ in: [['snoras', 0.5, 0, { fart: 1.2, langd: 0.8 }], ['skaka', 0.4, 0.5]], annars: () => brus(0.25, 800, 0.4), ton: () => (pomf(1.1), sinus(262, 523, 0.3, 0.16, 0.05)) }),
  // Chokladen: termosen gnisslar, det kluckar i muggen, den lilla slickar i sig den och blir varm. Isen fräser och knäpper.
  tippar2: () => ({ in: [['tra-knak', 0.36, 0, { fart: 1.2, langd: 0.5 }]], annars: () => tonen(180, 240, 0.25, { typ: 'sawtooth', styrka: 0.04 }), ton: () => sinus(262, 330, 0.3, 0.1) }),
  haller: () => ({ in: [['klunk', 0.4, 0, { fart: 0.9 }], ['klunk', 0.4, 0.3, { fart: 1 }], ['klunk', 0.4, 0.6, { fart: 1.12 }]], annars: () => [0, 0.3, 0.6].forEach((om, k) => sinus(300 + k * 60, 420 + k * 80, 0.12, 0.14, om)) }),
  fylld: () => ({ in: [['plopp', 0.36, 0, { fart: 0.9 }]], annars: () => sinus(420, 640, 0.08, 0.16), ton: () => [0, 2].forEach((k, i) => klang(skala(k), 0.6, { styrka: 0.12, om: i * 0.09 })) }),
  dricker: () => ({ in: [['klunk', 0.5, 0.05, { fart: 1.3 }], ['klunk', 0.5, 0.28, { fart: 1.35 }], ['klunk', 0.5, 0.5, { fart: 1.4 }]], annars: () => [0, 0.25, 0.5].forEach((om) => sinus(500, 700, 0.07, 0.14, om)) }),
  varm: () => ({ in: [['anga', 0.4, 0, { fart: 1.1 }]], annars: () => brus(0.5, 2600, 0.2), ton: () => ([-5, -3, -1, 0, 2].forEach((k, i) => klang(skala(k), 0.8, { styrka: 0.12, om: i * 0.06 })), sinus(175, 349, 0.5, 0.14)) }),
  tinar: () => ({ in: [['anga', 0.4, 0, { fart: 1.2 }], ['plask', 0.2, 0.1, { fart: 1.3 }]], annars: () => brus(0.5, 3000, 0.22), ton: () => (isklang(2, 0.08), isklang(4, 0.08, 0.1)) }),
  vallfryser: () => ({ in: [['is-knak', 0.36, 0, { fart: 0.8 }]], annars: () => brus(0.2, 2400, 0.4), ton: () => (isklang(0, 0.06), isklang(-3, 0.06, 0.1)) }),
  fryser: () => ({ in: [['is-knak', 0.3, 0, { fart: 1.3 }]], annars: () => brus(0.06, 3200, 0.3), ton: () => isklang(-2, 0.06) }),
  svalnat: () => ({ in: [['svep', 0.2, 0, { fart: 0.6 }]], annars: () => brus(0.4, 1200, 0.14), ton: () => sinus(349, 175, 0.5, 0.12) }),
  slappt: () => ({ in: [['is-knak', 0.55, 0, { fart: 0.8 }], ['is-klirr', 0.3, 0.03, { langd: 0.6 }], ['svep', 0.4, 0.1, { fart: 0.7 }]], annars: () => (brus(0.1, 2600, 0.5), brus(0.5, 900, 0.3, 0.05)), ton: () => (pomf(1.2), sinus(147, 294, 0.6, 0.18, 0.1)) }),
  klarslade: () => ({ in: [['tass-sno', 0.5, 0, { fart: 0.6 }], ['bjallror', 0.22, 0.05]], annars: () => brus(0.2, 700, 0.3), ton: () => (pomf(), klart(0.05)) }),
  // Isblocken.
  knuff: () => ({ in: [['tass-sten', 0.34, 0, { fart: 0.9 }]], annars: () => brus(0.04, 1700, 0.24), ton: () => sinus(175, 150, 0.08, 0.14) }),
  glider: () => ({ in: [['svep', 0.22, 0, { fart: 0.7 }]], ton: () => isklang(-3, 0.05) }),
  stopp: () => ({ in: [['studs', 0.34, 0, { fart: 0.9 }], ['tass-sno', 0.3]], annars: () => brus(0.1, 800, 0.35), ton: () => (pomf(0.8), isklang(0, 0.08, 0.04), isklang(2, 0.08, 0.14)) }),
  studs: () => ({ in: [['sten-duns', 0.4, 0, { fart: 1.15 }], ['is-klirr', 0.09, 0, { langd: 0.25, fart: 1.4 }]], annars: () => brus(0.09, 1500, 0.4), ton: () => sinus(150, 84, 0.13, 0.22) }),
  fast: () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.9 }], ['is-klirr', 0.14, 0.02, { langd: 0.4 }]], annars: () => brus(0.12, 900, 0.5), ton: () => (sinus(120, 50, 0.22, 0.32), klart(0.08)) }),
  krock: () => ({ in: [['sten-duns', 0.7, 0, { fart: 0.8 }], ['is-knak', 0.55, 0.02, { fart: 0.85 }]], annars: () => (brus(0.16, 700, 0.7), brus(0.05, 3400, 0.4)), ton: () => (sinus(110, 42, 0.3, 0.42), klart(0.16, 1)) }),
  kil: () => ({ in: [['sten-duns', 0.75, 0, { fart: 0.75 }], ['is-knak', 0.5, 0.04, { fart: 0.8 }]], annars: () => (brus(0.2, 600, 0.8), brus(0.05, 3000, 0.4)), ton: () => (sinus(105, 40, 0.3, 0.42), klart(0.2)) }),
  smalt: () => ({ in: [['anga', 0.42, 0, { fart: 0.9 }], ['plask', 0.26, 0.25, { fart: 1.2 }], ['plopp', 0.3, 0.6]], annars: () => (brus(0.7, 3000, 0.25), sinus(420, 700, 0.09, 0.14, 0.4)), ton: () => klart(0.55, 2, 0.08) }),
  // Norrskenet. Bandet sänker sig med en öppen kvint, och varje bit som tänds är en egen ton.
  band: (h) => ({ in: [['svep', 0.16, 0.1, { fart: 0.5 }]], ton: () => [0, 3, 5, 7].forEach((k, i) => skenklang(k - 5 + (h.nr ?? 0), 0.09, i * 0.16, 2.6, 0.45)) }),
  lyfter: (h) => ({ ton: () => [5, 3, 0].forEach((k, i) => skenklang(k - 5 + (h.nr ?? 0), 0.06, i * 0.12, 1.2, 0.1)) }),
  siktar: (h) => ({ ton: () => (skenklang((h.nr ?? 0) - 1, 0.09, 0, 0.8, 0.05), skenklang((h.nr ?? 0) + 2, 0.08, 0.1, 0.9, 0.05)) }),
  ljus: (h) => ({ in: [['glitter', 0.14, 0.05]], ton: () => { for (let k = 0; k < Math.min(7, h.nr ?? 1); k++) skenklang(k, 0.13, k * 0.075, 1.1, 0.012); } }),
  stjarna: (h) => ({ in: [['glitter', 0.34]], ton: () => [0, 2, 3, 5, 7].forEach((k, i) => (skenklang(k + (h.nr ?? 0), 0.11, i * 0.085, 1.6, 0.01), isklang(k, 0.04, 0.04 + i * 0.085))) }),
  ton: (h, liten) => ({ ton: () => skenklang((h.nr ?? 0) % 8 - (liten ? 0 : 5), liten ? 0.075 : 0.12, 0, 1.3, 0.012) }),
  // Blåsten: snön packas ihop runt den stora och far av i ett skall. Kommer ingen nyser den till slut loss sig själv.
  insnoad: () => ({ in: [['tass-sno', 0.6, 0, { fart: 0.55 }], ['snoras', 0.2, 0.02, { fart: 1.3, langd: 0.5 }]], annars: () => brus(0.2, 620, 0.4), ton: () => (pomf(1.1), sinus(262, 175, 0.3, 0.1, 0.05)) }),
  loss: (h) => ({ in: [['snoras', 0.55, 0, { fart: 1.35 }], ['svep', 0.4, 0, { fart: 0.7 }]], annars: () => brus(0.4, 1100, 0.5), ton: () => (h.nr ? (brus(0.17, 4400, 0.4), tonen(440, 175, 0.22, { typ: 'triangle', styrka: 0.24 })) : [0, 2, 4].forEach((k, i) => klang(skala(k - 5), 0.4, { styrka: 0.13, om: i * 0.07 }))) }),
  blasibort: () => ({ in: [['svep', 0.5, 0, { fart: 0.55 }], ['snoras', 0.2, 0.05, { fart: 1.5, langd: 0.5 }]], annars: () => brus(0.5, 900, 0.4), ton: () => sinus(698, 262, 0.55, 0.15) }),
  // Kastbyn: vinden drar efter andan, tar i och far förbi.
  kastby: () => ({ in: [['svep', 0.34, 0, { fart: 0.4 }]], annars: () => brus(0.9, 500, 0.25), ton: () => sinus(262, 587, 0.9, 0.13) }),
  bytar: (h) => ({ in: [['svep', 0.62, 0, { fart: 0.62 }], ['snoras', 0.42, 0.03, { fart: 1.2 }]], annars: () => brus(0.7, 1000, 0.5), ton: () => (h.nr ? pomf(1.2, 0.02) : sinus(587, 440, 0.5, 0.1)) }),
  bytog: () => ({ in: [['svep', 0.5, 0, { fart: 0.8 }], ['snoras', 0.4, 0.05, { fart: 1, langd: 0.8 }]], annars: () => brus(0.6, 800, 0.45), ton: () => sinus(698, 220, 0.7, 0.15) }),
  stodemot: () => ({ in: [['tass-sno', 0.4, 0, { fart: 0.7 }]], ton: () => [-5, -3, 0].forEach((k, i) => klang(skala(k), 0.35, { styrka: 0.11, om: i * 0.08 })) }),
  mojnar: () => ({ in: [['glitter', 0.2, 0.5]], ton: () => [-5, -3, 0, 2, 4, 5].forEach((k, i) => skenklang(k, 0.08, 0.2 + i * 0.32, 2.6, 0.3)) }),
  // Isbjörnen: låga morranden av en långsam snarkning, och ett rytande som rullar ut över molnen. Hundarna rullar sig vita med ett litet glitter.
  rullasno: (_, liten) => ({ in: [['snoras', 0.4, 0.05, { fart: liten ? 1.4 : 1.15, langd: 1 }], ['tass-sno', 0.5, 0.2, { fart: 0.8 }], ['tass-sno', 0.42, 0.62, { fart: 0.9 }], ['tass-sno', 0.36, 1, { fart: 1 }]], annars: () => brus(0.9, 700, 0.3), ton: () => pomf(liten ? 0.5 : 0.9) }),
  vit: (_, liten) => ({ in: [['glitter', 0.16]], ton: () => [0, 2, 4].forEach((k, i) => isklang(k - (liten ? 1 : 4), 0.07, i * 0.08)) }),
  skakar: (_, liten) => ({ in: [['skaka', 0.42, 0, { fart: liten ? 1.2 : 0.95 }], ['snoras', 0.14, 0.1, { fart: 1.5, langd: 0.5 }]], annars: () => brus(0.4, 1500, 0.24) }),
  lockas: () => ({ in: [['snus', 0.4, 0, { fart: 0.55 }], ['snark', 0.24, 0.35, { fart: 0.8, langd: 0.7, dovt: 1100 }]], annars: () => brus(0.3, 500, 0.3), ton: () => sinus(98, 147, 0.42, 0.18, 0.1) }),
  morrar: () => ({ in: [['bjorn', 0.5, 0, { fart: 0.85 }]], annars: () => tonen(70, 58, 0.8, { typ: 'sawtooth', styrka: 0.1 }), ton: () => ljud.mullra(0.8, 0.3) }),
  ryter: (h) => ({ in: [['bjorn', 0.95, 0, { fart: h.nr === 1 ? 0.92 : 1.04 }], ['bjorn', 0.5, 0.06, { fart: h.nr === 1 ? 0.7 : 0.78 }], ['snoras', 0.4, 0.2, { fart: 0.9 }]], annars: () => (tonen(150, 62, 1.1, { typ: 'sawtooth', styrka: 0.22 }), brus(1, 700, 0.4)), ton: () => (ljud.mullra(h.nr === 1 ? 1.7 : 1.2, 0.7), sinus(140, 66, 0.9, 0.2)) }),
  blases: () => ({ in: [['svep', 0.6, 0, { fart: 0.6 }], ['snoras', 0.6, 0.05, { fart: 1.1 }]], annars: () => brus(0.6, 900, 0.5), ton: () => sinus(784, 196, 0.8, 0.16) }),
  gren: () => ({ in: [['snoras', 0.62, 0.05, { fart: 0.9 }], ['sten-duns', 0.45, 0.12, { fart: 0.65, dovt: 600 }], ['tra-knak', 0.3, 0, { fart: 1.2, langd: 0.4 }]], annars: () => brus(0.5, 620, 0.6), ton: () => (pomf(1.5, 0.12), isklang(0, 0.06, 0.1)) }),
  bjornsteg: () => ({ in: [['tass-sno', 0.2, 0, { fart: 0.5, dovt: 1800 }]], annars: () => brus(0.09, 500, 0.1), ton: () => sinus(88, 58, 0.1, 0.07) }),
  galopp: () => ({ in: [['tass-sno', 0.6, 0, { fart: 0.55 }], ['snoras', 0.16, 0, { fart: 1.4, langd: 0.4 }]], annars: () => brus(0.12, 600, 0.4), ton: () => sinus(98, 46, 0.16, 0.34) }),
  bromsar: () => ({ in: [['snoras', 0.55, 0, { fart: 1.15 }], ['svep', 0.3, 0, { fart: 0.55 }], ['snus', 0.36, 0.8, { fart: 0.5 }]], annars: () => brus(0.6, 800, 0.4), ton: () => sinus(175, 82, 0.5, 0.14) }),
  undan: () => ({ ton: () => klart(0.1, 0, 0.09) }),
  // Björnens unge. Isen svarar på varje steg: ett litet knäpp, ett till, och så brister den. Ungen är mammans röst, fast ljus och liten.
  isspricker: (h) => ({ in: [['is-knak', 0.22 + (h.nr ?? 0) * 0.1, 0, { fart: 1.5 - (h.nr ?? 0) * 0.16 }]], annars: () => brus(0.05, 3400, 0.3), ton: () => isklang(2 - (h.nr ?? 0) * 2, 0.04) }),
  isbryts: () => ({ in: [['is-klirr', 0.34, 0, { fart: 1.1, langd: 0.6 }], ['plask', 0.16, 0.05, { fart: 1.2 }]], annars: () => brus(0.25, 2600, 0.35) }),
  iplums: (_, liten) => ({ in: [['plums-liten', liten ? 0.55 : 0.7, 0, { fart: liten ? 1.05 : 0.75 }], ['is-klirr', 0.3, 0.05, { fart: 0.95 }], ['skaka', 0.4, 1, { fart: liten ? 1.2 : 0.95 }]], annars: () => brus(0.4, 900, 0.6), ton: () => sinus(liten ? 440 : 262, liten ? 175 : 110, 0.3, 0.16) }),
  flaket: () => ({ in: [['is-knak', 0.2, 0, { fart: 0.75 }], ['plask', 0.1, 0.05, { fart: 0.8 }]], annars: () => brus(0.16, 1200, 0.22) }),
  flakstopp: () => ({ in: [['is-knak', 0.5, 0, { fart: 0.65 }], ['sten-duns', 0.4, 0, { fart: 0.9, dovt: 900 }]], annars: () => brus(0.12, 700, 0.5), ton: () => (sinus(196, 110, 0.24, 0.2), klang(skala(-6), 0.4, { styrka: 0.1, om: 0.1 })) }),
  iland: () => ({ in: [['sten-duns', 0.4, 0, { fart: 0.8, dovt: 900 }], ['plask', 0.2, 0.02]], annars: () => brus(0.2, 800, 0.5), ton: () => klart(0.06, 0, 0.09) }),
  stampar: (h) => ({ in: [['sten-duns', 0.7, 0, { fart: 0.75 }], ['is-knak', 0.6, 0, { fart: 0.7 + (h.nr ?? 1) * 0.1 }]], annars: () => (brus(0.14, 600, 0.8), brus(0.06, 3200, 0.4)), ton: () => (sinus(131, 49, 0.26, 0.34), isklang((h.nr ?? 1) * 2 - 4, 0.09, 0.03)) }),
  isvallen: () => ({ in: [['is-klirr', 0.7, 0, { fart: 0.8 }], ['snoras', 0.4, 0.04, { fart: 1.2, langd: 0.7 }], ['plask', 0.3, 0.12, { fart: 0.8 }]], annars: () => brus(0.4, 3000, 0.5), ton: () => klart(0.1, 0) }),
  bommar: () => ({ in: [['klafs', 0.36, 0, { fart: 0.9 }], ['svep', 0.2, 0, { fart: 1.1 }]], annars: () => brus(0.06, 1500, 0.4), ton: () => sinus(262, 175, 0.2, 0.1) }),
  tarungen: () => ({ in: [['klafs', 0.24, 0.1, { fart: 0.8 }], ['bjorn', 0.3, 0.3, { fart: 1.75 }]], annars: () => brus(0.06, 1300, 0.3), ton: () => sinus(262, 523, 0.3, 0.13, 0.3) }),
  gnyr: (h) => ({ in: [['bjorn', 0.26, 0, { fart: h.nr ? 1.6 : 1.72 }]], annars: () => tonen(520, 410, 0.35, { styrka: 0.1 }), ton: () => sinus(h.nr ? 698 : 784, 523, 0.34, 0.07) }),
  skrattar: () => ({ in: [['skratt', 0.34, 0.02, { fart: 1.3 }]], annars: () => [0, 0.12, 0.24].forEach((om) => tonen(640, 860, 0.09, { styrka: 0.1, om })), ton: () => [0, 2, 3, 5].forEach((k, i) => klang(skala(k), 0.2, { styrka: 0.07, om: i * 0.08 })) }),
  smiter: () => ({ in: [['bjorn', 0.4, 0, { fart: 1.8 }], ['tass-sno', 0.4, 0.2, { fart: 1.2 }]], annars: () => tonen(640, 380, 0.4, { styrka: 0.12 }), ton: () => sinus(587, 262, 0.34, 0.13) }),
  stockloss: () => ({ in: [['klafs', 0.34, 0], ['is-knak', 0.5, 0.05, { fart: 1.1 }], ['tra-knak', 0.4, 0.15, { fart: 0.8 }]], annars: () => brus(0.1, 2400, 0.5), ton: () => sinus(196, 131, 0.6, 0.13, 0.2) }),
  stocken: () => ({ in: [['tra-duns', 0.75, 0, { fart: 0.7 }], ['snoras', 0.45, 0.02, { fart: 1.1, langd: 0.8 }]], annars: () => brus(0.2, 600, 0.7), ton: () => (pomf(1.5), klart(0.15, 0, 0.09)) }),
  snolass: (h) => ({ in: [['snoras', 0.8, 0, { fart: 0.95 + (h.nr ?? 0) * 0.08 }], ['is-klirr', 0.16, 0, { fart: 1.2, langd: 0.4 }]], annars: () => brus(0.5, 640, 0.6), ton: () => (pomf(1.4, 0.1), isklang((h.nr ?? 0) * 2, 0.07, 0.05)) }),
  nysno: () => ({ in: [['snoras', 0.24, 0, { fart: 1.5, langd: 0.6 }]], annars: () => brus(0.3, 900, 0.24), ton: () => sinus(392, 294, 0.24, 0.07) }),
  snodusch: (_, liten) => ({ in: [['snoras', 0.5, 0, { fart: 1.25, langd: 0.8 }], ['skaka', 0.4, 0.6, { fart: liten ? 1.2 : 0.95 }]], annars: () => brus(0.3, 800, 0.5), ton: () => (pomf(1.2), sinus(294, 147, 0.26, 0.13)) }),
  springer: () => ({ in: [['bjorn', 0.36, 0, { fart: 1.12 }], ['snoras', 0.24, 0.3, { fart: 1.3, langd: 0.6 }]], annars: () => brus(0.2, 600, 0.3) }),
  hemkomst: () => ({ in: [['bjorn', 0.34, 0.1, { fart: 1.6 }], ['bjorn', 0.46, 0.7, { fart: 1.1 }]], annars: () => tonen(90, 120, 0.6, { styrka: 0.14, om: 0.6 }), ton: () => (klart(0, 0), [0, 2, 3, 5, 7].forEach((k, i) => klang(skala(k - 5), 0.8, { styrka: 0.11, om: 0.3 + i * 0.12 }))) }),
  slarmur: (h) => ({ in: [['bjorn', 0.7, -0, { fart: 0.95 }], ['sten-duns', 0.9, 0, { fart: 0.6 }], ['is-knak', 0.8, 0, { fart: 0.6 + (h.nr ?? 0) * 0.08 }]], annars: () => (brus(0.2, 500, 0.9), brus(0.08, 3000, 0.5)), ton: () => (sinus(110, 41, 0.34, 0.42), ljud.mullra(0.7, 0.4)) }),
  murfaller: () => ({ in: [['is-klirr', 0.8, 0, { fart: 0.7 }], ['jordras', 0.5, 0.05, { fart: 0.85 }], ['snoras', 0.7, 0.1, { fart: 0.8 }]], annars: () => (brus(0.3, 3000, 0.6), brus(0.9, 520, 0.6, 0.05)), ton: () => (ljud.mullra(1.1, 0.6), klart(0.5, 0, 0.12)) }),
  // Linbanan: gammalt trä, plåt och en vajer som knakar. Varje isklump klingar högre än den förra, och varje tråd som går av lägre.
  ombord: (h) => ({ in: h.nr ? [['tra-duns', 0.62, 0, { fart: 0.78 }], ['rep-knak', 0.45, 0.08, { fart: 0.8 }]] : [['lucka', 0.3, 0, { fart: 1.35 }], ['tra-duns', 0.3, 0, { fart: 1.3 }]], annars: () => brus(0.1, 900, 0.5), ton: () => (sinus(h.nr ? 110 : 220, h.nr ? 58 : 130, 0.18, 0.2), klang(skala(h.nr ? -8 : -3), 0.4, { styrka: 0.11, om: 0.05 })) }),
  lossar: () => ({ in: [['spak', 0.5], ['rep-knak', 0.5, 0.15, { fart: 0.7 }], ['gnissel', 0.18, 0.35, { fart: 0.7 }]], annars: () => (brus(0.05, 1800, 0.4), tonen(120, 175, 0.5, { typ: 'sawtooth', styrka: 0.05, om: 0.15 })), ton: () => sinus(147, 220, 0.7, 0.13, 0.15) }),
  tag: (h) => ({ in: h.nr ? [['gnissel', 0.2, 0, { fart: 0.62, langd: 0.7 }], ['rep-knak', 0.3, 0, { fart: 0.72 }]] : [['rep-knak', 0.32, 0, { fart: slumpa(0.88, 1.02) }], ['tra-knak', 0.14, 0.2, { fart: 1.2, langd: 0.3 }]], annars: () => tonen(120, 165, 0.35, { typ: 'sawtooth', styrka: 0.05 }), ton: () => sinus(h.nr ? 110 : 131, h.nr ? 104 : 185, 0.36, 0.11) }),
  klirrar: () => ({ in: [['is-klirr', 0.16, 0, { fart: 1.3, langd: 0.5 }]], annars: () => brus(0.1, 3400, 0.16), ton: () => isklang(-3, 0.05) }),
  isen: (h) => ({ in: [['is-knak', 0.5, 0, { fart: 1 + (h.nr ?? 0) * 0.03 }], ['is-klirr', 0.42, 0.05, { fart: 1 + (h.nr ?? 0) * 0.04 }]], annars: () => (brus(0.05, 3600, 0.5), brus(0.25, 3000, 0.25, 0.05)), ton: () => [0, 2].forEach((k, i) => isklang((h.nr ?? 0) + k - 3, 0.1, 0.03 + i * 0.09)) }),
  hjulet: () => ({ in: [['is-knak', 0.4, 0, { fart: 0.75 }], ['gnissel', 0.24, 0, { fart: 0.8, langd: 0.5 }], ['tra-knak', 0.3, 0.05, { fart: 0.9, langd: 0.4 }]], annars: () => brus(0.12, 1200, 0.4), ton: () => (sinus(165, 82, 0.24, 0.24), isklang(-4, 0.06, 0.04)) }),
  trad: (h) => ({ in: [['rep-knak', 0.5, 0, { fart: 1.35 }], ['studs', 0.26, 0, { fart: 1.8 }]], annars: () => brus(0.05, 3200, 0.4), ton: () => (tonen(1568 - (h.nr ?? 1) * 130, 620, 0.12, { typ: 'triangle', styrka: 0.16 }), klang(skala(3 - (h.nr ?? 1) * 2), 0.9, { styrka: 0.1, om: 0.05 })) }),
  brister: () => ({ in: [['tra-brak', 0.5, 0, { fart: 1.15 }], ['rep-knak', 0.65, 0, { fart: 0.65 }], ['svep', 0.6, 0.05, { fart: 0.55 }]], annars: () => (brus(0.08, 2600, 0.6), brus(0.5, 900, 0.3, 0.05)), ton: () => (tonen(1175, 147, 0.5, { typ: 'triangle', styrka: 0.2 }), sinus(523, 131, 0.55, 0.16, 0.05)) }),
  byn: () => ({ in: [['svep', 0.55, 0, { fart: 0.42 }], ['svep', 0.4, 0.5, { fart: 0.5 }]], annars: () => brus(1.2, 900, 0.3), ton: () => (sinus(skala(-5), skala(-2), 0.9, 0.05), sinus(skala(-2), skala(-4), 1, 0.04, 0.9)) }),
  lugnar: () => ({ ton: () => [0, 2].forEach((k, i) => skenklang(k - 2, 0.07, i * 0.12, 1.2, 0.05)) }),
  dunsar: () => ({ in: [['tra-duns', 0.8, 0, { fart: 0.65 }], ['sten-duns', 0.55, 0, { fart: 0.65, dovt: 700 }], ['snoras', 0.75, 0.02, { fart: 0.95 }], ['lucka', 0.3, 0.05, { fart: 0.8 }]], annars: () => (brus(0.2, 600, 0.8), brus(0.5, 900, 0.4, 0.05)), ton: () => (sinus(110, 40, 0.34, 0.46), pomf(1.6)) }),
  tippar: () => ({ in: [['snoras', 0.95, 0, { fart: 0.8 }], ['tra-knak', 0.5, 0.05, { fart: 0.8 }], ['lucka', 0.34, 0.1, { fart: 0.7 }], ['snoras', 0.4, 0.5, { fart: 1.2 }]], annars: () => brus(0.8, 560, 0.8), ton: () => (pomf(2), klart(0.8, 0, 0.09)) }),
  // Släden.
  pa: (_, liten) => ({ in: [['tra-duns', liten ? 0.36 : 0.55, 0, { fart: liten ? 1.15 : 0.9 }], ['bjallror', 0.28, 0.03]], annars: () => brus(0.08, 1200, 0.3), ton: () => ljud.duns(liten ? 0.16 : 0.28, 'tra-duns') }),
  avfard: () => ({ in: [['bjallror', 0.36], ['slade', 0.22, 0.05, { langd: 1.1, fart: 0.7 }]], annars: () => brus(0.9, 900, 0.14) }),
  // På kanten: träet knarrar varje gång den tippar framåt, och så ljuder starten när Echo har skällt.
  vickar: () => ({ in: [['tra-knak', 0.3, 0, { fart: 0.8, langd: 0.5 }], ['bjallror', 0.12, 0.1, { langd: 0.6 }]], annars: () => tonen(150, 110, 0.2, { typ: 'sawtooth', styrka: 0.05 }), ton: () => sinus(330, 262, 0.22, 0.07) }),
  ivag: () => ({ in: [['bjallror', 0.42], ['snoras', 0.34, 0, { fart: 1.2 }], ['svep', 0.4, 0.15, { fart: 0.6 }]], annars: () => brus(0.5, 900, 0.4), ton: () => [0, 2, 3, 5].forEach((k, i) => klang(skala(k - 5), 0.5, { styrka: 0.13, om: i * 0.11 })) }),
  // Ridån av istappar: en harpa från mitten och ut. Körde de in i den blir det ett enda klirr, och ett litet pling för var sin istapp i pannan.
  ridan: (h) => (h.nr
    ? { in: [['is-klirr', 0.6, 0, { fart: 0.95 }], ['is-knak', 0.5, 0.02], ['is-klirr', 0.3, 0.16, { fart: 1.25 }]], annars: () => (brus(0.3, 4200, 0.5), brus(0.1, 1500, 0.4)), ton: () => (isklang(1, 0.14, 0.55), isklang(-3, 0.14, 0.72)) }
    : { in: [0.05, 0.2, 0.36, 0.5].map((om, i): Rad => ['is-klirr', 0.42 - i * 0.07, om, { fart: 0.9 + i * 0.1 }]), annars: () => brus(0.6, 4400, 0.3), ton: () => [9, 7, 8, 6, 7, 5, 6, 4, 3, 2].forEach((k, i) => isklang(k - 4, 0.1, 0.05 + i * 0.062, 1.1)) }),
  allen: (h) => ({ in: [['snoras', 0.4, 0.04, { fart: 0.9 + (h.nr ?? 0) * 0.05 }]], annars: () => brus(0.5, 760, 0.4), ton: () => (klang(skala((h.nr ?? 0) - 3), 0.7, { styrka: 0.13 }), isklang((h.nr ?? 0) - 1, 0.06, 0.03)) }),
  ramp: () => ({ in: [['svep', 0.46, 0, { fart: 0.75 }], ['bjallror', 0.22]], annars: () => brus(0.35, 1500, 0.3), ton: () => sinus(262, 784, 0.42, 0.2) }),
  dopp: () => ({ in: [['snoras', 0.5, 0.12], ['svep', 0.24, 0, { fart: 0.6 }]], annars: () => brus(0.5, 620, 0.5), ton: () => (sinus(520, 165, 0.34, 0.18), sinus(165, 392, 0.3, 0.16, 0.42)) }),
  duns: () => ({ in: [['tra-duns', 0.66, 0, { fart: 0.8 }], ['bjallror', 0.36, 0.02], ['snoras', 0.26, 0, { fart: 1.25, langd: 0.6 }]], annars: () => brus(0.2, 700, 0.6), ton: () => sinus(120, 46, 0.26, 0.44) }),
  sjon: () => ({ in: [['is-knak', 0.26, 0.1, { fart: 0.75 }]], annars: () => brus(0.05, 3000, 0.2, 0.1), ton: () => [0, 1, 2, 3].forEach((k) => isklang(k - 2, 0.045, k * 0.11, 1.2)) }),
  poff: () => ({ in: [['snoras', 0.62, 0, { fart: 1.2 }], ['plopp', 0.5, 0, { fart: 0.7 }]], annars: () => brus(0.3, 900, 0.6), ton: () => (pomf(1.3), sinus(480, 980, 0.12, 0.16, 0.08), sinus(980, 620, 0.14, 0.12, 0.2)) }),
  lavin: () => ({ in: [['snoras', 0.7, 0, { fart: 0.6 }], ['snoras', 0.6, 0.5, { fart: 0.7 }]], annars: () => brus(1.2, 420, 0.6), ton: () => ljud.mullra(2.2, 0.8) }),
  // Hoppet: ett enda långt sus uppåt, och sedan blir allt tyst.
  hoppet: () => ({ in: [['svep', 0.85, 0, { fart: 0.5 }], ['bjallror', 0.3, 0.1]], annars: () => brus(0.8, 1400, 0.5), ton: () => sinus(196, 1047, 1, 0.24) }),
  // Högst upp flammar norrskenet upp: himlen drar efter andan, och så slår ett ackord ut nerifrån och upp, med gnistor av is efter sig.
  flammar: () => ({ in: [['svep', 0.55, 0, { fart: 0.4 }], ['is-klirr', 0.14, 0.12, { fart: 0.8 }]], annars: () => brus(0.9, 900, 0.3), ton: () => {
    sinus(87, 175, 1.2, 0.2);
    [-10, -7, -5, -2, 0, 2, 4].forEach((k, i) => skenklang(k, 0.07 - i * 0.004, i * 0.08, 3.4, 0.3));
    [5, 7, 6, 8, 9, 7, 10].forEach((k, i) => isklang(k - 5, 0.04, 0.5 + i * 0.27, 1.4));
  } }),
  toppen: () => ({ in: [['snoras', 0.95, 0, { fart: 0.75 }], ['snoras', 0.5, 0.35], ['bjallror', 0.3, 0.05], ['tass-sno', 0.8, 0, { fart: 0.6 }]], annars: () => brus(0.9, 520, 0.8), ton: () => (pomf(2), klart(1.1, -1, 0.08)) }),
  // Halsduken.
  biter: (_, liten) => ({ in: [['klafs', 0.2, 0, { fart: 1.3 }], ['tass-lov', 0.26, 0.04, { fart: 0.7 }]], annars: () => brus(0.06, 1300, 0.24), ton: () => klang(skala(liten ? 0 : -5), 0.4, { styrka: 0.12 }) }),
  // Tre ryck i halsduken, vart och ett längre upp än det förra. Emellan fjädrar den tillbaka.
  drar: () => ({ in: [0, 0.35, 1.12, 1.5, 2.27, 2.6, 2.9].map((om, i): Rad => ['rep-knak', 0.3, om, { fart: 0.86 + i * 0.06 }]), annars: () => [0, 1.12, 2.27].forEach((om) => tonen(120, 210, 0.7, { typ: 'sawtooth', styrka: 0.04, om })), ton: () => [[0, 147, 262, 0.75], [1.12, 175, 349, 0.78], [2.27, 196, 523, 0.92]].forEach(([om, a, b, l]) => sinus(a, b, l, 0.13, om)) }),
  tillbaka: () => ({ in: [['studs', 0.36, 0, { fart: 0.8 }], ['tass-sno', 0.4, 0.05]], annars: () => brus(0.1, 900, 0.3), ton: () => sinus(392, 147, 0.26, 0.18) }),
  halsduk: () => ({ in: [['plopp', 0.7, 0, { fart: 0.6 }], ['svep', 0.5, 0.05, { fart: 0.6 }], ['snoras', 0.34, 0.02, { fart: 1.2 }]], annars: () => brus(0.4, 1000, 0.5), ton: () => [0, 2, 3, 5].forEach((k, i) => klang(skala(k - 5), 0.7, { styrka: 0.13, om: 0.08 + i * 0.1 })) }),
  // Isfläckarna: ett hisnande litet sus när hunden halkar till, och mjuk snö när den är av igen.
  halkar: (_, liten) => ({ in: [['svep', 0.3, 0, { fart: liten ? 1.15 : 0.95 }], ['is-knak', 0.12, 0, { fart: 1.5 }]], annars: () => brus(0.24, 2200, 0.2), ton: () => (sinus(liten ? 523 : 349, liten ? 1047 : 698, 0.24, 0.13), isklang(liten ? 1 : -2, 0.05, 0.05)) }),
  avisen: (_, liten) => ({ in: [['tass-sno', 0.42, 0, { fart: liten ? 1.05 : 0.85 }]], annars: () => brus(0.1, 900, 0.26), ton: () => pomf(liten ? 0.4 : 0.6) }),
  // Den blanka isen: en dov liten duns när det tar stopp, två toner när det är vännen som tar emot, och istappen som hugger fast.
  tarstopp: (_, liten) => ({ in: [['sten-duns', 0.26, 0, { fart: liten ? 1.5 : 1.15 }], ['tass-sno', 0.3, 0.02]], annars: () => brus(0.08, 1100, 0.3), ton: () => pomf(liten ? 0.5 : 0.8) }),
  motvannen: (_, liten) => ({ in: [['studs', 0.36, 0, { fart: liten ? 1.2 : 0.95 }], ['tass-sno', 0.32, 0.03]], annars: () => brus(0.08, 1300, 0.3), ton: () => (pomf(0.5), klang(skala(liten ? 0 : -3), 0.4, { styrka: 0.13, om: 0.02 }), klang(skala(liten ? 2 : -1), 0.5, { styrka: 0.12, om: 0.12 })) }),
  tappskakar: () => ({ in: [['is-klirr', 0.2, 0, { langd: 0.4, fart: 1.2 }]], annars: () => brus(0.05, 3400, 0.2), ton: () => (isklang(3, 0.07), isklang(5, 0.05, 0.08)) }),
  tappenfaller: () => ({ in: [['is-knak', 0.42, 0, { fart: 1.25 }], ['svep', 0.26, 0.02, { fart: 1.1 }]], annars: () => brus(0.06, 3200, 0.4), ton: () => (isklang(5, 0.08), sinus(520, 190, 0.28, 0.1)) }),
  tappenstar: () => ({ in: [['is-knak', 0.6, 0, { fart: 0.8 }], ['sten-duns', 0.55, 0, { fart: 0.95 }]], annars: () => (brus(0.12, 900, 0.6), brus(0.05, 3400, 0.4)), ton: () => (sinus(150, 56, 0.24, 0.26), isklang(0, 0.1, 0.02), isklang(4, 0.07, 0.1)) }),
  // Curlingstenen vänder i snövallen, och den som står i vägen åker tillbaka dit den kom ifrån.
  stensnur: () => ({ in: [['tass-sno', 0.24, 0, { fart: 0.7 }]], annars: () => brus(0.1, 700, 0.12) }),
  stenskutt: (_, liten) => ({ in: [['studs', 0.3, 0, { fart: liten ? 1.3 : 1 }]], ton: () => sinus(liten ? 523 : 349, liten ? 784 : 523, 0.14, 0.09) }),
  stenstuds: () => ({ in: [['sten-duns', 0.3, 0, { fart: 1.35 }]], annars: () => brus(0.05, 1500, 0.3), ton: () => pomf(0.5) }),
  stenknuff: (_, liten) => ({ in: [['studs', 0.45, 0, { fart: liten ? 1.1 : 0.85 }], ['sten-duns', 0.4, 0, { fart: 1.1 }]], annars: () => brus(0.12, 900, 0.4), ton: () => sinus(liten ? 392 : 294, liten ? 196 : 147, 0.3, 0.2) }),
  blankklar: () => ({ in: [['is-klirr', 0.24, 0.05, { langd: 0.9 }]], annars: () => brus(0.1, 2600, 0.1), ton: () => [0, 2, 3, 5].forEach((k, i) => klang(skala(k - 5), 0.7, { styrka: 0.13, om: i * 0.1 })) }),
  // Lavinen i backen. Bommen släpper snön, och det mullrar tills muren tar emot den.
  bommen: () => ({ in: [['tra-knak', 0.4, 0, { fart: 1.05, langd: 0.5 }], ['svep', 0.4, 0.02, { fart: 0.9 }], ['snoras', 0.3, 0.12, { fart: 1.3, langd: 0.7 }]], annars: () => brus(0.3, 1100, 0.4), ton: () => (sinus(220, 523, 0.24, 0.16), klang(skala(-3), 0.4, { styrka: 0.1, om: 0.12 })) }),
  slapper: () => ({ in: [['is-knak', 0.6, 0, { fart: 0.6 }], ['jordras', 0.6, 0.2, { fart: 0.7 }], ['snoras', 0.8, 0.35, { fart: 0.55 }]], annars: () => (brus(0.1, 1200, 0.6), brus(2, 380, 0.7, 0.1)), ton: () => (ljud.mullra(2.6, 0.9), sinus(98, 49, 1.4, 0.3)) }),
  vaggen: () => ({ in: [['is-klirr', 0.62, 0, { fart: 0.85 }], ['sten-duns', 0.6, 0, { fart: 0.8 }], ['snoras', 0.36, 0.05, { fart: 1.3, langd: 0.6 }]], annars: () => (brus(0.12, 900, 0.7), brus(0.25, 3400, 0.4)), ton: () => (sinus(160, 60, 0.22, 0.3), [0, 2, 4].forEach((k, i) => isklang(k - 3, 0.08, 0.05 + i * 0.06))) }),
  tappregn: () => ({ in: [['is-klirr', 0.6, 0, { fart: 1.1 }], ['is-knak', 0.4, 0, { fart: 1.2 }], ['is-klirr', 0.4, 0.16, { fart: 1.35 }]], annars: () => brus(0.4, 4200, 0.4), ton: () => [8, 6, 7, 4, 5, 2, 3].forEach((k, i) => isklang(k - 4, 0.08, i * 0.045)) }),
  porten: () => ({ in: [['tra-brak', 0.42, 0, { fart: 1.1 }], ['is-klirr', 0.4, 0.02, { fart: 0.95 }], ['tra-duns', 0.6, 0.16, { fart: 0.75 }]], annars: () => brus(0.3, 900, 0.6), ton: () => (sinus(131, 65, 0.24, 0.24), klart(0.05, 1, 0.1)) }),
  skuttar: (_, liten) => ({ in: [['svep', 0.26, 0, { fart: liten ? 1.25 : 1 }]], annars: () => brus(0.14, 1700, 0.18), ton: () => sinus(liten ? 392 : 262, liten ? 784 : 523, 0.18, 0.12) }),
  stot: (_, liten) => ({ in: [['tass-sno', 0.5, 0, { fart: 1.2 }], ['svep', 0.3, 0, { fart: 1.15 }]], annars: () => brus(0.12, 1000, 0.3), ton: () => sinus(liten ? 330 : 175, liten ? 196 : 98, 0.16, 0.14) }),
  snubblar: (_, liten) => ({ in: [['snoras', 0.46, 0, { fart: liten ? 1.45 : 1.2, langd: 0.7 }], ['sten-duns', 0.24, 0, { fart: 1.1, dovt: 900 }]], annars: () => brus(0.25, 800, 0.5), ton: () => (pomf(1.1), sinus(330, 147, 0.26, 0.14)) }),
  begravd: () => ({ in: [['snoras', 1, 0, { fart: 0.6 }], ['snoras', 0.7, 0.2, { fart: 0.85 }]], annars: () => brus(0.9, 460, 0.9), ton: () => (pomf(2.2), sinus(110, 44, 0.6, 0.3)) }),
  gravfram: (_, liten) => ({ in: [['plopp', 0.6, 0, { fart: liten ? 0.95 : 0.7 }], ['snoras', 0.3, 0.02, { fart: 1.4, langd: 0.5 }], ['skaka', 0.44, 0.75, { fart: liten ? 1.2 : 0.95 }]], annars: () => brus(0.15, 900, 0.4), ton: () => sinus(liten ? 392 : 262, liten ? 880 : 587, 0.14, 0.16) }),
  muren: () => ({ in: [['tra-duns', 0.9, 0, { fart: 0.55 }], ['jordras', 0.7, 0.02, { fart: 0.75 }], ['snoras', 1, 0.05, { fart: 0.6 }]], annars: () => (brus(0.2, 500, 0.9), brus(1.2, 420, 0.6, 0.1)), ton: () => (pomf(2.4), ljud.mullra(1.6, 0.8), klart(0.9, 0, 0.12)) }),
  // Snökanonen: pumpen pyser, snön dunsar på plats och varje hylla som är klar är en ton högre.
  kanontag: (_, liten) => ({ in: [['klafs', 0.2, 0, { fart: liten ? 1.4 : 1.1 }], ['tra-knak', 0.3, 0.03, { fart: 1.2, langd: 0.4 }]], annars: () => brus(0.06, 1300, 0.24), ton: () => klang(skala(liten ? 0 : -5), 0.3, { styrka: 0.09 }) }),
  pumpar: (_, liten) => ({ in: [['svep', 0.34, 0, { fart: liten ? 1.5 : 1.05 }], ['tra-duns', liten ? 0.24 : 0.46, 0, { fart: liten ? 1.35 : 0.9 }]], annars: () => brus(0.16, liten ? 2400 : 1500, 0.3), ton: () => sinus(liten ? 262 : 147, liten ? 392 : 220, 0.13, 0.12) }),
  skott: () => ({ in: [['tra-duns', 0.5, 0, { fart: 0.7 }], ['svep', 0.5, 0.02, { fart: 1.1 }], ['snoras', 0.25, 0.02, { fart: 1.5, langd: 0.4 }]], annars: () => brus(0.2, 900, 0.4), ton: () => sinus(196, 82, 0.24, 0.24) }),
  kulplums: () => ({ in: [['plask', 0.5, 0, { fart: 0.95 }]], annars: () => brus(0.3, 1500, 0.35), ton: () => sinus(262, 131, 0.35, 0.12) }),
  snohylla: () => ({ in: [['tass-sno', 0.4, 0, { fart: 0.8 }]], annars: () => brus(0.12, 800, 0.3), ton: () => pomf(0.5) }),
  hyllan: (h) => ({ in: [['tass-sno', 0.6, 0, { fart: 0.65 }]], annars: () => brus(0.16, 700, 0.4), ton: () => [0, 2, 4].forEach((k, i) => klang(skala((h.nr ?? 0) * 2 - 3 + k), 0.45, { styrka: 0.1, om: i * 0.07 })) }),
  smalter: () => ({ in: [['snoras', 0.4, 0, { fart: 1.25, langd: 0.8 }], ['plask', 0.4, 0.3, { fart: 1.1 }]], annars: () => (brus(0.4, 700, 0.4), brus(0.3, 1600, 0.4, 0.3)), ton: () => sinus(330, 131, 0.5, 0.13) }),
  sjunker: () => ({ in: [['snoras', 0.55, 0, { fart: 1.1, langd: 0.8 }], ['plask', 0.5, 0.25]], annars: () => (brus(0.4, 600, 0.5), brus(0.3, 1500, 0.4, 0.25)), ton: () => sinus(262, 98, 0.5, 0.15) }),
  kallan: (_, liten) => ({ in: [['plask', 0.7, 0, { fart: liten ? 1.2 : 0.9 }], ['svep', 0.4, 0.25, { fart: 0.7 }]], annars: () => (brus(0.3, 1300, 0.6), brus(0.4, 700, 0.3, 0.1)), ton: () => (sinus(liten ? 392 : 262, 131, 0.3, 0.14), sinus(147, liten ? 784 : 523, 0.5, 0.12, 0.3)) }),
  over: () => ({ in: [['bjallror', 0.3, 0]], annars: () => brus(0.2, 1500, 0.2), ton: () => klart(0.1, 0, 0.11) }),
  // Ankarliften.
  bygeln: (_, liten) => ({ in: [['tra-duns', liten ? 0.34 : 0.5, 0, { fart: liten ? 1.2 : 0.95 }], ['rep-knak', 0.26, 0.05]], annars: () => brus(0.06, 1300, 0.3), ton: () => klang(skala(liten ? 0 : -5), 0.35, { styrka: 0.11 }) }),
  liften: () => ({ in: [['lucka', 0.34, 0, { fart: 0.8 }], ['rep-knak', 0.5, 0.1, { fart: 0.7 }], ['svep', 0.3, 0.2, { fart: 0.6 }]], annars: () => (brus(0.1, 700, 0.5), brus(0.5, 1200, 0.2, 0.1)), ton: () => [0, 1, 2, 3].forEach((k) => klang(skala(k - 6), 0.35, { styrka: 0.1, om: 0.05 + k * 0.1 })) }),
  avliften: () => ({ in: [['rep-knak', 0.4, 0, { fart: 1.2 }], ['svep', 0.36, 0, { fart: 0.9 }]], annars: () => brus(0.2, 1500, 0.3), ton: () => klart(0.1, 0, 0.1) }),
  // På väg upp: varje hinder som båda klarar är nästa ton i en liten trappa, och en miss är en mjuk duns.
  liftskutt: (_, liten) => ({ in: [['svep', 0.2, 0, { fart: liten ? 1.35 : 1.1 }]], annars: () => brus(0.12, 1800, 0.14), ton: () => sinus(liten ? 440 : 294, liten ? 698 : 466, 0.14, 0.09) }),
  liftduns: (_, liten) => ({ in: [['tass-sno', liten ? 0.36 : 0.5, 0, { fart: liten ? 1.15 : 0.85 }]], annars: () => brus(0.09, 900, 0.26), ton: () => pomf(liten ? 0.35 : 0.6) }),
  overgupp: (h) => ({ ton: () => [0, 2].forEach((k, i) => klang(skala(-5 + ((h.nr ?? 0) % 8) + k), 0.4, { styrka: 0.1, om: i * 0.07 })) }),
  undergren: (h) => ({ in: [['tass-lov', 0.2, 0, { fart: 1.2 }]], annars: () => brus(0.1, 2400, 0.14), ton: () => [0, 2].forEach((k, i) => klang(skala(-5 + ((h.nr ?? 0) % 8) + k), 0.4, { styrka: 0.1, om: i * 0.07 })) }),
  svangde: (h) => ({ in: [['svep', 0.24, 0, { fart: 1.05 }]], annars: () => brus(0.16, 1500, 0.16), ton: () => [0, 2, 4].forEach((k, i) => klang(skala(-5 + ((h.nr ?? 0) % 8) + k), 0.4, { styrka: 0.09, om: i * 0.06 })) }),
  guppar: (_, liten) => ({ in: [['studs', 0.42, 0, { fart: liten ? 1.2 : 0.9 }], ['tass-sno', 0.4, 0.03]], annars: () => brus(0.1, 800, 0.36), ton: () => sinus(262, 165, 0.18, 0.14) }),
  smack: (_, liten) => ({ in: [['tra-duns', 0.34, 0, { fart: 1.3 }], ['tass-lov', 0.4, 0.02, { fart: 0.9 }], ['snoras', 0.3, 0.1, { fart: 1.5, langd: 0.5 }]], annars: () => brus(0.2, 1200, 0.4), ton: () => sinus(liten ? 392 : 262, liten ? 220 : 147, 0.2, 0.14) }),
  stolpen: (_, liten) => ({ in: [['studs', 0.5, 0, { fart: 0.8 }], ['tra-duns', 0.36, 0, { fart: 1.1 }]], annars: () => brus(0.12, 700, 0.4), ton: () => sinus(liten ? 349 : 233, liten ? 175 : 117, 0.22, 0.15) }),
  vippar: () => ({ in: [['rep-knak', 0.34, 0, { fart: 1.25 }]], annars: () => brus(0.08, 1100, 0.2), ton: () => [0, 0.14].forEach((om) => tonen(330, 294, 0.12, { styrka: 0.07, om })) }),
  valter: () => ({ in: [['tra-duns', 0.5, 0, { fart: 0.9 }], ['snoras', 0.6, 0.05, { fart: 1.1 }], ['svep', 0.4, 0.2, { fart: 0.7 }]], annars: () => brus(0.5, 900, 0.5), ton: () => sinus(523, 131, 0.6, 0.16) }),
  nybygel: () => ({ in: [['tra-duns', 0.3, 0, { fart: 1.1 }], ['rep-knak', 0.3, 0.05]], annars: () => brus(0.08, 1000, 0.3), ton: () => [0, 2].forEach((k, i) => klang(skala(k - 6), 0.35, { styrka: 0.1, om: i * 0.09 })) }),
  // Sådant som bara är roligt.
  klocka: (h) => ({ ton: () => isklang((h.nr ?? 0) - 1, 0.15, 0, 1.5) }),
  ripa: () => ({ in: [['vingar', 0.5], ['vingar', 0.4, 0.3, { fart: 1.15 }], ['vingar', 0.28, 0.6, { fart: 1.2 }], ['tass-sno', 0.4, 0, { fart: 1.3 }]], annars: () => [0, 0.09, 0.18, 0.27, 0.36, 0.45].forEach((om) => brus(0.05, 1300, 0.26, om)), ton: ripan }),
  snoboll: () => ({ in: [['tass-sno', 0.42, 0, { fart: 1.1 }], ['svep', 0.26, 0.04]], annars: () => brus(0.12, 900, 0.3), ton: () => sinus(330, 520, 0.1, 0.1) }),
  snogubbe: () => ({ in: [['snoras', 0.6, 0, { fart: 1.1 }], ['plopp', 0.5, 0.05, { fart: 0.8 }]], annars: () => brus(0.4, 800, 0.5), ton: () => (pomf(1.2), [0, 2, 1, 3, 5].forEach((k, i) => klang(skala(k - 5), 0.26, { styrka: 0.13, om: 0.15 + i * 0.11 }))) }),
  moln: () => ({ in: [['svep', 0.2, 0, { fart: 0.55 }]], ton: () => [0, 1, 2, 4, 5].forEach((k, i) => skenklang(k - 4, 0.06, i * 0.24, 0.8, 0.1)) }),
  kana: () => ({ in: [['svep', 0.36, 0, { fart: 0.8 }]], annars: () => brus(0.3, 1500, 0.24), ton: () => (sinus(392, 880, 0.26, 0.16), sinus(880, 494, 0.5, 0.1, 0.26)) }),
};
/** Fjällripan skrattar när den flyger: ett skrovligt läte som går fortare och fortare. */
function ripan() {
  for (let i = 0, om = 0.1; i < 9; i++) {
    tonen(560 - i * 16, 420 - i * 12, 0.055, { typ: 'sawtooth', styrka: 0.045, om });
    om += 0.13 - i * 0.009;
  }
}

/** Ett av ljuden, när det är bilden och inte reglerna som säger till. `pan` är åt vilket sida det hörs, från -1 till 1. */
export const lat = (namn: string, pan = 0, nr?: number) => { const later = LJUD[namn]; if (later) spelaLater(later({ nr }, false), pan); };

/** Ett av fjällets ljud. Ljuden följer hundarna: det som händer till höger hörs till höger. */
export function fjallljud(vy: Varldsvy, h: Handelse) {
  const later = h.typ.startsWith('fjall:') ? LJUD[h.typ.slice(6)] : undefined;
  if (!later) return;
  const [a, o] = vy.v.hundar;
  spelaLater(later(h, h.hund !== undefined && h.hund === vy.v.med('skall')), (h.x - (a.x + o.x) / 2) / 12);
}

/** Det som hörs hela tiden: medar mot snön, is som glider, björnen som nosar, vajern som knakar, lavinen, elden, dropparna i tunneln och norrskenet över molnen. */
export class Fjallslingor {
  private steg = -1;
  private stilla = 9;
  private tid = 0;
  private nasta: Record<string, number> = {};
  private varv = 0;
  private hjul = 0;
  private kugg = 0;
  /** Sant högst en gång per så många sekunder. */
  private dags(vad: string, fran: number, till: number) {
    if (this.tid < (this.nasta[vad] ?? 0)) return false;
    this.nasta[vad] = this.tid + slumpa(fran, till);
    return true;
  }
  rita(vy: Varldsvy, dt: number) {
    const { v } = vy, f = v.egna as Fjallet, S = f.slade;
    // Står reglerna still är spelet pausat, och då är det tyst.
    this.stilla = v.stegNr === this.steg ? this.stilla + dt : 0;
    this.steg = v.stegNr;
    if (this.stilla > 0.15 || vy.film) return;
    this.tid += dt;
    const [a, o] = v.hundar, z = (a.z + o.z) / 2, N = INST.fjall;

    // Allt som glider delar på samma sus. Det som går fortast hörs.
    let sus = 0, fart = 1;
    const glider = (styrka: number, gang: number) => void (styrka > sus && ([sus, fart] = [styrka, gang]));
    if (S.lage === 'aker' && S.over <= 0) {
      const k = Math.min(1.3, S.fart / N.slade.fart), is = S.z < S.d.sjo[0] && S.z > S.d.sjo[1];
      glider(0.08 + k * (is ? 0.12 : 0.22), (is ? 1.35 : 0.72) + k * 0.35);
    }
    for (const q of f.kanor.nu) if (q) glider(0.16, 0.95 + q.fart * 0.03);
    for (const q of f.flackar.nu) if (q) glider(0.13, 1.4);
    for (const q of f.blank.pa) if (q && q.hall >= 0) glider(0.09 + q.fart * 0.006, 1.2 + q.fart * 0.03);
    for (const q of f.isen.block) glider(Math.min(1, Math.hypot(q.vx, q.vz) / N.is.fart) * 0.17, 1.5);
    // Snögubbens huvud mullrar över isen, och för varje varv slår luggen i.
    if (!f.kulan.lost && f.kulan.tid > 0) {
      const l = f.kulan.nu(), nara = 1 - Math.min(1, Math.max(0, Math.hypot((a.x + o.x) / 2 - l.x, z - l.z) - 3) / 14), hjul = Math.floor(l.vrid / (2 * Math.PI) + 0.5);
      glider(0.05 + 0.13 * nara, Math.abs(l.x) < f.kulan.d.platt ? 0.62 : 0.5);
      if (hjul !== this.hjul && nara > 0) spela('tra-knak', { styrka: 0.14 * nara, fart: 1.5, langd: 0.12, pan: l.x / 14 });
      this.hjul = hjul;
    }
    if (f.lift.lage === 'aker') glider(0.1, 0.9);
    if (f.rulle.lage === 'rullar') glider(0.12 + 0.02 * f.rulle.fart, 0.95 - 0.28 * (f.rulle.r - 0.8));
    if (f.gondolen.lage === 'aker') glider(0.14 + 0.02 * f.gondolen.farten, 0.6 + 0.04 * f.gondolen.farten);
    if (f.slunga.snurrar) glider(0.1 + (f.slunga.fart / N.slunga.max) * 0.18, 0.95 + (f.slunga.fart / N.slunga.max) * 0.55);
    glider(Math.min(1, Math.hypot(f.slunga.boll.vx, f.slunga.boll.vz) / 3) * 0.2, 0.55);
    runt('slade', sus, fart, 0.12);

    // Repet susar en gång för varje varv runt pålen.
    const varv = Math.floor(f.slunga.runt / (2 * Math.PI));
    if (f.slunga.snurrar && varv > this.varv) spela('svep', { styrka: 0.14 + 0.08 * varv, fart: 0.62 + varv * 0.1 }), klang(skala(varv - 4), 0.5, { styrka: 0.08 });
    this.varv = f.slunga.snurrar ? varv : 0;

    // Spärrhaken på vinschen klickar för var tredje kugg, och tonen går uppåt med den som hänger i repet. Slår veven bakåt smattrar den.
    const w = f.vinsch, kugg = Math.floor(w.inne / 0.17);
    if (kugg > this.kugg && w.fart > 0) {
      if (!spela('tra-knak', { styrka: 0.17, fart: 1.7 + (kugg % 2) * 0.12, langd: 0.1 })) brus(0.014, 2400, 0.24);
      klang(skala(Math.min(6, Math.floor(w.inne * 1.25)) - 9), 0.16, { styrka: 0.05 });
    } else if (kugg < this.kugg && w.slar) brus(0.012, 2800, 0.26);
    this.kugg = kugg;
    if (w.lage === 'hanger' && this.dags('repet', 1, 1.7)) spela('rep-knak', { styrka: 0.13, fart: slumpa(0.72, 0.9), pan: slumpa(-0.3, 0.1) });

    // Isbjörnen nosar för sig själv medan hon vaktar. Ju närmare man är, desto mer hörs hon.
    const B = f.bjornen, G = f.gondolen, langt = Math.hypot((a.x + o.x) / 2 - B.x, z - B.z);
    if (!B.lost && B.lage === 'vaktar' && langt < 20 && this.dags('bjorn', 2.4, 4.4)) spela('snus', { styrka: 0.26 * (1 - langt / 26), fart: slumpa(0.5, 0.6), pan: B.x / 14 });
    // Undrar hon brummar hon svagt, och är hon på jakt brummar hon högre. Ungen ropar på henne från sitt flak.
    if (!B.lost && langt < 24 && (B.lage === 'vaktar' ? Math.max(...B.marker) > 0.12 : B.lage === 'lockad') && this.dags('undrar', 2.2, 3.4)) spela('bjorn', { styrka: 0.2, fart: slumpa(1, 1.1), pan: B.x / 14 });
    if (!B.lost && B.lage === 'jagar' && this.dags('jagar', 1.1, 1.6)) spela('bjorn', { styrka: 0.5, fart: slumpa(0.95, 1.1), pan: B.x / 14 });
    const U = f.ungen;
    if (B.lost && !U.klar && U.unge.lage === 'flaket' && z < U.d.strand[0] + 12 && this.dags('ungen', 2.6, 4.2)) spela('bjorn', { styrka: 0.22, fart: slumpa(1.55, 1.75), pan: U.unge.x / 14 });
    if (B.lost && U.flak.fart > 0.3 && !U.klar) runt('porla', 0.12, 0.8, 0.2);
    // Vajern knakar medan gondolen hänger i den, och vindbyarna tar i.
    if ((G.lage === 'rullar' || G.lage === 'drar') && this.dags('vajern', 1.5, 2.8)) spela('rep-knak', { styrka: 0.12 + 0.03 * G.trasiga, fart: slumpa(0.5, 0.66), pan: slumpa(-0.2, 0.3) });
    if (G.by) runt('miljo-vind', 0.1 + 0.3 * Math.abs(G.vind()), 1.2, 0.25);

    if (S.lage === 'aker') {
      if (S.over <= 0 && this.dags('bjallror', 0.9, 1.5)) spela('bjallror', { styrka: 0.1 + 0.08 * (S.fart / N.slade.fart), slump: 0.08 });
      // Lavinen mullrar och studsar. Ju närmare den är, desto mer hörs den.
      const nara = 1 - Math.min(1, Math.max(0, (S.lavin - 3) / 14));
      if (nara > 0) {
        runt('fors', 0.1 + nara * 0.2, 0.42, 0.3);
        if (this.dags('lavin', 0.34, 0.7)) spela('sten-rullar', { styrka: 0.08 + nara * 0.14, fart: slumpa(0.5, 0.8), dovt: 900, pan: slumpa(-0.6, 0.6) });
      }
    }

    // Lavinen i backen: ett mullrande som växer ju närmare den kommer.
    const V = f.lavin;
    if (V.pagar) {
      const nara = 1 - Math.min(1, Math.max(0, (V.avst - N.lavin.narmast) / 16)), kvar = V.lage === 'stannar' ? 0.35 : V.lage === 'skakar' ? 0.25 : 1;
      runt('fors', (0.16 + nara * 0.24) * kvar, 0.4 + nara * 0.08, 0.3);
      if (this.dags('backen', 0.24, 0.55)) spela('sten-rullar', { styrka: (0.1 + nara * 0.18) * kvar, fart: slumpa(0.45, 0.75), dovt: 900, pan: slumpa(-0.6, 0.6) });
    }
    // Liftens maskin tuffar nere i dalen, och hjulen klickar när bygeln går under en mast.
    // Snön forsar ur kanonen, ljusare ju högre trycket är.
    f.kanon.stral.forEach((q, k) => { if (q > 0.1) runt('fors', 0.16 * q, 0.95 + f.kanon.tryck[k] * 0.35 + k * 0.1, 0.14); });
    if (f.lift.lage === 'aker') {
      const blas = Math.min(1, Math.abs(f.lift.vinden(f.lift.z - 2)));
      if (blas > 0.05) runt('miljo-vind', 0.12 + blas * 0.2, 1.1 + blas * 0.15, 0.25);
      runt('surr', 0.07, 0.62 + f.lift.fart * 0.02, 0.4);
      if (this.dags('liften', 0.34, 0.36)) klang(skala(-10 + (Math.floor(this.tid * 2.9) % 2) * 2), 0.12, { styrka: 0.045 });
    }

    // Vinden tar i och ger efter, som om den andades.
    if (storm.value > 0.01) runt('miljo-vind', 0.13 + storm.value * (0.14 + 0.035 * Math.sin(this.tid * 1.9)) + f.blast.byn * 0.14, 1 + f.blast.byn * 0.2 + storm.value * (0.16 + 0.1 * Math.sin(this.tid * 1.3)), 0.35);
    // I byarna visslar den, två toner upp och ner.
    if (storm.value > 0.5 && this.dags('by', 1.7, 2.9)) {
      const [lag, hog] = [[-5, -3], [-3, -2], [-4, -2]][Math.floor(slumpa(0, 3))].map((k) => skala(k)), pan = slumpa(-0.5, 0.5);
      spela('svep', { styrka: 0.13, fart: 0.42, pan });
      sinus(lag, hog, 0.6, 0.028 * storm.value, 0.1);
      sinus(hog, lag, 0.8, 0.022 * storm.value, 0.7);
    }

    // Elden sprakar.
    const eld = 1 - Math.min(1, Math.hypot((a.x + o.x) / 2 - ELDEN[0], z - ELDEN[2]) / 13);
    if (eld > 0 && this.dags('eld', 0.04, 0.24)) brus(slumpa(0.008, 0.03), slumpa(1500, 4600), 0.22 * eld);
    // Det droppar i tunneln, och varje droppe får ett eko.
    if (z < TUNNEL.fran && z > TUNNEL.till && this.dags('droppe', 1.2, 4)) {
      const hz = slumpa(900, 1500), pan = slumpa(-0.6, 0.6);
      for (const [om, s] of [[0, 1], [0.2, 0.4], [0.42, 0.16]]) if (!spela('plopp', { styrka: 0.1 * s, om, fart: hz / 700, pan, dovt: 2600 })) sinus(hz, hz * 1.5, 0.05, 0.05 * s, om);
    }
    // Norrskenet sjunger långsamt, två och två. Håller någon i det sjunger det tätare.
    const uppe = z < TUNNEL.till - 4 && z > -320 && storm.value < 0.4 && Math.min(a.y, o.y) > HOJD.R3 - 5, hallen = f.sken.bagar.some((q) => q.haller);
    if (uppe && this.dags('sken', hallen ? 1.3 : 2.6, hallen ? 1.7 : 3.6)) {
      const [k1, k2] = [[-10, -7], [-8, -5], [-6, -3], [-7, -4]][Math.floor(slumpa(0, 4))];
      skenklang(k1, hallen ? 0.05 : 0.034, 0, 3, 1.1);
      skenklang(k2, hallen ? 0.045 : 0.03, 0.3, 3, 1.2);
      if (hallen) skenklang(k2 + 5, 0.018, 0.6, 1.6, 0.5);
    }
  }
}
