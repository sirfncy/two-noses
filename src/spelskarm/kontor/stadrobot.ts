import * as THREE from 'three';
import { INST } from '../../installningar';
import { HUNDAR } from '../../karaktarer';
import { vrid } from '../../regler/kontor/grund';
import { ROBOT, VAGEN, VAGGAR, type Robotlage } from '../../regler/kontor/roboten';
import { boll, cyl, dimma, farga, glsl, ihop, lada, malat, malatMaterial, pa, piller, prick, ring, slump, svarv, tiden } from '../former';
import { manga } from '../gardsdjur';
import { Visare } from '../pilar';
import { tassmarke } from '../ringar';
import { bubbelyta } from './bubbelvy';
import { darr, klam, knappover, mjuk, mot, nara, type Del, type Scen } from './del';
import { K, P, type G } from './form';
import { resSig } from './pose';
import { Samling } from './samling';

/** Den stora städroboten, storasyster till den lilla i trädgården: borstarna, ansiktet på skärmen, spåren den följer, skummet när den tvättar och stjärnorna när den blir yr. */
const { sin, cos, hypot } = Math, R = ROBOT.r, T = INST.kontor.robot;
const JORD = '#5a3d2b';

/** Ansiktet: två ögon och en liten mun på en mörk skärm. `min` är vilken min den har. */
const MINER = { sover: 0, ivrig: 1, lyssnar: 2, glad: 3, yr: 4, letar: 5 } as const;
const ansiktet = () => new THREE.ShaderMaterial({
  uniforms: { tid: tiden, uttryck: { value: 0 }, knip: { value: 1 }, blick: { value: new THREE.Vector2() }, df: dimma.farg, dn: dimma.nara, dl: dimma.langt },
  vertexShader: 'varying vec2 vP;varying float vD;void main(){vP=position.xy;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
  fragmentShader: `uniform float tid,uttryck,knip,dn,dl;uniform vec2 blick;uniform vec3 df;varying vec2 vP;varying float vD;
float ruta(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float oga(vec2 p){
  if(uttryck<.5)return ruta(p+vec2(0.,.05),vec2(.17,.024),.024);
  p.y/=max(knip,.08);
  if(uttryck<1.5)return max(ruta(p,vec2(.155,.155),.08),(p.y-.075-.42*p.x)/1.085);
  if(uttryck<2.5)return max(length(p)-.19,.055-length(p-vec2(.07,.08)));
  if(uttryck<3.5)return max(abs(length(p+vec2(0.,.1))-.165)-.042,-p.y-.05);
  if(uttryck<4.5){float r=length(p);return max(r-.2,abs(fract(r*8.-atan(p.y,p.x)/6.2832+tid*.9)-.5)/8.-.031);}
  return ruta(p-vec2(sin(tid*2.4)*.07,0.),vec2(.115,.15),.11);
}
float mun(vec2 p){
  if(uttryck<.5)return 9.;
  if(uttryck<1.5)return ruta(p,vec2(.07,.015),.015);
  if(uttryck<2.5)return abs(length(p)-.034)-.014;
  if(uttryck<3.5)return max(abs(length(p-vec2(0.,.06))-.1)-.018,p.y-.03);
  if(uttryck<4.5)return max(abs(p.y-sin(p.x*40.+tid*3.)*.02)-.015,abs(p.x)-.12);
  return ruta(p,vec2(.045,.015),.015);
}
void main(){
  if(ruta(vP,vec2(.83,.245),.13)>0.)discard;
  vec2 p=vP-blick*vec2(.1,.05);
  float d=min(oga(vec2(abs(p.x)-.4,p.y)),mun(p+vec2(0.,.09)));
  vec3 ljus=${glsl('#a6f3ff')},f=mix(${glsl('#241f33')},${glsl('#3a3350')},smoothstep(-.25,.3,vP.y+vP.x*.2));
  f=mix(f,ljus,1.-smoothstep(-.004,.012,d))+ljus*.3*exp(-max(d,0.)*17.);
  gl_FragColor=vec4(mix(f,df,smoothstep(dn,dl,vD)),1.);
  #include <colorspace_fragment>
}`,
});

/** Kroppen från sidan, i rätt storlek. Överst är den platt, för där får man stå. */
const kaross = (): G => ihop([
  svarv([[1.16, 0.09], [1.36, 0.11], [1.44, 0.2], [1.46, 0.42], [1.42, 0.6], [1.31, 0.77], [1.14, 0.89], [0.94, 0.945], [0, 0.95]], (_x, y) => (y < 0.16 ? '#77809a' : K.vit), 48),
  pa(ring(R - 0.05, 0.115, '#3f7fc4', P * 2, [8, 48]), 0, 0.33, 0, [P / 2, 0, 0]), pa(cyl(0.98, 0.98, 0.012, '#dfeaf5', 40), 0, 0.948, 0), pa(ring(0.98, 0.035, K.gul, P * 2, [6, 44]), 0, 0.948, 0, [P / 2, 0, 0]),
  // Skärmen i framkanten, borsten under den och två fönster på sidorna med vatten och skum i.
  pa(lada(1.86, 0.66, 0.5, '#2b2638', 0.22), 0, 0.64, 1.16, [-0.3, 0, 0]), pa(piller(0.13, 1.5, K.gul), 0, 0.12, 1.32, [0, 0, P / 2]),
  ...[-1, 1].flatMap((s) => [pa(lada(0.12, 0.34, 0.8, '#8fd3ee', 0.1), s * 1.405, 0.58, -0.05, [0, 0, s * 0.22]), ...[0, 1, 2].map((i) => prick(new THREE.Vector3(s * (1.45 - i * 0.012), 0.56 + i * 0.05, -0.25 + i * 0.2), new THREE.Vector3(s, 0.2, 0), 0.05 + 0.02 * (i % 2), K.vit))]),
  // Varningslampans fot, antennens fot och två skruvar som ser ut som öron.
  pa(cyl(0.2, 0.24, 0.12, '#2b2638', 18), -0.5, 0.94, -1.06), pa(cyl(0.11, 0.15, 0.1, '#8d94a8', 14), 0.52, 0.93, -1.06),
]);
/** En rund borste av gula strån. */
const borsten = (): G => ihop([pa(cyl(0.13, 0.15, 0.12, '#3f7fc4', 14), 0, 0.03, 0), ...Array.from({ length: 11 }, (_, i) => pa(piller(0.045, 0.27, i % 2 ? K.gul : '#ffde7a'), sin((i / 11) * P * 2) * 0.23, 0, cos((i / 11) * P * 2) * 0.23, [P / 2 - 0.12, (i / 11) * P * 2, 0]))]);
/** En stjärna med runda uddar, framifrån. */
const stjarnan = (): G => {
  const s = new THREE.Shape();
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * P * 2, r = 0.17 + 0.075 * cos(a * 5) + 0.018 * cos(a * 10); s[i ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r); }
  return farga(new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, -0.035), '#ffd84a').toNonIndexed();
};
/** Ett tassavtryck av jord, platt på golvet, med tårna framåt (+z), och ett par smulor. */
const avtryck = (): G => ihop([[0, -0.03, 0.125, 1.15], [-0.15, 0.1, 0.05, 0.9], [-0.055, 0.17, 0.056, 0.95], [0.055, 0.17, 0.056, 0.95], [0.15, 0.1, 0.05, 0.9], [0.24, -0.12, 0.026, 1], [-0.2, -0.2, 0.02, 1.3]].map(([x, z, r, s]) => pa(farga(new THREE.CircleGeometry(r, 12).rotateX(-P / 2), JORD), x, 0, z, [0, 0, 0], [s, 1, 1])));

export function stadroboten({ vy, k, liten, stor }: Scen): Del {
  const q = k.robot, H = vy.v.hundar, MITT = (VAGGAR[0].z + VAGGAR[2].z) / 2, LANGD = 52, bild_ = { z: MITT, d: LANGD };
  const lagg = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); vy.rot.add(g); vy.bitar.push({ g, ...bild_ }); return g; };

  // ---------- Roboten ----------
  const robot = new THREE.Group(), hel = new THREE.Group(), D = new Samling(0.05), kropp = D.sak(kaross(), 0.05);
  const borstar = [-1, 1].map((s) => { const b = D.sak(borsten(), 0.022); b.position.set(s * 0.88, 0.09, 0.98); return b; });
  const antenn = D.sak(ihop([pa(piller(0.04, 0.72, '#8d94a8'), 0, 0.4, 0), pa(boll(0.13, K.rod, 14), 0, 0.86, 0)]), 0.035), fyr = D.sak(ihop([svarv([[0.17, 0], [0.18, 0.08], [0.15, 0.2], [0.08, 0.27], [0, 0.29]], '#ff9a3c', 18), pa(boll(0.05, '#fff3c0', 8), 0.08, 0.15, 0.12)]), 0.03);
  antenn.position.set(0.52, 0.96, -1.06);
  fyr.position.set(-0.5, 0.99, -1.06);
  const min = ansiktet(), ansikte = new THREE.Mesh(new THREE.PlaneGeometry(1.68, 0.5), min);
  ansikte.position.set(0, 0.64, 1.16).add(new THREE.Vector3(0, sin(0.3) * 0.256, cos(0.3) * 0.256));
  ansikte.rotation.x = -0.3;
  hel.add(kropp, antenn, fyr, ansikte);
  robot.add(hel, ...borstar);
  lagg(robot);
  D.bygg(vy, MITT, LANGD);
  // Lampan på ryggen sveper runt över golvet medan den arbetar, lugnt som en fyr.
  const svep = new THREE.Mesh(new THREE.CircleGeometry(5.4, 40).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { v: { value: 0 }, s: { value: 0 } },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float v,s;varying vec2 vP;void main(){float r=length(vP),a=atan(vP.x,vP.y)-v,k=pow(max(0.,abs(cos(a))),14.)*smoothstep(1.2,1.9,r)*pow(max(0.,1.-r/5.4),1.3)*s*.5;if(k<.004)discard;gl_FragColor=vec4(${glsl('#ff9a3c')}*k,1.);
#include <colorspace_fragment>
}`,
  })), svepU = (svep.material as THREE.ShaderMaterial).uniforms;
  svep.renderOrder = 3;
  lagg(svep);

  // ---------- Stjärnorna, skummet och bubblorna ----------
  const star = manga(vy, stjarnan(), T.stjarnor, 0.028), stod = Array.from({ length: T.stjarnor }, () => 0);
  let stjarnvarv = 0;
  const SK = 18, skum = manga(vy, boll(1, '#fbfdff', 12), SK, 0.05), SB = 26, bubblor = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), bubbelyta, SB);
  for (const m of [star.m, star.k, skum.m, skum.k, bubblor]) m.frustumCulled = false;
  star.m.castShadow = skum.m.castShadow = false;
  const yra = lagg(star.m, star.k), tvatt = lagg(skum.m, skum.k), luften = lagg(bubblor);
  const sapa = Array.from({ length: SB }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, r: 0, liv: 0 }));
  let nastaBubbla = 0;
  const blasa = (x: number, y: number, z: number, kraft: number) => { const n = nastaBubbla++ % SB, a = slump(nastaBubbla, 3) * P * 2; Object.assign(sapa[n], { x: x + sin(a) * 0.8, y, z: z + cos(a) * 0.8, vx: sin(a) * kraft * (0.4 + slump(nastaBubbla, 4)), vy: 0.7 + slump(nastaBubbla, 5) * 1.3, vz: cos(a) * kraft * (0.4 + slump(nastaBubbla, 6)), r: 0.09 + slump(nastaBubbla, 7) ** 2 * 0.26, liv: 1.3 + slump(nastaBubbla, 8) * 1.4 }); };

  // ---------- Spåren på golvet och jorden på tassarna ----------
  const FLEST = T.flest + 8, jordfarg = malatMaterial('jordspar'), spar = new THREE.InstancedMesh(avtryck(), jordfarg, FLEST), tassar = new THREE.InstancedMesh(farga(new THREE.SphereGeometry(1, 12, 9), (x, y, z) => (sin(x * 9 + z * 7) * cos(y * 8) > 0.35 ? '#7a563c' : JORD)), malat, 8);
  spar.receiveShadow = true;
  spar.frustumCulled = tassar.frustumCulled = false;
  lagg(spar);
  lagg(tassar);
  /** Avtrycken som syns, även de som just sugs upp. */
  const syns = new Map<number, { x: number; z: number; v: number; s: number; i: 0 | 1; borta: number }>();
  const benen = [liten, stor].flatMap((i) => { const f = HUNDAR[i].figur; return [-1, 1].flatMap((s) => ([['framben', 0], ['bakben', 1]] as const).map(([namn, n]) => { const lem = f[namn], fast = lem[0][0], [[tx, ty, tz], , r] = lem[lem.length - 1]; return { i, nr: (s < 0 ? 0 : 2) + n, p: new THREE.Vector3((tx - fast[0]) * s, ty - fast[1], tz - fast[2]), r }; })); });

  // ---------- Vad man ska göra ----------
  const skallnu = knappover(vy, 'skall', 0, 0, 0, 0.8), pilar = [new Visare('skall'), new Visare('klibb')], ryggtassar = new THREE.Mesh(ihop([pa(tassmarke('skall', 1.25), -0.62, 0, 0.35), pa(tassmarke('klibb', 1.5), 0.5, 0, -0.1)]), malat);
  ryggtassar.position.y = 0.962;
  hel.add(ryggtassar);
  pilar.forEach((p) => vy.rot.add(p.g));

  const o = new THREE.Object3D(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), blink = { sedan: 9 }, gravt = [9, 9], rena = [9, 9];
  let forrLage: Robotlage = q.lage, sedanByt = 9, visar: keyof typeof MINER = 'sover', skumS = 0, sista = 0, ljus = 0, vagg = 0, dunk = 9, ryggS = 0;
  /** Vilken min den har just nu. */
  const minen = (): keyof typeof MINER => {
    if (q.lage === 'sover') return 'sover';
    if (q.lage === 'yr') return 'yr';
    if (q.lage === 'lyssnar') return 'lyssnar';
    if (q.lage === 'letar') return 'letar';
    if (q.snurrar > 0) return 'yr';
    return q.lage === 'foljer' || q.lage === 'knuffar' ? 'ivrig' : 'glad';
  };
  return {
    rita(bild, t, dt) {
      const har = nara(vy, -422, VAGGAR[2].z - 6, 26, 22);
      for (const g of [robot, svep, yra, tvatt, luften, spar, tassar]) g.visible = har;
      if (!har) return;
      if (q.lage !== forrLage) (forrLage = q.lage), (sedanByt = 0);
      sedanByt += dt;
      blink.sedan += dt;
      dunk += dt;
      // Kroppen: den gungar när den kör, reser sig när den lyssnar, darrar när den tar i och svajar när den är yr.
      const kor = klam(q.fart / 3), yr = q.lage === 'yr' ? mjuk(sedanByt, 0, 0.6) : 0, sover = q.lage === 'sover' ? 1 : 0, tar = q.lage === 'knuffar' ? 1 : 0, varv = q.snurrar > 0 ? (1 - mjuk(1 - q.snurrar / T.snurr)) * P * 2 : 0;
      robot.position.set(q.x, 0, q.z);
      // Snurren slutar med nosen mot den som den ska jaga nu.
      const nasta = q.vem < 0 ? null : H[q.vem as 0 | 1], anmot = q.snurrar > 0 && nasta ? vrid(q.vinkel, Math.atan2(nasta.x - q.x, nasta.z - q.z)) * mjuk(1 - q.snurrar / T.snurr) : 0;
      robot.rotation.y = q.vinkel + varv + anmot;
      hel.position.y = sin(t * 13) * 0.01 * kor + sin(t * 1.6) * 0.012 * sover + (q.lage === 'lyssnar' ? 0.05 * mjuk(sedanByt, 0, 0.12) : 0) - Math.abs(darr(dunk, 20, 6)) * 0.06;
      hel.rotation.set(0.05 * kor * (1 - tar) - 0.05 * tar + sin(t * 3.1) * 0.05 * yr - (q.lage === 'lyssnar' ? 0.07 : 0), 0, sin(t * 2.4) * 0.07 * yr + sin(t * 31) * 0.006 * tar + sin(t * 9) * 0.008 * kor);
      const snurr = sover ? 0 : q.lage === 'tvattar' ? 22 : q.lage === 'lyssnar' || yr ? 1.5 : 9;
      borstar.forEach((b, i) => (b.rotation.y += (i ? -1 : 1) * snurr * dt));
      // Antennen släpar efter, står rakt upp när den lyssnar och hänger när den sover.
      vagg = mot(vagg, -kor * 0.35 + sin(t * 7) * 0.05 * kor, 6, dt);
      antenn.rotation.set(vagg + (q.lage === 'lyssnar' ? darr(sedanByt, 26, 4) * 0.5 : 0) + sover * 0.5 + sin(t * 4) * 0.3 * yr, 0, -0.14 + cos(t * 3.4) * 0.3 * yr + darr(dunk, 24, 4) * 0.4);
      // Lampan.
      ljus = mot(ljus, q.lage === 'foljer' || q.lage === 'knuffar' || q.lage === 'aker' ? 1 : 0, 4, dt);
      svep.position.set(q.x, 0.045, q.z);
      svepU.v.value = t * 2.6;
      svepU.s.value = ljus;
      svep.visible = ljus > 0.02;
      fyr.rotation.y = t * 2.6;
      // Minen byts bakom en blinkning, och blicken söker sig till den hund den är ute efter.
      const vill = minen();
      if (vill !== visar && blink.sedan > 0.3) blink.sedan = 0;
      if (blink.sedan > 0.07 && blink.sedan < 0.3) visar = vill;
      if (blink.sedan > 2.6 + slump(Math.floor(t), 2) * 2) blink.sedan = 0;
      min.uniforms.uttryck.value = MINER[visar];
      min.uniforms.knip.value = blink.sedan < 0.14 ? Math.abs(blink.sedan - 0.07) / 0.07 : 1;
      const sedd = q.vem >= 0 ? q.vem : q.smuts[stor] > 0 ? stor : q.smuts[liten] > 0 ? liten : -1, b: THREE.Vector2 = min.uniforms.blick.value;
      if (sedd >= 0 && !yr) { const h = H[sedd as 0 | 1], a = Math.atan2(h.x - q.x, h.z - q.z) - q.vinkel; b.set(mot(b.x, sin(a) * 0.9, 6, dt), mot(b.y, 0.1, 6, dt)); } else b.set(mot(b.x, 0, 6, dt), mot(b.y, 0, 6, dt));

      // Stjärnorna kretsar runt den, en för varje gång den har bytt hund.
      const antal = q.lage === 'aker' ? 0 : q.stjarnor, fart = yr ? 2.1 : 1.2;
      stjarnvarv += dt * fart;
      for (let i = 0; i < T.stjarnor; i++) {
        stod[i] = mot(stod[i], +(i < antal), 7, dt);
        const a = stjarnvarv + (i / T.stjarnor) * P * 2;
        o.position.set(q.x + sin(a) * 1.32, 2.05 + sin(t * 2.7 + i * 1.9) * 0.13, q.z + cos(a) * 1.32);
        o.rotation.set(0, sin(a) * 0.5, sin(t * 3 + i) * 0.3);
        o.scale.setScalar(stod[i] * (1.25 + 0.4 * sin(klam(stod[i]) * P)));
        o.updateMatrix();
        star.m.setMatrixAt(i, o.matrix);
      }
      star.m.instanceMatrix.needsUpdate = true;
      yra.visible = stod.some((s) => s > 0.02);

      // Tvätten: skummet reser sig runt hunden och bubblorna far åt alla håll.
      skumS = mot(skumS, +(q.lage === 'tvattar'), q.lage === 'tvattar' ? 14 : 7, dt);
      tvatt.visible = skumS > 0.02;
      if (tvatt.visible) {
        for (let i = 0; i < SK; i++) {
          const a = (i / SK) * P * 2 * 3 + t * 3.2, varv2 = i % 3, r = [1.08, 0.86, 0.55][varv2];
          o.position.set(q.x + sin(a) * r, ROBOT.topp + [0.1, 0.34, 0.12][varv2] + Math.abs(sin(t * 9 + i * 1.7)) * 0.16, q.z + cos(a) * r);
          o.rotation.set(0, 0, 0);
          o.scale.setScalar(skumS * (0.24 + slump(i, 9) * 0.2 + sin(t * 11 + i * 2.3) * 0.04));
          o.updateMatrix();
          skum.m.setMatrixAt(i, o.matrix);
        }
        skum.m.instanceMatrix.needsUpdate = true;
        if (q.lage === 'tvattar' && (sista -= dt) < 0) (sista = 0.055), blasa(q.x, ROBOT.topp + 0.5, q.z, 1.4);
      }
      let lever = false;
      sapa.forEach((s, i) => {
        s.liv -= dt;
        const kvar = klam(s.liv * 5) * +(s.liv > 0);
        lever ||= kvar > 0;
        s.vx *= 1 - dt * 1.4; s.vz *= 1 - dt * 1.4;
        o.position.set((s.x += (s.vx + sin(t * 2 + i) * 0.25) * dt), (s.y += s.vy * dt), (s.z += s.vz * dt));
        o.rotation.set(0, 0, 0);
        o.scale.setScalar(s.r * kvar);
        o.updateMatrix();
        bubblor.setMatrixAt(i, o.matrix);
      });
      bubblor.instanceMatrix.needsUpdate = true;
      luften.visible = lever;

      // Spåren. De som sugs upp far in under borsten på ett ögonblick.
      for (const s of syns.values()) s.borta += dt;
      for (const s of q.spar) { const f = syns.get(s.nr); if (f) f.borta = 0; else { const sida = (s.nr % 2 ? 1 : -1) * (s.i === stor ? 0.17 : 0.11); syns.set(s.nr, { x: s.x + cos(s.vinkel) * sida, z: s.z - sin(s.vinkel) * sida, v: s.vinkel + (slump(s.nr, 1) - 0.5) * 0.3, s: s.i === stor ? 1.2 : 0.86, i: s.i, borta: 0 }); } }
      let n = 0;
      for (const [nr, s] of syns) {
        if (s.borta > 0.2 || n >= FLEST) { syns.delete(nr); continue; }
        const f = klam(s.borta / 0.2);
        o.position.set(s.x + (q.x + sin(q.vinkel) * 1.1 - s.x) * f * 0.7, 0.024 + (nr % 7) * 0.0012 + f * 0.1, s.z + (q.z + cos(q.vinkel) * 1.1 - s.z) * f * 0.7);
        o.rotation.set(0, s.v + f * 2, 0);
        o.scale.setScalar(s.s * (1 - f));
        o.updateMatrix();
        spar.setMatrixAt(n++, o.matrix);
      }
      spar.count = n;
      spar.instanceMatrix.needsUpdate = true;

      // Jordiga tassar, och en blank och burrig pälsboll efter tvätten.
      benen.forEach((ben, j) => {
        const s = klam(q.smuts[ben.i] * 3);
        const led = bild.hundar[ben.i].f.ben[ben.nr].m;
        if (s > 0.01) { led.updateWorldMatrix(true, false); m4.copy(led.matrixWorld).multiply(o.matrix.compose(v3.copy(ben.p).setY(ben.p.y - 0.01), o.quaternion.identity(), o.scale.set(1.13, 0.98, 1.13).multiplyScalar(ben.r * (0.6 + 0.4 * s)))); } else m4.makeScale(0, 0, 0);
        tassar.setMatrixAt(j, m4);
      });
      tassar.instanceMatrix.needsUpdate = true;
      for (const i of [0, 1] as const) {
        gravt[i] += dt;
        rena[i] += dt;
        const fluff = rena[i] < 4 ? mjuk(rena[i], 0, 0.25) * (1 - mjuk(rena[i], 2.6, 4)) : 0, f = bild.hundar[i].f;
        f.kropp.scale.setScalar(1 + 0.13 * fluff + (fluff ? darr(rena[i], 18, 3) * 0.05 : 0));
        if (fluff > 0.4 && Math.random() < dt * 7) vy.puff(H[i].x + (Math.random() - 0.5) * 0.8, H[i].y + 0.4 + Math.random() * 0.7, H[i].z + 0.3, '#fffbe0', 1, 0.6);
        // Vid de höga krukorna reser den stora sig mot kanten och gräver med framtassarna.
        if (gravt[i] < T.graver && !q.oppna[1] && i === stor) { resSig(bild.hundar[i], 0.62 * mjuk(gravt[i], 0, 0.1) * (1 - mjuk(gravt[i], T.graver - 0.1, T.graver)), 1.1 + sin(t * 34) * 0.4, 0.1); if (Math.random() < dt * 30) kasta(vy, H[i].x + sin(H[i].vinkel) * 0.9, 1.35, H[i].z + cos(H[i].vinkel) * 0.9, H[i].vinkel); }
        else if (gravt[i] < T.graver && Math.random() < dt * 24) kasta(vy, H[i].x, 0.15, H[i].z, H[i].vinkel);
      }

      // Tryck nu: den lilla ska skälla när den står på vågen. Sedan hoppar båda upp på ryggen.
      const paVagen = hypot(q.x - VAGEN.x, q.z - VAGEN.z), skalla = !q.oppna[0] && q.lage === 'foljer' && paVagen < 2.4;
      skallnu.g.position.set(q.x, 2.5, q.z);
      skallnu.rita(t, dt, skalla, paVagen < VAGEN.mitt && hypot(H[liten].x - q.x, H[liten].z - q.z) < INST.forma.radie);
      ryggS = mot(ryggS, +(q.lage === 'yr'), 7, dt);
      ryggtassar.visible = ryggS > 0.03;
      ryggtassar.scale.set(ryggS, 1, ryggS);
      pilar.forEach((p, i) => {
        const vem = i ? stor : liten, van = i ? liten : stor, yrpil = q.lage === 'yr' && !q.pa[vem];
        // Den som inte är jagad ska skära in framför nosen.
        const skar = q.rum === 2 && q.lage === 'foljer' && q.vem === van && q.smuts[vem] > 0 && q.snurrar <= 0 && q.z < VAGGAR[1].z - 2;
        if (yrpil) p.g.position.set(q.x + (i ? 0.5 : -0.62), 3, q.z);
        else if (skar) p.g.position.set(q.x + sin(q.vinkel) * 2.6, 1.7, q.z + cos(q.vinkel) * 2.6);
        p.rita(t, dt, yrpil || skar, P);
      });
    },
    handelse(sc, h) {
      const v = sc.varld;
      if (h.typ === 'kontor:jorden' && h.hund !== undefined) gravt[h.hund] = 0;
      if (h.typ === 'kontor:ren' && h.nr === 1 && h.hund !== undefined) { rena[h.hund] = 0; for (let i = 0; i < 9; i++) blasa(h.x, h.y + 0.6, h.z, 2.6); }
      if (h.typ === 'kontor:slurp') v?.puff(h.x, 0.25, h.z, '#8d6b50', 3, 1.6);
      if (h.typ === 'kontor:bonk') (dunk = 0), v?.puff(h.x, 1.5, h.z, '#ffe28a', 7, 3);
      if (h.typ === 'kontor:stoppad' || h.typ === 'kontor:tungt') (dunk = 0), v?.puff(q.x + sin(q.vinkel) * R, 0.5, q.z + cos(q.vinkel) * R, '#e9e2d8', 5, 2);
      if (h.typ === 'kontor:byter') v?.puff(h.x, 2.1, h.z, '#ffd84a', 6, 2.6);
      if (h.typ === 'kontor:bliryr') v?.puff(h.x, 2.1, h.z, '#ffd84a', 14, 4);
      if (h.typ === 'kontor:smack') { sc.stot(0.5); for (const s of [-1, 1]) v?.puff(h.x + s * 2, 1.2, h.z - 0.6, '#f0e2cc', 8, 4); }
      if (h.typ === 'kontor:bromsar') for (const s of [-1, 1]) v?.puff(h.x + s, 0.2, h.z - 1, '#e9e2d8', 6, 2.6);
      if (h.typ === 'kontor:robotvaken') blink.sedan = 0;
    },
  };
}
/** En jordklump som far iväg bakåt. */
function kasta(vy: Scen['vy'], x: number, y: number, z: number, vinkel: number) {
  const a = vinkel + (Math.random() - 0.5) * 1.2, fart = 2.4 * Math.random();
  vy.kasta(x, y, z, -sin(a) * fart, 2 + Math.random() * 1.6, -cos(a) * fart, Math.random() < 0.5 ? JORD : '#7a563c', 0.4 + Math.random() * 0.5);
}
