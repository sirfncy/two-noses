import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { DT, HUND, klam, type Del, type I, type Lada, type Rum } from './grund';
import { Garnet } from './garnet';
import { CHEFEN, HORNEN, Kattkropp, PEKAREN, UTGANG, type Omgang } from './kattkropp';
import { Laserpekaren, YR } from './laserpekaren';
import { Tassarna } from './tassarna';

const K = INST.kontor.katten;
/** Han vaknar när båda har kommit så här långt in i rummet. */
export const VACKER = CHEFEN.z0 - 8.2;

/**
 * Kung Katt, spelets slutboss. En jättestor, tjock katt med en krona som är för liten och klämmer. Hundarna slår honom aldrig, de får av honom kronan.
 * Tre omgångar: tassarna, garnet och laserpekaren. För varje omgång lossnar kronan lite. Missar man börjar bara den omgången om, och för varje miss blir han lugnare.
 */
export class KungKatt implements Del {
  readonly kropp: Kattkropp;
  readonly tassar: Tassarna;
  readonly garn: Garnet;
  readonly laser: Laserpekaren;
  /** 0 sover, 1–3 omgångarna, 4 kronan är av, 5 dörren är öppen. */
  del = 0;
  /** Sekunder sedan delen började. */
  sedan = 0;
  constructor(private r: Rum) {
    const k = (this.kropp = new Kattkropp(r));
    this.tassar = new Tassarna(k);
    this.garn = new Garnet(k);
    this.laser = new Laserpekaren(k);
    r.bygg.block({ x: PEKAREN.x, topp: PEKAREN.topp, z: PEKAREN.z, b: PEKAREN.b, h: PEKAREN.topp, d: PEKAREN.d, typ: 'osynlig' });
    for (const q of [HORNEN.klos, HORNEN.korg]) r.bygg.block({ x: q.x, topp: q.h, z: q.z, b: q.b, h: q.h, d: q.d, typ: 'osynlig' });
  }
  /** Omgången som pågår, om det gör det. */
  get nu(): Omgang | null { return [null, this.tassar, this.garn, this.laser][this.del] ?? null; }
  get klar() { return this.del >= 5; }
  private vidare() { (this.del++), (this.sedan = 0); }

  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg } = this.r, k = this.kropp;
    if (!this.del && HUND.some((i) => v.hundar[i].z > CHEFEN.z0)) return;
    this.sedan += DT;
    k.steg();
    if (this.del === 0) return this.sover();
    const q = this.nu;
    if (q) {
      q.steg(styr);
      if (!q.klar) return;
      k.krona = this.del;
      k.missar = 0;
      bygg.hand('kontor:spannet', k.x, 8, k.z, undefined, this.del);
      this.vidare();
      if (this.del === 4) this.kronanAv();
      return;
    }
    if (this.del === 4) this.slutet();
  }
  private sover() {
    const { v, bygg } = this.r, k = this.kropp;
    if (k.lage === 'sover') {
      this.sedan = 0;
      if (!HUND.every((i) => v.hundar[i].z < VACKER)) return;
      k.byt('vaknar');
      bygg.hand('kontor:kattvaknar', k.x, 5, k.z);
      return bygg.framsteg();
    }
    const h = v.hundar[Math.floor(k.tid / 0.7) % 2];
    k.blick = [h.x, 0.5, h.z];
    if (k.tid < K.vaknar) return;
    k.byt('sitter');
    this.vidare();
  }
  /** Kronan flyger av i en hög båge. Båda dråsar på rumpan. */
  private kronanAv() {
    const { bygg } = this.r, k = this.kropp;
    k.byt('suckar');
    bygg.hand('kontor:kronan', k.x, 3, k.z + 5);
    for (const i of HUND) k.knuff(i, k.x, k.z + 4, 2.6);
  }
  /** Han suckar av lättnad, reser sig och puttar upp dörren med tassen. Under tiden landar kronan på den storas huvud. */
  private slutet() {
    const { v, bygg, stor } = this.r, k = this.kropp, S = v.hundar[stor], t = this.sedan, L = K.slut;
    k.blick = t < L.landar ? [k.x, 9, k.z + 6] : [S.x, 1.4, S.z];
    if (t - DT < L.landar && t >= L.landar) bygg.hand('kontor:kronanpa', S.x, S.y + 1.5, S.z, stor);
    if (t - DT < L.reser && t >= L.reser) k.byt('puttar'), bygg.hand('kontor:kattspinner', k.x, 3, k.z);
    // Åt sidan, så att vägen till dörren blir fri.
    const f = klam((t - L.reser) / L.gar, 0, 1), m = f * f * (3 - 2 * f);
    if (t >= L.reser) (k.x = 6.4 * m), (k.z = YR.z - 12.6 * m), (k.y = 0);
    if (t < L.oppnar) return;
    this.vidare();
    v.klar = true;
    bygg.hand('kontor:dorroppen', UTGANG.x, 3, UTGANG.z);
  }

  // ---------- Hundarna ----------
  styr(h: HundLage, i: I, s: Styrning) { return this.kropp.liggande(h, i) || (this.nu?.styr?.(h, i, s) ?? false); }
  handling(h: HundLage, i: I) { return this.nu?.handling?.(h, i) ?? null; }
  gor(h: HundLage, i: I, id: string) { this.nu?.gor?.(h, i, id); }
  grepp() { return this.nu?.grepp?.() ?? []; }
  /** Allt på honom och runt honom som bilden ritar rakt av. Tiderna är inte med, för de börjar om. */
  glider(): [sak: object, tal: string[]][] {
    const { kropp: k, tassar: t, garn: g, laser: l } = this;
    if (!this.del) return [];
    return [[k, ['x', 'y', 'z', 'vinkel']], [k.stol, ['x', 'z', 'vinkel', 'spand']], ...k.tassar.map((q): [object, string[]] => [q, ['x', 'z']]), [t.skugga, ['x', 'z']], [t.arm, ['s', 'y']],
      ...g.bollar.map((q): [object, string[]] => [q, ['x', 'z', 'rullat']]), [g.ande, ['x', 'z']], [g.nystan, ['x', 'z']], [g, ['svans', 'summa']], [g.tramp, ['x', 'z']], [l.prick, ['x', 'z']]];
  }
  hinder(): Lada[] {
    if (HUND.every((i) => this.r.v.hundar[i].z > CHEFEN.z0 + 2)) return [];
    return [PEKAREN, HORNEN.klos, HORNEN.korg].map(({ x, z, b, d }) => ({ x, z, b, d }));
  }
  runt(): [number, number, number][] { return HUND.every((i) => this.r.v.hundar[i].z > CHEFEN.z0 + 2) ? [] : this.kropp.rundlar(); }
  mal(i: I): Mal | null {
    const h = this.r.v.hundar[i];
    if (this.del === 0) return { x: i === this.r.stor ? 3 : -3, z: VACKER - 1.4, nara: 0.8 };
    return this.nu?.mal(i) ?? { x: h.x, z: h.z };
  }
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null { return this.kropp.ligger[i] > 0 ? s : this.nu?.kompis?.(i, s, ledare) ?? null; }
}
