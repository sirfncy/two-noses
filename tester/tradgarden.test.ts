import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { BO, kanterna, SKAL } from '../src/regler/bana';
import { kant } from '../src/regler/kusten';
import { stenradie } from '../src/regler/bumling';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { Varld, type Sparat } from '../src/regler/varld';
import { PLATSER } from '../src/spelskarm/nyckelpigan';
import { tradgarden } from '../src/varldar/tradgarden';
import { stall } from './spela';

// En hel genomspelning tar några sekunder, och längre när datorn har annat för sig.
const skapa = async (sparat?: Sparat) => {
  const v = await Varld.skapa(HUNDAR, tradgarden, sparat);
  v.auto[0] = v.auto[1] = true;
  return v;
};
/** Två datorstyrda hundar spelar. Den lösningen är alltid exakt likadan. */
async function spela(o: { bara?: 0 | 1; sparat?: Sparat; sekunder?: number; extra?: boolean; till?: (v: Varld) => boolean; varje?: (v: Varld) => void } = {}) {
  const v = await skapa(o.sparat);
  const k = [new Kompis(true, o.extra), new Kompis(true, o.extra)];
  const slut = (o.sekunder ?? 300) / INST.steg;
  let n = 0;
  for (; n < slut && !v.klar && !o.till?.(v); n++) {
    const s = ([0, 1] as const).map((i): Styrning => (o.bara === undefined || o.bara === i ? k[i].las(v, i) : STILLA));
    v.steg([s[0], s[1]]);
    o.varje?.(v);
  }
  return { v, tid: n * INST.steg, moment: v.moment()?.id, lage: v.hundar.map((h) => [h.x, h.y, h.z].map((q) => +q.toFixed(1))) };
}
const vidSkal = (skal: number, losta: string[] = []): Sparat => ({ v: 2, bana: 'tradgarden', skal, losta, godis: [], ben: [], klar: false });
const START: Sparat[] = [
  vidSkal(0), vidSkal(2, ['droppe', 'snigel']), vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren']),
  vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2']),
];

test('två hundar klarar hela Trädgården', async () => {
  const lostEfter: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; if (m !== sist) lostEfter[(sist = m)] = Math.round(v.stegNr * INST.steg); } });
  console.log(lostEfter);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
});

test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});

test('en hund ensam klarar ingen av scenerna', async () => {
  for (const [n, sparat] of START.entries())
    for (const bara of [0, 1] as const) {
      const r = await spela({ bara, sparat, sekunder: 60 });
      expect({ n, bara, kom: r.v.hundar[bara].z > [-70, -150, -183, -312][n] || !r.v.humla.framme && n === 3 }).toEqual({ n, bara, kom: true });
      expect(r.v.klar).toBe(false);
    }
});

test('samma spel ger exakt samma resultat', async () => {
  const a = await spela({ sekunder: 40 }), b = await spela({ sekunder: 40 });
  expect(JSON.stringify(a.v.hundar)).toBe(JSON.stringify(b.v.hundar));
});

test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(tradgarden.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = tradgarden.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => {
      expect(Math.hypot(h.x - p.x, h.z - p.z)).toBeLessThan(2);
      expect(Math.abs(h.y - p.y)).toBeLessThan(0.1);
    });
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});

test('85 godisar, lika många i varje scen, och alla går att nå', async () => {
  const g = tradgarden.godis;
  expect(g.length).toBe(85);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([21, 22, 21, 21]);
  expect(g.filter((q) => q.under || q.jord).length).toBe(8);
  const fel: number[] = [];
  g.forEach((q, i) => {
    const luft = q.z < -199 && q.z > -312;
    const h = tradgarden.humla!;
    if (luft) {
      if (Math.abs(q.x) > h.bredd || q.y < h.yMin || q.y > h.yMax) fel.push(i);
      return;
    }
    // Det som hänger över svamparna och gungbrädan prövas för sig.
    if (q.y > 2 && tradgarden.hyss.some((s) => s.typ === 'svamp' && Math.hypot(q.x - s.x, q.z - s.z) < (s.hopp ? 4 : 1.2))) return;
    if (tradgarden.vippor.some((w) => q.z === w.z && q.y > w.till[1] + 1)) return;
    // Något att stå på under godiset, och inget block som sitter i vägen.
    const inuti = tradgarden.block.some((b) => { const [x0, x1, z0, z1] = kanterna(b); return b.typ !== 'mark' && b.typ !== 'hylla' && q.x > x0 - 0.3 && q.x < x1 + 0.3 && q.z > z0 - 0.3 && q.z < z1 + 0.3 && q.y < b.topp; });
    const toppar = [
      ...tradgarden.block.filter((b) => (b.typ === 'mark' || b.typ === 'hylla') && Math.abs(q.x - b.x) <= b.b / 2 && Math.abs(q.z - b.z) <= b.d / 2).map((b) => b.topp + ((b.slutt ?? b.topp) - b.topp) * (0.5 - (q.z - b.z) / b.d)),
      ...tradgarden.tunga.filter((b) => b.farja && Math.abs(q.x - b.farja[0]) < INST.bat.bredd && q.z < b.till[1] && q.z > b.farja[1]).map(() => 0.25),
      ...tradgarden.blommor.filter((b) => !b.tulpan && Math.hypot(q.x - b.x, q.z - b.z) < b.r).map((b) => b.y),
      ...tradgarden.kanna!.morotter.filter((m) => Math.hypot(q.x - m.x, q.z - m.z) < m.r).map((m) => m.topp),
    ];
    const topp = Math.max(...toppar);
    if (inuti || !(q.y - topp > 0.3 && q.y - topp < 1.2)) fel.push(i);
  });
  expect(fel).toEqual([]);
});

test('den som ramlar i vattnet får en bubbla och kommer tillbaka', async () => {
  const v = await skapa();
  v.auto[0] = false;
  let bubbla = false;
  for (let i = 0; i < 60 * 10; i++) {
    v.steg([{ ...STILLA, z: bubbla ? 0 : -1 }, STILLA]);
    bubbla ||= v.hundar[0].bubbla > 0;
  }
  expect(bubbla).toBe(true);
  expect(v.hundar[0]).toMatchObject({ bubbla: 0, paMarken: true });
  expect(v.hundar[0].z).toBeGreaterThan(-16);
});

test('datorns hund stannar vid vattnet i stället för att ramla i', async () => {
  const v = await skapa();
  for (let i = 0; i < 600; i++) {
    v.steg([{ ...STILLA, z: -1, x: Math.sin(i / 30) * 0.4 }, { ...STILLA, z: -1 }]);
    expect(v.hundar[0].bubbla + v.hundar[1].bubbla).toBe(0);
  }
});

test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  // Spelaren följer momenten som en människa skulle göra, datorn är en vanlig kompis.
  for (const dator of [0, 1] as const) {
    const v = await skapa();
    const jag = new Kompis(true), ai = new Kompis();
    let n = 0;
    for (; n < 400 / INST.steg && !v.klar; n++) {
      const s = ([0, 1] as const).map((i) => (i === dator ? ai : jag).las(v, i));
      // Människan springer vidare själv när momentet inte kräver något.
      const i = dator ? 0 : 1, m = v.moment();
      if (m && !s[i].x && !s[i].z && !s[i].formaga && !s[i].hallerFormaga && !v.humla.flyger && v.hundar[i].z > m.z + 6) s[i] = { ...s[i], z: -1, x: Math.max(-1, Math.min(1, -v.hundar[i].x * 0.4)) };
      v.steg([s[0], s[1]]);
    }
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
  }
});

/** Går mot en punkt och hoppar hela tiden om det behövs. */
const mot = (v: Varld, i: 0 | 1, x: number, z: number, hopp = false): Styrning => {
  const h = v.hundar[i], dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
  return d < 0.12 ? STILLA : { ...STILLA, x: (dx / d) * Math.min(1, d), z: (dz / d) * Math.min(1, d), hopp: hopp && h.paMarken ? 1 : 0 };
};
test('hyllan är för hög för Echo, men inte för Kåda eller från Kådas rygg', async () => {
  for (const auto of [false, true]) {
    const topp = [0, 0];
    for (const i of [0, 1] as const) {
      const v = await skapa();
      v.auto[0] = v.auto[1] = auto;
      for (let n = 0; n < 900; n++) {
        const s: [Styrning, Styrning] = [STILLA, STILLA];
        s[i] = n < 260 ? mot(v, i, 10, -3) : mot(v, i, 10, -7, !auto);
        v.steg(s);
        if (v.hundar[i].paMarken) topp[i] = Math.max(topp[i], v.hundar[i].y);
      }
    }
    expect(topp[0]).toBeLessThan(0.2);
    expect(topp[1]).toBeGreaterThan(1.4);
  }
  // Kåda ställer sig vid hyllan. Echo hoppar upp på ryggen och vidare.
  const v = await skapa();
  v.auto[0] = v.auto[1] = false;
  let uppe = 0;
  for (let n = 0; n < 1100; n++) {
    v.steg([n < 420 ? mot(v, 0, 10, -2.4) : mot(v, 0, 10, v.hundar[0].y > 1.15 ? -7 : -5, v.hundar[0].z < -3.2), mot(v, 1, 10, -5)]);
    if (v.hundar[0].paMarken) uppe = Math.max(uppe, v.hundar[0].y);
  }
  expect(uppe).toBeGreaterThan(1.4);
});

test('båda hundarna kan springa upp på vattenskålen och över den', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(1, ['droppe'])), s = tradgarden.skalar[1], h = v.hundar[i];
    let hogst = 0;
    const styr = (x: number, z = 0) => { const st = [STILLA, STILLA]; st[i] = { ...STILLA, x, z }; v.steg([st[0], st[1]]); hogst = Math.max(hogst, h.y); };
    // In från sidan, upp på skålen och stanna mitt på.
    const at = Math.sign(s.x - h.x);
    for (let n = 0; n < 240 && Math.abs(h.x - s.x) > 0.15; n++) styr(at * 0.7);
    for (let n = 0; n < 30; n++) styr(0);
    expect(h.y).toBeGreaterThan(SKAL.hojd - 0.07);
    expect(h.paMarken).toBe(true);
    for (let n = 0; n < 22; n++) styr(0, 1);
    expect(h.y).toBeLessThan(0.05);
    expect(h.z - s.z).toBeGreaterThan(1.2);
    expect(hogst).toBeLessThan(SKAL.hojd + 0.1);
  }
});

test('i lerpölen rullar sig hunden i stället', async () => {
  const p = tradgarden.hyss.filter((h) => h.typ === 'pol')[1], v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren']));
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 300 && v.handling(0).typ !== 'rulla'; n++) v.steg([mot(v, 0, p.x, p.z), STILLA]);
  expect(v.handling(0).typ).toBe('rulla');
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  expect(v.hundar[0]).toMatchObject({ antalRull: 1, antalFormaga: 0 });
});
test('jordhögar och pölar ligger aldrig i vägen för ett pussel', () => {
  // Där skall eller klibb behövs får knappen inte göra något annat.
  const platser = tradgarden.godis.filter((g) => g.jord).map((g) => ({ x: g.x, z: g.z, r: 2 }));
  const viktigt = [...tradgarden.blommor, ...tradgarden.rotter, ...tradgarden.tunga, ...tradgarden.portar.map((p) => p.knapp), tradgarden.sak!];
  for (const p of [...platser, ...tradgarden.hyss.filter((h) => h.typ === 'pol')]) for (const q of viktigt) expect(Math.hypot(p.x - q.x, p.z - q.z) - p.r).toBeGreaterThan(1.5);
});

test('mellan blommorna måste man hoppa, och det räcker med ett hopp', () => {
  const land = tradgarden.block.filter((b) => b.typ === 'mark').flatMap((b) => [b.z + b.d / 2, b.z - b.d / 2]);
  const rader = [['a1', 'a2'], ['b1', 'b2'], ['c1', 'c2', 'c3']].map((r) => r.map((id) => tradgarden.blommor.find((b) => b.id === id)!));
  for (const rad of rader) {
    const glapp = rad.slice(1).map((b, i) => Math.hypot(b.x - rad[i].x, b.z - rad[i].z) - b.r - rad[i].r);
    const strand = [rad[0], rad.at(-1)!].map((b) => Math.min(...land.map((z) => Math.abs(z - b.z))) - b.r);
    for (const g of [...glapp, ...strand]) {
      expect(g).toBeGreaterThan(0.95);
      expect(g).toBeLessThan(2.3);
    }
  }
});
test('blommorna turas om: varje väg på tid behöver båda hundarnas knapp', async () => {
  for (const rad of [['a1', 'a2'], ['b1', 'b2']]) expect(new Set(rad.map((id) => tradgarden.blommor.find((b) => b.id === id)!.vackare ?? 'skall')).size).toBe(2);
  for (const i of [0, 1] as const) {
    const v = await skapa();
    v.auto[0] = v.auto[1] = false;
    for (let n = 0; n < 200; n++) { const s = [STILLA, STILLA]; s[i] = mot(v, i, 0, -14); v.steg([s[0], s[1]]); }
    const s = [STILLA, STILLA];
    s[i] = { ...STILLA, formaga: 1 };
    v.steg([s[0], s[1]]);
    expect(['a1', 'a2'].map((id) => v.blomma(id).kvar > 0)).toEqual(i === v.med('skall') ? [true, false] : [false, true]);
  }
});
test('datorns lilla hund hittar till rankans blommor, var på stranden den än står', async () => {
  const rot = tradgarden.rotter[0];
  for (const [x, z] of [[-3.8, -77.6], [-2.9, -77.8], [-8, -76.5], [5, -77.4]]) {
    const v = await skapa(vidSkal(2, ['droppe', 'snigel'])), k = new Kompis();
    v.auto[1] = false;
    v.ensam = 1;
    stall(v, 0, x, z);
    stall(v, 1, rot.x, rot.z);
    // Spelaren håller i rankan hela tiden.
    for (let n = 0; n < 60 * 20 && v.hundar[0].z > -87.6; n++) v.steg([k.las(v, 0), { ...STILLA, formaga: n === 60 ? 1 : 0, hallerFormaga: n >= 60 }]);
    expect({ x, z, over: v.hundar[0].z < -87 }).toEqual({ x, z, over: true });
  }
});
test('blommorna på rankan öppnas av den som håller i den, utan skall', async () => {
  const v = await skapa(vidSkal(2, ['droppe', 'snigel'])), rot = tradgarden.rotter[0], pa = tradgarden.blommor.filter((b) => b.rot === rot.id).map((b) => v.blomma(b.id));
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, 0.3, -77);
  stall(v, 1, rot.x - 0.4, rot.z);
  const steg = (e: Partial<Styrning>, k: Partial<Styrning>, s: number) => { for (let n = 0; n < s * 60; n++) v.steg([{ ...STILLA, ...(n ? {} : e) }, { ...STILLA, ...k }]); };
  const oppna = () => pa.map((q) => q.kvar > 0);
  // Varken ett skall eller ett kort tryck räcker.
  steg({ formaga: 1 }, {}, 1);
  expect(oppna()).toEqual([false, false, false]);
  steg({}, { hallerFormaga: true }, 0.25);
  expect(oppna(), 'en i taget från land').toEqual([true, false, false]);
  steg({}, { hallerFormaga: true }, 3);
  expect(oppna()).toEqual([true, true, true]);
  expect(pa.every((q) => q.haller)).toBe(true);
  // Rankan tas i munnen, med nosen mot ormbunken där den växer.
  expect([v.hundar[1].fast, v.hundar[1].mun]).toEqual(['rot', true]);
  expect(Math.sin(v.hundar[1].vinkel)).toBeGreaterThan(0.95);
  steg({}, {}, 1.2);
  expect(oppna(), 'släppt').toEqual([false, false, false]);
  // De har färgen på den som öppnar dem.
  expect(pa.map((q) => q.b.vackare)).toEqual(['klibb', 'klibb', 'klibb']);
});
test('en blomma stänger sig inte under tassarna', async () => {
  const v = await skapa();
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 200; n++) v.steg([mot(v, 0, -0.5, -14.4), STILLA]);
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  v.auto[0] = true;
  for (let n = 0; n < 60 * 12; n++) v.steg([mot(v, 0, -0.5, -17.5), STILLA]);
  expect({ y: +v.hundar[0].y.toFixed(1), bubbla: v.hundar[0].bubbla }).toEqual({ y: 0.1, bubbla: 0 });
});
test('bara hålet i boets vägg går att springa igenom, och bara för den lilla hunden', async () => {
  const forbi = async (i: 0 | 1, x: number) => {
    const v = await skapa(vidSkal(3, ['droppe', 'snigel', 'arta']));
    v.auto[0] = v.auto[1] = false;
    const styr = (tx: number, tz: number) => { const s = [STILLA, STILLA]; s[i] = mot(v, i, tx, tz); v.steg([s[0], s[1]]); };
    for (let n = 0; n < 900; n++) styr(x, n < 700 ? -89 : -93);
    return Math.hypot(v.hundar[i].x + 10.5, v.hundar[i].z + 91.2 + BO.r) < BO.r - 0.3;
  };
  expect([await forbi(0, -10.5), await forbi(0, -11.7), await forbi(0, -9.3), await forbi(1, -10.5)]).toEqual([true, false, false, false]);
});
test('grodan hjälper den lilla hunden: ett skall och ärtskidan blir en bro', async () => {
  const v = await skapa(vidSkal(3, ['droppe', 'snigel'])), q = v.tung('arta'), platser = [JSON.stringify(v.grodplats(q))];
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 200; n++) v.steg([mot(v, 0, 5.6, -92.4), STILLA]);
  expect(q.klar).toBe(false);
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  // Resten sköter grodan själv, hopp för hopp, och sedan faller skidan i sin egen takt.
  let n = 0, faller = 0;
  for (; n < 60 * 5 && !q.klar; n++) {
    v.steg([STILLA, STILLA]);
    platser.push(JSON.stringify(v.grodplats(q)));
    faller ||= q.fall ? n : 0;
  }
  expect(q.klar).toBe(true);
  expect(n * INST.steg).toBeLessThan(4);
  // Bilden och reglerna faller lika fort, och det tar mer än en sekund.
  expect((n - faller) * INST.steg).toBeGreaterThan(1.5);
  expect(new Set(platser).size).toBe(3);
  expect(v.handelser.filter((h) => h.typ === 'valter' || h.typ === 'bro').map((h) => h.typ)).toEqual(['valter', 'bro']);
});
test('ingen kommer över vattnet innan ärtskidan ligger ner', async () => {
  for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(3, ['droppe', 'snigel'])), q = v.tung('arta');
    v.auto[0] = v.auto[1] = false;
    stall(v, 0, 5.6, -92.4);
    if (i) stall(v, 1, 4, -90.4 + 13.4);
    v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
    // Den ena försöker springa över hela tiden, från sin sida.
    let over = false, langst = 0;
    for (let n = 0; n < 60 * 6; n++) {
      const s: [Styrning, Styrning] = [STILLA, STILLA];
      s[i] = mot(v, i, 4, i ? -92 : -76);
      v.steg(s);
      const h = v.hundar[i], pa = h.paMarken && h.z < -78 + 0.35 - kant(tradgarden, -78, h.x) - 1 && h.z > -88 + kant(tradgarden, -88, h.x) + 0.35;
      if (!q.klar) (over ||= pa), (langst = Math.max(langst, h.bubbla));
    }
    expect({ i, over, klar: q.klar }).toEqual({ i, over: false, klar: true });
  }
});
test('datorns Echo väntar vid kanten tills bron ligger nere, och springer sedan inte tillbaka', async () => {
  const v = await skapa(vidSkal(3, ['droppe', 'snigel'])), q = v.tung('arta'), ai = new Kompis();
  stall(v, 0, 7, -92);
  stall(v, 1, 4, -76);
  let bubblor = 0, klarSedan = 0, tillbaka = false;
  for (let n = 0; n < 60 * 14; n++) {
    v.steg([ai.las(v, 0), q.klar && v.hundar[1].z > -90 ? mot(v, 1, 4, -92) : STILLA]);
    if (v.hundar[0].bubbla) bubblor++;
    if (q.klar) klarSedan++;
    tillbaka ||= v.hundar[0].z > -86.8;
  }
  expect({ klar: q.klar, bubblor, tillbaka, van: v.hundar[1].z < -88 }).toEqual({ klar: true, bubblor: 0, tillbaka: false, van: true });
});
test('båten glider ner i vattnet av sig själv när den har kommit ut över kanten', async () => {
  const v = await skapa(vidSkal(3, ['droppe', 'snigel', 'arta', 'port0'])), q = v.tung('kruka'), [, till] = q.t.till, start = q.t.z;
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, 5, -106);
  stall(v, 1, 0, start + 2.2);
  let slappt = 0, n = 0;
  // Kåda puttar tills båten börjar glida, och släpper sedan.
  for (; n < 60 * 12 && !q.klar; n++) {
    const kvar = q.z - till;
    if (!slappt && kvar < q.t.glid! - 0.01) slappt = n;
    v.steg([STILLA, slappt ? STILLA : { ...STILLA, z: -1 }]);
    if (slappt) expect(q.knuffas).toBe(false);
  }
  expect({ klar: q.klar, z: q.z, plask: v.handelser.some((h) => h.typ === 'plask') }).toEqual({ klar: true, z: till, plask: true });
  expect((n - slappt) * INST.steg).toBeLessThan(1.2);
  expect(v.hundar[1].bubbla).toBe(0);
});
test('varje hund vattnar sin egen morot från sin egen platta, och den sista gräver de fram', async () => {
  const k = tradgarden.kanna!, v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren'])), H = INST.handling;
  const vuxna = () => v.morotter.map((m) => m.vuxen >= 1), platta = (vem: string) => k.plattor.find((p) => p.vem === vem)!;
  for (const [n, p] of k.plattor.entries()) for (const q of [...k.plattor.slice(n + 1), ...k.morotter]) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(p.r + q.r);
  // Vid kannan, på andra sidan gräset.
  stall(v, 0, -2, -166);
  stall(v, 1, 2, -166);
  const hall = (a: [number, number], b: [number, number], sek = 6) => { for (let n = 0; n < 60 * sek; n++) v.steg([mot(v, 0, ...a), mot(v, 1, ...b)]); };
  const L = platta('liten'), S = platta('stor');
  hall([-2, -166], [2, -166], 2);
  // Fel hund på plattan ger inget vatten, inte ens när den rätta också står där.
  hall([S.x, S.z], [L.x, L.z]);
  expect([vuxna(), v.kanna]).toEqual([[false, false, false], { tryckt: [false, false], mal: -1 }]);
  for (const p of [L, S]) {
    hall([p.x - 0.5, p.z], [p.x + 0.5, p.z], 4);
    expect([v.hundar.every((h) => Math.hypot(h.x - p.x, h.z - p.z) < p.r), vuxna(), v.kanna.mal]).toEqual([true, [false, false, false], -1]);
  }
  hall([L.x, L.z], [2, -166]);
  expect(vuxna()).toEqual([true, false, false]);
  hall([-2, -166], [S.x, S.z]);
  expect(vuxna()).toEqual([true, true, false]);
  // Den tredje lossnar lite för varje tag och skjuter upp först när båda har grävt sin halva.
  const m = k.morotter[2], q = v.morotter[2], hojder: number[] = [];
  hall([m.x - 1.1, m.z + 1.5], [m.x + 1.1, m.z + 1.5]);
  for (let tag = 0; tag < 2 * H.morotTag; tag++) {
    const i = (tag < H.morotTag ? 0 : 1) as 0 | 1;
    expect([v.handling(i).typ, vuxna()[2]]).toEqual(['grav', false]);
    const s = [STILLA, STILLA];
    s[i] = { ...STILLA, formaga: 1 };
    v.steg([s[0], s[1]]);
    hojder.push(q.vuxen);
    for (let n = 0; n < Math.round(H.gravTid / INST.steg) + 2; n++) v.steg([STILLA, STILLA]);
  }
  expect(hojder.every((h, n) => n === 0 || h > hojder[n - 1])).toBe(true);
  expect(vuxna()).toEqual([true, true, true]);
  expect(v.hundar.every((h) => Math.hypot(h.x - m.x, h.z - m.z) >= m.r)).toBe(true);
});
test('datorns hund bestämmer sig vid bäcken, den byter inte mål fram och tillbaka på stranden', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)];
  let byten = 0, forr = 0;
  for (let n = 0; n < 60 * 30 && v.hundar[1].z > -36; n++) {
    const s = [k[0].las(v, 0), k[1].las(v, 1)] as const, at = Math.sign(s[1].x);
    v.steg([s[0], s[1]]);
    if (v.moment()?.id !== 'bagen' || Math.abs(s[1].x) < 0.15) continue;
    if (at === -forr) byten++;
    forr = at;
  }
  expect(v.hundar[1].z).toBeLessThanOrEqual(-36);
  expect(byten).toBeLessThan(8);
});
test('den lilla som står på högen och tar det sista taget själv åker med upp, den hamnar aldrig inne i moroten', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1'])), m = tradgarden.kanna!.morotter[2], q = v.morotter[2];
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, m.x - 0.6, m.z + 0.6, 0.55);
  stall(v, 1, m.x, m.z + 1.8);
  for (let n = 0; n < 60 * 8 && q.vuxen < 1; n++) v.steg([{ ...STILLA, formaga: q.tag[1] >= 3 && n % 30 === 15 ? 1 : 0 }, { ...STILLA, formaga: n % 30 ? 0 : 1 }]);
  expect(q.vuxen).toBe(1);
  for (let n = 0; n < 30; n++) {
    expect(v.hundar[0].y).toBeGreaterThan(m.topp - 0.1);
    v.steg([STILLA, STILLA]);
  }
});
test('den som står på högen när moroten skjuter upp åker med upp', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1'])), m = tradgarden.kanna!.morotter[2];
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, m.x, m.z, 0.55);
  stall(v, 1, m.x, m.z + 1.8);
  for (let n = 0; n < 60 * 8 && v.morotter[2].vuxen < 1; n++) v.steg([{ ...STILLA, formaga: n % 30 === 15 ? 1 : 0 }, { ...STILLA, formaga: n % 30 ? 0 : 1 }]);
  for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]);
  expect({ paMarken: v.hundar[0].paMarken, y: +v.hundar[0].y.toFixed(1) }).toEqual({ paMarken: true, y: 3.1 });
});
test('hoppsvampen kastar bara högt nog när båda studsar på den, och sedan för alla', async () => {
  const s = tradgarden.hyss.find((h) => h.hopp)!, gras = tradgarden.block.find((b) => b.typ === 'mur' && b.b === tradgarden.bredd)!;
  const nytt = async () => { const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren'])); stall(v, 0, -3, s.z + 3); stall(v, 1, 3, s.z + 3); return v; };
  const bage = tradgarden.godis.flatMap((g, n) => (g.y > 2 && Math.hypot(g.x - s.x, g.z - s.z) < 4 ? [n] : [])), tagna = (v: Varld) => bage.map((n) => v.godis.has(n));
  expect(bage.length).toBe(3);
  for (const i of [0, 1] as const) {
    const v = await nytt();
    let topp = 0;
    for (let n = 0; n < 60 * 8; n++) {
      const st = [STILLA, STILLA];
      st[i] = v.hundar[i].y > 2 ? { ...STILLA, z: -1 } : mot(v, i, s.x, s.z);
      v.steg([st[0], st[1]]);
      topp = Math.max(topp, v.hundar[i].y);
    }
    // En ensam hund studsar, men aldrig över.
    expect(topp).toBeGreaterThan(2.5);
    expect(topp).toBeLessThan(gras.topp - 1);
    expect(v.hundar[i].z).toBeGreaterThan(gras.z);
    expect(tagna(v)).toEqual([true, false, false]);
  }
  const v = await nytt();
  // Bara den ena styr över. Den andra har kvar en vaken svamp och kan komma efter på egen hand.
  for (let n = 0; n < 60 * 6 && v.hundar[0].z > gras.z - 2; n++) v.steg([v.vakna.size && !v.hundar[0].paMarken && v.hundar[0].y > 1 ? { ...STILLA, z: -1 } : mot(v, 0, s.x - 0.5, s.z), mot(v, 1, s.x + 0.5, s.z)]);
  expect(v.hundar[0].z).toBeLessThan(gras.z - 1);
  expect(v.hundar[1].z).toBeGreaterThan(gras.z);
  expect(tagna(v)).toEqual([true, true, true]);
  for (let n = 0; n < 60 * 6 && v.hundar[1].z > gras.z - 2; n++) v.steg([STILLA, !v.hundar[1].paMarken && v.hundar[1].y > 1 ? { ...STILLA, z: -1 } : mot(v, 1, s.x, s.z)]);
  expect(v.hundar[1].z).toBeLessThan(gras.z - 1);
});
test('stenen rullar åt det håll man puttar, och kan aldrig fastna', async () => {
  // Rakt igenom hålet, och sedan åt alla håll.
  const v = await skapa(vidSkal(1)), q = v.tung('droppe');
  v.auto[0] = v.auto[1] = false;
  const putta = (dx: number, dz: number, steg: number) => {
    const l = Math.hypot(dx, dz);
    stall(v, 1, q.x - (dx / l) * 2, q.z - (dz / l) * 2);
    for (let n = 0; n < steg; n++) v.steg([STILLA, { ...STILLA, x: dx / l, z: dz / l }]);
    return [q.x, q.z];
  };
  putta(0, -1, 62);
  expect(q.klar).toBe(true);
  // När den är undan rullar den i vattnet av sig själv, så att den inte ligger kvar framför blommorna.
  const egen = await skapa(vidSkal(1)), ivag = egen.tung('droppe');
  stall(egen, 1, 0, -28);
  for (let n = 0; n < 62; n++) egen.steg([STILLA, { ...STILLA, z: -1 }]);
  expect([ivag.klar, ivag.borta]).toEqual([true, false]);
  for (let n = 0; n < 240; n++) egen.steg([STILLA, STILLA]);
  expect(ivag.borta).toBe(true);
  // Resten provar en som ligger på plan mark.
  (q.t as { sluttar?: number }) = { ...q.t, sluttar: undefined };
  for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
  expect(q.borta).toBe(false);
  const [x0, z0] = [q.x, q.z], [x1, z1] = putta(1, 0, 60);
  expect(x1 - x0).toBeGreaterThan(1.5);
  expect(Math.abs(z1 - z0)).toBeLessThan(0.8);
  expect(putta(-1, 0, 90)[0]).toBeLessThan(x1 - 2);
  // Tillbaka in i hålet går det inte, och intill gräset rullar den undan så att man kommer åt den bakifrån.
  putta(-q.x, 0.01, Math.round((Math.abs(q.x) / INST.forma.rullFart) * 60));
  putta(0, 1, 90);
  expect(q.z).toBeLessThan(-30.5 - q.t.r + 0.05);
  stall(v, 1, 8, -34);
  for (let n = 0; n < 240; n++) v.steg([STILLA, STILLA]);
  expect(q.z).toBeLessThan(-30.5 - q.t.r - 0.95);
  // I vattnet försvinner den.
  for (let n = 0; n < 3 && !q.borta; n++) putta(0, -1, 90);
  expect([q.borta, v.hundar[1].bubbla > 0 || v.hundar[1].z > -37.7]).toEqual([true, true]);
  // Den lilla hunden orkar inte.
  const w = await skapa(vidSkal(1)), sten = w.tung('droppe');
  w.auto[0] = w.auto[1] = false;
  stall(w, 0, 0, -28);
  for (let n = 0; n < 120; n++) w.steg([{ ...STILLA, z: -1 }, STILLA]);
  expect([sten.z, w.hundar[0].knuffar]).toEqual([-30, true]);
});
test('stenen tippar över kanten, plaskar i och ligger sedan kvar på botten där den syns', async () => {
  // Längs hela stranden, och bredvid blommorna: den hamnar aldrig under en blomma eller en bro.
  for (const [id, skal, losta, platser] of [['droppe', 1, [], [-11, -2.5, -0.9, 0.4, 1.3, 4, 11]]] as const) for (const x of platser) {
    const v = await skapa(vidSkal(skal, [...losta])), q = v.tung(id), bak = tradgarden.block.find((b) => b.typ === 'mark' && q.z < b.z + b.d / 2 && q.z > b.z - b.d / 2)!, strand = bak.z - bak.d / 2, hande: string[] = [];
    v.auto[0] = v.auto[1] = false;
    Object.assign(q, { klar: true, x, z: strand - kant(tradgarden, strand, x) + 2.5 });
    stall(v, 0, x > 0 ? -8 : 8, strand + 6);
    stall(v, 1, x, q.z + q.t.r + 0.55);
    let djupast = 0;
    for (let n = 0; n < 60 * 6; n++) {
      v.steg([STILLA, { ...STILLA, z: -1 }]);
      for (const h of v.handelser.splice(0)) if (['kantar', 'stenplask', 'stenbotten', 'plums'].includes(h.typ)) hande.push(h.typ);
      if (q.fallet) djupast = Math.min(djupast, q.fallet.y);
    }
    // Hunden springer på men hålls kvar vid kanten medan stenen tippar. Sedan står den på stenen eller ramlar i, precis som vanligt.
    expect({ id, x, hande: hande.filter((h) => h !== 'plums'), nere: q.fallet?.nere }).toEqual({ id, x, hande: ['kantar', 'stenplask', 'stenbotten'], nere: true });
    expect({ id, x, efter: hande.indexOf('plums') < 0 || hande.indexOf('plums') > hande.indexOf('stenplask') }).toEqual({ id, x, efter: true });
    const topp = q.fallet!.y + 2 * stenradie(q.t);
    expect({ id, x, syns: topp > -1.05 && topp < 0 && strand - kant(tradgarden, strand, q.x) - q.z > q.t.r + 0.6, djupast: djupast < -1.5 }).toEqual({ id, x, syns: true, djupast: true });
    for (const b of tradgarden.blommor) expect({ id, x, blomma: b.id, fri: Math.hypot(b.x - q.x, b.z - q.z) > b.r + 0.6 }).toEqual({ id, x, blomma: b.id, fri: true });
    for (const t of tradgarden.tunga) if (t.bro) expect(Math.abs(t.bro.z - q.z) > t.bro.d / 2 || Math.abs(t.bro.x - q.x) > t.bro.b / 2 + q.t.r * 0.6).toBe(true);
    // Den går att hoppa ner på och stå på.
    stall(v, 1, q.x, q.z, 0.4);
    for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
    expect({ id, x, star: v.hundar[1].paMarken && v.hundar[1].bubbla === 0 && v.hundar[1].y > -1.2 }).toEqual({ id, x, star: true });
  }
});
test('hur stenarna än puttas går det alltid att komma åt dem', async () => {
  for (const [id, skal] of [['snigel', 2], ['sten', 4]] as const) {
    const v = await skapa(vidSkal(skal, skal === 4 ? ['droppe', 'snigel', 'arta', 'port0', 'kruka'] : ['droppe'])), q = v.tung(id), halv = tradgarden.bredd / 2;
    v.auto[0] = v.auto[1] = false;
    // Snigeln stannar kvar i skalet hela tiden, så att det går att rulla överallt på ön.
    const steg = (s: Styrning) => { if (q.snigel) Object.assign(q.snigel, { inne: 1, radd: true, lugn: 0 }); v.steg([STILLA, s]); };
    if (q.snigel) { stall(v, 1, 0, -60); for (let n = 0; n < 45; n++) steg({ ...STILLA, z: -1 }); expect(q.z).toBeLessThan(-62.8); }
    expect({ id, klar: q.klar }).toEqual({ id, klar: false });
    for (let gang = 0; gang < 26 && !q.borta && !q.last; gang++) {
      const a = gang * 2.399, dx = Math.cos(a), dz = Math.sin(a) * 0.6;
      // En fri plats bakom stenen, sett åt det håll den ska.
      stall(v, 1, Math.max(-halv + 0.6, Math.min(halv - 0.6, q.x - dx * (q.t.r + 0.55))), q.z - dz * (q.t.r + 0.55));
      for (let n = 0; n < 110; n++) steg({ ...STILLA, x: dx, z: dz });
      stall(v, 1, q.x > 0 ? q.x - 6 : q.x + 6, q.z);
      for (let n = 0; n < 260; n++) steg(STILLA);
      if (q.borta || q.last) break;
      expect({ gang, vila: Math.hypot(q.vx, q.vz) < 0.15, kant: halv - Math.abs(q.x) - q.t.r > 0.9 }).toEqual({ gang, vila: true, kant: true });
      for (const b of tradgarden.block) {
        if (b.typ === 'mark' || b.typ === 'bro' || (b.typ === 'mur' && b.topp < 4)) continue;
        const px = Math.max(b.x - b.b / 2, Math.min(b.x + b.b / 2, q.x)), pz = Math.max(b.z - b.d / 2, Math.min(b.z + b.d / 2, q.z));
        expect({ gang, id, fri: Math.hypot(q.x - px, q.z - pz) - q.t.r > 0.5 }).toEqual({ gang, id, fri: true });
      }
    }
  }
});
test('den som spelar ensam styr humlan åt alla håll, två delar på det', async () => {
  const alla = ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2'];
  const flyg = async (ensam: 0 | 1 | null, i: 0 | 1, s: Partial<Styrning>) => {
    const v = await skapa(vidSkal(4, alla)), h = tradgarden.humla!;
    v.ensam = ensam;
    stall(v, 0, h.x - 0.5, h.z + 0.4, 4.2);
    stall(v, 1, h.x + 0.5, h.z + 0.4, 4.2);
    for (let n = 0; n < 60 * 4 && !v.humla.flyger; n++) v.steg([mot(v, 0, h.x, h.z), mot(v, 1, h.x, h.z)]);
    for (let n = 0; n < 40; n++) v.steg([STILLA, STILLA]);
    const fran = { ...v.humla };
    for (let n = 0; n < 50; n++) { const st = [STILLA, STILLA]; st[i] = { ...STILLA, ...s }; v.steg([st[0], st[1]]); }
    return { x: v.humla.x - fran.x, y: v.humla.y - fran.y };
  };
  const [sida, hojd] = [await flyg(1, 1, { x: 1 }), await flyg(1, 1, { z: -1 })];
  expect(sida.x).toBeGreaterThan(1.5);
  expect(hojd.y).toBeGreaterThan(1.5);
  // Två spelare: den som skäller styr i sidled och den som klibbar i höjdled.
  expect((await flyg(null, 0, { x: 1 })).x).toBeGreaterThan(1.5);
  expect(Math.abs((await flyg(null, 1, { x: 1 })).x)).toBeLessThan(0.2);
  expect((await flyg(null, 1, { z: -1 })).y).toBeGreaterThan(1.5);
  expect(Math.abs((await flyg(null, 0, { z: -1 })).y)).toBeLessThan(0.2);
});
test('missar de öppningarna i häcken kommer hjälpen fortare för varje gång, tills det går av sig självt', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2'])), h = tradgarden.humla!, stod: number[] = [];
  stall(v, 0, h.x - 0.5, h.z + 0.4, 4.2);
  stall(v, 1, h.x + 0.5, h.z + 0.4, 4.2);
  let fast = 0, t = 0;
  // Ingen styr alls.
  for (; t < 90 && !v.humla.framme; t += INST.steg) {
    v.steg(v.humla.flyger ? [STILLA, STILLA] : [mot(v, 0, h.x, h.z), mot(v, 1, h.x, h.z)]);
    if (!v.humla.fastnat && fast > INST.hjalpen.miss) stod.push(fast);
    fast = v.humla.fastnat;
  }
  expect(v.humla.framme).toBe(true);
  expect(stod.length).toBeGreaterThan(2);
  expect(Math.max(...stod)).toBeLessThan(8);
  expect(stod.at(-1)!).toBeLessThan(stod[0] * 0.55);
  expect(t).toBeLessThan(50);
});
test('humlan skakar av sig hundarna i en båge och de landar på marken', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2'])), typer: string[] = [];
  v.hundar.forEach((h) => (h.ombord = 'humla'));
  Object.assign(v.humla, { x: 0, y: 4, z: tradgarden.humla!.slut + 12, flyger: true, fart: INST.humla.fart, tid: 9 });
  let hogst = 0;
  for (let n = 0; n < 60 * 8; n++) {
    v.steg([STILLA, STILLA]);
    for (const h of v.handelser.splice(0)) typer.push(h.typ);
    if (typer.includes('kastas')) hogst = Math.max(hogst, v.hundar[0].y);
  }
  expect(typer.filter((t) => ['skakar', 'kastas', 'kullerbytta'].includes(t))).toEqual(expect.arrayContaining(['skakar', 'kastas', 'kullerbytta']));
  expect(hogst).toBeGreaterThan(2);
  v.hundar.forEach((h) => expect({ ombord: h.ombord, paMarken: h.paMarken, y: +h.y.toFixed(1), snurr: h.snurr }).toEqual({ ombord: '', paMarken: true, y: 0, snurr: 0 }));
});
test('kompisen väntar tills spelaren är framme, och hittar tillbaka genom häcken till tulpanen', async () => {
  // Spelaren är nära: då knuffar datorn undan stenen. Från långt håll gör den inget.
  const v = await skapa(vidSkal(1)), ai = new Kompis();
  for (let n = 0; n < 60 * 20; n++) v.steg([mot(v, 0, 2, -25), ai.las(v, 1)]);
  expect(v.tung('droppe').klar).toBe(true); // -25 är nära nog
  const w = await skapa(vidSkal(0));
  const langt = new Kompis();
  for (let n = 0; n < 60 * 20; n++) w.steg([STILLA, langt.las(w, 1)]);
  expect(w.blommor.some((b) => b.kvar > 0) || w.tung('droppe').klar).toBe(false);
  // Datorn är bortom häcken, spelaren går tillbaka till tulpanen.
  const u = await skapa(vidSkal(1, ['droppe'])), sen = new Kompis();
  u.auto[0] = u.auto[1] = true;
  for (let n = 0; n < 60 * 4; n++) u.steg([STILLA, mot(u, 1, n < 180 ? 0 : 6, n < 90 ? -28 : -33)]);
  expect(u.hundar[1].z).toBeLessThan(-31);
  for (let n = 0; n < 60 * 12; n++) u.steg([mot(u, 0, -7.4, -26), sen.las(u, 1)]);
  expect(u.hundar[1].fast).toBe('tulpan');
});
/** På andra sidan häcken, med båten framför sig. */
const vidStranden = async () => {
  const v = await skapa(vidSkal(3, ['droppe', 'snigel', 'arta', 'port0']));
  v.auto[0] = v.auto[1] = true;
  for (let n = 0; n < 60 * 5; n++) v.steg([mot(v, 0, v.hundar[0].z < -101 ? 1 : 3.4, v.hundar[0].x < 2.8 && v.hundar[0].z > -98 ? -96 : -105), mot(v, 1, v.hundar[1].z < -101 ? 4 : 4.6, v.hundar[1].x < 3.6 && v.hundar[1].z > -98 ? -96 : -105)]);
  expect(v.hundar.every((h) => h.z < -102)).toBe(true);
  return v;
};
/** Från stranden till båten och sedan rakt mot vattnet, tills båten ligger i. */
async function vidBaten() {
  const v = await vidStranden(), bat = v.tung('kruka');
  v.auto[0] = v.auto[1] = true;
  return { v, bat, putta: (echo: () => Styrning) => {
    for (let n = 0; n < 60 * 4 && Math.hypot(v.hundar[1].x, v.hundar[1].z + 106) > 0.3; n++) v.steg([echo(), mot(v, 1, 0, -106)]);
    for (let n = 0; n < 60 * 8 && !bat.klar; n++) v.steg([echo(), mot(v, 1, 0, -118)]);
    expect(bat.klar).toBe(true);
  } };
}
test('Kåda puttar i båten, datorns hund hoppar i direkt, och när båda är på åker den över', async () => {
  // Var spelaren än väntar en stund: kvar på land, en bit bort eller redan i båten.
  for (const [x, z] of [[0, -112.5], [3, -110], [0.5, -116]]) {
    const { v, bat, putta } = await vidBaten(), ai = new Kompis();
    putta(() => ai.las(v, 0));
    let n = 0;
    for (; n < 60 * 3; n++) v.steg([ai.las(v, 0), mot(v, 1, x, z)]);
    expect({ x, ombord: Math.hypot(v.hundar[0].x - bat.x, v.hundar[0].z - bat.z) < 1.5, vantar: bat.over === 0 }).toEqual({ x, ombord: true, vantar: z !== -116 });
    for (n = 0; n < 60 * 14 && bat.over < 1; n++) {
      v.steg([ai.las(v, 0), mot(v, 1, 0.5, v.hundar[1].x > 1 && v.hundar[1].z > -113 ? -112.5 : -116)]);
      expect(v.hundar[0].bubbla + v.hundar[1].bubbla).toBe(0);
    }
    expect([bat.over, bat.z]).toEqual([1, -134]);
    // På andra sidan går de i land själva.
    for (n = 0; n < 60 * 3; n++) v.steg([ai.las(v, 0), mot(v, 1, 1, -139)]);
    expect(v.hundar.every((h) => h.z < -136 && h.paMarken)).toBe(true);
  }
});
test('båten väntar på båda, och det sista benet på vattnet tas på vägen', async () => {
  const { v, bat, putta } = await vidBaten();
  putta(() => STILLA);
  for (let n = 0; n < 60 * 8; n++) v.steg([STILLA, mot(v, 1, 0.5, -116)]);
  expect([bat.over, v.hundar[1].y > 0.2]).toEqual([0, true]);
  const ben = tradgarden.godis.findIndex((g) => g.z === -131.4);
  let sen = 0;
  for (let n = 0; n < 60 * 20 && bat.over < 1; n++) {
    // Nu är den första hunden på väg: runt till kanten och ombord.
    sen ||= Math.hypot(v.hundar[0].x + 0.5, v.hundar[0].z + 112.5) < 0.4 ? 1 : 0;
    v.steg([mot(v, 0, -0.5, sen ? -116 : -112.5), mot(v, 1, 0.5, -116)]);
  }
  expect([bat.over, v.godis.has(ben)]).toEqual([1, true]);
  // En sparning efter båten börjar med den på andra sidan.
  expect((await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren']))).tung('kruka').z).toBe(-134);
});
test('båten svänger när båda lutar sig åt samma håll, och ensam når man bara den ena sidan', async () => {
  const pa = tradgarden.godis.flatMap((g, n) => (g.z < -117 && g.z > -133 ? [n] : []));
  /** Hur många av benen de tar, och var båten är som längst åt sidan. */
  async function aker(styr: (v: Varld, i: 0 | 1, lut: number) => Styrning) {
    const { v, bat, putta } = await vidBaten();
    putta(() => STILLA);
    for (let n = 0; n < 60 * 20 && !bat.over; n++) v.steg([mot(v, 0, -0.5, v.hundar[0].z > -112 && Math.abs(v.hundar[0].x) > 1 ? -112.5 : -116), mot(v, 1, 0.5, -116)]);
    let ut = 0;
    for (let n = 0; n < 60 * 20 && bat.over < 1; n++) {
      const nasta = tradgarden.godis.find((g, k) => pa.includes(k) && !v.godis.has(k) && g.z < bat.z - 0.4), lut = Math.max(-1, Math.min(1, (nasta ? nasta.x : 0) - bat.x));
      v.steg([styr(v, 0, lut), styr(v, 1, lut)]);
      ut = Math.max(ut, Math.abs(bat.x));
      v.hundar.forEach((h) => { if (h.ombord) expect(Math.hypot(h.x - bat.x, h.z - bat.z)).toBeLessThan(bat.t.r); });
    }
    // Den lägger alltid till mitt framför bryggan.
    expect([bat.over, Math.abs(bat.x) < 0.01]).toEqual([1, true]);
    return { ben: pa.filter((n) => v.godis.has(n)).length, ut };
  }
  const luta = (x: number): Styrning => ({ ...STILLA, x });
  const stilla = await aker(() => STILLA);
  expect([stilla.ben, stilla.ut < 0.1]).toEqual([1, true]);
  expect((await aker((_, __, lut) => luta(lut))).ben).toBe(5);
  for (const den of [0, 1]) expect((await aker((_, i, lut) => (i === den ? luta(lut) : STILLA))).ben).toBeLessThan(5);
  // Åt var sitt håll tar de ut varandra.
  expect((await aker((_, i) => luta(i ? 1 : -1))).ut).toBeLessThan(0.1);
  // Datorns hund hänger med den som spelar.
  for (const jag of [0, 1] as const) {
    const k = new Kompis();
    expect((await aker((v, i, lut) => (i === jag ? luta(lut) : k.las(v, i)))).ben).toBe(5);
  }
});
test('den som puttar lite snett glider inte av, men kan gå därifrån', async () => {
  for (const x of [-0.6, 0.6]) {
    const v = await vidStranden(), bat = v.tung('kruka');
    // Den andra hunden står åt sidan, så att den inte är i vägen.
    for (let n = 0; n < 60 * 4; n++) v.steg([mot(v, 0, -6, -104), mot(v, 1, x, -106)]);
    for (let n = 0; n < 60 * 1.5; n++) v.steg([STILLA, { ...STILLA, x: x * 0.4, z: -1 }]);
    expect([v.hundar[1].knuffar, Math.abs(v.hundar[1].x) < 0.3]).toEqual([true, true]);
    for (let n = 0; n < 60; n++) v.steg([STILLA, { ...STILLA, x: 1, z: -0.2 }]);
    expect([bat.klar, v.hundar[1].x > 2]).toEqual([false, true]);
  }
});

// ---------- Vägarna upp på stenarna ----------
/** Försöker ta sig upp från många håll, med hopp på olika avstånd. Ger den högsta plats hunden har stått på. */
async function klattra(i: 0 | 1, x: number, z: number, o: { fran?: number; losta?: string[]; skal?: number; fore?: (v: Varld) => void } = {}) {
  const v = await skapa(vidSkal(o.skal ?? 4, o.losta ?? ['droppe', 'snigel', 'arta', 'port0', 'kruka']));
  let topp = 0;
  for (const vag of [0, 1, 2, 3, 4, 5, 6, 7]) for (const auto of [true, false]) {
    v.auto[0] = v.auto[1] = false;
    v.auto[i] = auto;
    o.fore?.(v);
    const a = (vag / 8) * 2 * Math.PI, l = o.fran ?? 4.5, halv = tradgarden.bredd / 2 - 0.6;
    stall(v, i ? 0 : 1, x > 0 ? x - 12 : x + 12, z);
    stall(v, i, Math.max(-halv, Math.min(halv, x + Math.sin(a) * l)), z + Math.cos(a) * l);
    for (let n = 0; n < 150; n++) {
      const s: [Styrning, Styrning] = [STILLA, STILLA];
      s[i] = mot(v, i, x, z, !auto);
      v.steg(s);
      if (v.hundar[i].paMarken) topp = Math.max(topp, v.hundar[i].y);
    }
  }
  return topp;
}
test('upp på platan vid häcken kommer man bara från svampen', async () => {
  const svamp = tradgarden.hyss[3], losta = ['droppe', 'snigel', 'arta', 'port0'], plata = tradgarden.block.find((b) => b.typ === 'hylla' && Math.abs(b.x - svamp.x) < 0.1 && b.z < svamp.z && b.z > svamp.z - 6)!;
  for (const i of [0, 1] as const) {
    // Från sidorna och bakifrån går det inte.
    const v = await skapa(vidSkal(3, losta));
    let hogst = 0;
    for (const [x, z] of [[6.4, -107.5], [7, -110.6], [10.3, -111.4], [13.2, -110.8]]) for (const auto of [true, false]) {
      v.auto[0] = v.auto[1] = false;
      v.auto[i] = auto;
      stall(v, i ? 0 : 1, 0, -106);
      stall(v, i, x, z);
      for (let n = 0; n < 120; n++) { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = mot(v, i, plata.x, plata.z, !auto); v.steg(s); if (v.hundar[i].paMarken) hogst = Math.max(hogst, v.hundar[i].y); }
    }
    expect({ i, hogst: hogst < 1 }).toEqual({ i, hogst: true });
    // Från svampen går det varje gång, och godiset ligger längs vägen.
    for (const auto of [true, false]) for (const dx of [-0.6, 0, 0.6]) {
      const w = await skapa(vidSkal(3, losta));
      w.auto[0] = w.auto[1] = false;
      w.auto[i] = auto;
      stall(w, i ? 0 : 1, 0, -106);
      stall(w, i, svamp.x + dx, svamp.z + 1.9);
      for (let n = 0; n < 240 && !(w.hundar[i].paMarken && w.hundar[i].y > 2); n++) { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = mot(w, i, plata.x, plata.z, !auto && Math.abs(w.hundar[i].z - svamp.z - 1.6) < 0.3); w.steg(s); }
      expect({ i, auto, dx, uppe: +w.hundar[i].y.toFixed(1) }).toEqual({ i, auto, dx, uppe: plata.topp });
      for (let n = 0; n < 90; n++) { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = mot(w, i, plata.x, plata.z); w.steg(s); }
      expect(w.godis.size).toBeGreaterThanOrEqual(dx ? 1 : 2);
    }
  }
});
test('den höga stenen når man bara när krukan står på sin plats', async () => {
  const kruka = tradgarden.tunga.find((t) => t.id === 'sten')!, [px, pz] = kruka.plats!, hog = tradgarden.block.find((b) => b.typ === 'hylla' && b.topp === 3)!, lag = tradgarden.block.find((b) => b.typ === 'hylla' && b.topp === 1 && b.z === hog.z)!;
  expect([hog.topp - lag.topp > 1.7, kruka.h - lag.topp <= 1, hog.topp - kruka.h <= 1]).toEqual([true, true, true]);
  for (const i of [0, 1] as const) expect(await klattra(i, hog.x, hog.z)).toBeLessThan(hog.topp - 0.5);
  // Den stora hunden puttar krukan rakt fram. Den glider in på sin plats och står sedan stilla.
  const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren'])), q = v.tung(kruka.id);
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, 0, -146);
  stall(v, 1, kruka.x + 0.3, kruka.z + 2);
  let syntes = 0;
  for (let n = 0; n < 60 * 9 && !(q.last && q.vz === 0); n++) {
    v.steg([STILLA, { ...STILLA, z: -1 }]);
    if (v.handelser.some((h) => h.typ === 'undan')) syntes = n;
  }
  expect([q.last, q.x, q.z, q.borta]).toEqual([true, px, pz, false]);
  expect(syntes).toBeGreaterThan(0);
  for (const [x, z, sx, sz] of [[px, pz + 2, 0, -1], [px, pz - 2, 0, 1]]) { stall(v, 1, x, z); for (let n = 0; n < 60; n++) v.steg([STILLA, { ...STILLA, x: sx, z: sz }]); }
  expect([q.x, q.z]).toEqual([px, pz]);
  // Sedan är den ett trappsteg för båda.
  for (const i of [0, 1] as const) {
    v.auto[0] = v.auto[1] = false;
    v.auto[i] = true;
    stall(v, i ? 0 : 1, 2, pz);
    stall(v, i, lag.x + 3, lag.z);
    for (let n = 0; n < 240; n++) { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = mot(v, i, hog.x, hog.z); v.steg(s); }
    expect({ i, y: +v.hundar[i].y.toFixed(1) }).toEqual({ i, y: hog.topp });
  }
});
test('krukan går aldrig att putta i vattnet', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'spridaren'])), q = v.tung('sten');
  v.auto[0] = v.auto[1] = false;
  for (const x of [-8, -3, 2, 9]) {
    stall(v, 1, q.x, q.z - 2);
    // Mot vattnet, med en sväng åt sidan mellan varven.
    for (let n = 0; n < 400; n++) { const h = v.hundar[1]; if (h.z > q.z) stall(v, 1, q.x, q.z - 2); v.steg([STILLA, { ...STILLA, x: Math.max(-0.4, Math.min(0.4, (x - q.x) * 0.2)), z: 1 }]); }
    expect(q.borta).toBe(false);
    stall(v, 1, q.x > 0 ? q.x - 6 : q.x + 6, -150);
    for (let n = 0; n < 240; n++) v.steg([STILLA, STILLA]);
    // Det finns plats att gå runt och putta den tillbaka.
    expect(-136 + kant(tradgarden, -136, q.x) - q.z - q.t.r).toBeGreaterThan(0.95);
  }
});

// ---------- Gungbrädan och tornet ----------
const VIPP = tradgarden.vippor[0], GODIS = tradgarden.godis.flatMap((g, n) => (g.z === VIPP.z ? [n] : []));
const PAON = ['droppe', 'snigel', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2', 'humla'];
test('upp på stentornet kommer man bara med hjälp av gungbrädan och en vän', async () => {
  expect(GODIS.length).toBe(2);
  for (const i of [0, 1] as const) {
    expect(await klattra(i, VIPP.till[0], VIPP.till[2], { skal: 5, losta: PAON })).toBeLessThan(1.7);
    const van = i ? 0 : 1, v = await skapa(vidSkal(5, PAON)), kast = VIPP.x + VIPP.sida * (VIPP.l - 0.45), andra = VIPP.x - VIPP.sida * (VIPP.l - 0.45);
    v.auto[0] = v.auto[1] = false;
    v.auto[van] = true;
    stall(v, i, kast, VIPP.z, 0.2);
    stall(v, van, andra, VIPP.z + 3);
    let volt = 0, hogst = 0;
    for (let n = 0; n < 180; n++) { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[van] = mot(v, van, andra, VIPP.z); v.steg(s); volt = Math.max(volt, v.hundar[i].snurr); hogst = Math.max(hogst, v.hundar[i].y); }
    expect({ i, x: Math.abs(v.hundar[i].x - VIPP.till[0]) < 0.6, y: +v.hundar[i].y.toFixed(1), godis: GODIS.every((n) => v.godis.has(n)), volt: volt > 5, snurr: v.hundar[i].snurr }).toEqual({ i, x: true, y: VIPP.till[1], godis: true, volt: true, snurr: 0 });
    expect(hogst).toBeLessThan(VIPP.till[1] + 2.4);
  }
});
test('gungbrädan slår över när någon går på den, och ingen fastnar under', async () => {
  const v = await skapa(vidSkal(5, PAON)), q = v.vippor[0];
  v.auto[0] = v.auto[1] = false;
  stall(v, 1, 0, -326);
  // Från änden som är nere, uppför och över mitten.
  stall(v, 0, VIPP.x + VIPP.sida * (VIPP.l + 1.2), VIPP.z);
  const forr = q.lut;
  let hogst = 0;
  for (let n = 0; n < 150; n++) { v.steg([mot(v, 0, VIPP.x - VIPP.sida * (VIPP.l + 1.5), VIPP.z), STILLA]); hogst = Math.max(hogst, v.hundar[0].y); }
  expect([forr, q.lut]).toEqual([VIPP.sida, -VIPP.sida]);
  expect(hogst).toBeGreaterThan(0.55);
  expect(v.hundar[0].x * -VIPP.sida).toBeGreaterThan(-(VIPP.x - VIPP.sida * VIPP.l) * VIPP.sida);
  // Den som står under änden som är uppe glider ut därifrån.
  stall(v, 0, VIPP.x + VIPP.sida * 2, VIPP.z + 0.1);
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect(Math.abs(v.hundar[0].z - VIPP.z)).toBeGreaterThan(VIPP.b / 2);
});
test('datorns hund hjälper till vid gungbrädan, vilken ände spelaren än väljer', async () => {
  for (const spelare of [0, 1] as const) for (const sida of [-1, 1] as const) {
    const v = await skapa(vidSkal(5, PAON)), dator = spelare ? 0 : 1, ai = new Kompis(), x = VIPP.x + sida * (VIPP.l - 0.45);
    v.auto[spelare] = true;
    for (let n = 0; n < 60 * 14 && !GODIS.every((g) => v.godis.has(g)); n++) {
      const h = v.hundar[spelare], s: [Styrning, Styrning] = [STILLA, STILLA];
      s[spelare] = h.y > 2 ? STILLA : Math.abs(h.x - x) > 0.4 && h.z < VIPP.z + 2.4 ? mot(v, spelare, x, VIPP.z + 2.8) : mot(v, spelare, x, VIPP.z);
      s[dator] = ai.las(v, dator);
      v.steg(s);
    }
    expect({ spelare, sida, klar: GODIS.every((g) => v.godis.has(g)) }).toEqual({ spelare, sida, klar: true });
  }
});

// ---------- Hjälpen ----------
test('tassarna som visar vägen kommer först när ingen har kommit vidare på länge', async () => {
  const v = await skapa(), H = INST.hjalp;
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 60 * 10; n++) v.steg([STILLA, STILLA]);
  expect(v.utanFramsteg).toBeGreaterThan(9.5);
  // Framåt räknas som att komma vidare, bakåt gör det inte.
  for (let n = 0; n < 60; n++) v.steg([{ ...STILLA, z: -1 }, STILLA]);
  expect(v.utanFramsteg).toBeLessThan(0.5);
  for (let n = 0; n < 60; n++) v.steg([{ ...STILLA, z: 1 }, STILLA]);
  expect(v.utanFramsteg).toBeGreaterThan(0.9);
  expect(H.sparTid).toBeLessThan(H.sparPaus / 2);
});

// ---------- Det som bara är för ögat ----------
test('nyckelpigan landar alltid fritt på marken, och alltid längre fram', () => {
  const b = tradgarden, K = b.kanna!;
  const saker: [number, number, number][] = [
    ...b.godis.map((q): [number, number, number] => [q.x, q.z, 0.4]), ...b.ben.map((q): [number, number, number] => [q.x, q.z, 0.4]), ...b.skalar.map((q): [number, number, number] => [q.x, q.z, 0.8]),
    ...[...b.hyss, ...b.tunga, ...K.plattor, ...K.morotter, ...b.portar.map((q) => q.knapp)].map((q): [number, number, number] => [q.x, q.z, q.r]),
  ];
  PLATSER.forEach(([x, y, z], i) => {
    const mark = b.block.filter((q) => q.typ === 'mark' && Math.abs(q.z - z) < q.d / 2 - 1.4);
    expect({ i, mark: mark.map((q) => q.topp) }).toEqual({ i, mark: [y] });
    for (const q of b.block) if (q.typ !== 'mark') expect(Math.hypot(Math.max(0, Math.abs(x - q.x) - q.b / 2), Math.max(0, Math.abs(z - q.z) - q.d / 2))).toBeGreaterThan(0.95);
    for (const [sx, sz, r] of saker) expect(Math.hypot(x - sx, z - sz) - r).toBeGreaterThan(0.95);
    if (i) expect(z).toBeLessThan(PLATSER[i - 1][2]);
  });
});

test('den som har klämt sig in mellan snigelns skal och huvud går ut igen, både datorns hund och den som kan vägen', async () => {
  for (const ledare of [true, false]) for (const [x, z] of [[1.99, -61.13], [2.3, -61.1], [2.1, -61.3]] as const) {
    const v = await skapa(vidSkal(1, ['droppe'])), k = new Kompis(ledare), snigel = v.tung('snigel').snigel!;
    v.ben.add(0);
    stall(v, 0, x, z);
    stall(v, 1, -1, -57);
    v.steg([STILLA, STILLA]);
    let t = 0;
    for (; t < 12 && !snigel.radd; t += INST.steg) v.steg([k.las(v, 0), STILLA]);
    expect(t, `${ledare ? 'spelaren' : 'datorn'} från ${x}, ${z}: ${v.hundar[0].x.toFixed(2)}, ${v.hundar[0].z.toFixed(2)} vid ${v.moment()?.id}`).toBeLessThan(12);
  }
});

test('den runda stenen ligger redan i vattnet när man börjar längre fram, utan att något rullar eller plaskar', async () => {
  const v = await skapa({ v: 2, bana: 'tradgarden', skal: 2, losta: ['droppe'], godis: [], ben: [], klar: false }), q = v.tung('droppe'), fore = [q.x, q.z], hande: string[] = [];
  expect([q.klar, q.borta, q.fallet?.nere]).toEqual([true, true, true]);
  for (let n = 0; n < 300; n++) {
    v.steg([STILLA, STILLA]);
    for (const h of v.handelser.splice(0)) hande.push(h.typ);
  }
  expect([q.x, q.z]).toEqual(fore);
  expect(hande.filter((h) => ['rullar', 'kantar', 'stenplask', 'stenbotten'].includes(h))).toEqual([]);
});
