import { INST } from '../installningar';
import type { Revet } from './revet';
import { kortast, type Handtag, type Krok, type P3 } from './simning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

const DT = INST.steg, P = INST.hav.pussel, PI2 = 2 * Math.PI;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };

/** Järnringen sitter på en sten, på den sida som är bort från det slangen drar i. Bilden och kroppen läser samma plats. */
export function stenplats(ring: { x: number; z: number }, mot: { x: number; z: number }): [number, number] {
  const dx = ring.x - mot.x, dz = ring.z - mot.z, l = Math.hypot(dx, dz) || 1;
  return [ring.x + (dx / l) * 0.35, ring.z + (dz / l) * 0.35];
}

/** Korken i botten. Vid järnringen håller den stora emot, och under korken väntar en pelare av bubblor som bär hundarna över muren. fram är hur långt bakåt den för dem högst upp. */
export interface Korkplats { x: number; z: number; r: number; ring: { x: number; z: number }; pelare: { r: number; topp: number; fram: number } }

/**
 * Korken som snörs åt. Den stora är tung och håller slangen stilla med svansen i järnringen, och den lilla är snabb och simmar varv runt midjan.
 * För varje varv blir korken smalare, och till sist far den ut som ur en flaska. Släpper den stora glider slangen av igen.
 */
export class Propp {
  readonly krok: Krok;
  /** Så långt har den lilla lindat, i radianer, och åt vilket håll: som `hall` i `HavsMal.runt`. */
  lindat = 0;
  at = 1;
  borta: boolean;
  /** Sekunder sedan den for i väg. */
  tid = 0;
  private sist: number | null = null;
  private halva = 0;
  private kropp: Kroppen;
  constructor(readonly p: Korkplats, private r: Revet) {
    this.borta = r.bygg.lost('proppen');
    if (this.borta) this.tid = 99;
    const jag = this;
    // Midjan blir smalare, och slangen följer med in.
    this.krok = { id: 'proppen', x: p.x, z: p.z, y: [0.2, 1.7], get ligger() { return 0.72 + 0.16 * Math.floor((jag.lindat + 0.05) / Math.PI); }, kant: true, lindas: true, hatt: { y: 1.5, r: 1.08 }, get lindat() { return jag.lindat; }, get r() { return p.r * (1 - 0.36 * jag.snord); }, kan: () => !this.borta };
    this.kropp = r.bygg.rund(p.x, 2.2, p.z, p.r, 2.4, !this.borta);
    const [sx, sz] = stenplats(p.ring, p);
    r.bygg.rund(sx, 0.7, sz, 0.5, 1, true);
    r.simning.vatten.push((h) => this.bubblor(h));
  }
  /** Hur hårt den är åtsnörd: 0 är inte alls, och 1 är när den far ut. */
  get snord() {
    return this.borta ? 1 : klam(this.lindat / (PI2 * P.snorVarv));
  }
  /** Håller den stora i ringen? */
  get haller() {
    const { v } = this.r;
    return v.hundar[v.med('klibb')].fast === 'proppen';
  }
  grepp(): Handtag[] {
    return this.borta ? [] : [{ id: 'proppen', x: this.p.ring.x, z: this.p.ring.z, r: P.nara, y: 0 }];
  }
  steg() {
    if (this.borta) return void (this.tid += DT);
    const { v, simning: s, bygg } = this.r, i = v.med('skall'), h = v.hundar[i], dx = h.x - this.p.x, dz = h.z - this.p.z, vinkel = Math.atan2(dz, dx), vrid = this.sist === null ? 0 : kortast(vinkel - this.sist), steg = Math.abs(vrid) < 0.4 ? vrid : 0;
    this.sist = vinkel;
    if (this.haller && s.krok === this.krok && Math.hypot(dx, dz) < P.snorNara) {
      const hall = Math.sign(s.varv) * (i ? -1 : 1);
      if (this.lindat <= 0) this.at = hall;
      this.lindat = Math.max(0, this.lindat - steg * this.at);
    } else {
      if (this.lindat > 0.8 && !this.haller && this.halva) bygg.hand('hav:slinter', this.p.x, 1, this.p.z);
      if (!this.haller) this.halva = 0;
      this.lindat = Math.max(0, this.lindat - (this.haller ? 0.3 : 1) * P.snorGlider * DT);
    }
    const halva = Math.floor(this.lindat / Math.PI);
    if (halva > this.halva && this.snord < 1) bygg.hand('hav:snor', this.p.x, 1, this.p.z, i, halva - 1), bygg.framsteg();
    if (this.haller) this.halva = Math.max(this.halva, halva);
    if (this.snord < 1) return;
    this.borta = true;
    this.kropp.form.setEnabled(false);
    bygg.hand('hav:propp', this.p.x, 1.2, this.p.z);
    bygg.framsteg();
  }
  /** Bubblorna bär uppåt, och högst upp för de hundarna framåt över muren. Den som är för låg för kanten lyfts lite mer, så att ingen blir hängande under den. */
  private bubblor(h: HundLage): P3 | null {
    if (!this.borta) return null;
    const { x, z, pelare: q } = this.p, k = Math.min(1, this.tid / 0.8), over = mjuk((h.y - q.topp + 2.2) / 1.6);
    const inne = mjuk((q.r - Math.hypot(h.x - x, h.z - z)) / 0.8) * (1 - mjuk((h.y - q.topp) / 1.2));
    const bort = over * mjuk((z + q.r - h.z) / 1) * mjuk((h.z - (z - q.fram)) / 1.5) * mjuk((q.r + 1.5 - Math.abs(h.x - x)) / 1) * (1 - mjuk((h.y - q.topp - 1.5) / 1));
    const lyft = 1.6 + 2.4 * (1 - mjuk((h.y - q.topp + 0.2) / 1.2));
    return inne + bort <= 0 ? null : [0, (inne * P.pelare + bort * lyft) * k, -bort * P.pelareFram * k];
  }
}
