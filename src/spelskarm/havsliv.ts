import * as THREE from 'three';
import { INST } from '../installningar';
import { skalX } from '../regler/bana';
import { boll, BRUS, dimma, farga, pa, slump, tiden } from './former';
import { Flock, havsmaterial, samman, vattnet } from './havsfarg';
import type { Varldsvy } from './varldsvy';

/** Livet i vattnet: fiskstim, ljusstrålar från ytan, det som svävar i vattnet och luftbubblorna runt vattenskålarna. */
type G = THREE.BufferGeometry;
const P = Math.PI, { sin, cos } = Math;

/** En liten rund fisk, 1 lång. Nosen pekar åt +z. Vit får stimmets färg, ränderna och ögonen är mörka. */
export function fiskform(rander: number): G {
  const c = new THREE.Color(), kropp = new THREE.SphereGeometry(0.5, 12, 8), p = kropp.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), smal = 1 - 0.55 * Math.max(0, -z * 2) ** 1.4; p.setXYZ(i, p.getX(i) * 0.38 * smal, p.getY(i) * 0.74 * smal, z * 0.86 + 0.06); }
  kropp.computeVertexNormals();
  const fena = (x: number, y: number, z: number, b: number, h: number, rot: [number, number, number]) => pa(farga(new THREE.CircleGeometry(0.5, 7).rotateY(P / 2), '#ffe9b0'), x, y, z, rot, [1, h, b]);
  return samman([
    farga(kropp, (_x, y, z) => c.set(rander && Math.abs(((z + 0.55) * rander) % 1 - 0.5) < 0.17 && z < 0.34 ? '#26425e' : y < -0.12 ? '#fff6e2' : '#ffffff')),
    pa(farga(new THREE.ConeGeometry(0.3, 0.34, 4), '#ffe9b0'), 0, 0, -0.5, [P / 2, 0, 0], [0.18, 1, 1]), fena(0, 0.34, -0.02, 0.5, 0.34, [-0.3, 0, 0]), ...[-1, 1].map((s) => fena(s * 0.2, -0.06, 0.08, 0.26, 0.2, [0.5, s * 0.9, 0])),
    ...[-1, 1].flatMap((s) => [pa(boll(0.085, '#fffdf4', 7), s * 0.145, 0.07, 0.3, [0, 0, 0], [0.6, 1, 1]), pa(boll(0.052, '#15131a', 6), s * 0.185, 0.07, 0.315, [0, 0, 0], [0.6, 1, 1])]),
  ]);
}
/** Småfiskarna är klara i färgen även när solen lyser bakifrån, annars blir de bruna. */
export const fiskfarg = havsmaterial('smafisk', 'diffuseColor.rgb*=1.4;');
/** Ett stim som kretsar runt en plats: x, höjd, z, hur stort varvet är, antal, storlek och färg. */
export type Stim = readonly [x: number, y: number, z: number, varv: number, antal: number, s: number, farg: string];
/** Var fisk nummer i i stimmet är just då. */
export function stimplats([x, y, z, r, , s]: Stim, i: number, t: number, ut: THREE.Vector3) {
  const a = t * (1.5 / (r + 1.4)) + z, k = i * 2.4, b = s * 1.5 * Math.sqrt(i + 0.6);
  return ut.set(x + cos(a) * r + cos(k) * b * 0.55 + sin(t * 0.7 + i) * 0.14, y + sin(a * 2) * 0.5 + sin(k) * b * 0.34 + sin(t * 1.1 + i * 1.7) * 0.09, z + sin(a) * r * 0.8 + sin(k * 1.3) * b * 0.55);
}
/**
 * Alla småfiskar. De simmar i stim, väjer när en hund kommer nära och samlas igen. De håller sig också undan från blicken mellan kameran, `oga`, och hundarna, så att de aldrig skymmer något. Två ritanrop per sort.
 * `skramd` är något stort som de är rädda för: platsen på botten, och i w hur långt den når. Då dyker de och gömmer sig, och kommer fram igen när det är borta.
 */
export function fiskstim(vy: Varldsvy, stim: readonly Stim[], skramd = new THREE.Vector4()) {
  const oga = new THREE.Vector3(0, 99, 99);
  for (const rander of [0, 3]) {
    const mina = stim.filter((_, i) => (i % 2 ? 3 : 0) === rander), antal = Math.max(...mina.map((_, k) => mina.slice(k, k + 3).reduce((a, q) => a + q[4], 0)));
    const flock = new Flock(fiskform(rander), antal, 0.028, undefined, fiskfarg), o = new THREE.Object3D(), f = new THREE.Color(), undan = mina.map((q) => Array.from({ length: q[4] }, () => new THREE.Vector3())), radd_ = mina.map(() => 0), nu = new THREE.Vector3(), sen = new THREE.Vector3(), ut = new THREE.Vector3(), blick = new THREE.Vector3();
    o.rotation.order = 'YXZ';
    // Skuggorna ser bara ut som fläckar i sanden.
    flock.m.castShadow = false;
    vy.rot.add(flock.g);
    vy.uppdatera.push((t, dt) => {
      const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2;
      let n = 0;
      mina.forEach((q, k) => {
        const hotad = skramd.w > 0 && Math.hypot(q[0] - skramd.x, q[2] - skramd.z) < skramd.w + q[3];
        radd_[k] += ((hotad ? 1 : 0) - radd_[k]) * Math.min(1, dt * (hotad ? 4.5 : 0.8));
        if (q[2] > mitt + 16 || q[2] < mitt - 46) return;
        const gomd = radd_[k] * radd_[k] * (3 - 2 * radd_[k]);
        for (let i = 0; i < q[4] && n < antal; i++) {
          stimplats(q, i, t, nu);
          stimplats(q, i, t + 0.12, sen);
          const u = undan[k][i];
          for (const h of vy.v.hundar) {
            const dx = nu.x + u.x - h.x, dy = nu.y + u.y - h.y - 0.7, dz = nu.z + u.z - h.z, d = Math.hypot(dx, dy, dz) || 1;
            if (d < 2.6) u.addScaledVector(ut.set(dx / d, (dy / d) * 0.5 + 0.2, dz / d), (2.6 - d) * dt * 7);
            // Står den i vägen för blicken simmar den åt sidan.
            blick.set(h.x - oga.x, h.y + 0.6 - oga.y, h.z - oga.z);
            const f = ut.set(nu.x + u.x - oga.x, nu.y + u.y - oga.y, nu.z + u.z - oga.z).dot(blick) / blick.lengthSq();
            if (f < 0.1 || f > 1) continue;
            const bort = Math.hypot(ut.addScaledVector(blick, -f).x, ut.y) || 1;
            if (bort < 1.9) u.x += (ut.x < 0 ? -1 : 1) * (1.9 - bort) * dt * 9, (u.y += (ut.y / bort) * (1.9 - bort) * dt * 3);
          }
          u.multiplyScalar(Math.exp(-dt * 0.9));
          const radd = Math.min(1, u.length()), vx = sen.x - nu.x + u.x * 0.1, vy_ = sen.y - nu.y + u.y * 0.05, vz = sen.z - nu.z + u.z * 0.1;
          o.position.copy(nu).add(u);
          // Den som är rädd dyker ner mot botten, tätt ihop.
          o.position.y = Math.max(0.3, o.position.y * (1 - gomd * 0.86));
          o.rotation.set(-Math.atan2(vy_, Math.hypot(vx, vz)) * 0.7, Math.atan2(vx, vz) + sin(t * (11 + radd * 12 + gomd * 9) + i * 1.9) * (0.16 + radd * 0.15), 0);
          // Alldeles framför kameran blir de aldrig stora.
          const nara = Math.max(0, Math.min(1, (o.position.distanceTo(oga) - 6) / 3));
          o.scale.setScalar(q[5] * (0.86 + slump(i, k) * 0.3) * (1 - 0.6 * gomd) * nara * nara * (3 - 2 * nara));
          o.updateMatrix();
          flock.m.setMatrixAt(n, o.matrix);
          flock.m.setColorAt(n++, f.set(q[6]));
        }
      });
      flock.klar(n);
      if (flock.m.instanceColor) flock.m.instanceColor.needsUpdate = true;
    });
  }
  return oga;
}

/** Solstrålarna från ytan och det lilla som svävar i vattnet. Båda följer med kameran i en slinga, så att de aldrig tar slut. Vid `klippa` slutar strålarna, annars syns bara den bit som råkar sticka ut ur berget. */
export function ljusivattnet(vy: Varldsvy, topp: number, klippa: number) {
  const N = 13, SLINGA = 66, form = new THREE.PlaneGeometry(1, 1, 1, 8), slumpen = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), mitt = { value: 0 }, styrka = { value: 1 };
  for (let i = 0; i < N; i++) slumpen.setXYZW(i, slump(i, 1), (i + slump(i, 2) * 0.7) / N, slump(i, 3), slump(i, 4));
  form.setAttribute('s', slumpen);
  const stralar = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { tid: tiden, mitt, styrka, dl: dimma.langt },
    vertexShader: `uniform float tid,mitt;attribute vec4 s;varying vec2 vU;varying float vA,vD;
void main(){float z=mitt-${(SLINGA * 0.72).toFixed(1)}+mod(s.y*${SLINGA.toFixed(1)}-mitt,${SLINGA.toFixed(1)}),h=position.y+.5,b=(1.1+s.z*2.6)*(1.-h*.45);
vec3 p=vec3((s.x-.5)*34.+position.x*b-h*(3.4+s.w*2.),h*${topp.toFixed(1)},z+h*1.5);
vec4 mv=viewMatrix*vec4(p,1.);vU=vec2(position.x+.5,h);vD=-mv.z;vA=(.55+.45*sin(tid*(.35+s.w*.4)+s.x*40.))*smoothstep(${klippa.toFixed(1)},${(klippa + 3).toFixed(1)},z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `${BRUS}uniform float tid,styrka,dl;varying vec2 vU;varying float vA,vD;
void main(){float k=sin(vU.x*3.1416),r=.6+.4*n3(vec3(vU.x*7.,tid*.2+vA*3.,1.)),a=k*k*r*vA*smoothstep(.0,.5,vU.y)*(1.-smoothstep(.62,.95,vU.y))*.17*styrka*smoothstep(4.,11.,vD)*(1.-smoothstep(dl*.75,dl*1.15,vD));
gl_FragColor=vec4(vec3(.87,1.,1.)*a,1.);}`,
  }), N);
  stralar.frustumCulled = false;
  stralar.renderOrder = 3;
  const PN = 150, lage = new Float32Array(PN * 3), frid = new THREE.Vector3();
  for (let i = 0; i < PN * 3; i++) lage[i] = slump(i, 9);
  const prickar = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(lage, 3)), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, mitt: { value: frid }, dl: dimma.langt },
    vertexShader: `uniform float tid;uniform vec3 mitt;varying float vA;
void main(){vec3 b=vec3(34.,12.,38.),p=position*b+vec3(sin(tid*.2+position.y*20.),sin(tid*.13+position.x*30.)*.6-tid*.05,cos(tid*.17+position.x*20.));
p=mitt+mod(p-mitt,b)-b*vec3(.5,.0,.75);vec4 mv=viewMatrix*vec4(p,1.);float d=-mv.z;vA=(.35+.4*fract(position.x*91.))*smoothstep(2.,6.,d)*(1.-smoothstep(26.,40.,d));gl_PointSize=(34.+34.*fract(position.z*57.))/d;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.88,1.,1.,vA*smoothstep(.5,.2,d));}',
  }));
  prickar.frustumCulled = false;
  prickar.renderOrder = 3;
  vy.rot.add(stralar, prickar);
  vy.uppdatera.push(() => {
    const [a, b] = vy.v.hundar, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2;
    mitt.value = z;
    frid.set((a.x + b.x) / 2, y - 1.5, z + 4);
    // Ju närmare ytan de kommer, desto mer ljus. Ner i ravinen når det knappt.
    styrka.value = (1 + Math.max(0, y - 8) * 0.12) * (1 - 0.86 * vattnet.djupt.value);
  });
  return { visa: (v: boolean) => (stralar.visible = prickar.visible = v) };
}

/** Varje vattenskål på botten står i en stor luftbubbla, så att den går att dricka ur. Den gungar till när den blir använd. */
export function skalbubblor(vy: Varldsvy, under: number) {
  const skalar = vy.v.bana.skalar.map((s, i) => ({ s, i })).filter(({ s }) => s.y < under), guld = new THREE.InstancedBufferAttribute(new Float32Array(skalar.length), 1), form = new THREE.SphereGeometry(1, 36, 22);
  form.setAttribute('guld', guld);
  const m = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt },
    vertexShader: `uniform float tid;attribute float guld;varying vec3 vN,vV;varying float vD,vG;
void main(){vec3 n=normalize(position);float v=.018*sin(n.x*5.+tid*2.1)+.016*sin(n.y*6.-tid*1.7+n.z*4.);vec3 p=position*(1.+v*(1.+guld*5.));vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);vD=-mv.z;vG=guld;gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float dn,dl;varying vec3 vN,vV;varying float vD,vG;
void main(){vec3 n=normalize(vN);float k=1.-abs(dot(n,normalize(vV)));
float glans=1.-smoothstep(.1,.2,length((n.xy-vec2(-.46,.52))*vec2(.8,1.5))),liten=1.-smoothstep(.05,.09,length(n.xy-vec2(-.2,.72)));
vec3 f=mix(vec3(.62,.9,1.),vec3(.95,1.,1.),smoothstep(.4,.9,k));f=mix(f,vec3(1.,.88,.5),vG*.7);
float a=.07+.12*smoothstep(.3,.7,k)+.72*smoothstep(.66,.9,k)+vG*.2;float g=max(glans,liten);f=mix(f,vec3(1.),g);a=max(a,g*.9);
gl_FragColor=vec4(f,a*(1.-smoothstep(dn*1.1,dl,vD))*smoothstep(2.6,6.,vD));
#include <colorspace_fragment>
}`,
  }), skalar.length);
  m.frustumCulled = false;
  m.renderOrder = 5;
  vy.rot.add(m);
  const o = new THREE.Matrix4();
  let sett = vy.v.skal, tid = 9;
  vy.uppdatera.push((t, dt) => {
    if (vy.v.skal !== sett) (sett = vy.v.skal), (tid = 0);
    tid += dt;
    skalar.forEach(({ s, i }, k) => {
      const g = i === sett ? Math.exp(-tid * 1.6) : 0, r = INST.hav.luft.r * (1 + 0.08 * g * sin(tid * 13)), platt = 1 + 0.02 * sin(t * 1.6 + k);
      guld.setX(k, g);
      m.setMatrixAt(k, o.makeScale(r * platt, r / platt, r * platt).setPosition(skalX(s), s.y + INST.hav.luft.y, s.z));
    });
    guld.needsUpdate = m.instanceMatrix.needsUpdate = true;
  });
}
