import RAPIER from '@dimforge/rapier3d-compat';
import { INST } from '../installningar';
import type { Styrning } from './styrning';

export interface Kropp {
  radie: number;
  hojd: number;
}
export interface HundLage {
  x: number;
  y: number;
  z: number;
  /** Fart i marken, m/s. */
  vx: number;
  vz: number;
  vy: number;
  vinkel: number;
  paMarken: boolean;
  /** Räknare som grafiken kan följa. */
  antalHopp: number;
  antalFormaga: number;
  hallerFormaga: boolean;
}

const { rorelse: R, yta: Y, steg: DT } = INST;
// Hopphöjd och hopplängd bestämmer tillsammans gravitationen och farten uppåt.
/** Luft mellan hunden och marken som Rapier behöver för att räkna stabilt. */
const GLIPA = 0.05;
const luftTid = R.hopplangd / R.fart;
export const GRAVITATION = (8 * R.hopphojd) / luftTid ** 2;
export const HOPPFART = (4 * R.hopphojd) / luftTid;

/** Spelreglerna, helt utan bild. Samma styrning ger alltid samma resultat. */
export class Varld {
  readonly hundar: [HundLage, HundLage];
  stegNr = 0;
  private varld: RAPIER.World;
  private styrning: RAPIER.KinematicCharacterController;
  private inre: { kropp: RAPIER.RigidBody; form: RAPIER.Collider; mitt: number; buffert: number; kant: number; vila: number }[];

  static async skapa(kroppar: [Kropp, Kropp]) {
    await RAPIER.init();
    return new Varld(kroppar);
  }

  private constructor(kroppar: [Kropp, Kropp]) {
    const v = (this.varld = new RAPIER.World({ x: 0, y: 0, z: 0 }));
    v.timestep = DT;
    const lada = (x: number, y: number, z: number, a: number, b: number, c: number) => v.createCollider(RAPIER.ColliderDesc.cuboid(a, b, c).setTranslation(x, y, z));
    lada(0, -0.5, 0, Y.bredd, 0.5, Y.djup);
    for (const s of [-1, 1]) {
      lada(s * (Y.bredd / 2 + 0.5), 10, 0, 0.5, 11, Y.djup);
      lada(0, 10, s * (Y.djup / 2 + 0.5), Y.bredd, 11, 0.5);
    }
    this.styrning = v.createCharacterController(GLIPA);
    this.styrning.setNormalNudgeFactor(0.001);
    this.styrning.enableAutostep(0.3, 0.2, true);
    this.styrning.enableSnapToGround(0.2);
    this.styrning.setMaxSlopeClimbAngle((50 * Math.PI) / 180);

    const lagen = kroppar.map((_, i): HundLage => ({ x: i ? 2 : -2, y: 0, z: 0, vx: 0, vy: 0, vz: 0, vinkel: 0, paMarken: true, antalHopp: 0, antalFormaga: 0, hallerFormaga: false }));
    this.hundar = lagen as [HundLage, HundLage];
    this.inre = kroppar.map((k, i) => {
      const mitt = k.hojd / 2 + GLIPA;
      const kropp = v.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(lagen[i].x, mitt, 0));
      const form = v.createCollider(RAPIER.ColliderDesc.capsule(Math.max(0.01, k.hojd / 2 - k.radie), k.radie), kropp);
      return { kropp, form, mitt, buffert: 0, kant: 0, vila: 0 };
    });
    v.step();
  }

  /** Ett fast steg på 1/60 sekund. */
  steg(styr: readonly [Styrning, Styrning]) {
    this.stegNr++;
    this.hundar.forEach((h, i) => this.flytta(h, this.inre[i], styr[i]));
    this.varld.step();
  }

  private flytta(h: HundLage, q: (typeof this.inre)[number], s: Styrning) {
    const langd = Math.hypot(s.x, s.z);
    const k = langd > 1 ? 1 / langd : 1;
    const dx = s.x * k * R.fart - h.vx;
    const dz = s.z * k * R.fart - h.vz;
    const d = Math.hypot(dx, dz);
    const f = d > 0 ? Math.min(1, (R.acceleration * DT) / d) : 0;
    h.vx += dx * f;
    h.vz += dz * f;
    if (langd > 0.05) {
      const skillnad = Math.atan2(s.x, s.z) - h.vinkel;
      h.vinkel += Math.atan2(Math.sin(skillnad), Math.cos(skillnad)) * Math.min(1, R.vridfart * DT);
    }

    q.kant = h.paMarken ? R.kantTid : q.kant - DT;
    q.buffert = s.hopp > 0 ? R.hoppBuffert : q.buffert - DT;
    if (q.buffert > 0 && q.kant > 0) {
      h.vy = HOPPFART;
      h.antalHopp++;
      h.paMarken = false;
      q.buffert = q.kant = 0;
    }

    q.vila -= DT;
    if (s.formaga > 0 && q.vila <= 0) {
      h.antalFormaga++;
      q.vila = INST.skallPaus;
    }
    h.hallerFormaga = s.hallerFormaga;

    const uppat = h.vy > 0;
    // Inget tryck nedåt på marken: då tappar Rapier hela steg ibland. Snap-to-ground håller hunden kvar.
    const y = h.paMarken ? 0 : h.vy * DT - (GRAVITATION * DT * DT) / 2;
    this.styrning.computeColliderMovement(q.form, { x: h.vx * DT, y, z: h.vz * DT });
    const m = this.styrning.computedMovement();
    h.paMarken = !uppat && this.styrning.computedGrounded();
    h.vy = h.paMarken ? 0 : h.vy - GRAVITATION * DT;
    const p = q.kropp.translation();
    const n = { x: p.x + m.x, y: p.y + m.y, z: p.z + m.z };
    q.kropp.setNextKinematicTranslation(n);
    h.x = n.x;
    h.y = Math.max(0, n.y - q.mitt);
    h.z = n.z;
  }

  frigor() {
    this.varld.free();
  }
}
