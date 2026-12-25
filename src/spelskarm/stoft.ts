import * as THREE from 'three';
import { BRUS, dimma } from './former';
import type { Bilden } from './kapitelvy';
import type { Manmark } from './manmark';

/** Månens stoft: puffarna som blir hängande i luften, och avtrycken som tassarna lämnar efter sig. */
const { sin, cos, exp, hypot, atan2, min, PI } = Math;
interface Puff { p: THREE.Vector3; v: THREE.Vector3; t: number; liv: number; s: number }

/** Stoftet väger nästan ingenting. Det far iväg, saktar in och hänger kvar medan det löses upp. Allt ritas i ett enda anrop. */
export class Stoft {
  readonly m: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private alla: Puff[];
  private fas: THREE.InstancedBufferAttribute;
  private farg: THREE.InstancedBufferAttribute;
  private n = 0;
  /** Hur fort det faller. Snö väger lite, och stoftet på månen ingenting alls. */
  fall = 0;
  constructor(antal = 130) {
    this.alla = Array.from({ length: antal }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9, liv: 1, s: 0 }));
    this.fas = new THREE.InstancedBufferAttribute(new Float32Array(antal * 2), 2);
    this.farg = new THREE.InstancedBufferAttribute(new Float32Array(antal * 3), 3);
    const g = new THREE.PlaneGeometry(2, 2);
    g.setAttribute('fas', this.fas).setAttribute('ton', this.farg);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
      // Molnet vänds mot kameran och räknas som lite närmare än det är, så att marken inte skär av det.
      vertexShader: `attribute vec2 fas;attribute vec3 ton;varying vec2 vP,vFas;varying vec3 vT;varying float vD;
void main(){vP=position.xy;vFas=fas;vT=ton;float s=instanceMatrix[0][0];vec4 mv=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);mv.xy+=position.xy*s;vD=-mv.z;
vec4 p=projectionMatrix*mv,q=projectionMatrix*(mv+vec4(0.,0.,s*.8,0.));p.z=q.z/q.w*p.w;gl_Position=p;}`,
      fragmentShader: `${BRUS}uniform vec3 df;uniform float dn,dl;varying vec2 vP,vFas;varying vec3 vT;varying float vD;
void main(){float f=vFas.x,fro=vFas.y;vec2 p=vP*1.06;float d=length(p*vec2(1.,1.25))-.42;
for(int i=0;i<6;i++){float n=float(i),a=n*2.4+fro*6.28,r1=fract(sin(fro*91.+n*37.)*43.),r2=fract(sin(fro*57.+n*21.)*71.);d=min(d,length(p-vec2(cos(a),sin(a)*.7-.06)*(.2+.36*r1))-(.2+.22*r2));}
d+=(n3(vec3(vP*2.7+fro*9.,fro*5.+f*.9))-.5)*.34;
float hal=n3(vec3(vP*2.1-fro*7.,f*1.3+fro*3.)),bort=f*f*1.05;
float a=(1.-smoothstep(-.17,.03,d))*smoothstep(bort-.34,bort,hal)*(1.-smoothstep(.8,1.,f));
if(a<.012)discard;
float ljus=smoothstep(-.6,.65,vP.y-vP.x*.4+(hal-.5)*.6);
gl_FragColor=vec4(mix(mix(vT*vec3(.7,.69,.82),vT,ljus),df,smoothstep(dn,dl,vD)),a*.8);
#include <colorspace_fragment>
}`,
    }), antal);
    this.m.frustumCulled = false;
    this.m.renderOrder = 3;
  }
  puff(p: THREE.Vector3, v: readonly [number, number, number], s: number, liv: number, farg: string) {
    const i = this.n++ % this.alla.length, q = this.alla[i];
    Object.assign(q, { t: 0, liv: liv * 1.7, s: s * 1.4 });
    q.p.copy(p);
    q.v.set(...v);
    new THREE.Color(farg).toArray(this.farg.array, i * 3);
    this.fas.array[i * 2 + 1] = (this.n * 0.618) % 1;
    this.farg.needsUpdate = true;
  }
  /** En låg krans av stoft längs marken, som när någon landar. */
  krans(x: number, y: number, z: number, antal: number, r: number, fart: number, s: number, liv: number, farg = '#dfe2f2') {
    for (let i = 0; i < antal; i++) {
      const v = ((i + (this.n % 7) * 0.13) / antal) * 2 * PI, k = 0.75 + ((i * 0.618) % 1) * 0.5;
      this.puff(PUNKT.set(x + sin(v) * r, y + s * 0.35, z + cos(v) * r), [sin(v) * fart * k, 0.25 * fart * (1.2 - k * 0.6), cos(v) * fart * k], s * k, liv * k, farg);
    }
  }
  /** Allt försvinner på en gång, när bilden byts. */
  tom() {
    for (const q of this.alla) q.t = q.liv;
  }
  steg(dt: number) {
    this.m.visible = this.alla.some((q) => q.t < q.liv);
    if (!this.m.visible) return;
    const broms = exp(-dt * 2.1);
    this.alla.forEach((q, i) => {
      q.t += dt;
      q.v.y -= this.fall * dt;
      q.p.addScaledVector(q.v, dt);
      q.v.multiplyScalar(broms);
      const f = min(1, q.t / q.liv), s = f < 1 ? q.s * (0.4 + 0.75 * (1 - exp(-7 * f)) + 0.15 * f) : 0;
      this.fas.array[i * 2] = f;
      this.m.setMatrixAt(i, M.makeScale(s, s, s).setPosition(q.p));
    });
    this.fas.needsUpdate = this.m.instanceMatrix.needsUpdate = true;
  }
}
const PUNKT = new THREE.Vector3(), M = new THREE.Matrix4();

/** Så många avtryck får plats. Det räcker till hela kapitlet, så att de ligger kvar överallt: här finns inget väder som suddar ut dem. */
const SPAR = 5200;
/** Ett avtryck som fanns redan före hundarna: platsen, riktningen, halva längden och om det är en vänsterfot (−1) eller en högerfot (1). */
export type Gammalt = [x: number, z: number, vinkel: number, s: number, sida: number];
/** Avtrycken i stoftet, allihop i ett ritanrop. De är nedtryckta: skuggan ligger på solens sida och en ljus kant på den andra. */
export class Avtryck {
  readonly m: THREE.InstancedMesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private n = 0;
  private fasta: number;
  /** Vad det är för avtryck: 0 är en tass, −1 och 1 en vänster och en höger stövel och 2 ett hjul. */
  private typ = new THREE.InstancedBufferAttribute(new Float32Array(SPAR), 1);
  private hund = [0, 1].map(() => ({ x: 1e3, z: 1e3, sida: 1, luft: 0 }));
  constructor(private mark: Pick<Manmark, 'yta'>, private stoft: Stoft, gamla: Gammalt[] = []) {
    const form = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
    form.setAttribute('typ', this.typ);
    this.m = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { dn: dimma.nara, dl: dimma.langt },
      vertexShader: `attribute float typ;varying vec2 vP,vL;varying float vD,vT;void main(){vT=typ;vP=vec2(position.x,-position.z);vec3 sol=vec3(-.78,0.,.62);vL=vec2(dot(sol,normalize(instanceMatrix[0].xyz)),-dot(sol,normalize(instanceMatrix[2].xyz)));
vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `uniform float dn,dl;varying vec2 vP,vL;varying float vD,vT;
float oval(vec2 p,vec2 c,vec2 r,float v){p-=c;p=vec2(p.x*cos(v)+p.y*sin(v),p.y*cos(v)-p.x*sin(v));return (length(p/r)-1.)*min(r.x,r.y);}
float tass(vec2 p){float x=abs(p.x);float d=oval(vec2(x,p.y),vec2(.13,-.36),vec2(.3,.27),-.5);d=min(d,oval(p,vec2(0.,-.24),vec2(.27,.25),0.));d=min(d,oval(vec2(x,p.y),vec2(.21,.5),vec2(.165,.235),-.12));return min(d,oval(vec2(x,p.y),vec2(.6,.14),vec2(.15,.22),-.45));}
float stovel(vec2 p){p.x*=vT;p.x-=.05*smoothstep(-.5,.6,p.y);float d=oval(p,vec2(0.,.33),vec2(.36,.56),-.08),e=oval(p,vec2(-.02,-.6),vec2(.29,.3),0.),h=clamp(.5+(e-d)/.36,0.,1.);return mix(e,d,h)-.09*h*(1.-h);}
// Hjulet rullar ett band med korslagda ribbor, lika långt som rutan så att bitarna hänger ihop.
float hjul(vec2 p){float x=abs(p.x),k=abs(fract(p.y*2.+x*1.5)-.5)-.17;return max(max(x-.66,k*.42),abs(p.y)-1.);}
float form(vec2 p){return vT>1.5?hjul(p):abs(vT)>.5?stovel(p):tass(p);}
void main(){float d=form(vP),inne=1.-smoothstep(-.03,.03,d),mot=1.-smoothstep(-.05,.05,form(vP+vL*.12)),bort=1.-smoothstep(dn,dl,vD);
float skugga=inne*(.36+.34*(1.-mot)),kant=(1.-inne)*mot;
if(vT>1.5){float ytter=1.-smoothstep(.6,.72,abs(vP.x));skugga=max(skugga*.8,ytter*.16);kant*=.8;}
else if(abs(vT)>.5){float rand=smoothstep(.2,.42,abs(fract(vP.y*4.6+.15)-.5))*smoothstep(-.03,-.12,d);skugga*=1.-.62*rand;kant=max(kant,inne*rand*.5);}
gl_FragColor=vec4(vec3(.2,.19,.42)*skugga*.55+vec3(.5,.5,.56)*kant*.34,skugga)*bort;}`,
    }), SPAR);
    this.m.frustumCulled = false;
    this.m.renderOrder = 1;
    this.m.count = 0;
    for (const [x, z, vinkel, s, sida] of gamla) this.tass(x, z, vinkel, s, sida);
    this.fasta = this.n;
  }
  /** Ett avtryck, vänt åt det håll hunden går. De gamla skrivs aldrig över. */
  tass(x: number, z: number, vinkel: number, s: number, typ = 0) {
    const { mark, m } = this, y = mark.yta(x, z), e = 0.16;
    if (y === null) return;
    const [a, b, c, d] = [mark.yta(x + e, z), mark.yta(x - e, z), mark.yta(x, z + e), mark.yta(x, z - e)];
    if (a === null || b === null || c === null || d === null) return;
    UPP.set((b - a) / (2 * e), 1, (d - c) / (2 * e)).normalize();
    HOGER.crossVectors(UPP, BAK.set(-sin(vinkel), 0, -cos(vinkel))).normalize();
    BAK.crossVectors(HOGER, UPP);
    M.makeBasis(HOGER, UPP, BAK).scale(PUNKT.set(s, s, s)).setPosition(x, y + 0.012, z);
    const nr = this.n < SPAR ? this.n : this.fasta + ((this.n - this.fasta) % (SPAR - this.fasta));
    this.n++;
    m.setMatrixAt(nr, M);
    this.typ.setX(nr, typ);
    m.count = min(SPAR, this.n);
    // Bara det nya avtrycket skickas till grafikkortet.
    m.instanceMatrix.addUpdateRange(nr * 16, 16);
    this.typ.addUpdateRange(nr, 1);
    m.instanceMatrix.needsUpdate = this.typ.needsUpdate = true;
  }
  /** Följer hundarna i bilden: ett avtryck för varje steg, och fyra på en gång med en krans av stoft när någon landar. */
  rita(bild: Bilden, dt: number, pa: (i: number) => boolean, stor: (i: number) => boolean, fart: (i: number) => number) {
    bild.hundar.forEach((h, i) => {
      const q = this.hund[i], { x, y, z } = h.f.g.position, S = stor(i), nere = pa(i);
      if (!nere) {
        // Avstampet river upp lite stoft bakom hunden.
        if (!q.luft && hypot(x - q.x, z - q.z) < 2) this.stoft.krans(x, y, z, 3, 0.2, 0.7, S ? 0.24 : 0.17, 0.8);
        q.luft += dt;
        q.x = x;
        q.z = z;
        return;
      }
      const v = h.f.g.rotation.y, bred = S ? 0.17 : 0.12, storlek = S ? 0.205 : 0.15;
      if (q.luft > 0.25) {
        const kraft = min(1, q.luft / 1.1), lang = S ? 0.36 : 0.26;
        for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) this.tass(x + cos(v) * a * bred * 1.2 + sin(v) * b * lang, z - sin(v) * a * bred * 1.2 + cos(v) * b * lang, v + a * 0.12, storlek);
        this.stoft.krans(x, y, z, 5 + Math.round(kraft * 5), S ? 0.42 : 0.3, 1.1 + kraft * 1.5, (S ? 0.34 : 0.25) * (0.6 + kraft * 0.4), 1 + kraft * 0.7);
        Object.assign(q, { x, z });
      }
      q.luft = 0;
      const dx = x - q.x, dz = z - q.z, langd = hypot(dx, dz);
      if (langd > 3) Object.assign(q, { x, z });
      else if (langd > (S ? 0.52 : 0.4)) {
        const w = atan2(dx, dz);
        q.sida *= -1;
        this.tass(x + cos(w) * q.sida * bred, z - sin(w) * q.sida * bred, w, storlek);
        if (fart(i) > 4 && q.sida > 0) this.stoft.puff(PUNKT.set(x - sin(w) * 0.35, y + 0.08, z - cos(w) * 0.35), [-sin(w) * 0.6, 0.35, -cos(w) * 0.6], S ? 0.19 : 0.14, 0.75, '#d5d8ea');
        Object.assign(q, { x, z });
      }
    });
  }
}
const UPP = new THREE.Vector3(), BAK = new THREE.Vector3(), HOGER = new THREE.Vector3();
