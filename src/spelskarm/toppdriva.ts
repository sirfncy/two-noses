import * as THREE from 'three';
import { INST } from '../installningar';
import { brus } from '../karaktarer/pals';
import type { Handelse } from '../regler/varld';
import { TOPPDRIVAN } from '../varldar/norrskensfjallet';
import { kallt, KONTUR, SNO } from './fjallfarg';
import type { Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { lat } from './fjallljud';
import { boll, farga, hud, ihop, kantad, kontur, pa, sak, slump, svarv } from './former';
import type { P3 } from './mjuk';
import { avsno, snonat } from './snovy';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;
/** Drivan från spetsen till foten: radien och höjden. */
export const PROFIL = new THREE.SplineCurve([[0, 4.84], [0.13, 4.76], [0.29, 4.42], [0.54, 3.94], [0.82, 3.42], [1.0, 2.88], [1.09, 2.36], [1.14, 1.86], [1.2, 1.38], [1.29, 0.92], [1.45, 0.52], [1.74, 0.2], [2.06, 0.03], [2.4, -0.12]].map(([r, y]) => new THREE.Vector2(r, y))).getPoints(58);
const KOL = 96, RAD = PROFIL.length;
/** Fönstret sitter rakt fram, och fenan sticker ut åt höger. Åt två håll till buktar snön, som om det satt fenor också där. */
const FONSTER = { x: 0.1, y: 2.56, z: 0.685, r: 0.42 };
export const FENA = Math.PI / 3, BUKTER = [-Math.PI / 3, Math.PI];
/** Skalet under snön: radien på varje höjd. */
const SKAL: [number, number][] = [[0.73, 0.75], [0.87, 1.15], [0.95, 1.65], [0.945, 2.15], [0.885, 2.65], [0.775, 3.1], [0.5, 3.6]];
const GUL = '#ffc933', ROD = '#e63f52';
const kring = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), puckel = (x: number, bred: number) => Math.exp(-((x / bred) ** 2));

/** Snön i drivan. Den lyser lite av sig själv, och längs kanterna faller månens varma ljus, för månen står bakom. */
export const drivfarg = kallt('fjalldriva', `
vec3 Nv=normalize(vNv),sikt=normalize(cameraPosition-vP_);
float sv=n3(vec3(vQ.x*.8+vQ.y*.35,vQ.y*.5,vQ.z*.8))*.65+n3(vec3(vQ.x*2.1,vQ.y*1.1+5.,vQ.z*2.1))*.35;
diffuseColor.rgb*=mix(vec3(.82,.9,1.02),vec3(1.,1.01,1.02),smoothstep(.3,.62,sv));
float kant=pow(1.-clamp(dot(Nv,sikt),0.,1.),2.4)*smoothstep(-.35,.5,dot(Nv,vec3(-.2,.3,-.93)));
glod=diffuseColor.rgb*vec3(.05,.08,.13)+vec3(1.,.84,.52)*kant*.5;`, {
  huvud: 'varying vec3 vNv;varying vec3 vP_;\n',
  horn: ['varying vec3 vNv;varying vec3 vP_;\n', 'vP_=(modelMatrix*vec4(position,1.)).xyz;vNv=normalize(mat3(modelMatrix)*normal);'],
});

/** En rund fena, platt som ett bräde och mjuk i kanten. x är utåt. */
function fenan(): G {
  const f = new THREE.Shape();
  f.moveTo(0.7, 1.86);
  f.bezierCurveTo(1.12, 1.78, 1.5, 1.3, 1.66, 0.74);
  f.bezierCurveTo(1.74, 0.42, 1.76, 0.02, 1.58, -0.04);
  f.bezierCurveTo(1.42, -0.06, 1.4, 0.34, 1.2, 0.48);
  f.bezierCurveTo(1.02, 0.6, 0.7, 0.6, 0.7, 0.72);
  f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 4, curveSegments: 16 }).translate(0, 0, -0.035);
  g.deleteAttribute('uv');
  return farga(g, ROD);
}
/** Det som står under snön. Det mesta syns aldrig, bara det runda fönstret och en fena. */
function underSnon(): THREE.Group {
  const { r, z } = FONSTER, y = 2.64, glas = new THREE.RingGeometry(0.001, r + 0.02, 40, 10), g = new THREE.Group();
  g.add(sak(ihop([
    kantad(svarv(SKAL, '#cfd8ee', 40)),
    kantad(pa(svarv([[r + 0.17, 0], [r + 0.16, 0.22], [r + 0.11, 0.29], [r + 0.05, 0.29], [r, 0.22], [r, 0]], GUL, 44), 0, y, z, [Math.PI / 2, 0, 0])),
    // Mörkt glas med himlen speglad i ett snett drag.
    kantad(pa(farga(glas, (x, h) => { const d = x * 0.62 + h * 0.78; return d > 0.12 && d < 0.23 ? '#a9ceff' : d > 0.05 && d < 0.3 ? '#6e97e4' : h < -0.1 ? '#27397c' : '#3a56a8'; }), 0, y, z + 0.262), 0),
    ...Array.from({ length: 10 }, (_, i) => (i / 10) * 2 * Math.PI + 0.3).map((v) => kantad(pa(boll(0.032, '#d98a1c', 8), Math.sin(v) * (r + 0.085), y + Math.cos(v) * (r + 0.085), z + 0.285), 0.3)),
    kantad(pa(fenan(), 0, 0, 0, [0, FENA - Math.PI / 2, 0])),
  ]), 0.045));
  // Snö som ligger kvar på fönstrets nederkant och ovanpå fenan.
  const s = Math.sin(FENA), c = Math.cos(FENA), kant = (v: number): P3 => [Math.sin(v) * (r + 0.07), y - Math.cos(v) * (r + 0.05), z + 0.25], pa_ = (x: number, h: number): P3 => [s * x, h, c * x];
  g.add(
    avsno(snonat([[kant(-0.75), kant(-0.35), 0.05, 0.1, 0.06], [kant(-0.35), kant(0.2), 0.1, 0.115, 0.06], [kant(0.2), kant(0.7), 0.115, 0.045, 0.06]], [[-0.7, y - 0.75, z], [0.7, y - 0.1, z + 0.55]], 0.05), 0.04, drivfarg),
    avsno(snonat([[pa_(0.95, 1.86), pa_(1.24, 1.62), 0.2, 0.15, 0.08], [pa_(1.24, 1.62), pa_(1.5, 1.24), 0.15, 0.09, 0.08], [pa_(1.5, 1.24), pa_(1.62, 0.98), 0.09, 0.05, 0.06]], [[0.4, 0.8, 0], [1.75, 2.2, 1.2]], 0.06), 0.04, drivfarg),
  );
  return g;
}

/** En hög, spetsig snödriva längst bort på toppen. Något rött och något runt sticker fram ur den, och när hundarna ylar rasar lite av snön. */
export class Toppdriva {
  private g = new THREE.Group();
  private yta: G;
  /** Sekunder sedan de ylade, eller -1. */
  private tid = -1;
  private ras = -1;
  constructor(private vy: Varldsvy, private mark: (x: number, z: number) => number, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const { x, y, z, vinkel } = TOPPDRIVAN;
    this.yta = hud(Array.from({ length: RAD }, () => Array.from({ length: KOL }, (): P3 => [0, 0, 0])), true, false);
    this.yta.setAttribute('color', new THREE.BufferAttribute(new Float32Array(RAD * KOL * 3), 3)).setAttribute('kontur', this.yta.attributes.normal);
    const m = new THREE.Mesh(this.yta, drivfarg), k = new THREE.Mesh(this.yta, kontur(0.045, KONTUR));
    m.castShadow = m.receiveShadow = true;
    this.g.add(m, k, underSnon());
    this.g.position.set(x, y, z);
    this.g.rotation.y = vinkel;
    this.lagg(0);
    this.yta.computeBoundingSphere();
    vy.rot.add(this.g);
  }
  /** Lägger snön, från hel (0) till efter raset (1). */
  private lagg(ras: number) {
    if (ras === this.ras) return;
    this.ras = ras;
    const D = TOPPDRIVAN, vs = Math.sin(D.vinkel), vc = Math.cos(D.vinkel), p = this.yta.attributes.position, f = this.yta.attributes.color, c = new THREE.Color(), ljus = new THREE.Color('#ffffff'), mork = new THREE.Color(SNO.skugga);
    PROFIL.forEach(({ x: r0, y: y0 }, i) => {
      const h = klam(y0 / 4.84), nere = mjukt((1.9 - y0) / 1.4), lut = 0.36 * h ** 3;
      for (let k = 0; k < KOL; k++) {
        const v = (k / KOL) * 2 * Math.PI, sin = Math.sin(v), cos = Math.cos(v), n = i * KOL + k;
        // Vinden har format den: stora mjuka kullar och några veck som vrider sig uppåt.
        const kulle = (brus(sin * 1.3 + 7, y0 * 0.8, cos * 1.3) - 0.5) * 0.36, veck = Math.sin(v * 3 + y0 * 1.3) * 0.045 * mjukt(r0 / 0.6);
        let r = r0 * (1 + kulle * mjukt(r0 / 0.5)) + veck + (cos > 0 ? 0.2 * (1 - ras) * puckel(sin * r0 + 0.52, 0.26) * puckel(y0 - 2.72, 0.5) : 0), skugga = 0;
        for (const q of BUKTER) r += 0.42 * nere * puckel(kring(v, q), 0.3) * (1 - mjukt((0.3 - y0) / 0.5) * 0.5);
        // Runt fenan har snön rasat, så att den sticker ut.
        r -= (r - 1.02) * 0.9 * mjukt((2 - y0) / 0.5) * mjukt((y0 - 0.02) / 0.4) * puckel(kring(v, FENA), 0.34);
        // Framför fönstret är det ett hål med en tjock, mjuk kant. Efter raset syns hela ringen.
        const d = Math.hypot(sin * r - FONSTER.x * (1 - ras), y0 - FONSTER.y - 0.08 * ras) / mot(0.5, 0.63, ras), w = cos > 0 ? mjukt((1.32 - d) / 0.5) : 0;
        if (cos > 0) r = mot(r + 0.08 * puckel(d - 1.5, 0.3), Math.min(r, 0.74), w), skugga = w * 0.5;
        const x = sin * r + lut * 0.8, z = cos * r - lut * 0.4, ner = mjukt((0.5 - y0) / 0.5), y = y0 + kulle * 0.5 * mjukt(r0 / 1.2) * (1 - ner) - 0.24 * ras * mjukt((h - 0.8) / 0.2);
        // Foten följer marken, som rundar av mot toppens kant.
        p.setXYZ(n, x, y + (ner ? ner * (this.mark(D.x + x * vc + z * vs, D.z - x * vs + z * vc) - D.y) : 0), z);
        c.copy(ljus).lerp(mork, klam(0.16 - kulle * 1.3 + skugga + (1 - h) * 0.12));
        f.setXYZ(n, c.r, c.g, c.b);
      }
    });
    p.needsUpdate = f.needsUpdate = true;
    this.yta.computeVertexNormals();
    this.yta.setAttribute('kontur', this.yta.attributes.normal);
  }
  /** En punkt på drivans utsida i världen: vinkeln, höjden och hur långt ut från mitten. */
  private punkt(v: number, y: number, ut: number): P3 {
    const { x, y: y0, z, vinkel } = TOPPDRIVAN;
    return [x + Math.sin(v + vinkel) * ut, y0 + y, z + Math.cos(v + vinkel) * ut];
  }
  handelse(h: Handelse) {
    if (h.typ === 'yl' && this.vy.v.klar) this.tid = 0;
  }
  rita(dt: number) {
    this.g.visible = this.vy.v.hundar.some((h) => h.z < -500);
    if (this.tid < 0) return;
    const fore = this.tid, N = INST.fjall.toppdriva;
    this.tid += dt;
    const nu = (t: number) => fore < t && this.tid >= t, { rok } = this.hundarna;
    // Först spetsen, sedan snön framför fönstret.
    if (nu(N.ras)) {
      lat('ras', TOPPDRIVAN.x / 12, 3);
      for (let i = 0; i < 7; i++) {
        const v = -0.7 + slump(i, 41) * 2, y = 4.1 + slump(i, 42) * 0.5;
        this.klumpar.kasta(this.punkt(v, y, 0.25), this.punkt(v, 0.1, 1.9 + slump(i, 43) * 0.8), 0.25 + slump(i, 44) * 0.3, 0.85 + slump(i, 45) * 0.2, 0.09 + slump(i, 46) * 0.12, i * 0.045);
        rok.puff(this.punkt(v, y, 0.4), [Math.sin(v) * 0.5, -0.5, 0.5], 0.3 + slump(i, 47) * 0.2, 0.9, 0.7, 2, 1);
      }
    }
    if (nu(N.ras + 0.35)) for (let i = 0; i < 9; i++) {
      const v = (slump(i, 51) - 0.5) * 0.9, y = 2.1 + slump(i, 52) * 0.8;
      this.klumpar.kasta(this.punkt(v, y, 1.15), this.punkt(v * 1.3, 0.06, 2.2 + slump(i, 53) * 0.7), 0.12, 0.55 + slump(i, 54) * 0.2, 0.08 + slump(i, 55) * 0.13, slump(i, 56) * 0.2);
      if (i % 2) rok.puff(this.punkt(v, y, 1.2), [Math.sin(v) * 0.7, -0.8, 0.8], 0.26 + slump(i, 57) * 0.2, 0.8, 0.7, 2, 1.2);
    }
    if (nu(N.ras + 0.95)) for (let i = 0; i < 8; i++) { const v = -0.8 + i * 0.28; rok.puff(this.punkt(v, 0.12, 2.1), [Math.sin(v) * 0.9, 0.6, 0.9], 0.3 + slump(i, 58) * 0.2, 0.9, 0.7, 2, 1); }
    this.lagg(mjukt((this.tid - N.ras) / 0.75));
    // Vad var det där? Båda tittar dit.
    this.hundarna.ser(this.punkt(0, 2.4, 1), mjukt((this.tid - N.ser[0]) / 0.35) * (1 - mjukt((this.tid - N.ser[1]) / 0.7)));
  }
}
