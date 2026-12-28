import * as THREE from 'three';
import { INST } from '../installningar';
import type { Fjallet } from '../regler/fjallet';
import { SNO } from './fjallfarg';
import { istapp, mjukhojd } from './fjallvaxt';
import { boll, BRUS, dimma, glsl, ihop, malat, pa } from './former';
import type { Hund } from './hund';
import { isen } from './repvy';
import { avsno } from './snovy';
import type { Varldsvy } from './varldsvy';

const V3 = THREE.Vector3, Q = new THREE.Quaternion(), P = Math.PI;
const klam = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mjukt = (x: number) => { const t = klam(x); return t * t * (3 - 2 * t); }, mot = (a: number, b: number, f: number) => a + (b - a) * f;

/** Mjuka moln av snörök, andedräkt och dis, alltid vända mot kameran. Allt ryms i ett enda ritanrop. */
export class Snorok {
  readonly m: THREE.InstancedMesh;
  private data: THREE.InstancedBufferAttribute;
  private alla;
  private n = 0;
  constructor(private antal = 220) {
    const g = new THREE.PlaneGeometry(2, 2);
    this.data = new THREE.InstancedBufferAttribute(new Float32Array(antal * 4), 4);
    g.setAttribute('data', this.data);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
      vertexShader: 'attribute vec4 data;varying vec2 vP;varying vec4 vD;varying float vZ;void main(){vP=position.xy;vD=data;vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float s=length(instanceMatrix[0].xyz);m.xy+=position.xy*s;m.z+=s*.4;vZ=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: `${BRUS}uniform vec3 df;uniform float dn,dl;varying vec2 vP;varying vec4 vD;varying float vZ;
void main(){float r=length(vP)+(n3(vec3(vP*1.7,vD.y))-.5)*.75;float a=vD.x*(1.-smoothstep(.28,.92,r));if(a<.004)discard;
vec3 f=mix(vec3(.72,.82,.97),vec3(.985,.995,1.),smoothstep(-.6,.5,vP.y+(n3(vec3(vP*2.6,vD.y+3.))-.5)*.7));f=mix(f,vec3(1.,.8,.5),vD.z);
f=mix(f,df,smoothstep(dn,dl,vZ));gl_FragColor=vec4(f,a);
#include <colorspace_fragment>
}`,
    }), antal);
    this.m.frustumCulled = false;
    this.m.renderOrder = 6;
    this.alla = Array.from({ length: antal }, () => ({ p: new V3(), v: new V3(), t: 9, liv: 1, s: 0, a: 0, vax: 1, tung: 0 }));
  }
  /** s är radien, a hur tät den är, vax hur mycket den växer och tung hur fort den sjunker. */
  puff(p: THREE.Vector3 | readonly [number, number, number], v: readonly [number, number, number], s: number, liv: number, a = 0.6, vax = 1.8, tung = 0, varm = 0) {
    const i = this.n++ % this.antal, q = this.alla[i];
    Object.assign(q, { t: 0, liv, s, a, vax, tung });
    if (p instanceof V3) q.p.copy(p);
    else q.p.set(p[0], p[1], p[2]);
    q.v.set(...v);
    this.data.setXYZW(i, 0, i * 7.3, varm, 0);
  }
  steg(dt: number) {
    const o = new THREE.Matrix4();
    this.m.visible = this.alla.some((q) => q.t < q.liv);
    if (!this.m.visible) return;
    this.alla.forEach((q, i) => {
      q.t += dt;
      const f = q.t / q.liv;
      if (f >= 1) return void (this.data.setX(i, 0), this.m.setMatrixAt(i, o.makeScale(1e-4, 1e-4, 1e-4)));
      q.p.addScaledVector(q.v, dt);
      q.v.multiplyScalar(1 - Math.min(1, dt * 1.7)).y -= q.tung * dt;
      const s = q.s * (1 + (q.vax - 1) * (1 - (1 - f) ** 2));
      this.data.setX(i, q.a * Math.min(1, f * 7) * (1 - f) ** 1.3);
      this.m.setMatrixAt(i, o.makeScale(s, s, s).setPosition(q.p));
    });
    this.data.needsUpdate = this.m.instanceMatrix.needsUpdate = true;
  }
}

/** Tassavtryck i den djupa snön. De äldsta fylls igen och bleknar. */
class Tasspar {
  readonly m: THREE.InstancedMesh;
  private data;
  private fodd: Float32Array;
  private n = 0;
  constructor(private antal = 190, private liv = 26) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-P / 2);
    this.data = new THREE.InstancedBufferAttribute(new Float32Array(antal * 2), 2);
    this.fodd = new Float32Array(antal).fill(-99);
    g.setAttribute('data', this.data);
    this.m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
      vertexShader: 'attribute vec2 data;varying vec2 vP;varying float vA,vZ;void main(){vP=vec2(position.x,-position.z)*2.;vA=data.x;vec4 m=modelViewMatrix*instanceMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}',
      // En stor trampdyna och fyra tår, mörka i botten, med en ljus vall av snö runt om.
      fragmentShader: `uniform vec3 df;uniform float dn,dl;varying vec2 vP;varying float vA,vZ;
void main(){vec2 p=vP;float d=length((p-vec2(0.,-.2))/vec2(1.15,.95))-.36;
for(int i=0;i<4;i++){float s=float(i)-1.5;d=min(d,length((p-vec2(s*.3,.38-.12*s*s*.5+.06))/vec2(.85,1.1))-.155);}
float inne=1.-smoothstep(-.03,.05,d),vall=(1.-smoothstep(.02,.26,d))*(1.-inne);
vec3 f=mix(vec3(1.),mix(${glsl('#5f86cc')},${glsl('#8fb0e4')},smoothstep(-.35,.5,-p.y)),inne);f=mix(f,df,smoothstep(dn,dl,vZ)*.8);
gl_FragColor=vec4(f,(inne*.78+vall*.3)*vA);
#include <colorspace_fragment>
}`,
    }), antal);
    this.m.frustumCulled = false;
  }
  satt(p: THREE.Vector3, normal: THREE.Vector3, vinkel: number, storlek: number, t: number) {
    const i = this.n++ % this.antal, o = new THREE.Matrix4().makeRotationY(vinkel + P);
    Q.setFromUnitVectors(new V3(0, 1, 0), normal);
    this.m.setMatrixAt(i, new THREE.Matrix4().makeRotationFromQuaternion(Q).multiply(o).scale(new V3(storlek, 1, storlek)).setPosition(p));
    this.m.instanceMatrix.needsUpdate = true;
    this.fodd[i] = t;
  }
  rita(t: number) {
    // De blir grundare i tre steg och är sedan borta.
    for (let i = 0; i < this.antal; i++) this.data.setX(i, klam((this.fodd[i] + this.liv - t) / 9) * +(t >= this.fodd[i]));
    this.data.needsUpdate = true;
  }
}

/** Pälsen med snö på, mest uppifrån och från sidan där det blåser. `snon` är hur mycket, från 0 till 1. */
const snopalsen = (snon = { value: 0 }) => {
  const m = malat.clone();
  m.onBeforeCompile = (s, r) => {
    malat.onBeforeCompile(s, r);
    Object.assign(s.uniforms, { snon });
    s.vertexShader = 'varying vec3 vNv;\n' + s.vertexShader.replace('vQ=position;', 'vQ=position;vNv=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader = 'uniform float snon;varying vec3 vNv;\n' + s.fragmentShader.replace('diffuseColor.rgb*=.84+.3*akv;', `diffuseColor.rgb*=.84+.3*akv;
float vt=max(dot(vNv,vec3(0.,.3,-.95)),vNv.y),tackt=vt*.55+n3(vQ*6.5)*.42+n3(vQ*17.)*.14-1.12+snon*1.42;
diffuseColor.rgb=mix(diffuseColor.rgb,mix(${glsl(SNO.skugga)},vec3(.97,.985,1.),smoothstep(.0,.3,tackt)),smoothstep(-.015,.04,tackt)*step(.01,snon));
float snovit=smoothstep(-.015,.04,tackt)*step(.01,snon);`)
      // Vit päls lyser svagt av sig själv, som snön, och får inga hårda streck i skuggan.
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.17,.2,.25)*snovit;').replace('smoothstep(.1,.6,streck)', 'smoothstep(.1,.6,streck)*(1.-.8*snovit)');
  };
  m.customProgramCacheKey = () => 'malat-snopals';
  return m;
};
/** Snö som klistrar sig fast i pälsen. Pälsen får låna en egen färg så länge. */
class Snopals {
  private snon = { value: 0 };
  private delar: THREE.Mesh[] | null = null;
  private farg = snopalsen(this.snon);
  constructor(private hund: Hund) {}
  rita(hur: number) {
    if (hur < 0.01 && !this.delar) return;
    if (!this.delar) {
      this.delar = [];
      const { g, ogon, gap } = this.hund.f;
      g.traverse((o) => { if ((o as THREE.Mesh).material === malat && o !== ogon && o !== gap) this.delar!.push(o as THREE.Mesh); });
    }
    this.snon.value = hur;
    for (const m of this.delar) m.material = hur < 0.01 ? malat : this.farg;
    if (hur < 0.01) this.delar = null;
  }
}

/** Ett avtryck av en hel hund, för den som landar på magen i den mjuka snön. Nätet läggs om efter marken varje gång. */
class Hundspar {
  readonly m: THREE.Mesh;
  private fodd = -99;
  private syns = { value: 0 };
  constructor() {
    const g = new THREE.PlaneGeometry(2, 2, 14, 14);
    g.setAttribute('led', g.attributes.position.clone());
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { syns: this.syns, df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
      vertexShader: 'attribute vec3 led;varying vec2 vP;varying float vZ;void main(){vP=led.xy;vec4 m=modelViewMatrix*vec4(position,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}',
      // Kropp, huvud, nos, öron, fyra ben som spretar och en svans.
      fragmentShader: `uniform vec3 df;uniform float dn,dl,syns;varying vec2 vP;varying float vZ;
float e(vec2 p,vec2 c,vec2 r,float v){p-=c;float s=sin(v),k=cos(v);p=vec2(k*p.x+s*p.y,k*p.y-s*p.x)/r;return (length(p)-1.)*min(r.x,r.y);}
float mi(float a,float b){float h=max(.08-abs(a-b),0.)/.08;return min(a,b)-h*h*.02;}
void main(){vec2 p=vP,q=vec2(abs(p.x),p.y);float d=mi(e(p,vec2(0.,-.2),vec2(.31,.4),0.),e(p,vec2(0.,.4),vec2(.27,.25),0.));
d=mi(d,e(p,vec2(0.,.68),vec2(.12,.13),0.));d=mi(d,e(q,vec2(.3,.42),vec2(.1,.2),.42));d=mi(d,e(q,vec2(.36,.03),vec2(.22,.115),.35));d=mi(d,e(q,vec2(.33,-.5),vec2(.2,.125),-.5));d=mi(d,e(p,vec2(.08,-.74),vec2(.06,.2),.35));
float inne=1.-smoothstep(-.015,.025,d),vall=(1.-smoothstep(0.,.13,d))*(1.-inne);
vec3 f=mix(vec3(1.),mix(${glsl('#5f86cc')},${glsl('#8fb0e4')},smoothstep(-.02,-.17,d)*.6+smoothstep(-.6,.6,-p.y)*.4),inne);f=mix(f,df,smoothstep(dn,dl,vZ)*.8);
gl_FragColor=vec4(f,(inne*.8+vall*.55)*syns);
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = this.m.visible = false;
  }
  satt(h: { x: number; z: number; vinkel: number }, storlek: number, hojd: (x: number, z: number) => number, t: number) {
    const { position: p, led } = this.m.geometry.attributes, s = Math.sin(h.vinkel), c = Math.cos(h.vinkel);
    for (let i = 0; i < p.count; i++) { const a = led.getX(i) * storlek, b = led.getY(i) * storlek, x = h.x - a * c + b * s, z = h.z + a * s + b * c; p.setXYZ(i, x, hojd(x, z) + 0.035, z); }
    p.needsUpdate = true;
    this.fodd = t;
  }
  rita(t: number) {
    this.syns.value = klam((this.fodd + 20 - t) / 8) * klam((t - this.fodd) / 0.1);
    this.m.visible = this.syns.value > 0;
  }
}

/** Så högt över tassarnas plats i reglerna sitter svansens fäste på den som hänger i repet. */
const HANG = 0.99;
/** Den stora är längre än den lilla och står därför så här mycket längre fram på ankarliften. Då ligger bygeln mot baken på båda, i stället för rakt genom den stora. */
const LANGRE = 0.3;
type Typ = 'liften' | 'rullar' | '' | 'halkar' | 'blasten' | 'repet' | 'lyfts' | 'vinschen' | 'kana' | 'moln' | 'slungan' | 'slade' | 'halsduken';
/** Hundarnas egna ställningar på fjället, tassavtrycken efter dem, andedräkten i kylan och snön som blir liggande på nosen. */
export class Fjallhundar {
  readonly rok = new Snorok();
  private spar = new Tasspar();
  private magar = [new Hundspar(), new Hundspar()];
  private nu = 0;
  private f: Fjallet;
  private kurar = [0, 0];
  private lage: { typ: Typ; w: number; gick: number; sida: number; fore: THREE.Vector3; anda: number; sno: number; full: number; mossa: THREE.Object3D | null; pals: Snopals | null; tapp: number; horn: THREE.Object3D | null; hang: number; spjarn: number }[];
  /** Vevens handtag och axel på vinschen, dit den som vevar sträcker sina tassar. */
  readonly vev = { tag: new V3(), axel: new V3(), vinkel: 0 };

  constructor(private vy: Varldsvy, private yta: (x: number, z: number) => number) {
    this.f = vy.v.egna as Fjallet;
    this.lage = vy.v.hundar.map((_, i) => ({ typ: '', w: 0, gick: 0, sida: 1, fore: new V3(), anda: 1 + i * 1.1, sno: 0, full: 1.9, mossa: null, pals: null, tapp: 0, horn: null, hang: 0, spjarn: 0 }));
    // Den snöiga pälsen syns först i blåsten. Ett gömt prov av den gör att materialet är klart från början, se `varmUpp`.
    const prov = new THREE.Mesh(new THREE.BoxGeometry(), snopalsen());
    prov.visible = false;
    prov.castShadow = prov.receiveShadow = true;
    vy.rot.add(this.rok.m, this.spar.m, prov, ...this.magar.map((q) => q.m));
  }
  /** Rakt ner i den mjuka snön. Hela hunden lämnar ett avtryck och får en mössa av snö. */
  mjukt(i: number) {
    const h = this.vy.v.hundar[i];
    this.magar[i].satt(h, this.vy.v.typer[i].kropp.radie * 3.1, (x, z) => this.yta(x, z) + mjukhojd(x, z), this.nu);
    this.snoa(i);
  }
  /** Hunden får snö över sig och skakar av sig den efter en stund. */
  snoa(i: number, kvar = 1.9) {
    this.lage[i].sno = this.lage[i].full = kvar;
  }

  private mal = { p: new V3(), w: 0 };
  /** Båda vrider huvudet mot något i världen, så mycket som `w` säger. */
  ser(p: readonly [number, number, number], w: number) {
    this.mal.p.set(...p);
    this.mal.w = w;
  }

  /** Hunden får en istapp i pannan, som sitter kvar en stund. */
  tappen(i: number) {
    this.lage[i].tapp = 5.5;
  }

  /** Vrider hela hunden runt en punkt i världen. */
  private kring({ f }: Hund, p: THREE.Vector3, axel: THREE.Vector3, a: number) {
    Q.setFromAxisAngle(axel, a);
    f.g.position.sub(p).applyQuaternion(Q).add(p);
    f.g.quaternion.premultiply(Q);
  }
  private ben({ f }: Hund, w: number, mal: (fram: number, sida: number) => { x: number; z?: number; ner?: number }) {
    for (const { m, fram, sida } of f.ben) {
      const q = mal(fram, sida), y0 = m.userData.y as number;
      m.rotation.x = mot(m.rotation.x, q.x, w);
      m.rotation.z = mot(m.rotation.z, (q.z ?? 0) * sida, w);
      m.position.y = mot(m.position.y, y0 + (0.19 - y0) * (q.ner ?? 0), w);
    }
  }
  /** Öronen: ut åt sidorna och bak, i radianer. */
  private oron({ f }: Hund, w: number, ut: number, bak: number, t: number, fladder = 0.1) {
    f.oron.forEach(({ m, sida }, i) => {
      m.rotation.z = mot(m.rotation.z, sida * (ut + Math.sin(t * 23 + i * 1.7) * fladder), w);
      m.rotation.x = mot(m.rotation.x, bak + Math.sin(t * 19 + i * 2.3) * fladder, w);
    });
  }
  private glad({ f }: Hund, hur: number) {
    if (hur < 0.12) return;
    f.gap.visible = true;
    f.gap.scale.set(0.8 + hur * 0.2, 0.25 + hur * 0.95, 0.9);
  }

  /** Körs efter att hundarna har ställt sig som vanligt, och lägger till det som bara finns här. */
  rita(hundar: readonly Hund[], t: number, dt: number) {
    const { v } = this.vy, { f } = this, X = new V3(1, 0, 0), Z = new V3(0, 0, 1);
    hundar.forEach((hund, i) => {
      const h = v.hundar[i], q = this.lage[i], stor = v.typer[i].formaga === 'klibb', d = hund.f, R = v.typer[i].kropp;
      const typ: Typ = f.moln[i] ? 'moln' : h.ombord === 'kulan' ? 'rullar' : h.snurr ? '' : h.ombord === 'repet' ? (stor ? 'lyfts' : f.rep.gor === 'sving' ? 'repet' : '') : (['kana', 'liften', 'slungan', 'slade', 'halsduken', 'vinschen'] as const).find((k) => k === h.ombord) ?? (f.flackar.nu[i] || (f.blank.pa[i]?.hall ?? -1) >= 0 ? 'halkar' : f.blast.tar[i] > 0.12 && !f.skutt.nu[i] ? 'blasten' : '');
      if (typ && typ !== q.typ) (q.typ = typ), (q.w = Math.min(q.w, 0.35));
      q.w = typ ? Math.min(1, q.w + dt * 8) : Math.max(0, q.w - dt * 7);
      // Framben som har sträckt sig efter veven är vanliga igen så fort hunden hoppar därifrån.
      if (!h.paMarken) for (const { m } of d.ben) m.scale.y = 1;
      const w = mjukt(q.w), nos = d.g.rotation.y, hoger = new V3(Math.cos(nos), 0, -Math.sin(nos));
      if (w > 0) switch (q.typ) {
        case 'blasten': {
          // Rakt emot vinden: nosen ner, hela kroppen framåt och öronen rakt bakåt.
          const k = f.blast.tar[i] * w, emot = Math.max(0, -Math.cos(nos)), fast = stor && f.blast.fast > 0, bas = d.g.position.clone();
          this.kring(hund, bas, hoger, 0.2 * k * emot);
          d.huvud.rotation.x += 0.16 * k * emot;
          // I en kastby tar den spjärn: ner med bröstet och tassarna brett isär.
          if (stor) q.spjarn += (+(f.blast.spjarn && !f.blast.mojnar) - q.spjarn) * Math.min(1, dt * 13);
          if (stor && q.spjarn > 0.01) {
            const e = mjukt(q.spjarn) * w;
            this.ben(hund, e, (fram) => ({ x: fram > 0 ? -0.42 : 0.5, z: 0.2 }));
            this.kring(hund, bas, hoger, 0.1 * e);
            d.g.position.y -= 0.07 * e;
            d.huvud.rotation.x += 0.22 * e;
            d.g.rotation.z += Math.sin(t * 27) * 0.012 * e * f.blast.byn;
          }
          this.oron(hund, k, 0.3, -1.3 * emot, t, fast ? 0.02 : 0.17);
          // Insnöad står den alldeles still och huttrar, och drar in luft innan den nyser.
          if (fast) {
            const sug = klam((f.blast.fast - INST.fjall.blast.nyser + 0.9) / 0.8);
            d.g.rotation.z += Math.sin(t * 34) * 0.014;
            d.huvud.rotation.x -= 0.62 * sug * sug;
            this.kring(hund, bas, hoger, -0.12 * sug * sug);
          }
          break;
        }
        case 'repet': {
          // Den hänger i repet med munnen: nosen upp mot kroken, kroppen rakt ner i linje med repet och benen springande i luften.
          const mun = hund.munnen(), k = f.rep.nu?.krok ?? [mun.x, mun.y + 5, 0], v_ = Math.abs(f.rep.fart), kick = 10 + v_ * 3;
          this.kring(hund, mun, hoger, -0.78 * w);
          this.kring(hund, mun, Z, Math.atan2(mun.x - k[0], k[1] - mun.y) * w);
          d.huvud.rotation.x = mot(d.huvud.rotation.x, -0.42, w);
          this.ben(hund, w, (fram, sida) => ({ x: Math.sin(t * kick + (fram * sida > 0 ? 0 : P)) * 0.75 - fram * 0.15, z: 0.12 }));
          this.oron(hund, w, 0.35 + klam(v_ * 0.5, 0, 0.9), -0.35 - v_ * 0.35, t, 0.12);
          break;
        }
        case 'lyfts': {
          const { lage, vinkel, vfart, fart } = f.vinsch;
          if (lage !== 'mark') q.hang += ((lage === 'hanger' ? 1 : 0) - q.hang) * Math.min(1, dt * 9);
          const upp = mjukt(q.hang) * w, bak = (1 - mjukt(q.hang)) * w, bas = d.g.position.clone();
          // Först släpas hon baklänges över snön, med alla fyra tassarna emot.
          if (bak > 0.01) {
            this.kring(hund, bas, hoger, -0.13 * bak);
            d.kropp.position.y -= (d.kropp.userData.mage as number) * 0.22 * bak;
            this.ben(hund, bak, (fram, sida) => ({ x: (fram > 0 ? -0.72 : -0.5) + Math.sin(t * 31 + sida) * 0.05, z: 0.22 }));
            this.oron(hund, bak, 0.2, 0.35, t, 0.1);
          }
          // Sedan hänger hon i svansen, med rumpan uppåt rakt under repet, och simmar med tassarna.
          if (upp > 0.01) {
            const mal = bas.clone().add(new V3(0, HANG, 0)), sist = !f.vinsch.nasta(), takt = sist ? 5 + fart * 9 : 5.2;
            d.g.position.addScaledVector(mal.clone().sub(d.svans.getWorldPosition(new V3())), upp);
            const rot = d.svans.getWorldPosition(new V3());
            this.kring(hund, rot, hoger, 1.2 * upp);
            this.kring(hund, rot, Z, (vinkel - vfart * 0.2 + Math.sin(t * 2.1) * 0.05) * upp);
            d.kropp.rotation.x = mot(d.kropp.rotation.x, -0.12 + Math.sin(t * 2.6) * 0.05, upp);
            d.huvud.rotation.x = mot(d.huvud.rotation.x, -0.55 + Math.sin(t * 1.7) * 0.12, upp);
            d.huvud.rotation.y = mot(d.huvud.rotation.y, Math.sin(t * 1.3) * 0.4, upp);
            q.gick += dt * takt;
            this.ben(hund, upp, (fram, sida) => ({ x: (fram > 0 ? -0.55 : 0.35) + Math.sin(q.gick + (fram * sida > 0 ? 0 : P)) * 0.55, z: 0.2 }));
            this.oron(hund, upp, 0.95, 0.5, t, 0.05 + Math.abs(vfart) * 0.05);
          }
          break;
        }
        case 'vinschen': {
          // På bakbenen, med båda framtassarna på veven. Hela kroppen följer med runt, och huvudet är vänt mot kompisen i repet.
          const { tag, axel, vinkel } = this.vev, slar = klam(f.vinsch.slar / 0.3), a = 0.78 + 0.15 * Math.sin(vinkel) + slar * 0.16, fram = new V3(Math.sin(nos), 0, Math.cos(nos));
          const tass = d.g.position.clone().addScaledVector(fram, -0.26), vill = axel.clone().addScaledVector(fram, -0.36 - slar * 0.08 + 0.07 * Math.cos(vinkel));
          d.g.position.addScaledVector(fram, vill.sub(tass).dot(fram) * w);
          this.kring(hund, d.g.position.clone().addScaledVector(fram, -0.26), hoger, -a * w);
          for (const { m, fram: fr, sida } of d.ben) {
            if (fr < 0) { m.rotation.x = mot(m.rotation.x, a * 0.9, w); m.rotation.z = mot(m.rotation.z, 0.16 * sida, w); continue; }
            m.parent!.updateWorldMatrix(true, false);
            // Varje framtass når sin ände av handtaget. Benet sträcker sig så långt som det behövs.
            const p = m.parent!.worldToLocal(tag.clone().addScaledVector(hoger, sida * 0.075)).sub(m.position), l = p.length(), y0 = m.userData.y as number;
            m.rotation.x = mot(m.rotation.x, Math.atan2(-p.z, -p.y), w);
            m.rotation.z = mot(m.rotation.z, Math.asin(klam(p.x / l, -0.5, 0.5)), w);
            m.scale.y = mot(1, klam((l + 0.04) / y0, 0.62, 1.8), w);
          }
          const van = v.hundar[1 - i];
          d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.42 - 0.1 * Math.sin(vinkel) - klam(Math.atan2(van.y - h.y, Math.hypot(van.x - h.x, van.z - h.z)), -0.35, 0.6) * 0.6, w);
          d.huvud.rotation.y = mot(d.huvud.rotation.y, 0.5 + Math.sin(t * 1.9) * 0.1, w);
          this.oron(hund, w, 0.35 + slar * 0.7, -0.15 - Math.min(0.4, f.vinsch.fart * 0.5), t, 0.05 + f.vinsch.fart * 0.08);
          this.glad(hund, w * Math.min(0.7, f.vinsch.fart));
          break;
        }
        case 'halkar': {
          // Benen glider isär åt var sitt håll, rumpan svänger och svansen håller balansen.
          const bas = d.g.position.clone(), tid = f.flackar.nu[i]?.tid ?? 1, sving = Math.sin(t * 6.1 + i * 2) * 0.24 * mjukt(tid / 0.3), vagg = Math.sin(t * 9.3 + i) * 0.06;
          d.kropp.position.y -= (d.kropp.userData.mage as number) * w * 0.36;
          this.kring(hund, bas, new V3(0, 1, 0), sving * w);
          this.kring(hund, bas, new V3(Math.sin(nos), 0, Math.cos(nos)), vagg * w);
          this.ben(hund, w, (fram, sida) => ({ x: (fram > 0 ? -0.62 : 0.55) + Math.sin(t * 17 + fram * 2 + sida) * 0.08, z: 0.55 + Math.sin(t * 13 + sida * 2) * 0.06, ner: 0.25 }));
          d.huvud.rotation.x = mot(d.huvud.rotation.x, -0.2, w);
          d.huvud.rotation.y = mot(d.huvud.rotation.y, -sving * 1.3, w);
          d.svans.rotation.y = mot(d.svans.rotation.y, Math.sin(t * 15) * 0.7, w);
          this.oron(hund, w, 0.75, -0.4, t, 0.12);
          this.glad(hund, w * 0.85);
          break;
        }
        case 'liften': {
          // Bygeln trycker mot baken: hunden står emot med tassarna i spåret och lutar sig som bygeln. Under grenarna trycker den sig ner, och tippar allt åker den på magen.
          const q_ = f.lift, n = stor ? 1 : 0, ner = Math.max(q_.ner[n], q_.lage === 'kanar' ? 1 : 0), luften = q_.upp[n] > 0.03 ? 1 : 0, bas = d.g.position.clone(), fram = new V3(Math.sin(nos), 0, Math.cos(nos)), sned = klam(-h.vx * 0.05, -0.16, 0.16);
          const gar = q_.lage === 'aker' ? 1 : 0, skak = Math.sin(t * 19 + i * 2) * 0.03 * gar;
          d.kropp.position.y -= (d.kropp.userData.mage as number) * w * (0.1 + ner * 0.76);
          this.kring(hund, bas, hoger, (0.16 * gar * (1 - ner) - (luften ? klam(h.vy * 0.05, -0.2, 0.2) : 0)) * w);
          this.kring(hund, bas, fram, (q_.lut * (n ? 0.9 : 0.9) + sned + skak * 0.3) * w);
          if (n) d.g.position.z -= LANGRE * w;
          this.ben(hund, w, (fram_, sida) => luften ? { x: fram_ > 0 ? -0.75 : 0.85, z: 0.12, ner: 0.45 } : { x: mot(fram_ > 0 ? -0.34 : -0.2, fram_ > 0 ? -1.3 : 1.25, ner) + skak * sida, z: 0.1 + ner * 0.16, ner });
          d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.04 - 0.22 * ner, w);
          const small = klam(1 - q_.snopen[n] / 0.7);
          if (small > 0) d.huvud.rotation.z += Math.sin(t * 30) * 0.22 * small;
          this.oron(hund, w, 0.3 + 0.25 * ner, -0.35, t, 0.1);
          this.glad(hund, w * (0.75 - 0.6 * small));
          break;
        }
        case 'kana': case 'moln': case 'slungan': {
          // På magen med alla fyra benen rakt ut.
          const kana = q.typ === 'kana', runt = q.typ === 'slungan', plan = Math.hypot(h.vx, h.vz), ut = runt ? klam(f.slunga.fart / 4.6) : 0;
          d.kropp.position.y -= (d.kropp.userData.mage as number) * w * 0.92;
          d.kropp.rotation.x = mot(d.kropp.rotation.x, kana ? -0.05 : -0.02, w);
          d.huvud.rotation.x = mot(d.huvud.rotation.x, kana ? -0.18 : runt ? -0.1 : 0.05, w);
          const bas = d.g.position.clone();
          if (kana) this.kring(hund, bas, hoger, klam(Math.atan2(-h.vy, Math.max(1, plan)), -0.7, 0.7) * w);
          // Med repet i munnen: nosen in mot vännen, och baken slängs utåt och lättar från isen.
          if (runt) this.kring(hund, hund.munnen(), hoger, 0.16 * ut * w);
          this.ben(hund, w, (fram, sida) => ({ x: fram > 0 ? -1.42 + Math.sin(t * 13 + sida) * 0.06 : 1.4 + Math.sin(t * 11 + sida * 2) * 0.08, z: runt ? 0.35 + ut * 0.25 : 0.2, ner: 1 }));
          if (q.typ === 'moln') this.oron(hund, w, 0.15, 0, t, 0.03);
          else this.oron(hund, w, 0.45 + ut * 0.8, -0.55, t, 0.14);
          if (!runt) this.glad(hund, w * (q.typ === 'moln' ? 0.3 : 0.8));
          break;
        }
        case 'rullar': {
          // Fast på snögubbens huvud: platt på magen mot det, med nosen utåt och tassarna åt alla håll, och så far den runt.
          const l = f.kulan.nu(), upp = d.g.position.clone().sub(new V3(l.x, l.y, l.z)).normalize(), ut = new V3(upp.x, upp.y, 0.001).normalize(), fram = ut.addScaledVector(upp, -ut.dot(upp)).normalize(), sidan = new V3().crossVectors(upp, fram);
          d.g.quaternion.slerp(Q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(sidan, upp, fram)), w);
          d.kropp.position.y -= (d.kropp.userData.mage as number) * w * 0.8;
          this.ben(hund, w, (fram_, sida) => ({ x: fram_ > 0 ? -1.15 + Math.sin(t * 15 + sida) * 0.12 : 1.15 + Math.sin(t * 13 + sida * 2) * 0.12, z: 0.75, ner: 0.7 }));
          d.huvud.rotation.x = mot(d.huvud.rotation.x, -0.25, w);
          this.oron(hund, w, 0.9, -0.3, t, 0.2);
          break;
        }
        case 'slade': {
          const S = f.slade, luften = S.lage === 'hoppar', vick = S.lage === 'vickar' ? klam(-S.stig / 0.3) : 0, fart = klam(S.fart / 9), svaj = Math.sin(t * 7.3 + i) * 0.03 * fart;
          // Hela hunden följer slädens lutning, runt sina egna tassar.
          const bas = d.g.position.clone(), fram = new V3(Math.sin(nos), 0, Math.cos(nos));
          this.kring(hund, bas, hoger, -S.stig * w);
          this.kring(hund, bas, fram, -S.lut * 1.25 * w);
          const sidan = X.clone().applyQuaternion(d.g.quaternion);
          if (stor) {
            // På medarna längst bak, med framtassarna på räcket.
            const bak = d.g.localToWorld(new V3(0, 0, -R.hojd * 0.32));
            this.kring(hund, bak, sidan, (-0.72 + svaj) * w);
            this.ben(hund, w, (fram_, sida) => (fram_ > 0 ? { x: -0.62 + Math.abs(S.sida) * 0.01 - sida * S.sida * 0.03, z: 0.1 } : { x: 0.62, z: 0.14 }));
            // På kanten tittar den över kompisens huvud, först åt ena hållet och sedan åt det andra.
            d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.5 - vick * 0.2, w);
            d.huvud.rotation.y = mot(d.huvud.rotation.y, vick ? Math.sin(t * 2.3) * 0.5 : klam(-S.sida * 0.09, -0.6, 0.6), w);
          } else {
            // Längst fram, sittande med nosen i vinden.
            const bak = d.g.localToWorld(new V3(0, 0, -R.hojd * 0.3));
            this.kring(hund, bak, sidan, (-0.5 + svaj - (luften ? 0.15 : 0)) * w);
            this.ben(hund, w, (fram_, sida) => (fram_ > 0 ? { x: 0.42 + Math.sin(t * 9 + sida) * 0.03 * fart, z: 0.1 } : { x: -0.85, z: 0.35 }));
            d.huvud.rotation.x += (0.3 + vick * 0.32) * w;
          }
          this.oron(hund, w, luften ? 1.25 : 0.4 + fart * 0.5 + S.over * 0.2, -0.3 - fart * 0.75, t, 0.06 + fart * 0.12);
          this.glad(hund, w * (0.25 + fart * 0.5));
          break;
        }
        case 'halsduken': {
          // Dragkamp: rumpan bakåt, framtassarna i snön och huvudet lågt.
          const drar = f.halsduk.dragen > 0 && !f.halsduk.loss ? 1 : 0, bak = d.g.localToWorld(new V3(0, 0, -R.hojd * 0.35));
          this.kring(hund, bak, hoger, (-0.05 - 0.2 * drar) * w);
          this.ben(hund, w, (fram) => ({ x: fram > 0 ? -0.3 - 0.45 * drar : -0.1 - 0.4 * drar, z: 0.12 }));
          d.huvud.rotation.x = mot(d.huvud.rotation.x, 0.42 - 0.1 * drar, w);
          d.huvud.rotation.y = mot(d.huvud.rotation.y, Math.sin(t * 13) * 0.16 * drar, w);
          this.glad(hund, w * 0.3);
        }
      }
      // I snöbollskriget kurar den som är skyddad bakom vallen. Den som blev träffad ryms i snögubben.
      if (f.krig.lage !== 'vantar') {
        const fryst = f.krig.frusen[i] > 0, s = fryst ? 0.5 : 1;
        this.kurar[i] = mot(this.kurar[i], f.krig.skyddad(i as 0 | 1) && !fryst && h.paMarken ? 1 : 0, Math.min(1, dt * 12));
        const mitt = new V3(h.x, h.y + (fryst ? 0.2 : 0), h.z);
        d.g.position.sub(mitt).multiplyScalar(s).add(mitt);
        d.g.scale.multiplyScalar(s).multiply(new V3(1, 1 - this.kurar[i] * 0.2, 1));
        this.oron(hund, this.kurar[i], 0.7, -0.3, t, 0.05);
        if (f.krig.lage === 'firar' && f.krig.vann === i) this.glad(hund, 1);
      }
      // I snöbollen sträcker hon på sig när bollen växer, så att nosen, tassarna och svansen alltid sticker ut.
      if (h.ombord === f.rulle.d.id) {
        const mitt = new V3(h.x, h.y + R.hojd / 2, h.z), s = 1.06 + Math.max(0, f.rulle.r - 0.8) * 1.05;
        d.g.position.sub(mitt).multiplyScalar(s).add(mitt);
        d.g.scale.multiplyScalar(s);
        this.ben(hund, 1, (fram, sida) => ({ x: fram * -0.5 + Math.sin(t * 15 + sida * 2) * 0.22, z: 0.4 }));
        this.oron(hund, 1, 0.8, -0.3, t, 0.2);
        this.glad(hund, f.rulle.lage === 'rullar' ? 1 : 0.4);
      }
      if (this.mal.w > 0) {
        const { p, w: ser } = this.mal, s = Math.atan2(p.x - h.x, p.z - h.z) - nos, sida = klam(Math.atan2(Math.sin(s), Math.cos(s)), -1.15, 1.15);
        d.huvud.rotation.y = mot(d.huvud.rotation.y, sida, ser);
        d.huvud.rotation.x = mot(d.huvud.rotation.x, -0.16, ser);
      }
      // I blåsten yr den stora in, och den som har rullat sig hos björnen är vit så länge snön sitter kvar.
      const insnoad = Math.max(stor && !f.blast.mojnar ? f.blast.sno : 0, mjukt(f.bjornen.vit[i] * 1.6));
      if (insnoad || q.pals) (q.pals ??= new Snopals(hund)).rita(insnoad);
      this.snon(hund, q, t, dt, klam(insnoad * 4 - 3));
      this.horn(hund, q, i, dt);
      this.sparen(i, q, t);
      // Varm luft ur nosen, i lugna andetag.
      q.anda -= dt * (1 + klam(Math.hypot(h.vx, h.vz) / 7) * 0.8);
      if (q.anda < 0 && !this.vy.film) {
        q.anda = 2 + Math.sin(t * 3.1 + i) * 0.35;
        const p = d.huvud.localToWorld(new V3(0, 0.02, 0.42)), fram = new V3(Math.sin(nos), 0, Math.cos(nos));
        for (let k = 0; k < 3; k++) this.rok.puff(p.clone().addScaledVector(fram, k * 0.07), [fram.x * (0.5 + k * 0.2) + h.vx * 0.5, 0.24 + k * 0.05, fram.z * (0.5 + k * 0.2) + h.vz * 0.5], 0.09 + k * 0.03, 0.9 + k * 0.15, 0.42, 2.6);
      }
    });
    this.nu = t;
    this.spar.rita(t);
    for (const q of this.magar) q.rita(t);
    this.rok.steg(dt);
  }
  /** Snön på huvudet, tills hunden skakar av sig den. */
  private snon(hund: Hund, q: (typeof this.lage)[number], t: number, dt: number, insnoad = 0) {
    if (!q.sno && !q.mossa && !insnoad) return;
    if (!q.mossa) {
      const g = (hund.f.huvud.children[0] as THREE.Mesh).geometry;
      g.computeBoundingBox();
      const topp = g.boundingBox!.max.y - 0.06, z = (g.boundingBox!.max.z + g.boundingBox!.min.z) * 0.4;
      q.mossa = avsno(ihop([pa(boll(0.24, '#ffffff', 16), 0, topp, z, [0, 0, 0], [1.25, 0.6, 1.1]), pa(boll(0.13, SNO.mellan, 12), 0.16, topp - 0.04, z - 0.06, [0, 0, 0], [1.1, 0.7, 1]), pa(boll(0.1, '#ffffff', 10), -0.06, topp + 0.15, z)]), 0.03);
      hund.f.huvud.add(q.mossa);
    }
    const fore = q.sno;
    q.sno = Math.max(0, q.sno - dt);
    q.mossa.visible = q.sno > 0.42 || insnoad > 0;
    q.mossa.scale.setScalar(q.sno ? Math.min(1, (q.full - q.sno) * 9 + (q.full < 1 ? 1 : 0.2)) : insnoad);
    const skakar = klam(1 - Math.abs(q.sno - 0.45) / 0.4);
    hund.f.g.rotation.z += Math.sin(t * 46) * 0.14 * skakar;
    hund.f.huvud.rotation.z += Math.sin(t * 46 + 0.9) * 0.3 * skakar;
    if (fore > 0.42 && q.sno <= 0.42) {
      const p = hund.f.huvud.getWorldPosition(new V3());
      for (let k = 0; k < 9; k++) this.rok.puff(p, [Math.sin(k * 2.4) * 2.2, 1.2 + (k % 3) * 0.6, Math.cos(k * 2.4) * 2.2], 0.16, 0.7, 0.75, 1.8, 3);
      this.vy.puff(p.x, p.y, p.z, '#ffffff', 12, 1.1);
    }
  }
  /** Istappen i pannan. Den smälter bort i tre steg. */
  private horn({ f }: Hund, q: (typeof this.lage)[number], i: number, dt: number) {
    if (!q.tapp && !q.horn) return;
    if (!q.horn) {
      const g = (f.huvud.children[0] as THREE.Mesh).geometry;
      g.computeBoundingBox();
      const { max, min } = g.boundingBox!;
      q.horn = isen(istapp(i ? 1.05 : 0.86, 0.16, i + 7).rotateX(Math.PI), 0.03);
      q.horn.position.set(0, max.y - 0.09, max.z * 0.42 + min.z * 0.1);
      q.horn.rotation.set(0.42, 0, i ? 0.16 : -0.2);
      f.huvud.add(q.horn);
    }
    q.tapp = Math.max(0, q.tapp - dt);
    const sedan = 5.5 - q.tapp, kvar = q.tapp > 1.2 ? 1 : Math.ceil(q.tapp / 0.4) / 3;
    q.horn.visible = q.tapp > 0;
    q.horn.scale.setScalar(Math.max(0.01, (1 + Math.exp(-sedan * 7) * Math.sin(sedan * 26) * 0.5) * kvar));
  }
  private sparen(i: number, q: (typeof this.lage)[number], t: number) {
    const h = this.vy.v.hundar[i], r = this.vy.v.typer[i].kropp.radie, dx = h.x - q.fore.x, dz = h.z - q.fore.z, l = Math.hypot(dx, dz);
    if (l > 2 || !h.paMarken || h.ombord) return void q.fore.set(h.x, h.y, h.z);
    if (l < r * 1.05) return;
    q.fore.set(h.x, h.y, h.z);
    const y = this.yta(h.x, h.z);
    if (Math.abs(y - h.y) > 0.22 || this.f.hal(h) || this.f.flackar.under(h) || h.ombord === INST.fjall.blank.namn || this.f.sken.pa[i]) return;
    const e = 0.3, n = new V3(this.yta(h.x - e, h.z) - this.yta(h.x + e, h.z), 2 * e, this.yta(h.x, h.z - e) - this.yta(h.x, h.z + e)).normalize(), v = Math.atan2(dx, dz);
    q.sida = -q.sida;
    for (const fram of [-0.55, 0.5]) {
      const s = q.sida * (fram > 0 ? 1 : -1) * r * 0.52, x = h.x + Math.cos(v) * s + Math.sin(v) * fram * r * 1.3, z = h.z - Math.sin(v) * s + Math.cos(v) * fram * r * 1.3;
      this.spar.satt(new V3(x, this.yta(x, z) + 0.025, z), n, v, 0.2 + r * 0.42, t);
    }
  }
}
