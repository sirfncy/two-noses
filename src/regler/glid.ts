type Tal = Record<string, number>;
/** En sak som flyttar sig, vilka av dess tal som ska glida och hur mycket de som mest ändras på ett steg när de rör sig på riktigt. */
export type Glidsak = [sak: object, tal: string[], mest: number];

/**
 * Håller reda på vad som glider mellan stegen i bilden (`glider` i `tillagg.ts`). Ett tal som hoppar, som en vinkel som slår runt eller något som börjar om,
 * får inte glida: då skulle bilden visa ett läge mitt emellan som aldrig har funnits. Därför är det bara med när det har ändrats lagom mycket.
 */
export class Glid {
  private forr: number[][];
  private hoppade: boolean[];
  constructor(private saker: Glidsak[]) {
    this.forr = saker.map(([s, tal]) => tal.map((n) => (s as Tal)[n]));
    this.hoppade = saker.map(() => true);
  }
  /** Efter varje steg i reglerna. */
  steg() {
    this.saker.forEach(([s, tal, mest], i) => {
      const nu = tal.map((n) => (s as Tal)[n]);
      this.hoppade[i] = nu.some((v, k) => Math.abs(v - this.forr[i][k]) > mest);
      this.forr[i] = nu;
    });
  }
  lista(): [object, string[]][] {
    // En sak kan stå med på flera rader. Bilden vill ha alla dess tal på en gång.
    const ihop = new Map<object, string[]>();
    this.saker.forEach(([s, tal], i) => !this.hoppade[i] && ihop.set(s, [...(ihop.get(s) ?? []), ...tal]));
    return [...ihop];
  }
}
