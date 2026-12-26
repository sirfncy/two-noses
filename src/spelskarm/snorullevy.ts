import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import { klumpfarg, KONTUR, SNO } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { paSno } from './fjalltecken';
import { kontur, slump } from './former';
import { klotfalt, mala, nat } from './mjuk';
import { Visare } from './pilar';
import { snohog } from './stoppvy';
import type { Varldsvy } from './varldsvy';

const V3 = THREE.Vector3, P = Math.PI;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mot = (a: number, b: number, f: number) => a + (b - a) * f;
const toning = (g: THREE.BufferGeometry, hur: (x: number, y: number, z: number) => number) => { const ljus = new THREE.Color('#ffffff'), mork = new THREE.Color(SNO.mellan); return mala(g, (x, y, z) => `#${mork.clone().lerp(ljus, klam(hur(x, y, z))).getHexString()}`); };

/** En bit av vallen: hårdpackad snö i lager som har pressats ihop, bredare än den är djup och en enhet hög. Bitarna ligger om lott och går in i varandra. */
const vallbit = () => toning(nat(klotfalt([
  [[-0.75, 0.12, -0.05], [0.7, 0.1, 0.1], 0.62, 0.66, 0.24], [[-0.5, 0.44, 0.12], [0.62, 0.5, -0.1], 0.5, 0.46, 0.16], [[-0.62, 0.74, -0.06], [0.2, 0.8, 0.08], 0.32, 0.36, 0.14], [[0.55, 0.2, 0.46], [0.1, 0.16, 0.52], 0.36, 0.3, 0.14], [[-0.7, 0.3, -0.42], [-0.3, 0.26, -0.5], 0.34, 0.3, 0.14],
]), [[-1.5, -0.3, -1.1], [1.5, 1.4, 1.1]], 0.18), (x, y, z) => 0.2 + y * 0.75 + Math.sin(x * 5 + y * 13 + z * 4) * 0.16);
/** Bollen: rund men knölig, med fördjupningar så att det syns att den rullar. */
const bollform = () => toning(nat((x, y, z) => Math.hypot(x, y, z) - 1 + 0.05 * Math.sin(x * 5.2 + 1) * Math.sin(y * 4.7) + 0.045 * Math.sin(z * 6.1 + x * 3), [[-1.25, -1.25, -1.25], [1.25, 1.25, 1.25]], 0.12), (x, y, z) => 0.62 + 0.55 * Math.sin(x * 4.3 + 1.7) * Math.sin(y * 3.9 + z * 3.1));

/** Vallen tvärs över platån, de lösa högarna i backen och bollen som den stora rullar ihop sig i. */
export class Snorullevy {
  private vall: Narflock;
  private hogar: Narflock;
  private boll = new THREE.Group();
  private ihop;
  private putta;
  private pil = new Visare('klibb');
  private syns = 0;
  private sida = 0;
  private stor = 1;
  private var: number[];
  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number, private klumpar: Klumpar, private rok: Snorok) {
    const q = this.q, [x, y, z] = q.d.topp, g = bollform(), m = new THREE.Mesh(g, klumpfarg);
    this.vall = new Narflock(vy, [{ g: vallbit(), kant: 0.045, material: klumpfarg }], q.bitar.length);
    this.hogar = new Narflock(vy, [{ g: snohog(), kant: 0.035, material: klumpfarg }], q.d.hogar.length);
    this.var = q.d.hogar.map(() => 1);
    m.castShadow = m.receiveShadow = true;
    this.boll.add(m, new THREE.Mesh(g, kontur(0.045, KONTUR)));
    this.boll.visible = false;
    vy.rot.add(this.boll, this.pil.g);
    this.ihop = paSno(vy.ring(1.05, 'klibb', 'klick', x, y + 0.05, z));
    this.putta = paSno(vy.ring(0.95, 'skall', 'klick', x, y + 0.05, z + 1.35));
  }
  private get q() { return (this.vy.v.egna as Fjallet).rulle; }

  handelse(h: Handelse) {
    const { rok, klumpar } = this, r = this.q.r;
    const runt = (n: number, u: number, fart: number, s: number, liv: number) => { for (let k = 0; k < n; k++) { const v = (k / n) * 2 * P + slump(k, 1); rok.puff([h.x + Math.sin(v) * u, h.y + 0.2, h.z + Math.cos(v) * u], [Math.sin(v) * fart, 0.6 + slump(k, 2), Math.cos(v) * fart], s, liv, 0.75, 2.1); } };
    const kasta = (n: number, langt: number, hojd: number, s: number, u: number, fram = 0) => { for (let k = 0; k < n; k++) { const v = slump(k, 5) * 2 * P, l = langt * (0.4 + slump(k, 6) * 0.8), y = h.y + (slump(k, 9) - 0.4) * u, x = h.x + Math.sin(v) * l, z = h.z + Math.cos(v) * l + fram * (0.4 + slump(k, 4)); klumpar.kasta([h.x + Math.sin(v) * u, y, h.z + Math.cos(v) * u * 0.6], [x, this.yta(x, z), z], hojd * (0.5 + slump(k, 7)), 0.5 + slump(k, 8) * 0.4, s * (0.5 + slump(k, 3)), 0, false, undefined, true); } };
    if (h.typ === 'fjall:ihop') runt(12, 0.7, 1, 0.3, 0.8), kasta(8, 1, 0.4, 0.13, 0.5);
    if (h.typ === 'fjall:puttar') runt(8, 0.7, 1.4, 0.24, 0.6);
    if (h.typ === 'fjall:vaxer') runt(12, r * 0.8, 2.2, 0.36, 0.8), kasta(9, 1.8, 0.8, 0.16, 0.6);
    if (h.typ === 'fjall:genom') runt(30, 1.2, 4, 0.62, 1.2), kasta(34, 3.4, 1.7, 0.42, 1.3, -2.4);
    if (h.typ === 'fjall:forliten') runt(18, 0.7, 2.6, 0.4, 0.9), kasta(18, 2.2, 1, 0.24, 0.7, 1.4);
    if (h.typ === 'fjall:urbollen') runt(20, 0.8, 3, 0.45, 1), kasta(20, 2.6, 1.3, 0.34, 0.9);
    if (h.typ === 'fjall:reser') runt(10, 0.6, 1.6, 0.3, 0.7), kasta(10, 1.4, 0.6, 0.2, 0.6);
  }

  rita(t: number, dt: number) {
    const { q, vy } = this, { d } = q, { andel, film } = vy, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), upp = new V3(0, 1, 0), nara = d.vall.fram > Narflock.bak - 4 && vy.v.hundar.some((h) => h.z < -323.5);
    // Nerifrån björnens ö skymmer klippan allt på platån.
    this.vall.borja();
    if (nara) q.bitar.forEach((b, k) => {
      if (b.borta) return;
      const z = (d.vall.fram + d.vall.bak) / 2 + (slump(k, 11) - 0.5) * 0.24;
      this.vall.lagg(z, o.compose(new V3(b.x, this.yta(b.x, z) - 0.06, z), Q.setFromAxisAngle(upp, (slump(k, 14) > 0.5 ? P : 0) + (slump(k, 12) - 0.5) * 0.5), new V3((q.bitar[k - 1]?.borta || q.bitar[k + 1]?.borta ? 0.6 : 0.85) + slump(k, 13) * 0.3, (q.hojd(b) / 1.13) * (0.92 + slump(k, 15) * 0.22), 0.94)));
    });
    this.vall.klar();
    this.hogar.borja();
    if (nara) d.hogar.forEach(([x, z], k) => {
      this.var[k] = klam(this.var[k] + (q.tagna[k] || q.klar ? -dt * 14 : dt * 1.6), 0, 1);
      const s = this.var[k];
      if (s > 0.02) this.hogar.lagg(z, o.compose(new V3(x, this.yta(x, z) - 0.05, z), Q.setFromAxisAngle(upp, k * 2.1), new V3(1.05 * s, 0.95 * s, 1.05 * s)));
    });
    this.hogar.klar();
    // Bollen: den stora ligger ihoprullad i den, och tassar och svans sticker ut.
    const i = vy.v.med('klibb'), med = vy.v.hundar[i].ombord === d.id, f = q.forr;
    this.syns = med ? Math.min(1, this.syns + dt * 5) : Math.max(0, this.syns - dt * 8);
    this.boll.visible = this.syns > 0;
    if (med) {
      // Snön växer ut runt kroppen, i höjd med den från början.
      const R = mot(f.r, q.r, andel), r = R * (1 - 0.85 * (1 - this.syns) ** 2), x = mot(f.x, q.x, andel);
      this.sida += (q.x - f.x) / q.r * (dt * 60);
      this.boll.position.set(x, mot(f.y, q.y, andel) + R * 0.96, mot(f.z, q.z, andel));
      this.boll.scale.setScalar((this.stor = r));
      this.boll.rotation.set(-mot(f.rullat, q.rullat, andel), 0, -this.sida);
      if (q.lage === 'rullar' && Math.random() < dt * 40) this.rok.puff([x + (Math.random() - 0.5) * r, q.y + 0.15, q.z + r * 0.7], [(Math.random() - 0.5) * 2, 0.9, 1.6], 0.24 + r * 0.1, 0.6, 0.6, 2);
    } else {
      this.sida = 0;
      // När den går sönder krymper resten av den ihop bakom snön som yr.
      if (this.syns) this.boll.scale.setScalar(Math.max(0.01, this.stor * this.syns));
    }
    const S = vy.v.hundar[i], L = vy.v.hundar[1 - i], [tx, ty, tz] = d.topp;
    this.ihop.rita(t, dt, { visa: !film && q.lage === 'vantar' && S.z < -333, nara: Math.hypot(S.x - tx, S.z - tz) < 1.6 && Math.abs(S.y - ty) < 1 });
    this.putta.rita(t, dt, { visa: !film && q.lage === 'vickar', nara: Math.hypot(L.x - tx, L.z - tz - 1.35) < 1.5 && Math.abs(L.y - ty) < 1 });
    // Pilen pekar på nästa hög. Den som väntar på krönet ser den första.
    const n = d.hogar.findIndex(([, z], k) => !q.tagna[k] && z < q.z), h = d.hogar[Math.max(0, n)];
    this.pil.g.position.set(h[0], this.yta(h[0], h[1]) + 1.9, h[1]);
    this.pil.rita(t, dt, !film && n >= 0 && (q.lage === 'rullar' || q.lage === 'vickar'));
  }
}
