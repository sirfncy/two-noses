import * as THREE from 'three';
import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { HUNDAR } from '../src/karaktarer';
import { Kompis } from '../src/regler/kompis';
import { iKorgen, iSkogen, KORG } from '../src/regler/skogen';
import { STILLA, type Styrning } from '../src/regler/styrning';
import { utanfor, type Blicktyp } from '../src/regler/ugglan';
import type { Varld } from '../src/regler/varld';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import ljudkod from '../src/spelskarm/skogsljud.ts?raw';
import { mot, spelare, stall } from './spela';

/** Smygandet förbi den sovande jätteugglan: blickarna, varningen, vindstöten, kvistarna och mossan. Flygturen testas i bokskogen.test.ts. */
const { skapa, vidSkal, spela } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const, U = INST.skog.uggla, D = SKOGEN.uggla;
const ny = async () => { const v = await skapa(vidSkal(3, lostaFore(bokskogen, 3))); return { v, u: iSkogen(v).uggla }; };
type Styr = Styrning | (() => Styrning);
const kor = (v: Varld, sek: number, a: Styr = STILLA, b: Styr = STILLA, till: () => boolean = () => false) => { let n = 0; for (; n < sek * 60 && !till(); n++) v.steg([typeof a === 'function' ? a() : a, typeof b === 'function' ? b() : b]); return n / 60; };
/** Väntar tills hon tittar på ett visst sätt, med hundarna stilla. */
const tills = (v: Varld, typ: Blicktyp, lage: 'varnar' | 'tittar' = 'tittar') => { const u = iSkogen(v).uggla; kor(v, 60, STILLA, STILLA, () => u.lage === lage && u.blick.typ === typ); return u; };
const FRAM: Styrning = { ...STILLA, z: -1 };

test('den som stannar när snarkningen tystnar klarar sig alltid, även en som är långsam', async () => {
  for (const sen of [0, 0.4, 0.75]) {
    const { v, u } = await ny();
    stall(v, LITEN, -3, -284);
    stall(v, STOR, 3, -284);
    let varnad = 0, sedd = 0, blickar = 0;
    // Båda håller spaken framåt så länge hon sover, och släpper den först en stund efter det första tecknet.
    const styr = () => ((varnad = u.lage === 'varnar' ? varnad + 1 / 120 : u.lage === 'sover' ? 0 : 9), u.lage === 'sover' || varnad < sen ? FRAM : STILLA);
    for (let n = 0; n < 60 * 25; n++) {
      v.steg([styr(), styr()]);
      for (const h of v.handelser.splice(0)) (h.typ === 'skog:sedd' && sedd++, h.typ === 'skog:blick' && blickar++);
      // De går bara den första biten om och om igen, så att alla blickar i början hinner komma.
      if (v.hundar.some((h) => h.z < -287.5)) stall(v, LITEN, -3, -284), stall(v, STOR, 3, -284);
    }
    expect({ sen, sedd }).toEqual({ sen, sedd: 0 });
    expect(blickar).toBeGreaterThan(3);
  }
});
test('från det första tecknet till att hon ser går det runt en sekund', async () => {
  const { v } = await ny();
  stall(v, LITEN, -3, -284);
  stall(v, STOR, 3, -284);
  const u = tills(v, 'vanster', 'varnar');
  expect(kor(v, 5, STILLA, STILLA, () => u.lage === 'tittar')).toBeCloseTo(U.lar, 1);
  u.tur = 2;
  tills(v, 'hoger', 'varnar');
  expect(kor(v, 5, STILLA, STILLA, () => u.lage === 'tittar')).toBeCloseTo(U.varnar, 1);
  expect(U.varnar).toBeGreaterThanOrEqual(1);
});
test('den som rör sig i ljuset blir sedd, men inte den som står utanför eller står still', async () => {
  // Vänster öga tar den som är till vänster. Den till höger får gå.
  for (const [i, ser] of [[LITEN, true], [STOR, false]] as const) {
    const { v } = await ny();
    stall(v, LITEN, -3, -290);
    stall(v, STOR, 3.4, -290);
    const u = tills(v, 'vanster');
    kor(v, 0.05);
    expect(u.kaglorna().length).toBe(1);
    kor(v, 0.7, i ? STILLA : FRAM, i ? FRAM : STILLA, () => u.lage === 'hoar');
    expect({ i, lage: u.lage }).toEqual({ i, lage: ser ? 'hoar' : 'tittar' });
    if (ser) expect(u.sedd).toBe(i);
  }
  const { v } = await ny();
  stall(v, LITEN, -3, -290);
  stall(v, STOR, 3.4, -290);
  const u = tills(v, 'bada');
  kor(v, 0.15);
  expect(u.kaglorna().length).toBe(2);
  expect(u.kaglorna().every((k, i) => utanfor(k, v.hundar[i].x, v.hundar[i].z) < 0)).toBe(true);
  kor(v, 4, STILLA, STILLA, () => u.lage === 'sover');
  expect(u.lage).toBe('sover');
});
test('när hon ser dem blåser båda ett varv genom luften till gläntans början, och de får smyga om hela vägen', async () => {
  const { v, u } = await ny(), hande: string[] = [];
  u.tur = 3;
  stall(v, LITEN, -3, -298);
  stall(v, STOR, 3, -296);
  kor(v, 0.3);
  tills(v, 'hoger');
  let hogst = 0, varv = 0;
  const klar = kor(v, 12, STILLA, () => (u.lage === 'tittar' ? FRAM : STILLA), () => { hogst = Math.max(hogst, v.hundar[LITEN].y); varv = Math.max(varv, v.hundar[STOR].snurr); hande.push(...v.handelser.splice(0).map((h) => h.typ)); return u.lage === 'sover' && u.miss === 1 && !u.yr; });
  expect(hande.filter((h) => /sedd|hoar|vindstot|lovhog/.test(h))).toEqual(expect.arrayContaining(['skog:sedd', 'skog:hoar', 'skog:vindstot', 'skog:lovhog']));
  expect([hogst > 3, varv > 5.5, klar < 5]).toEqual([true, true, true]);
  // Mjukt i löven, båda hela och på marken, och allt börjar om.
  v.hundar.forEach((h, i) => expect({ i, fel: Math.hypot(h.x - D.start[i][0], h.z - D.start[i][1]) < 0.3, y: h.y < 0.1, bubbla: h.bubbla }).toEqual({ i, fel: true, y: true, bubbla: 0 }));
  expect([u.tur, u.nadd.some(Boolean)]).toEqual([0, false]);
  // Och nu går det bra att smyga hela vägen.
  const k = [new Kompis(true), new Kompis(true)];
  kor(v, 60, () => k[0].las(v, 0), () => k[1].las(v, 1), () => u.lage === 'vaknar');
  expect([u.lage, u.miss]).toEqual(['vaknar', 1]);
});
test('hon tittar på alla sätt, i samma ordning varje gång, och inte bara med höger öga', async () => {
  const ordning = async () => {
    const { v, u } = await ny(), hittat: string[] = [];
    for (const [tur, z] of [[0, -284], [2, -297], [5, -301]]) {
      u.tur = tur;
      stall(v, LITEN, -3, z);
      stall(v, STOR, 3, z);
      kor(v, 26, STILLA, STILLA, () => { for (const h of v.handelser.splice(0)) if (/^skog:(blick|fint)$/.test(h.typ)) hittat.push(`${tur}${u.blick.typ}`); return false; });
    }
    return hittat;
  };
  const a = await ordning();
  expect(await ordning()).toEqual(a);
  const typer = a.map((q) => q.slice(1)), antal = (t: string) => typer.filter((q) => q === t).length;
  expect([...new Set(typer)].sort()).toEqual(['bada', 'bakat', 'fint', 'hoger', 'svep', 'vanster']);
  expect(Math.abs(antal('hoger') - antal('vanster'))).toBeLessThanOrEqual(1);
  // Aldrig samma sak två gånger i rad i de tre delarnas listor.
  for (const del of D.blickar) del.forEach((b, i) => expect(b.typ).not.toBe(del[(i + 1) % del.length].typ));
});
test('när hon vrider huvudet runt och tittar åt andra hållet är det fritt att gå', async () => {
  const { v, u } = await ny();
  u.tur = 2;
  stall(v, LITEN, -3, -297);
  stall(v, STOR, 3, -291);
  tills(v, 'bakat');
  const fore = v.hundar[STOR].z;
  kor(v, 1.9, STILLA, FRAM);
  expect([u.lage, v.hundar[STOR].z < fore - 4]).toEqual(['tittar', true]);
});
test('i mitten hör hon om båda rör sig samtidigt, men inte om de turas om', async () => {
  const { v, u } = await ny();
  u.tur = 2;
  stall(v, LITEN, -3, -296);
  stall(v, STOR, 3, -291);
  kor(v, 0.4, FRAM);
  kor(v, 0.4, STILLA, FRAM);
  expect([u.lage, u.oro < 0.2]).toEqual(['sover', true]);
  kor(v, 1.2, FRAM, FRAM, () => u.lage !== 'sover');
  expect([u.lage, u.blick.typ]).toEqual(['varnar', 'bada']);
});
test('kvistarna knakar under den stora men aldrig under den lilla, och mossan är tyst', async () => {
  const gar = async (i: 0 | 1, pa: (n: number) => readonly [number, number]) => {
    const { v, u } = await ny();
    u.tur = 5;
    stall(v, i, ...pa(0));
    stall(v, i ? LITEN : STOR, i ? -5 : 5, -300);
    let knak = 0, n = 0;
    kor(v, 20, () => (i ? STILLA : mot(v, 0, ...pa(n))), () => (i ? mot(v, 1, ...pa(n)) : STILLA), () => {
      // Här prövas bara ljudet, så hon får inte hinna titta.
      Object.assign(u, { lage: 'sover', vila: 9, t: 0 });
      if (Math.hypot(v.hundar[i].x - pa(n)[0], v.hundar[i].z - pa(n)[1]) < 0.3) n++;
      knak += v.handelser.splice(0).filter((h) => h.typ === 'skog:knak').length;
      return n >= D.kvistar.tuvor.length;
    });
    return { knak, framme: n >= D.kvistar.tuvor.length };
  };
  const mossan = (n: number) => { const q = D.kvistar.tuvor[Math.min(n, D.kvistar.tuvor.length - 1)]; return [q[0], q[1]] as const; }, rakt = (n: number) => [-4.5, -302.4 - n] as const;
  expect(await gar(STOR, mossan)).toEqual({ knak: 0, framme: true });
  expect((await gar(STOR, rakt)).knak).toBeGreaterThan(8);
  expect((await gar(LITEN, rakt)).knak).toBe(0);
});
test('går den stora rakt genom kvistarna vaknar hon till, och mossan ligger så tätt att det går att gå på den', async () => {
  const { v, u } = await ny();
  u.tur = 5;
  stall(v, LITEN, -3, -301);
  stall(v, STOR, -2.5, -302);
  kor(v, 4, STILLA, FRAM, () => u.lage !== 'sover');
  expect(u.lage).toBe('varnar');
  const t = D.kvistar.tuvor;
  for (let k = 1; k < t.length; k++) expect(Math.hypot(t[k][0] - t[k - 1][0], t[k][1] - t[k - 1][1])).toBeLessThan(t[k][2] + t[k - 1][2]);
});
test('mossan tänds bara där den lilla går, och den som har blivit sedd två gånger får behålla ljuset', async () => {
  const { v, u } = await ny();
  u.tur = 5;
  const [x, z] = D.kvistar.tuvor[0];
  stall(v, LITEN, -5, -300);
  stall(v, STOR, x, z);
  kor(v, 0.5);
  expect(u.tuvor[0]).toBe(false);
  stall(v, STOR, 5, -300);
  stall(v, LITEN, x, z);
  kor(v, 0.5);
  expect(u.tuvor[0]).toBe(true);
  for (const kvar of [false, true]) {
    u.tuvor[0] = true;
    u.tur = 5;
    stall(v, LITEN, -1, -300);
    stall(v, STOR, 1, -300);
    kor(v, 60, () => (u.lage === 'tittar' ? FRAM : STILLA), () => (u.lage === 'tittar' ? FRAM : STILLA), () => u.lage === 'hoar');
    kor(v, 6, STILLA, STILLA, () => !u.yr && u.lage === 'sover');
    expect(u.tuvor[0]).toBe(kvar);
  }
  // Och varningen blir längre.
  expect(u.varning).toBeGreaterThan(U.lar * 1.3);
});
test('datorns hund blir aldrig den som syns, och den stannar när spelaren stannar', async () => {
  for (const dator of [LITEN, STOR]) {
    const { v, u } = await ny(), k = new Kompis(), jag = dator ? LITEN : STOR, spel = new Kompis(true);
    v.auto[dator] = true;
    let fel = 0, langst = 0;
    // Spelaren gör rätt men dröjer, och står ibland still en lång stund fast hon sover.
    const n = kor(v, 150, () => styr(0), () => styr(1), () => { fel += v.handelser.splice(0).filter((h) => h.typ === 'skog:sedd').length; if (!u.tur && u.vilar && v.hundar[dator].z < D.zon) langst = Math.max(langst, v.hundar[jag].z - v.hundar[dator].z); return u.lage === 'vaknar'; });
    function styr(i: 0 | 1): Styrning { return i === dator ? k.las(v, i) : v.stegNr % 420 < 110 && u.lage === 'sover' ? STILLA : spel.las(v, i); }
    expect({ dator, fel, klar: n < 150 }).toEqual({ dator, fel: 0, klar: true });
    // I början smyger de ihop: den är aldrig långt före.
    expect(langst).toBeLessThan(2.6);
  }
});
test('två hundar smyger fram på en halv minut utan att bli sedda, och ingen kommer fram ensam', async () => {
  const r = await spela({ sparat: vidSkal(3, lostaFore(bokskogen, 3)), sekunder: 60, till: (v) => iSkogen(v).uggla.lage === 'vaknar' });
  expect([iSkogen(r.v).uggla.lage, iSkogen(r.v).uggla.miss]).toEqual(['vaknar', 0]);
  expect(r.tid).toBeGreaterThan(25);
  expect(r.tid).toBeLessThan(45);
  for (const bara of [LITEN, STOR]) {
    const e = await spela({ bara, sparat: vidSkal(3, lostaFore(bokskogen, 3)), sekunder: 45 });
    expect(iSkogen(e.v).uggla.tur).toBeLessThan(iSkogen(e.v).uggla.grupper);
  }
});
test('varje händelse hos ugglan har ett ljud', () => {
  for (const typ of ['varnar', 'fint', 'blick', 'sedd', 'hoar', 'vindstot', 'knak', 'tuva', 'tass', 'vacker']) expect(ljudkod).toContain(`'skog:${typ}'`);
});

// Ljudet lyssnar på fönstret och ringen under hunden målas på en duk. Inget av det finns här.
globalThis.addEventListener ??= (() => {}) as typeof addEventListener;
globalThis.document ??= { addEventListener: () => {}, createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) } as unknown as Document;

test('alla tassar har korgens golv under sig från att hon vaknar tills de har landat, hur mycket de än gungar', async () => {
  const { Hund } = await import('../src/spelskarm/hund');
  for (const gungar of [0, 1, -1, 2]) {
    const { v, u } = await ny(), scen = new THREE.Scene(), hundar = HUNDAR.map((k, i) => new Hund(scen, k, i)), dt = INST.steg;
    u.tur = u.grupper;
    u.nadd.fill(true);
    stall(v, LITEN, -KORG.plats, u.z, KORG.topp);
    stall(v, STOR, KORG.plats, u.z, KORG.topp);
    let langst = 0, over = 0, under = 0, matta = 0, svang = 0;
    for (let n = 0; n < 60 * 40 && u.lage !== 'hemma'; n++) {
      // Båda lutar sig åt samma håll, i takt med gungan så att den svänger så långt det går.
      const s = { ...STILLA, x: gungar === 2 ? Math.sign(Math.sin(n * dt * 2.1)) : gungar, z: gungar === 2 ? Math.sign(Math.cos(n * dt * 2.1)) : gungar }, fore = v.hundar.map((h) => ({ ...h }));
      v.steg([{ ...s, formaga: n === 5 ? 1 : 0 }, s]);
      svang = Math.max(svang, Math.abs(u.gung.a));
      hundar.forEach((h, i) => {
        h.rita(fore[i], v.hundar[i], 1, n * dt, dt, 0, null, null);
        if (!v.hundar[i].ombord || (u.lage === 'vaknar' && u.t < 0.7)) return;
        h.f.g.updateMatrixWorld(true);
        const { a } = u.gung, [x0, y0, z0] = u.plats(-1).map((q, k) => (q + u.plats(1)[k]) / 2);
        h.f.ben.forEach(({ m }) => {
          const p = m.localToWorld(new THREE.Vector3(0, -(m.userData.y as number) - 0.02, 0)), dx = p.x - x0, dy = p.y - y0, y = dy * Math.cos(a) - dx * Math.sin(a);
          langst = Math.max(langst, iKorgen(dx * Math.cos(a) + dy * Math.sin(a), p.z - z0));
          over = Math.max(over, y);
          under = Math.min(under, y);
          matta++;
        });
      });
    }
    const vad = `gungar ${gungar}: svänger ${svang.toFixed(2)}, längst ut ${langst.toFixed(2)}, över ${over.toFixed(3)}, under ${under.toFixed(3)}, ${matta} tassar`;
    expect(u.lage, vad).toBe('hemma');
    expect(matta, vad).toBeGreaterThan(8000);
    expect(langst, vad).toBeLessThan(0.9);
    expect(over, vad).toBeLessThan(0.09);
    // Mossan är mjuk, så en tass får sjunka ner lite i den.
    expect(under, vad).toBeGreaterThan(-0.09);
  }
});
