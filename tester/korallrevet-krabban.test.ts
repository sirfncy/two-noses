import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore } from '../src/regler/bana';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { botten, korallrevet as b, KRABBAN as P, SIDOR } from '../src/varldar/korallrevet';
import { sidkant } from '../src/varldar/revvallar';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(b), K = INST.hav.krabba, DT = INST.steg;
type Tryck = Partial<Styrning>;
const krabban = (v: Varld) => havet(v)!.revet.krabban!;
/** Hundarna på sanden framför den, precis innan den vaknar. */
const vid = async (z = P.z + 7) => {
  const v = await skapa(vidSkal(2, [...lostaFore(b, 2), 'uppblast', 'maneten']));
  stall(v, 0, -1.2, z, botten(-1.2, z) + 0.05), stall(v, 1, 1.2, z, botten(1.2, z) + 0.05);
  return { v, q: krabban(v), liten: v.med('skall') as H2, stor: v.med('klibb') as H2 };
};
const kor = (v: Varld, sek: number, styr: (t: number) => [Tryck, Tryck], till = () => false) => {
  const hant: string[] = [];
  let n = 0;
  for (; n < sek * 60 && !till(); n++) {
    const [a, c] = styr(n * DT);
    v.handelser.length = 0;
    v.steg([{ ...STILLA, ...a }, { ...STILLA, ...c }]);
    for (const h of v.handelser) if (h.typ.startsWith('hav:')) hant.push(h.typ.slice(4));
  }
  return { hant, tid: n * DT, antal: (typ: string) => hant.filter((h) => h === typ).length };
};
/** Spelare i de här rollerna, som svarar så här sent och styr lite snett. Datorn har resten. */
const spelas = async (jag: H2[], sen: number, sekunder: number) => {
  const { v, q } = await vid(P.z + 10), k = ([0, 1] as const).map((i) => new Kompis(jag.includes(i))), ko: Styrning[][] = [[], []];
  if (jag.length === 1) v.ensam = jag[0];
  for (const i of jag) v.auto[i] = false;
  return { q, ...kor(v, sekunder, () => ([0, 1] as const).map((i) => {
    const nu = k[i].las(v, i);
    if (!jag.includes(i)) return nu;
    ko[i].push({ ...nu });
    const l = Math.round(sen * 60), g = ko[i].length > l ? ko[i].shift()! : STILLA, m = Math.hypot(g.x, g.z), a = Math.atan2(g.z, g.x) + 0.2 * Math.sin(v.stegNr / 37 + i * 2);
    return { ...g, x: Math.cos(a) * m, z: Math.sin(a) * m };
  }) as [Styrning, Styrning], () => q.fas === 'borta') };
};
/** Håller i klon, eller står i sanden och väntar tills den sitter fast. */
const tillFast = async (hopp = 0) => {
  const u = await vid(P.z + 5);
  u.q.hopp = hopp;
  kor(u.v, 12, () => [{}, {}], () => { if (u.q.fas === 'siktar') [u.q.mal.x, u.q.mal.z] = [P.x + u.q.klo * 3, P.z + 4]; return u.q.fas === 'fast'; });
  expect(u.q.fas).toBe('fast');
  stall(u.v, u.stor, u.q.mal.x + 0.9, u.q.mal.z + 0.9, botten(u.q.mal.x, u.q.mal.z + 0.9) + 0.05);
  const par = (l: Tryck, s: Tryck): [Tryck, Tryck] => (u.liten ? [s, l] : [l, s]);
  return { ...u, par };
};

test('två hundar blir av med krabban på drygt en halv minut, med tre hopp', async () => {
  const r = await spelas([], 0, 60);
  expect(r.q.fas).toBe('borta');
  expect(r.tid).toBeLessThan(36);
  expect([r.antal('krabbhopp'), r.antal('krabbsug')]).toEqual([3, 1]);
});
test('alla tre lagen klarar den, även de som svarar sent och styr snett', async () => {
  for (const jag of [[0, 1], [0], [1]] as H2[][]) for (const [sen, hogst] of [[0.2, 45], [0.5, 120], [0.8, 200]] as const) {
    const r = await spelas(jag, sen, hogst);
    expect({ jag, sen, fas: r.q.fas }).toEqual({ jag, sen, fas: 'borta' });
  }
}, 120000);
test('den som flyttar sig undan skuggan blir aldrig träffad, och den som står kvar knuffas bara undan', async () => {
  const { v, q } = await vid(P.z + 5), kvar = kor(v, 6, () => [{}, {}], () => q.fas === 'loss' || q.fas === 'fast');
  expect([q.fas, q.missar, kvar.antal('klonk') > 0]).toEqual(['loss', 1, true]);
  expect(v.hundar.every((h) => !h.bubbla)).toBe(true);
  // Från det att skuggan har stannat hinner man simma ut ur den, hur svår ronden än är.
  for (const hopp of [0, 1, 2]) { q.hopp = hopp; q.missar = 0; expect(q.lasTid * INST.hav.fart).toBeGreaterThan(K.traff + 0.6); }
});
test('skallet hjälper bara medan den stora håller i klon, och den ensamma kommer aldrig förbi', async () => {
  const { v, q, liten, stor, par } = await tillFast();
  stall(v, liten, q.mage.x, q.mage.z);
  kor(v, 1.2, (t) => par({ formaga: +(Math.round(t * 60) % 20 < 3) }, {}));
  expect(q.hopp).toBe(0);
  // Nu tar den stora tag, och då räcker ett skall.
  stall(v, liten, q.mage.x, q.mage.z);
  kor(v, 1, (t) => par({ formaga: +(t > 0.5) }, { hallerFormaga: true }), () => q.hopp > 0);
  expect([q.hopp, q.fas]).toEqual([1, 'ryck']);
  for (const hopp of [false, true]) for (const sida of [-1, -0.5, 0, 0.5, 1]) {
    const u = await vid(P.z + 4), x = sida * (Math.min(...([-1, 1] as const).map((s) => sidkant(SIDOR, s, P.z + 4))) - 1.4);
    stall(u.v, 0, x - 0.6, P.z + 4), stall(u.v, 1, x + 0.6, P.z + 4);
    let langst = 99;
    kor(u.v, 9, (t) => { langst = Math.min(langst, ...u.v.hundar.map((h) => h.z)); const s = { z: -1, x: Math.sin(t) * 0.5, hopp: +(hopp && Math.round(t * 60) % 22 === 0) }; return [s, s]; });
    expect({ x, hopp, forbi: langst < P.z - 1.2 }).toEqual({ x, hopp, forbi: false });
  }
  expect(stor).not.toBe(liten);
}, 60000);
test('varje miss gör den lite snällare, och det tar aldrig slut', async () => {
  const { q } = await vid();
  for (const hopp of [0, 1, 2]) {
    q.hopp = hopp;
    const nu = () => [q.siktTid, q.lasTid, q.fastTid, q.hallTid, -q.takt];
    for (let m = 0; m < 14; m++) {
      q.missar = m;
      const fore = nu();
      q.missar = m + 1;
      nu().forEach((t, k) => expect({ hopp, m, k, lattare: t > fore[k] }).toEqual({ hopp, m, k, lattare: true }));
    }
  }
});
test('ett försök som kommer för sent räknas som en miss: ingen tar klon, den stora orkar inte, eller släpper', async () => {
  const a = await tillFast();
  kor(a.v, 9, () => [{}, {}], () => a.q.fas !== 'fast');
  expect([a.q.fas, a.q.missar]).toEqual(['loss', 1]);
  const c = await tillFast();
  const r = kor(c.v, 12, () => c.par({}, { hallerFormaga: true }), () => c.q.fas === 'loss');
  expect([r.antal('kloloss'), c.q.missar]).toEqual([1, 1]);
  const d = await tillFast();
  kor(d.v, 4, (t) => d.par({}, { hallerFormaga: t < 1 }), () => d.q.fas === 'loss');
  expect([d.q.fas, d.q.missar]).toEqual(['loss', 1]);
});
test('klorna når aldrig in i klippan, och slangen räcker mellan den som håller och den som skäller', () => {
  for (const klo of [-1, 1]) for (const x of [0.4, 1.8, K.nar[2]]) for (const z of [K.nar[0], K.nar[1]]) {
    const mx = P.x + klo * x, mz = P.z + z;
    expect(Math.abs(mx) + K.traff).toBeLessThan(sidkant(SIDOR, klo as -1 | 1, mz) + 0.6);
    expect(Math.hypot(mx - (P.x + klo * 0.55), mz - (P.z + K.kropp + 0.35))).toBeLessThan(INST.hav.langd);
  }
  // Inget annat står på sanden där de springer undan.
  expect(b.block.filter((q) => { const [x0, x1, z0, z1] = kanterna(q); return q.slutt === undefined && q.topp > botten(q.x, q.z) + 0.15 && x1 > -3 && x0 < 3 && z1 > P.z + 1 && z0 < P.z + 5; })).toEqual([]);
});
test('en gammal sparning efter krabban är fri från den, och en före möter den', async () => {
  const fri = async (losta: string[]) => krabban(await skapa(vidSkal(2, losta))).fas === 'borta';
  expect(await fri(['uppblast', 'maneten'])).toBe(false);
  expect(await fri(['uppblast', 'maneten', 'strommen'])).toBe(true);
  expect(krabban(await skapa(vidSkal(3, []))).fas).toBe('borta');
});
