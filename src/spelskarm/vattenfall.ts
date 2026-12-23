import * as THREE from 'three';
import { iSkogen, mjukt } from '../regler/skogen';
import { SKOGEN } from '../varldar/bokskogen';
import { BRUS, dimma, glsl, sak, slump, tiden } from './former';
import { tassmarke } from './ringar';
import { Handlingsknapp } from './symbol';
import { lys, lysmalat, vaken, type Sken } from './skogsljus';
import { rotform, tjocktlov, type P3 } from './skogsform';
import { mjukVag, Strangar } from './strangar';
import type { Pensel, Varldsvy } from './varldsvy';

/** Vattenfallet i klippan. I mörkret är det bara ett svagt sus, och skallet får det att lysa. En gren över kanten delar vattnet när någon drar i den. */
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function vattenfallet(vy: Varldsvy, ljus: Sken, { stort }: Pensel) {
  const { x, z, b, ben, gren } = SKOGEN.fall, s = iSkogen(vy.v), B = 27, H = 30, u = { tid: tiden, syns: { value: 0 }, dela: { value: 0 }, dn: dimma.nara, dl: dimma.langt, df: dimma.farg };
  // Längs taket, över kanten och ner i den lilla dammen.
  const profil = mjukVag([[0, 4.2, -3.9], [0, 4.17, -1.6], [0, 4.12, -0.2], [0, 3.85, 0.2], [0, 3, 0.34], [0, 1.6, 0.46], [0, 0.02, 0.56]], H + 1), pos: number[] = [], vag: number[] = [], index: number[] = [];
  let l = 0;
  profil.forEach(([, y, dz], i) => {
    if (i) l += Math.hypot(y - profil[i - 1][1], dz - profil[i - 1][2]);
    // Två halvor som möts på mitten, så att det kan bli en glipa.
    for (let k = 0; k <= B; k++) {
      const h = (B - 1) / 2, q = k <= h ? k / h - 1.0001 : (k - h - 1) / h + 0.0001, bred = (b / 2) * (i < 6 ? 0.72 + i * 0.045 : 1.06) + 0.05 * Math.sin(i * 0.7 + Math.sign(q) * 2);
      pos.push(x + q * bred, y + (i < 9 ? 0.05 * Math.cos(q * 1.57) : 0), z + dz + 0.08 * Math.cos(q * 5));
      vag.push(q, l);
      if (i && k && k !== (B + 1) / 2) { const n = i * (B + 1) + k; index.push(n - B - 2, n - 1, n - B - 1, n - B - 1, n - 1, n); }
    }
  });
  const yta = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('vag', new THREE.Float32BufferAttribute(vag, 2)).setIndex(index), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, uniforms: u,
    // Där grenen ligger i vattnet delar det sig, mer och mer ju längre ner det faller.
    vertexShader: `uniform float dela;attribute vec2 vag;varying vec2 vV;varying float vD,vO;void main(){vV=vag;vec3 p=position;float ner=smoothstep(3.5,5.2,vag.y),s=vag.x<0.?-1.:1.,a=abs(vag.x);vO=dela*ner;p.x+=s*(mix(a,.78+.3*a,vO)-a)*${(b / 2).toFixed(2)}*1.1;p.z+=vO*(1.-a)*.35;vec4 mv=modelViewMatrix*vec4(p,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${BRUS}uniform float tid,syns,dn,dl;uniform vec3 df;varying vec2 vV;varying float vD,vO;
void main(){float y=vV.y-tid*4.6,s1=n3(vec3(vV.x*4.2,y*.5,1.)),s2=n3(vec3(vV.x*10.,y*1.1,4.)),strimma=s1*.62+s2*.38,kant=smoothstep(1.,.86,abs(vV.x)+(n3(vec3(vV.x*2.,y*.8,9.))-.5)*.22),skum=smoothstep(7.1,8.3,vV.y+strimma*.7);
vec3 natt=mix(${glsl('#1d4a63')},${glsl('#6fb3c4')},smoothstep(.55,.7,strimma)),lyser=mix(${glsl('#22c9c4')},${glsl('#8ffbee')},smoothstep(.38,.56,strimma));lyser=mix(lyser,${glsl('#f4fffc')},max(smoothstep(.62,.68,strimma),skum));
vec3 f=mix(natt,lyser,syns);float a=kant*mix(.13+.2*smoothstep(.56,.7,strimma)+.22*skum,.93,syns);a*=1.-.35*vO*smoothstep(.5,.4,strimma);
gl_FragColor=vec4(mix(f,df,.8*smoothstep(dn,dl,vD)),a);
#include <colorspace_fragment>
}`,
  }));
  yta.renderOrder = 3;
  // Dammen nedanför: ringar som breder ut sig.
  const damm = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2).scale(1.75, 1, 0.92), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u, polygonOffset: true, polygonOffsetFactor: -2,
    vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xz/vec2(1.75,.92);vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `${BRUS}uniform float tid,syns,dn,dl;uniform vec3 df;varying vec2 vP;varying float vD;
void main(){float b=n3(vec3(vP*2.6,2.))-.5,r=length(vP)+b*.2;if(r>.95)discard;float d=length((vP-vec2(0.,-.45))*vec2(1.,.8))+b*.12,ring=smoothstep(.62,.8,sin(d*17.-tid*7.))*(1.-smoothstep(.2,1.,d));
vec3 f=mix(mix(${glsl('#1f5068')},${glsl('#74b5c4')},ring),mix(${glsl('#2fc6c4')},${glsl('#eafffb')},ring),syns);f=mix(f,${glsl('#25404a')},smoothstep(.86,.93,r)*.6);
gl_FragColor=vec4(mix(f,df,smoothstep(dn,dl,vD)),.86);
#include <colorspace_fragment>
}`,
  }));
  damm.position.set(x, 0.02, z + 1.05);
  const g = new THREE.Group();
  g.add(damm, yta);
  vy.rot.add(g);
  vy.bitar.push({ g, z, d: 5 });
  const kalla = ljus.ny({ x, y: 1.6, z: z + 0.9, golv: 0.01, r: 3.6, gloria: 3, farg: '#5ff5ea', lampa: 8 });
  // Grenen: hänger ut från klippan med en tofs i ändan, och ett stort blad som når ner i vattnet.
  const grenar = new Strangar(vy, 2, 20, 7, (k, i, j) => new THREE.Color(['#8d9b98', '#a3b1ad'][(i + j + k) % 2]), { kant: 0.04 }), blad = sak(lys(tjocktlov(1.35, '#3f9a70', 0.3, 0.4), 0), 0.04, lysmalat);
  vaken((blad.children[0] as THREE.Mesh).geometry, 0);
  vy.bitar.push({ g: grenar.g, z, d: 4 });
  vy.lagg(blad, x, 4.5, z);
  stort(z, rotform([[-7.6, 3.7, z - 1.5], [-8.1, 4.2, z - 1.2], [-8.45, 4.55, z - 0.7]], (t) => 0.3 - 0.12 * t, { n: 9, fro: 300 }));
  let o = 0, fart = 0;
  const ande: P3 = [gren.x, 1.7, gren.z];
  vy.grepp.set(gren.id, () => ({ p: [ande[0], ande[1] + 0.26, ande[2]], r: 0.1, ut: 0.42 }));
  const skall = vy.ring(1, 'skall', 'klick', x, 0.05, z + 2), hall = vy.ring(0.8, 'klibb', 'hall', gren.x, 0.05, gren.z), knapp = new Handlingsknapp('klibb', 0.75), tass = vy.lagg(new THREE.Mesh(vaken(lys(tassmarke('skall', 1.5), 0), 0), lysmalat), x, 0.05, z + 2);
  vy.lagg(knapp.g, gren.x, 2.9, gren.z);
  vy.uppdatera.push((t, dt) => {
    const f = s.fall, drar = vy.v.hundar.some((h) => h.fast === gren.id), mal = f.syns > 0.9 ? 1 : f.syns > 0.45 ? 0.6 : f.syns > 0 ? 0.3 : 0, taget = vy.v.ben.has(ben);
    u.syns.value += (mal - u.syns.value) * Math.min(1, dt * (mal > u.syns.value ? 10 : 6));
    kalla.styrka = u.syns.value * (0.72 + 0.05 * Math.sin(t * 5));
    // Grenen svajar till när den släpps.
    fart += (((drar ? 1 : 0) - o) * 130 - fart * 9) * Math.min(dt, 0.03);
    o += fart * Math.min(dt, 0.03);
    u.dela.value = mjukt(f.oppen);
    const bris = Math.sin(t * 1.3) * 0.05;
    ande[0] = gren.x - 0.1 * o;
    ande[1] = 1.75 - 0.95 * o + bris;
    ande[2] = gren.z + 0.15 * o;
    grenar.satt(0, mjukVag([[-8.4, 4.5, z - 0.75], [-8.15, 4.75 - 0.35 * o, z - 0.1], [-7.7, 4.1 - 0.7 * o, z + 0.55], [-7.5, 3 - 0.95 * o, z + 0.85], [ande[0], ande[1], ande[2]]], 20), (i) => 0.115 - 0.055 * (i / 19));
    grenar.satt(1, mjukVag([[-8.4, 4.5, z - 0.75], [-9, 4.95 - 0.2 * o, z - 0.35], [-9.9, 4.98 - 0.5 * o, z + 0.05], [x + 0.15, 4.75 - 0.55 * o, z + 0.25]], 20), (i) => 0.11 - 0.06 * (i / 19));
    grenar.klart();
    blad.position.set(x, 4.72 - 0.5 * o, z + 0.3);
    blad.rotation.set(0.5 + 0.35 * o, 0.1, 0.12 * Math.sin(t * 1.6) * (1 - klam(o)));
    const e = vy.lockar(x, z + 2, 6, (k) => k.formaga === 'skall'), k = vy.lockar(gren.x, gren.z, 6, (q) => q.formaga === 'klibb');
    skall.rita(t, dt, { visa: !taget && f.syns < 0.3, nara: e });
    tass.visible = !taget && f.syns < 0.3 && !vy.film;
    hall.rita(t, dt, { visa: !taget && f.syns > 0, nara: k, haller: drar });
    knapp.rita(t, dt, !taget && f.syns > 0 && !drar && k, true);
    if (u.syns.value > 0.4 && Math.random() < dt * 14) vy.puff(x + (slump(t * 60) - 0.5) * 2.2, 0.25, z + 0.9, '#c9fff7', 1, 1.8);
  });
  return { plats: () => [ande[0], ande[1], ande[2]] as const, lockar: () => s.fall.syns > 0 && !vy.v.ben.has(ben) && vy.lockar(gren.x, gren.z, 6, (q) => q.formaga === 'klibb'), tand: () => !vy.v.ben.has(ben) };
}
