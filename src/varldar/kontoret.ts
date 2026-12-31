import { tomBana, type Block, type Godis, type Mal, type Moment } from '../regler/bana';
import { kontoret as laget, kontoretsRegler } from '../regler/kontoret';
import { MUR, SPAKEN } from '../regler/kontor/rorpost';
import { BRADA, LADMUR } from '../regler/kontor/dominon';
import { BLACK } from '../regler/kontor/blacket';
import { BAND, JALUSI, SPARREN } from '../regler/kontor/jalusin';
import { ARKIV, KASSAN, LUCKAN } from '../regler/kontor/kopian';
import { DORR } from '../regler/kontor/dorren';
import { FLAKT } from '../regler/kontor/flakten';
import { HALLEN, leden, REMSOR } from '../regler/kontor/flygning';
import { KORG, NISCH, TRAVE } from '../regler/kontor/gomt';
import { ARK, PAPPER, PARMARNA } from '../regler/kontor/halslag';
import { HJUL } from '../regler/kontor/hamstern';
import { HISS } from '../regler/kontor/hissen';
import { KOPPAR, KRANEN, MASKINEN, SJON } from '../regler/kontor/kaffet';
import { SPARR } from '../regler/kontor/kortet';
import { GLIPOR } from '../regler/kontor/lampor';
import { OSTEN } from '../regler/kontor/musen';
import { BUREN, GLAS, GLASDORR, LURAR, RABATTER, SLUSS } from '../regler/kontor/papegojan';
import { HAVET, SKRIVARE } from '../regler/kontor/papper';
import { GANGEN, JORDEN, LADDARE, VAGEN, VAGGAR } from '../regler/kontor/roboten';
import { banhojden, RACET, racleden } from '../regler/kontor/stolsracet';
import { CHEFEN, GOLVET, UTGANG } from '../regler/kontor/kattkropp';
import { ENTER, GROPEN, MELLANSLAG } from '../regler/kontor/tangenterna';
import { SISTA, YLPLATS } from '../regler/kontor/trappan';
import type { HundLage, Varld } from '../regler/varld';
import { blomvag, BREDD, mark, over, rad, vid } from './delar';

/**
 * Kapitel 10: Kontoret, finalen. Allt de har lärt sig, i ett kontor sett med hundögon.
 * Entrén och receptionen, kontorslandskapet med sju minnen, glashissen och till sist den stora dörren. Reglerna ligger i `src/regler/kontoret.ts`.
 */
const H = BREDD / 2;
/** En vägg tvärs över hela kontoret, med öppningar. */
const vagg = (z: number, d: number, ...oppningar: [fran: number, till: number][]): Block[] => {
  const ut: Block[] = [];
  let x = -H;
  for (const [a, b] of [...oppningar, [H, H] as [number, number]]) {
    if (a > x) ut.push({ x: (x + a) / 2, topp: 5, z, b: a - x, h: 5.5, d, typ: 'mur' });
    x = b;
  }
  return ut;
};
const osynlig = (x: number, z: number, b: number, d: number, topp = 5): Block => ({ x, topp, z, b, h: topp + 0.5, d, typ: 'osynlig' });
/** Soffan står med ryggen mot fönstren. Bara den lilla får plats under den. */
export const SOFFA = { x: -12.4, z: -27.8, b: 2.8, d: 6.4, under: 1, topp: 2.5 } as const;
export const DISK = { x: 9, z: -22.6, b: 7, d: 3, topp: 2.3 } as const;
/** Det som står i rummen och går att springa in i. Bilden ritar sakerna på samma platser. De runda har bredden tvärs över. */
const mobel = (x: number, z: number, b: number, d: number, topp: number): Block => osynlig(x, z, b, d, topp), rund = (x: number, z: number, b: number, topp = 3): Block => ({ ...osynlig(x, z, b, b, topp), rund: true });
export const MOBLER = {
  bil: { ...mobel(-10.2, 1.4, 6.8, 3.4, 3.1), vrid: -0.1 }, trad: rund(11.7, -6.6, 2.1, 4), tradV: rund(-11.6, -11.6, 2.1, 4),
  vaxt1: rund(-12.7, -18.3, 1.9), vaxt2: rund(12.7, -18.6, 1.8), vaxt3: rund(-12.3, -36.2, 1.9), vaxt4: rund(12.9, -38.8, 1.7), lampa: rund(-13, -32.2, 1.3, 4), ost: rund(OSTEN.x, OSTEN.z, OSTEN.r * 2, 1.7), ladaV: mobel(-9.2, -43.05, 7.6, 1.2, 1.4), ladaH: mobel(9.2, -43.05, 7.6, 1.2, 1.4),
  lur0: rund(LURAR[0].x, LURAR[0].z, 1.7, 2.6), lur1: rund(LURAR[1].x, LURAR[1].z, 1.7, 2.6), lur2: rund(LURAR[2].x, LURAR[2].z, 1.7, 2.6),
  tavla: mobel(9.2, -91.2, 5.6, 0.5, 5), vaxt7: rund(-12.3, -88.2, 2), vaxt8: rund(12.9, -86.4, 1.7), vaxt9: rund(-12.6, -107.6, 1.9), vaxt10: rund(12.9, -106.9, 1.6),
  skrivareV: mobel(-4.05, -185.2, 2.7, 1.7, 1.35), skrivareH: mobel(3.65, -185.2, 1.9, 1.7, 1.35), fikabord: rund(11.3, -183.4, 3.6, 2.4), godisautomat: mobel(-12, -183.6, 3, 2.4, 5), stall: rund(6.6, -184.7, 0.9, 1),
  snogubbe: rund(-9.6, -206.6, 2.3), topp1: rund(-12.5, -198.3, 2.5), topp2: rund(12.3, -204.6, 2.7), topp3: rund(12.6, -198, 2.1), remsor: { ...rund(REMSOR.x, REMSOR.z, REMSOR.r * 2, REMSOR.topp), typ: 'osynlig' }, forstorare: mobel(-5.8, -332.8, 2.8, 2.2, 3.4),
  kruka1: rund(-12.2, -347.1, 2.1), kruka2: rund(12.5, -336.9, 2.1),
  bokstapel: rund(10.6, -379.1, 2.6, 2.1), glob: rund(-11.6, -467.5, 2.3, 3), lador: mobel(12.2, -973.7, 2.8, 2.2, 2.6), palm: rund(-11.4, -983.4, 2, 1.4),
  kaffemaskin: mobel(MASKINEN.x, MASKINEN.z, MASKINEN.b, MASKINEN.d, MASKINEN.h), kopp: rund(KOPPAR[0].x, KOPPAR[0].z, 1, 0.5), kranfot: rund(KRANEN.x, KRANEN.z, 0.7, 1.5),
  automat: mobel(-7.4, -172.7, 2.5, 2.2, 5), spak: rund(SPAKEN.x, SPAKEN.z, 0.8, 1),
  hamster: mobel(HJUL.x, HJUL.z - 0.1, 3.9, 2.1, 4.2), traveV: mobel(-9, -115.8, 10, 4.6, 3.4), traveH: mobel(9, -115.8, 10, 4.6, 2.7),
} satisfies Record<string, Block>;
/** De låga bänkarna längs väggarna i salen, på var sin sida om glasväggen: sidan, var de börjar och slutar, och antalet delar. */
export const BANKAR = [{ s: -1, z0: -47.4, z1: -58.7, n: 3 }, { s: 1, z0: -47.4, z1: -58.7, n: 3 }, { s: -1, z0: -59.3, z1: -76.3, n: 4 }, { s: 1, z0: -59.3, z1: -70.05, n: 3 }] as const;
/** Dammen i ljusgården, med krukorna mitt i. */
export const DAMM = { z0: -93.5, z1: -105.3 } as const;

const block: Block[] = [
  // En vattenskål per stycke mark, och inget pussel mellan skålen och början av stycket.
  mark(10, GLASDORR.z), mark(GLASDORR.z, DAMM.z0), mark(DAMM.z1, -139.6), mark(-139.6, SJON.z0), mark(SJON.z1, HAVET.z0), mark(HAVET.z1, HALLEN.z0), mark(HALLEN.z1, HISS.z - HISS.d), mark(HISS.z - HISS.d, YLPLATS.kant), mark(YLPLATS.kant, VAGGAR[2].z), mark(VAGGAR[2].z, BLACK.z0), mark(BLACK.z1, SPARREN.z - 1), mark(SPARREN.z - 1, GROPEN.z0), mark(GROPEN.z1, RACET.start), mark(RACET.start, RACET.mal), mark(RACET.mal, CHEFEN.z0), mark(CHEFEN.z0, UTGANG.z - 6),
  ...Object.values(MOBLER),
  // 1. Fasaden, disken, soffan, spärrarna och glasväggen.
  ...vagg(DORR.z, 0.6, [-2.95, 2.95]),
  osynlig(DISK.x, DISK.z, DISK.b, DISK.d, DISK.topp),
  { x: SOFFA.x, topp: SOFFA.under, z: SOFFA.z, b: SOFFA.b, h: SOFFA.under + 0.5, d: SOFFA.d, typ: 'hal' }, { x: SOFFA.x, topp: SOFFA.topp, z: SOFFA.z, b: SOFFA.b, h: SOFFA.topp - SOFFA.under, d: SOFFA.d, typ: 'osynlig' },
  ...vagg(SPARR.z, 0.5, [-SPARR.bredd / 2, SPARR.bredd / 2]),
  ...vagg(GLAS.z, 0.4, [GLAS.x - GLAS.b / 2, GLAS.x + GLAS.b / 2]), ...vagg(GLASDORR.z, 0.5, [-GLASDORR.bredd / 2, GLASDORR.bredd / 2]),
  ...BANKAR.map((q) => osynlig(q.s * 13.3, (q.z0 + q.z1) / 2, 1.5, q.z0 - q.z1, q.s < 0 ? 1 : 1.35)),
  // Slussen av glas, rabatterna på båda sidor om den, och buren som sticker ut över kanten.
  ...[-1, 1].map((s) => osynlig(s * (SLUSS.b / 2 + 0.15), (SLUSS.z0 + SLUSS.z1) / 2, 0.3, SLUSS.z0 - SLUSS.z1)), ...RABATTER.map((q) => osynlig((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, q.x1 - q.x0, q.z0 - q.z1, 2.4)),
  ...[[-SLUSS.b / 2, SLUSS.x - SLUSS.dorr / 2], [SLUSS.x + SLUSS.dorr / 2, SLUSS.b / 2]].map(([a, b]) => osynlig((a + b) / 2, SLUSS.z0, b - a, 0.4)),
  { x: BUREN.x, topp: BUREN.y + BUREN.h, z: BUREN.z, b: BUREN.r * 2, h: BUREN.h, d: BUREN.r * 2, typ: 'osynlig', rund: true },
  // 2. Pappren, hurtsarna under bordet, arkivlådorna, skrivaren och väggen med fläkten.
  ...[-1, 1].flatMap((s) => PARMARNA.z.map((z) => osynlig(s * PARMARNA.x, z, PARMARNA.b, PARMARNA.d, 2.6))),
  ...ARK.z.flatMap((z) => vagg(z, 0.4, [-ARK.b / 2, ARK.b / 2])), ...vagg(PAPPER.z, 0.5, [-PAPPER.b / 2, PAPPER.b / 2]),
  ...GLIPOR.flatMap((q) => vagg(q.z, 1.95, [q.x - q.b / 2, q.x + q.b / 2])),
  ...vagg(MUR.z, MUR.d),
  { x: SKRIVARE.x, topp: SKRIVARE.h, z: SKRIVARE.z, b: SKRIVARE.b, h: SKRIVARE.h + 0.5, d: SKRIVARE.d, typ: 'hylla' },
  ...vagg(FLAKT.z, 1, [-FLAKT.halv, FLAKT.halv]),
  // 3. Nischen bakom persiennen, kopiatorn och glashissen.
  { x: NISCH.x, topp: NISCH.topp, z: NISCH.z, b: NISCH.b, h: NISCH.topp + 0.5, d: NISCH.d, typ: 'hylla' }, osynlig(NISCH.x, NISCH.z + NISCH.d / 2 + 0.15, NISCH.b, 0.3), osynlig(NISCH.x, NISCH.z - NISCH.d / 2 - 0.15, NISCH.b, 0.3),
  osynlig(9.8, -342.4, 3.6, 2.8, 1.15),
  // Väggen av arkivskåp, med luckan och den låga glasgången på ena sidan och kassaskåpet i öppningen på den andra.
  ...[[-BREDD / 2, LUCKAN.x - LUCKAN.b / 2], [LUCKAN.x + LUCKAN.b / 2, KASSAN.x - KASSAN.b / 2 - 0.1], [KASSAN.x + KASSAN.b / 2 + 0.1, BREDD / 2]].map(([a, b]) => osynlig((a + b) / 2, ARKIV.z, b - a, ARKIV.d, ARKIV.h)),
  { x: LUCKAN.x, topp: LUCKAN.tak, z: ARKIV.z, b: LUCKAN.b, h: LUCKAN.tak + 0.4, d: ARKIV.d, typ: 'hal' }, { x: LUCKAN.x, topp: ARKIV.h, z: ARKIV.z, b: LUCKAN.b, h: ARKIV.h - LUCKAN.tak, d: ARKIV.d, typ: 'osynlig' },
  ...[-1, 1].map((s) => osynlig(LUCKAN.x + s * (LUCKAN.b / 2 + 0.08), (ARKIV.z - ARKIV.d / 2 + LUCKAN.slut) / 2, 0.16, ARKIV.z - ARKIV.d / 2 - LUCKAN.slut, LUCKAN.tak + 0.12)), osynlig(LUCKAN.x, LUCKAN.slut - 0.2, LUCKAN.b + 0.32, 0.4, LUCKAN.tak + 0.12),
  { x: LUCKAN.x, topp: LUCKAN.tak + 0.12, z: (ARKIV.z - ARKIV.d / 2 + LUCKAN.slut) / 2, b: LUCKAN.b, h: 0.12, d: ARKIV.z - ARKIV.d / 2 - LUCKAN.slut, typ: 'osynlig' },
  ...vagg(HISS.z + HISS.d, 0.4, [-3, 3]), ...vagg(HISS.z - HISS.d, 0.4, [-3, 3]), osynlig(-HISS.b, HISS.z, 0.3, HISS.d * 2), osynlig(HISS.b, HISS.z, 0.3, HISS.d * 2),
  // 4. Muren av flyttlådor och den sista dörren.
  ...vagg(LADMUR.z, LADMUR.d, [LADMUR.x - LADMUR.b / 2, LADMUR.x + LADMUR.b / 2]), { x: LADMUR.x, topp: LADMUR.topp, z: LADMUR.z, b: LADMUR.b, h: LADMUR.topp + 0.5, d: LADMUR.d, typ: 'hylla' },
  // Städrobotens tre rum: väggarna mellan dem, glaset framför gången, laddarna och krukan som har vält.
  ...VAGGAR.flatMap((q) => vagg(q.z, 0.5, [q.x - q.b / 2, q.x + q.b / 2])), osynlig((GANGEN.fran + GANGEN.till) / 2, GANGEN.z + GANGEN.halv + 0.1, GANGEN.fran - GANGEN.till, 0.3),
  ...LADDARE.map((q) => osynlig(q.x, q.z, 0.9, 1.7, 1.5)), rund(...JORDEN.kruka, 2.9, 1.5),
  // Finalen: bänkarna på var sin sida om bläcket, och disken, godset och väggen på var sin sida om bandet.
  ...[-1, 1].flatMap((s) => [osynlig(s * (BREDD / 4 + 2.1), (BLACK.z0 + BLACK.z1) / 2, BREDD / 2 - 4.2, BLACK.z0 - BLACK.z1 - 0.1), osynlig(s * (BREDD / 4 + BAND.b / 4), (BAND.z0 + 0.6 + JALUSI.z - 0.2) / 2, BREDD / 2 - BAND.b / 2, BAND.z0 - JALUSI.z + 0.8)]),
  // Tangentbordets låda på var sin sida om gropen.
  ...[-1, 1].map((s) => osynlig(s * (BREDD / 4 + 2.8), (GROPEN.z0 + GROPEN.z1) / 2, BREDD / 2 - 5.6, GROPEN.z0 - GROPEN.z1 - 0.1)),
  osynlig(0, SISTA.z, BREDD, 1, 20),
  // Chefens rum bakom den, och den allra sista dörren.
  osynlig(0, UTGANG.z, BREDD, 1, 20),
];

// ---------- Godis: 21 per scen, och 22 i den sista ----------
// Alla syns från början. Inget står bakom en möbel, i en stängd blomma eller väntar på ett skall. `tester/kontoret-benen.test.ts` hämtar vartenda ett.
// Ordningen får inte ändras: sparningen pekar ut godiset med dess nummer.
const cirkel = (scen: number, n: number, x: number, z: number, r: number, fran = 0, varv = 1, y = 0.7): Godis[] => Array.from({ length: n }, (_, i) => { const a = fran + (i / n) * varv * Math.PI * 2; return vid(scen, x + Math.sin(a) * r, y, z + Math.cos(a) * r); });
/** Ett ben mitt i den bästa vägen genom stolsracet, så högt att den lilla på sitsen tar det. */
const racben = (z: number, y = 1.7): Godis => vid(3, racleden(z), banhojden(z) + y, z);
const godis: Godis[] = [
  // 1. Entrén och receptionen
  ...rad(0, 4, -1.5, -8, (i) => Math.sin(i * 1.5) * 1.5), vid(0, -11.6, 0.7, -8.5), vid(0, 9, 0.7, -9),
  ...rad(0, 2, -18.8, -22.6, (i) => 1.4 - i * 2.2), vid(0, -10.4, 0.7, -25.6), vid(0, -10.4, 0.7, -30), vid(0, 8, 0.7, -36.5), vid(0, -9.8, 0.7, -37.6),
  ...rad(0, 2, -46.4, -50.2), vid(0, -11, 0.7, -56), vid(0, 11.6, 0.7, -55), vid(0, -4.4, 0.7, -66), vid(0, -11.4, 0.7, -69), vid(0, -10.8, 0.7, -75.2), vid(0, 9, 0.7, -83.4), vid(0, 0, 0.7, -84.2),
  // 2. Kontorslandskapet. Över dammen hänger de i bågen mellan krukorna, där hopparen flyger.
  ...rad(1, 2, -87.5, -91.5), vid(1, 0, 1.5, -97.7), vid(1, 0.3, 1.5, -101.1), vid(1, -0.5, 1.4, -104), vid(1, -9.4, 0.7, -91),
  vid(1, -5.2, 0.7, -111.8), vid(1, 8, 0.7, -110.6), vid(1, -2.1, 0.8, -119.4), vid(1, 2.1, 0.8, -119.4),
  vid(1, 5.6, 0.7, -124), vid(1, -6, 0.7, -131), vid(1, 2.6, 0.7, -137.6),
  vid(1, -7.4, 7.2, -170.9), vid(1, -0.8, 0.95, -157.2), vid(1, 8, 0.7, -168.4),
  vid(1, 0, 0.85, -188), vid(1, 0, 0.85, -190.3), vid(1, 0, 0.85, -192.6), vid(1, -8.4, 0.7, -212.4), vid(1, 0, 0.7, -210.4),
  // 3. Pappersflygplanet och glashissen
  vid(2, 7.4, 0.7, -218.4), vid(2, -9.6, 0.7, -221.6), ...[-246, -257, -277, -291, -308].map((z) => { const [x, y] = leden(z); return vid(2, x, y + 1, z); }),
  vid(2, 8.6, 0.7, -333.4), vid(2, 0, 0.7, -339), vid(2, 0, 0.7, -341.6), vid(2, 0, 0.7, -344.2), vid(2, -8.4, 0.7, -346.4), vid(2, 6.2, 0.7, -347.4),
  ...cirkel(2, 8, HISS.x, HISS.z, 3.3, Math.PI / 8),
  // 4. Den sista dörren
  ...rad(3, 3, -383, -389.5, (i) => Math.sin(i * 1.3) * 1.8), vid(3, 11.4, 0.7, -392), racben(-606), vid(3, TRAVE.x - 0.6, TRAVE.steg[0] + 0.7, TRAVE.z + 1.1), vid(3, LADMUR.x, LADMUR.topp + 0.7, LADMUR.z), vid(3, 2.6, 0.7, -409.4), vid(3, 0, MELLANSLAG.topp + 0.75, MELLANSLAG.z),
  racben(-691.5), vid(3, -9.5, 0.7, -434.4), vid(3, 1.8, 1.35, -549.4),
  racben(-789), vid(3, 0, 1.1, -484.6), vid(3, 0, 0.7, -507), vid(3, 9.6, 0.7, -969),
  vid(3, -2.6, 1.8, -974.6), racben(-840.5, 3.4), vid(3, 0.4, 5.1, -984.4), vid(3, 0.8, ENTER.topp + 0.85, ENTER.z), vid(3, 0.9, 7, -990.4), racben(-953.6, 1.8),
];

// ---------- Momenten: det som ska göras, i ordning ----------
type Ut = Mal | null;
/** Den som har ramlat ner från boken framför låset hämtas av en bubbla. */
const fallit = (v: Varld, i: 0 | 1) => laget(v).las.fallit(i);
const m = (id: string, scen: number, z: number, klar: (v: Varld) => boolean, mal: (v: Varld, i: 0 | 1) => Ut, o: Partial<Moment> = {}): Moment => ({ id, scen, z, klar, skall: mal, klibb: mal, ...o });
/** Krukorna i dammen, som i Trädgården. Den som står för långt åt sidan på stranden, även ute på kanten som buktar, når ingen blomma, så den går fram till den första. */
const blommorna = blomvag('blommorna', 1, DAMM.z0, DAMM.z1, ['krukan1', 'krukan2', 'krukan3'], 7);
const tillStranden = (f: Moment['skall'], ...x: number[]): Moment['skall'] => (v, i) => {
  const h = v.hundar[i], van = v.hundar[i ? 0 : 1], z = DAMM.z0 + 0.8;
  if (h.z < DAMM.z0 - 2 || (h.z < DAMM.z0 + 1.6 && Math.abs(h.x + 1.2) < 1.9)) return f(v, i);
  // Står vännen redan där går den fram på andra sidan om den.
  return { x: x.find((q) => Math.hypot(van.x - q, van.z - z) > 0.9) ?? x[0], z, nara: 0.3 };
};
/** Den som redan är över hjälper vännen som är kvar på stranden: den lilla går tillbaka till sista krukan, där skallet når den första, och den stora ställer sig ytterst på kanten. */
const hjalp = (f: Moment['skall'], liten: boolean): Moment['skall'] => (v, i) => {
  const h = v.hundar[i], van = v.hundar[i ? 0 : 1], [mitten, sista] = [v.blomma('krukan2'), v.blomma('krukan3')];
  if (h.z > (liten ? sista.b.z + 0.7 : DAMM.z1) || van.z < (liten ? DAMM.z0 - 1 : -98)) return f(v, i);
  if (!liten) return { x: mitten.b.x, z: DAMM.z1 - 0.45, nara: 0.4, gor: mitten.kvar < 4 ? 'skall' : undefined };
  return h.z < DAMM.z1 && sista.kvar < 2.5 ? { x: sista.b.x, z: DAMM.z1 - 0.5, nara: 0.5, gor: 'skall' } : { x: sista.b.x, z: sista.b.z + 0.3, nara: 0.2, gor: 'skall' };
};
/** Framme är man så fort man står på land, även ute på kanten. */
const iLand = (h: HundLage) => h.z < DAMM.z1 - 0.4 || (h.z < DAMM.z1 + 1 && h.paMarken && Math.abs(h.y) < 0.06);
const overDammen: Moment = { ...blommorna, klar: (v) => v.hundar.every(iLand), skall: hjalp(tillStranden(blommorna.skall, -1.9, 0.1, -0.9), true), klibb: hjalp(tillStranden(blommorna.klibb, 0.1, -1.9, -0.9), false) };
const moment: Moment[] = [
  // Springer den ena långt in hämtar en bubbla den som är kvar utanför. Så långt ifrån varandra får de inte vara att den andra når dörren.
  m('svangdorren', 0, DORR.z, (v) => laget(v).dorr.klar && over(v, DORR.z - 2), (v, i) => laget(v).dorr.mal(i), { fel: (v, i) => laget(v).dorr.klar && v.hundar[i].z > DORR.z + 0.4 && v.hundar[i ? 0 : 1].z < DORR.z - 14 }),
  m('korgen', 0, KORG.z, (v) => v.ben.has(0), (v, i) => laget(v).gomt.mal(0, i), { extra: true, x: KORG.x }),
  m('sparrarna', 0, -36, (v) => laget(v).kort.oppen, (v, i) => laget(v).kort.mal(i), { nara: 16 }),
  m('glasdorrarna', 0, -62, (v) => laget(v).fagel.klar, (v, i) => laget(v).fagel.mal(i), { nara: 18, fel: (v, i) => laget(v).fagel.fel(i) }),
  overDammen,
  m('halslagaren', 1, -112, (v) => laget(v).halslag.klar && over(v, PAPPER.z - 0.4), (v, i) => laget(v).halslag.mal(i)),
  m('lampa0', 1, GLIPOR[0].z, (v) => laget(v).lampor.oppna[0] && laget(v).lampor.sedan[0] > 0.8, (v, i) => laget(v).lampor.mal(0, i)),
  m('lampa1', 1, GLIPOR[1].z, (v) => laget(v).lampor.oppna[1] && laget(v).lampor.sedan[1] > 0.8, (v, i) => laget(v).lampor.mal(1, i)),
  m('kaffet', 1, -156, (v) => laget(v).kaffe.klar && laget(v).kaffe.tomd > 0.8, (v, i) => laget(v).kaffe.mal(i), { nara: 13 }),
  m('bubblorna', 1, MUR.z, (v) => laget(v).rorpost.klar, (v, i) => laget(v).rorpost.mal(i), { nara: 14 }),
  m('pappret', 1, -189, (v) => laget(v).papper.klar, (v, i) => laget(v).papper.mal(i), { nara: 16, fel: (v, i) => laget(v).papper.ensam(i) }),
  m('flakten', 1, -207, (v) => laget(v).flakt.klar, (v, i) => laget(v).flakt.mal(i), { nara: 14 }),
  m('vikningen', 2, -221, (v) => laget(v).vikning.klar, (v, i) => laget(v).vikning.mal(i), { nara: 12 }),
  m('flygturen', 2, HALLEN.z0, (v) => laget(v).flyg.klar, (v, i) => laget(v).flyg.mal(i), { nara: 14 }),
  m('persiennen', 2, NISCH.z, (v) => v.ben.has(1), (v, i) => laget(v).gomt.mal(1, i), { extra: true, x: NISCH.x + 2 }),
  m('kopian', 2, ARKIV.z - 1, (v) => laget(v).kopian.klar && over(v, ARKIV.z - 1), (v, i) => laget(v).kopian.mal(i), { nara: 13, fel: (v, i) => laget(v).kopian.fel(i) }),
  m('hissen', 2, HISS.z + HISS.d, (v) => laget(v).hiss.klar, (v, i) => laget(v).hiss.mal(i)),
  m('parmtraven', 3, TRAVE.z, (v) => v.ben.has(2), (v, i) => laget(v).gomt.mal(2, i), { extra: true, x: TRAVE.x + 2 }),
  m('dominon', 3, -392, (v) => laget(v).domino.klar && over(v, LADMUR.z - 1.4), (v, i) => laget(v).domino.mal(i)),
  m('ylet', 3, YLPLATS.z + 4, (v) => laget(v).final.ylat, (v, i) => laget(v).final.mal('ylet', i)),
  m('vagen', 3, VAGEN.z, (v) => laget(v).robot.oppna[0], (v, i) => laget(v).robot.mal('vagen', i), { nara: 14 }),
  m('slussen', 3, GANGEN.z, (v) => laget(v).robot.oppna[1], (v, i) => laget(v).robot.mal('slussen', i), { nara: 16 }),
  m('yrsel', 3, -452.5, (v) => laget(v).robot.lage === 'klar', (v, i) => laget(v).robot.mal('yrsel', i), { nara: 16 }),
  m('blacket', 3, BLACK.z1, (v) => laget(v).blacket.klar, (v, i) => laget(v).blacket.mal(i), { nara: 20 }),
  m('jalusin', 3, JALUSI.z - 1, (v) => laget(v).jalusin.klar && over(v, JALUSI.z - 1), (v, i) => laget(v).jalusin.mal(i), { nara: 18 }),
  m('tangenterna', 3, GROPEN.z0, (v) => laget(v).tangent.over, (v, i) => laget(v).tangent.mal(i), { nara: 16 }),
  m('stolsracet', 3, RACET.start, (v) => laget(v).race.klar, (v, i) => laget(v).race.mal(i), { nara: 14 }),
  m('parmarna', 3, -975, (v) => laget(v).final.parmar > 1.2, (v, i) => laget(v).final.mal('parmarna', i), { nara: 14 }),
  m('bockerna', 3, -982, (v) => laget(v).final.bocker > 1.1, (v, i) => laget(v).final.mal('bockerna', i), { nara: 14 }),
  m('overst', 3, -984, (v) => laget(v).final.overst > 1.5, (v, i) => laget(v).final.mal('overst', i), { nara: 14 }),
  m('laset', 3, -991.8, (v) => laget(v).las.klart, (v, i) => laget(v).las.mal(i), { nara: 14, fel: fallit }),
  m('handtaget', 3, -992, (v) => laget(v).final.inne, (v, i) => laget(v).final.mal('handtaget', i), { fel: fallit }),
  m('katten', 3, GOLVET[1], (v) => v.klar, (v, i) => laget(v).katt.mal(i), { nara: 40, direkt: true }),
];

export const kontoret = tomBana({
  id: 'kontoret', namn: 'Kontoret', nr: 'Kapitel 10', miljo: 'kontor', bredd: BREDD, zMin: UTGANG.z + 0.6, zMax: 9.5, start: [0, 0, 4.5],
  scener: ['Receptionen', 'Kontorslandskapet', 'Glashissen', 'Den sista dörren'],
  block,
  blommor: [{ id: 'krukan1', x: -1.2, y: 0.12, z: -96, r: 1.1, tid: 7, vackare: 'skall' }, { id: 'krukan2', x: 1.2, y: 0.12, z: -99.4, r: 1.1, tid: 7, vackare: 'klibb' }, { id: 'krukan3', x: -0.6, y: 0.12, z: -102.8, r: 1.1, tid: 7, vackare: 'skall' }],
  godis,
  ben: [{ x: KORG.ben[0], y: 0.7, z: KORG.ben[1] }, { x: NISCH.x - 0.4, y: NISCH.topp + 0.7, z: NISCH.z }, { x: TRAVE.x - 1.2, y: TRAVE.steg[2] + 0.7, z: TRAVE.z - 0.4 }],
  skalar: [
    // En per stycke mark.
    { x: 0, y: 0, z: 3, scen: 0 }, { x: 2.6, y: 0, z: -87.5, scen: 1 }, { x: 2.6, y: 0, z: -142, scen: 1 }, { x: 2.6, y: 0, z: -334.5, scen: 2 }, { x: 2.6, y: 0, z: -380, scen: 3 }, { x: 2.6, y: 0, z: -470.4, scen: 3 }, { x: 3, y: 0, z: -522.6, scen: 3 }, { x: 3, y: 0, z: -572.6, scen: 3 }, { x: 2.8, y: 0, z: -969.8, scen: 3 },
    // Hos chefen, precis före slutbossen.
    { x: CHEFEN.skal.x, y: 0, z: CHEFEN.skal.z, scen: 3 },
  ],
  vissling: 5,
  moment,
  egna: {
    skapa: kontoretsRegler,
    pussel: [
      { id: 'svangdorren', z: DORR.z }, { id: 'korgen', z: KORG.z }, { id: 'sparrarna', z: SPARR.z }, { id: 'glasdorrarna', z: GLASDORR.z }, { id: 'halslagaren', z: PAPPER.z }, { id: 'lampa0', z: GLIPOR[0].z }, { id: 'lampa1', z: GLIPOR[1].z },
      { id: 'kaffet', z: SJON.z1 }, { id: 'bubblorna', z: MUR.z }, { id: 'pappret', z: HAVET.z1 }, { id: 'flakten', z: FLAKT.z }, { id: 'vikningen', z: HALLEN.z0 + 1 }, { id: 'flygturen', z: HALLEN.z0 }, { id: 'kopian', z: ARKIV.z - 1 }, { id: 'hissen', z: HISS.z }, { id: 'dominon', z: BRADA.z }, { id: 'ylet', z: YLPLATS.z }, { id: 'vagen', z: VAGGAR[0].z }, { id: 'slussen', z: VAGGAR[1].z }, { id: 'yrsel', z: VAGGAR[2].z }, { id: 'blacket', z: BLACK.z1 }, { id: 'jalusin', z: JALUSI.z - 1 }, { id: 'tangenterna', z: GROPEN.z1 }, { id: 'stolsracet', z: RACET.mal + 1 }, { id: 'parmarna', z: -975 }, { id: 'bockerna', z: -984 }, { id: 'overst', z: -986 }, { id: 'laset', z: -992 }, { id: 'handtaget', z: SISTA.z + 1 }, { id: 'katten', z: UTGANG.z },
    ],
  },
});
