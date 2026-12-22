import { INST } from '../installningar';
import type { Mal, Moment } from './bana';
import type { Styrning } from './styrning';
import type { Varld } from './varld';

const K = INST.kompis;
const steg = (s: number) => Math.round(s / INST.steg);

/**
 * Datorstyrd medspelare, så att en person kan prova spelet själv.
 * Ger samma sorts styrning som en telefon och kan därför aldrig göra mer än en spelare.
 * Den gör sin egen del av varje moment när spelaren är i närheten, men leder aldrig vägen.
 */
export class Kompis {
  private springer = false;
  private settHopp: number | null = null;
  private settFormaga = 0;
  private hoppOm = -1;
  private formagaOm = -1;
  private hall = 0;
  private lugn = 0;
  private grav = 0;
  private vila = 0;

  /** ledare: går vidare på egen hand. Bara för testerna, som låter två kompisar spela igenom världen. */
  constructor(private ledare = false, private tarExtra = false) {}

  las(v: Varld, i: 0 | 1): Styrning {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    const s: Styrning = { x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false };
    this.vila--;
    if (jag.ombord && v.humla.flyger) return this.flyg(v, i, s);
    if (!this.ledare && this.hjalpGrava(v, i, s)) return s;
    const m = this.valjMoment(v, i);
    const mal = m && (v.typer[i].formaga === 'skall' ? m.skall : m.klibb)(v, i);
    if (mal && (this.ledare || Math.hypot(van.x - mal.x, van.z - mal.z) < K.narvaro)) {
      this.settHopp = null;
      this.lugn = 0;
      return this.gor(v, i, mal, s);
    }
    return this.ledare ? s : this.folj(v, i, s);
  }

  private valjMoment(v: Varld, i: 0 | 1): Moment | null {
    const van = v.hundar[i ? 0 : 1];
    const nu = v.moment();
    for (const m of v.bana.moment) {
      if (!m.extra || m.klar(v)) continue;
      const nara = Math.hypot(van.x - (m.x ?? 0), van.z - m.z) < 5.5;
      // Ett sidospår görs bara när spelaren har gått dit, eller i testet när banan har kommit så långt.
      if (this.ledare ? this.tarExtra && nu !== null && Math.abs(nu.z - m.z) < 8 : nara) return m;
    }
    return nu;
  }

  private gor(v: Varld, i: 0 | 1, mal: Mal, s: Styrning): Styrning {
    const jag = v.hundar[i], dx = mal.x - jag.x, dz = mal.z - jag.z, d = Math.hypot(dx, dz);
    const framme = d < (mal.nara ?? 0.8);
    if (mal.gor === 'knuffa' && framme && mal.mot) {
      // Tryck framåt och håll dig mitt bakom.
      s.x = mal.mot[0] + dx * 0.6;
      s.z = mal.mot[1] + dz * 0.6;
    } else if (!framme) {
      const f = Math.min(1, 0.25 + d / 1.6);
      s.x = (dx / d) * f;
      s.z = (dz / d) * f;
    }
    if (framme && mal.gor === 'skall' && this.vila <= 0) {
      s.formaga = 1;
      this.vila = steg(INST.skallPaus + 0.3);
    }
    if (framme && mal.gor === 'hall') s.hallerFormaga = true;
    return s;
  }

  private flyg(v: Varld, i: 0 | 1, s: Styrning): Styrning {
    const q = v.humla, n = v.bana.humla!.hinder.find((h) => h.z < q.z + 0.5);
    if (!n) return s;
    if (v.typer[i].formaga === 'skall') s.x = n.rx > 50 ? 0 : Math.max(-1, Math.min(1, (n.x - q.x) * 1.2));
    else s.z = n.ry > 50 ? 0 : -Math.max(-1, Math.min(1, (n.y - q.y) * 1.2));
    return s;
  }

  /** Gräver vännen? Då hjälper den till, men den börjar aldrig själv. */
  private hjalpGrava(v: Varld, i: 0 | 1, s: Styrning): boolean {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    const jord = v.jord.find((j) => !j.klar && j.tag > 0 && Math.hypot(j.x - van.x, j.z - van.z) < K.gravNara && Math.hypot(j.x - jag.x, j.z - jag.z) < K.gravLangst);
    if (!jord) return false;
    const gor = v.handling(i), x = jord.x - jag.x, z = jord.z - jag.z, l = Math.hypot(x, z) || 1;
    this.lugn = 0;
    if (gor.typ !== 'grav' || gor.jord !== jord) {
      s.x = x / l;
      s.z = z / l;
    } else if (this.grav-- <= 0) {
      s.formaga = 1;
      this.grav = steg(K.gravPaus);
    }
    return true;
  }

  private folj(v: Varld, i: 0 | 1, s: Styrning): Styrning {
    const jag = v.hundar[i], van = v.hundar[i ? 0 : 1];
    // Härmar kompisen en liten stund efteråt, som ett syskon.
    if (this.settHopp !== null) {
      if (van.antalHopp > this.settHopp) this.hoppOm = steg(K.harmaHopp);
      if (van.antalFormaga > this.settFormaga) this.formagaOm = steg(K.harmaFormaga);
    }
    const nagotHande = this.settHopp !== van.antalHopp || this.settFormaga !== van.antalFormaga || Math.hypot(van.vx, van.vz) > 0.5;
    this.settHopp = van.antalHopp;
    this.settFormaga = van.antalFormaga;
    this.lugn = nagotHande ? 0 : this.lugn + 1;

    const dx = van.x - jag.x, dz = van.z - jag.z, d = Math.hypot(dx, dz) || 1;
    // Hyss när vännen står still: ett varv runt i full fart, med ett skutt på vägen.
    const hyss = this.lugn - steg(K.hyssEfter);
    const varv = hyss >= 0 && Math.abs(van.y - jag.y) < 0.5 ? hyss % steg(K.hyssPaus + K.hyssTid) : Infinity;
    if (varv < steg(K.hyssTid)) {
      const inat = (d - K.hyssRadie) * 0.8;
      s.x = (-dz + dx * inat) / d;
      s.z = (dx + dz * inat) / d;
      if (varv === steg(K.hyssTid / 2)) s.hopp = 1;
      this.springer = false;
    } else {
      if (d > K.foljFran) this.springer = true;
      if (d < K.stannaVid) this.springer = false;
      const fart = this.springer ? Math.min(1, 0.35 + (d - K.stannaVid) / 2.5) : d < K.gorPlats ? -0.5 : 0;
      s.x = (dx / d) * fart;
      s.z = (dz / d) * fart;
    }

    if (this.hoppOm-- === 0) s.hopp = 1;
    if (this.formagaOm-- === 0) {
      s.formaga = 1;
      this.hall = steg(0.7);
    }
    s.hallerFormaga = this.hall-- > 0;
    return s;
  }
}
