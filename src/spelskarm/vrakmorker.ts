import * as THREE from 'three';
import { LUCKOR, VRAK, type Ubat } from '../regler/vraket';
import { BRUS, tiden } from './former';
import type { Ubatsform } from './ubat';
import type { Varldsvy } from './varldsvy';

/** Mörkret ritas efter allt i rummen men före pilarna, knapparna och ekolodets vågor. */
const ORDNING = 6.5;
/** Ljuset är platt, som i ett dockhus: det räknas ut i ett plan genom rummen, lite bakom ubåten. */
const PLANET = VRAK.z - 0.8;
/** Så långt når lampan, i meter, och så bred är den åt varje håll, i radianer. Den tonar ut mellan talen. */
export const SKEN = { langst: [8, 13.5], halv: [0.2, 0.37] } as const;
/** Det varma solskenet uppe i hörnet ligger ovanpå hela bilden. I mörkret syns det inte. */
const solhornet = (syns: number) => { if (typeof document !== 'undefined') document.getElementById('stamning')!.style.opacity = syns > 0.999 ? '' : syns.toFixed(3); };
const f = (v: number) => v.toFixed(3);

/**
 * Det svarta i vraket: ett mörker över hela bilden med hål där lampan lyser och runt ubåtens kupoler. Därför blir allt mörkt, även havet utanför, fönstren, fiskarna och benen.
 * Ljuset stannar vid golven och väggarna. Det går bara vidare genom öppningarna, och bara när dörren är öppen.
 */
export class Vrakmorker {
  private u = { tid: tiden, dunkel: { value: 0 }, inv: { value: new THREE.Matrix4() }, oga: { value: new THREE.Vector3() }, lampan: { value: new THREE.Vector4() }, kup: { value: new THREE.Vector4() }, vrak: { value: new THREE.Vector4() }, spets: { value: new THREE.Vector3() }, rot: { value: new THREE.Vector2() }, dorr: { value: new THREE.Vector4() } };
  private m: THREE.Mesh;
  private glitter: Glitter;
  /** Hur mörkt det är just nu, 0 till 1. */
  private d = 0;

  constructor(vy: Varldsvy, private ubat: Ubat) {
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, uniforms: this.u,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `${BRUS}uniform float tid,dunkel;uniform mat4 inv;uniform vec3 oga;uniform vec4 lampan,kup,vrak,dorr;uniform vec3 spets;uniform vec2 rot;varying vec2 vP;
vec2 inne(vec2 p){p-=vrak.xy;return vec2(p.x*vrak.z+p.y*vrak.w,p.y*vrak.z-p.x*vrak.w);}
// Hur mycket ljus som kommer förbi en vägg vid k, om det korsar den vid s: mitt och halv är öppningen, och bort hur långt bakom väggen punkten ligger.
float vagg(float a,float b,float k,float s,float mitt,float halv,float oppen){if((a-k)*(b-k)>=0.)return 1.;return mix(1.,(1.-smoothstep(halv-.3,halv+.12,abs(s-mitt)))*oppen,smoothstep(.12,.5,abs(b-k)));}
void main(){vec4 q=inv*vec4(vP,1.,1.);vec3 r=q.xyz/q.w-oga;vec2 p=oga.xy+r.xy*(${f(PLANET)}-oga.z)/min(r.z,-.001);
vec2 l=p-lampan.xy;float lr=length(l),lv=atan(l.y,l.x)-lampan.z;lv=abs(atan(sin(lv),cos(lv)))+.03*(n3(vec3(p*.7,tid*.35))-.5);
float ljus=(1.-smoothstep(${f(SKEN.halv[0])},${f(SKEN.halv[1])},lv))*(1.-smoothstep(${f(SKEN.langst[0])},${f(SKEN.langst[1])},lr))*smoothstep(.0,.5,lr)*lampan.w;
if(ljus>.001){vec2 a=inne(lampan.xy),b=inne(p),d=b-a;d+=step(abs(d),vec2(1e-4))*1e-4;
vec2 w1=a+d*((${f(LUCKOR[0].u)}-a.x)/d.x),w2=a+d*((5.-a.x)/d.x),w3=a+d*((${f(-VRAK.halv)}-a.x)/d.x),g1=a+d*((5.8-a.y)/d.y);
ljus*=vagg(a.x,b.x,${f(LUCKOR[0].u)},w1.y,w1.y<5.8?3.1:8.5,2.1,w1.y<5.8?dorr.x:dorr.z)*vagg(a.x,b.x,5.,w2.y,w2.y<5.8?3.1:8.5,2.1,1.)*vagg(a.x,b.x,${f(-VRAK.halv)},w3.y,8.6,2.,dorr.w)*vagg(a.x,b.x,16.,0.,9.,1.,0.);
ljus*=vagg(a.y,b.y,5.8,g1.x,${f(LUCKOR[1].u)},2.9,dorr.y)*vagg(a.y,b.y,11.4,0.,9.,1.,0.)*vagg(a.y,b.y,0.1,0.,9.,1.,0.);}
// Skenet runt kupolerna, och lite svagare runt resten av båten.
vec2 k=p-kup.xy;float langs=dot(k,kup.zw),bred=length(k-kup.zw*clamp(langs,-.85,.85)),hel=length(k-kup.zw*clamp(langs,-2.6,2.1)+vec2(0.,.55));
float sken=max(1.-smoothstep(.85,2.,bred),.62*(1.-smoothstep(.95,2.1,hel)));
// Bläckfiskens arm lyser själv, från dörren ut till spetsen.
vec2 ar=spets.xy-rot,av=p-rot;sken=max(sken,.92*spets.z*(1.-smoothstep(.55,1.6,length(av-ar*clamp(dot(av,ar)/max(dot(ar,ar),.01),0.,1.)))));
gl_FragColor=vec4(.001,.004,.011,dunkel*.985*(1.-max(ljus,sken)));
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = ORDNING;
    // När världen släpps kommer solskenet tillbaka.
    this.m.geometry.addEventListener('dispose', () => solhornet(1));
    this.glitter = new Glitter(vy, ubat);
    vy.rot.add(this.m, this.glitter.m);
  }

  /** Bläckfiskens arm som är framme: var den kommer ut och var spetsen är, i världen, och hur starkt den lyser. */
  readonly arm = { rot: new THREE.Vector3(), spets: new THREE.Vector3(), styrka: 0 };
  get styrka() {
    return this.d;
  }
  /** `mal` är hur mörkt det ska bli. Mörkret kommer och går mjukt. */
  rita(kam: THREE.PerspectiveCamera, form: Ubatsform, mal: number, dt: number) {
    const { u, ubat: b, d: fore } = this;
    this.d += Math.max(-dt * 0.9, Math.min(dt * 0.9, mal - this.d));
    this.m.visible = this.d > 0.002;
    this.glitter.rita(this.d);
    if (fore !== this.d) solhornet(1 - this.d);
    if (!this.m.visible) return;
    u.dunkel.value = this.d * this.d * (3 - 2 * this.d);
    kam.updateMatrixWorld();
    u.inv.value.multiplyMatrices(kam.matrixWorld, kam.projectionMatrixInverse);
    u.oga.value.copy(kam.position);
    u.lampan.value.set(form.ljus.x, form.ljus.y, b.lampa, form.ljusstyrka);
    const a = form.kropp.localToWorld(new THREE.Vector3(0, 0.78, 1.15)), c = form.kropp.localToWorld(new THREE.Vector3(0, 0.78, -0.55)), l = Math.hypot(a.x - c.x, a.y - c.y) || 1;
    u.kup.value.set((a.x + c.x) / 2, (a.y + c.y) / 2, (a.x - c.x) / l, (a.y - c.y) / l);
    u.vrak.value.set(VRAK.x + b.glid.x, VRAK.y + b.glid.y, Math.cos(b.rull), Math.sin(b.rull));
    // Armen är närmare kameran än planet som ljuset räknas ut i.
    const { rot, spets, styrka } = this.arm, platt = (p: THREE.Vector3): [number, number] => { const k = (PLANET - kam.position.z) / (p.z - kam.position.z); return [kam.position.x + (p.x - kam.position.x) * k, kam.position.y + (p.y - kam.position.y) * k]; };
    if (styrka > 0) u.rot.value.set(...platt(rot)), u.spets.value.set(...platt(spets), styrka);
    else u.spets.value.z = 0;
    u.dorr.value.set(b.luckor[0].oppen, b.luckor[1].oppen, b.luckor[2].oppen, b.luckor[3].oppen);
  }
}

/** Ett mycket svagt glitter där benen är, så att man anar dem i mörkret. Det andas sakta och blinkar aldrig. */
class Glitter {
  readonly m: THREE.Points;
  private plats: THREE.BufferAttribute;
  private syns: THREE.BufferAttribute;
  private n: { slag: 'godis' | 'ben'; n: number }[];
  constructor(private vy: Varldsvy, ubat: Ubat) {
    this.n = [...ubat.plan.godis.map((g) => ({ slag: 'godis' as const, n: g.n })), { slag: 'ben', n: ubat.plan.ben }];
    const g = new THREE.BufferGeometry(), v = (k: number) => new THREE.BufferAttribute(new Float32Array(this.n.length * k), k).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', (this.plats = v(3)));
    g.setAttribute('syns', (this.syns = v(1)));
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { tid: tiden, styrka: { value: 0 }, hojd: { value: 1 } },
      vertexShader: 'attribute float syns;uniform float tid,styrka,hojd;varying float vA;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=.4*hojd*projectionMatrix[1][1]/gl_Position.w;vA=syns*styrka*(.26+.1*sin(tid*1.7+position.x*2.3+position.y));}',
      fragmentShader: `varying float vA;void main(){vec2 q=abs(gl_PointCoord*2.-1.);float r=length(q),s=max(0.,1.-r),k=.9*pow(s,4.)+s*.11/(.11+min(q.x,q.y)*3.4);gl_FragColor=vec4(vec3(1.,.9,.62)*k*vA,1.);
#include <colorspace_fragment>
}`,
    }));
    const matt = new THREE.Vector2();
    this.m.onBeforeRender = (b) => void ((this.m.material as THREE.ShaderMaterial).uniforms.hojd.value = b.getDrawingBufferSize(matt).y);
    this.m.frustumCulled = false;
    this.m.renderOrder = ORDNING + 0.1;
  }
  rita(dunkel: number) {
    const mat = this.m.material as THREE.ShaderMaterial, { v } = this.vy;
    this.m.visible = dunkel > 0.02;
    if (!this.m.visible) return;
    mat.uniforms.styrka.value = dunkel;
    this.n.forEach((q, i) => {
      const p = this.vy.egenplats(q.slag, q.n), kvar = !!p && !v[q.slag].has(q.n);
      this.syns.setX(i, kvar ? 1 : 0);
      if (p) this.plats.setXYZ(i, p[0], p[1] + (q.slag === 'ben' ? 0 : 0.1), p[2]);
    });
    this.plats.needsUpdate = this.syns.needsUpdate = true;
  }
}
