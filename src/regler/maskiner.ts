import { INST } from '../installningar';
import type { Block } from './bana';
import type { Styrning } from './styrning';

export type Punkt = [x: number, z: number];
/** En del av jobbet. Med `byt` hoppar hundarna över till varandras platser när den är klar. */
export type Del = { byt?: boolean } & (
  /** Plöj längs vägen. I gliporna, i meter från början, ska plogen vara uppe. */
  | { gor: 'plog'; vag: Punkt[]; upp?: [fran: number, till: number][] }
  /** Dra åt ett håll medan den andra håller repet spänt. */
  | { gor: 'dra'; mot: Punkt; langd: number }
  /** Kör in med skopan nere, tippa ut lasten, eller stick in skopan och lyft. */
  | { gor: 'lasta' | 'tippa' | 'lyft'; x: number; z: number }
  /** Gräv, ta upp ett rör ur jorden eller lägg ner det. */
  | { gor: 'grav' | 'ta' | 'lagg'; x: number; z: number }
);
/** En maskin för två: den ena kör, den andra sköter redskapet. Skallet startar motorn och klibbet kopplar på redskapet. */
export interface Maskin {
  id: string;
  typ: 'traktor' | 'lastare' | 'gravare';
  x: number;
  z: number;
  /** Vart nosen pekar, som hos hundarna: 0 mot kameran och pi in i bilden. */
  vinkel: number;
  /** Vem som kör först. */
  kor: 'skall' | 'klibb';
  delar: Del[];
  /** Så långt den får köra: minsta och största x, minsta och största z. */
  omr: [number, number, number, number];
  /** Sådant den inte kan köra igenom. */
  hinder?: { x: number; z: number; r: number }[];
  /** Där hundarna hoppar av när jobbet är klart. */
  av: Punkt;
  /** Var den parkerar sig själv när jobbet är klart. */
  slut: [x: number, z: number, vinkel: number];
  /** Sover tills den här maskinen är klar. */
  efter?: string;
  /** Det som går att gå på när jobbet är klart. En flotte lyfts först av vattnet. */
  bro?: Block;
  vatten?: boolean;
  /** Det som stänger vägen tills jobbet är klart. */
  stang?: Block;
}
/** Jättepumpan ligger först nergrävd i gropen. Traktorn drar den till x, z, och sedan rullar den mot -z. Öppningarna måste den styras igenom, resten krossar den. */
export interface Rull { grop: Punkt; x: number; z: number; slut: number; /** Dit den rullar av sig själv när hundarna har hoppat av, så att den inte är i vägen. */ vila: Punkt; r: number; bredd: number; efter: string; hinder: { x: number; z: number; rx: number }[]; kross: Punkt[] }

const { steg: DT, maskin: M } = INST;
const klam = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Den korta vägen mellan två vinklar. */
export const vrid = (till: number, fran: number) => Math.atan2(Math.sin(till - fran), Math.cos(till - fran));
/** Från mitten till skopan, och hur nära den ska vara. */
export const NOS = 3.9;
const NARA = { lasta: 1.7, tippa: 2.3, lyft: 1.9 };

/** En mjuk väg genom punkterna, med en punkt per halvmeter. */
export function mjukVag(p: Punkt[]) {
  const tat: Punkt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3);
      tat.push([f(0), f(1)]);
    }
  }
  tat.push(p[p.length - 1]);
  const ut: Punkt[] = [tat[0]];
  let rest = 0.5;
  for (let i = 1; i < tat.length; i++) {
    let [x, z] = tat[i - 1], l = Math.hypot(tat[i][0] - x, tat[i][1] - z);
    while (l >= rest) {
      x += ((tat[i][0] - x) * rest) / l;
      z += ((tat[i][1] - z) * rest) / l;
      ut.push([x, z]);
      l -= rest;
      rest = 0.5;
    }
    rest -= l;
  }
  const langd = (ut.length - 1) / 2;
  /** Platsen s meter in på vägen. Efter slutet fortsätter den rakt fram. */
  const vid = (s: number): Punkt => {
    const n = klam(Math.floor(s * 2), 0, ut.length - 2), f = s * 2 - n;
    return [ut[n][0] + (ut[n + 1][0] - ut[n][0]) * f, ut[n][1] + (ut[n + 1][1] - ut[n][1]) * f];
  };
  return { punkter: ut, langd, vid };
}

/** Så långt från mitten en hund får stå och ändå hoppa upp. Kroppen är två runda bitar: framåt och radie. */
export const OMBORD = 3.1;
export const KROPP: Record<Maskin['typ'], [fram: number, r: number][]> = { traktor: [[0, 1.9], [-2.9, 1.2]], lastare: [[-0.8, 1.8], [1.5, 1.6]], gravare: [[0, 2.1], [0.4, 2]] };

export type MaskinHandelse = 'motor' | 'koppla' | 'byt' | 'nekad' | 'skop' | 'lass' | 'tipp' | 'rortag' | 'rorlagt' | 'fara' | 'ryck' | 'lyfte' | 'tuta' | 'maskinklar' | 'flotte';

/** Var en maskin är och vad den gör. Helt utan fysik och bild. */
export class MaskinLage {
  x: number;
  z: number;
  vinkel: number;
  fart = 0;
  /** Hur långt hjulen har rullat, för bilden. */
  rullat = 0;
  igang = false;
  kopplad = false;
  /** Vem som kör just nu. Den andra sköter redskapet. */
  kor: 0 | 1;
  /** Vilken del av jobbet de är på, och hur långt de har kommit i den. */
  del = 0;
  f = 0;
  klar = false;
  /** Redskapet: 1 är uppe och 0 är nere. */
  arm = 1;
  nere = false;
  /** Skopan är full, eller ett rör hänger i armen. */
  last = false;
  /** Grävskopans avstånd från maskinen. */
  rack = 7;
  /** Hur många meter vattnet har runnit genom fårorna, och hur fullt diket är. */
  vatten = 0;
  dike = 0;
  /** Sekunder kvar av platsbytet. */
  byter = 0;
  /** Sekunder sedan jobbet blev klart. */
  efterat = 0;
  readonly vagar;
  /** Alla fårors längd ihop. */
  readonly faror: number;
  /** Skopan har fått tag eller stått rätt, så att nästa rörelse räknas. */
  redo = false;
  /** Sekunder som de har väntat på att redskapet ska ändras. */
  private vantar = 0;
  /** Förra steget, så att bilden kan ligga mitt emellan två. */
  readonly forr = { x: 0, z: 0, vinkel: 0, rullat: 0, arm: 1, rack: 7 };

  constructor(readonly m: Maskin, forst: 0 | 1, klar: boolean) {
    this.vagar = m.delar.map((d) => (d.gor === 'plog' ? mjukVag(d.vag) : null));
    this.faror = this.vagar.reduce((s, v) => s + (v?.langd ?? 0), 0);
    this.kor = forst;
    [this.x, this.z, this.vinkel] = klar ? m.slut : [m.x, m.z, m.vinkel];
    this.minns();
    if (!klar) return;
    this.igang = this.kopplad = this.klar = true;
    this.del = m.delar.length;
    this.vatten = this.faror;
    this.dike = 1;
    this.efterat = 99;
  }

  minns() {
    const { x, z, vinkel, rullat, arm, rack } = this;
    Object.assign(this.forr, { x, z, vinkel, rullat, arm, rack });
  }
  get nu(): Del | undefined {
    return this.m.delar[this.del];
  }
  /** En punkt framför maskinen: skopan. */
  nos(d = NOS): Punkt {
    return [this.x + Math.sin(this.vinkel) * d, this.z + Math.cos(this.vinkel) * d];
  }
  private avst(d: { x: number; z: number }) {
    const [x, z] = this.nos();
    return Math.hypot(d.x - x, d.z - z);
  }
  /** Ska plogen vara uppe här? */
  private glipa(s: number) {
    const d = this.nu;
    return d?.gor === 'plog' && !!d.upp?.some(([a, b]) => s >= a - 0.01 && s < b - 0.01);
  }

  /** Vart den som kör ska, och hur redskapet ska vara just nu. Visas med pilar, och datorn läser samma sak. */
  mal(): { dit: Punkt; nere: boolean } {
    const d = this.nu, har: Punkt = [this.x, this.z];
    if (!d) return { dit: har, nere: false };
    if (d.gor === 'plog') {
      const v = this.vagar[this.del]!, p = v.vid(this.f), borta = Math.hypot(p[0] - this.x, p[1] - this.z) > 2.4;
      return { dit: borta ? p : v.vid(this.f + 3), nere: !borta && !this.glipa(this.f) };
    }
    if (d.gor === 'dra') return { dit: [this.x + d.mot[0] * 4, this.z + d.mot[1] * 4], nere: true };
    if (d.gor === 'lasta') return { dit: [d.x, d.z], nere: this.avst(d) < 6 };
    if (d.gor === 'tippa') return { dit: [d.x, d.z], nere: this.redo && this.avst(d) < NARA.tippa };
    if (d.gor === 'lyft') return { dit: [d.x, d.z], nere: !this.redo && this.avst(d) < 6 };
    return { dit: [d.x, d.z], nere: this.mittFor(d) && !this.redo };
  }
  /** Är grävarmen precis över platsen? */
  private mittFor(d: { x: number; z: number }) {
    return Math.abs(vrid(Math.atan2(d.x - this.x, d.z - this.z), this.vinkel)) < 0.14;
  }
  /** Är den som kör på rätt plats, så att redskapet kan göra sitt? */
  framme() {
    const d = this.nu;
    if (!d) return false;
    if (d.gor === 'plog') return Math.hypot(this.mal().dit[0] - this.x, this.mal().dit[1] - this.z) < 3.6;
    if (d.gor === 'dra') return true;
    return d.gor === 'lasta' || d.gor === 'tippa' || d.gor === 'lyft' ? this.avst(d) < NARA[d.gor] : this.mittFor(d);
  }

  /** Ett steg när båda är ombord. k är den som kör, r den som sköter redskapet. */
  steg(k: Styrning, r: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    if (this.byter > 0) {
      this.byter -= DT;
      this.fart = 0;
      return;
    }
    const d = this.nu;
    if (!d) return;
    if (k.formaga + k.hopp > 0) hand('tuta', this.x, this.z);
    // Spaken mot sig sänker och från sig höjer. Knappen byter läge.
    if (r.z > 0.45) this.nere = true;
    else if (r.z < -0.45) this.nere = false;
    if (r.formaga + r.hopp > 0) this.nere = !this.nere;
    this.arm = klam(this.arm + ((this.nere ? -1 : 1) * DT) / (this.m.typ === 'traktor' ? M.plog : this.m.typ === 'lastare' ? M.skopa : M.arm), 0, 1);
    const fore = this.del;
    if (d.gor === 'plog') this.plojer(d, k, hand);
    else if (d.gor === 'dra') this.drar(d, k, hand);
    else if (d.gor === 'lasta' || d.gor === 'tippa' || d.gor === 'lyft') this.skopan(d, k, hand);
    else if (d.gor === 'grav' || d.gor === 'ta' || d.gor === 'lagg') this.graver(d, k, hand);
    if (this.del === fore) return;
    this.f = 0;
    this.redo = false;
    this.vantar = 0;
    if (!this.nu) {
      this.klar = true;
      this.fart = 0;
    } else if (d.byt) {
      this.kor = this.kor ? 0 : 1;
      this.byter = M.byt;
      hand('byt', this.x, this.z);
    }
  }

  /** Kör åt det håll spaken pekar. Pekar den ungefär mot målet hjälper maskinen till att hålla kursen. */
  private rulla(s: Styrning, fart: number, mot: Punkt | null) {
    const l = Math.min(1, Math.hypot(s.x, s.z)), gas = l > 0.15;
    let v = gas ? Math.atan2(s.x, s.z) : this.vinkel;
    if (mot && gas) {
      const ratt = Math.atan2(mot[0] - this.x, mot[1] - this.z);
      if (Math.abs(vrid(ratt, v)) < 1.15) v = ratt;
    }
    const d = vrid(v, this.vinkel);
    this.vinkel += klam(d, -M.vrid * DT, M.vrid * DT);
    const vill = gas ? fart * l * Math.max(0.12, Math.cos(d)) : 0;
    this.fart += klam(vill - this.fart, -14 * DT, 7 * DT);
    const [x0, x1, z0, z1] = this.m.omr, fx = this.x, fz = this.z;
    this.x += Math.sin(this.vinkel) * this.fart * DT;
    this.z += Math.cos(this.vinkel) * this.fart * DT;
    for (const h of this.m.hinder ?? []) this.undvik(h.x, h.z, h.r + 1.9);
    this.x = klam(this.x, x0, x1);
    this.z = klam(this.z, z0, z1);
    this.rullat += Math.hypot(this.x - fx, this.z - fz);
  }
  private undvik(x: number, z: number, r: number) {
    const dx = this.x - x, dz = this.z - z, a = Math.hypot(dx, dz);
    if (a >= r || a < 0.01) return;
    this.x = x + (dx / a) * r;
    this.z = z + (dz / a) * r;
  }

  private plojer(d: Del & { gor: 'plog' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const v = this.vagar[this.del]!, upp = this.glipa(this.f), ratt = upp ? this.arm > 0.75 : this.arm < 0.25;
    const [px, pz] = v.vid(this.f), pa = Math.hypot(this.x - px, this.z - pz) < 2.4;
    this.rulla(k, this.arm < 0.5 ? M.medPlog : M.fart, pa ? v.vid(this.f + 3) : null);
    if (!pa) return;
    if (!ratt) {
      // Fel läge på plogen: traktorn väntar här, så att ingen behöver köra tillbaka.
      const [qx, qz] = v.vid(this.f + 0.5), tx = (qx - px) * 2, tz = (qz - pz) * 2, fram = (this.x - px) * tx + (this.z - pz) * tz;
      if (fram < 0.4) return;
      this.x -= tx * (fram - 0.4);
      this.z -= tz * (fram - 0.4);
      this.fart = 0;
      // Hinner de nästan i tid är det ingen fara, först sedan hörs det.
      if (this.vantar < 0.8 && this.vantar + DT >= 0.8) hand('nekad', this.x, this.z);
      this.vantar += DT;
      return;
    }
    this.vantar = 0;
    // Den närmaste punkten en bit framåt på vägen är hur långt de har kommit.
    const grans = Math.min(v.langd, ...(d.upp ?? []).flat().filter((g) => g > this.f + 0.02));
    let bast = this.f, minst = Math.hypot(this.x - px, this.z - pz);
    for (let s = this.f + 0.1; s <= this.f + 1.5; s += 0.1) {
      const [x, z] = v.vid(s), a = Math.hypot(this.x - x, this.z - z);
      if (a < minst) (minst = a), (bast = s);
    }
    this.f = Math.min(grans, bast);
    if (this.f < v.langd - 0.01) return;
    this.del++;
    hand('fara', this.x, this.z);
  }

  private drar(d: Del & { gor: 'dra' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const drar = k.x * d.mot[0] + k.z * d.mot[1] > 0.4, fore = this.f;
    this.f = drar && this.arm < 0.25 ? this.f + DT / M.dra : Math.max(0, this.f - DT * 0.25);
    const s = (this.f - fore) * d.langd;
    this.x += d.mot[0] * s;
    this.z += d.mot[1] * s;
    this.rullat += drar ? Math.max(s, 0.03) : s; // hjulen spinner lite i leran
    this.vinkel += vrid(Math.atan2(...d.mot), this.vinkel) * DT * 3;
    if (this.f < 1) return;
    this.del++;
    hand('ryck', this.x, this.z);
  }

  private skopan(d: Del & { gor: 'lasta' | 'tippa' | 'lyft' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const nara = this.avst(d) < NARA[d.gor];
    // Med skopan i marken går det trögt.
    this.rulla(k, this.arm < 0.5 ? (this.last ? M.medLast : M.medPlog) : M.fart, this.avst(d) < 9 ? [d.x, d.z] : null);
    if (d.gor === 'lasta') this.undvik(d.x, d.z, NOS - 0.5);
    if (d.gor === 'lasta') {
      this.f = nara && this.arm < 0.12 ? this.f + DT / 0.45 : 0;
      if (this.f < 1) return;
      this.last = true;
      this.del++;
      return hand('lass', d.x, d.z);
    }
    if (!nara) this.redo = false;
    else if (d.gor === 'tippa' ? this.arm > 0.8 : this.arm < 0.12) this.redo = true;
    if (!this.redo || (d.gor === 'tippa' ? this.arm > 0.45 : this.arm < 0.85)) return;
    this.last = false;
    this.del++;
    hand(d.gor === 'tippa' ? 'tipp' : 'lyfte', d.x, d.z);
  }

  private graver(d: Del & { gor: 'grav' | 'ta' | 'lagg' }, k: Styrning, hand: (typ: MaskinHandelse, x: number, z: number) => void) {
    const ratt = Math.atan2(d.x - this.x, d.z - this.z), kvar = vrid(ratt, this.vinkel), gas = Math.hypot(k.x, k.z) > 0.2, fore = this.vinkel;
    // Armen svänger dit spaken pekar, och stannar mjukt över målet.
    let v = gas ? Math.atan2(k.x, k.z) : this.vinkel;
    if (Math.abs(kvar) < 0.3 || (gas && Math.abs(vrid(ratt, v)) < 0.7)) v = ratt;
    // Med skopan i jorden går det inte att svänga.
    if (this.arm > 0.45) this.vinkel += klam(vrid(v, this.vinkel) * 5, -M.sving, M.sving) * DT;
    this.fart = Math.abs(vrid(this.vinkel, fore)) / DT;
    const mitt = this.mittFor(d);
    this.rack += klam((Math.abs(kvar) < 0.6 ? Math.hypot(d.x - this.x, d.z - this.z) : 6.5) - this.rack, -5 * DT, 5 * DT);
    if (this.arm > 0.7) this.redo = false;
    if (mitt && this.arm < 0.08 && !this.redo) {
      this.redo = true;
      if (d.gor === 'lagg') {
        this.last = false;
        this.del++;
        return hand('rorlagt', d.x, d.z);
      }
      this.f += 0.5;
      hand('skop', d.x, d.z);
    }
    if (d.gor === 'lagg' || this.f < 1 || this.arm < 0.7) return;
    this.last = d.gor === 'ta';
    this.del++;
    hand(d.gor === 'ta' ? 'rortag' : 'ryck', d.x, d.z);
  }

  /** Vattnet rinner efter plogen, och när jobbet är klart kör maskinen undan av sig själv. Sant när diket precis blev fullt. */
  vila(fritt: (x: number, z: number) => boolean): boolean {
    let full = false;
    if (this.faror) {
      const plojt = this.vagar.slice(0, this.del).reduce((s, v) => s + (v?.langd ?? 0), 0) + (this.nu?.gor === 'plog' ? Math.max(0, this.f - 3.5) : 0);
      this.vatten = Math.min(plojt, this.vatten + M.vatten * DT);
      if (this.klar && this.vatten >= this.faror && this.dike < 1) {
        this.dike = Math.min(1, this.dike + DT / M.dike);
        full = this.dike >= 1;
      }
    }
    if (!this.klar) return full;
    this.efterat += DT;
    this.arm = Math.min(1, this.arm + DT);
    const [sx, sz, sv] = this.m.slut, dx = sx - this.x, dz = sz - this.z, l = Math.hypot(dx, dz);
    this.fart = 0;
    if (this.efterat < 1.1) return full;
    if (l > 0.05) {
      const s = Math.min(l, M.parkera * DT), nx = this.x + (dx / l) * s, nz = this.z + (dz / l) * s;
      if (!fritt(nx, nz)) return full;
      this.x = nx;
      this.z = nz;
      this.rullat += s;
      this.fart = M.parkera;
    }
    this.vinkel += klam(vrid(sv, this.vinkel), -1.4 * DT, 1.4 * DT);
    return full;
  }

  /** Var hundarna sitter, i maskinens egna mått: höger, upp och framåt. */
  sate(roll: 'kor' | 'redskap'): [number, number, number] {
    const upp = this.arm;
    if (this.m.typ === 'traktor') return roll === 'kor' ? [0, 2.86, -1.42] : [0, 1.05 + upp * 0.55, -3.5];
    if (this.m.typ === 'lastare') return roll === 'kor' ? [0, 3.02, -1.5] : [0, 2.5 + upp * 0.35, 1.1];
    return roll === 'kor' ? [-0.95, 3.5, 0.2] : [0.95, 2.85, -0.6];
  }
  /** Samma plats i världen. Under bytet flyger hundarna i en båge över varandra. */
  plats(i: 0 | 1): [number, number, number] {
    const roll = (h: 0 | 1) => (h === this.kor ? 'kor' : 'redskap') as 'kor' | 'redskap', nu = this.sate(roll(i));
    let [x, y, z] = nu;
    if (this.byter > 0) {
      const f = klam(1 - this.byter / M.byt, 0, 1), fran = this.sate(roll(i ? 0 : 1)), g = f * f * (3 - 2 * f);
      [x, y, z] = [0, 1, 2].map((n) => fran[n] + (nu[n] - fran[n]) * g);
      y += Math.sin(f * Math.PI) * (i ? 2 : 1.1);
      x += Math.sin(f * Math.PI) * (i ? 0.9 : -0.9);
    }
    const s = Math.sin(this.vinkel), c = Math.cos(this.vinkel);
    return [this.x + x * c + z * s, y, this.z - x * s + z * c];
  }
}
