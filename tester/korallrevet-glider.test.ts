import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { Styrning } from '../src/regler/styrning';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { korallrevet as b } from '../src/varldar/korallrevet';
import { spelare } from './spela';

globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { skapa, vidSkal } = spelare(b);

test('allt som rör sig i revet har ett eget läge i varje bild på en snabb skärm, och får tillbaka sitt riktiga efteråt', async () => {
  const rort = new Map<string, number>(), hopp = new Map<string, number>(), stilla: string[] = [], ryck: string[] = [];
  for (const n of [0, 1, 2, 3]) {
    const v = await skapa(vidSkal(n, n ? lostaFore(b, n) : [])), h = havet(v)!, r = h.revet, k = [new Kompis(true), new Kompis(true)], m = new Mellanlagen();
    // Det som bär hundarna, jagar dem eller dras av dem: varje sak och talen som bilden läser.
    const saker: [string, Record<string, number>, string[]][] = ([['ankaret', r.ankare, ['z']], ['båten', r.bat, ['y']], ['krabban', r.krabban, ['vakt']], ['strömmen', r.fors?.mitt, ['x', 'z']], ['rockan', r.rockan, ['x', 'y', 'z']], ['hajen', h.hajen, ['x', 'z']], ['ubåten', h.ubat?.pos, ['x', 'y', 'z']], ['lampan', h.ubat, ['lampa', 'kurs']], ['luckorna', r.draken?.strommar[2].luckor, ['0']]] as [string, unknown, string[]][]).filter(([, q]) => q).map(([namn, q, tal]) => [namn, q as Record<string, number>, tal]);
    for (let s = 0; s < 60 * 110; s++) {
      const fore = saker.map(([, q, tal]) => tal.map((t) => q[t]));
      m.minns(v);
      const hundar = v.hundar.map(({ x, y, z, vinkel, snurr }) => ({ x, y, z, vinkel, snurr }));
      v.steg([k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning]);
      // Hundarna flyttas aldrig mer än en halv meter, och vänder sig aldrig tvärt, i ett enda steg. Ett helt varv är samma håll.
      v.hundar.forEach((q, i) => {
        const f = hundar[i], varv = (a: number) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
        if (q.bubbla > 0) return;
        const langt = Math.hypot(q.x - f.x, q.y - f.y, q.z - f.z), vrid = Math.max(varv(q.vinkel - f.vinkel), varv(q.snurr - f.snurr));
        if (langt > 0.5 || vrid > 0.9) ryck.push(`${n} hund ${i} vid ${(s / 60).toFixed(2)} s: ${langt.toFixed(2)} m, ${vrid.toFixed(2)} rad`);
      });
      v.handelser.length = 0;
      const nu = saker.map(([, q, tal]) => tal.map((t) => q[t]));
      m.rita(v, 0.5, () => saker.forEach(([namn, q, tal], i) => tal.forEach((t, j) => {
        const a = fore[i][j], c = nu[i][j];
        if (Math.abs(c - a) < 1e-4 || Math.abs(c - a) > 0.6) return;
        rort.set(namn, (rort.get(namn) ?? 0) + 1);
        if (q[t] === c && Math.abs(c - a) > 0.1) return void hopp.set(namn, (hopp.get(namn) ?? 0) + 1);
        if (Math.abs(q[t] - (a + c) / 2) > 1e-6) stilla.push(`${namn}.${t}`);
      })));
      saker.forEach(([namn, q, tal], i) => tal.forEach((t, j) => q[t] !== nu[i][j] && stilla.push(`${namn}.${t} efteråt`)));
    }
  }
  expect([...new Set(stilla)]).toEqual([]);
  // Det som rycker till hoppar i bild också, men bara i just det steget. Annars skulle det hacka hela tiden.
  expect([...hopp].filter(([namn, n]) => n > 3 + rort.get(namn)! * 0.05)).toEqual([]);
  expect(ryck).toEqual([]);
  // Provet ska verkligen ha sett dem röra sig.
  for (const namn of ['ankaret', 'båten', 'krabban', 'strömmen', 'rockan', 'hajen', 'ubåten', 'lampan', 'luckorna']) expect({ namn, rort: (rort.get(namn) ?? 0) > 20 }).toEqual({ namn, rort: true });
}, 300000);
