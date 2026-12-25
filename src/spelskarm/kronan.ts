import { himmel } from './fjallhimmel';

/**
 * Norrskenet flammar upp. Banden på himlen dras in mot en punkt, och det blir mörkt ett ögonblick. Så slår en krona av ljus ut därifrån över hela himlen, och till sist rinner den ut i band igen.
 */
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
/** Sekunder: banden dras in, kronan slår ut, och den löser upp sig. */
const IN = 0.7, UT = 1, BORT = 1.7;

export class Kronan {
  private az = 0;
  private el = 0;
  private kvar = 0;
  /** Sekunder sedan den slog ut, eller null när himlen är som vanligt. */
  private sedan: number | null = null;
  constructor() {
    this.vila();
  }
  vila() {
    this.sedan = null;
    himmel.krona.value.z = 0;
    himmel.utslag.value.set(0, 9);
  }
  /** Snart slår den ut i den här riktningen. `om` är sekunderna som är kvar tills dess. */
  andas(az: number, el: number, om: number) {
    if (this.sedan !== null) return;
    himmel.utslag.value.set(az, 2.1 * mjukt(om / IN));
    himmel.krona.value.set(az, el, 0, 0);
  }
  /** Nu! `kvar` är hur länge den står innan den löser upp sig. */
  sla(az: number, el: number, kvar: number) {
    Object.assign(this, { az, el, kvar, sedan: 0 });
  }
  rita(dt: number) {
    if (this.sedan === null) return;
    const s = (this.sedan += dt), { az, el, kvar } = this;
    if (s > kvar + BORT + 0.3) return this.vila();
    himmel.krona.value.set(az, el, mjukt(s / 0.3) * (1 - mjukt((s - kvar) / BORT)), 1 - (1 - klam(s / UT)) ** 2.4);
    himmel.utslag.value.set(az, 3.2 * mjukt((s - kvar + 0.3) / BORT));
  }
}
