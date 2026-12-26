import { INST } from '../../installningar';
import { klam, mjuk, type Skuttare } from '../fjallvagar';
import { Lugnet, ga } from '../samspel';
import type { Mal } from '../bana';
import type { Styrning } from '../styrning';
import type { Byggare, Kroppen } from '../tillagg';
import type { HundLage, Varld } from '../varld';
import { Del, type H } from './del';

const DT = INST.steg, N = INST.dino.klubba, P = Math.PI;

export interface Klubbplan {
  /** Mitten på pansarödlan. Den står tvärs över vägen med huvudet åt vänster. */
  plats: readonly [x: number, z: number];
  /** Var den runda stenen börjar i rännan. Skålen ligger där klubban slår, rakt till höger om ödlan. */
  start: number;
  /** Stenporten som ska sönder: mitten och halva bredden. */
  port: readonly [x: number, z: number, halv: number];
}
export type Klubblage = 'lugn' | 'laddar' | 'svingar' | 'glad';

/**
 * Pansarödlan med klubban på svansen. Den stora skjuter upp en sten i skålen och håller den där, och den lilla retar ödlan så att den svingar.
 * Klubban slår i väg stenen som en boll in i porten. Den stora måste hoppa precis då, och från andra slaget snurrar ödlan hela varvet, så att den lilla också måste hoppa.
 */
export class Svansklubban extends Del {
  lage: Klubblage = 'lugn';
  /** Sekunder i läget. */
  tid = 0;
  /** Vinkeln som klubban har: 0 är rakt till höger, där stenen ligger, och den växer bort från kameran. */
  vinkel = -N.vilar;
  traffar = 0;
  /** Stenen: var i rännan (0 till 1), var den är, och sekunder i luften på väg mot porten. */
  f = 0;
  sten = { x: 0, y: N.r, z: 0 };
  flyger = 0;
  /** Sekunder tills nästa sten har rullat fram. */
  kommer = 0;
  haller = false;
  /** Hur trasig porten är just efter en smäll, för bilden. */
  small = 9;
  readonly lugnet = new Lugnet();
  private traffad = [false, false];
  private slagen = false;
  private vilat = 9;
  private legat = 0;
  private kropp: Kroppen;
  private port: Kroppen[];

  constructor(v: Varld, bygg: Byggare, skutt: Skuttare, readonly d: Klubbplan) {
    super(v, bygg, skutt);
    const klar = bygg.lost('klubban'), [x, z] = d.plats;
    for (const [dx, r] of [[0, 1.75], [-1.7, 1.2], [1.6, 1.2]]) bygg.rund(x + dx, 3, z, r, 3, true);
    this.sten = { x: d.start, y: N.r, z };
    this.kropp = bygg.rund(d.start, 2 * N.r, z, N.r * 0.96, 2 * N.r, !klar);
    this.port = [-1, 0, 1].map((k) => bygg.rund(d.port[0] + k * d.port[2] * 0.66, 5, d.port[1], d.port[2] * 0.42, 5, !klar));
    if (klar) (this.lage = 'glad'), (this.traffar = 3), (this.tid = this.small = 60);
  }
  get skal() {
    return this.d.plats[0] + N.langd;
  }
  get oppen() {
    return this.traffar >= 3;
  }
  /** Är de framme hos ödlan med porten stängd? */
  get nu() {
    const [, z] = this.d.plats;
    return !this.oppen && this.v.hundar.some((h) => h.z < z + 11 && h.z > this.d.port[1] - 1);
  }
  /** Så länge laddar den innan svansen far. */
  get laddtid() {
    return N.laddar[Math.min(2, this.traffar)] * this.lugnet.tid;
  }
  /** Så långt runt far svansen den här gången, och hur fort. */
  get varv() {
    return this.traffar ? 2 * P : N.halvt;
  }
  get fart() {
    return N.fart[Math.min(2, this.traffar)] / this.lugnet.tid;
  }
  /** Sekunder kvar tills klubban är vid en vinkel, eller 9 om den inte är på väg dit. */
  tills(vinkel: number) {
    const mal = ((vinkel + N.vilar) % (2 * P) + 2 * P) % (2 * P);
    if (this.lage === 'laddar') return mal < this.varv ? this.laddtid - this.tid + mal / this.fart : 9;
    if (this.lage !== 'svingar') return 9;
    const kvar = mal - (this.vinkel + N.vilar);
    return kvar >= 0 && mal < this.varv ? kvar / this.fart : 9;
  }
  /** Var en hund står runt ödlan: vinkeln som klubban har när den far förbi där, och avståndet. */
  runtom(h: { x: number; z: number }): [vinkel: number, avstand: number] {
    const [x, z] = this.d.plats;
    return [Math.atan2(-(h.z - z), h.x - x), Math.hypot(h.x - x, h.z - z)];
  }
  /** Vid nosen: där den lilla retar den. */
  vidHuvudet(h: HundLage) {
    const [x, z] = this.d.plats;
    return Math.hypot(h.x - (x - 3.5), h.z - z) < N.retar;
  }
  override skall(h: HundLage, _i: H) {
    if (!this.nu || this.lage !== 'lugn' || !this.vidHuvudet(h) || this.vilat < 0.25) return;
    this.lage = 'laddar';
    this.tid = 0;
    this.traffad = [false, false];
    this.slagen = false;
    this.bygg.hand('dino:retad', this.d.plats[0] - 3, 1.6, this.d.plats[1], undefined, this.traffar);
  }
  /** Den som skjuter på ungefär rakt hålls mitt bakom stenen, annars glider den av den runda sidan medan ödlan laddar. */
  override spaken(h: HundLage, i: H, s: Styrning): Styrning | null {
    if (i !== this.stor || !this.haller || s.x > -0.5 || Math.abs(s.z) > 0.5) return null;
    return { ...s, z: klam((this.d.plats[1] - h.z) * 3, -0.5, 0.5) };
  }
  steg(styr: readonly [Styrning, Styrning]) {
    this.tid += DT;
    this.small += DT;
    this.vilat += DT;
    // När porten har brustit snurrar den klart sitt varv.
    if (this.oppen) return void (this.lage === 'svingar' && this.svingar());
    this.rullar(styr[this.stor]);
    if (this.lage === 'laddar') this.laddar();
    else if (this.lage === 'svingar') this.svingar();
    else this.vinkel += (-N.vilar - this.vinkel) * Math.min(1, DT * 6);
  }
  /** Den stora skjuter stenen uppför den lilla backen. Släpper den rullar stenen sakta tillbaka. */
  private rullar(s: Styrning) {
    const { sten, d } = this, z = d.plats[1], i = this.stor, h = this.v.hundar[i], R = N.r + this.v.typer[i].kropp.radie, vag = d.start - this.skal;
    if (this.flyger) return this.flygturen();
    if (this.kommer > 0) {
      // Nästa sten rullar fram ur högen.
      this.kommer = Math.max(0, this.kommer - DT);
      const q = mjuk(klam(this.kommer / N.kommer, 0, 1));
      this.v.hundar.forEach((o, k) => { if (Math.hypot(o.x - (d.start + 0.4), o.z - z) < R + 0.4 && !this.skutt.nu[k as H] && this.fri(o)) this.skutt.ivag(o, k as H, [d.start + 1, 0, z + 2.6], 0.4, 0.9); });
      sten.x = d.start + q * 4.6;
      sten.y = N.r;
      sten.z = z;
      this.kropp.form.setEnabled(this.kommer === 0);
    } else {
      const dx = h.x - sten.x, puttar = this.fri(h) && h.paMarken && h.y < 0.7 && dx > 0 && Math.hypot(dx, h.z - z) < R + 0.2 && Math.abs(h.z - z) < 0.75 && s.x < -0.5;
      const uppe = this.f > 0.97;
      this.haller = puttar;
      if (puttar) h.knuffar = true;
      // Uppe i skålen ligger den kvar en liten stund, så att den som hoppar inte tappar den.
      this.legat = puttar ? 0 : this.legat + DT;
      this.f = klam(this.f + (puttar ? (N.puttar * DT) / vag : this.legat < N.kvar * this.lugnet.marginal && this.f > 0.9 ? 0 : (-N.tillbaka * DT) / vag), 0, 1);
      if (puttar && !uppe && this.f > 0.97) this.bygg.hand('dino:skalen', sten.x, 0.8, z, i);
      sten.x = d.start - vag * this.f;
      sten.y = N.r + mjuk(this.f) * N.upp;
      sten.z = z;
    }
    this.kropp.form.setTranslation({ x: sten.x, y: sten.y, z: sten.z });
  }
  private laddar() {
    // Svansen dras bakåt. Den som har missat flera gånger får vänta in vännens hopp.
    const h = this.v.hundar[this.stor], [vinkel, avst] = this.runtom(h), nara = avst < N.langd + N.nar && Math.abs(vinkel) < 0.5 && this.f > 0.9;
    this.vinkel = -N.vilar - 0.5 * mjuk(klam(this.tid / this.laddtid, 0, 1));
    if (this.tid < this.laddtid) return;
    if (this.lugnet.hjalper && nara && h.paMarken && this.tid < this.laddtid + N.vantar) return;
    this.lage = 'svingar';
    this.tid = 0;
    this.vinkel = -N.vilar;
    this.bygg.hand('dino:svansen', this.skal, 1, this.d.plats[1], undefined, this.traffar);
  }
  private svingar() {
    const fore = this.vinkel, [, z] = this.d.plats, slut = this.varv - N.vilar;
    this.vinkel = Math.min(slut, this.vinkel + this.fart * DT);
    this.v.hundar.forEach((h, k) => {
      const i = k as H, [v0, avst] = this.runtom(h), v = v0 < -N.vilar ? v0 + 2 * P : v0;
      if (this.traffad[i] || !this.fri(h) || avst > N.langd + N.nar || v < fore - 0.12 || v > this.vinkel + 0.05) return;
      if (h.y > N.over / this.lugnet.marginal) return;
      this.traffad[i] = true;
      // Den som får svansen på sig gör en kullerbytta ut åt sidan. Det är bara mjukt.
      const ut = Math.min(12.2, avst + 2.4), [cx, cz] = this.d.plats;
      this.bygg.hand('dino:svept', h.x, 0.6, h.z, i);
      this.skutt.ivag(h, i, [klam(cx + Math.cos(v) * ut, -12.2, 12.2), 0, klam(cz - Math.sin(v) * ut, this.d.port[1] + 1.4, z + 10)], 0.62, 1.3, 1);
      if (this.ar(i, 'stor') && !this.slagen && this.f > 0.5) this.slagen = true, this.missade();
    });
    if (fore < 0 && this.vinkel >= 0 && !this.slagen) {
      this.slagen = true;
      if (this.f > 1 - N.nara * this.lugnet.marginal && !this.kommer) {
        this.flyger = DT;
        this.haller = false;
        this.kropp.form.setEnabled(false);
        this.bygg.hand('dino:slaget', this.sten.x, 1, z, undefined, this.traffar);
      } else if (this.f > 0.1) this.missade();
      else this.bygg.hand('dino:svansluft', this.skal, 0.8, z);
    }
    if (this.vinkel < slut) return;
    this.vinkel -= this.varv > 6 ? 2 * P : 0;
    this.lage = this.oppen ? 'glad' : 'lugn';
    this.tid = this.vilat = 0;
  }
  private missade() {
    this.lugnet.miss();
    this.bygg.hand('dino:svansmiss', this.skal, 0.8, this.d.plats[1]);
  }
  /** Som en boll genom luften, och rakt in i porten. */
  private flygturen() {
    const { port, plats } = this.d, t = this.flyger / N.flyger, f = Math.min(1, t), x0 = this.skal, y0 = N.r + N.upp;
    this.flyger += DT;
    Object.assign(this.sten, { x: x0 + (port[0] - x0) * f, y: y0 + (1.7 + 0.5 * this.traffar - y0) * f + 6 * f * (1 - f), z: plats[1] + (port[1] + 0.8 - plats[1]) * f });
    if (f < 1) return;
    this.flyger = this.f = 0;
    this.traffar++;
    this.small = 0;
    this.lugnet.traff();
    this.bygg.framsteg();
    this.bygg.hand(this.traffar < 3 ? 'dino:sprickor' : 'dino:portenbrister', port[0], 1.8, port[1], undefined, this.traffar);
    if (this.traffar < 3) return void (this.kommer = N.kommer);
    if (this.lage !== 'svingar') (this.lage = 'glad'), (this.tid = 0);
    this.port.forEach((p) => p.form.setEnabled(false));
  }
  override losta() {
    return this.oppen ? ['klubban'] : [];
  }
  override runt(): [number, number, number][] {
    const [x, z] = this.d.plats;
    return [[x, z, 1.75], [x - 1.7, z, 1.2], [x + 1.6, z, 1.2], ...(this.oppen || this.flyger || this.kommer ? [] : [[this.sten.x, z, N.r] as [number, number, number]])];
  }
  /** Där den lilla retar och där den stora puttar. */
  dit(i: H): Mal | null {
    const [x, z] = this.d.plats, [px, pz] = this.d.port, h = this.v.hundar[i];
    if (this.oppen) return h.z > pz + 1.2 && Math.abs(h.x - px) > 1.2 ? { x: px + (this.ar(i, 'liten') ? -0.7 : 0.7), z: pz + 2.2, nara: 0.4 } : { x: px, z: pz - 3, nara: 0.6 };
    if (this.ar(i, 'liten')) return { x: x - 5.3, z: z + 1.2, nara: 0.5 };
    return h.x < this.sten.x + 1.1 ? { x: Math.max(this.sten.x, 7.5) + 1.7, z: z + 2, nara: 0.4 } : { x: this.sten.x + N.r + 0.62, z, nara: 0.12 };
  }
  override kompis(i: H, s: Styrning, ledare: boolean): Styrning | null {
    const h = this.v.hundar[i], van = this.v.hundar[i ? 0 : 1], [, z] = this.d.plats;
    if (!this.nu || !this.fri(h) || h.z > z + 8) return null;
    const [vinkel, avst] = this.runtom(h), kvar = this.tills(vinkel), hopp = avst < N.langd + N.nar + 0.3 && kvar < 0.24 && h.paMarken ? { hopp: +(this.v.stegNr % 6 < 3), hallerHopp: true } : null;
    if (this.ar(i, 'liten')) {
      if (hopp) return { ...s, ...hopp };
      if (!this.vidHuvudet(h) || Math.abs(h.x - (this.d.plats[0] - 5.3)) > 1) return null;
      // Den retar när stenen ligger i skålen och den stora är beredd.
      return this.lage === 'lugn' && this.f > 0.97 && this.haller && this.vilat > 0.4 ? { ...s, formaga: +(this.v.stegNr % 12 < 6) } : s;
    }
    if (hopp) return { ...s, ...hopp, x: -0.3 };
    const vid = Math.abs(h.z - z) < 0.5 && h.x > this.sten.x + 0.6 && h.x < this.sten.x + N.r + 0.95;
    // Datorn skjuter upp stenen när spelaren är på väg till nosen.
    if (vid && !this.kommer && !this.flyger && (ledare || van.x < 0)) return ga({ ...s, x: 0, z: 0 }, h, h.x - 2, z, 0.1);
    return vid ? s : null;
  }
}
