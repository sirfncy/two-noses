import * as THREE from 'three';
import type { Kontorsregler } from '../../regler/kontoret';
import type { Handelse } from '../../regler/varld';
import { ihop, malat, sak, utanSkugga } from '../former';
import type { Bilden } from '../kapitelvy';
import { Ring, tassmarke, type Tryck, type Vem } from '../ringar';
import { Handlingsknapp } from '../symbol';
import type { Pensel, Varldsvy } from '../varldsvy';
import type { Vy } from '../vy';
import type { G } from './form';
import { klippt } from './klipp';

/** Det som varje del av kontorets bild får: vyn, penseln, reglernas läge och hundarna. */
export interface Scen { vy: Varldsvy; pensel: Pensel; k: Kontorsregler; liten: 0 | 1; stor: 0 | 1 }
/** Det en del kan göra varje bild, när hundarna står på plats, och när något händer. */
export interface Del {
  rita?(bild: Bilden, t: number, dt: number): void;
  /** Körs sist, när hundarna står precis där de ritas. Här läggs det som sitter fast i dem. */
  efter?(bild: Bilden, t: number, dt: number): void;
  handelse?(vy: Vy, h: Handelse): void;
}
export const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** 0 före a, 1 efter b, mjukt däremellan. */
export const mjuk = (t: number, a = 0, b = 1) => { const f = klam((t - a) / (b - a)); return f * f * (3 - 2 * f); };
export const blanda = (a: number, b: number, t: number) => a + (b - a) * t;
export const mot = (nu: number, mal: number, fart: number, dt: number) => nu + (mal - nu) * Math.min(1, dt * fart);
/** Skjuter över lite och kommer tillbaka, som något som fjädrar. */
export const fjader = (t: number, studs = 1.7) => { const q = klam(t) - 1; return 1 + (studs + 1) * q * q * q + studs * q * q; };
/** Något som växer fram ur ingenting: mjukt i början och lite för stort på slutet. För `raknar`, så att det aldrig står framme i en enda bild. */
export const vaxer = (t: number) => mjuk(t) * (1 + 0.16 * Math.sin(klam(t) * Math.PI));
/** Räknar jämnt mot 1 medan `pa`, och mot 0 annars. `upp` och `ner` är hur många sekunder hela vägen tar. */
export const raknar = (nu: number, pa: boolean, dt: number, upp: number, ner = upp) => klam(nu + (pa ? dt / upp : -dt / ner));
/** En liten studs efter ett slag: 1 direkt och sedan svängande ner till 0. */
export const darr = (sedan: number, fart = 22, ut = 5) => (sedan < 0 ? 0 : Math.exp(-sedan * ut) * Math.cos(sedan * fart));

/** En rörlig sak på sin plats. `d` är hur långt den når längs banan, så att den ritas även när mitten är utanför bilden. */
export function lagg(vy: Varldsvy, del: G | G[], x: number, y: number, z: number, o: { kant?: number; d?: number; skugga?: boolean; material?: THREE.Material } = {}): THREE.Group {
  const g = sak(Array.isArray(del) ? ihop(del) : del, o.kant ?? 0.05, o.material);
  if (o.skugga === false) utanSkugga(g);
  g.position.set(x, y, z);
  vy.rot.add(g);
  vy.bitar.push({ g, z, d: o.d, klipp: klippt(g.children[0] as THREE.Mesh, z, o.d ?? 3) });
  return g;
}
/** Bara när det här stycket av kontoret är i närheten. Allt som rör sig räknas annars ut hela tiden, även när det är långt borta. */
export const nara = (vy: Varldsvy, z0: number, z1: number, fore = 46, efter = 16) => vy.v.hundar.some((h) => h.z < z0 + fore && h.z > z1 - efter);

/** En tass på golvet som säger: ställ dig här. Den växer fram och försvinner mjukt. */
export class Tassplats {
  readonly g = new THREE.Group();
  private m;
  private ring;
  private syns = 0;
  /** Där den syns just nu. */
  private har = new THREE.Vector3();
  private flytt = new THREE.Vector3();
  constructor(vy: Varldsvy, vem: Vem, x: number, y: number, z: number, hur: Tryck | null = null, r = 0.92, s = 1.3, delar = 1) {
    this.m = new THREE.Mesh(tassmarke(vem, s), malat);
    this.m.receiveShadow = true;
    this.g.add(this.m);
    this.ring = hur ? new Ring(r, vem, hur, delar) : null;
    if (this.ring) this.g.add(this.ring.g);
    this.g.position.set(x, y + 0.03, z);
    vy.rot.add(this.g);
    // Flyttas den medan man spelar syns den där den är, inte där den byggdes.
    vy.bitar.push({ g: this.g, z, ring: this.m });
  }
  rita(t: number, dt: number, visa: boolean, framme = false, haller = false, fyllt: number | [number, number] = 0) {
    // Ska den till ett annat ställe bleknar den där den är och kommer fram där i stället. Den hoppar aldrig dit.
    const bort = (this.syns > 0.03 || !!this.ring?.g.visible) && this.g.position.distanceTo(this.har) > 1;
    if (!bort) this.har.copy(this.g.position);
    this.flytt.copy(this.har).sub(this.g.position).applyQuaternion(this.g.quaternion.clone().invert());
    for (const b of this.g.children) b.position.copy(this.flytt);
    visa &&= !bort;
    this.syns = mot(this.syns, +visa, bort ? 18 : 8, dt);
    this.m.visible = this.syns > 0.03;
    this.m.scale.setScalar(this.syns * (framme ? 1 : 1 + Math.sin(t * 5) * 0.06));
    this.ring?.rita(t, dt, { visa, nara: framme, haller, fyllt });
  }
}
/** Knappen med tassen, svävande över en sak: tryck nu. */
export function knappover(vy: Varldsvy, vem: 'skall' | 'klibb', x: number, y: number, z: number, r = 0.74) {
  const q = new Handlingsknapp(vem, r);
  q.g.position.set(x, y, z);
  vy.rot.add(q.g);
  return q;
}
