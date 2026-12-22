/** Hund 0 och 1. Vilken karaktär som sitter på platsen bestäms i src/karaktarer. */
export type HundNr = 0 | 1;
export type Niva = 'liten' | 'stor';
export interface Plats {
  nyckel: string;
  niva: Niva;
}
export type Svar = { typ: 'plats'; hund: HundNr; niva: Niva } | { typ: 'valj' } | { typ: 'fullt' };

/** Håller reda på vilken telefon som har vilken hund. Bara två telefoner släpps in. */
export class Platser {
  readonly platser: [Plats | null, Plats | null] = [null, null];
  private valjer = new Set<string>();

  hundFor(nyckel: string): HundNr | null {
    const i = this.platser.findIndex((p) => p?.nyckel === nyckel);
    return i < 0 ? null : (i as HundNr);
  }

  anmal(nyckel: string): Svar {
    const hund = this.hundFor(nyckel);
    if (hund !== null) return { typ: 'plats', hund, niva: this.platser[hund]!.niva };
    if (this.valjer.has(nyckel)) return { typ: 'valj' };
    if (this.platser.filter(Boolean).length + this.valjer.size >= 2) return { typ: 'fullt' };
    this.valjer.add(nyckel);
    return { typ: 'valj' };
  }

  valj(nyckel: string, hund: HundNr, niva: Niva): boolean {
    if (!this.valjer.has(nyckel) || this.platser[hund]) return false;
    this.valjer.delete(nyckel);
    this.platser[hund] = { nyckel, niva };
    return true;
  }

  /** Kontakten försvann. Den som redan har en hund behåller den. */
  lamna(nyckel: string) {
    return this.valjer.delete(nyckel);
  }

  slapp(hund: HundNr) {
    this.platser[hund] = null;
  }

  lediga(): [boolean, boolean] {
    return [!this.platser[0], !this.platser[1]];
  }

  tillText() {
    return JSON.stringify(this.platser);
  }

  franText(text: string | null) {
    try {
      const p = JSON.parse(text ?? '');
      for (const i of [0, 1] as const) {
        const q = p[i];
        if (q && typeof q.nyckel === 'string' && (q.niva === 'liten' || q.niva === 'stor')) this.platser[i] = { nyckel: q.nyckel, niva: q.niva };
      }
    } catch {
      /* Ingen eller skadad sparning: börja tomt. */
    }
  }
}
