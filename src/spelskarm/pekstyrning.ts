import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import { byggPlatta } from '../plattan';
import type { HundNr } from '../regler/platser';
import { STILLA, type Styrning } from '../regler/styrning';
import { TANGENTHUND } from './tangentbord';

/** Är spelet öppnat på en telefon? En surfplatta och en dator är spelskärmar, där styr telefonerna. */
export const arTelefon = () => matchMedia('(pointer: coarse) and (hover: none)').matches && Math.min(screen.width, screen.height) < INST.telefonspel.bredd;

/**
 * Spak och knappar ovanpå spelet när det körs på en telefon. Det är samma kontroll som på telefonens egen sida, men mindre, lite genomskinlig och nere i hörnen, där tummarna är.
 * Spaken flyttar sig dit tummen landar. Den som spelar så styr en av hundarna, och datorn eller en väns telefon har den andra.
 */
export class Pekstyrning {
  readonly styr = { x: 0, z: 0, hopp: 0, formaga: 0, haller: false, hallerHopp: false };
  hund: HundNr = TANGENTHUND;
  private rot = document.createElement('div');
  private platta: ReturnType<typeof byggPlatta> | null = null;
  private byggd: HundNr | null = null;
  private forr = { hopp: 0, formaga: 0 };
  private syns = false;

  constructor(private tillbakaTillSkalen: () => void) {
    this.rot.id = 'pek';
    document.getElementById('skatt')!.before(this.rot);
    // Utan det här börjar telefonen zooma, markera, rulla eller gå tillbaka en sida när tummen drar över skärmen.
    this.rot.addEventListener('touchstart', (e) => !(e.target as Element).closest('button') && e.preventDefault(), { passive: false });
    this.rot.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    for (const h of ['gesturestart', 'contextmenu', 'dblclick', 'selectstart']) document.addEventListener(h, (e) => e.preventDefault());
  }

  /** Läget läses i varje bild, så här behöver inget skickas. */
  skicka() {}
  tillbaka() {
    this.tillbakaTillSkalen();
  }

  /** Syns bara när det går att styra. När den göms släpps allt, så att hunden inte springer vidare. */
  visa(ja: boolean) {
    if (ja && this.byggd !== this.hund) {
      this.platta = byggPlatta(this.rot, HUNDAR[this.hund], this, { radie: INST.telefonspel.radie });
      this.byggd = this.hund;
    }
    if (ja === this.syns) return;
    this.syns = ja;
    this.rot.classList.toggle('fram', ja);
    if (!ja) this.platta?.slapp();
  }

  private vajde = 0;
  /** Hamnar en hund under spaken eller en knapp blir den genomskinlig, så att hunden syns. `platser` är var hundarna är i bilden, i css-pixlar. */
  vaja(t: number, platser: () => [number, number][]) {
    if (!this.syns || t - this.vajde < 100) return;
    this.vajde = t;
    const hundar = platser();
    for (const e of this.rot.querySelectorAll('.spak, .falt')) {
      const q = e.getBoundingClientRect(), r = q.width / 2 + 14;
      e.classList.toggle('vajer', hundar.some(([x, y]) => Math.hypot(x - q.x - q.width / 2, y - q.y - q.height / 2) < r));
    }
  }

  /** Har det tagit stopp och handlingen är det som behövs? Då pulserar knappen. */
  hjalp(ja: boolean) {
    this.rot.classList.toggle('hjalp', ja);
  }

  /** Tryck som ingen har läst ska inte ligga kvar och vänta. */
  glom() {
    this.forr = { hopp: this.styr.hopp, formaga: this.styr.formaga };
  }

  las(hund: HundNr): Styrning {
    if (hund !== this.hund) return STILLA;
    const { x, z, hopp, formaga, haller, hallerHopp } = this.styr, s = { x, z, hopp: hopp - this.forr.hopp, formaga: formaga - this.forr.formaga, hallerFormaga: haller, hallerHopp };
    this.glom();
    return s;
  }
}
