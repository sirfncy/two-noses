import { INST } from '../installningar';
import type { Punkt } from './maskiner';

/**
 * Ankmamman och hennes ungar i bäcken på Traktoråkern. De simmar precis där hjullastaren ska tippa sitt sista lass, och då går det inte att tippa.
 * Den som kör tutar. Då flaxar de till och simmar undan en liten stund, och så länge kan den som sköter skopan tippa. Hinner den inte simmar de tillbaka.
 * Varje miss gör att de stannar borta lite längre nästa gång. De får aldrig grus på sig: platsen är fri först när alla är utanför `grans`, och de kommer inte tillbaka medan skopan är på väg ner.
 */
export interface Ankplats {
  /** Mitt i gruset som ska ner, och platsen vid sidan om där de håller till annars. */
  ivagen: Punkt;
  hemma: Punkt;
  /** Gruset når ut till det här x. Bortom det, på samma sida som `hemma`, är de i säkerhet. */
  grans: number;
}
export interface Anka { x: number; z: number; vinkel: number }

const { steg: DT, ankor: A } = INST;
/** Mamman och fyra ungar. De simmar på rad, och så långt är det mellan dem. */
export const ANKOR = 5;
const RAD = [0, 0.66, 0.42, 0.42, 0.42];
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), kort = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

export class Ankorna {
  /** Mamman först och sedan ungarna. */
  readonly djur: Anka[];
  lage: 'hemma' | 'ivagen' | 'undan' = 'hemma';
  missar = 0;
  /** Sekunder kvar som de flaxar. */
  flaxar = 0;
  /** Så länge lastaren har stått framme och väntat på dem. */
  vantat = 0;
  /** Så länge de har varit borta sedan den sista kom undan. */
  borta = 0;
  private runt = 0;
  /** Åt vilket håll de simmar undan: 1 är höger. */
  private readonly ut: number;

  constructor(readonly d: Ankplats) {
    const [x, z] = d.hemma, ut = (this.ut = Math.sign(x - d.ivagen[0]));
    this.djur = Array.from({ length: ANKOR }, (_, i) => ({ x: x + ut * i * 0.45, z: z + 0.1 * i, vinkel: (-ut * Math.PI) / 2 }));
  }
  /** Är alla utom räckhåll för gruset? */
  get fritt() {
    return this.djur.every((d) => (d.x - this.d.grans) * this.ut > 0);
  }
  /** Så länge håller de sig undan. */
  get tid() {
    return A.tid + A.mer * this.missar;
  }
  /** Lastaren är på väg med lasset. De är nyfikna och simmar dit. */
  kom() {
    if (this.lage === 'hemma') this.lage = 'ivagen';
  }
  /** Gruset ligger där. Nu stannar de hemma. */
  slapp() {
    this.lage = 'hemma';
  }
  /** Någon tutar. Sant när de blir skrämda, och inte bara håller sig undan lite till. */
  skrams(): boolean {
    if (this.lage === 'hemma') return false;
    const nytt = !this.fritt;
    this.lage = 'undan';
    this.borta = this.vantat = 0;
    if (nytt) this.flaxar = A.flax;
    return nytt;
  }
  /** Ett steg. `framme` är att lastaren står där den ska, och `tippar` att skopan är på väg ner. Sant när de lägger sig i vägen. */
  steg(framme: boolean, tippar: boolean): boolean {
    const fore = this.fritt;
    this.flaxar = Math.max(0, this.flaxar - DT);
    // Skopan är redan på väg ner. Då vänder de om igen.
    if (tippar && fore && this.lage === 'ivagen') this.lage = 'undan';
    if (this.lage === 'undan' && this.fritt && !tippar && (this.borta += DT) > this.tid) {
      this.lage = 'ivagen';
      this.missar++;
    }
    this.vantat = this.lage === 'ivagen' && framme && !this.fritt ? this.vantat + DT : 0;
    // Tutar ingen tröttnar de till sist och simmar undan själva.
    if (this.vantat > A.sjalva) {
      this.lage = 'undan';
      this.borta = this.vantat = 0;
      this.missar++;
    }
    this.simma();
    return fore && !this.fritt;
  }
  private simma() {
    const [mx, mz] = this.lage === 'ivagen' ? this.d.ivagen : this.d.hemma, r = this.lage === 'ivagen' ? 0.75 : 1, flyr = this.flaxar > 0 || (this.lage === 'undan' && !this.fritt);
    this.runt += DT * 0.8;
    this.djur.forEach((d, i) => {
      const f = this.djur[i - 1];
      // På rad efter mamman i en liten ring. Blir de skrämda tar var och en den närmaste vägen.
      const [tx, tz] = flyr ? [mx + this.ut * (0.4 - i * 0.35), mz + (i % 2 ? 0.5 : -0.5) * Math.min(1, i)] : i ? [f.x - Math.sin(f.vinkel) * RAD[i], f.z - Math.cos(f.vinkel) * RAD[i]] : [mx + Math.sin(this.runt) * r, mz + Math.cos(this.runt) * r * 0.7];
      const dx = tx - d.x, dz = tz - d.z, l = Math.hypot(dx, dz);
      if (l < 0.02) return;
      const s = Math.min(l, (this.flaxar > 0 ? A.flyr : A.simmar * (i ? 1.25 : 1)) * klam(l / 0.5, 0.35, 1) * DT);
      d.x += (dx / l) * s;
      d.z += (dz / l) * s;
      if (l > 0.08) d.vinkel += kort(Math.atan2(dx, dz) - d.vinkel) * Math.min(1, DT * (flyr ? 12 : 5));
    });
  }
}
