import { expect, test } from 'vitest';
import { bon, lostaFore } from '../src/regler/bana';
import { KAPITEL } from '../src/varldar';
import { spelare } from './spela';

/** Pusslen som var lösta vid varje skål den 24 december 2026, innan kapitel 3 till 8 byggdes ut. Någon kan ha en sådan sparning kvar i sin webbläsare. */
const GAMLA: Record<string, string[][]> = {
  tradgarden: [[], [], ['droppe'], ['droppe', 'snigel', 'arta'], ['droppe', 'snigel', 'arta', 'kruka', 'port0'], ['droppe', 'snigel', 'arta', 'kruka', 'port0', 'morot0', 'morot1', 'morot2', 'humla', 'spridaren']],
  storbygget: [[], ['traktorn'], ['traktorn', 'lastaren'], ['balen', 'port0', 'port1', 'traktorn', 'lastaren', 'gravaren', 'faren', 'grisen'], ['balen', 'port0', 'port1', 'traktorn', 'lastaren', 'gravaren', 'gravaren2', 'lastaren2', 'traktorn2', 'faren', 'rullen', 'grisen']],
  bokskogen: [[], ['lianen', 'stigen'], ['lianen', 'stigen', 'stam1', 'stam2'], ['lianen', 'stigen', 'stam1', 'stam2', 'lyktor1', 'lyktor2', 'lyktor3'], ['lianen', 'stigen', 'stam1', 'stam2', 'lyktor1', 'lyktor2', 'lyktor3', 'ugglan']],
  korallrevet: [[], ['proppen', 'ankaret'], ['proppen', 'ankaret', 'baten', 'snacka0', 'snacka1', 'snacka2'], ['proppen', 'ankaret', 'baten', 'snacka0', 'snacka1', 'snacka2', 'spelet'], ['proppen', 'ankaret', 'baten', 'snacka0', 'snacka1', 'snacka2', 'spelet', 'ubaten']],
  godisfabriken: [[], ['band1', 'upp1', 'ner1', 'upp2', 'ner2', 'skopor'], ['band1', 'upp1', 'ner1', 'upp2', 'ner2', 'skopor', 'klon', 'pressen', 'spritsen'], ['band1', 'upp1', 'ner1', 'upp2', 'ner2', 'skopor', 'klon', 'pressen', 'spritsen', 'kexet0', 'kexet1', 'flotten', 'snodden', 'degen'], ['band1', 'upp1', 'ner1', 'upp2', 'ner2', 'skopor', 'klon', 'pressen', 'spritsen', 'kexet0', 'kexet1', 'flotten', 'snodden', 'degen', 'arm0', 'arm1', 'arm2', 'arm3', 'rapen']],
  norrskensfjallet: [[], ['snobron', 'slungan'], ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten'], ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten', 'bage1', 'bage2', 'bage3', 'bage4'], ['snobron', 'slungan', 'proppen', 'stoppet', 'kroken', 'stora', 'lilla', 'blasten', 'bage1', 'bage2', 'bage3', 'bage4', 'sladen']],
  manen: [[], ['lyktan', 'svansen'], ['lyktan', 'svansen', 'bron', 'lyktan2', 'planeten'], ['lyktan', 'svansen', 'bron', 'lyktan2', 'planeten', 'tefatet', 'stjarnan'], ['lyktan', 'svansen', 'bron', 'lyktan2', 'planeten', 'tefatet', 'stjarnan', 'stenarna']],
  kontoret: [[], ['svangdorren', 'korgen', 'sparrarna', 'glasdorrarna'], ['svangdorren', 'korgen', 'sparrarna', 'glasdorrarna', 'halslagaren', 'lampa0', 'lampa1'], ['svangdorren', 'korgen', 'sparrarna', 'glasdorrarna', 'halslagaren', 'lampa0', 'lampa1', 'bubblorna', 'pappret', 'flakten', 'ballongerna'], ['svangdorren', 'korgen', 'sparrarna', 'glasdorrarna', 'halslagaren', 'lampa0', 'lampa1', 'bubblorna', 'pappret', 'flakten', 'ballongerna', 'hissen'], ['svangdorren', 'korgen', 'sparrarna', 'glasdorrarna', 'halslagaren', 'lampa0', 'lampa1', 'bubblorna', 'pappret', 'flakten', 'ballongerna', 'hissen', 'dominon', 'ylet']],
};

test('en sparning från före ombyggnaden går att öppna vid varje skål, och inget pussel ligger kvar bakom hundarna', async () => {
  for (const [id, skalar] of Object.entries(GAMLA)) {
    const bana = KAPITEL.find((k) => k.id === id)!, { skapa } = spelare(bana);
    for (const [skal, losta] of skalar.entries()) {
      const v = await skapa({ v: 2, bana: id, skal, losta, godis: [0, 1, 99], ben: [], klar: false }), m = v.moment(), z = bana.skalar[v.skal].z;
      expect({ id, skal, bakom: m && m.z > z + 3 ? m.id : null }).toEqual({ id, skal, bakom: null });
      expect(v.hundar.every((h) => Math.abs(h.z - z) < 6), `${id} ${skal}`).toBe(true);
      expect(v.samlat, `${id} ${skal}`).toBeLessThanOrEqual(bon(bana).length + 85);
      expect(lostaFore(bana, v.skal).every((p) => v.sparning().losta.includes(p)), `${id} ${skal}`).toBe(true);
    }
  }
}, 400000);
