import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { Varld, type Sparat } from '../src/regler/varld';
import { tradgarden } from '../src/varldar/tradgarden';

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
const vidSkal = (skal: number, losta: string[] = []): Sparat => ({ v: 1, bana: 'tradgarden', skal, losta, godis: [], ben: [], klar: false });
const START: Sparat[] = [
  vidSkal(0), vidSkal(3, ['droppe', 'droppe2']), vidSkal(7, ['droppe', 'droppe2', 'arta', 'port0', 'kruka']),
  vidSkal(8, ['droppe', 'droppe2', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2']),
];

test('två hundar klarar hela Jätteträdgården', async () => {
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
      expect({ n, bara, kom: r.v.hundar[bara].z > [-70, -138, -171, -300][n] || !r.v.humla.framme && n === 3 }).toEqual({ n, bara, kom: true });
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

test('100 godisar, 25 i varje scen, och alla går att nå', async () => {
  const g = tradgarden.godis;
  expect(g.length).toBe(100);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([25, 25, 25, 25]);
  expect(g.filter((q) => q.dold || q.under || q.jord).length).toBe(15);
  const fel: number[] = [];
  g.forEach((q, i) => {
    const luft = q.z < -187 && q.z > -300;
    const h = tradgarden.humla!;
    if (luft) {
      if (Math.abs(q.x) > h.bredd || q.y < h.yMin || q.y > h.yMax) fel.push(i);
      return;
    }
    // Något att stå på under godiset, och inget block som sitter i vägen.
    const inuti = tradgarden.block.some((b) => b.typ !== 'mark' && b.typ !== 'hylla' && Math.abs(q.x - b.x) < b.b / 2 + 0.3 && Math.abs(q.z - b.z) < b.d / 2 + 0.3 && q.y < b.topp);
    const toppar = [
      ...tradgarden.block.filter((b) => (b.typ === 'mark' || b.typ === 'hylla') && Math.abs(q.x - b.x) <= b.b / 2 && Math.abs(q.z - b.z) <= b.d / 2).map((b) => b.topp),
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

test('Liten tass stannar vid vattnet i stället för att ramla i', async () => {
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
    expect(h.y).toBeGreaterThan(0.33);
    expect(h.paMarken).toBe(true);
    for (let n = 0; n < 22; n++) styr(0, 1);
    expect(h.y).toBeLessThan(0.05);
    expect(h.z - s.z).toBeGreaterThan(1.2);
    expect(hogst).toBeLessThan(0.5);
  }
});

/** En hund vid den första jordhögen, resten av världen orörd. */
const vidHogen = async (i: 0 | 1) => {
  const v = await skapa();
  v.auto[0] = v.auto[1] = false;
  const j = v.jord.find((q) => q.z > -20)!, styr = (s: Styrning) => v.steg(i ? [STILLA, s] : [s, STILLA]);
  for (let n = 0; n < 300 && v.handling(i).typ !== 'grav'; n++) styr(mot(v, i, j.x, j.z));
  return { v, j, styr };
};
test('handlingsknappen gräver vid en jordhög och använder förmågan annars', async () => {
  for (const i of [0, 1] as const) {
    const start = await skapa();
    expect(start.handling(i).typ).toBe('formaga');
    const { v, j, styr } = await vidHogen(i), h = v.hundar[i];
    expect(v.handling(i).typ).toBe('grav');
    const paus = Math.round(INST.handling.gravTid / INST.steg) + 2;
    for (let tag = 1; tag <= INST.handling.tag; tag++) {
      expect(v.godis.has(j.godis)).toBe(false);
      styr({ ...STILLA, formaga: 1, hallerFormaga: true });
      expect({ tag: j.tag, grav: h.antalGrav, formaga: h.antalFormaga, haller: h.hallerFormaga }).toEqual({ tag, grav: tag, formaga: 0, haller: false });
      for (let n = 0; n < paus; n++) styr(STILLA);
    }
    // Benet flyger upp och landar hos hunden. Sedan är knappen som vanligt igen.
    for (let n = 0; n < 60; n++) styr(mot(v, i, j.x, j.z));
    expect({ klar: j.klar, taget: v.godis.has(j.godis), gor: v.handling(i).typ }).toEqual({ klar: true, taget: true, gor: 'formaga' });
    styr({ ...STILLA, formaga: 1 });
    expect(h.antalFormaga).toBe(1);
    // Högen är uppgrävd även efter att man har sparat och börjat igen.
    const igen = await skapa(v.sparning());
    expect(igen.jord.find((q) => q.godis === j.godis)!.klar).toBe(true);
  }
});
test('kompisen hjälper till att gräva men börjar aldrig själv', async () => {
  for (const i of [0, 1] as const) {
    const { v, j } = await vidHogen(i), k = new Kompis(), d: 0 | 1 = i ? 0 : 1;
    const steg = (s: Styrning) => { const a = k.las(v, d); v.steg(i ? [a, s] : [s, a]); };
    for (let n = 0; n < 400; n++) steg(STILLA);
    expect({ tag: j.tag, grav: v.hundar[d].antalGrav }).toEqual({ tag: 0, grav: 0 });
    steg({ ...STILLA, formaga: 1 });
    for (let n = 0; n < 400 && !j.klar; n++) steg(STILLA);
    expect({ klar: j.klar, grav: v.hundar[d].antalGrav }).toEqual({ klar: true, grav: INST.handling.tag - 1 });
  }
});
test('i lerpölen rullar sig hunden i stället', async () => {
  const p = tradgarden.hyss.filter((h) => h.typ === 'pol')[1], v = await skapa(vidSkal(7, ['droppe', 'droppe2', 'arta', 'port0', 'kruka']));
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
  const rader = [['a1', 'a2'], ['b1', 'b2', 'b3', 'b4'], ['c1', 'c2', 'c3']].map((r) => r.map((id) => tradgarden.blommor.find((b) => b.id === id)!));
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
  for (const rad of [['a1', 'a2'], ['b1', 'b2', 'b3', 'b4']]) expect(new Set(rad.map((id) => tradgarden.blommor.find((b) => b.id === id)!.vackare ?? 'skall')).size).toBe(2);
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
    const v = await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta']));
    v.auto[0] = v.auto[1] = false;
    const styr = (tx: number, tz: number) => { const s = [STILLA, STILLA]; s[i] = mot(v, i, tx, tz); v.steg([s[0], s[1]]); };
    for (let n = 0; n < 900; n++) styr(x, n < 700 ? -89 : -93);
    return v.hundar[i].z < -92.2;
  };
  expect([await forbi(0, -10.5), await forbi(0, -11.7), await forbi(0, -9.3), await forbi(1, -10.5)]).toEqual([true, false, false, false]);
});
test('grodan hjälper den lilla hunden: tre skall och ärtskidan blir en bro', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'droppe2'])), q = v.tung('arta'), platser = [JSON.stringify(v.grodplats(q))];
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 200; n++) v.steg([mot(v, 0, 5.6, -92.4), STILLA]);
  for (let skall = 1; skall <= 3; skall++) {
    expect(q.klar).toBe(false);
    v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
    platser.push(JSON.stringify(v.grodplats(q)));
    for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  }
  expect(q.klar).toBe(true);
  expect(new Set(platser).size).toBe(3);
  expect(v.handelser.some((h) => h.typ === 'valter')).toBe(true);
});
test('ju tyngre på plattan, desto längre når vattnet', async () => {
  const k = tradgarden.kanna!, avst = (t: string) => { const m = k.morotter.find((q) => q.tyngd === t)!; return Math.hypot(m.x - k.x, m.z - k.z); };
  expect(avst('liten')).toBeLessThan(avst('stor'));
  expect(avst('stor')).toBeLessThan(avst('bada'));
  // Trappan byggs nerifrån, och utan vatten finns ingen morot att stå på.
  const v = await skapa(vidSkal(7, ['droppe', 'droppe2', 'arta', 'port0', 'kruka']));
  v.auto[0] = v.auto[1] = false;
  const vuxna = () => v.morotter.map((m) => m.vuxen >= 1);
  const hall = (a: boolean, b: boolean) => { for (let n = 0; n < 60 * 8; n++) v.steg([mot(v, 0, a ? k.platta.x - 0.6 : -2, a ? k.platta.z : -154), mot(v, 1, b ? k.platta.x + 0.6 : 2, b ? k.platta.z : -154)]); };
  hall(false, false);
  expect(vuxna()).toEqual([false, false, false]);
  hall(true, false);
  expect(vuxna()).toEqual([true, false, false]);
  hall(false, true);
  expect(vuxna()).toEqual([true, true, false]);
  hall(true, true);
  expect(vuxna()).toEqual([true, true, true]);
});
test('kompisen väntar tills spelaren är framme, och hittar tillbaka genom häcken till tulpanen', async () => {
  // Spelaren står kvar på håll: då knuffar datorn inte undan droppen.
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
