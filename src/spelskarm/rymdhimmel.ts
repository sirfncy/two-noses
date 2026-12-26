import * as THREE from 'three';
import { BRUS, glsl, slump, tiden } from './former';
import { skenet } from './rymdform';

/** Rymden: stjärnor, ett målat stjärnstråk och jorden som en blågrön kula. */
const { sin, cos, PI } = Math;
/** Vintergatans plan: den går från horisonten till vänster och uppåt till höger. */
const STRAKET = new THREE.Vector3(-0.2275, 0.9452, 0.234).normalize();

/** Stjärnor på insidan av en kula. De tindrar långsamt, var och en i sin egen takt. `bara` begränsar dem till det håll kameran tittar, ovanför horisonten: längre ner lyste de fram mellan kullarna och marken. */
export function stjarnor(antal: number, r: number, bara = false) {
  const g = new THREE.BufferGeometry(), lage: number[] = [], farg: number[] = [], hur: number[] = [], c = new THREE.Color(), hojd = { value: 1080 }, matt = new THREE.Vector2();
  // Stjärnstoftet i Vintergatan: många små prickar, tätast i mitten av stråket.
  for (let i = 0; i < antal * 1.4; i++) {
    const v = (slump(i, 21) - 0.5) * (bara ? 2.5 : PI * 2), ut = slump(i, 22) + slump(i, 23) + slump(i, 24) - 1.5, upp = Math.atan2(STRAKET.x * sin(v) + STRAKET.z * cos(v), STRAKET.y) + ut * 0.13;
    if (bara && upp < 0.02) continue;
    lage.push(-sin(v) * cos(upp) * r, sin(upp) * r, -cos(v) * cos(upp) * r);
    c.set(['#cfd0ff', '#ffffff', '#ffe6d2'][Math.floor(slump(i, 25) * 3)]).multiplyScalar(0.55 + slump(i, 26) * 0.45).toArray(farg, farg.length);
    hur.push(2.6 + slump(i, 27) * 2, slump(i, 28), 0);
  }
  for (let i = 0; i < antal; i++) {
    const v = bara ? (slump(i, 1) - 0.5) * 2.5 : slump(i, 1) * PI * 2, upp = bara ? 0.02 + slump(i, 2) ** 1.25 * 1.42 : Math.asin(slump(i, 2) * 2 - 1), stor = slump(i, 3);
    lage.push(-sin(v) * cos(upp) * r, sin(upp) * r, -cos(v) * cos(upp) * r);
    c.set(['#ffffff', '#e4e9ff', '#ffffff', '#ffe9a0', '#cfdcff', '#ffd9b8'][Math.floor(slump(i, 4) * 6)]).toArray(farg, farg.length);
    // De flesta är små prickar, och några få har strålar.
    hur.push(stor > 0.965 ? 30 + slump(i, 5) * 22 : stor > 0.8 ? 11 + slump(i, 5) * 5 : 4.5 + slump(i, 5) * 4.5, slump(i, 6), stor > 0.965 ? 1 : 0);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('farg', new THREE.Float32BufferAttribute(farg, 3)).setAttribute('hur', new THREE.Float32BufferAttribute(hur, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, hojd },
    vertexShader: `uniform float tid,hojd;attribute vec3 farg,hur;varying vec3 vF;varying vec2 vH;
void main(){vF=farg;vH=vec2(.74+.26*sin(tid*(.5+hur.y*1.1)+hur.y*40.),hur.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=hur.x*hojd/1080.;}`,
    fragmentShader: `varying vec3 vF;varying vec2 vH;
void main(){vec2 q=gl_PointCoord*2.-1.,k=abs(q);float r=length(q),a=mix((1.-smoothstep(.45,.95,r)),(1.-smoothstep(.1,.2,r))+pow(max(0.,1.-r),3.)*.35+(max(0.,1.-k.x*13.)*pow(max(0.,1.-k.y),1.4)+max(0.,1.-k.y*13.)*pow(max(0.,1.-k.x),1.4))*.9,vH.y)*vH.x;
if(a<.01)discard;gl_FragColor=vec4(vF,min(1.,a));
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.onBeforeRender = (b) => void (hojd.value = b.getDrawingBufferSize(matt).y);
  return m;
}

/** Vintergatan: ett brett penseldrag av stjärndis tvärs över himlen. Ljusast är den i mitten, och där drar mörka stråk av stoft igenom. */
export function stjarnstraket(r: number, styrka = 1) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { styrka: { value: styrka } },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}uniform float styrka;varying vec3 vP;
void main(){vec3 d=normalize(vP),n=vec3(${STRAKET.toArray().map((v) => v.toFixed(4)).join()});float a=dot(d,n)+(n3(d*2.7)-.5)*.1,b=exp(-a*a*20.)*smoothstep(-.02,.12,d.y);
if(b<.01)discard;
// Penseldragen ligger längs med stråket.
float lapp=n3(d*5.+n*a*21.+3.)*.6+n3(d*14.+n*a*52.)*.4,mitt=exp(-a*a*150.),stoft=smoothstep(.46,.62,n3(d*6.+n*a*34.+11.)*.6+n3(d*21.+n*a*50.)*.4)*exp(-(a+.012)*(a+.012)*620.);
vec3 f=mix(${glsl('#37347a')},${glsl('#8d84cc')},mitt*smoothstep(.25,.7,lapp));
f=mix(f,${glsl('#e3bfd2')},mitt*smoothstep(.5,.78,lapp)*.42);
float al=(b*smoothstep(.15,.8,lapp)*.32+mitt*(.12+.2*smoothstep(.3,.7,lapp)))*(1.-.75*stoft)*styrka;
if(al<.004)discard;gl_FragColor=vec4(f,al);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  return m;
}

/** Jorden: hav, länder med ljusa stränder, moln och vita poler. På nattsidan glittrar en stad, och där lyser ett enda fönster varmt gult. */
export class Jorden {
  readonly g = new THREE.Group();
  /** Hur starkt staden lyser, 0 till 1. */
  readonly stad = { value: 0.25 };
  /** Stadens riktning från jordens mitt, i jordens egna mått. */
  static readonly STAD = new THREE.Vector3(0.5, 0.2, 0.84).normalize();
  constructor(readonly r: number) {
    const s = Jorden.STAD;
    const klot = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), new THREE.ShaderMaterial({
      uniforms: { tid: tiden, stad: this.stad },
      vertexShader: 'varying vec3 vN,vQ;void main(){vQ=normalize(position);vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid,stad;varying vec3 vN,vQ;
void main(){
  float v=tid*.006;vec3 d=vec3(vQ.x*cos(v)-vQ.z*sin(v),vQ.y,vQ.x*sin(v)+vQ.z*cos(v));
  float h=n3(d*2.3+vec3(1.7,4.2,.6))*.62+n3(d*5.1+9.)*.27+n3(d*13.)*.11,p=n3(d*vec3(6.,20.,6.));
  vec3 f=mix(${glsl('#2a6fc4')},${glsl('#4fa6ea')},smoothstep(.2,.52,h)+(p-.5)*.25);
  f=mix(f,${glsl('#e9dca0')},smoothstep(.505,.515,h));
  f=mix(f,mix(${glsl('#5fbf5a')},${glsl('#3f9a55')},smoothstep(.45,.6,p)),smoothstep(.525,.535,h));
  f=mix(f,${glsl('#f6fbff')},smoothstep(.8,.83,abs(d.y)+(n3(d*6.)-.5)*.14));
  float m=n3(vec3(d.x*3.+tid*.012,d.y*8.,d.z*3.))*.65+n3(vec3(d.x*8.+tid*.02,d.y*17.,d.z*8.))*.35;
  f=mix(f,${glsl('#ffffff')},smoothstep(.56,.62,m)*.92);
  float ljus=dot(vN,normalize(vec3(-.72,.5,.52)));
  vec3 natt=mix(${glsl('#1c2452')},f*vec3(.22,.24,.42),.55);
  f=mix(natt,f*1.04,smoothstep(-.12,.2,ljus+(p-.5)*.07));
  // Stadens ljus: en liten hög av gnistor runt ett fönster.
  float a=distance(vQ,vec3(${s.x.toFixed(4)},${s.y.toFixed(4)},${s.z.toFixed(4)}));
  vec3 ruta=vQ*62.;float g=step(.62,h3(floor(ruta)))*(1.-smoothstep(.2,.5,length(fract(ruta)-.5)))*exp(-a*a*70.);
  f+=${glsl('#ffce6a')}*(g*1.6+exp(-a*a*900.)*1.5+exp(-a*a*60.)*.22)*stad;
  gl_FragColor=vec4(f,1.);
  #include <colorspace_fragment>
}`,
    }));
    const luft = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false,
      vertexShader: 'varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(mv.xyz);gl_Position=projectionMatrix*mv;}',
      fragmentShader: `varying vec3 vN,vV;void main(){float a=clamp(dot(normalize(vN),normalize(vV)),0.,1.);gl_FragColor=vec4(${glsl('#8fd0ff')},smoothstep(0.,.42,a)*.5);
#include <colorspace_fragment>
}`,
    }));
    const sken = skenet('#5aa6ff', r * 3.6, 0.42);
    this.g.add(sken, luft, klot);
    this.g.traverse((o) => (o.frustumCulled = false));
  }
}

