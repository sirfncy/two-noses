import { expect, test } from 'vitest';
import { INST } from '../src/installningar';
import { lostaFore } from '../src/regler/bana';
import { Kompis } from '../src/regler/kompis';
import { STILLA, type Styrning } from '../src/regler/styrning';
import type { HundLage, Varld } from '../src/regler/varld';
import { KAPITEL } from '../src/varldar';
import { spelare } from './spela';

/**
 * Slumptester: hundarna far runt hur som helst en stund, och sedan ska det ändå gå att spela klart. Samma frö ger alltid samma lek, så ett fel går att göra om.
 * `npm test` prövar ett frö från varje skål. `npm run slump` prövar många, på alla sätt som finns här.
 */
const bana = (id: string) => KAPITEL.find((b) => b.id === id)!;
const plats = (v: Varld) => `${v.moment()?.id ?? 'klart'} [${v.hundar.map((h) => [h.x, h.y, h.z].map((t) => t.toFixed(1)).join(' ') + (h.ombord && ` på ${h.ombord}`)).join(' | ')}]`;
function tarning(fro: number) {
  let q = fro;
  const s = () => (q = (q * 48271) % 2147483647) / 2147483647;
  for (let i = 0; i < 6; i++) s();
  return s;
}

/** Någon som kan vägen. Står den fast kommer en bubbla, som för datorns hund: en riktig spelare hoppar i vattnet eller går någon annanstans. */
class Kunnig extends Kompis {
  constructor() {
    super(true);
  }
  override las(v: Varld, i: 0 | 1): Styrning {
    const s = super.las(v, i);
    return this.fastnat(v, i, s) ? { ...s, hamtas: true } : s;
  }
}
/**
 * Någon med Liten tass: bara korta tryck. Ett fäster och nästa släpper. Den tror att hunden håller i tills den ser att den har släppt, eller tills det har gått `talamod` sekunder utan att något hände.
 * Med `hamrar` trycker den om och om igen så länge den vill hålla i.
 */
class Litentass {
  private k = new Kompis(true);
  private nere = 0;
  private vila = 0;
  private tror = false;
  private sett = false;
  private borta = 0;
  private tid = 0;
  constructor(private talamod: number, private hamrar: boolean) {}
  las(v: Varld, i: 0 | 1): Styrning {
    const s = this.k.las(v, i), h = v.hundar[i], haller = h.hallerFormaga || !!h.fast, vill = s.hallerFormaga;
    const tryck = (vantar: number) => ((this.vila = vantar), (this.nere = 7), { ...s, formaga: 1, hallerFormaga: true });
    this.vila--;
    if (this.nere > 0) this.nere--;
    if (this.hamrar && vill) return this.vila < 0 ? ((this.tror = true), tryck(15)) : { ...s, formaga: 0, hallerFormaga: this.nere > 0 };
    this.sett ||= haller;
    this.tid = this.tror ? this.tid + INST.steg : 0;
    this.borta = this.tror && this.sett && !haller ? this.borta + 1 : 0;
    if (this.borta > 45 || (!this.sett && this.tid > this.talamod)) (this.tror = false), (this.borta = 0);
    if (!this.tror && haller && this.vila < 0) this.tror = true;
    if (vill !== this.tror && this.vila < 0) return (this.tror = vill), (this.sett = false), tryck(24);
    if (!vill && s.formaga && !this.tror) return tryck(this.vila);
    return { ...s, formaga: 0, hallerFormaga: this.nere > 0 };
  }
}
/** Någon som drar och trycker lite hur som helst, men mest framåt. */
function galning(fro: number) {
  const s = tarning(fro * 7919 + 17);
  let x = 0, z = 0, sen = 0, hall = 0;
  return (): Styrning => {
    if (sen-- <= 0) {
      const r = s(), a = s() * Math.PI * 2;
      [x, z] = r < 0.5 ? [(s() - 0.5) * 1.3, -1] : r < 0.72 ? [Math.sin(a), Math.cos(a)] : r < 0.86 ? [0, 0] : [(s() - 0.5) * 1.2, 1];
      const l = Math.max(1, Math.hypot(x, z));
      (x /= l), (z /= l), (sen = 15 + s() * 130);
    }
    if (hall > 0) hall--;
    else if (s() < 0.006) hall = 20 + s() * 200;
    return { x, z, hopp: s() < 0.014 ? 1 : 0, formaga: s() < 0.018 ? 1 : 0, hallerFormaga: hall > 0 };
  };
}
/** Från varje skål, med varje frö: först `stokig` och sedan två som spelar som vanligt. De ska hinna till nästa skål. */
function franSkalarna(id: string, vad: string, fron: number[], stokig: (v: Varld, fro: number, skal: number) => void, sedan: () => readonly [Kompis, Kompis]) {
  const b = bana(id), { skapa, vidSkal } = spelare(b);
  test.each(b.skalar.flatMap((_, n) => fron.map((f) => [n, f] as const)))(`${id}: efter ${vad} från skål %i (frö %i) går det att spela vidare`, async (n, fro) => {
    const v = await skapa(vidSkal(n, lostaFore(b, n)));
    stokig(v, fro, n);
    const skal = v.skal, efter = plats(v), [a, c] = sedan();
    for (let t = 0; t < 260 && !v.klar && v.skal <= skal; t += INST.steg) v.steg([a.las(v, 0), c.las(v, 1)]);
    if (!v.klar && v.skal <= skal) expect.fail(`De sitter fast vid ${plats(v)}. Efter ${vad} var de vid ${efter}.`);
  }, 120000);
}

/** Två som trycker och drar hur som helst. Med `dator` är en av dem datorns hund efteråt, och den väntar in spelaren. */
export function kaos(id: string, fron: number[], dator?: 0 | 1, sekunder = 35) {
  franSkalarna(id, dator === undefined ? 'kaos' : `kaos och med datorn som hund ${dator}`, fron, (v, fro) => {
    const g = [galning(fro * 2 + 1), galning(fro * 2 + 2)];
    for (let t = 0; t < sekunder && !v.klar; t += INST.steg) {
      v.steg([g[0](), g[1]()]);
      if (!v.hundar.every((h) => [h.x, h.y, h.z, h.vinkel].every(Number.isFinite) && h.y > -60 && h.y < 60)) expect.fail(`En hund försvann efter ${t.toFixed(1)} s vid ${plats(v)}.`);
    }
  }, () => [dator === 0 ? new Kompis() : new Kunnig(), dator === 1 ? new Kompis() : new Kunnig()]);
}
/** Två som försöker ta sig förbi allt genom att hoppa på varandras huvuden. Hälften av tiden spelar de som vanligt, så att de kommer fram till nästa hinder. */
export function klattring(id: string, fron: number[], sekunder = 50) {
  franSkalarna(id, 'klättring', fron, (v, fro, skal) => {
    const s = tarning(fro * 6151 + skal * 389 + 7), k = [new Kunnig(), new Kunnig()];
    let kvar = 0, bas: 0 | 1 = 0, x = 0, still = 0, vanligt = false;
    for (let t = 0; t < sekunder && !v.klar; t += INST.steg) {
      if (kvar-- <= 0) (kvar = 240 + s() * 240), (bas = s() < 0.5 ? 0 : 1), (x = v.hundar[bas].x * 0.5 + (s() - 0.5) * 7), (still = 0), (vanligt = s() < 0.45);
      const p = v.hundar[bas], c = v.hundar[bas ? 0 : 1], ut: [Styrning, Styrning] = [STILLA, STILLA];
      if (vanligt) (ut[0] = k[0].las(v, 0)), (ut[1] = k[1].las(v, 1));
      else {
        still = Math.hypot(p.vx, p.vz) < 0.4 ? still + 1 : 0;
        const dx = x - p.x, d = Math.hypot(p.x - c.x, p.z - c.z) || 1;
        ut[bas] = still > 25 ? STILLA : { ...STILLA, x: Math.max(-1, Math.min(1, dx)), z: Math.abs(dx) > 1 ? -0.3 : -1 };
        ut[bas ? 0 : 1] = c.y > p.y + 0.5 ? { ...STILLA, z: -1, hopp: c.paMarken ? 1 : 0 } : { ...STILLA, x: (p.x - c.x) / d, z: (p.z - c.z) / d, hopp: c.paMarken && d < 1.7 && s() < 0.12 ? 1 : 0 };
      }
      v.steg(ut);
    }
  }, () => [new Kunnig(), new Kunnig()]);
}
/** Hela kapitlet med datorns hund och en spelare som ibland tappar tråden i någon sekund. */
export function slarv(id: string, fron: number[]) {
  const { skapa } = spelare(bana(id));
  test.each(([0, 1] as const).flatMap((d) => fron.map((f) => [d, f] as const)))(`${id}: en slarvig spelare klarar kapitlet med datorn som hund %i (frö %i)`, async (dator, fro) => {
    const v = await skapa(), jag = new Kunnig(), ai = new Kompis(), i = dator ? 0 : 1, g = galning(fro + 50), s = tarning(fro * 104729);
    let borta = 0;
    for (let t = 0; t < 600 && !v.klar; t += INST.steg) {
      const las = ([0, 1] as const).map((q) => (q === dator ? ai : jag).las(v, q)), m = v.moment(), h = v.hundar[i];
      // Den som inte har något att göra går vidare framåt på egen hand.
      if (m && !las[i].x && !las[i].z && !las[i].formaga && !las[i].hallerFormaga && !h.ombord && h.z > m.z + 6) las[i] = { ...las[i], z: -1, x: Math.max(-1, Math.min(1, -h.x * 0.4)) };
      const stokigt = g();
      if (borta-- <= 0 && s() < 0.0025) borta = 40 + s() * 200;
      if (borta > 0) las[i] = stokigt;
      v.steg([las[0], las[1]]);
    }
    if (!v.klar) expect.fail(`De sitter fast vid ${plats(v)}.`);
  }, 240000);
}
/** Hela kapitlet på Liten tass, av två spelare eller en och datorn: med lugna tryck, med otåliga och av någon som trycker om och om igen. */
export function litentass(id: string) {
  const { skapa } = spelare(bana(id));
  const satt = [['lugna tryck', 4, false], ['otåliga tryck', 0.8, false], ['tryck på tryck', 4, true]] as const;
  test.each(satt.flatMap((q) => ([null, 0, 1] as const).map((d) => [q[0], d === null ? 'två spelare' : `datorn som hund ${d}`, q, d] as const)))(`${id}: på Liten tass går det med %s och %s`, async (_hur, _vilka, [, talamod, hamrar], dator) => {
    const v = await skapa(), k = ([0, 1] as const).map((i) => (i === dator ? new Kompis() : new Litentass(talamod, hamrar)));
    for (const i of [0, 1] as const) v.vaxla[i] = i !== dator;
    if (dator !== null) v.ensam = dator ? 0 : 1;
    for (let t = 0; t < 420 && !v.klar; t += INST.steg) v.steg(medan(v, k, dator));
    if (!v.klar) expect.fail(`De sitter fast vid ${plats(v)}.`);
  }, 240000);
}
/** Någon med Stor tass: inget sköts av sig själv. Den hoppar en liten stund efter att den ser att det behövs, eller när den inte kommer vidare, och styr i luften dit den vill landa. */
class Stortass {
  private k = new Kompis(true);
  private om = -1;
  private fore = [0, 0];
  private still = 0;
  private vy = 0;
  private mal: [number, number, number] | null = null;
  /** Skulle hunden ha hoppat av sig själv här, och vart? Svaret får inte ändra något i världen, för på Stor tass finns ingen hjälp att landa rätt. */
  private ser(v: Varld, i: 0 | 1, x: number, z: number) {
    const w = v as unknown as { autohopp(h: HundLage, i: number, dx: number, dz: number): 'hoppa' | 'stanna' | null; inre: { mal: [number, number, number] | null }[] }, { mal } = w.inre[i], svar = w.autohopp(v.hundar[i], i, x, z), dit = w.inre[i].mal;
    w.inre[i].mal = mal;
    return svar === 'hoppa' ? dit : null;
  }
  las(v: Varld, i: 0 | 1): Styrning {
    const s = this.k.las(v, i), h = v.hundar[i], l = Math.hypot(s.x, s.z);
    this.om--;
    this.still = l > 0.5 && Math.hypot(h.x - this.fore[0], h.z - this.fore[1]) < 0.02 && !h.fast ? this.still + 1 : 0;
    this.fore = [h.x, h.z];
    // Den som studsar eller kastas uppåt tittar efter på nytt.
    const nytt = h.paMarken || !!h.ombord || !!h.bubbla || h.vy > this.vy + 1;
    this.vy = h.paMarken ? 99 : h.vy;
    if (nytt) this.mal = this.om >= 0 ? this.mal : null;
    else if (this.mal) {
      const dx = this.mal[0] - h.x, dz = this.mal[2] - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 2.5) / d;
      return { ...s, x: dx * k, z: dz * k };
    }
    // Den som knuffar på något hoppar inte.
    if (s.hopp || h.bubbla || h.knuffar || l < 0.2) return s;
    if (this.om < 0) {
      const dit = !h.ombord && h.paMarken ? this.ser(v, i, s.x / l, s.z / l) : null;
      if (dit || this.still > 25) (this.om = 3), (this.mal = dit);
    }
    if (this.om) return s;
    this.still = 0;
    return { ...s, hopp: 1 };
  }
}
/** Hela kapitlet på Stor tass, där man hoppar själv: två spelare, eller en och datorn. */
export function stortass(id: string) {
  const { skapa } = spelare(bana(id));
  test.each([['två spelare', null], ['datorn som hund 0', 0], ['datorn som hund 1', 1]] as const)(`${id}: på Stor tass går det med egna hopp och %s`, async (_vilka, dator) => {
    const v = await skapa(), k = ([0, 1] as const).map((i) => (i === dator ? new Kompis() : new Stortass()));
    for (const i of [0, 1] as const) v.auto[i] = i === dator;
    if (dator !== null) v.ensam = dator ? 0 : 1;
    for (let t = 0; t < 420 && !v.klar; t += INST.steg) v.steg(medan(v, k, dator));
    if (!v.klar) expect.fail(`De sitter fast vid ${plats(v)}.`);
  }, 240000);
}
/** Vad båda gör just nu. Den som spelar med datorn och inte har något att göra går vidare framåt på egen hand. */
function medan(v: Varld, k: { las(v: Varld, i: 0 | 1): Styrning }[], dator: 0 | 1 | null): [Styrning, Styrning] {
  const m = v.moment(), las = ([0, 1] as const).map((i) => k[i].las(v, i));
  if (dator !== null && m) {
    const i = dator ? 0 : 1, h = v.hundar[i];
    if (!las[i].x && !las[i].z && !las[i].formaga && !las[i].hallerFormaga && !h.ombord && !h.fast && h.z > m.z + 6) las[i] = { ...las[i], z: -1, x: Math.max(-1, Math.min(1, -h.x * 0.4)) };
  }
  return [las[0], las[1]];
}
/** Allt på en gång, för `npm run slump`. */
export function slumpa(id: string, fron = [1, 2, 3, 4, 5, 6]) {
  kaos(id, fron);
  kaos(id, fron.slice(0, 3).map((f) => f + 10), 0);
  kaos(id, fron.slice(0, 3).map((f) => f + 10), 1);
  klattring(id, fron.slice(0, 4));
  slarv(id, fron);
  litentass(id);
  stortass(id);
}
