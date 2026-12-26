import { INST } from '../installningar';
import type { Mal, Yta } from './bana';
import { klam, mjuk, vand, type P3, type Skuttare } from './fjallvagar';
import { STILLA, type Styrning } from './styrning';
import type { Byggare, Kroppen } from './tillagg';
import type { HundLage, Varld } from './varld';

/**
 * Isbjörnen på platån. Där hennes blick faller är snön ljus, och den som är mörk syns där. Hundarna tar sig förbi i tre steg:
 * 1. Den som rullar sig i en snöhög blir vit och syns inte på en stund.
 * 2. De lockar åt varandra: den lilla skäller bakom sitt isblock, och den stora drar ner snön från en gren. Björnen går dit det lät, och då är den andra sidan fri.
 * 3. Hon märker dem ändå, reser sig och ryter, och båda springer ut på sjöns is, som inte håller för henne.
 * Den som blir upptäckt blåses tillbaka ett steg som en snöboll. Allt är en ren funktion av läget, utan slump.
 */
const DT = INST.steg, B = INST.fjall.bjorn;
/** Så långt framför björnen, i meter, är den första hunden när hon börjar gå. */
const VAKNAR = 50;
type Par<T> = [liten: T, stor: T];
type XZ = [x: number, z: number];
export interface Bjornplats {
  id: string;
  y: number;
  /** Där hon vaktar, och ytan hon håller sig på när något låter. */
  hem: XZ;
  ruta: Yta;
  /** Snöhögarna att rulla sig i, en för varje hund, och hur stora de är. */
  hogar: Par<XZ>;
  hogR: number;
  /** Två rader med ställen att gömma sig på. */
  skydd: [Par<XZ>, Par<XZ>];
  /** Här skakar den som är vit av sig snön. */
  skakar: number;
  /** Det som gömställena ligger bakom: x, z och radie. Tre isblock, och till sist högen av snö från granen. */
  block: [x: number, z: number, r: number][];
  /** Snön har blåst ihop till låga kanter tvärs över vägen. Man hoppar upp på dem och springer ner på andra sidan. */
  kanter: number[];
  /** Rampen av snö mot gondolens tak: bredden, var den börjar, var den är framme och var den tar slut, och höjden. */
  ramp: { x: [number, number]; z: [number, number, number]; h: number };
  /** Granen med den tunga grenen: stammen, grenens spets där den stora tar tag, och där snön dunsar ner. */
  gran: { stam: XZ; spets: P3; duns: XZ };
  /** Där hon stannar, vid sjön. */
  stopp: XZ;
  /** Idet där ungen bor, hur stort det är och åt vilket håll öppningen vetter. */
  ide: { x: number; z: number; r: number; vinkel: number };
  /** Vallarna av snö som leder in mot linbanan: från, till och halva bredden. */
  vallar: [fran: XZ, till: XZ][];
}
/** En kant av snö: hur hög den är framtill, och hur lång backen är ner på andra sidan. */
export const KANT = { h: 0.45, d: 2.4 };
/** vaktar: går fram och tillbaka och tittar. lockad: på väg mot något som lät. ryter: har sett någon. reser: på bakbenen, strax innan jakten. hem: tillbaka till sin plats. lugn: sitter vid kanten hos sin unge. */
export type Bjornlage = 'vaktar' | 'lockad' | 'ryter' | 'reser' | 'jagar' | 'hem' | 'lugn';

/** Vandringen fram och tillbaka: några steg, ett stopp för att nosa, och sedan åt andra hållet. Från -1 till 1. */
export function vandring(t: number) {
  const f = ((t / B.varv) % 1 + 1) % 1, u = f * 2, bit = u < 1 ? u : u - 1, s = mjuk(klam(bit / 0.62, 0, 1)) * 2 - 1;
  return u < 1 ? s : -s;
}

export class Bjornen {
  x: number;
  z: number;
  /** Åt vilket håll kroppen pekar: 0 är mot kameran, som för hundarna. */
  vinkel = 0;
  fart = 0;
  /** Dit hon tittar, och hur brett: halva vinkeln på det ljusa i snön. */
  blick = 0;
  halva: number = B.vid;
  lage: Bjornlage = 'vaktar';
  /** Sekunder i läget, och på hennes egen klocka. */
  tid = 0;
  klocka = 0;
  /** Hur vit varje hund är, från 0 till 1. */
  readonly vit: [number, number] = [0, 0];
  /** Hur nära varje hund är att bli upptäckt, från 0 till 1. */
  readonly marker: [number, number] = [0, 0];
  /** Sekunder kvar av rullningen i snön. */
  readonly rullar: [number, number] = [0, 0];
  /** Sekunder som snöboll, för den som har blivit bortblåst. */
  readonly boll: [number, number] = [0, 0];
  /** Så långt har varje hund kommit: 0 är början, 1 och 2 är gömställena. */
  readonly natt: [number, number] = [0, 0];
  /** Det som lät: var, hur länge det lockar och vem som gjorde det. */
  lock: { x: number; z: number; kvar: number; vem: 'skall' | 'gren'; i: 0 | 1 } | null = null;
  /** Grenen: hur långt ner den är dragen, och hur mycket snö som ligger på den. */
  drag = 0;
  sno = 1;
  /** Så många gånger i rad någon har blivit upptäckt på samma ställe. */
  missar = 0;
  /** Hundarna är ute på isen. */
  lost: boolean;
  /** Den som björnen ryter åt. */
  mot: P3;
  private forr: [number, number] = [9e9, 9e9];
  private kropp: Kroppen;
  private anda = 0;
  private morrat = [false, false];
  private skramd = false;
  private stegen = 0;
  /** När ungen är på väg hem styrs hon av `bjornungen.ts`, och det här är vad hon gör. */
  egen = false;
  pose: 'sitter' | 'star' | 'gar' | 'nosar' | 'reser' = 'sitter';

  constructor(private v: Varld, private bygg: Byggare, readonly d: Bjornplats, private skutt: Skuttare, readonly undan: (i: 0 | 1) => boolean) {
    this.lost = bygg.lost(d.id);
    [this.x, this.z] = this.lost ? d.stopp : d.hem;
    this.mot = [d.hem[0], d.y, d.hem[1] + 9];
    if (this.lost) (this.lage = 'lugn'), (this.tid = 99), (this.vinkel = Math.PI);
    this.kropp = bygg.rund(this.x, d.y + 1.7, this.z, 1.25, 1.7, true);
    for (const [x, z, r] of d.block) bygg.rund(x, d.y + r * 1.45, z, r, r * 1.45, true);
    bygg.rund(d.gran.stam[0], d.y + 3, d.gran.stam[1], 0.42, 3, true);
    bygg.rund(d.ide.x, d.y + d.ide.r * 1.1, d.ide.z, d.ide.r, d.ide.r * 1.1, true);
    for (const z of d.kanter) bygg.block({ typ: 'osynlig', x: 0, z: z - KANT.d / 2, topp: d.y + KANT.h, slutt: d.y, h: KANT.h, b: 21, d: KANT.d });
    const { x: [rx0, rx1], z: [ra, rb, rc], h } = d.ramp, rx = (rx0 + rx1) / 2, rb_ = rx1 - rx0;
    bygg.block({ typ: 'osynlig', x: rx, z: (ra + rb) / 2, topp: d.y, slutt: d.y + h, h: 1, b: rb_, d: ra - rb });
    bygg.block({ typ: 'osynlig', x: rx, z: (rb + rc) / 2, topp: d.y + h, h: h + 1, b: rb_, d: rb - rc });
    for (const [[x0, z0], [x1, z1]] of d.vallar) {
      const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
      bygg.block({ typ: 'osynlig', x: (x0 + x1) / 2, z: (z0 + z1) / 2, topp: d.y + 1.5, h: 1.5, b: 0.9, d: l, vrid: Math.atan2(dx, dz) });
    }
  }
  private get stor() { return this.v.med('klibb'); }
  /** Spår för den lilla är 0 och för den stora 1. */
  private spar(i: number) { return i === this.stor ? 1 : 0; }
  private annan(i: 0 | 1) { return this.v.hundar[i ? 0 : 1]; }
  /** För varje miss lyssnar hon längre och behöver längre tid på sig för att se någon. */
  get talamod() { return 1 + B.lugn[0] * Math.min(12, this.missar); }
  /** Så mycket av farten har hon kvar i jakten. Den blir lite lägre för varje miss. */
  get iver() { return Math.max(0.5, 1 - B.lugn[1] * this.missar); }
  /** Har båda kommit förbi henne? Då är det bara jakten kvar. */
  forbi() { return this.natt.every((n, i) => n > 1 || this.undan(i as 0 | 1)); }
  iSkydd(h: { x: number; z: number }, rad: 0 | 1, i: 0 | 1) {
    const [x, z] = this.d.skydd[rad][this.spar(i)];
    return Math.hypot(h.x - x, h.z - z) < B.skydd;
  }
  /** Är hunden på platån och går att se? Den som är vit, sitter bakom ett isblock eller är i luften syns inte. */
  syns(i: 0 | 1) {
    const h = this.v.hundar[i];
    return !this.skutt.nu[i] && !h.ombord && !h.bubbla && Math.abs(h.y - this.d.y) < 2.4 && this.vit[i] < 0.12 && !this.d.skydd.some((rad) => rad.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < B.skydd));
  }
  /** Så långt in i det ljusa är platsen, i meter, eller minus utanför. */
  ljust(x: number, z: number) {
    if (this.lage !== 'vaktar' && this.lage !== 'lockad') return -1;
    const dx = x - this.x, dz = z - this.z, a = Math.atan2(dx, dz) - this.blick;
    return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < this.halva ? B.ljus - Math.hypot(dx, dz) : -1;
  }

  // ---------- Snöhögen ----------
  vid(h: HundLage, i: 0 | 1) {
    return !this.lost && !this.rullar[i] && this.vit[i] < 0.6 && Math.abs(h.y - this.d.y) < 0.8 && this.d.hogar.some(([x, z]) => Math.hypot(h.x - x, h.z - z) < this.d.hogR + 0.7);
  }
  rulla(h: HundLage, i: 0 | 1) {
    this.rullar[i] = B.rullar;
    h.antalRull++;
    this.bygg.hand('fjall:rullasno', h.x, h.y, h.z, i);
    this.bygg.framsteg();
  }

  // ---------- Så flyttas hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (!this.rullar[i]) return this.dra(h, i, s);
    // Runt på rygg, in mot mitten av högen.
    this.rullar[i] = Math.max(0, this.rullar[i] - DT);
    this.vit[i] = Math.max(this.vit[i], klam(1.25 - this.rullar[i] / B.rullar, 0, 1));
    this.bygg.knapp(i, STILLA);
    Object.assign(h, { vx: 0, vy: 0, vz: 0, y: this.d.y, paMarken: true });
    if (!this.rullar[i]) this.bygg.hand('fjall:vit', h.x, h.y + 0.5, h.z, i);
    return true;
  }
  grepp() {
    const { gran: { spets } } = this.d, h = this.v.hundar[this.stor];
    return this.lost || this.undan(this.stor) || Math.abs(h.y - this.d.y) > 1.5 ? [] : [{ id: 'bjorngren', x: spets[0], z: spets[2], r: -3.6 }];
  }
  /** Den stora drar i grenen med svansen, tills snön dunsar ner. */
  private dra(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (i !== this.stor || h.fast !== 'bjorngren') return false;
    this.bygg.knapp(i, { ...STILLA, formaga: s.formaga, hallerFormaga: s.hallerFormaga });
    if (!s.hallerFormaga || this.lage === 'reser' || this.lage === 'jagar') return (h.fast = ''), false;
    const { gran: { stam, spets } } = this.d, dx = spets[0] - stam[0], dz = spets[2] - stam[1], l = Math.hypot(dx, dz), ut = 0.75 + 0.35 * mjuk(this.drag);
    const till = [spets[0] + (dx / l) * ut, spets[2] + (dz / l) * ut], k = Math.min(1, 9 * DT), x = h.x + (till[0] - h.x) * k, z = h.z + (till[1] - h.z) * k;
    Object.assign(h, { vx: (x - h.x) / DT, vy: 0, vz: (z - h.z) / DT, x, z, y: this.d.y, paMarken: true, fast: 'bjorngren' });
    vand(h, Math.atan2(dx, dz), 10);
    return true;
  }

  /** Ett skall hörs. Kommer det från ett gömställe eller långt bortifrån går hon dit och tittar. */
  skall(h: HundLage, i: 0 | 1) {
    if (this.lage !== 'vaktar' && this.lage !== 'lockad') return;
    if (Math.abs(h.y - this.d.y) > 2 || h.z > this.d.hogar[0][1] + 3.5) return;
    this.locka(h.x, h.z, B.lockar, 'skall', i);
  }
  private locka(x: number, z: number, kvar: number, vem: 'skall' | 'gren', i: 0 | 1) {
    this.lock = { x, z, kvar: kvar * this.talamod, vem, i };
    if (this.lage !== 'lockad') this.till('lockad');
    this.bygg.hand('fjall:lockas', this.x, this.d.y + 1.5, this.z, i, vem === 'gren' ? 1 : 0);
    this.bygg.framsteg();
  }
  private till(lage: Bjornlage) {
    this.lage = lage;
    this.tid = 0;
  }

  steg() {
    const { d } = this;
    // Hon börjar gå först när någon är på väg. Längre bort än så varken syns eller hörs hon.
    if (this.v.hundar.every((h) => h.z > d.hem[1] + VAKNAR)) return;
    this.klocka += DT;
    this.tid += DT;
    this.snon();
    if (this.lost) return this.lugna();
    this.grenen();
    const nu = this.lage;
    if (nu === 'vaktar') this.vakta();
    else if (nu === 'lockad') this.lystra();
    else if (nu === 'ryter') this.tid > B.ryter && this.till('hem');
    else if (nu === 'reser') this.res();
    else if (nu === 'jagar') this.jaga();
    else if (nu === 'hem' && (this.ga(d.hem[0], d.hem[1], B.hem) || this.tid > 6)) this.till('vaktar'), (this.anda = 0);
    if (this.lage === 'vaktar' || this.lage === 'lockad') this.titta();
    this.kropp.form.setTranslation({ x: this.x, y: d.y + 0.85, z: this.z });
    this.kropp.form.setEnabled(this.lage !== 'jagar' && this.lage !== 'reser');
    if (!this.v.hundar.every((_, i) => this.undan(i as 0 | 1))) return;
    this.lost = true;
    this.skramd = false;
    // Var hon inte efter dem när den sista kom ut på isen springer hon fram till kanten ändå.
    this.till('lugn');
    this.bygg.framsteg();
    this.bygg.hand('fjall:undan', this.x, d.y + 1, this.z);
  }
  /** Snön i pälsen smälter lite i taget. Vid det första gömstället skakar de av sig den. */
  private snon() {
    this.v.hundar.forEach((h, i) => {
      const { d } = this, fore = this.vit[i];
      if (this.boll[i]) this.boll[i] += DT;
      if (!this.rullar[i]) this.vit[i] = Math.max(0, fore - DT / B.vit);
      if (fore > 0.12 && this.natt[i] < 2 && this.forr[i] > d.skakar && h.z <= d.skakar && h.z > d.skakar - 2) {
        this.vit[i] = 0;
        this.bygg.hand('fjall:skakar', h.x, h.y + 0.5, h.z, i);
      }
      this.forr[i] = h.z;
      for (const rad of [0, 1] as const) if (this.natt[i] <= rad && this.iSkydd(h, rad, i as 0 | 1) && h.paMarken && !this.skutt.nu[i as 0 | 1]) {
        this.natt[i] = rad + 1;
        // Hälften av hjälpen är kvar till nästa bit.
        this.missar = this.missar >> 1;
        this.bygg.framsteg();
      }
    });
  }
  private grenen() {
    const h = this.v.hundar[this.stor], drar = h.fast === 'bjorngren', fore = this.drag, { gran } = this.d;
    this.drag = klam(this.drag + (drar ? DT / B.drar : -DT / 0.25), 0, 1);
    if (!drar) this.sno = Math.min(1, this.sno + DT / B.snoar);
    if (this.drag < 1 || fore >= 1 || this.sno < 0.6) return;
    // Hela lasset dunsar ner, och en del av det hamnar på den som drog.
    this.sno = 0;
    this.vit[this.stor] = 1;
    this.bygg.hand('fjall:gren', gran.duns[0], this.d.y, gran.duns[1], this.stor);
    if (this.lage === 'vaktar' || this.lage === 'lockad') this.locka(gran.duns[0], gran.duns[1], B.dunsar, 'gren', this.stor);
  }

  /** Ett steg på väg mot en plats. Sant när hon är framme. */
  private ga(x: number, z: number, fart: number, nara = 0.12): boolean {
    const dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz);
    this.fart += (Math.min(fart, l * 4) - this.fart) * Math.min(1, 7 * DT);
    if (l > 1e-3) (this.x += (dx / l) * Math.min(l, this.fart * DT)), (this.z += (dz / l) * Math.min(l, this.fart * DT));
    if (l > 0.35) this.vandMot(Math.atan2(dx, dz), 4.5);
    this.tassa();
    return l < nara + 0.02;
  }
  private vandMot(vinkel: number, fart: number) {
    const a = vinkel - this.vinkel;
    this.vinkel += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, fart * DT);
  }
  /** Ett dovt steg för varje meter. */
  private tassa() {
    const fore = Math.floor(this.stegen);
    this.stegen += (this.fart * DT) / (this.lage === 'jagar' ? 2.1 : 1.15);
    if (Math.floor(this.stegen) !== fore) this.bygg.hand(this.lage === 'jagar' ? 'fjall:galopp' : 'fjall:bjornsteg', this.x, this.d.y, this.z);
  }
  private vakta() {
    const { hem } = this.d, x = hem[0] + vandring(this.klocka) * B.ga[0], fore = this.x;
    // Hon går i sidled och nosar i snön, men tittar hela tiden mot dem som kommer.
    this.x += klam(x - this.x, -B.ga[1] * DT, B.ga[1] * DT);
    this.z += klam(hem[1] - this.z, -B.ga[1] * DT, B.ga[1] * DT);
    this.fart = Math.abs(this.x - fore) / DT;
    if (this.fart > 0.25) this.vandMot(Math.sign(this.x - fore) * 1.25, 3);
    else this.vandMot(0, 1.6);
    this.tassa();
    this.blick += (Math.sin(this.klocka * 0.9) * 0.12 - this.blick) * Math.min(1, 5 * DT);
    this.halva += (B.vid - this.halva) * Math.min(1, 9 * DT);
    // Båda är förbi. Strax märker hon dem.
    this.anda = this.forbi() ? this.anda + DT : 0;
    if (this.anda > B.andas) this.marktDem();
  }
  private lystra() {
    const { ruta: [x0, x1, z0, z1] } = this.d, q = this.lock!;
    q.kvar -= DT;
    // Skäller någon och sedan springer följer hon den med blicken, om den syns.
    if (q.vem === 'skall' && this.syns(q.i)) (q.x = this.v.hundar[q.i].x), (q.z = this.v.hundar[q.i].z);
    const dx = q.x - this.x, dz = q.z - this.z, l = Math.hypot(dx, dz) || 1, fram = Math.max(0, l - B.nosar);
    const [x, z] = [klam(this.x + (dx / l) * fram, x0, x1), klam(this.z + (dz / l) * fram, z0, z1)];
    this.ga(x, z, B.gar);
    if (Math.hypot(x - this.x, z - this.z) < 0.4) this.vandMot(Math.atan2(dx, dz), 4);
    const a = Math.atan2(dx, dz) - this.blick;
    this.blick += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, 10 * DT);
    this.halva += (B.smal - this.halva) * Math.min(1, 10 * DT);
    if (this.forbi()) return this.marktDem();
    if (q.kvar > 0) return;
    this.lock = null;
    this.till('vaktar');
    // Hon tar upp vandringen där hon är.
    this.anda = 0;
  }
  /** Ser hon någon? Den som är i det ljusa för länge blir upptäckt, och den som är ensam bakom henne hörs. */
  private titta() {
    this.v.hundar.forEach((h, k) => {
      const i = k as 0 | 1, inne = this.ljust(h.x, h.z), bakom = h.z < this.d.skydd[1][0][1] - B.skydd && !this.forbi();
      const pa = !this.skutt.nu[i] && !h.ombord && !h.bubbla && Math.abs(h.y - this.d.y) < 2.4 && !this.undan(i);
      const nara = pa && Math.hypot(h.x - this.x, h.z - this.z) < B.nara, syns = this.syns(i) && inne > 0;
      // Alldeles i kanten av ljuset morrar hon bara, så att man hinner backa.
      const hogst = nara || bakom || inne > B.varnar ? 1 : 0.7;
      const vill = pa && (nara || bakom || syns);
      this.marker[i] = klam(this.marker[i] + (vill ? DT / (nara || bakom ? 0.32 : B.marker * this.talamod) : -DT / 0.4), 0, Math.max(hogst, this.marker[i]));
      if (vill && this.marker[i] > 0.35 && !this.morrat[i]) (this.morrat[i] = true), this.bygg.hand('fjall:morrar', this.x, this.d.y + 1.5, this.z, i);
      if (this.marker[i] < 0.1) this.morrat[i] = false;
      if (this.marker[i] >= 1) this.sag(h, i);
    });
  }
  /** Upptäckt: hon ryter så att snön yr, och hunden rullar tillbaka som en boll. */
  private sag(h: HundLage, i: 0 | 1) {
    this.till('ryter');
    this.lock = null;
    this.mot = [h.x, h.y, h.z];
    this.vandMot(Math.atan2(h.x - this.x, h.z - this.z), 60);
    this.bygg.hand('fjall:ryter', this.x, this.d.y + 1.6, this.z, i, 0);
    this.blas(h, i);
  }
  private blas(h: HundLage, i: 0 | 1) {
    const { d } = this, s = this.spar(i), o = this.annan(i), n = this.natt[i], [x, z] = n ? d.skydd[n - 1][s] : [d.hogar[s][0], d.hogar[s][1] + d.hogR + 1.1];
    const nara = Math.hypot(o.x - x, o.z - z) < 1.2;
    this.missar++;
    this.marker[i] = this.vit[i] = this.rullar[i] = 0;
    this.boll[i] = DT;
    this.bygg.hand('fjall:blases', h.x, h.y + 0.6, h.z, i);
    this.skutt.ivag(h, i, [x + (nara ? (s ? -1.3 : 1.3) : 0), d.y, z + (nara ? 0.5 : 0)], B.kast[0], B.kast[1], z > h.z ? -2 : 2, () => ((this.boll[i] = 0), this.bygg.hand('fjall:snohund', h.x, h.y, h.z, i)));
  }

  // ---------- Jakten ----------
  private marktDem() {
    this.till('reser');
    this.lock = null;
    this.skramd = false;
  }
  private res() {
    const rygg = this.v.hundar.filter((_, i) => !this.undan(i as 0 | 1)), n = Math.max(1, rygg.length);
    const x = rygg.reduce((a, h) => a + h.x, 0) / n, z = rygg.reduce((a, h) => a + h.z, 0) / n;
    this.fart = 0;
    this.vandMot(Math.atan2(x - this.x, z - this.z), 7);
    this.mot = [x, this.d.y, z];
    if (!this.skramd && this.tid > 0.3) {
      this.skramd = true;
      this.bygg.hand('fjall:ryter', this.x, this.d.y + 2.6, this.z, undefined, 1);
      // Båda hoppar till.
      this.v.hundar.forEach((h, i) => { if (!this.undan(i as 0 | 1) && h.paMarken && !h.bubbla && !this.skutt.nu[i as 0 | 1]) (h.fast = ''), this.skutt.ivag(h, i as 0 | 1, [h.x, h.y, h.z - 0.3], 0.38, 0.6); });
    }
    if (this.tid > B.reser) this.till('jagar'), (this.fart = 2);
  }
  /** Hon springer efter den som är sist. Den som springer på hinner alltid, men bara precis. */
  private jaga() {
    const { d } = this, kvar = this.v.hundar.map((h, i) => ({ h, i: i as 0 | 1 })).filter(({ i }) => !this.undan(i) && !this.skutt.nu[i]);
    const jagad = kvar.filter(({ h }) => !h.ombord && !h.bubbla && Math.abs(h.y - d.y) < 3).sort((a, b) => b.h.z - a.h.z)[0], [sx, sz] = d.stopp;
    if (!jagad) return void this.ga(sx, Math.max(sz, this.z - 3), 3);
    const { h, i } = jagad, l = Math.hypot(h.x - this.x, h.z - this.z), lugn = this.iver;
    const vill = klam((7.2 + (l - B.tar - 0.9) * 1.5) * lugn, 3.4, B.fart * lugn), a = Math.atan2(h.x - this.x, h.z - this.z);
    this.fart += (vill - this.fart) * Math.min(1, 5 * DT);
    this.vandMot(a, 6);
    // Aldrig ut på isen.
    this.x = klam(this.x + Math.sin(a) * this.fart * DT, sx - 7, sx + 6);
    this.z = Math.max(sz, this.z + Math.cos(a) * this.fart * DT);
    this.tassa();
    if (l > B.tar) return;
    this.till('ryter');
    this.mot = [h.x, h.y, h.z];
    this.bygg.hand('fjall:ryter', this.x, d.y + 1.6, this.z, i, 2);
    this.blas(h, i);
  }
  /** Hundarna är undan. Hon bromsar vid isen, sätter sig och tittar ut mot sin unge. */
  private lugna() {
    if (this.egen || this.tid > 12) return;
    const [x, z] = this.d.stopp, fram = this.z - z, fore = this.fart;
    if (fram > 0.05) {
      const l = Math.hypot(x - this.x, fram), fart = Math.min(Math.max(this.fart, 6), Math.sqrt(2 * 13 * l) + 0.4);
      this.fart = fart;
      this.x += ((x - this.x) / l) * fart * DT;
      this.z = Math.max(z, this.z - (fram / l) * fart * DT);
      this.vandMot(Math.PI, 5);
      if (l < 2.6 && !this.skramd) (this.skramd = true), this.bygg.hand('fjall:bromsar', this.x, this.d.y, this.z);
      this.tassa();
    } else this.fart = 0;
    if (fore > 0 && !this.fart) this.till('lugn'), (this.z = z);
    this.kropp.form.setTranslation({ x: this.x, y: this.d.y + 0.85, z: this.z });
    this.kropp.form.setEnabled(true);
  }

  /** Flyttar henne dit ungens regler säger. */
  flytta(x: number, z: number, pose: Bjornen['pose']) {
    const dx = x - this.x, dz = z - this.z, l = Math.hypot(dx, dz);
    this.fart = l / DT;
    this.pose = pose;
    if (l > 1e-3) this.vandMot(Math.atan2(dx, dz), 7), this.tassa();
    [this.x, this.z] = [x, z];
    this.kropp.form.setTranslation({ x, y: this.d.y + 0.85, z });
  }
  vandtill(vinkel: number) {
    this.fart = 0;
    this.vandMot(vinkel, 5);
  }

  // ---------- Datorns hund, och tassarna som visar vägen ----------
  mal(i: 0 | 1): Mal | null {
    const { d } = this, h = this.v.hundar[i], o = this.annan(i), k = (i ? 0 : 1) as 0 | 1, s = this.spar(i), [px, pz] = d.hogar[s];
    if (this.lost || this.undan(i) || Math.abs(h.y - d.y) > 2.4) return null;
    const till = ([x, z]: XZ, gor?: Mal['gor'], nara = 0.45): Mal => ({ x, z, gor, nara });
    // Jakten: raka vägen ut på isen.
    if (this.lage === 'reser' || this.lage === 'jagar' || (this.forbi() && (this.lage === 'hem' || this.lage === 'ryter'))) return till([d.stopp[0] + (s ? -6 : 2.6), d.stopp[1] - 3], undefined, 0.2);
    if (!this.natt[i]) {
      if (this.vit[i] < 0.5) return { x: px, z: pz + d.hogR * 0.55, gor: 'skall', nara: 0.7 };
      return till(d.skydd[0][s]);
    }
    const har = this.iSkydd(h, 0, i), van = this.iSkydd(o, 0, k), lockad = this.lage === 'lockad' ? this.lock! : null;
    if (this.natt[i] === 1) {
      // Den som väl har börjat springa springer hela vägen. Annars är vägen fri så länge björnen tittar åt vännens håll.
      if (h.z < d.skydd[0][s][1] - 1 || (har && lockad && lockad.i !== i && lockad.kvar > 1.3 && this.halva < B.vid * 0.6)) return till(d.skydd[1][s]);
      // Den lilla lockar när vännen står redo på sin sida.
      if (har && !s && van && this.natt[k] === 1 && !lockad) return till([h.x, h.z], 'skall', 9);
      return till(d.skydd[0][s]);
    }
    // Den stora drar i grenen när vännen är redo.
    if (s && this.natt[k] === 1) return this.iSkydd(h, 1, i) && van && (!lockad || lockad.vem !== 'gren' || lockad.kvar < 0.4) && this.sno > 0.6 ? till([d.gran.spets[0] + 0.9, d.gran.spets[2] + 0.5], 'hall', 1.6) : till(d.skydd[1][s]);
    return till(d.skydd[1][s]);
  }
  /** Datorns hund står kvar i skyddet och väntar, och den väntar in spelaren innan den springer ut i ljuset. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    if (this.lost) return null;
    if (this.rullar[i]) return { ...s, x: 0, z: 0, hopp: 0, formaga: 0 };
    return null;
  }

  runt(): [number, number, number][] {
    const { d } = this, { ide, gran } = d;
    const vallar = d.vallar.flatMap(([[x0, z0], [x1, z1]]) => [0.12, 0.37, 0.62, 0.87].map((f): [number, number, number] => [x0 + (x1 - x0) * f, z0 + (z1 - z0) * f, 0.7]));
    return [...d.block, [gran.stam[0], gran.stam[1], 0.45], [ide.x, ide.z, ide.r], ...vallar, ...(this.lage === 'jagar' || this.lage === 'reser' ? [] : [[this.x, this.z, 1.3] as [number, number, number]])];
  }
  losta() {
    return this.lost ? [this.d.id] : [];
  }
}
