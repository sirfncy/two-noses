import * as THREE from 'three';

/** m/s² som kameran högst ökar farten med. Den som springer i gång märker inget, men byter kameran mål långt bort tar den fart i stället för att rycka till. */
const OKAR = 45;
/** m/s. Flyttar sig målet fortare än så har det hoppat, och då är det inte en fart att följa med i. */
const HOPPAR = 60;

/** Kameran går alltid en bit av vägen mot sitt mål. Byter målet plats blir den biten lång på en gång, och det syns som ett ryck. Här får farten bara öka lite i taget, men bromsa hur fort som helst. */
export class Mjukstart {
  private fart = new THREE.Vector3();
  private vill = new THREE.Vector3();
  /** Där målet var nyss, och hur fort det rör sig. */
  private forr: THREE.Vector3 | null = null;
  private malfart = 0;
  /** Börjar i en fart som den redan har, i m/s. */
  borja(x: number, y: number, z: number) { this.malfart = this.fart.set(x, y, z).length(); this.forr = null; }
  /** Flyttar `plats` en bit mot `mal`. Med `del` 1 hamnar den där direkt. */
  steg(plats: THREE.Vector3, mal: THREE.Vector3, del: number, dt: number) {
    if (del >= 1 || dt <= 0) return this.fart.set(0, 0, 0), (this.forr = null), (this.malfart = 0), dt <= 0 ? plats : plats.copy(mal);
    // Ett mål som rör sig fort och jämnt, som när kameran går runt hundarna i lavinen, måste den hinna med. Annars gungar den förbi det fram och tillbaka.
    if (this.forr) { const m = this.forr.distanceTo(mal) / dt; if (m < HOPPAR) this.malfart = m; }
    (this.forr ??= new THREE.Vector3()).copy(mal);
    const vill = this.vill.subVectors(mal, plats).multiplyScalar(del / dt);
    // Står målet still bromsar den redan mjukt av sig själv. Hoppar målet mitt i farten får bromsen inte heller komma på en enda bild.
    const langd = this.fart.length(), okar = vill.length() > langd, hogst = (OKAR + Math.max(okar ? 0 : langd, this.malfart) * (del / dt) * 1.5) * dt, andring = vill.distanceTo(this.fart);
    if (andring > hogst) vill.lerpVectors(this.fart, vill, hogst / andring);
    return plats.addScaledVector(this.fart.copy(vill), dt);
  }
}

/** Ett märke eller en ring som flyttas mellan olika ställen. Det bleknar där det är och kommer fram på det nya stället, som knappen och pilen gör, i stället för att hoppa dit. */
export class Flytt {
  /** Hur mycket det syns, från 0 till 1. */
  syns = 0;
  /** Där det är just nu. */
  readonly har = new THREE.Vector3();
  /** Hur fort det bleknar när det ska flytta. En `Ring` tonar själv med farten 9. */
  constructor(private fort = 18) {}
  /** Svarar om det ska synas där det är nu. */
  steg(dt: number, visa: boolean, mal: { x: number; y: number; z: number }) {
    const { har } = this, bort = this.syns > 0.04 && Math.hypot(mal.x - har.x, mal.y - har.y, mal.z - har.z) > 1, fram = visa && !bort;
    if (!bort) har.set(mal.x, mal.y, mal.z);
    this.syns += (+fram - this.syns) * Math.min(1, dt * (bort ? this.fort : 9));
    return fram;
  }
}
