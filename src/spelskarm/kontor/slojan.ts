import * as THREE from 'three';
import { BRUS, tiden } from '../former';
import { klam, mjuk } from '../kameravag';

/** Molnen mellan rymden och staden: mjuka tussar att åka igenom, och en slöja som täcker hela bilden medan natten blir dag. */
const { sin, cos } = Math;

/** En slöja av moln framför allt annat. `tack` 0 är ingenting och 1 är helt täckt. */
export class Sloja {
  readonly m: THREE.Mesh;
  private u = { tid: tiden, tack: { value: 0 }, upp: { value: new THREE.Color() }, ner: { value: new THREE.Color() }, form: { value: 1.6 }, fart: { value: 0 } };
  constructor() {
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      // Man flyger rakt in i molnen: tre lager av bulligt brus som växer från mitten av bilden och far förbi, vridna åt var sitt håll så att inga rutor syns.
      fragmentShader: `${BRUS}uniform float tid,tack,form,fart;uniform vec3 upp,ner;varying vec2 vP;
float bull(vec2 p,float z){float s=0.,a=.58;for(int i=0;i<4;i++){s+=a*(1.-pow(abs(2.*n3(vec3(p,z+float(i)*5.3))-1.),.8));p=mat2(1.55,1.18,-1.18,1.55)*p+vec2(3.7,1.9);a*=.46;}return s;}
void main(){vec2 q=vP*vec2(form,1.)-vec2(0.,-.12);float m=0.,l=0.,sum=0.;
 for(int i=0;i<3;i++){float a=fart*.3+float(i)/3.,f=fract(a),nr=floor(a)*3.+float(i),w=smoothstep(0.,.35,f)*(1.-smoothstep(.6,1.,f)),v=nr*2.4;
  vec2 g=mat2(cos(v),sin(v),-sin(v),cos(v))*q*mix(2.5,.55,f*f*(1.5-.5*f))+vec2(nr*7.3,nr*4.1);vec2 upat=mat2(cos(v),sin(v),-sin(v),cos(v))*vec2(0.,.16);
  float b=bull(g,nr),c=bull(g+upat,nr);m+=b*w;l+=clamp((b-c)*2.6,-1.,1.)*w;sum+=w;}
 m/=sum;l/=sum;
 // Slöjan stänger utifrån och in, så att hundarna syns längst.
 float ut=clamp(length(vP*vec2(.8,1.))*.5,0.,.75),g=1.14-tack*1.5-ut*.42*(1.-tack),k=smoothstep(g,g+.36,m);
 vec3 f=mix(ner,upp,clamp(.5+vP.y*.24+l*.5+(m-.55)*.5,0.,1.));
 gl_FragColor=vec4(f,max(k,smoothstep(.84,1.,tack)));if(gl_FragColor.a<.004)discard;
 #include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 60;
  }
  rita(tack: number, upp: THREE.ColorRepresentation, ner: THREE.ColorRepresentation, form: number, fart: number) {
    this.m.visible = tack > 0.001;
    this.u.tack.value = tack;
    this.u.upp.value.set(upp);
    this.u.ner.value.set(ner);
    this.u.form.value = form;
    this.u.fart.value = fart;
  }
}

/** Bulliga moln i världen, som man åker igenom och förbi. Varje moln är några runda tussar, alla i ett ritanrop. */
export class Molnen {
  readonly m: THREE.InstancedMesh;
  readonly u = { upp: { value: new THREE.Color('#ffffff') }, ner: { value: new THREE.Color('#b9c8e6') }, syns: { value: 1 } };
  /** Mitt och storlek för varje moln. */
  constructor(moln: readonly (readonly [x: number, y: number, z: number, r: number])[], tussar = 7) {
    this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), new THREE.ShaderMaterial({
      transparent: true, uniforms: this.u,
      vertexShader: `${BRUS}varying vec3 vN,vV;varying float vD;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position*(1.+.12*n3(position*2.3+instanceMatrix[3].xyz)),1.);vN=normalize(mat3(instanceMatrix)*normal);vec4 mv=viewMatrix*w;vV=cameraPosition-w.xyz;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
      // De löses upp när kameran är alldeles nära, så att man aldrig ser in i dem.
      fragmentShader: `uniform vec3 upp,ner;uniform float syns;varying vec3 vN,vV;varying float vD;void main(){vec3 n=normalize(vN);float l=smoothstep(-.55,.75,n.y),k=max(0.,dot(n,normalize(vV)));vec3 f=mix(ner,upp,l);
 gl_FragColor=vec4(f,smoothstep(.05,.5,k)*smoothstep(1.5,7.,vD)*syns);
 #include <colorspace_fragment>
}`,
    }), moln.length * tussar);
    this.m.frustumCulled = false;
    this.m.renderOrder = 5;
    const o = new THREE.Object3D();
    moln.forEach(([x, y, z, r], i) => {
      for (let j = 0; j < tussar; j++) {
        const a = j * 2.4 + i, ut = j ? 0.72 : 0, s = j ? 0.5 + 0.22 * sin(i * 3.1 + j * 1.9) : 0.86;
        o.position.set(x + cos(a) * r * ut * 1.35, y + (j ? sin(j * 1.7 + i) * 0.14 * r : 0.08 * r), z + sin(a) * r * ut * 0.8);
        o.scale.set(r * s, r * s * 0.72, r * s);
        o.updateMatrix();
        this.m.setMatrixAt(i * tussar + j, o.matrix);
      }
    });
  }
}
/** Hur mycket slöjan täcker runt klippet: 0 långt före och efter, 1 precis vid det. */
export const tackt = (t: number, klipp: number, fore = 1.3, efter = 1.5) => (t < klipp ? mjuk(t, klipp - fore, klipp - 0.12) : 1 - klam(mjuk(t, klipp + 0.08, klipp + efter)));
