import { INST } from '../installningar';
import type { P3, Rum } from './fabriken';
import type { Styrning } from './styrning';
import type { Glid, Tillagg } from './tillagg';
import type { HundLage } from './varld';

/**
 * Sockerklibbet: segt socker som tassarna fastnar i, i en pöl och i en hel flod tvärs över golvet.
 * Den lilla är lätt och kommer en bit innan han sitter fast, den stora sjunker i nästan på en gång. Själv kommer ingen loss, men vännen kan hjälpa:
 * ett skall gör sockret runt den storas tassar till hårda karamellskal som inte klibbar på en stund, och den stora drar loss den lilla med svansen så att han flyger till henne.
 * Hjälper ingen smälter det av sig självt, och hunden far tillbaka dit den kom ifrån.
 */
const F = INST.fabrik.klibb, DT = INST.steg;
export interface Klibbdata {
  /** Pölarna: mitten och radien. */
  polar: { x: number; z: number; r: number }[];
  /** Tunnorna som har vält och runnit ut, med öppningen åt `vrid`. `h` är hur tjocka de är och `r` kroppens radie. Bilden läser samma lista. */
  tunnor: { x: number; z: number; r: number; h: number; vrid: number }[];
  /** Floden tvärs över golvet, från det som är närmast kameran. */
  flod: { fran: number; till: number; b: number };
}
/** En klick som någon annan del lägger ut, som på ett band. Där sitter man fast på en gång. `vz` är farten den åker med. */
export interface Flack { x: number; z: number; r: number; vz: number }
/** Hur en hund sitter i klibbet. */
export interface Fast {
  /** Hur mycket av det sega som har kletat fast, från 0 till 1. Vid 1 sitter den. */
  seg: number;
  fast: boolean;
  /** Så länge den har suttit, i sekunder. */
  t: number;
  /** Där tassarna sitter. Kroppen är `dx`, `dy` och `dz` därifrån. */
  x: number; y: number; z: number;
  dx: number; dy: number; dz: number;
  vx: number; vy: number; vz: number;
  /** Hur nära den är att släppa medan vännen drar, från 0 till 1. */
  drag: number;
  /** Så länge till den har karamellskal på tassarna, i sekunder. */
  skor: number;
  /** Står den i något klibbigt just nu? */
  inne: boolean;
  /** Sekunder i luften. Den som landar mitt i sitter fast på en gång. */
  luft: number;
  /** Farten som klicken åker med, när den ligger på ett band. */
  bar: number;
}
const tom = (): Fast => ({ seg: 0, fast: false, t: 0, x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0, vx: 0, vy: 0, vz: 0, drag: 0, skor: 0, inne: false, luft: 0, bar: 0 });

export class Klibbet implements Tillagg {
  readonly hund: [Fast, Fast] = [tom(), tom()];
  readonly flackar: Flack[] = [];
  /** Är båda över floden stelnar den för alltid. `stelnad` är sekunderna sedan dess. */
  klar: boolean;
  stelnad = 0;
  private forr: [number, number][] = [[0, 0], [0, 0]];
  constructor(private rum: Rum, readonly d: Klibbdata) {
    const { fran, till, b } = d.flod;
    this.klar = rum.bygg.lost('klibbet');
    this.stelnad = this.klar ? 99 : 0;
    // Inte golv, så att ingen räknas som trygg mitt i.
    rum.bygg.block({ x: 0, topp: 0, z: (fran + till) / 2, b, h: 3, d: fran - till, typ: 'hylla' });
    for (const q of d.tunnor) rum.bygg.rund(q.x, q.h, q.z, q.r, q.h, true);
  }
  private stor = (i: 0 | 1) => this.rum.v.typer[i].formaga === 'klibb';
  /** Det klibbiga som finns på en plats, eller null. */
  vid(x: number, z: number, y = 0): { vz: number; pol: Klibbdata['polar'][number] | null; klick?: true } | null {
    const { polar, flod } = this.d;
    if (Math.abs(y) > 0.3) return null;
    const pol = polar.find((q) => Math.hypot(x - q.x, z - q.z) < q.r);
    if (pol) return { vz: 0, pol };
    if (!this.klar && z < flod.fran && z > flod.till) return { vz: 0, pol: null };
    const flack = this.flackar.find((q) => Math.hypot(x - q.x, z - q.z) < q.r);
    return flack ? { vz: flack.vz, pol: null, klick: true } : null;
  }
  /** Sitter någon fast i en pöl? */
  get iPolen() {
    return this.hund.some((q) => q.fast && !!this.vid(q.x, q.z)?.pol);
  }

  /** I klibbet går det segare och segare, och ingen kan hoppa. Med karamellskal på tassarna klampar man fram. */
  spaken(_h: HundLage, i: 0 | 1, s: Styrning): Styrning | null {
    const q = this.hund[i];
    if (!q.inne) return null;
    const f = q.skor > 0 ? F.skor.fart : 1 - (1 - F.fart) * q.seg;
    return { ...s, x: s.x * f, z: s.z * f, hopp: 0 };
  }

  /** Den som sitter fast kan bara dra i trådarna. De drar tillbaka. */
  styr(h: HundLage, i: 0 | 1, s: Styrning) {
    const q = this.hund[i], { v, bygg } = this.rum;
    if (!q.fast) return false;
    if (h.bubbla || h.ombord) return Object.assign(q, tom()), false;
    const van = v.hundar[i ? 0 : 1], l = Math.hypot(s.x, s.z), k = l > 1 ? 1 / l : 1, ax = van.x - q.x, az = van.z - q.z, a = Math.hypot(ax, az) || 1;
    q.t += DT;
    // Spaken drar, och vännens svans drar ännu mer.
    const mx = s.x * k * F.toj + (ax / a) * q.drag * F.drar, mz = s.z * k * F.toj + (az / a) * q.drag * F.drar;
    if (s.hopp > 0 && q.dy < 0.05) (q.vy = 3.4), bygg.hand('fabrik:stracks', h.x, h.y + 0.3, h.z, i);
    q.vx += ((mx - q.dx) * 70 - q.vx * 9) * DT;
    q.vz += ((mz - q.dz) * 70 - q.vz * 9) * DT;
    q.vy += (-q.dy * 90 - q.vy * 7) * DT;
    q.dx += q.vx * DT;
    q.dz += q.vz * DT;
    q.dy += q.vy * DT;
    if (q.dy < 0) (q.dy = 0), (q.vy = Math.max(0, q.vy));
    q.bar = this.vid(q.x, q.z, q.y)?.vz ?? q.bar;
    q.z += q.bar * DT;
    Object.assign(h, { x: q.x + q.dx, y: q.y + q.dy, z: q.z + q.dz, vx: 0, vy: 0, vz: 0, snurr: 0, paMarken: true, knuffar: false, fast: '' });
    // Drar vännen vänder den nosen dit, annars åt spakens håll.
    if (q.drag > 0 || l > 0.2) { const d = (q.drag > 0 ? Math.atan2(ax, az) : Math.atan2(s.x, s.z)) - h.vinkel; h.vinkel += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, DT * (q.drag > 0 ? 12 : 5)); }
    // Den lilla kan skälla loss vännen fast han själv sitter. Den stora har inget att hålla i.
    bygg.knapp(i, s);
    h.hallerFormaga = false;
    return true;
  }

  steg() {
    const { v, bygg } = this.rum, { flod } = this.d;
    if (this.klar) this.stelnad += DT;
    else if (v.hundar.every((h, i) => h.z < flod.till - 0.25 && h.paMarken && !h.bubbla && !h.ombord && !this.rum.flyger(i as 0 | 1))) {
      this.klar = true;
      bygg.hand('fabrik:stelnar', 0, 0.1, (flod.fran + flod.till) / 2);
      bygg.framsteg();
    }
    v.hundar.forEach((h, n) => {
      const i = n as 0 | 1, q = this.hund[i], vag = Math.hypot(h.x - this.forr[i][0], h.z - this.forr[i][1]), uppe = !h.paMarken || !!h.ombord || !!h.bubbla || this.rum.flyger(i);
      this.forr[i] = [h.x, h.z];
      q.skor = Math.max(0, q.skor - DT);
      if (q.fast) return this.sitter(i, q);
      const landar = !uppe && q.luft > 0.12;
      q.luft = uppe ? q.luft + DT : 0;
      const har = uppe ? null : this.vid(h.x, h.z, h.y);
      q.inne = !!har;
      if (!q.inne) q.seg = uppe ? 0 : Math.max(0, q.seg - DT / 0.35);
      else if (q.skor <= 0) q.seg = landar ? 1 : har?.klick ? Math.min(1, q.seg + DT / F.klick) : Math.min(1, q.seg + Math.min(vag, 0.3) / (this.stor(i) ? F.langd.stor : F.langd.liten) + (this.stor(i) ? DT * F.sjunker : 0));
      if (q.seg < 1 || !q.inne) return;
      Object.assign(q, { fast: true, t: 0, drag: 0, x: h.x, y: h.y, z: h.z, dx: 0, dy: 0, dz: 0, vx: h.vx * 0.4, vy: 0, vz: h.vz * 0.4 });
      bygg.hand('fabrik:fastnar', h.x, h.y, h.z, i, +landar);
    });
  }
  private sitter(i: 0 | 1, q: Fast) {
    const { v } = this.rum, j = i ? 0 : 1, van = v.hundar[j], p = this.hund[j];
    if (q.bar && !this.vid(q.x, q.z, q.y)) {
      // Klicken har åkt med bandet till änden, och valsen skrapar av den.
      this.rum.bygg.hand('fabrik:smalter', q.x, q.y + 0.2, q.z, i);
      return this.loss(i, [q.x, q.y, q.z + Math.sign(q.bar) * F.vals], F.tillbaka);
    }
    if (!this.stor(i) && van.fast === 'klibb') {
      if (!q.drag) this.rum.bygg.hand('fabrik:stracks', q.x, q.y + 0.4, q.z, i);
      q.drag += DT / F.drag;
      if (q.drag >= 1) this.slapper(i, q);
      return;
    }
    q.drag = Math.max(0, q.drag - DT / 0.4);
    // Sitter båda fast hinner den lilla skälla loss vännen, om de är nära varandra. Annars smälter det för båda.
    const bada = p.fast && Math.min(q.t, p.t) > F.tva[+(Math.hypot(van.x - q.x, van.z - q.z) < INST.forma.radie)];
    if (!bada && q.t < F.ensam) return;
    if (p.fast) p.t = Math.max(p.t, F.ensam - 0.25);
    this.smalter(i, q);
  }
  /** Plopp! Den lilla flyger i en båge till vännen och landar bredvid, aldrig i klibbet igen. Står hon själv mitt i det flyger han förbi henne till golvet. */
  private slapper(i: 0 | 1, q: Fast) {
    const { v, bygg } = this.rum, { flod } = this.d, van = v.hundar[i ? 0 : 1], mot = Math.atan2(van.x - q.x, van.z - q.z), pol = this.vid(q.x, q.z, q.y)?.pol;
    const bredvid = [0.9, -0.9, 1.5, -1.5, 0.3, -0.3, 2.2, -2.2].map((a): P3 => [van.x + Math.sin(mot + a) * 1.7, van.y, van.z + Math.cos(mot + a) * 1.7]);
    const forbi = pol ? this.runtom(i, q, pol, mot) : [van.x, 0].map((x): P3 => [x, q.y, van.z < q.z + 0.3 ? flod.till - 1 : flod.fran + 1]);
    const till = [...bredvid, ...forbi].find((p) => this.fritt(p)) ?? forbi[0];
    bygg.hand('fabrik:slapper', q.x, q.y + 0.4, q.z, i);
    bygg.framsteg();
    this.loss(i, till, { ...F.bage, tid: Math.max(F.bage.tid, Math.hypot(till[0] - q.x, till[2] - q.z) / 9) });
  }
  /** Platserna precis utanför en pöl, med den åt ett visst håll först. */
  private runtom(i: 0 | 1, q: Fast, pol: Klibbdata['polar'][number], mot: number) {
    const ut = pol.r + this.rum.v.typer[i].kropp.radie + 0.5;
    return [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, Math.PI].map((a): P3 => [pol.x + Math.sin(mot + a) * ut, q.y, pol.z + Math.cos(mot + a) * ut]);
  }
  /** Ingen hjälpte till. Då ger sockret efter, och trådarna drar hunden tillbaka som ett gummiband. */
  private smalter(i: 0 | 1, q: Fast) {
    const { v, bygg } = this.rum, pol = this.vid(q.x, q.z, q.y)?.pol;
    bygg.hand('fabrik:smalter', q.x, q.y + 0.2, q.z, i);
    if (!pol) return this.rum.tillbaka(i, F.tillbaka), void Object.assign(q, tom());
    // Ur en pöl hoppar den ut åt vännens håll, eller åt det håll där det är fritt.
    const van = v.hundar[i ? 0 : 1], platser = this.runtom(i, q, pol, Math.atan2(van.x - pol.x, van.z - pol.z));
    this.loss(i, platser.find((p) => this.fritt(p)) ?? platser[0], F.tillbaka);
  }
  private loss(i: 0 | 1, till: P3, bage: { hojd: number; tid: number; varv?: number }) {
    this.rum.kasta(i, till, bage);
    this.rum.smeta(i, 'socker', F.smetar);
    Object.assign(this.hund[i], tom());
  }
  private fritt([x, y, z]: P3) {
    const { v, bygg } = this.rum, golv = bygg.golv(x, y + 1.6, z);
    return Math.abs(x) < v.bana.bredd / 2 - 0.8 && golv !== null && Math.abs(golv - y) < 0.2 && !this.vid(x, z, y) && [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].every(([a, b]) => Math.abs((bygg.golv(x + a, y + 1.6, z + b) ?? -9) - y) < 0.2);
  }

  /** Skallet stelnar det sega runt den storas tassar. Det spricker, och hon klampar vidare i karamellskor. */
  formaga(h: HundLage, i: 0 | 1, vad: 'skall' | 'klibb') {
    const j = i ? 0 : 1, van = this.rum.v.hundar[j], q = this.hund[j];
    if (vad !== 'skall' || !this.stor(j) || !q.inne || Math.hypot(van.x - h.x, van.z - h.z) > INST.forma.radie || Math.abs(van.y - h.y) > 2.5) return;
    if (q.fast) this.rum.bygg.framsteg();
    if (q.fast || q.skor < F.skor.tid - 0.3) this.rum.bygg.hand('fabrik:karamell', van.x, van.y, van.z, j);
    Object.assign(q, { fast: false, seg: 0, t: 0, drag: 0, skor: F.skor.tid });
  }
  /** Den som sitter fast går att ta tag i. Den stora måste stå fritt själv. */
  grepp() {
    const i = this.rum.v.med('skall'), q = this.hund[i];
    return q.fast && !this.hund[i ? 0 : 1].fast ? [{ id: 'klibb', x: q.x, z: q.z, r: F.nar }] : [];
  }
  /** Hit ska den stora gå för att nå den som sitter fast, eller null om hon redan når. */
  standplats(): { x: number; z: number } | null {
    const i = this.rum.v.med('skall'), q = this.hund[i], van = this.rum.v.hundar[i ? 0 : 1], { flod } = this.d, dx = van.x - q.x, dz = van.z - q.z, l = Math.hypot(dx, dz);
    if (!q.fast || l < INST.forma.radie + F.nar - 0.5) return null;
    const x = q.x + (dx / l) * 4.8, z = q.z + (dz / l) * 4.8;
    if (this.klar || z > flod.fran + 0.7 || z < flod.till - 0.7) return { x, z };
    return { x: q.x + Math.max(-1, Math.min(1, dx)), z: van.z < q.z ? flod.till - 0.5 : flod.fran + 0.5 };
  }
  runt() {
    return [...this.d.polar.map((q): [number, number, number] => [q.x, q.z, q.r]), ...this.d.tunnor.map((q): [number, number, number] => [q.x, q.z, q.r])];
  }
  glider(): Glid[] {
    return [...this.flackar.map((q): Glid => [q, ['z']]), ...this.hund.filter((q) => q.fast).map((q): Glid => [q, ['z', 'dx', 'dy', 'dz', 'drag']])];
  }
  losta() {
    return this.klar ? ['klibbet'] : [];
  }

  /** Datorns hund hjälper den som sitter fast så snart den når dit. Sitter den själv drar den i trådarna. */
  kompis(i: 0 | 1, s: Styrning): Styrning | null {
    const { v } = this.rum, j = i ? 0 : 1, jag = v.hundar[i], van = v.hundar[j], q = this.hund[i], p = this.hund[j], dar = p.fast ? p : van, nara = Math.hypot(jag.x - dar.x, jag.z - dar.z) < INST.forma.radie + (this.stor(i) ? F.nar : 0) - (jag.fast === 'klibb' ? 0 : 0.3) && Math.abs(jag.y - van.y) < 1;
    if (!this.stor(i) && nara && (p.fast || (p.inne && p.skor < 0.5))) return { ...s, formaga: +(v.stegNr % 50 === 0) };
    // Över floden går den stora före. Sitter vännen redan i den går hon dit också, så att han kan skälla loss henne.
    if (this.stor(i) && nara && p.fast && !q.inne && !(p.z < this.d.flod.fran && p.z > this.d.flod.till && !this.klar && jag.z > p.z)) return { ...s, hallerFormaga: true };
    if (!q.fast) return null;
    // Den stora vill framåt, och den lilla till vännen.
    const dx = this.stor(i) ? 0 : van.x - q.x, dz = this.stor(i) ? -1 : van.z - q.z, d = Math.hypot(dx, dz) || 1, f = v.stegNr % 90 < 55 ? 1 : 0.25;
    return { ...s, x: (dx / d) * f, z: (dz / d) * f };
  }
}
