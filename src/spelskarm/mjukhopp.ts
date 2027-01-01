import * as THREE from 'three';
import type { Hund } from './hund';

/** Så långt måste hunden ha flyttats i en enda bild för att det ska räknas, så långt får det högst vara, och så lång tid tar det i stället. */
const klam = (x: number) => Math.max(0, Math.min(1, x)), MINST = 0.4, MEST = 3.2, TID = 0.2;
/** Så mycket måste den ha vridits i en enda bild, som när den ställs på fötter igen. */
const VRIDS = 1;

/** Reglerna flyttar ibland en hund i ett enda steg, som när suget tar tag i den eller när den rycks loss ur en hög. I bild glider den dit i stället. */
export class Mjukhopp {
  private sist = [new THREE.Vector3(), new THREE.Vector3()];
  private skillnad = [new THREE.Vector3(), new THREE.Vector3()];
  private vand = [new THREE.Quaternion(), new THREE.Quaternion()];
  private vridet = [new THREE.Quaternion(), new THREE.Quaternion()];
  private kvar = [0, 0];
  private nyss = [false, false];
  private forut = [99, 99];
  private forvred = [9, 9];
  private q = new THREE.Quaternion();
  /** Körs sist i varje bild, när allt annat har ställt hundarna där de ska vara. */
  rita(hundar: readonly Hund[], dt: number) {
    hundar.forEach((h, i) => {
      const g = h.f.g.position, vrid = h.f.g.quaternion, steg = g.distanceTo(this.sist[i]), vred = vrid.angleTo(this.vand[i]);
      // Den som bara har fart på sig flyttar sig ungefär lika långt i varje bild.
      const nyss = this.nyss[i];
      this.nyss[i] = false;
      if ((steg > MINST && steg < MEST && steg > this.forut[i] * 2 + Math.min(0.3, 15 * dt)) || (steg < MEST && vred > VRIDS && vred > this.forvred[i] * 3)) {
        const f = this.andel(i);
        this.skillnad[i].multiplyScalar(f).add(this.sist[i]).sub(g);
        this.vridet[i].slerp(this.q.identity(), 1 - f).multiply(this.vand[i]).multiply(this.q.copy(vrid).invert());
        this.kvar[i] = TID;
        this.nyss[i] = true;
      }
      // Ibland flyttas den två steg i rad. Då jämförs också det andra med farten den hade innan.
      if (!this.nyss[i] || nyss) this.forut[i] = steg;
      this.forvred[i] = vred;
      this.sist[i].copy(g);
      this.vand[i].copy(vrid);
      if (this.kvar[i] <= 0) return;
      this.kvar[i] -= dt;
      const f = this.andel(i);
      g.addScaledVector(this.skillnad[i], f);
      vrid.premultiply(this.q.identity().slerp(this.vridet[i], f));
    });
  }
  private andel(i: number) { const f = klam(this.kvar[i] / TID); return f * f * (3 - 2 * f); }
}
