import * as THREE from 'three';
import { boll, glsl, ihop, kantad, kontur, malatMaterial, pa, slump } from './former';
import { manga } from './gardsdjur';
import { manfarg, type Markbit } from './manmark';
import { fallet, Meteorer, svalnar } from './meteorvy';
import { nat } from './mjuk';
import { VEMFARG } from './ringar';
import { CITRON, Jamn, klam, malad, manton, mjuk, mot, SKALLJUS, tick, VITT, type Man } from './rymdform';

/**
 * Dalen som månbilen kör genom: lamporna vid kratrarnas kanter, ringarna av stjärnor, stenregnet och den stora flisan av månberg som blir en ramp.
 * Lamporna ligger infällda i marken. De tänds från sidorna in mot mitten, och när den mittersta lyser är det dags för Echo.
 */
type G = THREE.BufferGeometry;
const { sin, cos, PI, abs, max, min, hypot, floor, exp, atan } = Math;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** En liten rundad stjärna, tjockast på mitten. */
export function stjarnform(r: number, n = 20): G {
  const udd = (a: number) => 0.58 + 0.42 * (0.5 + 0.5 * cos(5 * a)) ** 1.3, P: number[] = [], I: number[] = [], UT = 6;
  for (let s = 0; s <= UT; s++) for (let k = 0; k < n; k++) { const v = (s / UT) * PI, a = (k / n) * 2 * PI, q = max(0.01, sin(v)) ** 0.8 * udd(a); P.push(sin(a) * q * r, cos(a) * q * r, cos(v) * r * 0.36); if (s < UT) I.push(s * n + k, s * n + ((k + 1) % n), (s + 1) * n + k, s * n + ((k + 1) % n), (s + 1) * n + ((k + 1) % n), (s + 1) * n + k); }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)).setIndex(I);
  g.computeVertexNormals();
  return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length).fill(1), 3));
}

/** Flisan av månberg som blir rampen. Den vrids runt sin nära kant: ovansidan ligger på noll och går bort från kameran. Den målas som marken. */
function flisan(bred: number, langd: number): G {
  const L = langd + 0.5, kant = (x: number, z: number) => { const v = 0.5 * sin(z * 0.9 + 1) + 0.35 * sin(z * 2.3), b = bred - 0.5 + (x > 0 ? v : -0.4 * sin(z * 1.3)) * 0.8, fram = 0.35 * sin(x * 0.7) + 0.2 * sin(x * 1.9); return min(b - abs(x), -z + 0.02, z + L + fram); };
  const djup = (x: number, z: number) => 0.32 + 0.85 * klam(-z / L) + 0.16 * sin(x * 1.1 + z * 0.8) + 0.1 * sin(x * 2.7 - z * 1.7);
  const falt = (x: number, y: number, z: number) => { const k = kant(x, z), a = max(0, 0.22 - k), b = y > -0.2 ? max(0, y + 0.22) : 0; return max(hypot(a, b) - 0.22, -y - djup(x, z), -k); };
  const g = nat(falt, [[-bred - 0.7, -1.8, -L - 0.9], [bred + 0.7, 0.3, 0.3]], 0.24), p = g.attributes.position, man = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = kant(x, z), under = klam((-y - 0.12) / 0.5);
    man.set([under > 0 ? 0.3 + under : -max(0, min(k, z < -L + 1.5 ? k : 9)), under * 0.72], i * 2);
  }
  g.setAttribute('man', new THREE.BufferAttribute(man, 2)).setAttribute('kontur', g.attributes.normal);
  return g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
}

export function dalen(m: Man, bitar: Markbit[]) {
  const { vy, r, gnistor, stoft } = m, b = r.bilen, { d } = b, { dal, ramp } = d, I = d.stenar;
  // ---------- Marken som får en ny krater ----------
  const nya = bitar.filter((q) => q.sen), sist = nya.map(() => -1);

  // ---------- Lamporna i marken ----------
  const RAD = [-3, -2, -1, 0, 1, 2, 3], N = b.hopp.length * RAD.length;
  const lampform = ihop([kantad(pa(boll(0.3, '#8b8ea9', 18), 0, 0, 0, [0, 0, 0], [1, 0.16, 0.74])), kantad(pa(boll(0.22, '#ffffff', 16), 0, 0.03, 0, [0, 0, 0], [1, 0.17, 0.72]), 0)]), lys = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  lampform.setAttribute('lys', lys);
  const lampor = new THREE.InstancedMesh(lampform, malatMaterial('dallampa', `float glas=smoothstep(.72,.8,min(vColor.r,min(vColor.g,vColor.b)));vec3 av=${glsl('#5f7bb5')},pa=mix(${glsl(VEMFARG.skall)},${glsl('#e8f6ff')},smoothstep(.35,1.,vLys));diffuseColor.rgb=mix(diffuseColor.rgb,mix(av,pa,smoothstep(0.,.4,vLys)),glas);totalEmissiveRadiance+=pa*glas*vLys*.9;`, { huvud: 'varying float vLys;\n', horn: ['attribute float lys;varying float vLys;\n', 'vLys=lys;'] }), N), lampkant = new THREE.InstancedMesh(lampform, kontur(0.03), N);
  lampkant.instanceMatrix = lampor.instanceMatrix;
  // Pelaren av ljus över en tänd lampa.
  const pelare = new THREE.CylinderGeometry(0.34, 0.16, 1, 14, 1, true).translate(0, 0.5, 0), sken = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  pelare.setAttribute('sken', sken);
  const ljus = new THREE.InstancedMesh(pelare, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'attribute float sken;varying float vF,vS;varying vec3 vN,vV;void main(){vF=position.y;vS=sken;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: `varying float vF,vS;varying vec3 vN,vV;void main(){float k=abs(dot(normalize(vN),normalize(vV)));gl_FragColor=vec4(mix(${glsl('#cfeaff')},${glsl(VEMFARG.skall)},vF),vS*smoothstep(0.,.8,k)*pow(1.-vF,1.6)*.75);
#include <colorspace_fragment>
}`,
  }), N);
  ljus.renderOrder = 4;
  for (const q of [lampor, lampkant, ljus]) (q.frustumCulled = false), vy.rot.add(q);
  lampor.receiveShadow = true;
  const tand = new Array<number>(N).fill(0), upp = new Array<number>(N).fill(0);

  // ---------- Ringarna av stjärnor ----------
  const stjarnor: { n: number; a: number; s: number }[] = [];
  d.ringar.forEach(([, , , R], n) => { const antal = R > 2 ? 20 : 14; for (let i = 0; i < antal; i++) stjarnor.push({ n, a: (i / antal) * 2 * PI, s: (R > 2 ? 0.34 : 0.27) * (i % 2 ? 0.72 : 1) }); });
  const st = manga(vy, stjarnform(1), stjarnor.length, 0.16);
  st.m.material = malatMaterial('ringstjarna', `diffuseColor.rgb=mix(${glsl('#ffc233')},${glsl('#fff3a0')},smoothstep(-.7,.7,vQ.y+vQ.z));totalEmissiveRadiance+=diffuseColor.rgb*.42;`);
  for (const q of [st.m, st.k]) (q.frustumCulled = false), vy.rot.add(q);
  const bort: number[] = d.ringar.map((_, n) => (b.tagna.has(n) || b.lage === 'klar' ? 9 : -1));

  // ---------- Rampen och stenarna ----------
  const berg = new THREE.Group(), flisa = new THREE.Mesh(flisan(ramp.bred, ramp.langd), manfarg), flislinje = new THREE.Mesh(flisa.geometry, kontur(0.055));
  flisa.castShadow = flisa.receiveShadow = true;
  berg.add(flisa, flislinje);
  berg.position.set(0, dal.golv, ramp.z);
  vy.rot.add(berg);
  const HOJ = atan(ramp.hojd / ramp.langd), regn = new Meteorer(16), rampjamn = new Jamn(r, () => [b.rampen]), falljamn = new Jamn(r, () => [...b.fall]);
  vy.rot.add(regn.g);
  /** Sprickorna runt rampen och de små stenarna som kastas upp när något slår ner. */
  const skrap = Array.from({ length: 26 }, () => ({ p: V(), v: V(), t: 9, s: 0, vrid: 0 })), bitarna = manga(vy, malad(nat((x, y, z) => hypot(x, y * 1.2, z) - 0.8 - 0.12 * sin(x * 4 + 1) - 0.1 * sin(y * 5 + z * 3), [[-1.2, -1.2, -1.2], [1.2, 1.2, 1.2]], 0.24), (x, y, z) => manton(0.4 - y * 0.6, x, y, z, new THREE.Color())), skrap.length, 0.12);
  for (const q of [bitarna.m, bitarna.k]) (q.frustumCulled = false), vy.rot.add(q);
  let skrapnr = 0;
  const kasta = (x: number, y: number, z: number, antal: number, kraft: number, s: number) => { for (let i = 0; i < antal; i++) { const k = skrapnr++, q = skrap[k % skrap.length], a = i * 2.4 + z; q.p.set(x + sin(a) * s * 2, y + 0.2, z + cos(a) * s * 2); q.v.set(sin(a) * kraft * (0.4 + slump(k, 1) * 0.6), kraft * (0.8 + slump(k, 2) * 0.7), cos(a) * kraft * (0.4 + slump(k, 3) * 0.6)); q.t = 0; q.s = s * (0.5 + slump(k, 4) * 0.8); q.vrid = a; } };

  const o = new THREE.Object3D(), slagit = I.map((_, n) => b.slog[n] >= 0), avst = { v: 0 };
  let langt = 0;
  m.efter.push((_bild, t, dt) => {
    const mitt = (r.v.hundar[0].z + r.v.hundar[1].z) / 2, nara = mitt < dal.fram + 40 && mitt > dal.bak - 20;
    for (const q of [lampor, lampkant, ljus, st.m, st.k, berg, regn.g, bitarna.m, bitarna.k]) q.visible = nara;
    if (!nara) return;
    const kor = b.lage === 'kor';
    // Kratern som stenen slår upp växer fram på en kvarts sekund, bakom dammet.
    nya.forEach(({ g, sen }, i) => {
      const f = mjuk(b.slog[sen!.sten] / 0.25);
      if (f === sist[i]) return;
      sist[i] = f;
      (['position', 'normal', 'man'] as const).forEach((namn, k) => { const a = g.attributes[namn] as THREE.BufferAttribute, till = a.array as Float32Array, { fran, till: sedan } = sen!; for (let j = 0; j < till.length; j++) till[j] = fran[k][j] + (sedan[k][j] - fran[k][j]) * f; a.needsUpdate = true; });
    });

    // Lamporna: kanten som är på tur, från sidorna in mot mitten.
    b.hopp.forEach((h, k) => RAD.forEach((s, j) => {
      const i = k * RAD.length + j, x = s * (h.ramp ? 1.5 : 1.25), z = h.lapp(x) + (h.ramp ? 0.55 : 0.75), finns = h.ramp ? b.rampen >= 1 : h.sten < 0 || b.slog[h.sten] > 0.5, tur = kor && b.kanten === h, nr = 4 - abs(s);
      upp[i] = mot(upp[i], finns ? 1 : 0, dt, 9);
      const syns = abs(z - b.z) < 60 && upp[i] > 0.02 && !vy.film, alla = tur && b.ljus === 4;
      tand[i] = mot(tand[i], tur && b.ljus >= nr ? 1 : tur ? 0.12 + 0.06 * sin(t * 3 + s) : 0, dt, tur && b.ljus >= nr ? 30 : 6);
      const y = b.mark(x, z) ?? dal.golv, lut = b.lutning(x, z);
      o.position.set(x, y + 0.02, z);
      o.rotation.set(atan(lut), 0, 0);
      o.scale.setScalar(syns ? (s ? 1.15 : 1.75) * upp[i] : 0);
      o.updateMatrix();
      lampor.setMatrixAt(i, o.matrix);
      lys.setX(i, tand[i]);
      o.rotation.set(0, 0, 0);
      o.scale.set(s ? 1 : 1.7, syns ? (0.5 + 1.7 * tand[i]) * (s ? 1 : 1.75) * (alla ? 1.25 : 1) : 0, s ? 1 : 1.7);
      o.updateMatrix();
      ljus.setMatrixAt(i, o.matrix);
      sken.setX(i, tand[i] * +(tand[i] > 0.2));
      if (syns && tand[i] > 0.25) gnistor.lagg(x, y + 0.25, z, (s ? 1.5 : 2.6) * tand[i], s ? SKALLJUS : VITT, tand[i] * (alla ? 0.95 : 0.7));
    }));
    lampor.instanceMatrix.needsUpdate = ljus.instanceMatrix.needsUpdate = lys.needsUpdate = sken.needsUpdate = true;

    // Stjärnorna går sakta runt. När bilen flyger igenom far de utåt och blir till glitter.
    d.ringar.forEach(([x, y, z], n) => { if (bort[n] < 0 && b.tagna.has(n)) (bort[n] = 0), gnistor.skur([x, y + dal.golv, z], 34, 5.5, 0.5, CITRON, 1.5); if (bort[n] >= 0) bort[n] += dt; });
    stjarnor.forEach(({ n, a, s }, i) => {
      const [x, y, z, R] = d.ringar[n], f = bort[n], v = a + t * 0.32, ut = R * (f < 0 ? 1 + 0.03 * sin(t * 2 + n) : 1 + 0.9 * (1 - exp(-f * 4))), syns = f < 0 ? klam((62 - abs(z - b.z)) / 12) : klam(1 - f / 0.6);
      o.position.set(x + sin(v) * ut, y + dal.golv + cos(v) * ut, z);
      o.rotation.set(0, 0.3 * sin(t * 1.7 + i), -v * 0.5 + 0.2 * sin(t * 1.3 + i * 2));
      o.scale.setScalar(max(0.0001, s * syns * (1 + 0.1 * sin(t * 4 + i * 1.7))));
      o.updateMatrix();
      st.m.setMatrixAt(i, o.matrix);
      if (syns > 0.5 && f < 0 && i % 2 === 0) gnistor.lagg(o.position.x, o.position.y, z + 0.12, s * 3, CITRON, 0.35 + 0.2 * sin(t * 3 + i));
    });
    st.m.instanceMatrix.needsUpdate = true;

    // Stenregnet.
    const fall = falljamn.lage(vy.andel), forst = I.findIndex((_, n) => b.slog[n] < 0);
    I.forEach((q, n) => {
      const golv = dal.golv, slog = b.slog[n], sida = q.jatte ? 0.7 : q.x > 0 ? 1 : -1, r1 = q.jatte ? q.r : q.tvars ? 1.7 : 0.82, nere = q.jatte ? golv + 3.1 - q.r : golv + 0.12;
      if (abs(q.z - b.z) > 75) return;
      if (slog < 0) {
        const f = fall[n];
        if (f <= 0) return;
        const { p, bak } = fallet(q.x, nere, q.z, f, sida, q.jatte ? 74 : 58);
        regn.marke(q.x, golv + 0.07, q.z, q.jatte ? q.r : q.tvars ? 2.7 : q.r, f);
        regn.lagg(p, r1, 1, t * 2.4 + n, bak, r1 * (q.jatte ? 6.5 : 9) * klam((1 - f) * 5), klam(f * 5));
        gnistor.lagg(p[0], p[1], p[2], r1 * 5, GLOD, 0.55);
        if (tick(t, dt)) gnistor.skicka([p[0] + (slump(floor(t * 60), n) - 0.5) * r1, p[1], p[2]], [bak[0] * 3, bak[1] * 3, bak[2] * 3], 0.5, GLOD, 1.1);
        if (n === forst || q.jatte) m.lampa.vid([q.x, golv + 2.4, q.z + 1.5], klam(f - 0.5) * (q.jatte ? 1.6 : 0.9));
        return;
      }
      if (!slagit[n]) {
        slagit[n] = true;
        const k = q.jatte ? 2.6 : q.tvars ? 1.9 : 1;
        stoft.krans(q.x, golv, q.z, 12 + 6 * +(k > 1), q.r * 0.7, 3.6 * k, 0.5 * k, 1.7 + k * 0.3, '#cfd0e2');
        stoft.krans(q.x, golv + 0.4 * k, q.z, 7, q.r * 0.3, 1.6 * k, 0.6 * k, 2 + k * 0.3, '#e6e4ee');
        gnistor.skur([q.x, golv + 0.6, q.z], 26 + floor(k * 10), 6 * k, 0.6, GLOD, 1.6);
        kasta(q.x, golv, q.z, q.jatte ? 14 : q.tvars ? 12 : 5, 3.4 + k, 0.16 * k);
      }
      // Den som slår upp en krater tvärs över vägen går i bitar. De andra blir liggande och svalnar.
      if (!q.tvars) regn.lagg([q.x, nere - (q.jatte ? 0 : 0.3), q.z], r1, svalnar(slog), n * 1.7 + (q.jatte ? 0.4 : 0));
      if (slog < 3) m.lampa.vid([q.x, golv + 1.6, q.z + 1], (1 - slog / 3) * (q.jatte ? 1.1 : 0.7));
    });
    // Långt borta faller det redan innan de kommer fram, så att man ser vad som väntar.
    if (kor && b.z < 215 && b.z > 84) for (let k = 0; k < 3; k++) {
      const takt = 3.1 + k * 0.9, varv = floor(t / takt + k * 0.37), f = (t / takt + k * 0.37) % 1, S = slump(varv, k) > 0.5 ? 1 : -1, x = S * (19 + slump(varv, k + 4) * 22), z = b.z - 40 - slump(varv, k + 8) * 26, y = m.mark.yta(x, z) ?? 0;
      if (f < 0.72) { const { p, bak } = fallet(x, y, z, f / 0.72, -S, 48); regn.lagg(p, 0.55, 1, t * 3, bak, 6.5 * klam((1 - f / 0.72) * 5), klam(f * 6)); }
      else if ((f - 0.72) * takt < dt * 1.5) stoft.krans(x, y, z, 8, 0.6, 2.6, 0.55, 1.4), gnistor.skur([x, y + 0.4, z], 14, 4, 0.5, GLOD, 1.2);
    }
    regn.klart();

    // Flisan slås upp runt sin nära kant, vaggar till och ligger sedan still på den stora stenen.
    const [hur] = rampjamn.lage(vy.andel), jatte = I.findIndex((q) => q.jatte), sedan = b.slog[jatte] - 1.2;
    berg.visible = nara && hur > 0;
    berg.rotation.x = HOJ * hur + (sedan > 0 ? 0.02 * sin(sedan * 13) * exp(-sedan * 3.4) : 0);
    if (hur > 0.02 && hur < 0.98 && tick(t, dt)) for (let k = 0; k < 3; k++) { const n = floor(t * 60) * 3 + k, S = k - 1, zz = ramp.z - slump(n, 1) * ramp.langd; avst.v = S ? S * (ramp.bred - 0.3) : (slump(n, 2) - 0.5) * 12; stoft.puff(PUNKT.set(avst.v, dal.golv + 0.2, S ? zz : ramp.z - ramp.langd), [S * (1 + slump(n, 3) * 1.4), 1 + slump(n, 4) * 1.6, S ? 0 : -1], 0.55 + slump(n, 5) * 0.5, 1.6, '#cfd0e2'); }

    // Det som kastas upp singlar långsamt ner igen.
    langt = 0;
    skrap.forEach((q, i) => {
      if (q.t < 5) {
        q.t += dt;
        q.v.y -= 3.4 * dt;
        q.p.addScaledVector(q.v, dt);
        const golv = (b.mark(q.p.x, q.p.z) ?? dal.golv - 9) + q.s * 0.4;
        if (q.p.y < golv) (q.p.y = golv), (q.v.y = abs(q.v.y) * 0.32), (q.v.x *= 0.55), (q.v.z *= 0.55), (q.v.y < 0.4 && (q.v.y = 0));
        langt = max(langt, q.t);
      }
      const s = q.t < 5 ? q.s * klam((5 - q.t) / 0.8) : 0;
      o.position.copy(q.p);
      o.rotation.set(q.vrid + q.t * min(3, q.v.length()), q.vrid, q.t * 1.3);
      o.scale.setScalar(max(0.0001, s));
      o.updateMatrix();
      bitarna.m.setMatrixAt(i, o.matrix);
    });
    bitarna.m.visible = bitarna.k.visible = nara && skrap.some((q) => q.t < 5);
    bitarna.m.instanceMatrix.needsUpdate = true;
  });
}
const GLOD = new THREE.Color('#ff9a3c'), PUNKT = V();
