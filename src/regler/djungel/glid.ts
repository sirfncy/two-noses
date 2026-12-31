import type { Djungeln } from '../djungeln';

type Rad = [sak: object, tal: string[]];
/** Alla platser i en lista med tal. */
const lista = (q: readonly unknown[]): Rad => [q, q.map((_, i) => `${i}`)];
const alla = <T extends object>(q: readonly T[], ...tal: string[]): Rad[] => q.map((s) => [s, tal]);

/** Allt i Dinosauriedjungeln som flyttar sig och som bilden läser rakt av. Det glider mellan stegen, så att det inte hackar på en snabb skärm. Tal som hoppar står still av sig själva (se `mellanlagen.ts`). */
export function djungelglid(d: Djungeln): Rad[] {
  const { kran, flock, gunga, sten, klubba, ritt, agg, fall, odla, rov, chili, lian, krok, rex, jakt, svamp, fors, bonor, heli, noje } = d;
  return [
    [kran, ['vinkel', 'huvud', 'fall', 'gungar']],
    ...flock.stigar.map((q) => lista(q.u)),
    [gunga, ['tid', 'fas', 'ut']], lista(gunga.lutar), lista(gunga.y),
    ...sten.rum.flatMap((r): Rad[] => [...alla(r.stenar, 'x', 'y', 'z', 'f', 'flyger', 'skal'), ...alla(r.pelare, 'uppe', 'kvar', 'forbi')]),
    [klubba, ['tid', 'vinkel', 'f', 'flyger', 'kommer', 'small']], [klubba.sten, ['x', 'y', 'z']],
    [ritt, ['tid', 's', 'fart', 'stangar', 'ny']], ...alla(ritt.djur, 'z', 'sida', 'fart', 'snubblar', 'efter'), ...alla(ritt.stockar, 't', 'l'), lista(ritt.klart), lista(ritt.gjorde), lista(ritt.lagda),
    [agg, ['tid', 'u', 'w', 'y', 'uppe']], ...alla(agg.tjuvar, 't'),
    [fall, ['bojt']], lista(fall.blot),
    [odla, ['tid', 'z', 'fart', 'hakad', 'rycker', 'kast', 'forbi', 'fastnat']], ...alla(odla.odlor, 'x', 'y', 'z', 'vx'),
    [rov, ['port', 'ute']], lista(rov.bur), ...alla(rov.odlor, 'x', 'y', 'z', 'tid', 'vinkel'), ...alla(rov.rop, 'f'),
    [chili, ['kvar', 'eld']], lista(chili.bojd), lista(chili.tom), lista(chili.brunnet), lista(chili.sprutar),
    ...alla(lian.l, 'v', 'w'),
    [krok, ['fas']], ...alla(krok.krokar, 'x', 'y', 'z', 'gap', 'stangt', 'tyngd'),
    [rex, ['tid', 'fot', 'lyft', 'uppe', 'drar', 'yr', 'vila', 'port', 'tass']], ...alla(rex.ringar, 'r'),
    [jakt, ['tid', 'z', 'fart', 'avst', 'snubbel']], lista(jakt.fall), lista(jakt.upp), lista(jakt.luft), lista(jakt.tryckt), lista(jakt.sida),
    [svamp, ['fas']], [svamp.jatten, ['upp', 'tryck', 'landad']], ...alla(svamp.svampar, 'nx', 'y', 'upp', 'pys', 'landad'),
    [fors, ['tid', 's', 'x', 'varme']], lista(fors.vikt), lista(fors.vatten), lista(fors.svedd), ...alla(fors.klumpar, 'tid', 'x', 'z'),
    [bonor, ['lava']], lista(bonor.kvar), ...bonor.vaxer.map(lista),
    [heli, ['tid', 'spand', 'ut', 'hostar', 'rotor', 'lava', 'stiger', 'sedan']], lista(heli.p),
    lista(noje.nos), lista(noje.tryck),
  ];
}
