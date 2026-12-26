import * as THREE from 'three';
import { BRUS, cyl, dimma, farga, ihop, pa } from './former';

/**
 * Ringarna runt det som går att göra något med. De skiljer sig åt på hur man ska trycka:
 * hall = en hel, tjock ring. klick = en tunn ring som krymper till, som ett tryck. flera = en bit för varje tryck, som fylls i.
 * Färgen visar vem: hundens egen, eller bådas i var sin halva när båda behövs.
 */
export type Vem = 'skall' | 'klibb' | 'alla';
export type Tryck = 'hall' | 'klick' | 'flera';
export const VEMFARG = { skall: '#2f8fe0', klibb: '#f2a91e' } as const;
/** Färgen till vänster och till höger. */
export const halvor = (vem: Vem): [string, string] => (vem === 'alla' ? [VEMFARG.skall, VEMFARG.klibb] : [VEMFARG[vem], VEMFARG[vem]]);
const HUR: Record<Tryck, number> = { hall: 0, klick: 1, flera: 2 };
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
  /** Hur många bitar som är ifyllda. Två tal när hundarna har var sin halva av ringen, den till vänster först. */
  fyllt?: number | [number, number];
}

export class Ring {
  readonly g: THREE.Mesh;
  private u;
  private syns = 0;
  private lust = 0;
  private haller = 0;
  /** Där den ritas just nu. */
  private har = new THREE.Vector3();

  constructor(r: number, vem: Vem, hur: Tryck, delar = 1) {
    const [vanster, hoger] = halvor(vem);
    this.u = {
      fv: { value: new THREE.Color(vanster) }, fh: { value: new THREE.Color(hoger) }, R: { value: r }, hur: { value: HUR[hur] }, delar: { value: delar }, fyllt: { value: 0 }, fylltv: { value: 0 }, var_sin: { value: 0 },
      nara: { value: 0 }, haller: { value: 0 }, puls: { value: 0 }, vagen: { value: 1 }, syns: { value: 0 }, flytt: { value: new THREE.Vector3() }, dn: dimma.nara, dl: dimma.langt,
    };
    const s = 2 * (r * 1.4 + 0.35);
    this.g = new THREE.Mesh(new THREE.PlaneGeometry(s, s).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: 'uniform vec3 flytt;varying vec2 vP;varying float vD;void main(){vP=position.xz;vec4 mv=viewMatrix*(modelMatrix*vec4(position,1.)+vec4(flytt,0.));vD=-mv.z;gl_Position=projectionMatrix*mv;}',
      fragmentShader: `${BRUS}uniform vec3 fv,fh;uniform float R,hur,delar,fyllt,fylltv,var_sin,nara,haller,puls,vagen,syns,dn,dl;varying vec2 vP;varying float vD;
const float VARV=6.2831853;
void main(){
  vec3 farg=mix(fv,fh,smoothstep(-.04,.04,vP.x));
  float r=length(vP),d,fyll=1.,R1=R*(1.-.14*puls-.05*haller);
  if(hur<.5)d=abs(r-R1)-.12-.035*haller;
  else if(hur<1.5)d=abs(r-R1)-.045-.05*haller;
  else{
    // En bit för varje tryck, med luft emellan. De ifyllda är tjocka och fulla av färg.
    float a=mod(atan(vP.y,vP.x)+VARV*.25,VARV),bit=VARV/delar,k=floor(a/bit),e=min(a-k*bit,(k+1.)*bit-a)*r;
    // Har de var sin halva fylls båda uppifrån och ner.
    float antal=fyllt;
    if(var_sin>.5&&k>=delar*.5)(k=delar-1.-k),(antal=fylltv);
    fyll=clamp(antal-k,0.,1.);
    float nasta=1.-step(.5,abs(floor(antal+.01)-k));
    d=max(abs(r-R)-mix(.06,.115,fyll)-.035*nasta*puls*nara,.15-e);
  }
  float aa=fwidth(d)*.8+.002,inne=1.-smoothstep(-aa,aa,d),kant=1.-smoothstep(-aa,aa,d-.042),b=n3(vec3(vP*5.,1.));
  vec3 ljus=vec3(1.,.985,.93),f=mix(farg,farg*.78,smoothstep(.45,.75,b)*.5);
  // Medan någon trycker lyser ringen i full färg.
  f=mix(f,farg*1.15,haller);
  vec4 c=vec4(f,0.);
  // Den som ska hållas inne fylls med färg så länge knappen är nere.
  if(hur<.5)c.a=(1.-smoothstep(R1-.05,R1,r))*(.1*nara+.42*haller)*(.7+.6*b);
  c=mix(c,vec4(ljus,.92),kant);
  // De tomma bitarna har en ljus ton av färgen, så att det syns vems tur det är redan före första trycket.
  c=mix(c,vec4(mix(ljus,f,hur>1.5?mix(.6,1.,fyll):1.),mix(.96,.8,hur>1.5?1.-fyll:0.)),inne);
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
    // Ska den till ett annat ställe bleknar den där den är och kommer fram där i stället, som knappen. Den hoppar aldrig dit.
    const bort = this.syns > 0.04 && this.g.position.distanceTo(this.har) > 1;
    if (!bort) this.har.copy(this.g.position);
    u.flytt.value.copy(this.har).sub(this.g.position);
    this.syns = mjukt(this.syns, visa && !bort ? 1 : 0, bort ? 18 : 9);
    this.lust = mjukt(this.lust, nara ? 1 : 0, 6);
    this.haller = mjukt(this.haller, haller ? 1 : 0, 14);
    this.g.visible = this.syns > 0.02;
    if (!this.g.visible) return;
    u.syns.value = this.syns;
    u.nara.value = this.lust;
    u.haller.value = this.haller;
    const [v, h] = typeof fyllt === 'number' ? [0, fyllt] : fyllt;
    u.var_sin.value = +(typeof fyllt !== 'number');
    u.fyllt.value = mjukt(u.fyllt.value, h, 14);
    u.fylltv.value = mjukt(u.fylltv.value, v, 14);
    // En hel ring som ska hållas inne pulserar aldrig.
    u.puls.value = u.hur.value < 0.5 ? 0 : pulsen(t) * (0.45 + 0.55 * this.lust);
    u.vagen.value = Math.max(0, Math.min(1, (q - 0.13) / 0.6));
    this.g.scale.setScalar(0.7 + 0.3 * this.syns);
  }
}

/** En tass i hundens färg: ställ dig här. Tårna pekar bort från kameran. Behövs båda är ena halvan blå och den andra gul. */
export function tassmarke(vem: Vem, s = 1) {
  const [vanster, hoger] = halvor(vem), del: THREE.BufferGeometry[] = [];
  for (const [x, z, r] of [[0, 0.13, 0.19], [-0.26, -0.05, 0.08], [-0.1, -0.21, 0.09], [0.1, -0.21, 0.09], [0.26, -0.05, 0.08]]) {
    const lagg = (g: THREE.BufferGeometry, y: number) => del.push(pa(g, x, y, z, [0, 0, 0], z > 0 ? [1.12, 1, 0.92] : [0.95, 1, 1.15]));
    lagg(cyl(r + 0.04, r + 0.04, 0.02, '#fffaf0', 18), 0);
    if (x || vanster === hoger) lagg(cyl(r, r, 0.02, x < 0 ? vanster : hoger, 18), 0.008);
    else [hoger, vanster].forEach((f, i) => lagg(farga(new THREE.CylinderGeometry(r, r, 0.02, 10, 1, false, i * Math.PI, Math.PI), f), 0.008));
  }
  return ihop(del).scale(s, 1, s);
}
