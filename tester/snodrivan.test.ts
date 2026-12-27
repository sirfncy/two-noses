import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { drivhojd } from '../src/regler/snodrivan';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, HOJD, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, D = FJALL.driva, { A } = HOJD;
const HALL: Styrning = { ...STILLA, hallerFormaga: true }, SKALL: Styrning = { ...STILLA, formaga: 1 };
/** Den lilla har svingat över klyftan och den stora står på andra sidan, bredvid grenen. */
async function vidDrivan(losta = ['kulan', 'repet']) {
  const v = await skapa(vidSkal(0, losta));
  stall(v, 0, D.skall[0], D.skall[2], A), stall(v, 1, D.tar[0], D.tar[2], A);
  v.steg([STILLA, STILLA]);
  return v;
}
const typer = (v: Varld) => v.handelser.splice(0).map((h) => h.typ).filter((t) => t.startsWith('fjall:')).map((t) => t.slice(6));

test('två hundar drar undan grenen och skäller ner drivan, och snön blir en bro', async () => {
  const v = await skapa(vidSkal(0, ['kulan'])), k = [new Kompis(true), new Kompis(true)], hande: string[] = [];
  stall(v, 0, -5, -14, A), stall(v, 1, -3, -12.5, A);
  let n = 0;
  for (; n < 25 / INST.steg && !v.hundar.every((h) => h.z < -36); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]), hande.push(...typer(v));
  expect(v.hundar.every((h) => h.z < -36 && h.y > A - 0.1)).toBe(true);
  expect(n * INST.steg).toBeLessThan(18);
  expect(hande.filter((q) => ['grenen', 'knakar', 'rasar', 'snobro', 'fjadrar', 'smasno'].includes(q))).toEqual(['grenen', 'knakar', 'rasar', 'snobro']);
});
test('datorns hund klarar båda rollerna', async () => {
  // Spelaren är den lilla: den stora drar när vännen har kommit fram till drivan, och håller i sig tills det skäller.
  const v = await vidDrivan(), stor = new Kompis();
  let n = 0;
  for (; n < 900 && !f(v).driva.redo(); n++) v.steg([STILLA, stor.las(v, 1)]);
  expect(n * INST.steg).toBeLessThan(6);
  for (let i = 0; i < 180; i++) v.steg([STILLA, stor.las(v, 1)]);
  expect(f(v).driva.redo()).toBe(true);
  v.steg([SKALL, stor.las(v, 1)]);
  expect(f(v).driva.faller).toBe(true);
  // Spelaren är den stora: den lilla skäller när drivan knakar, inte förr.
  const w = await vidDrivan(), liten = new Kompis();
  for (let i = 0; i < 240; i++) w.steg([liten.las(w, 0), STILLA]);
  expect(typer(w)).toEqual([]);
  for (n = 0; n < 600 && !f(w).driva.faller; n++) w.steg([liten.las(w, 0), HALL]);
  expect(n * INST.steg).toBeLessThan(4);
  expect(f(w).driva.missar).toBe(0);
});
test('ramlar den lilla ner igen släpper den stora grenen, så att repet går att använda', async () => {
  const v = await vidDrivan(), stor = new Kompis();
  for (let n = 0; n < 900 && !f(v).driva.redo(); n++) v.steg([STILLA, stor.las(v, 1)]);
  expect(v.hundar[1].fast).toBe('snobron');
  // Hon släpper även om knappen hålls nere.
  stall(v, 0, 0, -29, 0);
  for (let n = 0; n < 60; n++) v.steg([STILLA, HALL]);
  expect(v.hundar[1].fast).not.toBe('snobron');
  // Uppe vid repet igen: datorns hund håller i stolpen, och den lilla svingar över en gång till.
  stall(v, 0, -3.2, -25, A);
  for (let n = 0; n < 600 && f(v).rep.gor !== 'redo'; n++) v.steg([STILLA, stor.las(v, 1)]);
  expect(f(v).rep.gor).toBe('redo');
});
test('har en bubbla burit över den stora går de vidare utan bron', async () => {
  const v = await vidDrivan();
  stall(v, 1, -2.5, -35.7, A);
  v.steg([STILLA, STILLA]);
  expect(v.moment()?.id).toBe('slungan');
  const k = [new Kompis(), new Kompis(true)];
  for (let n = 0; n < 40 / INST.steg && v.moment()?.id === 'slungan'; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(v.moment()?.id).toBe('snobollen');
});
test('en hund ensam får aldrig ner drivan', async () => {
  // Den lilla skäller allt den kan. Lite snö faller, men drivan ligger kvar.
  const v = await vidDrivan(), hande: string[] = [];
  for (let n = 0; n < 900; n++) v.steg([n % 45 ? STILLA : SKALL, STILLA]), hande.push(...typer(v));
  expect(new Set(hande)).toEqual(new Set(['smasno']));
  expect(f(v).driva.f).toBe(0);
  // Den stora drar undan grenen, men drivan sjunker bara lite och ligger kvar.
  for (let n = 0; n < 900; n++) v.steg([STILLA, HALL]);
  expect(f(v).driva.f).toBe(0);
  // Innan den lilla är över går det inte att ta tag i grenen: då är det stolpen med repet som gäller.
  const w = await vidDrivan();
  stall(w, 0, -4, -20, A);
  for (let n = 0; n < 60; n++) w.steg([STILLA, HALL]);
  expect(w.hundar[1].fast).toBe('rep1');
});
test('den som är för tidig får bara lite snö, och för varje försök blir det lättare', async () => {
  const v = await vidDrivan(), d = f(v).driva;
  // Skallet kommer precis när grenen har lossnat. Drivan har inte hunnit sjunka än.
  for (let n = 0; n < 300 && d.sjunk < 0.1; n++) v.steg([STILLA, HALL]);
  v.steg([SKALL, HALL]);
  expect({ faller: d.faller, missar: d.missar, hande: typer(v).includes('smasno') }).toEqual({ faller: false, missar: 1, hande: true });
  // Släpper den stora för tidigt fjädrar grenen tillbaka och drivan reser sig.
  for (let n = 0; n < 60; n++) v.steg([STILLA, HALL]);
  const sjunk = d.sjunk;
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect({ drag: d.drag, mindre: d.sjunk < sjunk, missar: d.missar, hande: typer(v).includes('fjadrar') }).toEqual({ drag: 0, mindre: true, missar: 2, hande: true });
  // Nu räcker det att den har börjat sjunka.
  const nu = INST.fjall.driva.redo - 2 * INST.fjall.driva.lattare;
  for (let n = 0; n < 300 && d.sjunk < nu + 0.02; n++) v.steg([STILLA, HALL]);
  expect(d.sjunk).toBeLessThan(INST.fjall.driva.redo);
  v.steg([SKALL, HALL]);
  expect(d.faller).toBe(true);
});
test('alla som står i vägen när drivan rasar kommer ut ovanpå den', async () => {
  // På krönet, ute på läppen, nere i klyftan under den och bredvid grenen.
  for (const [x, y, z] of [[-7, A + 3.6, -34.2], [-6.6, A + 3.4, -31.8], [-6.4, 0, -31], [-5.4, 0, -28.6], [-6.6, A, -26.9]]) {
    const v = await vidDrivan(), d = f(v).driva;
    for (let n = 0; n < 300 && !d.redo(); n++) v.steg([STILLA, HALL]);
    v.steg([SKALL, HALL]);
    expect(d.faller).toBe(true);
    stall(v, 0, x, z, y);
    for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
    const h = v.hundar[0];
    expect({ x, z, uppe: h.y > A - 0.15, still: Math.abs(h.vy) < 0.5 }).toEqual({ x, z, uppe: true, still: true });
    // Och därifrån går det att gå vidare.
    for (let n = 0; n < 200 && h.z > -38; n++) v.steg([mot(v, 0, -6.4, -39, true), STILLA]);
    expect({ x, z, vidare: h.z < -37.5 }).toEqual({ x, z, vidare: true });
  }
});
test('drivan och grenen är i vägen på riktigt, och ingen fastnar runt dem', async () => {
  const v = await vidDrivan(), h = v.hundar[0];
  // Rakt mot drivans sida från höger, där den är lite högre än ett steg.
  expect(drivhojd(D, -6)).toBeGreaterThan(1.2);
  stall(v, 0, -3, -34, A);
  for (let n = 0; n < 60; n++) v.steg([{ ...STILLA, x: -1 }, STILLA]);
  expect(h.x).toBeGreaterThan(-6.2);
  // Baksidan är en backe, och uppifrån går det att hoppa ner igen.
  stall(v, 0, -7.4, -39.6, A);
  for (let n = 0; n < 150; n++) v.steg([{ ...STILLA, z: 1 }, STILLA]);
  expect(h.z).toBeGreaterThan(-36);
  // Grenen står stadigt i snön, och ingen går igenom den.
  stall(v, 1, -3, -20, A), stall(v, 0, D.fot[0] + 1.6, D.fot[2] - 0.5, A);
  for (let n = 0; n < 40; n++) v.steg([{ ...STILLA, x: -1 }, STILLA]);
  expect(h.x).toBeGreaterThan(D.fot[0] + 0.3);
});
test('en gammal sparning där bron redan är klar har den på plats', async () => {
  const v = await skapa(vidSkal(0, ['kulan', 'snobron'])), { bro } = D;
  expect(f(v).driva.f).toBe(1);
  stall(v, 1, bro.x, bro.z, A);
  for (let n = 0; n < 60; n++) v.steg([STILLA, STILLA]);
  expect(v.hundar[1].y).toBeCloseTo(A, 1);
  // Bara att gå över är kvar.
  const hundar = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * 12 && v.moment()!.id === 'snobron'; n++) v.steg([hundar[0].las(v, 0), hundar[1].las(v, 1)]);
  expect(v.moment()!.id).not.toBe('snobron');
});
