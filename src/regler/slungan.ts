import { INST } from '../installningar';
import type { Block, Yta } from './bana';
import { inom, klam, vand, type P3, type Skuttare } from './fjallvagar';
import type { Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, N = INST.fjall.slunga;
/** En rund, blank is med en påle i mitten. Den stora håller sig fast i pålen, den lilla far runt henne i repet, fortare och fortare, och släpper upp på åsen bakom. */
export interface Slungplats {
  id: string;
  /** Pålen i mitten, isens radie och repets längd. */
  mitt: P3;
  r: number;
  rep: number;
  /** Där den lilla landar uppe på åsen. */
  till: P3;
  /** Toppen av åsen, där snöbollen går att rulla, och hur högt den ligger. */
  as: Yta;
  topp: number;
  /** Snöbollen: där den ligger, och hur högt trappsteget blir när den har ramlat ner. */
  boll: [x: number, z: number];
  steg: number;
}

export class Slungan {
  /** Vinkeln runt pålen och farten, i radianer. Snurrar den inte är farten 0. */
  vinkel = 0;
  fart = 0;
  snurrar = false;
  /** Hur många radianer den har åkt. */
  runt = 0;
  /** Den stora håller i pålen. */
  haller = false;
  /** Snöbollen: var den är, hur stor den är, hur den har rullat och om den har ramlat ner och blivit ett trappsteg. */
  readonly boll: { x: number; y: number; z: number; r: number; vx: number; vz: number; fall: number; klar: boolean; vrid: [number, number] };
  private kropp: Kroppen;
  private rund: Kroppen;
  constructor(private v: Varld, private bygg: Byggare, readonly d: Slungplats, private skutt: Skuttare) {
    const klar = bygg.lost(d.id), [x, z] = d.boll, steg: Block = { x, z: d.as[3] + 1.35, topp: d.mitt[1] + d.steg, b: 2.7, d: 2.7, h: d.steg + 0.6, typ: 'osynlig', rund: true };
    this.boll = { x, y: klar ? d.mitt[1] : d.topp, z: klar ? steg.z : z, r: klar ? N.stor : N.liten, vx: 0, vz: 0, fall: klar ? 1 : 0, klar, vrid: [0, 0] };
    this.kropp = bygg.block(steg);
    this.kropp.form.setEnabled(klar);
    this.rund = bygg.rund(x, d.topp + N.liten * 1.9, z, N.liten * 0.92, N.liten * 1.9, !klar);
  }
  grepp() {
    const h = this.v.hundar[this.v.med('klibb')], [x, y, z] = this.d.mitt;
    return Math.abs(h.y - y) < 0.8 ? [{ id: this.d.id, x, z, r: -1.5 }] : [];
  }
  /** Ett varv i luften efter det andra: där den lilla är i repet. */
  plats(vinkel = this.vinkel): P3 {
    const [x, y, z] = this.d.mitt;
    return [x + Math.sin(vinkel) * this.d.rep, y, z + Math.cos(vinkel) * this.d.rep];
  }

  /** Den lilla fångas av repet när den springer på isen medan vännen håller. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (this.v.typer[i].formaga !== 'skall') return false;
    const [mx, my, mz] = this.d.mitt, dx = h.x - mx, dz = h.z - mz, l = Math.hypot(dx, dz), driv = Math.hypot(s.x, s.z);
    if (!this.snurrar) {
      if (!this.haller || !h.paMarken || Math.abs(h.y - my) > 0.4 || l > this.d.rep + 0.5 || l < 2.2 || driv < 0.4) return false;
      this.snurrar = true;
      this.vinkel = Math.atan2(dx, dz);
      this.fart = 0.5;
      this.runt = 0;
      this.dra = l;
      this.bygg.hand('fjall:snurrar', h.x, h.y, h.z, i);
    }
    h.ombord = 'slungan';
    this.bygg.knapp(i, s);
    // Det räcker att hålla spaken åt något håll. Vännen kan hjälpa till genom att luta sig åt sidan.
    const van = this.stor, hjalp = Math.abs(van.x) > 0.35 ? N.hjalp : 0;
    this.fart = klam(this.fart + ((driv > 0.35 ? N.driv + hjalp : -0.5) * DT), 0.4, N.max);
    this.vinkel += this.fart * DT;
    this.runt += this.fart * DT;
    this.dra += (this.d.rep - this.dra) * Math.min(1, 3 * DT);
    const x = mx + Math.sin(this.vinkel) * this.dra, z = mz + Math.cos(this.vinkel) * this.dra;
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y: my, z, paMarken: false, fast: '' });
    // Den har repet i munnen, så nosen pekar in mot vännen.
    vand(h, this.vinkel + Math.PI, 14);
    if (!this.haller) return this.slapp(h, i, false), true;
    // Fort nog och på väg bort från kameran: då släpper det, och den lilla flyger upp på åsen.
    const fram = Math.cos(this.vinkel + Math.PI / 2);
    if (this.fart >= N.max * 0.97 && h.vx < 1 && h.vz < 0 && fram < -0.93) this.slapp(h, i, true);
    return true;
  }
  private dra = 0;
  private stor: Styrning = { x: 0, z: 0 } as Styrning;
  private slapp(h: HundLage, i: 0 | 1, upp: boolean) {
    this.snurrar = false;
    h.ombord = '';
    this.bygg.hand(upp ? 'fjall:kastas' : 'fjall:slapp', h.x, h.y, h.z, i);
    if (upp) return this.skutt.ivag(h, i, this.d.till, 0.95, 2.6, 2, () => { this.bygg.hand('fjall:landar', h.x, h.y, h.z, i); this.bygg.framsteg(); });
    // Släpper vännen för tidigt glider den lilla ut i snökanten runt isen.
    const l = Math.hypot(h.vx, h.vz) || 1, bort = Math.min(3, l * 0.3), till: P3 = [h.x + (h.vx / l) * bort, this.d.mitt[1], h.z + (h.vz / l) * bort], dx = till[0] - this.d.mitt[0], dz = till[2] - this.d.mitt[2], r = Math.hypot(dx, dz), max = this.d.r + 0.4;
    if (r > max) (till[0] = this.d.mitt[0] + (dx / r) * max), (till[2] = this.d.mitt[2] + (dz / r) * max);
    this.skutt.ivag(h, i, till, 0.45, 0.35, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
  }

  steg(styr: readonly [Styrning, Styrning]) {
    const nr = this.v.med('klibb'), stor = this.v.hundar[nr], fore = this.haller;
    this.haller = stor.fast === this.d.id;
    this.stor = styr[nr];
    if (this.haller && !fore) this.bygg.hand('fjall:spant', ...this.d.mitt, nr);
    // Den stora snurrar med på stället.
    if (this.snurrar && this.haller) vand(stor, this.vinkel + Math.PI, 10);
    this.rulla(styr);
  }
  /** Snöbollen rullar åt det håll man puttar, växer lite och ramlar ner för kanten. Där den landar blir den ett trappsteg. */
  private rulla(styr: readonly [Styrning, Styrning]) {
    const q = this.boll, { as, topp, mitt } = this.d;
    if (q.klar) return;
    if (q.fall) {
      q.fall = Math.min(1, q.fall + DT / N.fall);
      const f = q.fall;
      q.z += (as[3] + 1.35 - q.z) * Math.min(1, 7 * DT);
      q.y = topp - (topp - mitt[1]) * f * f;
      q.vrid[1] += 6 * DT;
      if (f < 1) return;
      q.klar = true;
      q.r = N.stor;
      this.kropp.form.setTranslation({ x: q.x, y: mitt[1] + this.d.steg / 2 - 0.3, z: q.z });
      this.kropp.form.setEnabled(true);
      this.bygg.hand('fjall:snoduns', q.x, mitt[1] + 1, q.z);
      this.bygg.framsteg();
      // Den som står under får hela högen över sig och poppar upp igen.
      this.v.hundar.forEach((h, i) => {
        if (Math.hypot(h.x - q.x, h.z - q.z) > 1.7 || Math.abs(h.y - mitt[1]) > 1.5) return;
        this.bygg.hand('fjall:snohund', h.x, h.y, h.z, i);
        this.skutt.ivag(h, i as 0 | 1, [q.x, mitt[1] + this.d.steg, q.z], 0.6, 1);
      });
      return;
    }
    this.v.hundar.forEach((h, i) => {
      const dx = q.x - h.x, dz = q.z - h.z, l = Math.hypot(dx, dz) || 1, nara = q.r + this.v.typer[i].kropp.radie;
      if (h.ombord || Math.abs(h.y - topp) > 0.6 || l > nara + 0.2) return;
      const s = styr[i], tryck = (s.x * dx + s.z * dz) / l;
      if (tryck < 0.35) return;
      h.knuffar = true;
      q.vx += (dx / l) * 9 * DT;
      q.vz += (dz / l) * 9 * DT;
    });
    const l = Math.hypot(q.vx, q.vz), br = Math.max(0, 1 - 1.6 * DT);
    if (l > 2.4) (q.vx *= 2.4 / l), (q.vz *= 2.4 / l);
    q.vx *= br;
    q.vz *= br;
    if (l < 0.02) return;
    q.x += q.vx * DT;
    q.z += q.vz * DT;
    q.vrid[0] += (q.vx * DT) / q.r;
    q.vrid[1] += (q.vz * DT) / q.r;
    q.r = Math.min(N.stor * 0.86, q.r + l * DT * 0.07);
    q.x = klam(q.x, as[0] + 1.6, as[1] - 1.6);
    // Bakåt stannar den mot snön, och över kanten ramlar den.
    if (q.z < as[2] + 1.4) (q.z = as[2] + 1.4), (q.vz = Math.abs(q.vz) * 0.4);
    this.rund.form.setTranslation({ x: q.x, y: topp + q.r * 0.95, z: q.z });
    if (q.z < as[3] - 0.25) return;
    q.fall = 1e-3;
    this.rund.form.setEnabled(false);
    this.bygg.hand('fjall:bollen', q.x, topp, q.z);
  }

  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    if (this.v.hundar[i].ombord === 'slungan') return { ...s, x: Math.cos(this.vinkel), z: -Math.sin(this.vinkel), formaga: 0 };
    return this.v.hundar[i].fast === this.d.id && s.hallerFormaga ? { ...s, x: this.snurrar ? 1 : 0, z: 0 } : null;
  }
  /** Är hunden uppe på åsen eller förbi den? */
  uppe(h: { y: number; z: number }) {
    return (h.y > this.d.topp - 0.4 && inom(this.d.as, { x: 0, z: h.z }, 0.6)) || h.z < this.d.as[2];
  }
  losta() {
    return this.boll.klar ? [this.d.id] : [];
  }
}
