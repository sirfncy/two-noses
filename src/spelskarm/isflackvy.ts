import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Fjallet } from '../regler/fjallet';
import { flackkant, type Isflack } from '../regler/isflackar';
import type { Handelse } from '../regler/varld';
import { FJALL } from '../varldar/norrskensfjallet';
import type { Kallpensel } from './fjall';
import { kallt, SNO } from './fjallfarg';
import type { Snorok } from './fjallhund';
import { farga, glsl, pa, slump } from './former';
import type { Varldsvy } from './varldsvy';

const TAU = Math.PI * 2, blanda = (a: number, b: number, t: number) => a + (b - a) * t;
const snovit = (t: number) => new THREE.Color(SNO.mellan).lerp(new THREE.Color('#ffffff'), Math.max(0, Math.min(1, t)));
type Yta = (x: number, z: number) => number;

/** Den superhala isen, som ingen kan styra på: turkos och blank som en spegel, så att den aldrig förväxlas med den blå isen som bara är hal. Ljusare än den stora banan, med frost längs kanten, sprickor och sneda ljusstråk som flyttar sig när kameran åker förbi. */
export const flackis = kallt('isflack', `
float kn=vK+(n3(vP_*1.9)-.5)*.3;
float djup=n3(vec3(vP_.x*.6,1.,vP_.z*.6))*.6+n3(vec3(vP_.x*1.8,4.,vP_.z*1.2))*.4;
vec3 b_=mix(${glsl('#a9f3f1')},${glsl('#22bcd6')},clamp(smoothstep(.05,1.5,kn)*.55+smoothstep(.3,.7,djup)*.55,0.,1.));
float s1=abs(n3(vec3(vP_.x*.95+vP_.z*.5,3.,vP_.z*1.05-vP_.x*.25))-.5),strak=smoothstep(.42,.62,n3(vec3(vP_.x*.4+3.,5.,vP_.z*.45)));
b_=mix(b_,vec3(.95,.99,1.),smoothstep(.022,.007,s1)*(.2+.55*strak));
float st=fract(((vP_.x-cameraPosition.x*.3)*.82-vP_.z*.57+(n3(vP_*1.3+9.)-.5)*.35)*.3),bred=smoothstep(.0,.035,st)*smoothstep(.235,.2,st)+smoothstep(.29,.31,st)*smoothstep(.375,.355,st);
b_=mix(b_,vec3(.97,1.,1.),bred*.62*smoothstep(.15,.7,kn));
// Luftbubblor som har frusit fast på väg upp: små skivor under varandra, som glider isär när kameran åker förbi.
vec2 ned=(vP_.xz-cameraPosition.xz)/max(2.,cameraPosition.y-vP_.y);float bub=0.;
for(int i=0;i<3;i++){
  float fi_=float(i);vec2 q_=(vP_.xz+ned*(.12+fi_*.16))*1.15,c_=floor(q_),f_=fract(q_)-.5;float h_=h3(vec3(c_,2.));
  float r_=(.07+.13*h3(vec3(c_,4.)))*(1.-fi_*.22),l_=length(f_-(vec2(h3(vec3(c_,6.)),h3(vec3(c_,8.)))-.5)*.5);
  bub=max(bub,step(.7,h_)*(smoothstep(r_,r_-.03,l_)*.4+smoothstep(.03,.0,abs(l_-r_+.02))*.5)*(1.-fi_*.27));
}
b_=mix(b_,vec3(.93,.99,1.),bub*.75*smoothstep(.25,.7,kn));
b_=mix(${glsl('#edf7ff')},b_,smoothstep(.0,.42,kn));
diffuseColor.rgb=b_;diffuseColor.a=smoothstep(-.1,.04,kn);
glod=b_*.16+vec3(.2,.5,.55)*vag_(vP_)*.6;`, {
  huvud: 'varying vec3 vP_;varying float vK;',
  horn: ['attribute float kant;varying vec3 vP_;varying float vK;\n', 'vP_=(modelMatrix*vec4(position,1.)).xyz;vK=kant;'],
});
flackis.transparent = true;
flackis.depthWrite = false;

/** Punkten i riktningen v, `ut` meter utanför kanten. */
function punkt(q: Isflack, v: number, k: number, ut = 0): [number, number] {
  const r = flackkant(q, v) * k, u = Math.cos(v) * (q.b * r + ut), w = Math.sin(v) * (q.d * r + ut), c = Math.cos(q.vrid ?? 0), s = Math.sin(q.vrid ?? 0);
  return [q.x + u * c + w * s, q.z - u * s + w * c];
}
/** Isen i några fläckar, i ett enda nät som följer marken. */
function isen(flackar: Isflack[], yta: Yta) {
  const P: number[] = [], K: number[] = [], I: number[] = [];
  for (const q of flackar) {
    const n = Math.round(14 + q.b * 5), rader = q.b > 2 ? [0.3, 0.6, 0.85, 1] : [0.55, 1], bas = P.length / 3, liten = Math.min(q.b, q.d);
    const ny = (x: number, z: number, k: number) => (P.push(x, yta(x, z) + 0.03, z), K.push(k));
    ny(q.x, q.z, liten);
    rader.forEach((k, j) => { for (let i = 0; i < n; i++) { const [x, z] = punkt(q, (i / n) * TAU, k, k === 1 ? 0.14 : 0); ny(x, z, k === 1 ? -0.14 : (1 - k) * liten); if (!j) I.push(bas, bas + 1 + ((i + 1) % n), bas + 1 + i); else { const a = bas + 1 + (j - 1) * n, b = a + n, m = (i + 1) % n; I.push(a + i, a + m, b + i, a + m, b + m, b + i); } } });
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('kant', new THREE.Float32BufferAttribute(K, 1)).setIndex(I);
  g.computeVertexNormals();
  return g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(1), 3));
}
/** Snön som har blåst ihop runt en fläck: hög och bred på några ställen och borta på andra, med några lösa högar. */
function snovall(q: Isflack, yta: Yta): THREE.BufferGeometry[] {
  const n = Math.round((q.b + q.d) * 9), nr = q.x * 3.1 + q.z, P: number[] = [], C: number[] = [], I: number[] = [];
  // Från isen och utåt: hur långt ut och hur högt.
  const tvars: [number, number][] = [[-0.1, -0.25], [0.04, 0.6], [0.24, 1], [0.52, 0.55], [0.92, -0.25]];
  for (let i = 0; i < n; i++) {
    const v = (i / n) * TAU, grad = Math.max(1, q.b / 4), runt = (k: number, m: number) => brus(Math.cos(v) * m * grad + nr + k * 7, k, Math.sin(v) * m * grad), h = 0.4 * Math.max(-0.04, runt(2, 1.9) - 0.34) + 0.05 * (runt(5, 5) - 0.5), bredd = 0.3 + runt(3, 1.3) * 0.95 + runt(4, 4) * 0.3;
    for (const [ut, upp] of tvars) {
      const [x, z] = punkt(q, v, 1, ut * bredd);
      P.push(x, yta(x, z) + h * upp - (upp < 0 ? 0.03 : 0), z);
      snovit(Math.max(0, upp) * 1.1 + 0.2).toArray(C, C.length);
    }
    for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = ((i + 1) % n) * 5 + k; I.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
  g.computeVertexNormals();
  return [g, ...Array.from({ length: q.b > 2 ? 5 : 2 }, (_, i) => {
    const v = slump(nr, i) * TAU, r = 0.16 + slump(nr, i + 9) * (q.b > 2 ? 0.34 : 0.16), [x, z] = punkt(q, v, 1, 0.3 + r * 0.5);
    return pa(hog(r * 1.5, r * 0.72, r * 1.2, nr + i), x, yta(x, z), z, [0, slump(nr, i + 20) * 3, 0]);
  })];
}
/** En liten hög av snö. */
function hog(b: number, h: number, d: number, nr: number) {
  const g = new THREE.SphereGeometry(1, 11, 5, 0, TAU, 0, Math.PI * 0.55).deleteAttribute('uv'), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.84 + brus(x * 1.3 + nr * 5, y, z * 1.3) * 0.32; p.setXYZ(i, x * k * b, y * k * h - 0.03, z * k * d); }
  g.computeVertexNormals();
  return farga(g, (_x, y) => snovit((y / h) * 1.2 + 0.1));
}

/** Isfläckarna i snön, och röken efter den som glider på dem. */
export class Isflackvy {
  private f: Fjallet;
  private dags = [0, 0];
  constructor(private vy: Varldsvy, yta: Yta, kall: Kallpensel, private rok: Snorok) {
    this.f = vy.v.egna as Fjallet;
    const grupper = new Map<number, Isflack[]>();
    for (const q of FJALL.flackar) grupper.set(Math.round(q.z / 34), [...(grupper.get(Math.round(q.z / 34)) ?? []), q]);
    grupper.forEach((alla) => {
      const g = new THREE.Mesh(isen(alla, yta), flackis), z0 = Math.min(...alla.map((q) => q.z - q.d)), z1 = Math.max(...alla.map((q) => q.z + q.d));
      g.receiveShadow = true;
      // Före allt annat genomskinligt, annars skiner isen igenom ringen under hunden.
      g.renderOrder = -1;
      vy.rot.add(g);
      vy.bitar.push({ g, z: (z0 + z1) / 2, d: z1 - z0 + 1 });
    });
    for (const q of FJALL.flackar) kall.lagg(q.z, ...snovall(q, yta));
  }
  handelse(h: Handelse) {
    if (h.typ !== 'fjall:halkar' && h.typ !== 'fjall:avisen') return;
    const av = h.typ === 'fjall:avisen', antal = av ? 7 : 5, d = this.vy.v.hundar[h.hund ?? 0];
    for (let k = 0; k < antal; k++) { const a = (k / antal) * TAU; this.rok.puff([h.x + Math.sin(a) * 0.25, h.y + 0.1, h.z + Math.cos(a) * 0.25], [d.vx * 0.25 + Math.sin(a) * 0.9, 0.7 + (k % 2) * 0.4, d.vz * 0.25 + Math.cos(a) * 0.9], av ? 0.2 : 0.13, 0.6, 0.6, 1.9, 2); }
  }
  rita(dt: number) {
    this.vy.v.hundar.forEach((h, i) => {
      if (!this.f.flackar.nu[i] || !h.paMarken || (this.dags[i] -= dt) > 0) return;
      this.dags[i] = 0.055;
      const fart = Math.hypot(h.vx, h.vz) || 1, bak = this.vy.v.typer[i].kropp.radie, s = Math.sin(h.x * 91 + h.z * 57), x = h.x - (h.vx / fart) * bak * 1.3 - (h.vz / fart) * s * bak, z = h.z - (h.vz / fart) * bak * 1.3 + (h.vx / fart) * s * bak;
      this.rok.puff([x, h.y + 0.05, z], [h.vx * 0.12, 0.45 + Math.abs(s) * 0.4, h.vz * 0.12], blanda(0.07, 0.12, Math.abs(s)), 0.45, 0.5, 2, 1.6);
    });
  }
}
