import { INST } from '../installningar';
import type { Banden } from './banden';
import type { P3, Rum } from './fabriken';
import type { Flack, Klibbet } from './klibbet';
import type { Styrning } from './styrning';
import { medKlocka, type Glid, type Kroppen, type Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Sockerruset. Den stora drar i ett handtag så att en jättetung vikt hissas, och när den slår ner krossas sockertoppen under den så att en bit far iväg till ett fat.
 * Den som äter en bit springer dubbelt så fort en liten stund. Så klarar den lilla ett band som går för fort, fast det droppar klibb på det, och från andra sidan vänder han bandet åt vännen.
 * Sedan får de var sin bit och springer sida vid sida över en bro av rån som rasar bakom dem.
 */
const F = INST.fabrik.socker, DT = INST.steg;
/** Radien på faten. De står på en fot, så att ingen kliver i dem. */
export const FAT = 0.34;
/** Vikten hänger i det stora hjulet, och repet som den stora drar i går över det lilla på samma axel. Därför går vikten dubbelt så långt som hon backar, och därför är den så tung att dra. */
export const HJUL = { stort: 0.42, litet: 0.21 } as const;
export interface Hammardata {
  id: string;
  /** Bordet med sockertoppen, och radien på det. */
  x: number;
  z: number;
  r: number;
  /** Så högt sitter axeln, och där hänger repet i sidled. Den stora backar bort från vikten med änden i munnen. */
  h: number;
  rep: number;
  /** Faten dit bitarna flyger. Bara den som fatet är till för äter ur det. */
  fat: { x: number; z: number; vem: 'liten' | 'stor' }[];
  /** En riktigt stor topp går inte sönder av slaget. Den spricker, och så måste vännen skälla sönder den innan sprickorna flyter ihop. */
  stor: boolean;
}
export interface Sockerdata {
  hammare: [Hammardata, Hammardata];
  /** Bandet som är för fort, platsen där det droppar klibb på det, och tunnan som klibbet kommer ur. */
  dropp: { band: string; z: number; tunna: { x: number; z: number; r: number; h: number } };
  bro: { x: number; b: number; fran: number; till: number; antal: number };
}
export interface Fat { d: Hammardata['fat'][number]; lage: 'tomt' | 'flyger' | 'ligger'; /** 0–1 i luften, eller sekunder tomt. */ t: number }
export interface Hammare {
  d: Hammardata;
  /** Hur högt karamellen hänger, 0–1, och om den är på väg ner. */
  lyft: number;
  faller: boolean;
  /** Hur mycket av sockertoppen som har vuxit upp, 0–1. */
  topp: number;
  /** Sekunder kvar som den är sprucken. */
  spricka: number;
  /** Hur många gånger sprickorna har flutit ihop igen utan att vännen hann skälla. */
  missar: number;
  /** Sekunder sedan slaget, och sedan toppen gick sönder. */
  slag: number;
  sonder: number;
  /** Den stora toppen är krossad. Då ligger en hög med bitar kvar, och faten fylls på av sig själva. */
  hog: boolean;
  fat: Fat[];
}
/** En klick klibb på väg ner mot bandet och sedan med det. */
export interface Droppe { flack: Flack; fall: number }
export interface Ran { ligger: boolean; /** Sekunder sedan den föll eller lades dit. */ t: number }
/** Handtagets plats, och de två stolparna som bär axeln. */
export const handtaget = ({ rep, z }: Hammardata): [x: number, z: number] => [rep, z - HJUL.stort - HJUL.litet];
/** Åt vilket håll hon backar: bort från vikten. */
const HALL = ({ x, rep }: Hammardata) => Math.sign(rep - x);
/** Här ligger repets lösa ände. */
export const repanden = (d: Hammardata): [x: number, z: number] => [d.rep + HALL(d) * 1.2, d.z + 0.1];
/** Här står den stora när hon tar änden i munnen, och så här långt har hon backat när vikten är `lyft` på väg upp. */
export const backar = (d: Hammardata, lyft = 0): [x: number, z: number] => [d.rep + HALL(d) * (2.2 + lyft * F.backar), d.z + 0.55];
export const stolpar = ({ x, z, r }: Hammardata): [x: number, z: number, r: number][] => [-1, 1].map((s) => [x + s * (r + 0.3), z - HJUL.stort, 0.17]);

export class Sockret implements Tillagg {
  readonly hammare: Hammare[];
  /** Den som äter: sekunder, och ur vilket fat. */
  readonly ater: ({ t: number; fat: Fat } | null)[] = [null, null];
  /** Sekunder kvar med dubbel fart, och hur många det var från början. */
  readonly rus = [0, 0];
  readonly hela = [1, 1];
  readonly droppar: Droppe[] = [];
  readonly ran: Ran[];
  readonly fas: { nu: 'hel' | 'rasar' | 'borta' | 'laggs'; t: number } = { nu: 'hel', t: 0 };
  klar: boolean;
  /** Missarna på bandet och på bron. Efter två i rad blir det lättare. */
  readonly missar = [0, 0];
  /** Sekunder tills nästa klick faller, och sidan där den förra föll. */
  tills = 0;
  sida = 1;
  private former: Kroppen[];
  constructor(private rum: Rum, readonly d: Sockerdata, private band: Banden, private klibbet: Klibbet) {
    const { bygg } = rum, { bro } = d, bit = (bro.fran - bro.till) / bro.antal;
    this.klar = bygg.lost('ranbron');
    this.hammare = d.hammare.map((q) => ({ d: q, lyft: 0, faller: false, topp: 1, spricka: 0, missar: 0, slag: 9, sonder: 9, hog: false, fat: q.fat.map((k) => ({ d: k, lage: 'tomt', t: 0 })) }));
    for (const q of d.hammare) {
      bygg.rund(q.x, q.h, q.z, q.r, q.h, true);
      for (const [x, z, r] of stolpar(q)) bygg.rund(x, q.h, z, r, q.h, true);
      for (const { x, z } of q.fat) bygg.rund(x, 0.9, z, FAT, 0.9, true);
    }
    const { tunna } = d.dropp;
    bygg.rund(tunna.x, tunna.h, tunna.z, tunna.r, tunna.h, true);
    this.ran = Array.from({ length: bro.antal }, () => ({ ligger: true, t: 9 }));
    this.former = this.ran.map((_, n) => bygg.block({ x: bro.x, topp: 0, z: bro.fran - (n + 0.5) * bit, b: bro.b, h: 0.3, d: bit, typ: 'hylla' }));
  }
  private storlek = (i: number) => this.rum.v.typer[i].storlek;
  /** Bandet som är för fort. */
  get bandet() {
    return this.band.id(this.d.dropp.band);
  }
  /** Står hunden på golvet bortom bandet, eller bortom bron? */
  overBandet = (h: HundLage) => h.z < this.bandet.b.till[0] - 0.2 && h.y > -0.3;
  /** Uddarna på den bortre stranden når längre fram än bron, så bredvid den räcker det att stå på dem. */
  overBron = (h: HundLage) => h.y > -0.3 && (h.z < this.d.bro.till - 0.2 || (h.z < this.d.bro.till + 1.2 && Math.abs(h.x - this.d.bro.x) > this.d.bro.b / 2 + 0.5));
  /** Det går lite lättare för varje miss. */
  private hjalp = (n: 0 | 1) => Math.min(INST.fabrik.mest, this.missar[n]);

  steg() {
    const { v, bygg } = this.rum;
    for (const q of this.hammare) this.sla(q);
    this.droppa();
    this.rasa();
    v.hundar.forEach((h, n) => {
      const i = n as 0 | 1;
      if (this.rus[i] <= 0) return;
      this.rus[i] = Math.max(0, this.rus[i] - DT);
      if (h.ombord || h.bubbla || this.rum.flyger(i)) this.rus[i] = 0;
      if (this.rus[i] > 0) return bygg.skjuts(i, h.vx * (F.fart - 1), h.vz * (F.fart - 1));
      bygg.hand('fabrik:pust', h.x, h.y + 0.4, h.z, i);
      if (this.storlek(i) === 'liten' && !this.bandet.klar && !this.overBandet(h)) this.missar[0]++;
    });
  }

  // ---------- Hammaren och faten ----------
  private sla(q: Hammare) {
    const { v, bygg } = this.rum, { d } = q, haller = v.hundar.some((h) => h.fast === d.id);
    q.slag += DT;
    q.sonder += DT;
    if (q.spricka > 0 && (q.spricka = Math.max(0, q.spricka - DT)) <= 0) q.missar++;
    if (!q.hog && q.sonder > F.ny * 0.5) q.topp = Math.min(1, q.topp + DT / (F.ny * 0.5));
    if (q.faller) {
      q.lyft -= DT / F.faller;
      if (q.lyft <= 0) Object.assign(q, { lyft: 0, faller: false, slag: 0 }), this.traff(q);
    } else if (haller && q.slag > F.vilar) {
      if (!q.lyft) bygg.hand('fabrik:hissas', d.x, 2.4, d.z);
      q.lyft += DT / F.lyft;
      // Högst upp glider repet, och då faller den.
      if (q.lyft >= 1) Object.assign(q, { lyft: 1, faller: true });
      // Släpper hon när den hänger högt slår den också. Annars sjunker den bara ner igen.
    } else if (q.lyft > F.racker && !haller) q.faller = true;
    else q.lyft = Math.max(0, q.lyft - DT / F.sjunker);
    q.fat.forEach((f) => {
      f.t += f.lage === 'flyger' ? DT / F.flyger : DT;
      if (f.lage === 'flyger' && f.t >= 1) {
        Object.assign(f, { lage: 'ligger', t: 0 });
        bygg.hand('fabrik:fatet', f.d.x, 0.8, f.d.z);
      }
      if (f.lage === 'tomt' && q.hog && f.t > F.fyller) Object.assign(f, { lage: 'flyger', t: 0 });
    });
  }
  private traff(q: Hammare) {
    const { bygg } = this.rum, { d } = q;
    bygg.hand('fabrik:hammaren', d.x, d.stor ? 1.9 : 1.3, d.z, undefined, +d.stor);
    if (q.topp < 1 || q.hog) return;
    if (!d.stor) return this.krossa(q);
    q.spricka = F.sprucken + Math.min(INST.fabrik.mest, q.missar) * F.latt.sprucken;
    bygg.hand('fabrik:krack', d.x, 1.2, d.z);
    bygg.framsteg();
  }
  /** Toppen går i tusen bitar, och de bästa far iväg till faten som är tomma. */
  private krossa(q: Hammare) {
    const { bygg } = this.rum, { d } = q;
    Object.assign(q, { topp: 0, spricka: 0, sonder: 0, hog: d.stor });
    for (const f of q.fat) if (f.lage === 'tomt') Object.assign(f, { lage: 'flyger', t: 0 });
    bygg.hand('fabrik:krossas', d.x, 1, d.z, undefined, +d.stor);
    bygg.framsteg();
  }
  /** Skallet gör sprucket socker till smulor. */
  formaga(h: HundLage, _i: 0 | 1, vad: 'skall' | 'klibb') {
    if (vad === 'skall') for (const q of this.hammare) if (q.spricka > 0 && Math.hypot(q.d.x - h.x, q.d.z - h.z) - q.d.r < INST.forma.radie) this.krossa(q);
  }
  get faten() {
    return this.hammare.flatMap((q) => q.fat);
  }
  handling(h: HundLage, i: 0 | 1) {
    if (this.ater[i] || this.rus[i] > 0.4 || !h.paMarken || h.y > 0.5) return null;
    const n = this.faten.findIndex((f) => f.lage === 'ligger' && f.d.vem === this.storlek(i) && Math.hypot(f.d.x - h.x, f.d.z - h.z) < F.nar);
    return n < 0 ? null : ({ typ: 'egen', id: `socker${n}` } as const);
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    if (!id.startsWith('socker')) return;
    const fat = this.faten[+id.slice(6)];
    if (fat.lage !== 'ligger') return;
    Object.assign(fat, { lage: 'tomt', t: 0 });
    this.ater[i] = { t: 0, fat };
    this.rum.bygg.hand('fabrik:mums', h.x, h.y + 0.4, h.z, i);
    this.rum.bygg.framsteg();
  }
  /** Den som äter står still med nosen i fatet, och sedan bär det av. Den som har tagit repet i munnen backar, och vikten går upp lika mycket. */
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const q = this.ater[i], tung = this.hammare.find((w) => w.d.id === h.fast);
    if (tung && this.storlek(i) === 'stor') {
      if (!s.hallerFormaga || h.bubbla || h.ombord) return (h.fast = ''), false;
      const { d } = tung, [x, z] = backar(d, tung.lyft), [rx, rz] = handtaget(d), f = Math.min(1, DT * 10), sida = Math.atan2(rx - h.x, rz - h.z) - h.vinkel, dx = (x - h.x) * f;
      h.x += dx;
      h.z += (z - h.z) * f;
      h.vinkel += Math.atan2(Math.sin(sida), Math.cos(sida)) * f;
      Object.assign(h, { vx: Math.abs(dx) > 0.004 ? 1.8 * Math.sign(dx) : 0, vz: 0, vy: 0, snurr: 0, knuffar: false, paMarken: true, mun: true, hallerFormaga: true });
      return true;
    }
    if (!q) return false;
    if (h.bubbla || h.ombord) return (this.ater[i] = null), false;
    q.t += DT;
    const dx = q.fat.d.x - h.x, dz = q.fat.d.z - h.z, v = Math.atan2(dx, dz) - h.vinkel;
    h.vinkel += Math.atan2(Math.sin(v), Math.cos(v)) * Math.min(1, DT * 16);
    Object.assign(h, { vx: 0, vz: 0, vy: 0, snurr: 0, knuffar: false, fast: '', hallerFormaga: false });
    if (q.t < F.ater) return true;
    this.ater[i] = null;
    this.rus[i] = this.hela[i] = F.rus + (q.fat === this.faten[0] ? this.hjalp(0) * F.latt.rus : 0);
    this.rum.bygg.hand('fabrik:rus', h.x, h.y + 0.4, h.z, i);
    return true;
  }

  // ---------- Klibbet på bandet ----------
  /** Så länge bandet går mot den lilla droppar det klibb på det, på var sin sida varannan gång. Bandet tar med sig klickarna, och valsen i änden skrapar av dem. */
  private droppa() {
    const { bandet: { b, fart, klar }, droppar, d } = this, { flackar } = this.klibbet;
    for (const q of droppar) {
      if (q.fall < 1) {
        q.fall += DT / F.dropp.faller;
        if (q.fall >= 1) flackar.push(q.flack), this.rum.bygg.hand('fabrik:dropp', q.flack.x, 0.1, q.flack.z);
      }
      if (q.fall >= 1) (q.flack.vz = -fart), (q.flack.z -= fart * DT);
    }
    for (let n = droppar.length - 1; n >= 0; n--) {
      const { flack } = droppar[n];
      if (flack.z < b.fran[0] && flack.z > b.till[0]) continue;
      droppar.splice(n, 1);
      if (flackar.includes(flack)) flackar.splice(flackar.indexOf(flack), 1);
    }
    if (klar || fart > -1 || !this.rum.v.hundar.some((h) => h.z < b.fran[0] + 12 && h.z > b.till[0] - 8)) return;
    this.tills -= DT;
    if (this.tills > 0) return;
    this.tills = F.dropp.mellan * (1 + this.hjalp(0) * F.latt.mellan);
    this.sida = -this.sida;
    droppar.push({ fall: 0, flack: { x: b.x + this.sida * F.dropp.sida, z: d.dropp.z, r: F.dropp.r, vz: 0 } });
  }

  // ---------- Bron av rån ----------
  /** Är hunden över bron, i luften eller med tassarna på den? */
  paBron = (h: HundLage) => Math.abs(h.x - this.d.bro.x) < this.d.bro.b / 2 + 0.5 && h.z < this.d.bro.fran && h.z > this.d.bro.till && h.y > -0.5;
  /** Hur långt bron har rasat. Den väntar en liten stund på den som är sist, och sedan går det undan. När båda springer faller rånen precis bakom tassarna på den sista. */
  get front() {
    const { v } = this.rum, { fas, d: { bro } } = this, vantar = F.bro.vantar + this.hjalp(1) * F.latt.vantar;
    if (fas.nu !== 'rasar') return 0;
    const sist = v.hundar.every(this.overBron) ? 99 : v.hundar.every((h) => this.paBron(h) || this.overBron(h)) ? bro.fran - Math.max(...v.hundar.map((h) => h.z)) - F.bro.halar : 0;
    return Math.max(0, (fas.t - vantar) * F.bro.fart, sist);
  }
  private rasa() {
    const { v, bygg } = this.rum, { ran, fas, former, d: { bro } } = this, bit = (bro.fran - bro.till) / bro.antal, nagon = v.hundar.some(this.paBron);
    const mitt = (n: number): P3 => [bro.x, 0, bro.fran - (n + 0.5) * bit];
    for (const q of ran) q.t += DT;
    fas.t += DT;
    if (!this.klar && v.hundar.every((h, i) => this.overBron(h) && h.paMarken && !h.bubbla && !h.ombord && !this.rum.flyger(i as 0 | 1))) {
      this.klar = true;
      bygg.hand('fabrik:ranklar', bro.x, 0.4, bro.till);
      bygg.framsteg();
    }
    if (fas.nu === 'hel') {
      // När båda är över ligger den stilla för alltid.
      if (nagon && !this.klar) Object.assign(fas, { nu: 'rasar', t: 0 }), bygg.hand('fabrik:knakar', bro.x, 0.2, bro.fran - 1);
    } else if (fas.nu === 'rasar') {
      const { front } = this;
      ran.forEach((q, n) => {
        if (!q.ligger || front < (n + 1) * bit) return;
        Object.assign(q, { ligger: false, t: 0 });
        former[n].form.setEnabled(false);
        bygg.hand('fabrik:ran', ...mitt(n), undefined, n);
      });
      if (ran.some((q) => q.ligger)) return;
      Object.assign(fas, { nu: 'borta', t: 0 });
      if (!this.klar) this.missar[1]++;
    } else if (fas.nu === 'borta') {
      if (fas.t > F.bro.ny && !nagon) Object.assign(fas, { nu: 'laggs', t: 0 });
    } else ran.forEach((q, n) => {
      // Rånen skjuts ut längs snörena, det som ska längst bort först.
      const nr = bro.antal - 1 - n;
      if (q.ligger || fas.t < (F.bro.laggs * (nr + 1)) / bro.antal) return;
      Object.assign(q, { ligger: true, t: 0 });
      former[n].form.setEnabled(true);
      bygg.hand('fabrik:ranlagg', ...mitt(n), undefined, nr);
      if (!n) Object.assign(fas, { nu: 'hel', t: 0 });
    });
  }

  grepp() {
    return this.d.hammare.map((d) => { const [x, z] = repanden(d); return { id: d.id, x, z, mun: handtaget(d), r: -3.9 }; });
  }
  runt() {
    const { hammare, dropp: { tunna } } = this.d;
    return [[tunna.x, tunna.z, tunna.r] as [number, number, number], ...hammare.flatMap((q): [number, number, number][] => [[q.x, q.z, q.r], ...stolpar(q), ...q.fat.map((f): [number, number, number] => [f.x, f.z, FAT])])];
  }
  glider(): Glid[] {
    return [...this.hammare.flatMap((q): Glid[] => [...medKlocka(q, ['slag', 'sonder'], ['lyft', 'topp']), ...q.fat.filter((r) => r.lage === 'flyger').flatMap((r) => medKlocka(r, ['t']))]), ...this.droppar.map((q): Glid => [q, ['fall']]), ...this.ran.flatMap((q) => medKlocka(q, ['t']))];
  }
  losta() {
    return this.klar ? ['ranbron'] : [];
  }

  /** Datorns hund äter samtidigt som vännen och springer med. Med rus i benen viker den undan för klibbet. */
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const { v } = this.rum, h = v.hundar[i], j = i ? 0 : 1, van = v.hundar[j], { bandet: { b, klar }, d: { bro } } = this;
    if (this.ater[i]) return s;
    if (this.rus[i] > 0 && !klar && h.z < b.fran[0] + 3 && h.z > b.till[0] - 0.6) {
      // Den närmaste klicken framför säger vilken sida som är fri. Innan den är inne på bandet går den mot mitten.
      const fram = this.droppar.filter((q) => q.flack.z < h.z + 0.6 && h.z - q.flack.z < 9).sort((p, q) => q.flack.z - p.flack.z)[0], mal = b.x + (fram ? -Math.sign(fram.flack.x - b.x) * 1.15 : Math.max(-1.2, Math.min(1.2, h.x - b.x)));
      const x = Math.max(-1, Math.min(1, (mal - h.x) * 1.6));
      return { ...s, x, z: h.z > b.fran[0] + 0.3 && Math.abs(h.x - b.x) > b.b / 2 - 0.4 ? 0 : -Math.sqrt(1 - x * x * 0.8) };
    }
    if (this.klar || this.overBron(h)) return null;
    const { hog, fat } = this.hammare[1], mitt = fat.find((f) => f.d.vem === this.storlek(i))!, vans = fat.find((f) => f !== mitt)!, vid = (w: HundLage, f: Fat) => Math.hypot(w.x - f.d.x, w.z - f.d.z) < F.nar;
    // Rakt fram i sin egen halva av bron. Den som bara har råkat kliva ut på kanten utan rus i benen går tillbaka i stället.
    if ((this.rus[i] > 0 && h.z < bro.fran + 2.2) || (this.paBron(h) && !h.bubbla && (this.rus[i] > 0 || h.z < bro.fran - 3 || this.paBron(van) || this.overBron(van)))) return { ...s, x: Math.max(-1, Math.min(1, (bro.x + Math.sign(mitt.d.x - bro.x) * 1.1 - h.x) * 1.6)), z: h.z > bro.fran + 0.4 && Math.abs(h.x - bro.x) > bro.b / 2 - 0.4 ? 0 : -1 };
    // Har den hamnat uppe på fatet når den inte ner till godiset, så den hoppar av först.
    if (h.y > 0.5 && vid(h, mitt)) { const dx = h.x - mitt.d.x || 1, dz = h.z - mitt.d.z, l = Math.hypot(dx, dz); return { ...s, x: dx / l, z: dz / l }; }
    // Den äter inte förrän bron ligger där igen, annars räcker ruset inte över.
    if (!hog || mitt.lage !== 'ligger' || !vid(h, mitt) || !(this.fas.nu === 'hel' || this.paBron(van))) return null;
    const nu = !!this.ater[j] || this.rus[j] > 0 || this.paBron(van) || this.overBron(van) || (ledare && vid(van, vans) && vans.lage === 'ligger');
    return nu ? { ...s, formaga: +(v.stegNr % 10 === 0) } : null;
  }
}