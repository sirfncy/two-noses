import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { kontoret as laget } from '../src/regler/kontoret';
import { Mellanlagen } from '../src/spelskarm/mellanlagen';
import { kontoret } from '../src/varldar/kontoret';
import { spelare } from './spela';

/** En snabb skärm visar hundratjugo bilder i sekunden, men reglerna tar sextio steg. Allt som rör sig på kontoret ska därför ha ett läge mitt emellan. */
test('allt som rör sig på kontoret har ett eget läge i varje bild, och inget glider när det börjar om', async () => {
  const v = await spelare(kontoret).skapa(), k = [new Kompis(true), new Kompis(true)], q = laget(v), lagen = new Mellanlagen(), rort = new Set<object>(), fel = new Set<string>(), antal = new Map<string, number>(), hopp = new Map<string, number>();
  const vad: Record<string, object> = { racet: q.race, roboten: q.robot, planet: q.flyg, musen: q.mus, halslagaren: q.halslag, hamstern: q.halslag.hamster, svangdorren: q.dorr, hissen: q.hiss, vagnen: q.final.vagn, katten: q.katt.kropp, skuggan: q.katt.tassar.skugga, svansen: q.katt.garn, stolen: q.katt.kropp.stol, pricken: q.katt.laser.prick, dammsugaren: q.hyss.damm };
  for (let n = 0; n < 560 / INST.steg && !v.klar; n++) {
    lagen.minns(v);
    const fore = new Map((v.egna.glider?.() ?? []).map(([sak, tal]) => [sak, tal.map((t) => (sak as Record<string, number>)[t])]));
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    const nu = v.egna.glider!().map(([sak, tal]) => ({ sak: sak as Record<string, number>, tal, efter: tal.map((t) => (sak as Record<string, number>)[t]) }));
    lagen.rita(v, 0.5, () => {
      for (const { sak, tal, efter } of nu) tal.forEach((t, i) => {
        const f = fore.get(sak)?.[i];
        if (f === undefined || f === efter[i]) return;
        rort.add(sak);
        const namn = `${sak.constructor.name}.${t}`;
        antal.set(namn, (antal.get(namn) ?? 0) + 1);
        if (sak[t] === efter[i] && Math.abs(efter[i] - f) > 0.1 && Math.abs(efter[i] - f) < 0.6) return void hopp.set(namn, (hopp.get(namn) ?? 0) + 1);
        if (Math.abs(sak[t] - (f + efter[i]) / 2) > 1e-9) fel.add(`${sak.constructor.name}.${t} står still`);
        if (Math.abs(efter[i] - f) > 0.7) fel.add(`${sak.constructor.name}.${t} hoppar ${(efter[i] - f).toFixed(1)}`);
      });
    });
    // Efteråt är allt tillbaka på sin riktiga plats, annars skulle bilden ändra spelet.
    for (const { sak, tal, efter } of nu) tal.forEach((t, i) => { if (sak[t] !== efter[i]) fel.add(`${sak.constructor.name}.${t} blev kvar`); });
  }
  expect({ klar: v.klar, fel: [...fel] }).toEqual({ klar: true, fel: [] });
  // Det som rycker till hoppar i bild också, men bara i just det steget. Annars skulle det hacka hela tiden.
  expect([...hopp].filter(([namn, n]) => n > 12 + antal.get(namn)! * 0.05)).toEqual([]);
  expect(Object.entries(vad).filter(([, sak]) => !rort.has(sak)).map(([namn]) => namn)).toEqual([]);
});
