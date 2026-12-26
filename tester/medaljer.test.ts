import { expect, test } from 'vitest';
import { fullt, type Bana } from '../src/regler/bana';
import type { Handelse, HundLage, Varld } from '../src/regler/varld';
import { hamtaMedaljer, MEDALJER, Medaljvakt, SARSKILT } from '../src/spelskarm/medaljer';
import { BILDNAMN } from '../src/spelskarm/medaljbilder';
import { KAPITEL } from '../src/varldar';

const lager = (start: Record<string, string> = {}) => { const m = new Map(Object.entries(start)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const h = (typ: string, hund?: number, nr?: number) => ({ typ, hund, nr }) as unknown as Handelse;
const varld = (bana: Bana, o: { hopp?: number[]; dricker?: number[]; samlat?: number; ben?: number[] } = {}) => ({
  bana, samlat: o.samlat ?? 0, sparning: () => ({ ben: o.ben ?? [] }), hundar: [0, 1].map((i) => ({ antalHopp: o.hopp?.[i] ?? 0, dricker: o.dricker?.[i] ?? 0 }) as HundLage),
}) as unknown as Varld;
const nya = (v: Medaljvakt) => v.nya.splice(0).map((m) => m.id);
const koden = Object.values(import.meta.glob<string>('../src/regler/**/*.ts', { eager: true, query: '?raw', import: 'default' })).join('\n');

test('varje medalj har namn, bild och ett sätt att vinna den på', () => {
  expect(MEDALJER.length).toBe(30);
  expect(new Set(MEDALJER.map((m) => m.id)).size).toBe(30);
  expect(new Set(MEDALJER.map((m) => m.namn)).size).toBe(30);
  // De två första raderna hänger kapitel för kapitel.
  expect(MEDALJER.slice(0, 20).map((m) => m.bana)).toEqual([...KAPITEL, ...KAPITEL].map((b) => b.id));
  expect(MEDALJER.filter((m) => !m.id.startsWith('klar-')).map((m) => m.id).sort()).toEqual([...BILDNAMN].sort());
  // Händelserna måste finnas i reglerna, annars går medaljen aldrig att få.
  for (const q of SARSKILT) for (const typ of [q.slut, q.fran, ...(q.utan ?? [])]) if (typ) expect(koden.includes(`'${typ}'`), `${q.id}: ${typ}`).toBe(true);
});

test('det särskilda i varje kapitel går att vinna, men inte om man missar', () => {
  for (const q of SARSKILT) {
    const bana = KAPITEL.find((b) => b.id === q.bana)!, spela = (...typer: (string | undefined)[]) => { const v = new Medaljvakt(KAPITEL, lager()); v.borja(bana, true); for (const t of typer) if (t) v.handelse(h(t)); return nya(v); };
    expect(spela(q.fran, q.slut), q.id).toEqual([q.id]);
    if (q.fran) expect(spela(q.slut), q.id).toEqual([]);
    for (const u of q.utan ?? []) expect(spela(q.fran, u, q.slut), q.id).toEqual([]);
    // I ett annat kapitel händer ingenting.
    const annan = new Medaljvakt(KAPITEL, lager());
    annan.borja(KAPITEL.find((b) => b.id !== q.bana)!, true);
    for (const t of [q.fran, q.slut]) if (t) annan.handelse(h(t));
    expect(nya(annan)).toEqual([]);
  }
});

test('det man gör samtidigt räknas bara när det är samtidigt', () => {
  const v = new Medaljvakt(KAPITEL, lager()), b = KAPITEL[0], DT = 1 / 60, hopp = [0, 0], vanta = (s: number) => { for (let i = 0; i < s * 60; i++) v.steg(varld(b, { hopp }), DT); };
  v.borja(b, true);
  const ihop = (mellan: number) => { hopp[0]++; vanta(mellan); hopp[1]++; vanta(0.8); };
  vanta(0.1);
  for (let i = 0; i < 4; i++) ihop(0.05);
  expect(nya(v)).toEqual([]);
  // Ett hopp där vännen inte är med: de får börja om.
  hopp[0]++;
  vanta(0.5);
  hopp[0]++;
  vanta(0.5);
  for (let i = 0; i < 4; i++) ihop(0.05);
  expect(nya(v)).toEqual([]);
  ihop(0.05);
  expect(nya(v)).toEqual(['takt']);
  // Skallen: Kådas heter klibb och har nummer 0. Tar den tag i något är det inget skall.
  for (let i = 0; i < 3; i++) v.handelse(h('skall', 0)), v.handelse(h('klibb', 1, 1)), vanta(2);
  expect(nya(v)).toEqual([]);
  for (let i = 0; i < 3; i++) v.handelse(h('skall', 0)), v.handelse(h('klibb', 1, 0)), vanta(2);
  expect(nya(v)).toEqual(['duett']);
  v.handelse(h('rulla', 0));
  vanta(1.5);
  v.handelse(h('rulla', 1));
  expect(nya(v)).toEqual([]);
  v.handelse(h('rulla', 0));
  expect(nya(v)).toEqual(['lerbad']);
  v.steg(varld(b, { hopp, dricker: [0.2, 0] }), DT);
  expect(nya(v)).toEqual([]);
  v.steg(varld(b, { hopp, dricker: [0.2, 0.1] }), DT);
  expect(nya(v)).toEqual(['skal']);
});

test('slutet av kapitlet ger sina medaljer, och de finns kvar nästa gång', () => {
  const l = lager(), b = KAPITEL[0], v = new Medaljvakt(KAPITEL, l);
  v.borja(b, true);
  v.klart(varld(b, { samlat: fullt(b), ben: b.ben.map((_, i) => i) }), 2);
  expect(nya(v).sort()).toEqual(['allahundra', 'guldnosar', `klar-${b.id}`, 'torra', 'tvanosar'].sort());
  v.klart(varld(b, { samlat: fullt(b) }), 2);
  expect(nya(v)).toEqual([]);
  expect(hamtaMedaljer(l).length).toBe(5);
  expect(new Medaljvakt(KAPITEL, l).vunna.has('torra')).toBe(true);
  // En bubbla, eller ett kapitel som börjar mitt i, ger inte torra tassar.
  for (const [hel, bubbla] of [[true, true], [false, false]]) {
    const w = new Medaljvakt(KAPITEL, lager());
    w.borja(b, hel);
    if (bubbla) w.handelse(h('bubbla', 0));
    // Tillbaka till den senaste skålen: samma kapitel, och bubblan räknas fortfarande.
    w.borja(b, false);
    w.klart(varld(b), 1);
    expect(nya(w)).toEqual([`klar-${b.id}`]);
  }
});

test('den som redan har spelat får det som räknas i godis på en gång', () => {
  const skatt = (n: (b: Bana) => number) => lager({ 'tva-nosar-rekord': JSON.stringify(Object.fromEntries(KAPITEL.map((b) => [b.id, n(b)]))) });
  expect(nya(new Medaljvakt(KAPITEL, skatt(() => 50)))).toEqual([]);
  expect(nya(new Medaljvakt(KAPITEL, skatt(() => 90)))).toEqual(['benrika']);
  expect(nya(new Medaljvakt(KAPITEL, skatt(fullt)))).toEqual(['allahundra', 'benrika', 'vartenda']);
  // Trasig sparning, eller en medalj som inte finns längre.
  expect(hamtaMedaljer(lager({ 'tva-nosar-medaljer': '{' }))).toEqual([]);
  expect(hamtaMedaljer(lager({ 'tva-nosar-medaljer': '["skal","finnsinte"]' }))).toEqual(['skal']);
});
