import type { Block } from '../regler/bana';
import { BREDD } from './delar';

/**
 * Reven i kapitel 4: murarna tvärs över botten, klipporna längs sidorna och buketterna av koraller. Reglerna får sina kroppar härifrån och bilden sina former, så att de alltid stämmer överens.
 * En mur är brant på sidan som vetter mot kameran. Bakom krönet sluttar den ner som en bank, svagare än kamerans blick, så att inget någonsin står mellan kameran och hundarna när de har kommit över eller igenom.
 */
export interface Vall {
  id: string;
  /** Krönets mitt, framsidan, var banken börjar slutta och var den är nere vid sanden. */
  z: number;
  fram: number;
  kron: number;
  slut: number;
  topp: number;
  /** En kanjon rakt igenom, så här bred åt varje håll från mitten. Den är öppen uppåt hela vägen. */
  hal?: number;
  /** Där banken tar slut viker den undan från vägen i en mjuk båge, så här långt och så här brett. Annars blir den en vass kil. */
  utlopp: { langd: number; bredd: number };
  /** Ryggarna i ravinen, som ingen når upp på: så här mycket högre och lägre är krönet i bilden, som en rad knölar. */
  knolar?: number;
}
/** Så mycket banken sjunker per meter. Kameran ser 0,57 meter ner per meter, så allt under 0,55 syns hela vägen. */
export const LUT = 0.5;
/** lut är hur brant banken är. Bara där kameran är högre upp får den vara brantare än `LUT`. */
export const vallen = (id: string, z: number, topp: number, hal?: number, lut = LUT): Vall => ({ id, z, topp, hal, fram: z + 2, kron: z - 0.4, slut: z - 0.4 - topp / lut, utlopp: lut > LUT ? { langd: 2.2, bredd: 1.5 } : { langd: 4.6, bredd: 3 } });

const H = BREDD / 2;
/** Hur runt hörnet in mot en kanjon är. */
export const RUNDNING = 1.3;
export const mjuk = (v: number) => { const q = Math.max(0, Math.min(1, v)); return q * q * (3 - 2 * q); };
const slump = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

/** Murens framsida. Den går in i vikar och ut i uddar, men är rak i mitten och vid kanjonen, där något ska hända. Nere i ravinen är det trångt, och där buktar den mindre. */
export const framkant = (q: Vall, x: number) =>
  q.fram + mjuk((Math.abs(x) - (q.hal ?? 2.6) - RUNDNING - 0.3) / 3) * (q.knolar ? 0.6 * Math.sin(x * 0.45 + q.z) + 0.3 * Math.sin(x * 0.97 + q.z * 1.7) : 0.45 + 0.95 * Math.sin(x * 0.52 + q.z) + 0.4 * Math.sin(x * 1.03 + q.z * 1.7));
/** Var kanjonens sida är på det här djupet. Hörnet är runt, och det är slutet på banken också. */
export const kanjonkant = (q: Vall, z: number) => {
  const in_ = q.fram - z, t = 1 - Math.max(0, Math.min(1, (z - q.slut) / q.utlopp.langd));
  return q.hal! + (in_ < RUNDNING ? RUNDNING - Math.sqrt(Math.max(0, RUNDNING ** 2 - (RUNDNING - Math.max(0, in_)) ** 2)) : 0) + q.utlopp.bredd * (1 - Math.sqrt(1 - t * t));
};
/** Murens höjd i en punkt, eller null utanför den. */
export function vallhojd(q: Vall, x: number, z: number): number | null {
  if (z > framkant(q, x) || z < q.slut || (q.hal !== undefined && Math.abs(x) < kanjonkant(q, z))) return null;
  return z > q.kron ? q.topp : (q.topp * (z - q.slut)) / (q.kron - q.slut);
}
/** Hur högt botten är här, med murarna och deras banker. Klipporna längs sidorna är inte med. */
export const revhojd = (vallar: readonly Vall[], x: number, z: number) => Math.max(0, ...vallar.map((q) => vallhojd(q, x, z) ?? 0));

/** Klipporna längs sidorna. I ravinen går de ihop och blir höga, och vikarna är hål där något bor. */
export interface Sidor { fran: number; till: number; ravin?: [z0: number, z1: number]; /** Strömmens ränna: där går de ihop ännu mer, men de är inte lika höga. */ ranna?: [z0: number, z1: number]; vikar: { sida: -1 | 1; z: number; halv: number }[] }
/** Hur mycket ravin det är här, 0 till 1. */
export const iRavinen = (s: Sidor, z: number) => (s.ravin ? mjuk((s.ravin[0] + 4 - z) / 9) * mjuk((z - s.ravin[1] + 3) / 6) : 0);
const iRannan = (s: Sidor, z: number) => (s.ranna ? mjuk((s.ranna[0] + 5 - z) / 8) * mjuk((z - s.ranna[1] + 4) / 7) : 0);
/** Var klippan börjar, räknat från mitten. */
export function sidkant(s: Sidor, sida: -1 | 1, z: number) {
  // Där det är öppet går klippan ut och in i stora vikar, olika på de två sidorna.
  const oppen = 12.55 + 0.8 * Math.sin(z * 0.27 + sida * 1.7) + 0.35 * Math.sin(z * 0.66 + sida * 0.6), trang = 7.9 + 0.5 * Math.sin(z * 0.33 + sida * 2.1) + 0.25 * Math.sin(z * 0.71 + sida), vik = Math.max(0, ...s.vikar.map((q) => (q.sida === sida ? 1 - mjuk((Math.abs(z - q.z) - q.halv + 0.6) / 1.2) : 0)));
  // Rännan blir bredare i mjuka vikar, men aldrig smalare. Vid luckan i mitten är den som smalast.
  const rak = 5.9 + 0.3 * Math.sin(z * 0.37 + sida * 1.3) + 0.15 * Math.sin(z * 0.83 + sida) + 1.1 * Math.max(0, Math.sin(z * 0.2 + (sida > 0 ? 0.4 : 2.6))) ** 2;
  return oppen + (trang - oppen) * iRavinen(s, z) + (rak - oppen) * iRannan(s, z) + (H + 1.5 - oppen) * vik;
}
const sidvag = (s: Sidor, sida: -1 | 1, z: number) => {
  const lag = 3.1 + 1.15 * Math.sin(z * 0.19 + sida * 2.2) + 0.55 * Math.sin(z * 0.47 + sida), ute = mjuk((s.fran - 1 - z) / 4) * mjuk((z - s.till - 1) / 8);
  return (lag + (9.6 + 0.7 * Math.sin(z * 0.27 + sida) - lag) * iRavinen(s, z) + (4.7 + 0.8 * Math.sin(z * 0.23 + sida * 1.9) - lag) * iRannan(s, z)) * (0.15 + 0.85 * ute);
};
const BITEN = 3;
/** Hur hög den är. I ravinen är den så hög att ingen kommer över. Mellan bitarna är den rak, precis som kropparna. */
export function sidhojd(s: Sidor, sida: -1 | 1, z: number) {
  const n = Math.floor((s.fran - z) / BITEN), z0 = s.fran - n * BITEN, z1 = Math.max(s.till, z0 - BITEN), f = z0 === z1 ? 0 : Math.max(0, Math.min(1, (z0 - z) / (z0 - z1)));
  return sidvag(s, sida, z0) * (1 - f) + sidvag(s, sida, z1) * f;
}

const kub = (x0: number, x1: number, z0: number, z1: number, topp: number): Block => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, b: Math.abs(x1 - x0), d: z0 - z1, topp, h: topp + 0.6, typ: 'hylla' });
/** Kropparna till en mur: framsidan bit för bit längs kanten, krönet bakom den och banken. Hörnen in mot kanjonen är runda, som i bilden. */
export function vallkroppar(q: Vall): Block[] {
  const { fram, kron, slut, topp, hal } = q, ut: Block[] = [], hojd = (z: number) => (topp * (z - slut)) / (kron - slut), banken = (x0: number, x1: number, z0 = kron, z1 = slut): Block => ({ ...kub(x0, x1, z0, z1, hojd(z0)), slutt: hojd(z1) });
  const framsida = (x0: number, x1: number) => {
    const n = Math.ceil((x1 - x0) / (BITEN / 2)), l = (x1 - x0) / n;
    ut.push(kub(x0, x1, fram - 0.92, kron, topp));
    for (let i = 0; i < n; i++) {
      const a = x0 + i * l, b = a + l, za = framkant(q, a), zb = framkant(q, b), vrid = -Math.atan2(zb - za, l), d = (Math.min(za, zb) - kron) * Math.cos(vrid);
      ut.push({ x: (a + b) / 2 - (Math.sin(vrid) * d) / 2, z: (za + zb) / 2 - (Math.cos(vrid) * d) / 2, b: l / Math.cos(vrid) + 0.1, d, topp, h: topp + 0.6, typ: 'hylla', vrid });
    }
  };
  if (hal === undefined) framsida(-H - 1, H + 1), ut.push(banken(-H - 1, H + 1));
  else for (const s of [-1, 1] as const) {
    const inre = s * (hal + RUNDNING), ytter = s * (H + 1);
    framsida(Math.min(inre, ytter), Math.max(inre, ytter));
    ut.push(kub(s * hal, ytter, fram - RUNDNING, kron, topp), { ...kub(inre - RUNDNING, inre + RUNDNING, fram, fram - 2 * RUNDNING, topp), rund: true }, banken(s * hal, ytter, kron, slut + q.utlopp.langd));
    // Slutet av banken viker undan från vägen, skiva för skiva.
    const kvar = [1, 0.674, 0.457, 0.304, 0.196, 0.109, 0.043, 0].map((v) => v * q.utlopp.langd);
    for (let i = 1; i < kvar.length; i++) ut.push(banken(s * (kanjonkant(q, slut + (kvar[i - 1] + kvar[i]) / 2) - 0.06), ytter, slut + kvar[i - 1], slut + kvar[i]));
  }
  return ut;
}
/** Klipporna längs sidorna, bit för bit. Varje bit är vriden så att framsidan följer kanten. */
export function sidkroppar(s: Sidor): Block[] {
  const ut: Block[] = [];
  for (const sida of [-1, 1] as const) for (let z0 = s.fran; z0 > s.till + 0.1; z0 -= BITEN) {
    const z1 = Math.max(s.till, z0 - BITEN), a = sidkant(s, sida, z0), b = sidkant(s, sida, z1), vrid = sida * Math.atan2(a - b, z0 - z1), B = 6, topp = sidhojd(s, sida, z0), slutt = sidhojd(s, sida, z1);
    ut.push({ x: sida * ((a + b) / 2 + (B / 2) * Math.cos(vrid)), z: (z0 + z1) / 2 - ((sida * B) / 2) * Math.sin(vrid), b: B, d: (z0 - z1) / Math.cos(vrid) + 0.12, topp, slutt, h: Math.max(topp, slutt) + 0.6, typ: 'hylla', vrid });
  }
  return ut;
}

/** En bukett koraller. Kroppen är lika hög som den största korallen, så att ingen kan stå i den. */
export interface Bukett extends Block { slag: 'bukett'; n: number }
/** Buketterna: längs klipporna, vid murarnas fot och på bankerna. fri(x, z) är sant där det ska vara tomt. */
export function buketter(vallar: readonly Vall[], s: Sidor, fri: (x: number, z: number) => boolean): Bukett[] {
  const ut: Bukett[] = [];
  // Aldrig inne i klippan längs sidan.
  const satt = (x: number, z: number, y: number, r: number, h: number, n: number) => { if (!fri(x, z) && Math.abs(x) < sidkant(s, x < 0 ? -1 : 1, z) - r * 0.45 && !ut.some((q) => Math.hypot(q.x - x, q.z - z) < q.b / 2 + r + 0.5)) ut.push({ x, z, topp: y + h, h: h + 0.3, b: 2 * r, d: 2 * r, typ: 'hylla', rund: true, slag: 'bukett', n }); };
  // Vid murarnas fot, i vikarna där framsidan går in, och på bankerna långt ut åt sidorna.
  vallar.forEach((q, i) => {
    for (const sida of [-1, 1]) {
      for (let k = 0; k < 3; k++) { const n = i * 20 + k + (sida > 0 ? 10 : 0), x = sida * ((q.hal ?? 3) + 2.4 + k * 2.7 + slump(n, 1) * 0.9), r = 0.62 + slump(n, 2) * 0.28; satt(x, framkant(q, x) + r * 0.75, 0, r, 1 + slump(n, 3) * 0.8, n); }
      for (let k = 0; k < 4; k++) { const n = 200 + i * 20 + k + (sida > 0 ? 10 : 0), x = sida * (7.4 + slump(n, 1) * 3.8), z = q.kron + 1.1 - k * 3.6 - slump(n, 4) * 1.2, r = 0.45 + slump(n, 2) * 0.2; satt(x, z, vallhojd(q, x, z) ?? 0, r, 0.5 + 0.35 * slump(n, 3) * Math.min(1, k * 0.5), n); }
    }
  });
  // Längs klipporna, tätare där inget annat händer.
  for (const sida of [-1, 1] as const) for (let z = s.fran - 6, k = 0; z > s.till + 6; z -= 5.2 + slump(k, 7) * 2.6, k++) {
    const n = 400 + k * 2 + (sida > 0 ? 1 : 0), zz = z - slump(n, 5) * 2 - (sida > 0 ? 2.4 : 0), r = 0.7 + slump(n, 2) * 0.35;
    if (revhojd(vallar, sida * 11, zz) || revhojd(vallar, sida * 11, zz + 1.6) || revhojd(vallar, sida * 11, zz - 1.6)) continue;
    satt(sida * (sidkant(s, sida, zz) - r * 0.7), zz, 0, r, 1.1 + slump(n, 3) * 0.8, n);
  }
  return ut;
}
