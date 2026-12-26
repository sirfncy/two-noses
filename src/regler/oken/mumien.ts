import { INST } from '../../installningar';
import { klam } from '../fjallvagar';
import { ga } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { Varld } from '../varld';

const DT = INST.steg, N = INST.oken.mumie;

/** Den sömniga mumien går fram och tillbaka med sin lykta och jämför allt med bilden på väggen: en liten hund på en stor hunds rygg. */
export interface Mumieplan {
  golv: number;
  /** Där hundarna ska stå, och platsen där mumien stannar och tittar. */
  marke: [x: number, z: number, r: number];
  vag: [x0: number, x1: number, z: number];
  bild: [x: number, y: number, z: number];
  kista: [x: number, z: number];
}
export class Mumien {
  x: number;
  hall: -1 | 1 = 1;
  /** gar: på väg. tittar: jämför med bilden. nickar: precis så! dit: på väg till kistan. oppnar: lyfter på locket. nojd: står och gäspar vid kistan. */
  lage: 'gar' | 'tittar' | 'nickar' | 'dit' | 'oppnar' | 'nojd' = 'gar';
  tid = 0;
  private sett = false;
  /** Datorns hund står för nära sin vän för att komma upp, och backar för att ta sats. */
  private backar = false;
  private kropp: Kroppen;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Mumieplan) {
    this.x = d.vag[0] + 1;
    if (v.ben.has(2)) (this.lage = 'nojd'), (this.x = d.kista[0] - 1.6);
    this.kropp = bygg.rund(this.x, d.golv + 1.9, d.vag[2], 0.5, 1.9, true);
    bygg.rund(d.kista[0], d.golv + 0.75, d.kista[1], 0.8, 0.75, true);
  }
  get oppen() {
    return this.lage === 'nojd' || (this.lage === 'oppnar' && this.tid > 0.5);
  }
  /** Står de precis som på bilden: den lilla på den storas rygg, på märket? */
  somPaBilden() {
    const { v, d: { marke: [x, z, r] } } = this, a = v.hundar[v.med('skall')], b = v.hundar[v.med('klibb')], h = v.typer[v.med('klibb')].kropp.hojd;
    return !a.bubbla && !b.bubbla && Math.hypot(b.x - x, b.z - z) < r && Math.hypot(a.x - b.x, a.z - b.z) < 0.8 && a.y - b.y > h * 0.7 && a.y - b.y < h + 0.4;
  }
  steg() {
    const { d } = this, fore = this.x, fart = N.fart * DT, vid = d.marke[0];
    this.tid += DT;
    const byt = (lage: Mumien['lage']) => ((this.lage = lage), (this.tid = 0));
    if (this.lage === 'gar') {
      // Står någon i vägen väntar den artigt.
      const nasta = this.x + this.hall * fart;
      if (!this.v.hundar.some((h) => Math.abs(h.z - d.vag[2]) < 1.3 && (h.x - this.x) * this.hall > -0.2 && Math.abs(h.x - nasta) < 1.4)) this.x = nasta;
      if (!this.sett && (this.x - vid) * this.hall > 0) (this.sett = true), byt('tittar'), this.v.hundar.some((h) => h.y > d.golv - 1 && Math.abs(h.z - d.vag[2]) < 16) && this.bygg.hand('oken:mumietittar', this.x, d.golv + 1.6, d.vag[2]);
      if (this.x > d.vag[1] || this.x < d.vag[0]) (this.hall = this.x > d.vag[1] ? -1 : 1), (this.x = klam(this.x, d.vag[0], d.vag[1])), (this.sett = false);
    } else if (this.lage === 'tittar') {
      if (this.somPaBilden() && this.tid > 0.35) byt('nickar'), this.bygg.hand('oken:mumienickar', this.x, d.golv + 1.6, d.vag[2]), this.bygg.framsteg();
      else if (this.tid > N.tittar) byt('gar');
    } else if (this.lage === 'nickar' && this.tid > 1) byt('dit');
    else if (this.lage === 'dit') {
      const mal = d.kista[0] - 1.6;
      this.hall = mal > this.x ? 1 : -1;
      this.x += klam(mal - this.x, -fart * 1.7, fart * 1.7);
      if (Math.abs(mal - this.x) < 0.02) byt('oppnar'), this.bygg.hand('oken:kistan', d.kista[0], d.golv + 0.8, d.kista[1]);
    } else if (this.lage === 'oppnar' && this.tid > 1.4) byt('nojd');
    if (this.x !== fore) this.kropp.form.setTranslation({ x: this.x, y: d.golv + 0.95, z: d.vag[2] });
  }
  /** Den stora ställer sig på märket och den lilla hoppar upp på ryggen, när spelaren är där. */
  kompis(i: 0 | 1, s: Styrning, vill: boolean): Styrning | null {
    const { v } = this, liten = v.med('skall'), h = v.hundar[i], van = v.hundar[i ? 0 : 1], [x, z, r] = this.d.marke;
    if (!vill || (this.lage !== 'gar' && this.lage !== 'tittar')) return null;
    if (i !== liten) return ga(s, h, x, z, 0.3);
    if (h.y - van.y > 0.6) return ga(s, h, van.x, van.z, 0.12);
    const dx = van.x - h.x, dz = van.z - h.z, d = Math.hypot(dx, dz);
    if (Math.hypot(van.x - x, van.z - z) > r) return ga(s, h, x - 1.6, z + 1.2);
    // Tar sats en bit ifrån och hoppar upp. Hamnar den tätt intill backar den först.
    if (h.paMarken) this.backar = this.backar ? d < 1.7 : d < 1.1;
    if (this.backar) return ga(s, h, van.x - (dx / d) * 2.2, van.z - (dz / d) * 2.2, 0.1);
    return { ...s, x: (dx / d) * (d > 1.3 || !h.paMarken ? 1 : 0.7), z: (dz / d) * (d > 1.3 || !h.paMarken ? 1 : 0.7), hopp: +(h.paMarken && d < 1.75 && d > 1.15) };
  }
  runt(): [number, number, number][] {
    return [[this.x, this.d.vag[2], 0.5], [this.d.kista[0], this.d.kista[1], 0.8]];
  }
}
