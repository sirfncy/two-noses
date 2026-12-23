import * as THREE from 'three';
import { boll, BRUS, glsl, hud, ihop, konturform, kontur, pa, sak, slump, tiden } from '../former';
import { blanda, klam, mjuk, type P3 } from '../kameravag';
import { P, type G } from './form';
import { Sken, stjarnform } from './stjarnvag';

/** Rymden där stjärnbron börjar: himlen, jorden med staden som glittrar, månen som en liten rund värld med en krater på toppen, och ljusringen där sakerna ligger. */
const V = THREE.Vector3, { sin, cos, max, hypot } = Math;

/** Himlen följer kameran. `luft` går från 0 i rymden till 1 nere vid molnen, där natten blir gryning. */
export class Himmel {
  readonly g = new THREE.Group();
  readonly luft = { value: 0 };
  readonly jorden: THREE.Mesh;
  /** 0 när jorden är liten och 1 när den är nära. På håll är staden större, annars skulle den inte synas. */
  private nara = { value: 0 };
  /** Fönstret som lyser: en liten stråle i mitten av staden. */
  private glimt = new Sken(1, '#ffd36b', { value: 0.9 });
  /** Åt vilket håll jorden är, sett från kratern: till vänster, strax ovanför kanten. */
  static readonly jord = new V(-0.36, 0.17, -0.92).normalize();
  constructor() {
    const kupol = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 28), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { tid: tiden, luft: this.luft },
      vertexShader: 'varying vec3 vR,vW;void main(){vR=position/300.;vW=mat3(modelMatrix)*position/300.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid,luft;varying vec3 vR,vW;
// Stjärnor av olika storlek som ligger stilla på himlen. Några av dem andas sakta.
vec3 stjarnor(vec3 d,float n,float andel,float stor){vec3 q=d*n,c=floor(q);float finns=step(1.-andel,h3(c+3.3));vec3 h=vec3(h3(c),h3(c+7.1),h3(c+13.7));
 float r=length(q-c-.5-(h-.5)*.5),andas=.75+.25*sin(tid*(.6+h.x*1.1)+h.y*40.);
 return mix(vec3(.78,.86,1.),vec3(1.,.93,.72),h.z)*finns*andas*(smoothstep(stor,stor*.45,r)+.22*smoothstep(stor*3.2,0.,r));}
void main(){vec3 d=normalize(vR);
 // Det mjölkiga bandet tvärs över himlen.
 float b=dot(d,normalize(vec3(.5,.74,.45)))-.16,v=n3(d*3.1+4.)*.5+n3(d*8.+1.)*.3+n3(d*19.)*.2,band=smoothstep(.4,.02,abs(b+(v-.5)*.3));
 vec3 f=mix(${glsl('#141329')},${glsl('#1f1c40')},smoothstep(-.2,.7,d.y)*.5+v*.3);
 f=mix(f,${glsl('#3a3678')},band*.7);f=mix(f,${glsl('#7a72c8')},band*band*smoothstep(.4,.72,v)*.55);f=mix(f,${glsl('#e2a9d6')},band*band*band*smoothstep(.46,.72,v)*.4);
 f+=stjarnor(d,34.,.16,.16)+stjarnor(d,15.,.12,.1)*1.2+stjarnor(d,60.,.2+.35*band,.17)*.55;
 // Längre ner blir det luft: blå natt upptill och persika vid horisonten.
 float y=normalize(vW).y;vec3 l=mix(${glsl('#ffd2a2')},${glsl('#c58fc0')},smoothstep(-.42,-.05,y));l=mix(l,${glsl('#5b63b4')},smoothstep(-.12,.34,y));l=mix(l,${glsl('#2a2f6e')},smoothstep(.3,.9,y));
 f=mix(f,l,luft);gl_FragColor=vec4(f,1.);
 #include <colorspace_fragment>
}`,
    }));
    kupol.renderOrder = -3;
    this.jorden = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 44), new THREE.ShaderMaterial({
      uniforms: { tid: tiden, nara: this.nara, luft: this.luft },
      vertexShader: 'varying vec3 vQ,vN;void main(){vQ=position;vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid,nara,luft;varying vec3 vQ,vN;
float land(vec3 p){return n3(p*2.3+vec3(1.3,4.1,.6))*.62+n3(p*5.1+8.)*.26+n3(p*11.)*.12;}
void main(){vec3 q=normalize(vQ);float l=land(q),kant=1.-abs(normalize(vN).z);
 vec3 f=mix(${glsl('#2a63bd')},${glsl('#3f8fe0')},smoothstep(.3,.5,l));f=mix(f,${glsl('#86cdf0')},smoothstep(.5,.535,l));
 f=mix(f,${glsl('#f2dfa4')},smoothstep(.535,.542,l));f=mix(f,${glsl('#7fc95c')},smoothstep(.556,.566,l));f=mix(f,${glsl('#4f9f4c')},smoothstep(.63,.66,l+.05*n3(q*18.)));
 // Staden ligger i kvällsljus och glittrar. I ett enda fönster lyser det varmt.
 vec3 s=normalize(vec3(.1,.02,1.));float k=mix(.42,1.,nara);vec2 h=(q-s*dot(q,s)).xy*k;float d=length(h*vec2(1.,1.25))+.035*n3(q*22.),stad=smoothstep(.27,.12,d);
 f=mix(f,f*vec3(.42,.42,.7),smoothstep(.5,.12,d));f=mix(f,${glsl('#3a3a6c')},stad*.72);
 vec2 g=h*mix(38.,58.,nara),c=floor(g),r=fract(g)-.5;float hh=h3(vec3(c,2.)),ljus=step(.42,hh)*smoothstep(.36,.2,length(r-(hh-.5)*.3))*stad;
 f=mix(f,mix(${glsl('#ffd98a')},${glsl('#fff4d0')},hh),ljus*.92);
 float v=length(h-vec2(.012,.02));f=mix(f,${glsl('#ffc02e')},smoothstep(.05,.0,v)*.85);f=mix(f,${glsl('#fff6cf')},smoothstep(.017,.012,v));
 // Molnen glider sakta. De ligger aldrig framför staden.
 float a=tid*.012,m=n3(vec3(q.x*cos(a)-q.z*sin(a),q.y*1.7,q.x*sin(a)+q.z*cos(a))*3.4+3.)*.65+n3(q*8.+a*3.)*.35;f=mix(f,${glsl('#ffffff')},smoothstep(.565,.6,m)*.93*smoothstep(.2,.42,d));
 f*=1.-.42*smoothstep(-.1,.95,dot(q,normalize(vec3(.75,-.5,.1))));
 f=mix(f,${glsl('#a8dcff')},pow(kant,3.2)*.9);gl_FragColor=vec4(mix(f,${glsl('#ffe0bd')},luft*.55),1.);
 #include <colorspace_fragment>
}`,
    }));
    // Luften runt jorden, som ett mjukt blått sken.
    const sken = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { luft: this.luft },
      vertexShader: 'varying vec2 vP;void main(){vP=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);float r=length(modelMatrix[0].xyz);c.xy+=position.xy*r;c.z-=r*.6;gl_Position=projectionMatrix*c;}',
      fragmentShader: `uniform float luft;varying vec2 vP;void main(){float d=length(vP);gl_FragColor=vec4(${glsl('#6fb7ff')},smoothstep(1.55,.96,d)*.5*(1.-luft*.7));}`,
    }));
    sken.renderOrder = -2;
    this.jorden.renderOrder = -1;
    this.jorden.add(sken);
    this.jorden.quaternion.setFromUnitVectors(new V(0, 0, 1), Himmel.jord.clone().negate());
    this.g.add(kupol, this.jorden);
    for (const m of [kupol, this.jorden, sken]) m.frustumCulled = false;
  }
  /** Skenet ligger i scenen, inte i himlen, för det räknas i världens mått. */
  get sken() { return this.glimt.m; }
  /** `lut` vrider hela himlen, så att jorden hamnar rakt fram när bron dyker. `vinkel` är hur stor jorden är, i radianer från mitten till kanten. */
  rita(kam: THREE.Vector3, lut: THREE.Quaternion, vinkel: number, luft: number) {
    this.g.position.copy(kam);
    this.g.quaternion.copy(lut);
    this.luft.value = luft;
    const D = 210;
    this.jorden.position.copy(Himmel.jord).multiplyScalar(D);
    this.jorden.scale.setScalar(D * sin(vinkel));
    this.nara.value = mjuk(vinkel, 0.09, 0.3);
    this.jorden.updateMatrixWorld();
    this.glimt.satt(0, this.staden(), D * sin(vinkel) * blanda(0.85, 0.26, this.nara.value) * (1 + 0.08 * sin(tiden.value * 2.2)));
  }
  /** Var staden på jorden är, i världens mått. */
  staden(ut = new V()) {
    return this.g.localToWorld(ut.copy(this.jorden.position).addScaledVector(Himmel.jord, -this.jorden.scale.x * 1.02));
  }
}

/** Kratern på månens topp: platt i mitten, med en låg rund kant. Resten är en boll. */
export const KRATER = { golv: 9.4, kant: 13.2, hojd: 1.35, R: 23 } as const;
const teta0 = Math.asin(KRATER.kant / KRATER.R), mitty = KRATER.hojd - KRATER.R * cos(teta0) - 0.1;
/** Marken i kratern, så långt som hundarna går. */
export const manmark = (x: number, z: number) => { const r = hypot(x, z), f = mjuk(r, KRATER.golv - 2.4, KRATER.kant); return KRATER.hojd * f * f + 0.035 * sin(x * 0.9 + 1) * cos(z * 0.8); };
/** Små kratrar: riktning från månens mitt, storlek och djup. */
const GROPAR: [number, number, number, number][] = [[-7.1, -3.4, 1.15, 0.2], [6.6, -4.6, 1.5, 0.26], [-5.2, 5.6, 0.9, 0.16], [6.9, 4.4, 0.85, 0.14], [-3.1, -8.1, 0.8, 0.13], [3.7, -8.4, 0.6, 0.1]];
export function manen(): THREE.Group {
  const N = 128, rader: [number, number, number][][] = [], farger: string[][] = [], c = new THREE.Color(), GRUND = '#c3c5d6', KANT = '#dcdeea', SKUGG = '#8f91aa';
  // Hål och valkar på resten av bollen, som hundarna ser när de tittar tillbaka.
  const hal = Array.from({ length: 26 }, (_, i) => { const y = 0.72 - (i / 26) * 1.66, r = Math.sqrt(1 - y * y), a = i * 2.4; return { d: new V(cos(a) * r, y, sin(a) * r), r: 0.13 + slump(i, 3) * 0.17 }; }), d = new V();
  const skal = (p: number, r: number) => (p < r * 0.8 ? -1 : p < r ? -1 + 1.9 * mjuk(p, r * 0.8, r) : p < r * 1.35 ? 0.9 * (1 - mjuk(p, r, r * 1.35)) : 0);
  const rad = (r: number, y: number, boll_: boolean) => {
    const punkter: [number, number, number][] = [], f: string[] = [];
    for (let j = 0; j < N; j++) {
      const a = (j / N) * 2 * P, x = sin(a) * r, z = cos(a) * r;
      if (!boll_) {
        let h = 0, t = 0;
        for (const [gx, gz, gr, dj] of GROPAR) { const s = skal(hypot(x - gx, z - gz), gr); h += s * dj; t += s; }
        punkter.push([x, manmark(x, z) + h, z]);
        c.set(GRUND).lerp(new THREE.Color(t < 0 ? SKUGG : KANT), klam(Math.abs(t)) * 0.8).lerp(new THREE.Color(KANT), mjuk(r, 10.8, 12.8) * 0.75);
      } else {
        d.set(x, y - mitty, z).normalize();
        let t = 0;
        for (const q of hal) t += skal(d.angleTo(q.d), q.r);
        t *= mjuk(d.angleTo(new V(0, 1, 0)), teta0, teta0 + 0.16);
        const u = 1 + klam(t, -1, 1) * 0.022 + 0.012 * sin(d.x * 9 + d.y * 7) * sin(d.z * 8);
        punkter.push([d.x * KRATER.R * u, mitty + d.y * KRATER.R * u, d.z * KRATER.R * u]);
        c.set(GRUND).lerp(new THREE.Color(t < 0 ? SKUGG : KANT), klam(Math.abs(t)) * 0.85).lerp(new THREE.Color('#7d7fa0'), 0.5 * mjuk(-d.y, -0.2, 0.9));
      }
      f.push('#' + c.getHexString());
    }
    rader.push(punkter);
    farger.push(f);
  };
  for (let i = 0; i <= 44; i++) rad(max(0.001, (KRATER.kant * i) / 44), 0, false);
  for (let i = 1; i <= 46; i++) { const t = teta0 + ((P - teta0) * i) / 46; rad(max(0.001, KRATER.R * sin(t)), mitty + KRATER.R * cos(t), true); }
  const g = hud(rader, true, false), f = new Float32Array(rader.length * N * 3);
  farger.forEach((q, i) => q.forEach((v, j) => c.set(v).toArray(f, (i * N + j) * 3)));
  // Inne i kratern har marken ingen kontur, den skulle bara bli sprickor. Kanten mot himlen och resten av bollen har en.
  const linje = (g.attributes.normal as THREE.BufferAttribute).clone();
  for (let i = 0; i <= 41; i++) for (let j = 0; j < N; j++) linje.setXYZ(i * N + j, 0, -0.4, 0);
  g.setAttribute('color', new THREE.BufferAttribute(f, 3)).setAttribute('kontur', linje);
  const sten: G[] = Array.from({ length: 30 }, (_, i) => { const a = i * 2.4, r = 4.6 + (i % 9) * 0.95, x = sin(a) * r, z = cos(a) * r, s = 0.12 + slump(i, 1) * 0.26; return Math.abs(x) < 1.9 ? [] : [pa(boll(s, i % 3 ? '#d4d6e4' : '#a9abc2', 9), x, manmark(x, z) + s * 0.25, z, [slump(i, 2), i, 0], [1.2, 0.75, 1])]; }).flat();
  const ut = new THREE.Group();
  ut.add(sak(g, 0.12), sak(ihop(sten), 0.035));
  return ut;
}

/** Ljusringen på marken, med en rund plats i var sin färg för varje sak. */
export function ljusring(r: number, platser: P3[]): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 3.6, r * 3.6).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, pl: { value: platser.map((p) => new THREE.Vector2(p[0], p[2])) }, r: { value: r }, styrka: { value: 1 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float tid,r,styrka;uniform vec2 pl[${platser.length}];varying vec2 vP;
void main(){float d=length(vP),ring=smoothstep(.1,.05,abs(d-r)),sken=.42*smoothstep(r*1.8,r*.2,d)+.4*smoothstep(.75,0.,abs(d-r));vec3 f=${glsl('#ffd873')};float a=max(ring*.95,sken*(.93+.07*sin(tid*1.6)));f=mix(f,${glsl('#fff3bd')},ring);
 for(int i=0;i<${platser.length};i++){float q=length(vP-pl[i]);vec3 g=i%2==0?${glsl('#4a9bff')}:${glsl('#ffc22e')};float p=smoothstep(.86,.82,q);f=mix(f,mix(g,vec3(1.),.22),p*.9);f=mix(f,vec3(1.),smoothstep(.07,.03,abs(q-.8))*.9);a=max(a,p*.86);}
 gl_FragColor=vec4(f,a*styrka);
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
