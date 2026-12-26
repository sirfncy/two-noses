import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { LJUD } from '../src/spelskarm/djungel/djungelljud';
import ljudkod from '../src/spelskarm/djungel/djungelljud.ts?raw';
import { djungeln, OAR, TOPPEN } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

const { skapa, vidSkal, spela, skalFore } = spelare(djungeln);
/** Momenten som kräver båda, i ordning, och skålen före vart och ett. */
const ALLA = ['melonen', 'melonvagen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'chilin', 'lianerna', 'krokodilerna', 'rexen', 'lavan', 'plattan', 'bonorna', 'helikoptern'];
const FORE = ['melonen', 'skallran', 'gungan', 'sten0', 'sten1', 'sten2', 'klubban', 'ritten', 'agget', 'flygodlorna', 'rovodlorna', 'chilin', 'lianerna', 'krokodilerna', 'rexen', 'lavan', 'bonorna', 'helikoptern'].map((id): [string, number] => [id, id === 'melonen' ? 0 : skalFore(id)]);
const fore = (id: string) => ALLA.slice(0, ALLA.indexOf(id));
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };

test('två datorhundar klarar hela djungeln, och ingen väntar länge', async () => {
  let forra = '', sist: unknown, sedan = 0, langst = 0;
  const { v, tid } = await spela({ sekunder: 420, varje: (w) => { const m = w.hundar.map((h) => Math.round(h.z / 3)).join(), h = w.handelser.at(-1); sedan = m === forra && h === sist ? sedan + INST.steg : 0; forra = m; sist = h; langst = Math.max(langst, sedan); } });
  expect(v.klar).toBe(true);
  expect(tid).toBeGreaterThan(220);
  expect(tid).toBeLessThan(430);
  expect(langst).toBeLessThan(10);
});

test('från varje skål går det att komma till slutet', async () => {
  for (const skal of djungeln.skalar.keys()) {
    if (!skal) continue;
    const klara = ALLA.filter((id) => (FORE.find(([a]) => a === id)?.[1] ?? 9) < skal || (id === 'melonvagen') || (id === 'plattan' && skal > skalFore('plattan')));
    const { v } = await spela({ sparat: vidSkal(skal, klara), sekunder: 420 });
    expect([skal, v.klar]).toEqual([skal, true]);
  }
});

test('ingen kommer förbi något på egen hand', async () => {
  for (const [id, skal] of FORE) for (const i of [0, 1] as const) {
    // En envis hund som springer framåt, åt sidorna, hoppar och trycker, medan vännen står kvar vid skålen.
    const v = await skapa(vidSkal(skal, fore(id))), m = djungeln.moment.find((q) => q.id === (id === 'melonen' ? 'melonvagen' : id))!, k = new Kompis(true);
    let slump = 7 + i;
    const tal = () => (slump = (slump * 16807) % 2147483647) / 2147483647;
    let x = 0, z = -1;
    kor(v, 45, (n) => {
      if (n % 40 === 0) (x = tal() * 2 - 1), (z = tal() < 0.8 ? -1 : tal() * 2 - 1);
      const smart = Math.floor(n / 600) % 2 ? k.las(v, i) : null, s: Styrning = smart ?? { ...STILLA, x, z, hopp: +(n % 23 === 0), hallerHopp: n % 46 < 23, formaga: +(n % 31 === 0), hallerFormaga: n % 240 < 150 };
      return i ? [STILLA, s] : [s, STILLA];
    });
    expect([id, i, m.klar(v)]).toEqual([id, i, false]);
  }
});

test('kommer den lilla fram utan den stora får hon vänta vid lavan, och stenen smälter igen', async () => {
  const v = await skapa(vidSkal(skalFore('lavan'), fore('lavan'))), L = iDjungeln(v).lava, S = v.med('klibb') as 0 | 1, l = (1 - S) as 0 | 1, q = L.kallor.find((a) => a.vem === 'stor')!;
  stall(v, l, 0, OAR[0][1] + 1); stall(v, S, q.x - 1.2, q.z);
  kor(v, 0.4, () => [STILLA, STILLA]);
  const haller = { ...STILLA, hallerFormaga: true };
  expect(kor(v, 3, () => (S ? [STILLA, haller] : [haller, STILLA]), () => L.hard[0] >= 1)).toBeLessThan(1.2);
  kor(v, 4, () => (S ? [STILLA, haller] : [haller, STILLA]));
  expect(L.hard[0]).toBeLessThan(0.4);
});

test('den som ramlar i lavan far upp igen och landar där den kom ifrån', async () => {
  const v = await skapa(vidSkal(skalFore('lavan'), fore('lavan'))), L = iDjungeln(v).lava;
  // En spelare styr själv ut över kanten. Det gör aldrig datorns hund.
  v.auto[0] = false;
  stall(v, 0, 0, OAR[0][1] + 1); stall(v, 1, 1, OAR[0][1] + 2);
  kor(v, 0.3, () => [STILLA, STILLA]);
  kor(v, 1.2, () => [{ ...STILLA, z: -1 }, STILLA], () => L.svedd[0] < 0.1);
  expect(L.svedd[0]).toBeLessThan(0.1);
  kor(v, 3, () => [STILLA, STILLA]);
  expect(v.hundar[0].paMarken && v.hundar[0].z > OAR[0][1] && v.hundar[0].y > -0.1).toBe(true);
});

test('lavan stiger bara under dem, aldrig över, och helikoptern lyfter precis före', async () => {
  let over = 0;
  const typer: string[] = [];
  let sist: unknown;
  const { v } = await spela({ sparat: vidSkal(skalFore('bonorna'), fore('bonorna')), sekunder: 120, varje: (w) => { const e = w.handelser.at(-1); if (e && e !== sist) typer.push(e.typ); sist = e; const B = iDjungeln(w).bonor; for (const h of w.hundar) if (h.paMarken && h.z < -913 && h.y < B.lava) over++; } });
  expect(v.klar).toBe(true);
  expect(over).toBeLessThan(30);
  const H = iDjungeln(v).heli;
  expect(typer.indexOf('dino:rinnerover')).toBeGreaterThan(typer.indexOf('dino:hopparpa'));
  expect(H.lava).toBe(2);
  expect(Math.min(...v.hundar.map((h) => h.y))).toBeGreaterThan(TOPPEN);
});

test('allt som händer i djungeln låter, och varje inspelning finns', () => {
  const regler = Object.values(import.meta.glob(['../src/regler/djungel/*.ts', '../src/regler/djungeln.ts'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
  const hander = [...new Set([...regler.matchAll(/'dino:([a-z]+)'/g)].map((m) => m[1]))], finns = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((q) => q.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  expect(hander.length).toBeGreaterThan(70);
  expect(hander.filter((q) => !LJUD[q])).toEqual([]);
  expect(Object.keys(LJUD).filter((q) => !hander.includes(q))).toEqual([]);
  const ur = Object.values(LJUD).flatMap((q) => [0, 1, 2, 5].flatMap((nr) => [true, false].map((liten) => q({ nr, z: -40 }, liten)))).flatMap((q) => q.in ?? []).map(([namn]) => namn);
  const direkt = [...ljudkod.matchAll(/(?:spela|runt)\('([a-z-]+)'/g)].map((m) => m[1]);
  expect([...new Set([...ur, ...direkt])].filter((q) => !finns.has(q))).toEqual([]);
});
test('hunden reser sig mot väggen och rätar upp sig överst mjukt, aldrig i ett enda steg', async () => {
  const v = await skapa(), ko = [new Kompis(true), new Kompis(true)], mest = [0, 0], forr = [0, 0];
  let steg = 0;
  const klar = () => v.hundar.every((h) => h.z < -30);
  kor(v, 60, () => {
    v.hundar.forEach((h, i) => { const nu = h.klattrar ?? 0; steg = Math.max(steg, Math.abs(nu - forr[i])); mest[i] = Math.max(mest[i], nu); forr[i] = nu; });
    return [ko[0].las(v, 0), ko[1].las(v, 1)];
  }, klar);
  expect(Math.max(...mest)).toBe(1);
  expect(steg).toBeLessThan(0.15);
});
