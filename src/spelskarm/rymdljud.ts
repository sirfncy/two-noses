import type { Handelse } from '../regler/varld';
import { spelaLater, type Later } from './handelseljud';
import { runt, spela } from './inspelat';
import { brus, ljud, tonen } from './ljud';

/** Ljuden på månen. Allt som slår i något hörs dovt, som genom en kudde, och allt som lyser låter som små klockor. */
type Typ = Handelse['typ'];
/** En klocka av ljus: en ren ton och två svaga övertoner som dör ut snabbare. */
const klocka = (hz: number, styrka: number, om = 0, langd = 0.9) => {
  tonen(hz, hz, langd, { typ: 'sine', styrka, om, ren: true });
  tonen(hz * 2.76, hz * 2.75, langd * 0.45, { typ: 'sine', styrka: styrka * 0.22, om, ren: true });
  tonen(hz * 5.4, hz * 5.38, langd * 0.2, { typ: 'sine', styrka: styrka * 0.09, om, ren: true });
};
const klockor = (hz: number[], styrka: number, om = 0, mellan = 0.1, langd = 0.9) => hz.forEach((q, i) => klocka(q, styrka, om + i * mellan, langd));
const glid = (fran: number, till: number, langd: number, styrka: number, om = 0) => tonen(fran, till, langd, { typ: 'sine', styrka, om });
/** En mjuk duns i stoftet. */
const mjukduns = (styrka: number, om = 0) => (glid(112, 46, 0.26, styrka, om), spela('grus', { styrka: styrka * 0.55, dovt: 620, langd: 0.35, om }) || brus(0.18, 420, styrka * 0.6, om));
/** Stjärnans röst: en rund ton som glider, med lite andning i. Den ligger lite olika högt varje gång, men övertonen följer alltid med. */
const rost = (toner: [fran: number, till: number, langd: number][], styrka: number, om = 0) => {
  let t = om;
  const v = 0.97 + Math.random() * 0.06;
  for (const [a, b, l] of toner) (tonen(a * v, b * v, l, { typ: 'triangle', styrka, om: t, ren: true }), tonen(a * 2 * v, b * 2 * v, l, { typ: 'sine', styrka: styrka * 0.35, om: t, ren: true }), (t += l * 0.86));
};
/** Melodin hem: E, G, A, G, E, D och till sist C. Stenarna som lyser spelar den först, och sedan sakerna i ringen. */
export const MELODI = [659.3, 784, 880, 784, 659.3, 587.3, 523.3];

/** Stenarna på hoppbanan spelar skalan uppåt, C-dur utan de halva stegen. */
const HOPPTON = [392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5, 1318.5];

const LATER: Partial<Record<Typ, (liten: boolean, nr: number) => Later>> = {
  // ---------- Hundarna ----------
  skall: (liten) => ({ in: [[liten ? 'skall-liten' : 'skall-stor', 0.62, 0, { dovt: 980 }]], annars: () => ljud.skall(liten, 0, 0.5) }),
  // Tar den stora tag i något skjuter svansen ut med ett mjukt sus. Annars skäller den.
  klibb: (liten, nr) => (nr ? { in: [['svep', 0.3, 0, { fart: 0.8, dovt: 2200 }]], annars: () => brus(0.18, 1200, 0.2), ton: () => glid(240, 560, 0.22, 0.12, 0.08) } : { in: [[liten ? 'skall-liten' : 'skall-stor', 0.62, 0, { dovt: 980 }]], annars: () => ljud.skall(liten, 0, 0.5) }),
  duns: () => ({ ton: () => mjukduns(0.17) }),
  // I rymden svarar ingen. Ylet ekar bort, två gånger till och allt svagare.
  'rymd:ylar': () => ({ in: [['yl-liten', 0.55, 0, { nr: 0 }], ['yl-stor', 0.55, 0.12, { nr: 0 }], ['yl-liten', 0.13, 0.95, { nr: 0, dovt: 1300 }], ['yl-stor', 0.13, 1.07, { nr: 0, dovt: 1000 }], ['yl-liten', 0.05, 1.9, { nr: 0, dovt: 800 }]], annars: () => (ljud.yl(620), ljud.yl(410, 0.12)) }),

  // ---------- Skallet som syns ----------
  'rymd:ring': () => ({ in: [['svep', 0.1, 0.02, { fart: 1.4, dovt: 2600 }]], ton: () => (glid(523, 784, 0.34, 0.075), glid(1046, 1568, 0.3, 0.022, 0.02)) }),
  'rymd:studs': (_, nr) => ({ in: [['sten-duns', 0.24, 0, { dovt: 900 }]], ton: () => klocka([523.3, 659.3, 784, 1046.5][Math.min(3, Math.max(0, nr - 1))], 0.15, 0, 0.8) }),
  'rymd:glider': () => ({ in: [['svep', 0.2, 0, { fart: 1.1, dovt: 2400 }]], ton: () => (glid(520, 880, 0.4, 0.09), klocka(784, 0.08, 0.05)) }),
  'rymd:forsvann': () => ({ in: [['svep', 0.1, 0, { fart: 1.4 }]], ton: () => glid(620, 420, 0.3, 0.05) }),
  'rymd:lykta': () => ({ in: [['glitter', 0.24]], ton: () => klockor([523.3, 659.3, 784, 987.8], 0.15, 0, 0.09, 1.2) }),

  // ---------- Stenarna och svansen av stjärnstoft ----------
  'rymd:paplats': () => ({ in: [['sten-duns', 0.5, 0, { dovt: 700 }]], ton: () => (glid(120, 52, 0.24, 0.3), klockor([392, 523.3], 0.13, 0.06, 0.1, 0.7)) }),
  'rymd:tar': () => ({ in: [['svep', 0.18, 0, { fart: 1.2, dovt: 2600 }]], ton: () => klocka(1318.5, 0.055, 0.03, 0.5) }),
  'rymd:rycker': () => ({ in: [['studs', 0.22, 0, { fart: 0.8, dovt: 900 }]], ton: () => (glid(330, 440, 0.12, 0.11), glid(440, 262, 0.26, 0.1, 0.12)) }),
  'rymd:svansen': () => ({ in: [['svep', 0.5, 0, { fart: 0.55 }], ['glitter', 0.24, 0.1]], ton: () => (glid(196, 784, 0.9, 0.12), klockor([523.3, 587.3, 659.3, 784, 880, 1046.5], 0.08, 0.1, 0.12, 0.7)) }),
  'rymd:landar': () => ({ ton: () => mjukduns(0.34) }),
  'rymd:singlar': () => ({ in: [['svep', 0.24, 0, { fart: 0.5, dovt: 1600 }]], ton: () => glid(880, 233, 1.15, 0.085) }),
  'rymd:stoft': () => ({ ton: () => mjukduns(0.26) }),
  'rymd:virvel': () => ({ in: [['svep', 0.34, 0, { fart: 0.5 }], ['glitter', 0.1, 0.2]], ton: () => (glid(196, 660, 0.95, 0.1), glid(294, 990, 0.95, 0.03)) }),
  'rymd:uppe': () => ({ ton: () => (mjukduns(0.16), klocka(784, 0.07, 0.02, 0.5)) }),

  // ---------- Allt smått som bor här ----------
  'rymd:dyker': (_, nr) => ({ in: [['plopp', 0.34, 0, { fart: 0.8 }]], ton: () => glid(1150 + nr * 110, 480 + nr * 50, 0.15, 0.1) }),
  'rymd:blas': () => ({ in: [['svep', 0.5, 0, { fart: 0.45 }], ['anga', 0.42, 0.03, { fart: 0.7, dovt: 1900 }]], annars: () => brus(0.3, 900, 0.3), ton: () => (brus(1.1, 520, 0.34, 0.04), glid(98, 330, 0.55, 0.16)) }),
  'rymd:lyfts': () => ({ in: [['svep', 0.22, 0, { fart: 0.5 }]], ton: () => glid(262, 620, 0.6, 0.1) }),
  'rymd:nafs': () => ({ in: [['klafs', 0.16, 0.05]], ton: () => ljud.mums() }),
  'rymd:manskara': () => ({ in: [['glitter', 0.26, 0.05]], ton: () => klockor([523.3, 659.3, 784, 1046.5], 0.17, 0.05, 0.12, 1.1) }),
  'rymd:boll': () => ({ in: [['studs', 0.3, 0, { fart: 0.9, dovt: 1400 }]], ton: () => glid(294, 494, 0.4, 0.12) }),
  'rymd:bollduns': () => ({ in: [['studs', 0.2, 0, { fart: 0.7, dovt: 700 }]], ton: () => glid(170, 88, 0.24, 0.24) }),

  // ---------- Månlandaren ----------
  'rymd:trappa': (_, nr) => ({ in: [['gnissel', 0.05, 0, { fart: 1.5, dovt: 2400, langd: 0.12 }], ['tass-jord', 0.24, 0, { dovt: 1500 }]], ton: () => klocka([392, 440, 523.3, 587.3][Math.min(3, Math.max(0, nr - 1))], 0.05, 0, 0.35) }),
  'rymd:inne': () => ({ in: [['tra-duns', 0.2, 0, { dovt: 900 }]], ton: () => (glid(98, 131, 0.9, 0.16), klockor([523.3, 659.3], 0.07, 0.12, 0.14, 0.7)) }),
  // En ton för varje lampa, allt ljusare. När alla lyser klingar den femte.
  'rymd:lampa': (_, nr) => ({ in: [['glitter', nr > 4 ? 0.16 : 0.05]], ton: () => klocka([392, 440, 523.3, 659.3, 784][Math.min(4, Math.max(0, nr - 1))], nr > 4 ? 0.15 : 0.09, 0, nr > 4 ? 1 : 0.45) }),
  'rymd:blip': () => ({ in: [['studs', 0.12, 0, { fart: 0.7, dovt: 800 }]], ton: () => (tonen(330, 330, 0.12, { typ: 'triangle', styrka: 0.13 }), tonen(262, 247, 0.26, { typ: 'triangle', styrka: 0.13, om: 0.14 })) }),
  // Svaret: signalen far iväg, och högt där ute svarar någon.
  'rymd:kontakt': (_, nr) => ({ in: [['glitter', 0.24], ['svep', 0.3, 0, { fart: 0.7 }]], ton: () => (glid(523, 1046, 0.5, 0.09), klockor([[523.3, 659.3, 784], [587.3, 784, 880], [659.3, 784, 987.8, 1046.5]][Math.min(2, Math.max(0, nr - 1))], 0.15, 0.1, 0.13, 1.2), klockor([1046.5, 1318.5], 0.045, 0.95, 0.16, 0.7)) }),
  'rymd:landarvaken': () => ({ in: [['anga', 0.3, 0, { fart: 0.7, dovt: 1600 }], ['motor-start', 0.16, 0.1, { fart: 0.7, dovt: 900 }]], annars: () => brus(0.6, 500, 0.2), ton: () => (glid(65, 131, 1.6, 0.22), klockor([261.6, 329.6, 392, 523.3, 659.3], 0.11, 0.2, 0.12, 1.4)) }),
  'rymd:ramp': () => ({ in: [['gnissel', 0.2, 0, { fart: 0.6, dovt: 1600 }]], ton: () => glid(220, 110, 0.7, 0.08) }),
  'rymd:rampduns': () => ({ in: [['sten-duns', 0.5, 0, { dovt: 640 }]], ton: () => mjukduns(0.3) }),

  // ---------- Månbilen och dalen ----------
  'rymd:bilut': () => ({ in: [['motor-start', 0.2, 0, { fart: 1.25, dovt: 1400 }], ['hydraulik', 0.14, 0.1, { dovt: 1500 }]], annars: () => brus(0.4, 700, 0.12), ton: () => klockor([659.3, 784], 0.07, 0.4, 0.14, 0.4) }),
  // Ett hjul i taget, sedan plattan, pallen och antennen.
  'rymd:bilfalls': () => ({ in: [['spak', 0.24, 0, { fart: 0.9 }], ['spak', 0.24, 0.12, { fart: 0.95 }], ['spak', 0.24, 0.24, { fart: 1 }], ['spak', 0.24, 0.36, { fart: 1.05 }], ['lucka', 0.2, 0.6, { fart: 1.3, dovt: 2200 }], ['studs', 0.22, 0.86], ['klick', 0.26, 1.06]], ton: () => klockor([261.6, 293.7, 329.6, 392], 0.08, 0.02, 0.12, 0.5) }),
  'rymd:bilframme': () => ({ in: [['tuta', 0.12, 0, { fart: 1.5, dovt: 1900, langd: 0.12 }], ['tuta', 0.14, 0.2, { fart: 1.5, dovt: 1900, langd: 0.22 }]], ton: () => (tonen(523.3, 523.3, 0.12, { typ: 'triangle', styrka: 0.12 }), tonen(659.3, 659.3, 0.24, { typ: 'triangle', styrka: 0.12, om: 0.2 })) }),
  'rymd:bilstart': () => ({ in: [['motor-start', 0.26, 0, { fart: 1.05, dovt: 1500 }], ['grus', 0.2, 0.3, { dovt: 900 }]], annars: () => brus(0.6, 520, 0.16), ton: () => (glid(98, 196, 0.8, 0.14), klockor([392, 523.3, 659.3], 0.1, 0.1, 0.11, 0.8)) }),
  'rymd:bilslir': () => ({ in: [['grus', 0.24, 0, { fart: 1.2, dovt: 1600, langd: 0.3 }]], annars: () => brus(0.25, 900, 0.14) }),
  // Lamporna: en trappa av toner, och den fjärde säger nu.
  'rymd:billjus': (_, nr) => ({ in: [['klick', nr > 3 ? 0.14 : 0.08, 0, { fart: 0.9 + nr * 0.12 }]], ton: () => klocka([392, 523.3, 659.3, 1046.5][Math.min(3, Math.max(0, nr - 1))], nr > 3 ? 0.2 : 0.11, 0, nr > 3 ? 1 : 0.45) }),
  'rymd:bilhopp': () => ({ in: [['anga', 0.2, 0, { fart: 1.4, dovt: 2600, langd: 0.25 }]], annars: () => brus(0.2, 1400, 0.14), ton: () => glid(262, 392, 0.22, 0.1) }),
  'rymd:raketer': (_, nr) => ({ in: [['raket-start', 0.34, 0, { fart: 1.25, dovt: 2400, langd: 0.8 }], ['svep', 0.3, 0, { fart: 0.7 }]], annars: () => brus(0.7, 800, 0.3), ton: () => (glid(196, 588, 0.7, 0.14), klockor([[392, 523.3, 659.3], [440, 587.3, 698.5], [493.9, 587.3, 784], [523.3, 659.3, 784]][(nr - 1 + 4) % 4], 0.12, 0.05, 0.09, 1)) }),
  'rymd:storhopp': () => ({ in: [['raket-start', 0.6, 0, { fart: 0.95, dovt: 2600, langd: 1.6 }], ['svep', 0.5, 0, { fart: 0.42 }], ['glitter', 0.24, 0.3]], annars: () => brus(1.3, 600, 0.4), ton: () => (ljud.mullra(1.1, 0.4), glid(131, 784, 1.5, 0.15), klockor([261.6, 392, 523.3, 659.3, 784, 1046.5], 0.14, 0.08, 0.1, 1.5)) }),
  'rymd:stjarnring': (_, nr) => ({ in: [['glitter', 0.3]], ton: () => klockor([[523.3, 659.3, 784], [587.3, 698.5, 880], [659.3, 784, 987.8], [784, 987.8, 1174.7], [880, 1046.5, 1318.5], [1046.5, 1318.5, 1568]][Math.min(5, Math.max(0, nr - 1))], 0.14, 0, 0.07, 1) }),
  'rymd:allaringar': () => ({ in: [['glitter', 0.3, 0.2]], ton: () => klockor([523.3, 659.3, 784, 1046.5, 1318.5], 0.14, 0.24, 0.09, 1.4) }),
  // Rakt på alla hjulen klingar det till. Snett skramlar det.
  'rymd:bilduns': (_, nr) => ({ in: [['sten-duns', nr ? 0.22 : 0.4, 0, { dovt: 620 }], ['studs', 0.16, 0.02, { fart: 0.62, dovt: 900 }], ...(nr ? [] : [['skaka', 0.2, 0.04, { fart: 1.2, dovt: 1800, langd: 0.4 }] as [string, number, number, object]])], ton: () => (mjukduns(nr ? 0.26 : 0.4), nr > 1 && klockor([523.3, 784], 0.12, 0.03, 0.08, 0.7)) }),
  'rymd:bilgrop': () => ({ in: [['skal-duns', 0.24, 0, { fart: 0.7, dovt: 1200 }]], ton: () => (glid(294, 147, 0.4, 0.12), mjukduns(0.3, 0.05)) }),
  'rymd:bilkrock': () => ({ in: [['skal-duns', 0.4, 0, { fart: 0.8 }], ['skaka', 0.22, 0.05, { langd: 0.6, dovt: 2000 }]], ton: () => (glid(196, 392, 0.16, 0.14), glid(392, 233, 0.34, 0.12, 0.16)) }),
  // En vissling som sjunker medan stenen faller, och så smällen.
  'rymd:faller': (_, nr) => ({ in: [['svep', 0.12, 0.2, { fart: 0.36, dovt: 1500 }]], ton: () => glid(1480 - (nr % 3) * 150, 392, 1.25, 0.04) }),
  'rymd:nedslag': () => ({ in: [['sten-duns', 0.55, 0, { fart: 0.7, dovt: 820 }], ['sten-rullar', 0.16, 0.12, { dovt: 1100, langd: 0.8 }]], annars: () => brus(0.4, 320, 0.4), ton: () => (glid(98, 41, 0.5, 0.36), ljud.mullra(0.6, 0.3)) }),
  'rymd:jatten': () => ({ in: [['sten-duns', 0.9, 0, { fart: 0.5, dovt: 640 }], ['jordras', 0.5, 0.1, { fart: 0.8, dovt: 1300 }]], annars: () => brus(1.2, 260, 0.6), ton: () => (glid(82, 33, 1.1, 0.5), ljud.mullra(1.8, 0.7)) }),
  'rymd:rampupp': () => ({ in: [['sten-rullar', 0.44, 0, { fart: 0.62, dovt: 900 }], ['jordras', 0.3, 0.1, { fart: 1.1, dovt: 1500 }]], annars: () => brus(0.9, 420, 0.4), ton: () => (glid(65, 196, 1, 0.24), klockor([261.6, 392, 523.3], 0.1, 0.55, 0.12, 1.1)) }),
  // Solcellen lossnar, rullar iväg som ett mynt och skallrar allt fortare tills den ligger.
  'rymd:plattan': () => ({ in: [['skal-duns', 0.3, 0, { fart: 1.3 }], ['lucka', 0.16, 0.6, { fart: 1.5, dovt: 2400 }]], ton: () => { for (let i = 0; i < 9; i++) klocka(1175 - (i % 2) * 90, 0.05 - i * 0.003, 1.95 + 0.46 * (1 - 0.82 ** i), 0.18); } }),
  'rymd:bilslut': () => ({ in: [['sten-duns', 0.5, 0, { dovt: 560 }], ['skaka', 0.3, 0, { langd: 0.8, dovt: 1800 }], ['gnissel', 0.12, 0.5, { fart: 0.8, dovt: 1800 }]], ton: () => (mjukduns(0.34), tonen(330, 247, 0.5, { typ: 'triangle', styrka: 0.1, om: 0.55 })) }),
  'rymd:ramlar': (liten) => ({ in: [['svep', 0.24, 0, { fart: liten ? 1.1 : 0.8, dovt: 2000 }]], ton: () => glid(liten ? 622 : 415, liten ? 311 : 208, 0.6, 0.1) }),

  // Stenregnet till fots: taket, ungarna och jättestenen. Taket klingar högre för varje unge som är i säkerhet.
  'rymd:lyfterlock': () => ({ in: [['skal-duns', 0.24, 0, { fart: 1.3 }], ['svep', 0.4, 0.12, { fart: 0.55 }], ['lucka', 0.2, 0.66, { fart: 1.4, dovt: 2200 }]], ton: () => glid(131, 330, 0.8, 0.14) }),
  'rymd:lockuppe': () => ({ in: [['klick', 0.2, 0, { fart: 0.8 }], ['studs', 0.16, 0.03, { fart: 0.8, dovt: 1200 }]], ton: () => klockor([392, 523.3, 659.3], 0.14, 0, 0.08, 0.9) }),
  'rymd:gong': (_, nr) => ({ in: [['skal-duns', nr > 2 ? 0.62 : 0.4, 0, { fart: nr > 2 ? 0.55 : 0.85 }], ['studs', nr > 2 ? 0.4 : 0.26, 0.02, { fart: nr > 2 ? 0.55 : 0.8, dovt: 1200 }]], ton: () => {
    const hz = [196, 220, 261.6, 293.7, 329.6, 392][Math.min(5, Math.max(0, nr))], stort = nr > 2;
    klocka(hz, 0.24, 0, stort ? 2.2 : 1.3);
    klocka(hz * 2.01, 0.1, 0, stort ? 1.4 : 0.8);
    glid(hz / 2, hz / 2.6, stort ? 0.9 : 0.4, stort ? 0.34 : 0.2);
    if (stort) glid(147, 587, 0.5, 0.15, 0.3);
  } }),
  'rymd:platt': () => ({ in: [['skal-duns', 0.46, 0, { fart: 0.62, dovt: 1300 }], ['gnissel', 0.16, 0.1, { fart: 0.7, dovt: 1500 }]], ton: () => (glid(196, 82, 0.42, 0.24), tonen(147, 196, 0.5, { typ: 'triangle', styrka: 0.1, om: 0.75 })) }),
  'rymd:tarimot': () => ({ in: [['sten-duns', 0.2, 0, { fart: 1.3, dovt: 1300 }]], ton: () => klocka(294, 0.07, 0, 0.3) }),
  'rymd:sliter': () => ({ in: [['svep', 0.3, 0, { fart: 1.25 }], ['studs', 0.24, 0.02, { fart: 0.85 }]], ton: () => glid(220, 659, 0.42, 0.13) }),
  'rymd:tappstuds': (liten) => ({ in: [['studs', 0.36, 0, { fart: liten ? 1.05 : 0.75 }]], ton: () => glid(liten ? 262 : 196, liten ? 659 : 523, 0.24, 0.14) }),
  'rymd:studsmatta': () => ({ in: [['studs', 0.42, 0, { fart: 0.8 }]], ton: () => (glid(196, 523, 0.26, 0.17), klocka(784, 0.08, 0.05, 0.5)) }),
  'rymd:bonk': () => ({ in: [['studs', 0.2, 0, { fart: 1.3, dovt: 1500 }]], ton: () => klocka(440, 0.1, 0, 0.25) }),
  'rymd:gravfram': (_, nr) => ({ in: [['grus', 0.3, 0, { fart: 1 + nr * 0.1, dovt: 1800, langd: 0.22 }], ['sten-duns', 0.14, 0.03, { fart: 1.5, dovt: 1500 }]], annars: () => brus(0.16, 900, 0.18), ton: () => klocka([392, 440, 523.3][Math.min(2, Math.max(0, nr - 1))], 0.08, 0, 0.3) }),
  'rymd:unge': (_, nr) => ({ in: [['plopp', 0.3, 0, { fart: 1.3 }]], ton: () => rost([[659 + nr * 60, 988 + nr * 60, 0.12], [988 + nr * 60, 880 + nr * 60, 0.14]], 0.13) }),
  'rymd:raddad': (_, nr) => ({ in: [['glitter', 0.26]], ton: () => (klockor([[523.3, 659.3, 784], [587.3, 784, 880], [659.3, 784, 1046.5, 1318.5]][Math.min(2, Math.max(0, nr - 1))], 0.17, 0, 0.09, 1.1), rost([[880, 1175, 0.14]], 0.09, 0.2)) }),
  'rymd:ungeflyr': () => ({ in: [['studs', 0.22, 0, { fart: 1.3 }], ['studs', 0.16, 0.5, { fart: 1.4 }]], ton: () => rost([[1175, 660, 0.3], [660, 880, 0.14]], 0.12) }),
  'rymd:kastas': (liten) => ({ in: [['svep', 0.4, 0, { fart: liten ? 0.9 : 0.65 }]], ton: () => (glid(liten ? 392 : 262, liten ? 988 : 659, 0.5, 0.13), glid(liten ? 988 : 659, liten ? 330 : 220, 0.55, 0.09, 0.5)) }),
  'rymd:rumpan': () => ({ in: [['tass-sand', 0.3, 0, { fart: 0.7, dovt: 1100 }]], ton: () => (mjukduns(0.3), klockor([784, 659.3, 784, 587.3], 0.05, 0.12, 0.11, 0.3)) }),
  'rymd:jattekommer': () => ({ in: [['jordras', 0.24, 0, { fart: 0.7, dovt: 700 }], ['svep', 0.3, 0.4, { fart: 0.3, dovt: 900 }]], annars: () => brus(1.8, 240, 0.4), ton: () => (glid(880, 98, 2.9, 0.09), glid(65, 49, 2.6, 0.22), ljud.mullra(2.6, 0.3)) }),
  'rymd:ivag': (_, nr) => ({ in: [['svep', 0.6, 0, { fart: 0.6 }], ['sten-duns', 0.24, 0, { dovt: 1100 }]], ton: () => (glid(196, 784, 0.42, 0.18), klocka([523.3, 587.3, 659.3][Math.min(2, Math.max(0, nr))], 0.16, 0, 0.7)) }),
  'rymd:felhall': () => ({ in: [['svep', 0.3, 0, { fart: 0.9, dovt: 1800 }], ['studs', 0.2, 0.1, { fart: 0.6, dovt: 900 }]], ton: () => (glid(392, 262, 0.3, 0.12), glid(262, 233, 0.24, 0.1, 0.26)) }),
  'rymd:spricka': (_, nr) => ({ in: [['sten-duns', 0.8, 0, { fart: 0.55, dovt: 760 }], ['is-knak', 0.34, 0.04, { fart: 0.6, dovt: 1500 }], ['sten-rullar', 0.24, 0.2, { fart: 0.8, dovt: 1000, langd: 1.1 }]], annars: () => brus(0.7, 300, 0.5), ton: () => (glid(98, 36, 0.8, 0.42), ljud.mullra(1.1, 0.5), klockor([[392, 523.3], [440, 587.3, 698.5], [523.3, 659.3, 784]][Math.min(2, Math.max(0, nr - 1))], 0.13, 0.2, 0.1, 1.2)) }),
  'rymd:jatteduns': () => ({ in: [['sten-duns', 0.7, 0, { fart: 0.5, dovt: 640 }]], annars: () => brus(0.6, 260, 0.5), ton: () => (glid(90, 36, 0.8, 0.42), ljud.mullra(0.9, 0.4)) }),
  'rymd:klyvs': () => ({ in: [['sten-duns', 0.95, 0, { fart: 0.45, dovt: 700 }], ['is-knak', 0.5, 0.02, { fart: 0.5, dovt: 1700 }], ['jordras', 0.6, 0.08, { fart: 0.75, dovt: 1500 }], ['glitter', 0.3, 0.7]], annars: () => brus(1.6, 280, 0.6), ton: () => (glid(82, 30, 1.4, 0.5), ljud.mullra(2.2, 0.75), klockor([261.6, 392, 523.3, 659.3, 784, 1046.5], 0.15, 0.7, 0.11, 1.8)) }),

  // ---------- Hoppbanan ----------
  'rymd:hopplandar': (liten) => ({ in: [['sten-duns', liten ? 0.16 : 0.3, 0, { fart: liten ? 1.35 : 0.9, dovt: 1000 }]], ton: () => mjukduns(liten ? 0.1 : 0.2) }),
  // En ton för varje sten som tänds, hela vägen upp. Den sista är stranden på andra sidan.
  'rymd:hoppton': (_, nr) => ({ in: [['glitter', nr > 7 ? 0.3 : 0.14]], ton: () => { const hz = HOPPTON[Math.min(8, Math.max(0, nr))]; klocka(hz, 0.19, 0, 1.2); klocka(hz / 2, 0.07, 0.04, 0.9); if (nr > 7) klockor([523.3, 659.3, 784, 1046.5], 0.13, 0.1, 0.09, 1.5); } }),
  'rymd:ivagnen': () => ({ in: [['skal-duns', 0.24, 0, { fart: 1.1, dovt: 1600 }], ['lucka', 0.12, 0.05, { fart: 1.5, dovt: 1800 }]], ton: () => (mjukduns(0.2), klockor([392, 523.3], 0.08, 0.1, 0.1, 0.5)) }),
  'rymd:vagnrull': (_, nr) => ({ in: [['spak', 0.16, 0, { fart: 0.85 }], ['sten-rullar', 0.2, 0.05, { fart: 1.5, dovt: 1300, langd: 1 }], ['gnissel', 0.05, 0.1, { fart: 1.3, dovt: 1800, langd: 0.7 }]], annars: () => brus(0.9, 520, 0.14), ton: () => glid(131, 196 + (nr % 4) * 16, 0.9, 0.09) }),
  'rymd:vagnstopp': () => ({ in: [['klick', 0.16, 0, { fart: 0.8 }], ['lucka', 0.08, 0.02, { fart: 1.7, dovt: 1500 }]], ton: () => klocka(392, 0.05, 0, 0.35) }),
  'rymd:vagnhopp': (liten) => ({ in: [['studs', 0.2, 0, { fart: 0.9, dovt: 1400 }]], ton: () => glid(liten ? 330 : 220, liten ? 523 : 349, 0.26, 0.1) }),
  'rymd:vagnduns': () => ({ in: [['skal-duns', 0.24, 0, { fart: 0.9, dovt: 1300 }], ['studs', 0.12, 0.03, { fart: 0.7, dovt: 900 }]], ton: () => glid(165, 98, 0.2, 0.16) }),
  // Svansen snor sig runt stenen: ett rep som spänns, och en ton som säger att den bär.
  'rymd:stenfangad': () => ({ in: [['svep', 0.3, 0, { fart: 0.9, dovt: 2200 }], ['rep-knak', 0.2, 0.14, { fart: 0.9, dovt: 2600 }]], ton: () => (glid(262, 523, 0.24, 0.1), klockor([392, 587.3], 0.11, 0.2, 0.07, 0.8)) }),
  'rymd:stenslapps': () => ({ in: [['svep', 0.14, 0, { fart: 1.2, dovt: 2000 }]], ton: () => glid(392, 262, 0.26, 0.06) }),
  'rymd:svansmiss': () => ({ in: [['svep', 0.26, 0, { fart: 1.2, dovt: 2000 }]], ton: () => (glid(440, 294, 0.24, 0.09), glid(294, 262, 0.16, 0.07, 0.26)) }),
  'rymd:stenvinglar': () => ({ in: [['skaka', 0.14, 0, { fart: 1.2, dovt: 1400, langd: 0.4 }]], annars: () => brus(0.3, 600, 0.1), ton: () => [0, 1, 2].forEach((i) => glid(262 - i * 16, 294 - i * 16, 0.11, 0.08, i * 0.13)) }),
  'rymd:stenkastar': (liten) => ({ in: [['svep', 0.4, 0, { fart: liten ? 1 : 0.8 }], ['studs', 0.2, 0, { fart: 1.1, dovt: 1500 }]], ton: () => (glid(330, 880, 0.3, 0.12), glid(880, 262, 0.6, 0.08, 0.3)) }),
  'rymd:ralsstuds': () => ({ in: [['skal-duns', 0.24, 0, { fart: 1.4, dovt: 1700 }], ['studs', 0.16, 0.02, { fart: 1.2, dovt: 1500 }]], ton: () => glid(294, 440, 0.16, 0.1) }),
  // Kåda är för tung: stenen suckar och sjunker, och bär hem honom.
  'rymd:stentung': () => ({ in: [['sten-rullar', 0.26, 0, { fart: 0.6, dovt: 700, langd: 0.9 }]], annars: () => brus(0.7, 320, 0.2), ton: () => (glid(196, 98, 0.7, 0.15), glid(98, 165, 0.7, 0.1, 0.8)) }),
  'rymd:hoppklar': () => ({ in: [['glitter', 0.3], ['klick', 0.14, 0, { fart: 0.7 }]], ton: () => klockor([392, 523.3, 659.3, 784, 1046.5], 0.14, 0, 0.1, 1.4) }),

  // ---------- Den lilla planeten ----------
  'rymd:kliver': () => ({ in: [['svep', 0.22, 0, { fart: 0.9, dovt: 1800 }]], ton: () => glid(294, 494, 0.36, 0.08) }),
  'rymd:pa': (liten) => ({ in: [['sten-duns', 0.24, 0, { dovt: 620 }]], ton: () => klocka(liten ? 659.3 : 440, 0.09, 0.02, 0.5) }),
  'rymd:svavar': () => ({ in: [['glitter', 0.14, 0.2]], ton: () => (glid(98, 147, 1.7, 0.17), glid(196, 294, 1.7, 0.07), klockor([392, 493.9, 587.3], 0.07, 0.25, 0.22, 1.1)) }),
  'rymd:tand': (_, nr) => ({ in: [['glitter', 0.24]], ton: () => klockor([[392, 523.3, 659.3], [440, 587.3, 698.5], [523.3, 659.3, 784, 1046.5]][Math.min(2, Math.max(0, nr - 1))], 0.16, 0, 0.1, 1.2) }),
  'rymd:vander': () => ({ in: [['sten-rullar', 0.32, 0, { fart: 0.8, dovt: 480 }]], annars: () => brus(0.9, 220, 0.4), ton: () => glid(82, 123, 1.1, 0.2) }),

  // ---------- Krafterna ----------
  // Stenen är tung: allt glider nedåt. Stoftet är lätt: allt glittrar uppåt.
  'rymd:tyngd': () => ({ in: [['sten-duns', 0.5, 0, { fart: 0.6, dovt: 700 }]], ton: () => (glid(196, 65, 0.6, 0.24), glid(98, 49, 0.8, 0.14, 0.1)) }),
  'rymd:laddas': () => ({ in: [['glitter', 0.3], ['tass-sand', 0.24, 0, { fart: 0.9, dovt: 1600 }]], ton: () => klockor([523.3, 659.3, 784, 1046.5, 1318.5], 0.1, 0.05, 0.07, 0.8) }),
  'rymd:slocknar': () => ({ in: [['svep', 0.12, 0, { fart: 0.8, dovt: 1800 }]], ton: () => glid(523, 262, 0.4, 0.07) }),
  'rymd:skuttar': () => ({ in: [['svep', 0.2, 0, { fart: 1 }]], ton: () => glid(165, 330, 0.3, 0.12) }),
  'rymd:stampar': () => ({ in: [['sten-duns', 0.9, 0, { fart: 0.5, dovt: 640 }], ['jordras', 0.3, 0.05, { fart: 0.9, dovt: 1200 }]], annars: () => brus(0.7, 280, 0.5), ton: () => (glid(110, 36, 0.7, 0.42), ljud.mullra(0.6, 0.34)) }),
  'rymd:lattstamp': () => ({ in: [['studs', 0.24, 0, { fart: 0.9, dovt: 900 }]], ton: () => glid(220, 165, 0.18, 0.12) }),
  'rymd:uppskjuten': () => ({ in: [['svep', 0.55, 0, { fart: 0.7 }]], ton: () => (glid(262, 1046, 0.7, 0.15), klocka(1046.5, 0.08, 0.6, 0.8)) }),
  'rymd:komet': (liten) => ({ in: [['svep', 0.6, 0, { fart: 0.55 }], ['glitter', 0.3, 0.05]], ton: () => (glid(liten ? 330 : 220, liten ? 1318 : 880, 0.6, 0.16), glid(liten ? 165 : 110, liten ? 659 : 440, 0.6, 0.08)) }),
  'rymd:skalspricker': () => ({ in: [['is-knak', 0.6, 0, { fart: 0.9 }], ['glitter', 0.34, 0.05]], annars: () => brus(0.3, 2400, 0.3), ton: () => klockor([1318.5, 1046.5, 1568, 880], 0.13, 0, 0.05, 0.7) }),
  'rymd:skallaker': () => ({ in: [['glitter', 0.12, 0, { fart: 0.7 }]], ton: () => (glid(784, 392, 0.4, 0.08), klocka(392, 0.07, 0.35, 0.5)) }),
  'rymd:fyrstjarna': (_, nr) => ({ in: [['glitter', 0.3]], ton: () => klockor([[523.3, 784], [659.3, 987.8], [784, 1046.5, 1318.5]][Math.min(2, Math.max(0, nr - 1))], 0.17, 0, 0.08, 1.2) }),
  'rymd:fyren': () => ({ in: [['glitter', 0.34, 0.1], ['svep', 0.4, 0, { fart: 0.5 }]], ton: () => klockor([392, 523.3, 659.3, 784, 1046.5], 0.14, 0.15, 0.1, 1.5) }),

  // ---------- Bandet av ljus och tefatet ----------
  'rymd:hakar': () => ({ in: [['klafs', 0.18]], ton: () => (glid(262, 392, 0.2, 0.1), klocka(784, 0.07, 0.08, 0.5)) }),
  'rymd:over': () => ({ ton: () => (mjukduns(0.17), klocka(659.3, 0.06, 0, 0.5)) }),
  // En sträng som spänns och en som slaknar.
  'rymd:spand': () => ({ in: [['rep-knak', 0.2, 0, { fart: 0.8, dovt: 3000 }]], ton: () => (tonen(196, 392, 0.24, { typ: 'triangle', styrka: 0.17 }), glid(392, 392, 0.8, 0.1, 0.2), klocka(784, 0.08, 0.2, 0.8)) }),
  'rymd:slak': () => ({ in: [['rep-knak', 0.13, 0, { fart: 0.6, dovt: 2000 }]], ton: () => tonen(392, 165, 0.42, { typ: 'triangle', styrka: 0.13 }) }),
  'rymd:bron': () => ({ in: [['glitter', 0.24]], ton: () => klockor([392, 523.3, 659.3, 784], 0.15, 0, 0.09, 1.1) }),
  'rymd:lattar': () => ({ in: [['svep', 0.26, 0, { fart: 0.5 }]], ton: () => (glid(98, 220, 0.9, 0.18), glid(196, 440, 0.9, 0.06)) }),
  'rymd:rekyl': () => ({ in: [['svep', 0.36, 0, { fart: 0.8 }]], ton: () => glid(220, 440, 0.34, 0.13) }),
  // Ingen håller i, och Echo far av bakåt på baken.
  'rymd:snubblar': () => ({ in: [['svep', 0.24, 0, { fart: 1.1, dovt: 1800 }]], ton: () => (glid(560, 262, 0.34, 0.12), glid(262, 311, 0.12, 0.09, 0.4), glid(311, 262, 0.14, 0.08, 0.52)) }),

  // ---------- Stjärnan ----------
  'rymd:hmpf': () => ({ in: [['snus', 0.4, 0.1, { fart: 0.5, dovt: 1500 }]], ton: () => (rost([[208, 156, 0.24]], 0.15), brus(0.16, 1300, 0.13, 0.16)) }),
  'rymd:vaknar': (_, nr) => ({
    in: [['glitter', 0.2 + nr * 0.05, 0.05]],
    ton: () => (rost([[[196, 233, 0.4]], [[196, 294, 0.32], [294, 262, 0.36]], [[262, 523, 0.36], [523, 494, 0.5]]][Math.min(2, Math.max(0, nr - 1))] as [number, number, number][], 0.13, 0.12), klockor([[392, 493.9], [392, 523.3, 659.3], [523.3, 659.3, 784, 1046.5, 1318.5]][Math.min(2, Math.max(0, nr - 1))], 0.15, 0, 0.1, 1.3)),
  }),
  'rymd:stiger': () => ({ in: [['glitter', 0.3, 0.2], ['glitter', 0.26, 0.9], ['svep', 0.55, 0.1, { fart: 0.42 }]], ton: () => (ljud.mullra(1.5, 0.42), glid(131, 523, 1.9, 0.15), glid(196, 784, 1.9, 0.06), rost([[330, 494, 0.4], [494, 659, 0.6]], 0.1, 0.5)) }),
  'rymd:lyfter': () => ({ in: [['svep', 0.6, 0, { fart: 0.5 }]], ton: () => (rost([[392, 659, 0.3], [659, 587, 0.5]], 0.11), klockor([392, 523.3, 659.3, 784, 1046.5], 0.12, 0.05, 0.09, 1)) }),
  // Ringarna under stjärnan klättrar uppåt i skalan, en för varje, och den sista är ett helt ackord.
  'rymd:fardring': (_, nr) => ({ in: [['glitter', nr > 4 ? 0.3 : 0.2], ['svep', 0.22, 0, { fart: 0.7 + nr * 0.06, dovt: 2400 }]], ton: () => { const hz = [523.3, 587.3, 659.3, 784, 880, 1046.5][Math.min(5, Math.max(0, nr))]; klocka(hz, 0.18, 0, 1.1); klocka(hz * 1.5, 0.06, 0.05, 0.8); if (nr > 4) klockor([523.3, 659.3, 784, 1046.5], 0.11, 0.08, 0.07, 1.4); } }),
  'rymd:stenupp': () => ({ in: [['sten-rullar', 0.22, 0, { fart: 0.7, dovt: 620, langd: 0.6 }]], ton: () => (glid(165, 330, 0.6, 0.1), klocka(1046.5, 0.035, 0.3, 0.5)) }),

  // ---------- Doften av hemma ----------
  // Någon är ledsen: en lång utandning genom nosen.
  'rymd:suck': () => ({ in: [['snus', 0.2, 0, { fart: 0.6, dovt: 2000, langd: 0.3 }], ['anga', 0.26, 0.28, { fart: 0.75, dovt: 1100 }]], annars: () => (brus(0.34, 1700, 0.09), brus(0.8, 760, 0.2, 0.26)), ton: () => (glid(262, 165, 0.75, 0.085, 0.3)) }),
  'rymd:tass': () => ({ in: [['tass-jord', 0.3, 0, { dovt: 900 }]], ton: () => (glid(196, 196, 1.5, 0.075, 0.1), glid(261.6, 261.6, 1.6, 0.075, 0.35), glid(329.6, 329.6, 1.8, 0.07, 0.6)) }),
  'rymd:kassen': () => ({ in: [['glitter', 0.12]], ton: () => klockor([523.3, 784], 0.07, 0.1, 0.16, 0.9) }),
  'rymd:upp': () => ({ in: [['plopp', 0.32, 0, { fart: 0.75 }]], ton: () => glid(330, 523, 0.4, 0.06, 0.04) }),
  // Varje sak tänder sin plats med en ton, och under den ligger en lägre som gör den varm.
  'rymd:ton': (_, nr) => ({ ton: () => { const hz = MELODI[nr % 7]; klocka(hz, 0.24, 0, 1.6); tonen(hz / 2, hz / 2, 1.3, { typ: 'triangle', styrka: 0.1, ren: true }); if (nr % 7 === 6) klockor([261.6, 329.6, 392], 0.1, 0, 0.04, 2); } }),
  // Den som har lagt alla sina saker har fyllt sin halva av mitten.
  'rymd:halvan': (liten) => ({ in: [['glitter', 0.14, 0, { fart: liten ? 1.1 : 0.85 }]], ton: () => klockor(liten ? [659.3, 880, 1046.5] : [392, 523.3, 659.3], 0.1, 0, 0.09, 1.1) }),
  'rymd:doften': () => ({ in: [['glitter', 0.2, 0.1]], ton: () => [261.6, 329.6, 392, 523.3, 659.3].forEach((hz, i) => (tonen(hz, hz, 2.6, { typ: 'sine', styrka: 0.09, om: i * 0.12, ren: true }), tonen(hz, hz * 1.004, 2.4, { typ: 'triangle', styrka: 0.035, om: i * 0.12, ren: true }))) }),
};

/** Spelar upp en händelse på månens sätt. Svarar falskt när den ska låta som i de andra kapitlen. */
export function rymdljud(h: Handelse, liten: boolean, sida: number) {
  const f = LATER[h.typ];
  if (f) spelaLater(f(liten, h.nr ?? 0), sida);
  return !!f;
}

/** Tassarna trycker ner stoftet: mjuka, dova steg. */
export const manstass = (liten: boolean, styrka: number) => void spela('tass-sand', { styrka: (liten ? 0.13 : 0.19) * styrka, fart: liten ? 0.95 : 0.76, dovt: liten ? 1700 : 1200, slump: 0.12 });

let nynnTid = 1.6, nynnNr = 0, sista = 0;
/**
 * Medan stjärnan flyger nynnar den på melodin hem, samma som stenarna och sakerna spelar sedan. Svansen susar varje gång den gungar förbi längst ner.
 * `phi` är hur långt ut svansen har gungat och `om` hur fort.
 */
export function flykten(dt: number, phi: number, om: number) {
  if (Math.sign(phi) !== sista) {
    if (sista && Math.abs(om) > 0.35) spela('svep', { styrka: Math.min(0.24, 0.08 + Math.abs(om) * 0.08), fart: 0.5, dovt: 1700, slump: 0.1, pan: Math.sign(om) * 0.3 });
    sista = Math.sign(phi);
  }
  if ((nynnTid -= dt) > 0) return;
  const hz = MELODI[nynnNr] / 2;
  tonen(hz * 0.97, hz, 0.62, { typ: 'triangle', styrka: 0.075, ren: true });
  tonen(hz * 1.94, hz * 2, 0.55, { typ: 'sine', styrka: 0.026, om: 0.02, ren: true });
  nynnTid = nynnNr === 6 ? 3.4 : 0.66;
  nynnNr = (nynnNr + 1) % 7;
}
/** Bron av stjärnor tänds, en stjärna i taget, ljusare och ljusare. */
export const brostjarna = (nr: number) => klocka([523.3, 587.3, 659.3, 784, 880][nr % 5] * 2 ** Math.min(2, Math.floor(nr / 5)) * 0.5, 0.1, 0, 1.1);

/** Månbilen surrar, ljusare ju fortare den går och nästan tyst i luften. */
export const bilsurr = (fart: number, luft: boolean) => void runt('surr', (0.045 + 0.05 * fart) * (luft ? 0.45 : 1), 0.62 + 0.62 * fart + (luft ? 0.16 : 0), 0.14);

let snarkTid = 0;
/** Den stora stjärnan snarkar mjukt medan den sover: in, en liten vissling, och ut. `nara` är 0 till 1. */
export function snark(dt: number, nara: number) {
  if (nara < 0.05) return void (snarkTid = Math.min(snarkTid, 1));
  if ((snarkTid -= dt) > 0) return;
  snarkTid = 3.9;
  const riktig = spela('snark', { styrka: 0.3 * nara, fart: 0.74, dovt: 900 }), s = riktig ? 0.45 : 1;
  tonen(104, 131, 0.9, { typ: 'triangle', styrka: 0.1 * nara * s });
  if (!riktig) brus(0.9, 300, 0.14 * nara, 0.05);
  tonen(880, 1175, 0.5, { typ: 'sine', styrka: 0.014 * nara, om: riktig ? 1.6 : 1.15 });
  tonen(131, 98, 1, { typ: 'triangle', styrka: 0.075 * nara * s, om: riktig ? 2 : 1.3 });
}
