import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import type { HundNr, Platser } from '../regler/platser';
import { arStyrPaket, StyrMottagare } from '../regler/styrning';
import type { Lank, Tjanst } from './lank';
import { peerjsVard } from './peerjs';
import { arHund, arObjekt, arText, FORRA, type FranSkarm } from './protokoll';
import { trystero } from './trystero';

interface Telefon {
  lank: Lank;
  nyckel: string;
  session: string;
  hord: number;
  dold: boolean;
}
export type Status = 'ledig' | 'ansluten' | 'borta';

/** Spelskärmens ände av nätet: släpper in två telefoner och tar emot deras styrning. */
export class Vard {
  readonly mottagare: [StyrMottagare, StyrMottagare] = [new StyrMottagare(), new StyrMottagare()];
  private telefoner = new Set<Telefon>();
  private tjanster: Tjanst[] = [];
  private utanKontakt = 0;
  private pausad = false;
  private hjalp = [false, false];
  private bortaNyss = '';
  private bygger = false;
  /** Sekunder som sidan har varit vaken, och när den senast tittade på klockan. */
  private vaken = 0;
  private slog = performance.now();
  /** Någon tryckte på knappen som för båda hundarna tillbaka till den senaste vattenskålen. */
  onTillbaka: () => void = () => {};

  constructor(
    private kod: string,
    private platser: Platser,
    private onAndring: () => void,
  ) {
    this.starta(peerjsVard);
    setInterval(() => this.puls(), INST.nat.pulsMs);
  }

  /** Medan ett kapitel byggs står hela sidan still, och då hörs ingen telefon. Den tiden räknas inte. Annars ser det ut som om båda har tappat kontakten. */
  private nu() {
    const t = performance.now();
    this.vaken += Math.min(INST.nat.hogstMellan, (t - this.slog) / 1000);
    this.slog = t;
    return this.vaken;
  }
  /** Spelskärmen står snart still en stund, eller är klar med det. Telefonerna väntar så länge, i stället för att börja leta efter den på nytt. */
  sattBygger(bygger: boolean) {
    if (bygger === this.bygger) return;
    this.bygger = bygger;
    for (const t of this.telefoner) this.sag(t, { t: 'bygger', pagar: bygger });
  }

  private get harReserv() {
    return this.tjanster.length > 1;
  }

  private starta(tjanst: typeof peerjsVard) {
    this.tjanster.push(tjanst(this.kod, { onLank: (l) => this.nyLank(l), onFel: () => {} }));
  }

  private nyLank(lank: Lank) {
    const tel: Telefon = { lank, nyckel: '', session: '', hord: this.nu(), dold: false };
    this.telefoner.add(tel);
    lank.onMeddelande = (m) => this.ta(tel, m);
    lank.onStangd = () => this.bort(tel);
    this.sag(tel, { t: 'vard' });
    if (this.bygger) this.sag(tel, { t: 'bygger', pagar: true });
  }

  private sag(tel: Telefon, m: FranSkarm) {
    tel.lank.sakert(m);
  }

  private bort(tel: Telefon) {
    if (!this.telefoner.delete(tel)) return;
    if (tel.nyckel && !this.telefonFor(tel.nyckel) && this.platser.lamna(tel.nyckel)) this.meddelaLediga();
    this.onAndring();
  }

  private telefonFor(nyckel: string) {
    for (const t of this.telefoner) if (t.nyckel === nyckel) return t;
  }

  private ta(tel: Telefon, m: unknown) {
    if (!this.telefoner.has(tel)) return;
    tel.hord = this.nu();
    if (Array.isArray(m)) {
      if (m[0] === 'ping') tel.lank.snabbt(['pong', m[1]]);
      else if (arStyrPaket(m)) {
        const hund = this.platser.hundFor(tel.nyckel);
        if (hund !== null) this.mottagare[hund].ta(m, performance.now() / 1000);
      }
      return;
    }
    if (!arObjekt(m)) return;
    if (m.t === 'hej' && arText(m.nyckel) && arText(m.session)) {
      // Samma telefon igen: den nya förbindelsen tar över.
      const gammal = this.telefonFor(m.nyckel);
      if (gammal && gammal !== tel) {
        this.telefoner.delete(gammal);
        gammal.lank.stang();
      }
      tel.nyckel = m.nyckel;
      tel.session = m.session;
      this.slappIn(tel);
    } else if (m.t === 'val' && arHund(m.hund) && arText(m.session)) {
      tel.session = m.session;
      // En annan telefon får ta över en hund som har tappat sin.
      if (tel.nyckel && this.platser.hundFor(tel.nyckel) === null && this.status(m.hund) === 'borta') this.slapp(m.hund);
      if (tel.nyckel && this.platser.valj(tel.nyckel, m.hund)) this.meddelaLediga();
      this.slappIn(tel);
    } else if (m.t === 'dold') tel.dold = m.dold === true;
    else if (m.t === 'tillbaka' && this.platser.hundFor(tel.nyckel) !== null) this.onTillbaka();
    this.onAndring();
  }

  private slappIn(tel: Telefon) {
    if (!tel.nyckel) return;
    const svar = this.platser.anmal(tel.nyckel, this.borta());
    if (svar.typ === 'plats') {
      this.mottagare[svar.hund].borja(tel.session);
      this.sag(tel, { t: 'plats', hund: svar.hund, niva: FORRA });
      this.sagLage(tel);
    } else if (svar.typ === 'valj') this.sag(tel, { t: 'valj', lediga: this.platser.lediga(this.borta()) });
    else this.sag(tel, { t: 'fullt' });
  }

  private borta() {
    return [this.status(0) === 'borta', this.status(1) === 'borta'];
  }

  /** De som väljer eller väntar får veta vad som är ledigt. */
  private meddelaLediga() {
    for (const t of this.telefoner) if (t.nyckel && this.platser.hundFor(t.nyckel) === null) this.slappIn(t);
  }

  private sagLage(tel: Telefon) {
    const hund = this.platser.hundFor(tel.nyckel);
    if (hund !== null) this.sag(tel, { t: 'lage', ikon: this.pausad ? 'paus' : this.hjalp[hund] ? 'hjalp' : 'spel', farg: HUNDAR[hund].farg });
  }

  sattPausad(pausad: boolean) {
    if (pausad === this.pausad) return;
    this.pausad = pausad;
    for (const t of this.telefoner) this.sagLage(t);
  }

  /** Visar en stor bild på telefonen för den hund som har något att göra. */
  sattHjalp(hund: HundNr, pa: boolean) {
    if (this.hjalp[hund] === pa) return;
    this.hjalp[hund] = pa;
    for (const t of this.telefoner) this.sagLage(t);
  }

  /** Släpper en hund så att en annan telefon kan ta över den. */
  slapp(hund: HundNr) {
    const nyckel = this.platser.platser[hund]?.nyckel;
    if (!nyckel) return;
    this.platser.slapp(hund);
    const tel = this.telefonFor(nyckel);
    // Den gamla telefonen får trycka själv för att komma in igen, annars skulle den ta platsen direkt.
    if (tel) {
      tel.nyckel = '';
      this.sag(tel, { t: 'slappt' });
    }
    this.meddelaLediga();
    this.onAndring();
  }

  status(hund: HundNr): Status {
    const plats = this.platser.platser[hund];
    if (!plats) return 'ledig';
    const tel = this.telefonFor(plats.nyckel);
    return tel && !tel.dold && this.nu() - tel.hord < INST.nat.pausaEfter ? 'ansluten' : 'borta';
  }

  info(hund: HundNr) {
    const plats = this.platser.platser[hund];
    const m = this.mottagare[hund];
    return { tjanst: (plats && this.telefonFor(plats.nyckel)?.lank.tjanst) ?? '–', svarstid: Math.round(m.svarstid), tappade: m.tappade };
  }

  /** Hunden skäller, och då hörs den ur sin egen telefon. Det går den snabba vägen: ett skall som kommer bort gör ingenting, men ett som kommer för sent låter fel. */
  skall(hund: HundNr) {
    const plats = this.platser.platser[hund], tel = plats && this.telefonFor(plats.nyckel);
    if (tel && !tel.dold) tel.lank.snabbt(['skall']);
  }

  private puls() {
    for (const t of this.telefoner) {
      t.lank.snabbt(['puls']);
      const tyst = this.nu() - t.hord;
      if (tyst > INST.nat.slappValjare && this.platser.hundFor(t.nyckel) === null) {
        t.lank.stang();
        this.bort(t);
      }
    }
    const borta = [...this.borta(), ...this.platser.lediga()].join();
    if (borta !== this.bortaNyss) {
      this.bortaNyss = borta;
      this.meddelaLediga();
    }
    // Reserven öppnas om någon har saknats för länge, och får sedan vara kvar.
    if (!this.harReserv) {
      const alla = this.status(0) === 'ansluten' && this.status(1) === 'ansluten';
      this.utanKontakt = alla ? 0 : this.utanKontakt + INST.nat.pulsMs;
      if (this.utanKontakt >= INST.nat.reservEfterMs) this.starta(trystero);
    }
  }
}
