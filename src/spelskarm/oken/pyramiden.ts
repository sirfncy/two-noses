import * as THREE from 'three';
import { AVSATS, FYRFAT, OKEN, PYRAMID, STATYER } from '../../varldar/oknen';
import { boll, brada, BRUS, cyl, farga, ihop, kantad, pa, ring, ror, svarv, tiden } from '../former';
import { glans } from '../kontor/guldbandet';
import { klam, mjuk, mot, nara, type Del, type Scen } from './del';
import { F, STEN } from './farg';
import { P, sten, tona, type G } from './form';
import { Solboll } from './solboll';
import { hundstaty, paSockel } from './statyer';
import { flytta, skarm, Stilla } from './stilla';
import { block, lys, morker, oppna, portram, tempelfarg, tempelpelare, tempelvagg, terrassfarg, vingsol } from './tempel';

/**
 * Pyramiden från utsidan och skalet runt salarna: sockeln och trappstegen, statyerna vid porten, golvet, väggarna och pelarna.
 * Här bor också mörkret. När solbollen har smält dörren följer en liten gnista av solen med varje hund, och den tänder faten längs väggarna.
 */
const { sin, cos } = Math, G0 = PYRAMID.golv, { glas: GLAS } = PYRAMID;
export const VAGGX = 14.3;
/** Väggarna som hundarna går igenom, var och en med sin egen stora öppning. */
export const fasad = tempelvagg(true), dorrvagg = tempelvagg(), bildvagg = tempelvagg(), glasvagg = tempelvagg();
/** Gnistorna: platsen, och hur starkt de lyser. Andra delar kan låna dem. */
export const gnistor = [0, 1].map(() => ({ p: new THREE.Vector3(0, -50, 0), ljus: 0, hem: null as THREE.Vector3 | null }));

/** En liten låga i tre toner, som fladdrar i sin skuggare. */
const LAGA = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { tid: tiden },
  vertexShader: `uniform float tid;attribute vec4 plats;varying vec2 vU;varying float vS,vF;
void main(){vU=position.xy;vS=plats.w;vF=plats.x*3.1+plats.z;vec4 mv=viewMatrix*vec4(plats.xyz,1.);mv.xy+=position.xy*vec2(.62,1.1)*(.4+.6*vS);gl_Position=projectionMatrix*mv;}`,
  fragmentShader: `${BRUS}uniform float tid;varying vec2 vU;varying float vS,vF;
void main(){vec2 p=vec2(vU.x,vU.y);float f=n3(vec3(p.x*2.4+vF,p.y*2.6-tid*3.4,vF))-.5;p.x+=f*.5*smoothstep(-.6,.9,p.y);float h=.5+.5*p.y,b=.62*sqrt(max(0.,h))*pow(max(0.,1.-h),.62)*1.9,d=abs(p.x)/max(b,.001);
if(vS<.02||h<=0.||d>1.)discard;
vec3 c=mix(vec3(1.,.97,.78),vec3(1.,.78,.28),smoothstep(.2,.55,d+h*.35));c=mix(c,vec3(.98,.5,.16),smoothstep(.62,.95,d+h*.22));
gl_FragColor=vec4(c,smoothstep(1.,.86,d)*smoothstep(0.,.2,vS));
#include <colorspace_fragment>
}`,
});
/** Alla lågor i ett ritanrop, vända mot kameran. */
class Lagor {
  readonly g: THREE.Mesh;
  private a: THREE.InstancedBufferAttribute;
  constructor(platser: [number, number, number][]) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(Float32Array.from(platser.flatMap((p) => [...p, 0])), 4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('plats', this.a);
    g.instanceCount = platser.length;
    this.g = new THREE.Mesh(g, LAGA);
    this.g.frustumCulled = false;
    this.g.renderOrder = 7;
  }
  satt(i: number, styrka: number) {
    if (this.a.getW(i) === styrka) return;
    this.a.setW(i, styrka);
    this.a.needsUpdate = true;
  }
}
/** Porten sedd utifrån: mörker med en strimma guld i. */
const MORKPORT = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { tid: tiden, syns: { value: 1 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float tid,syns;varying vec2 vU;void main(){vec2 p=(vU-vec2(.5,.3))*vec2(1.,1.15);float g=exp(-dot(p,p)*15.)*(.88+.12*sin(tid*1.7));vec3 c=mix(vec3(.085,.05,.15),vec3(1.,.7,.3),g*.7)*(1.-.45*smoothstep(.5,1.,vU.y));gl_FragColor=vec4(c,syns);
#include <colorspace_fragment>
}`,
});
/** Ett eldfat på tre ben. */
const fat = (): G => ihop([
  kantad(svarv([[0.01, 0.86], [0.2, 0.88], [0.42, 1.04], [0.52, 1.22], [0.56, 1.3], [0.46, 1.3], [0.4, 1.2], [0.01, 1.14]], (_x, y) => (y > 1.27 ? F.guldljus : y < 1.0 ? F.guldmork : F.guld), 20)), kantad(pa(cyl(0.38, 0.38, 0.04, '#5b2f2a', 16), 0, 1.19, 0), 0.3),
  ...[0, 1, 2].map((i) => kantad(pa(ror([[0, 0.02, 0.44], [0, 0.4, 0.2], [0, 0.72, 0.2], [0, 1.02, 0.4]], 0.05, F.guld, 12, 6), 0, 0, 0, [0, (i / 3) * P * 2 + 0.5, 0]), 0.7)), kantad(pa(ring(0.24, 0.035, F.lapis, P * 2, [6, 20]), 0, 0.56, 0, [P / 2, 0, 0]), 0.5),
]);

export function pyramiden({ vy, o, fast }: Scen): Del {
  const H = vy.v.hundar, ute = new Stilla(terrassfarg), inne = new Stilla(tempelfarg, 0.05, false), mur: G[] = [];
  // ---------- Utsidan ----------
  // Sockeln som ormen är trappan upp på, och terrassen ovanpå.
  for (const x of [-34.5, -11.5, 11.5, 34.5]) {
    ute.lagg(block(23, G0 - 0.5, 4), x, 0, AVSATS.z - 2).lagg(block(23, 0.02, 9.4), x, G0 - 0.02, AVSATS.z - 4.7);
    fast.sten.lagg(sten(23.02, 0.62, 4.3, x, ['#fff4dc', STEN.mellan], 0.16), x, G0 - 0.6, AVSATS.z - 2.02);
  }
  // En fris med tecken i guld och blått längs sockeln.
  fast.sten.lagg(ihop([kantad(pa(farga(brada(92, 0.16, 0.1, '#fff'), F.guld), 0, 8.02, 0), 0.5), kantad(pa(farga(brada(92, 0.34, 0.08, '#fff'), F.lapis), 0, 7.74, 0), 0.4), kantad(pa(farga(brada(92, 0.1, 0.1, '#fff'), F.korall), 0, 7.48, 0), 0.4)]), 0, 0, AVSATS.z + 0.03);
  // Trappstegen upp mot himlen. På mitten, där salarna ligger, börjar de först ovanför porten.
  for (let k = 0; k < 8; k++) {
    const y = G0 + k * 2.4, z = PYRAMID.port - 0.7 - k * 1.9;
    for (const s of [-1, 1]) mur.push(pa(block(32, 2.42, 2.4), s * (VAGGX + 16), y, z - 1.2));
    if (k > 3) mur.push(pa(block(VAGGX * 2, 2.42, 2.4), 0, y, z - 1.2));
  }
  // Portbyggnaden, som smalnar av uppåt.
  const PH = 9.4, PB = PYRAMID.portb, portz = PYRAMID.port;
  for (const s of [-1, 1]) mur.push(pa(block(VAGGX - PB / 2 + 0.3, PH, 1.3), s * (PB / 2 + (VAGGX - PB / 2) / 2), G0, portz));
  mur.push(pa(block(PB + 0.4, PH - 5.5, 1.3), 0, G0 + 5.5, portz));
  mur.push(...portram(PB - 0.1, 5.5, 1.7).map((g) => pa(g, 0, G0, portz)), ...vingsol(1.5).map((g) => pa(g, 0, G0 + 7.95, portz + 0.72)));
  mur.push(kantad(pa(sten(VAGGX * 2 + 1.2, 0.7, 2.0, 5, ['#fff4dc', STEN.mellan], 0.16), 0, G0 + PH, portz)), kantad(pa(farga(brada(VAGGX * 2 + 0.7, 0.2, 1.7, '#fff'), F.guld), 0, G0 + PH - 0.12, portz), 0.6));
  // Fanstänger intill porten.
  for (const s of [-1, 1]) for (const i of [0, 1]) {
    const x = s * (4.9 + i * 1.35), h = 11.4 - i * 1.2;
    mur.push(kantad(pa(farga(new THREE.CylinderGeometry(0.07, 0.1, h, 9), tona('#8c5638', '#c98f5a', -h / 2, h / 2)), x, G0 + h / 2, portz + 1.15), 0.7), kantad(pa(boll(0.16, F.guld, 10), x, G0 + h + 0.08, portz + 1.15), 0.7));
  }
  skarm(vy, portz - 5, 18, mur, 0.055, fasad, false);
  // Utifrån är det mörkt i öppningen, med ett varmt sken långt inne. Mörkret lättar när de kommer fram till porten.
  const svart = new THREE.Mesh(new THREE.PlaneGeometry(PB + 0.1, 5.5), MORKPORT);
  svart.renderOrder = 6;
  vy.lagg(svart, 0, G0 + 2.75, portz - 0.62);
  // Två hundar i sten vaktar porten: den lilla till vänster och den stora till höger.
  const S = STATYER, k = (S.h - S.sockel) / 2.42;
  for (const s of [-1, 1]) {
    const hund = hundstaty(s < 0 ? 'liten' : 'stor', { mark: s < 0 ? F.lapis : F.korall, steg: 0.1 });
    fast.sten.lagg(ihop([paSockel(flytta(hund, 0, S.sockel, 0.25, 0, k * 0.94), S.b * 0.94, S.sockel, S.d * 0.94, s < 0 ? F.lapis : F.korall)]), s * S.x, G0, S.z, -s * 0.06);
  }
  // ---------- Golvet, sidorna och pelarna inne ----------
  const Z0 = portz + 0.65, Z1 = PYRAMID.kammare - 0.6;
  for (let z = Z0; z > Z1; z -= 12) {
    const l = Math.min(12, z - Z1), m = z - l / 2;
    // Golvet och väggarna har inga egna linjer, annars syns skarvarna.
    inne.lagg(kantad(block(VAGGX * 2 + 0.4, 0.02, l), 0), 0, G0 - 0.02, m);
    for (const s of [-1, 1]) inne.lagg(kantad(block(0.6, 14, l), 0), s * (VAGGX + 0.3), G0, m);
  }
  for (const [i, z] of [-336.6, -344.5, -352.4, -360.3, -368.2, -376.6, -384.4, -394, -407, -415, -423].entries()) for (const s of [-1, 1]) fast.sten.lagg(tempelpelare(11.6, 0.95, [[F.lapis, F.turkos, F.korall], [F.turkos, F.lapis, F.guldmork]][i % 2] as [string, string, string]), s * (VAGGX + 0.85), G0, z);
  // Bakväggen i mattans kammare.
  const slutvagg: G[] = [pa(block(VAGGX * 2, 14, 1.2), 0, G0, PYRAMID.kammare)];
  skarm(vy, PYRAMID.kammare, 3, slutvagg, 0.05, tempelvagg(), false);
  ute.bygg(vy);
  inne.bygg(vy);

  // ---------- Eldfaten och gnistorna ----------
  for (const [x, z] of FYRFAT) fast.guld.lagg(fat(), x, G0, z, x + z);
  const lagor = new Lagor(FYRFAT.map(([x, z]): [number, number, number] => [x, G0 + 1.86, z])), eld = FYRFAT.map(() => 0), tand = FYRFAT.map(() => false), skimmer = FYRFAT.map(([x, z]) => { const g = glans('#ffb347', 2.6, 0.5); g.position.set(x, G0 + 1.9, z); g.visible = false; vy.rot.add(g); return g; });
  vy.rot.add(lagor.g);
  const karnor = gnistor.map(() => { const q = new Solboll(); vy.rot.add(q.g); return q; });
  gnistor.forEach((q) => { q.ljus = 0; q.p.set(0, -50, 0); q.hem = null; });
  const mal = new THREE.Vector3();
  let uteluft = 0;

  return {
    rita(_b, t, dt) {
      const mz = (H[0].z + H[1].z) / 2, uppe = H.every((h) => h.y > PYRAMID.tak - 2 && !h.ombord), flyger = o.matta.lage === 'flyger', ut = flyger && o.matta.s > o.matta.vag.upp - 2;
      uteluft = mot(uteluft, uppe || ut || o.matta.lage === 'framme' ? 1 : 0, 2, dt);
      // Mörkret börjar vid porten. När solbollen har smält dörren är det lite ljusare, för då är det soligt i salen.
      const syns = mz < -292;
      MORKPORT.uniforms.syns.value = mjuk(mz, -330.5, -323.5);
      svart.visible = MORKPORT.uniforms.syns.value > 0.01 && mz < -232;
      morker(syns ? 0.56 * (1 - uteluft) : 0, portz + 0.2, -9e4);
      // Väggarna öppnas när båda är igenom.
      const bak = Math.max(H[0].z, H[1].z), igenom = (z: number) => mjuk(z - bak, 0.2, 2.6);
      oppna(fasad, igenom(portz - 0.6), 0, G0 + 4, bak, 24);
      oppna(dorrvagg, igenom(PYRAMID.dorr - 0.6), 0, G0 + 4, bak, 20);
      oppna(bildvagg, igenom(PYRAMID.bildvagg - 0.6), 0, G0 + 4, bak, 20);
      oppna(glasvagg, igenom(GLAS - 0.6), 0, G0 + 4, bak, 26);
      // ---------- Gnistorna ----------
      gnistor.forEach((q, i) => {
        const h = H[i], med = o.ping.klar && !uppe && h.z < portz && o.ping.tid > 1.1;
        q.ljus = mot(q.ljus, med ? 1 : 0, 3, dt);
        if (med) {
          const r = vy.v.typer[i].kropp.hojd, a = t * (1.1 + i * 0.25) + i * 2.4;
          mal.set(h.x + cos(a) * 0.75, h.y + r + 0.62 + sin(t * 2.3 + i) * 0.16, h.z + sin(a) * 0.55);
          if (q.hem) mal.copy(q.hem);
          if (q.p.y < -20 || q.p.distanceTo(mal) > 26) q.p.set(OKEN.sal.dorr.tecken[0], OKEN.sal.dorr.tecken[1], OKEN.sal.dorr.tecken[2] + 0.4);
          q.p.lerp(mal, 1 - Math.exp(-dt * 5.5));
        } else if (uppe && q.ljus > 0.02) q.p.y += dt * 5;
        karnor[i].g.position.copy(q.p);
        karnor[i].satt(q.ljus * (0.15 + 0.012 * sin(t * 9 + i * 2)), 0.55);
        if (o.ping.klar) lys(i + 1, q.p.x, q.p.y + 0.6, q.p.z, 0.46 * q.ljus, 6.2);
      });
      if (!nara(vy, portz, Z1, 30, 14)) return;
      // Elden: tänds av den som kommer nära med sin gnista och brinner sedan kvar.
      const basta: [number, number][] = [[-1, 0], [-1, 0]];
      FYRFAT.forEach(([x, z], i) => {
        if (!tand[i] && o.ping.klar && H.some((h, k) => gnistor[k].ljus > 0.7 && Math.hypot(h.x - x, h.z - z) < 7.5)) { tand[i] = true; vy.puff(x, G0 + 1.7, z, '#ffd46a', 7, 2.6); }
        eld[i] = mot(eld[i], tand[i] ? 1 : 0, 3.4, dt);
        lagor.satt(i, eld[i]);
        const d = eld[i] * klam(1 - Math.abs(z + 3 - mz) / 17);
        skimmer[i].visible = d > 0.02;
        skimmer[i].scale.setScalar(0.4 + 0.6 * d * (0.94 + 0.08 * sin(t * 7 + i * 3)));
        if (d > basta[0][1]) (basta[1] = basta[0]), (basta[0] = [i, d]);
        else if (d > basta[1][1]) basta[1] = [i, d];
      });
      basta.forEach(([i, d], n) => lys(3 + n, i < 0 ? 0 : FYRFAT[i][0], G0 + 2.1, i < 0 ? 0 : FYRFAT[i][1], i < 0 ? 0 : 0.85 * d * (0.93 + 0.09 * sin(t * 8 + i))));
    },
  };
}
