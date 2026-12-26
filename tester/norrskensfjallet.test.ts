import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { fullt, kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { banhojd, hojdlinje, BOJ, ramphojd, rannan } from '../src/regler/slade';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { LJUD } from '../src/spelskarm/fjallljud';
import ljudkoden from '../src/spelskarm/fjallljud.ts?raw';
import { BACKEN, FJALL, GRANAR, HOJD, SKALNR, norrskensfjallet, TOPPDRIVAN } from '../src/varldar/norrskensfjallet';
import { medKompis, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(norrskensfjallet), bana = norrskensfjallet;
const skal = (n: number, losta: string[] = []) => vidSkal(n, [...lostaFore(bana, n), ...losta]), f = (v: Varld) => v.egna as Fjallet;

test('två hundar klarar hela kapitlet i lagom tid', async () => {
  const tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg); } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
  // Fjället är spelets längsta kapitel, och det ska det vara. Björnungen tar 25 sekunder, lavinen 42, liften 40, snökanonen 25 och den blanka isen 20.
  expect(r.tid).toBeGreaterThan(300);
  expect(r.tid).toBeLessThan(400);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam klarar ingen av scenerna', async () => {
  for (const [n, slut, ...losta] of [[0, -7], [0, -33, 'kulan'], [1, -93], [2, -244], [SKALNR.kronet, -393]] as [number, number, ...string[]][]) for (const bara of [0, 1] as const) {
    const r = await spela({ bara, sparat: skal(n, losta), sekunder: 40 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut - 1, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  }
}, 240000);
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = await Promise.all([spela({ sekunder: 70 }), spela({ sekunder: 70 })]), bild = (v: Varld) => JSON.stringify([v.hundar, f(v).isen.block, f(v).slunga.boll, f(v).sken.bagar.map((q) => q.bitar)]);
  expect(bild(a.v)).toBe(bild(b.v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(bana.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = bana.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(bana, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y - p.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
}, 240000);
test('bara en vattenskål per ö', () => {
  const oar = bana.block.filter((b) => b.typ === 'mark').map((b) => bana.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2).length);
  expect(oar).toEqual(oar.map(() => 1));
  expect(oar.length).toBe(bana.skalar.length);
});
test.each([0, 1] as const)('kompisen spelar sin del med en spelare som bara gör sin egen (datorn är hund %i)', async (dator) => {
  const { v, langst } = await medKompis(bana, dator);
  expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
  expect(Math.max(...Object.values(langst))).toBeLessThan(60);
}, 240000);
/** Två nya datorhundar tar över och ska klara så här många moment till. */
async function vidare(v: Varld, antal: number, sekunder: number) {
  const k = [new Kompis(true), new Kompis(true)], klara = () => bana.moment.filter((m) => !m.extra && m.klar(v)).length, fore = klara();
  for (let n = 0; n < sekunder / INST.steg && !v.klar && klara() < fore + antal; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  return v.klar || klara() >= fore + antal;
}
test('den som ramlar ner i ett hål kommer alltid upp och vidare', async () => {
  const is = ['proppen', 'stoppet', 'kroken'], fel: string[] = [];
  // Skålen, det som redan är löst, var båda står, och var den ena ramlar ner.
  const hal: [number, string[], [number, number, number], ...[number, number, number][]][] = [
    [0, [], [-4, 4, -20], [1, 0.2, -31], [3.4, 0.2, -32.5], [7, 0.2, -18]],
    [0, ['snobron', 'slungan'], [-4, 4, -62], [-1.9, 0.2, -71], [9, 0.2, -66], [3.4, 0.2, -65]],
    // Bakom åsen innan snöbollen har rullat ner. Där är väggen i vägen om man går rakt mot bollen.
    [0, ['snobron'], [-3, 4, -48], [2.6, 0.2, -65], [9, 0.2, -70]],
    [1, is, [0, 12.8, -117], [-10, 8, -123.5], [2, 8, -123.5]],
    [2, ['snokanonen'], [0, 16.1, -228], [-9, 12.5, -239], [12, 12.5, -243.3]],
    [2, ['snokanonen', 'bage1'], [0, 16.1, -250], [2, 12.5, -242], [-11, 12, -251], [2, 12, -263]],
    [2, ['snokanonen', 'bage1', 'bage2'], [4, 16.8, -271], [8.5, 12, -263], [12.4, 12, -281], [-12.4, 12, -290]],
    // I gapet under linbanan, medan vännen väntar vid kanten.
    [2, ['snokanonen', 'bage1', 'bage2'], [0, 16.8, -271], [3, 12, -362], [-6, 12, -366]],
  ];
  for (const [n, losta, [x, y, z], ...ner] of hal) for (const [hx, hy, hz] of ner) for (const i of [0, 1] as const) {
    const v = await skapa(vidSkal(n, [...lostaFore(bana, n), ...losta]));
    stall(v, 0, x - 0.7, z, y + 0.05), stall(v, 1, x + 0.7, z, y + 0.05);
    for (let k = 0; k < 60; k++) v.steg([STILLA, STILLA]);
    stall(v, i, hx, hz, hy);
    if (!(await vidare(v, 1, 45))) fel.push(`hund ${i} från ${[hx, hy, hz]} står kvar vid ${v.moment()?.id} ${[v.hundar[i].x, v.hundar[i].y, v.hundar[i].z].map(Math.round)}`);
  }
  expect(fel).toEqual([]);
}, 240000);
test.each([0, 1, 2, 3])('slumpade tryck kan aldrig låsa något (från vattenskål %i)', async (n) => {
  const fel: string[] = [];
  for (let fro = 1; fro <= 6; fro++) {
    let tal = fro * 7919 + n * 104729 + 1;
    const slump = () => (tal = (tal * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, v = await skapa(skal(n));
    // Var och en trycker på måfå en stund, spelar som vanligt en stund och så om igen.
    const gor = [0, 1].map(() => ({ till: 0, styr: (): Styrning => STILLA }));
    for (let k = 0; k < (n === 3 ? 12 : 25) / INST.steg && !v.klar; k++) {
      const s = gor.map((g, i) => {
        if (k >= g.till) {
          const dator = slump() < 0.5, kompis = new Kompis(true), a = slump() * 6.3, hall = slump() < 0.5;
          let tryck = 1;
          g.till = k + (dator ? 60 + slump() * 240 : 12 + slump() * 50);
          g.styr = dator ? () => kompis.las(v, i as 0 | 1) : () => ({ x: Math.cos(a), z: Math.sin(a) - 0.35, hopp: hall ? 0 : tryck, formaga: (tryck ? tryck-- : 0), hallerFormaga: hall });
        }
        return g.styr();
      });
      v.steg([s[0], s[1]]);
    }
    if (!(await vidare(v, 2, 75))) fel.push(`frö ${fro}: ${v.moment()?.id} ${v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join())}`);
  }
  expect(fel).toEqual([]);
}, 240000);
test('den som har hamnat på fel sida hämtas till vännen av en bubbla, men aldrig den som kan ta sig dit själv', async () => {
  const { A, T, R2, R3 } = HOJD, liten = 0, stor = 1, bada = [liten, stor];
  // Skålen, det som är löst, vem som står fel, var den står, var vännen står och om en bubbla ska komma.
  const fall: [number, string[], number[], number[], number[], boolean][] = [
    // Nere i den första klyftan, så långt från vännen att den inte kommer upp för backen.
    [0, ['snobron'], bada, [10.5, 1.9, -20], [-5, A, -37.5], true],
    // Och i den andra, medan vännen väntar vid isen före åsen.
    [0, ['snobron'], bada, [3, 0.1, -66], [0, A, -44.6], true],
    // Under isväggen, när vännen redan är uppe. Den lilla dras däremot upp med repet, om vännen kan gå fram till det.
    [1, [], [stor], [-5, A, -68], [0, T, -78], true], [1, [], [liten], [0, 0.1, -70], [3, T, -78], false], [1, [], [liten], [0, 0.1, -70], [0, T, -98], true],
    // Bakom isproppen och uppe i nästa tunnel, efter ett hopp från vännens rygg.
    [1, [], bada, [5, T, -98], [0, T, -88], true], [1, ['proppen'], bada, [3, R2, -108], [0, T, -98], true],
    // I snögropen under den första bågen, med vännen längst fram på ön. Är den nära går det att gå upp för backen.
    [2, ['snokanonen', 'bage1'], bada, [9, 13.9, -237.2], [0.6, R3, -257.4], true], [2, ['snokanonen', 'bage1'], bada, [9, 13.9, -237.2], [0.6, R3, -247], false],
  ];
  for (const [n, losta, vilka, [x, y, z], [vx, vy, vz], ska] of fall) for (const i of vilka as (0 | 1)[]) {
    const v = await skapa(vidSkal(n, [...lostaFore(bana, n), ...losta])), h = v.hundar[i], van = v.hundar[i ? 0 : 1];
    stall(v, i, x, z, y), stall(v, i ? 0 : 1, vx, vz, vy);
    // Den hoppar på stället, för bubblan får gärna komma mitt i ett hopp.
    for (let k = 0; k < 8 / INST.steg; k++) { const s: Styrning = { ...STILLA, hopp: h.z === z && k % 25 === 0 ? 1 : 0 }; v.steg(i ? [STILLA, s] : [s, STILLA]); }
    const bubbla = v.handelser.some((q) => q.typ === 'bubbla' && q.hund === i), hos = Math.hypot(h.x - van.x, h.z - van.z) < 3 && Math.abs(h.y - van.y) < 0.2;
    expect({ n, i, fran: [x, y, z], bubbla, hos }).toEqual({ n, i, fran: [x, y, z], bubbla: ska, hos: ska });
  }
});
test('båda kommer upp på släden, var de än börjar runt den', async () => {
  const S = FJALL.slade, fel: string[] = [];
  for (const i of [0, 1] as const) for (let n = 0; n < 12; n++) {
    const a = (n / 12) * 2 * Math.PI, v = await skapa(vidSkal(SKALNR.dalen, [...lostaFore(bana, SKALNR.dalen), 'liften', 'chokladen'])), k = [new Kompis(true), new Kompis(true)];
    // Den ena sitter redan. Den andra står tätt intill, även på fel sida och i skarven mitt på släden.
    stall(v, i ? 0 : 1, S.x, S.z + 1.6, S.y), v.steg([STILLA, STILLA]);
    f(v).slade.stigPa(v.hundar[i ? 0 : 1], i ? 0 : 1);
    for (let q = 0; q < 60; q++) v.steg([STILLA, STILLA]);
    stall(v, i, S.x + Math.sin(a) * 1.15, S.z + Math.cos(a) * 1.9, S.y);
    for (let q = 0; q < 8 / INST.steg && f(v).slade.lage === 'vantar'; q++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (f(v).slade.lage === 'vantar') fel.push(`hund ${i} från håll ${n}: ${[v.hundar[i].x, v.hundar[i].z].map((q) => q.toFixed(1))}`);
  }
  // Den som redan har klättrat upp på medarna själv sätter sig när den trycker.
  const v = await skapa(vidSkal(SKALNR.dalen, [...lostaFore(bana, SKALNR.dalen), 'liften', 'chokladen']));
  stall(v, 0, S.x, S.z - 0.85, S.y + 1);
  for (let q = 0; q < 30; q++) v.steg([STILLA, STILLA]);
  expect(v.hundar[0].y).toBeGreaterThan(S.y + 0.6);
  v.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  for (let q = 0; q < 60; q++) v.steg([STILLA, STILLA]);
  expect({ fel, uppe: v.hundar[0].ombord }).toEqual({ fel: [], uppe: 'slade' });
});
test('datorns hund går runt isblocket och den höga drivan, och bubblan släpper aldrig någon i en stam', async () => {
  const { R2 } = HOJD, tid = (v: Varld, klar: () => boolean, k: Kompis[], hogst = 15) => { let t = 0; for (; t < hogst && !klar(); t += INST.steg) v.steg([k[0].las(v, 0), k[1].las(v, 1)]); return t; };
  // Båda står bakom isblocket som ska skjutas, så den stora måste runt det för att kunna ta emot.
  for (const dator of [0, 1]) {
    const v = await skapa(vidSkal(1, [...lostaFore(bana, 1), 'proppen', 'stoppet'])), k = [new Kompis(dator !== 0), new Kompis(dator !== 1)];
    stall(v, 0, 8.4, -110, R2), stall(v, 1, 8.5, -109.1, R2);
    expect(tid(v, () => f(v).isen.hitta('kroken').klar, k), `isblocket, datorn är hund ${dator}`).toBeLessThan(15);
  }
  // Blocket i sprickan är smalt. Den som står längst ut på det hittar ändå över.
  for (const i of [0, 1] as const) for (const [x, z] of [[-1.3, -124.3], [1.3, -123], [1.2, -124.6]]) {
    const v = await skapa(vidSkal(1, [...lostaFore(bana, 1), 'proppen', 'stoppet', 'kroken']));
    stall(v, i, x, z, R2 + 0.02), stall(v, i ? 0 : 1, 0, -127.2, R2);
    expect(tid(v, () => v.hundar.every((h) => h.z < -126.4), [new Kompis(true), new Kompis(true)]), `hund ${i} på blocket vid ${x}, ${z}`).toBeLessThan(10);
  }
  // Bakom drivan är det smalt ut mot kanten. Där går ingen, oavsett vilken sida den kommer ifrån.
  for (const i of [0, 1] as const) for (let n = 0; n < 8; n++) {
    const a = (n / 8) * 2 * Math.PI, x = TOPPDRIVAN.x + Math.sin(a) * 2.2, z = TOPPDRIVAN.z + Math.cos(a) * 2.2;
    if (Math.hypot(x, z + 1133) > 13) continue;
    const v = await skapa(skal(SKALNR.toppen));
    stall(v, i, x, z, TOPPDRIVAN.y), stall(v, i ? 0 : 1, 0, -1140, TOPPDRIVAN.y);
    expect(tid(v, () => f(v).halsduk.loss > 0, [new Kompis(true), new Kompis(true)]), `hund ${i} från håll ${n}`).toBeLessThan(10);
  }
  // Platsen bredvid vännen är mitt i granens stam. Då kommer bubblan ner hos vännen i stället.
  const v = await skapa(vidSkal(0, [...lostaFore(bana, 0), 'snobron'])), h = v.hundar[1], gran = GRANAR[3];
  stall(v, 1, 10.5, -20, 1.9), stall(v, 0, gran[0] - 1.8, gran[2], HOJD.A);
  for (let q = 0; q < 6 / INST.steg; q++) v.steg([STILLA, STILLA]);
  expect({ hos: Math.hypot(h.x - v.hundar[0].x, h.z - v.hundar[0].z) < 2, fritt: Math.hypot(h.x - gran[0], h.z - gran[2]) > 1.3 }).toEqual({ hos: true, fritt: true });
});
test('släpper den stora taget mitt i en sving landar den lilla mjukt, kommer upp och kommer över', async () => {
  const utfall: unknown[] = [], efter = [0.2, 0.4, 0.6, 0.7];
  // Svingen över varje klyfta i den första scenen: det som redan är löst och var den lilla ska landa. Den stora släpper olika sent.
  for (const [losta, x, y] of [[[], 5.6, 4], [['snobron', 'slungan'], 6, 5.2]] as [string[], number, number][]) for (const e of efter) {
    const v = await skapa(vidSkal(0, losta)), k = [new Kompis(true), new Kompis(true)], h = v.hundar[0];
    let iLuften = 0, mjukt = 0, over = false;
    for (let n = 0; n < 40 / INST.steg && !over; n++) {
      const s = ([0, 1] as const).map((q) => k[q].las(v, q));
      if (h.ombord === 'repet') iLuften += INST.steg;
      v.steg([s[0], iLuften > e && !mjukt ? { ...s[1], hallerFormaga: false, formaga: 0 } : s[1]]);
      mjukt += v.handelser.splice(0).filter((q) => q.typ === 'fjall:mjukt' && q.hund === 0).length;
      over = mjukt > 0 && h.paMarken && !h.ombord && h.x > x - 1.5 && Math.abs(h.y - y) < 0.6;
    }
    utfall.push({ x, e, mjukt, over });
  }
  expect(utfall).toEqual([5.6, 6].flatMap((x) => efter.map((e) => ({ x, e, mjukt: 1, over: true }))));
}, 240000);
test('den som rycks upp för isväggen går aldrig genom isen, var den än står', async () => {
  const fel: string[] = [], hojd = 0.8;
  // Nere i klyftan, på hyllan vid vinschen och inne i nischen.
  for (const [x, y, z] of [[-2, 0, -72.4], [0, 0, -70], [2, 0, -68], [3.4, 0, -72.6], [4.9, 0, -71], [4.9, 0, -68], [5.9, 5.2, -69.6], [8.5, 5.2, -70.2], [9.6, 5.2, -72.2], [12.5, 5.2, -72.4], [9, 6.9, -73.8], [10.1, 6.9, -74.4], [11.3, 6.9, -73.6]] as [number, number, number][]) {
    const v = await skapa(vidSkal(0, ['snobron', 'slungan'])), l = v.med('skall'), s = v.med('klibb'), h = v.hundar[l], [sx, sy, sz] = FJALL.repplatser[2].stolpe;
    stall(v, l, x, z, y + 0.05), stall(v, s, sx + 0.6, sz - 0.6, sy);
    const hall: Styrning = { ...STILLA, formaga: 1, hallerFormaga: true };
    let ryckt = false, klar = false;
    for (let n = 0; n < 6 / INST.steg && !klar; n++) {
      v.steg(l === 0 ? [STILLA, hall] : [hall, STILLA]);
      for (const q of v.handelser.splice(0)) (ryckt ||= q.typ === 'fjall:ryck'), (klar ||= q.typ === 'fjall:landar');
      const i = ryckt && bana.block.find((b) => !b.vrid && Math.abs(h.x - b.x) < b.b / 2 + 0.2 && Math.abs(h.z - b.z) < b.d / 2 + 0.2 && h.y < b.topp - 0.25 && h.y + hojd > b.topp - (b.h ?? 99));
      if (i) fel.push(`från ${x},${y},${z}: i isen vid ${[h.x, h.y, h.z].map((q) => q.toFixed(1))} (${i.typ} topp ${i.topp})`);
    }
    if (!klar || Math.abs(h.y - sy) > 0.1) fel.push(`från ${x},${y},${z}: kom inte upp`);
  }
  expect(fel).toEqual([]);
}, 240000);
test('i blåsten kommer den lilla bara fram i lä, och den stora blir en snögubbe tills någon skäller', async () => {
  const N = INST.fjall.blast, { yta: [, , z0, z1], y } = FJALL.blast, fram: Styrning = { ...STILLA, z: -1 };
  /** Den lilla och den stora på var sin plats, och en funktion som spelar en stund och säger vad som hände. */
  const borja = async (liten: [number, number], stor: [number, number]) => {
    const v = await skapa(vidSkal(1, lostaFore(bana, 2).filter((k) => k !== 'blasten'))), l = v.med('skall'), s = v.med('klibb'), hande: string[] = [];
    stall(v, l, ...liten, y), stall(v, s, ...stor, y);
    const kor = (sekunder: number, styr: (v: Varld) => [liten: Styrning, stor: Styrning]) => {
      for (let n = 0; n < sekunder / INST.steg; n++) {
        const [a, o] = styr(v);
        v.steg(l === 0 ? [a, o] : [o, a]);
        hande.push(...v.handelser.splice(0).map((h) => h.typ).filter((typ) => typ.startsWith('fjall:')));
      }
    };
    return { v, L: v.hundar[l], S: v.hundar[s], B: f(v).blast, hande, kor };
  };
  // Ensam springer den lilla på stället och blåser tillbaka, hur länge den än försöker.
  const e = await borja([1, z1 + 1], [-3, z1 + 2]);
  let langst = z1;
  for (let n = 0; n < 12; n++) e.kor(1, () => [fram, STILLA]), (langst = Math.min(langst, e.L.z));
  expect(langst).toBeGreaterThan(z1 - 3);
  expect(e.hande.filter((h) => h === 'fjall:blasibort').length).toBeGreaterThan(2);
  // Bakom den stora går det bra. Den stora blir stående tills den lilla skäller, och då mojnar det snart.
  const t = await borja([0.2, z1 + 1.4], [0, z1 + 0.2]), emot = (): Styrning => ({ ...fram, hallerFormaga: t.B.by > 0 }); // spjärn i kastbyn
  t.kor(N.snoar / N.stor + 1 + N.by.varnar + N.by.blaser, () => [fram, emot()]);
  expect({ fast: t.B.fast > 0, bakom: t.L.z - t.S.z > 0.4 && t.L.z - t.S.z < 1.6, blastBort: t.hande.includes('fjall:blasibort') }).toEqual({ fast: true, bakom: true, blastBort: false });
  const forr = t.S.z;
  t.kor(0.5, () => [STILLA, fram]);
  expect(t.S.z).toBe(forr);
  t.kor(INST.steg, () => [{ ...STILLA, formaga: 1 }, fram]);
  expect(t.B.fast).toBe(0);
  t.kor(14, (v) => [{ ...fram, formaga: +(t.B.fast > 0.5 && v.stegNr % 60 === 0) }, emot()]);
  expect({ klart: t.B.losta(), lugnt: t.B.kraft, igenom: t.L.z < z0 && t.S.z < z0 }).toEqual({ klart: ['blasten'], lugnt: 0, igenom: true });
  // Går den stora ensam nyser den loss sig själv, och till slut mojnar det för den som blev kvar.
  const s = await borja([2, z1 + 2], [0, z1 + 0.2]);
  s.kor((z1 - z0) / N.stor + Math.floor((z1 - z0) / N.snoar) * (N.nyser + N.by.varnar + N.by.blaser) + N.ensam + 2, () => [STILLA, { ...fram, hallerFormaga: s.B.by > 0 }]);
  expect({ nos: s.hande.includes('fjall:loss'), klart: s.B.losta() }).toEqual({ nos: true, klart: ['blasten'] });
});

test('kastbyn i blåsten: den stora tar spjärn och ger lä, den som missar blåser tillbaka, och varje miss gör det lättare', async () => {
  const B = INST.fjall.blast.by, { yta: [, , z0, z1], y } = FJALL.blast, fram: Styrning = { ...STILLA, z: -1 };
  /** Den lilla går bakom den stora och skäller loss snön. `stor` är hur den stora spelas. */
  const kor = async (stor: (b: Fjallet['blast'], n: number) => Styrning, mest = 60) => {
    const v = await skapa(vidSkal(1, lostaFore(bana, 2).filter((k) => k !== 'blasten'))), l = v.med('skall'), s = v.med('klibb'), b = f(v).blast, hande: { typ: string; tid: number; z: number; lilla: number }[] = [];
    stall(v, l, 0.2, z1 + 1.4, y), stall(v, s, 0, z1 + 0.2, y);
    let t = 0;
    for (let n = 0; t < mest && !b.losta().length; n++, t += INST.steg) {
      const a: Styrning = { ...fram, formaga: +(b.fast > 0.5 && n % 60 === 0) }, o = stor(b, n);
      v.steg(l === 0 ? [a, o] : [o, a]);
      for (const h of v.handelser.splice(0)) if (h.typ.startsWith('fjall:')) hande.push({ typ: h.typ, tid: t, z: v.hundar[s].z, lilla: v.hundar[l].z });
    }
    return { t, b, v, antal: (typ: string) => hande.filter((h) => h.typ === `fjall:${typ}`).length, forsta: (typ: string) => hande.find((h) => h.typ === `fjall:${typ}`)! };
  };
  // Den som håller knappen från att byn syns står kvar, och den lilla är hela tiden i lä.
  const bra = await kor((b) => ({ ...fram, hallerFormaga: b.by > 0.4 }));
  expect({ klart: bra.b.losta(), emot: bra.antal('stodemot') > 1, tog: bra.antal('bytog'), bort: bra.antal('blasibort') }).toEqual({ klart: ['blasten'], emot: true, tog: 0, bort: 0 });
  expect(bra.t).toBeLessThan(20);
  // Man ser den i god tid innan den är framme.
  expect(bra.forsta('bytar').tid - bra.forsta('kastby').tid).toBeGreaterThan(0.8);
  // Ett enda tryck räcker, om det kommer när byn är framme.
  let forr = 0;
  const tryck = await kor((b) => { const nu = +(b.by > b.varnar - 0.15 && forr <= b.varnar - 0.15); forr = b.by; return { ...fram, formaga: nu }; });
  expect([tryck.antal('bytog'), tryck.b.losta()]).toEqual([0, ['blasten']]);
  // Den som hoppar över spjärnen glider tillbaka med vännen, och det går aldrig fortare. Efter några missar står den emot av sig själv.
  const slarv = await kor(() => fram);
  expect({ tog: slarv.antal('bytog'), klart: slarv.b.losta() }).toEqual({ tog: B.sjalv, klart: ['blasten'] });
  expect(slarv.t).toBeGreaterThan(bra.t);
  expect(slarv.t).toBeLessThan(30);
  // Den som alltid är 0,8 sekunder sen klarar det också.
  let sedan = 0;
  const sen = await kor((b) => { sedan = b.by > 0.25 ? sedan + INST.steg : 0; return { ...fram, hallerFormaga: sedan > 0.8 }; });
  expect(sen.b.losta()).toEqual(['blasten']);
  expect(sen.antal('bytog')).toBeLessThan(3);
  expect(z0).toBeLessThan(z1);
});
/** Högsta marken under en punkt, av allt som går att stå på när allt är löst. */
function markhojd(x: number, z: number, under: number) {
  // Backen där lavinen går och liften drar är en enda yta, inte block.
  const backen = z < BACKEN[0][0] && z > BACKEN.at(-1)![0] ? hojdlinje(BACKEN, z) : -99;
  return Math.max(backen, ...bana.block.filter((b) => { const [x0, x1, z0, z1] = kanterna(b); return x >= x0 && x <= x1 && z >= z0 && z <= z1 && (!b.rund || Math.hypot(x - b.x, z - b.z) < b.b / 2); }).map((b) => {
    if (b.slutt === undefined) return b.topp;
    const s = Math.sin(b.vrid ?? 0), k = Math.cos(b.vrid ?? 0), langs = (z - b.z) * k + (x - b.x) * s;
    return b.topp + (b.slutt - b.topp) * (0.5 - langs / b.d);
  }).filter((y) => y < under + 0.4));
}
test('85 små ben och 3 stora, jämnt fördelade och 15 av dem sticker upp ur snön', async () => {
  const g = bana.godis;
  expect(g.length).toBe(85);
  for (const s of [0, 1, 2, 3]) expect(g.filter((q) => q.scen === s).length, `del ${s}`).toBeGreaterThan(15);
  expect(fullt(bana)).toBe(100);
  expect(g.filter((q) => q.sticker).length).toBe(15);
  // Alla syns från början.
  expect(g.filter((q) => q.under || q.jord || q.egen)).toEqual([]);
  for (const q of g) for (const s of bana.skalar) expect(Math.hypot(skalX(s) - q.x, s.z - q.z)).toBeGreaterThan(1);
  // Det som hundarna inte tog på vägen ska ligga en bit över marken, eller mitt på slädens bana.
  const tagna = (await spela({ extra: true })).v.godis, fel: string[] = [];
  // Den som åker isrutschkanan får det som ligger i den.
  const v = await skapa();
  stall(v, v.med('skall'), 11.4, -43.3, 6.3);
  for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
  v.godis.forEach((n) => tagna.add(n));
  g.forEach((q, n) => {
    if (tagna.has(n)) return;
    const slade = FJALL.slade, paBanan = q.scen === 3 && q.z < -834 && q.z > slade.hopp.fran[2], topp = paBanan ? banhojd(slade, q.z) + BOJ * q.x * q.x * rannan(slade, q.z) : markhojd(q.x, q.z, q.y), ramp = slade.sprickor.find((k) => Math.abs(k.z - q.z) < 2);
    const over = q.y - topp - (paBanan && ramp ? ramphojd(ramp, q.z) : 0);
    if (over < 0.3 || over > 1.3 || (paBanan && Math.abs(q.x) > slade.bredd)) fel.push(`${n}: ${[q.x, q.y, q.z].map((k) => k.toFixed(1))} är ${over.toFixed(1)} över marken`);
  });
  expect(fel).toEqual([]);
});

test('varje händelse på fjället har ett ljud, och varje inspelning finns', () => {
  const regler = Object.values(import.meta.glob('../src/regler/*.ts', { query: '?raw', eager: true, import: 'default' }) as Record<string, string>);
  const typer = new Set(regler.flatMap((kod) => [...kod.matchAll(/'fjall:([a-z]+)'/g)].map((m) => m[1])));
  expect(typer.size).toBeGreaterThan(45);
  expect([...typer].filter((typ) => !LJUD[typ])).toEqual([]);
  const finns = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  const ur = Object.values(LJUD).flatMap((f) => (f ? [f({ nr: 1 }, true), f({ nr: 0 }, false)] : [])).flatMap((q) => q.in ?? []).map(([namn]) => namn);
  const direkt = [...ljudkoden.matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]);
  expect(direkt.length).toBeGreaterThan(5);
  expect([...new Set([...ur, ...direkt])].filter((namn) => !finns.has(namn))).toEqual([]);
});

test('hyssen: snögubben byggs bara av båda, ripan flyger vidare av ett skall och istapparna spelar', async () => {
  const { snogubbe: g, ripor, klockor } = FJALL, TRYCK: Styrning = { ...STILLA, formaga: 1 };
  const kor = (v: Varld, sek: number, tryck: (n: number) => [Styrning, Styrning] = () => [STILLA, STILLA]) => { const typer: string[] = []; for (let n = 0; n < sek / INST.steg; n++) v.steg(tryck(n)), typer.push(...v.handelser.splice(0).map((q) => q.typ)); return typer; };
  for (const med of [[0], [1], [0, 1]]) {
    const v = await skapa();
    for (const i of [0, 1] as const) stall(v, i, med.includes(i) ? g.x + (i ? 2.1 : -2.1) : 0, med.includes(i) ? g.z : 6, g.y);
    const typer = kor(v, 12, (n) => [0, 1].map((i) => (med.includes(i) && n % 45 === 0 ? TRYCK : STILLA)) as [Styrning, Styrning]);
    expect({ med, klar: f(v).gubbe.klar > 0, hande: typer.includes('fjall:snogubbe') }).toEqual({ med, klar: med.length === 2, hande: med.length === 2 });
    if (med.length < 2) continue;
    // Den färdiga gubben går inte att springa igenom.
    let narmast = 9;
    for (let n = 0; n < 90; n++) v.steg([{ ...STILLA, x: 1 }, STILLA]), (narmast = Math.min(narmast, Math.hypot(v.hundar[0].x - g.x, v.hundar[0].z - g.z)));
    expect(narmast).toBeGreaterThan(g.r * 0.7);
  }
  // Snögubben tar knappen när man står vid den. Där får inget annat behöva den.
  for (const [x, , z] of [...FJALL.repplatser.map((r) => r.stolpe), FJALL.driva.fot, FJALL.driva.skall, ...ripor.flat(), ...klockor]) expect(Math.hypot(x - g.x, z - g.z)).toBeGreaterThan(g.r + 3);
  const v = await skapa(), liten = v.med('skall'), q = f(v).ripor[0];
  for (let n = 0; n < ripor[0].length - 1; n++) {
    const [x, y, z] = ripor[0][n];
    stall(v, liten, x + (x < 0 ? 2.4 : -2.4), z, y);
    kor(v, 2);
    expect({ n, plats: q.plats, sitter: q.flyger === 1 }).toEqual({ n, plats: n, sitter: true });
    v.steg(liten ? [STILLA, TRYCK] : [TRYCK, STILLA]);
    expect({ n, plats: q.plats, flyger: q.flyger < 1 }).toEqual({ n, plats: n + 1, flyger: true });
  }
  const [x, y, z] = klockor[2], slag: number[] = [];
  stall(v, liten, x, z, y - 1.9);
  for (let n = 0; n < 6; n++) v.steg([STILLA, STILLA]), slag.push(...v.handelser.splice(0).filter((h) => h.typ === 'fjall:klocka').map((h) => h.nr!));
  expect(slag).toEqual([2]);
  stall(v, liten, x, z + 2.5, y - 1.9);
  kor(v, 1);
  v.steg(liten ? [STILLA, TRYCK] : [TRYCK, STILLA]);
  for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]), slag.push(...v.handelser.splice(0).filter((h) => h.typ === 'fjall:klocka').map((h) => h.nr!));
  expect(slag.slice(1)).toEqual(klockor.map((_, n) => n));
});

test('drivan på toppen har en kropp, och står fritt från halsduken och godiset', async () => {
  const D = TOPPDRIVAN, v = await skapa(skal(SKALNR.toppen)), h = v.hundar[1], [hx, , hz] = f(v).halsduk.plats;
  for (let n = 0; n < 8; n++) {
    const a = (n / 8) * 2 * Math.PI, still: Styrning = { ...STILLA }, in_: Styrning = { ...STILLA, x: -Math.sin(a), z: -Math.cos(a) };
    stall(v, 1, D.x + Math.sin(a) * 2.4, D.z + Math.cos(a) * 2.4, D.y);
    let narmast = 9;
    for (let k = 0; k < 90; k++) v.steg([still, in_]), (narmast = Math.min(narmast, Math.hypot(h.x - D.x, h.z - D.z)));
    expect(narmast, `från håll ${n}`).toBeGreaterThan(D.r);
  }
  // Den som drar i halsduken står längst ut åt höger, med svansen bakåt.
  expect(Math.hypot(hx + INST.fjall.halsduk.lang + 0.6 - D.x, hz - D.z)).toBeGreaterThan(D.r + 0.3);
  for (const g of bana.godis) if (g.z < -1106 && g.y < D.y + 2) expect(Math.hypot(g.x - D.x, g.z - D.z)).toBeGreaterThan(D.r + 1);
});
test('i det stora hoppet svänger släden bara ordentligt när båda lutar sig åt samma håll, och den landar alltid mitt på toppen', async () => {
  const hopp = async (a: number, b: number) => {
    const v = await skapa(vidSkal(SKALNR.dalen, ['vallen', 'lavinen', 'liften', 'chokladen'])), q = f(v).slade, k = [new Kompis(true), new Kompis(true)];
    stall(v, 0, -1.4, -826, HOJD.S), stall(v, 1, 1.4, -826, HOJD.S);
    let ut = 0;
    for (let n = 0; n < 60 / INST.steg && q.lage !== 'landar'; n++) {
      const flyger = q.lage === 'hoppar';
      v.steg(flyger ? [{ ...STILLA, x: a }, { ...STILLA, x: b }] : [k[0].las(v, 0), k[1].las(v, 1)]);
      if (flyger) ut = Math.max(ut, Math.abs(q.x));
    }
    return { ut, slut: Math.abs(q.x) };
  };
  const [ihop, ensam, mot] = [await hopp(1, 1), await hopp(1, 0), await hopp(1, -1)];
  expect(ihop.ut).toBeGreaterThan(3);
  expect(ensam.ut).toBeLessThan(1.8);
  expect(mot.ut).toBeLessThan(0.5);
  for (const h of [ihop, ensam, mot]) expect(h.slut).toBeLessThan(0.1);
}, 240000);
