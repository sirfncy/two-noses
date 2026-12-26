import { INST } from '../../installningar';
import { klam, mjuk, vand, type P3, type Skuttare } from '../fjallvagar';
import { Ihop, Lugnet } from '../samspel';
import type { Styrning } from '../styrning';
import type { Byggare } from '../tillagg';
import type { HundLage, Varld } from '../varld';

const DT = INST.steg, N = INST.oken.los;
/** Så här långt utanför kanten och runt pelarna är sanden fortfarande fast. */
const RAND = 0.42;

/** Sanden som är för lös att gå på, tvärs över hela vägen, och pelarna som har sjunkit så djupt att bara toppen sticker upp. */
export interface Losplan {
  z0: number;
  z1: number;
  halv: number;
  /** Hur högt pelarnas toppar sticker upp. */
  topp: number;
  pelare: [x: number, z: number, r: number][];
  /** Bortom det här är det en virvel. Där sjunker man ännu fortare, så att de måste hoppa ihop. */
  virvel: number;
}
/** En hund i den lösa sanden. */
export interface Nere {
  /** 0 är uppe, och vid 1 sticker bara huvudet upp. */
  s: number;
  fast: boolean;
  /** Sekunder sedan den fastnade. */
  tid: number;
  /** Så långt upp har vännens svans dragit den, från 0 till 1. */
  dragen: number;
  /** Den fasta marken som den kom från. */
  fran: number;
}

/**
 * Den lösa sanden. Den som går där sjunker, den tunga fortare än den lätta, och till sist sticker bara huvudet upp.
 * Ett skall av den lilla får luften i sanden att bubbla, så att den stora far upp som en kork. Den stora drar upp den lilla med svansen.
 * Den som sitter fast går också att stå på. Och står den lilla på vännens huvud kan de hoppa fram ihop, bubbla för bubbla.
 */
export class Lossanden {
  readonly nere: [Nere | null, Nere | null] = [null, null];
  /** Den fasta mark som var och en senast stod på: 0 är kanten där man kommer, sedan pelarna i ordning och sist andra sidan. */
  readonly plats: [number, number] = [0, 0];
  readonly ihop = new Ihop(INST.oken.samtidigt);
  readonly lugnet = new Lugnet();
  /** Hoppen som de har gjort ihop i rad. */
  hopp = 0;
  /** Den som har missat flera gånger får sitt tryck sparat tills bubblan är uppe. Så länge ligger det kvar, i sekunder. */
  private sparat = [0, 0];
  private luft = [0, 0];
  private vantat = [0, 0];

  constructor(private v: Varld, private bygg: Byggare, readonly d: Losplan, private skutt: Skuttare) {
    for (const [x, z, r] of d.pelare) bygg.rund(x, d.topp, z, r, d.topp + 1, true);
    // Den som börjar längre fram är redan över.
    if (v.bana.skalar[v.skal].z < d.z1) this.plats = [this.sista, this.sista];
  }
  get sista() {
    return this.d.pelare.length + 1;
  }
  get over() {
    return this.plats[0] === this.sista && this.plats[1] === this.sista;
  }
  private storlek(i: 0 | 1) {
    return N[this.v.typer[i].storlek];
  }
  private get liten(): 0 | 1 {
    return this.v.typer[0].storlek === 'liten' ? 0 : 1;
  }

  /** Är vännen redan över medan den här är kvar bakom virveln? Dit når varken svansen eller skallet, så då kommer en bubbla. */
  kvar(i: 0 | 1) {
    const [a, b] = [this.v.hundar[i], this.v.hundar[i ? 0 : 1]];
    return this.plats[i ? 0 : 1] === this.sista && this.plats[i] < this.sista && this.stalle(b) === this.sista && a.z - b.z > INST.forma.radie && !this.skutt.nu[i];
  }

  // ---------- Var det bär ----------
  /** Vilken fast mark är det här? -1 ute i den lösa sanden. */
  stalle(p: { x: number; z: number }) {
    const { z0, z1, pelare } = this.d;
    if (p.z > z0 - RAND) return 0;
    if (p.z < z1 + RAND) return this.sista;
    return pelare.findIndex(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r + RAND) + 1 || -1;
  }
  /** Så långt är det till närmaste fasta mark. */
  avst(x: number, z: number) {
    const { z0, z1, pelare } = this.d;
    return Math.max(0, Math.min(z0 - RAND - z, z - z1 - RAND, ...pelare.map(([a, b, r]) => Math.hypot(x - a, z - b) - r - RAND)));
  }
  /** Så långt är det till ett visst ställe, och platsen där man kommer i land. */
  dit(n: number, p: { x: number; z: number }): { x: number; z: number; d: number } {
    const { z0, z1, pelare } = this.d;
    if (n <= 0 || n >= this.sista) { const z = n <= 0 ? z0 : z1; return { x: p.x, z: z + (n <= 0 ? 0.9 : -0.9), d: Math.abs(p.z - z) }; }
    const [x, z, r] = pelare[n - 1];
    return { x, z, d: Math.hypot(p.x - x, p.z - z) - r };
  }
  /** Står den lilla på huvudet på sin vän? */
  get paHuvudet() {
    const i = this.liten, q = this.nere[i];
    return !!q && this.stod(this.v.hundar[i], i) !== null;
  }
  /** Huvudet på den stora, när hon sitter fast. Det bär den lilla. */
  private stod(h: { x: number; z: number }, i: 0 | 1): number | null {
    const j = i ? 0 : 1, van = this.v.hundar[j];
    if (i !== this.liten || !this.nere[j]?.fast || Math.hypot(h.x - van.x, h.z - van.z) > N.huvud) return null;
    return van.y + this.v.typer[j].kropp.hojd - 0.06;
  }
  /** Luften under den som sitter fast: en bubbla som växer och sjunker undan, från 0 till 1. */
  bubblan(i: 0 | 1) {
    const q = this.nere[i];
    return q?.fast ? 0.5 - 0.5 * Math.cos((2 * Math.PI * q.tid) / (N.bubbla[Math.min(this.hopp, N.bubbla.length - 1)] * this.lugnet.tid)) : 0;
  }
  /** Är bubblan stor nog för att det ska gå att fara upp? */
  uppe(i: 0 | 1) {
    return this.bubblan(i) > N.uppe / this.lugnet.marginal;
  }

  // ---------- Hundarna i sanden ----------
  styr(h: HundLage, i: 0 | 1, s: Styrning): boolean {
    const n = this.stalle(h), foll = this.luft[i] > 0.22;
    this.luft[i] = h.paMarken ? 0 : this.luft[i] + DT;
    if (h.bubbla || h.ombord || n >= 0) {
      if (n >= 0 && h.paMarken) this.plats[i] = n;
      this.nere[i] = null;
      return false;
    }
    // I luften gäller det vanliga. Först när tassarna är nere börjar sanden ge efter.
    if (!h.paMarken) return (this.nere[i] = null), false;
    const typ = this.storlek(i);
    let q = this.nere[i];
    if (!q) {
      q = this.nere[i] = { s: foll ? typ.plums : 0, fast: false, tid: 0, dragen: 0, fran: this.plats[i] };
      if (this.stod(h, i) === null) this.bygg.hand(foll ? 'oken:sandplums' : 'oken:sjunker', h.x, 0.1, h.z, i);
    }
    this.bygg.knapp(i, s);
    if (this.skutt.nu[i]) return true;
    const topp = this.stod(h, i);
    if (topp !== null) {
      // Från vännens huvud går det att ta sats.
      if (s.hopp > 0) return (this.nere[i] = null), false;
      q.s = 0;
    } else if (s.hopp > 0) this.bygg.hand('oken:sprattlar', h.x, h.y + 0.4, h.z, i);
    h.fast = '';
    if (q.fast) this.fastna(h, i, q, s);
    else {
      const l = Math.hypot(s.x, s.z), k = (N.fart * (1 - N.trog * q.s)) / Math.max(1, l), r = this.v.typer[i].kropp.radie;
      h.vx += klam(s.x * k - h.vx, -40 * DT, 40 * DT);
      h.vz += klam(s.z * k - h.vz, -40 * DT, 40 * DT);
      if (topp !== null && l < 0.2) {
        // På vännens huvud står den stadigt, mitt på.
        const van = this.v.hundar[i ? 0 : 1], f = Math.min(1, 9 * DT);
        h.vx = h.vz = 0;
        h.x += (van.x - h.x) * f;
        h.z += (van.z - h.z) * f;
      }
      h.x = klam(h.x + h.vx * DT, r - this.d.halv, this.d.halv - r);
      h.z += h.vz * DT;
      // Nära kanten och pelarna är det grunt, så där kliver den upp igen.
      const djupt = klam(this.avst(h.x, h.z) / 0.9, 0, 1);
      if (topp === null) q.s = Math.min(q.s + DT / (typ.tid * this.lugnet.tid * (h.z < this.d.virvel ? N.virvel : 1)), Math.max(djupt, q.s - DT / 0.15));
      if (l > 0.1) vand(h, Math.atan2(s.x, s.z), 12 * (1 - 0.6 * q.s));
      const land = this.stalle(h);
      if (land >= 0) {
        this.nere[i] = null;
        this.plats[i] = land;
        h.y = 0;
        // Upp på pelaren tar den ett litet skutt.
        const p = this.d.pelare[land - 1];
        if (p) { const [x, z, r] = p, dx = h.x - x, dz = h.z - z, l = Math.hypot(dx, dz) || 1; this.skutt.ivag(h, i, [x + (dx / l) * (r - 0.45), this.d.topp, z + (dz / l) * (r - 0.45)], 0.2, 0.3); }
        return true;
      }
      if (q.s >= 0.999) {
        Object.assign(q, { s: 1, fast: true, tid: 0 });
        this.bygg.hand('oken:fastnar', h.x, 0.2, h.z, i);
      }
    }
    const mal = topp ?? -typ.djup * mjuk(q.s) + (q.fast ? 0.24 * this.bubblan(i) + 0.3 * q.dragen : 0);
    h.y += (mal - h.y) * Math.min(1, 16 * DT);
    h.vy = 0;
    h.paMarken = true;
    return true;
  }
  /** Fast: bara huvudet sticker upp. Den kan se sig om men inte komma loss själv. Kommer ingen till slut rapar sanden upp den, tillbaka dit den kom från. */
  private fastna(h: HundLage, i: 0 | 1, q: Nere, s: Styrning) {
    const j = i ? 0 : 1, van = this.v.hundar[j], fore = this.uppe(i);
    h.vx = h.vz = 0;
    q.tid += DT;
    if (!fore && this.uppe(i)) this.bygg.hand('oken:blubb', h.x, 0.2, h.z, i);
    if (Math.hypot(s.x, s.z) > 0.2) vand(h, Math.atan2(s.x, s.z), 5);
    const dras = van.fast === 'kompisen';
    q.dragen = klam(q.dragen + (dras ? DT / N.drar : -DT / 0.3), 0, 1);
    if (q.dragen >= 1) return this.upp(i, j, 'oken:drasupp');
    // Är det den lilla som står på huvudet är de på väg någonstans. Då väntar sanden.
    if (this.paHuvudet || dras) return void (q.tid > N.rapar && (q.tid -= N.bubbla[0] * this.lugnet.tid));
    const bada = !!this.nere[j]?.fast;
    if (q.tid < (bada ? N.bada : N.rapar)) return;
    this.lugnet.miss();
    this.hopp = 0;
    // Sitter båda fast kan ingen hjälpa den andra. Då kommer de upp på en gång.
    for (const k of bada ? ([0, 1] as const) : [i]) {
      const a = this.v.hundar[k], n = this.nere[k]!.fran;
      this.bygg.hand('oken:sandrap', a.x, 0.3, a.z, k);
      this.far(a, k, this.bredvid(n, a, k ? 0 : 1), n, 1, -1);
    }
  }

  // ---------- Upp igen ----------
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    const j = i ? 0 : 1, van = this.nere[j], stor = this.liten ? 0 : 1;
    if (this.paHuvudet) {
      // Båda på en gång, när bubblan är som störst: då far de fram ihop. Annars guppar det bara till. Var vännen i tid räcker det att svara, även om bubblan hinner sjunka undan.
      if (!this.uppe(stor) && this.ihop.vantar !== j) return this.missar(i);
      this.ihop.tryck(i);
      if (this.ihop.bada) this.framat(stor);
      else this.bygg.hand('oken:guppar', h.x, 0.4, h.z, i);
      return;
    }
    if (vad !== 'skall' || !van?.fast || this.nere[i]?.fast || Math.hypot(this.v.hundar[j].x - h.x, this.v.hundar[j].z - h.z) > INST.forma.radie) return;
    if (this.uppe(j)) return this.upp(j, i, 'oken:kork');
    const { x, z } = this.v.hundar[j];
    this.bygg.hand('oken:guppar', x, 0.4, z, j);
    this.missar(i);
  }
  /** Trycket kom när bubblan var nere. Har det hänt flera gånger ligger det kvar tills nästa bubbla, annars kan den som alltid är lite sen träffa fel varje gång. */
  private missar(i: 0 | 1) {
    this.lugnet.miss();
    if (this.lugnet.hjalper) this.sparat[i] = 1.6;
  }
  /** Den ena får upp den andra, som far genom luften och landar bredvid. */
  private upp(i: 0 | 1, van: 0 | 1, typ: 'oken:kork' | 'oken:drasupp') {
    // Vännen kan ha gått ut en bit i sanden själv. Då blir det stället som den kom ifrån.
    const h = this.v.hundar[i], pa = this.stalle(this.v.hundar[van]), n = pa < 0 ? this.plats[van] : pa, till = this.bredvid(n, h, van);
    this.lugnet.traff();
    this.hopp = 0;
    this.bygg.hand(typ, h.x, 0.4, h.z, i);
    this.bygg.framsteg();
    this.far(h, i, till, n, typ === 'oken:kork' ? 2.3 : 1.5, 1);
  }
  /** En ledig plats på den här fasta marken, bredvid vännen om hon står där. */
  private bredvid(n: number, h: HundLage, van: 0 | 1): P3 {
    const a = this.v.hundar[van], { z0, z1, halv, topp, pelare } = this.d;
    if (this.stalle(a) !== n) { const t = this.dit(n, h), p = n > 0 && n < this.sista; return [t.x + (p ? (van === this.liten ? 0.9 : -0.9) : 0), p ? topp : 0, t.z]; }
    if (n === 0 || n === this.sista) return [klam(a.x + (h.x > a.x ? 1.4 : -1.4), 1 - halv, halv - 1), 0, n ? Math.min(a.z, z1 - 0.7) : Math.max(a.z, z0 + 0.7)];
    // På andra sidan av pelaren, sett från vännen. Står hon mitt på blir det på den sida som hunden kommer ifrån.
    const [x, z] = pelare[n - 1], mitt = Math.hypot(a.x - x, a.z - z) < 0.35, dx = mitt ? h.x - x : x - a.x, dz = mitt ? h.z - z : z - a.z, l = Math.hypot(dx, dz) || 1;
    return [x + (dx / l) * 1.05, topp, z + (dz / l) * 1.05];
  }
  private far(h: HundLage, i: 0 | 1, till: P3, n: number, hojd: number, varv: number) {
    this.nere[i] = null;
    this.skutt.ivag(h, i, till, 0.5 + hojd * 0.13, hojd, varv, () => {
      this.plats[i] = n;
      this.luft[i] = 0;
      this.bygg.hand('oken:sandlandar', h.x, h.y, h.z, i);
    });
  }
  /** Ett hopp framåt med den lilla på huvudet, mot nästa fasta mark. Räcker det ända fram kastas de upp på den, var för sig. */
  private framat(stor: 0 | 1) {
    const liten = this.liten, a = this.v.hundar[stor], b = this.v.hundar[liten], q = this.nere[stor]!, n = Math.min(this.sista, q.fran + 1), mal = this.dit(n, a), rakt = n === this.sista;
    const dx = rakt ? klam(-a.x * 0.2, -1, 1) : mal.x - a.x, dz = mal.z - a.z, l = Math.hypot(dx, dz) || 1, framme = mal.d < N.hopp + 0.6;
    this.ihop.glom();
    this.lugnet.traff();
    this.bygg.framsteg();
    this.bygg.hand('oken:sandskutt', a.x, 0.4, a.z, undefined, this.hopp);
    this.hopp = framme ? 0 : this.hopp + 1;
    if (framme) {
      const [x, z] = rakt ? [klam(a.x * 0.8, 2 - this.d.halv, this.d.halv - 2), this.d.z1 - 1.2] : [mal.x, mal.z], y = rakt ? 0 : this.d.topp, ut = rakt ? 1.1 : 0.9;
      this.far(a, stor, [x + ut, y, z], n, 2.2, 1);
      this.far(b, liten, [x - ut, y, z - (rakt ? 0.8 : 0)], n, 3, -1);
      return;
    }
    // Den stora plumsar i igen och sitter fast på en gång, med vännen kvar på huvudet.
    const till: P3 = [a.x + (dx / l) * N.hopp, -N.stor.djup, a.z + (dz / l) * N.hopp], hogt = b.y - a.y, fran = q.fran, tid = 0.62;
    this.nere[0] = this.nere[1] = null;
    this.skutt.ivag(a, stor, till, tid, 1.7, 0, () => {
      this.nere[stor] = { s: 1, fast: true, tid: 0, dragen: 0, fran };
      this.luft[stor] = 0;
      this.bygg.hand('oken:sandplums', a.x, 0.1, a.z, stor);
    });
    this.skutt.ivag(b, liten, [till[0], till[1] + hogt, till[2]], tid, 1.7, 0, () => {
      this.nere[liten] = { s: 0, fast: false, tid: 0, dragen: 0, fran };
      this.luft[liten] = 0;
    });
  }
  steg() {
    this.ihop.steg();
    for (const i of [0, 1] as const) {
      if (this.sparat[i] <= 0) continue;
      this.sparat[i] -= DT;
      const upp = this.paHuvudet ? this.liten ? 0 : 1 : i ? 0 : 1;
      if (!this.nere[upp]?.fast) this.sparat[i] = 0;
      else if (this.uppe(upp)) (this.sparat[i] = 0), this.formaga(this.v.hundar[i], i, i === this.liten ? 'skall' : 'klibb');
    }
  }
  /** Den lilla som sitter fast är något att hålla i, som en rot: svansen snor sig om henne. */
  grepp() {
    const i = this.liten, h = this.v.hundar[i];
    return this.nere[i]?.fast && this.stalle(this.v.hundar[i ? 0 : 1]) >= 0 ? [{ id: 'kompisen', x: h.x, z: h.z }] : [];
  }

  // ---------- Datorns hund ----------
  /** Räcker det för den lilla att springa så här långt utan hjälp? I virveln sjunker hon fortare. */
  private kort(d: number, z: number) {
    return d < N.liten.racker * (z < this.d.virvel ? N.virvel : 1);
  }
  kompis(i: 0 | 1, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], j = i ? 0 : 1, van = this.v.hundar[j], q = this.nere[i], vq = this.nere[j], jag = this.stalle(h), min = this.plats[i], hennes = this.plats[j], liten = i === this.liten;
    if (h.z > this.d.z0 + 5 || van.z > this.d.z0 + 9 || this.over) return null;
    const ga = (x: number, z: number, nara = 0.25): Styrning => { const dx = x - h.x, dz = z - h.z, d = Math.hypot(dx, dz); return d < nara ? s : { ...s, x: dx / d, z: dz / d }; };
    /** Ut i sanden mot nästa ställe, utan att bromsa. */
    const ut = (n: number) => { const t = this.dit(n, h); return ga(t.x, t.z, 0.1); };
    if (q?.fast) return this.paHuvudet ? { ...s, formaga: +this.trycker(i, liten ? j : i, ledare) } : s;
    // På vännens huvud: vidare om det räcker, annars hoppar de ihop.
    if (liten && this.paHuvudet) {
      const nasta = Math.max(min, vq!.fran) + 1;
      return this.kort(this.dit(nasta, h).d, h.z) ? ut(nasta) : { ...s, formaga: +this.trycker(i, j, ledare) };
    }
    if (vq?.fast) {
      const d = Math.hypot(van.x - h.x, van.z - h.z);
      if (jag < 0) {
        if (!liten) return ut(min + 1);
        // Har hon redan sprungit över vännens huvud fortsätter hon, om det räcker.
        const nasta = Math.max(min, vq.fran) + 1, kvar = this.dit(nasta, h).d;
        return kvar < this.dit(nasta, van).d - 0.3 && this.kort(kvar, h.z) ? ut(nasta) : ga(van.x, van.z, 0.1);
      }
      // Bakom den stora är hon något att hoppa på. Framför henne, eller om hon har hamnat snett, skäller den lilla upp henne.
      const kvar = this.dit(vq.fran + 1, van).d, kliver = liten && jag === vq.fran && (vq.fran + 1 === this.sista || this.kort(kvar, van.z));
      if (kliver) return ga(van.x, van.z, 0.1);
      if (d > INST.forma.radie - 0.15) return this.narmare(jag, van, ga);
      return liten ? { ...s, formaga: +(this.uppe(j) && vq.tid > 0.35) } : vq.tid > 0.45 ? { ...s, formaga: 1, hallerFormaga: true } : s;
    }
    // Längs kanten på den fasta marken tills den är mitt för den första pelaren. Snett över sanden är det för långt.
    const start = this.d.pelare[0][0] + (liten ? 0.4 : 2.6), kanten = this.d.z0 + 0.9;
    if (jag < 0 && liten && !min && !vq && h.z > this.d.z0 - 2 && Math.abs(h.x - start) > 2.2) return ga(h.x + klam(start - h.x, -1.5, 1.5), kanten, 0.1);
    if (jag < 0) return liten && !this.kort(this.dit(min + 1, h).d + 1.2, h.z) && hennes === min && !vq ? ut(min) : ut(min + 1);
    if (this.skutt.nu[j] || (jag >= this.sista && hennes < jag)) return s;
    if (jag >= this.sista) return null;
    // På fast mark. Är spelaren kvar bakom väntar den in henne.
    const samma = hennes === jag && this.stalle(van) === jag && Math.hypot(van.x - h.x, van.z - h.z) < (jag ? 5 : 9);
    this.vantat[i] = samma || hennes > jag ? this.vantat[i] + DT : 0;
    const vagen = this.dit(jag + 1, jag ? h : { x: this.d.pelare[0][0], z: this.d.z0 }).d, sjalv = this.kort(vagen, h.z);
    // Den lilla springer över där det räcker, och den stora går ut när vännen är framme, eller när bara hon kan bli en sten att kliva på.
    const gar = liten ? samma && sjalv && this.vantat[i] > (ledare ? 0.1 : 0.7) : hennes > jag ? this.vantat[i] > 0.3 : samma && !sjalv && this.vantat[i] > (ledare ? 0.3 : 1.1);
    if (gar && !(liten && !jag && Math.abs(h.x - start) > 2.2)) return ut(jag + 1);
    if (hennes < jag || (liten && hennes === jag && !sjalv)) return s;
    if (jag) return s;
    // Vid kanten, mitt för den första pelaren.
    return ga(start, kanten, 0.4);
  }
  /** Fram till kanten av den fasta marken, närmast vännen. */
  private narmare(n: number, van: HundLage, ga: (x: number, z: number, nara?: number) => Styrning) {
    const { z0, z1, pelare } = this.d;
    if (n === 0 || n === this.sista) return ga(van.x, n ? z1 - 0.2 : z0 + 0.2, 0.3);
    const [x, z, r] = pelare[n - 1], dx = van.x - x, dz = van.z - z, l = Math.hypot(dx, dz) || 1;
    return ga(x + (dx / l) * (r - 0.2), z + (dz / l) * (r - 0.2), 0.2);
  }
  /** När båda ska trycka: den som leder tar det när bubblan är som störst, och den andra svarar på spelaren. */
  private trycker(i: 0 | 1, stor: 0 | 1, ledare: boolean) {
    return ledare ? this.bubblan(stor) > 0.93 && this.ihop.sedan[i] > 0.5 : this.ihop.svara(i);
  }
}
