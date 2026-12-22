import * as THREE from 'three';
import { BRUS, cyl, dimma, ihop, pa, ror } from './former';
import { droppform } from './djur';

/**
 * Ringarna runt det som går att göra något med. De skiljer sig åt på hur man ska trycka:
 * hall = en hel, tjock ring. klick = en tunn ring som krymper till, som ett tryck. flera = en bit för varje tryck, som fylls i.
 * Färgen och formen visar vem: våg för den som skäller, droppar för den som håller fast. Guld utan form är för båda.
 */
export type Vem = 'skall' | 'klibb' | 'alla';
export type Tryck = 'hall' | 'klick' | 'flera';
export const VEMFARG: Record<Vem, string> = { skall: '#2f8fe0', klibb: '#f2a91e', alla: '#ffc22e' };
const HUR: Record<Tryck, number> = { hall: 0, klick: 1, flera: 2 }, FORM: Record<Vem, number> = { skall: 0, klibb: 1, alla: 2 };
/** Så lång tid tar ett tryck i den tunna ringen, i sekunder. */
const TAKT = 1.3;

/** Trycket i takt för alla ringar: ner fort, kvar ett ögonblick och mjukt upp igen. 0 = uppe, 1 = nere. */
export function pulsen(t: number) {
  const q = (t / TAKT) % 1;
  return q < 0.13 ? Math.sin((q / 0.13) * Math.PI * 0.5) : q < 0.2 ? 1 : q < 0.5 ? 0.5 + 0.5 * Math.cos(((q - 0.2) / 0.3) * Math.PI) : 0;
}

export interface Ringlage {
  visa: boolean;
  /** Rätt hund är nära nog att trycka nu. */
  nara?: boolean;
  /** Någon håller inne knappen just nu. */
  haller?: boolean;
  /** Hur många bitar som är ifyllda. */
  fyllt?: number;
}

export class Ring {
  readonly g: THREE.Mesh;
  private u;
  private syns = 0;
  private lust = 0;
  private haller = 0;

  constructor(r: number, vem: Vem, hur: Tryck, delar = 1) {
    this.u = {
      farg: { value: new THREE.Color(VEMFARG[vem]) }, R: { value: r }, hur: { value: HUR[hur] }, form: { value: FORM[vem] }, delar: { value: delar }, fyllt: { value: 0 },
      nara: { value: 0 }, haller: { value: 0 }, puls: { value: 0 }, vagen: { value: 1 }, syns: { value: 0 }, vrid: { value: 0 }, df: dimma.farg, dn: dimma.nara, dl: dimma.langt,
    };
    const s = 2 * (r * 1.4 + 0.35);
    this.g = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xz;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `${BRUS}uniform vec3 farg,df;uniform float R,hur,form,delar,fyllt,nara,haller,puls,vagen,syns,vrid,dn,dl;varying vec2 vP;varying float vD;
const float VARV=6.2831853;
float droppe(vec2 p,float r,float h){p.x=abs(p.x);float b=(r-.012)/h,a=sqrt(1.-b*b),k=dot(p,vec2(-b,a));
if(k<0.)return length(p)-r;if(k>a*h)return length(p-vec2(0.,h))-.012;return dot(p,vec2(a,b))-r;}
void main(){
  float r=length(vP),v0=atan(vP.y,vP.x),v=v0+vrid,n=floor(R*(form>.5?4.2:6.)+2.5),d,fyll=1.,R1=R*(1.-.14*puls-.05*haller);
  if(hur<.5)d=abs(r-R1-(form<.5?.05*sin(v*n):0.))-.1-.035*haller;
  else if(hur<1.5)d=abs(r-R1-(form<.5?.075*sin(v*n):0.))-.036-.05*haller;
  else{
    // En bit för varje tryck, med luft emellan. De ifyllda är tjocka och fulla av färg.
    float a=mod(v0+VARV*.25,VARV),bit=VARV/delar,k=floor(a/bit),e=min(a-k*bit,(k+1.)*bit-a)*r;
    fyll=clamp(fyllt-k,0.,1.);
    float nasta=1.-step(.5,abs(floor(fyllt+.01)-k));
    d=max(abs(r-R)-mix(.06,.115,fyll)-.035*nasta*puls*nara,.15-e);
  }
  if(form>.5&&form<1.5&&hur<1.5){
    float bit=VARV/n,a=mod(v,bit)-bit*.5;
    d=min(d,droppe(vec2(a*r,r-R1-(hur<.5?.07:0.)),hur<.5?.15:.115,hur<.5?.24:.21));
  }
  float aa=fwidth(d)*.8+.002,inne=1.-smoothstep(-aa,aa,d),kant=1.-smoothstep(-aa,aa,d-.042),b=n3(vec3(vP*5.,1.));
  vec3 ljus=vec3(1.,.985,.93),f=mix(farg,farg*.78,smoothstep(.45,.75,b)*.5);
  // Medan någon trycker lyser ringen i full färg.
  f=mix(f,farg*1.15,haller);
  vec4 c=vec4(f,0.);
  // Den som ska hållas inne fylls med färg så länge knappen är nere.
  if(hur<.5)c.a=(1.-smoothstep(R1-.05,R1,r))*(.1*nara+.42*haller)*(.7+.6*b);
  c=mix(c,vec4(ljus,.92),kant);
  c=mix(c,vec4(mix(ljus,f,hur>1.5?fyll:1.),mix(.96,.62,hur>1.5?1.-fyll:0.)),inne);
  // Ett tryck skickar iväg en tunn ring utåt.
  if(hur>.5&&hur<1.5){float q=1.-smoothstep(.0,.035,abs(r-R*(.9+.42*vagen)));c=mix(c,vec4(mix(farg,ljus,.55),.85),q*(1.-vagen)*nara*(1.-c.a));}
  c.a*=syns*(1.-smoothstep(dn,dl,vD));
  if(c.a<.01)discard;
  gl_FragColor=c;
  #include <colorspace_fragment>
}`,
    }));
    this.g.renderOrder = 1;
    this.g.userData.ring = true;
  }

  rita(t: number, dt: number, { visa, nara = false, haller = false, fyllt = 0 }: Ringlage) {
    const u = this.u, mjukt = (fran: number, till: number, fart: number) => fran + (till - fran) * Math.min(1, dt * fart), q = (t / TAKT) % 1;
    this.syns = mjukt(this.syns, visa ? 1 : 0, 9);
    this.lust = mjukt(this.lust, nara ? 1 : 0, 6);
    this.haller = mjukt(this.haller, haller ? 1 : 0, 14);
    this.g.visible = this.syns > 0.02;
    if (!this.g.visible) return;
    u.syns.value = this.syns;
    u.nara.value = this.lust;
    u.haller.value = this.haller;
    u.fyllt.value = mjukt(u.fyllt.value, fyllt, 14);
    // En hel ring som ska hållas inne pulserar aldrig.
    u.puls.value = u.hur.value < 0.5 ? 0 : pulsen(t) * (0.45 + 0.55 * this.lust);
    u.vagen.value = Math.max(0, Math.min(1, (q - 0.13) / 0.6));
    u.vrid.value = t * 0.2;
    this.g.scale.setScalar(0.7 + 0.3 * this.syns);
  }
}

/** En tass i hundens färg med dess form i trampdynan: ställ dig här. Tårna pekar bort från kameran. */
export function tassmarke(vem: Vem, s = 1) {
  const farg = vem === 'alla' ? '#c98a2b' : VEMFARG[vem], ljus = '#fffaf0', del: THREE.BufferGeometry[] = [];
  const dynor: [number, number, number][] = [[0, 0.13, 0.19], [-0.26, -0.05, 0.08], [-0.1, -0.21, 0.09], [0.1, -0.21, 0.09], [0.26, -0.05, 0.08]];
  for (const [ut, y, f] of [[0.04, 0, ljus], [0, 0.008, farg]] as const)
    for (const [x, z, r] of dynor) del.push(pa(cyl(r + ut, r + ut, 0.02, f, 18), x, y, z, [0, 0, 0], z > 0 ? [1.12, 1, 0.92] : [0.95, 1, 1.15]));
  if (vem === 'skall') del.push(ror(Array.from({ length: 17 }, (_, i): [number, number, number] => [-0.12 + i * 0.015, 0.02, 0.14 + Math.sin((i / 16) * Math.PI * 4) * 0.028]), 0.014, ljus, 24));
  if (vem === 'klibb') del.push(pa(droppform(0.062, ljus), 0, 0.018, 0.15, [-Math.PI / 2, 0, 0], [1, 1, 0.25]));
  return ihop(del).scale(s, 1, s);
}
