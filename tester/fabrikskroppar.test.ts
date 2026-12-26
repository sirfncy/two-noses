import RAPIER from '@dimforge/rapier3d-compat';
import { expect, test } from 'vitest';
import type * as THREE from 'three';
import { INST } from '../src/installningar';
import { lostaFore, type Hyss } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import type { Varldsvy } from '../src/spelskarm/varldsvy';
import { data, godisfabriken as bana } from '../src/varldar/godisfabriken';
import { mot, spelare, stall } from './spela';

// Det som syns och går att nå i Godisfabriken har en kropp som är lika stor som bilden. Ljudet lyssnar på fönstret, som inte finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
const { pryl } = await import('../src/spelskarm/fabrikshall');
const { trampolin } = await import('../src/spelskarm/fabriksprylar');
const { skapa, vidSkal, spela } = spelare(bana), [E, K] = [0, 1] as const;
const vid = async (n: number, ...mer: string[]) => { const v = await skapa(vidSkal(n, [...lostaFore(bana, n), ...mer])); return { v, f: fabrik(v) }; };
/** Får den lilla plats med mitten här? */
const plats = (v: Varld, x: number, y: number, z: number) => (v as unknown as { fritt: (i: number, x: number, y: number, z: number) => boolean }).fritt(E, x, y, z);
const kor = (v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning] = () => [STILLA, STILLA]) => { for (let n = 0; n < sek / INST.steg; n++) v.steg(styr(n)); };
/** Så långt ut från mitten når formen mellan två höjder. */
const bredd = (former: THREE.BufferGeometry[], y0: number, y1: number) => Math.max(...former.map((g) => { const p = g.attributes.position; let l = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > y0 && p.getY(i) < y1) l = Math.max(l, Math.hypot(p.getX(i), p.getZ(i))); return l; }));

/** Allt med en kropp som hunden nuddar när den är här. Med `del` under 1 räknas bara mitten av hunden. */
const nuddar = (v: Varld, i: 0 | 1, [x, y, z]: number[], del = 1) => {
  const { varld, inre } = v as unknown as { varld: RAPIER.World; inre: { mitt: number; form: RAPIER.Collider }[] }, { mitt, form } = inre[i], ut: RAPIER.Collider[] = [];
  varld.intersectionsWithShape({ x, y: y + mitt + 0.02, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Ball(form.radius() * del), (c) => (c.isEnabled() && !inre.some((q) => q.form.handle === c.handle) && ut.push(c), true));
  return ut;
};

test('när två spelar hela kapitlet far ingen rakt igenom något i ett språng', async () => {
  type Flykt = { fran: number[]; till: number[]; t: number };
  const nu: (null | { q: Flykt; far: Set<number>; steg: Map<number, number> })[] = [null, null], igenom: string[] = [];
  let antal = 0;
  const { v } = await spela({ varje: (w) => ([E, K] as const).forEach((i) => {
    const q = (fabrik(w) as unknown as { flykt: (Flykt | null)[] }).flykt[i], h = w.hundar[i];
    // Det hunden står i eller intill när den hoppar, och där den landar, får den nudda: korgen, muggen, glaskulan och stolpen.
    if (q && nu[i]?.q !== q) (nu[i] = { q, far: new Set([q.fran, q.till].flatMap((p) => nuddar(w, i, p).map((c) => c.handle))), steg: new Map() }), antal++;
    if (!q || q.t <= 0) return;
    for (const c of nuddar(w, i, [h.x, h.y, h.z], 0.8)) {
      const n = (nu[i]!.steg.get(c.handle) ?? 0) + 1, { x, y, z } = c.translation();
      nu[i]!.steg.set(c.handle, n);
      if (n === 3 && !nu[i]!.far.has(c.handle)) igenom.push(`${i ? 'den stora' : 'den lilla'} från ${q.fran.map((k) => k.toFixed(1))} till ${q.till.map((k) => k.toFixed(1))} genom det vid ${[x, y, z].map((k) => k.toFixed(1))}`);
    }
  }) });
  expect(v.klar).toBe(true);
  expect(antal).toBeGreaterThan(14);
  expect(igenom).toEqual([]);
});
test('den som hoppar in i eller ur något gör det fritt, varifrån den än hoppar', async () => {
  type Flykt = { fran: number[]; till: number[]; hojd: number };
  const skar: string[] = [];
  /** Det som hunden sitter i får den nudda, men inget annat, inte ens där den landar. */
  const prova = (v: Varld, i: 0 | 1, vad: string, ur = false) => {
    const w = fabrik(v) as unknown as { flykt: (Flykt | null)[] }, q = w.flykt[i]!, far = new Set(nuddar(v, i, ur ? q.fran : q.till).map((c) => c.handle));
    w.flykt[i] = null;
    let steg = 0;
    for (let n = 1; n <= 30; n++) {
      const u = n / 30, p = q.fran.map((k, j) => k + (q.till[j] - k) * u + (j === 1 ? 4 * q.hojd * u * (1 - u) : 0));
      if (nuddar(v, i, p, 0.8).some((c) => !far.has(c.handle))) steg++;
    }
    if (steg > 2) skar.push(`${vad} från ${q.fran.map((k) => k.toFixed(1))} till ${q.till.map((k) => k.toFixed(1))}: ${steg}`);
  };
  /** Hoppar in från varje plats runt om där knappen svarar och hunden får plats. */
  const runtom = (v: Varld, i: 0 | 1, id: string, x: number, z: number, y: number, nollstall: () => void) => {
    let antal = 0;
    for (let a = -4; a <= 4; a += 0.4) for (let b = -4; b <= 4; b += 0.4) {
      const h = v.hundar[i], f = fabrik(v);
      if (nuddar(v, i, [x + a, y + 0.05, z + b], 0.9).length) continue;
      stall(v, i, x + a, z + b, y);
      const vad = f.handling(h, i);
      if (vad?.typ !== 'egen' || vad.id !== id) continue;
      // Bakom glaskulorna står masten.
      if (y || id === 'spritsen') expect(b, id).toBeGreaterThan(-1);
      f.gor(h, i, id);
      prova(v, i, id);
      nollstall();
      antal++;
    }
    expect(antal, id).toBeGreaterThan(4);
  };
  const { v, f } = await vid(2, 'kexet0', 'flotten');
  kor(v, 0.2);
  const { d } = f.snodden;
  runtom(v, E, 'skeden', d.x, d.z, 0, () => (f.snodden.vem = null));
  prova((stall(v, E, d.x, d.z + 1.2), f.gor(v.hundar[E], E, 'skeden'), v), E, 'skeden');
  f.snodden.styr(v.hundar[E], E, { ...STILLA, hopp: 1 });
  prova(v, E, 'ur skeden', true);
  f.gor(v.hundar[E], E, 'skeden');
  for (const drag of [0.2, INST.fabrik.snodd.racker - 0.01]) {
    Object.assign(f.snodden, { vem: E, drag });
    const [x, y, z] = f.snodden.sked;
    stall(v, E, x, z, y);
    (f.snodden as unknown as { slapp: (i: number) => void }).slapp(K);
    prova(v, E, `skuttet ${drag}`, true);
  }
  const { v: w, f: g } = await vid(1, 'skopor', 'lak1', 'lak2', 'bytet');
  kor(w, 0.2);
  runtom(w, E, 'klon', data.klo.stopp[0][0], data.klo.stopp[0][2], data.klo.stopp[0][1], () => (g.klo.kula.inne = false));
  runtom(w, K, 'spritsen', data.sprits.kula.x, data.sprits.kula.z, 0, () => (g.sprits.inne = false));
  const { v: q, f: p } = await vid(2, 'kexet0');
  kor(q, 0.2);
  for (const i of [E, K] as const) runtom(q, i, 'flotten', data.flotte.x, data.flotte.strand + 1, 0, () => (p.flotte.pa[i] = false));
  expect(skar).toEqual([]);
});
test('sakerna på golvet är inte bredare i bild än deras kroppar, och ingen står inuti dem', async () => {
  const { v } = await vid(0);
  for (const q of data.prylar) {
    if (q.sort !== 'lykta') {
      const b = bredd(pryl(q.sort, q.r, q.h, q.nr ?? 0).stort, 0.1, 1.1);
      expect({ sort: q.sort, z: q.z, utanfor: b - q.r < 0.16 }, `${q.sort} når ${b.toFixed(2)} m ut och kroppen ${q.r}`).toEqual({ sort: q.sort, z: q.z, utanfor: true });
    }
    for (const y of [0.02, q.h / 2]) for (let a = 0; a < 6; a++) expect({ sort: q.sort, z: q.z, y, plats: plats(v, q.x + Math.cos(a) * q.r * 0.7, q.y + y, q.z + Math.sin(a) * q.r * 0.7) }).toEqual({ sort: q.sort, z: q.z, y, plats: false });
  }
});
test('godiset ligger aldrig inne i en sak', () => {
  for (const g of bana.godis) for (const q of data.prylar) if (Math.abs(g.y - q.y) < q.h + 0.4) expect({ g, z: q.z, inne: Math.hypot(g.x - q.x, g.z - q.z) < q.r + 0.1 }).toEqual({ g, z: q.z, inne: false });
});
test('maskinerna, stolparna och reglagen går inte att stå inuti, hur högt man än hoppar', async () => {
  const [forst, sist] = [await vid(0), await vid(4)], { f } = forst, { maskin: M, fynd: Y, port } = data;
  const saker: [namn: string, x: number, z: number, hojd: number, golv?: number][] = [
    ...data.reglage.map((r): [string, number, number, number, number] => [r.id, r.x, r.z, 0.9, r.y]), ...M.armar.map((a): [string, number, number, number] => [`stolpen ${a.sort}`, a.x, a.z, 3.4]),
    ['tuggummimaskinen', Y.bubbla.x, Y.bubbla.z, 3.2], ['pumpen', ...Y.bubbla.spak, 0.8], ['grytan', Y.lock.x, Y.lock.z, 2.2], ['orgeln', Y.orgel.x, Y.orgel.z, 1.2], ['repet till kroken', ...Y.krok.rep, 1.1], ['kranen', ...Y.krok.kran, 1.4],
    ['gula kranen', Y.ror.gul[0], Y.ror.gul[2], 1], ['blå kranen', Y.ror.bla[0], Y.ror.bla[2], 1], ['kugghjulet', ...port.kedja, 1.4], ['kroken på kajen', ...port.krok, 1.4], ['degmaskinen', M.x, M.z, 6], ['korgen', data.lopband.korg.x, data.lopband.korg.z, 0.7],
    ...data.klibb.tunnor.map((q): [string, number, number, number] => ['tunnan med sirap', q.x, q.z, q.h * 0.8]), ['tunnan med popcorn', data.socker.dropp.tunna.x, data.socker.dropp.tunna.z, 2],
  ];
  for (const [namn, x, z, h, golv = 0] of saker) for (const y of [0.02, h / 2, h]) expect({ namn, y, plats: plats(forst.v, x, golv + y, z) }).toEqual({ namn, y, plats: false });
  // Efter rapen ligger jättegodiset kvar bakom maskinen, och ingen kommer upp på det.
  for (const [x, z, r] of M.fastnat) for (const y of [0.02, r, 1.9]) expect({ x, y, plats: plats(sist.v, x, y, z) }).toEqual({ x, y, plats: false });
  expect(f.maskin.fas).toBe('sover');
});
test('trampolinerna syns på samma höjd som man landar på', () => {
  bana.hyss.forEach((h: Hyss, nr) => {
    if (h.typ !== 'svamp') return;
    const lagt: THREE.Object3D[] = [], vy = { studs: [], lagg: (g: THREE.Object3D) => (lagt.push(g), g) } as unknown as Varldsvy;
    expect(trampolin(vy, h, nr)).toBe(true);
    const former: THREE.BufferGeometry[] = [];
    lagt[0].traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !m.userData.kontur) former.push(m.geometry); });
    let topp = 0;
    for (const g of former) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) topp = Math.max(topp, p.getY(i)); }
    expect(Math.abs(topp - 0.6)).toBeLessThan(0.07);
    expect(Math.abs(bredd(former, 0.2, 0.6) - h.r)).toBeLessThan(0.16);
  });
});
test('på bordet vid pressen står man ovanpå skivan, åker runt med den och far iväg när pressen kommer', async () => {
  const { v, f } = await vid(1, 'klon'), { x, z, r } = data.press.bord, P = f.press;
  for (const y of [0.02, 0.6, 1]) expect({ y, plats: plats(v, x, y, z) }).toEqual({ y, plats: false });
  stall(v, E, x - 1.3, z, 1.2);
  stall(v, K, x, z + r + 0.9);
  kor(v, 0.4);
  expect(Math.abs(v.hundar[E].y - 1.18)).toBeLessThan(0.05);
  // Vännen håller i bordet från golvet, och då åker den lilla karusell.
  const HALL = { ...STILLA, hallerFormaga: true }, vinkel = () => Math.atan2(v.hundar[E].x - x, v.hundar[E].z - z), fore = vinkel();
  let runt = 0, sist = fore;
  kor(v, 2.4, () => { const w = vinkel(); runt += Math.atan2(Math.sin(w - sist), Math.cos(w - sist)); sist = w; return [STILLA, HALL]; });
  expect(P.varv).toBeGreaterThan(1.5);
  expect({ runt: Math.abs(runt - (P.varv * 2 * Math.PI) / data.press.former.length) < 0.35, kvar: Math.abs(v.hundar[E].y - 1.18) < 0.05 }, `${runt.toFixed(2)} rad, bordet ${P.varv.toFixed(2)}`).toEqual({ runt: true, kvar: true });
  // Rätt under pressen kastas den undan och landar på golvet bredvid.
  kor(v, 1.2);
  stall(v, E, x + r * 0.62, z, 1.2);
  kor(v, 0.2);
  P.tryck();
  kor(v, 0.9);
  const h = v.hundar[E];
  expect({ golvet: h.y < 0.1, bredvid: Math.hypot(h.x - x, h.z - z) > r + 0.3 }, `${h.x.toFixed(2)} ${h.y.toFixed(2)} ${h.z.toFixed(2)}`).toEqual({ golvet: true, bredvid: true });
  // Står den stora själv uppe på bordet får den inte tag i det.
  stall(v, K, x, z + 0.4, 1.2);
  kor(v, 0.5, () => [STILLA, HALL]);
  expect(P.snurrar).toBe(false);
});
test('hundarna springer upp på snödrivorna utanför porten och står på snön', async () => {
  for (const [nr, q] of data.drivor.entries()) for (const i of [E, K]) {
    const { v } = await vid(4, 'kanan', 'porten'), ut = q.x > 0 ? -1 : 1;
    // I en del av dem står något: stolpen med kroken eller en låda.
    if ([[...data.port.krok, 0.3], ...data.prylar.map((p) => [p.x, p.z, p.r])].some(([x, z, r]) => Math.hypot(q.x - x, q.z - z) < r + 0.5)) continue;
    stall(v, i, q.x + ut * (q.r + 0.9), q.z);
    kor(v, 1.6, () => { const s = mot(v, i, q.x, q.z); return i ? [STILLA, s] : [s, STILLA]; });
    const h = v.hundar[i];
    expect({ nr, i, framme: Math.hypot(h.x - q.x, h.z - q.z) < 0.4, paSnon: Math.abs(h.y - q.h) < 0.16 }, `${h.x.toFixed(2)} ${h.y.toFixed(2)} ${h.z.toFixed(2)}`).toEqual({ nr, i, framme: true, paSnon: true });
  }
});
test('den blyga handen har en kropp när den ligger still, och knuffar undan den som står där den landar', async () => {
  const { v, f } = await vid(3), q = f.maskin.armar[2], SKALL = { ...STILLA, formaga: 1 };
  stall(v, E, -3.4, -429);
  stall(v, K, 3, -428);
  kor(v, 1.5);
  expect({ lage: q.lage, plats: plats(v, q.tip.x, 0.02, q.tip.z) }).toEqual({ lage: 'vajar', plats: false });
  // Ett skall får den att ta ett skutt mot stolpen. Den stora står precis där den landar.
  const dx = q.a.x - q.tip.x, dz = q.a.z - q.tip.z;
  stall(v, K, q.tip.x + dx / 4, q.tip.z + dz / 4);
  kor(v, 1.1, (n) => [n ? STILLA : SKALL, STILLA]);
  const k = v.hundar[K];
  expect({ steg: q.steg, bredvid: Math.hypot(k.x - q.tip.x, k.z - q.tip.z) > 0.95, plats: plats(v, q.tip.x, 0.02, q.tip.z) }).toEqual({ steg: 1, bredvid: true, plats: false });
});
test('den lilla kliver över skenan där klons kula har åkt fram, och över slangen till tuggummimaskinen', async () => {
  const { v } = await vid(1), x = data.klo.stopp[2][0];
  stall(v, E, x, -174.5);
  kor(v, 1.6, () => [mot(v, E, x, -167.3), STILLA]);
  expect(v.hundar[E].z).toBeLessThan(-167);
  expect(v.hundar[E].z).toBeGreaterThan(-168.4);
  const { v: v2 } = await vid(2);
  stall(v2, E, 8, -267.6);
  kor(v2, 0.8, () => [mot(v2, E, 8, -272.4), STILLA]);
  expect(v2.hundar[E].z).toBeLessThan(-271);
});
