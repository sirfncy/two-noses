import * as THREE from 'three';
import type { Karaktar } from '../karaktarer';
import { Slang } from './slang';

/** `BYTER` är hur långt ut den långa svansen är när den vanliga göms. Den växer ut ur den, så att svansen aldrig byts i en enda bild. */
const N = 54, TIPP = 15, BYTER = 0.2;
/** Det svansen håller i: en punkt mitt i saken, hur tjock den är där och hur långt ut den ljusa tofsen ska sticka fram. over är en kant som den ligger över på vägen dit, vand snor den åt andra hållet, och mjukt är för den som når långt: då börjar och slutar den sakta. */
export interface Grepp { p: readonly [number, number, number]; r: number; ut: number; over?: readonly [number, number, number] | null; vand?: boolean; mjukt?: boolean }

/**
 * Svansen när den håller i något. Den växer ut som ett rep, snor sig runt saken och rycks tillbaka när hunden släpper.
 * Allt räknas i världens mått, så att den räcker precis fram var hunden än står.
 */
export class Langsvans {
  private slang: Slang;
  private grepp: Grepp | null = null;
  private tid = 0;
  /** 0 = den vanliga svansen, 1 = hela vägen fram och runt. */
  private ut = 0;

  constructor(k: Karaktar) {
    const bas = new THREE.Color(k.figur.svans.farg), tipp = new THREE.Color(k.figur.svans.tipp);
    // Gränsen mot den ljusa tofsen är lite ojämn, som päls.
    this.slang = new Slang(N, 9, (i, j) => (i > N - TIPP + 1 + ((j * 5) % 3) ? tipp : bas));
    this.g.visible = false;
  }
  get g() { return this.slang.g; }

  /** Vägen från rumpan till saken och runt den. */
  private vag(bas: THREE.Vector3, ur: THREE.Vector3, { p: [cx, cy, cz], r, ut, over, vand }: Grepp, t: number) {
    const kant = over && new THREE.Vector3(...over), dx = (kant ?? bas).x - cx, dz = (kant ?? bas).z - cz, D = Math.max(r + 0.25, Math.hypot(dx, dz)), R = r + 0.07, hall = vand ? -1 : 1, start = Math.atan2(dz, dx) + Math.acos(R / D) * hall;
    const runt = (v: number, R_: number, y: number) => new THREE.Vector3(cx + Math.cos(v) * R_, y, cz + Math.sin(v) * R_), nar = runt(start, R, cy - 0.08);
    const drag = new THREE.Vector3(-Math.sin(start) * hall, 0, Math.cos(start) * hall), l = bas.distanceTo(nar), punkter: THREE.Vector3[] = [];
    const rygg = bas.clone().addScaledVector(ur, Math.min(0.7, l * 0.4)), sist = nar.clone().addScaledVector(drag, -Math.min(0.9, l * 0.4));
    const kurva = kant ? new THREE.CatmullRomCurve3([bas, rygg, kant, sist, nar], false, 'centripetal') : new THREE.CubicBezierCurve3(bas, rygg, sist, nar);
    for (let i = 0; i <= 26; i++) {
      const q = i / 26, x = kurva.getPoint(q);
      // Den är spänd och darrar lite när hunden drar.
      x.y += Math.sin(q * Math.PI) * (Math.sin(t * 21) * 0.02 - 0.05);
      punkter.push(x);
    }
    // Drygt ett varv runt. Tofsen slutar alltid framför saken, mot kameran, så att greppet syns.
    const varv = (2 * Math.PI + ((((Math.PI / 2 - start) * hall) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * hall;
    for (let i = 1; i <= 40; i++) {
      const q = i / 40, k = Math.max(0, (q - 0.74) / 0.26), slapp = k * k * (3 - 2 * k);
      punkter.push(runt(start + q * varv, R + slapp * (ut - R), cy - 0.08 + q * 0.2 + slapp * 0.42));
    }
    return punkter;
  }

  /** bas är svansens fäste och ur riktningen ut från rumpan. Sant så länge den långa svansen har tagit över och den vanliga ska vara gömd. */
  rita(bas: THREE.Vector3, ur: THREE.Vector3, grepp: Grepp | null, t: number, dt: number) {
    if (grepp) (this.grepp = grepp), (this.tid += dt);
    else this.tid = 0;
    // Hunden hinner vända sig om innan svansen skjuter iväg.
    this.ut = grepp ? Math.min(1, this.ut + (this.tid > 0.1 ? dt / 0.3 : 0)) : Math.max(0, this.ut - dt / 0.2);
    this.g.visible = this.ut > 0;
    if (!this.ut || !this.grepp) return false;
    const vag = this.vag(bas, ur, this.grepp, t), langd = [0], k = N - TIPP;
    for (let i = 1; i < vag.length; i++) langd.push(langd[i - 1] + vag[i].distanceTo(vag[i - 1]));
    const f = this.grepp.mjukt ? this.ut * this.ut * (3 - 2 * this.ut) : 1 - (1 - this.ut) ** 2.2, L = 0.42 * Math.min(1, this.ut / BYTER) + (langd.at(-1)! - 0.42) * f, tofs = Math.min(0.5, L * 0.55);
    const punkt = (s: number) => {
      let n = 1;
      while (n < vag.length - 1 && langd[n] < s) n++;
      return new THREE.Vector3().lerpVectors(vag[n - 1], vag[n], Math.max(0, Math.min(1, (s - langd[n - 1]) / (langd[n] - langd[n - 1] || 1))));
    };
    const mitt = Array.from({ length: N }, (_, i) => punkt(i < k ? ((L - tofs) * i) / k : L - tofs + (tofs * (i - k)) / (TIPP - 1)));
    this.slang.satt(mitt, (i) => {
      const q = (i - k) / (TIPP - 1);
      return q < 0 ? 0.088 - 0.022 * Math.sin((i / k) * Math.PI) : (0.088 + 0.05 * Math.sin(Math.min(1, q * 1.15) * Math.PI)) * Math.sqrt(Math.max(0.012, 1 - q ** 4));
    });
    return this.ut >= BYTER;
  }
  /** Hur stor den vanliga svansen är medan den långa växer ut ur den. */
  get kort() { return 1 - 0.75 * Math.min(1, this.ut / BYTER); }
}
