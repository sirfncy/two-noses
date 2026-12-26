import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { backar } from '../src/regler/sockret';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { mot, spelare, stall } from './spela';

/** Sockerruset: bandet som är för fort, och bron av rån som rasar. */
const { skapa, vidSkal, spela } = spelare(bana), F = INST.fabrik.socker, [E, K] = [0, 1] as const;
const tryck = (s: Partial<Styrning>): Styrning => ({ ...STILLA, ...s }), FRAM = tryck({ z: -1 }), HALL = tryck({ hallerFormaga: true }), TRYCK = tryck({ formaga: 1 });
/** I degrummet, framför bandet. Spelarna hoppar själva. */
async function vidBandet(losta: string[] = []) {
  const v = await skapa(vidSkal(2, [...lostaFore(bana, 2), ...losta])), f = fabrik(v);
  v.auto[0] = v.auto[1] = false;
  return { v, f, s: f.sockret, bro: f.sockret.d.bro, b: f.sockret.bandet.b, e: v.hundar[E], k: v.hundar[K] };
}
/** På golvet mellan bandet och bron, som om båda redan var över. */
async function vidBron(x: [number, number] = [-1.1, 1.1], z = -295.4) {
  const allt = await vidBandet();
  allt.s.bandet.klar = true;
  stall(allt.v, E, x[0], z);
  stall(allt.v, K, x[1], z);
  return allt;
}
/** Kör en stund, eller tills något har hänt. Svarar med tiden i sekunder. */
function kor(v: Varld, sek: number, styr: (n: number) => [Styrning, Styrning] = () => [STILLA, STILLA], till?: () => boolean) {
  for (let n = 0; n < sek * 60; n++) {
    if (till?.()) return n / 60;
    v.steg(styr(n));
  }
  return till?.() ? sek : -1;
}
const handelser = (v: Varld) => v.handelser.splice(0).map((h) => h.typ).filter((t) => t.startsWith('fabrik:'));
/** Den lilla springer över bandet och viker undan för klibbet, som en spelare gör. */
const undan = ({ v, s, b }: Awaited<ReturnType<typeof vidBandet>>): Styrning => {
  const h = v.hundar[E], fram = s.droppar.filter((q) => q.flack.z < h.z + 0.6 && h.z - q.flack.z < 9)[0], mal = fram ? -Math.sign(fram.flack.x) * 1.15 : 0;
  return h.z > b.fran[0] + 0.4 ? mot(v, E, 0, b.fran[0] - 0.4) : tryck({ x: Math.max(-1, Math.min(1, (mal - h.x) * 1.5)), z: -1 });
};
/** Ger hundarna rus på en gång, som om de just hade ätit. */
const ge = (s: Awaited<ReturnType<typeof vidBandet>>['s'], ...vilka: (0 | 1)[]) => vilka.forEach((i) => { s.rus[i] = s.hela[i] = F.rus; });

// ---------- Hammaren ----------
test('den stora hissar karamellen, och när den slår ner far en bit till vännens fat. Släpper hon för tidigt sjunker den bara', async () => {
  const { v, s } = await vidBandet(), [h] = s.hammare, [x, z] = backar(h.d);
  stall(v, K, x, z);
  stall(v, E, 6, -270);
  kor(v, 0.1);
  handelser(v);
  // Ett kort ryck räcker inte.
  kor(v, F.lyft * 0.4, () => [STILLA, HALL]);
  expect(h.lyft).toBeGreaterThan(0.2);
  kor(v, 2);
  expect({ lyft: h.lyft, fat: h.fat[0].lage, slag: handelser(v).includes('fabrik:hammaren') }).toEqual({ lyft: 0, fat: 'tomt', slag: false });
  // Hon har repet i munnen och backar bort från vikten medan den går upp.
  kor(v, F.lyft * 0.8, () => [STILLA, HALL]);
  expect({ mun: v.hundar[K].mun, backat: (v.hundar[K].x - x) * Math.sign(h.d.rep - h.d.x) > F.backar * 0.5 }).toEqual({ mun: true, backat: true });
  kor(v, 2);
  h.fat[0].lage = 'tomt';
  handelser(v);
  // Hela vägen upp, och då faller den av sig själv.
  const tid = kor(v, 3, () => [STILLA, HALL], () => h.fat[0].lage === 'ligger');
  expect(tid).toBeGreaterThan(F.lyft);
  expect(tid).toBeLessThan(2.2);
  // Ligger det redan en bit där kommer det ingen till, hur mycket hon än slår.
  handelser(v);
  kor(v, 5, () => [STILLA, HALL]);
  expect(handelser(v).filter((t) => t === 'fabrik:fatet').length).toBe(0);
});
test('den lilla kan inte dra i repet, och ingen äter ur den andras fat', async () => {
  const { v, s, e, k } = await vidBandet(), [h, stor] = s.hammare, [x, z] = backar(h.d);
  stall(v, E, x, z);
  stall(v, K, 6, -270);
  kor(v, 4, (n) => [tryck({ formaga: +(n % 50 === 0), hallerFormaga: true }), STILLA]);
  expect({ lyft: h.lyft, fat: h.fat[0].lage }).toEqual({ lyft: 0, fat: 'tomt' });
  // Bitarna ligger framme. Var och en får bara sin egen.
  h.fat[0].lage = 'ligger';
  stor.fat.forEach((f) => (f.lage = 'ligger'));
  for (const [i, w, f] of [[K, k, h.fat[0]], [K, k, stor.fat[0]], [E, e, stor.fat[1]]] as const) {
    stall(v, i, f.d.x - 0.8, f.d.z + 0.4);
    expect(s.handling(w, i)).toBe(null);
  }
  stall(v, E, h.fat[0].d.x - 0.8, h.fat[0].d.z + 0.4);
  expect(s.handling(e, E)).toEqual({ typ: 'egen', id: 'socker0' });
  kor(v, 0.1, (n) => [n ? STILLA : TRYCK, STILLA]);
  // Den står still och tuggar, och sedan springer den dubbelt så fort en stund.
  expect({ ater: !!s.ater[E], fat: h.fat[0].lage }).toEqual({ ater: true, fat: 'tomt' });
  kor(v, F.ater, () => [FRAM, STILLA]);
  expect(s.rus[E]).toBeGreaterThan(F.rus - 0.2);
  stall(v, E, -4, -266.4);
  const forr = e.z;
  kor(v, 0.5, () => [FRAM, STILLA]);
  expect((forr - e.z) / 0.5).toBeGreaterThan(12);
  kor(v, F.rus, () => [STILLA, STILLA]);
  expect(s.rus).toEqual([0, 0]);
});

// ---------- Bandet som är för fort ----------
test('utan socker kommer ingen över bandet, hur de än hoppar', async () => {
  for (const i of [E, K] as const) for (const mellan of [0, 26, 31, 37, 44, 52]) {
    const { v, b } = await vidBandet(), h = v.hundar[i];
    stall(v, i, 0.4, b.fran[0] + 1.6);
    stall(v, i ? E : K, 7, -269);
    let langst = 0;
    kor(v, 9, (n) => { langst = Math.min(langst, h.z); const s = tryck({ z: -1, hopp: +(!!mellan && n % mellan < 2) }); return i ? [STILLA, s] : [s, STILLA]; });
    expect(langst, `hund ${i}, hopp vart ${mellan}`).toBeGreaterThan((b.fran[0] + b.till[0]) / 2);
  }
});
test('med socker går det precis: den lilla kommer över med lite rus kvar, när som helst den börjar', async () => {
  for (const vantar of [0, 0.3, 0.6, 0.9, 1.2, 1.5]) {
    const allt = await vidBandet(), { v, s, e } = allt, [{ fat: [fat] }] = s.hammare;
    stall(v, E, fat.d.x - 0.9, fat.d.z + 0.5);
    stall(v, K, -3, -270.4);
    kor(v, 1 + vantar);
    fat.lage = 'ligger';
    kor(v, F.ater + 0.1, (n) => [n ? STILLA : TRYCK, STILLA]);
    let satt = false;
    const tid = kor(v, 6, () => { satt ||= allt.f.klibbet.hund[E].fast; return [undan(allt), STILLA]; }, () => s.overBandet(e));
    expect({ vantar, over: tid > 0, satt }).toEqual({ vantar, over: true, satt: false });
    expect(s.rus[E], `kvar efter ${vantar}`).toBeGreaterThan(0.3);
    expect(s.rus[E], `kvar efter ${vantar}`).toBeLessThan(F.rus * 0.5);
  }
});
test('den som springer rakt in i en klick på bandet åker tillbaka och skrapas av vid valsen. Efter två missar blir det lättare', async () => {
  const { v, f, s, b, e } = await vidBandet(), { klibbet } = f, tider: number[] = [];
  stall(v, K, -3, -270.4);
  for (const _ of [0, 1]) {
    stall(v, E, 0.95, b.fran[0] + 0.6);
    // En klick har just landat på samma sida som den springer på.
    expect(kor(v, 6, () => [STILLA, STILLA], () => s.droppar.some((q) => q.flack.x > 0 && q.fall >= 1 && q.flack.z < s.d.dropp.z + 1))).toBeGreaterThan(0);
    ge(s, E);
    // Rakt fram tills den sitter fast, och sedan bara kämpar den emot.
    expect(kor(v, 6, () => [tryck({ z: -1, x: (0.95 - e.x) * 1.5 }), STILLA], () => klibbet.hund[E].fast)).toBeGreaterThan(0);
    const z = e.z;
    kor(v, 0.4, () => [FRAM, STILLA]);
    expect(e.z).toBeGreaterThan(z + 1);
    const loss = kor(v, 6, () => [STILLA, STILLA], () => !klibbet.hund[E].fast && e.paMarken && e.z > b.fran[0]);
    expect(loss).toBeGreaterThan(0);
    tider.push(loss);
    kor(v, 4);
  }
  // En miss kostar bara tiden tillbaka.
  expect(Math.max(...tider)).toBeLessThan(3);
  expect(s.missar[0]).toBe(2);
  const [{ fat: [fat] }] = s.hammare;
  fat.lage = 'ligger';
  stall(v, E, fat.d.x - 0.9, fat.d.z + 0.5);
  kor(v, F.ater + 0.1, (n) => [n ? STILLA : TRYCK, STILLA]);
  expect(s.rus[E]).toBeGreaterThan(F.rus + 2 * F.latt.rus - 0.2);
  handelser(v);
  kor(v, 14);
  expect(handelser(v).filter((t) => t === 'fabrik:dropp').length).toBeLessThan(6);
});
test('från andra sidan vänder den lilla bandet, och då går den stora över utan socker', async () => {
  const { v, s, b, k, e } = await vidBandet();
  stall(v, E, -2, -291.6);
  stall(v, K, 0, b.fran[0] + 1.4);
  kor(v, 1);
  expect(s.bandet.fart).toBeLessThan(-5);
  const tid = kor(v, 12, (n) => [tryck({ formaga: +(n % 60 === 0) }), s.bandet.fart > 1 || k.z < b.fran[0] ? FRAM : STILLA], () => s.bandet.klar);
  expect(tid).toBeGreaterThan(0);
  expect(tid).toBeLessThan(7);
  // Sedan droppar det aldrig mer, och ingen klick blir kvar.
  kor(v, 6);
  expect({ droppar: s.droppar.length, flackar: fabrik(v).klibbet.flackar.length, langst: Math.hypot(e.x - k.x, e.z - k.z) < 22 }).toEqual({ droppar: 0, flackar: 0, langst: true });
});

// ---------- Den stora toppen ----------
test('den stora toppen kräver båda: slaget spräcker den, och skallet måste komma innan sprickorna flyter ihop', async () => {
  const { v, s } = await vidBron(), h = s.hammare[1], [x, z] = backar(h.d);
  const borja = () => { stall(v, K, x, z); stall(v, E, 4, -290.8); };
  borja();
  // Skallet ensamt gör ingenting.
  kor(v, 3, (n) => [tryck({ formaga: +(n % 50 === 0) }), STILLA]);
  expect({ topp: h.topp, hog: h.hog }).toEqual({ topp: 1, hog: false });
  // Slaget ensamt spräcker den, men den läker.
  expect(kor(v, 3, () => [STILLA, HALL], () => h.spricka > 0)).toBeGreaterThan(0);
  kor(v, F.sprucken + 0.1);
  expect({ spricka: h.spricka, hog: h.hog }).toEqual({ spricka: 0, hog: false });
  // Den som skällde för sent får lite längre på sig nästa gång.
  expect(h.missar).toBe(1);
  kor(v, 0.3, (n) => [n ? STILLA : TRYCK, STILLA]);
  expect(h.hog).toBe(false);
  // Ett slag och ett skall i rätt ögonblick.
  kor(v, 1);
  borja();
  kor(v, 3, () => [STILLA, HALL], () => h.spricka > 0);
  kor(v, F.sprucken * 0.6);
  kor(v, 0.1, (n) => [n ? STILLA : TRYCK, STILLA]);
  expect(h.hog).toBe(true);
  // En bit till var och en, och faten fylls på av sig själva så att ingen blir utan.
  expect(kor(v, 2, undefined, () => h.fat.every((f) => f.lage === 'ligger'))).toBeGreaterThan(0);
  h.fat.forEach((f) => Object.assign(f, { lage: 'tomt', t: 0 }));
  expect(kor(v, 4, undefined, () => h.fat.every((f) => f.lage === 'ligger'))).toBeGreaterThan(0);
});

// ---------- Bron av rån ----------
test('utan socker hinner ingen över bron, vilket ögonblick den än hoppar, inte ens när den har blivit lättare', async () => {
  for (const i of [E, K] as const) for (const missar of [0, 2]) for (let hoppar = 0.2; hoppar < 3.1; hoppar += 0.1) {
    const { v, s } = await vidBron(), h = v.hundar[i];
    stall(v, i ? E : K, -6, -292);
    s.missar[1] = missar;
    let over = false;
    kor(v, 4, (n) => { over ||= h.z < s.d.bro.till && h.y > -0.2; const q = tryck({ z: -1, hopp: +(n / 60 >= hoppar && n / 60 < hoppar + 0.04) }); return i ? [STILLA, q] : [q, STILLA]; });
    expect(over, `hund ${i}, ${missar} missar, hoppar efter ${hoppar.toFixed(1)}`).toBe(false);
  }
});
test('med rus kommer båda över sida vid sida, och rånen faller precis bakom dem', async () => {
  const { v, s, bro, e, k } = await vidBron();
  ge(s, E, K);
  let narmast = 99;
  const tid = kor(v, 4, () => {
    if (s.fas.nu === 'rasar' && s.fas.t > 0.5 && e.z > bro.till + 1) narmast = Math.min(narmast, ...s.ran.flatMap((q, n) => (q.ligger ? [] : [bro.fran - (n + 1) * 2 - Math.max(e.z, k.z)])));
    return [FRAM, FRAM];
  }, () => s.klar);
  expect(tid).toBeGreaterThan(1);
  expect(tid).toBeLessThan(2.2);
  expect(narmast).toBeGreaterThan(0.8);
  expect(narmast).toBeLessThan(3);
  // Sedan läggs bron en sista gång och ligger kvar, även när någon går tillbaka.
  kor(v, 4);
  expect(s.ran.every((q) => q.ligger)).toBe(true);
  stall(v, E, 0, -300);
  kor(v, 3);
  expect({ fas: s.fas.nu, y: Math.round(e.y), losta: fabrik(v).losta().includes('ranbron') }).toEqual({ fas: 'hel', y: 0, losta: true });
});
test('vännen måste följa med inom en sekund. Den som startar för sent ramlar, studsar tillbaka och kan springa efter', async () => {
  for (const [sen, klarar] of [[0.5, true], [0.8, true], [1.4, false]] as const) {
    const { v, s } = await vidBron();
    ge(s, E, K);
    const tid = kor(v, 3.4, (n) => [FRAM, n / 60 < sen ? STILLA : FRAM], () => s.klar);
    expect({ sen, klarar: tid > 0 }).toEqual({ sen, klarar });
  }
  const { v, s, k } = await vidBron();
  s.hammare[1].hog = true;
  ge(s, E);
  kor(v, 5, () => [FRAM, FRAM], () => s.overBron(v.hundar[E]) && k.z > -296 && k.paMarken);
  expect({ over: s.overBron(v.hundar[E]), k: k.z > -296.2, klar: s.klar }).toEqual({ over: true, k: true, klar: false });
  // Bron läggs igen, faten har fyllts på, och hon kommer efter på egen hand.
  const dator = new Kompis(true);
  expect(kor(v, 12, () => [STILLA, dator.las(v, K)], () => s.klar)).toBeGreaterThan(0);
});
test('efter två fall väntar bron längre', async () => {
  const { v, s } = await vidBron(), tider: number[] = [];
  for (let n = 0; n < 3; n++) {
    kor(v, 6, undefined, () => s.fas.nu === 'hel');
    stall(v, E, 0, -295.4);
    kor(v, 1, () => [FRAM, STILLA], () => s.fas.nu === 'rasar');
    tider.push(kor(v, 3, () => [STILLA, STILLA], () => !s.ran[0].ligger));
  }
  expect(tider[2]).toBeGreaterThan(tider[0] + 0.2);
});

// ---------- Datorns hund ----------
test('två datorer klarar båda delarna på en gång, från skålen före varje gång lika', async () => {
  const tider = [];
  for (let n = 0; n < 2; n++) tider.push((await spela({ sparat: vidSkal(2, lostaFore(bana, 2)), sekunder: 40, till: (v) => fabrik(v).sockret.klar })).tid);
  expect(tider[0]).toBe(tider[1]);
  expect(tider[0]).toBeLessThan(18);
});
test('den som spelar ensam klarar det med datorn, och datorn går aldrig ut på bron utan rus', async () => {
  for (const jag of [E, K] as const) {
    const allt = await vidBandet(), { v, s, b, bro } = allt, dator = new Kompis(), min = new Kompis(true), h = v.hundar[jag];
    v.auto[jag ? 0 : 1] = true;
    let utan = false;
    const tid = kor(v, 60, () => {
      const d = dator.las(v, jag ? 0 : 1), m = min.las(v, jag), hon = v.hundar[jag ? 0 : 1];
      utan ||= !s.klar && s.paBron(hon) && hon.paMarken && !s.rus[jag ? 0 : 1];
      // Spelaren är lite långsam, och äter först när hon har stått en stund vid fatet.
      if (m.formaga && v.stegNr % 90 > 45) m.formaga = 0;
      return jag ? [d, m] : [m, d];
    }, () => s.klar);
    expect({ jag, klar: tid > 0, utan, h: h.z < bro.till, b: s.bandet.klar && b.id === 'rus' }).toEqual({ jag, klar: true, utan: false, h: true, b: true });
    expect(tid).toBeLessThan(35);
  }
});
test('en ensam hund kommer varken över bandet eller bron', async () => {
  for (const bara of [E, K] as const) {
    const r = await spela({ bara, sparat: vidSkal(2, lostaFore(bana, 2)), sekunder: 40 });
    expect({ bara, band: fabrik(r.v).sockret.bandet.klar, klar: fabrik(r.v).sockret.klar, z: r.v.hundar[bara].z > -276 }).toEqual({ bara, band: false, klar: false, z: true });
  }
});

test('den som står längst ut på den bortre stranden, bredvid bron, är över, och då ligger bron kvar', async () => {
  for (const sida of [-1, 1]) for (const i of [E, K] as const) {
    const { v, s, bro } = await vidBron(), h = v.hundar[i];
    stall(v, i, sida * 5, bro.till + 0.2);
    stall(v, i ? E : K, 0, bro.till - 2);
    kor(v, 0.5);
    expect({ y: Math.round(h.y * 10), over: s.overBron(h), klar: s.klar }, `hund ${i}, sida ${sida}`).toEqual({ y: 0, over: true, klar: true });
  }
  // Den som står mitt på bron är inte över förrän den har kommit i land.
  const { v, s, bro } = await vidBron();
  stall(v, E, 0, bro.till + 0.5);
  expect(s.overBron(v.hundar[E])).toBe(false);
});

test('är spelaren redan över bron kommer datorns lilla hund efter på en gång', async () => {
  for (const x of [-4, -1.1, 2, 5]) for (const bort of [2, 5]) {
    const { v, s, e, bro } = await vidBron([x, 0]), ai = new Kompis();
    // Toppen är sprucken, och datorns hund hoppar av sig själv.
    s.hammare[1].hog = true;
    v.auto[E] = true;
    stall(v, K, 0, bro.till - bort);
    const tid = kor(v, 20, () => [ai.las(v, E), STILLA], () => s.overBron(e) && e.paMarken);
    expect({ x, bort, over: s.overBron(e) }).toEqual({ x, bort, over: true });
    expect(tid).toBeLessThan(10);
  }
});
