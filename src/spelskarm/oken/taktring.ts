import * as THREE from 'three';
import { BRUS, dimma } from '../former';
import { halvor, type Vem } from '../ringar';

/** En ring som krymper in mot en annan. När de möts är det dags att trycka, och då fylls den med färg. Behövs båda är den ena halvan blå och den andra gul. */
export class Taktring {
  readonly g: THREE.Mesh;
  private u;
  private syns = 0;
  constructor(r: number, vem: Vem) {
    const [v, h] = halvor(vem), s = r * 5;
    this.u = { fv: { value: new THREE.Color(v) }, fh: { value: new THREE.Color(h) }, R: { value: r }, fas: { value: 0 }, traff: { value: 0 }, syns: { value: 0 }, dn: dimma.nara, dl: dimma.langt };
    this.g = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xz;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `${BRUS}uniform vec3 fv,fh;uniform float R,fas,traff,syns,dn,dl;varying vec2 vP;varying float vD;
void main(){vec3 f=mix(fv,fh,smoothstep(-.04,.04,vP.x)),ljus=vec3(1.,.985,.93);float r=length(vP),aa=fwidth(r)*.9+.002,b=n3(vec3(vP*4.,1.));
float nu=smoothstep(.86,1.,fas),d=abs(r-R)-.075-.05*nu,kant=1.-smoothstep(-aa,aa,d-.05),inne=1.-smoothstep(-aa,aa,d);
vec4 c=vec4(f,(1.-smoothstep(R-.05,R,r))*(.1+.2*nu+.55*traff)*(.75+.5*b));
c=mix(c,vec4(ljus,.95),kant);c=mix(c,vec4(mix(f,f*1.2,nu),1.),inne);
float R2=R*(1.+1.15*(1.-fas)),d2=abs(r-R2)-.055,syn=smoothstep(.0,.3,fas)*(1.-smoothstep(.985,1.,fas));
c=mix(c,vec4(ljus,.9),(1.-smoothstep(-aa,aa,d2-.04))*syn*(1.-inne));c=mix(c,vec4(f,1.),(1.-smoothstep(-aa,aa,d2))*syn);
c.a*=syns*(1.-smoothstep(dn,dl,vD));if(c.a<.01)discard;gl_FragColor=c;
#include <colorspace_fragment>
}`,
    }));
    this.g.renderOrder = 1;
    this.g.userData.ring = true;
    this.g.visible = false;
  }
  /** `fas` går från 0 till 1, och 1 är nu. `traff` är sekunder sedan någon träffade rätt. */
  rita(dt: number, visa: boolean, fas: number, traff = 9) {
    this.syns += ((visa ? 1 : 0) - this.syns) * Math.min(1, dt * 9);
    this.g.visible = this.syns > 0.02;
    this.u.syns.value = this.syns;
    this.u.fas.value = Math.max(0, Math.min(1, fas));
    this.u.traff.value = Math.exp(-traff * 6);
  }
}
