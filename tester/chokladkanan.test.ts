import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { type Chokladkanan, RANNA } from '../src/regler/chokladkanan';
import { fabrik } from '../src/regler/fabriken';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { godisfabriken as bana } from '../src/varldar/godisfabriken';
import { spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(bana), F = INST.fabrik.kanan;
const [E, K] = [0, 1] as const;
const borjan = () => vidSkal(4, [...lostaFore(bana, 4), 'kastet']);
type Styr = (v: Varld, i: 0 | 1, n: number) => Styrning;
/** Kör från sista skålen. `styr` säger vad varje hund gör, och `varje` får se varje steg. */
const kor = async (styr: Styr, till: (k: Chokladkanan, v: Varld) => boolean, sek = 90, varje?: (k: Chokladkanan, v: Varld) => void) => {
  const v = await skapa(borjan()), k = fabrik(v).kanan;
  let n = 0;
  for (; n < sek / INST.steg && !till(k, v); n++) {
    v.steg([styr(v, 0, n), styr(v, 1, n)]);
    varje?.(k, v);
  }
  return { v, k, tid: n * INST.steg };
};
const dator = (): Styr => { const k = [new Kompis(true), new Kompis(true)]; return (v, i) => k[i].las(v, i); };
/** Som datorn, men utan knappen: den styr bara. */
const utanKnapp = (bara?: 0 | 1): Styr => { const d = dator(); return (v, i, n) => { const s = d(v, i, n); return bara === undefined || bara === i ? { ...s, formaga: 0, hallerFormaga: false } : s; }; };
const slut = (k: Chokladkanan) => k.fas === 'klar';
/** Samma tal varje gång. */
const slump = (fro: number) => () => { fro = (fro * 1103515245 + 12345) % 2147483648; return fro / 2147483648; };

test('två hundar åker hela kanan på mellan 35 och 50 sekunder, tar alla ben och studsar aldrig', async () => {
  let start = 0, n = 0, langst = 0, studsar = 0;
  const { k, v, tid } = await kor(dator(), slut, 90, (q, w) => {
    n++;
    if (q.fas === 'lyfter' && !start) start = n * INST.steg;
    studsar += w.handelser.filter((h) => h.typ === 'fabrik:kanstuds').length;
    w.handelser.length = 0;
    // De är aldrig längre från varandra än att båda får plats i bilden.
    if (q.fas === 'aker') langst = Math.max(langst, Math.abs(w.hundar[0].z - w.hundar[1].z));
  });
  expect({ fas: k.fas, studsar, ben: v.godis.size, sjalv: k.luckor.some((q) => q.sjalv) }).toEqual({ fas: 'klar', studsar: 0, ben: k.d.godis.length, sjalv: false });
  expect(tid - start).toBeGreaterThan(35);
  expect(tid - start).toBeLessThan(50);
  expect(langst).toBeLessThan(6);
});
test('datorns hund klarar båda rollerna, och den som bara styr får hjälp av tiden', async () => {
  for (const jag of [E, K] as const) {
    // Spelaren trycker aldrig på knappen: luckorna som var spelarens öppnas av sig själva, och virveln ger med sig till sist.
    const { k, tid } = await kor(utanKnapp(jag), slut, 160);
    expect({ jag, fas: k.fas, sjalv: k.luckor.map((q) => q.sjalv) }).toEqual({ jag, fas: 'klar', sjalv: k.d.luckor.map((q) => (q.vem === 'skall') === (jag === E)) });
    expect(tid).toBeLessThan(100);
  }
});
test('en hund ensam blir aldrig upplyft, och den som väntar i handen får gå av', async () => {
  for (const bara of [E, K] as const) {
    const d = dator(), { k, v } = await kor((w, i, n) => (i === bara ? d(w, i, n) : STILLA), (q) => q.fas === 'lyfter', 25);
    expect({ bara, fas: k.fas, ihanden: k.pa(v.hundar[bara], bara === E ? 0 : 1) }).toEqual({ bara, fas: 'redo', ihanden: true });
    const z = v.hundar[bara].z;
    for (let n = 0; n < 60; n++) v.steg([bara === E ? { ...STILLA, z: 1 } : STILLA, bara === K ? { ...STILLA, z: 1 } : STILLA]);
    expect(v.hundar[bara].z - z).toBeGreaterThan(3);
  }
});
test('en miss i rännan kostar en studs och några sekunder, och vännen hinner aldrig långt före', async () => {
  for (const miss of [E, K] as const) {
    let vantat = 0, mest = 0, langst = 0, studsar = 0;
    const { k } = await kor(utanKnapp(miss), (q) => q.fas === 'virvlar', 90, (q, w) => {
      studsar += w.handelser.filter((h) => h.typ === 'fabrik:kanstuds').length;
      w.handelser.length = 0;
      const a = q.akare[miss === E ? K : E];
      vantat = a.lage === 'ranna' && Math.abs(a.fart) < 0.5 ? vantat + INST.steg : 0;
      mest = Math.max(mest, vantat);
      if (q.fas === 'aker') langst = Math.max(langst, Math.abs(w.hundar[0].z - w.hundar[1].z));
    });
    expect({ miss, fas: k.fas, studsar: studsar >= 3 }).toEqual({ miss, fas: 'virvlar', studsar: true });
    expect(mest).toBeLessThan(F.sjalv + 1.5);
    expect(langst).toBeLessThan(11);
  }
});
test('kexluckan går bara upp av repet, och proppen spricker bara av skallet', async () => {
  const d = dator();
  let rep = 0;
  const { k } = await kor((v, i, n) => { const s = d(v, i, n); return { ...s, formaga: s.formaga, hallerFormaga: s.hallerFormaga }; }, (q) => q.fas === 'virvlar', 60, (q) => {
    q.luckor.forEach((l, n) => {
      if (l.d.vem !== 'klibb' || l.oppen <= 0 || l.sjalv) return;
      // Öppen betyder att den stora hänger i just det repet, eller att den lilla redan är under eller förbi.
      const stor = q.akare[q.hund(1)], liten = q.akare[q.hund(0)];
      if (stor.rep === n) rep++;
      else expect(liten.lage !== 'ranna' || liten.u > l.d.u - 1.7 || l.oppen < 1).toBe(true);
    });
  });
  expect(rep).toBeGreaterThan(60);
  expect(k.luckor.filter((q) => q.d.vem === 'skall').every((q) => q.skall >= (q.d.skall ?? 1))).toBe(true);
});
test('i virveln räcker det inte med bara skallet, bara draget eller för långt isär', async () => {
  // Datorn kör fram till sjön, sedan trycker var och en på sin egen tid, räknat från mitten av sin sak.
  const prova = async (skall: number | null, drag: number | null, tak = 13) => {
    const d = dator(), sist = [-9, -9], tryckt = [0, 0];
    let n = 0;
    const { k } = await kor((v, i, nr) => {
      const q = fabrik(v).kanan;
      n = nr * INST.steg;
      if (q.fas !== 'virvlar') return d(v, i, nr);
      const nar = i === q.hund(0) ? skall : drag, r = i === q.hund(0) ? 0 : 1;
      if (nar === null || n - sist[i] < 2 || Math.abs(q.vidSaken(r) - nar) > 0.04) return { ...STILLA, hallerFormaga: r === 1 && n - sist[i] < 0.2 };
      sist[i] = n;
      tryckt[i]++;
      return { ...STILLA, formaga: 1, hallerFormaga: r === 1 };
    }, (q) => q.fas === 'virvlar' && (q.t > tak || q.virvel.traff > 0), 60);
    return { traff: k.virvel.traff, tryckt: tryckt.map((q) => q > 0) };
  };
  expect(await prova(0, null)).toEqual({ traff: 0, tryckt: [true, false] });
  expect(await prova(null, 0)).toEqual({ traff: 0, tryckt: [false, true] });
  // För tidigt och för sent är utanför ringen, och då händer ingenting. Ringen växer lite för varje miss, så att det till slut går för vem som helst.
  expect(await prova(-0.95, -0.95, 7)).toEqual({ traff: 0, tryckt: [true, true] });
  expect(await prova(-0.95, -0.95, 40)).toEqual({ traff: 1, tryckt: [true, true] });
  expect(await prova(0, 0)).toEqual({ traff: 1, tryckt: [true, true] });
  expect(await prova(-0.25, 0.25)).toEqual({ traff: 1, tryckt: [true, true] });
});
test('knappen i virveln kommer fram strax innan den egna hunden är framme vid sin ring, och är borta resten av varvet', async () => {
  const sedan = [0, 0], fore: number[][] = [[], []], inne = [false, false];
  let syns = 0, steg = 0;
  const d = dator();
  await kor((v, i, n) => (fabrik(v).kanan.fas === 'virvlar' ? STILLA : d(v, i, n)), (k) => k.fas === 'virvlar' && k.t > 7.5, 60, (k) => {
    if (k.fas !== 'virvlar') return;
    for (const r of [0, 1] as const) {
      const nu = k.snart(r), i = k.inom(r) && Math.abs(k.vidSaken(0) - k.vidSaken(1)) < F.takt;
      steg++;
      syns += +nu;
      sedan[r] = nu ? sedan[r] + INST.steg : 0;
      // Aldrig när hunden är någon annanstans, och alltid när det går att trycka och vännen också är framme.
      if (nu) expect(Math.abs(k.vidSaken(r))).toBeLessThan(1.6);
      if (i && !inne[r]) fore[r].push(sedan[r]);
      if (i) expect(nu).toBe(true);
      inne[r] = i;
    }
  });
  expect(Math.min(...fore.flat())).toBeGreaterThan(0.2);
  expect({ varv: fore.map((q) => q.length > 0), del: syns / steg < 0.45 }).toEqual({ varv: [true, true], del: true });
  // Den som har tryckt ser den inte mer förrän nästa varv.
  const { k } = await kor((v, i, n) => { const q = fabrik(v).kanan; return q.fas !== 'virvlar' ? ups2(v, i, n) : { ...STILLA, formaga: +(i === q.hund(0) && Math.abs(q.vidSaken(0)) < 0.03) }; }, (q) => q.fas === 'virvlar' && q.virvel.skall < 0.1, 60);
  expect(k.snart(0)).toBe(false);
});
const ups2 = dator();
test('slumpad styrning fastnar aldrig, och hundarna är aldrig utanför rännan', async () => {
  for (let fro = 1; fro <= 6; fro++) {
    const r = slump(fro), nu = [STILLA, STILLA];
    const { k } = await kor((v, i, n) => {
      const q = fabrik(v).kanan;
      if (q.fas === 'stilla' || q.fas === 'redo') return ups(v, i, n);
      if (n % 11 === i * 5) nu[i] = { ...STILLA, x: r() * 2.4 - 1.2, z: r() * 2 - 1, hopp: +(r() < 0.25), formaga: +(r() < 0.3), hallerFormaga: r() < 0.4 };
      return nu[i];
    }, slut, 200, (q) => q.akare.forEach((a, i) => a.lage === 'ranna' && expect({ fro, i, inne: Math.abs(a.w) <= F.brett && a.w + 0.5 < RANNA + 0.1 }).toEqual({ fro, i, inne: true })));
    expect({ fro, fas: k.fas }).toEqual({ fro, fas: 'klar' });
  }
});
const ups = dator();
test('chokladen rinner alltid nedåt, och där rännorna korsas får hunden plats under den andra', async () => {
  const { rannor, d } = fabrik(await skapa(borjan())).kanan;
  let korsningar = 0, forr = 1;
  for (let u = 0; u <= d.langd; u += 0.25) {
    for (const r of [0, 1] as const) expect({ u, r, ner: rannor.lut(r, u)[1] < -0.015 }).toEqual({ u, r, ner: true });
    const [ax, ay] = rannor.punkt(0, u), [bx, by] = rannor.punkt(1, u);
    if (Math.sign(ax - bx) !== forr && u > 0) korsningar++;
    forr = Math.sign(ax - bx);
    // Hunden är som mest 1,2 hög och sitter, och rännans botten är en halvmeter tjock.
    if (Math.abs(ax - bx) < 2 * RANNA) expect({ u, fritt: Math.abs(ay - by) > 1.5 }).toEqual({ u, fritt: true });
  }
  expect(korsningar).toBeGreaterThanOrEqual(2);
});
test('ingen skuttar upp i vännens ränna, hur mycket den än hoppar', async () => {
  const d = dator();
  await kor((v, i, n) => ({ ...d(v, i, n), hopp: +(n % 9 === 0) }), (q) => q.fas === 'virvlar', 60, (q) => {
    q.akare.forEach((a, i) => {
      if (a.lage !== 'ranna' || a.upp <= 0) return;
      const r = q.ranna(i as 0 | 1), [x, y] = q.rannor.punkt(r, a.u, a.w), [ax, ay] = q.rannor.punkt(r ? 0 : 1, a.u);
      expect({ i, u: +a.u.toFixed(1), fritt: Math.abs(ax - x) > RANNA + 0.35 || ay < y || ay - y - a.upp > 1.6 }).toEqual({ i, u: +a.u.toFixed(1), fritt: true });
    });
  });
});
test('benen ligger ytterst: den som bara åker missar några, och den som styr får alla', async () => {
  const d = dator(), { v, k } = await kor((w, i, n) => ({ ...d(w, i, n), ...(fabrik(w).kanan.fas === 'aker' ? { x: 0, hopp: 0 } : {}) }), (q) => q.fas === 'virvlar', 60);
  expect(v.godis.size).toBeLessThan(k.d.godis.length - 2);
});
test('chokladkanan är löst när de har hoppat ur grädden, och den som sparar där börjar om vid sista skålen', async () => {
  const { v, k } = await kor(dator(), (q, w) => q.fas === 'klar' && w.hundar.every((h) => h.paMarken && !h.ombord));
  expect({ losta: k.losta(), z: v.hundar.map((h) => h.z < k.d.gradde.z), y: v.hundar.map((h) => Math.abs(h.y) < 0.05) }).toEqual({ losta: ['kanan'], z: [true, true], y: [true, true] });
  const s = v.sparning(), { v: ny, klar } = { ...(await spela({ sparat: s, sekunder: 120 })), klar: true };
  expect({ skal: s.skal, klar, slut: ny.klar }).toEqual({ skal: 4, klar: true, slut: true });
});
test('den som går av bryts aldrig av: står någon kvar på golvet när vännen är i handen händer inget', async () => {
  const v = await skapa(borjan()), k = fabrik(v).kanan;
  for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
  stall(v, E, ...([k.d.hander[1].ner[0], k.d.hander[1].ner[2]] as const));
  stall(v, K, ...([k.d.hander[0].ner[0], k.d.hander[0].ner[2]] as const));
  // Fel hund i fel hand: färgen på handen visar vems den är.
  for (let n = 0; n < 200; n++) v.steg([STILLA, STILLA]);
  expect(k.fas).toBe('redo');
});
