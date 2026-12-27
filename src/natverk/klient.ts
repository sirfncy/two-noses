import { INST } from '../installningar';
import type { HundNr } from '../regler/platser';
import type { StyrPaket } from '../regler/styrning';
import type { Lank, StartaTjanst, Tjanst } from './lank';
import { peerjsKlient } from './peerjs';
import { arHund, arObjekt, FORRA, type FranTelefon, type Ikon } from './protokoll';
import { slumpkod } from './rum';
import { trystero } from './trystero';

export type KlientLage =
  | { typ: 'soker'; rad: boolean }
  | { typ: 'valj'; lediga: [boolean, boolean] }
  | { typ: 'fullt' }
  | { typ: 'slappt' }
  | { typ: 'spel'; hund: HundNr };

/** Telefonens ände av nätet. Ansluter igen av sig själv tills det går. */
export class Klient {
  /** Spakens och knapparnas hela läge just nu. */
  readonly styr = { x: 0, z: 0, hopp: 0, formaga: 0, haller: false, hallerHopp: false };
  private session = slumpkod(6);
  private nr = 0;
  private svarstid = 0;
  private lank: Lank | null = null;
  private tjanster: Tjanst[] = [];
  private timers: number[] = [];
  private hord = 0;
  private senastPing = 0;
  /** Fram till dess väntar telefonen fast det är tyst: spelskärmen bygger ett kapitel och hinner inte svara. */
  private talamod = 0;
  private snabbReserv = false;

  constructor(
    private kod: string,
    private nyckel: string,
    private onLage: (l: KlientLage) => void,
    private onIkon: (ikon: Ikon, farg: string) => void,
    /** Hunden skäller just nu i spelet. */
    private onSkall: () => void = () => {},
  ) {
    this.forsok();
    setInterval(() => this.vakta(), 250);
    setInterval(() => this.skicka(), 1000 / INST.nat.sandHz);
    document.addEventListener('visibilitychange', () => {
      const dold = document.visibilityState === 'hidden';
      this.sakert({ t: 'dold', dold });
      // Efter en låst skärm: ge förbindelsen en kort chans att leva innan vi börjar om.
      if (!dold) this.hord = Math.max(this.hord, performance.now() - INST.nat.klientTystMs + 800);
    });
    addEventListener('pageshow', (e) => e.persisted && this.forsok());
  }

  private stada() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.lank?.stang();
    this.lank = null;
    this.tjanster.forEach((t) => t.stang());
    this.tjanster = [];
  }

  private forsok(rad = false) {
    this.stada();
    this.onLage({ typ: 'soker', rad });
    const efter = (ms: number, f: () => void) => this.timers.push(window.setTimeout(f, ms));
    let reserv = false;
    const startaReserv = () => {
      if (reserv || this.lank) return;
      reserv = true;
      this.starta(trystero, () => {});
    };
    this.starta(peerjsKlient, startaReserv);
    if (this.snabbReserv) startaReserv();
    efter(INST.nat.reservEfterMs, startaReserv);
    efter(INST.nat.radEfterMs, () => this.onLage({ typ: 'soker', rad: true }));
    efter(INST.nat.nyttForsokMs, () => this.forsok(true));
  }

  private starta(starta: StartaTjanst, onFel: () => void) {
    const tjanst: Tjanst = starta(this.kod, {
      onFel,
      onLank: (l) => {
        // Den andra telefonen kan också synas här. Bara spelskärmen säger att den är värd.
        l.onMeddelande = (m) => {
          if (!this.lank && arObjekt(m) && m.t === 'vard') this.vinn(l, tjanst);
          else if (l === this.lank) this.ta(m);
        };
        l.onStangd = () => l === this.lank && this.forsok();
      },
    });
    this.tjanster.push(tjanst);
  }

  private vinn(l: Lank, tjanst: Tjanst) {
    this.lank = l;
    this.timers.forEach(clearTimeout);
    this.tjanster.filter((t) => t !== tjanst).forEach((t) => t.stang());
    this.tjanster = [tjanst];
    this.snabbReserv = l.tjanst === 'Trystero';
    this.hord = performance.now();
    this.hej();
  }

  /** Anmäler telefonen. Nyckeln gör att den får tillbaka samma hund. */
  hej() {
    this.sakert({ t: 'hej', nyckel: this.nyckel, session: this.session });
  }

  valj(hund: HundNr) {
    this.session = slumpkod(6);
    this.nr = 0;
    Object.assign(this.styr, { x: 0, z: 0, hopp: 0, formaga: 0, haller: false, hallerHopp: false });
    this.sakert({ t: 'val', hund, niva: FORRA, session: this.session });
  }

  /** Båda hundarna hoppar tillbaka till den senaste vattenskålen. */
  tillbaka() {
    this.sakert({ t: 'tillbaka' });
  }

  private sakert(m: FranTelefon) {
    this.lank?.sakert(m);
  }

  /** Skickar hela läget. Anropas direkt vid ändring och annars 30 gånger per sekund. */
  skicka() {
    if (!this.lank) return;
    const s = this.styr;
    const p: StyrPaket = [this.session, ++this.nr, +s.x.toFixed(3), +s.z.toFixed(3), s.hopp, s.formaga, (s.haller ? 1 : 0) + (s.hallerHopp ? 2 : 0), Math.round(this.svarstid)];
    this.lank.snabbt(p);
  }

  private ta(m: unknown) {
    this.hord = performance.now();
    if (Array.isArray(m)) {
      if (m[0] === 'pong' && typeof m[1] === 'number') this.svarstid = performance.now() - m[1];
      else if (m[0] === 'skall') this.onSkall();
      return;
    }
    if (!arObjekt(m)) return;
    if (m.t === 'plats' && arHund(m.hund)) this.onLage({ typ: 'spel', hund: m.hund });
    else if (m.t === 'valj' && Array.isArray(m.lediga)) this.onLage({ typ: 'valj', lediga: [m.lediga[0] === true, m.lediga[1] === true] });
    else if (m.t === 'fullt' || m.t === 'slappt') this.onLage({ typ: m.t });
    else if (m.t === 'bygger') this.talamod = m.pagar === true ? performance.now() + INST.nat.byggerMs : 0;
    else if (m.t === 'lage' && (m.ikon === 'spel' || m.ikon === 'paus' || m.ikon === 'hjalp')) this.onIkon(m.ikon, String(m.farg));
  }

  private vakta() {
    if (!this.lank || document.visibilityState === 'hidden') return;
    const t = performance.now();
    if (t - this.hord > INST.nat.klientTystMs && t > this.talamod) this.forsok();
    else if (t - this.senastPing > 1000) {
      this.senastPing = t;
      this.lank.snabbt(['ping', t]);
    }
  }
}
