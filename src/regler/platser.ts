/** Hund 0 och 1. Vilken karaktär som sitter på platsen bestäms i src/karaktarer. */
export type HundNr = 0 | 1;
export interface Plats {
  nyckel: string;
}
export type Svar = { typ: 'plats'; hund: HundNr } | { typ: 'valj' } | { typ: 'fullt' };

/** Håller reda på vilken telefon som har vilken hund. Bara två telefoner släpps in. */
export class Platser {
  readonly platser: [Plats | null, Plats | null] = [null, null];
  private valjer = new Set<string>();

  hundFor(nyckel: string): HundNr | null {
    const i = this.platser.findIndex((p) => p?.nyckel === nyckel);
    return i < 0 ? null : (i as HundNr);
  }

  /** borta: hundar vars telefon har tappat kontakten. En annan telefon får ta över dem. */
  anmal(nyckel: string, borta: readonly boolean[] = [false, false]): Svar {
    const hund = this.hundFor(nyckel);
    if (hund !== null) return { typ: 'plats', hund };
    const tagna = this.platser.filter((p, i) => p && !borta[i]).length;
    if (tagna === 2) this.valjer.delete(nyckel);
    if (this.valjer.has(nyckel)) return { typ: 'valj' };
    if (tagna + this.valjer.size >= 2) return { typ: 'fullt' };
    this.valjer.add(nyckel);
    return { typ: 'valj' };
  }

  valj(nyckel: string, hund: HundNr): boolean {
    if (!this.valjer.has(nyckel) || this.platser[hund]) return false;
    this.valjer.delete(nyckel);
    this.platser[hund] = { nyckel };
    return true;
  }

  /** Kontakten försvann. Den som redan har en hund behåller den. */
  lamna(nyckel: string) {
    return this.valjer.delete(nyckel);
  }

  slapp(hund: HundNr) {
    this.platser[hund] = null;
  }

  lediga(borta: readonly boolean[] = [false, false]): [boolean, boolean] {
    return [!this.platser[0] || borta[0], !this.platser[1] || borta[1]];
  }

  tillText() {
    return JSON.stringify(this.platser);
  }

  franText(text: string | null) {
    try {
      const p = JSON.parse(text ?? '');
      for (const i of [0, 1] as const) {
        const q = p[i];
        if (q && typeof q.nyckel === 'string') this.platser[i] = { nyckel: q.nyckel };
      }
    } catch {
      /* Ingen eller skadad sparning: börja tomt. */
    }
  }
}
