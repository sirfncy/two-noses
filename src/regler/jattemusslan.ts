import { INST } from '../installningar';
import { stenplats } from './korken';
import type { Revet } from './revet';
import { sjunkfart, type H2, type Handtag, type Krok } from './simning';
import type { HundLage } from './varld';

const DT = INST.steg, P = INST.hav.pussel;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };

/** Jättemusslan med ett guldben, järnringen bredvid den och svampen som blåser stora bubblor. */
export interface Musselplats { x: number; z: number; r: number; ben: number; ring: { x: number; z: number }; svamp: { x: number; z: number; h: number } }

/**
 * Jättemusslan sover med munnen stängd. Slangen ligger under läppen: den stora håller i ena änden, och den lilla är så lätt att en bubbla bär upp den i andra änden.
 * Då dras locket upp. Släpper den stora glider slangen bara igenom.
 */
export class Jattemussla {
  readonly krok: Krok;
  oppen = 0;
  /** Bubblan: så länge har den vuxit eller stigit, var den är och om den lilla sitter i den. */
  tid = 0;
  lage: 'vaxer' | 'stiger' | 'borta' = 'vaxer';
  y: number;
  bar = false;
  private topp = 0;
  constructor(readonly p: Musselplats, private r: Revet) {
    this.krok = { id: 'jattemusslan', x: p.x, z: p.z + p.r * 0.72, y: [0.2, 1.9], kant: true, fram: 2, r: 0.5, langre: 1.7, kan: () => !this.tom };
    this.y = p.svamp.h;
    r.bygg.rund(p.x, 1.35, p.z, p.r, 1.6, true);
    r.bygg.rund(p.svamp.x, p.svamp.h, p.svamp.z, 0.42, p.svamp.h + 0.4, true);
    const [sx, sz] = stenplats(p.ring, p);
    r.bygg.rund(sx, 0.7, sz, 0.5, 1, true);
    r.simning.vatten.push((h, i) => this.bubblan(h, i));
  }
  get tom() {
    return this.r.v.ben.has(this.p.ben);
  }
  get haller() {
    const { v } = this.r;
    return v.hundar[v.med('klibb')].fast === 'jattemusslan';
  }
  /** Hur stor bubblan är just nu. */
  get stor() {
    return this.lage === 'vaxer' ? mjuk(this.tid / P.bubblaVaxer) : this.lage === 'stiger' ? 1 : 0;
  }
  grepp(): Handtag[] {
    return this.tom ? [] : [{ id: 'jattemusslan', x: this.p.ring.x, z: this.p.ring.z, r: P.nara, y: 0 }];
  }
  /** Bubblan håller den lilla i mitten och bär den uppåt. */
  bubblan(h: HundLage, i: H2): [number, number, number] | null {
    if (!this.bar || this.r.v.typer[i].storlek !== 'liten') return null;
    return [(this.p.svamp.x - h.x) * 11, (this.y - 0.45 - h.y) * 9 + sjunkfart(h.vy), (this.p.svamp.z - h.z) * 11];
  }
  private spricker() {
    // Den låter bara när någon är i närheten.
    if (this.r.v.hundar.some((h) => Math.hypot(h.x - this.p.svamp.x, h.z - this.p.svamp.z) < 11)) this.r.bygg.hand('hav:spricker', this.p.svamp.x, this.y, this.p.svamp.z);
    this.lage = 'borta';
    this.tid = 0;
    this.bar = false;
  }
  steg() {
    const { v, bygg, simning: s } = this.r, { svamp } = this.p, liten = v.hundar[v.med('skall')], stor = v.hundar[v.med('klibb')], vid = (h: HundLage, rad: number) => Math.hypot(h.x - svamp.x, h.z - svamp.z) < rad && Math.abs(h.y + 0.45 - this.y) < 1.1;
    this.tid += DT;
    if (this.lage === 'borta') { if (this.tid > P.bubblaVila) (this.lage = 'vaxer'), (this.tid = 0), (this.y = svamp.h); }
    else if (this.lage === 'vaxer') {
      this.y = svamp.h + 0.55 * this.stor;
      if (this.tid >= P.bubblaVaxer) (this.lage = 'stiger'), (this.tid = 0), (this.topp = 0);
    } else {
      // Slangen håller emot: när den är spänd stannar bubblan och drar allt vad den orkar.
      const spand = this.bar && s.krok === this.krok && this.haller ? klam((s.spand - 0.55) / 0.5) : 0;
      this.y += P.bubblaFart * (1 - spand) * DT;
      this.topp += DT;
      // En bubbla orkar inte med den stora: då spricker den.
      if (vid(stor, 0.9) || this.y > P.bubblaTopp || (this.oppen >= 1 && this.topp > 0.6)) this.spricker();
    }
    if (this.lage !== 'borta' && !this.bar && this.stor > 0.75 && !this.tom && vid(liten, 0.95)) (this.bar = true), bygg.hand('hav:lyfter', svamp.x, this.y, svamp.z), bygg.framsteg();
    const drar = this.bar && this.haller && s.krok === this.krok ? klam((liten.y - 1.3) / 1.3) : 0;
    this.oppen += klam(drar - this.oppen, -1.6 * DT, DT / P.musslaTid);
    if (this.oppen < 0.98 || this.tom) return;
    v.ben.add(this.p.ben);
    bygg.hand('ben', this.p.x, 1.4, this.p.z + 0.6);
    bygg.framsteg();
  }
}
