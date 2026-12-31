import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { iOknen } from '../src/regler/oknen';
import { Ihop, Lugnet } from '../src/regler/samspel';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { DAMM, OKEN, oken, RAMUR } from '../src/varldar/oknen';
import { spelare, stall } from './spela';

/** Det som bara händer när människor spelar i Öknen: sena tryck, och en som missar gång på gång. */
const { skapa, vidSkal } = spelare(oken);
const steg = (sekunder: number) => Math.round(sekunder / INST.steg);

test('den som missar varannan gång får också hjälp till slut', () => {
  const l = new Lugnet();
  for (let n = 0; n < 5; n++) l.miss(), l.traff();
  expect(l.hjalper).toBe(true);
  // Men den som träffar några gånger i rad klarar sig själv igen.
  for (let n = 0; n < 8; n++) l.traff();
  expect(l.hjalper).toBe(false);
});

test('visan: efter några missar börjar versen om vid tonen som missades', async () => {
  const v = await skapa(vidSkal(3, ['visaren', 'timmarna', 'dynen', 'solporten', 'saften', 'facklan', 'hogen', 'gallret', 'fladdermossen', 'dagsljuset', 'kamelryggar', 'skaraben', 'lossanden'])), O = iOknen(v).orm, ai = new Kompis(true), missat: number[] = [];
  stall(v, 0, ...(O.d.liten as [number, number]));
  stall(v, 1, ...(O.d.stor as [number, number]));
  let fran = -1;
  // Kåda spelar rätt hela tiden, men Echo missar sin andra ton varje gång.
  for (let n = 0; n < steg(60) && fran < 0; n++) {
    const fore = O.lage, e = ai.las(v, 0), k = ai.las(v, 1);
    v.steg([O.vers || O.ton < 1 ? e : { ...e, formaga: 0 }, k]);
    if (O.lage === 'gaspar' && fore !== 'gaspar') missat.push(O.ton);
    if (O.lage === 'spelar' && fore === 'gaspar' && missat.length === 3) fran = O.ton;
  }
  expect(missat.length).toBe(3);
  expect(fran).toBe(2);
});

test('visan: datorns Kåda går fram till strängen igen om han har hamnat en bit ifrån den', async () => {
  for (const [dx, dz] of [[1.4, 0], [-1.4, 0], [0, 1.4], [1, 1]]) {
    const v = await skapa(vidSkal(3, ['visaren', 'timmarna', 'dynen', 'solporten', 'saften', 'facklan', 'hogen', 'gallret', 'fladdermossen', 'dagsljuset', 'kamelryggar', 'skaraben', 'lossanden'])), O = iOknen(v).orm, k = [new Kompis(true), new Kompis()], las = () => [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
    stall(v, 0, ...(O.d.liten as [number, number]));
    stall(v, 1, ...(O.d.stor as [number, number]));
    for (let n = 0; n < steg(20) && O.lage !== 'spelar'; n++) v.steg(las());
    expect(O.lage).toBe('spelar');
    // Tre missar gör att visan stannar på tonen och väntar. Då får den som väntas in inte stå för långt bort för att nå.
    for (let n = 0; n < 6; n++) O.lugnet.miss();
    stall(v, 1, O.d.stor[0] + dx, O.d.stor[1] + dz);
    let n = 0;
    for (; n < steg(70) && !O.uppe; n++) v.steg(las());
    expect({ dx, dz, uppe: O.uppe }).toEqual({ dx, dz, uppe: true });
  }
});

test('timglaset: datorns Kåda håller i snöret var hon än står under det', async () => {
  const v = await skapa(vidSkal(4, [])), G = iOknen(v).glas;
  for (const x of [0.9, 1.5, 2.1]) {
    G.lage = 'klattrar';
    G.inne[0] = { x: -3, y: G.d.start, vx: 0, vy: 0, mark: true, sand: 0, plopp: 0, a: 0, fran: [-3, G.d.start] };
    G.inne[1] = { ...G.inne[0], x };
    expect([x, G.kompis(1, STILLA, false)?.hallerFormaga]).toEqual([x, true]);
  }
});

test('solporten: mörkret tar slut av sig självt, och går att göra om', async () => {
  const v = await skapa(vidSkal(0, ['visaren', 'timmarna', 'dynen'])), P = iOknen(v).port, k = [new Kompis(true), new Kompis(true)];
  stall(v, 0, -5.6, -44.9);
  stall(v, 1, 5.6, -44.9);
  const morkt = (s: number, tills: () => boolean, styr = () => [k[0].las(v, 0), k[1].las(v, 1)] as [typeof STILLA, typeof STILLA]) => { for (let n = 0; n < steg(s) && !tills(); n++) v.steg(styr()); };
  morkt(40, () => P.kvar > 0);
  expect(P.kvar).toBeGreaterThan(0);
  // Ingen gör något mer. Då blir det ljust igen och förblir det.
  morkt(10, () => false, () => [STILLA, STILLA]);
  expect([P.kvar, iOknen(v).sol.mork]).toEqual([0, 0]);
  // Och tillsammans kan de göra det mörkt en gång till.
  let n = 0;
  morkt(12, () => P.kvar > 0, () => [{ ...STILLA, formaga: +(n++ % 24 === 0) }, { ...STILLA, x: v.hundar[1].fast ? 1 : 0, hallerFormaga: true }]);
  expect(P.kvar).toBeGreaterThan(0);
});

test('lössanden: datorns Echo går längs kanten till pelaren, var den än kommer ifrån', async () => {
  for (const x of [8, 0, -10]) {
    const v = await skapa(vidSkal(3, lostaFore(oken, 3).concat('skaraben'))), L = iOknen(v).los, k = [new Kompis(true), new Kompis(true)];
    stall(v, 0, x, L.d.z0 + 2);
    stall(v, 1, -3, L.d.z0 + 1);
    let n = 0;
    for (; n < steg(15) && L.stalle(v.hundar[0]) < 1; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect([x, n < steg(7)]).toEqual([x, true]);
  }
});

test('båda på en gång: den som är sen får längre tid på sig för varje miss', () => {
  // Echo trycker var tredje sekund och Kåda alltid för sent efter.
  const forsok = (sen: number) => {
    const q = new Ihop(0.35);
    for (let n = 1; n < 12; n++) for (let k = 0; k < steg(3); k++) {
      if (k === 0) q.tryck(0);
      if (k === steg(sen)) q.tryck(1);
      if (q.bada) return n;
      q.steg();
    }
    return 99;
  };
  expect(forsok(0.3)).toBe(1);
  expect(forsok(0.45)).toBeLessThan(4);
  expect(forsok(0.8)).toBeLessThan(7);
  // Ett ensamt tryck räknas en gång, och trycket som gick ut räknas aldrig ihop med nästa.
  const q = new Ihop(0.35);
  for (let n = 0; n < 4; n++) { q.tryck(0); for (let k = 0; k < steg(2); k++) { q.steg(); expect(q.bada).toBe(false); } }
  expect(q.missar).toBe(4);
});

test('dammen: den som ramlar i hämtas av en bubbla, var i vattnet det än är', async () => {
  const v = await skapa(vidSkal(0, []));
  stall(v, 1, -8, -28);
  // Tätast mellan ön och det lilla soluret, och glesare i resten av dammen.
  const [ox, oz] = OKEN.solur.o, rutor: [number, number][] = [];
  for (let x = ox + 1.8; x < ox + 5; x += 0.12) for (let z = oz - 1.8; z < oz + 0.8; z += 0.12) rutor.push([x, z]);
  for (let x = DAMM.x0 + 0.6; x < DAMM.x1; x += 0.5) for (let z = DAMM.z0 - 0.6; z > DAMM.z1; z -= 0.7) rutor.push([x, z]);
  for (const [x, z] of rutor) {
    stall(v, 0, x, z);
    for (let n = 0; n < steg(0.8) && !v.hundar[0].bubbla; n++) v.steg([STILLA, STILLA]);
    // Står den på något är det bra. Annars ska den redan vara på väg upp.
    expect(v.hundar[0].bubbla || v.hundar[0].y > -0.2, `${x.toFixed(2)} ${z.toFixed(1)}: ${v.hundar[0].y.toFixed(2)}`).toBeTruthy();
    v.hundar[0].bubbla = 0;
  }
});

test.each([['vid svansen', -3.1, -363.6], ['under hyllan', 0.9, -383.4]])('trappan: Echo är %s när spelaren står på hyllan, och kommer mjukt uppför ormen', async (_, ex, ez) => {
  const v = await skapa(vidSkal(3, lostaFore(oken, 3).concat('skaraben', 'lossanden'))), O = iOknen(v).orm, [e, k] = [new Kompis(), new Kompis(true)];
  Object.assign(O, { lage: 'uppe', vers: O.d.verser.length, rest: 1, tid: 9 });
  const [x, , z] = O.d.vag[0];
  stall(v, 0, ex, ez);
  stall(v, 1, x + 0.2, z + 0.9);
  let ryck = 0, uppe = 0;
  for (let n = 0; n < steg(60) && !uppe; n++) {
    const fore = v.hundar.map((h) => ({ ...h }));
    // Kåda är spelaren. Hon springer upp först och ställer sig på hyllan.
    v.steg([n < steg(8) ? STILLA : e.las(v, 0), v.moment()?.id === 'trappan' && v.hundar[1].y > 8.5 && !v.hundar[1].ombord ? STILLA : k.las(v, 1)]);
    v.hundar.forEach((h, i) => { if (h.ombord === 'orm' || fore[i].ombord === 'orm') ryck = Math.max(ryck, Math.hypot(h.x - fore[i].x, h.y - fore[i].y, h.z - fore[i].z)); });
    if (v.hundar[0].y > 8.5 && !v.hundar[0].ombord) uppe = n;
  }
  expect(uppe).toBeGreaterThan(0);
  expect(ryck).toBeLessThan(0.3);
});

test.each([['på vännens sida av dammen', 5, -17.3, []], ['bakom dammen', 3.9, -37.4, []], ['redan bortom porten', -4.1, -55.1, ['visaren', 'timmarna', 'dynen', 'solporten']]])('timmarna: Echo är %s medan Kåda väntar, och kommer tillbaka och hjälper till', async (_, x, z, lost) => {
  for (const ledare of [0, 1]) {
    const v = await skapa(vidSkal(0, lost as string[])), O = iOknen(v).solur, ai = [new Kompis(ledare === 0), new Kompis(ledare === 1)];
    v.ensam = ledare as 0 | 1;
    if (ledare === 0 && z < -50) continue; // En spelare som är så långt före får själv gå tillbaka.
    // Echo har varit på ön.
    stall(v, 0, OKEN.solur.o[0], OKEN.solur.o[1]);
    for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
    expect(O.framme).toBe(true);
    stall(v, 0, x, z);
    stall(v, 1, OKEN.solur.vag.x, -12.4);
    let n = 0;
    for (; n < steg(60) && !(O.forbi && v.hundar[1].z < -38); n++) v.steg([ai[0].las(v, 0), ai[1].las(v, 1)]);
    expect(n, `ledare ${ledare}`).toBeLessThan(steg(60));
  }
});

test('timmarna: den som har ramlat i dammen och sedan bränner sig kommer till sin senaste skugga, inte hem till skålen', async () => {
  const v = await skapa(vidSkal(0, ['visaren'])), O = iOknen(v), k = v.hundar[1];
  stall(v, 0, OKEN.solur.o[0], OKEN.solur.o[1]);
  stall(v, 1, OKEN.solur.vag.x, -12.4);
  // De spelar tills Kåda står svalt i den tredje skuggan. Sedan går hon ut åt sidan, över kanten.
  const ai = [new Kompis(true), new Kompis(true)], sval = () => k.paMarken && k.z < OKEN.solur.rad[2].z + 0.6 && !!O.sol.svalt(k.x, k.z);
  for (let n = 0; n < steg(40) && !sval(); n++) v.steg([ai[0].las(v, 0), ai[1].las(v, 1)]);
  for (let n = 0; n < 12; n++) v.steg([STILLA, STILLA]);
  const { z } = k;
  expect(sval()).toBe(true);
  let badat = false;
  for (let n = 0; n < steg(4) && !badat; n++) (v.steg([STILLA, { ...STILLA, x: -1 }]), (badat = !!k.bubbla));
  expect(badat).toBe(true);
  // Bubblan släpper henne vid kanten, i solen. Hon står kvar tills det bränner.
  let langst = -99;
  for (let n = 0; n < steg(9); n++) (v.steg([STILLA, STILLA]), (langst = Math.max(langst, k.z)));
  expect(langst).toBeLessThan(z + 6);
});

/** Hur långt den av hundarna som flyttade sig mest kom på en enda bildruta, medan `spela` styr dem. */
async function ryck(skal: number, moment: string, sekunder: number, spela: (v: Varld, i: 0 | 1, s: Styrning) => Styrning = (_v, _i, s) => s) {
  const nr = oken.moment.findIndex((m) => m.id === moment), v = await skapa(vidSkal(skal, oken.moment.slice(0, nr).map((m) => m.id))), ai = [new Kompis(true), new Kompis(true)];
  let mest = 0, borjat = false;
  v.steg([STILLA, STILLA]);
  for (let n = 0; n < steg(sekunder) && !(borjat && v.moment()?.id !== moment); n++) {
    borjat ||= v.moment()?.id === moment;
    const fore = v.hundar.map(({ x, y, z, ombord }) => ({ x, y, z, ombord }));
    v.steg([spela(v, 0, ai[0].las(v, 0)), spela(v, 1, ai[1].las(v, 1))]);
    v.hundar.forEach((h, i) => { if (h.ombord && fore[i].ombord === h.ombord) mest = Math.max(mest, Math.hypot(h.x - fore[i].x, h.y - fore[i].y, h.z - fore[i].z)); });
  }
  return { mest, v };
}

test('mattan: hundarna byter aldrig plats med varandra uppe i schaktet', async () => {
  const { mest, v } = await ryck(5, 'mattan', 90);
  expect(iOknen(v).matta.framme).toBe(true);
  expect(mest).toBeLessThan(0.6);
});

test('timglaset: den som har begravts far mjukt upp ur sanden', async () => {
  // Echo ställer sig still så fort sanden rinner.
  let begravd = 0;
  const { mest } = await ryck(4, 'timglaset', 90, (v, i, s) => {
    const g = iOknen(v).glas, q = g.inne[0];
    if (q && q.plopp > 0) begravd++;
    return i === 0 && begravd < 90 && g.lage === 'klattrar' ? STILLA : s;
  });
  expect(begravd).toBeGreaterThan(0);
  expect(mest).toBeLessThan(0.4);
});

test('kamelritten: sitter spelaren redan på kamelen kommer datorns hund, även från den andra kamelens rygg', async () => {
  for (const jag of [0, 1] as const) for (const bubbla of [false, true]) {
    const v = await skapa(vidSkal(3, lostaFore(oken, 3))), R = iOknen(v).oasritt, annan = jag ? 0 : 1, ai = new Kompis();
    v.ensam = jag;
    stall(v, annan, 9.51, -252.6, 1.1);
    const [x, z] = R.uppstig(jag), styr = (s: Styrning, a: Styrning): [Styrning, Styrning] => (jag ? [a, s] : [s, a]);
    stall(v, jag, x, z);
    for (let n = 0; n < steg(4) && !v.hundar[jag].ombord; n++) v.steg(styr({ ...STILLA, formaga: +(n % 30 === 10) }, STILLA));
    expect(v.hundar[jag].ombord).toBe('oasritt');
    // Ber den om en bubbla får den den, även om ryggen bär den.
    let bars = false;
    for (let n = 0; n < steg(12) && !v.hundar[annan].ombord; n++) (bars ||= v.hundar[annan].bubbla > 0), v.steg(styr(STILLA, bubbla && !bars ? { ...STILLA, hamtas: n > 10 } : ai.las(v, annan)));
    expect([jag, bubbla, bars, v.hundar[annan].ombord]).toEqual([jag, bubbla, bubbla, 'oasritt']);
  }
});

test('muren rasar undan åt vänster när bollen slår igenom, så att hundarna syns på andra sidan', async () => {
  const v = await skapa(vidSkal(3, lostaFore(oken, 3))), B = iOknen(v).boll, k = [new Kompis(true), new Kompis()], hojd = (x: number) => v.golvet(0, x, RAMUR.z, 6);
  // Innan står den hel, hela vägen fram till sprickorna.
  expect(hojd(-3)).toBeCloseTo(RAMUR.lag, 1);
  expect(hojd(5)).toBeCloseTo(RAMUR.topp, 1);
  for (let n = 0; n < steg(120) && B.lage === 'ligger'; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(B.lage).not.toBe('ligger');
  for (let n = 0; n < 5; n++) v.steg([STILLA, STILLA]);
  for (const x of [-9, -3, 1]) expect(hojd(x)).toBeCloseTo(RAMUR.kvar, 1);
  // Längst till vänster och till höger om hålet står den kvar.
  expect(hojd(-12)).toBeCloseTo(RAMUR.lag, 1);
  expect(hojd(13.5)).toBeCloseTo(RAMUR.topp, 1);
  v.frigor();
});

test('bilden på väggen: datorns Echo som står tätt intill Kåda backar, tar sats och kommer upp', async () => {
  const v = await skapa(vidSkal(4, [...lostaFore(oken, 4), 'solsalen'])), M = iOknen(v).mumie, k = [new Kompis(true, true), new Kompis(true, true)], [x, z] = OKEN.mumie.marke;
  stall(v, 1, x - 0.1, z + 0.07, OKEN.mumie.golv);
  stall(v, 0, x + 0.55, z + 0.45, OKEN.mumie.golv);
  let uppe = false;
  for (let n = 0; n < steg(15) && !uppe; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]), (uppe = M.somPaBilden());
  expect(uppe).toBe(true);
  v.frigor();
});

test('soluret: har Echo gått runt till Kåda, som står i den sista skuggan, går de framåt och inte hela vägen tillbaka till visaren', async () => {
  const v = await skapa(vidSkal(0, [])), k = [new Kompis(true), new Kompis(true)], ai = new Kompis();
  v.ensam = 1;
  for (let n = 0; n < steg(60) && !(v.moment()?.id === 'timmarna' && iOknen(v).solur.redo > 0.3); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(v.moment()?.id).toBe('timmarna');
  stall(v, 0, 11.5, -32.9);
  stall(v, 1, 8.6, -32.7);
  v.steg([STILLA, STILLA]);
  expect(v.moment()?.id).toBe('visaren');
  let tid = 0, bakat = -99;
  for (; tid < 40 && ['visaren', 'timmarna'].includes(v.moment()!.id); tid += INST.steg) { v.steg([ai.las(v, 0), k[1].las(v, 1)]); bakat = Math.max(bakat, v.hundar[1].z); }
  expect({ snart: tid < 10, bakat: bakat > -30 }).toEqual({ snart: true, bakat: false });
});
