import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { hackblock, type LabyrintLage } from '../src/regler/labyrinten';
import regelkod from '../src/regler/labyrinten.ts?raw';
import { iSkogen } from '../src/regler/skogen';
import { till } from '../src/regler/skogsvag';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import ljudkod from '../src/spelskarm/skogsljud.ts?raw';
import { bokskogen, SKOGEN } from '../src/varldar/bokskogen';
import { mot, spelare, stall } from './spela';

/** Den levande labyrinten: häckarna som rör sig, porten, skivan och de två gångarna. */
const { skapa, vidSkal } = spelare(bokskogen), [LITEN, STOR] = [0, 1] as const, L = INST.skog.labyrint, D = SKOGEN.lab, [r0, r1, r2, r3] = D.rader;
type Spel = Partial<Styrning> | (() => Styrning);
const las = (s: Spel) => (typeof s === 'function' ? s() : { ...STILLA, ...s });
const kor = (v: Varld, sek: number, a: Spel = {}, b: Spel = {}) => { const ut: { typ: string; hund?: number; nr?: number; x: number; z: number }[] = []; for (let n = 0; n < sek * 60; n++) { v.steg([las(a), las(b)]); ut.push(...v.handelser.splice(0)); } return ut; };
const sparat = () => vidSkal(4, lostaFore(bokskogen, 4));
const ny = async () => { const v = await skapa(sparat()); kor(v, 0.3); return { v, s: iSkogen(v), lab: iSkogen(v).lab }; };
/** Den stora får lyktan i svansen, var hon än står. */
const medLyktan = (v: Varld, lab: LabyrintLage, x: number, z: number) => { stall(v, STOR, x, z); Object.assign(lab.lykta, { lage: 'bars', vack: true, tand: 1, x, y: 1, z: z + 1 }); };
/** Två datorer spelar tills det stämmer. */
const tills = (v: Varld, ja: () => boolean, sek = 60, k = [new Kompis(true), new Kompis(true)], varje?: () => void) => { let n = 0; for (; n < sek * 60 && !ja(); n++) { v.steg([k[0].las(v, 0), k[1].las(v, 1)]); varje?.(); } return n / 60; };
const ute = (v: Varld, i: 0 | 1, b: ReturnType<typeof hackblock>) => till(b, v.hundar[i].x, v.hundar[i].z) - v.typer[i].kropp.radie;

test('två hundar klarar labyrinten på en dryg halvminut, i rätt ordning och utan en enda bubbla', async () => {
  const { v, lab } = await ny(), typer: string[] = [];
  let bubblor = 0;
  const tid = tills(v, () => lab.klar, 60, undefined, () => { typer.push(...v.handelser.splice(0).map((h) => h.typ + (h.nr ?? ''))); bubblor += v.hundar.filter((h) => h.bubbla).length; });
  expect({ klar: lab.klar, bubblor, visar: typer.includes('skog:visar') }).toEqual({ klar: true, bubblor: 0, visar: false });
  expect(tid).toBeGreaterThan(24);
  expect(tid).toBeLessThan(45);
  const ordning = ['skog:tands', 'skog:hack-darrar1', 'skog:hack-darrar0', 'skog:klocka0', 'skog:skiva0', 'skog:skiva1', 'skog:klocka1', 'skog:klocka2', 'skog:klocka3', 'skog:mitten'].map((q) => typer.indexOf(q));
  expect(ordning.every((n, i) => n >= 0 && (!i || n > ordning[i - 1]))).toBe(true);
});
test('lyktans mitt hamnar aldrig inne i häcken, även när den stora står tätt med ryggen mot den', async () => {
  const { v, lab } = await ny(), matt: number[] = [], R = v.typer[STOR].kropp.radie + 0.05;
  for (const vagg of lab.vaggar()) for (const s of [-1, 1]) {
    // Mitt på häckens långsida, med nosen rakt ut från den.
    const { b: bred = 0, d: djup = 0 } = vagg, langs = bred > djup, x = vagg.x + (langs ? 0 : s * (bred / 2 + R)), z = vagg.z + (langs ? s * (djup / 2 + R) : 0);
    if (lab.vaggar().some((b) => till(b, x, z) < R - 0.02)) continue;
    medLyktan(v, lab, x, z);
    v.hundar[STOR].vinkel = langs ? (s > 0 ? 0 : Math.PI) : (s * Math.PI) / 2;
    kor(v, 0.8, {}, { hallerFormaga: true });
    if (lab.lykta.lage === 'bars') matt.push(Math.min(...lab.vaggar().map((b) => till(b, lab.lykta.x, lab.lykta.z))));
  }
  expect(matt.length).toBeGreaterThan(5);
  // Hela frukten får inte plats mellan hunden och häcken där, men förr låg den halvt inne i den.
  expect(Math.min(...matt)).toBeGreaterThan(0.12);
});
test('datorns hund klarar båda rollerna när en spelare har den andra', async () => {
  for (const dator of [LITEN, STOR]) {
    const { v, lab } = await ny(), k = [new Kompis(dator !== LITEN), new Kompis(dator !== STOR)], tid = tills(v, () => lab.klar, 90, k);
    expect({ dator, klar: lab.klar, snabbt: tid < 60 }).toEqual({ dator, klar: true, snabbt: true });
  }
});
test('ingen kommer igenom ensam', async () => {
  for (const bara of [LITEN, STOR]) {
    const { v, lab } = await ny(), k = new Kompis(true);
    // Den andra står kvar vid skålen. Lyktan är redan tänd, så att den stora får en ärlig chans.
    lab.lykta.vack = true;
    for (let n = 0; n < 60 * 45; n++) v.steg([bara === LITEN ? k.las(v, 0) : STILLA, bara === STOR ? k.las(v, 1) : STILLA]);
    expect({ bara, port: lab.port.port.vaken, klar: lab.klar }).toEqual({ bara, port: false, klar: false });
  }
});
test('det finns alltid en väg framåt för båda, i varje läge labyrinten har', async () => {
  const { v, lab } = await ny(), fel: string[] = [];
  let kollat = 0, ror = 0, langst = 0;
  tills(v, () => lab.klar, 60, undefined, () => {
    // Medan något växer eller sjunker får vägen vara borta en liten stund.
    ror = Object.values(lab.hack).some((q) => q.rorSig) || Object.values(lab.port).some((q) => q.kvar > 0 && q.stangd) || lab.skiva.vrider >= 0 ? ror + 1 / 60 : 0;
    langst = Math.max(langst, ror);
    if (ror || v.stegNr % 9 || lab.klar) return;
    for (const i of [LITEN, STOR]) {
      const h = v.hundar[i], m = lab.mal(i);
      if (!lab.nat.inne(h.x, h.z) || h.bubbla) continue;
      kollat++;
      if (lab.nat.langd(h.x, h.z, [m.x, m.z]) === null) fel.push(`${i} vid ${h.x.toFixed(1)},${h.z.toFixed(1)} mot ${m.x.toFixed(1)},${m.z.toFixed(1)}`);
    }
  });
  expect(kollat).toBeGreaterThan(120);
  expect(langst).toBeLessThan(4.6);
  expect(fel).toEqual([]);
});
test('från varje ruta i gångarna går det att komma till porten, hur häckarna än står', async () => {
  const { lab } = await ny(), { hack } = lab, mal: [number, number] = [0, r3 + 1.6], X = [-8.8, -4.4, 0, 4.4, 8.8], Z = [(r0 + r1) / 2, (r1 + r2) / 2, (r2 + r3) / 2], fel: string[] = [], langd: number[] = [];
  const IDN = ['bakom', 'lur1', 'lur2', 'lur3', 'vag1', 'vag2', 'genvag'], LAGEN = { fran_borjan: [1, 0, 0, 0, 1, 1, 1], forsta: [1, 1, 0, 0, 0, 1, 1], andra: [1, 1, 1, 0, 0, 0, 1], tredje: [1, 1, 0, 1, 0, 0, 1], genvag: [1, 1, 1, 1, 0, 0, 0], genvag_direkt: [1, 0, 0, 0, 1, 1, 0] };
  for (const [namn, lage] of Object.entries(LAGEN)) {
    IDN.forEach((id, n) => hack[id].satt(lage[n] as 0 | 1));
    langd.push(lab.nat.langd(0, Z[0], mal)!);
    // Innan något har bytts går det inte att stå i den vänstra delen längst in, och efteråt når man allt.
    for (const x of X) for (const z of Z) if (lab.nat.langd(x, z, mal) === null) fel.push(`${namn}: ${x}, ${z}`);
  }
  expect(fel).toEqual([]);
  // Varje byte gör vägen längre, och till sist är den en riktig omväg.
  expect(langd[1]).toBeGreaterThan(langd[0] - 1);
  expect(langd[2]).toBeGreaterThan(langd[1] + 4);
});
test('en häck stängs aldrig om en hund: den knuffar undan den, och det kittlas', async () => {
  for (const [id, lx, lz] of [['bakom', 1.2, -425], ['lur1', 4.4, -425.4], ['lur2', -4, -429.6], ['dorr', 0.6, -452.4], ['mitt', 2, -458.4], ['sist', 1.6, -470.6]] as const) for (const i of [LITEN, STOR]) {
    const { v, lab } = await ny(), q = lab.hack[id], b = q.block, handelser: string[] = [];
    // Den andra väntar utanför, och lyktan lyser på marken bredvid så att ingen blir rädd. Häcken vid ingången stängs bara när båda är inne.
    if (id === 'bakom') stall(v, i ? LITEN : STOR, 0, -426);
    else stall(v, i ? LITEN : STOR, 0, D.fran + 4);
    Object.assign(lab.lykta, { lage: 'star', krok: -1, vack: true, tand: 1, star: [lx, 0.3, lz], x: lx, y: 0.3, z: lz });
    stall(v, i, b.x, b.z);
    if (q.mal) q.satt(0);
    q.ror(1, { ...(lab as unknown as { bygg: object }).bygg } as never);
    let klamd = 0;
    for (let n = 0; n < 60 * 4; n++) {
      v.steg([STILLA, STILLA]);
      handelser.push(...v.handelser.splice(0).map((h) => h.typ));
      if (q.stangd && ute(v, i, b) < -0.12) klamd++;
    }
    expect({ id, i, stangd: q.uppe, klamd, ute: ute(v, i, b) > -0.1, kittlar: handelser.includes('skog:kittlar') }).toEqual({ id, i, stangd: 1, klamd: 0, ute: true, kittlar: true });
  }
});
test('allt som ska röra sig varnar i en sekund först', async () => {
  const { v, lab } = await ny(), darrat: Record<string, number> = {}, fel: string[] = [];
  let forra = Object.fromEntries(Object.entries(lab.hack).map(([id, q]) => [id, q.uppe]));
  tills(v, () => lab.klar, 60, undefined, () => {
    for (const [id, q] of Object.entries(lab.hack)) {
      if (q.darrar > 0) darrat[id] = (darrat[id] ?? 0) + 1 / 60;
      else if (q.uppe !== forra[id] && (darrat[id] ?? 0) < 0.3) fel.push(id);
      else if (q.uppe === q.mal) darrat[id] = 0;
      forra[id] = q.uppe;
    }
  });
  expect([...new Set(fel)]).toEqual([]);
});
test('vägen byts tre gånger, alltid mitt framför nosen, och ingen kommer förbi hur fort den än springer', async () => {
  for (const snabb of [LITEN, STOR]) {
    const { v, lab } = await ny(), { hack } = lab, langsam = snabb ? LITEN : STOR, vag: [number, number][] = [[4.4, -425.2], [4.4, -429.6], [4.4, -425.2], [-4.4, -425.2], [-4.4, -429.6], [0, -429.6], [-8.8, -429.6], [-8.8, -434], [-4.4, -434], [0, -434]];
    lab.lykta.vack = true;
    const byten: number[] = [];
    stall(v, langsam, 0.4, -423.9);
    stall(v, snabb, 1, -425.2);
    for (const [x, z] of vag) for (let n = 0; n < 60 * 2.2; n++) {
      // Lyktan följer med den som springer, så att ingen blir rädd.
      const h = v.hundar[snabb], s = mot(v, snabb, x, z);
      Object.assign(lab.lykta, { lage: 'star', krok: -1, tand: 1, star: [h.x, 0.3, h.z], x: h.x, y: 0.3, z: h.z });
      v.steg(snabb ? [STILLA, s] : [s, STILLA]);
      if (byten.at(-1) !== lab.bytt) byten.push(lab.bytt);
    }
    // Den som bara rusar mot det som är öppet blir lurad alla tre gångerna.
    expect({ snabb, byten, z: v.hundar[snabb].z > r3, lur: [hack.lur1.mal, hack.lur2.mal, hack.lur3.mal], x: v.hundar[snabb].x < -2 }).toEqual({ snabb, byten: [0, 1, 2, 3], z: true, lur: [1, 0, 1], x: true });
  }
});
test('skallet lyser upp svamparna längs den rätta vägen, och inga i återvändsgränderna', async () => {
  const { v, lab } = await ny();
  medLyktan(v, lab, 0.8, -425);
  stall(v, LITEN, 0, -425.4);
  kor(v, 3);
  kor(v, 1 / 60, { formaga: 1 });
  const lyser = D.svampar.filter((_, n) => lab.ratta[n]);
  expect(lyser.length).toBeGreaterThan(5);
  // Till höger går vägen. Till vänster och längst ut är det mörkt.
  expect(lyser.filter(([x, z]) => x < -2.2 && z > r1).length).toBe(0);
  expect(lyser.filter(([x, z]) => x > 6.6 && z > r1).length).toBe(0);
  expect(lyser.some(([x, z]) => x > 2.2 && z > r1)).toBe(true);
});
test('den som har letat i trettio sekunder får hjälp av eldflugor, och efter trettio till öppnar sig en genväg', async () => {
  const { v, lab } = await ny();
  medLyktan(v, lab, -8.2, -425.2);
  stall(v, LITEN, -8.8, -425.4);
  const forst = kor(v, L.visar - 1), sen = kor(v, 3);
  expect([forst.some((h) => h.typ === 'skog:visar'), sen.filter((h) => h.typ === 'skog:visar').length, lab.visar]).toEqual([false, 1, true]);
  expect(lab.hack.genvag.mal).toBe(1);
  kor(v, L.genvag - L.visar + 2);
  expect(lab.hack.genvag.mal).toBe(0);
});

/** Framme vid porten: lyktan hänger på sin krok och häcken bakom dem är stängd. */
const vidPorten = async () => {
  const q = await ny(), { lab, v } = q, { x, y, z } = lab.lykta.d.krokar[D.krokar[0]];
  Object.assign(lab.lykta, { lage: 'hanger', krok: D.krokar[0], vack: true, tand: 1, x, y, z, star: [x, y, z] });
  lab.hack.bakom.satt(1);
  stall(v, STOR, 0.75, -434.5);
  stall(v, LITEN, -0.4, -434.4);
  kor(v, 0.3);
  return q;
};
const HALL = { hallerFormaga: true, formaga: 1 };
test('den lilla kommer under porten bara medan den stora drar, och blomman bakom öppnar den för gott', async () => {
  const { v, lab } = await vidPorten(), fram = () => mot(v, LITEN, -0.3, -438.4);
  kor(v, 2, fram);
  expect(v.hundar[LITEN].z).toBeGreaterThan(r3);
  const h = kor(v, 3, fram, HALL);
  expect([h.filter((q) => q.typ === 'skog:rotport-upp').length, v.hundar[LITEN].z < r3 - 1, v.hundar[STOR].fast]).toEqual([1, true, 'rotgrepp0']);
  // Släpper den stora stängs den, men den lilla är inte fast: ett skall till så öppnar den sig.
  kor(v, 1.5);
  expect([lab.port.port.stangd, lab.port.port.vaken]).toEqual([true, false]);
  kor(v, 0.1, { formaga: 1 });
  kor(v, 1.5);
  expect([lab.port.port.stangd, lab.port.port.vaken]).toEqual([false, true]);
});
test('en port stängs aldrig om den som står under den', async () => {
  for (const i of [LITEN, STOR]) {
    const { v, lab } = await vidPorten(), p = lab.port.port;
    p.kvar = 0.4;
    p.oppen = 1;
    stall(v, i, 0, r3);
    let klamd = 0;
    for (let n = 0; n < 60 * 3; n++) { v.steg([STILLA, STILLA]); if (p.stangd && ute(v, i, p.block) < -0.12) klamd++; }
    expect({ i, klamd, stangd: p.stangd, ute: ute(v, i, p.block) > -0.1 }).toEqual({ i, klamd: 0, stangd: true, ute: true });
  }
});
test('skivan vrider sig bara när båda står på sina egna märken och lyktan är med', async () => {
  const { v, lab } = await ny(), s = lab.skiva;
  lab.port.port.satt();
  const [a, b] = [lab.marke(LITEN), lab.marke(STOR)];
  stall(v, LITEN, ...a);
  stall(v, STOR, ...b);
  kor(v, 2);
  // Lyktan är kvar vid ingången.
  expect(s.varv).toBe(0);
  medLyktan(v, lab, ...a);
  stall(v, LITEN, ...b);
  kor(v, 2, {}, HALL);
  expect([s.varv, s.vrider]).toEqual([0, -1]);
  medLyktan(v, lab, ...b);
  stall(v, LITEN, ...a);
  const h = kor(v, L.skiva.still + L.skiva.darrar + L.skiva.vrider + 0.3, {}, HALL);
  expect([s.varv, h.filter((q) => q.typ === 'skog:skiva-framme').length]).toEqual([1, 1]);
  // De åkte med ett kvarts varv, och öppningen pekar åt sidan. Nu har märkena bytt plats.
  expect(s.vinkel).toBeCloseTo(Math.PI / 2);
  const [na, nb] = [lab.marke(LITEN), lab.marke(STOR)];
  expect(Math.hypot(v.hundar[STOR].x - na[0], v.hundar[STOR].z - na[1])).toBeLessThan(0.9);
  expect(Math.hypot(v.hundar[LITEN].x - nb[0], v.hundar[LITEN].z - nb[1])).toBeLessThan(0.9);
});

/** I var sin gång, precis när häcken har vuxit upp mellan dem. */
const iGangarna = async () => {
  const q = await ny(), { lab, v } = q;
  lab.hack.bakom.satt(1);
  lab.port.port.satt();
  lab.skiva.satt(Math.PI, 2);
  stall(v, LITEN, ...D.gangar.marken[0]);
  medLyktan(v, lab, ...D.gangar.marken[1]);
  kor(v, 3.2, {}, { hallerFormaga: true });
  return q;
};
test('i gångarna öppnar de för varandra i tur och ordning, och hinner den stora inte fram är det bara att skälla igen', async () => {
  const { v, lab } = await iGangarna(), p = lab.port, g = D.gangar, vantar = { hallerFormaga: true };
  expect([lab.delat, p.liten1.stangd, p.stor1.stangd]).toEqual([true, true, true]);
  tills(v, () => p.stor1.vaken, 20);
  expect(p.stor1.vaken).toBe(true);
  // Den stora går in i mitten och stannar en bit från porten. Den lilla skäller, och porten hinner stängas.
  const k = new Kompis(true), stor = () => (lab.lykta.lage === 'bars' ? { ...mot(v, STOR, g.x, g.a - 1.6), hallerFormaga: true } : k.las(v, STOR));
  for (const varv of [0, 1]) {
    kor(v, 3, () => mot(v, LITEN, ...D.klockor[2].sta), stor);
    kor(v, 0.1, { formaga: 1 }, stor);
    const kvar = p.stor2.kvar;
    expect(kvar).toBeGreaterThan(L.oppen - 0.5);
    expect(kvar).toBeLessThan(L.oppen + 0.1);
    kor(v, L.oppen + 1, {}, stor);
    expect([varv, lab.miss, p.stor2.stangd]).toEqual([varv, varv + 1, true]);
  }
  // Efter två missar står den öppen längre. Ingen har flyttats tillbaka.
  kor(v, 0.1, { formaga: 1 }, stor);
  expect(p.stor2.kvar).toBeGreaterThan(L.oppen * L.lugnare - 0.5);
  expect([v.hundar[STOR].z < g.a, v.hundar[LITEN].z < g.a, vantar.hallerFormaga]).toEqual([true, true, true]);
  tills(v, () => lab.klar, 40);
  expect(lab.klar).toBe(true);
});
test('den sista porten kräver båda på en gång', async () => {
  const { v, lab } = await iGangarna(), p = lab.port, g = D.gangar;
  tills(v, () => lab.lykta.lage === 'hanger' && lab.lykta.krok === D.krokar[2], 40);
  stall(v, LITEN, ...D.klockor[3].sta);
  stall(v, STOR, g.x, g.b - 1.6);
  kor(v, 0.5);
  const ensam = [...kor(v, 0.02, { formaga: 1 }), ...kor(v, 1)];
  expect([p.slutL.vaken, p.slutS.vaken, ensam.filter((h) => h.typ === 'skog:klocka-somnar').length]).toEqual([false, false, 1]);
  const k = new Kompis(true);
  kor(v, 2.5, {}, () => k.las(v, STOR));
  expect([lab.drar(2), p.slutL.vaken]).toEqual([true, false]);
  kor(v, 0.1, { formaga: 1 }, () => k.las(v, STOR));
  expect([p.slutL.vaken, p.slutS.vaken]).toEqual([true, true]);
});
test('den som hamnar i fel gång bärs hem till sin egen, och inte förbi en stängd port', async () => {
  const { v, lab } = await iGangarna(), g = D.gangar;
  stall(v, LITEN, g.x, -460);
  tills(v, () => false, 7, [{ las: () => ({ ...STILLA }) } as unknown as Kompis, { las: () => ({ ...STILLA, hallerFormaga: true }) } as unknown as Kompis]);
  expect([v.hundar[LITEN].x < 0, v.hundar[LITEN].bubbla, lab.delat]).toEqual([true, 0, true]);
});
test('ingen kan hoppa över en häck eller gå runt labyrinten', async () => {
  const { v } = await ny();
  for (const i of [LITEN, STOR]) for (const [x, z] of [[-13.4, r0 + 1], [13.4, r0 + 1], [-4.4, r0 + 1], [4.4, r0 + 1]]) {
    stall(v, i, x, z);
    for (let n = 0; n < 60 * 3; n++) { const s = { ...STILLA, z: -1, hopp: +(n % 20 < 10) }; v.steg([i ? STILLA : s, i ? s : STILLA]); }
    expect({ i, x, forbi: v.hundar[i].z < r0 - 0.2 }).toEqual({ i, x, forbi: false });
  }
});
test('när trädet har vaknat är häckarna borta och det går att gå var som helst', async () => {
  const { v, lab } = await ny();
  tills(v, () => lab.klar, 60);
  // Så länge trädet sover står de kvar.
  kor(v, 1);
  expect(lab.sjunkna).toBe(false);
  Object.assign(iSkogen(v).trad, { fas: 'klar', t: 99 });
  kor(v, L.sjunker + 0.5);
  expect([lab.sjunkna, lab.vaggar().length]).toEqual([true, 0]);
  stall(v, LITEN, -4.4, r2 + 1);
  kor(v, 2, { z: -1 });
  expect(v.hundar[LITEN].z).toBeLessThan(r3);
});
test('blommorna och öglorna har kroppar, och varje händelse har ett ljud', () => {
  for (const { p: [x, z] } of D.klockor) expect(SKOGEN.foremal.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.35 && q[3] > 1)).toBe(true);
  for (const { x, z } of D.grepp) expect(SKOGEN.foremal.filter((q) => Math.hypot(q[0] - x, q[1] - z) < 0.6).length).toBeGreaterThanOrEqual(3);
  const typer = [...new Set([...regelkod.matchAll(/'(skog:[a-z-]+)'/g)].map((m) => m[1]))];
  expect(typer.length).toBeGreaterThan(12);
  expect(typer.filter((t) => !ljudkod.slice(0, ljudkod.indexOf('const MOLN')).includes(`'${t}': (`))).toEqual([]);
});
test('smiter någon ut medan häcken stängs bakom dem öppnar den sig igen, och stängs när alla är inne', async () => {
  for (const i of [LITEN, STOR]) for (const lyktan of ['inne', 'ute']) {
    const { v, lab } = await ny(), { bakom } = lab.hack, z = lyktan === 'inne' ? r0 - 1.9 : r0 + 1.6, star = [1.6, 0.5, z] as const;
    Object.assign(lab.lykta, { lage: 'star', vack: true, tand: 1, x: 1.6, y: 0.5, z, star, fran: star, krok: -1 });
    stall(v, i, 1, r0 + 1.3);
    stall(v, i ? LITEN : STOR, 0.3, r0 - 2.4);
    bakom.satt(1);
    kor(v, 3);
    expect({ i, lyktan, stangd: bakom.stangd }).toEqual({ i, lyktan, stangd: false });
    const tid = tills(v, () => lab.port.port.vaken, 60, [new Kompis(i !== LITEN), new Kompis(i !== STOR)]);
    expect({ i, lyktan, framme: lab.port.port.vaken, bakom: bakom.mal, snabbt: tid < 45 }).toEqual({ i, lyktan, framme: true, bakom: 1, snabbt: true });
  }
});
