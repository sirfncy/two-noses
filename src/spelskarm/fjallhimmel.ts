import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { kallt, NORR } from './fjallfarg';
import { BRUS, glsl, tiden } from './former';
import type { Varldsvy } from './varldsvy';

/** Hur starkt norrskenet lyser på himlen och i isen: 0 är nästan ingenting och 1 är hela himlen. */
export const styrka = { value: 0.55 };
/**
 * Norrskenet som målade band över himlen. `d` är riktningen man tittar åt. Varje band har en skarp nederkant som böljar, strålar som drar uppåt och tonar från grönt till blått eller violett.
 */
export const NORRSKEN = `
vec3 sken_(vec3 d){
  float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.));vec3 s=vec3(0.);
  for(int i=0;i<3;i++){
    float f=float(i),v=az*(1.1+f*.35)+f*2.1,kant=.2+f*.17+.1*sin(v*1.7+tid*.11+f)+.06*sin(v*4.3-tid*.17+f*3.)+.05*(n3(vec3(v*2.4,tid*.09,f*5.))-.5);
    float u=el-kant,stral=.45+.55*n3(vec3(az*34.+f*9.,tid*.35,u*3.)),lang=smoothstep(.22,.6,n3(vec3(v*1.3+tid*.05,f*7.,tid*.06)));
    float band=smoothstep(0.,.035,u)*exp(-u*(5.2-f*.9))*stral*lang;
    vec3 nere=i==0?${glsl(NORR[0][0])}:i==1?${glsl(NORR[1][0])}:${glsl(NORR[3][0])},uppe=i==0?${glsl(NORR[0][1])}:i==1?${glsl(NORR[1][1])}:${glsl(NORR[2][1])};
    s+=mix(nere,uppe,smoothstep(.02,.3,u))*band*(1.-f*.16);
  }
  return s*skenstyrka;
}\n`;

/** Himlen bakom allt: stjärnor och norrsken. Ligger inne i den vanliga himlen och följer med kameran. */
export function himlen(vy: Varldsvy) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tid: tiden, skenstyrka: styrka },
    vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}uniform float tid,skenstyrka;varying vec3 vD;${NORRSKEN}
void main(){
  vec3 d=normalize(vD),q=d*62.,i=floor(q);float h=h3(i),r=length(fract(q)-vec3(.3+.4*h3(i+3.),.3+.4*h3(i+5.),.3+.4*h3(i+9.)));
  float stjarna=step(.93,h)*(1.-smoothstep(.04,.17*h3(i+2.)+.05,r))*(.72+.28*sin(tid*(.5+h3(i+1.))+h*60.));
  vec3 c=vec3(.86,.94,1.)*stjarna*smoothstep(.04,.3,d.y)*.9+sken_(d);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(160, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), m);
  g.frustumCulled = false;
  // Efter kullarna, som har skrivit sitt djup, och före allt annat som är genomskinligt.
  g.renderOrder = -2;
  vy.fjarran.add(g);
}

/** Ett hav av moln: mjuka bullar som sakta häver sig, med norrskenets ljus uppifrån. */
const BULLAR = `
float bulle_(vec2 p){
  float h=0.;
  for(int k=0;k<2;k++){
    float s=k==0?.17:.44,a=k==0?1.55:.42;vec2 q=p*s+vec2(tid*.018,-tid*.011)*(k==0?1.:2.),i=floor(q),f=fract(q);float d=1.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));vec2 r=o+.2+.6*vec2(h3(vec3(i+o,1.)),h3(vec3(i+o,7.)))-f;d=min(d,dot(r,r));}
    h+=a*sqrt(max(0.,1.-d*.95));
  }
  return h;
}\n`;
const molnfarg = kallt('fjallmoln', `
float h_=clamp((vP_.y-vB)/2.,0.,1.);
diffuseColor.rgb=mix(${glsl('#7d9fdc')},${glsl('#eef5ff')},smoothstep(.1,.85,h_+(n3(vP_*.7)-.5)*.25));
float dr=n3(vec3(vP_.x*.05+tid*.06,tid*.04,vP_.z*.04));
diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,1.08,.95),smoothstep(.4,.7,dr)*.7);
glod=vec3(.03,.13,.1)*smoothstep(.4,.7,dr)+vec3(.05,.07,.14)*h_;`, {
  huvud: 'varying vec3 vP_;varying float vB;\n',
  horn: [`uniform float tid;varying vec3 vP_;varying float vB;${BRUS}${BULLAR}`, `
vec2 w=(modelMatrix*vec4(position,1.)).xz;float b0=bulle_(w)*color.r;transformed.y+=b0;vB=(modelMatrix*vec4(position,1.)).y;vP_=(modelMatrix*vec4(transformed,1.)).xyz;`],
});
// Riktningen räknas om efter att bullarna har höjt ytan.
{
  const fore = molnfarg.onBeforeCompile;
  molnfarg.onBeforeCompile = (s, r) => {
    fore.call(molnfarg, s, r);
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec2 w0=(modelMatrix*vec4(position,1.)).xz;float e0=.35;vec3 objectNormal=normalize(vec3(bulle_(w0-vec2(e0,0.))-bulle_(w0+vec2(e0,0.)),e0*2.,bulle_(w0-vec2(0.,e0))-bulle_(w0+vec2(0.,e0)))*vec3(color.r,1.,color.r));`);
  };
}
/** Molnen mellan z0 och z1 på höjden y. `hal` är bredden på en öppning i mitten vid varje z, där det syns ner. */
export function molnhav(vy: Varldsvy, z0: number, z1: number, y: number, hal: (z: number) => number = () => 0) {
  const X: number[] = [], Z: number[] = [], P: number[] = [], C: number[] = [], I: number[] = [];
  for (let x = 0, s = 0.8; x < 75; x += s, s = Math.min(5, s * 1.045)) X.push(x);
  const alla = [...X.slice(1).reverse().map((x) => -x), ...X];
  for (let z = z0; z > z1 - 0.01; z -= 0.8) Z.push(z);
  Z.forEach((z, j) => alla.forEach((x, i) => {
    const h = hal(z), djup = h ? Math.max(0, 1 - Math.max(0, Math.abs(x) - h) / 4) : 0;
    P.push(x, y - djup * 6 - Math.max(0, Math.abs(x) - 40) * 0.02, z);
    C.push(1 - djup, 1, 1);
    if (i && j) { const a = j * alla.length + i, b = a - 1, c = a - alla.length, d = c - 1; if (djup < 0.98) I.push(d, b, c, c, b, a); }
  }));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0).map((_, i) => +(i % 3 === 1)), 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
  const f = new THREE.Mesh(g, molnfarg);
  f.receiveShadow = true;
  f.frustumCulled = false;
  vy.rot.add(f);
  vy.bitar.push({ g: f, z: (z0 + z1) / 2, d: z0 - z1 });
  return f;
}
/** Fjälltoppar långt borta, i lager efter lager av blått dis. De ersätter de runda kullarna. */
export function toppar(vy: Varldsvy) {
  for (const [n, [avstand, hojd, farg, snofarg]] of ([[150, 44, '#2f5796', '#6f9bd2'], [128, 30, '#4474b4', '#93bce6'], [108, 19, '#5f92cc', '#bcd9f3']] as [number, number, string, string][]).entries()) {
    const P: number[] = [], C: number[] = [], I: number[] = [], A = 150, mork = new THREE.Color(farg), ljus = new THREE.Color(snofarg), dis = new THREE.Color('#5f86c4');
    const profil = (a: number) => { let h = 0; for (const [f, s] of [[2.2, 0.62], [5.1, 0.3], [11, 0.1]]) h += (1 - Math.abs(brus(a * f + n * 7.3, n * 3.1, 0.5) * 2 - 1)) * s; return hojd * (0.25 + h * h * 0.95); };
    for (let i = 0; i <= A; i++) {
      const a = (i / A - 0.5) * Math.PI * 1.25, h = profil(a * 1.6 + 10), rad = 6;
      for (let j = 0; j < rad; j++) {
        const t = j / (rad - 1), ta = t + (brus(a * 40, j, n) - 0.5) * 0.12 * (j > 0 && j < rad - 1 ? 1 : 0);
        P.push(Math.sin(a) * avstand, -26 + (h + 26) * ta, -Math.cos(a) * avstand);
        // Snön ligger på topparna, ojämnt ner längs sidorna.
        const sno = Math.max(0, Math.min(1, (((h + 26) * ta - 26) / hojd - 0.42 + (brus(a * 26, 4, n) - 0.5) * 0.5) * 3.2));
        const c = mork.clone().lerp(ljus, sno).lerp(dis, Math.max(0, 1 - ta * 1.5) * 0.9);
        C.push(c.r, c.g, c.b);
        if (i && j) { const q = i * rad + j; I.push(q - rad - 1, q - 1, q - rad, q - rad, q - 1, q); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('color', new THREE.Float32BufferAttribute(C, 3)).setIndex(I);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
    m.frustumCulled = false;
    m.renderOrder = -4 + n * 0.2;
    vy.fjarran.add(m);
  }
}
