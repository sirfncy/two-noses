import { INST } from '../installningar';
import { HUNDAR } from '../karaktarer';
import { byggPlatta } from '../plattan';
import type { HundNr } from '../regler/platser';
import { STILLA, type Styrning } from '../regler/styrning';
import { TANGENTHUND } from './tangentbord';

const smal = () => Math.min(screen.width, screen.height) < INST.telefonspel.bredd, bara = () => matchMedia('(pointer: coarse) and (hover: none)').matches;
/** Är spelet öppnat på en telefon? */
export const arTelefon = () => bara() && smal();
/** Eller på en surfplatta? En iPad med tangentbord säger att den är en Mac med mus, men ingen Mac har en pekskärm. En dator och en tv är bara spelskärmar. */
export const arSurfplatta = () => !smal() && navigator.maxTouchPoints > 0 && (bara() || /iPad|Macintosh/.test(navigator.userAgent));

/**
 * Spak och knappar ovanpå spelet när det körs på en telefon eller en surfplatta. Det är samma kontroll som på telefonens egen sida, men mindre, lite genomskinlig och nere i hörnen, där tummarna är.
 * Spaken flyttar sig dit tummen landar. Den som spelar så styr en av hundarna, och datorn eller en väns telefon har den andra.
 *
 * En surfplatta kan också stå på bordet och bara vara skärm. Har en telefon den ena hunden tar datorn därför den andra, tills någon rör skärmen (`vald`).
 */
export class Pekstyrning {
  readonly styr = { x: 0, z: 0, hopp: 0, formaga: 0, haller: false, hallerHopp: false };
  hund: HundNr = TANGENTHUND;
  private rot = document.createElement('div');
  private platta: ReturnType<typeof byggPlatta> | null = null;
  private byggd: HundNr | null = null;
  private forr = { hopp: 0, formaga: 0 };
  private syns = false;
  /** Har någon visat att den spelar på skärmen? På en telefon är det alltid så. */
  vald: boolean;
  private still = 0;

  constructor(readonly surfplatta: boolean, private tillbakaTillSkalen: () => void) {
    this.vald = !surfplatta;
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

  /** Någon rör skärmen, eller har valt sin hund på den. */
  rord() {
    this.vald = true;
    this.still = 0;
  }
  /** Har ingen rört skärmen på länge, fast någon annan spelar, tar datorn över hunden igen. Bara tiden när det går att styra räknas. */
  vila(dt: number, annan: boolean) {
    const { x, z, haller, hallerHopp } = this.styr;
    this.still = !this.syns || x || z || haller || hallerHopp ? 0 : this.still + dt;
    if (this.surfplatta && annan && this.still > INST.kompis.taTillbaka) this.vald = false;
  }

  /** Syns bara när det går att styra. När den göms släpps allt, så att hunden inte springer vidare. */
  visa(ja: boolean) {
    if (ja && this.byggd !== this.hund) {
      this.platta = byggPlatta(this.rot, HUNDAR[this.hund], this, { radie: INST.telefonspel.radie[+this.surfplatta] });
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
