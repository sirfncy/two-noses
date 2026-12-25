import * as THREE from 'three';
import { INST } from '../installningar';
import type { TradLage } from '../regler/jattetradet';
import { INNE, KANT, kanten } from '../varldar/jattetradet';
import { dimma, slump } from './former';
import { Visare } from './pilar';
import { VEMFARG } from './ringar';
import { tjocktlov } from './skogsform';
import { Klunga, lys, type Plats, type Sken } from './skogsljus';
import type { Varldsvy } from './varldsvy';

/**
 * Det höga hoppet på trädets andetag. Trädet snarkar, och luften far ut genom hålet i barken. Sitter den stora för hålet far den uppåt i stället, och då bär den ända upp till nästa hylla.
 * Löven på hyllan visar det gång på gång: de dallrar när trädet drar in luft, far upp till den höga hyllan och singlar ner igen. En blå pil pekar på hyllan dit den lilla ska, och en uppåt över henne precis när hon ska hoppa.
 */
const P = Math.PI, klam = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mjuk = (f: number) => f * f * (3 - 2 * f), T = INST.skog.trad;
const HAL_Y = 6.35, SPIRALER = 11, UT = 3, BITAR = 30;

/** Banden av luft: spiraler upp genom stammen, och några som far ut genom hålet. */
function banden(hal: THREE.Vector3, fran: number, till: number) {
  const pos: number[] = [], b: number[] = [], index: number[] = [], p = new THREE.Vector3(), q = new THREE.Vector3();
  const vag = (n: number, t: number, ut: THREE.Vector3) => {
    if (n >= SPIRALER) { const k = n - SPIRALER, a = k * 2.1 + t * 2.2; return ut.set(hal.x + 0.5 * t + Math.cos(a) * 0.5 * t, hal.y + 0.25 * t + Math.sin(a) * 0.45 * t, hal.z + 3 * t); }
    const a = n * 2.4 + t * 3.4, r = 0.75 + 0.95 * slump(n, 91);
    return ut.set(INNE.x + Math.sin(a) * r, fran - 0.3 + (till + 1.5 - fran) * t, INNE.z + 0.2 + Math.cos(a) * 0.7);
  };
  for (let n = 0; n < SPIRALER + UT; n++) for (let i = 0; i <= BITAR; i++) {
    const t = i / BITAR;
    vag(n, t, p);
    vag(n, t + 0.01, q).sub(p);
    const l = Math.hypot(q.x, q.y) || 1, br = (n < SPIRALER ? 0.11 + 0.09 * slump(n, 92) : 0.07) * Math.sin(P * klam(t * 0.94 + 0.03)) ** 0.6;
    for (const s of [-1, 1]) pos.push(p.x - (q.y / l) * br * s, p.y + (q.x / l) * br * s, p.z), b.push(t, s, slump(n, 93), +(n >= SPIRALER));
    if (i) { const k = pos.length / 3 - 4; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const u = { tid: { value: 0 }, upp: { value: 0 }, ut: { value: 0 }, dn: dimma.nara, dl: dimma.langt }, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('b', new THREE.Float32BufferAttribute(b, 4)).setIndex(index);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute vec4 b;varying vec4 vB;varying float vD;void main(){vB=b;vec4 mv=modelViewMatrix*vec4(position,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    // Varje band är en pust som far fram längs sin väg med en tunn svans efter sig.
    fragmentShader: `uniform float tid,upp,ut,dn,dl;varying vec4 vB;varying float vD;void main(){float huvud=mod(tid*1.15+vB.z*1.6,1.6)-.05,t=vB.x,a=smoothstep(huvud-.55,huvud-.05,t)*(1.-smoothstep(huvud-.02,huvud,t));
a*=mix(upp,ut,vB.w)*(1.-smoothstep(.55,1.,abs(vB.y)))*.85*(1.-smoothstep(dn,dl,vD));if(a<.01)discard;gl_FragColor=vec4(.8,.97,1.,a);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 3;
  return { m, u };
}

export function andetaget(vy: Varldsvy, ljus: Sken, trad: TradLage, sk: number) {
  const { d, klatt } = trad, [fran, till] = d.flykt, [a, b] = [d.hyllor[fran], d.hyllor[till]], [kx, , kz] = kanten(HAL_Y, 1), hal = new THREE.Vector3(kx - 0.1, HAL_Y, kz + KANT * 0.93), luft = banden(hal, a.y, b.y);
  vy.rot.add(luft.m);
  // Löven ligger på hyllan där den lilla väntar.
  const N = 16, hem = Array.from({ length: N }, (_, i) => ({ x: a.x + (slump(i, 94) - 0.5) * (a.b + 0.3), z: INNE.z + (slump(i, 95) - 0.35) * 1.5, vrid: slump(i, 96) * 6.3, sen: slump(i, 97) * 0.3, topp: b.y - a.y + 0.5 + slump(i, 98) * 1.2 }));
  const loven: Plats[] = hem.map((h) => ({ x: h.x, y: a.y, z: h.z, s: 0, vaken: 1 })), lyft = hem.map(() => 0), TON = ['#f2b84a', '#e58a3c', '#cfd65a', '#f6d774'].map((q) => new THREE.Color(q));
  loven.forEach((q, i) => (q.farg = TON[i % 4]));
  const klunga = new Klunga(vy, lys(tjocktlov(0.42, '#ffffff', 0.22, 0.4, 4), 0.4), loven, 0.02);
  // Hit ska den lilla, och nu ska hon hoppa. Den stora ska sitta för hålet.
  const hit = new Visare('skall'), upp = new Visare('skall'), sken = ljus.ny({ x: b.x, y: b.y + 0.25, z: INNE.z + 0.3, r: 1.6, gloria: 1.9, farg: VEMFARG.skall, fri: true }), ring = vy.ring(0.86, 'klibb', 'hall', hal.x, hal.y - 0.1, hal.z + 0.1);
  vy.lagg(hit.g, b.x, b.y + 1.75, INNE.z + 0.7);
  vy.lagg(upp.g, 0, 0, 0);
  ring.g.rotation.x = P / 2;
  let syns = 0;
  const [inn, haller, utat] = T.andas;

  vy.uppdatera.push((t, dt) => {
    const e = vy.v.hundar[sk], sover = trad.fas === 'sover' && vy.v.hundar.some((h) => h.z < d.glanta + 6), framme = sover && trad.ute[fran] > 0.6 && !trad.uppe, tackt = trad.tackt > 0.5;
    syns += ((framme ? 1 : 0) - syns) * Math.min(1, dt * 6);
    luft.u.tid.value = t;
    luft.u.upp.value = sover ? trad.vind * trad.tackt : 0;
    luft.u.ut.value = sover ? trad.vind * (1 - trad.tackt) : 0;
    luft.m.visible = luft.u.upp.value + luft.u.ut.value > 0.01;
    // Så långt in i andetaget är trädet: dallret växer medan det drar in luft.
    const dallrar = trad.andas < inn + haller ? mjuk(klam(trad.andas / inn)) : 0;
    klunga.g.visible = syns > 0.02;
    if (klunga.g.visible) loven.forEach((q, i) => {
      const h = hem[i], far = tackt && trad.vind > 0.05 && trad.andas > inn + haller + h.sen;
      lyft[i] = klam(lyft[i] + (far ? dt / 0.75 : -dt / 2.1));
      const l = mjuk(lyft[i]), v = h.vrid + l * 5.5 + (far ? 0 : Math.sin(t * 1.7 + i) * 0.25 * l), runt = mjuk(klam(l * 3));
      q.x = h.x + (INNE.x + Math.sin(v) * 1.75 - h.x) * runt;
      q.z = h.z + (INNE.z + 0.25 + Math.cos(v) * 0.65 - h.z) * runt;
      q.y = a.y + 0.07 + l * h.topp + dallrar * 0.05 * (1 + Math.sin(t * 13 + i * 2));
      q.vrid = h.vrid + l * 7;
      q.luta = l * 1.2 * Math.sin(t * 3 + i) + dallrar * 0.25 * Math.sin(t * 13 + i * 1.7) * (1 - l);
      q.rull = l * 1.1 * Math.cos(t * 2.6 + i * 1.3);
      q.s = syns * (0.8 + 0.35 * slump(i, 99));
    });
    klunga.g.visible && klunga.rita(d.inne.z + 4);
    const redo = framme && tackt && trad.senast === fran && !trad.fangad, nu = redo && !trad.flyger && trad.andas > inn - 0.05 && trad.andas < inn + haller + utat * 0.8;
    hit.rita(t, dt, redo || (framme && !!trad.flyger));
    upp.g.position.set(e.x, e.y + 1.75, e.z + 0.3);
    upp.rita(t, dt, nu, 0.45);
    sken.styrka += ((redo ? 0.55 + 0.15 * Math.sin(t * 4) : 0) - sken.styrka) * Math.min(1, dt * 6);
    ring.rita(t, dt, { visa: framme && klatt.fas === 'sitter' && klatt.pa <= d.lufthal && trad.senast <= fran && trad.senast >= fran - 1, nara: true, haller: tackt });
  });
}
