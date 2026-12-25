import * as THREE from 'three';
import type { Havet } from '../regler/havet';
import { BANK, YTAN } from '../varldar/korallrevet';
import { fabriken, himlen, skorstensmoln } from './fabriksvik';
import { boll, BRUS, dimma, farga, glsl, hud, kantad, malatMaterial, pa, piller, prick, ring, ror, sak, slump, stra, svarv, tiden, vajande, vattenmaterial } from './former';
import { LJUSNAT, samman, vattnet } from './havsfarg';
import { sten } from './klippor';
import { sjostjarna } from './korall';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;

/** Sandbankens mitt och storlek. Strandlinjen är en ojämn oval, och bilden av vattnet räknar ut samma linje. */
const MITT = (BANK.z0 + BANK.z1) / 2, RX = 13.6, RZ = 11.4;
const vag = (a: number) => 1 + 0.05 * sin(a * 3 + 1) + 0.03 * sin(a * 5 + 2.4) + 0.012 * sin(a * 9);
const STRAND = `float strand(vec2 p){vec2 q=vec2(p.x/${RX.toFixed(2)},(p.y-(${MITT.toFixed(2)}))/${RZ.toFixed(2)});float a=atan(q.y,q.x);return(length(q)/(1.+.05*sin(a*3.+1.)+.03*sin(a*5.+2.4)+.012*sin(a*9.))-1.)*${((RX + RZ) / 2).toFixed(2)};}\n`;

/** Banken: torr sand överst, våt vid vattnet och en klippa av korall som går rakt ner i djupet. */
function banken(): THREE.Mesh {
  const rader: [number, number][] = [[0, 0.02], [0.3, 0.03], [0.55, 0.02], [0.75, 0], [0.87, -0.03], [0.94, -0.14], [0.98, -0.32], [1.02, -0.56], [1.04, -1], [1.04, -2.1], [1.0, -4.4], [0.93, -9], [0.92, -18], [1.05, -34], [1.2, -46]], N = 84;
  const lage: number[] = [], index: number[] = [];
  rader.forEach(([f, y], k) => { for (let i = 0; i <= N; i++) { const a = (i / N) * 2 * P, kn = k > 8 ? 1 + 0.05 * sin(a * 7 + k) + 0.04 * sin(a * 13 + k * 2) : 1, r = f * vag(a) * kn; lage.push(cos(a) * r * RX, BANK.topp + y, MITT + sin(a) * r * RZ); } });
  for (let k = 0; k < rader.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setIndex(index);
  g.computeVertexNormals();
  const m = new THREE.Mesh(farga(g, '#fbd98c'), malatMaterial('bank', `
float korn=n3(vec3(vQ.x*5.,1.,vQ.z*5.)),bred=n3(vec3(vQ.xz*.3,2.)),as=sin(vQ.z*2.4+sin(vQ.x*.7+n3(vec3(vQ.xz*.4,1.))*5.)*1.2);
vec3 sand=mix(${glsl('#f3c878')},${glsl('#ffe7ad')},smoothstep(.25,.75,bred*.7+korn*.3));
sand=mix(sand,${glsl('#d9a45c')},smoothstep(.1,-.7,as)*.4*smoothstep(.35,.6,n3(vec3(vQ.xz*.17,9.))));
float h=vQ.y-${YTAN.toFixed(2)},vat=.12*sin(tid*.9+n3(vec3(vQ.xz*.5,4.))*4.);
sand=mix(sand,${glsl('#c08f4f')},smoothstep(.34,.2,h+vat*.5));
vec3 klippa=mix(${glsl('#5a62a6')},${glsl('#8f7fc4')},smoothstep(.3,.7,n3(vQ*.6)));
klippa=mix(klippa,${glsl('#5fb7ae')},smoothstep(.55,.7,n3(vQ*.5+7.))*.7);klippa=mix(klippa,${glsl('#1f6f9e')},smoothstep(-3.,-20.,h));
diffuseColor.rgb=mix(sand,klippa,smoothstep(-.5,-1.8,h))*mix(1.,.86+.5*nat(vQ),under);`, { huvud: 'uniform float under;' + LJUSNAT, uniformer: { under: vattnet.under } }));
  m.receiveShadow = true;
  return m;
}

/** Mattes paraply: orange med vita prickar, samma som hundarna sitter under i nästa scen. Det ligger uppfällt på sanden, med kanten och handtaget mot marken. */
export function paraplyet(): THREE.Group {
  const R = 1.02, N = 8, S = 8, TYG = '#f7973a', INUTI = '#ee8327', VITT = '#fffdf4', KAPP = '#fff6dc', TRA = '#8a4d24', TOPP = 0.92 * (R / 1.75), n = new THREE.Vector3(), c = new THREE.Color();
  // Varje våd hänger lite mellan spröten och slutar i en båge. Tyget är en enda form, med ut- och insidan ihop vid kanten.
  const tyg = (r: number, a: number, ner = 0): P3 => { const u = Math.abs(sin((a * N) / 2)), q = r * (1 - 0.1 * u * r * r); return [cos(a) * q * R, TOPP * Math.sqrt(1 - (r * 0.93) ** 2) - 0.064 * u * r ** 1.5 - ner, sin(a) * q * R]; };
  const rad = (r: number, ner = 0) => Array.from({ length: N * S }, (_, i) => tyg(r, (i / (N * S)) * 2 * P, ner));
  const delar: G[] = [farga(hud([...[0.03, 0.4, 0.75, 0.94].map((r) => rad(r, 0.035)), rad(1, 0.026), rad(1.012, 0.007), ...[0.98, 0.86, 0.7, 0.52, 0.34, 0.16, 0.01].map((r) => rad(r))], true, false), (x, y, z) => { const r = Math.min(1, Math.hypot(x, z) / R); return c.set(y < TOPP * Math.sqrt(1 - (r * 0.93) ** 2) - 0.03 - 0.064 * Math.abs(sin(Math.atan2(z, x) * 4)) * r ** 1.5 ? INUTI : TYG); })];
  for (let i = 0; i < N; i++) for (const [r, u] of [[0.5, 0.5], [0.79, 0.26], [0.79, 0.74]] as const) {
    const a = ((i + u) / N) * 2 * P, p = new THREE.Vector3(...tyg(r, a)), q = new THREE.Vector3(...tyg(r + 0.04, a)).sub(p);
    n.set(...tyg(r, a + 0.04)).sub(p).cross(q).normalize();
    delar.push(kantad(prick(p.addScaledVector(n, 0.008), n, 0.078, VITT, 14), 0));
  }
  delar.push(pa(boll(0.055, KAPP, 10), 0, TOPP + 0.02, 0), pa(piller(0.028, 1.2, KAPP), 0, -0.1, 0), pa(ring(0.05, 0.018, '#ffc933'), 0, -0.66, 0, [P / 2, 0, 0]),
    ror([[0, -0.64, 0], [0, -0.88, 0], [0.02, -1.04, 0], [0.13, -1.12, 0], [0.24, -1.04, 0], [0.25, -0.92, 0]], 0.05, TRA, 18, 9), pa(boll(0.05, TRA, 8), 0.25, -0.92, 0),
    ...Array.from({ length: N }, (_, i) => { const a = (i / N) * 2 * P; return kantad(ror([[0, 0.02, 0], [cos(a) * 0.4, 0.2, sin(a) * 0.4], tyg(0.72, a, 0.045)], 0.012, '#d9c9a4', 5, 4), 0); }));
  const g = new THREE.Group(), h = sak(samman(delar.map((q) => (q.attributes.uv && q.deleteAttribute('uv'), q))), 0.028);
  // Kant och handtag mot sanden.
  h.rotation.set(0, 0, -1.02);
  h.position.set(-0.42, 0.86, 0);
  g.add(h);
  return g;
}

/** Ubåten och roddbåten i vattnet: plats, riktning och halva längden. */
const flyter = { value: [new THREE.Vector4(0, -200, 0, 2.7), new THREE.Vector4(0, -200, 0, 2.9)] };
/** Vattnet i viken, sett uppifrån: turkost, ljusare in mot banken och med skum som andas i strandkanten. */
const vik = (sten_: [number, number, number][]) => vattenmaterial('viken', `
float sd=strand(vQ.xz)+(n3(vec3(vQ.xz*.9,tid*.25))-.5)*.5;
vec3 bas=mix(${glsl('#1fb6c9')},${glsl('#3fd3cf')},smoothstep(.3,.7,a));bas=mix(bas,${glsl('#1597bb')},smoothstep(16.,60.,sd));
bas=mix(bas,${glsl('#8ff0dc')},smoothstep(7.,1.2,sd)*.8);bas=mix(bas,${glsl('#e9f3c9')},smoothstep(1.4,.1,sd)*.75);
bas=mix(bas,${glsl('#c4f7ee')},smoothstep(.6,.72,b+c*.12)*.5);bas=mix(bas,vec3(1.,.99,.9),smoothstep(.5,.56,glitter)*.9);
float skum=0.;
// Skummet runt ubåten och roddbåten följer deras form.
for(int i=0;i<2;i++){vec2 d=vQ.xz-flyter[i].xy,l=vec2(sin(flyter[i].z),cos(flyter[i].z))*(flyter[i].w-.9);float q=length(d-l*clamp(dot(d,l)/dot(l,l),-1.,1.))-(i==0?1.12:1.)-.12*sin(tid*1.5+float(i)*2.);q+=(n3(vec3(vQ.xz*2.,tid*.5))-.5)*.4;skum=max(skum,max(smoothstep(.2,.06,abs(q)),smoothstep(.12,.03,abs(q-.75-.25*sin(tid*1.1)))*.5));}
for(int i=0;i<${sten_.length};i++){float q=length(vQ.xz-stenar[i].xy)-stenar[i].z-.12-.1*sin(tid*1.3+float(i));skum=max(skum,smoothstep(.16,.06,abs(q+(n3(vec3(vQ.xz*2.2,tid*.4))-.5)*.35)));}
// Två skumränder som rullar in mot stranden, efter varandra.
for(int i=0;i<2;i++){float f=fract(tid*.11+float(i)*.5),q=mix(3.4,-.1,f);skum=max(skum,smoothstep(.2+.16*f,.05,abs(sd-q))*smoothstep(0.,.25,f)*(1.-smoothstep(.9,1.,f))*smoothstep(.34,.5,n3(vec3(vQ.xz*1.1,float(i)*4.+tid*.15))));}
skum=max(skum,smoothstep(.34,.12,abs(sd-.12)));
diffuseColor.rgb=mix(bas,vec3(1.,.99,.96),skum);
diffuseColor.rgb=mix(diffuseColor.rgb,${glsl('#c9f0e6')},smoothstep(70.,150.,length(vQ.xz-cameraPosition.xz))*.8);`, { huvud: `uniform vec3 stenar[${sten_.length}];uniform vec4 flyter[2];\n${STRAND}`, uniformer: { flyter, stenar: { value: sten_.map((q) => new THREE.Vector3(...q)) } } });

/** Ytan underifrån: ett skimrande tak som blir ljusare ju närmare man kommer. */
const undersidan = () => new THREE.ShaderMaterial({
  // Den skriver djup, så att glas och bubblor som har kommit upp ovanför inte syns genom den.
  transparent: true, side: THREE.DoubleSide, uniforms: { tid: tiden, df: dimma.farg },
  vertexShader: 'varying vec3 vQ;void main(){vec4 w=modelMatrix*vec4(position,1.);vQ=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader: `${BRUS}uniform float tid;uniform vec3 df;varying vec3 vQ;${LJUSNAT}
void main(){float d=length(vQ-cameraPosition),k=nat(vec3(vQ.x*.55,0.,vQ.z*.8)),m=n3(vec3(vQ.xz*.5+k,tid*.3));
vec3 f=mix(${glsl('#4fb4d8')},${glsl('#8fdcee')},smoothstep(.35,.7,m));f=mix(f,${glsl('#eafcff')},clamp(k*1.2,0.,1.));
float nara=1.-smoothstep(16.,44.,d);f=mix(df*1.12,f,nara);gl_FragColor=vec4(f,.95*(1.-smoothstep(38.,60.,d)));
#include <colorspace_fragment>
}`,
});

/** Skummet som sköljer över bilden när den går genom ytan. Bakom det byts vattnet mot det som finns på andra sidan. */
const skoljet = () => new THREE.ShaderMaterial({
  transparent: true, depthTest: false, depthWrite: false, uniforms: { tid: tiden, f: { value: 0 }, form: { value: 1.78 }, ner: { value: 0 } },
  vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `${BRUS}uniform float tid,f,form,ner;varying vec2 vU;
// f går från 0 till 1 medan skummet stiger, och från 1 till 2 medan det rinner av, eller bubblar bort uppåt om bilden är på väg ner.
void main(){vec2 p=vec2(vU.x*form,vU.y);float n=n3(vec3(p*3.2,tid*.7))*.6+n3(vec3(p*8.,tid*1.1+3.))*.4,topp=f<1.?-.35+f*1.75+(n-.5)*.45:9.,yy=mix(vU.y,1.-vU.y,ner);
float under=smoothstep(topp,topp-.03,vU.y),rinn=f>1.?(f-1.)*2.1-.25-.17*sqrt(abs(sin(p.x*4.6+sin(p.x*1.9+1.)*1.2)))-.06*sqrt(abs(sin(p.x*13.+sin(p.x*4.)*1.5-tid*.5))):-9.;
float kvar=under*smoothstep(1.-rinn-.02,1.-rinn-.06,yy);
if(kvar<.01)discard;
float bubb=0.;for(int i=0;i<2;i++){vec2 q=p*(i==0?9.:17.)+vec2(0.,tid*(i==0?1.2:.8)*(f<1.||ner>.5?-1.:1.));vec2 c=floor(q),u=fract(q)-.5;float s=h3(vec3(c,float(i)*7.));u+=(vec2(h3(vec3(c,3.)),h3(vec3(c,5.)))-.5)*.4;bubb=max(bubb,smoothstep(.045,.0,abs(length(u)-.1-.2*s))*step(.4,s));}
vec3 farg=mix(${glsl('#bff3f0')},vec3(1.),smoothstep(.3,.65,n));farg=mix(farg,${glsl('#7fdfe6')},bubb*.55);
// En mörkare rand ytterst, som linjen runt allt annat.
float kant=f<1.?smoothstep(topp-.05,topp-.012,vU.y):smoothstep(1.-rinn-.085,1.-rinn-.06,yy);farg=mix(farg,${glsl('#3fbfd0')},kant*.8);
gl_FragColor=vec4(farg,kvar);
#include <colorspace_fragment>
}`,
});
/** Skölj över bilden: börja, låt det stiga, byt det som finns bakom när det täcker och låt det försvinna igen. */
export class Skolj {
  readonly m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), skoljet());
  /** 0 till 1 medan skummet stiger och 1 till 2,2 medan det försvinner. */
  f = 9;
  /** ner är sant när bilden är på väg ner under ytan. */
  constructor(ner = false) {
    this.m.frustumCulled = false;
    this.m.renderOrder = 50;
    this.m.visible = false;
    this.m.material.uniforms.ner.value = +ner;
  }
  /** form är hur bred bilden är mot sin höjd. Svarar sant när skummet har täckt hela bilden. */
  rita(dt: number, form: number) {
    if (this.f <= 2.2) this.f += dt / (this.f < 1 ? 0.3 : 0.85);
    this.m.visible = this.f < 2.2;
    this.m.material.uniforms.f.value = this.f;
    this.m.material.uniforms.form.value = form;
    return this.f >= 1;
  }
}

/** Viken ovanför ytan. Den syns först när ubåten har brutit igenom, eller när man börjar vid den sista skålen. */
export class Ytan {
  /** 1 när bilden är ovanför vattnet. */
  ovan = 0;
  private g = new THREE.Group();
  private under: THREE.Mesh;
  private vatten: THREE.Mesh;
  private bank = banken();
  /** Fabriken på andra sidan viken, himlen och kullarna är samma som i nästa scen. */
  private fjarran = new THREE.Group();
  private fabrik = new THREE.Group();
  private puffa: (t: number) => void;
  private skolj = new Skolj();
  private bat: THREE.Object3D;
  private dis = new THREE.Color();
  private solfarg: { sol: THREE.Color; styrka: number; himmel: THREE.Color; mark: THREE.Color; luft: number } | null = null;

  constructor(vy: Varldsvy, private hav: Havet, bat: THREE.Object3D) {
    const stenar: [number, number, number][] = ([[-9.4, 2.4, 1.25], [-11.6, 4.6, 0.8], [11.2, 14.2, 1.5], [13.4, 11.6, 0.9], [-8.6, 19.8, 1.15], [8.6, 1, 0.7]] as const).map(([x, in_, r]) => [x, BANK.z0 - in_, r]);
    // Banken syns både underifrån och ovanifrån.
    vy.rot.add(this.bank);
    const vatten = (this.vatten = new THREE.Mesh(new THREE.PlaneGeometry(420, 320, 1, 1).rotateX(-P / 2), vik(stenar.map(([x, z, r]) => [x, z, r * 0.96]))));
    vatten.position.set(0, YTAN, MITT - 60);
    this.under = new THREE.Mesh(new THREE.PlaneGeometry(130, 130).rotateX(-P / 2), undersidan());
    this.under.renderOrder = 1;
    vy.rot.add(this.under);
    this.fjarran.position.set(0, YTAN - 0.4, MITT + 8);
    this.fjarran.add(...himlen());
    this.fabrik.position.set(12, YTAN, MITT - 61);
    this.fabrik.add(fabriken());
    this.puffa = skorstensmoln(this.fabrik);
    const smatt: G[] = [
      ...stenar.map(([x, z, r], i) => pa(sten(r, i + 40, ['#a9a6c4', '#b9b3a6', '#c9a48f'][i % 3]), x, YTAN + 0.1, z, [0, i * 1.7, 0], [1, 0.82, 1])),
      ...[[-10.2, 11.6, 7], [-9.4, 13, 5], [10.4, 6.4, 6], [3.4, 19.2, 7], [2.2, 19.9, 4]].flatMap(([x, in_, n], k) => { const z = BANK.z0 - in_; return Array.from({ length: n }, (_, i) => { const a = i * 2.4 + k, r = 0.1 + i * 0.05, h = 0.7 + slump(i, k) * 0.7; return vajande(pa(stra(h, 0.35 + slump(k, i) * 0.4, i % 2 ? '#7fae5a' : '#9cc46a', 0.045, undefined, [5, 5]), x + cos(a) * r, BANK.topp - 0.05, z + sin(a) * r, [0, a, 0]), h, 0.1); }); }),
      pa(sjostjarna(0.42, '#ff8a6b'), 4.8, BANK.topp + 0.02, BANK.z0 - 6.6, [0, 0.4, 0]), pa(sjostjarna(0.3, '#b48cf2'), -6.6, BANK.topp + 0.02, BANK.z0 - 16, [0, 1.4, 0]),
      ...[[6.8, 17, 0.3], [-3.8, 18.6, 0.24], [-7.8, 7.2, 0.26]].map(([x, in_, r]) => pa(svarv([[0, 0], [r, 0.02], [r * 0.95, r * 0.5], [r * 0.5, r * 0.85], [0, r * 0.95]], (a, _y, b) => (sin(Math.atan2(b, a) * 9) > 0 ? '#ffd9c2' : '#ff9fae'), 27), x, BANK.topp - 0.02, BANK.z0 - in_, [0.3, x, 0.2])),
    ];
    // Vingen: några måsar av två penseldrag långt borta.
    const mas = [[-16, 14, -60], [-11, 16.5, -66], [-21, 17, -70]].map(([x, y, z], i) => kantad(pa(ror([[-1.3, 0.35, 0], [-0.6, 0.5, 0], [0, 0, 0], [0.6, 0.5, 0], [1.3, 0.35, 0]], 0.09, '#ffffff', 14, 5), x, YTAN + y, MITT + z, [0, 0.2 * i, 0]), 0.5));
    this.g.add(vatten, this.fjarran, this.fabrik, sak(samman([...smatt, ...mas]), 0.045));
    this.bat = bat;
    this.g.add(bat);
    vy.rot.add(this.g);
    vy.rot.add(this.skolj.m);
    if (hav.ubat!.framme) this.ovan = 1;
    this.g.visible = this.ovan > 0;
  }
  rita(bild: { scen: THREE.Scene; kam: THREE.PerspectiveCamera; sol: THREE.DirectionalLight; luft: THREE.HemisphereLight }, t: number, dt: number) {
    const u = this.hav.ubat!, { kam, scen, sol, luft } = bild, rocka = this.hav.revet.rockan, hopp = !!rocka?.hoppar, uppe = hopp || u.fas === 'ytan' || u.fas === 'strand' || u.fas === 'klar';
    // Rockan hoppar ut ur vattnet och ner i det igen. Ubåten stannar där uppe.
    if (+uppe !== this.ovan && this.skolj.f > 2) (this.skolj.f = 0), (this.skolj.m.material.uniforms.ner.value = +!uppe);
    if (this.skolj.rita(dt, kam.aspect)) this.ovan = +uppe;
    if (rocka?.fas === 'simmar') {
      kam.position.y = this.ovan ? Math.max(kam.position.y, YTAN + 0.9) : Math.min(kam.position.y, YTAN - 0.7);
      if (this.ovan) flyter.value[0].set(0, -200, 0, 2.7);
    }
    // Hav och himmel följer med dit där man är.
    this.vatten.position.z = Math.max(MITT - 60, kam.position.z - 110);
    this.fjarran.position.z = Math.max(MITT + 8, kam.position.z - 30);
    this.g.visible = this.ovan > 0;
    vattnet.under.value = 1 - this.ovan;
    this.under.visible = !this.ovan && kam.position.y > 7;
    // På långt håll är banken bara en låda i dimman.
    // När rockan hoppar är banken och fabriken mer än hundra meter bort, och då syns de inte.
    this.fabrik.visible = kam.position.z < BANK.z0 + 130;
    this.bank.visible = kam.position.z < BANK.z0 + (this.ovan > 0 ? 130 : 75);
    this.under.position.set(kam.position.x, YTAN, kam.position.z - 20);
    this.solfarg ??= { sol: sol.color.clone(), styrka: sol.intensity, himmel: luft.color.clone(), mark: luft.groundColor.clone(), luft: luft.intensity };
    const f = this.solfarg;
    if (this.ovan) {
      const dis = scen.fog as THREE.Fog;
      dimma.nara.value = dis.near = 80;
      dimma.langt.value = dis.far = 300;
      dis.color.copy(this.dis.set('#cdf3ea'));
      dimma.farg.value.copy(this.dis);
      sol.color.set('#fff0cf');
      sol.intensity = 2.5;
      luft.color.set('#d5f4ff');
      luft.groundColor.set('#d9b98a');
      luft.intensity = 1.35;
      this.puffa(t);
      this.bat.position.y = YTAN + 0.02 + sin(t * 1.15 + 1) * 0.08;
      this.bat.rotation.z = sin(t * 0.95) * 0.06;
      this.bat.rotation.x = sin(t * 0.8 + 2) * 0.04;
      if (!hopp) flyter.value[0].set(u.pos.x, u.pos.z, u.kurs, 2.7);
      flyter.value[1].set(this.bat.position.x, this.bat.position.z, this.bat.rotation.y + P / 2, 2.9);
    } else {
      sol.color.copy(f.sol);
      sol.intensity = f.styrka;
      luft.color.copy(f.himmel);
      luft.groundColor.copy(f.mark);
      luft.intensity = f.luft;
    }
  }
}
