import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { MaskinLage } from '../src/regler/maskiner';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { LANDAR, type Varld } from '../src/regler/varld';
import { storbygget } from '../src/varldar/storbygget';
import { tradgarden } from '../src/varldar/tradgarden';
import { spelare, stall } from './spela';

/** Inget får byta plats tvärt från ett steg till nästa: hundarna, humlan, båten och grisen rör sig alltid dit, de dyker inte upp. */
const TILLATET = 0.45;
/** Språnget upp på jättepumpan går fortast av allt. */
const SPRANG = 0.65;
const FORE = ['droppe', 'snigel', 'arta', 'kruka', 'port0', 'morot0', 'morot1', 'morot2', 'spridaren'];

test('hundarna hoppar upp på humlan och ner igen i en båge, de flyttas inte dit', async () => {
  const { skapa, vidSkal } = spelare(tradgarden), v = await skapa(vidSkal(4, FORE)), q = v.humla;
  v.auto[0] = v.auto[1] = false;
  const kor = (n: number, s: (k: number) => [Styrning, Styrning]) => {
    let mest = 0, hogst = 0;
    for (let k = 0; k < n; k++) {
      const { x, y, z } = v.hundar[1];
      v.steg(s(k));
      const h = v.hundar[1];
      mest = Math.max(mest, Math.hypot(h.x - x, h.y - y, h.z - z));
      hogst = Math.max(hogst, h.y);
    }
    return { mest, hogst };
  };
  stall(v, 1, q.x, q.z + 2.4, q.y);
  stall(v, 0, q.x - 5, q.z + 6, q.y);
  const upp = kor(60, () => [STILLA, { ...STILLA, z: -1 }]);
  expect(v.hundar[1].ombord).toBe('humla');
  expect(upp.mest).toBeLessThan(TILLATET);
  const sits = v.hundar[1].y, ner = kor(60, (k) => [STILLA, { ...STILLA, hopp: k ? 0 : 1 }]);
  expect(v.hundar[1]).toMatchObject({ ombord: '', bubbla: 0 });
  expect(ner.mest).toBeLessThan(TILLATET);
  expect(ner.hogst).toBeGreaterThan(sits + 0.2);
  expect(Math.hypot(v.hundar[1].x - q.x, v.hundar[1].z - q.z)).toBeGreaterThan(1.9);
});
test('humlan glider ner och landar mjukt, hur hög höjd de än kommer på', async () => {
  for (const upp of [-1, 0, 1]) {
    const { skapa, vidSkal } = spelare(tradgarden), v = await skapa(vidSkal(4, FORE)), q = v.humla;
    v.hundar.forEach((_, i) => stall(v, i as 0 | 1, q.x + (i ? 0.5 : -0.5), q.z + 1.2, q.y));
    let mest = 0, sist = q.y;
    const styr = { ...STILLA, z: -upp };
    for (let n = 0; n < 90 / INST.steg && !q.framme; n++) {
      // Hindren är inte det som provas här.
      const hinder = tradgarden.humla!.hinder.find((h) => h.z < q.z);
      if (hinder && q.z - hinder.z < 3) (q.x += Math.max(-0.09, Math.min(0.09, hinder.x - q.x))), (q.y += Math.max(-0.09, Math.min(0.09, hinder.y - q.y))), (sist = q.y);
      v.steg([styr, styr]);
      mest = Math.max(mest, Math.abs(q.y - sist));
      sist = q.y;
    }
    expect(q.framme).toBe(true);
    expect(mest, 'fallet i ett steg').toBeLessThan(0.16);
    expect(Math.abs(q.y - LANDAR), 'höjden när den har landat').toBeLessThan(0.1);
  }
});
/** Hela kapitlen med två hundar som datorn styr, och det längsta någon flyttar sig på ett enda steg. */
for (const bana of [tradgarden, storbygget])
  test(`ingen hund byter plats tvärt i ${bana.id}`, async () => {
    const lage = (v: Varld) => v.hundar.map(({ x, y, z, ombord, bubbla }) => ({ x, y, z, ombord, bubbla })), hopp: string[] = [];
    let forr: ReturnType<typeof lage> | null = null;
    await spelare(bana).spela({ varje: (v) => {
      const nu = lage(v);
      nu.forEach((h, i) => {
        const f = forr?.[i], d = f ? Math.hypot(h.x - f.x, h.y - f.y, h.z - f.z) : 0;
        // Bubblan är snabb med flit, och den syns hela vägen.
        if (d > (h.ombord ? SPRANG : TILLATET) && !h.bubbla) hopp.push(`${i} ${d.toFixed(2)} m vid ${h.x.toFixed(1)} ${h.y.toFixed(1)} ${h.z.toFixed(1)}, ${f!.ombord || '-'} till ${h.ombord || '-'}, ${v.moment()?.id}`);
      });
      forr = nu;
    } });
    expect(hopp).toEqual([]);
  });

/** Räknar hur ofta något byter håll fram och tillbaka steg för steg. Rör den sig bara fram eller står still blir det noll. */
function darr() {
  let fx = NaN, fz = NaN, dx = 0, dz = 0, rad = 0, mest = 0;
  return (x: number, z: number) => {
    const nx = Number.isNaN(fx) ? 0 : x - fx, nz = Number.isNaN(fz) ? 0 : z - fz, l = Math.hypot(nx, nz);
    rad = nx * dx + nz * dz < 0 && l > 0.012 ? rad + 1 : Math.max(0, rad - 0.34);
    [fx, fz, dx, dz] = [x, z, nx, nz];
    return (mest = Math.max(mest, rad));
  };
}
const TAL = (fro: number) => { let q = fro * 7919 + 17; return () => (q = (q * 48271) % 2147483647) / 2147483647; };

test('traktorn darrar inte och rycks inte tillbaka, hur de än kör', () => {
  const m = storbygget.maskiner![0];
  for (let fro = 1; fro <= 12; fro++) {
    const q = new MaskinLage(m, 0, false), s = TAL(fro), mat = darr();
    let x = 0, z = 0, sen = 0, langst = 0, skak = 0;
    for (let n = 0; n < 60 / INST.steg && !q.klar; n++) {
      if (sen-- <= 0) {
        const a = s() * Math.PI * 2, ratt = q.styr(true);
        [x, z] = s() < 0.4 ? [ratt.x, ratt.z] : [Math.sin(a), Math.cos(a)];
        sen = 20 + s() * 150;
      }
      const fx = q.x, fz = q.z;
      q.steg({ ...STILLA, x, z }, { ...STILLA, formaga: s() < 0.01 ? 1 : 0 }, () => {});
      langst = Math.max(langst, Math.hypot(q.x - fx, q.z - fz));
      skak = mat(q.x, q.z);
    }
    expect(langst, `längsta steget, frö ${fro}`).toBeLessThan(0.25);
    expect(skak, `darr, frö ${fro}`).toBeLessThan(4);
  }
});

test('den som går rakt in i vattnet från spridaren eller snett in i en vägg står stadigt', async () => {
  const { skapa, vidSkal } = spelare(tradgarden);
  for (const [i, x, z, sx, sz] of [[0, -9, -145, 0, -1], [1, 4, -145, 0.2, -1], [1, -10.1, -180.5, -0.4, -0.9], [0, -13.2, -180, 0.4, -0.9], [1, -3.7, -181, -0.3, -0.9], [1, 4.6, -181, 0.5, -0.8]] as const) {
    const v = await skapa(vidSkal(4, lostaFore(tradgarden, 4))), mat = darr(), l = Math.hypot(sx, sz), s = { ...STILLA, x: sx / l, z: sz / l };
    v.auto[0] = v.auto[1] = false;
    stall(v, i ? 0 : 1, -6, -140);
    stall(v, i, x, z);
    let skak = 0;
    for (let n = 0; n < 4 / INST.steg; n++) {
      v.steg(i ? [STILLA, s] : [s, STILLA]);
      skak = mat(v.hundar[i].x, v.hundar[i].z);
    }
    expect(skak, `hund ${i} från ${x}, ${z}`).toBeLessThan(6);
  }
});

test('den som gräver vänder sig mot jorden, men inte tvärt', async () => {
  const { skapa } = spelare(tradgarden), j = tradgarden.godis.find((g) => g.jord)!;
  for (const i of [0, 1] as const) {
    const v = await skapa(), h = v.hundar[i];
    stall(v, i ? 0 : 1, j.x + 5, j.z + 4);
    stall(v, i, j.x, j.z + 1.2);
    h.vinkel = 0.3;
    expect(v.handling(i).typ).toBe('grav');
    let mest = 0;
    for (let n = 0; n < 0.4 / INST.steg; n++) {
      const fore = h.vinkel, s = { ...STILLA, formaga: n ? 0 : 1 };
      v.steg(i ? [STILLA, s] : [s, STILLA]);
      mest = Math.max(mest, Math.abs(Math.atan2(Math.sin(h.vinkel - fore), Math.cos(h.vinkel - fore))));
    }
    expect(mest).toBeGreaterThan(0.1);
    expect(mest).toBeLessThan(0.86);
    expect(Math.cos(h.vinkel - Math.PI), 'nosen mot högen').toBeGreaterThan(0.95);
  }
});
