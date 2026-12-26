import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { spelare } from './spela';

const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, SKAL = SKALNR.kronet;
const borja = () => skapa(vidSkal(SKAL, [...lostaFore(bana, SKAL), 'vallen']));
type Spel = (v: Varld, i: 0 | 1) => Styrning;
/** Spelar tills de är nere i dalen. Ger tiden från att bommen slår upp, och hur många gånger de missade och blev begravda. */
async function utfor(gor: (n: number) => Spel, sekunder = 200, v?: Varld) {
  v ??= await borja();
  const spel = [gor(0), gor(1)], q = f(v).lavin;
  let start = 0, begravda = 0, traffar = 0;
  for (let n = 0; n < sekunder / INST.steg && q.lage !== 'framme'; n++) {
    v.steg([spel[0](v, 0), spel[1](v, 1)]);
    if (!start && q.lage === 'rasar') start = v.stegNr;
    for (const h of v.handelser.splice(0)) (begravda += +(h.typ === 'fjall:begravd')), (traffar += +(h.typ === 'fjall:snubblar'));
  }
  return { v, q, tid: (v.stegNr - start) * INST.steg, begravda, traffar };
}
/** Bommen är uppe och snön har släppt. Den som är sen med spaken pendlar annars fram och tillbaka framför bommen, och det är inte det som ska provas. */
const igang = async () => {
  const v = await borja(), k = [new Kompis(true), new Kompis(true)];
  while (f(v).lavin.lage !== 'rasar') v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  return v;
};
const dator = (ledare = true) => (): Spel => { const k = new Kompis(ledare); return (v, i) => k.las(v, i); };

test('två hundar springer undan lavinen på ungefär fyrtio sekunder', async () => {
  const r = await utfor(dator());
  expect(r.tid).toBeGreaterThan(34);
  expect(r.tid).toBeLessThan(46);
  expect(r.q.lage).toBe('framme');
  expect(r.begravda + r.traffar).toBe(0);
});

/** En spelare som kan vägen men är sen med allt, både spaken och knapparna. */
const sen = (sekunder: number) => (): Spel => {
  const k = new Kompis(true), ko: Styrning[] = [];
  return (v, i) => { ko.push(k.las(v, i)); return ko.length > sekunder / INST.steg ? ko.shift()! : STILLA; };
};
test.each([0, 1] as const)('en långsam spelare klarar lavinen med datorn som hund %i', async (d) => {
  for (const s of [0.25, 0.4, 0.55]) {
    const r = await utfor((i) => (i === d ? dator(false)() : sen(s)()));
    expect({ s, lage: r.q.lage, lang: r.tid > 130 }).toEqual({ s, lage: 'framme', lang: false });
  }
});
test('två långsamma spelare klarar den också', async () => {
  const r = await utfor(sen(0.45), 200, await igang());
  expect({ lage: r.q.lage, lang: r.tid > 150 }).toEqual({ lage: 'framme', lang: false });
});
test('den som alltid är 0,8 sekunder för sen behöver inte lära sig varje hinder för sig', async () => {
  for (const i of [0, 1]) {
    const r = await utfor((k) => (k === i ? sen(0.8)() : dator(false)()), 200, await igang());
    expect({ i, lage: r.q.lage, lang: r.tid > 68, begravda: r.begravda > 4 }).toEqual({ i, lage: 'framme', lang: false, begravda: false });
  }
});
test('hjälpen växer för varje miss, så att till och med två som står stilla kommer ner', async () => {
  const still = (): Spel => () => STILLA, v = await borja(), k = [new Kompis(true), new Kompis(true)], q = f(v).lavin;
  while (q.lage !== 'springer') v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  const r = await utfor(still, 330, v);
  expect(r.q.lage).toBe('framme');
  // Snön hinner i kapp dem några gånger, men hjälpen räcker sedan hela vägen.
  expect(r.begravda).toBeGreaterThan(1);
  expect(r.tid).toBeLessThan(120);
});
test('den lilla får upp bommarna och den stora slår sönder väggarna, aldrig tvärtom', async () => {
  const v = await borja(), k = [new Kompis(true), new Kompis(true)], q = f(v).lavin, vem: Record<string, Set<number>> = {};
  for (let n = 0; n < 90 / INST.steg && q.lage !== 'framme'; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    for (const h of v.handelser.splice(0)) if (h.hund !== undefined) (vem[h.typ] ??= new Set()).add(h.hund);
  }
  expect([...vem['fjall:vaggen']]).toEqual([1]);
  expect([...vem['fjall:bommen'], ...vem['fjall:tappregn']]).toEqual([0, 0]);
});
test('porten öppnas bara när skallet och stöten kommer inom en tredjedels sekund', async () => {
  const tryck: Styrning = { ...STILLA, formaga: 1 };
  for (const [paus, oppen] of [[0.1, true], [0.3, true], [0.5, false]] as const) {
    const v = await borja(), k = [new Kompis(true), new Kompis(true)], q = f(v).lavin, p = q.d.hinder.findIndex((h) => h.typ === 'port');
    while (q.nu !== p || q.kvar(0, p) > 7) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.steg([tryck, STILLA]);
    for (let n = 0; n < paus / INST.steg - 1; n++) v.steg([STILLA, STILLA]);
    v.steg([STILLA, tryck]);
    expect({ paus, oppen: q.tagna[p] }).toEqual({ paus, oppen });
  }
});
test('hinner snön i kapp dem börjar de om strax före, och resten av backen är som den var', async () => {
  const v = await borja(), k = [new Kompis(true), new Kompis(true)], q = f(v).lavin;
  while (q.nu < 7) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  let djupast = 0;
  while (q.lage !== 'skakar') v.steg([STILLA, STILLA]), (djupast = Math.min(djupast, ...v.hundar.map((h) => h.y - q.hojd(h.z))));
  const forst = Math.max(...q.d.hinder.filter((_, n) => q.missar[n]).map((h) => h.z));
  expect(q.z - forst).toBeLessThan(60);
  expect(djupast).toBeLessThan(-0.3);
  q.d.hinder.forEach((h, n) => expect(q.tagna[n] && h.z < q.z).toBe(false));
  const r = await utfor(dator(), 90, v);
  expect(r.q.lage).toBe('framme');
});
test('alla ben i backen går att ta, och inget ligger inne i ett hinder', () => {
  const { hinder, bredd, mur } = FJALL.lavin;
  const ben = bana.godis.filter((g) => g.z < -396 && g.z > mur);
  expect(ben.length).toBeGreaterThan(6);
  for (const g of ben) {
    expect(Math.abs(g.x)).toBeLessThan(bredd);
    for (const h of hinder) if (h.typ !== 'spricka') expect(Math.abs(h.z - g.z) > (h.typ === 'sten' && Math.abs(h.x! - g.x) > 1.4 ? -1 : 2)).toBe(true);
  }
});
test('snön ligger alltid bakom dem', async () => {
  let narmast = 99;
  const v = await borja(), k = [new Kompis(true), new Kompis(true)], q = f(v).lavin;
  for (let n = 0; n < 60 / INST.steg && q.lage !== 'framme'; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (q.pagar) narmast = Math.min(narmast, q.z + q.avst - Math.max(v.hundar[0].z, v.hundar[1].z));
  }
  expect(narmast).toBeGreaterThan(3);
});
