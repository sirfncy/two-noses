import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { Kittlig, Rymling, Tung } from '../regler/snackorna';
import { Forankring } from './forankring';
import { boll, farga, glsl, hud, ihop, kantad, malat, pa, sak, svarv } from './former';
import { Flock, ihav, samman } from './havsfarg';
import type { Sandmoln } from './sandmoln';
import { PARLOR } from './parlfarg';
import { kudden, skalhalva } from './skalform';
import { kittligen, rymlingen } from './snackfigurer';
import { tassmarke } from './ringar';
import type { Varldsvy } from './varldsvy';

type P3 = [number, number, number];
const P = Math.PI, { sin, cos } = Math;
/** Var en snäcka har sin mun, i världen. Svaret är hur öppen den är. */
export type Munnen = (ut: THREE.Vector3) => number;
/** Ett sken som alltid är vänt mot kameran. Det tonar bort nära kameran, annars blir hela bilden vit när man åker igenom det. */
function skenet(farg: string, s: number) {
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

/** Snäckans två halvor, vita och ljusa: varje snäcka får sin egen färg. */
const RAFFLOR = 11, ute = (f: number, rho: number) => (rho < 0.12 ? '#c9b3c4' : cos(f * RAFFLOR) > 0.35 ? '#ffffff' : Math.floor(rho * 5) % 2 ? '#d9c4d2' : '#c7aebf');

/** Så högt över botten gångjärnet sitter, för en snäcka i storlek 1. */
const LYFT = 0.29;

/** Snäckorna. De som liknar varandra ritas i fyra anrop: den tunga, de som bara rapar och de små som gömmer godis. Den kittliga och rymlingen har egna figurer. Svaret är var munnen är på dem som har en pärla. */
export function snackorna(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln): Munnen[] {
  const { revet } = hav, { v } = vy, R = 1, lock = skalhalva(R, 1, 0.72, RAFFLOR, 0.07, ute, '#fff6ef'), botten = ihop([skalhalva(R, -1, 0.26, RAFFLOR, 0.05, ute, '#fff0ea'), kudden()]);
  const godis = v.bana.godis.flatMap((g, i) => (g.dold ? [{ g, i }] : []));
  interface En { x: number; y: number; z: number; vrid: number; s: number; farg: string; gap: () => number; skak: () => number }
  const alla: En[] = [
    ...revet.snackor.flatMap((q, i): En[] => (q instanceof Tung ? [{ ...q.p, s: q.p.r, farg: PARLOR[i], gap: () => q.glipa, skak: () => (q.vaken > 0 && !q.haller && !q.tagen ? 1 : 0) }] : [])),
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

  let tung = 0;
  return revet.snackor.map((q) => (q instanceof Kittlig ? kittligen(vy, q, bubblor) : q instanceof Rymling ? rymlingen(vy, q, bubblor, moln) : tungan(vy, q as Tung, oppna, tung++)));
}

/** Ringarna runt den tunga snäckan, och knoppen på kanten av locket där svansen tar tag. n är vilken av dem det är i `oppna`. */
function tungan(vy: Varldsvy, q: Tung, oppna: readonly number[], n: number): Munnen {
  const { v } = vy, { p } = q, hall_ = p.hall!, blick = vy.ring(1.95, 'skall', 'klick', p.x, p.y + 0.05, p.z), hall = vy.ring(0.72, 'klibb', 'hall', hall_.x, p.y + 0.05, hall_.z);
  const knopp = ihav(sak(ihop([pa(boll(0.17, '#ffe9c4', 10), 0, 0, 0, [0, 0, 0], [1, 1.25, 1]), pa(boll(0.1, '#f2a91e', 8), 0, 0.2, 0)]), 0.03), 0.03), bas = new THREE.Vector3(), nu = new THREE.Vector3(), UPP = new THREE.Vector3(0, 1, 0);
  vy.rot.add(knopp);
  const sida = Math.atan2(hall_.x - p.x, hall_.z - p.z) - p.vrid;
  vy.grepp.set(p.id, () => ({ p: nu.toArray(), r: 0.15, ut: 0.4 }));
  vy.uppdatera.push((t, dt) => {
    const nara = Math.abs(v.hundar[0].z - p.z) < 60, vaken = q.vaken > 0 && !q.tagen, lilla = v.hundar[v.med('skall')], stora = v.hundar[v.med('klibb')], till = Math.hypot(lilla.x - p.x, lilla.z - p.z);
    blick.rita(t, dt, { visa: !q.tagen && !vaken && till < 9, nara: till < 5.6 });
    hall.rita(t, dt, { visa: vaken, nara: Math.hypot(stora.x - hall_.x, stora.z - hall_.z) < 2.6, haller: q.haller });
    knopp.visible = !q.tagen && nara;
    // Knoppen följer med lockets kant uppåt.
    const a = -oppna[n] * 1.12, z = p.r + cos(sida) * 1.02, y = 0.2;
    bas.set(sin(sida) * 1.12, y * cos(a) - z * sin(a) + LYFT * p.r, y * sin(a) + z * cos(a) - p.r).applyAxisAngle(UPP, p.vrid);
    nu.set(p.x + bas.x, p.y + bas.y, p.z + bas.z);
    knopp.position.copy(nu);
    knopp.rotation.set(a, p.vrid, -sin(sida) * 0.5);
  });
  return (ut) => (ut.set(p.x, p.y + 0.56, p.z), oppna[n]);
}

/** Jättemusslan med guldbenet. Slangen ligger under läppen: den stora håller i järnringen, och svampen bredvid blåser en bubbla som bär upp den lilla. Då dras locket upp. */
export function jattemusslan(vy: Varldsvy, hav: Havet, bubblor: Bubblor, moln: Sandmoln) {
  const { jatte: q } = hav.revet;
  if (!q) return { ben: () => null as P3 | null };
  const { p } = q, R = p.r, uteJ = (f: number, rho: number) => (cos(f * 6) > 0.1 ? (Math.floor(rho * 7) % 2 ? '#e9ddf5' : '#d6c4ea') : '#a58fc4');
  const g = vy.lagg(new THREE.Group(), p.x, 0, p.z);
  // Den blå manteln: en vågig läpp med prickar längs gapet.
  const lapp = (s: number) => {
    const n = 40, rad = Array.from({ length: n + 1 }, (_, i): P3[] => {
      const f = (0.5 - i / n) * 2.5, RR = 2 * R * cos(f) ** 0.8, vag = cos(f * 6) * 0.26 * s + s * 0.02, ut = (k: number, h: number): P3 => [sin(f) * RR * k * 1.1, vag + h, cos(f) * RR * k];
      return [ut(0.72, -0.07 * s), ut(0.86, 0.06), ut(0.96, 0.03), ut(0.98, -0.05), ut(0.86, -0.07), ut(0.72, -0.09 * s - 0.02)];
    });
    return farga(hud(rad, true, false), (x, _y, z) => { const ut = Math.hypot(x, z) / (2 * R * cos(Math.atan2(x, z)) ** 0.8), a = Math.atan2(x, z); return ut > 0.95 ? '#1f8fb0' : Math.abs(sin(a * 19)) > 0.8 && ut > 0.8 ? '#c9fff2' : ut > 0.84 ? '#35c4cc' : '#2a9fc4'; });
  };
  const kudde = pa(boll(1, (x, y, z) => new THREE.Color(brus(x * 2.4, y * 2.4, z * 2.4) > 0.55 ? '#ffc7c0' : '#ffe2da'), 16), 0, 0.02, R * 1.05, [0, 0, 0], [R * 0.72, 0.36, R * 0.66]);
  const lock = ihav(sak(samman([skalhalva(R, 1, 1.0, 6, 0.3, uteJ, '#fff3ea', [36, 8]), kantad(lapp(1), 0.67)]), 0.045), 0.045), botten = ihav(sak(samman([skalhalva(R, -1, 0.6, 6, 0.24, uteJ, '#fff3ea', [36, 8]), kantad(lapp(-1), 0.67), kantad(kudde, 0.67)]), 0.045), 0.045);
  lock.position.set(0, 0.76, -R);
  botten.position.set(0, 0.74, -R);
  const sken = skenet('#ffc84a', 2.2), fast = new Forankring(vy, 'jattemusslan', p.ring.x, p.ring.z, q.krok);
  // Svampen som blåser bubblor, med ungar runt om, och tassen där den lilla ska stå.
  const S = p.svamp, ror_ = (h: number, r: number, farg: string) => svarv([[0, 0], [r * 0.9, 0], [r * 1.05, h * 0.35], [r * 0.82, h * 0.8], [r, h], [r * 0.8, h * 1.03], [r * 0.6, h * 0.8], [r * 0.5, h * 0.45], [0, h * 0.4]], (_x, y) => (y > h * 0.9 ? '#ffd9c2' : farg), 18);
  const svamp = vy.lagg(ihav(sak(ihop([ror_(S.h, 0.4, '#ff9a7a'), pa(ror_(S.h * 0.62, 0.17, '#ffb08c'), 0.5, 0, 0.16, [0, 0, -0.2]), pa(ror_(S.h * 0.5, 0.14, '#f2785f'), -0.44, 0, 0.26, [0, 0, 0.22]), pa(ror_(S.h * 0.56, 0.15, '#ffb08c'), -0.1, 0, -0.48, [-0.2, 0, 0])]), 0.04), 0.04), S.x, -0.02, S.z);
  const bubblan = new THREE.InstancedMesh(bubblor.g.geometry, bubblor.g.material, 1), M4 = new THREE.Matrix4(), tass = new THREE.Mesh(tassmarke('skall', 1.3), malat);
  bubblan.frustumCulled = false;
  bubblan.renderOrder = 4;
  tass.position.set(S.x + 0.2, 0.05, S.z + 0.85);
  tass.visible = false;
  vy.rot.add(bubblan, tass);
  let syns = 0;
  sken.m.position.set(0, 1.1, 0.3);
  g.add(lock, botten, sken.m);
  let gap = q.tom ? 0.7 : 0, sett = q.tom, rysning = 0;
  vy.uppdatera.push((t, dt) => {
    const { v } = vy, h = v.hundar[v.med('skall')], nara = Math.hypot(h.x - p.x, h.z - p.z), k = q.stor;
    fast.rita(t, dt, !q.tom);
    syns += (+(!q.tom && !vy.film && nara < 9 && !q.bar) - syns) * Math.min(1, dt * 8);
    tass.visible = syns > 0.03;
    tass.scale.setScalar(Math.max(0.01, syns) * (1 + Math.max(0, sin(t * 3.6)) * 0.08));
    // Bubblan växer ur svampen, dallrar och stiger. Med en hund i sig spänns den ut på höjden.
    bubblan.visible = g.visible && k > 0.02;
    if (bubblan.visible) {
      const r = 0.82 * k, d = 0.05 * sin(t * 7) + (q.bar ? 0.06 : 0);
      bubblan.setMatrixAt(0, M4.makeScale(r * (1 - d), r * (1 + d), r * (1 - d)).setPosition(S.x + 0.04 * sin(t * 2.2), q.y, S.z));
      bubblan.instanceMatrix.needsUpdate = true;
    }
    svamp.scale.set(1 + 0.1 * k * +(q.lage === 'vaxer'), 1 - 0.1 * k * +(q.lage === 'vaxer'), 1 + 0.1 * k * +(q.lage === 'vaxer'));
    if (!g.visible) return;
    // Hon andas: då och då gläntar hon, och det skiner guld där inne.
    const glant = q.tom ? 0.35 + 0.05 * sin(t) : 0.05 + 0.13 * Math.max(0, sin(t * 0.9)) ** 5;
    gap += (Math.max(glant, q.oppen) - gap) * Math.min(1, dt * 9);
    if (q.bar && q.haller) rysning = 1;
    rysning = Math.max(0, rysning - dt * 3);
    lock.rotation.x = -gap * 0.95;
    g.rotation.z = sin(t * 33) * 0.008 * rysning;
    sken.styrka(q.tom ? 0 : 0.35 + gap * 1.3);
    if (q.tom && !sett) (sett = true), bubblor.moln(p.x, 1.4, p.z + 0.8, 30, 0.24, 2.6, 1.6), moln.runt(p.x, 0.2, p.z + 1, 10, 2, 0.7);
  });
  return { ben: (): P3 | null => (gap > 0.3 || q.tom ? [p.x, 1.2 + gap * 0.5, p.z + 0.35] : null) };
}
