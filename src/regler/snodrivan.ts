import { INST } from '../installningar';
import type { Block } from './bana';
import { klam, mjuk, vand, type P3, type Skuttare } from './fjallvagar';
import { STILLA, type Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

const DT = INST.steg, D = INST.fjall.driva;
/** En stor driva som hänger ut över kanten på andra sidan klyftan, och en gren som håller emot den. Snön i den räcker precis till en bro. */
export interface Drivplats {
  id: string;
  /** Drivan från vänster till höger, och i djupled: läppen som hänger ut, kanten den ligger på, krönet och där den tar slut. */
  x: [number, number];
  lapp: number;
  kant: number;
  kron: number;
  bak: number;
  /** Marken under den, hur högt krönet är och hur högt upp undersidan av läppen sitter. */
  y: number;
  h: number;
  under: number;
  /** Grenens fot i snön på den storas sida, och var den tar emot under läppen. */
  fot: P3;
  stod: P3;
  /** Där den stora står när den tar tag, och dit den backar med grenen. */
  tar: P3;
  drar: P3;
  /** Där den lilla står och skäller. */
  skall: P3;
  /** Snön när den har fallit: en bro från kant till kant. */
  bro: Block;
  /** Den avbrutna biten av grenen: där den hamnar och hur den ligger. */
  biten: { p: P3; vrid: number; l: number };
}

/** Hur hög drivan är längs kanten. Högst är den till vänster, där den ligger mot isblocket, och till höger rinner den ut mot marken. */
export const drivhojd = ({ x: [x0, x1], h }: Drivplats, x: number) => h * (1.06 - 0.74 * mjuk(klam((x - x0) / (x1 - x0) / 0.58 - 0.72, 0, 1)));
/** Hur långt ut läppen hänger, från 0 till 1. */
export const drivut = ({ x: [x0, x1] }: Drivplats, x: number) => { const s = (x - x0) / (x1 - x0); return (0.8 + 0.2 * mjuk(klam(s / 0.35, 0, 1))) * (1 - mjuk(klam((s - 0.55) / 0.45, 0, 1))); };

/**
 * Drivan över klyftan. Den stora drar undan grenen med svansen, då sjunker drivan och knakar, och just då räcker ett skall för att allt ska rasa.
 * Snön som faller blir bron.
 */
export class Snodrivan {
  /** Från 0 till 1: hur långt grenen är undandragen, hur mycket drivan har sjunkit och hur mycket av den som har rasat. */
  drag = 0;
  sjunk = 0;
  f: number;
  faller = false;
  /** Hur många gånger någon har varit för tidig. */
  missar = 0;
  private kroppar: Kroppen[];
  private bron: Kroppen;
  private biten: Kroppen;
  private fran: P3 | null = null;
  private tog = 0;
  /** Så länge den lilla inte har varit kvar på andra sidan. */
  private saknas = 0;
  private knakat = false;

  constructor(private v: Varld, private bygg: Byggare, readonly d: Drivplats, private skutt: Skuttare) {
    this.f = bygg.lost(d.id) ? 1 : 0;
    // Baktill är drivan en backe att springa uppför, och framtill hänger läppen fritt. Den är lägre åt höger, så kroppen är delad i skivor.
    const [x0, x1] = d.x, skivor = 4, b = (x1 - x0) / skivor;
    this.kroppar = Array.from({ length: skivor }, (_, n) => {
      const x = x0 + (n + 0.5) * b, h = drivhojd(d, x) * (n && n < skivor - 1 ? 0.97 : 0.86), ut = d.kant + (d.lapp + 0.2 - d.kant) * drivut(d, x), under = (d.under - d.y) * (h / d.h);
      const bit = (z0: number, z1: number, topp: number, hojd: number, slutt?: number) => bygg.block({ x, z: (z0 + z1) / 2, topp, slutt, b, d: Math.abs(z0 - z1), h: hojd, typ: 'osynlig' });
      return [bit(d.kant, d.kron, d.y + h, h), bit(d.kron, d.bak, d.y + h, h + 1, d.y), ...(ut > d.kant + 0.6 ? [bit(ut, d.kant, d.y + h - 0.1, h - 0.1 - under)] : [])];
    }).flat();
    // Grenen lutar ut över kanten, och under den finns det ingen plats.
    const [fx, , fz] = d.fot, [dx, dz] = [d.stod[0] - fx, d.stod[2] - fz], vag = 0.75 / Math.hypot(dx, dz);
    this.kroppar.push(bygg.rund(fx, d.y + 1.4, fz, 0.2, 1.4, true), bygg.block({ x: fx + dx * vag, z: fz + dz * vag, topp: d.y + 1.4, b: 0.36, d: 1.5, h: 1.4, vrid: Math.atan2(dx, dz), typ: 'osynlig' }));
    this.bron = bygg.block(d.bro);
    const { p, vrid, l } = d.biten;
    this.biten = bygg.block({ x: p[0], z: p[2], topp: p[1] + 0.24, b: l, d: 0.3, h: 0.24, vrid, typ: 'osynlig' });
    this.kroppar.forEach((k) => k.form.setEnabled(!this.f));
    for (const k of [this.bron, this.biten]) k.form.setEnabled(!!this.f);
  }
  private get stor() { return this.v.med('klibb'); }
  /** Har den lilla kommit över? Innan dess finns det ingen som kan skälla på andra sidan. */
  over() {
    const h = this.v.hundar[this.v.med('skall')];
    return h.y > this.d.y - 0.5 && h.z < this.d.kant + 0.1;
  }
  /** Är båda redan på andra sidan? Dit kan en bubbla ha burit den stora, och då behövs ingen bro. */
  bada() { return this.v.hundar.every((h) => h.y > this.d.y - 0.5 && h.z < this.d.kant + 0.1); }
  /** Behövs repet bredvid inte mer? Den lilla är över, eller så går det att gå på bron. */
  repetKlart() { return this.f > 0 || this.faller || this.over(); }
  /** Är det läge att skälla? För varje försök som kommer för tidigt blir det lättare att träffa. */
  redo() { return !this.f && !this.faller && this.sjunk > Math.max(0.05, D.redo - D.lattare * this.missar); }
  drar() { return this.v.hundar[this.stor].fast === this.d.id; }

  grepp() {
    const { id, fot } = this.d;
    return this.f || this.faller || !this.over() ? [] : [{ id, x: fot[0], z: fot[2], r: -1.4 }];
  }
  /** Den stora går baklänges från grenen med svansen runt den. */
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const { id, tar, drar, fot } = this.d;
    if (i !== this.stor || h.fast !== id) return (i === this.stor && (this.fran = null), false);
    if (!this.fran) (this.fran = [h.x, h.y, h.z]), (this.tog = 0);
    this.bygg.knapp(i, { ...STILLA, formaga: s.formaga, hallerFormaga: s.hallerFormaga });
    // Har den lilla ramlat ner behövs hon vid repet igen, och då släpper hon grenen.
    if (!s.hallerFormaga || this.f || this.faller || this.saknas > D.slapper) return (this.fran = null), (h.fast = ''), false;
    // Först fram till grenen, sedan bort från den i takt med att den ger sig.
    this.tog = Math.min(1, this.tog + DT / D.fram);
    const g = mjuk(this.drag), n = mjuk(this.tog), till = [0, 2].map((k) => tar[k] + (drar[k] - tar[k]) * g), x = this.fran[0] + (till[0] - this.fran[0]) * n, z = this.fran[2] + (till[1] - this.fran[2]) * n;
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, y: this.d.y, z, paMarken: true, fast: id });
    vand(h, Math.atan2(drar[0] - fot[0], drar[2] - fot[2]), 9);
    return true;
  }
  /** Ett skall från den lillas sida. */
  skall(h: HundLage, i: 0 | 1) {
    const { d } = this, x = klam(h.x, d.x[0], d.x[1]), z = klam(h.z, d.bak, d.lapp);
    if (this.f || this.faller || Math.hypot(h.x - x, h.z - z) > D.radie || Math.abs(h.y - d.y) > 4) return;
    if (this.redo() && this.over()) {
      this.faller = true;
      this.bygg.hand('fjall:rasar', x, d.y + d.h, d.kant, i);
      this.bygg.framsteg();
      return;
    }
    // För tidigt: lite snö rasslar ner, men drivan ligger kvar.
    if (this.drag > 0) this.missar++;
    this.bygg.hand('fjall:smasno', x, d.under, d.lapp, i);
  }
  steg() {
    const { d } = this, drar = this.drar() && this.tog >= 1;
    if (this.f >= 1) return;
    if (this.faller) return this.ras();
    this.saknas = this.over() ? 0 : this.saknas + DT;
    const fore = this.drag;
    this.drag = klam(this.drag + (drar ? DT / D.drar : -DT / D.fjadrar), 0, 1);
    if (!fore && this.drag) this.bygg.hand('fjall:grenen', ...d.fot, this.stor);
    this.sjunk = klam(this.sjunk + (this.drag >= 1 ? DT / D.sjunker : -DT / (D.reser + D.reserSakta * this.missar)), 0, 1);
    // Nu är det dags: drivan knakar, och det rinner snö från läppen.
    if (this.redo() && !this.knakat) (this.knakat = true), this.bygg.hand('fjall:knakar', (d.x[0] + d.x[1]) / 2, d.under, d.lapp);
    if (fore >= 1 && this.drag < 1) {
      this.bygg.hand('fjall:fjadrar', ...d.stod, this.stor);
      this.missar++;
    }
    if (this.sjunk < 0.1) this.knakat = false;
  }
  private ras() {
    const { d } = this, fore = this.f, b = d.bro;
    this.f = Math.min(1, this.f + DT / D.ras);
    if (!fore) {
      this.kroppar.forEach((k) => k.form.setEnabled(false));
      const s = this.stor;
      this.v.hundar.forEach((h, i) => {
        // Grenen går av, och den som drog i den ramlar framåt. Den som stod på drivan åker med ner.
        if (i === s && h.z > d.lapp && Math.hypot(h.x - d.drar[0], h.z - d.drar[2]) < 2) this.skutt.ivag(h, s, [h.x - 0.2, d.y, h.z + 1.1], 0.42, 0.45);
        else if (h.x > d.x[0] - 0.3 && h.x < d.x[1] + 0.3 && h.z < d.lapp + 0.3 && h.z > d.bak && h.y > d.y + 0.35) this.skutt.ivag(h, i as 0 | 1, [klam(h.x, b.x - b.b / 2 + 0.7, b.x + b.b / 2 - 0.7), b.topp, b.z], D.ras * 0.96, 0.7, 0, () => this.bygg.hand('fjall:landar', h.x, h.y, h.z, i));
      });
      this.fran = null;
    }
    if (fore < 0.7 && this.f >= 0.7) {
      this.bron.form.setEnabled(true);
      // Den som står där snön landar poppar upp ur den.
      this.v.hundar.forEach((h, i) => Math.abs(h.x - b.x) < b.b / 2 + 0.3 && Math.abs(h.z - b.z) < b.d / 2 && h.y < b.topp - 0.2 && !this.skutt.nu[i as 0 | 1] && this.skutt.ivag(h, i as 0 | 1, [klam(h.x, b.x - b.b / 2 + 0.6, b.x + b.b / 2 - 0.6), b.topp, h.z], 0.6, 1.1));
    }
    if (this.f < 1) return;
    this.faller = false;
    this.biten.form.setEnabled(true);
    this.bygg.hand('fjall:snobro', b.x, b.topp, b.z);
  }
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    return i === this.stor && this.drar() ? { ...s, x: 0, z: 0, hallerFormaga: true } : null;
  }
  runt(): [number, number, number][] {
    if (this.f || this.faller) return [];
    const { x: [x0, x1], kant, fot } = this.d;
    return [[fot[0], fot[2], 0.2], ...[[0.2, 1.7], [0.55, 1.6], [0.85, 0.9]].map(([k, r]): [number, number, number] => [x0 + (x1 - x0) * k, kant - 1.2, r])];
  }
  losta() {
    return this.f >= 1 ? [this.d.id] : [];
  }
}
