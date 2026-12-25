import { INST } from '../installningar';
import { klam, type H, type P3 } from './rymdtal';
import type { Kroppen } from './tillagg';
import type { Varld } from './varld';

const { rymd: { sten: I }, steg: DT } = INST;
/** En sten som svävar fritt på månen. Kåda tar tag i den med svansen och drar den dit den behövs. */
export interface Stendata {
  id: string;
  x: number;
  z: number;
  r: number;
  /** Hur hög marken är där den svävar. */
  mark?: number;
  /** Där den passar. Är den nära glider den dit och blir hängande. */
  plats?: [number, number];
  /** Dit den skickar skallet när Kåda håller den stilla på sin plats. */
  mot?: P3;
  /** En ballong som vill uppåt: mittens höjd när den är fri, och när någon håller ner den. */
  ballong?: [fri: number, nere: number];
  /** En ballong att åka på: hur långt det är från mitten till ovansidan. */
  hiss?: number;
  /** Glider hem till sin plats så fort ingen håller i den. */
  fjadrar?: boolean;
  /** Gungar fram och tillbaka i sidled, så här långt, tills någon håller den still. */
  gungar?: number;
  /** Under vilken väckning av stjärnan den behövs. */
  nar?: number;
  /** Dit datorns hund går med den. */
  sta?: [number, number];
  /** När den lyktan har vaknat behövs stenen inte mer. Då glider den undan och ställer sig här. */
  bort?: { lykta: string; x: number; z: number };
}

export class Svavsten {
  x: number;
  y: number;
  z: number;
  vx = 0;
  vy = 0;
  vz = 0;
  /** Hänger på sin plats. */
  sitter = false;
  /** Någon håller i den just nu. */
  halls = false;
  /** Behövs inte mer. Då ställer den sig vid sidan av, eller stannar på sin plats. */
  fardig = false;
  /** Gungar till när ett skall träffar den. */
  stot = 0;
  private t = 0;
  constructor(readonly s: Stendata, private kropp: Kroppen) {
    this.x = s.x;
    this.z = s.z;
    this.y = Svavsten.hojd(s);
  }
  /** Behövs inte mer: den som står i vägen glider undan, och ingen kan dra i väg den. */
  undan(direkt = false) {
    this.fardig = true;
    if (direkt && this.s.bort) (this.x = this.s.bort.x), (this.z = this.s.bort.z);
  }
  /** Mittens höjd från början. */
  static hojd(s: Stendata) {
    return s.ballong?.[0] ?? (s.mark ?? 0) + s.r + 0.15;
  }
  /** I ett stadigt grepp på sin plats. Då går den att lita på som spegel. */
  get stilla() {
    const { ballong } = this.s;
    return this.halls && (ballong ? this.y < ballong[1] + 0.25 : this.sitter && Math.hypot(this.x - this.s.plats![0], this.z - this.s.plats![1]) < 0.5);
  }
  get topp() {
    return this.y + (this.s.hiss ?? this.s.r);
  }
  /** Står hunden på den? */
  under(h: { x: number; y: number; z: number }) {
    return !!this.s.hiss && Math.hypot(h.x - this.x, h.z - this.z) < this.s.r + 0.12 && Math.abs(h.y - this.topp) < 0.3;
  }
  steg(v: Varld, i: H, yta: ((x: number, z: number, r: number) => [number, number]) | null) {
    const { s } = this, h = v.hundar[i];
    this.t += DT;
    this.stot = Math.max(0, this.stot - DT);
    this.halls = h.fast === s.id;
    if (s.ballong) this.ballong(v, s.ballong);
    else {
      const { plats } = s;
      if (this.halls) {
        const dx = h.x - this.x, dz = h.z - this.z, d = Math.hypot(dx, dz) || 1;
        // Den som gungar stannar mitt i, var Kåda än står. De andra följer med när han går därifrån.
        const suger = !!plats && Math.hypot(this.x - plats[0], this.z - plats[1]) < I.suger && (!!s.gungar || Math.hypot(h.x - plats[0], h.z - plats[1]) < I.slapper);
        if (suger && !this.sitter) v.handelser.push({ typ: 'rymd:paplats', x: this.x, y: this.y, z: this.z });
        this.sitter = suger;
        const drag = Math.max(0, d - I.band);
        if (suger) this.fjadra(plats[0], plats[1], 60);
        else (this.vx += (dx / d) * drag * 46 * DT), (this.vz += (dz / d) * drag * 46 * DT);
        this.broms(suger ? 13 : 5);
      } else {
        if (s.gungar && !this.fardig) (this.sitter = false), this.fjadra(s.x + Math.sin(this.t * 0.95) * s.gungar, s.z, 9);
        else if (s.fjadrar || this.fardig) { const { x, z } = (this.fardig && (s.bort ?? (plats && { x: plats[0], z: plats[1] }))) || s; (this.sitter = false), this.fjadra(x, z, this.fardig ? 7 : 16); }
        else if (this.sitter) this.fjadra(plats![0], plats![1], 20);
        this.broms(s.fjadrar || s.gungar || this.sitter || this.fardig ? 6 : 1.6);
      }
      this.x += this.vx * DT;
      this.z += this.vz * DT;
      if (yta) [this.x, this.z] = yta(this.x, this.z, s.r);
    }
    const tjock = s.hiss ?? s.r;
    this.kropp.form.setTranslation({ x: this.x, y: this.topp - tjock, z: this.z });
    // Den klämmer aldrig någon: medan den far förbi en hund är den luft.
    const fri = v.hundar.every((q, n) => q.y > this.topp - 0.35 || q.y + v.typer[n].kropp.hojd < this.y - tjock || Math.hypot(q.x - this.x, q.z - this.z) > s.r + v.typer[n].kropp.radie - 0.03);
    this.kropp.form.setEnabled(fri && (!s.ballong || !!s.hiss));
  }
  /** Den vill uppåt och vaggar, men blir stilla när någon håller ner den. */
  private ballong(v: Varld, [fri, nere]: [number, number]) {
    const { s } = this, vagg = this.halls || s.hiss ? 0 : Math.sin(this.t * 1.1) * 1.1;
    let mal = this.halls ? nere : fri;
    // Står någon under den stannar den strax ovanför huvudet. Vilade den mot det skulle hunden sitta fast.
    if (s.hiss) v.hundar.forEach((h, n) => { if (h.y < this.y - s.hiss! && Math.hypot(h.x - this.x, h.z - this.z) < s.r + 0.2) mal = Math.max(mal, h.y + v.typer[n].kropp.hojd + s.hiss! + I.huvud); });
    const y = this.y;
    this.y += klam((mal - this.y) * 5, -4.6, s.hiss ? 3.4 : 3) * DT;
    this.vy = (this.y - y) / DT;
    this.x += (s.x + vagg - this.x) * Math.min(1, DT * (this.halls ? 7 : 2));
  }
  private fjadra(x: number, z: number, k: number) {
    this.vx += (x - this.x) * k * DT;
    this.vz += (z - this.z) * k * DT;
  }
  private broms(k: number) {
    const f = Math.exp(-k * DT);
    this.vx *= f;
    this.vz *= f;
  }
}
