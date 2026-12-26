import { expect, test } from 'vitest';
import type { Fjallet } from '../src/regler/fjallet';
import type { Sparat } from '../src/regler/varld';
import { FJALL, norrskensfjallet as bana, SKALNR } from '../src/varldar/norrskensfjallet';
import { spelare } from './spela';

/**
 * Sparningar från de versioner av fjället som har legat ute. Kapitlet har fått fler pussel och fler skålar sedan dess.
 * Vid varje gammal skål ska hundarna stå vid samma skål som förut, inget pussel får ligga kvar bakom dem, och det ska gå att spela vidare till nästa.
 */
const { spela } = spelare(bana), BAGAR = FJALL.bagar.map((q) => q.id), S = SKALNR;
const TUNNLAR = ['kulan', 'snobron', 'slungan'], SKARET = [...TUNNLAR, 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten'];
type Rad = [namn: string, skal: number, skalar: number | undefined, losta: string[], nu: number];
const GAMLA: Rad[] = [
  // Den allra första: där fanns bara fyra bågar och släden på norrskensvägen.
  ...([[0, [], S.start], [1, ['snobron', 'slungan'], S.vaggen], [2, ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten'], S.blasten], [3, ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten', 'bage1', 'bage2', 'bage3', 'bage4'], S.kronet], [4, ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten', 'bage1', 'bage2', 'bage3', 'bage4', 'sladen'], S.toppen]] as [number, string[], number][]).map(([skal, losta, nu]): Rad => ['24 december', skal, undefined, losta, nu]),
  // Med isbjörnen, gondolen, vallen och chokladen, men fortfarande fem skålar.
  ...([[0, [], S.start], [1, TUNNLAR, S.vaggen], [2, SKARET, S.blasten], [3, [...SKARET, ...BAGAR, 'bjornen', 'gondolen'], S.kronet], [4, [...SKARET, ...BAGAR, 'bjornen', 'gondolen', 'vallen', 'chokladen', 'sladen'], S.toppen]] as [number, string[], number][]).map(([skal, losta, nu]): Rad => ['25 december', skal, undefined, losta, nu]),
  // Med lavinen, björnungen och ankarliften och sju skålar, men utan snökanonen och den blanka isen.
  ...([[1, TUNNLAR, S.vaggen], [2, SKARET, S.blasten], [3, [...SKARET, ...BAGAR, 'bjornen', 'bjornungen'], S.bjornen], [4, [...SKARET, ...BAGAR, 'bjornen', 'bjornungen', 'gondolen'], S.kronet], [5, [...SKARET, ...BAGAR, 'bjornen', 'bjornungen', 'gondolen', 'vallen', 'lavinen'], S.dalen], [6, [...SKARET, ...BAGAR, 'bjornen', 'bjornungen', 'gondolen', 'vallen', 'lavinen', 'liften', 'chokladen', 'sladen'], S.toppen]] as [number, string[], number][]).map(([skal, losta, nu]): Rad => ['26 december', skal, 7, losta, nu]),
];

test.each(GAMLA)('en sparning från den %s vid skål %i öppnas på rätt ställe och går att spela vidare', async (_namn, skal, skalar, losta, nu) => {
  const sparat: Sparat = { v: 2, bana: bana.id, skal, losta, godis: [0, 1], ben: [], klar: false, antal: 85, ...(skalar ? { skalar } : {}) };
  let start: { skal: number; vid: boolean; bakom: string | null } | null = null;
  const { v } = await spela({ sparat, sekunder: 200, till: (v) => v.skal > nu, varje: (v) => {
    if (start) return;
    const m = v.moment(), { x, z, y } = bana.skalar[nu];
    start = { skal: v.skal, vid: v.hundar.every((h) => Math.hypot(h.x - x, h.z - z) < 6 && Math.abs(h.y - (y ?? 0)) < 0.5), bakom: m && m.z > z + 3 ? m.id : null };
  } });
  expect(start).toEqual({ skal: nu, vid: true, bakom: null });
  expect({ skal: v.skal > nu || v.klar, fjallet: !!(v.egna as Fjallet).slade }).toEqual({ skal: true, fjallet: true });
  // Det som sparas härifrån säger hur många skålar som finns nu, så att det inte räknas om en gång till.
  if (!v.klar) expect(v.sparning()).toMatchObject({ skal: v.skal, skalar: bana.skalar.length });
}, 240000);

test('på norrskensvägen är det aldrig långt till nästa skål', async () => {
  for (const [skal, losta] of [[S.blasten, SKARET], [S.stjarnon, [...SKARET, 'snokanonen', BAGAR[0]]]] as [number, string[]][]) {
    const { v, tid } = await spela({ sparat: { v: 2, bana: bana.id, skal, losta, godis: [], ben: [], klar: false, skalar: bana.skalar.length }, sekunder: 90, till: (v) => v.skal > skal });
    expect({ fran: skal, till: v.skal }).toEqual({ fran: skal, till: skal + 1 });
    expect(tid).toBeLessThan(60);
  }
});
