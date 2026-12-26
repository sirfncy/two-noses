import * as THREE from 'three';
import { BRUS, dimma, glsl, tiden } from './former';
import { SLUT } from '../varldar/bokskogen';
import { gryning } from './skogsmark';
import type { Varldsvy } from './varldsvy';

/** Himlen över bokskogen: månen, stjärnorna och skogen som silhuetter runt om, och gryningen över havet på andra sidan ravinen. */
/** Åt det här hållet står månen. */
export const MANEN = new THREE.Vector3(-0.94, 0.2, 0.2).normalize();
/** Hur långt skogen i fjärran har sjunkit, när man ser den uppifrån. */
export const sjunken = { value: 0 };
/** Havets yta, nedanför den låga klippan. */
export const HAVSYTA = -5.2;
const HAVET = SLUT + 3;

/** Allt i ett enda skal, så att himlen, månen och träden alltid ligger bakom resten av bilden. */
export function skogshimlen(): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(168, 48, 30), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { df: dimma.farg, gry: gryning, sjunk: sjunken, man: { value: MANEN }, tid: tiden },
    vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader: `${BRUS}uniform vec3 df,man;uniform float gry,sjunk,tid;varying vec3 vP;
// Trädtopparna vid horisonten: runda kronor i olika storlek.
float topp(float a,float n,float s){float x=a*s+n*7.,i=floor(x),f=fract(x)-.5,h=0.;for(float k=-1.;k<=1.;k++){float r=.62+.4*h3(vec3(i+k,n,1.)),o=(h3(vec3(i+k,n,3.))-.5)*.5,d=(f-k-o)/r;h=max(h,sqrt(max(0.,1.-d*d))*(.55+.45*h3(vec3(i+k,n,2.))));}return h;}
void main(){vec3 d=normalize(vP);
// Nedanför trädens fötter finns bara dis.
if(d.y<-.06&&gry<=0.&&sjunk<=0.){gl_FragColor=vec4(df,1.);
#include <colorspace_fragment>
return;}
float pensel=n3(d*vec3(5.,16.,5.))-.5,az=atan(d.x,-d.z),fram=smoothstep(-.35,.85,-d.z);
vec3 f=mix(df*1.12,${glsl('#0f2742')},smoothstep(.02,.6,d.y+pensel*.09));
// Månen, med fläckar i vattenfärg och ett sken runt om.
float v=acos(clamp(dot(d,man),-1.,1.)),mo=1.-.75*gry;
f+=${glsl('#7fc3dc')}*(.5*exp(-v*4.2)+.32*exp(-max(0.,v-.15)*18.))*mo;
vec3 q=d*70.,c=floor(q);float st=h3(c);
if(st>.9&&d.y>0.){vec3 p=fract(q)-.5-(vec3(h3(c+3.),h3(c+5.),h3(c+7.))-.5)*.5;float gl=.7+.3*sin(tid*(.8+st)+st*90.);f+=vec3(.9,.97,1.)*smoothstep(.17,.03,length(p))*gl*(.35+.65*h3(c+9.))*(1.-gry)*smoothstep(.05,.25,d.y)*smoothstep(.16,.24,v);}
float skiva=1.-smoothstep(.146,.15,v+.0025*pensel);
if(skiva>0.){float fl=n3(d*vec3(19.,23.,19.)+2.)*.65+n3(d*48.)*.35;vec3 ma=mix(${glsl('#fffbe9')},${glsl('#d3dfe0')},smoothstep(.46,.62,fl));ma=mix(ma,${glsl('#a9c6d2')},smoothstep(.1,.148,v)*.5);f=mix(f,ma*1.06,skiva*mix(1.,.45,gry));}
// Gryningen: persika vid horisonten, rosa och lila däröver och natt högst upp.
if(gry>0.){float hh=d.y+pensel*.035+(1.-fram)*.1;
vec3 g=mix(${glsl('#ffd2a0')},${glsl('#ffb48a')},smoothstep(-.01,.055,hh));g=mix(g,${glsl('#ef93a0')},smoothstep(.05,.15,hh));g=mix(g,${glsl('#8b7bb0')},smoothstep(.13,.27,hh));g=mix(g,${glsl('#3a5c8c')},smoothstep(.24,.42,hh));g=mix(g,${glsl('#16314a')},smoothstep(.38,.72,hh));
// Långa moln i penseldrag, upplysta underifrån.
float mol=n3(vec3(az*3.2+tid*.006,d.y*34.,2.))*.62+n3(vec3(az*8.,d.y*70.,5.))*.38,band=smoothstep(.03,.09,d.y)*smoothstep(.36,.16,d.y);
g=mix(g,mix(${glsl('#ffe3bd')},${glsl('#e58aa0')},smoothstep(.07,.24,d.y)),smoothstep(.55,.63,mol)*band*.85);
f=mix(f,g,gry*(.35+.65*fram));}
// Skogen i tre lager. Där havet börjar öppnar den sig.
float oppet=gry*smoothstep(-.1,.35,-d.z-abs(d.x)*.35);
if(d.y<.19)for(float k=0.;k<3.;k++){float h=(.15-.045*k)*(.6+.4*topp(az*9.5,k+1.,1.9+k*.5))+.016*sin(az*5.+k*2.)-sjunk*(.17+.02*k)-oppet*.4;vec3 l=mix(mix(df,${glsl('#17384c')},.55+.2*k),mix(${glsl('#8d88a8')},${glsl('#4d6b80')},.4+.3*k),gry);
f=mix(f,mix(l,df,smoothstep(.05,-.06,d.y+sjunk*.1)),smoothstep(.0035,-.0035,d.y-h+pensel*.01));}
gl_FragColor=vec4(f,1.);
#include <colorspace_fragment>
}`,
  }));
  // Ritas efter allt som är tätt, längst bak. Himlen är dyr att måla, och på det här viset målas bara det av den som syns.
  m.renderOrder = 5;
  return m;
}

/** Havet ända till horisonten. Det rör sig sakta, och längst bort speglas gryningen. */
export function havet(): THREE.Mesh {
  const R = [0, 8, 16, 26, 40, 60, 90, 140, 260, 700, 5000], N = 56, pos: number[] = [], index: number[] = [];
  R.forEach((r, i) => { for (let k = 0; k <= N; k++) { const a = (k / N) * 2 * Math.PI; pos.push(Math.sin(a) * r, 0, Math.cos(a) * r); if (i && k) { const q = i * (N + 1) + k, p = q - N - 1; index.push(p - 1, q - 1, p, p, q - 1, q); } } });
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setIndex(index);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, uniforms: { gry: gryning, tid: tiden },
    vertexShader: 'varying vec3 vW;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=length(mv.xyz);gl_Position=projectionMatrix*mv;gl_Position.z=min(gl_Position.z,gl_Position.w*.99995);}',
    fragmentShader: `${BRUS}uniform float gry,tid;varying vec3 vW;varying float vD;
void main(){if(vW.z>${HAVET}.)discard;
float s=1.+vD*.035,v1=n3(vec3(vW.x*.12/s+tid*.03,1.,vW.z*.5/s+tid*.12)),v2=n3(vec3(vW.x*.42/s-tid*.05,4.,vW.z*1.7/s+tid*.3)),bort=smoothstep(20.,260.,vD),drag=v1*.6+v2*.4;
vec3 f=mix(${glsl('#16405f')},${glsl('#24679a')},smoothstep(.3,.7,drag));
f=mix(f,${glsl('#3f8fb4')},smoothstep(.62,.68,drag)*(1.-bort)*.7);
// Gryningen speglas i strimmor, bredast rakt fram.
float mitt=1.-smoothstep(.0,.5,abs(vW.x+6.)/(vD+12.)),str=smoothstep(.56-.16*bort*mitt,.6-.14*bort*mitt,v2*.7+v1*.3);
f=mix(f,mix(${glsl('#ff9f8c')},${glsl('#ffd9a8')},v1),str*(.25+.75*mitt)*(.35+.65*bort)*gry);
f=mix(f,mix(${glsl('#2c5f8a')},${glsl('#c98f9e')},mitt*.7),smoothstep(120.,900.,vD)*.75*gry);
// Skummet mot klippan.
float kant=${HAVET}.-3.4-vW.z+(n3(vec3(vW.x*.7,tid*.3,1.))-.5)*2.4;f=mix(f,${glsl('#dff6f8')},(1.-smoothstep(.0,.55,abs(kant-.6-.5*sin(tid*.7+vW.x*.2))))*.75);
gl_FragColor=vec4(f,smoothstep(0.,.35,gry));
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}

/** Byter himlen mot skogens egen. Den vanliga är gjord för dagsljus. */
export function himlen(vy: Varldsvy) {
  const skal = skogshimlen(), h = havet();
  vy.fjarran.add(skal);
  vy.rot.add(h);
  vy.uppdatera.push(() => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
    for (const o of vy.fjarran.children) o.visible = o === skal;
    h.visible = z < -330 && gryning.value > 0;
    h.position.set(0, HAVSYTA, Math.min(vy.fjarran.position.z, HAVET) + 6);
  });
}
