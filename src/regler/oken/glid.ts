import type { Oknen } from '../oknen';

type Rad = [sak: object, tal: string[]];
/** Alla platser i en lista med tal. */
const lista = (q: readonly unknown[]): Rad => [q, q.map((_, i) => `${i}`)];
const alla = <T extends object>(q: readonly (T | null)[], ...tal: string[]): Rad[] => q.flatMap((s): Rad[] => (s ? [[s, tal]] : []));

/** Allt i Öknen som flyttar sig och som bilden läser rakt av. Det glider mellan stegen, så att det inte hackar på en snabb skärm. Kamelerna och mattan har redan egna mellanlägen i bilden (`forr`), så de står inte här. */
export function okenglid(o: Oknen): Rad[] {
  const { sol, solur, port, saft, dyn, grotta, vilar, ryggar, oasritt, karavan, boll, los, orm, vakt, ping, mumie, glas, matta, maskin } = o;
  return [
    [sol, ['mork']], lista(sol.dir), lista(sol.het), lista(sol.kvar),
    [solur, ['vinkel', 'slog', 'redo']],
    [port, ['hack', 'bla', 'gul', 'kvar', 'oppen']],
    lista(saft.kvar), lista(saft.hel), lista(saft.tryckt), lista(saft.kudde), lista(saft.flaska), ...alla(saft.klickar, 't'),
    [dyn, ['klar']], lista(dyn.tag),
    [grotta, ['kvar', 'lyft', 'gnag', 'bron', 'slocknat', 'ute']], lista(grotta.eld), lista(grotta.hog), lista(grotta.radd), ...alla(grotta.svarm, 'x', 'z', 'tid', 'samlad', 'lockad'),
    [vilar, ['dadlar', 'spott']], lista(vilar.f), lista(vilar.ork), lista(vilar.hort),
    [ryggar, ['tid']], lista(ryggar.drog),
    [oasritt, ['y', 'takt', 'fart', 'star']],
    [karavan, ['fart', 'gatt', 'mumsar', 'nya']],
    [boll, ['z', 'y', 'rullat', 'tid', 't', 'stark', 'hel', 'sprickor']],
    ...alla(los.nere, 's', 'tid', 'dragen', 'fran'), lista(los.plats),
    [orm, ['tid', 'rest', 'ton']], ...alla(orm.pa, 'f', 'y', 'kvar'),
    [vakt, ['oppen']],
    [ping, ['tid', 'flyg', 'sikte']], lista(ping.vinklar),
    [mumie, ['x', 'tid']],
    [glas, ['tid', 'gong', 'vrid', 'snurr', 'rullat', 'vipp']], lista(glas.niva), ...alla(glas.inne, 'x', 'y', 'a', 'sand'),
    [matta, ['tid', 'drag', 'rull', 'sand']], lista(matta.sonder), lista(matta.krokad), ...matta.hopp.map((h): Rad => [h, ['0']]),
    [maskin, ['tid']],
  ];
}
