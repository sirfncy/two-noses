import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Kallpensel } from './fjall';
import { SNO } from './fjallfarg';
import { type Klumpar, Narflock } from './fjallflock';
import type { Snorok } from './fjallhund';
import { Golvtass } from './fjalltecken';
import { boll, cyl, farga, ihop, pa, slump } from './former';
import { VEMFARG } from './ringar';
import { avsno, snonat } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const V3 = THREE.Vector3, P = Math.PI, VEM = ['skall', 'klibb'] as const, N = INST.fjall.snokrig;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mot = (a: number, b: number, f: number) => a + (b - a) * f;
/** Lyktorna hänger i ett snöre mellan två stolpar, på sned bakom den som kastar: hur högt, och hur långt snöret hänger ner på mitten. */
const SNORE = { h: 1.95, ner: 0.22 };
const snore = (f: number) => SNORE.h - SNORE.ner * (1 - (2 * f - 1) ** 2);
const TRA = '#8a5a42', ROD = '#c8434f';

/** En låg vall av hoppackad snö, med klumpar i kanten och en liten grop överst efter tassarna. */
const vallform = () => snonat([
  [[0, 0.16, -0.95], [0, 0.14, 0.95], 0.46, 0.44, 0.22], [[0.02, 0.46, -0.9], [-0.02, 0.42, 0.88], 0.27, 0.3, 0.14], [[0.3, 0.06, -0.5], [0.34, 0.1, 0.2], 0.24, 0.22, 0.16], [[-0.3, 0.06, 0.5], [-0.34, 0.1, -0.3], 0.24, 0.22, 0.16], [[0, 0.62, -0.72], [0, 0.6, -0.4], 0.16, 0.16, 0.12], [[0, 0.62, 0.3], [0.02, 0.58, 0.74], 0.16, 0.15, 0.12],
], [[-0.85, -0.3, -1.6], [0.85, 1, 1.6]], 0.1);
/** En liten snögubbe med kol och morot. Den växer upp runt den som blev träffad. En enhet hög. */
const gubbform = () => ihop([
  snonat([[[0, 0.26, 0], [0, 0.3, 0], 0.36, 0.36, 0.05], [[0, 0.78, 0.02], [0, 0.8, 0.02], 0.25, 0.25, 0.05], [[0.2, 0.06, 0.2], [-0.2, 0.06, 0.2], 0.18, 0.18, 0.14]], [[-0.6, -0.2, -0.6], [0.6, 1.2, 0.7]], 0.07),
  ...[-1, 1].map((s) => pa(boll(0.036, '#33324a', 8), s * 0.09, 0.86, 0.255)), ...[0, 1].map((k) => pa(boll(0.034, '#33324a', 8), 0, 0.3 + k * 0.15, 0.37 - k * 0.03)),
  pa(farga(new THREE.ConeGeometry(0.045, 0.24, 10), '#ef8b3a'), 0, 0.79, 0.37, [P / 2, 0, 0]),
].map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(n)) q.deleteAttribute(n); return q; }));
const vimpel = (f: string) => { const g = new THREE.BufferGeometry(), v = (x: number, y: number) => [x, y, Math.sin(x * 5) * 0.05], p = [v(0, 0.2), v(0, -0.2), v(0.4, 0.13), v(0.4, 0.13), v(0, -0.2), v(0.4, -0.13), v(0.4, 0.13), v(0.4, -0.13), v(0.86, 0)].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute([...p, ...Array.from({ length: 9 }, (_, i) => p.slice((8 - i) * 3, (8 - i) * 3 + 3).map((q, k) => (k === 2 ? q - 0.02 : q))).flat()], 3)); g.computeVertexNormals(); return farga(g, f); };

/** Snöbollskriget i bild: vallarna, lyktorna som räknar träffarna, bollarna och den lilla toppen som vinnaren får. */
export class Snokrigvy {
  private boll: Narflock;
  private gubbar: Narflock;
  private lyktor: THREE.InstancedMesh;
  private tass: Golvtass[];
  private knapp = VEM.map((q) => new Handlingsknapp(q, 0.62));
  private topp;
  private flaggor;
  private tand = Array.from({ length: 10 }, () => 0);
  private kastat = [0, 0];
  private sedan = 9;

  constructor(private vy: Varldsvy, kall: Kallpensel, private klumpar: Klumpar, private rok: Snorok) {
    const { mitt: [x, y, z], vall, hund } = this.q.d, stolpz = z - 2.35;
    for (const [n, s] of [[0, -1], [1, 1]]) {
      const farg = VEMFARG[VEM[n]], [x0, x1] = this.stolpar(s);
      kall.lagg(z, pa(vallform(), x + s * vall, y - 0.04, z, [0, s < 0 ? P : 0, 0]));
      // Högen med färdiga bollar, bakom den som kastar.
      const plats = [[0, 0, 0], [0.3, 0, 0.06], [-0.28, 0, 0.1], [0.06, 0, 0.3], [-0.1, 0, -0.28], [0.26, 0, -0.24], [0.14, 0.23, 0.06], [-0.12, 0.23, 0.05], [0.02, 0.22, -0.15], [0.03, 0.42, 0]];
      kall.lagg(z, ...plats.map(([a, b, c], k) => pa(boll(0.17, k % 3 ? '#ffffff' : SNO.ljus, 9), x + s * (hund + 1.75) + a, y + 0.13 + b, z - 1 + c)));
      for (const px of [x0, x1]) kall.lagg(stolpz, pa(cyl(0.05, 0.065, SNORE.h + 0.5, TRA, 9), px, y + SNORE.h / 2 - 0.15, stolpz), pa(boll(0.11, '#ffffff', 10), px, y + SNORE.h + 0.1, stolpz, [0, 0, 0], [1, 0.6, 1]));
      kall.lagg(stolpz, pa(vimpel(farg), s < 0 ? x0 : x1, y + SNORE.h + 0.62, stolpz, [-0.5, s < 0 ? 0 : P, 0], [1.45, 1.6, 1]), pa(cyl(0.035, 0.035, 1.1, TRA, 8), s < 0 ? x0 : x1, y + SNORE.h + 0.45, stolpz));
      const punkter = Array.from({ length: 9 }, (_, k) => new V3(mot(x0, x1, k / 8), y + snore(k / 8), stolpz));
      kall.lagg(stolpz, farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkter), 18, 0.02, 5), ROD), ...[0, 1, 2, 3, 4].map((k) => pa(cyl(0.04, 0.1, 0.1, '#4a4f6d', 12), ...this.lykta(n, k, 0.21))));
    }
    this.boll = new Narflock(vy, [{ g: boll(0.2, '#ffffff', 12), kant: 0.03 }], 8);
    this.gubbar = new Narflock(vy, [{ g: gubbform(), kant: 0.03 }], 2);
    this.lyktor = new THREE.InstancedMesh(boll(0.2, '#ffffff', 14), new THREE.MeshBasicMaterial({ vertexColors: true }), 10);
    this.lyktor.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(30).fill(1), 3);
    this.lyktor.frustumCulled = false;
    vy.rot.add(this.lyktor);
    this.tass = VEM.map((q) => { const [px, pz] = this.q.plats(vy.v.med(q)); return new Golvtass(vy, q, px, y, pz); });
    this.topp = avsno(snonat([[[0, 0.1, 0], [0.02, 0.7, 0], 0.5, 0.2, 0.2], [[0.3, 0, 0.1], [0.2, 0.3, 0.1], 0.3, 0.16, 0.14], [[-0.3, 0, -0.05], [-0.22, 0.34, 0], 0.3, 0.16, 0.14]], [[-0.9, -0.3, -0.8], [0.9, 1.1, 0.8]], 0.1), 0.035);
    this.flaggor = VEM.map((q) => new THREE.Mesh(ihop([pa(cyl(0.028, 0.028, 0.8, TRA, 8), 0, 1.15, 0), pa(vimpel(VEMFARG[q]), 0, 1.36, 0, [0, 0, 0], [0.7, 0.8, 1])].map((g) => { const h = g.index ? g.toNonIndexed() : g; h.deleteAttribute('uv'); return h; })), new THREE.MeshBasicMaterial({ vertexColors: true })));
    this.topp.add(...this.flaggor);
    this.topp.visible = false;
    vy.rot.add(this.topp, ...this.knapp.map((q) => q.g));
  }
  private get q() { return (this.vy.v.egna as Fjallet).krig; }
  private stolpar(s: number) { const { mitt: [x], stolpar: [a, b] } = this.q.d; return s < 0 ? [x - b, x - a] : [x + a, x + b]; }
  private lykta(n: number, k: number, upp = 0): [number, number, number] {
    const { mitt: [, y, z] } = this.q.d, [x0, x1] = this.stolpar(n ? 1 : -1), f = (k + 1) / 6;
    return [mot(x0, x1, f), y + snore(f) - 0.32 + upp, z - 2.35];
  }

  handelse(h: Handelse) {
    const { rok, klumpar } = this;
    const pluff = (n: number, fart: number, s: number) => { for (let k = 0; k < n; k++) { const v = (k / n) * 2 * P + slump(k, 3); rok.puff([h.x, h.y, h.z], [Math.sin(v) * fart, 0.5 + slump(k, 4) * 1.2, Math.cos(v) * fart], s, 0.55, 0.7, 2); } };
    const smulor = (n: number, langt: number) => { for (let k = 0; k < n; k++) { const v = slump(k, 5) * 2 * P, l = langt * (0.4 + slump(k, 6)); klumpar.kasta([h.x, h.y + 0.2, h.z], [h.x + Math.sin(v) * l, this.q.d.mitt[1], h.z + Math.cos(v) * l], 0.4, 0.3 + slump(k, 7) * 0.2, 0.05 + slump(k, 8) * 0.05); } };
    if (h.typ === 'fjall:kastar' && h.hund !== undefined) this.kastat[h.hund]++, pluff(3, 0.6, 0.12);
    if (h.typ === 'fjall:bom') pluff(7, 1.2, 0.16), smulor(4, 0.6);
    if (h.typ === 'fjall:ivallen') pluff(9, 1.4, 0.2), smulor(6, 0.8);
    if (h.typ === 'fjall:prickad') pluff(14, 1.8, 0.3), smulor(8, 1);
    if (h.typ === 'fjall:urgubben') pluff(16, 2.4, 0.26), smulor(12, 1.3);
    if (h.typ === 'fjall:krig') this.kastat = [0, 0];
    if (h.typ === 'fjall:vinner') this.sedan = 0;
  }

  rita(t: number, dt: number) {
    const { q, vy } = this, { d } = q, { v, andel, film } = vy, [x, y, z] = d.mitt, o = new THREE.Matrix4(), Q = new THREE.Quaternion(), nara = z > Narflock.bak - 3 && z < Narflock.fram + 6;
    this.sedan += dt;
    this.boll.borja();
    for (const b of q.bollar) {
      const f = Math.min(1, b.f + (andel * INST.steg) / N.flyger);
      this.boll.lagg(z, o.makeTranslation(mot(b.fran[0], b.till[0], f), mot(b.fran[1], b.till[1], f) + 4 * f * (1 - f) * N.hojd, mot(b.fran[2], b.till[2], f)));
    }
    this.boll.klar();
    this.gubbar.borja();
    v.hundar.forEach((h, i) => {
      const kvar = q.frusen[i as 0 | 1];
      if (!kvar) return;
      // Den växer upp på ett ögonblick, står still och börjar till sist skaka.
      const fram = klam((N.fryst - kvar) / 0.12), skakar = klam((0.34 - kvar) / 0.2) * Math.sin(t * 50) * 0.09, s = v.typer[i].kropp.hojd * 1.45, hopp = 1 + Math.sin(fram * P) * 0.16;
      this.gubbar.lagg(z, o.compose(new V3(h.x, h.y - 0.03, h.z), Q.setFromEuler(new THREE.Euler(0, (i ? -0.35 : 0.35) + skakar, skakar)), new V3(s, s * fram * hopp, s)));
    });
    this.gubbar.klar();
    // En lykta tänds för varje träff. När någon har vunnit lyser hela raden i vågor.
    this.lyktor.visible = nara;
    if (nara) {
      const f = new THREE.Color();
      for (let n = 0; n < 2; n++) for (let k = 0; k < 5; k++) {
        const i = v.med(VEM[n]), pa_ = q.poang[i] > k, j = n * 5 + k, vinst = q.lage === 'firar' && q.vann === i;
        this.tand[j] += ((pa_ ? 1 : 0) - this.tand[j]) * Math.min(1, dt * 9);
        const w = this.tand[j], pop = 1 + Math.sin(klam(w) * P) * 0.5 + (vinst ? Math.max(0, Math.sin(t * 5 - k * 0.9)) * 0.22 : 0);
        this.lyktor.setMatrixAt(j, o.makeScale(pop, pop, pop).setPosition(...this.lykta(n, k)));
        f.set('#8d9ac6').lerp(new THREE.Color(VEMFARG[VEM[n]]).lerp(new THREE.Color('#ffffff'), 0.12), w).toArray(this.lyktor.instanceColor!.array, j * 3);
      }
      this.lyktor.instanceMatrix.needsUpdate = this.lyktor.instanceColor!.needsUpdate = true;
    }
    // Tassen säger var man ska stå. Den syns när någon är i närheten, eller när vännen redan står på plats.
    VEM.forEach((vem, n) => {
      const i = v.med(vem), h = v.hundar[i], [px, pz] = q.plats(i), har = nara && !film && Math.abs(h.y - y) < 1.5;
      this.tass[n].rita(t, dt, har && q.lage === 'vantar' && !q.vid(i) && (Math.hypot(h.x - px, h.z - pz) < 4.6 || q.vid((1 - i) as 0 | 1)));
      this.knapp[n].g.position.set(h.x, h.y + v.typer[i].kropp.hojd + 1.7, h.z - 0.5);
      this.knapp[n].rita(t, dt, har && q.lage === 'krig' && this.kastat[i] < 2 && !q.frusen[i]);
    });
    // Toppen med flaggan växer upp på vinnarens vall och sjunker undan när en ny omgång börjar.
    const upp = q.lage === 'firar' ? klam(this.sedan / 0.5) : 0, visa = upp > 0 && q.vann !== null;
    this.topp.visible = visa;
    if (visa) {
      const s = q.sida(q.vann!), vax = upp * (1 + Math.sin(upp * P) * 0.25) * klam((N.firar - this.sedan) / 0.3);
      this.topp.position.set(x + s * d.vall, y + 0.4, z);
      this.topp.scale.set(0.9 * Math.max(0.01, vax), Math.max(0.01, vax), 0.9 * Math.max(0.01, vax));
      this.flaggor.forEach((g, n) => ((g.visible = v.med(VEM[n]) === q.vann), (g.rotation.y = Math.sin(t * 3) * 0.25)));
      if (this.sedan < 1.6 && Math.random() < dt * 26) this.rok.puff([x + s * d.vall + (Math.random() - 0.5) * 1.6, y + 1.2, z + (Math.random() - 0.5)], [(Math.random() - 0.5) * 2, 2, 0], 0.14, 0.8, 0.7, 2, 1.4);
    }
  }
}
