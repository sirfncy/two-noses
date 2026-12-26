import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage } from '../varld';
import { avst, DT, HUND, klam, lugnet, type Del, type I, type P2, type Rum, type Glid } from './grund';

const T = INST.kontor.papegoja;
/** Glasväggen tvärs över salen, med dörren långt till höger, och den stora glasdörren längst bort. Framför den står en sluss: en låda av glas med en dörr i varje ände. */
export const GLAS = { z: -59, x: 8.5, b: 5 } as const, GLASDORR = { z: -82, bredd: 6 } as const, SLUSS = { b: 6, z0: -75.4, z1: GLASDORR.z, x: 1.4, dorr: 3.2 } as const;
/** Rabatterna med höga blad på båda sidor om slussen. Där går ingen in. */
export const RABATTER = [{ x0: -14, x1: -3.3, z0: -76.4, z1: -81.75 }, { x0: 3.3, x1: 14, z0: -70.15, z1: -81.75 }] as const;
/** Buren på sin pelare i kanten av den högra rabatten. `y` är burens golv. */
export const BUREN = { x: 7.6, z: -71.45, y: 1.7, r: 1.35, h: 3.1 } as const;
/** Lurarna som lyssnar, en i varje rum. Glaset är så tjockt att bara luren i samma rum hör en hund. Ett rör går därifrån till dörren och vidare till papegojan. */
export const LURAR = [{ x: -11.6, z: -50.5, rum: 0 }, { x: -11.6, z: -60.8, rum: 1 }, { x: -5.4, z: -84.9, rum: 3 }] as const;
/** Där den lilla ställer sig när han skäller. */
export const LURPLATS: readonly P2[] = [[-9.3, -51.6], [-9.3, -62.4], [-3.7, -86]];
/** Duken har ett rep till varje rum, med en knopp att hålla i. Repen går längs golvet till burens fot. */
export const DUKEN = [{ x: 2.6, z: -54.4 }, { x: 5.4, z: -66.9 }, { x: 6, z: -85.2 }] as const;
/** Där den stora står när hon håller i repet, och där hon väntar utanför slussen. */
export const DRAPLATS: readonly P2[] = [[4.6, -53.6], [3.7, -68.3], [7, -87]], SLUSSPLATS: P2 = [SLUSS.x, SLUSS.z0 + 1.6];

/** En skjutdörr av glas. Den stänger aldrig om någon, utan puttar undan den som står i öppningen och väntar vid `vantar` så länge. En dörr i två halvor kan komma längre än en hel. */
export class Skjutdorr {
  glipa: number;
  private form;
  constructor(private r: Rum, readonly x: number, readonly z: number, readonly b: number, public oppen: boolean, private vantar = 0.6) {
    this.glipa = +oppen;
    this.form = (r.bygg as Byggare).block({ x, topp: 5, z, b, h: 5.5, d: 0.4, typ: 'osynlig' }).form;
    this.form.setEnabled(!oppen);
  }
  steg() {
    const { v, bygg } = this.r;
    let fri = true;
    if (!this.oppen && this.glipa > 0) for (const i of HUND) {
      const h = v.hundar[i], dz = h.z - this.z, ut = v.typer[i].kropp.radie + 0.3;
      if (Math.abs(dz) >= ut || Math.abs(h.x - this.x) > this.b / 2 + 0.3 || h.y > 3) continue;
      fri = false;
      bygg.skjuts(i, 0, (dz > 0 ? 1 : -1) * T.putt);
    }
    this.glipa = klam(this.glipa + (this.oppen ? DT / T.dorr[0] : fri || this.glipa > this.vantar ? -DT / T.dorr[1] : 0), 0, 1);
    const stangd = this.glipa < 0.55 && (fri || this.oppen);
    if (this.form.isEnabled() !== stangd) this.form.setEnabled(stangd);
  }
}

/**
 * Papegojan i receptionen. Dörrarna lyssnar på röst: ett skall i luren öppnar, och nästa skall stänger.
 * Men luren hörs ända till papegojan, och den härmar allt den hör en stund efter. Den stora kan dra en duk över buren med svansen. Då somnar den, och släpper hon säger den direkt det sista den hörde i drömmen.
 * Först är den i vägen: den stänger glasväggens dörr igen. Sedan är den precis vad de behöver. Slussen har en dörr i varje ände och bara den ena är öppen, så den som är där inne behöver ett skall till.
 */
export class Papegojan implements Del {
  /** 0: glasväggen. 1: slussen. 2: båda är igenom, och allt står öppet. */
  del: 0 | 1 | 2 = 0;
  /** Glasväggens dörr, slussens yttre och slussens inre. */
  readonly dorrar: readonly [Skjutdorr, Skjutdorr, Skjutdorr];
  /** Hur långt duken är neddragen, om papegojan sover, och om den har hört ett skall i sömnen. */
  duk = 0;
  sover = false;
  minns = false;
  /** Sekunder kvar till varje skall den ska härma. */
  readonly ko: number[] = [];
  /** Sekunder sedan den skällde, sedan den tittade till på någon, och sedan varje lur hörde något. */
  sagt = 99;
  tittar = 99;
  readonly horde: [number, number, number] = [99, 99, 99];
  /** Repet den stora drar i, eller −1. */
  drar = -1;
  /** Så många gånger papegojan har stängt framför nosen på dem. */
  storde = 0;
  /** Skall på väg genom rören till dörren. */
  private pavag: { t: number; fagel: boolean }[] = [];
  private vantar = 0;

  constructor(private r: Rum) {
    const klar = r.bygg.lost('glasdorrarna');
    if (klar) this.del = 2;
    this.dorrar = [new Skjutdorr(r, GLAS.x, GLAS.z, GLAS.b, klar), new Skjutdorr(r, SLUSS.x, SLUSS.z0, SLUSS.dorr, klar, 0.92), new Skjutdorr(r, 0, GLASDORR.z, GLASDORR.bredd, true)];
  }
  get klar() { return this.del === 2; }
  /** Var en hund är: 0 utanför glasväggen, 1 hos papegojan, 2 i slussen och 3 framme. */
  rum(h: { x: number; z: number }): 0 | 1 | 2 | 3 { return h.z < SLUSS.z1 ? 3 : h.z < SLUSS.z0 && Math.abs(h.x) < SLUSS.b / 2 + 0.2 ? 2 : h.z < GLAS.z ? 1 : 0; }
  /** Vad som är att göra nu: luren som den lilla ska skälla i, och repet som den stora ska hålla i. −1 är inget. */
  get luren() {
    const l = this.rum(this.r.v.hundar[this.r.liten]), s = this.rum(this.r.v.hundar[this.r.stor]);
    return this.del === 2 || l === 2 ? -1 : l === 3 ? (s < 3 ? 2 : -1) : this.del === 0 ? l : 1;
  }
  get repet() {
    const l = this.rum(this.r.v.hundar[this.r.liten]), s = this.rum(this.r.v.hundar[this.r.stor]);
    return this.del === 2 || s === 2 || l >= 2 || (this.del === 0 && s < l) ? -1 : s === 3 ? 2 : this.del === 0 ? s : 1;
  }
  glider(): Glid[] { return [[this, ['glipa', 'duk']], ...this.dorrar.map((q): Glid => [q, ['glipa']])]; }
  grepp() { return this.del === 2 ? [] : DUKEN.map((q, n) => ({ id: `duken${n}`, x: q.x, z: q.z, r: -3.2 })); }

  formaga(h: HundLage, i: I, vad: 'skall' | 'klibb') {
    if (vad !== 'skall' || i !== this.r.liten || h.z > -46.5 || h.z < -92) return;
    const rum = this.rum(h), n = LURAR.findIndex((q) => q.rum === rum && avst(h, q.x, q.z) < INST.forma.radie);
    this.tittar = 0;
    if (n < 0) return;
    this.horde[n] = 0;
    this.r.bygg.hand('kontor:luren', LURAR[n].x, 1.6, LURAR[n].z, i, n);
    if (this.del < 2) this.pavag.push({ t: T.ror, fagel: false });
    if (this.sover) this.minns = true;
    // Varje skall härmas, annars skulle en ensam hund kunna skälla så många gånger att dörren blir stående öppen.
    else this.ko.push(T.eko);
  }
  /** Ett skall har kommit fram genom rören. */
  private svarar(fagel: boolean) {
    const [glas, yttre, inre] = this.dorrar, { v, bygg, liten } = this.r;
    if (this.del === 0) {
      glas.oppen = !glas.oppen;
      if (fagel && !glas.oppen && this.rum(v.hundar[liten]) === 0) this.storde++;
      bygg.hand(glas.oppen ? 'kontor:skjuts' : 'kontor:stangs', glas.x, 1.5, glas.z, undefined, 0);
    } else if (this.del === 1) {
      inre.oppen = yttre.oppen;
      yttre.oppen = !yttre.oppen;
      if (fagel && !yttre.oppen && v.hundar.every((h) => this.rum(h) !== 2)) this.storde++;
      const d = yttre.oppen ? yttre : inre;
      bygg.hand('kontor:skjuts', d.x, 1.5, d.z, undefined, yttre.oppen ? 1 : 2);
    }
  }

  steg() {
    const { v, bygg, stor } = this.r, forr = this.drar;
    if (!v.hundar.some((h) => h.z < -44 && h.z > -104)) return;
    this.sagt += DT;
    this.tittar += DT;
    for (const n of [0, 1, 2]) this.horde[n] += DT;
    const fast = v.hundar[stor].fast;
    this.drar = fast.startsWith('duken') ? +fast[5] : -1;
    if (this.drar >= 0 && forr < 0) bygg.hand('kontor:duk', BUREN.x, BUREN.y + 2, BUREN.z, stor);
    if (this.drar < 0 && forr >= 0) bygg.hand('kontor:dukav', BUREN.x, BUREN.y + 1, BUREN.z, stor);
    this.duk = klam(this.duk + (this.drar >= 0 ? DT / T.duk[0] : -DT / T.duk[1]), 0, 1);
    if (!this.sover && this.duk > 0.95) {
      // Den somnar mitt i meningen, och minns vad den skulle säga.
      this.sover = true;
      if (this.ko.length) (this.minns = true), (this.ko.length = 0);
      bygg.hand('kontor:blundar', BUREN.x, BUREN.y + 1.4, BUREN.z);
    } else if (this.sover && this.duk < 0.85) {
      this.sover = false;
      // Går det för fort för dem gäspar den en stund först.
      if (this.minns) this.ko.push(T.vaknar * lugnet(this.storde, T.gaspar));
      this.minns = false;
    }
    for (let i = 0; i < this.ko.length; i++) this.ko[i] -= DT;
    if (this.ko[0] <= 0) {
      this.ko.shift();
      this.sagt = 0;
      bygg.hand('kontor:papegoja', BUREN.x, BUREN.y + 1.6, BUREN.z);
      if (this.del < 2) this.pavag.push({ t: T.ror, fagel: true });
    }
    for (const q of this.pavag) q.t -= DT;
    while (this.pavag[0]?.t <= 0) this.svarar(this.pavag.shift()!.fagel);
    this.dorrar.forEach((d) => d.steg());
    if (this.del === 0 && v.hundar.every((h) => h.z < GLAS.z - 0.8)) this.vidare(1);
    else if (this.del === 1 && v.hundar.every((h) => h.z < GLASDORR.z - 0.8)) {
      this.vidare(2);
      // Ett sista skall som hejdå.
      this.ko.push(0.7);
      bygg.hand('kontor:glasdorr', 0, 2, GLASDORR.z);
    }
  }
  private vidare(del: 1 | 2) {
    this.del = del;
    this.ko.length = this.pavag.length = 0;
    this.minns = false;
    if (del === 1) this.dorrar[0].oppen = true;
    else this.dorrar.forEach((d) => (d.oppen = true));
    this.r.bygg.framsteg();
  }
  losta() { return this.del === 2 ? ['glasdorrarna'] : []; }
  /** Har den stora gått före genom slussen är dörren bakom henne stängd, och repet där framme är för långt från luren som vännen skäller i. Då hämtas hon till honom. */
  fel(i: I): boolean {
    const { v, liten, stor } = this.r, rs = this.rum(v.hundar[stor]);
    return i === stor && this.del === 1 && this.drar < 0 && this.rum(v.hundar[liten]) < 2 && (rs === 3 || (rs === 2 && !this.dorrar[1].oppen));
  }
  /** Har någon klättrat upp i en rabatt när vännen redan är vid dammen hämtar en bubbla den till andra sidan av dörren. */
  utanfor(_: I, p: { x: number; y: number; z: number }): [number, number, number] | null {
    const uppe = this.del === 2 && p.y > 1.8 && RABATTER.some((q) => p.x > q.x0 - 0.2 && p.x < q.x1 + 0.2 && p.z < q.z0 + 0.2 && p.z > q.z1 - 0.2);
    return uppe && this.r.v.hundar.some((h) => h.z < GLASDORR.z - 0.8) ? [0.9, 0, GLASDORR.z - 1.5] : null;
  }

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    const { v, liten, stor } = this.r, L = v.hundar[liten], S = v.hundar[stor], rl = this.rum(L), rs = this.rum(S), [glas, yttre, inre] = this.dorrar;
    if (this.del === 2) return null;
    // Den som spelar ska först få se vad papegojan hittar på. Så länge står datorns hund bara bredvid repet.
    const visa = v.ensam === liten && this.del === 0 && !this.storde && this.vantar < 9;
    const drag = (n: number): Mal => ({ x: DRAPLATS[n][0], z: DRAPLATS[n][1], nara: 0.4, gor: visa ? undefined : 'hall' }), in_: Mal = { x: i === stor ? 0.9 : -0.9, z: SLUSS.z1 + 1.5, nara: 0.3 }, ut: Mal = { x: i === stor ? 2 : -2.6, z: GLASDORR.z - 2.6, nara: 0.4 };
    if (i === stor) {
      if (this.del === 0 && rs === 0) {
        // Hon håller duken tills han är framme vid dörren, och springer sedan själv.
        if (glas.oppen && (rl > 0 || avst(L, GLAS.x, GLAS.z) < 2.4)) return { x: GLAS.x - 0.6, z: GLAS.z - 1.6, nara: 0.4 };
        return rl > 0 ? { x: GLAS.x - 0.6, z: GLAS.z + 1.3, nara: 0.3 } : drag(0);
      }
      if (rs === 3) return rl < 2 ? drag(2) : { x: DRAPLATS[2][0], z: DRAPLATS[2][1] };
      if (rs === 2) return inre.oppen ? ut : in_;
      if (rl < 2) return drag(1);
      return rl === 3 && yttre.oppen && yttre.glipa > 0.5 ? in_ : { x: SLUSSPLATS[0], z: SLUSSPLATS[1], nara: 0.4 };
    }
    if (rl === 3) return { x: LURPLATS[2][0], z: LURPLATS[2][1], nara: 0.5 };
    if (rl === 2) return inre.oppen ? ut : in_;
    if (this.del === 0 && rl === 0) return glas.oppen ? { x: GLAS.x, z: GLAS.z - 2, nara: 0.4 } : { x: LURPLATS[0][0], z: LURPLATS[0][1], nara: 0.5 };
    return this.del === 1 && yttre.oppen ? in_ : { x: LURPLATS[1][0], z: LURPLATS[1][1], nara: 0.5 };
  }
  /** Den lilla skäller när vännen är redo: när duken är på, eller när hon står vid dörren och bara behöver en stund. */
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten, stor } = this.r, h = v.hundar[i], S = v.hundar[stor], [glas, yttre] = this.dorrar, n = this.luren;
    if (i === (v.ensam === liten ? stor : liten)) this.vantar += DT;
    if (i !== liten || n < 0 || this.vantar < 1 || this.ko.length || this.pavag.length || avst(h, ...LURPLATS[n]) > 0.7) return null;
    const [x, z] = this.del === 0 ? [GLAS.x - 0.6, GLAS.z + 1.3] : SLUSSPLATS, rl = this.rum(h);
    // Spelar någon den stora visar han först vad som händer utan duken.
    const visar = v.ensam === stor && this.del === 0 && rl === 0 && !this.storde && this.drar < 0 && this.vantar > 2 && avst(S, h.x, h.z) < 17;
    // Har dörren stängts igen medan den sover räcker det med ett skall till, även om den redan har något att säga när den vaknar.
    const redo = this.sover || visar || (avst(S, x, z) < 1.8 && this.rum(S) !== rl);
    if ((this.del === 0 ? glas : yttre).oppen || !redo) return null;
    this.vantar = 0;
    s.formaga = 1;
    return s;
  }
}
