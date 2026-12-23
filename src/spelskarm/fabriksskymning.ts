import * as THREE from 'three';
import type { Fabriken, Fabriksdata } from '../regler/fabriken';
import { BRUS, dimma, glsl } from './former';
import { mjuk } from './fabriksform';
import { LANDSKAP } from './landskap';
import type { Varldsvy } from './varldsvy';

/** Skymningen i slutet av fabriken. På vägen från maskinhallen till lastporten går dagen mot kväll: himlen, diset och ljuset byter färg lite i taget, och lyktorna börjar lysa. */
export const KVALL = { dis: '#d5c8ec', luft: ['#dfe6ff', '#a9a6d6', 1.5], sol: ['#ffe0cf', 1.95] } as const;
/** Så många meter före porten den börjar och är färdig. */
const BORJAR = 25, KLART = 3;

/** Kvällshimlen ligger som ett klot innanför dagens himmel, moln och kullar och tonar fram över dem. Längst ner ligger snöklädda backar. */
const himmel = (k: { value: number }) => new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, uniforms: { k, df: dimma.farg },
  vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition*vec3(.8,0.,1.),1.);}',
  fragmentShader: `${BRUS}uniform float k;uniform vec3 df;varying vec3 vP;
float backe(float a,float h,float f,float s){return h*(.62+.3*sin(a*f+s)+.16*sin(a*f*2.7+s*3.));}
void main(){vec3 d=normalize(vP);float pensel=n3(d*vec3(5.,16.,5.))-.5,h=d.y+pensel*.07,a=atan(d.x,-d.z);
vec3 f=mix(df,${glsl('#c3aee6')},smoothstep(.06,.26,h));
f=mix(f,${glsl('#8d93d8')},smoothstep(.22,.46,h));
f=mix(f,${glsl('#5d74bd')},smoothstep(.42,.8,h));
// Det sista av solen ligger kvar till vänster, strax över backarna.
f=mix(f,${glsl('#ffcfae')},smoothstep(.45,1.,dot(d,normalize(vec3(-.55,.1,-.8)))+pensel*.08)*(1.-smoothstep(.1,.36,h))*.85);
float moln=n3(vec3(a*3.2,d.y*26.,2.))*.7+n3(vec3(a*9.,d.y*60.,5.))*.3;
f=mix(f,${glsl('#ffdcd2')},smoothstep(.6,.72,moln)*smoothstep(.12,.18,d.y)*(1.-smoothstep(.3,.42,d.y))*.6);
float ytter=backe(a,.15,4.,1.),inre=backe(a,.085,6.,4.),bred=fwidth(d.y)*1.5;
f=mix(f,mix(${glsl('#c9bde8')},${glsl('#efe2f4')},smoothstep(-.03,.0,d.y-ytter+pensel*.02)),1.-smoothstep(ytter-bred,ytter+bred,d.y));
f=mix(f,mix(${glsl('#d9d0f0')},${glsl('#fff3f4')},smoothstep(-.025,.0,d.y-inre+pensel*.02)),1.-smoothstep(inre-bred,inre+bred,d.y));
gl_FragColor=vec4(f,k);
#include <colorspace_fragment>
}`,
});

/** Skenet runt lyktorna: runda, varma fläckar som vänder sig mot kameran. */
const sken = (k: { value: number }) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k, dn: dimma.nara, dl: dimma.langt },
  vertexShader: 'attribute vec3 plats;varying vec2 vU;varying float vD;void main(){vU=position.xy;vec4 mv=viewMatrix*vec4(plats,1.);vD=-mv.z;mv.xy+=position.xy*position.z;mv.z+=.45;gl_Position=projectionMatrix*mv;}',
  fragmentShader: `uniform float k,dn,dl;varying vec2 vU;varying float vD;void main(){float r=length(vU),s=pow(max(0.,1.-r),2.2);gl_FragColor=vec4(${glsl('#ffc36b')}*s*k*.62*(1.-smoothstep(dn,dl,vD)),1.);\n#include <colorspace_fragment>\n}`,
});

type Lampa = [x: number, y: number, z: number, storlek: number];
/** Lamporna på kajen: lyktorna längs kanterna och den på kroken. */
export const kajlampor = ({ prylar, port: { z: port, krok: [kx, kz] } }: Fabriksdata): Lampa[] => [...prylar.filter((q) => q.sort === 'lykta' && q.z < port + BORJAR + 2).map((q): Lampa => [q.x - Math.sign(q.x) * 1.14, q.y + 2.78, q.z, 1.7]), [kx + 0.92, 2.44, kz + 0.33, 2]];
/** Skenet runt alla lampor i ett. Varje lampa är en fyrkant, och z i hörnen är hur stort skenet är. */
export function lampsken(lampor: Lampa[], k: { value: number }) {
  const horn: number[] = [], plats: number[] = [], index: number[] = [];
  lampor.forEach(([x, y, z, r], n) => {
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) horn.push(a, b, r), plats.push(x, y, z);
    index.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3);
  });
  const skenet = new THREE.Mesh(new THREE.BufferGeometry().setIndex(index).setAttribute('position', new THREE.Float32BufferAttribute(horn, 3)).setAttribute('plats', new THREE.Float32BufferAttribute(plats, 3)), sken(k));
  skenet.frustumCulled = false;
  skenet.renderOrder = 3;
  return skenet;
}

export function skymning(vy: Varldsvy, f: Fabriken) {
  const port = f.data.port.z, k = { value: 0 }, dom = new THREE.Mesh(new THREE.SphereGeometry(112, 40, 24), himmel(k));
  dom.frustumCulled = false;
  dom.renderOrder = -1;
  const skenet = lampsken(kajlampor(f.data), k);
  vy.rot.add(dom, skenet);
  const dag = LANDSKAP[vy.v.bana.miljo], farg = (a: string, b: string) => [new THREE.Color(a), new THREE.Color(b)] as const, dis = farg(dag.dis, KVALL.dis), upp = farg(dag.luft[0], KVALL.luft[0]), ner = farg(dag.luft[1], KVALL.luft[1]), sol = farg(dag.sol[0], KVALL.sol[0]);
  let forr = -1;
  vy.uppdatera.push((_t, dt) => {
    const mal = mjuk((vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, port + BORJAR, port + KLART);
    // Börjar man vid den sista skålen är det redan på väg mot kväll.
    k.value = forr < 0 || vy.film ? mal : k.value + (mal - k.value) * Math.min(1, dt * 1.5);
    dom.visible = skenet.visible = k.value > 0.004;
    if (Math.abs(k.value - forr) < 0.0005) return;
    forr = k.value;
    dimma.farg.value.lerpColors(...dis, k.value);
    const scen = vy.rot.parent as THREE.Scene;
    scen.fog?.color.copy(dimma.farg.value);
    for (const l of scen.children) {
      if (l instanceof THREE.HemisphereLight) l.color.lerpColors(...upp, k.value), l.groundColor.lerpColors(...ner, k.value), (l.intensity = dag.luft[2] + (KVALL.luft[2] - dag.luft[2]) * k.value);
      else if (l instanceof THREE.DirectionalLight) l.color.lerpColors(...sol, k.value), (l.intensity = dag.sol[1] + (KVALL.sol[1] - dag.sol[1]) * k.value);
    }
  });
}
