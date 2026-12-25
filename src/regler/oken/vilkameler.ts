import { INST } from '../../installningar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { BOG, MULE, nyKamel, paRyggen, resning, type Kamelkropp, type Ryggarna } from './rygg';

const DT = INST.steg, N = INST.oken.vila;

/** De två kamelerna som ligger och tuggar. En hund hoppar upp på ryggen, och den andra får kamelen att resa sig. */
export interface Vilplan {
  /** Den ena vill ha dadlar: den stora håller upp klasen framför den, och den lilla springer ut på halsen till benen i palmen. */
  dadel: { x: number; z: number; vinkel: number; k: number; korg: [x: number, z: number] };
  /** Den andra reser sig när någon skäller. Med den stora på ryggen går det trögt, men bara hon hoppar högt nog för att nå hyllan. */
  hylla: { x: number; z: number; vinkel: number; k: number; topp: number; kant: number };
}
export class Vilkamelerna {
  readonly djur: [Kamelkropp, Kamelkropp];
  /** Hur långt de har rest sig, från 0 till 1, och åt vilket håll det går: 1 är upp, -1 är ner. */
  readonly f = [0, 0];
  readonly hall: number[] = [0, 0];
  /** Sekunder kvar innan de blir trötta. */
  readonly ork = [0, 0];
  /** Dadlarna: hur högt den stora håller dem, från 0 till 1. */
  dadlar = 0;
  /** Sekunder sedan den ena spottade, på vem, och sekunder sedan någon skällde vid var och en. */
  spott = 99;
  pa: 0 | 1 = 0;
  readonly hort = [99, 99];
  private skallen: number[] = [];
  private liten: 0 | 1;
  private stor: 0 | 1;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Vilplan, private ritt: Ryggarna) {
    this.liten = v.med('skall') as 0 | 1;
    this.stor = v.med('klibb') as 0 | 1;
    this.djur = [d.dadel, d.hylla].map((q) => nyKamel(q.x, q.z, q.vinkel, q.k)) as [Kamelkropp, Kamelkropp];
    ritt.djur.push(...this.djur);
  }
  /** Den som sitter på kamelen, eller null. */
  ryttare(n: number): 0 | 1 | null {
    const i = this.ritt.pa.findIndex((r) => r?.kamel === n);
    return i < 0 ? null : (i as 0 | 1);
  }
  haller() {
    return this.v.hundar[this.stor].fast === 'dadel';
  }
  skall(h: HundLage, i: 0 | 1) {
    this.djur.forEach((q, n) => {
      const d = Math.hypot(h.x - q.x, h.z - q.z);
      if (d > N.hor * q.k) return;
      this.hort[n] = 0;
      if (n === 1) this.ork[1] = N.skall;
      // Den som skäller för mycket får en blöt pruttande spottloska på sig. Den är mjuk.
      const nu = this.v.stegNr * DT;
      this.skallen = [...this.skallen.filter((t) => nu - t < 4.5), nu];
      if (this.skallen.length < N.spott || this.ritt.pa[i]?.kamel === n || this.spott < 3) return;
      this.skallen = [];
      this.spott = 0;
      this.pa = i;
      const [x, y, z] = paRyggen(q, MULE);
      this.bygg.hand('oken:spottar', x, y + 1, z, i, n);
    });
  }
  grepp() {
    const [x, z] = this.d.dadel.korg;
    return [{ id: 'dadel', x, z, r: N.korg - INST.forma.radie }];
  }
  /** Går det att klia den här kamelen just nu? */
  get kliar() {
    return this.f[0] < 0.05 && this.ryttare(0) === null;
  }
  steg() {
    this.spott += DT;
    if (this.spott > 0.35 && this.spott - DT <= 0.35) {
      const h = this.v.hundar[this.pa], q = this.djur[Math.hypot(h.x - this.djur[0].x, h.z - this.djur[0].z) < Math.hypot(h.x - this.djur[1].x, h.z - this.djur[1].z) ? 0 : 1], d = Math.hypot(h.x - q.x, h.z - q.z) || 1;
      this.bygg.hand('oken:blot', h.x, h.y + 0.6, h.z, this.pa);
      this.bygg.skjuts(this.pa, ((h.x - q.x) / d) * 9, ((h.z - q.z) / d) * 9);
    }
    const haller = this.haller();
    this.dadlar += ((haller ? 1 : 0) - this.dadlar) * Math.min(1, 6 * DT);
    if (haller) this.ork[0] = N.star;
    this.djur.forEach((q, n) => {
      this.hort[n] += DT;
      const rytt = this.ryttare(n), ritt = rytt === null ? null : this.ritt.pa[rytt]!, pa = ritt && ritt.u > BOG + 0.05;
      // Den som är ute på halsen får gå tillbaka i lugn och ro.
      if (pa) this.ork[n] = Math.max(this.ork[n], 0.4);
      if (this.f[n] > 0.999 && !(n === 0 && haller)) this.ork[n] -= DT;
      const upp = this.ork[n] > 0 ? 1 : -1, fore = this.f[n];
      this.f[n] = Math.max(0, Math.min(1, fore + (upp * DT) / (upp > 0 ? N.reser * (1 + (N.tung - 1) * q.tung) : N.lagger)));
      const hall = this.f[n] === fore ? 0 : upp;
      if (hall && hall !== this.hall[n]) this.bygg.hand(hall > 0 ? 'oken:vilreser' : 'oken:villagger', q.x, 1, q.z, rytt ?? undefined, n), hall > 0 && this.bygg.framsteg();
      if (!hall && this.hall[n]) this.bygg.hand(this.hall[n] > 0 ? 'oken:vilstar' : 'oken:villigger', q.x, 0.4, q.z, rytt ?? undefined, n);
      this.hall[n] = hall;
      [q.fram, q.bak] = resning(this.f[n]);
      const brygga = n === 0 && this.f[0] > 0.97 && ritt && this.ritt.liten(rytt!) && ritt.u > 0.45;
      q.hals += ((brygga ? INST.oken.rygg.hals : 0) - q.hals) * Math.min(1, 7 * DT);
    });
  }

  // ---------- Datorns hund ----------
  /** Upp på kamel n: fram till sidan och ett hopp. */
  private upp(n: number, i: 0 | 1, s: Styrning): Styrning {
    const h = this.v.hundar[i], q = this.djur[n], sida = Math.sign((h.x - q.x) * Math.cos(q.vinkel) - (h.z - q.z) * Math.sin(q.vinkel)) || 1, ut = 0.5 * q.k + this.v.typer[i].kropp.radie + 0.42;
    const x = q.x + Math.cos(q.vinkel) * ut * sida, z = q.z - Math.sin(q.vinkel) * ut * sida, d = Math.hypot(q.x - h.x, q.z - h.z);
    if (!h.paMarken) return ga(s, h, q.x, q.z, 0.1);
    if (this.f[n] > 0.1 || Math.hypot(x - h.x, z - h.z) > 0.45) return ga(s, h, x, z, 0.3);
    return { ...s, x: (q.x - h.x) / d, z: (q.z - h.z) / d, hopp: 1 };
  }
  /** Följer datorn med på kamelen n? Bara när spelaren är där, eller när den som leder ska ta allt. */
  private vill(n: number, i: 0 | 1, ledare: boolean, tarExtra: boolean, klar: boolean) {
    const q = this.djur[n], van = this.v.hundar[i ? 0 : 1], h = this.v.hundar[i], [kx, kz] = n ? [q.x, q.z] : this.d.dadel.korg;
    return !klar && (ledare ? tarExtra && Math.abs(h.z - q.z) < 11 : Math.min(Math.hypot(van.x - q.x, van.z - q.z) - 1, Math.hypot(van.x - kx, van.z - kz)) < 3.6);
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean, tarExtra: boolean, klar: [boolean, boolean]): Styrning | null {
    const h = this.v.hundar[i], van = i ? 0 : 1, min = this.ritt.pa[i], fram = (n: number, f = 1) => ({ x: Math.sin(this.djur[n].vinkel) * f, z: Math.cos(this.djur[n].vinkel) * f });
    // Har spelaren gått vidare hoppar datorns hund av och följer efter.
    const V = this.v.hundar[van], ensam = !ledare && Math.hypot(V.x - h.x, V.z - h.z) > 13;
    if (min?.kamel === 0) {
      // På ryggen: ut på halsen när kamelen står, hoppa efter benen, och sedan ner igen.
      if (klar[0] || ensam || i === this.stor) return { ...s, x: 0, z: 1, hopp: 1 };
      if (this.f[0] < 0.98) return { ...s, ...fram(0, min.u > 0.15 ? -0.4 : 0) };
      return min.u > MULE - 0.12 ? { ...s, hopp: +(min.tid > 0.5) } : { ...s, ...fram(0) };
    }
    if (min?.kamel === 1) {
      if (klar[1] || ensam || i === this.liten) return { ...s, x: -1, z: 0, hopp: 1 };
      // Mitt på sadeln är den som högst. Där tar hon sats åt hyllan till.
      if (this.f[1] < 0.98 || Math.abs(min.u) > 0.2) return { ...s, ...fram(1, Math.max(-0.7, Math.min(0.7, -min.u * 2.5))) };
      return { ...s, x: 1, z: 0, hopp: +(min.b * Math.cos(this.djur[1].vinkel) > 0.3 || min.ut > 0.05) };
    }
    if (this.vill(0, i, ledare, tarExtra, klar[0]) && this.ryttare(0) !== i) {
      if (i === this.liten) return h.y > 1.7 ? s : this.upp(0, i, s);
      const [x, z] = this.d.dadel.korg, pa = this.ryttare(0) === van;
      return Math.hypot(x - 0.8 - h.x, z + 0.3 - h.z) > 0.4 ? { ...ga(s, h, x - 0.8, z + 0.3, 0.3), hallerFormaga: pa && h.fast === 'dadel' } : { ...s, hallerFormaga: pa };
    }
    if (this.vill(1, i, ledare, tarExtra, klar[1]) && this.ryttare(1) !== i) {
      if (i === this.stor) return h.y > 1.9 && !h.paMarken ? { ...s, x: 1 } : this.upp(1, i, s);
      const q = this.djur[1], x = q.x + Math.sin(q.vinkel) * 3 - 0.8, z = q.z + Math.cos(q.vinkel) * 3;
      return { ...ga(s, h, x, z, 0.4), formaga: +(this.ryttare(1) === van && this.ork[1] < 1.2 && Math.hypot(h.x - q.x, h.z - q.z) < N.hor * 0.9 && this.hort[1] > 1.2) };
    }
    return null;
  }
}
