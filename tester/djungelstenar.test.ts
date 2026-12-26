import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { HALL, allaLagen, losning, rulla, starten } from '../src/regler/djungel/stenspar';
import { bortom, rutan } from '../src/regler/djungel/stenarna';
import { iDjungeln } from '../src/regler/djungeln';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { djungeln, RUINEN } from '../src/varldar/djungeln';
import { spelare, stall } from './spela';

const { skapa, vidSkal } = spelare(djungeln), FORE = ['melonen', 'melonvagen', 'skallran', 'gungan'], fram = (n: number) => [...FORE, ...['sten0', 'sten1', 'sten2'].slice(0, n)];
const kor = (v: Varld, sekunder: number, styr: (n: number) => [Styrning, Styrning], till?: () => boolean) => { let n = 0; for (; n < sekunder / INST.steg && !till?.(); n++) v.steg(styr(n)); return n * INST.steg; };
/** Vid rum n, med rummen före lösta. */
async function vid(n: number) {
  const v = await skapa(vidSkal(1, fram(n)));
  stall(v, 0, -1, RUINEN[n].kant + 9.5);
  stall(v, 1, 1, RUINEN[n].kant + 9.5);
  v.steg([STILLA, STILLA]);
  return v;
}

test('rummen går från lätt till svårt, och stenarna behöver varandra', () => {
  expect(RUINEN.map((r) => losning(r, starten(r))?.length)).toEqual([2, 5, 5]);
  // I det sista rummet ska alla stenarna över skivan, och den måste vändas.
  expect(losning({ ...RUINEN[2], skiva: undefined }, starten(RUINEN[2]))).toBeNull();
  expect(losning(RUINEN[2], starten(RUINEN[2]))?.filter((d) => d.typ === 'vrid').length).toBe(1);
  for (const r of RUINEN) {
    // Utan pelaren går inget rum att lösa, så båda hundarna behövs.
    expect(losning({ ...r, pelare: [[-9, -9]] }, starten(r))).toBeNull();
  }
});

test('från varje läge som går att nå finns en väg till bron, eller till snöret och därifrån till bron', () => {
  for (const r of RUINEN) {
    const alla = allaLagen(r);
    let fast = 0;
    for (const q of alla) {
      if (losning(r, q)) continue;
      fast++;
      // Snöret: de som ligger i vattnet blir kvar om det går, annars rullar alla hem.
      const vand = r.skiva?.vand ?? (0 as const), hem = [{ stenar: q.stenar.map((s, n) => s && r.stenar[n]), vand }, starten(r)];
      expect(hem.some((l) => losning(r, l)), JSON.stringify(q)).toBe(true);
    }
    expect(fast).toBeLessThan(alla.length / 4);
  }
});

test('den stora får plats bakom varje sten som går att putta, i alla lägen', () => {
  for (const r of RUINEN) for (const q of allaLagen(r)) {
    const runda = [...q.stenar.flatMap((s) => (s ? [rutan(r, s)] : []))], R = INST.dino.sten.r + 0.52;
    q.stenar.forEach((s, n) => s && HALL.forEach(([dx, dz], h) => {
      if (!rulla(r, q, n, h).length) return;
      const [x, z] = rutan(r, s), [px, pz] = [x - dx * (R + 0.1), z - dz * (R + 0.1)];
      expect(runda.every(([a, b]) => (a === x && b === z) || Math.hypot(a - px, b - pz) > R), JSON.stringify([q, n, h])).toBe(true);
      expect(pz > r.kant + 0.4, JSON.stringify([q, n, h, pz - r.kant])).toBe(true);
      expect(Math.abs(px)).toBeLessThan(11);
    }));
  }
});

test.each([[0, null], [0, 0], [0, 1], [1, null], [1, 0], [1, 1], [2, null], [2, 0], [2, 1]] as const)('rum %i går att klara, med datorns hund som %s', async (n, dator) => {
  const v = await vid(n), k = ([0, 1] as const).map((i) => new Kompis(i !== dator)), q = iDjungeln(v).sten.rum[n];
  const tid = kor(v, 110, () => [k[0].las(v, 0), k[1].las(v, 1)], () => v.hundar.every((h) => h.z < bortom(q.r)));
  console.log(n, dator, tid.toFixed(1), q.nyckel, v.hundar.map((h) => [h.x.toFixed(1), h.z.toFixed(1)].join()));
  expect(q.klar).toBe(true);
  expect(tid).toBeLessThan([25, 60, 75][n]);
});

test('snöret rullar hem stenarna, även dem i vattnet när resten inte klarar sig utan dem', async () => {
  const v = await vid(1), S = iDjungeln(v).sten, q = S.rum[1], L = v.med('skall') as 0 | 1, K = v.med('klibb') as 0 | 1;
  // Sten A puttas i vattnet först. Då har sten B inget som stoppar den.
  const putta = async (n: number, x: number, z: number) => {
    const s = q.stenar[n];
    stall(v, K, s.x - x * 1.7, s.z - z * 1.7);
    stall(v, L, s.x + 3, s.z + 1);
    kor(v, 0.6, () => [STILLA, STILLA]);
    // Utan pelaren sitter stenen fast tills den lilla skäller.
    const st = { ...STILLA, x, z }, skall = (nr: number) => ({ ...STILLA, formaga: +(nr % 30 === 25) });
    kor(v, 1, (nr) => (K ? [skall(nr), st] : [st, skall(nr)]), () => q.rullar);
    kor(v, 4, () => [STILLA, STILLA], () => !q.rullar);
  };
  await putta(0, 0, -1);
  expect([q.stenar[0].skal, q.plan]).toEqual([0, null]);
  stall(v, L, ...q.r.snore);
  kor(v, 0.3, () => [STILLA, STILLA]);
  expect(v.handling(L)).toMatchObject({ id: 'sten:snore' });
  const bit = { ...STILLA, formaga: 1 };
  kor(v, 0.5, (n) => { const s = n > 2 ? bit : STILLA; return L ? [STILLA, s] : [s, STILLA]; });
  kor(v, 2, () => [STILLA, STILLA]);
  expect(q.stenar.map((s) => s.ruta)).toEqual(q.r.stenar);
  expect(q.plan?.length).toBe(5);
});

test('datorns stora hund stannar inte vid hörnet av en sten', async () => {
  const v = await vid(1), q = iDjungeln(v).sten.rum[1], L = v.med('skall') as 0 | 1, K = v.med('klibb') as 0 | 1, [sx, sz] = rutan(q.r, [2, 0]);
  const kroppar = (q as unknown as { kroppar: { form: { setTranslation(p: object): void } }[] }).kroppar;
  v.ensam = L;
  // Den ena stenen ligger på sin nya ruta och den andra i vattnet, och den stora kommer från olika håll. Från de två sista stod den kvar för alltid när hörnet räknades som nått på 0,3 meters håll.
  for (const [x, z] of [[0.3, -110.9], [sx + 2, sz], [sx, sz + 2], [sx + 1.41, sz + 1.41], [sx - 1.41, sz + 1.41], [sx - 2, sz], [sx - 1.3, sz + 1.17], [sx + 1.3, sz + 1.17]]) {
    q.stenar.forEach((s, n) => Object.assign(s, { ruta: n ? null : [2, 0], till: null, f: 0, fart: 0, flyger: 0, hem: null, skal: n ? 0 : -1, x: sx, z: n ? q.r.kant - 3 : sz, y: n ? -0.86 : 1 }));
    // Den lilla har just gjort sitt, så den stora går till stenen på en gång.
    Object.assign(q, { lugn: 0, still: 0, nyckel: '', klar: false, lillas: true });
    q.stenar.forEach((s, n) => kroppar[n]?.form.setTranslation({ x: s.x, y: s.y, z: s.z }));
    stall(v, L, Math.min(12, sx + 5), q.r.kant + 9);
    stall(v, K, x, z);
    const k = [new Kompis(K !== 0), new Kompis(K !== 1)];
    expect([x, z, kor(v, 14, () => [k[0].las(v, 0), k[1].las(v, 1)], () => q.rullar) < 14]).toEqual([x, z, true]);
  }
});

test('den som väntar länge får se vilken sten det gäller, och sedan åt vilket håll', async () => {
  const v = await vid(2), S = iDjungeln(v).sten, sag: string[] = [];
  kor(v, 70, () => [STILLA, STILLA], () => { const l = S.ledtrad, t = l ? l.typ + ('hall' in l ? l.hall : '') : ''; if (t && sag.at(-1) !== t) sag.push(t); return false; });
  expect(sag).toEqual(['sten-1', 'sten0']);
});

test('den som står i vägen för en sten skuttar åt sidan', async () => {
  const v = await vid(0), q = iDjungeln(v).sten.rum[0], L = v.med('skall') as 0 | 1, K = v.med('klibb') as 0 | 1, s = q.stenar[0], z = s.z;
  stall(v, L, s.x + 5, z);
  stall(v, K, s.x - 1.7, z);
  const hoger = { ...STILLA, x: 1 };
  let narmast = 9;
  const skall = (n: number) => ({ ...STILLA, formaga: +(n === 30) });
  kor(v, 3, (n) => (K ? [skall(n), hoger] : [hoger, skall(n)]), () => { const h = v.hundar[L]; narmast = Math.min(narmast, Math.hypot(h.x - s.x, h.z - s.z, h.y + 0.4 - s.y)); return false; });
  expect(narmast).toBeGreaterThan(1.1);
  expect(Math.abs(v.hundar[L].z - z)).toBeGreaterThan(1.5);
});

test('stenen vaggar i sin grop tills den lilla skäller, och skallet får komma strax före eller långt efter', async () => {
  const prova = async (nar: number, avstand: number) => {
    const v = await vid(0), S = iDjungeln(v).sten, q = S.rum[0], L = v.med('skall') as 0 | 1, K = v.med('klibb') as 0 | 1, s = q.stenar[0];
    stall(v, L, s.x + 1, s.z + avstand);
    stall(v, K, s.x - 1.47, s.z);
    let vaggade = 0;
    const tid = kor(v, 6, (n) => { const kada = { ...STILLA, x: +(n >= 60) }, echo = { ...STILLA, formaga: +(n === 60 + Math.round(nar * 60)) }; return K ? [echo, kada] : [kada, echo]; }, () => { vaggade = Math.max(vaggade, S.vaggar?.tid ?? 0); return q.rullar; });
    v.frigor();
    return [tid < 6, vaggade > 1];
  };
  expect(await prova(0.1, 4)).toEqual([true, false]);
  expect(await prova(3, 4)).toEqual([true, true]);
  // För långt bort hörs det inte, och utan skall rullar den aldrig.
  expect(await prova(3, 7)).toEqual([false, true]);
  expect(await prova(99, 4)).toEqual([false, true]);
});

test('står den lilla på plattan rullar stenen mot pelaren utan skall, men aldrig förbi den', async () => {
  const v = await vid(0), S = iDjungeln(v).sten, q = S.rum[0], L = v.med('skall') as 0 | 1, K = v.med('klibb') as 0 | 1, s = q.stenar[0], hoger = { ...STILLA, x: 1 };
  stall(v, L, ...q.r.plattor[0]);
  stall(v, K, s.x - 1.47, s.z);
  kor(v, 0.5, () => [STILLA, STILLA]);
  expect(kor(v, 2, () => (K ? [STILLA, hoger] : [hoger, STILLA]), () => q.rullar)).toBeLessThan(1.5);
  kor(v, 3, () => [STILLA, STILLA], () => !q.rullar);
  expect(s.ruta).toEqual([2, 1]);
  // Ut mot vattnet behövs skallet igen, fast den lilla står kvar.
  stall(v, K, s.x, s.z + 1.47);
  const upp = { ...STILLA, z: -1 };
  expect(kor(v, 2, () => (K ? [STILLA, upp] : [upp, STILLA]), () => q.rullar)).toBeGreaterThanOrEqual(2);
  expect(S.vaggar).toMatchObject({ n: 0, hall: 3 });
});

test('i varje rum behövs den lilla för varje putt, och ingen väntar mer än tio sekunder', async () => {
  for (const dator of [null, 0, 1] as const) for (const n of [0, 1, 2]) {
    const v = await vid(n), k = ([0, 1] as const).map((i) => new Kompis(i !== dator)), q = iDjungeln(v).sten.rum[n], still = [0, 0];
    if (dator !== null) v.ensam = dator ? 0 : 1;
    let varst = 0;
    kor(v, 110, () => {
      const s: [Styrning, Styrning] = [k[0].las(v, 0), k[1].las(v, 1)];
      s.forEach((q2, i) => { still[i] = q2.x || q2.z || q2.hopp || q2.formaga || q2.hallerFormaga ? 0 : still[i] + INST.steg; varst = Math.max(varst, still[i]); });
      return s;
    }, () => v.hundar.every((h) => h.z < bortom(q.r)));
    expect([dator, n, q.klar, varst < 10], `${dator} ${n} ${varst.toFixed(1)}`).toEqual([dator, n, true, true]);
    v.frigor();
  }
});
