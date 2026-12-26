import * as THREE from 'three';
import { INST } from '../../installningar';
import { BLACK, PLATTOR, STAMPLAR } from '../../regler/kontor/blacket';
import { boll, cyl, glsl, ihop, lada, malatMaterial, pa, piller, prick, ring, slump, svarv, utanSkugga } from '../former';
import { VEMFARG } from '../ringar';
import { Rep } from '../slang';
import { knappover, lagg, mot, nara, Tassplats, type Del, type Scen } from './del';
import { K, P, stall, type G } from './form';
import { hundprick } from './kopiavy';
import { Samling } from './samling';

/** Ljuset i kopiatorn: en mjuk strimma som sveper under glaset. Runt om syns bara ett svagt sken på golvet. */
function svepljuset() {
  const x = { value: -9 }, m = new THREE.Mesh(new THREE.PlaneGeometry(PLATTOR.x * 2 + 4.4, 4.4).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { x },
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float x;varying vec2 vP;
void main(){float r=length(vec2(abs(vP.x)-${PLATTOR.x.toFixed(2)},vP.y)),glas=1.-smoothstep(1.,1.12,r),d=abs(vP.x-x),runt=max(0.,1.-r/2.2);
float a=glas*(1.1*exp(-d*d*16.)+.45*exp(-d*d*1.6))+(1.-glas)*runt*runt*.7*exp(-d*d*.7);
if(a<.01)discard;gl_FragColor=vec4(vec3(1.,.93,.66)*a,1.);
#include <colorspace_fragment>
}`,
  }));
  m.position.y = 0.15;
  m.renderOrder = 3;
  return { m, x };
}
/** Den första halvan av finalen: glasplattorna som byter storlek på hundarna, bläckdammen mellan sina bänkar och de tre stora stämplarna. */
const { sin, cos, max, min } = Math, BLA = VEMFARG.skall, GUL = VEMFARG.klibb, B = 8.4, MITT = (BLACK.z0 + BLACK.z1) / 2, LANGD = BLACK.z0 - BLACK.z1, HOGT = 17;
const BLACKET = '#2f3f9e';
/** En bläckflaska med kork och etikett. */
const flaska = (r: number, h: number, f: string, kork: string = K.mork): G => ihop([svarv([[0, 0], [r, 0], [r * 1.04, h * 0.1], [r, h * 0.62], [r * 0.45, h * 0.8], [r * 0.45, h * 0.92], [0, h * 0.92]], f, 26), pa(cyl(r * 0.54, r * 0.5, h * 0.24, kork, 18), 0, h * 1, 0), pa(cyl(r * 1.05, r * 1.05, h * 0.3, '#fff6e2', 26), 0, h * 0.36, 0), pa(boll(r * 0.3, f, 12), 0, h * 0.36, r * 0.96, [0, 0, 0], [1, 1, 0.25])]);
/** Stämpeln: ett handtag av trä, ett hus och en gummiplatta. */
const stampeln = (n: number): G[] => {
  const f = ['#e2574c', '#3f9c86', '#e9a93c'][n], b = B - 0.5;
  return [pa(lada(b, 0.3, STAMPLAR.d, '#4a4560', 0.08), 0, 0.15, 0), pa(lada(b + 0.1, 0.62, STAMPLAR.d + 0.12, '#d8a56c', 0.14), 0, 0.6, 0), pa(lada(b - 1, 0.3, STAMPLAR.d - 0.3, '#b98350', 0.1), 0, 1.02, 0), pa(svarv([[1.1, 0], [0.62, 0.5], [0.5, 1], [0.78, 1.6], [0.7, 2.1], [0.3, 2.4], [0, 2.4]], f, 30), 0, 1.1, 0), pa(piller(0.26, 9, K.metall), 0, 7.6, 0),
    // Märket på framsidan: en tass, samma som stämpeln trycker.
    pa(cyl(0.3, 0.3, 0.06, '#fff6e2', 24), 0, 0.6, STAMPLAR.d / 2 + 0.07, [P / 2, 0, 0], [1.6, 1, 0.86]), pa(boll(0.12, BLACKET, 12), 0, 0.53, STAMPLAR.d / 2 + 0.1, [0, 0, 0], [1.2, 0.9, 0.3]), ...[-1.4, -0.5, 0.5, 1.4].map((x) => pa(boll(0.05, BLACKET, 8), x * 0.12, 0.71 - x * x * 0.02, STAMPLAR.d / 2 + 0.11, [0, 0, 0], [1, 1.2, 0.4]))];
};

export function blacket({ vy, pensel, k, liten, stor }: Scen): Del {
  const q = k.blacket, u = { plask: { value: new THREE.Vector4(0, 0, 0, 9) } };
  // Dammen: mörkblått bläck med ljusa virvlar och ringar där stämplarna slår.
  const yta = new THREE.Mesh(new THREE.PlaneGeometry(B + 0.4, LANGD + 0.3, 1, 1).rotateX(-P / 2).toNonIndexed(), malatMaterial('blackdammen', `
{vec2 p=vRum;float t=tid*.22,v=n3(vec3(p*.5+vec2(t,-t*.6),t*.6)),w=n3(vec3(p*1.2+v*2.2+vec2(-t,t),4.));
vec3 f=mix(${glsl('#26327f')},${glsl('#32429f')},smoothstep(.45,.5,v));f=mix(f,${glsl('#4a60c4')},smoothstep(.63,.66,w));f=mix(f,${glsl('#93a8f0')},smoothstep(.77,.795,w));
float k=min(min(${BLACK.z0.toFixed(1)}-p.y,p.y-(${BLACK.z1.toFixed(1)})),${(B / 2).toFixed(1)}-abs(p.x));f=mix(f,${glsl('#7f95e6')},1.-smoothstep(.16,.21,k+.3*n3(vec3(p*1.3,tid*.3))));
float d=abs(p.y-plask.z)-.75,r=plask.w*6.;f=mix(f,${glsl('#aebcf5')},(1.-smoothstep(.1,.2,abs(d-r)))*(1.-smoothstep(.5,.8,plask.w)));
diffuseColor.rgb=f;}`, { huvud: 'uniform vec4 plask;\n', uniformer: u }));
  yta.receiveShadow = true;
  yta.position.set(0, -0.1, MITT);
  vy.rot.add(yta);
  vy.bitar.push({ g: yta, z: MITT, d: LANGD });
  // Bänkarna längs sidorna, med flaskor, pennor och stämpeldynor. Den stora flaskan har vält och runnit ut.
  const bank = 14 - B / 2;
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const l = LANGD / 4, z = BLACK.z0 - l * (i + 0.5), x = s * (B / 2 + bank / 2);
      pensel.stort(z, pa(lada(bank, 1.1, l - 0.06, i % 2 ? '#e8d2b0' : '#dfc39a', 0.12), x, 0.3, z), pa(lada(0.3, 0.2, l - 0.06, '#5d6884', 0.08), s * (B / 2 + 0.1), 0.88, z));
      for (let j = 0; j < 3; j++) {
        const n = i * 3 + j + (s > 0 ? 40 : 0), px = s * (B / 2 + 1.3 + j * 2.9 + slump(n) * 0.7), pz = z + (slump(n, 2) - 0.5) * 1.8, f = [BLACKET, '#c8475a', '#3f9c86', '#e9a93c', '#8a62b8'][n % 5];
        if (n % 4 === 3) pensel.stort(pz, pa(lada(1.9, 0.3, 1.3, '#4a4560', 0.1), px, 1, pz, [0, slump(n, 3), 0]), pa(lada(1.6, 0.1, 1, f, 0.05), px, 1.17, pz, [0, slump(n, 3), 0]));
        else pensel.stort(pz, stall(flaska(0.62 + slump(n, 4) * 0.3, 1.5 + slump(n, 5) * 1.1, f, n % 2 ? K.mork : '#d8a56c'), px, 0.85, pz, slump(n, 6) * 0.6));
      }
    }
  }
  const zf = BLACK.z0 - 1.1;
  pensel.stort(zf, pa(flaska(1, 3, BLACKET), -B / 2 - 2.9, 1.86, zf, [0, 0, -P / 2]), pa(svarv([[0, 0], [0.7, 0], [1, 0.03], [0.5, 0.07], [0, 0.07]], BLACKET, 24), -B / 2 - 0.35, 0.96, zf, [0, 0, 0], [0.9, 1, 1.1]), pa(piller(0.34, 1.1, BLACKET), -B / 2 + 0.16, 0.45, zf));
  for (const z of [BLACK.z0 + 0.12, BLACK.z1 - 0.12]) pensel.stort(z, pa(lada(B + 0.5, 0.2, 0.42, '#5d6884', 0.08), 0, 0, z));

  // Stämplarna, med en blå hake i kolven och en gul ring i ett rep som går över trissan i taket.
  const s = new Samling(0.055), stampel = STAMPLAR.z.map((z, n) => s.lagg(vy, stampeln(n), 0, 0, z));
  const hake = STAMPLAR.z.map((z) => s.lagg(vy, [pa(lada(1.5, 0.26, 0.26, BLA, 0.09), 0.7, 0, 0), pa(cyl(0.24, 0.24, 0.34, K.mork, 16), 0, 0, 0, [P / 2, 0, 0]), pa(boll(0.2, '#fff6e2', 12), 1.55, 0, 0)], -B / 2 - 0.3, 4.4, z + 0.55));
  const ringar = STAMPLAR.z.map((z) => s.lagg(vy, [pa(ring(0.3, 0.09, GUL), 0, 0, 0), pa(boll(0.13, K.metall, 10), 0, 0.36, 0)], 2.5, 2.4, z + 1.15));
  // Vågen som rullar ut när en stämpel slår ner: en lång mjuk rygg med en ljus kam.
  const vagform = (): G[] => [pa(cyl(1, 1, B - 0.1, '#4a60c4', 20), 0, 0, 0, [0, 0, P / 2], [0.5, 1, 0.62]), pa(cyl(1, 1, B - 0.3, '#aebcf5', 14), 0, 0.42, 0.12, [0, 0, P / 2], [0.16, 1, 0.2])];
  // Kommer nästa våg innan den förra har runnit ut sjunker den förra där den är.
  const [vag, forra] = [0, 1].map(() => s.lagg(vy, vagform(), 0, -9, MITT, 0.03));
  let vagsist = 0, vaghog = 0, kvar = 0;
  const drar = [0, 0, 0];
  s.bygg(vy, MITT, LANGD + 24);
  STAMPLAR.z.forEach((z) => pensel.stort(z, ...[-1, 1].map((v) => pa(lada(0.5, 4.9, 0.6, '#5d6884', 0.12), v * (B / 2 + 0.36), 2.85, z))));
  const rep = STAMPLAR.z.map((z) => { const r = new Rep(0.055, 10); utanSkugga(r.g); vy.rot.add(r.g); vy.bitar.push({ g: r.g, z, d: 4 }); return r; });

  // Plattorna i golvet: tjockt glas i en ram, med hunden så stor som den blir.
  const glasen = PLATTOR.z.flatMap((z, p) => [-1, 1].map((v) => {
    const x = v * PLATTOR.x, f = v < 0 ? BLA : GUL, r = p ? (v < 0 ? 0.34 : 0.62) : v < 0 ? 0.66 : 0.2;
    pensel.stort(z, pa(cyl(1.28, 1.34, 0.1, '#5d6884', 36), x, 0.03, z), pa(ring(1.16, 0.07, f, P * 2, [7, 40]), x, 0.09, z, [P / 2, 0, 0]));
    return lagg(vy, [cyl(1.1, 1.1, 0.05, '#dff3f6', 34), ...hundprick(r, f).map((g) => pa(g, 0, 0.035, 0, [-P / 2, 0, 0]))], x, 0.08, z, { kant: 0, skugga: false });
  }));
  PLATTOR.z.forEach((z) => pensel.smatt(z, pa(lada(1.6, 0.05, 0.3, '#5d6884', 0.02), 0, 0.03, z), ...[-0.4, 0, 0.4].map((x) => prick(new THREE.Vector3(x, 0.06, z), new THREE.Vector3(0, 1, 0), 0.07, K.mint))));
  const ljus = svepljuset();
  vy.rot.add(ljus.m);
  const tassar = PLATTOR.z.flatMap((z) => (['skall', 'klibb'] as const).map((vem, i) => new Tassplats(vy, vem, (i ? 1 : -1) * PLATTOR.x, 0.12, z, 'klick', 1.02, 0.01)));
  const knappar = [knappover(vy, 'skall', -1.3, 0, 0, 0.62), knappover(vy, 'klibb', 1.3, 0, 0, 0.62)], upp = knappover(vy, 'klibb', 0, 0, 0, 0.6);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), lyft = STAMPLAR.z.map((_, n) => +q.fast[n]), sedan = [9, 9, 9], hojder = [1, 1, 1], hakar = [0.5, 0.5, 0.5];
  return { rita(_, t, dt) {
    if (!nara(vy, PLATTOR.z[0] + 8, PLATTOR.z[1] - 6)) return void ([...tassar].forEach((m) => (m.g.visible = false)), [...knappar, upp].forEach((m) => (m.g.visible = false)), (ljus.m.visible = false));
    const H = vy.v.hundar, L = H[liten], behov = q.klar && vy.v.moment()?.id !== 'jalusin' ? -1 : q.behov;
    u.plask.value.w += dt;
    STAMPLAR.z.forEach((z, n) => {
      sedan[n] += dt;
      lyft[n] = q.fast[n] && q.forbi[n] ? min(1, lyft[n] + dt * 1.5) : 0;
      // Så länge haken bara håller på nåder sjunker stämpeln och skakar mer och mer.
      const slinter = q.fast[n] && !q.forbi[n] ? q.slinter[n] : 0;
      // Fastnar den på väg ner dras den upp till haken, i stället för att stå där på en gång.
      hojder[n] = q.fast[n] ? min(1, hojder[n] + dt * 2.6) : q.hojd(n);
      const y = -0.12 + hojder[n] * STAMPLAR.y - 0.3 * slinter * slinter + sin(t * 34) * 0.035 * slinter + lyft[n] * lyft[n] * (3 - 2 * lyft[n]) * (HOGT - STAMPLAR.y), dar = !q.fast[n] && q.hojd(n) === 1 ? 0 : 1;
      stampel[n].position.set(0, y + (q.hojd(n) === 1 && !q.fast[n] ? sin(t * 26) * 0.015 : 0), z);
      // Där uppe är den borta, så att kameran får plats.
      stampel[n].visible = lyft[n] < 1;
      const drag = sedan[n] < 0.8 ? sin(min(1, sedan[n] / 0.8) * P) : 0;
      drar[n] = mot(drar[n], drag, 22, dt);
      ringar[n].position.set(2.5, 2.5 - drar[n] * 1.1 + sin(t * 2 + n) * 0.03 + lyft[n] * lyft[n] * 14, z + 1.15);
      hakar[n] = mot(hakar[n], q.fast[n] ? 1.1 - slinter * 0.6 : dar ? 0.5 : -0.12, 24, dt);
      hake[n].rotation.z = lyft[n] * 1.5 + (1 - lyft[n]) * hakar[n] + (sedan[n] < 0.4 ? sin(sedan[n] * 40) * 0.12 : 0);
      rep[n].satt(a.copy(ringar[n].position).setY(ringar[n].position.y + 0.42), b.set(2.5, 19, z + 1.15), 0);
    });
    // Vågen reser sig ur bläcket och lägger sig igen när den har kommit en bit.
    const w = q.vagen, bort = w.z - STAMPLAR.z[min(2, q.nasta)] - STAMPLAR.d / 2, hog = w.pa ? w.hog * min(1, max(0, bort) / 0.7) * min(1, max(0, 6.5 - bort) / 2) : 0;
    if (w.z < vagsist - 1 && vaghog > 0.05) (kvar = vaghog), forra.position.set(0, 0, vagsist);
    (vagsist = w.z), (vaghog = hog), (kvar = max(0, kvar - dt * 3.5));
    forra.visible = kvar > 0.02;
    forra.position.y = -0.62 + kvar * 0.5;
    forra.scale.set(1, 0.4 + kvar * 0.6, 1);
    vag.visible = hog > 0.02;
    vag.position.set(0, -0.62 + hog * 0.5, w.z);
    vag.scale.set(1, 0.4 + hog * 0.6, 1);
    // Knapparna syns när stämpeln är högst upp: tryck nu, båda två. Hennes syns också när vågen kommer, för då ska hon hålla i sig.
    const n = q.nasta, nu = q.vid && n < 3 && q.hojd(n) === 1, hall = q.rider && w.pa && w.hog === 1 && w.missar < INST.kontor.blacket.vag.sista && L.z - w.z < 2.4 && L.z > w.z - 0.4;
    knappar.forEach((m, i) => { if (i && hall) m.g.position.set(L.x + 1.5, L.y + 3, L.z + 0.6); else m.g.position.set(i ? 1.35 : -1.35, 3.1, STAMPLAR.z[min(2, n)] + 1); m.rita(t, dt, nu || (!!i && hall), nu || q.haller); });
    const redo = !q.klar && !q.rider && q.jatte && behov < 0 && L.z > BLACK.z0 - 1;
    upp.g.position.set(L.x, L.y + 2.9, L.z);
    upp.rita(t, dt, redo, redo && Math.hypot(H[stor].x - L.x, H[stor].z - L.z) < 2.4);
    tassar.forEach((m, i) => { m.g.visible = true; const p = i >> 1, h = H[i % 2 ? stor : liten], dit = q.platta(h, (i % 2 ? stor : liten) as 0 | 1) === p; m.rita(t, dt, behov === p, dit, false, q.ihop.sedan[i % 2 ? stor : liten] < 0.35 ? 1 : 0); });
    // Ljuset sveper från vänster till höger under båda.
    const p = q.svep[1] < 1 ? 1 : 0, f = q.svep[p];
    ljus.m.visible = f < 0.8;
    ljus.m.position.z = PLATTOR.z[p];
    ljus.x.value = -4.2 + min(1, f / 0.75) * 8.4;
    glasen.forEach((g, i) => { const pp = i >> 1, fs = q.svep[pp]; g.position.y = mot(g.position.y, q.platta(H[i % 2 ? stor : liten], (i % 2 ? stor : liten) as 0 | 1) === pp || fs < 0.8 ? 0.05 : 0.08, 14, dt); });
  }, handelse(vy_, h) {
    const w = vy_.varld;
    if (h.typ === 'kontor:hakskall' || h.typ === 'kontor:hakdrag') sedan[q.nasta % 3] = 0;
    if (h.typ === 'kontor:dunk') u.plask.value.set(0, 0, h.z, 0);
    if (!w) return;
    if (h.typ === 'kontor:dunk') { if (vy.v.hundar.some((d) => Math.abs(d.z - h.z) < 14)) vy_.stot(0.18); for (let i = 0; i < 8; i++) w.kasta((i - 3.5) * 0.95, 0.1, h.z + 0.9, (slump(i) - 0.5) * 2, 2 + slump(i, 2) * 2.4, 1 + slump(i, 3) * 2, i % 3 ? '#4a60c4' : '#93a8f0', 0.8); }
    if (h.typ === 'kontor:stampelfast') { sedan[h.nr ?? 0] = 0; vy_.stot(0.35); for (let i = 0; i < 12; i++) w.kasta((slump(i) - 0.5) * 6, 3.4, h.z, (slump(i, 2) - 0.5) * 4, 2 + slump(i, 3) * 3, 2, i % 2 ? BLA : GUL, 1); }
    if (h.typ === 'kontor:vagtraff') { vy_.stot(0.25); for (let i = 0; i < 16; i++) w.kasta(h.x + (slump(i) - 0.5) * 2.4, 0.2, h.z, (slump(i, 2) - 0.5) * 5, 3 + slump(i, 3) * 3.5, 1 + slump(i, 4) * 2.5, i % 3 ? '#4a60c4' : '#93a8f0', 0.9); }
    if (h.typ === 'kontor:hakslinter') for (let i = 0; i < 6; i++) w.kasta(-B / 2 + 0.6, 4.4, h.z + 0.6, 1 + slump(i) * 2, 1 + slump(i, 2) * 2, (slump(i, 3) - 0.5) * 2, i % 2 ? BLA : '#fff6e2', 0.7);
    if (h.typ === 'kontor:blackplums') { w.puff(h.x, 0.2, h.z, '#6f86e0', 8, 2); for (let i = 0; i < 14; i++) w.kasta(h.x, 0.1, h.z, cos(i * 2.4) * 2.6, 3 + slump(i, 2) * 4, sin(i * 2.4) * 2.6 + 1, i % 3 ? BLACKET : '#7f95e6', 1); }
    if (h.typ === 'kontor:svep') for (let i = 0; i < 6; i++) w.puff((i - 2.5) * 1.1, 0.4, h.z, '#fffbe0', 2, max(1, i % 3));
  } };
}
