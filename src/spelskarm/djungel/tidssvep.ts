import * as THREE from 'three';
import { boll, BRUS, farga, ihop, kantad, kontur, malat, pa, ror, sak, slump, svarv, tiden, utanSkugga } from '../former';
import { blanda, klam, mjuk } from '../kameravag';
import { Samling } from '../kontor/samling';
import { STEN } from '../oken/farg';
import { mjukdjur, P, skev, sten, type G, type V3 } from '../oken/form';
import { jattetrad, lov, ormbunke, storblad_ } from './vaxter';

/** Världen utanför tidsmaskinen medan tiden går baklänges: himlen där solen far åt fel håll, pyramiden som plockas ner, isen med mammuten, och sedan djungeln. */
const { sin, cos, max } = Math, ihopd = (d: G[]) => { const g = ihop(d); d.length = 0; return g; };

/** Himlen och marken långt bort. `is` och `gront` går från 0 till 1, och `vinkel` är solens läge: 0 är höger horisont, π är vänster. */
export class Tidshimmel {
  readonly u = { tid: tiden, vinkel: { value: 0 }, band: { value: 0 }, dag: { value: 0 }, is: { value: 0 }, gront: { value: 0 }, kvall: { value: 1 } };
  readonly m: THREE.Mesh;
  constructor() {
    this.m = new THREE.Mesh(new THREE.SphereGeometry(200, 40, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD;void main(){vD=(modelMatrix*vec4(position,1.)).xyz-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
      fragmentShader: `${BRUS}uniform float tid,vinkel,band,dag,is,gront,kvall;varying vec3 vD;
vec2 lage(float v){return vec2(cos(v)*.7,.34*sin(v)-.03);}
float rad(float az,float f,float s){return n3(vec3(az*f+s,s,2.))*.7+n3(vec3(az*f*3.3+s,s,7.))*.3;}
void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z),pensel=n3(d*vec3(6.,19.,6.))-.5;
// Kvällen i öknen, dagen, natten och sedan ljuset över isen och djungeln.
vec3 topp=mix(vec3(.022,.026,.16),vec3(.16,.42,.82),dag),dis=mix(vec3(.12,.09,.3),vec3(.93,.72,.42),dag);
topp=mix(topp,vec3(.09,.11,.42),kvall);dis=mix(dis,vec3(.98,.33,.16),kvall);
topp=mix(topp,vec3(.32,.62,.86),is);dis=mix(dis,vec3(.8,.92,.98),is);
topp=mix(topp,vec3(.3,.62,.66),gront);dis=mix(dis,vec3(.84,.86,.55),gront);
vec3 c=mix(dis,topp,smoothstep(-.04,.62,el+pensel*.1));
// Stjärnorna drar ut till streck när det går fort.
float natt=(1.-dag)*(1.-kvall*.6)*(1.-band);
if(natt>.02){vec3 q=vec3(d.x*30.+vinkel*2.,d.y*42.,d.z*30.),i=floor(q);float h=h3(i);if(h>.88){float r=length((fract(q)-.5)*vec3(.7,1.,.7));c+=vec3(.9,.92,1.)*(1.-smoothstep(.03,.2,r))*natt*smoothstep(.02,.2,el);}}
// Solen far åt fel håll. När det går riktigt fort blir den ett band av ljus.
vec2 s=lage(vinkel),m=lage(vinkel+3.1416);float r=length(vec2(az-s.x,el-s.y)),rm=length(vec2(az-m.x,el-m.y));
c+=vec3(1.,.62,.25)*exp(-r*5.)*.8*(1.-band)*(1.-is);c=mix(c,vec3(1.,.93,.66),(1.-smoothstep(.055,.066,r))*(1.-band));
c=mix(c,vec3(.93,.94,1.),(1.-smoothstep(.04,.047,rm))*(1.-dag)*(1.-band));
float b=abs(el-(.34*sqrt(max(0.,1.-az*az/.49))-.03));c=mix(c,vec3(1.,.9,.6),band*exp(-b*b*900.)*step(abs(az),.7)*.85);c+=vec3(1.,.7,.35)*band*exp(-b*9.)*.28;
// Molnen far förbi.
float mo=n3(vec3(az*3.+vinkel*1.6,el*20.,1.))*.65+n3(vec3(az*9.+vinkel*3.,el*40.,5.))*.35;c=mix(c,mix(dis,vec3(1.),.55),smoothstep(.55,.75,mo)*smoothstep(.02,.2,el)*.45);
// Dynerna, isbergen och trädtopparna i två lager.
for(int k=0;k<2;k++){float q=float(k),dyn=.05+.05*rad(az,2.2+q,q*4.+1.)-q*.05,berg=.05+.2*pow(rad(az,5.+q*2.,q*3.+9.),1.6)-q*.07,trad=.07+.07*rad(az,7.+q*3.,q*5.+3.)+.012*abs(sin(az*(46.+q*13.)))-q*.06;
float h=mix(mix(dyn,berg,is),trad,gront);
if(el<h){float ner=smoothstep(h,h-.12,el);vec3 f=mix(mix(vec3(.95,.62,.28),vec3(.42,.3,.5),kvall*.7+.5*(1.-dag)*(1.-kvall)),mix(vec3(.96,.99,1.),vec3(.45,.68,.88),smoothstep(.35,.65,n3(vec3(az*22.,el*30.,q)))),is);
f=mix(f,vec3(.16,.42,.25),gront);c=mix(mix(f,dis,.42-.3*q),mix(f,dis,.62-.25*q),ner);}}
// Djungeln: solstrålar uppifrån, stammar i diset och mörkare lövverk ju närmare det är.
if(gront>.02){float lager=0.;vec3 dj=c;
for(int i=0;i<4;i++){float q=float(i),f=6.+q*1.7,x=az*f+q*3.7,id=floor(x),br=.09+.13*h3(vec3(id,q,1.)),st=abs(fract(x)-.5+.18*(h3(vec3(id,q,2.))-.5)+.05*sin(el*5.+id)),rot=exp(-max(0.,el+.16)*9.)*.06,stam=(1.-smoothstep(br+rot,br+rot+.016,st))*step(.3,h3(vec3(id,q,3.)));
vec3 fs=mix(vec3(.62,.8,.6),vec3(.16,.33,.24),(q+.4)/4.);fs*=.92+.2*smoothstep(.02,-.05,(fract(x)-.5));dj=mix(dj,fs,stam*.92);
// Buskar och ormbunkar längst ner och kronor högst upp i samma lager.
float ner=-.02-q*.05+.1*rad(az,9.+q*5.,q*3.+20.)+.02*abs(sin(az*(60.+q*23.))),upp=.5-q*.05-.1*rad(az,3.4+q*2.,q*5.+30.)-(.045+.012*q)*abs(sin(az*(13.+q*5.)+q*2.+n3(vec3(az*6.,q,5.))*3.))-.012*abs(sin(az*(61.+q*19.)));
float blad=max(1.-smoothstep(ner-.003,ner+.003,el),smoothstep(upp-.004,upp+.004,el));dj=mix(dj,mix(fs,vec3(.72,.86,.6),(.5-q*.12)*smoothstep(ner-.1,ner,el)*step(el,.2)),blad);
// Dis mellan lagren.
dj=mix(dj,vec3(.76,.88,.64),(.2-.04*q)*smoothstep(.34,-.1,el));}
float str=n3(vec3((az+el*.42)*9.,1.,3.))*.65+n3(vec3((az+el*.42)*23.,4.,tid*.05))*.35;dj+=vec3(1.,.95,.6)*smoothstep(.5,.78,str)*smoothstep(-.18,.5,el)*.3;
c=mix(c,dj,gront);}
if(el<-.06)c=mix(c,mix(mix(mix(vec3(.93,.62,.3),vec3(.4,.27,.42),kvall*.8),vec3(.86,.95,1.),is),vec3(.2,.42,.26),gront),smoothstep(mix(-.06,-.24,gront),mix(-.3,-.6,gront),el)*.8);
c*=.965+.07*n3(d*40.);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
    }));
    this.m.frustumCulled = false;
    this.m.renderOrder = 5;
  }
}

/** Pyramidens topp, sten för sten. De plockas ner uppifrån, en efter en, och far i väg i en båge. */
export class Pyramid {
  readonly g = new THREE.Group();
  readonly antal: number;
  private m: THREE.InstancedMesh[];
  private hem: { p: V3; v: number; om: number; ut: V3 }[] = [];
  private o = new THREE.Object3D();
  constructor(readonly fran: number, readonly till: number) {
    const L = 8, B = 2.3, H = 1.15;
    for (let l = 0; l < L; l++) {
      const halv = 5.75 + l * B * 0.6, n = Math.round((halv * 2) / B), y = -H * (l + 1);
      for (let i = 0; i < n; i++) for (let s = 0; s < 4; s++) {
        const u = (i - (n - 1) / 2) * ((halv * 2) / n), [x, z] = s === 0 ? [u, halv - B / 2] : s === 1 ? [halv - B / 2, u] : s === 2 ? [u, -halv + B / 2] : [-halv + B / 2, u];
        if ((s === 1 || s === 3) && Math.abs(u) > halv - B * 0.8) continue;
        this.hem.push({ p: [x, y, z], v: slump(this.hem.length, 2) * 0.05 + (s % 2 ? P / 2 : 0), om: 0, ut: [x, 3 + slump(this.hem.length, 5) * 5, z] });
      }
      // Golvet på toppen är helt.
      if (!l) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) this.hem.push({ p: [a * B, y, b * B], v: 0, om: 0, ut: [a * 3 + 0.4, 6, b * 3 + 5] });
    }
    this.antal = this.hem.length;
    // De översta först, och i varje lager runt om.
    this.hem.forEach((h, i) => { h.om = fran + ((i + slump(i, 9) * 14) / (this.antal + 14)) * (till - fran - 0.7); });
    const form = kantad(sten(B * 0.985, H * 0.99, B * 0.985, 3, [STEN.ljus, STEN.mellan], 0.1, 1));
    this.m = [new THREE.InstancedMesh(form, malat, this.antal), new THREE.InstancedMesh(form, kontur(0.05), this.antal)];
    this.m[0].castShadow = this.m[0].receiveShadow = true;
    this.m[1].userData.kontur = true;
    for (const m of this.m) (m.frustumCulled = false), this.g.add(m);
    this.rita(0);
  }
  rita(t: number) {
    this.g.visible = t < this.till;
    if (!this.g.visible || (t > 0 && t < this.fran)) return;
    this.hem.forEach(({ p, v, om, ut }, i) => {
      const f = klam((t - om) / 0.7), l = Math.hypot(ut[0], ut[2]) || 1, bort = f * f * 26, o = this.o;
      o.position.set(p[0] + (ut[0] / l) * bort, p[1] + ut[1] * f * (1.4 - f) * 1.6, p[2] + (ut[2] / l) * bort);
      o.rotation.set(f * 3 * (i % 3 - 1), v + f * 2, f * 2.4);
      o.scale.setScalar(max(0.0001, 1 - mjuk(f, 0.55, 1)));
      o.updateMatrix();
      for (const m of this.m) m.setMatrixAt(i, o.matrix);
    });
    for (const m of this.m) m.instanceMatrix.needsUpdate = true;
  }
}

/** Isen som växer upp runt kabinen, med spetsiga berg och en slät snöbacke. Den kommer underifrån och sjunker undan igen. */
export function isen(): THREE.Group {
  const d: G[] = [], sno = (x: number, y: number, z: number) => (y > 1.2 + sin(x * 3 + z) * 0.6 ? '#ffffff' : (x + z * 0.7 + 40) % 2.3 < 1.1 ? '#a8dcf5' : '#cdeefc');
  for (let i = 0; i < 16; i++) {
    const a = P * 0.1 + (i / 16) * P * 1.86 + P * 0.52, r = 8.6 + slump(i, 1) * 7, h = 6 + slump(i, 2) * 8, b = 1.5 + slump(i, 3) * 1.5, x = sin(a) * r, z = cos(a) * r;
    if (z > 5 || (x < 0 && z > -3.4)) continue;
    d.push(kantad(pa(farga(skev(new THREE.ConeGeometry(b, h, 6, 4), 0.32, i), sno), x, h / 2 - 1.4, z, [(slump(i, 4) - 0.5) * 0.3, i, (slump(i, 5) - 0.5) * 0.3])));
  }
  const back = farga(new THREE.SphereGeometry(1, 34, 10, 0, P * 2, 0, P / 2).scale(24, 5, 20), (x, _y, z) => (sin(x * 0.7) * cos(z * 0.9 + x * 0.3) > 0.55 ? '#d8effb' : '#f7fcff'));
  d.push(kantad(pa(back, 0, -5.4, 0), 0.4));
  const g = sak(ihopd(d), 0.055) as THREE.Group;
  g.visible = false;
  return g;
}

/** Djungeln som skjuter upp ur marken: tre kransar som växer olika fort. Stammarna går långt ner i diset, för när snön har sjunkit undan syns det var de slutar. */
export class Skott {
  readonly g = new THREE.Group();
  private kransar: THREE.Object3D[] = [];
  constructor() {
    for (let k = 0; k < 3; k++) {
      const d: G[] = [];
      for (let i = 0; i < 9; i++) {
        const a = ((i + k * 0.33) / 9) * P * 2, r = 9 + k * 3.4 + slump(i, k) * 2.6, x = sin(a) * r, z = cos(a) * r;
        if (z > 5.5 - k) continue;
        const f = i % 3 === 0 ? pa(jattetrad(34, 1.1, i + k), 0, -12, 0) : i % 3 === 1 ? pa(lov(3.4, i * 3 + k, 0.6, undefined, 1), 0, 12 + slump(i, 4) * 4, 0) : k ? pa(storblad_(6, i + k, 6), 0, 5, 0) : pa(ormbunke(4.6, i + k, 9), 0, 6.4, 0);
        d.push(pa(f, x, 0, z, [0, i * 1.3, 0]));
        const stam = i % 3 === 1 ? 0.55 : 0.95, mot = Math.atan2(-x, 14 - z);
        if (i % 3 === 1) d.push(kantad(pa(farga(new THREE.CylinderGeometry(0.4, 0.75, 26, 9, 10), (vx, vy, vz) => (sin(vy * 0.9 + vx * 3 + k) + sin(vz * 4 + vy * 0.4 + i) > 0.9 ? '#7f9a4a' : vy > 3 ? '#8a6242' : '#74503a')), x, 0.4, z)), kantad(ror(Array.from({ length: 9 }, (_, n): V3 => { const v = n * 0.9 + i, r = 0.72 - n * 0.02; return [x + sin(v) * r, 2 + n * 1.5, z + cos(v) * r]; }), 0.09, '#6fa84a', 18, 4), 0.6));
        // Kronan högst upp, och ormbunkar som växer på stammarna på väg dit.
        if (i % 3 === 0) d.push(pa(lov(3.1, i * 5 + k, 0.62, undefined, 1), x, 21.4, z));
        if (i % 3 < 2) for (let n = 0; n < 3; n++) {
          const y = 7.4 + n * 3.4 + slump(i + n, k) * 1.8, v = mot + (n % 2 ? 0.9 : -0.8), ut = stam;
          d.push(pa(ormbunke(2 + slump(i, n) * 0.8, i * 3 + n + k, 7), x + sin(v) * ut * 0.9, y, z + cos(v) * ut * 0.9, [0.5 * cos(v), i, -0.5 * sin(v)]));
        }
      }
      const m = utanSkugga(sak(ihopd(d), 0.055));
      m.position.y = -9;
      this.kransar.push(m);
      this.g.add(m);
    }
    this.g.visible = false;
  }
  rita(f: number) {
    this.g.visible = f > 0;
    this.kransar.forEach((m, k) => { const u = klam(f * 1.6 - k * 0.3), s = u < 1 ? 1 - (1 - u) ** 3 * cos(u * 5) : 1; m.scale.set(0.5 + 0.5 * u, max(0.001, s), 0.5 + 0.5 * u); });
  }
}

/** En lurvig mammut med snö på hjässan. Snabeln är fyra leder. */
export class Mammut {
  readonly g = new THREE.Group();
  readonly kropp: THREE.Object3D;
  readonly huvud: THREE.Object3D;
  private snabel: THREE.Object3D[] = [];
  private oron: THREE.Object3D[];
  private lock: THREE.Object3D[];
  private kake: THREE.Object3D;
  private ben: THREE.Object3D[];
  constructor() {
    const S = new Samling(0.05), brun = '#9c5f3c', mork = '#744127', ljus = '#bd7c50', lurv = (x: number, y: number, z: number) => (sin(x * 5 + y * 3) + sin(z * 6 - y * 4) > 0.9 ? mork : y > 1 ? ljus : brun);
    const testar = (n: number, r: number, y: number, z0: number, z1: number): G[] => Array.from({ length: n }, (_, i) => { const s = i % 2 ? 1 : -1, z = blanda(z0, z1, i / n); return kantad(pa(farga(new THREE.ConeGeometry(0.24, 0.95, 6), i % 3 ? mork : brun), s * r, y, z, [P + (i % 3 - 1) * 0.16, 0, s * 0.12]), 0.7); });
    this.kropp = S.sak([mjukdjur([[[0, 0, -0.9], [0, 0.3, 0.8], 1.3, 1.36, 0.5], [[0, 1, 0.7], [0, 1.15, 0.9], 0.8, 0.7, 0.5]], 0.3, lurv), ...testar(20, 1.08, -0.86, -1.7, 1.5), kantad(ror([[0, 0.2, -2.05], [0, -0.3, -2.4], [0, -0.9, -2.35]], 0.09, mork, 6, 6), 0.7)]);
    this.kropp.position.y = 2.35;
    this.g.add(this.kropp);
    this.huvud = S.sak([
      mjukdjur([[[0, 0.15, 0], [0, 0.1, 0.35], 0.86, 0.78, 0.3], [[0, 0.75, -0.1], [0, 0.85, 0], 0.55, 0.5, 0.3], [[0, -0.25, 0.8], [0, -0.35, 0.95], 0.45, 0.4, 0.25]], 0.2, (_x, y) => (y > 0.95 ? mork : y > 0.4 ? ljus : brun)),
      // En lugg av päls med en klick snö på.
      ...[-2, -1, 0, 1, 2].map((i) => kantad(pa(farga(new THREE.ConeGeometry(0.2, 0.75, 6), mork), i * 0.2, 0.98 - Math.abs(i) * 0.07, 0.5, [P - 0.5, 0, -i * 0.16]), 0.7)), kantad(pa(boll(0.5, '#ffffff', 14), 0, 1.32, -0.05, [0, 0, 0], [1.1, 0.42, 1])),
      ...[-1, 1].flatMap((s) => [
        kantad(pa(boll(0.21, '#fffdf4', 13), s * 0.55, 0.2, 0.78, [0, 0, 0], [0.86, 1.1, 0.8]), 0.7), kantad(pa(boll(0.115, '#20131b', 10), s * 0.585, 0.17, 0.93, [0, s * 0.3, 0], [0.9, 1.1, 0.6]), 0), kantad(pa(boll(0.036, '#ffffff', 6), s * 0.6 - 0.03, 0.24, 0.995), 0),
        // Betarna i en stor sväng.
        kantad(farga(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.34, -0.5, 0.85], [0.62, -1.15, 1.3], [0.74, -1.2, 2], [0.56, -0.6, 2.4]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))), 12, 0.13, 8), '#fff3d8')), kantad(pa(boll(0.13, '#fff3d8', 8), 0.56 * s, -0.6, 2.4)),
      ]),
    ]);
    this.huvud.position.set(0, 0.95, 1.75);
    this.huvud.rotation.order = 'YXZ';
    this.kropp.add(this.huvud);
    let far: THREE.Object3D = this.huvud;
    for (let i = 0; i < 4; i++) {
      const r = 0.33 - i * 0.055, l = S.sak(kantad(svarv([[0.001, 0.06], [r * 0.8, 0], [r, -0.12], [r * 0.93, -0.5], [r * 0.7, -0.62], [0.001, -0.64]].reverse() as [number, number][], (_x, y) => ((-y * 5) % 1 > 0.7 ? mork : ljus), 12)));
      if (i) l.position.y = -0.5; else l.position.set(0, -0.2, 1.12);
      far.add(l);
      this.snabel.push((far = l));
    }
    this.oron = [-1, 1].map((s) => { const o = S.sak(kantad(pa(boll(0.62, brun, 14), s * 0.46, -0.12, 0, [0, 0, s * 0.35], [0.82, 1, 0.16]))); o.position.set(s * 0.68, 0.45, -0.1); this.huvud.add(o); return o; });
    this.lock = [-1, 1].map((s) => { const o = S.sak(kantad(farga(new THREE.SphereGeometry(0.235, 13, 7, 0, P * 2, 0, P / 2).scale(0.9, 1.08, 0.86), ljus), 0.6)); o.position.set(s * 0.55, 0.2, 0.77); this.huvud.add(o); return o; });
    this.kake = S.sak([kantad(pa(boll(0.36, brun, 12), 0, -0.1, 0.2, [0, 0, 0], [0.9, 0.5, 1.2])), kantad(pa(boll(0.26, '#e8707c', 10), 0, 0.03, 0.26, [0, 0, 0], [0.9, 0.3, 1.1]), 0)]);
    this.kake.position.set(0, -0.55, 0.45);
    this.huvud.add(this.kake);
    this.ben = [[-0.72, 1.05], [0.72, 1.05], [-0.72, -1.15], [0.72, -1.15]].map(([x, z]) => {
      const o = S.sak([kantad(svarv([[0.001, -1.75], [0.5, -1.75], [0.53, -1.6], [0.42, -1.1], [0.5, -0.2], [0.001, 0]].map((q) => q as [number, number]), (_x, y) => (y < -1.62 ? '#e7cfa6' : lurv(x, y, z)), 14))]);
      o.position.set(x, 1.72, z);
      this.g.add(o);
      return o;
    });
    S.bygg({ rot: this.g, bitar: [] } as never, 0, 6);
    this.g.visible = false;
  }
  /** `steg` är hur långt den har gått, `hapen` 0–1 är ögonen och öronen, och `tut` lyfter snabeln. */
  rita(t: number, steg: number, hapen: number, tut: number) {
    const gar = steg * 1.5;
    this.kropp.position.y = 2.35 + Math.abs(sin(gar)) * 0.09;
    this.kropp.rotation.z = sin(gar) * 0.035;
    this.ben.forEach((b, i) => (b.rotation.x = sin(gar + (i === 0 || i === 3 ? 0 : P)) * 0.36));
    this.oron.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.set(0, s * (0.75 - 1.15 * hapen), s * (0.1 * sin(t * 3) + 0.35 * hapen)); });
    this.lock.forEach((o) => o.rotation.x = -0.25 - 1.35 * hapen + (t % 3.1 < 0.14 ? 0.9 * (1 - hapen) : 0));
    this.kake.rotation.x = 0.55 * hapen;
    this.snabel.forEach((o, i) => o.rotation.x = (i ? 0.16 + 0.1 * sin(t * 2.2 + i) : 0.12) * (1 - tut) - (i ? 0.52 : 1.15) * tut);
  }
}
