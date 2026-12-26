import { INST } from '../installningar';
import type { Rymd } from './rymd';
import { klam, latt, snallt, vrid, type H, type P3 } from './rymdtal';
import type { Styrning } from './styrning';
import type { Kroppen } from './tillagg';
import type { HundLage } from './varld';

/**
 * Stenarna som lyser: varannan blå och varannan gul, i två rader över den sista kratern.
 * Står en hund på sin senaste sten stiger vännens nästa upp. Den som har tänts en gång lyser sedan alltid, och var och en har sin ton.
 */
const { rymd: { ljussten: I }, steg: DT } = INST;
export interface Ljusstendata {
  id: string;
  /** Stenarna i ordning. De jämna är Echos och de udda Kådas. */
  stenar: [x: number, z: number][];
  r: number;
  /** Kanterna: den nära och den bortre. */
  z: [number, number];
}

export class Ljusstenar {
  /** Den senaste som har tänts, eller -1. */
  natt = -1;
  /** Hur långt upp varje sten är, 0 till 1. */
  readonly upp: number[];
  /** Sekunder sedan den tändes. */
  readonly tand: number[];
  klar: boolean;
  private kvar = 0;
  /** Hur många gånger någon har ramlat i. När en ny sten tänds är hälften kvar. */
  missar = 0;
  private kroppar: Kroppen[];
  private hopptid: [number, number] = [0, 0];
  constructor(private r: Rymd, readonly d: Ljusstendata) {
    this.klar = r.bygg.lost(d.id);
    if (this.klar) this.natt = d.stenar.length - 1;
    const forst = this.klar || r.krafter.fyrklar;
    this.upp = d.stenar.map((_, n) => (this.klar || (!n && forst) ? 1 : 0));
    this.tand = d.stenar.map(() => (this.klar ? 60 : -1));
    this.kroppar = d.stenar.map(([x, z], n) => r.bygg.rund(x, 0, z, d.r, 0.8, this.klar || (!n && forst)));
  }
  get vaken() {
    return this.klar || this.r.krafter.fyrklar;
  }
  vems(n: number): H {
    return n % 2 ? this.r.kada : this.r.echo;
  }
  /** Vilken sten hunden står på, eller -1. Den som står på vännens huvud ovanför stenen räknas också. */
  pa(h: HundLage) {
    return h.paMarken && !h.ombord && h.y > -0.35 && h.y < 1.5 ? this.d.stenar.findIndex(([x, z], n) => this.upp[n] > 0.8 && Math.hypot(h.x - x, h.z - z) < this.d.r + 0.2) : -1;
  }
  steg() {
    // De sover tills fyren lyser.
    if (!this.vaken) return;
    const { v, bygg } = this.r, star = v.hundar.map((h) => this.pa(h)), n = this.natt + 1;
    this.tand.forEach((t, k) => t >= 0 && (this.tand[k] = t + DT));
    if (n < this.upp.length) {
      if (star[this.vems(n)] === n) {
        this.natt = n;
        this.tand[n] = 0;
        this.kvar = 0;
        this.missar >>= 1;
        bygg.framsteg();
        bygg.hand('rymd:ton', this.d.stenar[n][0], 0.3, this.d.stenar[n][1], this.vems(n), n % 7);
      } else if (n && star[this.vems(n - 1)] === n - 1) this.kvar = snallt(I.kvar, latt(this.missar));
      else this.kvar = Math.max(0, this.kvar - DT);
    }
    if (this.missar && !this.klar) v.hundar.forEach((h, i) => this.hjalp(h, i as H));
    // Är en av dem över tänds resten, så att ingen blir kvar. Den som är kvar har ingen som kan tända åt sig.
    if (!this.klar && v.hundar.some((h) => h.paMarken && h.z < this.d.z[1] - 0.3)) (this.klar = true), bygg.framsteg();
    this.upp.forEach((u, k) => {
      const framme = this.klar || k <= this.natt || !k || (k === this.natt + 1 && this.kvar > 0) || star.includes(k);
      if (framme && u === 0) bygg.hand('rymd:stenupp', this.d.stenar[k][0], -1, this.d.stenar[k][1], this.vems(k), k);
      this.upp[k] = klam(u + (framme ? DT / I.stiger : -DT / I.sjunker), 0, 1);
      if (framme && this.klar && this.tand[k] < 0) this.tand[k] = 0;
      this.kroppar[k].form.setEnabled(this.upp[k] > 0.85);
    });
  }
  /** Den som nästan når fram till en sten får hjälp det sista, mer för varje miss. */
  private hjalp(h: HundLage, i: H) {
    if (h.paMarken || h.ombord || h.bubbla > 0 || h.vy > 0 || h.y > 1.5 || h.y < -0.2 || this.r.virvel[i]) return;
    const nar = I.hjalp * this.missar, q = this.d.stenar.find(([x, z], k) => { const d = Math.hypot(h.x - x, h.z - z); return this.upp[k] > 0.85 && this.vems(k) === i && k > this.natt - 2 && d < this.d.r + nar && d > this.d.r * 0.7; });
    if (!q) return;
    const dx = q[0] - h.x, dz = q[1] - h.z, d = Math.hypot(dx, dz) || 1, sug = 2 + nar * 2;
    this.r.bygg.skjuts(i, (dx / d) * sug, (dz / d) * sug);
  }
  /** Dit virveln bär den som har ramlat i: till sin senaste sten som lyser, och efter många missar till nästa. Utan svar till stranden. */
  hem(h: HundLage, i: H): (() => P3) | undefined {
    const { stenar, z: [nara, bort] } = this.d, nasta = this.natt + 1, slut = nasta >= stenar.length, { x } = h;
    if (!this.vaken || this.klar || h.z > nara || h.z < bort) return;
    this.missar++;
    const egna = stenar.map((_, k) => k).filter((k) => this.vems(k) === i && k <= this.natt).pop(), vidare = this.missar >= I.vidare;
    if (vidare && slut) return () => [x, 0, bort - 1.4];
    const k = vidare && this.vems(nasta) === i && this.upp[nasta] > 0.9 ? nasta : egna;
    if (k === undefined) return;
    if (k === nasta) this.kvar = I.kvar[1];
    return () => [stenar[k][0], 0, stenar[k][1]];
  }
  losta() {
    return this.klar ? [this.d.id] : [];
  }

  /**
   * Datorns hund. Är det dess tur tar den nästa sten så fort den lyser. Annars står den på sin senaste, så att vännens nästa kommer upp.
   * Var den än har hamnat, även på vännens sten, hoppar den dit längs sina egna.
   */
  kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    if (!this.vaken) return null;
    const { v } = this.r, h = v.hundar[i], van = v.hundar[i ? 0 : 1], { stenar, z: [nara, bort] } = this.d;
    if (!h.ombord && h.paMarken && h.z < bort - 0.3 && h.z > bort - 9 && van.z > bort) return this.vantar(h, van, s, i);
    this.framme[i] = false;
    // Den som har hoppat härifrån styr ända fram, även när den redan är över kanten på andra sidan.
    if (!h.ombord && !h.paMarken && this.hopptid[i] > 0) {
      this.hopptid[i] += DT;
      return this.fart(h, s, this.siktar[i], Math.max(0.1, I.luft - this.hopptid[i]));
    }
    if (h.ombord || h.z < bort - 0.3 || h.z > nara + 2.6 || (!ledare && van.z > nara + 9)) return void (this.hopptid[i] = 0), null;
    if (!h.paMarken) {
      this.hopptid[i] += DT;
      return this.fart(h, s, this.siktar[i], Math.max(0.1, I.luft - this.hopptid[i]));
    }
    this.hopptid[i] = 0;
    const har = this.pa(h), framme = stenar.length, nasta = this.natt + 1, egna = stenar.map((_, k) => k).filter((k) => this.vems(k) === i), [x] = stenar[egna[0]];
    const mal = this.klar || har === egna[egna.length - 1] || (har < 0 && h.z < bort + 2) ? framme : egna.includes(nasta) && this.upp[nasta] > 0.9 ? nasta : egna.filter((k) => k <= this.natt).pop() ?? -1;
    if (har < 0 && h.z > nara - 2 && h.y < 0.5) {
      // Stranden buktar. In från kanten, längs med den och fram igen rakt framför sin sten, för vännen kan stå och vänta vid kanten.
      // Är vännen redan över får den inte gå längre bort från den. Då går den längs kanten, eller hoppar därifrån den står.
      const sidan = Math.abs(h.x - x), fri = Math.hypot(van.x - h.x, van.z - h.z) < INST.isarMax - 2;
      if (sidan > (fri ? 1.2 : 4)) return this.till(h, s, fri ? [h.z < nara + 1.6 ? h.x : x, nara + 2] : [x, Math.min(h.z, nara + 1)], 0.2);
      if (mal < 0 || h.z > nara + 1.2) return this.till(h, s, [x, nara + 0.8], 0.3);
    }
    const nar = (p: [number, number]) => Math.hypot(p[0] - h.x, p[1] - h.z) < I.nar;
    const val = [[-1, [x, nara + 0.8]], ...egna.filter((k) => this.upp[k] > 0.9).map((k) => [k, stenar[k]]), [framme, [h.x, bort - 1.4]]] as [number, [number, number]][];
    const bast = val.filter(([, p]) => nar(p)).sort((a, b) => Math.abs(a[0] - mal) - Math.abs(b[0] - mal))[0];
    // Når den ingenting väntar den en stund på att en sten ska komma upp. Sedan hoppar den ändå, och singlar i land.
    this.vantat[i] = bast ? 0 : this.vantat[i] + DT;
    const till = bast ?? (this.vantat[i] > I.vantar ? val.find(([k]) => k === mal) ?? val[0] : null);
    if (!till || till[0] === har) return har >= 0 || till ? this.till(h, s, har >= 0 ? stenar[har] : till![1], 0.3) : { ...s };
    this.siktar[i] = till[1];
    this.hopptid[i] = DT;
    return { ...this.fart(h, s, till[1], I.luft), hopp: 1 };
  }
  /** Den som redan är över väntar på andra sidan och tittar på vännen, i stället för att hoppa ner igen. Så långt ifrån varandra som de får vara går den inte längre bort. */
  private vantar(h: HundLage, van: HundLage, s: Styrning, i: H): Styrning {
    const dz = this.d.z[1] - 2 - h.z, v = Math.atan2(van.x - h.x, van.z - h.z);
    // Har den ställt sig går den inte i väg igen för den lilla bit den rör sig när den vänder sig om.
    if (dz < (this.framme[i] ? -1.2 : -0.3) && Math.hypot(van.x - h.x, van.z - h.z) < INST.isarMax - 2) return { ...s, z: Math.max(-1, dz * 0.6) };
    this.framme[i] = true;
    return Math.abs(vrid(h.vinkel, v)) > 0.5 ? { ...s, x: Math.sin(v) * 0.16, z: Math.cos(v) * 0.16 } : { ...s };
  }
  private vantat: [number, number] = [0, 0];
  private framme: [boolean, boolean] = [false, false];
  private siktar: [[number, number], [number, number]] = [[0, 0], [0, 0]];
  private fart(h: HundLage, s: Styrning, [x, z]: [number, number], tid: number): Styrning {
    const full = INST.rorelse.fart, mx = (x - h.x) / tid / full, mz = (z - h.z) / tid / full, l = Math.max(1, Math.hypot(mx, mz));
    return { ...s, x: mx / l, z: mz / l };
  }
  private till(h: HundLage, s: Styrning, [x, z]: [number, number], nara: number): Styrning {
    const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz);
    if (d < nara) return Math.abs(vrid(h.vinkel, Math.PI)) > 0.4 ? { ...s, z: -0.16 } : { ...s };
    return { ...s, x: (dx / d) * Math.min(1, 0.25 + d * 0.4), z: (dz / d) * Math.min(1, 0.25 + d * 0.4) };
  }
}
