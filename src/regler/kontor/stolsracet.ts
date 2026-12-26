import { INST } from '../../installningar';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { HundLage } from '../varld';
import { avst, blanda, DT, HUND, klam, lugnet, mjuk, PI, vrid, type Del, type I, type P2, type P3, type Rum, type Glid } from './grund';
import type { Krafterna } from './krafterna';

const R = INST.kontor.stolsrace;
/** Banan genom den långa korridoren: startdörren, målet, och hur långt ut stolens mitt kan komma åt sidorna. */
export const RACET = { start: -531, mal: -918, halv: 5.2 } as const;
/** Här står stolen från början och till sist, och så bred är den, räknat från mitten. */
export const STOLEN = { x: 0, z: -527.6, r: 0.95, sits: 1.15 } as const, PARKERAD = { x: -8.4, z: -919.6 } as const;
/** Där hundarna ställer sig för att kliva på: den lilla vid sidan av sitsen och den stora bakom. */
export const UPP: { liten: P2; stor: P2 } = { liten: [-1.9, STOLEN.z + 0.2], stor: [0.2, STOLEN.z + 2.3] };

/** En öppning som stolen ska igenom, mellan skärmar eller bordsben. `z` är framkanten, `d` hur djup den är och `halv` halva bredden. */
export interface Port { id: string; z: number; d: number; x: number; halv: number; typ: 'skarm' | 'bord' }
export const PORTAR: readonly Port[] = [
  { id: 'port0', z: -583, d: 0.5, x: -2.6, halv: 2.3, typ: 'skarm' },
  { id: 'bord0', z: -616, d: 9, x: -2.5, halv: 2.2, typ: 'bord' }, { id: 'bord1', z: -637, d: 9, x: 2.5, halv: 2.1, typ: 'bord' },
  { id: 'port1', z: -681, d: 0.5, x: -2.7, halv: 2.2, typ: 'skarm' }, { id: 'port2', z: -693, d: 0.5, x: 2.8, halv: 2.2, typ: 'skarm' },
  { id: 'port3', z: -846, d: 0.5, x: 2.8, halv: 2.1, typ: 'skarm' }, { id: 'port4', z: -857.5, d: 0.5, x: -2.8, halv: 2.1, typ: 'skarm' }, { id: 'port5', z: -870.5, d: 0.5, x: 2.2, halv: 2.3, typ: 'skarm' },
];
/** Runda saker mitt i vägen, bara i den första sträckan. */
export const RUNDA: readonly { id: string; x: number; z: number; r: number; typ: 'korg' | 'vaxt' }[] = [
  { id: 'rund0', x: -1.9, z: -545, r: 1.1, typ: 'korg' }, { id: 'rund1', x: 2.1, z: -553.5, r: 1.2, typ: 'vaxt' }, { id: 'rund2', x: -1.9, z: -562, r: 1.1, typ: 'korg' },
];
/** Dörrarna som den lilla skäller upp. De far upp, hänger så här många sekunder och faller igen. */
export const DORRAR: readonly { id: string; z: number; x: number; halv: number; haller: number }[] = [
  { id: 'dorr0', z: -573, x: 0, halv: 2.6, haller: 0.85 }, { id: 'dorr1', z: -597, x: 2.4, halv: 2.3, haller: 0.7 },
  { id: 'dorr2', z: -709, x: 0, halv: 2.5, haller: 0.52 }, { id: 'dorr3', z: -769, x: 2.3, halv: 2.2, haller: 0.46 },
  { id: 'dorr4', z: -818, x: -2.2, halv: 2.2, haller: 0.42 }, { id: 'dorr5', z: -897, x: 1.6, halv: 2.2, haller: 0.39 },
];
/** Backarna: vägen upp, den svagt lutande toppen och vägen ner. Vid krönet måste den stora hoppa på. */
export const BACKAR: readonly { id: string; upp: number; topp: number; kron: number; ner: number; h: number }[] = [
  { id: 'kron0', upp: -653, topp: -663, kron: -672, ner: -701, h: 3.4 }, { id: 'kron1', upp: -822, topp: -832, kron: -838.5, ner: -877, h: 3.9 },
];
/** Ramperna av pärmar: där de börjar, kanten där båda ska hoppa, var stolen landar och hur höga de är. */
export const RAMPER: readonly { id: string; z0: number; kant: number; land: number; h: number; fonster: number; hojd: number }[] = [
  { id: 'ramp0', z0: -779, kant: -785.5, land: -795, h: 1.5, fonster: 0.42, hojd: 1.5 }, { id: 'ramp1', z0: -901, kant: -907.5, land: -917.4, h: 1.6, fonster: 0.36, hojd: 1.5 },
];
/** Städrobotarna som sopar fram och tillbaka tvärs över vägen, och öppningen i skärmen framför dem. */
export const SOPARE: readonly { id: string; z: number; ut: number; varv: number; fas: number }[] = [
  { id: 'sopare0', z: -729, ut: 3.7, varv: 3.7, fas: 0 }, { id: 'sopare1', z: -745, ut: 3.7, varv: 3.3, fas: 0.3 }, { id: 'sopare2', z: -753, ut: 3.7, varv: 3.3, fas: 0.62 }, { id: 'sopare3', z: -888.5, ut: 3.7, varv: 3, fas: 0.5 },
];
export const SOPAREN = { r: 1.25, halv: 2.6, fore: 2.2 } as const;
/** Muren av tomma flyttlådor som de far rakt igenom på slutet. */
export const LADORNA = { z: -912.6 } as const;
/** Hit kommer de tillbaka efter en krock. Det är aldrig mer än fem sekunder till nästa. Mitt i en backe står den stora kvar på stolen. */
export const STARTER = [STOLEN.z - 5.4, -549.2, -566, -587, -608, -629, -650.5, -667, -703, -716, -735.5, -758.5, -773, -798, -811, -826.5, -851.5, -879, -899] as const;
/** Den bästa vägen: z och x. Datorns hund styr mot den, och benen ligger längs den. */
const LEDEN: readonly P2[] = [
  [-533, 0], [-541, 1.9], [-547, 1.7], [-551.5, -1.9], [-556, -1.7], [-560, 1.9], [-564, 1.6], [-571, 0], [-575, -1.4], [-581, -2.6], [-585, -2.4], [-595, 2.4], [-599, 2.2],
  [-613, -2.5], [-626, -2.5], [-634, 2.5], [-647, 2.4], [-653, 0], [-672, -1], [-679.5, -2.7], [-682.5, -2.6], [-691.5, 2.8], [-694.5, 2.6], [-705, 0], [-762, 0.2], [-767, 2.3], [-771, 2.1], [-778, 0], [-808, 0], [-816, -2.2], [-820, -1.8], [-828, 0], [-838, 1.2],
  [-844.5, 2.8], [-847, 2.7], [-856, -2.8], [-858.5, -2.7], [-869, 2.3], [-871.5, 2.2], [-879, 0], [-889, 0], [-895, 1.6], [-898.5, 1.5], [-903, 0], [-918, 0],
];
export function racleden(z: number): number {
  let n = 0;
  while (n < LEDEN.length - 2 && z < LEDEN[n + 1][0]) n++;
  const [a, b] = [LEDEN[n], LEDEN[n + 1]];
  return blanda(a[1], b[1], mjuk((a[0] - z) / (a[0] - b[0])));
}
/** Hur högt golvet är i banan. Rampen slutar tvärt vid sin kant. */
export function banhojden(z: number): number {
  for (const q of BACKAR) {
    if (z > q.upp || z < q.ner) continue;
    if (z > q.topp) return q.h * 0.92 * mjuk((q.upp - z) / (q.upp - q.topp));
    if (z > q.kron) return blanda(q.h * 0.92, q.h, (q.topp - z) / (q.topp - q.kron));
    const t = (q.kron - z) / (q.kron - q.ner);
    return q.h * (1 - (t * 0.55 + mjuk(t) * 0.45));
  }
  for (const q of RAMPER) if (z <= q.z0 && z > q.kant) return q.h * ((q.z0 - z) / (q.z0 - q.kant)) ** 1.35;
  return 0;
}
const ner = (z: number) => BACKAR.find((q) => z < q.kron && z > q.ner);

type Miss = 'port' | 'rund' | 'dorr' | 'kron' | 'ramp' | 'sopare';
/** Det som ska göras härnäst, till märket i bilden. `kvar` går från 1 till 0 medan det närmar sig, och `nu` är när det är dags. */
export interface Tecken { id: string; vem: 'skall' | 'klibb' | 'bada'; knapp: 'handling' | 'hopp' | 'hall'; z: number; kvar: number; nu: boolean }

/**
 * Kontorsstolsracet. Den stora skjuter på, bromsar med klorna och hoppar på när det går utför. Den lilla står på sitsen, styr med sin tyngd och skäller upp dörrarna.
 * Krockar de snurrar stolen, och sedan drar den stora tillbaka den en liten bit. Har samma sak gått fel två gånger blir just den lättare, och efter tre går den nästan av sig själv.
 */
export class Stolsracet implements Del {
  /** Står och väntar, dörren går upp, åker, i luften över en ramp, snurrar efter en krock, dras tillbaka, snurrar in i mål, eller är framme. */
  fas: 'star' | 'oppnar' | 'aker' | 'flyger' | 'krock' | 'tillbaka' | 'mal' | 'klar' = 'star';
  klar: boolean;
  x: number = STOLEN.x;
  y = 0;
  z: number = STOLEN.z;
  fart = 0;
  vx = 0;
  /** Hur stolen är vriden, och hur långt hjulen har rullat. */
  vinkel = 0;
  rullat = 0;
  readonly pa: [boolean, boolean] = [false, false];
  /** Åker den stora med på stolen just nu? Annars springer hon bakom. */
  aker = false;
  /** Hur mycket var och en lutar sig, från −1 till 1. */
  readonly lutar: [number, number] = [0, 0];
  bromsar = false;
  /** Sekunder i den här fasen, och hur länge hela racet har pågått. */
  tid = 0;
  /** Startdörren och branddörren i mål, från 0 till 1. */
  start = 0;
  slut = 1;
  krockar = 0;
  /** Så många gånger varje sak har gått fel. */
  readonly missar: Record<string, number> = {};
  /** Dörrarna: sekunder sedan skallet, eller −1 när den är stängd. `bom` är sekunder sedan någon körde in i den. */
  readonly dorrar = DORRAR.map(() => ({ sedan: -1, vilar: 0, oppen: 0, bom: 99, nos: 0, forbi: false }));
  readonly sopare = SOPARE.map((q) => ({ fas: q.fas, x: 0 }));
  /** Sekunder sedan var och en tryckte på hopp vid en ramp. */
  private tryck: [number, number] = [99, 99];
  /** Hur högt den lilla skuttar på sitsen, och sekunder sedan den stora bytte plats. */
  readonly skutt: [number, number] = [9, 9];
  sedanByte = 9;
  /** Hur snett stolen stod när den krockade. */
  private snett = 0;
  /** Vad de krockade med senast. */
  krock: { id: string; typ: Miss } | null = null;
  /** Sekunder sedan lådmuren gick i bitar, eller −1. */
  ladorna = -1;
  /** Starten de rullar tillbaka till. */
  nr = 0;
  private fran: P3 = [0, 0, 0];
  private luft = { t: 0, tid: 1, z0: 0, z1: 0, y0: 0, hojd: 0, nr: 0 };
  private skrapat = 0;
  private staende;
  private parkerad;

  constructor(private r: Rum, private krafter: Krafterna) {
    const { bygg } = r;
    this.klar = bygg.lost('stolsracet');
    this.staende = bygg.rund(STOLEN.x, 3.2, STOLEN.z, STOLEN.r, 3.2, !this.klar);
    this.parkerad = bygg.rund(PARKERAD.x, 3.2, PARKERAD.z, STOLEN.r, 3.2, this.klar);
    // Startdörren och branddörren är stängda för den som går. Bara stolen kommer igenom.
    bygg.block({ x: 0, topp: 6, z: RACET.start, b: 28, h: 6.5, d: 0.5, typ: 'osynlig' });
    bygg.block({ x: 0, topp: 6, z: RACET.mal + 0.6, b: 28, h: 6.5, d: 0.5, typ: 'osynlig' });
    if (this.klar) this.parkera();
  }
  private parkera() {
    Object.assign(this, { fas: 'klar', x: PARKERAD.x, y: 0, z: PARKERAD.z, fart: 0, vx: 0, vinkel: 2.5, start: 0, slut: 0, ladorna: 99, aker: false });
    this.staende.form.setEnabled(false);
    this.parkerad.form.setEnabled(true);
  }
  /** 1 är som vanligt. Efter två missar på samma ställe går det lugnare till där. */
  lugn = (id: string) => lugnet(this.fel(id), R.lugnare);
  private sjalv = (id: string) => this.fel(id) >= R.sjalv;
  /** Missarna just här. Den som missar gång på gång på likadana ställen får med sig lite av lättnaden till nästa. */
  private fel(id: string) {
    const sort = id.slice(0, 4), andra = Object.keys(this.missar).reduce((a, k) => a + (k !== id && k.startsWith(sort) ? this.missar[k] : 0), 0);
    return (this.missar[id] ?? 0) + Math.floor(andra / R.minns);
  }
  /** Sekunder tills stolens framkant är vid ett z, med farten de har nu. */
  private om = (z: number) => (this.z - STOLEN.r - z) / Math.max(1.5, this.fart);
  private get ute() { return this.fas !== 'star' && this.fas !== 'klar'; }

  // ---------- På och av ----------
  private platsen = (i: I): P2 => (i === this.r.liten ? UPP.liten : UPP.stor);
  private vid = (h: HundLage, i: I) => this.fas === 'star' && !this.pa[i] && h.y < 0.6 && (avst(h, ...this.platsen(i)) < 1.3 || avst(h, STOLEN.x, STOLEN.z) < 2.3);
  handling(h: HundLage, i: I) { return this.vid(h, i) ? { typ: 'egen' as const, id: 'racerstolen' } : null; }
  gor(h: HundLage, i: I, id: string) {
    if (id !== 'racerstolen') return;
    this.krafter.vanlig(i);
    this.pa[i] = true;
    this.r.bygg.hand('kontor:upp', h.x, 0.8, h.z, i);
    this.r.bagar.starta(i, this.sate(i), 0.36, i === this.r.liten ? 0.7 : 0.35, { vinkel: PI, klart: () => { this.r.v.hundar[i].ombord = 'racerstolen'; } });
  }
  /** Var en hund är: den lilla på sitsen, och den stora bakom, på golvet eller uppe på foten. */
  sate(i: I): P3 {
    // `kvar` är sant när hon också har lämnat rampen. Innan dess springer hon på den.
    if (i === this.r.liten) return [this.x + this.lutar[i] * 0.22, this.y + STOLEN.sits + Math.max(0, Math.sin(klam(this.skutt[i] / 0.42, 0, 1) * PI)) * 0.45, this.z + 0.08];
    const pa = this.aker || this.fas === 'mal' ? mjuk(this.sedanByte / 0.24) : 1 - mjuk(this.sedanByte / 0.24), bak = blanda(2.05, 1.3, pa), z = this.z + bak, kvar = this.fas === 'flyger' && z <= RAMPER[this.luft.nr].kant, golv = this.fas === 'flyger' ? this.y : banhojden(Math.max(z, this.z));
    const hopp = Math.sin(klam(this.sedanByte / 0.24, 0, 1) * PI) * 0.35;
    return [this.x + this.lutar[i] * 0.3 * pa, blanda(kvar ? this.y : banhojden(z), Math.max(this.y, golv) + 0.36, pa) + hopp, z];
  }
  styr(h: HundLage, i: I, s: Styrning): boolean {
    if (h.ombord !== 'racerstolen') return false;
    const { bagar, liten } = this.r, [x, y, z] = this.sate(i), springer = i !== liten && !this.aker;
    Object.assign(h, { x, y, z, vx: springer ? this.vx : 0, vy: 0, vz: springer && this.fas !== 'krock' ? -this.fart : 0, paMarken: this.fas !== 'flyger', knuffar: springer && this.fas === 'aker' && this.fart > 0.3, fast: '', hallerFormaga: false, snurr: 0 });
    // När stolen snurrar följer den lilla med runt, och den stora vänder sig om när hon drar den tillbaka.
    const mal = this.fas === 'tillbaka' && i !== liten ? 0 : PI - this.lutar[i] * 0.35 + (this.fas === 'krock' || this.fas === 'mal' ? this.vinkel * (i === liten || this.fas === 'mal' ? 1 : 0) : 0);
    h.vinkel += vrid(h.vinkel, mal) * Math.min(1, DT * (this.fas === 'krock' || this.fas === 'mal' ? 30 : 9));
    if (this.fas === 'star') {
      if (s.hopp > 0) {
        // Den som ångrar sig hoppar av igen.
        this.pa[i] = false;
        h.ombord = '';
        const [ux, uz] = this.platsen(i);
        bagar.starta(i, [ux * 1.15, 0, uz + 0.3], 0.36, 0.5);
      } else if (s.formaga > 0 && i === liten) this.skall(h, i);
      return true;
    }
    if (i === liten && s.formaga > 0) this.skall(h, i);
    if (s.hopp > 0) this.hoppa(h, i);
    return true;
  }
  private skall(h: HundLage, i: I) {
    const { bygg, v } = this.r;
    h.antalFormaga++;
    bygg.hand(v.typer[i].formaga, h.x, h.y, h.z, i);
    if (this.fas !== 'aker') return;
    // Bara nästa dörr hör, och bara när den är stängd.
    const n = DORRAR.findIndex((q, k) => q.z < this.z - STOLEN.r + 0.1 && !this.dorrar[k].forbi), q = this.dorrar[n];
    if (!q || q.sedan >= 0 || q.vilar > 0 || this.z - DORRAR[n].z > R.dorr.hor) return;
    q.sedan = 0;
    bygg.hand('kontor:racdorr', DORRAR[n].x, 2, DORRAR[n].z, i, n);
  }
  private hoppa(h: HundLage, i: I) {
    const { bygg, liten } = this.r;
    if (this.fas !== 'aker') return;
    h.antalHopp++;
    // Vid en ramp hör hoppet till språnget.
    const ramp = RAMPER.find((q) => this.z > q.kant && this.z < q.z0 + 3);
    if (ramp) { if (this.tryck[i] > 0.5) this.tryck[i] = 0; this.skutt[i] = 0; return; }
    if (i === liten) return void (this.skutt[i] = 0);
    if (this.sedanByte < R.byte) return;
    if (this.aker && this.fart > R.avfart) return void (this.skutt[i] = 0);
    this.aker = !this.aker;
    this.sedanByte = 0;
    bygg.hand(this.aker ? 'kontor:racpa' : 'kontor:racav', h.x, h.y + 0.4, h.z, i);
  }

  // ---------- Varje steg ----------
  steg(styr: readonly [Styrning, Styrning]) {
    if (this.klar) {
      this.ladorna += DT;
      this.slut = Math.max(0, this.slut - DT / 0.4);
      return;
    }
    const { v, bygg } = this.r;
    if (!this.ute && !v.hundar.some((h) => h.z < STOLEN.z + 24)) return;
    this.tid += DT;
    this.sedanByte += DT;
    for (const i of HUND) (this.skutt[i] += DT), (this.tryck[i] += DT);
    this.dorrarna();
    this.soparna();
    if (this.fas === 'star') {
      if (HUND.every((i) => v.hundar[i].ombord === 'racerstolen')) this.byt('oppnar'), this.staende.form.setEnabled(false), bygg.hand('kontor:racstart', 0, 3, RACET.start);
      return;
    }
    if (this.fas === 'oppnar') {
      this.start = mjuk(this.tid / R.start);
      if (this.tid >= R.start) this.byt('aker'), bygg.framsteg();
      return;
    }
    // Startdörren går ner bakom dem.
    this.start = this.z < RACET.start - 4 ? Math.max(0, this.start - DT / 0.5) : 1;
    if (this.fas === 'aker') return this.kor(styr);
    if (this.fas === 'flyger') return this.flyg(styr);
    if (this.fas === 'krock') return this.snurra();
    if (this.fas === 'tillbaka') return this.dras();
    this.imal();
  }
  private byt(fas: Stolsracet['fas']) { (this.fas = fas), (this.tid = 0); }
  private dorrarna() {
    DORRAR.forEach((q, n) => {
      const d = this.dorrar[n], haller = q.haller * this.lugn(q.id);
      d.vilar -= DT;
      d.bom += DT;
      if (d.sedan >= 0) {
        d.sedan += DT;
        // Är de mitt under den, eller har den fastnat åt dem, väntar den tills de är förbi.
        const under = Math.abs(this.z - q.z) < 2.4 && d.forbi, vantar = this.sjalv(q.id) && !d.forbi;
        if (d.sedan > haller && !under && !vantar) (d.sedan = -1), (d.vilar = R.dorr.vilar);
        else if (under || vantar) d.sedan = Math.min(d.sedan, haller);
      } else if (this.fas === 'aker' && this.fel(q.id) > R.sjalv && !d.forbi && this.z > q.z && this.z - q.z < 9) d.sedan = 0;
      d.oppen = klam(d.oppen + (d.sedan >= 0 ? DT / R.dorr.upp : -DT / R.dorr.ner), 0, 1);
      // Framme bakom dem faller den igen med en smäll.
    });
  }
  private soparna() {
    SOPARE.forEach((q, n) => {
      const s = this.sopare[n];
      // Har den tagit dem många gånger väntar den artigt vid kanten.
      if (this.sjalv(q.id) && Math.abs(s.x) > q.ut * 0.97 && this.z > q.z - 3) return;
      s.fas += DT / (q.varv * this.lugn(q.id));
      s.x = this.soparX(n, 0);
    });
  }
  /** Var en robot är om så här många sekunder. */
  soparX(n: number, om: number) { const q = SOPARE[n]; return Math.sin((this.sopare[n].fas + om / (q.varv * this.lugn(q.id))) * 2 * PI) * q.ut; }

  private kor(styr: readonly [Styrning, Styrning]) {
    const { bygg, liten, stor } = this.r, S = styr[stor], utfor = ner(this.z), upp = BACKAR.some((q) => this.z < q.upp && this.z > q.kron), skjuter = klam(-S.z, -1, 1);
    // Farten: hon skjuter, bromsar med klorna, eller åker med och låter backen göra jobbet.
    const broms = S.hallerFormaga && this.fart > 0.1;
    if (broms && !this.bromsar && this.fart > 2) bygg.hand('kontor:racbroms', this.x, this.y + 0.2, this.z + 1.6, stor);
    this.bromsar = broms;
    if (S.hallerFormaga) this.fart = Math.max(0, this.fart - (this.aker ? R.broms[1] : R.broms[0]) * DT);
    else if (utfor && this.aker) this.fart = Math.min(R.utfor.hogst, this.fart + R.utfor.drar * DT);
    else if (!this.aker && skjuter > 0.15) {
      const mal = (upp ? R.skjuter.upp : R.skjuter.fart) * skjuter;
      this.fart += klam(mal - this.fart, -R.rullar[0] * DT, R.skjuter.tar * DT);
    } else this.fart = Math.max(0, this.fart - ((upp ? R.rullar[2] : this.aker ? R.rullar[1] : R.rullar[0]) + (skjuter < -0.3 && !this.aker ? 4 : 0)) * DT);
    // Rullar den inte längre kliver hon av av sig själv, utom utför.
    if (this.aker && this.fart < R.kliverAv && !utfor && this.sedanByte > R.byte) (this.aker = false), (this.sedanByte = 0), bygg.hand('kontor:racav', this.x, this.y + 0.3, this.z + 1.4, stor);
    // Åt sidan: den lilla styr. När den stora åker med är stolen tung, och då måste de luta sig åt samma håll.
    const [a, b] = [klam(styr[liten].x, -1, 1), klam(S.x, -1, 1)];
    this.lutar[liten] += (a - this.lutar[liten]) * Math.min(1, DT * 10);
    this.lutar[stor] += ((this.aker ? b : 0) - this.lutar[stor]) * Math.min(1, DT * 10);
    const lut = this.aker ? klam(a * R.sida.liten + b * R.sida.stor + (a * b > 0.09 ? Math.sign(a) * R.sida.ihop : 0), -1, 1) : a * R.sida.ensam;
    this.vx += (lut * R.sida.fart * klam(this.fart / 3.2, 0, 1) - this.vx) * Math.min(1, DT * R.sida.svarar);
    this.vinkel += (-this.vx * 0.09 - this.vinkel) * Math.min(1, DT * 6);
    this.x += this.vx * DT;
    const kant = RACET.halv - STOLEN.r + 0.6;
    if (Math.abs(this.x) > kant) { this.x = klam(this.x, -kant, kant); this.skrapa(); this.vx *= -0.25; }
    const forr = this.z;
    this.z -= this.fart * DT;
    this.rullat += this.fart * DT;
    this.y = banhojden(this.z);
    while (this.nr < STARTER.length - 1 && this.z < STARTER[this.nr + 1]) this.nr++, bygg.framsteg();
    this.iVagen(forr);
  }
  private skrapa() {
    if (this.r.v.stegNr * DT - this.skrapat < 0.35) return;
    this.skrapat = this.r.v.stegNr * DT;
    this.fart *= 0.88;
    this.r.bygg.hand('kontor:racskrap', this.x, this.y + 0.6, this.z - 0.5);
  }
  /** Allt som går att krocka med. Tar de i kanten lite glider de längs med den, och har det gått fel förut blir de lotsade förbi. */
  private iVagen(forr: number) {
    const fram = this.z - STOLEN.r, fore = forr - STOLEN.r, nad = (id: string) => (this.sjalv(id) ? 9 : this.fel(id) >= R.efter ? R.nad[1] : R.nad[0]);
    const igenom = (id: string, typ: Miss, x: number, halv: number, z: number, d: number) => {
      const ut = Math.abs(this.x - x) - (halv - STOLEN.r);
      if (ut <= 0 || fram > z || this.z + STOLEN.r < z - d) return false;
      if (fore > z && ut > nad(id)) return this.miss(id, typ);
      this.x += klam(x + Math.sign(this.x - x) * (halv - STOLEN.r) - this.x, -7 * DT, 7 * DT);
      this.vx *= 0.8;
      this.skrapa();
      return false;
    };
    for (const q of PORTAR) if (igenom(q.id, 'port', q.x, q.halv, q.z, q.d)) return;
    for (const q of RUNDA) {
      const dx = this.x - q.x, dz = this.z - q.z, ut = q.r + STOLEN.r - Math.hypot(dx, dz);
      if (ut <= 0) continue;
      if (dz > 0 && q.r + STOLEN.r - Math.abs(dx) > nad(q.id) + 0.35) return void this.miss(q.id, 'rund');
      this.x += Math.sign(dx || 1) * Math.min(ut, 7 * DT);
      this.skrapa();
    }
    for (const [n, q] of DORRAR.entries()) {
      const d = this.dorrar[n];
      if (igenom(q.id, 'dorr', q.x, q.halv, q.z, 0.4)) return;
      if (d.forbi || fram > q.z) continue;
      if (d.oppen < 0.55 || (d.sedan < 0 && d.oppen < 0.7)) {
        if (!d.nos) d.bom = 0;
        d.nos += DT;
        // Har det gått fel två gånger här bromsar hon in med nosen mot dörren. Kommer skallet strax efteråt räknas det.
        if (this.fel(q.id) < R.efter || (d.nos > R.dorr.nos * this.lugn(q.id) && d.sedan < 0)) { d.nos = 0; return void this.miss(q.id, 'dorr'); }
        if (d.nos <= DT) this.skrapa();
        (this.z = q.z + STOLEN.r), (this.fart = 0), (this.vx = 0), (this.y = banhojden(this.z));
        return;
      }
      d.nos = 0;
      d.forbi = true;
      this.r.bygg.hand('kontor:racigenom', this.x, this.y + 1.5, q.z, this.r.liten, n);
    }
    for (const [n, q] of SOPARE.entries()) {
      if (igenom(q.id, 'sopare', 0, SOPAREN.halv, q.z + SOPAREN.fore, 0.4)) return;
      if (Math.hypot(this.x - this.sopare[n].x, this.z - q.z) < SOPAREN.r + STOLEN.r * 0.86) return void this.miss(q.id, 'sopare');
    }
    for (const q of BACKAR) {
      if (this.aker || this.z > q.kron || this.z < q.ner) continue;
      if (this.sjalv(q.id)) { (this.aker = true), (this.sedanByte = 0); continue; }
      // Hinner hon inte upp i tid rullar stolen ifrån henne.
      if (this.z < q.kron - R.hinner * this.lugn(q.id)) return void this.miss(q.id, 'kron');
    }
    const n = RAMPER.findIndex((q) => forr > q.kant && this.z <= q.kant);
    if (n >= 0) this.spranget(n);
  }
  private spranget(n: number) {
    const { bygg } = this.r, q = RAMPER[n], fonster = q.fonster * this.lugn(q.id);
    // De är uppe på kanten just nu. Ett steg bortom den är golvet långt nere, och dit ska stolen inte ens en enda bild.
    (this.z = q.kant + 0.001), (this.y = q.h);
    const bada = this.tryck.every((t) => t <= fonster) && this.fart > R.rampfart;
    if (!bada && !this.sjalv(q.id)) return void this.miss(q.id, 'ramp');
    this.luft = { t: 0, tid: (q.kant - q.land) / Math.max(this.fart, R.luft), z0: q.kant, z1: q.land, y0: q.h, hojd: q.hojd, nr: n };
    this.aker = true;
    this.sedanByte = 0;
    this.byt('flyger');
    bygg.hand('kontor:rachopp', this.x, q.h + 0.5, q.kant, 0, n);
  }
  private flyg(styr: readonly [Styrning, Styrning]) {
    const { bygg, liten } = this.r, L = this.luft, forr = this.z;
    L.t = Math.min(1, L.t + DT / L.tid);
    this.z = blanda(L.z0, L.z1, L.t);
    this.y = L.y0 * (1 - L.t * L.t) + Math.sin(L.t * PI) * L.hojd;
    this.x += klam(styr[liten].x, -1, 1) * 1.2 * DT - this.x * DT * 0.6;
    this.vinkel += -this.vinkel * DT * 4;
    if (L.nr === RAMPER.length - 1 && forr > LADORNA.z && this.z <= LADORNA.z) (this.ladorna = 0), bygg.hand('kontor:raclador', this.x, 1.8, LADORNA.z);
    if (this.ladorna >= 0) this.ladorna += DT;
    if (L.t < 1) return;
    this.y = 0;
    this.fart = Math.max(this.fart, R.luft);
    bygg.hand('kontor:racland', this.x, 0.2, this.z, 0, L.nr);
    bygg.framsteg();
    if (L.nr < RAMPER.length - 1) return this.byt('aker');
    this.fran = [this.x, 0, this.z];
    this.byt('mal');
  }

  // ---------- Krocken och vägen tillbaka ----------
  private miss(id: string, typ: Miss): true {
    this.missar[id] = (this.missar[id] ?? 0) + 1;
    this.krockar++;
    this.krock = { id, typ };
    this.fran = [this.x, this.y, this.z];
    this.snett = this.vinkel;
    this.bromsar = false;
    this.byt('krock');
    this.r.bygg.hand(typ === 'kron' ? 'kontor:racrymde' : 'kontor:rackrock', this.x, this.y + 0.8, this.z - 0.8, 0, ['port', 'rund', 'dorr', 'kron', 'ramp', 'sopare'].indexOf(typ));
    return true;
  }
  private snurra() {
    // Stolen studsar tillbaka en bit och snurrar två varv.
    const t = klam(this.tid / R.snurrar, 0, 1), ut = 1 - (1 - t) ** 3;
    // Snurren tar fart mjukt, annars far ryggstödet en dryg meter i det första steget.
    this.vinkel = blanda(this.snett, 4 * PI, mjuk(t));
    this.z = this.fran[2] + ut * 1.6;
    this.y = banhojden(this.z);
    this.fart = 0;
    this.vx = 0;
    if (t < 1) return;
    this.vinkel = 0;
    this.aker = false;
    this.sedanByte = 9;
    this.lutar.fill(0);
    this.fran = [this.x, this.y, this.z];
    this.byt('tillbaka');
    this.r.bygg.hand('kontor:ractillbaka', this.x, 0.4, this.z, this.r.stor);
  }
  private dras() {
    const till = STARTER[this.nr], lang = Math.abs(till - this.fran[2]), tid = Math.max(0.5, lang / R.dras), t = mjuk(this.tid / tid), forr = this.z;
    this.z = blanda(this.fran[2], till, t);
    this.x = blanda(this.fran[0], racleden(till), t);
    this.y = banhojden(this.z);
    this.rullat += forr - this.z;
    this.fart = (forr - this.z) / DT;
    if (this.tid < tid) return;
    this.fart = 0;
    this.tryck.fill(99);
    if (ner(this.z)) (this.aker = true), (this.sedanByte = 0);
    // Allt framför dem är som det var.
    DORRAR.forEach((q, n) => { if (q.z < this.z) Object.assign(this.dorrar[n], { sedan: -1, vilar: 0, forbi: false }); });
    this.byt('aker');
  }
  private imal() {
    // Genom lådorna och in i det sista rummet, där stolen snurrar långsammare och långsammare.
    const { bygg, bagar, liten, v } = this.r, t = klam(this.tid / R.mal, 0, 1), ut = 1 - (1 - t) ** 2.4, forr = [this.x, this.z];
    this.ladorna += DT;
    this.slut = 1 - klam((this.tid - 0.15) / 0.35, 0, 1);
    this.x = blanda(this.fran[0], PARKERAD.x, ut);
    this.z = blanda(this.fran[2], PARKERAD.z, ut) - Math.sin(ut * PI) * 1.1;
    this.vinkel = ut * (6 * PI + 2.5);
    this.rullat += Math.hypot(this.x - forr[0], this.z - forr[1]);
    if (t < 1) return;
    this.klar = true;
    this.pa.fill(false);
    this.parkera();
    for (const i of HUND) {
      v.hundar[i].ombord = '';
      bagar.starta(i, i === liten ? [PARKERAD.x + 2.6, 0, PARKERAD.z - 0.6] : [PARKERAD.x + 2.9, 0, PARKERAD.z + 1.1], 0.5, 0.9, { snurr: i === liten ? 1 : 0 });
    }
    bygg.hand('kontor:racmal', this.x, 1, this.z);
    bygg.framsteg();
  }
  glider(): Glid[] { return [[this, ['x', 'y', 'z', 'vinkel', 'rullat']], ...this.sopare.map((q): Glid => [q, ['x']]), ...this.dorrar.map((q): Glid => [q, ['oppen', 'nos']])]; }
  losta() { return this.klar ? ['stolsracet'] : []; }
  hinder() { return this.klar ? [{ ...PARKERAD, b: 2.1, d: 2.1 }] : this.fas === 'star' ? [{ x: STOLEN.x, z: STOLEN.z, b: 2.1, d: 2.1 }] : []; }

  /** Nästa sak att trycka på, för märkena i bilden. */
  tecken(): Tecken[] {
    if (this.fas !== 'aker') return [];
    const ut: Tecken[] = [], v = Math.max(1.5, this.fart);
    const n = DORRAR.findIndex((q, k) => q.z < this.z && !this.dorrar[k].forbi), d = DORRAR[n];
    if (d && this.z - d.z < 15) {
      const om = this.om(d.z), haller = d.haller * this.lugn(d.id);
      if (this.dorrar[n].sedan < 0 && (this.fart > 0.8 || this.dorrar[n].nos > 0)) ut.push({ id: d.id, vem: 'skall', knapp: 'handling', z: d.z, kvar: klam((om - haller) / 1, 0, 1), nu: om < haller && (om > 0.08 || this.dorrar[n].nos > 0) });
    }
    for (const q of BACKAR) if (!this.aker && this.z > q.kron - 1.2 && this.z < q.topp) { const om = (this.z - q.kron) / v; ut.push({ id: q.id, vem: 'klibb', knapp: 'hopp', z: q.kron, kvar: klam((om - 0.5) / 1, 0, 1), nu: om < 0.5 }); }
    for (const q of RAMPER) if (this.z < q.z0 + 5 && this.z > q.kant) { const om = (this.z - q.kant) / v, f = q.fonster * this.lugn(q.id); ut.push({ id: q.id, vem: 'bada', knapp: 'hopp', z: q.kant, kvar: klam((om - f) / 0.8, 0, 1), nu: om < f }); }
    // Klorna visas vid den första roboten, och sedan bara där det har gått fel.
    for (const [k, q] of SOPARE.entries()) if (this.z > q.z + 2 && this.z - q.z < 11 && (k === 0 || this.missar[q.id])) ut.push({ id: q.id, vem: 'klibb', knapp: 'hall', z: q.z, kvar: 0, nu: this.tar(0.1) });
    return ut;
  }
  /** Vem har redan hoppat vid rampen? */
  har = (i: I) => this.tryck[i] < 0.6;

  // ---------- Datorns hund ----------
  mal(i: I): Mal | null {
    if (this.klar || this.pa[i]) return null;
    const [x, z] = this.platsen(i);
    return { x, z, nara: 0.5, gor: 'skall' };
  }
  /** Tar nästa robot dem om hon skjuter på hela vägen? */
  private tar(extra = 0.25): boolean {
    const n = SOPARE.findIndex((q) => q.z < this.z + 0.6), q = SOPARE[n];
    if (!q) return false;
    let z = this.z, f = this.fart;
    for (let t = 0; t < 3; t += 0.05) {
      f = Math.min(R.skjuter.fart, f + (this.aker ? -R.rullar[1] : R.skjuter.tar) * 0.05);
      z -= f * 0.05;
      if (Math.abs(z - q.z) < 3 && Math.hypot(this.x * 0.6 - this.soparX(n, t), z - q.z) < SOPAREN.r + STOLEN.r + extra) return true;
    }
    return false;
  }
  private forra = 0;
  /** Så länge har datorns hund hållit emot. Från stillastående är luckan smalare, så den vågar mer ju längre den har väntat. */
  private vantat = 0;
  kompis(i: I, s: Styrning): Styrning | null {
    const { v, liten } = this.r, h = v.hundar[i];
    if (h.ombord !== 'racerstolen') return this.pa[i] ? s : null;
    Object.assign(s, { x: 0, z: 0, hopp: 0, formaga: 0, hallerFormaga: false });
    if (this.fas !== 'aker') return s;
    const till = racleden(this.z - Math.max(1.2, this.fart * 0.34)), lut = klam((till - this.x) * 1.1 - this.vx * 0.12, -1, 1), nu = v.stegNr * DT;
    const ramp = RAMPER.find((q) => this.z > q.kant && this.z < q.z0), snart = ramp && (this.z - ramp.kant) / Math.max(1.5, this.fart) < 0.2;
    if (snart && !this.har(i)) s.hopp = 1;
    if (i === liten) {
      s.x = lut;
      const n = DORRAR.findIndex((q, k) => q.z < this.z && !this.dorrar[k].forbi), d = DORRAR[n];
      if (d && this.dorrar[n].sedan < 0 && this.dorrar[n].vilar <= 0 && this.om(d.z) < Math.min(0.42, d.haller - 0.1) && nu - this.forra > 0.2) (s.formaga = 1), (this.forra = nu);
      return s;
    }
    s.z = -1;
    s.x = this.aker ? lut : 0;
    const utfor = ner(this.z), nasta = SOPARE.find((q) => q.z < this.z - 1.6 && this.z - q.z < 8.5), kron = BACKAR.find((q) => this.z > q.kron && this.z < q.topp);
    if (nasta && !utfor && this.vantat < 7 && this.tar(0.25 - this.vantat * 0.12)) (s.hallerFormaga = true), (s.z = 0), (this.vantat += DT);
    else if (this.fart > 4) this.vantat = 0;
    if (!this.aker && kron && (this.z - kron.kron) / Math.max(1.5, this.fart) < 0.22) s.hopp = 1;
    else if (this.aker && !utfor && !ramp && !kron && this.fart < R.skjuter.fart - 0.4 && this.sedanByte > R.byte + 0.1) s.hopp = 1;
    return s;
  }
}
