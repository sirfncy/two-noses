import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { DRAKEN, korallrevet as b } from '../src/varldar/korallrevet';
import { spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(b), D = INST.hav.drake, DT = INST.steg;
type Tryck = Partial<Styrning>;
const draken = (v: Varld) => havet(v)!.revet.draken!;
/** Allt som hände, och när. */
const kor = (v: Varld, sek: number, styr: (t: number) => [Tryck, Tryck], till = () => false) => {
  const hant: [string, number][] = [];
  let n = 0;
  for (; n < sek * 60 && !till(); n++) {
    const [a, c] = styr(n * DT);
    v.handelser.length = 0;
    v.steg([{ ...STILLA, ...a }, { ...STILLA, ...c }]);
    for (const h of v.handelser) if (h.typ.startsWith('hav:')) hant.push([h.typ.slice(4), n * DT]);
  }
  return { hant, tid: n * DT, har: (typ: string) => hant.some(([q]) => q === typ) };
};
/** En ström, med den stora vid stenen och den lilla i vattnet bredvid. De som ligger före är redan stängda. */
const vid = async (nr: number) => {
  const v = await skapa(), q = draken(v), liten = v.med('skall') as H2, stor = v.med('klibb') as H2, p = DRAKEN.strommar[nr];
  v.auto[0] = v.auto[1] = false;
  for (const s of q.strommar.slice(0, nr)) (s.klar = true), (s.styrka = 0), s.tagna.fill(9), s.luckor.fill(1);
  const [sx, sz] = q.ut(p, 1.1, 0.2), [lx, lz] = q.ut(p, 3.4, 0.4);
  stall(v, stor, sx, sz), stall(v, liten, lx, lz);
  const par = (l: Tryck, s: Tryck): [Tryck, Tryck] => (liten ? [s, l] : [l, s]);
  /** Spaken som för den lilla mot en ruska. `av` är hur mycket fel den siktar, i radianer. */
  const mot = (av = 0): Tryck => { const nu = q.nu; if (!nu || q.fas !== 'drake') return {}; const k = nu.tagna.findIndex((t) => t < 0), u = Math.max(-1, Math.min(1, (q.fel(nu, k) + av) * 4)), a = q.p.vinkel + q.v; return { x: -Math.sin(a) * u, z: Math.cos(a) * u }; };
  return { v, q, liten, stor, par, mot, s: q.strommar[nr] };
};
/** Den lilla ligger rätt och skäller, och den stora släpper så här många sekunder senare (eller före). */
const forsok = async (nr: number, sen: number, sikta = 0, missar = 0) => {
  const { v, q, par, mot, s } = await vid(nr);
  kor(v, 2.5, () => par(mot(sikta), { hallerFormaga: true }));
  expect(q.fas).toBe('drake');
  q.missar = missar;
  const skall = Math.max(0, -sen) + 0.1, slapp = skall + sen;
  let skallt = false;
  const r = kor(v, 5, (t) => { const nu = t >= skall && !skallt; skallt ||= nu; return par({ ...mot(sikta), formaga: +nu }, { hallerFormaga: t < slapp || t > slapp + 0.6 }); }, () => q.fas === 'biter' || (skallt && q.missar > missar));
  return { v, q, s, r, traff: q.fas === 'biter' };
};

test('två hundar stänger alla tre strömmarna på under en minut, och en i taget', async () => {
  const klara: number[] = [];
  const r = await spela({ sekunder: 60, varje: (v) => { const n = draken(v).strommar.filter((s) => s.klar).length; if (n > klara.length) klara.push(v.stegNr * DT); } });
  expect(klara.length).toBe(3);
  expect(klara[2]).toBeLessThan(45);
  expect(draken(r.v).strommar.every((s) => s.styrka === 0 && s.luckor.every((l) => l === 1))).toBe(true);
});
test('skallet och släppet ska komma tätt ihop, i vilken ordning som helst', async () => {
  for (const nr of [0, 1, 2]) {
    const f = D.fonster[nr];
    for (const sen of [0, f - 0.12, -(f - 0.12)]) expect({ nr, sen, traff: (await forsok(nr, sen)).traff }).toEqual({ nr, sen, traff: true });
    for (const sen of [f + 0.25, -(f + 0.25)]) expect({ nr, sen, traff: (await forsok(nr, sen)).traff }).toEqual({ nr, sen, traff: false });
  }
});
test('varje miss gör det lättare, både i tid och i sikte', async () => {
  const sen = D.fonster[2] + 0.25;
  expect((await forsok(2, sen, 0, 0)).traff).toBe(false);
  expect((await forsok(2, sen, 0, 1)).traff).toBe(true);
  const snett = D.sikt + 0.1;
  expect((await forsok(0, 0, snett, 0)).traff).toBe(false);
  expect((await forsok(0, 0, snett, 3)).traff).toBe(true);
});
test('i fel ögonblick far den lilla förbi och hänger strax i slangen igen', async () => {
  const { v, q, s, r } = await forsok(0, 0, 0.55);
  expect([r.har('forbi'), q.fas, s.klar, q.missar]).toEqual([true, 'ut', false, 1]);
  const liten = v.med('skall') as H2, par = (l: Tryck, st: Tryck): [Tryck, Tryck] => (liten ? [st, l] : [l, st]);
  const om = kor(v, 4, () => par({}, { hallerFormaga: true }), () => q.fas === 'drake' && q.r < D.kort + 0.15);
  expect(om.tid).toBeLessThan(1.6);
});
test('bara ett ryck i tången stänger strömmen: inte att hålla, inte att skälla och inte att släppa', async () => {
  for (const satt of ['haller', 'skaller', 'slapper'] as const) {
    const { v, s, par, mot } = await vid(0);
    kor(v, 12, (t) => par({ ...mot(), formaga: +(satt === 'skaller' && Math.round(t * 60) % 60 === 0) }, { hallerFormaga: satt !== 'slapper' || t % 2 < 1.2 }));
    expect({ satt, klar: s.klar }).toEqual({ satt, klar: false });
  }
});
test('så länge det strömmar kommer ingen förbi, varken på botten, i en båge över eller med hjälp av slangen', async () => {
  for (const nr of [0, 1, 2]) for (const x of [-7, -3, 1, 6, 10]) for (const hopp of [false, true]) {
    const { v, q, s } = await vid(nr), z = s.p.sten.z;
    stall(v, 0, x - 0.8, z + 5), stall(v, 1, x + 0.8, z + 5);
    let langst = 99;
    kor(v, 9, (t) => { langst = Math.min(langst, ...v.hundar.map((h) => -q.in_(s.p, h.x, h.z)[1] * -1)); const h = +(hopp && Math.round(t * 60) % 22 === 0); return [{ z: -1, hopp: h }, { z: -1, hopp: h }]; });
    expect({ nr, x, hopp, stopp: langst > -3 && !s.klar }).toEqual({ nr, x, hopp, stopp: true });
  }
});
test('båda är inne i bilden och ingen hamnar i en sten medan den lilla svävar', async () => {
  const { v, q, liten, stor, par } = await vid(1);
  let narmast = 9, bredast = 0;
  kor(v, 14, (t) => { const l = v.hundar[liten], st = v.hundar[stor]; if (q.fas === 'drake' && t > 1) (narmast = Math.min(narmast, Math.hypot(l.x - st.x, l.z - st.z))), (bredast = Math.max(bredast, Math.abs(q.v))); return par({ x: 0, z: Math.sin(t * 0.8) > 0 ? 1 : -1 }, { hallerFormaga: true }); });
  expect(narmast).toBeGreaterThan(D.kort - 0.5);
  expect(bredast).toBeGreaterThan(D.vidd * 0.8);
  expect(bredast).toBeLessThan(D.vidd + 0.01);
});
test('datorns hund klarar båda rollerna, även med en spelare som svarar sent, och börjar aldrig själv', async () => {
  for (const jag of [0, 1] as const) for (const sek of [0.2, 0.5, 0.8]) {
    const v = await skapa(), k = [0, 1].map((i) => new Kompis(i === jag)), sen = Math.round(sek * 60), ko: Styrning[] = [];
    v.ensam = jag;
    let n = 0;
    for (; n < 60 * 130 && draken(v).nu; n++) {
      const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning];
      ko.push(s[jag]);
      s[jag] = ko.length > sen ? ko.shift()! : STILLA;
      v.steg(s);
    }
    expect({ jag, sek, klar: !draken(v).nu }).toEqual({ jag, sek, klar: true });
  }
});
test('en sparning från tiden före strömmarna går att spela vidare', async () => {
  for (const losta of [[], ['proppen'], ['proppen', 'ankaret']]) {
    const r = await spela({ sparat: vidSkal(0, losta), sekunder: 130 });
    expect({ losta, skal: r.v.skal > 0 }).toEqual({ losta, skal: true });
  }
  for (const n of [1, 2]) { const v = await skapa(vidSkal(n, [])); expect(draken(v).nu).toBeNull(); }
});
test('är båda redan förbi räknas strömmarna som lösta', async () => {
  const v = await skapa(), z = DRAKEN.strommar[2].sten.z;
  stall(v, 0, -1, z - 5), stall(v, 1, 1, z - 5);
  kor(v, 0.1, () => [{}, {}]);
  expect(draken(v).nu).toBeNull();
});
test('i den sista strömmen åker luckorna upp igen om det dröjer, men bara ett par gånger och allt saktare', async () => {
  const { v, q, s, par, mot } = await vid(2), upp: number[] = [];
  /** Tar en ruska till, och väntar sedan så här länge. */
  const ta = () => { const fore = s.tagna.filter((t) => t >= 0).length; let nr = 0; return kor(v, 14, () => { const nu = q.framfor >= 0 && q.skallt < 0 && q.haller && nr++ > 20; return par({ ...mot(), formaga: +nu }, { hallerFormaga: q.skallt < 0 && q.fas === 'drake' || q.fas === 'fri' }); }, () => s.tagna.filter((t) => t >= 0).length > fore); };
  for (let n = 0; n < D.oppnasMest; n++) {
    ta();
    expect(s.tagna.some((t) => t >= 0)).toBe(true);
    const r = kor(v, 30, () => par({}, { hallerFormaga: true }), () => s.igen > n);
    expect([r.har('trycks'), r.har('uppigen'), s.tagna.every((t) => t < 0)]).toEqual([true, true, true]);
    upp.push(r.tid);
  }
  expect(upp[1]).toBeGreaterThan(upp[0] + 2);
  // Tredje gången ligger de kvar hur länge det än dröjer.
  ta();
  kor(v, 25, () => par({}, { hallerFormaga: true }));
  expect(s.tagna.some((t) => t >= 0)).toBe(true);
});
