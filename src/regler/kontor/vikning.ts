import { stjarnsmall } from '../samspel';
import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import type { Flakten } from './flakten';
import { avst, DT, HUND, Ihop, klam, mjuk, PI, vrid, type Del, type I, type P2, type Rum, type Glid } from './grund';

const V = INST.kontor.vika;
/** Skrivarens största ark, med barnets teckning av ett flygplan. Det har suttit fastsuget på fläktens baksida. Nosen pekar bort från fläkten, ut mot den stora hallen. */
export const ARKET = { x: 0, z: -224.4, b: 6.4, d: 7.6 } as const;
/** Nosen, längst fram på arket, och halva bredden. Hörnen viks in mot mitten, så ett veck är lika långt på båda ledderna. */
export const NOS = ARKET.z - ARKET.d / 2, HALVA = ARKET.b / 2;
/** De två första vecken: var den lilla börjar och slutar, och var den stora sätter sig på arket. Det andra är tvärtom, så att de byter sida. */
export const VECK: readonly { fran: P2; till: P2; tynger: P2 }[] = [
  { fran: [-HALVA, NOS + HALVA], till: [0, NOS], tynger: [1.5, NOS + 5] },
  { fran: [0, NOS], till: [HALVA, NOS + HALVA], tynger: [-1.5, NOS + 5] },
];
/** Det tredje: var och en håller i sin vinge, från var sin sida. */
export const VINGE: { liten: P2; stor: P2 } = { liten: [-HALVA - 0.62, NOS + 5.4], stor: [HALVA + 0.78, NOS + 5.4] };
const LANGD = Math.hypot(HALVA, HALVA);

/**
 * Godisfabrikens och fjällets minne tillsammans: ett pappersflygplan som viks av ett jättestort ark.
 * Den stora är tung: hon sätter sig på pappret så att det ligger still. Den lilla är lätt och snabb: han springer längs strecket, så att vecket pressas.
 */
export class Vikningen implements Del {
  /** Planet är vikt. */
  klar: boolean;
  /** Sekunder sedan arket lossnade från fläkten. Efter `V.singlar` ligger det på golvet. */
  slappt = -1;
  /** Vecket som är på tur: 0 och 1 är hörnen och 2 vingarna. */
  nr = 0;
  /** Så långt är hörnen vikta, från 0 till 1, och så högt är vingarna lyfta. */
  readonly veck: [number, number] = [0, 0];
  vingar = 0;
  /** Den stora sitter på pappret. */
  tynger = false;
  /** Var och en håller i sin vinge. */
  readonly haller: [boolean, boolean] = [false, false];
  /** Så länge har den lilla på sig att springa, i sekunder. 0 när de inte har börjat. */
  kvar = 0;
  /** Sekunder sedan pappret fjädrade tillbaka, och sedan planet reste sig. */
  fladdrat = 99;
  rest = 0;
  readonly ihop = new Ihop();
  /** Så länge båda har stått på sina platser. */
  private redo = 0;
  constructor(private r: Rum, private flakt: Flakten) {
    this.klar = r.bygg.lost('vikningen');
    if (flakt.klar) this.slappt = 99;
    if (this.klar) (this.slappt = 99), (this.nr = 3), (this.rest = 99), (this.vingar = 1), this.veck.fill(1);
  }
  /** Ligger arket på golvet, så att det går att vika? */
  get ligger() { return !this.klar && this.slappt >= V.singlar; }
  private platsen(i: I): P2 {
    if (this.nr > 1) return i === this.r.liten ? VINGE.liten : VINGE.stor;
    return i === this.r.liten ? VECK[this.nr].fran : VECK[this.nr].tynger;
  }
  /** Står hunden på sin plats? */
  vid(i: I) {
    const h = this.r.v.hundar[i];
    return this.ligger && h.y < 0.5 && !h.ombord && avst(h, ...this.platsen(i)) < (this.nr > 1 ? 1.15 : 1.25);
  }
  /** Hur långt längs strecket hunden är, från 0 till 1, och hur långt ifrån det i meter. */
  private langs(h: { x: number; z: number }): [number, number] {
    const { fran: [ax, az], till: [bx, bz] } = VECK[this.nr], t = ((h.x - ax) * (bx - ax) + (h.z - az) * (bz - az)) / (LANGD * LANGD);
    return [t, Math.hypot(ax + (bx - ax) * klam(t, 0, 1) - h.x, az + (bz - az) * klam(t, 0, 1) - h.z)];
  }
  handling(_: HundLage, i: I) {
    if (!this.vid(i) || (this.nr === 0 && i === this.r.liten) || this.kvar > 0) return null;
    return { typ: 'egen' as const, id: this.nr > 1 ? 'vingen' : i === this.r.stor ? 'tynga' : 'pressa' };
  }
  gor(h: HundLage, i: I, id: string) {
    const { bygg } = this.r;
    if (id !== 'vingen' && id !== 'tynga' && id !== 'pressa') return;
    if (id === 'pressa') bygg.hand('kontor:tassen', h.x, 0.1, h.z, i);
    else if (id === 'vingen') bygg.hand('kontor:tar', h.x, 0.6, h.z, i);
    const lugn = Math.max(this.lugn, this.ihop.lugn);
    if (this.nr === 0 || !this.ihop.tryck(i)) return;
    // Båda i samma ögonblick: nu är pappret mjukt en liten stund.
    this.kvar = (this.nr === 1 ? V.loper : 9) * lugn;
    bygg.hand('kontor:nu', 0, 0.6, ARKET.z);
    stjarnsmall(this.r.v, bygg, this.ihop.isar, 0, 1.6, ARKET.z);
  }
  private lugn = 1;
  /** Den som sitter på pappret eller håller i en vinge står still så länge knappen är nere. */
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (!this.ligger || !h.paMarken || !s.hallerFormaga || !this.vid(i) || (this.nr < 2 && i === this.r.liten)) return false;
    this.r.bygg.knapp(i, s);
    // Hon tittar mot strecket, och vid vingarna har hon svansen mot sin och han nosen mot sin.
    const [px, pz] = this.platsen(i), mot = this.nr > 1 ? PI / 2 : Math.atan2((VECK[this.nr].fran[0] + VECK[this.nr].till[0]) / 2 - px, (VECK[this.nr].fran[1] + VECK[this.nr].till[1]) / 2 - pz);
    const k = Math.min(1, DT * 8), m = this.r.bygg.glid(i, (px - h.x) * k, 0, (pz - h.z) * k);
    h.x += m.x;
    h.z += m.z;
    Object.assign(h, { vx: 0, vz: 0, vy: 0, paMarken: true, knuffar: false, fast: this.nr > 1 && i === this.r.stor ? 'vingen' : '' });
    h.vinkel += vrid(h.vinkel, mot) * Math.min(1, DT * 9);
    return true;
  }
  steg(styr: readonly [Styrning, Styrning]) {
    const { v, bygg, liten, stor, bagar } = this.r, L = v.hundar[liten];
    if (this.klar) return void (this.rest += DT);
    if (this.slappt < 0) {
      // Fläkten suger inte längre, så arket släpper från den när den börjar rulla åt sidan.
      if (this.flakt.klar && this.flakt.av > V.slapper) (this.slappt = 0), bygg.hand('kontor:arket', ARKET.x, 2, ARKET.z + 3);
      return;
    }
    if ((this.slappt += DT) < V.singlar) return;
    this.fladdrat += DT;
    this.redo = this.vid(liten) && this.vid(stor) && !this.kvar ? this.redo + DT : 0;
    // En tryckte ensam: pappret reser sig och lägger sig igen.
    const ensam = this.ihop.steg();
    if (ensam !== null) (this.fladdrat = 0), bygg.hand('kontor:fladdrar', v.hundar[ensam].x, 0.4, v.hundar[ensam].z, ensam);
    for (const i of HUND) this.haller[i] = this.nr === 2 && styr[i].hallerFormaga && this.vid(i);
    if (this.nr === 2) return this.vingarna();
    const n = this.nr as 0 | 1, forr = this.veck[n], satt = this.tynger;
    this.tynger = styr[stor].hallerFormaga && this.vid(stor);
    if (this.tynger && !satt) bygg.hand('kontor:dunsar', v.hundar[stor].x, 0.1, v.hundar[stor].z, stor);
    if (n === 1 && this.kvar > 0) this.kvar = Math.max(0, this.kvar - DT);
    const mjukt = this.tynger && (n === 0 || this.kvar > 0);
    if (mjukt) {
      const [t, d] = this.langs(L);
      if (L.paMarken && d < V.vidd && t < forr + 0.45) this.veck[n] = Math.max(forr, klam(t + 0.05, 0, 1));
      if (this.veck[n] < 0.97) return;
      this.veck[n] = 1;
      this.nr++;
      this.kvar = this.redo = 0;
      this.lugn = 1;
      this.tynger = false;
      bygg.hand('kontor:vecket', VECK[n].till[0], 0.3, VECK[n].till[1], liten, n);
      bygg.framsteg();
      return;
    }
    // Ingen håller emot, eller så tog tiden slut: vecket fjädrar tillbaka och ger den lilla en knuff.
    this.kvar = 0;
    if (!forr) return;
    this.veck[n] = Math.max(0, forr - DT * V.fjadrar);
    if (this.fladdrat < 0.5) return;
    this.fladdrat = 0;
    if (n) (this.ihop.missar++), (this.lugn = this.ihop.lugn);
    bygg.hand('kontor:reserupp', L.x, 0.4, L.z, liten);
    if (this.langs(L)[1] < 1.5 && L.y < 0.5 && !bagar.pa[liten] && !L.ombord && n) bagar.starta(liten, [VECK[n].fran[0] - 0.3, 0, VECK[n].fran[1] + 0.7], 0.55, 0.9, { snurr: 1, vinkel: 0.8 });
  }
  /** Vingarna: båda måste ta i samtidigt och hålla kvar, annars faller de ner igen. */
  private vingarna() {
    const { bygg } = this.r, bada = this.haller[0] && this.haller[1] && this.kvar > 0;
    if (!bada) this.kvar = 0;
    const forr = this.vingar;
    this.vingar = klam(this.vingar + (bada ? DT / V.vingar : -DT * 2.4), 0, 1);
    if (!bada && forr > 0.3 && this.fladdrat > 0.6) (this.fladdrat = 0), bygg.hand('kontor:reserupp', 0, 0.8, ARKET.z);
    if (this.vingar < 1) return;
    this.klar = true;
    this.nr = 3;
    this.haller.fill(false);
    for (const h of this.r.v.hundar) h.fast = h.fast === 'vingen' ? '' : h.fast;
    bygg.hand('kontor:planet', ARKET.x, 1.2, ARKET.z);
    bygg.framsteg();
  }
  grepp() { return this.ligger && this.nr === 2 ? [{ id: 'vingen', x: HALVA - 0.3, z: VINGE.stor[1], r: -4 }] : []; }
  glider(): Glid[] { return [[this, ['vingar']], [this.veck, ['0', '1']]]; }
  losta() { return this.klar ? ['vikningen'] : []; }

  mal(i: I): Mal | null {
    if (this.klar) return null;
    const { liten, stor } = this.r, [x, z] = this.platsen(i);
    if (!this.ligger) return { x: i === liten ? -2.6 : 2.6, z: ARKET.z + 5.4, nara: 0.5 };
    if (this.nr > 1) return { x, z, nara: 0.25, gor: this.kvar > 0 ? 'hall' : undefined };
    if (i === stor) return { x, z, nara: 0.3, gor: this.nr === 0 || this.kvar > 0 ? 'hall' : undefined };
    // Han springer när pappret är mjukt, längs strecket hela vägen ut.
    const [tx, tz] = VECK[this.nr].till, springer = this.veck[this.nr] > 0 || this.kvar > 0;
    // Är han långt framför vecket följer det inte med honom. Då går han tillbaka till det först.
    const [fx, fz] = VECK[this.nr].fran, vid = this.veck[this.nr];
    if (springer && vid > 0 && this.langs(this.r.v.hundar[liten])[0] > vid + 0.4) return { x: fx + (tx - fx) * vid, z: fz + (tz - fz) * vid, nara: 0.12 };
    return springer ? { x: tx, z: tz, nara: 0.12 } : { x, z, nara: 0.25 };
  }
  /** Trycket som ska komma i samma ögonblick som vännens. Resten sköter den som vanligt, mot sitt mål. */
  kompis(i: I, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.ligger || this.nr === 0 || this.kvar > 0 || !this.vid(i)) return null;
    const h = this.r.v.hundar[i], [x, z] = this.platsen(i);
    if (avst(h, x, z) > 0.35) return null;
    if (this.ihop.dator(i, ledare, this.redo)) (s.formaga = 1), (s.hallerFormaga = true);
    else if (this.ihop.sedan[i] < 90) s.hallerFormaga = true;
    return s;
  }
}
/** Hur långt vecket har kommit där på strecket som ligger `s` in, från 0 till 1: bakom den lilla är det nervikt och framför honom ligger det kvar. */
export const vikt = (fram: number, s: number) => mjuk((fram * 1.3 - s) / 0.3);
