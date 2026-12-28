import * as THREE from 'three';
import type { KungKatt } from '../../regler/kontor/katten';
import { BOCKER, HYLLA, HYLLFOT, HYLLOR, LAMPOR, liggande } from '../../regler/kontor/raseriet';
import { INST } from '../../installningar';
import { boll, brada, lada, pa } from '../former';
import type { Varldsvy } from '../varldsvy';
import { lampornas, LAMPPLATS } from './chefsrum';
import { klam, mjuk, mot } from './del';
import { bok, P, type G } from './form';
import type { Kattfigur } from './kattfigur';
import type { Samling } from './samling';

/** När Kung Katt blir rasande, i bild: vrålet, lamporna som slocknar och bokhyllorna som välter. Reglerna ligger i `src/regler/kontor/raseriet.ts`. */
const { sin, cos, min, max, floor } = Math, T = INST.kontor.katten.raseri;
const FARGER = ['#c2475c', '#3f7fc4', '#ffc933', '#3f9a7a', '#7f6fc4', '#e8804c', '#fff0d8', '#5fb4c8'], TRA = '#7d4630', KANT = '#a9683f', slump = (n: number) => { const x = sin(n * 91.7) * 4375.5; return x - floor(x); };
/** Hyllan när den står, full med böcker. Origo är framkanten på golvet, x går in mot väggen och öppningen är åt minus x. */
function hyllan(nr: number): G[] {
  const { b, h, d } = HYLLA, m = d / 2, del: G[] = [pa(brada(0.16, h, b, '#8f5238'), d - 0.08, h / 2, 0)];
  for (const s of [-1, 1]) del.push(pa(lada(d, h, 0.24, TRA, 0.06), m, h / 2, s * (b / 2 - 0.12)));
  // Baksidan syns när den ligger ner: tre brädor, två reglar och kungens krona.
  for (const z of [-1, 1]) del.push(pa(brada(0.03, h - 0.3, 0.06, '#5f3524'), d + 0.005, h / 2, z * b * 0.17));
  for (const y of [0.55, h - 0.55]) del.push(pa(lada(0.12, 0.34, b - 0.1, KANT, 0.04), d + 0.02, y, 0));
  del.push(pa(brada(0.05, 0.34, 1.3, '#ffc933'), d + 0.03, h / 2 - 0.4, 0), ...[-1, 0, 1].flatMap((z) => [pa(brada(0.05, z ? 0.62 : 0.8, 0.24, '#ffc933'), d + 0.03, h / 2 - 0.05, z * 0.5), pa(boll(0.13, '#ffe28a', 8), d + 0.05, h / 2 + (z ? 0.36 : 0.45), z * 0.5)]));
  const plan = [0.14, 1.52, 2.9, 4.28];
  for (const [n, y] of [...plan, h - 0.12].entries()) {
    del.push(pa(lada(d - 0.05, 0.24, b - 0.2, KANT, 0.05), m, y, 0));
    if (n === plan.length) break;
    // Böckerna står tätt, och en och annan lutar mot sin granne.
    for (let z = -b / 2 + 0.4, i = 0; z < b / 2 - 0.45; i++) {
      const f = slump(nr * 50 + n * 13 + i), tj = 0.2 + 0.17 * f, hojd = 0.78 + 0.32 * slump(nr * 31 + n * 7 + i * 3), lut = f > 0.86 ? 0.16 : 0;
      if (slump(nr * 5 + n * 11 + i * 1.7) > 0.07) del.push(pa(brada(0.95, hojd, tj, FARGER[floor(slump(nr * 17 + n * 5 + i * 2.3) * FARGER.length)]), 0.62 + 0.1 * f, y + 0.12 + hojd / 2, z + tj / 2, [lut, 0, 0]));
      z += tj + 0.03 + lut * 0.7;
    }
  }
  return del;
}
/** Skuggan av hyllan på golvet. Den växer ut från väggen och mörknar tills hyllan slår i. */
function hyllskugga() {
  const u = { styrka: { value: 0 }, matt: { value: new THREE.Vector2(HYLLA.h, HYLLA.b) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(HYLLA.h, HYLLA.b).rotateX(-P / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'uniform vec2 matt;varying vec2 vP;void main(){vP=position.xz/matt+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float styrka;uniform vec2 matt;varying vec2 vP;
void main(){float ut=.25+.75*styrka;vec2 p=vec2(1.-vP.x,vP.y),h=vec2(matt.x*ut,matt.y)*.5,q=abs(vec2(p.x*matt.x-h.x,(p.y-.5)*matt.y))-h+.35;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.35;
float inne=1.-smoothstep(-.22,0.,d),linje=1.-smoothstep(.04,.1,abs(d+.14));float a=max(inne*(.16+.4*styrka),linje*(.3+.6*styrka))*smoothstep(0.,.12,styrka);if(a<.01)discard;
gl_FragColor=vec4(mix(vec3(.12,.05,.13),vec3(1.,.36,.2),linje),a);
#include <colorspace_fragment>
}`,
  }));
  m.renderOrder = 2;
  m.visible = false;
  return { m, u };
}
/** Vrålet: bågar som far ut ur gapet, som i en serietidning. */
function vralet() {
  const u = { t: { value: 0 }, styrka: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec2 vP;void main(){vP=position.xy;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*11.;gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float t,styrka;varying vec2 vP;
void main(){float d=length(vP),a=atan(vP.x,-vP.y),n=floor(d*5.-t*2.6),v=fract(d*5.-t*2.6),sida=abs(sin(a))-.1*cos(a)*cos(a),bit=smoothstep(.76,.97,sida),tj=(.07+.09*d)*bit,bage=smoothstep(tj+.05,tj,abs(v-.5));
float al=bage*step(.02,bit)*smoothstep(.34,.46,d)*(1.-smoothstep(.62,.95,d))*styrka*.85;if(al<.01)discard;gl_FragColor=vec4(vec3(1.,.97,.9),al);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 6;
  m.visible = false;
  return { m, u };
}

export function raseribilden(rum: THREE.Object3D, S: Samling, vy: Varldsvy, q: KungKatt, figur: Kattfigur) {
  const R = q.ras, skugga = hyllskugga(), vral = vralet(), sken = [1, 1, 1, 1, 1, 1], a = new THREE.Vector3(), c = new THREE.Color(), MORK = new THREE.Color('#5b4a42'), VARM = new THREE.Color('#fff3c4');
  rum.add(skugga.m, vral.m);
  const hyllor = HYLLOR.map(({ s, z }, n) => {
    const rot = new THREE.Group(), kropp = S.sak(hyllan(n));
    rot.position.set(s * HYLLFOT, 0, z);
    rot.rotation.y = s > 0 ? 0 : P;
    rot.add(kropp);
    rum.add(rot);
    // Böckerna som ligger överst far av när den faller.
    const losa = BOCKER[n].map((_, i) => { const m = S.sak(bok(1.5, 0.28, 1.1, FARGER[(n * 3 + i * 2) % FARGER.length])); rum.add(m); return m; });
    return { kropp, losa, s, z };
  });
  // Rören under lamporna: varma när de lyser och mörka när de har slocknat.
  const ror = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.05, 2.4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), LAMPOR.length), M = new THREE.Matrix4(), e = new THREE.Euler();
  LAMPOR.forEach(([s, nr], i) => { const [x, y, z] = LAMPPLATS(s, nr); ror.setMatrixAt(i, M.makeRotationFromEuler(e.set(0, 0, s * 0.35)).setPosition(x, y, z)); ror.setColorAt(i, VARM); });
  ror.frustumCulled = false;
  rum.add(ror);
  let pys = 0;
  return {
    /** Hur mörkt det är i rummet, från 0 till 1. */
    mork: 0,
    /** Var hyllorna är, för den som ska avgöra om de syns i bild. */
    rutor: HYLLOR.map(({ s, z }) => new THREE.Box3(new THREE.Vector3(min(s * 3, s * 12.6), 0, z - 3.6), new THREE.Vector3(max(s * 3, s * 12.6), HYLLA.h + 1.6, z + 3.9))),
    /** Ryk ur öronen. */
    ryk(n: number) { for (const s of [-1, 1]) { figur.huvud.localToWorld(a.set(s * 2.1, 1.9, 0)); vy.puff(a.x, a.y, a.z, '#fff3e6', n, 2.6); } },
    rita(t: number, dt: number, forst: boolean) {
      // ---------- Lamporna ----------
      let ljus = 0;
      LAMPOR.forEach(([s, nr], i) => {
        const pa_ = i >= R.slackta ? 1 : 0;
        sken[i] = forst ? pa_ : mot(sken[i], pa_, pa_ ? 5 : 8, dt);
        ljus += sken[i];
        lampornas[s > 0 ? 'hoger' : 'vanster'].value.setComponent(nr, sken[i]);
        ror.setColorAt(i, c.copy(MORK).lerp(VARM, sken[i]));
      });
      ror.instanceColor!.needsUpdate = true;
      this.mork = 1 - ljus / LAMPOR.length;
      // ---------- Hyllorna ----------
      hyllor.forEach(({ kropp, losa, s, z }, n) => {
        const h = R.hyllor[n], nu = R.pa && R.nr === n, f = h.fall * (P / 2);
        // Strax innan den faller gungar den av vrålet.
        kropp.rotation.z = f + (nu && h.fall <= 0 ? sin(t * 15) * 0.02 * R.vral : 0);
        const u = !h.fall ? 0 : nu ? klam((R.t - T.stampar - T.faller * 0.45) / (T.faller * 0.55 + 0.3)) : 1, lut = min(f, 0.4);
        losa.forEach((m, i) => {
          const [ut, fram, vrid] = BOCKER[n][i], lag = floor(i / 2), x0 = 0.75, y0 = HYLLA.h + lag * 0.28, z0 = (i % 2 ? 0.95 : -0.95) + (slump(i + n * 9) - 0.5) * 0.3;
          const xv = x0 * cos(lut) - y0 * sin(lut), yv = x0 * sin(lut) + y0 * cos(lut), g = u, topp = 1.1 + 0.5 * slump(i * 3 + n);
          m.position.set(s * (HYLLFOT + xv + (-ut - xv) * g), yv * (1 - g * g) + topp * 4 * g * (1 - g) * 0.4, z + z0 * s + (fram - z0 * s) * g);
          m.rotation.set(sin(g * P) * 1.1 * (i % 2 ? 1 : -1), blandvinkel(P / 2 + (slump(i * 7 + n) - 0.5) * 0.4, vrid, g), s * lut * (1 - g) + sin(g * P) * 0.8);
        });
      });
      const h = R.pa ? R.hyllor[R.nr] : null;
      skugga.m.visible = !!h && h.skugga > 0.01 && !h.ligger;
      if (h && skugga.m.visible) {
        const l = liggande(R.nr);
        skugga.m.position.set(l.x, 0.07, l.z);
        // Den växer ut från väggen, åt vilket håll det än är.
        skugga.m.rotation.y = HYLLOR[R.nr].s > 0 ? 0 : P;
        skugga.u.styrka.value = mjuk(h.skugga);
      }
      // ---------- Vrålet ----------
      const v = R.vral;
      vral.m.visible = v > 0.01;
      if (!vral.m.visible) return;
      figur.huvud.localToWorld(a.set(0, -1.5, 3.4));
      vral.m.position.copy(a);
      vral.u.t.value = R.t;
      vral.u.styrka.value = v;
      if ((pys -= dt) < 0) (pys = 0.14), vy.puff(a.x + (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random()), a.y - 1.4, a.z + 2.5, '#fff8ea', 1, 5);
    },
  };
}
const blandvinkel = (a: number, b: number, f: number) => a + (b - a) * f;
