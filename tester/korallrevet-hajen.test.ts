import { expect, test } from 'vitest';
import { lostaFore } from '../src/regler/bana';
import { rorvag, type Hajen } from '../src/regler/hajen';
import { havet } from '../src/regler/havet';
import { Kompis } from '../src/regler/kompis';
import type { H2 } from '../src/regler/simning';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { korallrevet as b, PLATS } from '../src/varldar/korallrevet';
import { mot, spelare, stall } from './spela';

const { skapa, vidSkal, spela } = spelare(b), FORE = [...lostaFore(b, 2), 'uppblast', 'maneten', 'natet', 'strommen', 'rockan'].filter((id) => b.moment.some((m) => m.id === id));
const haj = (v: Varld): Hajen => havet(v)!.hajen!, typer = (v: Varld) => v.handelser.map((h) => h.typ as string);
const LITEN = 0 as H2, STOR = 1 as H2;
/** Ovanför ravinen, med allt före hajen löst. */
async function vidRavinen(...losta: string[]) {
  const v = await skapa(vidSkal(2, [...FORE, ...losta]));
  for (const i of [0, 1] as const) stall(v, i, i ? 1 : -1, -533);
  return v;
}
/** Mitt i jaktens början. */
async function iJakten() {
  const v = await vidRavinen(), H = haj(v);
  for (const i of [0, 1] as const) stall(v, i, i ? 1 : -1, H.p.start - 1.5);
  H.z = H.p.start + 6, H.x = 0;
  for (let n = 0; n < 60 && H.fas !== 'jagar'; n++) v.steg([STILLA, STILLA]);
  expect(H.fas).toBe('jagar');
  v.handelser.length = 0;
  return v;
}
/** Två datorhundar, eller en spelare med datorns hund, spelar vidare från läget som det är. */
function vidare(v: Varld, sek: number, till: () => boolean, dator: readonly H2[] = [0, 1], varje?: () => void) {
  const k = ([0, 1] as const).map((i) => new Kompis(dator.length === 2 || !dator.includes(i)));
  let n = 0;
  for (; n < sek * 60 && !till(); n++) v.steg([k[0].las(v, 0), k[1].las(v, 1)]), varje?.();
  return n / 60;
}

test('två hundar tar sig förbi hajen på 40 till 56 sekunder, utan att den får syn på dem eller tar dem', async () => {
  const v = await vidRavinen(), H = haj(v), alla: string[] = [];
  const tid = vidare(v, 70, () => H.klar, [0, 1], () => alla.push(...v.handelser.splice(0).map((h) => h.typ as string)));
  expect({ klar: H.klar, sedda: H.sedda, tagna: H.tagna }).toEqual({ klar: true, sedda: 0, tagna: 0 });
  expect(tid).toBeGreaterThan(40);
  expect(tid).toBeLessThan(56);
  // Allt har hänt: gardinerna, lurarna, båda grenarna, båda fiskarna och hajens nos i springan.
  for (const [typ, n] of [['hav:gardin', 3], ['hav:lur', 3], ['hav:hmm', 1], ['hav:rusar', 1], ['hav:utfall', 1], ['hav:gren', 2], ['hav:blaser', 2], ['hav:bonk', 2], ['hav:spark', 3], ['hav:plopp', 1]] as const) expect([typ, alla.filter((t) => t === typ).length]).toEqual([typ, n]);
  // Den som är snabb hinner in i springan innan den sista grenen svänger tillbaka.
  expect(alla.filter((t) => t === 'hav:smack').length).toBeGreaterThan(0);
});

test('datorns hund klarar båda rollerna, och är aldrig den som blir tagen', async () => {
  for (const dator of [0, 1] as const) {
    const v = await vidRavinen(), H = haj(v);
    v.auto[dator ? 0 : 1] = false;
    v.ensam = dator ? 0 : 1;
    const tid = vidare(v, 90, () => H.klar, [dator]);
    expect({ dator, klar: H.klar, tagna: H.tagna }).toEqual({ dator, klar: true, tagna: 0 });
    expect(tid).toBeLessThan(65);
    // Stannar spelaren mitt i jakten är det spelaren som blir tagen, även om datorns hund är närmast.
    const w = await iJakten(), G = haj(w), jag = dator ? 0 : 1;
    w.ensam = jag;
    stall(w, jag, 0, G.p.start - 4);
    const k = new Kompis();
    for (let n = 0; n < 900 && G.fas === 'jagar'; n++) { const s = k.las(w, dator); w.steg(dator ? [STILLA, s] : [s, STILLA]); }
    expect([G.fas, G.bytet]).toEqual(['slukar', jag]);
  }
});

test('en hund ensam kommer inte förbi hajen', async () => {
  for (const bara of [0, 1] as const) {
    const v = await vidRavinen(), k = new Kompis(true);
    for (let n = 0; n < 45 * 60; n++) { const s = k.las(v, bara); v.steg(bara ? [STILLA, s] : [s, STILLA]); }
    // Den kan dra med sig vännen i slangen en bit, men den hajen får syn på åker tillbaka. Längre än till den andra dungen går det aldrig.
    expect({ bara, moment: ['tang0', 'tang1'].includes(v.moment()!.id), langst: Math.min(...v.hundar.map((h) => h.z)) > haj(v).p.dungar[2].z }).toEqual({ bara, moment: true, langst: true });
  }
});

test('den som simmar öppet blir sedd och svept tillbaka ett steg, aldrig mer', async () => {
  const v = await vidRavinen(), H = haj(v), [A, B] = H.p.dungar;
  // De simmar rakt förbi den första dungen och mot nästa, utan att gömma sig.
  const ut = (i: H2) => ({ ...mot(v, i, i ? 1 : -1, B.z - 1) });
  for (let n = 0; n < 60 * 25 && !H.sedda; n++) v.steg([ut(0), ut(1)]);
  expect(H.sedda).toBe(1);
  expect(typer(v)).toContain('hav:sag');
  for (let n = 0; n < 60 * 2.2; n++) v.steg([STILLA, STILLA]);
  expect(H.fas).toBe('smyger');
  expect(typer(v)).toContain('hav:hugger');
  // Tillbaka vid ravinens mynning eller den första dungen, och ingen är i en bubbla.
  for (const h of v.hundar) expect([h.z <= H.p.mynning + 3.5, h.z >= A.z - 2.6, h.bubbla <= 0]).toEqual([true, true, true]);
  // Sedan hinner de gömma sig innan den ser något igen.
  expect(vidare(v, 70, () => H.klar)).toBeLessThan(70);
});

test('luren lockar hajen dit den låter, och då ser den ingenting', async () => {
  const v = await vidRavinen('tang0'), H = haj(v), D = H.p.dungar[1], L = H.p.lurar.find((q) => q.dunge === 1)!;
  let ute = 99, lockad = 0;
  vidare(v, 60, () => H.forbi(1), [0, 1], () => {
    if (H.lockad < 0) return;
    lockad++;
    if (H.iTratten) ute = Math.min(ute, Math.hypot(H.nos[0] - L.tratt.x, H.nos[2] - L.tratt.z));
  });
  expect(lockad).toBeGreaterThan(60);
  expect(ute).toBeLessThan(1.4);
  expect(H.sedda).toBe(0);
  // Bara den som skäller får luren att låta, och bara när den är nära munstycket.
  const w = await vidRavinen(), G = haj(w);
  stall(w, LITEN, L.mun[0] - 3, D.z);
  stall(w, STOR, L.mun[0] - 4, D.z);
  w.handelser.length = 0;
  w.steg([{ ...STILLA, formaga: 1 }, STILLA]);
  expect(typer(w)).not.toContain('hav:lur');
  stall(w, STOR, L.mun[0], L.mun[1] + 0.9);
  stall(w, LITEN, L.mun[0] - 3, D.z);
  for (let n = 0; n < 60; n++) w.steg([STILLA, { ...STILLA, hallerFormaga: n > 5 }]);
  expect(typer(w)).not.toContain('hav:lur');
  stall(w, LITEN, L.mun[0], L.mun[1] + 0.9);
  stall(w, STOR, L.mun[0] - 2, L.mun[1] + 1);
  for (let n = 0; n < 20; n++) w.steg([{ ...STILLA, formaga: n === 5 ? 1 : 0 }, STILLA]);
  expect(typer(w)).toContain('hav:lur');
  expect(G.lockad).toBe(H.p.lurar.indexOf(L));
});

test('var den stora än håller i tången når den lilla ut till luren', async () => {
  for (const n of [1, 2]) for (const [dx, dz] of [[-2.2, 0.4], [0, 2.2], [1.6, -1.2], [-1.4, -1.6]]) {
    const v = await vidRavinen(...['tang0', 'tang1'].slice(0, n)), H = haj(v), d = H.p.dungar[n], L = H.p.lurar.find((q) => q.dunge === n)!;
    stall(v, STOR, d.hall[0] + dx, d.hall[1] + dz), stall(v, LITEN, ...d.kura);
    H.z = d.z - 40;
    let lat = false;
    for (let k = 0; k < 240 && !lat; k++) {
      H.syn = 0;
      v.steg([{ ...mot(v, LITEN, ...L.mun), formaga: k === 170 ? 1 : 0 }, { ...STILLA, hallerFormaga: true }]);
      lat = typer(v).includes('hav:lur');
      if (k === 160) v.handelser.length = 0;
    }
    expect({ n, dx, dz, lat, haller: v.hundar[STOR].fast }).toEqual({ n, dx, dz, lat: true, haller: `tang${n}` });
  }
});

test('hajen tar den som spelar ensam, även när datorns hund är alldeles bredvid', async () => {
  for (const jag of [0, 1] as const) {
    const v = await iJakten(), H = haj(v);
    v.ensam = jag;
    stall(v, jag, 0.4, -584), stall(v, jag ? 0 : 1, -0.5, -584.3);
    let n = 0;
    for (; n < 900 && H.fas === 'jagar'; n++) v.steg([STILLA, STILLA]);
    expect({ jag, fas: H.fas, bytet: H.bytet }).toEqual({ jag, fas: 'slukar', bytet: jag });
  }
});

test('den som blir tagen spottas ut, och jakten börjar om från början på två till tre sekunder', async () => {
  const v = await iJakten(), H = haj(v);
  // Grenen har redan lossnat och fisken har blåst upp sig.
  H.grenar[0].los = true;
  H.grenar[0].kropp.form.setEnabled(false);
  H.fiskar[0].blast = 1;
  let n = 0;
  for (; n < 900 && H.fas === 'jagar'; n++) v.steg([STILLA, STILLA]);
  expect([H.fas, H.tagna]).toEqual(['slukar', 1]);
  // Den hinner inte fram på en gång, men den som står still får inte vänta länge.
  expect(n / 60).toBeGreaterThan(1.2);
  expect(n / 60).toBeLessThan(5);
  let m = 0;
  // Den som har varit i magen syns först när den är på väg ut i sin bubbla, aldrig upp och ner där den låg.
  const svalda = [false, false], forTidigt: number[] = [];
  for (; m < 600 && H.fas === 'slukar'; m++) {
    v.steg([STILLA, STILLA]);
    v.hundar.forEach((h, i) => { if (H.borta(i as 0 | 1)) svalda[i] = true; else if (svalda[i] && H.fas === 'slukar' && !h.bubbla) forTidigt.push(m); });
  }
  expect([svalda, forTidigt]).toEqual([[true, true], []]);
  expect(m / 60).toBeGreaterThan(2);
  expect(m / 60).toBeLessThan(3);
  expect(typer(v).filter((t) => ['hav:sluk', 'hav:gulp', 'hav:kurrar', 'hav:rapar'].includes(t))).toEqual(['hav:sluk', 'hav:gulp', 'hav:gulp', 'hav:kurrar', 'hav:rapar']);
  expect([H.fas, H.grenar.map((q) => q.los), H.fiskar.map((q) => q.blast)]).toEqual(['jagar', [false, false], [-1, -1]]);
  for (const h of v.hundar) expect([Math.abs(h.z - (H.p.start - 1.5)) < 0.5, h.bubbla]).toEqual([true, 0]);
  expect(H.nos[2] - v.hundar[0].z).toBeGreaterThan(5);
  // Och därifrån går den att klara.
  expect(vidare(v, 30, () => H.klar)).toBeLessThan(30);
  expect(H.tagna).toBe(1);
});

test('den som har blivit tagen två gånger får en lite långsammare haj', async () => {
  const fart = async (tagna: number) => {
    const v = await iJakten(), H = haj(v);
    H.tagna = tagna;
    let n = 0;
    for (; n < 900 && H.fas === 'jagar'; n++) v.steg([STILLA, STILLA]);
    return n / 60;
  };
  const [ny, en, tva, manga] = [await fart(0), await fart(1), await fart(2), await fart(9)];
  // Andra gången siktar den längre innan den rusar.
  expect(en).toBeGreaterThan(ny);
  expect(tva).toBeGreaterThan(en);
  expect(manga).toBeGreaterThan(tva);
});

test('den som är sen på knapparna klarar det till slut', async () => {
  for (const jag of [[0], [1], [0, 1]] as H2[][]) for (const sen of [0.25, 0.6]) {
    const v = await vidRavinen(), H = haj(v), ko: Styrning[][] = [[], []], k = ([0, 1] as const).map((i) => new Kompis(jag.includes(i))), langd = Math.round(sen * 60);
    if (jag.length === 1) v.ensam = jag[0];
    for (const i of jag) v.auto[i] = false;
    let n = 0;
    for (; n < 120 * 60 && !H.klar; n++) {
      const s = ([0, 1] as const).map((i): Styrning => {
        const nu = k[i].las(v, i);
        if (!jag.includes(i)) return nu;
        // Den hinner inte med simtagen i takt, men i springan trycker den för allt vad den är värd.
        ko[i].push({ ...nu, hopp: H.fas === 'klams' ? nu.hopp : 0 });
        const l = H.fas === 'jagar' || H.fas === 'klams' ? langd : 6;
        while (ko[i].length > l + 1) ko[i].shift();
        return ko[i].length > l ? ko[i].shift()! : STILLA;
      });
      v.steg([s[0], s[1]]);
    }
    expect({ jag, sen, klar: H.klar, manga: H.tagna > 6 }).toEqual({ jag, sen, klar: true, manga: false });
  }
});

test('springan blir snällare för varje gång någon blir tagen, tills den går för vem som helst', async () => {
  const klarar = async (tagna: number, emellan: number) => {
    const v = await iJakten(), H = haj(v);
    H.tagna = tagna;
    for (const i of [0, 1] as const) stall(v, i, i ? 0.6 : -0.6, H.p.springa.z + 1.5);
    let n = 0;
    // Den ena sparkar en gång i sekunden, och den andra så här långt efter.
    for (; n < 900 && !H.klar && H.fas !== 'slukar'; n++) v.steg([{ ...STILLA, hopp: n % 70 === 30 ? 1 : 0 }, { ...STILLA, formaga: n % 70 === 30 + Math.round(emellan * 60) ? 1 : 0 }]);
    return H.klar;
  };
  expect(await klarar(0, 0.2)).toBe(true);
  expect(await klarar(0, 0.5)).toBe(false);
  expect(await klarar(3, 0.5)).toBe(true);
  expect(await klarar(0, 0.8 - 1 / 60)).toBe(false);
  expect(await klarar(7, 0.6)).toBe(true);
});

test('vid den första dungen nosar hajen bara en gång', async () => {
  const nosar = async (sedda: number) => { const v = await vidRavinen(), H = haj(v); H.sedda = sedda; (H as unknown as { borjaRond(r: unknown): void; ronder(n: number): unknown }).borjaRond((H as unknown as { ronder(n: number): unknown }).ronder(0)); vidare(v, 40, () => H.forbi(0)); return [typer(v).filter((t) => t === 'hav:nosar').length, H.sedda - sedda]; };
  expect(await nosar(0)).toEqual([1, 0]);
  expect(await nosar(2)).toEqual([1, 0]);
});

test('från varje vattenskål går det att komma förbi hajen, hur långt man än hade kommit', async () => {
  for (const losta of [[], ['tang0'], ['tang0', 'tang1', 'tang2'], ['tang0', 'tang1', 'tang2', 'jakten'], ['tang0', 'tang1', 'tang2', 'jakten', 'springan']]) {
    const v = await vidRavinen(...losta), H = haj(v);
    expect({ losta: losta.length, klar: vidare(v, 80, () => H.klar) < 80, tagna: H.tagna }).toEqual({ losta: losta.length, klar: true, tagna: 0 });
  }
  // Vid skålen efter hajen sitter den fast redan från början, och ingen kan simma tillbaka till den.
  const v = await skapa(vidSkal(3, lostaFore(b, 3))), H = haj(v);
  expect([H.fas, Math.abs(H.nos[2] - (PLATS.springa - 1.3)) < 1]).toEqual(['fast', true]);
  for (const i of [0, 1] as const) stall(v, i, i ? 0.6 : -0.6, PLATS.springa - 6);
  for (let n = 0; n < 300; n++) v.steg([{ ...STILLA, z: 1, hopp: n % 30 ? 0 : 1 }, { ...STILLA, z: 1, hopp: n % 30 ? 0 : 1 }]);
  for (const h of v.hundar) expect(h.z).toBeLessThan(PLATS.springa - 0.6);
});

test('ingen kommer förbi en gren som sitter kvar, över en rygg eller genom springan på egen hand', async () => {
  const v = await iJakten(), H = haj(v);
  for (const x of [-6, -3, 0, 3, 6]) for (const [n, z] of [...PLATS.ryggar.entries()].filter(([n]) => H.p.hinder[n].gren)) {
    for (const i of [0, 1] as const) stall(v, i, x + (i ? 0.7 : -0.7), z + 5);
    for (let k = 0; k < 60 * 6; k++) { H.z = z + 30; H.tid = 0; v.steg([0, 1].map(() => ({ ...STILLA, z: -1, x: -Math.sign(x) * 0.6 * +(k > 200), hopp: k % 20 ? 0 : 1 })) as [Styrning, Styrning]); }
    expect({ x, n, forbi: v.hundar.map((h) => h.z < z - 1) }).toEqual({ x, n, forbi: [false, false] });
  }
  for (const bara of [0, 1] as const) {
    stall(v, bara, 0, PLATS.springa + 4.6);
    stall(v, bara ? 0 : 1, 0, PLATS.springa + 7);
    for (let k = 0; k < 60 * 5; k++) { H.z = PLATS.springa + 30; H.tid = 0; const s = { ...STILLA, z: -1, hopp: k % 20 ? 0 : 1 }; v.steg(bara ? [STILLA, s] : [s, STILLA]); }
    expect({ bara, z: v.hundar[bara].z < PLATS.springa - 0.5, fas: H.fas }).toEqual({ bara, z: false, fas: 'jagar' });
  }
});

test('rören och trattarna går att stå på precis där de syns', async () => {
  const v = await vidRavinen(), H = haj(v);
  for (const L of H.p.lurar) {
    const vag = rorvag(L);
    // Vägen går från munstycket till tratten, utan språng.
    expect(Math.hypot(vag[0][0] - L.mun[0], vag[0][2] - L.mun[1])).toBeLessThan(0.4);
    expect(Math.hypot(vag.at(-1)![0] - L.tratt.x, vag.at(-1)![2] - L.tratt.z)).toBeLessThan(1.5);
    for (let i = 1; i < vag.length; i++) expect(Math.hypot(vag[i][0] - vag[i - 1][0], vag[i][2] - vag[i - 1][2])).toBeLessThan(0.9);
  }
  // Den som landar på röret står på det, och tratten går det inte att simma igenom.
  for (const L of H.p.lurar) {
    const vag = rorvag(L).filter((p) => p[1] < 0.1), [x, , z] = vag[Math.floor(vag.length / 2)];
    stall(v, STOR, x, z, 0.8);
    stall(v, LITEN, x * 0.6, z);
    for (let n = 0; n < 90; n++) v.steg([STILLA, STILLA]);
    expect(v.hundar[STOR].y).toBeGreaterThan(0.1);
    const fram = [Math.sin(L.tratt.vrid), Math.cos(L.tratt.vrid)];
    stall(v, STOR, L.tratt.x + fram[0] * 2.6, L.tratt.z + fram[1] * 2.6);
    stall(v, LITEN, L.tratt.x + fram[0] * 4, L.tratt.z + fram[1] * 4);
    for (let n = 0; n < 120; n++) v.steg([STILLA, { ...STILLA, x: -fram[0], z: -fram[1] }]);
    expect(Math.hypot(v.hundar[STOR].x - L.tratt.x, v.hundar[STOR].z - L.tratt.z)).toBeGreaterThan(0.6);
  }
});

test('hajen gör exakt likadant varje gång', async () => {
  const bild = async () => { const v = await vidRavinen(), H = haj(v); vidare(v, 44, () => false); return JSON.stringify([v.hundar, H.x, H.y, H.z, H.kurs, H.gap, H.fas, H.sparkar, H.takt]); };
  expect(await bild()).toBe(await bild());
});

test('två datorhundar simmar i takt i jakten, och då går det fortare', async () => {
  const tid = async (takt: boolean) => {
    const v = await iJakten(), H = haj(v), k = [new Kompis(true), new Kompis(true)];
    let n = 0;
    for (; n < 60 * 30 && !H.klar && H.fas === 'jagar'; n++) { const s = [k[0].las(v, 0), k[1].las(v, 1)] as [Styrning, Styrning]; if (!takt) s[0].hopp = s[1].hopp = 0; v.steg(s); }
    return [n / 60, typer(v).filter((t) => t === 'hav:takt').length];
  };
  const [[i, taktI], [u, taktU]] = [await tid(true), await tid(false)];
  expect(taktI).toBeGreaterThan(5);
  expect(taktU).toBe(0);
  expect(i).toBeLessThan(u);
});

test('hela kapitlet från skålen före hajen till skålen efter', async () => {
  const r = await spela({ sparat: vidSkal(2, lostaFore(b, 2)), sekunder: 150, till: (v) => v.skal === 3 });
  expect({ skal: r.v.skal, tagna: haj(r.v).tagna }).toEqual({ skal: 3, tagna: 0 });
});

test('jakten börjar med ett utfall som båda måste undan för, men inte för den som har blivit tagen två gånger', async () => {
  /** Hundarna simmar rakt fram, och de här håller ut åt sidan så många sekunder efter att hajen har börjat sikta. */
  const klarar = async (viker: readonly H2[], efter: number, tagna = 0, ensam: H2 | null = null) => {
    const v = await iJakten(), H = haj(v);
    H.tagna = tagna, H.utfall = tagna < 2 ? 0 : -1, v.ensam = ensam;
    let n = 0;
    for (; n < 240 && H.fas === 'jagar' && !typer(v).includes('hav:utfall'); n++) {
      const s = ([0, 1] as const).map((i): Styrning => { const h = v.hundar[i], ut = H.utfall >= 0 && viker.includes(i) && n > efter * 60 && Math.abs(h.x - H.spar) < 2; return { ...STILLA, x: ut ? H.undan(i) : 0, z: ut ? -0.6 : -1 }; });
      v.steg([s[0], s[1]]);
    }
    return !typer(v).includes('hav:rusar') ? 'inget' : H.fas === 'jagar' ? 'undan' : 'tagen';
  };
  expect(await klarar([0, 1], 0.2)).toBe('undan');
  // Det räcker att börja när den rusar, men inte senare.
  expect(await klarar([0, 1], 0.7)).toBe('undan');
  expect(await klarar([0, 1], 1.5)).toBe('tagen');
  for (const en of [0, 1] as const) expect(await klarar([en], 0.2)).toBe('tagen');
  // Den som spelar ensam behöver bara rädda sig själv.
  for (const en of [0, 1] as const) expect(await klarar([en], 0.2, 0, en)).toBe('undan');
  for (const en of [0, 1] as const) expect(await klarar([], 0, 0, en)).toBe('tagen');
  expect(await klarar([0, 1], 1, 1)).toBe('undan');
  expect(await klarar([], 0, 2)).toBe('inget');
});

test('den sista luren tror hajen inte på den första gången, men sedan alltid', async () => {
  const lurad = async (sedda: number) => {
    const v = await vidRavinen('tang0', 'tang1'), H = haj(v), alla: string[] = [];
    H.sedda = sedda;
    vidare(v, 60, () => H.forbi(2), [0, 1], () => alla.push(...v.handelser.splice(0).filter((h) => (h.typ as string) !== 'hav:lur' || h.nr === 1).map((h) => h.typ as string)));
    return [H.forbi(2), H.sedda - sedda, alla.filter((t) => t === 'hav:lur').length, alla.filter((t) => t === 'hav:hmm').length];
  };
  expect(await lurad(0)).toEqual([true, 0, 2, 1]);
  expect(await lurad(2)).toEqual([true, 0, 1, 0]);
  // Den som simmar i väg direkt efter den första tutan blir sedd bakifrån, och då börjar jakten på en gång.
  const w = await vidRavinen('tang0', 'tang1'), G = haj(w);
  vidare(w, 40, () => typer(w).includes('hav:hmm'));
  let n = 0;
  for (; n < 600 && G.fas === 'smyger'; n++) w.steg([mot(w, LITEN, 0, G.p.start + 5), mot(w, STOR, 1, G.p.start + 5)]);
  expect([G.fas, G.lockad]).toEqual(['jagar', -1]);
});

test('för varje gång hajen har sett eller tagit någon hjälper allt till lite mer', async () => {
  // Hur länge man kan ligga mitt framför den i det öppna.
  const syns = async (sedda: number) => {
    const v = await vidRavinen('tang0'), H = haj(v);
    H.sedda = sedda;
    let n = 0;
    for (; n < 1200 && H.fas === 'smyger'; n++) { (H.x = 0), (H.z = -558), (H.kurs = 0); for (const i of [0, 1] as const) stall(v, i, i ? 1 : -1, -551); v.steg([STILLA, STILLA]); }
    return n / 60;
  };
  const tider = [await syns(0), await syns(3), await syns(7), await syns(10)];
  expect(tider[0]).toBeLessThan(1.5);
  for (let i = 1; i < 4; i++) expect(tider[i]).toBeGreaterThan(tider[i - 1]);
  // Och i jakten går grenen fortare av.
  const drar = async (tagna: number) => {
    const v = await iJakten(), H = haj(v), g = H.p.hinder[0];
    H.utfall = -1, H.tagna = tagna, H.z = g.z + 40;
    stall(v, STOR, g.gren! * (g.halv - 0.75), g.z + 1.6), stall(v, LITEN, -0.6, g.z + 2);
    let n = 0;
    for (; n < 300 && !H.grenar[0].los; n++) (H.z = g.z + 40), v.steg([STILLA, { ...STILLA, hallerFormaga: true }]);
    return n;
  };
  expect(await drar(4)).toBeLessThan(await drar(0));
});
