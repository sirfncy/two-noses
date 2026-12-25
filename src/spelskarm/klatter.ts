import * as THREE from 'three';
import type { figur } from './hund';

/**
 * Så klättrar en hund: magen intill barken, tassarna runt stammen och ett tag i taget. En tass som har greppat sitter kvar på sin plats medan
 * kroppen drar sig förbi den, och kroppen kommer upp i små ryck. När den vilar tittar den ner över axeln på sin vän.
 */
const P2 = Math.PI * 2, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (t: number) => t * t * (3 - 2 * t);
/** Så långt klättrar den på ett varv med benen, i meter, och så stor del av varvet sitter en tass fast. */
const VARV = 0.86, SITTER = 0.62;
/** Så mycket närmare barken är magen än när hunden står, som mest, och så långt ut åt sidan och framåt tassarna tar tag. Allt i meter för den stora hunden. */
const NARA = 0.25, TASS = { fram: { ut: 0.54, fram: 0.33 }, bak: { ut: 0.5, fram: -0.1 } };
const Y = new THREE.Vector3(0, 1, 0);

export class Klatter {
  /** Hur många varv benen har gått. */
  private varv = 0;
  /** Åt vilket håll den tar sig: framåt längs kroppen och åt sidan. */
  private fram = 1;
  private sida = 0;
  private fart = 0;
  private vila = 0;
  private blick = 0;
  private pa = false;
  private satt = [true, true, true, true];
  private forr = new THREE.Vector3();
  /** En tass tar tag i barken här. */
  tag: ((plats: THREE.Vector3, fram: boolean) => void) | null = null;

  /**
   * w är hur mycket den klättrar, från 0 till 1, och famn radien på det den håller om. Utan radie är det en plan vägg.
   * Kroppen måste redan stå där den ska, med nosen uppåt. mot är det den tittar på när den vilar.
   */
  rita(f: ReturnType<typeof figur>, w: number, famn: number | undefined, storlek: number, mot: readonly [number, number, number] | null, t: number, dt: number) {
    const { g } = f, inre = g.children[0], s = inre.scale.x;
    if (w <= 0) {
      if (this.pa) for (const { m } of f.ben) (m.scale.y = 1), (m.position.z = m.userData.z ?? m.position.z);
      this.pa = false;
      return;
    }
    const X = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion), F = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion), IN = new THREE.Vector3(0, -1, 0).applyQuaternion(g.quaternion);
    if (!this.pa) (this.pa = true), this.forr.copy(g.position), (this.vila = 0);
    // Magen trycks mot barken men aldrig in i den.
    const nara = Math.min(NARA * storlek, (f.kropp.userData.mage as number) * s + 0.02);
    // ---------- Hur långt har den tagit sig sedan förra bilden? ----------
    const gick = g.position.clone().sub(this.forr), upp = gick.dot(F), ut = gick.dot(X), d = Math.hypot(upp, ut), hopp = d > 0.6;
    this.forr.copy(g.position);
    if (!hopp && w > 0.6) this.varv += (d / VARV) * (upp < -0.7 * d ? -1 : 1);
    this.fart += ((hopp ? 0 : d / Math.max(dt, 1e-3)) - this.fart) * Math.min(1, dt * 12);
    const ror = klam(this.fart / 0.7), k = Math.min(1, dt * 9);
    if (d > 1e-3 && !hopp) (this.fram += (Math.abs(upp) / d - this.fram) * k), (this.sida += (ut / d - this.sida) * k);
    this.vila = ror > 0.15 ? 0 : this.vila + dt;
    // ---------- Kroppen: ett ryck för varje tag, axlarna vrider sig efter tassen som sträcker sig ----------
    const v = this.varv * P2, ryck = -(VARV / 2 / P2) * 0.85 * Math.sin(v * 2 + 1.1) * ror + Math.sin(t * 2.3) * 0.012 * (1 - ror), svang = Math.sin(v + 0.4) * ror, luta = Math.atan2(this.sida, Math.max(0.25, this.fram)) * 0.85;
    g.position.addScaledVector(IN, nara * w).addScaledVector(F, ryck * w).addScaledVector(X, svang * 0.035 * w);
    g.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(Y, luta * w));
    const till = (o: { x: number; y: number; z: number }, x: number, y: number, z: number, a = w) => ((o.x += (x - o.x) * a), (o.y += (y - o.y) * a), (o.z += (z - o.z) * a));
    till(f.kropp.rotation, -0.07, svang * 0.2, -svang * 0.13);
    // ---------- Huvudet: uppåt mot nästa tag, eller ner över axeln på vännen ----------
    const lokal = mot && new THREE.Vector3(...mot).sub(g.position).applyQuaternion(g.quaternion.clone().invert()), hall = lokal && lokal.x < 0 ? -1 : 1, ner = this.vila > 0.5 && !!lokal && lokal.z < 0.2 && Math.sin(t * 0.8) > -0.5;
    this.blick += ((ner ? hall : 0) - this.blick) * Math.min(1, dt * 5);
    till(f.huvud.rotation, -0.26 - Math.abs(this.blick) * 0.2 + Math.sin(v * 2) * 0.06 * ror, this.blick * 1.15 - svang * 0.22, this.blick * -0.25 - svang * 0.08);
    // Öronen och svansen hänger neråt, och ner är nu bakåt.
    f.oron.forEach(({ m, sida }, i) => till(m.rotation, -0.85 + Math.sin(v * 2 + i) * 0.12 * ror, 0, sida * (0.1 + Math.abs(svang) * 0.1), w * 0.85));
    till(f.svans.rotation, -1.05 + Math.sin(v * 2) * 0.1 * ror, -svang * 0.5 + Math.sin(t * 2.1) * 0.24 * (1 - ror), 0);
    // ---------- Benen: varje tass räknas ut var för sig ----------
    f.ben.forEach(({ m, fram, sida }, nr) => {
      const T = fram > 0 ? TASS.fram : TASS.bak, hoft = (m.userData.y ??= m.position.y) as number, langd = hoft + 0.02;
      // Vänster fram och höger bak går ihop, men baktassen är lite efter.
      const u = this.varv + (sida * fram > 0 ? 0 : 0.5) - (fram > 0 ? 0 : 0.08), fas = u - Math.floor(u), sitter = fas < SITTER, L = SITTER * VARV, q = sitter ? 0.5 - fas / SITTER : mjuk((fas - SITTER) / (1 - SITTER)) - 0.5;
      const lyft = sitter ? 0 : Math.sin(((fas - SITTER) / (1 - SITTER)) * Math.PI) * 0.12 * ror, langs = q * L * this.fram - ryck, tvars = q * L * this.sida;
      const bredd = Math.min(T.ut * storlek, famn ? famn * 0.96 : Infinity) + sida * tvars, djup = famn && famn > bredd ? famn - Math.sqrt(famn * famn - bredd * bredd) : famn ? famn : 0;
      // Bogen följer med när tassen sträcker sig, så att benet inte behöver bli så långt.
      const z0 = (m.userData.z ??= m.position.z) as number, langt = (T.fram * storlek + langs) / s, bog = langt * 0.34;
      m.position.z = z0 + bog * w;
      const x = (sida * bredd) / s - m.position.x, y = (nara - djup + lyft) / s - hoft, z = langt - bog, l = Math.hypot(x, y, z) || 1;
      till(m.rotation, Math.atan2(-z, -y), 0, Math.asin(klam(x / l, -1, 1)));
      m.scale.y = 1 + (klam(l / langd, 0.75, 1.6) - 1) * w;
      if (sitter && !this.satt[nr] && w > 0.8 && ror > 0.2) this.tag?.(g.position.clone().addScaledVector(X, sida * bredd).addScaledVector(IN, djup).addScaledVector(F, T.fram * storlek + q * L), fram > 0);
      this.satt[nr] = sitter;
    });
  }
}
