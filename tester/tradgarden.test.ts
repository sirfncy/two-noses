import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HUNDAR } from '../src/karaktarer';
import { BO, kanterna } from '../src/regler/bana';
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
const vidSkal = (skal: number, losta: string[] = []): Sparat => ({ v: 2, bana: 'tradgarden', skal, losta, godis: [], ben: [], klar: false });
const START: Sparat[] = [
  vidSkal(0), vidSkal(2, ['droppe', 'droppe2']), vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka']),
  vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2']),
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

test('100 godisar, 25 i varje scen, och alla går att nå', async () => {
  const g = tradgarden.godis;
  expect(g.length).toBe(100);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([25, 25, 25, 25]);
  expect(g.filter((q) => q.dold || q.under || q.jord).length).toBe(15);
  const fel: number[] = [];
  g.forEach((q, i) => {
    const luft = q.z < -199 && q.z > -312;
    const h = tradgarden.humla!;
    if (luft) {
      if (Math.abs(q.x) > h.bredd || q.y < h.yMin || q.y > h.yMax) fel.push(i);
      return;
    }
    // Bågen över hoppsvampen prövas för sig.
    if (q.y > 2 && tradgarden.hyss.some((s) => s.hopp && Math.hypot(q.x - s.x, q.z - s.z) < 4)) return;
    // Något att stå på under godiset, och inget block som sitter i vägen.
    const inuti = tradgarden.block.some((b) => { const [x0, x1, z0, z1] = kanterna(b); return b.typ !== 'mark' && b.typ !== 'hylla' && q.x > x0 - 0.3 && q.x < x1 + 0.3 && q.z > z0 - 0.3 && q.z < z1 + 0.3 && q.y < b.topp; });
    const toppar = [
      ...tradgarden.block.filter((b) => (b.typ === 'mark' || b.typ === 'hylla') && Math.abs(q.x - b.x) <= b.b / 2 && Math.abs(q.z - b.z) <= b.d / 2).map((b) => b.topp),
      ...tradgarden.tunga.filter((b) => b.farja && Math.abs(q.x - b.farja[0]) < 0.8 && q.z < b.till[1] && q.z > b.farja[1]).map(() => 0.25),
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
/** Ställer en hund på en plats, utan att den går dit. */
const stall = (v: Varld, i: 0 | 1, x: number, z: number, y = 0) => {
  const w = v as unknown as { satt: (h: unknown, i: number, x: number, y: number, z: number) => void; inre: { mitt: number; trygg: number[]; kropp: { setTranslation: (p: object, a: boolean) => void } }[] }, h = v.hundar[i];
  Object.assign(h, { vx: 0, vy: 0, vz: 0, bubbla: 0, ombord: '', paMarken: true });
  w.satt(h, i, x, y, z);
  w.inre[i].kropp.setTranslation({ x, y: y + w.inre[i].mitt, z }, true);
  w.inre[i].trygg = [x, y, z];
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
  const p = tradgarden.hyss.filter((h) => h.typ === 'pol')[1], v = await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka']));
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
    const v = await skapa(vidSkal(3, ['droppe', 'droppe2', 'arta']));
    v.auto[0] = v.auto[1] = false;
    const styr = (tx: number, tz: number) => { const s = [STILLA, STILLA]; s[i] = mot(v, i, tx, tz); v.steg([s[0], s[1]]); };
    for (let n = 0; n < 900; n++) styr(x, n < 700 ? -89 : -93);
    return Math.hypot(v.hundar[i].x + 10.5, v.hundar[i].z + 91.2 + BO.r) < BO.r - 0.3;
  };
  expect([await forbi(0, -10.5), await forbi(0, -11.7), await forbi(0, -9.3), await forbi(1, -10.5)]).toEqual([true, false, false, false]);
});
test('grodan hjälper den lilla hunden: ett skall och ärtskidan blir en bro', async () => {
  const v = await skapa(vidSkal(3, ['droppe', 'droppe2'])), q = v.tung('arta'), platser = [JSON.stringify(v.grodplats(q))];
  v.auto[0] = v.auto[1] = false;
  for (let n = 0; n < 200; n++) v.steg([mot(v, 0, 5.6, -92.4), STILLA]);
  expect(q.klar).toBe(false);
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  // Resten sköter grodan själv, hopp för hopp.
  let n = 0;
  for (; n < 60 * 4 && !q.klar; n++) {
    v.steg([STILLA, STILLA]);
    platser.push(JSON.stringify(v.grodplats(q)));
  }
  expect(q.klar).toBe(true);
  expect(n * INST.steg).toBeLessThan(2.5);
  expect(new Set(platser).size).toBe(3);
  expect(v.handelser.some((h) => h.typ === 'valter')).toBe(true);
});
test('varje hund vattnar sin egen morot från sin egen platta, och den sista gräver de fram', async () => {
  const k = tradgarden.kanna!, v = await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka'])), H = INST.handling;
  const vuxna = () => v.morotter.map((m) => m.vuxen >= 1), platta = (vem: string) => k.plattor.find((p) => p.vem === vem)!;
  for (const [n, p] of k.plattor.entries()) for (const q of [...k.plattor.slice(n + 1), ...k.morotter]) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(p.r + q.r);
  // Vid kannan, på andra sidan gräset.
  stall(v, 0, -2, -166);
  stall(v, 1, 2, -166);
  const hall = (a: [number, number], b: [number, number], sek = 6) => { for (let n = 0; n < 60 * sek; n++) v.steg([mot(v, 0, ...a), mot(v, 1, ...b)]); };
  const L = platta('liten'), S = platta('stor');
  hall([-2, -166], [2, -166], 2);
  // Fel hund på plattan ger inget vatten.
  hall([S.x, S.z], [L.x, L.z]);
  expect([vuxna(), v.kanna]).toEqual([[false, false, false], { tryckt: [false, false], mal: -1 }]);
  hall([L.x, L.z], [2, -166]);
  expect(vuxna()).toEqual([true, false, false]);
  hall([-2, -166], [S.x, S.z]);
  expect(vuxna()).toEqual([true, true, false]);
  // Den tredje lossnar lite för varje tag och skjuter upp till sist, hur många som än gräver.
  const m = k.morotter[2], q = v.morotter[2], hojder: number[] = [];
  hall([m.x - 1.1, m.z + 1.5], [m.x + 1.1, m.z + 1.5]);
  for (let tag = 0; tag < H.morotTag; tag++) {
    const i = (tag % 2) as 0 | 1;
    expect(v.handling(i).typ).toBe('grav');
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
test('den som står på högen när moroten skjuter upp åker med upp', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka', 'morot0', 'morot1'])), m = tradgarden.kanna!.morotter[2];
  v.auto[0] = v.auto[1] = false;
  stall(v, 0, m.x, m.z, 0.55);
  stall(v, 1, m.x, m.z + 1.8);
  for (let n = 0; n < 60 * 8 && v.morotter[2].vuxen < 1; n++) v.steg([STILLA, { ...STILLA, formaga: n % 30 ? 0 : 1 }]);
  for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]);
  expect({ paMarken: v.hundar[0].paMarken, y: +v.hundar[0].y.toFixed(1) }).toEqual({ paMarken: true, y: 3.1 });
});
test('hoppsvampen kastar bara högt nog när båda studsar på den, och sedan för alla', async () => {
  const s = tradgarden.hyss.find((h) => h.hopp)!, gras = tradgarden.block.find((b) => b.typ === 'mur' && b.b === tradgarden.bredd)!;
  const nytt = async () => { const v = await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka'])); stall(v, 0, -3, s.z + 3); stall(v, 1, 3, s.z + 3); return v; };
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
test('hur stenarna än puttas går det alltid att komma åt dem', async () => {
  for (const [id, skal] of [['droppe2', 2], ['sten', 4]] as const) {
    const v = await skapa(vidSkal(skal, skal === 4 ? ['droppe', 'droppe2', 'arta', 'port0', 'kruka'] : ['droppe'])), q = v.tung(id), halv = tradgarden.bredd / 2;
    v.auto[0] = v.auto[1] = false;
    if (id === 'droppe2') { stall(v, 1, 0, -60); for (let n = 0; n < 100; n++) v.steg([STILLA, { ...STILLA, z: -1 }]); }
    expect({ id, klar: q.klar }).toEqual({ id, klar: id === 'droppe2' });
    for (let gang = 0; gang < 26 && !q.borta; gang++) {
      const a = gang * 2.399, dx = Math.cos(a), dz = Math.sin(a) * 0.6;
      // En fri plats bakom stenen, sett åt det håll den ska.
      stall(v, 1, Math.max(-halv + 0.6, Math.min(halv - 0.6, q.x - dx * (q.t.r + 0.55))), q.z - dz * (q.t.r + 0.55));
      for (let n = 0; n < 110; n++) v.steg([STILLA, { ...STILLA, x: dx, z: dz }]);
      stall(v, 1, q.x > 0 ? q.x - 6 : q.x + 6, q.z);
      for (let n = 0; n < 260; n++) v.steg([STILLA, STILLA]);
      if (q.borta) break;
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
  const alla = ['droppe', 'droppe2', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2'];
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
test('humlan skakar av sig hundarna i en båge och de landar på marken', async () => {
  const v = await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka', 'morot0', 'morot1', 'morot2'])), typer: string[] = [];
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
  const v = await skapa(vidSkal(3, ['droppe', 'droppe2', 'arta', 'port0']));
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
test('båten väntar på båda, och benet mitt på vattnet tas på vägen', async () => {
  const { v, bat, putta } = await vidBaten();
  putta(() => STILLA);
  for (let n = 0; n < 60 * 8; n++) v.steg([STILLA, mot(v, 1, 0.5, -116)]);
  expect([bat.over, v.hundar[1].y > 0.2]).toEqual([0, true]);
  const ben = tradgarden.godis.findIndex((g) => g.z === -126);
  let sen = 0;
  for (let n = 0; n < 60 * 20 && bat.over < 1; n++) {
    // Nu är den första hunden på väg: runt till kanten och ombord.
    sen ||= Math.hypot(v.hundar[0].x + 0.5, v.hundar[0].z + 112.5) < 0.4 ? 1 : 0;
    v.steg([mot(v, 0, -0.5, sen ? -116 : -112.5), mot(v, 1, 0.5, -116)]);
  }
  expect([bat.over, v.godis.has(ben)]).toEqual([1, true]);
  // En sparning efter båten börjar med den på andra sidan.
  expect((await skapa(vidSkal(4, ['droppe', 'droppe2', 'arta', 'port0', 'kruka']))).tung('kruka').z).toBe(-134);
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
