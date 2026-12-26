import { INST } from '../installningar';
import type { Block, Mal } from './bana';
import { RotportLage } from './labyrinten';
import { bort, ga, type H } from './skogsmorker';
import { Vagnat, type P2, type Sten } from './skogsvag';
import type { Styrning } from './styrning';
import type { Byggare } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Rotlabyrinten: en riktig liten labyrint mellan höga rötter, med tre återvändsgränder och två ställen där de öppnar för varandra.
 * 1. Den lilla kryper in genom hålet i roten och väcker blomman där inne, som öppnar för den stora.
 * 2. Den stora håller i roten så att porten längst bort lyfts. Den lilla springer igenom, går runt och väcker blomman som öppnar för den stora igen.
 * Inget rör sig av sig självt här, det sparas till den levande labyrinten längre fram.
 */
const L = INST.skog.labyrint;
export const TJOCKT = 0.8;
export interface Irrgang {
  /** Gångarnas kanter i sidled och på djupet. */
  x: readonly [number, number, number, number, number, number];
  r: readonly [number, number, number, number, number];
  vaggar: [P2, P2][];
  /** Väggen med hålet som bara den lilla kommer igenom. */
  hal: { x: number; z: number; b: number; fran: number; till: number };
  portar: Record<'forsta' | 'halls' | 'sista', Block>;
  klockor: { p: P2; sta: P2 }[];
  grepp: { id: string; x: number; z: number; r: number; mun: P2; sta: P2 };
  /** Där den stora och den lilla väntar framför var sin port, och platsen utanför. */
  vantar: [P2, P2];
  ute: P2;
  /** Vattnet bakom. */
  damm: Sten;
}
/** Väggarna slutar mitt i varandra. Låg två sidor i samma plan kunde en hund haka fast i skarven när den går längs dem. */
const vagg = ([[ax, az], [bx, bz]]: readonly [P2, P2]): Block => ({ x: (ax + bx) / 2, topp: 4, z: (az + bz) / 2, b: Math.abs(bx - ax) || TJOCKT, h: 4.4, d: Math.abs(bz - az) || TJOCKT, typ: 'osynlig' });

export class IrrgangLage {
  readonly port: Record<'forsta' | 'halls' | 'sista', RotportLage>;
  readonly vaggar: Block[];
  /** Balken över hålet. Under den får bara den lilla plats. */
  private readonly balk: Block;
  private readonly nat: [Vagnat, Vagnat];

  constructor(readonly d: Irrgang, private v: Varld, bygg: Byggare, private sk: H, private kl: H, private fast: () => Sten[]) {
    const { hal: q, r, x } = d;
    this.bygg = bygg;
    this.vaggar = [...d.vaggar, ...([[q.fran, q.z + q.b / 2], [q.z - q.b / 2, q.till]] as const).map(([a, b]): [P2, P2] => [[q.x, a], [q.x, b]])].map(vagg);
    this.balk = { x: q.x, topp: 4, z: q.z, b: TJOCKT - 0.2, h: 3, d: q.b, typ: 'osynlig' };
    for (const b of [...this.vaggar, this.balk]) bygg.block(b);
    this.port = { forsta: new RotportLage(d.portar.forsta, 'forsta', bygg), halls: new RotportLage(d.portar.halls, 'halls', bygg), sista: new RotportLage(d.portar.sista, 'sista', bygg) };
    // Den som börjar längre fram möter bara öppna portar om den går tillbaka.
    if (bygg.lost('stam2')) for (const p of Object.values(this.port)) p.satt();
    this.nat = ([sk, kl].sort() as H[]).map((i) => new Vagnat(-13.5, 13.5, r[0] + 4.4, r[4] - 11, () => [...this.fast(), d.damm, ...this.vaggar, ...(i === kl ? [this.balk] : []), ...Object.values(this.port).filter((p) => p.stangd).map((p) => p.block)], () => Object.values(this.port).map((p) => +p.stangd).join(''), i === kl ? 0.6 : 0.42)) as [Vagnat, Vagnat];
    this.x1 = x[5] + 0.6;
  }
  private bygg: Byggare;
  private x1: number;

  /** Är den mellan rötterna? */
  inne(h: { x: number; z: number }) {
    const { r } = this.d;
    return h.x < this.x1 && h.z < r[0] + 0.8 && h.z > r[4] - 0.6;
  }
  /** I rummet bakom hålet, där den stora aldrig får plats. */
  iHalet(h: { x: number; z: number }) {
    const { x, r } = this.d;
    return h.x > x[1] && h.x < x[2] && h.z < r[1] && h.z > r[2];
  }
  /** På andra sidan porten som den stora håller uppe. */
  bortom(h: { x: number; z: number }) {
    const { x, r } = this.d;
    return h.z < r[3] || (h.x < x[1] && h.z < r[2]);
  }
  /** Så här går den, runt rötterna. Den stora går aldrig genom hålet. */
  vag(i: H, mal: { x: number; z: number }): P2 | null {
    // Den som ska från ena sidan till den andra måste också gå igenom, även om den står utanför.
    const h = this.v.hundar[i], nat = this.nat[i], forbi = (q: { z: number }) => q.z < this.d.r[4] - 0.6;
    return (this.inne(h) || this.inne(mal) || forbi(h) !== forbi(mal)) && nat.inne(h.x, h.z) && nat.inne(mal.x, mal.z) ? nat.nasta(h.x, h.z, [mal.x, mal.z]) : null;
  }
  langd(i: H, mal: P2) {
    const h = this.v.hundar[i];
    return this.nat[i].langd(h.x, h.z, mal);
  }
  /** Greppet gör nytta mellan den första och den sista porten, och bara i gången där det sitter. */
  grepp() {
    const { grepp: q, r } = this.d, h = this.v.hundar[this.kl], p = this.port;
    return p.forsta.vaken && !p.sista.vaken && h.z < r[2] && h.z > r[3] && bort(h, q.x, q.z) < 4 ? [q] : [];
  }
  get drar() {
    return this.v.hundar[this.kl].fast === this.d.grepp.id;
  }
  /** Väntar blomman på ett skall? */
  vantar(n: number) {
    const p = this.port;
    return n ? p.forsta.vaken && !p.sista.vaken : !p.forsta.vaken;
  }
  skall(h: HundLage, i: H) {
    if (i !== this.sk) return;
    [this.port.forsta, this.port.sista].forEach((p, n) => {
      const { p: [x, z] } = this.d.klockor[n];
      if (!this.vantar(n) || bort(h, x, z) > L.hor || !(n ? this.bortom(h) : this.iHalet(h))) return;
      p.kvar = Infinity;
      this.bygg.framsteg();
      this.bygg.hand('skog:klocka', x, 1.2, z, i, n);
    });
  }
  /** Bubblan lämnar aldrig den stora i rummet bakom hålet, och ingen bakom en port som bara går att öppna från andra sidan. */
  utanfor(i: H, p: { x: number; z: number }): [number, number, number] | null {
    const { d, port: { forsta, sista } } = this, stor = i === this.kl, mal = !forsta.vaken ? d.vantar[0] : stor && !sista.vaken ? d.grepp.sta : null;
    if (!(stor && this.iHalet(p)) && !(mal && this.inne(p) && this.nat[i].langd(p.x, p.z, mal) === null)) return null;
    // Står båda vid en jordhög får de gräva klart först.
    if (this.v.jord.some((q) => !q.klar && this.v.hundar.every((h) => Math.hypot(h.x - q.x, h.z - q.z) < 3))) return null;
    const [x, z] = mal ?? d.vantar[0];
    return [x, 0, z];
  }
  steg() {
    const { v, bygg, port: p } = this;
    p.forsta.steg(v, bygg, false);
    p.halls.steg(v, bygg, this.drar);
    p.sista.steg(v, bygg, false);
  }

  // ---------- Datorns hund ----------
  mal(i: H): Mal {
    const { d, port: p, v } = this, h = v.hundar[i], liten = i === this.sk, till = ([x, z]: P2, gor?: Mal['gor'], nara = 0.4): Mal => ({ x, z, nara, gor });
    if (p.sista.vaken) return till([d.ute[0] + (liten ? -0.8 : 0.8), d.ute[1]], undefined, 0.6);
    if (!p.forsta.vaken) return liten ? till(d.klockor[0].sta, 'skall') : till(d.vantar[0]);
    if (!liten) return till(d.grepp.sta, 'hall');
    return this.bortom(h) ? till(d.klockor[1].sta, 'skall') : p.halls.oppen > 0.6 ? till(d.klockor[1].sta) : till(d.vantar[1]);
  }
  /** Med en spelare följer datorns hund efter i gångarna, och gör sin del först när spelaren är nära sin. Har de letat länge går den före. */
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const { v } = this, h = v.hundar[i], n = (i ? 0 : 1) as H, van = v.hundar[n];
    if (ledare || !this.inne(h) || !this.inne(van) || h.fast || v.utanFramsteg > 16) return null;
    const { x, z } = this.mal(n), kvar = this.langd(n, [x, z]);
    if (kvar === null || kvar < 6) return null;
    return this.langd(i, [van.x, van.z]) === null ? s : ga(v, i, this.nat[i], { x: van.x, z: van.z, nara: 2.2 }, s);
  }
}
