import { expect, test, vi } from 'vitest';
import { visad } from './vyn';
import * as THREE from 'three';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import type { Fjallet } from '../src/regler/fjallet';
import { Kompis } from '../src/regler/kompis';
import { STILLA } from '../src/regler/styrning';
import type { Varld } from '../src/regler/varld';
import { FJALL, HOJD, ISKANTER, SKALNR, norrskensfjallet as bana } from '../src/varldar/norrskensfjallet';
import { Marken } from '../src/spelskarm/fjallmark';
import { Slang } from '../src/spelskarm/slang';
import { spelare, stall } from './spela';

/** Det som syns på fjället, mätt i hela bilden. */
const { skapa, vidSkal } = spelare(bana), f = (v: Varld) => v.egna as Fjallet, L = 0, S = 1;
type Bild = Awaited<ReturnType<typeof visad>>;
/** Var hunden är på höjden i bilden: tassarna och hjässan, där -1 är nederkanten och 1 överkanten. */
const hojden = (v: Varld, b: Bild, i: 0 | 1) => { const p = b.hundar[i].f.g.position, y = (upp: number) => new THREE.Vector3(p.x, p.y + upp, p.z).project(b.kam).y; return [y(0), y(v.typer[i].kropp.hojd)] as const; };

test.each([['går ihop', false], ['väntar redan vid den bortre vallen', true]] as const)('när Echo knuffar flaket och Kåda %s syns båda hundarna hela, en bit från bildens kant', async (_, langtFore) => {
  const d = FJALL.unge, v = await skapa(vidSkal(SKALNR.blasten, [...lostaFore(bana, SKALNR.blasten), 'snokanonen', ...FJALL.bagar.map((q) => q.id), 'bjornen'])), bort = d.vallar.at(-1)!.star;
  stall(v, L, 4.5, d.strand[0] + 1.4, d.y);
  stall(v, S, langtFore ? bort[0] : -4.2, langtFore ? bort[1] : d.strand[0] + 1.4, d.y);
  const b = await visad(v), k = [new Kompis(true), new Kompis(true)];
  let ute = 0;
  for (let n = 0; n < (langtFore ? 9 : 90) / INST.steg && !f(v).ungen.klar; n++) {
    v.steg([k[0].las(v, 0), langtFore ? STILLA : k[1].las(v, 1)]);
    v.handelser.length = 0;
    b.rita();
    // En kort stund får hunden vara nära kanten, medan kameran hinner efter.
    if (n > 120 && Math.min(hojden(v, b, L)[0], hojden(v, b, S)[0]) < -0.86) ute += INST.steg;
  }
  if (!langtFore) expect(f(v).ungen.klar).toBe(true);
  expect(ute).toBeLessThan(0.6);
}, 120000);

test('pilen vid norrskensbandet pekar mot klippan bara så länge guldbenet finns där', async () => {
  const q0 = FJALL.bagar.find((q) => q.vagar.length > 1)!, nr = FJALL.bagar.indexOf(q0), guld = bana.ben.findIndex((q) => Math.abs(q.z - q0.stjarna[2]) < 16);
  for (const taget of [false, true]) {
    const v = await skapa(vidSkal(SKALNR.blasten, [...lostaFore(bana, SKALNR.blasten), 'snokanonen', FJALL.bagar[0].id]));
    if (taget) v.ben.add(guld);
    stall(v, L, q0.knut[0] - 1.5, q0.knut[2] + 2.5, q0.knut[1]);
    stall(v, S, q0.knut[0], q0.knut[2] + 0.3, q0.knut[1]);
    const b = await visad(v), q = f(v).sken.bagar[nr];
    /** Åt vilket håll pilen pekar: -1 är mot klippan, 1 vidare och 0 ingen pil alls. */
    const pilen = () => { let hall = 0; b.scen.traverse((o) => { if (o.visible && o.scale.x > 0.6 && Math.abs(Math.abs(o.position.x - q0.knut[0]) - 1.3) < 0.02 && Math.abs(o.position.z - q0.knut[2]) < 0.02) hall = Math.sign(o.position.x - q0.knut[0]); }); return hall; };
    const sikta = (x: number) => { for (let n = 0; n < 150; n++) v.steg([STILLA, { ...STILLA, x, hallerFormaga: true, formaga: n ? 0 : 1 }]), b.rita(); return [q.haller, Math.round(q.sikte), pilen()]; };
    // Rakt fram leder bandet vidare. Åt vänster går det upp till klippan.
    expect({ taget, fram: sikta(0) }).toEqual({ taget, fram: [true, 0, taget ? 0 : -1] });
    expect({ taget, klippan: sikta(-1) }).toEqual({ taget, klippan: [true, 1, taget ? 1 : 0] });
  }
}, 60000);

test('på toppen är halsduken stor i bild när de drar, och när kapitlet är klart ryms hundarna hela under skylten', async () => {
  const v = await skapa(vidSkal(SKALNR.toppen, bana.moment.map((q) => q.id).filter((q) => q !== 'halsduken'))), b = await visad(v), k = [new Kompis(true), new Kompis(true)];
  let n = 0, bredast = 0, klart = 0;
  for (; n < 60 / INST.steg && klart < 7 / INST.steg; n++) {
    v.steg(v.klar ? [STILLA, STILLA] : [k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    if (v.klar) klart++;
    // Så långt ner når skylten när den är hel, i 16:9.
    if (klart === Math.round(3.4 / INST.steg)) b.vy.skylt = 0.77;
    b.rita();
    const [a, o] = [L, S].map((i) => b.hundar[i].f.g.position.clone().project(b.kam).x);
    if (f(v).halsduk.dragen > 0 && !v.klar) bredast = Math.max(bredast, Math.abs(a - o) / 2);
  }
  expect(v.klar).toBe(true);
  expect(bredast).toBeGreaterThan(0.45);
  for (const i of [L, S] as const) {
    const [nere, uppe] = hojden(v, b, i).map((y) => (1 - y) / 2);
    expect({ i, nere: nere < 0.945, uppe: uppe > 0.77 }).toEqual({ i, nere: true, uppe: true });
  }
}, 120000);
test('när lavinen släpper går kameran runt hundarna en gång, aldrig in i snön, och står sedan still framför dem', async () => {
  const v = await skapa(vidSkal(SKALNR.kronet)), b = await visad(v), k = [new Kompis(false), new Kompis(true)], { lavin } = f(v), { marken } = await import('../src/spelskarm/fjallvy'), p = b.kam.position;
  let inne = 0, ute = 0, sida = 0, efter = 0;
  for (let n = 0; n < 90 / INST.steg && efter < 6; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    b.rita();
    if (!lavin.pagar) continue;
    efter += INST.steg;
    inne = Math.max(inne, marken.yta(p.x, p.z) + 1 - p.y);
    if (efter > 3.2) sida = Math.max(sida, Math.abs(p.x));
    for (const i of [L, S] as const) ute += +(Math.abs(hojden(v, b, i)[0]) > 1) * INST.steg;
  }
  expect(efter).toBeGreaterThan(5);
  expect(inne).toBe(0);
  expect(sida).toBeLessThan(1.5);
  expect(ute).toBeLessThan(0.1);
}, 120000);

test('gondolens draglina är knuten i pålen på kanten, från det att den syns tills vajern har brustit', async () => {
  const d = FJALL.gondol, v = await skapa(vidSkal(2, [...lostaFore(bana, 2), 'snokanonen', ...FJALL.bagar.map((q) => q.id), 'bjornen', 'bjornungen'])), k = [new Kompis(true), new Kompis(true)];
  stall(v, L, 3, -353, d.fran[1]), stall(v, S, 0, -353, d.fran[1]);
  // Var varje rep slutar just nu.
  const andar = new Map<Slang, THREE.Vector3>(), satt = vi.spyOn(Slang.prototype, 'satt').mockImplementation(function (this: Slang, p) { andar.set(this, p.at(-1)!.clone()); });
  const b = await visad(v), pale = new THREE.Vector3(...d.linpale);
  let langst = 0, bilder = 0;
  for (let n = 0; n < 60 / INST.steg && f(v).gondolen.lage !== 'framme'; n++) {
    v.steg([k[0].las(v, 0), k[1].las(v, 1)]);
    v.handelser.length = 0;
    andar.clear();
    b.rita();
    if (n < 30 || n % 6 || f(v).gondolen.lage !== 'drar') continue;
    // Avståndet till pålen, som är 1,4 meter hög och 0,12 meter tjock.
    langst = Math.max(langst, Math.min(...[...andar.values()].map((p) => Math.hypot(p.x - pale.x, p.z - pale.z) + Math.max(0, p.y - pale.y - 1.4, pale.y - p.y))));
    bilder++;
  }
  satt.mockRestore();
  expect(bilder).toBeGreaterThan(50);
  expect(langst).toBeLessThan(0.16);
  // Den som springer förbi ska inte gå rakt igenom pålen.
  expect(FJALL.hinder.some((h) => h.x === pale.x && h.z === pale.z && h.r >= 0.12)).toBe(true);
});

test('i istunnlarna står väggarna så långt ut att ingen hund kan stå halvvägs in i isen', async () => {
  const v = await skapa(vidSkal(1, ['proppen', 'stoppet', 'kroken'])), m = new Marken(bana.block, FJALL.slade), { R2, T } = HOJD;
  v.auto[0] = v.auto[1] = false;
  for (const [z, y] of [[-99, T], [-110, R2], [-135, R2 + 1.2], [-155, R2 + 1.2], [-172, R2]]) for (const s of [-1, 1]) {
    stall(v, L, s * 11, z, y), stall(v, S, s * 11, z - 1.6, y);
    for (let n = 0; n < 150; n++) v.steg([{ ...STILLA, x: s }, { ...STILLA, x: s }]);
    v.hundar.forEach((h, i) => {
      // Sidan av kroppen, i höjd med benen och ryggen.
      const ut = h.x + s * v.typer[i].kropp.radie * 0.6, p = m.pelare(ut, h.z);
      for (const upp of [0.35, 0.6, 0.9]) expect({ z, s, i, langst: Math.abs(h.x) > 13, inne: m.falt(p, h.y + upp) < 0 }).toEqual({ z, s, i, langst: true, inne: false });
    });
  }
});

test('den som står precis bakom det sista valvet syns över snön', async () => {
  const d = FJALL.unge, v = await skapa(vidSkal(SKALNR.blasten, [...lostaFore(bana, SKALNR.blasten), 'snokanonen', ...FJALL.bagar.map((q) => q.id), 'bjornen', d.id])), z = d.valv[1];
  stall(v, L, -4.6, z - 2.9, d.y);
  stall(v, S, -3.1, z - 3.2, d.y);
  const b = await visad(v), snon = Math.max(...bana.block.filter((q) => Math.abs(q.z - z) < 1 && Math.abs(q.x + 4) < q.b / 2 + 1).map((q) => q.topp));
  for (let n = 0; n < 5 / INST.steg; n++) v.steg([STILLA, STILLA]), b.rita();
  for (const i of [L, S] as const) {
    // Så högt över valvets snö går blicken från kameran till hundens hjässa.
    const p = b.hundar[i].f.g.position, k = b.kam.position, u = (z - p.z) / (k.z - p.z), topp = p.y + v.typer[i].kropp.hojd;
    expect(topp + (k.y - topp) * u - snon).toBeGreaterThan(0.4);
  }
}, 60000);

test('en hund som är helt gömd bakom en vall av is syns genom ett titthål', async () => {
  const { Sikten } = await import('../src/spelskarm/sikten');
  // Den höga vallen vid stubben gömmer båda, de två låga bara den lilla.
  for (const [n, vem] of [[0, [L, S]], [1, [L]], [2, [L]]] as const) {
    const [z, halv, topp] = ISKANTER[n], v = await skapa(vidSkal(n < 2 ? 1 : 2, n ? ['proppen', 'stoppet'] : ['proppen']));
    stall(v, L, halv + 1.9, z - 1.4, topp);
    stall(v, S, halv + 4, z - 1.5, topp);
    const b = await visad(v);
    for (let k = 0; k < 2 / INST.steg; k++) v.steg([STILLA, STILLA]), b.rita();
    const { skymmare } = (b.vy as unknown as { varld: { skymmare: ConstructorParameters<typeof Sikten>[2] } }).varld, s = new Sikten(v, new THREE.Group(), skymmare);
    for (const i of vem) expect({ z, i, skymd: s.skymd(i, b.kam.position, 3) }).toEqual({ z, i, skymd: true });
  }
}, 60000);
