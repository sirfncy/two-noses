import * as THREE from 'three';
import type { Fjallet } from '../regler/fjallet';
import type { Handelse } from '../regler/varld';
import type { Klumpar } from './fjallflock';
import type { Fjallhundar } from './fjallhund';
import { Golvtass } from './fjalltecken';
import { BRUS, dimma, slump, tiden } from './former';
import type { Hund } from './hund';
import { avsno, snonat } from './snovy';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); };
/** Hur hårt det blåser där hundarna är, från 0 till 1. Kameran, diset och snöfallet läser det. */
export const storm = { value: 0 };

/** Vinden viker av runt den stora: `hund` är platsen och hur mycket den tar emot. Bakom den blir det ett lugnt spår. */
const VIKER = 'uniform vec4 hund;float bakom(float z,float y){float b=hund.w*smoothstep(hund.z-3.6,hund.z+.5,z)*(1.-.35*smoothstep(3.,10.,z-hund.z))*(1.-smoothstep(1.5,3.4,y-hund.y));return b*b;}';
/** Kastbyn: var dess vägg av snö är just nu, och hur tät den är. */
const vagg = { value: new THREE.Vector2(0, 0) };
const uniformer = { tid: tiden, kraft: storm, vagg, hund: { value: new THREE.Vector4(0, 0, 0, 0) }, df: dimma.farg, dn: dimma.nara, dl: dimma.langt };

/** Vita streck som far med vinden. Vart och ett håller sig på sin sida om den stora, hela vägen. Vissa slår en kullerbytta bort från hunden, vänd mot kameran så att man ser hela slingan. */
function strecken(y0: number, [fran, till]: [number, number], antal = 30, delar = 34): THREE.Mesh {
  const led: number[] = [], fro: number[] = [], I: number[] = [];
  for (let n = 0; n < antal; n++) {
    const bas = led.length / 2;
    for (let i = 0; i <= delar; i++) for (const s of [-1, 1]) led.push(i / delar, s), fro.push((n + 0.5) / antal, slump(n, 2), slump(n, 3), slump(n, 4));
    for (let i = 0; i < delar; i++) { const a = bas + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  const g = new THREE.BufferGeometry().setAttribute('led', new THREE.Float32BufferAttribute(led, 2)).setAttribute('fro', new THREE.Float32BufferAttribute(fro, 4)).setIndex(I);
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((led.length / 2) * 3), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: uniformer,
    vertexShader: `attribute vec4 fro;attribute vec2 led;uniform float tid,kraft;varying vec2 vL;varying float vA,vZ;${VIKER}
vec3 vag(float s){float sl=step(.42,fro.w),a0=.3+.28*fro.z,k=clamp((s-a0)/.19,0.,1.),a=k*6.2832*sl,r=.36+.36*fro.y,f=(s-sl*k*.14)/(1.-sl*.14);
vec3 p=vec3((fro.x-.5)*27.+sin(s*6.+fro.z*30.)*.45,${y0.toFixed(2)}+.3+sl*.4+2.3*fro.y*fro.y+sin(s*8.+fro.w*30.)*.14,mix(${fran.toFixed(1)},${till.toFixed(1)},f));
float sida=(fro.x-.5)*27.<hund.x?-1.:1.,u=max((p.x-hund.x)*sida,0.);p.x+=sida*(sqrt(u*u+2.2*bakom(p.z,p.y))-u);
p+=vec3(sida*(1.-cos(a)),-.62*sin(a),.78*sin(a))*r;return p;}
void main(){float t=fract(tid/(1.3+fro.w*.8+fro.z*.4)+fro.z*7.+fro.x*3.),l=.3,s=t*(1.+l)-led.x*l;vec4 m=viewMatrix*vec4(vag(s),1.),n=viewMatrix*vec4(vag(s+.005),1.);
vec2 d=normalize(n.xy-m.xy+vec2(1e-5,0.));m.xy+=vec2(-d.y,d.x)*led.y*.085*pow(max(0.,sin(3.1416*led.x)),.55);
vL=led;vZ=-m.z;vA=kraft*smoothstep(0.,.1,s)*(1.-smoothstep(.84,1.,s))*(.55+.45*fro.z);gl_Position=projectionMatrix*m;}`,
    // Vit i mitten med en blå kant, så att strecken syns även mot vit snö.
    fragmentShader: `uniform vec3 df;uniform float dn,dl;varying vec2 vL;varying float vA,vZ;
void main(){float k=abs(vL.y),karna=1.-smoothstep(.4,.62,k);float a=vA*mix(.42*(1.-smoothstep(.7,1.,k)),.95,karna)*(1.-smoothstep(dn,dl,vZ)*.7);if(a<.01)discard;gl_FragColor=vec4(mix(vec3(.36,.52,.86),vec3(1.),karna),a);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 6;
  return m;
}
/** Snö som ryker längs marken i långa stråk. */
function drevet(yta: (x: number, z: number) => number, y0: number, [fran, till]: [number, number]): THREE.Mesh {
  const g = new THREE.PlaneGeometry(29, till - fran, 40, Math.round((till - fran) * 1.6)).rotateX(-Math.PI / 2).translate(0, 0, (fran + till) / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = yta(p.getX(i), p.getZ(i)); p.setY(i, (Math.abs(y - y0) < 1.4 ? y : y0) + 0.07); }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: uniformer,
    vertexShader: 'varying vec3 vP;varying float vZ;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}',
    fragmentShader: `${BRUS}${VIKER}uniform vec3 df;uniform vec2 vagg;uniform float tid,kraft,dn,dl;varying vec3 vP;varying float vZ;
void main(){float b=bakom(vP.z,vP.y),d=vP.x-hund.x,q=d*d-1.5*b,la=1.-b*(1.-smoothstep(-.2,1.1,q)),x=hund.x+(d<0.?-1.:1.)*sqrt(max(q,0.));
float a=n3(vec3(x*1.1+sin(vP.z*.35+tid*.8)*.35,1.,vP.z*.19-tid*2.2)),c=n3(vec3(x*2.6,5.,vP.z*.33-tid*4.1)),e=n3(vec3(x*.3,9.,vP.z*.12-tid*1.1));
float t=smoothstep(.5,.86,a*.6+c*.42+e*.22-.1)*la*kraft;t*=smoothstep(${fran.toFixed(1)},${(fran + 2.4).toFixed(1)},vP.z)*(1.-smoothstep(${(till - 1.6).toFixed(1)},${till.toFixed(1)},vP.z));
// En vall av snö yr upp framför den som går först.
vec2 n=vP.xz-hund.xz;float vall=hund.w*exp(-pow((length(n*vec2(1.,1.25))-.95)/.34,2.))*smoothstep(.5,-.5,n.y)*(.55+.45*c)*kraft;
// Kastbyns vägg rullar fram längs marken.
float wz=vP.z-vagg.x-.55*sin(x*.8+tid*1.3)-1.1*(a-.5),w=min(vagg.y*exp(-pow(wz/(wz>0.?1.15:2.1),2.))*(.8+.5*c)*mix(la,1.,.35),.96);
// Där marken i bilden tar slut har den lagt sig, annars får den en rak kant.
w*=1.-smoothstep(${(till - 3.4).toFixed(1)},${(till - 0.2).toFixed(1)},vP.z);
// Längst fram ligger den i skugga, så att den syns mot allt det vita.
vec3 sno=mix(vec3(.985,.995,1.),vec3(.45,.61,.92),w*smoothstep(-.1,1.3,wz)*.95);
t=max(max(t*.86,vall*.8),w);if(t<.01)discard;gl_FragColor=vec4(mix(sno,df,smoothstep(dn,dl,vZ)*.8),t);
#include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 2;
  m.frustumCulled = false;
  return m;
}
/** Snön som packas ihop framför tassarna: en mjuk hästsko, högst framför bröstet. */
const snovallen = () => snonat([
  [[-0.66, -0.04, -0.3], [-0.54, 0.05, 0.34], 0.16, 0.3, 0.3], [[-0.54, 0.05, 0.34], [-0.06, 0.13, 0.68], 0.3, 0.42, 0.3], [[-0.06, 0.13, 0.68], [0.55, 0.05, 0.36], 0.42, 0.32, 0.3],
  [[0.55, 0.05, 0.36], [0.68, -0.04, -0.34], 0.32, 0.17, 0.3], [[0.08, 0.38, 0.6], [0.26, 0.34, 0.54], 0.2, 0.17, 0.26], [[-0.3, 0.24, 0.62], [-0.3, 0.24, 0.6], 0.2, 0.2, 0.26],
], [[-1.05, -0.14, -0.62], [1.1, 0.86, 1.3]], 0.08);

/** Blåsten i skaret: strecken, snön som ryker, tassarna som visar vem som går först och snön som packas på den stora. */
export class Blastvy {
  private f: Fjallet;
  private streck: THREE.Mesh;
  private drev: THREE.Mesh;
  private vall: THREE.Group;
  private tassar: Golvtass[];
  private knapp = new Handlingsknapp('skall', 0.95);
  private knappStor = new Handlingsknapp('klibb', 0.95);
  private yr = 0;
  private lyft = 0;
  private sprut = 0;
  private hade = 0;
  constructor(private vy: Varldsvy, yta: (x: number, z: number) => number, private klumpar: Klumpar, private hundarna: Fjallhundar) {
    const f = (this.f = vy.v.egna as Fjallet), { y, yta: [, , z0, z1] } = f.blast.d;
    this.streck = strecken(y, [z0 - 10, z1 + 6]);
    this.drev = drevet(yta, y, [z0 - 8.6, z1 + 2]);
    this.vall = avsno(snovallen(), 0.035);
    this.tassar = [new Golvtass(vy, 'klibb', 0, y, z1 + 0.1, 1.35), new Golvtass(vy, 'skall', 0, y, z1 + 1.6)];
    vy.rot.add(this.streck, this.drev, this.vall, this.knapp.g, this.knappStor.g);
  }

  handelse(h: Handelse) {
    const { rok } = this.hundarna, { v } = this.vy, stor = v.med('klibb'), liten = v.med('skall');
    if (h.typ === 'fjall:insnoad') {
      this.lyft = 1;
      for (let i = 0; i < 12; i++) { const a = slump(i, 61) * 6.3; rok.puff([h.x + Math.sin(a) * 0.6, h.y + 0.2 + slump(i, 62) * 0.8, h.z + Math.cos(a) * 0.5], [Math.sin(a) * 1.1, 0.6, Math.cos(a) * 1.1 + 1.5], 0.24 + slump(i, 63) * 0.16, 0.7, 0.75, 2, 1.5); }
    }
    if (h.typ === 'fjall:loss') {
      // Snön far iväg med vinden, rakt på den som står bakom.
      for (let i = 0; i < 26; i++) { const s = slump(i, 71) * 2 - 1; this.klumpar.kasta([h.x + s * 0.5, h.y + 0.25 + slump(i, 72) * 0.95, h.z - 0.5 + slump(i, 73) * 0.7], [h.x + s * (1.4 + slump(i, 74) * 2.4), h.y, h.z + 0.6 + slump(i, 75) * 4.6], 0.5 + slump(i, 76) * 1.1, 0.5 + slump(i, 77) * 0.35, 0.1 + slump(i, 78) * 0.13); }
      for (let i = 0; i < 18; i++) { const s = slump(i, 81) * 2 - 1; rok.puff([h.x + s * 0.45, h.y + 0.3 + slump(i, 82) * 0.9, h.z - 0.3], [s * 2.4, 1.2 + slump(i, 83) * 1.6, 2.5 + slump(i, 84) * 4], 0.3 + slump(i, 85) * 0.22, 0.85, 0.85, 2, 1.6); }
      this.hundarna.snoa(stor, 0.86);
      const L = v.hundar[liten];
      if (L.z > h.z && L.z - h.z < 2.4 && Math.abs(L.x - h.x) < 1.4) this.hundarna.snoa(liten);
    }
    if (h.typ === 'fjall:blasibort') {
      for (let i = 0; i < 12; i++) { const s = slump(i, 91) * 2 - 1; rok.puff([h.x + s * 0.35, h.y - 0.35 + slump(i, 92) * 0.5, h.z], [s * 1.6, 0.8 + slump(i, 93), 2 + slump(i, 94) * 3], 0.2 + slump(i, 95) * 0.14, 0.75, 0.8, 2, 1.5); }
      if (h.hund !== undefined) this.hundarna.snoa(h.hund, 2.5);
    }
    if (h.typ === 'fjall:bytar') {
      // Väggen slår i den som går först, och delar sig runt den när den står emot.
      for (let i = 0; i < 16; i++) { const s = slump(i, 101) * 2 - 1, k = Math.sign(s) || 1; rok.puff([h.x + s * 0.7, h.y + 0.15 + slump(i, 102) * 1.1, h.z - 0.7], [k * (1.6 + slump(i, 103) * 2.6), 0.5 + slump(i, 104) * 1.2, 1.5 + slump(i, 105) * 3], 0.28 + slump(i, 106) * 0.2, 0.7, 0.8, 2.2, 1.2); }
    }
    if (h.typ === 'fjall:stodemot') for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.3; rok.puff([h.x + Math.sin(a) * 0.4, h.y - 0.3, h.z + Math.cos(a) * 0.4], [Math.sin(a) * 1.5, 0.5, Math.cos(a) * 1.5], 0.14, 0.55, 0.7, 1.9, 1.5); }
    if (h.typ === 'fjall:mojnar' && this.hade > 0.2) this.hundarna.snoa(stor, 1.4);
  }

  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { v, film } = this.vy, B = this.f.blast, [, , z0, z1] = B.d.yta, i = v.med('klibb'), S = v.hundar[i], L = v.hundar[v.med('skall')], z = (S.z + L.z) / 2;
    // Det hörs och syns redan innan de är uppe ur tunneln.
    storm.value = B.kraft * mjukt((z1 + 6.5 - z) / 5) * mjukt((z - z0 + 15) / 4);
    this.streck.visible = this.drev.visible = storm.value > 0.01 && !film;
    const inne = S.z < z1 + 1.4 && S.z > z0 - 4 && Math.abs(S.y - B.d.y) < 2.2 ? 1 : 0, p = hundar[i].f.g.position, u = uniformer.hund.value;
    u.set(p.x, p.y, p.z, u.w + (inne - u.w) * Math.min(1, dt * 5));

    // Vallen växer medan den stora går, och får en knuff när den fastnar.
    this.lyft = Math.max(0, this.lyft - dt * 3.2);
    // Efter ett skall rasar den av. Den försvinner aldrig i ett enda steg.
    this.hade = Math.max(B.mojnar ? 0 : B.sno, this.hade - dt / 0.18);
    const s = mjukt(this.hade * 1.05), g = this.vall;
    g.visible = s > 0.02 && !film;
    g.position.copy(p);
    g.rotation.y = hundar[i].f.g.rotation.y;
    const studs = 1 + Math.sin(this.lyft * Math.PI) * 0.22;
    g.scale.set((0.55 + 0.5 * s) * studs, (0.12 + 1.05 * s ** 1.4) * studs, (0.62 + 0.42 * s) * studs);

    // Tassarna visar ordningen: den stora först, och den lilla tätt bakom.
    const uppe = !film && B.kraft === 1 && Math.abs(S.y - B.d.y) < 1.2 && z < z1 + 5, x = klam(S.x, -3, 2), vantar = uppe && S.z > z1 + 0.5;
    if (vantar) this.tassar[0].m.position.x += (x - this.tassar[0].m.position.x) * Math.min(1, dt * 4);
    this.tassar[0].rita(t, dt, vantar);
    const plats = vantar ? [this.tassar[0].m.position.x, z1 + 1.6] : [S.x, S.z + 1.45], q = this.tassar[1].m.position;
    if (Math.abs(q.z - plats[1]) > 2.5) q.set(plats[0], q.y, plats[1]);
    q.x += (plats[0] - q.x) * Math.min(1, dt * 14);
    q.z += (plats[1] - q.z) * Math.min(1, dt * 14);
    this.tassar[1].rita(t, dt, uppe && S.z > z0 && Math.hypot(L.x - plats[0], L.z - plats[1]) > 1.1);
    this.knapp.g.position.set(p.x + 0.1, p.y + 2.35 + Math.sin(t * 2.4) * 0.08, p.z - 0.2);
    this.knapp.rita(t, dt, !film && B.fast > 0.25, true);

    // Kastbyn: en vägg av snö som rullar fram, är framme när den tar i och far förbi. Knappen säger till den stora att ta spjärn.
    const by = !film && B.by ? B.by : 0, kvar = by / B.varnar;
    if (by) vagg.value.set(kvar < 1 ? S.z - 1 - 9 * (1 - kvar) : S.z - 0.6 + (by - B.varnar) * 9, mjukt(kvar * 4) * (kvar < 1 ? 1 : 1 - mjukt((by - B.varnar - 0.5) / 0.6)));
    else vagg.value.y = 0;
    this.yr = by ? this.yr + dt * (kvar < 1 ? 34 : 60) : 0;
    for (; this.yr > 1; this.yr--) {
      const x = S.x + (Math.random() * 2 - 1) * 8, z_ = kvar < 1 ? vagg.value.x + Math.random() : S.z - 2 - Math.random() * 4;
      if (Math.abs(x - S.x) < 1.1 && kvar >= 1) continue;
      this.hundarna.rok.puff([x, B.d.y + 0.15 + Math.random() * (0.5 + kvar), z_], [(Math.random() * 2 - 1) * 0.6, 0.3 + Math.random() * 0.8, 8 + Math.random() * 4], 0.34 + Math.random() * 0.34, 0.7, 0.85, 2, 0.6);
    }
    this.knappStor.g.position.set(p.x + 0.1, p.y + 2.35 + Math.sin(t * 2.4) * 0.08, p.z - 0.2);
    this.knappStor.rita(t, dt, by > 0.2 && !B.spjarn && !B.kastad, true);

    // Den lilla sparkar upp snö när den springer på stället.
    const [a, o] = [B.tar[v.med('skall')], B.tar[i]];
    this.sprut += dt * ((a > 0.4 && L.vz < -1 ? 22 : 0) + (o > 0.4 && S.vz < -0.5 ? 9 : 0) + (B.kastad && B.by ? 40 : 0));
    for (; this.sprut > 1; this.sprut--) {
      const h = B.kastad && B.by ? (Math.random() < 0.5 ? L : S) : a > 0.4 ? L : S, k = Math.random() * 2 - 1;
      this.hundarna.rok.puff([h.x + k * 0.3, h.y + 0.08, h.z + 0.2], [k * 0.8, 0.7 + Math.random() * 0.6, 3 + Math.random() * 2.5], 0.12 + Math.random() * 0.1, 0.5, 0.7, 2, 2);
    }
  }
}
