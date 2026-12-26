import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { kapitel } from '../src/varldar';
import { spelare } from './spela';

/**
 * Den som har kilat fast i luften bärs tillbaka av en bubbla (`kilad` i `varld.ts`). Här hänger hundarna med flit: i rep, korgar, lianer och under vattnet.
 * Båda stannar mitt i allt om och om igen, längre än så länge en fastkilad får hänga, och då får bubblan aldrig ens vara på väg.
 */
test.each([
  ['tradgarden', 'flygningen'], ['bokskogen', 'stam1'], ['bokskogen', 'flyget'], ['bokskogen', 'stammen'], ['korallrevet', 'drake0'], ['korallrevet', 'proppen'], ['korallrevet', 'uppblast'], ['korallrevet', 'rockan'],
  ['godisfabriken', 'klon'], ['godisfabriken', 'ballongen'], ['norrskensfjallet', 'svingen'], ['norrskensfjallet', 'isvaggen'], ['norrskensfjallet', 'snohyllan'], ['norrskensfjallet', 'gondolen'], ['norrskensfjallet', 'liften'],
  ['manen', 'hoppbanan'], ['manen', 'farden'], ['djungeln', 'flygodlorna'], ['djungeln', 'lianerna'], ['djungeln', 'helikoptern'], ['kontoret', 'bubblorna'], ['kontoret', 'flygturen'], ['kontoret', 'laset'],
])('%s, %s: den som hänger med flit bärs aldrig därifrån', async (id, moment) => {
  const bana = kapitel(id)!, { skapa, vidSkal, skalFore } = spelare(bana);
  expect(bana.moment.map((m) => m.id)).toContain(moment);
  const skal = skalFore(moment), v = await skapa(vidSkal(skal, lostaFore(bana, skal))), k = [new Kompis(true), new Kompis(true)];
  const inre = v as unknown as { inre: { kilad: number }[]; stralNer(i: number, x: number, z: number, fran: number): number | null }, paus = Math.round((INST.bubbla.kilad + 0.4) / INST.steg), spelar = 5 / INST.steg;
  let framme = false, kilad = 0, hang = 0, sist: [Styrning, Styrning] = [STILLA, STILLA];
  const luft = [0, 0];
  for (let n = 0, varv = 0, kvar = 0; n < 240 / INST.steg && varv < 9 && !v.klar; n++, kvar--) {
    const s: [Styrning, Styrning] = [k[0].las(v, 0), k[1].las(v, 1)];
    framme ||= v.moment()?.id === moment;
    // Första gången någon hänger, och sedan efter några sekunders spel, stannar båda.
    if (varv ? kvar < -spelar : framme && Math.max(...luft) > 0.4) (varv++), (kvar = paus);
    const stannar = kvar > 0;
    if (!stannar) sist = s;
    // Varannan gång släpper de allt, varannan gång håller de kvar det de höll i.
    v.steg(!stannar ? s : varv % 2 ? [STILLA, STILLA] : [{ ...sist[0], hopp: 0, formaga: 0 }, { ...sist[1], hopp: 0, formaga: 0 }]);
    v.hundar.forEach((h, i) => {
      const mark = inre.stralNer(i, h.x, h.z, h.y + 0.3), hanger = !h.bubbla && (!!h.ombord || !!h.klattrar || mark === null || h.y - mark > 0.5);
      luft[i] = hanger ? luft[i] + INST.steg : 0;
    });
    hang = Math.max(hang, ...luft);
    kilad = Math.max(kilad, inre.inre[0].kilad, inre.inre[1].kilad);
  }
  expect({ hangde: hang > INST.bubbla.kilad, kilad: kilad < 0.2 }, `hängde ${hang.toFixed(1)} s, kilad ${kilad.toFixed(2)} s`).toEqual({ hangde: true, kilad: true });
});
