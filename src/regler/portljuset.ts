import { INST } from '../installningar';
import type { Handtag, H2 } from './simning';
import type { Byggare } from './tillagg';
import type { Varld } from './varld';

const DT = 1 / 60, P = INST.hav.portljus;

/**
 * Pärlljuset som väcker porten. Den stora tar slangens kula med svansen och drar ner den, och då klättrar ljuset uppför bandet, pärla för pärla.
 * Den översta flammar upp en kort stund. Skäller den lilla just då far den pärlan in i porten, och bandet blir en pärla kortare. Skäller den för tidigt eller för sent slocknar allt och börjar om.
 * För varje miss flammar den längre, så att det till sist går för vem som helst.
 */
export class Portljuset {
  /** Så långt upp på bandet har ljuset kommit, i pärlor räknat. */
  ljus = 0;
  /** Så många pärlor är kvar på slangen. */
  kvar: number;
  /** Sekunder som den översta har flammat, och sekunder kvar tills ljuset börjar klättra igen. */
  topp = 0;
  vila = 0;
  missar = 0;
  /** Sekunder sedan den senaste for in i porten. */
  sedan = 99;
  /** Sekunder sedan varje pärla for in, eller -1 när den sitter på slangen. */
  readonly inne: number[];
  /** Hit har den stora dragit ner kulan. */
  readonly plats = { x: 0, y: 0, z: 0 };
  /** Är båda vid porten, och har hon sett alla pärlorna? Det säger `revet.ts`. */
  redo = false;

  constructor(private v: Varld, private bygg: Byggare, antal: number, klar: boolean) {
    this.kvar = klar ? 0 : antal;
    this.inne = Array.from({ length: antal }, () => (klar ? 99 : -1));
  }
  private get stor() { return this.v.med('klibb') as H2; }
  get haller() { return this.v.hundar[this.stor].fast === 'parlband'; }
  /** Alla pärlor har landat i porten. */
  get klar() { return !this.kvar && this.sedan >= P.flyger; }
  /** Flammar den översta pärlan just nu? */
  get flammar() { return this.kvar > 0 && this.redo && this.haller && this.ljus >= this.kvar; }
  get fonster() { return P.fonster + P.mer * this.missar; }

  steg() {
    this.sedan += DT;
    this.inne.forEach((t, i) => { if (t >= 0) this.inne[i] = t + DT; });
    this.vila = Math.max(0, this.vila - DT);
    if (!this.kvar) return;
    if (!this.redo || !this.haller || this.vila > 0) {
      this.ljus = Math.max(0, this.ljus - DT / P.slocknar);
      this.topp = 0;
      return;
    }
    const fore = Math.floor(this.ljus + 1e-6);
    this.ljus = Math.min(this.kvar, this.ljus + DT / P.steg[this.kvar - 1]);
    if (this.ljus > this.kvar - 1e-6) this.ljus = this.kvar;
    const nu = Math.floor(this.ljus + 1e-6), { x, y, z } = this.plats;
    // Tonerna stiger med ljuset, och den översta pärlan har alltid den högsta.
    if (nu > fore) this.bygg.hand('hav:parlljus', x, y + 1.5, z, undefined, this.inne.length - this.kvar + nu - 1);
    if (this.ljus < this.kvar) return;
    this.topp += DT;
    if (this.topp > this.fonster) this.miss();
  }
  private miss() {
    this.missar = Math.min(P.mest, this.missar + 1);
    this.topp = 0;
    this.vila = P.vila;
    this.bygg.hand('hav:parlslocknar', this.plats.x, this.plats.y + 1.5, this.plats.z);
  }
  skall(h: { x: number; y: number; z: number }) {
    // Innan ljuset har börjat klättra finns det inget att svara på.
    if (!this.kvar || !this.redo || this.vila > 0 || this.ljus < 0.3) return;
    if (this.ljus < this.kvar - P.tidigt - P.tidigtMer * this.missar) return this.miss();
    this.kvar--;
    this.inne[this.kvar] = 0;
    this.ljus = this.topp = this.sedan = 0;
    this.vila = P.vila;
    // Nästan all lättnad är kvar till nästa pärla, så att den som alltid är sen inte får börja om från början.
    this.missar = Math.max(0, this.missar - 1);
    this.bygg.hand('hav:parlskott', h.x, h.y + 1.5, h.z, this.v.med('skall') as H2, this.kvar);
    this.bygg.framsteg();
  }
  /** Kulan hänger mellan hundarna. Den stora når den alltid, och där hon drog ner den blir den kvar tills hon släpper. */
  grepp(): Handtag[] {
    if (!this.kvar || !this.redo) return [];
    const { hundar } = this.v, h = hundar[this.stor], van = hundar[this.stor ? 0 : 1], dx = van.x - h.x, dz = van.z - h.z, l = Math.hypot(dx, dz) || 1, ut = Math.min(P.grepp, Math.max(0.75, l * 0.5));
    if (!this.haller) Object.assign(this.plats, l > 0.2 ? { x: h.x + (dx / l) * ut, z: h.z + (dz / l) * ut } : { x: h.x, z: h.z - ut });
    this.plats.y = h.y;
    return [{ id: 'parlband', x: this.plats.x, z: this.plats.z, y: h.y }];
  }
}
