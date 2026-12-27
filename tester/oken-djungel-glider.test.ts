import { expect, test } from 'vitest';
import type { Bana } from '../src/regler/bana';
import { iDjungeln } from '../src/regler/djungeln';
import { iOknen } from '../src/regler/oknen';
import { Kompis } from '../src/regler/kompis';
import type { Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { djungeln } from '../src/varldar/djungeln';
import { oken } from '../src/varldar/oknen';
import { spelare } from './spela';

type Sak = [namn: string, sak: object, tal: string[]];
/** Det som bär hundarna, jagar dem eller dras av dem. Bilden läser de här talen rakt av. */
const saker: Record<string, (v: Varld) => Sak[]> = {
  djungeln: (v) => {
    const d = iDjungeln(v);
    return [
      ['kranen', d.kran, ['vinkel', 'huvud']], ['flocken', d.flock.stigar[0].u, ['3']], ['gungan', d.gunga, ['fas', 'ut']], ['stenarna', d.sten.rum[1].stenar[0], ['x', 'z']], ['klubban', d.klubba, ['vinkel']], ['klubbans sten', d.klubba.sten, ['x', 'z']],
      ['ritten', d.ritt.djur[0], ['z']], ['ägget', d.agg, ['u', 'y']], ['flygödlan', d.odla.odlor[0], ['x', 'y', 'z']], ['rovödlan', d.rov.odlor[0], ['x', 'z']], ['lianen', d.lian.l[0], ['v']], ['krokodilen', d.krok.krokar[0], ['x', 'y', 'gap']],
      ['foten', d.rex, ['fot', 'lyft']], ['jakten', d.jakt, ['z', 'avst']], ['forsen', d.fors, ['s', 'x', 'varme']], ['helikoptern', d.heli.p, ['0', '1', '2']],
    ];
  },
  oken: (v) => {
    const o = iOknen(v);
    return [['visaren', o.solur, ['vinkel']], ['porten', o.port, ['bla', 'gul', 'oppen']], ['bron', o.grotta, ['bron']], ['fladdermössen', o.grotta.svarm[0], ['x', 'z', 'samlad']], ['bollen', o.boll, ['y', 'z', 'rullat']], ['mumien', o.mumie, ['x']], ['timglaset', o.glas, ['vrid', 'snurr']], ['mattan', o.matta, ['rull', 'sand']]];
  },
};

test.each<[Bana]>([[djungeln], [oken]])('allt som rör sig har ett eget läge i varje bild på en snabb skärm, och får tillbaka sitt riktiga efteråt', async (bana) => {
  const { skapa } = spelare(bana), v = await skapa(), k = [new Kompis(true), new Kompis(true)], m = new Mellanlagen(), lista = saker[bana.id](v), rort = new Map<string, number>(), hopp = new Map<string, number>(), stilla = new Set<string>();
  const las = () => lista.map(([, q, tal]) => tal.map((t) => (q as Record<string, number>)[t]));
  for (let s = 0; s < 60 * 460 && !v.klar; s++) {
    const fore = las();
    m.minns(v);
    v.steg([k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning]);
    v.handelser.length = 0;
    const nu = las();
    m.rita(v, 0.5, () => las().forEach((rad, i) => rad.forEach((varde, j) => {
      const [a, b] = [fore[i][j], nu[i][j]], namn = lista[i][0];
      if (Math.abs(b - a) < 1e-4 || Math.abs(b - a) > 0.6) return;
      rort.set(namn, (rort.get(namn) ?? 0) + 1);
      if (varde === b && Math.abs(b - a) > 0.1) return void hopp.set(namn, (hopp.get(namn) ?? 0) + 1);
      if (Math.abs(varde - (a + b) / 2) > 1e-6) stilla.add(`${namn}.${lista[i][2][j]}`);
    })));
    las().forEach((rad, i) => rad.forEach((varde, j) => varde !== nu[i][j] && stilla.add(`${lista[i][0]}.${lista[i][2][j]} efteråt`)));
  }
  expect(v.klar).toBe(true);
  expect([...stilla]).toEqual([]);
  // Det som rycker till hoppar i bild också, men bara i just det steget. Annars skulle det hacka hela tiden.
  expect([...hopp].filter(([namn, n]) => n > 3 + rort.get(namn)! * 0.05)).toEqual([]);
  // Provet ska verkligen ha sett dem röra sig.
  expect(lista.map(([namn]) => namn).filter((namn) => (rort.get(namn) ?? 0) < 15)).toEqual([]);
}, 300000);
