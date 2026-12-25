import * as THREE from 'three';

/** m/s² som kameran högst ökar farten med. Den som springer i gång märker inget, men byter kameran mål långt bort tar den fart i stället för att rycka till. */
const OKAR = 45;

/** Kameran går alltid en bit av vägen mot sitt mål. Byter målet plats blir den biten lång på en gång, och det syns som ett ryck. Här får farten bara öka lite i taget, men bromsa hur fort som helst. */
export class Mjukstart {
  private fart = new THREE.Vector3();
  private vill = new THREE.Vector3();
  /** Flyttar `plats` en bit mot `mal`. Med `del` 1 hamnar den där direkt. */
  steg(plats: THREE.Vector3, mal: THREE.Vector3, del: number, dt: number) {
    if (del >= 1 || dt <= 0) return this.fart.set(0, 0, 0), dt <= 0 ? plats : plats.copy(mal);
    const vill = this.vill.subVectors(mal, plats).multiplyScalar(del / dt);
    if (vill.length() > this.fart.length()) {
      const okning = vill.distanceTo(this.fart);
      if (okning > OKAR * dt) vill.lerpVectors(this.fart, vill, (OKAR * dt) / okning);
    }
    return plats.addScaledVector(this.fart.copy(vill), dt);
  }
}
