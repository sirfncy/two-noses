import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { Kompis } from '../src/regler/kompis';
import { HAL, HUNGRIG, KORT, KORTPLATS, LADAN, MATTAN, OSTEN, paMattan, VECK } from '../src/regler/kontor/musen';
import { kontoret as laget } from '../src/regler/kontoret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { kontoret } from '../src/varldar/kontoret';
import { medKompis, mot, spelare, stall } from './spela';

/** Musen som snor passerkortet: in i blomlådan, in under mattan och till sist ett byte mot en ostbit. */
const { skapa, vidSkal } = spelare(kontoret), DT = INST.steg, HUND = [0, 1] as const, FORE = ['svangdorren'];
const KLICK: Styrning = { ...STILLA, formaga: 1 }, HALL: Styrning = { ...STILLA, hallerFormaga: true };
type S = Styrning | (() => Styrning);
/** Den lilla är hund 0 och den stora hund 1. */
const kor = (v: Varld, sek: number, e: S = STILLA, k: S = STILLA, till = () => false) => { let t = 0; for (; t < sek && !till(); t += DT) v.steg([typeof e === 'function' ? e() : e, typeof k === 'function' ? k() : k]); return t; };
const borja = async () => { const v = await skapa(vidSkal(0, FORE)), q = laget(v).mus; v.auto[0] = v.auto[1] = false; stall(v, 0, -1, -18), stall(v, 1, 1.5, -18); return { v, q }; };
/** Musen har snott kortet och är inne i lådan. */
const iLadan = async () => { const r = await borja(); stall(r.v, 0, -2, -24), stall(r.v, 1, 0, -22); kor(r.v, 6, () => mot(r.v, 0, KORT.x, KORT.z), STILLA, () => r.q.del === 1); return r; };
/** Datorhundarna spelar tills det har gått så långt. */
const tills = (v: Varld, klart: () => boolean, sek = 40) => { const k = [new Kompis(true), new Kompis(true)]; return kor(v, sek, () => k[0].las(v, 0), () => k[1].las(v, 1), klart); };
const inaldre = async () => { const r = await borja(); tills(r.v, () => r.q.del === 2 && r.q.lage === 'under'); return r; };

test('musen tar kortet mitt framför nosen på dem, varifrån de än kommer', async () => {
  for (const i of HUND) for (const [x, z] of [[0, -16], [-9, -18], [6, -28], [-2, -34], [-6.4, -20]] as const) {
    const { v, q } = await borja();
    stall(v, i ? 0 : 1, 2, -16), stall(v, i, x, z);
    let narmast = 99;
    const gar = () => mot(v, i, KORT.x, KORT.z), tid = kor(v, 6, i ? STILLA : gar, i ? gar : STILLA, () => (!q.bar && (narmast = Math.min(narmast, Math.hypot(v.hundar[i].x - KORT.x, v.hundar[i].z - KORT.z))), q.del === 1));
    expect({ i, x, z, del: q.del, snabbt: tid < 4, hann: narmast < v.typer[i].kropp.radie + 0.3, bar: laget(v).kort.bar }).toEqual({ i, x, z, del: 1, snabbt: true, hann: false, bar: -1 });
  }
});
test('i lådan retas den så länge det andra hålet är öppet, hur länge den lilla än jagar', async () => {
  const { v, q } = await iLadan(), k = new Kompis(true);
  stall(v, 1, 0, -28);
  let retas = 0, forr = '';
  // Den lilla springer in genom det ena hålet och ut genom det andra, om och om igen.
  kor(v, 30, () => {
    if (q.lage === 'retas' && forr !== 'retas') retas++;
    forr = q.lage;
    const h = v.hundar[0], n = Math.abs(h.x - HAL[0]) < Math.abs(h.x - HAL[1]) ? 0 : 1;
    if (q.inne) return { ...STILLA, x: Math.sign(q.x - h.x) };
    return Math.abs(h.x - HAL[n]) < 0.4 && h.z < LADAN.fram + 1.2 ? { ...STILLA, z: -1 } : mot(v, 0, HAL[n], LADAN.fram + 0.8);
  });
  expect({ del: q.del, retades: retas > 2 }).toEqual({ del: 1, retades: true });
  // Den stora ensam får bara plats med nosen.
  stall(v, 0, 0, -28), kor(v, 1);
  let langst = 0;
  kor(v, 15, STILLA, () => ((langst = Math.min(langst, v.hundar[1].z)), { ...k.las(v, 1), z: -1 }));
  expect({ del: q.del, inne: langst < LADAN.fram }).toEqual({ del: 1, inne: false });
});
test('sitter den stora för det andra hålet är den fast, och då är vägen upp genom bladen', async () => {
  for (const n of [0, 1] as const) {
    const { v, q } = await iLadan();
    stall(v, 1, HAL[n], LADAN.fram + 0.95), stall(v, 0, HAL[1 - n], LADAN.fram + 0.9);
    kor(v, 0.5, STILLA, HALL);
    expect({ n, plugg: q.plugg, bak: Math.cos(v.hundar[1].vinkel) > 0.98 }).toEqual({ n, plugg: n, bak: true });
    const tid = kor(v, 6, () => (q.inne ? { ...STILLA, x: n ? 1 : -1 } : { ...STILLA, z: -1 }), HALL, () => q.del === 2);
    expect({ n, del: q.del, tid: tid < 3.5 }).toEqual({ n, del: 2, tid: true });
    // Den lilla följer med upp och landar framför lådan, inte i den.
    kor(v, 1.5);
    const h = v.hundar[0];
    expect({ n, golv: Math.abs(h.y) < 0.1, framfor: h.z > LADAN.fram + 0.5, smyg: h.smyg }).toEqual({ n, golv: true, framfor: true, smyg: 0 });
  }
  // Släpper hon är hålet öppet igen, och då smiter den ut där.
  const { v, q } = await iLadan();
  stall(v, 1, HAL[1], LADAN.fram + 0.95), stall(v, 0, HAL[0], LADAN.fram + 0.9);
  kor(v, 0.5, STILLA, HALL), kor(v, 0.4, { ...STILLA, z: -1 }, HALL);
  kor(v, 3, { ...STILLA, x: 1 }, STILLA, () => q.lage === 'retas');
  expect({ del: q.del, lage: q.lage, missar: q.missar }).toEqual({ del: 1, lage: 'retas', missar: 1 });
});
test('sitter den stora för fel hål när den lilla redan är inne kommer de fram ändå', async () => {
  // Den lilla är mellan den stora och musen, och då är vägen ut fri för musen. En hund jagar bara på inne i lådan, den andra är datorns.
  for (const dator of [false, true]) for (const n of [0, 1] as const) {
    const { v, q } = await iLadan(), k = new Kompis(true);
    stall(v, 1, 0, -28), stall(v, 0, HAL[n], LADAN.fram + 0.9);
    kor(v, 2, { ...STILLA, z: -1 }, STILLA, () => q.inne);
    stall(v, 1, HAL[n], LADAN.fram + 0.95);
    const tid = kor(v, 40, () => (dator ? k.las(v, 0) : { ...STILLA, x: Math.sign(q.x - v.hundar[0].x) }), HALL, () => q.del === 2);
    expect({ dator, n, inne: q.del, tid: tid < (dator ? 12 : 25) }).toEqual({ dator, n, inne: 2, tid: true });
  }
});
test('under mattan flyr den från den lilla, och bara den stora kan stänga ett veck', async () => {
  // Ensam under mattan jagar den lilla runt, runt.
  const a = await inaldre(), k = new Kompis(true);
  stall(a.v, 1, 0, -20);
  kor(a.v, 25, () => k.las(a.v, 0));
  expect({ del: a.q.del, missar: a.q.missar > 1 }).toEqual({ del: 2, missar: true });
  // Ensam uppe på mattan kommer den stora ingen vart: musen ligger kvar och skrattar.
  const b = await inaldre(), kb = new Kompis(true);
  stall(b.v, 0, 0, -20);
  kor(b.v, 20, STILLA, () => kb.las(b.v, 1));
  expect({ del: b.q.del, missar: b.q.missar }).toEqual({ del: 2, missar: 0 });
});
test('första stoppet studsar den iväg från, och vid det andra är den fast', async () => {
  const { v, q } = await inaldre(), k = [new Kompis(true), new Kompis(true)];
  q.missar = 0;
  const vid: number[] = [];
  let forr = 0;
  kor(v, 25, () => k[0].las(v, 0), () => { if (q.stotar !== forr && q.stotar) vid.push(q.veck); forr = q.stotar; return k[1].las(v, 1); }, () => q.del === 3);
  expect({ del: q.del, stopp: vid.length, olika: new Set(vid).size > 1 }).toMatchObject({ del: 3, olika: true });
  expect(vid.length).toBeGreaterThan(1);
  // Efter två missar i rad räcker det med ett stopp, och musen är långsammare.
  const w = await inaldre(), kw = [new Kompis(true), new Kompis(true)];
  w.q.missar = 2;
  let stopp = 0;
  kor(w.v, 25, () => kw[0].las(w.v, 0), () => ((stopp = Math.max(stopp, w.q.stotar)), kw[1].las(w.v, 1)), () => w.q.del === 3);
  expect({ del: w.q.del, stopp }).toEqual({ del: 3, stopp: 1 });
});
test('osten: bara den stora orkar lyfta kupan, och bara den lilla kan ta kortet', async () => {
  const { v, q } = await borja();
  tills(v, () => q.lage === 'hungrig');
  expect(q.del).toBe(3);
  const [x, z] = [OSTEN.x - 0.1, OSTEN.z + 2.1];
  stall(v, 1, 4, -24), stall(v, 0, x, z), kor(v, 1.5, HALL), v.steg([KLICK, STILLA]), kor(v, 0.5);
  expect({ del: q.del, lyft: q.lyft }).toEqual({ del: 3, lyft: 0 });
  stall(v, 0, 4, -26), stall(v, 1, x, z);
  let hogst = 0;
  kor(v, 2.5, STILLA, () => ((hogst = Math.max(hogst, q.lyft)), HALL), () => q.del === 4);
  expect({ del: q.del, hogst }).toEqual({ del: 4, hogst: 1 });
  kor(v, 0.5);
  stall(v, 1, ...KORTPLATS), kor(v, 0.2), v.steg([STILLA, KLICK]), kor(v, 0.3);
  expect(laget(v).kort.bar).toBe(-1);
  stall(v, 1, 3, -26), stall(v, 0, ...KORTPLATS), kor(v, 0.2), v.steg([KLICK, STILLA]), kor(v, 0.3);
  expect({ bar: laget(v).kort.bar, del: q.del }).toEqual({ bar: 0, del: 5 });
});
test('ingen kan fastna i lådan eller under mattan', async () => {
  // Den lilla kryper ut var han än är i lådan, även om vännen sitter framför det ena hålet.
  for (const plugg of [-1, 0, 1]) for (const x of [HAL[0], -11, -9.6, -8.2, HAL[1]]) {
    const { v, q } = await iLadan(), h = v.hundar[0];
    if (plugg < 0) stall(v, 1, 5, -22); else stall(v, 1, HAL[plugg], LADAN.fram + 0.95);
    stall(v, 0, HAL[plugg === 0 ? 1 : 0], LADAN.fram + 0.9);
    kor(v, 0.5, { ...STILLA, z: -1 }, HALL);
    if (q.inne) h.x = x;
    const n = plugg === 0 ? 1 : 0;
    const tid = kor(v, 8, () => (q.inne ? (Math.abs(h.x - HAL[n]) > 0.3 ? { ...STILLA, x: Math.sign(HAL[n] - h.x) } : { ...STILLA, z: 1 }) : { ...STILLA, z: 1 }), HALL, () => !q.inne && h.z > LADAN.fram + 1);
    expect({ plugg, x, ute: h.z > LADAN.fram + 0.9, snabbt: tid < 5 }).toEqual({ plugg, x, ute: true, snabbt: true });
  }
  // Och under mattan räcker det att hålla spaken åt ett håll.
  for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
    const { v, q } = await inaldre();
    stall(v, 1, 9, -24), stall(v, 0, MATTAN.x, MATTAN.z), kor(v, 0.1);
    expect(q.under).toBe(true);
    kor(v, 3, { ...STILLA, x, z }, STILLA, () => !q.under);
    expect({ x, z, under: q.under, pa: paMattan(v.hundar[0]), smyg: v.hundar[0].smyg }).toEqual({ x, z, under: false, pa: false, smyg: 0 });
  }
});
test('lådan och ostkupan är täta, och musens platser ligger fritt', async () => {
  const { v, q } = await iLadan();
  // Ingen kommer in i lådan där det inte finns något hål, och den stora inte ens där.
  for (const i of HUND) for (const x of [-12.6, -10.6, -9.2, -8.1, -6]) {
    stall(v, i, x, LADAN.fram + 1.6), stall(v, i ? 0 : 1, -1, -29);
    const fram: Styrning = { ...STILLA, z: -1, hopp: 0 };
    kor(v, 1.2, i ? STILLA : fram, i ? fram : STILLA);
    expect({ i, x, inne: q.inne, utanfor: v.hundar[i].z > LADAN.fram + v.typer[i].kropp.radie - 0.08 }).toEqual({ i, x, inne: false, utanfor: true });
  }
  for (const i of HUND) for (let a = 0; a < 8; a++) {
    const [dx, dz] = [Math.sin((a * Math.PI) / 4), Math.cos((a * Math.PI) / 4)];
    stall(v, i, OSTEN.x + dx * 2.2, OSTEN.z + dz * 2.2), stall(v, i ? 0 : 1, -1, -29);
    let narmast = 9;
    const in_ = () => ((narmast = Math.min(narmast, Math.hypot(v.hundar[i].x - OSTEN.x, v.hundar[i].z - OSTEN.z))), { ...STILLA, x: -dx, z: -dz });
    kor(v, 0.8, i ? STILLA : in_, i ? in_ : STILLA);
    expect({ i, a, utanfor: narmast > OSTEN.r }).toEqual({ i, a, utanfor: true });
  }
  for (const [x, z] of [HUNGRIG, KORTPLATS, ...VECK]) expect(Math.hypot(x - OSTEN.x, z - OSTEN.z)).toBeGreaterThan(1.1);
});
test('datorns hund kan båda rollerna och väntar in spelaren', async () => {
  for (const dator of HUND) {
    const { v, langst } = await medKompis(kontoret, dator, 45);
    expect({ dator, klar: v.egna.losta!().includes('sparrarna') }).toEqual({ dator, klar: true });
    expect(langst.sparrarna ?? 0).toBeLessThan(26);
  }
  // Står spelaren bara och tittar gör den inget av det som är spelarens.
  for (const dator of HUND) {
    const { v, q } = await iLadan(), ai = new Kompis();
    stall(v, dator ? 0 : 1, -4, -36);
    kor(v, 15, dator ? STILLA : () => ai.las(v, 0), dator ? () => ai.las(v, 1) : STILLA);
    expect({ dator, del: q.del }).toEqual({ dator, del: 1 });
  }
});
test('hämtas den lilla av en bubbla inifrån lådan är han inte kvar där', async () => {
  const { v, q } = await iLadan(), h = v.hundar[0];
  stall(v, 0, HAL[0], LADAN.fram + 0.9), stall(v, 1, -3, -36);
  kor(v, 0.6, { ...STILLA, z: -1 });
  expect(q.inne).toBe(true);
  h.bubbla = 1;
  kor(v, 4, STILLA, STILLA, () => !h.bubbla);
  kor(v, 0.5);
  expect({ inne: q.inne, smyg: h.smyg, fri: h.z > LADAN.fram }).toEqual({ inne: false, smyg: 0, fri: true });
});
test('vad de än hittar på med musen går det att klara efteråt', async () => {
  let fro = 77;
  const r = () => { fro = (fro * 1103515245 + 12345) % 2147483648; return fro / 2147483648; };
  for (let n = 0; n < 6; n++) {
    const { v, q } = await borja(), s: Styrning[] = [{ ...STILLA }, { ...STILLA }];
    kor(v, 45, ...(HUND.map((i) => () => {
      const h = v.hundar[i];
      if (r() < 0.05) { const m = r(), [x, z] = m < 0.3 ? [q.x, q.z] : m < 0.6 ? [HAL[+(r() < 0.5)], LADAN.fram] : [MATTAN.x + (r() - 0.5) * 9, MATTAN.z + (r() - 0.5) * 6], d = Math.hypot(x - h.x, z - h.z) || 1; Object.assign(s[i], { x: (x - h.x) / d, z: (z - h.z) / d }); }
      s[i] = { ...s[i], hopp: r() < 0.01 ? 1 : 0, formaga: r() < 0.03 ? 1 : 0, hallerFormaga: r() < 0.03 ? !s[i].hallerFormaga : s[i].hallerFormaga };
      return s[i];
    }) as [() => Styrning, () => Styrning]));
    const tid = tills(v, () => v.egna.losta!().includes('sparrarna'), 45);
    expect({ n, klar: v.egna.losta!().includes('sparrarna'), snabbt: tid < 40 }).toEqual({ n, klar: true, snabbt: true });
  }
});
test('blir en hund kvar utanför svängdörren när vännen har sprungit långt in hämtas den', async () => {
  for (const i of HUND) {
    const { v } = await borja();
    stall(v, i, -3, -12.2), stall(v, i ? 0 : 1, -3, -32);
    const tid = kor(v, 12, STILLA, STILLA, () => v.hundar[i].z < -20 && !v.hundar[i].bubbla);
    expect({ i, inne: v.hundar[i].z < -20, snabbt: tid < 8 }).toEqual({ i, inne: true, snabbt: true });
  }
});
