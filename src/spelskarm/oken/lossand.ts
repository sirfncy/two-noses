import * as THREE from 'three';
import { INST } from '../../installningar';
import { LOS } from '../../varldar/oknen';
import { brada, cyl, farga, glsl, ihop, kantad, pa, ring, slump, svarv } from '../former';
import { Samling } from '../kontor/samling';
import { Visare } from '../pilar';
import { Ring } from '../ringar';
import { klam, mjuk, mot, nara, Tassplats, type Del, type Scen } from './del';
import { F, SANDGRUND, STEN, varmt } from './farg';
import { kruka, obelisk, P, tona, type G, type V3 } from './form';
import { loston } from './mark';

/** Den lösa sanden: blek, sidenlen och aldrig helt stilla. Den ger efter under tassarna, bubblar av luft och snurrar långsamt i en virvel på slutet. */
const { sin, cos } = Math, VZ = (LOS.virvel + LOS.z1) / 2 - 0.4;
/** Groparna under hundarna (plats, hur djup, hur bred) och bubblan av luft under den som sitter fast. */
const grop = [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)], bubbla = new THREE.Vector4(0, 0, 0, 1);
const HOJD = `uniform vec4 grop[2],bubbla;
float losh(vec2 p){float h=-.035;for(int i=0;i<2;i++){float d=length(p-grop[i].xy)/grop[i].w;h+=grop[i].z*(.34*exp(-(d-1.55)*(d-1.55)*3.)-.62*exp(-d*d*1.6));}
vec2 q=(p-vec2(0.,${VZ.toFixed(2)}))/vec2(8.5,4.6);float r=length(q);h-=.42*exp(-r*r*2.2);h+=sin(r*11.+atan(q.y,q.x)*3.+tid*1.3)*.035*(1.-smoothstep(.5,1.3,r))*smoothstep(0.,.25,r);
float b=length(p-bubbla.xy)/bubbla.w;h+=bubbla.z*pow(max(0.,1.-b*b),1.4);return h;}`;
const losfarg = varmt('okenlos', `
vec2 lq=(vRum-vec2(0.,${VZ.toFixed(2)}))/vec2(11.,5.6);float lr=length(lq),vir=1.-smoothstep(.7,1.2,lr),ln=n3(vec3(vRum*.55,3.))-.5;
float sp=sin(lr*13.+atan(lq.y,lq.x)*3.+tid*1.3+ln*2.4),vg=sin(vRum.y*2.3+ln*5.+sin(vRum.x*.6)*1.4-tid*.5),lm=mix(vg,sp,vir);
float stor=n3(vec3(vRum.x*.13+tid*.02,6.,vRum.y*.2)),fin=sin((vRum.y*3.1+vRum.x*.5+ln*7.)*3.1416)*.5+.5;
vec3 lc=mix(${glsl('#f3cd8c')},${glsl('#dc9c5e')},smoothstep(-.35,.75,lm)*.95);
lc=mix(lc,${glsl('#e8a182')},smoothstep(.45,.75,stor)*.5);lc*=1.-.07*fin*(1.-vir);
lc=mix(lc,${glsl('#a9683f')},smoothstep(.55,.95,lm)*(.42+.4*vir));lc=mix(lc,${glsl('#ffecbd')},smoothstep(.62,1.,-lm)*.85);
lc=mix(lc,${glsl('#7f5248')},vir*(1.-smoothstep(0.,.6,lr))*.55);
// Där en pelare har sjunkit är sanden mörkare runt om, och en ljus ring har dragits upp mot kanten.
${LOS.pelare.map(([x, z, r]) => `{float pd=length(vRum-vec2(${x.toFixed(2)},${z.toFixed(2)}))-${r.toFixed(2)};lc=mix(lc,${glsl('#8f5a40')},exp(-max(pd,0.)*3.2)*.6);lc=mix(lc,${glsl('#fff0c8')},(1.-smoothstep(.0,.22,abs(pd-.82+ln*.3)))*.5);}`).join('\n')}
for(int i=0;i<2;i++){float d=length(vRum-grop[i].xy),rk=sin(d*8.-tid*4.);lc=mix(lc,${glsl('#b98148')},smoothstep(.5,.95,rk)*exp(-d*.7)*grop[i].z);lc=mix(lc,vec3(1.,.98,.9),smoothstep(.5,.95,-rk)*exp(-d*.7)*grop[i].z);}
float bk=length(vRum-bubbla.xy)/bubbla.w;lc=mix(lc,vec3(1.,.985,.93),(1.-smoothstep(.2,1.05,bk))*smoothstep(.02,.2,bubbla.z)*.7);
// Ytterst är den som marken bredvid, så att kanten är mjuk.
if(vColor.r<.999){const float stenlagt=0.;${SANDGRUND}
lc=mix(sand,lc,vColor.r);}
diffuseColor.rgb=lc;`, { huvud: 'uniform vec4 grop[2],bubbla;\n', uniformer: { grop: { value: grop }, bubbla: { value: bubbla } }, horn: [`${HOJD}\n`, `
float le=.16,l0=losh(position.xz);transformed.y+=l0;vNormal=normalize(normalMatrix*vec3((l0-losh(position.xz+vec2(le,0.)))/le,1.,(l0-losh(position.xz+vec2(0.,le)))/le));
`] });

/** Toppen på en pelare som har sjunkit: en rund sten med en krans av lotusblad. */
function pelartopp(r: number, fro: number): G {
  const ut: G[] = [kantad(svarv([[0.01, -0.9], [r * 0.9, -0.9], [r * 0.93, -0.1], [r * 1.0, 0.02], [r, 0.18], [r * 0.95, 0.26], [r * 0.9, 0.28], [0.01, 0.28]], tona('#dba873', STEN.ljus, -0.4, 0.2), 36)), kantad(pa(ring(r * 0.72, 0.05, F.guld, P * 2, [6, 40]), 0, 0.27, 0, [P / 2, 0, 0], [1, 1, 0.5]), 0.4)];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * P * 2; ut.push(kantad(pa(farga(new THREE.SphereGeometry(0.34, 9, 8), tona(F.turkos, i % 2 ? '#c9f0e2' : F.lapisljus, -0.35, 0.35)), sin(a) * r * 0.99, 0.0, cos(a) * r * 0.99, [0.5 * cos(a), a, -0.5 * sin(a)], [0.95, 0.85, 0.34]), 0.5)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * P * 2 + fro; ut.push(kantad(pa(farga(new THREE.SphereGeometry(0.2, 8, 6), i % 2 ? '#e7c08e' : '#f7dcae'), sin(a) * r * 0.36, 0.26, cos(a) * r * 0.36, [0, a, 0], [0.75, 0.16, 1.5]), 0.3)); }
  return ihop(ut);
}
/** Ett gammalt vagnshjul. */
const hjul = (): G => ihop([kantad(ring(0.82, 0.1, '#a86c3c', P * 2, [8, 30])), kantad(pa(cyl(0.17, 0.17, 0.3, '#8a5530', 14), 0, 0, 0, [P / 2, 0, 0])), kantad(pa(cyl(0.08, 0.08, 0.36, F.guld, 10), 0, 0, 0, [P / 2, 0, 0]), 0.6), ...Array.from({ length: 4 }, (_, i) => kantad(pa(brada(1.56, 0.1, 0.08, '#c08550'), 0, 0, 0, [0, 0, (i / 4) * P]), 0.7))]);

export function lossand(s: Scen): Del {
  const { vy, o, liten, stor, fast } = s, q = o.los, H = vy.v.hundar, saker = new Samling(0.045);
  // Själva sanden: ett nät som ger efter. Marken runt om går ner under den i en ojämn kant.
  const g = new THREE.PlaneGeometry(37.6, LOS.z0 - LOS.z1 + 2.2, 104, 72).rotateX(-P / 2).translate(0, 0, (LOS.z0 + LOS.z1) / 2);
  const pg = g.attributes.position, ton = new Float32Array(pg.count * 3);
  for (let i = 0; i < pg.count; i++) ton.fill(loston(pg.getX(i), pg.getZ(i)), i * 3, i * 3 + 3);
  g.setAttribute('color', new THREE.BufferAttribute(ton, 3));
  const m = new THREE.Mesh(g, losfarg);
  m.receiveShadow = true;
  m.frustumCulled = false;
  vy.rot.add(m);
  vy.bitar.push({ g: m, z: (LOS.z0 + LOS.z1) / 2, d: LOS.z0 - LOS.z1 });
  LOS.pelare.forEach(([x, z, r], i) => fast.sten.lagg(pelartopp(r, i), x, 0, z, i));

  // Allt som har sjunkit hit genom åren. Kommer någon nära trycks det ner och guppar upp igen.
  const LIGGER: { g: G; p: V3; v: V3; u: number }[] = [
    { g: obelisk(3.4, 0.62, 3), p: [11.2, -1.3, -287.4], v: [0.12, 0.5, -0.34], u: 2.6 }, { g: hjul(), p: [-11.4, 0.15, -294.4], v: [-0.5, 0.6, 0.35], u: 1.7 }, { g: kruka(0.5, 1.15, F.korall, F.vit, 'vag'), p: [1.2, -0.35, -286.2], v: [0.2, 0, 0.35], u: 1.5 },
    { g: kruka(0.42, 0.95, F.lapisljus, F.guldljus, 'prick'), p: [-10.6, -0.3, -301.6], v: [-0.3, 1, 0.3], u: 1.4 }, { g: kruka(0.46, 1, F.turkos, F.vit, 'tand'), p: [10.6, -0.35, -300.2], v: [0.15, 2, -0.4], u: 1.4 },
  ];
  const sjunkna = LIGGER.map((d) => ({ ...d, led: saker.lagg(vy, d.g, ...d.p), nere: 0, fart: 0 }));
  // Luft som pyser upp här och var.
  const blas = Array.from({ length: 7 }, (_, i) => ({ led: saker.lagg(vy, kantad(farga(new THREE.SphereGeometry(0.34, 14, 7, 0, P * 2, 0, P / 2), tona('#f1cb93', '#fff3d3', 0, 0.3)), 0.7), 0, 0, 0), t: i * 0.7, nr: i }));
  saker.bygg(vy, (LOS.z0 + LOS.z1) / 2, LOS.z0 - LOS.z1);

  const bla = new Ring(1.02, 'skall', 'klick'), gul = new Ring(0.86, 'klibb', 'hall'), bada = new Ring(1.3, 'alla', 'klick'), pil = new Visare('skall');
  for (const r of [bla, gul, bada, pil]) vy.rot.add(r.g);
  const tass = { bla: new Tassplats(vy, 'skall', 0, 0, 0), gul: new Tassplats(vy, 'klibb', 0, 0, 0) };
  vy.grepp.set('kompisen', () => ({ p: [H[liten].x, 0.16, H[liten].z] as const, r: 0.27, ut: 0.16 }));
  /** En punkt på väg från det fasta stället n mot nästa, så här många meter ut. */
  const ut = (n: number, m_: number): [number, number] => {
    const [ax, az, ar] = n ? LOS.pelare[n - 1] : [LOS.pelare[0][0] + 1.5, LOS.z0, 0], t = n + 1 >= q.sista ? { x: ax * 0.72, z: LOS.z1 } : { x: LOS.pelare[n][0], z: LOS.pelare[n][1] }, l = Math.hypot(t.x - ax, t.z - az);
    return [ax + ((t.x - ax) / l) * (ar + m_), az + ((t.z - az) / l) * (ar + m_)];
  };
  const p = [0, 0];

  return {
    rita(bild, t, dt) {
      if (!nara(vy, LOS.z0, LOS.z1, 30, 14)) { for (const r of [bla, gul, bada, pil]) r.g.visible = false; return; }
      // Groparna följer hundarna.
      H.forEach((h, i) => {
        const n = q.nere[i], ute = q.stalle(h) < 0 && h.y < 0.4 && !(i === liten && q.paHuvudet);
        p[i] = mot(p[i], ute ? 0.35 + 0.65 * (n?.s ?? 0) : 0, ute ? 9 : 4, dt);
        grop[i].set(h.x, h.z, p[i], i === stor ? 0.86 : 0.62);
        // Den som sitter fast sprattlar och tittar sig om.
        const f = bild.hundar[i].f;
        if (n?.fast) f.huvud.rotation.z += sin(t * 7 + i) * 0.13, f.g.rotation.z = sin(t * 5.2 + i) * 0.05;
      });
      const f = q.nere[stor]?.fast ? stor : q.nere[liten]?.fast ? liten : null, b = f === null ? 0 : q.bubblan(f);
      if (f !== null) bubbla.set(H[f].x, H[f].z, b * 0.4, f === stor ? 1.45 : 1.15);
      else bubbla.z = mot(bubbla.z, 0, 12, dt);
      const sn = q.nere[stor], ln = q.nere[liten], pa_ = q.paHuvudet, L = q.plats[liten], S = q.plats[stor], fran = sn?.fran ?? 0, nasta = fran + 1, sist = nasta >= q.sista, redo = f !== null && q.uppe(f);
      const langt = Math.hypot(H[0].x - H[1].x, H[0].z - H[1].z), torr = q.stalle(H[liten]) >= 0;
      // Runt den storas huvud: den lilla kan skälla upp henne när hon själv har kommit längre, eller när det inte finns något att kliva vidare till.
      bla.g.position.set(H[stor].x, 0.12 + b * 0.32, H[stor].z);
      bla.rita(t, dt, { visa: !!sn?.fast && !pa_ && torr && L > fran && langt < 7.5, nara: redo && langt < INST.forma.radie, haller: false, fyllt: b });
      bada.g.position.set(H[stor].x, 0.12 + b * 0.32, H[stor].z);
      bada.rita(t, dt, { visa: pa_ && sist, nara: redo, haller: false, fyllt: [b, b] });
      gul.g.position.set(H[liten].x, 0.12 + b * 0.25, H[liten].z);
      gul.rita(t, dt, { visa: !!ln?.fast && q.stalle(H[stor]) >= 0, nara: langt < INST.forma.radie, haller: H[stor].fast === 'kompisen', fyllt: ln?.dragen ?? 0 });
      // Hoppa upp på huvudet: en blå pil rakt ner mot det.
      pil.g.position.set(H[stor].x, 1.9 + b * 0.3, H[stor].z);
      pil.g.visible = true;
      pil.rita(t, dt, !!sn?.fast && !pa_ && torr && L === fran && fran > 0, P);
      // Tassarna: hit ska var och en härnäst.
      const A = LOS.pelare[0], mal = pa_ && !sist ? LOS.pelare[nasta - 1] : A;
      tass.bla.g.position.set(mal[0], LOS.topp + 0.04, mal[1]);
      tass.bla.rita(t, dt, (L === 0 && !ln) || (pa_ && !sist));
      const [gx, gz] = ut(Math.min(S, q.sista - 1), S >= q.sista - 1 ? 2.3 : 2.9);
      tass.gul.g.position.set(gx, 0.03, gz);
      tass.gul.rita(t, dt, !sn && S < q.sista && (L > S || (S > 0 && L === S)));
      for (const d of sjunkna) {
        const nara_ = Math.min(...H.map((h) => Math.hypot(h.x - d.p[0], h.z - d.p[2]))), vill = 1 - mjuk(nara_, 1.3, 2.6);
        d.fart += ((vill - d.nere) * 26 - d.fart * 4.2) * Math.min(0.05, dt);
        d.nere += d.fart * Math.min(0.05, dt);
        d.led.position.y = d.p[1] + sin(t * 0.8 + d.p[0]) * 0.07 - d.nere * d.u;
        d.led.rotation.set(d.v[0] + sin(t * 0.6 + d.p[2]) * 0.06, d.v[1], d.v[2] + cos(t * 0.7 + d.p[0]) * 0.06);
      }
      for (const q_ of blas) {
        q_.t += dt * 0.55;
        const v = Math.floor(q_.t), k = q_.t - v, x = (slump(v, q_.nr * 7 + 1) - 0.5) * 25, z = LOS.z0 - 1.6 - slump(v, q_.nr * 7 + 3) * (LOS.z0 - LOS.z1 - 3.2), fri = q.stalle({ x, z }) < 0 ? 1 : 0, r = k < 0.86 ? mjuk(k, 0, 0.86) * (0.6 + slump(v, 5) * 0.6) : 0;
        q_.led.position.set(x, -0.06, z);
        q_.led.scale.set(Math.max(0.001, r * fri), Math.max(0.001, r * fri * (0.55 + 0.45 * klam(k * 1.3))), Math.max(0.001, r * fri));
        q_.led.visible = r * fri > 0.02;
      }
    },
    handelse(_v, h) {
      const { x, z, typ } = h, f = '#ffeec6';
      if (typ === 'oken:sandplums') vy.puff(x, 0.2, z, f, 20, 4.6);
      if (typ === 'oken:sjunker') vy.puff(x, 0.1, z, f, 5, 1.8);
      if (typ === 'oken:sprattlar') vy.puff(x, 0.1, z, f, 6, 2.4);
      if (typ === 'oken:fastnar') vy.puff(x, 0.15, z, f, 12, 2.6);
      if (typ === 'oken:guppar') vy.puff(x, 0.15, z, f, 7, 2.4);
      if (typ === 'oken:kork' || typ === 'oken:sandskutt') vy.puff(x, 0.2, z, f, 30, 6.4), vy.puff(x, 0.6, z, '#fffaf0', 10, 4);
      if (typ === 'oken:drasupp' || typ === 'oken:sandrap') vy.puff(x, 0.2, z, f, 22, 5);
      if (typ === 'oken:sandlandar') vy.puff(x, h.y + 0.1, z, f, 10, 3);
    },
  };
}
