import { INST } from '../../installningar';
import type { Mal } from '../bana';
import { klam, mjuk, type P3 } from '../fjallvagar';
import { Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { Handling, HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.grotta, M = N.mus;
/** Så hög är en sandhög efter varje tag. */
export const HOGHOJD = [2.6, 2.2, 1.75, 1.2, 0.6, 0];
/** Så stor är virveln av fladdermöss. Den fyller hela öppningen. */
export const VIRVEL = 1.75;

/** Grottan genom bergsryggen: rummen, öppningarna mellan dem och allt som står där. */
export interface Grottplan {
  z0: number;
  z1: number;
  /** Rummen, från z till z och från x till x. */
  rum: [z0: number, z1: number, x0: number, x1: number][];
  /** Väggarna tvärs över, med en öppning i var och en. */
  portar: { z: number; d: number; x: number; b: number }[];
  /** Eldfaten i ordning. I det första, utanför mynningen, står facklan. */
  fat: [x: number, z: number][];
  hogar: { x: number; z: number; b: number; d: number }[];
  /** Gången bakom gallret, som bara den lilla kommer in i: gallrets plats i x, gångens mitt, var den börjar och slutar, och pinnen där repet sitter. */
  galler: { x: number; mitt: number; z0: number; z1: number; rep: P3 };
  /** Bron över bäcken. Den står på högkant på den här sidan tills repet är av. */
  bro: { x: number; b: number; z0: number; z1: number };
  svarmar: [x: number, z: number][];
  stenar: [x: number, z: number, r: number, h: number][];
}
export interface Svarm {
  x: number;
  z: number;
  lage: 'sover' | 'vaknar' | 'virvlar' | 'borta';
  tid: number;
  /** Så tätt de flyger just nu: 0 är utspridda och 1 är en boll. */
  samlad: number;
  /** Så mycket facklan lockar dem, från 0 till 1. */
  lockad: number;
  /** Sekunder sedan en av dem gav sig av mot lågan, eller 0. */
  dit: number;
}

/**
 * Grottan med facklan. Bara den stora kan bära den, och ljuset krymper hela tiden tills hon når nästa eldfat. Den lilla gör det som är för trångt eller för pilligt för henne:
 * gräver undan sand, biter av ett rep bakom ett galler där hon lyser in, och skäller bort fladdermössen när de flyger tätt.
 * Ingen vågar gå utanför skenet. Därför kan ingen ta sig förbi på egen hand, och den som är i mörkret kan alltid gå mot ljuset.
 */
export class Grottan {
  /** Har den stora tagit facklan, och bär hon den nu? */
  tagen = false;
  bar = false;
  /** Sekunder som lågan har kvar, och hur mycket den fick senast. */
  kvar = 0;
  fick = 1;
  /** Så högt hon lyfter facklan, från 0 till 1. */
  lyft = 0;
  /** Sekunder sedan varje eldfat tändes, eller 0 så länge det bara glöder. */
  readonly eld: number[];
  /** Tagen i varje sandhög, och bettet i repet. */
  readonly hog: number[];
  gnag = 0;
  /** Sekunder sedan repet gick av, eller 0. */
  bron = 0;
  readonly svarm: Svarm[];
  /** Sekunder sedan facklan slocknade, eller 0. */
  slocknat = 0;
  /** Så många gånger den har slocknat i varje del. */
  readonly forsok: number[];
  /** Vägen ut är öppen, och båda är ute. */
  klar = false;
  over = false;
  /** Sekunder sedan facklan blåste ut i solen, eller 0. */
  ute = 0;
  /** Så länge var och en har försökt gå ut i mörkret. Då darrar den. */
  readonly radd: [number, number] = [0, 0];
  readonly lugnet = new Lugnet();
  private sparat = [false, false, false];
  private vill = false;
  private hem: [boolean, boolean] = [false, false];
  private buffad = [0, 0];
  private tryckte = [-99, -99];
  /** Var datorns hund var när den började springa på stället, hur länge den har gjort det, hur länge den står still, hur länge allt har hållit på, och var vännen var. */
  private stopp = { x: 0, z: 0, sprang: 0, star: 0, tid: 0, van: [0, 0] };
  private kropp: { hog: Kroppen[]; uppe: Kroppen; nere: Kroppen; svarm: Kroppen[] };

  constructor(private v: Varld, private bygg: Byggare, readonly d: Grottplan) {
    const over = bygg.lost('grottan');
    this.eld = d.fat.map((_, n) => (n === 0 || over ? 9 : 0));
    this.hog = d.hogar.map(() => (over ? N.hog : 0));
    this.forsok = d.fat.map(() => 0);
    this.svarm = [...d.svarmar, d.fat[3]].map(([x, z]) => ({ x, z, lage: over ? 'borta' : 'sover', tid: 0, samlad: 0, lockad: 0, dit: 0 }));
    for (const [x, z] of d.fat) bygg.rund(x, 1, z, 0.5, 1.1, true);
    for (const [x, z, r, h] of d.stenar) bygg.rund(x, h, z, r, h + 0.2, true);
    const { bro } = d, lang = bro.z0 - bro.z1;
    this.kropp = {
      hog: d.hogar.map((q) => bygg.block({ x: q.x, topp: HOGHOJD[0], z: q.z, b: q.b, h: HOGHOJD[0], d: q.d, typ: 'osynlig' })),
      uppe: bygg.block({ x: bro.x, topp: lang, z: bro.z0 + 0.1, b: bro.b, h: lang + 0.2, d: 0.35, typ: 'osynlig' }),
      nere: bygg.block({ x: bro.x, topp: 0.08, z: (bro.z0 + bro.z1) / 2, b: bro.b, h: 0.35, d: lang, typ: 'osynlig' }),
      svarm: d.svarmar.map(([x, z]) => bygg.rund(x, 4, z, VIRVEL, 4.2, false)),
    };
    if (over) Object.assign(this, { tagen: true, klar: true, over: true, ute: 9, gnag: N.gnag, bron: 9 });
    this.kroppar();
  }
  get liten(): 0 | 1 {
    return this.v.typer[0].storlek === 'liten' ? 0 : 1;
  }
  get stor(): 0 | 1 {
    return this.liten ? 0 : 1;
  }
  /** Det senaste eldfatet som är tänt. */
  get del() {
    let n = this.eld.length - 1;
    while (n > 0 && !this.eld[n]) n--;
    return n;
  }
  losta() {
    return this.over ? ['grottan'] : [];
  }

  // ---------- Ljuset ----------
  /** Så länge brinner facklan från ett eldfat. Från tredje försöket lite längre, utan att det märks. */
  tid(n: number) {
    return N.tid[n] * (1 + Math.min(N.mest, N.mer * Math.max(0, this.forsok[n] - 1)));
  }
  /** Hur stor lågan är, från 0 till 1. */
  get laga() {
    return this.bar && !this.slocknat ? klam(this.kvar / this.fick, 0, 1) : 0;
  }
  /** Så långt når facklans ljus. */
  get radie() {
    return this.bar && !this.slocknat ? N.ljus[0] + (N.ljus[1] - N.ljus[0]) * this.laga ** 0.8 + N.lyft * mjuk(this.lyft) : 0;
  }
  /** Så långt lyser ett eldfat. När det tänds slår elden upp och lyser upp hela rummet en stund. */
  sken(n: number) {
    const t = this.eld[n];
    return t ? N.fat + (N.upp[0] - N.fat) * (1 - mjuk(klam((t - N.upp[1]) / 0.6, 0, 1))) * mjuk(klam(t / 0.25, 0, 1)) : 0;
  }
  /** Så mycket dagsljus som sipprar in genom den sista högen, från 0 till 1. */
  get dag() {
    return this.hog[1] / N.hog;
  }
  iGallret(p: { x: number; z: number }) {
    const { x, z0, z1 } = this.d.galler;
    return p.x < x && p.z < z0 && p.z > z1;
  }
  /** Håller hon facklan alldeles utanför gallret, så att det lyser där inne? */
  private get vidGallret() {
    const { x, z0, z1 } = this.d.galler, S = this.v.hundar[this.stor];
    return this.radie > 0 && S.x > x && S.x < x + N.vidGaller && S.z < z0 + 2 && S.z > z1 - 2;
  }
  /** Så långt utanför skenet är en plats, och var ljuset finns. Minus är inne i det. */
  morkt(p: { x: number; z: number }): { d: number; x: number; z: number } {
    const { z0, fat, hogar, galler } = this.d, S = this.v.hundar[this.stor], bast = { d: 99, x: 0, z: z0 };
    if (this.klar) return { d: -9, x: p.x, z: p.z };
    // Bakom gallret faller ljuset bara in där facklan är alldeles utanför.
    if (this.iGallret(p)) {
      return { d: Math.abs(p.z - S.z) - (this.vidGallret ? N.strimma * (0.65 + 0.35 * this.laga) : -2), x: p.x, z: this.radie ? S.z : galler.z0 + 2 };
    }
    const prova = (x: number, z: number, r: number) => { const d = Math.hypot(p.x - x, p.z - z) - r; if (r && d < bast.d) Object.assign(bast, { d, x, z }); };
    if (z0 - 3.5 - p.z < bast.d) Object.assign(bast, { d: z0 - 3.5 - p.z, x: p.x, z: z0 + 4 });
    prova(S.x, S.z, this.radie);
    fat.forEach(([x, z], n) => prova(x, z, this.sken(n)));
    if (this.dag) prova(hogar[1].x, hogar[1].z - 1, 1 + 4.5 * this.dag);
    return bast;
  }
  /** Är de i grottan, och är den fortfarande mörk? */
  private mork(h: { z: number }) {
    return !this.klar && !this.over && h.z < this.d.z0 + 1;
  }

  // ---------- Så rör sig hundarna ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    if (i === this.stor) this.vill = s.hallerFormaga;
    if (!this.hem[i]) return false;
    this.hem[i] = false;
    if (h.bubbla) return false;
    const [x, z] = this.vid(this.del, i);
    Object.assign(h, { x, y: 0.02, z, vx: 0, vy: 0, vz: 0, vinkel: Math.PI, fast: '', paMarken: true });
    return true;
  }
  /** Var de står vid ett eldfat. */
  vid(n: number, i: 0 | 1): [number, number] {
    const [x, z] = this.d.fat[n];
    return [x + (i === this.liten ? -1.15 : 1.15), z + 0.9];
  }
  /** Ingen går ut i mörkret. Och med facklan i högan nos går det lite saktare. */
  spaken(h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    if (this.slocknat) return { ...s, x: 0, z: 0, hopp: 0 };
    if (!this.mork(h)) return (this.radd[i] = 0), null;
    const m = this.morkt(h), dx = h.x - m.x, dz = h.z - m.z, l = Math.hypot(dx, dz) || 1, ut = (s.x * dx + s.z * dz) / l, k = klam((m.d - N.mod + 0.7) / 0.7, 0, 1);
    if (k > 0 && ut > 0) {
      const fore = this.radd[i];
      this.radd[i] = k > 0.8 && ut > 0.4 ? fore + DT : 0;
      if (fore < 0.25 && this.radd[i] >= 0.25) this.bygg.hand('oken:morkradd', h.x, h.y, h.z, i);
      return { ...s, x: s.x - (dx / l) * ut * k, z: s.z - (dz / l) * ut * k, hopp: k > 0.5 ? 0 : s.hopp };
    }
    this.radd[i] = 0;
    const lugnt = i === this.stor && this.lyft > 0 ? 1 - 0.3 * this.lyft : 1;
    return lugnt < 1 ? { ...s, x: s.x * lugnt, z: s.z * lugnt } : null;
  }

  // ---------- Knappen ----------
  handling(h: HundLage, i: 0 | 1): Extract<Handling, { typ: 'egen' }> | null {
    const { fat, hogar, galler } = this.d, egen = (id: string) => ({ typ: 'egen' as const, id }), inom = (x: number, z: number, r: number) => Math.hypot(h.x - x, h.z - z) < r + this.v.typer[i].kropp.radie;
    if (this.over || this.slocknat) return null;
    if (!this.tagen) return inom(...fat[0], 1.3) ? egen(i === this.stor ? 'fackla' : 'nosa') : null;
    if (i === this.stor) return this.bar ? egen('lyft') : null;
    if (hogar.some((q, n) => this.hog[n] < N.hog && Math.abs(h.x - q.x) < q.b / 2 + 0.5 && Math.abs(h.z - q.z) < q.d / 2 + 1.15)) return egen('hog');
    return this.gnag < N.gnag && this.iGallret(h) && inom(galler.rep[0], galler.rep[2], 1) ? { ...egen('gnag'), bett: { x: galler.rep[0], z: galler.rep[2], y: galler.rep[1] } } : null;
  }
  gor(h: HundLage, i: 0 | 1, id: string) {
    const { fat, hogar, galler } = this.d, mot = (x: number, z: number) => (h.vinkel = Math.atan2(x - h.x, z - h.z));
    if (id === 'fackla') {
      Object.assign(this, { tagen: true, bar: true, kvar: this.tid(0), fick: this.tid(0) });
      mot(...fat[0]);
      this.bygg.hand('oken:fackla', fat[0][0], 1.2, fat[0][1], i);
      this.bygg.framsteg();
    } else if (id === 'nosa') {
      mot(...fat[0]);
      this.bygg.hand('oken:nosar', fat[0][0], 1.2, fat[0][1], i);
    } else if (id === 'hog') {
      const n = hogar.findIndex((q, k) => this.hog[k] < N.hog && Math.abs(h.z - q.z) < q.d / 2 + 1.15), q = hogar[n];
      h.antalGrav++;
      mot(klam(h.x, q.x - 1, q.x + 1), q.z);
      this.hog[n]++;
      this.kroppar();
      this.bygg.hand('oken:sandgrav', h.x + Math.sin(h.vinkel) * 0.7, h.y + 0.2, h.z + Math.cos(h.vinkel) * 0.7, i, this.hog[n]);
      if (this.hog[n] < N.hog) return;
      this.bygg.hand('oken:sandborta', q.x, 0.4, q.z, i, n);
      this.bygg.framsteg();
    } else if (id === 'gnag') {
      mot(galler.rep[0], galler.rep[2]);
      this.gnag++;
      this.bygg.hand('oken:gnager', ...galler.rep, i, this.gnag);
      if (this.gnag < N.gnag) return;
      this.bron = DT;
      this.kroppar();
      this.bygg.hand('oken:repetav', ...galler.rep, i);
      this.bygg.framsteg();
    }
  }
  /** Ett skall skrämmer iväg fladdermössen, men bara när de flyger tätt. */
  skall(h: HundLage) {
    this.svarm.forEach((q, n) => {
      if (q.lage !== 'virvlar' || Math.hypot(h.x - q.x, h.z - q.z) > M.hor) return;
      if (q.samlad < M.tatt / this.lugnet.marginal) {
        this.lugnet.miss();
        // Efter några missar sparas skallet tills de flyger tätt nästa gång.
        if (this.lugnet.hjalper) this.sparat[n] = true;
        q.dit ||= DT;
        this.bygg.hand('oken:fladdrar', q.x, 2, q.z, this.liten, n);
        return;
      }
      this.skingras(n);
    });
  }
  private skingras(n: number) {
    const q = this.svarm[n];
    this.lugnet.traff();
    Object.assign(q, { lage: 'borta', tid: 0, dit: 0 });
    this.kroppar();
    this.bygg.hand('oken:skingras', q.x, 2, q.z, this.liten, n);
    this.bygg.framsteg();
  }

  // ---------- Varje steg ----------
  steg() {
    const v = this.v, S = v.hundar[this.stor];
    this.eld.forEach((t, n) => { if (t) this.eld[n] += DT; });
    if (this.ute) this.ute += DT;
    if (this.over) return;
    if (this.bron) {
      const fore = this.bron;
      this.bron += DT;
      if (fore < N.faller && this.bron >= N.faller) this.kroppar(), this.bygg.hand('oken:bronere', this.d.bro.x, 0.2, this.d.bro.z1, undefined);
    }
    this.buffad = this.buffad.map((t) => t - DT);
    this.lyft = klam(this.lyft + (this.bar && this.vill && !this.slocknat ? 4 : -4) * DT, 0, 1);
    if (this.slocknat) this.iMorkret();
    else if (this.bar) this.brinner(S);
    this.fladdermoss(S);
    // När den sista högen är undan finns det ingen väg att misslyckas.
    if (!this.klar && (this.hog[1] >= N.hog || (this.bar && S.z < this.d.hogar[1].z - 1.2))) this.klar = true;
    if (v.hundar.every((h) => h.z < this.d.z1 - 0.4)) {
      this.over = this.klar = true;
      this.eld.forEach((t, n) => { if (!t) this.eld[n] = DT; });
      this.bygg.framsteg();
    }
  }
  private brinner(S: HundLage) {
    const { fat, z0, z1 } = this.d, v = this.v;
    // Går hon tillbaka ut i solen ställer hon ner den i sitt eldfat igen.
    if (S.z > z0 + 5.4) {
      Object.assign(this, { tagen: false, bar: false, lyft: 0 });
      this.bygg.hand('oken:tillfatet', fat[0][0], 1.2, fat[0][1], this.stor);
      return;
    }
    if (S.z < z1 - 0.5) {
      Object.assign(this, { bar: false, ute: DT, lyft: 0 });
      this.bygg.hand('oken:blasut', S.x, S.y + 1, S.z, this.stor);
      return;
    }
    const n = fat.findIndex(([x, z], k) => (this.eld[k] || k === this.del + 1) && Math.hypot(S.x - x, S.z - z) < N.tander);
    if (n >= 0) {
      const ny = !this.eld[n], lag = this.kvar < this.fick * 0.86;
      if (ny) this.eld[n] = DT, this.lugnet.traff(), this.bygg.framsteg();
      if (ny || lag) this.bygg.hand(ny ? 'oken:eldfat' : 'oken:tands', fat[n][0], 1.2, fat[n][1], this.stor, n);
      this.kvar = this.fick = this.tid(this.del);
      return;
    }
    // Medan en bubbla hämtar någon står tiden still.
    if (v.hundar.some((h) => h.bubbla) || S.z > z0) return;
    const fore = this.kvar;
    this.kvar -= DT * (1 + (N.fort - 1) * this.lyft);
    if (this.klar) this.kvar = Math.max(this.kvar, 0.9);
    if (fore > 3 && this.kvar <= 3) this.bygg.hand('oken:sprakar', S.x, S.y + 1.2, S.z, this.stor);
    if (this.kvar > 0) return;
    this.forsok[this.del]++;
    Object.assign(this, { kvar: 0, slocknat: DT });
    this.bygg.hand('oken:slocknar', S.x, S.y + 1.2, S.z, this.stor);
  }
  /** Helt svart en liten stund. Sedan står de vid det senaste eldfatet igen, med tänd fackla. */
  private iMorkret() {
    const fore = this.slocknat, n = this.del, [x, z] = this.d.fat[n];
    this.slocknat += DT;
    if (fore < N.mork[0] && this.slocknat >= N.mork[0]) {
      this.hem = [true, true];
      // Det som hör till just den här delen får göras om.
      if (n === 0) this.hog[0] = 0;
      if (n === 1) this.gnag = this.bron = 0;
      if (n === 3) this.hog[1] = 0;
      this.svarm.forEach((q, k) => { if ((k < 2 && n === 2) || (k === 2 && n === 3)) Object.assign(q, { lage: 'sover', tid: 0, samlad: 0, lockad: 0, dit: 0 }); });
      this.kroppar();
    }
    if (this.slocknat < N.mork[1]) return;
    this.slocknat = 0;
    this.kvar = this.fick = this.tid(n);
    this.bygg.hand('oken:tands', x, 1.2, z, this.stor, n);
  }
  private fladdermoss(S: HundLage) {
    const v = this.v;
    this.svarm.forEach((q, n) => {
      const vag = n === 2, avst = Math.hypot(S.x - q.x, S.z - q.z), fore = q.tid;
      q.tid += DT;
      if (q.lage === 'borta') return;
      if (q.lage === 'sover') {
        if (this.slocknat || !this.bar || !(vag ? this.hog[1] >= N.hog - 2 : this.del >= 2 && avst < M.vaknar)) return;
        Object.assign(q, { lage: 'vaknar', tid: 0 });
        this.bygg.hand('oken:mossvaknar', q.x, 4, q.z, undefined, n);
        return;
      }
      if (q.lage === 'vaknar') {
        if (q.tid < 0.7 || (!vag && v.hundar.some((h) => Math.hypot(h.x - q.x, h.z - q.z) < VIRVEL + 0.6))) return;
        Object.assign(q, { lage: 'virvlar', tid: 0 });
        this.kroppar();
        return;
      }
      // Den sista svärmen följer med lågan. De andra spärrar sin öppning, och dras till facklan när hon lyfter den.
      if (vag) (q.x = S.x), (q.z = S.z);
      q.lockad = klam(q.lockad + (vag || (this.lyft > 0.5 && avst < M.lockas) ? 2.6 : -1.8) * DT, 0, 1);
      const takt = M.takt * this.lugnet.tid, puls = 0.5 - 0.5 * Math.cos((2 * Math.PI * q.tid) / takt);
      q.samlad = Math.max(puls * (n ? Math.min(1, 0.4 + q.tid / 24) : 1), mjuk(q.lockad));
      if (this.sparat[n] && !this.slocknat && avst < 9 && q.samlad >= M.tatt / this.lugnet.marginal) return void (this.sparat[n] = false), this.skingras(n);
      // En i taget ger de sig av mot lågan, och varje gång blir den lite mindre.
      if (!q.dit && !this.slocknat && avst < 9 && Math.floor(q.tid / takt) > Math.floor(fore / takt)) q.dit = DT;
      if (q.dit && (q.dit += DT) > M.dit) {
        q.dit = 0;
        if (this.bar && !this.slocknat && !this.klar) (this.kvar = Math.max(Math.min(this.kvar, 0.5), this.kvar - M.kostar)), this.bygg.hand('oken:fladder', S.x, S.y + 1.2, S.z, this.stor, n);
      }
      if (vag) return;
      // Den som springer rakt in i virveln blir buffad tillbaka.
      v.hundar.forEach((h, k) => {
        const dx = h.x - q.x, dz = h.z - q.z, l = Math.hypot(dx, dz) || 1, r = VIRVEL + v.typer[k].kropp.radie;
        if (l > r + 0.12 || h.bubbla) return;
        if (this.buffad[k] <= 0 && Math.hypot(h.vx, h.vz) > 0.5) (this.buffad[k] = 0.9), this.bygg.hand('oken:buffas', h.x, h.y + 0.8, h.z, k, n);
        if (this.buffad[k] > 0.68) this.bygg.skjuts(k as 0 | 1, (dx / l) * 5, (dz / l) * 5);
      });
    });
  }
  /** Kropparna följer det som syns: högarna sjunker, bron faller och virvlarna spärrar. */
  private kroppar() {
    const { hog, uppe, nere, svarm } = this.kropp;
    this.d.hogar.forEach((q, n) => {
      const topp = HOGHOJD[this.hog[n]];
      hog[n].form.setEnabled(topp > 0);
      hog[n].form.setTranslation({ x: q.x, y: topp - HOGHOJD[0] / 2, z: q.z });
    });
    uppe.form.setEnabled(!this.bron);
    nere.form.setEnabled(this.bron >= N.faller);
    svarm.forEach((k, n) => k.form.setEnabled(this.svarm[n].lage === 'virvlar'));
  }

  // ---------- Vägen, för datorns hund och tassarna på marken ----------
  runt(): [number, number, number][] {
    return [...this.d.fat.map(([x, z]): [number, number, number] => [x, z, 0.5]), ...this.d.stenar.map(([x, z, r]): [number, number, number] => [x, z, r])];
  }
  /** Bakom gallret kommer den stora inte in. Där lämnar bubblan henne utanför. */
  utanfor(i: 0 | 1, p: { x: number; z: number }): P3 | null {
    return i === this.stor && this.iGallret(p) ? [this.d.galler.x + 1.2, 0, p.z] : null;
  }
  /** Den lilla har blivit kvar långt från ljuset, och kan inte ta sig fram på egen hand. */
  bortkommen(i: 0 | 1) {
    const h = this.v.hundar[i], S = this.v.hundar[this.stor];
    return i === this.liten && this.bar && !this.slocknat && !h.bubbla && this.mork(h) && Math.hypot(h.x - S.x, h.z - S.z) > this.radie + 4;
  }
  private overBron(h: HundLage, sida: number): Mal {
    const { x, z0, z1 } = this.d.bro;
    if (h.z < z1 + 0.4) return this.vidFat(2, sida);
    if (h.z < z0 + 0.2) return { x: klam(h.x, x - 1, x + 1), z: z1 - 1.2, nara: 0.3 };
    return this.bron > N.faller && Math.abs(h.x - x) < 1.2 ? { x: klam(h.x, x - 1, x + 1), z: z1 - 1.2, nara: 0.3 } : { x: x + sida * 0.8, z: z0 + 1.5, nara: 0.4 };
  }
  private vidFat(n: number, sida: number): Mal {
    const [x, z] = this.d.fat[n];
    return { x: x + sida * 1.15, z: z + 0.9, nara: 0.5 };
  }
  /** Härnäst för den lilla. */
  lilla(): Mal {
    const { hogar, galler, bro, z1 } = this.d, h = this.v.hundar[this.liten], S = this.v.hundar[this.stor], n = this.del, inne = this.iGallret(h);
    const vid = (q: { x: number; z: number; d: number }): Mal => ({ x: q.x, z: q.z + q.d / 2 + 0.7, nara: 0.4 });
    let mal: Mal;
    if (this.klar) mal = { x: -0.8, z: z1 - 2.6 };
    else if (n === 0) mal = this.hog[0] < N.hog ? vid(hogar[0]) : this.vidFat(1, -1);
    else if (n === 3) mal = vid(hogar[1]);
    else if (n === 2) mal = this.vidSvarm(-1);
    // Går hon därifrån med ljuset går han ut igen på hennes sida, eller står kvar tills hon kommer tillbaka.
    else if (inne && !this.vidGallret) return S.z > galler.z0 - 1 ? { x: galler.mitt, z: galler.z0 + 1.6, nara: 0.3 } : this.gnag >= N.gnag && S.z < galler.z1 + 1 ? { x: galler.mitt, z: galler.z1 - 2, nara: 0.3 } : { x: h.x, z: h.z, nara: 1 };
    else if (inne || (this.vidGallret && Math.abs(h.x - galler.mitt) < 0.4 && h.z < galler.z0 + 2.2 && h.z > galler.z1 - 1.6 && (this.gnag < N.gnag || h.z > galler.z1))) mal = this.gnag < N.gnag ? { x: galler.rep[0] - 0.1, z: galler.rep[2] + 0.8, nara: 0.3 } : { x: galler.mitt, z: galler.z1 - 2, nara: 0.3 };
    else if (this.gnag < N.gnag) mal = { x: galler.mitt, z: galler.z0 + 1.8, nara: 0.15 };
    // Ute ur gången på hennes sida: runt hörnet först, inte in igen.
    else if (!inne && Math.abs(h.x - galler.mitt) < 0.8 && h.z > galler.z0 - 0.1 && h.z < galler.z0 + 1.5) mal = { x: galler.x + 1.4, z: galler.z0 + 2.4, nara: 0.4 };
    else {
      mal = this.overBron(h, -1);
      // Når ljuset inte ut på bron väntar han bredvid den.
      if (h.z > bro.z0 && mal.z < bro.z0 && this.iSkenet(mal).z > bro.z0 - 0.4) mal = { x: bro.x - 0.8, z: bro.z0 + 1.5, nara: 0.4 };
    }
    const dit = this.iSkenet(mal);
    return inne ? { ...dit, x: mal.x } : dit;
  }
  private vidSvarm(sida: number): Mal {
    const q = this.svarm.find((s, k) => k < 2 && s.lage !== 'borta');
    return q ? { x: q.x + sida * 0.85, z: q.z + (sida < 0 ? 3 : 3.5), nara: 0.4 } : this.vidFat(3, sida);
  }
  /** Härnäst för den stora. Hon lyser för vännen, och springer aldrig ifrån. */
  stora(): Mal {
    const { hogar, galler, z0, z1 } = this.d, h = this.v.hundar[this.stor], van = this.v.hundar[this.liten], n = this.del;
    let mal: Mal;
    if (this.klar) return { x: 0.8, z: z1 - 2.6 };
    if (n === 0) mal = this.hog[0] < N.hog ? { x: hogar[0].x - 2.3, z: hogar[0].z + 2.6, nara: 0.4 } : this.vidFat(1, 1);
    else if (n === 3) mal = { x: hogar[1].x + 1.9, z: hogar[1].z + 2.7, nara: 0.4 };
    else if (n === 2) mal = this.vidSvarm(1);
    else if (this.iGallret(van) || (this.gnag < N.gnag && Math.hypot(van.x - galler.mitt, van.z - galler.z0) < 3.4)) return { x: galler.x + 1.15, z: klam(van.z - 1, galler.z1 - 0.8, galler.z0 + 0.4), nara: 0.12 };
    else if (this.gnag < N.gnag) mal = { x: galler.x + 1.4, z: galler.z0 + 1.2, nara: 0.4 };
    else mal = this.overBron(h, 1);
    // Är vännen på väg någon annanstans får den ljus med sig. Är den kvar ute i solen väntar hon innanför, för där ute ställer hon ner facklan igen.
    return Math.hypot(van.x - mal.x, van.z - mal.z) > 7.5 && !van.bubbla ? { x: van.x + 1.5, z: Math.min(van.z + 0.4, z0 + 3.6), nara: 1 } : mal;
  }
  /** Ett mål i mörkret flyttas in till kanten av skenet. */
  private iSkenet(mal: Mal): Mal {
    const m = this.morkt(mal), l = Math.hypot(mal.x - m.x, mal.z - m.z) || 1;
    return m.d <= 0 ? mal : { x: mal.x + ((m.x - mal.x) * m.d) / l, z: mal.z + ((m.z - mal.z) * m.d) / l, nara: 0.2 };
  }
  /** Sant högst en gång per `mellan` steg, hur många gånger man än frågar i samma steg. */
  private tryck(i: 0 | 1, mellan: number) {
    const n = this.v.stegNr, nu = n === this.tryckte[i] || n - this.tryckte[i] > mellan;
    if (nu) this.tryckte[i] = n;
    return nu;
  }
  /** Kommer datorns hund ingen vart, för att ljuset tar slut på fel sida av en vägg, står den still i stället för att springa på stället. Den provar igen när vännen har flyttat sig, och hjälper det inte ber den om en bubbla. */
  private tarStopp(h: HundLage, van: HundLage, s: Styrning): boolean {
    const q = this.stopp, B = N.stopp;
    if (Math.hypot(h.x - q.x, h.z - q.z) > 0.25) return Object.assign(q, { x: h.x, z: h.z, sprang: 0, star: 0, tid: 0 }), false;
    if (q.tid || q.sprang > B.efter) q.tid += DT;
    if (q.star > 0) {
      q.star = Math.hypot(van.x - q.van[0], van.z - q.van[1]) > 0.8 ? 0 : q.star - DT;
      if (q.tid > B.hamtas && Math.hypot(van.x - h.x, van.z - h.z) > 3) (s.hamtas = true), (q.tid = 0);
      return true;
    }
    q.sprang = Math.hypot(h.vx, h.vz) > 1 ? q.sprang + DT : 0;
    if (q.sprang > B.efter) (q.sprang = 0), (q.star = B.star), (q.van = [van.x, van.z]), (q.tid ||= DT);
    return q.star > 0;
  }
  /** Datorns hund trycker i rätt ögonblick. Resten av tiden går den dit `lilla` och `stora` säger. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    if (this.over || !this.bar || this.v.hundar[i].bubbla) return null;
    if (this.slocknat) return s;
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1];
    if (i === this.stor) {
      // Den andra virveln flyger bara tätt när hon lockar dem. Det gör hon när vännen är beredd.
      const q = this.svarm[1], nara = (p: HundLage, r: number) => Math.hypot(p.x - q.x, p.z - q.z) < r;
      if (q.lage !== 'virvlar' || !nara(h, M.lockas - 0.6) || !nara(van, M.hor - 0.4) || h.z < q.z) return null;
      s.hallerFormaga = true;
      return s;
    }
    const gor = this.v.handling(i);
    if (gor.typ === 'egen' && (gor.id === 'hog' || gor.id === 'gnag')) {
      if (this.tryck(i, 24)) s.formaga = 1;
      return s;
    }
    const q = this.svarm.find((k) => k.lage === 'virvlar' && Math.hypot(h.x - k.x, h.z - k.z) < M.hor - 0.3);
    if (!q || q.samlad < M.tatt + 0.12) return this.tarStopp(h, van, s) ? s : null;
    if (this.tryck(i, 54)) s.formaga = 1;
    return s;
  }
}
