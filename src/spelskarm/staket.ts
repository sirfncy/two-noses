import * as THREE from 'three';
import { boll, farga, ihop, lada, malat, pa, sak, slump } from './former';

type G = THREE.BufferGeometry;
/** Planket mellan trädgården och åkern. Hålet är så brett och högt att båda hundarna får plats sida vid sida. */
export const STAKET = { h: 6.4, b: 1.86, hal: { b: 1.5 * 1.86, h: 3 } };
const FARG = ['#d9c49a', '#cfb888', '#e2cfa6'], REGEL = '#a98452', NERE = 2.05, UPPE = STAKET.h - 1;
const hojd = (i: number) => STAKET.h + slump(i, 1) * 0.5;
const farg = (i: number) => (x: number, y: number) => (Math.sin(x * 9 + Math.sin(y * 1.1 + i) * 1.6) > 0.86 ? '#b69a68' : FARG[((i % 3) + 3) % 3]);
const planka = (i: number) => pa(lada(STAKET.b - 0.07, hojd(i), 0.26, farg(i), 0.08), i * STAKET.b, hojd(i) / 2 - 0.05, 0);
const spik = (i: number, y: number) => pa(boll(0.08, '#6b5a50', 8), i * STAKET.b, y, 0.38);
const regel = (x0: number, x1: number, y: number) => pa(lada(x1 - x0, 0.42, 0.22, REGEL, 0.06), (x0 + x1) / 2, y, 0.24);

/** Hela planket, som det ser ut från trädgården. n är antalet plankor åt varje håll. */
export function heltStaket(n: number, kant = 0.045) {
  const nr = Array.from({ length: n * 2 + 1 }, (_, i) => i - n), B = (n + 0.5) * STAKET.b;
  return sak(ihop([...nr.map(planka), ...nr.flatMap((i) => [spik(i, NERE), spik(i, UPPE)]), regel(-B, B, NERE), regel(-B, B, UPPE)]), kant);
}

/** En bit som flyger iväg, faller och lägger sig platt på marken. */
interface Bit { g: THREE.Object3D; hem: THREE.Vector3; v: THREE.Vector3; snurr: THREE.Vector3; ligg: THREE.Quaternion; nere: boolean }

/**
 * Samma plank, men de tre plankorna i mitten går att slå sönder: först hela, sedan spruckna och till sist i bitar över åkern.
 * Det ligger längs z = 0, med trädgården åt +z.
 */
export class Staket {
  readonly g = new THREE.Group();
  /** Det som står kvar när hålet är öppet. */
  readonly kvar: THREE.Group;
  private helt: THREE.Group;
  private sprucket = new THREE.Group();
  private bitar: Bit[] = [];
  private stickor = new THREE.InstancedMesh(farga(new THREE.BoxGeometry(0.08, 0.5, 0.07), '#f0dcae'), malat, 22);
  private stickor3 = Array.from({ length: 22 }, () => new THREE.Object3D());
  private stot = 9;
  lage: 'helt' | 'sprucket' | 'oppet' = 'helt';

  constructor(n: number) {
    const B = (n + 0.5) * STAKET.b, H = STAKET.hal.b, nr = Array.from({ length: n * 2 + 1 }, (_, i) => i - n).filter((i) => Math.abs(i) > 1), mitt = [-1, 0, 1], halv = (STAKET.b - 0.07) / 2;
    // Brotten är taggiga och passar ihop, så att bitarna ser hela ut tills de flyger.
    const brott = (i: number, niva: number) => Array.from({ length: 7 }, (_, k) => new THREE.Vector2(-halv + (k / 6) * halv * 2, [0, 1.35, STAKET.hal.h][niva] + (niva ? (k % 2 ? 0.17 : -0.17) + (slump(k + niva * 7, i + 5) - 0.5) * 0.3 : -0.05)));
    const skiva = (under: THREE.Vector2[], over: THREE.Vector2[], i: number) => farga(new THREE.ExtrudeGeometry(new THREE.Shape([...under, ...[...over].reverse()]), { depth: 0.26, bevelEnabled: false }).translate(0, 0, -0.13), farg(i));
    const stumpar = mitt.map((i) => skiva(brott(i, 2), [new THREE.Vector2(-halv, hojd(i) - 0.1), new THREE.Vector2(halv, hojd(i) - 0.1)], i).translate(i * STAKET.b, 0, 0));
    this.kvar = sak(ihop([...nr.map(planka), ...nr.flatMap((i) => [spik(i, NERE), spik(i, UPPE)]), regel(-B, B, UPPE), regel(-B, -H, NERE), regel(H, B, NERE)]), 0.045);
    this.helt = sak(ihop([...mitt.map(planka), ...mitt.flatMap((i) => [spik(i, NERE), spik(i, UPPE)]), regel(-H, H, NERE)]), 0.045);
    this.sprucket.add(sak(ihop([...stumpar, ...mitt.map((i) => spik(i, UPPE))]), 0.045));
    const bit = (g: G, x: number, y: number, z: number, i: number) => {
      const o = sak(g.translate(-x, -y, -z), 0.04), s = Math.sign(x) || (i % 2 ? 1 : -1);
      const ligg = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, slump(i, 4) * 5));
      // Ut åt sidorna, så att det är fritt i mitten där hundarna kommer.
      this.bitar.push({ g: o, hem: new THREE.Vector3(x, y, z), v: new THREE.Vector3(s * (2.7 + slump(i, 1) * 2.2 + (Math.abs(x) < 1 ? 2.2 : 0)), 2.6 + slump(i, 2) * 2.6, -3.6 - slump(i, 3) * 3), snurr: new THREE.Vector3((slump(i, 5) - 0.7) * 9, (slump(i, 6) - 0.5) * 6, (slump(i, 7) - 0.5) * 8), ligg, nere: false });
      this.sprucket.add(o);
    };
    mitt.forEach((i) => [0, 1].forEach((n2) => bit(skiva(brott(i, n2), brott(i, n2 + 1), i).translate(i * STAKET.b, 0, 0), i * STAKET.b, n2 ? 2.15 : 0.65, 0, (i + 1) * 2 + n2)));
    for (const s of [-1, 1]) bit(regel(s < 0 ? -H : 0, s < 0 ? 0 : H, NERE), (s * H) / 2, NERE, 0.24, 7 + s);
    this.stickor.frustumCulled = false;
    this.stickor3.forEach((o, i) => {
      const s = i % 2 ? 1 : -1;
      this.bitar.push({ g: o, hem: new THREE.Vector3((slump(i, 11) - 0.5) * H * 1.8, 0.4 + slump(i, 12) * 2.2, -0.1), v: new THREE.Vector3(s * (0.8 + slump(i, 13) * 4.4), 2 + slump(i, 14) * 4.4, -2.5 - slump(i, 15) * 5), snurr: new THREE.Vector3(slump(i, 16) * 18 - 9, slump(i, 17) * 18 - 9, slump(i, 18) * 18 - 9), ligg: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, slump(i, 19) * 6)), nere: false });
    });
    this.sprucket.visible = this.stickor.visible = false;
    this.bitar.forEach((q) => q.g.position.copy(q.hem));
    this.g.add(this.kvar, this.helt, this.sprucket, this.stickor);
  }

  /** Första smällen: plankorna spricker men håller. */
  small() {
    this.lage = 'sprucket';
    this.helt.visible = false;
    this.sprucket.visible = true;
    this.stot = 0;
    this.bitar.forEach((q, i) => {
      q.g.position.copy(q.hem).add(new THREE.Vector3((slump(i, 21) - 0.5) * 0.05, 0, -0.04 - slump(i, 22) * 0.12));
      q.g.rotation.set((slump(i, 23) - 0.5) * 0.1, 0, (slump(i, 24) - 0.5) * 0.07);
    });
  }
  /** Andra smällen: allt flyger. */
  brak() {
    if (this.lage === 'helt') this.small();
    this.lage = 'oppet';
    this.stot = 0;
    this.stickor.visible = true;
  }
  steg(dt: number) {
    this.stot += dt;
    const skak = Math.exp(-this.stot * 6) * Math.cos(this.stot * 34);
    this.sprucket.rotation.x = this.lage === 'sprucket' ? -0.05 * skak : 0;
    this.kvar.rotation.x = -0.012 * skak;
    if (this.lage !== 'oppet') return;
    for (let rest = Math.min(dt, 0.1); rest > 0; rest -= 1 / 60) {
      const h = Math.min(rest, 1 / 60);
      for (const q of this.bitar) {
        const { g, v } = q;
        if (q.nere) {
          v.multiplyScalar(Math.max(0, 1 - h * 7));
          g.position.addScaledVector(v, h);
          g.position.y += (0.12 - g.position.y) * Math.min(1, h * 14);
          g.quaternion.slerp(q.ligg, Math.min(1, h * 13));
          continue;
        }
        v.y -= 15 * h;
        g.position.addScaledVector(v, h);
        g.rotation.set(g.rotation.x + q.snurr.x * h, g.rotation.y + q.snurr.y * h, g.rotation.z + q.snurr.z * h);
        if (g.position.y < 0.45 && v.y < 0) (q.nere = true), (v.y = 0);
      }
    }
    this.stickor3.forEach((o, i) => (o.updateMatrix(), this.stickor.setMatrixAt(i, o.matrix)));
    this.stickor.instanceMatrix.needsUpdate = true;
  }
}
