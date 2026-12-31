import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iOknen } from '../src/regler/oknen';
import { mitten, paRyggen, ringarna } from '../src/regler/oken/rygg';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { BRUNN, MUR, OKEN, oken } from '../src/varldar/oknen';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(oken), T = 1 / INST.steg;
const nya = async () => { const v = await skapa(vidSkal(3, ['solporten', 'grottan', 'kamelryggar'])), o = iOknen(v); return { v, o, liten: v.med('skall') as 0 | 1, stor: v.med('klibb') as 0 | 1 }; };
/** Kör tills villkoret är sant. Svarar med sekunder, eller null om det aldrig blev sant. */
function kor(v: Varld, sekunder: number, styr: (i: 0 | 1, n: number) => Styrning, klart: () => boolean = () => false, varje?: (typer: string[]) => void) {
  for (let n = 0; n < sekunder * T; n++) {
    v.steg([styr(0, n), styr(1, n)]);
    varje?.(v.handelser.splice(0).map((h) => h.typ));
    if (klart()) return n / T;
  }
  return null;
}
const palmen = (v: Varld) => oken.godis.flatMap((g, n) => (!g.egen && g.y > 3.5 && Math.abs(g.z - OKEN.vila.dadel.z) < 3 ? [n] : [])).filter((n) => !v.godis.has(n)).length;
const hyllan = (v: Varld) => oken.godis.flatMap((g, n) => (!g.egen && g.y > 3.5 && Math.abs(g.z - OKEN.vila.hylla.z) < 3 ? [n] : [])).filter((n) => !v.godis.has(n)).length;
/** Alla som inte är med i det här provet är redan avklarade. */
const bara = (v: Varld, z0: number, z1: number) => { oken.godis.forEach((g, n) => { if (g.egen ? z1 > -300 : g.y > 3.5 && (g.z > z0 || g.z < z1) && g.z > -322) v.godis.add(n); }); iOknen(v).kameler.antal = 1; };

test('benen i palmen når bara den lilla, längst ut på halsen, när vännen håller fram dadlarna', async () => {
  const { v, o, liten, stor } = await nya(), { dadel } = OKEN.vila;
  bara(v, -249, -257);
  stall(v, liten, 6, -248.5), stall(v, stor, 5, -248.5);
  const ai = [new Kompis(true, true), new Kompis(true, true)];
  expect(kor(v, 25, (i) => ai[i].las(v, i), () => palmen(v) === 0)).not.toBeNull();
  expect(o.vilar.f[0]).toBeGreaterThan(0.9);
  // Den stora når dem inte, hur hon än hoppar från ryggen på en kamel som ligger.
  const b = await nya();
  stall(b.v, b.stor, dadel.x, dadel.z, 1.7), stall(b.v, b.liten, 0, -246);
  kor(b.v, 30, (i, n) => (i === b.stor ? { ...STILLA, x: n % 200 < 110 ? -1 : 1, z: (dadel.z - b.v.hundar[i].z) * 0.8, hopp: +(n > 60 && n % 26 === 0) } : STILLA));
  expect(palmen(b.v)).toBe(3);
});

test('hyllan når bara den stora, och under henne reser sig kamelen långsammare', async () => {
  const { v, stor, liten } = await nya();
  bara(v, -287, -295);
  stall(v, liten, 5, -286), stall(v, stor, 6.4, -286);
  const ai = [new Kompis(true, true), new Kompis(true, true)];
  expect(kor(v, 25, (i) => ai[i].las(v, i), () => hyllan(v) === 0)).not.toBeNull();
  const tid = async (vem: 'liten' | 'stor') => {
    const q = await nya(), i = q[vem], van = i ? 0 : 1, { hylla } = OKEN.vila, k = q.o.vilar.djur[1];
    stall(q.v, i, hylla.x, hylla.z, 1.6), stall(q.v, van, 5, -288);
    kor(q.v, 1, () => STILLA);
    expect(q.o.ritt.pa[i]?.kamel).toBe(1);
    q.o.vilar.skall({ ...q.v.hundar[i] }, van);
    const t = kor(q.v, 5, (j) => (j === i ? { ...STILLA, x: Math.sin(hylla.vinkel) * -0.4, z: Math.cos(hylla.vinkel) * -0.4 } : STILLA), () => q.o.vilar.f[1] >= 1)!;
    kor(q.v, 0.8, (j) => (j === i ? { ...STILLA, x: -Math.sin(hylla.vinkel) * q.o.ritt.pa[i]!.u * 2, z: -Math.cos(hylla.vinkel) * q.o.ritt.pa[i]!.u * 2 } : STILLA));
    return { t, topp: paRyggen(k, 0.05)[1] + q.v.typer[i].hopphojd };
  };
  const l = await tid('liten'), s = await tid('stor');
  expect(s.t).toBeGreaterThan(l.t * 1.3);
  expect(l.topp + 0.03).toBeLessThan(MUR.hylla.topp);
  expect(s.topp).toBeGreaterThan(MUR.hylla.topp + 0.02);
});

test('kamelen reser sig med bakbenen först och lägger sig i samma ordning baklänges', async () => {
  const { v, o, liten } = await nya(), q = o.vilar.djur[1];
  stall(v, liten, q.x - 2.2, q.z + 1.6);
  o.vilar.skall(v.hundar[liten], liten);
  let forst = '', sist = '', topp = 0;
  kor(v, 16, () => STILLA, () => o.vilar.f[1] === 0 && topp > 0.99, () => {
    topp = Math.max(topp, o.vilar.f[1]);
    if (topp < 0.99 && q.bak - q.fram > 0.6) forst = 'bak';
    if (topp > 0.99 && q.bak - q.fram > 0.6) sist = 'fram';
  });
  expect([forst, sist, o.vilar.f[1]]).toEqual(['bak', 'fram', 0]);
});

test('karavanen: den lilla upp över ryggarna, rollbyte på muren, och guldbenet till den stora', async () => {
  const { v, o, liten, stor } = await nya();
  bara(v, -296, -322);
  stall(v, liten, 2, -296), stall(v, stor, 3.4, -296);
  const ai = [new Kompis(true, true), new Kompis(true, true)], ryggar = [new Set<number>(), new Set<number>()], bytte: string[] = [];
  let langst = 0;
  const tid = kor(v, 70, (i) => ai[i].las(v, i), () => v.ben.has(1), () => {
    o.ritt.pa.forEach((r, i) => r && ryggar[i].add(r.kamel - o.karavan.forsta));
    const vem = o.karavan.led !== null ? 'stor' : o.karavan.mun ? 'liten' : '';
    if (vem && bytte.at(-1) !== vem) bytte.push(vem);
    // Den första går aldrig in i muren eller brunnen, och de andra går precis i dess spår.
    const f = o.karavan.djur[0];
    langst = Math.max(langst, f.x + Math.max(0, Math.sin(f.vinkel)) * 1.95 * f.k);
    expect(Math.hypot(f.x - BRUNN.x, f.z - BRUNN.z)).toBeGreaterThan(BRUNN.r + 0.7);
  });
  expect(tid).not.toBeNull();
  expect(langst).toBeLessThan(MUR.x + 0.35);
  expect(bytte[0]).toBe('stor');
  expect(bytte).toContain('liten');
  expect([...ryggar[liten]].sort()).toEqual([0, 1, 2, 3]);
  expect(ryggar[stor].has(0)).toBe(true);
  expect(iOknen(v).ryggben().every(([n, , ritt]) => ritt !== iOknen(v).ritt || v.godis.has(n))).toBe(true);
});

for (const vem of ['liten', 'stor'] as const) test(`den som spelar ${vem === 'liten' ? 'den lilla' : 'den stora'} klarar kamelerna med datorn`, async () => {
  const q = await nya(), { v } = q, i = q[vem], jag = new Kompis(true, true), dator = new Kompis();
  oken.godis.forEach((g, n) => { if (!g.egen && g.y < 3.5) v.godis.add(n); });
  q.o.kameler.antal = 1;
  expect(kor(v, 150, (j) => (j === i ? jag.las(v, j) : dator.las(v, j)), () => v.ben.has(1) && !palmen(v) && !hyllan(v))).not.toBeNull();
});

test('ensam når ingen upp på muren, och ingen hamnar någonsin inne i en kamel', async () => {
  for (const vem of ['liten', 'stor'] as const) {
    const q = await nya(), { v, o } = q, i = q[vem], van = i ? 0 : 1;
    let djupast = 0, lange = 0, langst = 0;
    stall(v, i, 1, -298), stall(v, van, -9, -296);
    let hogst = 0;
    kor(v, 90, (j, n) => {
      if (j !== i) return STILLA;
      const k = o.karavan.djur[Math.floor(n / 240) % 4], h = v.hundar[i];
      return { ...mot(v, i, k.x + Math.sin(n / 50) * 1.4, k.z + Math.cos(n / 70) * 1.4), hopp: +(n % 41 === 0), formaga: +(n % 90 === 0), hallerFormaga: h.x > 1 && n % 600 > 300 };
    }, () => false, () => {
      const h = v.hundar[i];
      if (h.x > MUR.x) hogst = Math.max(hogst, h.y);
      let djup = 0;
      if (!o.ritt.pa[i] && !h.bubbla) for (const k of o.ritt.djur) if (h.y < k.k * mitten(k)) for (const [x, z, r] of ringarna(k)) djup = Math.max(djup, r + v.typer[i].kropp.radie - Math.hypot(h.x - x, h.z - z));
      djupast = Math.max(djupast, djup);
      langst = Math.max(langst, (lange = djup > 0.13 ? lange + 1 : 0));
    });
    expect(hogst).toBeLessThan(MUR.topp - 0.5);
    // Den som ramlar ner längs sidan nuddar den ett ögonblick, men knuffas undan direkt.
    expect(djupast).toBeLessThan(0.36);
    expect(langst).toBeLessThan(8);
  }
});

test('den som ligger i vägen när kamelen lägger sig knuffas undan, och den som skäller för mycket får en spottloska', async () => {
  const { v, o, liten } = await nya(), q = o.vilar.djur[1], typer: string[] = [];
  stall(v, liten, q.x - 1.6, q.z + 0.6);
  o.vilar.ork[1] = 0.1;
  kor(v, 12, (i, n) => (i === liten ? { ...mot(v, i, q.x, q.z), formaga: +(n % 50 === 0 && n < 300) } : STILLA), () => false, (t) => typer.push(...t));
  expect(typer).toContain('oken:spottar');
  expect(typer).toContain('oken:blot');
  for (const [x, z, r] of ringarna(q)) expect(Math.hypot(v.hundar[liten].x - x, v.hundar[liten].z - z)).toBeGreaterThan(r + v.typer[liten].kropp.radie - 0.05);
});

test('datorns stora hund släpper kamelen och kommer när spelaren har gått vidare', async () => {
  const { v, o, liten: L, stor: S } = await nya(), k = new Kompis(), [sx, sz] = OKEN.karavan.stolpe;
  v.ensam = L;
  stall(v, S, sx + 1.4, sz);
  stall(v, L, sx - 1.4, sz);
  const kor = (sek: number, klart: () => boolean) => { for (let t = 0; t < sek && !klart(); t += INST.steg) { const st: [Styrning, Styrning] = [STILLA, STILLA]; st[S] = k.las(v, S); v.steg(st); } return klart(); };
  expect(kor(20, () => o.karavan.led === S)).toBe(true);
  stall(v, L, 9.5, -322);
  expect(kor(25, () => v.hundar[S].z < -315 && o.karavan.led === null)).toBe(true);
});
