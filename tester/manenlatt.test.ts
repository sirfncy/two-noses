import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { BERGET, KLIPPAN, KRATRAR, manen, RAVINEN } from '../src/varldar/manen';
import { spelare, stall } from './spela';

/** Den som gör samma fel om och om igen på månen klarar det till slut, men inte de första gångerna. */
const { skapa, vidSkal } = spelare(manen), R = (v: Varld) => v.egna as Rymd, P = KLIPPAN.topp, alla = lostaFore(manen, manen.skalar.length - 1);
type Fel = (s: Styrning, v: Varld, i: 0 | 1) => Styrning;
/** Från ett pussel, med var sitt fel. Svarar med hur många gånger det blev fel och om det gick till slut. */
async function lek(o: { id: string; skal: number; stall?: (v: Varld) => void; echo?: Fel; kada?: Fel; missar: (v: Varld) => number; klar: (v: Varld) => boolean; sek?: number }) {
  const n = alla.indexOf(o.id), v = await skapa(vidSkal(o.skal, alla.slice(0, n < 0 ? undefined : n))), k = [new Kompis(true), new Kompis(true)];
  o.stall?.(v);
  let missar = 0, forr = 0, t = 0;
  for (; t < (o.sek ?? 150) && !o.klar(v); t += INST.steg) {
    const s = ([0, 1] as const).map((i) => k[i].las(v, i));
    // Bara den som gör felet styr själv i luften.
    v.auto[0] = !o.echo;
    v.auto[1] = !o.kada;
    v.steg([o.echo?.(s[0], v, 0) ?? s[0], o.kada?.(s[1], v, 1) ?? s[1]]);
    const nu = o.missar(v);
    if (nu > forr) missar += nu - forr;
    forr = nu;
  }
  return { klar: o.klar(v), missar, tid: t };
}
const lagom = (r: { klar: boolean; missar: number }, minst = 2, mest = 8) => expect({ klar: r.klar, missar: r.missar, lagom: r.missar >= minst && r.missar <= mest }).toEqual({ klar: true, missar: r.missar, lagom: true });

test('vid det första stjärnbarnet skäller Echo alltid redan när han lämnar vippan', async () => {
  let flog = false;
  lagom(await lek({
    id: 'lyktan', skal: 1, stall: (v) => { stall(v, 0, -2, 3, P); stall(v, 1, 2, 3, P); }, missar: (v) => R(v).krafter.miss[0], klar: (v) => R(v).vakna.has('lyktan'),
    echo: (s, v) => { const nu = !!R(v).krafter.flyg[0], forst = nu && !flog; flog = nu; return nu ? { ...STILLA, formaga: forst ? 1 : 0 } : s; },
  }));
});
test('vid skalet av kristall styr Kåda alltid bort från det i luften', async () => {
  lagom(await lek({
    id: 'lyktan2', skal: 2, stall: (v) => { stall(v, 0, 1.2, RAVINEN.bak - 32); stall(v, 1, -1.2, RAVINEN.bak - 32); }, missar: (v) => R(v).krafter.miss[2], klar: (v) => R(v).vakna.has('lyktan2'),
    kada: (s, v) => (R(v).krafter.flyg[1]?.typ === 'komet' ? { ...STILLA, x: v.hundar[1].x < R(v).krafter.skalet()[0] ? -0.6 : 0.6 } : s),
  }));
});
test('vid fyren styr Echo inte alls när han far förbi stjärnorna', async () => {
  lagom(await lek({ id: 'fyren', skal: 4, missar: (v) => R(v).krafter.miss[1], klar: (v) => R(v).krafter.fyrklar, echo: (s, v) => (R(v).krafter.flyg[0]?.typ === 'fyr' ? STILLA : s) }));
});
test('vid svansen hoppar Echo alltid tre sekunder efter Kåda', async () => {
  lagom(await lek({
    id: 'svansen', skal: 1, stall: (v) => { stall(v, 0, -2, -8, P); stall(v, 1, 2, -8, P); }, missar: (v) => R(v).svans('svansen').missar, klar: (v) => R(v).svans('svansen').nu > 0,
    echo: (s, v) => { const q = R(v).svans('svansen'); return q.tag[0] && q.f < 0 ? { ...STILLA, hopp: q.hoppade[1] > 3 && q.hoppade[1] < 3 + INST.steg * 1.5 ? 1 : 0 } : s; },
    kada: (s, v) => { const q = R(v).svans('svansen'); return q.tag[1] && q.f < 0 ? { ...STILLA, hopp: q.tag[0] > 0.6 && q.hoppade[1] > 5 ? 1 : 0 } : s; },
  }), 3, 12);
});
test('den som alltid hoppar för kort över en krater bärs över den till slut', async () => {
  const [nara, bort] = KRATRAR[0], v = await skapa();
  let fall = 0, tid = 0, forr = false;
  stall(v, 0, -1.5, nara + 2);
  stall(v, 1, 1.5, nara + 2);
  v.auto[0] = v.auto[1] = false;
  // Går rakt ut över kanten, om och om igen.
  for (; tid < 40 && !(v.hundar[0].paMarken && v.hundar[0].z < bort); tid += INST.steg) {
    const nere = !!R(v).virvel[0];
    if (nere && !forr) fall++;
    forr = nere;
    v.steg([{ ...STILLA, z: -1 }, STILLA]);
  }
  expect([fall, v.hundar[0].z < bort]).toEqual([INST.rymd.fall.over, true]);
});
test('på stenarna som lyser hoppar Echo alltid för kort', async () => {
  let luft = 0;
  lagom(await lek({
    id: 'stenarna', skal: 4, stall: (v) => { R(v).krafter.fyrklar = true; stall(v, 0, -1.2, -425.5); stall(v, 1, 1.2, -425.5); }, sek: 220,
    missar: (v) => R(v).ljusstenar.missar, klar: (v) => R(v).ljusstenar.klar,
    // Släpper spaken mitt i hoppet.
    echo: (s, v) => { const h = v.hundar[0]; luft = h.paMarken ? 0 : luft + 1; return luft > 22 && h.z < -427 ? { ...s, x: 0, z: 0 } : s; },
  }), 2, 40);
});
test('jättestenen klyver berget till slut, även om Echo alltid skäller framifrån', async () => {
  let fel = 0;
  const r = await lek({
    id: 'meteorerna', skal: 1, sek: 170, missar: () => fel, klar: (v) => R(v).regnet.lage === 'klar',
    echo: (s, v) => {
      const q = R(v).regnet, h = v.hundar[0], p = q.lage === 'final' ? q.jattens() : null;
      fel += v.handelser.filter((e) => e.typ === 'rymd:felhall').length;
      if (v.handelser.length > 400) v.handelser.length = 0;
      if (!p || !q.jatte || !['upp', 'hanger'].includes(q.jatte.del)) return s;
      const dx = q.slaget[0] + 0.4 - h.x, dz = q.slaget[1] - 2.7 - h.z, d = Math.hypot(dx, dz);
      return d > 0.6 ? { ...STILLA, x: dx / d, z: dz / d } : { ...STILLA, formaga: 1 };
    },
  });
  expect(r.klar).toBe(true);
});
test('Echo vänder alltid ryggen till när han skäller vid bron, och till slut når ljudet fram ändå', async () => {
  const v = await skapa(vidSkal(2, alla.slice(0, alla.indexOf('bron')))), { bro } = R(v), skall: number[] = [];
  stall(v, 0, 0, -117.6);
  stall(v, 1, ...bro.plats());
  v.auto[0] = v.auto[1] = false;
  v.hundar[0].vinkel = 0;
  for (let n = 0; n < 40 / INST.steg && bro.lage === 'tom'; n++) {
    const dags = n % 90 === 89;
    if (dags) skall.push(n);
    v.steg([{ ...STILLA, formaga: dags ? 1 : 0 }, { ...STILLA, hallerFormaga: n > 5, formaga: n === 5 ? 1 : 0 }]);
  }
  expect(bro.lage).not.toBe('tom');
  expect(skall.length).toBeGreaterThan(3);
});
test('datorns hund hittar genom det kluvna berget även när den står långt ut åt sidan', async () => {
  const forbi = lostaFore(manen, 1).concat('landaren', 'bilen', 'meteorerna');
  for (const dator of [0, 1] as const) for (const x of [-12.4, -9.6, 11.5]) {
    const v = await skapa(vidSkal(1, forbi)), van = dator ? 0 : 1, k = new Kompis();
    expect(R(v).regnet.lage).toBe('klar');
    v.ensam = van, v.auto[van] = false, v.auto[dator] = true;
    stall(v, dator, x, BERGET.fram + 2.2), stall(v, van, 0.5, 30);
    let t = 0, bubbla = false;
    for (; t < 12 && v.hundar[dator].z > BERGET.bak - 1; t += INST.steg) {
      const s = k.las(v, dator);
      bubbla ||= !!s.hamtas || v.hundar[dator].bubbla > 0;
      v.steg(dator ? [STILLA, s] : [s, STILLA]);
    }
    expect({ dator, x, framme: t < 10, bubbla }).toEqual({ dator, x, framme: true, bubbla: false });
    v.frigor();
  }
}, 120_000);
