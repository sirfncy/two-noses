import { INST } from '../installningar';
import { slumpen } from './degrummet';
import type { Mal } from './bana';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import type { Glid, Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * De två kontrollrummen: runda glaskulor där en hund sitter och hjälper vännen på golvet.
 * I den första styr den lilla en gripklo som lyfter den stora. I den andra trycker den stora på en press, så att grädde sprutar ut och blir en trappa för den lilla.
 */
const F = INST.fabrik, DT = INST.steg;
const mjuk = (f: number, a: number, b: number) => { const q = Math.max(0, Math.min(1, (f - a) / (b - a))); return q * q * (3 - 2 * q); };
const mot = (nu: number, mal: number, max: number) => nu + Math.max(-max, Math.min(max, mal - nu));

export interface Klodata {
  /** Glaskulan åker på en skena och stannar på tre ställen. På det första hoppar man in och på det sista hoppar man ut. */
  stopp: [P3, P3, P3];
  r: number;
  /** Så långt når armen: i x mellan de två, och i z så här långt åt var sitt håll från kulan. */
  nar: [x0: number, x1: number, z: number];
  /** Golven där vännen kan ställas ner, ett för varje hållplats: x, halva bredden, z från och till, och höjden. */
  golv: { x: number; b: number; fran: number; till: number; y: number }[];
  /** Dit datorn bär sin vän, från den första och den andra hållplatsen. */
  mal: [x: number, z: number][];
  ut: P3;
}
/** Formerna som pressen stansar ut. Den sista passar inte i något av hålen. */
export type Form = 'ben' | 'stjarna' | 'hjarta' | 'blomma';
export interface Pressdata {
  /** Bordet med formarna. Den stora håller i kanten så att det snurrar, och stannar när den släpper. */
  bord: { x: number; z: number; r: number };
  former: Form[];
  /** Hålen i porten, från vänster till höger. */
  port: { x: number; z: number; b: number; hal: Form[] };
}
/** Så högt upp ligger skivan på bordet vid pressen. */
const SKIVA = 1.18;
/** Pressen: den stora vrider fram rätt form på golvet och den lilla trycker till uppe i kulan. Geléfiguren flyger iväg till sitt hål i porten, och när alla sitter går den upp. */
export class Pressen implements Tillagg {
  /** Hur långt bordet har snurrat, i antal formar. Ett helt tal betyder att en form ligger rätt under pressen. */
  varv = 0;
  /** Hur långt ner pressen är, 0–1, och om den är på väg. */
  y = 0;
  lage: 'uppe' | 'ner' | 'upp' = 'uppe';
  /** Figuren som är i luften. Passar den inte studsar den av porten och trillar. */
  flyger: { form: Form; t: number; fran: P3; till: P3; passar: boolean; hal: number } | null = null;
  readonly fyllt: boolean[];
  klar = false;
  /** Porten sjunker ner i golvet när den är full. */
  sjunkit = 0;
  private form;
  /** Sekunder kvar som bordet står still med en form under pressen, och hur länge någon har hållit i det. */
  private star = 0;
  hallit = 0;
  /** Fel former i porten, och rätta former som snurrade förbi. För varje gång står bordet still längre när rätt form ligger där. */
  missar = 0;
  /** Efter en form som inte passar vilar pressen tills nästa rätta form, så att bordet hinner snurra vidare även för den som trycker hela tiden. */
  private vilar = 0;
  /** Sitter vännen i kulan vid pressen? Innan dess gör det inget att formerna går förbi. */
  redo = false;
  constructor(private rum: Rum, readonly d: Pressdata) {
    this.klar = rum.bygg.lost('pressen');
    this.sjunkit = +this.klar;
    this.fyllt = d.port.hal.map(() => this.klar);
    rum.bygg.rund(d.bord.x, SKIVA, d.bord.z, d.bord.r, SKIVA, true);
    this.form = rum.bygg.block({ x: d.port.x, topp: 5, z: d.port.z, b: d.port.b * 2, h: 5.5, d: 0.6, typ: 'mur' });
    this.form.form.setEnabled(!this.klar);
  }
  get snurrar() {
    return this.rum.v.hundar[this.rum.v.med('klibb')].fast === 'bordet';
  }
  /** Formen som ligger under pressen, eller null medan bordet är på väg mellan två. */
  get under(): Form | null {
    const n = Math.round(this.varv), l = this.d.former.length;
    return Math.abs(this.varv - n) < 0.12 ? this.d.former[((n % l) + l) % l] : null;
  }
  /** Saknas formen under pressen i porten? */
  get passar() {
    const u = this.under;
    return u !== null && this.d.port.hal.some((h, k) => h === u && !this.fyllt[k]);
  }
  /** Den i kulan trycker på knappen. */
  tryck() {
    if (this.klar || this.lage !== 'uppe' || this.flyger || (this.vilar > 0 && !this.passar)) return;
    this.lage = 'ner';
    this.rum.bygg.hand('fabrik:pressner', this.d.bord.x, 3, this.d.bord.z);
    // Den som sitter på bordet, precis under pressen, far iväg som en blöt tvål.
    const { x, z, r } = this.d.bord;
    this.rum.v.hundar.forEach((h, i) => this.uppe(h) && Math.hypot(h.x - x - r * 0.62, h.z - z) < 1.2 && this.rum.kasta(i as 0 | 1, [x + r + 1.5, 0, z + 1.7], { hojd: 1.1, tid: 0.5, varv: 1 }));
  }
  /** Står hunden uppe på bordet? */
  private uppe(h: HundLage) {
    const { x, z, r } = this.d.bord;
    return !h.ombord && h.y > SKIVA - 0.15 && h.y < SKIVA + 0.3 && Math.hypot(h.x - x, h.z - z) < r;
  }
  steg() {
    const { d, rum } = this;
    if (this.klar) return void (this.sjunkit = Math.min(1, this.sjunkit + DT / 1.1));
    // Bordet går bara åt ett håll. Det stannar till vid varje form, så att man hinner släppa, och glider alltid vidare till nästa när någon släpper däremellan.
    this.hallit = this.snurrar ? this.hallit + DT : 0;
    this.vilar = Math.max(0, this.vilar - DT);
    if (this.lage === 'uppe' && this.y < 0.1) {
      const forr = Math.floor(this.varv + 0.001), fore = this.varv;
      if (this.star > 0) this.star -= DT;
      else if (this.snurrar) {
        if (this.varv === Math.floor(this.varv) && this.redo && this.passar && this.hallit > 1) this.missar++;
        this.varv += F.press.varv * DT;
      }
      else if (this.varv - Math.floor(this.varv) > 0.02) this.varv = Math.min(Math.ceil(this.varv), this.varv + F.press.varv * DT);
      if (Math.floor(this.varv + 0.001) > forr) {
        this.varv = Math.floor(this.varv + 0.001);
        this.star = F.press.stannar + (this.passar ? Math.min(INST.fabrik.mest, this.missar) * F.press.latt : 0);
        rum.bygg.hand('fabrik:tick', d.bord.x, 0.8, d.bord.z);
      }
      // Den som står på bordet åker karusell.
      const vrid = ((this.varv - fore) * 2 * Math.PI) / d.former.length;
      if (vrid) rum.v.hundar.forEach((h, i) => {
        if (!this.uppe(h) || !h.paMarken) return;
        rum.bygg.skjuts(i as 0 | 1, ((h.z - d.bord.z) * vrid) / DT, (-(h.x - d.bord.x) * vrid) / DT);
        h.vinkel += vrid;
      });
    }
    if (this.lage === 'ner' && (this.y = Math.min(1, this.y + DT / 0.16)) >= 1) {
      this.lage = 'upp';
      const form = this.under, k = form ? d.port.hal.findIndex((h, n) => h === form && !this.fyllt[n]) : -1, passar = k >= 0;
      if (!passar) this.vilar = F.press.vilar;
      rum.bygg.hand('fabrik:press', d.bord.x + d.bord.r * 0.62, 0.7, d.bord.z);
      if (form) this.flyger = { form, t: 0, fran: [d.bord.x + d.bord.r * 0.62, 0.8, d.bord.z], till: this.halet(passar ? k : Math.floor(slumpen(Math.round(this.varv)) * d.port.hal.length)), passar, hal: k };
    } else if (this.lage === 'upp' && (this.y = Math.max(0, this.y - DT / 0.7)) <= 0) this.lage = 'uppe';
    const q = this.flyger;
    if (!q) return;
    const forr = q.t;
    q.t += DT / F.press.flyger;
    if (forr < 1 && q.t >= 1) {
      rum.bygg.hand(q.passar ? 'fabrik:iporten' : 'fabrik:boing', ...q.till);
      if (q.passar) {
        this.fyllt[q.hal] = true;
        this.flyger = null;
        rum.bygg.framsteg();
      } else this.missar++;
    } else if (q.t >= 2.2) this.flyger = null;
    if (!this.fyllt.every(Boolean)) return;
    this.klar = true;
    this.form.form.setEnabled(false);
    rum.bygg.hand('fabrik:portner', d.port.x, 1.2, d.port.z);
  }
  /** Mitten av ett hål i porten. */
  halet(k: number): P3 {
    const { x, z, b, hal } = this.d.port;
    return [x + (k - (hal.length - 1) / 2) * ((b * 2) / hal.length), 1.35, z + 0.35];
  }
  grepp() {
    // Från golvet, för ingen kan snurra bordet som den själv står på.
    return this.klar || this.uppe(this.rum.v.hundar[this.rum.v.med('klibb')]) ? [] : [{ id: 'bordet', x: this.d.bord.x, z: this.d.bord.z, r: this.d.bord.r }];
  }
  runt(): [number, number, number][] {
    return [[this.d.bord.x, this.d.bord.z, this.d.bord.r]];
  }
  glider(): Glid[] {
    return [[this, ['varv', 'y', 'sjunkit']], ...(this.flyger ? [[this.flyger, ['t']] as Glid] : [])];
  }
  losta() {
    return this.klar ? ['pressen'] : [];
  }
}

export class Klon implements Tillagg {
  readonly klo;
  /** nr är hållplatsen kulan står vid, och f hur långt den har åkt mot nästa. */
  readonly kula = { nr: 0, f: 0, inne: false, fart: 0 };
  klar = false;
  /** Tomma nyp och tapp över gapet. För varje gång når klon längre, och efter två öppnar den sig inte över gapet. */
  missar = 0;
  private form;
  private lock = 0;
  private paus = 0;
  /** Där vännen lyftes. Precis där ställs den inte ner igen. */
  private tog: [number, number] = [0, 0];
  constructor(private rum: Rum, readonly d: Klodata, private press: Pressen) {
    this.klar = rum.bygg.lost('klon');
    if (this.klar) this.kula.nr = 2;
    const [x, y, z] = this.plats;
    this.klo = { x: x - 6, z: z - 5, y: y + F.klo.tak, vx: 0, vz: 0, lage: 'fri' as 'fri' | 'ner' | 'upp', har: false, /** Hur mycket det som hänger i klon svänger. */ gx: 0, gz: 0, sx: 0, sz: 0, /** 0 är öppen och 1 är stängd. */ grip: 0 };
    this.form = rum.bygg.rund(x, y + 3, z, d.r, 3, true);
    // Där skenan når golvet går den att kliva över.
    for (const [z0, z1, topp] of [[-167, -167.9, 0.5], [-167.9, -168.8, 0.4], [-168.8, -171.9, 0.24]]) rum.bygg.block({ x: d.stopp[2][0], topp, z: (z0 + z1) / 2, b: 1.9, h: topp, d: z0 - z1, typ: 'hylla' });
  }
  get plats(): P3 {
    const { nr, f } = this.kula, a = this.d.stopp[nr], b = this.d.stopp[Math.min(2, nr + 1)], q = mjuk(f, 0, 1);
    return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q];
  }
  /** Här ställer man sig för att hoppa in. */
  get dorr(): [number, number] {
    const [x, , z] = this.d.stopp[0], r = this.d.r + 0.9;
    return [x - r * 0.62, z + r * 0.78];
  }
  /** Golvet under en plats: höjden, eller null över skumgodiset. */
  golv(x: number, z: number) {
    return this.d.golv[this.golvnr(x, z)]?.y ?? null;
  }
  private golvnr(x: number, z: number) {
    return this.d.golv.findIndex((q) => Math.abs(x - q.x) < q.b && z < q.fran && z > q.till);
  }
  /** Har vännen kommit till golvet bortom hållplatsen? */
  get over() {
    const k = this.rum.v.hundar[this.bar], nasta = this.d.golv[this.kula.nr + 1];
    // Den får gärna hoppa där borta. Annars slocknade ringen vid spaken för varje hopp.
    return this.kula.nr < 2 && !this.klo.har && !k.bubbla && !this.rum.flyger(this.bar) && k.y > nasta.y - 0.3 && k.z < nasta.fran;
  }
  /** Går det att hoppa in? Inte förrän grinden i den sista muren är öppen, för den som sitter i kulan kan inte hjälpa vännen igenom. */
  get oppen() {
    return !this.kula.inne && !this.klar && this.rum.klart('lak2');
  }
  /** Bakom kulan står masten, så därifrån hoppar ingen in. */
  handling(h: HundLage, i: 0 | 1) {
    if (!this.oppen || this.rum.v.typer[i].storlek !== 'liten') return null;
    const [x, y, z] = this.plats;
    return Math.abs(h.y - y) < 1 && h.z > z - this.d.r * 0.4 && Math.hypot(h.x - x, h.z - z) < this.d.r + 1.5 ? ({ typ: 'egen', id: 'klon' } as const) : null;
  }
  gor(_h: HundLage, i: 0 | 1, id: string) {
    if (id !== 'klon') return;
    const [x, y, z] = this.plats;
    this.kula.inne = true;
    this.paus = 0.9;
    this.rum.kasta(i, [x, y + 0.7, z], { hojd: 1.3, tid: 0.5 });
    this.rum.bygg.hand('fabrik:pod', x, y, z, i);
    this.rum.bygg.framsteg();
  }
  private get bar() {
    return this.rum.v.med('klibb');
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const { kula, klo } = this, { v, bygg } = this.rum;
    if (kula.inne && v.typer[i].storlek === 'liten') {
      const [x, y, z] = this.plats;
      Object.assign(h, { x, y: y + 0.7, z, vx: 0, vz: 0, vy: 0, ombord: 'klon', paMarken: false });
      const { bord } = this.press.d, d = (kula.nr < 2 ? Math.atan2(klo.x - x, klo.z - z) : Math.atan2(bord.x - x, bord.z - z)) - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, DT * 6);
      this.styrKlon(s);
      this.press.redo = kula.nr >= 2;
      // Vid den sista hållplatsen är klon hopfälld, och samma knapp trycker ner pressen i stället.
      if (kula.nr >= 2 && s.formaga > 0) this.press.tryck();
      // Locket går upp först, och sedan hoppar den ut.
      if (kula.nr >= 2 && this.press.klar && (this.lock += DT) >= F.lock) {
        kula.inne = false;
        this.klar = true;
        this.rum.kasta(i, this.d.ut, { hojd: 1.4, tid: 0.55 });
        bygg.hand('fabrik:podframme', x, y, z, i);
        bygg.framsteg();
      }
      return true;
    }
    if (klo.har && i === this.bar) {
      Object.assign(h, { x: klo.x + klo.gx, y: klo.y - F.klo.hang + (klo.gx ** 2 + klo.gz ** 2) * 0.16, z: klo.z + klo.gz, vx: 0, vz: 0, ombord: '', paMarken: false, fast: '', knuffar: false, hallerFormaga: false });
      // Den sprattlar med benen.
      h.vy = Math.sin(v.stegNr * 0.16) * 3;
      klo.sx += s.x * 5 * DT;
      klo.sz += s.z * 5 * DT;
      if (s.formaga > 0) bygg.hand('fabrik:spratt', h.x, h.y, h.z, i);
      return true;
    }
    return false;
  }
  private styrKlon(s: Styrning) {
    // På väg upp går den också att styra. Annars står klon still för den som trycker hela tiden.
    const { klo, d, kula } = this, l = Math.hypot(s.x, s.z), k = (l > 1 ? 1 / l : 1) * F.klo.fart, fri = klo.lage === 'fri' && kula.nr < 2, gar = klo.lage !== 'ner' && kula.nr < 2, [, , pz] = this.plats, [x0, x1, z] = d.nar;
    this.paus -= DT;
    const vx = gar ? s.x * k : 0, vz = gar ? s.z * k : 0, fx = klo.vx, fz = klo.vz;
    klo.vx += (vx - klo.vx) * Math.min(1, DT * 6);
    klo.vz += (vz - klo.vz) * Math.min(1, DT * 6);
    // Armen följer med när kulan åker.
    klo.x = Math.max(x0, Math.min(x1, klo.x + klo.vx * DT));
    klo.z = Math.max(pz - z, Math.min(pz + z * 0.35, klo.z + klo.vz * DT - (kula.f > 0 ? kula.fart * DT * 0.8 : 0)));
    // Det som hänger släpar efter och svänger.
    klo.sx += (-klo.gx * 26 - klo.sx * 1.8) * DT - (klo.vx - fx) * 0.42;
    klo.sz += (-klo.gz * 26 - klo.sz * 1.8) * DT - (klo.vz - fz) * 0.42;
    klo.gx = Math.max(-1.3, Math.min(1.3, klo.gx + klo.sx * DT));
    klo.gz = Math.max(-1.3, Math.min(1.3, klo.gz + klo.sz * DT));
    if (s.formaga <= 0 || !fri || this.paus > 0 || kula.f > 0) return;
    this.paus = F.klo.paus;
    if (klo.har) {
      // Där vännen lyftes ställs den inte ner igen, och över gapet släpper klon bara de två första gångerna. Så är den aldrig svår att få över, inte ens för den som trycker hela tiden.
      const nr = this.golvnr(klo.x, klo.z), hemma = nr === kula.nr, bort = Math.hypot(klo.x - this.tog[0], klo.z - this.tog[1]) > F.klo.kvar;
      if ((nr < 0 || hemma) && (this.missar > 1 || !bort)) return this.rum.bygg.hand('fabrik:kloklick', klo.x, klo.y, klo.z);
      if (nr < 0 || hemma) this.missar++;
      if (nr < 0) this.slapp(null);
      else klo.lage = 'ner';
    } else klo.lage = 'ner';
    this.rum.bygg.hand('fabrik:kloner', klo.x, klo.y, klo.z);
  }
  /** Så nära vännen räcker det att klon är. */
  private get tar() {
    return F.klo.tar + Math.min(INST.fabrik.mest, this.missar) * F.klo.latt;
  }
  /** Skulle klon få tag i vännen om någon tryckte nu? Knappen i bilden visar samma svar. */
  get nar() {
    const k = this.rum.v.hundar[this.bar], { klo } = this;
    return !klo.har && this.gripbar && Math.hypot(k.x - klo.x, k.z - klo.z) < this.tar;
  }
  /** Går vännen att lyfta? Den får gärna hoppa under tiden. Den som redan är framme på nästa golv får stå kvar där. */
  private get gripbar() {
    const k = this.rum.v.hundar[this.bar], golv = this.golv(k.x, k.z);
    return !k.ombord && !k.bubbla && !this.rum.flyger(this.bar) && golv !== null && this.golvnr(k.x, k.z) === this.kula.nr && k.y > golv - 0.3 && k.y < golv + 2.4;
  }
  /** Öppnar klon. Över golvet står vännen kvar, och över gapet faller den ner i det mjuka och studsar tillbaka. */
  private slapp(golv: number | null) {
    const { klo } = this, i = this.bar, h = this.rum.v.hundar[i];
    klo.har = false;
    Object.assign(h, { vy: 0, paMarken: golv !== null });
    if (golv !== null) h.y = golv;
    this.rum.bygg.hand('fabrik:kloslapp', h.x, h.y, h.z, i);
    if (golv !== null) this.rum.bygg.framsteg();
  }
  steg() {
    const { klo, kula, rum } = this, k = rum.v.hundar[this.bar], tak = this.plats[1] + F.klo.tak;
    if (klo.lage === 'ner') {
      const nara = Math.hypot(k.x - klo.x, k.z - klo.z), over = this.nar;
      // Står vännen nästan rätt söker klon sig dit själv.
      const sok = (9 + this.missar * 2) * DT;
      if (over) (klo.x = mot(klo.x, k.x, sok)), (klo.z = mot(klo.z, k.z, sok));
      const golv = this.golv(klo.x, klo.z), botten = (over ? k.y : golv ?? -0.6) + F.klo.hang;
      klo.y = Math.max(botten, klo.y - F.klo.ner * (klo.har ? 0.6 : 1) * DT);
      if (klo.y <= botten) {
        klo.lage = 'upp';
        if (klo.har) this.slapp(golv ?? 0);
        else if (over && nara < 1.2) {
          klo.har = true;
          this.tog = [klo.x, klo.z];
          Object.assign(klo, { gx: k.x - klo.x, gz: k.z - klo.z, sx: 0, sz: 0 });
          rum.bygg.hand('fabrik:klotag', k.x, k.y + 1, k.z, this.bar);
          rum.bygg.framsteg();
        } else {
          if (kula.inne && !this.over) this.missar++;
          rum.bygg.hand('fabrik:kloklick', klo.x, klo.y, klo.z);
        }
      }
    } else if (klo.lage === 'upp') {
      klo.y = Math.min(tak, klo.y + F.klo.upp * DT);
      if (klo.y >= tak) klo.lage = 'fri';
    } else klo.y = mot(klo.y, tak, 5 * DT);
    klo.grip = mot(klo.grip, klo.har ? 1 : klo.lage === 'upp' && klo.y < tak - 2.5 ? 0.8 : 0, DT * 5);
    // När vännen är över drar den i sin spak, och då åker kulan efter till nästa hållplats.
    const pa = kula.f > 0 || (kula.inne && kula.nr < 2 && klo.lage === 'fri' && this.over && rum.drivs(`kran${kula.nr + 1}`)), kvar = this.stracka * (1 - kula.f);
    kula.fart = mot(kula.fart, pa ? Math.min(F.klo.skena, 1.2 + kvar * 2.2) : 0, DT * 9);
    if (!pa || kula.nr > 1) return;
    if (kula.f === 0) rum.bygg.hand('fabrik:kranaker', ...this.plats);
    kula.f += (kula.fart * DT) / this.stracka;
    if (kula.f >= 1) {
      kula.f = 0;
      kula.fart = 0;
      kula.nr++;
      this.missar >>= 1;
      rum.bygg.hand('fabrik:kranframme', ...this.plats);
      rum.bygg.framsteg();
    }
    const [x, y, z] = this.plats;
    this.form.form.setTranslation({ x, y: y + 1.5, z });
  }
  private get stracka() {
    const a = this.d.stopp[this.kula.nr], b = this.d.stopp[Math.min(2, this.kula.nr + 1)];
    return Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  }
  kompis(i: 0 | 1, s: Styrning) {
    const { klo, kula } = this, { v } = this.rum;
    if (klo.har && i === this.bar) return s;
    if (!kula.inne || v.typer[i].storlek !== 'liten') return null;
    if (kula.nr > 1) {
      // Den väntar tills vännen har släppt bordet. Släpper vännen aldrig trycker den ändå när rätt form ligger där.
      if (this.press.passar && (!this.press.snurrar || this.press.hallit > 5) && !this.press.flyger && v.stegNr % 20 === 0) s.formaga = 1;
      return s;
    }
    if (this.over || klo.lage === 'ner' || kula.f > 0) return s;
    const k = v.hundar[this.bar], redo = klo.har || this.gripbar, [x, z] = klo.har ? this.d.mal[kula.nr] : [k.x, k.z], dx = x - klo.x, dz = z - klo.z, d = Math.hypot(dx, dz);
    if (!redo) return s;
    s.x = Math.max(-1, Math.min(1, dx * 0.55));
    s.z = Math.max(-1, Math.min(1, dz * 0.55));
    if (d < 0.7 && klo.lage === 'fri' && Math.hypot(klo.vx, klo.vz) < 3.5) s.formaga = 1;
    return s;
  }
  runt(): [number, number, number][] {
    const [x, , z] = this.plats;
    return [[x, z, this.d.r]];
  }
  /** När kulan är framme börjar `f` om från noll vid nästa hållplats, och dit glider den inte. */
  glider(): Glid[] {
    return [[this.klo, ['x', 'y', 'z', 'gx', 'gz', 'grip']], ...(this.kula.f > 0 ? [[this.kula, ['f']] as Glid] : [])];
  }
  losta() {
    return this.klar ? ['klon'] : [];
  }
}

export interface Spritsdata {
  /** Kulan där den stora sitter. Den lyfts till sist upp som en hiss. */
  kula: { x: number; z: number; r: number };
  topp: number;
  /** Gräddklickarna, i den ordning de sprutas. */
  klickar: { x: number; z: number; topp: number; r: number }[];
  ut: P3;
}
export class Spritsen implements Tillagg {
  inne = false;
  klar = false;
  /** Hur långt pressen är nere, 0–1. */
  tryck = 0;
  /** Hur full varje klick är, 0–1. */
  readonly fyllt: number[];
  /** Hur mycket varje klick har sjunkit ihop, 0–1, och hur länge den har stått färdig. */
  readonly platt: number[];
  private stod: number[];
  /** Klicken som munstycket är vid, och den som den lilla senast stod på. */
  nr = 0;
  private fot = -1;
  /** Hur många gånger ett trappsteg har sjunkit ihop innan den lilla hann vidare. */
  missar = 0;
  readonly munstycke: { x: number; y: number; z: number };
  hiss = 0;
  sprutar = false;
  private former;
  private lock = 0;
  private kulform;
  private pelare;
  constructor(private rum: Rum, readonly d: Spritsdata) {
    this.klar = rum.bygg.lost('spritsen');
    this.hiss = +this.klar;
    this.fyllt = d.klickar.map(() => +this.klar);
    this.platt = d.klickar.map(() => 0);
    this.stod = d.klickar.map(() => 0);
    if (this.klar) this.nr = d.klickar.length;
    this.former = d.klickar.map((q, n) => { const f = rum.bygg.rund(q.x, 0, q.z, q.r, q.topp + 0.6, this.klar); this.flytta(f, n); return f; });
    this.munstycke = { ...this.overKlick(0) };
    this.kulform = rum.bygg.rund(d.kula.x, 3 + this.hiss * d.topp, d.kula.z, d.kula.r, 3, true);
    // Pelaren som hissen reser sig på.
    this.pelare = rum.bygg.rund(d.kula.x, d.topp, d.kula.z, 0.66, d.topp, this.klar);
  }
  /** Hur hög en klick är just nu. */
  hojd(n: number) {
    return this.d.klickar[n].topp * this.fyllt[n] * (1 - (1 - F.sprits.kvar) * this.platt[n]);
  }
  /** Hur mycket den skakar strax innan den sjunker, 0–1. */
  skakar(n: number) {
    return this.fyllt[n] < 1 || this.platt[n] > 0 || this.klar || this.hiss > 0 ? 0 : Math.max(0, Math.min(1, 1 - (this.star - this.stod[n]) / 0.6));
  }
  private get star() {
    return F.sprits.star + Math.min(INST.fabrik.mest, this.missar) * F.sprits.latt;
  }
  /** Har den lilla kommit ända upp på våningen? */
  private get uppe() {
    const h = this.rum.v.hundar[this.rum.v.med('skall')];
    return h.y > this.d.topp - 0.4 && h.z < this.d.klickar.at(-1)!.z - 1;
  }
  private overKlick(n: number) {
    const q = this.d.klickar[Math.min(n, this.d.klickar.length - 1)];
    return { x: q.x, y: (n < this.fyllt.length ? this.hojd(n) : q.topp) + 1.1, z: q.z };
  }
  private flytta(f: { form: { setTranslation(p: { x: number; y: number; z: number }): void } }, n: number) {
    const q = this.d.klickar[n];
    f.form.setTranslation({ x: q.x, y: this.hojd(n) - (q.topp + 0.6) / 2, z: q.z });
  }
  get dorr(): [number, number] {
    const { x, z, r } = this.d.kula;
    return [x + (r + 0.9) * 0.62, z + (r + 0.9) * 0.78];
  }
  /** Går det att hoppa in? Inte förrän grinden i muren bakom är öppen, för den som sitter i kulan kan inte dra i spaken och släppa igenom vännen. */
  get oppen() {
    return !this.inne && !this.klar && this.rum.klart('bytet');
  }
  handling(h: HundLage, i: 0 | 1) {
    const { x, z, r } = this.d.kula;
    return this.oppen && this.rum.v.typer[i].storlek === 'stor' && Math.abs(h.y) < 1 && h.z > z - r * 0.4 && Math.hypot(h.x - x, h.z - z) < r + 1.7 ? ({ typ: 'egen', id: 'spritsen' } as const) : null;
  }
  gor(_h: HundLage, i: 0 | 1, id: string) {
    if (id !== 'spritsen') return;
    this.inne = true;
    this.rum.kasta(i, [this.d.kula.x, 0.7, this.d.kula.z], { hojd: 1.3, tid: 0.5 });
    this.rum.bygg.hand('fabrik:pod', this.d.kula.x, 0, this.d.kula.z, i);
    this.rum.bygg.framsteg();
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const { v, bygg } = this.rum, { kula, klickar, topp } = this.d;
    if (!this.inne || v.typer[i].storlek !== 'stor') return false;
    Object.assign(h, { x: kula.x, y: 0.7 + this.hiss * topp, z: kula.z, vx: 0, vz: 0, vy: 0, ombord: 'spritsen', paMarken: false });
    const d = 1.86 - h.vinkel;
    h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, DT * 6);
    const n = this.nr, tryck = s.hallerFormaga && n < klickar.length, mal = this.overKlick(n), m = this.munstycke;
    const framme = Math.hypot(m.x - mal.x, m.z - mal.z) < 0.15, spruta = tryck && framme;
    h.hallerFormaga = tryck;
    // Munstycket flyttar sig själv till nästa plats så fort en klick är full.
    const l = Math.hypot(mal.x - m.x, mal.z - m.z), k = l > 0 ? Math.min(1, (F.sprits.flytt * DT) / l) : 0;
    m.x += (mal.x - m.x) * k;
    m.z += (mal.z - m.z) * k;
    m.y += (mal.y - m.y) * Math.min(1, DT * 9);
    if (spruta !== this.sprutar) bygg.hand('fabrik:spruta', m.x, m.y, m.z, undefined, +spruta);
    this.sprutar = spruta;
    this.tryck = mot(this.tryck, spruta ? 0.15 + this.fyllt[n] * 0.85 : 0, DT * (spruta ? 3 : 4.5));
    if (spruta) {
      // Har den sjunkit ihop fluffas den upp igen, och det går fortare än att spruta en ny.
      if (this.fyllt[n] < 1) this.fyllt[n] = Math.min(1, this.fyllt[n] + DT / F.sprits.klick);
      else this.platt[n] = Math.max(0, this.platt[n] - (DT * 2) / F.sprits.klick);
      this.stod[n] = 0;
      this.former[n].form.setEnabled(this.fyllt[n] > 0.25);
      this.flytta(this.former[n], n);
      if (this.fyllt[n] >= 1 && this.platt[n] <= 0) {
        bygg.hand('fabrik:gradde', klickar[n].x, klickar[n].topp, klickar[n].z, undefined, n);
        bygg.framsteg();
      }
    }
    if (this.hiss >= 1 && (this.lock += DT) >= F.lock) {
      this.inne = false;
      this.klar = true;
      this.rum.kasta(i, this.d.ut, { hojd: 2.2, tid: 0.75 });
      bygg.hand('fabrik:podframme', kula.x, topp, kula.z, i);
      bygg.framsteg();
    }
    return true;
  }
  steg() {
    const { v, bygg } = this.rum, { klickar, topp, kula } = this.d;
    this.sjunk();
    // Den som står där grädden växer flyttas varsamt åt sidan.
    klickar.forEach((q, n) => {
      if (this.fyllt[n] <= 0 || (this.fyllt[n] >= 1 && !(this.sprutar && n === this.nr))) return;
      v.hundar.forEach((h, i) => {
        const dx = h.x - q.x, dz = h.z - q.z, d = Math.hypot(dx, dz) || 1;
        if (!h.ombord && d < q.r + v.typer[i].kropp.radie && h.y < this.hojd(n) - 0.1) bygg.skjuts(i as 0 | 1, (dx / d) * 5, (dz / d) * 5);
      });
    });
    // Hissen går först när den lilla är uppe och ropar. Annars blir vännen kvar nere.
    if (this.inne && this.hiss < 1 && (this.hiss > 0 || (this.uppe && this.rum.drivs('hissen')))) {
      if (this.hiss === 0) bygg.hand('fabrik:hiss', kula.x, 0, kula.z);
      this.hiss = Math.min(1, this.hiss + DT / F.sprits.hiss);
      this.kulform.form.setTranslation({ x: kula.x, y: 1.5 + this.hiss * topp, z: kula.z });
      if (this.hiss >= 1) this.pelare.form.setEnabled(true);
    }
  }
  /** En färdig klick står en liten stund och sjunker sedan ihop, så den lilla får hoppa vidare medan den stora sprutar nästa. När hissen går stelnar de. */
  private sjunk() {
    const { v, bygg } = this.rum, { klickar } = this.d, h = v.hundar[v.med('skall')], sitter = this.inne && !this.klar && this.hiss <= 0;
    if (h.paMarken && !h.ombord) this.fot = klickar.findIndex((q, n) => Math.hypot(h.x - q.x, h.z - q.z) < q.r + 0.3 && h.y > Math.max(0.2, this.hojd(n) - 0.25));
    klickar.forEach((_, n) => {
      const forr = this.platt[n];
      // Kom den lilla upp utan den sista klicken växer den fram ändå, så att trappan är hel för den som ramlar ner.
      if (this.fyllt[n] < 1 && (this.klar || this.hiss > 0)) {
        this.fyllt[n] = Math.min(1, this.fyllt[n] + DT / F.sprits.klick);
        this.former[n].form.setEnabled(this.fyllt[n] > 0.25);
        return this.flytta(this.former[n], n);
      }
      if (this.fyllt[n] < 1 || (this.sprutar && n === this.nr)) return;
      if (!sitter) this.platt[n] = Math.max(0, forr - DT);
      else if ((this.stod[n] += DT) > this.star) {
        this.platt[n] = Math.min(1, forr + DT / F.sprits.sjunker);
        if (forr === 0) bygg.hand('fabrik:sjunker', klickar[n].x, klickar[n].topp, klickar[n].z, undefined, n);
        if (forr < 0.5 && this.platt[n] >= 0.5 && !this.uppe && (n === this.fot || n === this.fot + 1)) this.missar++;
      }
      if (this.platt[n] !== forr) this.flytta(this.former[n], n);
    });
    // Den som står på en klick som fluffas upp följer med den.
    if (this.sprutar && this.fot === this.nr && h.paMarken && !h.ombord) h.y = Math.max(h.y, this.hojd(this.fot) + 0.01);
    // Munstycket går till nästa steg framför den lilla, men gör klart det som det har börjat med. Har steget under honom sjunkit ihop är det det som behövs.
    const fran = this.fot - +(this.fot >= 0 && this.platt[this.fot] > 0.4), behovs = (n: number) => this.fyllt[n] < 1 || this.platt[n] > 0.3;
    if (this.klar || this.hiss > 0 || this.uppe) this.nr = klickar.length;
    else if (!this.sprutar || this.nr < this.fot || !(this.fyllt[this.nr] < 1 || this.platt[this.nr] > 0)) {
      const n = klickar.findIndex((_, k) => k > fran && behovs(k));
      this.nr = n < 0 ? klickar.length : n;
    }
  }
  /** Uppför klickarna, en i taget allt eftersom de blir färdiga, och till sist fram på våningen. */
  uppfor(h: { x: number; y: number; z: number }): Mal {
    const { klickar } = this.d, pa = klickar.findIndex((q, k) => Math.hypot(h.x - q.x, h.z - q.z) < q.r + 0.3 && h.y > Math.max(0.2, this.hojd(k) - 0.25)), n = pa + 1, q = klickar[n];
    if (!q) return { x: -0.4, z: klickar[pa].z - 4.5 };
    if (this.fyllt[n] < 0.9 || this.platt[n] > 0.35) return pa < 0 ? { x: klickar[0].x + 1.6, z: klickar[0].z + 2.8 } : { x: h.x, z: h.z };
    return { x: q.x, z: q.z, nara: 0.25 };
  }
  kompis(i: 0 | 1, s: Styrning) {
    if (!this.inne || this.rum.v.typer[i].storlek !== 'stor') return null;
    // Den ligger aldrig mer än två steg före vännen, annars hinner trappan sjunka ihop.
    s.hallerFormaga = this.nr < this.d.klickar.length && this.nr <= this.fot + 2;
    return s;
  }
  runt(): [number, number, number][] {
    const { kula, klickar } = this.d, runda: [number, number, number][] = [[kula.x, kula.z, kula.r]];
    // Från golvet är klickarna i vägen. För den som är på väg uppför dem är de en trappa.
    if (this.rum.v.hundar.some((h) => !h.ombord && h.y > 0.4 && klickar.some((q) => Math.hypot(h.x - q.x, h.z - q.z) < 1.8))) return runda;
    return [...runda, ...klickar.filter((_, n) => this.fyllt[n] > 0.25).map((q): [number, number, number] => [q.x, q.z, q.r])];
  }
  glider(): Glid[] {
    return [[this, ['tryck', 'hiss']], [this.munstycke, ['x', 'y', 'z']], [this.fyllt, this.fyllt.map((_, n) => `${n}`)], [this.platt, this.platt.map((_, n) => `${n}`)]];
  }
  losta() {
    return this.klar ? ['spritsen'] : [];
  }
}
