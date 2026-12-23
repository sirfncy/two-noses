import * as THREE from 'three';
import { farga } from './former';
import { type Ring, tassmarke, type Vem } from './ringar';
import type { Varldsvy } from './varldsvy';

type P2 = [number, number];
const platt = (genom = false) => new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, ...(genom ? { transparent: true, depthWrite: false } : {}) });
/** En tass på marken som kommer och går: ställ dig här. */
export class Golvtass {
  readonly m: THREE.Mesh;
  private syns = 0;
  constructor(vy: Varldsvy, vem: Vem, x: number, y: number, z: number, private s = 1.15) {
    this.m = new THREE.Mesh(tassmarke(vem), platt());
    this.m.renderOrder = 1;
    this.m.position.set(x, y + 0.04, z);
    this.m.visible = false;
    vy.rot.add(this.m);
  }
  rita(t: number, dt: number, visa: boolean) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 8);
    this.m.visible = this.syns > 0.03;
    this.m.scale.setScalar(this.s * this.syns * (1 + Math.sin(t * 3.1) * 0.05));
  }
}

/** Punkter runt en fyrkant med runda hörn: x, z och åt vilket håll sidan vetter. `a` är halva bredden och `r` hörnens radie. */
export function fyrkant(a: number, r: number, n: number): [number, number, number, number][] {
  const rak = 2 * (a - r), del = rak + (Math.PI / 2) * r;
  return Array.from({ length: n }, (_, i) => {
    const s = (i / n) * 4 * del, sida = Math.floor(s / del), k = s - sida * del, v = Math.max(0, (k - rak) / r);
    let q: [number, number, number, number] = k < rak ? [k - (a - r), a, 0, 1] : [a - r + Math.sin(v) * r, a - r + Math.cos(v) * r, Math.sin(v), Math.cos(v)];
    for (let j = 0; j < sida; j++) q = [q[1], -q[0], q[3], -q[2]];
    return q;
  });
}
/** Ett märke i isen där något passar: en streckad kant, lika stor som det som ska stå där. */
export class Golvram {
  readonly m: THREE.Mesh;
  private syns = 0;
  constructor(vy: Varldsvy, b: number, x: number, y: number, z: number) {
    const n = 96, p = fyrkant(b / 2 + 0.02, b * 0.16, n), P: number[] = [], I: number[] = [];
    const rad = (ut: number) => p.map(([px, pz, nx, nz]): P2 => [px + nx * ut, pz + nz * ut]);
    const [inre, yttre] = [rad(-0.12), rad(0.02)];
    for (let i = 0; i < n; i++) P.push(inre[i][0], 0, inre[i][1], yttre[i][0], 0, yttre[i][1]);
    for (let i = 0; i < n; i++) if (i % 8 < 5) { const a = i * 2, c = ((i + 1) % n) * 2; I.push(a, a + 1, c, c, a + 1, c + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setIndex(I);
    this.m = new THREE.Mesh(farga(g, '#ffffff'), platt(true));
    this.m.position.set(x, y + 0.045, z);
    this.m.renderOrder = 1;
    this.m.visible = false;
    vy.rot.add(this.m);
  }
  rita(t: number, dt: number, visa: boolean) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 7);
    this.m.visible = this.syns > 0.03;
    (this.m.material as THREE.MeshBasicMaterial).opacity = this.syns * (0.72 + 0.2 * Math.sin(t * 2.2));
  }
}

/** En ring som ligger på snö. Den vita kanten syns inte där, så ringen får en mjuk blå skugga under sig. De bitar som ännu är tomma är också ljusa, och under dem ligger ett band i hundens färg. */
export function paSno(q: Ring) {
  const u = (q.g.material as THREE.ShaderMaterial).uniforms, s = u.R.value * 2.8 + 1.6;
  const skugga = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { fv: u.fv, fh: u.fh, R: u.R, hur: u.hur, puls: u.puls, haller: u.haller, syns: u.syns, dn: u.dn, dl: u.dl },
    vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xz;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform vec3 fv,fh;uniform float R,hur,puls,haller,syns,dn,dl;varying vec2 vP;varying float vD;
void main(){
  float r=length(vP),R1=R*(1.-.14*puls*step(hur,1.5)-.05*haller);
  float a=.5*(1.-smoothstep(.06,.42,abs(r-R1)))+.13*(1.-smoothstep(R1-.2,R1+.2,r));
  vec4 c=mix(vec4(.05,.15,.42,a),vec4(mix(fv,fh,smoothstep(-.04,.04,vP.x)),.94),step(1.5,hur)*(1.-smoothstep(.2,.225,abs(r-R))));
  gl_FragColor=vec4(c.rgb,c.a*syns*(1.-smoothstep(dn,dl,vD)));
  #include <colorspace_fragment>
}`,
  }));
  skugga.position.y = -0.012;
  q.g.add(skugga);
  return q;
}
