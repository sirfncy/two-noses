import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, farga, glsl, hud, ihop, pa, ror, sak, slump, svarv } from './former';
import { Flock, havsfarg, havskontur, ihav } from './havsfarg';
import { grenkorall, hjarnkorall, solfjader } from './korall';
import type { Sandmoln } from './sandmoln';
import { Knippe } from './slangvy';
import { Krokmarken } from './vagvisare';
import type { Varldsvy } from './varldsvy';

type G = THREE.BufferGeometry;
type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
const klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
/** Färgen på varje pärla, och på snäckan den ligger i. */
export const PARLOR = ['#ff8fc0', '#ffb03b', '#b48cf2'];

/** Ett sken som alltid är vänt mot kameran. Det tonar bort nära kameran, annars blir hela bilden vit när man åker igenom det. */
export function skenet(farg: string, s: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { styrka: { value: 1 } },
    vertexShader: 'varying vec2 vU;varying float vN;void main(){vU=position.xy;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);vN=smoothstep(4.,9.,-mv.z);mv.xy+=position.xy*s;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `uniform float styrka;varying vec2 vU;varying float vN;void main(){float d=length(vU),a=pow(max(0.,1.-d),2.2)*styrka*vN;gl_FragColor=vec4(${glsl(farg)}*1.3,a);
#include <colorspace_fragment>
}`,
  }));
  m.scale.setScalar(s);
  m.renderOrder = 4;
  m.frustumCulled = false;
  return { m, styrka: (v: number) => ((m.material as THREE.ShaderMaterial).uniforms.styrka.value = v, void (m.visible = v > 0.01)) };
}

/**
 * Ett musselskal med räfflor från gångjärnet, som ligger i origo med gapet mot +z. Längden är 2 r.
 * upp = 1 är locket och -1 är den undre halvan. Skalet är tjockt, så att insidan också syns, och det buktar ner till gångjärnet runt hela baksidan, så att det är helt när det står öppet.
 */
function skalhalva(r: number, upp: 1 | -1, hojd: number, rafflor: number, djup: number, ute: (f: number, rho: number) => string, inne: string, [runt, ut] = [22, 7]): G {
  const punkt = (f: number, rho: number, in_: number): P3 => {
    const R = 2 * r * cos(f) ** 0.8, kam = cos(f * rafflor), d = rho * R * (1 + 0.045 * kam * rho), bak = Math.sqrt(Math.max(0, 1 - (Math.abs(f) / 1.31) ** 4)), h = hojd * sin(P * Math.min(1, rho) ** 0.56) ** 0.8;
    return [sin(f) * d * 1.12 * (1 - in_ * 0.05), upp * Math.max(0, (h * (1 - in_ * 0.16) + kam * djup * Math.sqrt(rho)) * bak - in_ * 0.05) + (rho > 0.99 ? upp * djup * kam * 0.6 : 0), cos(f) * d * (1 - in_ * 0.03)];
  };
  const rader: P3[][] = Array.from({ length: runt + 1 }, (_, i) => {
    const f = (0.5 - i / runt) * 2.62 * upp;
    return [...Array.from({ length: ut + 1 }, (_, k) => punkt(f, k / ut, 0)), ...Array.from({ length: ut }, (_, k) => punkt(f, 0.985 * (1 - k / (ut - 1)), 1))];
  });
  const g = hud(rader, false, false), p = g.attributes.position, c = new Map<string, THREE.Color>(), farg = (f: string) => c.get(f) ?? (c.set(f, new THREE.Color(f)), c.get(f)!), a = new Float32Array(p.count * 3), n = 2 * ut + 1;
  for (let i = 0; i < p.count; i++) {
    const rad = Math.floor(i / n), k = i % n, f = (rad / runt - 0.5) * 2.62;
    farg(k <= ut ? ute(f, k / ut) : inne).toArray(a, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.toNonIndexed();
}
/** Snäckans två halvor, vita och ljusa: varje snäcka får sin egen färg. */
const RAFFLOR = 11, ute = (f: number, rho: number) => (rho < 0.12 ? '#c9b3c4' : cos(f * RAFFLOR) > 0.35 ? '#ffffff' : Math.floor(rho * 5) % 2 ? '#d9c4d2' : '#c7aebf');

/** Så högt över botten gångjärnet sitter, för en snäcka i storlek 1. */
const LYFT = 0.29;
/** Den mjuka kudden som pärlan ligger på. */
const kudden = () => pa(boll(0.5, (x, y, z) => new THREE.Color(brus(x * 5, y * 5, z * 5) > 0.55 ? '#ffd3c9' : '#ffe9e0'), 11), 0, -0.06, 1.02, [0, 0, 0], [1.35, 0.42, 1.2]).toNonIndexed().deleteAttribute('uv') as G;

/** Alla snäckor som liknar varandra: de tre med pärlor, de som bara rapar och de små som gömmer godis. Fyra ritanrop. */
export function snackorna(vy: Varldsvy, hav: Havet, bubblor: Bubblor) {
  const { revet } = hav, { v } = vy, R = 1, lock = skalhalva(R, 1, 0.72, RAFFLOR, 0.07, ute, '#fff6ef'), botten = ihop([skalhalva(R, -1, 0.26, RAFFLOR, 0.05, ute, '#fff0ea'), kudden()]);
  const godis = v.bana.godis.flatMap((g, i) => (g.dold ? [{ g, i }] : []));
  interface En { x: number; y: number; z: number; vrid: number; s: number; farg: string; gap: () => number; skak: () => number }
  const alla: En[] = [
    ...revet.snackor.map((q, i): En => ({ ...q.p, s: 1.25, farg: PARLOR[i], gap: () => q.glipa, skak: () => (q.vaken > 0 && !q.haller && !q.tagen ? 1 : 0) })),
    ...revet.plan.lockbeten.map(([x, y, z], i): En => ({ x, y, z, vrid: 0.35 * sin(i * 2.4), s: 1.12 + 0.06 * sin(i * 5), farg: ['#8fb7d9', '#9ec9c0', '#a8a6d6', '#8fc3d9'][i % 4], gap: () => { const t = revet.rap[i]; return t < 0.9 ? sin(Math.min(1, t / 0.9) * P) * 0.75 : 0; }, skak: () => Math.max(0, 1 - revet.rap[i] / 1.4) * 2 })),
    ...godis.map(({ g, i }, n): En => ({ x: g.x, y: g.y - 0.62, z: g.z + 0.1, vrid: 0.5 * sin(n * 3.1), s: 0.46, farg: ['#ffd84d', '#7fe0c4', '#ff9a8a'][n % 3], gap: () => (v.avslojat[i] > 0 || v.godis.has(i) ? 1 : 0.04 + 0.05 * Math.max(0, sin(v.stegNr / 60 * 1.3 + n * 2)) ** 6), skak: () => 0 })),
  ];
  const upp = new Flock(lock, alla.length, 0.032, alla.map((q) => q.farg)), ner = new Flock(botten, alla.length, 0.032, alla.map((q) => q.farg));
  vy.rot.add(upp.g, ner.g);
  const oppna = alla.map(() => 0), o = new THREE.Object3D(), led = new THREE.Object3D(), farg = new THREE.Color();
  o.add(led);
  o.rotation.order = 'YXZ';
  vy.uppdatera.push((t, dt) => {
    const mitt = (v.hundar[0].z + v.hundar[1].z) / 2;
    let n = 0;
    alla.forEach((q, i) => {
      if (q.z > mitt + 14 || q.z < mitt - 48) return;
      oppna[i] += (q.gap() - oppna[i]) * Math.min(1, dt * 11);
      const k = q.skak(), s = q.s * (1 + 0.03 * k * sin(t * 17 + i)), f = [sin(q.vrid), cos(q.vrid)];
      // Gångjärnet sitter baktill, så att mitten av skalet ligger på platsen.
      o.position.set(q.x - f[0] * q.s, q.y + LYFT * q.s, q.z - f[1] * q.s);
      o.rotation.set(0, q.vrid + 0.03 * k * sin(t * 23 + i), 0);
      o.scale.setScalar(s);
      led.rotation.x = 0;
      o.updateMatrixWorld(true);
      ner.m.setMatrixAt(n, led.matrixWorld);
      led.rotation.x = -oppna[i] * 1.12;
      led.updateMatrixWorld(true);
      upp.m.setMatrixAt(n, led.matrixWorld);
      farg.set(q.farg);
      upp.m.setColorAt(n, farg);
      ner.m.setColorAt(n, farg);
      n++;
    });
    upp.klar(n);
    ner.klar(n);
    for (const q of [upp, ner]) q.m.instanceColor!.needsUpdate = true;
  });

  // Ringarna och pärlorna.
  const parla = sak(ihop([boll(0.27, '#fff', 16)]), 0.03);
  revet.snackor.forEach((q, i) => {
    const { p } = q, blick = vy.ring(1.95, 'skall', 'klick', p.x, p.y + 0.05, p.z), hall = vy.ring(0.72, 'klibb', 'hall', p.hall.x, p.y + 0.05, p.hall.z), g = vy.lagg(new THREE.Group(), p.x, p.y, p.z), kula = ihav(parla.clone(), 0.03), sken = skenet(PARLOR[i], 1.5);
    (kula.children[0] as THREE.Mesh).geometry = ihop([boll(0.27, (_x, y) => new THREE.Color(PARLOR[i]).lerp(new THREE.Color('#fffaf4'), y > 0.16 ? 0.8 : y > 0.02 ? 0.28 : 0), 16)]);
    vy.rot.add(kula, sken.m);
    // Handtaget: en knopp på kanten av locket, där svansen tar tag.
    const knopp = ihav(sak(ihop([pa(boll(0.17, '#ffe9c4', 10), 0, 0, 0, [0, 0, 0], [1, 1.25, 1]), pa(boll(0.1, '#f2a91e', 8), 0, 0.2, 0)]), 0.03), 0.03), bas = new THREE.Vector3(), nu = new THREE.Vector3();
    vy.rot.add(knopp);
    const sida = Math.atan2(p.hall.x - p.x, p.hall.z - p.z) - p.vrid;
    vy.grepp.set(p.id, () => ({ p: nu.toArray(), r: 0.15, ut: 0.4 }));
    let svar = 9, sett = q.vaken;
    vy.uppdatera.push((t, dt) => {
      const nara = Math.abs(v.hundar[0].z - p.z) < 60, vaken = q.vaken > 0 && !q.tagen;
      svar = q.vaken > sett + 1 ? 0 : svar + dt;
      sett = q.vaken;
      const [lilla, stora] = [v.hundar[v.med('skall')], v.hundar[v.med('klibb')]];
      blick.rita(t, dt, { visa: !q.tagen && !vaken && Math.hypot(lilla.x - p.x, lilla.z - p.z) < 9, nara: Math.hypot(lilla.x - p.x, lilla.z - p.z) < 5.6 });
      hall.rita(t, dt, { visa: vaken, nara: Math.hypot(stora.x - p.hall.x, stora.z - p.hall.z) < 2.6, haller: q.haller });
      g.visible = nara;
      knopp.visible = !q.tagen && nara;
      // Knoppen sitter på lockets kant och följer med uppåt.
      const a = -oppna[i] * 1.12, bak = 1.25, z = bak + cos(sida) * 1.02, x = sin(sida) * 1.12, y = 0.2;
      bas.set(x, y * cos(a) - z * sin(a) + LYFT * 1.25, y * sin(a) + z * cos(a) - bak).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.vrid);
      nu.set(p.x + bas.x, p.y + bas.y, p.z + bas.z);
      knopp.position.copy(nu);
      knopp.rotation.set(a, p.vrid, -sin(sida) * 0.5);
      // Pärlan lyser genom glipan. När den lilla har tagit den flyter den i en bubbla till sin plats i porten.
      const mal = portplats(revet.plan.port!, i), f = q.tagen ? klam(q.tid / 2.2) : 0, e = mjuk(f);
      kula.visible = nara && (oppna[i] > 0.12 || q.tagen) && !(q.tagen && q.tid > 90 && !nara);
      kula.position.set(p.x + (mal[0] - p.x) * e, p.y + 0.56 + (mal[1] - p.y - 0.56) * e + sin(f * P) * 3.2 + (f > 0 && f < 1 ? sin(t * 5) * 0.12 : 0), p.z + (mal[2] - p.z) * e);
      kula.scale.setScalar(1.12 + 0.05 * sin(t * 3 + i) + 0.35 * sin(f * P));
      sken.m.position.copy(kula.position);
      sken.styrka(q.tagen ? 0.6 + 0.4 * sin(f * P) + 0.12 * sin(t * 2 + i) : vaken ? 0.55 + 0.7 * Math.exp(-svar * 2.4) + 0.12 * sin(t * 4) : 0);
      sken.m.visible &&= nara;
      sken.m.scale.setScalar(1.5 + (vaken ? 1.4 * Math.exp(-svar * 3) : 0) + 0.8 * sin(f * P));
      if (q.tagen && f < 1 && Math.random() < 0.35) bubblor.ny(kula.position.x, kula.position.y, kula.position.z, 0.05 + Math.random() * 0.06, 0.4);
    });
  });
  return { oppna };
}

/** Skålarna för pärlorna i valvet över porten. */
const portplats = (port: { x: number; z: number }, i: number): P3 => { const x = (i - 1) * 1.75; return [port.x + x, 7.12 - Math.abs(x) * 0.42, port.z + 0.75]; };

/** Porten: ett valv av korall med tre skålar, och armar som griper in i varandra. För varje pärla rullar en tredjedel ihop sig. */
export function korallporten(vy: Varldsvy, hav: Havet) {
  const { revet } = hav, q = revet.plan.port;
  if (!q) return;
  const B = q.b / 2 + 0.35, L = 16, ARMAR = 15, korall = (x: number, y: number, z: number) => (brus(x * 1.6, y * 1.6, z * 1.6) > 0.56 ? '#ffb39c' : '#ff7d73');
  // Valvet från sida till sida, med koraller på ryggen.
  vy.lagg(ihav(sak(ihop([
    ror([[-B - 0.5, 2.2, 0.2], [-B - 0.1, 4.6, 0.3], [-B + 1.1, 6.2, 0.35], [0, 6.85, 0.4], [B - 1.1, 6.2, 0.35], [B + 0.1, 4.6, 0.3], [B + 0.5, 2.2, 0.2]], 0.5, korall, 26, 10),
    ...[0, 1, 2].map((i) => { const [x, y] = portplats({ x: 0, z: 0 }, i); return pa(svarv([[0, -0.34], [0.2, -0.32], [0.42, -0.12], [0.5, 0.06], [0.44, 0.07], [0.3, -0.08], [0, -0.14]], (a, b, c) => (Math.hypot(a, c) < 0.43 && b > -0.15 ? '#fff0dc' : PARLOR[i]), 16), x, y - 0.12, 0.72); }),
    ...[-2.9, -0.9, 0.95, 2.8].map((x, k) => pa((k % 2 ? solfjader : grenkorall)(0.8 + slump(k, 2) * 0.4, ['#ffd84d', '#b48cf2', '#7fe0c4', '#ff8fc0'][k], k + 2), x, 7.2 - Math.abs(x) * 0.42, 0.2, [0, 0, -x * 0.14])),
    ...[-1, 1].flatMap((s) => [pa(hjarnkorall(0.6, '#ffb03b', s + 3), s * (B + 0.2), 1.2, 0.8), pa(hjarnkorall(0.42, '#ff8fc0', s + 5), s * (B + 0.1), 2.6, 0.75)]),
  ]), 0.05)), q.x, 0, q.z);
  const ton = [0, 1, 2].map((k) => new THREE.Color(['#ff7d73', '#ff9a6b', '#ff8fc0'][k])), ljus = ton.map((c) => c.clone().lerp(new THREE.Color('#fff4e6'), 0.55));
  const armar = new Knippe(Array.from({ length: ARMAR }, () => L), 7, (ror_, i) => (i > L - 3 ? ljus[ror_ % 3] : i % 3 === 2 ? ljus[ror_ % 3].clone().lerp(ton[ror_ % 3], 0.6) : ton[ror_ % 3]), havsfarg, havskontur(0.045));
  vy.lagg(armar.g, 0, 0, 0);
  vy.bitar[vy.bitar.length - 1].z = q.z;
  const mitt = Array.from({ length: L }, () => new THREE.Vector3()), rulle = Array.from({ length: ARMAR }, () => (revet.oppen >= 1 ? 1 : 0)), fart = rulle.map(() => 0);
  vy.uppdatera.push((t, dt) => {
    if (!armar.g.visible) return;
    for (let k = 0; k < ARMAR; k++) {
      // Var tredje arm hör till samma pärla. De rullar ihop sig nerifrån och upp, med en liten översläng.
      const mal = mjuk(revet.oppen * 3 - (k % 3) - (k / ARMAR) * 0.12), h = Math.min(dt, 0.04);
      fart[k] += ((mal - rulle[k]) * 70 - fart[k] * 9) * h;
      rulle[k] += fart[k] * h;
      const s = k % 2 ? 1 : -1, y0 = 0.45 + (k / (ARMAR - 1)) * 5.1, r = klam(rulle[k], -0.1, 1.15), steg = (5.7 - 2.3 * r) / (L - 1);
      let x = q.x + s * (B + 0.15), y = y0, a = 0;
      for (let i = 0; i < L; i++) {
        const f = i / (L - 1);
        mitt[i].set(x, y, q.z + 0.32 * sin(k * 1.9) + 0.18 * sin(f * 5 + k) + r * 0.35 * f);
        a = (1 - r) * (0.32 * sin(f * 7 + k * 2 + t * 0.9) - 0.1) + r * (0.5 + f * f * 9.5 + 0.05 * sin(t * 1.4 + k));
        x -= s * cos(a) * steg;
        y += sin(a) * steg * (1 - r * 0.12);
      }
      armar.satt(k, mitt, (i) => (i === L - 1 ? 0.05 : i === L - 2 ? 0.2 : 0.25 - 0.09 * (i / L)));
    }
  });
}

/** Jättemusslan med guldbenet. Slangen ligger under läppen, och hon gapar när båda simmar uppåt. */
export function jattemusslan(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const { jatte: q } = hav.revet;
  if (!q) return { ben: () => null as P3 | null };
  const { p } = q, R = p.r, uteJ = (f: number, rho: number) => (cos(f * 6) > 0.1 ? (Math.floor(rho * 7) % 2 ? '#e9ddf5' : '#d6c4ea') : '#a58fc4');
  const g = vy.lagg(new THREE.Group(), p.x, 0, p.z), lock = ihav(sak(skalhalva(R, 1, 1.0, 6, 0.3, uteJ, '#fff3ea', [36, 8]), 0.045), 0.045), botten = ihav(sak(skalhalva(R, -1, 0.6, 6, 0.24, uteJ, '#fff3ea', [36, 8]), 0.045), 0.045);
  // Den blå manteln: en vågig läpp med prickar längs gapet.
  const lapp = (s: number) => {
    const n = 40, rad = Array.from({ length: n + 1 }, (_, i): P3[] => {
      const f = (0.5 - i / n) * 2.5, RR = 2 * R * cos(f) ** 0.8, vag = cos(f * 6) * 0.26 * s + s * 0.02, ut = (k: number, h: number): P3 => [sin(f) * RR * k * 1.1, vag + h, cos(f) * RR * k];
      return [ut(0.72, -0.07 * s), ut(0.86, 0.06), ut(0.96, 0.03), ut(0.98, -0.05), ut(0.86, -0.07), ut(0.72, -0.09 * s - 0.02)];
    });
    return farga(hud(rad, true, false), (x, _y, z) => { const ut = Math.hypot(x, z) / (2 * R * cos(Math.atan2(x, z)) ** 0.8), a = Math.atan2(x, z); return ut > 0.95 ? '#1f8fb0' : Math.abs(sin(a * 19)) > 0.8 && ut > 0.8 ? '#c9fff2' : ut > 0.84 ? '#35c4cc' : '#2a9fc4'; });
  };
  lock.add(ihav(sak(lapp(1), 0.03), 0.03));
  botten.add(ihav(sak(lapp(-1), 0.03), 0.03));
  lock.position.set(0, 0.76, -R);
  botten.position.set(0, 0.74, -R);
  const sken = skenet('#ffc84a', 2.2), marken = new Krokmarken(vy, q.krok, 'upp');
  sken.m.position.set(0, 1.1, 0.3);
  botten.add(ihav(sak(pa(boll(1, (x, y, z) => new THREE.Color(brus(x * 2.4, y * 2.4, z * 2.4) > 0.55 ? '#ffc7c0' : '#ffe2da'), 16), 0, 0.02, R * 1.05, [0, 0, 0], [R * 0.72, 0.36, R * 0.66]), 0.03), 0.03));
  g.add(lock, botten, sken.m);
  let gap = q.tom ? 0.7 : 0, sett = q.tom, rysning = 0;
  vy.uppdatera.push((t, dt) => {
    marken.rita(t, dt, !q.tom);
    if (!g.visible) return;
    // Hon andas: då och då gläntar hon, och det skiner guld där inne.
    const glant = q.tom ? 0.35 + 0.05 * sin(t) : 0.05 + 0.13 * Math.max(0, sin(t * 0.9)) ** 5;
    gap += (Math.max(glant, q.oppen) - gap) * Math.min(1, dt * 9);
    if (q.drar) rysning = 1;
    rysning = Math.max(0, rysning - dt * 3);
    lock.rotation.x = -gap * 0.95;
    g.rotation.z = sin(t * 33) * 0.008 * rysning;
    sken.styrka(q.tom ? 0 : 0.35 + gap * 1.3);
    if (q.tom && !sett) (sett = true), bubblor.moln(p.x, 1.4, p.z + 0.8, 30, 0.24, 2.6, 1.6), moln.runt(p.x, 0.2, p.z + 1, 10, 2, 0.7);
  });
  return { ben: (): P3 | null => (gap > 0.3 || q.tom ? [p.x, 1.2 + gap * 0.5, p.z + 0.35] : null) };
}
