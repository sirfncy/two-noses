import * as THREE from 'three';
import { SKAL, skalX } from '../regler/bana';
import { cyl, farga, ihop, malat, pa, sak, svarv, utanSkugga } from './former';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
const P = Math.PI, GULD = '#ffd034', LJUS = '#fff6e2', KANT = '#7d1f18';
/** Skålens sluttande sida, där tassen är målad: radien nere och uppe, och höjden. */
const SIDA = { nere: SKAL.nere + 0.12, uppe: SKAL.uppe + 0.06, lag: 0.05, hog: SKAL.hojd - 0.04 };

/** En rund kant, en mörkare insida och vatten med en ljus ring. */
function skalform() {
  const { nere, uppe, lag, hog } = SIDA, h = SKAL.hojd, vatten = h - 0.07;
  return ihop([
    svarv([[0, 0], [nere - 0.03, 0], [nere, lag], [uppe, hog], [uppe - 0.02, h], [uppe - 0.07, h + 0.012], [uppe - 0.12, h - 0.01], [uppe - 0.19, vatten - 0.04]], (x, y, z) => (y > hog - 0.001 ? (Math.hypot(x, z) < uppe - 0.1 ? '#a82c25' : '#ff6f60') : y < lag + 0.01 ? '#b8332b' : y > 0.3 ? '#ee5046' : '#e2413a'), 40),
    pa(cyl(uppe - 0.15, uppe - 0.15, 0.02, '#7cc8ec', 30), 0, vatten - 0.01, 0),
    pa(farga(new THREE.RingGeometry(uppe - 0.33, uppe - 0.26, 30, 1, 0.5, 4.4).rotateX(-P / 2), '#e4f8ff'), 0, vatten + 0.004, 0),
    pa(farga(new THREE.RingGeometry(uppe - 0.55, uppe - 0.5, 24, 1, 2.4, 3.2).rotateX(-P / 2), '#b9e6f8'), 0, vatten + 0.004, 0),
  ]);
}

/** Tassen, böjd efter skålens runda sida så att den ser målad ut. */
function tassen(farg: string) {
  const del = (f: string, ut: number, y: number) => [[0, 0.13, 0.17], [-0.25, -0.05, 0.08], [-0.1, -0.2, 0.09], [0.1, -0.2, 0.09], [0.25, -0.05, 0.08]].map(([x, z, r]) => pa(cyl(r + ut, r + ut, 0.02, f, 20), x, y, z));
  const g = ihop([...del(KANT, 0.038, 0.004), ...del(farg, 0, 0.018)]) as G, p = g.attributes.position, { nere, uppe, lag, hog } = SIDA, langd = Math.hypot(nere - uppe, hog - lag), s = 0.93;
  for (let i = 0; i < p.count; i++) {
    const upp = 0.5 - (p.getZ(i) * s) / langd, r = nere + (uppe - nere) * upp + p.getY(i), a = (p.getX(i) * s) / ((nere + uppe) / 2);
    p.setXYZ(i, Math.sin(a) * r, lag + (hog - lag) * upp + p.getY(i) * 0.5, Math.cos(a) * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Gör tassen större eller mindre utan att den lämnar skålens sida. */
function ytan(m: THREE.Mesh, k: number) {
  m.scale.setScalar(k);
  m.position.set(0, (1 - k) * (SIDA.lag + SIDA.hog) * 0.5, (1 - k) * (SIDA.nere + SIDA.uppe) * 0.5);
}

/** Ringar som sprider sig på vattnet från varje klunk. De ritas på en skiva över vattnet, så att de tar slut vid skålens kant. */
const DROPPAR = 6, RINGTID = 0.9;
class Vattenringar {
  private droppar = Array.from({ length: DROPPAR }, () => new THREE.Vector3(0, 0, 9));
  private nr = 0;
  readonly g = new THREE.Mesh(new THREE.CircleGeometry(SIDA.uppe - 0.155, 40).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { d: { value: this.droppar } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 d[${DROPPAR}];varying vec2 vP;
void main(){
  float a=0.;
  for(int i=0;i<${DROPPAR};i++){
    float t=d[i].z/${RINGTID.toFixed(1)};
    if(t>=1.)continue;
    // Två ringar efter varandra som blir tunnare ju längre ut de kommer. De växer fram ur en punkt, annars blinkar en vit prick till.
    float r=length(vP-d[i].xy),R=.01+(1.-pow(1.-t,2.))*.9,w=(.045*(1.-t)+.008)*min(1.,.25+t*9.),k=(1.-t*t)*min(1.,t*9.);
    a=max(a,k*(1.-smoothstep(w*.7,w,abs(r-R))));
    a=max(a,k*.6*(1.-smoothstep(w*.5,w*.8,abs(r-R*.55))));
  }
  if(a<.02)discard;
  gl_FragColor=vec4(.97,1.,1.,a*.95);
  #include <colorspace_fragment>
}`,
  }));
  constructor() {
    this.g.visible = false;
  }
  /** x och z räknas från skålens mitt. */
  klunk(x: number, z: number) {
    this.droppar[this.nr++ % DROPPAR].set(x, z, 0);
  }
  steg(dt: number) {
    for (const q of this.droppar) q.z += dt;
    this.g.visible = this.droppar.some((q) => q.z < RINGTID);
  }
}

/** Vattenskålarna där spelet sparas. Tassen vänder sig alltid mot kameran, så att den syns varifrån man än kommer. Den är ljus och blir guld när spelet har sparats där. Så länge den är ljus vinkar den åt hundar som är nära. */
export function vattenskalar(vy: Varldsvy) {
  const skal = skalform(), former = [LJUS, GULD].map(tassen), ringar = new Vattenringar();
  vy.rot.add(ringar.g);
  vy.uppdatera.push((_, dt) => ringar.steg(dt));
  vy.klunk = (x, y, z) => {
    const s = vy.v.bana.skalar.reduce((a, b) => (Math.hypot(skalX(a) - x, a.z - z) < Math.hypot(skalX(b) - x, b.z - z) ? a : b)), mx = skalX(s);
    ringar.g.position.set(mx, s.y + SKAL.hojd - 0.052, s.z);
    ringar.klunk(x - mx, z - s.z);
    // Några små droppar skvätter upp, inåt mot skålens mitt.
    for (let i = 0; i < 3; i++) vy.kasta(x, y - 0.02, z, (mx - x) * 1.4 + (Math.random() - 0.5) * 1.6, 1.6 + Math.random() * 1.2, (s.z - z) * 1.4 + (Math.random() - 0.5) * 1.6, i ? '#d9f2ff' : '#ffffff', 0.3 + Math.random() * 0.15);
  };
  vy.v.bana.skalar.forEach((s, i) => {
    const x = skalX(s), g = vy.lagg(sak(skal), x, s.y, s.z), vridd = new THREE.Group(), [ljus, guld] = former.map((f) => utanSkugga(new THREE.Mesh(f, malat)));
    vridd.add(ljus, guld);
    g.add(vridd);
    for (const m of [ljus, guld]) m.onBeforeRender = (_r, _s, kam) => void (vridd.rotation.y = Math.atan2(kam.matrixWorld.elements[12] - x, kam.matrixWorld.elements[14] - s.z));
    let fram = i <= vy.v.skal ? 1 : 0, lust = 0;
    vy.uppdatera.push((t, dt) => {
      fram = i <= vy.v.skal ? Math.min(1, fram + dt * 2.2) : 0;
      ljus.visible = fram < 0.4;
      guld.visible = fram > 0;
      lust += ((!fram && vy.lockar(x, s.z, 9) ? 1 : 0) - lust) * Math.min(1, dt * 5);
      ytan(ljus, 1 + lust * Math.max(0, Math.sin(t * 5)) * 0.16);
      // Guldtassen poppar fram ur sidan med en liten översläng.
      ytan(guld, fram < 1 ? Math.sin(fram * P * 0.5) + Math.sin(fram * P) * 0.35 : 1);
    });
  });
}
