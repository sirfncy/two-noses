import * as THREE from 'three';
import { INST } from '../../installningar';
import { OKEN, PYRAMID } from '../../varldar/oknen';
import { boll, brada, BRUS, cyl, farga, ihop, kantad, ogat, pa, ring, ror, slump, svarv, tiden } from '../former';
import { glans } from '../kontor/guldbandet';
import { Samling } from '../kontor/samling';
import { Ring } from '../ringar';
import { blanda, darr, fjader, klam, knappover, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, STEN, varmt } from './farg';
import { P, sten, type G, type V3 } from './form';
import { Korn, Stralar } from './korn';
import { glasvagg, VAGGX } from './pyramiden';
import { GULDSNITT, skarm } from './stilla';
import { block, lys, portram } from './tempel';

/**
 * Timglaset: ett hjul av guld, lika högt som ett hus, med två kammare bredvid varandra. Den stora drar i repet så att luckan ovanför den lilla öppnas och sanden lyfter henne.
 * Den lilla skäller på gonggongen, och då öppnas luckan hos den stora. Allt som hänger ihop har ett rep eller en tråd mellan sig som syns.
 * Sanden står alltid vågrätt, även när hjulet snurrar runt den.
 */
const { sin, cos, sqrt, abs } = Math, D = OKEN.glas, N = INST.oken.glas, G0 = PYRAMID.golv, [CY, CZ] = [D.y, D.z], RI = 10.9;
/** Platserna i hjulets egna mått: trattarna, hålen man hoppar in genom och repet. */
const TRATT: V3[] = [[-2.0, 8.3, 0], [5.4, 6.7, 0]], HAL: [number, number][] = [[-2.6, -8.3], [2.6, -8.3]], REP = 0.78;

/** Ett märke som måste ligga framför glaset men hör till något längre in. Det läggs på linjen från kameran dit, annars syns det bredvid, för kameran står långt åt sidan. */
function framfor(g: THREE.Object3D, x: number, y: number, z: number, fram: number) {
  const bort = ogat.z - z, k = bort > 5 ? (fram - z) / bort : 0;
  g.position.set(x + (ogat.x - x) * k, y + (ogat.y - y) * k, fram);
}

// ---------- Sanden och glaset ----------
const sandu = { tid: tiden, niva: { value: new THREE.Vector2(D.start, D.start) }, hog: { value: new THREE.Vector2() }, rorlig: { value: new THREE.Vector2() }, fram: { value: 0.92 } };
const SAND = new THREE.ShaderMaterial({
  uniforms: sandu, side: THREE.DoubleSide,
  vertexShader: `${BRUS}uniform vec2 niva,hog;uniform float fram;attribute vec3 q;varying vec3 vP;varying float vT,vS,vY;
void main(){float s=q.z,n=s<.5?niva.x:niva.y,sida=s<.5?-1.:1.,d=n-${CY.toFixed(1)},w=sqrt(max(.2,${(RI * RI).toFixed(2)}-d*d)),x=sida*q.x*w,hx=s<.5?${TRATT[0][0].toFixed(1)}:${TRATT[1][0].toFixed(1)},hh=s<.5?hog.x:hog.y;
float yt=n+hh*exp(-(x-hx)*(x-hx)*.9)+(n3(vec3(x*.8,floor(n*.5),s*7.))-.5)*.14*(1.-hh),yb=${CY.toFixed(1)}-sqrt(max(0.,${(RI * RI).toFixed(2)}-x*x));
vP=vec3(x,q.y>.5&&q.y<1.5?min(yb,yt):yt,q.y>1.5?-.92:fram);vT=yt;vS=s;vY=q.y>1.5?1.:0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(vP.x,vP.y-${CY.toFixed(1)},vP.z,1.);}`,
  fragmentShader: `${BRUS}uniform float tid;uniform vec2 rorlig;varying vec3 vP;varying float vT,vS,vY;
void main(){float ro=vS<.5?rorlig.x:rorlig.y,ovan=smoothstep(.0,.02,vT-vP.y);
float st=n3(vec3(vP.x*.42,vP.y*2.1+n3(vec3(vP.x*.4,vP.y*.5,3.))*2.4,1.)),fl=n3(vec3(vP.x*1.7,vP.y*1.5+tid*3.6,2.)),ko=n3(vec3(vP.xy*13.,1.));
vec3 c=mix(vec3(.84,.47,.15),vec3(1.,.75,.33),st*.72+ko*.28);c=mix(c,mix(vec3(.9,.55,.2),vec3(1.,.86,.5),fl),ro*smoothstep(3.4,0.,vT-vP.y)*.7);
c*=mix(.66,1.04,smoothstep(8.,.4,vT-vP.y));c=mix(c,vec3(1.,.92,.64),smoothstep(.2,.05,vT-vP.y)*.8);
vec3 o=mix(vec3(.95,.68,.3),vec3(1.,.9,.6),n3(vec3(vP.x*1.6,vP.z*3.,1.))*.7+ko*.3);c=mix(o,c,ovan);
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
});
function sandkropp(): THREE.Mesh {
  const g = new THREE.BufferGeometry(), q: number[] = [], ix: number[] = [], n = 44;
  for (const s of [0, 1]) {
    const bas = q.length / 3;
    for (let i = 0; i <= n; i++) for (const k of [0, 1, 2]) q.push(i / n, k, s);
    for (let i = 0; i < n; i++) { const a = bas + i * 3, b = a + 3; ix.push(a, a + 1, b, b, a + 1, b + 1, a, b, a + 2, a + 2, b, b + 2); }
  }
  g.setAttribute('q', new THREE.Float32BufferAttribute(q, 3)).setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(q.length), 3)).setIndex(ix);
  const m = new THREE.Mesh(g, SAND);
  m.frustumCulled = false;
  return m;
}
const glasu = { stangt: { value: 0 }, tid: tiden };
/** Glaset längst fram: nästan osynligt, med ljus kant och två sneda blänk. Hålen att hoppa in genom är öppna tills båda är inne. */
const GLASET = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: glasu, vertexShader: 'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `${BRUS}uniform float stangt;varying vec2 vP;void main(){float r=length(vP),b=dot(vP,vec2(.78,.62))+(n3(vec3(vP*.5,1.))-.5)*.5;
float hal=min(length(vP-vec2(${HAL[0].join()})),length(vP-vec2(${HAL[1].join()})));if(stangt<.5&&hal<1.4)discard;
float a=smoothstep(7.4,10.9,r)*.2+.035;a+=(smoothstep(-6.9,-6.7,b)*smoothstep(-5.1,-5.3,b)+smoothstep(-4.7,-4.6,b)*smoothstep(-4.1,-4.2,b)+smoothstep(5.8,6.,b)*smoothstep(6.9,6.7,b))*.13*smoothstep(10.6,8.6,r);
gl_FragColor=vec4(.86,.97,1.,a);
#include <colorspace_fragment>
}`,
});
/** Väggen bakom sanden: blågrön kväll med stjärnor av guld, som hör till hjulet och snurrar med det. */
const baku = { oppen: { value: 0 } };
// Bakom den lillas avsatser är väggen ljus som gryningen, så att den syns tydligt där.
const BAK = varmt('okenglasbak', `
float ho=length(vQ.xy-vec2(0.,7.3));if(ho<oppen)discard;
vec2 b=vQ.xy;float r=length(b),br=n3(vec3(b*.45,1.))*.65+n3(vec3(b*1.7,4.))*.35;vec3 g=mix(vec3(.05,.2,.28),vec3(.16,.44,.47),br*.7+.35*(1.-r/11.));
vec2 ce=floor(b/1.45),fr=fract(b/1.45)-.5-(vec2(h3(vec3(ce,1.)),h3(vec3(ce,2.)))-.5)*.62;float va=atan(fr.y,fr.x),sr=length(fr)*(1.+.42*cos(va*5.+h3(vec3(ce,3.))*6.));
if(h3(vec3(ce,5.))>.5)g=mix(g,vec3(1.,.74,.25),(1.-smoothstep(.055,.075,sr))*.85);
float ri=abs(r-10.05);g=mix(g,vec3(.95,.62,.16),(1.-smoothstep(.05,.08,ri))*.9);g=mix(g,vec3(.12,.18,.45),smoothstep(10.15,10.2,r));
g=mix(g,vec3(.5,.74,.74)*(.88+.2*br),smoothstep(-6.2,-7.6,b.x+(br-.5)*1.1-.012*b.y*b.y)*.92);
g=mix(g,vec3(1.,.72,.2),(1.-smoothstep(oppen+.22,oppen+.26,ho))*step(.05,oppen));
diffuseColor.rgb=g;glod=g*.42;`, { huvud: 'uniform float oppen;', uniformer: baku });

// ---------- Hjulet ----------
/** Den som trattens sand rinner ur. */
const tratten = (f: string): G[] => [
  kantad(svarv([[0.3, -1.02], [0.44, -0.98], [0.44, -0.72], [0.62, -0.5], [1.34, 0.42], [1.5, 0.52], [1.5, 0.8], [1.36, 0.8], [1.3, 0.55], [0.7, 0.86], [0.01, 1.0]], (x, y) => (y > 0.5 && x < 1.32 ? '#f2b54a' : y > 0.4 ? F.guldljus : y > -0.45 ? (y > 0.05 && y < 0.3 ? f : F.guld) : F.guldmork), 26)),
  kantad(pa(ring(1.0, 0.055, f, P * 2, [6, 30]), 0, -0.02, 0, [P / 2, 0, 0]), 0.5),
];
/** En gonggong i en bygel: `f` är färgen på den som slår på den. */
const gonggong = (f: string): G[] => [kantad(pa(farga(new THREE.CylinderGeometry(0.54, 0.54, 0.09, 28).rotateX(P / 2), F.guld), 0, 0, 0)), kantad(pa(ring(0.5, 0.07, F.guldmork, P * 2, [8, 28]), 0, 0, 0.02), 0.6), kantad(pa(cyl(0.2, 0.2, 0.06, f, 18), 0, 0, 0.07, [P / 2, 0, 0]), 0.5), kantad(pa(ring(0.33, 0.03, F.guldljus, P * 2, [6, 24]), 0, 0, 0.05), 0.3), ...[-1, 1].map((k) => kantad(ror([[k * 0.3, 0.44, 0], [k * 0.3, 0.72, 0]], 0.03, F.guldmork, 4, 5), 0.5))];

export function timglaset({ vy, o, liten, stor, fast }: Scen): Del {
  const Q = o.glas, H = vy.v.hundar, hjul = new THREE.Group(), s = new Samling(0.055), nr = [liten, stor] as const, FARG = ['#2f8fe0', '#f2a91e'];
  // ---------- Väggen bakom, med dörren in till kammaren ----------
  const WZ = CZ - 1.9, WH = 21, vagg: G[] = [];
  for (const k of [-1, 1]) vagg.push(pa(block(VAGGX - 4.5, WH, 1.1), k * (4.5 + (VAGGX - 4.5) / 2), G0, WZ));
  vagg.push(pa(block(9.02, WH - 7, 1.1), 0, G0 + 7, WZ), ...portram(8.9, 7, 1.2).map((g) => pa(g, 0, G0, WZ)));
  skarm(vy, WZ, 4, vagg, 0.05, glasvagg, false);
  // Rännan som hjulet står i, och i sidan springan som det rullar ut genom.
  fast.guld.lagg(ihop([kantad(pa(farga(brada(28.6, 0.05, 0.2, '#fff'), F.guld), 0, 0.01, 1.2), 0.4), kantad(pa(farga(brada(28.6, 0.05, 0.2, '#fff'), F.guld), 0, 0.01, -1.12), 0.4), kantad(pa(farga(brada(28.6, 0.02, 2.2, '#fff'), '#3a2440'), 0, 0.0, 0.04), 0), kantad(pa(farga(brada(0.06, 13.8, 2.7, '#fff'), '#150d26'), VAGGX - 0.02, 6.9, 0), 0), ...[-1, 1].flatMap((k) => [kantad(pa(farga(brada(0.34, 14, 0.42, '#fff'), F.lapis), VAGGX - 0.1, 7, k * 1.5)), kantad(pa(farga(brada(0.38, 14, 0.12, '#fff'), F.guld), VAGGX - 0.12, 7, k * 1.26), 0.5)])]), 0, G0, CZ);
  const stod = s.lagg(vy, [-1, 1].flatMap((k) => [kantad(pa(sten(3.4, 1.1, 2.7, 4 + k, [STEN.ljus, STEN.mellan], 0.16), k * 8.3, 0, 0)), kantad(pa(farga(brada(3.5, 0.2, 2.8, '#fff'), F.lapis), k * 8.3, 0.55, 0), 0.5), kantad(pa(sten(1.7, 1.9, 2.6, 7 + k, [STEN.ljus, STEN.mellan], 0.16), k * 9.2, 0, 0))]), 0, G0, CZ);

  // ---------- Hjulet ----------
  const falg = farga(new THREE.LatheGeometry([[RI, -1], [11.45, -1], [11.7, -0.7], [11.7, 0.7], [11.45, 1], [RI, 1], [RI, -1]].map(([x, y]) => new THREE.Vector2(x, y)), 76).rotateX(P / 2), (x, y, z) => (Math.hypot(x, y) > 11.6 ? F.guldmork : abs(z) > 0.95 ? F.guld : F.guldmork));
  const ramen: G[] = [kantad(falg, 1.3), kantad(pa(ring(11.18, 0.1, F.lapis, P * 2, [6, 90]), 0, 0, 1.0), 0.5), ...Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * P * 2; return kantad(pa(farga(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 12).rotateX(P / 2), i % 2 ? F.korall : F.turkos), sin(a) * 11.18, cos(a) * 11.18, 1.02), 0.6); })];
  hjul.add(s.sak(ramen));
  // Allt det andra sitter i bakväggen och dras in i den när hjulet snurrar, så att det bara är hundarna och sanden kvar.
  const inredning = new THREE.Group(), hel: G[] = [];
  hjul.add(inredning);
  // Väggen i mitten, med en liten sol i navet.
  hel.push(kantad(pa(farga(brada(0.5, RI * 2, 1.86, '#fff'), F.guld), 0, 0, 0)), kantad(pa(farga(brada(0.24, RI * 2 - 0.4, 0.06, '#fff'), F.lapis), 0, 0, 0.95), 0.3), kantad(pa(farga(new THREE.CylinderGeometry(0.62, 0.62, 0.3, 26).rotateX(P / 2), F.guld), 0, 0, 0.98)), kantad(pa(ring(0.44, 0.05, F.guldljus, P * 2, [6, 26]), 0, 0, 1.14), 0.4), ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * P * 2; return kantad(pa(farga(new THREE.ConeGeometry(0.12, 0.36, 5), F.guldljus), sin(a) * 0.82, cos(a) * 0.82, 0.98, [0, 0, -a], [1, 1, 0.6]), 0.6); }));
  // Trattarna sitter fast i hjulet med två stag var.
  TRATT.forEach(([x, y], n) => hel.push(...tratten(n ? F.lapisljus : F.korall).map((g) => pa(g, x, y, 0)), ...[-1, 1].map((k) => { const ax = x + k * 1.2, h = sqrt(RI * RI - ax * ax); return kantad(ror([[ax, y + 0.6, 0], [ax, h, 0]], 0.09, F.guldmork, 6, 7)); })));
  // Avsatserna på den lillas sida, var och en med sin gonggong. En blå tråd går från gonggongarna, längs hjulet och över till luckan hos den stora.
  const GZ = -0.42, avsats = D.vaningar.map((y, n) => { const [a, b] = Q.avsats(n); return { y: y - CY, a, b, gx: a + 0.9, gy: y - CY + 1.5 }; });
  const kant = (y: number, r = 10.62): V3 => [-sqrt(r * r - y * y), y, 0.5];
  avsats.forEach(({ y, a, b, gx, gy }) => hel.push(kantad(pa(farga(brada(b - a + 0.5, 0.24, 1.66, '#fff'), '#f0dcb8'), (a + b) / 2 - 0.25, y - 0.13, 0)), kantad(pa(farga(brada(b - a + 0.5, 0.13, 1.72, '#fff'), F.guld), (a + b) / 2 - 0.25, y - 0.13, 0), 0.4), kantad(ror([kant(gy + 0.62), [gx - 0.55, gy + 0.62, 0.1], [gx + 0.3, gy + 0.6, GZ]], 0.05, F.guldmork, 12, 7), 0.8)));
  const TRAD: V3[] = [];
  { const v0 = Math.atan2(avsats[0].gy + 0.62, -sqrt(10.62 ** 2 - (avsats[0].gy + 0.62) ** 2)), v1 = 0.92, a0 = v0 < 0 ? v0 + P * 2 : v0; for (let i = 0; i <= 40; i++) { const a = a0 + (v1 - a0) * (i / 40); TRAD.push([cos(a) * 10.62, sin(a) * 10.62, 0.5]); } TRAD.push([TRATT[1][0] + 0.6, TRATT[1][1] + 0.9, 0.7], [TRATT[1][0] + 0.55, TRATT[1][1] - 0.7, 0.5]); }
  hel.push(kantad(ror(TRAD, 0.045, F.lapisljus, 90, 6), 0.7));
  // Den stora drar i ett rep som går upp över trissan och bort till luckan hos den lilla.
  hel.push(kantad(ror([[REP - 0.55, 10.1, 0.35], [-0.6, 9.95, 0.35], [TRATT[0][0] + 0.62, TRATT[0][1] + 1.0, 0.6], [TRATT[0][0] + 0.56, TRATT[0][1] - 0.75, 0.5]], 0.05, '#e6b65c', 24, 6), 0.7));
  inredning.add(s.sak(hel));
  const trissa = s.sak([kantad(pa(farga(new THREE.CylinderGeometry(0.42, 0.42, 0.2, 18).rotateX(P / 2), F.guld), 0, 0, 0)), kantad(pa(ring(0.42, 0.07, F.korall, P * 2, [7, 22]), 0, 0, 0), 0.6), ...[0, 1, 2].map((i) => kantad(pa(cyl(0.07, 0.07, 0.26, F.guldmork, 8), sin(i * 2.09) * 0.22, cos(i * 2.09) * 0.22, 0, [P / 2, 0, 0]), 0.5))]);
  trissa.position.set(REP - 0.42, 9.9, 0.35);
  const repet = s.sak([kantad(ror([[REP, 9.9, 0.35], [REP, -10.6, 0.35]], 0.06, '#e6b65c', 6, 7), 0.8), ...Array.from({ length: 16 }, (_, i) => kantad(pa(boll(0.15, '#f2a91e', 10), REP, 8.2 - i * 1.15, 0.35), 0.7))]);
  inredning.add(trissa, repet);
  const luckor = TRATT.map(([x, y], n) => { const g = new THREE.Group(); g.add(s.sak([kantad(pa(farga(new THREE.CylinderGeometry(0.46, 0.46, 0.09, 20), F.guld), 0.46, 0, 0)), kantad(pa(ring(0.44, 0.05, FARG[1 - n], P * 2, [6, 22]), 0.46, 0, 0, [P / 2, 0, 0]), 0.5)])); g.position.set(x - 0.46, y - 1.08, 0); inredning.add(g); return g; });
  const gongar = avsats.map(({ gx, gy }) => { const g = new THREE.Group(), i = s.sak(gonggong('#2f8fe0')); i.position.y = -0.72; g.add(i); g.position.set(gx, gy + 0.6, GZ); g.scale.setScalar(0.83); inredning.add(g); return g; });
  // Handtagen högst upp: ett blått och ett gult, i var sin kedja.
  const handtag = D.handtag.map(([x, y], n) => { const g = new THREE.Group(), l = sqrt(RI * RI - x * x) - (y - CY); g.add(s.sak([kantad(ror([[0, 0, 0], [0, -l + 0.42, 0]], 0.045, F.guldmork, 5, 6), 0.7), ...Array.from({ length: 5 }, (_, i) => kantad(pa(boll(0.09, F.guld, 8), 0, -0.5 - i * (l / 6), 0), 0.6)), kantad(pa(ring(0.42, 0.1, FARG[n], P * 2, [9, 26]), 0, -l, 0)), kantad(pa(boll(0.13, F.guldljus, 9), 0, -l + 0.44, 0), 0.6)])); g.position.set(x, y - CY + l, 0.25); inredning.add(g); return g; });
  // Dörrarna i glaset, som slår igen när båda är inne.
  const dorrar = HAL.map(([x, y], n) => {
    const g = new THREE.Group(), k = n ? 1 : -1;
    const karm = (() => { const r = s.sak([kantad(ring(1.48, 0.1, FARG[n], P * 2, [8, 40])), kantad(pa(ring(1.66, 0.07, F.guld, P * 2, [7, 40]), 0, 0, 0), 0.6)]); r.position.set(x, y, 0.98); return r; })();
    g.add(s.sak([kantad(pa(ring(1.36, 0.06, F.guld, P * 2, [7, 34]), -k * 1.44, 0, 0), 0.6), ...[0, 1, 2].map((i) => kantad(pa(farga(brada(0.05, 2.66, 0.05, '#fff'), F.guld), -k * 1.44, 0, 0, [0, 0, (i / 3) * P + P / 6]), 0.4)), kantad(pa(cyl(0.17, 0.17, 0.09, FARG[n], 16), -k * 1.44, 0, 0.03, [P / 2, 0, 0]), 0.5)]));
    g.position.set(x + k * 1.44, y, 1.02);
    hjul.add(g, karm);
    return { g, k, karm };
  });
  s.bygg(vy, CZ, 6, GULDSNITT);
  const bak = new THREE.Mesh(farga(new THREE.CircleGeometry(RI + 0.05, 60), '#ffffff'), BAK), sand = sandkropp(), glas = new THREE.Mesh(new THREE.CircleGeometry(RI, 60), GLASET), sandvag = new THREE.Group();
  bak.position.z = -0.95;
  bak.receiveShadow = true;
  hjul.add(bak);
  sandvag.add(sand, glas);
  glas.position.z = 0.97;
  glas.renderOrder = 4;
  vy.rot.add(hjul, sandvag);
  // Sprickorna där glaset läcker, och sanden som rinner ur dem.
  const SPRICKOR: V3[] = [[-5.6, -5.0, 0.4], [-3.4, -3.3, 1.2], [-7.4, -1.6, 2.3], [-4.6, 0.6, 3.1]], sprickor = new THREE.Mesh(ihop(SPRICKOR.flatMap(([x, y, fro]) => {
    // En spricka: några streck som bryter av och delar sig, olika långa åt olika håll.
    const ut: G[] = [], streck = (x0: number, y0: number, a: number, l: number, b: number) => { ut.push(pa(farga(new THREE.PlaneGeometry(b, l + b), '#ffffff'), x0 + sin(a) * l * 0.5, y0 + cos(a) * l * 0.5, 1.0, [0, 0, -a])); return [x0 + sin(a) * l, y0 + cos(a) * l] as const; };
    for (let i = 0; i < 6; i++) { const q = fro * 13 + i * 3.1, a = (i / 6) * P * 2 + (slump(q, 1) - 0.5) * 1.1, l = 0.22 + slump(q, 2) * 0.5, [x1, y1] = streck(x, y, a, l, 0.045), a2 = a + (slump(q, 3) - 0.5) * 1.5; streck(x1, y1, a2, l * (0.5 + slump(q, 4) * 0.9), 0.03); if (i % 2) streck(x1, y1, a - Math.sign(a2 - a) * 0.8, l * 0.5, 0.024); }
    return ut;
  })), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false }));
  sprickor.visible = false;
  hjul.add(sprickor);
  const strale = new Stralar(2 + SPRICKOR.length), korn = new Korn(70, false), puls = glans('#8fd0ff', 0.7, 0.9);
  vy.rot.add(strale.g, korn.g, puls);
  // ---------- Så här gör man ----------
  const upp = (r: number, vem: 'skall' | 'klibb' | 'alla', hur: 'klick' | 'hall') => { const q = new Ring(r, vem, hur), g = new THREE.Group(); q.g.rotation.x = P / 2; g.add(q.g); g.rotation.x = -0.12; vy.rot.add(g); return { q, g }; };
  const gongring = upp(0.72, 'skall', 'klick'), repring = upp(0.74, 'klibb', 'hall'), handringar = [upp(0.8, 'skall', 'klick'), upp(0.8, 'klibb', 'klick')], inringar = [upp(1.62, 'skall', 'klick'), upp(1.62, 'klibb', 'klick')];
  const platser = D.in.map(([x, y, z], n) => new Tassplats(vy, n ? 'klibb' : 'skall', x, y + 0.03, z, null)), knappar = D.in.map(([x], n) => knappover(vy, n ? 'klibb' : 'skall', x * 0.82, 13.9, CZ + 1.6, 0.66)), knappinne = [knappover(vy, 'skall', 0, 0, 0, 0.42), knappover(vy, 'klibb', 0, 0, 0, 0.42)];
  const avsatsplats = new Tassplats(vy, 'skall', 0, 0, CZ + 0.1, null, 0.9, 1.0);
  vy.grepp.set('luckan', () => ({ p: [REP, H[stor].y + 0.95, CZ + 0.35], r: 0.07, ut: 0.4 }));

  let runtid = 0, instang = 0, drag = 0, gongslag = 9, slagen = 0, dorr = Q.lage === 'ute' ? 0 : 1, dorrsedan = 9, vipp = 0, lutning = 0, visad = [D.start, D.start], pulsen = 9;
  const tratthal = (n: number): [number, number] => [TRATT[n][0], CY + TRATT[n][1] - 1.1];
  return {
    rita(_b, t, dt) {
      const syns = nara(vy, CZ + 12, CZ - 12, 34, 24) && Q.rullat < 34;
      for (const g of [hjul, sandvag, strale.g, korn.g, stod]) g.visible = syns;
      puls.visible = false;
      if (!syns) { for (const r of [gongring, repring, ...handringar, ...inringar]) r.g.visible = false; return; }
      gongslag += dt; dorrsedan += dt; pulsen += dt;
      const ute = Q.lage === 'ute', vander = Q.lage === 'vander' || Q.lage === 'haller', klart = Q.klart, ut = klart || Q.lage === 'haller', q0 = Q.inne[liten], q1 = Q.inne[stor], mz = (H[0].z + H[1].z) / 2;
      runtid = vander ? runtid + dt : 0;
      instang = vander || klart ? klam(instang + dt * 3.2) : 0;
      inredning.position.z = -2.25 * mjuk(instang, 0, 1);
      inredning.visible = instang < 1;
      baku.oppen.value = ut ? 3.1 * fjader(klam((klart ? Q.tid + 0.35 : Q.tid) / 0.45), 1.3) : 0;
      // ---------- Hjulet vrids och rullar iväg ----------
      vipp = mot(vipp, Q.vipp, 8, dt);
      hjul.position.set(Q.rullat, CY, CZ);
      hjul.rotation.z = -(Q.vrid % (P * 2)) - Q.rullat / 11.4 - vipp * 0.035 + (vander && runtid < 0.3 ? sin(runtid * 30) * 0.01 : 0) + (Q.lage === 'haller' ? darr(Q.tid, 22, 8) * 0.02 - 0.02 : 0);
      sandvag.position.set(Q.rullat, CY, CZ);
      stod.position.y = G0 - 2.2 * mjuk(Q.rullat, 0.05, 1.6);
      // ---------- Sanden ----------
      const botten = klart ? blanda(12.4, 8.8, mjuk(Q.tid, 0, 0.7)) : 12.4, kvar = vander ? 1 - mjuk(runtid, 0.15, 1.7) : klart ? 0 : 1, mal = vander || klart ? [blanda(botten, visad[0], kvar), blanda(botten, visad[1], kvar)] : [Q.niva[0], Q.niva[1]];
      if (!vander && !klart) visad = [Q.niva[0], Q.niva[1]];
      const jamn = (mal[0] + mal[1]) / 2, k = vander ? mjuk(runtid, 0.1, 0.7) : klart ? 1 : 0;
      sandu.niva.value.set(blanda(mal[0], jamn, k), blanda(mal[1], jamn, k));
      for (const n of [0, 1] as const) {
        const r = Q.rinner[n] ? 1 : 0, u = n ? 'y' : 'x';
        sandu.hog.value[u] = mot(sandu.hog.value[u], r * 0.42, 3, dt);
        sandu.rorlig.value[u] = mot(sandu.rorlig.value[u], vander ? 1 : r, 4, dt);
        const [x, y] = tratthal(n), niva = Q.niva[n];
        // Strålen smalnar i tre steg när gonggongens lucka snart stänger.
        const tid = n ? Q.gong : 9, b = r * (tid < 0.35 ? 0.4 : tid < 0.8 ? 0.7 : 1);
        strale.satt(n, x, y, niva + sandu.hog.value[u] * 0.9, CZ + 0.3, 0.34 * b, b > 0 ? 1 : 0);
      }
      lutning = mot(lutning, vander || (klart && Q.tid < 1) ? -0.78 * klam(Q.snurr / 1.4) + sin(t * 3.1) * 0.05 : 0, 2.4, dt);
      sandu.fram.value = mot(sandu.fram.value, vander || klart ? -0.55 : 0.92, vander ? 5 : 20, dt);
      sandvag.rotation.z = lutning;
      glas.rotation.z = -lutning;
      glasu.stangt.value = dorr > 0.9 ? 1 : 0;
      // Läckorna: från tredje våningen sjunker sanden hos den lilla när ingen fyller på.
      const lacker = !ute && !vander && !klart && Q.vaning >= D.lacker && !Q.uppe;
      sprickor.visible = Q.vaning >= D.lacker && !klart;
      if (vander) SPRICKOR.forEach((_q, i) => {
        // Hjulet bär upp sanden på vänster sida, och däruppe faller den fri som ett draperi.
        const x = -8.9 + i * 1.75, topp = CY + sqrt(Math.max(4, 96 - x * x)) * (0.75 - i * 0.16) + sin(t * 2.3 + i) * 0.5, a = -lutning, y = CY + (-(CY - jamn) - x * sin(a)) / cos(a);
        // Den slutar bakom högen, annars hänger den nederkanten fritt ovanför sluttningen.
        strale.satt(2 + i, x, topp, Math.max(9.4, y) - 1.9, CZ - 0.6, 1.25 - i * 0.12, mjuk(runtid, 0.5, 1.1) * (Q.lage === 'haller' ? 1 - Q.tid * 2.8 : 1), 1);
      });
      else SPRICKOR.forEach(([x, y], i) => { const pa_ = lacker && Q.niva[0] > y + CY + 0.2; strale.satt(2 + i, x, y + CY, G0, CZ + 1.16, 0.085, pa_ ? (Q.rinner[0] ? 0.5 : 1) : 0); });
      // ---------- Repet, luckorna, gonggongarna och handtagen ----------
      const haller = H[stor].fast === 'luckan';
      drag = mot(drag, haller ? 1 : 0, 9, dt);
      repet.position.y = -0.34 * drag;
      trissa.rotation.z = -1.1 * drag;
      luckor[0].rotation.z = -1.5 * drag;
      luckor[1].rotation.z = -1.5 * klam(Q.gong * 5) * (Q.gong < 0.8 && Q.gong > 0 ? 0.75 + 0.25 * sin(t * 16) : 1);
      gongar.forEach((g, i) => (g.rotation.x = i === slagen ? darr(gongslag, 15, 1.7) * 0.5 : 0));
      if (pulsen < 0.55) { const f = pulsen / 0.5, n = TRAD.length - 1, start = klam((avsats[slagen].gy - avsats[0].gy) / 22, 0, 0.6), i = klam(start + (1 - start) * f) * n, a = TRAD[Math.floor(i)], b = TRAD[Math.min(n, Math.floor(i) + 1)], w = i % 1; puls.visible = true; puls.position.set(blanda(a[0], b[0], w), CY + blanda(a[1], b[1], w), CZ + 0.8); }
      handtag.forEach((g, n) => { const h = Q.vidHandtag(H[nr[n]], nr[n]); g.rotation.z = sin(t * 1.3 + n) * 0.04 + hjul.rotation.z * -0.02; g.scale.y = mot(g.scale.y, h && Q.ihop.vantar === nr[n] ? 1.1 : 1, 12, dt); });
      const stang = !ute;
      dorr = mot(dorr, stang ? 1 : 0, 9, dt);
      // När de har slagit igen drar de ihop sig till ingenting. Kvar framför glaset skulle de stå mitt framför hundarna.
      const framme = stang ? 1 - mjuk(dorrsedan, 0.35, 0.75) : 1;
      dorrar.forEach(({ g, k: kk, karm }) => {
        g.rotation.y = kk * 2.1 * (1 - dorr) + (stang ? darr(dorrsedan, 24, 6) * 0.1 * kk : sin(t * 0.9) * 0.03);
        g.position.x = karm.position.x + kk * 1.44 * framme;
        for (const q of [g, karm]) (q.visible = framme > 0.01), q.scale.setScalar(Math.max(0.01, framme));
      });
      // ---------- Sanden som yr ----------
      for (let i = 0; i < 70; i++) {
        if (vander) {
          // Den bärs upp av hjulet och faller genom luften som ett regn.
          const f = (slump(i, 1) + t * (0.55 + slump(i, 2) * 0.4)) % 1, x = -9.6 + slump(i, 3) * 15, y0 = CY + sqrt(Math.max(1, 100 - x * x)) * (0.2 + slump(i, 5) * 0.8);
          korn.satt(i, x + f * 1.6, y0 - f * f * (y0 - 10), CZ + (slump(i, 6) - 0.5) * 1.4, 0.11 + slump(i, 7) * 0.1, i % 3 ? '#f2b54a' : '#ffdc8c', mjuk(runtid, 0.1, 0.5) * 0.95);
        } else if (klart && Q.tid < 1.5) {
          // Sanden forsar ut genom hålet tillsammans med hundarna.
          const f = klam((Q.tid - slump(i, 1) * 0.55) / 0.85), x = (slump(i, 3) - 0.5) * 4.6;
          korn.satt(i, x * (1 + f * 0.7), 9.3 + slump(i, 5) * 2.4 * (1 - f) + sin(f * P) * (0.6 + slump(i, 6)), CZ - 0.8 - f * (4 + slump(i, 2) * 5), 0.13 + slump(i, 7) * 0.1, i % 3 ? '#f2b54a' : '#ffdc8c', f > 0 && f < 1 ? 0.95 : 0);
        } else if (i < 24) {
          // Små stänk där strålen träffar ytan.
          const n = (i % 2) as 0 | 1, r = Q.rinner[n], f = (slump(i, 1) + t * 1.7) % 1, a = (slump(i, 4) - 0.5) * 2.4;
          korn.satt(i, TRATT[n][0] + a * f * 1.1, Q.niva[n] + 0.35 + f * 1.5 - f * f * 1.9, CZ + 0.4, 0.085 * (1 - f * 0.5), '#ffd98a', r ? 0.95 : 0);
        } else korn.satt(i, 0, -40, 0, 0.01, '#ffd98a', 0);
      }
      korn.klart();
      // Ljuset följer med dem uppåt.
      if (mz < -448 && mz > -464) lys(0, 0, Math.max(12, (H[0].y + H[1].y) / 2 + 2), CZ + 3.4, 1.05, 15);

      // ---------- Så här gör man ----------
      platser.forEach((p, n) => { const h = H[nr[n]], [x, , z] = D.in[n], nar = Math.hypot(h.x - x, h.z - z) < 1.7; p.rita(t, dt, ute && !Q.inne[nr[n]] && mz < -444, nar); });
      inringar.forEach(({ q, g }, n) => { g.visible = true; g.position.set(HAL[n][0], CY + HAL[n][1], CZ + 1.24); q.rita(t, dt, { visa: ute && !Q.inne[nr[n]] && mz < -444, nara: Q.vid(H[nr[n]], nr[n]) }); });
      knappar.forEach((p, n) => p.rita(t, dt, ute && Q.vid(H[nr[n]], nr[n]), true));
      const klattrar = Q.lage === 'klattrar' && !Q.uppe, av = avsats[Math.min(Q.vaning, avsats.length - 1)], uppe = !!q0 && klattrar && q0.y > av.y + CY - 0.25 && q0.x < av.b + 0.6, snart = !!q0 && klattrar && Q.niva[0] > av.y + CY - 1.25;
      gongring.g.visible = repring.g.visible = true;
      framfor(gongring.g, av.gx, av.gy + CY, CZ + GZ, CZ + 0.95);
      gongring.q.rita(t, dt, { visa: klattrar && !Q.gong && (uppe || snart), nara: uppe });
      framfor(repring.g, REP, (q1?.y ?? 12) + 1.25, CZ + 0.35, CZ + 0.98);
      repring.q.rita(t, dt, { visa: klattrar && !Q.gong && !uppe, nara: !!q1 && abs(q1.x) < N.rep, haller });
      avsatsplats.g.position.set((av.a + av.b) / 2 + 0.5, av.y + CY + 0.03, CZ + 0.25);
      avsatsplats.rita(t, dt, klattrar && snart && !uppe, false);
      handringar.forEach(({ q, g }, n) => { g.visible = true; framfor(g, D.handtag[n][0], D.handtag[n][1], CZ + 0.25, CZ + 0.95); q.rita(t, dt, { visa: Q.lage === 'klattrar' && Q.uppe, nara: Q.vidHandtag(H[nr[n]], nr[n]), haller: Q.ihop.vantar === nr[n] }); });
      knappinne.forEach((p, n) => { const h = H[nr[n]], hand = Q.lage === 'klattrar' && Q.uppe && Q.vidHandtag(h, nr[n]), slar = !n && uppe && !Q.gong; framfor(p.g, hand ? D.handtag[n][0] : av.gx, (hand ? D.handtag[n][1] : av.gy + CY) + 1.15, CZ + (hand ? 0.25 : GZ), CZ + 1.0); p.rita(t, dt, hand || slar, true); });
    },
    handelse(_v, h) {
      if (h.typ === 'oken:gong') { gongslag = pulsen = 0; slagen = h.nr ?? 0; vy.puff(h.x, h.y - 0.4, h.z + 0.5, '#ffe58a', 10, 3); }
      if (h.typ === 'oken:glasstangs') dorrsedan = 0;
      if (h.typ === 'oken:plopp') vy.puff(h.x, h.y, h.z + 0.4, '#ffd98a', 14, 3.6);
      if (h.typ === 'oken:begravd') vy.puff(h.x, h.y, h.z + 0.4, '#f2b54a', 9, 2.2);
      if (h.typ === 'oken:vaning') for (const x of [-4, 4]) vy.puff(x, h.y + 0.6, h.z + 0.5, '#ffe58a', 10, 3.6);
      if (h.typ === 'oken:uthalld') vy.puff(h.x, h.y + 0.3, h.z, '#ffd98a', 14, 3);
      if (h.typ === 'oken:vander') vy.puff(0, CY + 4, CZ + 1, '#ffe58a', 24, 6);
      if (h.typ === 'oken:halls') for (const x of [-2, 0, 2]) vy.puff(x, G0 + 1, CZ - 1.6, '#f2b54a', 12, 5);
    },
  };
}
