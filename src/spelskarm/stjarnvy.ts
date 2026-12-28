import * as THREE from 'three';
import { INST } from '../installningar';
import { pavagen } from '../regler/stjarnan';
import { boll, BRUS, dimma, glsl, ihop, kantad, kontur, malat, malatMaterial, pa, sak, slump, svarv, tiden } from './former';
import { stjarnform } from './dalvy';
import { manga } from './gardsdjur';
import { nat, type Falt } from './mjuk';
import { Uppstig } from './pilar';
import { tassmarke } from './ringar';
import { Ansikte, Band, BLATT, CITRON, GULT, type Humor, Jamn, Marke, klam, Kudde, kurvan, malad, type Man, MAN, manssten, manton, type Min, mjuk, mot, SKALLJUS, skenet, tick, VITT } from './rymdform';
import { Stjarnbarn } from './svavvy';

/**
 * Den fallna stjärnan: sömnig och trumpen i sin krater, och större än båda hundarna ihop. För varje skall som når fram vaknar den lite mer.
 * När den lyser stiger den, och hundarna följer med i var sin slinga av stjärnstoff över månens berg och kratrar.
 */
type P3 = [number, number, number];
const { sin, cos, PI, abs, max, min, hypot, atan2, floor, exp } = Math, S = INST.rymd.stjarna, V = () => new THREE.Vector3();
const VEM = ['skall', 'klibb'] as const;

/** En scen kan ta över stjärnan och säga var den är och hur den mår. */
export interface Stjarnstyrning { p: P3; vand: number; skala?: number; humor?: Partial<Humor>; min?: Min; blick?: readonly [number, number]; svans?: number }
export interface Stjarnvyn { styr: Stjarnstyrning | null; g: THREE.Group }

// ---------- Kratern ----------
/** Rännan längs väggen där ljuset glider, och gluggen där det rinner ut om ingen täpper till den. */
function vaggen(m: Man) {
  const { vy, r } = m, { krater: k, vagg } = r.stjarnan.d, N = 110, a0 = -1.2, a1 = vagg.slapp - 2 * PI, P: number[] = [], U: number[] = [], I: number[] = [], bredd = [11, 11.32, 11.64, 11.96];
  for (let i = 0; i <= N; i++) for (const [j, rad] of bredd.entries()) {
    const a = a0 + ((a1 - a0) * i) / N, x = k.x + sin(a) * rad, z = k.z + cos(a) * rad;
    P.push(x, m.mark.under(x, z) + 0.05 + 0.02 * j, z), U.push((j / 3) * 2 - 1, -a);
    if (i < N && j < 3) I.push(i * 4 + j, i * 4 + j + 4, i * 4 + j + 1, i * 4 + j + 1, i * 4 + j + 4, i * 4 + j + 5);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)).setIndex(I), u = { tid: tiden, styrka: { value: 0 }, tat: { value: 0 } };
  const ranna = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float tid,styrka,tat;varying vec2 vU;void main(){float k=abs(vU.x),efter=smoothstep(${(-vagg.glugg - 0.08).toFixed(3)},${(-vagg.glugg + 0.08).toFixed(3)},vU.y);
float v=fract((vU.y+k*.03)*2.4-tid*.7),puls=smoothstep(0.,.1,v)*(1.-smoothstep(.25,.62,v)),kant=smoothstep(.7,.84,k)*(1.-smoothstep(.9,1.,k));
float a=(puls*.75*(1.-smoothstep(.5,.9,k))+kant*.8+.16)*(1.-smoothstep(.94,1.,k))*mix(1.,.22+.78*tat,efter)*styrka*smoothstep(${(-a0).toFixed(3)},${(-a0 + 0.14).toFixed(3)},vU.y)*(1.-smoothstep(${(-a1 - 0.2).toFixed(3)},${(-a1).toFixed(3)},vU.y));
gl_FragColor=vec4(mix(${glsl('#7dbdff')},${glsl('#f4faff')},puls*.7+kant*.5),a);
#include <colorspace_fragment>
}`,
  }));
  ranna.renderOrder = 1;
  vy.lagg(ranna, 0, 0, 0);
  vy.bitar.at(-1)!.z = k.z;
  // Gluggen: ett runt hål i väggen med en krans av stenar. Där ute syns stjärnorna.
  const v = vagg.glugg, R = 11.86, x = k.x + sin(v) * R, z = k.z + cos(v) * R, port = new THREE.Group();
  const krans = Array.from({ length: 13 }, (_, i) => { const a = (i / 13) * 2 * PI + 0.2; return kantad(pa(manssten(0.27 + slump(i, 71) * 0.1, i + 60, { grovt: 0.13 }), cos(a) * 1.16, sin(a) * 1.16, 0)); });
  const natt = new THREE.Mesh(new THREE.CircleGeometry(1.12, 36), new THREE.ShaderMaterial({
    uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt, df: dimma.farg }, vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=position.xy;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float tid,dn,dl;uniform vec3 df;varying vec2 vU;varying float vD;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
void main(){vec2 q=vU*4.2+7.,i=floor(q),f=fract(q)-.5;float n=h(i),r=length(f-(vec2(h(i+3.),h(i+5.))-.5)*.6),s=step(.45,n)*(1.-smoothstep(.03,.1+.07*n,r))*(.7+.3*sin(tid*2.+n*30.));
vec3 c=mix(${glsl('#0f0e26')},${glsl('#2c2a5c')},smoothstep(1.12,.4,length(vU+vec2(.2,-.2))));c=mix(c,${glsl('#fff6d0')},s);
c=mix(c,${glsl('#080716')},smoothstep(.86,1.1,length(vU)));gl_FragColor=vec4(mix(c,df,smoothstep(dn,dl,vD)),1.);
#include <colorspace_fragment>
}`,
  }));
  port.add(sak(ihop(krans), 0.05), natt);
  vy.lagg(port, x, m.mark.under(x, z) + 0.12, z);
  port.lookAt(port.position.x - sin(v) * 10, port.position.y + 5.2, port.position.z - cos(v) * 10);
  return { u, port, x, y: port.position.y, z, v };
}
/** Stenen som hänger högt över stjärnan. Undersidan är blank som en spegel. */
function hogsten(m: Man) {
  const { vy, r } = m, [x, y, z] = r.stjarnan.d.hogt, g = vy.lagg(new THREE.Group(), x, y + 0.25, z), form = manssten(1.3, 77, { platt: 0.55, grovt: 0.12 }), linsen = new THREE.MeshBasicMaterial({ color: '#8cc9ff' });
  const lins = new THREE.Mesh(boll(0.86, '#ffffff', 26), linsen), ring_ = sak(svarv([[0.7, -0.05], [0.98, -0.1], [1.06, 0], [1, 0.12]], '#eceef9', 36), 0.04), sken = skenet('#8cc9ff', 3.4, 0);
  lins.scale.y = 0.3;
  lins.position.y = ring_.position.y = -0.56;
  sken.position.y = -0.75;
  g.add(sak(form, 0.055), lins, ring_, sken);
  let ljus = 0, undan = 0;
  const sl = new THREE.Color('#7f93bd'), tl = new THREE.Color('#d6ecff');
  vy.uppdatera.push((t, dt) => {
    const { stjarnan: q } = r;
    ljus = mot(ljus, q.vaken === 2 && q.redo ? 1 : 0, dt, 4);
    linsen.color.lerpColors(sl, tl, ljus * (0.85 + 0.15 * sin(t * 3)));
    (sken.material as THREE.ShaderMaterial).uniforms.styrka.value = ljus * 0.6;
    undan = q.vaken === 3 ? min(1, undan + dt / 3.4) : 0;
    g.position.set(x + 8.5 * mjuk(undan), y + 0.25 + sin(t * 0.7) * 0.1 + 1.6 * mjuk(undan), z - 2 * mjuk(undan));
    g.rotation.set(sin(t * 0.5) * 0.05 + 0.12 * ljus, t * 0.08, cos(t * 0.6) * 0.05);
  });
}

// ---------- Landskapet under resan ----------
/** En månbergstopp, knölig och mjuk, med ljus topp och en krater i sidan. */
function berget(nr: number): THREE.BufferGeometry {
  const H = 7.4, falt: Falt = (x, y, z) => {
    const f = klam(y / H), v = atan2(z, x), a = hypot(x, z), R = 3.3 * (1 - f) ** 0.8 * (1 + 0.1 * sin(v * 3 + nr * 2) + 0.06 * sin(v * 5 + nr + y)) + 0.5 * (1 - f) + 0.16 * sin(y * 2.1 + nr);
    let d = max((a - max(R, 0.42 - max(0, y - H + 0.5) * 0.5)) * 0.72, y - H + 0.25 * a * a);
    const kx = x - cos(nr + 0.9) * 1.9, ky = y - 3 - nr * 0.4, kz = z - sin(nr + 0.9) * 1.9, k = hypot(kx, ky, kz);
    d += 0.42 * mjuk((1.15 - k) / 0.8) - 0.12 * exp(-(((k - 1.3) / 0.24) ** 2));
    return d;
  };
  return malad(nat(falt, [[-4.6, -0.6, -4.6], [4.6, H + 0.3, 4.6]], 0.36), (x, y, z) => manton(1.45 - (y / H) * 1.75 - 0.25 * sin(atan2(z, x) * 1.0 + 2.2), x * 0.5, y * 0.5, z * 0.5, new THREE.Color()));
}
/** Bergen på båda sidor och kratrarna där nere, fulla av stjärnljus. */
function bergen(m: Man) {
  const { vy, r } = m, { vag } = r.stjarnan.d, o = new THREE.Object3D(), z0 = vag[0][2] - 19, fram = -406;
  const alla: { m: THREE.InstancedMesh; k: THREE.Object3D; rad: { x: number; z: number; s: number; v: number }[] }[] = [0, 1, 2].map((nr) => {
    const rad = Array.from({ length: 10 }, (_, k) => { const i = k * 3 + nr, sida = i % 2 ? 1 : -1, s = 0.85 + slump(i, 11) * 0.95, z = z0 - i * ((z0 - fram) / 30); return { x: pavagen(vag, z)[0] + sida * (8.6 + 1.9 * s + slump(i, 12) * 6.5), z, s, v: slump(i, 13) * 6 }; });
    const { m: form, k } = manga(vy, berget(nr), rad.length, 0.06);
    rad.forEach((q, i) => { o.position.set(q.x, -5.4, q.z), o.rotation.set(0, q.v, 0), o.scale.set(q.s, q.s * (0.9 + slump(i, nr + 14) * 0.4), q.s), o.updateMatrix(), form.setMatrixAt(i, o.matrix); });
    form.frustumCulled = k.frustumCulled = false;
    form.castShadow = false;
    vy.rot.add(form, k);
    return { m: form, k, rad };
  });
  const sjoar = Array.from({ length: 7 }, (_, i) => { const z = z0 - 5 - i * 13.4; return { x: pavagen(vag, z)[0] + (i % 2 ? 2.6 : -2.8) + (slump(i, 21) - 0.5) * 2, z, s: 0.8 + slump(i, 22) * 0.75 }; });
  const kant = malad(svarv([[3.6, -0.9], [3.1, 0.1], [2.75, 0.55], [2.45, 0.62], [2.2, 0.4], [2, -0.1]], '#ffffff', 40), (x, y, z) => manton(0.5 - y * 1.2, x, y, z, new THREE.Color())), { m: krans, k: kk } = manga(vy, kant, sjoar.length, 0.06);
  const ytan = new THREE.InstancedMesh(new THREE.CircleGeometry(2.32, 40).rotateX(-PI / 2), new THREE.ShaderMaterial({
    uniforms: { tid: tiden, dn: dimma.nara, dl: dimma.langt, df: dimma.farg },
    vertexShader: 'varying vec2 vU;varying float vD,vN;void main(){vU=position.xz;vN=instanceMatrix[3].z;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float tid,dn,dl;uniform vec3 df;varying vec2 vU;varying float vD,vN;
void main(){float r=length(vU)/2.32,a=atan(vU.y,vU.x),v=sin(a*3.+r*9.-tid*1.1+vN)*.5+.5,w=sin(a*5.-r*14.+tid*.8+vN*2.)*.5+.5;
vec3 c=mix(${glsl('#fff6b8')},${glsl('#ffd23f')},smoothstep(.1,.7,r+v*.18));c=mix(c,${glsl('#f39a3c')},smoothstep(.62,1.,r+w*.12)*.8);c=mix(c,${glsl('#fffdf0')},smoothstep(.72,.8,v*w)*.8);
gl_FragColor=vec4(mix(c,df,smoothstep(dn+6.,dl+6.,vD)),1.);
#include <colorspace_fragment>
}`,
  }), sjoar.length), glod = sjoar.map((q) => { const s = skenet('#ffcf5a', 9 * q.s, 0.34); s.position.set(q.x, -3.4, q.z); vy.rot.add(s); return s; });
  sjoar.forEach((q, i) => { o.position.set(q.x, -4.45, q.z), o.rotation.set(0, i, 0), o.scale.setScalar(q.s), o.updateMatrix(), krans.setMatrixAt(i, o.matrix), (o.position.y += 0.32 * q.s), o.updateMatrix(), ytan.setMatrixAt(i, o.matrix); });
  krans.frustumCulled = kk.frustumCulled = ytan.frustumCulled = false;
  krans.castShadow = false;
  vy.rot.add(krans, kk, ytan);
  vy.uppdatera.push((t) => {
    const z = min(...r.v.hundar.map((h) => h.z)), nara = z < z0 + 34 && z > fram - 14;
    for (const q of [...alla.flatMap((a) => [a.m, a.k]), krans, kk, ytan]) q.visible = nara;
    glod.forEach((s, i) => { const langt = z - sjoar[i].z; s.visible = nara && langt < 36 && langt > -14; (s.material as THREE.ShaderMaterial).uniforms.styrka.value = 0.34 * klam((36 - langt) / 14); });
    // Glitter stiger ur de lysande kratrarna.
    if (nara) for (const [i, q] of sjoar.entries()) if (abs(q.z - z) < 30) for (let k = 0; k < 4; k++) { const f = (t * 0.16 + k / 4 + i * 0.13) % 1, a = k * 2.2 + i; m.gnistor.lagg(q.x + cos(a + t * 0.3) * 1.3, -4 + f * 5.5, q.z + sin(a) * 1.3, 0.34, CITRON, sin(f * PI) * 0.8); }
  });
}

// ---------- Ringarna under färden ----------
/** Ringar av små sovande stjärnor. När hundarna svingar sig igenom en vaknar stjärnorna, far utåt och lyser upp den stora. */
function fardringarna(m: Man) {
  const { vy, r, gnistor } = m, q = r.stjarnan, { ringar } = q.d, alla = ringar.flatMap(([, , , R], n) => { const antal = R > 2 ? 22 : 14; return Array.from({ length: antal }, (_, i) => ({ n, a: (i / antal) * 2 * PI, s: (R > 2 ? 0.36 : 0.28) * (i % 2 ? 0.72 : 1) })); });
  const st = manga(vy, stjarnform(1), alla.length, 0.16), o = new THREE.Object3D(), sett = q.tand.map((t) => t >= 0), mitten = (ringar[0][2] + ringar[ringar.length - 1][2]) / 2, halv = (ringar[0][2] - ringar[ringar.length - 1][2]) / 2;
  st.m.material = malatMaterial('ringstjarna', `diffuseColor.rgb=mix(${glsl('#ffc233')},${glsl('#fff3a0')},smoothstep(-.7,.7,vQ.y+vQ.z));totalEmissiveRadiance+=diffuseColor.rgb*.42;`);
  for (const n of [st.m, st.k]) (n.frustumCulled = n.castShadow = false), vy.rot.add(n);
  m.efter.push((_bild, t) => {
    const nara = q.lage !== 'klar' && abs(q.z - mitten) < halv + 34 && q.vaken > 2;
    st.m.visible = st.k.visible = nara;
    if (!nara) return;
    q.tand.forEach((f, n) => { if (f >= 0 && !sett[n]) { sett[n] = true; const [x, y, z, R] = ringar[n]; gnistor.skur([x, y, z], R > 2 ? 70 : 36, 6, 0.5, CITRON, 1.5); } });
    alla.forEach(({ n, a, s }, i) => {
      const [x, y, z, R] = ringar[n], f = q.tand[n], v = a + t * 0.32, ut = R * (f < 0 ? 1 + 0.03 * sin(t * 2 + n) : 1 + 0.9 * (1 - exp(-f * 4))), syns = f < 0 ? klam((46 - (q.z - z)) / 9) * klam((z - q.z < 0 ? 9 : 9 - (z - q.z)) / 3) : klam(1 - f / 0.6);
      o.position.set(x + sin(v) * ut, y + cos(v) * ut, z);
      o.rotation.set(0, 0.3 * sin(t * 1.7 + i), -v * 0.5 + 0.2 * sin(t * 1.3 + i * 2));
      o.scale.setScalar(max(0.0001, s * syns * (1 + 0.1 * sin(t * 4 + i * 1.7))));
      o.updateMatrix();
      st.m.setMatrixAt(i, o.matrix);
      if (syns > 0.5 && f < 0 && i % 2 === 0) gnistor.lagg(o.position.x, o.position.y, z + 0.12, s * 3, CITRON, 0.35 + 0.2 * sin(t * 3 + i));
    });
    st.m.instanceMatrix.needsUpdate = true;
  });
}

// ---------- Stjärnan ----------
export function stjarnan(m: Man): Stjarnvyn {
  const { vy, r, gnistor, stoft } = m, q = r.stjarnan, { d } = q, { echo } = r, ut: Stjarnvyn = { styr: null, g: new THREE.Group() }, { g } = ut;
  const inre = new THREE.Group(), kudde = new Kudde(S.r, 0.075, 0.46, true), ansikte = new Ansikte(kudde, true), glod = skenet('#ffd257', 21, 0), glodu = (glod.material as THREE.ShaderMaterial).uniforms.styrka;
  inre.add(kudde.g, ansikte.g);
  // Skenet ligger bakom stjärnan, så att ansiktet alltid syns tydligt.
  glod.position.z = -1.3;
  g.add(glod, inre);
  vy.rot.add(g);
  const v = vaggen(m);
  hogsten(m);
  bergen(m);
  fardringarna(m);
  // Gropen den slog upp när den föll, med en vall av stoft och några stenar som flög ut.
  const vall = malad(svarv([[4.1, -0.1], [3.6, 0.12], [3.1, 0.3], [2.75, 0.26], [2.3, 0.06], [1.6, 0.02], [0, 0.02]], '#ffffff', 48), (x, y, z) => manton(hypot(x, z) < 2.4 ? 1.05 : 0.3 - y * 2.2, x, y, z, new THREE.Color()));
  vy.lagg(sak(ihop([kantad(vall, 0), ...Array.from({ length: 9 }, (_, i) => { const a = i * 2.4 + 0.3, l = 3.3 + slump(i, 31) * 1.6; return kantad(pa(manssten(0.14 + slump(i, 32) * 0.2, i + 80, { grovt: 0.14 }), sin(a) * l, 0.12, cos(a) * l)); })]), 0.05), d.plats[0], 0, d.plats[2]);
  // Månljuset runt den syns på långt håll, så att den ligger på marken och inte ser ut att sväva i mörkret.
  const flack = new THREE.Mesh(new THREE.CircleGeometry(11, 40).rotateX(-PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { styrka: { value: 0 } }, vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `${BRUS}uniform float styrka;varying vec2 vP;void main(){float r=length(vP)/11.,a=(1.-smoothstep(.05,1.,r+.5*(n3(vec3(vP*.45,2.))-.5)))*styrka;if(a<.004)discard;gl_FragColor=vec4(mix(${glsl(MAN.skugga)},${glsl(MAN.yta)},(1.-r)*.7),a);
#include <colorspace_fragment>
}`,
  }));
  flack.position.set(d.krater.x, 0.07, d.krater.z);
  vy.rot.add(flack);
  // Tassen där Echo ska stå, en plats för varje väckning.
  const tass = new THREE.Mesh(tassmarke('skall', 1.6), malat), krets = vy.ring(1.05, 'skall', 'klick', d.echo[0][0], 0.07, d.echo[0][1]), kretsen = vy.bitar.at(-1)!;
  tass.receiveShadow = true;
  vy.lagg(tass, d.echo[0][0], 0.05, d.echo[0][1]);
  // Svansen: ett brett släp och en slinga till var och en, i den egna färgen.
  const slap = new Band(22, 0.75), slingor = VEM.map(() => new Band(28)), oglor = VEM.map((_, i) => { const k = r.v.typer[i].kropp, o = new THREE.Group(), R = k.radie * 1.12 + 0.05; o.add(new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 12, 40), new THREE.MeshBasicMaterial({ color: i ? '#ffd257' : '#8cc9ff' })), new THREE.Mesh(new THREE.TorusGeometry(R, 0.075, 8, 40), kontur(0.03))); o.visible = false; vy.rot.add(o); return o; });
  const upp = VEM.map((n) => new Uppstig(vy.rot, n)), barn = [0.5, 0.42].map((s, i) => { const b = new Stjarnbarn(s, 20 + i, true, true); vy.rot.add(b.g); return { b, p: V(), klar: false }; });
  vy.rot.add(slap.m, ...slingor.map((s) => s.m));
  const jamn = new Jamn(r, () => [q.x, q.y, q.z, q.vand, q.upp, q.phi]), andar = [V(), V()], mitten = [V(), V()], a = V(), b = V(), slapp = Array.from({ length: 22 }, V);
  const marke = new Marke(0);
  let ljus = q.vaken / 3, slok = 1 - q.vaken / 3, sett = q.vaken, langd = 0, forst = true, drag = 0, prick = -1, stracks = 0, vinks = 0, vantar = 0, iLuften = 0, gungar = 0;
  m.efter.push(({ hundar, kam }, t, dt) => {
    const [x0, y0, z0, vand0, uppat, phi] = jamn.lage(vy.andel), { lage, vaken, vackt, trumpen } = q, st = ut.styr, h = r.v.hundar;
    const x = st?.p[0] ?? x0, y = st?.p[1] ?? y0, z = st?.p[2] ?? z0, vand = st?.vand ?? vand0 * 0.62, nara = min(...h.map((n) => abs(n.z - z))), flyger = lage === 'flyger' || lage === 'satter';
    // Långt borta är den en stjärna bland de andra, men starkast av alla. Den krymper till en ljuspunkt när den far, och växer ur den när den kommer tillbaka.
    const punkt = lage !== 'klar' ? 0 : max(st ? 0 : klam((q.t - 4.6) / 0.8), klam((nara - 42) / 14));
    prick = prick < 0 ? punkt : prick + klam(punkt - prick, -dt / 0.55, dt / 0.55);
    const ljuspunkt = mjuk(prick), hel = 1 - ljuspunkt, syns = lage === 'klar' ? prick < 1 : nara < 56;
    if (ljuspunkt > 0) gnistor.lagg(x, y, z, (8 + sin(t * 1.7)) * ljuspunkt, CITRON, 0.95 * ljuspunkt), gnistor.lagg(x, y, z, 3.4 * ljuspunkt, VITT, 0.9 * ljuspunkt);
    g.visible = syns;
    flack.visible = syns && lage === 'ligger' && nara > 26;
    flack.material.uniforms.styrka.value = klam((nara - 26) / 18) * klam((56 - nara) / 6) * 0.6;
    v.port.visible &&= lage !== 'klar';
    if (!syns) {
      slap.m.visible = false;
      for (const n of [...slingor.map((s) => s.m), ...oglor, ...barn.map((n) => n.b.g)]) n.visible = false;
      upp.forEach((n) => n.rita(t, dt, null, false));
      krets.rita(t, dt, { visa: false });
      tass.visible = false;
      marke.syns = 0;
      ljus = vaken / 3;
      slok = 1 - ljus;
      return;
    }
    if (vaken !== sett) {
      sett = vaken;
      gnistor.skur([x, y + 0.3, z + 0.6], 16 + vaken * 14, 4 + vaken * 1.6, 0.42, CITRON, 1.6);
      for (let i = 0; i < 10; i++) { const n = (i / 10) * 2 * PI; stoft.puff(a.set(x + cos(n) * 1.9, 0.25, z + sin(n) * 1.9), [cos(n) * 2.2, 0.5, sin(n) * 2.2], 0.42, 1.7, '#dcdfee'); }
    }
    // ---- Hur den mår ----
    // För varje ring de svingar sig igenom flammar den till.
    const flamma = flyger ? max(0, ...q.tand.map((n) => (n >= 0 ? exp(-n * 2.6) * klam(n / 0.06) : 0))) : 0;
    const pigg = exp(-vackt * 3.4) * klam(vackt / 0.14), klar = vaken === 3, mutter = lage === 'ligger' ? klam(1 - trumpen / 1.1) : 0, gaspar = !klar && vaken > 0 && vackt > 0.5 && vackt < 1.7, sover = !vaken;
    ljus = mot(ljus, [0, 0.34, 0.66, 1][vaken], dt, 5);
    slok = mot(slok, [0.62, 0.42, 0.2, 0][vaken] * (1 - pigg), dt, 7);
    const glad = lage === 'lyser' ? mjuk(q.t / 0.3) : 0, hog = flyger ? klam(abs(phi) / 0.8) : 0, humor: Humor = { slok: slok * (1 - mutter * 0.7), strack: (stracks = mot(stracks, max(pigg * 0.8, flamma * 0.7, mutter * 0.9, glad * (0.5 + 0.5 * sin(q.t * 9)), hog * 0.5), dt, 13)), andas: sin(t * (sover ? 1 : klar ? 2.2 : 1.4)) + (gaspar ? 1.4 * sin(klam((vackt - 0.5) / 1.2) * PI) : 0), vinkar: (vinks = mot(vinks, klar ? (lage === 'lyser' || lage === 'vantar' ? 0.8 : 0.35 + 0.5 * hog) : 0, dt, 7)), ...st?.humor };
    kudde.ljus.value = min(1, ljus * (0.92 + 0.08 * sin(t * 2.3)) + pigg * 0.4);
    // På långt håll växer den fram ur mörkret.
    kudde.dis.value = lage === 'ligger' ? mjuk(klam((nara - 38) / 17)) : 0;
    ansikte.g.visible = kudde.dis.value < 0.7;
    kudde.forma(humor, t);
    const e = h[echo], oppna: [number, number] = klar ? [1, 1] : gaspar ? [0, 0] : vaken === 2 ? [0.9, vackt < 2.4 ? 0.9 : 0.55] : vaken === 1 ? [vackt < 2.4 ? 1 : 0.6, 0] : mutter > 0.2 ? [0.35, 0] : [0, 0];
    const min_: Min = st?.min ?? (klar ? (glad > 0.2 && q.t < 1.4) || hog > 0.55 ? 'gapar' : 'glad' : gaspar ? 'gapar' : sover && !mutter ? 'lugn' : 'trumpen');
    ansikte.rita(t, dt, oppna, min_, { ljus: max(ljus, 0.1), sur: klar ? -0.8 : 0.35 + mutter * 0.65, blick: st?.blick ?? (flyger ? [-phi * 0.05, -0.09] : vaken ? [klam((e.x - x) * 0.012, -0.07, 0.07), -0.03] : [0, 0]) });
    // ---- Var den är ----
    // Den skakar av sig stoftet innan den stiger, och lägger sig bakåt när den tittar upp.
    const skakar = lage === 'lyser' ? klam(1 - abs(q.t - 1.25) / 0.45) : 0, hopp = lage === 'lyser' ? abs(sin(klam((q.t - 0.15) / 0.75) * PI)) * 0.7 : 0;
    g.position.set(x, y, z);
    g.rotation.y = vand;
    g.scale.setScalar(max(0.001, (st?.skala ?? 1) * hel));
    vantar = mot(vantar, +(lage === 'vantar'), dt, 2.5);
    iLuften = mot(iLuften, +flyger, dt, 3);
    gungar = mot(gungar, +klar, dt, 2.5);
    inre.position.y = -0.1 - slok * 0.12 - uppat * 0.36 + hopp + sin(t * 1.5) * 0.14 * vantar;
    inre.rotation.set(-uppat * 0.72 + 0.1 * iLuften, 0, sin(t * 34) * 0.045 * mutter + sin(q.t * 25) * 0.16 * skakar - phi * 0.32 + sin(t * 1.6) * 0.06 * gungar);
    glodu.value = (st ? 0.75 : ljus * ljus * 0.62) * (0.94 + 0.06 * sin(t * 2.3)) + pigg * 0.3 + flamma * 0.4;
    m.lampa.vid([x, y, z], (ljus * (klar ? 1 : 0.55) + pigg * 0.4) * hel);
    if (skakar > 0.3 && tick(t, dt)) for (let i = 0; i < 2; i++) { const n = slump(floor(t * 60), i) * 2 * PI; stoft.puff(a.set(x + cos(n) * 1.7, y + sin(n) * 1.5, z + 0.7), [cos(n) * 2.4, sin(n) * 1.5 + 0.4, 1.1], 0.26, 1.1, '#cfd2e3'); }
    // Snarkar den andas den ut lite stoft, och muttrar den fnyser den.
    if (sover && (drag -= dt) < 0) { drag = 0.16; if (cos(t) < -0.45) gnistor.skicka([x + sin(vand) * 1.2, y - 0.35, z + cos(vand) * 1.2], [sin(vand) * 0.6 + 0.2 * sin(t * 9), 0.5, cos(vand) * 0.6], 0.26, VITT, 1.9); }
    if (trumpen < dt * 1.5 && lage === 'ligger') for (const s of [-1, 1]) stoft.puff(a.set(x + sin(vand) * 1.3 + cos(vand) * s * 0.7, y + 0.1, z + cos(vand) * 1.3 - sin(vand) * s * 0.7), [cos(vand) * s * 1.6 + sin(vand), 0.7, cos(vand) - sin(vand) * s * 1.6], 0.34, 1.1, '#e6e8f4');

    // ---- Var Echo ska stå ----
    const sten = q.stenen, redo = q.redo && !vy.film, syns_ = marke.steg(redo && nara < 22 ? min(2, vaken) : null, dt), [ex, ez] = d.echo[marke.pa], tur = redo && !!sten?.stilla, framme = hypot(e.x - ex, e.z - ez) < 1.3;
    for (const n of [tass, krets.g.parent!]) n.position.x = ex, n.position.z = ez;
    tass.visible = syns_ > 0.03;
    tass.scale.setScalar(max(0.001, syns_));
    kretsen.z = ez;
    krets.rita(t, dt, { visa: tur && !framme && marke.pa === min(2, vaken), nara: true });
    v.u.styrka.value = mot(v.u.styrka.value, redo && vaken === 1 ? 1 : 0, dt, 3);
    v.u.tat.value = mot(v.u.tat.value, sten?.stilla && vaken === 1 ? 1 : 0, dt, 6);
    // Genom gluggen sugs glittret ut, tills stenen sitter där.
    if (redo && vaken === 1 && v.u.tat.value < 0.5) for (let i = 0; i < 5; i++) { const f = (t * 0.55 + i / 5) % 1, n = i * 1.3 + t * 0.4, bort = (1 - f) * 2.6; gnistor.lagg(v.x - sin(v.v) * bort + cos(n) * bort * 0.4, v.y + 0.2 + sin(n) * bort * 0.35, v.z - cos(v.v) * bort, 0.26, SKALLJUS, sin(f * PI) * 0.9); }

    // ---- Svansen ----
    const hanger = lage === 'stiger' || lage === 'vantar' || flyger || (lage === 'klar' && q.t < 1.6);
    langd = lage === 'klar' ? mot(langd, 0, dt, 3.4) : lage === 'stiger' ? mjuk((q.t - 0.5) / 1.6) : hanger ? 1 : 0;
    const c = cos(-phi), s = sin(-phi);
    slingor.forEach((sl, i) => {
      const sida = i ? 1 : -1, haller = q.tag[i] > 0, o = oglor[i], k = r.v.typer[i].kropp;
      sl.m.visible = langd > 0.02;
      upp[i].rita(t, dt, lage === 'vantar' && !haller && !vy.film ? d.tar[i] : null, hypot(h[i].x - d.tar[i][0], h[i].z - d.tar[i][1]) < 1.5);
      o.visible = langd > 0.3 && (haller || lage === 'vantar' || lage === 'stiger');
      if (!sl.m.visible) return;
      // Slingan ligger runt magen på den som hänger i den. Annars väntar den i luften över tassen.
      if (haller) {
        const f = hundar[i].f.g;
        b.set(0, k.hojd * 0.5, -0.05).applyQuaternion(f.quaternion).add(f.position);
        andar[i].lerp(b, forst ? 1 : min(1, dt * (6 + q.tag[i] * 40)));
        if (q.tag[i] > 0.6 || flyger) andar[i].copy(b);
        o.quaternion.slerp(f.quaternion, min(1, dt * 14));
      } else {
        b.set(d.tar[i][0], 1.15 + sin(t * 1.5 + i * 2) * 0.12 + (1 - langd) * 5, d.tar[i][1]);
        if (lage === 'klar') b.set(x, y - 1.6, z);
        andar[i].lerp(b, forst ? 1 : min(1, dt * 7));
        o.rotation.set(0.25 * sin(t * 1.1 + i), 0.35 * sida, 0.1 * sin(t * 1.4 + i));
      }
      o.position.copy(andar[i]);
      o.scale.setScalar(max(0.01, langd) * (haller ? 1 : 1.12 + 0.05 * sin(t * 3 + i)));
      a.set(sida * 0.62, -1.52, 0.1);
      a.set(a.x * c + a.y * s * -1, a.x * s * -1 + a.y * c, a.z).add(g.position);
      const topp = b.copy(andar[i]);
      topp.y += k.radie * 1.12;
      // Mitten på slingan släpar efter.
      const mal = a.clone().lerp(topp, 0.5);
      mal.z += flyger ? min(0.7, q.fart * 0.13) : 0.12;
      mal.x += sida * (flyger ? 0.1 : 0.28) + sin(t * 1.9 + i) * 0.08;
      if (forst) mitten[i].copy(mal);
      mitten[i].lerp(mal, min(1, dt * 8));
      const farg = i ? GULT : BLATT, cc = new THREE.Color();
      sl.satt(kurvan([a.clone(), mitten[i].clone(), topp.clone()], 28), (f) => 0.13 + 0.15 * sin(f * PI) + 0.03 * sin(f * 21 - t * 5), (f) => [cc.copy(CITRON).lerp(farg, mjuk((f - 0.25) / 0.7)), langd * (0.75 + 0.25 * sin(f * PI))], kam.position);
      if (flyger && tick(t, dt) && slump(floor(t * 60), i) > 0.4) gnistor.skicka([topp.x, topp.y, topp.z], [(slump(floor(t * 60), i + 2) - 0.5) * 0.8, -0.3, 1.4], 0.26, i ? GULT : BLATT, 1.2);
    });
    forst = false;
    // Släpet efter stjärnan böjer sig bakåt ju fortare den far.
    slap.m.visible = langd > 0.02 || lage === 'klar';
    if (slap.m.visible) {
      const fart = lage === 'klar' ? 3 : flyger ? q.fart : 0, l = (st ? st.svans ?? 1 : max(langd, lage === 'klar' ? 1 : 0)) * hel;
      slapp.forEach((n, i) => { const f = i / 21; n.set(x + sin(f * 5 - t * 2.4) * 0.34 * f - s * f * 2.2, y - 1.1 - f * 3.1 * l * (1 - min(0.55, fart * 0.09)) + sin(f * 7 - t * 3) * 0.16 * f, z + 0.12 + f * f * fart * 0.72); });
      slap.satt(slapp, (f) => (0.75 - 0.2 * f + 0.16 * sin(f * 9 - t * 2.6)) * l, (f) => [CITRON, l * 0.62 * (1 - f) ** 1.3 * mjuk(f * 7)], kam.position);
    }
    if ((flyger || (lage === 'klar' && prick < 0.5)) && tick(t, dt)) for (let i = 0; i < 2; i++) { const n = slump(floor(t * 60), i + 9) * 2 * PI; gnistor.skicka([x + cos(n) * 1.7, y + sin(n) * 1.5 - 0.3, z + 0.4], [cos(n) * 0.5, sin(n) * 0.5 - 0.25, 1.9], 0.34, i ? CITRON : VITT, 1.5); }
    for (let i = 0; i < 7 && ljus > 0.3; i++) { const n = t * (0.35 + i * 0.03) + i * 0.9, R = (2.7 + 0.5 * sin(t * 0.8 + i * 2)) * hel; gnistor.lagg(x + cos(n) * R, y + sin(n * 1.3) * 1.9 * hel, z + sin(n) * R * 0.6, 0.34 * hel, i % 2 ? CITRON : VITT, ljus * (0.45 + 0.45 * sin(t * 2.4 + i * 1.7))); }

    // ---- De små stjärnorna kommer och hälsar när den stora lyser ----
    barn.forEach(({ b: n, p }, i) => {
      const med = klar && !st && (lage !== 'lyser' || q.t > 0.9);
      n.g.visible = med;
      if (!med) return void (barn[i].klar = false);
      const w = t * 0.9 + i * PI, R = (3.5 + i * 0.4) * hel;
      // Platsen räknas från den stora, och hela varvet ligger bakom den. Annars blir de efter i farten och far rakt igenom ansiktet.
      a.set(sin(w) * R, (0.9 + 1.1 * sin(t * 1.3 + i * 2) + i * 0.5) * hel, cos(w) * 0.8 - 1.9);
      n.g.scale.setScalar(max(0.001, hel));
      if (!barn[i].klar) (barn[i].klar = true), p.copy(a).add(b.set(i ? 9 : -9, 9, -5));
      p.lerp(a, min(1, dt * 2.6));
      n.g.position.set(x, y, z).add(p);
      n.g.rotation.set(0, klam(-sin(w) * 0.5, -0.5, 0.5), sin(t * 2.2 + i) * 0.16);
      n.rita(t, dt, true);
    });
  });
  return ut;
}
