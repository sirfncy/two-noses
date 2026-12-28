import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { LADA, type MaskinLage } from '../src/regler/maskiner';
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

test('två hundar klarar hela kapitlet, och båda får köra', async () => {
  const roller = new Map<string, Set<number>>(), tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => {
    const m = v.moment()?.id ?? 'slut';
    if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg);
    for (const q of v.maskiner) if (v.hundar.every((h) => h.ombord === q.m.id)) roller.set(q.m.id, (roller.get(q.m.id) ?? new Set()).add(q.kor));
  } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
  // Den stora kör traktorn och den lilla lastaren hela vägen, och på grävmaskinen byter de plats.
  const [liten, stor] = [r.v.med('skall'), r.v.med('klibb')];
  expect(['traktorn', 'lastaren', 'gravaren'].map((id) => [...roller.get(id)!].sort())).toEqual([[stor], [liten], [0, 1]]);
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
});
test('pumpan sitter djupt i jorden tills traktorn drar, och rullar först när grävmaskinen slår till', async () => {
  const b = storbygget.rull!, spar = { grop: 0, dragen: 1, small: 0, sidled: 0, innan: 0 };
  await spela({ sparat: skal(3), sekunder: 120, till: (v) => v.rull.rullar && v.rull.z < b.hinder[0].z - b.r + 0.3, varje: (v) => {
    const q = v.rull, traktor = v.maskin(b.efter);
    // Grävmaskinen och hjullastaren tar bara bort jord. Pumpan ligger kvar där den ligger.
    if (!traktor.igang) spar.grop = Math.max(spar.grop, q.y / b.r + 1.36);
    if (traktor.klar && !q.rullar) (spar.dragen = Math.min(spar.dragen, 1 + q.y)), (spar.innan = Math.max(spar.innan, Math.abs(q.z - b.z)));
    for (const h of v.handelser.splice(0)) if (h.typ === 'small') spar.small++, expect(q.rullar).toBe(true);
    // Rakt fram ut ur pumplandet.
    if (q.rullar) spar.sidled = Math.max(spar.sidled, Math.abs(q.x - b.x));
  } });
  expect(spar).toEqual({ grop: expect.closeTo(0), dragen: 1, small: 1, innan: 0, sidled: expect.closeTo(0, 0) });
});
test('pumpan kör in i trädet och går itu, och först sedan hittar de stöveln', async () => {
  const hande: string[] = [], v = await paPumpan(-366), k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * 60 && !v.klar; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    for (const h of v.handelser.splice(0)) if (['spricker', 'sak', 'yl'].includes(h.typ)) hande.push(h.typ);
  }
  expect([v.klar, hande]).toEqual([true, ['spricker', 'sak', 'yl']]);
  expect(Math.hypot(v.rull.x - storbygget.rull!.vila[0], v.rull.z - storbygget.rull!.vila[1])).toBeLessThan(0.1);
  // Stöveln står fritt, bredvid pumpans väg.
  const { x, z } = storbygget.sak!;
  expect(Math.abs(x)).toBeGreaterThan(5);
  expect(z).toBeLessThan(storbygget.rull!.slut);
});
test('inga ben ligger under maskinerna, och inga grodor bor på åkern', async () => {
  const v = await skapa();
  expect(storbygget.hyss.filter((h) => h.typ === 'groda')).toEqual([]);
  for (const q of v.maskiner) for (const [mx, mz, vinkel] of [[q.m.x, q.m.z, q.m.vinkel], q.m.slut ?? [q.m.x, q.m.z, q.m.vinkel]]) {
    const [fram, bak, halv] = LADA[q.m.typ], s = Math.sin(vinkel), c = Math.cos(vinkel);
    for (const [n, g] of storbygget.godis.entries()) {
      const dx = g.x - mx, dz = g.z - mz, langs = dx * s + dz * c, tvars = dx * c - dz * s;
      // Det som maskinen själv plockar på vägen och det i jordhögar räknas inte.
      expect({ id: q.m.id, n, under: !g.jord && langs > -bak && langs < fram && Math.abs(tvars) < halv && Math.abs(g.y) < 2 }).toEqual({ id: q.m.id, n, under: false });
    }
  }
});
test('pumpan rullar ända fram till skogskanten', async () => {
  const v = await paPumpan(storbygget.rull!.hinder.at(-1)!.z + 26), k = [new Kompis(true), new Kompis(true)];
  for (let n = 0; n < 60 * 40 && !v.klar; n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
  expect(v.klar).toBe(true);
});

test('85 godisar, lika många i varje scen, och alla går att nå', () => {
  const g = storbygget.godis, b = storbygget;
  expect(g.length).toBe(85);
  expect([0, 1, 2, 3].map((s) => g.filter((q) => q.scen === s).length)).toEqual([21, 21, 21, 22]);
  expect(g.filter((q) => q.under || q.jord).length).toBe(6);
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
test('datorns hund som står på vännens rygg plumsar inte i när vännen hoppar till nästa blomma', async () => {
  const FRAM: Styrning = { ...STILLA, z: -1 };
  for (const i of [0, 1] as const) {
    const van = i ? 0 : 1, v = await skapa(vidSkal(2, lostaFore(storbygget, 3).filter((id) => id !== 'pumpblommorna'))), q = v.blomma('p2').b;
    v.auto[i] = true;
    v.auto[van] = false;
    stall(v, van, q.x, q.z - 0.4, q.y);
    stall(v, i, q.x, q.z - 0.3, q.y + v.typer[van].kropp.hojd + 0.05);
    for (let n = 0; n < 100 && v.hundar[i].z > -240.5; n++) {
      v.blommor.forEach((b) => (b.kvar = 7));
      const s = [STILLA, STILLA];
      (s[van] = { ...FRAM, hopp: n === 12 ? 1 : 0 }), (s[i] = n > 8 ? FRAM : STILLA);
      if (n < 12) s[van] = STILLA;
      v.steg(s as [Styrning, Styrning]);
      expect({ i, n, bubbla: v.hundar[i].bubbla > 0, y: v.hundar[i].y > -0.3 }).toEqual({ i, n, bubbla: false, y: true });
    }
    expect(v.hundar[i].z).toBeLessThan(-240);
  }
});
test('höbalen rullar igenom häcken i ett svep, var hundarna än börjar', async () => {
  for (const [a, b] of [[-3, 3], [-1, 5], [4, -6], [0, 0.9]]) {
    const v = await skapa(vidSkal(2, lostaFore(storbygget, 3).filter((id) => id !== 'balen'))), k = [new Kompis(true), new Kompis(true)];
    stall(v, 0, a, -188);
    stall(v, 1, b, -186.5);
    let n = 0;
    // Den som knuffar håller sig på sin plats. Förr gled de av den runda formen och vände fram och tillbaka tio gånger i sekunden.
    const forr = [0, 0], byten = [0, 0];
    for (; n < 60 * 20 && !v.tung('balen').klar; n++) {
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as const;
      v.steg([s[0], s[1]]);
      if (v.tung('balen').f > 0) s.forEach(({ z }, i) => { if (Math.sign(z) === -forr[i]) byten[i]++; forr[i] = Math.sign(z) || forr[i]; });
    }
    expect({ a, b, klar: v.tung('balen').klar, snabbt: n < 60 * 8 }).toEqual({ a, b, klar: true, snabbt: true });
    expect(Math.max(...byten), `${a} ${b}: ${byten}`).toBeLessThan(4);
  }
});
test('gården ligger bredvid banan och aldrig där hundarna springer', () => {
  const g = storbygget.gard!, halv = storbygget.bredd / 2, rutor = [...g.hagar.map((h) => h.ruta), g.plan];
  for (const [x0, x1, z0, z1] of rutor) expect({ x0, x1, z0, z1, utanfor: x0 >= halv || x1 <= -halv }).toMatchObject({ utanfor: true });
  expect(Math.abs(g.pump[0])).toBeGreaterThan(halv + 0.5);
  expect(Math.abs(g.ladugard[0])).toBeGreaterThan(halv + 6);
  for (const [i, a] of g.hagar.entries()) for (const c of g.hagar.slice(i + 1)) expect(a.ruta[2] > c.ruta[3] || c.ruta[2] > a.ruta[3] || a.ruta[0] > c.ruta[1] || c.ruta[0] > a.ruta[1]).toBe(true);
});
test('hagarnas staket går aldrig in i jordvallen', () => {
  const vallar = storbygget.block.filter((b) => b.typ === 'mur' && b.h > 5 && !b.staket);
  expect(vallar.length).toBeGreaterThan(0);
  for (const { ruta: [, , z0, z1] } of storbygget.gard!.hagar) for (const b of vallar) expect(z0 > b.z + b.d / 2 || z1 < b.z - b.d / 2, `${z0} till ${z1} mot vallen vid ${b.z}`).toBe(true);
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
test('hundarna hoppar upp med knappen, och maskinen startar först när båda sitter där', async () => {
  for (const forst of [0, 1] as const) {
    const v = await skapa(), q = v.maskiner[0], andra = forst ? 0 : 1;
    const steg = (i: number, s: Styrning) => { const a = [STILLA, STILLA]; a[i] = s; v.steg([a[0], a[1]]); };
    const fram = (i: 0 | 1) => { for (let n = 0; n < 200; n++) steg(i, mot(v, i, ...q.uppstig(i))); };
    fram(forst);
    // Att stå vid den räcker inte, det är knappen som gör det. Då skäller ingen.
    expect([v.hundar[forst].ombord, v.handling(forst)]).toEqual(['', { typ: 'stigpa', id: 'traktorn' }]);
    steg(forst, { ...STILLA, formaga: 1 });
    expect([v.hundar[forst].ombord, v.hundar[forst].antalFormaga]).toEqual(['traktorn', 0]);
    // Ensam kan den inte köra, men den kommer av med hoppknappen.
    const { x, z } = q;
    for (let n = 0; n < 60; n++) steg(forst, { ...STILLA, z: -1 });
    expect([q.x, q.z, q.igang]).toEqual([x, z, false]);
    steg(forst, { ...STILLA, hopp: 1 });
    for (let n = 0; n < 45; n++) steg(forst, STILLA);
    expect(v.hundar[forst]).toMatchObject({ ombord: '', paMarken: true });
    for (const i of [forst, andra] as const) {
      fram(i);
      steg(i, { ...STILLA, formaga: 1 });
    }
    for (let n = 0; n < 60; n++) steg(forst, STILLA);
    expect(q.igang).toBe(true);
  }
});
test('platserna att hoppa upp från ligger på fri mark, och knappen fungerar där vid varje maskin', async () => {
  const v = await skapa(), b = storbygget, halv = b.bredd / 2;
  for (const q of v.maskiner) for (const i of [0, 1] as const) {
    const [x, z] = q.uppstig(i), r = v.typer[i].kropp.radie, fel: string[] = [];
    if (!b.block.some((k) => k.typ === 'mark' && z < k.z + k.d / 2 - 0.8 && z > k.z - k.d / 2 + 0.8) || Math.abs(x) > halv - 0.8) fel.push('inte på marken');
    for (const k of b.block) if (k.typ !== 'mark') { const [x0, x1, z0, z1] = kanterna(k); if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) fel.push(k.typ); }
    for (const k of b.runda) if (Math.hypot(k.x - x, k.z - z) < k.r + r) fel.push('runt');
    for (const m of v.maskiner) if (m.kropp().some(([kx, kz, kr]) => Math.hypot(kx - x, kz - z) < kr + r)) fel.push(m.m.id);
    // Hundarna får aldrig samma plats.
    if (Math.hypot(x - q.uppstig(i ? 0 : 1)[0], z - q.uppstig(i ? 0 : 1)[1]) < 1.8) fel.push('för tätt');
    expect({ id: q.m.id, i, fel }).toEqual({ id: q.m.id, i, fel: [] });
  }
});
/** Spaken rakt mot målet, som pilarna visar. */
const motMalet = (q: MaskinLage) => { const [x, z] = q.mal().dit, l = Math.hypot(x - q.x, z - q.z) || 1; return { x: (x - q.x) / l, z: (z - q.z) / l }; };
test('traktorn väntar tills plogen är nere, och plöjer sedan hela vägen', async () => {
  const { v, q } = await ombord();
  const f0 = q.f;
  for (let n = 0; n < 60 * 4; n++) styr(v, q.kor, motMalet(q), {}, 1 / 60);
  expect(q.f - f0).toBeLessThan(0.1);
  expect(v.handelser.filter((h) => h.typ === 'nekad').length).toBe(1);
  let sekunder = 0;
  for (; sekunder < 40 && !q.klar; sekunder += 1 / 60) styr(v, q.kor, motMalet(q), { z: q.mal().nere && !q.nere ? 1 : 0 }, 1 / 60);
  // Ingen behöver köra tillbaka. Vid stenarna i spåret sänker den lilla plogen igen, annars är det bara att köra.
  expect(q.klar).toBe(true);
  expect(sekunder).toBeLessThan(24);
});
test('plogen studsar upp av stenarna i spåret, så att den lilla har något att göra hela vägen', async () => {
  const { v, q } = await ombord(), tryck: number[] = [];
  let t = 0, seg = 0, stod = 0;
  // En människa vid plogen: ser att den är uppe och trycker en halv sekund senare.
  for (; t < 60 && !q.klar; t += 1 / 60) {
    seg = q.mal().nere && !q.nere ? seg + 1 / 60 : 0;
    if (seg > 0.5) (tryck.push(t), (seg = 0));
    styr(v, q.kor, motMalet(q), { formaga: tryck.at(-1) === t ? 1 : 0 }, 1 / 60);
    if (t > 3 && q.fart < 0.2 && !q.klar) stod += 1 / 60;
  }
  expect(q.klar).toBe(true);
  expect(q.lossa).toBe(q.stenar.length);
  expect(tryck.length).toBe(1 + q.stenar.length);
  // Aldrig mer än tio sekunder utan något att göra, och traktorn stannar knappt.
  expect(Math.max(...tryck.map((s, n) => (tryck[n + 1] ?? t) - s))).toBeLessThan(8);
  expect(stod).toBeLessThan(1);
  // Kanalen är hel också där plogen studsade.
  expect(q.gravt).toBeGreaterThan(q.vag!.langd - 3.5);
});
test('utanför spåret lyfts plogen av sig själv, och tillbaka i spåret går det att sänka den igen', async () => {
  const { v, q } = await ombord();
  for (let n = 0; n < 60 * 3; n++) styr(v, q.kor, motMalet(q), { z: n < 5 ? 1 : 0 }, 1 / 60);
  expect(q.arm).toBe(0);
  const { f, gravt } = q;
  // Rakt mot kameran, bort från pilarna. Den som sköter plogen håller kvar den nere, men den lyfts ändå.
  styr(v, q.kor, { z: 1 }, {}, 1.6);
  expect([q.nere, q.mal().nere]).toEqual([false, false]);
  styr(v, q.kor, { x: 1 }, { z: 1 }, 1);
  expect([q.nere, q.arm]).toEqual([false, 1]);
  expect([q.f, q.gravt]).toEqual([f, gravt].map((s) => expect.closeTo(s, -0.3)));
  // Pilarna visar vägen tillbaka till där de slutade.
  for (let n = 0; n < 60 * 6 && !q.mal().nere; n++) styr(v, q.kor, motMalet(q), {}, 1 / 60);
  expect(q.mal().nere).toBe(true);
  for (let n = 0; n < 60 * 3; n++) styr(v, q.kor, motMalet(q), { z: n < 5 ? 1 : 0 }, 1 / 60);
  expect(q.gravt).toBeGreaterThan(gravt + 3);
});
test('den som kör vilse på åkern hittar tillbaka genom att följa pilarna', async () => {
  const { v, q } = await ombord(), vag = q.vag!;
  let slump = 7;
  const r = () => (slump = (slump * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 40; n++) {
    const f = 7 + r() * 54, [x, z] = vag.vid(f), vinkel = vag.rikt(f);
    Object.assign(q, { x: x + Math.sin(vinkel) * 1.25, z: z + Math.cos(vinkel) * 1.25, vinkel, plogvinkel: vinkel, f, gravt: f - 3.3, arm: 0, nere: true });
    for (let k = 0; k < 4; k++) { const a = r() * 6.28; styr(v, q.kor, { x: Math.sin(a), z: Math.cos(a) }, {}, 1.5); }
    // Traktorn står aldrig i kanalen som är grävd.
    for (let s = 0; s < q.gravt - 2; s++) expect(Math.hypot(vag.vid(s)[0] - q.x, vag.vid(s)[1] - q.z)).toBeGreaterThan(2.6);
    let sekunder = 0;
    for (; sekunder < 12 && !q.mal().nere; sekunder += 1 / 60) styr(v, q.kor, motMalet(q), {}, 1 / 60);
    expect({ f: q.f.toFixed(1), sekunder: sekunder < 12 }).toEqual({ f: q.f.toFixed(1), sekunder: true });
  }
});
test('det som ligger på åkern gör att spåret är den enda vägen för traktorn', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], q = v.maskiner[0], hinder = q.m.hinder!, [x0, x1, z0, z1] = q.m.omr;
  let trangst = 9, langst = 0;
  for (let n = 0; n < 60 * 60 && !q.klar; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (!q.igang || !q.f) continue;
    // Traktorn är 3,6 meter bred. Hörnen fram och bak och plogens ändar ska gå fria hela vägen.
    const s = Math.sin(q.vinkel), c = Math.cos(q.vinkel), horn = [[1.8, -2.6], [-1.8, -2.6], [1.65, 2.9], [-1.65, 2.9], [1.85, -0.2], [-1.85, -0.2]].map(([a, b]) => [q.x + a * c + b * s, q.z - a * s + b * c]);
    for (const h of hinder.slice(2)) for (const [x, z] of [...horn, q.bakom(2.4)]) trangst = Math.min(trangst, Math.hypot(h.x - x, h.z - z) - h.r);
    // Leden böjer sig aldrig mer än att plogen går fri från bakhjulen.
    langst = Math.max(langst, Math.abs(Math.sin(q.plogvinkel - q.vinkel)));
  }
  expect(q.klar).toBe(true);
  expect(trangst).toBeGreaterThan(0.5);
  expect(langst).toBeLessThan(0.8);
  // Den kortaste vägen för något så brett som traktorn är nästan lika lång som spåret, men hundarna kan springa rakt igenom.
  const kortast = (bred: number, [ax, bx, az, bz]: readonly number[]) => {
    const R = 0.5, nx = Math.round((bx - ax) / R) + 1, nz = Math.round((bz - az) / R) + 1, ruta = ([x, z]: readonly number[]) => Math.round((x - ax) / R) + nx * Math.round((z - az) / R);
    const fri = (n: number) => { const x = ax + (n % nx) * R, z = az + Math.floor(n / nx) * R; return hinder.every((h) => Math.hypot(h.x - x, h.z - z) > h.r + bred); };
    const start = ruta([-3, -14.5]), slut = ruta([8.5, -48]), langd = new Map([[start, 0]]), ko = [start];
    while (ko.length) {
      ko.sort((a, b) => langd.get(a)! - langd.get(b)!);
      const n = ko.shift()!;
      if (n === slut) return langd.get(n)!;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]]) {
        const m = n + a + b * nx, l = langd.get(n)! + Math.hypot(a, b) * R;
        if ((n % nx) + a < 0 || (n % nx) + a >= nx || m < 0 || m >= nx * nz || !fri(m) || l >= (langd.get(m) ?? 1e9)) continue;
        langd.set(m, l);
        ko.push(m);
      }
    }
    return 1e9;
  };
  const spar = q.vag!.langd - 9;
  expect(kortast(1.85, [x0, x1, z0, z1])).toBeGreaterThan(spar * 0.72);
  expect(kortast(0.6, [-13.4, 13.4, z0, z1])).toBeLessThan(42);
});
test('vattnet rinner efter plogen och lyfter flotten', async () => {
  const v = await skapa(), k = [new Kompis(true), new Kompis(true)], q = v.maskiner[0];
  let langst = 0, plums = 0;
  for (let n = 0; n < 60 * 60 && q.dike < 1; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    if (!q.klar) langst = Math.max(langst, q.vatten - q.gravt);
    plums += v.handelser.filter((h) => h.typ === 'plums').length;
  }
  // Vattnet springer aldrig om plogen, och ingen ramlar i medan diket fylls.
  expect({ dike: q.dike, langst: langst <= 0, plums }).toEqual({ dike: 1, langst: true, plums: 0 });
});
test('jordhögen sist i kanalen stoppar vattnet tills båda har grävt bort sin halva', async () => {
  const r = await spela({ till: (v) => v.maskin('traktorn').klar, sekunder: 60 }), v = r.v, q = v.maskin('traktorn'), [x, z] = q.m.propp!, T = INST.handling.proppTag;
  for (let n = 0; n < 240; n++) v.steg([STILLA, STILLA]);
  expect([q.vatten, q.dike, q.propp]).toEqual([q.stopp, 0, [T, T]]);
  v.handelser.splice(0);
  // Var och en gräver bara sin egen halva, hur många gånger den än trycker. Sedan gör knappen det den brukar.
  const grav = (i: 0 | 1, ganger: number) => { for (let n = 0; n < ganger * 40; n++) { const s = { ...STILLA, formaga: n % 40 === 5 ? 1 : 0 }; v.steg(i ? [STILLA, s] : [s, STILLA]); } };
  stall(v, 0, x - 2.2, z);
  stall(v, 1, x + 2.3, z);
  grav(0, T + 3);
  expect([q.propp, v.handling(0).typ, v.handling(1).typ, q.dike]).toEqual([[0, T], 'formaga', 'grav', 0]);
  grav(1, T - 1);
  expect([q.proppad, q.vatten]).toEqual([true, q.stopp]);
  grav(1, 1);
  const typer = v.handelser.splice(0).map((h) => h.typ);
  expect([q.proppad, typer.filter((t) => t === 'grav').length, typer.filter((t) => t === 'brister').length]).toEqual([false, 2 * T, 1]);
  for (let n = 0; n < 60 * 8 && q.dike < 1; n++) v.steg([STILLA, STILLA]);
  expect(q.dike).toBe(1);
});
test('jordhögen går att kliva upp på och gräva från alla håll', async () => {
  for (let k = 0; k < 6; k++) for (const i of [0, 1] as const) {
    const v = (await spela({ till: (v) => v.maskin('traktorn').klar, sekunder: 60 })).v, q = v.maskin('traktorn'), [x, z] = q.m.propp!, a = (k / 6) * 2 * Math.PI + 0.3, T = INST.handling.proppTag;
    for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
    stall(v, i ? 0 : 1, -4, -46);
    stall(v, i, x + Math.sin(a) * 2.3, z + Math.max(-1.6, Math.cos(a) * 2.3));
    let hogst = 0;
    for (let n = 0; n < 60 * 9 && q.propp[i]; n++) {
      const s = { ...mot(v, i, x, z), formaga: n > 60 && n % 40 === 0 ? 1 : 0 };
      v.steg(i ? [STILLA, s] : [s, STILLA]);
      hogst = Math.max(hogst, v.hundar[i].y);
    }
    expect({ k, i, kvar: q.propp[i], uppe: hogst > 0.8, T }).toEqual({ k, i, kvar: 0, uppe: true, T });
  }
});
test('hjullastaren hämtar två lass och diket blir en bro', async () => {
  const lass: string[] = [];
  const r = await spela({ sparat: skal(1), till: (v) => v.maskin('lastaren').klar, varje: (v) => { for (const h of v.handelser.splice(0)) if (h.typ === 'lass' || h.typ === 'tipp' || h.typ === 'byt') lass.push(h.typ); } });
  expect(lass).toEqual(['lass', 'tipp', 'lass', 'tipp']);
  expect(r.tid).toBeLessThan(26);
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
test('på pumpan får man med benen när båda styr åt samma håll, men kommer alltid fram ändå', async () => {
  const b = storbygget.rull!, ben = storbygget.godis.map((g, n) => ({ ...g, n })).filter((g) => g.z < -272 && g.z > -370);
  const punkter = [...ben, ...b.hinder.slice(1).map((h) => ({ x: h.x, z: h.z - 2.5 }))].sort((p, q) => q.z - p.z);
  // Spelaren siktar på nästa ben och nästa öppning. `van` är vad den andra gör av det.
  const aka = async (van: ((vill: number, forut: number) => number) | Kompis, egen = 1) => {
    const v = await paPumpan(b.z), q = v.rull, minne: number[] = [];
    Object.assign(q, { small: 1, fart: INST.rull.small });
    for (let n = 0; n < 60 * 90 && q.rullar; n++) {
      const m = q.fastnat > 0.15 ? b.hinder.find((h) => h.z < q.z) : punkter.find((p) => p.z < q.z), vill = m ? Math.max(-1, Math.min(1, (m.x - q.x) * 1.4)) : 0;
      minne.push(vill);
      v.steg([{ ...STILLA, x: vill * egen, z: -1 }, van instanceof Kompis ? van.las(v, 1) : { ...STILLA, x: van(vill, minne[Math.max(0, n - 21)]), z: -1 }]);
    }
    expect(q.framme).toBe(true);
    return ben.filter((g) => v.godis.has(g.n)).length;
  };
  expect(ben.length).toBe(13);
  const iTakt = await aka((v) => v), efter = await aka((_, forut) => forut);
  expect(iTakt, 'i takt').toBeGreaterThanOrEqual(12);
  expect(efter, 'en tredjedels sekund efter').toBeGreaterThanOrEqual(8);
  expect(efter, 'en tredjedels sekund efter').toBeLessThan(iTakt);
  expect(await aka(new Kompis()), 'med datorns hund').toBeGreaterThanOrEqual(12);
  expect(await aka(() => 0), 'bara en styr').toBeLessThanOrEqual(9);
  expect(await aka((v) => -v), 'åt var sitt håll').toBeLessThanOrEqual(5);
  expect(await aka(() => 0, 0), 'ingen styr').toBeLessThanOrEqual(5);
});
test('pumpan stannar vid höbalarna, men ingen kan fastna', async () => {
  const forst = storbygget.rull!.hinder[1], v = await paPumpan(forst.z + 12, 6);
  styr(v, 0, { z: -1 }, { z: -1 }, 4);
  expect(v.rull.fastnat).toBeGreaterThan(0.5);
  expect(v.rull.z).toBeGreaterThan(forst.z);
  styr(v, 0, { z: -1 }, { z: -1 }, INST.hjalpen.efter + 7);
  expect(v.rull.z).toBeLessThan(forst.z - 3);
});
