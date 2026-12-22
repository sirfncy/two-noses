import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { kanterna, lostaFore, skalX } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Sparat, Varld } from '../src/regler/varld';
import { LJUD } from '../src/spelskarm/fabriksljud';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { medKompis, mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(bana);
const skal = (n: number) => vidSkal(n, lostaFore(bana, n));

test('två hundar klarar hela kapitlet', async () => {
  const tider: Record<string, number> = {};
  let sist = '';
  const r = await spela({ varje: (v) => { const m = v.moment()?.id ?? 'slut'; if (m !== sist) tider[(sist = m)] = Math.round(v.stegNr * INST.steg); } });
  console.log(tider);
  expect({ klar: r.v.klar, moment: r.moment, lage: r.lage }).toMatchObject({ klar: true });
  expect(r.tid).toBeGreaterThan(135);
  expect(r.tid).toBeLessThan(195);
});
test('två hundar hittar alla tre guldbenen', async () => {
  const r = await spela({ extra: true });
  expect({ klar: r.v.klar, moment: r.moment, ben: [...r.v.ben].sort() }).toEqual({ klar: true, moment: undefined, ben: [0, 1, 2] });
});
test('en hund ensam kommer inte vidare någonstans', async () => {
  for (const [n, slut] of [[0, -26], [1, -118], [2, -208], [3, -338], [4, -372]]) for (const bara of [0, 1] as const) {
    const r = await spela({ bara, sparat: skal(n), sekunder: 45 });
    expect({ n, bara, kvar: r.v.hundar[bara].z > slut - 4, klar: r.v.klar }).toEqual({ n, bara, kvar: true, klar: false });
  }
});
test('samma spel ger exakt samma resultat', async () => {
  const [a, b] = [await spela({ sekunder: 60 }), await spela({ sekunder: 60 })], bild = (v: Varld) => JSON.stringify([v.hundar, fabrik(v).band.lage, fabrik(v).klo.klo, fabrik(v).press.varv]);
  expect(bild(a.v)).toBe(bild(b.v));
});
test('varje vattenskål går att spara vid och fortsätta från', async () => {
  const spar: Sparat[] = [];
  let sist = 0;
  await spela({ varje: (v) => { if (v.skal !== sist) { sist = v.skal; spar.push(JSON.parse(JSON.stringify(v.sparning()))); } } });
  expect(spar.map((s) => s.skal)).toEqual(bana.skalar.slice(1).map((_, n) => n + 1));
  for (const s of spar) {
    const v = await skapa(s), p = bana.skalar[s.skal];
    expect(v.sparning()).toEqual(s);
    expect(new Set(s.losta)).toEqual(new Set(lostaFore(bana, s.skal)));
    for (let i = 0; i < 60; i++) v.steg([STILLA, STILLA]);
    v.hundar.forEach((h) => expect(Math.hypot(h.x - p.x, h.z - p.z) < 2.2 && Math.abs(h.y - p.y) < 0.1).toBe(true));
    const r = await spela({ sparat: s });
    expect({ skal: s.skal, klar: r.v.klar, moment: r.moment }).toEqual({ skal: s.skal, klar: true, moment: undefined });
  }
});
test('en vattenskål i början av varje scen och en före slutet, aldrig fler än en per ö', () => {
  const oar = bana.block.filter((b) => b.typ === 'mark').map((b) => bana.skalar.filter((s) => Math.abs(s.z - b.z) < b.d / 2 && Math.abs(s.x - b.x) < b.b / 2).length);
  expect(Math.max(...oar)).toBe(1);
  expect(bana.skalar.map((s) => s.scen)).toEqual([0, 1, 2, 3, 3]);
});
test('kompisen spelar sin del med en spelare som bara gör sin egen', async () => {
  for (const dator of [0, 1] as const) {
    const { v, langst } = await medKompis(bana, dator);
    expect({ dator, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ dator, klar: true, moment: undefined, lage: 0 });
    expect(Math.max(...Object.values(langst))).toBeLessThan(60);
  }
}, 60000);
test('godiset: hundra, tjugofem per scen och femton gömda, och inget ligger inne i något', () => {
  expect(bana.godis.length).toBe(100);
  for (const n of [0, 1, 2, 3]) expect(bana.godis.filter((g) => g.scen === n).length).toBe(25);
  expect(bana.godis.filter((g) => g.dold).length).toBe(15);
  for (const g of bana.godis) for (const b of bana.block.filter((q) => q.typ === 'mur')) {
    const [x0, x1, z0, z1] = kanterna(b);
    expect({ g, inne: g.x > x0 - 0.3 && g.x < x1 + 0.3 && g.z > z0 - 0.3 && g.z < z1 + 0.3 }).toEqual({ g, inne: false });
  }
});

// ---------- Pusslen, ett i taget ----------
const [E, K] = [0, 1] as const;
const tryck = (o: Partial<Styrning>): Styrning => ({ ...STILLA, ...o }), SKALL = tryck({ formaga: 1 }), HALL = tryck({ hallerFormaga: true }), FRAM = tryck({ z: -1 });
/** Kör ett antal sekunder, eller tills något har hänt. `styr` säger vad den lilla och den stora trycker på i varje steg. */
const kor = (v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning] = () => [STILLA, STILLA], till?: () => boolean) => {
  let n = 0;
  for (; n < sek / INST.steg && !till?.(); n++) v.steg(styr(n));
  return n * INST.steg;
};
/** Börjar vid en skål, med de här pusslen lösta utöver dem som ligger före den. */
const vid = async (n: number, ...mer: string[]) => { const v = await skapa(vidSkal(n, [...lostaFore(bana, n), ...mer])); return { v, f: fabrik(v) }; };
const dator = (v: Varld) => { const k = [new Kompis(true), new Kompis(true)]; return (): [Styrning, Styrning] => [k[0].las(v, 0), k[1].las(v, 1)]; };

test('bandet bär tillbaka den som springer på det tills vännen vänder det, och sedan går det framåt för alltid', async () => {
  const { v, f } = await vid(0), band = f.band.id('band1');
  stall(v, K, 0, -13);
  kor(v, 5, () => [STILLA, FRAM]);
  expect(v.hundar[K].z).toBeGreaterThan(-17);
  // Den lilla står på andra sidan och skäller i tratten.
  stall(v, E, -3, -27.4);
  stall(v, K, 0, -13);
  kor(v, 6, (n) => [n % 120 === 0 ? SKALL : STILLA, n > 40 ? FRAM : STILLA], () => v.hundar[K].z < -26);
  expect({ over: v.hundar[K].z < -25, klar: band.klar }).toEqual({ over: true, klar: true });
  kor(v, 12);
  expect(band.fart).toBeCloseTo(INST.fabrik.band.med, 1);
});
test('de två banden sida vid sida går åt var sitt håll, och bommarna gör att man måste byta på vägen', async () => {
  const { v, f } = await vid(0, 'band1', 'upp1', 'ner1', 'upp2'), [ett, tva] = [f.band.id('ner2'), f.band.id('ner2b')];
  stall(v, E, 5, -63.8, 2.6);
  stall(v, K, -7.4, -48.6);
  kor(v, 6, () => [STILLA, FRAM]);
  expect({ ett: ett.fart > 0, tva: tva.fart > 0, vidBommen: v.hundar[K].z > -58.6 && v.hundar[K].z < -56 }).toEqual({ ett: true, tva: false, vidBommen: true });
  kor(v, 1.2, (n) => [n ? STILLA : SKALL, FRAM]);
  expect({ ett: ett.fart > 0, tva: tva.fart > 0 }).toEqual({ ett: false, tva: true });
  // Den som har hoppat ner från det övre bandet når tratten med sitt skall också underifrån.
  stall(v, E, 6.4, -67.4);
  kor(v, 8);
  expect(tva.fart).toBeLessThan(0);
  kor(v, 1.2, (n) => [n ? STILLA : SKALL, STILLA]);
  expect(tva.fart).toBeGreaterThan(0);
});
test('den som trillar i skum, choklad eller deg studsar tillbaka dit den stod', async () => {
  for (const [vad, n, x, z, y, ix, iz] of [['skum', 0, -6, -47.5, 0, 0, -47], ['skum', 1, 0, -90, 3, -7, -99], ['choklad', 2, 6, -210, 0, 6, -219], ['deg', 2, 5, -294, 0, 9.6, -301]] as const) for (const i of [E, K]) {
    const { v, f } = await vid(n), h = v.hundar[i];
    stall(v, i, x, z, y);
    kor(v, 0.2);
    stall(v, i, ix, iz, y + 0.5);
    const tid = kor(v, 5, undefined, () => h.paMarken && Math.hypot(h.x - x, h.z - z) < 0.6);
    expect({ vad, i, tid: tid > 0.8 && tid < 2.6, kladd: f.kladd[i].kvar > 0 ? f.kladd[i].vad : 'skum' }).toEqual({ vad, i, tid: true, kladd: vad });
    kor(v, 4);
    expect(f.kladd[i].kvar).toBe(0);
  }
});
test('korgen stiger medan den stora springer på stället, och den som ramlar ner från våningen får hjälp en gång till', async () => {
  const { v, f } = await vid(0, 'band1', 'upp1', 'ner1', 'upp2', 'ner2');
  stall(v, E, 6.6, -74.6);
  stall(v, K, -6.4, -71);
  kor(v, 2, (n) => [n ? STILLA : SKALL, STILLA]);
  expect({ ombord: v.hundar[E].ombord, y: f.lopband.y }).toEqual({ ombord: 'korgen', y: 0 });
  kor(v, 1.4, () => [STILLA, FRAM]);
  const halvvags = f.lopband.y;
  expect(halvvags).toBeGreaterThan(0.5);
  expect(Math.abs(v.hundar[K].z + 71.8)).toBeLessThan(1);
  kor(v, 1);
  expect(f.lopband.y).toBeLessThan(halvvags);
  kor(v, 8, () => [STILLA, FRAM], () => !v.hundar[E].ombord && v.hundar[E].paMarken);
  expect(v.hundar[E].y).toBeCloseTo(3, 1);
  expect(v.moment()?.id).toBe('skopor');
  stall(v, E, 3, -77);
  expect(v.moment()?.id).toBe('lopbandet');
  kor(v, 40, dator(v), () => f.skopor.klar);
  expect(v.hundar.every((h) => h.y > 2.9)).toBe(true);
});
test('muggarna går upp bara när vännen skäller, men för alltid när båda har kommit upp', async () => {
  const { v, f } = await vid(0, 'band1', 'upp1', 'ner1', 'upp2', 'ner2');
  stall(v, E, 4, -81.9, 3);
  stall(v, K, 0, -75);
  kor(v, 1, (n) => [STILLA, n % 20 ? STILLA : SKALL]);
  expect({ fart: f.skopor.fart < 0, ombord: v.hundar[K].ombord }).toEqual({ fart: true, ombord: '' });
  // Ett enda skall räcker hela vägen upp.
  kor(v, 9, (n) => [n ? STILLA : SKALL, n % 20 ? STILLA : SKALL], () => f.skopor.klar);
  expect({ klar: f.skopor.klar, y: Math.round(v.hundar[K].y) }).toEqual({ klar: true, y: 3 });
  // Hoppar någon ner igen kommer den upp på egen hand.
  for (const i of [E, K]) {
    stall(v, i, 1.5, -72);
    kor(v, 14, (n) => { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[i] = { ...mot(v, i, 0, -75), formaga: n % 30 ? 0 : 1 }; return s; }, () => v.hundar[i].y > 2.9 && v.hundar[i].paMarken);
    expect(v.hundar[i].z).toBeLessThan(-78);
  }
});
test('klon bär vännen över gapet, och släpper man den där studsar den tillbaka', async () => {
  const { v, f } = await vid(1), h = v.hundar[K];
  stall(v, E, ...f.klo.dorr, 3);
  stall(v, K, 0.6, -92.6, 3);
  kor(v, 1.6, (n) => [n % 30 ? STILLA : SKALL, STILLA]);
  expect(v.hundar[E].ombord).toBe('klon');
  // Bredvid vännen tar klon ingenting.
  Object.assign(f.klo.klo, { x: -5.4, z: -90 });
  kor(v, 3, (n) => [n ? STILLA : SKALL, STILLA]);
  expect(f.klo.klo.har).toBe(false);
  // Nästan rätt räcker: då söker den sig dit själv.
  Object.assign(f.klo.klo, { x: h.x - 1.3, z: h.z + 1 });
  kor(v, 4, (n) => [n ? STILLA : SKALL, STILLA], () => f.klo.klo.har && f.klo.klo.lage === 'fri');
  expect({ har: f.klo.klo.har, uppe: h.y > 5 }).toEqual({ har: true, uppe: true });
  Object.assign(f.klo.klo, { x: 0, z: -99.5, vx: 0, vz: 0 });
  kor(v, 0.2);
  kor(v, 5, (n) => [n ? STILLA : SKALL, STILLA], () => !f.klo.klo.har && h.paMarken);
  expect({ z: h.z > -96, y: Math.round(h.y) }).toEqual({ z: true, y: 3 });
});
test('pressen: fel form studsar av porten, och porten går ner när alla tre hålen är fyllda', async () => {
  const { v, f } = await vid(1, 'klon'), p = f.press;
  f.klo.klar = false;
  Object.assign(f.klo.kula, { nr: 2, inne: true });
  stall(v, K, -8.3, -125.4);
  kor(v, 0.1);
  // Blomman passar inte i något av hålen.
  p.varv = p.d.former.indexOf('blomma');
  const fel = v.handelser.length;
  kor(v, 3, (n) => [n ? STILLA : SKALL, STILLA]);
  expect(p.fyllt).toEqual([false, false, false]);
  expect(v.handelser.slice(fel - 1).map((q) => q.typ)).toContain('fabrik:boing');
  // Bordet snurrar bara medan vännen håller i det, och stannar alltid med en form rätt under pressen.
  const forr = p.varv;
  kor(v, 0.6, () => [STILLA, HALL]);
  kor(v, 1.5);
  expect(p.varv).toBeGreaterThan(forr);
  expect(p.varv).toBeCloseTo(Math.round(p.varv), 1);
  for (const form of ['ben', 'stjarna', 'hjarta'] as const) {
    p.varv = p.d.former.indexOf(form);
    kor(v, 3, (n) => [n ? STILLA : SKALL, STILLA]);
    expect({ form, fyllt: p.fyllt[p.d.port.hal.indexOf(form)] }).toEqual({ form, fyllt: true });
  }
  kor(v, 2);
  expect({ klar: p.klar, ute: v.hundar[E].ombord }).toEqual({ klar: true, ute: '' });
});
test('grädden växer bara medan vännen trycker, och den som står där flyttas varsamt åt sidan', async () => {
  const { v, f } = await vid(1, 'klon', 'pressen'), q = f.sprits, k0 = q.d.klickar[0];
  stall(v, K, ...q.dorr);
  kor(v, 1.4, (n) => [STILLA, n % 30 ? STILLA : SKALL]);
  expect(v.hundar[K].ombord).toBe('spritsen');
  stall(v, E, k0.x + 0.3, k0.z);
  kor(v, 0.7, () => [STILLA, HALL]);
  const halv = q.fyllt[0];
  expect({ halv: halv > 0.2 && halv < 1, bort: Math.hypot(v.hundar[E].x - k0.x, v.hundar[E].z - k0.z) > k0.r }).toEqual({ halv: true, bort: true });
  kor(v, 1);
  expect(q.fyllt[0]).toBe(halv);
  kor(v, 14, () => [STILLA, HALL], () => q.fyllt.every((g) => g >= 1));
  // Varje klick är ett trappsteg som den lilla kan hoppa upp på, och ingen kommer upp i ett enda skutt.
  const steg = q.d.klickar.map((g, n) => g.topp - (q.d.klickar[n - 1]?.topp ?? 0));
  for (const h of steg) expect(h > 0.35 && h < 1).toBe(true);
  // Kulan med den stora blir en hiss när vännen skäller däruppe.
  kor(v, 4);
  expect(q.hiss).toBe(0);
  stall(v, E, 2.8, -159.8, 3);
  kor(v, 5, (n) => [n ? STILLA : SKALL, STILLA], () => q.klar);
  kor(v, 1);
  expect(v.hundar[K].y).toBeCloseTo(3, 1);
});
test('supertricket: ett skall får kexet att hoppa till, men hålls det fast far det iväg och välter skumgodiset', async () => {
  const { v, f } = await vid(2), { kex } = f.kex;
  stall(v, E, 0.6, -188.2);
  stall(v, K, -2.6, -191.2);
  kor(v, 0.2);
  kor(v, 0.15, (n) => [n ? STILLA : SKALL, STILLA]);
  expect({ hoppar: kex.y > 0.1, nr: f.kex.nr }).toEqual({ hoppar: true, nr: 0 });
  kor(v, 2, () => [STILLA, HALL]);
  expect({ nr: f.kex.nr, z: kex.z }).toEqual({ nr: 0, z: -192 });
  kor(v, 2, (n) => [n ? STILLA : SKALL, HALL]);
  expect({ nr: f.kex.nr, framme: Math.round(kex.z), hogen: f.kex.bitar[0].every((b) => b.t > 0), nasta: f.kex.bitar[1].every((b) => b.t < 0) }).toEqual({ nr: 1, framme: -206, hogen: true, nasta: true });
});
test('flotten: utan någon som håller ihop glider kexen isär, och tillsammans kommer den över', async () => {
  const { v, f } = await vid(2, 'kexet0', 'kexet1'), q = f.flotte;
  stall(v, E, 1.2, -233.7);
  stall(v, K, -1.2, -233.7);
  kor(v, 1.2, (n) => [n === 5 ? SKALL : STILLA, STILLA]);
  expect(q.pa).toEqual([true, false]);
  // En ensam på flotten kommer ingenstans, och kan hoppa av igen.
  kor(v, 1.5, (n) => [n % 60 ? STILLA : SKALL, STILLA]);
  expect(q.antal).toBe(0);
  kor(v, 1, (n) => [n ? STILLA : tryck({ hopp: 1 }), STILLA]);
  expect({ pa: q.pa[0], y: Math.round(v.hundar[E].y) }).toEqual({ pa: false, y: 0 });
  kor(v, 1.2, (n) => (n === 5 ? [SKALL, SKALL] : [STILLA, STILLA]));
  expect(q.pa).toEqual([true, true]);
  kor(v, 0.2, (n) => [n ? STILLA : SKALL, STILLA]);
  expect({ isar: q.isar > 0.1, antal: q.antal }).toEqual({ isar: true, antal: 0 });
  kor(v, 2);
  expect(q.isar).toBeLessThan(0.05);
  const tid = kor(v, 16, (n) => [n % 66 ? STILLA : SKALL, HALL], () => q.klar);
  expect(tid).toBeLessThan(12);
  kor(v, 1.5);
  for (const h of v.hundar) expect({ z: h.z < -267, y: Math.round(h.y) }).toEqual({ z: true, y: 0 });
});
test('snodden: för lite spänd blir det bara ett skutt, men ordentligt spänd far vännen över floden', async () => {
  for (const [sek, over] of [[0.35, false], [2, true]] as const) {
    const { v, f } = await vid(2, 'kexet0', 'kexet1', 'flotten'), e = v.hundar[E];
    stall(v, E, 1.2, -273);
    stall(v, K, 0, -272.2);
    kor(v, 0.8, (n) => [n ? STILLA : SKALL, STILLA]);
    expect(e.ombord).toBe('skeden');
    kor(v, sek, () => [STILLA, HALL]);
    kor(v, 2.2);
    expect({ sek, over: e.z < -289, y: Math.round(e.y) }).toEqual({ sek, over, y: 0 });
    if (!over) continue;
    // Den som blev kvar kommer över när den som flög rullar ut mattan.
    expect(f.snodden.klar).toBe(false);
    kor(v, 12, dator(v), () => v.hundar.every((h) => h.z < -290));
    expect(v.hundar[K].z).toBeLessThan(-290);
  }
});
test('degen jäser bara klart när vännen håller i fliken, och sjunker annars ihop', async () => {
  const { v, f } = await vid(2, 'kexet0', 'kexet1', 'flotten', 'snodden');
  stall(v, E, 1.4, -295.4);
  stall(v, K, -3.6, -295.2);
  kor(v, 14, (n) => [n % 54 ? STILLA : SKALL, STILLA]);
  expect({ klar: f.deg.klar, hogst: f.deg.mal < 0.6 }).toEqual({ klar: false, hogst: true });
  const tid = kor(v, 8, (n) => [n % 54 ? STILLA : SKALL, HALL], () => f.deg.klar);
  expect(tid).toBeLessThan(6);
});
test('varje arm på degmaskinen kräver båda: ensam får ingen fast den', async () => {
  const { maskin } = fabrik(await skapa());
  for (const n of [0, 1, 2, 3]) for (const bara of [E, K]) {
    const { v, f } = await vid(3, ...[0, 1, 2, 3].filter((k) => k !== n).map((k) => `arm${k}`)), k = new Kompis(true), a = maskin.armar[n].a;
    stall(v, bara, a.x * 0.7, a.z + 4);
    kor(v, 20, () => { const s: [Styrning, Styrning] = [STILLA, STILLA]; s[bara] = k.las(v, bara); return s; });
    expect({ n, bara, fast: f.maskin.armar[n].lage === 'fast' }).toEqual({ n, bara, fast: false });
  }
});
test('startknappen går igång när vännen håller upp huven, och regnet går inte att ta förrän det har landat', async () => {
  const { v, f } = await vid(3, 'arm0', 'arm1', 'arm2', 'arm3'), m = f.maskin, [x, z] = m.d.knapp, regn = m.d.regn;
  stall(v, E, x - 1.2, z + 2.8);
  stall(v, K, x + 1.9, z + 1.2);
  kor(v, 0.5);
  expect(m.fas).toBe('redo');
  kor(v, 0.4, (n) => [n ? STILLA : SKALL, STILLA]);
  expect({ fas: m.fas, skramlar: v.handelser.some((q) => q.typ === 'fabrik:skramlar') }).toEqual({ fas: 'redo', skramlar: true });
  expect(regn.some((n) => v.finns('godis', n))).toBe(false);
  kor(v, 1.5, (n) => [n === 50 ? SKALL : STILLA, HALL]);
  expect(m.fas).toBe('mullrar');
  // Ett i taget kommer det ner, och till sist finns alltihop.
  let sist = 0, storst = 0;
  kor(v, 12, () => { const nu = regn.filter((n) => v.finns('godis', n)).length; storst = Math.max(storst, nu - sist); sist = nu; return [STILLA, STILLA]; });
  expect({ sist, storst: storst <= 2, fas: m.fas }).toEqual({ sist: 12, storst: true, fas: 'lugn' });
});
test('de tre guldbenen är inlåsta tills båda har gjort sitt', async () => {
  // Röret: först den gula kranen, sedan den blå.
  {
    const { v, f } = await vid(0, 'band1'), { gul, bla } = f.roret.d;
    stall(v, K, gul[0] - 1.6, gul[2] + 0.4);
    stall(v, E, bla[0] - 1.8, bla[2] + 0.6);
    kor(v, 4, (n) => [n % 60 ? STILLA : SKALL, STILLA]);
    expect({ f: f.roret.f, finns: v.finns('ben', 0) }).toEqual({ f: 1, finns: false });
    kor(v, 2.5);
    kor(v, 3, () => [STILLA, HALL]);
    expect(f.roret.f).toBe(2);
    kor(v, 3, (n) => [n ? STILLA : SKALL, STILLA]);
    expect(v.finns('ben', 0)).toBe(true);
  }
  // Kroken: bara nere så länge vännen håller i repet.
  {
    const { v, f } = await vid(1, 'klon', 'pressen'), { x, z, rep } = f.kroken.d;
    stall(v, E, x, z);
    stall(v, K, rep[0] + 1.6, rep[1]);
    kor(v, 3, (n) => [n % 50 ? STILLA : tryck({ hopp: 1 }), STILLA]);
    expect(v.ben.size).toBe(0);
    kor(v, 3, () => [STILLA, HALL]);
    expect([...v.ben]).toEqual([1]);
  }
  // Locket: går inte att lyfta förrän maskinen har lugnat sig, och benet går bara att ta medan vännen håller.
  for (const klar of [false, true]) {
    const { v, f } = await vid(3, 'arm0', 'arm1', 'arm2', 'arm3', ...(klar ? ['rapen'] : [])), { x, z, topp } = f.locket.d;
    stall(v, K, x + 2.2, z + 1);
    stall(v, E, x, z, topp * 2);
    kor(v, 1.5);
    expect(v.ben.size).toBe(0);
    kor(v, 1.5, () => [STILLA, HALL]);
    expect({ klar, ben: v.ben.size }).toEqual({ klar, ben: +klar });
  }
});
test('lastporten går upp ett ryck för varje skall medan vännen drar, och glider ner när den släpper', async () => {
  const { v, f } = await vid(4), p = f.porten;
  stall(v, E, 0.8, -368);
  stall(v, K, p.d.kedja[0], p.d.kedja[1] + 1.8);
  kor(v, 3, (n) => [n % 60 ? STILLA : SKALL, STILLA]);
  expect(p.oppen).toBeLessThan(0.02);
  kor(v, 1.5, (n) => [n === 10 ? SKALL : STILLA, HALL]);
  const ett = p.oppen;
  expect(ett > 0.25 && ett < 0.45).toBe(true);
  kor(v, 1);
  expect(p.oppen).toBeLessThan(ett);
  kor(v, 6, (n) => [n % 60 === 10 ? SKALL : STILLA, HALL], () => p.klar);
  expect(p.klar).toBe(true);
});
test('hyssen: orgeln spelar hela skalan och tuggummit spricker bara när båda är med', async () => {
  const toner = (v: Varld) => v.handelser.filter((q) => q.typ === 'fabrik:ton').length;
  const { v, f } = await vid(1, 'klon', 'pressen'), { orgel, bubbla } = f.data.fynd;
  stall(v, E, orgel.x - 1.4, orgel.z + 2.6);
  stall(v, K, orgel.x + 1.2, orgel.z + 1.9);
  kor(v, 1.5, (n) => [n ? STILLA : SKALL, STILLA]);
  expect(toner(v)).toBe(3);
  kor(v, 1.5, (n) => [n === 20 ? SKALL : STILLA, HALL]);
  expect(toner(v)).toBe(3 + orgel.antal);
  const b = await vid(2);
  stall(b.v, E, bubbla.x + 0.4, bubbla.z + 2.8);
  stall(b.v, K, bubbla.spak[0] - 1.4, bubbla.spak[1] + 0.6);
  kor(b.v, 2, (n) => [n % 50 ? STILLA : SKALL, STILLA]);
  expect(b.f.bubblan.antal).toBe(0);
  kor(b.v, 2.2, (n) => [n === 100 ? SKALL : STILLA, HALL]);
  expect({ antal: b.f.bubblan.antal, bada: b.f.kladd.every((q) => q.vad === 'tuggummi' && q.kvar > 0) }).toEqual({ antal: 1, bada: true });
});

// ---------- Hela kapitlet ----------
test('allt godis går att nå: det ligger på golv, band och grädde, eller i vägen för klon, flotten och den som flyger', async () => {
  const { v, f } = await vid(0), fel: object[] = [], iLuften: number[] = [], { data } = f;
  bana.godis.forEach((q, i) => {
    const golv = [
      ...bana.block.filter((k) => (k.typ === 'mark' || k.typ === 'osynlig') && Math.abs(q.x - k.x) < k.b / 2 - 0.2 && Math.abs(q.z - k.z) < k.d / 2 - 0.2).map((k) => k.topp),
      ...data.band.filter((b) => Math.abs(q.x - b.x) < b.b / 2 && q.z < b.fran[0] && q.z > b.till[0]).map((b) => f.band.yta(b, q.z)),
      ...data.sprits.klickar.filter((k) => Math.hypot(k.x - q.x, k.z - q.z) < k.r).map((k) => k.topp), ...(Math.abs(q.x - data.deg.x) < data.deg.b / 2 && q.z < data.deg.fran && q.z > data.deg.till ? [0] : []),
    ], topp = Math.max(-9, ...golv);
    if (q.y - topp > 1.2) return iLuften.push(i);
    const inuti = v.egna.runt!().some(([x, z, r]) => Math.hypot(x - q.x, z - q.z) < r + 0.25 && topp < 2.9) || bana.skalar.some((s) => Math.hypot(skalX(s) - q.x, s.z - q.z) < 1);
    if (inuti || q.y - topp < 0.3) fel.push({ i, ...q });
  });
  expect(fel).toEqual([]);
  // Det som hänger i luften: ett ovanför svampen, fem för klon, sex för flotten och tre för den som flyger.
  expect(iLuften.length).toBe(15);
  const r = await spela({ sparat: skal(2), till: (w) => w.hundar.every((h) => h.z < -290) });
  expect(iLuften.filter((i) => bana.godis[i].scen === 2 && !r.v.godis.has(i))).toEqual([]);
  const klo = await vid(1), kl = klo.f.klo;
  for (const i of iLuften.filter((k) => bana.godis[k].scen === 1)) {
    const g = bana.godis[i];
    Object.assign(kl.kula, { inne: true, nr: g.z > -103 ? 0 : 1 });
    Object.assign(kl.klo, { har: true, lage: 'fri', x: g.x, y: kl.plats[1] + INST.fabrik.klo.tak, z: g.z, vx: 0, vz: 0, gx: 0, gz: 0 });
    klo.v.hundar[E].ombord = 'klon';
    kor(klo.v, 0.1);
    expect({ i, tagen: klo.v.godis.has(i) }).toEqual({ i, tagen: true });
  }
});
test('vägen: över bron i mitten, och den som har hoppat ner från en våning hittar upp igen', async () => {
  const { v, f } = await vid(2);
  stall(v, E, 9, -212);
  expect(f.vag(E, { x: 8, z: -230 })).toMatchObject({ z: -214.1 });
  expect(Math.abs(f.vag(E, { x: 8, z: -230 })!.x)).toBeLessThan(2);
  expect(f.vag(E, { x: 0, z: -200 })).toBeNull();
  // Muggarna och grädden är trappor för den som är på golvet, men inte för den som redan är uppe.
  stall(v, K, 4, -70);
  expect(f.vag(K, { x: 0, z: -90 })).toMatchObject({ x: 0, z: -75, gor: 'skall' });
  stall(v, K, 4, -79.5, 3);
  expect(f.vag(K, { x: 0, z: -90 })).toBeNull();
  const k = new Kompis(true);
  stall(v, K, 5, -140);
  const s = kor(v, 12, () => [STILLA, k.las(v, K)], () => v.hundar[K].paMarken && v.hundar[K].z < -157.5);
  expect({ y: Math.round(v.hundar[K].y), fort: s < 8 }).toEqual({ y: 3, fort: true });
});
test('ingen väntar mer än tio sekunder på den andra', async () => {
  const still = [0, 0], langst = [0, 0], var_ = ['', ''], forr = [[0, 0], [0, 0]];
  await spela({ varje: (v) => v.hundar.forEach((h, i) => {
    const gor = Math.hypot(h.x - forr[i][0], h.z - forr[i][1]) > 0.012 || h.hallerFormaga || !!h.fast || h.dricker > 0 || !!fabrik(v).klo.klo.har;
    forr[i] = [h.x, h.z];
    still[i] = gor ? 0 : still[i] + INST.steg;
    if (still[i] > langst[i]) (langst[i] = still[i]), (var_[i] = v.moment()?.id ?? 'slut');
  }) });
  console.log(langst.map((t) => +t.toFixed(1)), var_);
  for (const t of langst) expect(t).toBeLessThan(10);
});
test('inget låser sig: hur hundarna än har irrat runt går det att klara resten', async () => {
  for (const n of [0, 1, 2, 3]) {
    let fro = 7919 * (n + 3);
    const slump = () => (fro = (fro * 1103515245 + 12345) % 2147483648) / 2147483648;
    const v = await skapa(skal(n)), k = dator(v), q = [0, 1].map(() => ({ x: 0, z: 0, till: 0, haller: false, sjalv: false }));
    // Halva tiden spelar de som vanligt, och halva tiden trycker de på måfå.
    kor(v, 40, (nr) => {
      const s = k();
      q.forEach((p, i) => {
        if (nr >= p.till) Object.assign(p, { sjalv: slump() < 0.55, x: slump() * 2 - 1, z: slump() * 2 - 1.25, till: nr + 20 + slump() * 130, haller: slump() < 0.35 });
        if (!p.sjalv) s[i] = { ...s[i], x: p.x, z: p.z, hopp: +(slump() < 0.03), formaga: +(slump() < 0.05), hallerFormaga: p.haller };
      });
      return s;
    }, () => v.klar);
    kor(v, 230, dator(v), () => v.klar);
    expect({ n, klar: v.klar, moment: v.moment()?.id, lage: v.klar ? 0 : v.hundar.map((h) => [h.x, h.y, h.z].map(Math.round).join()) }).toEqual({ n, klar: true, moment: undefined, lage: 0 });
  }
}, 60000);

test('varje händelse i fabriken låter, och alla inspelningar som behövs finns', () => {
  const regler = Object.values(import.meta.glob('../src/regler/*.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>).join('\n');
  const typer = new Set([...regler.matchAll(/'fabrik:([a-z]+)'/g)].map((m) => m[1])), namn = new Set(Object.keys(import.meta.glob('../src/ljud/effekter/*.m4a', { query: '?url' })).map((f) => f.replace(/^.*\/|(-\d+)?\.m4a$/g, '')));
  // När tratten har kallat klart händer inget som ska höras.
  typer.delete('tyst');
  expect([...typer].filter((t) => !LJUD[t])).toEqual([]);
  expect(Object.keys(LJUD).filter((t) => !typer.has(t))).toEqual([]);
  const laten = Object.values(LJUD).flatMap((f) => [0, 1].map((nr) => f!({ nr }, 2)));
  expect(laten.flatMap((q) => (q.in ?? []).map(([n]) => n)).filter((n) => !namn.has(n))).toEqual([]);
  // Saknas en inspelning ska något annat låta i stället.
  expect(laten.filter((q) => !q.ton && !q.annars).length).toBe(0);
});
