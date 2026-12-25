import * as THREE from 'three';
import { INST } from '../installningar';
import type { Forsplan } from '../regler/forsen';
import type { Havet } from '../regler/havet';
import type { Bubblor } from './bubblor';
import { boll, cyl, dimma, farga, ihop, lada, pa, ror, sak, slump } from './former';
import { bjalke, MASSING, TRA } from './gangspel';
import { Flock, ihav, type Havspensel, samman } from './havsfarg';
import { BERG, grenkorall, hjarnkorall, kelp, KORALL, rorsvamp, solfjader } from './korall';
import { sten } from './klippor';
import { stenform } from './revform';
import { VEMFARG } from './ringar';
import { Handlingsknapp } from './symbol';
import type { Varldsvy } from './varldsvy';

const P = Math.PI, { sin, cos, min, max, abs } = Math, F = INST.hav.fors;
const klam = (v: number, a = 0, b = 1) => max(a, min(b, v)), mjuk = (v: number) => { const q = klam(v); return q * q * (3 - 2 * q); };
const VEM = ['skall', 'klibb'] as const, SIDA = [-1, 1] as const;
/** Här sitter gångjärnen till luckorna, spakarnas led och mitten av ringarna. */
const LUCKA = { y: 3.55, x: 3.55, b: 3.7 }, SPAK = { x: 1.5, y: 1.35 }, RING = { y: 2.05, r: 1.95 };

/** Det som står still i rännan: stenarna, åsen där den delar sig, bjälkarna över luckorna, linorna och korallerna längs kanterna. */
export function rannan(pensel: Havspensel, p: Forsplan) {
  const { delat: d } = p;
  p.stenar.forEach((q, n) => {
    pensel.stort(q.z, stenform(q.x, q.z, q.r, 2.7), ...[0.5, 2.3, 4].map((a, k) => pa(sten(0.42 + 0.12 * k, n * 5 + k, BERG[k]), q.x + cos(a) * q.r * 0.95, 0.12, q.z + sin(a) * q.r * 0.95)));
    pensel.stort(q.z, pa(grenkorall(1.1, KORALL[n * 2], n + 60), q.x + 0.1, 2.65, q.z - 0.1), pa(hjarnkorall(0.34, KORALL[5], n + 62), q.x - 0.45, 2.7, q.z + 0.35));
  });
  // Åsen: runda bumlingar på rad, smalast i ändarna.
  const antal = 13;
  for (let k = 0; k < antal; k++) {
    const f = k / (antal - 1), z = d.z0 - 1.2 + (d.z1 - d.z0 + 2.4) * f, s = 0.55 + 0.45 * mjuk(sin(f * P) * 2.4);
    pensel.stort(z, pa(sten(1, k + 80, BERG[k % 4]), (slump(k, 3) - 0.5) * 0.2, 0.4 * s, z, [0, k * 2.1, 0], [1.02 * s, (0.9 + 0.25 * slump(k, 5)) * s, 1.75 * s]));
    if (k % 3 === 1) pensel.stort(z, pa(k % 2 ? grenkorall(0.9, KORALL[k % 6], k) : rorsvamp(0.8, KORALL[k % 6], k), 0, 1.35 * s, z));
  }
  for (const i of [0, 1] as const) {
    const a = SIDA[i], b = -a, x = b * LUCKA.x;
    // Bjälken som luckan hänger i, och linan från spaken över åsen till vännens lucka.
    pensel.stort(d.lucka, bjalke([b * 1.1, LUCKA.y + 0.12, d.lucka], [b * 6.6, LUCKA.y + 0.3, d.lucka], 0.17), bjalke([b * 1.2, 0, d.lucka + 0.1], [b * 1.15, LUCKA.y + 0.5, d.lucka + 0.02], 0.16));
    pensel.stort((d.spak + d.lucka) / 2, ror([[a * SPAK.x, SPAK.y + 0.1, d.spak - 0.1], [a * 0.9, 2.35, d.spak - 1.2], [0, 2.62, (d.spak + d.lucka) / 2], [b * 1.2, 3.5, d.lucka + 1], [x - b * 1.1, LUCKA.y + 0.2, d.lucka + 0.12]], 0.075, VEMFARG[VEM[i]], 40, 7));
    pensel.stort(d.spak, pa(cyl(0.2, 0.26, 0.5, MASSING, 12), a * (SPAK.x - 0.25), SPAK.y, d.spak, [0, 0, P / 2]));
  }
  // Koraller högt upp på klipporna, så att man ser hur fort det går.
  for (let z = p.z0 - 3, k = 0; z > p.z1 + 3; z -= 4.6, k++) for (const s of SIDA) {
    const n = k * 2 + (s > 0 ? 1 : 0), h = 0.9 + slump(n, 4) * 0.8, f = KORALL[n % 6], zz = z - slump(n, 6) * 2;
    if (abs(zz - d.lucka) < 2.5) continue;
    pensel.stort(zz, pa([grenkorall, rorsvamp, solfjader][n % 3](h, f, n), s * (6.9 + slump(n, 8) * 0.8), 4.3 + slump(n, 9) * 0.5, zz, [0, s * -0.6, s * 0.15]));
  }
}

/** Strimmor som far med strömmen, lite fortare än hundarna. */
function strimmorna(p: Forsplan) {
  const N = 110, form = new THREE.SphereGeometry(0.5, 7, 4), s = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), u = { zz: { value: 0 }, fas: { value: 0 }, kraft: { value: 0.5 }, dn: dimma.nara, dl: dimma.langt };
  for (let i = 0; i < N; i++) s.setXYZW(i, slump(i, 1), slump(i, 2), slump(i, 3), slump(i, 4));
  form.setAttribute('s', s);
  const m = new THREE.InstancedMesh(form, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `uniform float zz,fas,kraft;attribute vec4 s;varying float vA,vD;varying vec3 vN;
void main(){float z=zz+mod(s.x*60.-fas,60.)-46.,l=1.4+s.w*2.2*(.5+kraft),x=(s.y-.5)*10.8;
// Tätast vid sidorna, så att hundarna syns.
x=sign(x)*mix(abs(x),5.4,.35);
vec3 p=vec3(x+position.x*.075,.35+s.z*4.4+position.y*.06+sin(position.z*2.+s.x*40.+fas*.2)*.06,z+position.z*l*2.);
vec4 mv=viewMatrix*vec4(p,1.);vD=-mv.z;vN=normal;
vA=(1.-abs(position.z)*1.6)*(.45+.55*kraft)*smoothstep(${(p.z0 + 5).toFixed(1)},${(p.z0 - 3).toFixed(1)},z)*smoothstep(${(p.z1 - 5).toFixed(1)},${(p.z1 + 2).toFixed(1)},z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform float dn,dl;varying float vA,vD;varying vec3 vN;void main(){float a=vA*.8*(1.-smoothstep(dn,dl,vD))*smoothstep(4.,9.,vD);if(a<.02)discard;gl_FragColor=vec4(mix(vec3(.75,.95,1.),vec3(1.),step(0.,vN.y)),a);
#include <colorspace_fragment>
}`,
  }), N);
  m.frustumCulled = false;
  m.renderOrder = 3;
  return { m, u };
}

/** Strömmen: ringarna, spakarna, luckorna och tunneln av sjögräs. Svaret är hur mycket fart det är just nu, 0 till 1, för kameran. */
export function strommen(vy: Varldsvy, hav: Havet, bubblor: Bubblor) {
  const q = hav.revet.fors, lage = { fart: 0 };
  if (!q) return lage;
  const { p } = q, { delat: d } = p, rot = new THREE.Group(), { m: strimmor, u } = strimmorna(p), o = new THREE.Object3D();
  vy.rot.add(rot, strimmor);
  // Ringarna: en halva i varje hunds färg, för de måste styra ihop, med bubblor runt om.
  const M = 40, halva = (s: number) => pa(farga(new THREE.TorusGeometry(RING.r, 0.13, 8, M / 2, P), VEMFARG[VEM[s > 0 ? 1 : 0]]), 0, 0, 0, [0, 0, s > 0 ? -P / 2 : P / 2]);
  const ringar = new Flock(ihop([halva(-1), halva(1), ...Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * 2 * P + 0.1, r = RING.r + (k % 2 ? 0.2 : -0.14); return pa(boll(0.1 + 0.07 * slump(k, 2), '#eafcff', 8), cos(a) * r, sin(a) * r, 0.08 - 0.16 * (k % 3 === 0 ? 1 : 0)); })]), p.ringar.length, 0.03);
  rot.add(ringar.g);
  // Spakarna: en i varje väg, med en stor kula i hundens färg.
  const spakar = VEM.map((vem, i) => {
    const g = ihav(sak(samman([cyl(0.07, 0.09, 1.1, TRA, 9), pa(boll(0.27, VEMFARG[vem], 16), 0, 0.68, 0), pa(boll(0.06, '#ffffff', 8), -0.1, 0.8, 0.2)].map((g) => (g.attributes.uv && g.deleteAttribute('uv'), pa(g, 0, 0.45, 0)))), 0.04), 0.04), knapp = new Handlingsknapp(vem, 0.8);
    g.position.set(SIDA[i] * (SPAK.x + 0.12), SPAK.y, d.spak);
    knapp.g.position.set(SIDA[i] * (SPAK.x + 0.5), SPAK.y + 2.3, d.spak);
    rot.add(g, knapp.g);
    return { g, knapp, slag: 0 };
  });
  // Luckorna: plankor på en regel, med gångjärnen högst upp.
  const luckor = SIDA.map((s, i) => {
    const B = LUCKA.b, n = 6, H = LUCKA.y - 0.15, g = ihav(sak(samman([
      ...Array.from({ length: n }, (_, k) => pa(lada(B / n - 0.05, H - 0.12 * slump(k, 4 + i), 0.13, TRA, 0.04), (-0.5 + (k + 0.5) / n) * B, -H / 2, 0)),
      ...[-0.55, -H + 0.6].map((y) => pa(lada(B - 0.1, 0.26, 0.12, '#7a5236', 0.04), 0, y, 0.12)), ...[-1, 1].map((k) => pa(cyl(0.13, 0.13, 0.4, MASSING, 10), k * B * 0.32, 0, 0, [0, 0, P / 2])),
      // En tass i färgen på den som öppnar den.
      pa(cyl(0.62, 0.62, 0.08, '#fff6dc', 22), 0, -H * 0.5, 0.14, [P / 2, 0, 0]), ...([[0, -0.12, 0.27, 0.21], [-0.31, 0.12, 0.11, 0.14], [-0.11, 0.3, 0.11, 0.14], [0.13, 0.3, 0.11, 0.14], [0.33, 0.12, 0.11, 0.14]] as const).map(([x, y, a, b]) => pa(cyl(1, 1, 0.08, VEMFARG[VEM[i ? 0 : 1]], 14), x, -H * 0.5 + y, 0.18, [P / 2, 0, 0], [a, 1, b])),
    ].map((g) => (g.attributes.uv && g.deleteAttribute('uv'), g))), 0.045), 0.045);
    g.position.set(s * LUCKA.x, LUCKA.y, d.lucka);
    rot.add(g);
    return { g, v: 0 };
  });
  // Tunneln av sjögräs, som lutar in över vägen och viker undan för hundarna.
  const antal = 34, blad = new Flock(kelp(4.5, 5), antal, 0.03), lut = new Float32Array(antal).fill(0.55);
  rot.add(blad.g);
  let bubbla = 0, dragen = 0;
  vy.uppdatera.push((t, dt) => {
    const mitt = (vy.v.hundar[0].z + vy.v.hundar[1].z) / 2, aker = q.fas === 'aker', nara = mitt < p.z0 + 40 && mitt > p.z1 - 30 && !hav.ubat?.framme;
    lage.fart += ((aker ? klam((q.fart - 5) / (F.mest - 5)) * mjuk(q.tid / 1.2) : 0) - lage.fart) * min(1, dt * 3);
    rot.visible = strimmor.visible = nara;
    if (!nara) return;
    dragen += dt * (aker ? q.fart * 1.25 : 9);
    u.zz.value = klam(mitt, p.z1 + 14, p.z0 - 8);
    u.fas.value = (dragen + u.zz.value) % 60;
    u.kraft.value = 0.35 + 0.65 * lage.fart;
    p.ringar.forEach((r, n) => {
      const tid = q.tagna[n], f = tid >= 0 ? tid / 0.42 : 0, vax = tid >= 0 ? (1 + 0.6 * f) * (1 - mjuk(f * 1.2 - 0.2)) : 1 + 0.035 * sin(t * 3 + n);
      o.position.set(r.x, RING.y + 0.06 * sin(t * 1.7 + n), r.z - (tid >= 0 ? f * 2 : 0));
      o.rotation.set(0, 0, 0.12 * sin(t * 0.9 + n));
      o.scale.setScalar(max(0.001, vax));
      o.updateMatrix();
      ringar.m.setMatrixAt(n, o.matrix);
      if (tid >= 0 && tid < dt * 1.5) for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * P; bubblor.ny(r.x + cos(a) * RING.r, RING.y + sin(a) * RING.r, r.z - 1, 0.1 + 0.12 * slump(k, n), 1.4); }
    });
    ringar.klar();
    for (const i of [0, 1] as const) {
      const s = spakar[i], l = luckor[i], vag = mitt - d.spak;
      s.slag += ((q.slagen[i] ? 1 : 0) - s.slag) * min(1, dt * 16);
      s.g.rotation.set(-1.15 * s.slag + 0.12 * sin(t * 5 + i) * (q.tryckt[i] ? 0 : 1), 0, -SIDA[i] * 0.42);
      s.knapp.rita(t, dt, aker && !q.tryckt[i] && vag > -0.5 && vag < 24, q.kan(i));
      // Upp på en gång när spaken slås till, och sedan gungar den i strömmen.
      l.v += (q.lucka[i] - l.v) * min(1, dt * 20);
      l.g.rotation.x = 1.72 * l.v + 0.05 * sin(t * 3.4 + i * 2) * (0.4 + l.v);
    }
    const [z0, z1] = p.tang;
    for (let k = 0; k < antal; k++) {
      const s = SIDA[k % 2], z = z0 + ((z1 - z0) * (k + slump(k, 2) * 0.8)) / antal, x = s * (4.95 + 0.4 * slump(k, 3));
      const intill = max(0, ...vy.v.hundar.map((h) => mjuk(1 - abs(h.z - z) / 3.2) * mjuk((h.x * s - 0.6) / 2.2)));
      lut[k] += (0.62 - 0.95 * intill - lut[k]) * min(1, dt * 14);
      o.position.set(x, -0.05, z);
      o.rotation.set(-0.32 - 0.07 * sin(t * 2.1 + k), 0, s * (lut[k] + 0.06 * sin(t * 1.6 + k * 1.3)));
      o.scale.setScalar(0.85 + 0.3 * slump(k, 6));
      o.updateMatrix();
      blad.m.setMatrixAt(k, o.matrix);
    }
    blad.g.visible = mitt < z0 + 45 && mitt > z1 - 8;
    if (blad.g.visible) blad.klar();
    if (aker && (bubbla -= dt) < 0) {
      bubbla = 0.045;
      const h = vy.v.hundar[Math.random() < 0.5 ? 0 : 1];
      bubblor.ny(h.x + (Math.random() - 0.5) * 0.5, h.y + 0.3 + Math.random() * 0.4, h.z + 0.5, 0.06 + Math.random() * 0.12, 0.6);
    }
  });
  return lage;
}
