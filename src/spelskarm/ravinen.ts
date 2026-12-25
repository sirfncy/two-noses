import * as THREE from 'three';
import { kant } from '../regler/kusten';
import { iSkogen, mjukt } from '../regler/skogen';
import { BRUS, dimma, farga, glsl, hud, malatMaterial, markkontur, slump, tiden, utanSkugga, sak, vattenmaterial } from './former';
import { tofskrona } from './skog';
import type { P3 } from './skogsform';
import { jamnkontur, Klunga, type Kalla, type Plats, type Sken } from './skogsljus';
import { gryning, HAVSON, onsMark, STAMMARNA, UGGLEON } from './skogsmark';
import { HAVSYTA } from './skogshimmel';
import { bakom, dimlatt } from './skogskamera';
import { svampform } from './svampar';
import type { Ugglan } from './uggla';
import type { Varldsvy } from './varldsvy';
import { SLUT } from '../varldar/bokskogen';

/** Ravinen som ugglan flyger över: klipporna med lysande hyllor, floden långt där nere, dimman och alla trädkronorna. */
const BOTTEN = -17, FLODEN = -368, VIDD = 120;
/** Floden slingrar sig bort mot månen. */
const floden = (x: number) => FLODEN + 9 * Math.sin(x * 0.045 + 0.6) + 3.5 * Math.sin(x * 0.11);

/** Berget: skikt i blågrått, med mossa på hyllorna och ljuset från floden som letar sig upp. */
const berget = malatMaterial('skogsberg', `
float yy=normalize(cross(dFdx(vQ),dFdy(vQ))).y;yy=abs(yy);
float skikt=n3(vec3(vQ.x*.16+vQ.z*.1,vQ.y*1.15,vQ.z*.2)),fin=n3(vec3(vQ.x*1.1,vQ.y*.5,vQ.z*1.1)),lager=n3(vec3(1.,vQ.y*.62+n3(vec3(vQ.xz*.12,2.).xzy)*1.6,4.));
vec3 b=mix(${glsl('#4b5f74')},${glsl('#8497a6')},smoothstep(.3,.7,skikt*.6+lager*.4));
b=mix(b,${glsl('#33485e')},smoothstep(.6,.7,fin)*.5);b=mix(b,${glsl('#a9bac4')},smoothstep(.68,.74,skikt)*.6);
float mossa=max(smoothstep(.5,.8,yy),smoothstep(-1.1,-.5,vQ.y+(fin-.5)*1.5));
b=mix(b,mix(${glsl('#2f6f5e')},${glsl('#6bb695')},smoothstep(.3,.7,fin)),mossa);
b=mix(b,${glsl('#46b9c4')},smoothstep(-6.,-16.,vQ.y)*.45*(1.-gry));
diffuseColor.rgb=b;`, { huvud: 'uniform float gry;\n', uniformer: { gry: gryning } });

/** Lövverket: mörkt undertill, månljus i toppen och små löv i penseldrag. Formen är en enhetskula, så mönstret följer varje krona. */
const lovverket = malatMaterial('skogskronor', `
vec3 k=vQ;float gr=n3(k*2.6+3.)*.6+n3(k*6.)*.4,hojden=k.y+(gr-.5)*1.15;
vec3 q=k*8.5,c=floor(q+vec3(0.,n3(floor(q)*1.7)*.6,0.)),f=fract(q)-.5;float a=h3(c)*6.283,b=length(mat2(cos(a),-sin(a),sin(a),cos(a))*f.xy*vec2(1.,2.1))+abs(f.z)*.4,lov=smoothstep(.5,.42,b)*step(.36,h3(c+4.));
vec3 m=mix(${glsl('#1c4c4e')},${glsl('#2d7667')},smoothstep(-.25,-.05,hojden));m=mix(m,${glsl('#46997f')},smoothstep(.2,.36,hojden));
m=mix(m,mix(m*1.45,${glsl('#a6e8c6')},smoothstep(.2,.8,hojden)*.6),lov*smoothstep(-.35,.5,hojden));
diffuseColor.rgb*=m;`);

/** En klippvägg längs en kant, med hyllor som kommer och går. */
function vagg(kanten: [number, number][], ner: number, djup: number): THREE.Group {
  const profil = Array.from({ length: 17 }, (_, i) => i / 16);
  const g = hud(kanten.map(([x, z], n): P3[] => {
    const a = kanten[Math.max(0, n - 1)], b = kanten[Math.min(kanten.length - 1, n + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l;
    return [...profil.map((t): P3 => {
      const y = ner * (1 - t), hylla = Math.sin(y * 1.05 + Math.sin(x * 0.17) * 2.2 + z * 0.01), u = djup * (1 - t) ** 1.4 + (t < 0.98 ? 0.75 * Math.max(-0.25, hylla) * Math.min(1, (1 - t) * 5) + 0.5 * (slump(Math.round(x * 0.7), Math.round(y)) - 0.5) + 0.7 * Math.sin(x * 0.33 + y * 0.2) * (1 - t) : 0.08);
      return [x + nx * u, y - (t > 0.98 ? 0.05 : 0), z + nz * u];
    }), [x - nx * 0.5, 0.006, z - nz * 0.5]];
  }), false, false), f = farga(g, '#fff'), grupp = new THREE.Group();
  grupp.add(utanSkugga(sak(f, 0, berget)), markkontur(f, 0.07));
  return grupp;
}

/** Floden lyser turkost av svamparna på stränderna, och månen speglas i den. */
const flodvatten = vattenmaterial('skogsflod', `
float r1=n3(vec3(vQ.x*.16+tid*.35,1.,vQ.z*.6)),r2=n3(vec3(vQ.x*.6+tid*.9,3.,vQ.z*2.1));
vec3 fv=mix(${glsl('#1c6f86')},${glsl('#3fc4cc')},smoothstep(.3,.7,r1));fv=mix(fv,${glsl('#d6fff6')},smoothstep(.6,.66,r2*.7+r1*.3)*.85);
diffuseColor.rgb=fv*1.25;`);

/** Dimman i lager mellan kronorna. Den är tätast i mitten av varje slöja. */
const dimslojan = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt, df: dimma.farg, gry: gryning, styrka: { value: 1 } },
  vertexShader: 'varying vec3 vW;varying float vD;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mv=viewMatrix*w;vD=length(mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader: `${BRUS}uniform float tid,dn,dl,gry,styrka;uniform vec3 df;varying vec3 vW;varying float vD;
void main(){float n=n3(vec3(vW.x*.045-tid*.05,vW.y*.4,vW.z*.075))*.62+n3(vec3(vW.x*.15-tid*.09,vW.y,vW.z*.2+tid*.03))*.38;
float a=smoothstep(.36,.72,n)*.72*smoothstep(-329.,-336.,vW.z)*smoothstep(-409.,-401.,vW.z)*smoothstep(6.,16.,vD)*(1.-.6*smoothstep(dn,dl,vD));
gl_FragColor=vec4(mix(mix(${glsl('#8fdbe4')},df,.35),${glsl('#ffc9b4')},gry*.8),a*styrka);
#include <colorspace_fragment>
}`,
});

export function ravinen(vy: Varldsvy, ljus: Sken, vingar: Ugglan['nu']) {
  // Öarna: vid bäcken en vanlig strand, och mot ravinen och havet berg.
  onsMark(vy, { kanten: UGGLEON.kanten, strander: [UGGLEON.strander[0]] });
  onsMark(vy, { kanten: HAVSON.kanten, strander: [] });
  const grupp = new THREE.Group(), utat = (s: [number, number][]): [number, number][] => { const [a, b] = [s[0], s.at(-1)!], v = Math.sign(a[0]); return [[v * VIDD, a[1] + 3], [v * 90, a[1] - 2], [v * 66, a[1] + 2], ...s, [-v * 66, b[1] - 2], [-v * 90, b[1] + 2], [-v * VIDD, b[1] - 3]]; };
  grupp.add(vagg(utat(UGGLEON.strander[1]), BOTTEN, 5.5), vagg(utat(HAVSON.strander[0]), BOTTEN, 6), vagg(utat(HAVSON.strander[1]), HAVSYTA - 1, 1.6));
  // Skogen fortsätter åt sidorna, utanför marken som hundarna går på.
  const flod = new THREE.Mesh(hud(Array.from({ length: 49 }, (_, i): P3[] => { const x = -VIDD + (i / 48) * 2 * VIDD, z = floden(x), b = 7.5 + 1.6 * Math.sin(x * 0.09 + 1); return [[x, BOTTEN + 1.5, z + b], [x, BOTTEN + 1.5, z + b * 0.33], [x, BOTTEN + 1.5, z - b * 0.33], [x, BOTTEN + 1.5, z - b]]; }), false, false), flodvatten), mark = new THREE.Mesh(farga(new THREE.PlaneGeometry(2 * VIDD, 90).rotateX(-Math.PI / 2).translate(0, BOTTEN + 1, FLODEN), '#1f4c5e'), berget);
  grupp.add(flod, mark);
  const slojor = [-12.5, -8.5, -4.5].map((y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * VIDD, 84).rotateX(-Math.PI / 2), dimslojan()); m.position.set(0, y, FLODEN); m.renderOrder = 2; return m; });
  grupp.add(...slojor);
  vy.rot.add(grupp);

  // Kronorna: på stammarna runt gläntan, nere i ravinen och på andra sidan.
  const FARG = ['#ffffff', '#e2f4ea', '#c9e6e4', '#b4d9d6'].map((f) => new THREE.Color(f)), kronor: Plats[] = [], langtUt: Plats[] = [], krona = (till: Plats[], x: number, y: number, z: number, r: number, n: number) => till.push({ x, y, z, s: r, vrid: slump(n, 5) * 6, hojd: 0.72 + slump(n, 6) * 0.2, farg: FARG[n % 4], vaken: 0 });
  let n = 0;
  // En krona på varje stam, och skogen fortsätter långt ut åt sidorna.
  for (const { z, krona: q } of STAMMARNA) if (q) krona(kronor, q.x, q.y, z, q.r, n++);
  for (const [z0, z1] of [[-284, -329], [-408, SLUT + 6]]) for (let z = z0; z > z1; z -= 7.5) for (const s of [-1, 1]) for (let rad = 0; rad < 8; rad++) { const k = n++; krona(langtUt, s * (33 + rad * 9.5 + slump(k, 1) * 5), 11 + slump(k, 2) * 3, z - slump(k, 3) * 6, 5.4 + slump(k, 4) * 2.2, k); }
  const nere: Plats[] = [];
  for (let i = 0; i < 190; i++) {
    const k = n++, x = (slump(k, 1) - 0.5) * 2 * 100, z = -338 - slump(k, 2) * 60, d = Math.abs(z - floden(x));
    if (d > 9.5) nere.push({ x, y: -10.5 + Math.min(7, (d - 9) * 0.36) + slump(k, 3) * 2.4, z, s: 3.8 + slump(k, 4) * 2.8, vrid: k, hojd: 0.72 + slump(k, 6) * 0.2, farg: FARG[k % 4], vaken: 0 });
  }
  // Stammen vid havet står för sig själv på banan.
  for (const q of vy.v.bana.runda) if (q.typ === 'bok' && q.z < -405) krona(kronor, q.x + 0.4, 12.6, q.z, 3.3, n++);
  const platsen = kronor.map(({ x, z }) => [x, z]);
  /** Vinddraget från vingarna trycker undan kronorna när hon lyfter och landar. */
  const blas = (x: number, z: number, styrka: number) => kronor.forEach((q, i) => {
    const [kx, kz] = platsen[i], dx = kx - x, dz = kz - z, d = Math.hypot(dx, dz) || 1, k = (styrka * mjukt(Math.max(0, Math.min(1, (26 - d) / 10))) * (0.5 + 0.28 * Math.sin(vingar.fas - d * 0.2))) / d;
    q.x = kx + dx * k;
    q.z = kz + dz * k;
  });

  const hur = { material: lovverket, linje: jamnkontur(0.0032) }, kron = new Klunga(vy, tofskrona(3, 5), kronor, 0, hur), sidor = new Klunga(vy, tofskrona(5, 2, 9), langtUt, 0, hur), dal = new Klunga(vy, tofskrona(8, 4), nere, 0, hur);
  // Samma kronor med färre kanter, till det som är långt bort.
  const kronLangt = new Klunga(vy, tofskrona(3, 2), kronor, 0, hur), dalLangt = new Klunga(vy, tofskrona(8, 2), nere, 0, hur);

  // Svampar på hyllorna, två och två, som lyktor längs klipporna.
  const skenen: Kalla[] = [], lysande: Plats[] = [], hyllan = (x: number, z: number, y: number, s: number, k: number) => { lysande.push({ x, y, z, s, vrid: k, luta: 0.12, vaken: 1 }); if (k % 2 < 1) skenen.push(ljus.ny({ x, y: y + s * 0.7, z, r: 0, gloria: 2.6 * s, farg: '#4ff0dc' })); };
  for (let i = 0; i < 46; i++) {
    const fram = i % 2, x = (slump(i, 31) - 0.5) * 84, y = -1.4 - slump(i, 32) * 10, z = fram ? -405 - kant(vy.v.bana, -405, x) + 1.1 + (y / BOTTEN) ** 1.4 * 6 : -331 - kant(vy.v.bana, -331, x) - 1.1 - (y / BOTTEN) ** 1.4 * 5.5;
    hyllan(x, z, y, 0.9 + slump(i, 33) * 1.1, i);
  }
  const hylla = new Klunga(vy, svampform(0.62, { langd: 0.5, varv: 14, prickar: 3, enkel: true }), lysande, 0.03);

  vy.uppdatera.push(() => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, u = iSkogen(vy.v).uggla, uppe = dimlatt(u) > 0;
    // Djupet syns först när dimman lättar.
    grupp.visible = uppe || z < -400;
    for (const k of [kron, kronLangt, sidor, dal, dalLangt, hylla]) k.g.visible = false;
    blas(u.x, u.z, vingar.slag * (u.lage === 'hemma' ? Math.max(0, 1 - u.t / 3) : 1));
    // Skenen tänds med svamparna. Annars sticker de upp som halvmånar över kanten när man går i skogen.
    for (const k of skenen) k.styrka = u.lage === 'flyger' ? 0.75 * Math.max(0, Math.min(1, (u.t - 2) / 1.5)) : 0;
  });
  /** Kronorna och svamparna på hyllorna. Ritas när kameran står på sin plats, så att bara det som syns kostar något. */
  return (kam: THREE.Camera) => {
    const z = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, u = iSkogen(vy.v).uggla, vaknar = iSkogen(vy.v).trad.fas === 'vaknar', uppe = vaknar || dimlatt(u) > 0, bak = vaknar ? 84 : bakom(u);
    kam.updateMatrixWorld();
    // På slutet av flygturen är hon så lågt att skogen längst bort göms av den som är närmare.
    const langt = 130 - 45 * mjukt(Math.max(0, Math.min(1, u.lage === 'flyger' ? (u.t - 11) / 4 : 1)));
    const { x: kx, y: ky, z: kz } = kam.position, nara = (q: Plats) => (q.x - kx) ** 2 + (q.y - ky) ** 2 + (q.z - kz) ** 2 < 28 ** 2, borta = (q: Plats) => !nara(q);
    if (uppe || z < -245) for (const [k, bara] of [[kron, nara], [kronLangt, borta]] as const) k.rita(z, {}, vaknar ? 44 : uppe ? langt : z < -268 ? 66 : 46, uppe ? bak : 16, kam, bara);
    if (uppe || z < -395) sidor.rita(z, {}, vaknar ? 44 : uppe ? langt : 46, uppe ? bak : 30, kam);
    if (uppe && !vaknar) dal.rita(z, {}, 130, 110, kam, nara), dalLangt.rita(z, {}, 130, 110, kam, borta), hylla.rita(z, {}, 130, 90, kam);
  };
}
