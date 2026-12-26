import * as THREE from 'three';
import { brus } from '../karaktarer/pals';
import { dimma, slump, tiden } from './former';
import type { Varldsvy } from './varldsvy';

/**
 * Reven långt borta i kapitel 4, i stället för de andra kapitlens kullar. Fyra lager av klippt papper: torn med koraller på krönet, höga tångstånd som vajar och några stora djur som glider förbi.
 * Allt är ljusast på krönet och tonar ner i precis samma färg som diset. En klippa som diset har svalt smälter därför in, och framför mörka kullar såg den ut som ett urklippt hål.
 */
const LAGER = [
  { z: -127, torn: 13, topp: [22, 39], bred: [9, 20], krona: '#68b7d6', tang: 0 },
  { z: -124, torn: 15, topp: [13, 28], bred: [8, 17], krona: '#58add1', tang: 12 },
  { z: -121, torn: 17, topp: [6, 18], bred: [7, 15], krona: '#49a4cb', tang: 14 },
  { z: -118, torn: 19, topp: [1.5, 9.5], bred: [6, 13], krona: '#3f9dc7', tang: 0 },
] as const;
/** Så långt under krönet blir det här mycket kvar av krönets färg. Resten är diset. */
const TON = [[0, 1], [0.7, 0.8], [3.5, 0.42], [9, 0.12], [15, 0]] as const;
/** Djuren långt borta: hur stora de är, hur högt och på vilket djup de simmar, farten och var de börjar. */
const DJUR = [
  { slag: 'val', l: 26, y: 27, z: -122.5, fart: 1.5, fas: 90 },
  { slag: 'skoldpadda', l: 7, y: 15, z: -119.5, fart: -1.1, fas: 40 },
  { slag: 'stim', l: 15, y: 12, z: -119.4, fart: 2.4, fas: 170 },
  { slag: 'stim', l: 20, y: 31, z: -125.5, fart: -1.9, fas: 215 },
] as const;
/** Tornen fördelas på HALV meter åt varje håll och fortsätter likadant ut till UT. Lagren böjs i en båge runt hundarna, så att änden aldrig syns när kameran vrider sig. */
const HALV = 150, UT = 188, { sin, cos, abs, max, min, PI } = Math;

export function revbakgrund(vy: Varldsvy) {
  const lage: number[] = [], ton: number[] = [], farg: number[] = [], vaj: number[] = [], djur: number[] = [], index: number[] = [], c = new THREE.Color();
  // `ton` är hur mycket av den egna färgen som syns, `vaj` hur långt hörnet vajar, och `djur` fart och plats för det som simmar.
  const horn = (x: number, y: number, z: number, t: number, v = 0, d: readonly [number, number] = [0, 0]) => (lage.push(x, y, z), farg.push(c.r, c.g, c.b), ton.push(t), vaj.push(v), djur.push(...d), lage.length / 3 - 1);
  LAGER.forEach(({ z, torn, topp, bred, krona, tang }, n) => {
    c.set(krona);
    const alla = Array.from({ length: torn + 6 }, (_, i) => i - 3).map((k) => ({ x: -HALV + (2 * HALV * (k + 0.5 + (slump(k, n + 21) - 0.5) * 0.9)) / torn, r: bred[0] + slump(k, n + 25) * (bred[1] - bred[0]), t: topp[0] + slump(k, n + 29) * (topp[1] - topp[0]) }));
    // Runda axlar med hyllor på sidorna, och en rufsig kant av koraller överst.
    const hojd = (x: number) => max(-4, ...alla.map((q) => { const d = abs(x - q.x) / q.r, steg = d + 0.09 * sin(d * 9 + q.t); return q.t - (1.6 + q.t * 0.11) * steg * steg - (9 + q.t * 0.6) * max(0, steg - 0.62) ** 1.7; })) + (brus(x * 0.55, n * 7 + 3, 2) - 0.5) * 2.2 + abs(sin(x * 1.1 + n)) * 0.5;
    const N = 320, bas = lage.length / 3, K = TON.length + 1;
    for (let i = 0; i <= N; i++) {
      const x = -UT + (2 * UT * i) / N, h = hojd(x);
      for (const [ner, t] of TON) horn(x, h - ner, z, t);
      horn(x, min(h - 16, -6), z, 0);
      if (i) for (let k = 0; k < K - 1; k++) { const a = bas + (i - 1) * K + k, b = a + K; index.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    // Tången: ett smalt band med blad på varannan sida, som vajar mer ju högre upp.
    for (let k = 0; k < tang; k++) {
      const x0 = -HALV * 0.9 + (1.8 * HALV * (k + slump(k, n + 41))) / tang, fot = hojd(x0) - 1, l = 8 + slump(k, n + 45) * 9, B = 9, lut = (slump(k, n + 49) - 0.5) * 3;
      const mitt = (f: number): [number, number] => [x0 + lut * f * f + sin(f * 5 + k) * 0.5 * f, fot + l * f];
      let forra: [number, number] | null = null;
      for (let i = 0; i <= B; i++) {
        const f = i / B, [x, y] = mitt(f), b = 0.26 * (1 - f * 0.75), t = 0.35 + 0.65 * f, v = 1.5 * f * f, h = horn(x - b, y, z + 0.3, t, v), g = horn(x + b, y, z + 0.3, t, v);
        if (forra) index.push(forra[0], forra[1], h, h, forra[1], g);
        forra = [h, g];
        if (!i) continue;
        const s = i % 2 ? 1 : -1, L = 2.1 * (1 - f * 0.45), rot = horn(x, y - 0.25, z + 0.3, t, v), upp = horn(x + s * L * 0.5, y + 0.75, z + 0.3, t, v), spets = horn(x + s * L, y + 0.55, z + 0.3, t, v * 1.15), ner_ = horn(x + s * L * 0.55, y + 0.05, z + 0.3, t, v);
        index.push(rot, ner_, upp, upp, ner_, spets);
      }
    }
  });
  // Djuren är tunna siluetter, bara lite ljusare än vattnet.
  for (const { slag, l, y, z, fart, fas } of DJUR) {
    c.set('#7cc3dd');
    const d = [fart, fas] as const, s = Math.sign(fart), T = 0.5;
    /** En kropp från nosen (0) till stjärten (1), så här tjock uppåt och neråt. */
    const kropp = (x0: number, y0: number, L: number, upp: (f: number) => number, ner: (f: number) => number, t = T) => {
      let forra: [number, number] | null = null;
      for (let i = 0; i <= 14; i++) { const f = i / 14, x = x0 + s * L * (0.5 - f), v = -1 - f, a = horn(x, y0 + upp(f), z, t, v), b = horn(x, y0 - ner(f), z, t * 0.7, v); if (forra) index.push(forra[0], forra[1], a, a, forra[1], b); forra = [a, b]; }
    };
    const D = (x: number, y_: number, f: number, t = T) => horn(x, y_, z, t, -1 - f);
    const fran = djur.length;
    if (slag === 'val') {
      kropp(0, y, l, (f) => l * 0.1 * sin(PI * min(1, f * 1.02) ** 0.62) + 0.06, (f) => l * 0.12 * sin(PI * min(1, f * 1.02) ** 0.5) + 0.06);
      const x = s * l * -0.48;
      index.push(D(x + s * 0.6, y, 1), D(x - s * 2.6, y + 2.3, 1.15), D(x - s * 1.1, y + 0.1, 1.05), D(x + s * 0.6, y, 1), D(x - s * 1.1, y - 0.1, 1.05), D(x - s * 2.4, y - 1.7, 1.15));
      index.push(D(s * l * 0.16, y - 1.6, 0.3), D(s * l * -0.02, y - 5.4, 0.45, 0.3), D(s * l * 0.05, y - 1.9, 0.4));
    } else if (slag === 'skoldpadda') {
      kropp(0, y, l * 0.72, (f) => 1.5 * sin(PI * f) ** 0.7, (f) => 0.55 * sin(PI * f) ** 0.6);
      kropp(s * l * 0.45, y + 0.35, l * 0.24, (f) => 0.5 * sin(PI * (0.15 + f * 0.85)), (f) => 0.42 * sin(PI * (0.15 + f * 0.85)));
      index.push(D(s * 1.9, y, 0.1), D(s * -0.6, y - 3, 0.6, 0.35), D(s * 0.9, y - 0.2, 0.2), D(s * -1.8, y, 0.8), D(s * -3.6, y - 1.1, 1.2, 0.35), D(s * -2.3, y + 0.1, 0.9));
    } else for (let k = 0; k < 26; k++) {
      const a = k * 2.39996, r = Math.sqrt((k + 0.5) / 26), x = cos(a) * r * l * 0.5, yy = y + sin(a) * r * l * 0.16, m = 0.7 + slump(k, l) * 0.45, f = 0.5 - x / l;
      index.push(D(x + s * m, yy, f), D(x, yy + m * 0.38, f), D(x, yy - m * 0.38, f), D(x, yy + m * 0.38, f), D(x - s * m * 0.9, yy, f), D(x, yy - m * 0.38, f), D(x - s * m * 0.75, yy, f), D(x - s * m * 1.3, yy + m * 0.4, f), D(x - s * m * 1.3, yy - m * 0.4, f));
    }
    for (let i = fran; i < djur.length; i += 2) (djur[i] = d[0]), (djur[i + 1] = d[1]);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lage, 3)).setAttribute('color', new THREE.Float32BufferAttribute(farg, 3)).setAttribute('ton', new THREE.Float32BufferAttribute(ton, 1)).setAttribute('vaj', new THREE.Float32BufferAttribute(vaj, 1)).setAttribute('djur', new THREE.Float32BufferAttribute(djur, 2)).setIndex(index);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { df: dimma.farg, tid: tiden },
    // Det som simmar byter sida långt utanför bilden. Kroppen slår långsamt, mest i stjärten.
    vertexShader: `attribute vec3 color;attribute float ton,vaj;attribute vec2 djur;uniform float tid;varying vec3 vF;varying float vT;void main(){vF=color;vT=ton;vec3 p=position;
if(djur.x!=0.){float f=-vaj-1.;p.y+=sin(tid*.9-f*2.6+djur.y)*(.12+.75*f*f)+sin(tid*.21+djur.y)*1.4;p.x+=mod(djur.y+tid*djur.x,340.)-170.;}
else p.x+=sin(tid*.55+position.x*.13+position.y*.1)*vaj;
float R=-p.z,b=p.x/R;p.x=R*sin(b);p.z=-R*cos(b);
gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform vec3 df;varying vec3 vF;varying float vT;void main(){gl_FragColor=vec4(mix(df,vF,vT),1.);
#include <colorspace_fragment>
}`,
  }));
  m.frustumCulled = false;
  vy.fjarran.add(m);
}
