import * as THREE from 'three';
import { ARKET, vikt } from '../../regler/kontor/vikning';
import { BLACK, glsl, malatMaterial, slump } from '../former';
import { klam } from './del';
import { ritaArket } from './teckningar';

/**
 * Jättearket som blir ett pappersflygplan. Pappret är ett rutnät som viks hörn för hörn efter var hundarna är: först de två hörnen, och sedan kölen och vingarna.
 * `u` går tvärs över arket med 0 i mitten och `w` bakåt från nosen. Rutorna är så stora att vecken alltid går längs rutornas kanter.
 */
const RUTA = 0.4, NU = Math.round(ARKET.b / RUTA) + 1, NW = Math.round(ARKET.d / RUTA) + 1, HALV = ARKET.b / 2;
/** Köl och vingar: så långt ut från mitten går kölens vägg, och hur mycket väggen och vingen lutar när planet är vikt. */
const KOL = 0.8, VAGGEN = 0.82, VINGEN = 0.13;
const { sin, cos, abs, min, max, hypot } = Math;

export interface Arkform {
  /** Hur långt hörnen är vikta, 0–1. */ veck: readonly [number, number];
  /** 0 är ett platt ark och 1 ett plan. Lite över 1 är vingar som slår upp. */ form: number;
  /** Pappret buktar: hur högt varje punkt lyfter från det platta läget. */ bukt?: (u: number, w: number) => number;
  /** Vingspetsarna böjs uppåt eller neråt. */ flex?: number;
  /** Hur skrynkligt det har blivit, 0 och uppåt. */ skrynk?: number;
}

export class Jattearket {
  readonly g = new THREE.Group();
  private lage = new Float32Array(NU * NW * 3);
  private geo = new THREE.BufferGeometry();
  private u = { ark: { value: ritaArket(ARKET.b, ARKET.d) }, veck: { value: new THREE.Vector2() }, form: { value: 0 } };
  constructor() {
    const ark = new Float32Array(NU * NW * 2), index: number[] = [];
    for (let j = 0; j < NW; j++) for (let i = 0; i < NU; i++) {
      ark.set([i * RUTA - HALV, j * RUTA], (j * NU + i) * 2);
      if (i === NU - 1 || j === NW - 1) continue;
      // Rutans delning går åt samma håll som vecket på sin sida.
      const a = j * NU + i, b = a + 1, c = a + NU, d = c + 1;
      if (i * RUTA < HALV - 0.01) index.push(a, c, b, b, c, d);
      else index.push(a, c, d, a, d, b);
    }
    const plats = new THREE.BufferAttribute(this.lage, 3).setUsage(THREE.DynamicDrawUsage);
    this.geo.setAttribute('position', plats).setAttribute('ark', new THREE.BufferAttribute(ark, 2)).setAttribute('color', new THREE.BufferAttribute(new Float32Array(NU * NW * 3).fill(1), 3)).setAttribute('normal', new THREE.BufferAttribute(new Float32Array(NU * NW * 3).fill(0).map((_, i) => +(i % 3 === 1)), 3)).setIndex(index);
    const m = malatMaterial('jattearket', `
vec2 a=vArk;vec3 f=gl_FrontFacing?texture2D(ark,vec2(a.x/${ARKET.b.toFixed(2)}+.5,1.-a.y/${ARKET.d.toFixed(2)})).rgb:mix(${glsl('#dfe9f4')},${glsl('#cfdcec')},step(.5,fract(a.y/1.6))*.5);
float ut=abs(a.x),kant=min(${HALV.toFixed(2)}-ut,min(a.y,${ARKET.d.toFixed(2)}-a.y)),s=a.x<0.?veck.x:veck.y,dia=abs(a.y-ut)*.7071,q=a.y<ut?a.y:ut;
vec3 bl=${glsl(BLACK)};
f=mix(f,${glsl('#8b9fbb')},form*(1.-smoothstep(.016,.034,min(abs(q-${KOL.toFixed(2)}),abs(q)+.004)))*.9);
f=mix(f,bl,smoothstep(.02,.1,s)*(1.-smoothstep(.026,.046,dia)));
diffuseColor.rgb=mix(bl,f,smoothstep(.026,.046,kant));`, { huvud: 'uniform sampler2D ark;uniform vec2 veck;uniform float form;varying vec2 vArk;\n', uniformer: this.u, horn: ['attribute vec2 ark;varying vec2 vArk;\n', 'vArk=ark;'] });
    m.side = THREE.DoubleSide;
    // Varje ruta är plan, så att pappret får skarpa veck.
    Object.assign(m, { flatShading: true });
    // Ljuset lyser lite igenom pappret, så att skuggsidan aldrig blir mörk.
    (m as THREE.MeshToonMaterial).emissive.set('#3d3a40');
    const mesh = new THREE.Mesh(this.geo, m);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    this.g.add(mesh);
    this.g.rotation.order = 'ZYX';
    this.forma({ veck: [0, 0], form: 0 });
  }
  /** Räknar om alla hörn. `y` är 0 under kölen, och mitten av arket ligger i origo. */
  forma({ veck, form, bukt, flex = 0, skrynk = 0 }: Arkform) {
    const v1 = VAGGEN * form, v2 = VINGEN * form, [s1, c1, s2, c2] = [sin(v1), cos(v1), sin(v2), cos(v2)];
    for (let j = 0, n = 0; j < NW; j++) for (let i = 0; i < NU; i++, n += 3) {
      const u = i * RUTA - HALV, w0 = j * RUTA, sida = u < 0 ? -1 : 1;
      let q = abs(u), w = w0, h = 0.015;
      if (w0 < q - 0.01) {
        // Hörnet utanför strecket fälls runt det, lite i taget efter var den lilla springer.
        const t = (q + w0) / 2, d = (q - w0) / Math.SQRT2, a = Math.PI * 0.985 * (sida < 0 ? vikt(veck[0], 1 - t / HALV) : vikt(veck[1], t / HALV));
        q = t + (d * cos(a)) / Math.SQRT2;
        w = t - (d * cos(a)) / Math.SQRT2;
        h += d * sin(a) + (a > 2.6 ? min(0.045, d * 0.16) : 0);
      }
      const k = min(KOL, w), utanfor = max(0, q - k), inne = min(q, k), botten = (KOL - k) * s1;
      let x = inne * c1 + utanfor * c2, y = botten + inne * s1 + utanfor * s2;
      // Höjden över pappret räknas rakt ut från den vägg eller vinge där punkten ligger.
      const [nx, ny] = utanfor > 0.01 ? [-s2, c2] : [-s1, c1];
      x += nx * h;
      y += ny * h + flex * (utanfor / 2.4) ** 2 + (bukt?.(u, w0) ?? 0);
      if (skrynk) { const r = Math.round(x * 5) + Math.round(w * 5) * 31; y += (slump(r, 3) - 0.5) * 0.1 * skrynk * klam(hypot(x, (w - 5) * 0.4) * 0.6); w += (slump(r, 5) - 0.5) * 0.07 * skrynk; }
      this.lage[n] = sida * x;
      this.lage[n + 1] = y;
      this.lage[n + 2] = w - ARKET.d / 2;
    }
    (this.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.u.veck.value.set(veck[0], veck[1]);
    this.u.form.value = klam(form);
  }
}
