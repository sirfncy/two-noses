import * as THREE from 'three';
import { MATTAN, MATTHORN, mattkant, VECK } from '../../regler/kontor/musen';
import { glsl, malatMaterial, sak } from '../former';
import { klam, mjuk } from './del';
import { P } from './form';

/** Något som är under mattan och lyfter den: var det är, hur högt, hur brett och åt vilket håll det är avlångt. */
export interface Bula { x: number; z: number; h: number; r: number; vinkel: number }
const NX = 66, NZ = 44, { abs, hypot, sin, cos, max } = Math;

/** Den stora mattan i receptionen. Hela tyget följer med när något kryper under, och där den stora står är det alltid platt. I kanten finns fyra veck, stora nog för en mus. */
export class Matta {
  readonly g;
  /** Hur öppet varje veck är: 0 är som vanligt och 1 är vidöppet. */
  readonly oppna: [number, number, number, number] = [0, 0, 0, 0];
  private geo: THREE.BufferGeometry;
  private bas: Float32Array;
  private forr = '';
  constructor() {
    const { b, d } = MATTAN, r = MATTHORN, lage: number[] = [], monster: number[] = [], farg: number[] = [], index: number[] = [], gradde = new THREE.Color('#fff3df');
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
      let x = (i / NX - 0.5) * b, z = (j / NZ - 0.5) * d;
      // Runda hörn: det som sticker ut i hörnet dras in till en båge.
      const hx = abs(x) - (b / 2 - r), hz = abs(z) - (d / 2 - r);
      if (hx > 0 && hz > 0) { const k = max(hx, hz) / hypot(hx, hz); x = Math.sign(x) * (b / 2 - r + hx * k); z = Math.sign(z) * (d / 2 - r + hz * k); }
      lage.push(x, 0, z);
      // Mönstret räknas på den raka mattan, så att bården följer med runt hörnen.
      monster.push((i / NX - 0.5) * b, (j / NZ - 0.5) * d);
      farg.push(1, 1, 1);
      const a = j * (NX + 1) + i;
      if (i < NX && j < NZ) index.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2);
    }
    // Fransarna på kortsidorna. De ligger på golvet och lyfts tillsammans med kanten.
    for (const s of [-1, 1]) for (let i = 0; i < 17; i++) {
      const z = (i - 8) * 0.165, a = lage.length / 3, x0 = s * (b / 2 - 0.02), x1 = s * (b / 2 + 0.27 + 0.05 * sin(i * 2.7));
      lage.push(x0, -0.012, z - 0.055, x1, -0.012, z - 0.04, x1, -0.012, z + 0.04, x0, -0.012, z + 0.055);
      for (let n = 0; n < 4; n++) farg.push(gradde.r, gradde.g, gradde.b);
      index.push(...(s > 0 ? [a, a + 2, a + 1, a, a + 3, a + 2] : [a, a + 1, a + 2, a, a + 2, a + 3]));
    }
    this.geo = new THREE.BufferGeometry().setIndex(index).setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('color', new THREE.Float32BufferAttribute(farg, 3));
    this.geo.computeVertexNormals();
    const p = this.geo.attributes.position as THREE.BufferAttribute, k = p.array as Float32Array;
    this.bas = k.slice();
    const tyg = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) tyg.set(i * 2 < monster.length ? [monster[i * 2], monster[i * 2 + 1]] : [k[i * 3], k[i * 3 + 2]], i * 2);
    this.geo.setAttribute('tyg', new THREE.BufferAttribute(tyg, 2)).setAttribute('kontur', this.geo.attributes.normal);
    for (const namn of ['position', 'normal', 'kontur']) (this.geo.attributes[namn] as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    // Mönstret är målat i tygets egna mått, så att ränderna böjer sig över det som kryper under.
    const m = malatMaterial('receptionsmatta', `vec2 mt=vTyg,ma=abs(mt);float mk=min(${(b / 2).toFixed(2)}-ma.x,${(d / 2).toFixed(2)}-ma.y);
if(mk>-.001){float mr=fract(mt.y*.82+.1*sin(mt.x*2.1)+.25);vec3 mc=mix(${glsl('#ff8f78')},${glsl('#ffb39c')},smoothstep(.47,.5,mr)*(1.-smoothstep(.97,1.,mr)));
vec2 mp=vec2(mt.x*1.05+floor(mt.y*.82+.1*sin(mt.x*2.1)+.25)*.5,mr);mc=mix(mc,${glsl('#fff1dc')},1.-smoothstep(.085,.1,length(vec2(fract(mp.x)-.5,(mp.y-.25)*1.16))));
if(mk<.66){mc=${glsl('#fff1dc')};vec2 mq=ma.x-${(b / 2 - d / 2).toFixed(2)}>ma.y?vec2(mt.y,mk):vec2(mt.x,mk);vec2 mz=vec2(fract(mq.x*1.6)-.5,(mq.y-.36)*1.6);mc=mix(mc,mod(floor(mq.x*1.6),2.)<.5?${glsl('#5fb9a4')}:${glsl('#ff9fc0')},1.-smoothstep(.21,.235,length(mz)));}
if(mk<.13)mc=${glsl('#8f5a86')};if(mk>.66&&mk<.75)mc=${glsl('#8f5a86')};diffuseColor.rgb*=mc;}`, { huvud: 'varying vec2 vTyg;\n', horn: ['attribute vec2 tyg;varying vec2 vTyg;\n', 'vTyg=tyg;'] });
    m.side = THREE.DoubleSide;
    this.g = sak(this.geo, 0.035, m);
    this.g.position.set(MATTAN.x, 0, MATTAN.z);
    this.g.traverse((q) => { q.frustumCulled = false; q.castShadow = false; });
    this.satt([], null, 0);
  }
  /** `bulor` är det som är under, `tung` den som står ovanpå (i världens mått) och `t` tiden för fladdret i vecken. */
  satt(bulor: readonly Bula[], tung: { x: number; z: number } | null, t: number) {
    const lever = this.oppna.some((o) => o > 0.01);
    const nyckel = [...bulor.flatMap((q) => [q.x, q.z, q.h, q.vinkel]), tung ? tung.x : 99, tung ? tung.z : 99, ...this.oppna, lever ? t : 0].map((q) => q.toFixed(2)).join();
    if (nyckel === this.forr) return;
    this.forr = nyckel;
    const p = this.geo.attributes.position as THREE.BufferAttribute, ut = p.array as Float32Array, { bas } = this, bb = bulor.filter((q) => q.h > 0.01).map((q) => ({ ...q, x: q.x - MATTAN.x, z: q.z - MATTAN.z, s: sin(q.vinkel), c: cos(q.vinkel) }));
    const vv = VECK.map(([x, z], n) => ({ x: x - MATTAN.x, z: z - MATTAN.z, langs: n < 2 ? 1 : 0, h: 0.13 + 0.4 * this.oppna[n] + 0.035 * this.oppna[n] * sin(t * 13 + n), b: 0.62 + 0.24 * this.oppna[n] }));
    const tx = tung ? tung.x - MATTAN.x : 99, tz = tung ? tung.z - MATTAN.z : 99;
    for (let i = 0; i < bas.length; i += 3) {
      const x = bas[i], z = bas[i + 2];
      let h = 0;
      for (const q of bb) {
        const dx = x - q.x, dz = z - q.z;
        if (abs(dx) > q.r * 1.4 || abs(dz) > q.r * 1.4) continue;
        const a = (dx * q.s + dz * q.c) / 1.22, k = dx * q.c - dz * q.s, f = 1 - hypot(a, k) / q.r;
        if (f > 0) h = hypot(h, q.h * mjuk(f * 1.25));
      }
      for (const q of vv) {
        const langs = abs(q.langs ? z - q.z : x - q.x) / q.b, in_ = abs(q.langs ? x - q.x : z - q.z) / 1.25;
        if (langs < 1 && in_ < 1) h = hypot(h, q.h * (0.5 + 0.5 * cos(langs * P)) * (1 - in_) ** 1.5);
      }
      const d = hypot(x - tx, z - tz);
      if (d < 1.25) h *= mjuk(d, 0.5, 1.25);
      ut[i + 1] = bas[i + 1] + 0.035 + h;
      // Tyget räcker inte till både upp och ut, så kanten dras in lite mot bulan.
      const dra = 1 - 0.035 * klam(h);
      ut[i] = x * dra;
      ut[i + 2] = z * dra;
    }
    p.needsUpdate = true;
    this.geo.computeVertexNormals();
  }
  /** Hur långt in från kanten en plats i världen är. */
  static kant(x: number, z: number) { return mattkant(x, z); }
}
