import { describe, expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import type { Rymd } from '../src/regler/rymd';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { KLIPPAN, KRATERN, KULLAR, LJUSSTENAR, manen, MELLAN, RAVINEN, RINGEN, START, STIGEN } from '../src/varldar/manen';
import { mot, spelare, stall } from './spela';

/** Pusslen på månen, i fel ordning, baklänges och med fall mitt i. Ingen kan förlora, och inget kan låsa sig. */
const { skapa, vidSkal } = spelare(manen), I = INST.rymd;
const R = (v: Varld) => v.egna as Rymd;
const alla = lostaFore(manen, manen.skalar.length - 1);
/** Allt före ett pussel är löst. */
const fore = (id: string) => { const n = alla.indexOf(id); return alla.slice(0, n < 0 ? undefined : n); };
const borja = async (id: string, skal: number, utan = false) => {
  const v = await skapa(vidSkal(skal, fore(id)));
  if (utan) v.auto[0] = v.auto[1] = false;
  // Är hoppbanan löst står de på andra sidan sprickan.
  if (skal === 2 && fore(id).includes('hoppbanan')) stall(v, 0, -1.2, RAVINEN.bak - 2.6), stall(v, 1, 1.2, RAVINEN.bak - 2.6);
  return v;
};
/** Kör ett antal sekunder med var sin styrning. */
const kor = (v: Varld, sek: number, a: (v: Varld) => Styrning = () => STILLA, b: (v: Varld) => Styrning = () => STILLA, varje?: (v: Varld) => boolean | void) => {
  for (let n = 0; n < sek / INST.steg; n++) { v.steg([a(v), b(v)]); if (varje?.(v)) return n * INST.steg; }
  return sek;
};
const tryck = (n = 1): Styrning => ({ ...STILLA, formaga: n }), haller: Styrning = { ...STILLA, hallerFormaga: true };
/** Två som vet vad de ska göra spelar vidare härifrån tills momentet är löst. Den med numret `dator` är datorns vanliga hund, som följer med en spelare. */
const spelaTill = (v: Varld, id: string, sek = 60, dator?: number) => {
  const k = [new Kompis(dator !== 0), new Kompis(dator !== 1)], nr = manen.moment.findIndex((m) => m.id === id);
  return kor(v, sek, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), (w) => { const m = w.moment(); return !m || manen.moment.indexOf(m) > nr; });
};

test('hoppen är dubbelt så höga och långsamma, och den som simmar svävar längre', async () => {
  const flyg = async (i: 0 | 1, simma: boolean) => {
    const v = await borja('lyktan', 1, true);
    let topp = 0, tid = 0, start = true;
    kor(v, 3, ...([0, 1].map((n) => () => (n === i ? { ...STILLA, hopp: start ? 1 : 0, hallerHopp: simma } : STILLA)) as [() => Styrning, () => Styrning]), (w) => { start = false; topp = Math.max(topp, w.hundar[i].y); if (!w.hundar[i].paMarken) tid += INST.steg; });
    return { topp, tid };
  };
  for (const i of [0, 1] as const) {
    const vanligt = await flyg(i, false), simmar = await flyg(i, true), hojd = i ? 1.6 : 1.25;
    expect(vanligt.topp / hojd).toBeGreaterThan(1.8);
    expect(vanligt.topp / hojd).toBeLessThan(2.2);
    expect(vanligt.tid).toBeGreaterThan(0.85);
    expect(simmar.tid).toBeGreaterThan(vanligt.tid + 0.2);
    // Men aldrig så högt att klippan går att hoppa upp på.
    expect(simmar.topp).toBeLessThan(KLIPPAN.topp - 0.3);
  }
});
test('den som missar singlar ner och är strax uppe igen, på samma sida', async () => {
  const v = await borja('landaren', 0);
  for (const i of [0, 1] as const) {
    // Vännen står bredvid, för ingen kommer längre bort från den än `isarMax`.
    stall(v, i, i ? 1.5 : -1.5, START - 11);
    stall(v, i ? 0 : 1, i ? -3 : 3, START - 9);
    let lagst = 0;
    // Rakt ut utan att hoppa. En spelare kan gå ut över kanten, det gör aldrig datorns hund.
    v.auto[0] = v.auto[1] = false;
    kor(v, 0.1);
    const ut = (n: number) => () => (n === i && lagst > -0.2 ? { ...STILLA, z: -1 } : STILLA);
    const t = kor(v, 6, ut(0), ut(1), (w) => { lagst = Math.min(lagst, w.hundar[i].y); return lagst < -2 && w.hundar[i].paMarken; });
    expect(lagst).toBeGreaterThan(-I.fall.djup - 0.1);
    expect(t).toBeLessThan(3.5);
    expect(v.hundar[i].z).toBeGreaterThan(START - 13);
    expect(v.hundar[i].y).toBeCloseTo(0, 1);
    expect(v.hundar[i].bubbla).toBe(0);
  }
});

// ---------- Månlandaren ----------
/** Håller i armen och vrider den mot målet, så långt som `fel` ifrån. */
const vrider = (fel = 0) => (w: Varld): Styrning => { const { landaren: l } = R(w), f = Math.max(-1, Math.min(1, (l.mal + fel - l.a) * 4)); return { ...haller, x: -f * Math.cos(l.a), z: -f * Math.sin(l.a) }; };
/** Echo inne vid fönstret och Kåda vid armen. */
const vidLandaren = async () => {
  const v = await borja('landaren', 0, true), { landaren: l } = R(v), [sx, , sz] = l.d.stege;
  stall(v, 0, l.d.x + sx, l.d.z + sz);
  stall(v, 1, ...l.vidArmen());
  v.steg([tryck(), haller]);
  kor(v, 4, undefined, () => haller, () => l.inne);
  return { v, l };
};
test('landaren vaknar när Kåda vrider parabolen rätt tre gånger och Echo trycker när alla lampor lyser', async () => {
  const { v, l } = await vidLandaren();
  expect({ inne: l.inne, haller: l.halls, lage: l.lage }).toEqual({ inne: true, haller: true, lage: 'soker' });
  const farter: number[] = [];
  for (let n = 0; n < 3; n++) {
    expect(l.hittat).toBe(n);
    // Målet far fortare för varje gång. Det första hänger still.
    let forr = l.mal, fort = 0;
    const t = kor(v, 14, () => (l.redo ? tryck() : STILLA), vrider(), () => { if (l.hittat === n) fort = Math.max(fort, Math.abs(l.mal - forr) / INST.steg); forr = l.mal; return l.hittat > n; });
    expect({ n, snabbt: t < 9 }).toEqual({ n, snabbt: true });
    farter.push(fort);
  }
  expect(farter[0]).toBe(0);
  expect(farter[2]).toBeGreaterThan(farter[1] * 1.3);
  expect(l.lage).toBe('vaknar');
  expect(kor(v, 8, undefined, undefined, () => l.lage === 'klar')).toBeLessThan(6);
  // Echo har hoppat ut och kan gå därifrån.
  expect({ ute: v.hundar[0].ombord, pa: v.hundar[0].paMarken, y: Math.round(v.hundar[0].y) }).toEqual({ ute: '', pa: true, y: 0 });
});
test('den som trycker för tidigt vid fönstret får vänta en halv sekund, och efter några missar blir det lättare', async () => {
  const { v, l } = await vidLandaren();
  // Fyra lampor räcker inte.
  kor(v, 4, undefined, vrider(0.22), () => l.lampor === 4 && Math.abs(l.va) < 0.05);
  expect(l.lampor).toBe(4);
  v.steg([tryck(), vrider(0.22)(v)]);
  kor(v, 0.1, undefined, vrider(0.22));
  expect({ lampor: l.lampor, hittat: l.hittat }).toEqual({ lampor: 0, hittat: 0 });
  expect(kor(v, 2, undefined, vrider(0.22), () => l.lampor === 4)).toBeLessThan(0.6);
  // Efter några försök till lyser den femte också, fast den inte pekar bättre.
  for (let n = 0; n < 3; n++) kor(v, 0.7, () => tryck(), vrider(0.22), () => false), kor(v, 0.8, undefined, vrider(0.2));
  expect(l.lampor).toBe(5);
});
test('ingen hund får liv i landaren på egen hand, och ingen blir fast där', async () => {
  for (const bara of [0, 1] as const) {
    const v = await borja('landaren', 0), k = new Kompis(true), { landaren: l } = R(v);
    kor(v, 25, bara ? undefined : (w) => k.las(w, 0), bara ? (w) => k.las(w, 1) : undefined);
    expect({ bara, hittat: l.hittat, lage: l.lage === 'klar' }).toEqual({ bara, hittat: 0, lage: false });
  }
  // Ut kommer Echo när som helst med ett hopp, och in igen genom att trycka vid stegen.
  const { v, l } = await vidLandaren();
  v.steg([{ ...STILLA, hopp: 1 }, STILLA]);
  expect(kor(v, 4, undefined, undefined, () => !v.hundar[0].ombord && v.hundar[0].paMarken)).toBeLessThan(2.5);
  expect(l.lage).toBe('soker');
  // Armen knuffar undan den som står i vägen i stället för att gå igenom den.
  stall(v, 0, ...l.pa(l.d.arm * 0.7));
  const [x, z] = [v.hundar[0].x + 0.4, v.hundar[0].z];
  stall(v, 0, x, z);
  kor(v, 2, undefined, vrider());
  const h = v.hundar[0], ut = [-Math.sin(l.a), Math.cos(l.a)], dx = h.x - l.d.mast[0], dz = h.z - l.d.mast[1];
  expect(Math.abs(dx * ut[1] - dz * ut[0])).toBeGreaterThan(0.4);
});
test('datorns hund klarar båda sysslorna vid landaren, men gör dem inte åt spelaren', async () => {
  for (const dator of [0, 1] as const) {
    const v = await borja('landaren', 0), { landaren: l } = R(v);
    expect({ dator, snabbt: spelaTill(v, 'landaren', 60, dator) < 32 }).toEqual({ dator, snabbt: true });
    expect(l.lage).toBe('klar');
  }
});

test('blåset lyfter Kåda men aldrig den som själv skäller', async () => {
  const v = await borja('lyktan', 1), { blas, varelser } = R(v).d, [vx, vz] = varelser[blas.varelse];
  // Echo skäller så nära hålet som det går och springer dit direkt.
  stall(v, 0, vx + 5.8 * Math.cos(0.25), vz - 5.8 * Math.sin(0.25));
  stall(v, 1, 0, 21);
  let forst = true, hogst = 0;
  kor(v, 4, (w) => (forst ? ((forst = false), tryck()) : mot(w, 0, blas.x, blas.z)), undefined, (w) => void (hogst = Math.max(hogst, w.hundar[0].y)));
  expect(hogst).toBeLessThan(1);
  // Står Kåda redan där flyger han upp på klippan.
  stall(v, 1, blas.x, blas.z);
  stall(v, 0, vx + 1.5, vz + 1.5);
  kor(v, 2.5, undefined, undefined);
  let n = 0;
  kor(v, 2.5, () => (n++ ? STILLA : tryck()), (w) => (w.hundar[1].y > 1 ? { ...STILLA, z: -1 } : STILLA));
  expect(v.hundar[1].y).toBeCloseTo(KLIPPAN.topp, 1);
  expect(v.hundar[1].z).toBeLessThan(KLIPPAN.z);
});
test('hissen bär Echo upp först när Kåda har dragit ner den och släppt', async () => {
  const v = await borja('lyktan', 1), q = R(v).sten('hissen');
  stall(v, 1, 0.4, 7.3, KLIPPAN.topp);
  stall(v, 0, q.x, q.z + 3.4);
  // Utan Kåda är den för hög, hur mycket Echo än hoppar.
  let hogst = 0;
  kor(v, 4, (w) => ({ ...mot(w, 0, q.x, q.z, true), hallerHopp: true }), undefined, (w) => void (hogst = Math.max(hogst, w.hundar[0].y)));
  expect(hogst).toBeLessThan(KLIPPAN.topp - 0.5);
  stall(v, 0, q.x, q.z + 3.4);
  kor(v, 1.6, undefined, () => haller);
  expect(q.topp).toBeLessThan(1.1);
  kor(v, 2, (w) => mot(w, 0, q.x, q.z, true), () => haller, (w) => q.under(w.hundar[0]) && w.hundar[0].paMarken);
  expect(q.under(v.hundar[0])).toBe(true);
  kor(v, 2);
  expect(v.hundar[0].y).toBeCloseTo(KLIPPAN.topp, 1);
  // Släpper han innan Echo är på far den bara upp igen, och går att dra ner på nytt.
  stall(v, 0, 0, 21);
  kor(v, 1.6, undefined, () => haller);
  expect(q.topp).toBeLessThan(1.1);
  kor(v, 2);
  expect(q.topp).toBeCloseTo(KLIPPAN.topp, 1);
});
test('svansen bär bara den som hoppar ihop med vännen, och går att släppa när som helst', async () => {
  const v = await borja('svansen', 1, true), q = R(v).svans('svansen'), [a, b] = [q.plats(0), q.plats(1)];
  stall(v, 0, ...([a[0], a[2], a[1]] as [number, number, number]));
  stall(v, 1, ...([b[0], b[2], b[1]] as [number, number, number]));
  let n = 0;
  const forst = (s: Styrning) => () => (n < 2 ? s : STILLA);
  kor(v, 0.8, forst(tryck()), forst(tryck()), () => void n++);
  expect(v.hundar.map((h) => h.ombord)).toEqual(['svansen', 'svansen']);
  // Bara den ena hoppar: ett litet hopp på stället.
  const ensam = (i: number, t: number) => { let k = 0; kor(v, t, () => (i === 0 && !k++ ? { ...STILLA, hopp: 1 } : STILLA), () => (i === 1 && !k++ ? { ...STILLA, hopp: 1 } : STILLA)); };
  ensam(0, 1.6);
  ensam(1, 1.6);
  expect(q.f).toBe(-1);
  expect(q.nu).toBe(0);
  // Den ena släpper och tar tag igen.
  let k = 0;
  kor(v, 0.3, () => (k++ ? STILLA : tryck()));
  expect(v.hundar[0].ombord).toBe('');
  kor(v, 0.8);
  k = 0;
  kor(v, 0.8, () => (k++ ? STILLA : tryck()));
  expect(v.hundar[0].ombord).toBe('svansen');
  // Hoppar de inom en sekund flyger de till stenen i mitten.
  ensam(0, 0.7);
  ensam(1, 4.5);
  expect(q.nu).toBe(1);
  v.hundar.forEach((h) => expect(h.y).toBeGreaterThan(MELLAN.topp - 0.7));
  // Där kan de släppa, gå runt lite och ta tag igen.
  k = 0;
  kor(v, 1, () => (k ? STILLA : tryck()), () => (k++ ? STILLA : tryck()));
  expect(v.hundar.map((h) => h.ombord)).toEqual(['', '']);
  v.hundar.forEach((h) => expect(h.y).toBeCloseTo(MELLAN.topp, 0));
  v.auto[0] = v.auto[1] = true;
  expect(spelaTill(v, 'svansen')).toBeLessThan(15);
});
test('ramlar en av dem ner från stenen i mitten kommer den upp på den igen', async () => {
  const v = await borja('svansen', 1), q = R(v).svans('svansen');
  spelaTill(v, 'svansen', 0.1);
  const k = [new Kompis(true), new Kompis(true)];
  kor(v, 14, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => q.nu === 1 && q.f < 0);
  for (const i of [0, 1] as const) {
    v.auto[i] = false;
    if (v.hundar[i].ombord) q.slapp(v.hundar[i], i);
    stall(v, i, MELLAN.x + (i ? 1.8 : -1.8), MELLAN.z, MELLAN.topp);
    kor(v, 0.3);
    let lagst = 9;
    const ut = (n: number) => () => (n === i && lagst > 0 ? { ...STILLA, x: i ? 1 : -1 } : STILLA);
    kor(v, 6, ut(0), ut(1), (w) => { lagst = Math.min(lagst, w.hundar[i].y); return lagst < -2 && w.hundar[i].paMarken; });
    expect(lagst).toBeLessThan(-2);
    expect(Math.hypot(v.hundar[i].x - MELLAN.x, v.hundar[i].z - MELLAN.z)).toBeLessThan(MELLAN.r);
    v.auto[i] = true;
  }
  expect(spelaTill(v, 'svansen')).toBeLessThan(15);
});

test('bron av skall: släpper Kåda för tidigt singlar Echo bara ner, och de kan prova igen', async () => {
  const v = await borja('bron', 2), b = R(v).bro, k = [new Kompis(true), new Kompis(true)];
  kor(v, 20, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => b.lage === 'slak' && b.spand > 0.95 && v.hundar[0].z < -128);
  expect(v.hundar[0].z).toBeLessThan(-127);
  // Mitt på bron släpper han.
  let ner = 0;
  kor(v, 4, (w) => ({ ...STILLA, z: w.hundar[0].y > -0.3 && !ner ? -0.2 : 0 }), () => STILLA, (w) => { ner = Math.min(ner, w.hundar[0].y); return ner < -2 && w.hundar[0].paMarken; });
  expect(ner).toBeLessThan(-2);
  expect(v.hundar[0].z).toBeGreaterThan(-123.5);
  expect(b.lage).toBe('slak');
  v.auto[1] = true;
  expect(spelaTill(v, 'bron')).toBeLessThan(12);
  // Nu sitter den kvar utan att någon håller i den.
  kor(v, 3);
  expect(b.spand).toBeGreaterThan(0.95);
});
test('bron: skällen hjälper inte om Kåda inte står beredd, och Kåda kommer inte över utan skall', async () => {
  const v = await borja('bron', 2), b = R(v).bro;
  stall(v, 0, 0, -117.6);
  stall(v, 1, 4, -121);
  v.hundar[0].vinkel = Math.PI;
  let n = 0;
  kor(v, 3, () => (n++ % 60 ? STILLA : tryck()));
  expect(b.lage).toBe('tom');
  stall(v, 1, ...b.plats(false));
  stall(v, 0, 8, -112);
  kor(v, 3, undefined, () => haller);
  expect(b.lage).toBe('tom');
  expect(v.hundar[1].z).toBeGreaterThan(-123);
});
test('stjärnbarnet som tittar bort märker inget skall bakifrån', async () => {
  const v = await borja('lyktan2', 2), l = R(v).d.lyktor[1];
  stall(v, 1, 0, -140);
  // Från alla håll på ön, rakt mot det.
  for (const [x, z] of [[l.x, -150], [0, -153], [9, -153], [11, -156.8], [-3, -156.8]]) {
    stall(v, 0, x, z);
    v.hundar[0].vinkel = Math.atan2(l.x - x, l.z - z);
    let n = 0;
    kor(v, 2.4, () => (n++ ? STILLA : tryck()));
    expect(R(v).vakna.has('lyktan2')).toBe(false);
  }
  stall(v, 0, -0.6, -152);
  expect(spelaTill(v, 'lyktan2')).toBeLessThan(12);
});

test('på planeten pekar spaken åt det håll hunden går i bilden, även upp och ner', async () => {
  const v = await borja('planeten', 2), e = R(v), k = [new Kompis(true), new Kompis(true)];
  v.hundar.forEach((_, i) => stall(v, i as 0 | 1, e.d.planet.pa[i][0], e.d.planet.pa[i][1]));
  e.vakna.add('lyktan2');
  kor(v, 14, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => e.planet.pussel === 0);
  expect(e.planet.pa).toEqual([true, true]);
  for (const x of [1, -1]) {
    const fore = v.hundar.map((h) => h.x);
    kor(v, 0.25, () => ({ ...STILLA, x }), () => ({ ...STILLA, x }));
    v.hundar.forEach((h, i) => expect({ i, x, rakt: Math.sign(h.x - fore[i]) }).toEqual({ i, x, rakt: x }));
  }
  // Echo är på ovansidan och Kåda på undersidan.
  expect(v.hundar[0].y).toBeGreaterThan(e.planet.y);
  expect(v.hundar[1].y).toBeLessThan(e.planet.y);
  expect(Math.abs(v.hundar[1].lutar!)).toBeGreaterThan(2);
  // Ingen kommer runt till den andras sida.
  kor(v, 4, () => ({ ...STILLA, x: 1, z: 1 }), () => ({ ...STILLA, x: -1, z: 1 }));
  expect(v.hundar[0].y).toBeGreaterThan(e.planet.y);
  expect(v.hundar[1].y).toBeLessThan(e.planet.y);
  expect(spelaTill(v, 'planeten')).toBeLessThan(40);
});
test('hoppet upp på planeten och ner igen är en mjuk båge: aldrig ett ryck, aldrig genom planeten, och Kåda landar på sidan och springer runt kanten', async () => {
  const v = await borja('planeten', 2), { planet: p } = R(v), forr = v.hundar.map((h) => ({ ...h })), sidan = [false, false], hopp = [0, 0];
  v.hundar.forEach((_, i) => stall(v, i as 0 | 1, p.d.pa[i][0], p.d.pa[i][1]));
  v.hundar.forEach((h, i) => (forr[i] = { ...h }));
  const k = [new Kompis(true), new Kompis(true)];
  let ryck = 0, vridning = 0, inne = 9, uppe = 0;
  kor(v, 40, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => {
    v.hundar.forEach((h, i) => {
      const f = forr[i], iLuften = p.sprang[i]?.del === 'luft';
      if (p.sprang[i] || p.loper[i] !== null) {
        ryck = Math.max(ryck, Math.hypot(h.x - f.x, h.y - f.y, h.z - f.z));
        if (h.lutar !== undefined && f.lutar !== undefined) vridning = Math.max(vridning, Math.abs(Math.atan2(Math.sin(h.lutar - f.lutar), Math.cos(h.lutar - f.lutar))));
      }
      if (iLuften) {
        hopp[i]++;
        // I höjd med planeten är tassarna och kroppen alltid utanför den.
        const m = v.typer[i].kropp.hojd, ut = [0, 0.5, 1].map((q) => Math.hypot(h.x - Math.sin(h.lutar!) * m * q - p.x, h.y + Math.cos(h.lutar!) * m * q - p.y));
        if (Math.abs(h.z - p.z) < 0.4) inne = Math.min(inne, ...ut);
        if (i === 0) uppe = Math.max(uppe, h.y);
      }
      if (i === 1 && p.pa[1] && !p.sprang[1] && Math.abs(p.hund[1].v - 1.9) < 0.15) sidan[p.nr ? 1 : 0] = true;
      forr[i] = { ...h };
    });
    return p.nr > 4;
  });
  expect(p.nr).toBe(5);
  // Båda är i luften i över två sekunder, upp och ner sammanlagt.
  for (const n of hopp) expect(n * INST.steg).toBeGreaterThan(2);
  expect(ryck).toBeLessThan(0.25);
  expect({ vridning: vridning < 0.09, utanfor: inne > I.planet.r - 0.02, over: uppe > p.d.y + I.planet.r + 0.4 }).toEqual({ vridning: true, utanfor: true, over: true });
  expect(sidan).toEqual([true, true]);
  // Nere på marken står de upp igen.
  kor(v, 0.5);
  for (const h of v.hundar) expect({ y: Math.round(h.y * 10) / 10, lutar: h.lutar }).toEqual({ y: 0, lutar: undefined });
});
test('stenen som skymde stjärnbarnet glider undan när det har vaknat, så att den inte skymmer planeten', async () => {
  const v = await borja('lyktan2', 2), s = R(v).sten('vandaren');
  spelaTill(v, 'lyktan2');
  kor(v, 5);
  expect(Math.hypot(s.x - s.s.bort!.x, s.z - s.s.bort!.z)).toBeLessThan(0.3);
});
test('tefatet står still utan den ena, och glider hem om Kåda släpper', async () => {
  const v = await borja('tefatet', 3), t = R(v).tefat, [z0, z1] = t.d.z;
  const stig = (i: 0 | 1) => { stall(v, i, ...t.d.pa[i]); let n = 0; kor(v, 1.4, () => (i === 0 && !n++ ? tryck() : STILLA), () => (i === 1 && !n++ ? tryck() : STILLA)); };
  stig(0);
  expect(v.hundar[0].ombord).toBe('tefatet');
  // Echo skäller ensam. Inget händer, och det går att hoppa av igen.
  let n = 0;
  kor(v, 3, () => (n++ % 60 ? STILLA : tryck()));
  expect(t.z).toBe(z0);
  n = 0;
  kor(v, 1.2, () => (n++ ? STILLA : { ...STILLA, hopp: 1 }));
  expect(v.hundar[0].ombord).toBe('');
  stig(0);
  stig(1);
  expect(t.lage).toBe('seglar');
  // Utan att någon håller i kommer de aldrig långt.
  let langst = z0;
  n = 0;
  kor(v, 8, () => (n++ % 50 ? STILLA : tryck()), undefined, () => void (langst = Math.min(langst, t.z)));
  expect(langst).toBeGreaterThan(z0 - 0.5);
  // Med Kåda i svansen går det framåt. Släpper han halvvägs glider de hem igen.
  n = 0;
  kor(v, 3, () => (n++ % 60 ? STILLA : tryck()), () => haller);
  expect(t.z).toBeLessThan(z0 - 6);
  kor(v, 9);
  expect(t.z).toBe(z0);
  n = 0;
  const tid = kor(v, 20, () => (n++ % 60 ? STILLA : tryck()), () => haller, () => t.lage === 'klar');
  expect(tid).toBeLessThan(12);
  expect(t.z).toBe(z1);
  v.hundar.forEach((h) => expect(h.z).toBeLessThan(-263));
});

test('stjärnan grymtar bara om skallet kommer fel väg', async () => {
  const v = await borja('stjarnan', 3), s = R(v).stjarnan, hande: string[] = [];
  stall(v, 1, 0, -270);
  for (let k = 0; k < 9; k++) {
    const a = -0.55 + (k / 8) * 1.1 + (k % 2 ? 1.2 : 0), r = 8;
    stall(v, 0, KRATERN.x + Math.sin(a) * r, KRATERN.z + Math.cos(a) * r);
    v.hundar[0].vinkel = Math.atan2(s.x - v.hundar[0].x, s.z - v.hundar[0].z);
    let n = 0;
    kor(v, 1.6, () => (n++ ? STILLA : tryck()));
    for (const h of v.handelser.splice(0)) hande.push(h.typ);
  }
  expect(s.vaken).toBe(0);
  expect(hande.filter((h) => h === 'rymd:hmpf').length).toBeGreaterThan(4);
});
test('de tre väckningarna går att lösa från vilken plats som helst i kratern', async () => {
  for (const [a, b] of [[[6, 6], [-6, 6]], [[-8, -3], [8, -4]], [[0, 9], [0, -8]]]) {
    const v = await borja('stjarnan', 3);
    stall(v, 0, KRATERN.x + a[0], KRATERN.z + a[1]);
    stall(v, 1, KRATERN.x + b[0], KRATERN.z + b[1]);
    for (const id of ['vackning1', 'vackning2', 'vackning3']) expect({ a, id, snabbt: spelaTill(v, id) < 22 }).toEqual({ a, id, snabbt: true });
    expect(R(v).stjarnan.vaken).toBe(3);
  }
});
test('släpper Kåda stenen mitt i en väckning går det att börja om', async () => {
  for (const [id, sten] of [['vackning1', 'spegeln'], ['vackning2', 'proppen'], ['vackning3', 'ballongen']]) {
    const v = await borja('stjarnan', 3), k = [new Kompis(true), new Kompis(true)], q = R(v).sten(sten);
    stall(v, 0, 0, KRATERN.z + 9);
    stall(v, 1, 1.5, KRATERN.z + 9);
    kor(v, 60, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), (w) => w.moment()?.id === id && q.stilla);
    expect(q.stilla).toBe(true);
    kor(v, 2.5);
    expect(q.halls).toBe(false);
    expect({ id, snabbt: spelaTill(v, id) < 20 }).toEqual({ id, snabbt: true });
  }
});
test('under stjärnan når bara den ut till godiset som gungar åt samma håll som vännen', async () => {
  const langst = async (a: number, b: number) => {
    const v = await borja('stjarnan', 3), s = R(v).stjarnan;
    Object.assign(s, { lage: 'vantar', vaken: 3 });
    [s.x, s.y, s.z] = s.d.vag[0];
    v.hundar.forEach((h, i) => { stall(v, i as 0 | 1, ...s.d.tar[i]); s.gor(h, i as 0 | 1, 'stjarna'); });
    let ut = 0;
    const gunga = (kraft: number) => () => ({ ...STILLA, x: kraft * (s.om >= 0 ? 1 : -1) });
    kor(v, 14, gunga(a), gunga(b), () => { ut = Math.max(ut, Math.abs(s.phi)); return s.lage !== 'flyger' && s.lage !== 'vantar'; });
    return Math.sin(Math.min(ut, 1.5)) * I.stjarna.rep;
  };
  const [ihop, ensam, emot] = await Promise.all([langst(1, 1), langst(1, 0), langst(1, -1)]);
  expect(ihop).toBeGreaterThan(3.4);
  expect(ensam).toBeLessThan(1.9);
  expect(emot).toBeLessThan(1);
});
test('stenarna som lyser väntar på vännen, och den som ramlar kommer ikapp', async () => {
  const v = await borja('stenarna', 4), q = R(v).ljusstenar;
  // Echo ensam kommer inte längre än till sin första.
  stall(v, 0, LJUSSTENAR[0][0], LJUSSTENAR[0][1], 0.02);
  stall(v, 1, 5, -417);
  kor(v, 2);
  expect(q.natt).toBe(0);
  expect(q.upp[1]).toBe(1);
  expect(q.upp[2]).toBe(0);
  const k = [new Kompis(true), new Kompis(true)];
  kor(v, 14, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => q.natt >= 3);
  expect(q.natt).toBeGreaterThanOrEqual(3);
  // Kåda ramlar mitt på vägen. De som redan lyser finns kvar.
  stall(v, 1, 6, -433, -0.9);
  expect(spelaTill(v, 'stenarna')).toBeLessThan(20);
  expect(q.klar).toBe(true);
  expect(q.upp.every((u) => u > 0)).toBe(true);
});
test('färden: den som svingar sig igenom ringarna ihop kommer fram fortare, och ingen kan missa så att det tar stopp', async () => {
  const fard = async (a: (k: Kompis, w: Varld) => Styrning, b: (k: Kompis, w: Varld) => Styrning) => {
    const v = await borja('stjarnan', 3), s = R(v).stjarnan, k = [new Kompis(true), new Kompis(true)];
    Object.assign(s, { lage: 'vantar', vaken: 3 });
    [s.x, s.y, s.z] = s.d.vag[0];
    v.hundar.forEach((h, i) => { stall(v, i as 0 | 1, ...s.d.tar[i]); s.gor(h, i as 0 | 1, 'stjarna'); });
    const tid = kor(v, 40, (w) => a(k[0], w), (w) => b(k[1], w), () => s.lage === 'klar');
    return { tid, ringar: s.tagna, godis: v.godis.size };
  };
  const van = (i: 0 | 1) => (k: Kompis, w: Varld) => k.las(w, i), ihop = await fard(van(0), van(1)), inget = await fard(() => STILLA, () => STILLA), antal = I.stjarna, ringar = R(await borja('stjarnan', 3)).stjarnan.d.ringar.length;
  expect(antal.ringfart).toBeGreaterThan(0);
  expect(ihop.ringar).toBe(ringar);
  expect(ihop.tid).toBeLessThan(22);
  expect(ihop.godis).toBeGreaterThanOrEqual(ringar);
  // Den sista ringen hänger mitt i vägen och är så stor att alla kommer igenom.
  expect(inget.ringar).toBe(1);
  expect(inget.tid).toBeLessThan(30);
  expect(inget.tid).toBeGreaterThan(ihop.tid + 5);
  for (const ensam of [await fard(van(0), () => STILLA), await fard(() => STILLA, van(1))]) expect(ensam.ringar).toBe(1);
});
test('färden: den som reagerar sent och ibland åt fel håll kommer ändå igenom de flesta ringarna', async () => {
  const v = await borja('stjarnan', 3), s = R(v).stjarnan, sen: Styrning[][] = [[], []], k = [new Kompis(true), new Kompis(true)];
  Object.assign(s, { lage: 'vantar', vaken: 3 });
  [s.x, s.y, s.z] = s.d.vag[0];
  v.hundar.forEach((h, i) => { stall(v, i as 0 | 1, ...s.d.tar[i]); s.gor(h, i as 0 | 1, 'stjarna'); });
  // Båda är en halv sekund efter, var och en på sitt sätt.
  const trog = (i: 0 | 1) => (w: Varld) => { sen[i].push(k[i].las(w, i)); return sen[i].length > 24 + i * 12 ? sen[i].shift()! : STILLA; };
  kor(v, 40, trog(0), trog(1), () => s.lage === 'klar');
  expect(s.tagna).toBeGreaterThanOrEqual(4);
});
test('doften: de ylar två gånger, och var och en lägger sina tre saker i ringen', async () => {
  const v = await borja('slut', 4), d = R(v).doften, k = [new Kompis(true), new Kompis(true)], hande: string[] = [], lagda: number[][] = [[], []];
  let borjan = 0;
  const tid = kor(v, 60, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), (w) => {
    for (const h of w.handelser.splice(0)) {
      if (h.typ === 'rymd:ylar') borjan = w.stegNr * INST.steg;
      if (['rymd:ylar', 'rymd:tass', 'rymd:kassen', 'rymd:doften', 'yl'].includes(h.typ)) hande.push(h.typ);
      if (h.typ === 'rymd:ton' && d.lage === 'saker') lagda[h.hund!].push(h.nr!);
    }
    return w.klar;
  });
  expect(v.klar).toBe(true);
  expect(hande).toEqual(['rymd:ylar', 'rymd:tass', 'rymd:kassen', 'rymd:doften', 'yl']);
  // Tre var, och tonerna stiger hur de än turas om.
  expect(lagda.map((q) => q.length)).toEqual([3, 3]);
  expect(lagda.flat().sort()).toEqual([0, 1, 2, 3, 4, 5]);
  expect(d.lagd.every((t) => t > 0)).toBe(true);
  // Från det första ylet till det andra.
  expect(tid - borjan).toBeLessThan(16);
});
test('doften: ingen kan lägga vännens saker, och muggen öppnar sig först när ringen är hel', async () => {
  for (const jag of [0, 1] as const) {
    const v = await borja('slut', 4), d = R(v).doften, k = [new Kompis(true), new Kompis(true)], van = jag ? 0 : 1;
    kor(v, 30, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => d.lage === 'saker');
    // Den ena går hela varvet runt, på alla sex platserna. Vännen sitter kvar långt bort.
    stall(v, van, 8, -455);
    for (let varv = 0; varv < 2; varv++) for (let n = 0; n < 6; n++) { const [x, z] = d.plats(n); stall(v, jag, x, z); kor(v, 0.5); }
    expect(d.lagd.map((t, n) => (t >= 0 ? d.vems(n) : -1)).filter((q) => q >= 0)).toEqual([jag, jag, jag]);
    expect([d.lage, d.mugg[jag], d.mugg[van]]).toEqual(['saker', true, false]);
    kor(v, 8, van ? undefined : (w) => k[0].las(w, 0), van ? (w) => k[1].las(w, 1) : undefined, () => d.lage === 'doft');
    expect(d.lage).toBe('doft');
  }
});
test('doften: Kåda kan inte resa sig själv, men behöver bara vänta tills Echo kommer', async () => {
  const v = await borja('slut', 4), d = R(v).doften, k = [new Kompis(true), new Kompis(true)];
  kor(v, 30, (w) => (d.lage === 'fore' ? k[0].las(w, 0) : STILLA), (w) => k[1].las(w, 1), () => d.lage === 'ledsen' && d.ligger > 0.95);
  stall(v, 0, 8, -455);
  kor(v, 4, undefined, () => ({ ...STILLA, x: 1, formaga: 1 }));
  expect(d.lage).toBe('ledsen');
  expect(d.ligger).toBe(1);
  kor(v, 4, (w) => mot(w, 0, ...d.d.ligger[1]), undefined, () => d.lage === 'trost');
  expect(d.lage).toBe('trost');
  kor(v, 4);
  expect(d.lage).toBe('saker');
  expect(d.ligger).toBe(0);
});
describe('det som syns går att stöta emot', () => {
  /** Går rakt mot mitten från fyra håll och ger hur nära den kom. */
  const narmast = async (i: 0 | 1, x: number, z: number, start: number, v: Varld) => {
    let bast = 99;
    v.auto[0] = v.auto[1] = false;
    for (const a of [0, 1, 2, 3]) {
      const h = v.hundar[i], fran: [number, number] = [x + Math.sin(a * 1.57 + 0.4) * start, z + Math.cos(a * 1.57 + 0.4) * start];
      stall(v, i ? 0 : 1, x > 0 ? -11 : 11, z + 6);
      stall(v, i, ...fran);
      kor(v, 1.6, i ? undefined : (w) => mot(w, 0, x, z), i ? (w) => mot(w, 1, x, z) : undefined);
      bast = Math.min(bast, Math.hypot(h.x - x, h.z - z));
    }
    return bast;
  };
  test.each([['osten', 1], ['muggen', 4]] as const)('%s', async (vad, skal) => {
    for (const i of [0, 1] as const) {
      const v = await skapa(vidSkal(skal, lostaFore(manen, skal))), r = R(v), { x, z, r: rad } = vad === 'osten' ? r.d.ost : { ...r.d.doft, r: 0.55 }, bred = v.typer[i].kropp.radie;
      expect(await narmast(i, x, z, 2.4, v)).toBeGreaterThan(rad * 0.92 + bred - 0.12);
    }
  });
  test('kullarna uppe på klippan och vallen runt den sista kratern', async () => {
    const v = await skapa(vidSkal(2, lostaFore(manen, 2))), w = await skapa(vidSkal(4, lostaFore(manen, 4)));
    for (const [x, z, r] of [KULLAR[0], KULLAR[1]].map(([x, , z, r]) => [x, z, r])) for (const i of [0, 1] as const) {
      stall(v, i, x > 0 ? x - 4 : x + 4, z, KLIPPAN.topp);
      kor(v, 2, i ? undefined : (q) => mot(q, 0, x, z), i ? (q) => mot(q, 1, x, z) : undefined);
      expect(Math.hypot(v.hundar[i].x - x, v.hundar[i].z - z)).toBeGreaterThan(r + v.typer[i].kropp.radie - 0.15);
    }
    for (const a of [1.4, 2.2, 3.1, -2.4, -1.5]) {
      stall(w, 0, RINGEN.x + Math.sin(a) * 9, RINGEN.z + Math.cos(a) * 9);
      kor(w, 2.5, (q) => mot(q, 0, RINGEN.x + Math.sin(a) * 18, RINGEN.z + Math.cos(a) * 18));
      expect(Math.hypot(w.hundar[0].x - RINGEN.x, w.hundar[0].z - RINGEN.z)).toBeLessThan(12.8);
    }
  });
  test('sakerna i ringen får sin kropp när de har landat och platsen är fri', async () => {
    const v = await borja('slut', 4), d = R(v).doften, k = [new Kompis(true), new Kompis(true)];
    kor(v, 60, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => d.lage === 'doft' && d.t > 1);
    v.auto[0] = v.auto[1] = false;
    for (let n = 0; n < 6; n++) {
      const [x, z] = d.plats(n), ut = 1.7, l = Math.hypot(x - RINGEN.x, z - RINGEN.z), fran: [number, number] = [x + ((x - RINGEN.x) / l) * ut, z + ((z - RINGEN.z) / l) * ut];
      stall(v, 1, 9, RINGEN.z + 6);
      stall(v, 0, ...fran);
      kor(v, 1.2, (w) => mot(w, 0, x, z));
      expect({ n, stopp: Math.hypot(v.hundar[0].x - x, v.hundar[0].z - z) > 0.6 }).toEqual({ n, stopp: true });
    }
  });
});
test('osten blir en månskära först när båda har ätit', async () => {
  const v = await borja('lyktan', 1), e = R(v), { x, z } = e.d.ost;
  stall(v, 0, x - 1.6, z);
  stall(v, 1, x, z + 1.7);
  let n = 0;
  kor(v, 4, () => (n++ % 50 ? STILLA : tryck()));
  expect(e.ost.bett).toEqual([I.hyss.ost, 0]);
  expect(e.ost.klar).toBe(false);
  n = 0;
  kor(v, 4, undefined, () => (n++ % 50 ? STILLA : tryck()));
  expect(e.ost.klar).toBe(true);
});
test('datorns hund hänger med den som vill ha guldbenen, även när den redan har hoppat på tefatet', async () => {
  for (const dator of [0, 1] as const) for (const nr of [0, 1, 2]) {
    const v = await skapa(vidSkal(nr + 1, [...lostaFore(manen, nr + 1), 'meteorerna'])), jag = new Kompis(true, true), ai = new Kompis(), spelar = (i: 0 | 1) => (w: Varld) => (i === dator ? ai : jag).las(w, i);
    if (nr === 2) {
      // Spelaren går fram till tefatet först, så att datorns hund hoppar på, och ångrar sig sedan.
      const jagvid = (w: Varld) => mot(w, dator ? 0 : 1, ...R(w).tefat.d.pa[dator ? 0 : 1]), a = dator ? jagvid : spelar(0), b = dator ? spelar(1) : jagvid;
      expect(kor(v, 12, a, b, (w) => w.hundar[dator].ombord === 'tefatet')).toBeLessThan(11);
    }
    // Det andra ligger på planeten, och dit går vägen över hoppbanan.
    expect([dator, nr, kor(v, 90, spelar(0), spelar(1), (w) => w.ben.has(nr))]).toSatisfy((q: number[]) => q[2] < [60, 75, 45][nr]);
  }
});
test('planeten stiger iväg när de har hoppat av, och är borta om man börjar vid skålen efter', async () => {
  const v = await borja('planeten', 2), { planet } = R(v), y = planet.y;
  spelaTill(v, 'planeten', 90);
  kor(v, 0.5);
  expect(planet.y).toBeGreaterThan(y + 2);
  kor(v, 4);
  expect(planet.borta).toBe(true);
  expect(R(await skapa(vidSkal(3, lostaFore(manen, 3)))).planet.borta).toBe(true);
});

// ---------- Ingen får bli fast ----------
// Varje test ställer hundarna där det en gång har gått snett. Två spelare, och en spelare med datorns hund, ska alltid komma vidare.
const PAR = [undefined, 0, 1];
test('den som står långt ut åt sidan kommer också över kratrarna och bron', async () => {
  for (const [id, skal, z] of [['landningen', 0, START - 13], ['kratern', 1, 29], ['hoppbanan', 2, RAVINEN.fram], ['bron', 2, -123]] as const) for (const x of [-13.4, -10.5, -7, 6.5, 9, 13]) for (const i of [0, 1] as const) {
    // Så långt ut mot kanten som marken bär, med vännen redan på väg.
    const v = await borja(id, skal);
    stall(v, i, x, z + 0.6);
    kor(v, 1.2, ...([0, 1].map((n) => () => (n === i ? { ...STILLA, z: -0.5 } : STILLA)) as [() => Styrning, () => Styrning]));
    stall(v, i ? 0 : 1, 0, z + 3);
    expect({ id, x, i, snabbt: spelaTill(v, id, 60) < (id === 'hoppbanan' ? 45 : 22) }).toEqual({ id, x, i, snabbt: true });
  }
});
test('den som står under hissen när den dras ner kan alltid gå därifrån', async () => {
  const v = await borja('lyktan', 1, true), q = R(v).sten('hissen');
  stall(v, 1, 0.4, 7.3, KLIPPAN.topp);
  stall(v, 0, q.x, q.z);
  kor(v, 2.5, undefined, () => haller);
  expect(q.halls).toBe(true);
  kor(v, 1, () => ({ ...STILLA, x: -1 }), () => haller);
  expect(v.hundar[0].x).toBeLessThan(q.x - 2);
});
test.each([['Kåda', 1], ['Echo', 0]] as const)('klippan: kommer %s upp först får den upp vännen', async (_, forst) => {
  for (const dator of PAR) {
    const v = await borja('lyktan', 1);
    stall(v, forst, 1, 6.5, KLIPPAN.topp);
    stall(v, forst ? 0 : 1, 0, 18);
    expect({ dator, snabbt: spelaTill(v, 'klippan', 40, dator) < 20 }).toEqual({ dator, snabbt: true });
  }
});
test('datorns Kåda tar inte tag i hissen nerifrån bara för att vännen trycker', async () => {
  const v = await borja('lyktan', 1), q = R(v).sten('hissen'), ai = new Kompis();
  stall(v, 1, q.x + 1, q.z + 1.6);
  stall(v, 0, 3, 14);
  let n = 0, tog = false;
  kor(v, 3, () => (n++ === 20 ? tryck() : STILLA), (w) => ai.las(w, 1), (w) => void (tog ||= !!w.hundar[1].fast));
  expect(v.hundar[1].antalFormaga).toBeGreaterThan(0);
  expect(tog).toBe(false);
});
test('datorns Kåda släpper stenen med guldbenet när vännen går till tefatet', async () => {
  const v = await borja('tefatet', 3), ai = new Kompis(), jag = new Kompis(true), { hangben, stenar } = R(v).d, s = stenar.find((q) => q.id === hangben.sten)!;
  stall(v, 0, s.x, s.z + 2.2);
  stall(v, 1, s.x + 4, s.z + 2.6);
  kor(v, 10, undefined, (w) => ai.las(w, 1), (w) => w.hundar[1].fast === s.id);
  expect(v.hundar[1].fast).toBe(s.id);
  expect(kor(v, 30, (w) => jag.las(w, 0), (w) => ai.las(w, 1), () => R(v).tefat.lage === 'seglar')).toBeLessThan(12);
});
test('stenen i en väckning hamnar på sin plats, från vilket håll Kåda än drar den', async () => {
  for (const [id, sten] of [['vackning1', 'spegeln'], ['vackning2', 'proppen']]) for (let n = 0; n < 6; n++) {
    const v = await borja('stjarnan', 3), q = R(v).sten(sten), a = (n / 6) * Math.PI * 2, [x, z] = [KRATERN.x + Math.sin(a) * 8, KRATERN.z + Math.cos(a) * 8];
    R(v).stjarnan.vaken = id === 'vackning1' ? 0 : 1;
    stall(v, 0, 0, KRATERN.z + 5);
    stall(v, 1, x - Math.sin(a) * 2, z - Math.cos(a) * 2);
    Object.assign(q, { x, z });
    expect({ id, n, snabbt: spelaTill(v, id, 40) < 25 }).toEqual({ id, n, snabbt: true });
  }
});
const [S0, S1, , S3] = LJUSSTENAR, [KANT, BORT] = STIGEN;
test.each([
  ['långt ut på stranden', [13.6, KANT - 1.3, 0], [9.2, KANT + 4.7, 0], -1],
  ['Echo måste förbi Kåda vid kanten', [2.7, KANT + 0.4, 0], [2.1, KANT + 0.9, 0], -1],
  ['Kåda på Echos sten', [-1.6, KANT + 1.1, 0], [...S0, 0], -1],
  ['Echo på Kådas huvud ovanför stenen', [...S0, 1.25], [...S0, 0], -1],
  ['Echo på Kådas sten', [...S3, 0], [...S1, 0], 1],
  ['Kåda för långt fram', [-1.6, KANT + 1.1, 0], [...S3, 0], 1],
] as [string, [number, number, number], [number, number, number], number][])('stenarna som lyser: %s', async (_, echo, kada, natt) => {
  for (const dator of PAR) {
    const v = await borja('stenarna', 4), q = R(v).ljusstenar;
    q.natt = natt;
    if (natt > 0) q.upp.fill(1, 0, 4);
    v.steg([STILLA, STILLA]);
    stall(v, 0, ...echo);
    stall(v, 1, ...kada);
    expect({ dator, snabbt: spelaTill(v, 'stenarna', 60, dator) < 35 }).toEqual({ dator, snabbt: true });
  }
});
test('stenarna som lyser: är en av dem över tänds alla, så att den andra kommer efter', async () => {
  for (const over of [0, 1] as const) {
    const v = await borja('stenarna', 4), q = R(v).ljusstenar;
    stall(v, over, 0, BORT - 2);
    stall(v, over ? 0 : 1, 2, KANT + 4);
    kor(v, 1);
    expect(q.upp.every((u) => u === 1)).toBe(true);
    expect(spelaTill(v, 'stenarna')).toBeLessThan(15);
  }
});
test('den som går åt ett annat håll släpper svansen, och datorns hund släpper när den inte behövs', async () => {
  const v = await borja('svansen', 1, true), q = R(v).svans('svansen');
  const ta = (i: 0 | 1) => { const [x, y, z] = q.plats(i); let n = 0; stall(v, i, x, z, y); kor(v, 0.7, () => (!i && !n++ ? tryck() : STILLA), () => (i && !n++ ? tryck() : STILLA)); return v.hundar[i].ombord; };
  for (const i of [0, 1] as const) {
    expect(ta(i)).toBe('svansen');
    // Åt rätt håll händer ingenting förrän de hoppar. Åt sidan släpper den.
    const spak = (s: Partial<Styrning>) => [0, 1].map((n) => () => (n === i ? { ...STILLA, ...s } : STILLA)) as [() => Styrning, () => Styrning];
    kor(v, 1, ...spak({ z: -1 }));
    expect(v.hundar[i].ombord).toBe('svansen');
    kor(v, 0.6, ...spak({ x: 1 }));
    expect(v.hundar[i].ombord).toBe('');
  }
  // Framme på andra sidan råkar datorns hund ta tag i den igen.
  const w = await borja('hoppbanan', 2), sist = R(w).svans('svansen'), [x, y, z] = sist.plats(0), ai = new Kompis();
  stall(w, 0, x, z, y);
  stall(w, 1, 1, -60);
  let n = 0;
  kor(w, 0.5, () => (n++ ? STILLA : tryck()));
  expect(w.hundar[0].ombord).toBe('svansen');
  expect(kor(w, 5, (u) => ai.las(u, 0), undefined, (u) => !u.hundar[0].ombord)).toBeLessThan(3);
});
/** Spelaren gör som `f` säger, och datorns vanliga hund styr den andra. */
const medDatorn = (dator: 0 | 1, f: (v: Varld) => Styrning) => { const ai = new Kompis(); return [0, 1].map((i) => (v: Varld) => (i === dator ? ai.las(v, dator) : f(v))) as [(v: Varld) => Styrning, (v: Varld) => Styrning]; };
test('åker spelaren hem igen med svansen följer datorns hund med, och de kommer över en gång till', async () => {
  for (const dator of [0, 1] as const) {
    const v = await borja('hoppbanan', 2), q = R(v).svans('svansen'), jag = dator ? 0 : 1, [x, , z] = q.plats(jag);
    expect(v.moment()?.id).toBe('hoppbanan');
    stall(v, jag, x, z);
    // Datorns hund har redan gått vidare till sprickan.
    stall(v, dator, 0.6, -66);
    let n = 0;
    const hem = kor(v, 20, ...medDatorn(dator, () => (n++ ? { ...STILLA, z: 1 } : tryck())), () => q.nu === 0 && q.f < 0);
    expect({ dator, snabbt: hem < 14, uppe: v.hundar.every((h) => h.y > KLIPPAN.topp - 0.1) }).toEqual({ dator, snabbt: true, uppe: true });
    // Där är det svansen som gäller igen. Annars springer de mot kanten och blir stående.
    kor(v, 0.2);
    expect(v.moment()?.id).toBe('svansen');
    expect(spelaTill(v, 'svansen', 40, dator)).toBeLessThan(20);
    expect({ dator, snabbt: spelaTill(v, 'hoppbanan', 80, dator) < 50 }).toEqual({ dator, snabbt: true });
  }
});
test('datorns hund följer med hem från kullarna också, fast guldbenet redan är taget', async () => {
  for (const dator of [0, 1] as const) {
    const v = await borja('svansen', 1), q = R(v).svans('svansen2'), jag = dator ? 0 : 1;
    v.ben.add(0);
    (q.nu = 2), (q.hall = -1);
    for (const i of [0, 1] as const) { const [x, y, z] = q.plats(i); stall(v, i, x, z, y); }
    let n = 0;
    const t = kor(v, 20, ...medDatorn(dator, (w) => { const [x, , z] = q.mal ?? q.s.stopp[0]; return n++ ? mot(w, jag, x, z) : tryck(); }), () => q.nu === 0 && q.f < 0);
    expect({ dator, snabbt: t < 14 }).toEqual({ dator, snabbt: true });
    expect(spelaTill(v, 'svansen', 60, dator)).toBeLessThan(30);
  }
});
test('på stenen i mitten väljer spaken åt vilket håll svansen bär, och åt sidan släpper den', async () => {
  for (const datorn of [true, false]) {
    const v = await borja('svansen', 1), q = R(v).svans('svansen'), k = [new Kompis(true), new Kompis(true)];
    const tillMitten = () => { v.auto[0] = v.auto[1] = true; kor(v, 40, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => q.nu === 1 && q.f < 0); v.auto[0] = v.auto[1] = datorn; kor(v, 0.5); };
    // För datorns hund räcker spaken. En spelare hoppar själv.
    const styr = (z: number) => { let t = 0; const s = (): Styrning => ({ ...STILLA, z, hopp: !datorn && t > 60 && t < 63 ? 1 : 0 }); kor(v, 6, s, s, () => ++t > 90 && q.f < 0); };
    tillMitten();
    expect({ datorn, nu: q.nu, hall: q.hall }).toEqual({ datorn, nu: 1, hall: 1 });
    styr(1);
    expect({ datorn, nu: q.nu }).toEqual({ datorn, nu: 0 });
    tillMitten();
    styr(-1);
    expect({ datorn, nu: q.nu, over: q.over }).toEqual({ datorn, nu: 2, over: true });
  }
  const v = await borja('svansen', 1), q = R(v).svans('svansen'), k = [new Kompis(true), new Kompis(true)], at = (): Styrning => ({ ...STILLA, x: 1 });
  kor(v, 20, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => q.nu === 1 && q.f < 0);
  kor(v, 0.7, at, at);
  expect(v.hundar.map((h) => h.ombord)).toEqual(['', '']);
});
test('allt godis på svansens väg går att ta när man åker med den', async () => {
  const langs = manen.godis.flatMap((g, n) => (g.scen === 1 && g.z < KLIPPAN.slut ? [n] : []));
  expect(langs.length).toBe(3);
  const v = await borja('svansen', 1);
  spelaTill(v, 'svansen');
  expect(langs.filter((n) => !v.godis.has(n))).toEqual([]);
});
test('går spelaren sin väg från svansen, planeten, tefatet eller stjärnan väntar datorns hund, och de kommer vidare sedan', async () => {
  for (const [id, skal, x, z] of [['svansen', 1, 6, -1], ['planeten', 2, 9, -141], ['tefatet', 3, 8, -227], ['farden', 3, 9, -272]] as [string, number, number, number][]) for (const dator of [0, 1] as const) {
    const v = await skapa(vidSkal(skal, lostaFore(manen, skal))), jag = dator ? 0 : 1, vet = new Kompis(true);
    kor(v, 90, ...medDatorn(dator, (w) => vet.las(w, jag)), (w) => w.moment()?.id === id);
    expect(v.moment()?.id).toBe(id);
    kor(v, 14, ...medDatorn(dator, (w) => mot(w, jag, x, z)));
    expect(v.moment()?.id).toBe(id);
    expect({ id, dator, snabbt: spelaTill(v, id, 90, dator) < (id === 'farden' ? 45 : id === 'planeten' ? 40 : 20) }).toEqual({ id, dator, snabbt: true });
  }
}, 30000);
test('den som redan är mitt i ett hopp när det blåser kommer också upp på klippan', async () => {
  for (const i of [0, 1] as const) {
    const v = await borja('lyktan', 1, true), { x, z } = R(v).d.blas, spak = (s: Partial<Styrning>) => [0, 1].map((n) => () => (n === i ? { ...STILLA, ...s } : STILLA)) as [() => Styrning, () => Styrning];
    stall(v, i ? 0 : 1, -3, 18);
    stall(v, i, x, z + 2.2);
    kor(v, 0.05, ...spak({ z: -1 }));
    kor(v, 1, ...spak({ z: -1, hopp: 1 }), (w) => w.hundar[i].z < z + 0.9);
    expect(v.hundar[i].paMarken).toBe(false);
    R(v).blaser = I.blas.tid;
    kor(v, 2, ...spak({ z: -1 }));
    expect(v.hundar[i].y).toBeCloseTo(KLIPPAN.topp, 1);
    expect(v.hundar[i].z).toBeLessThan(KLIPPAN.z - 1);
  }
});
test('ingen kommer in bakom vallen runt den djupa kratern, utan leds in genom öppningen', async () => {
  for (const x of [-13.4, -11, -8, 8, 11, 13.4]) for (const i of [0, 1] as const) {
    const v = await borja('stjarnan', 3);
    stall(v, i ? 0 : 1, 0, -270);
    stall(v, i, x, -276);
    kor(v, 6, ...([0, 1].map((n) => () => (n === i ? { ...STILLA, z: -1, x: Math.sign(x) * 0.3 } : STILLA)) as [() => Styrning, () => Styrning]), (w) => {
      const h = w.hundar[i], ut = Math.hypot(h.x - KRATERN.x, h.z - KRATERN.z);
      if (h.z < KRATERN.z + 9) expect({ x, i, inne: ut < KRATERN.r + 0.3 }).toEqual({ x, i, inne: true });
    });
    expect({ x, i, snabbt: spelaTill(v, 'vackning1', 40) < 25 }).toEqual({ x, i, snabbt: true });
  }
});
test('glider stenen undan under Kåda faller han ner, och datorns Kåda tar den från marken', async () => {
  for (const dator of [undefined, 1]) {
    const v = await borja('stjarnan', 3), q = R(v).sten('proppen'), [x, z] = q.s.plats!;
    R(v).stjarnan.vaken = 1;
    stall(v, 0, 0, KRATERN.z + 5);
    // Han står på stenen, en bit från platsen som den dras till av sig själv.
    Object.assign(q, { x: x + 1, z: z - 0.4 });
    v.steg([STILLA, STILLA]);
    stall(v, 1, x + 1.4, z - 0.4, q.topp);
    if (dator === undefined) {
      kor(v, 3, undefined, () => haller);
      expect(v.hundar[1].y).toBeLessThan(0.3);
    }
    expect({ dator, snabbt: spelaTill(v, 'vackning2', 40, dator) < 20 }).toEqual({ dator, snabbt: true });
  }
});
test('hänger stenen bakom stjärnan eller tätt mot väggen når Kåda den ändå', async () => {
  for (const [id, sten, x, z] of [['vackning1', 'spegeln', -0.2, -6.1], ['vackning1', 'spegeln', 0.6, 9.5], ['vackning2', 'proppen', 2.6, -5], ['vackning2', 'proppen', 10.4, 0]] as const) {
    const v = await borja('stjarnan', 3), q = R(v).sten(sten);
    R(v).stjarnan.vaken = id === 'vackning1' ? 0 : 1;
    stall(v, 0, 0, KRATERN.z + 5);
    stall(v, 1, 3, KRATERN.z + 5);
    Object.assign(q, { x: KRATERN.x + x, z: KRATERN.z + z });
    expect({ sten, x, z, snabbt: spelaTill(v, id, 40, 1) < 20 }).toEqual({ sten, x, z, snabbt: true });
  }
});
test('den som bärs bort från en vattenskål mitt i en klunk slutar dricka', async () => {
  const v = await borja('stenarna', 4), s = manen.skalar[4];
  stall(v, 0, s.x, s.z - 6);
  v.steg([STILLA, STILLA]);
  stall(v, 0, s.x, s.z + 1.6);
  expect(kor(v, 1, undefined, undefined, (w) => w.hundar[0].dricker > 0)).toBeLessThan(0.5);
  stall(v, 0, s.x, s.z - 6);
  kor(v, 0.3);
  expect(v.hundar[0].dricker).toBe(0);
});
test('datorns Echo siktar klart på stjärnan, fast den tar ett par steg när den vänder sig', async () => {
  for (const [x, z] of [[3.3, -279.7], [6.1, -285.3], [-5.1, -268.5], [8.9, -290.9], [0.5, -265.7]] as const) {
    const v = await borja('stjarnan', 3);
    stall(v, 0, x, z);
    stall(v, 1, 1.5, -265.2);
    expect({ x, z, snabbt: spelaTill(v, 'vackning1', 40, 0) < 20 }).toEqual({ x, z, snabbt: true });
  }
});
test('spegeln som gungar stannar mitt i, var Kåda än står när han tar den', async () => {
  for (const x of [-5.2, -4.6, -3.9, 0, 2.6]) {
    const v = await borja('lyktan2', 2), q = R(v).sten('vandaren');
    stall(v, 0, -0.6, -151.9);
    stall(v, 1, x, -156.4);
    // Han väntar tills den gungar åt hans håll.
    kor(v, 8, undefined, undefined, () => Math.sign(q.vx) !== Math.sign(q.x - x) && Math.abs(q.x - x) < Math.abs(q.s.x - x) - 1);
    kor(v, 2.5, undefined, () => haller);
    expect({ x, tog: q.halls, stilla: q.stilla }).toEqual({ x, tog: true, stilla: true });
  }
});
test('datorns hund hjälper till i kratern var spelaren än står och väntar', async () => {
  const { stjarna } = R(await borja('stjarnan', 3)).d;
  for (const n of [0, 1, 2] as const) for (const dator of [0, 1] as const) {
    const v = await borja('stjarnan', 3), i = dator ? 0 : 1, [x, z] = stjarna.echo[n], sten = R(v).d.stenar.find((q) => q.nar === n)!;
    R(v).stjarnan.vaken = n;
    // Spelaren står redan på sin plats när pusslet börjar, och vännen står vid öppningen.
    stall(v, i, ...(i ? [sten.x > 0 ? 10.2 : -10.2, KRATERN.z - 2] as const : [x, z] as const));
    stall(v, dator, 1.5, KRATERN.z + 10.5);
    expect({ n, dator, snabbt: spelaTill(v, `vackning${n + 1}`, 40, dator) < 20 }).toEqual({ n, dator, snabbt: true });
  }
});
test('ramlar Echo ner från klippan släpper Kåda stenen vid lyktan och hjälper den upp igen', async () => {
  for (const dator of PAR) {
    const v = await borja('lyktan', 1);
    stall(v, 1, 2.6, -8, KLIPPAN.topp);
    stall(v, 0, 0, -4, KLIPPAN.topp);
    kor(v, 1, undefined, () => haller);
    expect(v.hundar[1].fast).toBe('skymmer');
    stall(v, 0, -2, 14);
    expect({ dator, snabbt: spelaTill(v, 'lyktan', 60, dator) < 30 }).toEqual({ dator, snabbt: true });
  }
});
test('Echo skäller aldrig rakt in i ryggen på stjärnbarnet, fast den kommer från fel håll', async () => {
  for (const dator of PAR) for (const [x, z] of [[7.9, -155.1], [5.6, -154.4], [8.5, -153]] as const) {
    const v = await borja('lyktan2', 2);
    stall(v, 0, x, z);
    stall(v, 1, -3.8, -156.4);
    expect({ dator, x, z, snabbt: spelaTill(v, 'lyktan2', 40, dator) < 12 }).toEqual({ dator, x, z, snabbt: true });
  }
});
test('når Kåda spegeln utifrån går han in genom öppningen med den', async () => {
  for (const dator of PAR) for (const [x, z] of [[6.8, -283.2], [7.6, -282.6], [5.2, -282.4]] as const) {
    const v = await borja('stjarnan', 3);
    stall(v, 0, -3, -286);
    stall(v, 1, x, z);
    kor(v, 0.4, undefined, () => haller);
    expect(v.hundar[1].fast).toBe('spegeln');
    expect({ dator, x, z, snabbt: spelaTill(v, 'vackning1', 40, dator) < 20 }).toEqual({ dator, x, z, snabbt: true });
  }
});
test('stenen som har väckt stjärnan stannar på sin plats, så att ingen kan dra den i vägen för nästa skall', async () => {
  const v = await borja('stjarnan', 3), k = [new Kompis(true), new Kompis(true)], r = R(v);
  stall(v, 0, -3, -286);
  stall(v, 1, 3, -286);
  for (const n of [0, 1]) {
    const q = r.stenar.find((s) => s.s.nar === n)!, [x, z] = q.s.plats!;
    kor(v, 40, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => r.stjarnan.vaken > n);
    // Kåda håller knappen nere hela tiden och går därifrån.
    kor(v, 3.5, undefined, () => ({ ...haller, x: -0.5, z: 0.4 }));
    expect({ n, fast: v.hundar[1].fast, kvar: Math.hypot(q.x - x, q.z - z) < 0.5 }).toEqual({ n, fast: '', kvar: true });
  }
});
test('datorns hund hoppar rakt över en krater, fast spelaren väntar långt ut åt sidan på andra sidan', async () => {
  for (const [id, z, till, skal] of [['landningen', START - 13, START - 17.4, 0], ['kratern', 29, 23.4, 1]] as const) for (const dator of [0, 1] as const) for (const x of [13.4, -13.4]) {
    const v = await borja(id, skal), ai = new Kompis(), jag = dator ? 0 : 1;
    stall(v, jag, x, till - 0.4);
    stall(v, dator, -x * 0.2, z + 1.5);
    const tid = kor(v, 25, (w) => (dator === 0 ? ai.las(w, 0) : STILLA), (w) => (dator === 1 ? ai.las(w, 1) : STILLA), (w) => w.hundar[dator].z < till);
    expect({ id, dator, x, snabbt: tid < 12 }).toEqual({ id, dator, x, snabbt: true });
  }
});
test('Echo trampar inte fram och tillbaka bakom Kåda vid bron, utan skäller', async () => {
  for (const dator of PAR) for (const z of [-119.2, -119.35, -118.9, -120.4]) {
    const v = await borja('bron', 2);
    stall(v, 1, -0.3, -121.8);
    stall(v, 0, -0.1, z);
    expect({ dator, z, snabbt: spelaTill(v, 'bron', 40, dator) < 15 }).toEqual({ dator, z, snabbt: true });
  }
});
test('den som redan är över den sista kratern väntar där på spelaren, i stället för att hoppa ner igen', async () => {
  for (const dator of [0, 1] as const) for (const z of [-419, -411]) {
    const v = await borja('stenarna', 4), ai = new Kompis(), h = v.hundar[dator];
    stall(v, dator ? 0 : 1, -3, z);
    stall(v, dator, 1, -446);
    let lagst = 0, langst = 0;
    kor(v, 15, (w) => (dator ? STILLA : ai.las(w, 0)), (w) => (dator ? ai.las(w, 1) : STILLA), () => { lagst = Math.min(lagst, h.y); langst = Math.max(langst, Math.abs(h.z + 446)); });
    expect({ dator, z, still: lagst > -0.1 && langst < 2 }).toEqual({ dator, z, still: true });
    // Den tittar på vännen.
    expect(Math.cos(h.vinkel - Math.atan2(v.hundar[dator ? 0 : 1].x - h.x, v.hundar[dator ? 0 : 1].z - h.z))).toBeGreaterThan(0.8);
  }
});
test('hamnar Kåda på den nära sidan av bron igen får de göra om den', async () => {
  for (const dator of PAR) {
    const v = await borja('bron', 2), k = [new Kompis(true), new Kompis(true)];
    kor(v, 30, (w) => k[0].las(w, 0), (w) => k[1].las(w, 1), () => R(v).bro.lage === 'slak');
    expect(R(v).bro.lage).toBe('slak');
    stall(v, 1, 2, -114);
    kor(v, 0.2);
    expect(R(v).bro.lage).toBe('tom');
    expect({ dator, klar: spelaTill(v, 'bron', 40, dator) < 25 }).toEqual({ dator, klar: true });
  }
});
test('den som ramlar direkt efter en åktur bärs upp på samma sida som vännen', async () => {
  for (const [id, till, skal] of [['svansen', 'svansen', 1], ['planeten', 'planeten', 2], ['tefatet', 'tefatet', 3], ['stjarnan', 'farden', 3]] as const) for (const i of [0, 1] as const) {
    const v = await borja(id, skal), van = v.hundar[i ? 0 : 1], h = v.hundar[i];
    if (id === 'stjarnan') stall(v, 0, -1.5, -281), stall(v, 1, 1.5, -281);
    expect(spelaTill(v, till, 90)).toBeLessThan(90);
    kor(v, 0.05);
    v.auto[0] = v.auto[1] = false;
    const bak = () => ({ ...STILLA, z: 1 });
    let foll = false;
    kor(v, 9, i ? undefined : () => (foll ? STILLA : bak()), i ? () => (foll ? STILLA : bak()) : undefined, () => { foll ||= h.y < -1; return foll && h.paMarken; });
    expect({ id, i, foll, nara: Math.hypot(h.x - van.x, h.z - van.z) < 12 }).toEqual({ id, i, foll: true, nara: true });
  }
});
test('datorns hund hamnar aldrig i en krater för att spelaren står nära en kant', async () => {
  const till = (id: string) => alla.slice(0, alla.indexOf(id));
  // Kanten, hur högt marken ligger och vad som är löst. Marken fortsätter bort från kameran.
  for (const [kant, y, losta, skal] of [[START - 17.4, 0, [], 0], [23.4, 0, till('lyktan'), 1], [KLIPPAN.z, KLIPPAN.topp, till('lyktan'), 1], [-52, 0, till('hoppbanan'), 2], [RAVINEN.bak, 0, till('bron'), 2], [-136.5, 0, till('lyktan2'), 2], [-222, 0, till('tefatet'), 3], [-263, 0, till('stjarnan'), 3], [-445, 0, alla, 4]] as [number, number, string[], number][])
    for (const dator of [0, 1] as const) for (const gar of [false, true]) for (const x of [-9, 0.4]) {
      const v = await skapa(vidSkal(skal, losta)), ai = new Kompis(), h = v.hundar[dator], jag = v.hundar[dator ? 0 : 1];
      stall(v, dator, x, kant - 0.6, y);
      stall(v, dator ? 0 : 1, x, kant - 1.5, y);
      // Spelaren står still, länge nog för ett varv hyss, eller går rakt mot den.
      const spelare = () => { const dx = h.x - jag.x, dz = h.z - jag.z, l = Math.hypot(dx, dz) || 1; return gar && l > 0.8 && jag.z < kant - 0.7 ? { ...STILLA, x: (dx / l) * 0.6, z: (dz / l) * 0.6 } : STILLA; };
      let ute = false;
      kor(v, 9, dator ? spelare : (w) => ai.las(w, 0), dator ? (w) => ai.las(w, 1) : spelare, () => void (ute ||= h.z > kant + 0.8 || h.y < y - 0.9));
      expect({ kant, dator, gar, x, ute }).toEqual({ kant, dator, gar, x, ute: false });
    }
}, 60000);
test('datorns hund hoppar över en krater en enda gång, även när spelaren stannar precis på andra sidan', async () => {
  for (const [id, till, skal] of [['landningen', START - 17.4, 0], ['kratern', 23.4, 1]] as const) for (const dator of [0, 1] as const) for (const x of [-6, 0, 1.3]) {
    const v = await borja(id, skal), ai = new Kompis(), h = v.hundar[dator];
    stall(v, dator ? 0 : 1, x, till - 0.5);
    stall(v, dator, x, till + 7);
    let over = false, tillbaka = false;
    kor(v, 12, dator ? undefined : (w) => ai.las(w, 0), dator ? (w) => ai.las(w, 1) : undefined, () => { over ||= h.paMarken && h.z < till + 0.4; tillbaka ||= over && h.z > till + 0.8; });
    expect({ id, dator, x, over, tillbaka }).toEqual({ id, dator, x, over: true, tillbaka: false });
  }
});
test('är vännen redan över den sista kratern kommer den andra efter, var den än står vid kanten', async () => {
  for (const kvar of [0, 1] as const) for (const x of [-12, -5, -1, 1, 5, 12]) {
    const v = await borja('stenarna', 4), ai = new Kompis();
    stall(v, kvar ? 0 : 1, -0.5, BORT - 1.2);
    stall(v, kvar, x, KANT + 1.2);
    let hamtad = false;
    const tid = kor(v, 25, kvar ? undefined : (w) => ai.las(w, 0), kvar ? (w) => ai.las(w, 1) : undefined, (w) => { hamtad ||= w.hundar[kvar].bubbla > 0; return w.hundar[kvar].paMarken && w.hundar[kvar].z < BORT - 0.2; });
    expect({ kvar, x, hamtad, snabbt: tid < 16 }).toEqual({ kvar, x, hamtad: false, snabbt: true });
  }
});
test('har Kåda tagit stenen från fel håll går han runt stjärnan med den, eller in genom öppningen', async () => {
  // Var stenen hänger och var Kåda står, räknat från kraterns mitt: bakom och bredvid stjärnan, tätt mot väggen och utanför öppningen.
  for (const [vaken, sten, x, z, kx, kz] of [
    [0, 'spegeln', -3.3, -3, -4.8, -2.8], [0, 'spegeln', -3, -9, -4.4, -9.6], [0, 'spegeln', -7, -7, -6.1, -8.2],
    [1, 'proppen', -4.2, -9.4, -3.8, -10.9], [1, 'proppen', 3.4, -3.1, 3.1, -1.4], [1, 'proppen', -1, 7, -0.6, 8.6],
  ] as [number, string, number, number, number, number][]) for (const dator of [undefined, 1]) {
    const v = await borja('stjarnan', 3), q = R(v).sten(sten);
    R(v).stjarnan.vaken = vaken;
    stall(v, 0, 0.5, KRATERN.z + 7);
    stall(v, 1, KRATERN.x + kx, KRATERN.z + kz);
    Object.assign(q, { x: KRATERN.x + x, z: KRATERN.z + z });
    kor(v, 0.3, undefined, () => haller);
    expect(v.hundar[1].fast).toBe(sten);
    expect({ sten, x, z, dator, snabbt: spelaTill(v, `vackning${vaken + 1}`, 30, dator) < 14 }).toEqual({ sten, x, z, dator, snabbt: true });
  }
});
test('varelsen blåser upp Kåda i vilken takt Echo än skäller, fast ringen hinner skrämma den först', async () => {
  // Från marken bredvid varelsen, och uppifrån kanten på klippan.
  for (const [x, y, z, vinkel] of [[-4.8, 0, 15.1, -2.13], [-7.2, KLIPPAN.topp, 7.95, 0]]) for (const takt of [0.9, 1.1, 1.3]) for (const gomd of [0, 0.4, 0.8, 1.2, 1.6, 2]) {
    const v = await borja('klippan', 1), r = R(v);
    r.radda[0] = gomd;
    let n = 0;
    kor(v, 0.3);
    stall(v, 0, x, z, y);
    stall(v, 1, r.d.blas.x, r.d.blas.z);
    v.hundar[0].vinkel = vinkel;
    const tid = kor(v, 8, () => ({ ...STILLA, formaga: n++ % Math.round(takt / INST.steg) === 0 ? 1 : 0 }), undefined, () => r.bars[1]);
    expect({ y, takt, gomd, snabbt: tid < 2.2 + takt }).toEqual({ y, takt, gomd, snabbt: true });
  }
});
