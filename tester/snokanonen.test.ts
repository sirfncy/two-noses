import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), kanon = (v: Varld) => (v.egna as Fjallet).kanon, d = FJALL.kanon, L = 0, S = 1, Z0 = d.kant[0];
type Spel = (v: Varld, i: 0 | 1) => Styrning;
async function borja() {
  const v = await skapa(vidSkal(SKALNR.blasten, [...lostaFore(bana, SKALNR.blasten), 'blasten']));
  stall(v, L, -2, Z0 + 7, d.y);
  stall(v, S, 2, Z0 + 7, d.y);
  return { v, q: kanon(v) };
}
const dator = (): Spel => { const k = new Kompis(true); return (v, i) => k.las(v, i); };
/** En som kan vägen, men som är sen med att börja gå, trycka och hålla. Med `slarv` svänger den alltid för långt med kanonen. */
const sen = (sekunder: number, slarv = false): Spel => {
  const k = new Kompis(true), ko: Styrning[] = [], w = Math.round(sekunder / INST.steg);
  let gatt = w;
  return (v, i) => {
    const vill = k.las(v, i), gar = Math.hypot(vill.x, vill.z) > 0.1, da = ko.push(vill) > w ? ko.shift()! : STILLA;
    gatt = gar ? gatt + 1 : 0;
    return slarv && v.hundar[i].ombord ? da : { ...da, x: gatt > w ? vill.x : 0, z: gatt > w ? vill.z : 0 };
  };
};
async function over(spel: [Spel, Spel], sekunder = 150, start?: Awaited<ReturnType<typeof borja>>) {
  const { v, q } = start ?? (await borja()), hande: [string, number | undefined][] = [];
  let n = 0, ryck = 0, forr = v.hundar.map((h) => [h.x, h.y, h.z]);
  for (; n < sekunder / INST.steg && !q.klar; n++) {
    v.steg([spel[0](v, 0), spel[1](v, 1)]);
    const nu = v.hundar.map((h) => [h.x, h.y, h.z]);
    if (n) nu.forEach((p, i) => (ryck = Math.max(ryck, Math.hypot(...p.map((k, j) => k - forr[i][j])))));
    forr = nu;
    for (const e of v.handelser.splice(0)) hande.push([e.typ.replace('fjall:', ''), e.hund]);
  }
  return { v, q, tid: n * INST.steg, hande, ryck, klar: q.klar };
}

test('två som kan bygger trappan två gånger och är över på en halv minut', async () => {
  const r = await over([dator(), dator()]), antal = (typ: string, hund?: number) => r.hande.filter((h) => h[0] === typ && (hund === undefined || h[1] === hund)).length;
  expect({ klar: r.klar, missar: r.q.missar }).toEqual({ klar: true, missar: 0 });
  expect(r.tid).toBeGreaterThan(18);
  expect(r.tid).toBeLessThan(32);
  // Tre hyllor åt den lilla och tre åt den stora, och båda har både siktat och pumpat.
  expect(antal('hyllan')).toBe(6);
  for (const i of [L, S]) expect([antal('kanontag', i) > 0, antal('pumpar', i) > 2]).toEqual([true, true]);
  expect(r.ryck).toBeLessThan(0.36);
  // Trappan står kvar sedan.
  for (let n = 0; n < 60 * 40; n++) r.v.steg([STILLA, STILLA]);
  expect(r.q.hyllor.every((y) => y.bar && y.hard)).toBe(true);
});
test.each([L, S] as const)('en långsam spelare kommer över med datorn som hund %i', async (dat) => {
  for (const s of [0.2, 0.35, 0.5]) {
    const r = await over(dat === L ? [dator(), sen(s)] : [sen(s), dator()]);
    expect({ s, klar: r.klar, lang: r.tid > 75 }).toEqual({ s, klar: true, lang: false });
  }
});
test('två långsamma kommer också över, även om de alltid svänger för långt med kanonen', async () => {
  const r = await over([sen(0.4), sen(0.4)]), slarv = await over([sen(0.35, true), sen(0.35, true)], 200);
  expect({ klar: r.klar, lang: r.tid > 90, slarv: slarv.klar }).toEqual({ klar: true, lang: false, slarv: true });
});
test('den som trycker på allt, eller inte gör något alls, kan ändå ta sig över sedan', async () => {
  for (const fro of [1, 2, 3, 4]) {
    const start = await borja(), { v } = start;
    const vild = (k: number) => { let n = 0; return (): Styrning => { n++; return { x: Math.sin(n * 0.031 * k + fro), z: -Math.cos(n * 0.017 * k), hopp: Math.floor(n / 29), formaga: Math.floor(n / 41), hallerFormaga: n % 90 < 45 }; }; };
    const spel = [vild(1), fro === 4 ? () => STILLA : vild(1.7)];
    for (let n = 0; n < 60 * 45; n++) v.steg([spel[0](), spel[1]()]);
    const r = await over([dator(), dator()], 120, start);
    expect({ fro, klar: r.klar }).toEqual({ fro, klar: true });
  }
});
test('den lösa snön bär den lilla men inte den stora', async () => {
  const { v, q } = await borja(), [x, z] = d.hyllor[0], fram: Styrning = { ...STILLA, z: -1 };
  const fyll = (hard: boolean) => { Object.assign(q.hyllor[0], { f: 1, pack: hard ? 1 : 0, bar: true, hard, kvar: 20 }); (q as unknown as { kroppar: { form: { setEnabled(p: boolean): void } }[] }).kroppar[0].form.setEnabled(true); };
  fyll(false);
  stall(v, L, x, z, d.y);
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[L].y).toBeCloseTo(d.y, 0);
  stall(v, L, 6, Z0 + 6, d.y);
  stall(v, S, x, z, d.y);
  let lagst = 99;
  for (let n = 0; n < 60 * 4; n++) { v.steg([STILLA, n < 5 ? fram : STILLA]); lagst = Math.min(lagst, v.hundar[S].y); }
  // Källan kastar upp den stora på den sida den kom ifrån.
  expect(q.hyllor[0].bar).toBe(false);
  expect(lagst).toBeLessThan(d.vatten + 1.5);
  expect(v.hundar[S].y).toBeCloseTo(d.y, 1);
  expect(v.hundar[S].z).toBeGreaterThan(Z0);
  expect(q.missar).toBe(1);
  fyll(true);
  stall(v, S, x, z, d.y);
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[S].y).toBeCloseTo(d.y, 0);
});
test('den som ramlar i när trappan är klar kastas också upp', async () => {
  const start = await borja(), { v, q } = start;
  await over([dator(), dator()], 60, start);
  expect(q.klar).toBe(true);
  for (const [i, z, sida] of [[L, Z0 - 2, 1], [S, Z0 - 11.5, -1]] as const) {
    stall(v, i, 7, z, d.y);
    for (let n = 0; n < 60 * 3; n++) v.steg([STILLA, STILLA]);
    expect({ i, y: Math.round(v.hundar[i].y * 10) / 10, sida: Math.sign(v.hundar[i].z - (d.kant[0] + d.kant[1]) / 2) }).toEqual({ i, y: d.y, sida });
  }
});
test('snön smälter, och för varje miss står den sig längre och strålen träffar lättare', async () => {
  const star = async (missar: number) => {
    const start = await borja(), { v, q } = start, spel = [dator(), dator()];
    q.missar = missar;
    let n = 0;
    for (; n < 60 * 40 && !q.hyllor[0].bar; n++) v.steg([spel[0](v, 0), spel[1](v, 1)]);
    stall(v, L, 6, Z0 + 8, d.y);
    stall(v, S, 8, Z0 + 8, d.y);
    const fran = n;
    for (; n < 60 * 120 && q.hyllor.some((y) => y.bar); n++) v.steg([STILLA, STILLA]);
    return (n - fran) * INST.steg;
  };
  const [ny, van] = [await star(0), await star(6)];
  expect(ny).toBeGreaterThan(12);
  expect(ny).toBeLessThan(24);
  expect(van).toBeGreaterThan(ny * 1.6);
});
test('går den lilla tillbaka igen fungerar den första kanonen som förut', async () => {
  const start = await borja(), { v, q } = start, spel = [dator(), dator()];
  for (let n = 0; n < 60 * 60 && !q.over(v.hundar[L]); n++) v.steg([spel[0](v, 0), spel[1](v, 1)]);
  expect(q.over(v.hundar[L])).toBe(true);
  stall(v, L, 3, Z0 + 5, d.y);
  const r = await over([dator(), dator()], 90, start);
  expect(r.klar).toBe(true);
});
test('den som har stannat längst ut på kanten går tillbaka till sin plats', async () => {
  for (const i of [L, S] as const) for (const x of [-3.25, 0.5, 3]) {
    const start = await borja();
    stall(start.v, i, x, Z0 - 0.09, d.y);
    for (let n = 0; n < 5; n++) start.v.steg([STILLA, STILLA]);
    const r = await over([dator(), dator()], 60, start);
    expect({ i, x, klar: r.klar }).toEqual({ i, x, klar: true });
  }
}, 240000);
