import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, d = FJALL.unge, L = 0, S = 1;
const tryck: Styrning = { ...STILLA, formaga: 1 };
/** Björnen har stannat vid sjön, och hundarna står på stranden. */
async function borja() {
  const v = await skapa(vidSkal(SKALNR.blasten, [...lostaFore(bana, SKALNR.blasten), 'snokanonen', ...FJALL.bagar.map((q) => q.id), 'bjornen']));
  stall(v, L, 4.5, d.strand[0] + 1.4, d.y);
  stall(v, S, -4.2, d.strand[0] + 1.4, d.y);
  for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]);
  return v;
}
type Spel = (v: Varld, i: 0 | 1) => Styrning;
const dator = (ledare = true) => (): Spel => { const k = new Kompis(ledare); return (v, i) => k.las(v, i); };
/** En spelare som kan vägen men är sen: den kommer iväg för sent, och trycker och hoppar för sent. */
const sen = (sekunder: number) => (): Spel => {
  const k = new Kompis(true), ko: Styrning[] = [], w = Math.round(sekunder / INST.steg);
  let vaken = w;
  return (v, i) => {
    const vill = k.las(v, i), gar = Math.hypot(vill.x, vill.z) > 0.1;
    vaken = gar ? vaken + 1 : 0;
    ko.push(vill);
    const da = ko.length > w ? ko.shift()! : STILLA;
    return { ...vill, x: vaken > w ? vill.x : 0, z: vaken > w ? vill.z : 0, hopp: da.hopp, formaga: da.formaga, hallerFormaga: da.hallerFormaga };
  };
};
async function hem(gor: (n: number) => Spel, sekunder = 200, v?: Varld, till: (v: Varld) => boolean = (w) => f(w).ungen.klar) {
  v ??= await borja();
  const spel = [gor(0), gor(1)], vem: Record<string, (number | undefined)[]> = {};
  let n = 0;
  for (; n < sekunder / INST.steg && !till(v); n++) {
    v.steg([spel[0](v, 0), spel[1](v, 1)]);
    for (const h of v.handelser.splice(0)) (vem[h.typ] ??= []).push(h.hund);
  }
  return { v, q: f(v).ungen, tid: n * INST.steg, vem };
}

test('två hundar för ungen hem till mamman, och hon slår sönder muren', async () => {
  const r = await hem(dator());
  expect(r.q.klar).toBe(true);
  expect(r.tid).toBeGreaterThan(18);
  expect(r.tid).toBeLessThan(45);
  expect(r.q.missar).toBeLessThan(2);
  // Den lilla knuffar, biter loss stocken och skäller. Den stora stampar och bär.
  expect(new Set([...r.vem['fjall:stockloss'], ...r.vem['fjall:skrattar'], ...r.vem['fjall:snolass']])).toEqual(new Set([L]));
  expect(new Set([...r.vem['fjall:stampar'], ...r.vem['fjall:tarungen'], ...r.vem['fjall:hemkomst']])).toEqual(new Set([S]));
  // Muren är borta, och hon sitter hos sin unge igen.
  const { v } = r;
  for (let n = 0; n < 240; n++) v.steg([STILLA, STILLA]);
  expect(f(v).bjornen.pose).toBe('sitter');
  expect(f(v).losta()).toContain('bjornungen');
});
test.each([L, S] as const)('en långsam spelare klarar ungen med datorn som hund %i', async (dat) => {
  for (const s of [0.25, 0.4, 0.55]) {
    const r = await hem((i) => (i === dat ? dator(false)() : sen(s)()));
    expect({ s, klar: r.q.klar, lang: r.tid > 90 }).toEqual({ s, klar: true, lang: false });
  }
});
test('mamman går hela vägen hem, även när ungen är där först', async () => {
  const v = await borja(), { bjornen: m, ungen: q } = f(v), spel = dator();
  const D = [spel(), spel()];
  let langst = 0, forr: [number, number] | null = null, fore = false;
  for (let n = 0; n < 60 / INST.steg && !q.klar; n++) {
    v.steg([D[0](v, 0), D[1](v, 1)]);
    // Hundarna är snabba: ungen är hemma medan mamman har långt kvar.
    if (!fore && q.unge.lage === 'mun' && m.egen) (q.unge.x = d.hem[0]), (q.unge.z = d.hem[1]), (q as unknown as { kommerHem(): void }).kommerHem(), (fore = true);
    if (forr) langst = Math.max(langst, Math.hypot(m.x - forr[0], m.z - forr[1]));
    forr = m.egen ? [m.x, m.z] : null;
  }
  expect({ fore, klar: q.klar }).toEqual({ fore: true, klar: true });
  expect(langst).toBeLessThan(0.3);
});
test('två långsamma spelare klarar den också', async () => {
  const r = await hem(sen(0.45));
  expect({ klar: r.q.klar, lang: r.tid > 110 }).toEqual({ klar: true, lang: false });
});
test('den tunna isen bär den lilla en stund men aldrig den stora', async () => {
  const x = 3, z = d.strand[0] - 5;
  for (const i of [L, S] as const) {
    const v = await borja(), o = i === L ? S : L;
    stall(v, i, x, z, d.sjo);
    stall(v, o, -6, d.strand[0] + 1.5, d.y);
    let sekunder = 0;
    while (sekunder < 4 && !v.handelser.some((h) => h.typ === 'fjall:iplums')) v.steg([STILLA, STILLA]), (sekunder += INST.steg);
    expect(sekunder)[i === L ? 'toBeGreaterThan' : 'toBeLessThan'](i === L ? 1.2 : 0.4);
    expect(sekunder).toBeLessThan(2.6);
    for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]);
    // Upp igen på något som håller.
    expect(f(v).ungen.tjockt(v.hundar[i].x, v.hundar[i].z)).toBeGreaterThan(-0.05);
  }
});
test('isen brister bakom den som springer, och fryser igen', async () => {
  const v = await borja(), q = f(v).ungen;
  stall(v, L, 3, d.strand[0] - 1.8, d.sjo);
  for (let n = 0; n < 60; n++) v.steg([{ ...STILLA, z: -1 }, STILLA]);
  expect(v.hundar[L].z).toBeLessThan(d.strand[0] - 5);
  expect(q.rutor.some((r) => r.hal >= 0)).toBe(true);
  stall(v, L, 5, d.strand[0] + 2, d.y);
  for (let n = 0; n < (INST.fjall.unge.fryser + 1) / INST.steg; n++) v.steg([STILLA, STILLA]);
  expect(q.rutor.every((r) => r.hal < 0)).toBe(true);
});
test('flaket driver ut igen när ingen knuffar, och den stora når ungen först när det är nära land', async () => {
  const v = await borja(), q = f(v).ungen;
  q.slag.fill(INST.fjall.unge.slag);
  stall(v, S, ...d.lyft, d.y);
  q.flak.u = q.langd - 1.6;
  v.steg([STILLA, STILLA]);
  v.steg([STILLA, tryck]);
  expect(q.unge.lage).toBe('flaket');
  const fore = q.flak.u;
  for (let n = 0; n < 120; n++) v.steg([STILLA, STILLA]);
  expect(q.flak.u).toBeLessThan(fore);
  q.flak.u = q.langd - 0.2;
  v.steg([STILLA, STILLA]);
  v.steg([STILLA, tryck]);
  expect(q.unge.lage).toBe('lyfts');
});
/** Den stora har fått tag i ungen. */
async function bar() {
  const v = await borja(), q = f(v).ungen;
  q.slag.fill(INST.fjall.unge.slag);
  q.flak.u = q.langd;
  stall(v, S, ...d.lyft, d.y);
  stall(v, L, 2, d.lyft[1], d.y);
  v.steg([STILLA, STILLA]);
  v.steg([STILLA, tryck]);
  for (let n = 0; n < 50; n++) v.steg([STILLA, STILLA]);
  expect(q.unge.lage).toBe('mun');
  return { v, q };
}
test('datorns stora hund hittar tillbaka till stockens fot när den har hamnat bredvid med ungen i munnen', async () => {
  for (const [x, z] of [[-0.1, -323.5], [0, -326], [-2, -325], [2.9, -324], [3, -326]] as const) {
    const { v, q } = await hem(dator(false), 90, undefined, (w) => f(w).ungen.stock >= 1 && f(w).ungen.unge.lage === 'mun');
    expect(q.stock).toBe(1);
    stall(v, S, x, z, d.y);
    // Den ledande spelaren gör bara det som målet säger och ber aldrig om en bubbla, annars döljer bubblan ett mål som pekar fel.
    const r = await hem(dator(true), 12, v, (w) => w.hundar[S].z < d.kant.z[0] - 0.5);
    expect({ x, z, uppe: r.v.hundar[S].z < d.kant.z[0] - 0.5, snabbt: r.tid < 6 }).toEqual({ x, z, uppe: true, snabbt: true });
  }
});

test('med ungen i munnen kommer den stora inte upp på kanten förrän stocken ligger där', async () => {
  const { v, q } = await bar();
  const upp = () => { for (let n = 0; n < 200 && v.hundar[S].z > d.kant.z[0] - 0.6; n++) { q.unge.humor = 1; v.steg([STILLA, { ...mot(v, S, d.stock.x, d.kant.z[0] - 2), hopp: n % 20 === 0 ? 1 : 0 }]); } return v.hundar[S].z; };
  expect(upp()).toBeGreaterThan(d.kant.z[0]);
  stall(v, L, d.stock.x + 0.8, d.kant.z[0] - 0.8, d.y + d.kant.h);
  v.steg([STILLA, STILLA]);
  v.steg([tryck, STILLA]);
  for (let n = 0; n < 90; n++) (q.unge.humor = 1), v.steg([STILLA, STILLA]);
  expect(q.stock).toBe(1);
  stall(v, S, d.stock.x, d.kant.z[0] + d.stock.langd + 0.8, d.y);
  expect(upp()).toBeLessThan(d.kant.z[0]);
});
test('ungen vrider sig loss om ingen får den att skratta, och går alltid att ta igen', async () => {
  const { v, q } = await bar();
  for (let n = 0; n < 60 * INST.fjall.unge.glad + 10; n++) v.steg([STILLA, STILLA]);
  expect(['rymmer', 'marken']).toContain(q.unge.lage);
  expect(q.unge.z).toBeLessThan(d.strand[1]);
  const r = await hem(dator(), 60, v);
  expect(r.q.klar).toBe(true);
  const b = await bar();
  for (let n = 0; n < 60 * INST.fjall.unge.glad + 10; n++) b.v.steg([n % 100 === 99 ? tryck : STILLA, STILLA]);
  expect(b.q.unge.lage).toBe('mun');
});
test('snön på valven faller på den som går under, om den lilla inte har skällt ner den', async () => {
  const { v, q } = await bar();
  stall(v, S, 0, d.valv[0] + 2, d.y);
  stall(v, L, 6, d.valv[0] + 6, d.y);
  q.unge.humor = 1;
  for (let n = 0; n < 60; n++) v.steg([STILLA, { ...STILLA, z: -1 }]);
  expect(q.sno[0]).toBe(0);
  expect(q.missar).toBeGreaterThan(0);
  expect(q.unge.humor).toBeLessThan(INST.fjall.unge.ledsen);
});
test('gör den stora allt själv, eller står den lilla still, händer ingenting farligt och de kan alltid fortsätta', async () => {
  // En hund springer hur som helst en stund, sedan spelar båda som vanligt.
  for (const fro of [1, 2, 3, 4, 12, 16]) {
    const v = await borja();
    let a = fro * 1.7, w = 0;
    for (let n = 0; n < 1500; n++) {
      if (n % 70 === 0) (a = (a * 7.13 + fro) % (2 * Math.PI)), (w = (w + fro) % 3);
      const s: Styrning = { x: Math.sin(a), z: Math.cos(a), hopp: n % 50 === 0 ? 1 : 0, formaga: n % 37 === 0 ? 1 : 0, hallerFormaga: w === 0 };
      v.steg([fro % 2 ? s : STILLA, fro % 2 ? { ...s, x: -s.x, z: -Math.abs(s.z) } : s]);
    }
    const r = await hem(dator(), 120, v);
    expect({ fro, klar: r.q.klar }).toEqual({ fro, klar: true });
  }
});
test('har Echo sprungit i förväg förbi valven när datorn tar över kommer den tillbaka genom dem', async () => {
  // Förut sprang den rakt mot flaket och blev stående mot muren bredvid valvet.
  for (const [x, z] of [[5.6, d.valv[0] - 3], [-5, d.valv[0] - 3], [5.6, d.valv[1] - 3]]) {
    const v = await borja();
    stall(v, L, x, z, d.y);
    expect({ x, z, klar: (await hem(dator(), 60, v)).q.klar }).toEqual({ x, z, klar: true });
  }
  // Samma sak när den stora redan bär ungen.
  const { v } = await bar();
  stall(v, L, 5.6, d.valv[1] - 3, d.y);
  expect((await hem(dator(), 60, v)).q.klar).toBe(true);
});
/** Den stora står vid den första vallen och flaket ligger så här långt ut. */
async function vidVallen(u: number) {
  const v = await borja(), q = f(v).ungen;
  q.flak.u = u;
  stall(v, S, d.vallar[0].star[0], d.vallar[0].star[1], d.y);
  v.steg([STILLA, STILLA]);
  const stampa = () => { v.steg([STILLA, tryck]); for (let n = 0; n < 50; n++) v.steg([STILLA, STILLA]); };
  return { v, q, stampa };
}
test('en krossad vall fryser ihop igen, men inte när flaket har kommit fram till den', async () => {
  const a = await vidVallen(0);
  a.stampa();
  expect(a.q.slag[0]).toBe(1);
  a.stampa();
  expect(a.q.slag[0]).toBe(INST.fjall.unge.slag);
  a.v.handelser.length = 0;
  for (let n = 0; n < 60 * (INST.fjall.unge.vallen + 0.5); n++) a.v.steg([STILLA, STILLA]);
  expect(a.q.slag[0]).toBe(0);
  expect(a.v.handelser.filter((h) => h.typ === 'fjall:vallfryser').length).toBe(1);
  expect(a.q.missar).toBe(1);
  // Är flaket framme håller den sig öppen, och när det har åkt igenom är den borta för gott.
  const b = await vidVallen(0);
  b.q.flak.u = b.q.stopp;
  b.stampa(), b.stampa();
  for (let n = 0; n < 60 * (INST.fjall.unge.vallen + 1); n++) (b.q.flak.u = d.vallar[0].vid * b.q.langd - INST.fjall.unge.flak), b.v.steg([STILLA, STILLA]);
  expect(b.q.slag[0]).toBe(INST.fjall.unge.slag);
  b.q.flak.u = d.vallar[0].vid * b.q.langd + 0.5;
  for (let n = 0; n < 60 * (INST.fjall.unge.vallen + 1); n++) b.v.steg([STILLA, STILLA]);
  expect(b.q.slag[0]).toBe(INST.fjall.unge.slag);
});
test('en vall fryser aldrig ihop runt en hund', async () => {
  const { v, q, stampa } = await vidVallen(0), [x, , z] = q.punkt(d.vallar[0].vid * q.langd);
  stampa(), stampa();
  for (let n = 0; n < 60 * (INST.fjall.unge.vallen + 1); n++) stall(v, L, x, z, d.sjo), v.steg([STILLA, STILLA]);
  expect(q.slag[0]).toBe(INST.fjall.unge.slag);
});
test('smällen skrämmer ungen så att flaket går trögt, tills någon skäller eller den lugnar sig', async () => {
  const { v, q, stampa } = await vidVallen(3);
  stampa(), stampa();
  expect(q.unge.radd).toBeGreaterThan(0);
  // Den lilla knuffar: med en rädd unge går det långsamt.
  const knuffa = (n: number) => { const fore = q.flak.u; for (let k = 0; k < n; k++) { const [tx, tz] = q.riktning(q.flak.u); stall(v, L, q.flak.x - tx * 1.4, q.flak.z - tz * 1.4, d.sjo); v.steg([{ ...STILLA, x: tx, z: tz }, STILLA]); } return q.flak.u - fore; };
  const trogt = knuffa(40);
  v.handelser.length = 0;
  v.steg([tryck, STILLA]), v.steg([STILLA, STILLA]);
  expect(q.unge.radd).toBe(0);
  expect(v.handelser.some((h) => h.typ === 'fjall:skrattar')).toBe(true);
  expect(trogt).toBeLessThan(knuffa(40) * 0.6);
  // Kommer inget skall lugnar den sig själv, och fortare för varje miss.
  const tid = async (missar: number) => { const r = await vidVallen(3); r.q.missar = missar; r.stampa(), r.stampa(); let n = 0; while (r.q.unge.radd && n < 900) r.v.steg([STILLA, STILLA]), n++; return n; };
  const forst = await tid(0);
  expect(forst).toBeLessThan(60 * INST.fjall.unge.lugnar + 5);
  expect(await tid(5)).toBeLessThan(forst);
});

test('smiter ungen när den stora är uppe på kanten hamnar den aldrig nedanför, och datorn får med sig den igen', async () => {
  for (const z of [-327, -328, -329.3, -331]) {
    const v = await borja(), q = f(v).ungen, k = new Kompis(true);
    for (let n = 0; n < 120 / INST.steg && q.unge.lage !== 'mun'; n++) v.steg([new Kompis(true).las(v, 0), k.las(v, 1)]);
    stall(v, S, 0, z, d.y + d.kant.h * Math.min(1, (z - d.kant.z[2]) / (d.kant.z[1] - d.kant.z[2])) + 0.1);
    v.steg([STILLA, STILLA]);
    q.unge.humor = 0.0001;
    for (let n = 0; n < 60 && q.unge.lage !== 'marken'; n++) v.steg([STILLA, STILLA]);
    expect(q.unge.z, `från ${z}`).toBeLessThan(d.kant.z[0]);
    for (let n = 0; n < 8 / INST.steg && q.unge.lage !== 'mun'; n++) v.steg([STILLA, k.las(v, 1)]);
    expect(q.unge.lage, `från ${z}`).toBe('mun');
  }
});
test('datorns Echo som håller flaket mot en vall ber inte om en bubbla när Kåda dröjer', async () => {
  const v = await borja(), ai = new Kompis(), ledare = new Kompis(true), u = f(v).ungen;
  v.ensam = S;
  // Kåda spräcker den första vallen så att den bara har ett slag kvar, och går sedan och tittar på något annat.
  let bad = 0, vid = 0;
  for (let n = 0; n < 60 * 60; n++) {
    const s = ai.las(v, L), langt = n > 60 * 6;
    v.steg([s, langt ? mot(v, S, -9.4, d.strand[0] + 1.4) : ledare.las(v, S)]);
    if (s.hamtas) bad++;
    if (Math.abs(u.flak.u - u.stopp) < 0.1) vid++;
  }
  expect({ bad, vid: vid > 60 }).toEqual({ bad: 0, vid: true });
});
