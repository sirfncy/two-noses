import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { HYLLA } from '../src/varldar/delar';
import { storbygget } from '../src/varldar/storbygget';
import { medKompis, mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(storbygget);
const skal = (n: number) => vidSkal(n, lostaFore(storbygget, n));
/** Pumpan rullar redan, med båda hundarna på. */
async function paPumpan(z: number, x = 0) {
  const v = await skapa(vidSkal(3, lostaFore(storbygget, storbygget.skalar.length - 1).filter((id) => id !== 'rullen')));
  v.hundar.forEach((h) => (h.ombord = 'rullen'));
  Object.assign(v.rull, { x, y: 0, z, rullar: true });
  return v;
}

test('två hundar klarar hela Storbygget, och byter roll i varje scen', async () => {
  const roller = new Map<string, Set<number>>(), tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => {
    const m = v.moment()?.id ?? 'slut';
    if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg);
    for (const q of v.maskiner) if (v.hundar.every((h) => h.ombord === q.m.id)) roller.set(q.m.id, (roller.get(q.m.id) ?? new Set()).add(q.kor));
  } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
  expect(['traktorn', 'lastaren', 'gravaren'].map((id) => roller.get(id)?.size)).toEqual([2, 2, 2]);
  // Vid pumpan byter de mellan maskinerna.
  expect(new Set(['gravaren2', 'lastaren2', 'traktorn2'].flatMap((id) => [...roller.get(id)!])).size).toBe(2);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam klarar ingen av öarna', async () => {
  for (const [n, slut] of [[0, -54], [1, -108], [2, -175], [3, -268]]) for (const bara of [0, 1] as const) {
    const r = await spela({ bara, sparat: skal(n), sekunder: 45 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut - 4, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  }
});
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = [await spela({ sekunder: 70 }), await spela({ sekunder: 70 })], bild = (v: Varld) => JSON.stringify([v.hundar, v.maskiner.map((q) => [q.x, q.z, q.vinkel, q.arm, q.del, q.f])]);
  expect(bild(a.v)).toBe(bild(b.v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.length).toBe(storbygget.skalar.length - 1);
  for (const s of spar) {
    const v = await skapa(s), p = storbygget.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(storbygget, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('bara en vattenskål per ö', () => {
  const oar = storbygget.block.filter((b) => b.typ === 'mark').map((b) => storbygget.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2).length);
  expect(oar).toEqual(oar.map(() => 1));
});
test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  for (const dator of [0, 1] as const) {
    const { v, langst } = await medKompis(storbygget, dator);
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
    expect(Math.max(...Object.values(langst))).toBeLessThan(60);
  }
}, 60000);
test('pumpan rullar ända fram till skogskanten', async () => {
  const v = await paPumpan(storbygget.rull!.hinder.at(-1)!.z + 26), k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * 40 && !v.klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(v.klar).toBe(true);
});

test('100 godisar, 25 i varje scen, och alla går att nå', () => {
  const g = storbygget.godis, b = storbygget;
  expect(g.length).toBe(100);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([25, 25, 25, 25]);
  expect(g.filter((q) => q.dold || q.under || q.jord).length).toBe(15);
  const fel: number[] = [], traktor = b.maskiner.find((m) => m.vatten)!, lera = b.rull!;
  g.forEach((q, i) => {
    // På lerfältet plockar pumpan upp det den rullar nära.
    if (q.z < -272 && q.z > -370) {
      if (Math.abs(q.x) > lera.bredd) fel.push(i);
      return;
    }
    if (q.plog && !traktor.delar.some((d) => d.gor === 'plog' && d.vag.some(([x, z]) => Math.hypot(x - q.x, z - q.z) < 5))) fel.push(i);
    const inuti = b.block.some((k) => { const [x0, x1, z0, z1] = kanterna(k); return k.typ !== 'mark' && k.typ !== 'hylla' && k.typ !== 'port' && q.x > x0 - 0.3 && q.x < x1 + 0.3 && q.z > z0 - 0.3 && q.z < z1 + 0.3 && q.y < k.topp && q.y > k.topp - k.h; });
    const iRunt = b.runda.some((k) => Math.hypot(k.x - q.x, k.z - q.z) < k.r + 0.2) || b.skalar.some((s) => Math.hypot(skalX(s) - q.x, s.z - q.z) < 1);
    const toppar = [
      ...b.block.filter((k) => (k.typ === 'mark' || k.typ === 'hylla') && Math.abs(q.x - k.x) <= k.b / 2 && Math.abs(q.z - k.z) <= k.d / 2).map((k) => k.topp),
      ...b.maskiner.flatMap((m) => (m.bro && Math.abs(q.x - m.bro.x) < m.bro.b / 2 && Math.abs(q.z - m.bro.z) < m.bro.d / 2 ? [m.bro.topp] : [])),
      ...b.blommor.filter((k) => Math.hypot(q.x - k.x, q.z - k.z) < k.r).map((k) => k.y),
    ];
    const topp = Math.max(...toppar);
    if (inuti || iRunt || !(q.y - topp > 0.3 && q.y - topp < 1.2)) fel.push(i);
  });
  expect(fel).toEqual([]);
  expect(HYLLA.length).toBe(2);
});
test('ramlar en i vid blommorna kommer båda ändå över', async () => {
  for (const i of [0, 1] as const) for (const pa of ['p1', 'p2', 'p3']) {
    const v = await skapa(vidSkal(2, lostaFore(storbygget, 3).filter((id) => id !== 'pumpblommorna'))), k = [new Kompis(true), new Kompis(true)], q = v.blomma(pa);
    v.blommor.forEach((b) => (b.kvar = 7));
    stall(v, i, 0.5, -231.6);
    stall(v, i ? 0 : 1, q.b.x, q.b.z, q.b.y);
    for (let n = 0; n < 60 * 40 && v.hundar.some((h) => h.z > -244.5); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect({ i, pa, over: v.hundar.every((h) => h.z < -244) }).toEqual({ i, pa, over: true });
  }
});
test('höbalen rullar igenom häcken i ett svep, var hundarna än börjar', async () => {
  for (const [a, b] of [[-3, 3], [-1, 5], [4, -6], [0, 0.9]]) {
    const v = await skapa(vidSkal(2, lostaFore(storbygget, 3).filter((id) => id !== 'balen'))), k = [new Kompis(true), new Kompis(true)];
    stall(v, 0, a, -188);
    stall(v, 1, b, -186.5);
    let n = 0;
    for (; n < 60 * 20 && !v.tung('balen').klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    expect({ a, b, klar: v.tung('balen').klar, snabbt: n < 60 * 8 }).toEqual({ a, b, klar: true, snabbt: true });
  }
});
test('gården ligger bredvid banan och aldrig där hundarna springer', () => {
  const g = storbygget.gard!, halv = storbygget.bredd / 2, rutor = [...g.hagar.map((h) => h.ruta), g.plan];
  for (const [x0, x1, z0, z1] of rutor) expect({ x0, x1, z0, z1, utanfor: x0 >= halv || x1 <= -halv }).toMatchObject({ utanfor: true });
  expect(Math.abs(g.pump[0])).toBeGreaterThan(halv + 0.5);
  expect(Math.abs(g.ladugard[0])).toBeGreaterThan(halv + 6);
  for (const [i, a] of g.hagar.entries()) for (const c of g.hagar.slice(i + 1)) expect(a.ruta[2] > c.ruta[3] || c.ruta[2] > a.ruta[3] || a.ruta[0] > c.ruta[1] || c.ruta[0] > a.ruta[1]).toBe(true);
});
test('jordhögar och pölar ligger aldrig i vägen för ett pussel', () => {
  const b = storbygget, platser = [...b.godis.filter((g) => g.jord).map((g) => ({ x: g.x, z: g.z, r: 2 })), ...b.hyss.filter((h) => h.typ === 'pol')];
  // Vid en maskin betyder knappen att starta den eller koppla på redskapet.
  const viktigt = [...b.blommor.map((q) => [q, 1.5]), ...b.tunga.map((q) => [q, 1.5]), ...b.portar.map((p) => [p.knapp, 1.5]), ...b.maskiner.map((q) => [q, 2.5]), [b.sak!, 1.5]] as [{ x: number; z: number }, number][];
  for (const p of platser) for (const [q, luft] of viktigt) expect({ p, q: [q.x, q.z], ok: Math.hypot(p.x - q.x, p.z - q.z) - p.r > luft }).toMatchObject({ ok: true });
});

/** Båda ombord på den första traktorn. */
async function ombord(n = 0) {
  const v = await skapa(skal(n)), k = [new Kompis(true), new Kompis(true)];
  const q = v.maskiner[n];
  for (let i = 0; i < 60 * 30 && !(q.igang && v.hundar.every((h) => h.ombord === q.m.id && h.y > 1)); i++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
  return { v, q };
}
const styr = (v: Varld, kor: 0 | 1, a: Partial<Styrning>, b: Partial<Styrning>, sek: number) => {
  for (let n = 0; n < sek * 60; n++) { const s = [{ ...STILLA, ...(kor ? b : a) }, { ...STILLA, ...(kor ? a : b) }]; v.steg([s[0], s[1]]); }
};
test('motorn behöver skallet och redskapet klibbet, och utan båda går det inte att hoppa upp', async () => {
  for (const forst of [0, 1] as const) {
    const v = await skapa(), q = v.maskiner[0], andra = forst ? 0 : 1;
    const steg = (i: number, s: Styrning) => { const a = [STILLA, STILLA]; a[i] = s; v.steg([a[0], a[1]]); };
    for (let n = 0; n < 200; n++) steg(forst, mot(v, forst, 0, -8.5));
    expect(v.hundar[forst].ombord).toBe('');
    steg(forst, { ...STILLA, formaga: 1 });
    expect([q.igang, q.kopplad]).toEqual([forst === v.med('skall'), forst === v.med('klibb')]);
    for (let n = 0; n < 200; n++) steg(andra, mot(v, andra, 3, -6));
    steg(andra, { ...STILLA, formaga: 1 });
    expect([q.igang, q.kopplad]).toEqual([true, true]);
    for (let n = 0; n < 90; n++) steg(forst, mot(v, forst, q.x, q.z));
    expect(v.hundar[forst].ombord).toBe('traktorn');
    // Ensam kan den inte köra, men den kommer av med hoppknappen.
    const { x, z } = q;
    for (let n = 0; n < 60; n++) steg(forst, { ...STILLA, z: -1 });
    expect([q.x, q.z]).toEqual([x, z]);
    steg(forst, { ...STILLA, hopp: 1 });
    for (let n = 0; n < 45; n++) steg(forst, STILLA);
    expect(v.hundar[forst]).toMatchObject({ ombord: '', paMarken: true });
  }
});
test('traktorn väntar när plogen är i fel läge, och fortsätter så fort den är rätt', async () => {
  const { v, q } = await ombord();
  const till = () => { const [x, z] = q.mal().dit, l = Math.hypot(x - q.x, z - q.z) || 1; return { x: (x - q.x) / l, z: (z - q.z) / l }; };
  for (let n = 0; n < 60 * 8; n++) styr(v, q.kor, till(), {}, 1 / 60);
  expect({ f: q.f, stannar: Math.hypot(q.x + 9, q.z + 19) < 2.6 }).toMatchObject({ f: 0, stannar: true });
  expect(v.handelser.filter((h) => h.typ === 'nekad').length).toBe(1);
  for (let n = 0; n < 60 * 3; n++) styr(v, q.kor, till(), { z: n < 5 ? 1 : 0 }, 1 / 60);
  expect(q.f).toBeGreaterThan(5);
});
test('vattnet rinner efter plogen och lyfter flotten', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], q = v.maskiner[0];
  let langst = 0, plums = 0;
  for (let n = 0; n < 60 * 60 && q.dike < 1; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (q.nu) langst = Math.max(langst, q.vatten - (q.vagar.slice(0, q.del).reduce((s, p) => s + (p?.langd ?? 0), 0) + q.f));
    plums += v.handelser.filter((h) => h.typ === 'plums').length;
  }
  // Vattnet springer aldrig om plogen, och ingen ramlar i medan diket fylls.
  expect({ dike: q.dike, langst: langst <= 0, plums }).toEqual({ dike: 1, langst: true, plums: 0 });
});
test('hjullastaren hämtar tre lass och diket blir en bro', async () => {
  const lass: string[] = [];
  const r = await spela({ sparat: skal(1), till: (v) => v.maskin('lastaren').klar, varje: (v) => { for (const h of v.handelser.splice(0)) if (h.typ === 'lass' || h.typ === 'tipp' || h.typ === 'byt') lass.push(h.typ); } });
  expect(lass).toEqual(['lass', 'tipp', 'byt', 'lass', 'tipp', 'byt', 'lass', 'tipp']);
  expect(r.tid).toBeLessThan(60);
});
test('pumpan rullar snabbast när båda springer, och går rakast när de styr åt samma håll', async () => {
  const fart = async (a: Partial<Styrning>, b: Partial<Styrning>) => {
    const v = await paPumpan(-272.5);
    styr(v, 0, a, b, 1.8);
    return { fart: v.rull.fart, x: v.rull.x };
  };
  const [ingen, en, bada] = [await fart({}, {}), await fart({ z: -1 }, {}), await fart({ z: -1 }, { z: -1 })];
  expect([ingen.fart, en.fart, bada.fart].map((f) => +f.toFixed(1))).toEqual(INST.rull.fart);
  const [ihop, emot] = [await fart({ x: 1 }, { x: 1 }), await fart({ x: 1 }, { x: -1 })];
  expect(ihop.x).toBeGreaterThan(3);
  expect(Math.abs(emot.x)).toBeLessThan(0.01);
});
test('pumpan stannar vid höbalarna, men ingen kan fastna', async () => {
  const forst = storbygget.rull!.hinder[1], v = await paPumpan(forst.z + 12, 6);
  styr(v, 0, { z: -1 }, { z: -1 }, 4);
  expect(v.rull.fastnat).toBeGreaterThan(0.5);
  expect(v.rull.z).toBeGreaterThan(forst.z);
  styr(v, 0, { z: -1 }, { z: -1 }, INST.rull.hjalpEfter + 7);
  expect(v.rull.z).toBeLessThan(forst.z - 3);
});
