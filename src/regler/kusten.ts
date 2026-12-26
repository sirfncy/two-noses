import { INST } from '../installningar';
import { kanter, kanterna, type Bana, type Block } from './bana';

/**
 * Strandlinjen på öarna som går tvärs över banan: vikar och uddar som är olika vid varje strand. Reglerna, bilden, skummet och stenarna
 * som rullar i vattnet läser alla samma kurva. Öar med en helt egen form ligger i `strand.ts`.
 */
/** Så långt en udde når som mest, och så mycket vatten det minst är kvar mellan två uddar. Längre än så hoppar ingen. */
const UDDE = 3.6, SUND = 5.2;
/** Kapitlen där marken i bild läser den här filen. Bara där får uddarna bli stora. */
const VIKAR = ['tradgard', 'aker', 'skog', 'rymd'];
/** Mitt i banan, där pusslen räknar med exakta mått, är stranden alltid rak. */
const RAKT = 3;
/** Så lång väg har en udde på sig att växa fram bredvid en lugn strand. Är den kortare blir det ett brant hak i kanten. */
const SLANT = 4.2;

const { abs, max, min, sin, cos, floor } = Math;
const mjuk = (t: number) => { const f = max(0, min(1, t)); return f * f * (3 - 2 * f); };
/** Från det ena till det andra: runda, breda uddar och lite trängre vikar. */
const rund = (a: number, b: number, t: number) => a + (b - a) * mjuk(b > a ? t ** 0.8 : 1 - (1 - t) ** 0.8);
const slump = (n: number, k = 0) => { const s = sin(n * 12.9898 + k * 78.233 + 4.1) * 43758.5453; return s - floor(s); };
/** En liten våg, högst 1,6 meter. Den används där två öar ligger tätt, där en ö reser sig ur en annan och vid broarna. */
const vagen = (z: number, x: number) => 1.6 * mjuk((abs(x) - RAKT) / 3.5) * (0.5 + 0.32 * sin(x * 0.62 + z * 1.7) + 0.18 * sin(x * 1.25 + z * 0.9));

interface Kust { /** Åt vilket håll vattnet är. */ s: 1 | -1; fri: boolean; topp: number; z: number; udde: number; lugnt: [x0: number, x1: number][]; horn: [v: number, h: number]; halv: number; uddar: [x: number, ut: number][][] }
const minne = new WeakMap<Bana, Kust[]>();

/** Uddar och vikar varannan gång, från mitten och ut åt sidan. Avståndet och längden är olika varje gång. */
function udderad(z: number, s: number): [number, number][] {
  const ut: [number, number][] = [[RAKT, 0]], nr = z * 1.37 + s * 3.1;
  // Börjar den ena sidan med en udde börjar den andra med en vik, så att stranden inte blir en spegelbild av sig själv.
  let x = RAKT, hog = slump(z * 1.37) < 0.5 === s > 0;
  for (let k = 0; x < 80; k++) (x += (hog ? 3.2 : 2.4) + slump(nr, k + 1) * 2.1), ut.push([x, hog ? 0.62 + slump(nr, k + 30) * 0.38 : slump(nr, k + 60) * 0.3]), (hog = !hog);
  return ut;
}
function kusterna(b: Bana) {
  const klara = minne.get(b);
  if (klara) return klara;
  const mark = b.block.filter((q) => q.typ === 'mark'), broar = [...b.tunga, ...b.maskiner].flatMap((q) => (q.bro ? [q.bro] : []));
  const ut = mark.flatMap((m) => {
    const fri = kanter(b, m);
    return ([[1, fri.fram], [-1, fri.bak]] as const).map(([s, ja]): Kust => {
      const z = m.z + (s * m.d) / 2, bort = min(...mark.filter((q) => q !== m).map((q) => { const a = s * (q.z - (s * q.d) / 2 - z), slut = s * (q.z + (s * q.d) / 2 - z); return slut < 0.01 ? Infinity : max(0, a); }), 99);
      const [bv, bh, fh, fv] = m.horn ?? [0, 0, 0, 0];
      return {
        s, fri: ja, topp: m.topp, z, halv: m.b / 2, horn: ja ? (s > 0 ? [fv, fh] : [bv, bh]) : [0, 0], udde: bort < 0.1 || !VIKAR.includes(b.miljo ?? '') ? 0 : min(UDDE, (bort - SUND) / 2), uddar: [udderad(z, -1), udderad(z, 1)],
        // Runt broarna, det som står i vattnet och båtens väg är stranden lugn.
        lugnt: [...b.tunga.flatMap((t): [number, number][] => (t.farja && min(abs(t.till[1] - z), abs(t.farja[1] - z)) < 4 ? [[t.till[0] - INST.bat.bredd - t.r, t.till[0] + INST.bat.bredd + t.r]] : [])), ...[...[...broar, ...b.block.filter((q) => q.typ !== 'mark')].map(kanterna), ...(b.lugnt ?? [])].flatMap(([x0, x1, z0, z1]): [number, number][] => { return max(s * (z0 - z), s * (z1 - z)) > 0.4 && min(s * (z0 - z), s * (z1 - z)) < 4.4 ? [[x0, x1]] : []; })],
      };
    });
  });
  minne.set(b, ut);
  return ut;
}

/** Hur långt marken når utanför kanten z, x meter från mitten. Under noll är det en vik som skär in. */
export function kant(b: Bana, z: number, x: number) {
  // I de andra kapitlen är marken i bild rak här, eller har sin form i blocken. Då är reglerna det också, så att ingen går på luft.
  if (!VIKAR.includes(b.miljo)) return 0;
  const k = kusterna(b).reduce((a, q) => (abs(q.z - z) < abs(a.z - z) ? q : a)), a = abs(x), liten = vagen(z, x);
  if (abs(k.z - z) > 0.5) return liten;
  let ut = liten;
  if (k.udde > 1.6) {
    const rad = k.uddar[x < 0 ? 0 : 1], i = max(1, rad.findIndex(([q]) => q > a)), [xa, ua] = rad[i - 1], [xb, ub] = rad[i];
    const stor = a <= RAKT ? 0 : k.udde * min(1, max(0, rund(ua, ub, (a - xa) / (xb - xa)) + 0.06 * mjuk((a - RAKT) / 2) * sin(a * 2.3 + k.z)));
    const w = k.lugnt.reduce((m, [x0, x1]) => min(m, mjuk((max(x0 - x, x - x1) - 0.3) / SLANT)), 1);
    ut = liten + (stor - liten) * w;
  }
  const h = k.horn[x < 0 ? 0 : 1], u = h ? min(1, max(0, (a - k.halv + h * HORN) / (h * HORN))) : 0;
  return h ? ut * (1 - 0.5 * u) - h * (1 - cos((u * Math.PI) / 2)) : ut;
}
/** Så bred är en avskuren hörna mot hur djup den är. */
const HORN = 1.8;
/** Så långt in viken i ett hörn når som mest på den sidan av ön. */
export const indraget = (m: Block, s: 1 | -1) => (m.horn ? (s > 0 ? max(m.horn[2], m.horn[3]) : max(m.horn[0], m.horn[1])) : 0);
/** Ligger platsen på ön, minst `marg` meter från stranden? Uddarna räknas inte. */
export function paOn(b: Bana, m: Block, x: number, z: number, marg: number) {
  if (abs(x - m.x) > m.b / 2 - marg + 0.2) return false;
  const fram = m.z + m.d / 2, bak = m.z - m.d / 2;
  return z < fram - marg + (m.horn ? min(0, kant(b, fram, x)) : 0) && z > bak + marg - (m.horn ? min(0, kant(b, bak, x)) : 0);
}
/** Datorns hund går inte rakt ut i vattnet från en udde: ligger det en vik mellan den och målet går den först in på ön och sedan längs stranden till mitten, där man tar sig över. */
export function langsStranden(b: Bana, h: { x: number; y: number; z: number; paMarken: boolean }, mal: { x: number; z: number }): { x: number; z: number; nara: number } | null {
  if (!VIKAR.includes(b.miljo) || abs(h.x) < RAKT) return null;
  const k = kusterna(b).find((q) => q.s * (h.z - q.z) > -4 && q.s * (h.z - q.z) < UDDE + 0.5 && q.fri && abs(h.y - q.topp) < 0.6);
  if (!k) return null;
  const ut = k.s * (h.z - k.z), l = Math.hypot(mal.x - h.x, mal.z - h.z), torrt = (x: number) => abs(x) < RAKT || k.lugnt.some(([x0, x1]) => x > x0 - 0.3 && x < x1 + 0.3);
  // Den som är i luften får landa där den siktar, och den som står på en sten i vattnet får hoppa därifrån.
  if (!h.paMarken || ut > kant(b, k.z, h.x) + 0.6) return null;
  for (let d = 0.6; d < min(l, 9); d += 0.4) {
    const x = h.x + ((mal.x - h.x) * d) / l, z = h.z + ((mal.z - h.z) * d) / l;
    if (torrt(x)) return null;
    if (k.s * (z - k.z) > kant(b, k.z, x) - 0.2) return ut > 0.1 ? { x: h.x * 0.94, z: k.z - k.s * 0.8, nara: 0.3 } : { x: Math.sign(h.x) * (RAKT - 0.8), z: k.z - k.s * 0.8, nara: 0.3 };
  }
  return null;
}
