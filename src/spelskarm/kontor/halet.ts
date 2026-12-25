import * as THREE from 'three';
import { boll, brada, BRUS, cyl, ihop, kantad, pa, ring, ror, sak, tiden } from '../former';
import { DJUNGEL } from '../../varldar/djungeln';
import { byggHumla } from '../djur';
import { Heli } from '../djungel/helikopter';
import { Mammut } from '../djungel/tidssvep';
import { klubba } from '../fabriksform';
import { byggTraktor } from '../fordon';
import { klam, mjuk, type P3 } from '../kameravag';
import { glomFormerna, kamelen } from '../oken/kameler';
import { Raket } from '../raket';
import { solglasogon } from '../solglasogon';
import { solhatt } from '../solhatt';
import { svampform } from '../svampar';
import { P, type G } from './form';
import { gondolform, ubatsform } from './riktiga';
import { Samling } from './samling';
import { iEnForm, packadKasse } from './vaskan';

/** Det svarta hålet: runt, målat och med en ring av varmt ljus. Himlen omkring det, tunneln inuti, och allt som far förbi där tiden går framåt igen. */
const { sin, cos } = Math;

/** Hålet på ett papper: 1 är ringen. Svaret är färgen och hur mycket den täcker. */
const HALET = `vec4 halet(vec2 p,float tid){float r=length(p),v=atan(p.y,p.x),l=log(max(r,.02));
float arm=.5+.5*sin(v*3.+l*5.+tid*1.3),fin=n3(vec3(cos(v+l*1.4+tid*.35)*3.,sin(v+l*1.4+tid*.35)*3.,l*4.));
vec3 c=mix(vec3(.42,.27,.82),vec3(1.,.55,.38),smoothstep(.2,.8,arm*.6+fin*.5));c=mix(c,vec3(1.,.84,.52),smoothstep(.62,.95,arm*.5+fin*.62));
float a=exp(-max(0.,r-1.)*1.35)*(.5+.5*smoothstep(.25,.75,arm*.5+fin*.6));
// Kanten är en ring av varmt ljus, och innanför är det djupt och mörkt med några få stjärnor.
float vagg=.012*sin(v*3.+tid*.8)+.04*(fin-.5);c=mix(c,vec3(1.,.93,.7),1.-smoothstep(.0,.2,abs(r-1.02+vagg)));
float inne=1.-smoothstep(.84,.98,r+vagg);vec3 q=vec3(p*7.,1.),i=floor(q);float h=h3(i),st=step(.9,h)*(1.-smoothstep(.04,.16,length(fract(q.xy)-.5)));
vec3 djup=mix(vec3(.05,.02,.13),vec3(.2,.09,.34),smoothstep(.1,.95,r+.25*(fin-.5)));c=mix(c,djup+st*vec3(.9,.85,1.)*.7,inne);
a=max(a,inne);a=max(a,1.-smoothstep(.12,.3,abs(r-1.)));return vec4(c,a);}
`;
/** Kvällshimlen över vulkanen. Hålet ligger rakt fram, mot −z, och växer tills det är allt som syns. Bakom, mot +z, står vulkanen och ryker. */
export class Halhimmel {
  readonly u = { tid: tiden, stor: { value: 0.15 }, mitt: { value: 0.1 } };
  readonly m: THREE.Mesh;
  constructor() {
    this.m = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `${BRUS}uniform float tid,stor,mitt;varying vec3 vD;${HALET}
float rad(float az,float f,float s){return n3(vec3(az*f+s,s,2.))*.7+n3(vec3(az*f*3.3+s,s,7.))*.3;}
void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),bak=atan(d.x,d.z),az=atan(d.x,-d.z),pensel=n3(d*vec3(6.,17.,6.))-.5;
vec3 c=mix(vec3(1.,.62,.36),vec3(.86,.36,.5),smoothstep(-.06,.18,el+pensel*.1));c=mix(c,vec3(.27,.17,.5),smoothstep(.12,.5,el+pensel*.14));c=mix(c,vec3(.09,.07,.27),smoothstep(.45,1.1,el));
vec3 q=vec3(d.x*30.,d.y*30.,d.z*30.),i=floor(q);float h=h3(i);if(h>.93)c+=vec3(.9,.9,1.)*(1.-smoothstep(.03,.2,length(fract(q)-.5)))*smoothstep(.2,.5,el);
// Molnen är tunna penseldrag som glöder underifrån.
float mo=n3(vec3(d.x*3.,el*16.,d.z*3.))*.65+n3(vec3(d.x*8.,el*34.,d.z*8.))*.35;c=mix(c,vec3(1.,.72,.5),smoothstep(.56,.76,mo)*smoothstep(.55,.05,el)*.5);
// Röken, och vulkanen med lava som rinner nerför sidan.
float ro=el-.24;if(ro>-.02&&ro<.75){float mx=.06+ro*.5+sin(ro*9.-tid*.2)*.03,w=.06+ro*.34,n=n3(vec3((bak-mx)*13.,el*13.-tid*.25,3.))*.6+n3(vec3((bak-mx)*30.,el*30.-tid*.5,9.))*.4,k=1.-abs(bak-mx)/w;c=mix(c,mix(vec3(.93,.5,.4),vec3(.42,.27,.45),smoothstep(0.,.35,ro)),smoothstep(.1,.5,k+n*.5-.2)*smoothstep(.75,.3,ro)*.9);}
float f=1.-abs(bak)/1.05;if(f>0.){float hv=min(.3*pow(f,1.6),.25+.01*sin(bak*70.));if(el<hv){float ra=n3(vec3(bak*24.+el*9.,el*18.,3.)),lx=bak+.05*sin(el*30.)+.3*el;vec3 vf=mix(vec3(.4,.24,.42),vec3(.25,.16,.34),smoothstep(-.5,.5,bak*2.+ra-.5));
float la=(1.-smoothstep(.006,.022,abs(lx-.1)-.01*ra))+(1.-smoothstep(.005,.02,abs(lx+.05+el*.5)-.01*ra));vf=mix(vf,mix(vec3(1.,.42,.14),vec3(1.,.8,.3),ra),clamp(la,0.,1.)*smoothstep(-.05,.06,el));vf=mix(vf,vec3(1.,.72,.3),smoothstep(.2,.25,el));c=vf;}}
for(int k=0;k<2;k++){float s=float(k),hh=.03+.05*rad(d.x*2.+d.z*1.3,3.+s*2.,s*5.+1.)-s*.055+.01*abs(sin((d.x+d.z*.7)*(50.+s*20.)));if(el<hh)c=mix(mix(vec3(.3,.22,.42),vec3(.16,.2,.3),s),vec3(.98,.55,.42),smoothstep(hh,hh-.2,el)*(.6-.4*s));}
// Hålet, som ligger ovanpå allt annat.
vec3 m=vec3(0.,sin(mitt),-cos(mitt)),sx=vec3(1.,0.,0.),sy=cross(sx,m)*-1.;float ang=acos(clamp(dot(d,m),-1.,1.));vec2 p=vec2(dot(d,sx),dot(d,sy));p=normalize(p+1e-5)*ang/stor;vec4 hc=halet(p,tid);c=mix(c,hc.rgb,hc.a);
c*=.965+.07*n3(d*40.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 5;
  }
}
/** Hålet som en skiva på himlen över staden, alltid vänd mot kameran. */
export class Halskiva {
  readonly m: THREE.Mesh;
  constructor() {
    this.m = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { tid: tiden }, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `${BRUS}uniform float tid;varying vec2 vP;${HALET}void main(){vec4 c=halet(vP,tid);float r=length(vP);gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(1.5,2.9,r)));
#include <colorspace_fragment>
}`,
    }));
    this.m.renderOrder = 6;
  }
}

/** Tunneln av ljus. Den ligger längs z med det ljusa slutet mot −z. `syns` tänder den och `ljus` låter slutet växa tills allt är vitt. */
export class Tunneln {
  readonly u = { tid: tiden, syns: { value: 0 }, ljus: { value: 0 }, fart: { value: 0 } };
  readonly m: THREE.Mesh;
  constructor() {
    this.m = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 460, 48, 1, false).rotateX(P / 2).translate(0, 1.5, -90), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `${BRUS}uniform float syns,ljus,fart,tid;varying vec3 vP;
void main(){float z=vP.z,a=atan(vP.y-1.5,vP.x)+z*.012+tid*.14,zz=z-fart;vec2 o=vec2(cos(a),sin(a));
float n1=n3(vec3(o*2.2,zz*.022)),n2=n3(vec3(o*6.,zz*.03+7.)),n3_=n3(vec3(o*17.,zz*.02+3.));
vec3 c=mix(vec3(.3,.2,.62),vec3(.93,.42,.55),smoothstep(.3,.62,n1));c=mix(c,vec3(1.,.77,.42),smoothstep(.5,.78,n2*.7+n1*.35));c=mix(c,vec3(.36,.76,.83),smoothstep(.55,.8,n2*.5+(1.-n1)*.5)*.8);
// Tunna drag av ljus längs hela väggen, och ringar som far förbi som på ett måttband.
c+=vec3(1.,.93,.75)*smoothstep(.62,.8,n3_)*.4;float ri=abs(fract(zz/26.)-.5);c=mix(c,vec3(1.,.95,.8),(1.-smoothstep(.0,.035,ri))*.55);
float fram=smoothstep(-20.,-210.,z),bak=smoothstep(10.,110.,z);c=mix(c,vec3(1.,.97,.87),clamp(fram*(.75+ljus)+ljus*ljus*.9,0.,1.));c=mix(c,vec3(.1,.05,.24),bak*(1.-ljus));
c=mix(vec3(.05,.02,.13),c,syns);c*=.96+.08*n3(vP*.7);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 5;
    this.m.visible = false;
  }
}

/** En form i lagom storlek med mitten i origo. */
function lagom(q: G, r: number): G {
  for (const namn of Object.keys(q.attributes)) if (!['position', 'normal', 'color', 'kontur'].includes(namn)) q.deleteAttribute(namn);
  q.computeBoundingSphere();
  const { center: c, radius } = q.boundingSphere!, s = (r * 1.2) / radius;
  return q.translate(-c.x, -c.y, -c.z).scale(s, s, s) as G;
}
/** Det målade i en sak som en enda form. Glas, ljus och skuggor hör inte dit. */
function malad(o: THREE.Object3D, ruta: number): G {
  const bort: THREE.Object3D[] = [];
  o.traverse((m) => { if (m instanceof THREE.Mesh && !m.userData.kontur && ((m.material as THREE.Material).transparent || m.material instanceof THREE.MeshBasicMaterial || !m.geometry.attributes.color || !m.visible)) bort.push(m); });
  bort.forEach((m) => m.removeFromParent());
  return iEnForm(o, ruta);
}
/** En väckarklocka med prickar i stället för siffror. Visarna är egna saker. */
function klocka(S: Samling, f: string, ljus: string): { g: THREE.Group; visare: THREE.Object3D[] } {
  const g = new THREE.Group(), k = (q: G, t = 1) => kantad(q, t);
  g.add(S.sak([
    k(pa(cyl(1.05, 1.05, 0.5, f, 30), 0, 0, 0, [P / 2, 0, 0])), k(pa(cyl(0.86, 0.86, 0.06, '#fff8e6', 28), 0, 0, 0.25, [P / 2, 0, 0]), 0.6), k(pa(ring(0.95, 0.1, ljus, P * 2, [8, 30]), 0, 0, 0.25), 0.7),
    ...Array.from({ length: 12 }, (_, i) => k(pa(boll(i % 3 ? 0.045 : 0.08, i % 3 ? '#8a7f96' : f, 8), sin((i / 12) * P * 2) * 0.7, cos((i / 12) * P * 2) * 0.7, 0.29, [0, 0, 0], [1, 1, 0.4]), 0)),
    ...[-1, 1].flatMap((s) => [k(pa(boll(0.4, ljus, 14), s * 0.62, 1.06, 0, [0, 0, -s * 0.5], [1, 0.72, 1])), k(pa(cyl(0.05, 0.05, 0.4, '#8a7f96', 7), s * 0.5, 0.88, 0, [0, 0, -s * 0.5]), 0.6), k(pa(cyl(0.09, 0.14, 0.4, f, 9), s * 0.62, -1.02, 0, [0, 0, s * 0.45]))]),
    k(pa(ring(0.3, 0.06, ljus, P, [7, 14]), 0, 1.24, 0), 0.7), k(pa(boll(0.1, f, 10), 0, 0, 0.34), 0.5),
  ]));
  const visare = [0.42, 0.66].map((l, i) => { const o = S.sak([k(pa(brada(0.11 - i * 0.03, l, 0.05, '#3a2c44'), 0, l / 2, 0), 0.4)]); o.position.z = 0.3 + i * 0.03; g.add(o); return o; });
  return { g, visare };
}
/** Ett blad ur en kalender: röd topp, rutor av prickar och en tass på en av dagarna. Det är lite böjt. */
function blad(n: number): G {
  const f = ['#e8574e', '#3f97ee', '#f2a91e', '#58b368'][n % 4], g = [pa(brada(1.3, 1.5, 0.03, '#fffaf0'), 0, 0, 0), pa(brada(1.3, 0.34, 0.04, f), 0, 0.6, 0), ...Array.from({ length: 15 }, (_, i) => pa(cyl(0.07, 0.07, 0.05, i === (n * 7) % 15 ? f : '#c9c1cf', 8), -0.46 + (i % 5) * 0.23, 0.22 - Math.floor(i / 5) * 0.3, 0.005, [P / 2, 0, 0], i === (n * 7) % 15 ? [1.6, 1, 1.6] : [1, 1, 1]))], h = ihop(g.map((q) => (q.index ? (q.toNonIndexed() as G) : q))), p = h.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.22 * p.getX(i) ** 2 + 0.1 * p.getY(i));
  h.computeVertexNormals();
  return kantad(h, 0.6);
}
/** Hur fort allt far förbi, och hur långt fram det dyker upp. */
export const FART = 27;
const LANGT = -120;
interface Sak { o: THREE.Object3D; vid: number; v: number; r: number; snurr: P3; mot?: boolean; visare?: THREE.Object3D[]; fladdrar?: boolean }
/** Allt som far förbi i tunneln: klockor och kalenderblad, och en sak ur varje kapitel de har varit i, i rätt ordning. Sist kommer mammuten, lika förvånad som förut. */
export class Tidssaker {
  readonly g = new THREE.Group();
  readonly saker: Sak[] = [];
  readonly mammut = new Mammut();
  private mammutVid: number;
  constructor(fran: number) {
    const S = new Samling(0.05), k = (g: G) => kantad(g), form = (g: G) => S.sak(k(g));
    const ny = (o: THREE.Object3D, vid: number, v: number, r: number, snurr: P3 = [0.5, 0.9, 0.3], mer: Partial<Sak> = {}) => { this.g.add(o); this.saker.push({ o, vid: fran + vid, v, r, snurr, ...mer }); };
    const ur = (vid: number, v: number, r: number, f: string, ljus: string, s: number) => { const { g, visare } = klocka(S, f, ljus); g.scale.setScalar(s); ny(g, vid, v, r, [0, 0, 0.25], { mot: true, visare }); };
    const humla = byggHumla(), traktor = byggTraktor(), raket = new Raket();
    ny(form(lagom(malad(humla.g, 0.09), 1.7)), 1.15, 2.5, 6, [0.2, 1, 0.1]);
    ur(1.5, 4.1, 6.6, '#e8574e', '#ffcf5a', 1.25);
    ny(form(lagom(malad(traktor.g, 0.14), 2.5)), 2, 3.5, 7.2, [0.4, 0.6, 0.3]);
    ny(form(lagom(svampform(0.62, { varv: 16, prickar: 5, enkel: true }), 1.7)), 2.5, 1.9, 6.2, [0.7, 0.3, 0.5]);
    ur(2.9, 5.1, 6.2, '#3f97ee', '#fff0c8', 1.1);
    ny(form(lagom(ubatsform(0.2).fast, 2.5)), 3.35, 2.9, 7.4, [0.2, 0.7, 0.3]);
    ny(form(lagom(klubba(0.8, 1.5), 1.6)), 3.9, 4.5, 6, [0.3, 0.4, 0.9]);
    ny(form(lagom(gondolform(0.12), 2)), 4.35, 1.4, 7, [0.2, 0.8, 0.3]);
    ur(4.75, 3.5, 6.4, '#f2a91e', '#ffffff', 1.3);
    ny(form(lagom(malad(raket.g, 0.1), 2.4)), 5.2, 2.5, 7, [0.5, 0.2, 0.6]);
    const kamel = kamelen(S, 0, 1.25);
    glomFormerna();
    ny(kamel.g, 5.7, 0.5, 6.4, [0.15, 0.5, 0.4]);
    ur(6.1, 1.9, 6.6, '#58b368', '#ffcf5a', 1.2);
    for (let i = 0; i < 12; i++) ny(form(blad(i)), 1.2 + i * 0.44, 2.2 + i * 2.4, 4.6 + (i % 3) * 1.2, [0.9, 1.4, 0.7], { fladdrar: true });
    S.bygg({ rot: this.g, bitar: [] } as never, 0, 400);
    this.mammut.g.scale.setScalar(0.8);
    this.g.add(this.mammut.g);
    this.mammutVid = fran + 6.35;
    this.g.visible = false;
  }
  /** Var något är om det passerar helikoptern vid tiden `vid`. */
  private plats(t: number, vid: number, v: number, r: number): P3 { return [cos(v) * r, 1.4 + sin(v) * r, FART * (t - vid)]; }
  rita(t: number, kam: THREE.Vector3) {
    for (const { o, vid, v, r, snurr, mot, visare, fladdrar } of this.saker) {
      const [x, y, z] = this.plats(t, vid, v + 0.1 * (t - vid), r);
      o.visible = z > LANGT && z < 75;
      if (!o.visible) continue;
      o.position.set(x, y, z);
      if (mot) (o.lookAt(kam), o.rotateZ(0.2 * sin(t * 3 + v)));
      else o.rotation.set(snurr[0] * (t * 1.3 + v) + (fladdrar ? 0.5 * sin(t * 7 + v) : 0), snurr[1] * (t * 1.3 + v), snurr[2] * (t * 1.3 + v));
      visare?.forEach((q, i) => (q.rotation.z = -(t + v) * (i ? 7 : 1.4)));
    }
    // Mammuten far förbi på rygg, känner igen dem och tutar.
    const m = this.mammut, u = t - this.mammutVid, [x, y, z] = this.plats(t, this.mammutVid, P + 0.12, 7.6);
    m.g.visible = z > LANGT && z < 60;
    if (!m.g.visible) return;
    m.g.position.set(x, y - 1.8 + 0.5 * sin(t * 1.4), z);
    m.g.rotation.set(0.25 * sin(t), P / 2 - 1.1 * klam(u * 0.7, -1, 1) - 0.2, 0.5 + 0.25 * sin(t * 1.2), 'YXZ');
    m.huvud.rotation.set(-0.1, 0.35, 0.12 * sin(t * 2));
    m.rita(t, t * 2.4, mjuk(u, -1.6, -1.2), mjuk(u, -0.9, -0.6) * (1 - mjuk(u, 0.9, 1.3)));
  }
}
/** Helikoptern från vulkanen, med hundarna i sina säten och kassen fastbunden på sidan. Solhatten hänger utanpå. Nosen är åt +z. */
export class Farkost {
  readonly g = new THREE.Group();
  readonly heli = new Heli();
  readonly last = new THREE.Group();
  readonly kassen = packadKasse();
  constructor() {
    const hatt = solhatt(), rep = (h: number) => kantad(ror([[1.12, h + 0.1, 0.05], [1.3, h, 0.14], [2.02, h, 0.1], [2.06, h, -0.55], [2.02, h, -1.2], [1.3, h, -1.24], [1.12, h + 0.1, -1.1]], 0.045, '#e8d3a2', 26, 6));
    hatt.scale.setScalar(0.7);
    hatt.position.set(0.02, 0.66, 0.44);
    hatt.rotation.set(P / 2, 0, 0);
    const brillor = solglasogon();
    brillor.scale.setScalar(0.85);
    brillor.position.set(0.05, 1.1, 0.4);
    brillor.rotation.set(-0.15, 0, 0.06);
    this.last.add(this.kassen, hatt, brillor);
    this.last.position.set(...LASTEN);
    this.last.rotation.y = P / 2;
    this.g.add(this.heli.g, this.last, sak(ihop([rep(0.42), rep(0.98)]), 0.03));
  }
  /** Där hunden har sina tassar, i helikopterns mått. */
  static sate(liten: boolean): THREE.Vector3 {
    const q = DJUNGEL.heli.saten[liten ? 0 : 1];
    return new THREE.Vector3(q[0] * 0.82, q[1] + (liten ? 0.62 : 0.3), q[2] + 0.12);
  }
}
const LASTEN: P3 = [1.68, 0.12, -0.55];
/** Tuggummit: `f` är 0 när helikoptern är som vanligt och 1 när den är som längst. Svansen sitter kvar där den var, så att det är nosen som dras i väg. */
export function utdragen(g: THREE.Object3D, f: number, bak = 3.9) {
  const langd = 1 + 6.2 * f * f, smal = 1 / (1 + 1.5 * f);
  g.scale.set(smal, smal, langd);
  return bak * (langd - 1);
}
