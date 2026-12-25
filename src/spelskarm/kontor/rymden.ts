import * as THREE from 'three';
import { BRUS, glsl, hud, konturform, kontur, sak, slump, tiden } from '../former';
import { blanda, klam, mjuk, type P3 } from '../kameravag';
import { manfarg } from '../manmark';
import { stjarnor, stjarnstraket } from '../rymdhimmel';
import { P } from './form';
import { Sken, stjarnform } from './stjarnvag';

/** Rymden där stjärnbron börjar: himlen, jorden med staden som glittrar, månen som en liten rund värld med en krater på toppen, och ljusringen där sakerna ligger. */
const V = THREE.Vector3, { sin, cos, max, hypot } = Math;

/** Himlen följer kameran: samma natt, stjärnor och stjärnstråk som på Månen. `luft` går från 0 i rymden till 1 nere vid molnen, där natten blir gryning. */
export class Himmel {
  readonly g = new THREE.Group();
  readonly luft = { value: 0 };
  readonly jorden: THREE.Mesh;
  /** 0 när jorden är liten och 1 när den är nära. */
  private nara = { value: 0 };
  /** Åt vilket håll solen lyser på jorden, sett från jorden själv. */
  private dagen = { value: new V() };
  private gryning: THREE.Mesh;
  private klar: THREE.Object3D[];
  /** Fönstret som lyser: en liten stråle i mitten av staden. */
  private glimt = new Sken(1, '#ffd36b', { value: 0.9 });
  /** Åt vilket håll jorden är, sett från kratern: till vänster, strax ovanför kanten. */
  static readonly jord = new V(-0.36, 0.17, -0.92).normalize();
  /** Staden på jorden. På håll ligger den uppe till höger på klotet, och ju närmare de kommer desto mer vrids den mot dem. */
  private static readonly stad = new V(0.1, 0.02, 1).normalize();
  private static readonly mot = new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), Himmel.jord.clone().negate());
  private static readonly langtBort = new THREE.Quaternion().setFromUnitVectors(Himmel.stad, new V(0.42, 0.34, 0.84).normalize());
  constructor() {
    const klot = new THREE.SphereGeometry(300, 40, 28), kupol = (genomskinlig: boolean, farg: string) => new THREE.Mesh(klot, new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, transparent: genomskinlig, uniforms: { luft: this.luft },
      vertexShader: 'varying vec3 vR,vW;void main(){vR=position/300.;vW=mat3(modelMatrix)*position/300.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float luft;varying vec3 vR,vW;void main(){${farg}
#include <colorspace_fragment>
}`,
    }));
    const natt = kupol(false, `float y=normalize(vR).y;vec3 f=mix(${glsl('#1b1a38')},${glsl('#0d0c20')},smoothstep(.0,.75,y));gl_FragColor=vec4(mix(f,${glsl('#2b2953')},exp(-y*y*26.)*.75),1.);`);
    // Längre ner blir det luft: blå natt upptill och persika vid horisonten.
    this.gryning = kupol(true, `float y=normalize(vW).y;vec3 l=mix(${glsl('#ffd2a2')},${glsl('#c58fc0')},smoothstep(-.42,-.05,y));l=mix(l,${glsl('#5b63b4')},smoothstep(-.12,.34,y));gl_FragColor=vec4(mix(l,${glsl('#2a2f6e')},smoothstep(.3,.9,y)),luft);`);
    this.gryning.scale.setScalar(0.92);
    this.klar = [stjarnstraket(296), stjarnor(4200, 290)];
    this.jorden = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 44), new THREE.ShaderMaterial({
      uniforms: { tid: tiden, nara: this.nara, luft: this.luft, dagen: this.dagen },
      vertexShader: 'varying vec3 vQ,vN;void main(){vQ=position;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid,nara,luft;uniform vec3 dagen;varying vec3 vQ,vN;
void main(){vec3 q=normalize(vQ);float l=n3(q*2.3+vec3(1.3,4.1,.6))*.62+n3(q*5.1+8.)*.27+n3(q*13.)*.11,p=n3(q*vec3(6.,20.,6.)),kant=1.-abs(normalize(vN).z);
 vec3 f=mix(${glsl('#2a6fc4')},${glsl('#4fa6ea')},smoothstep(.2,.52,l)+(p-.5)*.25);
 f=mix(f,${glsl('#e9dca0')},smoothstep(.505,.515,l));f=mix(f,mix(${glsl('#5fbf5a')},${glsl('#3f9a55')},smoothstep(.45,.6,p)),smoothstep(.525,.535,l));
 f=mix(f,${glsl('#f6fbff')},smoothstep(.8,.83,abs(q.y)+(n3(q*6.)-.5)*.14));
 // Staden ligger i kvällsljus och glittrar. I ett enda fönster lyser det varmt.
 vec3 s=vec3(${Himmel.stad.toArray().map((v) => v.toFixed(4)).join()});vec2 h=(q-s*dot(q,s)).xy;float d=length(h*vec2(1.,1.25))+.035*n3(q*22.),stad=smoothstep(.27,.12,d);
 f=mix(f,f*vec3(.42,.42,.7),smoothstep(.5,.12,d));f=mix(f,${glsl('#3a3a6c')},stad*.72);
 vec2 g=h*58.,c=floor(g),r=fract(g)-.5;float hh=h3(vec3(c,2.)),ljus=step(.42,hh)*smoothstep(.36,.2,length(r-(hh-.5)*.3))*stad;
 f=mix(f,mix(${glsl('#ffd98a')},${glsl('#fff4d0')},hh),ljus*.92);
 float v=length(h-vec2(.012,.02));f=mix(f,${glsl('#ffc02e')},smoothstep(.05,.0,v)*.85);f=mix(f,${glsl('#fff6cf')},smoothstep(.017,.012,v));
 // Molnen glider sakta i långa strimmor. De ligger aldrig framför staden.
 float m=n3(vec3(q.x*3.+tid*.012,q.y*8.,q.z*3.))*.65+n3(vec3(q.x*8.+tid*.02,q.y*17.,q.z*8.))*.35;f=mix(f,${glsl('#ffffff')},smoothstep(.56,.62,m)*.92*smoothstep(.2,.42,d));
 // Dag och natt, som på Månen. När de är nära är det bara ljuset som är kvar.
 vec3 natt=mix(${glsl('#1c2452')},f*vec3(.22,.24,.42),.55);f=mix(mix(natt,f*1.04,smoothstep(-.12,.2,dot(q,dagen)+(p-.5)*.07)),f,max(stad,nara));
 f=mix(f,${glsl('#a8dcff')},pow(kant,3.2)*.9);gl_FragColor=vec4(mix(f,${glsl('#ffe0bd')},luft*.55),1.);
 #include <colorspace_fragment>
}`,
    }));
    // Luften runt jorden, som ett mjukt blått sken.
    const sken = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { luft: this.luft },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float r=length(modelMatrix[0].xyz);c.xy+=position.xy*r;c.z-=r*.6;gl_Position=projectionMatrix*c;}',
      fragmentShader: `uniform float luft;varying vec2 vP;void main(){float d=length(vP);gl_FragColor=vec4(${glsl('#6fb7ff')},smoothstep(1.5,.96,d)*.34*(1.-luft*.7));}`,
    }));
    this.jorden.add(sken);
    this.g.add(natt, ...this.klar, this.gryning, this.jorden);
    [natt, this.klar[0], this.klar[1], this.gryning, sken, this.jorden].forEach((m, i) => { m.renderOrder = i - 7; m.frustumCulled = false; });
  }
  /** Skenet ligger i scenen, inte i himlen, för det räknas i världens mått. */
  get sken() { return this.glimt.m; }
  /** `bakom` är 1 när solen står bakom jorden, så att bara kanten lyser. `lut` vrider hela himlen, så att jorden hamnar rakt fram när bron dyker. `vinkel` är hur stor jorden är, i radianer från mitten till kanten. */
  rita(kam: THREE.Vector3, lut: THREE.Quaternion, vinkel: number, luft: number, bakom = 0) {
    this.g.position.copy(kam);
    this.g.quaternion.copy(lut);
    this.luft.value = luft;
    this.gryning.visible = luft > 0;
    for (const m of this.klar) m.visible = luft < 0.88;
    const D = 210, q = this.jorden.quaternion;
    this.jorden.position.copy(Himmel.jord).multiplyScalar(D);
    this.jorden.scale.setScalar(D * sin(vinkel));
    this.nara.value = mjuk(vinkel, 0.09, 0.3);
    q.copy(Himmel.langtBort).slerp(new THREE.Quaternion(), this.nara.value).premultiply(Himmel.mot);
    this.dagen.value.set(-0.72, 0.5, 0.52).normalize().lerp(new V(0.28, 0.62, -0.6), bakom).normalize().applyQuaternion(q.clone().invert());
    this.jorden.updateMatrixWorld();
    this.glimt.satt(0, this.staden(), D * sin(vinkel) * blanda(0.5, 0.26, this.nara.value) * (1 + 0.08 * sin(tiden.value * 2.2)));
  }
  /** Var staden på jorden är, i världens mått. */
  staden(ut = new V()) {
    return this.g.localToWorld(ut.copy(Himmel.stad).applyQuaternion(this.jorden.quaternion).multiplyScalar(this.jorden.scale.x * 1.02).add(this.jorden.position));
  }
}

/** Kratern på månens topp: platt i mitten, med en låg rund kant. Resten är en boll. */
export const KRATER = { golv: 9.4, kant: 13.2, hojd: 1.35, R: 23 } as const;
const teta0 = Math.asin(KRATER.kant / KRATER.R), mitty = KRATER.hojd - KRATER.R * cos(teta0) - 0.1;
/** Marken i kratern, så långt som hundarna går. */
export const manmark = (x: number, z: number) => { const r = hypot(x, z), f = mjuk(r, KRATER.golv - 2.4, KRATER.kant); return KRATER.hojd * f * f + 0.035 * sin(x * 0.9 + 1) * cos(z * 0.8); };
/** Små kratrar: riktning från månens mitt, storlek och djup. */
const GROPAR: [number, number, number, number][] = [[-7.1, -3.4, 1.15, 0.2], [6.6, -4.6, 1.5, 0.26], [-5.2, 5.6, 0.9, 0.16], [6.9, 4.4, 0.85, 0.14], [-3.1, -8.1, 0.8, 0.13], [3.7, -8.4, 0.6, 0.1]];
/** Marken har samma målade stoft som kapitlet innan, se `manfarg`: där säger `man` hur långt det är till en kant och hur djupt nere i ett hål man är. */
export function manen(): THREE.Object3D {
  const N = 128, rader: [number, number, number][][] = [], man: number[] = [];
  // Hål och valkar på resten av bollen, som hundarna ser när de tittar tillbaka.
  const hal = Array.from({ length: 26 }, (_, i) => { const y = 0.72 - (i / 26) * 1.66, r = Math.sqrt(1 - y * y), a = i * 2.4; return { d: new V(cos(a) * r, y, sin(a) * r), r: 0.13 + slump(i, 3) * 0.17 }; }), d = new V();
  const skal = (p: number, r: number) => (p < r * 0.8 ? -1 : p < r ? -1 + 1.9 * mjuk(p, r * 0.8, r) : p < r * 1.35 ? 0.9 * (1 - mjuk(p, r, r * 1.35)) : 0);
  const rad = (r: number, y: number, boll_: boolean) => {
    const punkter: [number, number, number][] = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * 2 * P, x = sin(a) * r, z = cos(a) * r;
      if (!boll_) {
        punkter.push([x, manmark(x, z) + GROPAR.reduce((h, [gx, gz, gr, dj]) => h + skal(hypot(x - gx, z - gz), gr) * dj, 0), z]);
        man.push(-9, 0);
      } else {
        d.set(x, y - mitty, z).normalize();
        // Avståndet till närmaste kant räknas i meter, så att den målade kanten blir rund fast hörnen sitter glest.
        let t = 0, kant = -9;
        for (const q of hal) { const p = d.angleTo(q.d); t += skal(p, q.r); kant = max(kant, (q.r * 0.93 - p) * KRATER.R); }
        const ut = mjuk(d.angleTo(new V(0, 1, 0)), teta0, teta0 + 0.16);
        t = klam(t * ut, -1, 1);
        const u = 1 + t * 0.022 + 0.012 * sin(d.x * 9 + d.y * 7) * sin(d.z * 8);
        punkter.push([d.x * KRATER.R * u, mitty + d.y * KRATER.R * u, d.z * KRATER.R * u]);
        man.push(blanda(-0.64, klam(kant * 0.34, -0.64, 0.5), ut), klam(0.17 + kant * 0.12) * 0.42 * ut);
      }
    }
    rader.push(punkter);
  };
  for (let i = 0; i <= 44; i++) rad(max(0.001, (KRATER.kant * i) / 44), 0, false);
  for (let i = 1; i <= 46; i++) { const t = teta0 + ((P - teta0) * i) / 46; rad(max(0.001, KRATER.R * sin(t)), mitty + KRATER.R * cos(t), true); }
  const g = hud(rader, true, false);
  // Inne i kratern har marken ingen kontur, den skulle bara bli sprickor. Kanten mot himlen och resten av bollen har en.
  const linje = (g.attributes.normal as THREE.BufferAttribute).clone();
  for (let i = 0; i <= 41; i++) for (let j = 0; j < N; j++) linje.setXYZ(i * N + j, 0, -0.4, 0);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rader.length * N * 3).fill(1), 3)).setAttribute('man', new THREE.BufferAttribute(new Float32Array(man), 2)).setAttribute('kontur', linje);
  return sak(g, 0.12, manfarg);
}

/** Ringen av ljus på marken, tänd som den är när de har lagt alla saker: en plats i var sin färg och mitten som är bådas. */
export function ljusring(r: number, platser: P3[]): THREE.Mesh {
  const S = 4.8, m = new THREE.Mesh(new THREE.PlaneGeometry(S * 2, S * 2).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, pl: { value: platser.map((p) => new THREE.Vector2(p[0], p[2])) } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float tid;uniform vec2 pl[${platser.length}];varying vec2 vP;
void main(){float r=length(vP),d=abs(r-${r.toFixed(2)}),linje=1.-smoothstep(.05,.1,d),vand=.82+.18*sin(atan(vP.x,vP.y)*9.-tid*2.2);
 vec3 f=mix(${glsl('#ffc933')},${glsl('#fff3a8')},linje*.5);float a=(linje*.95+exp(-d*d*9.)*.47)*vand,inne=(1.-smoothstep(${(r * 0.2).toFixed(2)},${(r + 1.6).toFixed(2)},r))*.46;
 f=mix(f,${glsl('#ffb45a')},inne*(1.-a)/max(.001,a+inne));a=max(a,inne);
 for(int i=0;i<${platser.length};i++){float e=length(vP-pl[i]),skiva=1.-smoothstep(.74,.8,e),kant=smoothstep(.6,.66,e)*skiva;vec3 egen=i%2==0?${glsl('#5db0ff')}:${glsl('#ffc02e')};
  a=mix(a,mix(.62,1.,kant),skiva);f=mix(f,mix(egen,vec3(1.),(1.-smoothstep(0.,.75,e))*.55+kant*.2),skiva);a+=exp(-e*e*1.6)*.24*(1.-skiva);}
 float mitt=1.-smoothstep(.92,.98,r),kant=smoothstep(.8,.86,r)*mitt;a=mix(a,mix(.52,1.,kant),mitt);f=mix(f,mix(${glsl('#5db0ff')},${glsl('#ffc02e')},smoothstep(-.03,.03,vP.x)),mitt);
 gl_FragColor=vec4(f,min(1.,a)*(1.-smoothstep(${(S - 1).toFixed(2)},${S.toFixed(2)},r)));
 #include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 1;
  return m;
}

/** Bron på håll: små stjärnor som fortsätter från den sista som syns och ända ner till staden, mindre och mindre. */
export class Kedja {
  readonly g = new THREE.Group();
  private m: THREE.InstancedMesh;
  private k: THREE.InstancedMesh;
  private sken: Sken;
  private o = new THREE.Object3D();
  constructor(private antal = 34) {
    const form = konturform(stjarnform(1, 0.3, 20));
    this.m = new THREE.InstancedMesh(form, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), antal);
    this.k = new THREE.InstancedMesh(form, kontur(0.1, '#5a3a22'), antal);
    this.k.instanceMatrix = this.m.instanceMatrix;
    this.sken = new Sken(antal, '#ffc955', { value: 0.55 });
    for (const m of [this.m, this.k]) m.frustumCulled = false;
    this.g.add(this.m, this.k, this.sken.m);
  }
  /** Från punkten a, åt hållet `ut`, till staden b. `bort` är 1 när den inte längre behövs. */
  rita(a: THREE.Vector3, ut: THREE.Vector3, b: THREE.Vector3, kam: THREE.Vector3, t: number, bort: number) {
    const L = a.distanceTo(b), k = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(ut, L * 0.34), b.clone().lerp(a, 0.4).add(new V(0, L * 0.05, 0)), b), { o } = this;
    for (let i = 0; i < this.antal; i++) {
      const u = ((i + 0.6) / this.antal) ** 1.25, p = k.getPoint(u), r = blanda(1.05, 0.2, u ** 0.6) * (1 + 0.06 * sin(t * 2 + i)) * (1 - bort);
      o.position.copy(p);
      o.lookAt(kam);
      o.rotateX(P / 2 - 0.75);
      o.rotateY(i * 0.7);
      o.scale.setScalar(r + 1e-4);
      o.updateMatrix();
      this.m.setMatrixAt(i, o.matrix);
      this.sken.satt(i, p, r * 2.4);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
