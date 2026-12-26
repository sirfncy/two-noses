import type { Havet } from './havet';

type Rad = [sak: object, tal: string[]];
/** Alla platser i en lista med tal. */
const lista = (q: readonly unknown[]): Rad => [q, q.map((_, i) => `${i}`)];
const alla = <T extends object>(q: readonly T[], ...tal: string[]): Rad[] => q.map((s) => [s, tal]);

/** Allt i Korallrevet som flyttar sig och som bilden läser rakt av. Det glider mellan stegen, så att det inte hackar på en snabb skärm. Tal som hoppar står still av sig själva (se `mellanlagen.ts`). */
export function havsglid(hav: Havet): Rad[] {
  const { revet: r, hajen, ubat, simning } = hav, rader: Rad[] = [[simning, ['spand', 'runt', 'varv']], [r, ['oppen']], lista(r.rap), ...r.spon.flatMap((s): Rad[] => [lista(s.boj), [s, ['ner', 'ringt']], [s.ben, ['y', 'tid']]]), ...alla(r.snackor, 'x', 'z', 'vrid', 'glipa', 'tid', 'skutt', 'kittel', 'drag', 'instangd', 'skrattar', 'gerUpp', 'glant'), ...alla(r.maneter, 'tid')];
  const { propp, draken, ankare, jatte, bat, blas, krabban, fors, rockan, hyss, portljus } = r;
  if (propp) rader.push([propp, ['tid', 'lindat']]);
  if (draken) rader.push([draken, ['tid', 'r', 'v', 'y', 'hallit']], ...draken.strommar.flatMap((s): Rad[] => [[s, ['styrka', 'sedan', 'lyft']], lista(s.tagna), lista(s.luckor)]));
  if (ankare) rader.push([ankare, ['z', 'tid', 'drar']]);
  if (jatte) rader.push([jatte, ['y', 'topp', 'tid']]);
  if (bat) rader.push([bat, ['y', 'lutning', 'tid']], lista(bat.luft), lista(bat.pust));
  if (blas) rader.push([blas, ['tid', 'bubbla', 'rund', 'los', 'stiget']]);
  if (portljus) rader.push([portljus, ['ljus', 'topp', 'sedan']], lista(portljus.inne), [portljus.plats, ['x', 'y', 'z']]);
  if (krabban) rader.push([krabban, ['tid', 'vakt']], [krabban.mal, ['x', 'z']]);
  if (fors) rader.push([fors, ['tid', 'fart', 'stot', 'volt']], [fors.mitt, ['x', 'z', 'vx']], lista(fors.tagna), lista(fors.sidled), lista(fors.lucka));
  if (rockan) rader.push([rockan, ['x', 'y', 'z', 'vx', 'vy', 'fart', 'lut', 'kraft', 'd', 'tid']]);
  if (hyss) rader.push(lista(hyss.blas), lista(hyss.peruk), ...alla(hyss.krabbor, 'tid'));
  if (hajen) rader.push([hajen, ['x', 'y', 'z', 'kurs', 'lutning', 'fart', 'gap', 'tid', 'yr']], lista(hajen.tat), lista(hajen.ljud), lista(hajen.sparkTid), ...alla(hajen.grenar, 'drag', 'tid', 'smack'), ...alla(hajen.fiskar, 'laddad', 'blast', 'bonk'));
  if (ubat) rader.push([ubat.tittut, ['tid', 'lyst', 'puttade']], lista(ubat.tittut.fram), lista(ubat.tittut.slappt));
  if (ubat) rader.push([ubat, ['u', 'v', 'kurs', 'lutning', 'rull', 'lampa', 'tid', 'stim', 'blackfisk', 'murana', 'dunk']], [ubat.pos, ['x', 'y', 'z']], [ubat.glid, ['x', 'y', 'z', 't']], [ubat.kista, ['u']], ...alla(ubat.luckor, 'oppen'), lista(ubat.lyktor), ...alla(ubat.lackor, 'tid'));
  return rader;
}
