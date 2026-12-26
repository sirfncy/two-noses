import { INST } from '../installningar';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import type { Glid, Kroppen, Tillagg } from './tillagg';
import type { HundLage } from './varld';

/** Ett löpande band längs banan, från det som är närmast kameran till det som är längst bort. Det kan luta. */
export interface Band {
  id: string;
  /** Banden med samma grupp byter håll tillsammans. Utan är den sin egen. */
  grupp?: string;
  /** Går det framåt från början? Då går det bakåt när reglaget är igång. */
  fram?: boolean;
  x: number;
  b: number;
  fran: [z: number, y: number];
  till: [z: number, y: number];
  /** En bom tvärs över bandet, vid det här z. Den står stilla medan bandet går under den. */
  bom?: number;
  /** Bandet som måste vara klart först. Den som springer ut på det här innan kommer varken fram eller tillbaka förbi bommen, så en bubbla bär den till spaken som driver det andra. */
  fore?: string;
  /** Den vars väg det är. När den hunden har kommit över går bandet framåt för alltid, så att ingen kan bli kvar. */
  vem?: 'liten' | 'stor';
  /** Rutschkanan är för båda. Den går neråt först när båda är uppe där den börjar, eller har kommit förbi det här z. Annars rinner den uppåt, så att ingen åker ifrån en vän som inte kan komma efter. */
  samlas?: number;
}
/** Farten är positiv när bandet går framåt, bort från kameran. gatt är hur långt det har rullat. */
export interface BandLage { b: Band; fart: number; gatt: number; klar: boolean }
const F = INST.fabrik, DT = INST.steg;

/** Banden: de går mot hundarna, fortare än de springer, tills vännen vänder dem. */
export class Banden implements Tillagg {
  readonly lage: BandLage[];
  constructor(private rum: Rum, data: Band[]) {
    this.lage = data.map((b) => {
      const [z0, y0] = b.fran, [z1, y1] = b.till, L = Math.hypot(z0 - z1, y1 - y0), a = Math.atan2(y1 - y0, z0 - z1), h = 0.5;
      // Kroppen lutar runt sin egen mitt, och ovansidan går precis från kant till kant.
      const q = rum.bygg.block({ x: b.x, topp: 0, z: 0, b: b.b, h, d: L, typ: 'hylla' });
      q.form.setRotation({ x: Math.sin(a / 2), y: 0, z: 0, w: Math.cos(a / 2) });
      q.form.setTranslation({ x: b.x, y: (y0 + y1) / 2 - (h / 2) * Math.cos(a), z: (z0 + z1) / 2 - (h / 2) * Math.sin(a) });
      if (b.bom !== undefined) rum.bygg.block({ x: b.x, topp: 5, z: b.bom, b: b.b, h: 5, d: 0.6, typ: 'mur' });
      const klar = rum.bygg.lost(b.grupp ?? b.id);
      return { b, klar, fart: klar || b.fram ? F.band.med : -F.band.mot, gatt: 0 };
    });
  }
  /** Bandets höjd vid z. */
  yta({ fran: [z0, y0], till: [z1, y1] }: Band, z: number) {
    return y0 + ((y1 - y0) * (z0 - z)) / (z0 - z1);
  }
  /** Bandet under hunden, också när den hoppar på det. */
  pa(h: { x: number; y: number; z: number }) {
    return this.lage.find(({ b }) => Math.abs(h.x - b.x) < b.b / 2 + 0.15 && h.z < b.fran[0] && h.z > b.till[0] && h.y > this.yta(b, h.z) - 0.5 && h.y < this.yta(b, h.z) + 2.8) ?? null;
  }
  id(id: string) {
    return this.lage.find((q) => q.b.id === id)!;
  }
  /** Har den som står på marken kommit till andra sidan av bandet? Golvets kant buktar ut bredvid det. */
  over({ fran, till }: Band, h: { z: number }) {
    return h.z < (fran[0] + till[0]) / 2;
  }
  /** Är båda uppe vid rutschkanan, eller redan förbi? */
  private samlade({ samlas = 0, fran }: Band) {
    return this.rum.v.hundar.every((h) => h.z < samlas || (h.z < samlas + 14 && h.y > fran[1] - 0.5));
  }
  steg() {
    const { med, mot, vand, rutsch, trots } = F.band, { v, bygg } = this.rum;
    v.hundar.forEach((h, n) => {
      const i = n as 0 | 1, { storlek } = v.typer[i];
      if (h.ombord || h.bubbla || this.rum.flyger(i)) return;
      const q = this.pa(h);
      if (q && q.b.vem === 'liten' && storlek === 'stor' && h.y < this.yta(q.b, h.z) + 0.4) {
        // Bara den lilla får plats på sitt band. Den stora som har skuttat in bredvid bågen studsar ut igen.
        bygg.hand('fabrik:boing', h.x, h.y + 0.5, h.z, i);
        return this.rum.tillbaka(i, { hojd: 1.5, tid: 0.6 });
      }
      // Går pilarna framåt åker hunden alltid med framåt, hur fort den än springer åt andra hållet.
      if (q) return bygg.skjuts(i, 0, -q.fart - (q.fart > 0 ? Math.max(0, h.vz - q.fart * (1 - trots)) : 0));
      // Den som står på marken på andra sidan sitt band är över, hur den än kom dit.
      if (h.paMarken && this.rum.hemma(i)) for (const s of this.lage) {
        if (s.klar || s.b.vem !== storlek || !this.over(s.b, h)) continue;
        for (const k of this.lage) if ((k.b.grupp ?? k.b.id) === (s.b.grupp ?? s.b.id)) k.klar = true;
        bygg.hand('fabrik:over', h.x, s.b.till[1], s.b.till[0], i);
        bygg.framsteg();
      }
    });
    for (const q of this.lage) {
      const fram = q.b.vem ? q.klar || this.rum.drivs(q.b.grupp ?? q.b.id) !== !!q.b.fram : this.samlade(q.b);
      const mal = !fram ? -mot : q.b.vem ? med : rutsch, forr = q.fart, max = ((med + mot) / vand) * DT;
      q.fart += Math.max(-max, Math.min(max, mal - q.fart));
      q.gatt += q.fart * DT;
      if (forr < 0 !== q.fart < 0) bygg.hand('fabrik:vand', q.b.x, this.yta(q.b, (q.b.fran[0] + q.b.till[0]) / 2), (q.b.fran[0] + q.b.till[0]) / 2, undefined, +(q.fart > 0));
    }
  }
  glider(): Glid[] {
    return this.lage.map((q): Glid => [q, ['gatt', 'fart']]);
  }
  losta() {
    return [...new Set(this.lage.filter((q) => q.b.vem && q.klar).map((q) => q.b.grupp ?? q.b.id))];
  }
}

/** Skopverket: muggar på ett band som går rakt upp längs en vägg. x är mitten, z väggens framsida och topp golvet där uppe. */
export interface Skopdata { id: string; x: number; z: number; topp: number; antal: number }
/** Så långt under golvet börjar vägen upp. */
const BOTTEN = -1.2;
export class Skopverk implements Tillagg {
  fart = -F.skopor.ner;
  gatt = 0;
  /** Muggen som var och en sitter i eller väntar på, och hur långt den har kommit ner i den. */
  readonly rid: ({ mugg: number; f: number; fran: [number, number, number] } | null)[] = [null, null];
  readonly vantar = [false, false];
  /** Har båda kommit upp går muggarna uppåt för alltid. */
  klar = false;
  constructor(private rum: Rum, readonly d: Skopdata) {
    this.klar = rum.bygg.lost(d.id);
    if (this.klar) this.fart = F.skopor.upp;
    // Ingen går in under muggarna. De som ska upp hoppar i framifrån. Tornet sticker upp en bit in på våningen ovanför.
    rum.bygg.block({ x: d.x, topp: d.topp + 2, z: d.z + 0.2, b: 3.1, h: d.topp + 4, d: 3.4, typ: 'mur' });
  }
  get langd() {
    return this.d.antal * F.skopor.avst;
  }
  /** Hur långt muggen har kommit på sitt varv, räknat från botten på framsidan. */
  lage(k: number) {
    const L = this.langd;
    return (((this.gatt + k * F.skopor.avst) % L) + L) % L;
  }
  /** Muggens botten på vägen upp. */
  hojd(k: number) {
    return BOTTEN + this.lage(k);
  }
  /** Här ställer man sig. */
  get plats(): [number, number] {
    return [this.d.x, this.d.z + 3];
  }
  private nara(h: HundLage) {
    return h.y < 0.6 && Math.abs(h.x - this.d.x) < 1.7 && h.z > this.d.z + 1.8 && h.z < this.d.z + 4.3;
  }
  handling(h: HundLage) {
    return this.fart > 0.5 && this.nara(h) ? ({ typ: 'egen', id: 'skopa' } as const) : null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (id !== 'skopa' || !this.nara(h)) return;
    this.vantar[i] = true;
    Object.assign(h, { ombord: 'skopa', vx: 0, vz: 0, fast: '' });
  }
  steg() {
    const { upp, ner } = F.skopor, mal = this.rum.drivs(this.d.id) || this.klar ? upp : -ner, forr = this.fart;
    this.fart += Math.max(-9 * DT, Math.min(9 * DT, mal - this.fart));
    this.gatt += this.fart * DT;
    if (forr < 0 !== this.fart < 0) this.rum.bygg.hand('fabrik:vand', this.d.x, 1.4, this.d.z + 1, undefined, +(this.fart > 0));
    if (!this.klar && this.rum.v.hundar.every((h) => h.paMarken && !h.ombord && h.y > this.d.topp - 0.4 && h.z < this.d.z - 0.4)) {
      this.klar = true;
      this.rum.bygg.framsteg();
    }
  }
  glider(): Glid[] {
    return [[this, ['gatt', 'fart']], ...this.rid.flatMap((r): Glid[] => (r ? [[r, ['f']]] : []))];
  }
  losta() {
    return this.klar ? [this.d.id] : [];
  }
  styr(h: HundLage, i: 0 | 1) {
    if (h.ombord !== 'skopa') return false;
    const { d } = this, q = this.rid[i];
    h.vinkel += Math.atan2(Math.sin((q ? 0.35 : Math.PI) - h.vinkel), Math.cos((q ? 0.35 : Math.PI) - h.vinkel)) * Math.min(1, DT * 8);
    if (!q) {
      if (this.fart < 0) {
        // Bandet vände innan någon mugg hann fram.
        this.vantar[i] = false;
        h.ombord = '';
        return false;
      }
      const upptagen = this.rid[i ? 0 : 1]?.mugg;
      for (let k = 0; k < d.antal; k++) {
        const y = this.hojd(k);
        if (k === upptagen || y < -0.35 || y > 0.15) continue;
        this.vantar[i] = false;
        this.rid[i] = { mugg: k, f: 0, fran: [h.x, h.y, h.z] };
        this.rum.bygg.hand('fabrik:skopa', h.x, h.y, h.z, i);
        break;
      }
      return true;
    }
    q.f = Math.min(1, q.f + DT / 0.32);
    const y = this.hojd(q.mugg) + 0.14, f = q.f, mitt = d.z + 0.98;
    h.x = q.fran[0] + (d.x - q.fran[0]) * f;
    h.z = q.fran[2] + (mitt - q.fran[2]) * f;
    h.y = q.fran[1] + (y - q.fran[1]) * f + Math.sin(f * Math.PI) * 0.8;
    h.vy = 0;
    const sida = i ? 0.95 : -0.95;
    if (f >= 1 && y >= d.topp - 0.15) {
      this.rid[i] = null;
      // Högt över hjulet och schaktet, där muggarna går ner igen.
      this.rum.kasta(i, [d.x + sida, d.topp, d.z - 2.6], { hojd: 1.75, tid: 0.62 });
      this.rum.bygg.hand('fabrik:avskopa', h.x, h.y, h.z, i);
    } else if (f >= 1 && this.fart < 0 && y < 0.35) {
      this.rid[i] = null;
      this.rum.kasta(i, [d.x + sida, 0, d.z + 3.4], { hojd: 0.6, tid: 0.4 });
    }
    return true;
  }
  runt(): [number, number, number][] {
    return [[this.d.x, this.d.z + 0.9, 1.2]];
  }
}

/** Löpbandet: den stora springer på stället, och då går korgen med vännen upp. Mitten av bandet, dess längd och bredd, och korgen. */
export interface Lopdata { x: number; z: number; l: number; b: number; korg: { x: number; z: number; topp: number; ut: P3 } }
export class Lopbandet implements Tillagg {
  fart = 0;
  gatt = 0;
  /** Hur högt korgen hänger, och vem som sitter i den. */
  y = 0;
  vem: 0 | 1 | null = null;
  private korgen: Kroppen;
  constructor(private rum: Rum, readonly d: Lopdata) {
    // En båge längst fram, så att ingen springer av bandet.
    rum.bygg.block({ x: d.x, topp: 5, z: d.z - d.l / 2 - 0.1, b: d.b + 0.4, h: 5, d: 0.3, typ: 'mur' });
    rum.bygg.block({ x: d.x, topp: 0.14, z: d.z, b: d.b, h: 0.14, d: d.l, typ: 'hylla' });
    // Hjulet som lindar upp repet, och korgen när den står på golvet.
    rum.bygg.rund(d.x + d.b / 2 + 0.6, 1.1, d.z - d.l / 2 + 0.55, 0.42, 1.1, true);
    this.korgen = rum.bygg.rund(d.korg.x, 0.8, d.korg.z, 0.92, 0.8, true);
  }
  pa(h: { x: number; y: number; z: number }) {
    return Math.abs(h.x - this.d.x) < this.d.b / 2 + 0.1 && Math.abs(h.z - this.d.z) < this.d.l / 2 + 0.1 && h.y < 1.2;
  }
  steg() {
    const { d, rum } = this, { v, bygg } = rum, i = v.med('klibb'), h = v.hundar[i], pa = v.typer[i].storlek === 'stor' && !h.ombord && !rum.flyger(i) && this.pa(h), forr = this.fart, y = this.y;
    this.fart += ((pa ? Math.max(0, -h.vz) : 0) - this.fart) * Math.min(1, DT * (pa ? 6 : 2.5));
    this.gatt -= this.fart * DT;
    // Bandet rullar bakåt precis lika fort som hunden springer, så den blir kvar mitt på.
    if (pa) bygg.skjuts(i, 0, this.fart + (this.fart > 1 ? Math.max(-1.5, Math.min(1.5, (d.z - h.z) * 3)) : 0));
    if (forr < 1.5 && this.fart >= 1.5) bygg.hand('fabrik:lopband', d.x, 0.2, d.z, i, 1);
    this.y = Math.max(0, Math.min(d.korg.topp, y + (this.fart > 1 ? this.fart * F.lopband.upp : -F.lopband.ner) * DT));
    if (y > 0 && this.y === 0 && this.vem !== null) bygg.hand('fabrik:korgner', d.korg.x, 0.2, d.korg.z);
    // Den kommer inte ner på någon som står under den.
    if (this.y > 0.4) this.korgen.form.setEnabled(false);
    else if (!v.hundar.some((q) => !q.ombord && q.y < 1.2 && Math.hypot(q.x - d.korg.x, q.z - d.korg.z) < 1.45)) this.korgen.form.setEnabled(true);
    if (this.vem === null || this.y < d.korg.topp) return;
    const n = this.vem;
    this.vem = null;
    rum.kasta(n, d.korg.ut, { hojd: 0.8, tid: 0.45 });
    bygg.hand('fabrik:korgupp', d.korg.x, d.korg.topp, d.korg.z, n);
    bygg.framsteg();
  }
  /** Är den lilla uppe på våningen? Hoppar den ner igen är det bara att åka en gång till, tills muggarna går upp för alltid. */
  get uppe() {
    const h = this.rum.v.hundar[this.rum.v.med('skall')], { korg } = this.d;
    return !h.ombord && h.y > korg.topp - 0.5 && h.z < korg.z - 1;
  }
  /** Behövs korgen? */
  get behovs() {
    return !this.uppe && !this.rum.klart('skopor');
  }
  handling(h: HundLage, i: 0 | 1) {
    const { korg } = this.d;
    return this.behovs && this.vem === null && this.y < 0.5 && h.y < 1 && this.rum.v.typer[i].storlek === 'liten' && Math.hypot(h.x - korg.x, h.z - korg.z) < 2.2 ? ({ typ: 'egen', id: 'korgen' } as const) : null;
  }
  gor(_h: HundLage, i: 0 | 1, id: string) {
    if (id !== 'korgen') return;
    const { korg } = this.d;
    this.vem = i;
    this.rum.kasta(i, [korg.x, this.y + 0.35, korg.z], { hojd: 1, tid: 0.42 });
    this.rum.bygg.hand('fabrik:korg', korg.x, this.y, korg.z, i);
  }
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const { korg } = this.d;
    if (this.vem !== i) return false;
    if (s.hopp > 0 && this.y < 0.6) {
      this.vem = null;
      this.rum.kasta(i, [korg.x - 0.6, 0, korg.z + 2.2], { hojd: 0.8, tid: 0.4 });
      return true;
    }
    Object.assign(h, { x: korg.x, y: this.y + 0.35, z: korg.z, vx: 0, vz: 0, vy: 0, ombord: 'korgen', paMarken: false });
    h.vinkel += Math.atan2(Math.sin(-0.6 - h.vinkel), Math.cos(-0.6 - h.vinkel)) * Math.min(1, DT * 6);
    return true;
  }
  runt(): [number, number, number][] {
    return [[this.d.korg.x, this.d.korg.z, 0.9], [this.d.x, this.d.z - this.d.l / 2 - 0.1, this.d.b / 2 + 0.2]];
  }
  glider(): Glid[] {
    return [[this, ['gatt', 'fart', 'y']]];
  }
}
