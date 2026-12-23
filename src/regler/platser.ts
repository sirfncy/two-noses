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
  /** Vilken hund en telefon hade när den släpptes. Kommer den tillbaka och hunden är ledig får den samma igen. */
  private forr = new Map<string, HundNr>();
  /** Spelar någon hunden på annat sätt, med tangenterna? Då kan ingen telefon ta den. */
  upptagen: (hund: HundNr) => boolean = () => false;

  hundFor(nyckel: string): HundNr | null {
    const i = this.platser.findIndex((p) => p?.nyckel === nyckel);
    return i < 0 ? null : (i as HundNr);
  }

  /** borta: hundar vars telefon har tappat kontakten. En annan telefon får ta över dem. */
  anmal(nyckel: string, borta: readonly boolean[] = [false, false]): Svar {
    const hund = this.hundFor(nyckel);
    if (hund !== null) return { typ: 'plats', hund };
    const forr = this.forr.get(nyckel);
    if (forr !== undefined && !this.platser[forr] && !this.upptagen(forr)) {
      this.valjer.delete(nyckel);
      this.forr.delete(nyckel);
      this.platser[forr] = { nyckel };
      return { typ: 'plats', hund: forr };
    }
    const tagna = ([0, 1] as const).filter((i) => (this.platser[i] && !borta[i]) || this.upptagen(i)).length;
    if (tagna === 2) this.valjer.delete(nyckel);
    if (this.valjer.has(nyckel)) return { typ: 'valj' };
    if (tagna + this.valjer.size >= 2) return { typ: 'fullt' };
    this.valjer.add(nyckel);
    return { typ: 'valj' };
  }

  valj(nyckel: string, hund: HundNr): boolean {
    if (!this.valjer.has(nyckel) || this.platser[hund] || this.upptagen(hund)) return false;
    this.valjer.delete(nyckel);
    this.platser[hund] = { nyckel };
    return true;
  }

  /** Kontakten försvann. Den som redan har en hund behåller den. */
  lamna(nyckel: string) {
    return this.valjer.delete(nyckel);
  }

  slapp(hund: HundNr) {
    const p = this.platser[hund];
    if (p) this.forr.set(p.nyckel, hund);
    this.platser[hund] = null;
  }

  lediga(borta: readonly boolean[] = [false, false]): [boolean, boolean] {
    const ledig = (i: HundNr) => (!this.platser[i] || borta[i]) && !this.upptagen(i);
    return [ledig(0), ledig(1)];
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
