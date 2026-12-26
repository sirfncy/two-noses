import { INST } from '../installningar';
import type { Block, Rund } from './bana';
import type { Byggare, Egna, Kroppen, Tillagg } from './tillagg';
import type { Handling, HundLage, Varld } from './varld';

/**
 * Äppelträdet och grisen på Traktoråkern. En stor gris sover i öppningen i staketet, och den är för tung att putta undan.
 * Den stora stöter rumpan i stammen så att äpplena lossnar, och den lilla springer under med korgen på ryggen och fångar dem. När korgen töms i tråget vaknar grisen av lukten och går dit.
 */
const { appel: A, steg: DT } = INST;
const mot = (a: number, b: number, steg: number) => a + Math.max(-steg, Math.min(steg, b - a)), mjuk = (f: number) => f * f * (3 - 2 * f);
const bagen = (v: number) => Math.atan2(Math.sin(v), Math.cos(v));

/** Platserna, som banan, bilden och testerna läser. `nos` är tråget, och grisen står bakom det och äter. */
export const TRADET = { x: -6.4, z: -218.4, r: 0.5, krona: 3.5 };
export const KORGEN = { x: -2.8, z: -212.6, r: 0.36, h: 0.36, rygg: 0.58 };
export const TRAGET = { x: 5.3, z: -217, b: 2.5, d: 0.95, h: 0.62 };
export const GRISEN = { z: -221.6, hal: 3.4, r: 1.35, hojd: 1.7, sover: 1.35, ater: [5.3, -218.85] as const };
/** Var äpplena landar, räknat från stammen: först nära, sedan längre isär. */
const FALLER: [number, number][] = [[1.5, 2.6], [-1.7, 2.9], [2.9, 1.9], [0.2, 3.8], [-3, 1.8], [3.3, 3.5], [-0.9, 2.3], [1.9, 4.2]];
/** Grisens väg från hålet till tråget. */
const VAGEN: [number, number][] = [[0, GRISEN.z], [1.9, -220], [3.7, -219.4], [GRISEN.ater[0], GRISEN.ater[1]]];

export interface Applet {
  x: number;
  y: number;
  z: number;
  /** Sekunder sedan det lossnade. Först darrar det i grenen och sedan faller det. */
  tid: number;
  vy: number;
  vx: number;
  vz: number;
  /** Var det landar. */
  dit: [number, number];
  lage: 'faller' | 'korg' | 'mark';
}

export class Appeltradet implements Tillagg {
  klar: boolean;
  readonly applen: Applet[] = [];
  /** Äpplena som har missat korgen. Varje miss gör nästa lättare att fånga. */
  private missar = 0;
  /** Äpplena i korgen. */
  antal = 0;
  /** Vem som bär korgen, och var den står när ingen gör det. */
  bar: 0 | 1 | null = null;
  readonly korg: { x: number; z: number } = { x: KORGEN.x, z: KORGEN.z };
  /** Hur länge sedan stammen fick en stöt, i sekunder. */
  skak = 9;
  /** Hur länge korgen har tömts i tråget, i sekunder, eller noll. */
  tommer = 0;
  /** Grisen: var den är, åt vilket håll den tittar, hur vaken den är (0–1), hur mycket den har rest sig (0–1) och hur fort den går. */
  readonly gris = { x: 0, z: GRISEN.z, v: Math.PI / 2, vaken: 0, upp: 0, fart: 0, ater: 0, studs: 0 };
  /** Den stora i en stöt: vem, hur länge och varifrån. */
  private stot: { i: 0 | 1; tid: number; x: number; z: number; vinkel: number; traff: boolean } | null = null;
  private vilar = 0;
  private nr = 0;
  private sig = 0;
  private propp: Kroppen;
  private vidTraget: Kroppen;
  private korgkropp: Kroppen;

  constructor(private v: Varld, private bygg: Byggare) {
    this.klar = bygg.lost('grisen');
    this.propp = bygg.block({ x: 0, topp: GRISEN.hojd, z: GRISEN.z, b: GRISEN.hal, h: GRISEN.hojd + 0.2, d: 2, typ: 'osynlig' });
    this.vidTraget = bygg.rund(GRISEN.ater[0], GRISEN.hojd, GRISEN.ater[1], GRISEN.r, GRISEN.hojd, this.klar);
    this.korgkropp = bygg.rund(KORGEN.x, KORGEN.h, KORGEN.z, KORGEN.r, KORGEN.h, true);
    if (!this.klar) return;
    this.stallKorgen(TRAGET.x - 2, TRAGET.z + 0.5);
    this.propp.form.setEnabled(false);
    Object.assign(this.gris, { x: GRISEN.ater[0], z: GRISEN.ater[1], v: 0, vaken: 1, upp: 1, ater: 1 });
    this.sig = 1;
  }
  /** Ställer korgen på marken. Den blir något att gå runt först när ingen hund står på platsen. */
  private stallKorgen(x: number, z: number) {
    this.bar = null;
    Object.assign(this.korg, { x, z });
    this.korgkropp.form.setTranslation({ x, y: KORGEN.h / 2, z });
  }

  /** Är korgen full? */
  get full() {
    return this.antal >= A.antal;
  }
  /** Så många äpplen som är på väg ner. */
  get iLuften() {
    return this.applen.filter((q) => q.lage === 'faller');
  }

  steg() {
    this.skak += DT;
    this.vilar = Math.max(0, this.vilar - DT);
    this.faller();
    this.korgen();
    this.grisen();
  }

  /** Äpplena faller. Den som bär korgen fångar det som kommer ner över den, och resten blir liggande i gräset. */
  private faller() {
    const h = this.bar === null ? null : this.v.hundar[this.bar];
    for (const q of this.applen) {
      if (q.lage === 'korg') continue;
      q.tid += DT;
      if (q.lage === 'mark') {
        // Det studsar till och rullar en liten bit.
        q.vy -= 14 * DT;
        // Den som springer genom gräset puffar undan det.
        for (const d of this.v.hundar) {
          const dx = q.x - d.x, dz = q.z - d.z, l = Math.hypot(dx, dz) || 1;
          if (l < 0.6 && d.y < 0.4 && !d.bubbla) (q.vx = (dx / l) * 3), (q.vz = (dz / l) * 3);
        }
        (q.x += q.vx * DT), (q.z += q.vz * DT), (q.y = Math.max(A.r, q.y + q.vy * DT));
        if (q.y <= A.r) (q.vy = Math.abs(q.vy) > 0.8 ? -q.vy * 0.4 : 0), (q.vx *= 1 - DT * 3), (q.vz *= 1 - DT * 3);
        continue;
      }
      if (q.tid < A.darrar + A.vanare.vantar * this.missar) continue;
      q.vy = Math.min(A.fall, q.vy + A.tyngd * DT);
      q.y -= q.vy * DT;
      if (h && !this.full && q.y < h.y + A.korg + 0.25 && q.y > h.y && Math.hypot(h.x - q.x, h.z - q.z) < A.fangar + A.vanare.bredare * this.missar) {
        q.lage = 'korg';
        this.antal++;
        this.bygg.hand(this.full ? 'aker:full' : 'aker:fangat', q.x, q.y, q.z, this.bar!, this.antal);
        this.bygg.framsteg();
      } else if (q.y <= A.r) {
        const ut = Math.hypot(q.dit[0], q.dit[1]) || 1;
        Object.assign(q, { y: A.r, lage: 'mark', vy: 2.6, vx: (q.dit[0] / ut) * 1.1, vz: (q.dit[1] / ut) * 1.1 });
        if (h && !this.full) this.missar = Math.min(A.vanare.mest, this.missar + 1);
        this.bygg.hand('aker:miss', q.x, 0.1, q.z);
      }
    }
    // Det ligger aldrig mer än en handfull i gräset.
    const mark = this.applen.filter((q) => q.lage !== 'faller');
    if (mark.length > 6) this.applen.splice(this.applen.indexOf(mark[0]), 1);
  }

  private korgen() {
    const { bar, korg } = this;
    if (bar === null) {
      const fri = this.v.hundar.every((h) => Math.hypot(h.x - korg.x, h.z - korg.z) > KORGEN.r + 0.55 || h.y > 0.6);
      if (fri && !this.korgkropp.form.isEnabled()) this.korgkropp.form.setEnabled(true);
      return;
    }
    const h = this.v.hundar[bar];
    if (this.tommer > 0) {
      const forr = this.tommer;
      this.tommer += DT;
      if (forr < A.haller && this.tommer >= A.haller) this.bygg.hand('aker:traget', TRAGET.x, 0.7, TRAGET.z, bar);
      if (this.tommer < A.tommer) return;
      Object.assign(this, { tommer: 0, antal: 0, klar: true });
      this.stallKorgen(TRAGET.x - 2, TRAGET.z + 0.5);
      this.bygg.framsteg();
      return;
    }
    // Går den för långt bort eller hamnar i en bubbla ställer sig korgen på sin plats igen, med det som låg i.
    if (h.bubbla || h.ombord || h.z > TRADET.z + 20) this.stallKorgen(KORGEN.x, KORGEN.z);
  }

  private grisen() {
    const g = this.gris, { hundar } = this.v;
    g.studs = Math.max(0, g.studs - DT);
    if (!this.klar) {
      // Den sover tungt. Den som hoppar upp på den studsar tillbaka, för magen är som en kudde. Så länge en hund är över den bär det bakåt, hur den än styr och hoppar.
      hundar.forEach((h, i) => {
        if (h.ombord || h.bubbla || h.y < 0.9 || Math.abs(h.x) > GRISEN.hal / 2 + 0.3 || Math.abs(h.z - GRISEN.z) > 1.45) return;
        this.bygg.skjuts(i as 0 | 1, 0, 9);
        if (g.studs > 0.35 || h.y > GRISEN.hojd + 0.35) return;
        h.vy = 6.5;
        h.paMarken = false;
        g.studs = 0.5;
        this.bygg.lyft(i as 0 | 1);
        this.bygg.hand('aker:mage', h.x, h.y, h.z, i);
      });
      return;
    }
    if (g.ater >= 1) return;
    const forr = g.vaken;
    g.vaken = Math.min(1, g.vaken + DT / A.vaknar);
    if (!forr) this.bygg.hand('aker:vaknar', g.x, 1, g.z);
    if (g.vaken < 1) return;
    if (!g.upp) this.propp.form.setEnabled(false);
    g.upp = Math.min(1, g.upp + DT / A.reser);
    if (g.upp < 1) return;
    // Den lunkar längs sin väg och puttar undan den som står i vägen.
    const bitar = VAGEN.length - 1, i = Math.min(bitar - 1, Math.floor(this.sig * bitar)), [a, b] = [VAGEN[i], VAGEN[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.fart = mot(g.fart, this.sig < 0.94 ? A.gar : A.gar * 0.45, DT * 6);
    this.sig = Math.min(1, this.sig + (g.fart * DT) / l / bitar);
    const f = this.sig * bitar, k = Math.min(bitar - 1, Math.floor(f)), [p, q] = [VAGEN[k], VAGEN[k + 1]], framme = this.sig >= 1;
    if (!framme) Object.assign(g, { x: p[0] + (q[0] - p[0]) * (f - k), z: p[1] + (q[1] - p[1]) * (f - k) });
    else (g.fart = 0), Object.assign(g, { x: GRISEN.ater[0], z: GRISEN.ater[1] });
    g.v += bagen((this.sig > 0.88 ? 0 : Math.atan2(q[0] - p[0], q[1] - p[1])) - g.v) * Math.min(1, DT * 5);
    hundar.forEach((h, n) => {
      const dx = h.x - g.x, dz = h.z - g.z, d = Math.hypot(dx, dz) || 1, in_ = GRISEN.r + 0.5 - d;
      if (in_ > 0 && h.y < GRISEN.hojd && !h.bubbla) this.bygg.skjuts(n as 0 | 1, (dx / d) * 6, (dz / d) * 6);
    });
    if (!framme) return;
    g.ater = Math.min(1, g.ater + DT / 0.5);
    if (g.ater >= 1) {
      this.vidTraget.form.setEnabled(true);
      this.bygg.hand('aker:ater', TRAGET.x, 0.7, TRAGET.z);
    }
  }

  // ---------- Knappen ----------
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    if (this.klar || h.y > 0.6 || this.stot) return null;
    const stor = this.v.typer[i].storlek === 'stor';
    if (stor) return Math.hypot(h.x - TRADET.x, h.z - TRADET.z) < A.nara ? { typ: 'egen', id: 'tradet' } : null;
    if (this.bar === null) return Math.hypot(h.x - this.korg.x, h.z - this.korg.z) < KORGEN.r + 1.2 ? { typ: 'egen', id: 'korgen', bett: { x: this.korg.x, z: this.korg.z, y: 0.5 } } : null;
    return this.bar === i && this.full && Math.hypot(h.x - TRAGET.x, h.z - TRAGET.z) < A.vidTraget ? { typ: 'egen', id: 'traget' } : null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (id === 'korgen') {
      this.bar = i;
      this.korgkropp.form.setEnabled(false);
      this.bygg.hand('aker:korgen', h.x, h.y + 0.4, h.z, i);
      this.bygg.framsteg();
    } else if (id === 'traget') this.tommer = DT;
    else if (id === 'tradet' && !this.vilar) {
      this.stot = { i, tid: 0, x: h.x, z: h.z, vinkel: h.vinkel, traff: false };
      this.vilar = A.vila;
    }
  }
  /** Stöten: den stora vänder rumpan mot stammen, tar sats och slår i så att hela kronan skakar. Och den lilla står still medan den tömmer korgen. */
  styr(h: HundLage, i: 0 | 1): boolean {
    if (this.tommer > 0 && this.bar === i) {
      h.vinkel += bagen(Math.atan2(TRAGET.x - h.x, TRAGET.z - h.z) - h.vinkel) * Math.min(1, DT * 12);
      Object.assign(h, { vx: 0, vz: 0 });
      return true;
    }
    const s = this.stot;
    if (!s || s.i !== i) return false;
    s.tid += DT;
    const ut = Math.atan2(s.x - TRADET.x, s.z - TRADET.z), r = this.v.typer[i].kropp.radie, bort = Math.hypot(s.x - TRADET.x, s.z - TRADET.z), sats = Math.max(bort, TRADET.r + r + 0.55), inne = TRADET.r + r * 0.75;
    const [T0, T1, T2] = A.stot, d = s.tid < T0 ? bort + (sats - bort) * mjuk(s.tid / T0) : s.tid < T1 ? sats + (inne - sats) * ((s.tid - T0) / (T1 - T0)) ** 2 : inne + (TRADET.r + r + 0.3 - inne) * mjuk(Math.min(1, (s.tid - T1) / (T2 - T1)));
    const x = TRADET.x + Math.sin(ut) * d, z = TRADET.z + Math.cos(ut) * d;
    h.vinkel += bagen(ut - h.vinkel) * Math.min(1, DT * 18);
    Object.assign(h, { vx: (x - h.x) / DT, vz: (z - h.z) / DT, x, z });
    if (!s.traff && s.tid >= T1) {
      s.traff = true;
      this.skak = 0;
      this.lossna();
      this.bygg.hand('aker:stot', TRADET.x, 1.2, TRADET.z, i);
    }
    if (s.tid >= T2) (this.stot = null), Object.assign(h, { vx: 0, vz: 0 });
    return true;
  }
  /** Hur mycket den som stöter är inne i rörelsen, 0–1, för bilden. */
  iStot(i: number) {
    return this.stot?.i === i ? Math.min(1, this.stot.tid / A.stot[1]) : 0;
  }
  /** Först ett äpple i taget. När det är två eller färre kvar kommer de tätt efter varandra. */
  private lossna() {
    const kvar = A.antal - this.antal - this.iLuften.length, antal = this.antal >= A.antal - 2 && kvar > 1 ? 2 : 1;
    if (this.full) return;
    for (let n = 0; n < antal; n++) {
      const dit = FALLER[this.nr++ % FALLER.length];
      this.applen.push({ x: TRADET.x + dit[0], y: TRADET.krona, z: TRADET.z + dit[1], tid: -n * A.tatt, vy: 0, vx: 0, vz: 0, dit, lage: 'faller' });
    }
  }
  trampar(i: 0 | 1) {
    return this.bar === i || this.stot?.i === i;
  }
  runt(): [number, number, number][] {
    const g = this.gris;
    return [[TRADET.x, TRADET.z, TRADET.r], [TRAGET.x, TRAGET.z, 1.25], ...(this.bar === null ? [[this.korg.x, this.korg.z, KORGEN.r] as [number, number, number]] : []), ...(g.ater >= 1 ? [[...GRISEN.ater, GRISEN.r] as [number, number, number]] : [])];
  }
  glider(): [object, string[]][] {
    return [[this.gris, ['x', 'z', 'v', 'upp', 'vaken']], ...this.applen.map((q): [object, string[]] => [q, ['x', 'y', 'z']])];
  }
  losta() {
    return this.klar ? ['grisen'] : [];
  }
}

/** Staketet tvärs över åkern med hålet där grisen sover, och det som alltid står still. */
export function grisstaket(bredd: number): Block[] {
  const b = (bredd - GRISEN.hal) / 2;
  return [
    ...[-1, 1].map((s): Block => ({ x: s * (GRISEN.hal / 2 + b / 2), topp: 5, z: GRISEN.z, b, h: 5.5, d: 0.3, typ: 'mur', staket: true })),
    { x: TRAGET.x, topp: TRAGET.h, z: TRAGET.z, b: TRAGET.b, h: TRAGET.h + 0.1, d: TRAGET.d, typ: 'osynlig' },
  ];
}
export const appelstam: Rund = { typ: 'kropp', x: TRADET.x, z: TRADET.z, r: TRADET.r, h: 3 };

export const akerns: Egna = { skapa: (v, bygg) => new Appeltradet(v, bygg), pussel: [{ id: 'grisen', z: GRISEN.z }] };
export const appeltradet = (v: Varld) => v.egna as Appeltradet;
